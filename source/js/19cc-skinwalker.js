// ---------- The body of the thing in the wood ----------
// Twice a man's height, starved to the bone, in the rags of whoever it was before. Its arms are longer than it is
// upright, so its hands lie on the ground. The face is nearly a man's: the grin goes on too far, and the jaw is loose.
// Measured in metres from the ground, standing straight, z toward its front.
const LONG = { hip: 2.26, knee: 1.2, ankle: .11, shin: 1.09, thigh: 1.06, shoulder: 3.0, elbow: 1.58, wrist: .2, neck: .94, tall: 3.8 };
const makeSkinwalker = () => {
  const root = new THREE.Group(), bones = [], bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  const hips = bone(root, 0, 2.3, 0), torso = bone(hips, 0, .05, 0), head = bone(torso, 0, LONG.neck, .02), jaw = bone(head, 0, .135, -.004);
  const legs = [-1, 1].map(s => { const hip = bone(hips, s * .1, LONG.hip - 2.3, 0), knee = bone(hip, 0, -LONG.thigh, 0); return { hip, knee, foot: bone(knee, 0, -LONG.shin, 0) }; });
  const arms = [-1, 1].map(s => {
    const shoulder = bone(torso, s * .2, LONG.shoulder - 2.35, 0), elbow = bone(shoulder, s * .035, LONG.elbow - LONG.shoulder, 0), wrist = bone(elbow, s * .012, LONG.wrist - LONG.elbow, .01), fingers = bone(wrist, 0, -.13, .004);
    return { shoulder, elbow, wrist, fingers, tips: bone(fingers, 0, -.15, 0) };
  });
  const rags = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => bone(hips, x * .1, .02, z * .07)), shreds = [-1, 1].map(s => bone(torso, s * .12, .6, -.06));      // cloth that swings by itself
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), index = new Map(bones.map((b, i) => [b, i])), pieces = [];
  const part = (geo, color, weigh, pattern) => {
    dress(geo, color, pattern); const p = geo.attributes.position, ids = [], w = [];
    for (let i = 0; i < p.count; i++) { const [a, b = a, t = 0] = typeof weigh === 'function' ? weigh(p.getX(i), p.getY(i), p.getZ(i)) : [weigh]; ids.push(index.get(a), index.get(b), 0, 0); w.push(1 - t, t, 0, 0); }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); pieces.push(geo);
  };
  const WOOL = ['wool', 8, 14], LINEN = ['linen', 8, 16], SKIN = 0xb8b2a8, BLOOD = 0x5a100c, COAT = 0x5a452c, HOSE = 0x352b26, DIRT = 0x3a3026;
  aside(7331, () => {
    // ----- Skin: grey, stretched, filthy toward the hands and feet -----
    const blotch = (x, y, z) => .86 + .16 * Math.sin(x * 31 + y * 9) * Math.sin(y * 17 + z * 23), flesh = (x, y, z) => new THREE.Color(SKIN).lerp(new THREE.Color(DIRT), .55 * smooth(-y, -1.0, -.1)).multiplyScalar(blotch(x, y, z));
    const grimed = (x, y, z) => new THREE.Color(SKIN).lerp(new THREE.Color(DIRT), .75 * smooth(-y, -1.5, -.1)).multiplyScalar(blotch(x, y, z));
    // What brambles leave of cloth: slits in threes, holes, and a hem in strips. Triangles are simply left out.
    const tear = (geo, keep) => {
      const src = geo.toNonIndexed(), p = src.attributes.position, all = Object.entries(src.attributes), out = all.map(() => []);
      for (let i = 0; i < p.count; i += 3) { let x = 0, y = 0, z = 0; for (let k = i; k < i + 3; k++) { x += p.getX(k) / 3; y += p.getY(k) / 3; z += p.getZ(k) / 3; } if (keep(x, y, z)) all.forEach(([, a], n) => { for (let k = i; k < i + 3; k++) for (let c = 0; c < a.itemSize; c++) out[n].push(a.array[k * a.itemSize + c]); }); }
      const g = new THREE.BufferGeometry(); all.forEach(([name, a], n) => g.setAttribute(name, new THREE.Float32BufferAttribute(out[n], a.itemSize))); return g;
    };
    const strip = (n, low, high) => { const ends = Array.from({ length: n }, (_, i) => between(low, high) + (i % 3 === 0 ? (high - low) * .35 : 0)); return a => ends[((Math.floor((a / TURN + 1) * n) % n) + n) % n]; };
    const slit = (a, y, lean, every, wide) => { const t = (a * .16 + y * lean) * every, k = t - Math.floor(t), third = ((Math.floor(t) % 4) + 4) % 4, gone = Math.sin(a * 5 + y * 3.1 + every) > -.35; return third < 3 && gone && k < wide; };
    const cloth = hex => (x, y, z) => { const k = Math.sin(x * 43 + y * 21) * Math.sin(z * 37 - y * 15); return tint(hex, .8 + .2 * k).lerp(new THREE.Color(k > .86 ? BLOOD : DIRT), k > .86 ? .55 : .15); };

    // ----- Torso: ribs, a belly sucked in to the spine, and a neck too long for it -----
    const spine = (x, y) => [hips, torso, smooth(y, 2.3, 2.62)], ribs = (a, y) => y > 2.56 && y < 2.95 ? .05 * Math.sin(y * 92 + Math.abs(Math.cos(a)) * 2.4) * smooth(Math.abs(Math.cos(a)), .1, .4) : 0;
    const trunk = [[2.18, .085, .07], [2.26, .135, .09], [2.34, .13, .085], [2.45, .088, .062, -.012], [2.55, .1, .075, -.004], [2.68, .145, .108, .012], [2.82, .168, .118, .012], [2.94, .178, .1, .002], [3.03, .13, .07, -.01], [3.08, .06, .05, -.01]];
    part(loft(trunk, { seg: 26, sub: 5, wave: ribs }), (x, y, z) => flesh(x, y, z).multiplyScalar(y > 2.56 && y < 2.95 ? .74 + .26 * Math.sin(y * 92 + 1.1) : 1), spine);
    part(loft([[3.02, .062, .056, -.01], [3.1, .042, .044, -.004], [3.2, .037, .042, .008], [3.31, .044, .05, .014]], { seg: 14 }), (x, y, z) => flesh(x, y, z).multiplyScalar(.82 + .14 * Math.sin(Math.atan2(z, x) * 9)), (x, y) => [torso, head, smooth(y, 3.08, 3.28)]);
    for (let i = 0; i < 11; i++) { const y = 2.42 + i * .062, z = -(.055 + .055 * Math.sin((y - 2.4) / .7 * 2.6)); part(at(oval(.014, .018, .02), 0, y, z - .012), tint(SKIN, .82), spine); }      // the knobs of its back
    for (const s of [-1, 1]) { part(at(capsule(.011, .15), s * .1, 3.0, .062, 0, 0, s * 1.42), tint(SKIN, .95), torso); part(at(oval(.05, .1, .02), s * .09, 2.85, -.1, 0, s * .3, s * .1), tint(SKIN, .8), torso); }

    // ----- Legs and long bare feet -----
    legs.forEach((leg, i) => {
      const s = i ? 1 : -1, x = s * .1, w = (px, y) => y > 1.7 ? [leg.hip, hips, smooth(y, 2.12, 2.36)] : y > .5 ? [leg.knee, leg.hip, smooth(y, 1.13, 1.28)] : [leg.foot, leg.knee, smooth(y, .08, .16)];
      part(loft([[.08, .03, .036, -.006, x], [.18, .028, .034, -.006, x], [.45, .036, .046, -.012, x], [.8, .044, .058, -.016, x], [1.08, .037, .042, 0, x], [1.2, .055, .06, .012, x], [1.32, .04, .044, .002, x], [1.7, .052, .058, 0, x], [2.08, .068, .075, 0, x], [2.32, .06, .072, 0, x * .92]], { seg: 12, sub: 3 }), grimed, w);
      part(loft([[-.09, .02, .022, -.002], [-.06, .034, .036, -.006], [0, .03, .036, 0], [.1, .036, .03, -.012], [.2, .05, .02, -.024], [.24, .046, .013, -.03]], { seg: 12, square: .1 }).rotateX(Math.PI / 2).translate(x + s * .008, .05, 0), tint(DIRT, 1.5), leg.foot);
      for (let k = 0; k < 4; k++) { const tx = x + s * .008 + (k - 1.5) * .026; part(at(capsule(.0105, .07), tx, .018, .27 - Math.abs(k - 1.2) * .012, Math.PI / 2 + .12, 0, 0), tint(DIRT, 1.6), leg.foot); part(at(new THREE.ConeGeometry(.008, .05, 5), tx, .012, .335 - Math.abs(k - 1.2) * .012, Math.PI / 2 + .3, 0, 0), 0x1c1612, leg.foot); }
      // Hose in ribbons from the thigh down, and holes worn at the knee.
      const hem = strip(17, .42, 1.25), sway = (a, y) => .1 * smooth(1.3 - y, 0, .8) * Math.sin(a * 5 + y * 6);
      part(tear(loft([[.4, .066, .072, -.014, x], [.8, .062, .074, -.014, x], [1.1, .054, .058, 0, x], [1.2, .068, .074, .012, x], [1.32, .056, .06, .002, x], [1.7, .068, .074, 0, x], [2.08, .084, .09, 0, x], [2.36, .078, .092, 0, x * .92]], { seg: 34, sub: 8, wave: sway }), (px, y, z) => { const a = Math.atan2(z, px - x); return y > hem(a) && !slit(a + i, y, .9, 4.6, .42) && Math.hypot(px - x + s * .02, (y - 1.2) * .7, z - .08) > .07; }), cloth(HOSE), w, WOOL);
    });

    // ----- Arms: two long bones, a knob between them, and fingers half as long as a man's forearm -----
    arms.forEach((arm, i) => {
      const s = i ? 1 : -1, bend = y => s * (.2 + .035 * smooth(3 - y, 0, 1.4) + .012 * smooth(1.58 - y, 0, 1.3)), w = (x, y) => y > 2.2 ? [arm.shoulder, torso, smooth(y, 2.93, 3.05) * .6] : y > .9 ? [arm.elbow, arm.shoulder, smooth(y, 1.5, 1.66)] : [arm.wrist, arm.elbow, smooth(y, .16, .26)];
      const ring = (y, rx, rz, z = 0) => [y, rx, rz, z, bend(y)];
      part(loft([ring(.16, .019, .026), ring(.26, .021, .027), ring(.6, .028, .032), ring(1.1, .036, .04), ring(1.44, .031, .034), ring(1.57, .044, .046, -.012), ring(1.7, .031, .034), ring(2.2, .036, .041), ring(2.7, .042, .048), ring(2.92, .054, .058), ring(3.02, .036, .04), ring(3.05, .012, .016)], { seg: 12, sub: 4 }), (x, y, z) => new THREE.Color(SKIN).lerp(new THREE.Color(DIRT), .8 * smooth(-y, -1.5, -.15)).multiplyScalar(blotch(x, y, z)), w);
      const hx = s * .247, tone = tint(DIRT, 1.25); part(loft([[.06, .017, .042, .01, hx], [.1, .02, .044, .01, hx], [.16, .019, .034, .008, hx], [.21, .019, .026, .004, hx]], { seg: 10, square: .2 }), tone, arm.wrist);
      [[-.026, .92], [-.004, 1.1], [.019, 1.05], [.041, .86]].forEach(([z, l]) => { part(at(capsule(.0098, .13 * l), hx, -.005 - .02 * l, z), tone, arm.fingers); part(at(oval(.013, .014, .013), hx, .066, z), tint(DIRT, 1.5), arm.fingers); part(at(oval(.012, .013, .012), hx, -.082, z), tint(DIRT, 1.5), arm.tips); part(at(capsule(.0082, .1 * l), hx, -.08 - .055 * l, z), tone, arm.tips); part(at(new THREE.ConeGeometry(.008, .085, 5), hx, -.17 - .065 * l, z + .002, Math.PI, 0, 0), 0x17110e, arm.tips); });
      part(at(capsule(.0115, .1), hx - s * .012, .045, .062, .75, 0, -s * .2), tone, arm.wrist); part(at(new THREE.ConeGeometry(.008, .06, 5), hx - s * .02, -.014, .112, Math.PI - .8, 0, 0), 0x17110e, arm.wrist);
      // A sleeve that ends in rags above the elbow on one side and below it on the other, and the shirt showing under it.
      const low = i ? 1.15 : 1.9, hem = strip(13, low, low + .6), loose2 = (a, y) => .16 * smooth(2.7 - y, 0, 1.2) * Math.sin(a * 3 + y * 7);
      part(tear(loft([ring(low - .1, .07, .074), ring(1.57, .062, .066, -.01), ring(2.1, .062, .068), ring(2.6, .064, .072), ring(2.9, .078, .084), ring(3.04, .058, .066), ring(3.08, .02, .03)].sort((p, q) => p[0] - q[0]), { seg: 28, sub: 9, wave: loose2 }), (x, y, z) => { const a = Math.atan2(z, x - bend(y)); return y > hem(a) && !slit(a + i * 2, y, 1.1, 4, .42); }), cloth(COAT), w, WOOL);
      for (let k = 0; k < 5; k++) { const y = low + between(.2, .7), l = between(.22, .5), a = between(0, TURN); part(at(new THREE.PlaneGeometry(between(.02, .04), l, 1, 3), bend(y) + Math.cos(a) * .062, y - l / 2, Math.sin(a) * .066, between(-.1, .1), a, between(-.12, .12)), cloth(k % 2 ? COAT : 0x9a8f78), y - l > 1.6 ? arm.shoulder : arm.elbow, LINEN); }
    });

    // ----- The coat, or what is left: open slits across the ribs, the hem in long tatters -----
    const back = (x, y) => y > 2.36 ? spine(x, y) : [hips, x < 0 ? legs[0].hip : legs[1].hip, (1 - smooth(y, 1.95, 2.3)) * .45], hem = strip(25, 1.62, 2.24), cut = (x, y, z) => {
      const a = Math.atan2(z, x); return y > hem(a) && !slit(a, y, .8, 4.4, .42) && !slit(-a + 2, y, .62, 3.3, .2) && !(z > 0 && Math.abs(x + .02 - (y - 2.7) * .16) < .012 + .075 * smooth(y, 2.55, 3.0)) && Math.hypot(x - .1, (y - 2.62) * .8, z - .1) > .075 && Math.hypot(x + .09, (y - 2.5) * .7, z + .06) > .07; };
    part(tear(loft([[1.6, .21, .17, -.01], [1.8, .195, .155, -.01], [2.05, .175, .135, -.006], [2.28, .152, .108], [2.45, .118, .092, -.008], [2.6, .138, .108, .004], [2.75, .176, .138, .012], [2.9, .198, .132, .006], [3.0, .172, .105, -.004], [3.06, .1, .08, -.008]], { seg: 58, sub: 8, wave: (a, y) => .02 * Math.sin(a * 7 + y * 40) + .11 * smooth(2.3 - y, 0, .6) * Math.sin(a * 8 + Math.sin(a * 2) * 1.4) }), cut), cloth(COAT), back, WOOL);
    const under = strip(19, 2.05, 2.5); part(tear(loft([[2.0, .15, .115, -.004], [2.28, .14, .096], [2.45, .1, .076, -.01], [2.6, .118, .09, 0], [2.78, .164, .126, .012], [2.94, .185, .112, .002], [3.03, .14, .08, -.008]], { seg: 40, sub: 5 }), (x, y, z) => { const a = Math.atan2(z, x); return y > under(a) && !slit(a + 1, y, .7, 3.6, .42) && !(z > 0 && Math.abs(x) < .055); }), cloth(0x9a8f78), back, LINEN);      // a shirt that was white
    part(tear(loft([[2.3, .152, .11], [2.345, .15, .108]], { seg: 30, sub: 1 }), (x, y, z) => !(z > .05 && x > .02 && x < .09)), 0x2e2018, hips, ['leather', 8, 8]);
    for (let i = 0; i < 38; i++) {                     // ribbons hanging from belt and shoulders, each on a bone that swings
      const low = i < 25, a = i * 2.4 + between(-.2, .2), l = low ? between(.45, 1.15) : between(.4, 1.0), x = Math.cos(a) * (low ? .165 : .17), z = Math.sin(a) * (low ? .125 : .1), y = low ? 2.32 : 2.92, b = low ? rags[(x > 0 ? 1 : 0) + (z > 0 ? 0 : 2)] : shreds[x > 0 ? 1 : 0], g = new THREE.PlaneGeometry(between(.03, .075), l, 1, 6), p = g.attributes.position, bow = between(-.05, .05);
      for (let k = 0; k < p.count; k++) { const t = .5 - p.getY(k) / l; p.setXYZ(k, p.getX(k) * (1 - t * .75) + bow * t * t, p.getY(k), Math.sin(t * 5 + i) * .018); } g.computeVertexNormals();
      if (!low && z > 0) continue; part(at(g, x, y - l / 2, z, -Math.sin(a) * .06, Math.PI / 2 - a, 0), cloth(i % 4 === 1 ? 0x9a8f78 : i % 4 === 2 ? HOSE : COAT), (px, py) => [low ? hips : torso, b, smooth(y - py, 0, .16)], LINEN);
    }
    // ----- Brambles, still caught round it, and the scratches they made -----
    const vine = (from, to, y0, y1, r, turns, weigh, cx = 0) => {
      const n = 18, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = from + turns * TURN * t, k = r(y0 + (y1 - y0) * t) + .012 * Math.sin(i * 1.9); return V(cx + Math.cos(a) * k, y0 + (y1 - y0) * t + .02 * Math.sin(i * 1.3), Math.sin(a) * k * .8); }), c = new THREE.CatmullRomCurve3(pts);
      part(new THREE.TubeGeometry(c, n * 2, .0085, 3), 0x3b3a1e, weigh);
      for (let i = 0; i < n * 2; i++) { const o = c.getPoint((i + .5) / (n * 2)), a = i * 2.1; part(at(new THREE.ConeGeometry(.007, .042, 3), o.x + Math.cos(a) * .012, o.y + Math.sin(a) * .014, o.z + Math.sin(a * 1.7) * .012, a, 0, a * 1.3), 0x6a4a34, weigh); if (i % 5 === 0) part(at(oval(.02, .004, .013), o.x * 1.08, o.y, o.z * 1.08, a, a * 2, .4), i % 2 ? 0x4a5a2a : 0x6a5a26, weigh); }
    };
    vine(1, 0, 2.38, 3.0, y => .13 + .09 * smooth(y, 2.4, 2.85), 1.6, spine); vine(4, 0, 1.45, 2.2, () => .092, 1.5, legs[1].hip, .1); vine(2, 0, .3, 1.0, () => .072, 1.4, legs[0].knee, -.1); vine(0, 0, 1.75, 2.5, () => .062, 1.8, arms[1].shoulder, .222);
    const scratch = (x, y, z, l, turn, tilt, weigh) => part(at(box(.005, l, .003), x, y, z, 0, turn, tilt), tint(BLOOD, between(.7, 1.5)), weigh);
    for (let k = 0; k < 9; k++) { scratch(between(-.09, .09), between(2.6, 2.9), .13, between(.06, .16), 0, between(.4, .9), spine); const i = k % 2, s = i ? 1 : -1; scratch(s * .25, between(.5, 1.3), .038, between(.07, .16), 0, between(-.5, .5), arms[i].elbow); scratch(s * .1, between(.35, 1.0), .04, between(.06, .15), 0, between(-.6, .6), legs[i].knee); }

    // ----- The head. A skull modelled as a man's (its base at 1.56), then drawn out long -----
    const S = V(1.38, 1.72, 1.36), up = g => g.translate(0, -1.56, 0).scale(S.x, S.y, S.z).translate(0, 2.35 + LONG.neck, .02), skull = sculptHead({ jaw: .92, nose: .55, age: 3.4 }), surface = skull.clone(); surface.userData = skull.userData;
    const round = (x, z) => Math.atan2(Math.abs(x), z - .012), grin = q => 1.6 + .058 * (q / 1.45) ** 2.4, gap = q => .0125 * Math.max(0, 1 - (q / 1.36) ** 4) + .002;      // the line of the mouth, by how far round the face it has come; and how wide the lips have drawn back
    const face = (x, y, z) => {
      const c = new THREE.Color(SKIN).multiplyScalar(1.06), ax = Math.abs(x), hole = Math.hypot((ax - .032) / .03, (y - 1.69) / .024), q = round(x, z);
      c.multiplyScalar(.92 + .1 * Math.sin(x * 150 + y * 60) * Math.sin(y * 130));
      if (z > .02) { c.lerp(new THREE.Color(0x1a0f12), .9 * smooth(-hole, -1.75, -.85)); if (y < grin(q) + .03) c.lerp(new THREE.Color(0x4a1a16), .75 * smooth(-Math.abs(y - grin(q)), -.026, -.01)); c.multiplyScalar(1 - .3 * Math.exp(-((ax - .047) ** 2) / .00012 - ((y - 1.635) ** 2) / .0004)); }
      return c.multiplyScalar(ax > .06 ? .9 : 1);
    };
    const pull = (geo, color, weigh, pattern) => { const c = typeof color === 'function' ? color : () => new THREE.Color(color), p = geo.attributes.position, tones = new Map(); for (let i = 0; i < p.count; i++) tones.set(i, c(p.getX(i), p.getY(i), p.getZ(i))); let n = 0; up(geo); part(geo, () => tones.get(n++), weigh, pattern); };
    const lower = (x, y, z) => { const q = round(x, z); return q < 1.62 && z > -.004 && y < grin(q); };
    pull(shell(surface, (x, y, z) => { const q = round(x, z); return !lower(x, y, z) && !(z > 0 && q < 1.4 && y < grin(q) + gap(q)); }, 0), face, head);
    pull(shell(surface, (x, y, z) => { const q = round(x, z); return lower(x, y, z) && !(q < 1.4 && y > grin(q) - gap(q)); }, 0), face, jaw);
    pull(at(oval(.056, .036, .05), 0, 1.618, .03), 0x120404, head); pull(at(oval(.05, .02, .05), 0, 1.592, .032), 0x1c0606, jaw); pull(at(oval(.022, .008, .042), 0, 1.6, .05, .1), 0x4a1218, jaw);
    // Too many teeth, no two alike, in gums the lips no longer cover.
    const rim = q => { const y = grin(q), k = .9 * (y - 1.57) + .0, rx = .055 + k * .12, rz = .0675 + k * .1; return [Math.sin(q) * rx, .012 + Math.cos(q) * rz]; };
    for (let i = -12; i <= 12; i++) {
      const q = i / 12 * 1.28, [x, z] = rim(Math.abs(q)), sx = Math.sign(i) * x, y = grin(Math.abs(q)), g = gap(Math.abs(q)), broken = rand() < .14, l = (broken ? .4 : between(.85, 1.35)) * g, sharp = i % 4 === 1;
      pull(at(box(.0085, .007, .008), sx, y + g * 1.02, z - .002, 0, q, 0), 0x3a0d10, head); pull(at(box(.0085, .007, .008), sx * .97, y - g * 1.02, z - .003, 0, q, 0), 0x3a0d10, jaw);
      const tooth = (len, b, s) => pull(at(sharp ? new THREE.ConeGeometry(.0036, len * 1.5, 4).rotateX(s > 0 ? Math.PI : 0) : box(.0052, len, .0055), sx * (s > 0 ? 1 : .97), y + s * (g - len * .5), z + .001, 0, q, between(-.12, .12)), new THREE.Color([0xd8cfa8, 0xb9a878, 0xe4dcbc, 0x9a8258][Math.floor(rand() * 4)]), b);
      tooth(l, head, 1); if (rand() > .1) tooth(g * between(.7, 1.15), jaw, -1);
    }
    for (const s of [-1, 1]) {
      // Where the grin has torn on toward the ears; strings of cheek that stretch when the jaw comes down.
      for (let k = 0; k < 4; k++) { const q = 1.2 + k * .11, [x, z] = rim(q); pull(at(box(.007, .012 - k * .002, .01), s * (x + .0035), grin(q), z, 0, s * q, s * .5), BLOOD, head); }
      for (let k = 0; k < 4; k++) { const q = .98 + k * .13, [x, z] = rim(q), y = grin(q); pull(at(box(.0045, .036, .004), s * (x + .001), y, z - .001, 0, s * q, 0), k % 2 ? 0x5a1a16 : tint(SKIN, .7), (px, py) => [jaw, head, smooth(py, 2.35 + LONG.neck + (y - .012 - 1.56) * S.y, 2.35 + LONG.neck + (y + .012 - 1.56) * S.y)]); }
      pull(at(oval(.0265, .025, .013), s * .0325, 1.69, .0745, 0, s * .28), 0x060304, head);      // sockets, and nothing in them until the light catches it
      pull(at(oval(.008, .024, .016), s * .076, 1.68, -.004, -.15, s * .3), tint(SKIN, .7), head);
      for (let k = 0; k < 3; k++) pull(at(box(.0028, .05 - k * .012, .002), s * (.026 + k * .008), 1.647 - k * .003, .087 - k * .005, -.12, 0, s * .06), 0x140808, head);      // it has wept something dark
    }
    // Hair: a few lank wet ropes of it, and scalp between them.
    pull(shell(surface, (x, y, z) => y > (z > .03 ? 1.782 : z > -.02 ? 1.735 : 1.67) && Math.sin(x * 95 + 1) * Math.sin(z * 70) > -.35, .005), 0x14100e, head, ['hair', 5, 6]);
    for (let i = 0; i < 40; i++) {
      const a = -Math.PI / 2 + (i / 39 - .5) * 4.5, brow = Math.sin(a) > .3, x = Math.cos(a) * .078, z = Math.sin(a) * .09 - .01, l = brow ? between(.06, .15) : between(.14, .34), o = V(x * .7, 1.79, z * .7), m = V(x * 1.12, 1.74 - l * .2, z * 1.12), e = V(x * (brow ? .85 : 1.22) + between(-.012, .012), 1.75 - l, z * 1.1 + between(-.01, .015)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([o, m, e]), 7, between(.004, .008), 3);
      pull(g, tint(0x16110f, between(.6, 1.6)), head, ['hair', 2, 8]);
    }
  });
  const own = bodyMaterial.clone(); own.onBeforeCompile = bodyMaterial.onBeforeCompile;
  const mesh = new THREE.SkinnedMesh(mergeGeometries(pieces), own), rows = bones.length, past = new THREE.DataTexture(new Float32Array(rows * 16), 4, rows, THREE.RGBAFormat, THREE.FloatType); past.needsUpdate = true;
  own.userData = { uSmear: { value: 0 }, uPast: { value: past } }; Object.assign(mesh.userData, own.userData, { past: [] }); root.add(mesh); mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(V(0, 1.8, 0), 4.6); mesh.castShadow = true; mesh.layers.set(1);
  // Two points of light, far back in the sockets. They shine a little by themselves, as an animal's do.
  const lights = new THREE.Mesh(merge([-1, 1].flatMap(s => [paint(at(oval(.0105, .0115, .005), s * .0355 * 1.25, .13 * 1.72, .0835 * 1.36 + .012), 0xb8ae90), paint(at(oval(.005, .0055, .004), s * .0355 * 1.25, .13 * 1.72, .0835 * 1.36 + .0165), 0xfffbe6)])), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  lights.layers.set(1); head.add(lights);
  root.userData = { woman: false, face: null, hips, torso, head, jaw, legs, arms, rags, shreds, eyes: lights, cape: null, sword: null, hilt: [], body: mesh };
  return root;
};
