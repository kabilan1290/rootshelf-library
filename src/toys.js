/* Root Shelf toys: small desk toys that sit on top of each wooden shelf. All
   drawn here as simple shapes, original to this page.

   Each toy is 100 units tall and w units wide, and stands on y = 98. Solid
   colours are shaded like soft vinyl (lighter at the top left, darker at the
   bottom right), each solid part gets a thin darker rim, and every toy gets a
   dark outline round its silhouette, drawn as a stroked copy of its shapes
   underneath. Classes starting tk- carry
   the idle motion set in page.html (off under reduced motion): each toy moves in
   its own way, its parts on their own beats, and the shadow follows a hop. */
(function () {
  var INK = '#16141A', RED = '#E0402F', RED2 = '#B52A1C', BLUE = '#5468FF', BLUE2 = '#3346D6',
      GREY = '#AEA9A2', LIGHT = '#ECE9E4', DARK = '#2C2A2E', YEL = '#FFC531', ORA = '#F28C28',
      GRN = '#43B05A', GRN2 = '#2C7A38', WHITE = '#FFFFFF', OUT = '#30201C', OW = 2.2, TINT = '#22142B';

  // fills: a colour string, or a gradient {k: 'r' | 'l', u: user units?, a: [...], s: [[offset, colour, opacity]]}
  function rad(a, s, u) { return { k: 'r', a: a, s: s, u: u }; }
  function lin(a, s, u) { return { k: 'l', a: a, s: s, u: u }; }
  var SHADOW = rad([0.5, 0.5, 0.5], [[0, '#3C2410', 0.42], [0.5, '#3C2410', 0.17], [1, '#3C2410', 0]]);

  function E(cx, cy, rx, ry, fill, o) { return opt({ t: 'ellipse', cx: cx, cy: cy, rx: rx, ry: ry, fill: fill }, o); }
  function C(cx, cy, r, fill, o) { return opt({ t: 'circle', cx: cx, cy: cy, r: r, fill: fill }, o); }
  function R(x, y, w, h, r, fill, o) { return opt({ t: 'rect', x: x, y: y, w: w, h: h, r: r, fill: fill }, o); }
  function P(d, fill, stroke, sw, o) { return opt({ t: 'path', d: d, fill: fill || 'none', stroke: stroke, sw: sw }, o); }
  function L(x1, y1, x2, y2, stroke, sw, o) { return opt({ t: 'line', x1: x1, y1: y1, x2: x2, y2: y2, stroke: stroke, sw: sw }, o); }
  function G(cls, origin, c, o) { return opt({ t: 'g', cls: cls, origin: origin, c: c }, o); }
  // o: { flat: no shading, nr: no rim, no: leave out of the outline, ol: outline even though see-through, transform, clip, op: opacity }
  function opt(p, o) { if (o) for (var k in o) p[k] = o[k]; return p; }
  function shadow(cx, rx) { return E(cx, 96.6, rx, 4.2, SHADOW, { no: 1 }); }

  // V(x, y): turn a point in the toy's own units into a transform origin. Groups given one turn about that exact
  // point (transform-box: view-box), so a part and its outline copy always move together.
  function V(x, y) { return { vb: [x, y] }; }
  function M(a, b) { var o = {}; [a, b].forEach(function (q) { if (q) for (var k in q) o[k] = q[k]; }); return o; }

  var TOYS = {
    // a little robot that breathes, tilts its head, looks about and waves now and then
    robot: { w: 80, scale: 0.97, c: [
      G('tk-r-sh', null, [shadow(40, 30)], M(V(40, 96.6), { no: 1 })),
      G('tk-r-body', null, [
        R(28.5, 79, 8.5, 12, 3, GREY), R(43, 79, 8.5, 12, 3, GREY),
        P('M21.5 97 Q21.5 88.5 30 88.5 L36 88.5 Q39 88.5 39 92 L39 97 Z', DARK),
        P('M58.5 97 Q58.5 88.5 50 88.5 L44 88.5 Q41 88.5 41 92 L41 97 Z', DARK),
        E(28.5, 91.2, 4, 1, 'rgba(255,255,255,.24)'), E(51.5, 91.2, 4, 1, 'rgba(255,255,255,.24)'),
        G('tk-r-arm', null, [
          R(6.5, 52, 9, 23, 4.5, GREY), R(6.5, 62.5, 9, 2.6, 0, 'rgba(30,20,40,.2)'),
          C(11, 78.5, 5.6, DARK), C(9.3, 76.7, 1.4, 'rgba(255,255,255,.3)')
        ], V(11, 55.5)),
        G('tk-wave', null, [
          R(64.5, 52, 9, 23, 4.5, GREY), R(64.5, 62.5, 9, 2.6, 0, 'rgba(30,20,40,.2)'),
          C(69, 78.5, 5.6, DARK), C(67.3, 76.7, 1.4, 'rgba(255,255,255,.3)')
        ], V(69, 55.5)),
        R(19, 49, 42, 33, 12, BLUE),
        P('M23.5 62 Q23 53.5 31.5 53', null, 'rgba(255,255,255,.5)', 2),
        R(27, 56.5, 26, 13.5, 4.5, '#F4F2EE'),
        G('tk-led1', null, [C(33.5, 63.2, 2.5, RED)]), G('tk-led2', null, [C(40, 63.2, 2.5, GRN)]), G('tk-led3', null, [C(46.5, 63.2, 2.5, YEL)]),
        R(31, 73.6, 18, 2.2, 1.1, 'rgba(10,10,60,.3)'),
        R(34.5, 44, 11, 7, 2, GREY),
        G('tk-r-head', null, [
          R(7.5, 22.5, 8, 15, 4, RED), R(64.5, 22.5, 8, 15, 4, RED),
          R(12, 12.5, 56, 35, 13, LIGHT),
          R(18.5, 19, 43, 22, 9, INK),
          G('tk-r-look', null, [
            G('tk-blink', null, [
              E(31.5, 29.5, 4.6, 5.2, '#9AAAFF'), E(48.5, 29.5, 4.6, 5.2, '#9AAAFF'),
              C(30, 27.6, 1.6, WHITE, { flat: 1 }), C(47, 27.6, 1.6, WHITE, { flat: 1 })
            ], V(40, 29.5))
          ], V(40, 29.5)),
          P('M36 36 Q40 39.4 44 36', null, '#9AAAFF', 1.9),
          E(25.5, 35.6, 2.8, 1.6, 'rgba(255,120,150,.6)'), E(54.5, 35.6, 2.8, 1.6, 'rgba(255,120,150,.6)'),
          P('M22.5 26 Q22.5 22.5 26.5 22.5 L35 22.5', null, 'rgba(255,255,255,.2)', 1.8),
          P('M16.8 25 Q16.8 16.8 25.5 16.8 L34 16.8', null, 'rgba(255,255,255,.9)', 2.2),
          G('tk-r-ant', null, [L(40, 12.5, 40, 6.5, DARK, 2.4), G('tk-beacon', null, [C(40, 4.6, 4.2, RED)])], V(40, 12.5))
        ], V(40, 47))
      ], V(40, 98))
    ] },
    // a rubber duck that rocks as if on water, nods and flaps a wing now and then
    duck: { w: 98, scale: 0.86, c: [
      G('tk-d-sh', null, [shadow(48, 38)], M(V(48, 96.6), { no: 1 })),
      G('tk-d-body', null, [
        P('M14 68 Q2 48 15 51 Q23 56 28 66 Z', YEL),
        E(48, 75, 38, 21, YEL),
        E(48, 88.5, 30, 6, 'rgba(206,122,0,.26)'),
        G('tk-d-wing', null, [
          P('M36 70 Q52 59 67 72 Q54 85 36 70 Z', '#F6B21F'),
          P('M47 74.5 Q54 77 61 73.5', null, '#D58F0C', 1.3)
        ], V(63, 71)),
        E(30, 64, 10, 3.4, 'rgba(255,255,255,.45)', { transform: 'rotate(-12 30 64)' }),
        G('tk-d-head', null, [
          P('M60.5 23.5 Q59 15 66.5 16.2 Q63.6 19 65.2 23 Z', YEL),
          C(64, 42, 20, YEL),
          E(56.5, 30.5, 7.5, 3.6, 'rgba(255,255,255,.6)', { transform: 'rotate(-24 56.5 30.5)' }),
          P('M79 45.5 Q87 47.5 92.5 45 Q90 51.6 80 51 Z', '#DE6F17'),
          P('M80 38.5 Q92 35 95.5 42.5 Q89 46.6 78.5 46 Z', ORA),
          P('M83 40.4 Q88 38.4 92 40.6', null, 'rgba(255,255,255,.5)', 1.3),
          G('tk-blink', null, [E(69, 37, 4, 4.7, INK), C(70.4, 35.3, 1.5, WHITE, { flat: 1 }), C(67.8, 39, 0.8, 'rgba(255,255,255,.7)')], V(69, 37)),
          E(61.5, 49, 4.2, 2.6, 'rgba(255,120,60,.42)')
        ], V(60, 60))
      ], V(48, 96))
    ] },
    // a padlock with a brass plate that springs open, tips its shackle, snaps shut and shakes
    padlock: { w: 64, scale: 0.88, c: [
      shadow(32, 27),
      G('tk-l-all', null, [
        G('tk-unlock', null, [
          P('M17 48 L17 28 Q17 9 32 9 Q47 9 47 28 L47 62', null, GREY, 7.5),
          P('M15.6 40 L15.6 28 Q15.6 11.5 29 9.4', null, 'rgba(255,255,255,.6)', 1.8),
          P('M49.4 30 L49.4 46', null, 'rgba(40,30,40,.22)', 1.8)
        ], V(47, 44)),
        R(7, 42, 50, 53, 11, RED),
        R(9.5, 82, 45, 10.5, 8, 'rgba(90,0,0,.1)'),
        P('M12.5 58 Q12.5 47.5 22 47.5 L31 47.5', null, 'rgba(255,255,255,.55)', 2.2),
        C(32, 68, 11, YEL),
        C(32, 68, 8.4, 'rgba(160,90,0,.2)'),
        C(32, 65, 3.7, INK),
        P('M30 67 L34 67 L35.3 75 L28.7 75 Z', INK),
        C(13.5, 88.5, 1.5, 'rgba(60,0,0,.35)'), C(50.5, 88.5, 1.5, 'rgba(60,0,0,.35)')
      ], V(32, 96))
    ] },
    // a cactus with a face that sways, waves its arms and wiggles its flower
    cactus: { w: 64, scale: 0.97, c: [
      shadow(32, 25),
      G('tk-c-sway', null, [
        G('tk-c-arml', null, [P('M24 54 Q14 54 14.5 40', null, GRN, 9), P('M12.6 47 L12.7 41', null, 'rgba(255,255,255,.3)', 1.6)], V(24, 54)),
        G('tk-c-armr', null, [P('M40 46 Q50 46 49.5 33', null, GRN, 9), P('M47.6 40 L47.7 34', null, 'rgba(255,255,255,.3)', 1.6)], V(40, 46)),
        R(22.5, 17, 19, 57, 9.5, GRN),
        L(28.6, 25, 28.6, 38, GRN2, 1.1, { op: 0.6 }), L(35.4, 25, 35.4, 38, GRN2, 1.1, { op: 0.6 }),
        L(28.6, 55, 28.6, 68, GRN2, 1.1, { op: 0.6 }), L(35.4, 55, 35.4, 68, GRN2, 1.1, { op: 0.6 }),
        R(24.8, 22, 2.4, 18, 1.2, 'rgba(255,255,255,.34)'),
        L(32.8, 30, 31.2, 29, '#F1F8E6', 1.1, { no: 1 }), L(38.4, 41, 40, 40, '#F1F8E6', 1.1, { no: 1 }), L(26, 58, 24.4, 57, '#F1F8E6', 1.1, { no: 1 }),
        L(38.4, 63, 40, 62, '#F1F8E6', 1.1, { no: 1 }), L(32, 60.5, 33.6, 59.5, '#F1F8E6', 1.1, { no: 1 }),
        G('tk-blink', null, [C(28, 45, 1.9, INK, { flat: 1 }), C(36, 45, 1.9, INK, { flat: 1 }), C(28.6, 44.3, 0.6, WHITE, { flat: 1 }), C(36.6, 44.3, 0.6, WHITE, { flat: 1 })], V(32, 45)),
        P('M29.6 49 Q32 51.4 34.4 49', null, INK, 1.4),
        E(25.6, 48.8, 1.9, 1.2, 'rgba(255,110,120,.55)'), E(38.4, 48.8, 1.9, 1.2, 'rgba(255,110,120,.55)'),
        G('tk-c-flower', null, [
          C(32, 10, 3.4, '#FF7AA8'), C(36.3, 13.1, 3.4, '#FF7AA8'), C(34.6, 18.1, 3.4, '#FF7AA8'), C(29.4, 18.1, 3.4, '#FF7AA8'), C(27.7, 13.1, 3.4, '#FF7AA8'),
          C(32, 14.5, 2.4, YEL)
        ], V(32, 14.5))
      ], V(32, 72)),
      P('M12.5 73 L51.5 73 L48.2 94 Q47.7 97 44.7 97 L19.3 97 Q16.3 97 15.8 94 Z', '#C9663C'),
      P('M17 86 L21 82.5 L25 86 L29 82.5 L33 86 L37 82.5 L41 86 L45 82.5 L47 84.2', null, 'rgba(255,236,214,.55)', 1.6),
      R(9, 64.5, 46, 10.5, 3.5, '#DD7A4E'),
      R(12.5, 66.6, 20, 2, 1, 'rgba(255,255,255,.4)')
    ] },
    // a terminal that types, scans its screen and lights its keys
    terminal: { w: 88, scale: 1, c: [
      shadow(44, 38),
      P('M32 70 L56 70 L59 83 L29 83 Z', '#D3C9B5'),
      R(6, 84, 76, 12.5, 4, '#E0D8C7'),
      R(11, 86.7, 66, 2.6, 1.2, '#B9AE99', { flat: 1 }), R(11, 90.9, 66, 2.6, 1.2, '#B9AE99', { flat: 1 }),
      G('tk-key1', null, [R(17, 86.7, 7, 2.6, 1.2, '#FFFFFF', { flat: 1, no: 1 })], { no: 1 }),
      G('tk-key2', null, [R(42, 90.9, 7, 2.6, 1.2, '#FFFFFF', { flat: 1, no: 1 })], { no: 1 }),
      G('tk-key3', null, [R(57, 86.7, 7, 2.6, 1.2, '#FFFFFF', { flat: 1, no: 1 })], { no: 1 }),
      G('tk-key4', null, [R(29, 90.9, 7, 2.6, 1.2, '#FFFFFF', { flat: 1, no: 1 })], { no: 1 }),
      R(6, 6, 76, 66, 11, '#EFE8DA'),
      R(12, 11.5, 64, 49, 8, '#D8CEBB'),
      R(15, 14.5, 58, 43, 6, rad([0.45, 0.4, 0.8], [[0, '#1F2D27'], [1, '#0D1012']]), { ol: 1 }),
      R(21, 21.5, 20, 3, 1.5, '#43D46E', { flat: 1 }), R(21, 28, 33, 3, 1.5, '#43D46E', { flat: 1 }),
      G('tk-type', null, [R(21, 34.5, 17, 3, 1.5, '#43D46E', { flat: 1 })], V(21, 36)),
      P('M21 42.4 L25.6 45.2 L21 48', null, '#43D46E', 2),
      G('tk-cursor', null, [R(29, 42.8, 6.5, 4.8, 0.6, '#43D46E', { flat: 1 })]),
      G('', null, [G('tk-t-scan', null, [R(15, 10, 58, 4.5, 0, 'rgba(67,212,110,.14)', { flat: 1 })])], { clip: 'M15 14.5 L73 14.5 L73 57.5 L15 57.5 Z', no: 1 }),
      P('M19.5 21 Q19.5 18.5 22 18.5 L44 18.5', null, 'rgba(255,255,255,.16)', 2),
      P('M10.5 22 Q10.5 10 21 10 L36 10', null, 'rgba(255,255,255,.85)', 2.2),
      R(14, 63.8, 8.5, 4.2, 1.2, INK, { flat: 1 }),
      R(44, 64.6, 20, 2.6, 1.3, '#B9AE99', { flat: 1 }),
      G('tk-led1', null, [C(73, 65.9, 2.3, RED)])
    ] },
    // a lava lamp whose blobs rise, stretch, split and sink
    lava: { w: 48, scale: 1, c: [
      shadow(24, 19),
      P('M16 20 L32 20 L40 62 Q42 77 32 77 L16 77 Q6 77 8 62 Z', lin([0, 0, 0, 1], [[0, '#FFF6EE'], [1, '#FFC4AC']])),
      G('', null, [
        G('tk-lava1', null, [E(19, 62, 6, 8, RED)], V(19, 62)),
        G('tk-lava2', null, [E(29, 44, 5, 6.5, '#EE5A3A')], V(29, 44)),
        G('tk-lava3', null, [E(22, 72, 3.6, 4.2, '#F0684A')], V(22, 72)),
        E(24, 76, 13.5, 4.4, RED)
      ], { clip: 'M16 20 L32 20 L40 62 Q42 77 32 77 L16 77 Q6 77 8 62 Z' }),
      P('M13.2 61 L17.6 27', null, 'rgba(255,255,255,.85)', 2.4),
      P('M35.4 61 L32.8 44', null, 'rgba(255,255,255,.4)', 1.4),
      P('M18 7 L30 7 Q31 7 31.2 8 L32.6 20 L15.4 20 L16.8 8 Q17 7 18 7 Z', DARK),
      P('M19.6 9.5 L18.6 17.5', null, 'rgba(255,255,255,.26)', 1.6),
      P('M14 77 L34 77 L40 95 Q40.5 97 38.5 97 L9.5 97 Q7.5 97 8 95 Z', DARK),
      R(10.4, 86, 27.2, 2.8, 1.4, BLUE),
      P('M15.5 80 L13.6 84', null, 'rgba(255,255,255,.26)', 1.6)
    ] },
    // a mug with curling steam that gets nudged now and then
    mug: { w: 74, scale: 0.82, c: [
      shadow(33, 28),
      G('tk-steam', null, [P('M22 36 Q17 28 22 21 Q27 14 22 7', null, 'rgba(168,163,155,.75)', 2.6)], M(V(22, 36), { no: 1 })),
      G('tk-steam tk-d2', null, [P('M31 34 Q26 26 31 19 Q36 12 31 5', null, 'rgba(168,163,155,.75)', 2.6)], M(V(31, 34), { no: 1 })),
      G('tk-steam tk-d3', null, [P('M40 36 Q35 28 40 21 Q45 14 40 7', null, 'rgba(168,163,155,.75)', 2.6)], M(V(40, 36), { no: 1 })),
      G('tk-m-mug', null, [
        P('M51 55 Q67 54 67 67.5 Q67 81 51 80', null, BLUE, 6.5),
        P('M55 57.6 Q63.6 58 64 66', null, 'rgba(255,255,255,.4)', 1.4),
        P('M9 43 L53 43 L50.6 90 Q50.2 96 44 96 L18 96 Q11.8 96 11.4 90 Z', BLUE),
        E(31, 43, 22, 4.2, BLUE2), E(31, 43.8, 18.4, 2.9, '#6B3F22'),
        P('M19.5 43.4 Q24 42 30 41.9', null, 'rgba(255,255,255,.4)', 1),
        R(14.4, 50, 3.4, 34, 1.7, 'rgba(255,255,255,.32)'),
        P('M23 62.5 L18 67 L23 71.5', null, WHITE, 2.4), P('M39 62.5 L44 67 L39 71.5', null, WHITE, 2.4), L(33.5, 60, 28.5, 74, WHITE, 2.4),
        P('M12.2 87 Q31 90.5 49.8 87', null, 'rgba(0,0,50,.2)', 2)
      ], V(31, 96))
    ] },
    // a globe that spins and rocks on its stand
    globe: { w: 68, scale: 0.95, c: [
      shadow(34, 24),
      E(34, 94, 17, 4.2, DARK), R(32, 77, 4, 17, 1, DARK),
      E(29, 92.7, 7, 1.1, 'rgba(255,255,255,.22)'),
      G('tk-g-rock', null, [
        C(35, 46, 26, BLUE),
        G('', null, [G('tk-spin', null, [
          P('M15 30 Q20 24 27 27 Q31 31 28 36 Q24 38 25 43 Q29 47 27 54 Q24 61 21 64 Q18 58 19 51 Q14 46 13 39 Q12 33 15 30 Z', '#74CF8B', null, null, { nr: 1 }),
          P('M37 27 Q44 22 52 26 Q57 30 55 36 Q50 40 46 38 Q42 40 39 36 Q36 32 37 27 Z', '#74CF8B', null, null, { nr: 1 }),
          P('M41 46 Q47 43 52 47 Q54 54 50 61 Q46 66 43 61 Q40 53 41 46 Z', '#74CF8B', null, null, { nr: 1 }),
          E(33.5, 60, 2.2, 1.4, '#74CF8B', { nr: 1 }),
          P('M67 30 Q72 24 79 27 Q83 31 80 36 Q76 38 77 43 Q81 47 79 54 Q76 61 73 64 Q70 58 71 51 Q66 46 65 39 Q64 33 67 30 Z', '#74CF8B', null, null, { nr: 1 }),
          P('M89 27 Q96 22 104 26 Q109 30 107 36 Q102 40 98 38 Q94 40 91 36 Q88 32 89 27 Z', '#74CF8B', null, null, { nr: 1 }),
          P('M93 46 Q99 43 104 47 Q106 54 102 61 Q98 66 95 61 Q92 53 93 46 Z', '#74CF8B', null, null, { nr: 1 }),
          E(85.5, 60, 2.2, 1.4, '#74CF8B', { nr: 1 })
        ])], { clip: 'M9 46 Q9 20 35 20 Q61 20 61 46 Q61 72 35 72 Q9 72 9 46 Z' }),
        P('M35 20 Q59 24 61 46 Q59 70 35 72 Q51 62 51 46 Q51 30 35 20 Z', 'rgba(0,0,40,.18)'),
        E(25, 33, 7, 4.2, 'rgba(255,255,255,.45)', { transform: 'rotate(-30 25 33)' }),
        P('M15.5 23.5 Q3 50 21 72 Q31 80.5 43 78.5', null, GREY, 3.2),
        C(15.5, 23.5, 2.5, DARK), C(43, 78.5, 2.3, DARK)
      ], V(34, 78))
    ] },
    // a rocket that stands on its fins, shakes as it fires up, lifts off on a long flame and lands again
    rocket: { w: 54, scale: 1, c: [
      G('tk-k-sh', null, [shadow(27, 21)], M(V(27, 96.6), { no: 1 })),
      G('tk-k-lift', null, [
        G('tk-k-burn', null, [
          G('tk-flame', null, [
            P('M19.5 93 Q27 119 34.5 93 Z', ORA, null, null, { no: 1 }), P('M22 93 Q27 111 32 93 Z', YEL, null, null, { no: 1 }),
            P('M24.4 93 Q27 103 29.6 93 Z', '#FFF3C4', null, null, { no: 1, flat: 1 })
          ], M(V(27, 93), { no: 1 }))
        ], M(V(27, 93), { no: 1 })),
        G('tk-k-rumble', null, [G('', null, [
          P('M18 54 Q7 64 6 83 Q12 77 18.5 77 Z', RED), P('M36 54 Q47 64 48 83 Q42 77 35.5 77 Z', RED),
          P('M21 78 L33 78 L34.5 82.5 L19.5 82.5 Z', DARK),
          P('M27 4 Q41 20 39 52 L36.5 78 L17.5 78 L15 52 Q13 20 27 4 Z', '#F1EEEA'),
          P('M27 4 Q35.6 13 37.6 25 Q27 28.5 16.4 25 Q18.4 13 27 4 Z', RED),
          P('M15.3 55.5 Q27 58.5 38.7 55.5 L38.2 60.5 Q27 63.5 15.8 60.5 Z', RED2),
          C(27, 40, 9.2, GREY), C(27, 40, 6.8, '#59B6F2'), C(24.8, 37.8, 2.2, 'rgba(255,255,255,.85)'),
          P('M20.6 28 Q19.2 44 21 53', null, 'rgba(255,255,255,.75)', 2.2),
          P('M23 9.5 Q20.6 13.5 19.8 19', null, 'rgba(255,255,255,.5)', 1.8),
          L(27, 66, 27, 81.5, RED2, 3.2)
        ], { transform: 'translate(-4.4 -0.7) scale(1.163)' })], V(27, 96))
      ], V(27, 97))
    ] }
  };

  // three toys per shelf
  var SETS = {
    recon: ['padlock', 'terminal', 'mug'], web: ['duck', 'cactus', 'globe'], exploit: ['rocket', 'robot', 'lava'],
    pass: ['padlock', 'mug', 'robot'], net: ['duck', 'globe', 'terminal'], rev: ['lava', 'duck', 'padlock'],
    def: ['cactus', 'mug', 'robot'], redteam: ['globe', 'robot', 'lava'], aipentest: ['rocket', 'terminal', 'duck'],
    guard: ['padlock', 'robot', 'cactus'], agents: ['robot', 'globe', 'mug'], advml: ['duck', 'lava', 'rocket'],
    supply: ['duck', 'padlock', 'globe'], aidef: ['cactus', 'globe', 'terminal'], evals: ['mug', 'robot', 'rocket']
  };
  var ORDER = ['robot', 'duck', 'padlock', 'cactus', 'terminal', 'lava', 'mug', 'globe', 'rocket'];

  /* ---------- drawing to SVG text ---------- */
  var uid = 0;
  function n(v) { return Math.round(v * 100) / 100; }
  function hex(c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); }
  // mix a colour towards another: a = 0 leaves it, a = 1 gives the other
  function mix(c, t, a) {
    var o = '#';
    for (var i = 1; i < 7; i += 2) {
      var v = parseInt(c.substr(i, 2), 16), w = parseInt(t.substr(i, 2), 16);
      v = Math.round(v + (w - v) * a); o += (v < 16 ? '0' : '') + v.toString(16);
    }
    return o;
  }
  function grad(ctx, gspec) {
    var id = ctx.pre + 'g' + (ctx.n++), a = gspec.a, s = '';
    gspec.s.forEach(function (st) { s += '<stop offset="' + st[0] + '" stop-color="' + st[1] + '"' + (st[2] !== undefined ? ' stop-opacity="' + st[2] + '"' : '') + '/>'; });
    var u = gspec.u ? ' gradientUnits="userSpaceOnUse"' : '';
    if (gspec.k === 'r') ctx.defs.push('<radialGradient id="' + id + '" cx="' + a[0] + '" cy="' + a[1] + '" r="' + a[2] + '"' + (a[3] !== undefined ? ' fx="' + a[3] + '" fy="' + a[4] + '"' : '') + u + '>' + s + '</radialGradient>');
    else ctx.defs.push('<linearGradient id="' + id + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + a[2] + '" y2="' + a[3] + '"' + u + '>' + s + '</linearGradient>');
    return 'url(#' + id + ')';
  }
  function fillOf(p, ctx) {
    var f = p.fill;
    if (!f || f === 'none') return 'none';
    if (typeof f === 'object') { if (!f._id || f._ctx !== ctx) { f._id = grad(ctx, f); f._ctx = ctx; } return f._id; }
    if (!hex(f) || p.flat || !ctx.shade) return f;
    if (!ctx.cache[f]) ctx.cache[f] = grad(ctx, { k: 'r', a: [0.36, 0.28, 0.92, 0.32, 0.2], s: [[0, mix(f, '#FFFFFF', 0.38)], [0.45, f], [1, mix(f, TINT, 0.36)]] });
    return ctx.cache[f];
  }
  function geom(p) {
    switch (p.t) {
      case 'ellipse': return '<ellipse cx="' + n(p.cx) + '" cy="' + n(p.cy) + '" rx="' + n(p.rx) + '" ry="' + n(p.ry) + '"';
      case 'circle': return '<circle cx="' + n(p.cx) + '" cy="' + n(p.cy) + '" r="' + n(p.r) + '"';
      case 'rect': return '<rect x="' + n(p.x) + '" y="' + n(p.y) + '" width="' + n(p.w) + '" height="' + n(p.h) + '" rx="' + n(p.r) + '"';
      case 'path': return '<path d="' + p.d + '"';
      case 'line': return '<line x1="' + n(p.x1) + '" y1="' + n(p.y1) + '" x2="' + n(p.x2) + '" y2="' + n(p.y2) + '"';
    }
    return '';
  }
  var CAP = ' stroke-linecap="round" stroke-linejoin="round"';
  function node(p, ctx, outline) {
    if (p.t === 'g') {
      if (outline && (p.no || p.clip)) return '';
      var a = '';
      if (p.cls) a += ' class="' + p.cls + (p.vb ? ' tk-vb' : '') + '"';
      if (p.vb) a += ' style="transform-origin:' + n(p.vb[0] / ctx.w * 100) + '% ' + n(p.vb[1]) + '%"';
      else if (p.origin) a += ' style="transform-origin:' + p.origin + '"';
      if (p.transform) a += ' transform="' + p.transform + '"';
      if (p.clip) { var id = ctx.pre + 'c' + (ctx.n++); ctx.defs.push('<clipPath id="' + id + '"><path d="' + p.clip + '"/></clipPath>'); a += ' clip-path="url(#' + id + ')"'; }
      var inner = p.c.map(function (q) { return node(q, ctx, outline); }).join('');
      return inner ? '<g' + a + '>' + inner + '</g>' : '';
    }
    var tf = p.transform ? ' transform="' + p.transform + '"' : '';
    if (outline) {
      if (p.no) return '';
      var see = typeof p.fill === 'string' && p.fill.indexOf('rgba') === 0;
      var solidFill = p.fill && p.fill !== 'none' && (!see || p.ol);
      var solidStroke = p.stroke && p.stroke.indexOf('rgba') !== 0;
      if (!solidFill && !solidStroke) return '';
      var w = (solidStroke ? p.sw : 0) + ctx.ow;
      return geom(p) + ' fill="' + (solidFill && p.t !== 'line' ? ctx.out : 'none') + '" stroke="' + ctx.out + '" stroke-width="' + n(w) + '"' + CAP + tf + '/>';
    }
    var s = geom(p);
    if (p.t !== 'line') s += ' fill="' + fillOf(p, ctx) + '"';
    if (p.stroke) s += ' stroke="' + p.stroke + '" stroke-width="' + p.sw + '"' + CAP;
    // a thin darker rim on each solid part, so parts of one colour read apart
    else if (ctx.shade && hex(p.fill) && !p.flat && !p.nr) s += ' stroke="' + mix(p.fill, TINT, 0.42) + '" stroke-width="0.9" stroke-linejoin="round"';
    if (p.op) s += ' opacity="' + p.op + '"';
    return s + tf + '/>';
  }
  function draw(items, w, ctx, extra) {
    var outline = ctx.ow ? items.map(function (p) { return node(p, ctx, true); }).join('') : '';
    var body = items.map(function (p) { return node(p, ctx, false); }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 100"' + (extra || ' width="100%" height="100%"') + ' aria-hidden="true" focusable="false">' +
      (ctx.defs.length ? '<defs>' + ctx.defs.join('') + '</defs>' : '') + outline + body + '</svg>';
  }
  function svg(id) {
    var toy = TOYS[id];
    if (!toy) return '';
    return draw(toy.c, toy.w, { pre: 'tk' + (++uid) + '-', n: 0, defs: [], cache: {}, shade: true, ow: OW, out: OUT, w: toy.w });
  }
  function forShelf(catId, index) {
    if (SETS[catId]) return SETS[catId].slice();
    var k = index * 3;
    return [ORDER[k % ORDER.length], ORDER[(k + 3) % ORDER.length], ORDER[(k + 7) % ORDER.length]];
  }
  window.HSToys = { TOYS: TOYS, svg: svg, forShelf: forShelf, size: function (id) { var t = TOYS[id]; return t ? { w: t.w, scale: t.scale || 1 } : null; } };
})();
