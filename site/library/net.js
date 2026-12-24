/* The room's line to other people. It knows nothing about three.js and nothing about the page.
   const net = company({ connect: socket('wss://...'), wave, news }); net.me(x, y, z, ry, flags) every frame; for (const p of net.people(now)) draw(p).
   connect(h) opens one line and returns { send(bytes), close() }; it calls h.open(), h.data(bytes), h.shut(code). Any other way of joining people can be plugged in there.
   If the line never opens, net.people() is empty and the library is as it was. */
import { C, S, F, VERSION, POINTS, STEP, MOVED, PERSON, CLOSE, PING, FIRST, LAST, ACTS, HALF, LINKMAX, IDLE, READING, ASK, key, putMove, getMove, getPerson } from './wire.js';
export { F, key, ACTS, HALF, LINKMAX, IDLE, READING, ASK };
export const socket = (url, WS = globalThis.WebSocket, quiet = 45000) => h => {
  const w = new WS(h.hall ? `${url}?h=${h.hall}` : url); w.binaryType = 'arraybuffer'; let last = Date.now(), over = false; const end = code => { if (over) return; over = true; clearInterval(beat); h.shut(code); };
  const beat = setInterval(() => { if (Date.now() - last > quiet) { end(4998); try { w.close(); } catch {} } else if (w.readyState === 1) w.send(PING); }, quiet / 3); // a line that has gone silent is dead, even when the browser hasn't noticed
  w.onopen = () => { last = Date.now(); if (!over) h.open(); }; w.onmessage = e => { last = Date.now(); if (!over && typeof e.data !== 'string') h.data(new Uint8Array(e.data)); }; w.onclose = e => end(e.code); w.onerror = () => {};
  return { send: b => { if (!over && w.readyState === 1 && w.bufferedAmount < 4096) { w.send(b); return true; } return false; }, close: () => { over = true; clearInterval(beat); w.close(1000); } };
};

const memory = { get: () => { try { return sessionStorage.getItem('rootshelf.room') || ''; } catch { return ''; } }, set: s => { try { sessionStorage.setItem('rootshelf.room', s); } catch {} } }; // a random number for this tab only, so a dropped line brings back the same name and seat. Gone when the tab closes
/* the server has looked at it, and the page looks once more: https, a plain name, nothing hidden in it */
const safe = s => { try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password && !u.port && /^[a-z0-9.-]+\.[a-z]+$/.test(u.hostname) && !u.search && !u.hash ? u : null; } catch { return null; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function company({ connect, clock = () => performance.now(), look = Math.floor(Math.random() * 12), store = memory, on = {}, wait = 1000, random = Math.random, timer = setTimeout } = {}) {
  const all = new Map(), my = { x: 0, y: 0, z: 0, ry: 0, flags: 0, seat: 0, book: 0, hidden: false, link: '', shown: '' }, sent = { x: 1e9, y: 0, z: 0, ry: 0, flags: 0, at: -1e9, still: true }, steps = []; let mark = '', since = 0, line = null, up = false, tries = 0, id = 0, room = 0, stopped = false, asked = null, lag = null, jitter = 0, tick = 100, began = false, been = false, missed = 0;
  const st = { in: 0, out: 0, bytesIn: 0, bytesOut: 0, drops: 0 }, put = b => { if (!up || !line.send(b)) return false; st.out++; st.bytesOut += b.length; return true; }, u32 = (op, k) => { const b = new Uint8Array(5); b[0] = op; new DataView(b.buffer).setUint32(1, k, true); return b; };
  function open() {
    if (stopped) return; const h = { hall: store.get().slice(0, 2), open() { up = true; const b = new Uint8Array(23), d = new DataView(b.buffer), t = store.get(); b[0] = C.HELLO; b[1] = VERSION; b[2] = look; if (/^[0-9a-f]{16}$/.test(t)) for (let i = 0; i < 8; i++) b[3 + i] = parseInt(t.slice(i * 2, i * 2 + 2), 16); putMove(d, 11, my); d.setUint32(19, my.seat, true); put(b); }, data: read,
      shut(code) { if (line !== mine) return; const was = !!id; up = false; steps.length = 0; line = null; id = 0; all.clear(); settle(false); st.drops++; on.state?.('alone', code); const why = { [CLOSE.FULL]: 'full', [CLOSE.AWAY]: 'away', [CLOSE.IDLE]: 'idle', [CLOSE.OLD]: 'old', [CLOSE.BAD]: 'closed', [CLOSE.ORIGIN]: 'closed', [CLOSE.FLOOD]: 'closed' }[code]; if (was) been = true; if (why || (!was && ++missed > (been ? 6 : 2))) { stopped = true; began = false; on.out?.(why || 'closed'); return; } again(); } };
    const mine = {}; line = mine; try { Object.assign(mine, connect(h)); } catch { h.shut(0); }
  }
  // the first try comes soon, later ones ever further apart, each at a random moment, so a restarted server isn't stormed
  function again(least = 0) { const most = Math.min(60000, wait * 2 ** Math.min(tries++, 6)); timer(open, least + most * (0.2 + 0.8 * random())); }
  // here: he stands exactly here now, whatever was noted before
  function flush(here) { if (here) { if (steps.length >= POINTS) steps.shift(); steps.push(my); } const b = new Uint8Array(1 + steps.length * 8), d = new DataView(b.buffer); b[0] = C.MOVE; steps.forEach((p, i) => putMove(d, 1 + i * 8, p)); steps.length = 0; put(b); }
  const wish = s => { const b = new Uint8Array(1 + s.length); b[0] = C.LINK; for (let i = 0; i < s.length; i++) b[1 + i] = s.charCodeAt(i) > 126 ? 127 : s.charCodeAt(i); return put(b); };
  const settle = ok => { const a = asked; asked = null; a?.(ok); };
  function person(p) { const q = { id: p.id, look: p.look, name: `${FIRST[p.first] || 'Quiet'} ${LAST[p.last] || 'Fox'}`, seat: p.seat, book: p.book, x: p.x, y: p.y, z: p.z, ry: p.ry, flags: p.flags, speed: 0, vy: 0, link: '', site: '', s: [{ t: -1e9, x: p.x, y: p.y, z: p.z, ry: p.ry, flags: p.flags }] }; all.set(p.id, q); return q; }
  function read(b) {
    st.in++; st.bytesIn += b.length; const d = new DataView(b.buffer, b.byteOffset, b.length), now = clock(); let o = 0;
    while (o < b.length) {
      const op = b[o]; if (op === S.WELCOME) {
        const was = new Map(all); all.clear(); id = b[o + 2]; room = d.getUint16(o + 4, true); let t = ''; for (let i = 0; i < 8; i++) t += (b[o + 6 + i] + 256).toString(16).slice(1); store.set(mark = t); heard(d.getUint32(o + 14, true), now); tick = b[o + 18] * 10; const n = b[o + 19]; o += 20;
        for (let i = 0; i < n; i++, o += PERSON) { const p = getPerson(d, o); if (p.id === id) { api.name = `${FIRST[p.first]} ${LAST[p.last]}`; if (my.seat && p.seat !== my.seat) { my.seat = 0; on.stand?.(); } continue; } const w = was.get(p.id), q = person(p); if (w) { q.s = w.s; q.s.push({ ...q.s[0], t: d.getUint32(o - 20 - i * PERSON + 14, true), x: p.x, y: p.y, z: p.z, ry: p.ry, flags: p.flags }); } }
        tries = missed = 0; if (my.book) put(u32(C.READ, my.book)); if (my.hidden) put(Uint8Array.of(C.AWAY, 1)); sent.at = -1e9; on.state?.('together', room); on.people?.(all.size);
      } else if (op === S.SNAP) { const t = d.getUint32(o + 1, true), n = b[o + 5]; heard(t, now); o += 6; for (let i = 0; i < n; i++, o += MOVED) { const q = all.get(b[o]); if (!q) continue; const m = getMove(d, o + 1), last = q.s[q.s.length - 1]; if (t - last.t > tick * 2.5) q.s.push({ ...last, t: t - tick }); /* he stood still in between */ m.t = t; q.s.push(m); if (q.s.length > 24) q.s.shift(); } }
      else if (op === S.JOIN) { const p = getPerson(d, o + 1); o += 1 + PERSON; if (p.id !== id) { const q = person(p); on.join?.(q); on.people?.(all.size); } }
      else if (op === S.LEAVE) { const q = all.get(b[o + 1]); o += 2; if (q) { all.delete(q.id); on.leave?.(q); on.people?.(all.size); } }
      else if (op === S.SEAT) { const k = d.getUint32(o + 2, true), who = b[o + 1]; o += 6; if (who === id) { if (k && asked) { my.seat = k; settle(true); } } else { const q = all.get(who); if (q) { q.seat = k; on.seat?.(q); } } }
      else if (op === S.DENY) { o += 6; settle(false); } else if (op === S.WAVE) { const q = all.get(b[o + 1]); if (q) on.wave?.(q, b[o + 2]); o += 3; } else if (op === S.READ) { const q = all.get(b[o + 1]); if (q) { q.book = d.getUint32(o + 2, true); on.read?.(q); } o += 6; }
      else if (op === S.OFFER) { on.offer?.(b[o + 1], b[o + 2]); o += 3; } else if (op === S.FIVE) { const cm = i => d.getInt16(o + i, true) / 100; on.five?.({ id: b[o + 1], x: cm(3), z: cm(5) }, { id: b[o + 2], x: cm(7), z: cm(9) }); o += 11; }
      else if (op === S.LINK) { const n = b[o + 2], q = all.get(b[o + 1]); let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(b[o + 3 + i]); o += 3 + n; if (q) { const u = safe(s); q.link = u ? u.href : ''; q.site = u ? u.hostname : ''; on.link?.(q); } else if (b[o - 2 - n] === id) { my.shown = n ? s : ''; on.link?.(null); } }
      else if (op === S.DESK) { on.desk?.({ st: b[o + 1], who: b[o + 2], lang: b[o + 4], end: b[o + 5], ms: d.getUint16(o + 6, true) * 100 }); o += 8; } else if (op === S.SAY) { const n = d.getUint16(o + 14, true); on.said?.({ kind: b[o + 1], lang: b[o + 2], voice: !!b[o + 3], n: d.getUint32(o + 4, true), book: d.getUint32(o + 8, true), ms: d.getUint16(o + 12, true), text: new TextDecoder().decode(b.subarray(o + 18, o + 18 + n)) }); o += 18 + n; } else if (op === S.NOMIC) { on.nomic?.(b[o + 1]); o += 2; }
      else if (op === S.WALK) { on.walk?.({ from: b[o + 1], to: b[o + 2], go: b[o + 3] === 1, who: b[o + 4], s: d.getUint16(o + 5, true) / 100 }); o += 7; } else if (op === S.LINKED) { const c = b[o + 1]; o += 2; if (c && c !== 11 && c !== 12) my.link = ''; on.linked?.(c); } else return; // a newer server's word: leave the rest
    }
  }
  /* how far behind the server's clock we draw: two beats, and more on a line that comes in bursts */
  function heard(t, now) { const l = now - t; if (lag === null || Math.abs(l - lag) > 5000) { lag = l; jitter = 0; return; } if (l < lag) lag = l; else lag += Math.min(l - lag, 5) * 0.004; const over = l - lag; jitter = over > jitter ? over : jitter + (over - jitter) * 0.02; }
  const api = {
    st, name: '', get id() { return id; }, get link() { return my.shown || ''; }, five(who) { put(Uint8Array.of(C.FIVE, who)); }, report(who) { put(Uint8Array.of(C.REPORT, who)); }, /* The librarian's microphone: take it, or give it back. token: what a question is signed with (talk.js) */ mic(yes, mark = '') { const m = /^[0-9a-f]{16}$/.test(mark) ? mark.match(/../g).map(h => parseInt(h, 16)) : []; return put(Uint8Array.of(C.MIC, yes ? 1 : 0, ...(yes ? m : []))); }, get token() { return mark; },
    /* a link others may open. The server has the last word; after a dropped line the page asks again */
    show(s) { my.link = s.slice(0, LINKMAX); return wish(my.link); }, all: () => all.values(), get size() { return all.size; }, get room() { return room; }, get together() { return up && !!id; }, get seat() { return my.seat; }, get behind() { return tick * 1.6 + Math.min(jitter, 600); },
    start() { if (began && !stopped) return; began = true; stopped = been = false; missed = tries = 0; open(); }, stop() { stopped = true; steps.length = 0; store.set(''); my.seat = 0; my.link = my.shown = ''; const l = line; line = null; up = false; id = 0; all.clear(); settle(false); l?.close?.(); },
    /* call it every frame. It notes his place ten times a second while something changes, and sends three places together, or what there is when he comes to rest */
    me(x, y, z, ry, flags = 0) {
      my.x = x; my.y = y; my.z = z; my.ry = ry; my.flags = flags; if (!up || !id || my.seat || asked) return; const now = clock(), still = Math.abs(x - sent.x) + Math.abs(y - sent.y) + Math.abs(z - sent.z) < 0.015 && Math.abs(wrap(ry - sent.ry)) < 0.04 && flags === sent.flags;
      if (!still && now - sent.at >= STEP - 3) { steps.push({ x, y, z, ry, flags }); if (steps.length === 1) since = now; sent.x = x; sent.y = y; sent.z = z; sent.ry = ry; sent.flags = flags; sent.at = now - sent.at < STEP * 1.5 ? sent.at + STEP : now; }
      if (steps.length && (steps.length >= POINTS || now - since > STEP * POINTS - 10)) flush();
    },
    /* a seat: true when it is his. Alone, every seat is free */
    sit(seatId) { const k = key(seatId); if (!up || !id) { my.seat = k; return Promise.resolve(true); } if (asked) return Promise.resolve(false); return new Promise(ok => { flush(true); let done = false; asked = v => { if (!done) { done = true; ok(v); } }; if (!put(u32(C.SIT, k))) return settle(false); const a = asked; timer(() => { if (asked === a) settle(false); }, 4000); }); },
    stand() { if (!my.seat) return; my.seat = 0; put(u32(C.SIT, 0)); sent.x = 1e9; steps.length = 0; }, taken(seatId) { const k = key(seatId); for (const q of all.values()) if (q.seat === k) return q; return null; },
    wave(kind = 0) { put(Uint8Array.of(C.WAVE, kind)); }, read(bookId) { const k = key(bookId); if (k === my.book) return; my.book = k; put(u32(C.READ, k)); }, /* still here: he did something the room can't see, such as turning a page */ here() { return !!(up && id && !my.hidden && put(Uint8Array.of(C.AWAY, 0))); }, away(is) { if (is === my.hidden) return; my.hidden = is; put(Uint8Array.of(C.AWAY, is ? 1 : 0)); },
    /* everyone else, where to draw him now */
    people(now = clock()) {
      const t = now - (lag || 0) - api.behind; for (const q of all.values()) {
        const s = q.s; while (s.length > 2 && s[1].t <= t) s.shift(); const a = s[0], b = s[1]; if (!b || t <= a.t) { const e = b ? a : a; q.x = e.x; q.y = e.y; q.z = e.z; q.ry = e.ry; q.flags = e.flags; q.speed = 0; q.vy = 0; continue; }
        const T = Math.max(1, b.t - a.t), k = clamp((t - a.t) / T, 0, 1), far = Math.hypot(b.x - a.x, b.z - a.z); if (far > 4) { q.x = b.x; q.y = b.y; q.z = b.z; } else { const c = s[2]; let mx = (b.x - a.x), mz = (b.z - a.z), nx = mx, nz = mz; if (a.vx !== undefined) { mx = a.vx * T; mz = a.vz * T; } if (c && c.t - b.t < T * 2.5) { nx = (c.x - a.x) / (c.t - a.t) * T; nz = (c.z - a.z) / (c.t - a.t) * T; } b.vx = nx / T; b.vz = nz / T; const k2 = k * k, k3 = k2 * k, h1 = k3 - 2 * k2 + k, h2 = 3 * k2 - 2 * k3, h3 = k3 - k2; q.x = a.x + (b.x - a.x) * h2 + mx * h1 + nx * h3; q.z = a.z + (b.z - a.z) * h2 + mz * h1 + nz * h3; q.y = a.y + (b.y - a.y) * k; }
        q.ry = a.ry + wrap(b.ry - a.ry) * k; q.flags = k < 0.5 ? a.flags : b.flags; q.vy = (b.y - a.y) / T * 1000; q.speed = k < 1 ? far / T * 1000 : 0; } return all.values(); }
  };
  return api;
}
