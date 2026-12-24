/* A manga page: the art comes from a picture, everything you read is drawn here as real text, so it
   stays sharp, can be read aloud, and can move. Page unit: 1000 wide, 1500 high. */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let mx; const measure = (t, s) => { mx ||= document.createElement('canvas').getContext('2d'); mx.font = `700 ${s}px "Comic Neue", "Comic Sans MS", sans-serif`; return mx.measureText(t.replace(/\*/g, '')).width; };
const poly = q => q.map(p => p.join(',')).join(' '), f1 = v => Math.round(v * 10) / 10;
let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const plain = s => s.replace(/\*/g, '').replace(/\|/g, ' ');

function shape(kind, cx, cy, w, h) { // the outline of a bubble, as a path
  let d = ''; const P = (x, y, i) => { d += (i ? 'L' : 'M') + f1(x) + ' ' + f1(y); };
  if (kind === 'bolt') { const c = 20, x = w, y = h; return `M${cx - x + c} ${cy - y}H${cx + x - c}l${c} ${c}V${cy + y - c}l${-c} ${c}H${cx - x + c}l${-c} ${-c}V${cy - y + c}Z`; }
  if (kind === 'shout') { const n = Math.max(22, Math.round((w + h) / 15)); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, k = i % 2 ? 1.0 : 1.2 + rnd() * 0.16, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.7; P(cx + Math.sign(c) * Math.abs(c) ** e * w * k, cy + Math.sign(s) * Math.abs(s) ** e * (h * k + (i % 2 ? 0 : 8)), i); } return d + 'Z'; }
  if (kind === 'ink') { const n = 90; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.7, k = 1.05 + Math.sin(a * 11) * 0.022 + Math.sin(a * 17 + 1) * 0.018; P(cx + Math.sign(c) * Math.abs(c) ** e * w * k, cy + Math.sign(s) * Math.abs(s) ** e * h * (k + 0.02), i); } return d + 'Z'; }
  const n = 48, e = 2 / 2.5; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P(cx + Math.sign(c) * Math.abs(c) ** e * w, cy + Math.sign(s) * Math.abs(s) ** e * h, i); } return d + 'Z';
}
function words(lines, cx, y0, s, lh, anchor = 'middle', cls = '') {
  return `<text class="bt ${cls}" text-anchor="${anchor}" font-size="${s}">${lines.map((l, i) => { let em = false; return `<tspan x="${f1(cx)}" y="${f1(y0 + i * lh)}">${l.split('*').map((p, k) => k % 2 ? `<tspan class="em">${esc(p)}</tspan>` : esc(p)).join('')}</tspan>`; }).join('')}</text>`;
}
export function bubble(b, i) {
  const s = b.s || 37, lh = s * 1.12, up = !b.low && b.k !== 'cap', lines = (up ? b.t.toUpperCase() : b.t).split('|'), k = b.k || 'say', [cx, cy] = b.at, tw = Math.max(...lines.map(l => measure(l, s))), th = lines.length * lh; sd = Math.round(cx * 7 + cy * 13) + 5; for (let q = 0; q < 5; q++) rnd();
  const y0 = cy - th / 2 + lh * 0.79; let g = '';
  if (k === 'cap' || k === 'capdark') { const w = tw / 2 + 24, h = th / 2 + 15; g = `<rect class="cap" x="${f1(cx - w)}" y="${f1(cy - h)}" width="${f1(w * 2)}" height="${f1(h * 2)}"/>` + words(lines, cx - tw / 2, y0, s, lh, 'start', 'capt'); return `<g class="bb ${k}" style="--n:${i};transform-origin:${cx}px ${cy}px">${g}</g>`; }
  const thin = lines.length === 1 ? 1.12 : 1, w = (tw / 2 + 24) * thin * (lines.length > 2 ? 1.12 : 1.06), h = th / 2 + (k === 'bolt' ? 22 : lines.length > 2 ? 34 : 26), W = k === 'bolt' ? tw / 2 + 30 : w, d = shape(k, cx, cy, W, h); let tail = '';
  if (b.to) { const [tx, ty] = b.to, a = Math.atan2(ty - cy, tx - cx), c = Math.cos(a), q = Math.sin(a), e = 1 / Math.hypot(c / W, q / h) * 0.86, bx = cx + c * e, by = cy + q * e, tw2 = Math.min(26, h * 0.42), bend = b.bend ?? 14; if (k === 'think') { for (let j = 1; j < 4; j++) { const u = j / 3.4; tail += `<circle cx="${f1(bx + (tx - bx) * u + c * 14)}" cy="${f1(by + (ty - by) * u + q * 14)}" r="${15 - j * 3.6}"/>`; } } else tail = `<path d="M${f1(bx - q * tw2)} ${f1(by + c * tw2)}Q${f1((bx + tx) / 2 - q * bend)} ${f1((by + ty) / 2 + c * bend)} ${f1(tx)} ${f1(ty)}Q${f1((bx + tx) / 2 + q * (tw2 * 0.55 - bend * 0.4))} ${f1((by + ty) / 2 - c * (tw2 * 0.55 - bend * 0.4))} ${f1(bx + q * tw2)} ${f1(by - c * tw2)}Z"/>`; }
  const body = `<path d="${d}"/>`; g = `<g class="line">${tail}${body}</g><g class="fill">${k === 'think' ? '' : tail}${body}</g>` + words(lines, cx, y0, s, lh);
  return `<g class="bb ${k}" style="--n:${i};transform-origin:${f1(b.to ? b.to[0] : cx)}px ${f1(b.to ? b.to[1] : cy)}px">${g}</g>`;
}
export function sound(b, i) { // a hand-lettered noise: every letter sits a little differently
  const s = b.s || 150, [x, y] = b.at; sd = Math.round(x * 3 + y) + 11; for (let q = 0; q < 5; q++) rnd(); mx ||= document.createElement('canvas').getContext('2d'); mx.font = `400 ${s}px Bangers, Impact, sans-serif`; const L = [...b.t], ws = L.map(c => mx.measureText(c).width * 1.03 + s * 0.05), tw = ws.reduce((a, c) => a + c, 0); let px = -tw / 2, g = '';
  L.forEach((c, j) => { const u = (j + 0.5) / L.length, k = b.grow ? 0.7 + u * 0.6 : 1 + (rnd() - 0.5) * 0.22, r = (rnd() - 0.5) * 16; g += `<text x="0" y="0" text-anchor="middle" font-size="${f1(s * k)}" transform="translate(${f1(px + ws[j] / 2)} ${f1((rnd() - 0.5) * s * 0.14 + (b.arc || 0) * (u - 0.5) ** 2 * s)}) rotate(${f1(r)})">${esc(c)}</text>`; px += ws[j]; });
  return `<g class="fx ${b.k || 'light'}" style="--n:${i};--w:${f1(s * 0.085)}px" transform="translate(${x} ${y}) rotate(${b.r || 0})"><g class="fxi">${g}</g></g>`;
}
let uid = 0;
/* On a phone the smallest words are set a little larger, as far as there is room: no bubble may run into another one, into a
   drawn noise or off the page, and it grows away from the edge of the panel it leans on. The drawings stay as they are. */
const size = (b, s) => { const up = !b.low && b.k !== 'cap', L = (up ? b.t.toUpperCase() : b.t).split('|'), tw = Math.max(...L.map(l => measure(l, s))), th = L.length * s * 1.12; if (b.k === 'cap' || b.k === 'capdark') return [tw / 2 + 28, th / 2 + 19]; const j = b.k === 'shout' ? 1.2 : 1.04; return [(tw / 2 + 28) * (L.length === 1 ? 1.12 : 1) * (L.length > 2 ? 1.12 : 1.06) * j, (th / 2 + (L.length > 2 ? 38 : 30)) * j]; };
const over = (a, b, m) => Math.max(0, Math.min(a[2], b[2]) + m - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) + m - Math.max(a[1], b[1]));
export function roomy(P, min) {
  const all = P.flatMap(n => (n.say || []).filter(b => b.t).map(b => { const [w, h] = size(b, b.s || 37), [x, y] = b.at; return { b, n, x, y, s: b.s || 37, box: [x - w, y - h, x + w, y + h] }; })), fx = P.flatMap(n => (n.fx || []).map(b => { const s = b.s || 150, w = b.t.length * s * 0.25, h = s * 0.42, [x, y] = b.at; return [x - w, y - h, x + w, y + h]; })), out = new Map();
  for (const a of all) { if (a.s >= min || a.b.fix) continue; const xs = a.n.q.map(p => p[0]), ys = a.n.q.map(p => p[1]), E = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], old = a.box, rest = all.filter(o => o !== a).map(o => o.box), had = rest.map(o => over(old, o, 5)), hadF = fx.map(o => over(old, o, 0));
    for (let s = Math.min(min, Math.round(a.s * 1.16)); s > a.s; s--) { const [w, h] = size(a.b, s), hug = (lo, hi, e0, e1, c, r) => lo - e0 < 46 && lo - e0 <= e1 - hi ? lo + r : e1 - hi < 46 ? hi - r : c, x = Math.max(w + 6, Math.min(994 - w, hug(old[0], old[2], E[0], E[2], a.x, w))), y = Math.max(h + 6, Math.min(1494 - h, hug(old[1], old[3], E[1], E[3], a.y, h))), box = [x - w, y - h, x + w, y + h];
      if (w > 494 || (box[2] > E[2] + Math.max(8, old[2] - E[2]) + 2) || (box[0] < E[0] - Math.max(8, E[0] - old[0]) - 2) || rest.some((o, i) => over(box, o, 5) > had[i] + 1) || fx.some((o, i) => over(box, o, 0) > hadF[i] * 1.15 + 1)) continue; a.box = box; out.set(a.b, { ...a.b, s, at: [x, y] }); break; } }
  return out;
}
export function pageSVG(p, src, label = '', min = 0) {
  p.make?.(); const id = 'p' + (++uid), P = p.panels || [], big = min && !p.work ? roomy(P, min) : null, said = []; let g = '', defs = '';
  P.forEach((n, i) => {
    const xs = n.q.map(a => a[0]), ys = n.q.map(a => a[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; defs += `<clipPath id="${id}c${i}"><polygon points="${poly(n.q)}"/></clipPath>`; const t = (n.say || []).filter(b => b.t);
    said.push(...t.map(b => (b.who ? b.who + ': ' : '') + plain(b.t)));
    if (p.work) return; g += `<g class="pn ${n.in || ''}" style="--i:${i};transform-origin:${cx}px ${cy}px"><g clip-path="url(#${id}c${i})"><image class="${n.move || ''}" href="${esc(src)}" x="0" y="0" width="1000" height="1500" preserveAspectRatio="none" style="transform-origin:${cx}px ${cy}px"/></g>${n.bare ? '' : `<polygon class="edge" points="${poly(n.q)}"/>`}</g>`;
  });
  let k = 0; P.forEach((n, i) => { g += `<g class="words" style="--i:${i}">${(n.fx || []).map(b => sound(b, k++)).join('')}${(n.say || []).map(b => bubble(big?.get(b) || b, k++)).join('')}</g>`; });
  return `<svg class="mp" viewBox="0 0 1000 1500" role="img" aria-label="${esc((label ? label + '. ' : '') + (p.alt ? p.alt + ' ' : '') + (p.said || '') + said.join(' '))}"><defs>${defs}</defs><rect width="1000" height="1500" fill="${p.bg || '#fff'}"/>${g}${p.over || ''}</svg>`;
}
