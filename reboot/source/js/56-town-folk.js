// ---------- The people of the town: their bodies, their day, their talk ----------
// Where somebody is follows from clock.day, clock.t and who they are, so every friend sees the same town. Only stepping aside, fear and being steered by others is added on top.
// For others: folkSay(person, text, seconds), folkScare(person, fromX, fromZ), folkFree(person), folkStep(person, x, z, heading). Set person.busy = true first, call folkFree when done. All measures: world.
const dice = (a, b = 0, c = 0) => { let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// name, sex, age: a grown, o old, k child; home; work; then looks
const PEOPLE = [
  ['Maud', 'f', 'a', 1, 'stall0', { coat: 0x8a5a3a, apron: 0xd8cfb8, veil: 0xd9d2c0, hair: 0x6b4326, fat: 1.16, jaw: 1.08 }],
  ['Oswin', 'm', 'a', 3, 'stall1', { coat: 0x4c6070, apron: 0x6d5136, hair: 0x8a5a2c, beard: 1, fat: 1.12, nose: 1.15 }],
  ['Edith', 'f', 'a', 12, 'stall2', { coat: 0x7c2f38, hair: 0x2e1d14, bun: 1, skin: 0xd9a27c, shawl: 0xb9964e }],
  ['Wat', 'm', 'a', 10, 'stall3', { coat: 0x5e6b3a, straw: 1, hair: 0xb58a4a, apron: 0x7a6a4c, stubble: 1, jaw: .95 }],
  ['Hob', 'm', 'a', 2, 'inn', { coat: 0x7a4a2c, apron: 0xcfc4a8, hair: 0x5a3a22, beard: 1, bald: 1, fat: 1.28, jaw: 1.12 }],
  ['Gunnora', 'f', 'a', 7, 'brew', { coat: 0x3f5a48, apron: 0xc9bb98, hair: 0xa8512a, braid: 1, fat: 1.1 }],
  ['Agnes', 'f', 'o', 0, 'sweep', { coat: 0x5c5560, veil: 0xc9c2b2, shawl: 0x6f4a54, hair: 0xb8b2a6, fat: 1.1, nose: 1.2 }],
  ['Godwin', 'm', 'a', 0, 'wood', { coat: 0x6a4630, hood: 0x3f4a34, hair: 0x4a2f1c, beard: 1, tall: 1.04 }],
  ['Alditha', 'f', 'a', 8, 'water', { coat: 0x52708a, apron: 0xd0c8b4, hair: 0xc99a52, braid: 1, tall: .97 }],
  ['Leofric', 'm', 'o', 8, 'fish', { coat: 0x6c6a5a, hood: 0x59483a, hair: 0xd2ccbe, beard: 2, nose: 1.2, tall: .97 }],
  ['Hugh', 'm', 'a', 4, 'mason', { coat: 0x8b8272, apron: 0x5a4230, hair: 0x1e1613, skin: 0xb97f58, stubble: 1, fat: 1.08, tall: 1.03 }],
  ['Brother Anselm', 'm', 'o', 5, 'friar', { coat: 0x4a382a, robe: 1, tonsure: 1, hair: 0x9c958a, cord: 0xd6c9a4, fat: 1.2 }],
  ['Rowena', 'f', 'a', 5, 'basket', { coat: 0x9a7a3c, hair: 0x5a2c1a, veil: 0xe0d8c6, tall: 1.02 }],
  ['Cuthbert', 'm', 'a', 9, 'watch', { coat: 0x3d4a66, hood: 0x6e2c2a, quilt: 1, hair: 0x3a2a20, stubble: 1, tall: 1.05 }],
  ['Mildred', 'f', 'a', 9, 'sweep', { coat: 0x7d5a6c, hair: 0x7a4c2a, bun: 1, apron: 0xbfb294, fat: 1.05 }],
  ['Edmund', 'm', 'o', 11, 'idle', { coat: 0x5a4a66, hair: 0xe0dbd0, bald: 1, beard: 2, shawl: 0x4c4038, tall: .95 }],
  ['Isolde', 'f', 'a', 13, 'basket', { coat: 0x3f6a66, hood: 0x2f4a4c, hair: 0x1d1512, skin: 0xe3b692 }],
  ['Tobias', 'm', 'a', 6, 'wood', { coat: 0x9a5a34, hair: 0x9c4a22, skin: 0xe2b08c, jaw: .92, tall: .98 }],
  ['Beatrice', 'f', 'o', 13, 'idle', { coat: 0x46424e, veil: 0x8d8a92, hair: 0xcfcac0, shawl: 0x7a3a36, tall: .94 }],
  ['Wilkin', 'm', 'k', 12, 'play', { coat: 0x5c7a4a, hair: 0xc08a44 }],
  ['Emma', 'f', 'k', 1, 'play', { coat: 0xa05a4a, hair: 0x8a5a30, braid: 1 }],
  ['Pip', 'm', 'k', 6, 'play', { coat: 0x4c6a86, hair: 0x3a2416, hood: 0x8a5a2a }]
];
const FOLKTOOLS = (() => {                               // things they hold, one shape for all
  const piece = (g, c, pat) => dress(g, c, pat), mat = freshMaterial(), t = {}, was = detail; detail = { seg: 8, sub: 1 }; const wood = 0x7a5632;
  t.broom = [piece(at(new THREE.CylinderGeometry(.013, .015, 1.15, 5), 0, .85, 0), wood), piece(loft([[0, .1, .045], [.12, .075, .04], [.26, .03, .03], [.34, .018, .018]]), 0xb8963e, ['straw', 3, 12])];
  t.mug = [piece(at(new THREE.CylinderGeometry(.043, .047, .115, 8, 1, false), 0, 0, 0), 0x8a6238, ['leather', 4, 4]), piece(at(new THREE.CylinderGeometry(.044, .04, .02, 8), 0, .06, 0), 0xeee3c4), piece(at(new THREE.TorusGeometry(.032, .009, 4, 7), .055, 0, 0), 0x5a3c20)];
  t.basket = [piece(loft([[0, .15, .11], [.07, .19, .14], [.15, .2, .15], [.165, .185, .135]]), 0xa8804a, ['straw', 8, 20]), ...[[-.08, .02], [.07, .05], [.01, -.05], [.1, -.05]].map(([x, z], i) => piece(at(oval(.075, .045, .05), x, .17, z, 0, i), 0xc98a44))];
  t.logs = [[-.05, .05, 0], [.06, .05, 0], [0, .14, 0], [-.1, .13, 0]].map(([z, y], i) => piece(at(new THREE.CylinderGeometry(.05, .055, .6 + i * .04, 6), i * .02, y, z, 0, 0, R), 0x6a4a2e, ['leather', 3, 3]));
  t.pail = [piece(at(new THREE.CylinderGeometry(.13, .1, .22, 9), 0, -.33, 0), 0x7d5a34, ['leather', 6, 3]), piece(at(new THREE.TorusGeometry(.125, .007, 4, 9, Math.PI), 0, -.22, 0), 0x55504a), piece(at(new THREE.CylinderGeometry(.115, .115, .01, 9), 0, -.225, 0), 0x3f5f70)];
  t.rod = [piece(at(new THREE.CylinderGeometry(.006, .016, 2.5, 5), 0, 1.25, 0), wood)];
  t.hammer = [piece(at(new THREE.CylinderGeometry(.014, .014, .3, 5), 0, 0, 0), wood), piece(at(box(.05, .06, .11), 0, .14, 0), 0x777c84)];
  for (const k in t) { t[k] = mergeGeometries(t[k].map(g => { const c = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(c.attributes)) if (!['position', 'normal', 'color', 'pattern'].includes(n)) c.deleteAttribute(n); return c; })); } detail = was;
  return k => { const m = new THREE.Mesh(t[k], mat); m.layers.set(1); m.visible = false; return m; };
})();
function makeTownsman(sex, age, look) {
  const woman = sex === 'f', kid = age === 'k', old = age === 'o', was = detail; detail = { seg: 10, sub: 1 };
  const rig = makeRig(woman ? -.022 : 0), { part, hips, torso, chest, head, legs, arms, face, spine, armOf } = rig, { coat, hair, skin = [0xdba882, 0xe0b28e, 0xcf9870][Math.floor(rand() * 3)], fat = 1, robe = woman, jaw = woman ? .93 : 1, nose = woman ? .85 : 1 } = look;
  const WOOL = [look.quilt ? 'quilt' : 'wool', 6, 14], LINEN = ['linen', 8, 16], LEATHER = ['leather', 2, 8], HAIR = ['hair', 5, 6], dark = 0x3b2a1e, seat = legs[0].hip, side = legs[1].hip, f = fat, w = woman ? .9 : 1, bust = woman && !kid ? .022 : 0, across = x => smooth(x, -.055, .055);
  part(loft([[.9, .146 * f, .106 * f, -.004], [1.0, .138 * f * w, .1 * f], [1.09, .13 * f * w, .094 * f], [1.18, .146 * f * w, .102 * f + bust * .5, bust * .4], [1.28, .172 * w * (f * .5 + .5), .118 + bust, .006 + bust * .5], [1.36, .188 * w, .114 + bust * .6, .005], [1.42, .188 * w, .094], [1.47, .142, .078, -.008], [1.5, .07, .064, -.008]], { square: .12, seg: 12 }), coat, spine, WOOL);
  part(loft([[1.46, .058 * w, .056, -.006], [1.54, .048 * w, .05, -.002], [1.6, .05, .054, .004]], { seg: 8 }), (x, y) => tint(skin, .72 + .25 * smooth(y, 1.6, 1.5)), (x, y) => [chest, head, smooth(y, 1.5, 1.58)]);
  legs.forEach((leg, i) => {
    const s = i ? 1 : -1, x = s * .095, hose = look.robe || woman ? tint(coat, .5) : 0x5a4a3a;
    part(loft([[.08, .044, .048, -.004, x], [.2, .052, .06, -.012, x], [.33, .06, .07, -.02, x], [.45, .052, .056, -.004, x], [.52, .057, .062, .006, x], ...(robe ? [] : [[.68, .069, .075, 0, x], [.84, .08, .084, -.004, x * .97], [.93, .066, .076, -.008, x * .85]])], { seg: 8 }), hose, (px, y) => y > .7 ? [leg.hip, hips, smooth(y, .85, .99)] : [leg.knee, leg.hip, smooth(y, .44, .57)], WOOL);
    part(loft([[.05, .054, .06, -.004, x], [.13, .053, .06, -.006, x], [.2, .062, .07, -.014, x]], { seg: 8 }), mud(dark, .0, .25), leg.foot, LEATHER); part(footShape(x + s * .006), mud(dark, -.02, .2), leg.foot, LEATHER);
  });
  arms.forEach((arm, i) => {
    const s = i ? 1 : -1, d = woman ? -.022 * s : 0, q = woman ? .9 : 1, bell = look.robe || woman ? 1.25 : 1;
    part(loft([[.88, .037 * bell, .042 * bell, .01, s * .25 + d], [.98, .044 * bell, .048 * bell, .005, s * .245 + d], [1.12, .046 * q, .049 * q, -.006, s * .24 + d], [1.22, .053 * q, .058 * q, 0, s * .228 + d], [1.33, .058 * q, .064 * q, 0, s * .214 + d], [1.41, .066 * q, .069 * q, 0, s * .2 + d], [1.455, .048, .055, -.004, s * .18 + d], [1.475, .012, .02, -.004, s * .16 + d]], { seg: 8 }), coat, armOf(i), WOOL);
    const hx = s * .252 + d, h = q; part(loft([[.695, .006, .02 * h, .02, hx], [.715, .011 * h, .034 * h, .018, hx], [.765, .015 * h, .039 * h, .018, hx], [.81, .019 * h, .037 * h, .016, hx], [.85, .02 * h, .028 * h, .013, hx], [.885, .022 * h, .027 * h, .011, hx]], { square: .2, seg: 8 }), skin, (x, y) => y > .8 ? [arm.wrist, arm.elbow, smooth(y, .845, .87) * .6] : y > .74 ? [arm.fingers, arm.wrist, smooth(y, .76, .8)] : [arm.tips, arm.fingers, smooth(y, .715, .745)]);
    part(at(new THREE.CapsuleGeometry(.0115 * h, .034, 1, 5), hx - s * .012, .8, .05, .55, 0, -s * .25), skin, arm.wrist);
  });
  // The head
  const skull = sculptHead({ jaw, nose, age: old ? 2.2 : kid ? -.6 : 0 }), coarse = sculptHead({ jaw, nose, fine: 1 }), base = new THREE.Color(skin), blush = new THREE.Color(0xc2604a), beard = new THREE.Color(hair), mouth = new THREE.Color(woman ? 0xa84a44 : 0x9c5848), H = (x, y, z) => [head, face.jaw, smooth(1.62 - y, 0, .012) * smooth(z, .0, .035)];
  part(skull, (x, y, z) => { const c = base.clone(), ax = Math.abs(x); if (z < .02) return c; c.lerp(blush, (woman || kid ? .42 : .3) * Math.exp(-((ax - .045) ** 2) / .0004 - ((y - 1.655) ** 2) / .0003)); if (z > .08 && ax < .022 && Math.abs(y - 1.6135) < .009) c.lerp(mouth, .75); if (Math.abs(ax - .031) < .024 && Math.abs(y - 1.694) < .014) c.multiplyScalar(old ? .72 : .82); if (old && y > 1.725 && Math.sin(y * 420) > .4) c.multiplyScalar(.88); if (look.stubble && y < 1.632) c.lerp(beard, .3); return c; }, H);
  const ball = (a, b, c) => new THREE.SphereGeometry(1, 6, 4).scale(a, b, c), iris = [0x5b7a5a, 0x4a6a8a, 0x5a3c22, 0x6a5a3a][look.skin % 4];
  for (const [k, s] of [[0, -1], [1, 1]]) {
    const e = s * .031, big = kid ? 1.18 : 1; part(at(ball(.0155, .0085 * big, .007), e, 1.691, .0835, 0, s * .2), 0xf0ebe0, head); part(at(ball(.0072 * big, .0076 * big, .004), e - s * .001, 1.691, .0895, 0, s * .12), iris, face.eyes[k]); part(at(oval(.0036, .0038, .003), e - s * .001, 1.691, .0925, 0, s * .12), 0x0e0a08, face.eyes[k]);
    part(at(box(.036, .0045, .008), e, 1.7, .0895, .2, s * .22, s * -.06), 0x2a1a14, head); part(at(box(.038, woman ? .005 : .0085, .009), s * .032, 1.716, .0965, 0, s * .28, s * .06), tint(hair, .8), face.brows[k], ['hair', 1, 1]); part(at(ball(.0172, .0102 * big, .0125), e, 1.691, .0845, 0, s * .2), tint(skin, .88), face.lids[k]);
    part(at(ball(.012, .022, .014), s * .081, 1.682, -.004), tint(skin, .92), head);
  }
  // Hair, beards, and what is worn on the head
  const cover = look.hood || look.veil, long = woman ? 1.565 : 1.6;
  if (look.tonsure) part(shell(coarse, (x, y, z) => y > 1.68 && y < 1.772 && z < .075 && (z < .03 || y > 1.72), .012), hair, head, HAIR);
  else if (look.bald) part(shell(coarse, (x, y, z) => y < 1.762 && y > 1.615 && z < -.005, .013), hair, head, HAIR);
  else part(shell(coarse, (x, y, z) => y > (z > .045 ? 1.755 : z > -.012 ? (woman ? 1.68 : 1.7) : long), (x, y) => .012 + .008 * smooth(y, 1.72, 1.8)), hair, head, HAIR);
  if (look.beard) { part(shell(coarse, (x, y, z) => z > -.012 && y < (Math.abs(x) > .05 ? 1.668 : 1.608), (x, y) => .008 + .012 * smooth(1.62 - y, 0, .05)), hair, H, HAIR); part(at(box(.052, .011, .012), 0, 1.6275, .1, .2), hair, head, HAIR); if (look.beard > 1) part(loft([[1.44, .012, .01, .1], [1.49, .034, .024, .096], [1.55, .052, .032, .084], [1.6, .056, .034, .066]], { seg: 8 }), hair, head, HAIR); }
  if (look.bun) part(at(ball(.05, .045, .045), 0, 1.72, -.12), hair, head, HAIR);
  if (look.braid) part(strand([[0, 1.68, -.1], [.02, 1.58, -.125], [.03, 1.45, -.14], [.03, 1.28, -.15]], .03, .5, 7, 6), hair, (x, y) => [head, chest, 1 - smooth(y, 1.48, 1.62)], ['hair', 3, 9]);
  if (look.straw) part(loft([[1.752, .215, .225, -.012], [1.762, .2, .21, -.012], [1.772, .097, .115, -.012], [1.83, .086, .1, -.014], [1.86, .05, .06, -.014]], { seg: 14 }), (x, y) => y > 1.77 && y < 1.8 ? 0x6a3a2a : 0xc9a650, head, ['straw', 10, 14]);
  if (look.hood) { part(loft(HOOD, { seg: 12, gap: hoodGap }), look.hood, head, WOOL); }
  if (look.veil) { part(shell(coarse, (x, y, z) => y > (z > .03 ? 1.762 : 1.6) && z < .085, .022), look.veil, head, LINEN); part(loft([[1.43, .15, .09, -.06], [1.5, .108, .085, -.045], [1.58, .096, .098, -.028], [1.64, .1, .112, -.018]], { gap: () => 1.05, seg: 10 }), tint(look.veil, .94), (x, y) => [head, chest, 1 - smooth(y, 1.46, 1.58)], LINEN); }
  if (look.shawl || look.hood || look.robe) part(loft([[1.3, .262, .16 + bust, -.006], [1.4, .272 * w + .01, .16 + bust * .6, -.004], [1.455, .235 * w, .14, -.008], [1.495, .16, .11, -.014], [1.525, .092, .092, -.018]], { gap: () => .05, seg: 14, wave: (a, y) => .03 * smooth(1.42 - y, 0, .1) * Math.cos(a * 9) }), look.shawl || look.hood || tint(coat, .85), chest, WOOL);
  // Gown or tunic; the knees carry a long one, so it bends when they sit
  const low = robe ? kid ? .2 : .07 : .56, k = (robe ? 1.05 : 1) * (f * .7 + .3), drape = (x, y) => y > .8 ? [hips, x < 0 ? seat : side, (1 - smooth(y, .8, 1)) * .8] : y > .47 ? [seat, side, across(x)] : [legs[0].knee, legs[1].knee, across(x)];
  const gown = loft([...(robe ? [[low, .275 * k, .245 * k, -.02], [.27, .25 * k, .22 * k, -.02], [.44, .23 * k, .2 * k, -.018]] : [[low, .222 * k, .185 * k, -.016]]), [.58, .215 * k, .184 * k, -.016], [.74, .196 * k, .168 * k, -.014], [.9, .17 * k, .142 * k, -.01], [1.0, .148 * f * w, .112 * f]], { seg: 16, wave: folds(7, 1, low, robe ? .1 : .07) });
  if (look.apron) { const front = loft([...(robe ? [[low + .14, .26 * k, .232 * k, .02], [.44, .23 * k, .2 * k, .018]] : [[low + .06, .218 * k, .182 * k, .016]]), [.66, .206 * k, .176 * k, .015], [.84, .18 * k, .152 * k, .011], [1.0, .15 * f * w, .114 * f]].map(r => [r[0], r[1] + .013, r[2] + .015, r[3]]), { seg: 8, gap: () => Math.PI - .8, wave: (a, y) => folds(7, 1, low, robe ? .1 : .07)(a + Math.PI, y) }).rotateY(Math.PI); part(front, (x, y) => tint(look.apron, y < low + .2 ? .86 : 1), drape, LINEN); }
  part(gown, mud(coat, low - .2, low + .35), drape, WOOL);
  part(loft([[1.0, .15 * f * w, .114 * f], [1.035, .146 * f * w, .11 * f]], { seg: 12 }), look.cord || (woman ? tint(coat, .5) : 0x5a3a22), spine, LEATHER); if (!woman) part(at(box(.07, .085, .04), .125 * f, .955, .085 * f, 0, .5), 0x6d4326, hips, LEATHER); if (look.cord) part(at(box(.014, .4, .012), -.05, .8, .16 * f, -.12), look.cord, hips);
  const m = rig.finish(), size = (kid ? .64 : woman ? .92 : .97) * (look.tall || 1) * (old ? .97 : 1); m.userData.size = size; m.scale.setScalar(size); if (kid) head.scale.setScalar(1.24); detail = was; return m;
}
aside(5601, () => PEOPLE.forEach(([name, sex, age, home, work, look], id) => {
  look.skin ??= [0xdba882, 0xe0b28e, 0xcf9870][Math.floor(rand() * 3)]; const body = makeTownsman(sex, age, look), u = body.userData, h = HOUSES[home], tool = { sweep: 'broom', wood: 'logs', water: 'pail', fish: 'rod', mason: 'hammer', basket: 'basket' }[work], p = { id, name, sex, age, home, work, body, u, size: u.size, x: TOWN.x + h.x, z: h.z, heading: 0, asleep: false, busy: false, act: 'stand', gait: id * .37, speed: 0, ox: 0, oz: 0, walk: 0, sit: 0, lie: 0, bend: 0, armR: [-.27, -.32, .06], armL: [.27, -.32, .06], hold: 0, gaze: [0, 0], blink: id % 4, talk: 0, fear: 0, met: -99, seatY: .45, lx: 0, lz: 0, shown: false, wait: 0, plan: null, day: -1, pace: (age === 'o' ? .85 : age === 'k' ? 1.5 : 1.15 + (id % 5) * .05) };
  if (tool) { p.tool = FOLKTOOLS(tool); (tool === 'hammer' || tool === 'pail' ? u.arms[0].wrist : body).add(p.tool); if (tool === 'pail') p.tool.position.set(0, -.08, .01); if (tool === 'hammer') p.tool.position.set(0, -.07, .02), p.tool.rotation.x = R; }
  if (age !== 'k') { p.mug = FOLKTOOLS('mug'); u.arms[0].wrist.add(p.mug); p.mug.position.set(.03, -.07, .05); } town.add(body); folk.push(p);
}));
// ----- Ways: a fine grid over the town; where one may walk is asked of the solid things, shut doors count as open -----
const GRID = { w: 145, d: 125, s: .5, ok: null }, cellAt = (x, z) => clamp(Math.round(x / .5) + 72, 0, 144) + clamp(Math.round(z / .5) + 62, 0, 124) * 145;
function readGround() {
  const g = GRID.ok = new Uint8Array(GRID.w * GRID.d), tight = r => (x, z) => { for (const l of lumps.get(cellOf(x, z)) || []) { if (l.on) continue; if (l.r ? Math.hypot(x - l.x, z - l.z) < l.r + r : Math.hypot(Math.max(0, Math.abs(x - l.x) - l.a), Math.max(0, Math.abs(z - l.z) - l.b)) < r) return true; } return false; }, hard = tight(.3), near = tight(.62);
  for (let j = 0; j < 125; j++) for (let i = 0; i < 145; i++) { const x = (i - 72) * .5, z = (j - 62) * .5; g[i + j * 145] = Math.abs(x) > TOWN.half - .5 || Math.abs(z) > TOWN.deep - .5 || hard(x, z) ? 0 : near(x, z) ? 1 : 2; }
  GRID.cost = new Float32Array(g.length); GRID.from = new Int32Array(g.length); ways.clear();
}
const ways = new Map();
function freeNear(x, z) { const g = GRID.ok, house = houseAt(x, z), i0 = Math.round(x / .5), j0 = Math.round(z / .5); let best = null, bd = 9e9; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const X = (i0 + i) * .5, Z = (j0 + j) * .5, d = Math.hypot(X - x, Z - z); if (d < bd && g[cellAt(X, Z)] && houseAt(X, Z) === house) { bd = d; best = [X, Z]; } } return best || [x, z]; }
function clearLine(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .16); for (let i = 1; i < n; i++) if (GRID.ok[cellAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n)] < 1) return false; return true; }
const STEPS8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
function findWay(ax, az, bx, bz) {                     // corner points with the distance walked so far
  const { ok, cost, from } = GRID, a = freeNear(ax, az), b = freeNear(bx, bz), A = cellAt(...a), B = cellAt(...b), gi = B % 145, gj = B / 145 | 0, heap = [], push = (c, f) => { let i = heap.push([c, f]) - 1; while (i) { const q = i - 1 >> 1; if (heap[q][1] <= f) break; [heap[i], heap[q]] = [heap[q], heap[i]]; i = q; } }, pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; for (let i = 0; ;) { let m = i * 2 + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1][1] < heap[m][1]) m++; if (heap[m][1] >= heap[i][1]) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top[0]; };
  cost.fill(1e9); cost[A] = 0; from[A] = -1; push(A, 0); let hit = false;
  while (heap.length) { const c = pop(); if (c === B) { hit = true; break; } const i = c % 145, j = c / 145 | 0; for (const [x, z, l] of STEPS8) { const X = i + x, Z = j + z; if (X < 0 || Z < 0 || X > 144 || Z > 124) continue; const n = X + Z * 145; if (!ok[n] || x && z && (!ok[c + x] || !ok[c + z * 145])) continue; const k = cost[c] + l * (ok[n] === 1 ? 1.7 : 1); if (k < cost[n] - 1e-4) { cost[n] = k; from[n] = c; push(n, k + Math.hypot(X - gi, Z - gj)); } } }
  let pts = []; if (hit) for (let c = B; c >= 0; c = from[c]) pts.push([(c % 145 - 72) * .5, ((c / 145 | 0) - 62) * .5]); else { const p = houseAt(...a), q = houseAt(...b); if (q && q !== p) pts.push(b, [q.sill.x, q.sill.z], [q.step.x, q.step.z]); else pts.push(b); if (p && q !== p) pts.push([p.step.x, p.step.z], [p.sill.x, p.sill.z]); pts.push(a); } pts.reverse();
  if (hit) { const s = [pts[0]]; let i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 60); while (j > i + 1 && !clearLine(...pts[i], ...pts[j])) j--; s.push(pts[j]); i = j; } pts = s; }
  pts.unshift([ax, az]); pts.push([bx, bz]); const out = [[ax, az, 0]]; for (const q of pts) { const l = out[out.length - 1], d = Math.hypot(q[0] - l[0], q[1] - l[1]); if (d > .01) out.push([q[0], q[1], l[2] + d]); } return out;
}
const onWay = (w, d, out) => { const end = w[w.length - 1]; if (d >= end[2]) { out.x = end[0]; out.z = end[1]; return true; } let i = 1; while (w[i][2] < d) i++; const a = w[i - 1], b = w[i], k = (d - a[2]) / (b[2] - a[2]); out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; out.h = Math.atan2(b[0] - a[0], b[1] - a[1]); return false; };
// ----- Their places and their day -----
const PLACES = {}, CHATS = [[-5.2, 10.8, .4], [5, -4.6, 2], [-17, -2.5, 1.1], [17.2, .2, 0], [1.2, -12.6, 1.6], [-6.2, -3.6, .7], [3.4, 7.2, 2.4], [-18.6, 14.4, 1.3]];
function findPlaces() {                                // once everything has been built
  const P = PLACES, put = (k, x, z, heading, more) => { P[k] = { k, x, z, heading, act: 'stand', ...more }; }, inside = h => SEATS.filter(s => s.house === h), spread = (h, i) => [h.x + (i % 3 - 1) * h.w * .24, h.z + (Math.floor(i / 3) % 2 - .5) * h.d * .3];
  SPOT.stalls.forEach((s, i) => { put('stall' + i, s.x, s.z - 1.05, 0, { act: 'sell' }); put('buy' + i, s.x + .5, s.z + 1.15, Math.PI, { act: 'talk', pair: 'stall' + i }); });
  CHATS.forEach(([x, z, a], i) => [0, 1].forEach(k => { const s = k ? .5 : -.5, X = x + Math.sin(a) * s, Z = z + Math.cos(a) * s; put(`chat${i}.${k}`, X, Z, a + (k ? Math.PI : 0), { act: 'talk', pair: `chat${i}.${1 - k}` }); }));
  const w = SPOT.well, f = SPOT.fire, p = SPOT.pond; put('well', w.x - 1.35, w.z, R, { act: 'draw' }); put('pond', p.x + p.r + .35, p.z - .3, -R, { act: 'fish' }); put('shrine', 0, 4.1, Math.PI, { act: 'look' }); put('chisel', 2.95, .7, -R, { act: 'chisel' }); put('gate', 34.4, 1.8, -R, { act: 'watch' }); put('pile', 30, 13.6, 1.2);
  const ring = SEATS.filter(s => s.house < 0 && Math.hypot(s.x - f.x, s.z - f.z) < 4.5); for (let i = 0; i < 9; i++) { const s = ring[i], a = i / 9 * TURN + .3; s ? put('fire' + i, s.x, s.z, s.heading, { act: 'sit', y: s.y }) : put('fire' + i, f.x + Math.sin(a) * 1.9, f.z + Math.cos(a) * 1.9, a + Math.PI, { act: 'warm' }); }
  const rest = SEATS.filter(s => s.house < 0 && !ring.includes(s)); for (let i = 0; i < 4; i++) { const s = rest[i]; s ? put('bench' + i, s.x, s.z, s.heading, { act: 'sit', y: s.y }) : put('bench' + i, [-9.5, 9.6, -20, 20.4][i], [12.6, 12.4, 1.5, -2][i], [2.6, 3.6, R, -R][i], { act: 'watch' }); }
  for (const [n, id] of [['brew', 7], ['inn', 2]]) { const s = inside(id), h = HOUSES[id]; for (let i = 0; i < 10; i++) { const q = s[i % Math.max(1, s.length)]; if (q && i < s.length) put(n + i, q.x, q.z, q.heading, { act: 'drink', y: q.y }); else { const [x, z] = spread(h, i + 1); put(n + i, x + (i > 5 ? .5 : 0), z + (i > 5 ? .4 : 0), Math.atan2(h.x - x, h.z - z), { act: 'drinkup' }); } } put(n + 'keep', h.x + h.w * .24, h.z - h.out[1] * h.d * .22, h.door, { act: 'sell' }); }
  const used = {}; for (const q of folk) { const h = HOUSES[q.home], n = used[q.home] = (used[q.home] ?? -1) + 1, b = BEDS.filter(b => b.house === q.home)[n], [x, z] = spread(h, n), s = inside(q.home)[n]; b ? put('bed' + q.id, b.x, b.z, b.heading, { act: 'sleep', y: b.y }) : put('bed' + q.id, x, z, h.door + Math.PI, { act: 'sleep', y: .02 });
    if (s && h.kind === 'home') put('home' + q.id, s.x, s.z, s.heading, { act: 'eat', y: s.y }); else { const [X, Z] = spread(h, n + 3); put('home' + q.id, X, Z, h.door, { act: 'stand' }); } const [ox, oz] = h.out; put('door' + q.id, h.step.x + ox * .7 + oz * (n ? 1.7 : -1.7), h.step.z + oz * .7 + ox * (n ? 1.7 : -1.7), h.door, { act: q.work === 'sweep' ? 'sweep' : 'watch' }); }
}
const pairsOf = (day, n) => { const l = folk.filter(p => p.age !== 'k' && !/stall|inn|brew/.test(p.work)).map(p => p.id); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(dice(day, n, i) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function planDay(p, day) {                             // [when, place, what they carry]
  const j = k => (dice(day, p.id, k) - .5) * .022, l = [], add = (t, k, load) => l.push([t, PLACES[k], load || 0]), a = pairsOf(day, 1).indexOf(p.id), b = pairsOf(day, 2).indexOf(p.id), chat = i => i < 16 && i >= 0 ? `chat${i >> 1}.${i & 1}` : 'shrine', eve = dice(day, p.id, 9) < .6;
  add(.008 + dice(p.id, 1) * .03, 'home' + p.id);
  if (p.work.startsWith('stall')) { add(.052 + j(0), p.work); add(.3 + j(1), 'fire' + p.work[5]); add(.36 + j(2), p.work); }
  else if (p.work === 'inn' || p.work === 'brew') { add(.05 + j(0), 'door' + p.id); add(.1 + j(1), p.work + 'keep'); add(.2, 'buy' + (p.work === 'inn' ? 0 : 3)); add(.25, p.work + 'keep'); }
  else if (p.work === 'play') { const s = ['shrine', 'bench0', 'pond', 'chat5.0', 'fire4', 'chat6.1', 'bench1', 'well', 'chat2.0', 'buy1']; for (let i = 0; i < 17; i++) add(.045 + i * .031, s[Math.floor(dice(day, i) * 10 + (p.id === 21 ? 3 : 0)) % 10]); l.forEach((e, i) => { if (i) { const [x, z] = freeNear(e[1].x + (p.id - 20) * .9, e[1].z + (p.id === 20 ? .8 : .2)); e[1] = { k: e[1].k + 'play', x, z, heading: e[1].heading, act: 'play' }; } }); add(.6, 'fire' + (p.id - 13)); add(.655 + j(3), 'home' + p.id); add(.69, 'bed' + p.id); return l; }
  else {
    const first = { sweep: 'door' + p.id, wood: 'pile', water: 'well', fish: 'pond', mason: 'chisel', friar: 'shrine', basket: 'buy' + (p.id === 12 ? 0 : 2), watch: 'gate', idle: 'bench' + (p.id === 15 ? 0 : 1) }[p.work];
    add(.045 + dice(day, p.id, 2) * .03, first); add(.135 + j(1), chat(a)); if (p.work === 'wood' || p.work === 'water') { add(.2 + j(2), first); add(.25 + j(5), 'brewkeep' in PLACES ? 'door' + (p.id === 7 ? 4 : p.id === 8 ? 5 : p.id) : first, 1); } else if (p.work === 'basket') { add(.2 + j(2), 'buy' + (p.id === 12 ? 3 : 1), 1); add(.25 + j(4), 'home' + p.id, 1); } else add(.205 + j(2), first);
    add(.3 + j(3), p.id % 2 ? 'home' + p.id : 'inn' + (p.id >> 1) % 10); add(.365 + j(4), chat(b)); add(.45 + j(5), p.work === 'basket' ? 'buy' + (p.id === 12 ? 1 : 3) : first, p.work === 'basket'); if (p.work === 'wood') add(.52, 'fire' + (p.id === 7 ? 0 : 5), 1);
  }
  if (p.work === 'inn' || p.work === 'brew') add(.735, 'bed' + p.id); else { add(.575 + j(6) * 1.5, (eve ? 'brew' : 'fire') + (eve ? folk.filter(q => q.id < p.id && dice(day, q.id, 9) < .6 && q.age !== 'k' && !/inn|brew/.test(q.work)).length % 10 : folk.filter(q => q.id < p.id && dice(day, q.id, 9) >= .6 && q.age !== 'k' && !/inn|brew/.test(q.work)).length % 6)); add(.7 + j(7) * 1.6, 'bed' + p.id); }
  return l;
}
let wayBudget = 99; const pure = { x: 0, z: 0, h: 0 };
function wayTo(a, b) { const k = `${a.k}${a.x | 0}|${b.k}${b.x * 4 | 0}`; let w = ways.get(k); if (!w) { if (wayBudget-- <= 0) return null; if (ways.size > 900) ways.clear(); ways.set(k, w = findWay(a.x, a.z, b.x, b.z)); } return w; }
function whereNow(p) {                                 // fills `pure`; gives the place if they have arrived, null on the way
  if (p.day !== clock.day) { p.day = clock.day; p.plan = planDay(p, clock.day); } const l = p.plan, t = clock.t; let i = l.length - 1; while (i >= 0 && l[i][0] > t) i--;
  if (i < 0) { const b = PLACES['bed' + p.id]; pure.x = b.x; pure.z = b.z; pure.h = b.heading; p.load = 0; return b; }
  const to = l[i][1], from = i ? l[i - 1][1] : PLACES['bed' + p.id], w = wayTo(from, to); p.load = l[i][2]; if (!w) { pure.x = from.x; pure.z = from.z; pure.h = from.heading; return from; }
  if (onWay(w, (t - l[i][0]) * TOWN.day * p.pace, pure)) { pure.h = to.heading; return to; } return null;
}
// ----- For the others -----
function folkStep(p, x, z, heading = p.heading) { p.x = x; p.z = z; p.want = heading; p.act = p.fear > 0 ? 'scared' : 'stand'; p.sitting = p.asleep = false; }
function folkScare(p, fx, fz) { p.fear = 6; p.asleep = false; if (p.busy) return; const a = Math.atan2(p.x - fx, p.z - fz), [x, z] = freeNear(clamp(p.x - TOWN.x + Math.sin(a) * 6, -34, 34), clamp(p.z + Math.cos(a) * 6, -29, 29)); p.run = { w: findWay(p.x - TOWN.x, p.z, x, z), d: 0, v: 3.3, flee: true }; }
function folkFree(p) { p.busy = false; if (!GRID.ok) return; const at = whereNow(p); p.run = { w: findWay(p.x - TOWN.x, p.z, pure.x, pure.z), d: 0, v: 1.7 }; }
function folkSay(p, text, seconds = 1.8 + text.length * .06, low = false) { p.line = { text, left: seconds, all: seconds, low }; p.talk = seconds; emit('folkSays', p, text); }
// ----- Every frame: where they are, then how they hold themselves -----
const folkEye = new THREE.Frustum(), eyeM = new THREE.Matrix4(), ball3 = new THREE.Sphere(V(0, 0, 0), 1.3); let folkBeat = 0;
on('stage', (s, was) => { if (s === 'town') { readGround(); findPlaces(); wayBudget = 99; folk.forEach(p => { Object.assign(p, { day: -1, busy: false, run: null, fear: 0, ox: 0, oz: 0, line: null }); whereNow(p); p.x = TOWN.x + pure.x; p.z = pure.z; p.heading = p.want = pure.h; }); } });
everyFrame(43, (dt, time) => {
  if (!inTown() || dt <= 0) return; folkBeat++; const m = me(), under = below(m), mx = m.x - TOWN.x, myHouse = houseAt(mx, m.z), cx = camera.position.x - TOWN.x, cz = camera.position.z, eyeHouse = houseAt(cx, cz); if (wayBudget < 3) wayBudget = 3;
  folkEye.setFromProjectionMatrix(eyeM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const p of folk) {
    const ox = p.x, oz = p.z; let at = null; p.fear = Math.max(0, p.fear - dt);
    if (!p.busy) {
      at = whereNow(p); let x = pure.x, z = pure.z, h = pure.h;
      if (p.run) { p.run.d += p.run.v * dt; const there = onWay(p.run.w, p.run.d, pure), X = pure.x, Z = pure.z, H = pure.h; x = X; z = Z; if (!there) h = H; if (there) { if (p.run.flee) { h = p.want; if (p.fear <= 0) folkFree(p); } else { whereNow(p); Math.hypot(pure.x - X, pure.z - Z) < 1.2 ? p.run = null : folkFree(p); } } at = null; }
      p.act = p.run ? (p.fear > 0 ? 'scared' : 'stand') : at ? at.act : 'walk'; p.asleep = p.act === 'sleep'; p.sitting = !!at && at.y !== undefined && !p.asleep; if (at?.y !== undefined) p.seatY = at.y; p.place = at;
      if (at?.pair) { const o = folk.find(q => q.place?.k === at.pair); if (o) h = Math.atan2(o.x - TOWN.x - x, o.z - z); } p.want = h;
      // Making way, for the player first
      let ax = 0, az = 0; if (!p.asleep && !p.sitting) { if (!under) for (const q of players) { const dx = TOWN.x + x + p.ox - q.x, dz = z + p.oz - q.z, d = Math.hypot(dx, dz); if (d < .85 && !q.dead) { const s = d > .05 ? 1 / d : 1; ax += (dx * s || 1) * (.85 - d); az += dz * s * (.85 - d); } } for (const q of folk) if (q !== p && !q.asleep && !q.sitting) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < .5 && d > .001) { ax += dx / d * (.5 - d) * .5; az += dz / d * (.5 - d) * .5; } } }
      const e = Math.min(1, dt * 7), fade = Math.exp(-dt * 1.1); p.ox = clamp((ax || az ? p.ox : p.ox * fade) + ax * e, -1.2, 1.2); p.oz = clamp((ax || az ? p.oz : p.oz * fade) + az * e, -1.2, 1.2);
      const tx = TOWN.x + x + p.ox, tz = z + p.oz, far = Math.hypot(tx - p.x, tz - p.z), k = far > 4 ? 1 : 1 - Math.exp(-dt * 9); p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; if (Math.abs(p.ox) + Math.abs(p.oz) > .03 && !at?.y) pushOut(p, TOWN.x, .22);
      if (far > 4) p.heading = p.want;
    }
    const X = p.x - TOWN.x, moved = Math.hypot(p.x - ox, p.z - oz), v = moved > 1 ? 0 : moved / dt; p.speed += (v - p.speed) * (1 - Math.exp(-dt * 10)); p.gait += moved < 1 ? moved / p.size / (.6 + .36 * p.speed / p.size) : 0;
    p.heading += clamp(angleTo(p.heading, p.want), -dt * 6, dt * 6);
    // Doors: open for whoever comes, shut behind them
    if (p.speed > .3) for (const h of HOUSES) if (Math.abs(X - h.sill.x) < 1.5 && Math.abs(p.z - h.sill.z) < 1.5) h.folk = .7;
    // Is there anything to see?
    const d = p.far = Math.hypot(X - cx, p.z - cz); if ((folkBeat + p.id) % 9 === 0 || p.house === undefined) p.house = houseAt(X, p.z, -.1) || null; const h = p.house;
    ball3.center.set(p.x, 1, p.z); const see = !under && d < 62 && !(h && h !== eyeHouse && h !== myHouse && h.open < .05 && d > 7) && folkEye.intersectsSphere(ball3);
    if (see !== p.shown) { p.shown = see; see ? town.add(p.body) : town.remove(p.body); p.wait = 0; p.late = 1; }
    if (!see) { p.late += dt; continue; } p.late = (p.late || 0) + dt; const every = d < 13 ? 1 : d < 26 ? 2 : 4; if (every > 1 && (folkBeat + p.id) % every && p.wait) continue; p.wait = 1; poseFolk(p, Math.min(p.late, .5), time, m, d); p.late = 0;
  }
  for (const h of HOUSES) { if (h.folk > 0) { h.folk -= dt; if (h.open < 1) { h.open = Math.min(1, h.open + dt * 3.2); h.byFolk = true; } } else if (h.byFolk) { if (players.some(q => Math.hypot(q.x - TOWN.x - h.sill.x, q.z - h.sill.z) < 1.2)) continue; h.open = Math.max(0, h.open - dt * 2.2); if (!h.open) h.byFolk = false; } }
  chatter(dt, m, mx, myHouse, under);
});
const _A = V(0, 0, 0), _B = V(0, 0, 0), _C = V(0, 0, 0), armPose = [[0, 0, 0], [0, 0, 0]];
function poseFolk(p, dt, time, m, d) {
  const u = p.u, k = p.size, e = r => 1 - Math.exp(-dt * r), speed = p.speed / k, walkTo = smooth(speed, .12, .6), old = p.age === 'o' ? 1 : 0, act = p.act, talking = p.talk > 0; p.talk = Math.max(0, p.talk - dt);
  p.walk += (walkTo - p.walk) * e(9); p.sit += ((p.sitting ? 1 : 0) - p.sit) * e(4.5); p.lie += ((p.asleep ? 1 : 0) - p.lie) * e(3.2); if (p.asleep && p.lie > .98) p.lie = 1; const w = p.walk, s = p.sit, still = 1 - w, run = smooth(speed, 2, 3.2);
  const c = (p.gait % 1 + 1) % 1, swing = Math.cos(c * TURN) * w, breath = Math.sin(time * (p.asleep ? 1.1 : 1.7) + p.id), beat = time + p.id * 1.7, length = .6 + .36 * speed, duty = .6 - run * .12, half = Math.min(.44, duty * length / 2) * w;
  // What the hands want: right, left, in the space of the chest
  const [r, l] = armPose; let hold = 0, bend = old * .16 + run * .1, tw = 0, crouch = 0, nod = 0, tool = false, mug = false; r[0] = -.25; r[1] = -.31; r[2] = .07; l[0] = .25; l[1] = -.31; l[2] = .07;
  if (s > .5) { r[0] = -.13; r[1] = -.2; r[2] = .3; l[0] = .13; l[1] = -.2; l[2] = .3; hold = 1; }
  if (act === 'talk' || talking) { const g = talking ? 1 : .15, a = Math.sin(beat * 2.3) * Math.sin(beat * .9 + 1); hold = Math.max(hold, .85); r[0] = -.2 - .08 * a * g; r[1] = -.2 + (.16 + .12 * a) * g; r[2] = .24 + .06 * Math.sin(beat * 3.1) * g; if (s < .5) { l[0] = .06; l[1] = -.24; l[2] = .16; } if (p.line?.low) { r[0] = -.07; r[1] = .3; r[2] = .17; bend += .14; } nod = Math.sin(beat * 2.1) * .05; }
  if (act === 'sell') { hold = 1; const a = Math.sin(beat * .8); l[0] = .2; l[1] = -.2; l[2] = .34; r[0] = -.16 - .16 * a; r[1] = -.15 + .12 * Math.max(0, Math.sin(beat * .55)); r[2] = .37; bend += .1; tw = a * .16; }
  if (act === 'warm') { hold = 1; const a = Math.sin(beat * 2.6) * .015; r[0] = -.12; r[1] = -.03 + a; r[2] = .38; l[0] = .12; l[1] = -.03 - a; l[2] = .38; bend += .1; }
  if (act === 'watch' || act === 'look') { hold = .9; r[0] = -.05; r[1] = -.24; r[2] = act === 'look' ? .2 : -.16; l[0] = .05; l[1] = -.24; l[2] = r[2]; }
  if (act === 'eat') { hold = 1; const a = smooth(Math.sin(beat * 1.2), .2, .9); r[0] = -.12 + .08 * a; r[1] = -.1 + .37 * a; r[2] = .3 - .12 * a; bend += .1; nod = a * .1; }
  if ((act === 'drink' || act === 'drinkup') && p.mug) { mug = true; hold = 1; const a = smooth(Math.sin(beat * .7), .75, .95) * (talking ? 0 : 1), y = Math.sin(beat * 2.2) * .02; r[0] = -.16 + .12 * a; r[1] = -.08 + .33 * a + y; r[2] = .32 - .12 * a; nod = -a * .25; }
  if (act === 'play') { hold = .6; const a = Math.abs(Math.sin(beat * 5)); r[1] = -.1 + .4 * a; l[1] = -.1 + .4 * Math.abs(Math.cos(beat * 4)); r[0] = -.32; l[0] = .32; crouch = .05 * a * still; }
  if (act === 'draw') { hold = 1; const a = Math.sin(beat * 2.4); r[0] = -.08; r[1] = .02 + .16 * a; r[2] = .33; l[0] = .08; l[1] = .02 - .16 * a; l[2] = .33; bend += .12 + .05 * a; }
  if (act === 'chisel') { hold = 1; tool = true; const a = Math.pow(Math.max(0, Math.sin(beat * 5)), 3) * (Math.sin(beat * .6) > -.4 ? 1 : 0); l[0] = .06; l[1] = .1; l[2] = .4; r[0] = -.12; r[1] = .16 + .16 * a; r[2] = .32 - .14 * a; }
  if (act === 'scared') { hold = 1; r[0] = -.1; r[1] = .3; r[2] = .2; l[0] = .1; l[1] = .32; l[2] = .18; bend += .22; crouch = still * .13; }
  if (act === 'sleep') { hold = 1; r[0] = -.1; r[1] = -.1; r[2] = .15; l[0] = .1; l[1] = -.16; l[2] = .15; }
  if (p.tool && p.work === 'sweep' && act === 'sweep') { tool = true; hold = 1; const a = Math.sin(beat * 2.7); _A.set(.1 + a * .3, .02 + .05 * Math.max(0, Math.cos(beat * 2.7)), .72); _B.set(-.1 - a * .05, 1.42, .2); _C.copy(_B).sub(_A).normalize(); p.tool.position.copy(_A); p.tool.quaternion.setFromUnitVectors(UP, _C); r[0] = _A.x + _C.x * 1.28; r[1] = _A.y + _C.y * 1.28 - 1.2; r[2] = _A.z + _C.z * 1.28; l[0] = _A.x + _C.x * .92; l[1] = _A.y + _C.y * .92 - 1.2; l[2] = _A.z + _C.z * .92; tw = a * .14; bend += .08; }
  if (p.work === 'fish' && act === 'fish') { tool = true; hold = 1; _C.set(.05, .52 + .03 * Math.sin(beat), .85).normalize(); p.tool.position.set(0, .95, .22); p.tool.quaternion.setFromUnitVectors(UP, _C); r[0] = _C.x * .1; r[1] = -.25 + _C.y * .1; r[2] = .22 + _C.z * .1; l[0] = _C.x * .42; l[1] = -.25 + _C.y * .42; l[2] = .22 + _C.z * .42; }
  if (p.load) { tool = true; if (p.work === 'water') { r[0] = -.3; r[1] = -.36; r[2] = .03; hold = 1; tw = .08; } else { hold = 1; const y = p.work === 'wood' ? .98 : .92; p.tool.position.set(0, y, .3); p.tool.quaternion.identity(); r[0] = -.17; r[1] = y - 1.2; r[2] = .3; l[0] = .17; l[1] = y - 1.2; l[2] = .3; bend -= .08; } }
  if (p.tool) p.tool.visible = tool; if (p.mug) p.mug.visible = mug;
  p.bend += (bend - p.bend) * e(5); p.hold += (hold - p.hold) * e(6); const q = e(11); for (let i = 0; i < 3; i++) { p.armR[i] += (r[i] - p.armR[i]) * q; p.armL[i] += (l[i] - p.armL[i]) * q; } p.tw = (p.tw || 0) + (tw - (p.tw || 0)) * e(8);
  // Hips, back, legs
  const lie = p.lie, bounce = -.02 * Math.cos((c - .05) * TURN * 2) * w, idle = still * (1 - s) * (1 - lie), hy = Math.min(.945 - .02 * w + bounce - crouch, 9) * (1 - s) + s * (p.seatY / k + .095), H = u.hips; H.position.set(Math.sin(beat * .6) * .012 * idle, hy, 0);
  H.rotation.set(p.bend * .2, swing * .08 + p.tw * .3, Math.sin(c * TURN) * w * .035); u.torso.rotation.set(p.bend * .4 + w * .02, -swing * .08 + p.tw * .35, 0); u.chest.rotation.set(p.bend * .4 + breath * .012, -swing * .08 + p.tw * .35, 0); u.chest.scale.set(1 + breath * .006, 1, 1 + breath * (p.asleep ? .03 : .014));
  for (let i = 0; i < 2; i++) { const side = i ? 1 : -1, leg = u.legs[i]; if (lie > .5) { leg.hip.rotation.set(-.05 - .06 * i, 0, side * .03); leg.knee.rotation.set(.1 + .08 * i, 0, 0); leg.foot.rotation.set(.5, 0, 0); continue; } let z = 0, y = ANKLE, a = 0; if (w > .02) { const o = stride((c + i * .5) % 1, half, duty, 0); z = o[0]; y += (o[1] - ANKLE) * w; a = o[2] * w; } solveLeg(H, leg, side * (.1 - .02 * w), y, z * (1 - s) + s * (.38 + .05 * i), side * .12, a * (1 - s)); }
  // Head: they look at whoever comes near, or at whom they talk to
  let gx = nod, gy = 0; const lx = m.x - p.x, lz = m.z - p.z, md = Math.hypot(lx, lz); if (!p.asleep) { if (md < 3.6 && act !== 'scared') { gy = angleTo(p.heading, Math.atan2(lx, lz)); gx += clamp((1.62 * k - 1.55) / Math.max(md, .6), -.5, .3); if (Math.abs(gy) > 1.6) gy = 0; } else if (still > .5) { gy = Math.sin(beat * .37) * Math.sin(beat * .23) * .5; if (act === 'look') { gx = -.55; gy *= .3; } if (act === 'chisel' || act === 'sweep' || act === 'fish') { gx = .22; gy = 0; } } } else gy = p.id % 2 ? .3 : -.25;
  const n = e(5); p.gaze[0] += (gx - p.gaze[0]) * n; p.gaze[1] += (gy - p.gaze[1]) * n; u.head.rotation.set(clamp(p.gaze[0] - p.bend * .7, -.8, .6), clamp(p.gaze[1] - p.tw * .6, -1.15, 1.15), 0, 'YXZ');
  u.arms.forEach((arm, i) => { const side = i ? 1 : -1, g = Math.cos((c + i * .5) * TURN) * w; arm.shoulder.rotation.set(g * (.38 + run * .4), 0, side * (.09 + breath * .008)); arm.elbow.rotation.set(-.2 - w * .1 - run * 1 - Math.max(0, -g) * .3, 0, 0); _A.fromArray(i ? p.armL : p.armR); _A.y -= 0; armTo(arm, side, _A, p.hold, .75); const fist = tool || mug ? .9 : .15; grip(arm, side, null, fist); });
  if (mug) { _t.copy(u.chest.quaternion).multiply(u.arms[0].shoulder.quaternion).multiply(u.arms[0].elbow.quaternion).invert(); p.mug.quaternion.copy(_t); const a = clamp(-u.head.rotation.x * 1.6, 0, .9); p.mug.rotateX(-a); }
  // Face
  if (d < 14) { const f = u.face; p.blink -= dt; if (p.blink < -.13) p.blink = 1.4 + dice(folkBeat, p.id) * 3.5; const lid = p.asleep ? 1 : p.blink < 0 ? Math.sin(Math.min(1, -p.blink / .13) * Math.PI) : old * .15, open = talking ? Math.max(0, .45 + .5 * Math.sin(time * 17 + p.id) * Math.sin(time * 6.3)) : act === 'scared' ? .7 : act === 'eat' ? .15 + .15 * Math.sin(time * 7) : 0; f.jaw.rotation.x = open * .22; f.jaw.position.set(0, .075, .02); f.gape.scale.set(1, .02 + open, .35 + open * .6); for (let i = 0; i < 2; i++) { const side = i ? 1 : -1; f.lids[i].scale.set(1, Math.max(.01, lid), 1); f.brows[i].rotation.z = act === 'scared' ? -side * .35 : 0; f.brows[i].position.y = .156 + (talking ? .003 * Math.sin(beat * 3) : 0) + (act === 'scared' ? .006 : 0); f.eyes[i].position.x = side * .031 + clamp(p.gaze[1] * .003, -.004, .004); } }
  // In the world: upright, or on the back in bed with the head where the pillow is
  const b = p.body; b.position.set(p.x - TOWN.x, 0, p.z); if (lie > .02) { const a = p.asleep ? p.want : p.heading, L = lie * lie * (3 - 2 * lie), o = .88 * k * L; b.position.x -= Math.sin(a) * o; b.position.z -= Math.cos(a) * o; b.position.y = L * ((p.asleep ? p.seatY : .3) + .1 * k); b.rotation.set(-R * L, a + Math.PI * L, 0, 'YXZ'); } else b.rotation.set(0, p.heading, 0, 'YXZ');
  u.body.castShadow = d < 14; if (p.asleep) u.arms[0].shoulder.rotation.y += 0;
}
