// ---------- The farms of the east: the plan ----------
// Which field lies where, the tracks between them, the farmyards, mills, ponds, hedges and orchards. Only numbers and trees are made
// here; 10-w-farms.js builds the yards, 10-w2-fields.js draws the fields, 22s-farmlife.js brings in the animals.
// Everything is laid out on a straight plan and then bent a little (acreBend), so that no hedge runs quite true.
const ACRES = {
  // [x0, z0, x1, z1, what grows there]
  fields: [
    [266, 57, 302, 88, 'wheat'], [266, 91, 284, 126, 'plough'], [287, 91, 302, 126, 'cabbage'], [266, 129, 302, 152, 'barley'], [266, 155, 302, 176, 'pasture'], [266, 184, 302, 208, 'orchard'], [266, 211, 302, 246, 'wheat'],
    [310, 76, 346, 107, 'rape'], [310, 115, 326, 150, 'lavender'], [329, 115, 346, 150, 'flax'], [310, 153, 346, 176, 'hay'], [310, 213, 337, 246, 'stubble'],
    [344, 220, 374, 246, 'meadow'], [377, 220, 406, 246, 'barley'], [414, 220, 440, 246, 'cabbage'], [443, 220, 475, 246, 'hay'], [344, 254, 373, 278, 'rape'], [376, 254, 406, 278, 'wheat'], [376, 286, 406, 312, 'pasture'], [414, 254, 440, 280, 'flax'], [414, 283, 440, 312, 'stubble'], [443, 284, 474, 312, 'wheat'],
    [564, 94, 596, 120, 'wheat'], [564, 123, 596, 144, 'meadow'], [564, 147, 596, 168, 'lavender'], [604, 94, 637, 126, 'vines'], [604, 129, 637, 158, 'orchard'], [604, 161, 637, 196, 'rape'],
    [564, 230, 600, 246, 'barley'], [564, 249, 600, 265, 'cabbage'], [608, 230, 623, 243, 'flax'], [608, 251, 623, 265, 'wheat'],
    [718, 229, 752, 264, 'pasture'], [760, 229, 796, 246, 'wheat'], [760, 249, 796, 264, 'stubble'], [717, 304, 752, 312, 'cabbage'], [760, 272, 796, 295, 'barley'], [760, 298, 796, 312, 'lavender'],
    [622, -13, 646, 8, 'wheat'], [649, -13, 682, 8, 'pasture']
  ].map(([x0, z0, x1, z1, kind], i) => ({ x0, z0, x1, z1, kind, i, along: x1 - x0 > z1 - z0 })),      // along: its rows run west to east
  // Farm tracks, corner by corner. The first ones start at a road.
  tracks: [
    [[304, 25], [306, 40], [306, 90], [306, 150], [306, 210], [306, 247], [316, 250], [350, 250], [410, 250], [472, 250]], [[306, 111], [330, 111], [359, 111]], [[268, 180], [306, 180], [330, 181]], [[306, 58], [317, 58]], [[306, 197], [317, 197]],
    [[411, 212], [410, 230], [410, 270], [410, 311]], [[410, 282], [368, 282], [360, 288]], [[460, 250], [460, 258]], [[461, 278], [462, 294]],
    [[600, 213], [600, 170], [600, 130], [600, 97]], [[600, 184], [591, 184]], [[600, 135], [579, 135]], [[604, 214], [604, 240], [604, 264]], [[604, 247], [628, 247]],
    [[711, 240], [719, 254], [728, 266], [745, 268], [796, 268]], [[756, 231], [756, 268], [756, 311]], [[736, 268], [736, 278]], [[605, -8], [610, -17], [640, -17], [675, -17]]
  ],
  // Farmyards [x, z, r, quarter turns of the house, mirrored]; mills [x, z, which way the sails look]; ponds [x, z, r]
  yards: [[328, 58, 13.5, 3, 0], [327, 197, 13, 3, 1], [358, 298, 13.5, 2, 0], [580, 184, 13, 1, 0], [637, 247, 11.5, 3, 1], [736, 288, 13.5, 2, 1], [605, -4, 13, 2, 0], [460, 268, 12.5, 2, 1]],
  mills: [[338, 181, 2.4], [463, 300, .5], [573, 135, -.8]],
  ponds: [[395, 303, 4.6], [741, 240, 4]],
  scarecrows: [[295, 104, .4], [284, 74, 2], [427, 232, -.7], [582, 238, .3], [778, 283, 2.6], [621, 178, 0]],      // the last one is not like the others
  orchard: [], hedges: [], oaks: []                    // apple trees, barriers and hedgerow trees, worked out below
};
const acres = { from: { value: V(0, 0, 0) }, look: { value: new THREE.Vector4(1, 42, 60, 0) }, plants: {}, things: {}, sheets: [], cells: [], last: null, shown: true };
MARCH.spurs = [[300, 23, 311, 41], [349, 107, 364, 115], [406, 208, 415, 216], [597, 199, 607, 227], [705, 236, 713, 248]];      // the last few metres from a farm track to a road: no trees there (eastFree)
const acreBend = (x, z) => [x + 2.3 * Math.sin(z * .034 + x * .012), z + 2.3 * Math.sin(x * .041 + 1 + z * .01)];
const acreUnbend = (x, z) => { let u = x, v = z; for (let i = 0; i < 4; i++) { const [a, b] = acreBend(u, v); u += x - a; v += z - b; } return [u, v]; };
const acreTurn = (x, z) => { const [a, b] = acreBend(x - .5, z), [c, d] = acreBend(x + .5, z); return -Math.atan2(d - b, c - a); };      // how far a piece laid west to east is turned there
ACRES.paths = ACRES.tracks.map(p => eastCurve(p.map(([x, z]) => acreBend(x, z)))); const farmTrack = pathGap(ACRES.paths);
for (const list of [ACRES.yards, ACRES.mills, ACRES.ponds, ACRES.scarecrows]) for (const p of list) [p[0], p[1]] = acreBend(p[0], p[1]).map(v => Math.round(v * 2) / 2);
// Metres to whatever is not field: a road, a track, water, a town, a yard. Below 0 is in it.
const yardGap = (x, z) => Math.min(...ACRES.yards.map(([a, b, r]) => Math.hypot(x - a, z - b) - r), ...ACRES.mills.map(([a, b]) => Math.hypot(x - a, z - b) - 6.5), ...ACRES.ponds.map(([a, b, r]) => Math.hypot(x - a, z - b) - r - 1));
const acreGap = (x, z) => { let g = Math.min(roadGap(x, z) - 2, farmTrack(x, z) - 1.6, riverGap(x, z) - 1.5); if (g > 0) g = Math.min(g, yardGap(x, z)); if (g > 0) for (const k in MARCH.sites) { const s = MARCH.sites[k]; g = Math.min(g, Math.hypot(x - s.x, z - s.z) - s.r); } return g > 0 ? Math.min(g, ...MARCH.nooks.map(([a, b, r]) => Math.hypot(x - a, z - b) - r)) : g; };
const acreAt = (x, z, m = 0) => { const [u, v] = acreUnbend(x, z); return ACRES.fields.find(f => u > f.x0 - m && u < f.x1 + m && v > f.z0 - m && v < f.z1 + m); };
aside(8080, () => {
  // Hedges, dry stone walls and rails between the fields: pieces of 2 m, with ways through. Some neighbours never put up anything.
  const taken = new Set(), key = (x, z) => Math.round(x / 1.5) + ',' + Math.round(z / 1.5);
  for (const f of ACRES.fields) for (const [a, b, c, d] of [[f.x0, f.z0 - 1.4, f.x1, f.z0 - 1.4], [f.x0, f.z1 + 1.4, f.x1, f.z1 + 1.4], [f.x0 - 1.4, f.z0, f.x0 - 1.4, f.z1], [f.x1 + 1.4, f.z0, f.x1 + 1.4, f.z1]]) {
    const flock = f.kind === 'pasture', roll = rand(), type = flock ? roll < .4 ? 'wall' : 'rail' : roll < .36 ? 'hedge' : roll < .5 ? 'wall' : roll < .6 ? 'rail' : '', l = Math.hypot(c - a, d - b), n = Math.round(l / 2), way = flock ? n >> 1 : Math.floor(between(.2, .8) * n), oaks = rand() < .5; if (!type) continue;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, u = a + (c - a) * t, v = b + (d - b) * t, [x, z] = acreBend(u, v), k = key(x, z), turn = acreTurn(u, v) + (a === c ? Math.PI / 2 : 0); if (taken.has(k) || acreGap(x, z) < .35 || !farmAt(x, z, -.5)) continue; let near = false;
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) near ||= taken.has((Math.round(x / 1.5) + p) + ',' + (Math.round(z / 1.5) + q)) && !ACRES.hedges.some(h => h.f === f && h.a === a && h.b === b && Math.hypot(h.x - x, h.z - z) < 2.6); if (near) continue;
      if (i === way || i === way + 1 && type !== 'wall') { if (i === way && type !== 'hedge') ACRES.hedges.push({ x, z, turn: turn + 1.25, type: 'gate', long: 1, f, a, b }); continue; }      // a gate stands open
      ACRES.hedges.push({ x, z, turn, type, long: l / n / 2, f, a, b });
      if (type === 'hedge' && oaks && i % 6 === 3 && rand() < .6) ACRES.oaks.push([x, z, rand() < .7 ? i % 2 : 2, between(.7, 1.05)]);
    }
    for (const h of ACRES.hedges) if (h.f === f && h.a === a && h.b === b) taken.add(key(h.x, h.z));
  }
  // Round the back of every farmyard runs a wall or a rail.
  ACRES.yards.forEach(([x, z, r, turn], i) => { const n = Math.round((r + .5) * TURN / 2.02); for (let k = 0; k < n; k++) { const q = k / n * TURN, X = x + Math.sin(q) * (r + .5), Z = z + Math.cos(q) * (r + .5); if (Math.abs(Math.atan2(Math.sin(q - turn * Math.PI / 2), Math.cos(q - turn * Math.PI / 2))) < .75 || farmTrack(X, Z) < 2.2 || ACRES.hedges.some(h => Math.hypot(h.x - X, h.z - Z) < 1.5)) continue; ACRES.hedges.push({ x: X, z: Z, turn: q, type: i % 2 ? 'wall' : 'rail', long: 1.03 }); } });
  for (const h of ACRES.hedges) if (h.type !== 'gate') for (const e of [-.5, .5]) solids.push(Object.assign([h.x + Math.cos(h.turn) * e, h.z - Math.sin(h.turn) * e, h.type === 'hedge' ? .5 : .3], h.type === 'hedge' ? {} : { low: true }));      // a horse jumps walls and rails
  for (const [x, z, k, s] of ACRES.oaks) { forest[k].list.push(matrix(V(x, 0, z), rand() * 6.3, s)); solids.push([x, z, .36 * s]); }
  for (const [x, z, r] of ACRES.ponds) solids.push([x, z, r - .2]);

  // The orchards: apple trees in rows, low and round, red with fruit.
  for (const f of ACRES.fields) if (f.kind === 'orchard') for (let u = f.x0 + 3; u < f.x1 - 1; u += 5.6) for (let v = f.z0 + 3; v < f.z1 - 1; v += 5.6) { const [x, z] = acreBend(u + between(-.5, .5), v + between(-.5, .5)); if (acreGap(x, z) > 1.5 && rand() < .95) ACRES.orchard.push({ x, z, s: between(.85, 1.15) }); }
  for (const [x, z, r] of ACRES.yards) for (const q of [rand() * 6.3, rand() * 6.3]) { const X = x + Math.cos(q) * (r + 1.6), Z = z + Math.sin(q) * (r + 1.6); if (farmTrack(X, Z) > 3 && roadGap(X, Z) > 4 && !acreAt(X, Z, .5) && !ACRES.orchard.some(t => Math.hypot(t.x - X, t.z - Z) < 5)) ACRES.orchard.push({ x: X, z: Z, s: between(.8, 1) }); }
  const t = new Tree(V(0, 2.55, 0), 1.6), tips = [], fruit = [], thinFruit = [], bark = forest[0].near[0][1], leaf = forest[0].near[1][1];
  t.branch(V(0, 0, 0), V(.07, .62, .03), .17, .14, true); t.branch(V(.07, .62, .03), V(.02, 1.15, -.04), .14, .13, true); roots(t, .15, 4);
  for (let i = 0; i < 6; i++) {
    const q = i / 6 * TURN + rand() * .5, far = between(.75, 1.05), a = V(Math.cos(q) * far * .55, 1.75, Math.sin(q) * far * .55), b = V(Math.cos(q) * far * 1.25, between(2.1, 2.7), Math.sin(q) * far * 1.25);
    t.branch(V(.02, 1.12, -.04), a, .09, .065, true); t.branch(a, b, .065, .035, true); tips.push(a, b);
    for (const e of [-1, 1]) { const c = V(Math.cos(q + e * .55) * far * 1.35, between(1.75, 2.9), Math.sin(q + e * .55) * far * 1.35); t.branch(a, c, .045, .02, false); tips.push(c); }
  }
  for (const [y, r, n] of [[3.35, .5, 5], [3.0, 1, 8], [2.35, 1.5, 12]]) for (let i = 0; i < n; i++) { const q = i / n * TURN + y; tips.push(V(Math.cos(q) * r, y + between(-.15, .15), Math.sin(q) * r)); }
  for (const p of tips) for (let k = 0; k < 4; k++) t.leaf(p.clone().add(V(between(-.32, .32), between(-.25, .3), between(-.32, .32))), between(.5, .72));
  for (let i = 0; i < 34; i++) { const q = i * 2.399, y = between(1.7, 3.3), r = 1.75 * Math.sqrt(Math.max(.05, 1 - ((y - 2.35) / 1.35) ** 2)), p = [Math.cos(q) * r, y, Math.sin(q) * r]; fruit.push(paint(new THREE.IcosahedronGeometry(.07, 0).translate(...p), tint([0xb92a1c, 0xcf4326, 0xc9982e][i % 3], between(.8, 1.1)))); if (i % 2) thinFruit.push(paint(new THREE.TetrahedronGeometry(.11).translate(...p), 0xc23a22)); }
  const red = new THREE.MeshLambertMaterial({ vertexColors: true }), d = t.done(.2); red.onBeforeCompile = seeThrough;
  forest.push({ near: [[d.wood, bark], [d.leaves, leaf, true], [merge(fruit), red]], plain: [[d.plainWood, bark], [d.plainLeaves, leaf, true], [merge(thinFruit), red]], list: ACRES.orchard.map(o => matrix(V(o.x, 0, o.z), rand() * 6.3, o.s)), tone: 0x7f8f48, middle: 2.5, tint: (x, z) => new THREE.Color(1.12 + .1 * Math.sin(x * 9 + z), 1.12, .9) });
  for (const o of ACRES.orchard) solids.push([o.x, o.z, .24]);
});
