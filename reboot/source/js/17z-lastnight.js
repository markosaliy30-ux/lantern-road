// ---------- The last night in the hall: what it left behind. Everything stands outside the fighting floor, hangs high above it, or lies flat in it ----------
const HUNG = [], RAVEN_HOMES = [], WAX = 0xd9c9a0;                       // HUNG: what sways (18z-air.js)
// A wheel of iron with candles. Origin: the hook it hangs from; the ring is 1.7 below it.
function chandelier(bag, m, r = 1.55, lost = 0) {
  const iron = 0x4d4a4c, at = (a, d, y) => V(Math.sin(a) * d, y, Math.cos(a) * d), rod = (p, q, w) => bag.add(new THREE.CylinderGeometry(w, w, p.distanceTo(q), 5, 1), m.clone().multiply(toward(p, q)).multiply(M4(0, p.distanceTo(q) / 2, 0)), iron);
  for (const [R1, w] of [[r, .055], [r * .42, .04]]) bag.add(new THREE.TorusGeometry(R1, w, 5, 28), under(m, 0, -1.7, 0, 0, R), iron); for (let i = 0; i < 4; i++) { const a = i / 4 * TURN + .3; if (i !== lost - 1) rod(V(0, 0, 0), at(a, r, -1.68), .018); } for (let i = 0; i < 6; i++) rod(at(i / 6 * TURN, r * .42, -1.7), at(i / 6 * TURN, r, -1.7), .026);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TURN, q = at(a, r, -1.66), h = .08 + rand() * .2; bag.add(new THREE.CylinderGeometry(.13, .05, .07, 7), under(m, q.x, q.y, q.z), 0x5e5852); if (lost && rand() < .6) continue; bag.add(new THREE.CylinderGeometry(.05, .06, h, 6), under(m, q.x, q.y + .03 + h / 2, q.z, 0, 0, (rand() - .5) * .1), WAX); bag.add(new THREE.ConeGeometry(.02, .16 + rand() * .2, 4), under(m, q.x * 1.05, q.y - .1, q.z * 1.05, 0, Math.PI), WAX); }
  bag.add(new THREE.TorusGeometry(.09, .025, 5, 10), under(m, 0, .02, 0), iron);
}
const chain = (bag, m, l) => { for (let y = -.08, i = 0; y > -l; y -= .17, i++) bag.block(under(m, 0, y, 0, i % 2 * R), .1, .22, .034, new THREE.Color(0x565256), 0); };
function hangUp(x, z, drop, ring) {                  // chain and wheel in one mesh that turns about the point where it is fixed
  const top = vaultAt(x, z) - .55, b = new Bag(.6), o = V(0, 0, 0); chain(b, M4(0, 0, 0), drop); if (ring) chandelier(b, M4(0, -drop, 0, rand() * 6)); else b.add(new THREE.TorusGeometry(.13, .03, 5, 9, 4), M4(0, -drop - .1, 0), 0x4d4a4c);
  const m = b.mesh(MAT.iron, hallWorld); m.position.copy(o.set(x, top, z)); m.matrixAutoUpdate = true; HUNG.push({ m, l: drop + (ring ? 1.7 : 0), x: 0, z: 0, vx: 0, vz: 0, drift: rand() * 6 }); return m;
}
function pew(m, l = 2.6, broken = 0) {
  const W = wreck.wood, c = () => mix3(0x4e463d, 0x26201b, rand()), n = broken ? l * .6 : l; W.block(under(m, 0, .46, 0), n, .06, .4, c(), .012, .02); W.block(under(m, 0, .86, -.2, 0, -.12), n, .34, .045, c(), .012, .02); W.block(under(m, 0, .2, .05), n, .16, .04, c(), .01);
  for (const s of broken ? [-1] : [-1, 1]) { W.block(under(m, s * n / 2, .52, -.03), .08, 1.04, .5, c(), .02, .02); W.add(new THREE.SphereGeometry(.09, 7, 5), under(m, s * n / 2, 1.1, -.03), 0x7a5c3f); }
}
const plank = (a, b, w, t, col, roll = 0) => { const l = a.distanceTo(b); wreck.wood.block(toward(a, b).multiply(M4(0, l / 2, 0, roll)), w, l, t, col, .015, .02); };
// The barricade they built of the benches and did not hold: in the side aisles by the gate
function barricade(s) {
  const X = v => s * v, z0 = s < 0 ? -7.2 : -6.3, g = (x, z) => deadFloor(X(x), z), oak = () => mix3(0x51493f, 0x241f1b, rand());
  pew(M4(X(13.1), g(13.1, z0), z0, s * .25)); pew(M4(X(13.4), .98, z0 + .15, s * .12, 0, .06)); pew(M4(X(12.6), .1, z0 - 1.7, s * 1.2, R + .12, 0)); pew(M4(X(14.1), .75, z0 - 1.2, s * .9, -.5, .5), 2.2, 1);
  for (const [x, z, h, dx, dz] of [[12.1, z0 - .4, 2.7, .5, .7], [12.9, z0 - .75, 3.2, .3, .8], [13.7, z0 - .7, 2.9, -.3, .75], [14.4, z0 - .5, 3.3, -.2, .5]]) plank(V(X(x), .02, z - .6), V(X(x + dx), h, z + dz), .16, .15, oak(), rand());      // stakes that point at the gate
  for (const [x, y, z, dx, dy] of [[11.9, .9, z0 + .1, 2.9, .5], [12.0, 1.9, z0 + .3, 2.7, -.35]]) plank(V(X(x), y, z), V(X(x + dx), y + dy, z + .1), .24, .07, oak());
  paintedShield(wreck, M4(X(12.35), .95, z0 + .62, s * -.1, -.25, .15), 1.15, s < 0 ? 2 : 0); paintedShield(wreck, M4(X(13.55), 1.0, z0 + .66, .1, -.2, -.3), 1.15, 3);
  for (let i = 0; i < 9; i++) arrow(wreck, M4(X(12 + rand() * 2.4), .5 + rand() * 1.4, z0 + .5, (rand() - .5) * .8, R - .2 + rand() * .3), rand() < .6 ? .74 : .3);
  for (let i = 0; i < 5; i++) { const a = rand() * 6, x = 11.75 + rand() * 2, z = z0 - 2.4 - rand() * 1.6; wreck.wood.block(M4(X(x), g(x, z) + .05, z, a, 0, .05), .6 + rand() * .7, .06, .12, oak(), .01, .03); }
}
// A field of graves on both sides of the throne: a sword in the floor for each, his helmet at its foot, in rows as straight as somebody alone could make them
function graves() {
  const I = wreck.iron, steel = [0x77767a, 0x66625f, 0x7f7667, 0x56565c];
  const cheapHelm = m => { const c = mix3(steel[Math.floor(rand() * 4)], 0x4a3324, rand() * .4); I.add(HELM, m.clone().scale(V(1.12, 1.15, 1.2)), (x, y) => c.clone().multiplyScalar(.8 + y * 1.6)); I.block(under(m, 0, .025, .148), .2, .02, .02, new THREE.Color(0x050405), 0); I.block(under(m, 0, -.03, .158), .022, .27, .014, new THREE.Color(0x8a7340), 0); };
  const cheapSword = (m, l) => { for (const [x, h] of [[-.017, 1], [.017, 1]]) I.block(under(m, x, l / 2, 0, x * 14), .034, l, .012, mix3(0x8e8d90, 0x5a4636, rand() * .5), 0); I.block(under(m, 0, l, 0), .27, .035, .04, new THREE.Color(0x77654a), .008); wreck.leather.add(new THREE.CylinderGeometry(.019, .022, .2, 6), under(m, 0, l + .11, 0), 0x38261a); I.add(new THREE.SphereGeometry(.038, 7, 5), under(m, 0, l + .24, 0), 0x77654a); };
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
    if (s < 0 && !r && !k) continue; if (rand() < .06) continue; const x = s * (7.75 + k * .86) + (rand() - .5) * .07, z = -57.15 - r * 1.42 + (rand() - .5) * .07, lean = () => (rand() - .5) * (r > 1 ? .2 : .1);
    cheapSword(M4(x, -.02, z, (rand() - .5) * .25, lean(), lean()), .98 + rand() * .22); cheapHelm(M4(x + (rand() - .5) * .06, .2, z + .3, (rand() - .5) * .3, -.08, (rand() - .5) * .1)); if (rand() < .3) wreck.cloth.block(M4(x, .85, z + .03, (rand() - .5) * .3, .06), .3, .7, .012, mix3(0x74211b, 0x8d8268, rand()), 0, .05);
  }
  // The smallest one: no sword and no helmet, a little lantern that somebody still fills, letters under a stone, candles burnt down to the floor
  const x = -7.75, z = -56.75, L = wreck.iron, c = new THREE.Color(0x7d6238), b = wreck.bone; b.block(M4(x, .025, z - .1, .05), .5, .05, .8, new THREE.Color(0x8d8779), .015, .02); wreck.wood.block(M4(x, .42, z - .52, 0, -.06), .055, .8, .04, new THREE.Color(0x7c603f), .008); wreck.wood.block(M4(x, .56, z - .5, 0, -.06, .06), .4, .055, .04, new THREE.Color(0x7c603f), .008);
  for (const [y, w, h] of [[.065, .16, .03], [.265, .16, .02]]) L.block(M4(x + .02, y, z, .3), w, h, w, c, .006); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.block(M4(x + .02, .16, z, .3).multiply(M4(i * .068, 0, j * .068)), .014, .2, .014, c, 0); L.add(new THREE.ConeGeometry(.115, .1, 4), M4(x + .02, .325, z, .3 + Math.PI / 4), c, { flat: true }); L.add(new THREE.TorusGeometry(.05, .008, 5, 12), M4(x + .02, .42, z, .3), c);
  addFire(x + .02, .09, z, .16, { halo: 1.5, candle: true }).k = 1; lightSpot(x + .05, .75, z + .55, [fires.at(-1)], 9, 7);
  for (const [dx, dz, h, lit] of [[-.42, .1, .05, 1], [-.36, .26, .09, 1], [.4, -.05, .035, 0], [.46, .13, .07, 1], [.36, .3, .03, 0], [-.5, -.14, .03, 0]]) candle(wreck, x + dx, .004, z + dz, h, .045, !!lit);
  for (const [dx, dz, a] of [[.17, .28, .5], [.09, .36, -.3], [-.12, .38, .2], [.02, .46, 1.1], [-.2, .5, -.7]]) b.block(M4(x + dx, .058 + (Math.abs(dz) > .3 ? -.045 : 0) + rand() * .006, z + dz, a), .15, .004, .2, new THREE.Color(0xd8cba6), 0); b.block(M4(x + .05, .05, z + .4, .4), .1, .07, .08, new THREE.Color(0x6d675d), .02, .02);
  { const m = M4(x - .16, .12, z + .1, .5, -.25); wreck.wood.block(m, .09, .13, .06, new THREE.Color(0x8a6a48), .02); wreck.wood.add(new THREE.SphereGeometry(.045, 7, 6), under(m, 0, .1, 0), 0x9a7a55); for (const s of [-1, 1]) wreck.wood.block(under(m, s * .06, -.01, .02, 0, .5), .025, .11, .025, new THREE.Color(0x7d5f40), .006); }      // a wooden knight, the size of a hand
}
// Arrows: a volley that broke on the first pillars and on the last ones
function volleys() {
  for (const [s, i, n, up] of [[-1, 1, 11, 2.6], [1, 1, 7, 3], [1, 2, 6, 2.4], [-1, 3, 6, 2.8], [-1, 6, 9, 2.4], [1, 6, 5, 2.8]]) for (let k = 0; k < n; k++) { const to = i < 5 ? .3 : .1, a = (s > 0 ? -R : R) * to + (rand() - .5) * 1.5, x = s * HX + Math.sin(a) * .75, z = bayZ(i) + Math.cos(a) * .75, m = M4(x, 1.5 + rand() * up, z, a + (rand() - .5) * .4, R - .3 + rand() * .35); arrow(wreck, m.multiply(M4(0, 0, 0, 0, 0, 0, V(1.8, 1.15, 1.8))), rand() < .65 ? .74 : .25 + rand() * .2); }
}
// ----- The gate wall from inside: his great cross, struck by a ram, over the arch; fire on both sides -----
function buildGateWall(kit) {
  const S = kit.stone, z = HALL.south - .1, y = 14.1, C = new THREE.Color(0xb3aa98).multiplyScalar(2.1), D = c => new THREE.Color(c).multiplyScalar(1.7); S.add(new THREE.CylinderGeometry(2.45, 2.6, .4, 32), M4(0, y, z - .1, 0, R), D(0x7b7467)); S.add(new THREE.TorusGeometry(2.42, .17, 6, 40, 5.5), M4(0, y, z - .32, 0, 0, -.45), D(0xa79f8f)); S.add(new THREE.TorusGeometry(1.98, .06, 5, 36), M4(0, y, z - .32), D(0x8f8778));
  S.add(new THREE.ExtrudeGeometry(cruxShape(1.72, .62), { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }), M4(0, y + .1, z - .28, Math.PI), C, { flat: true });
  { const n = [0, 0, -1], dark = new THREE.Color(0x0d0b0a); let p = [-.9, y + 2.4], q; for (const [x, v, w] of [[-.35, y + 1.2, .07], [-.62, y + .5, .09], [.1, y - .35, .08], [-.1, y - 1.1, .06], [.5, y - 2.3, .02]]) { q = [x, v]; S.quad([p[0] - w, p[1], z - .545], [q[0] - w, q[1], z - .545], [q[0] + w, q[1], z - .545], [p[0] + w, p[1], z - .545], dark); S.quad([p[0] + w, p[1], z - .545], [q[0] + w, q[1], z - .545], [q[0] - w, q[1], z - .545], [p[0] - w, p[1], z - .545], dark); p = q; } void n; }
  for (let x = -5.6; x < 5.5; x += 1.4) { if (Math.round(x * 10) === 28) continue; S.block(M4(x + .7, 10.78, z - .32), 1.38, .34, .95, mix3(0xa59d8e, 0x716b60, rand() * .7), .06, .03); S.block(M4(x + .7, 10.42, z - .18), .34, .42, .6, 0x8b8476, .06, .03); }      // the ledge where the ravens sit
  for (const s of [-1, 1]) for (let r = 0; r < 14; r++) S.block(M4(s * 5.65, r * .74 + .37, z - .1), 1.05 - (r % 2) * .16, .72, .46, mix3(0xa59d8e, 0x6d675d, rand() * .6), .05, .03);      // piers that carry it
  RAVEN_HOMES.push(...[-4.9, -4.2, -2.1, -1.2, -.65, .9, 1.9, 4.4, 5].map((x, i) => [x + (rand() - .5) * .2, 10.95, z - .5 - rand() * .2, Math.PI + (rand() - .5) * 1.6 + (i % 4 === 1 ? 2.4 : 0)]));
  const I = kit.iron, c = 0x55504e; for (const s of [-1, 1]) { const x = s * 7, h = 3.7, zf = z - .72; I.block(M4(x, h - .25, z - .04), .2, 1.1, .08, new THREE.Color(c), .02); I.block(M4(x, h - .62, z - .36, 0, -.35), .07, .07, .8, new THREE.Color(c), .012); I.block(M4(x, h - .02, z - .36), .07, .06, .72, new THREE.Color(c), .012);
    for (const [r, dy] of [[.2, 0], [.29, .22], [.34, .42]]) I.add(new THREE.TorusGeometry(r, .022, 5, 14), M4(x, h + dy, zf, 0, R), c); for (let i = 0; i < 9; i++) { const a = i / 9 * TURN, p = V(x + Math.sin(a) * .18, h, zf + Math.cos(a) * .18), q = V(x + Math.sin(a) * .38, h + .56, zf + Math.cos(a) * .38); I.add(new THREE.CylinderGeometry(.012, .018, p.distanceTo(q), 4), toward(p, q).multiply(M4(0, p.distanceTo(q) / 2, 0)), c); } I.add(new THREE.CylinderGeometry(.2, .16, .06, 9), M4(x, h - .02, zf), c);
    for (let i = 0; i < 6; i++) kit.wood.add(new THREE.CylinderGeometry(.05, .06, .5, 6), M4(x + (rand() - .5) * .22, h + .24, zf + (rand() - .5) * .22, rand() * 6, (rand() - .5) * .7), 0x17100c); const f = [[0, .75], [.1, .5], [-.11, .46]].map(([d, q]) => { const e = addFire(x + d, h + .28, zf + d * .6, q, { halo: d ? .5 : 1, bowl: true }); e.k = 1; return e; }); lightSpot(x * .93, h + .5, z - 1.5, f, 62, 20); }
  // Half of the great bar that held it shut, snapped like a twig and stood in the corner by somebody tidy; the hooks are still in the wall
  kit.wood.block(M4(9.6, 2.1, z - .22, 0, 0, .2), .34, 4.3, .26, 0x40372d, .03, .04); for (const [dx, h] of [[-.1, .5], [.02, .8], [.1, .35]]) kit.wood.add(new THREE.ConeGeometry(.07, h, 4), M4(9.17 + dx, 4.2 + h / 2, z - .22, 0, 0, .2), 0xa07c52); for (const q of [-1, 1]) kit.iron.block(M4(9.6 + q * .1, 2.1 + q * 1.1, z - .22, 0, 0, .2), .38, .14, .3, new THREE.Color(0x4a474a), .01);
}
// ----- Drawn on stone: thousands of tally marks beside the throne, and the marks on the floor -----
const TALLY = canvasTexture(1024, (g, S) => aside(9000, () => {
  g.clearRect(0, 0, S, S); const H = S * .75; let n = 0; const cut = (x0, y0, x1, y1, w) => { g.lineWidth = w + 1.6; g.strokeStyle = 'rgba(12,9,8,.12)'; g.beginPath(); g.moveTo(x0 + 1.2, y0 + 1.2); g.lineTo(x1 + 1.2, y1 + 1.2); g.stroke(); g.lineWidth = w; g.strokeStyle = `rgba(236,226,206,${.55 + rand() * .45})`; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  for (const [X, W, end] of [[0, 512, .98], [512, 512, .73]]) for (let y = 14; y < H * end; y += 28) for (let x = X + 12; x < X + W - 40; x += 40) { if (y > H * (end - .06) && x > X + W * .55) break; const j = () => (rand() - .5) * 3.4, tall = 19 + j(); for (let k = 0; k < 4; k++) cut(x + k * 7 + j() * .5, y + j(), x + k * 7 + j() * .6, y + tall, 2); cut(x - 4, y + tall - 3 + j(), x + 27, y + 3 + j(), 2.2); n += 5; }
  // Below: what was dragged over the floor
  g.save(); g.beginPath(); g.rect(0, H + 2, S, S - H - 4); g.clip(); for (let i = 0; i < 420; i++) { const y = H + 30 + (S - H - 60) * (.5 + (rand() - .5) * (rand() < .6 ? .55 : .95)), x = rand() * S * .95 - 60, l = 30 + rand() ** 2 * 420, dark = rand() < .72; g.strokeStyle = dark ? `rgba(14,9,7,${.05 + rand() * .16})` : `rgba(205,195,175,${.05 + rand() * .16})`; g.lineWidth = 1 + rand() * (dark ? 26 : 3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (rand() - .5) * 26, x + l, y + (rand() - .5) * 12); g.stroke(); }
  g.globalCompositeOperation = 'destination-in'; const k = g.createLinearGradient(0, 0, S, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.12, '#000'); k.addColorStop(.7, 'rgba(0,0,0,.9)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, H, S, S - H); g.restore(); }));
function decals() {
  const p = [], u = [], n = [], ix = [], put = (a, b, c, d, N, [u0, v0, u1, v1]) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); u.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let i = 0; i < 4; i++) n.push(...N); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const wall = (x, w, y0, h, U) => put([x - w / 2, y0, HALL.north + .05], [x + w / 2, y0, HALL.north + .05], [x + w / 2, y0 + h, HALL.north + .05], [x - w / 2, y0 + h, HALL.north + .05], [0, 0, 1], U); wall(-5.65, 2.75, .75, 4.0, [0, .25, .5, 1]); wall(5.65, 2.75, .75, 4.0, [.5, .25, 1, 1]);
  const drag = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (z1 - z0) / l * w / 2, b = (x1 - x0) / l * w / 2, y = .005; put([x0 - a, y, z0 + b], [x1 - a, y, z1 + b], [x1 + a, y, z1 - b], [x0 + a, y, z0 - b], [0, 1, 0], [.02, .01, .98, .24]); };
  drag(-2.4, -33.4, -12.4, -35.3, 2.7); drag(2.3, -46.5, 8.6, -57.5, 1.1); drag(-4.6, -47.5, -8.4, -56.6, 1); drag(3.1, -15, 10.4, -21.5, 1);
  const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); g.setIndex(ix);
  TALLY.premultiplyAlpha = true; const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: TALLY, color: new THREE.Color(1.8, 1.75, 1.65), transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.renderOrder = 1; hallWorld.add(m);
}
function buildLastNight() {                            // before 17-dead.js closes the shared bags
  barricade(-1); barricade(1); graves(); volleys(); decals();
  hangUp(0, bayZ(1.5), 11.2, true); hangUp(0, bayZ(2.5), 10.4, true); hangUp(0, bayZ(3.5), 6.4, false);
  chandelier(wreck.iron, M4(-13.05, 1.42, -35.6, .5, .25, 1.02).multiply(M4(0, 1.15, 0)), 1.55, 2); chain(wreck.iron, M4(-11.75, .06, -36.6, .35, 0, R), 1.5);
}
