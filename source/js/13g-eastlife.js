// ---------- Living things of the east country ----------
// Two herds of deer that are always somewhere ahead, rabbits, birds in the grass and in the sky, butterflies over the
// flowers by day and fireflies by the water at night. Each player sees their own: nothing here is sent to friends.
// Only what is near the player lives; when it falls behind it is quietly set down again further on.
const wildSpot = (x, z, far) => { for (let i = 0; i < 24; i++) { const a = Math.random() * TURN, r = Math.sqrt(Math.random()) * far, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (eastFree(X, Z, 1)) return [X, Z]; } return [x, z]; };
function wildWay(d, way) {                             // a frightened deer keeps off the towns, the water and the borders
  for (const turn of [0, .7, -.7, 1.4, -1.4, 2.2, -2.2]) { const a = way + turn, x = d.x + Math.sin(a) * 8, z = d.z + Math.cos(a) * 8; if (inEast(x, z, 4) && x > 192 - (z < -331 ? 999 : 0) && riverGap(x, z) > 1 && !siteAt(x, z, 2) && !blocksAt(x, z).length) return a; } return way + Math.PI;
}
// ----- Deer: more of the herds in 13b-deer.js, hunted in the same way -----
const HERDS = [[222, -120], [330, -165], [345, -48], [432, -285], [540, 5], [545, -262], [612, 34], [640, -110], [700, -190], [790, -262], [840, -330], [800, -455], [715, -420], [600, -445], [530, -400], [400, -480], [268, -480], [165, -385], [40, -405], [-60, -430], [-205, -460], [30, -520], [735, 120], [835, 170], [838, -90], [400, 270], [265, 285], [530, 280], [232, 110], [690, 285]].filter(h => inEast(...h, 4));
const herds = [['stag', 'doe', 'doe', 'doe', 'fawn'], ['stag', 'doe', 'doe', 'fawn']].map((kinds, i) => ({ at: i * 2, wait: i, deer: kinds.map(kind => { const [x, z] = HERDS[i * 2], d = Object.assign(makeDeer(kind), { walk4: true, wild: true, kind, home: [x, z], x: x + Math.random() * 6 - 3, z: z + Math.random() * 6 - 3, heading: Math.random() * TURN, speed: 0, phase: Math.random() * 6, act: 'graze', until: 2 + Math.random() * 7, tx: x, tz: z, scare: 0, down: 0, up: 0, y: 0 }); d.group.visible = false; deer.push(d); return d; }) }));
function moveHerds(dt) {
  const p = player.position;
  for (const h of herds) {
    if ((h.wait -= dt) > 0) continue; h.wait = 1.5; if (h.deer.some(d => Math.hypot(d.x - p.x, d.z - p.z) < 165 || d.felled && !d.away2)) continue;
    let best = -1, least = 260; HERDS.forEach(([x, z], i) => { const q = Math.hypot(x - p.x, z - p.z); if (q > 128 && q < least && !herds.some(o => o !== h && o.at === i)) { least = q; best = i; } });
    if (best < 0 || best === h.at && Math.hypot(h.deer[0].x - HERDS[best][0], h.deer[0].z - HERDS[best][1]) < 30) continue; h.at = best;
    for (const d of h.deer) { d.home = [...HERDS[best]]; if (d.away2) continue; [d.x, d.z] = wildSpot(...HERDS[best], 9); d.tx = d.x; d.tz = d.z; d.scare = d.speed = 0; d.act = 'graze'; }
  }
}
// ----- Rabbits -----
const RABBITS = 9, rabbits = Array.from({ length: RABBITS }, () => ({ x: 1e6, z: 0, heading: 0, act: 'gone', t: Math.random() * 3, hop: 0, size: 0, tone: Math.random() }));
const rabbitMesh = (() => {
  const fur = (a, b) => (x, y, z) => tint(a, .82 + .3 * Math.abs(Math.sin(x * 61 + z * 47) * Math.sin(y * 53))).lerp(new THREE.Color(b), smooth(.075 - y, 0, .05) * .7);
  const g = merge([paint(new THREE.SphereGeometry(1, 8, 6).scale(.085, .095, .15).translate(0, .11, -.03), fur(0x8a6f52, 0xd8c8ae)), paint(new THREE.SphereGeometry(1, 7, 5).scale(.055, .06, .078).translate(0, .2, .125), fur(0x8a6f52, 0x8a6f52)), paint(new THREE.SphereGeometry(.04, 6, 4).translate(0, .12, -.185), 0xf4eee2),
    ...[-1, 1].flatMap(s => [paint(new THREE.SphereGeometry(1, 5, 4).scale(.017, .075, .012).rotateX(-.35).rotateZ(-s * .14).translate(s * .026, .305, .08), 0x9a7d5e), paint(new THREE.SphereGeometry(.011, 5, 3).translate(s * .046, .212, .15), 0x120c09), paint(new THREE.SphereGeometry(1, 5, 4).scale(.03, .05, .065).translate(s * .07, .05, -.09), 0x7c6248)])]);
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), RABBITS); m.layers.set(1); m.frustumCulled = false; m.castShadow = true; m.visible = false; for (let i = 0; i < RABBITS; i++) m.setColorAt(i, new THREE.Color().setScalar(.8 + .45 * rabbits[i].tone)); scene.add(m); return m;
})();
function hopAbout(dt) {
  const p = player.position; let any = false;
  rabbits.forEach((r, i) => {
    const d = Math.hypot(r.x - p.x, r.z - p.z); r.t -= dt;
    if (r.act === 'gone') { r.size = 0; if (r.t < 0) { r.t = .6; const a = Math.random() * TURN, q = 24 + Math.random() * 20, x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q; if (eastFree(x, z, 1) && greatWood(x, z) < .4 && !treeWithin(x, z, 1)) { r.x = x; r.z = z; r.act = 'sit'; r.t = 2 + Math.random() * 4; r.heading = Math.random() * TURN; } } }
    else {
      any = true; if (d > 62) { r.act = 'gone'; r.t = Math.random(); }
      const scared = d < (player.position.y > .5 ? 3 : mine.speed > 3 ? 9 : 5); if (scared && r.act !== 'run' && r.act !== 'hide') { r.act = 'run'; r.t = 1.6 + Math.random() * 1.2; r.away = Math.atan2(r.x - p.x, r.z - p.z) + (Math.random() - .5) * 1.2; }
      if (r.act === 'run') { r.heading += clamp(angleGap(r.away + Math.sin(r.t * 5 + i) * .9, r.heading), -dt * 11, dt * 11); if (r.t < 0) { r.act = 'hide'; r.t = .35; } }
      else if (r.act === 'hide') { if (r.t < 0) { r.act = 'gone'; r.t = 5 + Math.random() * 8; } }      // down into its hole
      else if (r.t < 0) { r.act = r.act === 'sit' && Math.random() < .6 ? 'hop' : 'sit'; r.t = r.act === 'hop' ? .3 + Math.floor(Math.random() * 3) * .42 : 1.2 + Math.random() * 5; if (r.act === 'hop') r.heading += (Math.random() - .5) * 2; }
      const speed = r.act === 'run' ? 7.2 : r.act === 'hop' ? 1.5 : 0; if (speed) { const x = r.x + Math.sin(r.heading) * speed * dt, z = r.z + Math.cos(r.heading) * speed * dt; if (riverGap(x, z) > .4 && !blocksAt(x, z).some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) { r.x = x; r.z = z; } else r.away = r.heading += 2; r.hop += dt * (r.act === 'run' ? 15 : 7.5); } else r.hop = 0;
      r.size += ((r.act === 'hide' ? 0 : 1) - r.size) * Math.min(1, dt * (r.act === 'hide' ? 14 : 5));
    }
    const up = Math.abs(Math.sin(r.hop)), alert = r.act === 'sit' && d < 14 ? -.38 : r.act === 'sit' ? .1 + Math.max(0, Math.sin(r.t * 4 + i)) * .16 : -Math.cos(r.hop) * .3;
    peg4.position.set(r.x, up * (r.act === 'run' ? .2 : .1), r.z); peg4.rotation.set(alert, r.heading, 0, 'YXZ'); peg4.scale.set(1, 1, 1 + up * .22).multiplyScalar(Math.max(.001, r.size) * (1.05 + r.tone * .25)); peg4.updateMatrix(); rabbitMesh.setMatrixAt(i, peg4.matrix); peg4.rotation.order = 'XYZ';
  });
  rabbitMesh.visible = any; if (any) rabbitMesh.instanceMatrix.needsUpdate = true;
}
// ----- Birds: one shape, whose wings beat on the graphics card -----
const FLOCK4 = 13, ROOKS = 9, KITES = 3, BIRDS = FLOCK4 + ROOKS + KITES, birds4 = Array.from({ length: BIRDS }, (_, i) => ({ kind: i < FLOCK4 ? 0 : i < FLOCK4 + ROOKS ? 1 : 2, x: 1e6, y: 0, z: 0, vx: 0, vy: 0, vz: 0, k: Math.random(), way: 0 }));
const flockAt = { state: 'none', t: 2, x: 0, z: 0, way: 0 }, rooksAt = { x: 1e6, z: 0, way: 0, wait: 6 }, kitesAt = { x: 1e6, z: 0 };
const birdBeat = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 3), 3).setUsage(THREE.DynamicDrawUsage);      // where in its beat, how quick, how deep
const birdMesh = (() => {
  const tri = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return paint(g, c); }, body = new THREE.OctahedronGeometry(1, 1).scale(.05, .045, .16); body.deleteAttribute('uv');
  const parts = [paint(body, (x, y) => new THREE.Color(y < -.01 ? 0xc9b99a : 0x6f5a44)), tri([-.03, 0, -.12, .03, 0, -.12, .06, 0, -.27, -.03, 0, -.12, .06, 0, -.27, -.06, 0, -.27], 0x4a3a2c), tri([-.012, 0, .15, .012, 0, .15, 0, -.01, .2], 0xc99a3a)];
  for (const s of [-1, 1]) parts.push(tri([0, .02, .08, 0, .02, -.08, s * .2, .02, .09, s * .2, .02, .09, 0, .02, -.08, s * .2, .02, -.07], 0x5d4a38), tri([s * .2, .02, .09, s * .2, .02, -.07, s * .42, .02, -.05], 0x3a2d22));
  const g = merge(parts); g.setAttribute('aBeat', birdBeat); const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => { s.uniforms.uTime = wind; s.vertexShader = 'attribute vec3 aBeat; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat span = abs(position.x) * step(.021, position.y + abs(position.x) * .01); { float beat = sin(uTime * aBeat.y + aBeat.x); transformed.y += beat * aBeat.z * span * 1.5 + abs(aBeat.z) * .1 * span; transformed.x *= aBeat.z < .001 ? .22 : 1.0; }'); }; mat.customProgramCacheKey = () => 'bird';
  const m = new THREE.InstancedMesh(g, mat, BIRDS); m.layers.set(1); m.frustumCulled = false; m.visible = false; birds4.forEach((b, i) => m.setColorAt(i, new THREE.Color(b.kind === 1 ? 0x35353c : b.kind === 2 ? 0xc08a5c : 0xffffff).multiplyScalar(b.kind ? 1 : .8 + .5 * b.k))); scene.add(m); return m;
})();
function flyBirds(dt, time) {
  const p = player.position, F = flockAt, dayTime = day.dark < .5; F.t -= dt;
  if (F.state === 'none' && F.t < 0) {                 // settle in the grass, rather ahead of the player
    F.t = 1; const a = mine.heading + (Math.random() - .5) * 2.4, q = 26 + Math.random() * 18, x = p.x + Math.sin(a) * q, z = p.z + Math.cos(a) * q;
    if (dayTime && eastFree(x, z, 3) && greatWood(x, z) < .2) { F.x = x; F.z = z; F.state = 'sit'; F.t = 60; for (const b of birds4) if (b.kind === 0) { const a = b.k * 40, r = Math.sqrt(b.k) * 3.2; b.x = x + Math.cos(a) * r; b.z = z + Math.sin(a) * r; b.y = .1; b.way = a * 3; } }
  } else if (F.state === 'sit') {
    const d = Math.hypot(F.x - p.x, F.z - p.z); if (d > 70 || !dayTime) { F.state = 'none'; F.t = 1; }
    else if (d < (mine.speed > 3 ? 11 : 7.5)) { F.state = 'fly'; F.t = 9; F.way = Math.atan2(F.x - p.x, F.z - p.z) + (Math.random() - .5); for (const b of birds4) if (b.kind === 0) { b.wait = b.k * .5; const a = F.way + (b.k * 7 % 1 - .5) * 1.5; b.vx = Math.sin(a) * (4 + b.k * 3); b.vz = Math.cos(a) * (4 + b.k * 3); b.vy = 4 + (b.k * 13 % 1) * 2.4; } peal('cloth', .5, 1.9); peal('cloth', .35, 2.3, .16); peal('cloth', .25, 2.1, .33); }
  } else if (F.state === 'fly' && F.t < 0) { F.state = 'none'; F.t = 5 + Math.random() * 14; }
  const R = rooksAt; if ((R.wait -= dt) < 0) { R.wait = 46 + Math.random() * 40; const a = Math.random() * TURN, side = (Math.random() - .5) * 90; R.way = a + Math.PI; R.x = p.x + Math.sin(a) * 210 + Math.cos(a) * side; R.z = p.z + Math.cos(a) * 210 - Math.sin(a) * side; R.go = dayTime; } R.x += Math.sin(R.way) * 9.5 * dt; R.z += Math.cos(R.way) * 9.5 * dt; const rooks = R.go && Math.hypot(R.x - p.x, R.z - p.z) < 230;
  const K = kitesAt; if (Math.hypot(K.x - p.x, K.z - p.z) > 210) { const a = Math.random() * TURN; K.x = p.x + Math.sin(a) * 120; K.z = p.z + Math.cos(a) * 120; }
  birds4.forEach((b, i) => {
    let size = 1, beat = 0, quick = 24, bank = 0, nod = 0;
    if (b.kind === 0) {
      if (F.state === 'none') size = 0; else if (F.state === 'sit') { b.y = .06 + Math.max(0, Math.sin(time * 5 + b.k * 30) - .8) * .3; nod = Math.max(0, Math.sin(time * 6 + b.k * 50)) * .7; }
      else if ((b.wait -= dt) > 0) { /* not yet off the ground */ } else { b.vy += (Math.sin(time * 1.7 + b.k * 20) * 1.2 + (9 + b.k * 5 - b.y) * .22 - b.vy) * dt * 1.4; const a = Math.atan2(b.vx, b.vz) + dt * .5 * Math.sin(F.way * 9 + time * .4), v = Math.min(11, Math.hypot(b.vx, b.vz) + dt * 4); b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.way = a; beat = 1; size = Math.min(1, F.t * .8); }
      size *= .8;
    } else if (b.kind === 1) { if (!rooks) size = 0; else { const n = i - FLOCK4, row = Math.ceil(n / 2), s = n % 2 ? 1 : -1, w = Math.sin(time * .7 + b.k * 9); size = 1.9; b.x = R.x - Math.sin(R.way) * row * 3.4 + Math.cos(R.way) * s * row * (2.6 + w * .3); b.z = R.z - Math.cos(R.way) * row * 3.4 - Math.sin(R.way) * s * row * (2.6 + w * .3); b.y = 21 + w * .9 + row * .5; b.way = R.way; beat = .75 + .2 * w; quick = 8; } }
    else { if (!dayTime) size = 0; else { const n = i - FLOCK4 - ROOKS, a = time * (.17 + n * .02) + n * 2.2, r = 17 + n * 8; size = 3.4; b.x = K.x + Math.cos(a) * r; b.z = K.z + Math.sin(a) * r; b.y = 30 + n * 6 + Math.sin(time * .1 + n) * 4; b.way = -a; bank = -.4; beat = .1 + .55 * smooth(Math.sin(time * .33 + n * 2), .8, .95); quick = 7; } }
    peg4.position.set(b.x, b.y, b.z); peg4.rotation.set(nod, b.way, bank, 'YXZ'); peg4.scale.setScalar(Math.max(.0001, size)); peg4.updateMatrix(); birdMesh.setMatrixAt(i, peg4.matrix); peg4.rotation.order = 'XYZ'; birdBeat.setXYZ(i, b.k * 60, quick, beat);
  });
  birdMesh.visible = true; birdMesh.instanceMatrix.needsUpdate = birdBeat.needsUpdate = true;
}
// ----- Butterflies and fireflies: they live on the graphics card alone, in a square that repeats round the player -----
const flitLook = { value: new THREE.Vector2(0, 0) };   // how much day, how much night
const flit = (() => {
  const make = (n, square, geo, vertex, fragment, more) => {
    const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index); g.instanceCount = n;
    g.setAttribute('seat', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => Math.random()), 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...HILLS, uTime: wind, uPlayer: playerPos, uLight: daylight, uDay: flitLook, tLay: { value: lay4 } }, ...more,
      vertexShader: `#include <hills>\nattribute vec4 seat; uniform float uTime; uniform vec3 uPlayer; uniform vec2 uDay; uniform sampler2D tLay; varying vec3 vC; varying vec2 vP; void main(){ const float Q = ${square}.0; vec2 foot = (seat.xy + floor(uPlayer.xz / Q - seat.xy + .5)) * Q; vec4 lay = textureLod(tLay, foot / ${WIDE4}.0, 0.0); float t = uTime + seat.z * 90.0, edge = 1.0 - smoothstep(Q * .38, Q * .5, max(abs(foot.x - uPlayer.x), abs(foot.y - uPlayer.z))); vec3 w; ${vertex} w.y += hillAt(w).x; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform float uTime; uniform vec3 uLight; varying vec3 vC; varying vec2 vP; void main(){ ${fragment} #include <colorspace_fragment>\n}`.replace('#include <colorspace', '\n#include <colorspace') })); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  };
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .05, 0, 0, -.05, 1, 0, .09, 1, 0, .09, 0, 0, -.05, .8, 0, -.09, 0, 0, .05, -1, 0, .09, 0, 0, -.05, -1, 0, .09, -.8, 0, -.09, 0, 0, -.05], 3));
  const butterflies = make(64, 46, wing, `float on = step(.24 + seat.w * .3, lay.b) * edge * uDay.x, a = t * .5 + sin(t * .9) * 2.0 + sin(t * .37) * 3.0, fold = abs(sin(t * 11.0)) * 1.35 * (.4 + .6 * step(-.3, sin(t * .8))); vec3 q = position; q = vec3(sign(q.x) * abs(q.x) * .075 * cos(fold), abs(q.x) * .075 * sin(fold), q.z) * on * 1.25;
      w = vec3(foot.x + sin(t * .43) * 1.7 + sin(t * 1.3) * .5, .5 + .28 * sin(t * .7) + .12 * sin(t * 3.1), foot.y + cos(t * .37) * 1.7 + cos(t * 1.1) * .5) + vec3(q.x * cos(a) + q.z * sin(a), q.y, q.z * cos(a) - q.x * sin(a)); float c = fract(seat.w * 7.3); vC = c < .35 ? vec3(.95, .93, .86) : c < .6 ? vec3(.95, .78, .16) : c < .8 ? vec3(.92, .38, .07) : vec3(.28, .47, .92); if (abs(position.x) > .9) vC *= c < .35 ? .8 : .45; vP = vec2(0.0);`, 'gl_FragColor = vec4(vC * uLight, .7);', {});
  butterflies.layers.set(1);
  const fireflies = make(190, 44, new THREE.PlaneGeometry(1, 1), `float on = step(.2 + seat.w * .3, lay.a) * edge * uDay.y, blink = pow(max(0.0, sin(t * (.9 + seat.w * .5))), 2.0); w = vec3(foot.x + sin(t * .31) * 1.6 + sin(t * .83) * .5, .75 + .5 * sin(t * .43) + .2 * sin(t * 1.1), foot.y + cos(t * .27) * 1.6 + cos(t * .71) * .5);
      float s = .46 * on * blink * max(1.0, distance(w, cameraPosition) * .05); w += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * s; vP = position.xy * 2.0; vC = mix(vec3(.62, 1.0, .18), vec3(1.0, .85, .25), seat.w) * blink;`, 'float r = length(vP); if (r > 1.0) discard; float k = r < .16 ? 1.0 : pow(1.0 - r, 3.0) * .4; gl_FragColor = vec4(vC * k, 1.0);', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  fireflies.renderOrder = 12; return { butterflies, fireflies };
})();
// ----- Each frame -----
function updateWilds(dt, time) {
  updateMeadow(); const on = wilds.on && !doomsday.ruined; flitLook.value.set(1 - smooth(day.dark, .1, .4), smooth(day.dark, .45, .85));
  flit.butterflies.visible = on && flitLook.value.x > .02; flit.fireflies.visible = on && flitLook.value.y > .02; if (!on) { rabbitMesh.visible = birdMesh.visible = false; return; }
  moveHerds(dt); hopAbout(dt); flyBirds(dt, time);
}
