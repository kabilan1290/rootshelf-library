/* Where a visitor can be: the same floors and stairs as the library (map.json is made from its room.js by make-map.mjs). */
export function floorPlan(map) {
  const slope = (s, x, z) => { const k = s.dir === 'z+' ? (z - s.z0) / (s.z1 - s.z0) : s.dir === 'z-' ? (s.z1 - z) / (s.z1 - s.z0) : s.dir === 'x+' ? (x - s.x0) / (s.x1 - s.x0) : (s.x1 - x) / (s.x1 - s.x0); return s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, k)); };
  const hit = (a, x, z) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1;
  const seats = new Map(map.seats.map(s => [s.key, s]));
  // the floor under someone whose feet are at y: the highest that is not above his knees. NaN: no floor
  const under = (x, z, y) => { let best = NaN; for (let i = 0; i < map.floors.length; i++) { const f = map.floors[i]; if (f.y > y + 0.45 || f.y <= best) continue; for (const a of f.areas) if (hit(a, x, z)) { if (!map.stairs.some(s => s.gone?.includes(i) && hit(s, x, z))) best = f.y; break; } } for (const s of map.stairs) if (hit(s, x, z)) { const h = slope(s, x, z); if (h <= y + 0.45 && !(h <= best)) best = h; } return best; };
  return { seats, door: map.door, under, ok(x, y, z) { const g = under(x, z, y); return g === g && y >= g - 0.45 && y <= g + 2.4; } }; // 2.4: a jump from the top of the highest thing he can stand on
}
