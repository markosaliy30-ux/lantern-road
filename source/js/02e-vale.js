// ---------- The vale in the west: the shape of it ----------
// The top left quarter of the map: a ring of mountains round a great lake, with rocky islands, and a deep under them.
// Shared by the land, the water, the beasts and the map. It lies far beyond the old land's hill map, so nothing here is ever
// lifted by rise(): heights in the vale are REAL heights. The water's surface is y = 0; the lake bed goes down to about -150.
// Whoever stands at x < VALE.edge is in the vale; no flag is needed, and none travels between players.
//   On land:   a.base = valeFloor(x, z), a.y = height of a jump, as everywhere.
//   In water:  a.dive = true, a.base = the real height of the body (0 at the surface, negative below), a.y = 0.
const VALE = {
  edge: -600, x: -1000, z: -60,                        // everything with x below edge is the vale; the middle of the lake
  R: 185,                                              // mean radius of the lake
  bed: -150, shelf: 34,                                // the deepest floor; width of the shallow shelf round the shore
  light: { sun: -22, blue: -55, dusk: -95 },           // to here it is sunlit, blue, twilight; below that black
  pit: { x: -1055, z: -95, r: 62 },                    // the abyss, off the middle
  ledge: { x: -754, z: -28, y: 41, turn: -Math.PI / 2 },      // where the pass comes out: the first sight of the lake, looking west
  isles: [[-968, -8, 17, 9], [-1022, 34, 12, 6], [-944, -92, 13, 8], [-1078, -22, 10, 7], [-1040, -168, 11, 6]]      // x, z, radius at the water, height of the top
};
const inVale = a => a.x < VALE.edge;
const valeNoise = (x, z) => Math.sin(x * .043 + 1.7) * Math.cos(z * .037 - .6) + .5 * Math.sin(x * .091 - z * .073 + 2.2) + .25 * Math.sin(x * .19 + z * .23 + .8);      // about -1.6 to 1.6
// Metres to the outer shore: below 0 is inside the lake (the islands not counted).
const valeShore = (x, z) => { const dx = x - VALE.x, dz = z - VALE.z, a = Math.atan2(dz, dx); return Math.hypot(dx, dz * 1.12) - VALE.R * (1 + .07 * Math.sin(3 * a + .9) + .045 * Math.sin(5 * a - 1.3) + .02 * Math.sin(11 * a)); };
// 1 on the grassy eastern side, where the paths are; 0 where sheer cliffs stand straight out of the water (west and north).
const valeMild = (x, z) => { const a = Math.atan2(z - VALE.z, x - VALE.x); return smooth(Math.cos(a - .22), -.15, .55); };
const valeFloor = (x, z) => {
  const s = valeShore(x, z), n = valeNoise(x, z); let h;
  if (s > 0) {                                         // a strip of shore, then meadow slopes to the ledges in the east, or cliffs
    const mild = valeMild(x, z), slope = .9 * smooth(s, 0, 7) + 44 * smooth(s, 9, 50) * (.92 + .05 * n) + 120 * smooth(s, 78, 150), wall = 1.2 * smooth(s, 0, 5) + 105 * smooth(s, 5, 34) + 75 * smooth(s, 34, 130) + n * 5 * smooth(s, 10, 40);
    h = wall + (slope - wall) * mild;
  } else {
    const d = -s, pit = Math.hypot(x - VALE.pit.x, z - VALE.pit.z);
    h = -.9 * smooth(d, 0, 4) - 11 * smooth(d, 3, VALE.shelf) - 58 * smooth(d, VALE.shelf - 6, 88) - 22 * smooth(d, 80, 150) - 58 * smooth(VALE.pit.r + 12 - pit, 0, 48) + n * 2.6 * smooth(d, 12, 40);
    for (const [ix, iz, r, top] of VALE.isles) {        // an island is a rock standing up from the bed
      const g = Math.hypot(x - ix, z - iz) - r * (1 + .12 * Math.sin(4 * Math.atan2(z - iz, x - ix) + ix)); if (g > 46) continue;
      const rock = g < 0 ? top * (1 - (1 + g / r) ** 2) ** .8 + .2 : .2 - 9 * smooth(g, 0, 9) - 95 * smooth(g, 6, 46) ** 1.2; h = Math.max(h, rock);
    }
  }
  return h;
};
