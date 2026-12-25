// ---------- Grendel ----------
// From the poem: a walker in the borderlands, half a man and far bigger than one, who keeps to his den under the water
// by day and comes out at night. He sleeps, or goes his round of the cave. He hears running, fighting and splashing, and
// sees whoever carries a light; but somebody walking softly behind him can pass. Blades hardly bite him.
const GRENDEL_STATES = ['sleep', 'wake', 'prowl', 'listen', 'seek', 'search', 'roar', 'charge', 'swipe', 'grab', 'hold', 'throw', 'reel', 'dive', 'climb'];
const GRENDEL_HP = 780, BIG = 1.13;
const makeGrendel = () => {
  const HIDE = 0x7f8274, DIRT = 0x39342a, HAIR = 0x2b2720, MOSS = 0x5d6b35, CLAW = 0x2a241c, HAIRY = ['hair', 3, 9], ROUGH = ['leather', 4, 10];
  detail = { seg: 18, sub: 3 };
  const root = new THREE.Group(), bones = [], bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  // Standing straight, for making him: hips at 1.3, shoulders 2.14, crown 2.8. He never stands so.
  const hips = bone(root, 0, 1.3, 0), spine = bone(hips, 0, .2, 0), torso = bone(spine, 0, .3, 0), neck = bone(torso, 0, .46, .02), head = bone(neck, 0, .2, .04), jaw = bone(head, 0, .03, .0), mane = bone(torso, 0, .3, -.2);
  const legs = [-1, 1].map(s => { const hip = bone(hips, s * .17, -.06, 0), knee = bone(hip, 0, -.58, 0), foot = bone(knee, 0, -.56, 0); knee.userData.end = V(0, -.56, 0); return { hip, knee, foot }; });
  const arms = [-1, 1].map(s => {
    const shoulder = bone(torso, s * .4, .34, 0), elbow = bone(shoulder, s * .05, -.52, 0), wrist = bone(elbow, s * .02, -.5, .02), fingers = bone(wrist, 0, -.14, 0); elbow.userData.end = V(s * .02, -.5, .02);
    return { shoulder, elbow, wrist, fingers, tips: bone(fingers, 0, -.12, 0) };
  });
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), index = new Map(bones.map((b, i) => [b, i])), pieces = [];
  const part = (geo, color, weigh, pattern) => {
    dress(geo, color, pattern); const p = geo.attributes.position, ids = [], w = [];
    for (let i = 0; i < p.count; i++) { const [a, b = a, t = 0] = typeof weigh === 'function' ? weigh(p.getX(i), p.getY(i), p.getZ(i)) : [weigh]; ids.push(index.get(a), index.get(b), 0, 0); w.push(1 - t, t, 0, 0); }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); pieces.push(geo);
  };
  // Hide: pale and cold, blotched, darker along the back and dirty toward the hands and feet.
  const cold = new THREE.Color(0x5f6f70), hide = (k = 1) => (x, y, z) => {
    const n = Math.sin(x * 23 + y * 17) * Math.cos(z * 21 - y * 9), c = tint(HIDE, k * (.86 + .16 * n - .3 * smooth(-z, -.04, .2) - .22 * smooth(Math.sin(x * 11 + y * 6 + 2) * Math.sin(y * 8 - z * 9), .2, .8)));
    return c.lerp(cold, .35 + .3 * Math.sin(y * 13 + x * 7)).lerp(tmpColor.set(DIRT), .8 * smooth(.62 - y, 0, .55));
  };
  // ----- Trunk: a starved belly under a great cage of ribs, and a hump of muscle behind the neck -----
  const TRUNK = [[1.1, .15, .13, 0], [1.2, .23, .18, -.01], [1.3, .235, .18, -.01], [1.42, .205, .155, .0], [1.54, .215, .165, .015], [1.68, .29, .23, .025], [1.84, .36, .275, .015], [1.98, .41, .285, -.02], [2.1, .43, .27, -.06], [2.2, .37, .245, -.09], [2.29, .24, .19, -.07], [2.37, .13, .13, -.01]];
  const back = (x, y) => y < 1.5 ? [hips, spine, smooth(y, 1.3, 1.48)] : [spine, torso, smooth(y, 1.55, 1.8)];
  const ribs = (a, y) => .035 * smooth(y, 1.5, 1.62) * (1 - smooth(y, 1.92, 2.04)) * Math.sin(y * 62 + Math.abs(Math.cos(a)) * 2.4) * smooth(Math.abs(Math.cos(a)), .12, .6) + .02 * Math.sin(a * 5) * smooth(1.6 - y, 0, .25);
  part(loft(TRUNK, { seg: 26, square: .1, wave: ribs }), hide(), back, ROUGH);
  const on = (rings, y, a, lift = 0) => { let i = 0; while (i < rings.length - 2 && y > rings[i + 1][0]) i++; const p = rings[i], q = rings[i + 1], t = clamp((y - p[0]) / (q[0] - p[0]), 0, 1), m = k => p[k] + (q[k] - p[k]) * t; return V((p[4] || 0) + ((q[4] || 0) - (p[4] || 0)) * t + (m(1) + lift) * Math.cos(a), y, m(3) + (m(2) + lift) * Math.sin(a)); };
  const scar = (rings, y0, a0, y1, a1, weigh, wide = .013) => { for (let i = 0; i < 9; i++) { const t = i / 8, p = on(rings, y0 + (y1 - y0) * t, a0 + (a1 - a0) * t + Math.sin(i * 2.3) * .02, .003), q = on(rings, y0 + (y1 - y0) * (t + .1), a0 + (a1 - a0) * (t + .1), .003), g = oval(wide * .6 * (1 - Math.abs(t - .5) * 1.1), p.distanceTo(q) * 1.1, .007); g.applyQuaternion(Q().setFromUnitVectors(UP, q.clone().sub(p).normalize())).translate(p.x, p.y, p.z); part(g, i % 3 ? 0xa39080 : 0x8a7064, weigh); } };
  const F = Math.PI / 2; scar(TRUNK, 2.08, F - .75, 1.66, F + .3, back, .018); scar(TRUNK, 1.98, F - .95, 1.6, F - .05, back); scar(TRUNK, 1.88, F - 1.15, 1.56, F - .4, back); scar(TRUNK, 1.5, F + .7, 1.36, F + .1, back); scar(TRUNK, 2.12, -F + .7, 1.62, -F - .4, back, .02); scar(TRUNK, 1.9, -F - .2, 1.7, -F + .9, back);
  for (let i = 0; i < 9; i++) { const y = 1.36 + i * .105, p = on(TRUNK, y, -F, -.005); part(at(oval(.03, .038, .035), p.x, p.y, p.z), hide(1.08), back, ROUGH); }      // the knots of the spine
  for (const s of [-1, 1]) { part(at(oval(.17, .085, .16), s * .24, 2.17, -.06, 0, 0, -s * .5), hide(.98), torso, ROUGH); part(at(oval(.14, .1, .05), s * .15, 1.98, .235, .2, s * .3, 0), hide(1.04), torso, ROUGH); }
  part(loft([[2.2, .19, .17, -.04], [2.32, .14, .145, 0], [2.42, .115, .125, .03], [2.5, .11, .12, .045]], { seg: 14 }), hide(.9), (x, y) => y < 2.36 ? [torso, neck, smooth(y, 2.24, 2.36)] : [neck, head, smooth(y, 2.4, 2.5)], ROUGH);
  // ----- Legs: long shins, splayed feet with black nails -----
  legs.forEach((leg, i) => {
    const s = i ? 1 : -1, x = s * .17, R = [[.1, .056, .068, -.012, x], [.2, .056, .07, -.02, x], [.36, .078, .1, -.036, x], [.5, .078, .092, -.026, x], [.62, .072, .078, .004, x], [.7, .084, .094, .012, x], [.84, .105, .122, .004, x], [1.02, .125, .148, -.004, x * 1.02], [1.16, .126, .152, -.012, x * .98], [1.28, .1, .12, -.014, x * .86]];
    const w = (px, y) => y > .92 ? [leg.hip, hips, smooth(y, 1.14, 1.32) * .8] : y > .4 ? [leg.knee, leg.hip, smooth(y, .56, .76)] : [leg.foot, leg.knee, smooth(y, .08, .17)];
    part(loft(R, { seg: 14, wave: (a, y) => .03 * Math.sin(a * 4 + y * 9) }), hide(.94), w, ROUGH); scar(R, 1.02, F + s * .5, .8, F - s * .3, w); part(at(oval(.058, .066, .036), x, .665, .066), hide(1.06), leg.knee, ROUGH);
    part(loft([[-.12, .03, .03, 0], [-.06, .056, .052, -.012], [.02, .06, .062, -.012], [.1, .066, .048, .008], [.2, .083, .036, .022], [.27, .078, .03, .03], [.3, .05, .02, .034]], { seg: 12 }).rotateX(F).translate(x + s * .015, .062, 0), hide(.9), leg.foot, ROUGH);
    for (let k = 0; k < 5; k++) { const q = (k - 2) * .034, l = k === 2 ? 1.1 : 1; part(at(capsule(.018, .05), x + s * .015 + q * 1.15, .034, .315 * l, F, 0, 0), hide(.8), leg.foot); part(at(new THREE.ConeGeometry(.015, .075, 5), x + s * .015 + q * 1.35, .032, .385 * l, F + .35, 0, 0), CLAW, leg.foot); }
    for (let k = 0; k < 7; k++) { const p = on(R, .16 + (k % 4) * .1, -F + (k - 3) * .35, -.004); part(at(new THREE.ConeGeometry(.022, .15, 4), p.x, p.y - .02, p.z, 2.75, 0, 0), tint(HAIR, .8 + (k % 3) * .25), w, HAIRY); }
  });
  // ----- Arms: too long, and hands that could close round a man's head -----
  arms.forEach((arm, i) => {
    const s = i ? 1 : -1, X = y => s * (y > 1.62 ? .4 + (2.14 - y) / .52 * .05 : .45 + (1.62 - y) / .5 * .02), row = (y, rx, rz, cz = 0) => [y, rx, rz, cz, X(y)];
    const R = [row(1.08, .044, .052, .02), row(1.2, .054, .062, .014), row(1.36, .078, .086, .006), row(1.5, .082, .088, -.004), row(1.6, .066, .072, -.01), row(1.68, .072, .08, -.004), row(1.84, .098, .108, .006), row(2.0, .108, .12, 0), row(2.12, .13, .135, -.01), row(2.22, .1, .11, -.02), row(2.27, .03, .04, -.03)];
    const w = (x, y) => y > 1.9 ? [arm.shoulder, torso, smooth(y, 2.06, 2.26) * .6] : y > 1.3 ? [arm.elbow, arm.shoulder, smooth(y, 1.52, 1.72)] : [arm.wrist, arm.elbow, smooth(y, 1.08, 1.18)];
    part(loft(R, { seg: 14, wave: (a, y) => .035 * Math.sin(a * 3 + y * 11) }), hide(.98), w, ROUGH); scar(R, 2.02, F - s * .2, 1.72, F + s * .9, w); scar(R, 1.5, F, 1.24, F - .9, w); part(at(oval(.03, .034, .03), X(1.62), 1.615, -.075), hide(1.05), arm.elbow, ROUGH);
    for (let k = 0; k < 9; k++) { const p = on(R, 1.24 + (k % 5) * .1, -F + s * (k - 4) * .22, -.006); part(at(new THREE.ConeGeometry(.02, .17, 4), p.x, p.y - .05, p.z, 2.95, 0, 0), tint(HAIR, .8 + (k % 3) * .25), w, HAIRY); }
    const hx = s * .47, dirty = (k) => (x, y) => tint(HIDE, k).lerp(tmpColor.set(DIRT), .3 + .55 * smooth(1.12 - y, 0, .3));
    part(loft([[.96, .026, .078, .02, hx], [1.0, .038, .088, .02, hx], [1.06, .04, .08, .02, hx], [1.12, .036, .054, .02, hx]], { square: .2, seg: 12 }), dirty(.95), arm.wrist, ROUGH);
    [[-.05, .92], [-.004, 1.1], [.043, 1.08], [.086, .86]].forEach(([z, l]) => {
      part(at(oval(.024, .024, .024), hx, .978, z), dirty(1), arm.fingers); part(at(capsule(.0205, .085 * l), hx, .92, z), dirty(.95), arm.fingers); part(at(oval(.0225, .0225, .0225), hx, .865, z), dirty(1), arm.tips); part(at(capsule(.0175, .07 * l), hx, .825, z), dirty(.85), arm.tips);
      part(at(new THREE.ConeGeometry(.0165, .13 * l, 5), hx - s * .012, .725 - .02 * l, z, Math.PI, 0, s * .18), CLAW, arm.tips);
    });
    part(at(capsule(.023, .09), hx - s * .02, 1.0, .118, .75, 0, -s * .3), dirty(.95), arm.wrist); part(at(new THREE.ConeGeometry(.0165, .11, 5), hx - s * .045, .925, .178, Math.PI - .6, 0, s * .3), CLAW, arm.wrist);
  });
  // ----- The head: brow like a ledge, eyes far back under it, a jaw too heavy for the face -----
  const skull = loft([[2.4, .085, .09, .06], [2.45, .128, .135, .05], [2.52, .145, .16, .035], [2.6, .15, .17, .02], [2.68, .138, .162, -.004], [2.75, .105, .13, -.024], [2.795, .045, .06, -.034]], { seg: 36, sub: 4, crowd: .1 }), sp = skull.attributes.position, hump = (d, s) => Math.exp(-d * d / (2 * s * s));
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), ax = Math.abs(x); if (z < .04) continue; let d = 0;
    d += .05 * hump(y - 2.633, .02) * hump(ax - .05, .055); d -= .052 * hump(ax - .06, .026) * hump(y - 2.58, .02); d += .044 * hump(x, .024) * smooth(y, 2.505, 2.525) * smooth(2.64 - y, 0, .1); d += .018 * hump(ax - .03, .012) * hump(y - 2.525, .011);
    d += .046 * hump(x, .06) * hump(y - 2.46, .035); d += .02 * hump(ax - .1, .025) * hump(y - 2.545, .02); d -= .02 * hump(ax - .095, .025) * hump(y - 2.47, .03); sp.setZ(i, z + d);
  }
  relight(skull); const surface = skull.clone(); surface.userData = skull.userData;
  part(skull, (x, y, z) => { const c = hide(1.02)(x, y + 1, z), ax = Math.abs(x); if (z > .05) c.multiplyScalar(1 - .62 * hump(ax - .06, .03) * hump(y - 2.582, .026)).multiplyScalar(1 - .4 * hump(ax - .022, .01) * hump(y - 2.52, .008)); return c; }, head, ROUGH);
  part(at(oval(.088, .05, .07), 0, 2.425, .13), 0x2a0a0a, head);                                                       // the roof of the mouth
  part(loft([[2.29, .05, .045, .125], [2.315, .1, .09, .095], [2.355, .132, .13, .07], [2.4, .136, .138, .058], [2.425, .122, .128, .056]], { seg: 20, square: .12 }), hide(.98), jaw, ROUGH); part(at(oval(.1, .018, .09), 0, 2.425, .1), 0x3a0e0c, jaw); part(at(oval(.045, .016, .07), 0, 2.436, .1), 0x7a3a34, jaw);
  const arc = (x, r) => .058 + r * Math.sqrt(Math.max(.1, 1 - (x / .125) ** 2));
  for (let i = -5; i <= 5; i++) { const x = i * .0185, h = [.05, .034, .04, .062, .03, .026][Math.abs(i)] * (i === 2 ? .4 : 1); part(at(new THREE.ConeGeometry(.0105, h, 4), x, 2.445 - h / 2, arc(x, .136), Math.PI - .1, 0, x * 2), i % 2 ? 0xcfc096 : 0xb5a274, head); }
  for (let i = -5; i <= 5; i++) { const x = i * .0195, tusk = Math.abs(i) === 4, h = tusk ? .088 : [.026, .032, .03, .036, .08, .028][Math.abs(i)]; part(at(new THREE.ConeGeometry(tusk ? .0145 : .0105, h, 5), x, 2.42 + h / 2, arc(x, .128), .12, 0, -x * 2.2), i % 2 ? 0xc9b98c : 0xad9a6c, jaw); }
  for (const s of [-1, 1]) {
    part(at(oval(.018, .05, .03), s * .15, 2.57, -.02, -.2, s * .4, s * .25), hide(.9), head); part(at(oval(.017, .012, .01), s * .06, 2.578, .148), 0x0c0d0f, head);
    for (let k = 0; k < 5; k++) part(at(new THREE.ConeGeometry(.013, .07, 4), s * (.025 + k * .021), 2.647 - k * .004, .2 - k * .013, 1.9, s * .2, -s * (.5 + k * .16)), tint(HAIR, .8), head, HAIRY);      // brows
    part(at(box(.007, .1, .012), s * .06 - .012, 2.585, .178, -.2, 0, s < 0 ? .5 : 0), s < 0 ? 0xb98d7c : hide(.9), head);
  }
  // Matted locks, hanging wet from the scalp, the nape and the jaw, with moss and weed grown into them.
  aside(6161, () => {
    const lock = (from, to, r, color, weigh, sag = .05) => { const mid = from.clone().lerp(to, .45).add(V((rand() - .5) * .05, sag, (rand() - .5) * .05)), c = new THREE.CatmullRomCurve3([from, mid, to]), n = 5, g = new THREE.TubeGeometry(c, n, r, 4), p = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPoint(i / n), k = (1 - (i / n) ** 1.6 * .85) * (1 + .3 * Math.sin(i * 2.6 + r * 900)); for (let j = 0; j <= 4; j++) { const q = i * 5 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } } g.computeVertexNormals(); part(g, color, weigh, HAIRY); };
    const drape = (x, y) => [mane, head, smooth(y, 2.24, 2.52)], shade = () => rand() < .16 ? tint(MOSS, between(.55, .9)) : tint(HAIR, between(.7, 1.5));
    part(shell(surface, (x, y, z) => y > (z > .06 ? 2.725 + .012 * Math.sin(x * 90) : z > -.02 ? 2.62 : 2.47), .012), tint(HAIR, .9), head, HAIRY);
    for (let i = 0; i < 58; i++) { const a = -F + (rand() - .5) * 4.1, side = Math.abs(Math.sin((a + F) / 2)), y = between(2.62, 2.78), k = (2.82 - y) * 3.2, l = between(.3, .62) * (1 - side * .3); lock(V(Math.cos(a) * (.05 + .1 * k), y, Math.sin(a) * (.06 + .12 * k) - .015), V(Math.cos(a) * between(.17, .3), y - l, Math.sin(a) * between(.2, .32) - .05), between(.012, .024), shade(), drape); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * .026; lock(V(x * .9, 2.745, .1), V(x * 1.7 + (rand() - .5) * .03, between(2.6, 2.66), .2), .01, shade(), head, .03); }      // over the brow
    for (let i = 0; i < 20; i++) { const x = (i / 19 - .5) * .24; lock(V(x, 2.33 + Math.abs(x) * .4, arc(x, .11)), V(x * 1.15, between(2.1, 2.2) + Math.abs(x) * .5, arc(x, .11) + .03), between(.011, .018), shade(), jaw, -.02); }
    for (let i = 0; i < 46; i++) { const a = -F + (rand() - .5) * 2.7, y = between(1.8, 2.27), p = on(TRUNK, y, a, -.01), q = on(TRUNK, y - .1, a, between(.03, .07)); lock(p, q.setY(y - between(.14, .3)), between(.012, .022), shade(), back, .03); }
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * between(.22, .5), z = between(-.16, .1); lock(V(x, 2.27 - Math.max(0, Math.abs(x) - .3) * .35, z), V(x * 1.12, between(1.9, 2.08), z + (z > 0 ? .1 : -.06) + (rand() - .5) * .06), between(.012, .02), shade(), (px, y) => [arms[s > 0 ? 1 : 0].shoulder, torso, .65], .035); }      // a mantle over the shoulders
    for (let i = 0; i < 16; i++) { const a = F + (rand() - .5) * .9, y = between(1.86, 2.14), p = on(TRUNK, y, a, -.004), q = on(TRUNK, y - .09, a * 1 + (F - a) * .3, .02); lock(p, q.setY(y - between(.1, .17)), between(.007, .012), tint(HAIR, between(.8, 1.4)), torso, .01); }
    for (let i = 0; i < 40; i++) { const a = -F + (rand() - .5) * 3.6, y = between(1.95, 2.26), p = on(TRUNK, y, a, .004); part(at(oval(between(.03, .07), .018, between(.03, .06)), p.x, p.y, p.z, (rand() - .5) * .8 - .6 * Math.sin(a), 0, -.9 * Math.cos(a)), tint(MOSS, between(.6, 1.25)), back, ['straw', 3, 3]); }      // moss on his back and shoulders
  });
  // A hide round the loins, a rope, and the great pouch of dragon skin the poem gives him.
  const loin = (x, y) => [hips, x < 0 ? legs[0].hip : legs[1].hip, (1 - smooth(y, 1.12, 1.3)) * (.5 + .5 * smooth(Math.abs(x), 0, .07))], torn = (a, y) => .12 * smooth(1.05 - y, 0, .3) * Math.sin(a * 9 + Math.sin(a * 4) * 2);
  part(loft([[.76, .285, .205, .03], [.86, .3, .22, .025], [.98, .3, .222, .02], [1.12, .29, .216, .012], [1.2, .272, .206, .0], [1.265, .25, .194, -.01]], { wave: torn, seg: 30 }), (x, y) => tint(0x4a3a28, .5 + .5 * smooth(y, .6, 1.1) + .12 * Math.sin(x * 60)), loin, ['hair', 8, 6]);
  aside(6262, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, l = between(.12, .26); part(at(new THREE.ConeGeometry(.045, l, 4), Math.cos(a) * .285, .78 - l * .35, Math.sin(a) * .205 + .03, Math.PI, 0, 0), tint(0x3c2f20, between(.7, 1.2)), loin, HAIRY); } });
  part(loft([[1.225, .256, .2, -.01], [1.262, .254, .198, -.01]], { sub: 1 }), 0x8a7648, hips, ['straw', 16, 30]);
  part(loft([[.84, .05, .035, 0], [.9, .1, .062, 0], [1.0, .115, .07, 0], [1.1, .09, .055, 0], [1.17, .06, .03, 0]], { seg: 12 }).rotateY(.7).translate(.215, .02, .19), (x, y) => tint(0x46563c, .8 + .3 * Math.sin(y * 80)), (x, y) => [hips, legs[1].hip, .35], ['mail', 5, 12]); part(at(box(.02, .16, .1), .2, 1.17, .18, 0, .7, 0), 0x3a2c1c, hips);
  const own = bodyMaterial.clone(); own.onBeforeCompile = bodyMaterial.onBeforeCompile;
  const mesh = new THREE.SkinnedMesh(mergeGeometries(pieces), own), rows = bones.length, past = new THREE.DataTexture(new Float32Array(rows * 16), 4, rows, THREE.RGBAFormat, THREE.FloatType); past.needsUpdate = true;
  own.userData = { uSmear: { value: 0 }, uPast: { value: past } }; Object.assign(mesh.userData, own.userData, { past: [] }); root.add(mesh); mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(V(0, 1.2, 0), 3.4); mesh.castShadow = true; mesh.layers.set(1);
  // Eyes with a light of their own, very faint, like something seen down a well.
  const glowing = new THREE.Mesh(merge([-1, 1].flatMap(s => [paint(at(oval(.0195, .0125, .009), s * .06, .118, .092, 0, s * .15, s * -.12), 0x5f98a8), paint(at(oval(.009, .0085, .006), s * .059, .118, .1), 0xb8e4ea)])), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  glowing.layers.set(1); head.add(glowing); root.scale.setScalar(BIG);
  root.userData = { woman: false, hips, spine, torso, neck, head, jaw, mane, legs, arms, eyes: glowing, body: mesh, hilt: [], cape: null, sword: null, face: null };
  return root;
};
// His bed: the nest of rushes and bones the cave has for him.
const BED = typeof NEST === 'undefined' ? [CAVE.rooms[3].x - 5.6, CAVE.rooms[3].z - 5.2] : NEST;
const grendel = (() => {
  const den = CAVE.rooms[3], model = makeGrendel();
  const g = makeActor(model, { x: BED[0], z: BED[1], heading: .6, grendel: true, bandit: true, armed: true, disarmed: true, girth: 1.05, thick: 2, tall: 2.95, hp: GRENDEL_HP, max: GRENDEL_HP, state: 'sleep', st: 0, rest: 40, wary: 0, poise: 100, side: 1, cool: 0, wind: 4, lost: 0, stop: 0, vx: 0, vz: 0, talk: 0, words: '', stops: [], stun: 0, gaze: 0, carry: null, tools: {}, quiet: 1e9, prey: null, spot: { x: den.x, z: den.z }, cave: true, base: CAVE.y, inside: true });
  g.vox = 'm1'; g.woman = false; g.name = 'Grendel'; g.seen = {}; g.grief = g.moodFor = g.stare = g.calm = 0; g.tone = .5;
  g.pose = (a, dt, time) => grendelPose(a, dt, time); g.onHurt = (from, heavy) => grendelHurt(g, from, heavy);
  g.group.add(model); scene.add(g.group); npcs.push(g); g.group.visible = false; return g;
})();

// ----- Finding his way under the lake -----
const ROUND = [3, 1, 0, 2, 0], ROUND_DOWN = [3, 1, BRINK, BLACK_HALL, HER_ROOM, BLACK_HALL, 14, BLACK_HALL, BRINK, 1, 0], hisRound = g => g.goesDown ? ROUND_DOWN : ROUND, roomGap = (i, x, z) => Math.hypot(x - CAVE.rooms[i].x, z - CAVE.rooms[i].z) - CAVE.rooms[i].r;
const roomAt = (x, z) => { let best = 0, least = Infinity; CAVE.rooms.forEach((q, i) => { const d = roomGap(i, x, z); if (d < least) { least = d; best = i; } }); return best; };
const TIGHT = 4;                                       // the foot of the stair: too narrow for him. Safe there
const NEXT = CAVE.rooms.map((_, from) => {             // from each room, the first room on the shortest way to every other
  const cost = CAVE.rooms.map(() => Infinity), first = CAVE.rooms.map(() => from), open = [from]; cost[from] = 0;
  while (open.length) { open.sort((a, b) => cost[a] - cost[b]); const i = open.shift(); for (const [a, b] of CAVE.ways) { if (a !== i && b !== i) continue; const j = a === i ? b : a, c = cost[i] + Math.hypot(CAVE.rooms[i].x - CAVE.rooms[j].x, CAVE.rooms[i].z - CAVE.rooms[j].z); if (c < cost[j]) { cost[j] = c; first[j] = i === from ? j : first[i]; open.push(j); } } }
  return first;
});
const hisGap = (g, x, z) => caveGap(x, z, (g.base ?? CAVE.y) < -52, true);      // where he fits, on the level he is on
const caveClear = (a, b, room = .25) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.2); for (let i = 1; i < n - (room > .5 ? 1 : 0); i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if ((room > .5 ? hisGap(a, x, z) : caveGap(x, z)) > -room) return false; } return true; };
// Pillars of rock and big crystals: he walks round them, and cannot see through them.
let hisPillars = [], pillarsOf = -1; const pillars = () => { if (pillarsOf !== caveSolids.length) { pillarsOf = caveSolids.length; hisPillars = [[NETHER_CHAPEL.x, NETHER_CHAPEL.z, 5.4], ...caveSolids.filter(q => q[1] < NETHER.z || q[2] > .5)]; } return hisPillars; };      // down below he steps over small things, and the drowned chapel is one thing to him: he goes round it, never in
const screened = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; for (const [x, z, r] of pillars()) { if (r < .8) continue; const k = ((x - a.x) * dx + (z - a.z) * dz) / d; if (k > .4 && k < d - .3 && Math.abs((x - a.x) * dz - (z - a.z) * dx) / d < r - .3) return true; } return false; };
function roundPillars(g, vx, vz) {
  const s = Math.hypot(vx, vz); if (s < .01) return [vx, vz]; const ux = vx / s, uz = vz / s; let turn = 0;
  for (const [x, z, r] of pillars()) { const dx = x - g.x, dz = z - g.z, k = dx * ux + dz * uz, off = dx * uz - dz * ux, wide = r + .75; if (k > -.2 && k < wide + 1.6 && Math.abs(off) < wide) { const w = (1 - Math.abs(off) / wide) * (1 - k / (wide + 1.6)) * 2.2; if (w > Math.abs(turn)) turn = w * (off > 0 ? -1 : 1); } if (k > 0 && dx * dx + dz * dz < (r + .55) ** 2) { if (g.duckFrom !== x) { g.duckFrom = x; g.duck = off > 0 ? -1 : 1; } turn = g.duck * (1.66 - Math.atan2(off * -g.duck, k)); break; } }
  const c = Math.cos(turn), n = Math.sin(turn); return [(ux * c + uz * n) * s, (uz * c - ux * n) * s];
}
// The room he stands in, counting only those on his level: the foot of the falls lies right under the brink.
const roomOn = (x, z, y = caveFloor(x, z)) => { const up = y > -64.5 || x > -240 && z < 160 && onLine(NETHER_STAIR, x, z, 1.7).gap < .3 && ON.far < 81; let best = 0, least = Infinity; CAVE.rooms.forEach((q, i) => { if (y < -52 && q.brink || up && q.low) return; const d = roomGap(i, x, z); if (d < least) { least = d; best = i; } }); 
  if (least > .5) { let gap = 1e9; for (const [i, j, w] of CAVE.ways) { const a = CAVE.rooms[i], b = CAVE.rooms[j]; if (y < -52 && (a.brink || b.brink) || up && a.low) continue; const d = segGap(a, b, x, z, w); if (d < gap) { gap = d; best = up && b.low || roomGap(i, x, z) < roomGap(j, x, z) ? i : j; } } }      // between two rooms: the nearer end of that passage
  return best; };
function caveWay(g, x, z) {                            // where to walk next to get to x, z
  if (caveClear(g, { x, z }, .82)) return [x, z];
  const i = roomOn(g.x, g.z, g.base), j = roomOn(x, z), next = i === j ? i : NEXT[i][j], q = CAVE.rooms[i], r = CAVE.rooms[next]; if (i === j) return [q.x, q.z];
  const d = Math.hypot(r.x - q.x, r.z - q.z), ux = (r.x - q.x) / d, uz = (r.z - q.z) / d, along = (g.x - q.x) * ux + (g.z - q.z) * uz, off = Math.abs((g.x - q.x) * uz - (g.z - q.z) * ux);
  return along > q.r - 3 && off < 1.4 || off < .6 && along > 0 ? [r.x, r.z] : [q.x + ux * (q.r - 1), q.z + uz * (q.r - 1)];      // to the mouth of the passage, then through it
}
function caveWalls(a, room = .8) { for (const [x, z, r] of pillars()) { const dx = a.x - x, dz = a.z - z, m = r + .4, d = Math.hypot(dx, dz); if (d < m && d > .001) { a.x = x + dx / d * m; a.z = z + dz / d * m; } } for (let k = 0; k < 3; k++) { const d = hisGap(a, a.x, a.z) + room; if (d <= 0) return; const e = .1, gx = hisGap(a, a.x + e, a.z) - hisGap(a, a.x - e, a.z), gz = hisGap(a, a.x, a.z + e) - hisGap(a, a.x, a.z - e), l = Math.hypot(gx, gz) || 1; a.x -= gx / l * d; a.z -= gz / l * d; } }
function offShore(a, room) { const d = room - lakeGap(a.x, a.z); if (d <= 0) return; const e = .2, gx = lakeGap(a.x + e, a.z) - lakeGap(a.x - e, a.z), gz = lakeGap(a.x, a.z + e) - lakeGap(a.x, a.z - e), l = Math.hypot(gx, gz) || 1; a.x += gx / l * d; a.z += gz / l * d; }
const bankPoint = (q, out) => { let r = 20; while (lakeGap(LAKE.x + Math.sin(q) * r, LAKE.z + Math.cos(q) * r) < out && r < 90) r += .5; return [LAKE.x + Math.sin(q) * r, LAKE.z + Math.cos(q) * r]; };

// ----- What he hears and sees -----
// How far off he can hear somebody. Walking softly is hardly anything; running, fighting and water carry.
function noiseOf(a) {
  const wet = a.swim || a.cave && a.speed > .4 && CAVE.ponds.some(([x, z, r]) => Math.hypot(a.x - x, a.z - z) < r), m = a.move && MOVES[a.move];
  return (wet ? a.speed > 3 ? 24 : 14 : m?.hit ? 17 : m?.roll ? 12 : a.y > .02 ? 9 : a.speed > 3 ? 20 : a.speed > 2.2 ? 10 : a.speed > .5 ? 3.6 : 0) * (a.size > 1.5 ? 1.5 : 1);
}
function sense(g, a, asleep) {                         // [how strongly he notices, whether he sees them]
  const d = Math.hypot(a.x - g.x, a.z - g.z), clear = g.cave ? caveClear(g, a) && !screened(g, a) : true, ear = noiseOf(a) * (asleep ? .6 : 1) * (clear ? 1 : .75);
  const heard = d < ear ? .35 + 1.5 * (1 - d / ear) : 0; if (asleep) return [heard, false];
  const reach = a.torch ? 23 : a.speed > .3 ? 9 : 5, cone = Math.abs(angleGap(Math.atan2(a.x - g.x, a.z - g.z), g.heading + (g.state === 'listen' ? Math.sin(g.st * 1.6) * .8 : 0))), sees = clear && d < reach && (cone < 1 || d < 1.6);
  return [Math.max(heard, sees ? .5 + 2.6 * (1 - d / reach) : 0), sees];
}
const go = (g, state) => { g.state = state; g.st = 0; };
const engaged = g => ['roar', 'charge', 'swipe', 'grab', 'hold', 'throw', 'reel'].includes(g.state);
const deepCompany = g => [mine, ...friends].filter(a => !a.dead && !!a.cave === g.cave && !a.house && !a.tower);
function grendelHurt(g, from, heavy) {
  g.kx *= .3; g.kz *= .3; g.stun = 0; g.wary = 1; g.prey = from; g.lost = 0; g.spot = { x: from.x, z: from.z }; g.cry = 'hurt';
  if (!g.rampage) g.poise -= heavy ? 34 : 17; else g.poise -= 6;
  if (g.poise <= 0 && g.state !== 'hold') { g.poise = 100; go(g, 'reel'); } else if (!engaged(g)) go(g, g.state === 'sleep' ? 'wake' : 'roar');
}
function grendelFalls(from) {
  grendel.night = day.dark > .75; if (net.guest) return; grendel.angry = grendel.rampage = false; grendel.prey = null;
  if (from === hero || oneOfUs(from)) { deed(25, ''); herald('Grendel has fallen', 'The mere is quiet. He will be back'); }
}
function grendelLoose(g) { g.wary = 1; g.poise = 100; go(g, 'roar'); }
function grendelHome(g) { g.wary = 0; g.prey = null; g.cry = null; if (Math.hypot(g.x - LAKE.x, g.z - LAKE.z) > 120) { g.inside = true; g.cave = true; g.base = CAVE.y; g.x = BED[0]; g.z = BED[1]; g.rest = 60; go(g, 'sleep'); } else go(g, 'prowl'); }
function thinkGrendel(g, dt) {
  if (g.freeze > 0) { if (!g.group.visible) g.freeze -= dt; return; }
  if (g.dead) {
    g.vx = g.vz = g.speed = 0; if (g.dead.t < 1) slide(g, dt); if (day.dark > .75) g.night = true;
    g.deadFor = (g.deadFor || 0) + dt; if ((g.night && day.dark < .05 || g.deadFor > 180) && (g.gone || !g.group.visible) && !deepCompany(g).some(a => a.cave)) { g.deadFor = 0; revive(g); g.night = g.gone = false; g.hp = g.max; g.poise = 100; g.inside = true; g.cave = true; grendelHome(Object.assign(g, { x: 0, z: 0 })); }      // back in his den by morning
    return;
  }
  g.gone = false; g.st += dt; g.cool -= dt; g.poise = Math.min(100, g.poise + dt * 4);
  const near = deepCompany(g), dark = day.dark > .75;
  // Nobody down there with him, or nobody within sight of the shore: he keeps his hours, unseen.
  const alone = !g.rampage && !near.some(a => Math.hypot(a.x - g.x, a.z - g.z) < (g.cave ? 330 : 120));
  if (g.state === 'dive' && g.st > 1.7) {
    g.cave = !g.cave; g.inside = true; const q = g.cave ? null : Math.random() * 6.3, p = g.cave ? [CAVE.rooms[0].x, CAVE.rooms[0].z] : bankPoint(-F2 + (Math.random() - .5) * 3, 1.2);
    [g.x, g.z] = p; g.base = g.cave ? CAVE.y : 0; g.bankAt = Math.atan2(g.x - LAKE.x, g.z - LAKE.z); g.heading = g.cave ? Math.random() * 6 : g.bankAt; g.wary = 0; g.prey = null; g.goal = null; go(g, 'climb');
  }
  if (alone) {
    g.inside = true; g.hp = Math.min(g.max, g.hp + dt * 25); g.wary = 0; g.prey = null; g.vx = g.vz = g.speed = 0; g.angry = false;
    // Unseen, he is asleep in his bed: whoever comes down into the cave finds him there. Only by night, with somebody about by the lake and nobody below, does he go up.
    const all = company(), abroad = dark && !all.some(a => a.cave && a.z > -400) && all.some(a => !a.dead && !a.tower && Math.hypot(a.x - LAKE.x, a.z - LAKE.z) < 170);
    g.away = abroad && g.cave ? (g.away || 0) + dt : 0;
    if (g.away > 8) { g.away = 0; g.st = 9; g.state = 'dive'; }
    else if (!abroad && !(g.cave && g.state === 'sleep')) { g.cave = true; g.base = CAVE.y; g.x = BED[0]; g.z = BED[1]; g.heading = .6; g.goal = null; g.stop = 0; go(g, 'sleep'); }
    if (g.state === 'sleep') g.rest = Math.max(g.rest, 240);
    return;
  }
  // The falls carry up: with somebody at the bottom he does not sleep long, and goes down to see.
  if (g.cave && g.state === 'sleep' && near.some(a => (a.base || 0) < -52)) { g.goesDown = true; g.rest = Math.min(g.rest, 70); }
  g.inside = false;
  if (g.rampage) { const q = quarry(g, dt); if (q !== g.prey) g.lost = 0; g.prey = q; }
  else if (!g.prey || g.prey.dead || !!g.prey.cave !== g.cave || !near.includes(g.prey) && oneOfUs(g.prey)) { if (g.prey) { g.prey = null; if (engaged(g)) go(g, 'search'); } }
  if (g.prey?.down > 0 && !['hold', 'throw'].includes(g.state)) { g.prey = null; g.wary = 0; g.calmFor = 9; g.stop = 0; go(g, 'prowl'); g.goal = null; }
  const prey = g.prey; if (prey && prey !== hero) return asPlayer(prey, () => grendelActs(g, dt, near, dark)); grendelActs(g, dt, near, dark);
}
const F2 = Math.PI / 2;
function grendelActs(g, dt, near, dark) {
  const s = g.state, asleep = s === 'sleep', P = g.rampage ? g.prey : null; let vx = 0, vz = 0, face = null, turn = 4, speed = 0, to = null;
  // Notice things. g.wary climbs while there is something to notice: pricked up at .28, coming to look at .6, sure at 1.
  let top = 0, seen = false; g.calmFor = (g.calmFor || 0) - dt;
  if (!g.rampage && g.calmFor <= 0) for (const a of near) {
    if (a.down > 0) continue; const [k, sees] = sense(g, a, asleep); if (k > top) { top = k; seen = sees; if (k > .4 || !g.prey) g.spot = { x: a.x, z: a.z }; if (!engaged(g)) g.who = a; }
    if (a === g.prey && k > 0) { g.lost = 0; g.spot = { x: a.x, z: a.z }; }
  }
  g.wary = clamp(g.wary + (top > 0 ? top * dt * (asleep ? .5 : .8) : -dt * (s === 'listen' ? .1 : .06)), 0, 1); g.lost += dt; g.sees = seen;
  top = Math.max(top, hearTalk(g, near, dt, asleep));      // hook: vale-voice
  const sure = g.wary >= 1 && (seen || top > 1.1) && g.who, d = hero ? Math.hypot(hero.x - g.x, hero.z - g.z) : 99, hunts = P || g.prey;
  g.angry = g.rampage || engaged(g) && s !== 'sleep';
  const attack = () => { g.prey = g.prey || g.who; g.lost = 0; g.stop = 0; go(g, 'roar'); };
  if (s === 'sleep') {
    g.rest -= dt; if (g.wary > .7) go(g, 'wake'); else if (g.rest <= 0) { g.wary *= .3; go(g, 'wake'); }
    if (!mine.dead && g.cave && mine.cave && !g.told && Math.hypot(mine.x - g.x, mine.z - g.z) < 34) { g.told = true; note('Something is breathing down here. Go softly'); }
  } else if (s === 'wake' || s === 'climb') { if (g.st > 1.8) go(g, g.wary > .5 ? 'listen' : 'prowl'); }
  else if (s === 'prowl') {
    if (sure) attack(); else if (g.wary > .28) go(g, 'listen');
    else {
      if (!g.goal || Math.hypot(g.goal[0] - g.x, g.goal[1] - g.z) < 1.4) {
        if (g.goal && Math.random() < .45 && g.st > 3) { g.goal = null; go(g, 'listen'); }
        else if (g.cave && dark) { if (roomGap(0, g.x, g.z) < -11) { go(g, 'dive'); g.goal = null; } else g.goal = [CAVE.rooms[0].x, CAVE.rooms[0].z]; }
        else if (g.cave) { if (g.stop === 0 && !g.tired) g.goesDown = near.some(a => (a.base || 0) < -52) || Math.random() < .3; const ways = hisRound(g); g.stop = (g.stop + 1) % ways.length; const q = CAVE.rooms[ways[g.stop]], a = Math.random() * 6.3; if (g.stop === 0) { g.goal = null; g.rest = 90 + Math.random() * 60; if (Math.hypot(BED[0] - g.x, BED[1] - g.z) > 2.2) { g.goal = [...BED]; g.stop = ways.length - 1; g.tired = true; } } else { g.goal = [q.x + Math.sin(a) * q.r * .55, q.z + Math.cos(a) * q.r * .55]; if (Math.hypot(g.goal[0] - NETHER_CHAPEL.x, g.goal[1] - NETHER_CHAPEL.z) < 9) g.goal[0] = 2 * q.x - g.goal[0]; } if (g.tired && Math.hypot(BED[0] - g.x, BED[1] - g.z) < 2.2) { g.tired = false; g.stop = 0; g.goal = null; go(g, 'sleep'); } }
        else if (day.dark < .5) { if (lakeGap(g.x, g.z) < 1.8) { go(g, 'dive'); g.goal = null; } else g.goal = bankPoint(Math.atan2(g.x - LAKE.x, g.z - LAKE.z), 1.1); }      // dawn: back into the water
        else { const now = Math.atan2(g.x - LAKE.x, g.z - LAKE.z), wide = Math.random() < .3 ? 14 + Math.random() * 10 : 2.5 + Math.random() * 4; g.way = g.way || 1; g.goal = bankPoint(now + g.way * (.2 + Math.random() * .4), wide); if (g.goal[0] > -186 || g.balked) { g.balked = false; g.way = -g.way; g.goal = bankPoint(now + g.way * .5, wide); } }
      }
      if (g.goal) { to = g.goal; speed = g.cave && dark ? 1.7 : 1.3; if ((g.stuck = g.went < .25 ? (g.stuck || 0) + dt : 0) > 2.5) { g.goal = null; g.stuck = 0; g.balked = true; if (g.cave) g.stop = (g.stop + hisRound(g).length - 1) % hisRound(g).length; } }
    }
  } else if (s === 'listen') {                         // stands, sniffs, turns his head. Stay still and he lets it go
    if (sure) attack(); else if (g.wary > .62 && g.st > 1.1) go(g, 'seek'); else if (g.st > 4.2) { go(g, 'prowl'); g.wary = Math.min(g.wary, .2); }
    if (g.wary > .3 && g.st > .7) { face = Math.atan2(g.spot.x - g.x, g.spot.z - g.z); turn = .7; }
  } else if (s === 'seek') {
    to = [g.spot.x, g.spot.z]; speed = 2.2; if (sure) attack(); else if (Math.hypot(to[0] - g.x, to[1] - g.z) < 1.8 || g.st > 14) go(g, 'search');
  } else if (s === 'search') {                         // sniffing round the place where he lost you
    if (sure) attack(); else if (g.st > 7.5) { g.wary = .1; g.goal = null; go(g, 'prowl'); }
    if (!g.poke || Math.hypot(g.poke[0] - g.x, g.poke[1] - g.z) < .8 || g.st < dt * 1.5) { const a = Math.random() * 6.3; g.poke = [g.spot.x + Math.sin(a) * 4, g.spot.z + Math.cos(a) * 4]; } if (g.st % 3 > 1.4) { to = g.poke; speed = 1.4; }
  } else if (s === 'roar') { face = Math.atan2(g.spot.x - g.x, g.spot.z - g.z); if (hunts) face = Math.atan2(hero.x - g.x, hero.z - g.z); if (g.st > 1.55) go(g, 'charge'); }
  else if (s === 'charge') {
    const at = g.rampage || g.lost < .8 ? hunts ? { x: hero.x, z: hero.z } : { x: mine.x, z: mine.z } : g.spot, tightAt = g.cave ? roomOn(at.x, at.z) : 0, safe = g.cave && (tightAt === TIGHT || !!CAVE.rooms[tightAt].tight), out = !g.cave && !g.rampage && (hero.x > -158 || hero.swim);
    g.wind = clamp(g.wind + (g.wind < 0 ? dt * .9 : -dt), -3, 4.5); if (g.wind <= 0 && g.wind > -.1) g.wind = -2.6; else if (g.wind < 0 && g.wind > -.3) g.wind = 4.5;      // runs in bursts, then drops to a heavy trot
    speed = g.wind > 0 ? 6 : 4.1; to = [at.x, at.z]; turn = 6;
    if (g.rampage && !hunts) { speed = 1.6; if (Math.hypot(to[0] - g.x, to[1] - g.z) < 9) speed = 0; }
    else if (safe && (roomGap(tightAt, g.x, g.z) < 9 || g.st > 3 && g.went < .3) || out && (hero.swim ? lakeGap(g.x, g.z) < 2 : g.x > -165)) { if (g.barred) { g.barred = false; g.prey = null; g.wary = .1; g.calmFor = 4; g.goal = null; go(g, 'search'); } else { g.barred = true; go(g, 'roar'); } }      // too narrow, too deep or too far: he can only roar
    else if (!g.rampage && (g.lost > 3.2 && Math.hypot(to[0] - g.x, to[1] - g.z) < 2 || g.lost > 9)) { g.prey = null; g.wary = .55; go(g, 'search'); }
    else if (hunts && d < 2.9 && g.cool <= 0 && together(g, hero)) { g.side = -g.side; g.hitDone = false; go(g, !hero.fly && Math.random() < .32 ? 'grab' : 'swipe'); }
    if (hunts && d < 1.7) { speed = 0; face = Math.atan2(hero.x - g.x, hero.z - g.z); }
  } else if (s === 'swipe' || s === 'grab') {
    const when = s === 'grab' ? .72 : .56, long = s === 'grab' ? 1.5 : 1.15; if (g.st < when - .12 && hunts) { face = Math.atan2(hero.x - g.x, hero.z - g.z); turn = 5; if (d > 2) { speed = 3.4; to = [hero.x, hero.z]; } }
    if (!g.hitDone && g.st >= when) {
      g.hitDone = true; const q = hero, off = Math.abs(facing(g, q)), hits = hunts && d < (s === 'grab' ? 2.7 : 3) && off < (s === 'grab' ? .75 : 1.15) && together(g, q) && q.move !== 'roll' && q.down <= 0;
      if (hits && s === 'grab') { g.caught = q; go(g, 'hold'); } else if (hits) maul(g, q, oneOfUs(q) ? 26 : 48, {});
      if (s === 'swipe' && Math.random() < .5 && hits) g.again = true;
    }
    if (g.st > long && g.state === s) { if (g.again) { g.again = false; g.side = -g.side; g.hitDone = false; go(g, 'swipe'); g.st = .16; } else { g.cool = .5 + Math.random() * .8; go(g, 'charge'); } }
  } else if (s === 'hold') { if (!hunts || g.st > 1.15) { go(g, 'throw'); if (hunts) maul(g, hero, oneOfUs(hero) ? 34 : 90, { crush: true }); } }      // the flight itself is in inHisHand
  else if (s === 'throw') { if (g.st > .9) { g.cool = 1.4; go(g, 'charge'); } }
  else if (s === 'reel') { if (g.st > 1.7) { g.cool = .4; go(g, 'charge'); } }
  else if (s === 'dive') { speed = 1; to = g.cave ? [CAVE.rooms[0].x, CAVE.rooms[0].z] : [LAKE.x, LAKE.z]; }
  if (s === 'reel' && g.st < .5) { speed = -1.6; vx = -Math.sin(g.heading) * 1.6; vz = -Math.cos(g.heading) * 1.6; }
  if (to && speed > 0) {
    if (g.cave) { const [x, z] = caveWay(g, to[0], to[1]), l = Math.hypot(x - g.x, z - g.z) || 1; vx = (x - g.x) / l * speed; vz = (z - g.z) / l * speed; [vx, vz] = roundPillars(g, vx, vz); } else [vx, vz] = steer(g, to[0], to[1], speed);
    if (face === null) face = Math.atan2(vx, vz);
  }
  if (face !== null) turnTo(g, face, dt * turn * (s === 'prowl' || s === 'seek' || s === 'search' ? .5 : 1));
  // He is heavy: he runs where he is pointed, and swings wide on the corners.
  const k = Math.min(1, dt * (speed > 3 ? 3.2 : 4)), align = to && speed > 0 ? .35 + .65 * Math.max(0, Math.cos(angleGap(Math.atan2(vx, vz), g.heading))) : 1; g.vx += (vx * align - g.vx) * k; g.vz += (vz * align - g.vz) * k; g.x += g.vx * dt; g.z += g.vz * dt; g.speed = Math.hypot(g.vx, g.vz);
  const px = g.x - g.vx * dt, pz = g.z - g.vz * dt; fall(g, dt); slide(g, dt); if (g.cave) { caveWalls(g); const bed = caveFloor(g.x, g.z); g.base = g.z > NETHER.z && bed < NETHER.top - 1.5 && g.base < -52 ? NETHER.top - 1.5 : bed; } else { collide(g); if (g.state !== 'dive') offShore(g, .9); }
  g.went = (g.went || 0) + (Math.hypot(g.x - px, g.z - pz) / Math.max(dt, 1e-4) - (g.went || 0)) * Math.min(1, dt * 3);
}

// ----- How he moves -----
// A pose is a row of numbers: hips (height, forward), pitch, roll, yaw, bend of the belly and of the chest, twist, head (pitch, turn, tilt),
// jaw, then right and left foot (x, y, z, heel), right and left wrist (x, y, z), and how far each hand is closed. Metres, facing z.
const gp = (body, head, feet, hands, claws = [.35, .35]) => [...body, ...head, ...feet.flat(), ...hands.flat(), ...claws];
const flipped = p => { const q = p.slice(); for (const i of [3, 4, 7, 9, 10]) q[i] = -p[i]; for (let i = 0; i < 4; i++) { q[12 + i] = p[16 + i]; q[16 + i] = p[12 + i]; } for (let i = 0; i < 3; i++) { q[20 + i] = p[23 + i]; q[23 + i] = p[20 + i]; } q[26] = p[27]; q[27] = p[26]; for (const i of [12, 16, 20, 23]) q[i] = -q[i]; return q; };
const FEET = [[-.27, .1, .1, 0], [.27, .1, -.14, 0]], WIDE = [[-.36, .1, .28, 0], [.34, .1, -.3, .1]];
const GSTAND = gp([1.04, -.1, .32, 0, 0, .32, .36, 0], [.1, 0, 0, .06], FEET, [[-.58, .56, .5], [.6, .52, .44]]);
const GSLEEP = gp([.42, -.2, 1.25, .12, 0, .16, .12, .1], [.62, .5, .3, .05], [[-.42, .1, .16, .1], [.46, .1, .02, .2]], [[-.42, .1, 1.12], [.5, .1, .92]], [.5, .55]);
const GROAR0 = gp([.98, -.05, .5, 0, 0, .25, .3, 0], [.7, 0, 0, 0], WIDE, [[-.5, .62, .5], [.5, .62, .5]], [.8, .8]), GROAR = gp([1.16, 0, .02, 0, 0, -.05, -.12, 0], [-.3, 0, 0, .78], WIDE, [[-1.08, 1.4, .3], [1.08, 1.4, .3]], [.0, .0]);
const GWIND = gp([1.02, -.1, .2, .06, -.2, .12, .1, -.75], [.05, .55, 0, .25], WIDE, [[-1.02, 2.0, -.12], [.5, 1.0, .72]], [.05, .4]), GCUT = gp([.94, .16, .36, -.06, .2, .25, .2, .15], [.0, -.1, 0, .6], WIDE, [[-.35, 1.36, 1.16], [.75, .8, -.1]], [.12, .4]), GPAST = gp([.9, .18, .4, -.1, .34, .3, .3, .8], [.1, -.45, 0, .4], WIDE, [[.55, .78, .7], [.8, .85, -.3]], [.2, .4]);
const GOPEN = gp([.96, -.12, .3, 0, 0, .15, .12, 0], [.0, 0, 0, .5], WIDE, [[-1.05, 1.35, .42], [1.05, 1.35, .42]], [0, 0]), GSNATCH = gp([.88, .3, .55, 0, 0, .3, .25, 0], [-.05, 0, 0, .7], WIDE, [[-.2, 1.05, 1.12], [.2, 1.05, 1.12]], [.55, .55]);
const GHOLD = gp([1.16, 0, .04, 0, 0, .05, .02, .1], [.0, 0, .08, .75], WIDE, [[-.16, 1.62, 1.0], [.17, 1.6, .98]], [.6, .6]), GBACK = gp([1.08, -.1, 0, .06, -.3, -.05, -.1, -.5], [.05, .4, 0, .4], WIDE, [[-.6, 1.95, .1], [-.2, 1.9, .3]], [.6, .6]), GHURL = gp([.92, .25, .5, -.05, .25, .3, .3, .5], [.05, -.2, 0, .8], WIDE, [[-.25, 1.1, 1.2], [.4, 1.2, 1.1]], [0, 0]);
const GREEL = gp([.96, -.25, -.12, .12, .2, -.1, -.1, .3], [-.35, .4, .25, .6], [[-.36, .1, -.35, .1], [.34, .1, .25, 0]], [[-.85, 1.15, .1], [.12, 1.45, .45]], [.1, .7]), GREEL2 = gp([.86, 0, .5, .05, 0, .35, .35, .1], [.5, .1, .1, .3], WIDE, [[-.6, .5, .6], [.14, 1.2, .5]], [.2, .7]);
const GWAKE = gp([.62, -.1, .8, 0, 0, .25, .2, 0], [.3, 0, 0, .3], [[-.36, .1, .2, 0], [.36, .1, .1, .1]], [[-.5, .1, .95], [.5, .1, .9]], [.2, .2]);
const GKNEEL = gp([.62, -.15, .3, .05, 0, .3, .3, .1], [.65, .2, .15, .35], [[-.3, .12, -.5, 1.2], [.32, .12, -.45, 1.2]], [[-.7, .35, .5], [.25, 1.05, .4]], [.3, .7]), GFALL = gp([.24, -.1, 1.42, .1, 0, .12, .06, .1], [1.25, .7, .2, .4], [[-.34, .08, -1.1, 1.3], [.4, .08, -1.05, 1.35]], [[-.72, .1, 1.35], [.8, .1, .5]], [.45, .5]);
const GKEYS = {
  sleep: [[0, GWAKE], [1.6, GSLEEP]], wake: [[0, GSLEEP], [.9, GWAKE], [1.8, GSTAND]], climb: [[0, GSLEEP], [.9, GWAKE], [1.8, GSTAND]], dive: [[0, GSTAND], [.9, GWAKE], [1.7, GSLEEP]],
  roar: [[0, GSTAND], [.34, GROAR0], [.6, GROAR], [1.3, GROAR], [1.55, GSTAND]], swipe: [[0, GSTAND], [.4, GWIND], [.5, GWIND], [.6, GCUT], [.72, GPAST], [.88, GPAST], [1.15, GSTAND]], grab: [[0, GSTAND], [.48, GOPEN], [.62, GOPEN], [.76, GSNATCH], [1.0, GSNATCH], [1.5, GSTAND]],
  hold: [[0, GSNATCH], [.3, GHOLD], [.85, GHOLD], [1.12, GBACK]], throw: [[0, GBACK], [.16, GHURL], [.42, GHURL], [.9, GSTAND]], reel: [[0, GSTAND], [.16, GREEL], [.5, GREEL], [.9, GREEL2], [1.3, GREEL2], [1.7, GSTAND]], dead: [[0, GSTAND], [.3, GREEL], [.75, GREEL], [1.3, GKNEEL], [2.3, GKNEEL], [2.85, GFALL], [3, GFALL]]
};
const along3 = (keys, t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; return mixTo(keys[i][1], keys[i + 1][1], smooth(t, keys[i][0], keys[i + 1][0])); };
function grendelPose(a, dt, time) {
  a.model.visible = a.cave === !!mine.cave || a.rampage; if (!a.model.visible) { a.group.visible = false; if (!net.host) return; }
  if (a.freeze > 0) { a.freeze -= dt; dt = 0; }
  if (net.guest) { a.st += dt; a.cave = (a.base || 0) < -8; }
  const u = a.model.userData, s = a.dead ? 'dead' : a.state, spd = a.speed / BIG, run = smooth(a.speed, 2.6, 4.2), walk = smooth(a.speed, .06, .7), T = Math.PI * 2, breath = Math.sin(time * (s === 'sleep' ? 1.18 : run > .3 ? 5 : 2)), wary = a.wary || 0;
  if (dt > 0) { a.joltV += (-a.jolt * 170 - a.joltV * 14) * dt; a.jolt += a.joltV * dt; }
  a.phase += dt * spd / (1.75 + (3.5 - 1.75) * run) * T;
  const t = a.dead ? a.dead.t : a.st, ph = a.phase, gait = !GKEYS[s] || s === 'dive';
  let p;
  if (GKEYS[s]) { p = along3(GKEYS[s], t); if (a.side < 0 && (s === 'swipe' || s === 'throw' || s === 'hold')) p = flipped(p); else p = p.slice(); } else p = GSTAND.slice();
  if (s === 'sleep') { p[0] += breath * .02; p[6] += breath * .035; p[8] += breath * .03 - wary * .25; p[9] += wary * Math.sin(time * 1.3) * .5; p[11] += .04 + .05 * Math.max(0, breath); if (wary > .3) p[27] += Math.sin(time * 6) * .15; }
  if (s === 'listen' || s === 'search') {                // up on his toes to the smell of you: quick short sniffs, a slow turn of the head
    const sniff = (t % 1.9) < .85 ? Math.max(0, Math.sin(t * 23)) : 0, look = Math.sin(t * 1.6); p[0] += .03; p[2] -= .08; p[8] = -.22 + sniff * -.07; p[9] = look * .85; p[10] = .22 * Math.sin(t * 1.1); p[11] = .05 + sniff * .05; p[20] += .05; p[21] += .12; p[7] = look * .2;
  }
  if (s === 'seek') { p[8] -= .1; p[9] = Math.sin(time * 1.9) * .35; p[11] = .16; }
  if (s === 'roar' && t > .5 && t < 1.35) { const q = Math.sin(time * 41) * .025; p[9] += q * 2 + Math.sin(t * 9) * .12; p[8] += q; p[11] += q * 2; p[6] += q; }
  if (s === 'hold') { const q = Math.sin(time * 37) * .02; p[9] += q; p[20] += q; p[23] += q; }
  if (walk > .01 && !a.dead && (gait || run > .1 || s === 'grab' || s === 'swipe')) {
    const w = p.slice(), cyc = q => ((ph / T + q) % 1 + 1) % 1, step = (c, duty, half, lift) => { if (c < duty) { const k = c / duty; return [half * (1 - 2 * k), 0, .55 * smooth(k, .72, 1)]; } const k = (c - duty) / (1 - duty), e = k * k * (3 - 2 * k); return [half * (2 * e - 1), lift * Math.sin(Math.PI * k), .55 * (1 - k) - .22 * k]; };
    const sw = Math.cos(ph), bob = Math.cos(ph * 2 - .7);
    w[0] += -.045 * bob - .02; w[3] += .075 * Math.sin(ph); w[4] += .1 * sw; w[7] += -.22 * sw; w[8] += .05 * bob; w[10] += -.05 * Math.sin(ph); w[2] += .1; w[5] += .04;
    [0, 1].forEach(i => { const side = i ? 1 : -1, [z, y, h] = step(cyc(i * .5), .62, .54, .17), o = 12 + i * 4, m = 20 + i * 3; w[o] = side * .25; w[o + 1] = .1 + y + h * .09; w[o + 2] = z - .02; w[o + 3] = h; const f = -Math.cos(ph + i * Math.PI); w[m] = side * (.58 + .04 * f); w[m + 1] = .52 + .1 * Math.abs(f); w[m + 2] = .42 + .4 * f; });
    if (run > .01) {                                   // down on all fours: hind feet together, then both hands, head low between the shoulders
      const r = w.slice(), g1 = Math.sin(ph), L = .62; r[0] = .78 + .07 * Math.sin(ph + .9); r[1] = -.12; r[2] = .92 + .2 * Math.sin(ph + 2.4); r[3] = .04 * g1; r[4] = 0; r[5] = .16 - .2 * Math.sin(ph + 2.2); r[6] = .1 - .12 * Math.sin(ph + 2); r[7] = .1 * g1; r[8] = -.02 + .08 * g1; r[9] = 0; r[10] = .05 * g1; r[11] = .34 + .12 * g1;
      [0, 1].forEach(i => { const side = i ? 1 : -1, [z, y, h] = step(cyc(i * .11), .34, L, .34), [hz, hy] = step(cyc(.47 + (1 - i) * .12), .36, L, .4), o = 12 + i * 4, m = 20 + i * 3; r[o] = side * .3; r[o + 1] = .1 + y + h * .12; r[o + 2] = z - .02; r[o + 3] = h * 1.7; r[m] = side * (.4 + hy * .3); r[m + 1] = .13 + hy; r[m + 2] = .9 + hz; r[26 + i] = .1 + hy; });
      for (let i = 0; i < w.length; i++) w[i] += (r[i] - w[i]) * run;
    }
    const part = gait ? walk : walk * .8; for (let i = 0; i < p.length; i++) if (gait || i >= 12 && i < 20) p[i] += (w[i] - p[i]) * part;
  }
  // Ease from whatever he was doing. Blows are followed closely, everything else has weight.
  const quick = s === 'swipe' || s === 'grab' || s === 'throw' ? 34 : run > .3 ? 22 : s === 'dead' ? 26 : 9, shown = a.numbers ||= p.slice(), k = 1 - Math.exp(-dt * quick);
  if (a.wasState !== s) { a.wasState = s; a.settle = 0; } a.settle = Math.min(1, (a.settle ?? 1) + dt * 4);
  for (let i = 0; i < p.length; i++) shown[i] += (p[i] - shown[i]) * (dt > 0 ? k * (.35 + .65 * a.settle) : 0);
  const n = shown, bend = a.jolt;
  const Ph = V(0, n[0], n[1]), Qh = spin3(n[2], n[4], n[3], 'YXZ'), Ps = u.spine.position.clone().applyQuaternion(Qh).add(Ph), Qs = Qh.clone().multiply(spin3(n[5] - bend * .5, n[7] * .4, 0)), Pt = u.torso.position.clone().applyQuaternion(Qs).add(Ps), Qt = Qs.clone().multiply(spin3(n[6] + breath * .015 - bend * .5, n[7] * .6, 0));
  u.hips.position.copy(Ph); u.hips.quaternion.copy(Qh); u.spine.rotation.set(n[5] - bend * .5, n[7] * .4, 0); u.torso.rotation.set(n[6] + breath * .015 - bend * .5, n[7] * .6, 0); u.torso.scale.setScalar(1 + breath * (s === 'sleep' ? .022 : .01));
  const Qn = Qt.clone().slerp(spin3(n[8] * .6, n[9] * .5, n[10] * .4, 'YXZ'), .55), Qhd = spin3(n[8] + bend * .4, n[9], n[10], 'YXZ');
  u.neck.quaternion.copy(Qt).invert().multiply(Qn); u.head.quaternion.copy(Qn).invert().multiply(Qhd); u.jaw.rotation.x = Math.max(0, n[11]);
  a.sway = (a.sway || 0) + ((run * .5 + Math.sin(ph) * .08 * walk - n[6] * .3) - (a.sway || 0)) * Math.min(1, dt * 6); u.mane.rotation.set(-a.sway, 0, Math.sin(time * 1.4) * .03);
  u.legs.forEach((leg, i) => {
    const o = 12 + i * 4, side = i ? 1 : -1, [q1, q2, W] = limbTo(leg.hip, leg.knee, Qh, Ph, V(n[o], n[o + 1], n[o + 2]), V(side * .28, .1, 1));
    leg.hip.quaternion.copy(q1); leg.knee.quaternion.copy(q2); leg.foot.quaternion.copy(W.invert().multiply(spin3(n[o + 3], side * .22, 0, 'YXZ')));
  });
  u.arms.forEach((arm, i) => {
    const o = 20 + i * 3, side = i ? 1 : -1, low = 1 - smooth(n[o + 1], .16, .42), [q1, q2, W] = limbTo(arm.shoulder, arm.elbow, Qt, Pt, V(n[o], n[o + 1], n[o + 2]), V(side * .75, -.1 + low * .5, -.65));
    arm.shoulder.quaternion.copy(q1); arm.elbow.quaternion.copy(q2);
    if (low > .01) { const X = V(0, side, 0), Y = V(-side * .15, .12, -1).normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize(); arm.wrist.quaternion.identity().slerp(W.invert().multiply(Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)))), low); } else arm.wrist.rotation.set(-.12, 0, 0);      // flat on the ground
    const c = Math.max(0, n[26 + i]) * (1 - low * .6) + Math.sin(time * 3 + i * 2) * .03; arm.fingers.rotation.z = -side * (.1 + c * .95); arm.tips.rotation.z = -side * (.2 + c * 1.1);
  });
  const lit = a.dead ? Math.max(0, 1 - a.dead.t / 3) : s === 'sleep' ? wary > .3 ? .35 : 0 : (time * .7 % 4.1) < .1 ? 0 : 1; u.eyes.scale.set(1, Math.max(.0001, lit), lit > .01 ? 1 : .0001);
  a.group.position.set(a.x, a.y + (a.base || 0) - (s === 'dive' ? smooth(t, .5, 1.7) * 2.4 : s === 'climb' ? (1 - smooth(t, 0, 1.1)) * 2.2 : 0), a.z); a.group.rotation.set(0, a.heading, 0);
  if (a.dead) grendelLies(a, dt);
  smearLimbs(a, dt, a.dead ? 0 : s === 'swipe' && t > .46 && t < .8 ? 1 : s === 'grab' && t > .6 && t < .85 || s === 'throw' && t < .3 ? .8 : run > .5 ? .3 : 0);
  inHisHand(a, dt);
}
function grendelLies(a, dt) {                            // to his knees, and then his whole length. The ground feels it
  const d = a.dead, was = d.t; d.t += dt; if (was < 2.75 && d.t >= 2.75) { if (Math.hypot(a.x - mine.x, a.z - mine.z) < 30 && !!a.cave === !!mine.cave) shake = Math.max(shake, .9); burst(V(a.x + Math.sin(a.heading), (a.base || 0) + .15, a.z + Math.cos(a.heading)), 0x6a6458, 30, 3); }
  if (!d.pool && d.t > 3.4) { d.pool = true; Object.assign(puddles[nextPuddle], { start: 0, age: 0, size: 1.9, turn: a.heading }).p.set(a.x + Math.sin(a.heading) * .8, (a.base || 0) + (a.cave ? .02 : floorAt(a.x, a.z)), a.z + Math.cos(a.heading) * .8); nextPuddle = (nextPuddle + 1) % puddles.length; }
  a.group.position.y -= smooth(d.t, LIE, LIE + SINK) * 1.1; if (d.t > LIE + SINK && !a.gone) a.gone = true;
}
// Whoever he holds goes where his hands go. Each player's own screen does this for its own player; the host does it for villagers.
let clutched = null;
function inHisHand(g, dt) {
  const q = g.state === 'hold' && !g.dead ? g.prey : null, held = q && (q === mine || !q.friend && !net.guest) && !(q.down > 0) ? q : null;
  if (clutched && !held) { if (!clutched.dead) { clutched.vy = 4; clutched.kx = Math.sin(g.heading) * (oneOfUs(clutched) ? 19 : 14); clutched.kz = Math.cos(g.heading) * (oneOfUs(clutched) ? 19 : 14); } clutched = null; }
  if (!held) return; clutched = held; const u = g.model.userData, at = u.arms[0].fingers.getWorldPosition(V(0, 0, 0)).add(u.arms[1].fingers.getWorldPosition(V(0, 0, 0))).multiplyScalar(.5), k = Math.min(1, dt * 14);
  held.x += (at.x - held.x) * k; held.z += (at.z - held.z) * k; held.y += (Math.max(.05, at.y - g.group.position.y - 1.25) - held.y) * k; held.vy = 0; held.speed = 0; held.kx = held.kz = 0; held.move = null; held.guard = false; shake = held === mine ? Math.max(shake, .25) : shake;
}

// To friends' screens: what he is doing, to whom, for how long already, with which hand, how wary he is, and whether he is loose.
const packGrendel = () => [GRENDEL_STATES.indexOf(grendel.state), grendel.prey === mine ? 0 : grendel.prey?.friend ? grendel.prey.id : -1, near2(grendel.st), grendel.side, near2(grendel.wary), grendel.rampage ? 1 : 0];
function heardGrendel(m) {
  const g = grendel, state = Array.isArray(m) && GRENDEL_STATES[m[0]]; if (!state || !m.slice(0, 6).every(num)) return;
  if (g.state !== state || Math.abs(g.st - m[2]) > .4) { g.state = state; g.st = clamp(m[2], 0, 1e5); } g.prey = m[1] < 0 ? null : byId(m[1]) || null; g.side = m[3] < 0 ? -1 : 1; g.wary = clamp(m[4], 0, 1); g.rampage = !!m[5];
}

// ----- What you hear of him -----
const GROWLS = { asleep: ['gr-sleep'], sniff: ['gr-sniff'], growl: ['gr-growl1', 'gr-growl2'], roar: ['gr-roar'], strike: ['gr-snarl1', 'gr-snarl2'], hurt: ['gr-hurt'], die: ['gr-die'] };
function grendelVoice(dt) {
  const g = grendel; if (!sound.ctx || !sound.on || g.inside || g.gone || !!g.cave !== !!mine.cave) { g.heardState = g.state; return; }
  const cry = (kind, loud, reach, rate = 1) => playFrom(another(GROWLS[kind], g), g.x, g.z, loud, reach, { rate: rate * (.95 + Math.random() * .1), dull: kind === 'asleep' ? .8 : 1.7 }), close = Math.max(0, 1 - Math.hypot(g.x - mine.x, g.z - mine.z) / 26), s = g.dead ? 'dead' : g.state;
  if (s !== g.heardState) {
    if (s === 'dead') cry('die', 1, 70); else if (s === 'roar') { cry('roar', 1, 80); shake = Math.max(shake, close * .9); } else if (s === 'swipe' || s === 'grab' || s === 'throw') cry('strike', .8, 40); else if (s === 'listen' || s === 'search') cry('sniff', .8, 26); else if (s === 'seek' || s === 'wake') cry('growl', .7, 36);
    g.heardState = s; g.call = 1.5 + Math.random();
  }
  if (g.hp < (g.heardHp ?? g.hp) && !g.dead && !(g.sore > 0)) { cry('hurt', .75, 45); g.sore = 1.1; } g.heardHp = g.hp; g.sore = (g.sore || 0) - dt; if (g.dead) return;
  g.call = (g.call || 0) - dt; if (g.call <= 0) { if (s === 'sleep') { cry('asleep', .75, 34); g.call = 5.3; } else if (s === 'listen' || s === 'search') { cry('sniff', .8, 26); g.call = 2.6; } else if (s === 'charge') { cry('growl', .7, 40, 1.15); g.call = 2 + Math.random() * 1.5; } else { cry('growl', .4, 28); g.call = 7 + Math.random() * 7; } }
  const foot = Math.floor(g.phase / Math.PI * (g.speed > 3.4 ? 2 : 1)); if (foot !== g.foot && g.speed > .5) { playFrom('land', g.x, g.z, g.speed > 3 ? .8 : .5, 30, { rate: .5 + Math.random() * .08 }); shake = Math.max(shake, close * close * (g.speed > 3 ? .3 : .12)); } g.foot = foot;
}
