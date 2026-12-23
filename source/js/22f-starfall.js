// ---------- Far above ----------
// What the Star-caller calls: a short look at Britain from space and at the thing that hangs there, before the light
// comes down. In full the first time, a glimpse after that; any key or a tap skips it. The photograph of Britain is NASA's.
const BRITAIN = 'data:image/jpeg;base64,/*BRITAIN*/';
const FULL = 4.1, GLIMPSE = 1.15;                      // seconds; the glimpse is the end of the full one
function showVision(then) {
  armoury.vision ||= buildVision(); vision.full = !vision.seen; Object.assign(vision, { on: true, t: vision.full ? 0 : FULL - GLIMPSE, then, rang: 0 }); vision.seen = true;
  document.body.classList.add('vision'); $('cut').classList.toggle('full', vision.full); keys.clear(); peal('wind', .5, .35);
}
function endVision() {
  if (!vision.on) return; vision.on = false; document.body.classList.remove('vision'); armoury.vision.rest(); const then = vision.then; vision.then = null; last = performance.now(); then?.();
}
function watchVision(dt) {                             // called from the frame loop with real time, for the world may be standing still
  vision.t += dt; const t = vision.t, cue = (n, at, fn) => { if (vision.rang < n && t >= at) { vision.rang = n; fn(); } };
  cue(1, .15, () => vision.full && peal('ring', .16, .33)); cue(2, 1.5, () => vision.full && [0, 1, 2, 3, 4].forEach(i => peal('ring', .12, .5 * 1.19 ** i, i * .24))); cue(3, 3.05, () => { peal('ring', .3, 2.6); peal('swing', .6, .3); }); cue(4, 3.28, () => { peal('heavy', .9, .3); peal('wind', 1, .7); });
  if (t >= FULL) endVision();
}
$('cut').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); endVision(); });

function buildVision() {
  const space = new THREE.Scene(), eye = new THREE.PerspectiveCamera(42, 1, .02, 900), R = 100, W = 15.7, H = 19.2; space.background = new THREE.Color(0x010207);
  const sunny = V(-.62, .5, .42).normalize(), ground = (u, v, up = 0) => { const x = (u - .5) * W / R, z = -(v - .5) * H / R; return V(Math.sin(x), Math.cos(x) * Math.cos(z), Math.sin(z)).normalize().multiplyScalar(R + up); };
  const target = ground(.7, .33), up = target.clone().normalize(), tick = { value: 0 }, struck = { value: 0 }, photo = new THREE.TextureLoader().load(BRITAIN); photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 8;
  // ----- The earth: the photograph laid on a globe, and past its edges a painted sea with the same weather -----
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 200, 140, 0, Math.PI * 2, 0, 1.2), new THREE.ShaderMaterial({
    uniforms: { tMap: { value: photo }, uSun: { value: sunny }, uT: tick, uHit: { value: target }, uStruck: struck },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tMap; uniform vec3 uSun, uHit; uniform float uT, uStruck; varying vec3 p; ${NOISE}
      float fbm(vec2 q){ float s = 0.0, a = .5; for (int i = 0; i < 6; i++) { s += a * noise(q); q = q * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
      void main(){ vec3 n = normalize(p), v = normalize(cameraPosition - p); vec2 q = vec2(asin(n.x) * ${(R / W).toFixed(3)} + .5, -asin(n.z) * ${(R / H).toFixed(3)} + .5);
        vec2 e = smoothstep(vec2(0.0), vec2(.2), q) * smoothstep(vec2(0.0), vec2(.2), 1.0 - q); float on = e.x * e.y; vec2 s = q * 5.0; s += vec2(fbm(s * .7), fbm(s * .7 + 5.0)) * 1.8;
        float veil = smoothstep(.5, .82, fbm(s * 1.3 + uT * .012)); vec3 sea = mix(vec3(.006, .017, .045), vec3(.016, .045, .08), fbm(q * 9.0)); vec3 c = mix(sea, vec3(.62, .66, .7), veil * .85);
        vec3 land = texture2D(tMap, clamp(q, .002, .998)).rgb; land = pow(land, vec3(.92)) * 1.45; c = mix(c, land, on);
        float lit = dot(n, uSun); c *= .34 + 1.25 * smoothstep(-.1, .8, lit); float rim = pow(1.0 - max(dot(n, v), 0.0), 3.2); c = mix(c, vec3(.22, .48, .95), clamp(rim * 1.15, 0.0, .92));
        float d = distance(p, uHit); if (uStruck > 0.0) { float w = uStruck * 5.5, ring = exp(-pow((d - w) * 2.6, 2.0)) * exp(-uStruck * 1.8); c += vec3(.75, .88, 1.2) * ring * (.35 + veil + fbm(q * 40.0)); c += vec3(1.5, 1.35, 1.2) * exp(-d * d * (5.0 - 3.6 * min(uStruck, 1.0))) * 3.2 + vec3(.4, .6, 1.4) * exp(-d * 1.1) * .8; }
        gl_FragColor = vec4(c, 1.0); }` }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.028, 120, 80), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSun: { value: sunny } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uSun; varying vec3 p; void main(){ vec3 v = normalize(p - cameraPosition); float b = length(cross(cameraPosition, v)); float k = exp(-max(0.0, b - ${R}.0) * 1.7) * smoothstep(${(R * 1.028).toFixed(1)}, ${(R * 1.01).toFixed(1)}, b); gl_FragColor = vec4(vec3(.16, .42, 1.0) * k * 1.5, 1.0); }` }));
  space.add(globe, air);
  { const pos = [], col = [], s = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(9); for (let i = 0; i < 2600; i++) { const band = i % 3 === 0, a = s() * 6.283, y = band ? (s() - .5) * .3 : s() * 2 - 1, r = Math.sqrt(1 - y * y), q = V(Math.cos(a) * r, y, Math.sin(a) * r).applyAxisAngle(V(1, 0, .4).normalize(), band ? 1.1 : 0).multiplyScalar(600), k = Math.pow(s(), 5) * 1.4 + (band ? .08 : .14), w = s(); pos.push(q.x, q.y, q.z); col.push(k * (.8 + w * .3), k * .92, k * (1.2 - w * .3)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); space.add(new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size: 2.1, sizeAttenuation: false }))); }
  const day2 = new THREE.DirectionalLight(0xfff2dd, 3.4), fill = new THREE.HemisphereLight(0x24304c, 0x6a90c8, 1.5), spark = new THREE.PointLight(0x9cc4ff, 0, 6, 1.6); day2.position.copy(sunny); space.add(day2, fill, spark);

  // ----- The Star itself: a great brass engine, made like an astrolabe -----
  const star = new THREE.Group(), brass = new THREE.MeshPhongMaterial({ color: 0xc08a35, specular: 0xffe2a0, shininess: 46 }), black = new THREE.MeshPhongMaterial({ color: 0x24262e, specular: 0x9aa6c0, shininess: 60 }), steel = new THREE.MeshPhongMaterial({ color: 0x8e97a6, specular: 0xffffff, shininess: 90 });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const engraved = tex(256, 128, (g, w, h) => { g.fillStyle = '#d9a03e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '60,30,5' : '255,230,160'},.07)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 12, 1); } g.strokeStyle = '#6a4210'; g.lineWidth = 2; for (const y of [8, 14, h - 14, h - 8]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, x % 32 ? 20 : 27); g.stroke(); } for (let k = 0; k < 4; k++) { g.save(); g.translate(k * 64 + 32, h / 2 + 4); g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(4, -9); g.lineTo(0, -20); g.lineTo(-4, -9); g.closePath(); g.stroke(); } g.restore(); } });
  const cells = tex(256, 128, (g, w, h) => { g.fillStyle = '#b07f2c'; g.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) { const l = g.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32); l.addColorStop(0, '#16285e'); l.addColorStop(.5, '#0a1434'); l.addColorStop(1, '#22408a'); g.fillStyle = l; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); g.fillStyle = 'rgba(190,210,255,.35)'; for (let i = 1; i < 4; i++) g.fillRect(x * 32 + 2, y * 32 + i * 8, 28, 1); } });
  const cross = tex(128, 128, (g, w) => { g.fillStyle = '#f0ead8'; g.fillRect(0, 0, w, w); g.fillStyle = '#b01c1c'; g.fillRect(0, 52, w, 24); g.fillRect(52, 0, 24, w); g.strokeStyle = '#c9993f'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, w - 6); });
  const put = (geo, mat, x = 0, y = 0, z = 0, to = star) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; }, cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
  const body = new THREE.MeshPhongMaterial({ map: engraved, specular: 0xffdf9a, shininess: 50 }); put(cyl(.3, .3, .62, 12), body, 0, .28); put(cyl(.33, .33, .05, 24), black, 0, .6); put(cyl(.33, .33, .05, 24), black, 0, -.04); put(new THREE.SphereGeometry(.3, 24, 12, 0, 6.3, 0, Math.PI / 2).scale(1, .55, 1), brass, 0, .62); put(cyl(.02, .02, .4, 8), steel, 0, .95); put(new THREE.OctahedronGeometry(.055, 0).scale(1, 1.5, 1), brass, 0, 1.18);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; put(new THREE.SphereGeometry(.018, 8, 6), steel, Math.cos(a) * .33, .6, Math.sin(a) * .33); put(cyl(.012, .012, .62, 6), brass, Math.cos(a + .26) * .3, .28, Math.sin(a + .26) * .3); }
  for (const [s, x] of [[1, 0], [-1, 0]]) { const p = put(new THREE.PlaneGeometry(.26, .26), new THREE.MeshPhongMaterial({ map: cross, side: THREE.DoubleSide, shininess: 20 }), 0, .3, s * .312); p.rotation.y = s > 0 ? 0 : Math.PI; }
  // Rings that turn about it, marked with degrees.
  const hoops = [[.62, .022], [.7, .018]].map(([r, t], i) => { const g = new THREE.Group(); g.position.y = .28; star.add(g); put(new THREE.TorusGeometry(r, t, 8, 72), i ? steel : brass, 0, 0, 0, g); for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283, m = put(new THREE.BoxGeometry(.012, k % 3 ? .05 : .09, .03), black, Math.cos(a) * r, Math.sin(a) * r, 0, g); m.rotation.z = a - Math.PI / 2; } return g; });
  // Four wings, each folded in three.
  const wings = [0, 1, 2, 3].map(i => { const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2 + Math.PI / 4; arm.position.y = .28; star.add(arm); put(cyl(.02, .02, .42, 8).rotateZ(Math.PI / 2), steel, .5, 0, 0, arm); let to = arm, x = .72; const mat = new THREE.MeshPhongMaterial({ map: cells, side: THREE.DoubleSide, specular: 0x2c3c66, shininess: 60 });
    return [0, 1, 2].map(k => { const hinge = new THREE.Group(); hinge.position.x = x; to.add(hinge); put(new THREE.BoxGeometry(.68, .015, .5), mat, .35, 0, 0, hinge); put(cyl(.016, .016, .54, 6).rotateX(Math.PI / 2), brass, 0, 0, 0, hinge); to = hinge; x = .7; return hinge; }); });
  // The eye it looks down through: narrowing rings, iron petals, and the crystal.
  const barrel = [0, 1, 2, 3, 4].map(i => { const m = put(new THREE.TorusGeometry(.25 - i * .028, .028, 10, 40).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xc08a35, specular: 0xffe2a0, shininess: 46, emissive: 0x6aa8ff, emissiveIntensity: 0 }), 0, -.16 - i * .15); return m; }); put(cyl(.2, .1, .72, 16, 1), black, 0, -.42); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const m = put(cyl(.013, .013, .78, 6), steel, Math.cos(a) * .2, -.44, Math.sin(a) * .2); m.rotation.set(Math.sin(a) * -.13, 0, Math.cos(a) * -.13); }
  const petals = Array.from({ length: 8 }, (_, i) => { const h = new THREE.Group(); h.position.y = -.82; h.rotation.y = i / 8 * 6.283; star.add(h); const q = new THREE.Group(); q.position.x = .125; h.add(q); const s = new THREE.Shape(); s.moveTo(-.05, 0); s.quadraticCurveTo(-.075, -.17, 0, -.32); s.quadraticCurveTo(.075, -.17, .05, 0); const m = put(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }).rotateY(Math.PI / 2), i % 2 ? brass : steel, 0, 0, 0, q); m.material.side = THREE.DoubleSide; return q; });
  const gem = put(new THREE.IcosahedronGeometry(.085, 0).scale(1, 1.35, 1), new THREE.MeshBasicMaterial({ color: 0x9cc4ff }), 0, -.9), soft = tex(128, 128, (g, w) => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, '#fff'); l.addColorStop(.18, 'rgba(190,215,255,.75)'); l.addColorStop(.5, 'rgba(90,140,255,.18)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, w, w); });
  const sprite = (size, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); s.material.color.setScalar(k); star.add(s); return s; }, bloom = sprite(1, 0); bloom.position.y = -.95;
  const motesIn = Array.from({ length: 46 }, (_, i) => { const s = sprite(.05, 1); s.way = V(Math.sin(i * 2.4) * (.6 + i % 5 * .16), -.2 - (i * .37 % 1) * 1.5, Math.cos(i * 2.4) * (.6 + i % 5 * .16)); s.from = i * .618 % 1; return s; });
  star.position.copy(target).addScaledVector(up, 8.5); star.quaternion.setFromUnitVectors(UP, up); space.add(star);
  // The shaft of light from the crystal to the ground, seen from above.
  const beamK = { value: 0 }, reachK = { value: 0 }, shaft = new THREE.Group(), length = 7.6; shaft.position.copy(star.position); shaft.quaternion.copy(star.quaternion); space.add(shaft);
  for (const [w, col, p] of [[.045, '3.4,3.5,3.6', 1], [.13, '.7,1.1,2.4', 2], [.36, '.12,.22,.8', 3]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 2.3, length, 24, 1, true).translate(0, -length / 2 - .9, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: beamK, uReach: reachK, uT: tick }, vertexShader: 'varying vec2 vS; varying vec3 n, w; void main(){ vS = uv; n = mat3(modelMatrix) * normal; w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK, uReach, uT; varying vec2 vS; varying vec3 n, w; ${NOISE} void main(){ if (1.0 - vS.y > uReach) discard; float e = abs(dot(normalize(n), normalize(cameraPosition - w))); float s = noise(vec2(vS.x * 20.0, vS.y * 14.0 + uT * 34.0)); gl_FragColor = vec4(vec3(${col}) * pow(e, ${p}.0) * uK * (.75 + .5 * s), 1.0); }` })); m.frustumCulled = false; shaft.add(m); }

  // ----- The picture: drawn with smooth edges, then with a soft glow round everything bright -----
  let film = null; const show = new THREE.Scene(), lens = new THREE.ShaderMaterial({ uniforms: { tPic: { value: null }, uWhite: { value: 0 }, uShade: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tPic; uniform float uWhite, uShade; varying vec2 u; void main(){ vec3 c = texture2D(tPic, u).rgb, b = textureLod(tPic, u, 3.0).rgb * .5 + textureLod(tPic, u, 4.5).rgb + textureLod(tPic, u, 6.0).rgb; c += max(b / 2.5 - .42, 0.0) * 1.1; float r = length((u - .5) * vec2(1.15, 1.0)); c *= 1.0 - smoothstep(.35, .85, r) * .6; c = c / (1.0 + max(0.0, max(c.r, max(c.g, c.b)) - .85) * .45); c = mix(c, vec3(1.0, .99, .97), uWhite) * uShade; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` });
  show.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens));
  const size = new THREE.Vector2(), side = V(1, 0, 0), north = V(0, 0, -1).addScaledVector(up, up.z).normalize(); side.copy(north).cross(up).normalize();
  const from = (o, r, u, n) => o.copy(star.position).addScaledVector(side, r).addScaledVector(up, u).addScaledVector(north, n), a = V(0, 0, 0), b = V(0, 0, 0), look = V(0, 0, 0), look2 = V(0, 0, 0);
  function pose(t) {                                   // three shots: the whole island; the eye opening; the light going down
    const open = smooth(t, .35, 1.75), iris = smooth(t, 1.5, 2.25), charge = smooth(t, 1.7, 3.0), fire = t >= 3.05 ? Math.min(1, (t - 3.05) / .2) : 0; tick.value = t;
    wings.forEach((w, i) => { const k = smooth(open, i * .1, .62 + i * .1); w[0].rotation.z = (1 - k) * 1.45; w[1].rotation.z = (1 - k) * -2.9; w[2].rotation.z = (1 - k) * 2.9; }); petals.forEach((q, i) => { q.rotation.z = -.42 + iris * 1.75 + Math.sin(i) * .03; }); hoops[0].rotation.set(t * .7 + .6, t * .9, 0); hoops[1].rotation.set(-t * .5, .5 + t * 1.6, .7);
    const beat = .85 + .15 * Math.sin(t * 60), hot = charge * (1 - fire * .3); gem.material.color.setRGB(.25 + hot * 2.2, .4 + hot * 2.4, .7 + hot * 2.8); gem.rotation.y = t * 3; bloom.scale.setScalar(.25 + hot * 1.5 * beat + fire * 1.8); bloom.material.color.setScalar(hot * beat * 1.1); spark.position.copy(star.position).addScaledVector(up, -1.05); spark.intensity = hot * 16 * beat; barrel.forEach((m, i) => { m.material.emissiveIntensity = 2.6 * smooth(charge, i * .17, i * .17 + .2) * beat; });
    motesIn.forEach(s => { const k = (t * 1.5 + s.from) % 1, on = t > 1.65 && t < 3.05 ? 1 : 0; s.position.copy(s.way).multiplyScalar((1 - k) ** 1.5 * 1.6); s.position.y = -.95 + (s.way.y + .95) * (1 - k) ** 1.5; s.material.color.setScalar(on * k * charge * 1.6); s.scale.setScalar(.03 + .05 * k); });
    beamK.value = fire ? 1.25 * beat : 0; reachK.value = fire; struck.value = t > 3.22 ? t - 3.22 : 0;
    if (t < 1.75) { const k = t / 1.75; from(a, -2.6 + k * 1.5, 6.6 - k * 1.9, -6.6 + k * 1.5); from(look, -.9 + k * .5, -4.7 + k * 1.3, .1 + k * .5); eye.fov = 56 - k * 5; eye.up.copy(up); }
    else if (t < 3.05) { const k = (t - 1.75) / 1.3; from(a, 1.3 - k * .75, .18 - k * .1, -2.0 + k * .4); from(look, .05, -.74 - k * .1, .05); eye.fov = 44 - k * 6; eye.up.copy(up); a.addScaledVector(side, Math.sin(t * 50) * .004 * charge); }
    else { const k = Math.min(1, (t - 3.05) / 1.05), g = k * k; from(a, .16 - g * .1, 1.5 - g * 3.4, -1.75 + g * .7); from(look, 0, -8.5, .1); from(look2, .12, -2.4, .25); look.lerpVectors(look2, look, smooth(k, 0, .4)); eye.fov = 58 - k * 12; eye.up.copy(north); a.addScaledVector(side, Math.sin(t * 90) * .012 * (1 - k)); }
    eye.position.copy(a); eye.lookAt(look); eye.aspect = innerWidth / innerHeight; if (eye.aspect < 1.2) eye.fov *= 1.25; eye.updateProjectionMatrix();
    const kind = FLASH[flash][1]; lens.uniforms.uWhite.value = smooth(t, 3.72, 4.08) * (kind ? .55 + .45 * kind : .25); lens.uniforms.uShade.value = vision.full ? smooth(t, 0, .25) : 1;
  }
  return {
    pose, draw() {
      renderer.getDrawingBufferSize(size); if (!film || film.width !== size.x || film.height !== size.y) { film?.dispose(); film = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); lens.uniforms.tPic.value = film.texture; }
      pose(vision.t); renderer.setRenderTarget(film); renderer.render(space, eye); renderer.setRenderTarget(null); renderer.render(show, screenCamera);
    },
    rest() { film?.dispose(); film = null; },
    warm() { return renderer.compileAsync?.(space, eye); }
  };
}
const drawVision = () => armoury.vision.draw();
const standing0 = scene.children.slice();               // hook: nuke (all that was built when the game began)
