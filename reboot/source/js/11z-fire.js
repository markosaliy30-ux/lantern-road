// ---------- Fire: every flame and glow in two draws, and a few real lights that move to the nearest fires ----------
// addFire: size s in metres of flame height; k is how strongly it burns (0 = out). lightSpot: where a real light may stand.
const fires = [], lightSpots = [], fireHeat = { value: 0 };
const addFire = (x, y, z, s, more = {}) => { const f = { x, y, z, s, k: 0, want: 1, phase: (x * 7.3 + z * 3.1) % 6.28, halo: 1, ...more }; fires.push(f); return f; };
const lightSpot = (x, y, z, from, power, reach) => lightSpots.push({ x, y, z, from, power, reach, held: false });
const FLICKER = f => 1 + .07 * Math.sin(game.time * 9.1 + f.phase) + .05 * Math.sin(game.time * 23.7 + f.phase * 3) + .05 * Math.sin(game.time * 3.3 + f.phase * 2);
function buildFires(from = 0) {                              // once, after every fire is known (18-light.js)
  const mine = fires.slice(from), n = mine.length, quad = new THREE.PlaneGeometry(1, 1, 1, 8), at = new Float32Array(n * 4), power = new Float32Array(n * 2); mine.forEach((f, i) => at.set([f.x, f.y, f.z, f.s], i * 4));
  const geo = () => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('power', pow2); g.instanceCount = n; return g; };
  const pow2 = new THREE.InstancedBufferAttribute(power, 2); pow2.setUsage(THREE.DynamicDrawUsage);
  const noise = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }';
  const make = (vert, frag) => { const m = new THREE.Mesh(geo(), new THREE.ShaderMaterial({ uniforms: { t: wind, heat: fireHeat }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 at; attribute vec2 power; varying vec2 vUv; varying float k, ph, far; ' + vert, fragmentShader: 'varying vec2 vUv; varying float k, ph, far; uniform float t, heat; ' + noise + frag })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return m; };
  const flame = make(`void main(){ vUv = uv; k = power.x; ph = power.y; float h = at.w * (.35 + .75 * min(k, 1.7)); vec4 v = viewMatrix * vec4(at.xyz + vec3(0., position.y * h + h * .36, 0.), 1.); v.x += position.x * at.w * 1.0; far = -v.z; gl_Position = k < .01 ? vec4(0., 0., 9., 1.) : projectionMatrix * v; }`,
    `void main(){ float y = vUv.y, x = (vUv.x - .5) * 2.; x += (ns(vec2(y * 2.2 - t * 3.1, ph * 9.)) - .5) * y * .9; float w = .5 * pow(1. - y, .75) * smoothstep(-.12, .16, y); w *= .72 + .6 * ns(vec2(x * 2. + ph, y * 3.4 - t * 4.2 + ph));
      float b = 1. - smoothstep(w * .35, w, abs(x)); float core = 1. - smoothstep(0., w * .75, abs(x) + y * .22);
      vec3 c = mix(vec3(1.5, .3, .035), vec3(2.3, 1.15, .3), b * (1. - y * .5)); c = mix(c, vec3(2.8, 2.1, 1.1), core * .9 * (1. - y)); c = mix(c, c * vec3(1.15, .62, .45), heat);
      c += vec3(.02, .1, .4) * (1. - smoothstep(0., .13, y)) * b; gl_FragColor = vec4(c * b * min(k, 1.) * mix(1., .25, smoothstep(25., 80., far)), 1.); }`);
  const halo = make(`void main(){ vUv = uv; k = power.x; ph = power.y; vec4 v = viewMatrix * vec4(at.x, at.y + at.w * .4, at.z, 1.); far = -v.z; float d = at.w * 7.5 * (.8 + .3 * min(k, 2.)); v.z += min(.45, far * .2); v.xy += position.xy * d; far = mix(1., .3, smoothstep(20., 75., far)) * smoothstep(-.1, 1.5, at.y + at.w * .4 + position.y * d); gl_Position = k < .01 ? vec4(0., 0., 9., 1.) : projectionMatrix * v; }`,
    `void main(){ float r = length(vUv - .5) * 2.; float g = max(0., 1. - r); g = g * g * g * .30 + pow(max(0., 1. - r * 3.2), 2.) * .5; vec3 c = mix(vec3(1., .42, .12), vec3(1., .24, .06), heat); gl_FragColor = vec4(c * g * k * max(far, 0.) * (.93 + .07 * sin(t * 11. + ph * 5.)), 1.); }`);
  flame.renderOrder = 6;
  return () => { for (let i = 0; i < n; i++) { const f = mine[i]; power[i * 2] = f.x < 300 && ((f.z < -4 && !hallWorld.visible) || (f.z > 16 && !tunnelWorld.visible)) ? 0 : f.k * FLICKER(f) * f.halo; power[i * 2 + 1] = f.phase; } pow2.needsUpdate = true; };
}
// The real lights: always the same number. One fades out where it is no longer needed and fades in at the next place.
const LAMPS = 5, lamps = Array.from({ length: LAMPS }, () => { const l = new THREE.PointLight(0xff9a4a, 0, 18, 1.7); l.layers.enableAll(); l.userData = { spot: null, fade: 0 }; scene.add(l); return l; });
const warm = new THREE.Color(0xffa45c), moonlight = new THREE.Color(0x7d92bd), rage = new THREE.Color(0xff6a34);
function moveLamps(dt, px, pz) {
  for (const s of lightSpots) { s.burn = s.pale ? 1 : s.from.reduce((t, f) => t + Math.min(f.k, 2) * FLICKER(f), 0) / s.from.length; s.far = s.burn < .01 ? 1e6 : Math.hypot(s.x - px, s.z - pz) - (s.held ? 2.5 : 0); }
  const near = lightSpots.filter(s => s.far < 1e5).sort((a, b) => a.far - b.far).slice(0, LAMPS);
  for (const s of lightSpots) s.held = false; for (const l of lamps) if (l.userData.spot) l.userData.spot.held = true;
  for (const l of lamps) {
    const u = l.userData; if (u.spot && !near.includes(u.spot)) { u.fade -= dt / .4; if (u.fade <= 0) { l.intensity = 0; u.fade = 0; u.spot.held = false; u.spot = null; continue; } } else if (u.spot) u.fade = Math.min(1, u.fade + dt / .25);
    if (!u.spot) { const s = near.find(q => !q.held); if (s) { u.spot = s; s.held = true; u.fade = 0; l.position.set(s.x, s.y, s.z); l.distance = s.reach; } }
    l.intensity = u.spot ? u.spot.power * u.spot.burn * Math.max(0, u.fade) * (1 + heat.k * (u.spot.z < 0 ? .45 : 0)) : 0; l.color.copy(u.spot?.pale ? moonlight : warm).lerp(rage, u.spot && u.spot.z < 0 ? heat.k * .75 : 0);
  }
}
// ----- Candles and fire bowls -----
function candle(kit, x, y, z, h, r, lit = true) {
  const lean = (rand() - .5) * .06; kit.bone.add(turned([[r * 2.3 + rand() * .02, 0], [r * 1.8, .008], [r * 1.15, .03], [r * (1 + rand() * .12), h * .45], [r * .96, h * .92], [r * 1.04, h], [r * .7, h - .012], [0, h - .02]], 9), M4(x, y, z, rand() * 6, 0, lean), (a, b) => mix3(0xe6d6ac, 0xa98a58, clamp(1 - b / h, 0, 1) * .55));
  for (let i = 0; i < 3; i++) { const a = rand() * TURN, l = h * (.25 + rand() * .5); kit.bone.add(new THREE.SphereGeometry(1, 5, 4), M4(x + Math.sin(a) * r, y + h - l / 2, z + Math.cos(a) * r, 0, 0, 0, V(r * .24, l / 2, r * .24)), 0xe9dcb8); }
  kit.iron.add(new THREE.CylinderGeometry(.003, .003, .025, 4), M4(x, y + h, z), 0x0a0807); if (lit) { const f = addFire(x, y + h + .012, z, .085 + rand() * .03, { halo: .75, candle: true }); f.k = 1; }
}
const coals = new Bag(.3), brazierList = [], coalMat = new THREE.MeshBasicMaterial({ vertexColors: true });
function brazier(kit, x, z, s = 1) {
  const y = .98 * s, c = 0x5a565a, seg = 14; kit.iron.add(turned([[0, y - .06], [.12 * s, y - .04], [.3 * s, y + .06], [.4 * s, y + .22], [.43 * s, y + .3], [.46 * s, y + .3], [.45 * s, y + .24], [.33 * s, y + .02], [.13 * s, y - .1], [0, y - .12]].reverse(), seg), M4(x, 0, z), c); kit.iron.add(turned([[.44 * s, y + .27], [.44 * s, y + .31], [.475 * s, y + .31], [.475 * s, y + .27]].reverse(), seg), M4(x, 0, z), 0x7a736c);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TURN + x, f = V(x + Math.sin(a) * .42 * s, 0, z + Math.cos(a) * .42 * s), k = V(x + Math.sin(a) * .16 * s, y * .55, z + Math.cos(a) * .16 * s), t = V(x + Math.sin(a) * .36 * s, y + .12 * s, z + Math.cos(a) * .36 * s); for (const [p, q] of [[f, k], [k, t]]) kit.iron.add(turned([[.028 * s, 0], [.024 * s, p.distanceTo(q) + .02]], 6), toward(p, q), c); kit.iron.block(M4(f.x, .02, f.z, a), .1 * s, .05, .15 * s, c, .012); kit.iron.block(M4(x + Math.sin(a) * .5 * s, y + .33 * s, z + Math.cos(a) * .5 * s, a, .25), .035 * s, .19 * s, .03 * s, 0x7a736c, .008); }
  kit.iron.add(new THREE.TorusGeometry(.2 * s, .014 * s, 5, 14), M4(x, y * .56, z, 0, R), c);
  for (let i = 0; i < 24; i++) { const a = rand() * TURN, d = Math.sqrt(rand()) * .33 * s; coals.block(M4(x + Math.sin(a) * d, y + .2 * s + (1 - d / .4) * .09 * s, z + Math.cos(a) * d, rand() * 6, rand(), rand()), .1 * s, .08 * s, .09 * s, mix3(0xff6a1e, 0x200603, Math.pow(rand(), .8)), 0, .05); }
  for (let i = 0; i < 4; i++) { const a = rand() * TURN; kit.wood.add(new THREE.CylinderGeometry(.03 * s, .038 * s, .55 * s, 6), M4(x + Math.sin(a) * .1 * s, y + .33 * s, z + Math.cos(a) * .1 * s, a, R - .35), 0x1b120d); }
  const f = [0, 1, 2].map(i => { const a = i * 2.1 + x, q = addFire(x + Math.sin(a) * .13 * s, y + .3 * s, z + Math.cos(a) * .13 * s, (.62 + (i === 0 ? .32 : 0)) * s, { halo: i ? .55 : 1, bowl: true }); q.k = 1; return q; }); brazierList.push({ x, y: y + .35 * s, z, s, f }); PLACE.fire.push({ x, y: y + .35 * s, z }); return f;
}
function buildBraziers() {
  const kit = newKit(); for (const s of [-1, 1]) lightSpot(s * 4.4, 3.3, -54.6, brazier(kit, s * 6.75, -55.7, 1.25), 88, 24);
  for (const [s, i, o] of [[-1, 1, -1.75], [1, 1, 1.7], [1, 2, -1.8], [-1, 3, 1.75], [1, 4, 1.75], [-1, 4, -1.8], [-1, 5, 1.7], [1, 5, -1.9]]) { const z = bayZ(i) + o; lightSpot(s * 9.4, 2.9, z, brazier(kit, s * 11.95, z), 62, 21); }
  finishKit(kit, hallWorld); coals.mesh(coalMat, hallWorld, { receive: false });
}
