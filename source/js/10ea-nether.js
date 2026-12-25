// ---------- Under the falls: the lower cave ----------
// Its plan is in 02ca-nether.js. It is made like the cave above (10e-cave.js): one sum for the rock, one for the floor, light baked
// into every point, grown a little at a time while somebody is in the upper cave. It has its own root, shown only near it.
const nether = { root: new THREE.Group(), built: false, work: null, wet: null, air: null, k: 0, fov: 0, dark: 0, told: {} };
nether.root.visible = false; nether.root.layers.set(2); scene.add(nether.root);
function netherCull() {                                // called once the camera stands: the cave above is only drawn when you look towards it
  if (mine.cave && nether.built && camera.position.z > 86) { camera.getWorldDirection(ON.look ||= V(0, 0, 0)); if (ON.look.z > .8) cave.root.visible = false; }
}
const netherSide = () => mine.z > 88, caveLevel = () => netherSide() ? NETHER.top : CAVE.y + POOL_TOP;      // which water you look at, and how high it stands
const NET_LOW = CAVE.rooms.filter(q => q.low), NET_PATHS = CAVE.ways.filter(([i, j]) => (CAVE.rooms[i].low || i === 12) && CAVE.rooms[j].low);
const segGap = (a, b, x, z, w) => { const X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1); return Math.hypot(x - a.x - X * t, z - a.z - Z * t) - w; };
for (const line of [NETHER_STAIR, NETHER_CRACK]) { line.at = [0]; for (let i = 1; i < line.length; i++) line.at.push(line.at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); }
const STEP = { n: 104, rise: .25, run: NETHER_STAIR.at.at(-1) / 104 }, ON = { gap: 0, y: 0, far: 0 };
function onLine(line, x, z, w) {                       // how far from the line's edge, how high it is there (above the bottom), and how far along
  let best = 1e9; for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], X = b[0] - a[0], Z = b[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z), 0, 1), d = Math.hypot(x - a[0] - X * t, z - a[1] - Z * t); if (d < best) { best = d; ON.y = a[2] + (b[2] - a[2]) * t; ON.far = line.at[i] + (line.at[i + 1] - line.at[i]) * t; } }
  ON.gap = best - w; return ON;
}
const shaftGap = (x, z) => Math.hypot(x - NETHER.shaft[0], z - NETHER.shaft[1]) - NETHER.shaft[2];
const brinkGap = (x, z) => { const a = CAVE.rooms[1], b = CAVE.rooms[BRINK]; return Math.min(Math.hypot(x - b.x, z - b.z) - b.r, segGap(a, b, x, z, 3.2)); };
const netherOpen = (x, z, bottom) => Math.min(caveGap(x, z, bottom), shaftGap(x, z));
const streamBed = (x, z, y) => y + (-.62 - y) * melt(streamGap(x, z), .5, -1);
function netherFloor(x, z) {
  let low = shaftGap(x, z), high = 1e9; if (low > 0) { for (const q of NET_LOW) low = Math.min(low, Math.hypot(x - q.x, z - q.z) - q.r - .4); for (const [i, j, w] of NET_PATHS) low = Math.min(low, segGap(CAVE.rooms[i], CAVE.rooms[j], x, z, w)); }
  let y = .2 + .2 * Math.sin(x * .21 + 1) * Math.sin(z * .17) + .07 * Math.sin(x * .9 - z * .7);
  if (low > -3.5) {
    const brink = z < 108 ? brinkGap(x, z) : 99, cleft = x > -186 ? onLine(NETHER_CRACK, x, z, 1.2).gap : 99, s = z < 160 ? onLine(NETHER_STAIR, x, z, 1.7) : null;
    if (s && s.gap < Math.min(low, brink, cleft) + (s.far > STEP.run && brink < 0 ? .5 : 0) && low > 0) { const u = s.far / STEP.run, i = Math.floor(u); return NETHER.y + Math.max(y, 26 - STEP.rise * (i + melt(u - i, .7, 1))); }
    if (x > -186) { const c = onLine(NETHER_CRACK, x, z, 1.2); if (c.gap < low && c.gap < 9) return NETHER.y + (c.far > NETHER_CRACK.at[6] - .1 ? 26.12 : Math.max(y, c.y + .12)); }
    if (brink < low && low > 0) return CAVE.y + streamBed(x, z, .12 + .1 * Math.sin(x * .41 + 1) * Math.sin(z * .37) + .05 * Math.sin(x * 1.1 - z * .8));
  }
  const s = netherSea(x, z); if (s < 1.8) { const deep = z > 214 || x > -190 ? .45 : z < 122 ? 4.4 : 3; y += (-.3 - y) * melt(s, 1.8, -.4); y -= deep * melt(s, .2, deep < 1 ? -2 : -6); }
  return NETHER.y + y;
}
// ----- The rock -----
let nD = 1e9, nBest = 1e9, nRef = 0, nRough = 1;       // the wall so far; the nearest room's floor, and how rough it is
const scoop = (d, k, ref, rough) => { if (d < nBest) { nBest = d; nRef = ref; nRough = rough; } nD = blend2(nD, d, k); };
const pill = (rr, h, r, straight, high) => h < straight ? rr - r : dome(rr * rr, h - straight, r, high - straight);
function netherShape(x, y, z) {
  const h = y - NETHER.y, H = y - CAVE.y; nD = nBest = 1e9; nRef = NETHER.y; nRough = 1;
  if (z < 112) { for (const i of [1, 5]) { const q = CAVE.rooms[i], X = x - q.x, Z = z - q.z; if (Math.abs(X) < 20 && Math.abs(Z) < 20) scoop(dome(X * X + Z * Z, H, q.r + .35, q.high), 2.4, CAVE.y, 1); }
    const a = CAVE.rooms[1], b = CAVE.rooms[5], X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1), dx = x - a.x - X * t, dz = z - a.z - Z * t; scoop(dome(dx * dx + dz * dz, H, 3.6, 3.2 * 1.35 + 2 + Math.sin(t * 9 + 1) * .5), 1.6, CAVE.y, 1); }
  { const X = x - NETHER.shaft[0], Z = z - NETHER.shaft[1], rr = Math.hypot(X, Z); if (rr < 30) scoop(pill(rr, h, 12.4, 24, 38), 3, NETHER.y, 1.2); }
  { const X = x - NETHER.hall[0], Z = z - NETHER.hall[1], rr = Math.hypot(X, Z); if (rr < 62) { const a = Math.atan2(Z, X); scoop(pill(rr, h, 42.7 + (2 + 1.6 * Math.sin(a * 3 + .7) + 1.2 * Math.sin(a * 7)) * melt(h, 2, 12), 16, 47), 3, NETHER.y, 2); } }
  for (let i = 14; i < 18; i++) { const q = CAVE.rooms[i], X = x - q.x, Z = z - q.z; if (Math.abs(X) < q.r + 12 && Math.abs(Z) < q.r + 12) scoop(dome(X * X + Z * Z, h, q.r + .45, q.high), 2.4, NETHER.y, 1); }
  for (const [i, j, w] of NET_PATHS) { const a = CAVE.rooms[i], b = CAVE.rooms[j], X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1), dx = x - a.x - X * t, dz = z - a.z - Z * t, d2 = dx * dx + dz * dz; if (d2 < 220) scoop(dome(d2, h, w + .45, w * 1.5 + 2 + Math.sin(t * 11 + i) * .6), 1.6, NETHER.y, w < 1.5 ? .4 : .8); }
  if (z < 162 && x > -249) { const s = onLine(NETHER_STAIR, x, z, 0); if (s.gap < 12) scoop(dome(s.gap * s.gap, y - NETHER.y - s.y, 2.5, 5), 1.8, NETHER.y + s.y, .5); }
  if (x > -188) { const c = onLine(NETHER_CRACK, x, z, 0); if (c.gap < 12) scoop(dome(c.gap * c.gap, h - c.y, 1.6, 3.62), 1.2, NETHER.y + c.y, .3); }
  return nD;
}
// What stays solid whatever is hollowed out beside it: the rock under the stair, the brink and the crack.
function netherSolid(x, y, z) {
  let d = -9; const h = y - NETHER.y;
  if (z < 162 && x > -249) { const s = onLine(NETHER_STAIR, x, z, 1.7); d = Math.max(d, Math.min(.75 - s.gap, s.y - .55 - h, s.far > NETHER_STAIR.at[7] - .1 ? -1 : 9)); }
  if (z < 108) d = Math.max(d, Math.min(1.5 - brinkGap(x, z), shaftGap(x, z) + .25, 25.55 - h + (streamGap(x, z) < .6 ? -.5 : 0)));
  if (x > -188) { const c = onLine(NETHER_CRACK, x, z, 1.2); d = Math.max(d, Math.min(1 - c.gap, c.y - .4 - h)); }
  return d;
}
function netherPillars(d, x, y, z, rough) {
  const h = y - NETHER.y; for (let i = 0; i < NETHER_PILLARS.length; i++) { const [cx, cz, r] = NETHER_PILLARS[i], X = x - cx, Z = z - cz, big = i < 5, m = big ? 13 : 6; if (Math.abs(X) > m || Math.abs(Z) > m) continue;
    const a = Math.atan2(Z, X), flute = Math.sin(a * 5 + h * .07 + cx) * .12 * r + Math.sin(a * 11 - h * .05) * .04 * r; d = -blend2(-d, Math.hypot(X, Z) - r - (big ? .0055 : .017) * (h - (big ? 20 : 7)) ** 2 - flute - (big ? .22 : .07) * Math.sin(h * (big ? .9 : 1.8) + cx) - rough, big ? 1.6 : .8); }
  return d;
}
function netherField(x, y, z, bare) {
  let d = netherShape(x, y, z); if (d > 5) return d; const ref = nRef, tame = nRough;
  if (d > -9) {
    const h = y - ref, high = melt(h, 1.6, 6), shelf = y * .62 + lump3(x * .13, y * .1, z * .13) * 1.6, s = shelf - Math.floor(shelf);
    let rough = lump3(x * .2, y * .24, z * .2) * 1.5 + lump3(x * .5 + 9, y * .46, z * .5) + (s < .7 ? s / .7 : (1 - s) / .3) * .75 - .35; rough = rough * Math.min(1.25, tame) + (tame > 1 ? lump3(x * .065, y * .05, z * .065) * 3.4 : 0); d += rough > 0 ? rough * high : rough * (.45 + .55 * high) * (tame > 1 ? high : 1);
  }
  if (!bare && d < 3) d = netherPillars(d, x, y, z, d > -9 ? lump3(x * .5, y * .4, z * .5) * .16 : 0);
  if (z < 162 && x > -249) { const s = onLine(NETHER_STAIR, x, z, 0), up = y - NETHER.y - s.y; if (s.gap < 5 && up > -1 && up < 6) d = blend2(d, dome(s.gap * s.gap, up, 1.9, 3.7), .7); }      // room to walk
  const solid = netherSolid(x, y, z); return solid > -2 ? -blend2(-d, -solid, .5) : d;
}
const netherLights = [], WARM = [1, .60, .22], ROSE = [1, .40, .24], CREAM = [.95, .80, .50], PALE = [.36, .70, .74];
const NETHER_BALL = new THREE.Sphere(V(-228, NETHER.y + 24, 163), 118);
// Cut into squares that share their points, so that only what is in view is drawn.
function* inSquares(g, material, shaded) {
  const p = g.attributes.position.array, n = p.length / 3, cells = new Map(), at = g.index?.array, count = at ? at.length : n, group = new THREE.Group(); for (let i = 0; i < count; i += 3) { const v = at ? at[i] : i, k = Math.floor((p[v * 3] + 304) / 38) * 9 + Math.floor((p[v * 3 + 2] - 82) / 41); (cells.get(k) || cells.set(k, []).get(k)).push(v, at ? at[i + 1] : i + 1, at ? at[i + 2] : i + 2); if (i % 3000 === 0) yield; }
    for (const list of cells.values()) { const part = new THREE.BufferGeometry(); for (const k in g.attributes) part.setAttribute(k, g.attributes[k]); part.setIndex(new THREE.BufferAttribute(new Uint32Array(list), 1)); const box = new THREE.Box3(), v = V(0, 0, 0); for (const i of list) box.expandByPoint(v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); part.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(part, material); m.matrixAutoUpdate = false; m.receiveShadow = shaded; group.add(m); yield; } return group;
}
function* buildNether() {
  let own = 48611; const R = () => (own = (own * 16807) % 2147483647) / 2147483647, among = (a, b) => a + R() * (b - a), add = o => { o.traverse(m => m.layers.set(2)); o.matrixAutoUpdate = false; o.updateMatrix(); nether.root.add(o); return o; };
  const lights = netherLights, rooms = CAVE.rooms, hall = rooms[BLACK_HALL], caps = [], lichen = [], solid = (x, z, r) => caveSolids.push([x, z, r]), floorNear = (x, z, y) => Math.abs(caveFloor(x, z) - y) < .8;
  const dir = V(0, 0, 0), slopeAt = (x, y, z, e = .6) => dir.set(netherField(x - e, y, z) - netherField(x + e, y, z), netherField(x, y - e, z) - netherField(x, y + e, z), netherField(x, y, z - e) - netherField(x, y, z + e)).normalize();
  // ----- What gives light: mushrooms on the ground, lichen on the walls, a last few blue crystals at the brink -----
  const q = new THREE.Quaternion(), euler = new THREE.Euler();
  const patch = (x, z, n, size, tone, power, wide = 1.1) => {      // a family of them round one big one
    const y0 = caveFloor(x, z), sea = z > 108 ? netherSea(x, z) : 9; if (sea < -.6) return;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + among(-.5, .5), r = i ? (.25 + Math.sqrt(i / n)) * wide * Math.max(.5, size * .55) : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y = caveFloor(X, Z), s = i ? size * among(.16, .55) : size; if (Math.abs(y - y0) > .6 || y < NETHER.top - .1 && z > 108) continue;
      const fat = s * among(.8, 1.15) * (s > 1.4 ? .82 : 1), h = s * among(.85, 1.15); q.setFromEuler(euler.set(among(-.14, .14) + Math.sin(a) * .16 * (i ? 1 : 0), R() * 6.3, among(-.14, .14) - Math.cos(a) * .16 * (i ? 1 : 0)));
      caps.push({ m: new THREE.Matrix4().compose(V(X, y - .04 * s, Z), q, V(fat, h, fat)), big: s > .85, tone: tone.map(v => v * among(.8, 1.1)) }); if (s > .8) solid(X, Z, s * .13 + .05);
    }
    lights.push([x, y0 + size * .72, z, tone, power]);
  };
  const toWall = (x, z, a, h) => { const c = Math.cos(a), s = Math.sin(a); let r = .5; while (r < 60 && netherField(x + c * r, h, z + s * r) < -.12) r += Math.max(.12, -netherField(x + c * r, h, z + s * r) * .6); return [x + c * r, h, z + s * r]; };
  const lichenAt = (p, power) => { const n = slopeAt(...p); lichen.push([p[0], p[1], p[2], 2.2 + R() * 3]); lights.push([p[0] + n.x * 1.1, p[1] + n.y * 1.1, p[2] + n.z * 1.1, PALE, power]); };
  // Along the shore and the walls of the black hall
  for (const [x, z, n, s, w, c] of [[-219.5, 150.5, 13, 3.4, 5.4, WARM], [-207, 146, 9, 1.5, 2.6, CREAM], [-223, 165.5, 9, 1.2, 2.2, WARM], [-210.5, 170, 12, 4.3, 6, ROSE], [-198, 171, 8, 1.1, 2, WARM], [-228, 193.5, 11, 2.6, 4, CREAM], [-246, 194.2, 9, 1.4, 2.6, WARM], [-263.5, 183.5, 11, 2.9, 4.4, WARM], [-270.6, 160, 9, 1.3, 2.4, ROSE], [-271, 146, 10, 2.3, 3.6, WARM], [-259.6, 131.4, 8, 1.2, 2.2, CREAM], [-228, 122.5, 11, 2.2, 3.6, WARM], [-218, 128.5, 7, .9, 1.7, ROSE], [-203, 136, 9, 1.7, 2.7, WARM], [-194.5, 149, 8, 1.0, 2, CREAM], [-212.5, 189.5, 8, 1.4, 2.4, WARM], [-244.6, 168.8, 7, .9, 1.5, CREAM], [-236.4, 116.6, 7, 1.0, 1.8, CREAM], [-262.6, 118.6, 7, .9, 1.7, WARM]]) { patch(x, z, n, s, c, w); yield; }
  for (let i = 0; i < 30; i++) { const a = i * 2.4 + among(-.3, .3), r = 40.6 - R() * 2, x = hall.x + Math.cos(a) * r, z = hall.z + Math.sin(a) * r; if (netherSea(x, z) > .8 && !onWay(x, z, .3)) patch(x, z, 5, among(.3, .75), R() < .6 ? WARM : CREAM, 1.1); yield; }
  // The garden, the hall of echoes, her room, the hoard, the passages
  { const g = rooms[15]; for (const [x, z, s, c] of [[-1, 2.5, 4.4, WARM], [5.2, -3.4, 3.5, ROSE], [-6, -2.2, 3.1, CREAM], [4.6, 5.8, 2.7, WARM], [-5.4, 6, 2.2, ROSE], [7.8, 1.6, 1.8, CREAM], [-8.2, 1.8, 1.4, WARM], [1.6, -7.6, 1.5, WARM], [0, 8.6, 1.3, CREAM]]) { patch(g.x + x, g.z + z, 10, s, c, 1.7 + s * .62, 1.25); yield; } }
  { const e = rooms[14]; for (const [x, z, s, c, w] of [[7, 10.4, 1.1, CREAM, 2.1], [-11, 5, .8, CREAM, 1.8], [11.6, -5.4, .9, CREAM, 2], [-6, -11, .7, CREAM, 1.7], [-1.4, 12.4, .6, WARM, 1.3], [12.8, 2.6, .5, CREAM, 1.2]]) patch(e.x + x, e.z + z, 7, s, c, w); }
  { const n = rooms[HER_ROOM]; for (const [x, z, s, w] of [[11.4, 3, .7, 1.3], [-10.6, 6.4, .5, 1], [3.4, -11.6, .6, 1.1]]) patch(n.x + x, n.z + z, 6, s, ROSE, w); }
  { const o = rooms[17]; for (const [x, z, s, w] of [[-5.6, -4, 1.3, 2.6], [-2, 6.6, .9, 2.2], [6.2, 3.8, .5, 1.2]]) patch(o.x + x, o.z + z, 8, s, WARM, w); }
  for (const [i, j, w] of NET_PATHS) { const a = rooms[i], b = rooms[j], X = b.x - a.x, Z = b.z - a.z, l = Math.hypot(X, Z), from = (a.r + 2) / l, to = (l - b.r - 2) / l; if (i < 13 || to < from) continue; for (let k = 0; k < 3; k++) { const t = from + (to - from) * (k + .5) / 3, s = k % 2 ? 1 : -1; patch(a.x + X * t - Z / l * (w - .15) * s, a.z + Z * t + X / l * (w - .15) * s, 4, among(.22, .45), k % 2 ? WARM : CREAM, 1); } yield; }
  for (const [line, w, gap, off] of [[NETHER_STAIR, 1.7, 7.4, 1], [NETHER_CRACK, 1.2, 8.5, 1]]) for (let far = 5, n = 0; far < line.at.at(-1) - 3; far += gap, n++) {      // beside the ways up, against the wall
    let i = 0; while (far > line.at[i + 1]) i++; const a = line[i], b = line[i + 1], l = line.at[i + 1] - line.at[i], t = (far - line.at[i]) / l, X = (b[0] - a[0]) / l, Z = (b[1] - a[1]) / l, s = line === NETHER_STAIR ? -1 : n % 2 ? 1 : -1, x = a[0] + (b[0] - a[0]) * t - Z * (w - .1) * s, z = a[1] + (b[1] - a[1]) * t + X * (w - .1) * s; if (z < 85) continue; patch(x, z, 4, among(.25, .5), n % 3 === 1 ? ROSE : WARM, 1.25); yield;
  }
  for (let i = 0; i < 46; i++) { lichenAt(toWall(hall.x + among(-14, 14), hall.z + among(-14, 14), i * 2.4 + among(-.3, .3), NETHER.y + (i % 3 ? among(1, 9) : among(9, 24))), among(1.2, 2.3)); yield; }
  for (const [i, n, top] of [[14, 9, 9], [16, 6, 7], [15, 4, 5], [17, 2, 4]]) for (let k = 0; k < n; k++) lichenAt(toWall(rooms[i].x, rooms[i].z, k * 2.4 + 1, NETHER.y + among(1, top)), 1.2);
  for (const [x, z] of NETHER_PILLARS) for (let k = 0; k < 3; k++) { const a = R() * 6.3; lights.push([x + Math.cos(a) * 4.4, NETHER.y + among(1.5, 14), z + Math.sin(a) * 4.4, PALE, .9]); lichen.push([x + Math.cos(a) * 3, NETHER.y + among(1.5, 12), z + Math.sin(a) * 3, 3]); }
  const crystals = [], blue = [[.05, .27, .95], [.10, .55, 1.0]], side = V(0, 0, 0);
  const crystal = (p, size, count) => { const up = slopeAt(...p).clone(), tone = blue[R() < .5 ? 0 : 1]; for (let i = 0; i < count; i++) { const s = i ? size * among(.3, .8) : size, a = i * 2.4; side.set(Math.cos(a), .001, Math.sin(a)).cross(up).normalize(); const way = up.clone().applyAxisAngle(side, i ? among(.3, 1) : .08), w = s * among(.09, .13); crystals.push({ m: new THREE.Matrix4().compose(V(...p).addScaledVector(way, -s * .25), new THREE.Quaternion().setFromUnitVectors(UP, way), V(w, s, w)), tone: tone.map(v => v * among(.85, 1.1)), size: [w, s] }); } lights.push([p[0] + up.x * size * .6, p[1] + up.y * size * .6, p[2] + up.z * size * .6, tone, 1.2 + size]); };
  { const b = rooms[BRINK]; for (let i = 0; i < 16; i++) { const a = Math.PI + i / 15 * Math.PI; crystal(toWall(b.x, b.z, a + among(-.1, .1), CAVE.y + among(.5, 5)), among(.5, 1.9), 7); yield; } crystal(toWall(-250, 105, 2.9, CAVE.y + 1.4), 1.8, 9); crystal(toWall(-250, 105, .25, CAVE.y + 3), 1.5, 8); crystal(toWall(-250, 108, 2.4, CAVE.y - 6), 1.2, 7); crystal(toWall(-254, 86, 3.3, CAVE.y + .8), .8, 6); }
  { const e = rooms[14]; void e; }
  // ----- Hanging and standing stone, loose rock, the parapet along the stair -----
  const loose = [], spike = (x, y, z, long, wide, down) => { const g = new THREE.ConeGeometry(1, 1, 7, 5, true), p = g.attributes.position, s = R() * 9; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, k = Math.pow(1 - t, .75) * (1 + .16 * Math.sin(t * 17 + s) + .1 * Math.sin(p.getX(i) * 9 + s)); p.setXYZ(i, p.getX(i) * k + Math.sin(t * 3 + s) * t * .06, t, p.getZ(i) * k); } g.scale(wide, down ? -long : long, wide).translate(x, y + (down ? .3 : -.15), z); g.deleteAttribute('uv'); loose.push(g.toNonIndexed()); };
  const boulder = [0, 1].map(d => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .25 * Math.sin(p.getX(i) * 4 + p.getY(i) * 3) * Math.cos(p.getZ(i) * 4); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .72, p.getZ(i) * k); } g.deleteAttribute('uv'); return g; });
  const stone = (x, z, s, sunk = .2) => { loose.push(boulder[s > .8 ? 1 : 0].clone().applyMatrix4(matrix(V(x, caveFloor(x, z) + s * sunk, z), R() * 6, s, R() * .5, R() * .5))); };
  for (const [i, n, m] of [[5, 26, 8], [14, 54, 13], [15, 22, 9], [16, 40, 12], [17, 14, 7]]) for (let k = 0; k < n; k++) { const room = rooms[i], a = R() * 6.3, r = Math.sqrt(R()) * m, x = room.x + Math.cos(a) * r, z = room.z + Math.sin(a) * r, y0 = i === 5 ? CAVE.y : NETHER.y; if (i === 5 && shaftGap(x, z) < 1) continue; let y = y0 + 2; while (netherField(x, y, z) < 0 && y < y0 + 24) y += .3; const high = y - y0, big = Math.pow(R(), 2.2); if (high > 2.8 && high < 23) spike(x, y, z, Math.min(high - 2.7, .35 + big * room.high * .36), .1 + big * .42, true); if (k % 6 === 0) yield; }
  for (let i = 0, n = 0; i < 1500 && n < 215; i++) {      // along the foot of the walls, and broken rock out on the floor
    const room = R() < .62 ? hall : rooms[14 + Math.floor(R() * 4)], a = R() * 6.3, r = room.r * (room === hall ? Math.sqrt(among(.2, .99)) : among(.72, .98)), x = room.x + Math.cos(a) * r, z = room.z + Math.sin(a) * r, edge = -caveGap(x, z), s = R() < .2 ? among(.45, edge < 2.5 ? 1.7 : 1.0) : among(.1, .35), sea = netherSea(x, z); if (edge < .1 || s > .4 && (onWay(x, z, .5) || edge > 9 && R() < .8) || sea < -1 && s < .6) continue;
    n++; stone(x, z, s); if (s > .4) solid(x, z, s * .78); if (n % 10 === 0) yield; }
  for (let i = 0; i < 26; i++) { const a = R() * 6.3, r = hall.r * among(.86, .99), x = hall.x + Math.cos(a) * r, z = hall.z + Math.sin(a) * r; if (onWay(x, z, .6) || netherSea(x, z) < .5) continue; const w = among(.3, .95); spike(x, caveFloor(x, z), z, w * among(2.4, 4.4), w, false); solid(x, z, w * .8); }
  yield; { const line = NETHER_STAIR, wide = 1.7;
    for (let far = 9, k = 0; far < line.at.at(-1) - 4; far += among(.55, 1.25), k++) { let i = 0; while (far > line.at[i + 1]) i++; const a = line[i], b = line[i + 1], l = line.at[i + 1] - line.at[i], t = (far - line.at[i]) / l, X = (b[0] - a[0]) / l, Z = (b[1] - a[1]) / l, x = a[0] + (b[0] - a[0]) * t - Z * (wide - .02), z = a[1] + (b[1] - a[1]) * t + X * (wide - .02); if (k % 11 === 10) continue; loose.push(boulder[0].clone().applyMatrix4(matrix(V(x, NETHER.y + 26 - far / STEP.run * STEP.rise + .08, z), R() * 6, among(.24, .46), R() * .4, R() * .4))); }
    for (let k = 0; k < STEP.n - 1; k++) {               // the steps: slabs worn scoop in the middle
      const far = (k + .43) * STEP.run; let i = 0; while (far > line.at[i + 1]) i++; const a = line[i], b = line[i + 1], l = line.at[i + 1] - line.at[i], t = (far - line.at[i]) / l, X = (b[0] - a[0]) / l, Z = (b[1] - a[1]) / l, g = new THREE.BoxGeometry(wide * 2 + 1.1 + among(-.1, .2), .62, STEP.run + .26, 5, 1, 1), p = g.attributes.position;
      for (let v = 0; v < p.count; v++) if (p.getY(v) > 0) p.setY(v, p.getY(v) - .055 * Math.exp(-(p.getX(v) ** 2) * 1.6) + .03 * Math.sin(p.getX(v) * 5 + k * 2.1) - (Math.abs(p.getX(v)) > 1.8 ? .1 : 0)); g.deleteAttribute('uv');
      loose.push(g.applyMatrix4(matrix(V(a[0] + (b[0] - a[0]) * t, NETHER.y + 26 - STEP.rise * k - .29, a[1] + (b[1] - a[1]) * t), Math.atan2(X, Z), 1, 0, among(-.012, .012)))); if (k % 12 === 0) yield;
    } }
  // ----- The light on each point of rock -----
  const near = 17, buckets = new Map(); lights.forEach(l => { const m = l[4] > 3 ? near : 11; for (let i = Math.floor((l[0] - m) / 8); i <= Math.floor((l[0] + m) / 8); i++) for (let k = Math.floor((l[2] - m) / 8); k <= Math.floor((l[2] + m) / 8); k++) { const id = i * 999 + k; (buckets.get(id) || buckets.set(id, []).get(id)).push(l); } });
  const seen = (x, z, X, Z) => { for (const t of [.35, .7]) if (netherOpen(x + (X - x) * t, z + (Z - z) * t, false) > 1.2) return false; return true; };
  const shine = (x, y, z, nx, ny, nz, out) => {
    let r = 0, g = 0, b = 0, wx = 0, wy = 0, wz = 0;
    for (const [X, Y, Z, tone, power] of buckets.get(Math.floor(x / 8) * 999 + Math.floor(z / 8)) || NONE2) { const dx = X - x, dy = Y - y, dz = Z - z, d2 = dx * dx + dy * dy + dz * dz, m = power > 3 ? near : 11; if (d2 > m * m) continue; const d = Math.sqrt(d2) || .01, face = clamp((nx * dx + ny * dy + nz * dz) / d * 1.4 + .75, 0, 1), k = 1.25 * power * face * (1 - d / m) ** 2 / (.9 + d2 * .13); if (k < .005 || d > 5 && !seen(x, z, X, Z)) continue; r += tone[0] * k; g += tone[1] * k; b += tone[2] * k; wx += dx / d * k; wy += dy / d * k; wz += dz / d * k; }
    { const dx = -250 - x, dz = 104.5 - z, rr = Math.hypot(dx, dz) || 1; if (rr < 44) { const k = .85 * clamp((nx * dx + nz * dz) / rr * 1.2 + .7, 0, 1) * Math.exp(-rr / 11); r += k * .30; g += k * .48; b += k * .60; wx += dx / rr * k; wz += dz / rr * k; } }      // the falls are the palest thing down here
    const e = 1.3, open = clamp(-netherShape(x + nx * e, y + ny * e, z + nz * e) / e, .4, 1), w = wx || wy || wz ? Math.max(.001, r, g, b) : 1; out[0] = r * open; out[1] = g * open; out[2] = b * open; out[3] = open; out[4] = wx / w; out[5] = wy / w; out[6] = wz / w;
  };
  const finish = function* (pos, idx, material, color, moss, normals, thin) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); yield; if (idx) g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); yield; if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); else yield* smoothNormals(g);
    const p = g.attributes.position.array, N = g.attributes.normal.array, n = p.length / 3, lit = new Float32Array(n * 3), col = new Float32Array(n * 3), mo = new Float32Array(n), way = new Float32Array(n * 3), f = new Float32Array(n), out = [0, 0, 0, 0, 0, 0, 0], c = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; shine(x, y, z, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], out); lit.set([out[0], out[1], out[2]], i * 3); way.set([out[4], out[5], out[6]], i * 3); color(c, x, y, z); const k = (.3 + .7 * out[3]) * (1 - .7 * melt(y - NETHER.y, 14, 36) * (z > 104 ? 1 : 0)); col.set([c.r * k, c.g * k, c.b * k], i * 3); mo[i] = moss(x, y, z, N[i * 3 + 1]); f[i] = thin < 0 ? melt(-netherField(x, y, z, true), .5, 1.6) : thin; if (i % 25 === 0) yield; }
    for (const [k, v, m] of [['lit', lit, 3], ['way', way, 3], ['color', col, 3], ['moss', mo, 1], ['thin', f, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, m)); return add(yield* inSquares(g, material, material === ground));
  };
  const ink = new THREE.Color(0x414753), ochre = new THREE.Color(0x6b5a48), ash = new THREE.Color(0x7f8488);
  const tone = (c, x, y, z) => { const bed = Math.sin(y * .8 + lump3(x * .07, y * .07, z * .07) * 3), k = lump3(x * .16, y * .2, z * .16); c.copy(ink).lerp(bed > .5 ? ochre : ash, clamp((bed > .5 ? .5 : .28) + k * .4, 0, .75)).multiplyScalar(.9 + k * .24); };
  const grownOn = (x, y, z, ny) => { let m = lump3(x * .22 + 40, y * .22, z * .22) * 1.3 - .75 + Math.max(0, ny) * .2 - melt(y - NETHER.y, 12, 26); for (const l of lichen) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < l[3] * l[3]) m = Math.max(m, (1 - Math.sqrt(d2) / l[3]) * 1.5 + lump3(x * .8, y * .8, z * .8) * .5); } return clamp(m, 0, 1); };
  const rock = caveRock(false, true), ground = caveRock(true, true);
  const above = (p, a, b, c, d) => { let top = -1e9; for (const i of [a, b, c, d]) top = Math.max(top, p[i * 3 + 1]); const x = p[a * 3], z = p[a * 3 + 2]; return top > Math.min(caveFloor(x - 1.4, z), caveFloor(x + 1.4, z), caveFloor(x, z - 1.4), caveFloor(x, z + 1.4)) - .4; };
  { const crack = (p, a) => { const c = onLine(NETHER_CRACK, p[a * 3], p[a * 3 + 2], 1.2); return c.gap < 3.6 && c.far > 16 ? c.far : 0; };      // the narrow crack is carved finer than the great hall
    const wall = yield* carve((x, y, z) => netherField(x, y, z), [-304, -72.5, 82.6], [-153, -14, 243], 1.3, 8, (p, a, b, c, d) => above(p, a, b, c, d) && crack(p, a) < 17.5); yield* finish(wall.pos, wall.idx, rock, tone, grownOn, null, -1); yield;
    const thin = yield* carve((x, y, z) => netherField(x, y, z), [-187, -68, 82.6], [-151, -34.5, 184], .78, 1.4, (p, a, b, c, d) => crack(p, a) > 15 && above(p, a, b, c, d)); yield* finish(thin.pos, thin.idx, rock, tone, grownOn, null, 0); yield; }
  // ----- The floor -----
  { const S = .8, id = new Map(), pos = [], idx = [], nor = [], X0 = -302, Z0 = 83.4, point = (i, k) => { const key = i * 9999 + k; if (id.has(key)) return id.get(key); const x = X0 + i * S, z = Z0 + k * S; let y = caveFloor(x, z); const a = clamp(y - caveFloor(x + .25, z), -.4, .4), b = clamp(y - caveFloor(x, z + .25), -.4, .4), l = Math.hypot(a, .25, b); if (z < 160 && y > NETHER.y + .8 && onLine(NETHER_STAIR, x, z, 1.7).gap < 1 && ON.far > .3 && brinkGap(x, z) > 0) y -= .34; id.set(key, pos.length / 3); pos.push(x, y, z); nor.push(a / l, .25 / l, b / l); return id.get(key); };
    for (let i = 0; i < 192; i++) { for (let k = 0; k < 204; k++) { if (netherOpen(X0 + (i + .5) * S, Z0 + (k + .5) * S, false) > 1.6) continue; const a = point(i, k), b = point(i + 1, k), c = point(i, k + 1), d = point(i + 1, k + 1), ys = [a, b, c, d].map(n => pos[n * 3 + 1]); if (Math.max(...ys) - Math.min(...ys) > 1.7) continue; (i + k) % 2 ? idx.push(a, c, b, b, c, d) : idx.push(a, c, d, a, d, b); if (k % 40 === 0) yield; } yield; }
    const wet = new THREE.Color(0x1f242c), sand = new THREE.Color(0x65625c);
    nether.floor = yield* finish(pos, idx, ground, (c, x, y, z) => { const h = y - (z < 108 && y > -50 ? CAVE.y : NETHER.y), k = lump3(x * .3, 0, z * .3); c.copy(wet).lerp(sand, melt(h, -.22, .22) * (.72 + k * .28)); }, (x, y, z) => grownOn(x, y, z, 0) * .7 * melt(y - NETHER.y, -.02, .2), nor, 0); }
  { const g = yield* mergeSlowly(loose.map(g => { g.deleteAttribute('normal'); return g; })); yield; yield* smoothNormals(g); nether.loose = yield* finish(g.attributes.position.array, null, rock, (c, x, y, z) => { tone(c, x, y, z); c.lerp(ash, .25); }, (x, y, z, n) => clamp(n * .6 + grownOn(x, y, z, 0) - .55, 0, 1), g.attributes.normal.array, 1); }
  // ----- Mushrooms and crystals -----
  for (const big of [true, false]) { const some = caps.filter(c => c.big === big), m = new THREE.InstancedMesh(mushroomGeo(big), mushroomMat, some.length); some.forEach((c, i) => m.setMatrixAt(i, c.m)); m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(some.flatMap(c => c.tone)), 3)); m.boundingSphere = NETHER_BALL; nether[big ? 'tall' : 'small'] = add(m); }
  { const m = new THREE.InstancedMesh(crystalGeo.clone(), crystalMat, crystals.length); crystals.forEach((c, i) => m.setMatrixAt(i, c.m)); m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(crystals.flatMap(c => c.tone)), 3)); m.geometry.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(crystals.flatMap(c => c.size)), 2)); m.boundingSphere = new THREE.Sphere(V(-250, CAVE.y, 98), 18); add(m); }
  for (const [x, y, z, c, power] of lights) if (power > 1) cave.lamps.push({ at: V(x, y + .4, z), color: new THREE.Color(...c).lerp(new THREE.Color(1, .9, .75), .2), power: Math.min(5, 1.2 + power * .7), gap: 0 });
  cave.lamps.push({ at: V(-250, NETHER.top + 4, 108), color: new THREE.Color(.6, .8, 1), power: 4, gap: 0 });
  yield; yield* dressNether(add, R, among); yield; yield* netherWater(add); yield; yield* netherAir(lights, add, R); yield;
}
// ----- Mushrooms: a stem, pale gills that carry the light, and a cap that lets a little of it through -----
const mushroomGeo = big => {
  const N = big ? 9 : 6, rows = [[.085, 0, 0], [.055, .16, 0], [.05, .5, 0], [.075, .74, 0], [.10, .735, 1], [.36, .70, 1], [.40, .685, 1], [.385, .76, 2], [.29, .88, 2], [.13, .965, 2], [.004, .985, 2]].filter((_, i) => big || ![1, 2, 4, 6, 8].includes(i)), pos = [], info = [], idx = [];
  rows.forEach(([r, y, kind], i) => { for (let k = 0; k <= N; k++) { const a = k / N * TURN, w = 1 + (kind ? .05 * Math.sin(a * 3) : 0); pos.push(Math.cos(a) * r * w + (y < .75 ? Math.sin(y * 3.4) * .05 : .03), y + (kind === 2 ? .012 * Math.sin(a * 2) : 0), Math.sin(a) * r * w); info.push(kind, kind ? r / .4 : y, k / N); if (i && k) { const p = i * (N + 1) + k, o = p - N - 1; idx.push(o - 1, p - 1, o, o, p - 1, p); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const mushroomMat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uTime: wind, fogColor: { value: scene.fog.color }, uLamp: crystalMat.uniforms.uLamp, uLampColor: crystalMat.uniforms.uLampColor, uSight: sight },
  vertexShader: `attribute vec3 tone, info; varying vec3 vTone, vInfo, vW, vN, vEye; varying float vSeed, vTall;
    void main(){ vTone = tone; vInfo = info; vec3 at = instanceMatrix[3].xyz; vSeed = fract(at.x * 1.7 + at.z * 2.3); vTall = length(instanceMatrix[1].xyz); vec3 q = position; q.xz += vec2(sin(uTime_ * .5 + vSeed * 40.0), cos(uTime_ * .4 + vSeed * 31.0)) * .008 * q.y; vec4 p = modelMatrix * instanceMatrix * vec4(q, 1.0); vW = p.xyz; vN = normalize(mat3(instanceMatrix) * normal); vEye = (viewMatrix * p).xyz; gl_Position = projectionMatrix * viewMatrix * p; }`.replace(/uTime_/g, 'uTime').replace('varying float vSeed', 'uniform float uTime; varying float vSeed'),
  fragmentShader: `uniform float uTime, uSight; uniform vec3 fogColor, uLamp, uLampColor; varying vec3 vTone, vInfo, vW, vN, vEye; varying float vSeed, vTall;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){
      float away = length(vEye); if (vTall > .8 && away < uSight + 2.0) { float keep = min(max(smoothstep(.16, .5, length(vEye.xy) / max(-vEye.z, .01)), smoothstep(uSight - .9, uSight - .1, away)), smoothstep(1.4, 4.2, away)); if (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) >= keep) discard; }
      float pulse = .84 + .16 * sin(uTime * .55 + vSeed * 40.0), px = max(4.0, floor(vTall * 13.0)); vec3 v = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, v) < 0.0) n = -n; vec3 c, deep = vTone * vTone;
      if (vInfo.x < .5) { float line2 = hash(vec2(floor(vInfo.z * 14.0), floor(vInfo.y * px * .5))); c = mix(vec3(.05,.045,.04), vTone * .62, smoothstep(.1, .75, vInfo.y)) * (.72 + .4 * line2) * (.6 + .4 * n.y + .3); }
      else if (vInfo.x < 1.5) { float rib = step(.42, fract(vInfo.z * 30.0)); c = mix(deep * .75, vTone * 1.25 + vec3(.12,.10,.05), rib) * mix(1.25, .7, vInfo.y) * pulse; }
      else { vec2 cell = floor(vec2(vInfo.z * 22.0, vInfo.y * px)); float spot = step(.86, hash(cell + vSeed * 9.0)), rim = pow(1.0 - max(dot(n, v), 0.0), 2.0); c = mix(vec3(.10,.055,.04), deep * .42, smoothstep(.25, 1.0, vInfo.y)) * (.8 + .3 * hash(cell * 1.7)) + spot * vTone * .34; c = c * (.55 + .45 * n.y) + vTone * (rim * .30 + smoothstep(.82, 1.0, vInfo.y) * .55) * pulse; }
      vec3 l = uLamp - vW; float ld = length(l); c += uLampColor * max(dot(n, l / ld), 0.0) * .16 * (vInfo.x > 1.5 ? vec3(.5,.35,.25) : vec3(.6)) / (1.0 + ld * ld * .04);
      gl_FragColor = vec4(mix(c, fogColor, smoothstep(24.0, 110.0, distance(cameraPosition, vW)) * .85), 1.0);
      #include <colorspace_fragment>
    }`
});
// ----- What has been left down here -----
function* dressNether(add, R, among) {
  const list = [], gold = [], bone = 0xb9b09a, old = 0x857a62, wood = [0x3a2f26, 0x2e261f, 0x463a2e, 0x352b24], put = (g, x, z, y, ry = 0, rx = 0, rz = 0, s = 1, to = list) => to.push(g.applyMatrix4(matrix(V(x, caveFloor(x, z) + y, z), ry, s, rx, rz)));
  const long = (l, r = .024, c = bone) => merge([paint(new THREE.CylinderGeometry(r * .9, r, l, 5).rotateZ(Math.PI / 2), c), ...[-1, 1].flatMap(s => [-1, 1].map(k => paint(new THREE.IcosahedronGeometry(r * 1.8, 0).translate(s * l / 2, 0, k * r), c)))]);
  const skull = (c = bone) => merge([paint(new THREE.IcosahedronGeometry(.12, 1).scale(.88, .95, 1.12), c), paint(new THREE.BoxGeometry(.12, .08, .1).translate(0, -.09, .08), c), ...[-1, 1].map(s => paint(new THREE.IcosahedronGeometry(.034, 0).translate(s * .045, -.005, .108), 0x0c0a08))]);
  const ribs = (n, r, c = bone) => { const g = [paint(new THREE.CylinderGeometry(r * .08, r * .09, n * r * .28, 6).rotateX(Math.PI / 2).translate(0, r * .96, 0), old)]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) g.push(paint(new THREE.TorusGeometry(r * (1 - Math.abs(i / n - .4) * .5), r * .045, 4, 8, 2.7).rotateZ(Math.PI / 2 - 2.7).scale(s, 1, 1).translate(0, r * (Math.abs(i / n - .4) * .5), (i - n / 2) * r * .28), i % 3 ? c : old)); return merge(g); };
  const sitting = () => merge([skull().rotateX(.55).translate(0, .82, .16), paint(new THREE.CylinderGeometry(.03, .035, .55, 5).rotateX(.18).translate(0, .5, .02), old), ribs(5, .17).rotateX(-1.35).translate(0, .5, .05), ...[-1, 1].flatMap(s => [long(.42).rotateY(-Math.PI / 2).rotateX(-.62).translate(s * .1, .24, .3), long(.42).rotateY(-Math.PI / 2).rotateX(.95).translate(s * .12, .18, .62), long(.34).rotateZ(s * 1.2).translate(s * .2, .42, .06), long(.3).rotateY(-Math.PI / 2 + s * .3).translate(s * .2, .26, .2)])]);
  const plank = (l, w, c) => paint(new THREE.BoxGeometry(l, .05, w), c);
  // A boat that came down with the water. Nobody has rowed on the mere for a hundred years.
  { const parts = [], half = t => 1.02 * Math.pow(Math.sin(Math.PI * clamp(t * .93 + .06, 0, 1)), .62), at2 = (t, q2) => { const k = q2 * 1.42; return V(half(t) * Math.sin(k), .82 * (1 - Math.cos(k)) + .5 * Math.pow(Math.abs(t - .5) * 2, 3), (t - .5) * 6.6); };
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { if (s > 0 && j > 2 && i > 3 && i < 7 || R() < .10) continue; const a = at2(i / 9, j / 6), b = at2((i + 1) / 9, j / 6), c = at2(i / 9, (j + 1.12) / 6), d = at2((i + 1) / 9, (j + 1.12) / 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, b, d, c].flatMap(v => [v.x * s, v.y, v.z]), 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); parts.push(paint(g, wood[(i * 3 + j) % 4])); }
    for (let i = 1; i < 9; i++) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const a = at2(i / 9, j / 4), b = at2(i / 9, (j + 1.1) / 4), m = a.clone().add(b).multiplyScalar(.5); parts.push(paint(new THREE.BoxGeometry(.05, a.distanceTo(b), .09).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())).translate(m.x * .96, m.y + .03, m.z), 0x241d17).applyMatrix4(new THREE.Matrix4().makeScale(s, 1, 1))); }
    parts.push(paint(new THREE.BoxGeometry(.12, .14, 6.7).translate(0, .02, 0), 0x241d17), paint(new THREE.BoxGeometry(.11, 1.5, .16).rotateX(.35).translate(0, .95, 3.35), 0x2a221b), plank(1.7, .3, 0x3d3228).translate(0, .52, -.9), paint(new THREE.CylinderGeometry(.06, .08, 2.6, 6).rotateX(.5).translate(.1, 1.3, .8), 0x30271f));
    const boat = merge(parts); put(boat, -224.3, 146.2, .12, 1.15, -.07, .42); for (const [x, z] of [[-226.6, 147.2], [-224.3, 146.2], [-222, 145.2]]) caveSolids.push([x, z, .95]); put(plank(2.7, .13, wood[2]), -221.4, 148.6, .05, .5, 0, .05); put(plank(1.6, .22, wood[0]), -222.5, 143.2, .05, 2.2); put(plank(1.2, .2, wood[3]), -220.6, 143.8, .04, 1.1); put(sitting(), -220.2, 146.6, 0, -1.9); }
  yield;
  // The drowned chapel. It stood by the mere until the ground opened. Somebody keeps a candle in it.
  { const parts = [], tones = [0x5d5f5e, 0x6d6d68, 0x545a5c, 0x737068, 0x4c5254], w = 2.5, l = 4.2, block = (x, y, z, sx, sy, sz) => parts.push(paint(new THREE.BoxGeometry(sx, sy, sz).rotateY(among(-.03, .03)).translate(x, y, z), tones[Math.floor(R() * 5)]));
    const top = (s, t) => s === 'n' ? 3.6 - 1.2 * melt(t, .55, .9) : s === 's' ? 3.6 - 2.5 * melt(Math.abs(t - .45), .34, .05) : 3.6;
    for (const [s, x0, z0, x1, z1] of [['n', -l, -w, l, -w], ['s', -l, w, l, w], ['w', -l, -w, -l, w], ['e', l, -w, l, w]]) { const L = Math.hypot(x1 - x0, z1 - z0), along = s === 'n' || s === 's'; for (let j = 0; j < 17; j++) { const y = -.9 + j * .34; for (let u = (j % 2) * .33; u < L; u += .68) { const t = u / L, mid = Math.abs(u - L / 2), gable = !along ? 3.6 + (1 - Math.abs(t - .5) * 2) * 2.1 : top(s, t); if (y > gable - .1) continue; if (!along && s === 'e' && mid < .95 && y < 2.2 + Math.sqrt(Math.max(0, 1 - (mid / .95) ** 2)) * .8) continue; if (s === 'w' && mid < .55 && y > 1.5 && y < 3 + (.55 - mid)) continue; if (along && [.25, .5, .75].some(p => Math.abs(t - p) < .042) && y > 1.1 && y < 2.8) continue; block(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, along ? .66 : .46, .33, along ? .46 : .66); } } }
    for (let i = 0; i < 7; i++) if (i !== 4) for (const s of [-1, 1]) parts.push(paint(new THREE.BoxGeometry(.16, .18, 3.35).translate(0, 0, 1.67).rotateX(s > 0 ? .7 : Math.PI - .7).translate(-l + .7 + i * 1.15, 5.75, 0), 0x2b231c));
    for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) { if (j > 5 && (k + j) % 4 === 0) continue; const a = k * Math.PI / 2; for (const o of [-.45, .25]) block(l - .75 + Math.cos(a) * .72 - Math.sin(a) * o, 5.5 + j * .34, Math.sin(a) * .72 + Math.cos(a) * o, k % 2 ? .7 : .34, .33, k % 2 ? .34 : .7); }      // the bell turret over the door
    parts.push(paint(new THREE.LatheGeometry([[.34, 0], [.27, .1], [.2, .36], [.12, .46], [0, .48]].map(p => new THREE.Vector2(...p)), 9).translate(l - .75, 7.2, 0), 0x4c5a48), paint(new THREE.BoxGeometry(1.3, .9, .7).translate(-l + 1.1, .55, 0), 0x6d6d68), paint(new THREE.BoxGeometry(.16, 1.7, .16).translate(-l + .5, 1.9, 0), 0x3a2f26), paint(new THREE.BoxGeometry(.16, .16, .95).translate(-l + .5, 2.25, 0), 0x3a2f26), paint(new THREE.CylinderGeometry(.045, .055, .34, 7).translate(-l + 1.35, 1.16, 0), 0xd8cba6));
    for (const [x, z, r2] of [[-1.4, -1.3, .1], [.4, -1.3, -.05], [1.9, -1.2, .3], [-1.2, 1.3, 0], [.8, 1.5, .9]]) parts.push(plank(.32, 1.5, wood[1]).rotateY(r2).rotateZ(r2 * .3).translate(x, .5, z), plank(.05, 1.4, wood[0]).rotateZ(1.4).rotateY(r2).translate(x + .1, .3, z));
    const M = matrix(V(NETHER_CHAPEL.x, NETHER.y + .28, NETHER_CHAPEL.z), NETHER_CHAPEL.turn, 1, 0, .055), g = merge(parts); list.push(g.applyMatrix4(M)); nether.candle = V(-l + 1.35, 1.46, 0).applyMatrix4(M);
    for (const [x0, z0, x1, z1] of [[-l, -w, l, -w], [-l, w, l, w], [-l, -w, -l, w], [l, -w, l, -1.35], [l, 1.35, l, w], [-l + .6, 0, -l + 1.6, 0]]) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .7); for (let i = 0; i <= n; i++) { const p = V(x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n).applyMatrix4(M); caveSolids.push([p.x, p.z, .36]); } } }
  yield;
  // Her bed: whole trees and the ribs of oxen, and close against it a small nest, worn smooth
  { const n = CAVE.rooms[HER_ROOM], [bx, bz] = HER_BED, [sx, sz] = SMALL_BED;
    for (let i = 0; i < 120; i++) { if (i % 14 === 0) yield; const a = R() * 6.3, r = among(3.1, 4.5), l = among(1.4, 3.2); put(paint(new THREE.CylinderGeometry(.05, among(.07, .15), l, 5).rotateX(Math.PI / 2), [0x3b3024, 0x2d251c, 0x4a3d2c, 0x33291f][i % 4]), bx + Math.cos(a) * r, bz + Math.sin(a) * r, .1 + R() * .75 * (1 - Math.abs(r - 3.8) / 1.2), -a + among(-.5, .5), among(-.25, .25)); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.3; put(paint(new THREE.TorusGeometry(1.5, .07, 5, 9, 1.7).rotateZ(-.2).translate(-1.4, .2, 0), i % 3 ? bone : old), bx + Math.cos(a) * 4.1, bz + Math.sin(a) * 4.1, 0, -a + among(-.2, .2)); }
    for (const [c, a, r, s] of [[0x33281e, .3, .9, 2.6], [0x3e3126, 2.2, 1.4, 2.2], [0x2a2119, 4.1, 1.3, 2.3], [0x453626, 5.2, .6, 1.7]]) put(paint(new THREE.IcosahedronGeometry(1, 1).scale(s, .16, s * .8), c), bx + Math.cos(a) * r, bz + Math.sin(a) * r, .12, a);
    for (let i = 0; i < 50; i++) { const a = R() * 6.3, r = among(.9, 1.5); put(paint(new THREE.BoxGeometry(.05, .035, among(.5, 1)), [0x6a5a34, 0x584a2a, 0x7a6a40, 0x463c24][i % 4]), sx + Math.cos(a) * r, sz + Math.sin(a) * r, .05 + R() * .24, -a + among(-.5, .5), among(-.2, .2)); }
    put(paint(new THREE.IcosahedronGeometry(1, 1).scale(1.1, .12, .9), 0x4a3828), sx, sz, .07); for (let i = 0; i < 6; i++) put(skull(i % 2 ? bone : old), sx + 1.9 - i * .06, sz - 1.1 + i * .42, .1, -1.57 + among(-.15, .15), 0, 0, .72 + i * .09);      // set out in a row, by size, as a child would
    put(ribs(9, .95), n.x + 7.6, n.z + 6.2, 0, .6, 0, .2); put(ribs(8, .8), n.x - 9, n.z - 4.4, 0, 2.4, 0, -.3); for (let i = 0; i < 40; i++) { const a = R() * 6.3, r = among(5, 11.5), x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; put(i % 9 === 0 ? skull(old) : long(among(.4, 1.1), among(.022, .045), i % 3 ? bone : old), x, z, .05, R() * 6, 0, among(-.2, .2)); }
    for (const [a, h] of [[1.05, 3.6], [1.32, 4.4], [2.3, 3.9], [4.0, 3.4]]) for (let k = 0; k < 4; k++) { const q2 = a + k * .034; let r = 5; while (r < 24 && netherField(n.x + Math.cos(q2) * r, NETHER.y + h, n.z + Math.sin(q2) * r) < -.08) r += .08; list.push(paint(new THREE.BoxGeometry(.13, 2.4 - k % 2 * .5, .1).rotateZ(.25).rotateY(-q2 + Math.PI / 2).translate(n.x + Math.cos(q2) * r, NETHER.y + h, n.z + Math.sin(q2) * r), 0x07080a)); } }      // what her hands did to the wall
  yield;
  // The hoard, and the one who found it first
  { const [hx, hz] = NETHER_HOARD, coin = new THREE.CylinderGeometry(.045, .045, .012, 6), tones = [0xc9962c, 0xe0b04a, 0xa87820, 0xd2a43a];
    for (const [x, z, s, y] of [[0, 0, 1.5, .5], [1.1, .7, 1.0, .32], [-.9, .8, .9, .28], [.3, -1.1, .8, .26]]) { const g = new THREE.ConeGeometry(s, y * 1.5, 11, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * among(.9, 1.1), p.getY(i) * .8 + among(-.03, .03), p.getZ(i) * among(.9, 1.1)); put(paint(g, 0xa87a22), hx + x, hz + z, y * .5, 0, 0, 0, 1, gold); }
    for (let i = 0; i < 330; i++) { const a = R() * 6.3, r = Math.pow(R(), .7) * 2.5, x = Math.cos(a) * r, z = Math.sin(a) * r, y = Math.max(.02, .72 * (1 - r / 1.35)); put(paint(coin.clone(), tones[i % 4]), hx + x, hz + z, y + .02, R() * 6, among(-.5, .5), among(-.5, .5), 1.15, gold); if (i % 60 === 0) yield; }
    const cup = c => paint(new THREE.LatheGeometry([[.09, 0], [.03, .03], [.025, .12], [.085, .17], [.1, .28], [.085, .28]].map(p => new THREE.Vector2(...p)), 9), c), ring = c => merge([paint(new THREE.CylinderGeometry(.13, .12, .07, 12, 1, true), c), ...Array.from({ length: 6 }, (_, i) => paint(new THREE.ConeGeometry(.025, .09, 4).translate(Math.cos(i * 1.047) * .125, .075, Math.sin(i * 1.047) * .125), c))]);
    put(cup(0xe0b04a), hx + .9, hz - .7, .18, 0, .5, .3, 1, gold); put(cup(0xc9ccd0), hx - 1.3, hz + .3, .08, 1, 1.4, 0, 1, gold); put(ring(0xe8bc52), hx + .12, hz + .1, .8, .4, .2, .15, 1.15, gold); put(paint(new THREE.TorusGeometry(.34, .03, 5, 16).rotateX(1.2), 0xe0b04a), hx - .5, hz - .6, .42, .4, 0, 0, 1, gold); put(paint(new THREE.SphereGeometry(.34, 10, 5, 0, 6.3, 0, 1.2).scale(1, .35, 1), 0xb9bec4), hx + 1.6, hz + .5, .1, 0, .3, 0, 1, gold);
    const chest = open2 => merge([paint(new THREE.BoxGeometry(1.0, .5, .6).translate(0, .25, 0), 0x3f2d1c), ...[-.42, 0, .42].map(x => paint(new THREE.BoxGeometry(.07, .53, .63).translate(x, .25, 0), 0x4b4a46)), paint(new THREE.CylinderGeometry(.3, .3, 1.0, 9, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(open2 ? -1.9 : 0).translate(0, open2 ? .62 : .5, open2 ? -.36 : 0), 0x4a3622), paint(new THREE.BoxGeometry(.9, .06, .5).translate(0, .47, 0), open2 ? 0xc9962c : 0x3f2d1c)]);
    put(chest(true), hx - 1.7, hz - 1.0, 0, .9); put(chest(false), hx + 1.9, hz - 1.1, 0, -.7); put(chest(false), hx - .6, hz + 1.9, .02, 2.8, .1); caveSolids.push([hx, hz, 1.1], [hx - 1.7, hz - 1, .5], [hx + 1.9, hz - 1.1, .5], [hx - .6, hz + 1.9, .5]);
    put(sitting(), hx + 2.3, hz + 1.2, 0, -2.2); put(merge([paint(new THREE.BoxGeometry(.055, .012, .85), 0x8a8d90), paint(new THREE.BoxGeometry(.24, .03, .04).translate(0, 0, -.44), 0x8a6a28), paint(new THREE.CylinderGeometry(.016, .016, .17, 6).rotateX(Math.PI / 2).translate(0, 0, -.54), 0x2c1c12)]), hx + .5, hz + .45, .95, .5, 1.25, .2); }
  yield;
  // A seat at the end of the hall of echoes, and a king nobody remembers. And a man who sat down on the stair and did not get up
  { const e = CAVE.rooms[14], x = e.x + 5.4, z = e.z + 10.4, seat2 = merge([paint(new THREE.BoxGeometry(1.3, .5, 1).translate(0, .25, 0), 0x5d5f5e), paint(new THREE.BoxGeometry(1.3, 2.3, .3).translate(0, 1.1, -.5), 0x545a5c), ...[-1, 1].map(s => paint(new THREE.BoxGeometry(.22, .9, 1).translate(s * .65, .45, 0), 0x6d6d68)), paint(new THREE.BoxGeometry(2.6, .22, 2.4).translate(0, .02, .4), 0x4c5254)]), turn = Math.atan2(e.x - x, e.z - z) ; put(seat2, x, z, .05, turn); put(sitting().scale(1.12, 1.12, 1.12), x + Math.sin(turn) * .05, z + Math.cos(turn) * .05, .55, turn); put(paint(new THREE.TorusGeometry(.115, .02, 5, 12).rotateX(Math.PI / 2), 0xb08a34), x + Math.sin(turn) * .24, z + Math.cos(turn) * .24, 1.6, turn); caveSolids.push([x, z, 1.05]);
    const a = NETHER_STAIR[4], b = NETHER_STAIR[5], l = Math.hypot(b[0] - a[0], b[1] - a[1]), X = (b[0] - a[0]) / l, Z = (b[1] - a[1]) / l, sx = a[0] + X * 1.4 + Z * 1.25, sz = a[1] + Z * 1.4 - X * 1.25; put(sitting(), sx, sz, .02, Math.atan2(-Z, X)); put(paint(new THREE.CylinderGeometry(.02, .03, .6, 6).rotateZ(1.4), 0x2c1c12), sx + X * .6, sz + Z * .6, .05, .4); }
  for (const [x, z, n] of [[-206, 151, 7], [-231, 187.5, 9], [-267, 172, 6], [-215, 176, 5]]) { for (let i = 0; i < n; i++) put(i % 5 === 0 ? skull(old) : long(among(.25, .6), .024, i % 2 ? bone : old), x + among(-1.2, 1.2), z + among(-1.2, 1.2), .04, R() * 6, 0, among(-.2, .2)); if (n > 6) put(ribs(7, .45), x, z, 0, R() * 6, 0, .3); }
  yield; const plain = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
  nether.left = add(yield* inSquares(yield* mergeSlowly(list.map(plain)), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: 0x0c0d10 }), true));
  const au = new THREE.Mesh(merge(gold.map(plain)), new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, emissive: 0x3a2404, specular: 0xffd890, shininess: 40 })); au.geometry.computeBoundingSphere(); add(au);
}
const NETHER_CHAPEL = { x: -248.6, z: 162.6, turn: .42 }, HER_BED = [-240.5, 231], SMALL_BED = [-234.6, 226.6], NETHER_HOARD = [-293.6, 197.2];
// ----- Water: the stream, the falls and the black lake -----
function* netherWater(add) {
  const pos = [], uv = [], kind = [], idx = [], ribbon = (rows, cols, at, k) => { const base = pos.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const p = at(i / rows, j / cols * 2 - 1); pos.push(p[0], p[1], p[2]); uv.push(j / cols, p[3]); kind.push(k); if (i && j) { const q = base + i * (cols + 1) + j, o = q - cols - 1; idx.push(o - 1, q - 1, o, o, q - 1, q); } } };
  const curve = new THREE.CatmullRomCurve3(STREAM.slice(0, 4).concat([[-250, 100.4, 2.1]]).map(([x, z, w]) => V(x, w, z))), p = V(0, 0, 0), t2 = V(0, 0, 0), long = curve.getLength();
  ribbon(44, 8, (s, c) => { curve.getPointAt(s, p); curve.getTangentAt(s, t2); const l = Math.hypot(t2.x, t2.z), w = p.y + .25; return [p.x - t2.z / l * w * -c, CAVE.y + POOL_TOP - .03 - .22 * melt(s, .93, 1), p.z + t2.x / l * w * -c, s * long]; }, 0); yield;
  for (const [n, [off, throw2, w0, w1]] of [[0, 1.5, 2.15, 3.0], [-.9, 1.15, 1.3, 2.0], [1.0, 1.9, 1.2, 2.1], [0, 1.0, 2.3, 3.6]].entries()) ribbon(34, 12, (s, c) => { const w = w0 + (w1 - w0) * s, x = -250 + off * (1 + s * .5) + c * w; return [x, CAVE.y - .16 - 25.95 * s * s, 100.35 + throw2 * s * 2 - Math.abs(c) * .3 + (n === 3 ? -.2 : 0) + Math.sin(c * 5 + n * 2) * .16, s]; }, 1 + n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  const run = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: wind, fogColor: { value: scene.fog.color }, uLamp: crystalMat.uniforms.uLamp, uLampColor: crystalMat.uniforms.uLampColor },
    vertexShader: 'attribute float kind; varying vec3 w; varying vec2 vUv; varying float vKind; void main(){ w = position; vUv = uv; vKind = kind; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 fogColor, uLamp, uLampColor; varying vec3 w; varying vec2 vUv; varying float vKind;
      float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
      void main(){ float side = abs(vUv.x - .5) * 2.0, far = distance(cameraPosition, w), lamp = 1.0 / (1.0 + pow(distance(uLamp, w) * .35, 2.0)); vec3 c; float a;
        if (vKind < .5) {                              // the stream: dark, with threads of foam that gather towards the brink
          float s = vUv.y, fast = smoothstep(12.0, 26.0, s), y = s - uTime * 1.5, n = noise(vec2(vUv.x * 13.0, y * 1.3)) * .55 + noise(vec2(vUv.x * 34.0, y * 3.7)) * .4, foam = smoothstep(.72 - fast * .12, .90 - fast * .06, n);
          c = mix(vec3(.008,.035,.055) + vec3(.02,.05,.07) * n, vec3(.34,.50,.60), foam * .75) + uLampColor * lamp * foam * .25; a = mix(.72, .95, foam) * smoothstep(1.0, .80, side); }
        else {                                         // the falls: the pattern runs in time, so it stretches as the water gathers speed
          float s = vUv.y, k = vKind * 7.3, y = s * 7.0 - uTime * 3.5, n = noise(vec2(vUv.x * 17.0 + k, y * .55 + k)) * .55 + noise(vec2(vUv.x * 44.0 + k, y * 1.3)) * .45, body = smoothstep(.34 + s * .16, .74, n), thin2 = vKind > 3.5 ? .5 : 1.0;
          float edge = smoothstep(1.0, .55, side + (noise(vec2(k, y)) - .5) * .5); c = mix(vec3(.10,.19,.27), vec3(.50,.68,.78), body) * (.62 + .38 * exp(-s * 3.0) + .25 * smoothstep(.8, 1.0, s)); c += uLampColor * lamp * body * .3; a = (.16 + .74 * body) * edge * thin2 * (1.0 - .25 * s) * smoothstep(.0, .03, s + .02); }
        gl_FragColor = vec4(mix(c, fogColor, smoothstep(30.0, 130.0, far) * .75), a * smoothstep(.3, 2.2, far));
        #include <colorspace_fragment>
      }` })); run.renderOrder = 5; run.frustumCulled = false; add(run); yield;
  // The lake: the same water as the ponds above, with the falls churning it here
  const S = 1.3, id = new Map(), P = [], deep = [], I = [], point = (i, k) => { const key = i * 999 + k; if (!id.has(key)) { const x = -276 + i * S, z = 99 + k * S; id.set(key, P.length / 3); P.push(x, NETHER.top, z); deep.push(shaftGap(x, z) > 1 && caveGap(x, z, true) > .6 ? .6 : NETHER.top - caveFloor(x, z), z < 128 && x < -236 ? 1 : 0); } return id.get(key); };
  for (let i = 0; i < 92; i++) { for (let k = 0; k < 110; k++) { const x = -276 + (i + .5) * S, z = 99 + (k + .5) * S; if (netherSea(x, z) > 1.7) continue; const a = point(i, k), b = point(i + 1, k), c = point(i, k + 1), d = point(i + 1, k + 1); I.push(a, c, b, b, c, d); } if (i % 6 === 0) yield; }
  const lake = new THREE.BufferGeometry(); lake.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lake.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 2)); lake.setIndex(I); lake.boundingSphere = NETHER_BALL;
  const like = cave.wet.material, there = `vec2(${PLUNGE.x.toFixed(1)}, ${PLUNGE.z.toFixed(1)})`, f = like.fragmentShader; if (!f.includes(there)) throw Error('the water of the cave has changed');
  nether.wet = add(new THREE.Mesh(lake, new THREE.ShaderMaterial({ transparent: true, uniforms: like.uniforms, vertexShader: like.vertexShader, fragmentShader: f.replace(there, 'vec2(-250.0, 103.9)').replace('float r = length(q)', 'float r = length(q) * .6').replace('uniform vec3 uDay, fogColor', 'uniform vec3 fogColor').replace(/uDay/g, 'vec3(.34,.42,.46)').replace('smoothstep(18.0, 62.0, far) * .8', 'smoothstep(34.0, 130.0, far) * .7') }))); nether.wet.renderOrder = 3;
}
// ----- In the air: halos, mist, spores, spray, drips, and on the roof the threads of glow-worms, like stars -----
function* netherAir(lights, add, R) {
  const pos = [], info = [], col = [], put = (x, y, z, kind, size, c) => { pos.push(x, y, z); info.push(kind, size, R()); col.push(...c); }, H = CAVE.rooms[BLACK_HALL], spot = () => { for (;;) { const q = R() < .6 ? H : CAVE.rooms[14 + Math.floor(R() * 4)], a = R() * 6.3, r = Math.sqrt(R()) * q.r * .96; return [q.x + Math.cos(a) * r, q.z + Math.sin(a) * r]; } };
  for (const [x, y, z, tone, power] of lights) if (power > 1.2 && tone !== PALE) put(x, y, z, 0, 1.4 + Math.sqrt(power) * 2.1, tone.map(v => v * Math.min(.26, .06 + power * .035)));
  for (let i = 0; i < 60; i++) { const [x, z] = spot(); put(x, NETHER.y + .7 + R() * 1.1, z, 1, 7 + R() * 7, [.010, .017, .021]); } yield;
  for (let i = 0; i < 34; i++) { const a = R() * 6.3, r = R() * 7; put(-250 + Math.cos(a) * r, NETHER.y + .8 + R() * 3.4, 105.5 + Math.sin(a) * r * .8, 1, 6 + R() * 5, [.034, .050, .060]); } for (let i = 0; i < 10; i++) put(-250 + (R() - .5) * 5, CAVE.y - 1 - R() * 14, 102.5 + R() * 2, 1, 4 + R() * 3, [.024, .036, .044]);
  for (let i = 0; i < 420; i++) { const [x, z] = spot(), g = R() < .7; put(x, NETHER.y + .2 + R() * (i % 3 ? 5 : 12), z, 3, g ? .035 : .05, g ? [.9, .62, .3] : [.5, .8, .85]); if (i % 60 === 0) yield; }
  for (let i = 0; i < 190; i++) { const a = R() * 6.3, r = .8 + R() * 2.6; put(-250 + Math.cos(a) * r * 1.3, NETHER.top, 104 + Math.sin(a) * r * .7, 4, .04 + R() * .04, [.52, .68, .76]); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.3, r = Math.sqrt(R()) * 30; if (netherSea(H.x + Math.cos(a) * r, H.z + Math.sin(a) * r) < 0) put(H.x + Math.cos(a) * r, NETHER.top, H.z + Math.sin(a) * r, 5, .06, [.5, .7, .8]); } yield;
  for (let i = 0, n = 0; i < 3000 && n < 900; i++) {   // they sit in drifts and rivers, with black between
    const hall = i % 7 > 0, q = hall ? H : CAVE.rooms[HER_ROOM], a = R() * 6.3, r = Math.sqrt(R()) * q.r * 1.02, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, thick = Math.abs(lump3(x * .055 + 3, 0, z * .055)) + lump3(x * .17, 5, z * .17) * .22; if (thick > .06 + R() * R() * .5) continue;
    let y = NETHER.y + (hall ? 14 : 6); for (let k = 0; k < 70; k++) { const f = netherField(x, y, z); if (f > -.25) break; y += Math.max(.2, -f * .6); } n++; put(x, y - .3 - R() * .8, z, 6, .05 + R() * R() * .07, R() < .85 ? [.42, .78, 1] : [.62, .95, .86]); if (i % 12 === 0) yield; }
  { const c = nether.candle; put(c.x, c.y, c.z, 7, .10, [1, .78, .34]); put(c.x, c.y - .05, c.z, 7, .16, [.8, .36, .08]); put(c.x, c.y, c.z, 8, 6.5, [.30, .15, .045]); }
  { const [x, z] = NETHER_HOARD; for (let i = 0; i < 26; i++) { const a = R() * 6.3, r = R() * 1.9; put(x + Math.cos(a) * r, NETHER.y + .25 + Math.max(.05, .75 - r * .5), z + Math.sin(a) * r, 9, .05, [1, .85, .45]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  nether.air = add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: wind, uHigh: { value: 600 } },
    vertexShader: `attribute vec3 info, color; uniform float uTime, uHigh; varying vec3 vC; varying float vSoft, vFlat;
      void main(){ vec3 p = position; float k = info.x, s = info.z * 6.283, a = 1.0, least = 1.5, fade = .8; vSoft = k < 2.5 || k > 7.5 && k < 8.5 ? 1.0 : 0.0; vFlat = k > .5 && k < 1.5 ? 2.2 : 1.0; vC = color;
        if (k < .5) a = .85 + .15 * sin(uTime * .55 + s); else if (k < 2.5) { p.x += sin(uTime*.07 + s) * 1.6; p.z += cos(uTime*.06 + s*2.0) * 1.6; a = .7 + .3 * sin(uTime*.2 + s*3.0); }
        else if (k < 3.5) { float t = fract(uTime * .02 + info.z * 5.0); p += vec3(sin(uTime*.23 + s), t * 3.0, cos(uTime*.19 + s*2.0)); a = smoothstep(-.2, 1.0, sin(uTime * (.5 + info.z) + s * 5.0)) * smoothstep(0.0, .2, t) * smoothstep(1.0, .8, t); }
        else if (k < 4.5) { float t = fract(uTime * (.8 + info.z * .5) + info.z * 7.0); vec2 out2 = normalize(position.xz - vec2(-250.0, 103.2)); p.xz += out2 * t * 2.4; p.y += (t - t*t) * (4.0 + info.z * 6.0); a = 1.0 - t; }
        else if (k < 5.5) { float t = fract(uTime * .15 + info.z * 11.0); p.y += 9.0 - 120.0 * t * t; a = step(t, .27); }
        else if (k < 6.5) { a = .62 + .38 * sin(uTime * (.3 + info.z * .5) + s * 9.0); least = 1.6 + info.y * 12.0; fade = .35; }
        else if (k < 8.5) { a = .82 + .10 * sin(uTime * 11.0 + s) + .08 * sin(uTime * 23.0); p.y += .012 * sin(uTime * 9.0); least = 2.2; fade = .3; }
        else { a = pow(max(0.0, sin(uTime * (.7 + info.z) + s * 9.0)), 12.0); least = 2.0; }
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float far = -v.z; vC *= a * (1.0 - smoothstep(20.0, 100.0, far) * fade) * (vSoft > .5 ? smoothstep(.8, 6.0, far) : 1.0);
        gl_PointSize = min(uHigh * .75, max(vSoft > .5 ? 0.0 : least, uHigh * info.y / far)); if (vSoft < .5) gl_PointSize = min(gl_PointSize, uHigh * .012); }`,
    fragmentShader: `varying vec3 vC; varying float vSoft, vFlat; void main(){ float d = length((gl_PointCoord - .5) * vec2(1.0, vFlat)) * 2.0, a = vSoft > .5 ? pow(max(0.0, 1.0 - d), 2.0) : 1.0; gl_FragColor = vec4(vC * a, 1.0); }` })));
  nether.air.frustumCulled = false; nether.air.renderOrder = 6;
}

// ----- Growing it -----
function growNether(ms) {
  if (nether.built || !cave.built) return; nether.work ||= buildNether(); const until = performance.now() + ms; nether.spent = (nether.spent || 0) + ms;
  while (performance.now() < until) if (nether.work.next().done) {
    nether.built = true; nether.work = null; const cam = new THREE.PerspectiveCamera(60, 1.5, .1, 300), old = renderer.getRenderTarget(); cam.position.set(-232, -58, 130); cam.layers.set(2);
    renderer.setRenderTarget(worldTarget); renderer.compileAsync(nether.root, cam, scene).then(() => { nether.warm = true; }, () => { nether.warm = true; }); renderer.setRenderTarget(old); break;
  }
}
function updateNether(dt, time) {                      // called while this player is in either cave
  const a = mine, by = Math.min(Math.hypot(a.x + 253, a.z - 84), Math.hypot(a.x + 182, a.z - 75)); if (!nether.built) growNether(a.z > 82 ? 22 : by < 30 ? 9 : 5);
  nether.k = melt(a.z, 86, 103); nether.root.visible = nether.built && (a.z > 76 || by < 40); if (nether.built) nether.left.visible = nether.tall.visible = nether.small.visible = a.z > 90;      // from the passage nobody sees the bottom if (nether.air) nether.air.material.uniforms.uHigh.value = worldTarget.height;
  if (a.z < NETHER.z || a.down > 0) return; const told = (k, text) => { if (!nether.told[k]) { nether.told[k] = true; note(text); } }, room = CAVE.rooms[roomAt(a.x, a.z)], deep3 = (a.base || 0) < -60;
  if (room.brink && a.z > 90 && !deep3) told('brink', 'The stream goes over the edge here. You could jump. There is also a stair on the left');
  if (!deep3 || a.fall) return; if (!nether.landed && a.z < 200) netherLanded();
  if (room.name === 'hoard' && caveGap(a.x, a.z) < -1) told('hoard', 'Somebody hid this here and never came back for it'); if (room.name === 'her room' && roomGap(HER_ROOM, a.x, a.z) < -1) told('her', 'A bed like Grendel\'s, but three times as big. It is cold'); if (Math.hypot(a.x - NETHER_CHAPEL.x, a.z - NETHER_CHAPEL.z) < 8) told('candle', 'A chapel, fallen down here with the ground under it. Who lit the candle?'); if (room.name === 'echoes' && roomGap(14, a.x, a.z) < -2) told('echo', 'Every step comes back a moment later');
  if (room.name === 'echoes' && a.speed > .5 && !a.swim) { nether.step = (nether.step || 0) + dt * (1.1 + a.speed * .5); if (nether.step > 1) { nether.step = 0; playFrom('step', a.x + 9, a.z + 5, .55, 30, { rate: .8, dull: .5 }); } }      // the echo of your own feet
}
function netherLanded() { if (!nether.landed) { nether.landed = true; banner('The Black Hall', 'It was here before the mere'); } }
const netherHaze = new THREE.Color(0x02060b), netherUp = new THREE.Color(0x5a6676), netherDown = new THREE.Color(0x2a221c);
function netherLight() {                               // called when the light of the upper cave has been set
  const k = nether.k; if (k <= 0) return; const f = scene.fog; f.color.lerp(netherHaze, k); f.near += 8 * k; f.far += 66 * k; hemi.color.lerp(netherUp, k); hemi.groundColor.lerp(netherDown, k); hemi.intensity += 1.1 * k; sun.intensity -= .35 * k;
}
// ----- Walking, jumping down, swimming -----
function walkNether(a) {
  const bottom = (a.base ?? NETHER.y) < -52;
  for (let i = 0; i < 3; i++) { const g = netherOpen(a.x, a.z, bottom) + DEN_MARGIN; if (g <= 0) break; const e = .15, gx = netherOpen(a.x + e, a.z, bottom) - netherOpen(a.x - e, a.z, bottom), gz = netherOpen(a.x, a.z + e, bottom) - netherOpen(a.x, a.z - e, bottom), l = Math.hypot(gx, gz) || 1; a.x -= gx / l * g; a.z -= gz / l * g; }
  for (const [x, z, r] of caveSolids) { const dx = a.x - x, dz = a.z - z, m = r + .22 * (a.girth || .55) / .55; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d < m && d > .001) { a.x = x + dx / d * m; a.z = z + dz / d * m; } }
  const bed = caveFloor(a.x, a.z); a.base ??= bed;
  if (a.base - bed > 5) {                              // over the edge: the floor is far below now
    const into = shaftGap(a.x, a.z) < 0, floor = into ? Math.max(bed, NETHER.top - SWIM_DEEP) : bed; a.y += a.base - floor; a.base = floor;
    if (into && !a.fly && a === mine) { a.fall = { stage: 'leap', t: 0, top: NETHER.top }; a.swim = false; a.wet = 0; a.move = null; a.guard = false; a.drawn = false; a.spring = null; a.vy = Math.max(a.vy, 1.2); eyes.on = false; return; }
  }
  const high = a.base > -46, top = high ? CAVE.y + POOL_TOP : NETHER.top;
  if (bed < top && (high ? streamGap(a.x, a.z) < .3 : netherSea(a.x, a.z) < .6)) settle(a, top, bed); else { a.swim = false; a.wet = 0; a.base += (bed - a.base) * .3; }
  if (a.wet > .05 && a.y < .1 && a.speed > .3) { a.step = (a.step || 0) + a.speed * .025; if (a.step > .7) { a.step = 0; caveRing(a.x, a.z, a.swim ? .55 : .3); } }
  if (a.y > .1) { let h = 1.9; while (h < 40 && netherShape(a.x, a.base + h, a.z) < -.5) h += .4; if (a.y > h - 1.9) { a.y = Math.max(0, h - 1.9); a.vy = Math.min(0, a.vy); } }
}
function netherLeap(a, dt) {                           // falling beside the water. fall() moves you down; here you are only kept clear of the rock
  const f = a.fall; f.t += dt; const cx = NETHER.shaft[0], cz = 111.6, dx = a.x - cx, dz = a.z - cz, r = Math.hypot(dx, dz), most = 10.4 - 2.6 * Math.min(1, f.t); if (r > most) { a.x -= dx / r * (r - most) * Math.min(1, dt * 7); a.z -= dz / r * (r - most) * Math.min(1, dt * 7); }
  a.z += dt * 1.1; shake = Math.max(shake, smooth(-a.vy, 8, 26) * .5); if (Math.random() < dt * 26) burst(V(a.x + (Math.random() - .5) * 2, a.base + a.y + .4 - Math.random() * 1.5, a.z - .8), 0x9fc4d4, 3, 1.6);
  if (a.y > 0) return; a.vy = 0; a.wet = 1.6; a.swim = true; a.speed = 0; a.dry = a.torch ? 1.2 : a.dry; a.torch = false; f.stage = 'under'; f.t = 0; splash(a, 1); splash(a, 1); shake = Math.max(shake, .95); caveRing(a.x, a.z, 1); caveRing(a.x + 1, a.z + .6, .8);
}
function netherCurrent(a, dt) { const dx = a.x + 250, dz = a.z - 103.6, r = Math.hypot(dx, dz) || 1, k = .9 * melt(r, 8, 2) * dt; a.x += dx / r * k; a.z += dz / r * k + (a.z < 122 ? .28 * dt : 0); }      // the falling water pushes you out into the lake
const netherTight = a => a.z > NETHER.z && a.x < -200 ? melt(caveGap(a.x, a.z, false, true), .2, 1.2) * .6 : a.x > -188 ? melt(onLine(NETHER_CRACK, a.x, a.z, 1.2).gap, 1, 0) * melt(ON.far, 13, 17) * melt(ON.far, 140, 118) * .8 : 0;
// The camera: over your shoulder as a rule; when you jump it swings up above you and looks down past you at the water.
function netherView(look, at, f, dt) {
  const n = nether, leap = f?.stage === 'leap' ? smooth(f.t, .05, .75) : f?.stage === 'under' ? 1 - smooth(f.t, .2, 1.5) : 0; n.fall = (n.fall || 0) + (leap - (n.fall || 0)) * Math.min(1, dt * 9);
  if (f?.stage === 'under' && f.t < 1.2) { yaw += angleGap(Math.PI + .25, yaw) * Math.min(1, dt * 4); pitch += (.13 - pitch) * Math.min(1, dt * 4); }      // you come up facing out over the lake
  if (n.fall > .003) { const k = n.fall, back = 1.7 + 1.1 * k; at.lerp(V(look.x + Math.sin(yaw) * back, look.y + 5.2, Math.max(look.z + Math.cos(yaw) * back, 102.2)), k); look.y -= 1.2 * k; }
  const low = caveFloor(at.x, at.z), sea = netherSea(at.x, at.z) < .5 && low < -60 ? NETHER.top + .3 : low + .35, least = f?.stage === 'under' ? sea + .5 : sea; if (at.y < least && least - at.y < 4) at.y = least;
  const fov = 55 + 25 * n.fall * (f?.stage === 'leap' ? smooth(-mine.vy, 0, 22) * .7 + .3 : 1); if (Math.abs(camera.fov - fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
