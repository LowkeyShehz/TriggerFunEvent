/* TRIGGER Round 1 engine. Reads window.WORLD, window.MANIFEST, window.TRG. */
(function () {
  'use strict';
  var W = window.WORLD, M = window.MANIFEST, T = window.TRG, F = window.FLOW || { links: {}, entries: {} };
  F.links = F.links || {}; F.entries = F.entries || {}; F.areas = F.areas || {};
  if (F.caseHash) W.caseHash = F.caseHash;
  if (F.piecesTotal) W.piecesTotal = F.piecesTotal;
  var Q = new URLSearchParams(location.search);
  var DEV = Q.get('dev') === '1';
  var KEY = 'trigger_r1_state_v1';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- world ----------
  var Z = {}, ORDER = W.zones, KEYS = {};
  function url(folder, file) { return 'assets/img/' + folder.split('/').map(encodeURIComponent).join('/') + '/' + encodeURIComponent(file); }
  // Photo folders added in the admin editor become extra areas (reached through links; not drawn on the map).
  (function () {
    var known = {}; W.zones.forEach(function (z) { if (z.folder) known[z.folder] = 1; });
    Object.keys(M).forEach(function (folder) {
      if (known[folder]) return;
      var a = F.areas[folder] || {};
      W.zones.push({ id: 'area:' + folder, name: a.name || folder, short: a.name || folder, floor: a.floor || 0, folder: folder, extra: true });
    });
  })();
  (function build() {
    var claimed = {};
    W.zones.forEach(function (z) { (z.files || []).forEach(function (f) { claimed[f.folder + '|' + f.file] = 1; }); });
    W.zones.forEach(function (z) {
      var nodes = [];
      if (z.files) z.files.forEach(function (f) { nodes.push({ file: f.file, key: f.folder + '/' + f.file, url: url(f.folder, f.file) }); });
      else (M[z.folder] || []).forEach(function (f) { if (!claimed[z.folder + '|' + f]) nodes.push({ file: f, key: z.folder + '/' + f, url: url(z.folder, f) }); });
      z.nodes = nodes; Z[z.id] = z;
      nodes.forEach(function (n, i) { KEYS[n.key] = { zone: z.id, idx: i }; });
    });
  })();

  // The admin flow can set the starting picture and an entry picture per area.
  // Objects (pieces) and clues. The admin editor stores them in flow.js as rectangles; older setups use world.js circles.
  var ITEMS0 = Array.isArray(F.items) ? F.items.slice() : (W.hotspots || []).filter(function (h) { return h.type === 'piece' || h.type === 'clue'; }).map(function (h) {
    var z = Z[h.zone], nd = z && z.nodes.filter(function (n) { return n.file === h.file; })[0];
    return Object.assign({}, h, { id: h.zone + '|' + h.file + '|' + h.x + '|' + h.y, key: nd ? nd.key : '' });
  });
  // Gear (data/gear.js): torch, keycard, cable tags. Kept in the inventory bar.
  var ITEMS = ITEMS0.concat((window.GEAR || []).map(function (g) { return Object.assign({ type: 'item' }, g); }));
  function picHtml(src) { return src ? '<img class="clue-img" src="' + esc(src) + '" alt="">' : ''; }
  // Versions (data/variants.js): same round, different codes and message per team. Chosen by the login code.
  var VARS = window.VARIANTS || [];
  function applyVariant(id) {
    var v = VARS.filter(function (x) { return x.id === id; })[0]; if (!v) return;
    W.caseHash = v.caseHash;
    Object.keys(v.locks || {}).forEach(function (zid) { if (Z[zid] && Z[zid].lock) Z[zid].lock.hash = v.locks[zid]; });
    ITEMS.forEach(function (h) {
      if (h.type === 'piece' && v.words && v.words[h.n - 1]) {
        if (h.w0 === undefined) { h.w0 = h.word; h.t0 = h.text; }
        h.word = v.words[h.n - 1]; h.text = String(h.t0).split('"' + h.w0 + '"').join('"' + h.word + '"');
      }
      if (h.lock && v.objLocks && v.objLocks[h.id]) h.lock.hash = v.objLocks[h.id];
      if (v.imgs && v.imgs[h.id]) h.img = v.imgs[h.id];
    });
    ((window.GUIDES || {}).guides || []).forEach(function (g) {
      var o = v.guides && v.guides[g.id]; if (!o) return;
      if (typeof o === 'string') g.text = o; else Object.keys(o).forEach(function (k) { g[k] = o[k]; });
    });
  }
  function hasItem(id) { return Object.keys(S.found).some(function (k) { return S.found[k].item === id; }); }
  if (F.start && KEYS[F.start]) W.start = { zone: KEYS[F.start].zone, index: KEYS[F.start].idx };
  function entryIdx(z) { var k = z.folder && F.entries[z.folder]; return k && KEYS[k] && KEYS[k].zone === z.id ? KEYS[k].idx : 0; }

  // ---------- state ----------
  function fresh() { return { role: null, t0: null, penalty: 0, zone: W.start.zone, idx: W.start.index, visited: {}, unlocked: {}, found: {}, notes: '', routeDecoded: false, attempts: 0, done: null, trail: [], guides: {}, caseFails: 0, sightings: {}, hints: 0, hintLog: [], scans: 0 }; }
  var S = fresh();
  function load() { try { var r = localStorage.getItem(KEY); if (r) S = Object.assign(fresh(), JSON.parse(r)); } catch (e) {} }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  if (Q.get('reset') === '1') { try { localStorage.removeItem(KEY); } catch (e) {} }
  load();

  function zoneState(z) {
    if (z.hiddenUntil && !S[z.hiddenUntil]) return 'hidden';
    if (z.requires && !z.requires.every(function (r) { return S.visited[r]; })) return 'na';
    if (z.lock && !S.unlocked[z.id] && !DEV_UNLOCK) return 'locked';
    if (z.inside) { var ps = zoneState(Z[z.inside]); if (ps !== 'ok') return ps; }   // a room inside a locked wing shares its lock
    return 'ok';
  }
  // A room marked 'explore' is on the map, but only works as a shortcut once the player has walked into it.
  function unexplored(z) { return !!(z.explore && !S.visited[z.id] && !DEV_UNLOCK); }
  var DEV_UNLOCK = false, DEV_OUTLINE = false;

  // ---------- timer ----------
  function elapsed() { return S.t0 ? Math.floor((Date.now() - S.t0) / 1000) + S.penalty : 0; }
  function fmt(s) { var neg = s < 0; s = Math.abs(s); var m = Math.floor(s / 60), r = s % 60; return (neg ? '-' : '') + (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; }
  function tick() {
    var el = $('timer'); if (!S.role) return;
    if (S.done) { el.textContent = fmt(S.done.elapsed); el.className = 'timer'; return; }
    var left = W.roundMinutes * 60 - elapsed();
    el.textContent = fmt(left);
    el.className = 'timer' + (left < 0 ? ' over' : left < 300 ? ' warn' : '');
    var rv = revealAll();
    if (rv !== tick.rv) {
      tick.rv = rv;
      if ($('hotspots') && !$('screen-game').classList.contains('hidden')) renderHotspots();
      if (rv && !S.revealShown) { S.revealShown = true; save(); toast((W.revealMinutes || 15) + ' minutes left: everything you can click is now outlined.'); }
    }
  }
  // With little time left, every object and door is outlined.
  function revealAll() { return !!(S && S.role && !S.done && W.revealMinutes && W.roundMinutes * 60 - elapsed() <= W.revealMinutes * 60); }
  function toast(msg) {
    var t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show'; clearTimeout(toast.tm); toast.tm = setTimeout(function () { t.className = ''; }, 6000);
  }
  setInterval(tick, 500);

  // ---------- modal ----------
  function modal(html, onMount) {
    $('modal').innerHTML = html; $('overlay').classList.remove('hidden');
    if (onMount) onMount($('modal'));
  }
  function closeModal() { $('overlay').classList.add('hidden'); $('modal').innerHTML = ''; }
  $('overlay').addEventListener('mousedown', function (e) { if (e.target === $('overlay') && !modalLocked) closeModal(); });
  var modalLocked = false;
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modalLocked) closeModal();
    if ($('overlay').classList.contains('hidden') && !$('screen-game').classList.contains('hidden') && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) {
      // Arrow keys step along a folder only in dev mode (?dev=1); players navigate by clicking.
      if (DEV && e.key === 'ArrowRight') step(1); if (DEV && e.key === 'ArrowLeft') step(-1);
      if (e.key === 'Backspace') { e.preventDefault(); back(); }
    }
  });
  function closeBtn(label) { return '<button class="btn" data-close>' + (label || 'Close') + '</button>'; }
  function wireClose(root) { Array.prototype.forEach.call(root.querySelectorAll('[data-close]'), function (b) { b.onclick = closeModal; }); }

  // ---------- login ----------
  function showLogin() {
    $('screen-game').classList.add('hidden'); $('screen-login').classList.remove('hidden');
    $('logoTitle').textContent = W.title; $('logoSub').textContent = W.subtitle;
    if (W.titleImage) $('loginBg').style.backgroundImage = 'url("' + W.titleImage + '")';
    $('loginCode').focus();
  }
  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var h = T.hash($('loginCode').value), role = null, ver = 1;
    Object.keys(W.players).forEach(function (k) { if (W.players[k].hash === h) role = k; });
    VARS.forEach(function (v) { Object.keys(v.players).forEach(function (k) { if (v.players[k] === h) { role = k; ver = v.id; } }); });
    if (!role) { $('loginErr').textContent = 'Access denied.'; return; }
    $('loginErr').textContent = '';
    S = fresh(); S.role = role; S.v = ver; S.t0 = Date.now(); save();
    startGame(true);
  });

  function startGame(showBrief) {
    $('screen-login').classList.add('hidden'); $('screen-game').classList.remove('hidden');
    var p = W.players[S.role];
    applyVariant(S.v || 1);
    $('whoCall').textContent = p.call; $('whoRole').textContent = p.role + (VARS.length ? ' · Pack ' + (S.v || 1) : '');
    if (DEV && !setupDev.done) { setupDev(); setupDev.done = true; }
    S.visited[S.zone] = true;
    go(S.zone, S.idx, true); tick(); refreshBadge(); hintBadge();
    if (showBrief) modal('<span class="tag">Briefing · ' + esc(p.call) + '</span><h2>' + esc(p.role) + '</h2><p>' + esc(p.briefing) +
      '</p><p class="muted">Click things in the photos to investigate. Click doors to walk through them, use Back to return to the previous picture, and use the Map to jump between areas. The clock is already running.</p><div class="actions"><button class="btn primary" data-close>Start</button></div>', wireClose);
  }

  // ---------- navigation ----------
  var curKey = '';
  function node() { var z = Z[S.zone]; return z.nodes[S.idx]; }
  function go(zid, idx, silent, fromBack) {
    var z = Z[zid]; if (!z || !z.nodes.length) return;
    idx = Math.max(0, Math.min(z.nodes.length - 1, idx));
    // Remember where the player came from, so Back returns there (doors, map jumps and steps alike).
    S.trail = S.trail || [];
    if (!fromBack && (S.zone !== zid || S.idx !== idx) && Z[S.zone]) { S.trail.push({ zone: S.zone, idx: S.idx }); if (S.trail.length > 80) S.trail.shift(); }
    S.zone = zid; S.idx = idx; S.visited[zid] = true; save();
    $('btnBack').disabled = !S.trail.length;
    var n = z.nodes[idx];
    var img = $('photo');
    img.onload = function () { layout(); };
    img.src = n.url; $('bg').style.backgroundImage = 'url("' + n.url + '")';
    if (img.complete) layout();
    $('zoneLabel').textContent = z.name;
    $('stepInfo').textContent = (idx + 1) + ' / ' + z.nodes.length;
    // Players move only through links drawn in the admin editor, the Back button and the Map.
    $('imgErr').classList.add('hidden');
    renderHotspots();
    hideGuide(); guideForPicture(n.key);
    var isFinal = !!z.final;
    $('breach').classList.toggle('hidden', !(isFinal && !S.done));
    if (isFinal) finalStep();
    // preload neighbours
    [idx - 1, idx + 1].forEach(function (i) { if (z.nodes[i]) { var p = new Image(); p.src = z.nodes[i].url; } });
  }
  function step(d) {
    if ($('screen-game').classList.contains('hidden') || S.done) return;
    var z = Z[S.zone], i = S.idx + d;
    if (i < 0 || i >= z.nodes.length) return;
    go(S.zone, i);
  }
  // Back: return to the previous picture the player was on.
  function back() {
    if ($('screen-game').classList.contains('hidden') || S.done) return;
    while (S.trail && S.trail.length) {
      var t = S.trail.pop(), z = Z[t.zone];
      if (z && z.nodes[t.idx] && zoneState(z) !== 'hidden') return go(t.zone, t.idx, false, true);
    }
    $('btnBack').disabled = true;
  }
  $('btnBack').onclick = back;

  // Restart: wipe progress and the clock. Either play again with the same code, or go back to the login screen.
  function restart(toLogin) {
    var role = S.role, ver = S.v;
    clearInterval(breachTimer); modalLocked = false; closeModal(); hideGuide();
    S = fresh();
    if (toLogin) { save(); $('loginCode').value = ''; showLogin(); return; }
    S.role = role; S.v = ver; S.t0 = Date.now(); save();
    startGame(true);
  }
  function askRestart() {
    modalLocked = false;
    var call = W.players[S.role] ? W.players[S.role].call : '';
    modal('<span class="tag">Restart</span><h2>Start again from the beginning?</h2><p>This clears the evidence, notes, unlocked doors and the timer on this computer.</p>' +
      '<div class="actions"><button class="btn" id="rsLogin">Back to login</button><button class="btn primary" id="rsSame">Restart as ' + esc(call) + '</button>' + closeBtn('Cancel') + '</div>', function (m) {
      wireClose(m); $('rsSame').onclick = function () { restart(false); }; $('rsLogin').onclick = function () { restart(true); };
    });
  }
  $('btnRestart').onclick = askRestart;

  $('photo').onerror = function () { var e = $('imgErr'); e.classList.remove('hidden'); e.textContent = 'Image not found: ' + decodeURI($('photo').getAttribute('src')) + '  (check assets/img folder layout)'; };

  function layout() {
    var st = $('stage'), img = $('photo'); if (!img.naturalWidth) return;
    var sw = st.clientWidth, sh = st.clientHeight, ar = img.naturalWidth / img.naturalHeight;
    var w = sw, h = sw / ar; if (h > sh) { h = sh; w = sh * ar; }
    var f = $('frame'); f.style.width = w + 'px'; f.style.height = h + 'px';
  }
  window.addEventListener('resize', layout);

  // ---------- hotspots ----------
  function visibleHS(h) { return !h.for || h.for === S.role; }
  function place(d, h) {
    if (h.w != null) { d.classList.add('rect'); d.style.left = (h.x * 100) + '%'; d.style.top = (h.y * 100) + '%'; d.style.width = (h.w * 100) + '%'; d.style.height = (h.h * 100) + '%'; }
    else { var px = (h.r || 0.1) * $('frame').clientWidth * 2; d.style.left = (h.x * 100) + '%'; d.style.top = (h.y * 100) + '%'; d.style.width = px + 'px'; d.style.height = px + 'px'; }
  }
  function renderHotspots() {
    var box = $('hotspots'); box.innerHTML = '';
    var n = node();
    ITEMS.forEach(function (h) {
      if (h.key !== n.key) return;
      if (!visibleHS(h) && !DEV_OUTLINE) return;
      var d = document.createElement('div'); d.className = 'hs';
      if (S.found[h.id]) d.style.opacity = '.55';
      if (revealAll() && visibleHS(h)) d.classList.add('reveal');
      place(d, h);
      if (DEV_OUTLINE) { d.classList.add('dev'); d.setAttribute('data-dev', (h.type || '') + (h.n ? ' #' + h.n : '') + (h.for ? ' ' + h.for : '')); }
      d.onclick = function (e) { e.stopPropagation(); if (visibleHS(h)) openHS(h); };
      box.appendChild(d);
    });
    (F.links[n.key] || []).forEach(function (l) {
      if (!l.to) return;
      var d = document.createElement('div'); d.className = 'hs go';
      place(d, l); d.title = l.label || '';
      if (revealAll()) d.classList.add('reveal');
      if (DEV_OUTLINE) { d.classList.add('dev'); d.setAttribute('data-dev', 'link ' + (l.label || '')); }
      d.onclick = function (e) { e.stopPropagation(); goKey(l.to); };
      box.appendChild(d);
    });
    // The hooded figure, hidden in the background of a few photos (data/guides.js cameos).
    (G.cameos || []).forEach(function (c) {
      if (c.key !== n.key || S.sightings[c.id]) return;
      var im = document.createElement('img'); im.className = 'cameo'; im.src = guideImg('008'); im.alt = '';
      im.style.left = (c.x * 100) + '%'; im.style.top = (c.y * 100) + '%'; im.style.height = (c.h * 100) + '%';
      im.onclick = function (e) {
        e.stopPropagation(); S.sightings[c.id] = elapsed(); save(); renderHotspots();
        modal('<span class="tag">Sighting</span><h2>Someone in a hood...</h2><p>You blink, and they are gone. Nobody else seems to have noticed.</p><p class="muted">Hood sightings: ' + Object.keys(S.sightings).length + ' / ' + (G.cameos || []).length + '</p><div class="actions">' + closeBtn('OK') + '</div>', wireClose);
      };
      box.appendChild(im);
    });
  }
  function goKey(key) {
    var t = KEYS[key]; if (!t) return;
    var z = Z[t.zone], st = zoneState(z);
    if (st === 'hidden') {                     // e.g. server room before the route is decoded
      if (z.hiddenText) modal('<span class="tag">Sealed</span><h2>' + esc(z.hiddenTitle || 'You cannot go in') + '</h2><p>' + esc(z.hiddenText) + '</p><div class="actions">' + closeBtn('Back') + '</div>', wireClose);
      return;
    }
    if (st === 'na') return travel(t.zone);   // explains what is needed
    if (st === 'locked') return openLock(z, t.idx);
    go(t.zone, t.idx);
  }
  window.addEventListener('resize', function () { setTimeout(renderHotspots, 0); });

  function openHS(h) {
    var key = h.id, first = !S.found[key];
    if (first && h.needs && h.needs.item && !hasItem(h.needs.item)) {
      return modal('<span class="tag">Too dark</span><h2>You cannot see anything</h2><p>' + esc(h.needs.text || 'You need something first.') + '</p><div class="actions">' + closeBtn('OK') + '</div>', wireClose);
    }
    if (first && h.lock && !S.unlocked['obj:' + key]) return openObjLock(h);
    if (first) { S.found[key] = { type: h.type, n: h.n || null, word: h.word || null, label: h.label, text: h.text, item: h.item || null, icon: h.icon || null, img: h.img || null, t: elapsed() }; save(); refreshBadge(); }
    var piece = h.type === 'piece', item = h.type === 'item';
    modal('<span class="tag">' + (piece ? 'Evidence ' + h.n + ' / ' + W.piecesTotal : item ? 'Item' : 'Note') + '</span><h2>' + (item ? '<span class="inv-big">' + esc(h.icon || '') + '</span> ' : '') + esc(h.label) + '</h2><p>' + esc(h.text) + '</p>' + picHtml(h.img) +
      (piece ? '<p class="muted">Saved to your Evidence. Your Decoder needs to know what you found.</p>' : item ? '<p class="muted">Added to your inventory.</p>' : '') +
      '<div class="actions">' + closeBtn('OK') + '</div>', wireClose);
    renderHotspots();
  }
  // An object behind a code (e.g. a locked cupboard): ask once, then open it like any other object.
  function openObjLock(h) {
    modal('<span class="tag">Locked</span><h2>' + esc(h.lock.title) + '</h2><p>' + esc(h.lock.hint) + '</p><input class="field" id="lockIn" placeholder="CODE" spellcheck="false" autocomplete="off"><div class="msg" id="lockMsg"></div><div class="actions"><button class="btn primary" id="lockGo">Unlock</button>' + closeBtn('Back') + '</div>', function (m) {
      wireClose(m); var inp = $('lockIn'); inp.focus();
      var tryIt = function () {
        S.attempts++;
        if (T.hash(inp.value) === h.lock.hash) { S.unlocked['obj:' + h.id] = true; save(); openHS(h); }
        else { $('lockMsg').className = 'msg bad'; $('lockMsg').textContent = 'Wrong code.'; save(); }
      };
      $('lockGo').onclick = tryIt; inp.onkeydown = function (e) { if (e.key === 'Enter') tryIt(); };
    });
  }
  function refreshBadge() {
    var c = Object.keys(S.found).length; $('invCount').textContent = c;
    renderInv();
  }
  // Inventory bar: 8 boxes for what the player has picked up (pieces and gear; notes stay in Notes).
  var INV_SLOTS = 8;
  function invList() {
    return Object.keys(S.found).map(function (k) { return S.found[k]; }).filter(function (f) { return f.type !== 'clue'; })
      .sort(function (a, b) { return a.t - b.t; });
  }
  function renderInv() {
    var bar = $('invSlots'); if (!bar) return;
    var list = invList(), html = '';
    for (var i = 0; i < INV_SLOTS; i++) {
      var f = list[i];
      if (!f) { html += '<div class="slot-inv empty"></div>'; continue; }
      var icon = f.type === 'piece' ? '<b class="pc">' + f.n + '</b>' : esc(f.icon || '?');
      var cap = f.type === 'piece' ? f.word : f.label.replace(/^Cable tag (\d) of 4$/, 'Tag $1').replace(/^Master keycard$/, 'Keycard');
      html += '<button class="slot-inv" data-i="' + i + '" title="' + esc(f.label) + '"><span class="ic">' + icon + '</span><small>' + esc(cap) + '</small></button>';
    }
    bar.innerHTML = html;
    Array.prototype.forEach.call(bar.querySelectorAll('[data-i]'), function (b) {
      b.onclick = function () {
        var f = list[+b.getAttribute('data-i')];
        modal('<span class="tag">' + (f.type === 'piece' ? 'Evidence ' + f.n + ' / ' + W.piecesTotal : 'Item') + '</span><h2>' + (f.icon ? '<span class="inv-big">' + esc(f.icon) + '</span> ' : '') + esc(f.label) + '</h2><p>' + esc(f.text) + '</p><div class="actions">' + closeBtn('OK') + '</div>', wireClose);
      };
    });
  }

  // ---------- the Muted (story guides, data/guides.js) ----------
  var G = window.GUIDES || { cast: {}, guides: [], cameos: [] }, guideTimer = null;
  function cast(id) { return (G.cast || {})[id] || { name: '', tag: '' }; }
  function guideImg(id) { return 'assets/guides/' + id + '.png'; }
  function guideText(g) { return (S.role && g[S.role]) || g.text || ''; }
  function hideGuide() { clearTimeout(guideTimer); $('guide').classList.add('hidden'); }
  // Show a guide once. Picture guides wait until no window is open; urgent ones (Case Board) show at once.
  function showGuide(g, urgent) {
    if (S.guides[g.id] || !guideText(g)) return;
    var key = node().key;
    clearTimeout(guideTimer);
    guideTimer = setTimeout(function wait() {
      if (S.done || (!urgent && (node().key !== key || g.key !== key))) return;
      if (!urgent && !$('overlay').classList.contains('hidden')) { guideTimer = setTimeout(wait, 400); return; }
      S.guides[g.id] = elapsed(); save();
      var c = cast(g.who), el = $('guide');
      el.innerHTML = '<img src="' + guideImg(g.who) + '" alt=""><div class="guide-body"><div class="guide-name">' + esc(c.name) + ' <small>' + esc(c.tag) + '</small></div><p>' + esc(guideText(g)) + '</p><button class="btn" data-g>Got it</button></div>';
      el.querySelector('[data-g]').onclick = hideGuide;
      el.classList.remove('hidden');
    }, urgent ? 300 : 700);
  }
  function guideForPicture(key) {
    (G.guides || []).forEach(function (g) { if (!g.trigger && g.key === key) showGuide(g); });
  }
  function finaleHtml() {
    var f = G.finale; if (!f) return '';
    var seen = Object.keys(S.sightings || {}).length, total = (G.cameos || []).length;
    return '<div class="guide-ev finale"><img src="' + guideImg(f.who) + '" alt=""><div><p>' + esc(f.text) + '</p>' +
      (total ? '<small class="muted">Hood sightings on the way: ' + seen + ' / ' + total + '</small>' : '') + '</div></div>';
  }

  // ---------- evidence / notes ----------
  $('btnInv').onclick = function () {
    var keys = Object.keys(S.found), html = '<span class="tag">Evidence</span><h2>What you have found</h2>';
    if (!keys.length) html += '<p class="muted">Nothing yet. Click objects in the photos.</p>';
    else {
      html += '<div class="evlist">';
      keys.map(function (k) { return S.found[k]; }).sort(function (a, b) { return (a.n || 99) - (b.n || 99) || a.t - b.t; }).forEach(function (f) {
        html += '<div class="ev"><small>' + (f.type === 'piece' ? 'PIECE ' + f.n + ' / ' + W.piecesTotal + ' · ' + esc(f.word) : f.type === 'item' ? 'ITEM ' + esc(f.icon || '') : 'NOTE') + '</small><div><b>' + esc(f.label) + '</b></div><div class="muted">' + esc(f.text) + '</div>' + picHtml(f.img) + '</div>';
      });
      html += '</div>';
    }
    html += '<div class="actions"><button class="btn primary" id="openCase">Case Board</button>' + closeBtn() + '</div>';
    modal(html, function (m) { wireClose(m); $('openCase').onclick = openCase; });
  };
  $('btnCase').onclick = function () { openCase(); };

  // ---------- hints (data/hints.js) ----------
  function hintDone(t) {
    var p = t.split(':'), kind = p[0], v = p.slice(1).join(':');
    if (kind === 'piece') return Object.keys(S.found).some(function (k) { return S.found[k].type === 'piece' && S.found[k].n === +v; });
    if (kind === 'gear') return !!S.found[v];
    if (kind === 'note') return ITEMS.filter(function (h) { return h.type === 'clue' && h.key === v && visibleHS(h); }).every(function (h) { return S.found[h.id]; });
    if (kind === 'step') return v === 'case' ? !!S.routeDecoded : !!S.done;
    return true;
  }
  function nextHint() { return ((window.HINTS || {})[S.role] || []).filter(function (h) { return !hintDone(h.target); })[0]; }
  function hintBadge() { var b = $('hintCount'); if (!b) return; b.textContent = S.hints || 0; b.classList.toggle('hidden', !S.hints); }
  $('btnHint').onclick = function () {
    var pen = W.hintPenaltySeconds || 120, h = nextHint();
    if (!h) return modal('<span class="tag">Hint</span><h2>Nothing left to find</h2><p>You have everything you need. Head for the Server Room.</p><div class="actions">' + closeBtn('OK') + '</div>', wireClose);
    modal('<span class="tag">Hint</span><h2>Get a hint?</h2><p>Tells you what to look for next. Costs <b>' + Math.round(pen / 60) + ' minutes</b> on the clock and is counted on your final result.</p><p class="muted">Hints used so far: ' + (S.hints || 0) + '</p><div class="actions"><button class="btn primary" id="doHint">Hint (+' + Math.round(pen / 60) + ' min)</button>' + closeBtn('Cancel') + '</div>', function (m) {
      wireClose(m); $('doHint').onclick = function () {
        S.hints = (S.hints || 0) + 1; S.penalty += pen; S.hintLog = S.hintLog || []; S.hintLog.push({ t: elapsed(), text: h.text }); save(); tick(); hintBadge();
        modal('<span class="tag">Hint ' + S.hints + '</span><h2>Look here next</h2><p>' + esc(h.text) + '</p><p class="muted">Saved in your Notes.</p><div class="actions">' + closeBtn('OK') + '</div>', wireClose);
      };
    });
  };

  $('btnNotes').onclick = function () {
    var met = (G.guides || []).filter(function (g) { return S.guides[g.id]; }), muted = '';
    if (met.length) {
      muted = '<h3 class="muted-h">From the Muted</h3><div class="evlist">';
      met.forEach(function (g) { var c = cast(g.who); muted += '<div class="ev guide-ev"><img src="' + guideImg(g.who) + '" alt=""><div><b>' + esc(c.name) + '</b> <small>' + esc(c.tag) + '</small><div class="muted">' + esc(guideText(g)) + '</div></div></div>'; });
      muted += '</div>';
    }
    if ((S.hintLog || []).length) muted += '<h3 class="muted-h">Hints used (' + S.hintLog.length + ')</h3><div class="evlist">' + S.hintLog.map(function (x, i) { return '<div class="ev"><small>HINT ' + (i + 1) + '</small><div class="muted">' + esc(x.text) + '</div></div>'; }).join('') + '</div>';
    modal('<span class="tag">Notes</span><h2>Your notes</h2><textarea class="field" id="notesTa" placeholder="Write anything you want to tell your Decoder..."></textarea>' + muted + '<div class="actions">' + closeBtn('Done') + '</div>', function (m) {
      var ta = $('notesTa'); ta.value = S.notes || ''; ta.oninput = function () { S.notes = ta.value; save(); }; wireClose(m);
    });
  };
  $('btnScan').onclick = function () {
    var pen = W.scanPenaltySeconds;
    modal('<span class="tag">Scan</span><h2>Reveal clickable spots?</h2><p>Highlights what you can click in the current photo for a few seconds. Costs <b>' + pen + ' seconds</b> on the clock.</p><div class="actions"><button class="btn primary" id="doScan">Scan (+' + pen + 's)</button>' + closeBtn('Cancel') + '</div>', function (m) {
      wireClose(m); $('doScan').onclick = function () {
        S.penalty += pen; S.scans = (S.scans || 0) + 1; save(); closeModal(); tick();
        Array.prototype.forEach.call($('hotspots').querySelectorAll('.hs'), function (d) { d.classList.add('scan'); });
        setTimeout(function () { Array.prototype.forEach.call($('hotspots').querySelectorAll('.hs'), function (d) { d.classList.remove('scan'); }); }, 3500);
      };
    });
  };

  // ---------- case board ----------
  function openCase() {
    var have = {}; Object.keys(S.found).forEach(function (k) { var f = S.found[k]; if (f.type === 'piece') have[f.n] = f.word; });
    var html = '<span class="tag">Case Board</span><h2>The seven pieces</h2><div class="slots">';
    for (var i = 1; i <= W.piecesTotal; i++) html += '<div class="slot' + (have[i] ? ' have' : '') + '"><b>PIECE ' + i + '</b><span>' + (have[i] ? esc(have[i]) : '?') + '</span></div>';
    html += '</div><p class="muted">You only hold some of the pieces. Your partner has the rest, and only your Decoder can pass them on. ' + esc(W.caseHint) + '</p>';
    if (S.routeDecoded) html += '<p class="msg good">Route decoded. The SERVER ROOM is now on your map (first floor), but its door is sealed. You need the master keycard and the 4-digit override from your team\'s cable tags.</p>';
    else html += '<input class="field" id="caseIn" placeholder="TYPE THE FULL MESSAGE" spellcheck="false"><div class="msg" id="caseMsg"></div>';
    html += '<div class="actions">' + (S.routeDecoded ? '' : '<button class="btn primary" id="caseGo">Decode</button>') + closeBtn() + '</div>';
    modal(html, function (m) {
      wireClose(m);
      if (S.routeDecoded) return;
      var go1 = function () {
        S.attempts++; save();
        if (T.hash($('caseIn').value) === W.caseHash) { S.routeDecoded = true; save(); openCase(); }
        else {
          $('caseMsg').className = 'msg bad'; $('caseMsg').textContent = 'That message does not decode. Check the order of the pieces.';
          S.caseFails = (S.caseFails || 0) + 1; save();
          (G.guides || []).forEach(function (g) { if (g.trigger === 'caseFail' && S.caseFails >= (g.after || 1)) showGuide(g, true); });
        }
      };
      $('caseGo').onclick = go1; $('caseIn').onkeydown = function (e) { if (e.key === 'Enter') go1(); };
    });
  }

  // ---------- map ----------
  var mapFloor = 0;
  $('btnMap').onclick = function () { mapFloor = Z[S.zone].floor || 0; openMap(); };
  function openMap() {
    var svg = '<svg class="map" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg"><rect class="void" x="4" y="4" width="752" height="412" rx="12"/>';
    ORDER.forEach(function (z) {
      if (z.floor !== mapFloor) return;
      if (!z.map) return;
      var st = zoneState(z); if (st === 'hidden') return;
      if (st === 'ok' && unexplored(z)) st = 'na';
      var cls = 'zone' + (st === 'na' ? ' na' : st === 'locked' ? ' locked' : S.visited[z.id] ? ' visited' : '') + (z.id === S.zone ? ' here' : '') + (z.folder && z.folder.indexOf('/') > 0 ? ' sub' : '') + (z.final ? ' final' : '');
      var m = z.map, label = z.short + (st === 'locked' ? ' 🔒' : st === 'na' && z.explore ? ' ?' : '');
      svg += '<g data-z="' + z.id + '"><rect class="' + cls + '" x="' + m.x + '" y="' + m.y + '" width="' + m.w + '" height="' + m.h + '" rx="8"/><text x="' + (m.x + m.w / 2) + '" y="' + (m.y + m.h / 2 + 4) + '">' + esc(label) + '</text></g>';
    });
    svg += '</svg>';
    var html = '<span class="tag">Campus Map</span><h2>Where to?</h2><div class="floortabs"><button class="btn' + (mapFloor === 0 ? ' on' : '') + '" data-f="0">Ground floor</button><button class="btn' + (mapFloor === 1 ? ' on' : '') + '" data-f="1">First floor</button></div>' + svg +
      '<div class="legend"><span><i style="background:#16314a"></i>Unvisited</span><span><i style="background:#17403a"></i>Visited</span><span><i style="background:#2a2230"></i>Locked</span><span><i style="background:#14181f"></i>No route yet</span></div><div class="actions">' + closeBtn() + '</div>';
    modal(html, function (m) {
      wireClose(m);
      Array.prototype.forEach.call(m.querySelectorAll('[data-f]'), function (b) { b.onclick = function () { mapFloor = +b.getAttribute('data-f'); openMap(); }; });
      Array.prototype.forEach.call(m.querySelectorAll('g[data-z]'), function (g) { g.onclick = function () { travel(g.getAttribute('data-z')); }; });
    });
  }
  function travel(zid) {
    var z = Z[zid], st = zoneState(z);
    if (z.explore && (st === 'locked' || unexplored(z))) {
      var wing = Z[z.inside] ? Z[z.inside].short : 'its wing';
      return modal('<span class="tag">Not explored</span><h2>' + esc(z.name) + '</h2><p>' + (st === 'locked' ? 'It is inside the ' + esc(wing) + ', which is still locked. Open the ' + esc(wing) + ' first, then find this room on foot.' : 'You have not been inside yet. Walk in through the ' + esc(wing) + ' once; after that you can come straight here from the map.') + '</p><div class="actions">' + closeBtn() + '</div>', wireClose);
    }
    if (st === 'na') {
      var need = z.requires.map(function (r) { return Z[r].name; }).join(', ');
      return modal('<span class="tag">No route</span><h2>You cannot get there yet</h2><p>You need to visit <b>' + esc(need) + '</b> first.</p><div class="actions">' + closeBtn() + '</div>', wireClose);
    }
    if (st === 'locked') return openLock(z, entryIdx(z));
    closeModal(); go(zid, entryIdx(z));
  }
  function openLock(z, idx) {
    var dest = z; if (!z.lock && z.inside) z = Z[z.inside];   // room inside a locked wing: ask for the wing's code
    if (z.lock.needs && !hasItem(z.lock.needs)) {
      return modal('<span class="tag">Locked</span><h2>' + esc(z.lock.title) + '</h2><p>' + esc(z.lock.noItem || 'You need something to open this.') + '</p><div class="actions">' + closeBtn('Back') + '</div>', wireClose);
    }
    modal('<span class="tag">Locked</span><h2>' + esc(z.lock.title) + '</h2><p>' + esc(z.lock.hint) + '</p><input class="field" id="lockIn" placeholder="CODE" spellcheck="false" autocomplete="off"><div class="msg" id="lockMsg"></div><div class="actions"><button class="btn primary" id="lockGo">Unlock</button>' + closeBtn('Back') + '</div>', function (m) {
      wireClose(m); var inp = $('lockIn'); inp.focus();
      var tryIt = function () {
        S.attempts++;
        if (T.hash(inp.value) === z.lock.hash) { S.unlocked[z.id] = true; save(); closeModal(); go(dest.id, idx || 0); }
        else { $('lockMsg').className = 'msg bad'; $('lockMsg').textContent = 'Wrong code.'; save(); }
      };
      $('lockGo').onclick = tryIt; inp.onkeydown = function (e) { if (e.key === 'Enter') tryIt(); };
    });
  }

  // ---------- finale ----------
  var breachTimer = null;
  function finalStep() {
    var z = Z[S.zone], last = S.idx === z.nodes.length - 1;
    clearInterval(breachTimer);
    var pct = Math.round(20 + 70 * (S.idx / Math.max(1, z.nodes.length - 1)));
    $('breachBar').style.width = pct + '%'; $('breachSub').textContent = 'Exporting student records... ' + pct + '%';
    if (pct < 98) breachTimer = setInterval(function () { pct = Math.min(97, pct + 1); $('breachBar').style.width = pct + '%'; $('breachSub').textContent = 'Exporting student records... ' + pct + '%'; if (pct >= 97) clearInterval(breachTimer); }, 900);
    if (last && !S.done) setTimeout(endRound, 1200);
  }
  function endRound() {
    if (S.done) return;
    var e = elapsed(), mm = Math.floor(e / 60), ss = e % 60;
    var hn = S.hints || 0, tok = 'TRG-' + S.role + (S.v || 1) + '-' + (mm < 10 ? '0' : '') + mm + (ss < 10 ? '0' : '') + ss + '-H' + hn + '-' + T.hash('end|' + S.role + '|' + e + '|' + hn).slice(0, 4).toUpperCase();
    S.done = { elapsed: e, token: tok }; save(); tick(); clearInterval(breachTimer);
    $('breachBar').style.width = '99%'; $('breachSub').textContent = 'Exporting student records... 99%';
    modalLocked = true;
    modal('<span class="tag" style="color:#ff4d5e">Round 1 complete</span><h2>You found the server room. It is too late to stop the export.</h2><p>The data is leaving the building. Whoever did this wanted you to find the room, but they were already there.</p>' + finaleHtml() + '<p>Your time: <b>' + fmt(e) + '</b>' + (S.penalty ? ' (includes ' + fmt(S.penalty) + ' of penalties)' : '') + '</p><table class="result"><tr><td>Hints used</td><td><b>' + (S.hints || 0) + '</b></td><td>+' + fmt((S.hints || 0) * (W.hintPenaltySeconds || 120)) + '</td></tr><tr><td>Scans used</td><td><b>' + (S.scans || 0) + '</b></td><td>+' + fmt((S.scans || 0) * W.scanPenaltySeconds) + '</td></tr></table><p><p>Show this code to the organisers:</p><input class="field" readonly value="' + esc(tok) + '" onclick="this.select()"><div class="actions"><button class="btn" id="endRestart">Restart</button><button class="btn" id="viewBack">Look around</button></div>', function () {
      $('viewBack').onclick = function () { modalLocked = false; closeModal(); };
      $('endRestart').onclick = askRestart;
    });
  }

  // ---------- dev ----------
  function setupDev() {
    var p = $('devPanel'); p.classList.remove('hidden');
    var opts = ORDER.map(function (z) { return '<option value="' + z.id + '">' + z.id + ' (' + z.nodes.length + ')</option>'; }).join('');
    p.innerHTML = '<b>DEV</b> <label><input type="checkbox" id="dvOut"> outline</label> <label><input type="checkbox" id="dvUnl"> unlock all</label><select id="dvZ">' + opts + '</select><input id="dvI" type="number" value="0" min="0"><button id="dvGo">Go</button><textarea id="dvOutTa" readonly>Click the photo for coordinates.</textarea><button id="dvReset">Reset game</button>';
    $('dvOut').onchange = function () { DEV_OUTLINE = this.checked; renderHotspots(); };
    $('dvUnl').onchange = function () { DEV_UNLOCK = this.checked; };
    $('dvGo').onclick = function () { S.routeDecoded = true; S.visited.stairs = true; DEV_UNLOCK = $('dvUnl').checked; go($('dvZ').value, +$('dvI').value); };
    $('dvReset').onclick = function () { localStorage.removeItem(KEY); location.reload(); };
    $('frame').addEventListener('click', function (e) {
      var r = $('frame').getBoundingClientRect(), x = ((e.clientX - r.left) / r.width).toFixed(2), y = ((e.clientY - r.top) / r.height).toFixed(2);
      $('dvOutTa').value = "{ type: 'go', label: 'LABEL', to: { zone: 'ZONE', index: 0 }, r: 0.08, zone: '" + S.zone + "', file: '" + node().file + "', x: " + x + ', y: ' + y + ' },';
    });
  }

  // ---------- boot ----------
  if (S.role && W.players[S.role] && !Q.get('logout')) startGame(false); else showLogin();
})();
