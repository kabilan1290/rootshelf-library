/* Root Shelf art: every spine and cover is drawn here in canvas, from the
   tool's name and shelf. Traditional tools use red, cream and black; AI tools
   use blue, cream and black. When a tool lists a logo, the project's own logo is
   loaded from the page's logos/ folder: it sits on a plate on the spine and
   fills the middle of the cover. Without one, the book keeps its drawn art. */
(function () {
  'use strict';
  var RED = '#D2372A', RED2 = '#B42B20', CREAM = '#EDE3D0', CREAM2 = '#E2D5BC', INK = '#16110F', INK2 = '#2A221E';
  var BLUE = '#3B4FE0', BLUE2 = '#2F3FC0', BLUE3 = '#7286FF';
  var VARIANTS = [
    { name: 'red',   bg: RED,   bg2: RED2,   fg: INK,   acc: CREAM, paper: CREAM },
    { name: 'cream', bg: CREAM, bg2: CREAM2, fg: INK,   acc: RED,   paper: INK },
    { name: 'black', bg: INK,   bg2: INK2,   fg: CREAM, acc: RED,   paper: CREAM }
  ];
  var VARIANTS_AI = [
    { name: 'blue',  bg: BLUE,  bg2: BLUE2,  fg: INK,   acc: CREAM, paper: CREAM },
    { name: 'cream', bg: CREAM, bg2: CREAM2, fg: INK,   acc: BLUE,  paper: INK },
    { name: 'black', bg: INK,   bg2: INK2,   fg: CREAM, acc: BLUE3, paper: CREAM }
  ];
  var SPINE = { w: 100, h: 526 }, COVER = { w: 474, h: 846 };
  var F_TITLE = '"Space Grotesk", "Helvetica Neue", Arial, sans-serif';
  var F_TAG = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  var F_LBL = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function catOf(tool) { return (window.HS_CATMAP || {})[tool.c] || { code: '', name: '', s: 'trad' }; }
  function variantFor(tool) { return (catOf(tool).s === 'ai' ? VARIANTS_AI : VARIANTS)[((tool._i || 0) + (tool._ci || 0)) % 3]; }
  function rrect(ctx, x, y, w, h, rad) {
    ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath();
  }

  function licShort(lic) {
    var s = String(lic || '').toUpperCase();
    if (/^AGPL/.test(s)) return 'AGPL';
    if (/^LGPL/.test(s)) return 'LGPL';
    if (/^GPL-3/.test(s)) return 'GPL 3';
    if (/^GPL-2/.test(s)) return 'GPL 2';
    if (/^GPL/.test(s)) return 'GPL';
    if (/^APACHE/.test(s)) return 'APACHE';
    if (/^BSD-3/.test(s)) return 'BSD 3';
    if (/^BSD-2/.test(s)) return 'BSD 2';
    if (/^BSD/.test(s)) return 'BSD';
    if (/^MIT/.test(s)) return 'MIT';
    if (/^WX/.test(s)) return 'WXWIN';
    if (/^MPL/.test(s)) return 'MPL';
    if (/^ISC/.test(s)) return 'ISC';
    var w = s.replace(/[^A-Z0-9 .-]/g, '').split(/[\s-]/)[0] || 'OSS';
    return w.slice(0, 6);
  }

  // A small noise tile, reused as a pattern for paper grain.
  var grainTile = null;
  function grain(ctx) {
    if (!grainTile) {
      grainTile = document.createElement('canvas');
      grainTile.width = grainTile.height = 96;
      var g = grainTile.getContext('2d'), id = g.createImageData(96, 96), r = rng(99);
      for (var i = 0; i < id.data.length; i += 4) {
        var v = Math.floor(r() * 255);
        id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
      }
      g.putImageData(id, 0, 0);
    }
    return ctx.createPattern(grainTile, 'repeat');
  }

  function setLS(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; }

  function fitFont(ctx, text, family, weight, maxW, maxSize, minSize) {
    var s = maxSize;
    ctx.font = weight + ' ' + s + 'px ' + family;
    var w = ctx.measureText(text).width;
    if (w > maxW) s = Math.max(minSize, s * maxW / w);
    return s;
  }

  function wear(ctx, W, H, v, r, k) {
    // grain
    ctx.save();
    ctx.globalAlpha = v.name === 'black' ? 0.10 : 0.13;
    ctx.globalCompositeOperation = v.name === 'black' ? 'screen' : 'multiply';
    ctx.fillStyle = grain(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    // scuffs and edge wear
    ctx.save();
    for (var i = 0; i < 26; i++) {
      var x = r() * W, y = r() * H, len = 4 + r() * 22;
      ctx.strokeStyle = r() < 0.5 ? 'rgba(255,248,236,0.10)' : 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 0.6 + r() * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * len, y + (r() - 0.5) * len * 0.4); ctx.stroke();
    }
    ctx.fillStyle = v.name === 'black' ? 'rgba(237,227,208,0.16)' : 'rgba(255,250,240,0.28)';
    for (var j = 0; j < 160; j++) {
      var edge = r(), ex, ey;
      if (edge < 0.25) { ex = r() * W; ey = r() * 5; }
      else if (edge < 0.5) { ex = r() * W; ey = H - r() * 5; }
      else if (edge < 0.75) { ex = r() * 3; ey = r() * H; }
      else { ex = W - r() * 3; ey = r() * H; }
      ctx.fillRect(ex, ey, 0.6 + r() * 1.6, 0.6 + r() * 1.6);
    }
    ctx.restore();
  }

  /* ---------- small motifs for spines ---------- */
  function motif(ctx, cat, cx, cy, s, v) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = v.fg; ctx.fillStyle = v.acc; ctx.lineWidth = 2;
    var R = s / 2;
    if (cat === 'recon') {
      ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, 7); ctx.fill();
      ctx.lineWidth = 1.4;
      for (var i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(0, 0, R * (0.42 + i * 0.24), 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.9, -R * 0.55); ctx.stroke();
    } else if (cat === 'web') {
      ctx.lineWidth = 1.3;
      for (var a = 0; a < 8; a++) { var t = a * Math.PI / 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t) * R, Math.sin(t) * R); ctx.stroke(); }
      for (var ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        for (var b = 0; b <= 8; b++) { var tt = b * Math.PI / 4, rr = R * ring / 3.4; ctx[b ? 'lineTo' : 'moveTo'](Math.cos(tt) * rr, Math.sin(tt) * rr); }
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(R * 0.25, R * 0.12, R * 0.17, 0, 7); ctx.fill();
    } else if (cat === 'exploit') {
      ctx.fillStyle = v.acc;
      ctx.beginPath(); ctx.arc(0, -R * 0.2, R * 0.36, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-R * 0.2, -R * 0.05); ctx.lineTo(R * 0.2, -R * 0.05); ctx.lineTo(R * 0.34, R * 0.75); ctx.lineTo(-R * 0.34, R * 0.75); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 1.4;
      for (var q = 0; q < 10; q++) { var ang = q * Math.PI / 5; ctx.beginPath(); ctx.moveTo(Math.cos(ang) * R * 0.82, Math.sin(ang) * R * 0.82); ctx.lineTo(Math.cos(ang) * R, Math.sin(ang) * R); ctx.stroke(); }
    } else if (cat === 'pass') {
      ctx.lineWidth = R * 0.16;
      ctx.beginPath(); ctx.arc(0, -R * 0.15, R * 0.36, Math.PI, 0); ctx.lineTo(R * 0.36, R * 0.1); ctx.moveTo(-R * 0.36, -R * 0.15); ctx.lineTo(-R * 0.36, R * 0.1); ctx.stroke();
      ctx.fillRect(-R * 0.62, R * 0.05, R * 1.24, R * 0.86);
      ctx.fillStyle = v.bg; ctx.beginPath(); ctx.arc(0, R * 0.48, R * 0.18, 0, 7); ctx.fill();
    } else if (cat === 'net') {
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -R * 0.55); ctx.lineTo(-R * 0.34, R); ctx.moveTo(0, -R * 0.55); ctx.lineTo(R * 0.34, R);
      ctx.moveTo(-R * 0.25, R * 0.4); ctx.lineTo(R * 0.12, R * 0.1); ctx.moveTo(R * 0.25, R * 0.4); ctx.lineTo(-R * 0.12, R * 0.1); ctx.stroke();
      ctx.strokeStyle = v.acc; ctx.lineWidth = 2;
      for (var w = 1; w <= 2; w++) { ctx.beginPath(); ctx.arc(0, -R * 0.55, R * 0.28 * w, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke(); }
    } else if (cat === 'rev') {
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-R, -R * 0.4); ctx.lineTo(-R * 0.3, -R * 0.4); ctx.lineTo(-R * 0.3, R * 0.5); ctx.lineTo(R * 0.2, R * 0.5); ctx.stroke();
      ctx.strokeStyle = v.acc; ctx.lineWidth = R * 0.14;
      ctx.beginPath(); ctx.arc(-R * 0.05, -R * 0.1, R * 0.42, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(R * 0.25, R * 0.22); ctx.lineTo(R * 0.72, R * 0.72); ctx.stroke();
    } else if (cat === 'redteam') {
      // a speech bubble, cracked open
      ctx.lineWidth = 2; rrect(ctx, -R * 0.85, -R * 0.75, R * 1.7, R * 1.15, R * 0.22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-R * 0.45, R * 0.4); ctx.lineTo(-R * 0.6, R * 0.85); ctx.lineTo(-R * 0.1, R * 0.4); ctx.stroke();
      ctx.strokeStyle = v.acc; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(R * 0.2, -R * 0.95); ctx.lineTo(-R * 0.05, -R * 0.3); ctx.lineTo(R * 0.25, -R * 0.15); ctx.lineTo(0, R * 0.55); ctx.stroke();
    } else if (cat === 'aipentest') {
      // an agent's head
      ctx.lineWidth = 2; rrect(ctx, -R * 0.62, -R * 0.42, R * 1.24, R * 1.0, R * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -R * 0.42); ctx.lineTo(0, -R * 0.78); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -R * 0.86, R * 0.1, 0, 7); ctx.fill();
      ctx.fillRect(-R * 0.4, -R * 0.15, R * 0.26, R * 0.22); ctx.fillRect(R * 0.14, -R * 0.15, R * 0.26, R * 0.22);
      ctx.fillStyle = v.fg; ctx.fillRect(-R * 0.3, R * 0.28, R * 0.6, R * 0.08);
    } else if (cat === 'guard') {
      // a shield with a tick
      ctx.beginPath(); ctx.moveTo(0, -R * 0.9); ctx.lineTo(R * 0.72, -R * 0.6); ctx.lineTo(R * 0.62, R * 0.2);
      ctx.quadraticCurveTo(R * 0.4, R * 0.7, 0, R * 0.92); ctx.quadraticCurveTo(-R * 0.4, R * 0.7, -R * 0.62, R * 0.2); ctx.lineTo(-R * 0.72, -R * 0.6); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(-R * 0.3, 0); ctx.lineTo(-R * 0.05, R * 0.28); ctx.lineTo(R * 0.36, -R * 0.26); ctx.stroke();
    } else if (cat === 'agents') {
      // a hub and its tools
      var pts = [[-R * 0.7, -R * 0.55], [R * 0.72, -R * 0.45], [-R * 0.45, R * 0.75], [R * 0.6, R * 0.68]];
      ctx.lineWidth = 1.4;
      pts.forEach(function (q) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(q[0], q[1]); ctx.stroke(); });
      pts.forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], R * 0.15, 0, 7); ctx.fill(); });
      ctx.fillStyle = v.fg; ctx.beginPath(); ctx.arc(0, 0, R * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = v.acc; ctx.fillRect(-R * 0.15, -R * 0.06, R * 0.1, R * 0.1); ctx.fillRect(R * 0.05, -R * 0.06, R * 0.1, R * 0.1);
    } else if (cat === 'advml') {
      // a small network with one node gone wrong
      var cols = [[-0.7, [-0.45, 0.45]], [0, [-0.7, 0, 0.7]], [0.7, [-0.35, 0.35]]];
      ctx.lineWidth = 0.9;
      for (var c0 = 0; c0 < 2; c0++) cols[c0][1].forEach(function (ya) { cols[c0 + 1][1].forEach(function (yb) {
        ctx.beginPath(); ctx.moveTo(cols[c0][0] * R, ya * R); ctx.lineTo(cols[c0 + 1][0] * R, yb * R); ctx.stroke(); }); });
      cols.forEach(function (col) { col[1].forEach(function (y) { ctx.beginPath(); ctx.arc(col[0] * R, y * R, R * 0.13, 0, 7); ctx.fill(); }); });
      ctx.strokeStyle = v.fg; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-R * 0.12, -R * 0.12); ctx.lineTo(R * 0.12, R * 0.12); ctx.moveTo(R * 0.12, -R * 0.12); ctx.lineTo(-R * 0.12, R * 0.12); ctx.stroke();
    } else if (cat === 'supply') {
      // a sealed crate
      ctx.beginPath(); ctx.moveTo(0, -R * 0.82); ctx.lineTo(R * 0.72, -R * 0.45); ctx.lineTo(0, -R * 0.08); ctx.lineTo(-R * 0.72, -R * 0.45); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-R * 0.72, -R * 0.45); ctx.lineTo(-R * 0.72, R * 0.45); ctx.lineTo(0, R * 0.85); ctx.lineTo(R * 0.72, R * 0.45); ctx.lineTo(R * 0.72, -R * 0.45);
      ctx.moveTo(0, -R * 0.08); ctx.lineTo(0, R * 0.85); ctx.stroke();
    } else if (cat === 'aidef') {
      // code lines under a lens
      ctx.fillStyle = v.fg;
      [[-0.85, -0.6, 0.9], [-0.65, -0.3, 1.0], [-0.65, 0, 0.6], [-0.85, 0.3, 0.8], [-0.85, 0.6, 1.1]].forEach(function (l) { ctx.fillRect(l[0] * R, l[1] * R, l[2] * R, R * 0.1); });
      ctx.strokeStyle = v.acc; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(R * 0.3, -R * 0.05, R * 0.4, 0, 7); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(R * 0.58, R * 0.24); ctx.lineTo(R * 0.88, R * 0.6); ctx.stroke();
    } else if (cat === 'evals') {
      // a score in bars
      var hs = [0.45, 0.8, 0.6, 1.25];
      hs.forEach(function (h, i) { ctx.fillStyle = i === 3 ? v.acc : v.fg; ctx.fillRect(-R * 0.8 + i * R * 0.42, R * 0.8 - h * R, R * 0.28, h * R); });
      ctx.fillStyle = v.fg; ctx.fillRect(-R * 0.9, R * 0.8, R * 1.8, 1.6);
    } else {
      // lighthouse
      ctx.fillStyle = v.acc;
      ctx.beginPath(); ctx.moveTo(-R * 0.2, -R * 0.35); ctx.lineTo(R * 0.2, -R * 0.35); ctx.lineTo(R * 0.32, R); ctx.lineTo(-R * 0.32, R); ctx.closePath(); ctx.fill();
      ctx.fillStyle = v.fg; ctx.fillRect(-R * 0.26, R * 0.2, R * 0.52, R * 0.16);
      ctx.beginPath(); ctx.arc(0, -R * 0.5, R * 0.16, 0, 7); ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(R * 0.2, -R * 0.55); ctx.lineTo(R, -R * 0.8); ctx.moveTo(R * 0.2, -R * 0.45); ctx.lineTo(R, -R * 0.25);
      ctx.moveTo(-R * 0.2, -R * 0.55); ctx.lineTo(-R, -R * 0.8); ctx.moveTo(-R * 0.2, -R * 0.45); ctx.lineTo(-R, -R * 0.25); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- cover scenes, drawn in a 400 x 420 box ---------- */
  var SCENES = {
    recon: function (ctx, v, r) {
      ctx.fillStyle = v.acc; ctx.beginPath(); ctx.arc(268, 132, 86, 0, 7); ctx.fill();
      ctx.strokeStyle = v.fg; ctx.lineWidth = 1.4;
      for (var i = 1; i <= 4; i++) { ctx.globalAlpha = 0.9 - i * 0.17; ctx.beginPath(); ctx.arc(268, 132, 86 + i * 26, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // beam from the watcher to the moon
      ctx.fillStyle = v.acc; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.moveTo(112, 262); ctx.lineTo(250, 70); ctx.lineTo(330, 170); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      // skyline
      ctx.fillStyle = v.fg;
      var x = -4;
      while (x < 404) {
        var bw = 22 + r() * 38, bh = 60 + r() * 120;
        if (x < 140 && x + bw > 80) bh = 140;
        ctx.fillRect(x, 420 - bh, bw + 1, bh);
        // lit windows
        ctx.save(); ctx.fillStyle = v.acc;
        for (var wy = 420 - bh + 10; wy < 412; wy += 14) for (var wx = x + 5; wx < x + bw - 6; wx += 9) if (r() < 0.12) ctx.fillRect(wx, wy, 4, 6);
        ctx.restore();
        x += bw + 2;
      }
      // the watcher on the roof, with binoculars
      ctx.fillStyle = v.fg;
      ctx.beginPath(); ctx.arc(110, 236, 9, 0, 7); ctx.fill();
      ctx.fillRect(100, 245, 20, 36);
      ctx.fillStyle = v.acc; ctx.fillRect(116, 232, 12, 6); ctx.fillRect(116, 240, 12, 6);
    },
    web: function (ctx, v, r) {
      var cx = 196, cy = 196, R = 186, spokes = 13;
      ctx.strokeStyle = v.fg; ctx.lineWidth = 1.5;
      var angs = [];
      for (var i = 0; i < spokes; i++) angs.push(i / spokes * Math.PI * 2 + (r() - 0.5) * 0.18);
      angs.forEach(function (a) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.3); ctx.stroke(); });
      ctx.lineWidth = 1.1;
      for (var ring = 1; ring <= 11; ring++) {
        ctx.beginPath();
        for (var j = 0; j <= spokes; j++) {
          var a = angs[j % spokes], rr = ring * 17 + (r() - 0.5) * 5;
          var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          if (!j) ctx.moveTo(px, py); else ctx.quadraticCurveTo(cx + Math.cos(a - 0.24) * rr * 0.93, cy + Math.sin(a - 0.24) * rr * 0.93, px, py);
        }
        ctx.stroke();
      }
      // dew drops
      ctx.fillStyle = v.acc;
      for (var d = 0; d < 16; d++) { var aa = angs[Math.floor(r() * spokes)], dr = 30 + r() * 170; ctx.beginPath(); ctx.arc(cx + Math.cos(aa) * dr, cy + Math.sin(aa) * dr, 2 + r() * 2.5, 0, 7); ctx.fill(); }
      // spider hanging on a thread
      var sx = 292, sy = 300;
      ctx.strokeStyle = v.fg; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx, -10); ctx.lineTo(sx, sy - 20); ctx.stroke();
      ctx.strokeStyle = v.acc; ctx.lineWidth = 3.2;
      for (var l = 0; l < 4; l++) {
        var ly = sy - 10 + l * 7;
        ctx.beginPath(); ctx.moveTo(sx - 6, ly); ctx.lineTo(sx - 26, ly - 14 + l * 6); ctx.lineTo(sx - 34, ly + 6 + l * 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + 6, ly); ctx.lineTo(sx + 26, ly - 14 + l * 6); ctx.lineTo(sx + 34, ly + 6 + l * 6); ctx.stroke();
      }
      ctx.fillStyle = v.acc;
      ctx.beginPath(); ctx.ellipse(sx, sy + 12, 15, 20, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, sy - 14, 10, 0, 7); ctx.fill();
      ctx.fillStyle = v.fg; ctx.fillRect(sx - 2, sy + 4, 4, 16); ctx.fillRect(sx - 7, sy + 10, 14, 4);
    },
    exploit: function (ctx, v, r) {
      var cx = 200, cy = 170;
      ctx.strokeStyle = v.acc; ctx.lineWidth = 3;
      for (var i = 0; i < 28; i++) {
        var a = i / 28 * Math.PI * 2, r0 = 120, r1 = 160 + r() * 120;
        ctx.globalAlpha = 0.5 + r() * 0.5;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = v.fg;
      ctx.beginPath(); ctx.arc(cx, cy - 20, 62, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 30, cy + 20); ctx.lineTo(cx + 30, cy + 20); ctx.lineTo(cx + 52, cy + 150); ctx.lineTo(cx - 52, cy + 150); ctx.closePath(); ctx.fill();
      // a key, ready
      ctx.save(); ctx.translate(300, 352); ctx.rotate(-0.5);
      ctx.strokeStyle = v.acc; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.stroke();
      ctx.fillStyle = v.acc; ctx.fillRect(-140, -6, 114, 12); ctx.fillRect(-140, 6, 12, 22); ctx.fillRect(-114, 6, 10, 15); ctx.fillRect(-92, 6, 8, 18);
      ctx.restore();
    },
    pass: function (ctx, v, r) {
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = v.fg; ctx.font = '600 15px ' + F_LBL; setLS(ctx, 2);
      for (var y = 22; y < 420; y += 24) {
        var line = '';
        for (var c = 0; c < 12; c++) line += ('0' + Math.floor(r() * 256).toString(16)).slice(-2) + ' ';
        ctx.fillText(line.toUpperCase(), -6 + (y % 48 ? 0 : 12), y);
      }
      ctx.restore();
      var cx = 200;
      ctx.strokeStyle = v.fg; ctx.lineWidth = 26; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(cx - 70, 210); ctx.lineTo(cx - 70, 150); ctx.arc(cx, 150, 70, Math.PI, 0); ctx.lineTo(cx + 70, 182); ctx.stroke();
      ctx.fillStyle = v.fg; ctx.fillRect(cx - 118, 200, 236, 196);
      ctx.fillStyle = v.acc; ctx.beginPath(); ctx.arc(cx, 298, 66, 0, 7); ctx.fill();
      ctx.strokeStyle = v.fg; ctx.lineWidth = 2.5;
      for (var t = 0; t < 40; t++) { var a = t / 40 * Math.PI * 2, l = t % 5 ? 8 : 16; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 60, 298 + Math.sin(a) * 60); ctx.lineTo(cx + Math.cos(a) * (60 - l), 298 + Math.sin(a) * (60 - l)); ctx.stroke(); }
      ctx.fillStyle = v.fg; ctx.beginPath(); ctx.arc(cx, 298, 20, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(cx, 298); ctx.rotate(-0.9 + r()); ctx.fillRect(-3, -48, 6, 32); ctx.restore();
    },
    net: function (ctx, v, r) {
      var top = 52, cx = 200;
      ctx.strokeStyle = v.acc; ctx.lineWidth = 4;
      for (var w = 1; w <= 4; w++) {
        ctx.globalAlpha = 1 - w * 0.16;
        ctx.beginPath(); ctx.arc(cx, top, w * 40, -Math.PI * 0.92, -Math.PI * 0.62); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, top, w * 40, -Math.PI * 0.38, -Math.PI * 0.08); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // wires
      ctx.strokeStyle = v.fg; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx - 40, 210); ctx.quadraticCurveTo(80, 300, -10, 270); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 40, 210); ctx.quadraticCurveTo(330, 290, 410, 250); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 26, 150); ctx.quadraticCurveTo(60, 180, -10, 150); ctx.stroke();
      // lattice tower
      ctx.lineWidth = 3; ctx.strokeStyle = v.fg;
      var bl = cx - 82, br = cx + 82, by = 420;
      ctx.beginPath(); ctx.moveTo(cx - 6, top + 14); ctx.lineTo(bl, by); ctx.moveTo(cx + 6, top + 14); ctx.lineTo(br, by); ctx.stroke();
      ctx.lineWidth = 1.6;
      var steps = 9;
      for (var i = 0; i < steps; i++) {
        var t0 = i / steps, t1 = (i + 1) / steps;
        var y0 = top + 14 + (by - top - 14) * t0, y1 = top + 14 + (by - top - 14) * t1;
        var l0 = cx - 6 + (bl - cx + 6) * t0, r0 = cx + 6 + (br - cx - 6) * t0, l1 = cx - 6 + (bl - cx + 6) * t1, r1 = cx + 6 + (br - cx - 6) * t1;
        ctx.beginPath(); ctx.moveTo(l0, y0); ctx.lineTo(r1, y1); ctx.moveTo(r0, y0); ctx.lineTo(l1, y1); ctx.moveTo(l1, y1); ctx.lineTo(r1, y1); ctx.stroke();
      }
      ctx.fillStyle = v.acc; ctx.beginPath(); ctx.arc(cx, top, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = v.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, top - 9); ctx.lineTo(cx, top - 40); ctx.stroke();
    },
    rev: function (ctx, v, r) {
      ctx.strokeStyle = v.fg; ctx.fillStyle = v.fg; ctx.lineWidth = 2;
      for (var i = 0; i < 22; i++) {
        var x = Math.round(r() * 20) * 20, y = Math.round(r() * 21) * 20;
        ctx.globalAlpha = 0.35 + r() * 0.55;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (var s = 0; s < 3; s++) { if (r() < 0.5) x += (r() < 0.5 ? -1 : 1) * (40 + Math.round(r() * 4) * 20); else y += (r() < 0.5 ? -1 : 1) * (40 + Math.round(r() * 4) * 20); ctx.lineTo(x, y); }
        ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // chips
      ctx.fillStyle = v.fg; ctx.fillRect(48, 290, 96, 70); ctx.fillRect(270, 40, 80, 56);
      ctx.strokeStyle = v.fg; ctx.lineWidth = 2;
      for (var p = 0; p < 7; p++) { ctx.beginPath(); ctx.moveTo(56 + p * 13, 290); ctx.lineTo(56 + p * 13, 280); ctx.moveTo(56 + p * 13, 360); ctx.lineTo(56 + p * 13, 370); ctx.stroke(); }
      // magnifying glass
      ctx.strokeStyle = v.acc; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(222, 196, 88, 0, 7); ctx.stroke();
      ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(290, 262); ctx.lineTo(372, 352); ctx.stroke();
      ctx.fillStyle = v.acc; ctx.font = '600 20px ' + F_LBL; setLS(ctx, 3); ctx.textAlign = 'center';
      ctx.fillText('4D 5A 90', 222, 186); ctx.fillText('00 03 00', 222, 214);
      ctx.textAlign = 'left';
    },
    def: function (ctx, v, r) {
      var cx = 186, lampY = 112;
      ctx.fillStyle = v.acc; ctx.globalAlpha = 0.32;
      ctx.beginPath(); ctx.moveTo(cx, lampY); ctx.lineTo(420, 40); ctx.lineTo(420, 168); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, lampY); ctx.lineTo(-20, 50); ctx.lineTo(-20, 150); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      // tower
      ctx.fillStyle = v.fg;
      ctx.beginPath(); ctx.moveTo(cx - 34, 150); ctx.lineTo(cx + 34, 150); ctx.lineTo(cx + 60, 380); ctx.lineTo(cx - 60, 380); ctx.closePath(); ctx.fill();
      ctx.fillStyle = v.acc;
      for (var s = 0; s < 3; s++) {
        var y0 = 180 + s * 66, y1 = y0 + 26, f = function (y) { return 34 + (y - 150) / 230 * 26; };
        ctx.beginPath(); ctx.moveTo(cx - f(y0), y0); ctx.lineTo(cx + f(y0), y0); ctx.lineTo(cx + f(y1), y1); ctx.lineTo(cx - f(y1), y1); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = v.fg; ctx.fillRect(cx - 42, 136, 84, 14); ctx.fillRect(cx - 26, 92, 52, 44);
      ctx.beginPath(); ctx.moveTo(cx - 32, 92); ctx.lineTo(cx, 62); ctx.lineTo(cx + 32, 92); ctx.closePath(); ctx.fill();
      ctx.fillStyle = v.acc; ctx.fillRect(cx - 16, 100, 32, 28);
      // waves
      ctx.strokeStyle = v.fg; ctx.lineWidth = 2.4;
      for (var w = 0; w < 4; w++) {
        var by = 384 + w * 11;
        ctx.beginPath();
        for (var x = -10; x <= 410; x += 4) { var y = by + Math.sin(x / 18 + w * 1.7 + r() * 0.2) * 4; if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }
  };

  /* ---------- AI shelves ---------- */
  function codeRows(ctx, v, r, x0, y0, w, rows, lh, col) {
    ctx.fillStyle = col || v.fg;
    for (var i = 0; i < rows; i++) {
      var ind = Math.floor(r() * 3) * 18, len = 40 + r() * (w - 60 - ind);
      ctx.fillRect(x0 + ind, y0 + i * lh, len, lh * 0.42);
      if (r() < 0.35) ctx.fillRect(x0 + ind + len + 10, y0 + i * lh, 20 + r() * 50, lh * 0.42);
    }
  }
  SCENES.redteam = function (ctx, v, r) {
    // a chat bubble, split by a crack
    ctx.fillStyle = v.fg; rrect(ctx, 34, 54, 332, 214, 26); ctx.fill();
    ctx.beginPath(); ctx.moveTo(84, 262); ctx.lineTo(62, 330); ctx.lineTo(140, 262); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.55; codeRows(ctx, v, r, 66, 88, 280, 7, 24, v.bg2); ctx.globalAlpha = 1;
    ctx.strokeStyle = v.bg2; ctx.lineWidth = 16; ctx.lineJoin = 'miter';
    var crack = [[262, -10], [214, 92], [252, 128], [190, 222], [228, 256], [170, 430]];
    ctx.beginPath(); crack.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.stroke();
    ctx.strokeStyle = v.acc; ctx.lineWidth = 6;
    ctx.beginPath(); crack.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.stroke();
    ctx.fillStyle = v.acc;
    for (var i = 0; i < 9; i++) {
      var x = 160 + r() * 140, y = 40 + r() * 260, s = 5 + r() * 9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * 0.4); ctx.lineTo(x + s * 0.3, y + s); ctx.closePath(); ctx.fill();
    }
    // crosshair
    ctx.strokeStyle = v.fg; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(318, 352, 34, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(318, 302); ctx.lineTo(318, 402); ctx.moveTo(268, 352); ctx.lineTo(368, 352); ctx.stroke();
    ctx.fillStyle = v.acc; ctx.beginPath(); ctx.arc(318, 352, 7, 0, 7); ctx.fill();
  };
  SCENES.aipentest = function (ctx, v, r) {
    // a terminal, and the agent at work in front of it
    ctx.fillStyle = v.fg; rrect(ctx, 26, 34, 348, 228, 14); ctx.fill();
    ctx.fillStyle = v.bg2; ctx.fillRect(26, 62, 348, 2);
    ctx.fillStyle = v.acc; [48, 68, 88].forEach(function (x) { ctx.beginPath(); ctx.arc(x, 48, 5, 0, 7); ctx.fill(); });
    for (var i = 0; i < 7; i++) {
      ctx.fillStyle = v.acc; ctx.fillRect(46, 82 + i * 24, 10, 10);
      ctx.fillStyle = v.bg2; ctx.globalAlpha = 0.7; ctx.fillRect(66, 82 + i * 24, 40 + r() * 200, 10); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = v.acc; ctx.fillRect(66, 82 + 7 * 24, 12, 14);
    // agent
    var hx = 236, hy = 232;
    ctx.fillStyle = v.bg2; rrect(ctx, hx - 6, hy - 6, 152, 128, 26); ctx.fill();
    ctx.fillStyle = v.acc; rrect(ctx, hx, hy, 140, 116, 22); ctx.fill();
    ctx.fillStyle = v.fg; ctx.fillRect(hx + 68, hy - 34, 4, 34); ctx.beginPath(); ctx.arc(hx + 70, hy - 40, 9, 0, 7); ctx.fill();
    rrect(ctx, hx + 16, hy + 22, 108, 50, 12); ctx.fill();
    ctx.fillStyle = v.acc; ctx.fillRect(hx + 36, hy + 38, 18, 18); ctx.fillRect(hx + 86, hy + 38, 18, 18);
    ctx.fillStyle = v.fg; ctx.fillRect(hx + 40, hy + 88, 60, 7);
    ctx.fillRect(hx + 20, hy + 120, 100, 80);
    ctx.fillStyle = v.fg; ctx.fillRect(0, 404, 400, 16);
  };
  SCENES.guard = function (ctx, v, r) {
    var cx = 200, cy = 200;
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1.4;
    for (var i = 1; i <= 5; i++) { ctx.globalAlpha = 0.7 - i * 0.11; ctx.beginPath(); ctx.arc(cx, cy, 120 + i * 30, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // incoming arrows, turned away
    ctx.strokeStyle = v.acc; ctx.lineWidth = 4;
    for (var a = 0; a < 6; a++) {
      var y = 70 + a * 52 + (r() - 0.5) * 16, hitX = cx - 118 + Math.abs(y - cy) * 0.28;
      ctx.beginPath(); ctx.moveTo(-10, y + 40); ctx.lineTo(hitX, y); ctx.lineTo(hitX - 70, y - 50 + r() * 20); ctx.stroke();
      ctx.fillStyle = v.acc; ctx.beginPath(); ctx.arc(hitX, y, 6, 0, 7); ctx.fill();
    }
    // the shield
    ctx.fillStyle = v.fg;
    ctx.beginPath(); ctx.moveTo(cx, 40); ctx.lineTo(cx + 130, 92); ctx.lineTo(cx + 116, 236);
    ctx.quadraticCurveTo(cx + 80, 330, cx, 384); ctx.quadraticCurveTo(cx - 80, 330, cx - 116, 236); ctx.lineTo(cx - 130, 92); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = v.bg2; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, 62); ctx.lineTo(cx + 110, 106); ctx.lineTo(cx + 98, 232); ctx.quadraticCurveTo(cx + 66, 314, cx, 360);
    ctx.quadraticCurveTo(cx - 66, 314, cx - 98, 232); ctx.lineTo(cx - 110, 106); ctx.closePath(); ctx.stroke();
    // keyhole
    ctx.fillStyle = v.acc; ctx.beginPath(); ctx.arc(cx, 188, 30, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 14, 200); ctx.lineTo(cx + 14, 200); ctx.lineTo(cx + 24, 286); ctx.lineTo(cx - 24, 286); ctx.closePath(); ctx.fill();
  };
  SCENES.agents = function (ctx, v, r) {
    var cx = 200, cy = 206, nodes = [];
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2 + r() * 0.4, d = 120 + r() * 50;
      nodes.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.92]);
    }
    ctx.strokeStyle = v.fg; ctx.lineWidth = 2;
    nodes.forEach(function (n, i) {
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n[0], n[1]); ctx.stroke();
      if (i % 3 === 0) { var m = nodes[(i + 1) % nodes.length]; ctx.beginPath(); ctx.moveTo(n[0], n[1]); ctx.lineTo(m[0], m[1]); ctx.stroke(); }
    });
    // one suspicious link
    var bad = nodes[2];
    ctx.strokeStyle = v.acc; ctx.lineWidth = 5; if (ctx.setLineDash) ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bad[0], bad[1]); ctx.stroke(); if (ctx.setLineDash) ctx.setLineDash([]);
    // tools as plugs
    nodes.forEach(function (n, i) {
      ctx.fillStyle = i === 2 ? v.acc : v.fg;
      rrect(ctx, n[0] - 22, n[1] - 16, 44, 32, 6); ctx.fill();
      ctx.fillStyle = i === 2 ? v.fg : v.bg2; ctx.fillRect(n[0] - 10, n[1] - 4, 6, 8); ctx.fillRect(n[0] + 4, n[1] - 4, 6, 8);
    });
    // warning on the bad one
    ctx.fillStyle = v.acc; ctx.beginPath(); ctx.moveTo(bad[0], bad[1] - 62); ctx.lineTo(bad[0] + 24, bad[1] - 22); ctx.lineTo(bad[0] - 24, bad[1] - 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = v.fg; ctx.fillRect(bad[0] - 2.5, bad[1] - 50, 5, 16); ctx.fillRect(bad[0] - 2.5, bad[1] - 31, 5, 5);
    // the agent in the middle
    ctx.fillStyle = v.fg; ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 7); ctx.fill();
    ctx.fillStyle = v.acc; ctx.fillRect(cx - 26, cy - 12, 16, 16); ctx.fillRect(cx + 10, cy - 12, 16, 16); ctx.fillRect(cx - 18, cy + 18, 36, 6);
  };
  SCENES.advml = function (ctx, v, r) {
    // pixels plus noise go into a network, and a wrong answer comes out
    var layers = [[60, 6], [160, 8], [250, 8], [340, 3]], pos = [];
    layers.forEach(function (L) { var col = []; for (var i = 0; i < L[1]; i++) col.push([L[0], 210 + (i - (L[1] - 1) / 2) * 44]); pos.push(col); });
    ctx.strokeStyle = v.fg; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.6;
    for (var l = 0; l < pos.length - 1; l++) pos[l].forEach(function (a) { pos[l + 1].forEach(function (b) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }); });
    ctx.globalAlpha = 1;
    pos.forEach(function (col, li) { col.forEach(function (p, i) {
      ctx.fillStyle = li === 3 && i === 0 ? v.acc : v.fg; ctx.beginPath(); ctx.arc(p[0], p[1], li === 3 ? 16 : 10, 0, 7); ctx.fill();
    }); });
    // the input image, salted with noise
    for (var y = 0; y < 12; y++) for (var x = 0; x < 3; x++) {
      ctx.fillStyle = r() < 0.5 ? v.acc : v.fg; ctx.globalAlpha = 0.35 + r() * 0.65;
      ctx.fillRect(2 + x * 14, 70 + y * 24, 12, 22);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = v.fg; ctx.font = '700 64px ' + F_TITLE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 340, 88); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  };
  SCENES.supply = function (ctx, v, r) {
    // a scanner beam over a crate and a pickle jar on the belt
    ctx.fillStyle = v.acc; ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.moveTo(250, 0); ctx.lineTo(330, 0); ctx.lineTo(380, 330); ctx.lineTo(196, 330); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = v.fg; ctx.fillRect(244, 0, 92, 26);
    // belt
    ctx.fillRect(-10, 334, 420, 20);
    for (var x = 10; x < 410; x += 40) { ctx.beginPath(); ctx.arc(x, 370, 13, 0, 7); ctx.fill(); }
    // crate
    ctx.strokeStyle = v.fg; ctx.lineWidth = 4; ctx.strokeRect(30, 196, 140, 136);
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, 196); ctx.lineTo(170, 332); ctx.moveTo(170, 196); ctx.lineTo(30, 332); ctx.stroke();
    ctx.fillStyle = v.fg; ctx.fillRect(56, 226, 88, 22); ctx.fillStyle = v.bg2; ctx.font = '700 13px ' + F_LBL; ctx.textAlign = 'center'; ctx.fillText('.SAFETENSORS', 100, 242);
    // jar
    var jx = 288;
    ctx.fillStyle = v.fg; ctx.fillRect(jx - 46, 140, 92, 24);
    rrect(ctx, jx - 62, 164, 124, 170, 24); ctx.fill();
    ctx.fillStyle = v.acc;
    for (var i = 0; i < 6; i++) { ctx.save(); ctx.translate(jx - 34 + (i % 3) * 32, 214 + Math.floor(i / 3) * 62); ctx.rotate((r() - 0.5) * 0.9); ctx.beginPath(); ctx.ellipse(0, 0, 11, 26, 0, 0, 7); ctx.fill(); ctx.restore(); }
    // hazard
    ctx.fillStyle = v.acc; ctx.beginPath(); ctx.moveTo(jx, 64); ctx.lineTo(jx + 40, 128); ctx.lineTo(jx - 40, 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = v.fg; ctx.fillRect(jx - 4, 84, 8, 26); ctx.fillRect(jx - 4, 114, 8, 8);
    ctx.fillStyle = v.fg; ctx.font = '700 13px ' + F_LBL; ctx.fillText('.PKL', jx, 326 - 150 + 8);
    ctx.textAlign = 'left';
  };
  SCENES.aidef = function (ctx, v, r) {
    // a code listing, one line flagged, a bug under the lens
    ctx.fillStyle = v.fg; ctx.globalAlpha = 0.5;
    for (var n = 0; n < 15; n++) ctx.fillRect(14, 22 + n * 26, 14, 8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = v.acc; ctx.globalAlpha = 0.85; ctx.fillRect(0, 18 + 7 * 26, 400, 18); ctx.globalAlpha = 1;
    var rr = rng(7);
    for (var i = 0; i < 15; i++) {
      var ind = Math.floor(rr() * 3) * 22, len = 60 + rr() * 220;
      ctx.fillStyle = v.fg; ctx.fillRect(44 + ind, 22 + i * 26, len, 8);
    }
    // the bug
    var bx = 250, by = 207;
    ctx.save(); ctx.translate(bx, by);
    ctx.strokeStyle = v.fg; ctx.lineWidth = 4;
    for (var l = -1; l <= 1; l++) { ctx.beginPath(); ctx.moveTo(-14, l * 12); ctx.lineTo(-34, l * 16 - 6); ctx.moveTo(14, l * 12); ctx.lineTo(34, l * 16 - 6); ctx.stroke(); }
    ctx.fillStyle = v.fg; ctx.beginPath(); ctx.ellipse(0, 4, 17, 24, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -24, 10, 0, 7); ctx.fill();
    ctx.restore();
    // the lens
    ctx.strokeStyle = v.fg; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(bx, by, 74, 0, 7); ctx.stroke();
    ctx.strokeStyle = v.acc; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, 74, 0, 7); ctx.stroke();
    ctx.strokeStyle = v.fg; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx + 56, by + 56); ctx.lineTo(bx + 130, by + 140); ctx.stroke(); ctx.lineCap = 'butt';
  };
  SCENES.evals = function (ctx, v, r) {
    // a leaderboard of bars, with a gauge
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1; ctx.globalAlpha = 0.35;
    for (var g = 0; g < 6; g++) { ctx.beginPath(); ctx.moveTo(20, 380 - g * 56); ctx.lineTo(380, 380 - g * 56); ctx.stroke(); }
    ctx.globalAlpha = 1;
    var hs = [0.42, 0.66, 0.35, 0.88, 0.55, 0.74], top = 3;
    hs.forEach(function (h, i) {
      ctx.fillStyle = i === top ? v.acc : v.fg;
      ctx.fillRect(36 + i * 56, 380 - h * 300, 38, h * 300);
    });
    ctx.fillStyle = v.fg; ctx.fillRect(16, 380, 368, 4);
    // marks under the bars
    ctx.lineWidth = 4;
    hs.forEach(function (h, i) {
      var x = 55 + i * 56, y = 404;
      ctx.strokeStyle = h > 0.5 ? v.fg : v.acc; ctx.beginPath();
      if (h > 0.5) { ctx.moveTo(x - 9, y); ctx.lineTo(x - 2, y + 7); ctx.lineTo(x + 10, y - 8); }
      else { ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8); ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8); }
      ctx.stroke();
    });
    // gauge
    var gx = 300, gy = 96;
    ctx.strokeStyle = v.fg; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(gx, gy, 62, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = v.acc; ctx.beginPath(); ctx.arc(gx, gy, 62, Math.PI, Math.PI * 1.72); ctx.stroke();
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(-Math.PI * 0.28);
    ctx.fillStyle = v.fg; ctx.fillRect(-3, -54, 6, 54); ctx.restore();
    ctx.fillStyle = v.fg; ctx.beginPath(); ctx.arc(gx, gy, 10, 0, 7); ctx.fill();
  };


  // A canvas keeps its pixels until the browser collects it, and phones are slow to: with a
  // few hundred books drawn, that alone can run a phone out of memory. So each canvas gives
  // its pixels back as soon as its picture has been taken.
  function freeCanvas(canvas) { try { canvas.width = 0; canvas.height = 0; } catch (e) {} }
  function toURL(canvas) {
    return new Promise(function (res, rej) {
      var data = function () {
        var u;
        try { u = canvas.toDataURL('image/jpeg', 0.9); } catch (e) { freeCanvas(canvas); rej(e); return; }
        freeCanvas(canvas); res(u);
      };
      try {
        if (canvas.toBlob) canvas.toBlob(function (b) { if (b) { freeCanvas(canvas); res(URL.createObjectURL(b)); } else data(); }, 'image/jpeg', 0.9);
        else data();
      } catch (e) { freeCanvas(canvas); rej(e); }
    });
  }

  /* ---- project logos ---- */
  var LOGO_DIR = '/logos/', PLATE = '#F4EFE6', PLATE_DARK = '#17120F', logoCache = {};
  // The built site gives each logo a short mark of its contents. Asking for the file with that mark
  // lets a browser keep it for a year and still fetch the new one the day the logo changes.
  var LOGO_V = window.HS_LOGO_V || {};
  function logoURL(f) { return LOGO_DIR + f + (typeof LOGO_V[f] === 'string' ? '?v=' + LOGO_V[f] : ''); }
  // Reads a small copy of the logo to pick its plate: a logo with its own solid
  // background keeps that colour around it, a light logo sits on a dark plate.
  function plateFor(img, w, h) {
    var s = 40 / Math.max(w, h), cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var x = c.getContext('2d'); x.drawImage(img, 0, 0, cw, ch);
    var d = x.getImageData(0, 0, cw, ch).data;
    c.width = 0; c.height = 0;
    var corners = [0, (cw - 1) * 4, (ch - 1) * cw * 4, ((ch - 1) * cw + cw - 1) * 4];
    if (corners.every(function (i) { return d[i + 3] > 245; })) {
      return { bg: 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')', pad: 0.05 };
    }
    var sum = 0, n = 0;
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; }
    return { bg: n && sum / n / 255 > 0.72 ? PLATE_DARK : PLATE, pad: 0.12 };
  }
  function logoFor(tool) {
    var f = tool && tool.logo;
    if (!f || !/^[a-z0-9-]+\.(png|svg|webp)$/.test(f)) return Promise.resolve(null);
    if (!logoCache[f]) logoCache[f] = new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) return res(null);
        try { res({ img: img, w: w, h: h, a: w / h, plate: plateFor(img, w, h) }); } catch (e) { res(null); }
      };
      img.onerror = function () { res(null); };
      setTimeout(function () { res(null); }, 9000);
      img.src = logoURL(f);
    });
    return logoCache[f];
  }
  // Lets go of a tool's logo. A phone does this once the book is drawn, so it never holds every
  // logo of the library unpacked at once. Whoever already has the logo keeps it until they are
  // done, and it is loaded again the next time it is asked for.
  function releaseLogo(tool) {
    var f = tool && tool.logo;
    if (f && Object.prototype.hasOwnProperty.call(logoCache, f)) delete logoCache[f];
  }
  // A plate centred on (cx, cy) inside maxW x maxH, holding the logo; rot turns
  // the logo to read top to bottom, like a spine title.
  function drawLogo(ctx, L, cx, cy, maxW, maxH, v, rot) {
    var lw = rot ? L.h : L.w, lh = rot ? L.w : L.h;
    var p = Math.round(Math.min(maxW, maxH) * L.plate.pad) + 2;
    var s = Math.min((maxW - 2 * p) / lw, (maxH - 2 * p) / lh);
    var dw = lw * s, dh = lh * s, pw = dw + 2 * p, ph = dh + 2 * p;
    var x = cx - pw / 2, y = cy - ph / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 3, y + 3, pw, ph);
    ctx.fillStyle = L.plate.bg; ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, pw + 1, ph + 1);
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(Math.PI / 2);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(L.img, -L.w * s / 2, -L.h * s / 2, L.w * s, L.h * s);
    ctx.restore();
  }
  // Draws with the logo; if the browser won't export a canvas that holds it,
  // draws the book again with its drawn art.
  function withLogo(tool, k, draw) {
    return logoFor(tool).then(function (L) {
      if (!L) return toURL(draw(tool, k, null));
      return toURL(draw(tool, k, L)).catch(function () { return toURL(draw(tool, k, null)); });
    });
  }
  var WIDE = 2.2;

  function spine(tool, k) { return withLogo(tool, k, drawSpine); }
  function cover(tool, k) { return withLogo(tool, k, drawCover); }
  // Draws one face now, with a logo already loaded (or none), and exports it;
  // lets the shelf draw many books in short slices and show them together.
  function render(tool, kind, k, L) {
    var draw = kind === 'cover' ? drawCover : drawSpine;
    if (!L) return toURL(draw(tool, k, null));
    return toURL(draw(tool, k, L)).catch(function () { return toURL(draw(tool, k, null)); });
  }

  function drawSpine(tool, k, L) {
    k = k || 1.6;
    var v = variantFor(tool), W = SPINE.w, H = SPINE.h, r = rng(hash(tool.id + ':s'));
    var cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    var ctx = cv.getContext('2d'); ctx.scale(k, k);
    ctx.fillStyle = v.bg; ctx.fillRect(0, 0, W, H);
    // spine curvature
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(0.18, 'rgba(255,255,255,0.05)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var wide = L && L.a >= WIDE;
    if (L && !wide) drawLogo(ctx, L, W / 2, 52, 80, 82, v, false);
    else motif(ctx, tool.c, W / 2, 54, 66, v);
    ctx.fillStyle = v.fg; ctx.fillRect(12, 100, W - 24, 1.6); ctx.fillRect(12, 104, W - 24, 0.8);
    // title, reading top to bottom
    var title = String(tool.n || '').toUpperCase(), TL = tool.new ? 248 : 280;
    if (wide) {
      // a wide logo already spells the name, so it takes the title's place
      drawLogo(ctx, L, W / 2, 114 + TL / 2, 78, TL, v, true);
      title = '';
    }
    if (title) {
    ctx.save(); ctx.translate(W / 2, 114); ctx.rotate(Math.PI / 2);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; setLS(ctx, 1);
    var size = fitFont(ctx, title, F_TITLE, '700', TL, 50, 12), parts = [title];
    if (size < 30 && title.indexOf(' ') > 0) {
      var words = title.split(' '), best = null;
      for (var i = 1; i < words.length; i++) {
        var a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        ctx.font = '700 40px ' + F_TITLE;
        var m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
        if (!best || m < best.m) best = { a: a, b: b, m: m };
      }
      parts = [best.a, best.b];
      size = Math.min(36, 40 * TL / best.m);
    }
    var off = parts.length > 1 ? [-size * 0.52, size * 0.52] : [0];
    parts.forEach(function (p, idx) {
      ctx.font = '700 ' + size + 'px ' + F_TITLE;
      ctx.fillStyle = v.acc; ctx.globalAlpha = 0.45; ctx.fillText(p, TL / 2 + 1.4, off[idx] - 1.2);
      ctx.globalAlpha = 1; ctx.fillStyle = v.fg; ctx.fillText(p, TL / 2, off[idx]);
    });
    ctx.restore();
    }
    // a small tag for books added in the latest round
    if (tool.new) newTag(ctx, W / 2, 380, v, catOf(tool), 1);
    // the shelf's three-letter code, stacked
    var cat = catOf(tool);
    ctx.fillStyle = v.fg; ctx.fillRect(12, 402, W - 24, 0.8);
    ctx.font = '700 16px ' + F_LBL; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = v.acc === CREAM ? v.fg : v.acc;
    Array.from(String(cat.code || '').slice(0, 3)).forEach(function (ch, i) { ctx.fillText(ch, W / 2, 412 + i * 20); });
    // licence badge
    var lic = licShort(tool.lic);
    ctx.font = '600 10.5px ' + F_LBL; setLS(ctx, 1.2);
    var bw = Math.min(W - 16, ctx.measureText(lic).width + 14);
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1; ctx.strokeRect(W / 2 - bw / 2, 482, bw, 22);
    ctx.fillStyle = v.fg; ctx.textBaseline = 'middle'; ctx.fillText(lic, W / 2 + 0.6, 493.5);
    setLS(ctx, 0);
    wear(ctx, W, H, v, r, k);
    return cv;
  }

  // the New mark: a filled tag in the section's colour with cream letters
  function newTag(ctx, cx, cy, v, cat, sc) {
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(sc, sc);
    var fill = cat.s === 'ai' ? BLUE : RED;
    if (v.bg === fill) fill = INK;
    ctx.font = '700 12px ' + F_LBL; setLS(ctx, 2);
    var w = ctx.measureText('NEW').width + 16, h = 22;
    ctx.fillStyle = fill; rrect(ctx, -w / 2, -h / 2, w, h, 3); ctx.fill();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 1; rrect(ctx, -w / 2 + 2.5, -h / 2 + 2.5, w - 5, h - 5, 2); ctx.stroke();
    ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NEW', 1, 0.8);
    setLS(ctx, 0);
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…'; }
    return lines;
  }

  function drawCover(tool, k, L) {
    k = k || 0.9;
    var v = variantFor(tool), W = COVER.w, H = COVER.h, r = rng(hash(tool.id + ':c'));
    var cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    var ctx = cv.getContext('2d'); ctx.scale(k, k);
    ctx.fillStyle = v.bg; ctx.fillRect(0, 0, W, H);
    var cat = catOf(tool);
    // frame
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1.6; ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.lineWidth = 0.7; ctx.strokeRect(28, 28, W - 56, H - 56);
    // top line
    ctx.fillStyle = v.fg; ctx.font = '600 11px ' + F_LBL; setLS(ctx, 2); ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText('NO. ' + ('0' + ((tool._i || 0) + 1)).slice(-2), 46, 56);
    ctx.textAlign = 'center'; ctx.fillText(cat.s === 'ai' ? 'ROOT SHELF / AI' : 'ROOT SHELF', W / 2, 56);
    ctx.textAlign = 'right'; ctx.fillText(String(cat.code || ''), W - 46, 56); setLS(ctx, 0);
    ctx.fillRect(46, 74, W - 92, 1);
    // title
    var title = String(tool.n || '').toUpperCase(), maxW = W - 96;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; setLS(ctx, 0.5);
    var size = fitFont(ctx, title, F_TITLE, '700', maxW, 104, 20), lines = [title];
    if (size < 56 && title.indexOf(' ') > 0) {
      ctx.font = '700 100px ' + F_TITLE;
      lines = wrapLines(ctx, title, maxW * 100 / 84, 2);
      var mw = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; }));
      size = Math.min(64, 100 * maxW / mw);
    }
    var lh = size * 0.94, ty = lines.length > 1 ? 157 - size * 0.09 : 157 + size * 0.35;
    lines.forEach(function (l, i) {
      ctx.font = '700 ' + size + 'px ' + F_TITLE;
      ctx.fillStyle = v.acc; ctx.globalAlpha = 0.5; ctx.fillText(l, W / 2 + 2, ty + i * lh - 1.5);
      ctx.globalAlpha = 1; ctx.fillStyle = v.fg; ctx.fillText(l, W / 2, ty + i * lh);
    });
    setLS(ctx, 0);
    // scene
    var sy = 236;
    ctx.save();
    ctx.beginPath(); ctx.rect(37, sy, 400, 420); ctx.clip();
    ctx.translate(37, sy);
    if (L) {
      // the project's logo fills the middle of the cover: the panel takes the
      // logo's own background colour, and the logo is drawn as large as it fits
      ctx.fillStyle = L.plate.bg; ctx.fillRect(0, 0, 400, 420);
      var lp = L.plate.pad > 0.06 ? 30 : 12;
      var ls = Math.min((400 - 2 * lp) / L.w, (420 - 2 * lp) / L.h);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(L.img, 200 - L.w * ls / 2, 210 - L.h * ls / 2, L.w * ls, L.h * ls);
    } else {
      ctx.fillStyle = v.bg2; ctx.fillRect(0, 0, 400, 420);
      (SCENES[tool.c] || SCENES.def)(ctx, v, r);
    }
    ctx.restore();
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1.2; ctx.strokeRect(37, sy, 400, 420);
    if (tool.new) {
      ctx.save(); ctx.translate(96, sy + 36); ctx.rotate(-0.16);
      newTag(ctx, 0, 0, v, cat, 1.7);
      ctx.restore();
    }
    if (tool.sub) {
      ctx.save(); ctx.translate(372, sy + 40); ctx.rotate(0.18);
      ctx.fillStyle = v.paper === INK ? (cat.s === 'ai' ? BLUE : RED) : v.paper; ctx.fillRect(-58, -15, 116, 30);
      ctx.fillStyle = v.paper === INK ? CREAM : (v.name === 'red' ? INK : INK); ctx.font = '600 11px ' + F_LBL; setLS(ctx, 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SUBMITTED', 0, 1); ctx.restore(); setLS(ctx, 0);
    }
    // tagline
    ctx.fillStyle = v.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '500 20px ' + F_TAG;
    var tag = '> ' + (tool.t || cat.name);
    var tl = wrapLines(ctx, tag, 390, 2);
    tl.forEach(function (l, i) { ctx.fillText(l, W / 2, 706 + i * 30 - (tl.length - 1) * 12); });
    // bottom line
    ctx.fillRect(46, 762, W - 92, 1);
    ctx.font = '600 11px ' + F_LBL; setLS(ctx, 2); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(String(tool.lang || cat.name || '').toUpperCase(), 46, 792);
    var lic = licShort(tool.lic);
    var bw = ctx.measureText(lic).width + 18;
    ctx.strokeStyle = v.fg; ctx.lineWidth = 1; ctx.strokeRect(W - 46 - bw, 781, bw, 22);
    ctx.textAlign = 'center'; ctx.fillText(lic, W - 46 - bw / 2 + 1, 792.5);
    setLS(ctx, 0);
    // a crease near the hinge
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(12, 0, 1.5, H);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(14, 0, 2, H);
    wear(ctx, W, H, v, r, k);
    return cv;
  }

  window.HSArt = {
    variant: variantFor,
    licShort: licShort,
    spine: spine,
    cover: cover,
    logo: logoFor,
    release: releaseLogo,
    render: render,
    SPINE: SPINE,
    COVER: COVER
  };
})();
