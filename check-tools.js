// Checks src/tools.js and src/why.js before the site is rebuilt. Run from anywhere:
//   node check-tools.js            checks the files beside this script
//   node check-tools.js <folder>   checks <folder>/src/tools.js and <folder>/src/why.js
// It only reads. Every problem gets its own line, and any problem ends the run with exit code 1,
// so a build or a scheduled job that runs this first never publishes a broken catalogue.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(process.argv[2] || __dirname);

function load(file) {
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src', file), 'utf8'), box, { filename: file, timeout: 5000 });
  return box.window;
}

const problems = [];
const warnings = [];
let w;
try {
  w = Object.assign(load('tools.js'), load('why.js'));
} catch (err) {
  console.error('check-tools: a data file does not load: ' + err.message);
  process.exit(1);
}

const cats = Array.isArray(w.HS_CATS) ? w.HS_CATS : [];
const tools = Array.isArray(w.HS_TOOLS) ? w.HS_TOOLS : [];
const why = w.HS_WHY && typeof w.HS_WHY === 'object' ? w.HS_WHY : {};
const sections = new Set((Array.isArray(w.HS_SECTIONS) ? w.HS_SECTIONS : []).map((s) => s && s.id));
if (!cats.length) problems.push('tools.js has no shelves (HS_CATS)');
if (!tools.length) problems.push('tools.js has no tools (HS_TOOLS)');

const shelfIds = new Set();
cats.forEach((c, i) => {
  if (!c || typeof c.id !== 'string' || !c.id) { problems.push('shelf ' + (i + 1) + ' has no id'); return; }
  if (shelfIds.has(c.id)) problems.push('shelf id used twice: ' + c.id);
  shelfIds.add(c.id);
  if (sections.size && !sections.has(c.s)) problems.push('shelf ' + c.id + ' names a section that does not exist: ' + c.s);
});

// a calendar day that really exists, and is not later than tomorrow by the UTC clock
function dayProblem(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'is not written as YYYY-MM-DD';
  const t = Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10));
  if (new Date(t).toISOString().slice(0, 10) !== v) return 'is not a real calendar day';
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (t > today + 864e5) return 'is in the future';
  return '';
}

const ids = new Set();
const repos = new Map();
tools.forEach((t, i) => {
  const at = 'tool ' + (i + 1) + (t && typeof t.id === 'string' ? ' (' + t.id + ')' : '');
  if (!t || typeof t !== 'object') { problems.push(at + ' is not an entry'); return; }
  if (typeof t.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(t.id)) problems.push(at + ': id must be 1 to 40 characters of a-z, 0-9 and -, starting with a letter or digit');
  else if (ids.has(t.id)) problems.push(at + ': id is used twice');
  ids.add(t.id);
  if (typeof t.n !== 'string' || !t.n.trim()) problems.push(at + ': no name (n)');
  if (typeof t.d !== 'string' || !t.d.trim()) problems.push(at + ': no description (d)');
  if (!shelfIds.has(t.c)) problems.push(at + ': shelf (c) is not one of the shelves: ' + String(t.c));
  if (typeof t.repo !== 'string' || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/\S*$/i.test(t.repo)) problems.push(at + ': repo is not an https link');
  else {
    const key = t.repo.toLowerCase().replace(/\/+$/, '').replace(/\.git$/, '');
    if (repos.has(key)) warnings.push(at + ': same repository as ' + repos.get(key));
    else repos.set(key, t.id);
  }
  if (typeof t.lic !== 'string' || !t.lic.trim()) problems.push(at + ': no licence (lic)');
  if ('added' in t) { const p = dayProblem(t.added); if (p) problems.push(at + ': added date ' + JSON.stringify(t.added) + ' ' + p); }
  ['id', 'n', 'd', 't', 'note', 'lic', 'lang', 'repo'].forEach((k) => {
    if (k in t && typeof t[k] === 'string' && /[\u0000-\u001f<>]/.test(t[k])) problems.push(at + ': ' + k + ' holds a control character or an angle bracket');
  });
  const line = why[t.id];
  if (typeof line !== 'string' || !line.trim()) problems.push(at + ': no line in why.js');
  else {
    if (line.length > 110) problems.push(at + ': why.js line is ' + line.length + ' characters, over the 110 limit');
    if (/[\u0000-\u001f<>]/.test(line)) problems.push(at + ': why.js line holds a control character or an angle bracket');
  }
});
Object.keys(why).forEach((id) => { if (!ids.has(id)) problems.push('why.js has a line for ' + JSON.stringify(id) + ', which is not a tool in tools.js'); });

warnings.forEach((m) => console.log('note: ' + m));
if (problems.length) {
  problems.forEach((m) => console.error('problem: ' + m));
  console.error('check-tools: ' + problems.length + (problems.length === 1 ? ' problem' : ' problems') + ' found. Nothing should be published until fixed.');
  process.exit(1);
}
console.log('check-tools: tools.js and why.js are sound (ids, shelves, links, dates and a why line for every tool).');
