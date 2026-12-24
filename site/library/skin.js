/* Smooth models made ahead of time (see dev/model): small packed meshes that bend with the figure. */
import * as THREE from './three.js';
import { toon } from './look.js';
const raw = s => { if (globalThis.Buffer) { const b = Buffer.from(s, 'base64'); return new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).buffer; } const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
// the tight form (see tight() in dev/model/join.py): j = triangle numbers as small steps, v = three bones and two weights a point, one = all of it on one bone
const steps = (s, n) => { const a = new Uint8Array(raw(s)), o = new Uint16Array(n * 3); let k = 0, base = 0; const next = () => { let v = 0, h = 0, c; do { c = a[k++]; v |= (c & 127) << h; h += 7; } while (c > 127); return v; }; for (let i = 0; i < o.length; i += 3) { base += next(); o[i] = base; o[i + 1] = base + next(); o[i + 2] = base + next(); } return o; };
const bones = p => { const n = p.n, b = new Uint8Array(n * 4), w = new Uint8Array(n * 4); if (p.one != null) { for (let i = 0; i < n; i++) { b[i * 4] = p.one; w[i * 4] = 255; } return { b, w }; } const v = new Uint8Array(raw(p.v)); for (let i = 0; i < n; i++) { const q = i * 5, t = i * 4; b[t] = v[q]; b[t + 1] = v[q + 1]; b[t + 2] = v[q + 2]; w[t] = v[q + 3]; w[t + 1] = v[q + 4]; w[t + 2] = 255 - v[q + 3] - v[q + 4]; } return { b, w }; };
const opened = new Map(), open = p => { let d = p.$ || opened.get(p.p); if (!d) { d = { p: new Uint16Array(raw(p.p)), m: new Int8Array(raw(p.m)), i: p.j ? steps(p.j, p.t) : new Uint16Array(raw(p.i)), b: p.b && new Uint8Array(raw(p.b)), w: p.w && new Uint8Array(raw(p.w)) }; if (p.v || p.one != null) Object.assign(d, bones(p)); opened.set(p.p, d); } return p.$ = d; };
// a part's own joints can be sent to any joints of the figure with map: [joint for 0, joint for 1, ...]
// put parts together as one mesh. pick(key) gives the colour and part id; flip mirrors left and right
export function solid(parts, pick, { flip = 0, uv } = {}) {
  let n = 0, ni = 0; for (const p of parts) { if (p.geo) { n += p.geo.attributes.position.count; ni += p.geo.index.count; } else { n += p.n; ni += open(p).i.length; } }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aid = new Float32Array(n), t = new Float32Array(n * 2), sk = new Uint16Array(n * 4), sw = new Float32Array(n * 4), idx = new (n > 65535 ? Uint32Array : Uint16Array)(ni), c = new THREE.Color(); let v = 0, k = 0, skin = false;
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Matrix3();
  for (const p of parts) { const M = p.mat; if (M) R.getNormalMatrix(M); const own = p.bone != null; if (own) skin = true;
    if (p.geo) { const a = p.geo.attributes, m = a.position.count; for (let i = 0; i < m; i++) { const q = v + i; P.fromBufferAttribute(a.position, i); Q.fromBufferAttribute(a.normal, i); if (M) { P.applyMatrix4(M); Q.applyMatrix3(R).normalize(); } P.toArray(pos, q * 3); Q.toArray(nor, q * 3); for (let e = 0; e < 3; e++) col[q * 3 + e] = a.color.array[i * 3 + e]; aid[q] = a.aid.array[i]; sk[q * 4] = p.bone || 0; sw[q * 4] = 1; } for (const i of p.geo.index.array) idx[k++] = i + v; v += m; continue; }
    const d = open(p), [hex, id] = pick(p.k), f = p.flip ?? flip, base = p.bone || 0; c.set(hex);
    for (let i = 0; i < p.n; i++) { const q = v + i; for (let a = 0; a < 3; a++) { const s = f && a === 0 ? -1 : 1; pos[q * 3 + a] = s * (p.o[a] + d.p[i * 3 + a] * p.s); nor[q * 3 + a] = s * d.m[i * 3 + a] / 127; } col[q * 3] = c.r; col[q * 3 + 1] = c.g; col[q * 3 + 2] = c.b; aid[q] = id; if (d.b) { skin = true; for (let a = 0; a < 4; a++) { sk[q * 4 + a] = p.map ? p.map[d.b[i * 4 + a]] : d.b[i * 4 + a] + base; sw[q * 4 + a] = d.w[i * 4 + a] / 255; } } if (own && !d.b) { sk[q * 4] = p.bone; sw[q * 4] = 1; } if (M) { P.fromArray(pos, q * 3).applyMatrix4(M).toArray(pos, q * 3); Q.fromArray(nor, q * 3).applyMatrix3(R).normalize().toArray(nor, q * 3); } if (uv) uv(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], t, q * 2); }
    for (let i = 0; i < d.i.length; i += 3) { idx[k++] = d.i[i] + v; idx[k++] = d.i[i + (f ? 2 : 1)] + v; idx[k++] = d.i[i + (f ? 1 : 2)] + v; } v += p.n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aid', new THREE.BufferAttribute(aid, 1)); if (skin) { g.setAttribute('skinIndex', new THREE.BufferAttribute(sk, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); } g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
// hang a mesh on joints that already exist. Call it while the joints stand in the pose the mesh was made in.
export function bend(geo, bones, host, mat) {
  host.updateWorldMatrix(true, true); const inv = host.matrixWorld.clone().invert(), m = new THREE.SkinnedMesh(geo, mat || (bend.m ||= toon())); m.frustumCulled = false; m.bindMode = 'detached';
  const s = new THREE.Skeleton(bones, bones.map(b => new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld).invert())); host.add(m); m.bind(s, new THREE.Matrix4()); m.bindMode = 'attached'; return m;
}

// add a piece to the paint that knows where on the resting mesh it is (vR), so what it draws stays on the figure. It runs right after light and shade
export function patch(m, decl, code) {
  m.vertexShader = m.vertexShader.replace('void main(){', 'varying vec3 vR; void main(){ vR=position;');
  const at = 'void shine(inout vec3 col,vec3 N){', f = m.fragmentShader.replace('layout(location=0) out vec4 o0;', `varying vec3 vR; ${decl}\nlayout(location=0) out vec4 o0;`); m.fragmentShader = f.includes(at) ? f.replace(at, at + '\n' + code) : f.replace('// lamps:', code + '\n    // lamps:'); return m;
}
// bare skin is round and thin, so the line drawer would fill it with ink: give it a flatter surface there. Its outlines come from depth and stay
export const softSkin = m => { const a = 'o1=vec4(N.xy*.5+.5'; if (m.fragmentShader.includes(a)) m.fragmentShader = m.fragmentShader.replace(a, 'if(abs(id-.23)<.04) N.xy*=.36; ' + a); return m; };
// the usual paint plus a few short ink strokes: seams, stitches, scuffs. Each is [from, to, width], in the space of the resting mesh
export function inked(list, o) {
  const m = toon(o), f = v => v.toFixed(4), v3 = a => `vec3(${a.map(f).join()})`; if (!list.length) return m; const box = [0, 1, 2].map(i => [Math.min(...list.flatMap(l => [l[0][i], l[1][i]])) - 0.01, Math.max(...list.flatMap(l => [l[0][i], l[1][i]])) + 0.01]);
  return patch(m, 'float mk(vec3 a,vec3 b,float w){ vec3 d=b-a,q=vR-a; float t=clamp(dot(q,d)/dot(d,d),0.,1.); q-=d*t; t=2.*t-1.; return step(dot(q,q),w*w*(1.-t*t*.85)); }',
    `if(all(greaterThan(vR,${v3(box.map(b => b[0]))}))&&all(lessThan(vR,${v3(box.map(b => b[1]))}))){ float k=0.; ${list.map(l => `k+=mk(${v3(l[0])},${v3(l[1])},${f(l[2])});`).join(' ')} col=mix(col,col*vec3(.36,.27,.40),min(k,1.)); }`);
}
