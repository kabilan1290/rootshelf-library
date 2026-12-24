/* The spines: every planned book gets its own, drawn here and packed on one sheet.
   A spine shows what the book teaches (big), its story title (small), a little picture for the topic,
   and how much of it is finished. Sizes are in metres on the shelf. */
import * as THREE from './three.js';
import { finished } from './books.js';

const INK = '#1D1230', CREAM = '#FFF3DC', GOLD = '#FFC93C', BANG = 'Bangers, Impact, sans-serif', GRO = '"Space Grotesk", Arial, sans-serif', COM = '"Comic Neue", "Comic Sans MS", sans-serif';
// one line drawing for each topic, on a 100 x 100 square
const PIC = {
  string: 'M20 26a9 9 0 1 0 .1 0zM80 22a9 9 0 1 0 .1 0zM24 78a9 9 0 1 0 .1 0zM78 66a9 9 0 1 0 .1 0zM29 34l42-2M22 44l2 34M32 82l38-10M28 40l44 30', knight: 'M24 88V44a26 30 0 0 1 52 0v44zM24 52h52M50 52v36M34 64h6M34 76h6M50 14V6q14-4 24 6', stars: 'M50 8l6 16 16 6-16 6-6 16-6-16-16-6 16-6zM22 60l4 9 9 4-9 4-4 9-4-9-9-4 9-4zM76 58l4 9 9 4-9 4-4 9-4-9-9-4 9-4z', crew: 'M62 12a38 38 0 1 0 26 58a34 34 0 0 1-26-58zM70 34a7 7 0 1 0 .1 0zM84 52a5 5 0 1 0 .1 0z', butler: 'M12 72h76M20 70a30 32 0 0 1 60 0M50 38v-8M50 20a5 5 0 1 0 .1 0zM30 86l8 6 16-14', sprite: 'M50 10q26 26 22 44a22 24 0 0 1-44 0q0-12 10-20 2 10 8 10 8-12 4-34zM12 70v20h76V70', taxi: 'M12 62l8-22h60l8 22v18H12zM38 40V26h24v14M28 80a8 8 0 1 0 .1 0zM72 80a8 8 0 1 0 .1 0zM34 62h12M56 62h12',
  dragon: 'M50 14a14 14 0 1 0 .1 0zM22 42h56M50 42v46M22 42v28M78 42v28M36 88h28', tracks: 'M20 90V60q0-14 14-20l32-14M20 90V12M66 26l-14-6M66 26l-8 12M80 90V60', soup: 'M12 48h76q0 38-38 38T12 48zM74 48l12-36M36 34q-8-10 0-18M52 34q-8-10 0-18', backpack: 'M24 88V40a26 26 0 0 1 52 0v48zM38 14V8h24v6M34 56h32v18H34z', plugs: 'M34 8v24M66 8v24M22 32h56v14a28 28 0 0 1-56 0zM50 74v18',
  asked: 'M10 14h80v50H46L28 84V64H10zM32 32h36M32 47h22', oneshelf: 'M12 26h76M18 26v62M82 26v62M12 62h76M44 62V42h14v20', doors: 'M22 90V12h48v78M10 90h80M58 50v.1', cake: 'M12 86h76M18 86V56h64v30M18 68q16 12 32 0t32 0M50 56V34M50 20v.1', drawer: 'M12 14h76v74H12zM12 50h76M42 32h16M42 68h16',
  teeth: 'M14 20h72v68H14zM14 42h72M34 10v18M66 10v18M22 42l9 16 9-16 10 16 10-16 9 16 9-16', stall: 'M12 40l8-24h60l8 24zM20 40v48M80 40v48M20 62h60', lied: 'M10 88h80M14 70l22-20 16 12 28-42M80 20H62M80 20v18', bell: 'M20 74h60q-8-8-8-32a22 22 0 0 0-44 0q0 24-8 32zM44 88h12M50 20v-8', chair: 'M30 10v80M30 54h42v36M30 14h8v40', shoebox: 'M10 34h80v14H10zM16 48h68v40H16zM34 34V12h30v22M42 66h16', shake: 'M20 10h60v80H20zM34 32h32M34 48h32M34 74q8-12 14 0t18-4', name: 'M50 8a42 42 0 1 0 .1 0zM40 72V28h14q14 0 14 12t-14 12H40M54 52l14 20',
  slides: 'M8 12h84M16 12v52h68V12M50 64v26M34 90h32M30 50l14-14 10 8 16-18', print: 'M12 20h76v36H12zM22 56l8 14 8-14 8 14 8-14 8 14 8-14 8 14M36 36v.1M64 36v.1', keys: 'M30 30a16 16 0 1 0 .1 0zM30 62v30M30 78h12M70 30a16 16 0 1 0 .1 0zM70 62v30M70 78h12', lights: 'M30 10h40M50 10v20M22 58q0-28 28-28t28 28zM42 58q8 14 16 0M26 78l-8 10M50 80v12M74 78l8 10', buyer: 'M10 50a40 40 0 0 1 80 0zM50 50v32q0 10-10 10t-10-8M50 10v-6',
  whisper: 'M8 24h84v54H8zM8 26l42 30 42-30', oneword: 'M8 32h36v36H8zM58 32h34M58 50h34M58 68h18', liar: 'M10 14h80v52H48L28 88V66H10zM40 32q10-12 20 0t-10 14M50 57v.1', goldfish: 'M42 12a30 30 0 1 0 .1 0zM64 64l26 26M32 42a10 10 0 0 1 10-10',
  party: 'M50 50L18 20M50 50L84 22M50 50L16 82M50 50L84 82M50 44a6 6 0 1 0 .1 0zM18 14a5 5 0 1 0 .1 0zM84 16a5 5 0 1 0 .1 0zM16 78a5 5 0 1 0 .1 0zM84 78a5 5 0 1 0 .1 0z', ghost: 'M20 90V44a30 30 0 0 1 60 0v46L65 78 50 90 35 78zM40 42v8M60 42v8',
  council: 'M10 12h22v32H10zM39 12h22v32H39zM68 12h22v32H68zM10 56h22v32H10zM68 56h22v32H68zM50 60v26M42 78l8 9 8-9', scrap: 'M34 70a32 32 0 1 1 32 0v8H34zM38 91h24', giant: 'M10 12h80L61 50v26L39 90V50z', oven: 'M18 46h64v44H18zM32 46V30a18 18 0 0 1 35-6M50 62v12', hands: 'M6 50q44-54 88 0q-44 54-88 0zM50 38a12 12 0 1 0 .1 0z', champion: 'M28 12h44v26a22 22 0 0 1-44 0zM28 20H10q0 24 22 26M72 20h18q0 24-22 26M50 60v26M30 88h40',
  chef: 'M50 8a42 42 0 1 0 .1 0zM50 28a22 22 0 1 0 .1 0zM50 50v.1', ten: 'M50 86L15 50a20 20 0 0 1 35-26a20 20 0 0 1 35 26z', price: 'M12 12h38l42 42-38 38-42-42zM32 30v.1', air: 'M10 74a40 40 0 1 1 80 0M50 74L72 40M16 90h68', slice: 'M46 54V14a40 40 0 1 0 40 40zM60 40V10a30 30 0 0 1 30 30z', map: 'M50 8a42 42 0 1 0 .1 0zM68 32L58 58 32 68 42 42z',
  vault: 'M36 10l-8 80M72 10l-8 80M10 34h80M10 66h80', bank: 'M62 8v52a21 21 0 0 1-42 0V42l-10 14M20 42l11 14M52 8h20', letterbox: 'M28 32a18 18 0 1 0 .1 0zM46 50h46v18M74 50v14', comma: 'M20 14h22v26L24 66M60 14h22v26L64 66', knock: 'M60 22h32v56H60zM6 26h36M32 14l12 12-12 12M6 74h36M32 62l12 12-12 12M6 50h38', patch: 'M22 50L50 22a20 20 0 0 1 28 28L50 78a20 20 0 0 1-28-28zM43 50v.1M57 50v.1M50 43v.1M50 57v.1',
  talkback: 'M10 14h80v52H48L28 88V66H10zM38 30L28 40l10 10M62 30l10 10-10 10', roomtwelve: 'M14 76h72M20 76a30 30 0 0 1 60 0M50 46V34M42 32h16', flour: 'M30 20h40l-6 16q22 14 22 36t-14 18H28q-14 0-14-18t22-36zM36 36h28M40 62h20', toolong: 'M6 34h22v30H6zM28 34h22v30H28zM50 34h22v30H50zM80 22l14 10-8 16', locked: 'M20 46h60v44H20zM32 46V30a18 18 0 0 1 36 0v16M50 62v12', pipe: 'M34 84q-6-10-6-34a22 22 0 0 1 44 0q0 14-12 20t-10 20-16 2M40 50a10 10 0 0 1 20 0', everykey: 'M14 76V28l20 20 16-30 16 30 20-20v48zM14 90h72', logs: 'M12 16h60M12 34h40M12 52h22M60 46a18 18 0 1 0 .1 0zM74 77l14 14',
  fall: 'M50 30a20 20 0 1 0 .1 0zM30 40Q2 54 8 64q42 22 84 0q6-10-22-24', box: 'M12 30l38-20 38 20v42L50 92 12 72zM12 30l38 20 38-20M50 50v42', recipe: 'M28 6q0 24 44 44T28 94M72 6q0 24-44 44t44 44M34 20h32M34 80h32', army: 'M50 8l36 12v28q0 30-36 44q-36-14-36-44V20zM50 30v36M32 48h36', twin: 'M50 8a42 42 0 1 0 .1 0zM50 26v26l20 12', rain: 'M58 6L20 56h28l-8 38 40-52H54z',
  snowball: 'M14 88V70M38 88V54M62 88V34M86 88V10', night: 'M60 8a43 43 0 1 0 32 58A36 36 0 0 1 60 8z', queue: 'M18 18v.1M50 18v.1M82 18v.1M18 40v46M50 40v46M82 40v46', ship: 'M50 26v64M30 42h40M12 58q4 32 38 32q34 0 38-32M50 8a9 9 0 1 0 .1 0z', jam: 'M8 66h84V50l-16-6-12-20H34L22 44 8 50zM28 74v.1M72 74v.1', dealer: 'M28 8h44v84H28zM50 26l12 18-12 18-12-18zM46 80h8'
};
const mixc = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const light = c => { const q = new THREE.Color(c); return q.r * 0.3 + q.g * 0.59 + q.b * 0.11; };
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };
export const chaptersOf = b => { const c = b.chapters; return Array.isArray(c) ? c.length : c > 0 ? c : 0; };
export const teaches = b => b.short || b.about;
export const status = b => b.of > b.out ? `Chapter ${b.out} of ${b.of} is out, ${b.pages} pages` : chaptersOf(b) > 1 ? `${chaptersOf(b)} chapters, ${b.pages} pages` : amount(b); // the longer line for lists and cards
export const amount = b => { const c = chaptersOf(b); return c > 1 ? `${c} chapters` : `${b.pages} pages`; };

/* A series, meaning a topic with levels, is bound alike, like the volumes of one long manga: all as tall as each other,
   a big number at the top, and a colour and one to four dots for the level it belongs to. */
export const LEVEL_C = ['#3B9468', '#E8A92C', '#4C66C9', '#CF4D45', '#7E60B8', '#DB7C98'], SERIES_H = 0.548;
export const dotsOf = (x, n, cx, cy, r, gap, c) => { x.fillStyle = c; for (let i = 0; i < n; i++) { x.beginPath(); x.arc(cx + (i - (n - 1) / 2) * gap, cy, r, 0, 7); x.fill(); } };
/* size and paint of one spine: w, h in metres; n: its place among the books of its topic */
export function spineLook(b, t, n) {
  const s = hash(b.id), long = teaches(b).length > 15, ready = finished(b);
  if (t.levels && b.level) return { w: 0.186, h: SERIES_H, base: [CREAM, mixc(t.colour, CREAM, 0.12), mixc(t.dark, INK, 0.42), INK][(b.level - 1) % 4], style: 0, s, series: 1 };
  const paint = [t.colour, CREAM, mixc(t.dark, INK, 0.35), mixc(t.dark, t.colour, 0.45), mixc(t.colour, CREAM, 0.55), INK][(n + (ready ? 0 : 0)) % 6];
  return { w: (long ? 0.186 : 0.15) + s * 0.022, h: ready ? 0.685 : 0.585 + ((s * 7) % 1) * 0.085, base: paint, style: (n * 5 + Math.floor(s * 5)) % 5, s };
}
// follows a path written like an SVG one (M L H V Q T A Z, big or small letters; arcs are parts of circles)
function trace(x, d) {
  let X = 0, Y = 0, sx = 0, sy = 0, cx = 0, cy = 0; x.beginPath();
  for (const [, c, a] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) { const n = (a.match(/-?\d*\.?\d+/g) || []).map(Number), k = c.toLowerCase(), rel = c === k, size = { m: 2, l: 2, h: 1, v: 1, q: 4, t: 2, a: 7, z: 0 }[k]; let i = 0;
    do { const [p, q, u, v, w, g, h] = n.slice(i, i + size), ox = rel ? X : 0, oy = rel ? Y : 0;
      if (k === 'z') { x.closePath(); X = sx; Y = sy; } else if (k === 'm' && i === 0) { X = sx = ox + p; Y = sy = oy + q; x.moveTo(X, Y); } else if (k === 'm' || k === 'l') { X = ox + p; Y = oy + q; x.lineTo(X, Y); } else if (k === 'h') { X = ox + p; x.lineTo(X, Y); } else if (k === 'v') { Y = oy + p; x.lineTo(X, Y); }
      else if (k === 'q') { cx = ox + p; cy = oy + q; X = ox + u; Y = oy + v; x.quadraticCurveTo(cx, cy, X, Y); } else if (k === 't') { cx = 2 * X - cx; cy = 2 * Y - cy; X = ox + p; Y = oy + q; x.quadraticCurveTo(cx, cy, X, Y); }
      else if (k === 'a') { const ex = ox + g, ey = oy + h, dx = (ex - X) / 2, dy = (ey - Y) / 2, l = Math.hypot(dx, dy), R = Math.max(p, l), m = Math.sqrt(Math.max(0, R * R - l * l)) / (l || 1) * (v === w ? -1 : 1), mx = X + dx - dy * m, my = Y + dy + dx * m; x.arc(mx, my, R, Math.atan2(Y - my, X - mx), Math.atan2(ey - my, ex - mx), !w); X = ex; Y = ey; }
      if (k !== 'q' && k !== 't') { cx = X; cy = Y; } i += size || 1; } while (i < n.length); }
}
function wrap(x, words, w) { const L = ['']; for (const q of words) { const a = L.at(-1), z = a ? a + ' ' + q : q; if (a && x.measureText(z).width > w) L.push(q); else L[L.length - 1] = z; } return L; }
// the biggest size at which the words fit in w x h, on one to three lines
function fit(x, text, font, w, h, most, lh = 0.94) { let best = null; const words = text.split(' '); for (let s = Math.floor(most); s > 6; s -= 1) { x.font = font(s); const L = wrap(x, words, w); if (L.length * s * lh <= h && L.every(l => x.measureText(l).width <= w)) { best = { s, L }; break; } } return best || { s: 7, L: [text] }; }

function drawVolume(x, X, Y, W, H, b, t, k) {
  const dark = light(k.base) < 0.5, ink = dark ? CREAM : INK, lc = LEVEL_C[(b.level - 1) % 6], ready = finished(b), u = W / 100, foot = 72 * u, y0 = 84 * u;
  x.save(); x.beginPath(); x.rect(X - 6, Y - 6, W + 12, H + 12); x.clip(); x.translate(X, Y); x.fillStyle = k.base; x.fillRect(-6, -6, W + 12, H + 12);
  // the level: a band across the top with its dots; below it the number, as large as the spine is wide
  x.fillStyle = lc; x.fillRect(-6, -6, W + 12, 22 * u + 6); x.fillStyle = INK; x.fillRect(-6, 22 * u, W + 12, 3 * u); dotsOf(x, b.level, W / 2, 11 * u, 5.4 * u, 16 * u, light(lc) < 0.55 ? CREAM : INK);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `400 ${66 * u}px ${BANG}`; x.fillStyle = dark ? GOLD : INK; x.fillText(b.n, W / 2 - 1.5 * u, 77 * u);
  // what it teaches, running down, and the story title beside it
  const len = H - y0 - foot - 12 * u; x.save(); x.translate(0, y0 + 4 * u); x.rotate(Math.PI / 2); x.textAlign = 'left';
  const S = 13.5 * u, f1 = s => `700 ${s}px ${GRO}`, N = fit(x, b.title, f1, len, S * 2.1, S, 1.04), f2 = s => `400 ${s}px ${BANG}`, box = W - 15 * u - N.s * 1.04 * N.L.length - 4 * u, T = fit(x, teaches(b), f2, len, box, 50 * u, 0.9);
  x.font = f2(T.s); x.fillStyle = ink; const lh = T.s * 0.9, yy = -(W - 8 * u) + (box - T.L.length * lh) / 2; T.L.forEach((l, i) => x.fillText(l, 0, yy + i * lh + T.s * 0.8)); x.font = f1(N.s); x.fillStyle = dark ? mixc(t.colour, CREAM, 0.6) : '#6A3A1C'; N.L.forEach((l, i) => x.fillText(l, 0, -9 * u - (N.L.length - 1 - i) * N.s * 1.04)); x.restore();
  // the foot: its picture, or how much of it there is
  const fy = H - foot; x.fillStyle = INK; x.fillRect(-6, fy - 3 * u, W + 12, foot + 12); x.fillStyle = ready ? GOLD : mixc(lc, k.base, 0.12); x.fillRect(-6, fy, W + 12, foot + 12);
  if (ready) { const [n, w] = amount(b).split(' '); x.fillStyle = INK; x.font = `400 ${46 * u}px ${BANG}`; x.fillText(n, W / 2, fy + 41 * u); let z = 19 * u; do x.font = `700 ${z}px ${GRO}`; while (x.measureText(w).width > W * 0.84 && (z -= 0.5) > 6); x.fillText(w, W / 2, fy + 60 * u); }
  else { const q = 0.44 * u; x.save(); x.translate(W / 2 - 50 * q, fy + 2.5 * u); x.scale(q, q); x.strokeStyle = light(lc) < 0.55 ? CREAM : INK; x.lineWidth = 10; x.lineCap = x.lineJoin = 'round'; trace(x, PIC[b.id] || 'M50 14v72M14 50h72'); x.stroke(); x.restore(); x.fillStyle = INK; x.fillRect(-6, H - 24 * u, W + 12, 33 * u); x.fillStyle = CREAM; x.font = `700 ${17 * u}px ${GRO}`; x.fillText('soon', W / 2, H - 9.5 * u); }
  x.fillStyle = 'rgba(38,16,58,.2)'; x.fillRect(W * 0.9, -6, W * 0.1 + 6, H + 12); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(-6, -6, W * 0.045 + 6, H + 12); x.restore();
}
function drawSpine(x, X, Y, W, H, b, t, k) {
  const dark = light(k.base) < 0.5, ink = dark ? CREAM : INK, loud = dark ? (light(k.base) < 0.32 ? mixc(t.colour, CREAM, 0.5) : GOLD) : light(k.base) < 0.7 ? '#4A1F3D' : light(t.dark) < 0.5 ? t.dark : '#8A4A10', ready = finished(b), u = W / 100; let s = Math.floor(k.s * 9999) + 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  x.save(); x.beginPath(); x.rect(X - 6, Y - 6, W + 12, H + 12); x.clip(); x.translate(X, Y); x.fillStyle = k.base; x.fillRect(-6, -6, W + 12, H + 12);
  // what it is bound in
  x.save(); x.globalAlpha = dark ? 0.13 : 0.1; x.fillStyle = x.strokeStyle = dark ? '#FFFFFF' : t.dark; x.lineWidth = 2.2 * u;
  if (k.style === 1) for (let i = -H; i < H + W; i += 13 * u) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i - W); x.stroke(); } else if (k.style === 2) for (let j = 0, y = 0; y < H; y += 11 * u, j++) for (let i = 0; i < 9; i++) { x.beginPath(); x.arc((i + (j % 2) / 2) * 12.5 * u, y, 2 * u, 0, 7); x.fill(); } else if (k.style === 3) for (let i = 9; i < 100; i += 14) x.fillRect(i * u, 0, 4 * u, H);
  x.restore();
  // bands and raised ribs
  const band = k.style === 4 ? INK : dark ? loud : t.colour, top = 13 * u, foot = (ready ? 62 : 46) * u, pic = 64 * u;
  x.fillStyle = band; x.fillRect(-6, 9 * u, W + 12, 6 * u); x.fillRect(-6, H - 13 * u, W + 12, 5 * u); if (k.style % 2) { x.fillRect(-6, 19 * u, W + 12, 2.4 * u); x.fillRect(-6, H - 18 * u, W + 12, 2.4 * u); }
  // the picture, in a shape of its own
  const cy = 26 * u + pic / 2, plate = k.style === 0 || k.style === 3 ? 'disc' : k.style === 2 ? 'tag' : '', on = plate ? (dark ? (light(k.base) > 0.35 ? INK : loud) : t.colour) : '', pen = plate ? (light(on) < 0.55 ? CREAM : INK) : loud;
  if (plate) { x.fillStyle = on; x.beginPath(); if (plate === 'disc') x.arc(W / 2, cy, 33 * u, 0, 7); else x.roundRect(18 * u, cy - 32 * u, 64 * u, 64 * u, 9 * u); x.fill(); }
  x.save(); const q = (plate ? 0.42 : 0.6) * u; x.translate(W / 2 - 50 * q, cy - 50 * q); x.scale(q, q); x.strokeStyle = pen; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; trace(x, PIC[b.id] || 'M50 14v72M14 50h72'); x.stroke(); x.restore();
  // the words, running down: what it teaches on the right, the story title on the left
  const y0 = 26 * u + pic + 9 * u, len = H - y0 - foot - (ready ? 26 : 30) * u; x.save(); x.translate(0, y0); x.rotate(Math.PI / 2); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const small = 15.5 * u, N1 = fit(x, b.title, s => `700 ${s}px ${GRO}`, len, small * 1.05, small, 1), N = N1.s > small * 0.74 ? N1 : fit(x, b.title, s => `700 ${s}px ${GRO}`, len, small * 1.75, small * 0.86, 1.02), box = W - 17 * u - N.s * 1.02 * N.L.length - 3 * u, big = [s => `400 ${s}px ${BANG}`, s => `400 ${s}px ${BANG}`, s => `700 ${s * 0.86}px ${GRO}`, s => `400 ${s}px ${BANG}`, s => `700 ${s * 0.9}px ${COM}`][k.style], T = fit(x, teaches(b), big, len, box, 60 * u); x.font = big(T.s); x.fillStyle = ink;
  const lh = T.s * 0.94, tall = T.L.length * lh, yy = -(W - 9 * u) + (box - tall) / 2; T.L.forEach((l, i) => x.fillText(l, 0, yy + i * lh + T.s * 0.8));
  x.font = `700 ${N.s}px ${GRO}`; x.fillStyle = loud; N.L.forEach((l, i) => x.fillText(l, 0, -9.5 * u - (N.L.length - 1 - i) * N.s * 1.02)); x.restore();
  // how much of it there is
  x.textAlign = 'center'; const fy = H - 20 * u - foot;
  if (ready) { x.fillStyle = INK; x.fillRect(-6, fy - 2.5 * u, W + 12, foot + 1 * u); x.fillStyle = GOLD; x.fillRect(-6, fy, W + 12, foot - 4 * u); const [n, w] = amount(b).split(' '); x.fillStyle = INK; x.font = `400 ${40 * u}px ${BANG}`; x.fillText(n, W / 2, fy + 34 * u); let z = 19 * u; do x.font = `700 ${z}px ${GRO}`; while (x.measureText(w).width > W * 0.84 && (z -= 0.5) > 6); x.fillText(w, W / 2, fy + 51 * u); }
  else { x.save(); x.translate(W / 2, fy + foot * 0.42); x.rotate(-0.09); x.fillStyle = 'rgba(29,18,48,.85)'; x.fillRect(-35 * u, -11 * u, 74 * u, 30 * u); x.fillStyle = CREAM === k.base ? '#FFFFFF' : CREAM; x.fillRect(-38 * u, -15 * u, 76 * u, 30 * u); x.fillStyle = INK; x.font = `700 ${22 * u}px ${GRO}`; x.fillText('soon', 0, 7 * u); x.restore(); }
  // the round of the spine in two flat tones, and a few scuffs
  x.fillStyle = 'rgba(38,16,58,.2)'; x.fillRect(W * 0.9, -6, W * 0.1 + 6, H + 12); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(-6, -6, W * 0.045 + 6, H + 12);
  x.strokeStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(29,18,48,.34)'; x.lineWidth = 1.6 * u; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = r() < 0.5 ? (3 + r() * 7) * u : W - (3 + r() * 8) * u, c = r() * H, l = (6 + r() * 16) * u; x.beginPath(); x.moveTo(a, c); x.lineTo(a + (r() - 0.5) * 3 * u, c + l); x.stroke(); }
  x.restore();
}

/* all of them on one sheet. Gives { tex, canvas, of: Map(book -> { w, h, base, r: its place on the sheet }) } */
export function spineSheet(books, topics, scale = 960) {
  const of = new Map(), G = 14, WW = 2048, many = id => books.filter(b => b.topic === id).length > 6; let X = G, Y = G, row = 0; const seen = {};
  for (const b of books) { const t = topics.find(t => t.id === b.topic) || topics[0], n = seen[t.id] = (seen[t.id] ?? -1) + 1, k0 = spineLook(b, t, n), k = many(t.id) ? { ...k0, h: Math.min(k0.h, SERIES_H) } : k0, W = Math.round(k.w * scale), H = Math.round(k.h * scale); if (X + W + G > WW) { X = G; Y += row + G; row = 0; } of.set(b, { ...k, t, px: [X, Y, W, H] }); X += W + G; row = Math.max(row, H); }
  const HH = Math.ceil((Y + row + G) / 4) * 4, c = document.createElement('canvas'); c.width = WW; c.height = HH; const x = c.getContext('2d'); x.fillStyle = '#6A4A55'; x.fillRect(0, 0, WW, HH);
  for (const [b, k] of of) { (k.series ? drawVolume : drawSpine)(x, ...k.px, b, k.t, k); const [a, d, W, H] = k.px; k.r = [a / WW, 1 - (d + H) / HH, W / WW, H / HH]; }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; return { tex, canvas: c, of };
}
