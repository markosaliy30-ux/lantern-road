// ---------- Day and night ----------
// One day lasts twenty minutes, a little under six of them dark. Every colour is a blend of the two nearest rows below.
const DAY = 1200, day = { t: .43, dark: 0, lamp: 1, view: 0, told: false };
const HOURS = [
  // time, haze and horizon, top of the sky, haze from/to, light from above, from below, strength, sun, strength, sun's direction, lamps, stars
  [0, 0xd6a48c, 0x3f5688, 30, 105, 0xb9bfe0, 0x4a4434, .95, 0xffa070, .9, [-14, 6, 5], 1.1, .25],
  [.07, 0xdcc3a2, 0x4d78b4, 36, 115, 0xcfdcf5, 0x5a5030, 1.2, 0xffd9a0, 2.1, [-13, 10, 6], .7, 0],
  [.2, 0xc3d3de, 0x3e78c0, 44, 125, 0xd6e6fa, 0x5f5a38, 1.35, 0xfff0d2, 2.5, [-7, 15, 6], .35, 0],
  [.42, 0xc6d2d8, 0x3f76ba, 44, 125, 0xd6e4f8, 0x5f5a38, 1.35, 0xffeccb, 2.5, [7, 15, 7], .35, 0],
  [.54, 0xd9b896, 0x5d82b1, 38, 115, 0xcfdcf5, 0x5a5030, 1.25, 0xffcf8a, 2.3, [13, 12, 7], 1, 0],
  [.64, 0xd9a47e, 0x4c639c, 36, 112, 0xc6cdf0, 0x55482e, 1.1, 0xffa860, 1.9, [15, 8, 6], 1.1, .05],
  [.7, 0x8a5f62, 0x232f5c, 30, 100, 0x9aa2d4, 0x3a3230, .85, 0xff7a4c, .7, [16, 5, 5], 1.35, .35],
  [.755, 0x232c47, 0x0b1128, 22, 84, 0x7688c4, 0x1e2230, .62, 0x7f97d8, .28, [10, 13, -6], 1.7, .9],
  [.8, 0x111a2e, 0x050916, 16, 74, 0x6a80c0, 0x181e2c, .5, 0x8fa9ea, .55, [6, 15, -7], 1.8, 1],
  [.93, 0x131c32, 0x060a18, 16, 74, 0x6a80c0, 0x181e2c, .5, 0x8fa9ea, .5, [-7, 14, -7], 1.8, 1],
  [.97, 0x5b5470, 0x1c2850, 24, 92, 0x929cd0, 0x2e2c30, .75, 0xc08a90, .35, [-12, 9, 0], 1.5, .55],
  [1, 0xd6a48c, 0x3f5688, 30, 105, 0xb9bfe0, 0x4a4434, .95, 0xffa070, .9, [-14, 6, 5], 1.1, .25]
].map(([t, haze, top, near, far, up, down, sky, sunColor, sunny, at, lamp, stars]) => ({ t, haze: new THREE.Color(haze), top: new THREE.Color(top), near, far, up: new THREE.Color(up), down: new THREE.Color(down), sky, sun: new THREE.Color(sunColor), sunny, at: V(...at), lamp, stars }));
const windowPanes = [], sunAt = V(13, 12, 7), daylight = { value: new THREE.Color(1, 1, 1) };   // daylight: how bright unlit things (water, smoke) should look
const skyLook = { top: { value: new THREE.Color() }, haze: { value: scene.fog.color }, stars: { value: 0 }, sun: { value: V(0, 1, 0) }, glow: { value: new THREE.Color() }, moon: { value: V(0, 1, 0) } };
sky.scale.setScalar(3.6); sky.frustumCulled = false; sky.renderOrder = 60;     // after everything solid, so only the sky you can see is painted
sky.material = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...skyLook, uTime: wind },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform vec3 top, haze, sun, glow, moon; uniform float stars, uTime; varying vec3 d;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    void main(){ vec3 n = normalize(d); vec3 c = mix(haze, top, smoothstep(0.0, .6, n.y));
      float s = max(dot(n, sun), 0.0); c += glow * (pow(s, 7.0) * .22 + pow(s, 90.0) * .35 + smoothstep(.9988, .9993, s) * 1.6);
      if (stars > .01 && n.y > .02) {
        vec3 q = n * 95.0, cell = floor(q); float h = hash(cell); vec3 at = cell + .3 + .4 * vec3(hash(cell + 1.3), hash(cell + 2.7), hash(cell + 5.1));
        float lit = step(.978, h) * smoothstep(.17 + .1 * fract(h * 91.0), .02, length(q - at)) * (.65 + .35 * sin(uTime * (1.0 + 3.0 * fract(h * 37.0)) + h * 90.0));
        c += vec3(.75, .82, 1.0) * lit * stars * smoothstep(.02, .3, n.y);
        float m = dot(n, moon); float disc = smoothstep(.9982, .9985, m), shade = .8 + .2 * hash(floor(n * 160.0)); c = mix(c, vec3(.78, .82, .9) * shade, disc * stars); c += vec3(.10, .14, .26) * pow(max(m, 0.0), 60.0) * stars;
      }
      c *= 1.0 + (hash(vec3(gl_FragCoord.xy, 1.0)) - .5) * .03;       // keeps the gradient smooth
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`
});
const tmpColor = new THREE.Color();
function updateDay(dt) {
  day.t = (day.t + dt / DAY) % 1;
  let i = 0; while (HOURS[i + 1].t < day.t) i++;
  const a = HOURS[i], b = HOURS[i + 1], k = smooth(day.t, a.t, b.t), mid = (x, y) => x + (y - x) * k;
  day.dark = smooth(day.t, .7, .79) * (1 - smooth(day.t, .93, .985)); day.lamp = mid(a.lamp, b.lamp);
  // On the wizard's lookout the haze lifts and the whole land is drawn.
  const high = mine.tower && (mine.base || 0) > TOWER.deck - 3 && !menu; day.view = clamp(day.view + (high ? dt : -dt) * 1.1, 0, 1);
  if (high && !day.high) banner("The Wizard's Lookout", 'All the land lies below you'); day.high = high;
  scene.fog.color.copy(a.haze).lerp(b.haze, k); scene.fog.near = mid(a.near, b.near) + day.view * 160; scene.fog.far = mid(a.far, b.far) + day.view * 780;
  skyLook.top.value.copy(a.top).lerp(b.top, k); skyLook.stars.value = mid(a.stars, b.stars);
  hemi.color.copy(a.up).lerp(b.up, k); hemi.groundColor.copy(a.down).lerp(b.down, k);
  const within = indoors || mine.tower && !high || mine.gcl ? 1 : 0; day.in = (day.in || 0) + (within - (day.in || 0)) * Math.min(1, dt * 3);      // hook: hall (mine.gcl, here and below)
  hemi.intensity = mid(a.sky, b.sky) * (1 - day.in) + (.95 - .3 * day.dark) * day.in;
  sun.color.copy(a.sun).lerp(b.sun, k); sun.intensity = mid(a.sunny, b.sunny) * (mine.tower && !high || mine.gcl ? 1 - day.in : 1); sunAt.copy(a.at).lerp(b.at, k);
  // The sun you see swings from east to west; the moon follows it over.
  const arc = (day.t / .72) * Math.PI, moon = ((day.t - .7) / .32) * Math.PI;
  skyLook.sun.value.set(-Math.cos(arc), Math.sin(arc) * .8 + .01, .42).normalize(); skyLook.glow.value.copy(sun.color).multiplyScalar(1 - day.dark); if (day.t > .74 && day.t < .97) skyLook.glow.value.setScalar(0);
  skyLook.moon.value.set(Math.cos(moon) * .8, Math.sin(moon) * .55 + .12, -.62).normalize();
  const bright = mid(a.sky + a.sunny * .5, b.sky + b.sunny * .5) / 2.4; daylight.value.copy(sun.color).lerp(tmpColor.set(0xffffff), .75).multiplyScalar(Math.min(1.1, bright));
  if (doomsday.ruined) smokeOver();                       // hook: nuke
  for (const m of windowPanes) m.color.setScalar(.55 + .45 * Math.min(1.15, day.lamp));
  lanterns.halo.material.opacity = Math.min(1, .7 * day.lamp); lanterns.pools.material.opacity = Math.min(.62, .28 * day.lamp);
  tower.skyPane.color.copy(scene.fog.color).lerp(skyLook.top.value, .4).multiplyScalar(1.3);
  if (day.dark > .55 && !day.told && !menu && !doomsday.ruined) { day.told = true; tell(touching ? 'Night is falling. Tap the flame to light your torch' : 'Night is falling. Press X to light your torch'); } else if (day.dark < .1) day.told = false;
}

// ----- The torch -----
const torchFlame = new THREE.MeshBasicMaterial({ vertexColors: true });
function carryTorch(a, u, dt, time, busyArms) {        // made the first time it is lit; held high in the left hand
  if (!u.torch) {
    if (!a.torch) return;
    const wood = prop([dress(new THREE.CylinderGeometry(.021, .015, .5, 7).translate(0, .12, 0), 0x6a4426), dress(new THREE.CylinderGeometry(.036, .026, .13, 8).translate(0, .37, 0), 0x3a2a20), dress(new THREE.CylinderGeometry(.038, .038, .02, 8).translate(0, .33, 0), 0x8a8078)]);
    const fire = new THREE.Mesh(merge([paint(new THREE.SphereGeometry(.05, 8, 6).scale(1, 1.1, 1).translate(0, .04, 0), 0xff7a1c), paint(new THREE.ConeGeometry(.045, .19, 7).translate(0, .13, 0), 0xff9a2c), paint(new THREE.SphereGeometry(.03, 7, 6).scale(1, 1.8, 1).translate(0, .05, .026), 0xffe48a), paint(new THREE.ConeGeometry(.024, .1, 6).translate(.03, .09, 0), 0xffb648)]), torchFlame);
    fire.layers.set(1); fire.position.y = .42; wood.add(fire); wood.position.set(.012, -.062, .012); u.arms[1].wrist.add(wood); u.torch = wood; u.fire = fire;
  }
  a.torchUp = clamp((a.torchUp || 0) + (a.torch && !(a.down > 0) && !a.dead ? 5 : -5) * dt, 0, 1); u.torch.visible = a.torchUp > .05; if (!u.torch.visible) return;
  const w = a.torchUp * (1 - busyArms), arm = u.arms[1]; u.fire.visible = !a.dead;
  const eye = a === mine ? eyes.k : 0;                 // out of the way when you look through your own eyes
  reach(arm, 1, V(.27 + eye * .2 + Math.sin(time * 1.7) * .008, .36 - eye * .3 + a.heave * .45 + Math.sin(time * 2.3) * .008, .36 + eye * .1), w); grip(arm, 1, null, .95 * a.torchUp);
  aimAt.set(.12, 1, .22).normalize().applyQuaternion(turn.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.wrist.quaternion).invert()); u.torch.quaternion.setFromUnitVectors(UP, aimAt);
  u.fire.scale.set(1 + Math.sin(time * 17) * .1, 1 + Math.sin(time * 23) * .16 + Math.sin(time * 9) * .1, 1 + Math.cos(time * 19) * .1);
}
function toggleTorch() {
  if (mine.dive) return toggleSpell();                  // hook: vale-water
  if (menu || seat || hero.down > 0 || hero.swim) return;                   // hook: mere
  hero.torch = !hero.torch; if (sound.ctx && sound.on) play(hero.torch ? 'blow' : 'cloth', hero.torch ? .12 : .2, hero.torch ? 1.9 : 1.2);
}
const torchLight = a => { const s = Math.sin(a.heading), c = Math.cos(a.heading); return V(a.x + s * .75 + c * .3, (a.base || 0) + a.y + 1.75, a.z + c * .75 - s * .3); };
