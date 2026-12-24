/* A small picture coder for drawn pages: few greys, hard edges, printers' dots. It guesses every pixel from the ones around it that are already there
   (four guesses, weighed against each other, all learning while they go) and writes only the surprise. Nothing is lost.
   Only + - * / on plain numbers, no Math.exp or Math.log: every browser must come to exactly the same guesses.
   A page: 'RSD1', width and height (2 bytes each), number of greys, the greys, then the coded pixels. */
const TB = 18, SIZE = 1 << TB, MASK = SIZE - 1, PAD = 16;
const exp = x => { let s = 1, t = 1; const q = x / 64; for (let i = 1; i < 12; i++) { t *= q / i; s += t; } for (let i = 0; i < 6; i++) s *= s; return s; };
let ST, SQ, RT; // stretch, squash, how fast a guess still learns
function ready() {
  if (!SQ) { SQ = new Float64Array(4097); for (let i = 0; i <= 4096; i++) SQ[i] = 1 / (1 + exp(-(i - 2048) / 256)); ST = new Float64Array(4096); let j = 0; for (let i = 0; i < 4096; i++) { const p = (i + 0.5) / 4096; while (j < 4095 && SQ[j + 1] < p) j++; ST[i] = (j + (p - SQ[j]) / (SQ[j + 1] - SQ[j]) - 2048) / 256; } RT = new Float64Array(256); for (let n = 0; n < 256; n++) RT[n] = Math.max(1 / (n + 1.5), 0.012); }
}
/* A run over one page, row after row, so that it can stop for breath: go(rows) works on, and is true when all is done.
   px: the pixels as numbers of greys (0 the darkest). enc: true writes them, false reads them back from src */
function run(px, W, H, n, enc, src, at0) {
  ready(); const S = W + 2 * PAD, b = new Uint8Array((H + PAD) * S).fill(n - 1), w = new Float64Array(n ** 4 * 4).fill(0.35), flat = new Uint32Array(n * 32).fill(2 ** 31), top = n - 1, n4 = n ** 4, out = [], last = n - 2, tab = new Uint32Array(SIZE * 4).fill(2 ** 31); // tab: the guess in the upper 22 bits, how often it was used in the lower 10
  let at = at0, y = 0, x1 = 0, x2 = 0xFFFFFFFF, x = 0; if (!enc) for (let i = 0; i < 4; i++) x = (x * 256 + (src[at++] || 0)) >>> 0;
  const code = (p, bit) => { // p: how likely a 1 is, 1 to 65535
    const r = x2 - x1, m = x1 + Math.floor(r / 65536) * p + Math.floor((r % 65536) * p / 65536); if (!enc) bit = x <= m ? 1 : 0; if (bit) x2 = m; else x1 = m + 1;
    while (((x1 ^ x2) & 0xFF000000) === 0) { if (enc) out.push(x2 >>> 24); else x = ((x << 8) | (src[at++] || 0)) >>> 0; x1 = (x1 << 8) >>> 0; x2 = ((x2 << 8) | 255) >>> 0; } return bit; };
  const go = rows => { const end = Math.min(H, y + rows);
  for (; y < end; y++) { let i = (y + PAD) * S + PAD, k = y * W; for (let X = 0; X < W; X++, i++, k++) {
      const A = b[i - 1], B = b[i - S], C = b[i - S - 1], D = b[i - S + 1], E = b[i - 2], F = b[i - 2 * S], G = b[i - S + 2], I = b[i - S - 2]; let s = enc ? px[k] : 0;
      const q0 = b[i - 7 * S + 7], q1 = b[i - 7 * S - 7];
      if (A === B && A === C && A === D && A === E && A === F && A === G && A === I) { // an even spot: one quick question
        const c = A * 32 + (b[i - 3] === A ? 1 : 0) + (b[i - 3 * S] === A ? 2 : 0) + (b[i - S + 3] === A ? 4 : 0) + (q0 === A ? 8 : 0) + (q1 === A ? 16 : 0), v = flat[c], p = v >>> 16, bit = code(p < 1 ? 1 : p > 65535 ? 65535 : p, s === A ? 1 : 0), u = v & 1023; flat[c] = ((Math.min(4194300, Math.max(3, Math.floor((v >>> 10) + ((bit ? 4194303 : 0) - (v >>> 10)) * (u < 255 ? RT[u] : 0.004)))) << 10) | (u < 255 ? u + 1 : u)) >>> 0;
        if (bit) { b[i] = A; if (!enc) px[k] = A; continue; } }
      const n1 = A + n * (B + n * (C + n * D)), n2 = n1 + n4 * (E + n * (F + n * (G + n * I))), n3 = b[i - 2 * S - 1] + n * (b[i - 2 * S + 1] + n * (b[i - 3] + n * (b[i - 3 * S] + n * (b[i - S + 3] + n * b[i - S - 3])))), q = q0 + n * (q1 + n * (b[i - 7 * S + 8] + n * (b[i - 7 * S - 6] + n * b[i - 14 * S])));
      const h0 = Math.imul(n1 + 1, 0x9E3779B1), h1 = Math.imul(n2 + 7, 0x85EBCA6B), h2 = Math.imul(h1 ^ (n3 + 1), 0xC2B2AE35), h3 = Math.imul(h0 ^ (q + 3), 0x27D4EB2F), ws = n1 * 4;
      for (let node = 0; ; node++) { const g = node === 0 ? top : node === 1 ? 0 : node, z = Math.imul(node + 1, 0x2545F491); // is it the paper? is it ink? the first grey? ...
        let a = h0 + z | 0, c = h1 + z | 0, d = h2 + z | 0, e = h3 + z | 0; a = Math.imul(a ^ a >>> 15, 0x2C1B3C6D); c = Math.imul(c ^ c >>> 15, 0x2C1B3C6D); d = Math.imul(d ^ d >>> 15, 0x2C1B3C6D); e = Math.imul(e ^ e >>> 15, 0x2C1B3C6D); a = (a ^ a >>> 12) & MASK; c = ((c ^ c >>> 12) & MASK) + SIZE; d = ((d ^ d >>> 12) & MASK) + 2 * SIZE; e = ((e ^ e >>> 12) & MASK) + 3 * SIZE;
        const va = tab[a], vc = tab[c], vd = tab[d], ve = tab[e], ca = va & 1023, cc = vc & 1023, cd = vd & 1023, ce = ve & 1023, sa = ca ? ST[va >>> 20] : 0, sc = cc ? ST[vc >>> 20] : 0, sd = cd ? ST[vd >>> 20] : 0, se = ce ? ST[ve >>> 20] : 0;
        let t = (w[ws] * sa + w[ws + 1] * sc + w[ws + 2] * sd + w[ws + 3] * se) * 256 + 2048; t = t < 1 ? 1 : t > 4095 ? 4095 : Math.floor(t); const p = SQ[t], bit = code(Math.max(12, Math.min(65524, Math.floor(p * 65536))), s === g ? 1 : 0), er = (bit - p) * 0.015, to = bit ? 4194303 : 0;
        w[ws] += er * sa; w[ws + 1] += er * sc; w[ws + 2] += er * sd; w[ws + 3] += er * se;
        tab[a] = ((Math.floor((va >>> 10) + (to - (va >>> 10)) * RT[ca]) << 10) | (ca < 250 ? ca + 1 : ca)) >>> 0; tab[c] = ((Math.floor((vc >>> 10) + (to - (vc >>> 10)) * RT[cc]) << 10) | (cc < 250 ? cc + 1 : cc)) >>> 0; tab[d] = ((Math.floor((vd >>> 10) + (to - (vd >>> 10)) * RT[cd]) << 10) | (cd < 250 ? cd + 1 : cd)) >>> 0; tab[e] = ((Math.floor((ve >>> 10) + (to - (ve >>> 10)) * RT[ce]) << 10) | (ce < 250 ? ce + 1 : ce)) >>> 0;
        if (bit) { s = g; break; } if (node === last) { s = n > 2 ? 1 : 0; break; } }
      b[i] = s; if (!enc) px[k] = s; } }
    return y >= H; };
  return { out, go, close() { for (let i = 0; i < 4; i++) { out.push(x1 >>> 24); x1 = (x1 << 8) >>> 0; } return out; } };
}
export function encode(px, W, H, greys) { const r = run(px, W, H, greys.length, true); r.go(H); return Uint8Array.from([82, 83, 68, 49, W & 255, W >> 8, H & 255, H >> 8, greys.length, ...greys].concat(r.close())); }
export function decoder(f) { const W = f[4] + f[5] * 256, H = f[6] + f[7] * 256, n = f[8], px = new Uint8Array(W * H), r = run(px, W, H, n, false, f, 9 + n); return { px, W, H, greys: f.slice(9, 9 + n), go: r.go }; }

/* the pixels as a PNG file with a palette, for an ordinary <img> */
let CRC; const crc = b => { if (!CRC) CRC = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i >>> 0; }); let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
const part = (name, d) => { const b = new Uint8Array(d.length + 12), v = new DataView(b.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) b[4 + i] = name.charCodeAt(i); b.set(d, 8); v.setUint32(d.length + 8, crc(b.subarray(4, d.length + 8))); return b; };
async function squeeze(raw) {
  if (typeof CompressionStream !== 'undefined') try { return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch { /* the plain way, then */ }
  const n = Math.ceil(raw.length / 65535), o = new Uint8Array(raw.length + n * 5 + 6); o[0] = 120; o[1] = 1; let at = 2, a = 1, b = 0; for (let i = 0; i < n; i++) { const p = raw.subarray(i * 65535, (i + 1) * 65535), l = p.length; o[at] = i === n - 1 ? 1 : 0; o[at + 1] = l & 255; o[at + 2] = l >> 8; o[at + 3] = ~l & 255; o[at + 4] = ~l >> 8 & 255; o.set(p, at + 5); at += 5 + l; }
  for (let i = 0; i < raw.length;) { const e = Math.min(raw.length, i + 3000); for (; i < e; i++) { a += raw[i]; b += a; } a %= 65521; b %= 65521; } new DataView(o.buffer).setUint32(at, (b * 65536 + a) >>> 0); return o;
}
export async function png({ px, W, H, greys }) {
  const l = (W + 1) >> 1, raw = new Uint8Array(H * (l + 1)); for (let y = 0, i = 0; y < H; y++) { let o = y * (l + 1) + 1; for (let x = 0; x < W; x += 2, i += 2) raw[o++] = px[i] << 4 | (x + 1 < W ? px[i + 1] : 0); if (W & 1) i--; }
  const h = new Uint8Array(13), v = new DataView(h.buffer); v.setUint32(0, W); v.setUint32(4, H); h[8] = 4; h[9] = 3; const pal = new Uint8Array(greys.length * 3); greys.forEach((g, i) => pal.fill(g, i * 3, i * 3 + 3));
  return new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), part('IHDR', h), part('PLTE', pal), part('IDAT', await squeeze(raw)), part('IEND', new Uint8Array(0))], { type: 'image/png' });
}
// as a worker: a coded page comes in, a PNG goes back
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) globalThis.onmessage = async e => { const { id, page } = e.data; try { const d = decoder(page); d.go(d.H); postMessage({ id, blob: await png(d) }); } catch (x) { postMessage({ id, error: String(x) }); } };
