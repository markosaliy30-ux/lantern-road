// ---------- The gate of the crusaders: worn oak, iron, a cracked pointed arch with a broken cross ----------
const gateWorld = new THREE.Group(); scene.add(gateWorld);
const archTop = (x, half, spring, rise) => Math.abs(x) >= half ? spring : spring + rise * pointed(x / half);
const archX = (y, half, spring, rise) => y <= spring ? half : y >= spring + rise ? 0 : half * (Math.sqrt(5.29 - 3.6 * ((y - spring) / rise) ** 2) - 1.3);
const ARCH = { spring: 4.6, rise: 4.4 };
// Points along a pointed arch from the left foot over the top to the right foot; `up` points away from the opening.
function archLine(half, spring, rise, z, n = 12, t0 = 1, t1 = -1) { const at = t => V(-half * t, spring + rise * pointed(t), z), out = []; for (let i = 0; i <= n * 2; i++) { const t = t0 + (t1 - t0) * i / (n * 2), a = at(Math.min(1, t + .01)), b = at(Math.max(-1, t - .01)), d = b.sub(a).normalize(); out.push({ p: at(t), side: V(0, 0, 1), up: V(-d.y, d.x, 0).normalize(), t }); } return out; }
const ROLL = [[-.09, 0], [-.075, -.055], [-.03, -.085], [.03, -.085], [.075, -.055], [.09, 0]];
// A wall of laid stone with an arched opening. dir: +1 if its face looks to +z. inside: open(y) gives half the opening.
function archWall(kit, z, dir, w, h, ring, tone) {
  const course = .64, outer = { half: ring.half + .62, rise: ring.rise + .75 };
  for (let r = 0; r * course < h; r++) {
    const y = r * course, mid = y + course / 2, gap = archX(y + .1, outer.half, ring.spring, outer.rise) - .16;
    for (const s of [-1, 1]) { let x = y > ring.spring + outer.rise ? 0 : gap; if (x === 0 && s < 0) x = -.35; while (x < w) { const l = Math.min(.8 + rand() * .75, w - x + .3), c = mix3(tone, 0x5b554c, rand() * .55), out = rand() * .06; if (rand() > .015) kit.stone.block(M4(s * (x + l / 2), mid, z - dir * (.24 - out)), l - .025, course - .025, .52, c, .035, .02, dir > 0 ? '-z' : '+z'); x += l; } }
  }
  const sh = new THREE.Shape(); sh.moveTo(-w - .4, -.2); sh.lineTo(-w - .4, h); sh.lineTo(w + .4, h); sh.lineTo(w + .4, -.2); sh.lineTo(ring.half + .1, -.2); for (const f of archLine(ring.half + .1, ring.spring, ring.rise + .1, 0, 8).reverse()) sh.lineTo(f.p.x, f.p.y); sh.lineTo(-ring.half - .1, -.2); sh.closePath();
  kit.stone.add(new THREE.ShapeGeometry(sh), M4(0, 0, z - dir * .1, dir > 0 ? 0 : Math.PI), 0x2c2823);
  // The ring of wedge stones, and the jambs below it
  const n = 11, fr = archLine(ring.half, ring.spring, ring.rise, z, n); for (let i = 0; i < n * 2; i++) { const a = fr[i], b = fr[i + 1], p = a.p.clone().add(b.p).multiplyScalar(.5), up = a.up.clone().add(b.up).normalize(), l = a.p.distanceTo(b.p), slip = i === 8 ? -.13 : i === 15 ? .05 : 0, m = new THREE.Matrix4().makeBasis(V(up.y, -up.x, 0), up, V(0, 0, 1)); m.setPosition(p.addScaledVector(up, .33 + slip + rand() * .03).add(V(0, 0, dir * (.02 + rand() * .03 + (slip ? .05 : 0) - .3)))); kit.stone.block(m, l * 1.16 - .025, .68, .8, mix3(0xa89f8e, 0x6c6558, rand() * .7), .04, .03); }
  for (const s of [-1, 1]) for (let y = 0; y < ring.spring - .05;) { const l = Math.min(.55 + rand() * .3, ring.spring - y), wide = .56 + (Math.round(y * 3) % 2) * .22; kit.stone.block(M4(s * (ring.half + wide / 2), y + l / 2, z - dir * .3), wide, l - .02, .84, mix3(0xa89f8e, 0x625b50, rand() * .7), .04, .03); y += l; }
}
// The side of an arch that looks into the gatehouse: without it the arch stones hang in the air.
function innerWall(kit, z, dir, ring) {
  const outer = { half: ring.half + .5, rise: ring.rise + .6 }, sh = new THREE.Shape(); sh.moveTo(-4.3, 0); sh.lineTo(-4.3, 10.7); sh.lineTo(4.3, 10.7); sh.lineTo(4.3, 0); if (ring.half < 4.2) { sh.lineTo(ring.half + .12, 0); for (const f of archLine(ring.half + .12, ring.spring, ring.rise + .12, 0, 10).reverse()) sh.lineTo(f.p.x, f.p.y); sh.lineTo(-ring.half - .12, 0); } sh.closePath();
  kit.stone.add(new THREE.ShapeGeometry(sh), M4(0, 0, z, dir > 0 ? 0 : Math.PI), 0x3a352e);
  for (let y = 0; y < 10.4; y += .64) { const gap = Math.max(0, archX(y + .5, outer.half, ring.spring, outer.rise) - .2); if (gap > 4.1) continue; for (const s of [-1, 1]) for (let x = gap; x < 4.25;) { const l = Math.min(.7 + rand() * .7, 4.35 - x); kit.stone.block(M4(s * (x + l / 2), y + .32, z + dir * (.03 + rand() * .03)), l - .025, .615, .14, mix3(0x857d6f, 0x554f46, rand() * .6), .03, .02, dir > 0 ? '-z' : '+z'); x += l; } }
}
function carvedCapital(bag, m, r, h, col) { bag.add(turned([[r * 1.0, 0], [r * 1.18, .02], [r * 1.18, .05], [r * 1.02, .07], [r * 1.05, h * .5], [r * 1.5, h * .85], [r * 1.6, h * .87], [r * 1.6, h], [0, h]], 10), m, col); for (let i = 0; i < 6; i++) { const a = i / 6 * TURN; bag.block(m.clone().multiply(M4(Math.sin(a) * r * 1.22, h * .55, Math.cos(a) * r * 1.22, a, .3)), r * .55, h * .55, r * .3, col, r * .12, r * .08); } }
const gateLeaves = [];
function buildGate() {
  const kit = newKit((c, x, y, z) => { const damp = 1 - .35 * smooth(1.4 - y, 0, 1.4), high = 1 - .5 * smooth(y, 7, 12); c.multiplyScalar(damp * high); if (y < .9) c.lerp(shadeB.set(0x3a4228), .28 * (1 - y / .9)); });
  archWall(kit, 0, 1, 7.6, 13, { half: GATE.half, ...ARCH }, 0x9b9384);
  // Slender columns in the corners of the arch, and the rolls that spring from them
  for (const s of [-1, 1]) for (const [o, z] of [[.16, .22], [.44, .3]]) { const x = s * (GATE.half + o + .02); if (!(s > 0 && o > .3)) kit.stone.add(turned([[.17, 0], [.17, .1], [.13, .16], [.15, .2], [.105, .26], [.1, 4.26]], 9), M4(x, 0, z), 0xa49b8b); else { kit.stone.add(turned([[.17, 0], [.17, .1], [.13, .16], [.15, .2], [.105, .26], [.1, 1.7], [.06, 1.82], [0, 1.78]], 9), M4(x, 0, z), 0xa49b8b); kit.stone.add(turned([[0, 3.4], [.07, 3.36], [.1, 3.5], [.1, 4.26]], 9), M4(x, 0, z), 0xa49b8b); } carvedCapital(kit.stone, M4(x, 4.24, z), .105, .36, new THREE.Color(0xaaa18f)); sweep(kit.stone, archLine(GATE.half + o + .02, ARCH.spring, ARCH.rise + o, z - .02, 14, s < 0 ? 1 : 0, s < 0 ? (o > .3 ? .34 : 0) : -1), [...ROLL], new THREE.Color(0x968d7d)); }
  // The piece of the broken column lies where it fell
  kit.stone.add(turned([[0, 0], [.1, .04], [.1, 1.3], [.05, 1.42], [0, 1.4]], 9), M4(4.55, .09, 1.2, .5, 0, R + .02), 0x9c9383); kit.stone.block(M4(3.95, .09, 1.55, .8, .3, .2), .3, .2, .24, 0x9c9383, .04, .05);
  // A flared cross in a round field above the arch; an arm and the foot have been struck off and lie below
  { const y = 10.9, z = .12; kit.stone.add(new THREE.CylinderGeometry(1.12, 1.18, .3, 24), M4(0, y, z, 0, R), 0x8d8575); kit.stone.add(new THREE.TorusGeometry(1.1, .1, 6, 28, 5.2), M4(0, y, z + .14, 0, 0, 1.1), 0xa79d8b);
    const arm = (m, l, snap) => { const sh = new THREE.Shape(); sh.moveTo(-.13, 0); sh.lineTo(-.13 - (.2 * l), l * .82); if (snap) { sh.lineTo(-.1, l * .6); sh.lineTo(.02, l * .74); sh.lineTo(.12, l * .52); } else { sh.lineTo(-.1, l * .92); sh.lineTo(0, l * .84); sh.lineTo(.1, l * .92); } sh.lineTo(.13 + (.2 * l * (snap ? .4 : 1)), l * (snap ? .5 : .82)); sh.lineTo(.13, 0); sh.closePath(); kit.stone.add(new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 1, steps: 1 }), m, 0xbdb3a0, { flat: true }); };
    kit.stone.block(M4(0, y, z + .24), .3, .3, .24, 0xbdb3a0, .02); for (const [a, l, s] of [[0, 1], [R, 1], [-R, .7, 1], [Math.PI, .62, 1]]) arm(M4(0, y, z + .16, 0, 0, a), l, s); arm(M4(-2.35, .1, 1.25, .7, -R + .1), .62); }
  // Arrows that stuck in the wall and never came out
  for (const [x, y, l, a] of [[-4.6, 3.2, .3, .1], [4.35, 2.5, .74, -.2], [-5, 5.1, .74, .2], [4.9, 4.3, .25, 0], [-4.35, 1.6, .34, .3], [4.7, 6.4, .74, .1]]) arrow(kit, M4(x, y, .03, a, R - .25), l);
  // The passage behind the leaves
  for (const s of [-1, 1]) for (let r = 0; r < 16; r++) for (let z = -.5 - (r % 2) * .5; z > -4.3;) { const l = .8 + rand() * .6; kit.stone.block(M4(s * 4.2, r * .64 + .32, z - l / 2, 0), .5, .615, l - .025, mix3(0x8f8778, 0x5b554c, rand() * .6), .035, .02, s > 0 ? '+x' : '-x'); z -= l; }
  for (let z = -.4; z > -4; z -= .62) for (let k = 0; k < 5; k++) { const x = (k - 2) * 1.75; kit.stone.block(M4(x, 10.25 - Math.abs(k - 2) * .14, z - .3, 0, 0, -(k - 2) * .1), 1.8, .5, .6, mix3(0x6c665b, 0x4a453d, rand()), .04, .02, '+y'); }
  kit.stone.quad([-4.1, 0, 0], [-4.1, 10, 0], [-4.1, 10, -4], [-4.1, 0, -4], new THREE.Color(0x1f1c18)); kit.stone.quad([4.1, 0, -4], [4.1, 10, -4], [4.1, 10, 0], [4.1, 0, 0], new THREE.Color(0x1f1c18));
  for (let z = .1; z > -4; z -= 1.03) for (let x = -4; x < 4;) { const l = 1 + rand() * .8; kit.wet.block(M4(x + l / 2, -.26 - rand() * .015, z - .515), l - .03, .5, 1.0, mix3(0x7e766a, 0x514b43, rand()), .03, .01, '-y'); x += l; }
  aside(411, () => { innerWall(kit, -3.42, 1, { half: 4.1, spring: 5.2, rise: 4.1 }); innerWall(kit, -.52, -1, { half: GATE.half, ...ARCH }); });
  finishKit(kit, gateWorld);
  for (const s of [-1, 1]) gateLeaves.push(gateLeaf(s));
}
const shadeB = new THREE.Color();
function gateLeaf(s) {                                 // hinge at x = 0, boards towards +x (mirrored for the right-hand leaf)
  const kit = newKit((c, x, y) => c.multiplyScalar(1 - .42 * smooth(1.1 - y, 0, 1.1))), W = GATE.half - .015, n = 7, bw = W / n, T = .17, top = x => archTop(W - x, GATE.half, ARCH.spring, ARCH.rise) - .05, dead = 0x55483c;
  const age = (c, x, y) => { const g = speck(x * 2.3 + 7, y * .55 + s + 5, 64), r = speck(x * 5 + 3, y * .8, 64); return mix3(mix3(c, 0x8d8a83, .75 * smooth(g, .4, .7)), 0x2b2119, .7 * smooth(r, .55, .85)); };
  const plank = (x0, x1, y0, y1, c, z = 0, jag = 0) => { // a board from y0 to y1 (functions of x), with worn long edges
    const g = .012 + rand() * .008, a = x0 + g, b = x1 - g, m = 4, xs = Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m), lo = xs.map(x => y0(x) + (jag & 1 ? rand() * .28 : 0)), hi = xs.map(x => y1(x) - (jag & 2 ? rand() * .34 : 0)), ou = rand() * 9, zf = T / 2 + z + rand() * .025, e = .018;
    const P = (x, y, zz) => [x, y, zz], U = (x, y) => [x - a, y + ou, 0];
    for (let i = 0; i < m; i++) { const ea = i === 0 ? e : 0, eb = i === m - 1 ? e : 0, f = (sg) => { for (let r = 0; r < 6; r++) { const at = (n, k) => lo[n] + (hi[n] - lo[n]) * k / 6, q = [[i, r, ea], [i + 1, r, eb], [i + 1, r + 1, eb], [i, r + 1, ea]], v = q.map(([n, k, w]) => P(xs[n], at(n, k), sg * (zf - w))), u = q.map(([n, k]) => U(xs[n], at(n, k))), cc = q.map(([n, k]) => age(c, xs[n], at(n, k))); sg > 0 ? kit.wood.quad(...v, cc, u) : kit.wood.quad(...v.reverse(), cc.reverse(), u.reverse()); } }; f(1); f(-1);
      for (const [y, d] of [[hi, 1], [lo, -1]]) { const q = [P(xs[i], y[i], zf - ea), P(xs[i + 1], y[i + 1], zf - eb), P(xs[i + 1], y[i + 1], -zf + eb), P(xs[i], y[i], -zf + ea)]; kit.wood.quad(...(d > 0 ? q : q.reverse()), mix3(0xb79468, dead, jag ? 0 : .8)); } }
    for (const [x, i, d] of [[xs[0], 0, -1], [xs[m], m, 1]]) { const q = [P(x, lo[i], zf - e), P(x, lo[i], -zf + e), P(x, hi[i], -zf + e), P(x, hi[i], zf - e)]; kit.wood.quad(...(d > 0 ? q : q.reverse()), mix3(c, 0x000000, .5), q.map(p => U(p[2] + a, p[1]))); }
  };
  for (let i = 0; i < n; i++) {
    const x0 = i * bw, x1 = x0 + bw, c = mix3(mix3(0x9c8468, 0x75685a, rand()), 0x7c7a74, rand() * .4), foot = () => .05 + (i % 3 === 1 ? .1 : 0), k = i + (s > 0 ? 10 : 0);
    if (k === 4) { plank(x0, x1, foot, () => 2.35, c, 0, 2); plank(x0, x1, () => 2.95, top, c, 0, 1); }      // struck through by a ram: a hole with torn ends
    else if (k === 12) { plank(x0, x0 + bw * .55, foot, top, c); plank(x0 + bw * .6, x1, () => 1.25, top, c, -.02, 1); }      // split along its length, the foot torn away
    else if (k === 15) { plank(x0, x1, foot, x => 5.6 + (x - x0) * .5, c, 0, 2); plank(x0, x1, () => 5.85, top, mix3(c, 0x222222, .3), -.03, 1); }
    else if (k === 2 || k === 16) { const cut = x0 + bw * (.38 + rand() * .2); plank(x0, cut, foot, top, c, .012); plank(cut + .012, x1, () => foot() + .12, top, mix3(c, 0x574838, .3), -.012); }
    else plank(x0, x1, foot, top, c);
  }
  // Frame at the back
  for (const y of [.75, 3.55, 6.2]) { const l = Math.min(W, W - archX(y + .2, GATE.half, ARCH.spring, ARCH.rise) + W) ; const from = y > ARCH.spring ? W - archX(y + .22, GATE.half, ARCH.spring, ARCH.rise) + .05 : .04; void l; kit.wood.block(M4((from + W) / 2, y, -T / 2 - .085, 0, 0, R), .34, W - from - .06, .15, 0x7c6248, .02, .01); }
  kit.wood.block(M4(W / 2, 2.15, -T / 2 - .08, 0, 0, .69 - R), .26, 3.9, .12, 0x745a42, .02, .01);
  // Iron: three straps with flared ends, and the great cross that only closes when the gate does
  const strap = (y, from, h) => { const l = W - from - .05, z = T / 2 + .045, sag = y === 6.2 && s > 0 ? -.05 : 0; for (const side of [1, -1]) if (side > 0 || y < 4) kit.iron.block(M4(from + l / 2, y, side > 0 ? z : -T / 2 - .2, 0, 0, sag), l, h, .035, 0x565459, .008, .004); for (let i = 0; i < 8; i++) { if ((i * 7 + Math.round(y * 3) + (s > 0 ? 1 : 0)) % 9 === 0) continue; for (const q of [-.28, .28]) kit.iron.add(new THREE.SphereGeometry(.028, 6, 4), M4(from + .16 + i * (l - .3) / 7, y + q * h * 1.0 + sag * (from + .16 + i * (l - .3) / 7 - from - l / 2), z + .018), 0x77706a); }
    for (const a of [-1, 1]) kit.iron.block(M4(from + .42, y + a * (h * .5 + .1), z, 0, 0, a * .75), .42, .06, .03, 0x4c4a4f, .008); };
  strap(1.35, .04, .2); strap(4.35, .04, .36); strap(6.2, W - archX(6.36, GATE.half, ARCH.spring, ARCH.rise) + .06, .18);
  kit.iron.block(M4(W - .1, 3.95, T / 2 + .06), .18, 7.2, .05, 0x5b585c, .01, .005); for (let i = 0; i < 17; i++) if (i % 6 !== 4) kit.iron.add(new THREE.SphereGeometry(.03, 6, 4), M4(W - .1, .55 + i * .42, T / 2 + .09), 0x7d756c);
  kit.iron.block(M4(W - .24, 7.62, T / 2 + .055, 0, 0, .5), .34, .1, .04, 0x5b585c, .01); kit.iron.block(M4(W - .28, .42, T / 2 + .055), .42, .14, .04, 0x5b585c, .01);
  for (const y of [.75, 3.55, 5.2]) kit.iron.add(new THREE.CylinderGeometry(.075, .075, .4, 8), M4(.0, y, 0), 0x3f3d40);
  // Ring handle, worn bright by hands
  kit.iron.add(new THREE.CylinderGeometry(.12, .13, .05, 10), M4(W - .5, 1.95, T / 2 + .06, 0, R), 0x4c4a4d); kit.iron.add(new THREE.TorusGeometry(.17, .024, 6, 18), M4(W - .5, 1.79, T / 2 + .115, 0, -.1), 0x9a948a);
  for (const [x, y, l, a] of s < 0 ? [[.9, 2.9, .3, .3], [2.1, 3.3, .74, -.2], [2.35, 1.0, .22, .1], [1.3, 5.2, .74, .2]] : [[.7, 2.3, .74, .2], [1.5, 4.8, .26, .1], [2.6, 5.4, .74, -.15], [1.15, .8, .3, .4]]) arrow(kit, M4(x, y, T / 2 - .01, a, R - .2), l);
  const g = new THREE.Group(), parts = finishKit(kit, g); g.position.set(s * GATE.half, 0, -.24); if (s > 0) for (const m of parts) mirrorX(m); gateWorld.add(g); return { g, s, parts };
}
function mirrorX(mesh) { const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal; for (const a of [p, n]) for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); for (const k in g.attributes) { const a = g.attributes[k], z = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let q = 0; q < z; q++) { const o = (i + 1) * z + q, r = (i + 2) * z + q, t = a.array[o]; a.array[o] = a.array[r]; a.array[r] = t; } } g.computeBoundingSphere(); }
// Heavy: it groans, sticks after a hand's width, then swings in and comes to rest with a small shudder.
const gateSwing = k => { const crack = .05 * smooth(k, .02, .1), swing = smooth(k, .2, .97); return Math.min(1, crack + .95 * swing + (k > .95 && k < 1 ? Math.sin((k - .95) * 250) * .004 : 0)) * 1.54; };
const gateAngle = () => { const s = gateOpen.slam; return !s ? gateSwing(gateOpen.k) : s < 1 ? 1.54 * (1 - s * s) : .035 * Math.abs(Math.sin((s - 1) * 19)) * (2 - s) ** 3; };      // falling shut it only gets faster; then it springs back a finger's width
everyFrame(40, () => { const a = gateAngle(); for (const l of gateLeaves) l.g.rotation.y = -l.s * a; });
