/* The manga reader: pages that turn, panels that arrive one after another, chapters with a contents page, a bookmark, and
   a close-up view for small screens. The art is a picture; every word is real text drawn on top (see bubbles.js).
   A book is { pages, chapters? } as work.js book() or lazy() below makes it. Without chapters it is one short story. */
import { pageSVG } from './bubbles.js';
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`, LIST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>';
const TURN = 640, idle = f => globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 30), wait = ms => new Promise(r => setTimeout(r, ms));

/* The pictures of a chapter travel in one file, p/<chapter>.webp: the pages as webp files, one after the other, so that page 1 is there long before page 12.
   Black and white pages are coded by dots.js inside such a file and get developed here, one at a time, in a worker where the browser allows one.
   Made from the drawings in m/ by dev/pack.py. Pages not read lately are let go when a book is closed. */
const packs = new Map(), KEEP = 8;
const word = (b, i) => b[i] + b[i + 1] * 256 + b[i + 2] * 65536 + b[i + 3] * 16777216, is = (b, i, s) => [...s].every((c, j) => b[i + j] === c.charCodeAt(0));
const coded = b => { if (!is(b, 12, 'VP8L')) return null; const l = word(b, 16), i = 20 + l + (l & 1); return b.length > i + 8 && is(b, i, 'dots') ? b.slice(i + 8, i + 8 + word(b, i + 4)) : null; };
/* the darkroom: coded pages wait here. The one somebody is waiting for goes first, then the nearest to it */
const dark = { list: [], busy: false, w: undefined, id: 0 };
function worker() { if (dark.w !== undefined) return dark.w; try { const w = new Worker(new URL('./dots.js', import.meta.url), { type: 'module' }); w.onmessage = e => { const j = dark.job; if (!j || e.data.id !== dark.id) return; dark.ok = true; e.data.blob ? j.ok(e.data.blob) : j.no(new Error(e.data.error)); }; w.onerror = w.onmessageerror = e => { e.preventDefault?.(); if (dark.w !== w) return; dark.w = null; w.terminate(); dark.job?.byHand(); }; dark.w = w; } catch { dark.w = null; } return dark.w; }
async function byHand(page) { const { decoder, png } = await import('./dots.js'), d = decoder(page); for (;;) { const t = performance.now(); let done; do done = d.go(12); while (!done && performance.now() - t < (dark.hurry ? 14 : 5)); if (done) return png(d); await wait(dark.hurry ? 0 : 4); } } // no worker: a few rows at a time, between two pictures of the room
async function develop() {
  if (dark.busy) return; dark.busy = true;
  while (dark.list.length) {
    let best = 0, bs = 1e9; dark.list.forEach((j, i) => { const s = (j.k === dark.k ? 0 : 1000) + Math.abs(j.i - (j.k.want ?? 0)) * (j.i < (j.k.want ?? 0) ? 3 : 1); if (s < bs) { bs = s; best = i; } }); const j = dark.list.splice(best, 1)[0]; if (j.k.gone) continue;
    try { const blob = await new Promise((ok, no) => { const w = worker(), hand = () => byHand(j.page).then(ok, no); dark.job = { ok, no, byHand: hand }; if (w) { w.postMessage({ id: ++dark.id, page: j.page }); if (!dark.ok) setTimeout(() => { if (!dark.ok && dark.w === w) w.onerror({}); }, 6000); } else hand(); }); j.done(blob); } catch (e) { j.fail(e); }
  } dark.busy = false;
}
function pack(name, n) {
  let k = packs.get(name); if (k) { packs.delete(name); packs.set(name, k); return k; }
  k = { url: [], used: [], wait: Array.from({ length: n }, () => { const w = {}; w.p = new Promise((a, b) => { w.ok = a; w.no = b; }); w.p.catch(() => {}); return w; }) }; packs.set(name, k);
  let bits = [], have = 0, need = 0; const take = m => { const o = []; have -= m; while (m) { const b = bits[0]; if (b.length <= m) { o.push(b); m -= b.length; bits.shift(); } else { o.push(b.subarray(0, m)); bits[0] = b.subarray(m); m = 0; } } return o; };
  k.came = 0; const land = bits => { const i = k.came++, there = blob => { if (k.gone) return; const u = URL.createObjectURL(blob); k.url[i] = u; k.done = (k.done || 0) + 1; k.wait[i]?.ok(u); }; let l = 0; for (const b of bits) l += b.length; const all = new Uint8Array(l); l = 0; for (const b of bits) { all.set(b, l); l += b.length; } const page = coded(all);
    if (page) { dark.list.push({ k, i, page, done: there, fail: e => { if (packs.get(name) === k) packs.delete(name); k.wait[i]?.no(e); } }); develop(); } else there(new Blob([all], { type: 'image/webp' })); };
  const feed = b => { if (!b.length) return; bits.push(b); have += b.length; for (;;) { if (!need) { if (have < 8) return; const h = new Uint8Array(8); let i = 0; for (const c of bits) for (let j = 0; j < c.length && i < 8; j++) h[i++] = c[j]; need = h[4] + h[5] * 256 + h[6] * 65536 + h[7] * 16777216 + 8; } if (have < need) return; land(take(need)); need = 0; } }; // a webp file says in bytes 4 to 7 how much comes after byte 8
  (async () => {
    const r = await fetch(`p/${name}.webp`); if (!r.ok) throw new Error(`${name}: ${r.status}`);
    if (r.body?.getReader) { const R = r.body.getReader(); for (;;) { const { done, value } = await R.read(); if (done) break; feed(value); } } else feed(new Uint8Array(await r.arrayBuffer()));
    if (k.came < n) throw new Error(`${name}: ${k.came} of ${n} pages came`);
  })().catch(e => { bits = []; if (packs.get(name) === k) packs.delete(name); k.wait.forEach((w, i) => { if (i >= k.came) w.no(e); }); });
  return k;
}
function letGo() { for (const [name, k] of packs) { if (packs.size <= KEEP) return; if ((k.done || 0) < k.wait.length) continue; packs.delete(name); k.gone = true; k.used.forEach(back => back()); k.url.forEach(u => URL.revokeObjectURL(u)); } }

/* A book whose chapters are fetched when the reader comes near them. Each chapter:
     { t: title, pages: how many drawn pages (0: still being drawn), work: how many "how it really works" pages,
       story: () => import('./x-2.js'), notes: () => import('./x-w.js').then(m => m.default[2]), id: name of its pictures } */
export function lazy(id, chapters) {
  const pages = [], list = chapters.map((c, k) => {
    const ch = k + 1, pic = c.id || (k ? `${id}-${ch}` : id), at = pages.length, get = f => { let p; return () => p ||= f().catch(e => { p = null; throw e; }); };
    const add = (n, load, o) => { const mine = []; const go = get(async () => { let L = await load(); L = L.default || L; L = L.pages || L; if (L.length !== n) console.warn(`${id}, chapter ${ch}: ${L.length} pages, ${n} expected`); mine.forEach((p, i) => { Object.assign(p, L[i] || { panels: [] }); p.ok = 1; if (p.pic == null) delete p.get; }); }); for (let i = 0; i < n; i++) { const p = { ch, get: go, ...o(i) }; if (p.pic != null) p.get = p.fetch = async () => { const k = pack(pic, c.pages); k.want ??= i; dark.k ??= k; const [u] = await Promise.all([k.wait[i].p, p.ok || go()]); if (!p.get) return; if (k.gone) return p.get(); p.src = u; delete p.get; k.used.push(() => { p.src = ''; p.get = p.fetch; }); }; if (p.pic != null) p.now = () => { const k = pack(pic, c.pages); k.want = i; dark.k = k; }; mine.push(p); pages.push(p); } };
    if (c.pages) add(c.pages, c.story, i => ({ pic: i }));
    const work = c.work ? pages.length : null; if (c.work) add(c.work, c.notes, () => ({ work: true })); return { t: c.t, n: ch, id: pic, at, work };
  });
  return { id, pages, chapters: list };
}

/* Where a reader is, said so that it stays true when chapters or pages are added: the id of the chapter, the page in it, and for the
   explanations the page counted from the first of them. n and f are for showing it before the book is loaded */
const chapterOf = (s, i) => s.chapters?.length ? [...s.chapters].reverse().find(c => c.at <= i && c.id) || s.chapters[0] : null;
export function placeAt(id, s, i) { const n = s.pages.length, c = chapterOf(s, i), f = Math.round((i + 1) / n * 1000) / 1000; if (!(i > 0 && i < n)) return null; return c ? { c: c.id, p: i - c.at + 1, ...(c.work != null && i >= c.work ? { w: i - c.work + 1 } : {}), n: c.n, f } : { c: id, p: i + 1, n: 0, f }; }
export function pageOf(id, s, a) { if (!a || !s) return 0; const n = s.pages.length, C = s.chapters?.length ? s.chapters : [{ id, at: 0, work: null }], k = C.findIndex(c => c.id === a.c); if (k < 0) return 0; const c = C[k], end = C[k + 1]?.at ?? n, i = a.w && c.work != null ? c.work + a.w - 1 : c.at + a.p - 1; return Math.max(c.at, Math.min(i, end - 1, n - 1)); }
export const drawnChapters = (id, s) => s.chapters?.length ? s.chapters.filter((c, k) => (s.chapters[k + 1]?.at ?? s.pages.length) > c.at).map(c => c.id) : [id];
const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';

const pics = new Map(); // pictures that are fetched and decoded, so that a page never appears half drawn
function decoded(src) { if (!src) return null; let e = pics.get(src); if (e) return e.ok ? null : e.p; const im = new Image(); im.src = src; e = { im, ok: !im.decode }; e.p = im.decode ? im.decode().catch(() => {}).then(() => { e.ok = true; }) : null; pics.set(src, e); if (pics.size > 14) pics.delete(pics.keys().next().value); return e.p; }

export class Reader {
  constructor(root, on) {
    this.root = root; this.on = on; this.open = false; this.mg = { s: 1, x: 0, y: 0 }; this.i = 0; this.zoom = false; this.pn = 0;
    if (!document.querySelector('link[href*="reader.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'reader.css'; document.head.append(l); }
    root.innerHTML = `<nav class="strip" aria-label="Chapters" hidden></nav><div class="desk"><div class="book" tabindex="-1"></div></div><div class="note" role="status" hidden></div><div class="line-p" aria-hidden="true"><i></i></div><div class="bar"><button class="btn ghost lst" data-a="toc" aria-label="Chapters" hidden>${LIST}</button><button class="btn ghost" data-a="prev" aria-label="Back">${ARROW(-1)}</button><span class="count" aria-live="polite"></span><button class="btn ghost" data-a="next" aria-label="Next">${ARROW(1)}</button><button class="btn ghost" data-a="zoom" aria-pressed="false">Panel by panel</button><button class="btn take" data-a="take" hidden></button><button class="btn ghost shut-b" data-a="close" aria-label="Put it back"><span>Put it back</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    const q = s => root.querySelector(s); this.desk = q('.desk'); this.book = q('.book'); this.count = q('.count'); this.take = q('.take'); this.zb = q('[data-a=zoom]'); this.strip = q('.strip'); this.note = q('.note'); this.line = q('.line-p i'); this.lst = q('.lst');
    root.addEventListener('click', e => { const g = e.target.closest('[data-p]'); if (g) return this.goPage(+g.dataset.p); const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'prev') this.turn(-1); else if (a === 'next') this.turn(1); else if (a === 'close') this.close(); else if (a === 'zoom') this.setZoom(!this.zoom); else if (a === 'take') this.on.take?.(this.b); else if (a === 'toc') this.contents(); else if (a === 'over') this.startOver(); else if (a === 'again') this.retry(); else if (!this.one && performance.now() - (this._drag || -1e4) > 400 && (e.target === root || e.target === this.desk)) this.close(); }); // the click that ends a drag is not a click; // on a phone a tap beside the page must not shut the book
    this.hands(this.desk);
    addEventListener('resize', () => { if (this.open) this.layout(); });
    // the phone's own way back (a button, or a swipe from the edge) shuts the book and stays in the library
    addEventListener('popstate', () => { if (this.leaving) { this.leaving = false; if (this.open) this.step(); return; } if (this.stepped) { this.stepped = false; if (this.open) this.close(); } });
  }
  step() { if (this.leaving || this.stepped) return; try { history.pushState({ book: this.b?.id }, ''); this.stepped = true; } catch {} }
  unstep() { if (!this.stepped) return; this.stepped = false; this.leaving = true; setTimeout(() => { this.leaving = false; }, 800); try { history.back(); } catch { this.leaving = false; } }

  /* ---- fingers: a page follows the finger, a tap turns it, two fingers look closer ---- */
  hands(D) {
    const at = new Map(); let g = null; const mid = () => { const [a, b] = [...at.values()], r = D.getBoundingClientRect(); return { x: (a.x + b.x) / 2 - r.left - r.width / 2, y: (a.y + b.y) / 2 - r.top - r.height / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
    const pinch = () => { this.unlift(g); g = { k: 'pinch', ...mid(), was: { ...this.mg } }; };
    D.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return; if (e.isPrimary !== false) at.clear(); at.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (at.size === 2 && this.one && this.story) return pinch(); if (at.size > 1) return;
      this.unlift(g); g = { k: '', id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), on: e.target, seen: [] };
    });
    D.addEventListener('pointermove', e => {
      const p = at.get(e.pointerId); if (!p || !g) return; p.x = e.clientX; p.y = e.clientY;
      if (g.k === 'pinch') { if (at.size < 2) return; const m = mid(), s = Math.max(1, Math.min(4, g.was.s * m.d / g.d)); return this.glass(s, m.x - (g.x - g.was.x) * s / g.was.s, m.y - (g.y - g.was.y) * s / g.was.s, true); }
      const dx = p.x - g.x, dy = p.y - g.y, X = Math.abs(dx), Y = Math.abs(dy);
      if (!g.k) { if (Math.max(X, Y) < 9) return; g.k = this.mg.s > 1 ? 'look' : X > Y * 1.1 ? 'turn' : this.zoom && this.page()?.p?.work ? 'read' : 'none'; if (g.k !== 'none') try { D.setPointerCapture(e.pointerId); } catch {} }
      if (g.k === 'look') this.glass(this.mg.s, this.mg.x + p.x - g.lx, this.mg.y + p.y - g.ly, true); else if (g.k === 'read') this.scroll(g.ly - p.y); else if (g.k === 'turn') { g.seen.push([performance.now(), p.x]); if (g.seen.length > 6) g.seen.shift(); this.lift(g, dx); }
      g.lx = p.x; g.ly = p.y;
    });
    const end = (e, lost) => {
      const p = at.get(e.pointerId); if (!p) return; at.delete(e.pointerId); const q = g; if (!q) return;
      if (q.k === 'pinch') { if (at.size < 2) { g = { k: 'none' }; if (this.mg.s < 1.12) this.glass(1); else this.glass(this.mg.s, this.mg.x, this.mg.y); } return; }
      g = null; if (q.id !== e.pointerId) return; const dx = e.clientX - q.x, now = performance.now(); if (q.k) this._drag = now;
      if (lost) return this.unlift(q); if (q.k === 'turn') { const [t0, x0] = q.seen[0] || [q.t, q.x], v = (e.clientX - x0) / Math.max(16, now - t0), d = dx < 0 ? 1 : -1, far = Math.abs(dx) > Math.min(110, this.pw * 0.3), quick = Math.abs(dx) > 24 && v * -d > 0.3; return (far && v * d < 0.3) || quick ? this.let(q, d) : this.unlift(q); }
      if (q.k || Math.hypot(dx, e.clientY - q.y) > 9 || now - q.t > 600 || q.on.closest?.('button,a')) return; if (this.mg.s > 1) return this.glass(1); const B = this.book.getBoundingClientRect(), r = this.one ? D.getBoundingClientRect() : B; if (!this.one && !q.on.closest?.('.book')) return;
      if (now - (this._tap || -1e4) < 220) return; this._tap = now; this.turn(this.i === 0 || e.clientX > r.left + r.width * (this.one ? 0.33 : 0.5) ? 1 : -1); // two quick taps are one turn
    };
    D.addEventListener('pointerup', e => end(e)); D.addEventListener('pointercancel', e => end(e, true)); D.addEventListener('contextmenu', e => { if (this.one || e.pointerType === 'touch') e.preventDefault(); });
    D.addEventListener('wheel', e => { if (this.zoom && this.page()?.p?.work) { e.preventDefault(); this.scroll(e.deltaY); } }, { passive: false });
  }
  // the leaf under the finger: its edge stays where the finger is
  lift(g, dx) {
    if (this.zoom) { const V = this.views(), v = V[Math.min(this.pn, V.length - 1)]; if (v) { g.slid = true; this.book.classList.add('drag'); this.place({ cx: v.cx, cy: this.cy, s: v.s }, dx * 0.45); } return; }
    if (this.held) return; const d = dx < 0 ? 1 : -1, t = this.i + d, l = t < 0 || t > this.max ? null : this.leaves[Math.min(t, this.i)]; if (g.leaf && g.leaf !== l) this.drop(g.leaf); g.leaf = l; if (!l) return; this.shown(t).forEach(p => { if (p && !this.seen.has(p)) { this.seen.add(p); p.style.setProperty('--wait', '0s'); p.classList.add('set'); } }); // the page underneath lies there finished, not waiting for its entrance
    const u = Math.min(1, Math.abs(dx) / this.pw / (this.one ? 1 : 2)), c = this.one ? (d > 0 ? 1 - u : u) : (d > 0 ? 1 - 2 * u : 2 * u - 1), a = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
    clearTimeout(this._u); l.classList.remove('far', 'soft'); l.classList.add('held', 'mid'); l.style.zIndex = 99; l.style.transform = `translateZ(8px) rotateY(${-a.toFixed(2)}deg)`;
  }
  drop(l) { l.classList.add('soft'); l.classList.remove('held', 'mid'); l.style.transform = ''; }
  unlift(g) { if (!g) return; if (g.slid) { g.slid = false; this.book.classList.remove('drag'); const y = this.cy; this.focus(); if (this.page()?.p?.work) { this.cy = y; this.scroll(0); } } const l = g.leaf; if (!l) return; g.leaf = null; this.drop(l); clearTimeout(this._u); this._u = setTimeout(() => { l.classList.remove('soft'); if (this.open) this.paint(); }, 300); }
  let(g, d) { if (g.slid) { this.book.classList.remove('drag'); g.slid = false; const i = this.i, n = this.pn, y = this.cy; this.turn(d); if (this.i === i && this.pn === n && this.cy === y) this.focus(); return; } const l = g.leaf; g.leaf = null; if (l) { this.drop(l); clearTimeout(this._u); this._u = setTimeout(() => l.classList.remove('soft'), 320); } this.turn(d); }
  // two fingers: the page grows, the bars stay where they are
  glass(s, x = 0, y = 0, live) {
    const c = this.zoom, w = c ? this.w : this.pw, h = c ? this.vh || this.ph : this.ph, r = this.desk.getBoundingClientRect(), mx = Math.max(0, (w * s - (c ? w : Math.min(w, r.width || w))) / 2 + (s > 1 ? 14 : 0)), my = Math.max(0, (h * s - (c ? h : Math.min(h, r.height || h))) / 2 + (s > 1 ? 14 : 0));
    this.mg = s <= 1 ? { s: 1, x: 0, y: 0 } : { s, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }; const m = this.mg; this.book.classList.toggle('drag', !!live); this.root.classList.toggle('mag', m.s > 1); this.book.style.scale = m.s > 1 ? m.s : ''; this.book.style.translate = m.s > 1 ? `${m.x}px ${m.y}px` : '';
  }

  /* book: from books.js. story: its pages, or nothing if it isn't drawn yet. o: cover (canvas), colour, topic, next, quick, take,
     mark: { i, ch } where the visitor stopped last time, read: () => ids of the chapters read to the end */
  show(b, story, o = {}) {
    this.b = b; this.o = o; this.story = story; this.open = true; this.i = 0; this.pn = 0; this.zoom = false; this.zm = null; this.zw = null; this.mg = { s: 1, x: 0, y: 0 }; this.seen = new Set(); this.held = 0; this.root.hidden = false; this.root.style.setProperty('--cov', o.colour);
    this.chs = story?.chapters?.length ? story.chapters : null; const m = o.mark, back = story && m && m.i > 0 && m.i < story.pages.length; this.mark = back ? { i: m.i, ch: m.ch || story.pages[m.i].ch } : null;
    if (story) this.pages = story.pages.map((p, n) => this.make(b, p, n));
    else { const c = el('div', 'page pcov'); o.cover.className = 'cov'; o.cover.setAttribute('role', 'img'); o.cover.setAttribute('aria-label', 'Cover: ' + b.title); c.append(o.cover); this.pages = [c, el('div', 'page tease', `<div class="in"><p class="tag">${esc(o.topic)}</p><h2>${esc(b.title)}</h2><p class="lede">${esc(b.line)}</p><p class="about">Explains: <b>${esc(b.about)}</b></p><p class="soon">Coming soon. We still have to draw this one.</p></div>`)]; }
    this.step(); this.build(); this.setTake(o.take); this.note.hidden = true; this.layout(true, back ? this.pages[m.i] : null); requestAnimationFrame(() => this.root.classList.add('on')); this.book.focus({ preventScroll: true });
    clearTimeout(this.auto); if (!story) this.auto = setTimeout(() => { if (this.open && this.i === 0) this.turn(1); }, o.quick ? 50 : 1100);
    if (back) { this.note.innerHTML = `<span>You stopped here${this.chs ? `: chapter ${this.mark.ch}` : ''}, page ${this.no(m.i)}.</span><button class="btn ghost" data-a="over">Start again</button>`; this.note.hidden = false; }
  }
  /* he stands at the shelf: fetch and decode the pages he would see first, so the book opens at once */
  async ahead(b, story, mark) { if (!story || this.open) return; const n = Math.max(0, mark?.i || 0); for (let i = n; i < Math.min(n + 3, story.pages.length); i++) { const p = story.pages[i]; if (p.get) await p.get(); if (this.open) return; await decoded(this.pic(b, p, i)); } }
  pic(b, p) { return p.work ? '' : p.src || ''; }
  // one page of the story: empty until the reader comes near, emptied again when they are far away
  make(b, p, n) {
    const e = el('div', 'page' + (p.work ? ' work' : '')); e.p = p; e.n = n; Object.defineProperty(e, 'src', { get: () => this.pic(b, p) }); Object.defineProperty(e, 'panels', { get: () => p.panels });
    e.ready = () => !p.get && !(e.src && decoded(e.src));
    e.prep = async () => { if (p.get) await p.get(); await decoded(e.src); };
    e.fill = () => { if (e.done) return; if (p.get) { if (!e.busy) { e.busy = 1; p.now?.(); e.innerHTML = '<div class="in wait"><p class="lede">Getting this chapter…</p></div>'; p.get().then(() => { e.busy = 0; if (this.open && e.isConnected) { e.fill(); this.refit(e); } }, () => { e.busy = 0; e.innerHTML = '<div class="in wait"><p class="lede">This page did not open.</p><button class="btn" data-a="again">Try again</button></div>'; }); } return; }
      e.done = 1; e.innerHTML = pageSVG(p, e.src, `Page ${this.no(n)}`, this.small ? 34 : 0) + (n ? `<span class="num">${this.no(n)}</span>` : ''); };
    e.empty = () => { if (!e.done) return; e.done = 0; e.replaceChildren(); e.classList.remove('go'); if (this.seen.has(e)) e.classList.add('set'); };
    return e;
  }
  retry() { this.shown().forEach(p => p?.fill?.()); }
  /* everything that is bound into the book, in reading order */
  build() {
    const o = this.o, C = this.chs, left = C?.find(c => !this.drawn(c)); this.endp = el('div', 'page end', `<div class="in"><p class="fin">${left ? 'To be continued' : 'The end'}</p>${left ? `<p class="lede">We are drawing this now:</p><p class="nx">${left.n}. ${esc(left.t)}</p>` : o.next ? `<p class="lede">Next on this shelf:</p><p class="nx">${esc(o.next.title)}</p><p class="about">${o.next.pages ? '' : 'Coming soon'}</p>` : ''}</div>`); this.endp.classList.toggle('more', !!left);
    this.toc = this.intro = null; if (C) { this.toc = el('div', 'page toc'); this.intro = el('div', 'page intro'); this.drawToc(); }
    this.strip.hidden = !C; this.root.classList.toggle('chs', !!C); if (!C) { this.strip.replaceChildren(); return; }
    this.strip.innerHTML = `<button class="ct" data-a="toc" aria-label="Chapters">${LIST}<span>Chapters</span></button>` + C.map(c => { const ok = this.any(c); return `<button class="cs" style="flex-grow:${Math.max(6, this.size(c))}" ${ok ? `data-p="${this.start(c)}"` : 'disabled'} aria-label="Chapter ${c.n}: ${esc(c.t)}${this.drawn(c) ? '' : ', not drawn yet'}"><b>${c.n}</b><span>${esc(c.t)}</span><u><i></i></u></button>`; }).join(''); this.segs = [...this.strip.querySelectorAll('.cs')];
  }
  no(i) { const c = this.chs?.[(this.story?.pages[i].ch || 1) - 1]; return i - (c?.at || 0) + 1; } // the number on a page: every chapter counts from 1
  was(c) { return !!this.o.read?.().includes(c.id); } // read to the end before
  last(c) { const n = this.chs[this.chs.indexOf(c) + 1]; return n ? n.at : this.pages.length; } // one past its last page
  size(c) { return this.last(c) - c.at; }
  any(c) { return this.size(c) > 0; }
  drawn(c) { return (c.work ?? this.last(c)) > c.at; } // has story pages, not only the explanation
  start(c) { return c.at === 0 && this.pages.length > 1 && !this.pages[1].p.work ? 1 : c.at; } // the cover is page 1 of chapter 1
  drawToc() {
    const m = this.mark, C = this.chs, b = this.b, f = C.find(c => this.any(c)), where = m && `${m.ch > 1 ? `chapter ${m.ch}, ` : ''}page ${this.no(m.i)}`, here = m && `page ${this.no(m.i)}`;
    const go = m ? `<button class="btn" data-p="${m.i}">Carry on: ${where}</button><button class="btn ghost" data-a="over">Start again</button>` : `<button class="btn" data-p="${f ? this.start(f) : 0}">Start reading</button>`;
    this.toc.innerHTML = `<div class="in"><h2>Chapters</h2><ol>${C.map(c => { const now = m && m.ch === c.n, w = now && this.pages[m.i].p.work; return `<li class="${this.any(c) ? '' : 'un'}${now ? ' now' : ''}${this.was(c) ? ' was' : ''}">${this.drawn(c) ? `<button class="tc" data-p="${this.start(c)}">` : '<div class="tc">'}<b>${c.n}</b><span>${esc(c.t)}</span><em>${this.drawn(c) ? (now && !w ? `you are on ${here}` : this.was(c) ? 'read' : `${(c.work ?? this.last(c)) - c.at} pages`) : 'not drawn yet'}</em>${this.was(c) ? TICK : ''}${this.drawn(c) ? '</button>' : '</div>'}${c.work != null ? `<button class="tw" data-p="${c.work}"><span>How it really works</span><em>${w ? `you are on ${here}` : `${this.last(c) - c.work} pages`}</em></button>` : ''}</li>`; }).join('')}</ol><p class="acts">${go}</p></div>`;
    this.intro.innerHTML = `<div class="in"><p class="tag">${esc(this.o.topic || '')}</p><p class="big">${esc(b.about)}</p><p class="lede">${esc(b.line)}</p><p class="how">Every chapter is a story first. After it come pages called <b>How it really works</b>. They tell you exactly what is true.</p><p class="acts">${go}</p></div>`;
  }
  setTake(t) { this.take.hidden = !t; this.take.textContent = t || ''; }

  layout(fresh, at) {
    const W = innerWidth, H = innerHeight, side = H < 500 && W > H, one = side || W / H < 1.12 || W < 700, phone = one && !side && W < 620; if (!fresh && one === this.one && this.w === W && this.h === H) return; // side: a phone held sideways
    at ||= fresh ? null : this.page(); const same = !fresh && one === this.one, was = this.small; this.one = one; this.side = side; this.small = side || phone; this.w = W; this.h = H; this.glass(1);
    this.root.classList.toggle('phone', phone); this.root.classList.toggle('lying', side); this.root.classList.toggle('single', one); this.lst.hidden = !this.chs || !this.small; if (was !== this.small) this.pages.forEach(p => p.empty?.());
    // what the bars leave free, measured, so that notches and a second row of buttons count too
    const top = this.chs ? (one ? 56 : 52) : 0, room = this.desk.clientHeight, wide = this.desk.clientWidth || W, edge = this.small ? 8 : 16, aH = this.small ? (room || H - (side ? 0 : 70)) - edge : Math.min(H - top - (one ? 92 : 86), (room || H) - 16), aW = this.small ? wide - 8 : W - (one ? 16 : 56), ph = Math.max(120, Math.min(aH, 1240, (one ? aW : aW / 2) * 1.5)), pw = ph / 1.5;
    this.book.style.cssText = `width:${pw * (one ? 1 : 2)}px;height:${ph}px;--pw:${pw}px;--bw:${pw}px;--room:${wide}px`; this.pw = pw; this.ph = ph; this.wide = wide; this.vh = 0; if (same) { this.shown().forEach(p => p?.fill?.()); this.fit(true); return; }
    this.book.classList.toggle('one', one); this.book.replaceChildren(); this.leaves = []; const blank = () => el('div', 'page blank');
    this.list = this.bind(one); const seq = one ? this.list.flatMap(p => [p, blank()]) : this.story ? [...this.list] : [this.pages[0], this.flap(), this.pages[1]]; if (seq.length % 2) seq.push(blank());
    for (let i = 0; i < seq.length; i += 2) { const l = el('div', 'leaf'), f = el('div', 'side front'), k = el('div', 'side back'); f.append(seq[i]); k.append(seq[i + 1]); l.append(f, k); this.book.append(l); this.leaves.push(l); }
    this.max = this.leaves.length - 1; this.i = Math.max(0, Math.min(this.max, this.spot(at))); this.pn = 0; this.shown().forEach(p => p?.fill?.()); this.paint(true); this.settle(); this.fit(true);
  }
  // the order of pages; on a spread, chapters and explanations begin on a left page
  bind(one) {
    if (!this.story) return this.pages; if (!this.chs) return [...this.pages, this.endp]; const out = [this.pages[0], this.toc]; if (!one) out.push(this.intro); const at = new Map();
    this.chs.forEach(c => { if (!this.any(c)) return; if (c.at) at.set(c.at, `<p class="k">Chapter ${c.n}</p><p class="nx">${esc(c.t)}</p>`); if (c.work != null) at.set(c.work, '<p class="nx">How it really works</p>'); });
    this.pages.forEach((p, n) => { if (!n) return; if (!one && at.has(n) && out.length % 2 === 0) out.push(el('div', 'page gap' + (p.p.work ? ' work' : ''), `<div class="in">${at.get(n)}</div>`)); out.push(p); }); if (!one && out.length % 2 === 0) out.push(el('div', 'page gap')); out.push(this.endp); return out;
  }
  spot(p) { const k = p ? this.list.indexOf(p) : 0; return k < 0 ? (p === this.intro ? this.spot(this.toc) : 0) : this.one ? k : Math.ceil(k / 2); }
  flap() { const f = el('div', 'page flap'), c = document.createElement('canvas'), s = this.o.cover; c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); c.className = 'cov'; c.setAttribute('aria-hidden', 'true'); f.append(c); return f; }
  shown(i = this.i) { return this.one ? [this.list[i]] : this.story ? [this.list[i * 2 - 1], this.list[i * 2]] : [this.pages[i * 2 - 1], this.pages[i * 2]]; }
  page() { return this.shown().find(p => p && !p.classList.contains('gap')) || this.shown().find(Boolean); }

  /* what is on top, what can be reached, what the bar says. Cheap: it only sets classes and a few texts */
  paint(now) {
    if (now) this.book.classList.add('still'); const n = this.leaves.length, up = Math.min(0.4, 8 / n), i = this.i;
    this.leaves.forEach((l, k) => { const t = k < i; if (Math.abs(k - i) < 3) l.classList.remove('far'); l.classList.toggle('turned', t); l.style.zIndex = t ? k + 1 : n - k + 1; l.style.setProperty('--z', (t ? k + 1 : n - k) * up + 'px'); l.toggleAttribute('inert', this.one ? k !== i : !(k === i || k === i - 1)); });
    this.book.classList.toggle('shut', i === 0); this.book.classList.toggle('last', !this.one && i === this.max && !this.story); if (now) { this.book.offsetWidth; this.book.classList.remove('still'); }
    const S = this.shown().filter(Boolean), T = this.pages.length, P = S.filter(p => p.n != null);
    S.forEach((p, k) => { if (!this.seen.has(p)) { this.seen.add(p); p.style.setProperty('--wait', (i === 0 ? 0.35 : 0.3) + k * 0.75 + 's'); p.classList.add('go'); setTimeout(() => p.classList.add('set'), 3600 + k * 700); } });
    this.count.textContent = !this.story ? 'Coming soon' : i === 0 ? 'Cover' : S.includes(this.toc) ? 'Chapters' : !P.length ? (S.includes(this.endp) ? this.endp.querySelector('.fin').textContent : '') : this.where(P);
    this.root.querySelector('[data-a=next]').disabled = i >= this.max && !this.zoom; this.root.querySelector('[data-a=prev]').disabled = i === 0;
    const at = P.at(-1)?.n ?? (S.includes(this.endp) ? T - 1 : 0); this.line.style.transform = `scaleX(${T > 1 ? at / (T - 1) : 0})`;
    this.segs && this.chs?.forEach((c, k) => { const on = P[0] && i > 0 && P[0].p.ch === c.n, z = this.size(c); this.segs[k].toggleAttribute('aria-current', !!on); this.segs[k].querySelector('i').style.transform = `scaleX(${z ? Math.max(0, Math.min(1, (at + 1 - c.at) / z)) * (at ? 1 : 0) : 0})`; });
    if (this.story && i > 0) { if (this.chs) this.chs.forEach(c => { if (this.any(c) && P.some(p => p.n === this.last(c) - 1)) this.on.chapter?.(this.b, c.id); }); else if (at >= T - 1) this.on.chapter?.(this.b, this.b.id); if (this.segs) this.chs.forEach((c, k) => this.segs[k].classList.toggle('was', this.was(c))); }
    if (this.story && at >= T - 1) this.on.done?.(this.b);
  }
  // "5 of 13" counts inside the chapter; the strip above says which one it is
  where(P) { const a = P[0], b = P.at(-1), c = this.chs?.[(a.p.ch || 1) - 1], d = this.chs?.[(b.p.ch || 1) - 1]; if (c !== d) return `${this.no(b.n)} of ${this.size(d)}`; return `${this.no(a.n)}${b !== a ? '–' + this.no(b.n) : ''} of ${c ? this.size(c) : this.pages.length}`; }
  // after a turn, when nothing moves: fetch the neighbours, empty the pages far behind, keep the bookmark
  settle() {
    if (!this.open) return; const i = this.i, L = this.list, a = this.one ? i : i * 2, S = this.shown().filter(Boolean); this.leaves.forEach((l, k) => l.classList.toggle('far', Math.abs(k - i) > 3));
    const p = S.find(p => p.n != null), end = S.includes(this.endp), was = this.mark?.i ?? 0, on = end ? null : p && i > 0 ? { i: p.n, ch: p.p.ch || 1 } : i ? this.mark : null; if (this.story && (on?.i ?? 0) !== was) { this.mark = on; this.on.mark?.(this.b, on); }
    if (!this.story) return; clearTimeout(this._n); this._n = setTimeout(() => { if (this.open && this.i === i) this.note.hidden = true; }, 7000);
    idle(() => { if (!this.open || this.i !== i) return; for (const d of this.one ? [0, 1, -1, 2] : [0, -1, 1, 2, -2, -3]) L[a + d]?.fill?.(); L.forEach((q, k) => { if (Math.abs(k - a) > 7) q.empty?.(); }); for (const d of this.one ? [1, 2, -1, 3] : [1, 2, 3, 4, -2, -3]) L[a + d]?.prep?.().catch(() => {}); });
  }

  turn(d) {
    if (this.held) return; if (this.mg.s > 1) this.glass(1); if (this.zoom) { const V = this.views(), y = this.cy, w = this.page()?.p?.work, k = !w ? this.pn + d : d > 0 ? V.findIndex(v => v.cy > y + 25) : V.findLastIndex(v => v.cy < y - 25); if (V.length && k >= 0 && k < V.length) { this.pn = k; this.on.sound?.('tap'); return this.focus(); } }
    const t = Math.max(0, Math.min(this.max, this.i + d)); if (t !== this.i) this.when(t, () => this.flip(t, d));
  }
  // only turn to pages whose pictures are ready; a slow line gets a moment, then the page turns anyway
  when(t, f) {
    clearTimeout(this.auto); if (this.shown(t).includes(this.toc)) this.drawToc(); const need = this.shown(t).filter(p => p?.ready && !p.ready()), go = () => { this.shown(t).forEach(p => p?.fill?.()); f(); }; if (!need.length) return go();
    [...need].reverse().forEach(p => p.p?.now?.()); dark.hurry = true; const h = this.held = Math.random(); this.root.classList.add('busy'); Promise.race([Promise.all(need.map(p => p.prep().catch(() => {}))), wait(1200)]).then(() => { if (this.held !== h) return; this.held = 0; dark.hurry = false; this.root.classList.remove('busy'); if (this.open) go(); });
  }
  flip(t, d) {
    const leaf = this.leaves[Math.min(t, this.i)]; this.i = t; this.pn = 0; leaf.classList.add('mid'); this.paint(); leaf.style.zIndex = 99; leaf.style.setProperty('--z', '8px'); setTimeout(() => leaf.classList.remove('mid'), TURN * 0.45);
    clearTimeout(this._s); this._s = setTimeout(() => { if (!this.open) return; this.paint(); this.settle(); }, TURN + 20); this.on.sound?.('page'); this.fit(false, d < 0);
  }
  // straight to a page far away: the book blinks, no storm of turning leaves
  jump(p) { if (this.mg.s > 1) this.glass(1); const t = this.spot(p); this.note.hidden = true; if (t === this.i) return this.book.focus({ preventScroll: true }); this.when(t, () => { if (Math.abs(t - this.i) === 1) this.flip(t, t - this.i); else { clearTimeout(this._s); this.i = t; this.pn = 0; this.paint(true); this.book.classList.remove('blink'); this.book.offsetWidth; this.book.classList.add('blink'); this.fit(true); this.settle(); this.on.sound?.('page'); } this.book.focus({ preventScroll: true }); }); }
  goPage(n) { this.jump(this.pages[n]); }
  contents() { if (this.toc) { this.drawToc(); this.jump(this.toc); } }
  startOver() { this.mark = null; this.on.mark?.(this.b, null, true); this.note.hidden = true; if (this.toc) this.drawToc(); this.jump(this.pages[0]); }

  /* ---- close-up: one panel, or one piece of an explanation, fills the screen ---- */
  setZoom(on) { this.glass(1); if (this.page()?.p?.work) this.zw = on; else this.zm = on; if (on && this.i === 0) return this.turn(1); this.pn = 0; this.fit(); }
  // comics and explanations each remember their own view; on a phone explanations start close up
  fit(now, back) {
    const p = this.page(), w = !!p?.p?.work, can = this.one && this.i > 0 && !!this.story && p !== this.endp && p !== this.toc; if (now) this.book.classList.add('still'); this.zoom = can && (w ? this.zw ?? this.small : this.zm ?? this.side); this.zb.hidden = !this.one || !this.story || p === this.endp || p === this.toc; this.zb.setAttribute('aria-pressed', this.zoom); const say = this.zoom ? 'Whole page' : w ? 'Close up' : 'Panel by panel'; this.zb.setAttribute('aria-label', say); this.zb.textContent = !this.small ? say : this.zoom ? 'Page' : w ? 'Close up' : 'Panels';
    if (this.zoom) this.pn = back ? Math.max(0, this.views().length - 1) : Math.min(this.pn, Math.max(0, this.views().length - 1)); this.root.classList.toggle('close', this.zoom); this.root.classList.toggle('reading', this.zoom && w); this.focus(); if (now) { this.book.offsetWidth; this.book.classList.remove('still'); }
  }
  refit(e) { if (this.shown().includes(e)) this.fit(true); }
  views() {
    const e = this.page(), P = e?.panels; if (!P?.length) return []; const k0 = this.pw / 1000, VH = this.vh ||= Math.max(this.desk.getBoundingClientRect().height, 200) - 8, box = (n, m) => { const xs = n.q.map(p => p[0]), ys = n.q.map(p => p[1]); return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]; };
    const W = (this.wide || this.w), parts = (x0, y0, x1, y1, s) => { const h = y1 - y0, H = VH / (s * k0), cx = (x0 + x1) / 2; if (h <= H) return [{ cx, cy: (y0 + y1) / 2, s }]; const n = Math.ceil((h - H) / (H * 0.84)) + 1; return Array.from({ length: n }, (_, i) => ({ cx, cy: y0 + H / 2 + (h - H) * i / (n - 1), s })); };
    // no empty strip above or below while the page has more to show, and no step that would show the same again
    const tidy = (V, end) => V.map(v => { const h = VH / (v.s * k0) / 2 - 8; return end > h * 2 ? { ...v, cy: Math.max(h, Math.min(end - h, v.cy)) } : v; }).filter((v, i, A) => !i || Math.abs(v.cy - A[i - 1].cy) > 26 || Math.abs(v.cx - A[i - 1].cx) > 26 || Math.abs(v.s - A[i - 1].s) > 0.1);
    // a panel fills the screen; held sideways a tall one takes several steps, so that its words stay large enough
    if (!e.p.work) { if (P.length < 2 && !this.side) return []; const cap = Math.max(2.3, 0.6 / k0), low = 0.42 / k0; return tidy(P.flatMap(n => { const [x0, y0, x1, y1] = box(n, 26), fw = (W - 8) / ((x1 - x0) * k0), s = Math.min(cap, fw, VH / ((y1 - y0) * k0)); return s >= low || !this.side ? [{ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s }] : parts(x0, y0, x1, y1, Math.min(0.5 / k0, fw)); }), 1500); }
    // explanations: always the full width of the text; short pieces share a screen, tall ones take several steps
    const s = Math.max(1, Math.min((W - 4) / (892 * k0), (this.side ? 19 : 25) / (33 * k0))), H = VH / (s * k0), B = []; P.forEach((n, i) => { const [, y0, , y1] = box(n, 0), l = B.at(-1), y = i ? y0 : 0; if (l && y1 - l[0] <= H) l[1] = y1; else B.push([y, y1]); });
    return tidy(B.flatMap(([a, b]) => parts(0, a, 1000, b, s)), Math.min(1500, (e.p.used || 1500) + 40));
  }
  focus() { const V = this.zoom ? this.views() : [], v = V[Math.min(this.pn, V.length - 1)]; if (!v) { this.cy = 0; this.book.style.transform = ''; return; } this.cy = v.cy; this.place(v); this.root.querySelector('[data-a=prev]').disabled = false; this.root.querySelector('[data-a=next]').disabled = false; }
  place(v, dx = 0) { const k = this.pw / 1000 * v.s; this.book.style.transform = `translate(${(500 - v.cx) * k + dx}px,${(750 - v.cy) * k}px) scale(${v.s})`; }
  scroll(px) { const v = this.views()[0]; if (!v) return; const k = this.pw / 1000 * v.s, h = this.vh / k / 2, end = Math.max(h, (this.page().p.used || 1500) + 40 - h); this.cy = Math.max(Math.min(h, end), Math.min(end, this.cy + px / k)); this.book.classList.add('drag'); this.place({ cx: 500, cy: this.cy, s: v.s }); clearTimeout(this._d); this._d = setTimeout(() => this.book.classList.remove('drag'), 120); }

  close() { if (!this.open) return; if (this.story) this.settle(); this.open = false; this.unstep(); this.glass(1); this.held = 0; dark.hurry = false; this.root.classList.remove('busy'); clearTimeout(this.auto); clearTimeout(this._s); clearTimeout(this._n); this.root.classList.remove('on'); setTimeout(() => { if (!this.open) { this.root.hidden = true; this.book.replaceChildren(); pics.clear(); letGo(); } }, 260); this.on.close?.(this.b); }
  key(e) {
    const k = e.key; if (k === 'ArrowRight' || k === 'd' || k === ' ' || k === 'Enter' || k === 'PageDown') { if ((k === ' ' || k === 'Enter') && e.target.closest?.('button,a')) return false; this.turn(1); return true; } if (k === 'ArrowLeft' || k === 'a' || k === 'PageUp') { this.turn(-1); return true; } if (k === 'Escape') { this.close(); return true; }
    if ((k === 'ArrowDown' || k === 'ArrowUp') && this.root.classList.contains('reading')) { this.scroll(k === 'ArrowDown' ? 90 : -90); return true; } if (!this.chs) return false;
    if (k === 'c' || k === 'Home') { this.contents(); return true; } const c = /^[1-9]$/.test(k) && this.chs[k - 1]; if (c && this.any(c)) { this.goPage(this.start(c)); return true; } return false;
  }
}
