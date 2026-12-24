/* Root Shelf: the shelves, the turning books, the detail sheet and the
   submission panel. One requestAnimationFrame loop plus WAAPI. One shelf fills
   the view at a time; scrolling down brings the next one up. */
(function () {
  'use strict';
  var BASE = window.HS_TOOLS || [], WHY = window.HS_WHY || {};
  /* Three shelves are not part of the catalogue: they show books that live on other shelves.
     New this week holds the tools added in the last seven days, My shelf the books this visitor
     pinned (kept in this browser only), and Shared shelf a shelf that came in a link. They sit
     together in their own section, between AI tools and Traditional tools. */
  var SPECIAL = [
    { id: '_new', kind: 'new', s: 'picks', code: 'NEW', name: 'New this week', tab: 'New this week' },
    { id: '_mine', kind: 'mine', s: 'picks', code: 'PIN', name: 'My shelf', tab: 'My shelf' },
    { id: '_shared', kind: 'shared', s: 'picks', code: 'SHR', name: 'Shared shelf', tab: 'Shared shelf' }
  ];
  var CATS = (window.HS_CATS || []).concat(SPECIAL);
  var CATMAP = {};
  CATS.forEach(function (c, i) { c._ci = i; CATMAP[c.id] = c; });
  window.HS_CATMAP = CATMAP;
  function realCat(id) { var c = CATMAP[id]; return !!c && !c.kind; }

  /* sections: each shelf belongs to one, and the shelves of a section sit together */
  var SECTIONS = (window.HS_SECTIONS || []).slice();
  if (!SECTIONS.length) SECTIONS = [{ id: 'trad', name: 'Tools', short: 'Tools', accent: '#E0402F' }];
  // the order of this list is the order of the site: the first section is the one a visitor lands in
  SECTIONS.splice(1, 0, { id: 'picks', name: 'New & picks', short: 'Picks', accent: '#0F8554' });
  var SEC = {};
  SECTIONS.forEach(function (x) { SEC[x.id] = x; x.lo = -1; x.hi = -1; x.count = 0; });
  CATS.forEach(function (c, i) { var x = SEC[c.s] || SECTIONS[0]; c.s = x.id; if (x.lo < 0) x.lo = i; x.hi = i; });
  SECTIONS = SECTIONS.filter(function (x) { return x.lo >= 0; });
  SECTIONS.forEach(function (x) { x.last = x.lo; });
  var curSec = SECTIONS[0].id, LO = SECTIONS[0].lo, HI = SECTIONS[0].hi;
  function relIdx(i) { return i - SEC[CATS[i].s].lo; }
  function secSize(i) { var x = SEC[CATS[i].s]; return x.hi - x.lo + 1; }

  var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mqReduce.matches;
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', function (e) { reduce = e.matches; });
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EASE = 'cubic-bezier(.2,.8,.2,1)', EASE_SHEET = 'cubic-bezier(.76,0,.18,1)';
  function dur(ms) { return reduce ? 1 : ms; }
  function $(s, r) { return (r || document).querySelector(s); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function ease(cur, target, k, dt) { return cur + (target - cur) * (1 - Math.exp(-k * dt)); }
  function hexRgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return '210,49,31'; var n = parseInt(m[1], 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  // text that decodes from random glyphs into the real word
  var GLY = '#$%&*+<>=/[]{}01?!ABCDEFHKMNRSTXZ';
  function scramble(el, text, ms) {
    if (!el) return;
    if (reduce || !text) { el.textContent = text; return; }
    var id = (el._scr = (el._scr || 0) + 1), t0 = performance.now(), n = text.length, lastAt = 0;
    (function tick(now) {
      if (el._scr !== id) return;
      var p = Math.min(1, (now - t0) / ms);
      if (p >= 1 || !el.isConnected) { el.textContent = text; return; }
      if (now - lastAt > 45) {
        lastAt = now;
        var out = '';
        for (var i = 0; i < n; i++) { var c = text.charAt(i); out += (c === ' ' || p >= 0.3 + 0.7 * i / n) ? c : GLY.charAt((Math.random() * GLY.length) | 0); }
        el.textContent = out;
      }
      requestAnimationFrame(tick);
    })(t0);
  }

  var root = document.documentElement;
  var main = $('#main'), stage = $('#stage'), world = $('#world'), under = $('#under'), over = $('#over');
  var capEl = $('#caption'), capLive = $('#capLive'), capOpen = $('#capOpen');
  var tabsEl = $('#tabs'), tabsInner = $('#tabsInner'), tabInd = $('#tabInd');
  var footIdx = $('#footIdx'), shelfIdx = $('#shelfIdx'), footSec = $('#footSec'), logoSec = $('#logoSec');
  var cursor = $('#cursor'), curRing = $('#curRing'), curFill = $('#curFill'), curDot = $('#curDot'), curLbl = $('#curLbl');
  var playBtn = $('#play'), playProg = $('#playProg');

  /* ---------------- wood ---------------- */
  // Wood grain for the shelves, drawn once into three small tiles (front edge,
  // top surface, underside). Each repeats sideways without a seam.
  function woodTile(pal, seed, rings) {
    var w = 512, h = 96, cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext && cv.getContext('2d');
    if (!ctx || !ctx.createImageData) return null;
    var img = ctx.createImageData(w, h), data = img.data, TAU = Math.PI * 2;
    function rnd(n) { var v = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); }
    for (var y = 0; y < h; y++) {
      var streak = rnd(y) * 0.55 + rnd(Math.floor(y / 3) + 500) * 0.45;
      for (var x = 0; x < w; x++) {
        var u = x / w * TAU;
        var warp = 3.0 * Math.sin(u + seed) + 1.4 * Math.sin(2 * u + 1.3 + seed * 0.7) + 0.5 * Math.sin(5 * u + 0.4 + seed) + 0.15 * Math.sin(11 * u + seed * 2);
        var sv = (y + warp * h / 34) / h * rings;
        var line = Math.pow(1 - Math.abs(Math.sin(Math.PI * sv)), 7);
        var band = 0.5 + 0.5 * Math.sin(Math.PI * sv * 0.5 + 0.8);
        var t = Math.min(1, 0.2 * band + 0.5 * line + 0.16 * (rnd(x * 0.37 + y * 131.1) * 0.5 + streak * 0.5));
        var i = (y * w + x) * 4;
        data[i] = pal[0][0] + (pal[1][0] - pal[0][0]) * t;
        data[i + 1] = pal[0][1] + (pal[1][1] - pal[0][1]) * t;
        data[i + 2] = pal[0][2] + (pal[1][2] - pal[0][2]) * t;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  function makeWood() {
    [['--wood-front', [[208, 160, 104], [150, 98, 54]], 2, 5],
     ['--wood-top', [[226, 186, 136], [178, 128, 78]], 5, 3],
     ['--wood-under', [[176, 126, 78], [128, 84, 46]], 9, 3]].forEach(function (w) {
      var cv = woodTile(w[1], w[2], w[3]);
      if (!cv || !cv.toBlob) return;
      cv.toBlob(function (b) { if (b) root.style.setProperty(w[0], 'url(' + URL.createObjectURL(b) + ')'); });
    });
  }
  try { makeWood(); } catch (err) {}

  /* ---------------- data ---------------- */
  var rows = CATS.map(function (c, i) {
    return { i: i, cat: c, kind: c.kind || '', lin: false, tools: [], s: 0, T: 0, n: 0, N: 0, el: null, books: [], shown: true, lastRow: '' };
  });
  var SP = {};
  rows.forEach(function (r) { if (r.kind) SP[r.kind] = r; });
  var extras = []; // approved submissions
  function assignRows() {
    rows.forEach(function (row) { if (!row.kind) row.tools = []; });
    BASE.forEach(function (t) { if (realCat(t.c)) rows[CATMAP[t.c]._ci].tools.push(t); });
    extras.forEach(function (t) { if (realCat(t.c)) rows[CATMAP[t.c]._ci].tools.push(t); });
    BYID = {};
    rows.forEach(function (row) {
      if (row.kind) return;
      row.tools.forEach(function (t, k) { t._i = k; t._ci = row.i; BYID[t.id] = t; });
    });
    fillSpecial();
    updateCounts();
  }
  function updateCounts() {
    var total = 0, shelves = 0;
    SECTIONS.forEach(function (x) { x.count = 0; });
    rows.forEach(function (r) { if (r.kind) return; shelves++; total += r.tools.length; SEC[r.cat.s].count += r.tools.length; });
    var gt = $('#gTotal'), gs = $('#gShelves'), qi = $('#q');
    if (qi) qi.placeholder = innerWidth <= 767 ? 'Search' : 'Search ' + total + ' tools';
    if (gt) gt.textContent = total;
    if (gs) gs.textContent = shelves;
    SECTIONS.forEach(function (x) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-count="' + x.id + '"]'), function (el) { el.textContent = x.count; });
    });
    Array.prototype.forEach.call(tabsInner.querySelectorAll('.tab'), function (b, i) {
      b.querySelector('.tab-n').textContent = pad(rows[i].tools.length);
    });
    var cs = SEC[curSec], ns = cs.hi - cs.lo + 1;
    footSec.textContent = curSec === 'picks' ? 'This week\u2019s new tools and your own shelf' : cs.count + ' tools on ' + ns + ' shelves, all open source';
  }

  /* ---------------- new on the shelf, tool of the day, my shelf ---------------- */
  var BYID = {};
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // a calendar day as a whole number, so days can be counted and compared
  function okDate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v); }
  function dayNum(v) { return Math.round(Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) / 864e5); }
  function todayNum() { var n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); }
  function dayLabel(n, withDow) { var x = new Date(n * 864e5); return (withDow ? DOW[x.getUTCDay()] + ' ' : '') + x.getUTCDate() + ' ' + MON[x.getUTCMonth()]; }
  // The tool of the day. Only AI tools are picked, never a traditional one. The visitor's own
  // calendar date decides it, so everyone sees the same tool on the same date. Two days in three
  // it comes from the offensive AI shelves, the third day from the other AI shelves. Each day
  // every candidate with a line in why.js gets a score from its id and the date, and the highest
  // wins, so adding a tool to the catalogue rarely changes another day's pick. A tool that was
  // picked on one of the last ten turns of its group sits out; to know those, the days are
  // counted through from a fixed first day.
  var OFFENSIVE = { redteam: 1, aipentest: 1, advml: 1 };
  var DAY_ZERO = dayNum('2026-12-01'), DAY_GAP = 10;
  var today = todayNum(), todPick = null;
  function score(id, n) {
    var str = id + '|' + n, h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return h >>> 0;
  }
  function dayGroup(n) { return mod(n, 3) === 2 ? 'other' : 'off'; }
  function dayPool(want) {
    var all = BASE.filter(function (t) { return WHY[t.id] && realCat(t.c) && CATMAP[t.c].s === 'ai'; });
    var pool = all.filter(function (t) { return (OFFENSIVE[t.c] ? 'off' : 'other') === want; });
    return pool.length ? pool : all;
  }
  function topOf(pool, n, skip) {
    var best = null, bs = -1;
    pool.forEach(function (t) {
      if (skip && skip.indexOf(t.id) >= 0) return;
      var sc = score(t.id, n);
      if (sc > bs || (sc === bs && best && t.id < best.id)) { best = t; bs = sc; }
    });
    return best;
  }
  function pickFor(n) {
    var g = dayGroup(n), pool = dayPool(g), recent = [], gap = Math.min(DAY_GAP, pool.length - 1), t = null;
    if (!pool.length) return null;
    if (n < DAY_ZERO || n - DAY_ZERO > 36500) return topOf(pool, n);
    for (var m = DAY_ZERO; m <= n; m++) {
      if (dayGroup(m) !== g) continue;
      t = topOf(pool, m, recent);
      recent.push(t.id);
      if (recent.length > gap) recent.shift();
    }
    return t;
  }
  // New this week. A book is new for seven days from the day it was added. The date in tools.js
  // is a UTC day, and three hours of grace let the weekly run land before the last batch leaves.
  // After that the book only stands on its own shelf, with no New mark. A date more than a day
  // ahead is a mistake, so it does not count.
  var WEEK_MS = 7 * 864e5 + 3 * 36e5, newKey = '';
  function isFresh(t, now) {
    if (!okDate(t.added)) return false;
    var at = dayNum(t.added) * 864e5;
    return at <= now + 864e5 && now < at + WEEK_MS;
  }
  function newSet(now) {
    // newest first, and within a day in the order of the sections, so AI tools lead
    function secAt(t) { return SECTIONS.indexOf(SEC[CATMAP[t.c].s]); }
    return BASE.filter(function (t) { return BYID[t.id] === t && isFresh(t, now); })
      .sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : secAt(a) - secAt(b); });
  }
  function keyOf(list) { return list.map(function (t) { return t.id; }).join('.'); }
  /* pins: the ids of the books on My shelf, kept in this browser and nowhere else */
  var PIN_KEY = 'rootshelf.pins.v1', NAME_KEY = 'rootshelf.shelfname.v1', SHARED_KEY = 'rootshelf.shared.v1', PIN_MAX = 40;
  function validId(x) { return typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(x); }
  function uniqIds(a) { var seen = {}, out = []; (Array.isArray(a) ? a : []).forEach(function (x) { if (validId(x) && !seen[x]) { seen[x] = 1; out.push(x); } }); return out.slice(0, PIN_MAX); }
  function loadPins() { try { return uniqIds(JSON.parse(localStorage.getItem(PIN_KEY) || '[]')); } catch (err) { return []; } }
  function savePins() { try { localStorage.setItem(PIN_KEY, JSON.stringify(pins)); return true; } catch (err) { return false; } }
  var pins = loadPins(), shared = null;
  function isPinned(t) { return !!t && pins.indexOf(t.id) >= 0; }
  // a shared shelf arrives after the # of the link, so it never reaches the server: shelf=id.id.id&name=...
  function parseShelf(h) {
    var m = /(?:^|&)shelf=([a-z0-9.\-]{1,1700})(?:&|$)/.exec(String(h || ''));
    if (!m) return null;
    var ids = uniqIds(m[1].split('.')), nm = /(?:^|&)name=([^&]{0,400})/.exec(h), name = '';
    if (nm) { try { name = clean(decodeURIComponent(nm[1].replace(/\+/g, ' ')), 40); } catch (err) { name = ''; } }
    return ids.length ? { ids: ids, name: name } : null;
  }
  function shelfHash(ids, name) { return 'shelf=' + ids.join('.') + (name ? '&name=' + encodeURIComponent(name) : ''); }
  function nameRow(row, name, tab) {
    row.cat.name = name; row.cat.tab = tab;
    var b = tabsInner.querySelectorAll('.tab')[row.i];
    if (b) { b.firstChild.textContent = tab; b.setAttribute('aria-label', name + ' shelf'); }
    if (row.label) row.label.lastChild.textContent = name;
  }
  function fillSpecial() {
    // new: the tools added in the last seven days, newest first. The New mark follows the date alone.
    var fresh = newSet(Date.now()), on = {};
    fresh.forEach(function (t) { on[t.id] = 1; });
    BASE.concat(extras).forEach(function (t) {
      var f = on[t.id] === 1 && BYID[t.id] === t;
      if (!!t.new !== f && t._artKey) t._artKey = ''; // its cover is drawn again, with or without the mark
      t.new = f;
    });
    SP.new.tools = fresh; newKey = keyOf(fresh);
    var gb = document.querySelector('[data-row="new"]');
    if (gb) gb.hidden = !fresh.length;
    // the tool of the day is shown on a small card, not on a shelf
    todPick = pickFor(today);
    if (todPick && BYID[todPick.id] !== todPick) todPick = null;
    SP.mine.tools = pins.map(function (id) { return BYID[id]; }).filter(Boolean);
    SP.shared.tools = shared ? shared.ids.map(function (id) { return BYID[id]; }).filter(Boolean) : [];
    nameRow(SP.shared, shared && shared.name ? shared.name : 'Shared shelf', 'Shared shelf');
    // the shared shelf is the last one and only counts while a link has filled it
    var x = SEC.picks;
    x.hi = SP.shared.tools.length ? SP.shared.i : SP.mine.i;
    if (x.last > x.hi) x.last = x.hi;
    if (curSec === 'picks') { HI = x.hi; if (RT > HI) RT = HI; }
    syncTabs();
    var tn = $('#todName'), tb = $('#todBtn');
    if (tn) tn.textContent = todPick ? todPick.n : '';
    if (tb) { tb.hidden = !todPick; tb.setAttribute('aria-label', 'Tool of the day' + (todPick ? ': ' + todPick.n : '')); }
  }
  function syncTabs() {
    Array.prototype.forEach.call(tabsInner.querySelectorAll('.tab'), function (b, i) {
      b.hidden = b.dataset.s !== curSec || (rows[i].kind === 'shared' && !rows[i].tools.length);
    });
  }
  // after a special shelf's books change: rebuild it and keep the book in front a real one
  function refreshRow(row) {
    if (!row || !row.el) return;
    buildRow(row);
    if (row.n) { row.T = Math.round(row.T); if (row.lin) { row.T = clamp(row.T, 0, row.n - 1); row.s = clamp(row.s, 0, row.n - 1); } }
    else { row.T = row.s = 0; }
    updateCounts(); capKey = ''; moveIndicator(false);
    queueArt(activeRowIndex());
  }
  var toastEl = $('#toast'), toastT = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.hidden = false;
    if (!reduce) toastEl.animate([{ opacity: 0, transform: 'translate(-50%,-8px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 260, easing: EASE });
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.hidden = true; }, 3600);
  }
  function togglePin(t) {
    if (!t || !validId(t.id)) return;
    var at = pins.indexOf(t.id), msg;
    if (at >= 0) { pins.splice(at, 1); msg = t.n + ' is off My shelf.'; }
    else if (pins.length >= PIN_MAX) { toast('My shelf is full at ' + PIN_MAX + ' books. Unpin one to make room.'); return; }
    else { pins.push(t.id); msg = t.n + ' is on My shelf, under ' + (mobile ? 'Picks' : 'New & picks') + '.'; }
    var kept = savePins();
    if (!kept && at < 0) msg = t.n + ' is on My shelf for this visit. This browser won\u2019t keep it after you leave.';
    SP.mine.tools = pins.map(function (id) { return BYID[id]; }).filter(Boolean);
    refreshRow(SP.mine);
    syncPinBtn();
    toast(msg);
  }
  function saveShared() {
    if (!shared) return;
    var add = 0, full = false;
    SP.shared.tools.forEach(function (t) {
      if (pins.indexOf(t.id) >= 0) return;
      if (pins.length >= PIN_MAX) { full = true; return; }
      pins.push(t.id); add++;
    });
    savePins();
    SP.mine.tools = pins.map(function (id) { return BYID[id]; }).filter(Boolean);
    refreshRow(SP.mine);
    toast(full ? 'My shelf is full at ' + PIN_MAX + ' books, so only ' + add + ' went on.' : add ? (add === 1 ? '1 book is' : add + ' books are') + ' on My shelf now.' : 'These books are already on My shelf.');
  }
  function setShared(sh, keep) {
    shared = sh;
    if (keep) { try { if (sh) sessionStorage.setItem(SHARED_KEY, shelfHash(sh.ids, sh.name)); } catch (err) {} }
    SP.shared.tools = shared ? shared.ids.map(function (id) { return BYID[id]; }).filter(Boolean) : [];
  }
  addEventListener('storage', function (e) {
    if (e.key !== PIN_KEY) return;
    pins = loadPins();
    SP.mine.tools = pins.map(function (id) { return BYID[id]; }).filter(Boolean);
    refreshRow(SP.mine); syncPinBtn();
  });
  // the page stays open while time passes: a new day brings a new tool of the day, and a book
  // whose week has ended leaves the New this week shelf
  setInterval(function () {
    var n = todayNum();
    if (n === today && keyOf(newSet(Date.now())) === newKey) return;
    today = n; fillSpecial(); refreshRow(SP.new);
  }, 60000);

  /* ---------------- layout ---------------- */
  var W = 0, VH = 0, H = 0, ws = 0, d = 0, gap = 0, P = 0, Y0 = 0, mobile = false, capTop = 0;
  var rs = 0, RT = 0, laidOut = false;
  function layout() {
    var was = mobile;
    W = innerWidth; VH = innerHeight; mobile = W <= 767;
    // The shelf sits below the top bar and the shelf tabs (84 + 46 px, or 64 + 42
    // on a phone). Above the books sits the wooden top board with its toys
    // (0.07 H gap, 0.045 H board, toys up to 0.3 H tall and a fifth more when
    // one hops, brought forward by the perspective), so HEAD keeps 0.5 H clear
    // above the books; the front book's lift and lean stay inside that. Below them come the plank and the
    // caption, so nothing slides under the bar.
    var topH = (mobile ? 64 + 42 : 84 + 46) + 16, footH = mobile ? 46 : 52, capH = mobile ? 96 : 120;
    var HEAD = 0.5, FOOT = 0.08, avail = VH - topH - footH;
    H = Math.min(mobile ? W * 0.8 : W * (W < 1100 ? 0.4 : 0.3), VH * 0.5, (avail - capH - 16) / (1 + HEAD + FOOT));
    H = clamp(H, 110, 520);
    ws = 0.19 * H; d = 0.56 * H; gap = 0.03 * H;
    var spare = Math.max(0, avail - capH - H * (1 + HEAD + FOOT));
    Y0 = topH + spare / 2 + H * HEAD + H / 2;
    P = VH * 0.92;
    capTop = Y0 + H / 2 + H * 0.06 + (mobile ? 12 : 18);
    root.style.setProperty('--H', H + 'px');
    root.style.setProperty('--ws', ws + 'px');
    root.style.setProperty('--d', d + 'px');
    root.style.setProperty('--Y0', Y0 + 'px');
    root.style.setProperty('--capTop', capTop + 'px');
    stage.style.perspectiveOrigin = '50% ' + Y0 + 'px';
    $('#hint').textContent = mobile ? 'Swipe \u2195 shelves \u00b7 \u2194 books' : 'Scroll \u2195 shelves \u00b7 drag \u2194 books';
    world.style.top = Y0 + 'px';
    rows.forEach(buildRow);
    // the shelf in front has its books from the start; the rest follow between moves
    fillRow(rows[activeRowIndex()]);
    fillSoon();
    moveIndicator(false);
    // a window that turns from narrow to wide, or back, changes which pictures are drawn ahead
    if (laidOut && was !== mobile) queueArt(activeRowIndex());
    laidOut = true;
  }

  function face(kind, tool) {
    var el = document.createElement('div');
    el.className = 'face ' + kind;
    el.style.backgroundColor = window.HSArt.variant(tool).bg;
    var img = document.createElement('img');
    img.alt = ''; img.draggable = false; img.decoding = 'async';
    var url = kind === 'spine' ? tool._spine : tool._cover;
    if (url) img.src = url;
    var shade = document.createElement('i');
    shade.className = 'shade';
    el.appendChild(img); el.appendChild(shade);
    var gloss = null;
    if (kind === 'cover') { gloss = document.createElement('i'); gloss.className = 'gloss'; el.appendChild(gloss); }
    return { el: el, img: img, shade: shade, gloss: gloss };
  }

  function boardSize(el, w, h) { el.style.width = w + 'px'; el.style.height = h + 'px'; }
  function boardsAt(row, rtf) {
    row.plankTop.style.transform = rtf + row.bt[0];
    row.plankFront.style.transform = rtf + row.bt[1];
    row.boardUnder.style.transform = rtf + row.bt[2];
    row.board.style.transform = rtf + row.bt[3];
  }
  function boardsShow(row, on) {
    var v = on ? '' : 'none';
    row.plankTop.style.display = v; row.plankFront.style.display = v;
    row.boardUnder.style.display = v; row.board.style.display = v;
  }

  function buildRow(row) {
    if (!row.el) {
      row.el = document.createElement('div');
      row.el.className = 'row';
      row.plankTop = document.createElement('div'); row.plankTop.className = 'plank-top';
      row.plankFront = document.createElement('div'); row.plankFront.className = 'plank-front';
      row.edge = document.createElement('i'); row.edge.className = 'p-edge'; row.plankFront.appendChild(row.edge); row.edgeO = -1;
      row.label = document.createElement('div'); row.label.className = 'row-label lbl';
      var code = document.createElement('span'); code.className = 'mono rl-code'; code.textContent = (row.cat.code || '') + ' ' + pad(relIdx(row.i) + 1);
      var num = document.createElement('span'); num.textContent = row.cat.name;
      row.label.appendChild(code); row.label.appendChild(num);
      row.el.appendChild(row.label);
      // the wooden board above the books, and the toys that stand on it
      row.boardUnder = document.createElement('div'); row.boardUnder.className = 'board-under';
      row.board = document.createElement('div'); row.board.className = 'board-front';
      // The boards stand outside the books' 3D scene, each as its own layer (see .blayer): the
      // plank and the top board's underside below the books, the top board's front edge above them.
      under.appendChild(row.plankTop); under.appendChild(row.plankFront); under.appendChild(row.boardUnder);
      over.appendChild(row.board);
      row.toyEls = [];
      if (window.HSToys) window.HSToys.forShelf(row.cat.id, row.i).forEach(function (id, k) {
        var t = document.createElement('div');
        t.className = 'toy'; t.dataset.toy = id;
        t.style.setProperty('--dl', (-((row.i * 7 + k * 3) % 11) * 0.37).toFixed(2) + 's');
        var inner = document.createElement('div'); inner.className = 'toy-in';
        inner.innerHTML = window.HSToys.svg(id);
        t.appendChild(inner);
        row.el.appendChild(t);
        row.toyEls.push({ el: t, inner: inner, id: id, k: k });
      });
      world.appendChild(row.el);
      // A shelf stays out of the page until the frame loop brings it in. Otherwise every shelf and
      // every book would be laid out and drawn at once in the first frame the shelves show through
      // the entrance, before the loop has had its turn to put the far ones away. That one frame is
      // more than a phone can hold.
      row.el.style.display = 'none'; boardsShow(row, false); row.shown = false;
    }
    var Wp = W * 1.8, D = d + 0.2 * H;
    row.label.style.transform = 'translate3d(' + (-W / 2 + 32) + 'px,' + (H / 2 + 0.06 * H + 12) + 'px,' + (D / 2) + 'px)';
    var yb = -H / 2 - 0.07 * H, BT = 0.045 * H;
    // each board carries the shelf's own movement in front of its place on the shelf (boardsAt)
    var edge = ' translate(' + (-Wp / 2) + 'px,' + (-D / 2) + 'px)';
    row.bt = [
      ' translate3d(0px,' + (H / 2) + 'px,0px) rotateX(90deg)' + edge,
      ' translate3d(' + (-Wp / 2) + 'px,' + (H / 2) + 'px,' + (D / 2) + 'px)',
      ' translate3d(0px,' + yb + 'px,0px) rotateX(90deg)' + edge,
      ' translate3d(' + (-Wp / 2) + 'px,' + (yb - BT) + 'px,' + (D / 2) + 'px)'
    ];
    boardSize(row.plankTop, Wp, D); boardSize(row.plankFront, Wp, 0.06 * H);
    boardSize(row.boardUnder, Wp, D); boardSize(row.board, Wp, BT);
    boardsAt(row, row.el.style.transform || '');
    var SPOTS = mobile ? [[-0.27, 0.27]] : [[-0.34, -0.19, 0.31], [-0.31, 0.13, 0.34], [-0.35, 0.21, 0.36]];
    var spots = SPOTS[row.i % SPOTS.length];
    row.toyEls.forEach(function (t) {
      var sz = window.HSToys.size(t.id), fx = spots[t.k];
      if (!sz || fx === undefined) { t.el.style.display = 'none'; return; }
      var th = 0.3 * H * sz.scale, tw = th * sz.w / 100;
      t.el.style.cssText = 'width:' + tw.toFixed(1) + 'px;height:' + th.toFixed(1) + 'px;transform:translate3d(' + (fx * W - tw / 2).toFixed(1) + 'px,' + (yb - BT - th).toFixed(1) + 'px,' + (D / 2 - 0.1 * H).toFixed(1) + 'px)';
      t.el.style.setProperty('--dl', (-((row.i * 7 + t.k * 3) % 11) * 0.37).toFixed(2) + 's');
    });
    var n = row.tools.length;
    row.n = n;
    // A special shelf with too few books to fill the view shows each book once and stops at its
    // ends, so a shelf of three pins is three books and not the same three over and over.
    row.lin = !!row.kind && n * (ws + gap) < W + 2 * d;
    var copies = !n ? 0 : row.lin ? 1 : Math.max(3, Math.ceil((W + 6 * d) / (n * (ws + gap))));
    row.N = n * copies;
    // The books themselves are only made when their shelf is first needed (fillRow), and a shelf
    // that still holds the same books after a resize keeps the ones it has: they take their size
    // from the page and their places from the frame loop.
    var sig = (mobile ? 'm' : 'w') + row.N + ':' + row.tools.map(function (t) { return t.id; }).join('.');
    if (sig !== row.sig) {
      row.sig = sig;
      emptyRow(row);
      if (row.shown) fillRow(row);
    }
    row.lastRow = '';
  }
  function emptyRow(row) {
    row.books.forEach(function (b) { b.el.remove(); });
    row.books = []; row.built = false;
  }
  // Makes a shelf's books. Most visitors see a handful of shelves, so the page no longer builds
  // every book of the library before it shows anything.
  function fillRow(row) {
    if (!row || row.built || !row.el) return;
    row.built = true;
    var n = row.n;
    if (!n || !row.N) return;
    var frag = document.createDocumentFragment();
    for (var j = 0; j < row.N; j++) {
      var tool = row.tools[j % n];
      var el = document.createElement('div');
      el.className = 'book';
      el.dataset.r = row.i; el.dataset.j = j;
      var sp = face('spine', tool), cv = face('cover', tool);
      el.appendChild(sp.el); el.appendChild(cv.el);
      // a phone's books start out of the page too; the frame loop brings in the ones near the screen
      if (mobile) el.style.display = 'none';
      frag.appendChild(el);
      row.books.push({ el: el, j: j, tool: tool, sp: sp.img, cv: cv.img, cvf: cv.el, sps: sp.shade, cvs: cv.shade, gl: cv.gloss, g: -1, gp: '', hot: false, lift: 0, vis: !mobile, ch: false, tr: '', a: -1, b: -1, z: -1 });
    }
    row.el.appendChild(frag);
    row.lastRow = '';
    if (mobile) trimRows(row);
  }
  // a phone keeps the books of the few shelves around the one in front and lets the others go
  function trimRows(keep) {
    var ar = activeRowIndex(), made = [], spare = [];
    rows.forEach(function (r) { if (r.built && r.N) { made.push(r); if (r !== keep && !r.shown && Math.abs(r.i - ar) > 1) spare.push(r); } });
    spare.sort(function (a, b) { return Math.abs(b.i - ar) - Math.abs(a.i - ar); });
    for (var k = 0; made.length - k > 5 && k < spare.length; k++) emptyRow(spare[k]);
  }
  // Between moves, the shelves a visitor is likely to reach next get their books ahead of time, one
  // shelf at a time, so changing shelf never waits on them: every shelf on a wide screen, the ones
  // next to the front shelf on a phone.
  var fillT = 0;
  function fillSoon() {
    if (fillT) return;
    fillT = setTimeout(function next() {
      fillT = 0;
      if (performance.now() - moveAt < 350) { fillT = setTimeout(next, 250); return; }
      var ar = activeRowIndex(), best = null, bd = 1e9;
      rows.forEach(function (r) {
        if (r.built || !r.N || !r.el) return;
        var dd = Math.abs(r.i - ar) + (r.cat.s === curSec ? 0 : 100);
        if (mobile && dd > 1) return;
        if (dd < bd) { bd = dd; best = r; }
      });
      if (!best) return;
      fillRow(best);
      fillT = setTimeout(next, mobile ? 140 : 60);
    }, 200);
  }

  /* ---------------- art ---------------- */
  // Book art comes in groups: the entrance's books, then one shelf at a time,
  // the shelf in front first. A group's logos load together, its faces are drawn
  // a few at a time between frames, and every book of the group takes its art in
  // the same moment, so a shelf fills at once rather than book by book.
  var artGroups = [], artBusy = false, fontsReady = null, hdCache = {};
  function artKey(t) { return t.id + ':' + t._i + ':' + t._ci; }
  // On a phone, the books still waiting for their pictures. A book that has left this list before
  // its turn is skipped, so the shelf in front never waits behind a shelf that was only passed by.
  // A wide screen draws every book and keeps no list.
  var artWant = null, artLite = false;
  function wantArt(t) { return !mobile || !artWant || artWant[t.id] === 1; }
  function dropLogo(t) { if (mobile && window.HSArt.release) window.HSArt.release(t); }
  function queueArt(first) {
    var groups = [], seen = {};
    function add(list) {
      var g = [];
      list.forEach(function (t) {
        if (t._artKey === artKey(t) || seen[t.id]) return;
        seen[t.id] = 1; g.push(t);
      });
      if (g.length) groups.push(g);
    }
    // the entrance's books first while it shows, then the shelf in front, then its section, then the rest.
    // A phone's entrance shows no books and covers the shelves, so until it is gone only the shelf
    // in front is drawn: the phone keeps its memory and its time for the entrance itself.
    var lite = gateOpen && mobile && !!zoom && zoom.on;
    artLite = lite;
    if (gateOpen && !lite) add(gateTools);
    var order = [];
    if (first != null && rows[first]) {
      // A phone shows the book in front and a spine or two each side. Those are drawn first, as a
      // group of their own, so they wait on a handful of logos and not on the whole shelf's.
      var fr = rows[first];
      if (mobile && !fr.kind && fr.n > 9) {
        var near = [], fc = Math.round(fr.s || 0);
        for (var q = -3; q <= 3; q++) { var tq = fr.tools[mod(fc + q, fr.n)]; if (tq && near.indexOf(tq) < 0) near.push(tq); }
        add(near);
      }
      order.push(fr);
    }
    if (mobile) {
      // A phone draws a shelf when it is needed, never the whole library up front: the shelf in
      // front, then the one below it and the one above it in the same section. This runs again
      // each time another shelf comes to the front, so that shelf and its neighbours follow.
      if (!lite && order.length) [first + 1, first - 1].forEach(function (i) {
        if (rows[i] && rows[i].cat.s === rows[first].cat.s) order.push(rows[i]);
      });
    } else {
      rows.forEach(function (r) { if (r.cat.s === curSec && order.indexOf(r) < 0) order.push(r); });
      rows.forEach(function (r) { if (order.indexOf(r) < 0) order.push(r); });
    }
    order.forEach(function (r) { add(r.tools); });
    artGroups = groups;
    if (mobile) {
      artWant = {};
      groups.forEach(function (g) { g.forEach(function (t) { artWant[t.id] = 1; }); });
      // a logo fetched ahead for a shelf that is no longer next is let go
      rows.forEach(function (r) { if (!r.kind) r.tools.forEach(function (t) { if (artWant[t.id] !== 1) dropLogo(t); }); });
    } else artWant = null;
    // the logos of the next shelves start loading straight away
    groups.slice(0, 3).forEach(function (g) { g.forEach(function (t) { window.HSArt.logo(t); }); });
    runArt();
  }
  // faces are drawn only once a shelf has nearly stopped, so moving never waits on them
  var moveAt = 0;
  function runArt() {
    if (artBusy || !artGroups.length) return;
    artBusy = true;
    fontsReady.then(nextGroup);
  }
  function settle(p, ms) {
    return Promise.race([p.then(function (L) { return { L: L }; }, function () { return { L: null }; }),
      new Promise(function (res) { setTimeout(function () { res(null); }, ms); })]);
  }
  function artSizes() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    return [clamp(ws * dpr / 100, 1.1, 1.8), clamp(d * dpr / 474, 0.7, 1.1)];
  }
  function applyArt(t, key, u) {
    if (t._spine && t._spine.indexOf('blob:') === 0 && t._spine !== u[0]) URL.revokeObjectURL(t._spine);
    if (t._cover && t._cover.indexOf('blob:') === 0 && t._cover !== u[1]) URL.revokeObjectURL(t._cover);
    t._spine = u[0]; t._cover = u[1]; t._artKey = key;
    delete hdCache[t.id];
    rows.forEach(function (row) {
      if (row.i !== t._ci && !row.kind) return;
      row.books.forEach(function (b) { if (b.tool === t) { b.sp.src = u[0]; b.cv.src = u[1]; } });
    });
    (gateImgs[t.id] || []).forEach(function (im) { im.src = u[0]; });
  }
  // decodes an image ahead, so the books that show it paint in the same frame
  function predecode(url) {
    var im = document.createElement('img');
    if (!url || !im.decode) return Promise.resolve();
    im.src = url;
    return im.decode().catch(function () {});
  }
  function onShow(t) {
    var r = rows[activeRowIndex()];
    return !!r && r.tools.indexOf(t) >= 0;
  }
  function drawFaces(t, L, k) {
    var sp = null, cv = null;
    // A phone short of memory can refuse a new canvas. That book then goes without its picture
    // for now; it must not stop the queue, or no shelf after it would ever be drawn.
    try { sp = window.HSArt.render(t, 'spine', k[0], L); cv = window.HSArt.render(t, 'cover', k[1], L); }
    catch (err) {
      if (sp) sp.then(function (x) { if (x && x.indexOf('blob:') === 0) URL.revokeObjectURL(x); }, function () {});
      return Promise.resolve(null);
    }
    return Promise.all([sp, cv]).then(function (u) {
      // on a phone only the shelf in front is decoded ahead; the rest decode when their shelf
      // comes up, so a phone never holds every cover of the library unpacked at once
      if (mobile && !onShow(t)) return u;
      return Promise.all([predecode(u[0]), predecode(u[1])]).then(function () { return u; });
    }, function () { return null; });
  }
  // a book whose logo is slow is drawn on its own once the logo comes, so it never holds up its shelf
  function drawLate(t) {
    window.HSArt.logo(t).then(function (L) {
      return fontsReady.then(function () {
        var key = artKey(t);
        if (t._artKey === key || !wantArt(t)) { dropLogo(t); return; }
        return drawFaces(t, L, artSizes()).then(function (u) {
          if (u && t._artKey !== key) applyArt(t, key, u);
          else if (u) u.forEach(function (x) { if (x && x.indexOf('blob:') === 0) URL.revokeObjectURL(x); });
          dropLogo(t);
        });
      });
    });
  }
  function nextGroup() {
    var g = artGroups.shift();
    if (!g) { artBusy = false; return; }
    var again = !!g.again;
    g = g.filter(function (t) { return t._artKey !== artKey(t); });
    if (!g.length) { nextGroup(); return; }
    var keys = g.map(artKey);
    Promise.all(g.map(function (t) { return settle(window.HSArt.logo(t), 2500); })).then(function (got) {
      var ready = [], logos = [], late = [];
      g.forEach(function (t, n) { if (got[n]) { ready.push(n); logos.push(got[n].L); } else late.push(t); });
      late.forEach(drawLate);
      var jobs = [], i = 0;
      (function slice() {
        if (performance.now() - moveAt < (mobile ? 260 : 150)) { setTimeout(slice, 90); return; }
        // a phone draws in shorter bursts with a breath between them, so a touch never waits on a drawing
        var k = artSizes(), t0 = performance.now(), burst = mobile ? 6 : 10;
        do {
          var n = ready[i];
          if (n !== undefined) jobs.push(wantArt(g[n]) ? drawFaces(g[n], logos[i], k) : null);
          i++;
        } while (i < ready.length && performance.now() - t0 < burst);
        if (i < ready.length) { setTimeout(slice, mobile ? 24 : 0); return; }
        Promise.all(jobs).then(function (us) {
          us.forEach(function (u, m) {
            var n = ready[m];
            if (u && g[n]._artKey !== keys[n]) applyArt(g[n], keys[n], u);
            else if (u) u.forEach(function (x) { if (x && x.indexOf('blob:') === 0) URL.revokeObjectURL(x); });
          });
          // a phone lets each logo go once its book is drawn, so it never holds them all unpacked
          ready.forEach(function (n) { dropLogo(g[n]); });
          // a book that could not be drawn just now gets one more turn a little later, so it is not left bare
          var missed = again ? [] : ready.filter(function (n) { return wantArt(g[n]) && g[n]._artKey !== keys[n]; }).map(function (n) { return g[n]; });
          if (missed.length) setTimeout(function () { missed.again = true; artGroups.push(missed); runArt(); }, 1500);
          setTimeout(nextGroup, 0);
        });
      })();
    });
  }
  // The large cover for the detail sheet. A wide screen keeps each one it has made. A phone keeps
  // only the last: by the time another book asks for its own, the sheet no longer shows the old one.
  var hdLast = null;
  function hdCover(t) {
    if (!hdCache[t.id]) {
      var old = hdLast;
      hdCache[t.id] = fontsReady.then(function () { return window.HSArt.cover(t, 2); });
      if (mobile) {
        var mine = hdCache[t.id];
        hdLast = { id: t.id, p: mine };
        mine.then(function () { dropLogo(t); }, function () { dropLogo(t); });
        if (old) {
          if (hdCache[old.id] === old.p) delete hdCache[old.id];
          old.p.then(function (u) { if (u && u.indexOf('blob:') === 0) URL.revokeObjectURL(u); }, function () {});
        }
      }
    }
    return hdCache[t.id];
  }

  /* ---------------- tabs ---------------- */
  // A click with the pointer on a shelf control hands the keys back to the shelves,
  // so Enter opens the book in front instead of pressing that control again.
  function refocus(e) { if (e && e.detail > 0) stage.focus({ preventScroll: true }); }
  CATS.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tab lbl'; b.dataset.s = c.s;
    var s1 = document.createElement('span'); s1.textContent = c.tab;
    var cnt = document.createElement('span'); cnt.className = 'tab-n mono'; cnt.textContent = '00';
    b.appendChild(s1); b.appendChild(cnt);
    b.setAttribute('aria-label', c.name + ' shelf');
    b.addEventListener('click', function (e) { goRow(i); userActed(); refocus(e); });
    tabsInner.insertBefore(b, tabInd);
  });
  var indAt = { x: 0, w: 0 }, indRow = -1;
  function moveIndicator(animate) {
    var tabs = tabsInner.querySelectorAll('.tab'), ar = activeRowIndex(), b = tabs[ar];
    if (!b) return;
    Array.prototype.forEach.call(tabs, function (t, i) {
      if (i === ar) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    var to = { x: b.offsetLeft, w: b.offsetWidth };
    var cs = getComputedStyle(tabInd), m = cs.transform && cs.transform !== 'none' ? new DOMMatrixReadOnly(cs.transform) : null;
    if (m && indAt.w) indAt = { x: m.m41, w: parseFloat(cs.width) || indAt.w };
    tabInd.getAnimations().forEach(function (x) { x.cancel(); });
    var anim = tabInd.animate([
      { transform: 'translateX(' + indAt.x + 'px)', width: indAt.w + 'px' },
      { transform: 'translateX(' + to.x + 'px)', width: to.w + 'px' }
    ], { duration: animate && indAt.w ? dur(650) : 1, easing: EASE, fill: 'forwards' });
    indAt = to;
    if (mobile) {
      var left = b.offsetLeft - (tabsEl.clientWidth - b.offsetWidth) / 2;
      tabsEl.scrollTo({ left: left, behavior: reduce || !animate ? 'auto' : 'smooth' });
    }
    return anim;
  }

  /* ---------------- navigation ---------------- */
  function activeRowIndex() { return clamp(Math.round(rs), LO, HI); }
  function goRow(i) { RT = clamp(Math.round(i), LO, HI); }
  function step(dir) { var row = rows[clamp(Math.round(RT), LO, HI)]; row.T = Math.round(row.T) + dir; }
  function centerTool(row) {
    if (!row.n) return null;
    return row.tools[row.lin ? clamp(Math.round(row.s), 0, row.n - 1) : mod(Math.round(row.s), row.n)];
  }
  function centerBook(row) {
    if (!row.N) return null;
    var j = row.lin ? clamp(Math.round(row.s), 0, row.N - 1) : mod(Math.round(row.s), row.N);
    fillRow(row);
    return row.books[j];
  }
  function wrapR(j, row) { var r = j - row.s, N = row.N; return row.lin ? r : mod(r + N / 2, N) - N / 2; }
  // brings a shelf to the front, with one of its books in the middle
  function showRow(row, idx, animate) {
    if (!row) return;
    if (row.cat.s !== curSec) setSection(row.cat.s, animate !== false);
    RT = clamp(row.i, LO, HI);
    if (animate === false) rs = RT;
    if (idx != null && row.n) {
      if (row.lin) row.T = clamp(idx, 0, row.n - 1);
      else { var c = Math.round(row.T), dl = mod(idx - c, row.n); if (dl > row.n / 2) dl -= row.n; row.T = c + dl; }
      if (animate === false) row.s = row.T;
    }
    userActed();
  }

  $('#prevBook').addEventListener('click', function (e) { step(-1); userActed(); refocus(e); });
  $('#nextBook').addEventListener('click', function (e) { step(1); userActed(); refocus(e); });
  $('#upShelf').addEventListener('click', function (e) { goRow(Math.round(RT) - 1); userActed(); refocus(e); });
  $('#downShelf').addEventListener('click', function (e) { goRow(Math.round(RT) + 1); userActed(); refocus(e); });
  capOpen.addEventListener('click', function () { openActive(); });

  // autoplay ring
  var playing = false, playStart = 0, PLAY_MS = 4800, RING = 2 * Math.PI * 19;
  playProg.style.strokeDasharray = RING;
  playProg.style.strokeDashoffset = RING;
  playBtn.addEventListener('click', function () {
    playing = !playing; playStart = performance.now();
    playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    playBtn.setAttribute('aria-label', playing ? 'Pause the shelf' : 'Play the shelf');
    playBtn.classList.toggle('on', playing);
    if (!playing) playProg.style.strokeDashoffset = RING;
  });
  function userActed() { playStart = performance.now(); }

  /* wheel: sideways turns books, up and down moves between shelves */
  var snapTimer = 0, wAcc = 0, wLast = 0, wStepAt = 0, wLock = false, wPrev = 0;
  addEventListener('wheel', function (e) {
    if (overlay()) return;
    if (tabsEl.contains(e.target)) return;
    if (e.target && e.target.closest && e.target.closest('.tc')) return;
    e.preventDefault();
    var dx = e.deltaX, dy = e.deltaY, m = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? VH : 1;
    dx *= m; dy *= m;
    if (e.shiftKey && !dx) { dx = dy; dy = 0; }
    if (Math.abs(dx) > Math.abs(dy)) {
      var row = rows[clamp(Math.round(RT), LO, HI)];
      row.T += dx / (ws + gap) * 0.5;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(function () { row.T = Math.round(row.T); }, 160);
    } else {
      // One wheel gesture moves one shelf. A trackpad or a smooth-scrolling wheel
      // keeps sending events for a second or more after the swipe (momentum), so
      // after a step the wheel stays locked until the events pause, or until a
      // clearly new, stronger swipe starts once the slide has settled.
      var now = performance.now(), a = Math.abs(dy), quiet = now - wLast > 220;
      if (quiet) wAcc = 0;
      if (wLock && (quiet || (a > wPrev * 2 + 12 && Math.abs(RT - rs) < 0.12 && now - wStepAt > 500))) wLock = false;
      wLast = now; wPrev = a;
      if (!wLock) {
        wAcc += dy;
        if (Math.abs(wAcc) >= 30) { goRow(Math.round(RT) + Math.sign(wAcc)); wAcc = 0; wLock = true; wStepAt = now; }
      }
    }
    userActed();
  }, { passive: false });

  /* drag: the axis is decided after 6px */
  var drag = null, dragging = '';
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || overlay()) return;
    moveAt = performance.now();
    var row = rows[clamp(Math.round(RT), LO, HI)];
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), t0: performance.now(), vx: 0, vy: 0, row: row, s0: row.T, r0: RT, axis: '', target: e.target };
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0, now = performance.now();
    if (!drag.axis && Math.hypot(dx, dy) > 6) { drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; dragging = drag.axis; }
    var dt = Math.max(1, now - drag.lt);
    drag.vx = drag.vx * 0.6 + ((e.clientX - drag.lx) / dt * 1000) * 0.4;
    drag.vy = drag.vy * 0.6 + ((e.clientY - drag.ly) / dt * 1000) * 0.4;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
    if (drag.axis === 'x') drag.row.T = drag.s0 - dx / (ws + gap);
    else if (drag.axis === 'y') RT = clamp(drag.r0 - dy / P, LO - 0.35, HI + 0.35);
    userActed();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var g = drag; drag = null; dragging = '';
    // A tap stays a tap when the finger or the pad slips a few pixels on the way up.
    var slip = Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 12 && performance.now() - g.t0 < 450;
    if (e.type === 'pointerup' && (!g.axis || slip)) {
      if (g.axis === 'x') g.row.T = g.s0;
      else if (g.axis === 'y') RT = g.r0;
      clickAt(g.target, e.clientX, e.clientY);
      return;
    }
    if (g.axis === 'x') {
      var extra = clamp(-g.vx * 0.12 / (ws + gap), -6, 6);
      g.row.T = Math.round(g.row.T + extra);
    } else if (g.axis === 'y') {
      // a swipe moves at most one shelf from where it started
      var r0 = Math.round(g.r0);
      RT = clamp(clamp(Math.round(RT - g.vy * 0.08 / P), r0 - 1, r0 + 1), LO, HI);
    }
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // The book or toy under a tap. A browser can report another layer than the face
  // that was tapped on a book turned in 3D, so when the reported element is not a
  // book, look through every layer at that point, then at where the faces are drawn.
  function bookAt(target, x, y) {
    var el = target && target.closest ? target.closest('.toy, .book') : null;
    if (el || x == null) return el;
    try {
      var all = document.elementsFromPoint ? document.elementsFromPoint(x, y) || [] : [];
      for (var i = 0; i < all.length; i++) {
        var h = all[i].closest ? all[i].closest('.toy, .book') : null;
        if (h) return h;
      }
    } catch (err) {}
    var row = rows[activeRowIndex()], best = null, bz = -Infinity;
    if (!row || !row.shown) return null;
    fillRow(row);
    row.books.forEach(function (b) {
      if (!b.vis || b.z <= bz) return;
      (b.ch ? [b.sp] : [b.cv, b.sp]).some(function (im) {
        var r = im.getBoundingClientRect();
        if (r.width > 2 && r.height > 2 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { best = b.el; bz = b.z; return true; }
        return false;
      });
    });
    return best;
  }
  function clickAt(target, x, y) {
    var hit = bookAt(target, x, y);
    if (!hit) return;
    if (hit.classList.contains('toy')) { hopToy(hit); return; }
    var el = hit;
    var ri = +el.dataset.r, j = +el.dataset.j, row = rows[ri];
    if (!row) return;
    var r = wrapR(j, row), ar = activeRowIndex();
    if (ri === ar && Math.abs(rs - ar) < 0.25 && Math.abs(r) < 0.5) { fillRow(row); if (row.books[j]) openDetail(row, row.books[j]); return; }
    row.T = Math.round(row.s + r);
    goRow(ri);
    userActed();
  }
  function hopToy(toy) {
    var inner = toy.querySelector('.toy-in');
    if (!inner || reduce) return;
    inner.classList.remove('hop');
    void inner.offsetWidth;
    inner.classList.add('hop');
    setTimeout(function () { inner.classList.remove('hop'); }, 820);
  }
  function openActive() {
    var row = rows[activeRowIndex()], b = centerBook(row);
    if (!b) return;
    RT = row.i; row.T = Math.round(row.T);
    openDetail(row, b);
  }

  addEventListener('keydown', function (e) {
    if (gateOpen) {
      if (gateBusy) { if (e.key !== 'Tab') e.preventDefault(); return; }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) {
        gate.scrollBy({ top: (e.key === 'ArrowRight' ? 1 : -1) * innerHeight * 0.5, behavior: reduce ? 'auto' : 'smooth' });
        e.preventDefault();
      }
      return;
    }
    if (shareOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeShare(); }
      else if (e.key === 'Tab') trapFocus(e, sharePanel);
      return;
    }
    if (todOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeTod(false); }
      else if (e.key === 'Tab') trapFocus(e, todPanel);
      return;
    }
    if (detailOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeDetail(); }
      else if (e.key === 'Tab') trapFocus(e, $('#detail'));
      return;
    }
    if (submitOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeSubmit(); }
      else if (e.key === 'Tab') trapFocus(e, $('#submit'));
      return;
    }
    var tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    var k = e.key;
    if (k === '/') { $('#q').focus(); e.preventDefault(); return; }
    if ((k === 'p' || k === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey && (e.target === document.body || e.target === stage)) {
      togglePin(centerTool(rows[activeRowIndex()])); e.preventDefault(); userActed(); return;
    }
    if (k === 'ArrowLeft') { step(-1); e.preventDefault(); }
    else if (k === 'ArrowRight') { step(1); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowDown' || k === 'PageDown') {
      e.preventDefault();
      // a held key repeats; wait for the slide to settle before the next shelf
      if (e.repeat && Math.abs(RT - rs) > 0.2) return;
      goRow(Math.round(RT) + (k === 'ArrowUp' || k === 'PageUp' ? -1 : 1));
    }
    else if ((k === 'Enter' || k === ' ') && (e.target === document.body || e.target === stage)) { openActive(); e.preventDefault(); }
    else return;
    userActed();
  });
  function trapFocus(e, box) {
    var f = Array.prototype.filter.call(box.querySelectorAll('a[href],button:not([disabled]),input,select,textarea'), function (x) { return x.getClientRects().length > 0 && !x.hidden; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  }

  /* ---------------- pointer and cursor ---------------- */
  var mx = -100, my = -100, hasMouse = false, hover = null, hoverAt = 0, overBtn = false, overFront = false;
  var cur = { x: -100, y: -100, s: 1, fill: 0, dot: 1, lbl: 0 };
  if (fine) root.classList.add('has-cursor'); else cursor.hidden = true;
  addEventListener('pointermove', function (e) {
    mx = e.clientX; my = e.clientY;
    if (e.pointerType === 'mouse') hasMouse = true;
    pick(e.target);
  });
  document.addEventListener('mouseleave', function () { hasMouse = false; hover = null; });
  var overToy = null;
  function pick(t) {
    if (!t || !t.closest) { hover = null; overBtn = false; overToy = null; return; }
    overBtn = !!t.closest('button, a[href], input, select, textarea, label, [role="option"], .toy');
    // a toy on the shelf in front gives a little hop when the mouse reaches it
    var toy = t.closest('.toy');
    if (toy !== overToy) { overToy = toy; if (toy && hasMouse && !toy.closest('.row.rest')) hopToy(toy); }
    var el = !overlay() && t.closest('.book');
    hover = el ? { row: +el.dataset.r, j: +el.dataset.j } : null;
  }

  /* ---------------- caption ---------------- */
  var capKey = '';
  var capX = $('#capX'), capActs = $('#capActs');
  var shareBtn = $('#shareBtn'), unpinBtn = $('#unpinBtn'), keepBtn = $('#keepBtn');
  function setCaption(row, tool, instant) {
    var kind = row.kind, home = tool && rows[tool._ci] ? rows[tool._ci].cat : row.cat;
    var name, sub, meta;
    if (!tool) {
      name = kind === 'mine' ? 'My shelf is empty' : kind === 'new' ? 'No new tools this week' : 'Nothing here yet';
      sub = kind === 'mine' ? 'Open a book, then pin it' : kind === 'new' ? 'New ones land on Mondays' : row.cat.name;
      meta = '';
    } else {
      name = tool.n; sub = home.name;
      meta = [tool.lic, tool.lang].filter(Boolean).join(' \u00b7 ');
      if (kind === 'new' && okDate(tool.added)) meta = ['Added ' + dayLabel(dayNum(tool.added)), meta].filter(Boolean).join(' \u00b7 ');
      else if (kind === 'shared') { sub = (shared && shared.name ? shared.name : 'A shared shelf') + ' \u00b7 ' + home.name; }
    }
    var parts = [
      { cls: 'cap-name', text: name },
      { cls: 'cap-sub lbl', text: sub },
      { cls: 'cap-meta mono', text: meta }
    ];
    var lines = capEl.querySelectorAll('.cap-l');
    parts.forEach(function (p, i) {
      var line = lines[i];
      var span = document.createElement('span');
      span.className = 'cap-in';
      span.textContent = p.text;
      var old = Array.prototype.slice.call(line.querySelectorAll('.cap-in'));
      line.appendChild(span);
      if (instant || reduce) { old.forEach(function (o) { o.remove(); }); return; }
      old.forEach(function (o) {
        o.classList.add('out');
        var a = o.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { duration: 650, easing: EASE, delay: i * 40, fill: 'forwards' });
        a.onfinish = function () { o.remove(); };
      });
      span.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 650, easing: EASE, delay: i * 40, fill: 'backwards' });
      if (i === 0) scramble(span, p.text, 560);
    });
    // under the three lines: what can be done with a shelf of pins
    var acts = (kind === 'mine' && !!tool) || (kind === 'shared' && !!tool);
    capEl.classList.toggle('has-x', acts);
    capActs.hidden = !acts;
    shareBtn.hidden = unpinBtn.hidden = kind !== 'mine';
    keepBtn.hidden = kind !== 'shared';
    if (acts && !instant && !reduce) capX.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650, easing: EASE });
    capOpen.disabled = !tool;
    capOpen.setAttribute('aria-label', tool ? 'Open ' + tool.n : name);
    capLive.textContent = tool ? tool.n + '. ' + (kind ? row.cat.name + '. ' : '') + home.name + ' shelf. ' + (tool.lic ? 'Licence ' + tool.lic + '.' : '') : name + '. ' + sub + '.';
    var idx = tool ? row.tools.indexOf(tool) : -1;
    footIdx.textContent = pad(idx + 1) + ' / ' + pad(row.n);
    shelfIdx.textContent = pad(relIdx(row.i) + 1) + ' / ' + pad(secSize(row.i));
  }
  shareBtn.addEventListener('click', function () { openShare(); });
  unpinBtn.addEventListener('click', function (e) { togglePin(centerTool(rows[activeRowIndex()])); refocus(e); });
  keepBtn.addEventListener('click', function (e) { saveShared(); refocus(e); });

  /* ---------------- detail sheet ---------------- */
  var detailOpen = false, detailBusy = false, detailTool = null, inkStart = 0, inkOn = false;
  var detail = $('#detail'), sheet = $('#sheet'), dImg = $('#dImg');
  var blobs = Array.prototype.slice.call(detail.querySelectorAll('.ink-b'));
  var BLOBS = [[150, 310, 0], [340, 564, 120], [250, 113, 220], [90, 714, 300], [400, 235, 360], [260, 808, 420], [230, 442, 180]];
  blobs.forEach(function (c, i) { c.setAttribute('cx', BLOBS[i][0]); c.setAttribute('cy', BLOBS[i][1]); c.setAttribute('r', 0); });
  function overlay() { return detailOpen || submitOpen || gateOpen || shareOpen || todOpen; }
  function coverRect(b) {
    var el = b && b.el.querySelector('.cover');
    var bb = el ? el.getBoundingClientRect() : null;
    // no book, or one that is not in the page just now: the place where the front cover stands
    if (!bb || (!bb.width && !bb.height)) bb = { left: W / 2 - d / 2, top: Y0 - H / 2, width: d, height: H };
    var th = 4.5 * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), den = c * c - s * s;
    var w = (bb.width * c - bb.height * s) / den, h = (bb.height * c - bb.width * s) / den;
    if (!(w > 4) || !(h > 4)) { w = bb.width; h = bb.height; }
    return { cx: bb.left + bb.width / 2, cy: bb.top + bb.height / 2, w: w, h: h };
  }
  function insetFor(rc) {
    var vw = document.documentElement.clientWidth, vh = innerHeight;
    return 'inset(' + (rc.cy - rc.h / 2) + 'px ' + (vw - rc.cx - rc.w / 2) + 'px ' + (vh - rc.cy - rc.h / 2) + 'px ' + (rc.cx - rc.w / 2) + 'px)';
  }
  function repoLabel(url) {
    try { var u = new URL(url); var p = u.pathname.replace(/\/+$/, '').replace(/^\//, ''); return (u.hostname === 'github.com' ? '' : u.hostname.replace(/^www\./, '') + ' · ') + p; }
    catch (e) { return ''; }
  }
  function fillDetail(row, t) {
    var home = rows[t._ci] ? rows[t._ci].cat : row.cat;
    $('#dSub').textContent = SEC[home.s].name + ' \u00b7 ' + home.name + (t.new ? ' \u00b7 New this week' : '');
    // today's tool of the day carries its "why it matters" on the sheet
    var asPick = !!todPick && todPick.id === t.id && !!WHY[t.id];
    $('#dWhyM').hidden = !asPick;
    if (asPick) {
      $('#dWhyK').textContent = 'Tool of the day \u00b7 Why it matters';
      $('#dWhy').textContent = WHY[t.id];
    }
    $('#dTitle').textContent = t.n;
    var safe = /^https:\/\//i.test(t.repo || '');
    $('#dMeta').textContent = [safe ? repoLabel(t.repo) : '', t.lic, t.lang].filter(Boolean).join(' · ');
    $('#dDesc').textContent = t.d || '';
    var note = $('#dNoteM');
    if (t.note) { note.hidden = false; $('#dNote').textContent = t.note; } else note.hidden = true;
    $('#dCredit').textContent = t.sub
      ? 'Suggested by a visitor and approved by the owner of this page. The details are as the visitor gave them. Use security tools only on systems you own or have permission to test.'
      : 'Licence and description checked at the project’s own repository, ' + (window.HS_CHECKED || '') + '.' + (t.logo ? ' The logo on this book is the project’s own, taken from its repository or website, and belongs to the project.' : '') + ' Use security tools only on systems you own or have permission to test.';
    var link = $('#dLink');
    if (safe) { link.href = t.repo; link.hidden = false; }
    else { link.removeAttribute('href'); link.hidden = true; }
    dPin.hidden = !validId(t.id);
    syncPinBtn(t);
  }
  var dPin = $('#dPin');
  function syncPinBtn(t) {
    t = t || detailTool;
    if (!t) return;
    var on = isPinned(t);
    dPin.textContent = on ? 'Unpin from my shelf' : 'Pin to my shelf';
    dPin.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  dPin.addEventListener('click', function () { if (detailTool) togglePin(detailTool); });
  function openDetail(row, b) {
    if (detailOpen || detailBusy || !b || !b.tool) return;
    var t = b.tool, rc;
    // fill the sheet first, so a problem with one field can never leave the page locked
    try { fillDetail(row, t); } catch (err) { $('#dTitle').textContent = t.n || ''; }
    try { rc = coverRect(b); } catch (err) { rc = { cx: W / 2, cy: Y0, w: d, h: H }; }
    detailOpen = true; detailBusy = true; detailTool = t; hover = null;
    dImg.setAttribute('href', t._cover || '');
    hdCover(t).then(function (u) { if (detailTool === t) dImg.setAttribute('href', u); }, function () {});
    detail.hidden = false;
    main.inert = true;
    sheet.scrollTop = 0;
    sheet.style.transformOrigin = rc.cx + 'px ' + rc.cy + 'px';
    var an = sheet.animate([
      { clipPath: insetFor(rc), transform: 'rotate(-4.5deg)' },
      { clipPath: 'inset(0px 0px 0px 0px)', transform: 'rotate(0deg)' }
    ], { duration: dur(1050), easing: EASE_SHEET, fill: 'both' });
    detail.querySelectorAll('.m .l').forEach(function (l, i) {
      l.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0)' }], { duration: dur(900), delay: reduce ? 0 : 620 + i * 75, easing: EASE, fill: 'both' });
    });
    inkStart = performance.now() + (reduce ? -5000 : 520); inkOn = true;
    // the sheet takes taps once it is open, even if the browser never reports the end of the animation
    var opened = false, ready = function () { if (opened) return; opened = true; if (detailTool === t) detailBusy = false; };
    an.onfinish = ready; setTimeout(ready, dur(1050) + 500);
    setTimeout(function () { $('#dClose').focus({ preventScroll: true }); }, reduce ? 0 : 400);
  }
  function closeDetail() {
    if (!detailOpen || detailBusy) return;
    detailBusy = true;
    var row = rows[activeRowIndex()], b = centerBook(row), rc;
    try { rc = coverRect(b); } catch (err) { rc = { cx: W / 2, cy: Y0, w: d, h: H }; }
    sheet.style.transformOrigin = rc.cx + 'px ' + rc.cy + 'px';
    detail.querySelectorAll('.m .l').forEach(function (l) {
      l.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(115%)' }], { duration: dur(420), easing: EASE, fill: 'both' });
    });
    var an = sheet.animate([
      { clipPath: 'inset(0px 0px 0px 0px)', transform: 'rotate(0deg)' },
      { clipPath: insetFor(rc), transform: 'rotate(-4.5deg)' }
    ], { duration: dur(850), easing: EASE_SHEET, fill: 'both' });
    var closed = false, finish = function () {
      if (closed) return; closed = true;
      detail.hidden = true; detailOpen = false; detailBusy = false; inkOn = false; detailTool = null;
      blobs.forEach(function (c) { c.setAttribute('r', 0); });
      sheet.getAnimations().forEach(function (a) { a.cancel(); });
      detail.querySelectorAll('.m .l').forEach(function (l) { l.getAnimations().forEach(function (a) { a.cancel(); }); });
      main.inert = false;
      stage.focus({ preventScroll: true });
    };
    an.onfinish = finish; setTimeout(finish, dur(850) + 500);
  }
  $('#dClose').addEventListener('click', closeDetail);

  /* ---------------- frame loop ---------------- */
  var last = performance.now(), activeShown = -1, pickAt = 0, stillOn = false;
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    var kR = dragging === 'y' ? 18 : 5.2;
    rs = reduce && dragging !== 'y' ? RT : ease(rs, RT, kR, dt);
    if (Math.abs(RT - rs) < 1e-4) rs = RT;
    var ar = activeRowIndex();
    if (ar !== activeShown) { activeShown = ar; moveIndicator(true); queueArt(ar); fillSoon(); }
    // a phone drew only the front shelf while its entrance was up; once that is gone, however it
    // went, the shelves next to it are drawn too
    else if (artLite && !(gateOpen && mobile && !!zoom && zoom.on)) queueArt(ar);
    var arow = rows[ar];

    if (hasMouse && !overlay() && now - pickAt > 90) { pickAt = now; pick(document.elementFromPoint(mx, my)); }

    // which book is in front, and is the pointer on it
    overFront = false;
    if (hover && hover.row === ar && Math.abs(rs - ar) < 0.25 && arow.N) {
      overFront = Math.abs(wrapR(hover.j, arow)) < 0.5;
    }
    var tYt = 0, tXt = 0;
    if (hasMouse && !overlay()) {
      if (overFront) { tYt = clamp((mx - W / 2) / (0.55 * d) * 9, -9, 9); tXt = clamp(-(my - Y0) / (H / 2) * 6, -6, 6); }
      else tYt = (mx - W / 2) / W * 5;
    }
    tiltY = reduce ? tYt : ease(tiltY, tYt, 7, dt);
    tiltX = reduce ? tXt : ease(tiltX, tXt, 7, dt);

    // nothing on the shelves shows while the entrance or the detail sheet covers them
    var covered = (gateOpen && !gateBusy && !gatePeek) || (detailOpen && !detailBusy);
    if (covered !== stillOn) { stage.classList.toggle('still', covered); stillOn = covered; }
    if (Math.abs(RT - rs) > 0.03 || dragging) moveAt = now;
    // A shelf at rest hides its neighbours fully, above and below the screen. A desktop keeps them
    // drawn so a move starts at once; a phone draws only the shelves that can be seen, and fewer
    // books past the screen's edges, which is most of what it has to hold and to move.
    var near = mobile ? 0.999 : 1.15;
    for (var ri = 0; ri < rows.length && !covered; ri++) {
      var row = rows[ri], dist = ri - rs, ad = Math.abs(dist);
      if (ad > near || (!row.N && !row.kind) || row.cat.s !== curSec || ri > HI) { if (row.shown) { row.el.style.display = 'none'; boardsShow(row, false); row.shown = false; } continue; }
      if (!row.shown) { row.el.style.display = ''; boardsShow(row, true); row.shown = true; }
      if (!row.built) fillRow(row);
      // a shelf that does not wrap stops at its first and last book, with a little give while it is dragged
      if (row.lin && row.n) { var give = dragging === 'x' && drag && drag.row === row ? 0.35 : 0; row.T = clamp(row.T, -give, row.n - 1 + give); }
      var kB = (dragging === 'x' && drag && drag.row === row) ? 18 : 5.2;
      row.s = (reduce && dragging !== 'x') ? row.T : ease(row.s, row.T, kB, dt);
      if (Math.abs(row.T - row.s) < 1e-4) row.s = row.T;
      else if (Math.abs(row.T - row.s) > 0.03) moveAt = now;
      // toys only move on the shelf in front
      var rest = ad > 0.5;
      if (rest !== row.rest) { row.el.classList.toggle('rest', rest); row.rest = rest; }
      var rtf = 'translate3d(0px,' + (dist * P).toFixed(2) + 'px,' + (-Math.min(ad, 1) * 0.7 * H).toFixed(2) + 'px) rotateX(' + (clamp(-dist, -1, 1) * 9).toFixed(3) + 'deg)';
      if (rtf !== row.lastRow) { row.el.style.transform = rtf; boardsAt(row, rtf); row.lastRow = rtf; }
      var f = smooth(Math.max(0, 1 - ad * 1.5)), dim = 0.2 * Math.min(1, ad);
      var eo = Math.round(f * 50) / 50;
      if (eo !== row.edgeO) { row.edge.style.opacity = eo; row.edgeO = eo; }
      var N = row.N, lim = W / 2 + (mobile ? 0.7 : 1.5) * d;
      for (var k = 0; k < N; k++) {
        var b = row.books[k];
        var r = row.lin ? b.j - row.s : mod(b.j - row.s + N / 2, N) - N / 2;
        var Br = Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : (r < 0 ? -0.5 : 0.5);
        var x = r * (ws + gap) + (d - ws + 1.6 * gap) * Br * f;
        // A book past the edge is only hidden on a wide screen. On a phone it leaves the page: a
        // hidden book still has its two turned faces kept ready, and most of a phone's books are
        // past the edges. It comes back, where it was, as it nears the screen again.
        if (Math.abs(x) > lim) { if (b.vis) { if (mobile) b.el.style.display = 'none'; else b.el.style.visibility = 'hidden'; b.vis = false; } continue; }
        if (!b.vis) { if (mobile) b.el.style.display = ''; else b.el.style.visibility = ''; b.vis = true; }
        var target = hover && hover.row === ri && hover.j === b.j ? 1 : 0;
        b.lift = reduce ? target : ease(b.lift, target, 12, dt);
        if (b.lift < 1e-3) b.lift = 0;
        var o = smooth(Math.max(0, 1 - Math.abs(r))) * f;
        var y = -o * 0.025 * H - b.lift * 0.06 * H - (reduce ? 0 : o * Math.sin(now / 1400) * 0.008 * H), z = o * 0.2 * H;
        var tr = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,' + z.toFixed(2) + 'px) rotateZ(' + (-4.5 * o).toFixed(3) + 'deg) rotateX(' + (tiltX * o).toFixed(3) + 'deg) rotateY(' + (-90 * o + tiltY * o).toFixed(3) + 'deg)';
        if (tr !== b.tr) { b.el.style.transform = tr; b.tr = tr; }
        // A book right of the front one, standing straight, has its cover on its far
        // side, behind its spine; it is hidden so no browser can paint it over the spine.
        var ch = o === 0 && x > 0;
        if (ch !== b.ch) { b.cvf.style.visibility = ch ? 'hidden' : ''; b.ch = ch; }
        var sa = 1 - (1 - o * 0.55) * (1 - dim), sb = 1 - (1 - (1 - o) * 0.5) * (1 - dim);
        sa = Math.round(sa * 200) / 200; sb = Math.round(sb * 200) / 200;
        if (sa !== b.a) { b.sps.style.opacity = sa; b.a = sa; }
        if (sb !== b.b) { b.cvs.style.opacity = sb; b.b = sb; }
        var hot = b.lift > 0.5;
        if (hot !== b.hot) { b.el.classList.toggle('hot', hot); b.hot = hot; }
        // a band of light crosses the front cover every few seconds
        var go = o > 0.6 ? Math.round(o * 20) / 20 : 0;
        if (go !== b.g) { b.gl.style.opacity = go; b.g = go; }
        // moved with a transform only while it shows, so the cover is not repainted
        var gx = '';
        if (go) {
          var ph = reduce ? 1 : ((now + b.j * 900) % 5200) / 1400;
          gx = (ph < 1 ? -110 + ph * 220 : 110).toFixed(1);
        }
        if (gx !== b.gp) { b.gl.style.transform = gx ? 'translate3d(' + gx + '%,0,0)' : ''; b.gp = gx; }
        var zi = Math.round(100 - Math.abs(r) * 4);
        if (zi !== b.z) { b.el.style.zIndex = zi; b.z = zi; }
      }
    }

    // caption follows the front book of the active shelf
    var tool = centerTool(arow);
    if (tool || arow.kind) {
      var key = ar + ':' + (tool ? tool.id : '') + ':' + arow.n;
      if (key !== capKey) { var firstCap = !capKey; capKey = key; setCaption(arow, tool, firstCap); }
    }

    // autoplay
    if (playing && !overlay()) {
      var p = (now - playStart) / PLAY_MS;
      if (p >= 1) { arow.T = arow.lin && Math.round(arow.T) >= arow.n - 1 ? 0 : Math.round(arow.T) + 1; playStart = now; p = 0; }
      playProg.style.strokeDashoffset = (RING * (1 - p)).toFixed(2);
    }

    // ink bleeding into the detail art
    if (inkOn) {
      var inkDone = true;
      for (var bi = 0; bi < blobs.length; bi++) {
        var tt = clamp((now - inkStart - BLOBS[bi][2]) / 1250, 0, 1), e3 = 1 - Math.pow(1 - tt, 3);
        blobs[bi].setAttribute('r', (720 * e3).toFixed(1));
        if (tt < 1) inkDone = false;
      }
      // once every blot has spread there is nothing left to redraw, and the filter can rest
      if (inkDone) inkOn = false;
    }

    // cursor
    if (fine) {
      var st = overBtn ? 'btn' : (!overlay() && overFront) ? 'open' : (!overlay() && hover) ? 'spine' : 'def';
      var ts = st === 'btn' ? 0.55 : st === 'open' ? 1.75 : st === 'spine' ? 0.72 : 1;
      cur.x = reduce ? mx : ease(cur.x, mx, 30, dt);
      cur.y = reduce ? my : ease(cur.y, my, 30, dt);
      cur.s = reduce ? ts : ease(cur.s, ts, 14, dt);
      cur.fill = reduce ? (st === 'open' ? 1 : 0) : ease(cur.fill, st === 'open' ? 1 : 0, 14, dt);
      cur.dot = reduce ? (st === 'btn' || st === 'open' ? 0 : 1) : ease(cur.dot, st === 'btn' || st === 'open' ? 0 : 1, 14, dt);
      cur.lbl = reduce ? (st === 'open' ? 1 : 0) : ease(cur.lbl, st === 'open' ? 1 : 0, 14, dt);
      cursor.style.transform = 'translate3d(' + cur.x.toFixed(1) + 'px,' + cur.y.toFixed(1) + 'px,0)';
      curRing.style.transform = 'scale(' + cur.s.toFixed(3) + ')';
      curFill.style.transform = 'scale(' + (cur.fill * cur.s).toFixed(3) + ')';
      curDot.style.transform = 'scale(' + cur.dot.toFixed(3) + ')';
      curLbl.style.transform = 'scale(' + cur.lbl.toFixed(3) + ')';
      cursor.classList.toggle('away', !hasMouse);
      if (cur.dk !== gateOpen) { cursor.classList.toggle('dk', gateOpen); cur.dk = gateOpen; }
    }
    requestAnimationFrame(frame);
  }
  var tiltX = 0, tiltY = 0;

  /* ---------------- submissions ---------------- */
  var submitOpen = false, submitBusy = false;
  var subPanel = $('#submit'), sSheet = $('#sSheet'), subBtn = $('#submitBtn'), subFrom = subBtn;
  var form = $('#sForm'), sErr = $('#sErr'), sNote = $('#sNote'), sSend = $('#sSend'), sCopy = $('#sCopy');
  SECTIONS.forEach(function (x) {
    if (x.id === 'picks') return;
    var g = document.createElement('optgroup'); g.label = x.name;
    CATS.forEach(function (c) {
      if (c.s !== x.id || c.kind) return;
      var o = document.createElement('option'); o.value = c.id; o.textContent = c.name; g.appendChild(o);
    });
    $('#fCat').appendChild(g);
  });
  function btnRect() {
    var r = subFrom.getBoundingClientRect();
    if (!r.width) r = subBtn.getBoundingClientRect();
    return 'inset(' + r.top + 'px ' + (document.documentElement.clientWidth - r.right) + 'px ' + (innerHeight - r.bottom) + 'px ' + r.left + 'px)';
  }
  function openSubmit() {
    if (submitOpen || submitBusy || detailOpen) return;
    submitOpen = true; submitBusy = true; hover = null;
    if (!$('#fName').value) { var ac = rows[activeRowIndex()].cat; $('#fCat').value = ac.kind ? CATS[0].id : ac.id; }
    subPanel.hidden = false; main.inert = true;
    var a = sSheet.animate([{ clipPath: btnRect() }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: dur(820), easing: EASE_SHEET, fill: 'both' });
    subPanel.querySelectorAll('.m .l').forEach(function (l, i) {
      l.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0)' }], { duration: dur(800), delay: reduce ? 0 : 380 + i * 60, easing: EASE, fill: 'both' });
    });
    a.onfinish = function () { submitBusy = false; };
    setTimeout(function () { $('#fName').focus({ preventScroll: true }); }, reduce ? 0 : 500);
    renderData();
  }
  function closeSubmit() {
    if (!submitOpen || submitBusy) return;
    submitBusy = true;
    var a = sSheet.animate([{ clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: btnRect() }], { duration: dur(650), easing: EASE_SHEET, fill: 'both' });
    a.onfinish = function () {
      subPanel.hidden = true; submitOpen = false; submitBusy = false; main.inert = false;
      sSheet.getAnimations().forEach(function (x) { x.cancel(); });
      subFrom.focus({ preventScroll: true });
    };
  }
  [subBtn, $('#submitBtn2')].forEach(function (b) { if (b) b.addEventListener('click', function () { subFrom = b; openSubmit(); }); });
  $('#sClose').addEventListener('click', closeSubmit);

  var db = null, user = null, uid = null, canEdit = false, canWrite = null, refused = false;
  var mine = { confirmed: false, items: [] }, reviews = {}, queue = [], shelfDocs = [];
  var dataState = 'loading'; // loading | ready | none | slow

  function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function readForm() {
    return {
      name: clean($('#fName').value, 40), repo: clean($('#fRepo').value, 200), cat: $('#fCat').value,
      lic: clean($('#fLic').value, 40), lang: clean($('#fLang').value, 24), desc: clean($('#fDesc').value, 200)
    };
  }
  function validate(f) {
    if (f.name.length < 2) return 'Give the tool’s name.';
    if (!/^https:\/\/[^\s/]+\.[^\s/]+\/\S+/i.test(f.repo)) return 'Add the link to its repository, starting with https://';
    if (!realCat(f.cat)) return 'Pick a shelf.';
    if (f.lic.length < 2) return 'Add its open-source licence, as the repository states it.';
    if (f.desc.length < 10) return 'Say in a sentence what it does.';
    return '';
  }
  function newKey() {
    var a = new Uint8Array(6); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (x, i) { a[i] = Math.random() * 256; });
    return Date.now().toString(36) + '-' + Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function suggestionText(f) {
    var c = CATMAP[f.cat];
    return ['Root Shelf suggestion', 'Name: ' + f.name, 'Repository: ' + f.repo, 'Shelf: ' + (c ? c.name : f.cat), 'Licence: ' + f.lic, 'Language: ' + (f.lang || '-'), 'What it does: ' + f.desc].join('\n');
  }
  sCopy.addEventListener('click', function () {
    var f = readForm(), msg = validate(f);
    if (msg) { sErr.textContent = msg; return; }
    sErr.textContent = '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(suggestionText(f)).then(function () { sCopy.textContent = 'Copied'; setTimeout(function () { sCopy.textContent = 'Copy suggestion'; }, 1800); },
        function () { sErr.textContent = 'Copying didn’t work here. You can select the fields and copy them yourself.'; });
    }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = readForm(), msg = validate(f);
    if (msg) { sErr.textContent = msg; return; }
    sErr.textContent = '';
    if (!db || refused || canWrite === false) return;
    var item = { k: newKey(), name: f.name, repo: f.repo, cat: f.cat, lic: f.lic, lang: f.lang, desc: f.desc, at: Date.now() };
    sSend.disabled = true;
    var p;
    if (canEdit) {
      p = db.doc('shelf/' + item.k).set(item).then(function () { sNote.textContent = item.name + ' is on the ' + CATMAP[item.cat].name + ' shelf now.'; });
    } else {
      if (!uid) { sSend.disabled = false; sErr.textContent = 'Suggestions can’t be saved from this view.'; return; }
      if (!mine.confirmed) { sSend.disabled = false; sErr.textContent = 'Still loading your earlier suggestions. Try again in a moment.'; return; }
      var items = mine.items.slice();
      if (items.length >= 20) { sSend.disabled = false; sErr.textContent = 'You have 20 suggestions already, which is the most one person can send.'; return; }
      items.push(item);
      p = db.doc('subs/' + uid).set({ items: items }).then(function () {
        mine.items = items;
        sNote.textContent = 'Sent. ' + item.name + ' goes on its shelf once the owner of this page approves it.';
        renderMine();
      });
    }
    p.then(function () { form.reset(); sSend.disabled = false; }, function (err) {
      sSend.disabled = false;
      if (err && err.code === 'invalid_argument') { refused = true; renderData(); sErr.textContent = 'This view can’t save suggestions. You can copy yours instead.'; }
      else if (err && err.code === 'quota_exceeded') sErr.textContent = 'The shelf’s storage is full, so this couldn’t be saved.';
      else sErr.textContent = 'That didn’t save. Please try again.';
    });
  });

  function li(text, badge) {
    var l = document.createElement('li');
    var s = document.createElement('span'); s.className = 'it-name'; s.textContent = text; l.appendChild(s);
    if (badge) { var b = document.createElement('span'); b.className = 'it-badge lbl'; b.textContent = badge; l.appendChild(b); }
    return l;
  }
  function statusOf(k) {
    var r = reviews[k];
    if (!r) return 'Waiting';
    return r.s === 'added' ? 'On the shelf' : r.s === 'removed' ? 'Taken down' : 'Not added';
  }
  function renderMine() {
    var ul = $('#mineList'); ul.textContent = '';
    var items = mine.items || [];
    $('#mineSec').hidden = canEdit || !items.length;
    items.slice().reverse().forEach(function (it) { ul.appendChild(li(clean(it.name, 40) + ' · ' + ((CATMAP[it.cat] || {}).name || ''), statusOf(it.k))); });
  }
  function renderQueue() {
    var ul = $('#queueList'); ul.textContent = '';
    $('#queueSec').hidden = !canEdit;
    var pend = queue.filter(function (q) { return !reviews[q.k]; });
    $('#queueEmpty').hidden = pend.length > 0;
    pend.forEach(function (q) {
      var l = document.createElement('li'); l.className = 'q';
      var h = document.createElement('div'); h.className = 'q-name'; h.textContent = q.name;
      var m = document.createElement('div'); m.className = 'q-meta mono'; m.textContent = [((CATMAP[q.cat] || {}).name || ''), q.lic, q.lang].filter(Boolean).join(' · ');
      var ds = document.createElement('div'); ds.className = 'q-desc'; ds.textContent = q.desc;
      var rp = document.createElement('div'); rp.className = 'q-repo';
      if (/^https:\/\//i.test(q.repo)) { var a = document.createElement('a'); a.href = q.repo; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = q.repo; rp.appendChild(a); }
      else rp.textContent = q.repo;
      var acts = document.createElement('div'); acts.className = 'q-acts';
      var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'box lbl solid'; ok.textContent = 'Approve';
      var no = document.createElement('button'); no.type = 'button'; no.className = 'box lbl'; no.textContent = 'Decline';
      ok.addEventListener('click', function () { review(q, true, ok, no); });
      no.addEventListener('click', function () { review(q, false, ok, no); });
      acts.appendChild(ok); acts.appendChild(no);
      [h, m, ds, rp, acts].forEach(function (x) { l.appendChild(x); });
      ul.appendChild(l);
    });
    var ul2 = $('#addedList'); ul2.textContent = '';
    $('#addedSec').hidden = !canEdit || !shelfDocs.length;
    shelfDocs.forEach(function (sd) {
      var l = li(sd.name + ' · ' + ((CATMAP[sd.cat] || {}).name || ''));
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'box lbl'; rm.textContent = 'Take down';
      rm.addEventListener('click', function () {
        rm.disabled = true;
        db.doc('shelf/' + sd.k).delete().then(function () { return db.doc('reviews/' + sd.k).set({ s: 'removed', at: Date.now() }); })
          .catch(function () { rm.disabled = false; });
      });
      l.appendChild(rm); ul2.appendChild(l);
    });
  }
  function review(q, yes, b1, b2) {
    b1.disabled = b2.disabled = true;
    var item = { k: q.k, name: q.name, repo: q.repo, cat: q.cat, lic: q.lic, lang: q.lang, desc: q.desc, at: q.at || Date.now() };
    var p = yes ? db.doc('shelf/' + q.k).set(item).then(function () { return db.doc('reviews/' + q.k).set({ s: 'added', at: Date.now() }); })
      : db.doc('reviews/' + q.k).set({ s: 'declined', at: Date.now() });
    p.catch(function () { b1.disabled = b2.disabled = false; });
  }
  function renderData() {
    var intro = $('#sIntro'), viewOnly = !db || refused || canWrite === false;
    sSend.hidden = viewOnly; sCopy.hidden = !viewOnly;
    if (!db) {
      intro.textContent = dataState === 'loading'
        ? 'Suggest an open-source security tool for one of the shelves. Connecting to the shelf…'
        : 'Suggest an open-source security tool for one of the shelves. Suggestions can’t be saved from this view, so copy yours and send it to the owner of this page.';
    } else if (viewOnly) {
      intro.textContent = 'This link lets you look at the shelf but not send to it. Copy your suggestion and send it to the owner of this page.';
    } else if (canEdit) {
      intro.textContent = 'You can edit this page, so a tool you add here goes straight onto its shelf. Visitors’ suggestions wait for your review on the right.';
      sSend.textContent = 'Add to shelf';
    } else {
      intro.textContent = 'Suggest an open-source security tool. It goes on its shelf once the owner of this page approves it.';
    }
    if (dataState === 'slow') sNote.textContent = 'The shelf’s saved data can’t be reached yet, so what you see may be out of date.';
    renderMine(); renderQueue();
  }

  function applyShelf(docs) {
    var list = [];
    docs.forEach(function (sd) {
      var x = sd.data && sd.data(); if (!x) return;
      var c = clean(x.cat, 20);
      if (!realCat(c)) return;
      var name = clean(x.name, 40); if (!name) return;
      list.push({ k: sd.id, name: name, cat: c, repo: /^https:\/\//i.test(String(x.repo || '')) ? clean(x.repo, 200) : '', lic: clean(x.lic, 40), lang: clean(x.lang, 24), desc: clean(x.desc, 200), at: +x.at || 0 });
    });
    list.sort(function (a, b) { return a.at - b.at || (a.k < b.k ? -1 : 1); });
    shelfDocs = list;
    var prev = {}; extras.forEach(function (t) { prev[t.id] = t; });
    extras = list.map(function (x) {
      var id = 'sub-' + x.k, t = prev[id] || { id: id, sub: true };
      if (t.n !== x.name || t.c !== x.cat || t.lic !== x.lic || t.lang !== x.lang) t._artKey = '';
      t.n = x.name; t.c = x.cat; t.repo = x.repo; t.lic = x.lic; t.lang = x.lang || ''; t.d = x.desc; t.t = '';
      return t;
    });
    var before = rows.map(function (r) { return r.tools.map(function (t) { return t.id; }).join(','); });
    assignRows();
    rows.forEach(function (r, i) { if (r.tools.map(function (t) { return t.id; }).join(',') !== before[i]) buildRow(r); });
    syncTabs();
    capKey = '';
    queueArt(activeRowIndex());
    renderQueue();
  }

  function initData() {
    if (!window.claude || typeof window.claude.use !== 'function') { dataState = 'none'; renderData(); return; }
    var timer = setTimeout(function () { if (dataState === 'loading') { dataState = 'slow'; renderData(); } }, 10000);
    Promise.all([
      window.claude.use('db').catch(function () { return null; }),
      window.claude.use('user').catch(function () { return null; })
    ]).then(function (res) {
      db = res[0]; user = res[1];
      if (!db) { clearTimeout(timer); dataState = 'none'; renderData(); return; }
      var info = user ? Promise.all([
        user.id().catch(function () { return null; }),
        user.canEdit().catch(function () { return false; }),
        user.can('data.write').catch(function () { return null; })
      ]) : Promise.resolve([null, false, null]);
      info.then(function (v) {
        uid = v[0]; canEdit = !!v[1]; canWrite = v[2];
        try { if (uid) db.doc('subs/' + uid); } catch (e) { uid = null; }
        db.collection('shelf').onSnapshot(function (snap) {
          if (!snap.metadata.fromCache) { clearTimeout(timer); if (dataState !== 'ready') { dataState = 'ready'; sNote.textContent = ''; } }
          applyShelf(snap.docs);
        }, function () { clearTimeout(timer); dataState = 'ready'; });
        if (canWrite !== false) {
          db.collection('reviews').onSnapshot(function (snap) {
            var m = {}; snap.docs.forEach(function (x) { var v2 = x.data(); if (v2) m[x.id] = { s: clean(v2.s, 12) }; });
            reviews = m; renderMine(); renderQueue();
          }, function () {});
        }
        if (uid && !canEdit && canWrite !== false) {
          db.doc('subs/' + uid).onSnapshot(function (s) {
            if (!s.metadata.fromCache) mine.confirmed = true;
            var v3 = s.exists ? s.data() : null;
            mine.items = v3 && Array.isArray(v3.items) ? v3.items.filter(function (x) { return x && typeof x.k === 'string'; }) : [];
            renderMine();
          }, function () { mine.confirmed = false; });
        }
        if (canEdit) {
          db.collection('subs').onSnapshot(function (snap) {
            var q = [];
            snap.docs.forEach(function (x) {
              var v4 = x.data(); if (!v4 || !Array.isArray(v4.items)) return;
              v4.items.forEach(function (it) {
                if (!it || typeof it.k !== 'string' || !/^[A-Za-z0-9_.~:@+-]{4,80}$/.test(it.k)) return;
                q.push({ k: it.k, name: clean(it.name, 40), repo: clean(it.repo, 200), cat: realCat(it.cat) ? it.cat : 'recon', lic: clean(it.lic, 40), lang: clean(it.lang, 24), desc: clean(it.desc, 200), at: +it.at || 0 });
              });
            });
            q.sort(function (a, b) { return a.at - b.at; });
            queue = q; renderQueue();
          }, function () {});
        }
        renderData();
      });
    });
  }

  /* ---------------- sharing my shelf ---------------- */
  // The link carries the list itself, after the #, so a shared shelf is never sent to a server.
  var shareOpen = false, sharePanel = $('#share'), shCard = $('#shForm'), shName = $('#shName'), shLink = $('#shLink');
  var shCopy = $('#shCopy'), shSend = $('#shSend'), shNote = $('#shNote');
  function shareUrl() {
    var ids = pins.filter(function (id) { return BYID[id]; });
    return location.origin + location.pathname + '#' + shelfHash(ids, clean(shName.value, 40));
  }
  function syncShare() { shLink.value = shareUrl(); shNote.textContent = ''; }
  function openShare() {
    if (overlay() || !SP.mine.n) return;
    shareOpen = true; hover = null;
    try { shName.value = localStorage.getItem(NAME_KEY) || ''; } catch (err) { shName.value = ''; }
    syncShare();
    sharePanel.hidden = false; main.inert = true;
    if (!reduce) {
      sharePanel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE });
      shCard.animate([{ transform: 'translateY(18px)' }, { transform: 'none' }], { duration: 420, easing: EASE });
    }
    shCopy.focus({ preventScroll: true });
  }
  function closeShare() {
    if (!shareOpen) return;
    shareOpen = false; sharePanel.hidden = true; main.inert = false;
    try { localStorage.setItem(NAME_KEY, clean(shName.value, 40)); } catch (err) {}
    (shareBtn.hidden || capActs.hidden ? stage : shareBtn).focus({ preventScroll: true });
  }
  function copied(ok) {
    shNote.textContent = ok ? 'Link copied. Anyone who opens it sees this shelf.' : 'Copy didn\u2019t work here. Select the link and copy it by hand.';
    if (ok) { shCopy.textContent = 'Copied'; setTimeout(function () { shCopy.textContent = 'Copy link'; }, 1800); }
  }
  shName.addEventListener('input', syncShare);
  shLink.addEventListener('focus', function () { shLink.select(); });
  shCopy.addEventListener('click', function () {
    var url = shareUrl();
    function byHand() { var ok = false; try { shLink.focus(); shLink.select(); ok = document.execCommand('copy'); } catch (err) { ok = false; } copied(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { copied(true); }, byHand);
    else byHand();
  });
  if (navigator.share) {
    shSend.hidden = false;
    shSend.addEventListener('click', function () {
      var nm = clean(shName.value, 40);
      navigator.share({ title: (nm || 'My shelf') + ' on Root Shelf', url: shareUrl() }).catch(function () {});
    });
  }
  $('#shClose').addEventListener('click', closeShare);
  $('#shForm').addEventListener('submit', function (e) { e.preventDefault(); shCopy.click(); });
  sharePanel.addEventListener('pointerdown', function (e) { if (e.target === sharePanel) closeShare(); });

  /* ---------------- tool of the day ---------------- */
  // A small card, shown once a day when a visitor comes in through the entrance. It says what
  // today's tool does and why it matters, and can be skipped at once. The footer's Tool of the
  // day button brings it back, and so does a link that ends in #today.
  var TOD_KEY = 'rootshelf.tod.v1', todOpen = false, todSeen = -1, todShown = null, todFrom = null;
  var todPanel = $('#tod'), todCard = $('#todCard'), todBtn = $('#todBtn');
  try { todSeen = parseInt(localStorage.getItem(TOD_KEY), 10); } catch (err) { todSeen = -1; }
  if (!(todSeen > 0)) todSeen = -1;
  function todDue() { return !!todPick && !!todPanel && todSeen !== today; }
  function openTod(from) {
    var t = todPick;
    if (!t || !todPanel || todOpen || overlay()) return false;
    var home = rows[t._ci] ? rows[t._ci].cat : null;
    $('#todKick').textContent = 'Tool of the day \u00b7 ' + dayLabel(today, true);
    $('#todTitle').textContent = t.n;
    $('#todShelf').textContent = home ? SEC[home.s].name + ' \u00b7 ' + home.name : '';
    $('#todDesc').textContent = t.d || '';
    $('#todWhy').textContent = WHY[t.id] || '';
    todOpen = true; todShown = t; todFrom = from || null; hover = null;
    // seen for today, in this page and in this browser
    todSeen = today;
    try { localStorage.setItem(TOD_KEY, String(today)); } catch (err) {}
    todPanel.hidden = false; todPanel.scrollTop = 0; main.inert = true;
    if (!reduce) {
      todPanel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE });
      todCard.animate([{ transform: 'translateY(18px)' }, { transform: 'none' }], { duration: 420, easing: EASE });
    }
    $('#todOpen').focus({ preventScroll: true });
    return true;
  }
  function closeTod(open) {
    if (!todOpen) return;
    var t = todShown, row = t && BYID[t.id] === t ? rows[t._ci] : null;
    todOpen = false; todShown = null; todPanel.hidden = true; main.inert = false;
    if (open && row) {
      // straight to the book on its own shelf, then its page
      showRow(row, t._i, false);
      activeShown = -1; capKey = '';
      stage.focus({ preventScroll: true });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        if (!overlay() && centerTool(rows[activeRowIndex()]) === t) openActive();
      }); });
    } else (todFrom && !todFrom.hidden ? todFrom : stage).focus({ preventScroll: true });
    todFrom = null;
  }
  if (todPanel) {
    $('#todOpen').addEventListener('click', function () { closeTod(true); });
    $('#todSkip').addEventListener('click', function () { closeTod(false); });
    todPanel.addEventListener('pointerdown', function (e) { if (e.target === todPanel) closeTod(false); });
  }
  if (todBtn) todBtn.addEventListener('click', function (e) { openTod(e && e.detail > 0 ? null : todBtn); });

  // Links can open on one of the special shelves: #new and #mine, and #shelf=... for a shelf
  // someone shared. #today opens the tool of the day card. The page's first script keeps the part after the # in HS_HASH and takes
  // a shared shelf out of the address, so the list in it is not passed on to anything else.
  function hashRow(h, live) {
    var sh = parseShelf(h);
    if (sh) {
      if (live) { try { history.replaceState(null, '', location.pathname + location.search); } catch (err) {} }
      setShared(sh, true);
      if (live) { fillSpecial(); refreshRow(SP.shared); }
      return SP.shared.tools.length ? SP.shared : null;
    }
    return h === 'new' ? SP.new : h === 'mine' ? SP.mine : null;
  }
  addEventListener('hashchange', function () {
    var h = location.hash.slice(1), row = hashRow(h, true);
    if (detailOpen || submitOpen || shareOpen || todOpen) return;
    if (h === 'today' && todPick) { if (gateOpen) closeGate(null, true); else openTod(null); return; }
    if (!row) return;
    showRow(row, 0, gateOpen ? false : true);
    if (gateOpen) closeGate(null, false);
  });

  /* ---------------- sections ---------------- */
  var secBtns = Array.prototype.slice.call(document.querySelectorAll('[data-secbtn]'));
  function applySection(id) {
    var x = SEC[id];
    curSec = id; LO = x.lo; HI = x.hi;
    root.style.setProperty('--accent', x.accent || '#D2311F');
    root.style.setProperty('--acc-rgb', hexRgb(x.accent || '#D2311F'));
    root.setAttribute('data-sec', id);
    syncTabs();
    secBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-secbtn') === id ? 'true' : 'false'); });
    logoSec.textContent = x.name;
    stage.setAttribute('aria-label', x.name + ', shelves');
    updateCounts();
  }
  function setSection(id, animate) {
    if (!SEC[id] || id === curSec) return;
    SEC[curSec].last = clamp(Math.round(RT), LO, HI);
    applySection(id);
    RT = rs = SEC[id].last;
    activeShown = -1; capKey = ''; indAt = { x: 0, w: 0 }; hover = null;
    if (playing) playStart = performance.now();
    if (animate && !reduce) {
      stage.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 750, easing: EASE });
      capEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 750, easing: EASE });
    }
  }
  // After choosing a section the keys work the shelves at once: Enter opens the book in front.
  secBtns.forEach(function (b) { b.addEventListener('click', function () { setSection(b.getAttribute('data-secbtn'), true); userActed(); stage.focus({ preventScroll: true }); }); });

  /* ---------------- search: every tool in both sections ---------------- */
  var qIn = $('#q'), qList = $('#qList'), qHits = [], qAct = -1;
  function norm(x) { return String(x == null ? '' : x).toLowerCase(); }
  function searchTools(q) {
    var terms = norm(q).split(/\s+/).filter(Boolean), out = [];
    if (!terms.length) return out;
    rows.forEach(function (row) {
      if (row.kind) return;
      var cat = norm(row.cat.name + ' ' + row.cat.tab + ' ' + SEC[row.cat.s].name + ' ' + (row.cat.code || ''));
      row.tools.forEach(function (t) {
        var name = norm(t.n), rest = norm([t.d, t.t, t.lang, t.lic].join(' ')), score = 0;
        for (var i = 0; i < terms.length; i++) {
          var w = terms[i], sc = name === w ? 100 : name.indexOf(w) === 0 ? 60 : name.indexOf(w) >= 0 ? 40 : cat.indexOf(w) >= 0 ? 15 : rest.indexOf(w) >= 0 ? 8 : 0;
          if (!sc) return;
          score += sc;
        }
        out.push({ t: t, row: row, score: score });
      });
    });
    out.sort(function (a, b) { return b.score - a.score || a.t.n.localeCompare(b.t.n); });
    return out.slice(0, 12);
  }
  function closeSearch() {
    qList.hidden = true; qIn.setAttribute('aria-expanded', 'false'); qIn.removeAttribute('aria-activedescendant'); qAct = -1;
  }
  function markActive() {
    Array.prototype.forEach.call(qList.querySelectorAll('.s-opt'), function (o, i) {
      o.setAttribute('aria-selected', i === qAct ? 'true' : 'false');
      if (i === qAct) { qIn.setAttribute('aria-activedescendant', o.id); if (o.scrollIntoView) o.scrollIntoView({ block: 'nearest' }); }
    });
  }
  function markText(el, text, terms) {
    var low = text.toLowerCase(), hit = [];
    terms.forEach(function (w) { var at = w ? low.indexOf(w) : -1; while (at >= 0) { for (var k = at; k < at + w.length; k++) hit[k] = 1; at = low.indexOf(w, at + w.length); } });
    for (var i = 0; i < text.length;) {
      var j = i; while (j < text.length && !!hit[j] === !!hit[i]) j++;
      var part = text.slice(i, j);
      if (hit[i]) { var m = document.createElement('mark'); m.textContent = part; el.appendChild(m); }
      else el.appendChild(document.createTextNode(part));
      i = j;
    }
  }
  function presRow(cls) { var r = document.createElement('li'); r.className = cls; r.setAttribute('role', 'presentation'); return r; }
  function renderSearch() {
    var q = qIn.value.trim(), wasHidden = qList.hidden;
    qList.textContent = '';
    if (!q) { qHits = []; closeSearch(); return; }
    qHits = searchTools(q); qAct = qHits.length ? 0 : -1;
    var terms = norm(q).split(/\s+/).filter(Boolean);
    if (!qHits.length) {
      var none = presRow('s-none');
      none.textContent = 'No tool matches \u201c' + q.slice(0, 40) + '\u201d.';
      qList.appendChild(none);
    } else {
      var cap = presRow('s-cap mono'), c1 = document.createElement('span'), c2 = document.createElement('span');
      c1.textContent = qHits.length === 1 ? '1 match' : qHits.length + ' matches';
      c2.textContent = 'Both sections';
      cap.appendChild(c1); cap.appendChild(c2); qList.appendChild(cap);
    }
    qHits.forEach(function (h, i) {
      var acc = SEC[h.row.cat.s].accent || '#D2311F';
      var o = document.createElement('li'); o.className = 's-opt'; o.id = 'qo' + i; o.setAttribute('role', 'option');
      o.style.setProperty('--sa', acc); o.style.setProperty('--sa-rgb', hexRgb(acc));
      var code = document.createElement('span'); code.className = 'code'; code.setAttribute('aria-hidden', 'true'); code.textContent = h.row.cat.code || '';
      var nm = document.createElement('b'); markText(nm, h.t.n, terms);
      var sm = document.createElement('span'); sm.className = 'sm'; sm.textContent = SEC[h.row.cat.s].name + ' \u00b7 ' + h.row.cat.name;
      var ds = document.createElement('span'); ds.className = 'ds'; ds.textContent = h.t.d || '';
      var ret = document.createElement('span'); ret.className = 'ret'; ret.setAttribute('aria-hidden', 'true'); ret.textContent = '\u21b5';
      [code, nm, sm, ds, ret].forEach(function (x) { o.appendChild(x); });
      o.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      o.addEventListener('click', function () { pickHit(i); });
      o.addEventListener('pointermove', function () { if (qAct !== i) { qAct = i; markActive(); } });
      qList.appendChild(o);
      if (wasHidden && !reduce) o.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 22, easing: EASE, fill: 'backwards' });
    });
    if (qHits.length && !mobile) {
      var keys = presRow('s-keys mono');
      [['\u2191\u2193', 'move'], ['\u21b5', 'open'], ['Esc', 'close']].forEach(function (k) {
        var sp = document.createElement('span'), b = document.createElement('b');
        b.textContent = k[0]; sp.appendChild(b); sp.appendChild(document.createTextNode(' ' + k[1])); keys.appendChild(sp);
      });
      keys.setAttribute('aria-hidden', 'true');
      qList.appendChild(keys);
    }
    qList.hidden = false; qIn.setAttribute('aria-expanded', 'true');
    markActive();
  }
  function showTool(row, t) { showRow(row, row.tools.indexOf(t)); }
  function pickHit(i) {
    var h = qHits[i]; if (!h) return;
    closeSearch();
    stage.focus({ preventScroll: true });
    showTool(h.row, h.t);
  }
  qIn.addEventListener('input', renderSearch);
  qIn.addEventListener('focus', function () { if (qIn.value.trim()) renderSearch(); });
  qIn.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== qIn) closeSearch(); }, 120); });
  qIn.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      if (qHits.length) { qAct = mod(qAct + (k === 'ArrowDown' ? 1 : -1), qHits.length); markActive(); }
    } else if (k === 'Enter') {
      if (qAct >= 0) pickHit(qAct);
    } else if (k === 'Escape') {
      if (!qList.hidden) closeSearch(); else { qIn.value = ''; stage.focus({ preventScroll: true }); }
    } else return;
    e.preventDefault(); e.stopPropagation();
  });

  /* ---------------- entrance: one long sentence read sideways ---------------- */
  var gate = $('#gate'), gTrack = $('#gTrack'), gScroll = $('#gScroll'), gPin = $('#gPin'), gBar = $('#gBar');
  var gateOpen = !!gate, gateBusy = false, ticker = null, gateTools = [], gateImgs = {};
  var gTitle = $('#gTitle'), gName = gTitle && gTitle.querySelector('.g-t-name'), gO = $('#gO'), gatePeek = false;
  var GATE_PICKS = {
    trad: ['metasploit', 'wireshark', 'hashcat', 'ghidra', 'sqlmap', 'zeek', 'amass'],
    ai: ['garak', 'promptfoo', 'strix', 'nemo-guardrails', 'art-toolbox', 'modelscan', 'inspect']
  };
  function fillGateBooks() {
    var byId = {}; BASE.forEach(function (t) { byId[t.id] = t; });
    Array.prototype.forEach.call(document.querySelectorAll('.g-books'), function (slot) {
      var ids = (GATE_PICKS[slot.getAttribute('data-sec')] || []).filter(function (id) { return byId[id]; });
      ids.forEach(function (id, k) {
        var t = byId[id];
        var sp = document.createElement('span'); sp.className = 'g-sp' + (k === ids.length - 1 ? ' lean' : '');
        sp.style.backgroundColor = window.HSArt.variant(t).bg;
        var im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; im.draggable = false;
        if (t._spine) im.src = t._spine;
        sp.appendChild(im); slot.appendChild(sp);
        (gateImgs[t.id] = gateImgs[t.id] || []).push(im);
        if (gateTools.indexOf(t) < 0) gateTools.push(t);
      });
    });
  }
  function gateDistance() { return Math.max(0, gTrack.scrollWidth - gPin.clientWidth); }
  // the sideways sentence takes its own length of scrolling; a wider screen's push-in takes a little more after it
  function sizeGate() {
    if (!ticker) return;
    zoom.dist = gateDistance();
    gScroll.style.height = (gPin.clientHeight + zoom.dist + (zoom.mode === 'dom' ? zoom.push : 0)) + 'px';
  }
  var tickerTried = false, libsAsked = false, libsLate = false, libsT = 0;
  function initTicker() {
    if (tickerTried) return;
    // The scroll library comes in beside the page (see the page's head). If it is still on its way,
    // the sentence is set up the moment it lands; if it never comes, the entrance is the still page.
    if (!reduce && !safeMode && !libsLate && !(window.gsap && window.ScrollTrigger) && typeof window.HSLibs === 'function' && !(window.HSLibsOn && window.HSLibsDone >= 2)) {
      if (!libsAsked) {
        libsAsked = true;
        window.HSLibsCb = function () { if (window.HSLibsDone >= 2 && !tickerTried) { clearTimeout(libsT); syncGateMode(); } };
        libsT = setTimeout(function () { if (!tickerTried) { libsLate = true; syncGateMode(); } }, 8000);
        window.HSLibs();
      }
      return;
    }
    tickerTried = true;
    clearTimeout(libsT);
    var g = window.gsap, ST = window.ScrollTrigger;
    if (!g || !ST || reduce || safeMode) { gate.classList.add('g-static'); return; }
    try {
      g.registerPlugin(ST);
      ticker = true;
      ST.addEventListener('refreshInit', sizeGate);
      sizeGate();
      var tween = g.to(gTrack, {
        x: function () { return -gateDistance(); },
        ease: 'none',
        scrollTrigger: {
          trigger: gScroll, scroller: gate, start: 'top top', end: function () { return '+=' + Math.max(1, gateDistance()); }, scrub: 0.8, invalidateOnRefresh: true,
          onUpdate: function (self) { if (!zoom.on) gBar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')'; }
        }
      });
      ticker = tween;
      // each icon draws itself in as it reaches the middle of the screen
      Array.prototype.forEach.call(gTrack.querySelectorAll('.ico'), function (svg) {
        var parts = [];
        Array.prototype.forEach.call(svg.querySelectorAll('path,circle,rect'), function (el) {
          var L = 0;
          try { L = el.getTotalLength(); } catch (err) { L = 0; }
          if (L > 0) { L = Math.ceil(L) + 1; el.style.strokeDasharray = L + ' ' + L; el.style.strokeDashoffset = L; parts.push(el); }
        });
        if (!parts.length) return;
        g.to(parts, {
          strokeDashoffset: 0, ease: 'none', stagger: 0.15,
          scrollTrigger: { trigger: svg, scroller: gate, containerAnimation: tween, start: 'left 92%', end: 'left 52%', scrub: true }
        });
      });
      // words come up from dim to full as they pass
      Array.prototype.forEach.call(gTrack.querySelectorAll('.w, .g-books'), function (w) {
        g.fromTo(w, { opacity: 0.16 }, {
          opacity: 1, ease: 'none',
          scrollTrigger: { trigger: w, scroller: gate, containerAnimation: tween, start: 'left 96%', end: 'left 62%', scrub: true }
        });
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
    } catch (err) {
      ticker = null;
      gTrack.style.transform = '';
      gate.classList.add('g-static');
    }
  }
  /* The way in. Scrolling pushes in close, like a macro lens, while the page breaks up in blocks and the
     shelves show through. A phone opens on the whole title and pushes in on the "o" of Root. A wider screen
     reads the sentence sideways first and then pushes in on the Enter button, and every button that enters
     plays the same move by itself. A phone's push-in is drawn on one canvas the size of the screen, so
     however close it gets it holds one screen of pixels: scaling the page itself that far is what a phone
     can run out of memory on. Anyone who asked for less motion keeps the still page. */
  var gCam = $('#gCam'), gVeil = $('#gVeil'), gLine = gTitle && gTitle.querySelector('.g-t-line'), gEnterBtn = $('#gEnter');
  var zoom = { on: false, mode: '', p: 0, raf: 0, play: 0, fx: 0, fy: 0, w: 0, h: 0, cell: 40, cols: 0, rows: 0, order: null, gone: null, n: -1,
    live: false, dist: 0, push: 0, to: 14, onEnter: false, ex: 0,
    ctx: null, k: 0, glyphs: [], ls: '', base: 0, font: '', ink: '#EEE8DF', paper: '#121110', mark: null, markBox: null, dots: null, lx: 0, ly: 0, bt: 0, blinkOff: false };
  var ZOOM_TO = 34, ZOOM_PC = 14, ZOOM_LEN = 1.7;
  var coarse = false;
  try { coarse = matchMedia('(pointer: coarse)').matches; } catch (err) { coarse = false; }

  // A browser that runs out of memory on the way in reloads the page. A mark is left when the way in starts
  // to move and taken away once the shelves have stood for a few seconds. Finding it on load means the last
  // try never got there, so this once the entrance stays still and the way in is one press.
  var BOOT_KEY = 'rootshelf.boot.v1', bootOn = false, bootT = 0, safeMode = false;
  try {
    var bootAt = +localStorage.getItem(BOOT_KEY);
    safeMode = bootAt > 0 && Date.now() - bootAt < 30 * 60 * 1000;
    localStorage.removeItem(BOOT_KEY);
  } catch (err) { safeMode = false; }
  function bootMark(on) {
    if (on === bootOn) return;
    bootOn = on;
    try { if (on) localStorage.setItem(BOOT_KEY, String(Date.now())); else localStorage.removeItem(BOOT_KEY); } catch (err) {}
  }
  addEventListener('pagehide', function () { bootMark(false); });

  function veilCtx() {
    if (zoom.ctx === null) {
      try { zoom.ctx = (gVeil && gVeil.getContext && gVeil.getContext('2d')) || false; } catch (err) { zoom.ctx = false; }
    }
    return zoom.ctx || null;
  }
  // which push-in this screen gets: 'canvas' on a phone, 'dom' on a wider screen, '' for the still page
  function zoomMode() {
    if (!gate || reduce || safeMode) return '';
    if (mobile) return gTitle && gName && gO && veilCtx() ? 'canvas' : '';
    if (!gCam || !gEnterBtn || !ticker || ticker === true) return '';
    try { return window.CSS && CSS.supports && (CSS.supports('clip-path', 'path("M0 0h1v1h-1z")') || CSS.supports('-webkit-clip-path', 'path("M0 0h1v1h-1z")')) ? 'dom' : ''; }
    catch (err) { return ''; }
  }
  function zoomClip(v) { gPin.style.webkitClipPath = v; gPin.style.clipPath = v; }
  function trackX() { try { return +window.gsap.getProperty(gTrack, 'x') || 0; } catch (err) { return 0; } }
  function zoomMeasure() {
    var Wp = gate.clientWidth, H = gate.clientHeight;
    if (!Wp || !H) return;
    zoom.w = Wp; zoom.h = H;
    var cell = Math.max(30, Math.round(Wp / (zoom.mode === 'dom' ? 14 : 9))), cols = Math.ceil(Wp / cell), rws = Math.ceil(H / cell);
    if (cols !== zoom.cols || rws !== zoom.rows || cell !== zoom.cell || !zoom.order) {
      zoom.cell = cell; zoom.cols = cols; zoom.rows = rws;
      var seed = 9137, rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      var list = [], far = Math.sqrt(cols * cols + rws * rws) / 2;
      for (var y = 0; y < rws; y++) for (var x = 0; x < cols; x++) {
        var dx = x + 0.5 - cols / 2, dy = y + 0.5 - rws / 2;
        list.push([y * cols + x, rnd() * 0.64 + Math.sqrt(dx * dx + dy * dy) / far * 0.36]);
      }
      list.sort(function (a, b) { return a[1] - b[1]; });
      zoom.order = list.map(function (c) { return c[0]; });
      zoom.gone = new Uint8Array(cols * rws);
    }
    zoom.n = -1;
    if (zoom.mode === 'dom') { zoom.push = Math.round(H * 0.9); zoom.to = coarse ? 3 : ZOOM_PC; return; }
    veilMeasure(Wp, H);
  }
  // where the title's parts stand on the page, read once from the page itself, so the canvas draws
  // them exactly where the browser laid them out
  function veilMeasure(Wp, H) {
    gate.style.setProperty('--gh', H + 'px');
    gate.style.setProperty('--zh', Math.round(H * (1 + ZOOM_LEN)) + 'px');
    var keep = gLine ? gLine.style.transform : '';
    if (gLine) gLine.style.transform = 'none';
    // the name always fits the screen: sized from its own measured width
    gName.style.fontSize = '100px';
    var nw = gName.getBoundingClientRect().width || 1, room = gTitle.clientWidth - parseFloat(getComputedStyle(gTitle).paddingLeft) * 2;
    gName.style.fontSize = Math.max(28, Math.min(H * 0.2, Math.floor(100 * room / nw * 10) / 10)) + 'px';
    var pr = gPin.getBoundingClientRect(), r = gO.getBoundingClientRect(), cs = getComputedStyle(gName);
    zoom.fx = r.left - pr.left + r.width / 2; zoom.fy = r.top - pr.top + r.height * 0.6;
    zoom.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    zoom.ink = cs.color || '#EEE8DF';
    zoom.ls = cs.letterSpacing || '';
    zoom.paper = (getComputedStyle(gate).getPropertyValue('--paper') || '').trim() || '#121110';
    // the baseline: the foot of an empty inline box sits on it
    var probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0;margin:0;padding:0;border:0;vertical-align:baseline';
    gName.appendChild(probe);
    zoom.base = probe.getBoundingClientRect().bottom - pr.top;
    gName.removeChild(probe);
    // each letter where the page put it, so its spacing is the page's own
    var glyphs = [];
    try {
      var rg = document.createRange(), tw = document.createTreeWalker(gName, 4, null), node;
      while ((node = tw.nextNode())) {
        for (var ci = 0; ci < node.data.length; ci++) {
          var chr = node.data.charAt(ci);
          if (!chr.trim()) continue;
          rg.setStart(node, ci); rg.setEnd(node, ci + 1);
          glyphs.push([chr, rg.getBoundingClientRect().left - pr.left]);
        }
      }
    } catch (err) { glyphs = []; }
    if (!glyphs.length) glyphs = [[gName.textContent, gName.getBoundingClientRect().left - pr.left]];
    zoom.glyphs = glyphs;
    var ms = gTitle.querySelector('.g-t-mark svg');
    zoom.markBox = null;
    if (ms) {
      var mr = ms.getBoundingClientRect();
      if (mr.width) zoom.markBox = [mr.left - pr.left, mr.top - pr.top, mr.width / 84];
      if (!zoom.mark && window.Path2D) {
        try { zoom.mark = [new Path2D(ms.querySelector('.hh-gt').getAttribute('d')), new Path2D(ms.querySelector('.hh-cur').getAttribute('d'))]; }
        catch (err) { zoom.mark = null; }
      }
    }
    if (gLine) { var lr = gLine.getBoundingClientRect(); zoom.lx = lr.left - pr.left; zoom.ly = lr.top - pr.top; gLine.style.transform = keep; }
    // one canvas, never more than about two and a half million pixels, whatever the screen
    var k = clamp(Math.min(window.devicePixelRatio || 1, Math.sqrt(2400000 / (Wp * H))), 0.75, 3);
    var cw = Math.round(Wp * k), chh = Math.round(H * k);
    if (gVeil.width !== cw || gVeil.height !== chh) { gVeil.width = cw; gVeil.height = chh; }
    if (k !== zoom.k || !zoom.dots) {
      zoom.k = k;
      try {
        var ts = Math.max(8, Math.round(24 * k)), tile = document.createElement('canvas');
        tile.width = tile.height = ts;
        var tc = tile.getContext('2d');
        tc.fillStyle = 'rgba(238,232,223,.075)'; tc.beginPath(); tc.arc(ts / 2, ts / 2, 1.15 * k, 0, Math.PI * 2); tc.fill();
        zoom.dots = zoom.ctx.createPattern(tile, 'repeat');
      } catch (err) { zoom.dots = null; }
    }
  }
  // marks the first n blocks of the order as gone; says whether anything changed
  function zoomCells(n) {
    if (n === zoom.n) return false;
    zoom.n = n;
    for (var i = 0, total = zoom.order.length; i < total; i++) zoom.gone[zoom.order[i]] = i < n ? 1 : 0;
    return true;
  }
  // a wider screen: the blocks still there are the pinned page's clip
  function zoomBlocks(n) {
    if (!zoomCells(n)) return;
    var total = zoom.order.length, cols = zoom.cols, c = zoom.cell, x, y;
    if (n <= 0) { zoomClip(''); return; }
    if (n >= total) { zoomClip('path("M0 0Z")'); return; }
    var d = '';
    for (y = 0; y < zoom.rows; y++) {
      for (x = 0; x < cols; x++) {
        if (zoom.gone[y * cols + x]) continue;
        var x0 = x;
        while (x + 1 < cols && !zoom.gone[y * cols + x + 1]) x++;
        // a hair of overlap, so no seam shows between blocks that are still there
        d += 'M' + (x0 * c - 0.5) + ' ' + (y * c - 0.5) + 'h' + ((x - x0 + 1) * c + 1) + 'v' + (c + 1) + 'h' + (-((x - x0 + 1) * c + 1)) + 'z';
      }
    }
    zoomClip('path("' + d + '")');
  }
  // a phone: the whole entrance page drawn on the canvas, pushed in by sc around the "o", then the
  // gone blocks cut out of it so the shelves show through
  function veilDraw(sc, tx, ty) {
    var c = zoom.ctx, k = zoom.k, cw = gVeil.width, chh = gVeil.height, cols = zoom.cols, i, x, y;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (zoom.n >= zoom.order.length) { c.clearRect(0, 0, cw, chh); return; }
    c.fillStyle = zoom.paper; c.fillRect(0, 0, cw, chh);
    if (zoom.dots) { c.fillStyle = zoom.dots; c.fillRect(0, 0, cw, chh); }
    c.setTransform(k * sc, 0, 0, k * sc, k * (zoom.fx + tx - zoom.fx * sc), k * (zoom.fy + ty - zoom.fy * sc));
    if (zoom.mark && zoom.markBox) {
      var mb = zoom.markBox;
      c.save();
      c.translate(mb[0], mb[1]); c.scale(mb[2], mb[2]); c.translate(-8, 0);
      c.fillStyle = '#E0402F';
      c.fill(zoom.mark[0]);
      if (!zoom.blinkOff) c.fill(zoom.mark[1]);
      c.restore();
    }
    c.fillStyle = zoom.ink; c.font = zoom.font; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (zoom.glyphs.length === 1 && zoom.ls && 'letterSpacing' in c) c.letterSpacing = zoom.ls;
    for (i = 0; i < zoom.glyphs.length; i++) c.fillText(zoom.glyphs[i][0], zoom.glyphs[i][1], zoom.base);
    if (zoom.n <= 0) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    var cell = zoom.cell * k;
    for (y = 0; y < zoom.rows; y++) {
      for (x = 0; x < cols; x++) {
        if (!zoom.gone[y * cols + x]) continue;
        var x0 = x;
        while (x + 1 < cols && zoom.gone[y * cols + x + 1]) x++;
        var left = Math.floor(x0 * cell), top = Math.floor(y * cell);
        c.clearRect(left, top, Math.ceil((x + 1) * cell) - left, Math.ceil((y + 1) * cell) - top);
      }
    }
  }
  // the title's cursor blinks while the entrance rests
  function veilBlink() {
    clearTimeout(zoom.bt); zoom.bt = 0;
    if (zoom.mode !== 'canvas' || !gateOpen || gate.hidden) { zoom.blinkOff = false; return; }
    zoom.bt = setTimeout(function () {
      if (zoom.order && zoom.p < 0.004 && !zoom.play && !gateBusy && !document.hidden) { zoom.blinkOff = !zoom.blinkOff; veilDraw(1, 0, 0); }
      else zoom.blinkOff = false;
      veilBlink();
    }, 530);
  }
  function zoomPeek(on) {
    if (on === gatePeek) return;
    gatePeek = on;
    gate.classList.toggle('g-peek', on);
    main.style.visibility = on ? '' : 'hidden';
    if (on) { capKey = ''; queueArt(activeRowIndex()); }
  }
  // a wider screen pushes in on the Enter button when it is on screen, and on the middle of the screen when not
  function camFocus() {
    var pr = gPin.getBoundingClientRect(), r = gEnterBtn.getBoundingClientRect();
    var cx = r.left - pr.left + r.width / 2, cy = r.top - pr.top + r.height / 2;
    zoom.onEnter = r.width > 0 && cx > 0 && cx < zoom.w && cy > 0 && cy < zoom.h;
    zoom.fx = zoom.w / 2; zoom.fy = zoom.onEnter ? cy : zoom.h / 2;
    zoom.ex = cx - trackX();
  }
  function zoomApply(p) {
    if (!zoom.order) return;
    var dom = zoom.mode === 'dom';
    var pz = clamp(p / 0.84, 0, 1), q = Math.pow(pz, 1.3), m = clamp(pz * 1.5, 0, 1);
    m = m * m * (3 - 2 * m);
    var sc = Math.exp(Math.log(dom ? zoom.to : ZOOM_TO) * q);
    var zf = 1 - clamp((p - 0.02) / 0.16, 0, 1);
    gate.style.setProperty('--zf', zf.toFixed(3));
    gate.classList.toggle('g-far', zf <= 0);
    var pd = clamp((p - 0.42) / 0.54, 0, 1), n = Math.round(pd * pd * (3 - 2 * pd) * zoom.order.length);
    zoomPeek(pd > 0);
    if (dom) {
      if (p <= 0) {
        if (zoom.live) { zoom.live = false; gCam.style.transform = ''; gate.classList.remove('g-push'); }
        zoomBlocks(0);
        return;
      }
      if (!zoom.live) { camFocus(); zoom.live = true; gate.classList.add('g-push'); }
      var fx = zoom.onEnter ? zoom.ex + trackX() : zoom.fx, fy = zoom.fy;
      gCam.style.transform = 'translate(' + (fx + (zoom.w / 2 - fx) * m - fx * sc).toFixed(2) + 'px,' + (fy + (zoom.h / 2 - fy) * m - fy * sc).toFixed(2) + 'px) scale(' + sc.toFixed(4) + ')';
      zoomBlocks(n);
      return;
    }
    var tx = (zoom.w / 2 - zoom.fx) * m, ty = (zoom.h / 2 - zoom.fy) * m, lo = 1 - clamp(pz / 0.22, 0, 1);
    if (gLine) {
      // the line under the title rides along for a moment while it fades; it never grows past 1.7 times
      gTitle.style.setProperty('--zo', lo.toFixed(3));
      gLine.style.visibility = lo <= 0 ? 'hidden' : '';
      gLine.style.transform = p > 0 && lo > 0
        ? 'translate(' + (zoom.fx + tx + (zoom.lx - zoom.fx) * sc - zoom.lx).toFixed(2) + 'px,' + (zoom.fy + ty + (zoom.ly - zoom.fy) * sc - zoom.ly).toFixed(2) + 'px) scale(' + sc.toFixed(4) + ')'
        : '';
    }
    gBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    zoomCells(n);
    veilDraw(sc, tx, ty);
  }
  function zoomTarget() {
    var top = gate.scrollTop;
    if (zoom.mode === 'dom') return zoom.push > 0 ? clamp((top - zoom.dist) / (zoom.push * 0.95), 0, 1) : 0;
    var max = gate.scrollHeight - gate.clientHeight;
    return max > 0 ? clamp(top / (max * 0.95), 0, 1) : 0;
  }
  function zoomStep() {
    zoom.raf = 0;
    if (!zoom.mode || !gateOpen || gateBusy || !zoom.order) return;
    var t = zoomTarget();
    if (t <= 0 && zoom.p <= 0) return;
    if (t > 0.01) bootMark(true);
    zoom.p += (t - zoom.p) * 0.2;
    if (Math.abs(t - zoom.p) < 0.0008) zoom.p = t;
    zoomApply(zoom.p);
    if (gatePeek || zoom.p !== t) moveAt = performance.now();
    if (zoom.p >= 0.995) { var card = todDue(); main.style.visibility = ''; capKey = ''; gateGone(card); return; }
    if (zoom.p !== t) zoomKick();
  }
  function zoomKick() { if (!zoom.raf) zoom.raf = requestAnimationFrame(zoomStep); }
  // the same push-in played by itself, from wherever the scroll left it: for the buttons that enter
  function zoomPlay(card) {
    gateBusy = true;
    bootMark(true);
    if (zoom.raf) { cancelAnimationFrame(zoom.raf); zoom.raf = 0; }
    var p0 = zoom.p, t0 = performance.now(), ms = Math.max(520, 1250 * (1 - p0));
    var step = function () {
      var t = clamp((performance.now() - t0) / ms, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      zoom.p = p0 + (1 - p0) * e;
      zoomApply(zoom.p);
      moveAt = performance.now();
      if (t < 1) { zoom.play = requestAnimationFrame(step); return; }
      zoom.play = 0; main.style.visibility = ''; capKey = ''; gateGone(card);
    };
    zoom.play = requestAnimationFrame(step);
  }
  // back to the untouched entrance: used when it goes away, comes back or changes mode
  function zoomRest() {
    if (zoom.raf) { cancelAnimationFrame(zoom.raf); zoom.raf = 0; }
    if (zoom.play) { cancelAnimationFrame(zoom.play); zoom.play = 0; }
    zoom.p = 0; zoom.n = -1; zoom.live = false; zoom.blinkOff = false; gatePeek = false;
    if (!gate) return;
    zoomClip('');
    if (gCam) gCam.style.transform = '';
    if (gTitle) gTitle.style.removeProperty('--zo');
    if (gLine) { gLine.style.transform = ''; gLine.style.visibility = ''; }
    gate.style.removeProperty('--zf'); gate.classList.remove('g-peek', 'g-far', 'g-push');
    gBar.style.transform = '';
  }
  function syncGateMode() {
    if (!gate || zoom.play) return;
    // a phone draws its entrance on one canvas and never shows the sideways sentence, so it is spared
    // the scroll set-up behind it until the screen is wide enough to need it
    if (!(mobile && !reduce && !safeMode && gTitle && gName && gO && veilCtx())) initTicker();
    var mode = zoomMode();
    if (mode !== zoom.mode) {
      zoomRest();
      zoom.mode = mode; zoom.on = mode === 'canvas';
      gate.classList.toggle('g-zoom', zoom.on);
      gate.classList.toggle('g-dolly', mode === 'dom');
      if (rows.length) queueArt(activeRowIndex());
      if (gateOpen && !gateBusy) { gate.scrollTop = 0; main.style.visibility = 'hidden'; }
      if (mode && !gate.hidden) zoomMeasure();
      if (!zoom.on && ticker && ticker !== true && window.ScrollTrigger) { sizeGate(); window.ScrollTrigger.refresh(); }
    } else if (mode && !gate.hidden) {
      // a push-in under way is measured afresh, from the page as it now stands
      if (mode === 'dom' && zoom.live) { zoom.live = false; gCam.style.transform = ''; }
      zoomMeasure();
      if (mode === 'dom') sizeGate();
    }
    if (zoom.mode && zoom.order && gateOpen && !gate.hidden) { zoomApply(zoom.p); if (!gateBusy) zoomKick(); }
    veilBlink();
  }
  function gateGone(card) {
    gate.hidden = true; gateOpen = false; gateBusy = false;
    zoomRest();
    main.inert = false;
    stage.focus({ preventScroll: true });
    queueArt(activeRowIndex());
    // a few quiet seconds on the shelves, and the way in counts as made
    clearTimeout(bootT); bootT = setTimeout(function () { bootMark(false); }, 12000);
    if (card) setTimeout(function () { openTod(null); }, reduce ? 0 : 420);
  }
  // tod: true shows the tool of the day card once the entrance is gone, false never does, and
  // left out it shows when this browser has not seen today's card yet
  function closeGate(sec, tod) {
    if (!gateOpen || gateBusy) return;
    var card = tod === true || (tod !== false && todDue());
    if (sec) setSection(sec, false);
    if (zoom.mode && zoom.order && !gate.hidden) { zoomPlay(card); return; }
    gateBusy = true;
    main.style.visibility = '';
    capKey = '';
    var a = gate.animate([{ clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: 'inset(0px 0px 100% 0px)' }], { duration: dur(950), easing: EASE_SHEET, fill: 'forwards' });
    if (!reduce) stage.animate([{ opacity: 0, transform: 'translateY(70px)' }, { opacity: 1, transform: 'none' }], { duration: 1100, delay: 220, easing: EASE, fill: 'backwards' });
    a.onfinish = function () { a.cancel(); gateGone(card); };
  }
  function openGate() {
    if (gateOpen || gateBusy || overlay()) return;
    gateOpen = true; gateBusy = true; hover = null; playing && playBtn.click();
    gate.hidden = false; gate.scrollTop = 0; main.inert = true;
    zoomRest(); syncGateMode();
    if (ticker && window.ScrollTrigger) window.ScrollTrigger.refresh();
    var a = gate.animate([{ clipPath: 'inset(0px 0px 100% 0px)' }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: dur(900), easing: EASE_SHEET });
    a.onfinish = function () { gateBusy = false; main.style.visibility = 'hidden'; gate.focus({ preventScroll: true }); };
  }
  if (gate) {
    $('#gEnter').addEventListener('click', function () { closeGate(null); });
    $('#gSkip').addEventListener('click', function () { closeGate(null); });
    Array.prototype.forEach.call(gate.querySelectorAll('[data-enter]'), function (b) {
      b.addEventListener('click', function () {
        var row = SP[b.getAttribute('data-row') || ''];
        if (row && !gateBusy) { showRow(row, 0, false); closeGate(null); }
        else closeGate(b.getAttribute('data-enter'));
      });
    });
    // a sideways swipe on a trackpad reads the sentence too
    gate.addEventListener('scroll', function () { moveAt = performance.now(); if (zoom.mode) zoomKick(); }, { passive: true });
    gate.addEventListener('wheel', function (e) {
      if (!ticker || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      gate.scrollTop += e.deltaX * (e.deltaMode === 1 ? 16 : 1);
      e.preventDefault();
    }, { passive: false });
  }
  $('#logoBtn').addEventListener('click', openGate);

  /* ---------------- start ---------------- */
  var fontList = [
    ['700 40px "Space Grotesk"', 'A'], ['500 13px "Space Grotesk"', 'a'], ['400 20px "Space Grotesk"', 'a'],
    ['500 16px "JetBrains Mono"', 'A'], ['700 16px "JetBrains Mono"', 'A']
  ];
  fontsReady = Promise.race([
    Promise.all(fontList.map(function (f) { return document.fonts && document.fonts.load ? document.fonts.load(f[0], f[1]).catch(function () {}) : null; })),
    new Promise(function (res) { setTimeout(res, 2500); })
  ]);
  // a shelf someone shared: from the link, or kept for this tab from the link it was opened with
  var H0 = String(window.HS_HASH || ''), startRow = null, startTod = false;
  if (!parseShelf(H0)) { try { shared = parseShelf(sessionStorage.getItem(SHARED_KEY) || ''); } catch (err) { shared = null; } }
  assignRows();
  startRow = hashRow(H0, false);
  if (parseShelf(H0)) fillSpecial();
  if (startRow && !startRow.tools.length && startRow.kind === 'shared') startRow = null;
  startTod = H0 === 'today' && !!todPick && !!todPanel;
  applySection(startRow ? 'picks' : curSec);
  if (gate) {
    document.documentElement.classList.remove('deep');
    fillGateBooks();
    // a link to a shelf goes straight to it, past the entrance
    if (startRow || startTod) { gate.hidden = true; gateOpen = false; }
    else { main.inert = true; main.style.visibility = 'hidden'; gate.focus({ preventScroll: true }); }
  }
  if (startRow) { RT = rs = startRow.i; SEC.picks.last = startRow.i; }
  // the first section's shelves do not start at row 0 any more, so start on its first shelf
  else { RT = rs = LO; }
  layout();
  syncGateMode();
  var rz = 0;
  // a phone fires this when nothing about the window has changed; then there is nothing to lay out again
  addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (innerWidth === W && innerHeight === VH) return; layout(); capKey = ''; syncGateMode(); }, 120); });
  queueArt(LO);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveIndicator(false); capKey = ''; syncGateMode(); });
  requestAnimationFrame(frame);
  renderData();
  initData();
  // a link that ends in #today opens on the tool of the day card
  if (startTod) setTimeout(function () { openTod(null); }, 0);
})();
