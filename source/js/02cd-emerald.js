// ---------- The Emerald Cave: its shape ----------
// Under the high fells in the north. Everything here lies at z < -400, which is how the shared cave code (02c-mere.js, 10e-cave.js,
// 13c-mere.js) knows to ask this cave and not Grendel's: gemFloor for caveFloor, gemOpen for caveGap and caveOpen, gemField for caveField.
// The tunnel in the rocks outside and the first metres in here are the same shape at the same x and z, only GEM.sunk metres apart,
// so whoever walks in goes from one to the other without noticing.
const gemHere = a => !!a.cave && a.z < -400, GEM_SUNK = 24;
const GEM = {
  y: -41, water: -41.12,                               // the floor of the great hall; all its still water lies at one height
  door: { x: -147, z: -518, turn: 1.0698 },            // the mouth, looking out along `turn` down the Fell track
  // Rooms: x, z, radius, floor, height. They join into each other.
  rooms: {
    mine: { x: -181, z: -540, r: 7.2, y: -29, high: 6.2 },         // where the old miners kept their things
    chasm: { x: -191, z: -567, r: 10, y: -33, high: 11 },          // the bridge
    bend: { x: -214, z: -574, r: 5.2, y: -36.6, high: 8 },         // a small grotto on the winding way
    hall: { x: -222, z: -532, r: 18.5, y: -41, high: 23 },         // the cathedral
    ledge: { x: -202, z: -534.3, r: 4.4, y: -31, high: 5.4, up: 1 },       // the gallery high in its east wall
    lake: { x: -241, z: -493, r: 12, y: -41, high: 8.5 },          // the mirror
    heart: { x: -263.5, z: -484.5, r: 5, y: -40.5, high: 8.5 }     // behind the water
  },
  // Passages: corners of x, z, floor, half width, height. up: they belong to the gallery.
  ways: [
    { p: [[-141, -514.7, -24, 1.55, 3.7], [-153, -521.3, -24, 1.5, 3.7], [-158.5, -523.6, -24.1, 1.45, 3.5], [-164, -526.4, -24.9, 1.5, 3.6], [-170, -530, -26.3, 1.55, 3.7], [-174.5, -535, -28, 1.7, 4], [-181, -540, -29, 1.8, 4]] },
    { p: [[-181, -540, -29, 1.7, 4], [-184.6, -549, -30.6, 1.6, 3.7], [-184, -556, -32.3, 1.7, 3.8], [-187.4, -561, -33, 1.8, 4]] },
    { p: [[-194.6, -573, -33, 1.8, 4], [-200, -579.5, -33.9, 1.6, 3.9], [-207, -580, -35.4, 1.6, 4], [-214, -574, -36.6, 1.8, 4.2], [-219.6, -565, -38.8, 1.6, 4], [-222, -555, -40.7, 1.9, 5], [-222, -545, -41, 2.4, 7]] },
    { up: 1, p: [[-181, -540, -29, 1.3, 3.2], [-187.6, -538, -29.3, .95, 3], [-191.6, -534.6, -29.7, .74, 2.7], [-195.6, -536.2, -30.3, .72, 2.7], [-199.5, -534.8, -31, 1.3, 3.4]] },
    { p: [[-226, -518, -41, 2.1, 5], [-229.4, -510.4, -41, 1.6, 4], [-234.6, -503.4, -41, 1.7, 4], [-240, -495, -41, 2, 4]] },
    { p: [[-248, -491, -41, 1.3, 3.2], [-254, -491, -40.9, .95, 2.9], [-258.6, -488.6, -40.6, .85, 2.8], [-263.5, -484.5, -40.5, 1.4, 3.4]] }
  ],
  pools: [[-222.4, -526, 6.8, 2.2], [-213.2, -531, 5.0, 2.8], [-244, -492.4, 9.2, 2.1]],      // x, z, radius, depth: two that run together in the hall, and the lake
  shelf: [-201.5, -534.3, 6, 5.9],                     // the rock under the gallery: middle and half lengths
  pit: { half: 4.4, y: -48, side: 1.5 },               // the chasm: half its width, its bottom, half the width of the bridge
  heartAt: [-223.4, -525.2]                            // the largest crystal of all stands here, in the water
};
{ const l = Math.hypot(7.2, 12), a = GEM.rooms.chasm; GEM.pit.along = [-7.2 / l, -12 / l]; GEM.pit.at = [a.x, a.z]; }      // the way the bridge runs
const gemPit = (x, z) => { const [a, b] = GEM.pit.along, X = x - GEM.pit.at[0], Z = z - GEM.pit.at[1], v = X * b - Z * a; return [Math.abs(X * a + Z * b + .5 * Math.sin(v * .8)) - GEM.pit.half - .35 * Math.sin(v * 1.7 + 1), Math.abs(v)]; };      // metres back from the edge of the chasm, and from the middle of the bridge
const gemShelf = (x, z) => { const [a, b, r, q] = GEM.shelf, X = (x - a) / r, Z = (z - b) / q, d = Math.hypot(X, Z); return (d - 1) * r + .3 * Math.sin(z * 1.3) + .2 * Math.sin(z * 2.9 + 1); };
// Rooms and pieces of passage as one list, sorted into 4 m squares so a question only looks at the near ones.
const gemParts = (() => {
  const all = []; for (const k in GEM.rooms) all.push({ room: k, ...GEM.rooms[k] });
  for (const w of GEM.ways) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i]; all.push({ up: w.up, a, X: b[0] - a[0], Z: b[1] - a[1], Y: b[2] - a[2], W: b[3] - a[3], H: b[4] - a[4], L: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 }); }
  all.forEach((q, i) => { q.i = i; q.d2 = q.gap = q.fy = q.w = q.h = 0; }); const cells = new Map(), far = 7;
  for (let i = -72; i < -34; i++) for (let k = -152; k < -115; k++) { const x = i * 4 + 2, z = k * 4 + 2, list = all.filter(q => { if (q.room) return Math.hypot(x - q.x, z - q.z) < q.r + far + 2.9; const t = clamp(((x - q.a[0]) * q.X + (z - q.a[1]) * q.Z) / q.L, 0, 1); return Math.hypot(x - q.a[0] - q.X * t, z - q.a[1] - q.Z * t) < q.a[3] + far + 2.9; }); if (list.length) cells.set(i * 1000 + k, list); }
  const none = [];
  return (x, z) => {                                   // each near part with how far away it is (gap), its floor (fy), half width and height there
    const list = cells.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || none;
    for (const q of list) if (q.room) { q.d2 = (x - q.x) ** 2 + (z - q.z) ** 2; q.gap = Math.sqrt(q.d2) - q.r; q.fy = q.y; q.w = q.r; q.h = q.high; } else { const a = q.a, t = clamp(((x - a[0]) * q.X + (z - a[1]) * q.Z) / q.L, 0, 1); q.d2 = (x - a[0] - q.X * t) ** 2 + (z - a[1] - q.Z * t) ** 2; q.w = a[3] + q.W * t; q.gap = Math.sqrt(q.d2) - q.w; q.fy = a[2] + q.Y * t; q.h = a[4] + q.H * t; }
    return list;
  };
})();
const gemWide = (x, z) => { let d = 9; for (const q of gemParts(x, z)) if (q.gap < d) d = q.gap; return d; };       // metres to the wall, as if there were no chasm
const byChasm = (x, z) => (x - GEM.pit.at[0]) ** 2 + (z - GEM.pit.at[1]) ** 2 < 196, byHall = (x, z) => (x - GEM.rooms.hall.x) ** 2 + (z - GEM.rooms.hall.z) ** 2 < 484;
const gemOpen = (x, z) => { const d = gemWide(x, z); if (!byChasm(x, z)) return d; const [p, v] = gemPit(x, z); return Math.max(d, Math.min(-p, v - GEM.pit.side)); };       // below 0 can be walked on; only the bridge leads over the chasm
// The ground: the near parts' floors run into each other. low: the foot of the cliffs (the hall under its gallery, the bottom of the chasm).
function gemGround(x, z, low) {
  const hall = byHall(x, z), top = hall && !low && gemShelf(x, z) < 0; let sum = 0, all = 0;
  for (const q of gemParts(x, z)) { if (hall && !!q.up !== top) continue; const k = Math.exp(-1.7 * q.gap); sum += q.fy * k; all += k; }
  let y = (all ? sum / all : -60) + .06 + .08 * Math.sin(x * .43 + 1) * Math.sin(z * .39) + .04 * Math.sin(x * 1.1 - z * .8);
  if (!top && z > -540) for (const [a, b, r, deep] of GEM.pools) { const dx = x - a, dz = z - b, d = Math.hypot(dx, dz); if (d > r * 1.35) continue; const k = 1 - melt(d * (1 + .07 * Math.sin(Math.atan2(dz, dx) * 3 + a)), r * .4, r * 1.1); y += (GEM.water - deep - y) * k; }
  return y;
}
const gemFloor = (x, z) => {
  if (byChasm(x, z)) { const [p, v] = gemPit(x, z); if (p < 1.6 && v < 1.7) { const k = melt(p, 1.6, .4); return gemGround(x, z) * (1 - k) + (GEM.rooms.chasm.y + .17) * k; } if (p < 0) return GEM.pit.y; }
  return gemGround(x, z);
};
// The rock: metres to the wall, below 0 in the open, before and after it is roughened.
function gemShape(x, y, z) {
  let d = 99; const list = gemParts(x, z), hall = byHall(x, z), cleft = byChasm(x, z);
  for (const q of list) d = blend2(d, dome(q.d2, y - q.fy, q.w + .35, q.room ? q.h : q.h + Math.sin(x * .7 + z * .5) * .35), q.room ? 2 : 1.3);
  if (d > 6) return d;
  if (hall) { const s = Math.min(-gemShelf(x, z), GEM.rooms.ledge.y - .02 - y); if (s > -3) d = -blend2(-d, -s, .7); }      // rock under the gallery
  if (cleft) { const s = Math.min(gemPit(x, z)[0], gemGround(x, z) - .04 - y); if (s > -3) d = -blend2(-d, -s, .7); return Math.max(d, GEM.pit.y - 1 - y); }
  return Math.max(d, gemGround(x, z, true) - 1.1 - y);
}
function gemField(x, y, z, bare) {
  const d = gemShape(x, y, z); if (d > 3.4 || d < -4.5) return d;
  let ground = gemGround(x, z, true), calm = 1; if (byChasm(x, z)) { const top = gemGround(x, z); if (y < top - .3) { ground = GEM.pit.y; calm = melt(y, top - .3, top - 2); } }
  else if (byHall(x, z) && gemShelf(x, z) < 1.5) { const top = GEM.rooms.ledge.y; if (y < top - .3) calm = melt(y, top - .3, top - 2); else ground = top; }
  const high = melt(y - ground, 1.4, 5) * calm, shelf = y * .55 + lump3(x * .12 + 5, y * .1, z * .12) * 1.8, s = shelf - Math.floor(shelf);
  const rough = lump3(x * .19 + 30, y * .22, z * .19) * 1.4 + lump3(x * .47, y * .44, z * .47 + 7) * .95 + (s < .75 ? s / .75 : (1 - s) / .25) * .8 - .4;
  return d + (rough > 0 ? rough * high : rough * (.4 + .5 * high) * Math.max(.5, calm));
}
// The crag outside, in its own measures: x to the side, y up, z out of the mouth. The tunnel in it is the cave's own.
const GEM_DOOR = (() => { const { x, z, turn } = GEM.door, s = Math.sin(turn), c = Math.cos(turn); return { at: (a, b) => [x + a * c + b * s, z - a * s + b * c], to: (X, Z) => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c] }; })();
const CRAG = [[-4.5, 1.8, -2.3, 3.0, 1.5], [4.6, 2, -2.5, 3.1, 1.55], [-.4, 6.6, -4, 3.6, 1.05], [-7.4, .8, -4.6, 2.7, 1.5], [7.6, .9, -5.2, 2.8, 1.3], [-3.4, 6.6, -6.6, 3.2, 1.7], [3.7, 5.4, -6.2, 3.4, 1.35], [1.4, 9.4, -7.8, 2.6, 1.7], [0, 3, -9.4, 5.4, 1.2], [-6, 2.6, -9.2, 3.9, 1.35], [6, 2.4, -10, 3.8, 1.2], [-1.6, 3, -13, 3.6, 1.2], [3.6, .4, .3, .9, 1], [-3.7, .3, .2, 1, 1]];       // x, y, z, radius, how much taller than wide
function cragField(X, y, Z) {                          // the same sums: below 0 is open air
  const [x, z] = GEM_DOOR.to(X, Z); let d = 9; for (const [a, b, c, r, t] of CRAG) { const h = (y - b) / t; d = blend2(d, Math.sqrt((x - a) ** 2 + h * h + (z - c) ** 2) - r, .55); }
  if (d < 3 && d > -3) { const bed = y * .8 + x * .16 + lump3(X * .2, y * .2, Z * .2) * 1.1, s = bed - Math.floor(bed); d += lump3(X * .33, y * .28, Z * .33) * 1.0 + lump3(X * .9, y * .7, Z * .9) * .38 - (s < .7 ? s / .7 : (1 - s) / .3) * .5 + .15; }
  return z > -11.5 && Math.abs(x) < 5 ? blend2(-d, Math.max(gemField(X, y - GEM_SUNK, Z), -10.5 - z), .25) : -d;
}
