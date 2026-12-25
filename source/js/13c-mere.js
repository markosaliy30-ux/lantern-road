// ---------- The mere: its water, the whirlpool, and everything the current carries ----------
// One set of sums (`current`, `dip`) moves the water you see, the leaves on it and whoever swims in it.
const FUNNEL = 3.3;                                    // how far the water has sunk at the lip of the hole
const dip = r => FUNNEL * Math.pow(LAKE.mouth / Math.max(r, LAKE.mouth), 1.25) * (1 - melt(r, 13, 34));
const swell = (x, z, t) => (Math.sin(x * .62 + t * 1.15) + Math.sin(z * .81 - t * .9 + x * .2)) * .022;
const waterTop = (x, z) => LAKE.y - dip(whirlGap(x, z)) + swell(x, z, wind.value);
// Metres per second round the middle, and in towards it: a lazy drift by the shore, a grip near the hole.
const swirlAt = r => .2 + 7 / (r + 1) + 5 * Math.exp((LAKE.mouth - r) / 1.4), pullAt = r => .14 + 4.4 / (r + 1) + 2.4 * Math.exp((2 - r) / 1.1);
function current(x, z) {
  const dx = x - LAKE.x, dz = z - LAKE.z, r = Math.hypot(dx, dz) || .01, k = melt(-lakeGap(x, z), .3, 5), s = swirlAt(r) * k / r, p = pullAt(r) * k / r;
  return [-dz * s - dx * p, dx * s - dz * p];
}
const swimmers = { value: Array.from({ length: 5 }, () => new THREE.Vector4(999, 999, 0, 0)) };     // rings and wakes round each body in the water
const lampOnWater = { at: { value: V(0, -99, 0) }, color: { value: new THREE.Color(0, 0, 0) } };
const NOISE_GL = `
  float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  vec3 noise(vec2 p){
    vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f), du = 6.0*f*(1.0-f);
    float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
    return vec3(a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y, du * (vec2(b-a, c-a) + (a-b-c+d)*u.yx));
  }
  float around(vec2 p, float n){                       // noise that closes on itself after n steps, for going round a circle
    vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f); float x0 = mod(i.x, n), x1 = mod(i.x + 1.0, n);
    return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), u.x), mix(hash(vec2(x0, i.y+1.0)), hash(vec2(x1, i.y+1.0)), u.x), u.y);
  }`;
const mereMat = new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide,
  uniforms: { uTime: wind, uLight: daylight, uTop: skyLook.top, uSun: skyLook.sun, uGlow: skyLook.glow, uMoon: skyLook.moon, uStars: skyLook.stars, uSwim: swimmers, uLamp: lampOnWater.at, uLampColor: lampOnWater.color,
    fogColor: { value: scene.fog.color }, uFog: { value: new THREE.Vector2(38, 115) }, uAt: { value: new THREE.Vector2(LAKE.x, LAKE.z) } },
  vertexShader: `attribute float deep; attribute float slope; uniform float uTime; varying vec3 w; varying float vDeep, vSlope, vThroat;
    void main(){ vDeep = deep; vSlope = slope; vThroat = uv.x; vec4 p = modelMatrix * vec4(position, 1.0);
      p.y += (sin(p.x*.62 + uTime*1.15) + sin(p.z*.81 - uTime*.9 + p.x*.2)) * .022 * (1.0 - uv.x);
      w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `
    uniform float uTime, uStars; uniform vec3 fogColor, uLight, uTop, uSun, uGlow, uMoon, uLamp, uLampColor; uniform vec2 uAt, uFog; uniform vec4 uSwim[5];
    varying vec3 w; varying float vDeep, vSlope, vThroat;
    ${NOISE_GL}
    float swirlAt(float r){ return .2 + 7.0/(r+1.0) + 5.0*exp((${LAKE.mouth.toFixed(2)} - r)/1.4); }
    float pullAt(float r){ return .14 + 4.4/(r+1.0) + 2.4*exp((2.0 - r)/1.1); }
    void main(){
      vec2 q = w.xz - uAt; float r = max(length(q), .4); vec2 d = q / r, along = vec2(-d.y, d.x);
      float wild = smoothstep(15.0, 2.5, r), calm = smoothstep(.1, 1.2, vDeep);
      // Ripples ride on the current: two copies are carried along and swapped before they stretch too far.
      vec2 slope = vec2(0.0); float speck = 0.0, turnRate = swirlAt(r) / r, inward = pullAt(r);
      for (int k = 0; k < 2; k++) {
        float ph = fract(uTime / 2.6 + float(k) * .5), s = (ph - .5) * 2.6, a = -turnRate * s, c = cos(a), n = sin(a), part = 1.0 - abs(2.0*ph - 1.0);
        vec2 p = vec2(c*q.x - n*q.y, n*q.x + c*q.y) + d * inward * s + float(k) * 31.7;
        vec3 big = noise(p*.85), mid = noise(p*2.3 + 7.0), fine = noise(p*5.7 + 3.0);
        slope += part * (big.yz*.055 + mid.yz*.062 + fine.yz*(.028 + wild*.03));
        speck += part * (fine.x*.5 + mid.x*.5);
      }
      slope *= .55 + wild * 1.15;
      float ring = 0.0;
      for (int i = 0; i < 5; i++) {                    // rings and a wake round each swimmer
        vec4 s = uSwim[i]; vec2 e = w.xz - s.xy; float l = length(e); if (l > 5.0) continue;
        vec2 dir = vec2(sin(s.w), cos(s.w)); float back = -dot(e, dir), side = dot(e, vec2(dir.y, -dir.x));
        float vee = exp(-pow((abs(side) - back*.36 - .25)*4.5, 2.0)) * smoothstep(-.2, .5, back) * exp(-back*.55) * smoothstep(.45, 1.1, s.z);
        slope += e/max(l,.01) * cos(l*9.0 - uTime*7.5) * .17 * s.z * exp(-l*1.05) * smoothstep(.1,.5,l) + vec2(dir.y, -dir.x) * sign(side) * vee * .34;
        ring += (vee*1.1 + exp(-pow((l - .55)*4.0, 2.0)) * .8 * smoothstep(.2, 1.0, s.z)) * speck;
      }
      // The long threads of foam winding into the hole.
      float ang = atan(q.y, q.x) / 6.28318, lr = log(r), spin = uTime * .055;
      float armA = around(vec2((ang + lr*.36 - spin) * 9.0, lr*2.2 + uTime*.35), 9.0), armB = around(vec2((ang + lr*.44 - spin*2.2) * 26.0, lr*4.6 + uTime*.9), 26.0), armC = around(vec2((ang + lr*.52 - spin*4.0) * 64.0, lr*7.0 + uTime*1.7), 64.0);
      float arms = armA*.5 + armB*.32 + armC*.28, near = smoothstep(17.0, 2.0, r);
      float thread = smoothstep(.0, 1.0, near) * smoothstep(.71 - near*.16, .86 - near*.10, arms), veil = near * smoothstep(.42, .85, arms) * .30;
      vec2 funnel = d * vSlope;                        // the slant of the funnel itself
      funnel += along * (armB - .5) * .5 * wild + d * (armA - .5) * .55 * wild;
      vec3 n = normalize(vec3(-slope.x - funnel.x, 1.0, -slope.y - funnel.y));
      if (vThroat > .001) n = normalize(vec3(-d.x, .25, -d.y) + vec3(along.x, 0.0, along.y) * (armC - .5) * 1.4);
      vec3 view = normalize(cameraPosition - w), rf = reflect(-view, n); rf.y = abs(rf.y);
      float f = .03 + .97 * pow(1.0 - max(dot(view, n), 0.0), 4.4);
      vec3 sky = mix(fogColor * 1.03, uTop, smoothstep(0.0, .6, rf.y));
      float az = atan(rf.x, rf.z), trees = .085 + .035*sin(az*9.0) + .025*sin(az*23.0+1.0) + .012*sin(az*61.0);
      sky = mix(mix(vec3(.030,.05,.022)*(1.0 + rf.y*4.0)*uLight, fogColor, .35), sky, smoothstep(trees-.02, trees+.03, rf.y));
      sky *= 1.0 - .55 * smoothstep(5.0, 1.9, r);      // down in the funnel there is less sky to see
      float shallow = 1.0 - smoothstep(.05, 1.5, vDeep);
      vec3 body = mix(mix(vec3(.012,.062,.058), vec3(.005,.032,.038), smoothstep(1.2, 3.0, vDeep)), vec3(.10,.10,.05), shallow) * uLight;
      body += vec3(.02,.085,.085) * uLight * (wild * (arms - .25) + max(0.0, slope.x + slope.y) * .5);      // light coming through thin water
      body *= mix(1.0, .22, smoothstep(3.4, 1.7, r));
      vec3 c = mix(body, sky, f);
      float sunny = max(dot(rf, uSun), 0.0), moony = max(dot(rf, uMoon), 0.0);
      c += uGlow * (pow(sunny, 380.0) * 3.2 + pow(sunny, 26.0) * .10) + vec3(.62,.72,.95) * uStars * (pow(moony, 260.0) * 2.0 + pow(moony, 18.0) * .10);
      // At night: a road of broken moonlight, and a cold glow in the foam that gives the whirlpool away.
      { vec2 m = normalize(uMoon.xz + 1e-4), to = normalize(w.xz - cameraPosition.xz); float road = pow(max(dot(m, to), 0.0), 46.0) * smoothstep(-.02, .12, uMoon.y), chop = smoothstep(.50, .70, speck + (1.0 - max(dot(view, vec3(0,1,0)), 0.0)) * .10); c += vec3(.50,.62,.86) * uStars * road * (chop * .55 + .05) + vec3(.04,.055,.08) * uStars * chop * f; }
      vec3 toLamp = uLamp - w; float ld = length(toLamp); c += uLampColor * (pow(max(dot(rf, toLamp / ld), 0.0), 40.0) * .8 + max(dot(n, toLamp / ld), 0.0) * .02) / (1.0 + ld * .22);
      // Foam: the threads, the churned lip, and a lace of bubbles along the shore.
      float lap = vDeep + (noise(w.xz*1.7 + uTime*.18).x - .5)*.16 + sin(uTime*.9 + w.x*.7 + w.z*.5)*.035;
      float lace = smoothstep(.015, .05, lap) * (1.0 - smoothstep(.07, .2, lap)) * smoothstep(.38, .62, noise(w.xz*6.5 - uTime*.1).x) * .55;
      float lip = smoothstep(3.3, 1.75, r) * smoothstep(.3, .75, armC*.6 + speck*.5) * .75;
      float foam = clamp(thread * .85 + veil + lace + max(lip, 0.0) + ring * .5 + wild * smoothstep(.66, .8, speck) * .45, 0.0, 1.0);
      foam *= mix(1.0, .5, vThroat) ;
      vec3 white = mix(vec3(.80,.88,.90), fogColor, .25) * (uLight * .82 + .02) + uLampColor * .05 / (1.0 + ld * .3);
      c = mix(c, white * (.72 + .28 * dot(n, normalize(vec3(.4,.8,.3)))), foam);
      c += vec3(.035,.105,.125) * uStars * foam * smoothstep(20.0, 5.0, r) * (.75 + .25 * sin(uTime * .8 + r));
      c *= (1.0 - .985 * smoothstep(-.06, .34, vThroat)) * mix(1.0, .5, smoothstep(2.9, 1.7, r));  // the dark below
      float far = smoothstep(uFog.x, uFog.y, length(cameraPosition - w));
      float clear = smoothstep(0.0, .06, lap) * mix(clamp(.80 + f, 0.0, 1.0), .34 + f*.5, shallow);
      gl_FragColor = vec4(mix(c, fogColor, far), max(max(clear, foam), max(vThroat, smoothstep(0.0, .3, wild))));
      #include <colorspace_fragment>
    }`
});
const mere = (() => {
  const root = new THREE.Group(), N = 144, pos = [], deep = [], slope = [], uv = [], idx = [], rows = []; root.visible = false; scene.add(root);
  const steps = [-2, -1, -.8, -.55, -.3, -.12, 0]; for (let k = 1; k <= 34; k++) steps.push(Math.pow(k / 34, 1.9));     // the throat first, then rings that widen towards the shore
  for (let i = 0; i <= N; i++) {
    const a = i / N * TURN, c = Math.cos(a), s = Math.sin(a); let edge = 20; while (lakeGap(LAKE.x + c * edge, LAKE.z + s * edge) < .6 && edge < 90) edge += .1;
    for (const t of steps) {
      const r = t < -1 ? .01 : t < 0 ? LAKE.mouth * (1 + .42 * t * (2 + t) * .9) : LAKE.mouth + (edge - LAKE.mouth) * t, x = LAKE.x + c * r, z = LAKE.z + s * r;
      pos.push(x, t < 0 ? LAKE.y - FUNNEL - 15 * Math.min(1, t * t) - .8 * Math.min(1, -t) : LAKE.y - dip(r), z); deep.push(t < 0 ? 3 : Math.max(LAKE.y - lakeBed(x, z), -.2)); slope.push(t < 0 ? 2.4 : (dip(r - .05) - dip(r + .05)) / .1); uv.push(t < 0 ? -t : 0, 0);
    }
  }
  const M = steps.length; for (let i = 0; i < N; i++) for (let k = 0; k < M - 1; k++) { const p = i * M + k, q = p + M; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1)); g.setAttribute('slope', new THREE.Float32BufferAttribute(slope, 1)); g.setIndex(idx);
  const water = new THREE.Mesh(g, mereMat); water.renderOrder = 2; root.add(water);
  // Mist turning over the hole and drops thrown up from its lip: one cloud of points, moved by the graphics card.
  const COUNT = 210, seeds = []; for (let i = 0; i < COUNT; i++) seeds.push(Math.random(), Math.random(), Math.random(), i < 58 ? 1 : 0);
  const spray = new THREE.BufferGeometry(); spray.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 3), 3)); spray.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 4));
  const mist = new THREE.Points(spray, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: wind, uLight: daylight, fogColor: { value: scene.fog.color }, uHigh: { value: innerHeight }, uFog: mereMat.uniforms.uFog },
    vertexShader: `attribute vec4 seed; uniform float uTime, uHigh; uniform vec2 uFog; varying float vA, vSoft;
      void main(){ float t = fract(uTime * (seed.w > .5 ? .09 + seed.y*.05 : .55 + seed.y*.5) + seed.x), a = seed.z*6.283 + t*(seed.w > .5 ? 3.4 : 1.6) + uTime*.35, r; vec3 p; vSoft = seed.w;
        if (seed.w > .5) { r = 1.8 + seed.y*2.6 + t*3.0; p = vec3(cos(a)*r, .5 + t*2.4, sin(a)*r); vA = sin(t*3.1416) * .085; }
        else { r = 1.9 + seed.y*1.5 - t*.5; p = vec3(cos(a)*r, -2.9 + (r - 1.9)*.9 + (t - t*t)*(2.2 + seed.x*2.4), sin(a)*r); vA = .8 * (1.0 - t); }
        vec4 v = viewMatrix * modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; vA *= 1.0 - smoothstep(uFog.x, uFog.y, -v.z);
        gl_PointSize = min(uHigh * .5, uHigh * (seed.w > .5 ? 2.0 + t*2.2 : .035 + seed.y*.03) / -v.z); }`,
    fragmentShader: `uniform vec3 uLight, fogColor; varying float vA, vSoft; void main(){ vec2 q = gl_PointCoord - .5; float a = vSoft > .5 ? smoothstep(.5, .0, length(q)) : 1.0; gl_FragColor = vec4(mix(vec3(.86,.92,.95) * uLight, fogColor, .4), a * vA);
      #include <colorspace_fragment>
    }`
  }));
  mist.position.set(LAKE.x, LAKE.y, LAKE.z); mist.frustumCulled = false; mist.renderOrder = 4; root.add(mist);
  // Fallen leaves and twigs, carried round and in, then blown onto the water again further out.
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.5, .24, .03, -.12, .2, .02, .2, 0, 0, .5, -.2, .02, .2, -.24, .03, -.12, 0, -.015, 0], 3)); leaf.setIndex([6, 1, 0, 6, 2, 1, 6, 3, 2, 6, 4, 3, 6, 5, 4, 6, 0, 5]); leaf.computeVertexNormals();
  const FLOAT = 84, drift = new THREE.InstancedMesh(leaf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), FLOAT); drift.frustumCulled = false; root.add(drift);
  const bits = Array.from({ length: FLOAT }, (_, i) => { const b = { twig: i % 5 === 0, size: .1 + Math.random() * .12, turn: Math.random() * 6, spin: (Math.random() - .5), x: 0, z: 0 }; drop(b, true); drift.setColorAt(i, new THREE.Color([0xb8742a, 0x8f5a22, 0xc79a3a, 0x7b8a34, 0xa4461f][i % 5 === 0 ? 1 : i % 4 === 1 ? 0 : i % 5]).multiplyScalar(.7 + Math.random() * .5)); return b; });
  function drop(b, anywhere) { for (let i = 0; i < 40; i++) { const a = Math.random() * TURN, r = anywhere ? 3 + 36 * Math.random() : 16 + 24 * Math.random(); b.x = LAKE.x + Math.cos(a) * r; b.z = LAKE.z + Math.sin(a) * r; if (lakeGap(b.x, b.z) < -1.5) break; } b.age = anywhere ? 2 : 0; }
  return { root, water, mist, drift, bits, drop, loud: 0 };
})();
const floatAt = new THREE.Matrix4(), floatTurn = Q0(), floatTilt = Q0(), floatScale = V(1, 1, 1), floatPos = V(0, 0, 0);
function Q0() { return new THREE.Quaternion(); }
function updateMere(dt, time) {
  const far = Math.hypot(camera.position.x - LAKE.x, camera.position.z - LAKE.z), seen = !mine.cave && (far < 44 + scene.fog.far || day.view > .02); mere.root.visible = seen;
  mere.root.position.y = rise(LAKE.x, LAKE.z);
  mereSound(dt); if (!seen) return;
  mereMat.uniforms.uFog.value.set(scene.fog.near, scene.fog.far); mere.mist.visible = far < 70; mere.mist.material.uniforms.uHigh.value = worldTarget.height; mere.drift.visible = far < 85;
  const l = candleLights[0]; if (l.intensity > 0 && mine.torchUp > .05) { lampOnWater.at.value.copy(l.position); lampOnWater.at.value.y -= mere.root.position.y; lampOnWater.color.value.copy(l.color).multiplyScalar(l.intensity * .22); } else lampOnWater.color.value.setScalar(0);
  let k = 0; for (const a of [mine, ...friends]) if (a.swim && !a.cave && k < 5) swimmers.value[k++].set(a.x, a.z, a.y > .3 ? 0 : .5 + Math.min(1, a.speed * .5), a.heading);
  for (; k < 5; k++) swimmers.value[k].set(999, 999, 0, 0);
  if (!mere.drift.visible) return;
  mere.bits.forEach((b, i) => {
    const v = current(b.x, b.z), r = whirlGap(b.x, b.z); b.x += v[0] * dt; b.z += v[1] * dt; b.turn += (b.spin * .6 + swirlAt(r) / r * .8) * dt; b.age += dt; if (r < LAKE.mouth + .15 || b.age > 150) mere.drop(b);
    const s = b.size * Math.min(1, b.age) * 2, lean = Math.atan(dip(r - .1) - dip(r + .1)) * 1.2;
    floatTilt.setFromAxisAngle(floatPos.set(-(b.z - LAKE.z) / r, 0, (b.x - LAKE.x) / r), Math.min(1, lean * 5)); floatTurn.setFromAxisAngle(UP, b.turn).premultiply(floatTilt);
    mere.drift.setMatrixAt(i, floatAt.compose(floatPos.set(b.x, waterTop(b.x, b.z) + .015, b.z), floatTurn, b.twig ? floatScale.set(s * .35, s, s * 3) : floatScale.set(s, s, s)));
  });
  mere.drift.instanceMatrix.needsUpdate = true;
}

// ----- Bodies in the water: wading, swimming, being carried off -----
const SWIM_DEEP = 1.45;                                // where the water stands on a swimmer: a.base is this far below the surface
const isPlayer = a => a === mine || !!a.friend;
// Called from collide(): settles whether somebody wades or swims here, and how low their feet are.
function enterLake(a) {
  const g = lakeGap(a.x, a.z); if (g > .3) { if (a.swim && !a.cave) a.swim = false; a.wet = 0; return false; }
  if (!isPlayer(a)) {                                  // everybody else stays on the shore
    const e = .2, gx = lakeGap(a.x + e, a.z) - g, gz = lakeGap(a.x, a.z + e) - g, l = Math.hypot(gx, gz) || 1; a.x += gx / l * (.3 - g); a.z += gz / l * (.3 - g); return false;
  }
  if (a.fall) return true;
  settle(a, waterTop(a.x, a.z), lakeBed(a.x, a.z)); return true;
}
function settle(a, top, bed) {                         // shared by the lake and the pools of the cave
  a.base ||= 0;
  const deep = top - bed, was = a.wet || 0; a.wet = clamp(deep, 0, 1.6);
  if (a.fly || a.y > .08) { if (!a.swim) a.base += (Math.max(bed, top - SWIM_DEEP) - a.base) * .3; if (a.fly) a.swim = false; return; }
  const swims = deep > (a.swim ? 1.02 : 1.18);
  if (swims && !a.swim) { splash(a, a.fell > 3 ? 1 : .5); a.move = null; a.guard = false; a.wake = 0; if (a === mine) { eyes.on = false; if (!mere.told) { mere.told = true; tell(touching ? 'Push the stick right out to swim harder' : 'Hold Shift to swim harder'); } } }
  if (deep > .8) { a.drawn = false; if (a.torch && a === mine) a.dry = 1.2; a.torch = false; if (a.move && a.move !== 'roll') a.move = null; }
  a.swim = swims; a.base += ((swims ? top - SWIM_DEEP : bed) - a.base) * (swims && was > 1.3 ? .5 : .22);
}
function splash(a, size) {
  const top = (a.base || 0) + (a.swim ? SWIM_DEEP : a.wet || 0), at = V(a.x, top + .06, a.z), light = a.cave ? 0x9fd4ea : tmpColor.setRGB(.8, .88, .92).multiply(daylight.value).getHex();
  burst(at, light, Math.round(10 + size * 34), 1.4 + size * 3); if (sound.ctx && sound.on) play(size > .8 ? 'bigsplash' : 'splash', nearness(a.x, a.z) * (.18 + size * .5), 1.1 - size * .25 + Math.random() * .1);
}
const swimPace = hard => hard ? 2.45 : 1.45;           // metres per second a swimmer can make through still water
// Called from slide() for the player at this keyboard: the current takes hold.
function drift(a, dt) {
  if (a.dry > 0 && !a.swim && !(a.wet > .3) && !a.fall && (a.dry -= dt) <= 0 && !(a.down > 0) && !a.torch) toggleTorch();      // the torch you had lit is lit again on dry ground
  if (a.fall) return sweep(a, dt);
  a.fell = a.y > .1 ? Math.max(a.fell || 0, -a.vy) : (a.fell || 0) * .8;
  if (a.cave && a.swim && a.z > NETHER.z) netherCurrent(a, dt); else if (a.cave && a.swim) { const dx = a.x - PLUNGE.x, dz = a.z - PLUNGE.z, r = Math.hypot(dx, dz) || 1, k = .75 * melt(r, 4.6, 1.5) * dt; a.x += dx / r * k; a.z += dz / r * k; }     // the falling water pushes you off
  if (a.cave || a.fly || !(a.wet > .3) || a.y > .1) return;
  const v = current(a.x, a.z), k = a.swim ? 1 : (a.wet - .3) * .5; a.x += v[0] * dt * k; a.z += v[1] * dt * k;
  if (a.swim) { const near = melt(whirlGap(a.x, a.z), 11, 3); shake = Math.max(shake, near * .16); }
  if (a.swim && whirlGap(a.x, a.z) < 3.2) { const dx = a.x - LAKE.x, dz = a.z - LAKE.z; a.fall = { t: 0, stage: 'swirl', q: Math.atan2(dz, dx), r: Math.hypot(dx, dz), v: 0, w: 1.25 }; }
}
// Round and down: the water has you. Stage by stage: the swirl, the throat, then the open drop into the cave.
const SWIRL = 2.5, THROAT = .95;
function sweep(a, dt) {
  const f = a.fall; if (f.stage === 'leap') return netherLeap(a, dt); growCave(4); if (f.stage === 'throat' && f.t >= THROAT + .2 && !cave.built) { growCave(25); a.speed = 0; return; }      // only if the cave was not ready: wait in the dark
  f.t += dt; a.vy = 0; a.y = 0; a.kx = a.kz = 0; a.move = null; a.swim = true; a.speed = 0;
  if (f.stage === 'swirl') {
    const k = Math.min(1, f.t / SWIRL), r = 3.2 + (f.r - 3.2) * (1 - k) - 1.95 * k * k; f.w = 1.25 + 4.6 * k * k; f.q += f.w * dt;
    a.x = LAKE.x + Math.cos(f.q) * r; a.z = LAKE.z + Math.sin(f.q) * r; a.heading = heading = -f.q;
    a.base = waterTop(a.x, a.z) - SWIM_DEEP - Math.max(0, k - .75) * 3; shake = Math.max(shake, .1 + k * .3);
    if (Math.random() < dt * 9) { splash(a, .12); }
    if (k >= 1) { f.stage = 'throat'; f.t = 0; f.v = 2.5; }
  } else if (f.stage === 'throat') {
    f.v += 15 * dt; f.w += dt * 2; f.q += f.w * dt; a.base -= f.v * dt; const r = 1.25 - .55 * Math.min(1, f.t / THROAT); a.x = LAKE.x + Math.cos(f.q) * r; a.z = LAKE.z + Math.sin(f.q) * r; a.heading = heading = -f.q; shake = Math.max(shake, .4);
    if (f.t >= THROAT + .25) { f.stage = 'drop'; f.t = 0; a.cave = true; a.base = CAVE.y + POOL_TOP - SWIM_DEEP; f.high = 34; f.v = 8; view.cut = true; }
  } else if (f.stage === 'drop') {
    f.v = Math.min(15, f.v + 11 * dt); f.high -= f.v * dt; f.q += dt * 1.6; a.x = CAVE.rooms[0].x + Math.cos(f.q) * .7; a.z = CAVE.rooms[0].z + Math.sin(f.q) * .7; a.y = Math.max(0, f.high); a.vy = -f.v; heading = a.heading;
    if (f.high <= 0) { a.y = 0; a.vy = 0; a.wet = 1.6; f.stage = 'under'; f.t = 0; splash(a, 1); splash(a, 1); shake = Math.max(shake, .8); caveRing(a.x, a.z, 1); }
  } else {                                             // under for a moment, then up for air
    const k = Math.min(1, f.t / 1.5); a.base = (f.top ?? CAVE.y + POOL_TOP) - SWIM_DEEP - (f.top ? 2.4 : 1.5) * Math.sin(k * Math.PI) * (1 - k * .5); a.z += dt * .7; if (k >= 1) { a.fall = null; a.wake = 1; if (f.top) netherLanded(); else if (!mere.landed) { mere.landed = true; banner('The Drowned Hall', 'No light but its own'); } }
  }
}
// ----- Where the camera goes for all of this -----
const view = { base: null, rock: 9, dark: 0, blend: 0, cut: false, from: V(0, 0, 0), aim: V(0, 0, 0) };
const gloomPane = document.createElement('div'); gloomPane.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;background:radial-gradient(circle,rgba(1,5,10,.86),#01040a 60%);opacity:0'; document.body.append(gloomPane);
const darken = v => { v = Math.round(clamp(v, 0, 1) * 50) / 50; if (v !== view.dark) { view.dark = v; gloomPane.style.opacity = v; } };
function mereView(look, dt) {
  if (inVale(mine) || mine.gcl) { view.base = mine.base || 0; darken(0); return; }                  // hook: vale-land, hall
  if (gemView(look, dt)) return;                       // hook: emerald
  const a = mine, f = a.fall, want = (a.base || 0) + (a.swim ? .95 : 0); if (view.base === null || Math.abs(view.base - want) > 14 && !f) view.base = want;
  view.base += (want - view.base) * Math.min(1, dt * (f ? 14 : 7));
  darken(crawl.k > 0 ? crawl.k : f?.stage === 'swirl' ? melt(f.t, SWIRL - .5, SWIRL) * .35 : f?.stage === 'throat' ? .35 + melt(f.t, .05, .6) * .65 : f?.stage === 'drop' ? 1 - melt(f.t, .05, .7) : 0);
  const byHole = !a.cave && !a.house && rockAt && Math.hypot(a.x - HOLE.x, a.z - HOLE.z) < 11;
  if (!byHole && !a.swim && !a.cave && !f && !(a.wet > 0) && Math.abs(view.base - (a.base || 0)) < .02) { view.base = a.base || 0; return; }
  if (f?.stage === 'swirl') { yaw -= f.w * dt * .55; pitch += (.72 - pitch) * dt * 1.4; }
  if (f?.stage === 'leap') view.base = a.base; look.set(a.x, view.base + (f?.stage === 'leap' || f?.stage === 'drop' ? a.y : a.y * .6) + (a.swim ? .85 : 1.25), a.z);
  let far = Math.min(dist, a.cave ? 5.6 : 9); if (f && f.stage !== 'under') far = Math.min(far, 5.2);
  const tight = !a.cave ? 0 : a.z > 67 ? netherTight(a) : melt(a.x, -182.5, -179), tip = pitch + (Math.min(pitch, -.12) - pitch) * tight; if (tight) { look.y += .2 * tight; far = Math.min(far, 5.6 - 2.4 * tight); }      // in the crack the roof is low
  const at = camera.position; at.set(look.x + Math.sin(yaw) * Math.cos(tip) * far, look.y + Math.sin(tip) * far, look.z + Math.cos(yaw) * Math.cos(tip) * far);
  if (f?.stage === 'throat') { const k = melt(f.t, 0, .45); at.lerp(V(LAKE.x + Math.sin(yaw) * .5, a.base + 5.4 + SWIM_DEEP, LAKE.z + Math.cos(yaw) * .5), k); }
  else if (byHole) {                                   // come closer rather than looking from inside the rocks
    const way = at.clone().sub(look).normalize(); let t = .3; for (let i = 0; i < 30 && t < far; i++) { const q = -rockAt(look.x + way.x * t, look.y + way.y * t, look.z + way.z * t) - .3; if (q < .03) break; t += Math.max(q * .7, .08); }
    t = Math.min(t, far); view.rock = t < view.rock ? t : view.rock + (t - view.rock) * Math.min(1, dt * 3); at.copy(look).addScaledVector(way, Math.max(.5, view.rock));
  }
  else if (!a.cave) { const top = lakeGap(at.x, at.z) < .5 ? waterTop(at.x, at.z) + .45 : .5; if (at.y < top) at.y = top; }
  if (a.cave) {
    if (view.cut) { view.cut = false; view.blend = 1; yaw = -2.25; pitch = .16; view.rock = 5; }
    // Come closer rather than looking from inside the rock, and ease back out.
    const way = at.clone().sub(look).normalize(); let t = .2; for (let i = 0; i < 24 && t < far; i++) { const q = -caveField(look.x + way.x * t, look.y + way.y * t, look.z + way.z * t, true) - (.42 - .14 * tight); if (q < .03) break; t += Math.max(q * .8, .05); }
    t = Math.min(t, far); view.rock = t < view.rock ? t : view.rock + (t - view.rock) * Math.min(1, dt * 3); at.copy(look).addScaledVector(way, Math.max(.5, view.rock));
    if (at.z > NETHER.z) netherView(look, at, f, dt); else { const low = caveFloor(at.x, at.z) + (inPool(at.x, at.z) ? POOL_TOP - (caveFloor(at.x, at.z) - CAVE.y) + .3 : .35); if (at.y < low) at.y = low; }
    if (f && !f.top || view.blend > 0) {                         // a wide first look at the cavern as you drop into it
      if (!f || f.stage === 'under' && f.t > .9) view.blend = Math.max(0, view.blend - dt / 2.1); const k = view.blend * view.blend * (3 - 2 * view.blend), c = CAVE.rooms[0];
      view.from.set(c.x - 8.6, CAVE.y + 2.1, c.z - 8.2); at.lerp(view.from, k); view.aim.set(a.x, Math.max(CAVE.y + 1.6, CAVE.y + a.y * .8), a.z); look.lerp(view.aim, k);
      const fov = 55 + 17 * k; if (Math.abs(camera.fov - fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }
  }
}
function mereDraw() {                                  // called from draw(), once the camera is where it will be
  const u = composite.uniforms, near = mine.cave || vale.shown || mere.root.visible && Math.hypot(camera.position.x - LAKE.x, camera.position.z - LAKE.z) < 60; u.uPool.value = !near ? -999 : vale.shown ? 0 : gemHere(mine) ? gemPool() : mine.cave ? caveLevel() : LAKE.y + mere.root.position.y;
  if (near) { camera.updateMatrixWorld(); u.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); }
  netherCull(); if (gemHere(mine)) gemReflect(); else if (mine.cave) caveMirror();      // hook: emerald
}
// ----- Sound -----
const mereLoops = { whirl: 0, falls: 0, under: 0, caveair: 0 };
function mereSound(dt) {
  if (!sound.ctx || !sound.on) return;
  for (const n in mereLoops) if (!sound.loops[n] && sound.clips[n]) sound.loops[n] = play(n, 0, n === 'whirl' ? .8 : 1, true);
  const set = (n, v) => { const l = sound.loops[n]; if (l) l.gain.gain.setTargetAtTime(v * l.level, sound.ctx.currentTime, n === 'under' ? .08 : .25); }, f = mine.fall, deep = f?.stage === 'under' || f?.stage === 'throat' && f.t > .35;
  const near = Math.max(0, 1 - (mine.cave ? Math.min(Math.hypot(mine.x - PLUNGE.x, mine.z - PLUNGE.z) / 40, Math.hypot(mine.x + 250, mine.z - 104) / 58) : whirlGap(mine.x, mine.z) / 52)) ** 2;
  set('whirl', mine.cave || indoors ? 0 : f ? (deep ? .25 : .85) : near * .6); set('falls', !mine.cave ? (f?.stage === 'throat' ? .4 : 0) : deep ? .15 : f ? .8 : near * .5); set('under', deep ? .9 : 0); set('caveair', mine.cave && !deep ? .28 : 0);
  if (mine.swim && !f) { mere.beat = (mere.beat || 0) + dt * (.5 + mine.speed * .35); if (mere.beat > 1) { mere.beat = 0; play('stroke2', .08 + mine.speed * .13, .86 + Math.random() * .24); } }
  if (mine.cave) { mere.drip = (mere.drip ?? 1) - dt; if (mere.drip < 0) { mere.drip = 1.2 + Math.random() * 4.5; play(Math.random() < .5 ? 'drip1' : 'drip2', .07 + Math.random() * .16, .85 + Math.random() * .4); } }
}
