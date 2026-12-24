/* "How it really works" pages: the exact version of what a chapter just told as a story. You list
   blocks, this lays them out on the same 1000 x 1500 page as the manga, as real text. */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let mx; const W = (t, s, mono) => { if (mono) return t.length * s * 0.602; mx ||= document.createElement('canvas').getContext('2d'); mx.font = `700 ${s}px "Comic Neue", "Comic Sans MS", sans-serif`; return mx.measureText(t).width; };
const X0 = 72, X1 = 928;
// *lean*, `code` and plain words, wrapped to a width
export function flow(text, w, s) {
  const bits = []; String(text).split(/(\*[^*]+\*|`[^`]+`)/).forEach(p => { if (!p) return; const k = p[0] === '*' && p.length > 2 ? 'em' : p[0] === '`' ? 'co' : ''; (k ? p.slice(1, -1) : p).split(/(\s+)/).forEach(t => t && bits.push([t, k])); });
  const lines = [[]]; let x = 0; for (const [t, k] of bits) { const sp = /^\s+$/.test(t), l = k === 'co' ? W(t, s * 0.86, 1) : W(t, s); if (!sp && x + l > w && lines.at(-1).length) { lines.push([]); x = 0; } if (sp && !lines.at(-1).length) continue; const L = lines.at(-1), e = L.at(-1); if (e && e[1] === k) e[0] += t; else L.push([t, k]); x += l; } return lines;
}
export const line = (L, x, y, s, c = '', a = 'start') => `<text class="${c}" x="${x}" y="${Math.round(y * 10) / 10}" font-size="${s}" text-anchor="${a}" xml:space="preserve">${L.map(([t, k]) => k ? `<tspan class="${k}"${k === 'co' ? ` font-size="${s * 0.86}"` : ''}>${esc(t)}</tspan>` : esc(t)).join('')}</text>`;
const para = (t, x, y, w, s, c, lh = 1.27) => { const L = flow(t, w, s); return [L.map((l, i) => line(l, x, y + s * 0.8 + i * s * lh, s, c)).join(''), L.length * s * lh]; };
const B = {
  h: (b, y) => { const [g, h] = para(b.h, X0, y + 6, X1 - X0, 50, 'wh', 1.08); return [g, h + 14]; },
  p: (b, y) => { const [g, h] = para(b.p, X0, y, X1 - X0, b.s || 33); return [g, h + 14]; },
  term: (b, y) => { const [g, h] = para(b.is, X0 + 26, y + 46, X1 - X0 - 26, 32); return [`<rect class="mark" x="${X0}" y="${y + 2}" width="8" height="${h + 44}"/>` + line([[b.term, '']], X0 + 26, y + 34, 38, 'wt') + g, h + 66]; },
  code: (b, y) => { const s = b.s || 27, lh = s * 1.42, L = b.code, h = L.length * lh + 30; return [`<rect class="scr" x="${X0}" y="${y}" width="${X1 - X0}" height="${h}" rx="10"/>` + L.map((l, i) => { const [t, c] = Array.isArray(l) ? l : [l, '']; return `<text class="mo ${c}" x="${X0 + 24}" y="${y + 15 + s + i * lh}" font-size="${s}" xml:space="preserve">${esc(t)}</text>`; }).join(''), h + 18, Math.max(...L.map(l => W(Array.isArray(l) ? l[0] : l, s, 1))) + 48 - (X1 - X0)]; },
  list: (b, y) => { let g = '', h = 0; for (const t of b.list) { const [q, k] = para(t, X0 + 40, y + h, X1 - X0 - 40, b.s || 32); g += `<circle class="dot" cx="${X0 + 14}" cy="${y + h + 17}" r="7"/>` + q; h += k + 8; } return [g, h + 8]; },
  steps: (b, y) => { let g = '', h = 0; b.steps.forEach((t, i) => { const [q, k] = para(t, X0 + 66, y + h + 5, X1 - X0 - 66, b.s || 32); g += `<circle class="num" cx="${X0 + 24}" cy="${y + h + 24}" r="23"/><text class="nt" x="${X0 + 24}" y="${y + h + 35}" font-size="31" text-anchor="middle">${i + 1}</text>` + q; h += Math.max(k + 5, 50) + 12; }); return [g, h + 6]; },
  // rows of cells; the first row is the head. w: share of the width for each column
  table: (b, y) => { const s = b.s || 28, n = b.table[0].length, ws = b.w || Array(n).fill(1), sum = ws.reduce((a, c) => a + c, 0), xs = [X0]; ws.forEach(v => xs.push(xs.at(-1) + v / sum * (X1 - X0))); let g = '', h = 0; b.table.forEach((r, i) => { const C = r.map((c, j) => para(c, xs[j] + 12, y + h + 12, xs[j + 1] - xs[j] - 22, s, i ? '' : 'th', 1.2)), k = Math.max(...C.map(c => c[1])) + 20; g += (i ? i % 2 ? '' : `<rect class="zeb" x="${X0}" y="${y + h}" width="${X1 - X0}" height="${k}"/>` : `<rect class="thb" x="${X0}" y="${y + h}" width="${X1 - X0}" height="${k}"/>`) + C.map(c => c[0]).join(''); h += k; }); return [g + `<rect class="fr" x="${X0}" y="${y}" width="${X1 - X0}" height="${h}"/>`, h + 18]; },
  // a sum worked line by line: [what, how, comes to]
  calc: (b, y) => { const s = b.s || 31; let g = '', h = 0; for (const r of b.calc) { const [q, k] = para(r[0], X0 + 24, y + h + 14, 400, s), [q2, k2] = para(r[1], X0 + 440, y + h + 14, X1 - X0 - 460, s); g += q + q2; const m = Math.max(k, k2) + 12; h += m; g += `<path class="rule" d="M${X0 + 20} ${y + h + 8}H${X1 - 20}"/>`; } return [`<rect class="pap" x="${X0}" y="${y}" width="${X1 - X0}" height="${h + 14}" rx="8"/>` + g, h + 32]; },
  // your own drawing: svg in page units, moved so that y = 0 is the top of the block. h: its height
  fig: (b, y) => { const [q, k] = b.cap ? para(b.cap, X0, y + b.h + 8, X1 - X0, 27, 'cap2') : ['', 0]; return [`<g transform="translate(0 ${y})">${b.fig}</g>` + q, b.h + k + 20]; },
  wrong: (b, y) => { const [g, h] = para(b.wrong, X0 + 62, y + 8, X1 - X0 - 80, 32), [g2, h2] = para(b.right, X0 + 62, y + h + 24, X1 - X0 - 80, 32); return [`<path class="xx" d="M${X0 + 10} ${y + 12}l28 28m0 -28l-28 28"/>` + g + `<path class="ok" d="M${X0 + 8} ${y + h + 44}l12 14l22 -28"/>` + g2, h + h2 + 44]; },
  qa: (b, y) => { const [g, h] = para(b.qa, X0 + 62, y + 4, X1 - X0 - 70, 34, 'qq'), [g2, h2] = para(b.a, X0 + 62, y + h + 12, X1 - X0 - 70, 32); return [`<text class="wq" x="${X0}" y="${y + 40}" font-size="58">Q</text>` + g + `<text class="wa" x="${X0}" y="${y + h + 48}" font-size="58">A</text>` + g2, Math.max(h2, 50) + h + 34]; },
  open: (b, y) => { const [g, h] = para(b.open, X0 + 26, y + 62, X1 - X0 - 52, 31); return [`<rect class="opn" x="${X0}" y="${y}" width="${X1 - X0}" height="${h + 86}" rx="10"/>` + line([['Still debated', '']], X0 + 26, y + 46, 38, 'wt') + g, h + 106]; },
  src: (b, y) => { let g = '', h = 0; b.src.forEach((r, i) => { const [q, k] = para(`[${r.n ?? i + 1}] ${r.by ? r.by + '. ' : ''}*${r.t}*${r.d ? ', ' + r.d : ''}. ${r.u}`, X0, y + h, X1 - X0, 25, 'ss', 1.22); g += q; h += k + 9; }); return [g, h + 6]; },
  gap: (b, y) => ['', b.gap]
};
/* work({ n: chapter number, t: page title }, [blocks]) gives one page. A block may carry group: true to
   start a new close-up section for phones; otherwise each heading starts one. */
export function work(o, blocks) {
  return { work: true, alt: `How it really works: ${o.t}`, bg: '#FFFCF3', panels: [], make() {
    let y = 168, g = '', over = 0; const cuts = []; g += `<rect class="top" x="0" y="0" width="1000" height="118"/><text class="k1" x="${X0}" y="50" font-size="30">${esc(o.k || 'How it really works')}</text><text class="k2" x="${X0}" y="98" font-size="50">${esc(o.t)}</text>`;
    const P = []; let at = 118; blocks.forEach((b, i) => { const k = b.fig != null ? 'fig' : Object.keys(B).find(k => b[k] != null); if (!k) throw Error('unknown block ' + JSON.stringify(b).slice(0, 80)); if (i && (k === 'h' || b.group)) { P.push([at, y - 8]); at = y - 8; } const [q, h, wide] = B[k](b, y); if (wide > 0) over = Math.max(over, 1e4 + wide); g += `<g class="bk ${k}">${q}</g>`; y += h + (b.after || 0); });
    P.push([at, Math.max(y, at + 200)]); if (y > 1470) over += y - 1470; this.panels = P.map(([a, b]) => ({ q: [[30, a], [970, a], [970, b], [30, b]], bare: true, note: true })); this.over = `<g class="work">${g}</g>`; this.spill = over; this.used = Math.round(y); this.said = blocks.map(b => [b.fig ? b.cap : b.h, b.p, b.term, b.is, ...(b.list || []), ...(b.steps || []), b.wrong, b.right, b.qa, b.a, b.open].filter(Boolean).join('. ')).join(' ').replace(/[*`]/g, ''); delete this.make; return this; } };
}
/* A book is chapters under one story. art(c, n) names the picture of page n of a chapter. */
export function book(id, chapters) {
  const pages = [], list = []; chapters.forEach((c, k) => { list.push({ t: c.t, n: k + 1, at: pages.length, work: null }); (c.story?.pages || []).forEach((p, n) => pages.push(Object.assign(p, { ch: k + 1, src: `m/${c.story.id}-${String(n + 1).padStart(2, '0')}.${p.title || p.webp ? 'webp' : 'png'}` }))); if (c.work?.length) { list[k].work = pages.length; c.work.forEach(p => pages.push(Object.assign(p, { ch: k + 1 }))); } }); return { id, pages, chapters: list };
}
