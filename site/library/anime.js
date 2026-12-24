/* Anime figures: a sculpted head with a drawn face, hair in separate locks, clothes and hair that lag
   behind the body. The same people act in the room and in the manga. */
import * as THREE from './three.js';
import { Kit, toon, canvasTex, idAttr, softBox } from './look.js';
import { solid, bend, inked, patch, softSkin } from './skin.js';
import { HAIR, BODY, BOLT } from './shapes.js';
const G = () => new THREE.Group(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const at = (p, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); p.add(m); return m; };
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tab = (T, y) => { let i = 1; while (i < T.length - 1 && T[i][0] < y) i++; const a = T[i - 1], b = T[i], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), s = k * k * (3 - 2 * k) * 0.4 + k * 0.6; return a.map((v, n) => lerp(v, b[n], s)); };

/* ---- head: rows from chin to crown, [height, half width, front, back] ---- */
const HEAD = [[0, 0.0015, 0.058, 0.055], [0.0045, 0.027, 0.083, 0.032], [0.013, 0.043, 0.0915, 0.016], [0.032, 0.064, 0.099, -0.022], [0.058, 0.0795, 0.1, -0.058], [0.085, 0.0895, 0.1, -0.084], [0.12, 0.095, 0.102, -0.108], [0.16, 0.099, 0.103, -0.122], [0.2, 0.097, 0.099, -0.122], [0.235, 0.083, 0.084, -0.106], [0.26, 0.058, 0.058, -0.078], [0.275, 0.028, 0.028, -0.045], [0.28, 0.001, -0.005, -0.012]];
const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
export function headGeo() { // rows and columns stand closer together where the face is, so the profile keeps its nose, lips and chin
  const R = 44, R0 = 31, S = 40, F = 28, p = [], uv = [], idx = [];
  for (let r = 0; r <= R; r++) { const y = r <= R0 ? 0.135 * (1 - Math.cos(r / R0 * Math.PI / 2)) ** 0.8 : 0.135 + 0.145 * Math.sin((r - R0) / (R - R0) * Math.PI / 2), [, w, f, b] = tab(HEAD, y); for (let s = 0; s <= S; s++) { const u = s <= F ? s / F : (s - F) / (S - F), a = s <= F ? Math.PI * (u + 0.09 * Math.sin(u * Math.PI * 2)) : Math.PI * (1 + u), c = Math.cos(a), n = s === F || s === S ? 0 : Math.sin(a), e = n > 0 ? 0.86 : 1, x = Math.sign(c) * Math.abs(c) ** 0.92 * w, z0 = b + (f - b) * 0.42; let z = n > 0 ? z0 + Math.abs(n) ** e * (f - z0) : z0 - Math.abs(n) ** e * (z0 - b);
    if (n > 0) {
      const t = clamp((0.128 - y) / 0.047, 0, 1), nose = y > 0.081 ? 0.0165 * t ** 1.35 : 0.0165 * clamp((y - 0.0685) / 0.0125, 0, 1) ** 0.6; z += Math.exp(-((x / (0.0085 + 0.004 * t)) ** 2)) * nose; // bridge, tip, and the small step under it
      z -= bump(Math.abs(x), 0.045, 0.026) * bump(y, 0.112, 0.03) * 0.004 + bump(x, 0, 0.03) * bump(y, 0.122, 0.014) * 0.003; // eye hollows and the dip under the brow
      z += bump(x, 0, 0.024) * (0.0019 * bump(y, 0.0545, 0.0055) + 0.0014 * bump(y, 0.041, 0.0055) - 0.0012 * bump(y, 0.0475, 0.003) - 0.0022 * bump(y, 0.030, 0.007)) + bump(x, 0, 0.034) * bump(y, 0.013, 0.012) * 0.003; // lips and chin
    }
    p.push(x, y, z); uv.push(n > 0.02 ? (x + 0.1) / 0.2 : -1, y / 0.2); } }
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) { const a = r * (S + 1) + s, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// only the band of the face where brows can be
function browGeo(g) { const y = g.attributes.position, u = g.attributes.uv, q = g.index.array, out = []; for (let i = 0; i < q.length; i += 3) if ([0, 1, 2].every(k => y.getY(q[i + k]) > 0.1 && y.getY(q[i + k]) < 0.19 && u.getX(q[i + k]) >= 0)) out.push(q[i], q[i + 1], q[i + 2]); const b = new THREE.BufferGeometry(); for (const n in g.attributes) b.setAttribute(n, g.attributes[n]); b.setIndex(out); return b; }
/* ---- the face: drawn on a 512 x 512 square that covers 0.2 m, chin at the bottom ---- */
export const FACES = {
  calm: {}, smile: { mouth: 'smile', brow: 0.05 }, grin: { mouth: 'grin', brow: 0.1, open: 0.95 }, happy: { eyes: 'happy', mouth: 'grin', brow: 0.2, blush: 1 }, sleepy: { open: 0.35, mouth: 'flat' }, blink: { eyes: 'shut' },
  think: { look: [0.35, 0.25], mouth: 'side', brow: -0.12, tilt: 1 }, glare: { brow: -0.55, open: 0.62, mouth: 'flat', browY: -22, small: 0.9, look: [0, 0.3] }, serious: { brow: -0.5, open: 0.82, mouth: 'flat', browY: -14 }, angry: { brow: -0.8, open: 0.84, mouth: 'grit', browY: -20, small: 0.8 }, shock: { small: 0.55, open: 1.18, mouth: 'gape', browY: 16, brow: 0.2 }, worry: { brow: 0.55, mouth: 'wave', sweat: 1, small: 0.85 }, shout: { brow: -0.7, open: 1.08, mouth: 'shout', small: 0.72, browY: -10 }, smirk: { mouth: 'smirk', brow: -0.18, open: 0.78 }, sad: { brow: 0.6, open: 0.7, look: [0, -0.35], mouth: 'frown' }, talk: { mouth: 'talk' },
  sleep: { eyes: 'sleep', mouth: 'doze', brow: 0.2, browY: -5 }, drowsy: { open: 0.24, low: 0.72, look: [0, -0.35], mouth: 'calm', brow: 0.24, browY: -4 }, oneeye: { open: 0.42, low: 0.8, one: 1, mouth: 'smirk', brow: 0.12, browY: 2 }, read: { open: 0.26, low: 0.86, look: [0, -0.5], mouth: 'calm', brow: 0.06, browY: -4 }, amused: { open: 0.3, low: 0.86, look: [0, -0.5], mouth: 'smirk', brow: 0.12 }, wow: { small: 0.86, open: 1.16, mouth: 'gape', browY: 15, brow: 0.22, blush: 1 }
};
export function drawFace(x, e = {}, c = {}, bx) {
  if (bx) bx.clearRect(0, 0, 512, 512);
  const skin2 = c.shade || '#D98B66', line = c.line || '#2A1522', iris = c.iris || '#8A3B2A', iris2 = c.iris2 || '#E58A4E', brow = c.brow || '#2A2036', S = 512, L = (e.look || [0, 0]); x.clearRect(0, 0, S, S); x.lineCap = 'round'; x.lineJoin = 'round';
  const Y = v => S - v / 0.2 * S, X = v => S / 2 + v / 0.2 * S;
  for (const s of [-1, 1]) {
    x.save(); x.translate(X(s * 0.0455), Y(0.108)); x.scale(s * 1.2, 1.24); x.rotate(c.droop || 0); const o = clamp(e.open ?? 1, 0, 1.25) * (c.lid ?? 1), w = 60, up = 47 * o, dn = 40 * (e.low ?? Math.min(1, o * 1.05)), nap = e.eyes === 'sleep' || (e.one && s === e.one);
    if (e.blush) { x.fillStyle = 'rgba(226,92,84,.35)'; x.beginPath(); x.ellipse(16, 66, 40, 15, 0, 0, 7); x.fill(); }
    if (nap) { // asleep: the lid lies on the cheek, a full dark line with three soft lashes and a faint fold above
      x.fillStyle = line; x.beginPath(); x.moveTo(-w * 0.86, 6); x.bezierCurveTo(-w * 0.5, 33, w * 0.45, 35, w * 1.0, 3); x.bezierCurveTo(w * 0.55, 23, -w * 0.4, 22, -w * 0.86, 6); x.fill(); x.strokeStyle = line; x.lineWidth = 5; x.beginPath(); for (const [a, b, p, q] of [[0.93, 8, 1.2, 15], [0.66, 19, 0.88, 31], [0.32, 26, 0.44, 40]]) { x.moveTo(w * a, b); x.lineTo(w * p, q); } x.stroke();
      x.strokeStyle = skin2; x.lineWidth = 3.4; x.beginPath(); x.moveTo(-w * 0.5, -10); x.quadraticCurveTo(w * 0.2, -25, w * 0.86, -12); x.stroke(); }
    else if (e.eyes === 'happy' || e.eyes === 'shut') { const h = e.eyes === 'happy' ? -26 : 20; x.strokeStyle = line; x.lineWidth = 11; x.beginPath(); x.moveTo(-w * 0.84, 10); x.quadraticCurveTo(4, 10 + h * 1.7, w * 0.95, 6); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(w * 0.8, 8); x.lineTo(w * 1.08, e.eyes === 'happy' ? 18 : -6); x.stroke(); }
    else {
      const eye = () => { x.beginPath(); x.moveTo(-w * 0.86, 13); x.bezierCurveTo(-w * 0.74, -up * 0.8, -w * 0.2, -up * 1.12, w * 0.3, -up * 0.98); x.bezierCurveTo(w * 0.7, -up * 0.84, w * 0.98, -up * 0.36, w * 0.98, -2); x.bezierCurveTo(w * 0.88, dn * 0.62, w * 0.5, dn, w * 0.02, dn); x.bezierCurveTo(-w * 0.46, dn, -w * 0.76, dn * 0.6, -w * 0.86, 13); x.closePath(); };
      eye(); x.fillStyle = '#FFFDF6'; x.fill(); x.save(); eye(); x.clip();
      x.fillStyle = 'rgba(96,70,120,.3)'; x.fillRect(-90, -up * 1.2, 180, up * 0.55); // lid shadow
      const k = e.small ?? 1, ix = 5 + L[0] * 26 * s, iy = -L[1] * 24 + 0, rx = 29 * k, ry = 41 * k, g = x.createLinearGradient(0, iy - ry, 0, iy + ry); g.addColorStop(0, c.iris0 || '#3A0F1C'); g.addColorStop(0.48, iris); g.addColorStop(1, iris2); x.fillStyle = g; x.beginPath(); x.ellipse(ix, iy, rx, ry, 0, 0, 7); x.fill(); x.strokeStyle = line; x.lineWidth = 4.5; x.stroke();
      x.fillStyle = c.iris0 || '#2A0A16'; x.beginPath(); x.ellipse(ix, iy - 2, rx * 0.44, ry * 0.46, 0, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ix - 11 * s * k, iy - ry * 0.42, 9.5 * k, 12.5 * k, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(ix + 11 * s * k, iy + ry * 0.42, 5 * k, 6 * k, 0, 0, 7); x.fill(); x.restore();
      // upper lash: a tapered wing
      x.fillStyle = line; x.beginPath(); x.moveTo(-w * 0.93, 17); x.bezierCurveTo(-w * 0.8, -up * 0.98, -w * 0.2, -up * 1.42, w * 0.34, -up * 1.24); x.bezierCurveTo(w * 0.76, -up * 1.08, w * 1.02, -up * 0.6, w * 1.22, -up * 0.28); x.bezierCurveTo(w * 1.08, -up * 0.3, w * 1.03, -up * 0.16, w * 0.99, 5); x.bezierCurveTo(w * 0.94, -up * 0.36, w * 0.68, -up * 0.76, w * 0.3, -up * 0.9); x.bezierCurveTo(-w * 0.2, -up * 1.04, -w * 0.7, -up * 0.66, -w * 0.93, 17); x.fill();
      x.strokeStyle = line; x.lineWidth = 3.4; x.beginPath(); x.moveTo(-w * 0.22, dn + 2); x.quadraticCurveTo(w * 0.36, dn + 3, w * 0.7, dn * 0.62); x.stroke();
      x.strokeStyle = skin2; x.lineWidth = 3.4; x.beginPath(); { const f = Math.max(up, e.low ? 27 : 0); x.moveTo(-w * 0.42, -f * 1.44); x.quadraticCurveTo(w * 0.3, -f * 1.86, w * 0.94, -f * 1.1); } x.stroke();
    }
    // brow
    const b = e.brow || 0, by = -76 - (e.browY || 0) - (e.tilt && s > 0 ? 14 : 0); const B = bx || x; B.save(); B.translate(X(s * 0.0455), Y(0.108)); B.scale(s * 1.2, 1.24); B.translate(4, by); B.rotate(b * 0.62); B.fillStyle = brow; B.beginPath(); B.moveTo(-55, 1); B.quadraticCurveTo(-4, -29, 68, 0); B.quadraticCurveTo(2, 5, -47, 27); B.closePath(); B.fill(); B.restore(); x.restore();
  }
  x.fillStyle = skin2; x.beginPath(); x.moveTo(X(0.0) + 3, Y(0.087)); x.lineTo(X(0.0) + 12, Y(0.0765)); x.lineTo(X(0.0) - 2, Y(0.0765)); x.fill();
  if (c.mole) { x.fillStyle = line; x.beginPath(); x.arc(X(c.mole[0]), Y(c.mole[1]), 4.6, 0, 7); x.fill(); }
  if (c.freckles) { x.fillStyle = skin2; for (const [a, b] of [[0.03, 0.073], [0.041, 0.077], [0.052, 0.072], [0.036, 0.066], [0.047, 0.067]]) for (const q of [-1, 1]) { x.beginPath(); x.arc(X(a * q), Y(b), 3.6, 0, 7); x.fill(); } }
  const mx = X(0), my = Y(0.047); x.save(); x.translate(mx, my); x.scale(1.24, 1.2); x.translate(-mx, -my); x.strokeStyle = line; x.fillStyle = '#7A1E2A'; x.lineWidth = 6.4; // a size larger than life, so a mood reads from across the room
  const m = e.mouth || 'calm', P = f => { x.beginPath(); f(); };
  const op = (w, h, y = 0, tongue = 1) => { const lip = () => P(() => { x.moveTo(mx - w, my - 6 + y); x.quadraticCurveTo(mx, my + 2 + y, mx + w, my - 6 + y); x.bezierCurveTo(mx + w * 0.9, my + h + y, mx - w * 0.9, my + h + y, mx - w, my - 6 + y); x.closePath(); }); lip(); x.fill(); if (tongue) { x.save(); x.clip(); x.fillStyle = '#E8706A'; x.beginPath(); x.ellipse(mx, my + h * 0.82 + y, w * 0.62, h * 0.34, 0, 0, 7); x.fill(); x.fillStyle = '#FFFDF6'; x.fillRect(mx - w, my - 9 + y, w * 2, 11); x.restore(); } lip(); x.stroke(); };
  if (m === 'smile') { P(() => { x.moveTo(mx - 30, my - 5); x.quadraticCurveTo(mx, my + 13, mx + 30, my - 7); }); x.stroke(); }
  else if (m === 'calm') { P(() => { x.moveTo(mx - 20, my); x.quadraticCurveTo(mx, my + 5, mx + 20, my - 1); }); x.stroke(); }
  else if (m === 'flat') { P(() => { x.moveTo(mx - 21, my); x.lineTo(mx + 21, my); }); x.stroke(); }
  else if (m === 'side') { P(() => { x.moveTo(mx - 4, my + 2); x.quadraticCurveTo(mx + 12, my - 7, mx + 28, my + 1); }); x.stroke(); }
  else if (m === 'smirk') { P(() => { x.moveTo(mx - 22, my + 3); x.quadraticCurveTo(mx + 6, my + 7, mx + 32, my - 13); }); x.stroke(); }
  else if (m === 'frown') { P(() => { x.moveTo(mx - 22, my + 6); x.quadraticCurveTo(mx, my - 10, mx + 22, my + 6); }); x.stroke(); }
  else if (m === 'wave') { P(() => { x.moveTo(mx - 28, my + 2); x.quadraticCurveTo(mx - 14, my - 12, mx, my + 1); x.quadraticCurveTo(mx + 13, my + 12, mx + 28, my - 2); }); x.stroke(); }
  else if (m === 'doze') { P(() => { x.moveTo(mx - 15, my); x.quadraticCurveTo(mx - 2, my - 2, mx + 17, my - 3); x.quadraticCurveTo(mx + 3, my + 13, mx - 15, my); }); x.fill(); x.lineWidth = 5; x.stroke(); }
  else if (m === 'grin') op(36, 40); else if (m === 'talk') op(22, 26); else if (m === 'gape') { P(() => x.ellipse(mx, my + 6, 17, 26, 0, 0, 7)); x.fill(); x.stroke(); }
  else if (m === 'shout') { // wide at the bottom, corners pulled down: a yell, not a smile
    const lip = () => P(() => { x.moveTo(mx - 27, my - 26); x.quadraticCurveTo(mx, my - 42, mx + 27, my - 26); x.quadraticCurveTo(mx + 50, my + 4, mx + 44, my + 42); x.quadraticCurveTo(mx, my + 60, mx - 44, my + 42); x.quadraticCurveTo(mx - 50, my + 4, mx - 27, my - 26); x.closePath(); }); lip(); x.fill(); x.save(); x.clip(); x.fillStyle = '#E8706A'; x.beginPath(); x.ellipse(mx, my + 50, 34, 24, 0, 0, 7); x.fill(); x.fillStyle = '#FFFDF6'; x.beginPath(); x.moveTo(mx - 44, my - 40); x.lineTo(mx + 44, my - 40); x.lineTo(mx + 40, my - 14); x.quadraticCurveTo(mx, my - 24, mx - 40, my - 14); x.fill(); x.restore(); lip(); x.stroke(); } else if (m === 'grit') { P(() => { x.moveTo(mx - 38, my - 7); x.quadraticCurveTo(mx, my - 14, mx + 38, my - 7); x.quadraticCurveTo(mx + 36, my + 17, mx + 28, my + 18); x.quadraticCurveTo(mx, my + 12, mx - 28, my + 18); x.quadraticCurveTo(mx - 37, my + 16, mx - 38, my - 7); }); x.fillStyle = '#FFFDF6'; x.fill(); x.stroke(); x.lineWidth = 3; P(() => { x.moveTo(mx - 34, my + 3); x.lineTo(mx + 34, my + 3); for (const d of [-20, -7, 7, 20]) { x.moveTo(mx + d, my - 9); x.lineTo(mx + d, my + 14); } }); x.stroke(); }
  x.restore();
  if (e.sweat) { x.fillStyle = '#EAF6FF'; x.strokeStyle = line; x.lineWidth = 3.5; const sx = X(0.073), sy = Y(0.078); P(() => { x.moveTo(sx, sy - 26); x.bezierCurveTo(sx + 22, sy + 6, sx + 12, sy + 24, sx, sy + 24); x.bezierCurveTo(sx - 12, sy + 24, sx - 22, sy + 6, sx, sy - 26); }); x.fill(); x.stroke(); }
}

/* ---- a lock of hair: a flat blade along a curve, thick at the root and sharp at the tip ---- */
export function lock(pts, w, flat = 0.42, bow = 0.9, seg = 9) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), N = 8, P = [], I = [], UVS = []; const mid = c.getPoint(0.5), t0 = c.getTangent(0.5), out = V3(mid.x, (mid.y - 0.15) * 0.6, mid.z + 0.01).normalize(), side = V3().crossVectors(t0, out).normalize();
  for (let i = 0; i <= seg; i++) { const u = i / seg, p = c.getPoint(u), t = c.getTangent(u), n = V3().crossVectors(side, t).normalize(), r = w * (u < 0.35 ? lerp(bow, 1, u / 0.35) : Math.pow(1 - (u - 0.35) / 0.65, 0.82)); for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, q = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(n, Math.sin(a) * r * flat); P.push(q.x, q.y, q.z); UVS.push(k / N, u); } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N; I.push(a, a + N, b, b, a + N, b + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(UVS), 2)); g.setIndex(I); g.computeVertexNormals(); const v = g.attributes.normal, q = g.attributes.position; // make sure it faces out
  const a = V3(q.getX(3 * N), q.getY(3 * N), q.getZ(3 * N)), m = V3(); for (let k = 0; k < N; k++) m.add(V3(q.getX(3 * N + k), q.getY(3 * N + k), q.getZ(3 * N + k)).multiplyScalar(1 / N)); if (a.sub(m).dot(V3(v.getX(3 * N), v.getY(3 * N), v.getZ(3 * N))) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); } return g;
}
const tube = (r1, r2, l, b = 0) => { const p = []; for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 * (1 - i / 6); p.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let i = 1; i < 6; i++) { const u = i / 6; p.push([lerp(r1, r2, u) + Math.sin(u * Math.PI) * b, -l * u]); } for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 * (i / 6); p.push([Math.cos(a) * r2, -l + Math.sin(a) * r2]); } return p.reverse(); };
const dyn = g => { g.traverse(m => { if (m.isMesh && !m.material.transparent && !m.userData.noShadow) m.layers.enable(3); }); return g; };
// a spring for things that trail behind: hair, hood, strings
export class Spring { constructor(k = 90, c = 9, lim = 0.7) { this.k = k; this.c = c; this.lim = lim; this.x = 0; this.v = 0; } to(t, dt) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - t) - this.c * this.v) * h; this.x += this.v * h; } if (Math.abs(this.x) > this.lim) { this.x = Math.sign(this.x) * this.lim; this.v *= 0.3; } return this.x; } }

// poses: [knuckle, middle joint] for each finger from the first to the little one, how far they fan out, and the thumb's turn
const FINGER = [[-0.0635, 0.0285, 0.026], [-0.067, 0.0095, 0.029], [-0.065, -0.0095, 0.027], [-0.06, -0.0285, 0.022]], ALL = (a, b) => [[a, b], [a * 1.06, b], [a * 1.12, b], [a * 1.18, b]], FIST = ALL(1.42, 1.62);
export const HANDS = {
  rest: [[[0.2, 0.3], [0.34, 0.44], [0.46, 0.54], [0.56, 0.6]], 0.045, [-0.5, 0, 0.18]], open: [ALL(-0.02, 0.06), 0.16, [-0.98, 0, 0.05]], palm: [ALL(-0.12, 0.04), 0.075, [-0.92, 0, 0.1]],
  fist: [FIST, -0.02, [-0.42, 0.5, 1.02]], hold: [ALL(0.95, 0.95), 0.02, [-0.55, 0.2, 0.95]], point: [[[0, 0.02], ...FIST.slice(1)], 0, [-0.36, 0.5, 1.0]],
  pinch: [[[1.3, 0.8], [0.6, 0.62], [0.34, 0.42], [0.12, 0.22]], 0.05, [0.02, 0, 0.94]], thumb: [FIST, -0.02, [-1.62, 0, 0]]
};
function hand(s) { // joints for four fingers and a thumb; the skin is part of the body mesh
  const h = G(), f = FINGER.map(([y, z, l]) => { const a = at(h, G(), 0, y, z), b = at(a, G(), 0, -l, 0); return [a, b]; });
  const th = at(h, G(), -s * 0.004, -0.016, 0.03); th.rotation.set(-0.7, 0, 0); h.scale.setScalar(1.06); h.joints = [h, ...f.flat(), th];
  return { h, set(p) { const [C, fan, t] = HANDS[p] || HANDS.rest; f.forEach(([a, b], i) => { a.rotation.set((i - 1.5) * fan, 0, -s * C[i][0]); b.rotation.z = -s * C[i][1]; }); th.rotation.set(t[0], -s * t[1], -s * t[2]); } };
}

/* ---- hair: a broken ring of light with soft pointed ends that thins out where it turns from the light.
   It is worked out from the resting shape, so it stays put on the hair when the hair moves ---- */
const SHINE = `{ float th=atan(vR.x,vR.z+.02), lit=dot(N,uKey), p=th*1.1141+.26*sin(th*2.+.6), q=fract(p)*2.-1.; float lens=sqrt(max(0.,1.-q*q*1.5)), hw=.0085*lens*smoothstep(-.05,.5,lit)*(.6+.4*sin(mod(floor(p),7.)*2.3+1.)); float hy=vR.y-.238+.010*cos(th)-.0045*sin(th*5.+1.)+.006*q*q, fw=max(fwidth(hy),1e-5);
      col+=uShine*vec3(.17,.17,.27)*(1.-smoothstep(hw-fw,hw+fw,abs(hy)+fw*step(hw,fw*.5)*9.));
    }`;
export function hairPaint() { return patch(toon(), '', SHINE); }

/* ---- the hoodie guy ---- */
const BACK = [[0.88, 0.172, 0.13], [0.98, 0.156, 0.118], [1.08, 0.162, 0.118], [1.16, 0.15, 0.106]]; // the same numbers as prof in dev/model/body.py
const STITCH = [[[-0.094, 0.79, 0.143], [-0.062, 0.79, 0.15], 0.0016], [[0.03, 0.79, 0.152], [0.092, 0.79, 0.143], 0.0016], [[-0.098, 0.805, 0.138], [-0.079, 0.86, 0.137], 0.0016], [[0.088, 0.835, 0.137], [0.069, 0.89, 0.134], 0.0016], [[0.09, 0.96, 0.103], [0.125, 0.985, 0.08], 0.0028], [[-0.12, 0.93, 0.09], [-0.092, 0.945, 0.108], 0.0026], [[-0.06, 1.06, 0.115], [-0.088, 1.09, 0.1], 0.0026], [[0.07, 1.03, 0.112], [0.1, 1.05, 0.098], 0.0024], [[-0.05, 0.9, -0.128], [-0.09, 0.915, -0.115], 0.0028], [[0.06, 0.88, -0.128], [0.1, 0.9, -0.11], 0.0028],
  [[-0.105, 0.43, 0.052], [-0.078, 0.442, 0.06], 0.0026], [[0.08, 0.448, 0.06], [0.112, 0.436, 0.05], 0.0026], [[-0.11, 0.41, -0.05], [-0.08, 0.418, -0.058], 0.0028], [[0.08, 0.42, -0.058], [0.112, 0.41, -0.05], 0.0028], [[0.07, 0.15, 0.05], [0.1, 0.16, 0.05], 0.0024], [[-0.12, 0.16, 0.045], [-0.09, 0.15, 0.05], 0.0024]]; // short pen strokes: the pocket's stitches, a few creases
/* things drawn on the cloth itself, in the space of the resting mesh (vR), so they add no triangles and bend with it: knitted cables and loose stitches, a print, stripes */
const PAINT = {
  knit: [`float ln(float d,float w){ float f=max(fwidth(d),1e-5); return (1.-smoothstep(w-f,w+f,abs(d)))*clamp(w*3./f,0.,1.); }
    float cable(float a,float v,float s){ float b=abs(a),k=fract((v+b*.95)*s)-.5; return b<.0165?ln(k/s,.0011):(ln(b-.0195,.0009)*step(.22,fract(v*13.+sin(v*40.)*.2))); }
    float knit(vec2 p,float dens){ vec2 g=p/vec2(.030,.026); g.x+=.5*mod(floor(g.y),2.); vec2 c=floor(g),q=(fract(g)-.5)*vec2(.030,.026); float h=fract(sin(dot(c,vec2(12.7,78.2)))*437.5); return h<dens&&abs(q.x)<.0062?ln(q.y-abs(q.x)*.95,.0009):0.; }`,
    `{ float ax=abs(vR.x),k=0.; vec2 d=vec2(.5592,-.8290); vec2 r=vec2(ax-.15,vR.y-1.2); float t=dot(r,d),q=r.x*d.y-r.y*d.x; bool arm=ax>.16&&t>.03&&abs(q)<.082&&(ax>.205||q>-.05);
      if(arm){ if(t<.368) k=max(cable(q+.002,t,34.),abs(q)>.026?knit(vec2(q,t),.30):0.); }
      else if(vR.y>.712&&vR.y<1.19){ float w=mix(.092,.062,clamp((vR.y-.62)/.35,0.,1.))+.030; if(vR.z<0.||ax>w){ float e=vR.z>0.?ax-.128:ax-.082; k=max(cable(e,vR.y,34.)*step(vR.y,1.15),abs(e)>.026?knit(vR.xy,.30):0.); if(vR.z<0.) k=max(k,0.); } }
      col=mix(col,col*vec3(.45,.42,.56),k*.85); }`],
  sleepy: ['float cv(float d){ float f=max(fwidth(d),1e-5); return 1.-smoothstep(-f*.7,f*.7,d); }',
    `{ float ax=abs(vR.x); vec2 r=vec2(ax-.15,vR.y-1.2); float t=dot(r,vec2(.5592,-.8290)); if(ax>.232&&t>.222&&t<.39&&vR.y>.8){ float s=abs(mod(t-.228,.050)-.025)-.0105; col*=mix(vec3(1.),vec3(.17,.22,.40),cv(s)); }
      if(vR.z>.05&&ax<.075&&vR.y>.95&&vR.y<1.14){ vec2 p=vR.xy-vec2(0.,1.078); float m=max(length(p)-.037,.0315-length(p-vec2(.0165,.0105))); float l=abs(length(p-vec2(-.0185,.004))-.0070)-.0016; l=max(l,p.y-.0025); float st=min(length(p-vec2(.026,.012))-.0052,length(p-vec2(.040,-.010))-.0036);
        vec2 b=vR.xy-vec2(0.,1.018); float x=abs(b.x),pg=max(abs(b.y-.0085*sin(min(x/.046,1.)*3.0)+.002)-.0058,x-.046); pg=max(pg,.0014-x); float ln2=max(abs(b.y-.0085*sin(min(x/.046,1.)*3.0)+.013)-.0016,x-.048); float k=max(cv(min(min(m,st),min(pg,ln2)))*(1.-cv(l)),0.); float wear=step(.16,fract(sin(dot(floor(vR.xy*420.),vec2(12.9,78.2)))*437.)); col=mix(col,col*vec3(2.3,1.68,1.2),k*mix(.72,1.,wear)*.92); } }`]
};
/* outfits: which pieces of dev/model/body.py each is made of. All of them hang on the same joints */
export const WEAR = {
  hoodie: ['hoodie', 'trim', 'pocket'], overshirt: ['u_tee', 'u_neck', 'bare', 'o_body', 'o_cuff', 'o_collar', 'o_pocket'], blazer: ['u_front', 'u_collar', 'b_body', 'b_lapel', 'b_collar', 'b_pocket', 'b_button'], coat: ['u_front', 'u_collar', 'c_body', 'c_lapel', 'c_collar', 'c_belt', 'c_pocket', 'c_button'],
  cardigan: ['u_front', 'k_shirt', 'k_body', 'k_band', 'k_rib', 'k_button'], kurta: ['q_body', 'q_trim', 'q_collar', 'q_button'], knit: ['m_top', 'm_neck', 'm_body', 'm_band', 'm_hem', 'm_pocket', 'm_button'], sleepy: ['r_tee', 'r_neck', 'r_sleeve', 'r_under'], apron: ['a_body', 'a_cuff', 'a_collar', 'bare', 'a_apron', 'a_strap', 'a_pocket'], bomber: ['u_tee', 'u_neck', 'j_body', 'j_rib', 'j_collar', 'j_zip', 'j_stripe', 'j_pocket'], shirt: ['a_body', 'a_cuff', 'a_collar', 'bare']
};
export const LEGS = { lounge: ['m_pants', 'm_sock'], soft: ['r_pants', 'hem', 'sock'], trousers: ['pants', 'hem', 'sock'], wide: ['wide', 'sock'], shorts: ['shorts', 'shins', 'sock'], skirt: ['s_skirt', 'shins', 'longsock'] };
export const BUILD = { slim: { x: 0.9, z: 0.88, limb: -0.006 }, broad: { x: 1.24, z: 1.13, limb: 0.010 }, round: { x: 1.13, z: 1.18, limb: 0.010, belly: 0.42 } };
export const AGE = { kid: { size: 0.8, head: 1.13, x: 0.95, limb: 0.002 }, older: { size: 0.97, x: 0.97, belly: 0.09 } };
const EXTRA_C = { scarf: '#F2B84B', cap: '#3F63E8', bag: '#C98A3A', lanyard: '#3F63E8', badge: '#E3392B' };
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
// small things to put on: each is [joint, how it is made, where it sits]
const EXTRA = {
  round: ['head', c => { const b = new Kit(), m = c || '#B98A3E'; for (const s of [-1, 1]) { b.ring(0.0345, 0.0027, m, s * 0.0425, 0.103, 0.1095, s * 0.17, -0.05); b.tube([[s * 0.0765, 0.112, 0.1035], [s * 0.098, 0.116, 0.074], [s * 0.1065, 0.118, 0.02], [s * 0.105, 0.108, -0.02]], 0.0027, m, 10); } b.tube([[-0.0085, 0.106, 0.1165], [-0.004, 0.1105, 0.1195], [0.004, 0.1105, 0.1195], [0.0085, 0.106, 0.1165]], 0.0027, m, 6); return b; }],
  pencil: ['head', c => { const k = new Kit(), a = V3(0.150, 0.166, -0.092), b = V3(0.084, -0.004, -0.040), d = b.clone().sub(a).normalize(), p = t => a.clone().addScaledVector(d, t).toArray(); k.tube([p(0.014), p(0.09), p(0.17)], 0.0090, c || '#E9B23C', 2).tube([p(0.006), p(0.010), p(0.015)], 0.0095, '#D9D4DE', 2).tube([p(-0.014), p(-0.004), p(0.006)], 0.0090, '#E79A9A', 2); return k; }],
  glasses: ['head', () => { const b = new Kit(); for (const s of [-1, 1]) { b.ring(0.036, 0.0042, '#2B2438', s * 0.047, 0.106, 0.108, 0); b.tube([[s * 0.083, 0.112, 0.102], [s * 0.100, 0.114, 0.05], [s * 0.104, 0.112, -0.008]], 0.0034, '#2B2438', 5); } b.tube([[-0.012, 0.11, 0.11], [0, 0.114, 0.112], [0.012, 0.11, 0.11]], 0.004, '#2B2438', 4); return b; }],
  cap: ['head', (c, st) => new Kit(new THREE.Matrix4().makeTranslation(0, 0.232, 0).scale(V3(1, 1, 1).setScalar(st === 'curly' ? 1.14 : 1)).multiply(new THREE.Matrix4().makeTranslation(0, st === 'curly' ? -0.222 : -0.232, 0))).lathe([[0.128, -0.02], [0.127, 0.03], [0.102, 0.083], [0.05, 0.106], [0, 0.11]], c, 0, 0.232, -0.014, 26, [1, 1, 1.14], 0, -0.06).soft(0.19, 0.016, 0.15, mix(c, '#2A0A2E', 0.25), 0, 0.226, 0.158, 0, 0.16, 0, 3).ball(0.013, mix(c, '#2A0A2E', 0.25), 0, 0.343, -0.02, 1, 10)],
  scarf: ['torso', c => { const k = new Kit(), d = mix(c, '#2A0A2E', 0.22); k.ring(0.092, 0.034, c, 0, 0.432, 0.006, 0, Math.PI / 2 - 0.16).ring(0.082, 0.030, c, 0, 0.468, 0.0, 0, Math.PI / 2 - 0.06); k.ball(0.036, c, 0.045, 0.405, 0.098, [1, 0.9, 0.7], 14); k.soft(0.082, 0.25, 0.017, c, 0.056, 0.272, 0.136, 0.12, -0.05, 0.06, 9).soft(0.0835, 0.016, 0.019, d, 0.0625, 0.182, 0.1405, 0.12, -0.05, 0.06, 9).soft(0.0835, 0.010, 0.019, d, 0.061, 0.206, 0.1395, 0.12, -0.05, 0.06, 9).soft(0.074, 0.17, 0.016, c, 0.010, 0.316, 0.124, -0.1, -0.10, -0.12, 9); return k; }],
  bag: ['torso', c => { const k = new Kit(), d = mix(c, '#2A0A2E', 0.3); k.tube([[0.086, 0.385, 0.062], [0.03, 0.30, 0.128], [-0.07, 0.16, 0.146], [-0.155, 0.02, 0.112], [-0.205, -0.055, 0.03], [-0.17, 0.03, -0.105], [-0.05, 0.19, -0.136], [0.05, 0.32, -0.118], [0.092, 0.398, -0.03], [0.086, 0.385, 0.062]], 0.0105, d, 44); k.soft(0.085, 0.17, 0.22, c, -0.232, -0.125, 0.0, 0, 0, -0.06, 5).soft(0.094, 0.095, 0.228, d, -0.234, -0.082, 0, 0, 0, -0.06, 5).soft(0.012, 0.03, 0.036, '#FFD97A', -0.285, -0.13, 0, 0, 0, -0.06, 4); return k; }],
  lanyard: ['torso', c => { const k = new Kit(); for (const s of [-1, 1]) k.tube([[s * 0.072, 0.424, 0.02], [s * 0.066, 0.385, 0.092], [s * 0.034, 0.28, 0.137], [0, 0.185, 0.146]], 0.0052, c, 12); k.soft(0.062, 0.082, 0.007, '#FFFDF6', 0, 0.138, 0.151, 0, -0.03, 0, 6).box(0.040, 0.030, 0.003, c, 0, 0.150, 0.1555, 0, -0.03).box(0.036, 0.007, 0.003, '#6A6478', 0, 0.118, 0.1555, 0, -0.03); return k; }],
  badge: ['torso', c => new Kit().cyl(0.021, 0.021, 0.008, '#FFFDF6', 0.078, 0.292, 0.126, 18, Math.PI / 2 - 0.12, 0, 0).cyl(0.0145, 0.0145, 0.010, c, 0.078, 0.292, 0.127, 16, Math.PI / 2 - 0.12, 0, 0)],
  tie: null // made with the body, so it lies on the shirt
};
/* The people. o.style, hair, skin, face, red (main cloth), trim, shirt, pants, shoe, sock, head as before, and:
   wear: a key of WEAR; legs: a key of LEGS; extra: ['scarf', 'cap', 'glasses', 'bag', 'tie', 'lanyard', 'badge'], each may also be [name, colour]; build: a key of BUILD; age: a key of AGE */
export function hoodie(o = {}) {
  const wear = WEAR[o.wear] ? o.wear : 'hoodie', isH = wear === 'hoodie', low = LEGS[o.legs] ? o.legs : wear === 'cardigan' ? 'skirt' : 'trousers', B0 = BUILD[o.build] || {}, A0 = AGE[o.age] || {}, bx0 = (B0.x || 1) * (A0.x || 1), bz0 = B0.z || 1, limb = (B0.limb || 0) + (A0.limb || 0), belly = (B0.belly || 0) + (A0.belly || 0);
  const extra = new Map((o.extra || []).map(e => Array.isArray(e) ? e : [e])); if (o.glasses) extra.set('glasses');
  const skin = o.skin || '#F0B58E', shade = '#D88D69', red = o.red || '#E3392B', red2 = o.trim || '#' + new THREE.Color(red).lerp(new THREE.Color('#2A0A2E'), 0.27).getHexString(), pants = o.pants || (low === 'skirt' ? '#4A4F78' : '#34384F'), shirt = o.shirt || '#FBF6EA', sock = o.sock || '#F3E9D2', shoe = o.shoe || '#FFF3DF', hair = o.hair || '#38324E', style = o.style || 'swept', cream = '#FFF3DF', HID = 0.62, root = G(), body = at(root, G(), 0, 0.82, 0);
  const torso = at(body, G());
  if (isH && o.print !== false) { const bt = canvasTex(256, 256, x => { x.clearRect(0, 0, 256, 256); x.strokeStyle = cream; x.lineWidth = 34; x.beginPath(); x.moveTo(34, 44); x.lineTo(124, 122); x.lineTo(34, 200); x.moveTo(140, 206); x.lineTo(232, 206); x.stroke(); }), bg = new THREE.PlaneGeometry(0.2, 0.165, 12, 8).rotateY(Math.PI), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const [, ax, az] = tab(BACK, 1.005 + bp.getY(i)); bp.setZ(i, -az * (1 - Math.abs(bp.getX(i) / ax) ** 2.35) ** 0.4255 - 0.0035); } bg.computeVertexNormals(); at(torso, new THREE.Mesh(idAttr(bg, 0.71), toon({ map: bt, cut: true, vc: false, glow: 0.25 })), 0, 0.185, 0).scale.set(bx0, 1, bz0); } // laid on the cloth
  const hood = at(torso, G(), 0, 0.41, -0.03);
  const strings = [-1, 1].map(s => { const g = at(torso, G(), s * 0.046, 0.414, 0.124), k = new Kit(); k.ring(0.0075, 0.003, '#8A2A2E', 0, 0.001, -0.001, s * 0.3, -0.5); k.tube([[0, 0, -0.004], [s * 0.002, -0.01, 0.006], [s * 0.004, -0.045, 0.004], [s * 0.007, -0.12 - (s > 0 ? 0.02 : 0), 0]], 0.0052, cream, 8); k.cyl(0.0068, 0.0068, 0.022, '#D9C7A6', s * 0.007, -0.13 - (s > 0 ? 0.02 : 0), 0, 8); g.strip = k.geo(); const n = g.strip.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.28, 0.96); return g; }); // cords are too thin to shade: one flat tone, so they never flicker
  /* head */
  const neck = at(torso, G(), 0, 0.44, 0.0);
  const head = at(neck, G(), 0, 0.052, 0.008); head.scale.setScalar((o.head || 1.2) * (A0.head || 1));
  const fc = document.createElement('canvas'); fc.width = fc.height = 512; const fx = fc.getContext('2d'), ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.NoColorSpace; ft.anisotropy = 8; const FC = Object.assign({ shade }, o.face);
  const hm = new THREE.Mesh(idAttr(headGeo(), 0.2), toon({ decal: true, map: ft, base: skin, vc: false, glow: 0.22, calm: true })); head.add(hm);
  // the brows are drawn over the fringe, as they are on paper
  const bc = document.createElement('canvas'); bc.width = bc.height = 512; const bx = bc.getContext('2d'), bt2 = new THREE.CanvasTexture(bc); bt2.colorSpace = THREE.NoColorSpace; const brows = new THREE.Mesh(browGeo(hm.geometry), toon({ map: bt2, vc: false, flat: true, cut: true, pull: 0.045 })); brows.layers.set(0); brows.userData.noShadow = true; head.add(brows);
  head.add(new THREE.Mesh(solid([{ ...BODY.ear, flip: 1 }, BODY.ear], () => [skin, 0.26]), hoodie.em ||= softSkin(toon({ glow: 0.15 }))));
  let shown = ''; const face = (e, k = '') => { const n = typeof e === 'string' ? e : k || JSON.stringify(e); if (n === shown) return; shown = n; drawFace(fx, typeof e === 'string' ? FACES[e] : e, FC, bx); ft.needsUpdate = true; bt2.needsUpdate = true; }; face('calm');
  // hair: one smooth mass, its fringe, crown and back each on a joint of their own
  const groups = {}; for (const [n, x, y, z] of [['front', 0, 0.26, 0.04], ['top', 0, 0.26, -0.02], ['back', 0, 0.2, -0.08]]) groups[n] = at(head, G(), x, y, z);
  const HM = hoodie.hm ||= hairPaint(); const HC = { hair: [hair, 0.4], streak: [o.streak || '#C98F5A', 0.4], mask: [o.mask || '#5D6FA3', 0.47], band: [o.band || o.mask || '#46537E', 0.49], lash: ['#1C2242', 0.47] }; if (HAIR[style]) bend(solid([].concat(HAIR[style]), k => HC[k] || HC.hair, { uv: (x, y, z, t, i) => { t[i] = Math.atan2(x, z + 0.02) / 6.2832 + 0.5; t[i + 1] = y; } }), [head, groups.front, groups.top, groups.back, torso], head, HM);
  let mesh;
  /* arms and legs: joints first, in the pose the body was modelled in, then one smooth mesh over all of them */
  const arms = [], legs = []; for (const s of [-1, 1]) {
    const sh = at(torso, G(), s * 0.15 * bx0, 0.38, -0.004), el = at(sh, G(), 0, -0.215, 0), wr = at(el, G(), 0, -0.222, 0), hd = hand(s); sh.rotation.z = s * 34 * Math.PI / 180; wr.add(hd.h); arms.push({ sh, el, wr, hd, s });
    const hip = at(body, G(), s * 0.075, -0.03, 0), kn = at(hip, G(), 0, -0.36, 0), an = at(kn, G(), 0, -0.355, 0); hip.rotation.z = s * 4 * Math.PI / 180; legs.push({ hip, kn, an, s });
  }
  { root.updateWorldMatrix(false, true); const rel = o => o.matrixWorld.clone(), B = BODY, J = [body, torso, arms[0].sh, arms[0].el, arms[1].sh, arms[1].el, legs[0].hip, legs[0].kn, legs[1].hip, legs[1].kn, neck, hood, legs[0].an, legs[1].an, ...arms[0].hd.h.joints, ...arms[1].hd.h.joints, ...strings, head], PK = { red: [red, HID], trim: [red2, HID + 0.03], shirt: [shirt, 0.74], rib: [mix(shirt, '#2A0A2E', 0.16), 0.77], dark: [o.button || '#2B2438', 0.81], tie: [extra.get('tie') || '#B8303A', 0.85], pants: [pants, 0.33], hem: [mix(pants, '#C8CCE8', 0.2), 0.353], sock: [sock, 0.375], skin: [skin, 0.2], hood: [red, HID + 0.07], shoe: [shoe, 0.45], sole: ['#FFFFFF', 0.5], toe: [red, 0.55], lace: [red, 0.58], stripe: [red, 0.56], foot: [sock, 0.4], tip: [o.tip || mix(sock, '#2A0A2E', 0.16), 0.43] };
    const FEET = o.shoe === false ? ['foot', 'tip'] : ['shoe', 'sole', 'toe', 'lace', 'stripe'];
    const parts = [...WEAR[wear], ...LEGS[low], 'neck', ...(extra.has('tie') ? ['x_tie'] : [])].map(k => B[k] && ({ ...B[k], bone: 0 })).filter(Boolean); if (isH) parts.push({ ...B.hood, bone: 11 }); const own = parts.reduce((n, p) => n + p.n, 0); legs.forEach((l, i) => { l.an.rotation.z = -l.hip.rotation.z; l.an.updateWorldMatrix(false, true); const m = rel(l.an); for (const k of FEET) parts.push({ ...B[k], bone: 12 + i, mat: m, flip: i ? 0 : 1 }); }); arms.forEach((a, i) => parts.push({ ...B.hand, bone: 14 + i * 10, mat: rel(a.hd.h), flip: i ? 0 : 1 })); const nh = parts.reduce((n, p) => n + p.n, 0); if (isH) strings.forEach((g, i) => parts.push({ geo: g.strip, bone: 34 + i, mat: rel(g) }));
    for (const [n, c] of extra) if (EXTRA[n]) { const onHead = EXTRA[n][0] === 'head'; parts.push({ geo: EXTRA[n][1](c || EXTRA_C[n], style).geo(), bone: onHead ? 36 : 1, mat: rel(onHead ? head : torso) }); if (n === 'cap') groups.top.scale.setScalar(0.45); }
    const geo = solid(parts, k => PK[k]), ga = geo.attributes;
    if (o.sock2) { const c = new THREE.Color(o.sock2), d = new THREE.Color(o.tip2 || mix(o.sock2, '#2A0A2E', 0.16)); let v = 0; for (const p of parts) { const n = p.geo ? p.geo.attributes.position.count : p.n; if (p.k === 'sock' || p.k === 'foot' || p.k === 'tip') for (let i = v; i < v + n; i++) if (ga.position.getX(i) > 0) (p.k === 'tip' ? d : c).toArray(ga.color.array, i * 3); v += n; } } // odd socks
    if (bx0 !== 1 || bz0 !== 1 || limb || belly) for (let v = 0; v < geo.attributes.position.count; v++) { // another build: wider or narrower at the shoulders, thicker or thinner limbs, a belly
      const P = ga.position, N = ga.normal; let x = P.getX(v), y = P.getY(v), z = P.getZ(v); if (v >= own && (v < nh || y > 1.3)) continue; const up = clamp((y - 0.7) / 0.1, 0, 1) * clamp((1.29 - y) / 0.09, 0, 1), arm = clamp((Math.abs(x) - 0.15) / 0.05, 0, 1), thin = clamp((y - 0.16) / 0.14, 0, 1) * clamp((1.2 - y) / 0.08, 0, 1), be = belly * bump(y, 0.9, 0.14) * (1 - arm);
      const ko = limb * Math.max(arm * up, thin * (1 - up) * (y < 0.75 ? 1 : 0.5)); x += clamp(x, -0.15, 0.15) * ((bx0 - 1) * up + be * 0.45) + N.getX(v) * ko; z = z * (1 + (bz0 - 1) * up * (1 - arm) + (z > 0 ? be : be * 0.25)) + N.getZ(v) * ko; P.setXYZ(v, x, y, z); }
    mesh = bend(geo, J, root, isH ? hoodie.cm ||= softSkin(inked(STITCH)) : hoodie['m_' + wear] ||= softSkin(PAINT[wear] ? patch(toon(), PAINT[wear][0], PAINT[wear][1]) : toon())); for (const a of arms) { a.sh.rotation.z = 0; a.hd.set('rest'); } for (const l of legs) { l.hip.rotation.z = 0; l.an.rotation.z = 0; } }
  // under a hat or a helmet the crown, the back or the cords can be hidden, as when they were pieces of their own: they shrink away
  for (const [g, s] of [[groups.top, 0.45], [groups.back, 0.5], [strings[0], 0.001], [strings[1], 0.001]]) Object.defineProperty(g, 'visible', { get: () => g.scale.x === 1, set: v => g.scale.setScalar(v ? 1 : s) });
  const hold = at(torso, G(), 0, 0.15, 0.3); dyn(root); if (A0.size) root.scale.setScalar(A0.size);
  // one arm on its own (from the elbow, or the whole of it), for hands that reach in from outside a picture
  const loose = (i, whole) => { const g = mesh.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array, on = new Uint8Array(si.count), out = []; for (let v = 0; v < si.count; v++) { let w = 0; for (let k = 0; k < 4; k++) { const b = si.array[v * 4 + k]; if (b === 3 + i * 2 || (whole && b === 2 + i * 2) || (b >= 14 + i * 10 && b < 24 + i * 10)) w += sw.array[v * 4 + k]; else { si.array[v * 4 + k] = whole ? 2 + i * 2 : 3 + i * 2; } } on[v] = w > (whole ? 0.5 : 0.8); } for (let t = 0; t < ix.length; t += 3) if (on[ix[t]] && on[ix[t + 1]] && on[ix[t + 2]]) out.push(ix[t], ix[t + 1], ix[t + 2]); g.setIndex(out); const m = new THREE.SkinnedMesh(g, mesh.material); m.frustumCulled = false; m.layers.enable(3); m.bind(mesh.skeleton, new THREE.Matrix4()); return m; };
  return { root, body, torso, neck, head, hood, strings, groups, arms, legs, hold, face, headMesh: hm, loose };
}

/* ---- two people who live in the library. Same joints, same faces, same return as hoodie() ---- */
// Mira reads all day. A plait over her left shoulder with a pencil in it, thin round glasses, a thick teal cardigan, no shoes: her slippers() stand beside her
export const mira = (o = {}) => hoodie({ style: 'mira', hair: '#5A3428', streak: '#C98A56', band: '#E0A93A', skin: '#F2BE9A', wear: 'knit', legs: 'lounge', build: 'slim', red: '#1F6E73', trim: '#3C9C98', shirt: '#FBF1DC', pants: '#D29A3C', button: '#8A5428', sock: '#F6EAD2', tip: '#E0A93A', shoe: false, head: 1.2, ...o, extra: [['round', '#A8752E'], ['pencil', '#F0B93E'], ...(o.extra || [])], face: { iris: '#7A5A2C', iris2: '#E3BE74', iris0: '#2A1A10', brow: '#4A2A22', shade: '#D98F6C', droop: 0.05, lid: 0.93, mole: [0.062, 0.071], ...o.face } });
// Ren sleeps all day. Bed hair, a sleep mask pushed up, a big washed-out tee with a moon asleep over a book, odd socks
export const ren = (o = {}) => hoodie({ style: 'ren', hair: '#D8C39A', mask: '#5B6BA6', band: '#414E80', skin: '#F0BC96', wear: 'sleepy', legs: 'soft', red: '#8FA9BF', trim: '#7690AA', shirt: '#FBF3E2', pants: '#8C829E', sock: '#E0A93A', sock2: '#3E8C8A', shoe: false, head: 1.2, ...o, extra: o.extra || [], face: { iris: '#5E7C6E', iris2: '#BFDCC4', iris0: '#1E2E28', brow: '#A9784A', droop: 0.11, lid: 0.84, freckles: 1, ...o.face } });
// a pair of soft slippers, standing side by side with the toes to +z
export function slippers(c = '#B9713A', wool = '#FBF1DC') { const k = new Kit(); for (const s of [-1, 1]) k.soft(0.088, 0.022, 0.235, wool, s * 0.062, 0.012, 0, s * 0.06, 0, 0, 4).soft(0.096, 0.072, 0.135, c, s * 0.0645, 0.034, 0.052, s * 0.06, 0.1, 0, 3).soft(0.084, 0.030, 0.035, wool, s * 0.061, 0.062, -0.012, s * 0.06, 0.25, 0, 3); return dyn(at(G(), k.mesh()).parent); }
/* an open book for two hands. The spine runs along y, the pages look to +z, each half is w wide and h tall. open is the angle of each cover off flat.
   page(k) turns the loose leaf: 0 lies on the right half, 1 on the left. Hands hold it at grip[0] (reader's left) and grip[1], thumbs on the paper */
export function openBook({ cover = '#C8553D', w = 0.15, h = 0.215, thick = 0.016, open = 0.3, paper = '#FBF1DC', ink = '#6A5A66' } = {}) {
  const root = G(), k = new Kit(), N = 12, ca = Math.cos(open), sa = Math.sin(open), lift = u => thick * (0.25 + 0.75 * Math.min(1, u * 5) ** 0.6 * (1 - 0.12 * u)) + 0.006 * Math.sin(Math.min(1, u * 1.15) * Math.PI), P = (s, u, z) => [s * (u * w * ca - z * sa), 0, u * w * sa + z * ca];
  for (const s of [-1, 1]) { k.box(w * 1.045, h * 1.045, 0.0032, cover, s * (w * 0.525 * ca + 0.001), 0, w * 0.525 * sa - 0.003, -s * open);
    const p = [], id = []; for (let i = 0; i <= N; i++) { const u = i / N, a = P(s, u * 0.975, lift(u)), b = P(s, u * 0.975, 0.0005); for (const [q, y] of [[a, 1], [a, -1], [b, 1], [b, -1]]) p.push(q[0], y * h / 2, q[2]); } const f = (a, b, c, d) => s > 0 ? id.push(a, b, c, c, b, d) : id.push(a, c, b, b, c, d);
    for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; f(a, a + 1, b, b + 1); f(a + 2, a, b + 2, b); f(a + 1, a + 3, b + 1, b + 3); } const e = N * 4; f(e, e + 1, e + 2, e + 3); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g = g.toNonIndexed(); g.computeVertexNormals(); k.add(g, paper); }
  k.box(0.012, h * 1.045, 0.004, cover, 0, 0, -0.004); root.add(k.mesh());
  const tx = canvasTex(256, 368, (x, W, H) => { x.fillStyle = paper; x.fillRect(0, 0, W, H); x.fillStyle = ink; x.globalAlpha = 0.55; for (let i = 0; i < 15; i++) if (i !== 6) x.fillRect(34, 44 + i * 19, (i === 5 || i === 14 ? 0.42 : 0.86 - (i * 7 % 5) * 0.018) * (W - 60), 5); x.globalAlpha = 0.8; x.fillRect(34, 22, 74, 9); }), leaf = new THREE.PlaneGeometry(1, h * 0.965, N, 1), flat = [-1, 1].map(() => leaf.clone()), M = toon({ map: tx, vc: false, side: THREE.DoubleSide }), W = w * 0.955;
  const lay = (g, f) => { const q = g.attributes.position; for (let i = 0; i <= N; i++) { const [x, z] = f(i / N); for (const r of [0, 1]) { const v = r * (N + 1) + i; q.setX(v, x); q.setZ(v, z); } } q.needsUpdate = true; g.computeVertexNormals(); };
  [-1, 1].forEach((s, i) => { lay(flat[i], u => { const t = s < 0 ? 1 - u : u, a = P(s, t * 0.955, lift(t) + 0.0007); return [a[0], a[2]]; }); const m = new THREE.Mesh(idAttr(flat[i], 0.31 + i * 0.02), M); root.add(m); });
  const loose = new THREE.Mesh(idAttr(leaf, 0.36), M); root.add(loose);
  const page = v => { v = clamp(v, 0, 1); const a0 = open + (Math.PI - 2 * open) * v, curl = Math.sin(v * Math.PI) * 1.15; let x = 0, z = thick * 0.4; const pts = [[x, z]]; for (let i = 1; i <= N; i++) { const u = i / N, a = a0 + curl * (0.5 - u) * (v < 0.5 ? -1 : -1) * 1.1; x += Math.cos(a) * W / N; z += Math.sin(a) * W / N; pts.push([x, z]); } const e = Math.min(v, 1 - v), m = clamp(e * 7, 0, 1), s = v < 0.5 ? 1 : -1; lay(leaf, u => { const q = pts[Math.round(u * N)], b = P(s, u * 0.955, lift(u) + 0.0016); return [lerp(b[0], q[0], m), lerp(b[2], q[1], m)]; }); loose.visible = e > 0.002; };
  page(0); return { root: dyn(root), page, grip: [-1, 1].map(s => { const a = P(s, 0.92, thick * 0.5); return V3(a[0], -h * 0.22, a[2]); }) };
}

/* ---- Bolt: a small helper robot whose face is a screen ---- */
export const SCREEN = { idle: 'o', happy: 'n', blank: '-', wow: 'O', sad: 'u', think: 'q', love: 'h', red: 'x', talk: 'o' };
export function drawScreen(x, e = 'idle', look = [0, 0], ink) {
  const S = 256, H = 176, col = ink ? '#fff' : e === 'red' ? '#FF6B5A' : '#8FF0FF'; x.fillStyle = ink ? '#000' : '#17142A'; x.fillRect(0, 0, S, H); x.fillStyle = ink ? '#000' : 'rgba(143,240,255,.06)'; for (let i = 0; i < H; i += 8) x.fillRect(0, i, S, 3); x.fillStyle = x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = 13; const lx = look[0] * 16, ly = -look[1] * 12;
  for (const s of [-1, 1]) { const cx = S / 2 + s * 54 + lx, cy = 76 + ly; x.beginPath(); if (e === 'happy' || e === 'love') { x.moveTo(cx - 24, cy + 12); x.quadraticCurveTo(cx, cy - 30, cx + 24, cy + 12); x.stroke(); } else if (e === 'blank') { x.moveTo(cx - 24, cy); x.lineTo(cx + 24, cy); x.stroke(); } else if (e === 'sad') { x.ellipse(cx, cy + 4, 15, 20, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - 26 * s, cy - 24); x.lineTo(cx + 22 * s, cy - 40 + 26); x.lineWidth = 8; x.stroke(); x.lineWidth = 13; } else if (e === 'red') { x.moveTo(cx - 19, cy - 19); x.lineTo(cx + 19, cy + 19); x.moveTo(cx + 19, cy - 19); x.lineTo(cx - 19, cy + 19); x.stroke(); } else if (e === 'think') { x.ellipse(cx, cy, 15, s > 0 ? 22 : 11, 0, 0, 7); x.fill(); } else { const k = e === 'wow' ? 1.35 : 1; x.ellipse(cx, cy, 17 * k, 25 * k, 0, 0, 7); x.fill(); x.fillStyle = '#17142A'; x.beginPath(); x.ellipse(cx - 6, cy - 10, 5 * k, 7 * k, 0, 0, 7); x.fill(); x.fillStyle = col; } }
  x.lineWidth = 9; const mx = S / 2 + lx * 0.6, my = 126 + ly * 0.6; x.beginPath(); if (e === 'wow' || e === 'talk') { x.ellipse(mx, my, 11, 13, 0, 0, 7); x.fill(); } else if (e === 'sad') { x.moveTo(mx - 15, my + 7); x.quadraticCurveTo(mx, my - 9, mx + 15, my + 7); x.stroke(); } else if (e === 'blank' || e === 'red') { x.moveTo(mx - 17, my); x.lineTo(mx + 17, my); x.stroke(); } else { x.moveTo(mx - 15, my - 4); x.quadraticCurveTo(mx, my + 12, mx + 15, my - 4); x.stroke(); }
}
const SCUFF = [[[0.236, 0.63, 0.05], [0.246, 0.655, -0.01], 0.0022], [[0.24, 0.622, 0.03], [0.246, 0.636, 0.004], 0.0018], [[-0.12, 0.952, 0.06], [-0.07, 0.958, 0.09], 0.0022], [[-0.10, 0.954, 0.05], [-0.075, 0.957, 0.065], 0.0016], [[0.15, 0.46, 0.115], [0.166, 0.49, 0.1], 0.0022], [[-0.166, 0.52, 0.09], [-0.155, 0.49, 0.11], 0.002], [[0.16, 0.655, 0.215], [0.19, 0.66, 0.205], 0.0018],
  [[0.2405, 1.068, -0.112], [0.2405, 1.04, -0.132], 0.0055], [[0.2405, 1.041, -0.132], [0.2405, 1.046, -0.103], 0.0055], [[0.2405, 1.046, -0.104], [0.2405, 1.016, -0.124], 0.0055]]; // the last three: the spark on his sticker
const NOLOOK = [0, 0];
export function bolt() {
  const root = G(), body = at(root, G(), 0, 0.42, 0), P = { cream: ['#FFF6E6', 0.31], cream2: ['#DFD0B8', 0.36], blue: ['#3C5BEA', 0.12], blue2: ['#2A3FB4', 0.17], dark: ['#1D182E', 0.43], red: ['#E3392B', 0.51], met: ['#A9A3C4', 0.57], yel: ['#FFC23C', 0.64], ball: ['#FF4636', 0.7], but0: ['#E3392B', 0.76], but1: ['#FFC23C', 0.81], but2: ['#4CC38A', 0.86] };
  const head = at(body, G(), 0, 0.36, 0), ant = at(head, G(), 0, 0.35, -0.02);
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 176; const sx = sc.getContext('2d'), st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.NoColorSpace; const sg = new THREE.PlaneGeometry(0.35, 0.215, 12, 6), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, -((sp.getX(i) / 0.2) ** 2) * 0.006); at(head, new THREE.Mesh(idAttr(sg, 0.43), toon({ map: st, vc: false, flat: true })), 0, 0.165, 0.2135);
  let shown = '', shX = 9, shY = 9; const face = (e, look = NOLOOK) => { const X = Math.round(look[0] * 10), Y = Math.round(look[1] * 10); if (e === shown && X === shX && Y === shY) return; shown = e; shX = X; shY = Y; drawScreen(sx, e, look, bolt.ink); st.needsUpdate = true; }; face('idle');
  const arms = [], legs = []; for (const s of [-1, 1]) { const sh = at(body, G(), s * 0.19, 0.2, 0), el = at(sh, G(), 0, -0.155, 0), cl = at(el, G(), 0, -0.13, 0); arms.push({ sh, el, cl, s }); const lg = at(root, G(), s * 0.085, 0.33, 0), ft = at(lg, G(), 0, -0.24, 0.015); legs.push({ lg, ft, s }); }
  // one skin over all of it: shells ride on their joint, hoses bend between two
  root.updateWorldMatrix(false, true); const J = [body, head, ant], parts = [], put = (p, o, bone, map, flip = 0) => { for (const k in BOLT) if (k.startsWith(p)) parts.push({ ...BOLT[k], bone: bone ?? 0, map, mat: o.matrixWorld.clone(), flip: flip ? 1 : 0 }); };
  put('b_', body, 0); put('h_', head, 1); put('a_', ant, 2); parts.push(...['h_ear', 'h_cap', 'h_base'].map(k => ({ ...BOLT[k], bone: 1, mat: head.matrixWorld.clone(), flip: 1 })), { ...BOLT.b_boss, bone: 0, mat: body.matrixWorld.clone(), flip: 1 });
  for (const a of arms) { const b = J.push(a.sh, a.el, a.cl) - 3, f = a.s < 0; for (const k of ['m_hose', 'm_fore', 'm_band']) put(k, a.sh, 0, [0, b, b + 1, b + 2], f); put('m_claw', a.cl, b + 2, null, f); } for (const l of legs) { const b = J.push(l.lg, l.ft) - 2, f = l.s < 0; put('l_', l.lg, 0, [0, b, b + 1], f); put('f_', l.ft, b + 1, null, f); }
  bend(solid(parts, k => P[k]), J, root, bolt.m ||= inked(SCUFF));
  const hold = at(body, G(), 0, 0.02, 0.3); dyn(root); return { root, body, head, ant, arms, legs, hold, face };
}

/* ---- the Whisper: a letter that folded itself into a body. Sharp paper outside, wet ink inside,
   one blot for an eye and no mouth at all: the words come out of the page ---- */
const facet = (k, pts, c, uv) => { const g = new THREE.BufferGeometry(), P = pts.map(p => new THREE.Vector3(...p)), v = [], n = [], t = [], N = new THREE.Vector3().crossVectors(P[1].clone().sub(P[0]), P[2].clone().sub(P[0])).normalize(); for (let i = 1; i < P.length - 1; i++) for (const j of [0, i, i + 1]) { v.push(P[j].x, P[j].y, P[j].z); n.push(N.x, N.y, N.z); t.push(...(uv ? uv[j] : [0, 0])); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); k.add(g, c); return k; };
export function whisper() {
  const root = G(), ink = '#1A1426', ink2 = '#2C2340', paper = '#FFFDF4', paper2 = '#D9CFE0', body = at(root, G(), 0, 0, 0), k = new Kit(), two = o => toon({ side: THREE.DoubleSide, ...o });
  // the cloak: one black sheet in deep pleats, torn along the bottom, each valley showing its white side
  const n = 11, ring = (y, r0, r1, z, tear = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (i + 0.5) / n * Math.PI, r = i % 2 ? r1 : r0; return [Math.cos(a) * r, y + (tear ? (i % 2 ? 0.1 : -0.05) + Math.sin(i * 2.4) * tear : 0), Math.sin(a) * r * 0.78 + z]; });
  const rs = [ring(1.46, 0.13, 0.09, 0), ring(1.36, 0.31, 0.23, 0), ring(0.85, 0.31, 0.21, 0.02), ring(0.12, 0.56, 0.37, -0.04, 0.09)];
  for (let j = 0; j < 3; j++) for (let i = 0; i < n * 2; i++) { const q = (i + 1) % (n * 2), a = rs[j], b = rs[j + 1]; facet(k, [a[i], b[i], b[q], a[q]], i % 2 ? ink : ink2); }
  // four letters worn as a collar, each with a corner turned up
  const page = canvasTex(256, 320, x => { x.fillStyle = paper; x.fillRect(0, 0, 256, 320); x.fillStyle = ink; for (let i = 0; i < 8; i++) x.fillRect(26, 34 + i * 32, i % 3 === 2 ? 120 : 200, 9); });
  const lk = new Kit(), uv = [[0, 1], [0, 0], [1, 0], [1, 1]]; for (const s of [-1, 1]) { facet(lk, [[s * 0.03, 1.5, 0.2], [s * 0.05, 1.12, 0.4], [s * 0.3, 1.2, 0.34], [s * 0.34, 1.5, 0.12]], '#fff', uv); facet(lk, [[s * 0.2, 1.54, 0.16], [s * 0.3, 1.2, 0.35], [s * 0.55, 1.34, 0.12], [s * 0.42, 1.62, -0.06]], '#fff', uv); facet(lk, [[s * 0.42, 1.62, -0.06], [s * 0.55, 1.34, 0.12], [s * 0.5, 1.36, -0.2], [s * 0.3, 1.66, -0.2]], '#fff', uv); facet(k, [[s * 0.42, 1.62, -0.06], [s * 0.3, 1.66, -0.2], [s * 0.6, 1.84, -0.16]], paper2); }
  facet(k, [[-0.36, 1.68, -0.2], [0.36, 1.68, -0.2], [0.46, 1.2, -0.3], [0, 1.02, -0.36], [-0.46, 1.2, -0.3]], ink2);
  body.add(k.mesh(two()), lk.mesh(two({ map: page })));
  // the head: a folded kite with two long corners, like a letter that wants to be a wolf
  const head = at(body, G(), 0, 1.78, 0.06), h = new Kit(), top = [0, 0.13, 0.15], chin = [0, -0.3, 0.17], back = [0, 0.02, -0.2];
  for (const s of [-1, 1]) { const ch = [s * 0.235, 0.05, 0], ear = [s * 0.27, 0.52, -0.1], low = [s * 0.1, -0.2, 0.02], mid = [s * 0.11, 0.19, 0.03];
    facet(h, [top, chin, ch], paper); facet(h, [chin, low, ch], paper2); facet(h, [top, ch, mid], paper2); facet(h, [mid, ch, ear], paper); facet(h, [ch, ear, back], ink2); facet(h, [mid, ear, back], ink); facet(h, [top, mid, back], ink2); facet(h, [ch, low, back], ink); facet(h, [low, chin, back], ink2);
    facet(h, [[s * 0.245, 0.1, -0.012], [s * 0.262, 0.4, -0.07], [s * 0.18, 0.25, 0.0]], ink); }
  head.add(h.mesh(two()));
  // the eye: a blot that soaked in across the fold, and ran
  const blot = canvasTex(256, 384, x => { x.clearRect(0, 0, 256, 384); x.fillStyle = ink; x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = 82 * (1 + 0.07 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 9)); x.lineTo(128 + Math.cos(a) * r * 1.18, 130 + Math.sin(a) * r * 0.92); } x.fill(); for (const [px, w, l] of [[92, 11, 118], [132, 15, 214], [168, 9, 88]]) { x.beginPath(); x.moveTo(px - w * 1.7, 180); x.quadraticCurveTo(px - w, 205, px - w * 0.6, 170 + l * 0.8); x.arc(px, 170 + l * 0.86, w * 0.95, Math.PI, 0, true); x.quadraticCurveTo(px + w, 205, px + w * 1.7, 180); x.fill(); } for (const [a, b, r] of [[34, 40, 9], [226, 58, 7], [206, 22, 5], [22, 206, 5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.fillStyle = paper; x.beginPath(); x.ellipse(128, 128, 38, 38, 0, 0, 7); x.fill(); x.fillStyle = ink; x.beginPath(); x.ellipse(128, 128, 14, 27, 0, 0, 7); x.fill(); });
  const pg = new THREE.PlaneGeometry(0.21, 0.315, 12, 4), mp = pg.attributes.position; for (let i = 0; i < mp.count; i++) mp.setZ(i, -Math.abs(mp.getX(i)) * 0.62 - mp.getY(i) * 0.02); pg.computeVertexNormals(); const eye = at(head, new THREE.Mesh(idAttr(pg, 0.88), toon({ map: blot, cut: true, vc: false, flat: true, line: false, side: THREE.DoubleSide })), 0, -0.075, 0.172);
  // arms: strips folded back and forth like a paper fan, ending in a folded hand
  const fan = (q, m, l, w0, w1, y0 = 0) => { const R = i => { const u = i / m, w = (w0 + (w1 - w0) * u) * (i % 2 ? 0.62 : 1.12); return [0, 1, 2, 3].map(e => { const a = e / 4 * Math.PI * 2; return [Math.cos(a) * w, y0 - l * u, Math.sin(a) * w]; }); }; for (let i = 0; i < m; i++) { const a = R(i), b = R(i + 1); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; facet(q, [a[e], a[f], b[f], b[e]], i % 2 ? paper2 : paper); } } };
  const arms = []; for (const s of [-1, 1]) { const sh = at(body, G(), s * 0.36, 1.4, -0.07), a = new Kit(); a.ball(0.06, ink, 0, 0, 0, 1, 14); fan(a, 8, 0.4, 0.105, 0.085); sh.add(a.mesh(two())); const el = at(sh, G(), 0, -0.4, 0), c = new Kit(); fan(c, 8, 0.36, 0.085, 0.07);
    const hd = at(el, G(), 0, -0.35, 0), d = new Kit(); hd.scale.setScalar(1.4); const y = 0.03; facet(d, [[0, y + 0.03, 0.03], [-0.085, y - 0.08, 0.0], [0, y - 0.15, 0.035]], paper); facet(d, [[0, y + 0.03, 0.03], [0, y - 0.15, 0.035], [0.085, y - 0.08, 0.0]], paper2); facet(d, [[0, y + 0.03, 0.03], [0.085, y - 0.08, 0], [0, y - 0.15, -0.02], [-0.085, y - 0.08, 0]], ink2);
    [[-0.066, -0.1, -0.46, 0.2], [-0.022, -0.13, -0.14, 0.26], [0.024, -0.13, 0.14, 0.25], [0.066, -0.1, 0.5, 0.19]].forEach(([x, o, t, l]) => { const dx = Math.sin(t), dy = -Math.cos(t), p = (d, e, z) => [x + dx * d + dy * e, y + o + dy * d - dx * e, z]; const b0 = p(0, 0.024, 0), b1 = p(0, -0.024, 0), r0 = p(0, 0, 0.026), m0 = p(l * 0.5, 0.022, 0.02), m1 = p(l * 0.5, -0.022, 0.02), r1 = p(l * 0.5, 0, 0.05), tip = p(l, 0, -0.012); facet(d, [b0, m0, r1, r0], paper); facet(d, [r0, r1, m1, b1], paper2); facet(d, [b0, b1, m1, m0], ink2); facet(d, [m0, tip, r1], ink); facet(d, [r1, tip, m1], ink); facet(d, [m0, m1, tip], ink); });
    el.add(c.mesh(two())); hd.add(d.mesh(two())); arms.push({ sh, el, wr: hd, s }); }
  dyn(root); return { root, body, head, eye, arms };
}
