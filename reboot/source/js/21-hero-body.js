// ---------- The green-hooded traveller and the axe ----------
// A flat, wedge-shaped piece of forged steel: at(u, v) gives [y, z, half thickness]; u from the haft to the edge, v from top to bottom.
function forged(nu, nv, at, color) {
  const pos = [], idx = [], n = nv + 1;
  for (const s of [1, -1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [y, z, t] = at(i / nu, j / nv); pos.push(s * t, y, z); }
  const half = (nu + 1) * n, quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * n + j; quad(a, a + n, a + 1, a + n + 1); quad(half + a, half + a + 1, half + a + n, half + a + n + 1); }
  for (let i = 0; i < nu; i++) for (const j of [0, nv]) { const a = i * n + j; quad(a, half + a, a + n, half + a + n); }
  for (let j = 0; j < nv; j++) for (const i of [0, nu]) { const a = i * n + j; quad(a, a + 1, half + a, half + a + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
  g.computeVertexNormals(); g.userData.color = color; return g;
}
const AXE = { long: 1.12, head: .97, grip: .3 };       // measured from the butt of the haft
function makeAxe() {
  const wood = (x, y, z) => tint(0x6a4527, .78 + .3 * Math.abs(Math.sin(y * 9 + z * 60 + Math.sin(x * 210)))), list = [], add = (g, c, p) => list.push(dress(g, c, p));
  const bow = y => .014 * Math.sin((y - .1) * 2.6);    // the haft is not quite straight
  add(loft([[.0, .012, .015], [.02, .019, .024], [.05, .0165, .021], [.3, .014, .0185], [.6, .0135, .0175], [.85, .0145, .0185], [1.02, .0135, .017], [1.05, .011, .014]].map(([y, a, b]) => [y, a, b, bow(y)]), { seg: 8, sub: 1 }), wood);
  add(loft([[-.012, .012, .015], [.0, .021, .026], [.03, .0215, .0265], [.036, .018, .023]].map(([y, a, b]) => [y, a, b, bow(y)]), { seg: 9, sub: 1 }), 0x57585e, ['plate', 1, 9]);
  for (const [y0, y1] of [[.09, .36], [.66, .8]]) for (let y = y0; y < y1; y += .021) add(loft([[y, .0165, .021], [y + .01, .0185, .023], [y + .0205, .0165, .021]].map(([a, b, c]) => [a, b, c, bow(a)]), { seg: 7, sub: 1 }), (x, h) => tint(0x4a2f1e, .8 + .35 * (Math.round(h * 48) % 2)), ['leather', 2, 30]);
  add(at(oval(.02, .009, .024), 0, .37, bow(.37)), 0x8c7a4c); add(at(oval(.02, .009, .024), 0, .652, bow(.65)), 0x8c7a4c);
  const c = AXE.head, eye = bow(c);
  add(loft([[c - .055, .021, .026], [c - .04, .026, .031], [c, .029, .034], [c + .04, .026, .031], [c + .052, .02, .025]].map(([y, a, b]) => [y, a, b, eye]), { seg: 12, sub: 2, square: .15 }), (x, y) => tint(0x6e737c, .9 + .2 * Math.sin(y * 170)), ['plate', 1, 14]);      // the eye
  add(at(box(.03, .058, .03), 0, c, eye - .042), 0x5d626b, ['plate', 1, 9]); add(at(box(.02, .04, .012), 0, c, eye - .06), 0x7b818b);      // the poll
  for (const s of [1, -1]) { add(at(box(.004, .17, .014), s * .0165, c - .13, eye), 0x60656e, ['plate', 1, 8]); for (const y of [.09, .13, .19]) add(at(oval(.004, .0045, .0045), s * .019, c - y, eye), 0x9aa0a8); }      // iron straps down the haft
  // The blade: a long curved edge, bearded below, with nicks from other people's shields.
  const nick = v => [.13, .37, .41, .63, .86].reduce((n, at, i) => n + (.0035 + .003 * (i % 2)) * Math.max(0, 1 - Math.abs(v - at) / .022), 0);
  const shape = (u, v) => {
    const top = c + .036 + .075 * u ** 1.7, low = c - .036 - (.02 * u + .15 * smooth(u, .28, .72)), bulge = .018 * (1 - (2 * v - 1) ** 2) * u, y = top + (low - top) * v;
    return [y, eye + .026 + u * (.148 + bulge) - (u > .95 ? nick(v) : 0) - .012 * u * v, u > .97 ? .0008 : .0165 * (1 - u) ** .7 + .0035];
  };
  const steel = (x, y, z) => { const k = (z - eye - .026) / .16; return k > .8 ? tint(0xdfe6ec, 1) : k > .74 ? tint(0x8e97a2, .8) : tint(0x5f656f, .82 + .22 * Math.sin(y * 70 + z * 40) * Math.sin(z * 93 + 1)); };
  add(forged(9, 22, shape, steel), steel);
  // Runes and a knot of silver laid into both cheeks, and a splash of old blood the rag missed.
  const line = (y0, z0, y1, z1, w = .0042, color = 0xb9c4c9) => { const y = (y0 + y1) / 2, z = (z0 + z1) / 2, u = clamp((z - .026) / .16, 0, 1), t = .0165 * (1 - u) ** .7 + .0035; for (const s of [1, -1]) add(at(box(.0022, Math.hypot(y1 - y0, z1 - z0) + w * .6, w), s * (t + .0006), c + y, eye + z, Math.atan2(z1 - z0, y1 - y0)), color); };
  const rune = (z, y, strokes) => strokes.forEach(([a, b, d, e]) => line(y + b * .034, z + a * .02, y + e * .034, z + d * .02));
  rune(.05, .012, [[0, -1, 0, 1], [0, 1, 1, .4], [0, .3, 1, -.3]]); rune(.078, .006, [[0, -1, 0, 1], [0, .1, 1, 1], [0, .1, 1, -.9]]); rune(.104, -.002, [[0, -1, 0, 1], [0, 1, 1, .5], [1, .5, 0, 0]]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TURN, b = (i + 4) / 9 * TURN; line(-.062 + Math.sin(a) * .02, .1 + Math.cos(a) * .018, -.062 + Math.sin(b) * .02, .1 + Math.cos(b) * .018, .0026, 0x9aa6ad); }
  aside(31, () => { for (let i = 0; i < 9; i++) { const y = between(-.12, .06), z = between(.11, .165); line(y, z, y + between(-.02, .004), z + between(-.004, .004), between(.004, .009), i % 2 ? 0x5a1410 : 0x7a1b14); } });
  const m = prop(list); m.userData.tip = c; return m;
}
const HERO_LOOKS = [{ accent: 0x2b6350, coat: 0x8c4a30, hair: 0x33211a, eyes: 0x5b7a5a, skin: 0xc58a62 }, { accent: 0x7d2a24, coat: 0x4c5560, hair: 0x5b3a22, eyes: 0x5a7490, skin: 0xdcab86 },
  { accent: 0x2f4a7a, coat: 0x7a6238, hair: 0x16110f, eyes: 0x6b4a2c, skin: 0x96603f }, { accent: 0x8a6a24, coat: 0x3d4a3a, hair: 0x8a5a2e, eyes: 0x5b7a5a, skin: 0xecc4a4 }];
function makeHero(look) {
  detail = { seg: 14, sub: 1 };
  const rig = makeRig(), { part, hips, torso, chest, head, legs, arms, face, spine, skirt, armOf } = rig, { accent, coat, hair, skin } = { ...HERO_LOOKS[0], ...look }, leather = 0x6d4326, dark = 0x3d291c, steel = 0x9aa2ac, brass = 0xb9964e;
  const WOOL = ['wool', 6, 14], LEATHER = ['leather', 2, 8], creases = (a, y) => .02 * Math.exp(-((y - 1.1) ** 2) / .004) * Math.sin(a * 7 + y * 60);
  part(loft([[.86, .09, .075], [.93, .152, .108, -.005], [1.0, .146, .1], [1.08, .136, .092], [1.17, .15, .104], [1.27, .176, .122, .008], [1.35, .193, .118, .006], [1.42, .194, .096], [1.47, .148, .08, -.008], [1.51, .066, .06, -.008]], { square: .15, wave: creases, sub: 2 }), coat, spine, WOOL);
  part(loft([[1.46, .06, .058, -.006], [1.54, .05, .052, -.002], [1.6, .052, .056, .004]]), (x, y) => tint(skin, .7 + .25 * smooth(y, 1.6, 1.5)), (x, y) => [chest, head, smooth(y, 1.5, 1.58)]);
  legs.forEach((leg, i) => {
    const s = i ? 1 : -1, x = s * .095, w = (px, y) => y > .7 ? [leg.hip, hips, smooth(y, .85, .99)] : [leg.knee, leg.hip, smooth(y, .44, .57)], ankle = (px, y) => [leg.foot, leg.knee, smooth(y, .07, .14)];
    part(loft([[.3, .058, .07, -.02, x * 1.02], [.37, .058, .068, -.018, x * 1.02], [.44, .05, .054, -.004, x], [.5, .056, .062, .008, x], [.56, .056, .06, .004, x], [.66, .068, .074, 0, x], [.76, .074, .079, 0, x], [.86, .081, .085, -.004, x * .97], [.94, .066, .076, -.008, x * .85]]), 0x57463a, w, WOOL);
    const slouch = (a, y) => .035 * Math.exp(-((y - .13) ** 2) / .0012) * Math.sin(y * 230) + .012 * Math.sin(a * 3 + y * 40);
    part(loft([[.05, .052, .058, -.004, x], [.1, .049, .054, -.004, x], [.16, .05, .056, -.008, x], [.3, .066, .078, -.02, x], [.38, .067, .076, -.014, x], [.43, .07, .076, -.006, x]], { wave: slouch }), mud(dark, .02, .3), ankle, LEATHER);
    part(loft([[.395, .073, .08, -.01, x], [.42, .079, .085, -.008, x], [.45, .076, .082, -.006, x]]), leather, leg.knee, LEATHER);
    for (const y of [.2, .26, .32]) part(loft([[y, .0665 - (.32 - y) * .1, .08 - (.32 - y) * .16, -.018, x], [y + .014, .068 - (.32 - y) * .1, .081 - (.32 - y) * .16, -.018, x]], { sub: 1, seg: 12 }), leather, leg.knee, LEATHER);      // straps round the shin
    part(footShape(x + s * .006), mud(dark, -.02, .2), leg.foot, LEATHER); part(at(box(.09, .016, .2), x + s * .006, .008, .07), 0x1a1411, leg.foot); part(at(box(.078, .022, .06), x + s * .004, .011, -.045), 0x1a1411, leg.foot);
  });
  arms.forEach((arm, i) => {
    const s = i ? 1 : -1, sleeve = (a, y) => .045 * Math.exp(-((y - 1.13) ** 2) / .0025) * Math.sin(y * 170 + a) + .02 * Math.sin(a * 4 + y * 30);
    part(loft([[.93, .037, .042, .008, s * .248], [1.03, .049, .052, .002, s * .242], [1.12, .045, .048, -.006, s * .24], [1.21, .052, .058, 0, s * .229], [1.31, .056, .063, 0, s * .218], [1.4, .067, .071, 0, s * .203], [1.45, .05, .057, -.004, s * .182], [1.475, .012, .02, -.004, s * .16]], { wave: sleeve }), coat, armOf(i), WOOL);
    part(loft([[.86, .034, .039, .011, s * .251], [.93, .042, .046, .008, s * .248], [1.02, .052, .054, .003, s * .243], [1.035, .052, .054, .003, s * .243]]), leather, arm.elbow, LEATHER);
    for (const y of [.885, .935, .985]) part(loft([[y - .006, .044, .048, .008, s * .248], [y + .006, .046, .05, .008, s * .248]], { sub: 1 }), dark, arm.elbow);
    handParts(rig, i, 0x5b3a24);
  });
  // Head, in the shadow of the hood.
  const skull = sculptHead(), surface = skull.clone(), base = new THREE.Color(skin), blush = new THREE.Color(0xc2604a), stubble = new THREE.Color(hair), HAIR = ['hair', 5, 6]; surface.userData = skull.userData;
  const jawed = (x, y, z) => [head, face.jaw, smooth(1.62 - y, 0, .012) * smooth(z, .0, .035)];
  part(skull, (x, y, z) => { const c = base.clone(), ax = Math.abs(x); if (z < .02) return c; c.lerp(blush, .3 * Math.exp(-((ax - .045) ** 2) / .0004 - ((y - 1.655) ** 2) / .0003)); if (z > .08 && ax < .024 && Math.abs(y - 1.6135) < .0095) c.lerp(new THREE.Color(0xa35a4a), .8); if (Math.abs(ax - .031) < .024 && Math.abs(y - 1.694) < .014) c.multiplyScalar(.78); if (y < 1.632) c.lerp(stubble, .16); return c; }, jawed);
  for (const [k, s] of [[0, -1], [1, 1]]) {
    const e = s * .031; part(at(oval(.0155, .0082, .007), e, 1.691, .0835, 0, s * .2), 0xf2ede2, head); part(at(oval(.0072, .0076, .004), e - s * .001, 1.691, .0895, 0, s * .12), look?.eyes ?? 0x5b7a5a, face.eyes[k]); part(at(oval(.0036, .0038, .003), e - s * .001, 1.691, .0925, 0, s * .12), 0x0e0a08, face.eyes[k]);
    part(at(box(.036, .0045, .008), e, 1.7, .0895, .2, s * .22, s * -.06), 0x2a1a14, head); part(at(box(.04, .0085, .009), s * .032, 1.716, .0965, 0, s * .28, s * .06), tint(hair, .85), face.brows[k], ['hair', 1, 1]);
    part(at(oval(.0172, .0098, .0125), e, 1.691, .0845, 0, s * .2), tint(skin, .86), face.lids[k]);
  }
  part(shell(surface, (x, y, z) => y > (z > .045 ? 1.758 : z > -.012 ? 1.7 : 1.612), .01), hair, head, HAIR);
  part(shell(surface, (x, y, z) => z > -.012 && y < (Math.abs(x) > .05 ? 1.668 : 1.606) && !(Math.abs(x) < .02 && y > 1.602 && z > .05), (x, y, z) => .006 + .006 * smooth(1.62 - y, 0, .05)), hair, jawed, HAIR); part(shell(surface, (x, y, z) => z > .08 && Math.abs(x) < .03 && y > 1.6215 && y < 1.6345, .006), hair, head, HAIR);
  // Tunic, belt, satchel strap, mantle and hood.
  part(loft([[.56, .222, .18, -.018], [.72, .204, .172, -.02], [.9, .178, .144, -.016], [1.03, .15, .108]], { gap: () => .34, wave: folds(9, 1.0, .56, .075), seg: 24, sub: 2 }), mud(coat, .4, .75), skirt(.92, 1.0), WOOL);
  part(loft([[.558, .227, .185, -.018], [.585, .222, .181, -.018]], { gap: () => .34, wave: folds(9, 1.0, .56, .075), sub: 1, seg: 26 }), tint(coat, .55), skirt(.92, 1.0));
  part(at(box(.018, .36, .008), -.01, 1.24, .13, -.03), tint(coat, .5), spine); for (const y of [1.14, 1.22, 1.3, 1.37]) part(at(oval(.009, .009, .006), .012, y, y > 1.25 ? .134 : .117), brass, spine);
  part(loft([[1.01, .153, .108], [1.05, .15, .106]], { square: .15, sub: 1 }), leather, spine, LEATHER); part(at(box(.05, .044, .012), 0, 1.03, .11), steel, hips); part(at(box(.026, .024, .014), 0, 1.03, .112), dark, hips); part(at(box(.026, .13, .008), .036, .96, .116, -.1, 0, .06), leather, hips);
  part(at(box(.082, .09, .046), .128, .962, .088, 0, .5), leather, hips, LEATHER); part(at(box(.088, .036, .052), .128, .995, .089, 0, .5), dark, hips);
  part(at(box(.034, .15, .02), -.158, .93, .03, .1, .2), dark, hips, LEATHER); part(at(capsule(.012, .08), -.16, 1.03, .035, .1), 0x4a3018, hips); part(at(oval(.016, .012, .016), -.161, 1.085, .037), brass, hips);      // a knife at the belt
  part(at(new THREE.BoxGeometry(.032, .5, .01, 1, 5, 1), 0, 1.24, .134, -.05, 0, .62), dark, spine, LEATHER);
  const scallop = (a, y) => .03 * smooth(1.42 - y, 0, .08) * Math.cos(a * 14);
  part(loft([[1.355, .272, .16, -.008], [1.41, .285, .172, -.004], [1.455, .245, .146, -.008], [1.485, .175, .12, -.014], [1.51, .108, .098, -.018], [1.535, .086, .09, -.018]], { gap: () => .06, wave: scallop, seg: 28 }), accent, chest, WOOL);
  part(loft([[1.352, .275, .163, -.008], [1.37, .281, .169, -.006]], { gap: () => .06, wave: scallop, sub: 1, seg: 26 }), tint(accent, .6), chest);
  part(at(oval(.02, .02, .01), 0, 1.462, .112), 0xc9a23c, chest); part(at(oval(.01, .01, .008), 0, 1.462, .12), 0x8a2f2a, chest);
  part(loft(HOOD, { seg: 18, sub: 2, gap: hoodGap, wave: (a, y) => .018 * Math.sin(y * 85 + Math.cos(a) * 3) * smooth(1.68 - y, 0, .12) }), accent, head, WOOL); part(hem(HOOD, hoodGap, 1.505, 1.83, .0105), tint(accent, .72), head);
  part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.8, -.09), V(.01, 1.74, -.155), V(.02, 1.62, -.17), V(.015, 1.48, -.165)]), 10, .02, 6), tint(accent, .82), (x, y) => [head, chest, 1 - smooth(y, 1.5, 1.66)], WOOL);
  const model = rig.finish(), u = model.userData; u.axe = makeAxe(); arms[0].wrist.add(u.axe); u.size = 1;
  u.cloak = new Cloth({ cols: 9, rows: 9, width: .3, length: .74, flare: 1.9, rag: false, color: (a, v) => tint(accent, v > .94 ? .5 : .84 - .25 * v),
    hold: (x, out) => boneAt(u.chest, (x - .5) * .3, .262 - .03 * Math.abs(x - .5), -.128 - .03 * Math.cos((x - .5) * 3), out), bodies: () => bodyCapsules(u, 1) });
  return model;
}
// A foot is built upright, then laid forward: heel, arch, ball and toe.
const footShape = x => loft([[-.072, .026, .03, -.004], [-.05, .04, .046, -.008], [-.01, .043, .05, -.012], [.05, .044, .046, -.004], [.1, .052, .036, .012], [.15, .049, .029, .02], [.185, .034, .022, .026], [.2, .012, .01, .03]], { square: .12 }).rotateX(Math.PI / 2).translate(x, .058, 0);
