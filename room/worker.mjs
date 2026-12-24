/* The same room on Cloudflare: one Durable Object holds the one room. Nothing is stored on disk but the time of the next check.
   GET /count   how many are in, for the start screen. Asked by every visitor, so the answer is kept for 30 seconds near him and the room itself is asked rarely
   GET /room    the line itself */
import { DurableObject } from 'cloudflare:workers'; import { Hall } from './hall.mjs'; import { floorPlan } from './floor.mjs'; import { CLOSE, PING, PONG, VERSION } from './wire.mjs'; import { namer } from './links.mjs'; import map from './map.json';
const PLAN = floorPlan(map), PER_ADDRESS = 4, KEEP = 30;

export default { async fetch(q, env, ctx) {
  const u = new URL(q.url), origin = q.headers.get('origin'), fine = env.ORIGINS ? env.ORIGINS.split(',') : null, head = { 'access-control-allow-origin': !fine ? '*' : fine.includes(origin) ? origin : fine[0], vary: 'origin', 'content-type': 'application/json' }, room = () => env.ROOM.get(env.ROOM.idFromName('room'), { locationHint: 'apac-se' });
  if (u.pathname === '/count') {
    const k = new Request(u.origin + '/count'), was = await caches.default.match(k); if (was) return new Response(was.body, { headers: { ...head, 'cache-control': 'no-store' } });
    try { const s = JSON.stringify(await room().count()); ctx.waitUntil(caches.default.put(k, new Response(s, { headers: { 'cache-control': 'max-age=' + KEEP } }))); return new Response(s, { headers: { ...head, 'cache-control': 'no-store' } }); } catch { return new Response('{"closed":true}', { status: 503, headers: head }); }
  }
  if (u.pathname !== '/room') return new Response('nothing here', { status: 404 }); if (q.headers.get('upgrade') !== 'websocket') return new Response('a line, please', { status: 426 }); if (fine && !fine.includes(origin)) return new Response('no', { status: 403 });
  try { return await room().fetch(q); } catch { return new Response('closed', { status: 503 }); }
} };

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.hall = new Hall(PLAN, JSON.parse(env.RULES || '{}')); this.hall.books = new Set(map.books); this.hall.vet = env.TEST && env.DNS ? namer({ at: env.DNS }) : namer(); this.hall.wake = p => { if (p.conn) this.keep(p.conn); this.run(); }; this.timer = null; this.born = Date.now(); this.lines = new Map(); this.came = new Map(); this.alarmAt = Infinity; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    const now = Date.now(); for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (!a) continue; const c = this.conn(ws, a.ip, now); if (a.p) this.hall.restore(c, a.p, now); } // woken from sleep: the lines are still open, so everybody is put back where he was
  }
  count() { this.asked = (this.asked || 0) + 1; return this.now(); }
  now() { return { n: this.hall.taken, max: this.hall.places, v: VERSION }; }
  conn(ws, ip, now) { const c = { ip, ws, send: b => { try { ws.send(b); } catch {} }, close: code => { try { ws.close(code); } catch {} } }; this.hall.open(c, now); this.lines.set(ws, c); return c; }
  async fetch(q) {
    const ip = q.headers.get('cf-connecting-ip') || '', now = Date.now(); let same = 0; for (const c of this.lines.values()) if (c.ip === ip) same++; for (const [k, a] of this.came) if (now - a.at > 60000) this.came.delete(k); const a = this.came.get(ip) || { n: 0, at: now }; a.n++; this.came.set(ip, a); if (!this.env.TEST && ip && (same >= PER_ADDRESS || a.n > 20)) return new Response('too many', { status: 429 });
    const { 0: x, 1: y } = new WebSocketPair(); this.ctx.acceptWebSocket(y); y.serializeAttachment({ ip }); this.conn(y, ip, now); setTimeout(() => { const c = this.lines.get(y); if (c && !c.p) { this.lines.delete(y); c.close(CLOSE.BAD); } }, 5000); return new Response(null, { status: 101, webSocket: x });
  }
  webSocketMessage(ws, m) { const now = Date.now(), c = this.lines.get(ws); if (!c) return ws.close(CLOSE.BAD); if (typeof m === 'string') return this.hall.kick(c, CLOSE.BAD, now); const had = !!c.p; const more = this.hall.message(c, new Uint8Array(m), now); if (!had && c.p) this.keep(c); this.run(); return more; }
  webSocketClose(ws, code) { const c = this.lines.get(ws); this.lines.delete(ws); if (c) this.hall.close(c, Date.now(), code === 1000); this.run(); }
  webSocketError(ws) { this.webSocketClose(ws, 1006); }
  keep(c) { try { c.ws.serializeAttachment({ ip: c.ip, p: c.p ? this.hall.note(c.p) : null }); } catch {} }
  /* the beat only runs while something happens. When all sit and read there is no timer, so the room can sleep */
  run() { if (this.timer) return; if (this.hall.busy) { this.timer = setTimeout(() => { this.timer = null; this.hall.tick(Date.now()); this.run(); }, this.hall.R.tick); return; } if (this.hall.waiting) { this.timer = setTimeout(() => { this.timer = null; this.hall.sweep(Date.now()); this.run(); }, 1000); return; } this.rest(); }
  rest() { for (const c of this.lines.values()) if (c.p) this.keep(c); const due = this.hall.due; if (due < Infinity && (this.alarmAt < Date.now() || due < this.alarmAt - 1000)) { this.alarmAt = due + 500; this.ctx.storage.setAlarm(this.alarmAt); } }
  async alarm() { this.alarmAt = Infinity; this.hall.sweep(Date.now()); this.run(); }
  peek() { return { ...this.now(), asked: this.asked || 0, people: this.hall.people, stats: this.hall.stats, born: this.born, lines: this.lines.size, timer: !!this.timer }; }
}
