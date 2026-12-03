/* TRIGGER flow editor (admin only).
   - Draw rectangles on a picture: LINKS (lead to another picture), OBJECTS (the 7 pieces) and CLUES.
   - Add photos to an area (or a new area) and delete photos.
   - Flowchart of all pictures with the start, objects and clues marked.
   Saves to data/flow.js through tools/admin_server.js (password protected, local only). */
(function () {
  'use strict';
  var M = window.MANIFEST || {}, W = window.WORLD || { zones: [], hotspots: [] }, T = window.TRG;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  var WHO = { A: 'Alpha', B: 'Bravo', '': 'Both' };

  // ================= data =================
  var F = clone(window.FLOW || {});
  var migrated = norm();
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function norm() {
    F.version = 1; F.links = F.links || {}; F.entries = F.entries || {}; F.layout = F.layout || {}; F.areas = F.areas || {};
    if (Array.isArray(F.items)) return 0;
    // First run: bring the objects and clues over from world.js (circles -> rectangles).
    F.items = [];
    (W.hotspots || []).forEach(function (h) {
      if (h.type !== 'piece' && h.type !== 'clue') return;
      var z = W.zones.filter(function (z) { return z.id === h.zone; })[0]; if (!z) return;
      var f = z.files ? z.files.filter(function (f) { return f.file === h.file; })[0] : null;
      var key = f ? f.folder + '/' + f.file : z.folder + '/' + h.file, r = h.r || 0.1;
      F.items.push({ id: newId(), type: h.type, key: key, x: r3(clamp(h.x - r, 0, 1)), y: r3(clamp(h.y - r * 0.75, 0, 1)), w: r3(2 * r), h: r3(1.5 * r),
        n: h.n, word: h.word, 'for': h['for'] || '', label: h.label || '', text: h.text || '' });
    });
    return F.items.length;
  }
  function newId() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var PICS = [], BY = {}, FOLDERS = [], SERVER = {}, autoPos = {};
  W.zones.forEach(function (z) {
    (z.files || []).forEach(function (f) { SERVER[f.folder + '/' + f.file] = z.name; });
    if (z.final && z.folder) (M[z.folder] || []).forEach(function (f) { SERVER[z.folder + '/' + f] = z.name; });
  });
  var zoneOrder = W.zones.map(function (z) { return z.folder; }).filter(Boolean);
  function rebuild(manifest) {
    if (manifest) M = window.MANIFEST = manifest;
    PICS = []; BY = {}; FOLDERS = [];
    Object.keys(M).sort(function (a, b) {
      var ia = zoneOrder.indexOf(a), ib = zoneOrder.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
    }).forEach(function (folder) {
      FOLDERS.push(folder);
      M[folder].forEach(function (file, i) {
        var p = { key: folder + '/' + file, folder: folder, file: file, idx: i, n: M[folder].length };
        PICS.push(p); BY[p.key] = p;
      });
    });
    autoPos = computeAreaLayout();
    H = health();
  }
  function areaName(folder) {
    var z = W.zones.filter(function (z) { return z.folder === folder; })[0];
    return z ? z.name : (F.areas[folder] && F.areas[folder].name) || folder;
  }
  function picName(key) { var p = BY[key]; if (!p) return '(deleted picture)'; return areaName(p.folder) + ' #' + (p.idx + 1) + (SERVER[key] ? ' · ' + SERVER[key] : ''); }
  function url(key) { var p = BY[key]; return 'assets/img/' + p.folder.split('/').map(encodeURIComponent).join('/') + '/' + encodeURIComponent(p.file); }
  function links(key) { return F.links[key] || []; }
  function itemsOn(key) { return F.items.filter(function (i) { return i.key === key; }); }
  function incoming(key) {
    var out = [];
    Object.keys(F.links).forEach(function (from) { F.links[from].forEach(function (l) { if (l.to === key) out.push({ from: from, link: l }); }); });
    return out;
  }
  function entryOf(folder) { return F.entries[folder] && BY[F.entries[folder]] ? F.entries[folder] : (M[folder] ? folder + '/' + M[folder][0] : null); }
  function startKey() { return F.start && BY[F.start] ? F.start : PICS[0] && PICS[0].key; }

  // Reachability, the way the game behaves: start picture, map travel to each area's entry, links,
  // and stepping along the folder from pictures that have no links.
  var H = { reach: {} };
  function health() {
    var seen = {}, q = [];
    function push(k) { if (k && BY[k] && !seen[k]) { seen[k] = 1; q.push(k); } }
    push(startKey());
    W.zones.forEach(function (z) { if (z.map && z.folder) push(entryOf(z.folder)); });
    while (q.length) {
      var k = q.shift(), ls = links(k).filter(function (l) { return BY[l.to]; });
      if (ls.length) ls.forEach(function (l) { push(l.to); });
      else { var p = BY[k], fl = M[p.folder]; if (p.idx > 0) push(p.folder + '/' + fl[p.idx - 1]); if (p.idx < fl.length - 1) push(p.folder + '/' + fl[p.idx + 1]); }
    }
    return { reach: seen };
  }

  // Pieces must be numbered 1..N; their words in order are the Case Board answer.
  function caseInfo() {
    var ps = F.items.filter(function (i) { return i.type === 'piece'; }), by = {}, max = 0, dup = [];
    ps.forEach(function (p) { var n = +p.n || 0; if (by[n]) dup.push(n); by[n] = p; max = Math.max(max, n); });
    var missing = [], words = [];
    for (var i = 1; i <= max; i++) { if (!by[i]) missing.push(i); else words.push(String(by[i].word || '').trim()); }
    var ok = max > 0 && !missing.length && !dup.length && words.every(Boolean);
    return { ok: ok, total: max, by: by, missing: missing, dup: dup, phrase: words.join(' ') };
  }

  // ================= undo / dirty / save =================
  var undo = [], dirty = false;
  function snap() { undo.push(JSON.stringify(F)); if (undo.length > 150) undo.shift(); }
  function changed() {
    dirty = true; H = health();
    setStatus('Unsaved changes', 'dirty');
    try { localStorage.setItem('trg_flow_draft', JSON.stringify({ t: Date.now(), flow: F })); } catch (e) {}
  }
  function doUndo() {
    if (!undo.length) return toast('Nothing to undo');
    F = JSON.parse(undo.pop()); norm(); sel = null; changed(); renderAll();
  }
  function setStatus(t, cls) { var s = $('status'); s.textContent = t; s.className = 'status ' + (cls || ''); }
  function cleaned() {
    var out = clone(F), ci = caseInfo();
    Object.keys(out.links).forEach(function (k) { if (!out.links[k].length || !BY[k]) delete out.links[k]; });
    Object.keys(out.layout).forEach(function (k) { if (!BY[k]) delete out.layout[k]; else { out.layout[k].x = Math.round(out.layout[k].x); out.layout[k].y = Math.round(out.layout[k].y); } });
    Object.keys(out.entries).forEach(function (k) { if (!BY[out.entries[k]]) delete out.entries[k]; });
    Object.keys(out.areas).forEach(function (k) { if (!M[k]) delete out.areas[k]; });
    if (ci.ok && T) { out.caseHash = T.hash(ci.phrase); out.piecesTotal = ci.total; }
    return out;
  }
  function save() {
    setStatus('Saving…');
    return api('api/flow', JSON.stringify(cleaned()), 'application/json').then(function () {
      dirty = false; setStatus('Saved ' + new Date().toLocaleTimeString());
      try { localStorage.removeItem('trg_flow_draft'); } catch (e) {}
      var ci = caseInfo(); if (!ci.ok) toast('Saved. Note: the objects do not form a complete 1-' + (ci.total || 7) + ' sequence yet.');
    }).catch(function (e) { setStatus('Save failed: ' + e.message, 'err'); throw e; });
  }
  function api(path, body, type) {
    return fetch(path, { method: 'POST', headers: { 'Content-Type': type || 'application/json', 'X-Admin-Key': KEY }, body: body })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401) { lock(); throw new Error('wrong password'); } if (!r.ok) throw new Error(j.error || 'request failed'); return j; }); });
  }
  function download() {
    var txt = '/* Generated by admin.html. Picture-to-picture links (the "flow"). Edit with the admin editor. */\nwindow.FLOW = ' + JSON.stringify(cleaned(), null, 1) + ';\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); a.download = 'flow.js'; a.click();
    toast('Downloaded flow.js. Put it in the data folder.');
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  var toastT;
  function toast(t) { var el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.add('hidden'); }, 3200); }

  // ================= admin gate =================
  var KEY = '';
  try { KEY = sessionStorage.getItem('trg_admin_key') || ''; } catch (e) {}
  function lock() { KEY = ''; try { sessionStorage.removeItem('trg_admin_key'); } catch (e) {} $('app').classList.add('hidden'); $('gate').classList.remove('hidden'); $('gateForm').classList.remove('hidden'); $('gateMsg').textContent = 'Enter the admin password.'; $('gatePass').value = ''; $('gatePass').focus(); }
  function login(k, quiet) {
    return fetch('api/login', { method: 'POST', headers: { 'X-Admin-Key': k } }).then(function (r) {
      if (!r.ok) { if (!quiet) $('gateErr').textContent = 'Wrong password.'; return false; }
      KEY = k; try { sessionStorage.setItem('trg_admin_key', k); } catch (e) {}
      $('gate').classList.add('hidden'); $('app').classList.remove('hidden'); boot(); return true;
    });
  }
  fetch('api/ping').then(function (r) { return r.json(); }).then(function (j) {
    if (!j.admin) throw 0;
    if (KEY) login(KEY, true).then(function (ok) { if (!ok) lock(); }); else lock();
  }).catch(function () {
    $('gateMsg').innerHTML = 'The flow editor only works through the local admin server. In the project folder run:' +
      '<code>ADMIN_PASSWORD=yourpassword node tools/admin_server.js</code>then open <b>http://127.0.0.1:5501/admin.html</b>';
  });
  $('gateForm').onsubmit = function (e) { e.preventDefault(); $('gateErr').textContent = ''; login($('gatePass').value); };
  $('btnLogout').onclick = function () { if (dirty && !confirm('You have unsaved changes. Lock anyway?')) return; dirty = false; lock(); };

  // ================= boot =================
  var booted = false, cur = null, sel = null, tab = 'editor', mode = 'link';
  function boot() {
    if (booted) return; booted = true;
    rebuild();
    try {
      var d = JSON.parse(localStorage.getItem('trg_flow_draft') || 'null');
      if (d && d.flow && JSON.stringify(d.flow) !== JSON.stringify(F) && confirm('Restore unsaved changes from ' + new Date(d.t).toLocaleString() + '?')) { F = d.flow; norm(); changed(); }
    } catch (e) {}
    if (migrated) { changed(); toast('Imported ' + migrated + ' objects and clues from world.js. Save to keep them in flow.js.'); }
    var h = decodeURIComponent(location.hash.slice(1));
    cur = BY[h] ? h : startKey();
    renderAll();
    window.addEventListener('resize', function () { fit(); renderItemsAndRects(); if (tab === 'graph') renderGraph(); });
  }
  function renderAll() { renderList(); openPic(cur, true); if (tab === 'graph') renderGraph(); }

  // ================= thumbnails =================
  var TH = {}, thQ = [], thBusy = 0, thWait = {}, thSaveT;
  try { TH = JSON.parse(localStorage.getItem('trg_thumbs_v1') || '{}'); } catch (e) { TH = {}; }
  function thumb(key, cb) {
    if (!BY[key]) return;
    if (TH[key]) return cb(TH[key]);
    (thWait[key] = thWait[key] || []).push(cb);
    if (thWait[key].length === 1) { thQ.push(key); pump(); }
  }
  function pump() {
    while (thBusy < 4 && thQ.length) (function (key) {
      thBusy++;
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = 120; c.height = 160;
        var g = c.getContext('2d'), s = Math.max(120 / im.naturalWidth, 160 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
        g.drawImage(im, (120 - w) / 2, (160 - h) / 2, w, h);
        done(c.toDataURL('image/jpeg', 0.72));
      };
      im.onerror = function () { done(''); };
      im.src = BY[key] ? url(key) : '';
      function done(d) {
        thBusy--; if (d) TH[key] = d;
        (thWait[key] || []).forEach(function (f) { f(d); }); delete thWait[key];
        clearTimeout(thSaveT); thSaveT = setTimeout(function () { try { localStorage.setItem('trg_thumbs_v1', JSON.stringify(TH)); } catch (e) {} }, 1500);
        pump();
      }
    })(thQ.shift());
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { var im = e.target; io.unobserve(im); thumb(im.getAttribute('data-k'), function (d) { if (d) im.src = d; }); } });
  }, { rootMargin: '200px' }) : null;
  function lazyThumbs(root) {
    each(root.querySelectorAll('img[data-k]'), function (im) {
      var k = im.getAttribute('data-k');
      if (TH[k]) im.src = TH[k]; else if (io) io.observe(im); else thumb(k, function (d) { if (d) im.src = d; });
    });
  }
  function timg(key) { return '<img data-k="' + esc(key) + '" alt="">'; }

  // ================= sidebar =================
  var openFolders = {};
  function renderList() {
    var q = $('search').value.trim().toLowerCase(), fd = $('fDead').checked, fu = $('fUnreach').checked, fo = $('fItems').checked;
    var list = $('list'), st = list.scrollTop, html = '', sk = startKey();
    if (cur && BY[cur]) openFolders[BY[cur].folder] = true;
    FOLDERS.forEach(function (folder) {
      var name = areaName(folder), items = '', dead = 0, shown = 0;
      M[folder].forEach(function (file, i) {
        var k = folder + '/' + file, out = links(k).length, inn = incoming(k).length, isDead = !out, un = !H.reach[k], its = itemsOn(k);
        var np = its.filter(function (x) { return x.type === 'piece'; }), nc = its.length - np.length;
        if (isDead) dead++;
        if (q && (k + ' ' + name).toLowerCase().indexOf(q) < 0) return;
        if (fd && !isDead) return; if (fu && !un) return; if (fo && !its.length && k !== sk) return;
        shown++;
        items += '<button class="item' + (k === cur ? ' cur' : '') + (isDead ? ' dead' : '') + (un ? ' unreach' : '') + '" data-k="' + esc(k) + '">' + timg(k) +
          '<span class="nm">#' + (i + 1) + ' ' + esc(file.replace(/^IMG_\d{8}_/, '').replace(/\.\w+$/, '')) + (SERVER[k] ? ' · SERVER' : '') + '</span>' +
          (k === sk ? '<span class="badge st">START</span>' : '') +
          (np.length ? '<span class="badge ob" title="objects">◆' + np.map(function (p) { return p.n; }).join(',') + '</span>' : '') +
          (nc ? '<span class="badge cl" title="clues">✎' + (nc > 1 ? nc : '') + '</span>' : '') +
          (out ? '<span class="badge out">↗' + out + '</span>' : '') + (inn ? '<span class="badge in">↙' + inn + '</span>' : '') + '</button>';
      });
      if (!shown) return;
      html += '<details data-f="' + esc(folder) + '"' + (openFolders[folder] || q || fd || fu || fo ? ' open' : '') + '><summary>' + esc(name) + ' <small>' + M[folder].length + '</small>' +
        (dead ? '<span class="warn" title="pictures with no links">' + dead + ' no exits</span>' : '') + '</summary>' + items + '</details>';
    });
    list.innerHTML = html || '<p class="muted" style="padding:10px">Nothing matches.</p>';
    list.scrollTop = st;
    lazyThumbs(list);
    each(list.querySelectorAll('details'), function (d) { d.ontoggle = function () { openFolders[d.getAttribute('data-f')] = d.open; }; });
    each(list.querySelectorAll('.item'), function (b) { b.onclick = function () { openPic(b.getAttribute('data-k')); }; });
  }
  $('search').oninput = renderList; $('fDead').onchange = renderList; $('fUnreach').onchange = renderList; $('fItems').onchange = renderList;

  // ================= editor =================
  function openPic(key, keepSel) {
    if (!BY[key]) key = startKey();
    if (!key) return;
    if (key !== cur || !keepSel) sel = null;
    cur = key;
    history.replaceState(null, '', '#' + encodeURIComponent(key));
    var img = $('pic');
    if (img.getAttribute('src') !== url(key)) { img.onload = function () { fit(); }; img.src = url(key); } else fit();
    renderItemsAndRects(); renderCaption(); renderInsp();
    each(document.querySelectorAll('#list .item'), function (b) { b.classList.toggle('cur', b.getAttribute('data-k') === key); });
    var curEl = document.querySelector('#list .item.cur');
    if (!curEl) { openFolders[BY[key].folder] = true; renderList(); curEl = document.querySelector('#list .item.cur'); }
    if (curEl && curEl.scrollIntoView) curEl.scrollIntoView({ block: 'nearest' });
  }
  function fit() {
    var img = $('pic'), st = $('stage'), f = $('frame');
    if (!img.naturalWidth) return;
    var sw = st.clientWidth - 24, sh = st.clientHeight - 24, ar = img.naturalWidth / img.naturalHeight, w = sw, h = sw / ar;
    if (h > sh) { h = sh; w = sh * ar; }
    f.style.width = w + 'px'; f.style.height = h + 'px';
  }
  function renderCaption() {
    var p = BY[cur], isE = entryOf(p.folder) === cur, isS = startKey() === cur;
    $('capText').innerHTML = '<b>' + esc(areaName(p.folder)) + '</b> #' + (p.idx + 1) + ' / ' + p.n + '<small>' + esc(p.file) + '</small>' +
      (isS ? '<span class="tagS">START</span>' : '') + (isE ? '<span class="tagS tagE">AREA ENTRY</span>' : '');
    $('btnEntry').disabled = isE; $('btnStart').disabled = isS;
    $('prevPic').disabled = p.idx === 0; $('nextPic').disabled = p.idx === p.n - 1;
  }
  function stepPic(d) { var p = BY[cur], f = M[p.folder][p.idx + d]; if (f) openPic(p.folder + '/' + f); }
  $('prevPic').onclick = function () { stepPic(-1); }; $('nextPic').onclick = function () { stepPic(1); };
  $('btnEntry').onclick = function () { snap(); F.entries[BY[cur].folder] = cur; changed(); renderCaption(); renderList(); toast('Map travel to ' + areaName(BY[cur].folder) + ' now lands here.'); };
  $('btnStart').onclick = function () { snap(); F.start = cur; changed(); renderCaption(); renderList(); toast('Players now start the game on this picture.'); };

  // draw mode
  function setMode(m) { mode = m; each(document.querySelectorAll('[data-mode]'), function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === m); }); $('frame').setAttribute('data-mode', m); }
  each(document.querySelectorAll('[data-mode]'), function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode')); }; });
  setMode('link');

  // Rectangles on the current picture: links + objects + clues.
  function rectsHere() {
    var out = links(cur).map(function (l) { return { kind: 'link', o: l }; });
    if ($('showItems').checked) itemsOn(cur).forEach(function (i) { out.push({ kind: i.type, o: i }); });
    return out;
  }
  function getRect(id) {
    var l = links(cur).filter(function (l) { return l.id === id; })[0];
    if (l) return { kind: 'link', o: l };
    var i = F.items.filter(function (i) { return i.id === id; })[0];
    return i ? { kind: i.type, o: i } : null;
  }
  function rectLabel(r) {
    var o = r.o;
    if (r.kind === 'link') return o.label || (BY[o.to] ? '→ ' + picName(o.to) : 'not linked');
    if (r.kind === 'piece') return 'OBJECT ' + (o.n || '?') + ' · ' + (o.word || '?') + ' · ' + WHO[o['for'] || ''];
    return 'CLUE · ' + WHO[o['for'] || ''] + (o.label ? ' · ' + o.label : '');
  }
  function renderItemsAndRects() {
    var box = $('rects'); box.innerHTML = '';
    rectsHere().forEach(function (r) {
      var o = r.o, d = document.createElement('div');
      d.className = 'r k-' + r.kind + (o.id === sel ? ' sel' : '') + (r.kind === 'link' && !BY[o.to] ? ' nolink' : '');
      d.setAttribute('data-id', o.id);
      d.style.left = o.x * 100 + '%'; d.style.top = o.y * 100 + '%'; d.style.width = o.w * 100 + '%'; d.style.height = o.h * 100 + '%';
      d.innerHTML = '<span class="lb">' + esc(rectLabel(r)) + '</span>' +
        '<i class="hd nw" data-h="nw"></i><i class="hd ne" data-h="ne"></i><i class="hd sw" data-h="sw"></i><i class="hd se" data-h="se"></i>';
      box.appendChild(d);
    });
  }
  $('showItems').onchange = function () { renderItemsAndRects(); };

  // Pointer: draw a new rectangle (of the current mode), move one, or resize from a corner.
  var drag = null;
  $('frame').addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var fr = $('frame').getBoundingClientRect(), px = (e.clientX - fr.left) / fr.width, py = (e.clientY - fr.top) / fr.height;
    var rEl = e.target.closest('.r'), hd = e.target.getAttribute('data-h');
    e.preventDefault(); $('frame').setPointerCapture(e.pointerId);
    if (rEl) {
      var r = getRect(rEl.getAttribute('data-id'));
      sel = r.o.id; renderItemsAndRects(); renderInsp();
      drag = { mode: hd ? 'resize' : 'move', h: hd, l: r.o, sx: px, sy: py, o: { x: r.o.x, y: r.o.y, w: r.o.w, h: r.o.h }, moved: false };
    } else drag = { mode: 'draw', sx: px, sy: py, moved: false };
  });
  $('frame').addEventListener('pointermove', function (e) {
    if (!drag) return;
    var fr = $('frame').getBoundingClientRect(), px = clamp((e.clientX - fr.left) / fr.width, 0, 1), py = clamp((e.clientY - fr.top) / fr.height, 0, 1);
    var dx = px - drag.sx, dy = py - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 0.006) return;
    if (!drag.moved) {
      drag.moved = true; snap();
      if (drag.mode === 'draw') {
        var o = { id: newId(), x: px, y: py, w: 0, h: 0 };
        if (mode === 'link') { o.to = null; o.label = ''; (F.links[cur] = F.links[cur] || []).push(o); }
        else {
          $('showItems').checked = true;
          o.type = mode; o.key = cur; o['for'] = mode === 'piece' ? 'A' : ''; o.label = ''; o.text = '';
          if (mode === 'piece') { var ci = caseInfo(); o.n = ci.missing[0] || ci.total + 1; o.word = ''; }
          F.items.push(o);
        }
        drag.l = o; drag.kind = mode; sel = o.id;
      }
    }
    var l = drag.l, b = drag.o;
    if (drag.mode === 'draw') { l.x = Math.min(drag.sx, px); l.y = Math.min(drag.sy, py); l.w = Math.abs(px - drag.sx); l.h = Math.abs(py - drag.sy); }
    else if (drag.mode === 'move') { l.x = clamp(b.x + dx, 0, 1 - b.w); l.y = clamp(b.y + dy, 0, 1 - b.h); }
    else {
      var x1 = b.x, y1 = b.y, x2 = b.x + b.w, y2 = b.y + b.h;
      if (drag.h.indexOf('w') >= 0) x1 = Math.min(px, x2 - 0.02); else x2 = Math.max(px, x1 + 0.02);
      if (drag.h.indexOf('n') >= 0) y1 = Math.min(py, y2 - 0.02); else y2 = Math.max(py, y1 + 0.02);
      l.x = x1; l.y = y1; l.w = x2 - x1; l.h = y2 - y1;
    }
    var el = document.querySelector('.r[data-id="' + l.id + '"]');
    if (!el) { renderItemsAndRects(); el = document.querySelector('.r[data-id="' + l.id + '"]'); }
    el.style.left = l.x * 100 + '%'; el.style.top = l.y * 100 + '%'; el.style.width = l.w * 100 + '%'; el.style.height = l.h * 100 + '%';
  });
  $('frame').addEventListener('pointerup', function () {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) { if (d.mode === 'draw') { sel = null; renderItemsAndRects(); renderInsp(); } return; }
    var l = d.l; ['x', 'y', 'w', 'h'].forEach(function (k) { l[k] = r3(l[k]); });
    if (d.mode === 'draw' && (l.w < 0.02 || l.h < 0.02)) { undo.pop(); removeRect(l.id); sel = null; renderItemsAndRects(); renderInsp(); return; }
    changed(); renderItemsAndRects(); renderInsp(); renderList();
    if (d.mode === 'draw') {
      if (d.kind === 'link') openPicker(l);
      else { var f = $(d.kind === 'piece' ? 'iWord' : 'iLabel'); if (f) f.focus(); }
    }
  });
  $('frame').addEventListener('dblclick', function (e) {
    var rEl = e.target.closest('.r'); if (!rEl) return;
    var r = getRect(rEl.getAttribute('data-id')); if (r && r.kind === 'link' && BY[r.o.to]) openPic(r.o.to);
  });

  function removeRect(id) {
    if (F.links[cur]) { F.links[cur] = F.links[cur].filter(function (l) { return l.id !== id; }); if (!F.links[cur].length) delete F.links[cur]; }
    F.items = F.items.filter(function (i) { return i.id !== id; });
  }
  function delRect(id) { snap(); removeRect(id); sel = null; changed(); renderItemsAndRects(); renderInsp(); renderList(); }
  function addBack(l) {
    if (!BY[l.to]) return;
    if (links(l.to).some(function (b) { return b.to === cur; })) return toast('That picture already links back here.');
    snap();
    (F.links[l.to] = F.links[l.to] || []).push({ id: newId(), x: 0.3, y: 0.84, w: 0.4, h: 0.14, to: cur, label: 'Go back' });
    changed(); renderInsp(); renderList();
    toast('Added a "Go back" area at the bottom of the target. Open it to adjust.');
  }

  // ================= inspector =================
  function field(id, label, value, ph, ta) {
    return '<label class="f" for="' + id + '">' + label + '</label>' + (ta
      ? '<textarea class="full" id="' + id + '" rows="4" placeholder="' + esc(ph || '') + '">' + esc(value) + '</textarea>'
      : '<input class="full" id="' + id + '" value="' + esc(value) + '" placeholder="' + esc(ph || '') + '">');
  }
  function whoSel(v) {
    return '<label class="f">Visible to</label><div class="seg" id="iFor">' + ['A', 'B', ''].map(function (k) {
      return '<button class="btn sm' + ((v || '') === k ? ' on' : '') + '" data-v="' + k + '">' + WHO[k] + '</button>';
    }).join('') + '</div>';
  }
  // bind an input to a field, with one undo step per editing session
  function bind(id, obj, key, after) {
    var el = $(id); if (!el) return;
    el.onfocus = function () { el._snapped = false; };
    el.oninput = function () {
      if (key === 'word') el.value = el.value.toUpperCase();
      if (!el._snapped) { snap(); el._snapped = true; }
      obj[key] = el.value; changed(); renderItemsAndRects(); if (after) after();
    };
    el.onchange = function () { renderList(); };
  }
  function renderInsp() {
    var box = $('insp'), html = '', r = sel && getRect(sel), o = r && r.o;
    if (r && r.kind === 'link') {
      html += '<div class="sec"><h3>Link</h3>' + field('iLabel', 'Label (shown when players hover)', o.label, 'e.g. Enter the EC lab') +
        '<label class="f">Takes players to</label>' +
        (BY[o.to] ? '<div class="target" id="iTarget">' + timg(o.to) + '<div><b>' + esc(picName(o.to)) + '</b><br><small class="muted">click to change</small></div></div>'
          : '<div class="target none" id="iTarget"><div><b>Not linked yet</b><br><small>Click to choose a picture</small></div></div>') +
        '<div class="row">' + (BY[o.to] ? '<button class="btn sm" id="iGo">Open target</button><button class="btn sm" id="iBack">Add way back</button>' : '') +
        '<button class="btn sm danger" id="iDel">Delete</button></div></div>';
    } else if (r && r.kind === 'piece') {
      var ci = caseInfo();
      html += '<div class="sec"><h3 class="ob">Object (piece)</h3>' +
        '<label class="f">Piece number</label><select id="iN">' + range(Math.max(7, ci.total + 1)).map(function (n) { return '<option' + (+o.n === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
        (ci.dup.indexOf(+o.n) >= 0 ? '<div class="note bad">Another object also uses number ' + o.n + '.</div>' : '') +
        field('iWord', 'Word on the piece (part of the final message)', o.word, 'e.g. FOLLOW') + whoSel(o['for']) +
        field('iLabel', 'Title players see', o.label, 'e.g. A black pouch') +
        field('iText', 'Text players read', o.text, 'A torn card stamped PIECE 1 / 7 : "FOLLOW".', true) +
        '<div class="row"><button class="btn sm danger" id="iDel">Delete</button></div></div>';
    } else if (r && r.kind === 'clue') {
      html += '<div class="sec"><h3 class="cl">Clue</h3>' + whoSel(o['for']) +
        field('iLabel', 'Title players see', o.label, 'e.g. Sticky note') +
        field('iText', 'Text players read', o.text, 'e.g. "Library cabinet = Sheet 1."', true) +
        '<div class="row"><button class="btn sm danger" id="iDel">Delete</button></div></div>';
    } else {
      html += '<div class="sec"><h3>How to</h3><div class="note">Pick <b>Link</b>, <b>Object</b> or <b>Clue</b> under the picture (or press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>), then drag on the picture to draw it.<br>' +
        'Drag to move, corners to resize, <kbd>Del</kbd> deletes, double-click a link to follow it.<br>' +
        '<kbd>←</kbd> <kbd>→</kbd> previous/next picture · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>Ctrl</kbd>+<kbd>S</kbd> save</div></div>';
    }
    var outs = links(cur), ins = incoming(cur), its = itemsOn(cur);
    if (!outs.length) html += '<div class="note warn">No exits from this picture. In the game, players can only step to the previous/next picture in this folder from here.</div>';
    if (!H.reach[cur]) html += '<div class="note bad">Players cannot reach this picture. Link to it from somewhere, or make it the area entry.</div>';
    html += '<div class="sec"><h3>Exits from here (' + outs.length + ')</h3>' + (outs.length ? outs.map(function (l) {
      return '<div class="lk' + (l.id === sel ? ' sel' : '') + '" data-sel="' + l.id + '">' + (BY[l.to] ? timg(l.to) : '<span class="thumbph"></span>') +
        '<div><b>' + esc(l.label || '(no label)') + '</b>' + esc(BY[l.to] ? picName(l.to) : 'not linked') + '</div></div>';
    }).join('') : '<p class="muted">None</p>') + '</div>';
    html += '<div class="sec"><h3>Ways in (' + ins.length + ')</h3>' + (ins.length ? ins.map(function (x) {
      return '<div class="lk" data-from="' + esc(x.from) + '" data-id="' + x.link.id + '">' + timg(x.from) + '<div><b>' + esc(x.link.label || '(no label)') + '</b>from ' + esc(picName(x.from)) + '</div></div>';
    }).join('') : '<p class="muted">None</p>') + '</div>';
    if (its.length) html += '<div class="sec"><h3>Objects &amp; clues here</h3>' + its.map(function (i) {
      return '<div class="lk' + (i.id === sel ? ' sel' : '') + '" data-sel="' + i.id + '"><span class="chip ' + (i.type === 'piece' ? 'ob' : 'cl') + '">' + (i.type === 'piece' ? i.n : '✎') + '</span><div><b>' + esc(rectLabel({ kind: i.type, o: i })) + '</b>' + esc(i.label || '') + '</div></div>';
    }).join('') + '</div>';
    html += caseBoardHtml();
    box.innerHTML = html; lazyThumbs(box);

    if (o) {
      $('iDel').onclick = function () { delRect(o.id); };
      bind('iLabel', o, 'label');
      if (r.kind === 'link') {
        $('iTarget').onclick = function () { openPicker(o); };
        if ($('iGo')) $('iGo').onclick = function () { openPic(o.to); };
        if ($('iBack')) $('iBack').onclick = function () { addBack(o); };
      } else {
        bind('iText', o, 'text');
        bind('iWord', o, 'word', refreshCase);
        if ($('iN')) $('iN').onchange = function () { snap(); o.n = +this.value; changed(); renderInsp(); renderItemsAndRects(); renderList(); };
        each(box.querySelectorAll('#iFor [data-v]'), function (b) { b.onclick = function () { snap(); o['for'] = b.getAttribute('data-v'); changed(); renderInsp(); renderItemsAndRects(); }; });
      }
    }
    wireCase(box);
    each(box.querySelectorAll('[data-sel]'), function (e) { e.onclick = function () { sel = e.getAttribute('data-sel'); renderItemsAndRects(); renderInsp(); }; });
    each(box.querySelectorAll('[data-from]'), function (e) { e.onclick = function () { var id = e.getAttribute('data-id'); openPic(e.getAttribute('data-from')); sel = id; renderItemsAndRects(); renderInsp(); }; });
  }
  function range(n) { var a = []; for (var i = 1; i <= n; i++) a.push(i); return a; }
  function caseBoardHtml() {
    var ci = caseInfo(), clues = F.items.filter(function (i) { return i.type === 'clue'; }), h = '<div class="sec" id="caseSec"><h3>All objects</h3>';
    for (var n = 1; n <= Math.max(ci.total, 7); n++) {
      var p = ci.by[n];
      h += p ? '<div class="lk' + (p.id === sel ? ' sel' : '') + '" data-goitem="' + p.id + '"><span class="chip ob">' + n + '</span><div><b>' + esc(p.word || '(no word)') + ' · ' + WHO[p['for'] || ''] + '</b>' + esc(picName(p.key)) + '</div></div>'
        : '<div class="lk miss"><span class="chip">' + n + '</span><div><b>missing</b>draw an Object to place it</div></div>';
    }
    h += ci.ok ? '<div class="note">Case Board answer: <b>' + esc(ci.phrase) + '</b>' + (T && T.hash(ci.phrase) !== W.caseHash ? '<br>This differs from world.js; the new answer is used once you save.' : '') + '</div>'
      : '<div class="note warn">The Case Board answer is the words of objects 1, 2, 3… in order. ' + (ci.missing.length ? 'Missing: ' + ci.missing.join(', ') + '. ' : '') + (ci.dup.length ? 'Duplicate numbers: ' + ci.dup.join(', ') + '. ' : '') + 'Until this is complete the old answer stays.</div>';
    h += '<h3 style="margin-top:14px">All clues (' + clues.length + ')</h3>' + (clues.length ? clues.map(function (c) {
      return '<div class="lk' + (c.id === sel ? ' sel' : '') + '" data-goitem="' + c.id + '"><span class="chip cl">✎</span><div><b>' + esc(c.label || '(no title)') + ' · ' + WHO[c['for'] || ''] + '</b>' + esc(picName(c.key)) + '</div></div>';
    }).join('') : '<p class="muted">None</p>');
    return h + '</div>';
  }
  function wireCase(root) {
    each(root.querySelectorAll('[data-goitem]'), function (e) {
      e.onclick = function () {
        var it = F.items.filter(function (i) { return i.id === e.getAttribute('data-goitem'); })[0]; if (!it || !BY[it.key]) return;
        if (tab !== 'editor') switchTab('editor');
        $('showItems').checked = true; openPic(it.key); sel = it.id; renderItemsAndRects(); renderInsp();
      };
    });
  }
  function refreshCase() { var s = $('caseSec'); if (!s) return; var d = document.createElement('div'); d.innerHTML = caseBoardHtml(); s.replaceWith(d.firstChild); wireCase($('insp')); }

  // ================= picker =================
  var pkLink = null;
  function openPicker(l) {
    pkLink = l;
    $('pkFolder').innerHTML = '<option value="">All areas</option>' + FOLDERS.map(function (f) { return '<option value="' + esc(f) + '">' + esc(areaName(f)) + ' (' + M[f].length + ')</option>'; }).join('');
    $('pkFolder').value = BY[l.to] ? BY[l.to].folder : BY[cur].folder;
    $('pkSearch').value = '';
    $('picker').classList.remove('hidden'); renderPicker(); $('pkSearch').focus();
  }
  function renderPicker() {
    var f = $('pkFolder').value, q = $('pkSearch').value.trim().toLowerCase(), html = '', last = '';
    PICS.forEach(function (p) {
      if (f && p.folder !== f) return;
      if (q && (p.key + ' ' + areaName(p.folder)).toLowerCase().indexOf(q) < 0) return;
      if (p.folder !== last) { html += '<div class="pkh">' + esc(areaName(p.folder)) + '</div>'; last = p.folder; }
      html += '<button class="pk' + (pkLink && pkLink.to === p.key ? ' cur' : '') + (p.key === cur ? ' self' : '') + '" data-k="' + esc(p.key) + '">' + timg(p.key) + '#' + (p.idx + 1) + (SERVER[p.key] ? ' · SERVER' : '') + '</button>';
    });
    var g = $('pkGrid'); g.innerHTML = html; g.scrollTop = 0; lazyThumbs(g);
    var c = g.querySelector('.pk.cur'); if (c) c.scrollIntoView({ block: 'center' });
    each(g.querySelectorAll('.pk'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-k');
        if (k === cur) return toast('A picture cannot link to itself.');
        snap(); pkLink.to = k; changed(); closePicker(); renderItemsAndRects(); renderInsp(); renderList();
      };
    });
  }
  function closePicker() { $('picker').classList.add('hidden'); pkLink = null; }
  $('pkFolder').onchange = renderPicker; $('pkSearch').oninput = renderPicker; $('pkClose').onclick = closePicker;
  $('picker').addEventListener('mousedown', function (e) { if (e.target === $('picker')) closePicker(); });

  // ================= add photos =================
  function slug(s) { return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40); }
  function openUpload() {
    var fs = $('upFolder');
    fs.innerHTML = FOLDERS.map(function (f) { return '<option value="' + esc(f) + '">' + esc(areaName(f)) + '</option>'; }).join('') + '<option value="__new">+ New area…</option>';
    fs.value = BY[cur] ? BY[cur].folder : FOLDERS[0];
    $('upFiles').value = ''; $('upName').value = ''; $('upMsg').textContent = ''; $('upGo').disabled = false;
    $('upNew').classList.add('hidden'); $('upload').classList.remove('hidden');
  }
  $('upFolder').onchange = function () { $('upNew').classList.toggle('hidden', this.value !== '__new'); if (this.value === '__new') $('upName').focus(); };
  $('btnAddPics').onclick = openUpload;
  $('upClose').onclick = function () { $('upload').classList.add('hidden'); };
  // Resize in the browser to the same size/format as the other photos (max 1920 px, WebP).
  function toWebp(file) {
    if (!window.createImageBitmap) return Promise.reject(new Error('browser too old'));
    return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); }).then(function (bm) {
      var s = Math.min(1, 1920 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('could not convert')); }, 'image/webp', 0.85); });
    });
  }
  $('upGo').onclick = function () {
    var files = Array.prototype.slice.call($('upFiles').files || []), folder = $('upFolder').value, newArea = null;
    if (!files.length) { $('upMsg').textContent = 'Choose one or more photos first.'; return; }
    if (folder === '__new') {
      var name = $('upName').value.trim(); if (!name) { $('upMsg').textContent = 'Give the new area a name.'; return; }
      folder = slug(name) || 'area'; var base = folder, i = 2; while (M[folder]) folder = base + '_' + i++;
      newArea = { name: name, floor: +$('upFloor').value };
    }
    $('upGo').disabled = true;
    var added = [], total = files.length, manifest = null;
    (function next() {
      if (!files.length) return finish(false);
      var f = files.shift();
      $('upMsg').textContent = 'Uploading ' + (added.length + 1) + ' / ' + total + '…';
      toWebp(f).then(function (blob) { return api('api/upload?folder=' + encodeURIComponent(folder), blob, 'image/webp'); })
        .then(function (j) { added.push(j.key); manifest = j.manifest; next(); })
        .catch(function (e) { $('upMsg').textContent = 'Failed on ' + f.name + ': ' + e.message; $('upGo').disabled = false; if (added.length) finish(true); });
    })();
    function finish(partial) {
      if (newArea) { snap(); F.areas[folder] = newArea; changed(); }
      rebuild(manifest);
      if (!partial) $('upload').classList.add('hidden');
      toast('Added ' + added.length + ' photo' + (added.length === 1 ? '' : 's') + ' to ' + areaName(folder) + '. Link them from another picture so players can reach them.');
      openFolders[folder] = true; renderList(); openPic(added[0]); if (tab === 'graph') renderGraph();
      if (newArea) save().catch(function () {});
    }
  };

  // ================= delete photo =================
  $('btnDelPic').onclick = function () {
    var k = cur, p = BY[k];
    if (SERVER[k]) return toast('Server room photos are fixed in world.js and cannot be deleted here.');
    var ins = incoming(k), its = itemsOn(k), parts = [];
    if (links(k).length) parts.push(links(k).length + ' link(s) from it');
    if (ins.length) parts.push(ins.length + ' link(s) pointing to it (they will become "not linked")');
    if (its.length) parts.push(its.length + ' object/clue(s) on it (they will be deleted)');
    if (startKey() === k) parts.push('it is the game START');
    if (!confirm('Delete this photo from the game?\n\n' + picName(k) + '\n' + (parts.length ? '\nThis also affects:\n- ' + parts.join('\n- ') + '\n' : '') +
      '\nThe file is moved to assets/.trash (not destroyed).')) return;
    api('api/delete', JSON.stringify({ key: k })).then(function (j) {
      var fl = M[p.folder], nb = fl[p.idx + 1] || fl[p.idx - 1];
      delete F.links[k]; delete F.layout[k];
      ins.forEach(function (x) { x.link.to = null; });
      F.items = F.items.filter(function (i) { return i.key !== k; });
      Object.keys(F.entries).forEach(function (f) { if (F.entries[f] === k) delete F.entries[f]; });
      if (F.start === k) delete F.start;
      undo = []; changed(); rebuild(j.manifest);
      sel = null; cur = nb ? p.folder + '/' + nb : startKey();
      renderAll();
      return save().then(function () { toast('Deleted. The file is in assets/.trash if you need it back (move it back, then click Rescan).'); });
    }).catch(function (e) { toast('Delete failed: ' + e.message); });
  };
  $('btnRescan').onclick = function () {
    api('api/manifest', '{}').then(function (j) { rebuild(j.manifest); renderAll(); toast('Photos rescanned: ' + PICS.length + ' pictures.'); }).catch(function (e) { toast(e.message); });
  };

  // ================= flowchart =================
  var NW = 96, NH = 128, VP = { x: 40, y: 40, k: 0.5 };
  function computeAreaLayout() {
    var pos = {}, X = 0, Y = 0, rowH = 0, MAXW = 3400, cols = 6, gx = NW + 24, gy = NH + 70, pad = 30, head = 64;
    FOLDERS.forEach(function (f) {
      var n = M[f].length, c = Math.min(cols, n), rows = Math.ceil(n / cols), bw = c * gx - 24 + pad * 2, bh = rows * gy - 20 + pad + head;
      if (X > 0 && X + bw > MAXW) { X = 0; Y += rowH + 70; rowH = 0; }
      M[f].forEach(function (file, i) { pos[f + '/' + file] = { x: X + pad + (i % cols) * gx, y: Y + head + Math.floor(i / cols) * gy }; });
      X += bw + 60; rowH = Math.max(rowH, bh);
    });
    return pos;
  }
  function computePathLayout() {
    var pos = {}, depth = {}, q = [], cols = {}, s = startKey(), maxRows = 0;
    depth[s] = 0; q.push(s);
    while (q.length) { var k = q.shift(); links(k).forEach(function (l) { if (BY[l.to] && depth[l.to] === undefined) { depth[l.to] = depth[k] + 1; q.push(l.to); } }); }
    PICS.forEach(function (p) { if (depth[p.key] !== undefined) { var d = depth[p.key]; cols[d] = (cols[d] || 0) + 1; pos[p.key] = { x: d * (NW + 110), y: (cols[d] - 1) * (NH + 80) }; maxRows = Math.max(maxRows, cols[d]); } });
    // Pictures that matter (start, objects, clues, linked) but are not on a link path from the start:
    // a compact row block under the flow. Everything else: the area grid further below.
    var important = {}; F.items.forEach(function (i) { important[i.key] = 1; });
    Object.keys(F.links).forEach(function (k) { if (F.links[k].length) { important[k] = 1; F.links[k].forEach(function (l) { if (l.to) important[l.to] = 1; }); } });
    var y0 = maxRows * (NH + 80) + 140, c = 0;
    PICS.forEach(function (p) { if (!pos[p.key] && important[p.key]) { pos[p.key] = { x: (c % 8) * (NW + 110), y: y0 + Math.floor(c / 8) * (NH + 110) }; c++; } });
    var rest = computeAreaLayout(), off = y0 + Math.ceil(c / 8) * (NH + 110) + 200;
    PICS.forEach(function (p) { if (!pos[p.key]) pos[p.key] = { x: rest[p.key].x, y: rest[p.key].y + off }; });
    return pos;
  }
  function pos(k) { return F.layout[k] || autoPos[k] || { x: 0, y: 0 }; }
  function visibleNodes() {
    var only = $('gLinked').checked, keep = {};
    if (only) {
      Object.keys(F.links).forEach(function (k) { if (F.links[k].length) { keep[k] = 1; F.links[k].forEach(function (l) { if (l.to) keep[l.to] = 1; }); } });
      F.items.forEach(function (i) { keep[i.key] = 1; }); keep[startKey()] = 1;
    }
    return PICS.filter(function (p) { return !only || keep[p.key]; });
  }
  function svgEl(t, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function txt(t, a) { var e = svgEl('text', a); e.textContent = t; return e; }
  function applyVP() { $('vp').setAttribute('transform', 'translate(' + VP.x + ',' + VP.y + ') scale(' + VP.k + ')'); }
  // pill-shaped tag on a node
  function pill(g, x, y, label, cls) {
    var w = 12 + label.length * 7.2, t = svgEl('g', { 'class': 'pill ' + cls, transform: 'translate(' + x + ',' + y + ')' });
    t.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: 18, rx: 9 }));
    t.appendChild(txt(label, { x: w / 2, y: 13 }));
    g.appendChild(t); return w;
  }

  function renderGraph() {
    var nodes = visibleNodes(), vis = {}; nodes.forEach(function (p) { vis[p.key] = 1; });
    var ga = $('gAreas'); ga.innerHTML = '';
    var bb = {};
    nodes.forEach(function (p) { var q = pos(p.key), b = bb[p.folder] = bb[p.folder] || { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }; b.x1 = Math.min(b.x1, q.x); b.y1 = Math.min(b.y1, q.y); b.x2 = Math.max(b.x2, q.x + NW); b.y2 = Math.max(b.y2, q.y + NH + 40); });
    if ($('gBoxes').checked) Object.keys(bb).forEach(function (f) {
      var b = bb[f], g = svgEl('g', { 'class': 'area' });
      g.appendChild(svgEl('rect', { x: b.x1 - 20, y: b.y1 - 58, width: b.x2 - b.x1 + 40, height: b.y2 - b.y1 + 78 }));
      g.appendChild(txt(areaName(f), { x: b.x1 - 6, y: b.y1 - 32 }));
      ga.appendChild(g);
    });
    var gn = $('gNodes'); gn.innerHTML = '';
    var sk = startKey(), entries = {}; W.zones.forEach(function (z) { if (z.folder) entries[entryOf(z.folder)] = 1; });
    var itemBy = {}; F.items.forEach(function (i) { (itemBy[i.key] = itemBy[i.key] || []).push(i); });
    nodes.forEach(function (p) {
      var q = pos(p.key), its = itemBy[p.key] || [], hasP = its.some(function (i) { return i.type === 'piece'; }), hasC = its.some(function (i) { return i.type === 'clue'; });
      var g = svgEl('g', { 'class': 'node' + (p.key === cur ? ' cur' : '') + (p.key === sk ? ' start' : entries[p.key] ? ' entry' : '') + (hasP ? ' obj' : hasC ? ' clue' : '') +
        (links(p.key).length ? '' : ' dead') + (H.reach[p.key] ? '' : ' unreach'), transform: 'translate(' + q.x + ',' + q.y + ')', 'data-k': p.key });
      if (p.key === sk) g.appendChild(svgEl('rect', { 'class': 'halo', x: -12, y: -12, width: NW + 24, height: NH + 24, rx: 14 }));
      g.appendChild(svgEl('rect', { 'class': 'bd', x: -3, y: -3, width: NW + 6, height: NH + 6 }));
      var im = svgEl('image', { x: 0, y: 0, width: NW, height: NH, preserveAspectRatio: 'xMidYMid slice' });
      thumb(p.key, function (d) { if (d) im.setAttribute('href', d); });
      g.appendChild(im);
      if (!links(p.key).length) g.appendChild(svgEl('circle', { 'class': 'dot', cx: NW - 10, cy: 10, r: 6 }));
      g.appendChild(txt('#' + (p.idx + 1) + (SERVER[p.key] ? ' SERVER' : ''), { x: NW / 2, y: NH + 18, 'class': 'num' }));
      // special markers: start flag, objects and clues
      if (p.key === sk) pill(g, NW / 2 - 34, -34, '▶ START', 'st');
      var px = -6, py = NH + 26;
      function add(label, cls) { var w = 12 + label.length * 7.2; if (px > -6 && px + w > NW + 10) { px = -6; py += 21; } px += pill(g, px, py, label, cls) + 3; }
      its.filter(function (i) { return i.type === 'piece'; }).sort(function (a, b) { return a.n - b.n; }).forEach(function (i) { add('◆' + i.n + ' ' + (i['for'] || 'AB'), 'ob'); });
      its.filter(function (i) { return i.type === 'clue'; }).forEach(function (i) { add('✎ ' + (i['for'] || 'AB'), 'cl'); });
      var title = svgEl('title', {}); title.textContent = picName(p.key) + '\n' + p.file + its.map(function (i) { return '\n' + rectLabel({ kind: i.type, o: i }); }).join(''); g.appendChild(title);
      gn.appendChild(g);
    });
    renderEdges(vis);
    applyVP();
  }
  function renderEdges(vis) {
    if (!vis) { vis = {}; visibleNodes().forEach(function (p) { vis[p.key] = 1; }); }
    var ge = $('gEdges'); ge.innerHTML = '';
    Object.keys(F.links).forEach(function (from) {
      if (!vis[from]) return;
      F.links[from].forEach(function (l) {
        if (!vis[l.to]) return;
        var a = pos(from), b = pos(l.to), ax = a.x + NW / 2, ay = a.y + NH / 2, bx = b.x + NW / 2, by = b.y + NH / 2;
        var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
        var t = Math.min((NW / 2 + 6) / Math.abs(dx || 1e-9), (NH / 2 + 6) / Math.abs(dy || 1e-9));
        var sx = ax + dx * t, sy = ay + dy * t, ex = bx - dx * t, ey = by - dy * t;
        var mx = (sx + ex) / 2 - dy / len * 18, my = (sy + ey) / 2 + dx / len * 18;
        var path = svgEl('path', { 'class': 'edge' + (from === cur || l.to === cur ? ' hi' : ''), d: 'M' + sx + ',' + sy + ' Q' + mx + ',' + my + ' ' + ex + ',' + ey });
        var tt = svgEl('title', {}); tt.textContent = (l.label ? l.label + ': ' : '') + picName(from) + ' → ' + picName(l.to); path.appendChild(tt);
        ge.appendChild(path);
      });
    });
  }
  function fitGraph() {
    var ns = visibleNodes(); if (!ns.length) return;
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    ns.forEach(function (p) { var q = pos(p.key); x1 = Math.min(x1, q.x); y1 = Math.min(y1, q.y - 60); x2 = Math.max(x2, q.x + NW); y2 = Math.max(y2, q.y + NH + 60); });
    var sv = $('graph'), W2 = sv.clientWidth, H2 = sv.clientHeight;
    VP.k = clamp(Math.min((W2 - 60) / (x2 - x1 + 40), (H2 - 60) / (y2 - y1 + 40)), 0.05, 2);
    VP.x = (W2 - (x2 - x1) * VP.k) / 2 - x1 * VP.k; VP.y = (H2 - (y2 - y1) * VP.k) / 2 - y1 * VP.k;
    applyVP();
  }
  $('gFit').onclick = fitGraph;
  $('gLinked').onchange = function () { renderGraph(); fitGraph(); };
  $('gBoxes').onchange = renderGraph;
  $('layArea').onclick = function () { snap(); F.layout = computeAreaLayout(); changed(); renderGraph(); fitGraph(); };
  $('layPath').onclick = function () { snap(); F.layout = computePathLayout(); changed(); renderGraph(); fitGraph(); };

  var gd = null, sv = $('graph');
  function toWorld(e) { var r = sv.getBoundingClientRect(); return { x: (e.clientX - r.left - VP.x) / VP.k, y: (e.clientY - r.top - VP.y) / VP.k }; }
  sv.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = sv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k2 = clamp(VP.k * Math.exp(-e.deltaY * 0.0015), 0.05, 3);
    VP.x = mx - (mx - VP.x) * (k2 / VP.k); VP.y = my - (my - VP.y) * (k2 / VP.k); VP.k = k2; applyVP();
  }, { passive: false });
  sv.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var n = e.target.closest('.node'), w = toWorld(e);
    sv.setPointerCapture(e.pointerId);
    if (n && e.shiftKey) {
      var k = n.getAttribute('data-k'), q = pos(k), rb = $('gRubber');
      gd = { mode: 'link', from: k }; rb.classList.remove('hidden');
      rb.setAttribute('x1', q.x + NW / 2); rb.setAttribute('y1', q.y + NH / 2); rb.setAttribute('x2', w.x); rb.setAttribute('y2', w.y);
    } else if (n) {
      var k2 = n.getAttribute('data-k'), p0 = pos(k2);
      gd = { mode: 'node', k: k2, el: n, ox: w.x - p0.x, oy: w.y - p0.y, moved: false };
    } else { gd = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: VP.x, vy: VP.y }; sv.classList.add('panning'); }
  });
  sv.addEventListener('pointermove', function (e) {
    if (!gd) return;
    var w = toWorld(e);
    if (gd.mode === 'pan') { VP.x = gd.vx + e.clientX - gd.sx; VP.y = gd.vy + e.clientY - gd.sy; applyVP(); }
    else if (gd.mode === 'link') { $('gRubber').setAttribute('x2', w.x); $('gRubber').setAttribute('y2', w.y); }
    else {
      if (!gd.moved) { gd.moved = true; snap(); }
      F.layout[gd.k] = { x: w.x - gd.ox, y: w.y - gd.oy };
      gd.el.setAttribute('transform', 'translate(' + F.layout[gd.k].x + ',' + F.layout[gd.k].y + ')');
      renderEdges();
    }
  });
  sv.addEventListener('pointerup', function (e) {
    if (!gd) return;
    var d = gd; gd = null; sv.classList.remove('panning');
    if (d.mode === 'link') {
      $('gRubber').classList.add('hidden');
      var t = document.elementsFromPoint(e.clientX, e.clientY).map(function (el) { return el.closest && el.closest('.node'); }).filter(Boolean)[0];
      var to = t && t.getAttribute('data-k');
      if (!to || to === d.from) return;
      snap();
      (F.links[d.from] = F.links[d.from] || []).push({ id: newId(), x: 0.35, y: 0.35, w: 0.3, h: 0.3, to: to, label: '' });
      changed(); cur = d.from; renderGraph(); renderList();
      toast('Linked. Open the Editor to place the clickable area on the picture.');
    } else if (d.mode === 'node') {
      if (d.moved) { changed(); renderGraph(); } else { cur = d.k; sel = null; renderGraph(); }
    }
  });
  sv.addEventListener('dblclick', function (e) { var n = e.target.closest('.node'); if (n) { switchTab('editor'); openPic(n.getAttribute('data-k')); } });

  // ================= tabs / keys / buttons =================
  function switchTab(t) {
    tab = t;
    each(document.querySelectorAll('.tab'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); });
    $('view-editor').classList.toggle('hidden', t !== 'editor'); $('view-graph').classList.toggle('hidden', t !== 'graph');
    if (t === 'graph') { renderGraph(); if (!switchTab.fitted) { fitGraph(); switchTab.fitted = true; } }
    else { renderList(); openPic(cur, true); }
  }
  each(document.querySelectorAll('.tab'), function (b) { b.onclick = function () { switchTab(b.getAttribute('data-tab')); }; });
  $('btnSave').onclick = function () { save().catch(function () {}); }; $('btnExport').onclick = download; $('btnUndo').onclick = doUndo;
  document.addEventListener('keydown', function (e) {
    if (!booted || !$('gate').classList.contains('hidden')) return;
    var typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName), modal = !$('picker').classList.contains('hidden') || !$('upload').classList.contains('hidden');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save().catch(function () {}); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); doUndo(); return; }
    if (e.key === 'Escape') { if (modal) { closePicker(); $('upload').classList.add('hidden'); } else { sel = null; renderItemsAndRects(); renderInsp(); } return; }
    if (typing || tab !== 'editor' || modal) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); delRect(sel); }
    if (e.key === 'ArrowLeft') stepPic(-1);
    if (e.key === 'ArrowRight') stepPic(1);
    if (e.key === '1') setMode('link'); if (e.key === '2') setMode('piece'); if (e.key === '3') setMode('clue');
  });
})();
