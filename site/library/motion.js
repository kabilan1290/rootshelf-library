/* How everyone moves. Bodies follow the walk, and hair, hood and strings arrive a moment later. */
import * as THREE from './three.js';
import { Kit, toon, sheer } from './look.js';
import { hoodie, bolt, Spring, lerp, clamp, at, HANDS } from './anime.js';
import { solid, bend } from './skin.js';
import { CAT } from './shapes.js';
const G = () => new THREE.Group(), sm = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, dampK = (k, dt) => 1 - Math.exp(-k * dt), S = Math.sin, C = Math.cos, PI = Math.PI, wrap = a => Math.atan2(S(a), C(a));
export function blob(r) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), sheer({ color: '#5B4A48', alpha: 0.2 })); m.position.y = 0.02; m.renderOrder = 1; return m; }
const set = (o, x, y = 0, z = 0) => o.rotation.set(x, y, z);
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* what everyone knows about everyone else: where the player is, where Bolt stands, how far the cat has strolled
   from its place (ox, oz), and which floor is free (the room fills that in) */
export const live = { me: { x: 0, y: 0, z: 0, ry: 0, speed: 0, on: false, jump: 9 }, bolt: { x: 0, z: 0, on: false }, cat: { x: 0, z: 0, ox: 0, oz: 0, on: false }, free: null, calm };
// squash, jump and settle after a touch: q is the stretch (below 0 is squashed), y the height
const J = { q: 0, y: 0 };
export function juice(t, A = 0.2, H = 0.14) {
  const a = 0.13, air = H > 0 ? 0.2 + H * 0.9 : 0, l = t - a - air; J.y = 0; if (t < 0 || t > 1.6) J.q = 0; else if (t < a) J.q = -A * S(t / a * PI / 2); else if (l < 0) { const u = (t - a) / air; J.y = H * 4 * u * (1 - u); J.q = A * 0.75 * C(u * PI) ** 2; } else J.q = -A * (H > 0 ? 0.9 : 1) * Math.exp(-6.5 * l) * C(l * 23) * (1 - sm(0.8, 1.4, l)); return J;
}

/* ---- flat anime shapes: stars, puffs, rings and sparks, all in one draw call ---- */
export const fx = (() => {
  const MAX = 96, NAMES = ['star', 'twinkle', 'puff', 'ring', 'streak', 'heart', 'note', 'drop', 'bang', 'bit', 'z', 'coin'], K = Object.fromEntries(NAMES.map((n, i) => [n, i])), DRAG = [2.4, 1.6, 3.4, 0, 5, 1.2, 0.8, 0.6, 3, 1.3, 0.5, 0.8];
  // x y z of the thing touched, then how it moves on the picture plane from there
  const N = 18, D = new Float32Array(MAX * N), c = new THREE.Color(); let mesh = null, a1, a2, a3, geo, head = 0, any = 0;
  function build() {
    const P = [], T = [], I = [], add = (g, kind, tone, z, s = 1, x = 0, y = 0, inner = 0) => { const p = g.attributes.position, b = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) * s + x, p.getY(i) * s + y, z); T.push(kind, tone, inner && Math.hypot(p.getX(i), p.getY(i)) < inner ? 1 : 0); } if (g.index) for (const i of g.index.array) I.push(i + b); else for (let i = 0; i < p.count; i++) I.push(i + b); };
    const poly = p => new THREE.ShapeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(...q)))), spikes = (n, r, o = PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = o + i / n * PI, R = i % 2 ? r : 1; return [C(a) * R, S(a) * R]; })), disc = (r, n = 18) => new THREE.CircleGeometry(r, n), rect = (w, h) => new THREE.PlaneGeometry(w, h);
    add(spikes(5, 0.5), K.star, 0, 0, 1.3); add(spikes(5, 0.5), K.star, 1, 1); add(spikes(5, 0.5), K.star, 2, 2, 0.42, -0.12, 0.16);
    add(spikes(4, 0.3), K.twinkle, 0, 0, 1.25); add(spikes(4, 0.24), K.twinkle, 1, 1);
    const cloud = [[0, 0.1, 0.62], [-0.55, -0.12, 0.44], [0.56, -0.1, 0.42], [-0.2, -0.3, 0.42], [0.28, 0.38, 0.4]]; for (const [x, y, r] of cloud) { add(disc(r + 0.11), K.puff, 0, 0, 1, x, y); add(disc(r), K.puff, 3, 1, 1, x, y); add(disc(r * 0.84), K.puff, 1, 2, 1, x - r * 0.1, y + r * 0.13); }
    add(new THREE.RingGeometry(0.8, 1.05, 44), K.ring, 0, 0, 1, 0, 0, 0.85); add(new THREE.RingGeometry(0.845, 1, 44), K.ring, 1, 1, 1, 0, 0, 0.9);
    add(poly([[0, -0.1], [0.115, 0.62], [0, 1.12], [-0.115, 0.62]]), K.streak, 0, 0); add(poly([[0, 0.02], [0.062, 0.62], [0, 1], [-0.062, 0.62]]), K.streak, 1, 1);
    const hs = new THREE.Shape(); hs.moveTo(0, -0.85); hs.bezierCurveTo(-1.5, 0.15, -0.95, 1.15, 0, 0.42); hs.bezierCurveTo(0.95, 1.15, 1.5, 0.15, 0, -0.85); const hg = new THREE.ShapeGeometry(hs, 10); add(hg, K.heart, 0, 0, 1.24, 0, -0.01); add(hg, K.heart, 1, 1); add(disc(0.14, 10), K.heart, 2, 2, 1, -0.42, 0.34);
    for (const [o, tone, z] of [[0.13, 0, 0], [0, 1, 1]]) { const e = disc(1, 16); e.scale(0.36 + o, 0.27 + o, 1).rotateZ(0.35); add(e, K.note, tone, z, 1, -0.28, -0.72); add(rect(0.13 + o * 2, 1.5 + o * 2), K.note, tone, z, 1, 0.02, 0.02); add(poly([[0 - o, 0.8 + o], [0.62 + o, 0.36 + o], [0.62 + o, -0.06 - o], [0 - o, 0.36 - o]]), K.note, tone, z); }
    const ds = new THREE.Shape(); ds.moveTo(0, 1); ds.bezierCurveTo(0.2, 0.4, 0.62, 0.1, 0.55, -0.35); ds.bezierCurveTo(0.45, -0.95, -0.45, -0.95, -0.55, -0.35); ds.bezierCurveTo(-0.62, 0.1, -0.2, 0.4, 0, 1); const dg = new THREE.ShapeGeometry(ds, 10); add(dg, K.drop, 0, 0, 1.28); add(dg, K.drop, 1, 1); add(disc(0.13, 10), K.drop, 2, 2, 1, -0.2, -0.3);
    for (const [o, tone, z] of [[0.12, 0, 0], [0, 1, 1]]) { add(poly([[-0.27 - o, 1 + o], [0.27 + o, 1 + o], [0.12 + o, -0.3 - o], [-0.12 - o, -0.3 - o]]), K.bang, tone, z); add(disc(0.2 + o), K.bang, tone, z, 1, 0, -0.76); }
    add(rect(1.6, 1.7), K.bit, 0, 0); add(rect(1.36, 1.46), K.bit, 1, 1); add(rect(0.9, 0.12), K.bit, 0, 2, 1, 0, 0.26); add(rect(0.6, 0.12), K.bit, 0, 2, 1, -0.15, -0.12);
    for (const [o, tone, z] of [[0.13, 0, 0], [0, 1, 1]]) { add(rect(1.2 + o * 2, 0.26 + o * 2), K.z, tone, z, 1, 0, 0.68); add(rect(1.2 + o * 2, 0.26 + o * 2), K.z, tone, z, 1, 0, -0.68); add(poly([[0.22 - o, 0.7], [0.6 + o, 0.7], [-0.22 + o, -0.7], [-0.6 - o, -0.7]]), K.z, tone, z); }
    add(disc(1.18, 24), K.coin, 0, 0); add(disc(1, 24), K.coin, 1, 1); add(disc(0.68, 20), K.coin, 3, 2); add(rect(0.2, 0.75), K.coin, 0, 3);
    geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 3)); geo.setIndex(I); const inst = s => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; }; geo.setAttribute('a1', a1 = inst(4)); geo.setAttribute('a2', a2 = inst(4)); geo.setAttribute('a3', a3 = inst(4)); geo.instanceCount = 0;
    mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
      vertexShader: `in vec3 aT; in vec4 a1,a2,a3; out vec3 vC; out float vZ;
      void main(){ float on=step(abs(aT.x-a1.w),.5); vec2 p=position.xy*on; if(aT.z>.5)p*=mix(1.,1.2,a3.w); float s=sin(a2.w),c=cos(a2.w); p=mat2(c,s,-s,c)*p*a2.z+a2.xy;
        vec4 v=viewMatrix*vec4(a1.xyz,1.); v.xy+=p; float k=max(.3,1.-(.16+position.z*.004)/max(-v.z,.4)); v.xyz*=k; vZ=-v.z;
        vC=aT.y<.5?vec3(.13,.07,.16):aT.y<1.5?a3.rgb:aT.y<2.5?vec3(1.):a3.rgb*vec3(.78,.74,.88); gl_Position=projectionMatrix*v; }`,
      fragmentShader: 'precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec3 vC; in float vZ; void main(){o0=vec4(vC,1.); o1=vec4(.5,.5,.93,vZ);}' }));
    mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'fx';
  }
  // one shape. vx vy: speed on the picture; g: pull down; ang spin: its own turn; px py: where it starts
  function put(kind, x, y, z, col, size = 0.1, life = 0.7, vx = 0, vy = 0, g = 0, spin = 0, ang = 0, delay = 0, px = 0, py = 0) {
    const o = head * N, k = K[kind], m = calm ? 0.35 : 1; head = (head + 1) % MAX; c.set(col); D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = k; D[o + 4] = px; D[o + 5] = py; D[o + 6] = vx * m; D[o + 7] = vy * m; D[o + 8] = g * m; D[o + 9] = ang; D[o + 10] = spin * m; D[o + 11] = size; D[o + 12] = life; D[o + 13] = -delay; D[o + 14] = c.r; D[o + 15] = c.g; D[o + 16] = c.b; D[o + 17] = 1; any = 1;
  }
  // many of one shape, thrown out between two angles
  function burst(kind, x, y, z, col, n = 6, v = 1, size = 0.09, life = 0.7, g = 0, a0 = 0, a1 = PI * 2, delay = 0, r = 0.06) { if (calm) n = Math.min(n, 3); const full = a1 - a0 > 6.2, w = full ? n : Math.max(1, n - 1); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + (Math.random() - 0.5) * 0.35) / w, s = v * (0.8 + Math.random() * 0.4), q = kind === 'streak' ? a - PI / 2 : kind === 'puff' ? Math.random() * 6 : (Math.random() - 0.5) * 0.7; put(kind, x, y, z, Array.isArray(col) ? col[i % col.length] : col, size * (0.8 + Math.random() * 0.4), life * (0.85 + Math.random() * 0.3), C(a) * s, S(a) * s, g, kind === 'streak' || kind === 'puff' ? 0 : (Math.random() - 0.5) * 7, q, delay, C(a) * r, S(a) * r); } }
  function tick(dt) {
    if (!mesh || !any) return; let n = 0; const A = a1.array, B = a2.array, E = a3.array;
    for (let i = 0; i < MAX; i++) { const o = i * N; if (!D[o + 17]) continue; const t = D[o + 13] += dt, L = D[o + 12]; if (t >= L) { D[o + 17] = 0; continue; } if (t < 0) { n = n || -1; continue; } const k = D[o + 3], d = Math.exp(-DRAG[k] * dt); D[o + 6] *= d; D[o + 7] = D[o + 7] * d - D[o + 8] * dt; D[o + 4] += D[o + 6] * dt + (k === K.heart || k === K.note || k === K.z ? S(t * 5 + i) * 0.14 * dt : 0); D[o + 5] += D[o + 7] * dt; D[o + 9] += D[o + 10] * dt; D[o + 10] *= Math.exp(-2 * dt);
      const u = t / L; let s, thin = 0; if (k === K.ring) { s = 0.25 + 0.75 * (1 - (1 - u) ** 3); thin = u * u; } else if (k === K.streak) s = Math.min(1, u * 8) * (1 - u * u); else { const a = Math.min(1, u / 0.2) - 1; s = (1 + 2.7 * a * a * a + 1.7 * a * a) * (u > 0.62 ? 1 - ((u - 0.62) / 0.38) ** 2 : 1); }
      if (n < 0) n = 0; const q = n * 4; A[q] = D[o]; A[q + 1] = D[o + 1]; A[q + 2] = D[o + 2]; A[q + 3] = k; B[q] = D[o + 4]; B[q + 1] = D[o + 5]; B[q + 2] = Math.max(0, s) * D[o + 11]; B[q + 3] = D[o + 9]; E[q] = D[o + 14]; E[q + 1] = D[o + 15]; E[q + 2] = D[o + 16]; E[q + 3] = thin; n++; }
    any = n ? 1 : 0; n = Math.max(0, n); geo.instanceCount = n; mesh.visible = n > 0; if (n) a1.needsUpdate = a2.needsUpdate = a3.needsUpdate = true;
  }
  return { put, burst, tick, mesh() { if (!mesh) build(); return mesh; } };
})();

/* ---- bones that reach a point: feet stay on the floor, hands find the pocket ---- */
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), qa = Q(), qb = Q(), qc = Q(), qd = Q(), m4 = new THREE.Matrix4(), e1 = new THREE.Euler();
const TH = 0.36, SH = 0.355, UA = 0.215, FA = 0.222, SOLE = 0.079, BALL = 0.1, HEEL = 0.05;
// leg l so that its foot stands at x y z of the root, turned by yaw. tip above 0 lifts the heel round the ball of the foot, below 0 the toes round the heel
function plant(l, body, x, y, z, yaw, tip, out = 0.42) { // out: how far the knee may point to the side
  const h = SOLE, n = S(Math.abs(tip)), c = 1 - C(tip), dy = (tip > 0 ? BALL : HEEL) * n - h * c, dz = tip > 0 ? BALL * c + h * n : -HEEL * c - h * n;
  qa.copy(body.quaternion).invert(); v1.set(x + dz * S(yaw), y + dy, z + dz * C(yaw)).sub(body.position).applyQuaternion(qa).sub(l.hip.position);
  const d = Math.min(TH + SH - 0.004, v1.length()), k = Math.acos(clamp((d * d - TH * TH - SH * SH) / (2 * TH * SH), -1, 1)), p = TH + SH * C(k), q = SH * S(k), b = Math.asin(clamp(v1.x / p, -out, out)), a = Math.atan2(v1.z, v1.y) - Math.atan2(-q, -p * C(b));
  l.hip.quaternion.setFromEuler(e1.set(a, 0, b)); l.kn.quaternion.setFromEuler(e1.set(k, 0, 0)); qd.copy(body.quaternion).multiply(l.hip.quaternion).multiply(l.kn.quaternion).invert(); qb.setFromEuler(e1.set(tip, yaw, 0, 'YXZ')); e1.order = 'XYZ'; l.an.quaternion.copy(qd).multiply(qb);
}
/* the walk and the run are drawn as key poses, and a curve that never overshoots goes through them.
   keys(span, [when, value], ...): when runs from 0 to span and then starts again */
function keys(span, ...K) {
  const n = K.length, N = 128, T = new Float32Array(N + 1), X = i => K[(i + n) % n][0] + Math.floor(i / n) * span, Y = i => K[(i + n) % n][1], d = i => (Y(i + 1) - Y(i)) / (X(i + 1) - X(i)), m = i => { const a = d(i - 1), b = d(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  for (let q = 0; q <= N; q++) { let x = q / N * span; if (x < K[0][0]) x += span; let i = n - 1; while (i > 0 && x < K[i][0]) i--; const h = X(i + 1) - X(i), u = (x - X(i)) / h, u2 = u * u, u3 = u2 * u; T[q] = (2 * u3 - 3 * u2 + 1) * Y(i) + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * Y(i + 1) + (u3 - u2) * h * m(i + 1); }
  return x => { x = (x / span - Math.floor(x / span)) * N; const i = Math.floor(x); return T[i] + (T[Math.min(N, i + 1)] - T[i]) * (x - i); };
}
// one leg: 0 the heel touches down, 1 the toes leave the floor, 2 the heel is down again. [walk, run]
const TIP = [keys(2, [0, -0.3], [0.13, -0.02], [0.2, 0], [0.56, 0], [0.78, 0.26], [1, 0.86], [1.14, 1.02], [1.42, 0.66], [1.72, 0], [1.9, -0.3]), keys(2, [0, -0.04], [0.12, 0], [0.42, 0.04], [0.72, 0.42], [1, 1.12], [1.2, 1.75], [1.42, 1.45], [1.68, 0.4], [1.9, -0.05])];
const LIFT = [keys(2, [0, 0], [0.999, 0], [1.1, 0.016], [1.28, 0.038], [1.5, 0.05], [1.8, 0.034]), keys(2, [0, 0], [0.999, 0], [1.1, 0.13], [1.26, 0.33], [1.42, 0.35], [1.64, 0.2], [1.86, 0.07])];
// the hips between one heel and the next: contact, down, passing, up. 0 is the lowest, 1 the highest
const RISE = [keys(1, [0, 0.3], [0.15, 0], [0.5, 0.62], [0.8, 1]), keys(1, [0, 0.42], [0.2, 0], [0.5, 0.62], [0.76, 1])];
// one arm, by the leg of its own side: how far forward, and how far the elbow is bent
const ARM = [keys(1, [0.03, -0.41], [0.28, 0], [0.53, 0.47], [0.78, 0.07]), keys(1, [0.1, -0.3], [0.36, 0.42], [0.6, -0.2], [0.86, -1.2])], ELBOW = [keys(1, [0.1, 0.27], [0.6, 0.43]), keys(1, [0.12, 1.3], [0.36, 1.75], [0.62, 1.45], [0.87, 1.35])];
const both = (t, x, r) => r < 0.001 ? t[0](x) : r > 0.999 ? t[1](x) : lerp(t[0](x), t[1](x), r);
// one foot of a stride. u: how far through its turn, D: the part of the turn it is on the floor, L: how far he goes in that time.
// On the floor it goes back exactly as fast as he goes forward, so it never slides. Answer in FT: forward, up, tip of the heel
const FT = { z: 0, y: 0, t: 0, k: 0 };
function footfall(u, D, L, r) {
  const k = u < D ? u / D : 1 + (u - D) / (1 - D); FT.k = k; FT.t = both(TIP, k, r); FT.y = both(LIFT, k, r); if (k < 1) { FT.z = L * (0.5 - k); return FT; }
  const q = k - 1, q2 = q * q, q3 = q2 * q, m = -L * (1 - D) / D; FT.z = L * (6 * q2 - 4 * q3 - 1) * 0.5 + m * (0.3 * (q3 - 2 * q2 + q) + 0.55 * (q3 - q2)); return FT;
}
/* stairs. air.stair says where he is on a flight (main.js): u along it from its lowest edge, v across, up the way it climbs (ax, az), real steps of d by h.
   A foot always comes down in the middle of a real step, so where it lands follows from u alone and never from the clock */
const treadAt = (F, u) => F.y0 + clamp(Math.floor(u / F.d + 0.5001), 0, F.n) * F.h;
const UPTIP = keys(2, [0, 0.06], [0.15, 0], [0.66, 0.02], [1, 0.42], [1.25, 0.6], [1.8, 0.12]), DOWNTIP = keys(2, [0, 0.4], [0.2, 0.02], [0.62, 0.04], [1, 0.5], [1.3, 0.3], [1.75, 0.38]);
// arm a so that its wrist is at x y z of the chest, elbow pushed towards ex ey ez, fingers along fx fy fz, palm facing px py pz
export function reach(a, x, y, z, ex, ey, ez, fx, fy, fz, px, py, pz, w) {
  if (w < 0.01) return; v1.set(x, y, z).sub(a.sh.position); const d = clamp(v1.length(), 0.06, UA + FA - 0.002); v1.normalize(); v2.set(ex, ey, ez).addScaledVector(v1, -(ex * v1.x + ey * v1.y + ez * v1.z)).normalize();
  const ca = clamp((UA * UA + d * d - FA * FA) / (2 * UA * d), -1, 1), sa = Math.sqrt(1 - ca * ca), th = PI - Math.acos(clamp((UA * UA + FA * FA - d * d) / (2 * UA * FA), -1, 1));
  v3.copy(v1).multiplyScalar(-ca).addScaledVector(v2, -sa); v4.copy(v1).multiplyScalar(sa).addScaledVector(v2, -ca); v5.crossVectors(v3, v4); qa.setFromRotationMatrix(m4.makeBasis(v5, v3, v4)); qb.setFromEuler(e1.set(-th, 0, 0));
  a.sh.quaternion.slerp(qa, w); a.el.quaternion.slerp(qb, w); v3.set(-fx, -fy, -fz).normalize(); v5.set(px, py, pz).multiplyScalar(-a.s); v5.addScaledVector(v3, -v5.dot(v3)).normalize(); v4.crossVectors(v5, v3); qc.setFromRotationMatrix(m4.makeBasis(v5, v3, v4)); a.wr.quaternion.slerp(qd.copy(qa).multiply(qb).invert().multiply(qc), w);
}

/* sitting: joints of its own, so that nothing above is disturbed */
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), q1 = Q(), q2 = Q(), X1 = new THREE.Vector3(1, 0, 0);
/* one leg: the ankle goes to t, the knee to the side of k, toes along z, the top of the foot towards u. All in the space of the root */
export function legTo(l, body, t, k, z, u) {
  a1.copy(l.hip.position).applyQuaternion(body.quaternion).add(body.position); a2.copy(t).sub(a1); const d = clamp(a2.length(), 0.12, TH + SH - 0.003); a2.normalize(); a3.copy(k).addScaledVector(a2, -k.dot(a2)).normalize();
  const ca = clamp((TH * TH + d * d - SH * SH) / (2 * TH * d), -1, 1), sa = Math.sqrt(1 - ca * ca), kn = PI - Math.acos(clamp((TH * TH + SH * SH - d * d) / (2 * TH * SH), -1, 1));
  a4.copy(a2).multiplyScalar(-ca).addScaledVector(a3, -sa); a5.copy(a3).addScaledVector(a4, -a3.dot(a4)).normalize(); a3.crossVectors(a4, a5); q1.setFromRotationMatrix(m4.makeBasis(a3, a4, a5)); q2.copy(body.quaternion).invert().multiply(q1); l.hip.quaternion.copy(q2); l.kn.quaternion.setFromAxisAngle(X1, kn); q1.multiply(l.kn.quaternion);
  a5.copy(z).normalize(); a4.copy(u).addScaledVector(a5, -u.dot(a5)).normalize(); a3.crossVectors(a4, a5); q2.setFromRotationMatrix(m4.makeBasis(a3, a4, a5)); l.an.quaternion.copy(q1.invert().multiply(q2));
}
/* how he sits, for each kind of seat. Heights in l and b are counted from the seat, FLOOR means the sole stands on the floor.
   l: ankle, knee towards, toes along, top of the foot towards, for each leg. b: the hips. p, t: how hips and back lean. rest: what the arms do, one after another */
const FLOOR = -9, SITS = {
  floor: { b: [0, 0.105, 0], p: -0.1, t: 0.02, l: [[[-0.105, FLOOR, 0.4], [-0.12, 0.3, 1], [-0.2, 0, 1], [0, 1, 0]], [[0.1, FLOOR, 0.35], [0.1, 0.3, 1], [0.14, 0, 1], [0, 1, 0]]], rest: ['lap', 'side', 'lap2'] },
  table: { b: [0, 0.105, 0.01], p: 0.02, t: 0.17, l: [[[-0.1, FLOOR, 0.36], [-0.1, 0.3, 1], [-0.16, 0, 1], [0, 1, 0]], [[0.095, FLOOR, 0.29], [0.08, 0.3, 1], [0.12, 0, 1], [0, 1, 0]]], rest: ['arms', 'chin', 'arms2'] },
  cross: { b: [0, 0.1, -0.03], p: -0.06, t: 0.08, l: [[[0.1, 0.045, 0.3], [-1, 0.42, 0.5], [0.95, -0.12, 0.28], [-0.1, 0.55, 0.8]], [[-0.105, 0.04, 0.205], [1, 0.42, 0.5], [-0.95, -0.12, 0.28], [0.1, 0.55, 0.8]]], rest: ['knees', 'back', 'lap3'] },
  step: { b: [0, 0.105, 0], p: -0.02, t: 0.1, l: [[[-0.09, -0.29, 0.42], [-0.1, 0.5, 1], [-0.14, 0, 1], [0, 1, 0]], [[0.09, -0.29, 0.42], [0.1, 0.5, 1], [0.14, 0, 1], [0, 1, 0]]], rest: ['lap2', 'side', 'lap'] },
  hang: { b: [0, 0.105, 0], p: -0.08, t: 0.02, l: [[[-0.09, -0.3, 0.4], [-0.05, 0.6, 1], [-0.12, -0.25, 1], [0, 1, 0.25]], [[0.09, -0.29, 0.38], [0.05, 0.6, 1], [0.12, -0.25, 1], [0, 1, 0.25]]], rest: ['side', 'lap', 'side2'] }
};
const EYES_DOWN = { open: 0.3, low: 0.84, brow: 0.6, browY: 8, look: [0, -1.1] }, EYES_DOWN2 = { ...EYES_DOWN, mouth: 'smile', browY: 12 };
export const seatKind = (h, table) => table ? 'table' : h < 0.3 ? 'cross' : h > 0.53 ? 'hang' : 'floor';
// one arm of a rest: the wrist (y from the seat, T: from the table), elbow towards, fingers along, palm facing. x and its directions are for the right arm and are mirrored for the left. t: his back leans that much more
const RESTS = {
  lap: { r: [[0.105, 0.2, 0.2], [0.8, -0.5, -0.5], [-0.25, -0.12, 1], [0, -1, 0]] }, lap2: { t: 0.16, r: [[0.055, 0.205, 0.27], [1, -0.4, -0.3], [-0.9, -0.1, 0.6], [0, -1, 0.1]], a: [[0.07, 0.2, 0.2], [1, -0.4, -0.3], [-0.9, -0.1, 0.6], [0, -1, 0.1]] },
  side: { t: -0.03, r: [[0.235, 0.035, -0.02], [0.5, 0, -1], [0.35, -0.15, 1], [0, -1, 0]], a: [[0.11, 0.2, 0.2], [0.8, -0.5, -0.5], [-0.25, -0.12, 1], [0, -1, 0]] }, side2: { t: 0.06, r: [[0.225, 0.035, 0.03], [0.5, 0, -1], [0.3, -0.15, 1], [0, -1, 0]] },
  arms: { T: 1, r: [[0.1, 0.045, 0.335], [1, -0.35, -0.2], [-0.95, 0, 0.35], [0, -1, 0]], a: [[0.1, 0.045, 0.4], [1, -0.35, -0.2], [-0.95, 0, 0.3], [0, -1, 0]] }, arms2: { T: 1, t: -0.03, r: [[0.16, 0.045, 0.37], [1, -0.5, -0.2], [-0.35, 0, 1], [0, -1, 0]] }, chin: { T: 1, chin: 1, t: 0.03, r: [[0.02, 0.045, 0.37], [1, -0.35, -0.2], [-0.95, 0, 0.3], [0, -1, 0]] },
  knees: { r: [[0.25, 0.2, 0.17], [0.8, -0.3, -0.6], [0.05, -0.35, 1], [0, -1, -0.3]] }, back: { t: -0.24, p: -0.06, r: [[0.25, 0.03, -0.25], [0.4, 0, -1], [0.5, -0.1, -0.7], [0, -1, 0]] }, lap3: { t: 0.05, r: [[0.06, 0.125, 0.25], [1, -0.4, -0.3], [-0.7, -0.35, 0.7], [0, -0.9, -0.3]] }
};
/* the move from standing in front of (or behind) a seat to sitting on it, u from 0 to 1. slide: how much of the way he has gone. main.js puts him there */
export const slide = (u, over, far = 0) => over ? sm(0.12, 0.8, u) : sm(0.08 - 0.06 * far, 0.8 - 0.06 * far, u);

/* ---- the hoodie guy ---- */
const ACTS = { settle: 7.5, window: 3.8, stretch: 3.3, pocket: 5.2, scratch: 2.8 }, ORDER = ['pocket', 'window', 'scratch', 'stretch'];
const NOAIR = { y: 0, vy: 0, v0: 3.6, c: 0, on: false, hit: 0, floor: 0 };
export function player(o) { // o: looks to change, such as { style: 'curtain' }
  const H = hoodie({ head: 1.06, ...o }), { root, body, torso, neck, head, hood, strings, groups, arms, legs } = H, [A0, A1] = arms, shade = blob(0.19); root.add(shade);
  let jl = 1, ph = 0, run = 0, idle = 0, walk = 0, blink = 2, bl = 0, mood = 'calm', moodT = 0, lastRy = 0, lastV = 0, turn = 0, carry = 0, act = null, actT = 0, nextAct = 0.35, actN = -1, wave = 9, hop = 9, fast = 0, rest = 9, side = 1, shiftT = 1.2, gaze = 0, gazeT = 1.5, drop = 0, gust = 0, wind = 9, go = 0, spd = 0, aw = 0, tuck = 0, landed = 9, wasAir = false, sprint = 0, fl = 0, way = 1, two = 1, hang = 0, F0 = null;
  const feet = [0, 1].map(() => ({ x: 0, y: 0, z: 0, off: 0, st: 1, from: 0, lock: false, wx: 0, wz: 0, wy: 0, ox: 0, oz: 0, oy: 0, gx: 0, gz: 0, gh: 0, gy: 0, gt: 0, u: 0, h: 0, ru: 0, rh: 0, v: 0, k: 0 }));
  const s = { hx: new Spring(110, 11, 0.6), hz: new Spring(100, 10, 0.6), hy: new Spring(120, 12, 0.5), hood: new Spring(75, 9, 0.5), st: new Spring(60, 5.5, 0.9), sz: new Spring(60, 5.2, 0.8), lean: new Spring(75, 10, 0.5), q: new Spring(300, 15, 0.16), w: new Spring(24, 7.4, 1.3), arm: new Spring(55, 5, 0.6), az: new Spring(50, 5, 0.4) }, look = { x: 0, y: 0 };
  body.position.y = 0.82;
  // hands: loose while he stands and walks, half a fist when he runs, open for a wave
  const HAND = arms.map(a => { const J = a.hd.h.joints.slice(1), take = p => { a.hd.set(p); return J.map(j => [j.rotation.x, j.rotation.y, j.rotation.z]); }; const fist = take('fist'), open = take('open'), rest = take('rest'); return { J, fist, open, rest, book: HANDS.book ? take('book') : rest, cheek: HANDS.cheek ? take('cheek') : rest, f: 0, o: 0, b: 0, c: 0 }; });
  const grip = (h, f, o, bk = 0, ck = 0) => { if (Math.abs(f - h.f) + Math.abs(o - h.o) + Math.abs(bk - h.b) + Math.abs(ck - h.c) < 0.004) return; h.f = f; h.o = o; h.b = bk; h.c = ck; const r = 1 - f - o - bk - ck; for (let i = 0; i < h.J.length; i++) { const a = h.rest[i], b = h.fist[i], c = h.open[i], d = h.book[i], e = h.cheek[i], v = k => a[k] * r + b[k] * f + c[k] * o + d[k] * bk + e[k] * ck; h.J[i].rotation.set(v(0), v(1), v(2)); } };
  const angle = (x, z) => wrap(Math.atan2(x - root.position.x, z - root.position.z) - root.rotation.y);
  // where to look when nobody asks: Bolt, the cat, the window, or nowhere in particular
  function wander(dt) {
    gazeT -= dt; if (gazeT < 0) { gaze = (gaze + 1 + Math.floor(Math.random() * 2)) % 4; gazeT = gaze ? 1.8 + Math.random() * 2 : 1 + Math.random() * 1.5; } if (!gaze) return 9; const o = gaze === 1 ? live.bolt : gaze === 2 ? live.cat : null, x = o ? o.x : 0, z = o ? o.z : -6, d = Math.hypot(x - root.position.x, z - root.position.z), a = angle(x, z); if ((o && (!o.on || d > 4)) || Math.abs(a) > 1.5) { gazeT = Math.min(gazeT, 0.1); return 9; } look.want = o ? Math.atan2(gaze === 1 ? 0.35 : 1.15, d) * 0.7 : -0.32; return clamp(a, -1.05, 1.05);
  }
  /* sitting. Z comes from main.js: { k: 0 standing to 1 seated, on: true while he goes down or sits, h: height of the seat over his floor, table: height of a table or 0, kind,
     over: he climbs in from behind, ox oz: where he stood, dx dz: where his root is now, both seen from the seat, look: where to look or null, book: the open book, reading } */
  const zq = Q(), zi = Q(), zt = V(), zk = V(), zz = V(), zu = V(), zw = V(), zd = V(), ze = V(), zn = V(), zp = V(), zb = Q(); let zrest = 0, zfrom = 0, zmix = 1, zT = 6, zread = 0, zyaw = 0, zpit = 0, zlook = 1.5, zgo = 0, zgp = 0, zwas = 0, zkind = '';
  const inChest = o => o.applyQuaternion(zi), hand = (a, w) => reach(a, zw.x, zw.y, zw.z, ze.x, ze.y, ze.z, zd.x, zd.y, zd.z, zn.x, zn.y, zn.z, w), L3 = (o, a, b, k, s) => o.set(lerp(a[0], b[0], k) * s, lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  function sitting(Z, t, dt, br, y) {
    const u = Z.k, P = SITS[Z.kind], over = Z.over, seated = sm(0.78, 1, u), a = sm(0, over ? 0.5 : 0.35, u), down = over ? sm(0.52, 0.94, u) : sm(0.1 + 0.26 * Z.far, 0.86, u), tuckIn = over ? sm(0.05, 0.3, u) * (1 - sm(0.6, 0.85, u)) : 0, bow = S(sm(over ? 0.45 : 0, 1, u) * PI) * (over ? 0.24 : 0.46);
    if (zkind !== Z.kind) { zkind = Z.kind; zrest = zfrom = 0; zmix = 1; zT = 5 + Math.random() * 4; zlook = 0.9; }
    if (Z.on && zwas < 0.82 && u >= 0.82) { s.q.v -= calm ? 0.2 : 0.95; s.hx.v += 1.6; s.hood.v -= 1.5; s.st.v += 2; } zwas = u;
    // now and then his arms do something else, and his feet follow a little
    zread += ((Z.reading ? 1 : 0) - zread) * dampK(6, dt); if (zread < 0.003) zread = 0; if (u >= 1 && !Z.reading && !calm && (zT -= dt) < 0) { zfrom = zrest; zrest = (zrest + 1) % P.rest.length; zmix = 0; zT = 8 + Math.random() * 8; } if (zmix < 1) zmix = Math.min(1, zmix + dt / 1.1);
    const mk = sm(0, 1, zmix), F = RESTS[P.rest[zfrom]], T = RESTS[P.rest[zrest]], shift = calm ? 0 : S(t * 0.37) * 0.018 + S(mk * PI) * 0.03 * (zrest % 2 ? 1 : -1);
    const rt = lerp(F.t || 0, T.t || 0, mk) * (1 - zread), rp = lerp(F.p || 0, T.p || 0, mk) * (1 - zread), tb = Z.table ? zread * 0.02 : zread * 0.06;
    body.position.set(lerp(body.position.x, P.b[0] + shift * 0.5, a), lerp(y - tuckIn * 0.03, Z.h + P.b[1] + br * 0.0015 + S(mk * PI) * 0.006, down), lerp(body.position.z, P.b[2], a) + bow * 0.02); const bx = lerp(body.rotation.x, 0, a) + (P.p + rp) * down + bow * 0.55, bz = lerp(body.rotation.z, shift * 0.6, a); body.rotation.set(bx, lerp(body.rotation.y, 0, a), bz);
    // the back: bent forward on the way down, then upright, breathing
    zlook -= dt; if (zlook < 0) { zlook = 1.8 + Math.random() * 3.4; const n = Math.random(); zgo = n < 0.3 ? 0 : (Math.random() - 0.5) * 1.7; zgp = n < 0.3 ? 0.05 : -0.12 + Math.random() * 0.3; } const wantY = Z.look != null ? clamp(Z.look, -1.1, 1.1) : zgo * (calm ? 0 : 1), wantX = Z.look != null ? Z.lookX || 0 : zgp; const gy = wantY * (1 - zread), kk = T.chin && !zread ? 0.35 : 1;
    zyaw += (gy * kk - zyaw) * dampK(4.2, dt); zpit += (wantX * (1 - zread) - zpit) * dampK(4.2, dt); const tx = P.t + rt + tb; torso.rotation.set(lerp(torso.rotation.x, tx + br * 0.014, a) + bow * 0.75, lerp(torso.rotation.y, zyaw * 0.22, a), lerp(torso.rotation.z, -bz * 0.9, a));
    zq.copy(body.quaternion).multiply(torso.quaternion); zi.copy(zq).invert();
    // legs: a foot stays on the floor until it takes its one step. dx dz: how far his root still has to go
    for (let i = 0; i < 2; i++) { const l = legs[i], q = P.l[i], o = feet[i], st = over ? sm(0.04 + i * 0.3, 0.42 + i * 0.32, u) : sm(q[0][1] === FLOOR ? 0.12 + i * 0.16 : 0.42 + i * 0.12, q[0][1] === FLOOR ? 0.5 + i * 0.2 : 0.92 + i * 0.08, u), ar = S(st * PI), hi = over ? Z.h + 0.17 : q[0][1] === FLOOR ? 0.035 : 0.06, stood = i ? 0.1 : -0.1;
      const ty = q[0][1] === FLOOR ? SOLE : Z.h + q[0][1], idle = calm ? 0 : u; let ex = q[0][0], ey = ty, ez = q[0][2]; if (Z.kind === 'hang') { ez += S(t * 1.5 + i * 2.2) * 0.035 * idle; ey += Math.max(0, S(t * 1.5 + i * 2.2)) * 0.008; ey = Math.max(ey, SOLE + 0.02); } else if (Z.kind !== 'cross') ez += (i ? -0.05 : 0.03) * (zrest === 1 ? mk : zfrom === 1 ? 1 - mk : 0);
      zt.set(lerp(Z.ox + stood, ex, st) - Z.dx, lerp(SOLE, ey, st) + ar * hi, lerp(Z.oz + 0.01, ez, st) - Z.dz); const bend = over ? ar : 0; zk.set(lerp(0, q[1][0], st) + bend * l.s * 0.9, lerp(0.2, q[1][1], st) + bend * 0.3, lerp(1, q[1][2], st)); zz.set(lerp(l.s * 0.16, q[2][0], st), lerp(0, q[2][1], st) + (Z.kind === 'hang' ? 0.1 * S(t * 1.5 + i * 2.2 + 0.7) * idle : 0) - bend * 0.25, lerp(1, q[2][2], st)); zu.set(lerp(0, q[3][0], st), lerp(1, q[3][1], st), lerp(0, q[3][2], st));
      if (Z.kind === 'floor' && i && !calm && u >= 1) { const tap = Math.max(0, S(t * 0.33)) > 0.8 ? Math.max(0, S(t * 7)) * 0.16 : 0; zz.y += tap; } legTo(l, body, zt, zk, zz, zu); }
    // arms: to the seat (or to the table when he climbs in), then where they rest
    const hold = sm(0.12, 0.42, u) * (1 - sm(0.8, 1, u)), rest = sm(0.72, 1, u); arms[0].sh.position.y = arms[1].sh.position.y = 0.385 + br * 0.005; for (let i = 0; i < 2; i++) { const A = arms[i], sd = A.s; for (const j of [A.sh, A.el, A.wr]) if (rest > 0.99) j.quaternion.identity();
      if (hold > 0.01) { if (over && Z.table) zw.set(sd * 0.2 - Z.dx * 0.4, Z.table + 0.04, Math.max(0.3, 0.38 - Z.dz * 0.5)); else zw.set(sd * 0.235 - Z.dx, Z.h + 0.05, -0.03 - Z.dz * 0.9); zw.sub(body.position); inChest(zw); zd.set(sd * 0.2, -0.2, over && Z.table ? 1 : 0.7); inChest(zd); zn.set(0, -1, 0); inChest(zn); ze.set(sd * 0.7, 0, -1); inChest(ze); hand(A, hold * 0.95); }
      if (rest > 0.01 && zread < 0.99) { const f = i ? F.r : F.a || F.r, g = i ? T.r : T.a || T.r; L3(zw, f[0], g[0], mk, sd); zw.y += Z.table && T.T ? Z.table : Z.h; zw.y += S(mk * PI) * 0.03; zw.sub(body.position); inChest(zw); L3(ze, f[1], g[1], mk, sd); inChest(ze); L3(zd, f[2], g[2], mk, sd); inChest(zd); L3(zn, f[3], g[3], mk, sd); inChest(zn); hand(A, rest); } }
    const chin = (T.chin ? mk : F.chin ? 1 - mk : 0) * rest * (1 - zread); neck.rotation.set(0, 0, 0);
    // the head
    const read1 = zread, hx = lerp(zpit - (tx + P.p) * 0.75 + S(t * 0.8) * 0.02 - bow * 0.5, Z.table ? 0.5 : 0.52, read1), hy = lerp(zyaw * 0.78, S(t * 0.45) * 0.07, read1), hz = lerp(S(t * 0.31) * 0.03 + chin * 0.13, S(t * 0.3) * 0.02, read1); { const w = sm(0.05, 0.5, u); neck.rotation.set(hx * 0.4 * w, hy * 0.4 * w, hz * 0.4 * w); head.rotation.set(lerp(head.rotation.x, hx * 0.6 + br * 0.01, w), lerp(head.rotation.y, hy * 0.6, w), lerp(head.rotation.z, hz * 0.6, w)); }
    if (chin > 0.01) { const A = arms[0]; zw.set(-0.04, -0.012, 0.115).multiplyScalar(head.scale.x).applyQuaternion(head.quaternion).add(head.position).applyQuaternion(neck.quaternion).add(neck.position); zw.y -= 0.075; zw.x -= 0.012; zd.set(0.12, 1, -0.05); zn.set(0.6, 0.15, -0.75); ze.set(-0.45, -1, 0.35); hand(A, chin); }
    // the open book, in both hands. At a table its lower edge rests on it
    const B = Z.book; if (B) { B.visible = zread > 0.02; if (B.visible) { const tilt = Z.table ? 0.62 : 0.72; if (Z.table) { zp.set(0, Z.table + 0.1, Math.max(0.36, body.position.z + 0.33)).sub(body.position); inChest(zp); } else zp.set(0, 0.125, 0.3); zp.y += br * 0.003 - (1 - zread) * 0.07; zp.z -= (1 - zread) * 0.03; zb.setFromEuler(e1.set(-(tilt + (Z.table ? tx + P.p : 0) * 0.5), PI, S(t * 0.5) * 0.015, 'YXZ')); e1.order = 'XYZ'; B.position.copy(zp); B.quaternion.copy(zb); B.scale.setScalar(lerp(0.4, 1, sm(0, 0.6, zread)));
      for (let i = 0; i < 2; i++) { const A = arms[i], sd = A.s; zw.set(-sd * 0.172, -0.045, -0.024).applyQuaternion(zb).add(zp); zd.set(sd * 0.86, 0.5, 0).applyQuaternion(zb); zn.set(0, 0, 1).applyQuaternion(zb); ze.set(sd * 0.9, -0.75, -0.15); hand(A, zread); } } }
    grip(HAND[0], hold * 0.1, hold * 0.4, zread, chin); grip(HAND[1], hold * 0.1, hold * 0.4, zread, 0);
    if (moodT <= 0 && u >= 1) { mood = zread > 0.5 ? (S(t * 0.21) > 0.75 ? 'smile' : 'calm') : S(t * 0.17) > 0.2 ? 'smile' : 'calm'; moodT = 0.4; }
  }
  return {
    ...H, actName: () => act, phase: () => ph, seat: null, moodTo(m, t = 2) { mood = m; moodT = t; }, wave() { wave = 0; }, hop() { hop = 0; },
    // air: what the jump is doing, from main.js: { y, vy, v0, c: 0 to 1 while he crouches, on: feet off the floor, floor }
    pose(t, dt, speed, carrying, lookAt, ry, still, air = NOAIR) {
      const w = clamp(speed / 1.5, 0, 1), up0 = air.on; run += ((fl > 0.3 ? sm(1.3, 2.15, speed) : sm(1.95, 3.1, speed)) - run) * dampK(9, dt); walk += (w - walk) * dampK(speed > 0.3 ? 12 : 9, dt); if (walk < 0.002) walk = 0; carry += ((carrying ? 1 : 0) - carry) * dampK(9, dt); wave += dt; hop += dt; wind += dt; live.me.on = air.floor < 1.9; live.me.x = root.position.x; live.me.y = air.y; live.me.z = root.position.z; live.me.ry = ry; live.me.speed = speed; live.me.jump += dt;
      aw += ((up0 ? 1 : 0) - aw) * dampK(up0 ? 24 : 30, dt); if (aw < 0.004) aw = 0; tuck += ((up0 ? sm(1, 0.15, Math.abs(air.vy + air.v0 * 0.12) / air.v0) : 0) - tuck) * dampK(18, dt); landed += dt;
      spd += (speed - spd) * dampK(speed > spd ? 14 : 16, dt); const moving = speed > 0.25; go += ((moving ? 1 : 0) - go) * dampK(moving ? 13 : 10, dt); if (go < 0.002) go = 0; if (go > 0.998) go = 1;
      // how long a step is (short ones in a sharp turn), and how much of the time a foot is down, follow from the speed. The rhythm follows from those
      const stepL = lerp(0.3 + 0.25 * spd, 0.4 + 0.14 * spd, run) * Math.max(0.42, 1 / (1 + (turn / 6) ** 2)), D = lerp(clamp(0.665 - 0.052 * spd, 0.56, 0.66), 0.31, run), L = D * 2 * stepL, p0 = ph;
      // he sets off with the foot that carries no weight, and when he stops the swinging foot finishes its step
      if (moving && go < 0.12 && !up0) ph = side > 0 ? 0.25 : 0.75; if (up0) ph += dt * 0.25 * (1 - tuck); else if (moving) ph += dt * speed / (2 * stepL); else if (go > 0.02) { const g = Math.round(ph * 2 - 0.5) / 2 + 0.25; ph += (g - ph) * dampK(9, dt); } if (ph > 1e4) ph -= 1e4;
      const F = up0 ? null : air.stair; fl += ((F ? F.w : 0) - fl) * dampK(F ? 40 : 16, dt); if (fl < 0.004) fl = 0; let U = 0, Sd = 0, Ds = 0.6, As = 0, flip = false;
      if (F) { const f0 = way, n0 = two; if (Math.abs(F.go) > 0.25) way = F.go > 0 ? 1 : -1; two = run > (two > 1 ? 0.35 : 0.6) ? 2 : 1; flip = f0 !== way || n0 !== two; if (F !== F0) { if (F0) for (const o of feet) { const x = F0.ox + o.u * F0.ax + o.v * F0.az - F.ox, z = F0.oz + o.u * F0.az - o.v * F0.ax - F.oz; o.u = x * F.ax + z * F.az; o.v = x * F.az - z * F.ax; flip = true; } F0 = F; } Sd = F.d * two; Ds = two > 1 ? 0.5 : 0.6; As = Ds * Sd + 0.02; U = way > 0 ? F.u : F.len - F.u; const q = (U + As - 0.095 + F.d / 2) / (2 * Sd); let e = q - ph; e -= Math.round(e); if (moving) ph += e * (fl > 0.7 ? 1 : dampK(14, dt) * fl); }
      const step = !up0 && speed > 0.4 && Math.floor(ph * 2) !== Math.floor(p0 * 2), a0 = ph * PI * 2;
      const dr = wrap(ry - lastRy); lastRy = ry; const tv = clamp(dr / Math.max(dt, 0.001), -8, 8), ac = clamp((speed - lastV) / Math.max(dt, 0.001), -14, 14); turn += (tv - turn) * dampK(9, dt);
      if (wasAir && !up0) { landed = 0; const f = clamp(-air.hit / 4.3, 0.3, 1.2); s.q.v -= 3.3 * f; s.lean.v += 1.6 * f; s.arm.v -= 1.5 * f; s.hood.v -= 3 * f; s.st.v += 4 * f; s.hx.v += 3.2 * f; const X = root.position.x, Z = root.position.z, y = air.y + 0.05; if (f > 0.42) for (const q of [-1, 1]) { fx.put('puff', X, y, Z, '#FFF3E2', 0.095 * f, 0.5, q * 0.95, 0.22, 0, 0, 0, 0, q * 0.12); fx.put('puff', X, y, Z, '#FFF3E2', 0.07 * f, 0.42, q * 0.6, 0.42, 0, 0, 0, 0.03, q * 0.09); } } if (up0 && !wasAir) { s.q.v += 2.2; s.hx.v -= 1.5; act = null; nextAct = 4; } wasAir = up0;
      // setting off: a small dip, and he falls into the first step. Pulling up: he folds, his arms swing on, and he settles
      const X = root.position.x, Z = root.position.z, fX = S(ry), fZ = C(ry);
      if (speed > 0.35 && lastV <= 0.35 && rest > 0.12) { s.q.v -= 0.75; s.lean.v += 0.9; s.arm.v += 0.8; wind = 0; }
      if (speed > 0.5) { fast += (speed - fast) * dampK(6, dt); if (speed > 1.2) rest = 0; } else { if (fast > 0.8) { s.q.v -= fast * 0.08; s.lean.v -= fast * 0.5; s.arm.v -= fast * 0.8; s.hx.v += fast * 0.8; s.st.v += fast * 0.5; if (fast > 3.1) { fx.put('puff', X + fX * 0.22, 0.05, Z + fZ * 0.22, '#FFF3E2', 0.09, 0.5, 0.5, 0.25); fx.put('puff', X + fX * 0.2, 0.05, Z + fZ * 0.2, '#FFF3E2', 0.075, 0.45, -0.5, 0.2); } side = ((ph % 1) + 1) % 1 < 0.5 ? 1 : -1; shiftT = 2.2; } fast = 0; } rest += dt; idle = speed < 0.12 ? idle + dt : 0; lastV = speed;
      if (wind < 0.2 && wind + dt >= 0.2 && speed > 3) { fx.put('puff', X - fX * 0.2, 0.06, Z - fZ * 0.2, '#FFF3E2', 0.1, 0.5, 0.45, 0.3); fx.put('puff', X - fX * 0.25, 0.05, Z - fZ * 0.25, '#FFF3E2', 0.08, 0.45, -0.45, 0.25); } if (step && run > 0.8) fx.put('puff', X - fX * 0.3, 0.04, Z - fZ * 0.3, '#FFF3E2', 0.042, 0.3, 0, 0.3);
      const q = s.q.to(0, dt), stand = 1 - sm(0.05, 0.6, walk), calmly = 1 - walk;
      const cr = air.c, sway = S(a0), swg = walk * (1 - aw); let y = lerp(0.82, lerp(0.746 + 0.04 * RISE[0](ph * 2), 0.738 + 0.075 * RISE[1](ph * 2), run), go * (1 - aw)) + q * 0.7 - cr * lerp(0.12, 0.06, run) - aw * 0.015;
      const swing = s.arm.to(0, dt), br = calmly * (S(t * 1.9) + 0.22 * S(t * 3.8 + 0.8)), fold = Math.max(0, -q);
      // standing: the weight goes from one foot to the other, hips one way and shoulders the other
      shiftT -= dt; if (shiftT < 0) { side = -side; shiftT = 3 + Math.random() * 2.6; } const ws = s.w.to(side, dt) * calmly, wa = s.az.to(-s.w.v * 0.07 * calmly, dt);
      const lean = s.lean.to(lerp(0.065 * walk, 0.33, run * (ac < -4 && !up0 ? -0.3 : 1) * (1 - 0.5 * fl)) * (1 - aw * 0.4) + fl * go * (way > 0 ? 0.13 + 0.05 * run : -0.09) + clamp(ac, -8, 8) * 0.006, dt), roll = clamp(-turn * lerp(0.03, 0.06, run) * walk, -0.24, 0.24), rise = aw * clamp(air.vy / air.v0, -1, 1);
      for (let i = 0; i < 2; i++) { const a = arms[i], u = ph + (i ? 0 : 0.5), fw = both(ARM, u, run) * swg, eb = both(ELBOW, u, run) * walk; let sx = -fw - lean * 0.6 + 0.03 * calmly + swing * (i ? 1 : 0.8), ex = -(eb + fold * 2.4 + calmly * (0.28 + 0.05 * br) + Math.abs(swing) * 0.4), sz = Math.max(0.07, lerp(0.13, 0.095, walk) + 0.3 * run + 0.035 * br + fold * 1.3 + a.s * (ws * 0.09 + wa));
        // the jump: arms back in the crouch, thrown up on the way, wide on the way down
        sx += cr * 0.75; ex -= cr * 0.25; const far = clamp(spd / 3.4 - 0.15, 0, 1), jb = i === jl; sx = lerp(sx, lerp(-1.15 - 1.15 * rise - (i ? 0.2 : 0), jb ? 0.75 - 0.35 * rise : -1.2 - 0.5 * rise, far), aw * (1 - carry)); ex = lerp(ex, lerp(-0.45 - 0.35 * tuck, jb ? -0.75 : -0.6, far), aw); sz = lerp(sz, lerp(0.85 - 0.5 * rise, 0.4, far), aw);
        a.sh.rotation.set(lerp(sx - calmly * a.s * ws * 0.09, -0.95, carry), 0, a.s * lerp(sz, 0.05, carry)); a.el.rotation.set(lerp(ex, -0.75, carry), 0, lerp(-a.s * (0.12 * run + 0.06 * calmly), -a.s * 0.5, carry)); a.wr.rotation.set((-0.1 * calmly - 0.12 * C((u - 0.1) * PI * 2) * swg) * (1 - carry), 0, 0); a.sh.position.y = 0.385 + br * 0.007; }
      // body: the hips turn with the leading leg, drop on the side of the free one and move over the foot that carries him; the shoulders answer the other way
      const hipY = -C(a0 - 0.12) * lerp(0.12, 0.2, run) * swg, hipZ = S(a0 + 0.45) * lerp(0.05, 0.085, run) * swg, tz = -hipZ * lerp(1.35, 1.7, run) - ws * 0.13 + roll * 0.25, ty = -hipY + C(a0 + lerp(-0.3, 0.7, run)) * lerp(0.1, 0.36, run) * swg + ws * 0.09 + clamp(turn * 0.03, -0.18, 0.18);
      set(body, lean * 0.35 + fold * 0.6 + cr * lerp(0.28, 0.1, run) + aw * 0.1 * tuck, hipY - ws * 0.05, roll + hipZ + ws * 0.085); set(torso, lean * 0.65 + fold * 1.5 + br * -0.012 + cr * lerp(0.22, 0.08, run) + aw * (0.26 * tuck - 0.1 * Math.max(0, rise)) + C(a0 * 2 - 0.9) * 0.012 * swg, ty, tz);
      torso.scale.set(1 + br * 0.008 - q * 0.45, 1 + br * 0.013 + q * 0.7, 1 + br * 0.022 - q * 0.45); body.position.x = ws * 0.054 + sway * lerp(0.022, 0.03, run) * swg; y -= stand * (0.002 - br * 0.003 + Math.abs(ws) * 0.004);
      // the head: what is near, or something worth a look
      let hx = fl * go * (way > 0 ? -0.06 : 0.16) - lean * 0.85 - fold * 1.2 - cr * 0.45 - aw * 0.2 * tuck, hy = 0, hz = -roll * 0.8 + ws * 0.05 - (hipZ + tz + ws * 0.13 - roll * 0.25) * 0.8, tip = 0, near = Math.abs(lookAt) > 0.01, g = near ? lookAt : 9; look.want = near ? 0.12 : 0; if (!near && idle > 0.8 && !still && !act && !calm) g = wander(dt); if (g > 8) { g = clamp(turn * 0.12, -0.55, 0.55); look.want = 0; } look.y += (g - look.y) * dampK(near ? 7 : 5, dt); look.x += (look.want - look.x) * dampK(5, dt); hy = look.y - (hipY + ty - ws * 0.09) * 0.85 * swg; hx += look.x + S(t * 0.8) * 0.02 * calmly;
      // now and then something to do
      if (idle > nextAct && !act && !carrying && !still && !calm && wave > 1.7) { act = actN < 0 ? 'settle' : ORDER[actN % 4]; actN++; if (act === 'window' && Math.abs(angle(0, -6)) > 1.7) act = 'scratch'; actT = 0; } if (act && (idle === 0 || carrying || still)) { act = null; nextAct = 4; }
      if (act) {
        actT += dt; const T = ACTS[act], k = sm(0, 0.5, actT) * (1 - sm(T - 0.5, T, actT)), kw = sm(0, 0.24, actT) * (1 - sm(T - 0.24, T, actT)), kp = sm(0.1, 0.55, actT) * (1 - sm(T - 0.6, T - 0.14, actT)); // hands go out to the side first, then in
        if (act === 'settle') { // at his ease: one hand in the front pocket, the weight on one leg, a look at Bolt
          side = 1; shiftT = 2; const a = angle(live.bolt.x, live.bolt.z), arm = A0; reach(arm, arm.s * lerp(0.27, 0.142, kp), lerp(0.02, 0.062, kp) + br * 0.004, lerp(0.12, 0.072, kp), arm.s, -0.05, -0.8, -arm.s, -0.1, 0.3, 0, 0.1, -1, kw); hy = lerp(hy, live.bolt.on ? clamp(a, -0.6, 0.6) : 0.44, k); hz += 0.05 * k;
        } else if (act === 'stretch') { // dip, reach right up on the toes, sway, and let go
          const dip = S(clamp(actT / 0.42, 0, 1) * PI), u = sm(0.3, 0.95, actT) * (1 - sm(2.45, 2.72, actT)), o = 1 + 0.12 * Math.exp(-3 * Math.max(0, actT - 0.9)) * S(Math.max(0, actT - 0.9) * 12), sway = S((actT - 0.9) * 2.6) * 0.13 * u; y -= dip * 0.035; torso.rotation.x += dip * 0.12 - 0.17 * u; torso.rotation.z += sway; tip = 0.42 * u; y += 0.045 * u; hx += dip * 0.1 - 0.2 * u; for (let i = 0; i < 2; i++) { const a = arms[i]; reach(a, a.s * (0.36 - 0.05 * u) + sway * 0.3, lerp(0.3, 0.755 * o, u), -0.02, a.s, -0.3, -0.5, a.s * 0.25, 1, 0, 0, 0.3, 1, sm(0.3, 0.6, actT) * (1 - sm(2.6, 2.85, actT))); } if (u > 0.4) { mood = 'blink'; moodT = 0.15; } if (actT >= 2.6 && actT - dt < 2.6) { s.q.v -= 1.5; s.arm.v -= 1.5; s.hx.v += 2; mood = 'smile'; moodT = 1.6; }
        } else if (act === 'window') { // a hand over the eyes, up at the light
          const a = clamp(angle(0, -6), -1.5, 1.5), arm = a > 0 ? A0 : A1, hs = arm.s; hy = lerp(hy, a * 0.68, k); torso.rotation.y += a * 0.3 * k; hx = lerp(hx, -0.42, k); torso.rotation.x -= 0.06 * k; hz += hs * 0.05 * k; const n = 0.012 * S(actT * 2); reach(arm, hs * lerp(0.36, 0.185, kp), lerp(0.3, 0.735 + n, kp), lerp(0.16, 0.225, kp), hs, -0.35, 0.1, -hs, 0.12, 0.5, 0, -1, 0.25, kw); if (k > 0.6) { mood = 'smile'; moodT = 0.2; }
        } else if (act === 'pocket') { // both hands in the front pocket, rocking on his heels
          const rock = S(actT * 2.4) * k; for (let i = 0; i < 2; i++) { const a = arms[i]; reach(a, a.s * lerp(0.27, 0.142, kp), lerp(0.02, 0.062, kp) + br * 0.004, lerp(0.12, 0.072, kp), a.s, -0.05, -0.8, -a.s, -0.1, 0.3, 0, 0.1, -1, kw); a.sh.position.y += 0.018 * k; } torso.rotation.x += 0.05 * k + rock * 0.025; hz += 0.1 * k * side; hx += 0.06 * k; tip = Math.max(0, rock) * 0.16; y += tip * 0.05;
        } else { const c = S(actT * 15) * sm(0.45, 0.6, actT) * (1 - sm(2, 2.2, actT)); reach(A1, lerp(0.38, 0.135, kp) + c * 0.012, lerp(0.35, 0.735, kp) + c * 0.018, -0.045 * kp, 1, 0.1, 0.1, -0.75, 0.25, -0.3, -0.4, -0.6, 0.3, kw); hz -= 0.2 * k; hy += 0.22 * k; hx += 0.1 * k; s.hz.v += c * k * 1.1; if (k > 0.6) { mood = 'think'; moodT = 0.2; } }
        if (actT > T) { const act0 = act; act = null; idle = 0.13; nextAct = act0 === 'settle' ? 5 : 6 + Math.random() * 5; shiftT = Math.min(shiftT, 0.4); }
      }
      if (wave < 1.8) { const k = sm(0, 0.28, wave) * (1 - sm(1.45, 1.8, wave)); reach(A0, -0.3 + S(wave * 13) * 0.07, 0.72, 0.1, -1, -0.5, 0, S(wave * 13) * 0.45, 1, 0, 0, 0, 1, k); hz -= 0.1 * k; }
      { const f = run * 0.8 * (1 - carry) + 0.12 * walk * (1 - run) * (1 - carry), o = wave < 1.8 ? sm(0, 0.25, wave) * (1 - sm(1.4, 1.8, wave)) : 0; grip(HAND[0], f * (1 - o), o); grip(HAND[1], f, 0); }
      if (hop < 0.75) { const u = clamp((hop - 0.14) / 0.42, 0, 1), up = 4 * u * (1 - u); if (hop < 0.14) y -= S(hop / 0.14 * PI / 2) * 0.07; y += up * 0.22; A0.sh.rotation.x -= up * 2; A1.sh.rotation.x -= up * 2; if (hop >= 0.56 && hop - dt < 0.56) s.q.v -= 2; drop = up * 0.22; } else drop = 0;
      body.position.y = y; shade.visible = !(this.seat?.k > 0.5); shade.position.y = 0.02 + (F && fl > 0.5 ? treadAt(F, F.u) : air.floor) - air.y; shade.scale.setScalar(1 - clamp(air.y - air.floor, 0, 0.6) * 0.7); set(neck, hx * 0.4, hy * 0.4, hz * 0.4); set(head, hx * 0.6 + br * 0.012, hy * 0.6, hz * 0.6);
      // feet: planted while he stands (the resting one a little out and forward), and on a stride when he goes. One goal for both, so neither pops
      const cy = C(ry), sy = S(ry);
      for (let i = 0; i < 2; i++) {
        const l = legs[i], o = feet[i], other = feet[1 - i], f = sm(0.05, 0.95, (1 - l.s * ws) / 2), a = ph + (i ? 0 : 0.5); footfall(a - Math.floor(a), D, L, run); const k = FT.k;
        // turning on the spot: a foot stays where it is until it is twisted too far, then takes a small step round
        if (go > 0.3 || aw > 0.2) { o.off *= 1 - dampK(12, dt); o.st = 1; } else { o.off = clamp(o.off - dr, -1.1, 1.1); if (o.st >= 1 && other.st >= 0.75 && Math.abs(o.off) > (idle > 0.35 ? 0.12 : 0.42)) { o.st = 0; o.from = o.off; } if (o.st < 1) { const was = sm(0, 1, o.st); o.st = Math.min(1, o.st + dt / 0.2); o.off -= o.from * (sm(0, 1, o.st) - was); } }
        const sx = l.s * (0.084 + 0.04 * f), sz = -0.02 + 0.085 * f, c = C(o.off), n = S(o.off), g = go * go * (3 - 2 * go), toe = l.s * lerp(0.16 + 0.26 * f, 0.09, g) + o.off * (1 - g); let gx = lerp(sx * c + sz * n, l.s * lerp(0.062, 0.07, run), g), gz = lerp(sz * c - sx * n, FT.z - lerp(0.07, 0.15, run) * Math.min(1, spd / 1.4), g), gy = toe;
        // a foot on the floor stays on its spot of the floor, whatever he does above it: turning, speeding up, coming to a stop
        const down = k < 1 && go > 0.3 && aw < 0.2 && (moving || o.lock); if (down && !o.lock) { o.lock = true; const x = gx + o.ox, z = gz + o.oz; o.wx = X + x * cy + z * sy; o.wz = Z - x * sy + z * cy; o.wy = ry + gy + o.oy; } if (!down) o.lock = false;
        if (o.lock) { const x = o.wx - X, z = o.wz - Z; let ex = x * cy - z * sy - gx, ez = x * sy + z * cy - gz; const e = Math.hypot(ex, ez), m = 0.17; if (e > (moving ? 0.6 : m)) o.lock = false; if (e > m) { ex *= m / e; ez *= m / e; } o.ox = ex; o.oz = ez; o.oy = clamp(wrap(o.wy - ry - gy), -0.6, 0.6); } else { const q = 1 - dampK(k >= 1 && go > 0.3 ? lerp(9, 16, run) : 12, dt); o.ox *= q; o.oz *= q; o.oy *= q; }
        gx += o.ox; gz += o.oz; gy += o.oy; if (gx * l.s < 0.015) gx = l.s * 0.015; // never one foot through the other
        const settle = go < 1 && !moving ? S(clamp(1 - go, 0, 1) * PI) * 0.02 * (k >= 1 ? 1 : 0) : 0, drift = go < (moving ? 0.3 : 0.75) && !o.lock ? Math.min(0.05, Math.hypot(gx - o.x, gz - o.z) / Math.max(dt, 0.001) * 0.04) : 0; o.y += (drift - o.y) * dampK(drift > o.y ? 45 : 14, dt); o.x = gx; o.z = gz; let gh = FT.y * g + Math.max(o.y, settle, o.st < 1 ? S(o.st * PI) * 0.045 : 0), gt = lerp(tip, FT.t * Math.min(1, 0.35 + spd * 0.5), g);
        // in the air: a last push from the toes, knees up at the top, feet out for the floor on the way down
        if (!up0 && aw < 0.05) jl = spd > 1.5 ? (feet[1].gz > feet[0].gz ? 1 : 0) : 1;
        if (aw > 0) { const jb = i === jl, lead = jb ? 1 : -1, sp1 = clamp(spd / 3.4 - 0.15, 0, 1), T = Math.max(tuck, sp1 * clamp(1 + rise * 2, 0, 1)), spread = clamp(spd / 4, 0, 1) * 0.24; gx = lerp(gx, l.s * 0.085, aw); gz = lerp(gz, lead * (0.05 + spread) * (0.4 + 0.6 * T) - 0.05 + 0.04 * Math.max(0, -rise), aw); gh = lerp(gh, (jb ? T * 0.27 : tuck * 0.2) + 0.015, aw); gt = lerp(gt, jb ? 0.35 + 0.35 * Math.max(0, rise) : 0.7 + 0.25 * tuck, aw); gt *= 1 - 0.6 * Math.max(0, -rise); }
        if (fl > 0.5) o.lock = false;
        if (F) { // where this foot belongs on the flight, u along it and h high
          const a = (U + As - 0.095 + F.d / 2) / (2 * Sd) + i * 0.5, cyc = Math.floor(a), f = a - cyc, k = f < Ds ? f / Ds : 1 + (f - Ds) / (1 - Ds), c = 0.095 - F.d / 2 + 2 * Sd * (cyc - i * 0.5), at = x => treadAt(F, way > 0 ? x : F.len - x), q = Math.max(0, k - 1), h0 = at(c), h1 = at(c + 2 * Sd);
          const p = way > 0 ? sm(0.12, 0.95, q) : sm(0.02, 0.85, q), hh = lerp(h0, h1, way > 0 ? sm(0, 0.5, q) : sm(0.4, 1, q)) + 0.055 * S(q * PI); let uu = c + 2 * Sd * p; if (way < 0) uu = F.len - uu;
          const fu = sy * F.ax + cy * F.az, side = l.s * (cy * F.ax - sy * F.az), n = Math.floor(F.u / F.d + 0.5), su = (Math.abs(fu) < 0.6 ? n * F.d + side * 0.06 : fu > 0 ? (n - 0.5) * F.d + 0.1 : (n + 0.5) * F.d - 0.1), sh = treadAt(F, su), g1 = go * go * (3 - 2 * go), tu = lerp(su, uu, g1), th = lerp(sh, hh, g1) + (g1 > 0.02 && g1 < 0.98 && !moving ? S(g1 * PI) * 0.03 * i : 0);
          if (flip && fl > 0.1) { o.ru = o.u - tu; o.rh = o.h - th; } o.ru *= 1 - dampK(13, dt); o.rh *= 1 - dampK(13, dt); o.u = tu + o.ru; const wv = F.v + l.s * 0.074 * (cy * F.az + sy * F.ax); if (fl < 0.1) o.v = wv; else if (k >= 1 || go < 0.5) o.v += (wv - o.v) * dampK(14, dt); else o.v = clamp(o.v, wv - 0.2, wv + 0.2);
          // no foot goes through a step: heel, ball and toe all stay above what is under them
          const e = fu > 0 ? 1 : -1, low = Math.abs(fu) < 0.6 ? treadAt(F, o.u) : Math.max(treadAt(F, o.u - e * 0.06), treadAt(F, o.u + e * 0.15)); o.h = Math.max(th + o.rh, low);
          const dx = (o.u - F.u) * F.ax + (o.v - F.v) * F.az, dz = (o.u - F.u) * F.az - (o.v - F.v) * F.ax; gx = lerp(gx, dx * cy - dz * sy, fl); gz = lerp(gz, dx * sy + dz * cy, fl); gh = lerp(gh, o.h - air.y, fl); gt = lerp(gt, (way > 0 ? UPTIP : DOWNTIP)(k) * go, fl); gy = lerp(gy, l.s * 0.09, fl); o.k = k;
        }
        o.gx = gx; o.gz = gz; o.gh = gh; o.gy = gy; o.gt = gt;
      }
      // on a flight the hips ride over the steps, never higher than the leg that carries him is long
      { let q = 0; if (F) { const a = feet[0], b = feet[1]; let top = lerp((a.gh + b.gh) / 2, way > 0 ? 0.03 : -0.03, go); for (const o of feet) { if (go > 0.5 && o.k > 1.05) continue; const r = Math.hypot(o.gz, 0.02), h = o.gh + SOLE + 0.05 * Math.max(0, o.gt) + Math.sqrt(0.49 - Math.min(0.2, r * r)) - y; top = Math.min(top, h - legs[0].hip.position.y); } q = clamp(top, -0.16, 0.2) * fl; } hang += (q - hang) * dampK(F ? 22 : 14, dt); if (Math.abs(hang) < 1e-4) hang = 0; body.position.y = y + hang; }
      for (let i = 0; i < 2; i++) { const o = feet[i]; plant(legs[i], body, o.gx, SOLE + drop + o.gh, o.gz, o.gy, o.gt, o.lock || fl > 0.1 ? 0.42 : lerp(0.42, 0.13, run * (1 - aw))); }
      { const q0 = this.seat; if (q0 && q0.k > 0) sitting(q0, t, dt, br, y); else if (q0?.book) q0.book.visible = false; }
      // what trails behind. Hanging things swing one way, the crown of the hair the other
      gust += (Math.max(0, S(t * 0.43) * S(t * 0.71 + 1) - 0.25) - gust) * dampK(2, dt); const fall = aw * clamp(-air.vy / 3.6, -0.6, 1), vy = -S(a0 * 2) * swg * lerp(0.3, 1, run), drag = walk * lerp(0.08, 0.42, run) + fall * 0.45, breeze = calm ? 0 : S(t * 1.1) * 0.03 + S(t * 2.3) * 0.018 + gust * (0.12 + 0.07 * S(t * 6.5)), hX = s.hx.to(-drag + vy * lerp(0.1, 0.4, run) - ac * 0.006 + breeze * 0.8 + q * 1.2, dt), hZ = s.hz.to(clamp(turn * 0.09, -0.5, 0.5) + sway * 0.04 * swg + breeze, dt), hY = s.hy.to(clamp(-turn * 0.06, -0.4, 0.4), dt);
      set(groups.front, -hX * 0.38, hY * 0.3, -hZ * 0.4); set(groups.top, hX * 0.8, hY * 0.4, hZ * 0.7); set(groups.back, clamp(-hX * 1.05, -0.12, 0.7), hY * 0.8, -hZ * 0.85); set(hood, clamp(s.hood.to(-hX * 0.7 + vy * 0.2 - q * 2 + fall * 0.35, dt) * 0.6, -0.12, 0.4), hY * 0.25, -hZ * 0.35); const st = Math.max(-0.6, s.st.to(-drag * 1.3 - vy * 0.3 - lean - torso.rotation.x * 0.5 + q, dt)), sz = clamp(s.sz.to(-hZ * 1.15 - torso.rotation.z, dt), -0.55, 0.55); set(strings[0], Math.min(0.05, st * 0.9), 0, sz * 0.85); set(strings[1], Math.min(0.05, st), 0, sz);
      // face
      blink -= dt; if (blink < 0) { bl = 0.13; blink = 1.6 + Math.random() * 3.4; if (Math.random() < 0.2) blink = 0.25; } bl -= dt; moodT -= dt; const m = moodT > 0 ? mood : aw > 0.4 ? 'smile' : run > 0.6 ? 'grin' : 'calm'; if (zread > 0.5 && this.seat?.k > 0.5) { if (bl > 0) H.face('blink'); else H.face(m === 'smile' ? EYES_DOWN2 : EYES_DOWN, m === 'smile' ? 'rdp2' : 'rdp'); } else H.face(bl > 0 && m !== 'happy' ? 'blink' : m);
      return step;
    }
  };
}

/* ---- Bolt ---- */
const FIDGET = ['tap', 'tilt', 'flick', 'peer'], FID = { tap: 2.6, tilt: 1.9, flick: 2, peer: 2.4 };
export function helper() {
  const B = bolt(), { root, body, head, ant, arms, legs } = B, shade = blob(0.17); root.add(shade); let wave = 9, blink = 3, bl = 0, hy = 0, hp = 0, mood = null, moodT = 0, talk = 0, jig = 9, act = null, actT = 0, next = 2.5, n = 0, hop = 9, joy = 2, met = 0, lastY = 0, copied = 0; const ax = new Spring(150, 4.2, 1), az = new Spring(130, 3.8, 1), q = new Spring(260, 13, 0.2), nod = new Spring(90, 8, 0.6);
  return { ...B, wave() { wave = 0; hop = 0; }, copy() { if (jig > 2.4 && hop > 0.8) { hop = 0; copied = 1; mood = 'happy'; moodT = 1.4; } }, moodTo(m, s = 2) { mood = m; moodT = s; }, talk(on) { talk = on ? 0.25 : 0; }, jig() { jig = 0; const p = root.position; fx.burst('heart', p.x, 1.35, p.z, '#FF6B8A', 5, 0.9, 0.09, 1.1, -0.3, 0.5, PI - 0.5, 0.2); fx.burst('star', p.x, 1.1, p.z, '#FFD23F', 7, 1.5, 0.08, 0.8, 1.6); },
    pose(t, dt, lookAt, happy) {
      const p = root.position, near = live.me.on ? Math.hypot(live.me.x - p.x, live.me.z - p.z) : 9, close = near < 2.1, busy = B.hold.children.length > 0; live.bolt.x = p.x; live.bolt.z = p.z; live.bolt.on = true;
      wave += dt; jig += dt; hop += dt; blink -= dt; bl -= dt; moodT -= dt; talk -= dt; if (blink < 0) { bl = 0.12; blink = 1.5 + Math.random() * 3; if (Math.random() < 0.25) blink = 0.22; }
      // small habits, one after another; someone coming close stops them
      if (close && !met) { met = 1; if (hop > 1.2 && wave > 2) hop = 0; } if (near > 3.4) met = 0;
      if (!act && talk <= 0 && jig > 2.4 && hop > 1 && !calm && (next -= dt) < 0) { act = FIDGET[n++ % 4]; actT = 0; } if (act) { actT += dt; if (talk > 0 || actT > FID[act]) { act = null; next = 0.9 + Math.random() * 1.6; } }
      const a = act, k = a ? sm(0, 0.3, actT) * (1 - sm(FID[a] - 0.35, FID[a], actT)) : 0, tap = a === 'tap' ? k * Math.max(0, S(actT * 13)) : 0;
      if (happy && !calm && jig > 3 && talk <= 0 && (joy -= dt) < 0) { hop = 0; joy = Math.random() < 0.35 ? 0.62 : 2.4 + Math.random() * 2.2; }
      if (hop > 1.2) copied = 0;
      const jg = jig < 2.4 ? 1 - sm(2, 2.4, jig) : 0, j = jg * S(jig * 12), jy = jg * Math.abs(S(jig * 12)) * 0.13, h = juice(hop, 0.16, calm ? 0 : copied ? 0.3 : happy ? 0.2 : 0.11), hq = h.q, hop_y = h.y; if (hop > 0.13 && hop_y === 0 && lastY > 0 && hop < 1) { q.v -= 0.6; if (happy) { fx.put('twinkle', p.x, 1.35, p.z, '#FFE88A', 0.09, 0.5, 0.7, 0.7, 0, 3); fx.put('twinkle', p.x, 1.35, p.z, '#FFE88A', 0.07, 0.5, -0.7, 0.6, 0, -3); } } lastY = hop_y;
      const sq = q.to(0, dt) + hq - jg * Math.max(0, 0.5 - Math.abs(S(jig * 12))) * 0.2, hov = S(t * 2.1) * 0.014, up = hop_y + jy; p.y = up; shade.position.y = 0.02 - up; const sway = S(t * 1.05);
      hy += (lookAt - hy) * dampK(6, dt); hp += ((close ? -0.17 : near < 4 ? -0.07 : 0) - hp) * dampK(4, dt);
      body.position.y = 0.42 + hov + sq * 0.12; body.position.x = sway * 0.014; body.scale.set(1 - sq * 0.55, 1 + sq, 1 - sq * 0.55); set(body, S(t * 1.3) * 0.02 + (close ? 0.05 : 0) + (a === 'peer' ? 0.2 * k : 0), j * 0.4 + hy * 0.22, sway * 0.04 + (a === 'peer' ? S(actT * 2.6) * 0.09 * k : 0));
      for (let i = 0; i < 2; i++) { const l = legs[i]; l.lg.rotation.x = j * (i ? -0.5 : 0.5) + up * (i ? 1.2 : -0.6) - (a === 'tap' && i ? 0.16 * k : 0); l.lg.rotation.z = sway * 0.012; l.lg.position.y = 0.33 + Math.min(0, hq) * 0.08; l.ft.rotation.x = (i && a === 'tap' ? 0.16 * k - tap * 0.68 : 0) + up * 1.6; l.ft.rotation.y = l.s * 0.14; }
      const tl = a === 'tilt' ? k * (0.34 + 0.05 * S(actT * 5)) : 0, pk = a === 'flick' ? k : 0, nd = nod.to(tap * 0.06 + hp - pk * 0.2 + (a === 'peer' ? 0.18 * k : 0), dt);
      set(head, nd + S(t * 1.1) * 0.03 - (talk > 0 ? Math.abs(S(t * 9)) * 0.07 : 0), hy * 0.8 + (a === 'peer' ? S(actT * 2.6) * 0.55 * k : 0) + pk * 0.15, S(t * 0.7) * 0.05 + (happy ? S(t * 3) * 0.07 : 0) + tl + (talk > 0 ? S(t * 4.5) * 0.05 : 0) + pk * 0.12); head.position.y = 0.36 + sq * 0.12 + tap * 0.006;
      // the antenna is always a beat late
      if (a === 'flick' && actT - dt < 0.95 && actT >= 0.95) { ax.v -= 5; az.v += 15; fx.put('twinkle', p.x, 1.34, p.z, '#FF8A7A', 0.07, 0.45, 0, 0.3, 0, 4); fx.put('ring', p.x, 1.32, p.z, '#FFF6E4', 0.17, 0.4); } set(ant, ax.to(-head.rotation.x * 2.6 + S(t * 2.1 - 1.1) * 0.16 + j * 0.5 - sq * 2.4 - tap * 0.25, dt), 0, az.to(-(head.rotation.z + body.rotation.z) * 3 - (hy - lookAt) * 0.9 + S(t * 1.05 - 0.9) * 0.12, dt));
      for (let i = 0; i < 2; i++) { const m = arms[i], g = talk > 0 ? S(t * 7 + i * 2) * 0.45 : 0, o = a === 'tap' ? k : 0; set(m.sh, -0.15 + g * 0.7 + S(t * 2.1 - 0.6 + i) * 0.07 - jg * Math.abs(j) * 1.9 - up * 5 - sq * 0.8, 0, m.s * (0.2 + jg * 0.5 + up * 2.6 + o * 0.62 - sq * 0.5)); set(m.el, -0.35 - Math.max(0, g) * 1.2 - o * 0.2, 0, -m.s * o * 1.75); }
      if (pk) { const m = arms[1], f = S(clamp((actT - 0.75) / 0.3, 0, 1) * PI); m.sh.rotation.x = lerp(m.sh.rotation.x, -2.75, pk); m.sh.rotation.z = lerp(m.sh.rotation.z, 0.32 - f * 0.3, pk); m.el.rotation.x = lerp(m.el.rotation.x, -0.35 - f * 0.4, pk); } if (a === 'peer') for (let i = 0; i < 2; i++) { arms[i].sh.rotation.x += 0.75 * k; }
      if (busy) for (let i = 0; i < 2; i++) { const m = arms[i]; set(m.sh, -0.95 - up * 1.5, 0, m.s * 0.06); set(m.el, -0.5, 0, -m.s * 0.45); }
      if (wave < 1.8) { const w = sm(0, 0.2, wave) * (1 - sm(1.5, 1.8, wave)), m = arms[0]; m.sh.rotation.x = lerp(m.sh.rotation.x, -2.7, w); m.sh.rotation.z = lerp(m.sh.rotation.z, -0.3, w); m.el.rotation.x = lerp(m.el.rotation.x, -0.2, w); m.el.rotation.z = S(wave * 14) * 0.6 * w; head.rotation.z += 0.1 * w * S(wave * 7); }
      const e = moodT > 0 ? mood : talk > 0 ? (Math.floor(t * 8) % 2 ? 'talk' : 'idle') : jig < 2.4 ? 'love' : bl > 0 ? 'blank' : happy || (hop < 0.9 && hop > 0.1) ? 'happy' : a === 'tilt' ? 'think' : 'idle'; look2[0] = clamp(hy * 0.9 + (a === 'peer' ? S(actT * 2.6) * 0.5 : 0), -0.7, 0.7); look2[1] = pk ? 0.6 * pk : close ? 0.35 : 0; look2[0] = Math.round(look2[0] * 5) / 5; look2[1] = Math.round(look2[1] * 5) / 5; B.face(e, look2);
    } };
}
const look2 = [0, 0];

/* ---- the cat: naps on the window seat, goes for a walk, and has opinions about you ---- */
const PAW = [[[0.19, 0.1], [0.115, 0.082], [0.034, 0.098]], [[0.185, -0.105], [0.112, -0.078], [0.052, -0.138]]].map(P => { const a = [P[1][0] - P[0][0], P[1][1] - P[0][1]], b = [P[2][0] - P[1][0], P[2][1] - P[1][1]]; return { P, la: Math.hypot(...a), lb: Math.hypot(...b), ta: Math.atan2(a[1], -a[0]), tb: Math.atan2(b[1], -b[0]) }; }); // fore and hind leg: shoulder, elbow, wrist as [height, forward], the same numbers as in dev/model/cat.py
const TAILX = [0.42, 0.24, 0.14, 0, -0.26, -0.4], TAILU = [0.62, 0.14, 0.04, -0.06, -0.1, -0.12], TAILN = [1, 0.8, 0.6, 0.45, 0.15, 0];
export function cat() {
  const root = G(), body = at(root, G(), 0, 0.205, -0.1), chest = at(body, G(), 0, 0.005, 0.12), head = at(chest, G(), 0, 0.09, 0.145);
  const legs = []; for (let i = 0; i < 4; i++) { const f = i < 2, { P } = PAW[f ? 0 : 1], x = (i % 2 ? 1 : -1) * 0.043, up = f ? at(chest, G(), x, P[0][0] - 0.21, P[0][1] - 0.02) : at(body, G(), x, P[0][0] - 0.205, P[0][1] + 0.1), lo = at(up, G(), 0, P[1][0] - P[0][0], P[1][1] - P[0][1]), pw = at(lo, G(), 0, P[2][0] - P[1][0], P[2][1] - P[1][1]); legs.push({ up, lo, pw, f, z: f ? 0.098 : -0.138, k: PAW[f ? 0 : 1], y: up.position.y, ph: [0.25, 0.75, 0, 0.5][i], x }); }
  const tail = []; let tp = body; for (let i = 0; i < 6; i++) { tp = at(tp, G(), 0, i ? 0 : 0.027, i ? -0.052 : -0.078); tail.push(tp); }
  { root.updateWorldMatrix(false, true); const C = { fur: ['#332544', 0.3], pale: ['#FFF3E0', 0.36], pink: ['#F0789A', 0.42] }; const J = [body, chest, head, ...legs.flatMap(l => [l.up, l.lo, l.pw]), ...tail], put = (k, map, flip) => ({ ...CAT[k], bone: 0, map, flip }), parts = ['fur', 'bib', 'muz', 'inner', 'nose'].map(k => put(k, [0, 1, 2])); legs.forEach((l, i) => { for (const k of l.f ? ['lf', 'sf'] : ['lh', 'sh']) parts.push(put(k, [3 + i * 3, 4 + i * 3, 5 + i * 3, 3 + i * 3], i % 2 ? 0 : 1)); }); for (const k of ['tail', 'tip']) parts.push(put(k, [15, 16, 17, 18, 19, 20])); bend(solid(parts, k => C[k]), J, root); }
  const eye = n => { const C = { iris: ['#FFD24A', 0.5], pup: ['#1D1220', 0.55], dot: ['#FFFFFF', 0.6] }, e = new THREE.Mesh(solid(Object.keys(CAT).filter(k => k.startsWith(n)).map(k => CAT[k]), k => C[k]), toon({ glow: 0.6 })); head.add(e); return e; }; const open = eye('eo'), shut = eye('es');
  const place = (l, hy, hz, a, c, ty, tz, w) => { // the paw stands at ty tz of the room; a: how far the hips are tipped, c: the chest on top of that
    let y = l.up.position.y, z = l.up.position.z, r = a; if (l.f) { r = a + c; const p = y * C(c) - z * S(c), q = y * S(c) + z * C(c); y = p + chest.position.y; z = q + chest.position.z; } const oy = hy + y * C(a) - z * S(a), oz = hz + y * S(a) + z * C(a), k = l.k, dy = ty - oy, dz = tz - oz, d = clamp(Math.hypot(dy, dz), 0.05, k.la + k.lb - 0.0015), A = Math.acos(clamp((k.la * k.la + d * d - k.lb * k.lb) / (2 * k.la * d), -1, 1)), t = Math.atan2(dz, -dy) + (l.f ? -A : A), ez = d * S(Math.atan2(dz, -dy)) - k.la * S(t), ey = d * C(Math.atan2(dz, -dy)) - k.la * C(t), u = -(t - k.ta), v = -(Math.atan2(ez, ey) - k.tb); l.up.rotation.x = u - r; l.lo.rotation.x = v - u; l.pw.rotation.x = w - v; };
  root.traverse(m => m.isMesh && m.layers.enable(3)); const shade = blob(0.12); root.add(shade); let pet = 9, ph = 0, sit = 1, curl = 1, was = 'nap', ox = 0, oz = 0, ry = 0.5, px = 0, pz = 0, first = true, mood = '', moodT = 0, aware = 0, bored = 0, seen = 9, hx = 0, hy = 0, rush = 0, zz = 1, st = 0, blinkT = 3, tailUp = 0, gait = 0; const sq = new Spring(200, 12, 0.2);
  const go = (m, s) => { mood = m; moodT = s; };
  return { root, get petting() { return pet < 2.6; }, pet() { pet = 0; sq.v -= 1.6; const p = root.position; fx.burst('heart', p.x, p.y + 0.42, p.z, '#FF6B8A', 4, 0.5, 0.075, 1.2, -0.25, 0.7, PI - 0.7, 0.15); },
    // speed and mode come from the cat's day in main.js. On top of that it looks up when you come near, stretches, and
    // trots after you for a few steps before it wanders back; live.cat.ox and oz say how far it has strolled
    pose(t, dt, speed, mode) {
      const p = root.position, bx = p.x, bz = p.z, me = live.me, floor = p.y < 0.1, base = root.rotation.y; pet += dt; bored -= dt; moodT -= dt; seen += dt; if (first) { ry = base; px = bx; pz = bz; first = false; }
      const mx = me.x - bx - ox, mz = me.z - bz - oz, d = me.on ? Math.hypot(mx, mz) : 9, away = Math.hypot(ox, oz), idle = mode !== 'walk'; if (d < 1.7) seen = 0; let want = 0, tx = 0, tz = 0;
      if (idle && me.jump < 0.05 && d < 3.2 && !mood) go('look', 1.3); if (!idle && mood) go('', 0); if (!floor) { ox = oz = 0; if (mood === 'follow' || mood === 'stay' || mood === 'home') go('', 0); }
      if (idle && !calm && pet > 2.6) {
        if (!mood && bored < 0 && d < 1.7) go('look', 0.9); else if (mood === 'look' && moodT < 0) go('stretch', 2.1); else if (mood === 'stretch' && moodT < 0) { go('watch', 14); bored = 24; }
        else if (mood === 'watch') { if (floor && mode === 'sit' && d > 1.15 && me.speed > 0.5 && seen < 2) go('follow', 2.6); else if (moodT < 0) go('', 0); }
        else if (mood === 'follow') { if (moodT < 0 || away > 1.7 || (d < 0.75 && me.speed < 0.3)) go('stay', 3.2); else if (d > 0.7) { want = 1.55; tx = mx / d; tz = mz / d; } }
        else if (mood === 'stay' && moodT < 0) go('home', 9); else if (mood === 'home') { if (away < 0.04) go('', 0); }
      }
      if ((mood === 'home' || !mood) && away > 0.001) { const v = Math.min(away, (idle ? 0.7 : 0.45) * dt); ox -= ox / away * v; oz -= oz / away * v; }
      rush += (want - rush) * dampK(7, dt); if (rush > 0.05 && mood === 'follow' && d > 0.01) { const nx = ox + mx / d * rush * dt, nz = oz + mz / d * rush * dt; if (!live.free || live.free(bx + nx, bz + nz, 0.17)) { ox = nx; oz = nz; } else go('stay', 3); }
      p.x = bx + ox; p.z = bz + oz; live.cat.x = p.x; live.cat.z = p.z; live.cat.ox = ox; live.cat.oz = oz; live.cat.on = true; const vx = (p.x - px) / Math.max(dt, 0.001), vz = (p.z - pz) / Math.max(dt, 0.001), v = Math.hypot(vx, vz), sp = v < 3 ? v : 0; px = p.x; pz = p.z;
      const goal = sp > 0.15 && floor ? Math.atan2(vx, vz) : (mood === 'stay' || mood === 'watch') && floor && d < 3 ? ry + clamp(wrap(Math.atan2(mx, mz) - ry), -1, 1) * (Math.abs(wrap(Math.atan2(mx, mz) - ry)) > 0.9 ? 1 : 0) : away > 0.05 || sp > 0.1 ? ry : base; ry = floor ? ry + wrap(goal - ry) * dampK(sp > 0.15 ? 9 : 4, dt) : base; root.rotation.y = ry;
      const m = sp > 0.12 ? 'walk' : mood === 'stretch' ? 'stretch' : mood === 'follow' ? 'walk' : (mood === 'stay' || mood === 'watch' || mood === 'look') && floor ? (mode === 'nap' && mood !== 'stay' ? 'nap' : 'sit') : mode; if (was === 'nap' && m !== 'nap') sq.v += 1; was = m;
      gait += (clamp(sp / 0.35, 0, 1) - gait) * dampK(10, dt); const w = gait, trot = clamp((sp - 0.8) / 0.7, 0, 1), duty = lerp(0.64, 0.5, trot), stride = lerp(0.1, 0.2, clamp(sp / 1.4, 0, 1)); ph = (ph + dt * sp * duty / stride) % 1; const cyc = ph * PI * 2;
      const P = pet < 2.6 ? sm(0, 0.3, pet) * (1 - sm(2.2, 2.6, pet)) : 0, q = sq.to(0, dt); sit += ((m === 'sit' ? 1 : 0) - sit) * dampK(6, dt); curl += ((m === 'nap' ? 1 : 0) - curl) * dampK(5, dt); aware += ((mood && d < 3.2 ? 1 : 0) - aware) * dampK(7, dt); tailUp += ((mood === 'follow' || mood === 'watch' ? 1 : 0) - tailUp) * dampK(4, dt);
      // a long stretch: chest to the floor, tail in the air, then up on the toes
      const T = 2.1 - moodT, on = m === 'stretch', a = on ? sm(0, 0.45, T) * (1 - sm(1.05, 1.35, T)) : 0, b = on ? sm(1.15, 1.45, T) * (1 - sm(1.75, 2.1, T)) : 0, up1 = 1 - Math.max(sit, curl), br = S(t * 1.5);
      const hY = 0.205 - curl * 0.118 - sit * 0.108 + a * 0.006 + b * 0.022 + (C(cyc * 2) * 0.004 - 0.006) * w, hZ = -0.1 - a * 0.045 + sit * -0.005 + b * 0.02, pitch = -sit * 0.62 + a * 0.5 - b * 0.1 + curl * 0.03 + S(cyc * 2 + 1) * 0.02 * w, ch = -sit * 0.1 + a * 0.12 - curl * 0.02 - S(cyc * 2 + 1.6) * 0.02 * w;
      body.position.set(S(cyc) * 0.006 * w, hY + br * 0.0015, hZ); body.rotation.set(pitch, S(cyc) * 0.07 * w, S(cyc + 0.6) * 0.04 * w); chest.rotation.set(ch, -S(cyc) * 0.12 * w + curl * 0.12, 0); body.scale.set(1 - q * 0.5 + curl * 0.17, 1 + br * 0.014 * (1 + curl) + q + curl * 0.07, 1 - q * 0.2 - curl * 0.13);
      for (let i = 0; i < 4; i++) { // paws stay where they are put: on the floor they go back exactly as fast as the cat goes forward
        const l = legs[i], u = (ph + (trot > 0.5 ? (i === 0 || i === 3 ? 0 : 0.5) : l.ph)) % 1, k = u < duty ? u / duty : (u - duty) / (1 - duty), z = u < duty ? 0.5 - k : k * k * (3 - 2 * k) - 0.5, lift = u < duty ? 0 : S(k * PI), home = l.f ? l.z + sit * -0.02 + a * 0.14 : l.z + sit * 0.062 - b * 0.01; const s = lerp(1, 0.3, curl); l.up.scale.setScalar(s); l.up.position.y = l.y + curl * 0.06;
        place(l, hY, hZ, pitch, ch, (l.f ? 0.034 : 0.052) + lift * lerp(0.022, 0.04, trot) * w - (l.f ? a * 0.006 : sit * 0.030) + b * 0.006, home + (z * stride + (l.f ? 0.012 : 0)) * w, (lift * 0.6 - (u > duty * 0.75 && u < duty ? -0.25 : 0)) * w + (l.f ? 0 : sit * -0.88)); if (curl > 0.01) { l.up.rotation.x = lerp(l.up.rotation.x, l.f ? -0.75 : 0.35, curl); l.lo.rotation.x = lerp(l.lo.rotation.x, l.f ? 0.2 : -0.6, curl); l.pw.rotation.x = lerp(l.pw.rotation.x, l.f ? 0.5 : 0.2, curl); } }
      const toMe = clamp(wrap(Math.atan2(mx, mz) - ry), -1.15, 1.15); hy += (aware * toMe - hy) * dampK(8, dt); hx += (aware * -clamp(Math.atan2(1.15 - p.y, Math.max(0.5, d)), 0, 0.95) * 0.75 - hx) * dampK(8, dt); const nod = curl * (1 - aware);
      head.rotation.set(-(pitch + ch) * lerp(0.92, 0.8, a) + nod * 0.3 - a * 0.1 - P * 0.35 + hx + S(cyc * 2 + 2) * 0.025 * w, hy + S(t * 0.4) * 0.3 * (1 - w) * (1 - curl) * (1 - aware) + S(cyc) * 0.05 * w, S(t * 0.6) * 0.05 + P * S(t * 5) * 0.16 + nod * 0.15 + (mood === 'stay' ? 0.22 * aware : 0)); head.position.y = 0.09 - nod * 0.045 + aware * curl * 0.03; head.position.z = 0.145 - nod * 0.012;
      blinkT -= dt; if (blinkT < 0) blinkT = 2.5 + Math.random() * 3; const cl = (curl > 0.5 && aware < 0.4) || P > 0.3 || blinkT < 0.13 || a > 0.4; open.visible = !cl; shut.visible = cl;
      if (curl > 0.8 && aware < 0.2 && !calm && (zz -= dt) < 0) { zz = 1.5; fx.put('z', p.x + S(ry) * 0.2, p.y + 0.3, p.z + C(ry) * 0.2, '#FFF6E4', 0.055, 1.7, 0.12, 0.28, 0, 0, 0.2); }
      // the tail: a wave that runs out to the tip, held high when pleased, round the paws when asleep
      const flick = 0.1 + 0.07 * sit + 0.1 * aware, up = Math.max(tailUp, a); for (let i = 0; i < 6; i++) { const g = tail[i]; g.rotation.y = S(t * (1.7 + aware) - i * 0.62) * flick * (0.45 + i * 0.16) * (1 - up * 0.4) + curl * TAILN[i] + sit * (i ? 0.34 : 0.2) * (1 - up) + S(cyc - i * 0.7) * 0.07 * w; g.rotation.x = (1 - curl) * (TAILX[i] * (1 - sit * 0.75) + up * TAILU[i] - (i ? 0 : pitch * (0.35 + 0.65 * (1 - up)) + sit * 0.3 * (1 - up))) + S(t * 1.1 - i * 0.6) * 0.035 - (i ? 0 : curl * 0.3); g.rotation.z = i === 1 ? curl * 0.38 : i === 3 ? curl * 0.3 : 0; }
    } };
}

/* ---- books that fly like birds under the ceiling ---- */
export function flock(scene, colours) {
  const birds = colours.map((c, i) => { const g = G(), wing = [-1, 1].map(s => { const w = G(), k = new Kit(); k.box(0.24, 0.012, 0.34, c, s * 0.12, 0, 0); k.box(0.215, 0.02, 0.315, '#FFF6E4', s * 0.112, 0.014, 0); w.add(k.mesh()); g.add(w); return w; }), pg = [0, 1, 2].map(j => { const p = new THREE.Mesh(new Kit().box(0.2, 0.003, 0.3, '#FFFDF6', 0.1, 0, 0).geo(), toon()); g.add(p); return p; }); const sp = new Kit().box(0.03, 0.014, 0.345, c, 0, -0.004, 0).mesh(); g.add(sp); g.scale.setScalar(1.15 + (i % 3) * 0.14); scene.add(g); return { g, wing, pg, o: i * 1.31, r: 2.2 + (i % 3) * 0.75, y: 4.15 + (i % 4) * 0.3 }; });
  const V = new THREE.Vector3(), W = new THREE.Vector3(), path = (b, t, v) => { const a = t * 0.17 + b.o; return v.set(C(a) * (b.r + 1.4) + S(a * 2.3) * 0.5, b.y + S(a * 3 + b.o) * 0.28, 0.6 + S(a) * (b.r + 0.5)); };
  // one book is curious: now and then it comes down over his head. Jump and touch it, and it drops a page
  let near = 0, shy = 0, sheet = 0; const me = live.me;
  return (t, dt = 0.016) => birds.forEach((b, i) => { path(b, t, V); path(b, t + 0.35, W);
    if (!i) { shy -= dt; const come = me.on && shy <= 0 && Math.hypot(V.x - me.x, V.z - me.z) < (near > 0.05 ? 6 : 3) && S(t * 0.12) > -0.3 && me.speed < 2.5; near += ((come ? 1 : 0) - near) * dampK(come ? 1.1 : 2.4, dt); if (near > 0.002) { const k = near * near * (3 - 2 * near), a = t * 1.3, x = me.x + C(a) * 0.4, z = me.z + S(a) * 0.4, x2 = me.x + C(a + 0.4) * 0.4, z2 = me.z + S(a + 0.4) * 0.4; V.x = lerp(V.x, x, k); V.z = lerp(V.z, z, k); V.y = lerp(V.y, 2.32, k); W.x = lerp(W.x, x2, k); W.z = lerp(W.z, z2, k); W.y = lerp(W.y, 2.36, k); if (k > 0.8 && me.y > 0.28) { shy = 14; fx.burst('streak', V.x, V.y, V.z, '#FFE88A', 7, 1.3, 0.14, 0.35); fx.burst('bit', V.x, V.y - 0.05, V.z, '#FFF6E4', calm ? 1 : 3, 0.45, 0.085, 2.4, 0.5); fx.put('bang', V.x, V.y + 0.3, V.z, '#FFC93C', 0.1, 0.8, 0, 0.3); } } } b.g.position.copy(V); b.g.lookAt(W); const glide = sm(-0.2, 0.5, S(t * 0.6 + b.o * 2)), f = S(t * 9 + b.o * 3) * (1 - glide * 0.85), a = 0.22 + f * 0.62; b.wing[0].rotation.z = -a; b.wing[1].rotation.z = a; b.g.rotation.z += S(t * 0.7 + i) * 0.15; b.pg.forEach((p, j) => { p.rotation.z = (j === 1 ? 1 : -1) * 0 + Math.PI / 2 + S(t * 9 + b.o * 3 - 0.7 - j * 0.5) * (0.5 + j * 0.2); p.position.y = 0.02; }); b.g.position.y += f * -0.05; });
}
