// ---------- Alexander the Crusader: his body, his helm and his two blades ----------
const KING_SIZE = 1.25;                                // the body of 1.86 m made into one of 2.3 m
const fleck = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return v - Math.floor(v); };
const blotch = (x, y, z) => .5 + .5 * Math.sin(x * 23 + Math.sin(y * 17) * 2) * Math.sin(y * 19 + z * 21 + Math.sin(x * 13) * 2);
const mixed = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1));
// Steel, cloth and leather that have been through the worst day there ever was: mud from below, dried blood, soot.
const worn = (hex, { blood = .5, mudTop = .55, dark = 1 } = {}) => (x, y, z) => {
  const b = blotch(x, y, z), c = tint(hex, (.74 + .26 * b + .1 * (fleck(x, y, z) - .5)) * dark); c.lerp(new THREE.Color(0x3a2a1c), .75 * (1 - smooth(y, .02, mudTop)) * (.55 + .45 * b));
  if (blood) c.lerp(new THREE.Color(0x4c100c), blood * smooth(blotch(z * 1.7 + 3, y * 1.3, x * 1.9), .78, .97)); return c;
};
const DENTED = ['plate', 1, 5], RINGS = ['mail', 11, 20], RAGS = (top, low) => ['rag', 1, -1 / (top - low), top / (top - low)];

// Front (or back) of a surface made by loft, to lay things upon it.
function frontOf(rings, square = 0) {
  return (x, y) => { let k = 0; while (k < rings.length - 2 && y > rings[k + 1][0]) k++; const A = rings[k], B = rings[k + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), of = i => (A[i] || 0) + ((B[i] || 0) - (A[i] || 0)) * t, c = Math.pow(Math.min(.98, Math.abs(x) / of(1)), 1 / (1 - square)); return of(3) + of(2) * Math.pow(1 - c * c, (1 - square) / 2); };
}
function laid(x0, x1, y0, y1, nx, ny, z, turned = 1) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = x0 + (p.getX(i) + .5) * (x1 - x0), y = y0 + (p.getY(i) + .5) * (y1 - y0); p.setXYZ(i, x * turned, y, z(x, y) * turned); } g.computeVertexNormals(); return g;
}

// ----- The blades. Measured from the middle of the grip; edge towards +z -----
const HOLY = 0xffd873, SWORD = { from: .17, tip: 1.33, two: .15 };
function makeKingSword(second = false) {
  const list = [], add = (g, c, p) => list.push(dress(g, c, p)), gold = second ? 0x7d7a78 : 0xb08a3c, long = SWORD.tip - SWORD.from;
  // Broad and thick at the guard like a longsword, drawn out to a rapier's needle.
  const half = v => second ? .047 * (1 - .22 * v) * Math.min(1, (1 - v) * 7 + .02) : (.041 * (1 - v) ** .75 + .0115 * Math.min(1, (1 - v) * 11 + .04)), thick = v => (.0115 - .005 * v) * Math.min(1, (1 - v) * 12 + .1);
  const chip = v => [.31, .46, .52, .7, .83].reduce((n, q, i) => n + .004 * Math.max(0, 1 - Math.abs(v - q) / .008) * (i % 2 ? 1 : .6), 0);
  const at2 = (u, v) => { const a = 2 * u - 1, fuller = Math.abs(a) < .3 && v < .74 ? .0042 : 0; return [SWORD.from + long * v, a * half(v) - Math.sign(a) * (Math.abs(a) > .95 ? chip(a > 0 ? v : 1 - v) : 0), Math.max(.0007, thick(v) * (1 - Math.abs(a) ** 1.6) - fuller)]; };
  const steel = (x, y, z) => { const v = (y - SWORD.from) / long, a = Math.abs(z) / half(v), c = second ? mixed(0x8d8f94, 0x5a4638, blotch(z * 4, y * 2, x) * .8) : tint(a > .72 ? 0xf2efe4 : a < .34 && v < .74 ? 0x8d8a86 : 0xc6c6c4, .9 + .14 * fleck(z, y, 1)); return c.lerp(new THREE.Color(0x6e130d), (second ? .5 : .9) * smooth(blotch(z * 9, y * 2.4 + (second ? 1 : 0), 2) + .35 * v, .92, 1.1)); };
  add(forged(6, 36, at2, steel), steel);
  // The priest's words, cut into the fuller and filled with light: crosses between signs that nobody else can read.
  const glow = (g, k = 1) => add(g, tint(HOLY, k), ['glow', 1, 1]), stroke = (y0, z0, y1, z1, w = .0046) => { for (const s of [1, -1]) glow(at(box(.0016, Math.hypot(y1 - y0, z1 - z0) + w * .5, w), s * (thick(((y0 + y1) / 2 - SWORD.from) / long) - .0022), (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0))); };
  const SIGNS = [[[0, -1, 0, 1], [.35, -1, .35, 1]], [[-1, -1, 1, 0], [1, 0, -1, 1]], [[-1, 0, 1, 0], [0, 0, 1, 1], [0, 0, 1, -1]], [[-1, -1, 1, -1], [1, -1, 1, 1], [0, -1, 0, .6]], [[-1, 0, 1, 0], [1, 0, .4, 1], [-1, 0, -.4, -1]], [[-1, 1, 0, -1], [0, -1, 1, 1]]];
  for (let i = 0; i < 13; i++) { const y = SWORD.from + .075 + i * .062, k = .0085 * (1 - i * .03), h = .019; if (i % 4 === 0) { stroke(y - h, 0, y + h * 1.1, 0, .006); stroke(y + h * .4, -k * 1.15, y + h * .4, k * 1.15, .006); } else SIGNS[(i * 5 + (second ? 2 : 0)) % 6].forEach(([a, b, c, d]) => stroke(y + a * h * .8, b * k, y + c * h * .8, d * k)); }
  for (const s of [1, -1]) for (const z of [1, -1]) glow(at(box(.0014, .82, .0026), s * .0062, SWORD.from + .47, z * .0132, z * .003), 1);      // two thin lines close the writing in
  // Grip for two hands, wire over leather; a pommel like a clenched fist, with a cross in it.
  add(loft([[-.13, .0145, .017], [-.08, .017, .0195], [0, .0185, .021], [.07, .017, .0195], [.12, .0155, .018]], { seg: 9 }), (x, y) => tint(0x3c2318, .85 + .3 * (Math.round(y * 90) & 1)), ['leather', 2, 26]);
  for (let i = 0; i < 9; i++) add(at(new THREE.TorusGeometry(.0185, .0022, 3, 7), 0, -.115 + i * .028, 0, R + .16), tint(gold, .9));
  if (second) { add(at(oval(.034, .034, .038), 0, -.17, 0), 0x6a665f, DENTED); add(at(box(.026, .034, .33), 0, .145, 0), 0x75716a, DENTED); for (const s of [1, -1]) { add(at(box(.034, .044, .03), 0, .145, s * .165), 0x5f5b55); add(at(box(.028, .03, .03), 0, .158, s * .13, s * .3), 0x6d6962); } }
  else {
    add(at(new THREE.CylinderGeometry(.043, .043, .026, 14).rotateZ(R), 0, -.172, 0), gold, DENTED); add(at(new THREE.CylinderGeometry(.034, .034, .034, 14).rotateZ(R), 0, -.172, 0), 0x6e5524); add(at(oval(.013, .014, .013), 0, -.222, 0), gold);
    for (const s of [1, -1]) { glow(at(box(.004, .042, .008), s * .0178, -.172, 0)); glow(at(box(.004, .008, .03), s * .0178, -.166, 0)); }
    // The swept guard: straight arms like a cross, and rapier bars curling round the hand.
    add(at(box(.026, .024, .3), 0, .143, 0), gold, DENTED); for (const s of [1, -1]) { add(at(oval(.017, .019, .021), 0, .143, s * .158), gold); add(at(oval(.007, .008, .01), 0, .143, s * .182), 0xe0c070); }
    const bar = (pts, r = .0062) => add(strand(pts, r, .25, 12, 5), (x, y) => tint(gold, .8 + .35 * smooth(y, -.1, .15)));
    bar([[0, .14, .11], [.012, .07, .115], [.008, -.02, .1], [0, -.11, .072], [0, -.158, .035]]);       // knuckle bow
    for (const s of [1, -1]) { bar([[0, .15, s * .05], [.055, .19, s * .075], [.078, .175, s * .02], [.07, .15, 0]]); bar([[0, .15, s * .05], [-.055, .19, s * .075], [-.078, .175, s * .02], [-.07, .15, 0]]); bar([[s * .07, .155, .02], [s * .06, .1, .055], [s * .026, .045, .09], [.01, .01, .106]], .005); }
    add(at(new THREE.TorusGeometry(.03, .0055, 5, 12), .046, .158, 0, 0, R), gold); add(at(new THREE.TorusGeometry(.03, .0055, 5, 12), -.046, .158, 0, 0, R), gold);
  }
  add(at(box(.028, .05, .062), 0, .172, 0), second ? 0x6a665f : gold, DENTED);
  const m = prop(list); m.material.userData.uGlow.value.set(1, 1, 1).multiplyScalar(second ? 0 : 1.6); return m;
}

// ----- The helm: a great helm somebody has tried very hard to break. Its own middle is the middle of his head -----
function makeKingHelm() {
  const list = [], add = (g, c, p) => list.push(dress(g, c, p)), iron = worn(0x8b8d92, { mudTop: -9, blood: .8 }), brass = 0x9c7a34;
  const dent = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), hit = (cx, cy, cz, r, deep) => { const d = Math.hypot(x - cx, y - cy, z - cz); return deep * Math.max(0, 1 - d / r) ** 1.3; }, k = hit(.1, .09, .07, .085, .3) + hit(-.09, -.05, .1, .055, .16) + hit(-.04, .12, -.1, .08, .22) + hit(.09, -.07, -.09, .06, .18); p.setXYZ(i, x * (1 - k), y - k * .02, z * (1 - k)); } g.computeVertexNormals(); return g; };
  add(dent(loft([[-.165, .1, .128, .012], [-.15, .112, .137, .012], [-.1, .117, .139, .008], [-.03, .119, .14, .004], [.02, .121, .142, 0], [.06, .119, .139, 0], [.1, .108, .126, -.002], [.128, .085, .1, -.004], [.142, .05, .06, -.004], [.146, .012, .014, -.004]], { seg: 28, sub: 2, square: .08 })), iron, ['plate', 1, 7]);
  add(dent(loft([[-.17, .104, .133, .012], [-.15, .117, .143, .012], [-.143, .116, .142, .012]], { seg: 28, sub: 1 })), 0x5c5d62); add(dent(loft([[.028, .1255, .1465, 0], [.05, .1265, .1475, 0], [.062, .1235, .1445, 0]], { seg: 28, sub: 1, square: .06 })), brass, ['plate', 3, 0]);
  add(at(oval(.098, .0025, .126), 0, -.1705, .012), 0x3a2416); add(at(oval(.088, .003, .115), 0, -.1716, .012), 0x070504);      // its open end: a leather lining, and then only dark
  // A cross of brass over the face, the slits for the eyes, and breathing holes cut like small crosses.
  const face = (x, y) => .004 + .1415 * Math.sqrt(Math.max(0, 1 - (x / .12) ** 2)) * (1 - .1 * smooth(-y, .06, .17));
  add(laid(-.0135, .0135, -.158, .03, 1, 8, (x, y) => face(x, y) + .0035), brass, ['plate', 1, 4]); for (const s of [1, -1]) { add(laid(s > 0 ? .0135 : -.1, s > 0 ? .1 : -.0135, -.0035, .009, 8, 1, (x, y) => face(x, y) + .0035), brass); add(laid(s > 0 ? .0135 : -.1, s > 0 ? .1 : -.0135, -.031, -.021, 8, 1, (x, y) => face(x, y) + .003), brass); add(laid(s > 0 ? .0135 : -.094, s > 0 ? .094 : -.0135, -.0205, -.0045, 8, 1, (x, y) => face(x, y) + .0022), 0x050405);
    for (const [x, y] of [[.032, -.062], [.057, -.062], [.032, -.095], [.057, -.095], [.08, -.078], [.043, -.127]]) { add(laid(s * x - .0024, s * x + .0024, y - .011, y + .009, 1, 1, (a, b) => face(a, b) + .002), 0x060505); add(laid(s * x - .0075, s * x + .0075, y - .001, y + .0036, 2, 1, (a, b) => face(a, b) + .002), 0x060505); }
    for (let i = 0; i < 6; i++) add(at(oval(.0035, .0035, .003), s * (.022 + i * .015), .0145 - .001, face(s * (.022 + i * .015), 0) + .003), 0xc7b072); }
  // The brow is a crown, but dented: points bent, one gone, one hanging.
  for (let i = 0; i < 11; i++) { if (i === 3) continue; const a = (i / 11 - .5) * TURN + .285, h = [.062, .05, .058, 0, .03, .06, .064, .055, .036, .06, .052][i], lean = [.1, .5, -.1, 0, .9, .15, .05, -.35, 1.1, .1, .2][i], twist = [0, .3, -.2, 0, .7, 0, .1, -.6, .4, 0, 0][i], x = Math.sin(a) * .124, z = Math.cos(a) * .145;
    const g = new THREE.ConeGeometry(.0165, h, 4).scale(1, 1, .4).translate(0, h / 2, 0); for (const [gx, col] of [[g, brass], [new THREE.BoxGeometry(.03, .008, .008).translate(0, h * .42, 0), brass], [oval(.006, .006, .005).translate(0, h * .42, .004), i % 2 ? 0x7a1c16 : 0xc7b072]]) add(gx.rotateX(lean).rotateZ(twist).rotateY(a).translate(x, .058, z), col); }
  for (const [x0, y0, x1, y1] of [[-.07, .02, -.03, -.07], [.02, .1, .075, .035], [.05, -.04, .09, -.12], [-.09, -.03, -.055, -.13], [-.02, -.05, -.05, -.02]]) { const n = 5; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n, y = y0 + (y1 - y0) * (i + .5) / n; if (Math.abs(x) > .015) add(at(box(.0028, Math.hypot(x1 - x0, y1 - y0) / n + .002, .002), x, y, face(x, y) + .003, 0, 0, -Math.atan2(x1 - x0, y1 - y0)), 0xd4d8dc); } }
  return prop(list);
}

// ----- The man himself -----
const KW = .03;                                        // broader in the shoulders than other people
function makeKingBody() {
  detail = { seg: 20, sub: 1 };
  const rig = makeRig(KW), { part, hips, torso, chest, head, legs, arms, face, spine, skirt, armOf } = rig, steel = 0x98a0ac, gilt = 0xa67c30, skin = 0xc79a80, hair = 0x3b271a, cloth = 0xeae4d6, red = 0xa80f14, LEATHER = ['leather', 2, 8], MAIL = 0x47525a;
  // Mail over a quilted coat; in places the rings are ripped open and the quilting shows.
  const trunk = [[.86, .1, .085], [.93, .165, .12, -.005], [1.0, .16, .112], [1.08, .152, .104], [1.17, .168, .117], [1.27, .2, .137, .008], [1.36, .222, .133, .006], [1.43, .222, .108], [1.48, .165, .09, -.008], [1.52, .074, .068, -.008]];
  part(loft(trunk, { square: .15, seg: 16 }), worn(MAIL), spine, RINGS);
  part(loft([[1.44, .1, .088, -.01], [1.5, .078, .076, -.006], [1.55, .0645, .067, -.002], [1.6, .061, .064, .004]]), (x, y, z) => mixed(tint(skin, .72), 0x5a2018, .35 * blotch(x * 3, y * 3, z)), (x, y) => [chest, head, smooth(y, 1.51, 1.58)]);
  // A collar of mail, and over it a gorget: steel round his throat with a rolled gold rim, lower under the chin.
  part(loft([[1.43, .19, .13, -.01], [1.465, .165, .122, -.01], [1.49, .13, .106, -.008]], { gap: () => .02, wave: (a, y) => .03 * Math.sin(a * 5 + y * 40) }), worn(MAIL, { dark: .92 }), chest, RINGS);
  const tipped = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .024 * smooth(p.getZ(i), -.02, .1) * smooth(p.getY(i), 1.44, 1.52)); g.computeVertexNormals(); return g; };
  part(tipped(loft([[1.448, .156, .13, -.006], [1.462, .146, .124, -.006], [1.482, .118, .108, -.006], [1.505, .104, .1, -.005], [1.53, .102, .099, -.004], [1.54, .106, .103, -.004]], { gap: () => .004, sub: 1, seg: 24 })), worn(steel, { mudTop: -9, blood: .5 }), chest, DENTED);
  for (const [y, rx, rz, t] of [[1.54, .106, .103, .0052], [1.449, .157, .131, .0042]]) part(tipped(new THREE.TorusGeometry(1, t / .11, 4, 26).rotateX(R).scale(rx, .11, rz).translate(0, y, -.005)), worn(gilt, { mudTop: -9 }), chest, DENTED);
  // The surcoat: once white, once whole. The cross on it has faded to rust.
  const coat = [[1.0, .17, .124], [1.08, .164, .117], [1.17, .178, .128], [1.27, .21, .148, .008], [1.36, .228, .142, .006], [1.44, .19, .118, 0]], over = frontOf(coat, .15), linen = worn(cloth, { mudTop: .9, blood: .5 }), pale = (x, y, z) => linen(x, y, z).lerp(new THREE.Color(0x5c0a13), .95 * smooth(-z, .05, .08) * smooth(y, 1.1, 1.2));      // red from the cloak's dye high on the back, where the cloak lies on it
  part(loft(coat, { square: .15, sub: 2, wave: (a, y) => .022 * Math.sin(a * 6 + y * 30) * smooth(1.35 - y, 0, .2) }), pale, spine, ['linen', 9, 18]);
  const rust = (x, y, z) => mixed(red, 0x8d6a55, .85 * smooth(fleck(Math.round(x * 70), Math.round(y * 70), 1), .8, 1) + .3 * blotch(x * 2, y * 2, 0) * smooth(1.2 - y, 0, .2));
  { const s = 1, lift = (x, y) => over(x, y) + .006, flare = (x0, x1, y0, y1, nx, ny, wide) => { const g = laid(-1, 1, 0, 1, nx, ny, () => 0, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y] = wide(p.getX(i), p.getY(i)); p.setXYZ(i, x * s, y, lift(x, y) * s); } g.computeVertexNormals(); return g; }, arm = v => .026 + .026 * v * v;
    for (const [far, to] of [[1.418, .13], [1.055, -.23]]) part(flare(0, 0, 0, 0, 3, 7, (u, v) => [u * arm(v), 1.286 + (far - 1.286) * v]), rust, spine, ['linen', 2, 5]); for (const e of [1, -1]) part(flare(0, 0, 0, 0, 7, 3, (u, v) => [e * (.02 + .118 * (u + 1) / 2), 1.286 + (v * 2 - 1) * arm((u + 1) / 2)]), rust, spine, ['linen', 5, 2]);
    part(laid(-.185, .185, 1.418, 1.428, 8, 1, (x, y) => over(x, y) + .004, s), tint(gilt, .9), spine); }
  for (const [x, y, l, a] of [[-.09, 1.2, .13, .5], [.1, 1.14, .09, -.7], [.07, 1.36, .08, .9]]) { part(at(oval(.009, l / 2, .006), x, y, over(x, y) + .004, 0, 0, a), worn(MAIL, { dark: .55 }), spine, RINGS); for (const k of [-1, 1]) part(at(new THREE.TorusGeometry(.0062, .0017, 3, 7), x + k * .012, y - .02 * k, over(x, y) + .009, .4 * k, .6, 0), 0x9a9fa6, spine); }      // slashes, with loose rings hanging out
  const hemmed = (look, n) => (x, y, z, i) => { const c = look(x, y, z), k = Math.max(y > .37 && y < .42 ? 1 : 0, i % n === 0 || i % n === n - 1 ? .8 : 0); return k ? c.lerp(tint(gilt, .75 + .4 * fleck(x * 9, y * 9, z)), k * .85) : c; };
  const gore = folds(8, 1.02, .3, .09);
  part(loft([[.6, .222, .185, -.012], [.74, .208, .165, -.012], [.92, .184, .137, -.008], [1.03, .16, .114]], { gap: () => .12, wave: folds(9, 1.0, .6, .03) }), worn(MAIL, { mudTop: .8 }), skirt(.9, 1.0), RINGS);
  part(loft([[.3, .262, .23, -.012], [.385, .254, .22, -.012], [.41, .252, .217, -.012], [.5, .244, .205, -.012], [.72, .222, .177, -.012], [.92, .194, .147, -.008], [1.04, .167, .121]], { gap: () => .22, wave: gore, seg: 34, sub: 2 }), hemmed(worn(cloth, { mudTop: .8, blood: .7 }), 35), skirt(.94, 1.0), RAGS(1.04, .3));
  // Belts: a sword belt that has slipped, and a chain with a hook at his right hip. (He will find a use for it.)
  part(loft([[1.005, .174, .128], [1.05, .17, .124]], { square: .15, sub: 1 }), 0x4b2f1f, spine, LEATHER); part(at(box(.064, .054, .014), 0, 1.028, .13), 0x9c7a34, hips); part(at(box(.034, .03, .016), 0, 1.028, .132), 0x2a1a12, hips); part(at(box(.032, .2, .009), .05, .93, .148, -.12, 0, .07), 0x4b2f1f, hips);
  part(loft([[.9, .198, .152, -.006], [.935, .195, .149, -.006]], { sub: 1 }).rotateZ(.12).translate(0, .0, 0), 0x3a2418, hips, LEATHER);
  for (let i = 0; i < 13; i++) { const a = -.2 - i * .2; part(at(new THREE.TorusGeometry(.0145, .0042, 3, 6), -.2 - .018 * Math.sin(i), .945 - .11 * Math.sin(i / 12 * Math.PI), .06 - i * .012, i % 2 ? R : .3, a, 0), tint(0x54575d, 1 + .2 * (i % 2)), hips); } part(strand([[-.215, .93, .07], [-.225, .84, .075], [-.225, .8, .105], [-.222, .83, .125]], .009, .7, 8, 5), 0x6a6e75, hips);
  part(at(box(.05, .62, .02), .235, .66, -.1, .3, 0, .1), worn(0x33231a, { blood: 0 }), hips, LEATHER); part(at(box(.056, .05, .026), .207, .955, -.01, .3, 0, .1), 0x9c7a34, hips); part(at(box(.054, .07, .026), .266, .37, -.19, .3, 0, .1), 0x9c7a34, hips);
  // Legs: mail, dented knees, greaves, and pointed iron shoes.
  legs.forEach((leg, i) => {
    const s = i ? 1 : -1, x = s * .095, w = (px, y) => y > .7 ? [leg.hip, hips, smooth(y, .85, .99)] : [leg.knee, leg.hip, smooth(y, .44, .57)], ankle = (px, y) => [leg.foot, leg.knee, smooth(y, .07, .14)];
    part(loft([[.3, .066, .078, -.02, x], [.44, .062, .066, -.004, x], [.5, .066, .072, .006, x], [.58, .066, .072, .004, x], [.68, .08, .088, 0, x], [.78, .088, .094, 0, x], [.88, .092, .098, -.004, x * .97], [.95, .076, .086, -.008, x * .85]], { seg: 20 }), worn(MAIL, { mudTop: .7 }), w, RINGS);
    part(loft([[.08, .056, .064, -.004, x], [.12, .057, .062, -.006, x], [.2, .065, .078, -.014, x], [.31, .078, .092, -.022, x], [.4, .076, .086, -.012, x], [.45, .079, .086, -.004, x]], { seg: 22 }), worn(steel, { mudTop: .5 }), ankle, DENTED);
    for (const y of [.17, .36]) part(loft([[y, .076 + (y - .17) * .06, .09 + (y - .17) * .04, -.016, x], [y + .018, .077 + (y - .17) * .06, .091 + (y - .17) * .04, -.016, x]], { sub: 1, seg: 18 }), 0x3a2418, leg.knee, LEATHER);
    part(loft([[.435, .07, .078, .01, x], [.47, .083, .096, .018, x], [.51, .084, .099, .022, x], [.55, .078, .09, .016, x], [.585, .068, .078, .008, x]], { seg: 20 }), worn(steel, { mudTop: .5, dark: 1.08 }), leg.knee, DENTED); part(at(oval(.05, .036, .012), x + s * .082, .505, .0, 0, R * s * .9), worn(steel), leg.knee, DENTED);
    if (i) part(loft([[.62, .092, .104, .006, x], [.72, .1, .112, .006, x], [.8, .101, .112, .006, x]], { gap: () => 1.2, seg: 16 }), worn(steel), leg.hip, DENTED);
    part(footShape(x + s * .006).scale(1, 1, 1), worn(0x4e5057, { mudTop: .4 }), leg.foot, LEATHER);
    for (let k = 0; k < 5; k++) part(at(loft([[-.012, .0515 - k * .0035, .052 - k * .0065], [.026, .049 - k * .004, .049 - k * .007]], { sub: 1, seg: 12 }).rotateX(R - .12), x + s * .006, .061 - k * .006, .04 + k * .032), worn(steel, { mudTop: .25 }), leg.foot);
    part(at(new THREE.ConeGeometry(.026, .05, 6).rotateX(R), x + s * .006, .034, .222), worn(steel, { mudTop: .25 }), leg.foot); part(at(box(.092, .016, .22), x + s * .006, .008, .07), 0x15100e, leg.foot);
  });
  // Arms: mail sleeves; the right in full plate, the left stripped, bandaged and bled through.
  arms.forEach((arm, i) => {
    const s = i ? 1 : -1, o = x => s * (x + KW);
    part(loft([[.85, .033, .039, .012, o(.252)], [.93, .042, .048, .008, o(.248)], [1.03, .055, .059, .002, o(.242)], [1.12, .053, .057, -.006, o(.24)], [1.21, .06, .067, 0, o(.229)], [1.31, .065, .073, 0, o(.218)], [1.4, .077, .083, 0, o(.203)], [1.46, .06, .067, -.004, o(.18)], [1.49, .014, .024, -.004, o(.16)]], { seg: 20 }), worn(MAIL), armOf(i), RINGS);
    shoulderPlates(rig, i, o, steel, gilt);
    if (!i) {                                          // sword arm
      part(loft([[1.065, .06, .066, -.002, o(.243)], [1.1, .069, .076, -.004, o(.241)], [1.14, .071, .078, -.004, o(.239)], [1.175, .061, .067, -.002, o(.235)]], { seg: 18 }), worn(steel), (x, y) => [arm.elbow, arm.shoulder, .5], DENTED); part(at(oval(.044, .034, .014), o(.306), 1.12, 0, 0, R * .9 * s), worn(steel), arm.elbow, DENTED);
      part(loft([[.875, .042, .049, .011, o(.251)], [.93, .052, .057, .008, o(.248)], [1.0, .062, .066, .004, o(.245)], [1.05, .064, .067, .002, o(.243)]], { seg: 18 }), worn(steel, { dark: 1.05 }), arm.elbow, DENTED); for (const y of [.9, 1.035]) part(loft([[y - .006, .054 + (y - .9) * .09, .06 + (y - .9) * .07, .007, o(.248)], [y + .006, .056 + (y - .9) * .09, .062 + (y - .9) * .07, .007, o(.248)]], { sub: 1, seg: 16 }), 0x8a6c30, arm.elbow);
    } else {
      const wrap = (x, y, z) => mixed(tint(0xb5a88c, .8 + .25 * (Math.round(y * 74 + z * 14) & 1)), 0x5e130e, 1.25 * smooth(blotch(x * 2.2 + 1, y * 1.6, z * 2.4), .45, .85));
      part(loft([[.862, .04, .047, .011, o(.251)], [.9, .046, .051, .009, o(.249)], [.95, .05, .054, .006, o(.247)], [1.0, .057, .06, .004, o(.245)], [1.06, .06, .063, .001, o(.243)]], { seg: 14, sub: 2, wave: (a, y) => .05 * Math.sin(y * 260 + a * 1.3) }), wrap, arm.elbow, ['linen', 5, 26]);
      part(strand([[o(.3), .955, .02], [o(.33), .9, .03], [o(.315), .84, .045], [o(.335), .79, .03]], .009, .5, 8, 4), wrap, arm.elbow); part(strand([[o(.29), .9, -.03], [o(.315), .85, -.05], [o(.3), .8, -.06]], .007, .5, 6, 4), 0xa89a7e, arm.elbow);
    }
    handParts(rig, i, 0x3a2a20, 1.18, .252 + KW);
    if (!i) { part(loft([[.795, .03, .054, .016, o(.252)], [.84, .031, .049, .014, o(.252)], [.872, .042, .052, .012, o(.252)], [.9, .054, .062, .01, o(.251)]], { sub: 1, seg: 14 }), worn(steel), arm.wrist, DENTED); [[-.012], [.007], [.026], [.044]].forEach(([z]) => { part(at(box(.022, .026, .019), o(.262), .77, z), worn(steel), arm.fingers); part(at(box(.02, .022, .017), o(.26), .737, z), worn(steel), arm.tips); }); }
  });
  // Broken arrows nobody has had time to pull out.
  const arrow = (x, y, z, rx, rz, bone, long = .11) => { const g = [[new THREE.CylinderGeometry(.0052, .0052, long, 5).translate(0, long / 2, 0), 0x8a6a42], [new THREE.ConeGeometry(.0065, .026, 4).translate(.002, long + .01, 0).rotateZ(.06), 0xc9a878], [new THREE.TorusGeometry(.011, .006, 4, 8).rotateX(R), 0x4c0f0b]]; for (const [q, c] of g) part(q.rotateZ(rz).rotateX(rx).translate(x, y, z), c, bone); };
  arrow(.262, 1.4, .078, 1.1, -.3, arms[1].shoulder, .13); arrow(.13, 1.375, -.12, -1.25, -.25, chest, .15); arrow(-.05, 1.2, -.122, -1.5, .2, torso, .08); arrow(-.13, .76, .085, 1.35, .15, legs[0].hip, .1); arrow(.075, 1.17, .124, 1.35, -.35, torso, .06);
  furMantle(rig); kingFace(rig, skin, hair);
  const model = rig.finish(), u = model.userData; model.scale.setScalar(KING_SIZE); u.size = KING_SIZE;
  u.sword = makeKingSword(); arms[0].wrist.add(u.sword); u.sword2 = makeKingSword(true); u.sword2.visible = false; arms[1].wrist.add(u.sword2); u.helm = makeKingHelm(); u.helm.position.set(0, .135, -.006); head.add(u.helm); u.crown = rig.crown; u.crown.visible = false; head.add(u.crown);
  u.cloak = new Cloth({ cols: 15, rows: 15, width: .56, length: 1.36, flare: 2.0, scale: KING_SIZE, rag: 'royal', color: (a, v) => mixed(tint(0x6e0c16, 1 - .3 * v + .3 * Math.sin(a * 31)), 0x2b1c16, smooth(v, .6, 1.05) * .85),
    hold: (x, out) => { const a = (x - .5) * 2.5; return boneAt(u.chest, Math.sin(a) * .245, .275 - .02 * a * a, -.02 - .132 * Math.cos(a) + .018 * Math.cos(a * 9), out); }, bodies: () => bodyCapsules(u, KING_SIZE, 1.22) });
  return model;
}
// Hair: broad flat locks, each with a ridge, that lie over one another like shingles. They part a little left of the middle, sweep back over the ears and curl out at the nape.
const HAIRS = ['hair', 2, 2], DARK = new THREE.Color(0x150d0b), EARTH = new THREE.Color(0x38231a), SHINE = new THREE.Color(0xa97c53), TIPS = new THREE.Color(0x5c3d2a), CLOT = new THREE.Color(0x5a120d);
function lockOf(points, width, { thick = .3, shade = 1, blood = 0, n = 6, root = .55, band = .42, glow = 1 } = {}) {
  band += between(-.08, .09); const curve = new THREE.CatmullRomCurve3(points), pos = [], col = [], uv = [], idx = [], p = V(0, 0, 0), t = V(0, 0, 0), out = V(0, 0, 0), side = V(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const k = i / n; curve.getPoint(k, p); curve.getTangent(k, t); out.set(p.x, p.y - Math.min(p.y, 1.735), p.z + .012).normalize(); side.crossVectors(t, out).normalize(); out.crossVectors(side, t).normalize();
    const w = width * (k < .35 ? root + (1 - root) * smooth(k, 0, .35) : (1 - ((k - .35) / .65) ** 1.7) * .97 + .03);
    [[-1, -.12, .62], [0, thick, 1.12], [1, -.12, .7], [0, -.35, .5]].forEach(([s, h, l], j) => {
      pos.push(p.x + side.x * w * s + out.x * w * h, p.y + side.y * w * s + out.y * w * h, p.z + side.z * w * s + out.z * w * h);
      c.copy(DARK).lerp(EARTH, smooth(k, .02, .3)).lerp(TIPS, smooth(k, .6, 1)); if (j < 3) c.lerp(SHINE, glow * (j === 1 ? .9 : .35) * Math.exp(-(((k - band) / .13) ** 2))); if (blood) c.lerp(CLOT, blood * smooth(k, .25, .7)); c.multiplyScalar(l * shade); col.push(c.r, c.g, c.b); uv.push(j / 3, k);
    });
    if (i) for (let j = 0; j < 4; j++) { const a = i * 4 - 4 + j, b = i * 4 - 4 + (j + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.paint = (x, y, z, i) => new THREE.Color(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); return g;
}
function kingHair(rig, surface) {
  const { part, head, chest } = rig, crown = [], low = (x, y) => [head, chest, .3 * (1 - smooth(y, 1.55, 1.63))], put = g => part(g, g.userData.paint, low, HAIRS), top = g => crown.push(dress(g, g.userData.paint, HAIRS));
  // Where hair may lie: a = way round the head (0 the face, + his left), y = height, l = how far off the skin.
  const R0 = [[1.54, .066, .062, -.022], [1.6, .066, .074, -.016], [1.65, .073, .088, -.004], [1.7, .078, .094, 0], [1.735, .08, .098, -.006], [1.77, .075, .092, -.01], [1.797, .055, .069, -.014], [1.813, .002, .002, -.016]];
  const on = (a, y, l) => { let k = 0; while (k < 6 && y > R0[k + 1][0]) k++; const A = R0[k], B = R0[k + 1], f = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), m = i => A[i] + (B[i] - A[i]) * f; return V(Math.sin(a) * (m(1) + l), y, m(3) + Math.cos(a) * (m(2) + l)); };
  const over = (x, z, l) => { const q = Math.min(1, Math.hypot(x / .081, (z + .01) / .097)); return V(x, 1.735 + .079 * Math.sqrt(1 - q * q) + l, z); };      // from above
  const shade = () => .84 + .32 * rand();
  // Close to the head: always there, also under the helm.
  const cap = (x, y, z) => mixed(0x150d0b, 0x2e1c14, .8 * smooth(y, 1.6, 1.79) * (.5 + .5 * fleck(Math.round(x * 90), 1, Math.round(z * 90))));
  part(shell(surface, (x, y, z) => y > (z > .045 ? 1.758 + .9 * Math.max(0, .03 - Math.abs(x + .005)) * .2 : z > .012 ? 1.728 : z > -.012 ? 1.708 : 1.585), (x, y) => .005 + .006 * smooth(y, 1.7, 1.8)), cap, head, HAIRS);
  aside(77, () => {
    for (let i = 0; i < 15; i++) {                     // the nape, two layers: down, and out over the collar
      const under = i < 8, a = Math.PI + ((under ? (i + .5) / 8 : (i - 8 + .5) / 7) - .5) * 2.7 + between(-.06, .06), e = a + (a > Math.PI ? 1 : -1) * between(.02, .14), y1 = (under ? [1.572, 1.553, 1.582, 1.558, 1.57, 1.551, 1.585, 1.56][i] : [1.606, 1.584, 1.618, 1.59, 1.612, 1.582, 1.604][i - 8]) + between(-.003, .003);
      put(lockOf([on(a, 1.745, .008), on(a, 1.69, under ? .013 : .02), on(e, 1.625, under ? .009 : .019), on(e, y1 + .015, under ? .013 : .023), on(e + (e - a) * .7, y1, under ? .036 : .049)], under ? .0225 : .024, { shade: shade() * (under ? .7 : .95), band: .34, glow: under ? .25 : .7 }));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {      // the sides: from the temple back over the ear
      const k = i / 6, y0 = 1.775 - .03 * k, a0 = .78 + .22 * k + between(-.03, .03), a1 = 1.95 + .32 * k, y1 = 1.69 - .078 * k + between(-.008, .008), burnt = s > 0 && (i === 3 || i === 5);
      put(lockOf([on(s * a0, y0, .004), on(s * (a0 + .32), y0 - .012 - .012 * k, .015), on(s * (a0 + .78), (y0 + y1) / 2 + .004, .02), on(s * (a1 - .1), y1 + .012, .02), on(s * (a1 + .12), y1 - .012, .029)], .0165, { shade: shade(), blood: burnt ? .85 : 0, glow: burnt ? .2 : .85, band: .4 }));
    }
  });
  const P = .02;                                       // the parting
  aside(78, () => {
    for (let i = 0; i < 9; i++) {                      // back of the crown, long ones first
      const a = Math.PI + ((i + .5) / 9 - .5) * 2.9 + between(-.05, .05), r = i % 2; top(lockOf([over(P * .6 + Math.sin(a) * .012, -.01 + Math.cos(a) * .02, .008), over(Math.sin(a) * .045, -.012 + Math.cos(a) * .055, .02), on(a, 1.765, .021), on(a, 1.725, .024), on(a + between(-.12, .12), [1.668, 1.7, 1.652, 1.688, 1.66, 1.697, 1.65, 1.692, 1.67][i], .026)], .0255, { shade: shade(), band: .44 }));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {      // from the parting to both sides, more of it to his right
      const k = i / 5, z = .062 - .085 * k, x1 = s < 0 ? -.05 : .058, a = s * (.72 + 1.0 * k), lift = s < 0 ? .026 : .017, y1 = 1.725 - .02 * k + between(-.006, .006);
      top(lockOf([over(P + s * .003, z, .007), over(P + s * .02, z - .004, lift), over(x1, z - .014, lift), on(a + s * .12, 1.765, .022), on(a + s * .42, y1, .024)], .0195, { shade: shade(), blood: s > 0 && i === 2 ? .8 : 0, band: .46 }));
    }
    for (let i = 0; i < 7; i++) {                      // the front: rises from the brow and is thrown back
      const a = -.72 + i * .2, x = Math.sin(a) * .07, dx = x < P ? -1 : 1, z = Math.cos(a) * .08 - .006; top(lockOf([on(a, 1.768, .001), V(x * 1.02 + dx * .004, 1.806, z + .011), V(x * 1.0 + dx * .016, 1.834 - Math.abs(x) * .18, z - .022), V(x * .95 + dx * .03, 1.829 - Math.abs(x + dx * .02) * .2, z - .062), over(clamp(x * .8 + dx * .034, -.07, .07), z - .095, .012)], .0175, { shade: shade(), root: .7, band: .36 }));
    }
    // What will not stay back: two over the blind side, a short one over the other brow.
    for (const [pts, w] of [[[over(.006, .058, .012), V(-.008, 1.81, .097), V(-.03, 1.782, .117), V(-.045, 1.742, .11), V(-.047, 1.7, .096)], .0165], [[over(-.004, .05, .012), V(-.032, 1.806, .09), V(-.057, 1.775, .098), V(-.073, 1.728, .082), V(-.073, 1.668, .066)], .0165], [[over(.004, .062, .01), V(.002, 1.803, .1), V(-.009, 1.78, .113), V(-.02, 1.752, .11), V(-.022, 1.728, .104)], .0095], [[over(.024, .058, .01), V(.036, 1.806, .093), V(.05, 1.78, .1), V(.062, 1.742, .086), V(.066, 1.712, .076)], .013]]) top(lockOf(pts, w, { shade: 1.02, thick: .26, band: .34, root: .8 }));
  }); rig.crown = prop(crown); rig.crown.position.y = -1.56;
}
// Shoulders of fluted steel, lame under lame, a guard standing up beside the neck. The left one was hit by something very big.
function shoulderPlates({ part, chest, arms }, i, o, steel, gilt) {
  const s = i ? 1 : -1, arm = arms[i], iron = worn(steel, { dark: i ? .94 : 1.08, blood: i ? .9 : .5 }), brass = worn(gilt, { blood: .4 }), low = () => [arm.shoulder], top = x => [arm.shoulder, chest, .5 * (1 - smooth(Math.abs(x), .19, .3))];
  const place = (g, y, k = 0) => g.rotateX(k).rotateZ(-s * (.42 + (i ? .1 : 0))).translate(o(.21), y, -.002);
  const flute = n => (a, y) => { const f = Math.abs(Math.sin(a * n / 2)); return .1 * (f - .6) * smooth(.056 - y, 0, .03); };
  const beat = g => { if (!i) return g; const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), d = Math.max(0, 1 - Math.hypot(x - .085, y - .03, z - .06) / .075) ** 1.2, e = Math.max(0, 1 - Math.hypot(x - .05, y - .03, z + .08) / .06); p.setXYZ(k, x * (1 - .42 * d - .25 * e), y - .018 * d, z * (1 - .4 * d - .3 * e)); } g.computeVertexNormals(); return g; };
  // The lames that slide over one another down the arm; on the left two are gone and one hangs loose.
  for (const [y, k, tilt] of i ? [[1.352, 1.02, .3]] : [[1.268, .9, 0], [1.31, .97, .02], [1.352, 1.05, 0]]) {
    const mk = (r, sub = 1) => loft(r.map(a => [a[0], a[1] * k, a[2] * k]), { sub, seg: 20, wave: (a, h) => .02 * Math.abs(Math.sin(a * 4)) }).rotateZ(-s * .16 + tilt * s).rotateX(tilt * .6).translate(o(.226 - (y - 1.3) * .1), y, 0);
    part(mk([[-.032, .095, .104], [-.012, .091, .1], [.03, .077, .087]]), iron, arm.shoulder, DENTED); part(mk([[-.036, .0965, .1055], [-.027, .0965, .1055]]), tint(gilt, .85), arm.shoulder, DENTED);
  }
  // The great plate: flat on top, flaring outward, with ridges beaten into it.
  part(place(beat(loft([[-.052, .124, .137], [-.036, .115, .128], [-.01, .111, .122], [.018, .101, .111], [.04, .08, .087], [.052, .046, .05], [.056, .008, .008]], { seg: 32, sub: 1, wave: flute(8) })), 1.424), iron, top, DENTED);
  part(place(beat(new THREE.TorusGeometry(1, .05, 4, 26).rotateX(R).scale(.124, .13, .137).translate(0, -.052, 0)), 1.424), brass, top, DENTED);
  for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * TURN; if (i && (k === 1 || k === 2)) continue; part(place(oval(.0062, .0062, .0062).translate(Math.cos(a) * .117, -.032, Math.sin(a) * .13), 1.424), 0xc9a558, top); }
  // The guard beside the neck: a plate on edge, bent round the shoulder. On the left half of it has been cut away.
  const wall = (r, h0, h1, col, pat) => { const n = 9, g = new THREE.PlaneGeometry(1, 1, n, 2), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const u = p.getX(q) + .5, v = p.getY(q) + .5, a = (u - .5) * 2.1, cutOff = i ? smooth(u, .34, .52) * .62 : 0, high = (.082 * (1 - (2 * u - 1) ** 4 * .75)) * (1 - cutOff); p.setXYZ(q, o(.235) - s * (Math.cos(a) * (r + .012 * v)), 1.45 + h0 + (high - h0) * v * h1, Math.sin(a) * .125 - .012); } g.computeVertexNormals(); part(g, col, x => [chest, arm.shoulder, .3], pat); return p; };
  const edge = wall(.098, -.02, 1, iron, DENTED), rim = []; for (let q = 0; q <= 9; q++) rim.push([edge.getX(q), edge.getY(q), edge.getZ(q)]); part(strand(rim, .0055, 0, 14, 4), brass, () => [chest, arm.shoulder, .3], DENTED);
}
// Wolf's fur across his back and shoulders, burnt and wet, open in front: tufts that end in points.
function furMantle({ part, chest, arms }) {
  const coat = (x, y, z) => mixed(tint(0x2b231f, .8 + .5 * fleck(Math.round(x * 50), Math.round(y * 40), Math.round(z * 50))), 0x6b5a4a, .3 * smooth(fleck(Math.round(x * 80), 3, Math.round(z * 80)), .6, 1)), w = (x, y) => [chest, x < 0 ? arms[0].shoulder : arms[1].shoulder, .5 * smooth(Math.abs(x), .15, .32)];
  const rows = [[1.275, .29, .225, -.026], [1.37, .305, .212, -.018], [1.42, .285, .195, -.018], [1.46, .24, .17, -.018], [1.495, .17, .142, -.016], [1.52, .138, .126, -.014]], gap = y => 1.32 + .22 * smooth(y, 1.38, 1.52);
  part(loft(rows, { gap, seg: 26, sub: 1, wave: (a, y) => .035 * Math.sin(a * 13 + y * 60) }), coat, w, ['fur', 7, 16]);
  const at3 = (y, a) => { let k = 0; while (k < rows.length - 2 && y > rows[k + 1][0]) k++; const A = rows[k], B = rows[k + 1], t = (y - A[0]) / (B[0] - A[0]), f = j => A[j] + (B[j] - A[j]) * t; return V(Math.cos(a) * f(1), y, f(3) + Math.sin(a) * f(2)); };
  aside(83, () => { for (const [y, n, long, lift] of [[1.28, 25, .1, .2], [1.335, 21, .095, .3], [1.385, 21, .085, .4], [1.435, 19, .075, .55], [1.485, 16, .06, .8], [1.518, 15, .05, 2.6]]) for (let k = 0; k < n; k++) {
    const g0 = gap(y), a = R + g0 + (TURN - g0 * 2) * clamp((k + between(.1, .9)) / n, 0, 1), p = at3(y, a), out = V(Math.cos(a) * .8, 0, Math.sin(a)).normalize(), l = long * between(.7, 1.35), dir = out.multiplyScalar(lift).add(V(between(-.25, .25), lift > 2 ? 1.6 : -1, between(-.2, .2))).normalize();
    part(new THREE.CylinderGeometry(0, long * .24, l, 4, 1, true).translate(0, l * .36, 0).applyQuaternion(Q().setFromUnitVectors(UP, dir)).translate(p.x, p.y, p.z), coat, w, ['fur', 1, 14]);
  } });
}
// Eighteen years old, and it is all in his face: scars, a burnt cheek, one eye gone white, hair stiff with blood.
function kingFace(rig, skin, hair) {
  const { part, head, chest, face } = rig, skull = sculptHead({ jaw: .93, nose: .93, age: .3, fine: 4 }), p = skull.attributes.position, bump = (d, s) => Math.exp(-d * d / (2 * s * s));
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < .015) continue;
    x += .0055 * bump(x, .012) * bump(y - 1.672, .014) * smooth(z, .09, .105);                                                   // a nose broken and badly set
    const burn = burnt(x, y); z += burn * (.0032 * Math.sin(x * 420 + y * 160) * Math.sin(y * 390 - x * 90) - .0018); z -= .0045 * bump((x + .034) - (y - 1.69) * .28, .0032) * smooth(y, 1.62, 1.64) * (1 - smooth(y, 1.755, 1.775));      // the great scar, brow to jaw, across the dead eye
    p.setXYZ(i, x, y, z);
  }
  relight(skull); const surface = skull.clone(); surface.userData = skull.userData;
  const base = new THREE.Color(skin), PALE = new THREE.Color(0xbfa18a), LIT = new THREE.Color(0xe2c6ac), SHADE = new THREE.Color(0x6e4638), HOT = new THREE.Color(0x9a4a3a), SOOT = new THREE.Color(0x2e2019), BLOOD = new THREE.Color(0x64130d);
  const jawed = (x, y, z) => [head, face.jaw, smooth(1.6165 - y, 0, .005) * smooth(z, .0, .04)];
  part(skull, (x, y, z) => {
    const c = base.clone(), ax = Math.abs(x); if (z < .0) return c; c.lerp(PALE, .3 * smooth(z, .0, .05));
    c.lerp(LIT, .5 * bump(ax - .049, .011) * bump(y - 1.667, .006) + .35 * bump(ax, .005) * bump(y - 1.675, .022) + .3 * bump(ax, .012) * bump(y - 1.581, .006)); c.lerp(SHADE, .5 * bump(ax - .05 + (y - 1.632) * .5, .012) * bump(y - 1.634, .012) + .5 * smooth(1.585, 1.571, y) + .3 * bump(ax - .013, .004) * bump(y - 1.665, .02) + .35 * smooth(ax, .058, .07) * bump(y - 1.735, .02)); c.lerp(HOT, .1 * bump(ax - .04, .018) * bump(y - 1.652, .014)); const b = burnt(x, y); if (b > .05) c.lerp(mixed(0x8a3a2c, 0xc98870, fleck(Math.round(x * 210), Math.round(y * 230), 2)), b * .78);
    if (Math.abs(ax - .031) < .025 && Math.abs(y - 1.692) < .016) c.lerp(new THREE.Color(0x5a2a30), .55);                          // he has not slept
    if (z > .08 && ax < .024 && Math.abs(y - 1.6135) < .0085) c.lerp(new THREE.Color(0x8c3f38), .75);
    const scar = bump((x + .034) - (y - 1.69) * .28, .0042) * smooth(y, 1.61, 1.64) * (1 - smooth(y, 1.755, 1.775)); c.lerp(new THREE.Color(0xa8453c), .9 * scar);
    c.lerp(SOOT, .42 * smooth(blotch(x * 3 + 2, y * 3, 1), .6, .95)); c.lerp(BLOOD, .85 * smooth(y, 1.7, 1.76) * bump(x - .03, .012) + .7 * bump(x - .044, .007) * (1 - smooth(y, 1.7, 1.73)) * smooth(y, 1.6, 1.62)); return c;      // blood run down from the hair
  }, jawed);
  const faceZ = (x, y) => { let best = 9, z = .09; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .02) { const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2; if (d < best) { best = d; z = p.getZ(i); } } return z; };
  const cut = (pts, r, color, stitches = 0, bone = head) => { part(strand(pts.map(([x, y]) => [x, y, faceZ(x, y) - r * .35]), r, .5, 10, 4), color, bone); for (let i = 0; i < stitches; i++) { const t = (i + .7) / stitches * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, a = Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]); part(at(box(.0014, .011, .0022), x, y, faceZ(x, y) + .0008, 0, 0, a), 0x1c1210, bone); } };
  cut([[-.012, 1.768], [-.017, 1.745], [-.026, 1.715]], .0026, 0x9a3a32); cut([[-.037, 1.676], [-.043, 1.652], [-.05, 1.628]], .0026, 0x9a3a32, 4);      // above and below the eye
  cut([[.012, 1.74], [.03, 1.745], [.05, 1.738]], .0022, 0x7a221c, 3); cut([[-.014, 1.66], [.002, 1.668], [.016, 1.664]], .002, 0x8a2c25); cut([[.016, 1.622], [.0185, 1.61], [.016, 1.6]], .0019, 0x7a1e18); cut([[-.03, 1.597], [-.012, 1.588]], .002, 0x8a3a30, 2, face.jaw);
  for (const [k, s] of [[0, -1], [1, 1]]) {
    const e = s * .031, dead = !k;                     // his right eye saw the fire
    part(at(oval(.0152, .0085, .0085), e, 1.691, .082, 0, s * .2), dead ? 0xd8c4ba : 0xe8ded2, head); part(at(oval(.0072, .0076, .0038), e - s * .001, 1.691, .0892, 0, s * .12), dead ? 0xb9c8cc : 0x6f8ea0, face.eyes[k]); part(at(oval(.0038, .004, .0028), e - s * .001, 1.691, .0918, 0, s * .12), dead ? 0x93a5aa : 0x0a0708, face.eyes[k]); if (!dead) part(at(oval(.0014, .0014, .001), e + .002, 1.6935, .0945), 0xffffff, face.eyes[k]);
    for (const [bone, up] of [[face.lids[k], 1], [face.lows[k], -1]]) part(at(new THREE.SphereGeometry(1, 12, 4, 0, TURN, 0, R * .98).scale(.0172, .0112 * up, .0112), e, 1.691, .0818, 0, s * .2), tint(dead ? 0xb07060 : skin, up > 0 ? .74 : .66), bone);
    part(strand([[s * .0095, 1.7115, .1005], [s * .024, 1.7165, .0995], [s * .04, 1.7175, .0915], [s * .053, 1.711, .077]], .0056, .8, 8, 5), 0x2b1b14, face.brows[k], ['hair', 1, 1]);
{ const ear = tint(skin, dead ? .82 : .92), rim = [[.0815, 1.688, .012], [.0865, 1.703, .002], [.0885, 1.705, -.013], [.0885, 1.692, -.021], [.086, 1.676, -.017], [.082, 1.662, -.004]].map(([x, y, z]) => [s * x, y, z]);      // an ear: its bowl in shadow, a rim round it, a lobe
      part(at(oval(.006, .019, .013), s * .081, 1.684, -.005, -.15, s * .2), tint(skin, .6), head); part(strand(rim, .0042, .15, 9, 4), ear, head); part(at(oval(.0045, .0075, .006), s * .0825, 1.661, -.001), ear, head); part(at(oval(.004, .006, .0045), s * .082, 1.681, .008), ear, head); }
    part(strand([[0, 1.6175, .1015], [s * .009, 1.619, .1005], [s * .019, 1.6155, .094], [s * .025, 1.613, .087]], .0034, .7, 6, 4), 0x9a4a42, (x) => [head, face.lips[k], smooth(Math.abs(x), .006, .022)]); part(strand([[0, 1.6085, .1005], [s * .009, 1.6085, .0995], [s * .018, 1.611, .094], [s * .025, 1.613, .087]], .0038, .7, 6, 4), 0x8f423b, (x) => [face.jaw, face.lips[k], smooth(Math.abs(x), .01, .024) * .6]);
  }
  part(at(oval(.0205, .0125, .008), 0, 1.6125, .093), 0x1a0605, face.gape); part(at(box(.026, .0055, .004), 0, 1.6195, .0995), 0xd9cdb4, face.gape); part(at(box(.022, .0045, .004), 0, 1.6045, .0985), 0xc9bca2, face.gape);
  kingHair(rig, surface);
  // The beginning of a beard, which does not yet want to grow.
  for (let i = 0; i < 9; i++) { const x = (fleck(i, 1, 2) - .5) * .085, y = 1.575 + fleck(i, 5, 1) * .024 + Math.abs(x) * .35; part(at(box(.0016, .0055, .002), x, y, faceZ(x, y) + .0006, .3, 0, x * 6), tint(hair, 1.15), face.jaw); }
}
const burnt = (x, y) => smooth(x, .02, .05) * (1 - smooth(Math.abs(y - 1.65), .03, .062));      // how burnt his left cheek is here
