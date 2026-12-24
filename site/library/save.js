/* What a reader who comes back finds again: where they stopped in every book, the chapters and books they have read, the last book,
   the time of day, the sound, Bolt's errand, the place he stood or sat at (on any floor), and whether they have been on the roof. It stays in this browser, and there is nothing in it about the person.
   This is the only file that touches localStorage.

   { v: 3, since, visit: '2026-12-22', last: 'whisper', day, sound, errand: { is, has }, meter, minute, here: { x, y, z, ry, yaw, seat? }, roof,
     books: { whisper: { at: { c: 'whisper-2', p: 5, w?, n: 2, f: 0.25 }, ch: ['whisper', ...], done: true, again: 0 } } }
   A place is the id of a chapter (c) and the page in that chapter (p). For the pages "How it really works" w counts from the first of
   those. So chapters and pages that are added later don't move it. n and f only help to show it before the book is loaded: the number of the
   chapter, and how much of the book lies behind it. again: how often the reader started this book over. since: when everything was last wiped */
const KEY = 'rootshelf.save', OLD = 'rootshelf.world.v2', ASIDE = 'rootshelf.save.broken', V = 3, WAIT = 250;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => typeof v === 'number' && Number.isFinite(v), str = v => typeof v === 'string' && v.length > 0 && v.length < 200, copy = o => JSON.parse(JSON.stringify(o));
const box = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const read = k => { try { return box()?.getItem(k) ?? null; } catch { return null; } }, write = (k, v) => { try { const b = box(); if (!b) return false; b.setItem(k, v); return true; } catch { return false; } }, drop = k => { try { box()?.removeItem(k); } catch {} };
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* from one version to the next, one small step each. A step changes what it must and leaves everything else alone */
const STEPS = {
  // 2: { done: [ids], places: { id: page number or { i, ch } }, day, meter, minute }. i counts all pages of the book; it becomes a chapter and a page once the book is loaded (see settle)
  2: o => { const { done, places, ...rest } = o, books = isObj(rest.books) ? rest.books : {}; for (const id of Array.isArray(done) ? done : []) if (str(id)) (books[id] ||= {}).done = books[id].old = true;
    for (const [id, p] of Object.entries(isObj(places) ? places : {})) { const i = num(p) ? p - 1 : isObj(p) ? [p.i, p.page - 1, p.p - 1].find(num) : null; if (i > 0) { const n = isObj(p) ? [p.ch, p.chapter].find(num) : 0; (books[id] ||= {}).at = n ? { i, n } : { i }; } }
    return { ...rest, v: 3, books }; }
};
const THEN = { whisper: 5, vault: 5 }; // how many chapters a book had when version 2 was in use; every other book had one
const goodAt = a => isObj(a) && ((str(a.c) && num(a.p) && a.p >= 1) || (num(a.i) && a.i > 0));
/* makes sure every known field has the right kind, and says whether something had to be thrown away. Fields it doesn't know stay as they are */
function clean(o) {
  let lost = false; const bad = () => { lost = true; }; if (!isObj(o.books)) { if (o.books !== undefined) bad(); o.books = {}; }
  for (const [id, b] of Object.entries(o.books)) { if (!isObj(b)) { bad(); delete o.books[id]; continue; } if (b.at != null && !goodAt(b.at)) { bad(); delete b.at; } if (b.ch !== undefined) { const g = Array.isArray(b.ch) ? b.ch.filter(str) : []; if (!Array.isArray(b.ch) || g.length !== b.ch.length) bad(); b.ch = [...new Set(g)]; } if (b.done !== undefined && typeof b.done !== 'boolean') { bad(); b.done = !!b.done; } if (b.again !== undefined && !num(b.again)) { bad(); delete b.again; } }
  for (const [k, ok] of [['last', str], ['visit', str], ['since', num], ['day', v => v === 0 || v === 1 || v === 2], ['sound', v => typeof v === 'boolean'], ['errand', e => isObj(e) && ['new', 'asked', 'done'].includes(e.is)], ['meter', v => typeof v === 'boolean'], ['minute', num], ['here', h => isObj(h) && num(h.x) && num(h.y) && num(h.z)], ['roof', v => typeof v === 'boolean']]) if (o[k] !== undefined && !ok(o[k])) { bad(); delete o[k]; }
  return lost;
}
// text to data. A version from the future is read as far as it goes and keeps its number
function parse(raw, from = V) {
  let o; try { o = JSON.parse(raw); } catch { return null; } if (!isObj(o)) return null; let v = num(o.v) ? o.v : from; try { while (v < V) { o = STEPS[v](o); v = o.v; } } catch { return null; } o.v = Math.max(V, v); return { o, lost: clean(o) };
}
// which of two places is further on, in a book that is read for the same time
const depth = a => !a ? -1 : num(a.i) ? (a.n || 0) * 1e4 : (a.n || 1) * 1e4 + a.p;
/* two tabs: what either of them has read counts. The later wipe wins over everything before it */
export function merge(mine, other) {
  if ((mine.since || 0) !== (other.since || 0)) return copy((mine.since || 0) > (other.since || 0) ? mine : other); const o = { ...copy(other), ...copy(mine) }; o.v = Math.max(mine.v, other.v); o.books = {};
  for (const id of new Set([...Object.keys(other.books), ...Object.keys(mine.books)])) { const a = mine.books[id], b = other.books[id]; if (!a || !b) { o.books[id] = copy(a || b); continue; } const q = o.books[id] = { ...copy(b), ...copy(a) }, x = a.again || 0, y = b.again || 0; const at = x !== y ? (x > y ? a.at : b.at) : depth(b.at) > depth(a.at) ? b.at : a.at; if (at) q.at = copy(at); else delete q.at; if (x || y) q.again = Math.max(x, y); const ch = [...new Set([...(b.ch || []), ...(a.ch || [])])]; if (ch.length) q.ch = ch; if (a.done || b.done) q.done = true; }
  const rank = { new: 0, asked: 1, done: 2 }; if (mine.errand && other.errand) o.errand = copy(rank[other.errand.is] > rank[mine.errand.is] ? other.errand : mine.errand); if (other.visit > (mine.visit || '')) o.visit = other.visit; return o;
}

let data, seen = null, timer = 0, dirty = false, works = true; const ears = [];
function load() {
  const raw = read(KEY); seen = raw; data = null; if (raw != null) { const p = parse(raw); if (!p || p.lost) write(ASIDE, raw); data = p?.o || null; } let moved = false;
  if (!data) { const was = read(OLD), p = was != null ? parse(was, 2) : null; if (was != null && (!p || p.lost) && raw == null) write(ASIDE, was); if (p) { data = p.o; moved = true; } } // the old key stays where it is, untouched
  data ||= { v: V, books: {} }; save.back = !!(data.visit || moved || Object.keys(data.books).length); save.was = data.visit || null; data.visit = day(); touch();
}
const touch = () => { dirty = true; if (!timer) timer = setTimeout(flush, WAIT); };
function flush() {
  clearTimeout(timer); timer = 0; if (!dirty) return; dirty = false; const now = read(KEY); if (now !== null && now !== seen) { const p = parse(now); if (p) data = merge(data, p.o); else write(ASIDE, now); } // another tab wrote in between
  const s = JSON.stringify(data); works = write(KEY, s); if (works) seen = s;
}
// the other tab has just written
function heard(e) {
  if (e.key === null) { seen = null; return; } if (e.key !== KEY || e.newValue == null || e.newValue === seen) return; const p = parse(e.newValue); if (!p) return; seen = e.newValue; const m = merge(data, p.o), s = JSON.stringify(m); data = m; if (s !== JSON.stringify(merge(p.o, p.o)) && more(m, p.o)) touch(); ears.forEach(f => f());
}
// does a hold anything that b lacks? Only then is it worth writing again, so two tabs never answer each other for ever
function more(a, b) { if ((a.since || 0) !== (b.since || 0)) return (a.since || 0) > (b.since || 0); return Object.entries(a.books).some(([id, x]) => { const y = b.books[id] || {}; return (x.done && !y.done) || (x.ch || []).some(c => !(y.ch || []).includes(c)) || (x.again || 0) > (y.again || 0) || ((x.again || 0) === (y.again || 0) && depth(x.at) > depth(y.at)); }); }
const book = id => data.books[id] ||= {};

export const save = {
  back: false, was: null, // has this browser been here before, and on which day
  get: k => data[k], set(k, v) { if (JSON.stringify(data[k]) === JSON.stringify(v)) return; data[k] = v; touch(); },
  at: id => data.books[id]?.at || null, done: id => !!data.books[id]?.done, read: id => data.books[id]?.ch || [],
  place(id, at) { const b = book(id); if (at) { b.at = at; data.last = id; } else delete b.at; touch(); },
  again(id) { const b = book(id); delete b.at; b.again = (b.again || 0) + 1; data.last = id; touch(); },
  chapter(id, c) { const b = book(id); if ((b.ch ||= []).includes(c)) return false; b.ch.push(c); touch(); return true; },
  finish(id) { const b = book(id); if (b.done) return false; b.done = true; touch(); return true; },
  open(id) { if (data.last !== id) { data.last = id; touch(); } },
  /* the book is loaded: a place from the old version becomes a chapter and a page. toPlace(i): the place of page i; all: its drawn chapters */
  settle(id, toPlace, all = []) { const b = data.books[id]; if (!b) return; if (num(b.at?.i)) { const p = toPlace(b.at.i); if (p) b.at = p; else delete b.at; touch(); } if (b.old) { delete b.old; b.ch = [...new Set([...(b.ch || []), ...all.slice(0, THEN[id] || 1)])]; touch(); } },
  waiting: () => Object.keys(data.books).filter(id => num(data.books[id].at?.i) || data.books[id].old),
  // every book with a place, the last one first
  places: () => Object.keys(data.books).filter(id => data.books[id].at).sort((a, b) => (b === data.last) - (a === data.last) || depth(data.books[b].at) - depth(data.books[a].at)),
  fresh() { data = { v: V, since: Date.now(), books: {}, visit: day() }; drop(OLD); drop(ASIDE); dirty = true; seen = read(KEY); const s = JSON.stringify(data); works = write(KEY, s); if (works) { seen = s; dirty = false; } clearTimeout(timer); timer = 0; save.back = false; ears.forEach(f => f()); },
  on: f => ears.push(f), flush, get works() { return works; }, get data() { return copy(data); }
};
load();
try { addEventListener('storage', heard); addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); } catch {}
