// ---------- Light, air and answer of the place; and building it all ----------
aside(4242, () => { buildTunnel(); buildGate(); buildPedestal(); buildBook(); buildHall(); buildBraziers(); });
aside(1212, buildLastNight);
aside(77, () => { if (typeof buildThrone === 'function') buildThrone(); if (typeof makeDead === 'function') makeDead(); if (typeof buildBladeProp === 'function') buildBladeProp(); });
// What lies about is cut in two at the middle of the hall: from the gateway the far, small half is not worth drawing.
const farBits = [];
for (const m of [...hallWorld.children]) if ([MAT.iron, MAT.bone, MAT.leather, MAT.shield].includes(m.material)) {
  const g = m.geometry, P = g.attributes.position, near = [], far = []; for (let i = 0; i < P.count; i += 3) (P.getZ(i) < -32 ? far : near).push(i); if (!near.length || !far.length) continue;
  for (const [list, keep] of [[near, false], [far, true]]) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], w = a.itemSize * 3, out = new Float32Array(list.length * w); list.forEach((t, n) => out.set(a.array.subarray(t * a.itemSize, t * a.itemSize + w), n * w)); h.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize)); } const q = new THREE.Mesh(h, m.material); q.receiveShadow = true; q.matrixAutoUpdate = false; hallWorld.add(q); if (keep) farBits.push(q); }
  hallWorld.remove(m); g.dispose();
}
storing = false; cloudStore.clear();
const updateFires = buildFires();
// ----- Cold shafts from cracks in the roof, the pale round window, and light lying on the floor -----
const SHAFTS = [[-4.5, -13, 1.5, .6], [5.5, -21.5, 1.7, .6], [6.6, -34.2, 1.25, .9], [PLACE.stand.x, PLACE.stand.z, 2.9, 1.5], [9.2, -59.2, 1.5, .8]], SUN_DIR = V(-.22, 1, -.16).normalize();      // where it lands, how wide, how strong
const airUniforms = { t: wind, heat: fireHeat, cam: { value: new THREE.Vector3() } };
aside(99, () => {
  const p = [], q = [], k = [], ix = [], pool = [], pq = [], cracks = new Bag(1), pale = new THREE.Color(1.1, 1.45, 2.1);
  for (const [x, z, r, s] of SHAFTS) {
    const h = (vaultAt(x + SUN_DIR.x * 19, z + SUN_DIR.z * 19) - .25) / SUN_DIR.y, top = V(x, 0, z).addScaledVector(SUN_DIR, h), n = 18, b = p.length / 3;
    for (let i = 0; i <= n; i++) { const a = i / n * TURN, c = Math.sin(a), d = Math.cos(a); for (const v of [0, 1]) { const w = v ? (r > 2.5 ? 1.35 : .5) : r; p.push(v ? top.x + c * w : x + c * w, v ? top.y : 0, v ? top.z + d * w : z + d * w); q.push(c, 0, d); k.push(v, s, i / n * 7 + x); } if (i < n) { const o = b + i * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { pool.push(x + i * r * 1.35, .03, z + j * r * 1.35); pq.push(i, j, s); }
    for (let i = 0; i < 5; i++) { const a = rand() * TURN, l = .3 + rand() * .7, pt = (u, w) => { const X = top.x + Math.sin(a) * u + Math.cos(a) * w, Z = top.z + Math.cos(a) * u - Math.sin(a) * w; return [X, vaultAt(X, Z) - .06, Z]; }; for (let g = 0; g < 4; g++) { const w0 = .07 * (1 - g / 4) + .004, w1 = .07 * (1 - (g + 1) / 4) + .004, j0 = Math.sin(g * 2.3 + a) * .07, j1 = Math.sin(g * 2.3 + 2.3 + a) * .07, A = [pt(g / 4 * l, j0 - w0), pt(g / 4 * l, j0 + w0), pt((g + 1) / 4 * l, j1 + w1), pt((g + 1) / 4 * l, j1 - w1)]; cracks.quad(...A, pale); cracks.quad(...A.reverse(), pale); } }
  }
  const attr = (g, name, a) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3)), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: airUniforms };
  const g = new THREE.BufferGeometry(); attr(g, 'position', p); attr(g, 'out3', q); attr(g, 'kind', k); g.setIndex(ix);
  const beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, vertexShader: 'attribute vec3 out3, kind; varying vec3 nn, vw, kd; void main(){ nn = out3; kd = kind; vec4 w = modelMatrix * vec4(position, 1.); vw = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 nn, vw, kd; uniform float t, heat; void main(){ float e = pow(abs(dot(normalize(nn.xz), normalize(vw.xz + 1e-4))), 2.6), s = .75 + .25 * sin(kd.z * 3. + t * .17) * sin(kd.z * 5.3 - t * .11); gl_FragColor = vec4(vec3(.32, .5, .82) * e * s * kd.y * (.022 + .07 * kd.x) * smoothstep(1.5, 7., length(vw)) * (1. - .55 * heat), 1.); }' })); beam.renderOrder = 4; hallWorld.add(beam);
  const g2 = new THREE.BufferGeometry(); attr(g2, 'position', pool); attr(g2, 'kind', pq);
  const spots = new THREE.Mesh(g2, new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute vec3 kind; varying vec3 kd; void main(){ kd = kind; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 kd; uniform float heat; void main(){ float r = length(kd.xy), a = atan(kd.y, kd.x); r *= 1. + .12 * sin(a * 3. + kd.z * 9.) + .07 * sin(a * 7.); gl_FragColor = vec4(vec3(.09, .135, .21) * smoothstep(1., .25, r) * kd.z * (1. - .5 * heat), 1.); }' })); spots.renderOrder = 3; hallWorld.add(spots);
  hallWorld.add(new THREE.Mesh(cracks.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  // behind the round window: far cold light on the cave wall, and the last splinters of coloured glass
  const pane = new THREE.Mesh(new THREE.CircleGeometry(3.6, 36), new THREE.MeshBasicMaterial({ fog: false, map: canvasTexture(256, (c, S) => { const k = c.createRadialGradient(S * .56, S * .36, 6, S / 2, S / 2, S * .62); k.addColorStop(0, '#b9d2ee'); k.addColorStop(.35, '#5f7ba4'); k.addColorStop(1, '#131c2c'); c.fillStyle = k; c.fillRect(0, 0, S, S); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(14,20,32,${.12 + rand() * .25})`; const x = rand() * S, y = rand() * S, r = 8 + rand() * 34; c.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * TURN; c.lineTo(x + Math.cos(a) * r * (.5 + rand()), y + Math.sin(a) * r * (.6 + rand())); } c.fill(); } }) })); pane.position.set(0, 14.6, HALL.north - .62); hallWorld.add(pane);
  const glass = new Bag(1); for (const [a, r, col] of [[.12, 2.3, [.9, .12, .06]], [.68, 1.6, [.95, .55, .1]], [2.2, 2.7, [.12, .25, .95]], [2.75, 1.9, [.9, .12, .06]], [4.3, 2.4, [.12, .3, .9]], [5.4, 2, [.95, .55, .1]], [5.95, 2.8, [.1, .5, .3]], [3.3, 1.35, [.12, .25, .95]]]) { const P = Array.from({ length: 5 }, (_, i) => { const b = i / 5 * TURN, q = .16 + rand() * .26; return [Math.sin(a) * r + Math.sin(b) * q, 14.6 + Math.cos(a) * r + Math.cos(b) * q, HALL.north - .42]; }); for (let i = 1; i < 4; i++) glass.tri(P[0], P[i + 1], P[i], new THREE.Color(...col)); } hallWorld.add(new THREE.Mesh(glass.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })));
});
// ----- Ash that hangs in the air, embers that rise from the bowls; more of both as he grows angry -----
aside(55, () => {
  const n = 420, m = 260, p = [], k = []; for (let i = 0; i < n; i++) { p.push(rand() * 26 - 13, rand() * 12, rand() * 26 - 13); k.push(0, rand() * 9, .5 + rand()); } for (let i = 0; i < m; i++) { const b = brazierList[i % brazierList.length], a = rand() * TURN, d = Math.sqrt(rand()) * .3 * b.s; p.push(b.x + Math.sin(a) * d, b.y, b.z + Math.cos(a) * d); k.push(1, rand() * 9, rand()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(k, 3));
  const motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: airUniforms, vertexShader: `attribute vec3 kind; uniform float t, heat; uniform vec3 cam; varying vec4 c; void main(){ vec3 q = position; float s;
      if (kind.x < .5) { q += vec3(sin(t * .13 + kind.y) * .8 + t * .05, -t * (.09 + .05 * kind.z), cos(t * .11 + kind.y * 2.) * .8); q = vec3(mod(q.x - cam.x + 13., 26.) + cam.x - 13., mod(q.y, 12.), mod(q.z - cam.z + 13., 26.) + cam.z - 13.); c = mix(vec4(.42, .46, .55, .5), vec4(1.5, .42, .1, .9), heat * step(.55, fract(kind.y * 7.3))); s = .016 + .014 * fract(kind.y * 3.); }
      else { float f = fract(t * (.16 + .16 * kind.z) + kind.y), up = 2.4 + 3.5 * heat; q += vec3(sin(f * 7. + kind.y * 5.) * .35 * f, f * up, cos(f * 6. + kind.y * 3.) * .35 * f); c = vec4(2.2, .75, .15, (1. - f) * step(kind.z, .3 + .7 * heat)); s = .028 * (1. - f * .5); }
      vec4 v = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(s * 620. / -v.z, 1., 9.); c.a *= smoothstep(38., 12., -v.z) * smoothstep(.4, 1.5, -v.z); }`,
    fragmentShader: 'varying vec4 c; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(c.rgb * c.a * smoothstep(.5, .15, r), 1.); }' })); motes.frustumCulled = false; motes.renderOrder = 7; hallWorld.add(motes);
});
// ----- Dust and grit: puff(x, y, z, how many, spread, speed x/y/z, seconds, size, share of grit) -----
const DUST = 520, dustAt = new Float32Array(DUST * 3), dustGo = new Float32Array(DUST * 4), dustBorn = new Float32Array(DUST * 3).fill(-99); let dustNext = 0;
const dustMesh = (() => {
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', dustAt, 3], ['go', dustGo, 4], ['born', dustBorn, 3]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: airUniforms, vertexShader: `attribute vec4 go; attribute vec3 born; uniform float t; varying vec2 c; void main(){ float a = t - born.x; bool grit = born.z > .5; float f = a / max(go.w * (grit ? .6 : 1.), .01); vec3 q = position; if (grit) { q += go.xyz * a - vec3(0., 4.6 * a * a, 0.); q.y = max(q.y, .02); } else { q += go.xyz * (1. - exp(-a * 1.6)) / 1.6 - vec3(0., .12 * a, 0.); q.y = max(q.y, .08); }
      vec4 v = viewMatrix * vec4(q, 1.); gl_Position = f > 1. || a < 0. ? vec4(0., 0., 9., 1.) : projectionMatrix * v; gl_PointSize = grit ? clamp(born.y * .05 * (1. - .7 * f) * 620. / -v.z, 1., 5.) : clamp(born.y * (.5 + 1.6 * f) * 620. / -v.z, 1., 190.); c = vec2(grit ? 1. - step(.93, f) : smoothstep(0., .08, f) * (1. - f) * (1. - f) * .2 * smoothstep(.8, 3., -v.z), grit ? 1. : 0.); }`,
    fragmentShader: 'varying vec2 c; void main(){ vec2 p = gl_PointCoord - .5; float a = c.y > .5 ? step(max(abs(p.x), abs(p.y)), .36) : pow(max(0., 1. - length(p) * 2.), 1.6); gl_FragColor = vec4(c.y > .5 ? vec3(.10, .09, .08) : vec3(.20, .175, .15), a * c.x); }' })); m.frustumCulled = false; m.renderOrder = 8; scene.add(m); return m;
})();
function puff(x, y, z, n, spread, vx, vy, vz, life, size, grit = 0) {
  for (let i = 0; i < n; i++) { const j = dustNext, r = () => Math.random() - .5, s = r() * 2 * spread, w = r() * 2 * spread; dustNext = (dustNext + 1) % DUST; dustAt.set([x + s, y + r() * spread * .4, z + w], j * 3); dustGo.set([vx * (.5 + Math.random()) + s * Math.abs(vy) * .5 + r() * .5, vy * (.4 + Math.random()), vz * (.5 + Math.random()) + w * Math.abs(vy) * .5 + r() * .5, life * (.6 + Math.random() * .8)], j * 4); dustBorn.set([wind.value, size * (.6 + Math.random() * .8), Math.random() < grit ? 1 : 0], j * 3); }
  for (const k in dustMesh.geometry.attributes) dustMesh.geometry.attributes[k].needsUpdate = true;
}
on('blow', (pos, size = 1) => { // the floor answers, and so does the roof
  puff(pos.x, .1, pos.z, Math.round(12 * size), .5 * size, 0, 1.1, 0, 1.5, .5, .35); if (pos.z > HALL.south) return; const n = Math.min(4, Math.ceil(size * 2)); for (let i = 0; i < n; i++) { const x = clamp(pos.x + (Math.random() - .5) * 13, -11, 11), z = clamp(pos.z + (Math.random() - .5) * 13, -62, -6); puff(x, vaultAt(x, z) - .3, z, Math.round(9 + 7 * size), .35, 0, -1.6, 0, 2.6, .55, .55); }
});
let gateDust = 0;
everyFrame(42, dt => { // dust runs from the gate's joints while it moves
  if (!gateOpen.going) return; gateDust -= dt; if (gateDust > 0) return; gateDust = .11; const k = gateOpen.k, a = gateSwing(k); if (k < .04) puff(0, 8.4, .2, 8, .5, 0, -1, .4, 2.6, .5, .4);
  puff((Math.random() - .5) * 6.6, 5 + Math.random() * 4, .15, 3, .3, 0, -.9, .3, 2.6, .45, .5); if (k > .12) for (const s of [-1, 1]) { const r = 1 + Math.random() * 2.4; puff(s * (GATE.half - Math.cos(a) * r), .08, -.2 - Math.sin(a) * r, 2, .25, 0, .5, .3, 2, .55, .15); }
});
on('gateOpened', () => { for (const s of [-1, 1]) puff(s * 3.2, 1.5, -2.8, 26, .9, -s * .8, .5, .3, 2.6, .7, .3); });
// ----- Every frame: what is worth drawing, how much light there is, and his anger -----
const calm = { hemi: new THREE.Color(0x8c9bc0), ground: new THREE.Color(0x4a3a30) }, angry = { hemi: new THREE.Color(0x9c8b9c), ground: new THREE.Color(0x5c2f20) }, fogCold = new THREE.Color(.010, .0135, .021), fogHot = new THREE.Color(.028, .010, .008), fogCave = new THREE.Color(.0045, .004, .0045), looking = new THREE.Vector3();
on('stage', s => { if (s === 'wake' && players.every(p => p.z > 80)) { douseTorches(); gateOpen.now(false); } });
function mapLight(dt) {
  if (game.stage === 'town') { townLight(dt); return; }      // 51c-town-sky.js
  const p = me() || camera.position, h = heat.k; moveLamps(dt, p.x, p.z);
  for (const b of brazierList) for (const f of b.f) f.k = 1 + h * .75; updateFires(); fireHeat.value += (h - fireHeat.value) * Math.min(1, dt * 2); coalMat.color.setScalar(1.1 + h * 1.3 + .15 * Math.sin(wind.value * 2.3)); airUniforms.cam.value.copy(camera.position);
  camera.getWorldDirection(looking); const lookSouth = looking.z > -.35, cz = camera.position.z, inside = smooth(-cz, -4, 6), H = fireHeat.value, air = Math.max(inside, smooth(gateOpen.k, .1, .8) * smooth(20 - cz, 0, 8)); tunnelWorld.visible = cz > -3; anteWorld.visible = cz > -7 || (cz > -24 && lookSouth); gateWorld.visible = cz < 40 && (cz > -5 || (cz > -36 && lookSouth)); bookProp.group.visible = cz > -8 && cz < 40; for (const m of farBits) m.visible = cz < -3; hallWorld.visible = (gateOpen.k > 0 && cz < 24) || cz < 0;
  hemi.intensity = .42 + .2 * (1 - inside) + Math.max(inside, air * .5) * (1.15 - H * .1); hemi.color.copy(calm.hemi).lerp(angry.hemi, H * inside); hemi.groundColor.copy(calm.ground).lerp(angry.ground, H * inside);
  sun.intensity = Math.max(inside, air * .55) * (1.55 - H * .55); const step = 32 / 1024 * 4, fx = Math.round(p.x / step) * step, fz = Math.round(Math.min(p.z, -4) / step) * step; sun.target.position.set(fx, 0, fz); sun.position.copy(SUN_DIR).multiplyScalar(24).add(sun.target.position);
  scene.fog.color.copy(fogCave).lerp(fogCold, air).lerp(fogHot, H * inside * .7); scene.fog.near = 4 + air * 14 + (1 - air) * 5 * smooth(26 - cz, 0, 8); scene.fog.far = 30 + air * 82 + (1 - air) * 12 * smooth(26 - cz, 0, 8);
}
everyFrame(51, mapLight);      // after the camera, so that a jump never shows the wrong part
