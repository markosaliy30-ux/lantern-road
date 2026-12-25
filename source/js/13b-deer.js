// ---------- Deer in the woods ----------
// Each deer is one mesh moved by bones, like the ducks. A herd grazes, wanders, looks up and bolts.
const deerShapes = {};                                // hook: nature: the shape of each kind, made once
const deerMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
function makeDeer(kind) {                              // 'stag', 'doe' or 'fawn'
  const fawn = kind === 'fawn', stag = kind === 'stag', c = new THREE.Color(), group = new THREE.Group(), bones = [], pieces = [];
  const bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  // weigh gives the share taken by a second bone, so joints bend smoothly
  const add = (b, geo, other = null, weigh = null) => {
    if (deerShapes[kind]) return;                      // hook: nature
    group.updateMatrixWorld(true); if (geo.index) geo = geo.toNonIndexed();
    geo.deleteAttribute('uv');
    const p = geo.attributes.position, ids = [], w = [];
    for (let i = 0; i < p.count; i++) { const k = weigh ? weigh(p.getX(i), p.getY(i), p.getZ(i)) : 0; ids.push(bones.indexOf(b), other ? bones.indexOf(other) : 0, 0, 0); w.push(1 - k, k, 0, 0); }
    geo.applyMatrix4(b.matrixWorld);
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
    pieces.push(geo);
  };
  const back = stag ? 0x5f4430 : fawn ? 0x8a6038 : 0x775336, belly = 0xc9ad86, dark = 0x33231a, pale = 0xe6d9c2;
  const fur = (hex, x, y, z) => c.set(hex).multiplyScalar(.88 + .2 * Math.abs(Math.sin(x * 91 + z * 57) * Math.sin(y * 83 + z * 41))).clone();
  const coat = (x, y, z) => {                          // y is height above the ground
    if (z < -.44 && Math.abs(x) < .1 && y > .72) return fur(pale, x, y, z);     // white rump
    if (fawn && y > .84 && Math.sin(z * 46 + x * 9) > .62 && Math.sin(x * 55 + z * 13) > .1) return fur(pale, x, y, z);
    const k = smooth(y, .68, .84); return fur(belly, x, y, z).lerp(fur(back, x, y, z), k).multiplyScalar(1 - .22 * smooth(y, 1.0, 1.08));
  };
  const body = bone(group, 0, .86, 0), toBody = (geo, f) => paint(geo.translate(0, -.86, 0), (x, y, z) => f(x, y + .86, z));
  add(body, toBody(hull([[-.55, .025, .04, .98], [-.5, .1, .13, .95], [-.38, .155, .195, .9], [-.2, .16, .195, .875], [0, .165, .2, .855], [.18, .16, .215, .85], [.32, .14, .205, .88], [.44, .095, .15, .93], [.52, .04, .07, .97]], coat), coat));
  const tail = bone(body, 0, .12, -.52);
  add(tail, paint(oval(.035, .085, .025).translate(0, -.06, -.015), (x, y, z) => z < -.02 ? c.set(back).clone() : c.set(pale).clone()));
  // Neck leans forward; the head hangs from its top.
  const neck = bone(body, 0, .07, .38), reach = V(0, .4, .3);
  add(neck, paint(loft([[-.1, .03, .04, .03], [-.03, .07, .085, .02], [.06, .078, .108], [.18, .064, .09], [.34, .05, .068], [.5, .046, .056]], { seg: 14, sub: 2 }).rotateX(Math.atan2(reach.z, reach.y)), (x, y, z) => fur(z > y * .75 + .075 ? belly : back, x, y, z)));
  const head = bone(neck, reach.x, reach.y, reach.z);
  add(head, hull([[-.1, .025, .035, .01], [-.06, .058, .066, .012], [.02, .062, .064, .004], [.09, .046, .05, -.012], [.17, .031, .036, -.03], [.225, .028, .029, -.038], [.255, .012, .013, -.04]],
    (x, y, z) => z > .222 ? c.set(0x15100d).clone() : z > .185 ? fur(pale, x, y, z) : fur(y < -.025 ? belly : back, x, y, z)));
  const ears = [-1, 1].map(s => {
    const ear = bone(head, s * .05, .055, -.045);
    add(ear, paint(new THREE.SphereGeometry(1, 8, 6).scale(.034, .088, .014).translate(0, .075, 0).rotateZ(-s * .95), (x, y, z) => c.set(z > .003 ? 0xcaa98a : back).clone()));
    add(head, paint(new THREE.SphereGeometry(.0125, 8, 6).translate(s * .057, .022, .035), 0x0b0806));
    add(head, paint(new THREE.SphereGeometry(.0035, 5, 4).translate(s * .0675, .027, .039), 0xffffff));
    return ear;
  });
  if (stag) for (const s of [-1, 1]) {                 // antlers: a swept main beam with tines
    const beam = new THREE.CatmullRomCurve3([V(s * .03, .06, -.03), V(s * .09, .17, -.13), V(s * .2, .33, -.14), V(s * .24, .49, -.03), V(s * .17, .6, .07)]);
    for (let i = 0; i < 9; i++) add(head, paint(limb(beam.getPoint(i / 9), beam.getPoint((i + 1) / 9), .022 * (1 - i / 14), .022 * (1 - (i + 1) / 14)), tint(0xa08a68, .75 + i * .05)));
    for (const [t, x, y, z] of [[.1, .03, .1, .15], [.42, .02, .15, .12], [.66, .07, .15, .02], [.82, -.02, .13, -.07]]) { const a = beam.getPoint(t); add(head, paint(limb(a, a.clone().add(V(s * x, y, z)), .014, .004), 0xbda988)); }
  }
  // Front legs fold at the knee; hind legs at the hock, which points backward.
  const leg = (s, front) => {
    const top = front ? bone(body, s * .085, -.06, .3) : bone(body, s * .09, 0, -.34), Y = front ? .8 : .86;
    const joint = front ? bone(top, 0, -.4, 0) : bone(top, 0, -.43, -.1), foot = front ? .4 : .43;
    const tone = (x, y, z) => fur(y < .2 ? 0x5a3d28 : back, x, y, z);
    add(top, paint(front ? loft([[-.42, .026, .032], [-.36, .029, .035], [-.2, .042, .06], [-.02, .058, .1], [.12, .045, .09]], { seg: 9, sub: 2 })
      : loft([[-.45, .024, .034, -.1], [-.36, .031, .046, -.08], [-.22, .055, .1, -.03], [-.04, .078, .155, .01], [.12, .055, .12]], { seg: 9, sub: 2 }), (x, y, z) => tone(x, y + Y, z)));
    add(joint, paint(loft([[-foot + .035, .022, .027, front ? .012 : .045], [-foot + .1, .018, .021, front ? .003 : .03], [-foot * .5, .0165, .021, front ? 0 : .012], [-.03, .024, .031], [.03, .022, .03]], { seg: 8, sub: 2 }), (x, y, z) => tone(x, y + foot, z)));
    add(joint, paint(new THREE.CylinderGeometry(.019, .03, .05, 7).translate(0, -foot + .025, front ? .018 : .05), 0x17110e));
    return { top, joint };
  };
  const legs = [leg(-1, true), leg(1, true), leg(-1, false), leg(1, false)];
  group.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh((deerShapes[kind] ||= [mergeGeometries(pieces)])[0], deerMat);
  const whole = mesh.geometry, plain = deerShapes[kind][1] ||= coarse(whole, .075); mesh.onAway = d => { mesh.geometry = d < 24 ? whole : plain; };
  group.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(V(0, .9, 0), 1.3); mesh.castShadow = mesh.receiveShadow = true;
  if (fawn) head.scale.setScalar(1.15);
  group.scale.setScalar(stag ? 1.12 : fawn ? .6 : .98);
  scene.add(group);
  return { group, mesh, body, neck, head, ears, tail, legs };
}
const deer = [];
for (const [x, z, herd] of [[-38, 14, ['stag', 'doe', 'doe', 'fawn']], [44, -8, ['stag', 'doe', 'fawn']], [-52, -50, ['doe', 'doe', 'fawn']], [50, 58, ['stag', 'doe', 'doe']], [46, -58, ['doe', 'stag']]]) {
  for (const kind of herd) {
    const [px, pz] = spot(1, () => [x + between(-5, 5), z + between(-5, 5)]);
    deer.push(Object.assign(makeDeer(kind), { walk4: true, kind, home: [x, z], x: px, z: pz, heading: rand() * 6.3, speed: 0, phase: rand() * 6, act: 'graze', until: between(2, 9), tx: px, tz: pz, scare: 0, down: 0, up: 0, y: 0 }));
  }
}
function updateDeer(dt, time) {
  const threats = [hero, ...npcs.filter(n => n.angry || n.scared > 0)];
  deer.forEach((d, i) => {
    if (felledDeer(d, dt)) return;                      // hook: bow (22o-bow.js)
    const away = Math.hypot(d.x - hero.x, d.z - hero.z);
    d.group.visible = away < (d.wild ? 125 : 78) && !hidden(d.x, d.z, .9, 1.7);      // hook: nature (d.wild: a deer of the east, 13g-eastlife.js)
    d.mesh.onAway(Math.hypot(d.x - camera.position.x, d.z - camera.position.z));
    if (away > (d.wild ? 140 : 95)) return;
    // Notice danger: freeze and stare first, bolt when it comes closer. Creeping up slowly works better.
    let danger = null, near = 999;
    for (const t of threats) { const q = Math.hypot(d.x - t.x, d.z - t.z); if (q < near) { near = q; danger = t; } }
    const nerve = danger.speed > 3 || danger.move ? 13 : 6.5;
    if (near < nerve && d.scare <= 0) for (const o of deer) if (Math.hypot(o.x - d.x, o.z - d.z) < 14) { o.scare = between(2.6, 4.4) + rand(); o.from = danger; }
    d.scare -= dt; d.until -= dt;
    let want = 0, steerTo = d.heading;
    if (d.scare > 0) {
      const a = Math.atan2(d.x - d.from.x, d.z - d.from.z) + Math.sin(time * 1.3 + i) * .35;
      d.act = 'flee'; want = d.kind === 'fawn' ? 7.4 : d.wounds ? 6.2 : 8.6; steerTo = a;
      if (d.wild) { steerTo = wildWay(d, a); d.home = [d.x, d.z]; } else {      // hook: nature
      if (Math.max(Math.abs(d.x), Math.abs(d.z)) > HALF - 5) steerTo = Math.atan2(-d.x, -d.z) + (i % 2 ? .9 : -.9);   // turn along the hills
      d.home = [clamp(d.x, -HALF + 12, HALF - 12), clamp(d.z, -HALF + 12, HALF - 12)];
      if (Math.abs(d.home[0]) < 16) d.home[0] = d.home[0] < 0 ? -30 : 30; }     // settle well away from the road
    } else if (near < nerve + 6) { d.act = 'watch'; d.until = 1.5; steerTo = Math.atan2(danger.x - d.x, danger.z - d.z); }
    else if (d.until <= 0) {
      const roll = Math.random(); d.act = roll < .55 ? 'graze' : roll < .7 ? 'watch' : 'walk'; d.until = d.act === 'graze' ? between(4, 11) : between(2, 5);
      if (d.act === 'walk') { const [x, z] = d.wild ? wildSpot(d.home[0], d.home[1], 10) : spot(.8, () => [d.home[0] + between(-9, 9), d.home[1] + between(-9, 9)]); d.tx = x; d.tz = z; d.until = 9; }
    }
    if (d.act === 'walk') { const q = Math.hypot(d.tx - d.x, d.tz - d.z); if (q < .7) d.until = 0; else { want = d.kind === 'fawn' ? 1.15 : .95; steerTo = Math.atan2(d.tx - d.x, d.tz - d.z); } }
    if (want) for (const [ox, oz, r] of solidsNear(d.x, d.z)) {      // swing around trunks
      const dx = ox - d.x, dz = oz - d.z, q = Math.hypot(dx, dz); if (q > r + 2.6 || q < .01) continue;
      const gap = angleGap(Math.atan2(dx, dz), steerTo); if (Math.abs(gap) < 1.1) steerTo -= (gap >= 0 ? 1 : -1) * (1.1 - Math.abs(gap)) * (1 - (q - r) / 2.6);
    }
    for (const o of deer) { const q = Math.hypot(d.x - o.x, d.z - o.z); if (o !== d && q < 1.1 && q > .01) { d.x += (d.x - o.x) / q * dt; d.z += (d.z - o.z) / q * dt; } }
    d.speed += (want - d.speed) * Math.min(1, dt * (want > d.speed ? 4 : 2.5));
    if (want || d.act === 'watch') d.heading += clamp(angleGap(steerTo, d.heading), -dt * (d.speed > 3 ? 4 : 1.6), dt * (d.speed > 3 ? 4 : 1.6));
    d.x += Math.sin(d.heading) * d.speed * dt; d.z += Math.cos(d.heading) * d.speed * dt;
    collide(d);
    if (!d.group.visible) return;
    // ----- Pose -----
    const run = smooth(d.speed, 2, 5), walk = smooth(d.speed, .05, .5) * (1 - run), size = d.group.scale.x;
    d.phase += dt * (run > .5 ? 12.5 / Math.sqrt(size) : d.speed * 5.4 / size);
    const p = d.phase, leap = Math.sin(p);
    d.legs.forEach((l, k) => {
      const front = k < 2, side = k % 2, step = p + [0, Math.PI, Math.PI * 1.5, Math.PI * .5][k], bound = p + (front ? 0 : 2.5) + side * .35;
      const swing = Math.sin(step) * .36 * walk + (Math.sin(bound) * .95 - (front ? .1 : -.1)) * run;
      const fold = Math.max(0, -Math.cos(step)) * .75 * walk + Math.max(0, -Math.cos(bound)) * 1.5 * run;
      l.top.rotation.x = swing - (front ? .3 : .45) * fold * (front ? 1 : -.6); l.joint.rotation.x = fold * (front ? 1 : -1);
    });
    d.body.position.y = .86 + (Math.max(0, leap) * .3 - .03) * run + Math.sin(p * 2) * .008 * walk;
    d.body.rotation.x = Math.cos(p) * -.2 * run;
    const ease = Math.min(1, dt * 3.2), grazing = d.act === 'graze' ? 1 : 0, alert = d.act === 'watch' ? 1 : 0;
    d.down += (grazing - d.down) * ease * .8; d.up += (alert - d.up) * ease * 1.4;
    d.neck.rotation.set(d.down * 1.62 - d.up * .32 + run * (.25 + Math.cos(p) * .16) + Math.sin(p * 2) * .05 * walk, Math.sin(time * .33 + i * 2) * (.22 + d.up * .2) * (1 - run), 0);
    d.head.rotation.set(-d.down * .55 + d.up * .22 - run * .3 + d.down * Math.sin(time * 6 + i) * .05 + .32, 0, 0);
    d.body.rotation.x += d.down * .07;
    d.ears.forEach((e, k) => e.rotation.set(run * -.7, 0, (k ? -1 : 1) * (Math.max(0, Math.sin(time * (1.7 + k * .6) + i * 3) - .8) * 2.4 - d.up * .3)));
    d.tail.rotation.x = run * 2.1 + d.up * .5 + Math.max(0, Math.sin(time * 1.1 + i * 5) - .9) * Math.sin(time * 30) * 4;   // flag raised when fleeing
    d.group.position.set(d.x, 0, d.z); d.group.rotation.y = d.heading;
  });
}

