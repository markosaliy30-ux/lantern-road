// ---------- Under the falls: the lower cave, the shape of it ----------
// South of the hall of crystals a stream runs to a brink and drops 26 m into a cavern with a black lake. In the plan it lies
// beyond the upper cave (z over 84), so every place still has one floor. Its rooms and passages are added to CAVE's own lists:
// whoever finds a way by them (Grendel) finds the way down here too. The rock itself is in 10ea-nether.js.
// tight: too narrow for Grendel. low: at the bottom. brink: up by the falls, out of reach of anybody at the bottom.
const NETHER = { z: 84, y: -66, top: -66.12, hall: [-232, 156, 42], shaft: [-250, 113, 12], lip: 101 };
const BRINK = 5, BLACK_HALL = 13, HER_ROOM = 16;       // places in CAVE.rooms
// The stair beside the falls, and the crack that comes out by the foot of the way out: x, z, height above the bottom.
const NETHER_STAIR = [[-243.8, 100, 26], [-238.2, 104.5], [-234.5, 110.6], [-220.4, 112.5], [-206.2, 119.1], [-195.1, 130.2], [-189.2, 142.1], [-187.1, 152.9, 0]];
const NETHER_CRACK = [[-172, 186, 0], [-163, 170, .3], [-157, 153], [-160, 135], [-168, 118], [-176, 102], [-181.5, 84, 26], [-182, 66, 26]];
for (const line of [NETHER_STAIR, NETHER_CRACK]) {     // the heights in between: an even climb
  let from = 0; for (let i = 1; i < line.length; i++) if (line[i][2] !== undefined) { const long = []; let sum = 0; for (let k = from + 1; k <= i; k++) long.push(sum += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1])); for (let k = from + 1; k < i; k++) line[k][2] = line[from][2] + (line[i][2] - line[from][2]) * long[k - from - 1] / sum; from = i; }
}
CAVE.rooms.push(
  { name: 'brink', x: -250, z: 95, r: 8, high: 9, brink: true },                       // 5: where the stream goes over
  ...NETHER_STAIR.slice(1).map(([x, z], i) => ({ name: 'steps', x, z, r: 1.7, high: 4, brink: i < 2, step: true })),      // 6 to 12
  { name: 'black hall', x: NETHER.hall[0], z: NETHER.hall[1], r: NETHER.hall[2], high: 47, low: true },      // 13
  { name: 'echoes', x: -172, z: 186, r: 14, high: 17, low: true },                     // 14: two rows of pillars, like a church nobody built
  { name: 'garden', x: -196, z: 226, r: 10, high: 9, low: true },                      // 15: mushrooms taller than a man
  { name: 'her room', x: -238, z: 226, r: 13, high: 14, low: true },                   // 16: a bed too large even for Grendel, and a small one beside it
  { name: 'hoard', x: -291, z: 196, r: 8, high: 7, low: true, tight: true },           // 17
  ...NETHER_CRACK.slice(1, -1).map(([x, z]) => ({ name: 'crack', x, z, r: 1.3, high: 3, tight: true, step: true })));      // 18 to 23
CAVE.ways.push([1, 5, 3.2], ...NETHER_STAIR.slice(1).map((_, i) => [5 + i, 6 + i, 1.7]), [12, 13, 2.2], [13, 14, 2.6], [13, 16, 2.8], [14, 15, 2], [15, 16, 2], [13, 17, 1.2], ...NETHER_CRACK.slice(1).map((_, i) => [i ? 17 + i : 14, i < NETHER_CRACK.length - 2 ? 18 + i : 4, 1.2]));
// The stream, along the upper floor to the brink, and the lake below it.
const STREAM = [[-257, 75.5, 1.7], [-257.5, 84, 1.5], [-253, 92, 1.7], [-250, 97, 2.2], [-250, 104, 2.4]];
const streamGap = (x, z) => { let gap = 99; for (let i = 0; i < STREAM.length - 1; i++) { const a = STREAM[i], b = STREAM[i + 1], X = b[0] - a[0], Z = b[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z), 0, 1); gap = Math.min(gap, Math.hypot(x - a[0] - X * t, z - a[1] - Z * t) - a[2] - (b[2] - a[2]) * t); } return gap; };
const ISLE = [-248, 163, 7.4];
const NETHER_PILLARS = [[-213.5, 138.5, 2.5], [-221.5, 181.5, 3.1], [-201.5, 157, 2.0], [-240, 139, 2.2], [-262.5, 150, 2.6],      // the giants of the black hall
  ...[-7.5, -2.5, 2.5, 7.5].flatMap(d => [-1, 1].map(s => [-172 + d * .447 + s * 5 * .894, 186 + d * .894 - s * 5 * .447, .85 + .12 * Math.sin(d * 3 + s)]))];      // and two rows in the hall of echoes
const netherSea = (x, z) => {                          // metres to the shore of the black lake: below 0 is water
  const a = Math.atan2(z - 158, x + 247), one = Math.hypot(x + 247, z - 158) - 21 - 1.5 * Math.sin(a * 3 + 1) - .7 * Math.sin(a * 7), two = Math.hypot(x + 244, z - 177) - 14 - Math.sin(a * 5), pool = Math.hypot(x - NETHER.shaft[0], z - 112) - 10.2, neck = Math.max(Math.abs(x + 249 - Math.sin(z * .3)) - 7, Math.abs(z - 128) - 14);
  const near = (p, q, k) => { const h = clamp(.5 + (q - p) / k / 2, 0, 1); return q + (p - q) * h - k * h * (1 - h); }, sea = near(near(one, two, 6), near(pool, neck, 4), 5);
  const others = Math.min(Math.hypot((x + 174) * 1, z - 183) - 3.4 - .4 * Math.sin(Math.atan2(z - 183, x + 174) * 4), Math.hypot(x + 231, z - 233) - 3);      // a still pool among the pillars, and one in her room
  const isle = Math.hypot(x - ISLE[0], z - ISLE[1]) - ISLE[2] - .8 * Math.sin(a * 4 + x * .2); return Math.min(Math.max(sea, -isle * 1), others);
};
const HIGH_ROOMS = [0, 1, 2, 3, 4, 5, 23].map(i => CAVE.rooms[i]), HIGH_WAYS = CAVE.ways.filter(([i, j]) => HIGH_ROOMS.includes(CAVE.rooms[i]) && HIGH_ROOMS.includes(CAVE.rooms[j]));      // what stands on the upper floor
const LOW_ROOMS = CAVE.rooms.filter((q, i) => i > 4), LOW_WAYS = CAVE.ways.slice(5);      // the same for places beyond z 84
