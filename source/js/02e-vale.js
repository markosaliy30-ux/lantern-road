// ---------- The vale in the west: the shape of it ----------
// The top left quarter of the map: a ring of mountains round a great lake, with rocky islands, and a deep under them.
// Shared by the land, the water, the beasts and the map. It begins where the old land ends, past the old land's hills, so nothing here is ever
// lifted by rise(): heights in the vale are REAL heights. The water's surface is y = 0; the lake bed goes down to about -370.
// Whoever stands at x < VALE.edge is in the vale; no flag is needed, and none travels between players.
//   On land:   a.base = valeFloor(x, z), a.y = height of a jump, as everywhere.
//   In water:  a.dive = true, a.base = the real height of the body (0 at the surface, negative below), a.y = 0.
// The lake was first drawn half as wide and half as deep. Places in it are still written down in those old measures, and these three lay them
// out in the great lake: twice as far from the beach under the pass, and more than twice as deep below the shelf.
const lakeX = x => -615 + (x + 615) * 2, lakeZ = z => -60 + (z + 60) * 2, lakeY = y => y > -12 ? y : -12 + (y + 12) * 2.6;
const lakeP = ([x, y, z, ...more]) => [lakeX(x), lakeY(y), lakeZ(z), ...more];
const lakeAcross = ([x, y, z, ...more]) => [-1600 - x, y, -120 - z, ...more];      // the place opposite, over the middle of the lake (old measures)
const VALE = {
  edge: -318, x: lakeX(-800), z: -60,                        // everything with x below edge is the vale; the middle of the lake
  R: 370,                                              // mean radius of the lake
  bed: lakeY(-150), shelf: 68,                                // the deepest floor; width of the shallow shelf round the shore
  light: { sun: lakeY(-22), blue: lakeY(-55), dusk: lakeY(-95), none: lakeY(-112) },           // to here it is sunlit, blue, twilight; below that black
  pit: { x: lakeX(-855), z: lakeZ(-95), r: 124 },                    // the abyss, off the middle
  ledge: { x: -554, z: -28, y: 41, turn: -Math.PI / 2 },      // where the pass comes out: the first sight of the lake, looking west
  isles: [[-768, -8, 29, 14], [-822, 34, 19, 9], [-744, -92, 22, 12], [-878, -22, 17, 10], [-840, -168, 18, 9], [-672, 34, 13, 6], [-938, -70, 15, 8], [-716, -148, 12, 6]].map(([x, z, r, top]) => [lakeX(x), lakeZ(z), r, top])      // x, z, radius at the water, height of the top
};
const inVale = a => a.x < VALE.edge;
const VALE_WAS = 200;                                     // the vale was shaped 200 m further out; its noise still is, so that it keeps its form
const valeNoise = (x, z) => (x -= VALE_WAS, Math.sin(x * .043 + 1.7) * Math.cos(z * .037 - .6) + .5 * Math.sin(x * .091 - z * .073 + 2.2) + .25 * Math.sin(x * .19 + z * .23 + .8));      // about -1.6 to 1.6
// Metres to the outer shore: below 0 is inside the lake (the islands not counted).
const valeShore = (x, z) => { const dx = x - VALE.x, dz = z - VALE.z, a = Math.atan2(dz, dx); return Math.hypot(dx, dz * 1.12) - VALE.R * (1 + .07 * Math.sin(3 * a + .9) + .045 * Math.sin(5 * a - 1.3) + .02 * Math.sin(11 * a)); };
// 1 on the grassy eastern side, where the paths are; 0 where sheer cliffs stand straight out of the water (west and north).
const valeMild = (x, z) => { const a = Math.atan2(z - VALE.z, x - VALE.x); return smooth(Math.cos(a - .22), -.15, .55); };
const valeFoot = x => x < -425 ? 1 : smooth(-x, 324, 425);      // the mountains come down to the old land's border
const valeRaw = (x, z) => {                             // the land before the gorge was cut
  const s = valeShore(x, z), n = valeNoise(x, z); let h;
  if (s > 0) {                                         // a strip of shore, then meadow slopes to the ledges in the east, or cliffs
    const mild = valeMild(x, z), slope = .9 * smooth(s, 0, 7) + 44 * smooth(s, 9, 50) * (.92 + .05 * n) + 120 * smooth(s, 78, 150), wall = 1.2 * smooth(s, 0, 5) + 140 * smooth(s, 5, 40) + 95 * smooth(s, 40, 135) + n * 5 * smooth(s, 10, 40);
    h = (wall + (slope - wall) * mild) * valeFoot(x);
  } else {
    const d = -s / 2, pit = Math.hypot(x - VALE.pit.x, z - VALE.pit.z) / 2;
    h = -.9 * smooth(d, 0, 4) - 11 * smooth(d, 3, 34) - 58 * smooth(d, 27, 68) - 22 * smooth(d, 64, 125) - 58 * smooth(74 - pit, 0, 48) + n * 2.6 * smooth(d, 12, 40) + (valeNoise(x * .37, z * .37) * 7 + 5) * smooth(d, 34, 70) * smooth(pit, 40, 70);      // hills and hollows on the bed
    h = lakeY(h);
    for (const [ix, iz, r, top] of VALE.isles) {        // an island is a rock standing up from the bed
      const g = Math.hypot(x - ix, z - iz) - r * (1 + .12 * Math.sin(4 * Math.atan2(z - iz, x - ix) + ix)); if (g > 62) continue;
      const rock = g < 0 ? top * (1 - (1 + g / r) ** 2) ** .8 + .2 : .2 - 9 * smooth(g, 0, 13) - 260 * smooth(g, 9, 62) ** 1.2; h = Math.max(h, rock);
    }
  }
  return h;
};
// The gorge: the one way through the mountains, from the old land's border up to the ledge above the lake. Open to the sky.
const GORGE = (() => {
  const way = [[-318, -36], [-331, -37], [-346, -45], [-362, -47], [-378, -39], [-393, -26], [-409, -19], [-425, -22], [-441, -34], [-457, -45], [-474, -47], [-491, -41], [-508, -33], [-524, -29], [-539, -28], [-554, -28]], N = 150, end = valeRaw(-539, -28), p = [];
  const q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i <= N; i++) {                       // x falls evenly, so a place is found by its x
    const x = -318 - 236 * i / N; let k = 0; while (k < way.length - 2 && way[k + 1][0] > x) k++; const a = way[Math.max(0, k - 1)], b = way[k], c = way[k + 1], d = way[Math.min(way.length - 1, k + 2)], u = Math.min(1, i / N * 236 / 221);
    p.push([x, q(a[1], b[1], c[1], d[1], (b[0] - x) / (b[0] - c[0])), end * (.6 * u + .4 * u * u * (3 - 2 * u))]);
  }
  return p;
})();
// Metres to the middle of the gorge, the height of its floor there, and the nearest place on it.
const gorgeAt = (x, z) => {
  const i = (-318 - x) / 236 * 150; let gap = 99, y = 0, X = 0, Z = 0;
  for (let k = Math.max(0, Math.floor(i) - 11); k < Math.min(150, i + 12); k++) { const a = GORGE[k], b = GORGE[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), g = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (g < gap) { gap = g; y = a[2] + (b[2] - a[2]) * t; X = a[0] + dx * t; Z = a[1] + dz * t; } }
  return [gap, y, X, Z];
};
const valeFloor = (x, z) => {
  const h = valeRaw(x, z); if (x < -554 || x > -300) return h; const [gap, y] = gorgeAt(x, z); if (gap > 15) return h;
  return h + (y - h) * (1 - smooth(gap, 3, 15)) * smooth(x, -554, -540);
};
