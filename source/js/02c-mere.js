// ---------- The mere and the cave under it: the shape of both ----------
// Shared by the water, the swimmers, the cave walls, the map and whatever lives down there.
const MERE = { x0: -300, x1: -172, z0: -60, z1: 116 };          // the south-west corner of the land
// Two overlapping rounds, a very slight figure of eight. The whirlpool turns in the middle.
const LAKE = { x: -236, z: 28, lobes: [[-236, 11, 36], [-236, 47, 33]], mouth: 1.7, pull: 30, y: -.35 };   // mouth: radius of the hole, about three people wide
const lakeGap = (x, z) => {                                     // metres to the shore: below 0 is water
  const [a, b] = LAKE.lobes.map(([cx, cz, r]) => Math.hypot(x - cx, z - cz) - r * (1 + .025 * Math.sin(5 * Math.atan2(z - cz, x - cx) + cz))), k = 7, h = clamp(.5 + (b - a) / k / 2, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};
const whirlGap = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z);
// The cave: round chambers joined by passages, all at the bottom of the world. x, z are map places, y is the floor's height.
// Somebody in it has a.cave = true and a.base = caveFloor(...). Nothing outside is drawn from in here.
const CAVE = {
  y: -40,
  rooms: [
    { name: 'plunge', x: -236, z: 28, r: 15, high: 26 },        // under the whirlpool: the falling water and the shaft of light
    { name: 'crystals', x: -252, z: 66, r: 14, high: 15 },      // the great hall of blue crystals
    { name: 'mirror', x: -206, z: 60, r: 11, high: 10 },        // still ponds
    { name: 'den', x: -262, z: -6, r: 13, high: 12 },           // where Grendel keeps
    { name: 'stair', x: -182, z: 62, r: 4.5, high: 5 }          // the foot of the way out
  ],
  ways: [[0, 1, 2.6], [0, 2, 2.2], [0, 3, 2.8], [1, 3, 1.9], [2, 4, 1.5]],     // from room, to room, half width (1-3 is the back way round)
  exit: { x: -169, z: 60, turn: 0 },                            // the little hole in the rocks outside Brackenford
  ponds: [[-229, 36, 4.2], [-243, 19, 3], [-257, 73, 3.6], [-203, 66, 3.8], [-211, 54, 2.8]]
};
// Metres to the cave's wall: below 0 is open floor.
// bottom: for somebody at the bottom of the falls, who cannot reach what is up at the brink. him: only where Grendel fits.
function caveGap(x, z, bottom = false, him = false) {
  if (z < -400) return gemOpen(x, z);                 // hook: emerald (02cd-emerald.js)
  let gap = 1e9; const up = z < NETHER.z;              // no room of one floor reaches past the line between them, only the passages do
  for (const q of up ? HIGH_ROOMS : LOW_ROOMS) if (!(bottom && q.brink || him && q.tight)) gap = Math.min(gap, Math.hypot(x - q.x, z - q.z) - q.r);
  for (const way of up ? HIGH_WAYS : LOW_WAYS) { const a = CAVE.rooms[way[0]], b = CAVE.rooms[way[1]]; if (bottom && (a.brink || b.brink) || him && (a.tight || b.tight)) continue; const X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1); gap = Math.min(gap, Math.hypot(x - a.x - X * t, z - a.z - Z * t) - way[2]); }
  return gap;
}
// caveFloor(x, z), the height of the floor, is with the rock in 10e-cave.js.
