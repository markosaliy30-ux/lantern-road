// ---------- The Emerald Cave: rock, crystals, water and light ----------
// The shape is in 02cd-emerald.js. Like Grendel's cave it is on drawing layer 2 and built in slices, but only when somebody comes near.
// Emeralds are six-sided and blunt. Each one is looked into: the shader follows the line of sight through the stone to its far faces.
const emeraldGeo = (() => {                            // y: 0 the foot, 2 the shoulder, 1 the small top face; the vertex shader puts them in their places
  const pos = [], ring = (i, y) => { const a = i / 6 * TURN; return [Math.cos(a), y, Math.sin(a)]; }, tri = (...p) => p.forEach(q => pos.push(...q));
  for (let i = 0; i < 6; i++) { const a = ring(i, 0), b = ring(i + 1, 0), c = ring(i, 2), d = ring(i + 1, 2), e = ring(i, 1), f = ring(i + 1, 1); tri(a, c, b, b, c, d, c, e, d, d, e, f); if (i > 0 && i < 5) tri(ring(0, 1), f, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
})();
const gemWave = { value: V(1, .34, 0) };               // light that wanders through the hall: strength, how fast, not used
const gemLamp = { at: { value: V(0, 0, 0) }, color: { value: new THREE.Color(0, 0, 0) } };
const emeraldMat = out => new THREE.ShaderMaterial({
  uniforms: { uTime: wind, fogColor: { value: scene.fog.color }, uFog: { value: out ? new THREE.Vector2(60, 250) : new THREE.Vector2(20, 78) }, uLamp: gemLamp.at, uLampColor: gemLamp.color, uSight: sight, uSky: out ? daylight : { value: new THREE.Color(0, 0, 0) }, uWave: gemWave },
  vertexShader: `attribute vec3 tone; attribute vec4 size; varying vec3 vTone, vW, vI, vCam, vEye, vAx, vAy, vAz; varying vec4 vSize;
    void main(){ vTone = tone; vSize = size; float tall = size.y / size.x; vec3 p = position; float cut = .22 + .55 * fract(size.w * 7.3), slope = (.35 + .8 * fract(size.w * 13.7)) * (1.0 - cut);
      if (p.y > 1.5) p.y = tall - slope; else if (p.y > .5) { p.xz *= cut; p.y = tall + p.x * .22; }
      vI = p; p.y /= tall; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = w.xyz; vEye = (viewMatrix * w).xyz;
      vec3 a = instanceMatrix[0].xyz, b = instanceMatrix[1].xyz, c = instanceMatrix[2].xyz, r = cameraPosition - (modelMatrix * instanceMatrix[3]).xyz;
      vCam = vec3(dot(a, r) / dot(a, a), dot(b, r) / dot(b, b) * tall, dot(c, r) / dot(c, c)); vAx = normalize(a); vAy = normalize(b); vAz = normalize(c);
      gl_Position = projectionMatrix * vec4(vEye, 1.0); }`,
  fragmentShader: `uniform float uTime, uSight; uniform vec3 fogColor, uLamp, uLampColor, uSky, uWave; uniform vec2 uFog; varying vec3 vTone, vW, vI, vCam, vEye, vAx, vAy, vAz; varying vec4 vSize;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    vec3 world(vec3 n){ return vAx * n.x + vAy * n.y + vAz * n.z; }
    float far(vec3 o, vec3 d, float tall, out vec3 m){          // from inside the stone to its next face
      float t = 1e3; m = vec3(0.0, 1.0, 0.0);
      for (int k = 0; k < 3; k++) { float a = .5236 + float(k) * 1.0472; vec2 n = vec2(cos(a), sin(a)); float s = dot(d.xz, n); if (abs(s) > .001) { float u = (sign(s) * .866 - dot(o.xz, n)) / s; if (u < t && u > .001) { t = u; m = vec3(n.x, 0.0, n.y) * sign(s); } } }
      float u = d.y > 0.0 ? (tall - .25 - o.y) / d.y : -o.y / d.y; if (u > .001 && u < t) { t = u; m = vec3(0.0, sign(d.y), 0.0); }
      return t; }
    vec3 lit(vec3 p, vec3 m, float glow, float tall){            // how a face looks from inside
      vec3 w = world(m); float e = 0.0; if (abs(m.y) < .5) e = smoothstep(.40, .5, abs(dot(p.xz, vec2(-m.z, m.x))));
      float y = p.y / tall, heart = exp(-y * 2.6) * 1.25 + .16, band = pow(.5 + .5 * sin(p.y * 1.15 - uTime * .55 + vSize.w * 40.0), 6.0) * .42;
      float side = .14 + .95 * pow(max(dot(w, vec3(.38, .72, -.58)), 0.0), 1.5) + .35 * max(-w.y, 0.0);
      return vec3(.80, 1.0, .88) * (glow * (heart + band) * side + e * glow * .5) + uSky * (.35 * side + e * .3); }
    void main(){
      float away = length(vEye); if (away < uSight + 2.0) { float keep = min(max(smoothstep(.16, .5, length(vEye.xy) / max(-vEye.z, .01)), smoothstep(uSight - .9, uSight - .1, away)), smoothstep(1.2, 3.6, away)); if (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) >= keep) discard; }
      vec3 n = normalize(cross(dFdx(vI), dFdy(vI))), v = normalize(vCam - vI); if (dot(n, v) < 0.0) n = -n; vec3 wn = world(n), wv = normalize(cameraPosition - vW);
      float tall = vSize.y / vSize.x, wave = pow(.5 + .5 * sin(vW.x * .21 + vW.z * .16 - vW.y * .12 - uTime * uWave.y), 3.0), glow = vSize.z * (.78 + .75 * wave * uWave.x);
      // Through the front face, to the back of the stone, and once more from there.
      vec3 d = refract(-v, n, .64), m1, m2, thick = (1.05 - vTone) * (1.05 - vTone) * .95 + vec3(.13); float t1 = far(vI, d, tall, m1); vec3 q1 = vI + d * t1, d2 = reflect(d, m1); float t2 = min(far(q1, d2, tall, m2), 5.0); vec3 q2 = q1 + d2 * t2;
      vec3 c = lit(q1, m1, glow, tall) * exp(-thick * t1 * 1.1) * .78 + lit(q2, m2, glow, tall) * exp(-thick * (t1 + t2) * 1.0) * .62; c *= mix(vTone, vec3(1.0), .18);
      // Small square flecks caught in the stone, a little way behind the face.
      { vec3 in1 = vI + d * .28; vec2 px = floor(vec2(dot(in1.xz, vec2(-n.z, n.x)) * 7.0, in1.y * 5.0) * max(1.0, vSize.x * 3.0)); float h = hash(px + vSize.w * 60.0); c *= .86 + .28 * hash(vec2(px.x, floor(px.y / 4.0)) + vSize.w); c += vTone * step(.978, h) * glow * (.25 + .5 * pow(.5 + .5 * sin(uTime * 1.3 + h * 900.0), 4.0)); }
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0), edge = abs(n.y) < .3 ? smoothstep(.445, .492, abs(dot(vI.xz, normalize(vec2(-n.z, n.x))))) : 0.0;
      vec3 pale = mix(vTone, vec3(.86, 1.0, .93), .55); c += pale * (rim * (.10 + .30 * glow) + edge * (.07 + .26 * glow)) + pale * uSky * (rim * .5 + edge * .22);
      vec3 rf = reflect(-wv, wn); c += pale * pow(max(dot(rf, normalize(vec3(.3, .85, -.35))), 0.0), 26.0) * (.35 * glow + .7 * uSky.g);
      vec3 l = uLamp - vW; float ld = length(l); l /= ld; c += uLampColor * (max(dot(wn, l), 0.0) * .06 + pow(max(dot(rf, l), 0.0), 30.0) * .8 + pow(max(dot(world(m1), l), 0.0), 6.0) * .22 * vTone) / (1.0 + ld * ld * .05);
      gl_FragColor = vec4(mix(c, fogColor, smoothstep(uFog.x, uFog.y, distance(cameraPosition, vW)) * ${out ? '1.0' : '.82'}), 1.0);
      #include <colorspace_fragment>
    }` });
const gemMat = emeraldMat(false), gemMatOut = emeraldMat(true);
const GEM_TONES = { deep: [.015, .60, .20], bright: [.07, .90, .38], mint: [.28, 1, .60], leaf: [.16, .84, .12], sea: [.03, .74, .52], white: [.90, .97, 1], red: [1, .035, .10] };
function gemMesh(list, material, ball) {               // list: { at, way, wide, tall, tone, glow }
  const m = new THREE.InstancedMesh(emeraldGeo.clone(), material, list.length), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), tone = [], size = [];
  list.forEach((c, i) => { q.setFromUnitVectors(UP, c.way).multiply(spin.setFromAxisAngle(UP, c.turn ?? i * 1.7)); m.setMatrixAt(i, matrixOf(c.at, q, V(c.wide, c.tall, c.wide))); tone.push(...c.tone); size.push(c.wide, c.tall, c.glow, (i * .6180339 + .13) % 1); });
  m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(tone), 3)); m.geometry.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(size), 4)); m.boundingSphere = ball || ballOf(list); return m;
}
const matrixOf = (p, q, s) => new THREE.Matrix4().compose(p, q, s);
const ballOf = list => { const box = new THREE.Box3(), a = V(0, 0, 0); for (const c of list) { box.expandByPoint(c.at); box.expandByPoint(a.copy(c.at).addScaledVector(c.way, c.tall)); } const b = box.getBoundingSphere(new THREE.Sphere()); b.radius += 1; return b; };

const gem = { root: new THREE.Group(), out: new THREE.Group(), built: false, work: null, outside: false, outWork: null, zones: [], lamps: [], solids: [], wet: null, air: null, shaft: null, warm: false, dim: 0, was: false, near: 0, told: false, rock: 9, eye: 0, seen: false };
gem.root.visible = gem.out.visible = false; scene.add(gem.root); scene.add(gem.out);
// Five parts of the cave; in each only what can be seen from there is drawn.
const GEM_SIGHT = [[0, 1, 2], [0, 1, 3, 4], [0, 2, 3], [1, 2, 3], [1, 4]];
const gemZone = (x, z) => { const h = GEM.rooms.hall, c = GEM.pit.at; return Math.hypot(x - c[0], z - c[1]) < 13.2 ? 2 : Math.hypot(x - h.x, z - h.z) < 21.8 && z < -513 ? 1 : z < -550 && x < -197 ? 3 : z > -515 && x < -224 ? 4 : 0; };
// Where a small emerald can be broken off (each a little crystal of its own beside the way).
const SHARDS = [[-186.2, -544], [-176.6, -545], [-186.6, -551.4], [-196.5, -560.2], [-198.6, -571.4], [-217, -577.4], [-237.6, -541.6], [-237.6, -520.6], [-206.8, -521], [-204.6, -530.4], [-231, -497], [-266.4, -487.4]];

function* buildGem() {
  let own = 70411; const R = () => (own = (own * 16807) % 2147483647) / 2147483647, between = (a, b) => a + R() * (b - a), G = GEM_TONES, rooms = GEM.rooms;
  const add = (o, zone = -1) => { o.traverse(m => { m.layers.set(2); m.matrixAutoUpdate = false; m.updateMatrix(); }); if (zone < 0) gem.root.add(o); else gem.zones[zone].add(o); return o; };
  gem.zones = GEM_SIGHT.map(() => { const g = new THREE.Group(); gem.root.add(g); return g; });
  // ----- Where the crystals stand: first, because they light everything else -----
  const grown = [], lights = [], dir = V(0, 0, 0), side = V(0, 0, 0);
  const slope = (x, y, z, e = .5) => dir.set(gemField(x - e, y, z) - gemField(x + e, y, z), gemField(x, y - e, z) - gemField(x, y + e, z), gemField(x, y, z - e) - gemField(x, y, z + e)).normalize();
  const one = (x, y, z, way, wide, tall, tone, glow, turn) => grown.push({ at: V(x, y, z), way: way.clone().normalize(), wide, tall, tone: tone.map(v => v * between(.9, 1.08)), glow, turn });
  const cluster = (x, y, z, up, size, count, tone, power, stout = 1, glow = 1) => {
    for (let i = 0; i < count; i++) {
      const main = i === 0, out = Math.sqrt(i / count), s = main ? size : size * (.95 - out * .5) * between(.6, 1.12), lean = main ? between(0, .12) : .16 + out * .92 + between(-.12, .12), a = i * 2.4 + between(-.4, .4), t = R() < .16 ? G.mint : R() < .12 ? G.leaf : R() < .1 ? G.sea : tone;
      side.set(Math.cos(a), .001, Math.sin(a)).cross(up).normalize(); const way = up.clone().applyAxisAngle(side, lean), wide = s * between(.085, .13) * (s < size * .5 ? 1.4 : 1) * stout, foot = V(x, y, z).addScaledVector(side.clone().cross(up), main ? 0 : -size * .15 * out).addScaledVector(way, -s * .14).addScaledVector(up, -size * .05);
      for (let k = 0; k < 24 && gemField(foot.x, foot.y, foot.z) < .04 && foot.y > gemFloor(foot.x, foot.z) - .04; k++) foot.addScaledVector(up, -.05);      // every one of them rooted
      grown.push({ at: foot, way, wide, tall: s, tone: t.map(v => v * between(.88, 1.08)), glow: glow * between(.75, 1.2) });
    }
    if (power) lights.push([x + up.x * size * .55, y + up.y * size * .55, z + up.z * size * .55, tone, power, 9 + Math.min(12, size * 1.6)]);
  };
  const onFloor = (x, z, size, count, tone, power, solid = 0, lean = V(0, 0, 0), glow = 1) => { cluster(x, gemFloor(x, z), z, V(between(-.1, .1) + lean.x, 1, between(-.1, .1) + lean.z).normalize(), size, count, tone, power, 1, glow); if (solid) gem.solids.push([x, z, solid]); };
  const inward = (x, z) => { const e = .3; return V(gemWide(x - e, z) - gemWide(x + e, z), 0, gemWide(x, z - e) - gemWide(x, z + e)).normalize(); };      // from the wall to the middle of the way
  const toWall = (x, z, gap) => { for (let i = 0; i < 30; i++) { const g = gemWide(x, z) - gap; if (Math.abs(g) < .05) break; const u = inward(x, z); x += u.x * g; z += u.z * g; } return [x, z]; };      // slides a place to so many metres from the wall
  const onWall = (cx, cy, cz, a, size, count, tone, power, tilt = 0) => {      // out from here until there is rock
    const c = Math.cos(a), s = Math.sin(a), f = Math.cos(tilt), u = Math.sin(tilt); let r = .5; while (r < 30 && gemField(cx + c * f * r, cy + u * r, cz + s * f * r) < -.12) r += .15; if (r >= 30) return;
    const x = cx + c * f * r, y = cy + u * r, z = cz + s * f * r; if (y < gemFloor(x, z) + .3) return; const up = slope(x, y, z).clone(); up.y += .12; cluster(x, y, z, up.normalize(), size * 1.35, count + 1, tone, power, 1.2);
  };
  const onRoof = (x, z, size, count, tone, power, stout) => { let y = gemFloor(x, z) + 2.5; const y0 = y; while (gemField(x, y, z) < -.12 && y < -8) y += .15; if (y < y0 + .3) return; cluster(x, y, z, slope(x, y, z).clone().add(V(0, -.6, 0)).normalize(), size, count, tone, power, stout); };
  const pick = () => R() < .5 ? G.bright : R() < .6 ? G.deep : G.mint;
  // The hall: a nave of leaning giants, the great one in the water, hanging ones between them.
  { const h = rooms.hall, [hx, hz] = GEM.heartAt, giant = (x, z, tall, wide, lx, lz, tone, glow, power) => { const y = gemFloor(x, z), way = V(lx, 1, lz).normalize(); one(x - lx * 1.2, y - 1.2, z - lz * 1.2, way, wide, tall + 1.2, tone, glow); gem.solids.push([x, z, wide * 1.02]); for (const k of [.16, .5]) lights.push([x + way.x * tall * k, y + tall * k, z + way.z * tall * k, tone, power, 13]); for (let k = 0; k < 9; k++) { const q = k * .7 + tall, X = x + Math.cos(q) * wide * 1.05, Z = z + Math.sin(q) * wide * 1.05, t = between(.7, 2.6); one(X, gemFloor(X, Z) - .25, Z, V(Math.cos(q) * between(.2, .7), 1, Math.sin(q) * between(.2, .7)), t * .15, t, pick(), 1); } };
    for (const [z, tall, w] of [[-546.4, 13.2, .92], [-541.2, 15.2, 1.12], [-535.6, 13.6, 1.0]]) for (const s of [-1, 1]) { giant(h.x - 1 + s * (4.3 + between(-.2, .4)), z + between(-.5, .5) - s * .3, tall * between(.92, 1.08), w * between(.92, 1.1), -s * between(.24, .32), between(-.05, .05), s > 0 ? G.bright : G.deep, 1.05, 2.0); yield; }
    one(hx, GEM.water - 3.4, hz, V(.03, 1, -.02), 1.75, 18.6, G.bright, 1.5); gem.solids.push([hx, hz, 3.0]);      // the heart of it all
    for (const [a, r, tall, w, lean] of [[.3, 1.9, 11.5, 1.0, .16], [1.5, 2, 9.4, .9, .24], [2.5, 1.9, 12.8, 1.05, .13], [3.6, 2.1, 7.6, .8, .32], [4.6, 1.9, 10.4, .95, .2], [5.5, 2.1, 6.6, .75, .38], [.9, 2.7, 4.6, .6, .6], [2.0, 2.8, 5.2, .62, .56], [3.1, 2.8, 4.2, .55, .66], [4.1, 2.8, 5.0, .6, .6], [5.1, 2.7, 3.8, .5, .7], [6.1, 2.8, 4.8, .58, .58]]) one(hx + Math.cos(a) * r, GEM.water - 1.7, hz + Math.sin(a) * r, V(Math.cos(a) * lean, 1, Math.sin(a) * lean), w, tall, a % 1 < .35 ? G.mint : a > 4 ? G.sea : G.bright, 1.25);
    for (const y of [1.2, 5, 9.5, 13]) lights.push([hx, GEM.y + y, hz, G.mint, 3.6, 20]); yield;
    for (const [x, z, s, n, solid] of [[-236.6, -543.4, 7.6, 11, 1.7], [-239, -527, 6.2, 10, 1.4], [-209, -546.6, 6.8, 11, 1.6], [-210.6, -518, 5.6, 10, 1.3], [-219.4, -515.6, 3.4, 8, .8], [-233.4, -517.4, 4.2, 9, .9], [-230.4, -547.8, 3.2, 8, .7], [-206.6, -541.4, 3, 8, .7]]) { onFloor(x, z, s, n, R() < .5 ? G.bright : G.deep, 1.8 + s * .32, solid, inward(x, z).multiplyScalar(.28)); yield; }
    for (let i = 0; i < 44; i++) { onWall(h.x, GEM.y + between(1.5, 15), h.z, i * 2.4 + between(-.3, .3), R() < .3 ? between(2.4, 4.6) : between(.7, 2.2), 5 + Math.floor(R() * 4), pick(), 1.7, between(0, .35)); yield; }
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 3 + (i % 5) * 3; onRoof(h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, i % 4 === 0 ? between(4.5, 7.5) : between(1.6, 3.6), 7, pick(), 2.4, .95); yield; } }
  // The lake: a low roof thick with hanging stones, so that the water below is full of them too.
  { const l = rooms.lake; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 10.6; onRoof(l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, i % 5 === 0 ? between(2.4, 3.4) : between(.8, 2), 6, R() < .4 ? G.sea : pick(), i % 2 ? 1.3 : 2, 1.1); yield; }
    for (let i = 0; i < 16; i++) { onWall(l.x, GEM.y + between(.8, 5), l.z, i * 2.4, between(.6, 1.7), 6, R() < .5 ? G.sea : pick(), 1.4); yield; }
    for (const [x, z, s] of [[-249.6, -500.4, 3.6], [-239, -482.6, 3.4], [-251.8, -486.4, 2.5], [-252.8, -494.6, 2.8], [-230.6, -489, 2.6]]) onFloor(x, z, s, 9, pick(), 2.3, s * .24, inward(x, z).multiplyScalar(.35));
    one(-243.6, GEM.water - 1.6, -497.2, V(.24, 1, .1), .46, 4.0, G.sea, 1.3); one(-243.0, GEM.water - 1.5, -496.8, V(-.3, 1, .3), .34, 2.8, G.mint, 1.3); one(-244.2, GEM.water - 1.4, -496.7, V(-.5, 1, -.3), .28, 2.4, G.bright, 1.2); gem.solids.push([-243.6, -497, .7]); lights.push([-243.6, GEM.y + 1.4, -497, G.sea, 2.2, 12]); }
  // The bridge: one great stone, fallen across the chasm, with younger ones along its sides.
  { const [ax, az] = GEM.pit.along, [cx, cz] = GEM.pit.at, y = rooms.chasm.y + .15, wide = 1.95; one(cx - ax * 7.4, y - wide * .866, cz - az * 7.4, V(ax, 0, az), wide, 14.8, G.bright, 1.15, Math.PI / 2); gem.bridge = grown.length - 1;
    for (const u of [-3, 0, 3]) lights.push([cx + ax * u, y - 1.6, cz + az * u, G.bright, 2.0, 12]);
    for (let i = 0; i < 26; i++) { const u = -5.4 + i * .43 + between(-.15, .15), s = i % 2 ? 1 : -1, w = 1.12 + between(0, .3), tall = between(.35, .95) * (Math.abs(u) > 3.6 ? 1.5 : 1); one(cx + ax * u - az * w * s, y - .3, cz + az * u + ax * w * s, V(-az * s * between(.2, .7) + ax * between(-.4, .4), 1, ax * s * between(.2, .7) + az * between(-.4, .4)), tall * .16, tall, pick(), 1.1); }
    for (let i = 0; i < 22; i++) { const u = between(-3.4, 3.4), v = between(-9, 9); if (Math.abs(v) < 2.2) continue; const x = cx + ax * u - az * v, z = cz + az * u + ax * v; if (gemWide(x, z) > -.3) continue; const s = between(2.4, 7); cluster(x, GEM.pit.y + .2, z, V(between(-.25, .25), 1, between(-.25, .25)).normalize(), s, 6, pick(), 2.6, 1.1); yield; }
    for (let i = 0; i < 20; i++) { onWall(cx, rooms.chasm.y + between(-9, 6), cz, i * 2.4, between(.8, 3), 6, pick(), 1.7); yield; }
    for (let i = 0; i < 8; i++) onRoof(cx + between(-6, 6), cz + between(-6, 6), between(1.2, 3.4), 6, pick(), 1.8);
    for (const [x, z, s] of [[-180.8, -566, 2.6], [-201.4, -567.6, 2.4], [-186.6, -574.4, 1.6], [-198, -558.4, 1.8]]) if (gemPit(x, z)[0] > .3) onFloor(x, z, s, 8, pick(), 1.8, s * .22, inward(x, z).multiplyScalar(.3)); }
  // The small grotto on the winding way, and the gallery.
  { const b = rooms.bend; for (let i = 0; i < 18; i++) { onWall(b.x, b.y + between(.5, 5), b.z, i * 2.4, between(.5, 1.9), 6, pick(), 1.5, between(-.1, .6)); yield; } onFloor(-210, -570.6, 2.8, 9, G.bright, 2.2, .7, inward(-210, -570.6).multiplyScalar(.3)); onRoof(b.x, b.z, 2.6, 8, G.mint, 2.4);
    onFloor(-203.2, -539.2, 1.5, 7, G.mint, 1.5, .4); onFloor(-206.1, -530.2, .8, 5, G.bright, .8); onFloor(-206.3, -537.6, .7, 5, G.bright, .7); }
  // Along the passages: more of them the deeper you go. Always at the foot of the wall or high on it, never in the way.
  for (const [n, w] of GEM.ways.entries()) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = .8; d < l; d += 1.5) { const t = d / l, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = a[2] + (b[2] - a[2]) * t, deep = n === 0 ? smooth(Math.hypot(x + 153, z + 521), 5, 30) : 1; if (GEM_DOOR.to(x, z)[1] > -9 || R() > .25 + .6 * deep) continue; const turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + (R() < .5 ? 1 : -1) * (Math.PI / 2 + between(-.4, .4));
      if (R() < .55) onWall(x, y + between(1.5, 2.9), z, turn, between(.3, .95) * (.6 + .4 * deep), 5, pick(), 1.1 * deep, between(-.1, .7)); else { const [X, Z] = toWall(x + Math.cos(turn) * .8, z + Math.sin(turn) * .8, -.16); if (gemPit(X, Z)[0] > 0 && !inShelf(X, Z)) cluster(X, gemFloor(X, Z), Z, V(0, 1, 0).addScaledVector(inward(X, Z), .5).normalize(), between(.3, .8), 5, pick(), .8 * deep); } } yield; }
  // The miners' room: only a few, all of them small. The good ones are gone.
  for (let i = 0; i < 9; i++) onWall(rooms.mine.x, rooms.mine.y + between(.6, 4), rooms.mine.z, i * 2.4 + .6, between(.25, .7), 5, pick(), .9);
  // Behind the water: one red stone among white ones.
  { const c = rooms.heart, x = c.x - 1.2, z = c.z + .9, y = gemFloor(x, z); one(x, y - .5, z, V(.05, 1, -.04), .66, 4.9, G.red, 1.75); one(x + .7, y - .4, z - .5, V(.42, 1, -.3), .3, 2.3, G.red, 1.5); one(x - .5, y - .4, z - .7, V(-.3, 1, -.42), .26, 1.9, G.red, 1.5); one(x + .1, y - .4, z + .75, V(.05, 1, .5), .28, 1.7, G.red, 1.5); gem.solids.push([x, z, 1.05]); gem.red = [x, y + 1.4, z];
    lights.push([x, y + 1.6, z, [1, .10, .14], 2.6, 11], [x, y + 4, z, [1, .10, .14], 1.8, 10]);
    const was = grown.length; for (let i = 0; i < 15; i++) onWall(c.x, c.y + between(.4, 6), c.z, i * 2.4, between(.5, 1.6), 6, G.white, .85, between(-.1, .7)); onRoof(c.x, c.z, 2, 8, G.white, 1.2); for (let i = was; i < grown.length; i++) { grown[i].tone = R() < .1 ? G.red : G.white; grown[i].glow *= .55; } }
  // The ones that can be broken off.
  gem.shards = SHARDS.map(([a, b]) => { const [x, z] = toWall(a, b, -.62), y = gemFloor(x, z), u = inward(x, z), i = grown.length; one(x, y - .06, z, V(u.x * .2, 1, u.z * .2), .085, .62, G.mint, 2.1); for (let k = 0; k < 4; k++) { const q = k * 1.7 + a; one(x + Math.cos(q) * .13, y - .05, z + Math.sin(q) * .13, V(Math.cos(q) * .6 + u.x * .2, 1, Math.sin(q) * .6 + u.z * .2), .05, between(.2, .36), G.bright, 1.4); } lights.push([x, y + .4, z, G.mint, 1.1, 6]); return { x, y, z, i, mesh: null, at: 0, gone: 0 }; });
  yield;
  // ----- What all this light lays on the rock -----
  const buckets = new Map(), B = 8; for (const l of lights) for (let i = Math.floor((l[0] - l[5]) / B); i <= Math.floor((l[0] + l[5]) / B); i++) for (let k = Math.floor((l[2] - l[5]) / B); k <= Math.floor((l[2] + l[5]) / B); k++) { const id = i * 999 + k; (buckets.get(id) || buckets.set(id, []).get(id)).push(l); }
  const seen = (x, z, X, Z) => { for (const t of [.3, .5, .7]) if (gemWide(x + (X - x) * t, z + (Z - z) * t) > .8) return false; return true; }, lamp = gem.lantern = V(-184.2, -26.4, -543.6), [doorX, doorZ] = GEM_DOOR.at(0, -1);
  const shine = (x, y, z, nx, ny, nz, out) => {
    let r = 0, g = 0, b = 0, wx = 0, wy = 0, wz = 0; const from = (dx, dy, dz, tone, k) => { r += tone[0] * k; g += tone[1] * k; b += tone[2] * k; wx += dx * k; wy += dy * k; wz += dz * k; };
    for (const [X, Y, Z, tone, power, near] of buckets.get(Math.floor(x / B) * 999 + Math.floor(z / B)) || NONE2) { const dx = X - x, dy = Y - y, dz = Z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > near * near) continue; const d = Math.sqrt(d2) || .01, k = 1.35 * power * clamp((nx * dx + ny * dy + nz * dz) / d * 1.35 + .7, 0, 1) * (1 - d / near) ** 2 / (1 + d2 * .15); if (k < .006 || d > 3.5 && !seen(x, z, X, Z)) continue; from(dx / d, dy / d, dz / d, tone, k); }
    { const dx = lamp.x - x, dy = lamp.y - y, dz = lamp.z - z, d = Math.hypot(dx, dy, dz); if (d < 12 && seen(x, z, lamp.x, lamp.z)) from(dx / d, dy / d, dz / d, [1, .52, .16], 2.0 * clamp((nx * dx + ny * dy + nz * dz) / d + .6, 0, 1) * (1 - d / 12) ** 2 / (1 + d * d * .10)); }      // the lantern in the miners' room
    { const dx = doorX - x, dz = doorZ - z, d = Math.hypot(dx, dz); if (d < 13 && x > -164) from(dx / d, .2, dz / d, [.85, .92, .8], .9 * (1 - d / 13) ** 2 * clamp((nx * dx + nz * dz) / d + .7, 0, 1)); if (d < 14 && x > -164) from(0, .4, 0, [.10, .95, .42], .5 * melt(d, 13, 4)); }      // daylight from the mouth
    { const dx = GEM.heartAt[0] - x, dz = GEM.heartAt[1] - z, d = Math.hypot(dx, dz); if (d < 12) from(dx / 12, .8, dz / 12, [1, .93, .66], .55 * Math.exp(-d / 4.5) * clamp(ny + .5, 0, 1)); }      // and a little from the crack above the hall
    const e = 1.2, open = clamp(-gemShape(x + nx * e, y + ny * e, z + nz * e) / e, .35, 1), w = wx || wy || wz ? Math.max(.001, r, g, b) : 1; out[0] = r * open; out[1] = g * open; out[2] = b * open; out[3] = open; out[4] = wx / w; out[5] = wy / w; out[6] = wz / w;
  };
  const tones = [0x4b534f, 0x6a5b48, 0x838e86, 0x3a3f42].map(c => new THREE.Color(c)), rockTone = (c, x, y, z) => { const bed = Math.sin(y * 1.1 + lump3(x * .1, y * .1, z * .1) * 3.4), k = lump3(x * .15 + 9, y * .2, z * .15); c.copy(tones[0]).lerp(bed > .5 ? tones[1] : bed < -.72 ? tones[2] : tones[3], clamp((bed > .5 ? .6 : bed < -.72 ? .5 : .2) + k * .4, 0, .8)).multiplyScalar(.95 + k * .24); };
  const mossy = (x, y, z, ny) => clamp(lump3(x * .24 + 70, y * .26, z * .24) * 1.6 - .6 + Math.max(0, ny) * .2, 0, 1);
  const parts = function* (pos, idx, normals, material, colour, moss, thin) {      // dresses one surface, then cuts it into the five parts
    const n = pos.length / 3, lit = new Float32Array(n * 3), col = new Float32Array(n * 3), way = new Float32Array(n * 3), mo = new Float32Array(n), th = new Float32Array(n), out = [0, 0, 0, 0, 0, 0, 0], c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = i * 3, x = pos[a], y = pos[a + 1], z = pos[a + 2]; shine(x, y, z, normals[a], normals[a + 1], normals[a + 2], out); lit[a] = out[0]; lit[a + 1] = out[1]; lit[a + 2] = out[2]; way[a] = out[4]; way[a + 1] = out[5]; way[a + 2] = out[6]; colour(c, x, y, z); const k = .3 + .7 * out[3]; col[a] = c.r * k; col[a + 1] = c.g * k; col[a + 2] = c.b * k; mo[i] = moss(x, y, z, normals[a + 1]); th[i] = thin; if (i % 40 === 0) yield; }
    const lists = gem.zones.map(() => []); for (let i = 0; i < idx.length; i += 3) { lists[gemZone(pos[idx[i] * 3], pos[idx[i] * 3 + 2])].push(idx[i], idx[i + 1], idx[i + 2]); if (i % 6000 === 0) yield; }
    for (const [k, list] of lists.entries()) { if (!list.length) continue; const at = new Map(), id = [], from = []; for (const v of list) { let t = at.get(v); if (t === undefined) { t = from.length; at.set(v, t); from.push(v); } id.push(t); } yield;
      const g = new THREE.BufferGeometry(), take = (src, m) => { const o = new Float32Array(from.length * m); from.forEach((v, i) => { for (let j = 0; j < m; j++) o[i * m + j] = src[v * m + j]; }); return new THREE.BufferAttribute(o, m); };
      for (const [name, src, m] of [['position', pos, 3], ['normal', normals, 3], ['lit', lit, 3], ['way', way, 3], ['color', col, 3], ['moss', mo, 1], ['thin', th, 1]]) g.setAttribute(name, take(src, m)); g.setIndex(id); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; mesh.userData.kind = thin; add(mesh, k); yield; }
  };
  const normalsOf = function* (pos, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); yield* smoothNormals(g); return g.attributes.normal.array; };
  // ----- Walls: three blocks of rock carved one after the other would show their joints, so it is one -----
  const cliff = (x, z) => { if (byChasm(x, z)) return gemPit(x, z)[0] < 3 ? GEM.pit.y - 1 : gemGround(x, z); if (byHall(x, z) && Math.abs(gemShelf(x, z)) < 2.4) return GEM.y - 1; return gemFloor(x, z); };
  const wall = yield* carve(gemField, [-272.5, -50.5, -591], [-142, -16, -477], .95, 3, (p, a, b, c, d) => { let top = -1e9; for (const i of [a, b, c, d]) top = Math.max(top, p[i * 3 + 1] - cliff(p[i * 3], p[i * 3 + 2])); return top > -.3 && GEM_DOOR.to(p[a * 3], p[a * 3 + 2])[1] < 0; });
  const rock = caveRock(false), ground = caveRock(true); gem.mats = [rock, ground];
  { const pos = new Float32Array(wall.pos); yield; const n = yield* normalsOf(pos, wall.idx); yield* parts(pos, wall.idx, n, rock, rockTone, mossy, 0); }
  // ----- The ground: a sheet over everything that can be walked on, left out over the chasm and at the edge of the gallery -----
  { const S = .62, X0 = -270, Z0 = -589, id = new Map(), pos = [], idx = [], nor = [], point = (i, k) => { const key = i * 9999 + k; if (id.has(key)) return id.get(key); const x = X0 + i * S, z = Z0 + k * S, y = gemGround(x, z), a = y - gemGround(x + .25, z), b = y - gemGround(x, z + .25), steep = Math.abs(a) > .6 || Math.abs(b) > .6, l = Math.hypot(a, .25, b); id.set(key, pos.length / 3); pos.push(x, y, z); if (steep) nor.push(0, 1, 0); else nor.push(a / l, .25 / l, b / l); return id.get(key); };
    for (let i = 0; i < 208; i++) { for (let k = 0; k < 180; k++) { const x = X0 + (i + .5) * S, z = Z0 + (k + .5) * S; if (gemWide(x, z) > 1.4 || byHall(x, z) && Math.abs(gemShelf(x, z) - .2) < .9 || byChasm(x, z) && gemPit(x, z)[0] < .5 || GEM_DOOR.to(x, z)[1] > 0) continue; const a = point(i, k), b = point(i + 1, k), c = point(i, k + 1), d = point(i + 1, k + 1), h = [a, b, c, d].map(q => pos[q * 3 + 1]); if (Math.max(...h) - Math.min(...h) > 1.3) continue; (i + k) % 2 ? idx.push(a, c, b, b, c, d) : idx.push(a, c, d, a, d, b); } yield; }
    const wet = new THREE.Color(0x24302c), dry = new THREE.Color(0x676b62); yield* parts(new Float32Array(pos), idx, new Float32Array(nor), ground, (c, x, y, z) => { c.copy(wet).lerp(dry, melt(y - GEM.water, -.1, .28) * (.72 + .28 * lump3(x * .3, 0, z * .3))); }, (x, y, z) => mossy(x, y, z, 0) * melt(y - GEM.water, .1, .26), 0); }
  // ----- Standing and hanging stone, and loose stones along the walls -----
  { const all = [], lump = new THREE.IcosahedronGeometry(1, 1), p = lump.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .25 * Math.sin(p.getX(i) * 4 + p.getY(i) * 3) * Math.cos(p.getZ(i) * 4); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .7, p.getZ(i) * k); } lump.deleteAttribute('uv'); lump.deleteAttribute('normal');
    for (let i = 0, n = 0; i < 6000 && n < 230; i++) { const x = between(-268, -156), z = between(-588, -480), g = gemWide(x, z), s = R() < .16 ? between(.4, 1.05) : between(.08, .28); if (g > .2 || g < (s > .35 ? -.7 : -1.3) || inShelf(x, z) || byChasm(x, z) && gemPit(x, z)[0] < s + .5 || gemOpen(x, z) < -.05 && s > .35 && narrow(x, z)) continue; n++; all.push(lump.clone().applyMatrix4(matrix(V(x, gemFloor(x, z) + s * .15, z), R() * 6, s, R() * .5, R() * .5))); if (s > .35) gem.solids.push([x, z, s * .7]); if (n % 12 === 0) yield; }
    const spike = (x, y, z, long, wide, down) => { const g = new THREE.ConeGeometry(1, 1, 7, 5, true), p = g.attributes.position, s = R() * 9; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, k = Math.pow(1 - t, .75) * (1 + .16 * Math.sin(t * 17 + s) + .1 * Math.sin(p.getX(i) * 9 + s)); p.setXYZ(i, p.getX(i) * k + Math.sin(t * 3 + s) * t * .06, t, p.getZ(i) * k); } g.scale(wide, down ? -long : long, wide).translate(x, y + (down ? .3 : -.15), z); g.deleteAttribute('uv'); g.deleteAttribute('normal'); all.push(g.toNonIndexed()); };
    for (const [name, count] of [['hall', 46], ['lake', 16], ['chasm', 26], ['mine', 20], ['bend', 9]]) { const q = rooms[name]; for (let i = 0; i < count; i++) { const a = R() * 6.3, r = Math.sqrt(R()) * q.r * .95, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y0 = gemGround(x, z) + 2; let y = y0; while (gemField(x, y, z) < 0 && y < -8) y += .25; const high = y - y0 + 2; if (high > 3) spike(x, y, z, Math.min(high - 2.9, .4 + Math.pow(R(), 2.2) * q.high * .3), .1 + R() * R() * .42, true); yield; } }
    for (const g of all) { const n = g.attributes.position; if (g.index) throw Error('stones'); } const g = yield* mergeSlowly(all), pos = g.attributes.position.array, idx = Array.from({ length: pos.length / 3 }, (_, i) => i); yield; yield* parts(pos, idx, yield* normalsOf(pos, idx), rock, (c, x, y, z) => { rockTone(c, x, y, z); c.lerp(tones[2], .25); }, (x, y, z, n) => clamp(n * .6 + mossy(x, y, z, 0) - .5, 0, 1), 1); }
  // ----- The crystals themselves, one drawing for each part -----
  { const lists = gem.zones.map(() => []); grown.forEach((c, i) => { const k = gemZone(c.at.x, c.at.z), s = gem.shards.find(s => s.i === i); if (s) { s.zone = k; s.at = lists[k].length; } lists[k].push(c); }); for (const [k, list] of lists.entries()) { if (!list.length) continue; const m = add(gemMesh(list, gemMat), k); m.userData.kind = 2; for (const s of gem.shards) if (s.zone === k) { s.mesh = m; s.whole = new THREE.Matrix4(); m.getMatrixAt(s.at, s.whole); } yield; } gem.count = grown.length; }
  gem.lamps = lights.filter(l => l[4] > 1.2).map(([x, y, z, tone, power]) => { const f = gemFloor(x, z); return { at: V(x, Math.min(y, f + 3), z), color: new THREE.Color(...tone).lerp(new THREE.Color(.7, 1, .82), .3), power: Math.min(4.6, 1.5 + power * .7), gap: 0 }; });
  gem.lamps.push({ at: lamp, color: new THREE.Color(1, .55, .2), power: 6, gap: 0, flame: true }, { at: V(doorX, -22, doorZ), color: new THREE.Color(1, .95, .85), power: 3.4, gap: 0, day: true });
  yield; yield* gemAir(lights, add, R, between); yield; gemWater(add); yield; yield* gemTools(add, R, between);
}
const inShelf = (x, z) => byHall(x, z) && gemShelf(x, z) < .6;
const narrow = (x, z) => { for (const q of gemParts(x, z)) if (!q.room && q.gap < .4) return true; return false; };

// ----- Halos, mist, motes, and the light that falls in from above -----
const gemDay = { value: new THREE.Color(1, 1, 1) };
function* gemAir(lights, add, R, between) {
  const pos = [], info = [], col = [], put = (x, y, z, kind, size, c) => { pos.push(x, y, z); info.push(kind, size, R()); col.push(...c); };
  for (const [x, y, z, tone, power] of lights) if (power > .75) put(x, y, z, 0, 1.4 + Math.sqrt(power) * 2.2, tone.map(v => v * Math.min(.22, .05 + power * .045)));
  const inside = () => { for (;;) { const x = between(-268, -158), z = between(-588, -480); if (gemWide(x, z) < -.8) return [x, z]; } };
  for (let i = 0; i < 60; i++) { const [x, z] = inside(), h = Math.hypot(x - GEM.rooms.heart.x, z - GEM.rooms.heart.z) < 7; put(x, gemFloor(x, z) + 1 + R() * .8, z, 1, 5 + R() * 5, h ? [.05, .012, .016] : [.010, .055, .032]); } yield;
  for (let i = 0; i < 12; i++) { const a = R() * 6.3, [x, z] = GEM.pit.at, v = between(-8, 8), u = between(-3, 3), [p, q] = GEM.pit.along; put(x + p * u - q * v, GEM.pit.y + 2 + R() * 5, z + q * u + p * v, 1, 9, [.012, .10, .05]); }
  for (let i = 0; i < 640; i++) { if (i % 60 === 0) yield; const [x, z] = inside(), g = R(), red = Math.hypot(x - GEM.rooms.heart.x, z - GEM.rooms.heart.z) < 7; put(x, gemFloor(x, z) + .3 + R() * (byHall(x, z) ? 11 : 4), z, 2, .03 + R() * .03, red ? [1, .3, .3] : g < .2 ? [1, .92, .6] : [.35, 1, .6]); }
  for (const [x, z, r] of [...GEM.pools, ...GEM.pools]) { const a = R() * 6.3; put(x + Math.cos(a) * r * .6, GEM.water, z + Math.sin(a) * r * .6, 3, .05, [.5, 1, .75]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const air = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: wind, uHigh: { value: 600 } },
    vertexShader: `attribute vec3 info, color; uniform float uTime, uHigh; varying vec3 vC; varying float vSoft, vFlat;
      void main(){ vec3 p = position; float k = info.x, s = info.z * 6.283, a = 1.0; vSoft = k < 1.5 ? 1.0 : 0.0; vFlat = k > .5 && k < 1.5 ? 3.0 : 1.0; vC = color;
        if (k < .5) a = .6 + .75 * pow(.5 + .5 * sin(p.x * .21 + p.z * .16 - p.y * .12 - uTime * .34), 3.0); else if (k < 1.5) { p.x += sin(uTime*.07 + s) * 1.6; p.z += cos(uTime*.06 + s*2.0) * 1.6; a = .7 + .3 * sin(uTime*.2 + s*3.0); }
        else if (k < 2.5) { p += vec3(sin(uTime*.23 + s), sin(uTime*.17 + s*3.0) * .9, cos(uTime*.19 + s*2.0)) * 1.2; a = smoothstep(-.1, 1.0, sin(uTime * (.4 + info.z) + s * 5.0)); }
        else { float t = fract(uTime * .17 + info.z * 11.0); p.y += 6.0 - 78.0 * t * t; a = step(t, .277); }
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float far = -v.z; vC *= a * (1.0 - smoothstep(18.0, 66.0, far) * .85) * (vSoft > .5 ? smoothstep(.8, 6.0, far) : 1.0);
        gl_PointSize = min(uHigh * .7, max(vSoft > .5 ? 0.0 : 1.5, uHigh * info.y / far)); if (vSoft < .5) gl_PointSize = min(gl_PointSize, uHigh * .008); }`,
    fragmentShader: `varying vec3 vC; varying float vSoft, vFlat; void main(){ float d = length((gl_PointCoord - .5) * vec2(1.0, vFlat)) * 2.0, a = vSoft > .5 ? pow(max(0.0, 1.0 - d), 2.0) : 1.0; gl_FragColor = vec4(vC * a, 1.0); }` }));
  air.frustumCulled = false; air.renderOrder = 6; add(air); gem.air = air; yield;
  // The shaft over the hall, daylight in the mouth, and light rising out of the chasm. uv.x runs round, uv.y up.
  const kind = (g, k, x, z) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k, x, z], i * 3); g.setAttribute('sort', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('normal'); return g; };
  const [hx, hz] = GEM.heartAt, [mx, mz] = GEM_DOOR.at(0, .1), turn = GEM.door.turn, list = [], tilt = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (p.getY(i) + 41) * .16); return g; };
  for (const [r0, r1] of [[4.6, 1.1], [2.9, .8], [1.5, .5]]) list.push(kind(tilt(new THREE.CylinderGeometry(r1, r0, 23, 32, 1, true).translate(hx, -29.6, hz)), 0, hx, hz));
  list.push(kind(new THREE.PlaneGeometry(4.6, 5).rotateY(turn + Math.PI).translate(mx, -22, mz), 1, mx, mz)); { const [bx, bz] = GEM_DOOR.at(0, -4.6); list.push(kind(new THREE.CylinderGeometry(1.35, 1.7, 9, 24, 1, true).rotateX(Math.PI / 2).rotateY(turn).translate(bx, -22.5, bz), 2, bx, bz)); }
  const shaft = new THREE.Mesh(mergeGeometries(list), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: wind, uDay: gemDay },
    vertexShader: 'attribute vec3 sort; varying vec3 w, vS; varying vec2 vUv; void main(){ w = position; vUv = uv; vS = sort; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uDay; varying vec3 w, vS; varying vec2 vUv;
      float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float wrap(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float a = mod(i.x, n), b = mod(i.x+1.0, n); return mix(mix(hash(vec2(a,i.y)), hash(vec2(b,i.y)), f.x), mix(hash(vec2(a,i.y+1.0)), hash(vec2(b,i.y+1.0)), f.x), f.y); }
      void main(){ vec3 v = normalize(cameraPosition - w), c; float away = distance(cameraPosition, w);
        if (vS.x < .5) { vec2 q = w.xz - vS.yz - vec2((w.y + 41.0) * .16, 0.0); float mid = pow(abs(dot(normalize(v.xz + 1e-4), normalize(q))), 2.6); c = uDay * vec3(1.0, .92, .66) * mid * (.5 + .5 * wrap(vec2(vUv.x * 15.0, uTime * .07), 15.0) + .3 * wrap(vec2(vUv.x * 38.0, uTime * .13), 38.0)) * (.05 + .13 * vUv.y) * smoothstep(0.0, .12, vUv.y); }
        else if (vS.x < 1.5) { vec2 q = (vUv - vec2(.5, .32)) * vec2(2.2, 2.0); float a = atan(q.y, q.x) / 6.28318; c = uDay * mix(vec3(1.0, .97, .86), vec3(.62, .82, .55), smoothstep(.2, -.35, q.y)) * 1.15 * smoothstep(.92, .62, length(q) + (wrap(vec2(a * 9.0 + 9.0, 3.0), 9.0) - .5) * .25); }
        else { vec2 q = normalize(vec2(dot(w - vec3(vS.y, -22.5, vS.z), vec3(.48, 0.0, -.876)), w.y + 22.5)); c = uDay * vec3(1.0, .95, .80) * .10 * smoothstep(.15, 1.0, vUv.y) * .6 * (.4 + .6 * wrap(vec2(vUv.x * 14.0, uTime * .08), 14.0)); c *= smoothstep(1.0, 5.0, away); }
        gl_FragColor = vec4(c * smoothstep(.4, 2.6, away), 1.0); }` }));
  shaft.renderOrder = 5; shaft.frustumCulled = false; add(shaft); gem.shaft = shaft;
}

// ----- The still green water -----
const gemMirrorAt = { matrix: new THREE.Matrix4(), target: null };
function gemWater(add) {
  const S = .8, pos = [], deep = [], idx = [], id = new Map(), point = (i, k) => { const key = i * 9999 + k; if (id.has(key)) return id.get(key); const x = -262 + i * S, z = -540 + k * S; id.set(key, pos.length / 3); pos.push(x, GEM.water, z); deep.push(GEM.water - gemGround(x, z, true)); return id.get(key); };
  for (let i = 0; i < 72; i++) for (let k = 0; k < 76; k++) { const x = -262 + (i + .5) * S, z = -540 + (k + .5) * S; if (!GEM.pools.some(([a, b, r]) => Math.hypot(x - a, z - b) < r * 1.36) || gemWide(x, z) > 2) continue; const a = point(i, k), b = point(i + 1, k), c = point(i, k + 1), d = point(i + 1, k + 1); idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(idx); gemMirrorAt.target = new THREE.WebGLRenderTarget(480, 270, { type: THREE.HalfFloatType });
  gem.wet = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime: wind, uMirror: { value: gemMirrorAt.target.texture }, uFrom: { value: gemMirrorAt.matrix }, fogColor: { value: scene.fog.color }, uDrops: caveDrops, uLamp: gemLamp.at, uLampColor: gemLamp.color },
    vertexShader: 'attribute float deep; uniform mat4 uFrom; varying vec3 w; varying float vDeep; varying vec4 vM; void main(){ w = position; vDeep = deep; vM = uFrom * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uMirror; uniform float uTime; uniform vec3 fogColor, uLamp, uLampColor; uniform vec4 uDrops[6]; varying vec3 w; varying float vDeep; varying vec4 vM;
      float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      vec3 noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f), du = 6.0*f*(1.0-f); float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1)); return vec3(a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y, du * (vec2(b-a, c-a) + (a-b-c+d)*u.yx)); }
      void main(){
        vec2 s = noise(w.xz * .7 + uTime * .035).yz * .0045 + noise(w.xz * 2.4 - uTime * .06).yz * .003, cell = floor(w.xz / 3.4), at = (cell + .5 + (vec2(hash(cell), hash(cell + 9.0)) - .5) * .5) * 3.4;      // almost a looking-glass; a drip falls now and then
        float rate = .07 + .07 * hash(cell + 3.0), t = fract(uTime * rate + hash(cell + 5.0)) / rate, d = length(w.xz - at), ring = t * .55; s += (w.xz - at) / max(d, .01) * sin((d - ring) * 24.0) * exp(-pow((d - ring) * 5.0, 2.0)) * smoothstep(2.6, .3, t) * smoothstep(1.7, .8, d) * .10;
        for (int i = 0; i < 6; i++) { vec4 e = uDrops[i]; if (e.z > 4.0) continue; vec2 o = w.xz - e.xy; float l = length(o), r = e.z * 1.5; s += o / max(l, .01) * sin((l - r) * 13.0) * exp(-pow((l - r) * 2.4, 2.0)) * .3 * e.w * (1.0 - e.z / 4.0); }
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), v = normalize(cameraPosition - w); float f = .07 + .93 * pow(1.0 - max(dot(n, v), 0.0), 3.0), far = distance(cameraPosition, w), dep = max(vDeep, 0.0);
        vec3 refl = texture2D(uMirror, vM.xy / vM.w + n.xz * vec2(1.0, 1.6) * .24 / (1.0 + far * .05)).rgb;
        vec3 body = mix(vec3(.010, .125, .068), vec3(.002, .040, .024), smoothstep(.2, 1.7, dep)); float net = noise(w.xz * 1.5 + n.xz * 3.0 + uTime * .10).x * noise(w.xz * 2.1 - uTime * .08).x; body += vec3(.05, .42, .22) * smoothstep(.30, .62, net) * .16;      // light moving in the depth
        body += vec3(.06, .50, .28) * exp(-abs(dep - .05) * 18.0) * .30;
        vec3 c = mix(body, refl * vec3(.92, 1.04, .97), clamp(.16 + f * 1.25, 0.0, 1.0)), l = uLamp - w; float ld = length(l); c += uLampColor * pow(max(dot(reflect(-v, n), l / ld), 0.0), 60.0) * .9 / (1.0 + ld * .2);
        gl_FragColor = vec4(mix(c, fogColor, smoothstep(26.0, 80.0, far) * .8), smoothstep(0.0, .05, vDeep) * mix(.40 + f * .55, .93, smoothstep(.05, 1.0, dep)));
        #include <colorspace_fragment>
      }` }))); gem.wet.renderOrder = 3;
}
function gemReflect() {                                // the hall and the lake seen from under the water, for the water to show
  const zone = gemZone(camera.position.x, camera.position.z); if (!gem.wet || !gem.root.visible) return; gem.wet.visible = zone === 1 || zone === 4 || mine.x < -198; if (!gem.wet.visible) return;
  const level = GEM.water, c = camera, m = caveMirrorCam; camera.updateMatrixWorld(); if (c.position.y < level + .02) return;
  m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.makeScale(1, -1, 1).setPosition(0, 2 * level, 0).multiply(c.matrixWorld).multiply(floatFlip); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrix.copy(c.projectionMatrix);
  mirrorPlane.set(UP, -level + .01).applyMatrix4(m.matrixWorldInverse); clipAt.set(mirrorPlane.normal.x, mirrorPlane.normal.y, mirrorPlane.normal.z, mirrorPlane.constant); const e = m.projectionMatrix.elements;
  clipQ.set((Math.sign(clipAt.x) + e[8]) / e[0], (Math.sign(clipAt.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clipAt.multiplyScalar(2 / clipAt.dot(clipQ)); e[2] = clipAt.x; e[6] = clipAt.y; e[10] = clipAt.z + 1 - .002; e[14] = clipAt.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
  gemMirrorAt.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  const T = gemMirrorAt.target, w = Math.max(160, worldTarget.width >> 1), h = Math.max(90, worldTarget.height >> 1); if (T.width !== w || T.height !== h) T.setSize(w, h);
  const due = renderer.shadowMap.needsUpdate, was = sight.value, less = gem.root.children.filter(o => o.visible && o.isGroup && o !== gem.zones[zone]); renderer.shadowMap.needsUpdate = false; m.layers.set(2); m.layers.enable(1); gem.wet.visible = gem.air.visible = false; for (const o of less) o.visible = false; sight.value = -9;
  renderer.setRenderTarget(T); renderer.render(scene, m); sight.value = was; gem.wet.visible = gem.air.visible = true; for (const o of less) o.visible = true; renderer.shadowMap.needsUpdate = due;
}

// ----- What the miners left behind -----
function* gemTools(add, R, between) {
  const list = [], wood = 0x6b4c2e, dark = 0x49331f, iron = 0x5a5654, rust = 0x7a4a2c, put = (g, x, z, y = 0, ry = 0, rx = 0, rz = 0, s = 1) => list.push(g.applyMatrix4(matrix(V(x, gemFloor(x, z) + y, z), ry, s, rx, rz))), box = (w, h, d, c) => paint(new THREE.BoxGeometry(w, h, d), c), rod = (r, l, c, n = 6) => paint(new THREE.CylinderGeometry(r, r, l, n), c);
  // The rails: from the lantern room to the edge of the chasm, where they end in the air.
  const line = [[-177.6, -537.4], [-181, -541], [-184.2, -547], [-184.6, -552], [-184.3, -557], [-187.1, -561], [-188.3, -563.2]], path = eastCurve(line), run = []; let from = null; for (const p of path) { if (!from || Math.hypot(p[0] - from[0], p[1] - from[1]) >= .72) { run.push(p); from = p; } }
  for (let i = 0; i < run.length; i++) { const p = run[i], q = run[Math.min(run.length - 1, i + 1)], o = run[Math.max(0, i - 1)], turn = Math.atan2(q[0] - o[0], q[1] - o[1]); if (i !== 9 && i !== 17) put(box(1.15 + between(-.1, .1), .09, .17, i % 3 ? wood : dark), p[0], p[1], .035, turn + between(-.07, .07));
    if (i < run.length - 1) for (const s of [-1, 1]) { const at = r => [r[0] + Math.cos(turn) * .36 * s, r[1] - Math.sin(turn) * .36 * s], [ax, az] = at(p), [bx, bz] = at(q), a = V(ax, gemFloor(p[0], p[1]) + .13, az), b = V(bx, gemFloor(q[0], q[1]) + .13, bz), l = a.distanceTo(b); list.push(box(.055, .085, l + .06, i % 4 ? iron : rust).applyMatrix4(matrixOf(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), b.sub(a).normalize()), V(1, 1, 1)))); } }
  yield;
  // A cart, still loaded.
  { const x = -181.4, z = -541.6, t = .53, parts = [box(1.0, .08, 1.5, dark).translate(0, .42, 0), ...[-1, 1].flatMap(s => [box(.07, .62, 1.56, wood).rotateZ(-.12 * s).translate(.54 * s, .74, 0), box(1.02, .62, .07, wood).rotateX(.1 * s).translate(0, .74, .76 * s), box(.09, .05, 1.62, iron).translate(.58 * s, 1.05, 0), box(.05, .68, .09, iron).rotateZ(-.12 * s).translate(.58 * s, .74, .4), box(.05, .68, .09, iron).rotateZ(-.12 * s).translate(.58 * s, .74, -.4)]), ...[-1, 1].flatMap(s => [-1, 1].map(k => paint(new THREE.CylinderGeometry(.2, .2, .07, 12).rotateZ(Math.PI / 2), iron).translate(.42 * s, .26, .45 * k)))]; put(merge(parts), x, z, 0, t); gem.solids.push([x, z, .8]); gem.cart = [x, gemFloor(x, z), z, t]; }
  // Props of split logs hold up the roof along the way in.
  for (const [x, z, turn, h] of [[-166.6, -527.8, .55, 2.9], [-172.6, -532.6, .85, 3.1], [-184.7, -550.4, .02, 2.9], [-175.8, -536.4, .9, 3.2]]) { const c = Math.cos(turn), s = Math.sin(turn), w = 1.42; for (const k of [-1, 1]) { const X = x + s * w * k, Z = z - c * w * k; put(rod(.12, h + .3, wood, 7), X, Z, h / 2 - .1, 0, between(-.03, .03), between(-.03, .03)); gem.solids.push([X, Z, .14]); } put(paint(new THREE.CylinderGeometry(.14, .15, w * 2 + .8, 7).rotateX(Math.PI / 2), dark), x, z, h, Math.PI - turn - Math.PI / 2 + Math.PI / 2, .02); }
  yield;
  // The table by the wall with the lantern on its post, the pick, the shovel, a bucket, a box, a ladder up to nothing.
  { const lx = gem.lantern.x, lz = gem.lantern.z, y = gem.lantern.y - gemFloor(lx, lz); put(rod(.07, y + .9, dark), lx - .32, lz - .32, (y + .5) / 2); put(box(.62, .06, .06, dark), lx - .12, lz - .12, y + .42, -.785); put(rod(.012, .2, iron), lx, lz, y + .3); gem.solids.push([lx - .3, lz - .3, .2]); for (const [dx, dz] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) put(box(.025, .3, .025, iron), lx + dx, lz + dz, y); put(paint(new THREE.ConeGeometry(.2, .14, 4).rotateY(.785), iron), lx, lz, y + .22); put(box(.26, .04, .26, iron), lx, lz, y - .16);
    const head = merge([paint(new THREE.CylinderGeometry(.03, .045, .34, 5).rotateZ(1.45).translate(.18, -.02, 0), iron), paint(new THREE.CylinderGeometry(.045, .012, .34, 5).rotateZ(1.7).translate(-.18, -.02, 0), iron)]), pick = merge([rod(.026, .95, wood).translate(0, -.45, 0), head]); put(pick.clone(), -185.6, -539.4, .95, .7, .35, 0); put(pick.clone(), -180.1, -544.6, .05, 2, 1.5, .4);
    put(merge([rod(.024, 1.1, wood).translate(0, .3, 0), box(.24, .3, .03, iron).translate(0, -.36, .02)]), -186.1, -540.4, .55, 1.4, .3, .1); const crate = (w, h, d) => merge([box(w, h, d, wood), ...[-1, 1].flatMap(s => [box(w + .04, .07, d + .04, dark).translate(0, s * h * .36, 0)])]); put(crate(.8, .5, .55), -177.4, -544.4, .25, .4); put(crate(.6, .42, .5), -177.2, -544.5, .71, .75); put(crate(.7, .5, .6), -176, -543.3, .25, 1.2); gem.solids.push([-177.4, -544.4, .55], [-176, -543.3, .5]);
    const bucket = paint(new THREE.CylinderGeometry(.19, .15, .32, 9, 1, true), wood); put(merge([bucket, paint(new THREE.TorusGeometry(.19, .014, 4, 12).rotateX(Math.PI / 2).translate(0, .1, 0), iron), paint(new THREE.CircleGeometry(.15, 9).rotateX(-Math.PI / 2).translate(0, -.12, 0), dark)]), -183.2, -545.2, .16, 0); put(paint(new THREE.TorusGeometry(.2, .035, 5, 14).rotateX(Math.PI / 2), 0xa08a5c), -178.4, -545.0, .05); put(paint(new THREE.TorusGeometry(.17, .035, 5, 14).rotateX(Math.PI / 2 + .1), 0x9a8456), -178.36, -545.02, .11);
    for (const s of [-1, 1]) put(rod(.035, 3.6, wood), -187 + .02 * s, -543.4 + .24 * s, 1.72, 0, 0, -.2); for (let i = 0; i < 9; i++) if (i !== 5) put(paint(new THREE.CylinderGeometry(.022, .022, .5, 5).rotateX(Math.PI / 2), dark), -187 - .36 + .078 * i + .02, -543.4, .28 + i * .37);
    // On the far bank: a stool of stone, a broken lantern, and the last pick, driven into the rock. Somebody stopped here.
    put(pick.clone(), -200.6, -575.8, .9, .6, 2.6, .3); put(pick.clone(), -204.2, -536.6, .92, 2.2, .28, .1); }
  yield; const g = yield* mergeSlowly(list), m = add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })), 0); m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.userData.kind = 1;
  // The flame, and the stones in the cart.
  { const f = add(new THREE.Mesh(new THREE.OctahedronGeometry(.075, 0).scale(1, 1.7, 1).translate(gem.lantern.x, gem.lantern.y, gem.lantern.z), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, .5) })), 0); gem.flame = f; }
  { const [x, y, z, t] = gem.cart, load = []; for (let i = 0; i < 30; i++) { const a = between(-.36, .36), b = between(-.6, .6), h = .78 + .2 * (1 - Math.hypot(a / .4, b / .66)) + R() * .08; load.push({ at: V(x + a * Math.cos(t) + b * Math.sin(t), y + h, z - a * Math.sin(t) + b * Math.cos(t)), way: V(between(-1, 1), between(.1, 1), between(-1, 1)).normalize(), wide: between(.05, .1), tall: between(.18, .36), tone: R() < .3 ? GEM_TONES.mint : GEM_TONES.bright, glow: .95 }); } add(gemMesh(load, gemMat), 0); }
}

// ----- Outside: a crag at the end of the Fell track, with green light in its mouth -----
{                                                      // what stands in the way of feet; the tunnel between is free
  for (const [x, z, r] of [[-3.1, -.6, 1.35], [3.2, -.7, 1.4], [-4.9, -2.2, 2.6], [5, -2.4, 2.7], [-7.7, -4.8, 2.6], [7.8, -5.3, 2.7], [-4.4, -6.2, 2.7], [4.5, -6.6, 2.8], [-6.3, -9.4, 3.9], [6.2, -10, 3.9], [-3.4, -10, 1.8], [2.9, -10, 1.6], [-1.6, -15, 3.2], [3.4, -13.4, 2.6], [-4.6, -13, 2.2]]) solids.push([...GEM_DOOR.at(x, z), r]);
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) solids.push([...GEM_DOOR.at(s * 2.3 - .06 * k, -.9 - k * 1.1), .62]);
}
function* buildCrag() {
  const G = GEM_TONES, stones = [], hue = [G.bright, G.mint, G.deep, G.leaf]; let own = 5077; const R = () => (own = (own * 16807) % 2147483647) / 2147483647, between = (a, b) => a + R() * (b - a);
  const box = [GEM_DOOR.at(-12, -18.5), GEM_DOOR.at(12, -18.5), GEM_DOOR.at(-12, 2.2), GEM_DOOR.at(12, 2.2)], lo = i => Math.min(...box.map(p => p[i])), hi = i => Math.max(...box.map(p => p[i]));
  const shape = yield* carve(cragField, [lo(0), -.9, lo(1)], [hi(0), 15.6, hi(1)], .52, .7, (p, a, b, c, d) => Math.max(p[a * 3 + 1], p[b * 3 + 1], p[c * 3 + 1], p[d * 3 + 1]) > -.35), pos = new Float32Array(shape.pos); yield;
  // Stones grow where the rock is: from the middle of the mouth outwards, up its brow and among the slabs.
  const grow = (a, b, c, way, tall, n, tone, glow, stout = 1) => { const [X, Z] = GEM_DOOR.at(a, c), w = GEM_DOOR.at(way[0], way[2]), up = V(w[0] - GEM.door.x, way[1], w[1] - GEM.door.z).normalize(), at = V(X, b, Z); for (let k = 0; k < 60 && cragField(at.x, at.y, at.z) < .05 && at.y > -.1; k++) at.addScaledVector(up, -.12); const side = V(0, 0, 0);
    for (let i = 0; i < n; i++) { const o = Math.sqrt(i / n), s = i ? tall * (.95 - .6 * o) * between(.6, 1.1) : tall, q = i * 2.4 + a; side.set(Math.cos(q), .001, Math.sin(q)).cross(up).normalize(); const dir = up.clone().applyAxisAngle(side, i ? .2 + o * .85 : .05); stones.push({ at: at.clone().addScaledVector(side.clone().cross(up), i ? -tall * .13 * o : 0).addScaledVector(dir, -s * .16), way: dir, wide: s * between(.09, .125) * stout, tall: s, tone: R() < .2 ? G.mint : tone, glow: glow * between(.8, 1.2) }); } return at; };
  const lamps = [];
  for (const [a, b, c, way, tall, n, tone, glow] of [
    [-3.5, 1.2, 1.9, [-.32, 1, .25], 3.9, 9, 0, 1.1], [3.9, 1, 1.7, [.4, 1, .3], 2.7, 8, 2, 1.05], [-1.9, 5.2, .2, [-.28, .75, 1], 1.5, 7, 1, 1.1], [1.9, 4.9, .3, [.3, .6, 1], 1.3, 7, 0, 1.1], [.2, 5.6, .2, [0, .9, 1], 1.8, 7, 0, 1.2],
    [-4.6, 7.8, -2.6, [-.5, 1, .45], 3.6, 9, 0, 1.0], [2.9, 9.4, -4.6, [.35, 1, .3], 3.3, 9, 2, 1.0], [6.9, 5.2, -3.2, [.7, .8, .6], 2.3, 8, 0, .95], [-7.4, 4.6, -3.2, [-.7, .7, .7], 1.9, 7, 1, .95], [.3, 13.8, -7.6, [-.08, 1, .12], 4.6, 9, 0, 1.15], [5.2, 9, -8.4, [.6, 1, -.1], 2.4, 7, 0, .95],
    [-9.4, .8, -1.6, [-.4, 1, .6], 1.1, 6, 0, 1], [9, .8, -2, [.4, 1, .5], 1.3, 6, 1, 1], [-5.6, .5, 1.2, [-.2, 1, .6], .9, 6, 0, 1], [5.4, .6, 1, [.2, 1, .7], .8, 5, 2, 1], [-1.75, .4, -1.8, [.7, 1, .4], .7, 5, 1, 1.2], [1.8, .3, -3, [-.7, 1, .3], .8, 5, 0, 1.2], [-1.6, 2.6, -4.6, [1, .1, .3], .7, 5, 0, 1.2], [1.5, 2.8, -6.4, [-1, .1, .4], .6, 5, 1, 1.1]
  ]) { const at = grow(a, b, c, way, tall, n, hue[tone], glow); lamps.push([at.x, at.y + tall * .4, at.z, .5 + tall * .5]); yield; }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = between(4.2, 8.5), x = Math.sin(a) * r, z = 2.8 + Math.abs(Math.cos(a)) * (r - 3), [X, Z] = GEM_DOOR.at(x, z); if (Math.abs(x) < 2.3 || Math.abs(x + z * .15) < 2 || roadGap(X, Z) < 2) continue; for (let k = 0; k < 4; k++) stones.push({ at: V(X + Math.cos(k * 2) * .12, -.08, Z + Math.sin(k * 2) * .12), way: V(Math.cos(k * 2) * .5 * (k ? 1 : .1), 1, Math.sin(k * 2) * .5 * (k ? 1 : .1)).normalize(), wide: k ? .05 : .075, tall: k ? between(.2, .4) : between(.45, .85), tone: k % 2 ? G.mint : G.bright, glow: 1.1 }); }      // the first ones, out in the grass
  const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.BufferAttribute(pos, 3)); base.setIndex(shape.idx); yield* smoothNormals(base);
  const n = pos.length / 3, nor = base.attributes.normal.array, lit = new Float32Array(n * 3), col = new Float32Array(n * 3), way = new Float32Array(n * 3), mo = new Float32Array(n), c = new THREE.Color(), grey = new THREE.Color(0x8d8a80), dark = new THREE.Color(0x5b5a56), warm = new THREE.Color(0x92806a), moss = new THREE.Color(0x4e6a2b), black = new THREE.Color(0x040605);
  for (let i = 0; i < n; i++) { const X = pos[i * 3], y = pos[i * 3 + 1], Z = pos[i * 3 + 2], [x, z] = GEM_DOOR.to(X, Z), up = nor[i * 3 + 1], k = lump3(X * .5, y * .6, Z * .5), bed = Math.sin(y * 1.9 + x * .3 + k * 1.4), within2 = z < -.6 && Math.abs(x) < 2.4 && y < 4.4; let g = 0, wx = 0, wy = 0, wz = 0;
    c.copy(grey).lerp(bed > .3 ? warm : dark, .45 + k * .3).multiplyScalar(.95 + k * .25).lerp(moss, melt(up + k * .45 + (y < .6 ? .2 : 0), .45, .85) * .95 * (within2 ? 0 : 1)); if (within2) c.multiplyScalar(.75).lerp(black, melt(-z, 7.5, 12.5));
    for (const [a, b, e, p] of lamps) { const dx = a - X, dy = b - y, dz = e - Z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 60) continue; const d = Math.sqrt(d2) || .1, f = p * .42 * clamp((nor[i * 3] * dx + nor[i * 3 + 1] * dy + nor[i * 3 + 2] * dz) / d + .55, 0, 1) * (1 - d / 7.8) ** 2 / (1 + d2 * .22); g += f; wx += dx / d * f; wy += dy / d * f; wz += dz / d * f; }
    if (within2) g += .5 * melt(-z, .4, 3) * melt(-z, 11, 6); lit.set([g * .10, g * .95, g * .42], i * 3); const w = Math.max(g, .01); way.set([wx / w, wy / w, wz / w], i * 3); col.set([c.r, c.g, c.b], i * 3); mo[i] = clamp(k * 1.4 - .5, 0, 1) * (z < -.6 ? 1 : .35); if (i % 60 === 0) yield; }
  for (const [name, a, m] of [['lit', lit, 3], ['way', way, 3], ['color', col, 3], ['moss', mo, 1], ['thin', new Float32Array(n), 1]]) base.setAttribute(name, new THREE.BufferAttribute(a, m)); yield;
  const lift = rise(GEM.door.x, GEM.door.z), rock = new THREE.Mesh(base, caveRock(false)), gems = gemMesh(stones, gemMatOut); base.computeBoundingSphere(); rock.castShadow = rock.receiveShadow = true; gems.position.y = lift; gems.frustumCulled = false; gem.crag = rock; gem.out.add(gems); gem.crystalsOut = gems;
  for (const o of [rock, gem.root, gem.out]) o.userData.burn = 'keep';      // hook: nuke
  rock.visible = false; scene.add(rock);               // straight in the scene, so it follows the ground it stands on
  // Bare trodden ground in the mouth, and the glow in it.
  { const p2 = [], col2 = [], nor2 = [], idx = [], uv = []; for (let k = 0; k <= 22; k++) for (let j = 0; j <= 6; j++) { const z = 2.6 - k * .7, x = (j / 3 - 1) * (z > 0 ? 1.9 + z * .25 : 3.3), [X, Z] = GEM_DOOR.at(x - (z < 0 ? -z * .05 : 0), z); p2.push(X, .03 + .03 * Math.sin(j * 2 + k), Z); nor2.push(0, 1, 0); uv.push(X * .28, Z * .28); const d = .8 - .78 * melt(-z, 1, 11), g = melt(-z, 0, 3) * melt(-z, 11, 6) * .14; col2.push(.50 * d, .47 * d + g, .42 * d + g * .4); if (k && j) { const q = k * 7 + j; idx.push(q - 8, q - 1, q - 7, q - 7, q - 1, q); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col2, 3)); g.setIndex(idx.reverse()); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: caveRockTex, vertexColors: true })); m.receiveShadow = true; m.position.y = 0; m.visible = false; scene.add(m); gem.sill = m; }
  { const p3 = [], info = []; for (const [a, b, z, s, k] of [[0, 1.9, -1.8, 5.5, .30], [0, 1.6, -4.5, 5, .34], [0, 2.4, .4, 8, .13], [-3.8, 2.4, 1.7, 5, .16], [4.2, 1.8, 1.6, 4, .13], [.2, 6.4, .6, 4.5, .12], [.3, 15.6, -7.6, 7, .13], [-4.8, 9.2, -2.2, 5, .11], [3, 10.8, -4.4, 5, .11]]) { const [X, Z] = GEM_DOOR.at(a, z); p3.push(X, b + lift, Z); info.push(s, k, a); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p3, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: wind, uHigh: { value: 600 }, uK: { value: 1 }, uFog: gemMatOut.uniforms.uFog }, vertexShader: `attribute vec3 info; uniform float uTime, uHigh, uK; uniform vec2 uFog; varying float vA; void main(){ vec4 v = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = min(uHigh * .8, uHigh * info.x / -v.z); vA = info.y * uK * (.85 + .15 * sin(uTime * .8 + info.z * 2.0)) * smoothstep(1.5, 6.0, -v.z) * (1.0 - smoothstep(uFog.x, uFog.y, -v.z)); }`, fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.0; gl_FragColor = vec4(vec3(.10, 1.0, .46) * vA * pow(max(0.0, 1.0 - d), 2.0), 1.0); }' })); m.frustumCulled = false; m.renderOrder = 6; gem.out.add(m); gem.halo = m; }
}

// ----- Growing it while you come nearer -----
const gemWork = (key, make, ms, done) => { gem[key] ||= make(); const until = performance.now() + ms; while (performance.now() < until) if (gem[key].next().done) { gem[key] = null; done(); return true; } return false; };
function growGem(ms) { if (!gem.built) gemWork('work', buildGem, ms, () => { gem.built = true; }); }
function growCrag(ms) { if (!gem.outside) gemWork('outWork', buildCrag, ms, () => { gem.outside = true; }); }
// Each kind of surface is drawn once, small and unseen, while you are still outside, so the graphics card has its programs ready.
function warmGem() {
  if (gem.warming) return; if (!gem.toWarm) { gem.toWarm = []; gem.root.traverse(o => { if (o.isMesh || o.isPoints) gem.toWarm.push(o); }); gem.warmCam = new THREE.PerspectiveCamera(80, 1, .1, 200); gem.warmCam.position.set(-212, -30, -533); gem.warmCam.lookAt(-223, -36, -525); gem.warmCam.layers.set(2); gem.warmTarget = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType }); gem.warming = true; gem.root.visible = true; renderer.compileAsync(gem.root, gem.warmCam, scene).then(() => { gem.warming = false; }, () => { gem.warming = false; }); gem.root.visible = false; return; }
  const next = gem.toWarm.shift(); if (!next) { gem.warm = true; gem.warmTarget.dispose(); return; }
  const hidden = []; gem.root.traverse(o => { if ((o.isMesh || o.isPoints) && o !== next && o.visible) { o.visible = false; hidden.push(o); } }); const old = renderer.getRenderTarget(), due = renderer.shadowMap.needsUpdate, culled = next.frustumCulled;
  gem.root.visible = true; next.frustumCulled = false; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(gem.warmTarget); renderer.render(scene, gem.warmCam); renderer.setRenderTarget(old); renderer.shadowMap.needsUpdate = due; next.frustumCulled = culled; for (const o of hidden) o.visible = true; gem.root.visible = false;
}

// ----- Walking in it -----
const GEM_IN = -6.4, GEM_OUT = -4.9;                    // how far into the tunnel the one becomes the other
function walkGem(a) {
  if (a.fall) return; const x0 = a.x, z0 = a.z;
  for (let i = 0; i < 4; i++) { const g = gemOpen(a.x, a.z) + .5; if (g <= 0) break; const e = .12, gx = gemOpen(a.x + e, a.z) - gemOpen(a.x - e, a.z), gz = gemOpen(a.x, a.z + e) - gemOpen(a.x, a.z - e), l = Math.hypot(gx, gz) || 1; a.x -= gx / l * g; a.z -= gz / l * g; }
  for (const [x, z, r] of gem.solids) { const dx = a.x - x, dz = a.z - z, m = r + .22 * (a.girth || .55) / .55; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d < m && d > .001) { a.x = x + dx / d * m; a.z = z + dz / d * m; } }
  let bed = gemFloor(a.x, a.z); a.base ??= bed; const top = GEM.water, wet = bed < top, stand = wet ? Math.max(bed, top - SWIM_DEEP) : bed;
  if (stand > a.base + a.y + 1.15 && a.gemAt) { [a.x, a.z] = a.gemAt; bed = gemFloor(a.x, a.z); }                      // a cliff: nobody walks up it
  else if (stand < a.base - 1.3) { a.y += a.base - stand; a.base = stand; a.swim = false; a.wet = 0; }        // over the edge of the gallery: a real fall
  else if (stand > a.base + .7 && a.y > 0) { a.y = Math.max(0, a.y - (stand - a.base)); a.base = stand; }
  a.gemAt = [a.x, a.z];
  if (bed < top && isPlayer(a)) settle(a, top, bed); else { a.swim = false; a.wet = 0; a.base += (bed - a.base) * .3; }
  if (a.wet > .05 && a.y < .1 && a.speed > .3) { a.step = (a.step || 0) + a.speed * .025; if (a.step > .7) { a.step = 0; caveRing(a.x, a.z, a.swim ? .55 : .3); } }
  if (a.y > .1) { let h = 1.9; while (h < 26 && gemShape(a.x, a.base + h, a.z) < -.4) h += .4; if (a.y > h - 1.9 && h - 1.9 > 0) { a.y = Math.max(0, h - 1.9); a.vy = Math.min(0, a.vy); } }
}
function gemStep() {                                   // from the tunnel in the rocks into the cave, and back
  const a = mine, z = GEM_DOOR.to(a.x, a.z), side = Math.abs(z[0]) < 3; if (!side || z[1] > 1 || z[1] < -12 || a.house || a.tower || a.dive || a.fall || menu) return;
  if (a.mount) { if (!a.cave && z[1] < .4) { const [x, y] = GEM_DOOR.at(0, 3.4); a.x = x; a.z = y; getOff({ x, z: y }); tell('No horse will go in there'); } return; }
  if (!a.cave && z[1] < GEM_IN && a.y < 2 && !a.fly) {
    if (!gem.built) { const [x, y] = GEM_DOOR.at(z[0], GEM_IN); a.x = x; a.z = y; gem.dim = Math.min(1, gem.dim + .06); growGem(30); return; }      // only if you ran faster than it grew
    a.cave = true; a.base = (a.base || 0) + gemFloor(a.x, a.z); a.gemAt = null; if (view.base !== null) view.base += gemFloor(a.x, a.z); gem.eye += gemFloor(a.x, a.z); gem.dim = Math.max(gem.dim, .4); if (!gem.told) { gem.told = true; banner('The Emerald Cave', 'The light is in the stone'); }
  } else if (a.cave && z[1] > GEM_OUT && a.z < -400) { a.cave = false; const y = gemFloor(a.x, a.z); a.base = 0; view.base = 0; gem.eye -= y; gem.dim = Math.max(gem.dim, .4); a.swim = false; a.wet = 0; }
}
const gemHeard = a => { if (a.cave && a.z < -400 && a.to && Math.abs(a.to.base - (a.base || 0)) > 3) { a.y = Math.max(0, (a.base || 0) + a.y - a.to.base); a.base = a.to.base; } };      // a friend jumping off the gallery falls; they do not flicker

// ----- The camera, in here and round the crag -----
const gemWay = V(0, 0, 0);
function gemView(look, dt) {
  const a = mine, inside = gemHere(a), [lx, lz] = GEM_DOOR.to(a.x, a.z), byCrag = !a.cave && gem.outside && !a.house && !a.fly && Math.hypot(lx, lz + 6) < 24; if (!inside && !byCrag) return false;
  darken(crawl.k > 0 ? crawl.k : gem.dim); const high = (a.base || 0) + (a.y < 1.2 ? a.y * .6 : a.y - .48) + (a.swim ? .85 + .95 - 1.25 : 0); if (!gem.seen || Math.abs(gem.eye - high) > 16) gem.eye = high; gem.seen = true; gem.eye += (high - gem.eye) * Math.min(1, dt * (a.y > 1.2 ? 14 : 7)); view.base = a.base || 0;
  if (!inside && Math.abs(lx) > 9 && lz > 3) { view.rock = Math.min(dist, 9); }
  look.set(a.x, gem.eye + 1.25, a.z); const tall = a.size > 1 && !inside ? a.size : 1; look.y += (tall - 1) * 1.25;
  // In a narrow place the view comes nearer and lower.
  const room = inside ? melt(-gemWide(a.x, a.z), 2.6, .9) : melt(lz, .5, -3) * (Math.abs(lx) < 2.6 ? 1 : 0), far = Math.min(dist * (inside ? 1 : tall), inside ? 7.2 - 3.4 * room : 14 * tall - (10.2 * room)), tip = pitch + (clamp(pitch, -.2, .22) - pitch) * room, at = camera.position;
  at.set(look.x + Math.sin(yaw) * Math.cos(tip) * far, look.y + Math.sin(tip) * far, look.z + Math.cos(yaw) * Math.cos(tip) * far); const way = gemWay.copy(at).sub(look).normalize(); let t = .2;
  for (let i = 0; i < 30 && t < far; i++) { const x = look.x + way.x * t, y = look.y + way.y * t, z = look.z + way.z * t, q = -(inside ? gemField(x, y, z) : cragField(x, y, z)) - (inside ? .42 - .12 * room : .3); if (q < .03) break; t += Math.max(q * .75, .05); }
  t = Math.min(t, far); view.rock = t < view.rock ? t : view.rock + (t - view.rock) * Math.min(1, dt * 3.5); at.copy(look).addScaledVector(way, Math.max(.5, view.rock));
  const low = inside ? Math.max(byChasm(at.x, at.z) ? -99 : gemGround(at.x, at.z, true) + .35, a.x < -196 && a.base < -34 ? GEM.water + .3 : -99) : .35; if (at.y < low) at.y = low;
  return true;
}

// ----- Every frame -----
const gemHaze = new THREE.Color(0x06180f), gemUp = new THREE.Color(0x5fae86), gemDown = new THREE.Color(0x14301f), gemSun = new THREE.Color(0xbff0cf), gemRed = new THREE.Color(0x1a0608);
function updateGem(dt, time) {
  const a = mine, [lx, lz] = GEM_DOOR.to(a.x, a.z), away = vale.shown || a.cave && a.z > -400 ? 1e9 : Math.hypot(lx, lz); gem.dim = Math.max(0, gem.dim - dt * 2.4);
  if (!a.cave) { if (away < 420 && !gem.outside && !menu) growCrag(away < 200 ? 6 : 2.5); if (away < 210 && !menu && gem.outside && !gem.built) growGem(away < 25 ? 14 : away < 90 ? 7 : 3); if (gem.built && !gem.warm && !menu && away < 160) warmGem(); }
  if (away < 40) gemStep();
  const inside = gemHere(a), shown = gem.outside && !a.cave && !vale.shown && !doomsday.ruined || gem.outside && !a.cave && !vale.shown, cam = Math.hypot(camera.position.x - GEM.door.x, camera.position.z - GEM.door.z), near = shown && cam < Math.min(300, scene.fog.far + 20) + day.view * 700;
  if (gem.outside) { gem.crag.visible = near; gem.sill.visible = near && cam < 90; gem.out.visible = near; if (near) { gemMatOut.uniforms.uFog.value.set(scene.fog.near, scene.fog.far); gem.halo.material.uniforms.uHigh.value = worldTarget.height; gem.halo.material.uniforms.uK.value = .5 + .75 * day.dark; } }
  if (!inside && !(near && cam < 26)) gem.seen = false;
  const torch = [mine, ...bodies()].filter(b => (inside ? gemHere(b) : !b.cave) && b.torchUp > .05 && !b.dead); if (inside || near) { if (torch.length) { gemLamp.at.value.copy(torchLight(torch[0])); if (!inside) gemLamp.at.value.y += rise(torch[0].x, torch[0].z); gemLamp.color.value.setRGB(1, .33, .045).multiplyScalar(torch[0].torchUp * 1.5); } else gemLamp.color.value.setScalar(0); }
  gem.root.visible = inside && gem.built; if (!inside) return false;
  if (!gem.built) growGem(1e9);
  for (const d of caveDrops.value) d.z += dt;
  if (!cave.was) { cave.was = true; bits.layers.enable(2); spots.layers.enable(2); puddleMesh.layers.enable(2); for (const l of [far, chunks]) for (const m of l) m.visible = false; }
  const red = melt(Math.hypot(a.x - GEM.rooms.heart.x, a.z - GEM.rooms.heart.z), 8, 4), wave = .9 + .1 * Math.sin(time * .34); scene.fog.color.copy(gemHaze).lerp(gemRed, red * .7); scene.fog.near = 14; scene.fog.far = 82; hemi.color.copy(gemUp); hemi.groundColor.copy(gemDown); hemi.intensity = 1.35 * wave; sun.color.copy(gemSun); sun.intensity = .7; sunAt.set(1.6, 14, 1.2);
  gemDay.value.setRGB(1, .97, .88).lerp(tmpColor.setRGB(.20, .30, .46), day.dark).multiplyScalar((1 - .08 * Math.sin(time * .6) * Math.sin(time * .23)) * (doomsday.ruined ? .35 : 1)); gem.air.material.uniforms.uHigh.value = worldTarget.height;
  const zone = gemZone(camera.position.x, camera.position.z), sees = GEM_SIGHT[zone]; gem.zones.forEach((g, i) => { g.visible = sees.includes(i); });
  // The three lamps: torches first, then the nearest stones.
  for (const l of gem.lamps) l.gap = (l.at.x - a.x) ** 2 + (l.at.z - a.z) ** 2 + (l.flame ? -30 : 0); gem.lamps.sort((p, q) => p.gap - q.gap); const n = Math.min(2, torch.length);
  for (let i = 0; i < 3; i++) { const light = candleLights[i], t = i < n ? torch[i] : null, l = gem.lamps[i - n];
    if (t) { light.color.set(0xff9a3c); light.position.copy(torchLight(t)); light.distance = 23; light.decay = .72; light.intensity = t.torchUp * 4.4 * (1 + Math.sin(time * 13) * .05 + Math.sin(time * 29) * .04); }
    else { light.color.copy(l.color); light.position.copy(l.at); light.distance = l.flame ? 13 : 10; light.decay = 1.3; light.intensity = l.power * (l.day ? 1 - .75 * day.dark : 1) * melt(l.gap, l.flame ? 80 : 100, 20) * (l.flame ? 1 + Math.sin(time * 11) * .06 + Math.sin(time * 23) * .05 : .85 + .15 * Math.sin(time * .7 + l.at.x)); } }
  gem.flame.scale.setScalar(1 + .12 * Math.sin(time * 17) + .08 * Math.sin(time * 31));
  return true;
}
const gemPool = () => gemHere(mine) ? GEM.water : CAVE.y + POOL_TOP;
