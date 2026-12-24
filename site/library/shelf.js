/* The bookcases and the books in them. The room asks for them and gives them walls to stand against. */
import * as THREE from './three.js';
import { Kit, toon, mat4, rnd, canvasTex, idAttr } from './look.js';
import { spineSheet, LEVEL_C, SERIES_H, dotsOf } from './spines.js';
import { finished, onShelf } from './books.js';

export const WOOD = { wood: '#CB8742', wood2: '#B06F33', wood3: '#E3A65C', dark: '#4B2733', cream: '#F4E8D2', ink: '#2A1C2B' };

/* ---------------- book geometry, one unit in size: spine at z = 0, standing on y = 0 ---------------- */
function bookGeo() {
  const P = [], N = [], UV = [], A = [], I = [];
  const box = (x0, x1, y0, y1, z0, z1, part, front) => {
    const f = [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]]];
    f.forEach((q, k) => { const b = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...q[i]); N.push(...q[4]); UV.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); A.push(front && k === 0 ? 2 : part); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  };
  box(-0.5, 0.5, 0, 1, -0.08, 0, 0, true); box(-0.5, -0.38, 0, 1, -1, -0.08, 0); box(0.38, 0.5, 0, 1, -1, -0.08, 0); box(-0.38, 0.38, 0.02, 0.965, -0.97, -0.08, 1);
  const g = new THREE.BufferGeometry(); const a = (n, d, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(d), s)); a('position', P, 3); a('normal', N, 3); a('uv', UV, 2); a('aPart', A, 1); a('aid', A.map(() => 0.31), 1); g.setIndex(I); return g;
}
const BOOKG = bookGeo();
export const EMPTY = ['#D2372A', '#E2574A', '#EADBC0', '#F4E8D2', '#F4E8D2', '#4C62E6', '#7C8FF0', '#4A3552', '#F0B244', '#F3C56B', '#A65479', '#E79A86', '#F0B9A2'];
const QUIET = ['#7A4038', '#84503F', '#64384F', '#7E5647', '#93694E', '#9C7655', '#573045', '#6E3F4C'];
let bookMat, bookMatPlain;
export const COLS = 6; // covers.webp: six covers to a row, in the order of BOOKS
export const coverRect = (i, n) => { const rows = Math.ceil(n / COLS); return [(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / rows, 1 / COLS, 1 / rows]; };

// a named spine seen from across the room: its words, too small to read there, give way to its plain colour. The number or picture and the bands stay
const FAR = 'a=texture(map,vRect.xy+vUv*vRect.zw).rgb; if(uSunOn>.5&&vZ>4.6&&vUv.y>.262&&vUv.y<.7&&vUv.x>.06&&vUv.x<.88)a=mix(a,textureLod(map,vRect.xy+vec2(.075,.5)*vRect.zw,1.).rgb,smoothstep(4.6,5.8,vZ));';
// look.js has a line for far-off books between an if and its else, which blanks the spines: move it behind them. Does nothing once look.js has it in order
const inOrder = m => { m.fragmentShader = m.fragmentShader.replace(/(id=fract\(id\+\.21\);\})\s*(if\(uSunOn>\.5\)id=mix\([^;]*;)([\s\S]*?)(\n\s*#elif defined\(DECAL\))/, '$1$3\n  $2$4').replace('a=texture(map,vRect.xy+vUv*vRect.zw).rgb;', FAR); return m; };
export function booksMesh(list, tex) { // list: { m: Matrix4, c: colour, r: rect or null }
  const g = BOOKG.clone(), r = new Float32Array(list.length * 4); list.forEach((b, i) => { r.set(b.r || [rnd(), 0, 0, 0], i * 4); }); g.setAttribute('aRect', new THREE.InstancedBufferAttribute(r, 4));
  const mat = tex ? (bookMat ||= inOrder(toon({ books: true, map: tex, vc: false }))) : (bookMatPlain ||= inOrder(toon({ books: true, vc: false })));
  if (tex) mat.uniforms.map.value = tex;
  const m = new THREE.InstancedMesh(g, mat, list.length), col = new THREE.Color(); list.forEach((b, i) => { m.setMatrixAt(i, b.m); m.setColorAt(i, col.set(b.c)); }); return m;
}

/* ---------------- bookcases ---------------- */
export const CASE_W = 2.3, DEPTH = 0.44, COVER_W = 0.462, COVER_H = 0.65, COVER_D = 0.055;
export const PITCH = 0.5, INNER = CASE_W - 0.16, LEVELS = [0.36, 0.86, 1.64, 2.42, 2.94], // shelf heights of a topic case: books, covers, covers, books
  LOFT = [0.14, 0.56, 1.17, 1.79], // a low one, for under the roof: plain books, a face-out copy with plain ones, the named books, the lid
  FOUR = [0.36, 1.0, 1.64, 2.28, 2.94]; // the same case with four equal shelves, for a topic with more than six books. It holds 44 of them, and more if they squeeze
// what the cases are painted in: the colour of the topic, calmed down, so that the books and the signs are what you see first
const PAINT = { llm: '#CF4D45', models: '#4C66C9', agents: '#2E93A0', startup: '#DDA340', hack: '#3B9468', science: '#7E60B8', life: '#DB7C98' };
export function caseWood(k, rows, y0, tall, C = WOOD) {
  const h = rows * PITCH + 0.06, top = y0 + h;
  k.up(CASE_W, y0 - tall, DEPTH + 0.04, C.wood2, 0, tall, DEPTH / 2);
  k.box(0.08, h, DEPTH, C.wood, -CASE_W / 2 + 0.04, y0 + h / 2, DEPTH / 2); k.box(0.08, h, DEPTH, C.wood, CASE_W / 2 - 0.04, y0 + h / 2, DEPTH / 2);
  k.box(INNER, h, 0.03, C.dark, 0, y0 + h / 2, 0.015);
  for (let i = 0; i <= rows; i++) k.box(INNER, 0.045, DEPTH - 0.03, C.wood3, 0, y0 + i * PITCH - 0.022, DEPTH / 2 + 0.01);
  k.box(CASE_W + 0.02, 0.09, DEPTH + 0.08, C.wood, 0, top + 0.045, DEPTH / 2); k.box(CASE_W - 0.05, 0.05, DEPTH + 0.02, C.wood2, 0, top + 0.115, DEPTH / 2);
  return top;
}
export function filler(rowY, x0, x1, out, tidy, pal = QUIET) { // a run of empty books between two x positions
  let x = x0; while (x < x1 - 0.045) {
    if (!tidy && rnd() < 0.035 && x1 - x > 0.3) { x += 0.1 + rnd() * 0.12; continue; }
    const w = Math.min(x1 - x, 0.048 + rnd() * 0.05), h = 0.3 + rnd() * 0.125, d = 0.24 + rnd() * 0.07, lean = !tidy && rnd() < 0.05 ? 0.16 : 0;
    out.push({ m: mat4(x + w / 2 + (lean ? 0.03 : 0), rowY, DEPTH - 0.06 - rnd() * 0.03, 0, 0, lean, [w * 0.97, h, d]), c: pal[Math.floor(rnd() * pal.length)], r: null }); x += w + (lean ? 0.06 : 0);
  }
}
export const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const ICON = { // drawn on the signs, 100 x 100
  llm: x => { x.beginPath(); x.roundRect(8, 14, 84, 58, 18); x.moveTo(30, 70); x.lineTo(26, 92); x.lineTo(52, 71); x.stroke(); for (const i of [30, 50, 70]) { x.beginPath(); x.arc(i, 43, 6, 0, 7); x.fill(); } },
  models: x => { for (const [a, b] of [[22, 24], [22, 76], [50, 50], [78, 24], [78, 76]]) { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 50); x.lineTo(a, b); x.stroke(); } },
  agents: x => { x.beginPath(); x.roundRect(20, 28, 60, 44, 12); x.stroke(); x.beginPath(); x.moveTo(50, 28); x.lineTo(50, 12); x.moveTo(8, 44); x.lineTo(8, 60); x.moveTo(92, 44); x.lineTo(92, 60); x.moveTo(34, 74); x.lineTo(34, 92); x.moveTo(66, 74); x.lineTo(66, 92); x.stroke(); for (const [a, b, r] of [[38, 50, 7], [62, 50, 7], [50, 10, 7]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }, // a small robot on its way
  startup: x => { x.beginPath(); x.moveTo(50, 4); x.bezierCurveTo(78, 28, 74, 60, 66, 74); x.lineTo(34, 74); x.bezierCurveTo(26, 60, 22, 28, 50, 4); x.stroke(); x.beginPath(); x.arc(50, 40, 9, 0, 7); x.fill(); x.beginPath(); x.moveTo(40, 82); x.lineTo(50, 98); x.lineTo(60, 82); x.fill(); },
  hack: x => { x.beginPath(); x.roundRect(16, 44, 68, 48, 10); x.fill(); x.beginPath(); x.arc(50, 42, 22, Math.PI, 0); x.stroke(); },
  science: x => { for (const a of [0, 1.05, 2.1]) { x.save(); x.translate(50, 50); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 45, 17, 0, 0, 7); x.stroke(); x.restore(); } x.beginPath(); x.arc(50, 50, 9, 0, 7); x.fill(); },
  life: x => { x.beginPath(); x.moveTo(8, 50); x.lineTo(50, 12); x.lineTo(92, 50); x.moveTo(20, 42); x.lineTo(20, 90); x.lineTo(80, 90); x.lineTo(80, 42); x.stroke(); x.beginPath(); x.roundRect(41, 60, 18, 30, 3); x.fill(); }
};
// what a topic without books says
const SOON = 'New books soon';
// the board of a case in the loft: the number of the level, its name, and as many dots
function levelTex(n, name) { const H = 220, F = '400 168px Bangers, Impact, sans-serif', q = document.createElement('canvas').getContext('2d'); q.font = F; const w = q.measureText(name).width, k = Math.min(1, 900 / w), W = Math.ceil(190 + 34 + w * k + 40), c = LEVEL_C[n - 1]; return { w: W / H * 0.3, W, H, draw: (x, W, H) => { x.fillStyle = '#FFF6E4'; x.fillRect(0, 0, W, H); x.fillStyle = c; x.fillRect(0, 0, 190, H); const lite = n === 2; x.fillStyle = lite ? '#1D1230' : '#FFF6E4'; x.textAlign = 'center'; x.font = '400 168px Bangers, Impact, sans-serif'; x.fillText(n, 92, 152); dotsOf(x, n, 95, 190, 12, 34, x.fillStyle); x.textAlign = 'left'; x.fillStyle = '#1D1230'; x.translate(224, 110 + 61 * k); x.scale(k, k); x.font = F; x.fillText(name, 0, 0); } }; }
// the board of a case, cut to the length of its word. Gives { map, w } with w in metres at a height of 0.37
function signTex(t) {
  const H = 220, F = '400 188px Bangers, Impact, sans-serif', f2 = '400 136px Bangers, Impact, sans-serif', m = t.name.match(/^([A-Z]{2,})s$/), q = document.createElement('canvas').getContext('2d'); q.font = F; let w = q.measureText(m ? m[1] : t.name).width; if (m) { q.font = f2; w += 6 + q.measureText('s').width; }
  const k = Math.min(1, 1020 / w), W = Math.ceil(214 + 36 + w * k + 40); return { w: W / H * 0.37, W, H, draw: (x, W, H) => { x.fillStyle = '#FFF6E4'; x.fillRect(0, 0, W, H); x.fillStyle = t.colour; x.fillRect(0, 0, 214, H); x.save(); x.translate(37, 38); x.scale(1.42, 1.42); x.fillStyle = x.strokeStyle = '#FFF6E4'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; ICON[t.id]?.(x); x.restore(); x.fillStyle = '#1D1230'; x.textBaseline = 'alphabetic'; x.translate(250, 110 + 68 * k); x.scale(k, k); x.font = F; x.fillText(m ? m[1] : t.name, 0, 0); if (m) { const a = x.measureText(m[1]).width; x.font = f2; x.fillText('s', a + 6, 0); } } };
}
const W0 = CASE_W / 2;
/* every case has its own outline: something tall behind the sign, and feet. top: where the case ends, C: its colours */
function crest(q, id, top, C) {
  if (id === 'agents') { const h = 0.42, w = 0.62; for (const s of [-1, 1]) q.box(W0 - w, 0.2, 0.1, C.frame, s * (w + (W0 - w) / 2), top + 0.2, DEPTH - 0.03).cyl(0.17, 0.17, 0.07, C.light, s * (W0 - 0.16), top + 0.2, DEPTH + 0.02, 16, Math.PI / 2).cyl(0.06, 0.06, 0.09, C.wood, s * (W0 - 0.16), top + 0.2, DEPTH + 0.025, 12, Math.PI / 2).box(0.24, 0.07, 0.16, C.wood, s * (W0 - 0.12), 0.035, DEPTH + 0.05); q.soft(w * 2 + 0.24, h + 0.08, 0.14, C.light, 0, top + 0.1 + h / 2, DEPTH - 0.02, 0, 0, 0, 7); for (const s of [-1, 1]) q.cyl(0.016, 0.016, 0.1, C.wood, s * 0.5, top + h + 0.13, DEPTH - 0.02, 6).ball(0.035, '#F2C14A', s * 0.5, top + h + 0.17, DEPTH - 0.02, 1, 9); return; } // a robot's head with two wheels for ears
  if (id === 'loft') return;
  const slab = (pts, d, z, c, rz = 0, y = top + 0.1) => q.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false }), c, mat4(0, y, z, 0, 0, rz)), arc = (cx, cy, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; }), P2 = Math.PI / 2, W = CASE_W / 2;
  if (id === 'llm') { const r = 0.14, x = W + 0.04, h = 0.5; slab([...arc(x - r, h - r, r, r, 0, P2, 5), ...arc(-x + r, h - r, r, r, P2, 2 * P2, 5), ...arc(-x + r, r, r, r, 2 * P2, 3 * P2, 5), [-0.78, 0], [-0.98, -0.24], [-0.5, 0], ...arc(x - r, r, r, r, 3 * P2, 4 * P2, 5)], 0.09, DEPTH - 0.02, C.light, 0.012); for (const s of [-1, 1]) q.cyl(0.07, 0.05, 0.06, C.wood, s * (W - 0.12), 0.0 + 0.03, DEPTH + 0.06, 14); } // a speech bubble
  else if (id === 'models') { for (const [w, y, h] of [[W + 0.02, 0, 0.16], [W - 0.2, 0.16, 0.17], [W - 0.42, 0.33, 0.17]]) q.box(w * 2, h, 0.3, y === 0.16 ? C.light : C.frame, 0, top + 0.1 + y + h / 2, DEPTH - 0.2); for (const s of [-1, 1]) q.box(0.18, 0.12, 0.08, C.light, s * (W - 0.09), 0.06, DEPTH + 0.06).box(0.09, 0.06, 0.08, C.frame, s * (W - 0.225), 0.03, DEPTH + 0.06); } // steps
  else if (id === 'startup') { const n = 10, w = (W * 2 + 0.24) / n; for (let i = 0; i < n; i++) { const x = -W - 0.12 + (i + 0.5) * w, c = i % 2 ? '#FFF3DC' : '#CF5A4A'; q.box(w * 0.995, 0.03, 0.5, c, x, top + 0.2, DEPTH + 0.02, 0, 0.42); q.add(new THREE.CylinderGeometry(w * 0.4975, w * 0.4975, 0.03, 12, 1, false, -P2, Math.PI).rotateX(P2), c, mat4(x, top + 0.1, DEPTH + 0.255)); } q.box(W * 2 + 0.2, 0.34, 0.05, C.frame, 0, top + 0.3, DEPTH - 0.2); for (const s of [-1, 1]) q.cyl(0.145, 0.145, 0.05, C.wood, s * (W - 0.2), 0.145, DEPTH + 0.06, 22, P2).cyl(0.045, 0.045, 0.07, C.light, s * (W - 0.2), 0.145, DEPTH + 0.065, 12, P2); } // the awning and the wheels of a street stall
  else if (id === 'hack') { const S = '#7C8790', D = '#59636C'; q.add(new THREE.TorusGeometry(0.42, 0.055, 8, 22, Math.PI), S, mat4(0, top + 0.1, DEPTH - 0.1, 0, 0, 0, [2.2, 0.84, 1])); for (const s of [-1, 1]) { q.box(0.13, top + 0.26, 0.03, S, s * (W - 0.05), (top + 0.26) / 2, DEPTH + 0.035).box(0.2, 0.06, 0.12, D, s * (W - 0.05), top + 0.28, DEPTH); for (const y of [0.16, 1.24, 2.22]) q.box(0.17, 0.12, 0.02, D, s * (W - 0.05), y, DEPTH + 0.058); } q.box(CASE_W, 0.07, 0.03, S, 0, 0.3, DEPTH + 0.035); } // a steel frame and the bow of a padlock
  else if (id === 'science') { slab([...arc(0, 0, W + 0.02, 0.45, 0, 2 * P2, 26)], 0.09, DEPTH - 0.02, C.light); for (const s of [-1, 1]) q.ball(0.075, '#C9A24A', s * (W - 0.12), 0.075, DEPTH + 0.05, 1, 14); } // the dome of an observatory
  else if (id === 'life') { slab([[-W - 0.1, 0], [W + 0.1, 0], [0, 0.42]], 0.09, DEPTH - 0.02, C.light); const L = Math.hypot(W + 0.12, 0.42), a = Math.atan2(0.42, W + 0.12); for (const s of [-1, 1]) q.box(L + 0.03, 0.055, 0.17, C.wood, s * (W + 0.1) / 2, top + 0.1 + 0.225, DEPTH, 0, 0, -s * a); q.box(0.17, 0.26, 0.17, C.frame, W - 0.4, top + 0.38, DEPTH - 0.16); q.box(CASE_W * 0.5, 0.07, 0.2, C.light, 0, 0.035, DEPTH + 0.1); } // a gable, a chimney and a doorstep
  else q.box(CASE_W, 0.3, 0.08, C.light, 0, top + 0.25, DEPTH - 0.02);
}

/* ---------------- easing ---------------- */
// a value that follows its goal like a well damped spring: it keeps its speed when the goal changes, and is the same at any frame rate. v: the name its speed is kept under
const SPEED = Object.create(null), speedOf = k => SPEED[k] ||= k + 'V'; // no new string on every call
export function glide(o, key, goal, time, dt, v = speedOf(key)) { const w = 2 / Math.max(1e-4, time), c = o[key] - goal, j = (o[v] || 0) + w * c, e = Math.exp(-w * dt); o[key] = goal + (c + j * dt) * e; o[v] = ((o[v] || 0) - w * j * dt) * e; return o[key]; }
export const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

/* ---------------- plain books between the readable ones ---------------- */
// a run of them, fitted to a gap. They have bands and nothing else, so nobody takes them for a book to read
function plain(y, x0, x1, out, pal, lo, hi, loose = 1) {
  const n = Math.round((x1 - x0) / 0.066); if (n < 1 || x1 - x0 < 0.03) return; const ws = Array.from({ length: n }, () => 0.7 + rnd() * 0.75), k = (x1 - x0) / ws.reduce((a, b) => a + b, 0); let x = x0, h0 = lo + rnd() * (hi - lo), c0 = 0, run = 0;
  ws.forEach((w, i) => { if (run-- <= 0) { run = Math.floor(rnd() * 3.4); h0 = lo + rnd() * (hi - lo); c0 = Math.floor(rnd() * pal.length); } w *= k; const lean = loose && i === n - 1 && n > 3 && rnd() < 0.4 ? -0.09 : 0, h = h0 + (run ? 0 : (rnd() - 0.5) * 0.02); out.push({ m: mat4(x + w / 2 - (lean ? 0.012 : 0), y, DEPTH - 0.075 - rnd() * 0.035, 0, 0, lean, [w * 0.95, h, 0.26 + rnd() * 0.05]), c: pal[c0], r: null }); x += w; });
}
// a few lying flat, one on top of the other
function pile(y, x, w, out, pal, n) { for (let i = 0; i < n; i++) { const h = 0.06 + rnd() * 0.035, l = w * (0.84 + rnd() * 0.16); out.push({ m: mat4(x + w / 2 + l / 2 + (rnd() - 0.5) * 0.03, y + h / 2, DEPTH - 0.08 - rnd() * 0.03, 0, 0, Math.PI / 2, [h * 0.94, l, 0.27]), c: pal[Math.floor(rnd() * pal.length)], r: null, flat: 1 }); y += h; } return y; }

/* the cases of every topic, against the walls given as places: topic id -> list of { x, z, ry, y, low, level, k }. A topic with more than one place spreads its
   books over them: by level where the places name one, in order where they do not. y: the floor it stands on. low: a low case. k: a kit of its own for the wood
   o: scene, k (the kit the painted wood goes into), topics, books, tex (all covers on one sheet), places, spots, ticks, wall(x0, z0, x1, z1) */
export function buildCases({ scene, k, topics, books, tex: sheet, places, spots, ticks, wall: wallBox }) {
  const cases = [], rectOf = b => coverRect(books.indexOf(b), books.length), coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, spines = spineSheet(books, topics, coarse ? 780 : 960), art = { tex: sheet, rect: rectOf, colour: b => (topics.find(t => t.id === b.topic) || topics[0]).dark };
  const _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
  // plain books keep to the quiet end of the shelf's own colours
  const FILL = t => { const q = mix(t.dark, '#4A2B45', 0.6); return [q, q, mix(q, t.colour, 0.3), mix(t.dark, '#D9B48C', 0.38), '#E9D9BC', '#D9C4A4', mix(q, '#1D1230', 0.45), mix(t.dark, '#7A5560', 0.5)]; };

  /* front covers for books that are out of the row: a few sheets that are handed round. A book's right side is its cover, as on any shelf */
  const coverM = toon({ map: sheet, vc: false, glow: 0.35 }), sheets = Array.from({ length: 5 }, () => { const g = idAttr(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).translate(0.506, 0.5, -0.5), 0.44), m = new THREE.Mesh(g, coverM); m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; m.userData.e = null; return m; });
  const lend = e => { if (e.sheet) return; let s = sheets.find(s => !s.userData.e); if (!s) { s = sheets.reduce((a, b) => b.userData.e.k < a.userData.e.k ? b : a); if (s.userData.e.fly) return; s.userData.e.sheet = null; } const [u, v, w, h] = rectOf(e.book), q = s.geometry.attributes.uv; [[0, 1], [1, 1], [0, 0], [1, 0]].forEach(([a, b], i) => q.setXY(i, u + a * w, v + b * h)); q.needsUpdate = true; s.userData.e = e; e.sheet = s; e.case.group.add(s); }, giveBack = e => { if (e.sheet) { e.sheet.visible = false; e.sheet.userData.e = null; e.sheet = null; } };

  /* signs, tags and cards of all cases stand on one sheet and are two meshes, one for each floor. label: [size of the drawing, what it draws, size in metres, where, part id, glow] */
  const labels = [[], []], label = (y, W, H, draw, w, h, m, id, glow) => labels[y > 0 ? 1 : 0].push({ W, H, draw, w, h, m, id, glow });
  const printLabels = () => { const all = labels.flat(), G = 6, WW = 2048; let X = G, Y = G, row = 0; for (const l of [...all].sort((a, b) => b.H - a.H)) { if (X + l.W + G > WW) { X = G; Y += row + G; row = 0; } l.X = X; l.Y = Y; X += l.W + G; row = Math.max(row, l.H); } const HH = Math.ceil((Y + row + G) / 4) * 4, map = canvasTex(WW, HH, x => { for (const l of all) { x.save(); x.translate(l.X, l.Y); x.beginPath(); x.rect(0, 0, l.W, l.H); x.clip(); l.draw(x, l.W, l.H); x.restore(); } }), mat = toon({ map, vc: false });
    labels.forEach((L, i) => { if (!L.length) return; const q = new Kit(); for (const l of L) { const g = new THREE.PlaneGeometry(l.w, l.h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (l.X + u.getX(i) * l.W) / WW, 1 - (l.Y + (1 - u.getY(i)) * l.H) / HH); q.add(g, '#fff', l.m, l.id + Math.round(l.glow * 10)); } const m = q.mesh(mat); m.name = i ? 'loft signs' : 'case signs'; scene.add(m); }); };
  const addCase = (t, P, part, parts) => {
    const { x, z, ry, y: Y0 = 0, low = false, level = null } = P, wood = P.k || k, all = onShelf(t.id).filter(b => books.includes(b)), size = Math.ceil(all.length / parts), mine = level ? all.filter(b => (b.level || 1) === level) : all.slice(part * size, (part + 1) * size), four = !low && mine.length > 6, SH = low ? LOFT : four ? FOUR : LEVELS, paint = PAINT[t.id] || mix(t.colour, '#A89A92', 0.2), shade = mix(t.dark, '#6A5560', 0.22), m = mat4(x, Y0, z, ry), g = new THREE.Group(); g.applyMatrix4(m); g.updateMatrixWorld(true); const q = new Kit(m), foot = low ? LOFT[0] - 0.02 : 0.34, top = SH.at(-1) + (low ? 0.02 : 0.05), light = mix(paint, '#FFFFFF', 0.2), frame = mix(paint, shade, 0.22), board = '#F6D9AE', lc = low && level ? LEVEL_C[level - 1] : light;
    q.up(CASE_W, foot, DEPTH + 0.05, shade, 0, 0, DEPTH / 2); for (const s of [-1, 1]) { q.box(0.09, top - foot, DEPTH + 0.02, frame, s * (CASE_W / 2 - 0.045), foot + (top - foot) / 2, DEPTH / 2); }
    q.box(INNER, top - foot, 0.03, mix(t.dark, '#1D1230', 0.6), 0, foot + (top - foot) / 2, 0.015); SH.forEach((y, i) => { if (low && i === 3) return; q.box(INNER, 0.045, DEPTH - 0.02, board, 0, y - 0.022, DEPTH / 2 + 0.01); q.box(INNER, 0.05, 0.022, low ? (i === 2 ? lc : light) : i === 1 || i === 2 || four ? light : frame, 0, y - 0.022, DEPTH + 0.008); });
    q.box(CASE_W + 0.06, low ? 0.06 : 0.1, DEPTH + 0.1, frame, 0, top + (low ? 0.03 : 0.05), DEPTH / 2); crest(q, low ? 'loft' : t.id, top, { light, frame, wood: shade });
    for (const s of [-1, 1]) for (const y of low ? [0.4, 1.0, 1.6] : [0.52, 1.3, 2.1, 2.84]) q.cyl(0.012, 0.012, 0.012, light, s * (CASE_W / 2 - 0.045), y, DEPTH + 0.02, 8, Math.PI / 2); // screws in the side boards
    const st = low && level ? levelTex(level, t.levels[level - 1]) : signTex(t), sh = low ? 0.3 : 0.37; { const zs = t.id === 'startup' && !low ? 0.2 : 0, ys = low ? top + 0.07 : top + (t.id === 'startup' ? 0.34 : 0.27), tilt = [0.012, -0.014, 0.01, -0.01, 0.014, -0.012][cases.length % 6]; label(Y0, st.W, st.H, st.draw, st.w, sh, m.clone().multiply(mat4(0, ys, DEPTH + 0.115 + zs, 0, 0.06, tilt)), 0.77, 0.4); q.box(st.w + 0.08, sh + 0.08, 0.05, WOOD.ink, 0, ys, DEPTH + 0.08 + zs, 0, 0.06, tilt); } 
    const c = { id: t.id, key: parts > 1 ? `${t.id}-${part + 1}` : t.id, part, parts, level, y: Y0, low, rows: SH, h: top, mid: low ? 1.2 : 1.62, kit: P.k || null, topic: t, name: level ? t.levels[level - 1] : t.name, group: g, m, inv: m.clone().invert(), entries: [], normal: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), x, z, ry, list: [], moves: new Map(), aim: { x: 0, y: SH[2], a: 0 }, goal: null, sel: null, awake: 0, near: four ? 1 : 0 }, per = Math.max(3, Math.ceil(mine.length / 2)), pal = FILL(t), n0 = cases.length;
    /* the rows. Named books and one face-out copy are dealt along two rows at eye level, plain ones fill what is left */
    const L = -INNER / 2, named = [], star = mine.find(finished) || mine[0]; let face = null;
    if (low) face = loftRows(c, t, mine, L, named, pal);
    else if (four) face = fourRows(c, t, mine, L, named, pal, q);
    else plain(LEVELS[0], L, INNER / 2, c.list, pal, 0.33, 0.44);
    for (const row of four || low ? [] : [0, 1]) {
      const y = LEVELS[2 - row], set = mine.slice(row * per, (row + 1) * per).map(b => ({ b, ...spines.of.get(b) })), things = set.map(s => ({ s, w: s.w + 0.012 })); if (row === 0 && star) things.splice([3, 1, 2, 0, 3, 1][n0 % 6] % (things.length + 1), 0, { face: star, w: 0.53 }); else if (row === 1) things.splice([1, 3, 0, 2, 2, 0][n0 % 6] % (things.length + 1), 0, { pile: 1, w: 0.44 });
      const room = INNER - things.reduce((a, o) => a + o.w, 0), gaps = Array.from({ length: things.length + 1 }, () => 0.25 + rnd()), sum = gaps.reduce((a, b) => a + b, 0); let px = L;
      things.concat(null).forEach((o, i) => { const w = room * gaps[i] / sum; plain(y, px, px + w - 0.004, c.list, pal, 0.4, 0.56); px += w; if (!o) return; if (o.s) named.push({ ...o.s, row, y, x: px + o.w / 2 }); else if (o.face) face = { book: o.face, x: px + o.w / 2, y }; else { const top = pile(y, px + 0.01, 0.42, c.list, pal, 4 + Math.floor(rnd() * 3)); if (rnd() < 2) stand(c, px + 0.21, top); } px += o.w; });
    }
    c.low = four || low ? 0 : c.list.length; if (!four && !low) plain(LEVELS[3], L, INNER / 2, c.list, pal, 0.32, 0.43); c.fill = c.list.length;
    named.forEach(s => { const e = { book: s.b, i: c.list.length, row: s.row, x: s.x, y: s.y, w: s.w, h: s.h, d: four || low ? s.h / 1.40625 : 0.34, case: c, k: 0, kV: 0, fly: null, sheet: null, now: new THREE.Matrix4() }; e.m = mat4(s.x, s.y + 0.002, DEPTH - 0.05, 0, 0, 0, [s.w, s.h, e.d]); e.now.copy(e.m); c.list.push({ m: e.m.clone(), c: s.base, r: s.r }); c.entries.push(e); e.pos = new THREE.Vector3(s.x, s.y + s.h / 2, DEPTH - 0.05).applyMatrix4(m); });
    wood.parts.push(...q.parts); c.mesh = booksMesh(c.list, spines.tex); c.mesh.userData.case = c; c.mesh.frustumCulled = false; g.add(c.mesh); c.out = new Float32Array(c.list.length); c.mids = c.list.map(b => { const e = b.m.elements; return [e[12] + (b.flat ? e[4] / 2 : 0), e[13]]; });
    if (face) { const f = coverBook(face.book, art), fw = face.w || 0.47, s = fw / FACE_W, e = c.entries.find(e => e.book === face.book); f.scale.setScalar(s); f.position.set(face.x, face.y + 0.05, DEPTH - 0.07); f.rotation.x = -0.1; g.add(f); c.face = { e, g: f, x: face.x, y: face.y, w: fw, h: FACE_H * s, k: 0, base: s }; const p = new Kit(m), ready = finished(face.book); label(Y0, 512, 80, (x, w, h) => { x.fillStyle = ready ? '#FFC93C' : '#FFF3DC'; x.fillRect(0, 0, w, h); x.fillStyle = WOOD.ink; x.font = '400 62px Bangers, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ready ? 'Read now' : 'Coming soon', w / 2, h / 2 + 4); }, 0.5, 0.078, m.clone().multiply(mat4(face.x, face.y + 0.03, DEPTH + 0.031)), 0.52, 0.3); p.box(0.5, 0.03, 0.12, light, face.x, face.y + 0.015, DEPTH - 0.06).box(0.52, 0.095, 0.024, WOOD.ink, face.x, face.y + 0.03, DEPTH + 0.018); wood.parts.push(...p.parts); }
    if (!mine.length) soon(c, q0 => wood.parts.push(...q0.parts), light);
    c.land = (i, v) => v.set(c.mids[i][0], c.mids[i][1] + 0.2, DEPTH - 0.02).applyMatrix4(m); // plain books are 0 to fill, those from low on stand on the top shelf

    // put plain book i a little out of its row: dz out, dy up, rx tips, rz leans; what the wave does to it is added
    c.put = (i, dz = 0, dy = 0, rx = 0, rz = 0) => { const b = c.list[i], o = c.out[i]; b.m.decompose(_p, _q, _s); _p.y += dy; _p.z += dz + o * 0.075; _m.compose(_p, _q.multiply(_r.setFromEuler(_e.set(b.flat ? 0 : rx + o * 0.05, b.flat ? rx * 0.5 : 0, rz))), _s); c.mesh.setMatrixAt(i, _m); c.mesh.instanceMatrix.needsUpdate = true; };
    // a named book: k 0 in its row, about 0.5 leaning out, 1 all the way out and turned so that its cover shows
    c.pose = (e, k, t, M) => { const far = smooth(0.5, 1, k), tip = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.11, bob = far * Math.sin(t * 2.3) * 0.006; _p.set(e.x + far * 0.012, e.y + 0.002 + k * 0.012 + far * 0.02 + bob, DEPTH - 0.05 + k * 0.33); _m.compose(_p, _r.setFromEuler(_e.set(tip, -0.5 * far, far * Math.sin(t * 1.5) * 0.008)), _s.set(e.w, e.h, e.d)); return M.copy(_m); };
    c.show = (e, M) => { e.now.copy(M); c.mesh.setMatrixAt(e.i, M); c.mesh.instanceMatrix.needsUpdate = true; if (e.sheet) { e.sheet.visible = true; e.sheet.matrix.copy(M); e.sheet.matrixWorldNeedsUpdate = true; } };
    c.hop = (i, d = 0.7, big = 1) => { if (i < c.fill && !c.moves.has(i)) c.moves.set(i, { t: 0, d, big, peek: false }); }; c.peek = (i, way = 1) => { if (i < c.fill && !c.moves.has(i)) c.moves.set(i, { t: 0, d: 1.9, big: way, peek: true }); }; c.shy = 0;
    // what is under a ray: { e: a named book, plain: a plain one, x, y on the shelf }. Found on the flat front of the row, so a book that is out of it does not steal the pointer
    c.pick = (ray, near = 0.05) => { const r = ray.ray, o = _v.copy(r.origin).applyMatrix4(c.inv), d = _w.copy(r.direction).transformDirection(c.inv); if (d.z > -1e-3) return null; const sel = c.sel; if (sel && sel.k > 0.5 && !sel.fly) { const u = (DEPTH + 0.2 - o.z) / d.z, X = o.x + d.x * u, Y = o.y + d.y * u; if (X > sel.x - sel.w * 0.6 && X < sel.x + sel.w * 0.5 + 0.16 && Y > sel.y && Y < sel.y + sel.h) return { e: sel, x: X, y: Y, top: true }; }
      const u = (DEPTH - 0.05 - o.z) / d.z, X = o.x + d.x * u, Y = o.y + d.y * u; if (Math.abs(X) > CASE_W / 2 || Y < foot - 0.04 || Y > SH.at(-1) + 0.1) return null; const f = c.face; if (f && Math.abs(X - f.x) < f.w / 2 && Y > f.y && Y < f.y + f.h) return { e: f.e, x: X, y: Y, face: true }; let best = null, bd = near; for (const e of c.entries) { if (Y < e.y - 0.02 || Y > e.y + (four || low ? 0.6 : 0.74)) continue; const q = Math.max(0, Math.abs(X - e.x) - e.w / 2); if (q < bd) { bd = q; best = e; } } if (best) return { e: best, x: X, y: Y }; let p = -1; bd = 0.06; for (let i = 0; i < c.fill; i++) { if (Y < c.mids[i][1] - 0.02 || Y > c.mids[i][1] + 0.6) continue; const q = Math.abs(c.mids[i][0] - X); if (q < bd) { bd = q; p = i; } } return { plain: p, x: X, y: Y }; };
    scene.add(g); cases.push(c); const nx = c.normal.x, nz = c.normal.z, hw = CASE_W / 2, a = Math.abs(nz) > 0.5 ? [x - hw, z, x + hw, z + nz * DEPTH] : [x, z - hw, x + nx * DEPTH, z + hw]; wallBox(Math.min(a[0], a[2]), Math.min(a[1], a[3]), Math.max(a[0], a[2]), Math.max(a[1], a[3]), Y0, Y0 + top + 0.2);
    const p = new THREE.Vector3(0, 1.5, DEPTH + 0.75).applyMatrix4(m); spots.push({ kind: 'case', case: c, x: p.x, z: p.z, y: Y0, r: 1.25, at: new THREE.Vector3(0, low ? 1.5 : 2.0, DEPTH).applyMatrix4(m), face: ry + Math.PI });
    return c;
  };
  /* a low case with three shelves, for one level of a series: its books in order at the height of the hands, below them the one to begin with, face out, and plain books */
  function loftRows(c, t, mine, L, named, pal) {
    const E = INNER / 2, [y0, y1, y2] = LOFT, flip = c.part % 2; plain(y0, L, E, c.list, pal, 0.3, 0.37);
    let x = L + 0.03; for (const b of mine) { const s = spines.of.get(b); named.push({ b, ...s, row: 0, y: y2, x: x + s.w / 2 }); x += s.w + 0.008; } if (E - x > 0.5) { const top = pile(y2, E - 0.44, 0.42, c.list, pal, 3); stand(c, E - 0.23, top); plain(y2, x + 0.01, E - 0.46, c.list, pal, 0.36, 0.48); } else plain(y2, x + 0.01, E, c.list, pal, 0.36, 0.48);
    const star = mine.find(finished) || mine[0]; if (!star) { plain(y1, L, E, c.list, pal, 0.36, 0.5); return null; }
    const w = 0.37, fx = flip ? -0.42 : 0.42, px = flip ? E - 0.46 : L + 0.02; plain(y1, flip ? L : px + 0.46, fx - w / 2 - 0.05, c.list, pal, 0.36, 0.5); plain(y1, fx + w / 2 + 0.05, flip ? px - 0.02 : E, c.list, pal, 0.36, 0.5); stand(c, px + 0.2, pile(y1, px, 0.42, c.list, pal, 3)); return { book: star, x: fx, y: y1, w };
  }
  /* a topic that waits for its first books: the shelves are full of plain ones, and a card says so */
  function soon(c, give, light) { const y = c.rows[2], q = new Kit(c.m); label(c.y, 520, 200, (x, w, h) => { x.fillStyle = '#FFF6E4'; x.fillRect(0, 0, w, h); x.strokeStyle = c.topic.colour; x.lineWidth = 12; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = WOOD.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = 100; do x.font = `400 ${z}px Bangers, Impact, sans-serif`; while (x.measureText(SOON).width > w - 70 && z-- > 30); x.fillText(SOON, w / 2, h / 2 + 5); }, 0.78, 0.3, c.m.clone().multiply(mat4(0.1, y + 0.17, DEPTH + 0.05, 0, -0.12, -0.02)), 0.52, 0.3); q.box(0.82, 0.34, 0.02, WOOD.ink, 0.1, y + 0.169, DEPTH + 0.037, 0, -0.12, -0.02).box(0.5, 0.03, 0.1, light, 0.1, y + 0.012, DEPTH + 0.02); give(q); }
  /* a case with four equal shelves. With levels each has a shelf of its own, first at the top, with its name on the edge; without them the books
     are shared out. They stand in order from the left, close together; plain books, a pile and one face-out copy take the room that is left */
  function fourRows(c, t, mine, L, named, pal, q) {
    const per = Math.ceil(mine.length / 4), sets = [0, 1, 2, 3].map(r => mine.filter((b, i) => Math.min(3, t.levels ? (b.level || 1) - 1 : Math.floor(i / per)) === r)), E = INNER / 2, rest = sets.map(l => INNER - l.reduce((a, b) => a + spines.of.get(b).w + 0.004, 0)); let face = null;
    const at = [2, 3, 0, 1].find(r => rest[r] > 0.6), star = mine.find(finished) || sets[at]?.[1] || mine[0], cut = [];
    sets.forEach((set, row) => {
      const y = FOUR[3 - row], sum = INNER - rest[row], z = Math.min(1, (INNER - 0.03) / sum); let x = L + 0.008; for (const b of set) { const s = spines.of.get(b), w = s.w * z; named.push({ b, ...s, w, row, y, x: x + w / 2 }); x += w + 0.004 * z; }
      const lc = LEVEL_C[row % 6]; if (E - x > 0.12 && set.length) { q.box(0.016, 0.34, 0.28, t.levels ? lc : WOOD.cream, x + 0.012, y + 0.17, DEPTH - 0.2); x += 0.026; }
      if (row === at) { face = { book: star, x: E - 0.225, y, w: 0.385 }; plain(y, x, E - 0.445, c.list, pal, 0.34, 0.5); } else if (E - x > 0.7) { const flip = row % 2, px = flip ? x + 0.02 : E - 0.44, top = pile(y, px, 0.4, c.list, pal, 3 + flip); stand(c, px + 0.2, top); plain(y, flip ? px + 0.44 : x, flip ? E : px - 0.01, c.list, pal, 0.34, 0.5); } else plain(y, x, E, c.list, pal, 0.34, 0.5);
      if (t.levels?.[row]) cut.push([row, y]);
    });
    if (cut.length) { const P = [], N = [], U = [], I = [], w = 0.25, h = 0.036; cut.forEach(([row, y], i) => { const b = i * 4, X = L + 0.03 + w; for (const [a, d] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { P.push(X + a * w, y - 0.036 + d * h, DEPTH + 0.036); N.push(0, 0, 1); U.push((a + 1) / 2, 1 - (row + (1 - d) / 2) / 4); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); q.box(w * 2 + 0.02, h * 2 + 0.018, 0.016, WOOD.ink, X, y - 0.036, DEPTH + 0.026); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
      c.group.add(new THREE.Mesh(idAttr(geo, 0.52), toon({ vc: false, glow: 0.3, map: canvasTex(640, 368, (x, W, H) => { t.levels.slice(0, 4).forEach((n, i) => { const Y = i * 92, lite = i === 1; x.fillStyle = LEVEL_C[i]; x.fillRect(0, Y, W, 92); x.fillStyle = x.strokeStyle = lite ? '#1D1230' : '#FFF6E4'; x.textBaseline = 'alphabetic'; let z = 80; do x.font = `400 ${z}px Bangers, Impact, sans-serif`; while (x.measureText(`${i + 1}  ${n}`).width > W - 104 - i * 28 && z-- > 30); x.fillText(`${i + 1}  ${n}`, 24, Y + 46 + z * 0.355); dotsOf(x, i + 1, W - 26 - i * 14 - 12, Y + 46, 10, 28, x.fillStyle); }); }) }))); }
    return face;
  }
  function stand(c, x, y) { const kit = new Kit(c.m), t = c.topic; const n = cases.length % 3; if (n === 0) kit.lathe([[0, 0], [0.05, 0], [0.062, 0.05], [0.04, 0.1], [0.046, 0.12], [0, 0.12]], t.colour, x, y, DEPTH - 0.2, 16); if (n === 0) for (let i = 0; i < 7; i++) { const a = i * 0.9, l = i ? 0.42 : 0; kit.add(new THREE.ConeGeometry(0.02, 0.13, 5).translate(0, 0.065, 0), i % 2 ? '#3E8E57' : '#2C6E4A', mat4(x, y + 0.11, DEPTH - 0.2, a, l, 0)); } else if (n === 1) kit.box(0.17, 0.13, 0.05, '#F4E8D2', x, y + 0.066, DEPTH - 0.18, 0.2, -0.1).box(0.13, 0.09, 0.052, t.colour, x, y + 0.068, DEPTH - 0.178, 0.2, -0.1); else kit.cyl(0.045, 0.038, 0.1, '#F4E8D2', x, y + 0.05, DEPTH - 0.19, 16).ring(0.028, 0.008, '#F4E8D2', x + 0.05, y + 0.05, DEPTH - 0.19); (c.kit || k).parts.push(...kit.parts); }
  for (const t of topics) { const L = places[t.id] || []; L.forEach((p, i) => addCase(t, p, i, L.length)); }
  printLabels();

  /* a named book in the air: from its place on the shelf to the reader's eyes, and the same way back. to(M4, wide): where its cover should end up */
  const A = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, B = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
  const flights = new Set();
  const launch = (e, view) => { const f = e.fly || { e, k: 0, dir: 1, view }; f.dir = 1; f.view = view; e.fly = f; lend(e); flights.add(f); return f; };
  const fly = (f, dt, t) => { const e = f.e, c = e.case; f.k = Math.max(0, Math.min(1, f.k + f.dir * dt / (f.quick ? 0.06 : f.dir > 0 ? 0.82 : 0.62)));
    if (f.hidden) { if (e.sheet) e.sheet.visible = false; c.mesh.setMatrixAt(e.i, _n.makeScale(0, 0, 0)); c.mesh.instanceMatrix.needsUpdate = true; return; }
    if (f.dir < 0 && f.k <= 0) { e.fly = null; flights.delete(f); e.k = Math.max(e.k, 0.001); c.show(e, c.pose(e, e.k, t, _n)); return; }
    const K = f.k, u = K * K * K * (K * (6 * K - 15) + 10), out = smooth(0, 0.45, K); c.pose(e, e.k, t, _n).premultiply(c.m).decompose(A.p, A.q, A.s); f.view(B.p, B.q, B, e); B.q.multiply(turn); // B.p: the middle of the cover
    B.s.set(0.045, B.high, B.high / 1.40625); _v.set(B.s.x * 0.506, B.s.y / 2, -B.s.z / 2).applyQuaternion(B.q); B.p.sub(_v);
    A.p.addScaledVector(c.normal, 0.24 * out * (1 - u)); A.p.y += Math.sin(u * Math.PI) * 0.05; _p.lerpVectors(A.p, B.p, u); _q.slerpQuaternions(A.q, B.q, smooth(0.08, 0.86, K)); _s.lerpVectors(A.s, B.s, u); _s.z = A.s.z + (B.s.z - A.s.z) * smooth(0.05, 0.5, K); c.show(e, _n.compose(_p, _q, _s).premultiply(c.inv)); coverM.uniforms.uGlow.value = 0.35 + 0.65 * u; }; // near the eyes it takes on the true colours of the page

  /* each frame: the wave that runs along the spines, hops and peeks of plain books, and flights */
  const out = u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; let idleHop = 1, mc, mdt, lu = 0, lcase = null;
  const moveBook = (a, i) => {
    const c = mc, k0 = a.t / a.d; a.t += mdt; const k = Math.min(1, a.t / a.d);
    if (a.peek) { const e = k < 0.07 ? -0.12 * Math.sin(k / 0.07 * Math.PI) : k < 0.26 ? out((k - 0.07) / 0.19) : k < 0.74 ? 1 : k < 0.84 ? 1 - ((k - 0.74) / 0.1) ** 2 : -0.12 * Math.exp((0.84 - k) * 26) * Math.sin((k - 0.84) * 60), l = k > 0.26 && k < 0.74 ? (k - 0.26) / 0.48 : 0; c.put(i, e * 0.16, Math.max(0, e) * 0.012, e * 0.12, l ? Math.sin(l * Math.PI * 2) * 0.2 * a.big : 0); if (k0 < 0.84 && k >= 0.84) for (const n of [-2, -1, 1, 2]) if (i + n >= 0 && i + n < c.fill) c.hop(i + n, 0.4, 0.7 / Math.abs(n)); }
    else { const w = Math.sin(k * Math.PI); c.put(i, w * 0.07 * a.big, Math.abs(Math.sin(k * Math.PI * 2)) * 0.035 * a.big, w * -0.08, Math.sin(k * Math.PI * 4) * 0.09 * (1 - k) * a.big); } if (k >= 1) { c.put(i); c.moves.delete(i); }
  };
  const bump = d => d >= 1 ? 0 : (1 - d * d) ** 2;
  ticks.push((t, dt, cam, me) => { idleHop -= dt; if (idleHop < 0) { idleHop = 0.8 + Math.random() * 1.6; const c = cases[Math.floor(Math.random() * cases.length)], i = Math.floor(Math.random() * c.fill); if (Math.random() < 0.3 && !c.sel) c.peek(i, Math.random() < 0.5 ? 1 : -1); else c.hop(i, 0.5 + Math.random() * 0.4, 0.7 + Math.random() * 0.4); }
    for (let n = 0; n < cases.length; n++) { const c = cases[n], w = c.aim; c.shy -= dt; let gx = w.x, gy = w.y, ga = 0, close = null;
      if (c.sel) { gx = c.sel.x; gy = c.sel.y; ga = 1; } else if (me && !c.off && Math.abs((me.base || 0) - c.y) < 1.2) { const u = (me.x - c.x) * c.normal.z - (me.z - c.z) * c.normal.x, v = (me.x - c.x) * c.normal.x + (me.z - c.z) * c.normal.z, near = v > 0 && Math.abs(u) < 1.35 ? 1 - smooth(1.35, 2.0, v) : 0; if (near > 0) { gx = Math.max(-1, Math.min(1, u)); gy = c.rows[2]; ga = near * (1 - smooth(1.1, 1.35, Math.abs(u))); let bd = 0.42; for (const e of c.entries) if (e.row === c.near) { const d = Math.abs(e.x - gx) - (e === c.close ? 0.05 : 0); if (d < bd) { bd = d; close = e; } }
          const way = Math.sign(u - lu) || 1; if (lcase !== c) { lcase = c; lu = u; } if (me.speed > 1 && c.shy < 0) { c.shy = 3 + Math.random() * 2; let b = -1, bd = 9; for (let i = c.low; i < c.fill; i++) { const d = Math.abs(c.mids[i][0] - u - way * 0.32); if (d < bd && !c.moves.has(i)) { bd = d; b = i; } } if (b >= 0) c.peek(b, -way); } lu = u; } }
      c.close = close; if (ga > 0) c.awake = 1.2; else c.awake -= dt; if (c.awake > 0) {
        if (w.a < 0.02 && ga > 0) { w.x = gx; w.y = gy; w.xV = w.yV = 0; } glide(w, 'x', gx, c.sel ? 0.13 : 0.16, dt); glide(w, 'y', gy, 0.14, dt); glide(w, 'a', ga, 0.2, dt); let moved = false;
        for (const e of c.entries) { if (e.fly) { glide(e, 'k', c.sel === e ? 1 : 0, 0.2, dt); continue; } const r = bump(Math.abs(e.y - w.y) / 0.6), pass = w.a * r * bump(Math.abs(e.x - w.x) / 0.36), goal = c.sel === e ? 1 : c.sel ? pass * 0.3 : e === close ? 0.52 * w.a : pass * 0.2, k0 = e.k; glide(e, 'k', goal, goal > e.k ? 0.15 : 0.19, dt); if (Math.abs(e.k) < 1e-4 && !goal) e.k = e.kV = 0; if (e.k > 0.34) lend(e); else if (e.sheet && e.k < 0.3) giveBack(e); if (e.k !== k0 || e.k > 0.5) c.show(e, c.pose(e, e.k, t, _n)); }
        for (let i = 0; i < c.fill; i++) { const q = c.mids[i], d = Math.abs(q[0] - w.x) / 0.5, z = d < 1 ? w.a * bump(d) * bump(Math.abs(q[1] - w.y) / 0.6) : 0; if (Math.abs(z - c.out[i]) > 4e-4 || (!z && c.out[i])) { c.out[i] = z; if (!c.moves.has(i)) c.put(i); } }
      }
      const f = c.face; if (f) { const g = c.sel && c.sel === f.e ? 1 : 0; if (g || f.k > 1e-3) { glide(f, 'k', g, 0.16, dt); f.g.scale.setScalar(f.base * (1 + f.k * 0.05)); f.g.position.z = DEPTH - 0.07 + f.k * 0.03; } } }
    mdt = dt; for (let n = 0; n < cases.length; n++) { mc = cases[n]; if (mc.moves.size) mc.moves.forEach(moveBook); } });
  // from the hall below one sees the cases of the loft as one thing: all their books in one mesh, as they stood at the start
  { const L = cases.filter(c => c.y > 0).flatMap(c => c.list.map(b => ({ m: c.m.clone().multiply(b.m), c: b.c, r: b.r }))); if (L.length) { const m = booksMesh(L, spines.tex); m.geometry.setIndex(Array.from(m.geometry.index.array.slice(0, 24))); m.name = 'loft books'; scene.add(m); } }
  Object.assign(cases, { launch, fly: (dt, t) => { for (const f of flights) fly(f, dt, t); }, flights, spines });
  return cases;
}

/* a single book shown face out, or in someone's hands: cover forward, standing on y = 0 */
export const FACE_W = 0.3, FACE_H = 0.422; let coverMat;
export function coverBook(book, art) {
  const g = new THREE.Group(), d = 0.045, k = new Kit(), c = '#FFF3DC', edge = art.colour(book), [u, v, w, h] = art.rect(book); coverMat ||= toon({ map: art.tex, vc: false, glow: 0.35 });
  k.box(FACE_W, FACE_H, 0.006, edge, 0, FACE_H / 2, -d); k.box(0.008, FACE_H, d, edge, -FACE_W / 2 + 0.004, FACE_H / 2, -d / 2); k.box(FACE_W, FACE_H, 0.006, edge, 0, FACE_H / 2, -0.003); k.box(FACE_W - 0.014, FACE_H - 0.016, d - 0.012, c, 0, FACE_H / 2, -d / 2);
  const f = new THREE.PlaneGeometry(FACE_W, FACE_H), q = f.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, u + q.getX(i) * w, v + q.getY(i) * h); const m = new THREE.Mesh(idAttr(f, 0.44), coverMat); m.position.set(0, FACE_H / 2, 0.001); const b = k.mesh(); b.name = 'boards'; g.add(b, m); return g;
}
