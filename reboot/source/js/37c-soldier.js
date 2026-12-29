// ---------- The soldier in his hand: one of Alexander's own men ----------
// Made for the first scene: he hangs from the king's left hand, he is thrown, he lies at your boots, he takes hold of your ankle.
// soldier.eye gives where he looks from; soldier.eyeUp is the top of his head, for a camera that lies on its side with him.
const SOLDIER = { fly: 2.7, size: .97, wind: 1.25, let: .55, near: .85 };      // wind: seconds of slow drawing back before the move's own zero; let: when the hand opens

// ----- His body -----
function makeSoldierBody() {
  const was = detail; detail = { seg: 18, sub: 1 }; const rig = makeRig(), { part, hips, torso, chest, head, legs, arms, face, spine, skirt, armOf } = rig, skin = 0xcfa083, QUILT = ['quilt', 5, 12], LEATHER = ['leather', 2, 8], WOOL = ['wool', 6, 14];
  const pad = worn(0x7c6848, { mudTop: .75, blood: .3 }), MAILED = worn(0x565d63, { mudTop: .7, blood: .4 }), cloth = worn(0xa89c84, { mudTop: 1.15, blood: .7 }), red = (x, y, z) => mixed(0x8a2a24, 0x9a8570, .75 * blotch(x * 2.4, y * 2.2, 0) * .8), dark = 0x33241a;
  part(loft([[.86, .095, .078], [.93, .156, .112, -.005], [1.0, .15, .104], [1.08, .142, .098], [1.17, .156, .11], [1.27, .184, .128, .008], [1.36, .2, .124, .006], [1.43, .199, .1], [1.475, .15, .084, -.008], [1.505, .08, .07, -.008]], { square: .15, sub: 2 }), MAILED, spine, RINGS);
  part(loft([[1.445, .098, .084, -.008], [1.49, .074, .073, -.008], [1.505, .072, .07, -.007]], { gap: () => .3 }), pad, chest, QUILT);      // the padded collar, torn open at the throat
  part(loft([[1.44, .07, .064, -.006], [1.5, .057, .057, -.004], [1.55, .0525, .055, -.002], [1.6, .054, .058, .004]], { sub: 2 }), (x, y, z) => { const c = tint(skin, .74 + .2 * smooth(y, 1.6, 1.5)); return z > .02 && Math.abs(y - 1.535) < .02 ? c.lerp(new THREE.Color(0x8c3a34), .6 * blotch(x * 5, y * 6, 1)) : c; }, (x, y) => [chest, head, smooth(y, 1.5, 1.58)]);
  for (const s of [-1, 1]) part(strand([[s * .03, 1.6, .035], [s * .022, 1.54, .049], [s * .01, 1.475, .055]], .0065, .3, 5, 5), tint(skin, .86), (x, y) => [chest, head, smooth(y, 1.5, 1.58)]);      // the cords of his neck
  // The surcoat: his lord's cross, washed out by years of rain.
  const coat = [[1.0, .16, .115], [1.08, .153, .108], [1.17, .166, .12], [1.27, .193, .137, .008], [1.36, .207, .134, .006], [1.44, .172, .108, 0]], over = frontOf(coat, .15);
  part(loft(coat, { square: .15, sub: 2, wave: (a, y) => .024 * Math.sin(a * 6 + y * 30) * smooth(1.37 - y, 0, .2) }), cloth, spine, ['linen', 9, 18]);
  const band = (at0, nx, ny) => { const g = laid(-1, 1, 0, 1, nx, ny, () => 0, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y] = at0(p.getX(i), p.getY(i)); p.setXYZ(i, x, y, over(x, y) + .007); } g.computeVertexNormals(); return g; }, arm = v => .02 + .02 * v * v;
  for (const [far] of [[1.4], [1.08]]) part(band((u, v) => [u * arm(v), 1.27 + (far - 1.27) * v], 3, 7), red, spine, ['linen', 2, 5]); for (const e of [1, -1]) part(band((u, v) => [e * (.015 + .1 * (u + 1) / 2), 1.27 + (v * 2 - 1) * arm((u + 1) / 2)], 7, 3), red, spine, ['linen', 5, 2]);
  part(loft([[.6, .214, .178, -.014], [.74, .2, .16, -.014], [.92, .176, .135, -.01], [1.03, .153, .108]], { gap: () => .16, wave: folds(9, 1.0, .6, .03) }), MAILED, skirt(.92, 1.0), RINGS);
  part(loft([[.52, .206, .172, -.014], [.62, .2, .165, -.014], [.7, .19, .152, -.014]], { gap: () => .2, wave: folds(8, 1.0, .5, .04) }), pad, skirt(.94, 1.0), QUILT);
  part(loft([[.4, .238, .208, -.014], [.55, .226, .19, -.014], [.72, .21, .17, -.014], [.92, .185, .142, -.01], [1.035, .159, .115]], { gap: () => .26, wave: folds(8, 1.02, .4, .09), seg: 30, sub: 2 }), cloth, skirt(.94, 1.0), RAGS(1.04, .4));
  part(loft([[1.005, .166, .12], [1.045, .162, .116]], { square: .15, sub: 1 }), 0x4b2f1f, spine, LEATHER); part(at(box(.05, .044, .012), 0, 1.025, .122), 0x7d7668, hips); part(at(box(.026, .16, .008), .04, .94, .134, -.1, 0, .06), 0x4b2f1f, hips);
  part(at(box(.075, .085, .04), .135, .955, .085, 0, .5), 0x5a3a24, hips, LEATHER);
  legs.forEach((leg, i) => {
    const s = i ? 1 : -1, x = s * .095, w = (px, y) => y > .7 ? [leg.hip, hips, smooth(y, .85, .99)] : [leg.knee, leg.hip, smooth(y, .44, .57)], ankle = (px, y) => [leg.foot, leg.knee, smooth(y, .07, .14)];
    part(loft([[.3, .06, .072, -.02, x], [.44, .053, .057, -.004, x], [.5, .058, .064, .008, x], [.56, .058, .062, .004, x], [.66, .07, .076, 0, x], [.78, .078, .083, 0, x], [.88, .082, .087, -.004, x * .97], [.94, .067, .078, -.008, x * .85]]), worn(0x4d4338, { mudTop: .8, blood: .2 }), w, WOOL);
    part(loft([[.05, .052, .058, -.004, x], [.12, .05, .055, -.004, x], [.2, .056, .063, -.012, x], [.31, .066, .077, -.02, x], [.38, .067, .076, -.014, x], [.415, .071, .078, -.008, x]], { wave: (a, y) => .03 * Math.exp(-((y - .14) ** 2) / .0014) * Math.sin(y * 230) }), mud(dark, .02, .35), ankle, LEATHER);
    for (const y of [.18, .25, .32]) part(loft([[y, .062 + (y - .18) * .06, .07 + (y - .18) * .1, -.015, x], [y + .013, .0635 + (y - .18) * .06, .0715 + (y - .18) * .1, -.015, x]], { sub: 1, seg: 12 }), 0x5a3a24, leg.knee, LEATHER);
    part(footShape(x + s * .006), mud(dark, -.02, .2), leg.foot, LEATHER); part(at(box(.09, .016, .2), x + s * .006, .008, .07), 0x15100c, leg.foot); part(at(box(.078, .022, .06), x + s * .004, .011, -.045), 0x15100c, leg.foot);
  });
  arms.forEach((a, i) => { const s = i ? 1 : -1;
    part(loft([[.9, .04, .044, .011, s * .25], [.94, .044, .048, .008, s * .248], [1.03, .05, .053, .002, s * .243], [1.12, .049, .052, -.006, s * .24], [1.2, .054, .06, 0, s * .23]], { sub: 2, wave: (q, y) => .03 * Math.sin(q * 4 + y * 40) }), pad, armOf(i), QUILT);
    part(loft([[1.16, .061, .067, -.001, s * .234], [1.22, .061, .067, 0, s * .228], [1.31, .063, .07, 0, s * .218], [1.4, .073, .078, 0, s * .203], [1.455, .055, .062, -.004, s * .18], [1.48, .013, .022, -.004, s * .16]], { sub: 2 }), MAILED, armOf(i), RINGS);
    part(loft([[.878, .033, .037, .012, s * .251], [.89, .036, .041, .012, s * .251], [.915, .036, .04, .011, s * .25]], { wave: (q, y) => .06 * Math.sin(q * 5 + y * 90) }), worn(0xa49a84, { blood: .6 }), a.elbow, ['linen', 5, 26]);      // a shirt cuff, black with sweat
    soldierHand(rig, i, skin); });
  soldierFace(rig, skin); const m = rig.finish(); m.userData.size = SOLDIER.size; m.scale.setScalar(SOLDIER.size); detail = was; return m;
}
// Hands seen from very near: jointed fingers, knuckles rubbed raw, nails with earth under them.
function soldierHand(rig, i, skin) {
  const s = i ? 1 : -1, hx = s * .252, a = rig.arms[i], { part } = rig, F = 1.02, fleshy = (x, y, z) => { const c = tint(skin, .93), back = (x - hx) * s; c.lerp(new THREE.Color(0x54402e), .38 * blotch(x * 6, y * 5, z * 6)); if (back > .008 && Math.abs(y - .79) < .012) c.lerp(new THREE.Color(0x93382c), .55 * blotch(x * 3, y, z * 9 + 1)); return c.multiplyScalar(back < -.006 ? 1.06 : .97); }, cap = (r, l) => new THREE.CapsuleGeometry(r * F, l, 3, 8);
  part(loft([[.777, .0125, .036, .017, hx], [.79, .0165, .041, .017, hx], [.81, .019, .0415, .016, hx], [.835, .0195, .037, .014, hx], [.858, .0195, .029, .012, hx], [.885, .021, .0265, .011, hx]], { square: .25, seg: 16, sub: 2 }), fleshy, (x, y) => [a.wrist, a.elbow, smooth(y, .845, .872) * .6]);
  [[-.0135, .86, .0084], [.0065, 1.03, .0092], [.0268, 1.0, .0095], [.0465, .9, .0092]].forEach(([z, l, r], k) => { const y1 = .7865, y2 = .749;
    part(at(cap(r, .034), hx, (y1 + y2) / 2, z), fleshy, a.fingers); part(at(oval(.0062, .0085, .0082), hx + s * .0095, .787, z), fleshy, a.wrist); part(at(oval(r * .98, r * 1.05, r * 1.02), hx + s * .0012, y2, z), fleshy, a.tips);
    part(at(cap(r * .92, .02 * l), hx - s * .0008, y2 - .0145 * l, z), fleshy, a.tips); part(at(cap(r * .82, .014 * l), hx - s * .004, y2 - .035 * l, z, 0, 0, s * .22), fleshy, a.tips); part(at(oval(.0022, .0062, .0052), hx + s * .0035, y2 - .0405 * l, z, 0, 0, s * .22), 0xb79a80, a.tips); part(at(oval(.0024, .0014, .0046), hx + s * .0028, y2 - .0462 * l, z, 0, 0, s * .22), 0x2a1c14, a.tips);
    part(strand([[hx + s * .0155, .79, z], [hx + s * .0185, .825, .014 + (z - .016) * .72], [hx + s * .0165, .862, .012 + (z - .016) * .4]], .0026, .4, 4, 4), tint(skin, .86), a.wrist); });      // the cords over the back of the hand
  part(at(oval(.013, .026, .017), hx - s * .008, .82, .045, .35, 0, -s * .2), fleshy, a.wrist); part(at(cap(.0112, .024), hx - s * .012, .798, .0585, .5, 0, -s * .25), fleshy, a.wrist); part(at(cap(.0098, .017), hx - s * .0165, .772, .0665, .16, 0, -s * .12), fleshy, a.wrist); part(at(oval(.0055, .0075, .0025), hx - s * .0165, .764, .0765, .1), 0xb79a80, a.wrist);
}
// About thirty, unshaven, grey with fear: eyes too wide, the brows drawn up in the middle, blood from the nose.
function soldierFace(rig, skin) {
  const { part, head, face } = rig, skull = sculptHead({ jaw: .98, nose: 1.02, age: 1.1, fine: 4 }), p = skull.attributes.position, surface = skull.clone(), bump = (d, s) => Math.exp(-d * d / (2 * s * s)), hair = 0x4a3524; surface.userData = skull.userData;
  const base = new THREE.Color(skin), GREY = new THREE.Color(0xb7a596), SHADE = new THREE.Color(0x6e4c3c), STUB = new THREE.Color(0x4c3d33), DIRT = new THREE.Color(0x33271e), GORE = new THREE.Color(0x6a140e), jawed = (x, y, z) => [head, face.jaw, smooth(1.6165 - y, 0, .005) * smooth(z, .0, .04)];
  part(skull, (x, y, z) => { const c = base.clone(), ax = Math.abs(x); if (z < 0) return c; c.lerp(GREY, .4); c.lerp(SHADE, .5 * bump(ax - .05 + (y - 1.632) * .5, .012) * bump(y - 1.634, .013) + .35 * bump(ax - .013, .004) * bump(y - 1.665, .02) + .35 * smooth(ax, .058, .07) * bump(y - 1.735, .02) + .5 * smooth(1.585, 1.571, y));
    if (Math.abs(ax - .031) < .025 && Math.abs(y - 1.69) < .017) c.lerp(new THREE.Color(0x6a3a3a), .5); if (y > 1.728 && y < 1.768 && ax < .05) c.lerp(SHADE, .42 * Math.max(0, Math.sin((y + ax * .12) * 560)));      // furrows in the brow
    if (z > .08 && ax < .024 && Math.abs(y - 1.6135) < .0085) c.lerp(new THREE.Color(0x8a5a54), .7); c.lerp(STUB, .42 * smooth(1.642 - y, 0, .02) * (z > .085 && ax < .02 && y > 1.605 ? .3 : 1)); c.lerp(DIRT, .5 * smooth(blotch(x * 3.4 + 1, y * 3.1, 2), .55, .95));
    c.lerp(GORE, .9 * bump(x - .0085, .0042) * smooth(y, 1.6, 1.606) * (1 - smooth(y, 1.64, 1.645)) * smooth(z, .06, .08) + .85 * bump(x + .046 + (y - 1.72) * .12, .006) * smooth(y, 1.625, 1.65) * (1 - smooth(y, 1.765, 1.785))); return c; }, jawed);
  const faceZ = (x, y) => { let best = 9, z = .09; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .02) { const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2; if (d < best) { best = d; z = p.getZ(i); } } return z; };
  for (const [k, s] of [[0, -1], [1, 1]]) { const e = s * .031;
    part(at(oval(.0156, .0096, .0088), e, 1.691, .082, 0, s * .2), 0xe9ddd2, head); part(at(oval(.0068, .0072, .0038), e - s * .001, 1.691, .0896, 0, s * .12), 0x55707c, face.eyes[k]); part(at(oval(.0028, .003, .0028), e - s * .001, 1.691, .0924, 0, s * .12), 0x0a0708, face.eyes[k]); part(at(oval(.0014, .0014, .001), e + .002, 1.6938, .0952), 0xffffff, face.eyes[k]);
    for (const [bone, up] of [[face.lids[k], 1], [face.lows[k], -1]]) part(at(new THREE.SphereGeometry(1, 12, 4, 0, TURN, 0, R * .98).scale(.0176, .0122 * up, .0115), e, 1.691, .0818, 0, s * .2), tint(skin, up > 0 ? .74 : .66), bone);
    part(strand([[s * .0095, 1.712, .101], [s * .024, 1.717, .0995], [s * .04, 1.7165, .0915], [s * .053, 1.709, .077]], .0052, .8, 8, 5), tint(hair, .8), face.brows[k], ['hair', 1, 1]);
    part(at(oval(.007, .02, .0135), s * .081, 1.684, -.005, -.15, s * .2), tint(skin, .66), head); part(strand([[.0815, 1.688, .012], [.0865, 1.703, .002], [.0885, 1.705, -.013], [.0885, 1.692, -.021], [.086, 1.676, -.017], [.082, 1.662, -.004]].map(([x, y, z]) => [s * x, y, z]), .0044, .15, 9, 4), tint(skin, .92), head);
    part(strand([[0, 1.6175, .1015], [s * .009, 1.619, .1005], [s * .019, 1.6155, .094], [s * .025, 1.613, .087]], .0032, .7, 6, 4), 0x91605a, x => [head, face.lips[k], smooth(Math.abs(x), .006, .022)]); part(strand([[0, 1.6085, .1005], [s * .009, 1.6085, .0995], [s * .018, 1.611, .094], [s * .025, 1.613, .087]], .0037, .7, 6, 4), 0x8a5850, x => [face.jaw, face.lips[k], smooth(Math.abs(x), .01, .024) * .6]); }
  part(at(oval(.0205, .0125, .008), 0, 1.6125, .093), 0x1a0605, face.gape); part(at(box(.026, .0055, .004), 0, 1.6195, .0995), 0xcfc3a4, face.gape); part(at(box(.022, .0045, .004), 0, 1.6045, .0985), 0xbfb394, face.gape);
  // Hair cropped for a helmet, stuck together with sweat.
  part(shell(surface, (x, y, z) => y > (z > .045 ? 1.762 : z > -.012 ? 1.705 : 1.615), (x, y, z) => .009 + .004 * blotch(x * 4, y * 4, z * 4)), hair, head, ['hair', 5, 6]);
  aside(4711, () => { for (let i = 0; i < 46; i++) { const a = rand() * TURN, up = between(.15, 1.25), n = V(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)); if (n.z > .35 && n.y < .75) continue; const q = V(n.x * .083, 1.722 + n.y * .094, n.z * .1 - .008), l = between(.02, .042), d = V(n.x * .5 + between(-.5, .5), -.25 + between(-.4, .5), n.z * .4 + between(-.2, .7)).normalize();
    part(strand([[q.x, q.y, q.z], [q.x + n.x * .009 + d.x * l * .5, q.y + n.y * .009 + d.y * l * .5, q.z + n.z * .009 + d.z * l * .5], [q.x + n.x * .006 + d.x * l, q.y + n.y * .006 + d.y * l, q.z + n.z * .006 + d.z * l]], between(.005, .008), .85, 3, 4), tint(hair, between(.7, 1.25)), head, ['hair', 1, 2]); } });
  for (let i = 0; i < 60; i++) { const x = (fleck(i, 1, 2) - .5) * .105, y = 1.572 + fleck(i, 5, 1) * .05 + Math.abs(x) * .3; if (Math.abs(x) < .024 && y > 1.598 && y < 1.626) continue; part(at(box(.0014, .0042, .0016), x, y, faceZ(x, y) + .0004, .3, 0, x * 5), tint(hair, .8), y < 1.612 ? face.jaw : head); }
}
Object.assign(FACES, { terror: [-.0075, -.4, -.4, -.007, .5, -.1], choked: [-.004, -.36, -.18, -.009, .8, .25], dying: [-.004, -.42, .3, -.008, .34, .1], gone: [0, -.12, .52, -.004, .26, .05] });

// ----- The ragdoll: fourteen points held together by bones. Always in its own frame: thrown from (0, 0) towards +z, the player at the end -----
// 0 1 hips (right, left), 2 waist, 3 4 shoulders, 5 head, 6 7 elbows, 8 9 wrists, 10 11 knees, 12 13 ankles
const NECK = .27 * SOLDIER.size, RAG = (() => {
  const k = SOLDIER.size, B = [[0, 1, .19], [0, 2, .1453], [1, 2, .1453], [3, 4, .4], [2, 3, .4383], [2, 4, .4383], [3, 6, .3027], [4, 7, .3027], [6, 8, .2705], [7, 9, .2705], [0, 10, .42], [1, 11, .42], [10, 12, .41], [11, 13, .41]].map(([a, b, l]) => [a, b, l * k]);
  const between2 = [[0, 3, .38, .515], [1, 4, .38, .515], [0, 4, .45, .6], [1, 3, .45, .6], [3, 8, .24, 9], [4, 9, .24, 9], [0, 12, .34, 9], [1, 13, .34, 9], [10, 11, .14, 9], [12, 13, .12, 9], [8, 9, .09, 9], [3, 5, .24, .42], [4, 5, .24, .42], [5, 8, .17, 9], [5, 9, .17, 9], [5, 10, .24, 9], [5, 11, .24, 9]].map(([a, b, lo, hi]) => [a, b, lo * k, hi * k]);
  const mass = [6, 6, 6, 6, 6, 5, 2.2, 2.2, 1.2, 1.2, 3.4, 3.4, 2, 2], r = [.105, .105, .1, .1, .1, .102, .055, .055, .042, .042, .068, .068, .068, .068], total = mass.reduce((a, b) => a + b), inv = mass.map(m => 1 / m);
  return { B, between2, mass, inv, r, total, n: 14 };
})();
const ragDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ragUnit = a => { const l = Math.sqrt(ragDot(a, a)) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; }, ragCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function ragTies(p) {                                   // the bones keep their length; the spine and the folded joints have their limits
  const { B, between2, inv } = RAG; const pull = (a, b, len, d) => { const i = a * 3, j = b * 3, w = inv[a] + inv[b], f = (d - len) / d / w, dx = (p[j] - p[i]) * f, dy = (p[j + 1] - p[i + 1]) * f, dz = (p[j + 2] - p[i + 2]) * f; p[i] += dx * inv[a]; p[i + 1] += dy * inv[a]; p[i + 2] += dz * inv[a]; p[j] -= dx * inv[b]; p[j + 1] -= dy * inv[b]; p[j + 2] -= dz * inv[b]; };
  const far = (a, b) => { const i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2]; return Math.sqrt(x * x + y * y + z * z) || 1e-6; };
  for (const [a, b, lo, hi] of between2) { const d = far(a, b); if (d < lo) pull(a, b, lo, d); else if (d > hi) pull(a, b, hi, d); } for (const [a, b, l] of B) pull(a, b, l, far(a, b));
  { const v = [0, 1, 2].map(c => p[15 + c] - (p[9 + c] + p[12 + c]) / 2), l = Math.sqrt(ragDot(v, v)) || 1e-6, f = 1 - NECK / l; for (let c = 0; c < 3; c++) { p[15 + c] -= v[c] * f * .7; p[9 + c] += v[c] * f * .3; p[12 + c] += v[c] * f * .3; } }
}
function ragBasis(p, right, left, low, high) {          // [left, up, forward] of the hips or the chest
  const g = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], a = g(right), b = g(left), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], o = g(2), y = ragUnit(low ? [o[0] - m[0], o[1] - m[1], o[2] - m[2]] : [m[0] - o[0], m[1] - o[1], m[2] - o[2]]), d = ragDot(x, y); x[0] -= y[0] * d; x[1] -= y[1] * d; x[2] -= y[2] * d; ragUnit(x); return [x, y, ragCross(x, y), m];
}
function ragJoints(p) {                                 // knees and elbows bend one way, thighs and arms stay in their sockets, the head on its neck
  const H = ragBasis(p, 0, 1, true), C = ragBasis(p, 3, 4, false), g = (a, b) => [p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]], push = (a, b, d, l, share) => { for (let c = 0; c < 3; c++) { p[b * 3 + c] += d[c] * l * share; p[a * 3 + c] -= d[c] * l * (1 - share); } };
  const socket = (a, b, M, side, len, lim) => { const v = ragUnit(g(a, b)), w = [ragDot(v, M[0]) * side, ragDot(v, M[1]), ragDot(v, M[2])], q = [clamp(w[0], lim[0], lim[1]), Math.min(w[1], lim[2]), Math.max(w[2], lim[3])]; if (q[0] === w[0] && q[1] === w[1] && q[2] === w[2]) return; ragUnit(q); const d = [0, 1, 2].map(c => M[0][c] * q[0] * side + M[1][c] * q[1] + M[2][c] * q[2] - v[c]); push(a, b, d, len, .72); };
  for (const i of [0, 1]) { const s = i ? 1 : -1; socket(i, 10 + i, H, s, .407, [-.28, .7, .5, -.32]); socket(3 + i, 6 + i, C, s, .294, [-.42, 1, .97, -.5]); }
  { const v = [p[15] - C[3][0], p[16] - C[3][1], p[17] - C[3][2]], l = Math.sqrt(ragDot(v, v)) || 1, up = ragDot(v, C[1]) / l; if (up < .64) { const q = v.map((c, j) => c / l - C[1][j] * up); ragUnit(q); for (let c = 0; c < 3; c++) { const d = (C[1][c] * .64 + q[c] * .7684) * l - v[c]; p[15 + c] += d * .7; p[9 + c] -= d * .15; p[12 + c] -= d * .15; } } }
  const hinge = (a, b, c, M, len, bent) => { // bent: -1 for knees (heel to the back), 1 for elbows (hand to the front)
    const t = ragUnit(g(a, b)), v = ragUnit(g(b, c)), D = 1 - ragDot(M[1], t), sum = [t[0] - M[1][0], t[1] - M[1][1], t[2] - M[1][2]], turn = z => { const f = ragDot(t, z) / Math.max(D, .05); return [z[0] - sum[0] * f, z[1] - sum[1] * f, z[2] - sum[2] * f]; }, z = turn(M[2]), x = turn(M[0]), cz = ragDot(v, z) * bent, cx = ragDot(v, x), wide = bent < 0 ? .16 : .85, dz = cz < (bent < 0 ? .02 : -.12) ? (bent < 0 ? .02 : -.12) - cz : 0, dx = Math.abs(cx) > wide ? Math.sign(cx) * (wide - Math.abs(cx)) : 0; if (!dz && !dx) return;
    const soft = bent > 0 ? .4 : .75, q = ragUnit([0, 1, 2].map(j => v[j] + (z[j] * dz * bent + x[j] * dx) * soft)); push(b, c, [q[0] - v[0], q[1] - v[1], q[2] - v[2]], len, .7); };
  for (const i of [0, 1]) { hinge(i, 10 + i, 12 + i, H, .398, -1); hinge(3 + i, 6 + i, 8 + i, C, .262, 1); }
  // Arms and knees do not pass through the trunk.
  const a = H[3], ax = [C[3][0] - a[0], C[3][1] - a[1], C[3][2] - a[2]], l2 = ragDot(ax, ax) || 1; for (const [i, r] of [[6, .165], [7, .165], [8, .165], [9, .165], [10, .15], [11, .15]]) { const v = [p[i * 3] - a[0], p[i * 3 + 1] - a[1], p[i * 3 + 2] - a[2]], t = clamp(ragDot(v, ax) / l2, 0, 1), d = [v[0] - ax[0] * t, v[1] - ax[1] * t, v[2] - ax[2] * t], l = Math.sqrt(ragDot(d, d)) || 1e-5; if (t > .02 && l < r) for (let c = 0; c < 3; c++) p[i * 3 + c] += d[c] / l * (r - l); }
}
const ragFloor = p => { for (let i = 0; i < 14; i++) if (p[i * 3 + 1] < RAG.r[i]) p[i * 3 + 1] = RAG.r[i]; };
// How he lies in the end: on his right side, half upon his chest, the face and one arm to you. (0, 0) is where you stand, he lies towards -z.
const LAID = (() => {
  const p = Float64Array.from([.52, .11, -1.4, .6, .27, -1.33, .44, .17, -1.27, .19, .102, -1.03, .31, .42, -.86, -.05, .1, -.84, 0.29, .06, -.8, .52, .24, -.72, .2, .045, -.5, .56, .045, -.52, .72, .07, -1.72, .84, .2, -1.03, 1.02, .07, -1.98, 1.1, .1, -1.32]), want = p.slice(); for (const i of [0, 1, 2, 3, 4, 10, 11, 12, 13]) { const x = p[i * 3] + .05, z = p[i * 3 + 2] + .84, c = Math.cos(.42), q = Math.sin(.42); want[i * 3] = p[i * 3] = x * c - z * q - .05; want[i * 3 + 2] = p[i * 3 + 2] = x * q + z * c - .84; }
  for (let n = 0; n < 400; n++) { for (let i = 0; i < 42; i++) p[i] += (want[i] - p[i]) * .02 * (1 - n / 400); ragTies(p); if (n < 370) ragJoints(p); ragFloor(p); } for (let n = 0; n < 60; n++) ragTies(p); ragFloor(p);
  const dx = p[15] + .02, dz = p[17] + SOLDIER.near; for (let i = 0; i < 14; i++) { p[i * 3] -= dx; p[i * 3 + 2] -= dz; } return p;
})();
const ragMiddle = (p, c) => { let s = 0; for (let i = 0; i < 14; i++) s += p[i * 3 + c] * RAG.mass[i]; return s / RAG.total; };
// One whole flight, worked out ahead. Gives the points 60 times a second, the hits, and when all is quiet.
// A limp man in the air: every limb with its own swing and its own lag, joints half bent, slowly turning round himself.
const LONGTURN = 2.3, FLAIL = Array.from({ length: 14 }, () => [0, 0, 0]); Object.assign(FLAIL, { 8: [-2.4, .6, -1.6], 9: [1.5, -1.8, .8], 10: [-1, 1.8, .4], 11: [1.4, -.9, -.6], 12: [-1.4, -.8, -1.8], 13: [1.8, 1.4, .6] });
const SLACK = [[0, 12, .76, 1], [1, 13, .6, 1.7], [3, 8, .53, .8], [4, 9, .36, 1.4], [10, 11, .4, .8], [12, 13, .52, .6]].map(([a, b, l, w]) => [a, b, l * SOLDIER.size, w]);
function goLimp(p, t, k) { for (const [n, [a, b, l, w]] of SLACK.entries()) { const i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = (d - l * (1 + .16 * Math.sin(t * (4.1 + n * .9) + n * 1.9))) / d * .0035 * w * k, u = RAG.inv[a] / (RAG.inv[a] + RAG.inv[b]); p[i] += x * f * u; p[i + 1] += y * f * u; p[i + 2] += z * f * u; p[j] -= x * f * (1 - u); p[j + 1] -= y * f * (1 - u); p[j + 2] -= z * f * (1 - u); } }
const BOUNCE = [.7, .74, .66, .5];
function* flight(from, speed, rise, grip, spin, twist) {
  const h = 1 / 120, p = Float64Array.from(from), q = new Float64Array(42), was = new Float64Array(42), film = [], hits = [], v = [0, 0, 0], mass = RAG.mass, r = RAG.r; const cy = ragMiddle(p, 1), cz = ragMiddle(p, 2), cx = ragMiddle(p, 0);
  for (let i = 0; i < 14; i++) { const x = p[i * 3] - cx, y = p[i * 3 + 1] - cy, z = p[i * 3 + 2] - cz; q[i * 3] = p[i * 3] - (twist * z - LONGTURN * y + FLAIL[i][0]) * h; q[i * 3 + 1] = p[i * 3 + 1] - (rise - spin * z + LONGTURN * x + FLAIL[i][1]) * h; q[i * 3 + 2] = p[i * 3 + 2] - (speed + spin * y - twist * x + FLAIL[i][2]) * h; }
  let calm = 0, rested = 0, lay = 0, slide = -1, end = 0;
  for (let n = 0; n < 1100; n++) {
    if (n % 6 === 5) yield; if (!(n & 1)) film.push(Float32Array.from(p)); const t = n * h; was.set(p); const low = v[1];
    for (let i = 0; i < 42; i++) { const d = (p[i] - q[i]) * .9994; q[i] = p[i]; p[i] += d; if (i % 3 === 1) p[i] -= 9.81 * h * h; }
    goLimp(p, t, slide < 0 ? 1 : Math.max(0, 1 - (t - slide) * 2)); const mx0 = ragMiddle(p, 0), mz0 = ragMiddle(p, 2);
    if (slide >= 0) {                                   // tired, he sinks into the shape he will lie in
      const s = t - slide; lay = Math.min(1, s / 1.15) ** 1.6; const mx = ragMiddle(p, 0) - ragMiddle(LAID, 0), mz = ragMiddle(p, 2) - ragMiddle(LAID, 2), f = .0016 * Math.min(1, s * 4) + .11 * lay; for (let i = 0; i < 14; i++) { const x = LAID[i * 3] + mx - p[i * 3], y = LAID[i * 3 + 1] - p[i * 3 + 1], z = LAID[i * 3 + 2] + mz - p[i * 3 + 2], e = Math.min(f, .009 / Math.sqrt(x * x + y * y + z * z + 1e-9)); p[i * 3] += x * e; p[i * 3 + 1] += y * e; p[i * 3 + 2] += z * e; }
      if (lay > .2) { const damp = 1 - .06 * lay; const vx = ragMiddle(p, 0) - ragMiddle(q, 0), vz = ragMiddle(p, 2) - ragMiddle(q, 2); for (let i = 0; i < 14; i++) { q[i * 3] = p[i * 3] - vx - (p[i * 3] - q[i * 3] - vx) * damp; q[i * 3 + 1] = p[i * 3 + 1] - (p[i * 3 + 1] - q[i * 3 + 1]) * damp; q[i * 3 + 2] = p[i * 3 + 2] - vz - (p[i * 3 + 2] - q[i * 3 + 2] - vz) * damp; } }
    }
    for (let k = 0; k < 6; k++) { if (k === 1) ragJoints(p); ragTies(p); ragFloor(p); }
    { const dx = mx0 - ragMiddle(p, 0), dz = mz0 - ragMiddle(p, 2); for (let i = 0; i < 14; i++) { p[i * 3] += dx; p[i * 3 + 2] += dz; } }      // muscles and joints cannot push a whole man along
    // The floor holds back whatever drags over it, and throws a falling body up again.
    let touch = 0, core = 0; for (let i = 0; i < 14; i++) if (p[i * 3 + 1] < r[i] + .004) { touch += mass[i]; if (i < 6) core += mass[i]; } v[1] = (ragMiddle(p, 1) - ragMiddle(q, 1)) / h; const hard = -low;
    if (core && hard > .9 && t - calm > .16) {
      const back = hard * (BOUNCE[hits.length] ?? .15); let at = 0; for (let i = 1; i < 14; i++) if (p[i * 3 + 1] - r[i] < p[at * 3 + 1] - r[at]) at = i;
      if (hard > 1.15) hits.push({ t, hard, x: p[at * 3], z: p[at * 3 + 2] }); calm = t; const lift = (back - v[1]) * h; for (let i = 0; i < 14; i++) q[i * 3 + 1] -= lift;
      for (let i = 0; i < 14; i++) if (p[i * 3 + 1] < r[i] + .03) for (const c of [0, 2]) q[i * 3 + c] += (p[i * 3 + c] - q[i * 3 + c]) * .42; { const C = ragBasis(p, 3, 4, false)[2], fold = Math.min(1.3, hard * .26) * h; for (let c = 0; c < 3; c++) { q[6 + c] += C[c] * fold * 2; for (const i of [0, 1, 3, 4]) q[i * 3 + c] -= C[c] * fold * .5; } }      // the blow folds him in the middle
      if (slide < 0 && (hits.length >= 4 || back < .75)) slide = t;
    } else if (touch) { const lose = grip * 9.81 * h * h * Math.min(3.2, RAG.total / touch); for (let i = 0; i < 14; i++) if (p[i * 3 + 1] < r[i] + .004) { const x = p[i * 3] - q[i * 3], z = p[i * 3 + 2] - q[i * 3 + 2], d = Math.sqrt(x * x + z * z), f = d < lose ? 1 : lose / d; q[i * 3] += x * f; q[i * 3 + 2] += z * f; } }
    const gx = ragMiddle(p, 0) - ragMiddle(was, 0), gz = ragMiddle(p, 2) - ragMiddle(was, 2); if (slide >= 0 && t > slide + 1.15 && gx * gx + gz * gz < 2.5e-7) { rested++; if (!end) end = t; if (rested > 24) break; } else { rested = 0; end = 0; }
  }
  return { film, hits, end: end || (film.length - 1) / 60, slide, far: ragMiddle(p, 2) - cz, side: ragMiddle(p, 0) - cx };
}
// From where he is let go: the head leads, the legs trail behind, his back to where he flies.
const THROWN = (() => { const u = [0, .8, .6], f = [0, .6, -.8], x = [-1, 0, 0], put = (a, b, c) => [x[0] * a + u[0] * b + f[0] * c, u[1] * b + f[1] * c, u[2] * b + f[2] * c]; return Float64Array.from([[-.095, -.58, 0], [.095, -.58, 0], [0, -.47, 0], [-.2, -.08, 0], [.2, -.08, 0], [0, .18, .01], [-.31, -.24, .2], [.3, -.27, .2], [-.12, -.12, .36], [.14, -.05, .36], [-.12, -.97, .13], [.13, -.93, .2], [-.13, -1.36, .0], [.15, -1.3, .02]].flatMap(v => put(...v).map(c => c * SOLDIER.size))); })();
const plans = new Map();
const nearPlan = (far, seconds, most = 1) => { let best = null, off = most; for (const { done: d } of plans.values()) if (d) { const o = Math.abs(Math.log(far / d.dist)) / .2 + Math.abs(Math.log(seconds / d.seconds)) / .2; if (o < off) { off = o; best = d; } } return best; };      // one that is almost right can be bent the rest of the way
function planOn(ms = 2.2) { const t = performance.now(); for (const j of plans.values()) if (!j.done) { do j.go.next(); while (!j.done && performance.now() - t < ms); return true; } return false; }
function planThrow(high, far, seconds, whole = true) {                // looks for the speed and the grip of the floor that bring him there in time
  const key = [high, far, seconds].map(v => v.toFixed(2)).join(), known = plans.get(key); if (known && (known.done || !whole)) return known.done; const job = known || { key }; if (!known) { plans.set(key, job); if (plans.size > 9) plans.delete(plans.keys().next().value); job.go = searchThrow(job, high, far, seconds); } if (whole) while (!job.done) job.go.next(); return job.done;
}
function* searchThrow(job, high, far, seconds) {      // in very small steps, so that no picture has to wait
  const from = THROWN.slice(); for (let i = 0; i < 14; i++) from[i * 3 + 1] = Math.max(RAG.r[i], from[i * 3 + 1] + high); for (let n = 0; n < 40; n++) { ragTies(from); if (n < 30) ragJoints(from); if (n % 8 === 7) yield; }
  const want = far + ragMiddle(LAID, 2) - ragMiddle(from, 2); let speed = want / seconds * 1.52, grip = clamp(.24 * want / seconds ** 1.55, .2, 1), best = null, bad = 1e9; const rise = clamp(.55 * seconds + .7, 1.6, 4);
  for (let n = 0; n < 12; n++) { const f = yield* flight(from, speed, rise, grip, 1.9, .9), a = want / f.far, b = seconds / f.end, off = Math.abs(Math.log(a)) + Math.abs(Math.log(b)) * .8 + (f.hits.length < 3 ? .4 : 0); if (off < bad) { bad = off; best = { ...f, a, b, speed, grip }; } if (off < .16 || n > 2 && off < .24) break; speed *= (a / b) ** .8; grip = clamp(grip * (a / b / b) ** .7, .16, 1.4); }
  best.want = want; best.high = high; best.dist = far; best.seconds = seconds; const n = best.film.length, c0 = ragMiddle(best.film[0], 2), x0 = ragMiddle(best.film[0], 0), endX = ragMiddle(LAID, 0), last = best.film[n - 1], lx = ragMiddle(last, 0), lz = ragMiddle(last, 2), settle = Math.max(2, Math.round(best.end * 60) - 44);
  // The rest of the way is found by stretching the whole path a little, and the last half second melts into the lying shape.
  const raw = best.film, film = []; for (let j = 0; j < raw.length; j++) { if (j % 5 === 4) yield; const p = raw[j], gone = clamp((ragMiddle(p, 2) - c0) / (lz - c0), 0, 1), dz = (want - (lz - c0)) * gone, dx = (endX - lx) * gone, k = smooth(j, settle, Math.min(n - 1, settle + 44)), o = new Float32Array(42); for (let i = 0; i < 42; i++) { const v = p[i] + (i % 3 === 0 ? dx : i % 3 === 2 ? dz : 0); o[i] = v + (LAID[i] + (i % 3 === 2 ? far : 0) - v) * k; } if (k < 1) { for (let r = 0; r < (k > 0 ? 24 : 8); r++) { if (k > 0 && (r === 4 || r === 10)) ragJoints(o); ragTies(o); if (r < 20) ragFloor(o); } } film.push(o); } best.film = film;
  for (const h of best.hits) { const j = Math.min(n - 1, Math.round(h.t * 60)), gone = clamp((ragMiddle(best.film[j], 2) - c0) / want, 0, 1); h.z += (want - (lz - c0)) * gone; h.x += (endX - lx) * gone; } job.done = best;
}

// ----- On screen: the bones of his body follow the fourteen points -----
const _oA = V(0, 0, 0), _oB = V(0, 0, 0), _oC = V(0, 0, 0), _oD = V(0, 0, 0), _oE = V(0, 0, 0), _oF = V(0, 0, 0), _oq = Q(), _op = Q(), _or = Q(), _oH = Q(), _oT = Q(), _oS = Q(), REST_UP = [-1, 1].map(s => V(s * .04, -.3, 0)), REST_FORE = [-1, 1].map(s => V(s * .012, -.27, .012).normalize()), REST_ARM = REST_UP.map(u => facing(u, Z1).invert());
const spanOf = (side, up, fwd, out) => out.setFromRotationMatrix(_m.makeBasis(side, up, fwd));      // three straight axes into one turn
const bodyMadeOf = { p: Array.from({ length: 14 }, () => V(0, 0, 0)), face: V(0, 0, 1), faceK: 0, first: 0, hands: [null, null], poles: [V(0, 0, 1), V(0, 0, 1)], curl: [.3, .3], tips: [.3, .3], bump: 0 };
function poseBones(u, B) {                              // B.p: the points in the world; B.face: where the face wants to look; B.hands: [turn, share] of each hand
  const k = SOLDIER.size, p = B.p, up = _oA.subVectors(p[2], _oB.addVectors(p[0], p[1]).multiplyScalar(.5)).normalize(), side = _oC.subVectors(p[1], p[0]); _oD.crossVectors(side, up); facing(up, _oD, _oH);
  const hip = _oB.addScaledVector(up, .03 * k).divideScalar(k); u.hips.position.copy(hip); u.hips.quaternion.copy(_oH);
  up.subVectors(_oE.addVectors(p[3], p[4]).multiplyScalar(.5), p[2]).normalize(); side.subVectors(p[4], p[3]); _oD.crossVectors(side, up); facing(up, _oD, _oS); const ribs = _oE.addScaledVector(up, -.22 * k).divideScalar(k);
  _oT.copy(_oH).slerp(_oS, .5); _oD.set(0, .04, 0).applyQuaternion(_oH).add(hip); _or.copy(_oT).invert(); u.chest.position.copy(ribs).sub(_oD).applyQuaternion(_or); u.torso.quaternion.copy(_oH).invert().multiply(_oT); u.chest.quaternion.copy(_or).multiply(_oS); u.chest.scale.set(1 + B.bump * .5, 1, 1 + B.bump);
  // Head
  _oD.set(0, .36, 0).applyQuaternion(_oS).add(ribs); up.copy(p[5]).divideScalar(k).sub(_oD).normalize(); _oF.set(0, 0, 1).applyQuaternion(_oS); if (B.faceK > 0) _oF.lerp(B.face, B.faceK); u.head.quaternion.copy(_or.copy(_oS).invert()); facing(up, _oF, _oq); if (B.first > 0) { _oE.copy(B.face); _oD.copy(up).addScaledVector(_oE, -up.dot(_oE)).normalize(); _oC.crossVectors(_oD, _oE); _oq.slerp(spanOf(_oC, _oD, _oE, _op), B.first); } u.head.quaternion.multiply(_oq);      // on the floor the eyes come first and the neck has to follow
  // Arms
  u.arms.forEach((a, i) => {
    const s = i ? 1 : -1; _oA.subVectors(p[6 + i], p[3 + i]).normalize(); _oC.subVectors(p[8 + i], p[6 + i]).normalize(); _oD.copy(_oC).addScaledVector(_oA, -_oC.dot(_oA)); const bent = _oD.length(), old = B.poles[i]; _oF.set(0, 0, 1).applyQuaternion(_oS); if (old.lengthSq() < .1) old.copy(_oF); if (bent > .02) old.lerp(_oD.divideScalar(bent), smooth(bent, .02, .3)); else old.lerp(_oF, .1); old.normalize();
    facing(_oA, old, _oq).multiply(REST_ARM[i]); a.shoulder.quaternion.copy(_or.copy(_oS).invert()).multiply(_oq); _oD.copy(_oC).applyQuaternion(_op.copy(_oq).invert()); a.elbow.quaternion.setFromUnitVectors(REST_FORE[i], _oD); _oq.multiply(a.elbow.quaternion);
    const h = B.hands[i]; a.wrist.quaternion.identity(); if (h && h[1] > 0) a.wrist.quaternion.slerp(_op.copy(_oq).invert().multiply(h[0]), h[1]);
    if (p[8 + i].y < .3) {                              // near the floor a limp hand lies flat instead of going into it
      _op.copy(_oq).multiply(a.wrist.quaternion); _oD.set(0, -1, 0).applyQuaternion(_op); const low = (.03 - p[8 + i].y) / .165; if (_oD.y < low) { const flat = Math.sqrt(Math.max(1e-4, 1 - low * low)), l = Math.hypot(_oD.x, _oD.z) || 1; _oF.set(_oD.x / l * flat, low, _oD.z / l * flat); _op.premultiply(_or.setFromUnitVectors(_oD, _oF)); a.wrist.quaternion.copy(_or.copy(_oq).invert()).multiply(_op); }
    }
    a.fingers.rotation.set(0, 0, -s * B.curl[i]); a.tips.rotation.set(0, 0, -s * B.tips[i]);
  });
  // Legs
  u.legs.forEach((l, i) => {
    _oA.subVectors(p[10 + i], p[i]).normalize(); _oC.subVectors(p[12 + i], p[10 + i]).normalize(); const c = clamp(_oA.dot(_oC), -1, 1); _oD.copy(_oC).addScaledVector(_oA, -c); const bent = _oD.length(), want = _oF.set(0, 0, 1).applyQuaternion(_oH), f = want.dot(_oA) ; _oE.set(0, -1, 0).applyQuaternion(_oH); const g = 1 + _oE.dot(_oA); want.addScaledVector(_oE.add(_oA), -f / Math.max(g, .08)); if (bent > .001) want.lerp(_oD.divideScalar(-bent), smooth(bent, .03, .25));
    facing(_oA.negate(), want, _oq); l.hip.quaternion.copy(_or.copy(_oH).invert()).multiply(_oq); l.knee.rotation.set(Math.acos(c), 0, 0); _oq.multiply(l.knee.quaternion); l.foot.rotation.set(.55, 0, 0); _op.copy(_oq).multiply(l.foot.quaternion);
    if (p[12 + i].y < .3) { _oD.set(0, 0, 1).applyQuaternion(_op); const low = (.045 - p[12 + i].y) / .2; if (_oD.y < low) { const flat = Math.sqrt(Math.max(1e-4, 1 - low * low)), n = Math.hypot(_oD.x, _oD.z) || 1; _oF.set(_oD.x / n * flat, low, _oD.z / n * flat); _op.premultiply(_or.setFromUnitVectors(_oD, _oF)); l.foot.quaternion.copy(_or.copy(_oq).invert()).multiply(_op); } }
  });
}
// Elbow or knee between two ends: bends towards the pole.
function bendBetween(a, c, la, lc, pole, out) { _oA.subVectors(c, a); let d = _oA.length(); _oA.divideScalar(d || 1); const most = la + lc - .002; if (d > most) { c.copy(a).addScaledVector(_oA, most); d = most; } d = Math.max(d, Math.abs(la - lc) + .01); const k = clamp((la * la + d * d - lc * lc) / (2 * la * d), -1, 1); _oB.copy(pole).addScaledVector(_oA, -pole.dot(_oA)).normalize(); return out.copy(a).addScaledVector(_oA, la * k).addScaledVector(_oB, la * Math.sqrt(1 - k * k)); }
// A hand as a turn: palm towards n, fingers along d.
const handTurn = (i, n, d, out) => { const s = i ? 1 : -1; _oC.copy(n).multiplyScalar(-s); _oD.copy(d).addScaledVector(n, -d.dot(n)).normalize().negate(); _oE.crossVectors(_oC, _oD); return spanOf(_oC, _oD, _oE, out); };

// ----- What the king does with him -----
// 'choke': one hand at arm's length, the other resting on the sword, and never a look at the man. 'cast': he draws him back as one moves a chair, waits, and then it is over before you have seen it.
const CHOKE = { ...AWAIT_EASY(), l: [.55, .47, .4], t: [.0, .1, 0], hd: [.06, 0, 0] }, CALM = { ...CHOKE, l: [.31, -.17, .07], lw: .9, t: [.02, 0, 0], hd: [.05, 0, 0] };
function AWAIT_EASY() { return { ...EASY, r: [-.27, .27, .34], b: [-.06, -1, .1], e: [1, 0, 0], s: -.08, lw: 1, f: [-.18, -.02, .19, .05], fy: [-.35, .3] }; }
STANCES.kingCalm = stanceOf(CALM);
kingMove('choke', [[0, CHOKE], [2.1, { ...CHOKE, l: [.55, .485, .405], t: [-.02, .12, .01], hd: [.05, .02, .02] }], [4.3, { ...CHOKE, l: [.555, .465, .39], t: [.01, .08, 0], hd: [.07, -.01, -.02] }], [6.4, CHOKE]], { loop: true });
{ const back = { ...CHOKE, l: [.6, .4, .02], t: [-.06, .62, .05], y: -.02, h: [.02, -.04], hd: [.08, 0, .06] };
  kingMove('cast', [[-SOLDIER.wind, CHOKE], [-.3, back], [.33, { ...back, l: [.6, .39, -.02], t: [-.07, .68, .05] }], [SOLDIER.let, { ...CHOKE, l: [.14, .53, .56], t: [.24, -.42, -.04], y: -.07, h: [0, .08], hd: [.04, 0, 0] }], [.72, { ...CHOKE, l: [-.06, .3, .5], t: [.34, -.68, -.05], y: -.08, h: [0, .09], hd: [.05, 0, 0] }], [1.15, { ...CHOKE, l: [.0, .2, .44], t: [.26, -.52, -.03], y: -.06, h: [0, .06], hd: [.06, 0, .03] }], [2.3, CALM]], {}); }
const kingGrip = { seq: 0, tip: V(0, 0, 0), top: V(0, 0, 0), k: 0, n: V(0, 0, 0), d: V(0, 0, 0), turn: Q(), on: false };
// Between the film's clock (29) and his body (30): the throw begins with its slow part, and the hold goes round by itself.
everyFrame(29, dt => {
  const g = kingGrip, m = king.move; if (m === 'cast' && g.seq !== king.seq) { g.seq = king.seq; if (king.t >= 0 && king.t < .2) { king.t -= SOLDIER.wind; restart(king, .3); } }
  if (still()) return; if (m === 'choke') { if (!reel.on) king.t += dt; if (king.t >= 6.35) king.t -= 6.4; } else if (m === 'cast' && !reel.on) king.t = Math.min(king.t + dt, MOVES.cast.length);
});
everyFrame(31, dt => {
  const g = kingGrip, on = king.move === 'choke' || king.move === 'cast' || !king.move && king.stanceName === 'kingCalm'; if (!on) { g.on = false; return; } if (still()) return; const u = king.u, z = KING_SIZE;
  if (!g.on) { g.on = true; const c = Math.cos(king.heading), s = Math.sin(king.heading), x = -.4 * z, f = .43 * z; g.tip.set(king.x + x * c + f * s, king.y, king.z - x * s + f * c); g.top.copy(g.tip); g.top.y += 1.27 * z; g.top.x -= .05 * s; g.top.z -= .05 * c; }
  // The right hand stays on the sword, whatever the rest of him is doing.
  _chestIn.copy(u.chest.matrixWorld).invert(); _want.copy(g.top).applyMatrix4(_chestIn); _t0.copy(_want); for (let n = 0; n < 4; n++) { armTo(u.arms[0], -1, _t0, 1, .85, -.6); u.arms[0].shoulder.updateMatrixWorld(true); palm(0, _err).applyMatrix4(_chestIn); _t0.add(_want).sub(_err); }
  leanOnSword(g.tip);
  const want = soldier.state === 'held' ? 1 : 0; g.k += (want - g.k) * (1 - Math.exp(-dt * (want ? 30 : 6))); if (g.k < .01) return; const a = u.arms[1]; boneAt(a.wrist, 0, 0, 0, g.d); boneAt(a.elbow, 0, 0, 0, g.n); g.n.subVectors(g.d, g.n).normalize(); _p.crossVectors(UP, g.n).normalize(); g.d.copy(g.n).multiplyScalar(.62).addScaledVector(_p, .78).normalize(); g.n.multiplyScalar(.78).addScaledVector(_p, -.62); g.n.y = 0; g.n.normalize();
  handTurn(1, g.n, g.d, g.turn); a.elbow.getWorldQuaternion(_qq).invert(); a.wrist.quaternion.slerp(_qq.multiply(g.turn), g.k); a.fingers.rotation.z = -(.3 + .42 * g.k); a.tips.rotation.z = -(.3 + .75 * g.k); a.shoulder.updateMatrixWorld(true);
});

const soldier = (() => {
  const body = makeSoldierBody(), a = makeActor(body, { lidded: true, mood: 'terror', moodRate: 5 }), B = bodyMadeOf, k = SOLDIER.size, S = { group: a.group, actor: a, shown: false, state: 'gone', pos: V(0, 1, 0), head: V(0, 1.6, 0), eyeUp: V(0, 1, 0), speed: 0, headless: false, pleads: 0, plan: null, t: 0, held: 0, end: 0 };
  a.group.visible = a.u.body.frustumCulled = false; const swing = { x: 0, z: 0, vx: 0, vz: 0, was: V(0, 0, 0), v: V(0, 0, 0), fresh: true }, eyeP = V(0, 1.6, 0), eyeL = V(0, 1.6, 1), eyeQ = Q(), from = B.p.map(v => v.clone()), blend = { k: 1 }, turnA = Q(), turnB = Q(), handA = [turnA, 0], handB = [turnB, 0]; B.hands = [handA, handB];
  const base = { x: 0, z: 0, c: 1, s: 0 }, toWorld = (x, y, z, out) => out.set(base.x + x * base.c + z * base.s, y, base.z - x * base.s + z * base.c);      // the ragdoll's own frame laid into the hall
  const t1 = V(0, 0, 0), t2 = V(0, 0, 0), t3 = V(0, 0, 0), t4 = V(0, 0, 0), t5 = V(0, 0, 0), t6 = V(0, 0, 0), side = V(0, 0, 0), up = V(0, 0, 0), fwd = V(0, 0, 0), hum = (t, a, b = 0) => Math.sin(t * a + b) * .6 + Math.sin(t * a * 1.73 + b * 2.1 + 1) * .4;
  S.show = on => { S.shown = !!on; a.group.visible = S.shown; if (!on) { S.state = 'gone'; S.plan = null; soldierVoice.stop(); } };
  S.hideHead = on => { S.headless = !!on; };
  S.hold = () => { S.show(true); S.state = 'held'; S.held = 0; S.pending = null; S.reaching = 0; S.dying = 0; swing.fresh = true; a.mood = 'choked'; S.headless = false; B.poles.forEach(v => v.set(0, 0, 0)); };
  S.aim = (x, z, seconds = 4.4) => { const s = startOf(x, z); planThrow(s.y, s.far, seconds, false); };      // may be asked early, so that nothing has to be worked out when he lets go
  const startOf = (x, z) => { const c = Math.cos(king.heading), q = Math.sin(king.heading), sx = king.x + (.1 * c + .95 * q), sz = king.z + (-.1 * q + .95 * c); return { x: sx, z: sz, y: king.y + 1.88, far: Math.hypot(x - sx, z - sz), way: Math.atan2(x - sx, z - sz) }; };
  function ahead() {                                    // while he hangs there the throw is worked out, a little in every picture
    if (planOn()) return;      // the film puts everybody 27 m before him
    const to = S.pending || [0, king.z + 27, SOLDIER.fly], s = startOf(to[0], to[1]), known = nearPlan(s.far, to[2]); if (!known || Math.abs(known.dist - s.far) > .3) S.aim(...to);
  }
  S.throwTo = (x, z, seconds = 4.4) => {                // before his hand has opened: it waits for that
    if (S.state === 'held' && king.move === 'cast' && king.t < SOLDIER.let) { S.pending = [x, z, seconds]; S.aim(x, z, seconds); return null; }
    if (!S.shown) S.show(true); const s = startOf(x, z), plan = nearPlan(s.far, seconds) || S.held > 0 && nearPlan(s.far, seconds, 4) || planThrow(s.y, s.far, seconds); S.far = s.far; Object.assign(base, { x: s.x, z: s.z, c: Math.cos(s.way), s: Math.sin(s.way) }); S.plan = plan; S.t = 0; S.hit = 0; S.pending = null; S.state = 'flying'; S.rate = plan.end / seconds; S.end = seconds; B.p.forEach((v, i) => from[i].copy(v)); blend.k = S.held > 0 ? 0 : 1; S.slid = 0; a.mood = 'terror'; S.reaching = S.dying = 0; soldierNoise.whoosh(); king.fist2 = 0; return plan;
  };
  S.layAt = (x, z, dead = true) => { S.show(true); const s = { x: 0, z: -50 }, way = Math.atan2(x - s.x, z - s.z); Object.assign(base, { x, z, c: Math.cos(way), s: Math.sin(way) }); S.plan = null; S.t = 9; S.held = 0; S.reaching = 0; S.state = dead ? 'dead' : 'lying'; S.dying = dead ? 9 : 0; a.mood = dead ? 'gone' : 'dying'; a.face.now = null; B.poles.forEach(v => v.set(0, 0, 0)); S.drag = 0; tick(0); };
  S.reach = player => { if (S.state !== 'lying') return; S.reaching = 1e-4; S.who = player || me(); a.mood = 'dying'; };
  S.die = () => { if (S.state === 'dead') return; S.state = 'dead'; S.dying = 1e-4; a.mood = 'gone'; a.moodRate = 1.6; soldierVoice.last(); };
  S.eye = (outPos, outLook) => { outPos.copy(eyeP); if (outLook) outLook.copy(eyeL); return outPos; };

  // Hanging: the throat stays in the hand, all the rest swings, kicks and grows weak.
  function hang(dt) {
    S.held += dt; const t = S.held, hand = king.u.arms[1], cast = king.move === 'cast', weak = .3 + .7 * Math.exp(-t / 7), fit = Math.max(0, Math.sin(t * .83) + .15) ** 2, will = cast && king.t > .3 ? .25 : weak * (.45 + .75 * fit), N = boneAt(hand.wrist, -.062, -.072, .012, t1); N.y -= .012; if (S.pleads) { const c = Math.cos(king.heading), q = Math.sin(king.heading), x = -.062 * S.pleads, z = -.085 * S.pleads; N.x += x * c + z * q; N.z += z * c - x * q; }      // turned to you, his throat lies in the fork of the hand
    if (swing.fresh) { swing.fresh = false; swing.was.copy(N); swing.v.set(0, 0, 0); swing.x = swing.z = swing.vx = swing.vz = 0; }
    fwd.set(king.x - N.x, 0, king.z - N.z).normalize(); if (S.pleads) fwd.addScaledVector(t2.set(Math.sin(king.heading), 0, Math.cos(king.heading)), 1.5 * S.pleads).normalize();      // he twists in the grip, towards you
    if (cast) { const o = S.fw ||= fwd.clone(); o.lerp(fwd, 1 - Math.exp(-dt * 3)).normalize(); fwd.copy(o); } else (S.fw ||= fwd.clone()).copy(fwd);
    if (dt > 0) { t2.subVectors(N, swing.was).divideScalar(dt); t3.subVectors(t2, swing.v).divideScalar(dt).clampLength(0, 90); swing.was.copy(N); swing.v.copy(t2); for (let n = 0, h = dt / 3; n < 3; n++) { swing.vx += (-t3.x * 1.25 - swing.x * 13 - swing.vx * 1.5 + hum(t, 3.1) * 1.1 * will) * h; swing.vz += (-t3.z * 1.25 - swing.z * 13 - swing.vz * 1.5 + hum(t, 2.6, 2) * 1.1 * will) * h; swing.x = clamp(swing.x + swing.vx * h, -1.25, 1.25); swing.z = clamp(swing.z + swing.vz * h, -1.25, 1.25); } }
    up.set(-swing.x, 1, -swing.z).normalize(); side.crossVectors(up, fwd).normalize(); fwd.crossVectors(side, up); const put = (i, x, y, z) => B.p[i].copy(N).addScaledVector(side, x * k).addScaledVector(up, y * k).addScaledVector(fwd, z * k), jerk = hum(t, 11, 1) * .02 * will, bow = .05 + .05 * hum(t, 1.9) * will;
    put(3, -.2, -.075 + .02 * will * hum(t, 5), jerk - .015); put(4, .2, -.075 + .02 * will * hum(t, 5.3, 2), -jerk - .015); put(2, .02 * hum(t, 2.3) * will, -.462, bow - .03); put(0, -.095, -.57 + jerk, bow - .05 + .03 * hum(t, 2.9) * will); put(1, .095, -.57 - jerk, bow - .05 - .03 * hum(t, 2.9) * will);
    for (const i of [0, 1]) {                           // kicks: one leg thrown up and forward, then the other, looking for a floor that is not there
      const s = i ? 1 : -1, ph = t * (4.4 + .5 * hum(t, .7)) + i * Math.PI, lift = (.18 + .42 * Math.max(0, Math.sin(ph)) + .1 * hum(t, 7, i)) * will + .07, bend = .16 + (1.15 * Math.max(0, Math.sin(ph + 1.15)) + .2) * will, out = .07 * will * hum(t, 3.7, i * 2) + .05;
      t2.set(0, 0, 0).addScaledVector(side, s * out).addScaledVector(up, -Math.cos(lift)).addScaledVector(fwd, Math.sin(lift)).normalize(); B.p[10 + i].copy(B.p[i]).addScaledVector(t2, .42 * k); t2.set(0, 0, 0).addScaledVector(side, s * out * .5).addScaledVector(up, -Math.cos(lift - bend)).addScaledVector(fwd, Math.sin(lift - bend)).normalize(); B.p[12 + i].copy(B.p[10 + i]).addScaledVector(t2, .41 * k);
    }
    // Both hands at the wrist that holds him.
    boneAt(hand.wrist, 0, 0, 0, t2); boneAt(hand.elbow, 0, 0, 0, t3); t4.subVectors(t3, t2).normalize(); S.slip = cast ? Math.min(1, (S.slip || 0) + Math.max(0, king.t - .36) * dt * 40) : 0;
    for (const i of [0, 1]) { const s = i ? 1 : -1, claw = hum(t, 6.2 + i, i * 3) * will, c = t5.copy(t2).addScaledVector(t4, (.035 + i * .105) + .022 * claw); t6.copy(UP).addScaledVector(t4, -UP.dot(t4)).normalize(); side.crossVectors(t4, t6); c.addScaledVector(t6, (i ? .07 : -.058)).addScaledVector(side, 0); _oF.crossVectors(up, fwd).normalize(); t6.multiplyScalar(i ? -1 : 1);      // one hand over, one under
      const w = i ? handB : handA; handTurn(i, t6, _oF.multiplyScalar(-s).addScaledVector(t4, .5).normalize(), w[0]); w[1] = 1 - S.slip; t6.set(0, i ? -.08 : -.085, 0).applyQuaternion(w[0]); const wr = B.p[8 + i].copy(c).sub(t6.multiplyScalar(k)); if (S.slip > 0) { _oF.copy(B.p[3 + i]).addScaledVector(fwd, .3).addScaledVector(up, .1); wr.lerp(_oF, S.slip); }
      if (i && S.pleads && S.slip < 1) { const g = S.pleads * (1 - S.slip); _oF.copy(B.p[4]).addScaledVector(up, -.5 + .03 * hum(t, 4)).addScaledVector(fwd, .12 + .03 * hum(t, 5)); wr.lerp(_oF, g); w[1] *= 1 - g; }      // the arm on the side of the picture has no strength left, so that one sees the fist at his throat
      crossSide(i); bendBetween(B.p[3 + i], wr, .3027 * k, .2705 * k, _oF.copy(up).multiplyScalar(-1).addScaledVector(t3.copy(crossed), .55 * s), B.p[6 + i]); boneAt(hand.elbow, 0, 0, 0, t3); B.curl[i] = .75 + .25 * claw; B.tips[i] = .85 + .3 * claw; }
    side.crossVectors(up, fwd); B.p[5].copy(N).addScaledVector(up, .185 * k).addScaledVector(fwd, -.045 * k + jerk * .4).addScaledVector(side, .02 * hum(t, 4) * will); boneAt(king.u.head, 0, .1, 0, B.face).sub(B.p[5]).normalize(); if (S.pleads) B.face.lerp(t3.set(Math.sin(king.heading) + .5 * Math.cos(king.heading), .04, Math.cos(king.heading) - .5 * Math.sin(king.heading)).normalize(), S.pleads).normalize();      // he turns his eyes to you
    B.face.y += .25; B.faceK = .85; B.first = 0; B.bump = .02 * Math.max(0, hum(t, 5.5)); a.talk = 0;
  }
  const crossed = V(0, 0, 0), crossSide = () => crossed.crossVectors(up, fwd).normalize();

  const mid = new Float64Array(42);
  function fly(dt) {
    S.t += dt; const P = S.plan, f = P.film, at = clamp(S.t * S.rate * 60, 0, f.length - 1), i = Math.min(f.length - 2, at | 0), u = at - i, x = f[i], y = f[i + 1]; blend.k = Math.min(1, blend.k + dt / .16); const e = blend.k * blend.k * (3 - 2 * blend.k); t6.copy(S.pos); for (let j = 0; j < 42; j++) mid[j] = x[j] + (y[j] - x[j]) * u; if (u > 0 && at < f.length - 1) { for (let n = 0; n < 5; n++) ragTies(mid); ragFloor(mid); }
    { const more = S.far - P.dist, k = clamp(ragMiddle(mid, 2) / (P.dist + ragMiddle(LAID, 2)), 0, 1) * more; for (let j = 2; j < 42; j += 3) mid[j] += k; }
    for (let n = 0; n < 14; n++) { const j = n * 3; toWorld(mid[j], mid[j + 1], mid[j + 2], t1); if (e < 1) { from[n].addScaledVector(t2.set(base.s, 0, base.c), dt * P.speed * S.rate); t1.lerpVectors(from[n], t1, e); } B.p[n].copy(t1); }
    handA[1] = handB[1] = Math.max(0, 1 - blend.k * 2); const down = smooth(S.t / S.end, .62, .95); toWorldDir(LOOK_AT_YOU, B.face); B.faceK = .75 * down; B.first = down; B.curl[0] += (.35 - B.curl[0]) * .1; B.curl[1] += (.4 - B.curl[1]) * .1; B.tips[0] = B.curl[0]; B.tips[1] = B.curl[1]; B.bump = 0;
    while (S.hit < P.hits.length && P.hits[S.hit].t <= S.t * S.rate) { const h = P.hits[S.hit++], force = clamp(h.hard / P.hits[0].hard, .22, 1) ** .8; toWorld(h.x, .03, h.z * S.far / P.dist, t1); land(t1.clone(), force); }
    if (dt > 0) { ragCentre(); S.speed = t6.distanceTo(S.pos) / dt; if (S.t * S.rate > P.slide + .12 && S.pos.y < .4) { S.slid += S.speed * dt; soldierVoice.scrape(clamp(S.speed / 7, 0, 1)); if (S.slid > .16) { S.slid = 0; smear(); } } }
    if (S.t >= S.end) { toWorld(0, 0, S.far, t1); base.x = t1.x; base.z = t1.z; S.state = 'lying'; S.t = 0; S.drag = 0; S.speed = 0; soldierVoice.scrape(0); soldierVoice.breathe(); a.mood = 'dying'; }
  }
  const LOOK_AT_YOU = [.06, .0, 1], toWorldDir = (d, out) => out.set(d[0] * base.c + d[2] * base.s, d[1], -d[0] * base.s + d[2] * base.c).normalize(), ragCentre = () => S.pos.copy(B.p[2]).multiplyScalar(2).add(B.p[3]).add(B.p[4]).multiplyScalar(.25);
  function land(pos, force) {
    emit('bodyThud', pos, force); const p = S.pos, way = Math.atan2(base.s, base.c); puff(pos.x, .1, pos.z, Math.round(10 + 22 * force), .3 + .35 * force, 0, .9 * force + .3, 0, 1.6, .35 + .3 * force, .25); dust(pos.x, pos.z, Math.round(5 + 11 * force), .28); if (force > .5) sparks(pos.clone().setY(.08), 7); if (force > .3) bleed(t2.set(pos.x, .2, pos.z), way, Math.round(5 + 6 * force), .7);
  }
  function smear() {                                   // where he slid, thinner the farther he has come
    const left = smooth(S.t / S.end, 1.05, .6), n = Math.random() < .75 ? 1 : 2; for (let i = 0; i < n; i++) { const s = stains[nextStain]; nextStain = (nextStain + 1) % SPOTS; const o = B.p[Math.random() < .5 ? 5 : 3]; s.p.set(o.x + (Math.random() - .5) * .16, .016 + (nextStain % 9) * .0006, o.z + (Math.random() - .5) * .1); s.turn = Math.floor(Math.random() * 4) * R; s.size = .01 + (.012 + Math.random() * .022) * (.4 + .6 * left); s.age = 0; }
    puff(S.pos.x, .06, S.pos.z, 2, .3, 0, .3, 0, 1.1, .3, .3);
  }

  // On the floor: he breathes, he drags himself nearer, he takes hold of you.
  const grab = { at: V(0, 0, 0), go: V(0, 0, 0), wrist: V(0, 0, 0), rest: V(0, 0, 0) };
  function lie(dt) {
    S.t += dt; const t = S.t, alive = S.state === 'lying' ? 1 : Math.max(0, 1 - S.dying / 1.3), slow = 1 + Math.min(1.2, (S.reaching || 0) * .12), wave = Math.sin(t * 3.4 / slow) , br = alive * (.5 + .5 * wave), shiver = alive * (S.reaching ? 1 : .5); if (S.reaching) S.reaching += dt; if (S.dying) S.dying += dt;
    for (let n = 0; n < 14; n++) toWorld(LAID[n * 3], LAID[n * 3 + 1], LAID[n * 3 + 2], B.p[n]); toWorldDir(LOOK_AT_YOU, B.face); B.faceK = .75; B.first = 1; B.bump = .035 * br; B.p[4].y += .011 * br; B.p[3].y += .002 * br; B.p[2].y += .005 * br; handA[1] = handB[1] = 0; B.curl[0] = .35; B.curl[1] = .4; B.tips[0] = .4; B.tips[1] = .45;
    grab.rest.copy(B.p[8]); const r = S.reaching || 0, gone = S.dying ? smooth(S.dying, 0, 1.6) : 0;
    if (r > 0 && S.who) {
      const w = S.who, near = w.u.legs.map(l => boneAt(l.foot, 0, .045, -.005, V(0, 0, 0))).sort((p, q) => p.distanceTo(B.p[3]) - q.distanceTo(B.p[3]))[0]; if (!S.drag && r < .1) { grab.at.copy(near); } grab.at.lerp(near, 1 - Math.exp(-dt * 12)); const A = grab.at; A.y = clamp(near.y, .1, .3);
      toWorldDir([0, 0, 1], fwd); t1.subVectors(A, B.p[3]); t1.y = 0; const far = t1.length(), need = clamp(far - .73, 0, .5), pull = need * (.5 * smooth(r, .35, .8) + .5 * smooth(r, 1.0, 1.45)); S.drag = pull; t1.divideScalar(far || 1); B.p.forEach((v, n) => v.addScaledVector(t1, pull * (n > 9 ? .97 : 1)));
      { const prop = smooth(r, .25, 1.1) * (1 - gone), off = .1 * smooth(r, .35, 1.4); B.p.forEach((v, n) => { v.x += t1.z * off; v.z -= t1.x * off; }); B.p[3].y += .05 * prop; B.p[4].y += .07 * prop; B.p[2].y += .02 * prop; B.p[5].y += .15 * prop; }      // up on one elbow
      B.p[3].addScaledVector(t1, .085 * smooth(r, .8, 1.4)); B.p[4].addScaledVector(t1, -.05 * smooth(r, .8, 1.4)); const lift = smooth(r, 1.9, 2.5) * (1 - gone); B.p[5].y += .045 * lift; boneAt(w.u.head, 0, .1, 0, t2).sub(B.p[5]).normalize(); t5.copy(A).setY(.09).sub(B.p[5]).normalize(); B.face.lerp(t5, .8 * smooth(r, .3, 1.2)).normalize(); B.face.lerp(t2, .88 * lift).normalize(); B.faceK = .75 + .2 * lift;
      // The hand: two crawls over the stone, then up and round the ankle.
      t3.copy(A).sub(B.p[3]).setY(0).normalize(); t4.set(t3.z, 0, -t3.x); /* to his left */ t5.copy(t3).multiplyScalar(.8).addScaledVector(t4, .6).normalize(); t6.crossVectors(UP, t5).multiplyScalar(1); const n = side.set(t5.z, 0, -t5.x), hold = up.copy(A).addScaledVector(n, -.082).addScaledVector(t5, -.088);
      const c1 = smooth(r, .1, .5), c2 = smooth(r, .75, 1.3), step = .55 * c1 + .45 * c2, hop = Math.sin(Math.PI * c1) * .035 + Math.sin(Math.PI * c2) * .05; const wr = B.p[8].copy(grab.rest).lerp(hold, step); wr.y = grab.rest.y + (hold.y - .01 - grab.rest.y) * smooth(c2, .35, 1) + hop; const q = smooth(c2, .5, 1); handTurn(0, n, t5, turnA); handA[1] = q * .96; const close = smooth(r, 1.25, 1.6); B.curl[0] = .12 + 1.12 * close - .25 * hop * 10; B.tips[0] = .2 + 1.1 * close;
      const tr = shiver * (.0035 + .003 * smooth(r, .6, 1.6)); wr.x += hum(t, 47) * tr; wr.y += hum(t, 53, 2) * tr; wr.z += hum(t, 43, 4) * tr; B.curl[0] += hum(t, 39, 1) * .05 * shiver; B.tips[0] += hum(t, 45, 3) * .06 * shiver;
      if (gone > 0) { t2.copy(hold).addScaledVector(n, -.03).addScaledVector(t5, -.02); t2.y = .05; const fall = smooth(S.dying, .25, 1.0); wr.lerp(t2, fall); handA[1] *= 1; t2.copy(n).lerp(_oF.set(0, -1, 0), fall * .85).normalize(); handTurn(0, t2, t5, turnA); B.curl[0] += (.3 - B.curl[0]) * fall; B.tips[0] += (.35 - B.tips[0]) * fall; }
      fwd.crossVectors(UP, t1); bendBetween(B.p[3], wr, .3027 * k, .2705 * k, t2.copy(fwd).multiplyScalar(.95).addScaledVector(UP, .3), B.p[6]); B.p[6].y = Math.max(B.p[6].y, .055);
    } else if (S.reaching === 0 && !gone) { const twitch = shiver * .0025; B.p[8].x += hum(t, 31) * twitch; B.p[8].z += hum(t, 27, 2) * twitch; B.curl[0] += .05 * hum(t, 9) * alive; }
    if (gone > 0) { B.p[5].y -= .006 * gone; B.p[4].y -= .012 * gone; toWorldDir([.18, -.32, 1], t2); B.face.lerp(t2, gone).normalize(); }
    ragCentre(); a.talk = 0;
  }
  // His face goes on living by itself (showFace, 22-moves.js); then the points, then the bones.
  function tick(dt) {
    if (S.state === 'held') hang(dt); else if (S.state === 'flying') fly(dt); else if (S.state !== 'gone') lie(dt); poseBones(a.u, B); a.gaze[1] = 0; if (S.state === 'dead') a.blink = 1; else if (S.state !== 'held' && a.blink > 2.2) a.blink = 2.2; showFace(a, a.u, dt, game.time);
    a.u.face.eyes.forEach((e, i) => { e.position.x = (i ? 1 : -1) * .031; e.position.y = .131 - (S.state === 'held' ? .0015 : S.state === 'dead' ? -.0012 : 0); });
    a.group.position.set(0, 0, 0); a.group.updateMatrixWorld(true); a.u.head.getWorldQuaternion(eyeQ); boneAt(a.u.head, 0, .131, .1, eyeP); eyeL.set(0, 0, 1).applyQuaternion(eyeQ).add(eyeP); S.eyeUp.set(0, 1, 0).applyQuaternion(eyeQ); S.head.copy(B.p[5]); ragCentre();
    const s = S.headless ? .0001 : 1; if (a.u.head.scale.x !== s) { a.u.head.scale.setScalar(s); a.u.head.updateMatrixWorld(true); }
  }
  S.tick = tick; everyFrame(32, dt => { if (!S.shown || still()) return; if (S.state === 'held') ahead(); if (S.pending && (king.move !== 'cast' || king.t >= SOLDIER.let)) S.throwTo(...S.pending); tick(dt); });
  on('stage', s => { if (['title', 'wake', 'book', 'town', 'won', 'lost'].includes(s)) S.show(false); }); S.points = B.p; return S;
})();

// ----- What is heard: made here, out of noise and a few falling tones, with the recordings laid under it -----
const noiseOf = c => { if (noiseOf.c === c) return noiseOf.b; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } noiseOf.c = c; return noiseOf.b = b; };
// One breath of noise: [type, from, to, q] filter, loudness, seconds up and down.
function airOf(c, to, t, { f = ['bandpass', 800, 800, 1], vol = .3, up = .02, down = .3, rate = 1 }) { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseOf(c); s.loop = true; s.playbackRate.value = rate; q.type = f[0]; q.frequency.setValueAtTime(f[1], t); q.frequency.exponentialRampToValueAtTime(f[2], t + up + down); q.Q.value = f[3]; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + up + down); s.connect(q); q.connect(g); for (const o of to) g.connect(o); s.start(t, (t * 7.3) % 1.5); s.stop(t + up + down + .03); }
function toneOf(c, to, t, from, down, long, vol, type = 'sine') { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(down, t + long); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g); for (const d of to) g.connect(d); o.start(t); o.stop(t + long + .03); }
// A body in mail on stone: a chest-deep blow (100-300 Hz, so that small loudspeakers have it too), a knock, a slap of cloth, the rings after it.
function thudInto(c, out, room, t, force) {
  const v = .3 + .7 * force, to = [out, room]; toneOf(c, to, t, 210 - 40 * force, 82, .3 + .16 * force, .62 * v); toneOf(c, to, t, 330, 128, .13, .36 * v, 'triangle'); toneOf(c, [out], t, 92, 44, .5, .4 * v * force); airOf(c, to, t, { f: ['lowpass', 1900, 260, .8], vol: .75 * v, up: .003, down: .15 + .07 * force }); airOf(c, [out], t, { f: ['bandpass', 2700, 1500, 1.1], vol: .3 * v, up: .002, down: .045 });
  let s = 77 + Math.round(force * 100); const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0, n = 4 + Math.round(9 * force); i < n; i++) { const f = 1700 + r() * 3600; toneOf(c, to, t + .012 + r() * r() * .32, f, f * .97, .05 + r() * .13, .034 * v * (.4 + r())); }
}
const soldierSound = fn => { const c = audio.ctx; if (c && audio.out && c.state === 'running') fn(c, audio.out, audio.room, c.currentTime); };
on('bodyThud', (pos, force) => {
  soldierSound((c, out, room, t) => { const d = pos.distanceTo(camera.position), near = 1 / (1 + (d / 14) ** 2 * .5), a = c.createGain(), b = c.createGain(); a.gain.value = 1.15 * near; b.gain.value = 1.5 * Math.sqrt(near); a.connect(out); b.connect(room); thudInto(c, a, b, t + .005, force); setTimeout(() => { a.disconnect(); b.disconnect(); }, 2500); });
  play1('mail', { at: null, vol: .5 * force + .12, rate: .82 + .25 * (1 - force), room: 1 }); play1('slam', { vol: .32 * force, rate: 1.25, room: .8 }); if (force > .6) play1('flesh', { vol: .4 * force, rate: .7, room: .6 });
});
const soldierNoise = { whoosh() { soldierSound((c, out, room, t) => { airOf(c, [out, room], t, { f: ['bandpass', 380, 1500, 1.3], vol: .8, up: .13, down: .5 }); airOf(c, [out], t + .06, { f: ['bandpass', 900, 240, .9], vol: .5, up: .1, down: .8 }); }); play1('kswing', { vol: .8, rate: .72, room: .9 }); play1('cloth', { vol: .6, rate: .7 }); } };
const soldierVoice = (() => {
  const W = { drag: null, next: 0, left: 0, slow: 1 };
  // A breath through a throat: two filters like a mouth, and a little voice in it.
  const breath = (vol, high, up, down, voice = 0, wait = 0) => soldierSound((c, out, room, t0) => { vol *= 3; voice *= 2; const t = t0 + .01 + wait, soft = c.createGain(); soft.gain.value = .35; soft.connect(room); airOf(c, [out, soft], t, { f: ['bandpass', high, high * .8, 2.2], vol: vol, up, down }); airOf(c, [out, soft], t, { f: ['bandpass', high * 2.7, high * 2.2, 3], vol: vol * .5, up, down }); if (voice) toneOf(c, [out, soft], t + up * .4, 150, 112, up + down * .7, voice, 'triangle'); });
  const choke = weak => { const hard = .55 + .45 * weak; breath(.42 * hard, 980, .07, .2, .1 * weak); if (weak > .45) breath(.3 * hard, 720, .03, .11, .12 * weak, .3); breath(.2 * hard, 1500, .16, .1, 0, .52); };
  W.stop = () => { W.scrape(0); W.next = 0; W.left = 0; }; W.breathe = () => { W.next = .15; W.slow = 1; W.left = 1; }; W.last = () => { W.left = 0; breath(.4, 560, .12, 1.5, .05); };
  W.scrape = k => soldierSound((c, out, room, t) => {  // cloth, leather and mail over stone
    if (!W.drag || W.drag.c !== c) { if (k <= 0) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createBiquadFilter(), g = c.createGain(), q = c.createGain(); s.buffer = noiseOf(c); s.loop = true; s.playbackRate.value = .55; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .8; h.type = 'peaking'; h.frequency.value = 2900; h.gain.value = 9; h.Q.value = 1.4; g.gain.value = 0; q.gain.value = .5; s.connect(f); f.connect(h); h.connect(g); g.connect(out); g.connect(q); q.connect(room); s.start(); W.drag = { c, s, f, g, q }; }
    W.drag.g.gain.setTargetAtTime(k <= 0 ? 0 : (.1 + .5 * k) * (.75 + .25 * Math.sin(t * 41) * Math.sin(t * 17.3)), t, .04); W.drag.f.frequency.setTargetAtTime(420 + 700 * k, t, .05); if (k <= 0) { const d = W.drag; W.drag = null; d.s.stop(t + .4); setTimeout(() => { d.g.disconnect(); d.q.disconnect(); }, 700); } });
  everyFrame(64, dt => { if (still() || !soldier.shown || (W.next -= dt) > 0) return;
    if (soldier.state === 'held') { const weak = Math.exp(-soldier.held / 8); choke(weak); W.next = 1.05 + (1 - weak) * .55; }
    else if (soldier.state === 'lying') { W.slow = Math.min(2.1, W.slow * 1.13); const near = soldier.headless ? 1 : .6; breath(.36 * near, 1250, .3 * W.slow, .12, 0); breath(.42 * near, 640, .07, .5 * W.slow, .045 * near, .42 * W.slow + .1); W.next = 1.12 * W.slow + .15; } });
  W.breath = breath; return W;
})();
