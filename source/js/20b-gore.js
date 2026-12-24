// ---------- Death and dismemberment ----------
// A killing blow can take off a head, an arm or a leg. The limb is cut out of the body's own mesh in the
// pose it was in, and thrown as a loose piece; on the body, that bone is shrunk away to leave a stump.
const RED = 0x7a0d0a, BONE = 0xe6dcc4;
const CUTS = {
  head: { bone: u => u.head, r: .056 }, sword: { bone: u => u.arms[0].shoulder, r: .062 }, swordHand: { bone: u => u.arms[0].elbow, r: .046 },
  arm: { bone: u => u.arms[1].shoulder, r: .062 }, hand: { bone: u => u.arms[1].elbow, r: .046 }, leg: { bone: u => u.legs[1].knee, r: .062 }
};
const loose = [], fountains = [];
const wound = r => [dress(oval(r, r * .45, r), RED), dress(oval(r * .36, r * .62, r * .36), BONE)];
function throwPiece(mesh, v, r, bleeds) {
  mesh.visible = true; mesh.castShadow = true; mesh.layers.set(1); scene.add(mesh);
  loose.push({ mesh, v, r, bleeds, age: 0, still: false, axis: V(Math.random() - .5, (Math.random() - .5) * .5, Math.random() - .5).normalize(), spin: 7 + Math.random() * 6 });
}
function sever(a, cut, way) {
  const u = a.model.userData, mesh = u.body, bone = CUTS[cut].bone(u), r = CUTS[cut].r * (a.thick || 1), scale = a.model.scale.x;
  if (bone.scale.x < .5) return;
  a.group.updateMatrixWorld(true);
  const bones = mesh.skeleton.bones, taken = new Set(); bone.traverse(o => { const i = bones.indexOf(o); if (i >= 0) taken.add(i); });
  const g = mesh.geometry, at = g.attributes, joint = bone.getWorldPosition(V(0, 0, 0)), turns = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i]));
  const main = i => at.skinWeight.getX(i) >= .5 ? at.skinIndex.getX(i) : at.skinIndex.getY(i);
  const pos = [], nor = [], col = [], pat = [], p = V(0, 0, 0), n = V(0, 0, 0);
  for (let t = 0; t < g.index.count; t += 3) {
    const tri = [0, 1, 2].map(k => g.index.getX(t + k));
    if (!tri.every(i => taken.has(main(i)))) continue;
    for (const i of tri) {
      mesh.applyBoneTransform(i, p.fromBufferAttribute(at.position, i)).applyMatrix4(mesh.matrixWorld).sub(joint); pos.push(p.x, p.y, p.z);
      n.fromBufferAttribute(at.normal, i).transformDirection(turns[main(i)]); nor.push(n.x, n.y, n.z);
      col.push(at.color.getX(i), at.color.getY(i), at.color.getZ(i)); pat.push(at.pattern.getX(i), at.pattern.getY(i), at.pattern.getZ(i));
    }
  }
  const limb = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col], ['pattern', pat]]) limb.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  limb.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  const facingOut = bone.getWorldQuaternion(Q()), caps = wound(r * scale).map(c => c.applyQuaternion(facingOut));
  const piece = prop([limb, ...caps]); piece.position.copy(joint);
  if (cut === 'head') way += Math.random() < .5 ? .8 : -.8;   // clear of the body
  const force = (1.6 + Math.random() * 1.8) * (cut === 'head' ? 1.5 : 1);
  throwPiece(piece, V(Math.sin(way) * force, cut === 'leg' ? 1.2 : 2.6 + Math.random() * 1.3, Math.cos(way) * force), cut === 'head' ? .11 * scale : .06 * scale, true);
  // The stump, and blood that spurts from it for a moment.
  const stump = prop(wound(r)); stump.visible = true; stump.position.copy(bone.position); bone.parent.add(stump);
  bone.scale.setScalar(.0001); (a.cuts ||= []).push([bone, stump]);
  fountains.push({ at: stump, left: 1.7, up: cut === 'head' });
}
function dropSword(a) {
  const u = a.model.userData; if (!u.sword || !a.drawn) return;
  a.group.updateMatrixWorld(true);
  const s = u.sword, m = new THREE.Mesh(s.geometry, bodyMaterial); s.matrixWorld.decompose(m.position, m.quaternion, m.scale);
  if (m.scale.x > .1) throwPiece(m, V(a.kx * .3, 1.4, a.kz * .3), .03, false);
  a.drawn = false; a.disarmed = true;
}
// Someone has been struck down for good.
function die(n, from, blow, chosen) {
  const way = Math.atan2(n.x - from.x, n.z - from.z), heavy = blow === 'leap' || blow === 'slash3';
  leaveTask(n);
  n.dead = { t: 0, back: Math.abs(facing(n, from)) < 1.6 ? 1 : -1, pool: false };
  n.down = Infinity; n.move = null; n.guard = n.angry = false; n.scared = n.talk = 0; n.words = '';
  const had = n.drawn; dropSword(n); if (!net.guest && mayGuise(from, n)) return takeGuise(from, n);
  const roll = Math.random(), cut = chosen !== undefined ? chosen : n.grendel ? 'arm' : n.boss ? 'head' : from.byArrow ? null : heavy ? (roll < .6 ? 'head' : roll < .85 ? 'arm' : 'sword') : roll < .24 ? 'head' : roll < .5 ? (had ? 'swordHand' : 'arm') : roll < .68 ? 'hand' : roll < .84 ? 'leg' : null;
  if (net.host) toAll({ k: 'die', i: npcs.indexOf(n), x: n.x, z: n.z, fx: from.x, fz: from.z, b: blow || '', c: cut, p: from === mine || from.friend ? 1 : 0 });
  if (cut) sever(n, cut, way);
  if (!n.boss && !n.bandit) {                          // most people have a moment left
    if (cut !== 'head' && cut !== 'leg') { n.dead.t = -3.2; n.dead.back = -1; n.dead.knelt = true; n.quiet = 0; say(n, 'dying', true); }
    if (from === hero || from.friend || from.killer) { deed(n.armed ? -25 : -30, 'You killed ' + n.name.split(',')[0]); mourn(n); }
  } else if (n.fiend) fiendFalls(from); else if (n.grendel) grendelFalls(from); else if (n.bandit) banditDown(n);
  bleed(V(n.x, (n.base || 0) + 1.2, n.z), way, heavy ? 34 : 24);
}
// Limp pose and fall, laid over the ordinary animation. Bodies lie a while, then sink out of sight.
const LIMP = { ...STAND, r: [-.36, -.12, .06], blade: [0, -1, 0], t: [0, 0, 0], y: 0, R: [-.12, .1, .2], L: [.04, .2, .1], arm: 0, body: 1, leg: 1, two: 0 };
const SINK = 3, LIE = 24, lying = a => a.boss || a.bandit ? LIE : 48;      // those with families lie until they have been mourned
function fallDead(a, dt) {
  const d = a.dead, u = a.model.userData, size = a.model.scale.x, LIE = lying(a); d.t += dt;
  if (d.t < 0) {                                       // on their knees, a hand to the wound, looking up at you
    a.heading += clamp(Math.atan2(Math.sin(Math.atan2(hero.x - a.x, hero.z - a.z) - a.heading), Math.cos(Math.atan2(hero.x - a.x, hero.z - a.z) - a.heading)), -dt * 2, dt * 2);
    const w = smooth(d.t, -3.2, -2.6), slump = smooth(d.t, -.7, 0), shiver = Math.sin(d.t * 23) * .01;
    arm1(u, .02, .2 + shiver, .2, w, .4); arm0(u, -.2, .3 - slump * .4 + shiver, .46 - slump * .2, w * (1 - slump * .6));
    u.torso.rotation.x += slump * .35 + Math.sin(d.t * 3.1) * .03; u.head.rotation.x += -.34 * w * (1 - slump) + slump * .7;
    a.group.rotation.set(0, a.heading, 0, 'YXZ'); return;
  }
  const drop = clamp((d.t - .12) / .62, 0, 1), k = drop < 1 ? drop * drop : 1 - Math.max(0, Math.sin((d.t - .74) * 14)) * .035 * Math.exp(-(d.t - .74) * 7);
  u.arms.forEach((arm, i) => { const s = i ? 1 : -1; arm.shoulder.rotation.set(-.15 - k * .25 * d.back, 0, s * (.12 + k * (i ? 1.0 : .7))); arm.elbow.rotation.set(-.25, 0, 0); });
  u.head.rotation.set(-.1 * d.back, .5 * k, .15 * k);
  const sink = smooth(d.t, LIE, LIE + SINK);
  a.group.rotation.set(-d.back * k * Math.PI / 2, a.heading, 0, 'YXZ');
  a.group.position.y = (a.base || 0) + (.13 * k - Math.sin(Math.min(d.t / .3, 1) * Math.PI) * .1 - sink * .45) * size;
  if (d.t > LIE + SINK && !a.gone) { a.gone = true; if (!a.boss && !a.bandit) bury(a); }
  if (!d.pool && d.t > .9) {
    d.pool = true; const reach = d.back * -1.25 * size;
    Object.assign(puddles[nextPuddle], { start: a.boss || a.bandit ? 0 : -20, age: a.boss || a.bandit ? 0 : -20, size: (.78 + Math.random() * .22) * size, turn: Math.random() * 6 }).p.set(a.x + Math.sin(a.heading) * reach, (a.base || 0) + (a.house ? .014 : floorAt(a.x, a.z) + (Math.abs(a.x) < STREET ? .04 : .004)), a.z + Math.cos(a.heading) * reach);
    nextPuddle = (nextPuddle + 1) % puddles.length;
  }
}
// Pools spreading slowly under the fallen, made of square pixels like the smaller stains.
const puddles = Array.from({ length: 12 }, () => ({ p: V(0, -9, 0), age: 99, size: 0, turn: 0 }));
let nextPuddle = 0;
const puddleGeo = (() => {
  const cells = [];
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const a = Math.atan2(z, x), r = 5.6 + Math.sin(a * 3 + 1) * 1.1 + Math.sin(a * 5) * .7; if (Math.hypot(x, z) < r) cells.push(paint(new THREE.PlaneGeometry(1.01, 1.01).rotateX(-Math.PI / 2).translate(x, 0, z), (x * 7 + z * 3) % 11 === 0 && Math.hypot(x, z) < 4 ? 0xb0403a : Math.hypot(x, z) > r - 1.3 ? 0x6a5050 : 0xffffff)); }
  return merge(cells).scale(1 / 7, 1, 1 / 7);
})();
const puddleMesh = new THREE.InstancedMesh(puddleGeo, new THREE.MeshLambertMaterial({ color: 0x640b09, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), puddles.length);
puddleMesh.frustumCulled = false; puddleMesh.visible = false; puddleMesh.receiveShadow = true; scene.add(puddleMesh);
const spinBy = Q();
function updateGore(dt) {
  for (let i = fountains.length - 1; i >= 0; i--) {
    const f = fountains[i]; f.left -= dt;
    if (f.left <= 0) { fountains.splice(i, 1); continue; }
    if (Math.random() < dt * 46 * (.35 + .65 * Math.abs(Math.sin(f.left * 7)))) { const at = f.at.getWorldPosition(V(0, 0, 0)); bleed(at, Math.random() * 6.3, 2, f.up ? 1.5 : .8); }
  }
  for (let i = loose.length - 1; i >= 0; i--) {
    const o = loose[i], m = o.mesh; o.age += dt;
    if (!o.still) {
      o.v.y -= 11 * dt; m.position.addScaledVector(o.v, dt); m.quaternion.premultiply(spinBy.setFromAxisAngle(o.axis, o.spin * dt));
      if (o.bleeds && Math.random() < dt * 28) bleed(m.position, Math.random() * 6.3, 1, .4);
      const inside = HOUSES.find(h => { const [x, z] = toLocal(h, m.position.x, m.position.z); return Math.abs(x) < h.w / 2 && Math.abs(z) < h.d / 2; });
      const ground = (inside ? (m.position.y > STOREY + SILL - .3 && inside.storeys > 1 ? STOREY : 0) + SILL : floorAt(m.position.x, m.position.z)) + o.r;
      if (m.position.y < ground && o.v.y < 0) {
        m.position.y = ground; o.v.multiplyScalar(.45); o.v.y = Math.abs(o.v.y) * .55; o.spin *= .45;
        if (o.v.length() < .35) { o.still = true; if (o.bleeds) bleed(m.position, Math.random() * 6.3, 5, .5); }
      }
    } else if (o.age > LIE) m.position.y -= dt * .12;
    if (o.age > LIE + SINK) { scene.remove(m); if (o.bleeds) m.geometry.dispose(); loose.splice(i, 1); }
  }
  puddleMesh.visible = puddles.some(p => p.age < LIE + SINK);
  if (!puddleMesh.visible) return;
  puddles.forEach((p, i) => { p.age += dt; puddleMesh.setMatrixAt(i, matrix(p.p, p.turn, p.age < LIE + SINK ? V(1, 1, 1).multiplyScalar(p.size * (.25 + .75 * smooth(p.age, p.start ?? 0, (p.start ?? 0) + 5)) * (1 - smooth(p.age, LIE - 2, LIE + SINK))) : 0)); });
  puddleMesh.instanceMatrix.needsUpdate = true;
}
