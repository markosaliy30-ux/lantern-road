// ---------- The tunnel you wake in, its torches, and the rock of the antechamber ----------
const tunnelWorld = new THREE.Group(), anteWorld = new THREE.Group(); scene.add(tunnelWorld, anteWorld);
const torches = [];                                    // { x, y, z, nx, nz (into the tunnel), tx, tz (the way you walk), fire, lit, flare }
const ROCK_LINE = [[.02, -.2], [.24, .5], [.3, 1.2], [.27, 2], [.16, 2.8], [-.06, 3.7], [-.42, 4.6], [-.95, 5.4], [-1.45, 6], [-1.95, 6.45]].map(p => ({ p, d: 0 }));
for (let i = 1; i < ROCK_LINE.length; i++) ROCK_LINE[i].d = ROCK_LINE[i - 1].d + Math.hypot(ROCK_LINE[i].p[0] - ROCK_LINE[i - 1].p[0], ROCK_LINE[i].p[1] - ROCK_LINE[i - 1].p[1]);
const wayAt = z => { const s = tunnelSlope(z), l = Math.hypot(1, s), open = smooth(-z, -15.5, -12), half = THREE.MathUtils.lerp(tunnelHalf(z), 5.45, open), x = z < 15.5 ? tunnelX(z) * smooth(z, 12, 15.5) : tunnelX(z), o = 1 - open; return { x, z, half, nx: 1 / l * (z < 12 ? l : 1), nz: -s / l * o, open }; };
// A place on the rock: f = 0 left foot, 1 right foot. Gives the point and which way is inward.
function rockAt(w, f) {
  const left = f < .5, L = ROCK_LINE, D = L[L.length - 1].d, d = (left ? f : 1 - f) * 2 * D; let i = 1; while (i < L.length - 1 && L[i].d < d) i++;
  const a = L[i - 1], b = L[i], t = (d - a.d) / (b.d - a.d), kx = w.half / 1.95, ky = 1 + w.open * 1.0, o = a.p[0] + (b.p[0] - a.p[0]) * t, side = w.half + (o < 0 ? o * kx : o), y = (a.p[1] + (b.p[1] - a.p[1]) * t) * (d < .7 ? 1 : ky);
  let ux = (b.p[1] - a.p[1]), uy = (b.p[0] - a.p[0]); const l = Math.hypot(ux, uy), s = left ? -1 : 1; ux /= l; uy /= l;      // inward: towards the middle and down from the roof
  return [w.x + w.nx * side * s, y, w.z + w.nz * side * s, -s * w.nx * ux, uy, -s * w.nz * ux];
}
function buildTunnel() {
  const kit = newKit(), ante = newKit(), wall = new Bag(3.2), wall2 = new Bag(3.2), floor = new Bag(2.4), floor2 = new Bag(2.4);
  // Torches first: the rock makes room for them. Left and right take turns, a step and a half apart.
  const spots = []; for (let i = 0; i < 11; i++) { const z = 95 - i * 7.55; spots.push([z, -1], [z - 1.9, 1]); } spots.push([8.8, -1], [7.4, 1]);
  for (const [z, s] of spots) { const w = wayAt(z), o = w.half + .17; torches.push({ x: w.x + w.nx * o * s, y: 2.35, z: w.z + w.nz * o * s, nx: -s * w.nx, nz: -s * w.nz, side: s, at: z, lit: false, flare: 0 }); }
  const NU = 172, NV = 30, dz = .62, zAt = i => 104.6 - i * dz;
  const depth = (i, j) => {
    const z = zAt(i + .5), f = (j + .5) / NV, up = 1 - Math.abs(f - .5) * 2, big = speck(i * .23 + 3, j * .27, 32), small = speck(i * .71, j * .77 + 7, 32), q = Math.floor((big * .72 + small * .4) * 5) / 5;
    let d = .06 - q * (.55 + up * .7) - (up > .75 ? (big - .4) * .9 : 0); if (up < .1) d = Math.max(d, -.12);
    if (z < .5) d = 0; for (const t of torches) { const s = t.side < 0 ? f : 1 - f; if (Math.abs(z - t.z) < .75 && s > .15 && s < .36 && s < .5) d = { d: -.02, still: true, valueOf() { return -.02; } }; }
    return typeof d === 'number' ? { d, valueOf() { return d; } } : d;
  };
  const colour = (i, j, d) => {
    const f = (j + .5) / NV, up = 1 - Math.abs(f - .5) * 2, w = wayAt(zAt(i + .5)), c = mix3(0x857f78, 0x5d6069, speck(i * .4, j * .5 + 3, 64)); c.multiplyScalar((.72 + rand() * .3 + d * .35) * (1 - .88 * smooth(up, .42 + w.open * .16, .9)));
    if (up < .22) c.lerp(new THREE.Color(speck(i * .3, j + 4, 64) > .55 ? 0x3d4527 : 0x4a3a28), .5 * (1 - up / .22)); return c;
  };
  const split = Math.round((104.6 - 15.3) / dz);
  const at = (i, j) => { const e = smooth(Math.min(j, NV - j), 0, 3), z0 = zAt(i), k = smooth(z0, .4, 2.5), z = Math.max(-.05, z0 + ((speck(i * .37 + 5, j * .9, 64) - .5) * .8 + (Math.floor(j / 2) % 2 - .5) * .3) * k), f = j + (speck(i * .55, j * .6 + 5, 64) - .5) * 1.15 * e; return rockAt(wayAt(z), clamp(f / NV, 0, 1)); };      // no straight rows
  for (let k = 0; k < 4; k++) { const n = Math.ceil(split / 4), from = k * n, count = Math.min(n, split - from) + (k < 3 ? 1 : 0), bag = new Bag(3.2); rockSheet(bag, count, NV, (i, j) => at(i + from, j), (i, j) => depth(i + from, j), (i, j, d) => colour(i + from, j, d)); bag.mesh(MAT.rock, tunnelWorld); }
  rockSheet(wall2, NU - split + 1, NV, (i, j) => at(i + split - 1, j), (i, j) => depth(i + split - 1, j), (i, j, d) => colour(i + split - 1, j, d));
  // The floor: trodden flat stones in damp earth, higher and rougher at the foot of the walls.
  const FN = 12, fat = (i, j) => { const e = smooth(Math.min(j, FN - j), 0, 2), w = wayAt(Math.max(-.2, 104.6 - (i + (speck(i * .6 + 1, j * .8, 64) - .5) * 1.5) * .55)), o = ((j + (speck(i * .5, j * .7 + 8, 64) - .5) * 1.4 * e) / FN * 2 - 1) * (w.half + .42); return [w.x + w.nx * o, -.03 + .16 * smooth(Math.abs(j / FN * 2 - 1), .84, 1.04), w.z + w.nz * o, 0, 1, 0]; }, fd = (i, j) => { const d = -Math.floor(speck(i * .8, j * .9, 64) * 4) / 4 * .055, e = Math.abs((j + .5) / FN * 2 - 1); return { d: e > .85 ? d * 3 + rand() * .12 : d, valueOf() { return this.d; } }; };
  const fc = (i, j, d) => mix3(0x6b645a, 0x3a322a, clamp(speck(i * .33, j * .4 + 9, 64) * 1.1 - d * 3, 0, 1)).multiplyScalar(.8 + rand() * .25), FS = Math.round(89.3 / .55);
  rockSheet(floor, FS + 1, FN, fat, fd, fc, { edge: .1, wild: .03 }); rockSheet(floor2, 191 - FS, FN, (i, j) => fat(i + FS, j), (i, j) => fd(i + FS, j), (i, j, d) => fc(i + FS, j, d), { edge: .1, wild: .03 });
  floor.mesh(MAT.wet, tunnelWorld); floor2.mesh(MAT.wet, anteWorld); wall2.mesh(MAT.rock, anteWorld); void wall;
  // Behind you: the way out has come down.
  for (let i = 0; i < 46; i++) { const h = rand(), s = .5 + rand() * .75; kit.rock.block(M4((rand() - .5) * 4.6, h * h * 5.6 - .1, 103.4 + h * 1.1 + rand() * .7, rand() * 6, rand() * .9, rand() * .9), s * 1.2, s, s, mix3(0x6d665e, 0x3f3a36, rand()), .09, .16); }
  for (let i = 0; i < 26; i++) { const s = .08 + rand() * .2; kit.rock.block(M4((rand() - .5) * 3.6, s * .3, 102.9 - rand() * rand() * 3, rand() * 6, rand(), rand()), s * 1.3, s, s, 0x5d564e, .03, .05); }
  // Torch irons: a plate, a bent arm, a cage and the wrapped head.
  feltRock = [...tunnelWorld.children, ...anteWorld.children].filter(m => m.material === MAT.rock);
  for (const t of torches) {
    const hits = [-.33, -.12, .1].map(o => rockHit(t.at, t.side, t.y + o)).filter(Boolean), w = wayAt(t.at), deep = Math.max(...hits.map(h => (h.p.x - w.x) * w.nx * t.side + (h.p.z - w.z) * w.nz * t.side)), near = Math.min(...hits.map(h => (h.p.x - w.x) * w.nx * t.side + (h.p.z - w.z) * w.nz * t.side)); t.x = w.x + w.nx * near * t.side; t.z = w.z + w.nz * near * t.side; t.sunk = deep - near;
    const K = t.z < 15 ? ante : kit, m = M4(t.x, t.y, t.z, Math.atan2(t.nx, t.nz)), c = 0x2f2c2c; t.fx = t.x + t.nx * .3; t.fz = t.z + t.nz * .3; t.fy = t.y + .36;
    K.iron.block(under(m, 0, -.12, .02 - t.sunk / 2 - .1), .14, .44, .24 + t.sunk, 0x201b19, .012); for (const y of [-.27, .03]) K.iron.add(new THREE.SphereGeometry(.018, 5, 4), under(m, 0, y, .045), 0x55504c);
    for (const [a, b] of [[V(0, -.2, .03), V(0, -.12, .27)], [V(0, .02, .03), V(0, .05, .25)]]) K.iron.add(turned([[.013, 0], [.013, a.distanceTo(b)]], 5), m.clone().multiply(toward(a, b)), c);
    const haft = m.clone().multiply(toward(V(0, -.42, .235), V(0, .3, .3))); K.wood.add(turned([[0, 0], [.022, .01], [.031, .3], [.034, .55]], 7), haft, 0x8a6644); K.cloth.add(turned([[.036, .5], [.058, .55], [.066, .64], [.058, .74], [.03, .78], [0, .78]], 8), haft, (x, y) => mix3(0x3d2c1d, 0x0c0908, smooth(y, .52, .7)), { flat: true });
    for (const y of [.22, .3]) K.iron.add(new THREE.TorusGeometry(.043, .008, 4, 9), under(haft, 0, y, 0, 0, R), c); for (let k = 0; k < 4; k++) K.iron.add(turned([[.006, 0], [.004, .27]], 4), haft.clone().multiply(toward(V(Math.cos(k * R) * .043, .3, Math.sin(k * R) * .043), V(Math.cos(k * R) * .082, .72, Math.sin(k * R) * .082))), c);
    t.fire = addFire(t.fx, t.fy, t.fz, .46, { halo: 1 });
    // soot above it, licked up the rock
  }
  for (let i = 0; i < 22; i += 2) { const a = torches[i], b = torches[i + 1]; lightSpot((a.fx + b.fx) / 2, 3, (a.fz + b.fz) / 2, [a.fire, b.fire], 38, 16); }
  lightSpot(0, 6.6, 5.2, [], 26, 17); lightSpots[lightSpots.length - 1].pale = true;      // a little grey light falls from above on the gate, before anything burns
  for (const t of torches.slice(22)) lightSpot(t.fx + t.nx * 1.2, 2.7, t.fz - .4, [t.fire], 80, 23);
  tunnelThings(kit, ante); finishKit(kit, tunnelWorld); finishKit(ante, anteWorld);
}
const wallSpot = (z, side, y, off = 0) => { const w = wayAt(z), o = w.half + off; return { x: w.x + w.nx * o * side, y, z: w.z + w.nz * o * side, ry: Math.atan2(-side * w.nx, -side * w.nz) }; };
// A place on the real rock: looks from the middle of the tunnel to the wall. ry: which way the stone faces there.
let feltRock = [], rockShelves = null;
function rockHit(z, side, y) {
  if (!rockShelves) { rockShelves = new Map(); for (const m of feltRock) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 9) { const lo = Math.floor(Math.min(a[i + 2], a[i + 5], a[i + 8])), hi = Math.floor(Math.max(a[i + 2], a[i + 5], a[i + 8])); for (let k = lo; k <= hi; k++) { let l = rockShelves.get(k); if (!l) rockShelves.set(k, l = []); l.push(a, i); } } } }      // the rock sorted by metre
  const w = wayAt(z), dx = w.nx * side, dz = w.nz * side, seen = Math.abs(dz) * 5 + .01, from = Math.floor(Math.min(w.z, w.z + Math.sign(dz) * seen)), to = Math.floor(Math.max(w.z, w.z + Math.sign(dz) * seen)); let best = 1e9, N = null;
  for (let k = from; k <= to; k++) { const l = rockShelves.get(k); if (l) for (let q = 0; q < l.length; q += 2) {
    const a = l[q], i = l[q + 1], ax = a[i], ay = a[i + 1], az = a[i + 2]; if (Math.min(ay, a[i + 4], a[i + 7]) > y || Math.max(ay, a[i + 4], a[i + 7]) < y) continue; const ex = a[i + 3] - ax, ey = a[i + 4] - ay, ez = a[i + 5] - az, fx = a[i + 6] - ax, fy = a[i + 7] - ay, fz = a[i + 8] - az, nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, det = -(dx * nx + dz * nz); if (det < 1e-9) continue;
    const ox = w.x - ax, oy = y - ay, oz = w.z - az, t = (ox * nx + oy * ny + oz * nz) / det, cx = oy * dz, cy = oz * dx - ox * dz, cz = -oy * dx, u = (fx * cx + fy * cy + fz * cz) / det, v = -(ex * cx + ey * cy + ez * cz) / det; if (t < 0 || t > best || u < 0 || v < 0 || u + v > 1) continue; best = t; N = V(nx, ny, nz); } }
  return N && { p: V(w.x + dx * best, y, w.z + dz * best), n: N.normalize(), ry: Math.atan2(N.x, N.z) };
}
// Everything somebody left here, placed by hand from the waking place to the gate.
function tunnelThings(kit, ante) {
  const on = (z, side, off = -.25, y = .04) => { const s = wallSpot(z, side, y, off); return s; };
  // Old bones beside the place you wake: one who never woke
  { const s = on(98.2, -1, -.95), v = (a, h, b) => V(s.x + a, h, s.z + b); skull(kit, M4(s.x + .05, .11, s.z, 1.1, .1, .5)); bone(kit, v(.1, .05, .35), v(.42, .05, .62), .021); bone(kit, v(-.1, .05, .5), v(.3, .06, .8), .022); bone(kit, v(.02, .04, .9), v(.1, .04, 1.25), .016); for (let i = 0; i < 6; i++) ribs(kit, M4(s.x - .12 + i * .012, .05, s.z + .3 + i * .055, .15, 0, 1.2 + rand() * .2), .13 - i * .006, i % 3 ? 1 : -1); }
  // Broken arrows, more of them the nearer you come
  for (const [z, s, y, len, tip, turn] of [[88.5, 1, 1.35, .3, .5, .3], [87.9, 1, 1.72, .74, .4, -.2], [69, -1, 1.5, .22, .7, .2], [55.6, 1, 1.9, .74, .5, .1], [55.1, 1, 1.2, .35, .3, .5], [54.4, 1, 1.55, .74, .45, -.3], [33, -1, 1.7, .74, .6, .2], [32.6, -1, 1.2, .25, .2, 0], [21, 1, 1.45, .74, .5, .4], [20.4, 1, 1.8, .3, .4, -.4], [20.1, 1, .9, .74, .3, .1]]) { const h = rockHit(z, s, y); if (h) arrow(kit, under(M4(h.p.x - h.n.x * .03, y, h.p.z - h.n.z * .03, h.ry + turn), 0, 0, 0, 0, R - tip * .5), len); }
  for (const [z, o, a] of [[84, .3, .4], [71.2, -.6, 2], [56.4, -.9, 1.1], [44, .5, 2.6], [31.5, .7, .2], [22, -.4, 1.7]]) { const w = wayAt(z); arrow(kit, M4(w.x + o, .035, z, a, R), rand() < .5 ? .74 : .34); }
  // A crusader's shield, dropped against the wall, and further on the hand that dropped it
  { const s = on(76.6, 1, -.2); shield(kit, M4(s.x, .37, s.z, s.ry, -.32, .5), 1); const b = on(75.2, 1, -.5); bone(kit, V(b.x, .05, b.z), V(b.x + .24, .05, b.z + .2), .015); bone(kit, V(b.x + .02, .05, b.z + .04), V(b.x + .22, .06, b.z + .28), .013); hand(kit, V(b.x + .26, .035, b.z + .28), V(.6, 0, .5)); }
  { const s = on(50.4, -1, -.5); helm(kit, M4(s.x, .14, s.z, .9, .1, 1.45)); plainSword(kit, M4(s.x + .6, .03, s.z - .5, .7, R, .1), .86, .45); }
  { const s = on(40.6, 1, -.4); skull(kit, M4(s.x, .11, s.z, s.ry + .4, .05, .25)); skull(kit, M4(s.x - .12, .12, s.z + .3, s.ry - .5, .1, -.3), false); skull(kit, M4(s.x + .02, .29, s.z + .13, s.ry, -.1, .1), false); for (let i = 0; i < 5; i++) bone(kit, V(s.x - .3 + rand() * .3, .05 + i * .012, s.z - .1 + rand() * .3), V(s.x - .1 + rand() * .3, .05 + i * .015, s.z + .5 + rand() * .3), .019); }
  // Scratches: someone dragged along the wall, five fingers wide; the marks count days further on
  for (const [z, s, y, n, len, tilt] of [[80.8, -1, 1.5, 4, 1, .16], [61, 1, 1.2, 4, 1.3, -.1], [27.8, 1, 1.35, 5, .9, .3]]) for (let i = 0; i < n; i++) { let was = null; for (let q = 0; q <= 14; q++) { const t = q / 14, h = rockHit(z - t * len * (1 - i * .06), s, y - i * .055 - t * tilt * len + Math.sin(q * .9 + i) * .005); if (!h || Math.abs(h.n.y) > .8) { was = null; continue; } const w = .009 * Math.sin((t * .86 + .1) * Math.PI) + .001, o = h.p.addScaledVector(h.n, .006), now = [[o.x, o.y + w, o.z], [o.x, o.y - w, o.z]]; if (was && Math.hypot(o.x - was[2].x, o.y - was[2].y, o.z - was[2].z) < .2) { const k = new THREE.Color(0x120e0b), Q = [was[0], was[1], now[1], now[0]]; kit.stone.quad(...Q, k); kit.stone.quad(...Q.reverse(), k); } was = [...now, o.clone()]; } }
  // Loose stones at the foot of the walls
  for (let i = 0; i < 230; i++) { const z = 101 - rand() * 84, s = rand() < .5 ? -1 : 1, w = on(z, s, -.02 - rand() * rand() * .75), k = .05 + rand() ** 3 * .34; kit.rock.block(M4(w.x, k * .28, w.z, rand() * 6, rand() * .5, rand() * .5), k * 1.4, k, k * 1.1, mix3(0x6f675d, 0x3b352e, rand()), k * .16, k * .2); }
  // Roots that found their way through the roof
  for (const z of [91, 90.2, 78.6, 64.5, 63.8, 63, 46, 45, 29.6, 28.8, 18.5]) for (let n = 0; n < 3; n++) { const w = wayAt(z - n * .22), side = (rand() * 2 - 1) * w.half * .75; let p = V(w.x + side, 6.6, w.z), d = V((rand() - .5) * .3, -1, (rand() - .5) * .3); const len = 5 + Math.floor(rand() * 5), pts = [p.clone()]; for (let i = 0; i < len; i++) { d.x += (rand() - .5) * .7; d.z += (rand() - .5) * .7; d.y = -1; p = p.clone().addScaledVector(d, .3 + rand() * .12); pts.push(p); } const fr = pts.map((q, i) => ({ p: q, side: V(1, 0, 0), up: V(0, 0, 1) })), rs = .035 + rand() * .02; for (let i = 0; i < pts.length - 1; i++) kit.wood.add(new THREE.CylinderGeometry(rs * (1 - i / len), rs * (1 - (i + 1) / len) + .002, pts[i].distanceTo(pts[i + 1]) * 1.06, 5, 1, true).translate(0, pts[i].distanceTo(pts[i + 1]) / 2, 0), toward(pts[i], pts[i + 1]).multiply(M4(0, 0, 0, 0, 0, 0, 1)), 0x6e543c); void fr; }
  // Timber props where the roof was once feared: old, one of them snapped
  for (const [z, snap] of [[66.6, 0], [34.6, 1], [17.4, 0]]) { const w = wayAt(z), m = M4(w.x, 0, w.z, Math.atan2(-w.nz, w.nx)), h = 4.15, o = w.half + .02; for (const s of [-1, 1]) if (!(snap && s > 0)) kit.wood.block(under(m, s * o, h / 2 - .1, 0, 0, 0, s * .03), .24, h + .2, .26, 0x857562, .025, .03); else { kit.wood.block(under(m, s * o, .75, 0, 0, 0, .04), .24, 1.7, .26, 0x857562, .03, .04); for (let k = 0; k < 5; k++) kit.wood.add(new THREE.ConeGeometry(.045, .3 + rand() * .25, 4), under(m, s * o + (rand() - .5) * .15, 1.68, (rand() - .5) * .16, 0, (rand() - .5) * .3, (rand() - .5) * .3), 0x8c6c48); }
    kit.wood.block(under(m, snap ? -.1 : 0, h - (snap ? .28 : 0) + .1, 0, 0, 0, R + (snap ? -.14 : .015)), .27, o * 2 + .7, .28, 0x7d6e5e, .03, .03); for (const s of [-1, 1]) if (!(snap && s > 0)) kit.wood.block(under(m, s * (o - .36), h - .4, 0, 0, 0, s * .8), .14, 1.05, .16, 0x756553, .02, .02); }
  // The antechamber: what the last siege left
  { const w = (x, y, z, ...r) => M4(x, y, z, ...r); shield(ante, w(-4.75, .38, 3.1, 1.2, -.3, .1), 1, { cloth: 0x9c9180 }); plainSword(ante, w(-4.95, 1.02, 4.1, 1.1, 0, Math.PI - .16), .86); arrow(ante, w(1.9, .02, 1.8, .4, .35), .74); arrow(ante, w(-1.7, .01, 2.7, 2.2, -.4), .74); arrow(ante, w(2.7, .035, 4.2, 1.2, R), .74); helm(ante, w(4.4, .15, 2.2, -.8, -.2, .5));
    for (let i = 0; i < 70; i++) { const s = rand() < .5 ? -1 : 1, z = 1 + rand() * 13, h = anteHalf(z), k = .06 + rand() ** 3 * .5; ante.rock.block(w(s * (h + .1 - rand() * rand() * 1.1), k * .28, z, rand() * 6, rand() * .5, rand() * .5), k * 1.4, k, k * 1.1, mix3(0x776f64, 0x45403a, rand()), k * .14, k * .18); } }
}
// A pair-half of ribs: one thin curved bone. m: at the spine, curve goes out along +x and round to +z
function ribs(kit, m, r = .13, s = 1) { const pts = []; for (let i = 0; i <= 7; i++) { const a = -.5 + i / 7 * 2.75; pts.push(V(Math.sin(a) * r * 1.05 * s, -i * i * .0016, (1 - Math.cos(a)) * r * .8 - .02)); } const sx = V(0, 1, 0).transformDirection(m), fr = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(7, i + 1)], t = b.clone().sub(a).normalize(); return { p: p.clone().applyMatrix4(m), side: sx, up: V(t.z, 0, -t.x).normalize().transformDirection(m) }; }); const shape = [[-.0085, -.004], [.0085, -.004], [.0085, .004], [-.0085, .004]]; sweep(kit.bone, fr, s > 0 ? shape : shape.reverse(), boneTone(0), true); }
function hand(kit, at, dir) { dir = dir.clone().normalize(); const side = V(-dir.z, 0, dir.x); for (let i = 0; i < 5; i++) { const s = (i - 2) * .02, a = at.clone().addScaledVector(side, s * .6), b = at.clone().addScaledVector(dir, .075 - Math.abs(i - 2) * .008).addScaledVector(side, s * 1.2), c = b.clone().addScaledVector(dir, .055 - Math.abs(i - 2) * .007).addScaledVector(side, s * .4); b.y += .022; c.y += .002; for (const [p, q, r] of [[a, b, .008], [b, c, .0065]]) kit.bone.add(turned([[r, 0], [r * .7, p.distanceTo(q) * .5], [r * 1.1, p.distanceTo(q)]], 4), toward(p, q), 0xb7a67f); } }
// ----- Lighting up: each torch as somebody comes level with it -----
function lightTorch(i, quiet) { const t = torches[i]; if (t.lit) return; t.lit = true; t.flare = quiet ? 0 : 1; if (quiet) t.fire.k = 1; else emit('torch', i, V(t.fx, t.fy, t.fz)); }
const douseTorches = () => { for (const t of torches) { t.lit = false; t.fire.k = 0; t.flare = 0; } };
everyFrame(40, dt => {
  if (game.stage !== 'title') for (const p of players) { if (p.z > 104 || p.z < -30) continue; for (let i = 0; i < torches.length; i++) { const t = torches[i]; if (t.lit) continue; const d = ((p.x - t.x) * t.nz - (p.z - t.z) * t.nx) * t.side; if (d <= 0 && p.z < t.z + 3) lightTorch(i, p.z < t.z - 4 || p.z < -1); } }
  for (const t of torches) if (t.lit) { t.flare = Math.max(0, t.flare - dt / 1.1); t.fire.k += ((t.flare > .75 ? 2.6 : 1 + t.flare * .9) - t.fire.k) * Math.min(1, dt * (t.flare > .75 ? 13 : 5)); }
});
// Drops that fall from the roof and ring in the wet
const drips = (() => {
  const at = [92.4, 82.5, 74.1, 65, 57.3, 49.2, 42, 37.5, 26.6, 19].map((z, i) => ({ x: tunnelX(z) + Math.sin(i * 4) * 1.1, z, t: i * .7, wait: 2.1 + (i * 1.37) % 2.3 })), g = new THREE.BufferGeometry(), p = new Float32Array(at.length * 6); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x50606e, transparent: true, opacity: .35 })); m.frustumCulled = false; tunnelWorld.add(m);
  return { at, tick(dt) { if (!tunnelWorld.visible) return; at.forEach((d, i) => { d.t += dt; if (d.t > d.wait) { d.t = 0; } const y = 6 - 4.9 * d.t * d.t; p.set([d.x, Math.max(-1, y), d.z, d.x, Math.max(-1, y + .16), d.z], i * 6); }); g.attributes.position.needsUpdate = true; } };
})();
everyFrame(40, dt => drips.tick(dt));
