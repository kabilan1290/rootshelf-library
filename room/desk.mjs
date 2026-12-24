/* The librarian's desk: who has the microphone, and when he zips his mouth. Pure logic like hall.mjs: no network and no clock of its own.
   He thinks and speaks through one thing only, the mind: { answer(q), line(name, lang) }. pretend.mjs is a mind for tests, sarvam.mjs is the real one. Nothing in here knows which of the two it has.
   mind.answer({ audio, type, text, lang, last, said }) gives { kind, say, lang, book, voice, type, ms, cost, heard }. kind: 0 an answer, 2 nothing understood, 3 not for a library, 8 abuse */
import { S, key } from './wire.mjs'; import { LANGS, langNo, line } from './lang.mjs'; import { Roam } from './roam.mjs';
export const ST = { IDLE: 0, LISTEN: 1, THINK: 2, TALK: 3, BYE: 4, ZIP: 5, OUT: 6 }, SAY = { ANSWER: 0, BYE: 1, AGAIN: 2, NO: 3, OOPS: 4, HI: 5, INTRO: 6 }, RUDE = 8, HELLO = 9; // RUDE: abuse. He says nothing, takes the microphone back and walks away. // HELLO: he only greeted, so what he heard about the library is answer enough
export const NOMIC = { BUSY: 1, FAR: 2, AGAIN: 3, OUT: 4, MANY: 5, ZIP: 6, DONE: 7 }, END = { NONE: 0, SILENT: 1, LEFT: 2, GAVE: 3, BROKE: 4 };
export const DESK = {
  roam: true,         // he walks about. false: he stays at his books (for tests)
  answers: [2, 3],    // how many he gives before he zips his mouth: drawn anew for each visitor, and never told to any page
  near: 3.2, far: 5,  // m: how close one must be to take the microphone, and how far he may stroll with it
  listen: 22000,      // ms he waits for a question before the microphone goes back
  think: 30000,       // ms for one answer, then he gives up on it
  gone: 3000,         // ms a dropped line keeps the microphone
  misses: 2,          // times in a row he may not understand, before he passes the microphone on
  rest: 6500,         // ms with his mouth zipped before the next one can ask
  again: 45000,       // ms before the same visitor may take it again, when others are in the room
  turns: 6, hour: 3600000, // how often one address may take it in an hour
  daily: true,         // whoever has had his answers gets no more until midnight in India. false: only the pause above
  house: 24,           // questions from one address in a day: a family or a class may come, one person with ten browsers gets no further
  clip: 700000, text: 200, // the longest recording in bytes, the longest typed question in letters
  day: 2000, all: 9000,    // paise: what he may spend in one day, and in his whole life until somebody raises it. 100 paise are a rupee
  most: 340                // letters he may say in one go
};
const dayOf = now => Math.floor((now + 5.5 * 3600000) / 86400000); // days as they are in India
/* what he has spent. Kept by the host, so that a restart doesn't give him new money */
export class Purse {
  constructor(D, was = {}, keep = () => {}) { this.D = D; this.day = was.day || 0; this.spent = was.spent || 0; this.total = was.total || 0; this.dry = was.dry || 0; this.keep = keep; }
  roll(now) { const d = dayOf(now); if (d !== this.day) { this.day = d; this.spent = 0; this.dry = 0; } }
  empty(now) { this.roll(now); return !!this.dry || this.spent >= this.D.day || this.total >= this.D.all; }
  pay(p, now) { if (!p) return; this.roll(now); this.spent += p; this.total += p; this.keep(this.note()); }
  drain(now) { this.roll(now); this.dry = 1; this.keep(this.note()); } // the account itself says that nothing is left
  note() { return { day: this.day, spent: Math.round(this.spent * 100) / 100, total: Math.round(this.total * 100) / 100, dry: this.dry }; }
}
/* who has already had his answers today, so that nobody comes back for more. Kept by the host over reloads and restarts, scrambled with a word that is new every day, and all of it thrown away at midnight in India */
export class Guests {
  constructor(D, keep = () => {}) { this.D = D; this.keep = keep; this.load(); }
  load(was = {}) { this.day = was.day || 0; this.salt = was.salt || ''; this.left = was.left || {}; this.asks = was.asks || {}; this.rude = was.rude || {}; }
  roll(now) { const d = dayOf(now); if (d === this.day) return; this.day = d; this.salt = [...crypto.getRandomValues(new Uint32Array(4))].map(v => v.toString(36)).join(''); this.left = {}; this.asks = {}; this.rude = {}; }
  mix(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of this.salt + '|' + s) { const v = c.codePointAt(0); a = Math.imul(a ^ v, 2654435761); b = Math.imul(b ^ v, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
  /* how many answers he still has: undefined for somebody new, 0 when he has had them all */
  of(who, ip, now) { this.roll(now); if (ip && (this.asks[this.mix(ip)] || 0) >= this.D.house) return 0; return this.left[this.mix(who)]; }
  set(who, n, now) { this.roll(now); this.left[this.mix(who)] = n; this.keep(this.note()); }
  /* abuse costs an answer. The second time in a day, from the same visitor or the same address, is the last */
  abused(who, ip, left, now) { this.roll(now); let n = 0; for (const k of [who, ip && 'at ' + ip]) if (k) { const m = this.mix(k); n = Math.max(n, this.rude[m] = (this.rude[m] || 0) + 1); } const l = n > 1 ? 0 : Math.max(0, left - 1); this.set(who, l, now); return l; }
  asked(ip, now) { if (!ip) return; this.roll(now); const k = this.mix(ip); this.asks[k] = (this.asks[k] || 0) + 1; this.keep(this.note()); }
  note() { return { day: this.day, salt: this.salt, left: this.left, asks: this.asks, rude: this.rude }; }
}
export class Desk {
  constructor(hall, room, mind, purse, D, guests = new Guests(D)) { this.guests = guests; this.mid = false; this.fresh = false; this.hall = hall; this.r = room; this.mind = mind; this.purse = purse; this.D = D; this.st = ST.IDLE; this.who = null; this.left = 0; this.until = 0; this.turn = 0; this.lang = 'en-IN'; this.last = null; this.end = 0; this.clip = null; this.n = Math.floor(Math.random() * 4e9); /* a new start each time, so nobody hears an old recording after a restart */ this.now = 0; this.lastSay = null; this.roam = new Roam(room, b => hall.tell(room, b)); }
  get busy() { return (this.st !== ST.IDLE && this.st !== ST.OUT) || (this.D.roam && this.roam.busy(this.now)); }
  /* a sign of life from a visitor, and somebody who has just come in: he is welcomed once, not again after every reload */
  stir(now) { this.now = Math.max(this.now, now); this.roam.stir(now); }
  came(p, now) { this.stir(now); const met = this.hall.met ||= new Map(), k = p.conn?.ip || '#' + p.t, was = met.get(k); let twin = false; for (const q of this.r.all.values()) if (q !== p && q.conn && q.conn.ip === p.conn?.ip) twin = true; if (met.size > 400) met.delete(met.keys().next().value); met.set(k, now); if (this.D.roam && (twin || !(now - was < this.roam.R.again))) this.roam.came(p); }
  set(st, ms, now, end = 0) { this.st = st; this.until = ms === Infinity ? Infinity : now + ms; this.end = end; this.now = now; this.hall.tell(this.r, this.msg(now)); }
  msg(now) { const b = new Uint8Array(8), left = this.until === Infinity ? 0 : Math.max(0, Math.min(65535, Math.round((this.until - now) / 100))); b[0] = S.DESK; b[1] = this.st; b[2] = this.who?.id || 0; b[3] = 0; /* not even here is a word about how many answers are left */ b[4] = langNo(this.lang); b[5] = this.end; new DataView(b.buffer).setUint16(6, left, true); return b; }
  /* for somebody who comes in while he speaks */
  now_(now) { const dry = this.purse.empty(now); if (this.st === ST.IDLE && dry) this.st = ST.OUT; else if (this.st === ST.OUT && !dry) this.st = ST.IDLE; const a = [this.roam.msg(now), this.msg(now)]; if ((this.st === ST.TALK || this.st === ST.BYE) && this.lastSay) a.push(this.lastSay); return a; }
  no(p, code) { if (p.conn) this.hall.push(p.conn, Uint8Array.of(S.NOMIC, code)); }
  close(p, m) { const q = this.roam.pos(this.now); return Math.hypot(p.x - q.x, p.z - q.z) <= m && Math.abs(p.y) < 1; }
  mic(p, on, now, mark = '') {
    this.now = now;
    if (!on) { if (this.who === p && (this.st === ST.LISTEN || this.st === ST.THINK)) this.free(now, END.GAVE); return; }
    if (this.who === p) return; const who = mark || '#' + p.t, has = this.D.daily ? this.guests.of(who, p.conn?.ip, now) : undefined; if (has === 0 && this.close(p, this.D.far)) return this.no(p, NOMIC.DONE); /* nothing has been heard, and nothing goes anywhere */ if (this.st === ST.OUT && !this.purse.empty(now)) this.set(ST.IDLE, Infinity, now); if (this.st === ST.OUT || this.purse.empty(now)) { if (this.st === ST.IDLE) this.set(ST.OUT, Infinity, now); return this.no(p, NOMIC.OUT); }
    if (this.st === ST.ZIP) return this.no(p, NOMIC.ZIP); if (this.st !== ST.IDLE) return this.no(p, NOMIC.BUSY); if (!this.close(p, this.D.near)) return this.no(p, NOMIC.FAR);
    if (p.deskAt && now - p.deskAt < this.D.again && this.r.here > 1) return this.no(p, NOMIC.AGAIN); const h = this.hall.asked ||= new Map(), k = p.conn?.ip || '#' + p.t, a = (h.get(k) || []).filter(t => now - t < this.D.hour); if (a.length >= this.D.turns) return this.no(p, NOMIC.MANY); a.push(now); h.set(k, a); if (h.size > 400) h.delete(h.keys().next().value);
    this.turn++; this.who = p; this.guest = who; this.fresh = has === undefined; this.left = has || this.D.answers[0] + Math.floor(Math.random() * (this.D.answers[1] - this.D.answers[0] + 1)); this.misses = 0; this.last = null; this.said = []; this.byeP = null; this.lang = 'en-IN'; this.roam.halt(now, p.id); this.set(ST.LISTEN, this.D.listen, now);
  }
  free(now, why) { this.mid = false; this.wake1?.(); this.roam.hold(now, 3500); if (this.who) this.who.deskAt = now; this.turn++; this.who = null; this.left = 0; this.byeP = null; this.set(this.purse.empty(now) ? ST.OUT : ST.IDLE, Infinity, now, why); }
  /* a question, spoken or typed. clock() gives the time when the answer is there. Tells the page of the one who asked how it went; what he says goes to everybody */
  async ask(p, q, clock) {
    let now = clock(); if (this.who !== p || this.st !== ST.LISTEN) return { ok: false, why: 'turn' }; const text = typeof q.text === 'string' ? q.text.replace(/\s+/g, ' ').trim().slice(0, this.D.text) : ''; if (!text && !(q.audio?.byteLength > 0 && q.audio.byteLength <= this.D.clip)) return { ok: false, why: 'clip' };
    const mine = this.turn; this.set(ST.THINK, this.D.think, now); if (this.D.daily) this.guests.asked(p.conn?.ip, now); let a, intro = null;
    /* the first words of somebody new, whatever they are: as soon as his language is known he hears in it what this library is. Those words are ready, and while they are spoken the answer is made */
    const tell = this.fresh && (lang => { if (intro || this.turn !== mine || !lang) return; this.fresh = false; this.lang = lang; intro = this.canned('intro').then(l => { if (this.turn !== mine || this.st !== ST.THINK) return; const t = clock(), ms = this.say(SAY.INTRO, l); this.mid = true; this.set(ST.TALK, ms + (l.voice ? 500 : 250), t); this.hall.wake(); }); }); try { a = await this.mind.answer({ audio: text ? null : q.audio, type: q.type, text, lang: this.lang, last: this.last, said: this.said, tell }); } catch (e) { a = { kind: SAY.OOPS, broke: String(e?.message || e).slice(0, 80), dry: !!e?.dry, cost: e?.cost || 0 }; }
    await intro; if (this.mid && this.turn === mine) await new Promise(r => { this.wake1 = r; });
    now = clock(); this.purse.pay(a.cost || 0, now); if (a.dry) this.purse.drain(now); if (this.turn !== mine || this.st !== ST.THINK) return { ok: false, why: 'late' }; if (a.kind === RUDE) { this.guests.abused(this.guest, p.conn?.ip, this.left, now); this.free(now, END.LEFT); if (this.D.roam) this.roam.shun(p, now); this.hall.wake(); return { ok: false, why: 'rude' }; } if (a.lang) this.lang = a.lang;
    if (a.dry) { this.free(now, END.BROKE); return { ok: false, why: 'dry' }; } if (a.kind === HELLO) { this.misses = 0; this.set(ST.LISTEN, this.D.listen, now); return { ok: true, heard: a.heard || '', lang: this.lang }; }
    if (a.kind === SAY.ANSWER || a.kind === SAY.NO) { this.left--; this.misses = 0; if (this.D.daily) this.guests.set(this.guest, this.left, now); } else if (++this.misses >= this.D.misses) { this.free(now, END.SILENT); return { ok: false, why: 'lost', heard: a.heard || '' }; }
    if (a.kind === SAY.ANSWER) { if (a.book) this.last = a.book; this.said.push(a.book || ''); } else if (!a.say) { const w = { [SAY.AGAIN]: 'again', [SAY.NO]: 'no' }[a.kind] || 'oops', l = await this.canned(w); if (this.turn !== mine || this.st !== ST.THINK) return { ok: false, why: 'late' }; a = { ...a, ...l }; now = clock(); }
    if (!this.left) this.byeP = this.canned('bye'); this.speak(a.kind, a, ST.TALK, now); return { ok: true, heard: a.heard || '', lang: this.lang };
  }
  async canned(name) { let l; try { l = await this.mind.line(name, this.lang); } catch { l = { say: line(name, this.lang, this.mind.books || 0) }; } this.purse.pay(l.cost || 0, this.now); return l; }
  /* hello! His words for it are made once for each language and kept, so a welcome costs nothing after the first */
  async hail(p, now) { const L = LANGS.filter(l => l[3]), lang = L[Math.floor(Math.random() * L.length)][0], mine = this.turn; this.roam.hold(now, 6500); let l = { say: line('hi', lang) }; if (!this.purse.empty(now)) try { l = await this.mind.line('hi', lang); this.purse.pay(l.cost || 0, this.now); } catch (e) { if (e?.dry) this.purse.drain(this.now); } if (this.turn !== mine || (this.st !== ST.IDLE && this.st !== ST.OUT)) return; this.lang = lang; const ms = this.say(SAY.HI, l); this.roam.until = this.now + ms + 900; this.hall.wake(); }
  speak(kind, a, st, now) { const ms = this.say(kind, a); this.set(st, ms + (a.voice?.byteLength ? 700 : 350), now); } // a little air after the last word
  say(kind, a) {
    const say = String(a.say || '').slice(0, this.D.most + 80), t = new TextEncoder().encode(say), b = new Uint8Array(18 + t.length), d = new DataView(b.buffer), voice = a.voice?.byteLength ? 1 : 0, ms = Math.round(Math.min(40000, Math.max(1800, a.ms || 900 + say.length * (LANGS[langNo(this.lang)][3] ? 68 : 85)))); this.n = (this.n % 4e9) + 1; this.clip = voice ? { n: this.n, bytes: a.voice, type: a.type || 'audio/mpeg' } : null;
    b[0] = S.SAY; b[1] = kind; b[2] = langNo(this.lang); b[3] = voice; d.setUint32(4, this.n, true); d.setUint32(8, kind === SAY.ANSWER && a.book ? key(a.book) : 0, true); d.setUint16(12, ms, true); d.setUint16(14, t.length, true); d.setUint16(16, 0, true); b.set(t, 18); this.lastSay = b; this.hall.tell(this.r, b); return ms;
  }
  tick(now) {
    this.now = now; const p = this.who, D = this.D; if (p && this.st !== ST.BYE && this.st !== ST.ZIP) { const here = this.r.all.get(p.id) === p; if (!here || (!p.conn && now - p.gone > D.gone) || (p.conn && (p.hidden || !this.close(p, D.far)))) { if (this.st !== ST.TALK) return this.free(now, END.LEFT); this.left = 0; this.byeP = null; this.skip = true; } }
    if (D.roam && (this.st === ST.IDLE || this.st === ST.OUT)) { const g = this.roam.tick(now); if (g) this.hail(g, now); return; } if (now < this.until) return; if (this.st === ST.LISTEN) return this.free(now, END.SILENT); if (this.st === ST.THINK) return this.free(now, END.BROKE);
    if (this.st === ST.TALK && this.mid) { this.mid = false; if (this.skip) { this.skip = false; return this.free(now, END.LEFT); } this.set(ST.THINK, D.think, now); this.wake1?.(); return; } if (this.st === ST.TALK) { if (this.skip) { this.skip = false; return this.free(now, END.LEFT); } if (this.left > 0) return this.set(ST.LISTEN, D.listen, now); const mine = this.turn; this.until = now + 4000; if (this.byeP) { const P = this.byeP; this.byeP = null; this.st = ST.TALK; P.then(l => { if (this.turn === mine && this.st === ST.TALK) { this.speak(SAY.BYE, l, ST.BYE, Math.max(this.now, now)); this.hall.wake(); } }); return; } return this.speak(SAY.BYE, { say: line('bye', this.lang) }, ST.BYE, now); }
    if (this.st === ST.BYE) { this.who && (this.who.deskAt = now); this.turn++; return this.set(ST.ZIP, D.rest, now); } if (this.st === ST.ZIP) { this.who = null; this.left = 0; this.set(this.purse.empty(now) ? ST.OUT : ST.IDLE, Infinity, now); }
  }
}
