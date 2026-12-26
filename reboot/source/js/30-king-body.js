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
  const rig = makeRig(KW), { part, hips, torso, chest, head, legs, arms, face, spine, skirt, armOf } = rig, steel = 0x868a92, skin = 0xc79a80, hair = 0x3b271a, cloth = 0xcfc4aa, red = 0x7e2018, LEATHER = ['leather', 2, 8], MAIL = 0x6f757e;
  // Mail over a quilted coat; in places the rings are ripped open and the quilting shows.
  const trunk = [[.86, .1, .085], [.93, .165, .12, -.005], [1.0, .16, .112], [1.08, .152, .104], [1.17, .168, .117], [1.27, .2, .137, .008], [1.36, .222, .133, .006], [1.43, .222, .108], [1.48, .165, .09, -.008], [1.52, .074, .068, -.008]];
  part(loft(trunk, { square: .15, seg: 16 }), worn(MAIL), spine, RINGS);
  part(loft([[1.44, .1, .088, -.01], [1.5, .078, .076, -.006], [1.55, .0645, .067, -.002], [1.6, .061, .064, .004]]), (x, y, z) => mixed(tint(skin, .72), 0x5a2018, .35 * blotch(x * 3, y * 3, z)), (x, y) => [chest, head, smooth(y, 1.51, 1.58)]);
  // The mail hood lies pushed back round his neck, with a torn edge.
  part(loft([[1.44, .2, .135, -.012], [1.475, .182, .13, -.014], [1.51, .135, .115, -.02], [1.54, .104, .1, -.026], [1.55, .09, .09, -.026], [1.535, .076, .078, -.02]], { gap: () => .12, wave: (a, y) => .07 * Math.sin(a * 5 + y * 40) }), worn(MAIL, { dark: .92 }), chest, RINGS); part(at(oval(.11, .05, .06), 0, 1.49, -.12, .4), worn(MAIL, { dark: .8 }), chest, RINGS);
  // The surcoat: once white, once whole. The cross on it has faded to rust.
  const coat = [[1.0, .17, .124], [1.08, .164, .117], [1.17, .178, .128], [1.27, .21, .148, .008], [1.36, .228, .142, .006], [1.44, .19, .118, 0]], over = frontOf(coat, .15), pale = worn(cloth, { mudTop: .9, blood: .85 });
  part(loft(coat, { square: .15, sub: 2, wave: (a, y) => .022 * Math.sin(a * 6 + y * 30) * smooth(1.35 - y, 0, .2) }), pale, spine, ['linen', 9, 18]);
  const rust = (x, y, z) => mixed(red, cloth, .1 + .55 * smooth(fleck(Math.round(x * 90), Math.round(y * 90), 1), .55, 1) + .25 * blotch(x * 2, y * 2, 0));
  for (const s of [1, -1]) { const lift = (x, y) => (s > 0 ? over(x, y) : 2 * .003 - over(x, y) * -1) + .006; part(laid(-.034, .034, 1.03, 1.405, 4, 14, lift, s), rust, spine, ['linen', 2, 5]); part(laid(-.125, .125, 1.255, 1.318, 12, 3, lift, s), rust, spine, ['linen', 5, 2]); for (const [a, b, c, d] of [[-.052, .052, 1.395, 1.41], [-.052, .052, 1.025, 1.04]]) part(laid(a, b, c, d, 6, 1, lift, s), rust, spine); for (const e of [-.125, .115]) part(laid(e, e + .01, 1.235, 1.338, 1, 4, lift, s), rust, spine); }
  for (const [x, y, l, a] of [[-.09, 1.2, .13, .5], [.1, 1.14, .09, -.7], [.07, 1.36, .08, .9]]) { part(at(oval(.009, l / 2, .006), x, y, over(x, y) + .004, 0, 0, a), worn(MAIL, { dark: .55 }), spine, RINGS); for (const k of [-1, 1]) part(at(new THREE.TorusGeometry(.0062, .0017, 3, 7), x + k * .012, y - .02 * k, over(x, y) + .009, .4 * k, .6, 0), 0x9a9fa6, spine); }      // slashes, with loose rings hanging out
  const gore = folds(8, 1.02, .3, .09);
  part(loft([[.6, .222, .185, -.012], [.74, .208, .165, -.012], [.92, .184, .137, -.008], [1.03, .16, .114]], { gap: () => .12, wave: folds(9, 1.0, .6, .03) }), worn(MAIL, { mudTop: .8 }), skirt(.9, 1.0), RINGS);
  part(loft([[.3, .262, .23, -.012], [.5, .244, .205, -.012], [.72, .222, .177, -.012], [.92, .194, .147, -.008], [1.04, .167, .121]], { gap: () => .22, wave: gore, seg: 34, sub: 2 }), worn(cloth, { mudTop: 1.0, blood: .9 }), skirt(.94, 1.0), RAGS(1.04, .3));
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
    const lames = i ? [[1.375, 1.04, .15], [1.42, 1.1, .05]] : [[1.29, .94, 0], [1.33, 1, .03], [1.375, 1.08, -.02], [1.42, 1.16, .04]];
    for (const [y, k, tilt] of lames) part(loft([[y - .03, .086 * k, .096 * k, 0, 0], [y - .005, .088 * k, .097 * k, 0, 0], [y + .03, .076 * k, .086 * k, 0, 0]].map(r => [r[0] - y, ...r.slice(1)]), { sub: 1, seg: 20 }).rotateZ(tilt * s).rotateX(tilt).translate(o(.216 - (y - 1.3) * .07), y, 0), worn(steel, { dark: .95 + .1 * (k > 1.05) }), arm.shoulder, DENTED);
    part(at(loft([[-.02, .108, .116], [.01, .106, .113], [.036, .086, .09], [.055, .05, .052], [.062, .01, .01]], { seg: 22 }), o(.212), 1.432, 0, i ? .12 : 0, 0, -s * .38), worn(steel, { dark: 1.08 }), arm.shoulder, DENTED);
    part(at(new THREE.TorusGeometry(.104, .006, 3, 18), o(.217), 1.418, 0, R, s * .38, 0), 0x8a6c30, arm.shoulder);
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
  kingFace(rig, skin, hair);
  const model = rig.finish(), u = model.userData; model.scale.setScalar(KING_SIZE); u.size = KING_SIZE;
  u.sword = makeKingSword(); arms[0].wrist.add(u.sword); u.sword2 = makeKingSword(true); u.sword2.visible = false; arms[1].wrist.add(u.sword2); u.helm = makeKingHelm(); u.helm.position.set(0, .135, -.006); head.add(u.helm); u.crown = rig.crown; u.crown.visible = false; head.add(u.crown);
  u.cloak = new Cloth({ cols: 15, rows: 15, width: .56, length: 1.36, flare: 2.0, scale: KING_SIZE, color: (a, v) => mixed(tint(0x5a1614, 1 - .35 * v + .12 * Math.sin(a * 31)), 0x33241a, smooth(v, .45, 1) * .85),
    hold: (x, out) => { const a = (x - .5) * 2.5; return boneAt(u.chest, Math.sin(a) * .245, .275 - .02 * a * a, -.02 - .115 * Math.cos(a) + .012 * Math.cos(a * 9), out); }, bodies: () => bodyCapsules(u, KING_SIZE, 1.12) });
  return model;
}
// Eighteen years old, and it is all in his face: scars, a burnt cheek, one eye gone white, hair stiff with blood.
function kingFace(rig, skin, hair) {
  const { part, head, chest, face } = rig, skull = sculptHead({ jaw: .93, nose: .93, age: .3, fine: 4 }), p = skull.attributes.position, bump = (d, s) => Math.exp(-d * d / (2 * s * s)), HAIR = ['hair', 5, 6];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < .015) continue;
    x += .0055 * bump(x, .012) * bump(y - 1.672, .014) * smooth(z, .09, .105);                                                   // a nose broken and badly set
    const burn = burnt(x, y); z += burn * (.0032 * Math.sin(x * 420 + y * 160) * Math.sin(y * 390 - x * 90) - .0018); z -= .0045 * bump((x + .034) - (y - 1.69) * .28, .0032) * smooth(y, 1.62, 1.64) * (1 - smooth(y, 1.755, 1.775));      // the great scar, brow to jaw, across the dead eye
    p.setXYZ(i, x, y, z);
  }
  relight(skull); const surface = skull.clone(); surface.userData = skull.userData;
  const base = new THREE.Color(skin), HOT = new THREE.Color(0x9a4a3a), SOOT = new THREE.Color(0x2e2019), BLOOD = new THREE.Color(0x64130d);
  const jawed = (x, y, z) => [head, face.jaw, smooth(1.6165 - y, 0, .005) * smooth(z, .0, .04)];
  part(skull, (x, y, z) => {
    const c = base.clone(), ax = Math.abs(x); if (z < .0) return c;
    c.lerp(HOT, .24 * bump(ax - .047, .02) * bump(y - 1.655, .018)); const b = burnt(x, y); if (b > .05) c.lerp(mixed(0x8a3a2c, 0xc98870, fleck(Math.round(x * 210), Math.round(y * 230), 2)), b * .92);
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
    part(strand([[s * .0095, 1.7115, .1005], [s * .024, 1.7165, .0995], [s * .04, 1.7175, .0915], [s * .053, 1.711, .077]], .0062, .7, 8, 5), tint(hair, .8), face.brows[k], ['hair', 1, 1]);
    part(at(oval(.012, .027, .018), s * .08, 1.678, -.008, -.15, s * .25), tint(skin, dead ? .75 : .9), head); part(at(oval(.005, .016, .009), s * .0885, 1.68, -.004, -.15, s * .25), tint(skin, .55), head);
    part(strand([[0, 1.6175, .1015], [s * .009, 1.619, .1005], [s * .019, 1.6155, .094], [s * .025, 1.613, .087]], .0034, .7, 6, 4), 0x9a4a42, (x) => [head, face.lips[k], smooth(Math.abs(x), .006, .022)]); part(strand([[0, 1.6085, .1005], [s * .009, 1.6085, .0995], [s * .018, 1.611, .094], [s * .025, 1.613, .087]], .0038, .7, 6, 4), 0x8f423b, (x) => [face.jaw, face.lips[k], smooth(Math.abs(x), .01, .024) * .6]);
  }
  part(at(oval(.0205, .0125, .008), 0, 1.6125, .093), 0x1a0605, face.gape); part(at(box(.026, .0055, .004), 0, 1.6195, .0995), 0xd9cdb4, face.gape); part(at(box(.022, .0045, .004), 0, 1.6045, .0985), 0xc9bca2, face.gape);
  // Hair: a cap of it close to the skull, then stiff matted locks, wet at the brow.
  const lock = (x, y, z) => tint(hair, .7 + .5 * smooth(y, 1.6, 1.8) * (.6 + .4 * fleck(Math.round(x * 60), 0, Math.round(z * 60))));
  part(shell(surface, (x, y, z) => y > (z > .045 ? 1.757 + .006 * Math.sin(x * 190) : z > -.012 ? 1.7 : 1.6), (x, y) => .008 + .008 * smooth(y, 1.7, 1.8)), lock, head, HAIR);
  const crown = [dress(at(oval(.082, .045, .095), 0, 1.779, -.012), lock, HAIR)];      // its own piece: under the helm it is pressed flat (hidden)
  aside(78, () => { for (let i = 0; i < 30; i++) {         // the crown: tufts that lie over one another and never lay flat
    const a = i * 2.4 + between(-.3, .3), q = i < 9 ? .2 : .55, s = Math.sin(a), c = Math.cos(a), up = between(.001, .012), out = between(.86, 1.12), w = between(-.014, .014), top = 1.779 + .045 * Math.sqrt(1 - q * q);
    crown.push(dress(strand([[s * .08 * q * .5, top + .002, c * .09 * q * .5 - .014], [s * .08 * (q + .2), top - .002 + up, c * .09 * (q + .2) - .012], [s * .084 * (q + .42) + w, 1.779 + .045 * Math.sqrt(Math.max(0, 1 - Math.min(1, q + .42) ** 2)) + up, c * .096 * (q + .42) - .012 + w], [s * .092 * out + w, 1.768 + up * .5 + (i < 9 ? .02 : 0), c * .104 * out - .012]], between(.009, .0145), .7, 6, 4), i % 6 === 0 ? 0x4a1712 : lock(s * .05, 1.8, c * .05), HAIR));
  } }); rig.crown = prop(crown); rig.crown.position.y = -1.56;
  aside(77, () => { for (let i = 0; i < 46; i++) {
    const a = i < 12 ? (i / 11 - .5) * 2.3 : (i - 12) / 34 * TURN * .72 + R * 1.02 + .12, front = i < 12, x = Math.sin(a) * .074, z = Math.cos(a) * .085 - .012, y = 1.785 - (front ? .012 : .035 * rand()), long = front ? between(.045, .085) : between(.12, .19), out = front ? 1.24 : between(1.18, 1.36), wild = between(-.012, .012);
    if (front && Math.abs(x + .02) < .012) continue; part(strand([[x * .5, 1.812, z * .5], [x * 1.12, y + .012, z * 1.16], [x * out + wild, y - long * .5, z * out + .004], [x * (out - .1) - wild * .6, y - long, z * (out - .06) + (front ? .006 : 0)]], between(.0075, .0125), .75, 5, 3), i % 5 === 0 ? 0x4a1712 : lock(x, y - .05, z), (hx, hy) => [head, chest, .35 * (1 - smooth(hy, 1.54, 1.64))], HAIR);
  } });
  // The beginning of a beard, which does not yet want to grow.
  for (let i = 0; i < 9; i++) { const x = (fleck(i, 1, 2) - .5) * .085, y = 1.575 + fleck(i, 5, 1) * .024 + Math.abs(x) * .35; part(at(box(.0016, .0055, .002), x, y, faceZ(x, y) + .0006, .3, 0, x * 6), tint(hair, 1.15), face.jaw); }
}
const burnt = (x, y) => smooth(x, .02, .05) * (1 - smooth(Math.abs(y - 1.65), .03, .062));      // how burnt his left cheek is here
