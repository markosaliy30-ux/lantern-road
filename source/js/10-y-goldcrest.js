// ---------- Goldcrest Hall: the plan, and everything outside ----------
// Where the rich live. The house is planned in its own measures: u to the east and v to the south, from the middle of the front step
// (GC.ox, GC.oz). It has two storeys of real rooms (10-y-goldcrest2.js draws them, only when somebody comes near); who can walk where is
// worked out here, for players, friends and servants alike. What there is to do is in 22s-goldcrest.js.
const GC = {
  ms: performance.now(),
  ox: 778, oz: 12, F: .9, U: 5.3, HIGH: 9.1,           // the ground floor lies .9 m up, the upper floor 5.3
  ring: { x: 775, z: 20, r: 62.2 }, gates: [[778, -42, 2.7], [713, 16, 2.3], [770, 82, 2.3]],      // the park wall: x, z, half the opening
  lake: { x: 808, z: 50, a: 14.5, b: 11, isle: 4.1 }, maze: { x: 795.65, z: -22.35, n: 9, step: 2.3 },
  open: [0, 0], secret: 0, outside: [], night: 0, meshes: {}
};
// Boxes nobody walks through: [u0, u1, v0, v1]. Walls for each storey, then what stands about.
const GC_SHELL = [[-22.5, -1.3, -.5, 0], [1.3, 22.5, -.5, 0], [-22.5, -1.3, 18, 18.5], [1.3, 22.5, 18, 18.5], [-22.5, -22, -.5, 12.2], [-22.5, -22, 13.8, 18.5], [22, 22.5, -.5, 18.5]];
const GC_WALLS = [null,
  [...GC_SHELL, [-7.2, -6.8, 0, 1], [-7.2, -6.8, 3, 13], [-7.2, -6.8, 15, 18], [6.8, 7.2, 0, 1], [6.8, 7.2, 3, 13], [6.8, 7.2, 15, 18], [-22, -7, 8.8, 9.2], [-27.5, -22, 9.5, 10], [-27.5, -22, 14.9, 15.4], [-27.5, -27, 9.5, 15.4]],
  [...GC_SHELL, [-22.5, -22, 12, 14], [-1.4, 1.4, 18, 18.5], [-7.2, -6.8, 0, 13], [-7.2, -6.8, 15, 18], [6.8, 7.2, 0, 13], [6.8, 7.2, 15, 18], [-22, -16.1, 8.8, 9.2], [-13.9, -7, 8.8, 9.2]]];
const GC_THINGS = [null,
  [[-7, -4.7, 4, 11.2], [4.7, 7, 4, 11.2], [-19.2, -9.8, 3.75, 5.25], [-22, -21.2, 2.7, 6.3], [-16.5, -12.5, 8.3, 9], [-21.6, -7.4, 9, 9.75], [-22, -21.35, 9.6, 12.2], [-22, -21.35, 13.8, 17.6], [-16.2, -13.2, 13.1, 14.7], [-11.7, -10.7, 10.9, 11.9], [-18.6, -17.6, 10.9, 11.9], [-9.6, -8.6, 16.6, 17.6], [-6.8, -6, 11.6, 12.6], [6, 6.8, 11.6, 12.6],
    [13.2, 15.8, 16.9, 18], [20.9, 22, 7.2, 10.8], [7.2, 8, 6.4, 9.6], [17.6, 21.6, 1, 2], [-6.8, -6, 15.4, 16.4], [6, 6.8, 15.4, 16.4], [-6.8, -6, .2, .8], [6, 6.8, .2, .8], [8.2, 10.4, 15.6, 17.2], [-27, -25, 10, 12.6], [-25.2, -23.2, 13.9, 14.9], [-27, -26, 12.6, 14.9]],
  [[-4.75, 4.75, 10.75, 11.05], [9.9, 10.1, 11, 18], [7.2, 10.1, 10.75, 11.05], [-21.9, -18.2, 12.2, 15.2], [-15, -12.8, 17.2, 18], [-12.9, -10.5, 9.2, 9.9], [-9.4, -8, 9.3, 10.1], [-21.8, -18.4, 3, 5.8], [-13, -11, 0, .8], [-8, -7.2, 4, 6.6], [-1, 1, 17.2, 18]]];
const GC_TALL = [[[-21.6, -7.4, 9, 9.95], [-22, -21.1, 9.6, 12.2], [-22, -21.1, 13.8, 17.6]], [[-8.2, -7.2, 3.9, 6.7], [-22, -18.1, 12, 15.4], [-22, -18.2, 2.8, 6]]];      // what the camera must not stand in
const GC_OUT = [[-32, -22.5, 3, 15], [22.5, 32, 3, 15], [-4.7, -4.05, -4.1, 0], [4.05, 4.7, -4.1, 0], [-4.7, -4.05, 18, 22.1], [4.05, 4.7, 18, 22.1]];
const gcMaze = aside(4117, () => {                     // the walls of the hedge maze, as boxes in the world
  const { x, z, n, step } = GC.maze, id = (i, j) => i + j * n, mid = (i, j) => i > 2 && i < 6 && j > 2 && j < 6, east = new Set(), south = new Set(), seen = new Set(), path = [[8, 8]]; seen.add(id(8, 8));      // open sides of the cells
  while (path.length) {
    const [i, j] = path[path.length - 1], next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !mid(a, b) && !seen.has(id(a, b))); if (!next.length) { path.pop(); continue; }
    const [a, b] = next[Math.floor(rand() * next.length)]; seen.add(id(a, b)); path.push([a, b]); if (a !== i) east.add(id(Math.min(a, i), j)); else south.add(id(i, Math.min(b, j)));
  }
  for (let i = 3; i < 6; i++) for (let j = 3; j < 6; j++) { if (i < 5) east.add(id(i, j)); if (j < 5) south.add(id(i, j)); } east.add(id(5, 4));      // the round in the middle opens away from the way in
  const list = [], T = .34, run = (open, make) => { let from = -1; for (let k = 0; k <= n; k++) { const wall = k < n && !open(k); if (wall && from < 0) from = k; if (!wall && from >= 0) { list.push(make(from, k)); from = -1; } } };
  for (let i = -1; i < n; i++) run(j => i < 0 ? j === 4 : i < n - 1 && east.has(id(i, j)), (a, b) => [x + (i + 1) * step - T, x + (i + 1) * step + T, z + a * step - T, z + b * step + T]);
  for (let j = -1; j < n; j++) run(i => j >= 0 && j < n - 1 && south.has(id(i, j)), (a, b) => [x + a * step - T, x + b * step + T, z + (j + 1) * step - T, z + (j + 1) * step + T]);
  return Object.assign(list, { east, south, spot: (i, j) => [x + (i + .5) * step, z + (j + .5) * step] });
});
const gcAt = { x: 0, z: 0 };
function gcHits(list, r) { for (const [x0, x1, z0, z1] of list) { const l = gcAt.x - x0 + r, q = x1 + r - gcAt.x, n = gcAt.z - z0 + r, f = z1 + r - gcAt.z, m = Math.min(l, q, n, f); if (m <= 0) continue; if (m === l) gcAt.x -= l; else if (m === q) gcAt.x += q; else if (m === n) gcAt.z -= n; else gcAt.z += f; } }
const gcDeep = (u, v) => Math.max(Math.min(u + 22.5, 22.5 - u, v + .5, 18.5 - v), Math.min(u + 27.5, -22 - u, v - 9.5, 15.4 - v));      // how far inside the house a place is; below 0 is out of doors
const gcStep = v => clamp(Math.min(v + 4, 22 - v) / 3, 0, 1) * GC.F;
// a.gcl: 0 out of doors, 1 on the ground floor, 2 upstairs, 3 on the stairs. True: this has settled where they stand.   (hook in collide, 17-actors.js)
function walkGold(a) {
  const R = GC.ring, far0 = Math.hypot(a.x - R.x, a.z - R.z); if (far0 > 66 || doomsday.ruined || a.cave) { a.gcl = 0; return false; }
  let u = a.x - GC.ox, v = a.z - GC.oz, L = a.gcl || 0; const deep = gcDeep(u, v), big = a.walk4 || a.mount || (a.girth || 0) > 1;
  if (!L && deep > 1.1 && !big) L = (a.base || 0) > 3 ? 2 : 1;      // put there by something other than their own feet
  if (!L && deep > .25 && Math.abs(u) < 1.4 && !big && GC.open[v < 9 ? 0 : 1] > .4) L = 1;
  if (L && deep < 0) L = 0;
  if (L) {
    gcAt.x = u; gcAt.z = v; const r = .24;
    if (L === 1 && Math.abs(u) > 4.8 && Math.abs(u) < 6.9 && v > 3.6 && v < 5 && (a.gcv ?? 9) < 4.1) L = 3;
    if (L === 2 && Math.abs(u) > 4.6 && Math.abs(u) < 7 && v < 11) L = 3;
    if (L === 3) {
      gcAt.x = Math.sign(u) * clamp(Math.abs(u), 4.95, 6.6); a.base = GC.F + (GC.U - GC.F) * clamp((v - 4) / 7, 0, 1); if (v < 3.75) L = 1; else if (v > 11.02) L = 2;
    } else {
      for (let k = 0; k < 2; k++) { gcHits(GC_WALLS[L], r); if (L === 1 && GC.secret < .8) gcHits([[-22.4, -21.35, 12.1, 13.9]], r); gcHits(GC_THINGS[L], r); }
      if (L === 2) gcAt.x = Math.max(gcAt.x, -21.76); const to = L === 2 ? GC.U : GC.F; a.base = Math.abs((a.base || 0) - to) > 1 && a === mine && L === 1 && a.base > to ? to : (a.base || 0) + (to - (a.base || 0)) * .3;
    }
    a.x = gcAt.x + GC.ox; a.z = gcAt.z + GC.oz; a.gcl = L; a.gcv = gcAt.z; return true;
  }
  a.gcl = 0; a.gcv = v;
  if (Math.abs(u) < 33 && v > -4.6 && v < 22.6) {      // close to the house: its walls, the wings and the steps
    gcAt.x = u; gcAt.z = v; if (deep > 0 && !(Math.abs(u) < 1.2 && !big && GC.open[v < 9 ? 0 : 1] > .4)) { if (v < 1.2 && u > -23 && u < 23) gcAt.z = -.75; else if (v > 16.8 && u > -23 && u < 23) gcAt.z = 18.75; }
    gcHits(GC_SHELL, .25); if (GC.open[0] <= .4 || big) gcHits([[-1.4, 1.4, -.5, 0]], .25); if (GC.open[1] <= .4 || big) gcHits([[-1.4, 1.4, 18, 18.5]], .25); gcHits(GC_OUT, .25);
    a.x = gcAt.x + GC.ox; a.z = gcAt.z + GC.oz;
    if (Math.abs(gcAt.x) < 4.1 && (gcAt.z < 0 || gcAt.z > 18)) { a.base = (a.base || 0) + (gcStep(gcAt.z) - (a.base || 0)) * .4; return true; }
    return false;
  }
  const M = GC.maze, span = M.n * M.step; if (a.x > M.x - 1 && a.x < M.x + span + 1 && a.z > M.z - 1 && a.z < M.z + span + 1 && a.y < 1.6) { gcAt.x = a.x; gcAt.z = a.z; gcHits(gcMaze, .24); gcHits(gcMaze, .24); a.x = gcAt.x; a.z = gcAt.z; return false; }
  const W = GC.lake, dx = a.x - W.x, dz = a.z - W.z, e = Math.hypot(dx / W.a, dz / W.b);
  if (e < 1.02) {                                      // the lake: over the bridge to the little temple, or round it
    const onBridge = Math.abs(dz) < 1.15 && dx < -W.isle + .7, onIsle = Math.hypot(dx, dz) < W.isle;
    if (!onBridge && !onIsle && !(a.gcw && e < .97)) { a.x = W.x + dx / (e || 1) * 1.03; a.z = W.z + dz / (e || 1) * 1.03; a.gcw = false; return false; }
    if (dx < -W.isle + .3) a.z = W.z + clamp(dz, -.9, .9); else { const d = Math.hypot(dx, dz), k = Math.min(1, (W.isle - .25) / (d || 1)); if (!(onBridge && dx < 0)) { a.x = W.x + dx * k; a.z = W.z + dz * k; } }
    const d2 = Math.hypot(a.x - W.x, a.z - W.z), hold = [0, 1, 2, 3, 4, 5].map(i => i / 6 * 6.283 + .52); for (const q of hold) { const px = W.x + Math.cos(q) * 3, pz = W.z + Math.sin(q) * 3, g = Math.hypot(a.x - px, a.z - pz); if (g < .5 && g > .001) { a.x = px + (a.x - px) / g * .5; a.z = pz + (a.z - pz) / g * .5; } }
    if (d2 < 1.05 && d2 > .001) { a.x = W.x + (a.x - W.x) / d2 * 1.05; a.z = W.z + (a.z - W.z) / d2 * 1.05; }
    a.gcw = true; const rim = -W.a * Math.sqrt(Math.max(0, 1 - (dz / W.b) ** 2)); a.base = (a.base || 0) + ((dx > -W.isle ? .42 : gcArch((dx - rim) / (-W.isle - rim))) - (a.base || 0)) * .4; return true;
  }
  a.gcw = false;
  if (Math.abs(far0 - R.r) < .62) {                    // the park wall
    let gate = false; for (const [x, z, w] of GC.gates) if (Math.hypot(a.x - x, a.z - z) < w + .5) gate = true;
    if (!gate && a.y < 2) { const k = (far0 < R.r ? R.r - .62 : R.r + .62) / far0; a.x = R.x + (a.x - R.x) * k; a.z = R.z + (a.z - R.z) * k; }
  }
  return false;
}
const gcArch = t => .42 * clamp(t * 5, 0, 1) + .5 * Math.sin(clamp(t, 0, 1) * Math.PI);
// Something solid for the camera, when the player is in the house?   (hook in inWall, 21-frame.js)
function gcCamera(q) {
  const u = q.x - GC.ox, v = q.z - GC.oz, y = q.y, up = mine.gcl === 2 || mine.gcl === 3 && mine.base > 3.4; if (gcDeep(u, v) < 0) return !(Math.abs(u) < 1.5 && y < 4.4);
  const door = y < GC.F + 2.9, low = y < GC.U - .35, p = .14;
  if (low || !up && y < GC.U) for (const [a, b, c, d] of GC_WALLS[1]) if (u > a - p && u < b + p && v > c - p && v < d + p) return true;
  if (!low) for (const [a, b, c, d] of GC_WALLS[2]) if (u > a - p && u < b + p && v > c - p && v < d + p) return true;
  if (!door && low && (Math.abs(Math.abs(u) - 7) < .3 || v < .1 || v > 17.9)) return true;
  if (y > GC.U + 2.8 && Math.abs(Math.abs(u) - 7) < .3) return true;
  for (const [a, b, c, d] of low ? GC_TALL[0] : GC_TALL[1]) if (u > a && u < b && v > c && v < d && y < (low ? 4.6 : GC.U + 3)) return true;
  if (u < -21.9 && (GC.secret < .8 || y > 3.6)) return true;
  const tall = Math.abs(u) < 6.9 && v < 11.1 || u > 7.1; if (tall) return y > GC.HIGH - .35 || u > 7.1 && u < 10 && v > 11 && y > GC.U - .4 && y < GC.U;
  if (y > GC.U - .42 && y < GC.U + .05) return true; return y > GC.HIGH - .35;
}

// ----- Building: boxes and shapes gathered by district and material -----
const gcPix = (size, draw) => { const t = canvasTexture(size, draw, true); t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; return t; };
const gcTex = aside(9091, () => {
  const spot = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  return {
    ashlar: gcPix(128, g => { spot(g, 0, 0, 128, 128, '#c9bda2'); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const x0 = x * 32 + (y % 2) * 16, v = 236 + Math.floor(rand() * 4) * 6; spot(g, x0 + 1, y * 16 + 1, 31, 15, `rgb(${v},${v - 4},${v - 12})`); spot(g, x0 + 1, y * 16 + 1, 31, 1, '#fffdf4'); for (let k = 0; k < 5; k++) spot(g, x0 + 2 + rand() * 26, y * 16 + 2 + rand() * 11, 2, 1, rand() < .5 ? 'rgba(255,255,255,.5)' : 'rgba(150,130,100,.2)'); } }),
    slate: gcPix(128, g => { spot(g, 0, 0, 128, 128, '#555'); for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const x0 = x * 16 + (y % 2) * 8, v = 178 + Math.floor(rand() * 5) * 15; spot(g, x0 + 1, y * 16, 15, 14, `rgb(${v},${v},${v})`); spot(g, x0 + 1, y * 16 + 13, 15, 1, 'rgba(0,0,0,.35)'); spot(g, x0 + 1, y * 16, 15, 3, 'rgba(0,0,0,.2)'); } }),
    leaf: gcPix(128, g => { spot(g, 0, 0, 128, 128, '#8c8c8c'); for (let i = 0; i < 1900; i++) { const v = 130 + Math.floor(rand() * 6) * 25; spot(g, rand() * 64 * 2, rand() * 64 * 2, 2 + (i % 3), 2, `rgb(${v},${v},${v * .9 | 0})`); } }),
    gravel: gcPix(128, g => { spot(g, 0, 0, 128, 128, '#dcd3bd'); for (let i = 0; i < 1700; i++) { const v = 170 + Math.floor(rand() * 6) * 15; spot(g, rand() * 128, rand() * 128, 2, 1 + i % 2, `rgb(${v},${v - 6},${v - 20})`); } }),
    pane: gcPix(64, g => { const s = g.createLinearGradient(0, 0, 0, 64); s.addColorStop(0, '#ffffff'); s.addColorStop(.6, '#cfcfcf'); s.addColorStop(1, '#e8e8e8'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 9; i++) spot(g, rand() * 60, rand() * 60, 8, 3, 'rgba(255,255,255,.35)'); for (let x = 0; x <= 64; x += 21) spot(g, x - 1, 0, 3, 64, '#5e5a52'); for (let y = 0; y <= 64; y += 16) spot(g, 0, y - 1, 64, 3, '#5e5a52'); })
  };
});
class GcPile {                                         // boxes are pushed straight into the lists: much quicker than a geometry for each
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.at(0, 0, 0); }
  at(x, z, turn = 0, y = 0) { this.X = x; this.Z = z; this.Y = y; this.turn = turn; this.s = Math.sin(turn); this.k = Math.cos(turn); return this; }
  v(x, y, z, nx, ny, nz, u, v, c, l = 1) { const { s, k } = this; this.p.push(this.X + x * k + z * s, this.Y + y, this.Z - x * s + z * k); this.n.push(nx * k + nz * s, ny, -nx * s + nz * k); this.t.push(u, v); this.c.push(c.r * l, c.g * l, c.b * l); }
  // w, h, d stands on y; soot: how much darker at the ground. uv in metres / scale.
  box(w, h, d, x, y, z, color, { ry = 0, scale = 2, light = 1, low = 1, open = false } = {}) {
    const c = gcTint.set(color), a = Math.sin(ry), b = Math.cos(ry), W = w / 2, D = d / 2, face = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, nx, ny, nz, l, m) => {
      const put = (px, py, pz, q, r) => this.v(x + px * b + pz * a, y + py, z - px * a + pz * b, nx * b + nz * a, ny, -nx * a + nz * b, q / scale, r / scale, c, light * (py > h * .5 ? 1 : low)); put(x0, y0, z0, 0, 0); put(x1, y1, z1, l, 0); put(x2, y2, z2, l, m); put(x0, y0, z0, 0, 0); put(x2, y2, z2, l, m); put(x3, y3, z3, 0, m); };
    face(-W, 0, D, W, 0, D, W, h, D, -W, h, D, 0, 0, 1, w, h); face(W, 0, -D, -W, 0, -D, -W, h, -D, W, h, -D, 0, 0, -1, w, h); face(W, 0, D, W, 0, -D, W, h, -D, W, h, D, 1, 0, 0, d, h); face(-W, 0, -D, -W, 0, D, -W, h, D, -W, h, -D, -1, 0, 0, d, h);
    if (!open) face(-W, h, D, W, h, D, W, h, -D, -W, h, -D, 0, 1, 0, w, d); if (this.Y + y > .3) face(-W, 0, -D, W, 0, -D, W, 0, D, -W, 0, D, 0, -1, 0, w, d);
  }
  quad(a, b, c, d, color, scale = 2, light = 1, uv = null) {       // four corners, seen turning left
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, q = Math.hypot(...e) / scale, r = Math.hypot(...f) / scale, k = gcTint.set(color), [u0, v0, u1, v1] = uv || [0, 0, q, r], tilt = uv ? 0 : (e[0] * (c[0] - d[0]) + e[1] * (c[1] - d[1]) + e[2] * (c[2] - d[2])) / Math.hypot(...e) / scale, off = uv ? 0 : (f[0] * e[0] + f[1] * e[1] + f[2] * e[2]) / Math.hypot(...e) / scale;
    const put = (p, u, v) => this.v(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, u, v, k, light); const cu = uv ? u1 : off + tilt, du = uv ? u0 : off; put(a, u0, v0); put(b, u1, v0); put(c, cu, v1); put(a, u0, v0); put(c, cu, v1); put(d, du, v1);
  }
  geo(g, color, m = null, light = 1) {                 // any other shape
    if (m) g.applyMatrix4(m); g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, f = typeof color === 'function', c = f ? null : gcTint.set(color);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); this.v(x, y, z, n.getX(i), n.getY(i), n.getZ(i), t ? t.getX(i) : 0, t ? t.getY(i) : 0, f ? gcTint.set(color(x, y, z)) : c, light); }
  }
  turned(points, x, y, z, color, seg = 10, light = 1) { this.geo(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), seg).translate(x, y, z), color, null, light); }
  ball(r, x, y, z, color, a = 8, b = 6, sx = 1, sy = 1, sz = 1) { this.geo(new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z), color); }
  done() { const g = new THREE.BufferGeometry(); for (const [k, l, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.t, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, s)); g.computeBoundingSphere(); return g; }
}
const gcTint = new THREE.Color();
const GCM = {
  stone: new THREE.MeshLambertMaterial({ map: gcTex.ashlar, vertexColors: true }), slate: new THREE.MeshLambertMaterial({ map: gcTex.slate, vertexColors: true, side: THREE.DoubleSide }), leaf: new THREE.MeshLambertMaterial({ map: gcTex.leaf, vertexColors: true }),
  gravel: new THREE.MeshLambertMaterial({ map: gcTex.gravel, vertexColors: true }), plain: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), glass: new THREE.MeshBasicMaterial({ map: gcTex.pane, vertexColors: true, side: THREE.DoubleSide })
};
GCM.leaf.onBeforeCompile = seeThrough; GCM.leaf.customProgramCacheKey = () => 'gc-leaf';      // a hedge between you and the camera dissolves
// Pale stone that faces away from the sun still catches some of the sky, or the front of the house would always be grey.
const GCC = { stone: 0xe8dcbf, trim: 0xf7f0de, shade: 0xc4b592, gold: 0xe0ad3a, dull: 0x9c7426, slate: 0x66748c, lead: 0x59616e, box: 0x6a9c46, yew: 0x558a3e, iron: 0x23262b, gravel: 0xe2d2ab };

aside(77031, () => {
  const { ox, oz, F } = GC, P = Math.PI, S = GCC, piles = {}, on = (name, mat) => piles[name + ' ' + mat] ||= new GcPile(), vary = (c, k = .05) => gcVary.set(c).multiplyScalar(between(1 - k, 1 + k)).getHex();
  const gcVary = new THREE.Color(), stand = (x, z, r) => solids.push([x, z, r]);
  // Small things found all over the grounds.
  const urn = (p, x, y, z, c = S.trim, bush = null, s = 1) => { p.turned([[0, 0], [.2, 0], [.2, .06], [.08, .12], [.08, .2], [.26, .36], [.31, .58], [.26, .64], [.33, .7], [.28, .7], [0, .6]].map(q => q.map(v => v * s)), x, y, z, c, 10); if (bush) p.ball(.3 * s, x, y + .78 * s, z, bush, 8, 6); };
  const plinth = (p, x, z, w, h, c = S.trim, y = 0) => { p.box(w + .16, .14, w + .16, x, y, z, c); p.box(w, h - .26, w, x, y + .14, z, c); p.box(w + .18, .12, w + .18, x, y + h - .12, z, c); };
  const figure = (p, x, y, z, turn, kind = 0, c = 0xf1ece0) => {      // a marble person
    const q = new GcPile(); q.turned([[.3, 0], [.31, .06], [.24, .5], [.19, .86], [.15, 1.0], [.2, 1.24], [.23, 1.4], [.1, 1.5], [.06, 1.56]], 0, 0, 0, c, 9); q.ball(.115, 0, 1.68, 0, c, 9, 7, .9, 1.15, 1); q.ball(.12, 0, 1.72, -.04, tint(c, .92), 7, 5, 1, .9, .9);
    const arm = (s, b, e) => { q.geo(limb(V(s * .2, 1.36, 0), V(...b), .055, .045, 6), c); q.geo(limb(V(...b), V(...e), .045, .035, 6), c); }; if (kind === 0) { arm(1, [.36, 1.55, .08], [.3, 1.92, .16]); arm(-1, [-.33, 1.08, .06], [-.16, 1.0, .2]); q.ball(.09, .3, 2.0, .18, S.gold, 7, 5); } else if (kind === 1) { arm(1, [.36, 1.1, .1], [.1, 1.2, .3]); arm(-1, [-.36, 1.1, .1], [-.1, 1.2, .3]); q.box(.3, .2, .05, 0, 1.14, .3, S.gold); } else { arm(1, [.4, 1.12, 0], [.24, 1.0, .02]); arm(-1, [-.42, 1.3, .12], [-.06, 1.3, .27]); q.turned([[.17, 0], [.17, .03], [.11, .03], [.09, .13], [0, .15]], 0, 1.8, -.01, c, 9); }
    const s = Math.sin(turn), k = Math.cos(turn); for (let i = 0; i < q.p.length; i += 3) { p.p.push(x + q.p[i] * k + q.p[i + 2] * s, y + q.p[i + 1], z - q.p[i] * s + q.p[i + 2] * k); p.n.push(q.n[i] * k + q.n[i + 2] * s, q.n[i + 1], -q.n[i] * s + q.n[i + 2] * k); } p.t.push(...q.t); p.c.push(...q.c);
  };
  const cone = (p, x, z, h, r, y = 0) => { p.geo(new THREE.ConeGeometry(r, h, 9, 3).translate(x, y + h / 2, z), (a, b) => tint(S.yew, .75 + .55 * (b - y) / h)); };
  const poms = (p, x, z, y = 0) => { for (const [h, r] of [[.55, .52], [1.25, .4], [1.8, .27]]) p.ball(r, x, y + h, z, (a, b) => tint(S.box, .72 + .5 * smooth(b, y + h - r, y + h + r)), 9, 7); };
  const hedge = (p, x0, x1, z0, z1, h, c = S.box) => { const k = between(.94, 1.06); p.box(x1 - x0, h, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, tint(c, k), { scale: 1.1, low: .62 }); p.quad([x0, h + .005, z1], [x1, h + .005, z1], [x1, h + .005, z0], [x0, h + .005, z0], tint(c, k * 1.22), 1.1); };

  // ----- The house -----
  const W = on('house', 'stone'), T = on('trim', 'plain'), G = on('house', 'glass'), R = on('house', 'slate'), N = on('fine', 'plain'), top = 9.6;
  // One side: s runs along it, from its middle; out points away from the house.
  const side = (x, z, turn, draw) => { for (const p of [W, T, G, R, N]) p.at(x, z, turn); draw(); for (const p of [W, T, G, R, N]) p.at(0, 0, 0); };
  const window = (s, y, w, h, crown = 0, gold = false, dark = false) => {
    G.quad([s - w / 2, y, .03], [s + w / 2, y, .03], [s + w / 2, y + h, .03], [s - w / 2, y + h, .03], dark ? 0x4a4844 : 0xffffff, 1, 1, [0, 0, 1, Math.round(h / w * 1.4) / 2]);
    for (const e of [-1, 1]) T.box(.17, h + .1, .14, s + e * (w / 2 + .07), y - .05, .06, S.trim); T.box(w + .6, .13, .3, s, y - .16, .1, S.trim); T.box(w + .4, .2, .17, s, y + h, .07, S.trim);
    if (crown === 1) { T.box(w + .7, .1, .34, s, y + h + .22, .12, S.trim); T.geo(new THREE.CylinderGeometry(.01, (w + .7) / 2 / Math.cos(P / 6) * .87, .24, 3, 1).rotateY(P / 6).rotateX(P / 2), S.trim, matrix(V(s, y + h + .5, .12), 0, V(1.12, .62, 1))); }
    else if (crown === 2) { T.box(w + .7, .1, .34, s, y + h + .22, .12, S.trim); T.geo(new THREE.CylinderGeometry((w + .5) / 2, (w + .5) / 2, .24, 12, 1, false, -P / 2, P).rotateX(-P / 2).scale(1, .55, 1), S.trim, matrix(V(s, y + h + .3, .12))); }
    if (gold) T.box(.18, .26, .22, s, y + h - .04, .1, S.gold);
  };
  // A wall with the doorway left out of it.
  const holed = (half, out, h, c, light) => { for (const [a, b, y0, y1] of [[-half, -1.3, 0, h], [1.3, half, 0, h], [-1.3, 1.3, 0, F], [-1.3, 1.3, F + 3.2, h]]) W.quad([a, y0, out], [b, y0, out], [b, y1, out], [a, y1, out], c, 2.6, light); };
  const L = 1.5, walls = (len, light, bays, skipLow = []) => {      // a whole face: plinth, stone, bands, windows
    if (len > 20) holed(len / 2, 0, top, S.stone, light); else W.quad([-len / 2, 0, 0], [len / 2, 0, 0], [len / 2, top, 0], [-len / 2, top, 0], S.stone, 2.6, light); T.box(len + .3, .9, .3, 0, 0, .05, S.shade, { light }); T.box(len + .2, .28, .3, 0, 5.0, .05, S.trim, { light }); T.box(len + .5, .22, .5, 0, top - .55, .12, S.trim, { light }); T.box(len + .9, .28, .8, 0, top - .33, .2, S.trim, { light }); T.box(len + .1, .1, .16, 0, top - .78, .05, S.gold, { light });
    for (let i = 0, n = Math.round(len / .8); i < n; i++) N.box(.2, .16, .3, -len / 2 + (i + .5) * len / n, top - .7, .16, S.shade, { light });      // the teeth under the cornice
    bays.forEach((s, i) => { if (!skipLow.includes(i)) window(s, 1.55, 1.35, 2.7, 1 + i % 2, true); window(s, 5.95, 1.25, 2.1, 0, false); });
  };
  const BAYS = [8.6, 11.5, 14.5, 17.5, 20.3], both2 = [...BAYS.map(b => -b).reverse(), ...BAYS];
  for (const [z, turn, light, k] of [[-.5, P, L, -1], [18.5, 0, 1.05, 1]]) side(ox, oz + z, turn, () => {
    walls(45, light, both2); for (const s of [-22.2, -7.4, 7.4, 22.2]) for (let i = 0; i < 9; i++) T.box(i % 2 ? .75 : 1.0, .98, .2, s * .995, .9 + i * .97 * .92, .05, i % 2 ? S.trim : S.stone, { light });      // corner stones
    // The middle steps forward: four tall columns, a gilded gable and a balcony over the door.
    T.box(13.6, .26, 2.2, 0, 0, .95, S.shade, { light }); holed(6.9, .35, top + .4, S.trim, light); for (const e of [-1, 1]) W.box(.02, top, .36, e * 6.9, 0, .17, S.stone, { light });
    for (const s of [-5.6, -3.1, 3.1, 5.6]) { T.box(.98, .5, .98, s, F - .02, 1.05, S.trim, { light }); T.turned([[.46, 0], [.46, .1], [.38, .16], [.42, .24], [.36, .32], [.37, 3], [.3, 7.2], [.36, 7.28], [.32, 7.36], [.32, 7.5], [.52, 7.95], [.56, 8.1], [0, 8.1]], s, F + .4, 1.05, (x, y) => y > F + 7.7 ? S.gold : S.trim, 12, light); }
    T.box(13.9, .55, 2.1, 0, top - .22, .95, S.trim, { light }); T.box(14.4, .2, 2.5, 0, top + .33, .95, S.trim, { light }); T.box(13.7, .14, .12, 0, top - .05, 2.02, S.gold, { light });
    { const h = 3.1, a = [-7.1, top + .5, 1.9], b = [7.1, top + .5, 1.9], c = [0, top + .5 + h, 1.9], g = 7.2, far1 = -4; T.quad(a, b, c, c, S.stone, 2, light); T.quad([-6.2, top + .62, 1.93], [6.2, top + .62, 1.93], [0, top + 3.2, 1.93], [0, top + 3.2, 1.93], S.trim, 2, light * .9);
      for (const e of [-1, 1]) { const l = Math.hypot(g, h); T.geo(new THREE.BoxGeometry(l + .4, .26, .8), S.trim, matrix(V(e * g / 2, top + .56 + h / 2, 1.85), 0, 1, 0, -e * Math.atan2(h, g)), light); T.geo(new THREE.BoxGeometry(l, .09, .1), S.gold, matrix(V(e * g / 2 * .94, top + .36 + h / 2, 2.3), 0, 1, 0, -e * Math.atan2(h, g)), light); const q = e > 0 ? [[7.4, top + .5, 2.2], [7.4, top + .5, far1], [0, top + .72 + h, far1], [0, top + .72 + h, 2.2]] : [[-7.4, top + .5, far1], [-7.4, top + .5, 2.2], [0, top + .72 + h, 2.2], [0, top + .72 + h, far1]]; R.quad(...q, S.slate, 2); }
      T.geo(new THREE.CylinderGeometry(.95, .95, .16, 20).rotateX(P / 2), S.gold, matrix(V(0, top + 1.72, 1.98)), light); T.geo(new THREE.CylinderGeometry(.78, .78, .2, 20).rotateX(P / 2), 0x7a1f2c, matrix(V(0, top + 1.72, 1.98)), light);      // the crest: a golden peacock on red
      T.ball(.24, 0, top + 1.62, 2.1, S.gold, 8, 6, .8, 1.2, .4); T.ball(.12, 0, top + 2.02, 2.12, S.gold, 7, 5, 1, 1, .5); for (let i = -3; i <= 3; i++) T.ball(.09, Math.sin(i * .42) * .55, top + 1.72 + Math.cos(i * .42) * .5, 2.09, i % 2 ? 0x2f7a86 : S.gold, 6, 4, 1, 1, .4); }
    for (const s of [-4.35, 4.35]) { window(s, 1.55, 1.1, 2.7, 2, true); window(s, 5.95, 1.1, 2.3, 1, true); } for (const s of [-1.65, 0, 1.65]) window(s, 5.75, 1.0, 2.8, 0, true);
    T.box(5.4, .22, 1.3, 0, 4.72, 1.0, S.trim, { light }); for (const e of [-2.2, 2.2]) T.box(.3, .6, .9, e, 4.14, .85, S.trim, { light }); for (let i = 0; i <= 18; i++) N.box(.05, .8, .05, -2.6 + i * .289, 4.94, 1.58, S.gold); T.box(5.35, .07, .09, 0, 5.74, 1.58, S.gold);
    // The doorway itself is open; its leaves are hung in 22s-goldcrest.js.
    for (const e of [-1, 1]) T.box(.36, 3.3, .5, e * 1.5, F, .32, S.trim, { light }); T.box(3.5, .42, .6, 0, F + 3.2, .36, S.trim, { light }); T.box(.4, .52, .5, 0, F + 3.14, .5, S.gold); T.box(2.62, .3, .96, 0, F - .295, -.12, S.trim, { light });
    for (const e of [-1, 1]) { T.box(.12, .5, .12, e * 2.25, 2.7, .55, S.iron); T.ball(.17, e * 2.25, 3.25, .62, 0xffd98a, 7, 5); T.box(.3, .05, .3, e * 2.25, 3.42, .62, S.gold); }
    // Steps, with a low wall and a lion's share of flowers.
    for (let i = 0; i < 6; i++) W.box(8.1, .15, 3.6 - i * .5, 0, i * .15, 1.75 - i * .25, S.trim, { scale: 3, light });
    for (const e of [-1, 1]) { W.box(.62, F + .3, 3.75, e * 4.37, 0, 1.85, S.stone, { light }); T.box(.78, .12, 3.9, e * 4.37, F + .3, 1.85, S.trim, { light }); urn(N, e * 4.37, F + .42, 3.3, S.trim, 0xc2415a, 1.15); urn(N, e * 4.37, F + .42, .9, S.trim, S.box, 1); }
  });
  side(ox - 22.5, oz + 9, -P / 2, () => walls(19, 1.0, [-7.2, -3.6, 0, 3.6, 7.2], [1, 2, 3])); side(ox + 22.5, oz + 9, P / 2, () => walls(19, 1.05, [-7.2, -3.6, 0, 3.6, 7.2], [1, 2, 3]));
  // Roof: steep slates, a flat lead top, a balustrade, dormers and a gilded cupola.
  { const a = 22.1, v0 = -.1, v1 = 18.1, i = 2.7, y1 = top + 3.4, q = (p, r, s, t) => R.quad(...[p, r, s, t].map(([u, y, v]) => [ox + u, y, oz + v]), S.slate, 2);
    q([a, top, v0], [-a, top, v0], [-a + i, y1, v0 + i], [a - i, y1, v0 + i]); q([-a, top, v1], [a, top, v1], [a - i, y1, v1 - i], [-a + i, y1, v1 - i]); q([-a, top, v0], [-a, top, v1], [-a + i, y1, v1 - i], [-a + i, y1, v0 + i]); q([a, top, v1], [a, top, v0], [a - i, y1, v0 + i], [a - i, y1, v1 - i]);
    R.quad(...[[-a + i, y1, v1 - i], [a - i, y1, v1 - i], [a - i, y1, v0 + i], [-a + i, y1, v0 + i]].map(([u, y, v]) => [ox + u, y, oz + v]), S.lead, 3);
    for (const v of [v0 + i, v1 - i]) T.box(2 * (a - i) + .2, .16, .22, ox, y1, oz + v, S.gold); for (const u of [-a + i, a - i]) T.box(.22, .16, v1 - v0 - 2 * i, ox + u, y1, oz + 9, S.gold);
    for (const [v, s] of [[-.55, -1], [18.55, 1]]) for (const e of [-1, 1]) { const from = 7.6, to = 22.8; T.box(to - from, .12, .3, ox + e * (from + to) / 2, top + .9, oz + v, S.trim); T.box(to - from, .14, .3, ox + e * (from + to) / 2, top - .04, oz + v, S.trim); for (let k = 0; k < 30; k++) N.box(.16, .8, .16, ox + e * (from + .25 + k * (to - from) / 30), top + .1, oz + v, S.trim); for (const u of [from, 12.7, 17.7, to]) { T.box(.4, 1.12, .4, ox + e * u, top, oz + v, S.trim); urn(N, ox + e * u, top + 1.1, oz + v, S.trim, null, .9); } }
    for (const e of [-1, 1]) { T.box(.3, .12, 19, ox + e * 22.8, top + .9, oz + 9, S.trim); for (let k = 0; k < 36; k++) N.box(.16, .8, .16, ox + e * 22.8, top + .1, oz - .2 + k * .52, S.trim); }
    for (const [z, turn] of [[.75, P], [17.25, 0]]) side(ox, oz + z, turn, () => { for (const s of [-19, -14.5, -10, 10, 14.5, 19]) { W.box(1.5, 1.75, 1.5, s, top + .35, -.2, S.trim, { light: turn ? L : 1 }); G.quad([s - .5, top + .65, .57], [s + .5, top + .65, .57], [s + .5, top + 1.95, .57], [s - .5, top + 1.95, .57], 0xffffff, 1, 1, [0, 0, 1, 1]); T.geo(new THREE.CylinderGeometry(.95, .95, 1.9, 12, 1, false, -P / 2, P).rotateX(-P / 2).scale(1, .6, 1), S.slate, matrix(V(s, top + 2.08, -.1))); T.box(1.9, .1, .14, s, top + 2.05, .8, S.gold); } });
    for (const [u, v] of [[-19.2, 6], [-19.2, 12], [-10.5, 5], [-10.5, 13], [10.5, 5], [10.5, 13], [19.2, 6], [19.2, 12]]) { W.box(1.5, 4.4, 1.05, ox + u, y1 - .6, oz + v, S.stone, { scale: 1.6 }); T.box(1.8, .2, 1.35, ox + u, y1 + 3.6, oz + v, S.trim); T.box(1.64, .1, 1.2, ox + u, y1 + 2.9, oz + v, S.gold); for (const e of [-.45, 0, .45]) { T.turned([[.15, 0], [.12, .5], [.17, .56], [.17, .64], [.1, .64]], ox + u + e, y1 + 3.8, oz + v, 0xb5694a, 8); GC.outside.pots ||= []; GC.outside.pots.push(V(ox + u + e, y1 + 4.4, oz + v)); } }
    // The cupola.
    W.geo(new THREE.CylinderGeometry(3.3, 3.5, 3, 8, 1).translate(ox, y1 + 1.2, oz + 9), S.trim); for (let k = 0; k < 8; k++) side(ox + Math.sin(k * P / 4 + P / 8) * 3.12, oz + 9 + Math.cos(k * P / 4 + P / 8) * 3.12, k * P / 4 + P / 8, () => { G.quad([-.62, y1 + .5, .06], [.62, y1 + .5, .06], [.62, y1 + 2.4, .06], [-.62, y1 + 2.4, .06], 0xffffff, 1, 1, [0, 0, 1, 1]); T.box(1.5, .14, .2, 0, y1 + 2.42, .02, S.gold); });
    T.turned([[3.3, 0], [3.75, .1], [3.75, .34], [3.3, .4]], ox, y1 + 2.65, oz + 9, S.trim, 16); T.turned([[3.3, 0], [3.2, .9], [2.8, 1.8], [2.1, 2.6], [1.2, 3.1], [.7, 3.3], [.62, 3.4], [.62, 4.3], [.8, 4.4], [.5, 4.7], [.14, 5.1], [.1, 5.8], [0, 6.5]], ox, y1 + 3.05, oz + 9, (x, y, z) => { const q = Math.atan2(x - ox, z - oz - 9), rib = Math.abs(Math.sin(q * 4)) < .2; return y > y1 + 6.35 || rib ? S.gold : 0x5f9a8a; }, 32); T.ball(.34, ox, y1 + 8.8, oz + 9, S.gold); GC.flag = V(ox, y1 + 9, oz + 9); }
  // Two low wings: the glass house for orange trees in the east, the kitchens in the west (with a back door that is only painted on).
  for (const e of [-1, 1]) {
    const cx = ox + e * 27.25, w = 9.5, h = 4.7, glassy = e > 0; for (const [z, turn, len, l] of [[3, P, w, L], [15, 0, w, 1.05]]) side(cx, oz + z, turn, () => {
      W.quad([-len / 2, 0, 0], [len / 2, 0, 0], [len / 2, h, 0], [-len / 2, h, 0], S.stone, 2.6, l); T.box(len + .2, .7, .24, 0, 0, .05, S.shade, { light: l }); T.box(len + .5, .3, .5, 0, h - .1, .1, S.trim, { light: l }); T.box(len + .1, .08, .14, 0, h - .3, .05, S.gold, { light: l });
      for (const s of [-3.2, 0, 3.2]) if (glassy) { G.quad([s - 1.15, .8, .05], [s + 1.15, .8, .05], [s + 1.15, 4.0, .05], [s - 1.15, 4.0, .05], 0xffffff, 1, 1, [0, 0, 2, 2]); for (const k of [-1, 1]) T.box(.24, 3.4, .2, s + k * 1.25, .7, .08, S.trim, { light: l }); T.box(2.9, .2, .24, s, 4.0, .08, S.trim, { light: l }); T.ball(.2, s, 4.2, .2, S.gold, 7, 5, 1, 1, .5); }
        else if (s || turn) window(s, 1.7, 1.05, 1.9, 0, false); });
    side(cx + e * w / 2, oz + 9, e * P / 2, () => { W.quad([-6, 0, 0], [6, 0, 0], [6, h, 0], [-6, h, 0], S.stone, 2.6, 1); T.box(12.2, .7, .24, 0, 0, .05, S.shade); T.box(12.5, .3, .5, 0, h - .1, .1, S.trim); T.box(12.1, .08, .14, 0, h - .3, .05, S.gold); for (const s of glassy ? [-4, 0, 4] : [-4, 4]) window(s, 1.4, glassy ? 1.9 : 1.05, 2.3, glassy ? 2 : 0, glassy); });
    R.quad([cx - w / 2, h, oz + 15], [cx + w / 2, h, oz + 15], [cx + w / 2, h + 1.5, oz + 9], [cx - w / 2, h + 1.5, oz + 9], glassy ? 0x9fc6c8 : S.slate, 2); R.quad([cx + w / 2, h, oz + 3], [cx - w / 2, h, oz + 3], [cx - w / 2, h + 1.5, oz + 9], [cx + w / 2, h + 1.5, oz + 9], glassy ? 0x9fc6c8 : S.slate, 2); T.quad([cx + e * w / 2, h, oz + (e > 0 ? 15 : 3)], [cx + e * w / 2, h, oz + (e > 0 ? 3 : 15)], [cx + e * w / 2, h + 1.5, oz + 9], [cx + e * w / 2, h + 1.5, oz + 9], S.stone); T.box(w, .14, .2, cx, h + 1.45, oz + 9, S.gold);
    for (const z of [3, 15]) for (const s of [-4.6, 0, 4.6]) urn(N, cx + s, h + .2, oz + z, S.trim, null, .8);
    blocks.push({ x0: cx - w / 2 - .1, x1: cx + w / 2 + .1, z0: oz + 3, z1: oz + 15, h: h + 1 });
  }
  { side(ox - 27.25, oz + 3, P, () => { }); side(ox - 27.25, oz + 15, 0, () => { T.box(1.4, 2.4, .05, 0, .02, .03, 0x6a4a2e); T.box(1.2, 2.2, .06, 0, .02, .035, 0x7d5834); for (const y of [.5, 1.7]) T.box(1.1, .1, .07, 0, y, .04, 0x3a3634); T.box(.1, .1, .08, .45, 1.1, .05, S.gold); T.box(1.5, .5, .08, 0, 2.62, .05, 0xf0e4c4); }); W.box(1.7, 4, 1.7, ox - 29.5, 5, oz + 9, S.stone, { scale: 1.6 }); T.box(2, .2, 2, ox - 29.5, 9, oz + 9, S.trim); GC.outside.pots.push(V(ox - 29.5, 9.3, oz + 9)); }
  for (const [u0, u1, v0, v1] of GC_SHELL) blocks.push({ x0: ox + u0, x1: ox + u1, z0: oz + v0, z1: oz + v1, h: top });

  // ----- The drive, the round before the house, the fountains -----
  const gr = on('drive', 'gravel'), D = on('drive', 'plain'), DL = on('drive', 'leaf'), GR2 = on('garden', 'gravel'), E = on('garden', 'plain'), EL = on('garden', 'leaf');
  const strip = (p, pts, w, y = .035) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], l = Math.hypot(c - a, d - b), nx = -(d - b) / l * w, nz = (c - a) / l * w, m = [a + nx, y, b + nz], q = [c + nx, y, d + nz], r = [c - nx, y, d - nz], s = [a - nx, y, b - nz]; for (const t of [m, q, r, m, r, s]) p.v(t[0], y, t[2], 0, 1, 0, t[0] / 3, t[2] / 3, gcTint.set(S.gravel)); if (i > 1) disc(p, a, b, w, y); } };
  const disc = (p, x, z, r, y = .04, rz = r, c = S.gravel) => { const n = 30; for (let i = 0; i < n; i++) for (const [q, k] of [[0, 0], [(i + 1) / n * 2 * P, 1], [i / n * 2 * P, 1]]) { const X = x + Math.cos(q) * r * k, Z = z + Math.sin(q) * rz * k; p.v(X, y, Z, 0, 1, 0, X / 3, Z / 3, gcTint.set(c)); } };
  strip(gr, [[778, -46], [778, -14]], 2.7); disc(gr, 778, -4, 11.5); strip(gr, [[770, 6.6], [786, 6.6]], 3.4, .038); strip(gr, [[711, 16], [722, 14], [738, 9], [754, 2], [768, -3]], 1.8, .032);
  const FOUNT = [778, -4], FOUNT2 = [778, 48], basin = (p, x, z, r, tall) => {
    p.turned([[r + .3, 0], [r + .3, .14], [r + .12, .2], [r + .12, .5], [r + .3, .58], [r + .3, .68], [r - .12, .68], [r - .12, .1]], x, 0, z, S.trim, 24); p.turned([[.7, 0], [.7, .3], [.34, .5], [.3, tall * .45], [r * .5, tall * .56], [r * .54, tall * .62], [r * .48, tall * .62], [.2, tall * .56], [.17, tall * .82], [r * .26, tall * .88], [r * .28, tall * .93], [0, tall * .9]], x, .1, z, S.trim, 18);
    stand(x, z, r + .2);
  };
  basin(D, ...FOUNT, 3.1, 2.7); D.turned([[.1, 0], [.12, .1], [.05, .2], [.16, .34], [.13, .5], [.05, .62], [.07, .72], [0, .82]], FOUNT[0], 2.6, FOUNT[1], S.gold, 9); for (let i = 0; i < 4; i++) { const q = i * P / 2 + .78; plinth(D, FOUNT[0] + Math.cos(q) * 6.4, FOUNT[1] + Math.sin(q) * 6.4, .7, .8); poms(DL, FOUNT[0] + Math.cos(q) * 6.4, FOUNT[1] + Math.sin(q) * 6.4, .75); stand(FOUNT[0] + Math.cos(q) * 6.4, FOUNT[1] + Math.sin(q) * 6.4, .5); }
  basin(E, ...FOUNT2, 2.5, 2.2); E.turned([[.1, 0], [.05, .2], [.14, .34], [.04, .6], [0, .7]], FOUNT2[0], 2.15, FOUNT2[1], S.gold, 9); GC.fountains = [[...FOUNT, 3.1, 2.7], [...FOUNT2, 2.5, 2.2]];
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) {   // clipped trees down the drive: cones in tubs, and behind them limes cut square
    const z = -38.4 + i * 4.3, x = 778 + e * 4.5; D.box(.95, .7, .95, x, 0, z, S.trim); D.box(1.05, .1, 1.05, x, .66, z, S.gold); (i % 2 ? poms : (p, a, b, y) => cone(p, a, b, 2.4, .62, y))(DL, x, z, .7); stand(x, z, .6);
    if (i < 5) { const X = 778 + e * 8.6, Z = z + 2.15; D.geo(limb(V(X, 0, Z), V(X, 2.5, Z), .17, .13, 7), 0x6b5236); DL.box(3.1, 2.5, 3.1, X, 2.2, Z, vary(0x5f8f3a, .07), { scale: 1.6, low: .7 }); DL.quad([X - 1.55, 4.71, Z + 1.55], [X + 1.55, 4.71, Z + 1.55], [X + 1.55, 4.71, Z - 1.55], [X - 1.55, 4.71, Z - 1.55], 0x86b44c, 1.6); stand(X, Z, .3); }
  }
  for (const e of [-1, 1]) hedge(DL, 778 + e * 6.4 - .3, 778 + e * 6.4 + .3, -39.5, -16.5, .7);

  // ----- The park wall and its gates -----
  { const p = on('park', 'stone'), g = on('park', 'plain'), { x, z, r } = GC.ring, n = 96, near0 = (a, b) => GC.gates.find(([X, Z, w]) => Math.hypot(a - X, b - Z) < w + 1.4);
    for (let i = 0; i < n; i++) { const q = (i + .5) / n * 2 * P, a = x + Math.cos(q) * r, b = z + Math.sin(q) * r, len = 2 * P * r / n + .06; if (near0(a, b)) continue; p.box(.44, 1.9, len, a, 0, b, vary(S.stone, .03), { ry: -q, scale: 2.4, low: .8 }); g.box(.66, .16, len + .04, a, 1.9, b, S.trim, { ry: -q }); if (i % 4 === 0) { const e = i / n * 2 * P, c = x + Math.cos(e) * r, d = z + Math.sin(e) * r; if (near0(c, d)) continue; g.box(.72, 2.35, .72, c, 0, d, S.trim, { ry: -e }); g.box(.9, .14, .9, c, 2.35, d, S.trim, { ry: -e }); g.ball(.27, c, 2.74, d, S.trim, 7, 5); } }
    GC.gates.forEach(([X, Z, w], i) => {               // stone piers with golden peacocks, and iron leaves standing open
      const q = Math.atan2(X - x, Z - z), grand = i === 0, h = grand ? 4.1 : 3.3; p.at(X, Z, q); g.at(X, Z, q);
      for (const e of [-1, 1]) {
        p.box(1.2, h, 1.2, e * (w + .6), 0, 0, S.trim, { scale: 2.2 }); g.box(1.5, .3, 1.5, e * (w + .6), 0, 0, S.shade); g.box(1.6, .24, 1.6, e * (w + .6), h, 0, S.trim); g.box(1.3, .1, 1.3, e * (w + .6), h - .3, 0, S.gold); const s = Math.sin(q), k = Math.cos(q); stand(X + e * (w + .6) * k, Z - e * (w + .6) * s, .72);
        g.ball(.26, e * (w + .6), h + .58, 0, S.gold, 8, 6, .8, 1, 1.4); g.geo(limb(V(e * (w + .6), h + .7, .2), V(e * (w + .6), h + 1.15, .3), .1, .05, 6), S.gold); g.ball(.09, e * (w + .6), h + 1.2, .34, S.gold, 6, 5); g.geo(new THREE.CircleGeometry(.62, 12, .3, P - .6), S.gold, matrix(V(e * (w + .6), h + .45, -.3), 0, 1, -.5));
        const leaf = w - .15, turn = e * 1.25, at2 = (a, y) => [e * w - e * Math.cos(turn * e) * a, y, -Math.sin(turn * e) * a];      // the open leaf, swung in toward the house
        for (let b = 0; b <= 9; b++) { const [a, , c] = at2(b / 9 * leaf, 0), H = h - 1.1 + .75 * Math.sin(b / 9 * P / 2); g.box(.05, H, .05, a, .1, c, S.iron); g.geo(new THREE.ConeGeometry(.06, .22, 4), S.gold, matrix(V(a, .2 + H, c))); } for (const y of [.35, 1.3, h - 1.15]) g.geo(limb(V(...at2(0, y)), V(...at2(leaf, y)), .035, .035, 4), S.iron); { const [a, , c] = at2(leaf / 2, 0); g.ball(.22, a, 1.85, c, S.gold, 8, 5, 1, 1, .3); }
      }
      if (grand) { for (let k = 0; k <= 14; k++) { const t = k / 14 * P, a = -Math.cos(t) * (w + .1), y = h - .2 + Math.sin(t) * 1.3; if (k) { const t0 = (k - 1) / 14 * P; g.geo(limb(V(-Math.cos(t0) * (w + .1), h - .2 + Math.sin(t0) * 1.3, 0), V(a, y, 0), .05, .05, 5), S.iron); } if (k % 2 === 0) g.ball(.08, a, y + .1, 0, S.gold, 6, 4); } g.geo(new THREE.CylinderGeometry(.5, .5, .1, 14).rotateX(P / 2), S.gold, matrix(V(0, h + 1.15, 0))); g.geo(new THREE.CylinderGeometry(.4, .4, .14, 14).rotateX(P / 2), 0x7a1f2c, matrix(V(0, h + 1.15, 0))); g.ball(.16, 0, h + 1.15, .06, S.gold, 7, 5, .8, 1.2, .5); g.ball(.16, 0, h + 1.15, -.06, S.gold, 7, 5, .8, 1.2, .5); }
      p.at(0, 0, 0); g.at(0, 0, 0);
    }); }
  for (const e of [-1, 1]) { const x = 778 + e * 6, z = -38.6; D.box(1.5, .14, 1.5, x, 0, z, S.trim); for (const a of [-1, 1]) for (const b of [-1, 1]) D.box(.12, 2.3, .12, x + a * .62, .14, z + b * .62, a * b > 0 ? 0x7a1f2c : S.trim); D.box(1.3, 1, .08, x, .14, z - .62, 0x7a1f2c); D.box(.08, 2.3, 1.3, x + e * .64, .14, z, 0x7a1f2c); D.geo(new THREE.ConeGeometry(1.25, .9, 4).rotateY(P / 4), 0x2b3f6a, matrix(V(x, 2.85, z))); D.ball(.12, x, 3.38, z, S.gold); stand(x + e * .3, z, .5); }      // sentry boxes

  // ----- The gardens behind the house -----
  strip(GR2, [[778, 33.4], [778, 66], [774, 74], [770, 86]], 1.7); strip(GR2, [[763, 36], [793, 36]], 1.3, .032); strip(GR2, [[763, 48], [793.4, 48], [793.6, 50]], 1.2, .032); strip(GR2, [[763, 60], [791, 60]], 1.2, .032); strip(GR2, [[763.8, 36], [763.8, 60]], 1.2, .031); strip(GR2, [[791.6, 36], [791.6, 42]], 1.2, .031); disc(GR2, ...FOUNT2, 5.2);
  const ROSES = [0xd23a4a, 0xf0a0b4, 0xf6efe2, 0xe9b43c];
  [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([e, s], n) => {      // four square beds, each with its own colour of rose
    const x0 = e < 0 ? 765.4 : 780.2, x1 = x0 + 10.4, z0 = s ? 49.8 : 37.7, z1 = z0 + 8.6, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = .5, t = .42; GR2.quad([x0, .028, z1], [x1, .028, z1], [x1, .028, z0], [x0, .028, z0], 0x8a6a48, 3);
    const fx = e < 0 ? x1 - 1.7 : x0 + 1.7, fz = s ? z0 + 1.7 : z1 - 1.7;      // the corner toward the fountain is cut back
    hedge(EL, x0, x1, s ? z1 - t : z0, s ? z1 : z0 + t, h); hedge(EL, e < 0 ? x0 : x1 - t, e < 0 ? x0 + t : x1, z0, z1, h); hedge(EL, e < 0 ? x0 : fx + 1, e < 0 ? fx - 1 : x1, s ? z0 : z1 - t, s ? z0 + t : z1, h); hedge(EL, e < 0 ? x1 - t : x0, e < 0 ? x1 : x0 + t, s ? fz + 1 : z0, s ? z1 : fz - 1, h);
    for (let i = 0; i < 18; i++) { const q = i / 18 * 2 * P, a = cx + Math.cos(q) * 2.5, b = cz + Math.sin(q) * 2.5; EL.box(.92, h, .36, a, 0, b, tint(S.box, i % 2 ? 1 : 1.07), { ry: -q - P / 2, scale: 1.1, low: .62 }); } for (const a of [-1, 1]) for (const b of [-1, 1]) { EL.box(2.6, h * .9, .34, cx + a * 3.05, 0, cz + b * 2.65, S.box, { ry: a * b * -.72, scale: 1.1, low: .62 }); }
    poms(EL, cx, cz); for (let i = 0; i < 46; i++) { const q = rand() * 6.28, r = i < 24 ? between(.8, 2.1) : 0, a = r ? cx + Math.cos(q) * r : cx + between(-4.4, 4.4), b = r ? cz + Math.sin(q) * r : cz + between(-3.4, 3.4); if (!r && Math.hypot(a - cx, b - cz) < 2.9) continue; const H = between(.28, .5); EL.ball(.22, a, H * .7, b, S.yew, 5, 4); for (let k = 0; k < 4; k++) E.ball(.075, a + between(-.18, .18), H + between(0, .14), b + between(-.18, .18), tint(ROSES[(n + (k === 3 ? 1 : 0)) % 4], between(.85, 1.1)), 5, 3); }
    solids.push([cx - 2.6, cz, 3.1], [cx + 2.6, cz, 3.1], [cx - 3, cz - 2, 2.1], [cx + 3, cz - 2, 2.1], [cx - 3, cz + 2, 2.1], [cx + 3, cz + 2, 2.1]);
    cone(EL, e < 0 ? x0 + .3 : x1 - .3, s ? z1 - .3 : z0 + .3, 1.9, .5);
  });
  [[774.8, 38.4, 0], [781.2, 38.4, 1], [774.8, 57.6, 2], [781.2, 57.6, 0]].forEach(([x, z, k], i) => { plinth(E, x, z, .7, 1.1); figure(E, x, 1.1, z, x < 778 ? P / 2 : -P / 2, i === 2 ? 0 : k); stand(x, z, .55); });
  plinth(E, 778, 63.5, 1.2, 1.6); { const p = new GcPile(); figure(E, 778, 1.6, 63.5, P, 0, S.gold); } stand(778, 63.5, .9); GC.plaque = [778, 62.2];      // himself, in gold, twice a day dusted
  strip(GR2, [[778, 62], [775.6, 63.5], [776.4, 66]], .9, .03); strip(GR2, [[778, 62], [780.4, 63.5], [779, 66]], .9, .03);
  for (let i = 0; i < 8; i++) { const x = 762 - i * 1.6; for (const e of [-1, 1]) E.geo(limb(V(x, 0, 48 + e * 1.35), V(x, 2.1, 48 + e * 1.3), .05, .05, 5), S.trim); E.geo(new THREE.TorusGeometry(1.32, .05, 5, 10, P).rotateY(P / 2).translate(x, 2.05, 48), S.trim); for (let k = 0; k < 9; k++) { const q = k / 8 * P; EL.ball(.3, x + between(-.4, .4), 2.0 + Math.sin(q) * 1.38, 48 - Math.cos(q) * 1.38, tint(S.yew, between(.85, 1.3)), 5, 4); if (k % 2) for (let m = 0; m < 3; m++) E.ball(.085, x + between(-.5, .5), 1.95 + Math.sin(q) * 1.5, 48 - Math.cos(q) * 1.5, ROSES[(i + m) % 3], 5, 3); } for (const e of [-1, 1]) { EL.ball(.36, x, .5, 48 + e * 1.35, S.yew, 6, 4, 1.2, 1.5, .8); EL.ball(.3, x + .5, 1.3, 48 + e * 1.35, S.box, 6, 4, 1.2, 1.5, .8); stand(x, 48 + e * 1.45, .35); } }      // a walk under rose arches
  strip(GR2, [[764, 48], [748, 48], [741, 42]], 1.0, .03);
  for (const [x, z, turn] of [[771, 34.8, 0], [785, 34.8, 0], [793.2, 45.5, -P / 2 + .3], [749.6, 45.4, 0]]) { E.at(x, z, turn); E.box(1.9, .12, .55, 0, .44, 0, S.trim); for (const e of [-.7, .7]) E.box(.22, .44, .5, e, 0, 0, S.shade); E.box(1.9, .5, .1, 0, .56, -.24, S.trim); E.at(0, 0, 0); stand(x, z, .6); }

  // ----- The hedge maze -----
  { const p = on('maze', 'leaf'), g = on('maze', 'plain'), gr1 = on('maze', 'gravel'), M = GC.maze, w = M.n * M.step; gr1.quad([M.x, .03, M.z + w], [M.x + w, .03, M.z + w], [M.x + w, .03, M.z], [M.x, .03, M.z], S.gravel, 3); strip(gr1, [[789, -8], [796.4, -12]], 1.2, .033);
    for (const [x0, x1, z0, z1] of gcMaze) hedge(p, x0, x1, z0, z1, 1.95 + between(-.02, .02), S.yew); const [cx, cz] = gcMaze.spot(4, 4), ez = M.z + 4.5 * M.step; GC.heart = [cx, cz];
    for (const e of [-1, 1]) { p.box(.9, 2.5, .9, M.x, 0, ez + e * 1.35, S.yew, { scale: 1.1, low: .62 }); p.ball(.52, M.x, 2.9, ez + e * 1.35, S.box, 9, 7); } g.box(.1, 1.5, .1, M.x - 1.3, 0, ez + 2, 0x6a4a2e); g.box(.08, .5, 1.1, M.x - 1.36, 1.1, ez + 2, 0xf0e4c4);
    // In the middle: an apple tree with golden apples, a bench all round it.
    g.geo(limb(V(cx, 0, cz), V(cx + .1, 1.9, cz), .17, .1, 8), 0x7a5a3a); for (const [a, y, b, r] of [[0, 2.7, 0, 1.0], [.7, 2.3, .3, .7], [-.65, 2.35, -.2, .72], [.1, 2.3, -.7, .65], [-.1, 2.3, .7, .66], [.1, 3.3, 0, .6]]) p.ball(r, cx + a, y, cz + b, (x, q) => tint(0x6a9a3e, .7 + .5 * smooth(q, y - r, y + r)), 8, 6); for (let i = 0; i < 22; i++) { const q = i * 2.4, y = 1.85 + (i % 7) * .22, r = 1.12 - Math.abs(y - 2.4) * .35; g.ball(.095, cx + Math.cos(q) * r, y, cz + Math.sin(q) * r, 0xffc93c, 7, 5); }
    g.turned([[1.05, 0], [1.05, .1], [1, .42], [1.12, .42], [1.12, .5], [.55, .5], [.55, 0]], cx, 0, cz, S.trim, 16); stand(cx, cz, 1.05); for (const [a, b] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) { urn(g, cx + a, 0, cz + b, S.trim, 0xd23a4a, 1.2); stand(cx + a, cz + b, .4); } }

  // ----- The lake with its temple -----
  { const p = on('lake', 'plain'), q = on('lake', 'stone'), { x, z, a, b, isle } = GC.lake, n = 44, ring = (k, y, i) => [x + Math.cos(i / n * 2 * P) * (a + k), y, z + Math.sin(i / n * 2 * P) * (b + k)];
    for (let i = 0; i < n; i++) { const j = i + 1; p.quad(ring(.35, 0, j), ring(.35, 0, i), ring(.35, .3, i), ring(.35, .3, j), S.shade); p.quad(ring(.45, .3, j), ring(.45, .3, i), ring(-.1, .3, i), ring(-.1, .3, j), S.trim); p.quad(ring(-.1, .02, i), ring(-.1, .02, j), ring(-.1, .3, j), ring(-.1, .3, i), 0x7c7a66); p.quad([x, .05, z], [x, .05, z], ring(-.05, .05, i), ring(-.05, .05, j), 0x18302a); }
    p.turned([[isle + .1, 0], [isle + .1, .3], [isle, .42], [0, .42]], x, 0, z, S.trim, 24); for (let i = 0; i < 6; i++) { const e = i / 6 * 2 * P + .52, X = x + Math.cos(e) * 3, Z = z + Math.sin(e) * 3; p.turned([[.3, 0], [.3, .12], [.21, .2], [.17, 2.6], [.28, 2.86], [.28, 2.96]], X, .42, Z, (c, y) => y > 3.05 ? S.gold : S.trim, 9); }
    p.turned([[3.4, 0], [3.5, .3], [3.7, .4], [3.5, .5]], x, 3.36, z, S.trim, 24); p.turned([[3.4, 0], [3.1, .9], [2.3, 1.7], [1.2, 2.2], [.3, 2.4], [.12, 2.8], [0, 3.3]], x, 3.8, z, (c, y) => y > 5.95 ? S.gold : 0x5f9a8a, 20); p.turned([[3.38, 0], [3, .8], [2, 1.6], [0, 2]].reverse(), x, 3.72, z, 0x2b3f6a, 16); plinth(p, x, z, .8, .8, S.trim, .42); figure(p, x, 1.22, z, -P / 2, 2);
    const from = x - a - .5, to = x - isle + .1, m = 14; for (let i = 0; i < m; i++) { const t0 = i / m, t1 = (i + 1) / m, x0 = from + (to - from) * t0, x1 = from + (to - from) * t1, y0 = gcArch(t0), y1 = gcArch(t1); q.quad([x0, y0, z + 1.2], [x1, y1, z + 1.2], [x1, y1, z - 1.2], [x0, y0, z - 1.2], S.trim, 2); for (const e of [-1, 1]) { p.quad(...(e > 0 ? [[x0, y0 - .3, z + 1.2], [x1, y1 - .3, z + 1.2], [x1, y1 + .06, z + 1.2], [x0, y0 + .06, z + 1.2]] : [[x1, y1 - .3, z - 1.2], [x0, y0 - .3, z - 1.2], [x0, y0 + .06, z - 1.2], [x1, y1 + .06, z - 1.2]]), S.stone); p.box(.1, .72, .1, x0 + .1, y0, z + e * 1.12, S.trim); p.geo(limb(V(x0, y0 + .75, z + e * 1.12), V(x1, y1 + .75, z + e * 1.12), .07, .07, 5), S.trim); } }
    const rim0 = [], pos = [], edge = []; for (let i = 0; i < n; i++) for (const [r, k] of [[1, 0], [1, 1], [.55, 1], [1, 0], [.55, 1], [.55, 0]]) { const e = (i + k) / n * 2 * P; pos.push(x + Math.cos(e) * a * r, .2, z + Math.sin(e) * b * r); edge.push(r === 1 ? .9 : .5); } for (let i = 0; i < n; i++) for (const [r, k] of [[.55, 0], [.55, 1], [0, 0]]) { const e = (i + k) / n * 2 * P; pos.push(x + Math.cos(e) * a * r, .2, z + Math.sin(e) * b * r); edge.push(r * .9); }
    for (const [fx, fz, r] of GC.fountains) for (let i = 0; i < 20; i++) for (const [k, j] of [[0, 0], [1, 1], [1, 0]]) { const e = (i + j) / 20 * 2 * P; pos.push(fx + Math.cos(e) * (r - .1) * k, .52, fz + Math.sin(e) * (r - .1) * k); edge.push(k * .75); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.computeBoundingSphere(); GC.waters = g;
    for (let i = 0; i < 9; i++) { const e = i * .7 + .2; cone(on('lake', 'leaf'), x + Math.cos(e) * (a + 2.2), z + Math.sin(e) * (b + 2.2), 2.1, .55); if (!(x + Math.cos(e) * (a + 2.2) < 795 && Math.abs(Math.sin(e)) < .3)) stand(x + Math.cos(e) * (a + 2.2), z + Math.sin(e) * (b + 2.2), .5); } }

  // ----- The stables court -----
  { const p = on('court', 'stone'), t = on('court', 'plain'), g = on('court', 'gravel'), r = on('court', 'slate'); g.quad([721, .034, 45], [744, .034, 45], [744, .034, 20], [721, .034, 20], 0xcdbf9f, 3); strip(g, [[733, 21], [733, 11]], 2, .036); strip(g, [[741, 43], [746, 47]], 1, .033);
    const hall = (x, z, turn, w, d, arches) => {       // a long low house with carriage arches
      for (const q of [p, t, r]) q.at(x, z, turn); const h = 3.7; p.box(w, h, d, 0, 0, 0, S.stone, { scale: 2.6, open: true }); t.box(w + .2, .5, d + .2, 0, 0, 0, S.shade); t.box(w + .4, .22, d + .4, 0, h - .1, 0, S.trim); r.quad([-w / 2 - .4, h, d / 2 + .5], [w / 2 + .4, h, d / 2 + .5], [w / 2 + .4, h + 2.4, 0], [-w / 2 - .4, h + 2.4, 0], S.slate, 2); r.quad([w / 2 + .4, h, -d / 2 - .5], [-w / 2 - .4, h, -d / 2 - .5], [-w / 2 - .4, h + 2.4, 0], [w / 2 + .4, h + 2.4, 0], S.slate, 2); for (const e of [-1, 1]) p.quad([e * w / 2, h, e * d / 2], [e * w / 2, h, -e * d / 2], [e * w / 2, h + 2.3, 0], [e * w / 2, h + 2.3, 0], S.stone); t.box(w + .8, .12, .2, 0, h + 2.36, 0, S.gold);
      for (let i = 0; i < arches; i++) { const s = -w / 2 + (i + .5) * w / arches, half = i % 2; t.box(1.9, 2.2, .06, s, .02, d / 2 + .02, 0x2a1d14); t.geo(new THREE.CircleGeometry(.95, 12, 0, P), 0x2a1d14, matrix(V(s, 2.2, d / 2 + .055))); if (half) t.box(1.86, 1.25, .1, s, .05, d / 2 + .06, 0x35506e); else for (const e of [-1, 1]) t.box(.92, 2.4, .08, s + e * 1.3, .05, d / 2 + .32, 0x35506e, { ry: -e * .9 }); for (let k = 0; k <= 8; k++) { const q = k / 8 * P; t.box(.26, .34, .16, s - Math.cos(q) * 1.08, 2.05 + Math.sin(q) * 1.05, d / 2 + .06, k === 4 ? S.gold : S.trim); } t.box(1.7, .2, .05, s, .05, d / 2 + .1, 0xd9b45a); }
      for (const q of [p, t, r]) q.at(0, 0, 0);
    };
    hall(723.4, 33, P / 2, 21, 5, 6); hall(735, 43.2, P, 15, 4.4, 4); blocks.push({ x0: 720.8, x1: 726, z0: 22.4, z1: 43.6, h: 6 }, { x0: 727.4, x1: 742.6, z0: 40.9, z1: 45.5, h: 6 });
    // A clock turret, a trough, hay, a dung heap with a flag in it.
    p.box(2, 2.4, 2, 723.4, 5.2, 33, S.trim); t.box(2.3, .18, 2.3, 723.4, 7.6, 33, S.trim); t.geo(new THREE.CylinderGeometry(.62, .62, .08, 16).rotateZ(P / 2), 0xf4ecd8, matrix(V(724.45, 6.7, 33))); t.box(.05, .5, .06, 724.52, 6.7, 33, S.iron); t.box(.05, .06, .36, 724.52, 6.68, 33.16, S.iron); r.geo(new THREE.ConeGeometry(1.6, 2.2, 4).rotateY(P / 4), S.slate, matrix(V(723.4, 8.8, 33))); t.ball(.18, 723.4, 9.95, 33, S.gold);
    t.box(2.8, .62, 1, 734, 0, 31, S.shade); t.box(2.5, .02, .7, 734, .6, 31, 0x4d7480); stand(733.3, 31, .7); stand(734.8, 31, .7); for (const [x, z] of [[728, 24.4], [729.2, 24.6], [728.6, 25.6], [740.6, 38.8]]) { t.geo(new THREE.CylinderGeometry(.58, .58, 1.1, 10).rotateZ(P / 2), 0xd9b45a, matrix(V(x, .58, z), rand() * 3)); stand(x, z, .6); } t.ball(1, 742, .1, 25, 0x5a4326, 8, 5, 1.2, .6, 1); t.box(.04, 1.3, .04, 742, .5, 25, 0x8a6238); t.box(.5, .3, .03, 742.26, 1.45, 25, S.gold); stand(742, 25, 1); }
  // Lawns are never quite empty: old round trees, and chairs for looking at them.
  { const p = on('park', 'leaf'), g = on('park', 'plain'); for (const [x, z, s] of [[748, -20, 1.15], [757, -31, 1], [741, -9, .9], [800, -33, .95], [826, 14, 1.05], [820, 24, .9], [752, 66, 1.05], [796, 72, 1.1], [742, 56, .9], [763, 73, .8], [822, 32, .85]]) { g.geo(limb(V(x, 0, z), V(x + .2 * s, 3.2 * s, z), .34 * s, .22 * s, 8), 0x6b5236); for (const [a, y, b, r] of [[0, 5.6, 0, 2.5], [1.6, 4.7, .6, 1.8], [-1.5, 4.8, -.5, 1.9], [.3, 4.6, -1.6, 1.7], [-.3, 4.7, 1.6, 1.75], [.2, 7.2, 0, 1.6]]) p.geo(new THREE.SphereGeometry(r * s, 11, 7), (X, Y, Z) => tint(0x5d8c39, .66 + .5 * smooth(Y, (y - r) * s, (y + r) * s) + .1 * Math.sin(X * 5 + Z * 4)), matrix(V(x + a * s, y * s, z + b * s))); stand(x, z, .5 * s); } }

  // ----- All of it into meshes -----
  const RANGE = { fine: 85, house: 1e9, trim: 420, drive: 150, garden: 110, maze: 120, lake: 120, court: 140, park: 230 }; GC.count = 0;
  for (const [id, p] of Object.entries(piles)) { if (!p.p.length) continue; const [name, mat] = id.split(' '), g = p.done(), m = new THREE.Mesh(g, GCM[mat]); m.name = 'gc ' + id; m.castShadow = mat !== 'glass' && mat !== 'gravel' && name !== 'trim'; m.receiveShadow = true; m.boundingSphere = g.boundingSphere; if (mat === 'gravel') m.renderOrder = 6; scene.add(m); GC.count += p.p.length / 9; if (name === 'house' || name === 'trim') { m.userData.range = 420; (GC.shell ||= []).push(m); } else { m.userData.range = RANGE[name]; m.userData.reach0 = RANGE[name]; far.push(m); } GC.outside.push(m); }
});

// No grass on the gravel, in the beds or through the floors.
{ const bare = (x0, x1, z0, z1, r) => { for (let x = x0; x <= x1 + .1; x += r) for (let z = z0; z <= z1 + .1; z += r) eastBare.push([x, z, r]); }, way = (r, ...p) => { for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.ceil(Math.hypot(c - a, d - b) / r); for (let k = 0; k <= n; k++) eastBare.push([a + (c - a) * k / n, b + (d - b) * k / n, r]); } };
  bare(748, 808, 13, 29, 4); eastBare.push([778, -4, 12]); way(2.9, [778, -44], [778, -14]); way(2, [713, 16], [722, 14], [738, 9], [754, 2], [768, -3]); bare(767, 789, 37, 59, 3); way(1.9, [778, 33], [778, 66], [774, 74], [770, 82]); way(1.4, [763, 36], [763, 60], [791, 60]); way(1.4, [763, 36], [793, 36]); way(1.4, [748, 48], [793, 48]); bare(723, 742, 22, 43, 3); bare(798, 814, -20, -4, 3); way(1.4, [789, -8], [796, -12]); way(4, [800, 50], [816, 50]); eastBare.push([808, 50, 11.5]); }

// ----- The people. The folk part brings them to life; `gold` says who is who, for 22s-goldcrest.js. -----
{
  const at = (task, u, v, face, t, carry) => [task, GC.ox + u, GC.oz + v, face, t, carry], via = (...list) => list.map(([u, v]) => at('pass', u, v, 0, 0)), out = (task, x, z, face, t, carry) => [task, x, z, face, t, carry], pass = (...list) => list.map(([x, z]) => ['pass', x, z, 0, 0]);
  const P = Math.PI, S0 = 0, E0 = P / 2, W0 = -P / 2, rich = { build: 'usual', npc: true }, add = (gold, look, x, z, stops, role) => FOLK.push({ place: 'mansion', look: { ...rich, ...look, gold }, x, z, stops, role });
  const house = (u, v) => [GC.ox + u, GC.oz + v], livery = { style: 'guard', armed: true, build: undefined, accent: 0x7a1f2c, accent2: 0xe0ad3a, coat: 0xd8c8a0, trim: 0xe0ad3a };
  add('guard', { ...livery, skin: 0xd8a27e, hair: 0x5b3a22 }, 775.4, -37.6, [out('look', 775.4, -38, P, 40), out('look', 775.6, -35, P, 12)], 'guard');
  add('guard', { ...livery, skin: 0x8a5a3c, hair: 0x1d1512, beard: 1 }, 780.6, -37.6, [out('look', 780.6, -38, P, 40), out('look', 780.4, -35, P, 14)], 'guard');
  add('guard', { ...livery, skin: 0xc99070, hair: 0x8a8580, beard: 2, age: 1 }, ...house(1.6, 1.2), [at('look', 1.9, 1.3, W0, 26), ...via([1.6, 6], [1.6, 12]), at('look', 2.6, 16.6, W0, 16), ...via([1.6, 12], [1.6, 6])], 'guard');
  const NOBLE = 'noble';
  add('lord', { style: 'man', wear: 'noble', head: 'feather', cape: 'fur', build: 'stout', skin: 0xe6b392, hair: 0x8a5a2e, beard: 'handlebar', coat: 0x8a1f4a, accent: 0x4a1f6a, trim: 0xe0ad3a, hose: 0xe8e0cc, pattern: 'diamonds', brows: 'raised', nose: 1.25, belt: 'wide' }, ...house(0, 7), [at('look', -.6, 8, P, 22), ...via([-.6, 3], [-5.6, 2], [-8.2, 2], [-8.4, 6.6]), at('browse', -12, 6.3, P, 16), ...via([-8.4, 6.6], [-8.2, 2], [-5.6, 2], [-.6, 3], [-.6, 12], [0, 17], [0, 20]), out('look', 777.4, 36, S0, 20), ...via([0, 20], [0, 17], [-.6, 12])], NOBLE);
  add('lady', { style: 'woman', wear: 'gown', head: 'crown', cape: 'long', skin: 0xf0c8ac, hair: 0xd8b060, cut: 'waves', coat: 0x2a6ac0, accent: 0xf0ece0, trim: 0xe0ad3a, pattern: 'border', brows: 'raised' }, ...house(9, 8), [at('chat', 12.6, 9.4, E0, 24), at('look', 10, 5, S0, 14), ...via([8.4, 14], [5.4, 14], [.8, 14], [.6, 17], [.6, 20], [.4, 31]), out('chat', 781.2, 46.6, E0, 24), ...via([.4, 31], [.6, 20], [.6, 17], [.8, 14], [5.4, 14], [8.4, 14])], NOBLE);
  add('dowager', { style: 'woman', wear: 'gown', head: 'pointed', cape: 'fur', skin: 0xecc4a4, hair: 0xe4e0d6, age: 2, cut: 'bun', coat: 0x4a2a5a, accent: 0x9a8aa8, trim: 0xe8e0cc, brows: 'fierce', nose: 1.4, scale: .95 }, ...house(-11.2, 12.3), [at('sit', -11.2, 11.55, S0, 600)], NOBLE);
  add('miss', { style: 'woman', wear: 'gown', head: 'circlet', cape: 'none', skin: 0xdcab86, hair: 0xa8502a, cut: 'braids', coat: 0xd8609a, accent: 0xf0ece0, trim: 0xe0ad3a, pattern: 'stripes' }, 782, 44.4, [out('chat', 782.3, 46.2, S0, 40), out('browse', 786.4, 48.2, P, 12), out('look', 792.6, 48.4, E0, 14), out('browse', 786.4, 48.2, S0, 10)], NOBLE);
  add('dandy', { style: 'man', wear: 'waistcoat', head: 'feather', cape: 'half', skin: 0xf6dcc8, hair: 0xf0dca8, cut: 'shoulder', beard: 'moustache', coat: 0x2f9a8a, accent: 0xf0c040, trim: 0xf6efe2, hose: 0xf0ece0, pattern: 'checks', brows: 'raised', build: 'slim' }, 783.4, 46, [out('chat', 783.4, 47.4, W0, 38), ...pass([786, 43.2]), out('look', 786, 36.2, W0, 16), ...pass([782, 43])], NOBLE);
  { const [x, z] = gcMaze.spot(6, 3); add('lost', { style: 'man', wear: 'scholar', head: 'pilgrim', cape: 'short', skin: 0xe0b48a, hair: 0x9a9690, beard: 'long', coat: 0xc8602a, accent: 0x8a6a24, trim: 0xe0ad3a, age: 1, brows: 'raised' }, ...(p => p)([x, z]), [out('look', x, z, S0, 14), out('look', x, z + .3, P, 12)], NOBLE); GC.lostAt = [x, z]; }
  add('butler', { style: 'man', wear: 'waistcoat', head: 'bare', cape: 'none', skin: 0xecc4a4, hair: 0x9a9690, cut: 'tonsure', coat: 0x1c1c22, accent: 0xf0ece0, trim: 0xe0ad3a, hose: 0x26262c, brows: 'raised', hands: 'gloves', nose: 1.5, age: 1, build: 'slim' }, ...house(-2.2, 2.4), [at('look', -2.2, 2.2, E0, 500)], null);
  add('maid', { style: 'woman', build: undefined, skin: 0xd9a07c, hair: 0x6b3f22, bun: true, coat: 0x26262c, accent: 0xf0ece0, apron: 0xf6f2e6 }, ...house(-3, 10), [at('sweep', -3.2, 8.4, N0(), 16), at('sweep', 3, 9.6, E0, 14), ...via([2, 12.4]), at('sweep', 3.4, 14.4, S0, 14), at('sweep', -3.4, 13.6, W0, 14)], null);
  add('footman', { style: 'man', wear: 'waistcoat', head: 'cap', cape: 'none', skin: 0xb0754e, hair: 0x33211a, coat: 0x7a1f2c, accent: 0xe0ad3a, trim: 0xe0ad3a, hose: 0xf0ece0, hands: 'gloves' }, ...house(-12, 2.6), [at('browse', -11.4, 3.1, S0, 14), at('browse', -14.6, 3.1, S0, 14), at('browse', -17.6, 3.1, S0, 14), at('look', -20.4, 1.8, E0, 9)], null);
  add('gardener', { style: 'man', build: undefined, skin: 0xb97f58, hair: 0x3a261a, beard: 1, coat: 0x6a7a4a, accent: 0x7a2f2a, hose: 0x5a4a34, hat: 'straw', rolled: true }, 764, 42, [out('hoe', 764.6, 41.6, E0, 18), out('hoe', 764.6, 45, E0, 16), out('hoe', 764.6, 53, E0, 18), out('look', 763.6, 48, W0, 8)], null);
  add('stablehand', { style: 'man', build: undefined, skin: 0xd6a283, hair: 0xa86a32, coat: 0x8a6a4a, accent: 0x3d5c3a, hose: 0x4c4238, hat: 'cap', rolled: true, scale: .95 }, 731, 29, [out('sweep', 731, 28, W0, 16), out('look', 731.6, 33.4, E0, 22), out('sweep', 736, 36.6, S0, 14)], null);
  function N0() { return P; }
}
GC.ms = performance.now() - GC.ms;                    // how long all this took to build
