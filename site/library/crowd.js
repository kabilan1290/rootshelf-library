/* Draws the other people. The figures are the library's own hoodie person in twelve colours; net.js says where each one is.
   const c = crowd({ scene, lib, ... }); each frame: c.draw(net.people(now), t, dt, cam)
   lib: what it borrows from the library: { player, live, seatKind, slide, reach, fx } from motion.js, Kit from look.js, book from people.js
   The nearest `full` are drawn like the player, the rest as plain figures of about 1,000 triangles. Only those close by move on every frame. */
export const LOOKS = [['#3F63D8', 'curtain', '#2B2A3A'], ['#2FA56B', 'swept', '#5A3428'], ['#F0A93A', 'bob', '#1D2B52'], ['#8A5BD6', 'spiky', '#3A2F5A'], ['#2C8291', 'curly', '#2A2030'], ['#E0679A', 'long', '#7B3F2A'], ['#6B7A8F', 'swept', '#D8C39A'], ['#C8553D', 'bun', '#3A1C1E'], ['#4F9468', 'curtain', '#8A4A2A'], ['#B98A2E', 'curly', '#4A2A20'], ['#5A6BC0', 'bob', '#C98A56'], ['#A84F7D', 'spiky', '#22202E']];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), sm = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* someone far off: the same colours, hair of the same kind, and a face */
function plain(Kit, look) {
  const [red, style, hair] = LOOKS[look % LOOKS.length], INK = '#2A1C2C', SKIN = '#F2C3A0', DARK = '#2E2C40';
  const H = new Kit(); H.ball(.17, SKIN, 0, 1.1, .012, [1, 1.08, 1], 12); const tall = style === 'long' ? 1.12 : 1; H.ball(.186, hair, 0, 1.15, -.036, [1.04, tall, 1], 12); H.ball(.17, hair, 0, 1.225, .012, [1.02, .55, 1], 11); // the hair, and its front edge over the brow
  if (style === 'bun') H.ball(.075, hair, 0, 1.36, -.07, 1, 9); if (style === 'long') H.ball(.15, hair, 0, .95, -.11, [1.05, 1.5, .55], 10); if (style === 'bob' || style === 'curtain') for (const s of [-1, 1]) H.ball(.07, hair, s * .152, 1.08, .0, [.6, 1.5, 1.1], 8);
  if (style === 'curly') for (let i = 0; i < 6; i++) H.ball(.07, hair, Math.sin(i * 1.05) * .14, 1.27, Math.cos(i * 1.05) * .12 - .02, 1, 7); if (style === 'spiky') for (let i = 0; i < 5; i++) H.cyl(.002, .055, .13, hair, Math.sin(i * 1.26) * .1, 1.33, Math.cos(i * 1.26) * .08 - .03, 6, Math.cos(i * 1.26) * .7, -Math.sin(i * 1.26) * .7);
  for (const s of [-1, 1]) { H.ball(.024, INK, s * .062, 1.095, .172, [.85, 1.45, .45], 8, s * .3); H.ball(.0085, '#FFFFFF', s * .062 + .008, 1.112, .184, [1, 1, .5], 6); H.box(.05, .011, .01, INK, s * .064, 1.152, .172, s * .32, 0, s * -.1); } H.box(.036, .009, .008, '#8E3B3B', 0, 1.022, .172); // eyes, a glint, brows, mouth
  const b = new Kit(); b.cyl(.13, .19, .42, red, 0, .66, 0, 10).ball(.15, red, 0, .9, -.07, [1.25, .55, .95], 9).ball(.012, '#FFFFFF', -.03, .84, .135, 1, 5).ball(.012, '#FFFFFF', .03, .84, .135, 1, 5);
  const limb = (fn, x, y) => { const k = new Kit(); fn(k); const m = k.mesh(); m.position.set(x, y, 0); return m; }, arm = s => limb(k => k.cyl(.05, .042, .34, red, 0, -.17, 0, 7).ball(.045, SKIN, 0, -.36, 0, 1, 7), s * .165, .84), leg = s => limb(k => k.cyl(.062, .05, .4, DARK, 0, -.2, 0, 7).ball(.07, '#F4EFE3', 0, -.41, .035, [.9, .6, 1.5], 7), s * .085, .46);
  const root = b.mesh(), head = H.mesh(), arms = [arm(-1), arm(1)], legs = [leg(-1), leg(1)]; root.add(head, ...arms, ...legs); let a = 0, w = 9;
  return { root, wave() { w = 0; }, pose(t, dt, speed, air, seat) { // seat: 0 standing to 1 sitting
      a += dt * speed * 4.2; w += dt; const k = Math.min(1, speed / 1.5) * .55, s = Math.sin(a) * k, up = w < 1.8 ? sm(0, .25, w) * (1 - sm(1.45, 1.8, w)) : 0; legs[0].rotation.x = (air ? -.5 : s) * (1 - seat) - 1.45 * seat; legs[1].rotation.x = (air ? .35 : -s) * (1 - seat) - 1.45 * seat;
      arms[0].rotation.set(-s * .8 * (1 - seat) - .7 * seat, 0, -.14); arms[1].rotation.set((s * .8 * (1 - seat) - .7 * seat) * (1 - up), 0, .14 + up * (2.6 + Math.sin(w * 13) * .25)); head.rotation.y = Math.sin(t * .5) * .12; root.scale.y = 1 + Math.sin(t * 2) * .006; } };
}

/* what people do for each other to see. It goes on top of the figure's own pose, right after it, so the library's figure needs no change.
   g: { kind, t: seconds since it began, up: a raised hand waiting, five: { t, x, z, ry, mx, my, mz } } */
export const CLAP = 1.35, FIVE = 2.1, LASTS = [1.8, 1.7, 2.2, 2.2, 2.6], WAITS = 8;
const MOODS = [null, 'happy', 'happy', 'smile', 'sad'];
export const still = () => ({ kind: -1, t: 9, up: 9, five: null, hand: '' });
export function begin(g, kind, fig, fx, at, calm) { g.kind = kind; g.t = 0; if (MOODS[kind]) fig?.moodTo?.(MOODS[kind], LASTS[kind]); if (!kind) fig?.wave(); if (kind === 1) { if (!calm) fig?.hop?.(); fx?.burst('star', at.x, at.y + 1.25, at.z, ['#F5B02E', '#E2453A', '#3F63E8'], 6, .9, .07, .9, .5); } if (kind === 3) fx?.burst('heart', at.x, at.y + 1.2, at.z, '#FF6B8A', 5, .5, .075, 1.4, -.25, .7, Math.PI - .7, .1); if (kind === 4) fx?.put('drop', at.x, at.y + 1.12, at.z, '#7CC4F2', .05, .9, .12, -.1, .8, 0, 0, .5, .09, 0); }
export function perform(g, fig, reach, sits) {
  const [A, B] = fig.arms, T = fig.torso, N = fig.neck; let want = '';
  if (g.t < LASTS[g.kind]) { const t = g.t, L = LASTS[g.kind], k = sm(0, .25, t) * (1 - sm(L - .35, L, t));
    if (g.kind === 4) { N.rotation.x += .3 * k; N.rotation.y += Math.sin(t * 5) * .1 * k; if (!sits) T.rotation.x += .1 * k; }
    if (g.kind === 2) { T.rotation.x += (Math.abs(Math.sin(t * 9)) * .1 - .04) * k; N.rotation.x -= .16 * k; if (!sits) for (const a of [A, B]) reach(a, a.s * .05, .1, .19, a.s, -.3, -.2, -a.s, .1, .2, 0, 0, -1, k); }
    if (g.kind === 1 && !sits) { want = 'open'; const b = Math.sin(t * 15) * .03; for (const a of [A, B]) reach(a, a.s * .27, .74 + b, .02, a.s, -.3, -.2, a.s * .3, 1, 0, 0, 0, 1, k); }
    if (g.kind === 3 && !sits) for (const a of [A, B]) reach(a, a.s * .035, .25, .165, a.s, -.5, 0, -a.s, .35, .1, 0, 0, -1, k); }
  // one hand up, waiting for the other
  if (g.up < WAITS && !g.five && !sits) { want = 'open'; const k = sm(0, .3, g.up) * (1 - sm(WAITS - .4, WAITS, g.up)); reach(A, -.13, .66 + Math.sin(g.up * 3) * .012, .2, -1, -.6, 0, 0, 1, .05, 0, 0, 1, k); }
  // the high five: the hand goes up, back, and meets the other one between them
  if (g.five && !sits) { want = 'open'; const t = g.five.t, k = sm(g.up < WAITS ? 0 : .25, g.up < WAITS ? .1 : .75, t) * (1 - sm(1.6, FIVE, t)), back = sm(.8, 1.15, t) * (1 - sm(1.15, CLAP, t)), hit = sm(1.15, CLAP, t); reach(A, mix(-.15, -.115, hit), mix(.66, .62, hit) + back * .06, mix(.17, .285, hit) - back * .16, -1, -.5, -.1 * back, 0, 1, .1 - back * .5, 0, 0, 1, k); T.rotation.x += (hit * .05 - back * .07) * k; T.rotation.y += (back * -.12 + hit * .1) * k; }
  if (want !== g.hand) { A.hd.set(want || 'rest'); B.hd.set(want && g.kind === 1 && g.t < LASTS[1] ? want : 'rest'); g.hand = want; }
}
const mix = (a, b, k) => a + (b - a) * k;

export function crowd({ scene, lib, floor = () => 0, flights = [], seats = [], key, max = 15, full = 8, near = 5, mid = 9, labels = null, book = () => '', outdoors = () => false, roof = 6.1, calm = false, onsite = () => {}, hidden = () => false, clap = () => {}, icons = {}, size = () => [1280, 720], prepare = () => {} }) {
  const { player, live, seatKind, slide, Kit, reach, fx } = lib, me = { g: still(), fig: null, at: { x: 0, y: 0, z: 0 } }, near0 = new Map(), far = new Map(), pool = [], people = new Map(), order = [], byKey = new Map(seats.map(s => [key(s.id), s])), keep = {}; let n = 0, v = null;
  // the library's figures all report to one shared note about "me"; a guest must not write on it. (Goes away once player() takes { guest: true })
  const quietly = fn => { Object.assign(keep, live.me); try { fn(); } finally { Object.assign(live.me, keep); } };
  function make(look) { const [red, style, hair] = LOOKS[look % LOOKS.length], fig = player({ red, style, hair }); fig.root.visible = false; scene.add(fig.root); prepare(fig.root); return { fig, look, owe: 0, air: { y: 0, vy: 0, v0: 4.15, c: 0, on: false, hit: 0, floor: 0, stair: null }, ran: false, book: null }; }
  function figure(look) { const i = pool.findIndex(f => f.look === look); if (i >= 0) return pool.splice(i, 1)[0]; if (near0.size + pool.length >= full + 4 && pool.length) scene.remove(pool.shift().fig.root); return make(look); }
  const give = id => { const f = near0.get(id); near0.delete(id); f.fig.root.visible = false; f.ran = false; if (f.fig.seat) f.fig.seat.k = 0; pool.push(f); };
  const drop = id => { const f = far.get(id); far.delete(id); scene.remove(f.root); f.root.traverse(m => m.geometry?.dispose()); };
  /* what we know about someone beside what the line says: his place on a flight of stairs, how far he has sat down, his sign */
  function known(p) { let q = people.get(p.id); if (q) return q; people.set(p.id, q = { rest: null, flights: null, tag: null, said: '', g: still(), lift: 0, w: 0, h: 0 }); if (p.seat && byKey.has(p.seat)) { q.rest = rest(p, byKey.get(p.seat)); q.rest.k = 1; } if (labels) { q.tag = card(p); q.tag.hidden = true; labels.append(q.tag); } return q; }
  function rest(p, s) { const S = Math.sin(s.ry), C = Math.cos(s.ry), q = s.spot || { x: s.out.x, z: s.out.z, y: Math.max(0, floor(s.out.x, s.out.z, s.y + .3)) }, lx = (p.x - s.x) * C - (p.z - s.z) * S, lz = (p.x - s.x) * S + (p.z - s.z) * C, d = hyp(lx, lz), close = d < 1.6 && d > .05, x = close ? p.x : q.x, z = close ? p.z : q.z, T = s.book === false ? 0 : s.table, over = s.kind === 'bench' && (x - s.x) * S + (z - s.z) * C < -.15, f = clamp((d - .45) / .35, 0, 1);
    return { s, q, x, z, k: 0, dir: 1, T: calm ? .25 : over ? 1.15 : .72 + f * .34, Z: { k: 0, on: true, h: s.y - q.y, table: T ? T - q.y : 0, kind: s.kind === 'step' ? 'step' : seatKind(s.y - q.y, T), over, far: f, ox: 0, oz: 0, dx: 0, dz: 0, look: null, lookX: 0, book: null, reading: false } }; }
  // where he is drawn: on his way down to a seat, on it, or on his way up
  function settle(p, q, dt) {
    const s = p.seat ? byKey.get(p.seat) : null; if (s && (!q.rest || q.rest.s !== s)) q.rest = rest(p, s); const r = q.rest; if (!r) return false; if (!s && r.dir > 0) { r.dir = -1; r.x = r.q.x; r.z = r.q.z; r.Z.on = false; }
    r.k = clamp(r.k + dt / r.T * (r.dir > 0 ? 1 : -1 / .85), 0, 1); if (r.dir < 0 && (!r.k || p.speed > .5)) { q.rest = null; return false; }
    const m = slide(r.k, r.Z.over, r.Z.far), S = Math.sin(r.s.ry), C = Math.cos(r.s.ry), U = r.x - r.s.x, W = r.z - r.s.z; q.x = r.x + (r.s.x - r.x) * m; q.z = r.z + (r.s.z - r.z) * m; q.y = r.q.y; q.ry = r.s.ry; const X = q.x - r.s.x, Q = q.z - r.s.z, Z = r.Z; Z.k = r.k; Z.dx = X * C - Q * S; Z.dz = X * S + Q * C; Z.ox = U * C - W * S; Z.oz = U * S + W * C; Z.reading = !!p.book && r.dir > 0; return true;
  }
  // the flight he is on, for his feet. Everybody has his own copy, because the figure keeps notes on it
  function lift(p, q) { let best = -1, bo = .6; for (let i = 0; i < flights.length; i++) { const f = flights[i]; if (f.flat || p.y < f.y0 - .3 || p.y > f.y1 + .75) continue; const u = f.ax ? (f.ax > 0 ? p.x - f.x0 : f.x1 - p.x) : (f.az > 0 ? p.z - f.z0 : f.z1 - p.z), w = f.ax ? p.z - f.cz : p.x - f.cx, o = Math.max(-u, u - f.len, Math.abs(w) - f.wide / 2); if (o < bo && Math.abs(w) < f.wide / 2 + .05) { bo = o; best = i; } } if (best < 0) return null;
    const f = (q.flights ||= {})[best] ||= { ...flights[best] }; f.u = f.ax ? (f.ax > 0 ? p.x - f.x0 : f.x1 - p.x) : (f.az > 0 ? p.z - f.z0 : f.z1 - p.z); f.v = (p.x - f.cx) * f.az - (p.z - f.cz) * f.ax; f.w = 1 - sm(.06, .5, bo); f.go = (Math.sin(p.ry) * f.ax + Math.cos(p.ry) * f.az) * p.speed; return f; }
  const c = {
    near: near0, far, pool, get count() { return order.length; },
    /* figures can be made ahead of time, one per frame, behind the title: a new one costs a long frame */
    ready(k = full) { if (near0.size + pool.length < Math.min(k, full)) { pool.push(make((near0.size + pool.length) * 5 % LOOKS.length)); return true; } return false; },
    me, act(id, kind) { const q = people.get(id); if (!q) return; begin(q.g, kind, near0.get(id)?.fig, fx, q, calm); if (kind < 2) far.get(id)?.wave(); },
    offer(id) { const g = id === 0 ? me.g : people.get(id)?.g; if (g) g.up = 0; },
    /* a and b: { id, x, z }, id 0 is the player himself */
    five(a, b, y) { const mid = { mx: (a.x + b.x) / 2, mz: (a.z + b.z) / 2, my: y + 1.44 }; for (const [p, o] of [[a, b], [b, a]]) { const g = p.id ? people.get(p.id)?.g : me.g; if (!g) continue; g.five = { t: 0, x: p.x, z: p.z, ry: Math.atan2(o.x - p.x, o.z - p.z), lead: p === a, ...mid }; if (g.up < WAITS) g.up = .3; const f = p.id ? near0.get(p.id)?.fig : me.fig; f?.moodTo?.('happy', 2.4); if (p.id) far.get(p.id)?.wave(); } },
    clear() { me.g = still(); for (const id of [...near0.keys()]) give(id); for (const id of [...far.keys()]) drop(id); for (const q of people.values()) q.tag?.remove(); people.clear(); order.length = 0; },
    draw(list, t, dt, cam) {
      const e = cam.position, out = outdoors(), here = new Set(); order.length = 0; n++;
      for (const p of list) { here.add(p.id); const q = known(p); if (!settle(p, q, dt)) { q.x = p.x; q.y = p.y; q.z = p.z; q.ry = p.ry; const f = q.g.five; if (f) { const k = sm(.35, 1.1, f.t) * (1 - sm(1.9, FIVE, f.t)); q.x += (f.x - q.x) * k; q.z += (f.z - q.z) * k; q.ry += wrap(f.ry - q.ry) * k; } } step(q.g, dt); q.far = hyp(q.x - e.x, q.y + 1 - e.y, q.z - e.z); q.p = p; q.sees = (q.y > roof) === out && q.far > .75; q.rank = q.far - (near0.has(p.id) ? .8 : 0); if (q.sees) order.push(q); else if (q.tag) q.tag.hidden = true; }
      for (const [id, q] of people) if (!here.has(id)) { q.tag?.remove(); people.delete(id); } order.sort((a, b) => a.rank - b.rank); if (order.length > max) order.length = max; const some = new Set(order.slice(0, full).map(q => q.p.id)); for (const id of [...near0.keys()]) if (!some.has(id)) give(id); for (const [id, f] of far) { if (!here.has(id)) drop(id); else f.root.visible = false; }
      step(me.g, dt); if (me.fig && busy(me.g)) perform(me.g, me.fig, reach, me.sits); quietly(() => { for (let i = 0; i < order.length; i++) {
        const q = order[i], p = q.p, r = q.rest, sits = r ? r.k : 0; if (i >= full) { let f = far.get(p.id); if (!f) { far.set(p.id, f = plain(Kit, p.look)); scene.add(f.root); } f.root.visible = true; f.root.position.set(q.x, q.y + (r ? (r.s.y - q.y - .4) * sm(.1, .9, sits) : 0), q.z); f.root.rotation.y = q.ry; f.pose(t + p.id, dt, r ? 0 : p.speed, !!(p.flags & 2), sm(.1, .9, sits)); continue; }
        let f = near0.get(p.id); if (!f) near0.set(p.id, f = figure(p.look)); const R = f.fig.root, A = f.air, beat = q.far < near || busy(q.g) ? 1 : q.far < mid ? 2 : 3; R.position.set(q.x, q.y, q.z); R.rotation.y = q.ry; R.visible = true; f.owe += dt; if ((n + i) % beat && f.ran) continue; f.ran = true;
        if (r) { const Z = r.Z; if (!f.book && lib.book) { f.book = lib.book(LOOKS[p.look % LOOKS.length][0]); f.book.visible = false; f.fig.torso.add(f.book); } Z.book = f.book; f.fig.seat = Z; } else if (f.fig.seat) { f.fig.seat = null; if (f.book) f.book.visible = false; }
        A.y = q.y; A.vy = r ? 0 : p.vy; A.on = !r && !!(p.flags & 2); A.floor = Math.max(0, floor(q.x, q.z, q.y)); A.stair = r || A.on ? null : lift(p, q); A.hit = A.on ? Math.min(A.hit, p.vy) : 0; f.fig.pose(t + p.id, Math.min(f.owe, .1), r ? 0 : p.speed, !r && !!(p.flags & 4), 0, q.ry, !!r, A); if (busy(q.g) && reach) perform(q.g, f.fig, reach, !!r); f.owe = 0;
      } });
      if (labels) sign(cam, dt);
    }
  };
  function step(g, dt) { g.t += dt; if (g.up < WAITS) g.up += dt; if (g.five) { const t0 = g.five.t, t = g.five.t += dt; if (g.five.lead && t0 < CLAP && t >= CLAP) { const f = g.five; fx?.burst('star', f.mx, f.my, f.mz, ['#F5B02E', '#FFF6E4', '#E2453A'], calm ? 3 : 8, 1.1, .075, .6); fx?.put('ring', f.mx, f.my, f.mz, '#FFF6E4', .2, .35); clap(Math.hypot(f.mx - me.at.x, f.mz - me.at.z)); } if (t > FIVE) { g.five = null; g.up = 9; } } }
  function busy(g) { return g.t < LASTS[g.kind] || g.up < WAITS || !!g.five || !!g.hand; }
  /* the sign over someone: what he feels, his made-up name, the whole title of the book he has open with its cover, and the name of his site */
  function card(p) { const D = labels.ownerDocument, el = (t, c, up) => { const e = D.createElement(t); e.className = c; up?.append(e); return e; }, T = el('span', 'guest'), pic = el('i', 'cover', T), box = el('span', 'box', T), top = el('span', 'who', box), emo = el('i', 'emo', top), name = el('b', '', top), title = el('span', 'title', box), site = el('button', 'site', box); name.textContent = p.name; site.type = 'button'; site.tabIndex = -1; site.onclick = () => onsite(p.id); pic.hidden = emo.hidden = title.hidden = site.hidden = true; T.is = { pic, emo, title, site }; return T; }
  // signs near each other don't cover each other: the one in front keeps its place and the next goes above it, with a thin line down to his head
  const placed = []; function sign(cam, dt) { const [W, H] = size(), small = W < 620; v ||= cam.position.clone(); let shown = 0; placed.length = 0; for (const q of order) { const T = q.tag, p = q.p, B = p.book ? book(p.book) : null, acts = q.g.t < LASTS[q.g.kind] + .4; let on = q.far < (B ? 9 : 8) && shown < (small ? 5 : 9); if (on) { v.set(q.x, q.y + (q.rest ? (q.rest.s.y - q.y + 1.02 - 1.55) * q.rest.k : 0) + 1.55, q.z).project(cam); on = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.1; } if (!on) { if (!T.hidden) T.hidden = true; q.lift = 0; continue; } shown++;
      const site = p.site && !hidden(p.id) ? p.site : '', kind = q.g.five ? 'five' : q.g.up < WAITS ? 'up' : acts ? 'a' + q.g.kind : '', wide = B && (!small || q.far < 6) ? 1 : 0, said = `${p.book}|${site}|${kind}|${wide}`; if (q.said !== said) { q.said = said; const { pic, emo, title, site: s } = T.is; emo.hidden = !kind; emo.innerHTML = icons[kind] || ''; title.hidden = !p.book; if (p.book) title.textContent = B ? B.title : 'a book'; pic.hidden = !wide; if (B) pic.style.backgroundPosition = B.at; s.hidden = !site; s.textContent = site; T.classList.toggle('reads', !!p.book); T.hidden = false; q.w = T.offsetWidth || 120; q.h = T.offsetHeight || 26; }
      const w = q.w, h = q.h, X = clamp((v.x * .5 + .5) * W, w / 2 + 6, Math.max(w / 2 + 6, W - w / 2 - 6)), Y = (-v.y * .5 + .5) * H; let y = Y; for (let n = 0; n < 9; n++) { const o = placed.find(o => Math.abs(o.x - X) < (o.w + w) / 2 + 4 && y > o.y - o.h - 4 && y - h < o.y + 4); if (!o) break; y = o.y - o.h - 6; } if (y - h < 64) y = Math.max(y, 64 + h); placed.push({ x: X, y, w, h });
      q.lift += (Y - y - q.lift) * (q.lift ? Math.min(1, dt * 10) : 1); T.style.transform = `translate(${X.toFixed(1)}px,${(Y - q.lift).toFixed(1)}px) translate(-50%,-100%)`; T.style.setProperty('--line', Math.max(0, q.lift - 2).toFixed(0) + 'px'); T.style.zIndex = 20 - shown; if (T.hidden) T.hidden = false; } }
  return c;
}
