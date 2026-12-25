/* Where the librarian is and where he goes next. The room decides, so everybody sees him in the same place. Pure logic: the time comes from outside.
   He sits on his two big books with a cat, strolls to a shelf or the window, and goes to whoever comes in to say hello. When nobody stirs he goes home and sits down, and the room can sleep. */
import { SPOTS, STEP, way, along } from './walks.mjs';
export const ROAM = { speed: 1.15, hail: 3.3, /* m from which he says hello */ stay: [7000, 17000], home: [22000, 45000], wake: 30000, /* ms after the last sign of life that he still strolls */ again: 4 * 3600000, /* ms before the same address is welcomed once more */ yield: 1.25 };
const rnd = ([a, b]) => a + Math.random() * (b - a);
export class Roam {
  constructor(room, tell, R = ROAM) { this.r = room; this.tell = tell; this.R = R; this.from = this.to = 0; this.s = 0; this.at = 0; this.go = false; this.goal = 0; this.rest = 0; this.queue = []; this.until = 0; this.let = new Map(); this.awake = 0; }
  get len() { return this.from === this.to ? 0 : way(this.from, this.to).n; }
  dist(now) { return this.go ? Math.min(this.len, this.s + (now - this.at) / 1000 * this.R.speed) : this.s; }
  pos(now) { return along(this.from, this.to, this.dist(now)); }
  get home() { return !this.go && this.from === 0 && this.to === 0; }
  msg(now, who = 0) { const b = new Uint8Array(7); b[0] = 117; b[1] = this.from; b[2] = this.to; b[3] = this.go ? 1 : 0; b[4] = who; new DataView(b.buffer).setUint16(5, Math.round(this.dist(now) * 100), true); return b; }
  /* he stands still now. Not with one foot on his books: then he steps back down */
  halt(now, who) { let s = this.dist(now); if (this.go || this.s) { if (this.from === 0 && s < STEP) s = Math.min(STEP, this.len); if (this.to === 0 && this.from && s > this.len - STEP) s = Math.max(0, this.len - STEP); } this.go = false; this.s = s; this.at = now; this.tell(this.msg(now, who)); }
  walk(to, now) { this.goal = to; const n = this.len, s = this.dist(now); if (this.from !== this.to && s > 0.01 && s < n - 0.01) { /* on the way: on to the end that lies nearer to where he wants to be */ const near = i => i === to ? -1 : way(i, to).n; if (near(this.from) + s < near(this.to) + n - s) { [this.from, this.to] = [this.to, this.from]; this.s = n - s; } else this.s = s; } else { const here = s >= n - 0.01 ? this.to : this.from; if (here === to) { this.from = this.to = here; this.s = 0; this.go = false; return this.tell(this.msg(now)); } this.from = here; this.to = to; this.s = 0; } this.at = now; this.go = true; this.tell(this.msg(now)); }
  /* somebody new came in */
  came(p) { if (!this.queue.includes(p)) this.queue.push(p); }
  stir(now) { this.awake = now + this.R.wake; }
  busy(now) { return this.go || !this.home || this.queue.length > 0 || now < this.awake; }
  /* somebody was foul: he turns away without a word and goes as far from him as he can */
  shun(p, now) { this.queue = this.queue.filter(q => q !== p); this.until = now; this.stir(now); let to = 0, far = -1; for (let i = 1; i < SPOTS.length; i++) { const e = Math.hypot(SPOTS[i][0] - p.x, SPOTS[i][1] - p.z); if (e > far && i !== this.from) { far = e; to = i; } } this.let.set(p, now); this.rest = 0; this.walk(to, now); }
  hold(now, ms) { this.until = Math.max(this.until, now + ms); }
  /* one beat. Says whom he greets now, or nothing */
  tick(now) {
    const R = this.R, here = p => this.r.all.get(p.id) === p && p.conn && !p.away && !p.seat && Math.abs(p.y) < 1; if (now < this.until) return null; const at = this.pos(now);
    if (this.go && this.dist(now) >= this.len - 0.005) { this.from = this.to; this.s = 0; this.go = false; if (this.to !== this.goal) this.walk(this.goal, now); else { this.rest = now + rnd(this.to ? R.stay : R.home); this.tell(this.msg(now)); } return null; }
    while (this.queue.length && this.r.all.get(this.queue[0].id) !== this.queue[0]) this.queue.shift();
    if (this.queue.length) {
      const p = this.queue[0]; p.hailAt ||= now; if (now - p.hailAt > 25000) { this.queue.shift(); return null; } if (!here(p)) { if (this.queue.length > 1) this.queue.push(this.queue.shift()); } else {
        const d = Math.hypot(p.x - at.x, p.z - at.z); if (d < R.hail) { this.queue = this.queue.filter(q => q !== p && !(here(q) && Math.hypot(q.x - at.x, q.z - at.z) < 5)); this.halt(now, p.id); this.rest = Math.max(this.rest, now + 4000); return p; }
        let to = 0, best = 1e9; for (let i = 1; i < SPOTS.length; i++) { const e = Math.hypot(SPOTS[i][0] - p.x, SPOTS[i][1] - p.z); if (e < best) { best = e; to = i; } } if (best > 7) this.queue.shift(); else if (this.goal !== to || (!this.go && (this.to !== to || this.s < this.len - 0.01) && this.from !== to)) this.walk(to, now); else if (!this.go) this.queue.shift(); return null; }
    }
    /* somebody stands in his way or beside it: he stops for a moment, once */
    if (this.go) { const f = along(this.from, this.to, this.dist(now) + 0.7); for (const p of this.r.all.values()) if (here(p) && Math.hypot(p.x - f.x, p.z - f.z) < R.yield && now - (this.let.get(p) || -1e9) > 30000) { this.let.set(p, now); if (this.let.size > 40) this.let.clear(); this.halt(now, p.id); this.hold(now, 2600); this.rest = 0; return null; } return null; }
    const lost = this.from !== this.to; if (now >= this.awake) { if (!this.home) this.walk(0, now); return null; }
    if (lost && now >= this.rest) { this.walk(this.goal, now); return null; } if (!this.rest) this.rest = now + 3000 + Math.random() * 6000; if (now < this.rest) return null;
    let to; do to = this.to && Math.random() < 0.38 ? 0 : 1 + Math.floor(Math.random() * (SPOTS.length - 1)); while (to === this.to); this.walk(to, now); return null;
  }
}
