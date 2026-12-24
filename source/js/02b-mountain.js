// ---------- The mountain in the north-west ----------
// A path winds one and a half times round it to a flat top. Everything (the shape you see, where feet land,
// where trees stand) comes from the same few sums, so nothing floats or sinks.
const PEAK = { x: -180, z: -170, H: 36, R0: 50, R1: 17, U: 1.5, w: 2.1, from: Math.PI / 4, reach: 53 };
const PEAK_GAP = (PEAK.R0 - PEAK.R1) / PEAK.U, PEAK_RISE = PEAK.H / PEAK.U, PEAK_CLIFF = PEAK_GAP - PEAK.w * 2, TURN = Math.PI * 2;
const ledge = u => ({ u, r: PEAK.R0 - PEAK_GAP * u, h: PEAK_RISE * u });
// What lies along one direction, from the outside in: the foot, each ledge, and the edge of the top.
function slice(f) {
  const ledges = []; for (let u = f; u <= PEAK.U + 1e-6; u++) ledges.push(ledge(u));
  const first = ledges[0], last = ledges[ledges.length - 1];
  return { ledges, foot: first.r + PEAK.w + first.h / PEAK_RISE * PEAK_CLIFF, edge: last.r - PEAK.w - (PEAK.H - last.h) / PEAK_RISE * PEAK_CLIFF };
}
const cliffy = t => t < 0 ? 0 : t > 1 ? 1 : t + .055 * Math.sin(t * Math.PI * 4) * (1 - t);   // steps and overhanging shoulders
const peakTurn = (dx, dz) => (((Math.atan2(dz, dx) - PEAK.from) / TURN) % 1 + 1) % 1;
function peakHeight(r, f) {
  const s = slice(f); if (r >= s.foot) return 0; if (r <= s.edge) return PEAK.H;
  let out = s.foot, low = 0;
  for (const l of s.ledges) {
    if (r > l.r + PEAK.w) return low + (l.h - low) * cliffy((out - r) / (out - l.r - PEAK.w || 1));
    if (r >= l.r - PEAK.w) return l.h;
    out = l.r - PEAK.w; low = l.h;
  }
  return low + (PEAK.H - low) * cliffy((out - r) / (out - s.edge || 1));
}
const groundAt = (x, z) => { if (x < VALE.edge) return Math.max(0, valeFloor(x, z)); const dx = x - PEAK.x, dz = z - PEAK.z, r = Math.hypot(dx, dz); return r > PEAK.reach ? 0 : peakHeight(r, peakTurn(dx, dz)); };
const nearPeak = (x, z, m = 0) => Math.hypot(x - PEAK.x, z - PEAK.z) < PEAK.reach + m;
// Keep someone on a ledge, on the top or on the plain: whichever they already stand on.
function walkPeak(a) {
  const dx = a.x - PEAK.x, dz = a.z - PEAK.z, r = Math.hypot(dx, dz) || .01; if (r > PEAK.reach + 1) return false;
  const f = peakTurn(dx, dz), s = slice(f), base = a.base || 0, zones = [[s.foot, 1e3, 0], ...s.ledges.map(l => [l.r - PEAK.w, l.r + PEAK.w, l.h]), [0, s.edge, PEAK.H]];
  for (let i = 0; i < zones.length - 1; i++) {         // neighbours at nearly the same height join up; the others get a safe margin
    const a = zones[i], b = zones[i + 1]; if (b[2] - a[2] < .9) { a[0] = Math.min(a[0], b[1]); } else { a[0] += .35; b[1] -= .3; }
  }
  let best = null, gap = Infinity;
  for (const z of zones) { const off = Math.max(z[0] - r, r - z[1], 0) + Math.abs(z[2] - base) * 6; if (off < gap) { gap = off; best = z; } }
  const to = clamp(r, best[0], best[1]); a.x = PEAK.x + dx / r * to; a.z = PEAK.z + dz / r * to; a.base = peakHeight(to, f);
  return true;
}
// The dark wood is everything in the new corner of the map, round the mountain's foot.
const inDarkwood = (x, z, m = 0) => x > NOOK.x0 - m && x < NOOK.x1 + m && z > NOOK.z0 - m && z < NOOK.z1 + m;
const gloom = (x, z) => { const e = Math.min(x - NOOK.x0 + 40, NOOK.x1 - x, z - NOOK.z0 + 40, NOOK.z1 - z); return smooth(e, 2, 22) * smooth(Math.hypot(x - PEAK.x, z - PEAK.z), 30, 50); };   // 0 outside, 1 under the thick of the trees
// ----- The wizard's tower: sizes shared by its walls, its lamps and the way people walk in it -----
// One stair winds up the inside of the wall, a full turn for each storey; round floors fill the middle.
const TOWER = { in: 4.62, wall: 6.2, out: 7.9, F0: PEAK.H + .15, FH: 5.5, n: 5, door: PEAK.from + Math.PI, from: PEAK.from + Math.PI - .8 * TURN, things: [[], [], [], [], [], []] };
TOWER.deck = TOWER.F0 + TOWER.FH * TOWER.n;
const towerSpot = (r, f, y = 0) => V(PEAK.x + Math.cos(TOWER.from + f * TURN) * r, TOWER.F0 + y, PEAK.z + Math.sin(TOWER.from + f * TURN) * r);
const TOWER_LAMPS = [0, 1, 2, 3, 4].flatMap(k => [[0, 0, k * TOWER.FH + 3.35, k], [5.95, .33, (k + .33) * TOWER.FH + 2, k], [5.95, .72, (k + .72) * TOWER.FH + 2, k]]).concat([[7.45, .28, 27.5 + 1.75, 5], [7.45, .78, 27.5 + 1.75, 5]]);
function walkTower(a) {
  const T = TOWER, t = a.tower, high = (a.base || 0) > PEAK.H - 2;
  let dx = a.x - PEAK.x, dz = a.z - PEAK.z, r = Math.hypot(dx, dz) || .01;
  if (!high || r > T.out + 2) { a.tower = null; return false; }
  if (doomsday.ruined) { a.tower = null; const k = Math.max(1, (T.out + .4) / r); a.x = PEAK.x + dx * k; a.z = PEAK.z + dz * k; a.base = PEAK.H; return true; }      // hook: nuke (the door is buried)
  const q = Math.atan2(dz, dx), off = q - T.door, along = r * Math.cos(off), across = r * Math.sin(off), put = (r, q) => { a.x = PEAK.x + Math.cos(q) * r; a.z = PEAK.z + Math.sin(q) * r; };
  const passage = to => { const c = clamp(across, -.5, .5), l = to; a.x = PEAK.x + Math.cos(T.door) * l - Math.sin(T.door) * c; a.z = PEAK.z + Math.sin(T.door) * l + Math.cos(T.door) * c; };
  if (!t) {
    if (r >= T.out + .4) return false;
    if (a.fiend || along < 0 || Math.abs(across) > .95) { put(T.out + .4, q); a.base = PEAK.H; return true; }
    passage(along); a.base = PEAK.H + (along < T.out ? .15 : .07); if (along < T.wall - .3) a.tower = { zone: 'ring', u: -.2, k: 0 };
    return true;
  }
  const f = (((q - T.from) / TURN) % 1 + 1) % 1, on = (r, list) => { for (const [x, z, s] of T.things[list]) { const d = Math.hypot(a.x - x, a.z - z), m = s + .24; if (d < m && d > .001) { a.x = x + (a.x - x) / d * m; a.z = z + (a.z - z) / d * m; } } };
  const deck = t.zone !== 'ring' ? t.k === T.n : t.u >= T.n;
  if (t.zone === 'ring') {
    let u = f + Math.round(t.u - f); const lowest = -.45, highest = T.n + .52;
    if (u < lowest || u > highest) { u = clamp(u, lowest, highest); put(r, T.from + u * TURN); }
    t.u = u; const h = clamp(u, 0, T.n), k = Math.round(h), level = Math.abs(h - k) < .085; t.k = Math.floor(h + .01);
    if (u < 0 && r > T.wall - .35 && along > 0 && Math.abs(across) < .85) { passage(along); if (along > T.out) a.tower = null; a.base = PEAK.H + .15; return true; }
    if (r < T.in && level) { t.zone = 'disc'; t.k = k; }
    else if (r > T.wall && u >= T.n) { t.zone = 'rim'; t.k = T.n; }
    else { r = clamp(r, level ? 0 : T.in + .3, u >= T.n ? 9 : T.wall - .32); put(r, Math.atan2(a.z - PEAK.z, a.x - PEAK.x)); }
    a.base = T.F0 + h * T.FH; return true;
  }
  if (t.zone === 'disc') {
    const k = t.k, open = k === T.n ? f < .53 || f > .93 : f < .085 && k < T.n || f > .915 && k > 0 || k === 0 && f > .55;
    if (r > T.in - (open ? 0 : .3)) { if (open) { t.zone = 'ring'; t.u = k === T.n ? (f > .9 ? f + T.n - 1 : f + T.n) : f > .5 ? k - 1 + f : k + f; } else put(T.in - .3, q); }
    else on(r, k);
  } else {                                             // the outer walk of the lookout
    const open = f < .53 || f > .985; put(clamp(r, open ? 0 : T.wall + .3, 7.25), q); if (r < T.wall && open) { t.zone = 'ring'; t.u = T.n + (f > .9 ? 0 : f); }
  }
  a.base += clamp(T.F0 + t.k * T.FH - a.base, -.09, .09); return true;
}
// Would the camera be inside stone here?
function towerSolid(q) {
  const T = TOWER, dx = q.x - PEAK.x, dz = q.z - PEAK.z, r = Math.hypot(dx, dz), f = (((Math.atan2(dz, dx) - T.from) / TURN) % 1 + 1) % 1, y = q.y - T.F0;
  if (q.y > T.deck - .35) return q.y > T.deck + 3.7 ? r < 9.6 : q.y < T.deck + .25 && r < 8.4 && !(r > T.in && r < T.wall && f > .55);
  if (r > T.wall - .16 || y < .2) return true;
  if (r < T.in + .15) { const k = Math.round(y / T.FH); return Math.abs(y - k * T.FH) < .32; }
  const s = y / T.FH - f, k = Math.round(s); return k >= 0 && k < T.n && Math.abs(s - k) * T.FH < .36;
}
const darkTrees = [];                                 // trunks something could hide behind: [x, z, radius]
