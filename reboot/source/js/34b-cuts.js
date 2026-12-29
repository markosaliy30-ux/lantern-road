// ---------- What his attacks do to the air, the floor and the light. Only to be seen and heard: nothing here decides a hit ----------
// ----- Hops: [from, to, height, turns] in a move. Both feet leave the floor between two blows; a turn is added to the picture only -----
const hopNow = { turn: 0, tag: '' };
const hopTurn = a => { a.group.rotation.y = a.heading + hopNow.turn; };
function endHop() { if (!king.hopping) return; king.hopping = false; king.air = false; king.y = 0; king.tumble = null; hopNow.turn = 0; placeFeet(king); }
function runHops(m, t, t0) {
  for (const [a, b, high, turns = 0] of m.hops) {
    if (t0 < a && t >= a) { king.hopping = true; if (turns) king.tumble = hopTurn; puff(king.x, .05, king.z, 8, .4, 0, .9, 0, .9, .3, .3); flare(king, 1.6 + high * 2.4, .9); sayWind('air', .75); }
    if (king.hopping && t > a && t < b) { const k = (t - a) / (b - a); king.air = true; king.y = 4 * high * k * (1 - k); const e = k * k * (3 - 2 * k) * .55 + k * .45; hopNow.turn = turns * TURN * e; if (king.y > .2) flare(king, .5, .1); }
    if (king.hopping && t0 < b && t >= b) { endHop(); puff(king.x, .05, king.z, 14, .55, 0, 1, 0, 1.1, .4, .35); markGround(2, king.x, king.z, 0, 1.7 + high, 1, .8, .8); if (high > .45) { shake(.22); thump(.5); } emit('step', king, foot.set(king.x, 0, king.z), true); }
  }
}
// The cloak: pushed outwards and up. Its points carry their speed in the difference between where they are and where they were.
function flare(a, out, up) {
  const c = a.u.cloak; if (!c || c.fresh || !c.p) return; const { p, q, cols, rows } = c; for (let k = cols; k < p.length; k++) { const dx = p[k].x - a.x, dz = p[k].z - a.z, d = Math.hypot(dx, dz) || 1, f = Math.floor(k / cols) / rows * .016; q[k].x -= dx / d * out * f; q[k].z -= dz / d * out * f; q[k].y -= up * f; }
}
function windOn(a, vx, vz, f) { const c = a.u.cloak; if (!c || c.fresh || !c.p) return; const { p, q, cols, rows } = c, l = Math.hypot(vx, vz) || 1; for (let k = cols; k < p.length; k++) { const g = f * Math.floor(k / cols) / rows * .02; q[k].x -= vx / l * g; q[k].z -= vz / l * g; q[k].y -= g * .3; } }

// ----- Marks on the floor, all in one draw: 0 a cut that cools, 1 broken stone, 2 a ring of dust, 3 grit swept along -----
const MARKS = 72, marks = { next: 0, until: -1, at: new Float32Array(MARKS * 4), way: new Float32Array(MARKS * 4), when: new Float32Array(MARKS * 4).fill(-99), mesh: null, clock: { value: 0 }, soft: { value: 1 } };
{
  const quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); for (const k of ['at', 'way', 'when']) { const b = new THREE.InstancedBufferAttribute(marks[k], 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.instanceCount = MARKS;
  const m = marks.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: marks.clock, soft: marks.soft },
    vertexShader: `attribute vec4 at, way, when; uniform float t; varying vec2 p, size; varying vec4 w; varying float age, far; void main(){ age = t - when.y; w = vec4(when.x, when.z, when.w, way.z); size = at.zw; p = position.xy * at.zw; float s = way.x, c = way.y; vec4 v = viewMatrix * vec4(at.x + p.x * s + p.y * c, .042 + .0004 * when.x, at.y + p.x * c - p.y * s, 1.); far = -v.z; gl_Position = age < 0. || age > when.w ? vec4(0., 0., 9., 1.) : projectionMatrix * v; }`,
    fragmentShader: `uniform float t, soft; varying vec2 p, size; varying vec4 w; varying float age, far;
      float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 4375.5); } vec2 h2(vec2 q){ return vec2(h(q), h(q + 17.3)); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float left = 1. - smoothstep(.55, 1., age / w.z), hot = w.w; vec3 ember = mix(vec3(2.6, .62, .1), vec3(2.8, 1.35, .3), hot);
        if (w.x < .5) { vec2 q = p; q.y += (n(vec2(q.x * 9. + w.y * 31., 2.)) - .5) * .05; float end = smoothstep(1., .75, abs(p.x) / size.x) , d = abs(q.y) + (1. - end) * .02, wide = .011 + .012 * n(vec2(q.x * 21., w.y * 9.)); float cut = smoothstep(wide + .009, wide * .5, d) * end, heat = exp(-age * 1.15), chip = step(.72, n(p * 34. + w.y * 50.)) * smoothstep(.07, .02, d) * end;
          float core = smoothstep(wide * .9, 0., d) * end; vec3 c = mix(ember, vec3(3., 2.5, 1.7), exp(-age * 5.)) * core * heat * soft * 1.3 + ember * exp(-d * 24.) * end * heat * .32 * soft; gl_FragColor = vec4(c, max(cut * .85, chip * .5) * left); }
        else if (w.x < 1.5) { float r = length(p) / size.x, a = atan(p.y, p.x); vec2 q = p * 2.5 + w.y * 40., i = floor(q), f = fract(q), mg, mr; float m = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + h2(i + g) - f; float d = dot(o, o); if (d < m) { m = d; mr = o; mg = g; } }
          float e = 8.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y), o = g + h2(i + g) - f; if (dot(mr - o, mr - o) > 1e-5) e = min(e, dot(.5 * (mr + o), normalize(o - mr))); }
          float grown = min(1., age * 9.), reach = (.62 + .5 * n(vec2(a * 2.2 + w.y * 20., 3.))) * grown, in1 = smoothstep(reach, reach * .55, r), wide = .085 * (1. - r) * in1; float ray = abs(fract(a * 1.4324 + n(vec2(r * 5., w.y * 70.)) * .28) - .5) * r * 2.2, line = max(smoothstep(wide + .02, wide * .4, e) * step(.001, wide), smoothstep(.03 * (1. - r), 0., ray) * smoothstep(grown, grown * .7, r) * .9);
          float pit = smoothstep(.26, .05, r + .1 * n(p * 9.)), slab = (h(i + mg) - .5) * in1 * .3; vec3 glow = ember * line * exp(-r * 2.4) * exp(-age * 1.1) * 1.5 * soft; gl_FragColor = vec4(glow + vec3(.05, .042, .035) * max(0., slab) * left, clamp(max(line * .9, max(pit * .55, abs(slab))), 0., .92) * left); }
        else if (w.x < 2.5) { float r = length(p) / size.x, k = age / w.z, R = 1. - exp(-k * 4.2), a = atan(p.y, p.x), b = n(vec2(a * 5. + w.y * 30., r * 5. - k * 3.)) * .6 + n(vec2(a * 13., r * 11. - k * 6. + w.y * 9.)) * .4; float band = smoothstep(R * .45, R * .93, r) * smoothstep(R, R * .95, r) * smoothstep(.15, .75, b + .12); float o = band * (1. - k) * (1. - k) * .62 * w.w; gl_FragColor = vec4(vec3(.30, .215, .16) * o, o); }
        else { float k = age / w.z, b = n(vec2(p.x * 2.2 - k * 5., p.y * 9. + w.y * 30.)), o = smoothstep(1., .3, abs(p.x) / size.x) * smoothstep(1., .1, abs(p.y) / size.y) * smoothstep(.35, .8, b) * sin(k * 3.14) * .34 * w.w; gl_FragColor = vec4(vec3(.32, .235, .175) * o, o); }
      }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; scene.add(m);
}
function markGround(kind, x, z, way, long, wide, life, tone = king.phase > 1 ? 1 : 0) {      // tone: how golden the glow is, or how thick the dust
  const g = marks, i = g.next * 4; g.next = (g.next + 1) % MARKS; g.at[i] = x; g.at[i + 1] = z; g.at[i + 2] = long; g.at[i + 3] = kind === 0 || kind === 3 ? wide : long; g.way[i] = Math.sin(way); g.way[i + 1] = Math.cos(way); g.way[i + 2] = tone; g.when[i] = kind; g.when[i + 1] = g.clock.value; g.when[i + 2] = Math.random(); g.when[i + 3] = life; g.until = Math.max(g.until, g.clock.value + life);
  const a = g.mesh.geometry.attributes; a.at.needsUpdate = a.way.needsUpdate = a.when.needsUpdate = true;
}
const cleanMarks = () => { marks.when.fill(-99); marks.until = -1; marks.mesh.geometry.attributes.when.needsUpdate = true; };
on('stage', s => { if (s === 'hall' || s === 'king') makeWinds(); if (['hall', 'king', 'title', 'town'].includes(s)) cleanMarks(); });
// A heavy landing: the slabs break, a ring of dust runs out, stones jump, flames lie down.
function groundBreak(x, z, big) {
  if (big > .6) { markGround(1, x, z, Math.random() * TURN, 1.1 + .75 * big, 1, 14); stones(x, z, Math.round(9 * big), 2.2 + 1.3 * big); kick(0, -.035 * big); jab.hit = Math.min(1, .55 * big); }
  markGround(2, x, z, 0, 2.2 + 1.9 * big, 1, 1 + .25 * big, Math.min(1, .55 + .4 * big)); thump(Math.min(1.2, big)); for (let i = 0; i < 10 * big; i++) { const a = Math.random() * TURN; puff(x + Math.sin(a) * .5, .12, z + Math.cos(a) * .5, 1, .1, Math.sin(a) * 3.2 * big, .5, Math.cos(a) * 3.2 * big, 1.2, .5, 0); }
  for (const p of players) { const d = Math.hypot(p.x - x, p.z - z); if (d < 7) windOn(p, p.x - x, p.z - z, 5 * big * (1 - d / 7)); }
}
const stoneTint = [.5, .75, 1].map(k => tint(0x5d5048, k)), STONE = { life: 1.5, size: .05, fall: 10 };
function stones(x, z, n, force) { for (let i = 0; i < n; i++) { const a = Math.random() * TURN, f = force * (.35 + Math.random() * .8); _v.set(x + Math.sin(a) * .25, .08, z + Math.cos(a) * .25); _w.set(Math.sin(a) * f * .6, f * (.7 + Math.random() * .5), Math.cos(a) * f * .6); STONE.size = .025 + Math.random() * .055; fling(_v, _w, stoneTint[i % 3], STONE); } }

// ----- After-images of the blade: eight pale outlines that die in a few hundredths of a second, one draw -----
const GHOSTS = 10, ghosts = { next: 0, on: 0, life: new Float32Array(GHOSTS), tone: new Float32Array(GHOSTS), mesh: null, wait: [0, 0] };
{
  const pos = [], half = v => .06 * (1 - v) ** .6 + .006, n = 7; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y0 = SWORD.from + (SWORD.tip - SWORD.from) * a, y1 = SWORD.from + (SWORD.tip - SWORD.from) * b, p = half(a), q = i === n - 1 ? 0 : half(b); pos.push(0, y0, -p, 0, y0, p, 0, y1, q, 0, y0, -p, 0, y1, q, 0, y1, -q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const d = new THREE.InstancedBufferAttribute(new Float32Array(GHOSTS * 2), 2); d.setUsage(THREE.DynamicDrawUsage); g.setAttribute('look', d);
  const m = ghosts.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { soft: marks.soft },
    vertexShader: 'attribute vec2 look; varying vec3 c; varying float e; void main(){ c = mix(vec3(.6, .8, 1.05), vec3(1.5, .85, .3), look.y) * look.x; e = abs(position.z) * 16.; gl_Position = look.x < .01 ? vec4(0., 0., 9., 1.) : projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float soft; varying vec3 c; varying float e; void main(){ gl_FragColor = vec4(c * (.25 + min(1., e)) * soft, 0.); }' }), GHOSTS); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; m.layers.enable(1); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
}
function ghostBlade(w) { const g = ghosts, i = g.next; g.next = (i + 1) % GHOSTS; g.life[i] = 1; g.tone[i] = king.phase > 1 ? 1 : 0; g.mesh.setMatrixAt(i, w.matrixWorld); g.mesh.instanceMatrix.needsUpdate = true; }

// ----- Every frame, right after he has moved -----
const cuts = [0, 1].map(() => ({ last: V(0, 0, 0), from: V(0, 0, 0), touching: false, wind: 0, vx: 0, vz: 0 })), _cutTip = V(0, 0, 0), _cutHilt = V(0, 0, 0), _cutOn = V(0, 0, 0), NOW = { heard: 0 };
function cutAir(k, dt) {
  const m = k.move && MOVES[k.move], live = k.state === 'fight' && !k.scene, slow = m && k.stunned; NOW.heard -= dt;
  if (k.hopping && !(m && m.hops)) endHop();             // a leap that was cut short
  for (let i = 0; i < 2; i++) {
    const w = blades[i], s = k.streaks[i], c = cuts[i], hits = m && m.hits; let k2 = 0; if (w.visible && live && m && !slow && !m.calm) { k2 = .3; if (hits) for (const h of hits) if (!h.at && k.t > h.t[0] - .07 && k.t < h.t[1] + .09 && (h.by === 'both' || (h.by === 'left') === !!i)) k2 = 1; if (m.king && !hits) k2 = .25; }
    if (glints[0].t < .34 || glints[1].t < .34) k2 = k2 > .9 ? 1 : Math.min(k2, .1);      // nothing competes with a warning
    s.mesh.material.uniforms.hot.value = k.phase > 1 ? 1 : 0; updateStreak(s, w, .3, SWORD.tip, k2, dt, .2); if (dt <= 0) continue; const fast = s.speed; if (k2 > .9 && fast > 13 && fast < 90) { if ((ghosts.wait[i] -= dt) < 0) { ghosts.wait[i] = .032; ghostBlade(w); } }
    if (!w.visible || !live) { c.touching = false; continue; } w.localToWorld(_cutTip.set(0, SWORD.tip, 0)); w.localToWorld(_cutHilt.set(0, SWORD.from, 0)); const vx = (_cutTip.x - c.last.x) / dt, vz = (_cutTip.z - c.last.z) / dt, v = Math.hypot(vx, vz); c.last.copy(_cutTip);
    // The wind of it: grit runs along the floor, flames lean away, cloaks are torn back.
    if (k2 > .9 && v > 9 && v < 90 && (c.wind -= dt) < 0) {
      c.wind = .045; const f = Math.min(1, v / 26); if (_cutTip.y < 2.1) { markGround(3, _cutTip.x + vx * .02, _cutTip.z + vz * .02, Math.atan2(vx, vz), 1.1 * f + .3, .4, .75, f); puff(_cutTip.x, .1, _cutTip.z, 2, .2, vx * .11, .3, vz * .11, 1, .32, .25); }
      for (const p of players) { const d = Math.hypot(p.x - _cutTip.x, p.z - _cutTip.z); if (d < 3) windOn(p, vx, vz, 4.5 * f * (1 - d / 3)); } for (const q of fires) if (Math.abs(q.x - _cutTip.x) < 4 && Math.abs(q.z - _cutTip.z) < 4) q.k *= .72;
    }
    // Steel on stone: where the blade goes through the floor a cut glows, and cools.
    const down = _cutTip.y < .06 && _cutHilt.y > .06 && m && !k.stunned; if (down) { _cutOn.lerpVectors(_cutHilt, _cutTip, (_cutHilt.y - .02) / (_cutHilt.y - _cutTip.y)); if (!c.touching) { c.from.copy(_cutOn); if (k2 > .9) { sparks(_cutOn, 8); stones(_cutOn.x, _cutOn.z, 3, 2); } } const d = Math.hypot(_cutOn.x - c.from.x, _cutOn.z - c.from.z); if (d > 1.6) c.from.copy(_cutOn); else if (d > .2) { markGround(0, (_cutOn.x + c.from.x) / 2, (_cutOn.z + c.from.z) / 2, Math.atan2(_cutOn.x - c.from.x, _cutOn.z - c.from.z), d / 2 + .07, .13, 9); c.from.copy(_cutOn); _w.set(vx * .12, 1.2, vz * .12); for (let j = 0; j < 4; j++) { _w.x += (Math.random() - .5) * 1.6; _w.y = .8 + Math.random() * 1.8; _w.z += (Math.random() - .5) * 1.6; fling(_cutOn, _w, HOTBIT[j & 1], HOTFLY); } if (j2(i)) stones(_cutOn.x, _cutOn.z, 1, 1.8); if (NOW.heard < 0) { NOW.heard = .16; sayWind('scrape', .55, _cutOn); } } } c.touching = down;
  }
  // The two blades grinding along each other.
  if (m && m.grind && dt > 0 && live && k.t > m.grind[0] && k.t < m.grind[1]) { blades[0].localToWorld(_cutTip.set(0, .3 + .5 * (k.t - m.grind[0]) / (m.grind[1] - m.grind[0]), 0)); blades[1].localToWorld(_cutHilt.set(0, .3 + .5 * (k.t - m.grind[0]) / (m.grind[1] - m.grind[0]), 0)); _cutTip.lerp(_cutHilt, .5); for (let j = 0; j < 2; j++) { _w.set((Math.random() - .5) * 3, .6 + Math.random() * 2, (Math.random() - .5) * 3); fling(_cutTip, _w, HOTBIT[j], HOTFLY); } if (NOW.heard < 0) { NOW.heard = .3; sayWind('scrape', .7, _cutTip, 1.25); } }
  const g = ghosts, a = g.mesh.geometry.attributes.look; let any = false; for (let i = 0; i < GHOSTS; i++) { if (g.life[i] > 0) { any = true; g.life[i] -= dt / .13; } a.setXY(i, Math.max(0, g.life[i]) ** 1.5 * .4, g.tone[i]); } if (any || g.mesh.visible) a.needsUpdate = true; g.mesh.visible = any;
}
const HOTBIT = [new THREE.Color(0xffc060), new THREE.Color(0xfff0c8)], HOTFLY = { life: .42, size: .017, fall: 9, stretch: 1 }, j2 = i => Math.random() < .4;
function leapSeen(m) { flare(king, 5, 2.2); sayWind('air', 1.1); markGround(2, king.x, king.z, 0, 2.6, 1, 1, .9); stones(king.x, king.z, 6, 2); }
everyFrame(31, dt => { if (still()) return; const g = marks; g.clock.value += dt; g.soft.value = [1, .7, .5][STORE.settings.flash || 0]; g.mesh.visible = g.clock.value < g.until; });

// ----- The jab: it leans in while the greatest blows are drawn, and is thrown back when they land -----
const jab = { push: 0, hit: 0, was: 0 };
everyFrame(50.5, dt => {
  if (still() || film.on || game.stage !== 'fight') { jab.push = jab.hit = 0; return; } const m = king.state === 'fight' && king.move && MOVES[king.move], p = me(); let want = 0;
  if (m && !king.scene && p && !p.dead && Math.hypot(p.x - king.x, p.z - king.z) < 10) { if (m.hits) for (const h of m.hits) if (h.great && king.t > h.t[0] - .7 && king.t < h.t[0]) want = .1; if (m.grand && king.t > m.grand[0] && king.t < m.grand[1]) want = .1; }
  jab.push += (want - jab.push) * (1 - Math.exp(-dt * (want ? 4 : 14))); jab.hit *= Math.exp(-dt * 7); const k = jab.push - jab.hit * .07; if (Math.abs(k) > .002) { camera.fov = cam.fov * (1 - k); camera.updateProjectionMatrix(); }
});

// ----- Sound: air torn by something heavy. Made once from noise; each kind of blow has its own weight -----
const WINDS = {                                        // seconds, where the pitch goes from, peak, to; how low the body is; when it is loudest
  heavy: [.62, 160, 520, 130, 1, .42], side: [.42, 260, 950, 240, .6, .42], stab: [.34, 420, 1700, 500, .3, .3], turn: [.8, 210, 620, 260, .8, .5], air: [.5, 180, 430, 220, .5, .35], scrape: [.24, 2300, 3400, 1900, 0, .2]
};
function makeWinds() {
  const c = audio.ctx; if (!c || audio.bufs['w:heavy']) return; for (const [name, [long, f0, f1, f2, low, peak]] of Object.entries(WINDS)) {
    const n = long * c.sampleRate | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0, q = 0, l2 = 0, q2 = 0, top = 0; for (let i = 0; i < n; i++) { const k = i / n, up = k < peak ? Math.sin(k / peak * R) : Math.cos((k - peak) / (1 - peak) * R), f = k < peak ? f0 + (f1 - f0) * (k / peak) ** 2 : f1 + (f2 - f1) * ((k - peak) / (1 - peak)) ** .6, x = Math.random() * 2 - 1, w = 2 * Math.sin(Math.PI * f / c.sampleRate), w2 = w * .42;
      l += w * q; q += w * (x - l - q * .55); l2 += w2 * q2; q2 += w2 * (x - l2 - q2 * .4); d[i] = (q * (name === 'scrape' ? .6 + .4 * Math.sin(i * .021) * Math.sin(i * .0047) : 1) + q2 * low * 1.5) * up * up; top = Math.max(top, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] / top * 1.5) * .8; audio.bufs['w:' + name] = b;
  }
  { const n = .55 * c.sampleRate | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let w = 0, l = 0; for (let i = 0; i < n; i++) { const s = i / c.sampleRate; w += (52 + 150 * Math.exp(-s * 26)) / c.sampleRate; l += ((Math.random() * 2 - 1) - l) * .16; const rubble = l * (Math.exp(-s * 38) * 2.4 + Math.exp(-s * 8) * (Math.sin(s * 173) * Math.sin(s * 61) > .35 ? 1.3 : .15)); d[i] = Math.tanh(Math.sin(w * TURN) * Math.exp(-s * 9) * 1.5 + Math.sin(w * TURN * 2.3) * Math.exp(-s * 20) * .7 + rubble) * .85 * Math.min(1, (n - i) / 900); } audio.bufs['w:thump'] = b; }
}
const HEAR = { at: null, vol: 1, rate: 1, vary: .07, room: .45, far: 24, wait: 0 };
function sayWind(name, vol, at = null, rate = 1, wait = 0) { if (!audio.ctx) return; makeWinds(); HEAR.at = at || foot.set(king.x, king.y + 1.2, king.z); HEAR.vol = vol; HEAR.rate = rate; HEAR.wait = wait; play1('w:' + name, HEAR); }
const thump = big => sayWind('thump', .9 * big + .2, null, 1.12 - .2 * big);
function whooshFor(m, h) { if (h.great || h.by === 'both') flare(king, 4, 1.6); const kind = m.turn ? 'turn' : h.thin || m.fork ? 'stab' : h.great ? 'heavy' : h.at ? 'air' : 'side'; sayWind(kind, h.great ? 1.5 : 1.1, null, h.by === 'left' ? 1.1 : 1); if (h.by === 'both') sayWind(kind, .9, null, 1.16, .07); }
