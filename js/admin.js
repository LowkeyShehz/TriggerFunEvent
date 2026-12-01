/* TRIGGER flow editor (admin only).
   Draw rectangles on a picture and link each one to another picture. The result is saved to data/flow.js,
   which the game reads. Saving needs tools/admin_server.js running and the admin password. */
(function () {
  'use strict';
  var M = window.MANIFEST || {}, W = window.WORLD || { zones: [], hotspots: [] };
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }

  // ================= data =================
  var F = clone(window.FLOW || {});
  norm();
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function norm() { F.version = 1; F.links = F.links || {}; F.entries = F.entries || {}; F.layout = F.layout || {}; }

  // Pictures, in the same order as the game (manifest order per folder).
  var PICS = [], BY = {}, FOLDERS = [];
  var zoneOrder = W.zones.map(function (z) { return z.folder; }).filter(Boolean);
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
  var SERVER = {};
  W.zones.forEach(function (z) { (z.files || []).forEach(function (f) { SERVER[f.folder + '/' + f.file] = z.name; }); });
  function areaName(folder) { var z = W.zones.filter(function (z) { return z.folder === folder; })[0]; return z ? z.name : folder; }
  function picName(key) { var p = BY[key]; if (!p) return '(missing) ' + key; return areaName(p.folder) + ' #' + (p.idx + 1) + (SERVER[key] ? ' · ' + SERVER[key] : ''); }
  function url(key) { var p = BY[key]; return 'assets/img/' + p.folder.split('/').map(encodeURIComponent).join('/') + '/' + encodeURIComponent(p.file); }
  function links(key) { return F.links[key] || []; }
  function incoming(key) {
    var out = [];
    Object.keys(F.links).forEach(function (from) { F.links[from].forEach(function (l) { if (l.to === key) out.push({ from: from, link: l }); }); });
    return out;
  }
  function entryOf(folder) { return F.entries[folder] || (M[folder] ? folder + '/' + M[folder][0] : null); }
  function startKey() { return F.start && BY[F.start] ? F.start : PICS[0] && PICS[0].key; }

  // Reachability exactly as the game behaves: start the game at F.start, the map takes you to each
  // area's entry picture, links move you around, and a picture with no links lets you step along its folder.
  function health() {
    var seen = {}, q = [];
    function push(k) { if (k && BY[k] && !seen[k]) { seen[k] = 1; q.push(k); } }
    push(startKey());
    FOLDERS.forEach(function (f) { push(entryOf(f)); });
    while (q.length) {
      var k = q.shift(), ls = links(k).filter(function (l) { return l.to; });
      if (ls.length) ls.forEach(function (l) { push(l.to); });
      else { var p = BY[k], fl = M[p.folder]; if (p.idx > 0) push(p.folder + '/' + fl[p.idx - 1]); if (p.idx < fl.length - 1) push(p.folder + '/' + fl[p.idx + 1]); }
    }
    return { reach: seen };
  }
  var H = health();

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
    var out = clone(F);
    Object.keys(out.links).forEach(function (k) { if (!out.links[k].length || !BY[k]) delete out.links[k]; });
    Object.keys(out.layout).forEach(function (k) { if (!BY[k]) delete out.layout[k]; else { out.layout[k].x = Math.round(out.layout[k].x); out.layout[k].y = Math.round(out.layout[k].y); } });
    return out;
  }
  function save() {
    setStatus('Saving…');
    fetch('api/flow', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': KEY }, body: JSON.stringify(cleaned()) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.j.error || 'save failed');
        dirty = false; setStatus('Saved ' + new Date().toLocaleTimeString());
        try { localStorage.removeItem('trg_flow_draft'); } catch (e) {}
      })
      .catch(function (e) { setStatus('Save failed: ' + e.message, 'err'); if (/password/.test(e.message)) lock(); });
  }
  function download() {
    var txt = '/* Generated by admin.html. Picture-to-picture links (the "flow"). Edit with the admin editor. */\nwindow.FLOW = ' + JSON.stringify(cleaned(), null, 1) + ';\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); a.download = 'flow.js'; a.click();
    toast('Downloaded flow.js. Put it in the data folder.');
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  var toastT;
  function toast(t) { var el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.add('hidden'); }, 2600); }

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
  var booted = false, cur = null, sel = null, tab = 'editor';
  function boot() {
    if (booted) return; booted = true;
    try {
      var d = JSON.parse(localStorage.getItem('trg_flow_draft') || 'null');
      if (d && d.flow && JSON.stringify(d.flow) !== JSON.stringify(F) && confirm('Restore unsaved changes from ' + new Date(d.t).toLocaleString() + '?')) { F = d.flow; norm(); changed(); }
    } catch (e) {}
    var h = decodeURIComponent(location.hash.slice(1));
    cur = BY[h] ? h : startKey();
    renderAll();
    window.addEventListener('resize', function () { fit(); if (tab === 'graph') renderGraph(); });
  }
  function renderAll() { renderList(); openPic(cur, true); if (tab === 'graph') renderGraph(); }

  // ================= thumbnails =================
  // Full photos are big; make small JPEG thumbnails in the browser once and cache them.
  var TH = {}, thQ = [], thBusy = 0, thWait = {};
  try { TH = JSON.parse(localStorage.getItem('trg_thumbs_v1') || '{}'); } catch (e) { TH = {}; }
  var thSaveT;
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
      im.src = url(key);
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
    Array.prototype.forEach.call(root.querySelectorAll('img[data-k]'), function (im) {
      var k = im.getAttribute('data-k');
      if (TH[k]) im.src = TH[k]; else if (io) io.observe(im); else thumb(k, function (d) { if (d) im.src = d; });
    });
  }
  function timg(key, cls) { return '<img data-k="' + esc(key) + '" alt=""' + (cls ? ' class="' + cls + '"' : '') + '>'; }

  // ================= sidebar =================
  var openFolders = {};
  function renderList() {
    var q = $('search').value.trim().toLowerCase(), fd = $('fDead').checked, fu = $('fUnreach').checked;
    var list = $('list'), st = list.scrollTop, html = '';
    if (cur) openFolders[BY[cur].folder] = true;
    FOLDERS.forEach(function (folder) {
      var name = areaName(folder), items = '', dead = 0, shown = 0;
      M[folder].forEach(function (file, i) {
        var k = folder + '/' + file, out = links(k).length, inn = incoming(k).length, isDead = !out, un = !H.reach[k];
        if (isDead) dead++;
        if (q && (k + ' ' + name).toLowerCase().indexOf(q) < 0) return;
        if (fd && !isDead) return; if (fu && !un) return;
        shown++;
        items += '<button class="item' + (k === cur ? ' cur' : '') + (isDead ? ' dead' : '') + (un ? ' unreach' : '') + '" data-k="' + esc(k) + '">' + timg(k) +
          '<span class="nm">#' + (i + 1) + ' ' + esc(file.replace(/^IMG_\d{8}_/, '').replace(/\.\w+$/, '')) + (SERVER[k] ? ' · SERVER' : '') + '</span>' +
          (out ? '<span class="badge out">↗' + out + '</span>' : '') + (inn ? '<span class="badge in">↙' + inn + '</span>' : '') + '</button>';
      });
      if (!shown) return;
      html += '<details data-f="' + esc(folder) + '"' + (openFolders[folder] || q || fd || fu ? ' open' : '') + '><summary>' + esc(name) + ' <small>' + M[folder].length + '</small>' +
        (dead ? '<span class="warn" title="pictures with no links">' + dead + ' no exits</span>' : '') + '</summary>' + items + '</details>';
    });
    list.innerHTML = html || '<p class="muted" style="padding:10px">Nothing matches.</p>';
    list.scrollTop = st;
    lazyThumbs(list);
    Array.prototype.forEach.call(list.querySelectorAll('details'), function (d) { d.ontoggle = function () { openFolders[d.getAttribute('data-f')] = d.open; }; });
    Array.prototype.forEach.call(list.querySelectorAll('.item'), function (b) { b.onclick = function () { openPic(b.getAttribute('data-k')); }; });
  }
  $('search').oninput = renderList; $('fDead').onchange = renderList; $('fUnreach').onchange = renderList;

  // ================= editor =================
  function openPic(key, keepSel) {
    if (!BY[key]) key = startKey();
    if (key !== cur) sel = null; else if (!keepSel) sel = null;
    cur = key;
    history.replaceState(null, '', '#' + encodeURIComponent(key));
    var img = $('pic');
    if (img.getAttribute('src') !== url(key)) { img.onload = fit; img.src = url(key); } else fit();
    renderRects(); renderRefs(); renderCaption(); renderInsp();
    Array.prototype.forEach.call(document.querySelectorAll('#list .item'), function (b) { b.classList.toggle('cur', b.getAttribute('data-k') === key); });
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
  $('btnEntry').onclick = function () { snap(); F.entries[BY[cur].folder] = cur; changed(); renderCaption(); toast('Map travel to ' + areaName(BY[cur].folder) + ' now lands here.'); };
  $('btnStart').onclick = function () { snap(); F.start = cur; changed(); renderCaption(); toast('Players now start the game on this picture.'); };

  function renderRefs() {
    var box = $('refs'); box.innerHTML = '';
    if (!$('showRefs').checked) return;
    var p = BY[cur];
    (W.hotspots || []).forEach(function (h) {
      if (h.file !== p.file || h.type === 'go') return;
      var zz = W.zones.filter(function (z) { return z.id === h.zone; })[0];
      if (!zz || (zz.folder !== p.folder && !(zz.files || []).some(function (f) { return f.folder === p.folder && f.file === p.file; }))) return;
      var d = document.createElement('div'); d.className = 'ref';
      var fw = $('frame').clientWidth, s = (h.r || 0.1) * fw * 2;
      d.style.left = h.x * 100 + '%'; d.style.top = h.y * 100 + '%'; d.style.width = s + 'px'; d.style.height = s + 'px';
      d.innerHTML = '<span>' + esc(h.type + (h.n ? ' #' + h.n : '') + (h.for ? ' (' + h.for + ')' : '') + ': ' + (h.label || '')) + '</span>';
      box.appendChild(d);
    });
  }
  $('showRefs').onchange = renderRefs;

  function renderRects() {
    var box = $('rects'); box.innerHTML = '';
    links(cur).forEach(function (l) {
      var d = document.createElement('div');
      d.className = 'r' + (l.id === sel ? ' sel' : '') + (l.to && BY[l.to] ? '' : ' nolink');
      d.setAttribute('data-id', l.id);
      d.style.left = l.x * 100 + '%'; d.style.top = l.y * 100 + '%'; d.style.width = l.w * 100 + '%'; d.style.height = l.h * 100 + '%';
      d.innerHTML = '<span class="lb">' + esc(l.label || (l.to && BY[l.to] ? '→ ' + picName(l.to) : 'not linked')) + '</span>' +
        '<i class="hd nw" data-h="nw"></i><i class="hd ne" data-h="ne"></i><i class="hd sw" data-h="sw"></i><i class="hd se" data-h="se"></i>';
      box.appendChild(d);
    });
  }
  function getLink(id, key) { return links(key || cur).filter(function (l) { return l.id === id; })[0]; }
  function newId() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // Pointer: draw a new rectangle, move one, or resize from a corner.
  var drag = null;
  $('frame').addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var fr = $('frame').getBoundingClientRect(), px = (e.clientX - fr.left) / fr.width, py = (e.clientY - fr.top) / fr.height;
    var rEl = e.target.closest('.r'), hd = e.target.getAttribute('data-h');
    e.preventDefault(); $('frame').setPointerCapture(e.pointerId);
    if (rEl) {
      var l = getLink(rEl.getAttribute('data-id'));
      sel = l.id; renderRects(); renderInsp();
      drag = { mode: hd ? 'resize' : 'move', h: hd, l: l, sx: px, sy: py, o: { x: l.x, y: l.y, w: l.w, h: l.h }, moved: false };
    } else {
      drag = { mode: 'draw', sx: px, sy: py, moved: false };
    }
  });
  $('frame').addEventListener('pointermove', function (e) {
    if (!drag) return;
    var fr = $('frame').getBoundingClientRect(), px = clamp((e.clientX - fr.left) / fr.width, 0, 1), py = clamp((e.clientY - fr.top) / fr.height, 0, 1);
    var dx = px - drag.sx, dy = py - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 0.006) return;
    if (!drag.moved) { drag.moved = true; snap(); if (drag.mode === 'draw') { drag.l = { id: newId(), x: px, y: py, w: 0, h: 0, to: null, label: '' }; (F.links[cur] = F.links[cur] || []).push(drag.l); sel = drag.l.id; } }
    var l = drag.l, o = drag.o;
    if (drag.mode === 'draw') {
      l.x = Math.min(drag.sx, px); l.y = Math.min(drag.sy, py); l.w = Math.abs(px - drag.sx); l.h = Math.abs(py - drag.sy);
    } else if (drag.mode === 'move') {
      l.x = clamp(o.x + dx, 0, 1 - o.w); l.y = clamp(o.y + dy, 0, 1 - o.h);
    } else {
      var x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
      if (drag.h.indexOf('w') >= 0) x1 = Math.min(px, x2 - 0.02); else x2 = Math.max(px, x1 + 0.02);
      if (drag.h.indexOf('n') >= 0) y1 = Math.min(py, y2 - 0.02); else y2 = Math.max(py, y1 + 0.02);
      l.x = x1; l.y = y1; l.w = x2 - x1; l.h = y2 - y1;
    }
    var el = document.querySelector('.r[data-id="' + l.id + '"]');
    if (!el) { renderRects(); el = document.querySelector('.r[data-id="' + l.id + '"]'); }
    el.style.left = l.x * 100 + '%'; el.style.top = l.y * 100 + '%'; el.style.width = l.w * 100 + '%'; el.style.height = l.h * 100 + '%';
  });
  $('frame').addEventListener('pointerup', function () {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) { if (d.mode === 'draw') { sel = null; renderRects(); renderInsp(); } return; }
    var l = d.l; ['x', 'y', 'w', 'h'].forEach(function (k) { l[k] = r3(l[k]); });
    if (d.mode === 'draw' && (l.w < 0.02 || l.h < 0.02)) { undo.pop(); F.links[cur] = links(cur).filter(function (x) { return x !== l; }); sel = null; renderRects(); renderInsp(); return; }
    changed(); renderRects(); renderInsp(); renderList();
    if (d.mode === 'draw') openPicker(l);
  });
  $('frame').addEventListener('dblclick', function (e) {
    var rEl = e.target.closest('.r'); if (!rEl) return;
    var l = getLink(rEl.getAttribute('data-id')); if (l && l.to && BY[l.to]) openPic(l.to);
  });

  function delLink(id) {
    snap(); F.links[cur] = links(cur).filter(function (l) { return l.id !== id; });
    if (!F.links[cur].length) delete F.links[cur];
    sel = null; changed(); renderRects(); renderInsp(); renderList();
  }
  function addBack(l) {
    if (!l.to || !BY[l.to]) return;
    if (links(l.to).some(function (b) { return b.to === cur; })) return toast('That picture already links back here.');
    snap();
    (F.links[l.to] = F.links[l.to] || []).push({ id: newId(), x: 0.3, y: 0.84, w: 0.4, h: 0.14, to: cur, label: 'Go back' });
    changed(); renderInsp(); renderList();
    toast('Added a "Go back" area at the bottom of the target. Open it to adjust.');
  }

  // ================= inspector =================
  function renderInsp() {
    var box = $('insp'), html = '', l = sel && getLink(sel);
    if (l) {
      html += '<div class="sec"><h3>Selected area</h3>' +
        '<label class="f">Label (shown when players hover)</label><input class="full" id="iLabel" value="' + esc(l.label) + '" placeholder="e.g. Enter the EC lab">' +
        '<label class="f">Takes players to</label>' +
        (l.to && BY[l.to] ? '<div class="target" id="iTarget">' + timg(l.to) + '<div><b>' + esc(picName(l.to)) + '</b><br><small class="muted">click to change</small></div></div>'
          : '<div class="target none" id="iTarget"><div><b>Not linked yet</b><br><small>Click to choose a picture</small></div></div>') +
        '<div class="row">' + (l.to && BY[l.to] ? '<button class="btn sm" id="iGo">Open target</button><button class="btn sm" id="iBack">Add way back</button>' : '') +
        '<button class="btn sm danger" id="iDel">Delete area</button></div>' +
        '<div class="note">Drag to move, drag a corner to resize. <kbd>Del</kbd> deletes, double-click follows the link.</div></div>';
    } else {
      html += '<div class="sec"><h3>How to</h3><div class="note">Drag on the picture to draw a clickable area, then choose the picture it leads to.<br>' +
        '<kbd>←</kbd> <kbd>→</kbd> previous/next picture in this folder · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>Ctrl</kbd>+<kbd>S</kbd> save</div></div>';
    }
    var outs = links(cur), ins = incoming(cur);
    if (!outs.length) html += '<div class="note warn">No exits from this picture. In the game, players can only step to the previous/next picture in this folder from here.</div>';
    if (!H.reach[cur]) html += '<div class="note bad">Players cannot reach this picture. Link to it from somewhere, or make it the area entry.</div>';
    html += '<div class="sec"><h3>Exits from here (' + outs.length + ')</h3>' + (outs.length ? outs.map(function (o) {
      return '<div class="lk' + (o.id === sel ? ' sel' : '') + '" data-sel="' + o.id + '">' + (o.to && BY[o.to] ? timg(o.to) : '<span class="thumbph"></span>') +
        '<div><b>' + esc(o.label || '(no label)') + '</b>' + esc(o.to && BY[o.to] ? picName(o.to) : 'not linked') + '</div></div>';
    }).join('') : '<p class="muted">None</p>') + '</div>';
    html += '<div class="sec"><h3>Ways in (' + ins.length + ')</h3>' + (ins.length ? ins.map(function (o) {
      return '<div class="lk" data-from="' + esc(o.from) + '" data-id="' + o.link.id + '">' + timg(o.from) + '<div><b>' + esc(o.link.label || '(no label)') + '</b>from ' + esc(picName(o.from)) + '</div></div>';
    }).join('') : '<p class="muted">None</p>') + '</div>';
    box.innerHTML = html; lazyThumbs(box);
    if (l) {
      $('iLabel').onfocus = function () { this._snapped = false; };
      $('iLabel').oninput = function () { if (!this._snapped) { snap(); this._snapped = true; } l.label = this.value; changed(); renderRects(); };
      $('iLabel').onchange = function () { renderList(); };
      $('iTarget').onclick = function () { openPicker(l); };
      $('iDel').onclick = function () { delLink(l.id); };
      if ($('iGo')) $('iGo').onclick = function () { openPic(l.to); };
      if ($('iBack')) $('iBack').onclick = function () { addBack(l); };
    }
    Array.prototype.forEach.call(box.querySelectorAll('[data-sel]'), function (e) { e.onclick = function () { sel = e.getAttribute('data-sel'); renderRects(); renderInsp(); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-from]'), function (e) { e.onclick = function () { var id = e.getAttribute('data-id'); openPic(e.getAttribute('data-from')); sel = id; renderRects(); renderInsp(); }; });
  }

  // ================= picker =================
  var pkLink = null;
  function openPicker(l) {
    pkLink = l;
    var fs = $('pkFolder');
    fs.innerHTML = '<option value="">All areas</option>' + FOLDERS.map(function (f) { return '<option value="' + esc(f) + '">' + esc(areaName(f)) + ' (' + M[f].length + ')</option>'; }).join('');
    fs.value = l.to && BY[l.to] ? BY[l.to].folder : BY[cur].folder;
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
    Array.prototype.forEach.call(g.querySelectorAll('.pk'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-k');
        if (k === cur) return toast('A picture cannot link to itself.');
        snap(); pkLink.to = k; changed(); closePicker(); renderRects(); renderInsp(); renderList();
      };
    });
  }
  function closePicker() { $('picker').classList.add('hidden'); pkLink = null; }
  $('pkFolder').onchange = renderPicker; $('pkSearch').oninput = renderPicker; $('pkClose').onclick = closePicker;
  $('picker').addEventListener('mousedown', function (e) { if (e.target === $('picker')) closePicker(); });

  // ================= flowchart =================
  var NW = 96, NH = 128, VP = { x: 40, y: 40, k: 0.5 }, autoPos = {};
  function computeAreaLayout() {
    var pos = {}, boxes = [], X = 0, Y = 0, rowH = 0, MAXW = 3400, cols = 6, gx = NW + 24, gy = NH + 46, pad = 30, head = 50;
    FOLDERS.forEach(function (f) {
      var n = M[f].length, c = Math.min(cols, n), rows = Math.ceil(n / cols), bw = c * gx - 24 + pad * 2, bh = rows * gy - 20 + pad + head;
      if (X > 0 && X + bw > MAXW) { X = 0; Y += rowH + 60; rowH = 0; }
      M[f].forEach(function (file, i) { pos[f + '/' + file] = { x: X + pad + (i % cols) * gx, y: Y + head + Math.floor(i / cols) * gy }; });
      boxes.push({ f: f, x: X, y: Y, w: bw, h: bh });
      X += bw + 60; rowH = Math.max(rowH, bh);
    });
    return pos;
  }
  function computePathLayout() {
    var pos = {}, depth = {}, q = [], cols = {}, s = startKey();
    depth[s] = 0; q.push(s);
    while (q.length) { var k = q.shift(); links(k).forEach(function (l) { if (l.to && BY[l.to] && depth[l.to] === undefined) { depth[l.to] = depth[k] + 1; q.push(l.to); } }); }
    var maxRows = 0;
    PICS.forEach(function (p) { if (depth[p.key] !== undefined) { var d = depth[p.key]; cols[d] = (cols[d] || 0) + 1; pos[p.key] = { x: d * (NW + 110), y: (cols[d] - 1) * (NH + 50) }; maxRows = Math.max(maxRows, cols[d]); } });
    // Everything not reachable by links goes below, grouped by area.
    var rest = computeAreaLayout(), off = maxRows * (NH + 50) + 160;
    PICS.forEach(function (p) { if (!pos[p.key]) pos[p.key] = { x: rest[p.key].x, y: rest[p.key].y + off }; });
    return pos;
  }
  autoPos = computeAreaLayout();
  function pos(k) { return F.layout[k] || autoPos[k]; }
  function visibleNodes() {
    var only = $('gLinked').checked, linked = {};
    if (only) Object.keys(F.links).forEach(function (k) { if (F.links[k].length) { linked[k] = 1; F.links[k].forEach(function (l) { if (l.to) linked[l.to] = 1; }); } });
    return PICS.filter(function (p) { return !only || linked[p.key] || p.key === startKey(); });
  }
  function svgEl(t, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function applyVP() { $('vp').setAttribute('transform', 'translate(' + VP.x + ',' + VP.y + ') scale(' + VP.k + ')'); }

  function renderGraph() {
    var nodes = visibleNodes(), vis = {}; nodes.forEach(function (p) { vis[p.key] = 1; });
    // area backgrounds
    var ga = $('gAreas'); ga.innerHTML = '';
    var bb = {};
    nodes.forEach(function (p) { var q = pos(p.key), b = bb[p.folder] = bb[p.folder] || { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }; b.x1 = Math.min(b.x1, q.x); b.y1 = Math.min(b.y1, q.y); b.x2 = Math.max(b.x2, q.x + NW); b.y2 = Math.max(b.y2, q.y + NH + 20); });
    Object.keys(bb).forEach(function (f) {
      var b = bb[f], g = svgEl('g', { 'class': 'area' });
      g.appendChild(svgEl('rect', { x: b.x1 - 20, y: b.y1 - 46, width: b.x2 - b.x1 + 40, height: b.y2 - b.y1 + 66 }));
      var t = svgEl('text', { x: b.x1 - 6, y: b.y1 - 16 }); t.textContent = areaName(f); g.appendChild(t);
      ga.appendChild(g);
    });
    // nodes
    var gn = $('gNodes'); gn.innerHTML = '';
    var sk = startKey(), entries = {}; FOLDERS.forEach(function (f) { entries[entryOf(f)] = 1; });
    nodes.forEach(function (p) {
      var q = pos(p.key), g = svgEl('g', { 'class': 'node' + (p.key === cur ? ' cur' : '') + (p.key === sk ? ' start' : entries[p.key] ? ' entry' : '') + (links(p.key).length ? '' : ' dead') + (H.reach[p.key] ? '' : ' unreach'), transform: 'translate(' + q.x + ',' + q.y + ')', 'data-k': p.key });
      g.appendChild(svgEl('rect', { 'class': 'bd', x: -3, y: -3, width: NW + 6, height: NH + 6 }));
      var im = svgEl('image', { x: 0, y: 0, width: NW, height: NH, preserveAspectRatio: 'xMidYMid slice' });
      thumb(p.key, function (d) { if (d) im.setAttribute('href', d); });
      g.appendChild(im);
      g.appendChild(svgEl('circle', { 'class': 'dot', cx: NW - 10, cy: 10, r: 6 }));
      var t = svgEl('text', { x: NW / 2, y: NH + 18 }); t.textContent = '#' + (p.idx + 1) + (SERVER[p.key] ? ' SERVER' : ''); g.appendChild(t);
      var title = svgEl('title', {}); title.textContent = picName(p.key) + '\n' + p.file; g.appendChild(title);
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
        if (!l.to || !vis[l.to]) return;
        var a = pos(from), b = pos(l.to), ax = a.x + NW / 2, ay = a.y + NH / 2, bx = b.x + NW / 2, by = b.y + NH / 2;
        var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
        var tB = Math.min((NW / 2 + 6) / Math.abs(dx || 1e-9), (NH / 2 + 6) / Math.abs(dy || 1e-9));
        var tA = tB;
        var sx = ax + dx * tA, sy = ay + dy * tA, ex = bx - dx * tB, ey = by - dy * tB;
        // bend sideways a little so A->B and B->A do not overlap
        var nx = -dy / len * 18, ny = dx / len * 18, mx = (sx + ex) / 2 + nx, my = (sy + ey) / 2 + ny;
        var hi = from === cur || l.to === cur;
        var path = svgEl('path', { 'class': 'edge' + (hi ? ' hi' : ''), d: 'M' + sx + ',' + sy + ' Q' + mx + ',' + my + ' ' + ex + ',' + ey });
        var tt = svgEl('title', {}); tt.textContent = (l.label ? l.label + ': ' : '') + picName(from) + ' → ' + picName(l.to); path.appendChild(tt);
        ge.appendChild(path);
      });
    });
  }
  function fitGraph() {
    var ns = visibleNodes(); if (!ns.length) return;
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    ns.forEach(function (p) { var q = pos(p.key); x1 = Math.min(x1, q.x); y1 = Math.min(y1, q.y - 50); x2 = Math.max(x2, q.x + NW); y2 = Math.max(y2, q.y + NH + 30); });
    var sv = $('graph'), W2 = sv.clientWidth, H2 = sv.clientHeight;
    VP.k = clamp(Math.min((W2 - 60) / (x2 - x1 + 40), (H2 - 60) / (y2 - y1 + 40)), 0.05, 2);
    VP.x = (W2 - (x2 - x1) * VP.k) / 2 - x1 * VP.k; VP.y = (H2 - (y2 - y1) * VP.k) / 2 - y1 * VP.k;
    applyVP();
  }
  $('gFit').onclick = fitGraph;
  $('gLinked').onchange = function () { renderGraph(); fitGraph(); };
  $('layArea').onclick = function () { snap(); F.layout = computeAreaLayout(); changed(); renderGraph(); fitGraph(); };
  $('layPath').onclick = function () { snap(); F.layout = computePathLayout(); changed(); renderGraph(); fitGraph(); };

  // pan / zoom / drag nodes / shift-drag to link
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
      var k = n.getAttribute('data-k'), q = pos(k);
      gd = { mode: 'link', from: k };
      var rb = $('gRubber'); rb.classList.remove('hidden');
      rb.setAttribute('x1', q.x + NW / 2); rb.setAttribute('y1', q.y + NH / 2); rb.setAttribute('x2', w.x); rb.setAttribute('y2', w.y);
    } else if (n) {
      var k2 = n.getAttribute('data-k'), p0 = pos(k2);
      gd = { mode: 'node', k: k2, el: n, ox: w.x - p0.x, oy: w.y - p0.y, moved: false };
    } else {
      gd = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: VP.x, vy: VP.y }; sv.classList.add('panning');
    }
  });
  sv.addEventListener('pointermove', function (e) {
    if (!gd) return;
    var w = toWorld(e);
    if (gd.mode === 'pan') { VP.x = gd.vx + e.clientX - gd.sx; VP.y = gd.vy + e.clientY - gd.sy; applyVP(); }
    else if (gd.mode === 'link') { $('gRubber').setAttribute('x2', w.x); $('gRubber').setAttribute('y2', w.y); }
    else if (gd.mode === 'node') {
      if (!gd.moved) { gd.moved = true; snap(); if (!F.layout[gd.k]) F.layout[gd.k] = { x: pos(gd.k).x, y: pos(gd.k).y }; }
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
      if (d.moved) { changed(); renderGraph(); }
      else { cur = d.k; sel = null; renderGraph(); }
    }
  });
  sv.addEventListener('dblclick', function (e) { var n = e.target.closest('.node'); if (n) { switchTab('editor'); openPic(n.getAttribute('data-k')); } });

  // ================= tabs / keys / buttons =================
  function switchTab(t) {
    tab = t;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); });
    $('view-editor').classList.toggle('hidden', t !== 'editor'); $('view-graph').classList.toggle('hidden', t !== 'graph');
    if (t === 'graph') { renderGraph(); if (!switchTab.fitted) { fitGraph(); switchTab.fitted = true; } }
    else { renderList(); openPic(cur, true); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.onclick = function () { switchTab(b.getAttribute('data-tab')); }; });
  $('btnSave').onclick = save; $('btnExport').onclick = download; $('btnUndo').onclick = doUndo;
  document.addEventListener('keydown', function (e) {
    if (!booted || !$('gate').classList.contains('hidden')) return;
    var typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); doUndo(); return; }
    if (e.key === 'Escape') { if (!$('picker').classList.contains('hidden')) closePicker(); else { sel = null; renderRects(); renderInsp(); } return; }
    if (typing || tab !== 'editor' || !$('picker').classList.contains('hidden')) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); delLink(sel); }
    if (e.key === 'ArrowLeft') stepPic(-1);
    if (e.key === 'ArrowRight') stepPic(1);
  });
})();
