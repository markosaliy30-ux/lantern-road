// ---------- The east country: the plan ----------
// The big land beyond the eastern gap. It is played flat like the old land (see 00b-rise.js) and joined to it without a door or a wait.
// Only the plan is here: borders, roads, river, and who may build where. Its heights are in 02cd-eastheights.js, everything else in its own file.
const MARCH = {
  gap: { x0: 126, x1: 194, z0: -17, z1: 1 },             // the way through the old hills, on the line of the farm lane
  march: { x0: 186, x1: 884, z0: -600, z1: 330 },        // the wide country: towns, farms, woods
  fells: { x0: -280, x1: 192, z0: -600, z1: -330 },      // the high hills north of the old land
  box: { x0: -345, x1: 951, z0: -641, z1: 383 },         // all the ground that has a height (HILL)
  // Places: [x, z] the middle, r the round of level ground kept for it.
  sites: {
    stable: { name: 'Long Meadow Stables', x: 240, z: 30, r: 24 },
    oakhaven: { name: 'Oakhaven', x: 500, z: -130, r: 86 },         // the walled city
    millbrook: { name: 'Millbrook', x: 438, z: 170, r: 48 },        // a market town on the river
    thornwick: { name: 'Thornwick', x: 300, z: -400, r: 44 },       // a stone town under the fells
    fairhollow: { name: 'Fairhollow', x: 735, z: -345, r: 46 },     // a timber town in the woods
    dunmoor: { name: 'Dunmoor', x: 690, z: 210, r: 32 },            // a farming village
    mansion: { name: 'Goldcrest Hall', x: 775, z: 20, r: 64 },      // where the rich live
    emerald: { name: 'The Emerald Cave', x: -150, z: -520, r: 12 },
    keep: { name: 'The Broken Keep', x: 640, z: -540, r: 34 },
    stones: { name: 'The Listening Stones', x: 110, z: -470, r: 20 }
  },
  // Small spots kept free of trees and roads, for things to stumble upon: [x, z, r].
  nooks: [[840, -520, 16], [846, -180, 16], [600, 285, 18], [845, 280, 18], [350, -240, 20], [222, 235, 18], [226, -230, 16], [20, -560, 14], [-235, -390, 16], [560, -350, 18], [640, 60, 16], [850, -400, 14]],
  // Farmland: whole stretches given to fields and farms (08c). Nobody else plants there.
  farms: [[262, 40, 350, 250], [340, 215, 480, 316], [560, 90, 640, 200], [560, 226, 650, 268], [712, 225, 800, 316], [590, -20, 690, 10]]
};
// Roads, smoothed into short steps: the half width, then the corners.
const EAST_ROADS = [
  ['The East Road', 1.7, [112, -8], [132, -8], [160, -8], [192, -7], [240, -2], [300, -12], [352, -60], [390, -105], [418, -125]],
  ['City road', 1.7, [582, -135], [640, -160], [680, -230], [705, -290], [735, -301]],
  ['Mill road', 1.5, [505, -48], [515, 30], [525, 110], [515, 165], [484, 170]],
  ['South road', 1.5, [300, -12], [300, 24], [354, 30], [362, 100], [372, 150], [392, 168]],
  ['North road', 1.5, [300, -12], [285, -80], [262, -160], [275, -250], [295, -330], [300, -358]],
  ['Fell track', 1.1, [258, -400], [205, -420], [160, -436], [110, -444], [40, -470], [-30, -468], [-100, -490], [-140, -512]],
  ['Forest road', 1.5, [495, -212], [480, -290], [440, -345], [390, -385], [342, -398]],
  ['Keep track', 1.0, [735, -389], [722, -450], [685, -495], [664, -514]],
  ['Hall road', 1.4, [765, -308], [800, -240], [815, -140], [797, -70], [778, -42]],
  ['Hall lane', 1.5, [713, 16], [655, -35], [605, -90], [582, -135]],
  ['Dunmoor road', 1.3, [770, 82], [745, 140], [712, 188]],
  ['Barley road', 1.3, [660, 214], [600, 214], [548, 200], [515, 165]],
  ['Stable lane', 1.2, [240, -2], [240, 10]]
].map(([name, wide, ...corners]) => ({ name, wide, corners, path: eastCurve(corners) }));
// The river: out of the fells, past the city and through Millbrook, off to the south. Shallow enough to wade.
const EAST_RIVER = { wide: 4.6, deep: 1.0, path: eastCurve([[470, -640], [470, -600], [452, -520], [468, -430], [428, -330], [402, -250], [385, -180], [388, -90], [402, -20], [430, 60], [470, 110], [488, 165], [482, 230], [508, 330], [515, 372]]) };
function eastCurve(p) {                                  // steps of about 2 m along a soft curve through the corners
  const out = [], q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2); for (let k = 0; k < n; k++) out.push([q(a[0], b[0], c[0], d[0], k / n), q(a[1], b[1], c[1], d[1], k / n)]); }
  out.push(p[p.length - 1]); return out;
}
// How far a place is from any of some paths, quick to ask: pieces are sorted into 16 m squares. Beyond 30 m the answer is just 30.
function pathGap(paths) {
  const cells = new Map(), FAR = 30;
  paths.forEach((p, n) => { for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i]; for (let u = Math.floor((Math.min(a, c) - FAR) / 16); u <= Math.floor((Math.max(a, c) + FAR) / 16); u++) for (let v = Math.floor((Math.min(b, d) - FAR) / 16); v <= Math.floor((Math.max(b, d) + FAR) / 16); v++) { const id = u * 1000 + v; (cells.get(id) || cells.set(id, []).get(id)).push([a, b, c - a, d - b, n, i]); } } });
  const near = { gap: FAR, path: -1, at: 0 };            // the last answer: which path, and how far along it (in steps)
  return Object.assign((x, z) => {
    near.gap = FAR; near.path = -1; const list = cells.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)); if (!list) return FAR;
    for (const [a, b, X, Z, n, i] of list) { const t = clamp(((x - a) * X + (z - b) * Z) / (X * X + Z * Z || 1), 0, 1), g = Math.hypot(x - a - X * t, z - b - Z * t); if (g < near.gap) { near.gap = g; near.path = n; near.at = i - 1 + t; } }
    return near.gap;
  }, { near });
}
const roadGap = pathGap(EAST_ROADS.map(r => r.path));          // metres to the middle of the nearest road (see .near)
const riverMid = pathGap([EAST_RIVER.path]), riverGap = (x, z) => riverMid(x, z) - EAST_RIVER.wide * (1 + .16 * Math.sin(x * .11 + z * .07));      // metres to the bank: below 0 is water
const inEast = (x, z, m = 0) => within(MARCH.gap, x, z, m) || within(MARCH.march, x, z, m) || within(MARCH.fells, x, z, m);
const siteAt = (x, z, m = 0) => { for (const k in MARCH.sites) { const s = MARCH.sites[k]; if (Math.hypot(x - s.x, z - s.z) < s.r + m) return k; } return null; };
const nookAt = (x, z, m = 0) => MARCH.nooks.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + m);
const farmAt = (x, z, m = 0) => MARCH.farms.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m);
// Where horses wait beside the roads: hook: horses. [road, the place it leads to, which side of the road]. x, z is the middle of the rail; the horses stand toward the road, looking away from it along `turn`.
const HITCHES = [['Mill road', 'oakhaven', 1], ['South road', 'millbrook', -1], ['North road', 'thornwick', 1], ['City road', 'fairhollow', 1], ['Dunmoor road', 'dunmoor', 1], ['Hall lane', 'mansion', 1]].map(([road, site, side]) => {
  const r = EAST_ROADS.find(r => r.name === road), s = MARCH.sites[site], far = p => Math.abs(Math.hypot(p[0] - s.x, p[1] - s.z) - s.r - 8); let i = 1; r.path.forEach((p, k) => { if (k && k < r.path.length - 1 && far(p) < far(r.path[i])) i = k; });
  const [x, z] = r.path[i], X = r.path[i + 1][0] - r.path[i - 1][0], Z = r.path[i + 1][1] - r.path[i - 1][1], l = Math.hypot(X, Z), nx = -Z / l * side, nz = X / l * side; return { site, x: x + nx * (r.wide + 4.2), z: z + nz * (r.wide + 4.2), turn: Math.atan2(nx, nz) };
});
// Free ground for trees, rocks and the like: not on a road, in the river, in a town, at a reserved spot or in the fields.
const eastFree = (x, z, m = 0) => inEast(x, z, m) && x > 160 - (z < -300 ? 999 : 0) && roadGap(x, z) > 2 + m && riverGap(x, z) > 1.5 + m && !siteAt(x, z, m) && !nookAt(x, z, m) && !farmAt(x, z, m) && !MARCH.spurs?.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m) && !HITCHES.some(h => Math.hypot(x - h.x, z - h.z) < 6 + m);      // hook: farms (spurs), horses (hitching posts)
// The people of the east. Every place adds its own here while the game loads; 19-u-folk.js brings them to life. Same measures as addNpc in 19-npcs.js:
// { place: 'oakhaven', look: {...}, x, z, stops: [[task, x, z, facing, seconds, carry], ...], role } - role: 'guard', 'baker', 'butcher', 'innkeeper', 'priest', 'groom', 'noble' or nothing.
// They walk straight from stop to stop, so put a 'pass' stop at every corner.
const FOLK = [];
