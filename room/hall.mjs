/* The rooms. Pure logic: no sockets, no timers, no clock of its own. A host (node.mjs, worker.mjs) hands in connections, bytes and the time.
   conn: { send(bytes), close(code), full(): is its line choked } */
import { C, CLEN, S, VERSION, MOVED, PERSON, POINTS, CLOSE, FIRST, LAST, LOOKS, ACTS, HALF, LINKMAX, IDLE, READING, putMove, putPerson, getMove } from './wire.mjs';
import { tidy, NO } from './links.mjs';
export const RULES = {
  cap: 10,            // people in the room. The one number to change
  rooms: 1,           // one shared room; everybody else reads alone
  tick: 100,          // ms between two pictures of the room
  slow: 1000,         // the same for someone under a book or in another tab
  speed: 3.9 * 1.3,   // m/s: the library's run, and some slack
  burst: 2.6,         // m a visitor may catch up in one go after a hiccup of his line
  lost: 2500,         // ms: whoever is still somewhere else after that is simply put there
  reach: 2.6,         // m from the place in front of a seat
  hold: 30000,        // ms a place, a name and a seat wait for someone whose line dropped
  away: 5 * 60000,    // ms in a background tab before the place goes to someone else
  idle: IDLE + 3000,  // ms without a sign of life in an open tab. The page itself lets go at IDLE; this is for pages that don't
  reading: READING + 3000, // with a book open: reading isn't doing nothing, but a forgotten book can't keep a place all day
  rate: 6, stock: 24, // messages a second, and how many may come at once. An honest page sends four at most
  strikes: 60,        // messages over the limit before the line is cut
  wave: 1200,         // ms between two waves, cheers and so on
  near: 2.6,          // m between two people for a high five
  offer: 8000,        // ms a hand stays up, waiting
  linkGap: 4000, links: 10, // ms between two tries at a link, and how many tries one visit has
  votes: 2,           // people at different addresses who report a link before it goes for everyone
};
const rnd = n => Math.floor(Math.random() * n), hex = b => { let s = ''; for (const v of b) s += (v + 256).toString(16).slice(1); return s; };

export class Hall {
  constructor(plan, rules = {}, mark = 0) { this.plan = plan; this.mark = mark; /* which hall this is: the first byte of every token, so a dropped line finds its way back */ this.R = { ...RULES, ...rules }; this.rooms = new Map(); this.byToken = new Map(); this.stats = { in: 0, out: 0, bytesIn: 0, bytesOut: 0, dropped: 0, bad: 0, flood: 0, joins: 0, back: 0, denied: 0, clipped: 0, resync: 0 }; this.vet = async () => NO.AWAY; /* the host gives the real one: is this site known and fit for all? */ this.wake = () => {}; this.staff = null; /* the host gives a function that makes the librarian's desk for a room (desk.mjs). Without it he only stands there */ this.shut = new Set(); /* links reported away, until the room restarts */ }
  get people() { let n = 0; for (const r of this.rooms.values()) n += r.here; return n; }
  /* places taken: those who are here, and those we keep a place for */
  get taken() { let n = 0; for (const r of this.rooms.values()) n += r.all.size; return n; } get places() { return this.R.cap * this.R.rooms; }
  /* the fullest room that still has a place, so that nobody walks into an empty one while others have company */
  pick() { let best = null; for (const r of this.rooms.values()) if (r.all.size < this.R.cap && (!best || r.all.size > best.all.size)) best = r; if (best) return best; if (this.rooms.size >= this.R.rooms) return null; let id = 1; while (this.rooms.has(id)) id++; const r = this.fresh(id); this.rooms.set(id, r); return r; }
  open(conn, now) { conn.p = null; conn.tokens = this.R.stock; conn.at = now; conn.strikes = 0; conn.since = now; }
  /* one message. Anything that is not exactly one of the shapes ends the line */
  message(conn, b, now) {
    const st = this.stats; st.in++; st.bytesIn += b.byteLength;
    conn.tokens = Math.min(this.R.stock, conn.tokens + (now - conn.at) / 1000 * this.R.rate); conn.at = now;
    if (conn.tokens < 1) { st.flood++; if (++conn.strikes > this.R.strikes) this.kick(conn, CLOSE.FLOOD, now); return; } conn.tokens--;
    const op = b.byteLength ? b[0] : 0; if (!(op === C.LINK ? b.byteLength <= 1 + LINKMAX : CLEN[op]?.includes(b.byteLength)) || (op === C.HELLO) === !!conn.p) { st.bad++; return this.kick(conn, CLOSE.BAD, now); }
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength), p = conn.p; if (op === C.HELLO) return this.hello(conn, d, b, now);
    const r = p.room; /* a sign of life is what the visitor does himself: not a book or a tab the page names again after a dropped line (READ, AWAY below). A reader's "still here" doesn't set the librarian walking */ if (op !== C.READ && op !== C.AWAY) p.seen = now; if (op !== C.AWAY) r.desk?.stir?.(now);
    if (op === C.MOVE) { for (let o = 1; o < b.byteLength; o += 8) p.steps.push(getMove(d, o)); while (p.steps.length > POINTS * 3) p.steps.shift(); r.walk.add(p); }
    else if (op === C.SIT) { this.walk(p, now, true); this.sit(p, d.getUint32(1, true)); }
    else if (op === C.WAVE) { const k = b[1]; if (k >= ACTS.length || now - p.waved < this.R.wave) { st.dropped++; return; } p.waved = now; this.tell(r, [S.WAVE, p.id, k]); }
    else if (op === C.READ) { const k = d.getUint32(1, true); if (k === p.book) return; if (k && this.books && !this.books.has(k)) { st.dropped++; return; } p.book = k; p.seen = now; this.tell(r, u8u32(S.READ, p.id, k)); this.quiet(p, !!k || p.hidden, now); }
    else if (op === C.FIVE) this.five(p, b[1], now); else if (op === C.LINK) return this.link(p, b.subarray(1), now); else if (op === C.REPORT) this.report(p, b[1]); else if (op === C.MIC) r.desk?.mic(p, b[1] === 1, now, b.byteLength > 2 ? hex(b.subarray(2)) : '');
    else if (op === C.AWAY) { const h = b[1] === 1; if (!h) p.seen = now; if (h !== p.hidden) { p.hidden = h; p.hiddenAt = now; } this.quiet(p, p.hidden || !!p.book, now); }
  }
  /* a question for the librarian comes on a road of its own, because a recording is too long for the line. The token says whose it is */
  ask(token, q, clock) { const p = this.byToken.get(token); if (p?.conn) p.seen = clock(); return p?.conn && p.room.desk ? p.room.desk.ask(p, q, clock) : Promise.resolve({ ok: false, why: 'who' }); }
  clip(n) { for (const r of this.rooms.values()) if (r.desk?.clip?.n === n) return r.desk.clip; return null; }
  /* a high five takes two: one holds up a hand, the other answers. Then both are told where to stand, face to face on the line between them */
  five(p, id, now) {
    const r = p.room, q = r.all.get(id), R = this.R; if (!q || q === p || !q.conn || q.away || p.away || p.seat || q.seat || now - p.fiveAt < 900 || Math.abs(p.y - q.y) > .4 || Math.hypot(p.x - q.x, p.z - q.z) > R.near) { this.stats.dropped++; return; } p.fiveAt = now;
    if (q.offer !== p.id || now - q.offerAt > R.offer) { p.offer = q.id; p.offerAt = now; this.tell(r, [S.OFFER, p.id, q.id]); return; }
    let dx = q.x - p.x, dz = q.z - p.z; const d = Math.hypot(dx, dz); if (d < .05) { dx = Math.sin(p.ry); dz = Math.cos(p.ry); } else { dx /= d; dz /= d; }
    for (const k of [.5, .35, .65, .2, .8]) { const x = p.x + dx * d * k, z = p.z + dz * d * k, a = { x: x - dx * HALF, z: z - dz * HALF }, b = { x: x + dx * HALF, z: z + dz * HALF }; if (!this.plan.ok(a.x, p.y, a.z) || !this.plan.ok(b.x, q.y, b.z)) continue; const m = new Uint8Array(11), v = new DataView(m.buffer), cm = n => Math.round(n * 100); m[0] = S.FIVE; m[1] = p.id; m[2] = q.id; v.setInt16(3, cm(a.x), true); v.setInt16(5, cm(a.z), true); v.setInt16(7, cm(b.x), true); v.setInt16(9, cm(b.z), true); p.offer = q.offer = 0; q.fiveAt = now; this.tell(r, m); return; }
    this.stats.dropped++;
  }
  /* a portfolio link: the shape first, then the name server. Others hear of it only when both are content */
  link(p, bytes, now) {
    const R = this.R, say = c => { if (p.conn) this.push(p.conn, Uint8Array.of(S.LINKED, c)); }; if (!bytes.length) { p.asking = 0; if (p.link) { p.link = ''; this.tell(p.room, linkMsg(p)); } return say(NO.OK); }
    if (p.barred) return say(NO.BARRED); let text = ''; for (const c of bytes) text += String.fromCharCode(c > 126 ? 0xfffd : c); const t = tidy(text); if (t.url && t.url === p.link) return say(NO.OK); if (now - p.linkAt < R.linkGap || p.linkN >= R.links) return say(NO.SOON); p.linkAt = now; p.linkN++; if (t.no) return say(t.no); if (this.shut.has(t.url)) return say(NO.BARRED);
    const mine = p.asking = p.linkN; return Promise.resolve(this.vet(t.host)).catch(() => NO.AWAY).then(v => { if (p.asking !== mine || p.room.all.get(p.id) !== p) return; p.asking = 0; if (!v) { p.link = t.url; p.votes = []; this.tell(p.room, linkMsg(p)); } say(v); this.wake(p); });
  }
  report(p, id) { const q = p.room.all.get(id); if (!q || q === p || !q.link) { this.stats.dropped++; return; } const who = p.conn.ip || '#' + p.id; if (q.votes.includes(who)) return; q.votes.push(who); if (q.votes.length < this.R.votes) return; if (this.shut.size > 500) this.shut.clear(); this.shut.add(q.link); q.link = ''; q.barred = true; q.votes = []; this.tell(p.room, linkMsg(q)); if (q.conn) this.push(q.conn, Uint8Array.of(S.LINKED, NO.BARRED)); }
  quiet(p, on, now) { if (on === p.away) return; p.away = on; if (on) p.freshSlow = p.room.slowNews.length; else this.sync(p, now); }
  hello(conn, d, b, now) {
    if (b[1] !== VERSION) return this.kick(conn, CLOSE.OLD, now); const t = hex(b.subarray(3, 11)), old = this.byToken.get(t); let p, r;
    if (old) { p = old; r = p.room; if (p.conn) { const c = p.conn; c.p = null; p.conn = null; c.close(CLOSE.IDLE); } else r.here++; this.stats.back++; } // he is back (or came back before we saw him go): same name, same seat
    else {
      r = this.pick(); if (!r) { conn.send(Uint8Array.of(S.FULL)); return this.kick(conn, CLOSE.FULL, now); }
      const tok = crypto.getRandomValues(new Uint8Array(8)); tok[0] = this.mark; let id = r.next; while (r.all.has(id) || !id) id = (id + 1) & 255; r.next = (id + 1) & 255;
      const at = getMove(d, 11), want = d.getUint32(19, true), here = this.plan.ok(at.x, at.y, at.z) ? at : { ...this.plan.door, flags: 0 };
      p = { id, tok, t: hex(tok), look: b[2] % LOOKS, ...this.name(r), x: here.x, y: here.y, z: here.z, ry: here.ry, flags: 0, seat: 0, book: 0, away: false, hidden: false, room: r, waved: -1e9, seen: now, budget: this.R.burst, moveAt: now, steps: [], astray: 0, hiddenAt: 0, ...NEW() };
      r.all.set(id, p); r.here++; this.byToken.set(p.t, p); if (want) this.sit(p, want, true); this.tell(r, person(S.JOIN, p)); this.stats.joins++; p.fresh1 = true;
    }
    p.gone = 0; p.conn = conn; conn.p = p; p.hidden = false; p.steps.length = 0; p.away = !!p.book; this.sync(p, now); if (p.fresh1) { p.fresh1 = false; r.desk?.came?.(p, now); }
  }
  /* what a sleeping host keeps for each open line, and how it puts people back when it wakes */
  note(p) { return { asks: this.asked?.get(p.conn?.ip) || [], deskAt: p.deskAt || 0, r: p.room.id, id: p.id, t: p.t, k: [...p.tok], look: p.look, first: p.first, last: p.last, x: p.x, y: p.y, z: p.z, ry: p.ry, flags: p.flags, seat: p.seat, book: p.book, away: p.away, hidden: p.hidden, hiddenAt: p.hiddenAt, seen: p.seen, link: p.link, barred: p.barred, votes: p.votes, linkN: p.linkN }; }
  restore(conn, a, now) { let r = this.rooms.get(a.r); if (!r) this.rooms.set(a.r, r = this.fresh(a.r)); if (r.all.has(a.id)) return; const p = { id: a.id, t: a.t, tok: Uint8Array.from(a.k), look: a.look, first: a.first, last: a.last, x: a.x, y: a.y, z: a.z, ry: a.ry, flags: a.flags, seat: 0, book: a.book, away: a.away, hidden: a.hidden, room: r, waved: -1e9, seen: a.seen || now, budget: this.R.burst, moveAt: now, gone: 0, conn, steps: [], astray: 0, hiddenAt: a.hiddenAt || now, ...NEW(), link: a.link || '', barred: !!a.barred, votes: a.votes || [], linkN: a.linkN || 0, deskAt: a.deskAt || 0 }; if (a.asks?.length && conn.ip) { const h = this.asked ||= new Map(); h.set(conn.ip, [...new Set([...(h.get(conn.ip) || []), ...a.asks])].sort((x, y) => x - y)); } if (a.seat && !r.seats.has(a.seat)) { p.seat = a.seat; r.seats.set(a.seat, p); } conn.p = p; r.all.set(p.id, p); r.here++; this.byToken.set(p.t, p); }
  fresh(id) { const r = { id, all: new Map(), here: 0, seats: new Map(), next: 1 + rnd(200), walk: new Set(), news: [], slowNews: [], moved: new Set(), slowMoved: new Set(), slowAt: 0, desk: null }; r.desk = this.staff?.(r) || null; return r; }
  name(r) { for (let i = 0; i < 40; i++) { const first = rnd(FIRST.length), last = rnd(LAST.length); let twice = false; for (const q of r.all.values()) if (q.last === last && (q.first === first || i < 20)) twice = true; if (!twice) return { first, last }; } return { first: rnd(FIRST.length), last: rnd(LAST.length) }; }
  /* he says where he is; we go there with him, but never through a floor or faster than legs go. Nothing is sent back: he feels no tug, others see him at an honest pace */
  /* a move brought up to three places. They are played back one a beat, so others see an even walk */
  walk(p, now, all) { const q = p.steps; let n = all ? q.length : q.length > POINTS + 2 ? 2 : 1; while (n-- > 0 && q.length) this.move(p, q.shift(), now); if (!q.length) p.room.walk.delete(p); }
  move(p, m, now) {
    const R = this.R; p.budget = Math.min(R.burst, p.budget + (now - p.moveAt) / 1000 * R.speed); p.moveAt = now; if (!this.plan.ok(m.x, m.y, m.z)) { this.stats.clipped++; return; }
    if (p.seat) this.stand(p); const dx = m.x - p.x, dz = m.z - p.z, dy = m.y - p.y, d = Math.sqrt(dx * dx + dz * dz), up = Math.abs(dy) / 2; let k = 1; const need = Math.max(d, up); if (need > p.budget) { k = p.budget / need; this.stats.clipped++; }
    if (k < 1) { const x = p.x + dx * k, z = p.z + dz * k, y = p.y + dy * k; p.astray ||= now; if (now - p.astray > R.lost) { p.x = m.x; p.y = m.y; p.z = m.z; p.astray = 0; k = 0; } else { if (!this.plan.ok(x, y, z)) { p.budget = 0; return; } p.x = x; p.y = y; p.z = z; } } else { p.x = m.x; p.y = m.y; p.z = m.z; p.astray = 0; } p.budget -= need * k;
    p.ry = m.ry; p.flags = m.flags & 7; p.room.moved.add(p); p.room.slowMoved.add(p);
  }
  sit(p, k, back) {
    const r = p.room; if (!k) return this.stand(p); const s = this.plan.seats.get(k), has = r.seats.get(k); if (has === p) return;
    if (!s || has || (!back && Math.hypot(p.x - s.out.x, p.z - s.out.z) > this.R.reach) || Math.abs(p.y - (s.level || 0)) > 1.6) { this.stats.denied++; if (p.conn) this.push(p.conn, u8u32(S.DENY, p.id, k)); return; }
    if (p.seat) r.seats.delete(p.seat); r.seats.set(k, p); p.seat = k; p.x = s.x; p.y = s.level || 0; p.z = s.z; p.ry = s.ry; p.flags = 0; p.budget = this.R.burst; r.moved.delete(p); r.slowMoved.delete(p); this.tell(r, u8u32(S.SEAT, p.id, k));
  }
  stand(p) { if (!p.seat) return; const s = this.plan.seats.get(p.seat); p.room.seats.delete(p.seat); p.seat = 0; if (s) { p.x = s.out.x; p.z = s.out.z; } this.tell(p.room, u8u32(S.SEAT, p.id, 0)); p.room.moved.add(p); p.room.slowMoved.add(p); }
  close(conn, now, left) { const p = conn.p; if (!p) return; conn.p = null; p.conn = null; p.gone = now; p.room.here--; if (left || !this.R.hold) this.remove(p); } // left: he chose to go, so his place is free at once
  kick(conn, code, now) { this.close(conn, now); conn.close(code); }
  remove(p) { const r = p.room; this.byToken.delete(p.t); r.all.delete(p.id); if (p.seat) r.seats.delete(p.seat); r.moved.delete(p); r.slowMoved.delete(p); r.walk.delete(p); if (!r.all.size) this.rooms.delete(r.id); else this.tell(r, [S.LEAVE, p.id]); }
  tell(r, bytes) { r.news.push(bytes); r.slowNews.push(bytes); }
  /* everything about the room as it is now, for one person. What still waits in the queue is older than this, so he skips it */
  sync(p, now) { const r = p.room, n = r.all.size, b = new Uint8Array(20 + n * PERSON), d = new DataView(b.buffer); b[0] = S.WELCOME; b[1] = VERSION; b[2] = p.id; b[3] = this.R.cap; d.setUint16(4, r.id, true); b.set(p.tok, 6); d.setUint32(14, now >>> 0, true); d.setUint8(18, this.R.tick / 10); b[19] = n; let o = 20; for (const q of r.all.values()) { putPerson(d, o, q); o += PERSON; } p.fresh = r.news.length; p.freshSlow = r.slowNews.length; p.choked = false; const more = []; for (const q of r.all.values()) if (q.link) more.push(linkMsg(q)); if (r.desk) more.push(...r.desk.now_(now)); this.push(p.conn, more.length ? pack([b, ...more], new Set(), now) : b); }
  push(conn, b) { this.stats.out++; this.stats.bytesOut += b.byteLength; conn.send(b); }
  get busy() { for (const r of this.rooms.values()) { if (r.desk?.busy || r.news.length || r.moved.size || r.walk.size) return true; if (r.slowNews.length || r.slowMoved.size) for (const p of r.all.values()) if (p.conn && p.away) return true; } return false; }
  get waiting() { for (const r of this.rooms.values()) if (r.all.size !== r.here) return true; return false; }
  /* one beat: every room makes one packet and hands the same bytes to everybody in it */
  tick(now) {
    for (const r of this.rooms.values()) {
      for (const p of r.walk) this.walk(p, now); if (r.desk?.busy) r.desk.tick(now);
      if (r.news.length || r.moved.size) { const b = pack(r.news, r.moved, now), all = b; for (const p of r.all.values()) { if (!p.conn || p.away) { p.fresh = 0; continue; } if (p.conn.full?.()) { p.choked = true; continue; } if (p.choked) { this.stats.resync++; this.sync(p, now); p.fresh = 0; continue; } this.push(p.conn, p.fresh ? pack(r.news.slice(p.fresh), r.moved, now) : all); p.fresh = 0; } r.news.length = 0; r.moved.clear(); }
      if (now - r.slowAt >= this.R.slow && (r.slowNews.length || r.slowMoved.size)) { r.slowAt = now; let b = null; for (const p of r.all.values()) { const f = p.freshSlow || 0; p.freshSlow = 0; if (!p.conn || !p.away) continue; if (p.conn.full?.()) { p.choked = true; continue; } if (p.choked) { this.stats.resync++; this.sync(p, now); p.freshSlow = 0; continue; } this.push(p.conn, f ? pack(r.slowNews.slice(f), r.slowMoved, now) : b ||= pack(r.slowNews, r.slowMoved, now)); } r.slowNews.length = 0; r.slowMoved.clear(); }
    }
  }
  /* how long he may do nothing */
  still(p) { return p.book ? this.R.reading : this.R.idle; }
  /* let go of those who didn't come back, of those whose tab lies in the background, and of those who left the page open and went out */
  sweep(now) { const R = this.R; for (const r of [...this.rooms.values()]) for (const p of [...r.all.values()]) { if (!p.conn) { if (now - p.gone >= R.hold) this.remove(p); continue; } if (r.desk?.who === p) p.seen = now; /* he talks to the librarian, or waits for the answer */ const code = p.hidden && now - p.hiddenAt >= R.away ? CLOSE.AWAY : now - p.seen >= this.still(p) ? CLOSE.IDLE : 0; if (code) { const c = p.conn; this.close(c, now); this.remove(p); c.close(code); } } }
  /* when the next of these is due, or Infinity: a sleeping host sets one alarm for it */
  get due() { const R = this.R; let t = Infinity; for (const r of this.rooms.values()) for (const p of r.all.values()) t = Math.min(t, !p.conn ? p.gone + R.hold : Math.min(p.seen + this.still(p), p.hidden ? p.hiddenAt + R.away : Infinity)); return t; }
}
const NEW = () => ({ offer: 0, offerAt: -1e9, fiveAt: -1e9, link: '', linkAt: -1e9, linkN: 0, asking: 0, barred: false, votes: [] });
function linkMsg(p) { const n = p.link.length, b = new Uint8Array(3 + n); b[0] = S.LINK; b[1] = p.id; b[2] = n; for (let i = 0; i < n; i++) b[3 + i] = p.link.charCodeAt(i); return b; }
function u8u32(op, id, k) { const b = new Uint8Array(6); b[0] = op; b[1] = id; new DataView(b.buffer).setUint32(2, k, true); return b; }
function person(op, p) { const b = new Uint8Array(1 + PERSON); b[0] = op; putPerson(new DataView(b.buffer), 1, p); return b; }
function pack(news, moved, now) { let n = 0; for (const x of news) n += x.length; const m = moved.size, b = new Uint8Array(n + (m ? 6 + m * MOVED : 0)); let o = 0; for (const x of news) { b.set(x, o); o += x.length; } if (m) { const d = new DataView(b.buffer); b[o] = S.SNAP; d.setUint32(o + 1, now >>> 0, true); b[o + 5] = m; o += 6; for (const p of moved) { b[o] = p.id; putMove(d, o + 1, p); o += MOVED; } } return b; }
