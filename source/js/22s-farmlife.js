// ---------- Life on the farms: animals, and one scarecrow ----------
// Beasts are each player's own, like the sheep of the old land: they do not matter to anybody else. They move only near the player.
// Every kind is drawn at once: a body, a head and, for the big ones, legs.
const flocks = [], beasts = {};
{
  const c = new THREE.Color(), hide = (hex, low = .74) => (x, y, z) => c.set(hex).multiplyScalar(low + .26 * smooth(y, .3, 1.1) + .05 * Math.sin(x * 37 + z * 29) * Math.sin(y * 31)).clone();
  const whole = list => merge(list.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.deleteAttribute('shade'); return g; })), lift = (g, y, z = 0) => g.translate(0, y, z);
  const cowCoat = (x, y, z) => { const n = Math.sin(z * 4.1 + 1) + Math.sin(y * 5.3 + x * 3.1) + Math.sin(x * 4.7 - z * 2.3 + 2); return c.set(y < .74 && Math.abs(z) < .7 ? 0xe9dcc4 : n > .55 ? 0xf6efe0 : 0xc99a6c).multiplyScalar(.72 + .28 * smooth(y, .5, 1.3)).clone(); };
  const cow = whole([hull([[-.98, .06, .1, 1.16], [-.9, .22, .28, 1.05], [-.6, .33, .37, 1.0], [-.1, .37, .42, .95], [.35, .33, .4, .97], [.68, .26, .35, 1.02], [.92, .15, .22, 1.12], [1.05, .1, .13, 1.17]], cowCoat), paint(lift(oval(.16, .12, .17), .6, -.42), 0xe0a898),
    paint(limb(V(0, 1.24, -.98), V(.02, .62, -1.06), .025, .016), 0x9a7450), paint(lift(oval(.04, .1, .04), .54, -1.07), 0x4a3424)]);
  const cowHead = whole([paint(limb(V(0, .02, .02), V(0, .06, -.62), .14, .2, 8), 0xb98a5e), hull([[-.12, .1, .12, .04], [0, .14, .16, .03], [.16, .115, .13, -.02], [.34, .085, .09, -.08], [.44, .08, .075, -.11], [.48, .05, .05, -.12]], (x, y, z) => c.set(z > .38 ? 0xc99a88 : Math.abs(x) < .05 && z > .02 ? 0xf2ead8 : 0xb98a5e).multiplyScalar(.86 + y * .6).clone()),
    ...[-1, 1].flatMap(s => [paint(oval(.13, .03, .06).rotateZ(s * -.25).translate(s * .22, .08, -.06), 0xa87a50), paint(new THREE.SphereGeometry(.022, 6, 5).translate(s * .118, .07, .1), 0x15100c), paint(limb(V(s * .08, .14, -.06), V(s * .2, .22, -.03), .03, .022), 0xd8ccb0), paint(limb(V(s * .2, .22, -.03), V(s * .24, .34, .03), .022, .006), 0xe8dec8)])]);
  const cowLeg = whole([paint(new THREE.CylinderGeometry(.1, .055, .4, 7).translate(0, -.16, 0), 0xb98a5e), paint(new THREE.CylinderGeometry(.052, .05, .32, 7).translate(0, -.5, 0), 0xe6d8c0), paint(new THREE.CylinderGeometry(.06, .07, .08, 7).translate(0, -.69, .01), 0x2a211b)]);
  const pig = whole([hull([[-.52, .07, .09, .46], [-.42, .2, .21, .42], [-.1, .245, .25, .4], [.25, .22, .23, .41], [.42, .15, .17, .43], [.5, .1, .1, .44]], (x, y, z) => c.set(0xe0a090).multiplyScalar(.74 + y * .5).clone()), ...[[-.13, .3], [.13, .3], [-.13, -.32], [.13, -.32]].map(([x, z]) => paint(new THREE.CylinderGeometry(.05, .035, .26, 6).translate(x, .13, z), 0xc98a7c)), paint(new THREE.TorusGeometry(.045, .012, 4, 8, 5).translate(0, .52, -.54), 0xd08f80)]);
  const pigHead = whole([hull([[-.08, .1, .12, 0], [.04, .12, .13, 0], [.16, .08, .085, -.03], [.27, .055, .055, -.05], [.3, .05, .05, -.05]], (x, y, z) => c.set(z > .285 ? 0xb87468 : 0xe2a494).clone()), ...[-1, 1].flatMap(s => [paint(new THREE.ConeGeometry(.06, .13, 4).rotateX(.7).rotateZ(-s * .4).translate(s * .08, .13, .05), 0xcf8f82), paint(new THREE.SphereGeometry(.014, 5, 4).translate(s * .085, .045, .13), 0x15100c)])]);
  const hen = whole([hull([[-.2, .01, .02, .34], [-.13, .05, .05, .29], [-.03, .085, .085, .22], [.07, .07, .08, .23], [.13, .03, .04, .27]], (x, y, z) => c.set(0xffffff).multiplyScalar(.68 + y).clone()), paint(limb(V(0, .25, .09), V(0, .37, .14), .045, .03), 0xf6f0e4), paint(lift(oval(.034, .036, .042), .39, .145), 0xffffff), paint(new THREE.ConeGeometry(.012, .04, 4).rotateX(1.57).translate(0, .385, .2), 0xe0a030), paint(lift(oval(.008, .025, .03), .435, .145), 0xc8281c), paint(lift(oval(.01, .02, .012), .355, .175), 0xc8281c), ...[-1, 1].map(s => paint(limb(V(s * .035, .15, .01), V(s * .035, 0, .02), .008, .007), 0xd89a30))]);
  const dog = whole([hull([[-.36, .05, .06, .5], [-.28, .09, .1, .48], [-.05, .095, .11, .46], [.18, .11, .14, .45], [.3, .08, .1, .5], [.36, .05, .06, .55]], (x, y, z) => c.set(y < .4 || z > .27 ? 0xf0e8d8 : 0x4a3a2e).multiplyScalar(.8 + y * .3).clone()), paint(limb(V(0, .55, .28), V(0, .7, .4), .07, .06), 0xf0e8d8)]);
  const dogHead = whole([hull([[-.08, .05, .06, .02], [0, .075, .078, .02], [.08, .05, .055, 0], [.17, .034, .036, -.02], [.21, .024, .024, -.02]], (x, y, z) => c.set(z > .19 ? 0x15100c : Math.abs(x) < .022 || z > .1 ? 0xf0e8d8 : 0x4a3a2e).clone()), ...[-1, 1].flatMap(s => [paint(oval(.018, .055, .032).rotateZ(s * .35).translate(s * .078, .015, -.02), 0x33261e), paint(new THREE.SphereGeometry(.012, 5, 4).translate(s * .042, .045, .078), 0x0c0806)])]);
  const dogLeg = whole([paint(new THREE.CylinderGeometry(.036, .02, .4, 6).translate(0, -.18, 0), 0xe6dcc8), paint(oval(.026, .02, .036).translate(0, -.385, .015), 0xd8ccb4)]), dogTail = whole([paint(limb(V(0, 0, 0), V(0, .13, -.17), .028, .024), 0x4a3a2e), paint(limb(V(0, .13, -.17), V(0, .28, -.2), .024, .008), 0xf0e8d8)]);
  // [parts, how fast they amble, where the head hangs, legs (x, z, height of the hip), room each wants]
  const KIND = {
    cow: { parts: [cow, cowHead, cowLeg], coats: [0xffffff, 0xf0d0b0, 0xb89a88, 0xfff0d8, 0x8c7a70], neck: [1.18, 1.0, .6, .16], legs: [[-.19, .62], [.19, .62], [-.2, -.66], [.2, -.66]], hip: .72, walk: .45, fleet: 1.4, room: 1.8, fright: 2.2 },
    sheep: { parts: [sheepBody, sheepHead], coats: [0xffffff, 0xf4ecdc, 0x6a5a4e], neck: [.74, .46, .38, .06], walk: .4, fleet: 1.9, room: .95, fright: 3.2 },
    pig: { parts: [pig, pigHead], coats: [0xffffff, 0xf0d0c4, 0x9a7a70], neck: [.44, .48, .2, .04], walk: .3, fleet: 1.1, room: .7, fright: 1.6 },
    hen: { parts: [hen], coats: [0xffffff, 0xb8683a, 0x8a5030, 0x4a3a34, 0xe8c890], walk: .5, fleet: 2.6, room: .3, fright: 2 },
    dog: { parts: [dog, dogHead, dogLeg, dogTail], coats: [0xffffff, 0xf0c890, 0xb8a090], neck: [.72, .41, 0, 0], legs: [[-.065, .2], [.065, .2], [-.06, -.24], [.06, -.24]], hip: .41, walk: .7, fleet: 3, room: .8, fright: 0 }
  };
  const herd = (kind, n, x, z, r, field = null, more = {}) => { const list = []; for (let i = 0; i < n; i++) { const q = rand() * 6.3, s = Math.sqrt(rand()) * r; let X = x + Math.sin(q) * s, Z = z + Math.cos(q) * s; if (field) [X, Z] = acreBend(between(field.x0 + 2, field.x1 - 2), between(field.z0 + 2, field.z1 - 2)); list.push({ x: X, z: Z, heading: rand() * 6.3, phase: rand() * 9, walk: 0, until: rand() * 8, down: 1, size: (kind === 'cow' || kind === 'sheep') && i % 5 === 4 ? .62 : between(.93, 1.07), coat: Math.floor(rand() * KIND[kind].coats.length), i }); } flocks.push({ kind, x, z, r, field, list, ...more }); };
  aside(2121, () => {
    const PASTURES = ['cow', 'cow', 'sheep', 'sheep']; let n = 0;
    for (const f of ACRES.fields) if (f.kind === 'pasture') { const [x, z] = acreBend((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2), kind = PASTURES[n++]; herd(kind, kind === 'cow' ? 7 : 11, x, z, Math.hypot(f.x1 - f.x0, f.z1 - f.z0) / 2, f); }
    FARMYARDS.forEach((y, i) => { const m = ACRES.yards[i][4] ? -1 : 1; herd('hen', 6, ...y.at(-7.6, 4.4), 3); if (y.sty) herd('pig', 3, ...y.sty, 1.15); if (i % 3 === 1 || i === 0) herd('dog', 1, ...y.at(1.5, 3.5), 3.4, null, { yard: y }); });
  });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const k in KIND) { const n = flocks.reduce((s, h) => s + (h.kind === k ? h.list.length : 0), 0); if (!n) continue; beasts[k] = KIND[k]; KIND[k].meshes = KIND[k].parts.map((g, p) => { const m = new THREE.InstancedMesh(g, mat, n * (p === 2 ? 4 : 1)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, c.set(0xffffff)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.layers.set(1); m.visible = false; m.count = 0; scene.add(m); return m; }); KIND[k].plain = k === 'hen' ? null : KIND[k].parts.map((g, p) => p === 0 ? coarse(g, k === 'cow' ? .16 : .1) : g); }

  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = V(0, 0, 0), S = V(1, 1, 1), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), place = (m, x, y, z, rx, ry, rz, s = 1) => m.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, s, s));
  const amble = (h, K, b, dt, time, p) => {
    const d = Math.hypot(b.x - p.x, b.z - p.z); b.until -= dt;
    if (h.kind === 'dog') {                            // comes to whoever is near the yard, and sits down before them
      const near = d < 11 && Math.hypot(p.x - h.x, p.z - h.z) < 11; if (near && d > 1.5) { b.walk = d > 4 ? K.fleet : 1.3; turnTo(b, Math.atan2(p.x - b.x, p.z - b.z), dt * 6); b.until = 1; } else if (near) { b.walk = 0; turnTo(b, Math.atan2(p.x - b.x, p.z - b.z), dt * 4); b.until = 1; }
      else if (b.until <= 0) { b.walk = Math.random() < .5 ? K.walk : 0; b.until = 2 + Math.random() * 6; b.heading += (Math.random() - .5) * 2.4; }
      b.glad = (b.glad || 0) + ((near ? 1 : 0) - (b.glad || 0)) * Math.min(1, dt * 4);
    } else if (d < K.fright) { b.walk = K.fleet; b.until = 1.1; turnTo(b, Math.atan2(b.x - p.x, b.z - p.z), dt * 6); }
    else if (b.until <= 0) { b.walk = Math.random() < .34 ? K.walk : 0; b.until = (h.kind === 'hen' ? 1 : 2.5) + Math.random() * (h.kind === 'hen' ? 3 : 8); if (b.walk) b.heading += (Math.random() - .5) * 2.4; }
    if (b.walk) {
      b.x += Math.sin(b.heading) * b.walk * dt; b.z += Math.cos(b.heading) * b.walk * dt; let turn = false;
      if (h.field) { const f = h.field, [u, v] = acreUnbend(b.x, b.z), a = clamp(u, f.x0 + 1.2, f.x1 - 1.2), e = clamp(v, f.z0 + 1.2, f.z1 - 1.2); if (a !== u || e !== v) { [b.x, b.z] = acreBend(a, e); turn = true; } } else { const q = Math.hypot(b.x - h.x, b.z - h.z), r = h.yard && b.glad > .5 ? 9 : h.r; if (q > r) { b.x = h.x + (b.x - h.x) / q * r; b.z = h.z + (b.z - h.z) / q * r; turn = true; } }
      for (const [x, z, r] of solidsNear(b.x, b.z)) { const q = Math.hypot(b.x - x, b.z - z), min = r + K.room * .4; if (q < min && q > .001) { b.x = x + (b.x - x) / q * min; b.z = z + (b.z - z) / q * min; turn = true; } }
      if (turn && !b.glad) b.heading += dt * 3.2;
    }
    for (const o of h.list) { const q = Math.hypot(b.x - o.x, b.z - o.z); if (o !== b && q < K.room && q > .01) { b.x += (b.x - o.x) / q * dt * .8; b.z += (b.z - o.z) / q * dt * .8; } }
    b.phase += dt * b.walk * (h.kind === 'cow' ? 4 : 7); b.down += ((b.walk ? .2 : h.kind === 'dog' ? 0 : b.until > 7.5 ? 0 : 1) - b.down) * Math.min(1, dt * 2.5);
  };
  const lay = (h, K, b, time) => {
    const n = K.n++, s = b.size, step = b.walk ? 1 : 0, bob = Math.abs(Math.sin(b.phase)) * .02 * step, sit = h.kind === 'dog' ? (b.glad || 0) * (1 - step) : 0;
    if (h.kind === 'hen') { const peck = b.down * smooth(Math.sin(time * 2.1 + b.i * 2.7), .1, .6), hop = b.walk > 1 ? Math.abs(Math.sin(b.phase * 1.4)) * .12 : 0; place(M, b.x, hop, b.z, peck * (.85 + .2 * Math.sin(time * 13 + b.i)), b.heading, Math.sin(b.phase * 1.6) * .1 * step, s * 1.12); K.meshes[0].setMatrixAt(n, M); K.meshes[0].setColorAt(n, c.set(K.coats[b.coat])); return; }
    place(M, b.x, bob - sit * .13 * s, b.z, -sit * .42, b.heading, Math.sin(b.phase) * .025 * step, s); K.meshes[0].setMatrixAt(n, M); K.meshes[0].setColorAt(n, c.set(K.coats[b.coat])); const [y, z, drop, out] = K.neck;
    place(M2, 0, y - b.down * drop, z + b.down * out, b.down * .85 + sit * .4 + Math.sin(time * 4 + b.i) * .05 * b.down, Math.sin(time * .5 + b.i * 2) * (.3 - .1 * b.down), 0); K.meshes[1].setMatrixAt(n, M2.premultiply(M)); K.meshes[1].setColorAt(n, c);
    if (K.legs) K.legs.forEach(([x, z, ], k) => { place(M2, x, K.hip, z, Math.sin(b.phase + [0, Math.PI, Math.PI * 1.4, Math.PI * .4][k]) * .42 * step + (k > 1 ? -sit * .9 : sit * .42), 0, 0); K.meshes[2].setMatrixAt(n * 4 + k, M2.premultiply(M)); K.meshes[2].setColorAt(n * 4 + k, c); });
    if (K.meshes[3]) { place(M2, 0, .53, -.33, -.3, Math.sin(time * 14) * .5 * (b.glad || 0), 0); K.meshes[3].setMatrixAt(n, M2.premultiply(M)); K.meshes[3].setColorAt(n, c); }
  };
  let still = false;
  EACH.push((dt, time) => {
    turnMills(time); const p = mine, off = mine.cave || vale.shown || doomsday.ruined || p.x < 150; if (off) { if (!still) { for (const k in beasts) for (const m of beasts[k].meshes) m.visible = false; still = true; } return; } still = false;
    for (const k in beasts) { beasts[k].n = 0; beasts[k].near = 1e9; }
    for (const h of flocks) { const d = Math.hypot(h.x - p.x, h.z - p.z) - h.r, K = beasts[h.kind]; if (d > (h.kind === 'cow' || h.kind === 'sheep' ? 120 : 65)) continue; for (const b of h.list) { K.near = Math.min(K.near, Math.hypot(b.x - p.x, b.z - p.z)); if (d < 60) amble(h, K, b, dt, time, p); lay(h, K, b, time); } }
    for (const k in beasts) { const K = beasts[k]; K.meshes.forEach((m, i) => { m.visible = K.n > 0; if (!m.visible) return; m.count = K.n * (i === 2 ? 4 : 1); m.castShadow = K.near < 12; m.instanceMatrix.needsUpdate = true; if (K.was !== K.n) m.instanceColor.needsUpdate = true; if (K.plain) m.geometry = K.near > 9 ? K.plain[i] : K.parts[i]; }); K.was = K.n; }
  });
}
const idleHere = () => !mine.house && !mine.cave && !(mine.y > .5) && !(mine.down > 0) && !mine.act && !mine.ride && !hideGame.phase && !doomsday.on && mine.x > 200;

// ----- Reaching up for an apple (picking is in 22s-forage.js) -----
ACTS.pluck = (u, w, t) => { const up = smooth(t, 0, .4) * (1 - smooth(t, .8, 1.15)); arm0(u, -.12, .25 + up * .72, .34, w, .4 + .4 * smooth(t, .5, .6)); u.head.rotation.x -= .3 * up * w; u.torso.rotation.x -= .08 * up * w; };

// ----- A dog wants to be stroked -----
const dogNear = () => idleHere() ? flocks.find(h => h.kind === 'dog' && Math.hypot(h.list[0].x - mine.x, h.list[0].z - mine.z) < 1.9) : null;
USES.push([() => dogNear() ? 'Stroke the dog' : '', () => { const h = dogNear(); if (!h) return; const b = h.list[0]; mine.heading = heading = Math.atan2(b.x - mine.x, b.z - mine.z); mine.act = { name: 'gather', length: 1.8, t: 0 }; peal('cloth', .2, 1.3); tell(['The dog leans against your leg', 'The dog is very pleased with you', 'You are now its best friend'][Math.floor(Math.random() * 3)]); }]);

// ----- The scarecrow in the yellow field. It turns its head when nobody is looking. -----
const strawman = { group: new THREE.Group(), head: null, said: 0, at: acres.odd };
{
  const { x, z, turn, body } = acres.odd, g = strawman.group, crow = merge([paint(oval(.07, .075, .15), 0x17151a), paint(new THREE.SphereGeometry(.055, 7, 5).translate(0, .08, .13), 0x1c1a20), paint(new THREE.ConeGeometry(.02, .08, 5).rotateX(1.57).translate(0, .075, .21), 0x3a3428), paint(new THREE.BoxGeometry(.07, .02, .16).rotateX(-.2).translate(0, -.01, -.19), 0x121014)]);
  strawman.head = new THREE.Mesh(acres.face, acres.wood); strawman.crow = new THREE.Mesh(crow, acres.wood); const b = new THREE.Mesh(body, acres.wood); strawman.head.position.y = 1.62; strawman.crow.position.set(.62, 1.66, 0); g.add(b, strawman.head, strawman.crow); g.position.set(x, 0, z); g.rotation.y = turn; g.traverse(o => { o.castShadow = o.receiveShadow = true; }); g.visible = false; scene.add(g);
  EACH.push((dt, time) => {
    const d = Math.hypot(x - mine.x, z - mine.z); g.visible = d < 125 && !mine.cave && !vale.shown && !doomsday.ruined; if (!g.visible || d > 40) return;
    const way = Math.atan2(x - camera.position.x, z - camera.position.z), look = yaw + Math.PI, seen = Math.abs(angleGap(way, look)) < .75; if (!seen || strawman.said > 0 && d < 4) strawman.head.rotation.y = clamp(angleGap(Math.atan2(mine.x - x, mine.z - z), turn), -2.6, 2.6);
    strawman.crow.rotation.y = Math.floor(time * .7) % 3 - 1; strawman.crow.rotation.x = Math.max(0, Math.sin(time * 2.3)) * .3;
  });
}
const strawNear = () => idleHere() && Math.hypot(strawman.at.x - mine.x, strawman.at.z - mine.z) < 1.9;
USES.push([() => strawNear() ? 'Greet the scarecrow' : '', () => {
  if (!strawNear()) return; const n = strawman.said++; gesture(mine, 'wave', 1.4); if (n < 4) peal('cloth', .25, .8);
  tell(['"Good day," says the scarecrow. Then it is only straw again', '"Do not tell the farmer," it whispers. "He thinks I am asleep"', '"The crow is my friend. We share the corn, half and half"', '"You have come three times to talk to straw. Here, this fell out of a pocket"'][n] || 'Only straw. You must have imagined it');
  if (n === 3 && !SAVE.strawman) { save('strawman', 1); earn(7); }
}]);
