/* The same room on Cloudflare: one Durable Object holds the one room. Nothing is stored on disk but the time of the next check.
   GET /count   how many are in, for the start screen. Asked by every visitor, so the answer is kept for 30 seconds near him and the room itself is asked rarely
   GET /room    the line itself
   POST /ask    a question for the librarian: a recording or a typed line, from the one who has the microphone
   GET /clip    what he just said, as sound
   GET /said/bye/ta-IN.mp3   one of his fixed lines, if it has been made. Nothing is made here, so it costs nothing
   GET /desk    does he really work? The last trial: a question he asked himself aloud, heard and answered. Kept; a failed one is tried again after ten minutes
   POST /owner  the owner shows his pass and gets a token for his device; or a device shows its token, and whoever sits at it is not counted
   His key is a secret of this Worker, SARVAM_API_KEY. Without it the room works as before and he has no desk. LIBRARIAN_DAY and LIBRARIAN_ALL, if set: how many rupees he may spend in a day, and in all. LIBRARIAN_PASS: the owner's pass, a secret too, at least 20 letters. A new one ends every device that knew the old one */
import { DurableObject } from 'cloudflare:workers'; import { Hall } from './hall.mjs'; import { floorPlan } from './floor.mjs'; import { CLOSE, PING, PONG, VERSION } from './wire.mjs'; import { namer } from './links.mjs'; import map from './map.json';
import { Desk, Purse, Guests, DESK } from './desk.mjs'; import { sarvam } from './sarvam.mjs'; import facts from './facts.json';
const PLAN = floorPlan(map), PER_ADDRESS = 4, KEEP = 30, TRIAL = 6; // one more when his voice, his ears or his brief change

export default { async fetch(q, env, ctx) {
  const u = new URL(q.url), origin = q.headers.get('origin'), fine = env.ORIGINS ? env.ORIGINS.split(',') : null, head = { 'access-control-allow-origin': !fine ? '*' : fine.includes(origin) ? origin : fine[0], vary: 'origin', 'content-type': 'application/json' }, room = () => env.ROOM.get(env.ROOM.idFromName('room'), { locationHint: 'apac-se' });
  if (u.pathname === '/count') {
    const k = new Request(u.origin + '/count'), was = await caches.default.match(k); if (was) return new Response(was.body, { headers: { ...head, 'cache-control': 'no-store' } });
    try { const s = JSON.stringify(await room().count()); ctx.waitUntil(caches.default.put(k, new Response(s, { headers: { 'cache-control': 'max-age=' + KEEP } }))); return new Response(s, { headers: { ...head, 'cache-control': 'no-store' } }); } catch { return new Response('{"closed":true}', { status: 503, headers: head }); }
  }
  if (u.pathname === '/desk') { try { return new Response(JSON.stringify((({ ok, why, names, tries, at, spent }) => ({ ok, why, names, tries, at, spent }))(await room().desk())), { headers: { ...head, 'cache-control': 'no-store' } }); } catch { return new Response('{"ok":false}', { status: 503, headers: head }); } }
  const said = /^\/said\/([a-z]+)\/([a-z]+-IN)\.mp3$/.exec(u.pathname); if (said) { try { const c = await room().kept(said[1], said[2]); return c ? new Response(c.bytes, { headers: { 'content-type': c.type, 'cache-control': 'public, max-age=300' } }) : new Response('nothing here', { status: 404 }); } catch { return new Response('closed', { status: 503 }); } }
  if (u.pathname === '/owner') {
    const h = { ...head, 'cache-control': 'no-store' }, say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h }); if (fine && !fine.includes(origin)) return say({ ok: false, why: 'origin' }, 403);
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } }); if (q.method !== 'POST') return say({ ok: false, why: 'method' }, 405);
    let b; try { b = JSON.parse(new TextDecoder().decode(await upTo(q, 600))); } catch {} if (!b || typeof b !== 'object') return say({ ok: false, why: 'what' }, 400); try { return say(await room().owner({ pass: String(b.pass || ''), token: String(b.token || ''), room: String(b.room || '') }, q.headers.get('cf-connecting-ip') || '')); } catch { return say({ ok: false, why: 'closed' }, 503); }
  }
  if (u.pathname === '/ask' || u.pathname === '/clip') {
    const h = { ...head, 'cache-control': 'no-store' }, no = (code, why) => new Response(JSON.stringify({ ok: false, why }), { status: code, headers: h }); if (fine && !fine.includes(origin)) return no(403, 'origin');
    if (u.pathname === '/clip') { if (q.method !== 'GET') return no(405, 'method'); try { const c = await room().clip(+u.searchParams.get('n')); return c ? new Response(c.bytes, { headers: { ...h, 'content-type': c.type } }) : no(404, 'gone'); } catch { return no(503, 'closed'); } }
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, x-token', 'access-control-max-age': '86400' } }); if (q.method !== 'POST') return no(405, 'method');
    const token = q.headers.get('x-token') || '', type = q.headers.get('content-type') || ''; if (!/^[0-9a-f]{16}$/.test(token)) return no(400, 'who'); const typed = type.startsWith('text/plain'); if (!typed && !/^audio\//.test(type)) return no(415, 'clip'); const b = await upTo(q, typed ? 2000 : DESK.clip); if (!b?.byteLength) return no(413, 'clip');
    try { return new Response(JSON.stringify(await room().ask(token, typed ? { text: new TextDecoder().decode(b) } : { audio: b, type: type.slice(0, 60) })), { headers: h }); } catch { return no(503, 'closed'); }
  }
  if (u.pathname !== '/room') return new Response('nothing here', { status: 404 }); if (q.headers.get('upgrade') !== 'websocket') return new Response('a line, please', { status: 426 }); if (fine && !fine.includes(origin)) return new Response('no', { status: 403 });
  try { return await room().fetch(q); } catch { return new Response('closed', { status: 503 }); }
} };

/* the owner's pass never leaves the server and is never kept anywhere: a device gets a number of its own, signed with it */
const hex = b => [...new Uint8Array(b)].map(v => (v + 256).toString(16).slice(1)).join(''), text = s => new TextEncoder().encode(s), sign = async (pass, s) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', text(pass), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), text(s)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return !d; };
/* a body of at most so many bytes, or null. It stops reading there, whatever length the header claims */
async function upTo(q, most) { if (+q.headers.get('content-length') > most || !q.body) return null; const parts = []; let n = 0; for await (const c of q.body) { n += c.byteLength; if (n > most) return null; parts.push(c); } const b = new Uint8Array(n); let o = 0; for (const c of parts) { b.set(c, o); o += c.byteLength; } return b; }

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.hall = new Hall(PLAN, JSON.parse(env.RULES || '{}')); this.hall.books = new Set(map.books); this.hall.vet = env.TEST && env.DNS ? namer({ at: env.DNS }) : namer(); this.hall.wake = p => { if (p?.conn) this.keep(p.conn); this.run(); }; this.timer = null; this.born = Date.now(); this.lines = new Map(); this.came = new Map(); this.alarmAt = Infinity; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    const secret = Object.keys(env).find(k => k.trim().toUpperCase() === 'SARVAM_API_KEY'), API = secret && String(env[secret]).trim(); if (API) { const D = { ...DESK, ...(env.LIBRARIAN_DAY && { day: env.LIBRARIAN_DAY * 100 }), ...(env.LIBRARIAN_ALL && { all: env.LIBRARIAN_ALL * 100 }), ...(env.TEST && JSON.parse(env.DESK || '{}')) }, purse = this.purse = new Purse(D, {}, note => { ctx.storage.put('purse', note).catch(() => {}); }), mind = sarvam({ key: API, facts, store: ctx.storage, later: f => { if (!purse.empty(Date.now())) ctx.waitUntil(f().then(r => purse.pay(r.cost, Date.now())).catch(() => {})); }, ...(env.TEST && env.SARVAM && { base: env.SARVAM }) }); this.mind = mind; this.hall.staff = r => new Desk(this.hall, r, mind, purse, D, guests); const guests = new Guests(D, note => { ctx.storage.put('guests', note).catch(() => {}); }); ctx.blockConcurrencyWhile(async () => { Object.assign(purse, await ctx.storage.get('purse')); guests.load(await ctx.storage.get('guests')); this.guests = guests; this.works = !!((await ctx.storage.get('trial:' + TRIAL)) || (await ctx.storage.get('trial:' + (TRIAL - 1))))?.ok; /* a new trial doesn't send him away while it runs */ }); }
    const now = Date.now(); for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (!a) continue; const c = this.conn(ws, a.ip, now); if (a.p) this.hall.restore(c, a.p, now); } // woken from sleep: the lines are still open, so everybody is put back where he was
  }
  async owner({ pass, token, room }, ip) {
    const own = String(this.env.LIBRARIAN_PASS || '').trim(), p = room && this.hall.byToken.get(room); if (own.length < 20) { if (p) p.boss = false; return { ok: false, why: own ? 'short' : 'unset' }; }
    if (pass) { const now = Date.now(), t = (this.tried ||= new Map()), was = (t.get(ip) || []).filter(x => now - x < 3600000); if (was.length >= 10) return { ok: false, why: 'many' }; if (!same(await sign(own, 'pass'), await sign(pass.trim() || '-', 'pass'))) { was.push(now); t.set(ip, was); if (t.size > 500) t.delete(t.keys().next().value); return { ok: false, why: 'wrong' }; } const id = hex(crypto.getRandomValues(new Uint8Array(8))); return { ok: true, token: id + '.' + (await sign(own, 'device ' + id)).slice(0, 40) }; }
    const [id, sig = ''] = token.split('.'), ok = /^[0-9a-f]{16}$/.test(id) && same((await sign(own, 'device ' + id)).slice(0, 40), sig || '-'); if (p) p.boss = ok; return ok ? { ok } : { ok, why: 'wrong' };
  }
  async ask(token, q) { const a = await this.hall.ask(token, q, () => Date.now()); this.run(); return a; }
  trial() { return this.trying ||= (async () => { if (!this.mind) return { ok: false, why: 'no key', names: Object.keys(this.env).filter(k => /sarvam/i.test(k)) }; const was = await this.ctx.storage.get('trial:' + TRIAL); if (was?.ok) { await this.rehearse(); return was; } if (was && Date.now() - was.at < 600000) return was; const now = Date.now(); if (this.purse.empty(now)) return { ok: false, why: 'purse' }; const { cost, ...t } = await this.mind.trial(); this.purse.pay(cost, now); const r = { ...t, at: now, spent: Math.round(this.purse.total) / 100 }; await this.ctx.storage.put('trial:' + TRIAL, r); this.works = r.ok; return r; })().finally(() => { this.trying = null; }); }
  async desk() { const r = await this.trial(), p = this.purse; if (!p) return r; p.roll(Date.now()); return { ...r, spent: { today: Math.round(p.spent) / 100, all: Math.round(p.total) / 100 } }; } // in rupees, by our own count
  /* once he works, the lines he says again and again are acted ahead of time in the three languages heard most; the others are made when they are first needed */
  async rehearse() { if (this.ready || this.purse.empty(Date.now())) return; const k = 'trial:' + TRIAL, lines = [], jobs = ['ta-IN', 'hi-IN', 'en-IN'].flatMap(l => ['bye', 'intro', 'hi', 'no', 'again', 'oops'].map(n => [n, l])); let n = 0, all = true; const one = async () => { for (let j; (j = jobs.shift());) { if (n >= 9) { all = false; return; } const { cost, ...r } = await this.mind.stage(...j); this.purse.pay(cost, Date.now()); if (r.name) { n++; lines.push(r); } } }; await Promise.all([one(), one(), one()]); this.ready = all; if (n) { const was = await this.ctx.storage.get(k); await this.ctx.storage.put(k, { ...was, lines: [...(was?.lines || []), ...lines], spent: Math.round(this.purse.total) / 100 }); } } // a few at a time: Cloudflare lets one call ask others only fifty times
  async kept(name, lang) { const all = await this.ctx.storage.list({ prefix: `line:${name}:${lang}:` }), l = [...all].sort((a, b) => /pro:/.test(b[0]) - /pro:/.test(a[0]))[0]?.[1]; return l?.voice ? { bytes: l.voice, type: l.type } : null; }
  clip(n) { const c = this.hall.clip(n); return c && { bytes: c.bytes, type: c.type }; }
  count() { this.asked = (this.asked || 0) + 1; if (this.mind && !this.ready) this.ctx.waitUntil(this.trial().catch(() => {})); return this.now(); } // desk: he has proved that he works, so the page may let him in
  now() { return { n: this.hall.taken, max: this.hall.places, v: VERSION, desk: !!this.works }; }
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
  rest() { for (const c of this.lines.values()) if (c.p) this.keep(c); const due = Math.min(this.hall.due, this.guests ? this.guests.due + 60000 : Infinity); if (due < Infinity && (this.alarmAt < Date.now() || due < this.alarmAt - 1000)) { this.alarmAt = due + 500; this.ctx.storage.setAlarm(this.alarmAt); } }
  async alarm() { this.alarmAt = Infinity; if (this.guests && this.guests.due < Date.now()) { this.guests.roll(Date.now()); this.guests.keep(this.guests.note()); } this.hall.sweep(Date.now()); this.run(); }
  peek() { return { ...this.now(), asked: this.asked || 0, people: this.hall.people, stats: this.hall.stats, born: this.born, lines: this.lines.size, timer: !!this.timer, purse: this.purse?.note(), guests: this.guests?.note() }; }
}
