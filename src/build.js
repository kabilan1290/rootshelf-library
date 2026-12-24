// Builds index.html with the scripts inlined, and draws the Root Shelf >_ prompt into the page: the logo in the top bar
// and at the entrance, the slightly heavier logo as the tab icon, and the large >_ with its faint glow in the entrance sentence. Run: node build.js
const fs = require('fs');
const read = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const M = require('./marks.js');
let page = read('page.html');
page = page.replace(/<!--MARK:(\w+)-->/g, (m, id) => M.mark(id));
page = page.replace('<!--MARKICON-->', 'data:image/svg+xml,' + encodeURIComponent(M.mark('fi', { simple: true, extra: ' width="64" height="64"' })));
page = page.replace('<!--MARKHERO-->', M.hero('fh'));
page = page.replace('<!--MARKHERO2-->', M.hero('fz'));
const js = ['tools.js', 'why.js', 'art.js', 'toys.js', 'app.js'].map(f => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>').join('\n');
fs.writeFileSync(__dirname + '/index.html', page.replace('<!--SCRIPTS-->', js));
console.log('index.html', fs.statSync(__dirname + '/index.html').size, 'bytes');
