// Rebuilds the tools page (site/tools/index.html) from src/ and the home page (site/index.html) from home/page.html. Run from the repository root:  node make-site.js
// - Points each book at its logo file in site/logos/ (shrink-logos.py turns most PNGs into WebP).
// - Writes site/logos.js, which fetches the logos ahead of the drawing, several at a time.
// - Gives each logo's address a mark of its contents, so browsers can keep logos for a year, and asks
//   for the first shelf's logos in <head>.
// - Writes the home page from home/page.html.
// - Points the page at the font files in site/fonts/ in place of Google's font service.
// site/logos/ and site/fonts/ are kept as they are.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const vm = require('vm');

const root = __dirname;
execFileSync(process.execPath, [path.join(root, 'src', 'build.js')], { stdio: 'inherit' });
const built = path.join(root, 'src', 'index.html');
let html = fs.readFileSync(built, 'utf8');
fs.unlinkSync(built);

// Logos: the page names each logo as the site's source has it. Where site/logos/ holds the same
// logo under another extension, the page is pointed at that file.
const logoDir = path.join(root, 'site', 'logos');
const served = new Set(fs.readdirSync(logoDir));
const order = [];
html = html.replace(/(\blogo:\s*')([a-z0-9-]+)\.(png|svg|webp)(')/g, (m, a, base, ext, z) => {
  let file = base + '.' + ext;
  if (!served.has(file)) {
    file = ['webp', 'png', 'svg'].map((e) => base + '.' + e).find((f) => served.has(f));
    if (!file) throw new Error('no file in site/logos for ' + base + '.' + ext);
  }
  if (order.indexOf(file) < 0) order.push(file);
  return a + file + z;
});
if (!order.length) throw new Error('found no logos in the built page');
const unused = [...served].filter((f) => order.indexOf(f) < 0);
if (unused.length) console.log('in site/logos but on no book:', unused.join(', '));

// Each logo is asked for with a short mark of its contents after its name. site/_headers lets a
// browser keep anything under /logos/ for a year; the mark is what makes it fetch a logo again the
// day that logo changes.
const logoV = {};
order.forEach((file) => {
  logoV[file] = crypto.createHash('sha1').update(fs.readFileSync(path.join(logoDir, file))).digest('hex').slice(0, 8);
});
const logoURL = (file) => '/logos/' + file + '?v=' + logoV[file];

// The logos in the order a visitor meets them: section by section as the site shows them, shelf by
// shelf. The first shelf's logos are also asked for in <head>, so they are on their way while the
// rest of the page is still arriving.
const shelfLogos = (() => {
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src', 'tools.js'), 'utf8'), box, { filename: 'tools.js', timeout: 5000 });
  const w = box.window, out = [];
  (w.HS_SECTIONS || []).forEach((sec) => (w.HS_CATS || []).forEach((cat) => {
    if (cat.s !== sec.id) return;
    const files = [];
    (w.HS_TOOLS || []).forEach((t) => {
      if (t.c !== cat.id || !t.logo) return;
      const base = String(t.logo).replace(/\.(png|svg|webp)$/, '');
      const file = ['webp', 'png', 'svg'].map((e) => base + '.' + e).find((x) => logoV[x]);
      if (file && files.indexOf(file) < 0 && !out.some((g) => g.indexOf(file) >= 0)) files.push(file);
    });
    if (files.length) out.push(files);
  }));
  return out;
})();
const firstShelf = shelfLogos[0] || [];
const visitOrder = [].concat(...shelfLogos);
order.forEach((file) => { if (visitOrder.indexOf(file) < 0) visitOrder.push(file); });
if (visitOrder.length !== order.length) throw new Error('the logo lists disagree: ' + visitOrder.length + ' and ' + order.length);
{
  const end = html.indexOf('</head>');
  if (end < 0) throw new Error('no </head> in the built page');
  html = html.slice(0, end) +
    firstShelf.map((file) => '<link rel="preload" as="image" href="' + logoURL(file) + '">\n').join('') +
    '<script>window.HS_LOGO_V=' + JSON.stringify(logoV) + ';</script>\n' +
    html.slice(end);
}

// The page draws one book at a time and asks for each logo only when its turn comes. This script
// asks for them ahead of that, in shelf order, so a book's turn never waits on the network.
const preload =
  '(function () {\n' +
  "  var list = " + JSON.stringify(visitOrder.map(logoURL)) + ";\n" +
  '  var c = navigator.connection;\n' +
  '  // nobody who asked to save data, or is on a very slow line, is handed the library unasked\n' +
  "  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;\n" +
  '  var phone = window.innerWidth <= 767, max = phone ? 3 : 6, i = 0, live = 0, kept = [];\n' +
  '  function done() { live--; next(); }\n' +
  '  function next() {\n' +
  '    while (live < max && i < list.length) {\n' +
  '      var u = list[i++];\n' +
  '      live++;\n' +
  '      if (phone && window.fetch) {\n' +
  "        // A phone only has the file put in the browser's own store. Nothing is unpacked or held in\n" +
  '        // memory, so the phone keeps its memory and a shelf still finds its logos already there.\n' +
  "        fetch(u, { priority: 'low' }).then(function (r) { return r.arrayBuffer(); }).then(done, done);\n" +
  '      } else {\n' +
  '        var im = new Image();\n' +
  '        im.onload = im.onerror = done;\n' +
  '        im.src = u;\n' +
  '        kept.push(im);\n' +
  '      }\n' +
  '    }\n' +
  '  }\n' +
  '  // the page and the first shelf go first; the rest of the library follows once they are in\n' +
  '  function start() { setTimeout(next, phone ? 2500 : 1500); }\n' +
  "  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);\n" +
  '})();\n';
fs.writeFileSync(path.join(root, 'site', 'logos.js'), preload);
{
  const end = html.lastIndexOf('</body>');
  if (end < 0) throw new Error('no </body> in the built page');
  html = html.slice(0, end) + '<script defer src="/logos.js"></script>\n' + html.slice(end);
}

// Fonts: the source page takes its two typefaces from Google's font service, which costs a visitor two
// more servers to reach before the page can show. The built site serves the same files itself, from
// site/fonts/ (both typefaces are under the SIL Open Font License), with the rules that name them
// written into the page, and asks for the two Latin files at once.
{
  const FONTS = [
  ['JetBrains Mono', [400, 500, 700], 'jetbrains-mono-v24-cyrillic-ext.woff2', 'U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F'],
  ['JetBrains Mono', [400, 500, 700], 'jetbrains-mono-v24-cyrillic.woff2', 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116'],
  ['JetBrains Mono', [400, 500, 700], 'jetbrains-mono-v24-greek.woff2', 'U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF'],
  ['JetBrains Mono', [400, 500, 700], 'jetbrains-mono-v24-vietnamese.woff2', 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB'],
  ['JetBrains Mono', [400, 500, 700], 'jetbrains-mono-v24-latin-ext.woff2', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'],
  ['JetBrains Mono', [400, 500, 700], 'jetbrains-mono-v24-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
  ['Space Grotesk', [400, 500, 600, 700], 'space-grotesk-v22-vietnamese.woff2', 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB'],
  ['Space Grotesk', [400, 500, 600, 700], 'space-grotesk-v22-latin-ext.woff2', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'],
  ['Space Grotesk', [400, 500, 600, 700], 'space-grotesk-v22-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD']
  ];
  const fontDir = path.join(root, 'site', 'fonts');
  FONTS.forEach((f) => { if (!fs.existsSync(path.join(fontDir, f[2]))) throw new Error('site/fonts has no ' + f[2]); });
  const link =
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap">\n';
  const at = html.indexOf(link);
  if (at < 0) throw new Error('the font lines in the built page are not the ones this build expects');
  const own =
    FONTS.filter((f) => /-latin\.woff2$/.test(f[2])).map((f) => '<link rel="preload" as="font" type="font/woff2" href="/fonts/' + f[2] + '" crossorigin>\n').join('') +
    '<style>\n' +
    // one rule for each weight the page uses, as the font service writes them; every weight of a face is in the one file
    FONTS.map((f) => f[1].map((w) => "@font-face{font-family:'" + f[0] + "';font-style:normal;font-weight:" + w + ";font-display:swap;src:url(/fonts/" + f[2] + ") format('woff2');unicode-range:" + f[3] + '}\n').join('')).join('') +
    '</style>\n';
  html = html.slice(0, at) + own + html.slice(at + link.length);
  if (/fonts\.(googleapis|gstatic)\.com/.test(html)) throw new Error('the built page still reaches for the font service');
}

// The tools page lives at /tools/. It keeps its links (#shelf=, #new, #mine, #today): the home page passes
// old ones on to it, and saved books stay, because the browser keeps them for the whole site.
fs.mkdirSync(path.join(root, 'site', 'tools'), { recursive: true });
fs.writeFileSync(path.join(root, 'site', 'tools', 'index.html'), html);
console.log('site/tools/index.html', html.length, 'bytes,', order.length, 'logos');

// The home page: home/page.html. Its pictures are in site/home/.
{
  const home = fs.readFileSync(path.join(root, 'home', 'page.html'), 'utf8');
  const missing = [...home.matchAll(/["(](\/(?:home|fonts)\/[^"()]+)[")]/g)].map((m) => m[1]).filter((f) => !fs.existsSync(path.join(root, 'site', f)));
  if (missing.length) throw new Error('the home page names files that are not in site/: ' + missing.join(', '));
  fs.writeFileSync(path.join(root, 'site', 'index.html'), home);
  console.log('site/index.html', home.length, 'bytes');
}
