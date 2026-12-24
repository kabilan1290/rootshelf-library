/* The plan of the house: every size that more than one file needs. Metres. x to the right, z towards the door (the big window looks out at -z), y up.
   Three floors: 0 the hall and the places beside it, 1 upstairs, 2 the terrace on the roof. No three.js in here. */
export const HALL = { x0: -7.5, x1: 7.5, z0: -13, z1: 7.5, h: 6.2 };
/* The places round the hall. x, z: the floor, h: the ceiling. gate: the opening, a to b along z, spring and rise of its arch. T: how thick the wall is */
export const T = 0.3, WEST = { x0: -11.5, x1: -7.8, z0: 0.6, z1: 5.8, h: 3.1, side: -1, gate: { a: 1.95, b: 5.25, spring: 2.05, rise: 0.72 }, win: { z: 3.45, y: 2.0, r: 0.72, low: 1.02 } },
  EAST = { x0: 7.8, x1: 11.2, z0: 2.2, z1: 7.0, h: 2.85, side: 1, gate: { a: 3.35, b: 6.45, spring: 2.1, rise: 0.46 }, win: { z: 5.5, y: 1.95, r: 0.5, low: 0.5 } };
/* Topic corners in the north of the hall: each is a place to walk into, open to the middle. ry: which way the main case faces (0 is +z). case: where its back stands.
   more: the place of a second case, for when the topic grows. */
export const BAYS = [
  { id: 'llm', x0: -7.5, x1: -2.7, z0: -13, z1: -9.7 }, { id: 'models', x0: 2.7, x1: 7.5, z0: -13, z1: -9.7 },
  { id: 'agents', x0: -7.5, x1: -4.9, z0: -9.4, z1: -6.1 }, { id: 'hack', x0: 4.9, x1: 7.5, z0: -9.4, z1: -6.1 },
  { id: 'science', x0: -7.5, x1: -4.9, z0: -5.8, z1: -2.5 }, { id: 'life', x0: 4.9, x1: 7.5, z0: -5.8, z1: -2.5 } ];
/* Upstairs. The floor stands at UP.y. The attic lies over Mira's corner, the west gallery leads north from it (its edge is at UP.x1, and at UP.nx north of UP.z0); the stairs come up along the door wall:
   four steps to a landing, then sixteen along the wall. Risers are drawn at the places in STAIR; the ramps below run through the middle of the treads, so a foot is never more than half a step off. */
export const RISE = 3.69 / 20, STAIR = { x0: -2.75, x1: -1.65, z0: 6.42, z1: 7.5, a: 5.61, ta: 0.27, tb: 0.26, top: -6.65, mid: RISE * 4 };
export const UP = { y: 3.69, x0: -11.5, x1: -5.65, nx: -5.2, z0: 0.6, z1: 7.5, eave: 5.8, ridge: 6.15 };
/* The roof. TER is the floor of the terrace. TSTAIR goes up to it from the north gallery, along the west wall towards the window side: `n` risers from z = a, each tread `t` deep, then a landing from `top` to `door`.
   HOUSE is the little stair house round it on the terrace; its door is in its north face, at z = door, over the width of the stairs. */
export const TER = { y: 6.6, x0: -7.2, x1: 7.2, z0: -12.7, z1: -2.2 };
export const TSTAIR = { x0: -7.5, x1: -6.5, a: -4.4, t: 0.26, n: 16, rise: (TER.y - UP.y) / 16, top: -4.4 - 15 * 0.26, door: -9.1 };
export const HOUSE = { x0: -7.5, x1: -6.3, z0: -9.1, z1: -4.6, h: 2.35 };
// the outer bounds of everything, and the floor rectangles that together make the floor people walk on
const A = (x0, x1, z0, z1, h) => ({ x0, x1, z0, z1, h });
export const ROOM = { x0: WEST.x0, x1: EAST.x1, z0: HALL.z0, z1: HALL.z1, h: HALL.h, hall: HALL, areas: [HALL, WEST, { x0: -7.8, x1: -7.5, z0: WEST.gate.a, z1: WEST.gate.b, h: 2.6 }, EAST, { x0: 7.5, x1: 7.8, z0: EAST.gate.a, z1: EAST.gate.b, h: 2.45 }].map(({ x0, x1, z0, z1, h }) => ({ x0, x1, z0, z1, h })) };
ROOM.floors = [{ y: 0, areas: ROOM.areas },
  { y: UP.y, areas: [A(UP.x0, STAIR.top, UP.z0, UP.z1, UP.eave), A(STAIR.top, UP.x1, UP.z0, STAIR.z0, HALL.h), A(HALL.x0, UP.nx, HALL.z0, UP.z0, HALL.h)] },
  { y: TER.y, open: true, areas: [A(HOUSE.x1, TER.x1, TER.z0, TER.z1, 99), A(TER.x0, HOUSE.x1, TER.z0, TSTAIR.door, 99), A(TER.x0, HOUSE.x1, HOUSE.z1 + 0.15, TER.z1, 99)] }];
/* The flights: ramps, or flat landings. gone: the floors that are not there where this flight is */
ROOM.stairs = [{ x0: STAIR.x0, x1: STAIR.x1, z0: STAIR.a - STAIR.ta / 2, z1: STAIR.z0 + STAIR.ta / 2, y0: 0, y1: STAIR.mid, dir: 'z+', gone: [0] }, { x0: STAIR.x0 + STAIR.tb / 2, x1: STAIR.x1, z0: STAIR.z0 + STAIR.ta / 2, z1: STAIR.z1, y0: STAIR.mid, y1: STAIR.mid, dir: 'x-', gone: [0] },
  { x0: STAIR.x0, x1: STAIR.x0 + STAIR.tb / 2, z0: STAIR.z0, z1: STAIR.z0 + STAIR.ta / 2, y0: STAIR.mid, y1: STAIR.mid, dir: 'x-', gone: [0] }, { x0: STAIR.top - STAIR.tb / 2, x1: STAIR.x0 + STAIR.tb / 2, z0: STAIR.z0, z1: STAIR.z1, y0: STAIR.mid, y1: UP.y, dir: 'x-', gone: [1] },
  { x0: TSTAIR.x0, x1: TSTAIR.x1, z0: TSTAIR.top - TSTAIR.t / 2, z1: TSTAIR.a + TSTAIR.t / 2, y0: UP.y, y1: TER.y, dir: 'z-', gone: [1, 2] }, { x0: TSTAIR.x0, x1: TSTAIR.x1, z0: TSTAIR.door, z1: TSTAIR.top - TSTAIR.t / 2, y0: TER.y, y1: TER.y, dir: 'z-', gone: [1, 2] }];
const STEP = 0.42, hit = (a, x, z) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1, slope = (s, x, z) => { const k = s.dir === 'z+' ? (z - s.z0) / (s.z1 - s.z0) : s.dir === 'z-' ? (s.z1 - z) / (s.z1 - s.z0) : (s.x1 - x) / (s.x1 - s.x0); return s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, k)); };
// is floor i cut away at (x, z), because stairs come through it?
export const cut = (i, x, z) => { const S = ROOM.stairs; for (let j = 0; j < S.length; j++) if (hit(S[j], x, z) && S[j].gone.includes(i)) return true; return false; };
// every height at which something can be stood on at (x, z); of those the highest that someone at height y can step on to, or else the nearest. NaN: no floor at all
let lvBest = NaN, lvNear = NaN; const lvSee = (h, y) => { if (h <= y + STEP && !(lvBest >= h)) lvBest = h; if (!(Math.abs(lvNear - y) <= Math.abs(h - y))) lvNear = h; };
export function level(x, z, y = 0) { // no new objects here: it runs many times a frame
  lvBest = lvNear = NaN; const F = ROOM.floors, S = ROOM.stairs; for (let i = 0; i < F.length; i++) { const A = F[i].areas; for (let j = 0; j < A.length; j++) if (hit(A[j], x, z)) { if (!cut(i, x, z)) lvSee(F[i].y, y); break; } }
  for (let i = 0; i < S.length; i++) if (hit(S[i], x, z)) lvSee(slope(S[i], x, z), y); return lvBest === lvBest ? lvBest : lvNear; }
const lvOk = (u, v, h) => Math.abs(level(u, v, h) - h) < 0.5;
// is there floor under (x, z) and r metres round it, on the floor or the stairs nearest to height y? (walls only; furniture is in R.colliders)
export function inside(x, z, r = 0, y = 0) { const h = level(x, z, y); if (h !== h) return false; if (r > 0) { const d = r * 0.7071; if (!(lvOk(x - r, z, h) && lvOk(x + r, z, h) && lvOk(x, z - r, h) && lvOk(x, z + r, h) && lvOk(x - d, z - d, h) && lvOk(x + d, z - d, h) && lvOk(x - d, z + d, h) && lvOk(x + d, z + d, h))) return false; } return true; }
