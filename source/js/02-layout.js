// ---------- Layout ----------
const STREET = 2.6;                                  // half width of the street
const PONDS = [[-13, -7, 5.5], [13, 9, 6.5], [12, -22, 4.5]].map(([x, z, r], i) => ({ x, z, r, p: i * 2.1 + 1 }));
const rim = (pond, a) => pond.r * (1 + .15 * Math.sin(3 * a + pond.p) + .08 * Math.sin(5 * a - pond.p * 2));
const pondAt = (x, z, margin = 0) => ruinLook.x ? undefined : PONDS.find(      // hook: nuke (ruinLook.x: boiled away)
  p => Math.hypot(x - p.x, z - p.z) < rim(p, Math.atan2(z - p.z, x - p.x)) + margin);
// Houses outside the town: [x, z, turn, width, depth, storeys, district]. They face the street.
const HOMES = [[-9.5, -23.5, 1, 5, 4, 1, 'gate'],
  [-9.5, 48, 1, 6.2, 4.6, 2, 'hamlet'], [9.5, 51, -1, 6, 4.4, 1, 'hamlet'], [-9.5, 59, 1, 5.6, 4.4, 1, 'hamlet'], [9.5, 62, -1, 6.2, 4.6, 2, 'hamlet'],
  [-9.5, -71, 1, 5.6, 4.4, 1, 'far north'], [9.5, -70, -1, 6.2, 4.6, 2, 'far north'],
  [31, 30, -1, 6.4, 4.6, 1, 'farm'], [-34, -18, 1, 5.4, 4.2, 1, 'woods']];
const GARDEN = [24.2, 37.4, 3.6, 2.8];               // the farm's vegetable patch: centre and half size
const TRACKS = [[2.6, 28, 30], [-31, -2.6, -18]];     // footpaths to the outlying houses: from x, to x, at z
const onTrack = (x, z, m) => TRACKS.some(([a, b, at]) => x > a - m && x < b + m && Math.abs(z - at - Math.sin(x * .3) * .5) < .75 + m);
const atHome = (x, z, m) => HOMES.some(h => Math.hypot(x - h[0], z - h[1]) < (h[6] === 'farm' || h[6] === 'woods' ? 6.9 : 4.3) + m) || (Math.abs(x - GARDEN[0]) < GARDEN[2] + m && Math.abs(z - GARDEN[1]) < GARDEN[3] + m);
// How deep in the woods a place is, 0 to 1. The street, houses and a few glades stay open.
const woods = (x, z) => {
  const n = Math.sin(x * .071 + 1.3) * Math.cos(z * .063 - .4) + Math.sin(x * .031 - z * .047 + 2) * .7 + Math.sin(x * .17 + z * .13) * .22;
  return smooth(n + Math.max(Math.abs(x), Math.abs(z)) / 75, .1, .45) * smooth(Math.abs(x), 9, 17);
};
const clearOfAll = (x, z, m) => Math.abs(x) > STREET + m && !inTown(x, z, m) && !atHome(x, z, m) && !onTrack(x, z, m * .6) && !pondAt(x, z, m) && Math.abs(x) < HALF - .3 && Math.abs(z) < HALF - .3;
function spot(margin, place) {                       // a random free position
  for (let i = 0; ; i++) {                           // if the preferred area is full, look anywhere
    const [x, z] = place && i < 60 ? place() : [between(-HALF, HALF), between(-HALF, HALF)];
    if (clearOfAll(x, z, margin)) return [x, z];
  }
}

// ----- The farmland and the gateway, added around the older part of the map -----
// Everything here keeps to 8 m squares, so one square of wheat can be drawn over and over.
const LANES = [[2.6, -9.5, 112, -8], [112, -88, 112, 78], [2.6, -88, 112, -88], [-2.6, 22, -174, 22],
  [-2.6, -88, -62, -88], [-62, -88, -146, -136], [-171, 22, -171, -66], [-171, -66, -146, -136], [-171, 22, -202, 27]];   // cart tracks: from x,z to x,z
// The footpath to the pass in the west, and the mouth of the pass itself, facing east.
const PASS = { x: -298.6, z: -36, turn: Math.PI / 2, way: [[-172.4, -37], [-184, -37.5], [-198, -41], [-214, -42.5], [-232, -39.5], [-248, -40.5], [-262, -38], [-276, -34.5], [-288, -35.5], [-299, -36]] };
const passGap = (x, z) => { if (x < -305 || x > -168 || z < -52 || z > -24) return 99; let least = 99; for (let i = 1; i < PASS.way.length; i++) { const [a, b] = PASS.way[i - 1], X = PASS.way[i][0] - a, Z = PASS.way[i][1] - b, t = clamp(((x - a) * X + (z - b) * Z) / (X * X + Z * Z), 0, 1); least = Math.min(least, Math.hypot(x - a - X * t, z - b - Z * t)); } return x < -290 ? Math.min(least, Math.hypot(x + 299, z + 36) - 4.5) : least; };
const FIELDS = [[92, -4, 108, 28, 'wheat'], [92, 44, 108, 60, 'cabbage'], [92, 60, 108, 84, 'stubble'],
  [116, -4, 132, 12, 'stubble'], [116, 12, 132, 44, 'barley'], [116, 60, 132, 84, 'wheat'],
  [92, -36, 108, -12, 'barley'], [92, -60, 108, -36, 'plough'], [116, -44, 132, -12, 'wheat'], [116, -84, 132, -44, 'pasture'],
  [36, -140, 60, -100, 'wheat'], [60, -140, 84, -116, 'cabbage'], [92, -140, 124, -100, 'barley'], [60, -116, 84, -100, 'stubble'],
  [-156, 44, -132, 68, 'wheat'], [-124, 44, -100, 60, 'cabbage'], [-164, -36, -140, -12, 'barley'], [-132, -36, -108, -12, 'pasture']];
// Brackenford, the second town: houses on both sides of a market place, and a chapel.
const FORD = [[-116, 11, 0, 6, 4.4, 1, 'ford north'], [-124.5, 11, 0, 6.2, 4.6, 2, 'ford north'], [-144, 11, 0, 6.2, 4.6, 2, 'ford west'], [-153, 11, 0, 5.6, 4.4, 1, 'ford west'],
  [-117, 33, 2, 6.2, 4.6, 2, 'ford south'], [-126, 33, 2, 6, 4.4, 1, 'ford south'], [-136, 33, 2, 7, 4.6, 2, 'ford south'], [-146, 33, 2, 5.6, 4.4, 1, 'ford west']];
const inFord = (x, z, m = 0) => x > -158 - m && x < -110 + m && z > 3 - m && z < 37.5 + m;
const FARMS = [[100.5, 37, 1, 6.4, 4.6, 1, 'south farm'], [100.5, -69, 1, 6.6, 4.6, 2, 'north farm'], [121.5, 55.5, -1, 5.8, 4.4, 1, 'mill']];
const BARNS = [[95.5, 33, 0], [95.5, -74.5, 0]], MILL = [125, 48.5];
const ARENA = { gate: -96, near: -98, far: -138, half: 20 };   // the walled court at the end of the road
const laneGap = (x, z) => Math.min(...LANES.map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / l / l, 0, 1); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); }));
const inField = (x, z, m = 0) => FIELDS.find(f => x > f[0] - m && x < f[2] + m && z > f[1] - m && z < f[3] + m);
const inArena = (x, z, m = 0) => Math.abs(x) < ARENA.half + 3 + m && z < ARENA.gate + 4 + m && z > ARENA.far - 3 - m;
const oldLand = (x, z) => Math.abs(x) < HALF && Math.abs(z) < HALF;
const openGround = (x, z, m) => !inFord(x, z, m) && laneGap(x, z) > 1.25 + m && !inArena(x, z, m) && !inField(x, z, m * .6) && Math.abs(x) + (z < ARENA.gate ? 99 : 0) > STREET + m
  && !FARMS.some(f => Math.hypot(x - f[0], z - f[1]) < 5.4 + m) && !BARNS.some(b => Math.hypot(x - b[0], z - b[1]) < 5.6 + m) && Math.hypot(x - MILL[0], z - MILL[1]) > 4 + m
  && inLand(x, z, .3) && !nearPeak(x, z, m) && (x > -160 || lakeGap(x, z) > 1.6 + m && Math.hypot(x - CAVE.exit.x, z - CAVE.exit.z) > 4 + m);
const oldShire = (x, z) => within(SHIRE, x, z) && !(x < -80 && z < -84);     // ground that was planted before the dark wood grew
// Run some map-making without disturbing the random numbers everything after it depends on.
const aside = (start, make) => { const keep = seed; seed = start; const made = make(); seed = keep; return made; };
