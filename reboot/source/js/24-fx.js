// ---------- Sparks, blood, streaks behind a blade, impact frames, light and shaking ----------
const _v = V(0, 0, 0), _w = V(0, 0, 0), FXM = new THREE.Matrix4(), still = () => game.menu && !net.on;      // the menu stops the world, unless friends are playing
let trauma = 0, kickX = 0, kickY = 0; const shake = n => { trauma = Math.min(1.4, trauma + n); }, kick = (x, y) => { kickX += x; kickY += y; };
const BITS = 300, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), BITS), specks = Array.from({ length: BITS }, () => ({ p: V(0, -9, 0), v: V(0, 0, 0), life: 0, size: 0, blood: 0, fall: 9, stretch: 0 }));
bits.frustumCulled = false; bits.visible = false; for (let i = 0; i < BITS; i++) { bits.setColorAt(i, new THREE.Color(1, 1, 1)); bits.setMatrixAt(i, FXM.makeScale(0, 0, 0)); } scene.add(bits); let nextBit = 0;
function fling(at, v, color, { life = .5, size = .025, blood = 0, fall = 9, stretch = 0 } = {}) { const b = specks[nextBit]; b.p.copy(at); b.v.copy(v); Object.assign(b, { life, size, blood, fall, stretch }); bits.setColorAt(nextBit, color.isColor ? color : new THREE.Color(color)); bits.instanceColor.needsUpdate = true; nextBit = (nextBit + 1) % BITS; }
function burst(at, color, count, force, more) { for (let i = 0; i < count; i++) { const a = Math.random() * 6.3; _w.set(Math.cos(a), Math.random() * 1.3 - .2, Math.sin(a)).multiplyScalar(force * (.4 + Math.random() * .7)); fling(at, _w, tint(color, .6 + Math.random() * .5), { life: .25 + Math.random() * .3, size: .018 + Math.random() * .022, ...more }); } }
const sparks = (at, n = 16, holy = false) => { burst(at, holy ? 0xffe9a0 : 0xffb84a, n, 5, { stretch: 1, size: .02 }); burst(at, 0xffffff, n >> 1, 3, { stretch: 1, size: .016 }); };
const dust = (x, z, n = 12, r = .5) => { for (let i = 0; i < n; i++) { const a = i / n * 6.3 + Math.random(); _v.set(x + Math.sin(a) * r, .06, z + Math.cos(a) * r); _w.set(Math.sin(a) * 1.8, .7 + Math.random() * 1.6, Math.cos(a) * 1.8); fling(_v, _w, tint(0x6a6058, .5 + Math.random() * .6), { life: .4 + Math.random() * .5, size: .03 + Math.random() * .05, fall: 4 }); } };
function bleed(at, way, count, push = 1) { for (let i = 0; i < count; i++) { const a = way + (Math.random() - .5) * 1.5, f = (1 + Math.random() * 2.2) * push; _w.set(Math.sin(a) * f, .4 + Math.random() * 1.8 * push, Math.cos(a) * f); fling(at, _w, tint(0x8e0f0b, .6 + Math.random() * .6), { life: 1.2, size: .018 + Math.random() * .026, blood: i % 3 ? 1 : 2 }); } }
const SPOTS = 90, spots = new THREE.InstancedMesh(merge([[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [2, 0], [-1, -2], [0, 3]].map(([x, z]) => new THREE.PlaneGeometry(1.02, 1.02).rotateX(-R).translate(x, 0, z))), new THREE.MeshLambertMaterial({ color: 0x5e0a08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), SPOTS), stains = Array.from({ length: SPOTS }, () => ({ p: V(0, -9, 0), turn: 0, size: 0, age: 99 }));
spots.frustumCulled = false; spots.visible = false; spots.receiveShadow = true; scene.add(spots); let nextStain = 0;
function updateSpecks(dt) {
  let any = false; specks.forEach((b, i) => {
    if (b.life <= 0) { if (b.drawn) { FXM.makeScale(0, 0, 0); bits.setMatrixAt(i, FXM); b.drawn = false; } return; } any = true; b.drawn = true; b.life -= dt; b.v.y -= b.fall * dt; b.p.addScaledVector(b.v, dt);
    if (b.p.y < .02) { if (b.blood) { if (b.blood === 2) { const s = stains[nextStain]; nextStain = (nextStain + 1) % SPOTS; s.p.set(b.p.x, .016 + (nextStain % 9) * .0006, b.p.z); s.turn = Math.floor(Math.random() * 4) * R; s.size = .016 + Math.random() * .026; s.age = 0; } b.life = 0; } else { b.p.y = .02; b.v.y *= -.35; b.v.x *= .7; b.v.z *= .7; } }
    const s = b.size * clamp(b.life * 6, 0, 1); if (b.stretch) { _v.copy(b.v); const l = _v.length(); FXM.compose(b.p, _q.setFromUnitVectors(UP, _v.normalize()), _w.set(s * .6, s + l * .02, s * .6)); } else FXM.makeScale(s, s, s).setPosition(b.p); bits.setMatrixAt(i, FXM);
  }); if (any || bits.visible) bits.instanceMatrix.needsUpdate = true; bits.visible = any;
  spots.visible = stains.some(s => s.age < 60); if (spots.visible) { stains.forEach((s, i) => { s.age += dt; spots.setMatrixAt(i, matrix(s.p, s.turn, s.age < 60 ? s.size * Math.min(1, s.age * 9 + .3) * (1 - smooth(s.age, 45, 60)) : 0)); }); spots.instanceMatrix.needsUpdate = true; }
}
const cleanFloor = () => stains.forEach(s => { s.age = 99; });

// ----- The streak a fast blade leaves -----
const SLICES = 26, streakMaterial = hot => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { hot: { value: hot } }, vertexShader: 'varying vec2 vS; void main(){ vS = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vS; uniform float hot; float hash(float n){ return fract(sin(n * 91.7) * 4375.5); }
    void main(){ float streak = hash(floor(vS.y * 11.0)); if (vS.x > .34 + .66 * streak * smoothstep(-.2, .8, vS.y)) discard;
      vec3 steel = vS.y > .84 ? vec3(1.0, .97, .88) : vS.y > .5 ? vec3(.62, .72, .8) : vec3(.3, .39, .5), holy = vS.y > .8 ? vec3(1.0, .97, .8) : vS.y > .45 ? vec3(1.0, .74, .3) : vec3(.62, .3, .1);
      vec3 c = mix(steel, holy, hot); if (vS.x < .16) c = vec3(1.0, .98, .92); if (vS.x > .62) c *= .62; gl_FragColor = vec4(c, 1.0); }` });
function makeStreak(hot) {
  const geo = new THREE.BufferGeometry(), uv = [], idx = []; for (let i = 0; i < SLICES; i++) { uv.push(i / (SLICES - 1), 0, i / (SLICES - 1), 1); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SLICES * 6), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); const m = new THREE.Mesh(geo, streakMaterial(hot)); m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m); return { mesh: m, path: [] };
}
const alongPath = (p, k, s, out) => { const f = Math.min(p.length - 2, Math.floor(s)), t = s - f, at = i => p[clamp(i, 0, p.length - 1)][k], a = at(f - 1), b = at(f), c = at(f + 1), d = at(f + 2); for (const q of ['x', 'y', 'z']) out[q] = .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); return out; };
function updateStreak(s, weapon, lo, hi, swinging, dt, life = .1) {
  const { path, mesh } = s; if (dt > 0) { for (const p of path) p.age += dt; while (path.length > 2 && path[path.length - 2].age > life) path.pop(); if (path.length && path[path.length - 1].age > life * 2) path.length = 0; if (swinging) path.unshift({ age: 0, a: weapon.localToWorld(V(0, lo, 0)), b: weapon.localToWorld(V(0, hi, 0)) }); }
  mesh.visible = path.length > 2 && path[0].b.distanceTo(path[path.length - 1].b) > .45; if (!mesh.visible) return;
  const q = mesh.geometry.attributes.position; for (let i = 0; i < SLICES; i++) { const k = i / (SLICES - 1), x = k * (path.length - 1); alongPath(path, 'a', x, _v); alongPath(path, 'b', x, _w); _v.lerp(_w, Math.pow(k, 1.4) * .8); q.setXYZ(i * 2, _v.x, _v.y, _v.z); q.setXYZ(i * 2 + 1, _w.x, _w.y, _w.z); } q.needsUpdate = true;
}

// ----- Impact frames: for a few hundredths of a second a hit turns the picture into ink -----
const impact = { at: V(0, 0, 0), age: 9, frames: [], lastFull: 9, seed: 0 };
function impactFrame(at, kind) {                       // 'light', 'heavy', 'hurt' (a player) or 'clash'. STORE.settings.flash: 0 full, 1 soft, 2 off
  const level = STORE.settings.flash || 0; if (level === 2) return; const full = !level && kind !== 'clash' && kind !== 'light' && impact.lastFull > .5;      // pale frames stay well under three a second: safer for people sensitive to flashing
  impact.at.copy(at); impact.age = 0; impact.seed = Math.random() * 50; impact.frames = kind === 'clash' ? [[4, .06]] : !full ? [[4, .045]] : [[1, .045], [2, .05], [3, .06]]; if (full) impact.lastFull = 0; composite.uniforms.uInk.value.set(kind === 'hurt' ? 0x9c1408 : 0xf0a624);
}
function updateImpact(dt) {
  impact.age += dt; impact.lastFull += dt; let t = impact.age, phase = 0; for (const [p, l] of impact.frames) { if (t < l) { phase = p; break; } t -= l; } const u = composite.uniforms; u.uPhase.value = phase; if (!phase) return;
  _v.copy(impact.at).project(camera); u.uHit.value.set(clamp(_v.x * .5 + .5, .05, .95), clamp(_v.y * .5 + .5, .05, .95), impact.seed + phase * 7);
}
// ----- The glint that warns you: gold means parry, red-white means get out of the way -----
const glints = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { hue: { value: new THREE.Color() }, k: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * modelMatrix[0][0]; gl_Position = projectionMatrix * c; }',
  fragmentShader: 'varying vec2 vUv; uniform vec3 hue; uniform float k; void main(){ vec2 a = abs(vUv); float s = max(max(0.0, 1.0 - a.x - a.y * 9.0), max(0.0, 1.0 - a.y - a.x * 9.0)), d = max(0.0, 1.0 - (a.x + a.y) * 3.2); float v = max(s, d) * k; if (v < .12) discard; gl_FragColor = vec4(v > .42 ? vec3(1.0, .98, .92) : hue, 1.0); }' }));
  m.layers.set(1); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; scene.add(m); return { m, t: 9, on: null }; });
function glint(weapon, tell, i = 0) { const g = glints[i]; g.t = 0; g.on = weapon; g.m.material.uniforms.hue.value.set(tell === 'gold' ? 0xffb01e : 0xff1a10); g.tell = tell; emit('glint', tell); }
const updateGlints = dt => glints.forEach(g => { g.t += dt; g.m.visible = g.t < .34; if (!g.m.visible) return; g.on.localToWorld(g.m.position.set(0, .95, 0)); const k = Math.sin(Math.min(1, g.t / .34) * Math.PI); g.m.scale.setScalar((g.tell === 'gold' ? 1.5 : 1.9) * (.5 + .5 * k)); g.m.material.uniforms.k.value = .5 + .5 * k; });

// ----- Holy light: rings along the floor, crescents through the air -----
const lightLook = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), lightMesh = geo => { const m = new THREE.Mesh(geo, lightLook); m.layers.set(1); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
const ringShape = (() => { const list = [paint(new THREE.RingGeometry(.965, 1, 56, 1).rotateX(-R).translate(0, .05, 0), 0xfff2c4)]; for (let i = 0; i < 120; i++) { const a = i / 120 * TURN, h = .24 + .2 * Math.abs(Math.sin(i * 7.3)), r = .975 + .02 * Math.sin(i * 3); list.push(paint(new THREE.ConeGeometry(.017, h, 3).translate(Math.sin(a) * r, h / 2, Math.cos(a) * r), (x, y) => y > h * .5 ? 0xffa928 : i % 2 ? 0xfff0b8 : 0xffd45e)); } return merge(list); })();
const rings = [0, 1, 2, 3].map(() => ({ mesh: lightMesh(ringShape), on: false }));
const crescentShape = (() => { const n = 18, pos = [], col = [], c = new THREE.Color(); for (let j = 0; j < n; j++) { const a = (j / n - .5) * 2.5, b = ((j + 1) / n - .5) * 2.5, P = (t, k) => { const w = .34 * Math.max(0, Math.cos(t / 2.5 * Math.PI)) ** .8; return [Math.sin(t) * 1.75, 0, Math.cos(t) * 1.05 - .9 - w * k]; }; for (const [k0, k1, hue] of [[-.12, .22, 0xffa020], [.22, .6, 0xfffbe6], [.6, 1, 0xffc244]]) { pos.push(...P(a, k0), ...P(b, k0), ...P(a, k1), ...P(b, k0), ...P(b, k1), ...P(a, k1)); c.set(hue); for (let q = 0; q < 6; q++) col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; })();
const crescents = [0, 1, 2].map(() => ({ mesh: lightMesh(crescentShape), on: false }));
const castRing = (x, z, reachOut = 11, speed = 6.6) => { const r = rings.find(r => !r.on) || rings[0]; Object.assign(r, { on: true, x, z, r: .5, reach: reachOut, speed, hit: new Set() }); r.mesh.visible = true; emit('ring', x, z); };
const castLight = (x, z, way, tilt) => { const c = crescents.find(c => !c.on) || crescents[0]; Object.assign(c, { on: true, x, z, way, tilt, far: 0, hit: new Set() }); c.mesh.visible = true; emit('lightArc', x, z); };
function updateLight(dt) {                             // moving them; who is hit is decided in 34-king.js
  for (const r of rings) if (r.on) { r.r += r.speed * dt; const fade = 1 - smooth(r.r, r.reach * .7, r.reach); r.mesh.position.set(r.x, 0, r.z); r.mesh.scale.set(r.r, 1.5 * fade + .02, r.r); if (r.r > r.reach) r.on = r.mesh.visible = false; }
  for (const c of crescents) if (c.on) { const s = 12.5 * dt; c.far += s; c.x += Math.sin(c.way) * s; c.z += Math.cos(c.way) * s; c.mesh.position.set(c.x, 1.05, c.z); c.mesh.rotation.set(0, c.way, c.tilt * .5, 'YXZ'); if (Math.random() < dt * 60) { _v.set(c.x + (Math.random() - .5) * 2, .6 + Math.random(), c.z + (Math.random() - .5)); fling(_v, _w.set(0, .5, 0), 0xffd36a, { life: .4, size: .03, fall: 1 }); } if (c.far > 26) c.on = c.mesh.visible = false; }
}
const quenchLight = () => { for (const r of [...rings, ...crescents]) r.on = r.mesh.visible = false; };
// ----- The hook on its chain -----
const LINKS = 60, chainMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(.05, .016, 4, 7).scale(.7, 1.25, 1), new THREE.MeshToonMaterial({ color: 0x7c8088, gradientMap: ramp }), LINKS); chainMesh.layers.set(1); chainMesh.frustumCulled = false; chainMesh.visible = false; scene.add(chainMesh);
const hookHead = prop([dress(strand([[0, 0, -.12], [0, 0, .12], [.02, .02, .27], [.12, .03, .3], [.17, .02, .2], [.13, 0, .13]], .026, .75, 14, 6), 0x9a9fa6), dress(strand([[0, 0, .1], [-.02, .02, .27], [-.12, .03, .3], [-.17, .02, .2], [-.13, 0, .13]], .026, .75, 12, 6), 0x8c9198), dress(at(oval(.045, .045, .06), 0, 0, -.13), 0x6a6e75)]); hookHead.visible = false; scene.add(hookHead);
function drawChain(from, to, sag) {
  chainMesh.visible = hookHead.visible = true; const d = from.distanceTo(to), n = Math.min(LINKS, Math.max(2, Math.ceil(d / .11))), dir = V(0, 0, 0).subVectors(to, from).normalize(); for (let i = 0; i < LINKS; i++) { if (i >= n) { FXM.makeScale(0, 0, 0); chainMesh.setMatrixAt(i, FXM); continue; } const k = (i + .5) / n; _v.lerpVectors(from, to, k); _v.y = Math.max(.05, _v.y - Math.sin(k * Math.PI) * sag); FXM.compose(_v, _q.setFromUnitVectors(UP, dir).multiply(_q2.setFromAxisAngle(UP, i % 2 ? R : 0)), _w.set(1, Math.max(1, d / n / .11), 1)); chainMesh.setMatrixAt(i, FXM); }
  chainMesh.instanceMatrix.needsUpdate = true; hookHead.position.copy(to); hookHead.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
}
const hideChain = () => { chainMesh.visible = hookHead.visible = false; };
everyFrame(48, dt => { if (still()) return; updateSpecks(dt); updateLight(dt); updateGlints(dt); updateImpact(dt); trauma = Math.max(0, trauma - dt * 1.9); });
