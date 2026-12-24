// Root Shelf mark art, drawn by hand as SVG. Used by build.js only, which writes the drawings into the page.
// mark(prefix, opt): the logo, a plain red >_ prompt on a black rounded square. opt.simple draws it a little larger
//   and heavier, for the tab icon; opt.extra replaces the width and height attributes.
// hero(prefix, opt): the same >_ drawn large for the entrance sentence, flat, with no glow.
//   Class hooks: hh-gt (the >), hh-cur (the _, which blinks like a cursor).
(function () {
  function f(n) { return Math.round(n * 100) / 100; }

  /* ---------------- the mark: a plain red >_ prompt on a black rounded square ---------------- */
  // drawn like "> _" typed in a clean monospace font: a thin chevron with a sharp point and square ends, a space,
  // then an underscore on the baseline. Filled shapes, so it looks the same in every browser.
  // k scales the drawing about the middle of the square; it returns the > and the _ as two paths.
  function promptGlyph(w, k) {
    k = k || 1;
    var h = w / 2, ax = 22, px = 44, ay = 33, by = 100 - ay, cy = 50;
    var a = Math.atan2(cy - ay, px - ax), s = Math.sin(a), c = Math.cos(a), m = h / s;
    var sc = function (p) { return f(50 + (p[0] - 50) * k) + ' ' + f(50 + (p[1] - 50) * k); };
    var gt = [[ax + h * s, ay - h * c], [px + m, cy], [ax + h * s, by + h * c], [ax - h * s, by - h * c], [px - m, cy], [ax - h * s, ay + h * c]];
    var us = [[57, 67 - h], [79, 67 - h], [79, 67 + h], [57, 67 + h]];
    var d = function (pts) { return 'M ' + pts.map(sc).join(' L ') + ' Z'; };
    return { gt: d(gt), us: d(us) };
  }
  function mark(p, opt) {
    opt = opt || {};
    var g = opt.simple ? promptGlyph(9, 1.12) : promptGlyph(7);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"' + (opt.extra || ' width="100%" height="100%"') + ' aria-hidden="true" focusable="false">' +
      '<rect x="1" y="1" width="98" height="98" rx="22" fill="#121110" stroke="#2C2926" stroke-width="2"/>' +
      '<path d="' + g.gt + ' ' + g.us + '" fill="#E0402F"/></svg>';
  }

  /* ---------------- the entrance: the same >_ drawn large and flat, the _ blinking like a cursor ---------------- */
  function hero(p, opt) {
    opt = opt || {};
    var g = promptGlyph(6);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 0 84 100"' + (opt.extra || ' width="100%" height="100%"') + ' aria-hidden="true" focusable="false">' +
      '<path class="hh-gt" d="' + g.gt + '" fill="#E0402F"/>' +
      '<path class="hh-cur" d="' + g.us + '" fill="#E0402F"/></svg>';
  }

  var out = { mark: mark, hero: hero };
  if (typeof module !== 'undefined') module.exports = out; else window.HSMarks = out;
})();
