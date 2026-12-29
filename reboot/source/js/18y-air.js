// ---------- The air of the hall: where the moon falls, snow, low mist that parts for you, ravens, and chains that answer a heavy blow ----------
// Every material asks the same question of the moon: is there a hole above this place? Outside the shafts the stone lies in half shadow; people are never darker than before.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
  { vec3 mw = (geometryPosition - viewMatrix[3].xyz) * mat3(viewMatrix); if (mw.x < 200. && mw.z < -2. && mw.z > -70.) { vec2 mg = mw.xz - vec2(${(SUN_DIR.x / SUN_DIR.y).toFixed(4)}, ${(SUN_DIR.z / SUN_DIR.y).toFixed(4)}) * mw.y; float moon = 0.;
    ${SHAFTS.map(([x, z, r, s]) => `moon += ${(s * 1.5).toFixed(2)} * (1. - smoothstep(${(r * .72).toFixed(2)}, ${(r * 1.12).toFixed(2)}, length(mg - vec2(${x.toFixed(2)}, ${z.toFixed(2)}))));`).join(' ')}
    #ifdef TOON
      directLight.color *= 1. + moon * .3;
    #else
      directLight.color *= mix(1., .5 - .22 * smoothstep(7., 14., abs(mw.x)), smoothstep(-2., -7., mw.z)) + moon;
    #endif
  } }`);
const airWalkers = { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, 0)) }, mistShow = { value: 1 }, ravenGo = { value: -1 };
aside(606, () => {
  // The hole itself: broken web, cold night above it
  { const [x, z] = SHAFTS[3], h = (vaultAt(x + SUN_DIR.x * 19, z + SUN_DIR.z * 19) - .25) / SUN_DIR.y, cx = x + SUN_DIR.x * h, cz = z + SUN_DIR.z * h, B = new Bag(1), n = 22, k = 6, edge = Array.from({ length: n }, () => 1.25 + rand() * .75), at = (i, j) => { const a = i / n * TURN, d = j / k * edge[i % n], X = cx + Math.sin(a) * d * 1.15, Z = cz + Math.cos(a) * d; return [X, vaultAt(X, Z) - .16, Z]; }, col = j => new THREE.Color(1.5, 1.85, 2.5).lerp(new THREE.Color(.16, .24, .42), smooth(j / k, .25, 1));
    for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], c = [col(j), col(j), col(j + 1), col(j + 1)]; B.quad(...q, c); B.quad(...[...q].reverse(), [...c].reverse()); }
    const rim = new THREE.Color(.012, .014, .02); for (let i = 0; i < n; i++) { const p = at(i, k), a = i / n * TURN; B.block(M4(p[0], p[1] - .02, p[2], a + (rand() - .5) * .5, (rand() - .5) * .5), .45 + rand() * .3, .3, .35 + rand() * .5, rim, 0, .1); }
    hallWorld.add(new THREE.Mesh(B.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))); }
  // Snow drifts down the shafts and is gone where it lands
  { const p = [], k = []; for (let i = 0; i < 420; i++) { const j = i < 290 ? 3 : i % 5 === 3 ? 0 : i % 5, [x, z, r] = SHAFTS[j], a = rand() * TURN, d = Math.sqrt(rand()) * r * 1.05; p.push(x + Math.sin(a) * d, rand(), z + Math.cos(a) * d); k.push(rand() * 9, .5 + rand(), rand()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(k, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: airUniforms, vertexShader: `attribute vec3 kind; uniform float t, heat; varying float a; void main(){ float y = 20. * fract(position.y - t * (.022 + .016 * kind.y)); vec3 q = vec3(position.x + y * ${(SUN_DIR.x / SUN_DIR.y).toFixed(3)} + sin(t * .7 + kind.x) * .3, y, position.z + y * ${(SUN_DIR.z / SUN_DIR.y).toFixed(3)} + cos(t * .6 + kind.x * 2.) * .3);
      vec4 v = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp((.026 + .03 * kind.z) * 620. / -v.z, 1.4, 8.); a = smoothstep(0., .25, y) * smoothstep(20., 17., y) * smoothstep(.6, 2.2, -v.z) * (1. - .5 * heat); }`,
      fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(.52, .62, .8, a * .85 * smoothstep(.5, .2, length(gl_PointCoord - .5))); }' })); m.frustumCulled = false; m.renderOrder = 7; hallWorld.add(m); }
  // Mist: soft upright sheets no higher than a knee; it opens where somebody walks and leaves the middle when the fight begins
  { const at = [], N = 54; for (let i = 0; i < N; i++) { const mid = i % 3 === 0, s = i % 2 ? 1 : -1; at.push(mid ? (rand() - .5) * 15 : s * (9.4 + rand() * 4.2), -6 - rand() * 56, rand() * 9, mid ? 1 : 0); }
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = N;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: wind, heat: fireHeat, walkers: airWalkers, show: mistShow }, vertexShader: `attribute vec4 at; uniform float t, show; varying vec3 w; varying vec2 q; varying float k, ph; void main(){ q = position.xy; ph = at.z; vec3 c = vec3(at.x + sin(t * .06 + at.z) * 1.6, 0., at.y + cos(t * .05 + at.z * 3.) * 1.6); vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]) + 1e-5);
        w = c + side * position.x * 8.5 + vec3(0., (position.y + .5) * 1.25, 0.); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; k = smoothstep(2.5, 7., -v.z) * smoothstep(70., 30., -v.z) * mix(1., show, at.w); }`,
      fragmentShader: GROUND_NOISE + `uniform float t, heat; uniform vec3 walkers[6]; varying vec3 w; varying vec2 q; varying float k, ph; void main(){ float y = q.y + .5, a = smoothstep(.5, .1, abs(q.x)) * smoothstep(0., .18, y) * pow(1. - y, 1.6); float n = gn(vec2(w.x * .8 + w.z * .8 + t * .12 + ph, w.y * 2.2 - t * .05)) * .65 + gn(vec2(w.x * 2.1 + w.z * 2.1 - t * .16, w.y * 4. + ph)) * .35; a *= smoothstep(.25, .8, n);
        for (int i = 0; i < 6; i++) a *= mix(1., smoothstep(.5, 2.3, distance(w.xz, walkers[i].xy)), walkers[i].z); gl_FragColor = vec4(mix(vec3(.085, .11, .155), vec3(.13, .06, .05), heat * .6), a * k * .62); }` })); m.frustumCulled = false; m.renderOrder = 4; hallWorld.add(m); }
});
// ----- Ravens on the ledge over the gate. When it slams they all go up through the hole in the roof -----
const ravens = aside(13, () => {
  const p = [], wing = [], ix = [], quad = (...q) => { const o = p.length / 3; for (const [x, y, z, w = 0] of q) { p.push(x, y, z); wing.push(w); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }, ring = [[-.05, .06, .0], [.02, .13, .085], [.16, .17, .1], [.3, .25, .06], [.36, .29, .058], [.42, .28, .035], [.54, .24, .0]].map(([z, y, r]) => Array.from({ length: 6 }, (_, i) => [Math.sin(i / 6 * TURN) * r * .9, y + Math.cos(i / 6 * TURN) * r, z - .16]));
  for (let j = 0; j + 1 < ring.length; j++) for (let i = 0; i < 6; i++) quad(ring[j][i], ring[j][(i + 1) % 6], ring[j + 1][(i + 1) % 6], ring[j + 1][i]); quad([-.045, .1, -.15], [.045, .1, -.15], [.075, -.02, -.46], [-.075, -.02, -.46]);
  for (const s of [-1, 1]) { quad([s * .06, .2, .12, s], [s * .06, .16, -.16, s], [s * .4, .18, -.18, s], [s * .4, .2, .1, s]); quad([s * .4, .2, .1, s], [s * .4, .18, -.18, s], [s * .74, .18, -.26, s], [s * .7, .2, -.06, s]); for (const z of [-.02, .02]) quad([s * .03, .08, z], [s * .045, .08, z], [s * .045, 0, z], [s * .03, 0, z]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(wing, 1)); g.setIndex(ix); g.setAttribute('home', new THREE.InstancedBufferAttribute(new Float32Array(RAVEN_HOMES.flat()), 4)); g.instanceCount = RAVEN_HOMES.length;
  const [hx, hz] = [SHAFTS[3][0] + SUN_DIR.x / SUN_DIR.y * 21, SHAFTS[3][1] + SUN_DIR.z / SUN_DIR.y * 21];
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: wind, go: ravenGo }, vertexShader: `attribute vec4 home; attribute float wing; uniform float t, go; varying vec3 vN; varying float dark;
      vec3 way(float f, float s){ vec3 a = home.xyz, b = vec3(home.x * 1.3, 8.4 + 2. * s, -20. - 6. * s), c = vec3(${hx.toFixed(1)} + (s - .5) * 1.4, 23.5, ${hz.toFixed(1)}); vec3 q = mix(mix(a, b, f), mix(b, c, f), f); float r = sin(f * 3.14159) * (1.5 + 2.5 * s), o = f * 9. + s * 6.28; return q + vec3(sin(o) * r, 0., cos(o) * r) - vec3(sin(s * 6.28), 0., cos(s * 6.28)) * r; }
      void main(){ float s = fract(home.w * 7.31 + home.x * 3.17), k = clamp((go - s * .45) / (4.6 + s * 1.6), 0., 1.), up = step(.0001, k); vec3 q = position * 1.8; float yaw = home.w + .5 * sin(floor(t * .35 + s * 9.) * 2.4) * (1. - up), beat = sin(t * 21. + s * 40.);
        if (wing != 0.) { float o = abs(position.x) - .06; if (up > .5) { q.x = sign(wing) * (.108 + o * 1.8 * cos(beat * .9)); q.y += o * 1.8 * sin(beat * .9); } else { q.x = sign(wing) * (.12 + o * .06); q.y -= o * .16; q.z -= o * .42; } }
        float peck = (1. - up) * step(.72, fract(t * .13 + s * 5.)) * max(0., sin(t * 5.)); if (position.z > .1 && wing == 0.) q.y -= peck * (position.z - .1) * .8;
        vec3 at = home.xyz; if (up > .5) { at = way(k, s); vec3 d = way(min(1., k + .01), s) - way(max(0., k - .01), s); yaw = atan(d.x, d.z); q.y += q.z * clamp(d.y / (length(d.xz) + .05), -.6, 1.2) * .8; }
        float c = cos(yaw), n = sin(yaw); vec3 w = at + vec3(q.x * c + q.z * n, q.y, q.z * c - q.x * n); dark = smoothstep(-.05, .4, position.y) ; gl_Position = go > 6.8 ? vec4(0., 0., 9., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: 'varying float dark; void main(){ gl_FragColor = vec4(mix(vec3(.003, .0035, .006), vec3(.026, .032, .05), dark), 1.); }' })); m.frustumCulled = false; hallWorld.add(m); return m;
});
function wingBeats() {                                 // a burst of feathers and two hoarse cries, far up
  const a = audio; if (!a.ctx || !a.out) return; const c = a.ctx, t = c.currentTime, n = c.sampleRate * 2.4 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const s = i / c.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.max(0, Math.sin(s * 62 + Math.sin(s * 9) * 3)) ** 3 * Math.min(1, s * 12) * Math.exp(-s * 1.5); }
  const q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); q.buffer = b; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .6; g.gain.value = .3; q.connect(f); f.connect(g); g.connect(a.out); q.start(t + .25);
  for (const [w, p] of [[.55, 1], [.95, .88], [2.1, .94]]) { const o = c.createOscillator(), h = c.createBiquadFilter(), k = c.createGain(), r = c.createOscillator(), rg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520 * p, t + w); o.frequency.linearRampToValueAtTime(400 * p, t + w + .28); r.frequency.value = 74; rg.gain.value = 160; r.connect(rg); rg.connect(o.frequency); h.type = 'bandpass'; h.frequency.value = 1350; h.Q.value = 1.6; k.gain.setValueAtTime(.0001, t + w); k.gain.linearRampToValueAtTime(.05, t + w + .03); k.gain.exponentialRampToValueAtTime(.0001, t + w + .3); o.connect(h); h.connect(k); k.connect(a.out); o.start(t + w); r.start(t + w); o.stop(t + w + .32); r.stop(t + w + .32); }
}
for (const n of ['gateSlam', 'gateSlammed']) on(n, () => { if (game.stage === 'town') return; if (ravenGo.value < 0) { ravenGo.value = 0; wingBeats(); } gust.value.x = 1; swing(0, HALL.south, 1.2); });
on('stage', s => { if (s === 'wake' || s === 'hall' || s === 'king') ravenGo.value = -1; });
function swing(x, z, size) { for (const h of HUNG) { const dx = h.m.position.x - x, dz = h.m.position.z - z, d = Math.hypot(dx, dz) + .5, k = size * 1.5 / (3 + d); h.vx += dx / d * k * .5 + (Math.random() - .5) * k * .5; h.vz += dz / d * k; } }
on('blow', (pos, size = 1) => { if (!pos || pos.x > 200) return; gust.value.x = Math.min(1, gust.value.x + size * .45); swing(pos.x, pos.z, size); });
const gateFires = fires.filter(f => f.bowl && f.halo === 1 && f.z < -4 && f.z > -5.5);
const airStep = dt => {
  if (game.stage === 'town' || !hallWorld.visible) return; const t = wind.value; gust.value.x *= Math.exp(-dt * .9);
  if (ravenGo.value >= 0 && ravenGo.value < 9) ravenGo.value += dt;
  for (const h of HUNG) { const w = 9.8 / Math.max(3, h.l), d = Math.min(dt, .05); h.vx += (-w * h.x + Math.sin(t * .5 + h.drift) * .006) * d; h.vz += (-w * h.z + Math.cos(t * .43 + h.drift) * .006) * d; const s = Math.exp(-d * .35); h.vx *= s; h.vz *= s; h.x = clamp(h.x + h.vx * d, -.22, .22); h.z = clamp(h.z + h.vz * d, -.22, .22); h.m.rotation.set(-h.z, h.x * .4, h.x); }
  const w = airWalkers.value; for (let i = 0; i < 6; i++) { const q = i < 5 ? players[i] : king, on = q && !q.gone && (i === 5 || q.group?.visible !== false); w[i].set(on ? q.x : 0, on ? q.z : 99, on ? 1 : 0); }
  const fight = game.stage === 'fight' || game.stage === 'down'; mistShow.value += ((fight ? .12 : 1) - mistShow.value) * Math.min(1, dt * 1.2); snowLies.value += ((fight || game.stage === 'won' ? .3 : 1) - snowLies.value) * Math.min(1, dt * .25);
  mirrorFires.value.forEach((m, i) => { const b = brazierList[i], g = i > 9 && gateFires[i - 10]; if (g) m.set(g.x, g.y + .2, g.z, Math.min(1, g.k) * .7); else if (b) m.set(b.x, b.y + .35 * b.s, b.z, Math.min(1.5, b.f[0].k)); else m.w = 0; });
};
everyFrame(52, airStep);
