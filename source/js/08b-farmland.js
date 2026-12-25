// ---------- Farmland ----------
// One square of each plant is made a few times over, then the same square is drawn wherever it is needed,
// turned different ways. The graphics card keeps a single copy however large the fields are.
const middle = m => m.userData.center || m.boundingSphere.center;
const fieldKits = {};
aside(2024, () => {
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const kit = ([geo, mat], places, shade) => {
    const m = new THREE.InstancedMesh(geo, mat, places.length);
    places.sort(() => rand() - .5).forEach(([x, z, s, tilt = .2, turn = rand() * 6.3], i) => {
      dummy.position.set(x, 0, z); dummy.rotation.set(between(-tilt, tilt), turn, between(-tilt, tilt)); typeof s === 'number' ? dummy.scale.setScalar(s) : dummy.scale.set(...s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, shade(color, x, z));
    });
    m.computeBoundingSphere(); return m;
  };
  const lay = (from, x, z, turn = 0) => {              // draw a square again somewhere else
    const m = new THREE.InstancedMesh(from.geometry, from.material, 0);
    m.instanceMatrix = from.instanceMatrix; m.instanceColor = from.instanceColor; m.boundingSphere = from.boundingSphere;
    m.count = from.count; m.receiveShadow = true; m.layers.set(1);
    m.position.set(x, 0, z); m.rotation.y = turn * Math.PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false;
    m.userData = { total: from.count, center: V(x, .4, z) }; scene.add(m); chunks.push(m);
  };
  const green = (c, x, z) => { const k = rand(); return k < .25 ? c.setRGB(.78, .9, 1) : k < .7 ? c.setRGB(1, 1, 1) : c.setRGB(1.12, 1.06, .9); };
  const clumps = (n, per, spread) => { const out = []; let x, z; for (let i = 0; i < n; i++) { if (i % per === 0) { x = between(-4, 4); z = between(-4, 4); } out.push([x + between(-spread, spread), z + between(-spread, spread), between(.45, 1.25)]); } return out; };
  const grass = [0, 1, 2].map(() => kit(tileKit.grass, clumps(2000, 14, .17), green));
  const flowers = tileKit.flowers.map((f, i) => kit(f, clumps([10, 8, 6, 12, 4][i], 5, .55), c => c.setRGB(1, 1, 1)));

  // An ear of wheat on its stalk, with a drooping leaf.
  const shape = pos => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return paint(g, 0xffffff); };
  const wheat = shape([-.012, 0, 0, .012, 0, 0, .008, .72, .02, -.012, 0, 0, .008, .72, .02, -.008, .72, .02, -.032, .74, .02, .032, .74, .03, .02, .95, .07, -.032, .74, .02, .02, .95, .07, -.02, .95, .06, -.02, .95, .06, .02, .95, .07, .0, 1.06, .11, 0, .35, 0, .03, .38, 0, .16, .28, .08]);
  const wheatMat = windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.0, .11, true, false, 'wheat');
  const rows = (gap, step, s0, s1, tilt = .12) => { const out = []; for (let x = -4 + gap / 2; x < 4; x += gap) for (let z = -4; z < 4; z += step) out.push([x + between(-.07, .07), z + between(-.05, .05), between(s0, s1), tilt]); return out; };
  const crop = (s0, s1, tone) => [0, 1].map(() => kit([wheat, wheatMat], rows(.27, .125, s0, s1), (c, x, z) => c.setRGB(...tone).multiplyScalar(between(.8, 1.15))));
  fieldKits.wheat = crop(.85, 1.15, [1, 1, 1]); fieldKits.barley = crop(.7, .95, [.88, 1.08, .8]);
  fieldKits.stubble = [kit([wheat, wheatMat], rows(.3, .2, .16, .26, .3), c => c.setRGB(2.2, 1.9, 1.7))];
  const cabbage = merge([0, 1, 2].flatMap(ring => Array.from({ length: 6 - ring }, (_, k) => paint(new THREE.CircleGeometry(.2 - ring * .045, 5).scale(1, 1.15, 1).translate(0, .14, 0).rotateX(-1.05 + ring * .42).translate(0, .05 + ring * .03, .05).rotateY(k * 6.28 / (6 - ring) + ring), [0x3f6a34, 0x5d8c44, 0x9dbb62][ring]))).concat(paint(new THREE.IcosahedronGeometry(.1, 1).translate(0, .17, 0), 0xb9cf7e)));
  const plantMat = windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .5, .01, false, false, 'plant');
  const patch = []; for (let x = -3.6; x < 4; x += .8) for (let z = -3.7; z < 4; z += .62) if (rand() < .93) patch.push([x, z + between(-.06, .06), between(.8, 1.2), .08]);
  fieldKits.cabbage = [kit([cabbage, plantMat], patch, c => c.setScalar(between(.8, 1.1)))];

  const grow = (x0, x1, z0, z1, lakeside) => { for (let x = x0 + 4; x < x1; x += 8) for (let z = z0 + 4; z < z1; z += 8) {
    if (lakeside === (within(SHIRE, x, z) || within(NOOK, x, z)) || oldLand(x, z) || !inOld(x, z) || nearPeak(x, z, -8)) continue;
    const f = inField(x, z), kind = f && f[4], n = Math.floor(rand() * 4), spin = Math.floor(rand() * 4);
    if (f && fieldKits[kind]) { const k = fieldKits[kind]; lay(k[n % k.length], x, z, rand() < .5 ? 0 : 2); chunks[chunks.length - 1].userData.crop = true; continue; }
    if (kind === 'plough' || (inArena(x, z, -4) && z < ARENA.near)) continue;
    let whole = true; for (const a of [-4, -2, 0, 2, 4]) for (const b of [-4, -2, 0, 2, 4]) if (!openGround(x + a * .99, z + b * .99, .2) && !(kind === 'pasture')) whole = false; if (whole && passGap(x, z) < 6.5) whole = false;
    if (whole && !oldShire(x, z) && !lakeside) {                     // thin, straggling grass under the dark trees
      lay(grass[n % 3], x, z, spin); chunks[chunks.length - 1].userData.total = Math.floor(2000 * (.55 - .33 * gloom(x, z))); continue;
    }
    if (whole) { lay(grass[n % 3], x, z, spin); lay(flowers[Math.floor(rand() * 5)], x, z, spin); if (rand() < .5) lay(flowers[Math.floor(rand() * 5)], x, z, (spin + 1) % 4); continue; }
    // Beside a track or a building: only the blades that stand clear of it.
    const left = clumps(2000, 14, .17).filter(([a, b]) => openGround(x + a, z + b, .1) && passGap(x + a, z + b) > .75 && !inField(x + a, z + b));
    if (left.length) lay(kit(tileKit.grass, left, green), x, z);
  } };
  grow(NOOK.x0, SHIRE.x1, NOOK.z0, SHIRE.z1, false); aside(717, () => grow(MERE.x0, MERE.x1, MERE.z0, MERE.z1, true));

  // Bare soil under the crops, ridged where it has been ploughed.
  const soil = canvasTexture(128, g => {
    g.fillStyle = '#b9b0a4'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const v = 150 + Math.floor(rand() * 4) * 26 - (x % 32 < 8 ? 50 : x % 32 > 22 ? -18 : 0); g.fillStyle = `rgb(${v},${v * .95 | 0},${v * .88 | 0})`; g.fillRect(x, y, 2, 2); }
  }, true);
  soil.minFilter = THREE.NearestMipmapLinearFilter; soil.generateMipmaps = true;
  const tone = { wheat: 0x7d5d30, barley: 0x77663a, stubble: 0xa88a4c, cabbage: 0x5e4229, plough: 0x5a3d27 }, ground = [];
  for (const [x0, z0, x1, z1, kind] of FIELDS) {
    if (!tone[kind]) continue;
    const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w - .6, d - .6, Math.round(w / 2), Math.round(d / 2)).rotateX(-Math.PI / 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3.2, uv.getY(i) * d / 3.2);
    ground.push(paint(g.translate((x0 + x1) / 2, .014, (z0 + z1) / 2), tone[kind]));
    if (kind === 'plough' || kind === 'cabbage') for (let x = x0 + .4; x < x1; x += .8) {
      const r = new THREE.CylinderGeometry(.3, .3, d - 1, 6, Math.round(d / 4), true).rotateX(Math.PI / 2).scale(1, .5, 1); const q = r.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, .3 + q.getX(i) * .2, q.getY(i) * d / 3.2);
      ground.push(paint(r.translate(x, .0, (z0 + z1) / 2), kind === 'plough' ? 0x6d4a2f : 0x65472c));
    }
  }
  const earth = new THREE.MeshLambertMaterial({ map: soil, vertexColors: true });
  for (const west of [true, false]) { const some = ground.filter(g => { g.computeBoundingSphere(); return g.boundingSphere.center.x < 0 === west; }); if (!some.length) continue; const m = new THREE.Mesh(merge(some), earth); m.receiveShadow = true; m.geometry.computeBoundingSphere(); scene.add(m); lands.push(m); }

  // Sheaves stood up in stooks, haystacks, and rail fences along the tracks.
  const straw = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), stooks = [], stacks = [], rails = [];
  const sheaf = (x, z, lean) => [new THREE.CylinderGeometry(.09, .2, .62, 7, 1).translate(0, .31, 0), new THREE.CylinderGeometry(.24, .08, .42, 7, 1).translate(0, .82, 0)].map((g, i) => paint(g.rotateX(lean).translate(x, 0, z), (a, b, c) => tint(i ? 0xe0b95c : 0xc39a48, .72 + .3 * Math.abs(Math.sin(a * 31 + c * 27)) + b * .1)));
  const stook = merge([...sheaf(-.22, .24, -.24), ...sheaf(.22, .24, -.24), ...sheaf(-.22, -.24, .24), ...sheaf(.22, -.24, .24), ...sheaf(0, 0, 0)]);
  const stack = merge([...Array.from({ length: 420 }, (_, i) => {            // shaggy bundles of straw laid like thatch
    const t = i / 420, y = t * 2.75, r = 1.42 * Math.sqrt(Math.max(.01, 1 - Math.pow(y / 2.95, 2.2))) * (y < .5 ? .86 + y * .28 : 1), a = i * 2.399;
    return paint(new THREE.ConeGeometry(.17, between(.55, .85), 4, 1, true).rotateX(-.12 - t * .75).translate(0, y + .12, r - .06).rotateY(a), (px, py) => tint(0xc79c48, (.55 + .5 * smooth(py - y, -.3, .4)) * (.8 + .4 * Math.abs(Math.sin(i * 5.7)))));
  }), paint(new THREE.LatheGeometry([[1.1, 0], [1.3, .6], [1.3, 1.1], [1, 1.9], [.4, 2.6], [0, 2.9]].map(p => new THREE.Vector2(...p)), 10), 0x8a6828), paint(new THREE.CylinderGeometry(.04, .04, .7, 5).translate(0, 3.1, 0), 0x5a4028)]);
  for (const [x0, z0, x1, z1, kind] of FIELDS) if (kind === 'stubble') {
    for (let x = x0 + 2.4; x < x1 - 1; x += 3.6) for (let z = z0 + 2.4; z < z1 - 1; z += 3.9) if (rand() < .8) { const a = x + between(-.4, .4), b = z + between(-.4, .4); stooks.push(matrix(V(a, 0, b), rand() * 3, between(.9, 1.15))); solids.push([a, b, .45]); }
  }
  for (const [x, z] of [[97, 27.4 + 14.4], [104.4, 42], [104.5, -63.4], [95.4, -63], [62, -98], [118.2, 57.4]]) { stacks.push(matrix(V(x, 0, z), rand() * 6, between(.85, 1.1))); solids.push([x, z, 1.5]); }
  scattered(stook, straw, stooks, true); scattered(stack, straw, stacks, true);
  const rail = merge([[-1, 0], [0, 0]].map(([x]) => paint(new THREE.BoxGeometry(.1, 1.1, .1).translate(x, .55, 0), 0x6b4c31)).concat([.42, .85].map((y, i) => paint(new THREE.BoxGeometry(2.1, .08, .06).rotateZ(i ? .02 : -.02).translate(0, y, .05), i ? 0x7d5a3a : 0x70502f))));
  const fence = (x, z0, z1, gate) => { for (let z = z0 + 1; z < z1; z += 2) { if (Math.abs(z - gate) < 1.6) continue; rails.push(matrix(V(x, 0, z), Math.PI / 2 + between(-.03, .03))); for (const e of [-.75, 0, .75]) solids.push(Object.assign([x, z + e, .28], { low: true }));      /* hook: horses (low: a horse can jump it) */ } };
  for (const [x0, z0, x1, z1] of FIELDS) { if (x0 < -84) { fence(x0 - .2, z0, z1, 999); fence(x1 + .2, z0, z1, (z0 + z1) / 2); } if (x1 === 108) fence(108.2, z0, z1, (z0 + z1) / 2); if (x0 === 116) fence(115.8, z0, z1, (z0 + z1) / 2); }
  scattered(rail, new THREE.MeshLambertMaterial({ vertexColors: true }), rails, true);
});

// ----- Sheep: they graze, amble a little and shuffle out of the way -----
const flock = [];
aside(77, () => { for (let i = 0; i < 11; i++) flock.push({ x: between(118.5, 130), z: between(-80, -48), heading: rand() * 6.3, phase: rand() * 9, walk: 0, until: rand() * 8, size: i % 4 === 3 ? .62 : between(.92, 1.08), dark: i % 6 === 5 }); });
const sheepBody = (() => {
  const wool = new THREE.IcosahedronGeometry(1, 2), p = wool.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = 1 + .07 * Math.sin(p.getX(i) * 11) * Math.sin(p.getY(i) * 12 + 1) * Math.sin(p.getZ(i) * 10); p.setXYZ(i, p.getX(i) * .29 * f, .62 + p.getY(i) * .27 * f, p.getZ(i) * .47 * f); }
  wool.computeVertexNormals();
  return merge([paint(wool, (x, y) => tint(0xe6dcc6, .7 + (y - .35) * .55)), ...[[-.13, .26], [.13, .26], [-.13, -.26], [.13, -.26]].map(([x, z]) => paint(new THREE.CylinderGeometry(.035, .03, .42, 5).translate(x, .21, z), 0x2c241e)), paint(new THREE.SphereGeometry(.07, 5, 4).translate(0, .62, -.48), 0xd8ccb4)]);
})();
const sheepHead = merge([paint(new THREE.SphereGeometry(1, 8, 6).scale(.085, .1, .15).translate(0, -.02, .16), 0x2e2620), paint(new THREE.IcosahedronGeometry(.1, 1).translate(0, .06, .05), 0xe0d6c0), ...[-1, 1].map(e => paint(new THREE.SphereGeometry(1, 5, 4).scale(.075, .018, .035).translate(e * .12, .02, .07), 0x3a2f28))]);
const woolMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const sheep = [sheepBody, sheepHead].map(g => { const m = new THREE.InstancedMesh(g, woolMat, flock.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); flock.forEach((s, i) => m.setColorAt(i, new THREE.Color(s.dark ? 0x5a4c42 : 0xffffff))); return m; });
function updateSheep(dt, time, p) {
  const near = p.x > 60 && p.z < 10; sheep.forEach(m => m.visible = near); if (!near) return;
  flock.forEach((s, i) => {
    const d = Math.hypot(s.x - p.x, s.z - p.z); s.until -= dt;
    if (d < 3.2) { s.walk = 1.9; s.until = 1.2; turnTo(s, Math.atan2(s.x - p.x, s.z - p.z), dt * 5); }
    else if (s.until <= 0) { s.walk = Math.random() < .3 ? .4 : 0; s.until = 2 + Math.random() * 7; if (s.walk) s.heading += (Math.random() - .5) * 2; }
    if (s.walk) { s.x += Math.sin(s.heading) * s.walk * dt; s.z += Math.cos(s.heading) * s.walk * dt; if (s.x < 117.4 || s.x > 131 || s.z < -82 || s.z > -46) { s.x = clamp(s.x, 117.4, 131); s.z = clamp(s.z, -82, -46); s.heading += 1.6; } }
    for (const o of flock) { const q = Math.hypot(s.x - o.x, s.z - o.z); if (o !== s && q < .95 && q > .01) { s.x += (s.x - o.x) / q * dt; s.z += (s.z - o.z) / q * dt; } }
    s.phase += dt * s.walk * 6; s.down = (s.down ?? 1) + ((s.walk ? .25 : 1) - (s.down ?? 1)) * Math.min(1, dt * 3);
    const body = matrix(V(s.x, Math.abs(Math.sin(s.phase)) * .03, s.z), s.heading, s.size, 0, Math.sin(s.phase) * .04);
    sheep[0].setMatrixAt(i, body);
    sheep[1].setMatrixAt(i, body.multiply(matrix(V(0, .74 - s.down * .38, .46 + s.down * .06), Math.sin(time * .5 + i) * .3, 1, s.down * .9 + Math.sin(time * 5 + i) * .06 * s.down)));
  });
  sheep.forEach(m => m.instanceMatrix.needsUpdate = true);
}
