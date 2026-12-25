// ---------- Long Meadow Stables, and the hitching posts of the east ----------
// The stable: a long thatched house of open stalls, a yard with a rail where the horses for hire wait, a paddock and a riding ring.
// Only wood and stone are here; the horses themselves are in 22s-horses.js, which reads HORSEPLACES. A fence whose solids are marked `low` can be jumped.
// [x, z, which way it looks, coat, name, where]
const HORSEPLACES = [];
const PADDOCK = { x: 225, z: 23.4, r: 5.6, fence: [[231.6, 13], [231.6, 31.4], [220, 32], [217.6, 25], [222, 15]] }, RIDINGRING = { x: 253, z: 21.5, r: 7.6 }, STALLS_AT = [];
aside(4711, () => {
  const { box, put, limb, M } = KIT, R = Math.PI / 2, wood = (a = .75, b = 1.1) => tint(0xffffff, between(a, b)), S = MARCH.sites.stable, plain = (geo, c) => put('plain', geo, c);
  const low = (x, z, r = .28) => { const s = [x, z, r]; s.low = true; solids.push(s); };
  // Post and rail along a line of corners. `open` leaves out the piece with that number.
  const railing = (points, open = -1, high = 1.12) => points.slice(1).forEach(([x1, z1], k) => {
    if (k === open) return; const [x0, z0] = points[k], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.9)), turn = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) if (i || !k || k === open + 1) put('wood', new THREE.BoxGeometry(.13, high + between(0, .1), .13).rotateY(between(-.2, .2)).rotateZ(between(-.04, .04)).translate(x0 + (x1 - x0) * i / n, high / 2, z0 + (z1 - z0) * i / n), wood());
    for (let i = 0; i < n; i++) for (const y of [.46, .95]) put('wood', new THREE.BoxGeometry(l / n + .18, .1, .06).rotateZ(between(-.02, .02)).rotateY(turn).translate(x0 + (x1 - x0) * (i + .5) / n, y * high / 1.12 + between(-.03, .03), z0 + (z1 - z0) * (i + .5) / n), wood());
    const m = Math.ceil(l / .7); for (let i = 0; i <= m; i++) low(x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m);
  });
  const trough = (x, z, turn) => {                     // hollowed out of one trunk, with water in it
    const at = g => g.rotateY(turn).translate(x, 0, z); for (const e of [-1, 1]) { put('wood', at(new THREE.BoxGeometry(2, .42, .1).rotateX(e * -.14).translate(0, .42, e * .3)), wood(.7, .9)); put('wood', at(new THREE.BoxGeometry(.1, .44, .6).translate(e * .97, .42, 0)), wood(.7, .9)); put('wood', at(new THREE.BoxGeometry(.16, .24, .7).translate(e * .7, .12, 0)), wood(.6, .8)); }
    plain(at(new THREE.BoxGeometry(1.86, .04, .5).translate(0, .53, 0)), 0x7fa9b2); put('wood', at(new THREE.BoxGeometry(1.9, .08, .56).translate(0, .25, 0)), wood(.5, .6));
    for (const e of [-.6, 0, .6]) solids.push([x + Math.cos(turn) * e, z - Math.sin(turn) * e, .42]);
  };
  const hay = (x, y, z, r) => { plain(new THREE.IcosahedronGeometry(r, 2).scale(1.15, .72, 1).rotateY(rand() * 6).translate(x, y, z), tint(0xd2ab52, between(.9, 1.05))); for (let i = 0; i < 16 * r; i++) { const a = rand() * 6.3, k = r * between(.75, 1.15); plain(new THREE.ConeGeometry(.035, between(.3, .55), 3, 1).rotateX(between(1.1, 2)).rotateY(a).translate(x + Math.sin(a) * k, y + between(-.1, .42) * r, z + Math.cos(a) * k), tint(0xe0bd68, between(.75, 1.1))); } };
  const horseShape = (s = 1) => new THREE.Shape([[-.5, -.02], [-.6, -.3], [-.52, -.31], [-.44, -.06], [-.4, -.16], [-.47, -.42], [-.36, -.42], [-.28, -.14], [.12, -.12], [.3, -.2], [.42, -.14], [.4, -.02], [.47, -.13], [.42, -.26], [.52, -.25], [.58, -.1], [.36, .06], [.44, .3], [.62, .22], [.66, .29], [.46, .44], [.42, .51], [.38, .45], [.22, .34], [.12, .14], [-.3, .15], [-.44, .1], [-.62, .16], [-.72, .02], [-.66, -.12], [-.6, .04]].map(([x, y]) => new THREE.Vector2(x * s, y * s)));
  const running = (s, thick = .05) => new THREE.ExtrudeGeometry(horseShape(s), { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
  const ground = (parts, y) => { const m = new THREE.Mesh(mergeGeometries(parts.map(([x, z, rx, rz, k]) => { const g = new THREE.CircleGeometry(1, 44).rotateX(-R), p = g.attributes.position, uv = g.attributes.uv; for (let i = 1; i < p.count; i++) { const f = 1 + .05 * Math.sin(i * 1.9 + k) + .04 * Math.sin(i * .9 + k); p.setXYZ(i, p.getX(i) * f, 0, p.getZ(i) * f); } for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * rx * .11, p.getZ(i) * rz * .11); return g.scale(rx, 1, rz).translate(x, y, z); })), M.dirt); m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere; m.userData.range = 200; m.renderOrder = 7; far.push(m); scene.add(m); };

  // ----- The long house: six stalls and a tack room, open to the yard in the north -----
  KIT.at(new THREE.Matrix4(), 'stables');
  const X0 = 228.4, STALL = 3.2, N6 = 6, X1 = X0 + STALL * N6 + 3.8, FRONT = 35.4, BACK = 41, EAVE = 33.5, H = 2.75, RIDGE = 5.3, mid = (X0 + X1) / 2, long = X1 - X0;
  box('stone', long + .5, .3, BACK - FRONT + .5, mid, .05, (FRONT + BACK) / 2); plain(new THREE.BoxGeometry(STALL * N6 - .1, .03, BACK - FRONT - .3).translate(X0 + STALL * N6 / 2, .215, (FRONT + BACK) / 2), 0x9a7636);
  for (let x = X0 + .15; x < X1; x += .3) box('wood', .285, H - .2 + between(-.03, .03), .07, x, .2 + H / 2 - .1, BACK, 0, 0, wood(.6, .95));                // the back wall, plank by plank
  for (let k = 0; k <= N6 + 1; k++) {                    // walls between the stalls: low toward the yard, so the horses see each other
    const x = k > N6 ? X1 : X0 + STALL * k, end = k === 0 || k >= N6; for (let i = 0; i < 9; i++) { const z = FRONT + .32 + i * .62, h = end ? H : i < 4 ? 1.5 : 2.1; box('wood', .08, h, .6, x, .2 + h / 2, z, 0, 0, wood(.6, .95)); }
    box('wood', .22, H, .22, x, H / 2 + .1, FRONT, between(-.01, .01), 0, wood(.8, 1.05)); box('wood', .24, H - .15, .24, x, H / 2, EAVE, 0, between(-.01, .01), wood(.8, 1.05)); box('stone', .4, .3, .4, x, .1, EAVE);
    box('wood', .16, .18, FRONT - EAVE, x, H - .05, (FRONT + EAVE) / 2, 0, 0, wood()); if (k <= N6) for (const e of [-1, 1]) if (x + e * .5 > X0 && x + e * .5 < X1) put('wood', limb(V(x, H - .85, EAVE), V(x + e * .62, H - .1, EAVE), .055, .055, 4), wood());
    solids.push([x, EAVE, .2]);
  }
  for (const [z, y, s] of [[EAVE, H, .22], [FRONT, H, .22], [BACK, H, .2]]) box('wood', long + .7, s, s, mid, y, z, 0, 0, wood());
  for (let k = 0; k < N6; k++) {                       // half doors: painted, braced, two of them standing open
    const x = X0 + STALL * (k + .5), w = STALL - .42, open = k === 4, hinge = x - w / 2, place = g => (open ? g.translate(w / 2, 0, 0).rotateY(1.9).translate(hinge, 0, FRONT - .02) : g.translate(x, 0, FRONT - .02)), paintIt = [0x4d6b52, 0x4d6b52, 0x7a3a2c, 0x4d6b52, 0x7a3a2c, 0x4d6b52][k];
    for (let i = 0; i < 8; i++) plain(place(new THREE.BoxGeometry(w / 8 - .02, 1.08, .06).translate(-w / 2 + (i + .5) * w / 8, .82, 0)), tint(paintIt, between(.85, 1.12))); for (const y of [.42, 1.22]) put('wood', place(new THREE.BoxGeometry(w, .11, .05).translate(0, y, -.05)), wood()); put('wood', place(new THREE.BoxGeometry(Math.hypot(w, .7), .1, .04).rotateZ((k % 2 ? 1 : -1) * Math.atan2(.7, w)).translate(0, .82, -.05)), wood()); put('wood', place(new THREE.BoxGeometry(w + .06, .07, .13).translate(0, 1.38, 0)), wood());
    hay(x + .8, .3, BACK - .8, .5); plain(new THREE.BoxGeometry(.6, .26, .03).translate(x, 2.42, FRONT - .13), 0xe2d3a8); STALLS_AT.push([x + (k % 2 ? .25 : -.2), FRONT + 1.15]);      // a board for the name
    if (k % 3 === 0) plain(new THREE.TorusGeometry(.13, .03, 5, 12, Math.PI * 1.4).rotateZ(-.65).translate(X0 + STALL * k + .0, 2.2, FRONT - .14), 0x8d9199);
  }
  { const x = X0 + STALL * N6 + 1.9;                   // the tack room: a window, a door, saddles on their pegs outside
    for (let i = 0; i < 12; i++) if (i < 2 || i > 5) box('wood', .3, H - .2, .07, X0 + STALL * N6 + .2 + i * .31, H / 2 + .1, FRONT, 0, 0, wood(.7, 1)); else box('wood', .3, .5, .07, X0 + STALL * N6 + .2 + i * .31, H - .2, FRONT, 0, 0, wood(.7, 1));
    plain(new THREE.BoxGeometry(1.2, 2.1, .06).translate(X0 + STALL * N6 + 1.27, 1.25, FRONT + .02), 0x5a3a26); for (const y of [.6, 1.9]) plain(new THREE.BoxGeometry(1, .07, .04).translate(X0 + STALL * N6 + 1.27, y, FRONT - .03), 0x2b2620);
    for (const [px, c] of [[2.25, 0x7d2a24], [3.15, 0x2f4a7a]]) { const X = X0 + STALL * N6 + px; box('wood', .09, .09, .75, X, 1.35, FRONT - .36); plain(new THREE.CylinderGeometry(.3, .34, .62, 10, 1, true, -R * 1.1, Math.PI * 1.1).rotateX(R).translate(X, 1.13, FRONT - .42), c); plain(new THREE.CylinderGeometry(.26, .3, .4, 10, 1, true, -R, Math.PI).rotateX(R).translate(X, 1.2, FRONT - .42), 0x7a4526); for (const e of [-.18, .2]) plain(new THREE.SphereGeometry(.13, 8, 5).scale(1.1, .9, .4).translate(X, 1.52, FRONT - .42 + e), 0x7a4526); }
    for (const e of [-.12, .06, .25]) plain(new THREE.TorusGeometry(.13, .014, 4, 12).scale(.8, 1.7, 1).translate(X1 - .55 + e, 2.05, FRONT - .08), 0x3d2416);
  }
  {                                                    // thatch, in ragged courses, with a turret and a running horse in the wind
    const zr = (EAVE + BACK) / 2, half = (BACK - EAVE) / 2 + .55, rise2 = RIDGE - H, slope = Math.hypot(half, rise2), tilt = Math.atan2(rise2, half);
    for (const e of [-1, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const t = (i + .5) / 8; plain(new THREE.BoxGeometry(long / 6 + .22, .2, slope / 8 * 1.45, 5, 1, 1).rotateY(between(-.012, .012)).rotateX(e * (tilt - .09)).translate(X0 - .4 + (j + .5) * (long + .8) / 6, RIDGE - rise2 * t + .12 + between(-.02, .02), zr + e * half * t), tint(0xb39350, between(.72, 1.04))); }
    for (let i = 0; i < 12; i++) plain(new THREE.CylinderGeometry(.2, .24, (long + .8) / 12 + .06, 7).rotateZ(R).translate(X0 - .4 + (i + .5) * (long + .8) / 12, RIDGE + .2, zr), tint(0x9c7c3e, between(.8, 1.05)));
    const g = new THREE.Shape([[-half + .4, 0], [half - .4, 0], [0, rise2 - .1]].map(p => new THREE.Vector2(...p))); for (const x of [X0, X1]) put('wood', new THREE.ExtrudeGeometry(g, { depth: .07, bevelEnabled: false }).rotateY(R).translate(x, H, zr), wood(.75, .85));
    for (const [y, s, c] of [[RIDGE + .55, 1.3, 0xffffff], [RIDGE + 1.15, 1.12, 0xe8e0d0]]) box('wood', s, .5, s, mid, y, zr, 0, 0, c); for (let k = 0; k < 4; k++) for (const y of [0, .16, .32]) put('wood', new THREE.BoxGeometry(.8, .05, .14).rotateX(.5).translate(0, RIDGE + 1.02 + y, .58).rotateY(k * R).translate(mid, 0, zr), wood(.5, .7));
    put('roof', new THREE.ConeGeometry(1.15, 1.1, 4).rotateY(R / 2).translate(mid, RIDGE + 1.98, zr)); plain(new THREE.CylinderGeometry(.025, .035, 1.1, 5).translate(mid, RIDGE + 2.9, zr), 0x2b2620); plain(running(.95, .05).rotateY(.5).translate(mid, RIDGE + 3.55, zr), 0xc99a3c);
  }
  blocks.push({ x0: X0 - .1, x1: X1 + .1, z0: FRONT - .1, z1: BACK + .1, h: 3.4 });

  // ----- The yard -----
  ground([[240, 22.5, 8.6, 12.6, 1], [mid, 33.4, 13.5, 3.2, 3], [RIDINGRING.x, RIDINGRING.z, 7.5, 7.5, 7]], .012);
  for (const e of [-1, 1]) { put('wood', limb(V(240 + e * 2.7, 0, 11.4), V(240 + e * 2.62, 3.9, 11.4), .15, .12, 7), wood()); box('stone', .55, .34, .55, 240 + e * 2.7, .15, 11.4); solids.push([240 + e * 2.7, 11.4, .28]); put('wood', limb(V(240 + e * 2.6, 2.9, 11.4), V(240 + e * 1.75, 3.6, 11.4), .07, .07, 5), wood()); }
  put('wood', limb(V(236.6, 3.72, 11.4), V(243.4, 3.8, 11.4), .14, .14, 7), wood()); plain(running(1.35, .07).translate(240, 4.4, 11.4), 0x3a2a1e);
  for (const e of [-1, 1]) plain(new THREE.CylinderGeometry(.014, .014, .36, 4).translate(240 + e * 1.1, 3.55, 11.4), 0x2b2620); box('wood', 3.1, .62, .07, 240, 3.1, 11.4, 0, 0, wood(.9, 1)); for (const y of [2.79, 3.41]) box('wood', 3.2, .07, .11, 240, y, 11.4, 0, 0, wood(.6, .7));
  { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(3, .56).rotateY(Math.PI).translate(240, 3.1, 11.355), new THREE.PlaneGeometry(3, .56).translate(240, 3.1, 11.445)]), new THREE.MeshLambertMaterial({ map: t, transparent: true }));
    const write = () => { const q = c.getContext('2d'); q.clearRect(0, 0, 512, 96); q.font = '50px "Fell", Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#efe0b8'; q.fillText(S.name, 256, 50); t.needsUpdate = true; }; write(); document.fonts?.load('50px "Fell"').then(write, () => {}); face.boundingSphere = new THREE.Sphere(V(240, 3.1, 11.4), 1.7); face.userData.range = 60; far.push(face); scene.add(face); }
  const RAIL = 233.5; for (const z of [16, 19.4, 22.8, 26.2]) { put('wood', limb(V(RAIL, 0, z), V(RAIL + between(-.03, .03), 1.22, z), .09, .08, 6), wood()); solids.push([RAIL, z, .2]); } put('wood', limb(V(RAIL, 1.14, 15.6), V(RAIL, 1.12, 26.6), .065, .065, 6), wood());
  for (let z = 16.6; z < 26.4; z += .8) low(RAIL, z, .16); trough(RAIL + .2, 28.8, R + .05); hay(RAIL - .9, .1, 21, .45); hay(RAIL - .8, .05, 17.6, .4);
  [['honey', 'Barley'], ['bay', 'Conker'], ['pied', 'Magpie'], ['black', 'Sable']].forEach(([coat, name], i) => HORSEPLACES.push([RAIL + 1.75, 17.2 + i * 2.75, -R, coat, name, 'stable']));
  // Odds and ends: a mounting block, a hay cart, buckets, a barrow of muck, cordwood under the eaves.
  box('stone', .9, .3, .6, 243.6, .15, 28); box('stone', .9, .62, .4, 243.6, .31, 28.45); solids.push([243.6, 28.25, .5]);
  { const at = g => g.rotateY(.5).translate(246.6, 0, 30.4), part = (w, h, d, x, y, z, rx = 0) => put('wood', at(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z)), wood()); part(1.5, .1, 2.6, 0, .82, 0); for (const e of [-1, 1]) { part(.07, .4, 2.6, e * .78, 1.06, 0); part(.07, .07, 2.1, e * .55, .72, 2.1, .12); put('wood', at(new THREE.TorusGeometry(.6, .06, 5, 18).rotateY(R).translate(e * .95, .64, -.1)), wood(.6, .8)); for (let k = 0; k < 4; k++) put('wood', at(new THREE.BoxGeometry(.05, 1.14, .06).rotateX(k * Math.PI / 4).translate(e * .95, .64, -.1)), wood(.7, .9)); } const c = V(0, 1.15, 0).applyAxisAngle(UP, .5); hay(246.6 + c.x, 1.2, 30.4 + c.z, .95); hay(246.1, 1.15, 29.7, .7); hay(247, 1.15, 31.1, .7); solids.push([246.6, 30.4, 1.25]); }
  hay(231, .5, 39.6 + 3.2, 1.2); hay(232.6, .4, 43, .9); solids.push([231, 42.8, 1.2], [232.6, 43, .9]); plain(new THREE.IcosahedronGeometry(1.1, 2).scale(1.3, .5, 1).translate(248, .1, 43), 0x4a3520); solids.push([248, 43, 1.2]); put('wood', limb(V(248.3, .4, 43), V(248.9, 1.75, 42.7), .02, .02, 5), wood());
  for (const [x, z] of [[236.1, 32.9], [242.7, 32.8], [234.3, 30.4]]) { plain(new THREE.CylinderGeometry(.2, .16, .34, 10, 1, true).translate(x, .17, z), 0x7a5532); plain(new THREE.CylinderGeometry(.18, .18, .02, 10).translate(x, .27, z), 0x7fa9b2); plain(new THREE.TorusGeometry(.2, .014, 4, 12, Math.PI).rotateX(-.9).translate(x, .33, z), 0x4a4d52); }
  for (const [x, z] of [[227.6, 34.2], [251.2, 34.3]]) { plain(new THREE.CylinderGeometry(.36, .32, .85, 11).translate(x, .42, z), 0x7a5532); for (const y of [.2, .65]) plain(new THREE.CylinderGeometry(.372, .372, .05, 11, 1, true).translate(x, y, z), 0x4a4d52); solids.push([x, z, .42]); }

  // ----- The paddock, and the riding ring with two small fences -----
  railing([...PADDOCK.fence, PADDOCK.fence[0]]); trough(229.7, 28.6, R); hay(222.4, .15, 28.4, .6); solids.push([222.4, 28.4, .5]);
  const ring = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 12 - R; return [RIDINGRING.x + Math.sin(a) * RIDINGRING.r, RIDINGRING.z + Math.cos(a) * RIDINGRING.r]; }); railing(ring, 0);      // open toward the yard
  for (const [x, z, turn] of [[253, 17.2, 0], [254.5, 25.6, .35]]) for (const e of [-1, 1]) { const c = Math.cos(turn), s = Math.sin(turn), a = [x + e * 1.5 * c, z - e * 1.5 * s]; put('wood', new THREE.BoxGeometry(.14, 1.1, .14).translate(a[0], .55, a[1]), wood()); solids.push([...a, .2]); if (e > 0) { for (const [y, col] of [[.38, 0xd9cfb6], [.72, 0xa83a2c]]) for (let k = 0; k < 5; k++) plain(new THREE.CylinderGeometry(.055, .055, .6, 7).rotateZ(R).translate(-1.2 + k * .6, 0, 0).rotateY(turn).translate(x, y, z), k % 2 ? 0xe6dcc6 : col); for (let k = -2; k <= 2; k++) low(x + k * .5 * c, z - k * .5 * s, .2); } }
  KIT.flush();

  // ----- Hitching posts by the roads: a rail, a trough, a little roof with a horse on a board -----
  const post = (x, z, turn, name, coats) => {          // the horses stand on the near side, looking along `turn`
    const s = Math.sin(turn), c = Math.cos(turn), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; KIT.at(matrix(V(x, 0, z), turn), name);
    for (const e of [-2.3, 0, 2.3]) { put('wood', limb(V(e, 0, 0), V(e + between(-.03, .03), e ? 1.24 : 1.2, 0), .09, .08, 6), wood()); solids.push([...at(e, 0), .2]); } put('wood', limb(V(-2.7, 1.13, 0), V(2.7, 1.1, 0), .065, .06, 6), wood()); for (let e = -2; e <= 2; e += .5) low(...at(e, 0), .16);
    const w = at(3.9, -.4); for (const e of [-1, 1]) { put('wood', new THREE.BoxGeometry(.1, .42, 1.5).rotateZ(e * .14).translate(3.9 + e * .3, .4, -.4), wood(.7, .9)); put('wood', new THREE.BoxGeometry(.6, .44, .1).translate(3.9, .4, -.4 + e * .72), wood(.7, .9)); } plain(new THREE.BoxGeometry(.5, .04, 1.38).translate(3.9, .5, -.4), 0x7fa9b2); solids.push([...at(3.9, -.9), .42], [...at(3.9, .1), .42]);
    put('wood', limb(V(-3.5, 0, .1), V(-3.5, 2.75, .1), .085, .07, 6), wood()); solids.push([...at(-3.5, .1), .2]); put('wood', limb(V(-3.5, 2.55, .1), V(-2.35, 2.55, .1), .05, .045, 5), wood()); put('wood', limb(V(-3.5, 2.1, .1), V(-3.05, 2.55, .1), .035, .035, 4), wood());
    for (const e of [-1, 1]) plain(new THREE.CylinderGeometry(.01, .01, .2, 4).translate(-2.95 + e * .3, 2.45, .1), 0x2b2620); put('wood', new THREE.BoxGeometry(1, .72, .06).translate(-2.95, 2.02, .1), wood(.95, 1.1)); plain(running(.62, .1).translate(-2.95, 2.02, .1), 0x3a2417);
    plain(new THREE.IcosahedronGeometry(.42, 1).scale(1.3, .6, 1).translate(.9, .12, .75), 0xd2ab52); plain(new THREE.IcosahedronGeometry(.36, 1).scale(1.2, .6, 1).translate(-1.1, .1, .7), 0xc9a048);
    coats.forEach(([coat, called], i) => HORSEPLACES.push([...at(-1.15 + i * 2.3, -1.72), turn + between(-.1, .1), coat, called, name])); KIT.flush();
  };
  const COME = { oakhaven: [['grey', 'Bishop'], ['chestnut', 'Rowan']], millbrook: [['bay', 'Miller'], ['honey', 'Clover']], thornwick: [['black', 'Rook'], ['grey', 'Flint']], fairhollow: [['chestnut', 'Fox'], ['pied', 'Bramble']], dunmoor: [['pied', 'Daisy'], ['bay', 'Acorn']], mansion: [['grey', 'Duchess'], ['black', 'Midnight']] };
  for (const h of HITCHES) post(h.x, h.z, h.turn, h.site, COME[h.site]);
  // By the farm lane in the old land there is only a narrow verge: the horses stand one behind the other along the rail.
  { const x = 101, z = -11.35; KIT.at(matrix(V(x, 0, z)), 'farm lane'); for (const e of [-3.4, 0, 3.4]) { put('wood', limb(V(e, 0, 0), V(e, 1.22, 0), .09, .08, 6), wood()); solids.push([x + e, z, .2]); } put('wood', limb(V(-3.8, 1.13, 0), V(3.8, 1.1, 0), .065, .06, 6), wood()); for (let e = -3; e <= 3; e += .5) low(x + e, z, .1);
    put('wood', limb(V(4.6, 0, .2), V(4.6, 2.75, .2), .085, .07, 6), wood()); solids.push([x + 4.6, z + .2, .2]); put('wood', limb(V(4.6, 2.55, .2), V(3.45, 2.55, .2), .05, .045, 5), wood()); for (const e of [-1, 1]) plain(new THREE.CylinderGeometry(.01, .01, .2, 4).translate(4 + e * .3, 2.45, .2), 0x2b2620); put('wood', new THREE.BoxGeometry(1, .72, .06).translate(4, 2.02, .2), wood(.95, 1.1)); plain(running(.62, .1).translate(4, 2.02, .2), 0x3a2417); KIT.flush();
    HORSEPLACES.push([x - 1.9, z + .95, R, 'chestnut', 'Ginger', 'farm lane'], [x + 1.8, z + .95, R, 'bay', 'Hazel', 'farm lane']); }
});
// Who works here. The folk part brings them to life.
FOLK.push({ place: 'stable', role: 'groom', look: { style: 'man', skin: 0xc98f66, hair: 0x5a3a22, beard: 1, coat: 0x7a5a34, accent: 0x3d5c3a, hose: 0x4a3f34, hat: 'cap', rolled: true, scale: 1.03 }, x: 237.4, z: 24, stops: [['look', 236.9, 18.6, -Math.PI / 2, 9], ['pass', 238.6, 24, 0, 0], ['sweep', 238.5, 32.4, 0, 14], ['look', 236.9, 24.1, -Math.PI / 2, 10], ['well', 235, 28.9, -Math.PI / 2, 8, 'bucket']] },
  { place: 'stable', role: 'groom', look: { style: 'woman', skin: 0xe0b08e, hair: 0x8a4a22, coat: 0x4a6a5a, accent: 0xb8a070, apron: 0xb9a27a, kerchief: 0xc9b487, scale: .98 }, x: 244, z: 26, stops: [['pick', 244.4, 30.3, Math.PI / 2, 9, 'basket'], ['pass', 243, 24, 0, 0], ['look', 245.2, 21.4, Math.PI / 2, 12], ['pass', 243, 26, 0, 0], ['sweep', 246.6, 32.6, 0, 12]] });
