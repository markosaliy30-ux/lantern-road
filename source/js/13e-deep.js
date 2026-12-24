// ---------- The deep: everything under the vale's lake ----------
// The shape of the bed is valeFloor() in 02e-vale.js. Heights are real, the surface is y = 0. A diver has a.dive = true and a.base = the
// height of the body. Nothing here is drawn, moved or counted while the player's camera is above water, except the flowers on the shore.
const deep = { root: new THREE.Group(), built: false, under: false, depth: 0, air: 1, potion: 0, flasks: 0, bells: 0, spell: false, learned: false, glow: 0 };
deep.root.visible = false; scene.add(deep.root);
// Daylight left at a height: 1 at the surface, a fifth at -125, nothing from -270 down. Less by night. The shaders use the same sum.
const deepSun = { value: 1 };
const deepLight = y => Math.pow(clamp(1 - y / VALE.light.none, 0, 1), 2.6) * deepSun.value;

// ----- One material for everything under water -----
// deepMaterial({ color, map, vertexColors, side, transparent, opacity, alphaTest, depthWrite, blending,
//   glow:    a small number (shines that strongly in its own colours) or a colour (shines in that one); change it later through material.glow.value, a Color
//   spots:   true: only where the geometry's attribute `aGlow` (one float a corner) is above 0
//   grain:   metres per speck of the rough pixel pattern laid over the colour (default .12, 0 for none), rough: how strong (default .3)
//   reach:   instances shrink into the ground at this distance from the camera
//   sway:    metres the top is carried about by the water, high: the height in the shape's own measure at which that is reached })
// Works with InstancedMesh, SkinnedMesh and instance colours. Lit by daylight from above, by rippling light near the surface and by every diver's spell.
const spellLights = { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 999, 0, 0)) }, spellColor = { value: new THREE.Color(.62, .88, 1) }, sunRay = { value: V(.3, .9, .3) };
const DEEP_GL = `
  uniform vec4 uSpell[4]; uniform vec3 uSpellColor, uSunRay; uniform float uDeepSun, uDeepTime;
  float dayAt(float y) { return pow(clamp(1.0 + y / ${(-VALE.light.none).toFixed(1)}, 0.0, 1.0), 2.6); }
  vec3 waterAt(float y) {                              // the colour of open water at a height: turquoise, blue, then nothing
    float l = dayAt(y); vec3 c = mix(vec3(.0015, .0125, .036), vec3(.006, .092, .205), smoothstep(.0, .19, l));
    c = mix(c, vec3(.045, .400, .440), smoothstep(.22, 1.0, l)); return c * smoothstep(.0, .07, l) * uDeepSun;
  }
  vec3 waterSeen(float eye, vec3 way) {                // looking that way into open water
    vec3 c = waterAt(min(-.2, eye + way.y * (way.y > 0.0 ? 34.0 : 42.0))); float s = max(dot(way, uSunRay), 0.0);
    return c * (1.0 + .55 * pow(s, 5.0) + .5 * pow(s, 24.0));
  }
  float thick(float d, float y) { float far = mix(40.0, 64.0, smoothstep(.02, .4, dayAt(y))); return 1.0 - exp(-pow(d / far, 1.35)); }`;
const DEEP_LIGHT_GL = `
  float caust(vec2 p) {                                // the net of light that ripples throw on the bottom
    float t = uDeepTime * .55; vec2 i = p; float c = 0.0;
    for (int n = 0; n < 3; n++) { float a = t * (1.0 - 3.0 / float(n + 2)); i = p + vec2(cos(a - i.x) + sin(a + i.y), sin(a - i.y) + cos(a + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + a) * 200.0), p.y / (cos(i.y + a) * 200.0))); }
    c = 1.17 - pow(c / 3.0 * .0050, 1.4); return clamp(pow(abs(c), 8.0), 0.0, 1.6);
  }
  float speckle(vec3 p) { p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  vec3 deepLit(vec3 at, vec3 n, vec3 eye) {
    float l = dayAt(at.y), up = n.y * .5 + .5; vec3 blue = mix(vec3(.10, .30, .62), vec3(.62, .92, .92), smoothstep(.12, .9, l));
    vec3 c = blue * pow(l, .55) * (.20 + .50 * up) + vec3(1.0, .93, .74) * smoothstep(.30, 1.0, l) * max(dot(n, uSunRay), 0.0) * .56;
    float net = smoothstep(-26.0, -4.0, at.y) * smoothstep(-.1, .6, n.y); if (net > .01) { vec2 q = floor((at.xz + at.y * uSunRay.xz) * 11.0) / 11.0; c += vec3(.75, 1.0, .82) * caust(mod(q * .62, 6.28318) - 250.0) * net * .62 * smoothstep(48.0, 12.0, distance(at, eye)); }
    c *= uDeepSun;
    for (int i = 0; i < 4; i++) { if (uSpell[i].w < .01) continue; vec3 to = uSpell[i].xyz - at; float d = length(to); if (d > 13.0) continue; float k = smoothstep(13.0, 0.0, d); c += uSpellColor * uSpell[i].w * (.22 + .78 * max(dot(n, to / d), 0.0)) * k * k * 2.1 / (1.0 + d * .34); }
    return c;
  }`;
const DEEP_UNI = { uSpell: spellLights, uSpellColor: spellColor, uSunRay: sunRay, uDeepSun: deepSun, uDeepTime: wind };
function deepMaterial(p = {}) {
  const { glow = 0, spots = false, grain = .12, rough = .3, sway = 0, high = 1, reach = 0, ...plain } = p, m = new THREE.MeshLambertMaterial({ ...plain, fog: false });
  const own = typeof glow !== 'number' || glow > 16 ? 1 : 0; m.glow = { value: own ? new THREE.Color(glow) : new THREE.Color(glow, glow, glow) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, DEEP_UNI, { uGlow: m.glow });
    s.vertexShader = (spots ? 'attribute float aGlow; varying float vSpot;\n' : '') + 'uniform float uDeepTime; varying vec3 vAt, vRaw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw = position;' + (spots ? 'vSpot = aGlow;' : '')).replace('#include <project_vertex>', `
      vec4 at = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        ${reach ? `at.xyz *= 1.0 - smoothstep(${(reach * .7).toFixed(1)}, ${reach.toFixed(1)}, distance((modelMatrix * instanceMatrix[3]).xyz, cameraPosition));` : ''}
        at = instanceMatrix * at; vRaw += instanceMatrix[3].xyz * .37;
      #endif
      at = modelMatrix * at;
      ${sway ? `{ float tip = clamp(position.y / ${high.toFixed(3)}, 0.0, 1.4), t = uDeepTime; tip *= tip; at.x += (sin(t * .72 + at.x * .19 + at.z * .13 + position.y * .22) + .35 * sin(t * 1.5 + at.z * .6 + position.y * .5)) * tip * ${sway.toFixed(3)}; at.z += (cos(t * .58 + at.z * .17 + position.y * .26) * .7 + .3 * sin(t * 1.3 + at.x * .5)) * tip * ${sway.toFixed(3)}; }` : ''}
      vAt = at.xyz; vec4 mvPosition = viewMatrix * at; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = (spots ? 'varying float vSpot;\n' : '') + 'varying vec3 vAt, vRaw; uniform vec3 uGlow;\n' + DEEP_GL + DEEP_LIGHT_GL + '\n' + s.fragmentShader.replace('#include <lights_lambert_fragment>', '').replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '')
      .replace('#include <opaque_fragment>', `
        vec3 away = vAt - cameraPosition; float dist = length(away);
        vec3 n3 = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        ${grain ? `{ vec3 raw = vRaw, face = abs(cross(dFdx(vRaw), dFdy(vRaw))); if (face.y >= face.x && face.y >= face.z) raw.y = 0.0; else if (face.x >= face.z) raw.x = 0.0; else raw.z = 0.0; float g = speckle(floor(raw / ${grain.toFixed(3)} + .5)) + .22 * speckle(floor(raw / ${(grain * 2.5).toFixed(3)} + .5)) - .61; diffuseColor.rgb *= 1.0 + g * ${rough.toFixed(3)} * 1.35 * smoothstep(${(grain * 420).toFixed(1)}, ${(grain * 90).toFixed(1)}, dist); }` : ''}
        vec3 lit = deepLit(vAt, n3, cameraPosition);
        float level = max(max(lit.r, lit.g), max(lit.b, 1e-5)), step4 = pow(floor(pow(level, .4545) * 11.0 + .35 + .5 * speckle(vec3(gl_FragCoord.xy, 1.0))) / 11.0, 2.2);      // few shades, as everywhere in this world
        outgoingLight = diffuseColor.rgb * lit * mix(1.0, step4 / level, .75);
        vec3 shine = ${own ? 'uGlow' : 'uGlow * diffuseColor.rgb'}${spots ? ' * vSpot' : ''};
        float veil = thick(dist, min(vAt.y, cameraPosition.y)); outgoingLight = mix(outgoingLight, waterSeen(cameraPosition.y, away / max(dist, .001)), veil) + shine * (1.0 - veil * .8);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => ['deep', spots, grain, rough, sway, high, own, reach].join(); return m;
}

// ----- Rock you cannot swim through, and places to hide -----
// Besides the bed itself: rounded posts and beams (a segment with a radius), and grottoes: hollow shells with a mouth, half sunk into the slope.
const deepRocks = [], deepHides = [], rockCells = new Map(), CELL = 10;
function addRock(r) { const m = r.grot ? r.r + 2 : r.r + 1.5, x0 = Math.min(r.x, r.X ?? r.x) - m, x1 = Math.max(r.x, r.X ?? r.x) + m, z0 = Math.min(r.z, r.Z ?? r.z) - m, z1 = Math.max(r.z, r.Z ?? r.z) + m; deepRocks.push(r);
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let k = Math.floor(z0 / CELL); k <= Math.floor(z1 / CELL); k++) { const id = i * 1000 + k; (rockCells.get(id) || rockCells.set(id, []).get(id)).push(r); } return r; }
const SHELL = .55;                                     // half the thickness of a grotto's wall
function rockGap(r, x, y, z) {                         // metres to its face, below 0 is inside the rock
  if (r.grot) {
    const X = x - r.x, Y = y - r.y, Z = z - r.z, d = Math.hypot(X, Y, Z), along = X * r.mx + Y * r.my + Z * r.mz, side = Math.sqrt(Math.max(0, d * d - along * along));
    return along > d * r.cos ? Math.hypot(along - r.r * r.cos, side - r.r * r.sin) - SHELL : Math.abs(d - r.r) - SHELL;
  }
  if (r.X === undefined) return Math.hypot(x - r.x, y - r.y, z - r.z) - r.r;
  const dx = r.X - r.x, dy = r.Y - r.y, dz = r.Z - r.z, t = clamp(((x - r.x) * dx + (y - r.y) * dy + (z - r.z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return Math.hypot(x - r.x - dx * t, y - r.y - dy * t, z - r.z - dz * t) - r.r;
}
function deepGap(x, y, z) {                            // metres to the nearest rock (the bed counted a little short, because it slopes)
  let g = (y - valeFloor(x, z)) * .6; const list = rockCells.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)); if (list) for (const r of list) g = Math.min(g, rockGap(r, x, y, z)); return g;
}
const pushOut = V(0, 0, 0);
function deepPush(p, body) {                           // moves the point p out of whatever it is in; true if it was in something. pushOut: which way
  let hit = false;
  for (let turn = 0; turn < 3; turn++) {
    let moved = false; const e = .25, f = valeFloor(p.x, p.z);
    if (p.y < f + body * 1.8) { const fx = (valeFloor(p.x + e, p.z) - f) / e, fz = (valeFloor(p.x, p.z + e) - f) / e, l = Math.hypot(fx, 1, fz), in1 = body - (p.y - f) / l; if (in1 > 0) { pushOut.set(-fx / l, 1 / l, -fz / l); p.addScaledVector(pushOut, in1); moved = true; } }
    const list = rockCells.get(Math.floor(p.x / CELL) * 1000 + Math.floor(p.z / CELL));
    if (list) for (const r of list) { const g = rockGap(r, p.x, p.y, p.z) - body; if (g >= 0) continue; pushOut.set(rockGap(r, p.x + .05, p.y, p.z) - rockGap(r, p.x - .05, p.y, p.z), rockGap(r, p.x, p.y + .05, p.z) - rockGap(r, p.x, p.y - .05, p.z), rockGap(r, p.x, p.y, p.z + .05) - rockGap(r, p.x, p.y, p.z - .05)); if (pushOut.lengthSq() < 1e-8) pushOut.set(0, 1, 0); p.addScaledVector(pushOut.normalize(), -g); moved = true; }
    if (!moved) break; hit = true;
  }
  return hit;
}
// kind: coral on the shelf, stone below, carved for the works of whoever was here first. The mouth looks out from the slope, a little up or down.
function hollow(x, z, r, kind, lift = .42, turn = 0, wide = .68) {
  const e = 2.5, gx = valeFloor(x + e, z) - valeFloor(x - e, z), gz = valeFloor(x, z + e) - valeFloor(x, z - e), way = Math.atan2(-gx, -gz) + turn, y = valeFloor(x, z) + r * lift, my = .12, l = Math.hypot(1, my);
  const h = addRock({ grot: true, x, y, z, r: r + SHELL, mx: Math.sin(way) / l, my: my / l, mz: Math.cos(way) / l, cos: Math.cos(wide), sin: Math.sin(wide), wide, kind, way }); deepHides.push({ x, y, z, r, kind, rock: h }); return h;
}
[[-629, -44, 2.3, 'coral'], [-643, 8, 2.5, 'coral'], [-651, -96, 2.6, 'coral'], [-664, 40, 2.4, 'coral'], [-738, 40, 2.5, 'coral'], [-757, -112, 2.5, 'coral'], [-952, -24, 2.6, 'coral'], [-862, 71, 2.6, 'coral'],
 [-661, -34, 3.2, 'stone'], [-734, -128, 3.3, 'stone'], [-708, 28, 3.2, 'stone'], [-834, 47, 3.2, 'stone'], [-908, 2, 3.3, 'stone'], [-884, -158, 3.3, 'stone'], [-762, -56, 3.4, 'stone'],
 [-722, -84, 3.6, 'stone'], [-784, -26, 3.5, 'stone'], [-772, -140, 3.6, 'carved'], [-803, -62, 3.7, 'stone'], [-706, -10, 3.5, 'stone'], [-756, -141, 3.5, 'stone'], [-906, -112, 3.6, 'stone'],
 [-876, -88, 3.8, 'carved'], [-826, -118, 3.8, 'stone'], [-840, -62, 3.8, 'stone'], [-816, -84, 3.8, 'carved']].forEach(([x, z, ...h]) => hollow(lakeX(x), lakeZ(z), ...h));
// The far half of the lake has as many again.
{ const far = [[-641, -30], [-664, 40], [-738, 40], [-757, -112], [-661, -34], [-708, 28], [-722, -84], [-706, -10], [-762, -56], [-700, -70], [-690, 10], [-725, -140], [-748, 20], [-745, -20]]; for (const [X, Z] of far) { const [x, , z] = lakeP(lakeAcross([X, 0, Z])), y = valeFloor(x, z); if (y > -5 || y < -240 || VALE.isles.some(i => Math.hypot(i[0] - x, i[1] - z) < i[2] + 14)) continue; hollow(x, z, y > -30 ? 2.6 : 3.5, y > -30 ? 'coral' : 'stone'); } }
// How well somebody is hidden: 0 not at all, .55 in a hollow with the spell burning, 1 with it out.
const hiddenAt = a => { const y = a.base ?? a.y ?? 0; for (const h of deepHides) { const x = a.x - h.x, z = a.z - h.z; if (x * x + z * z < 30 && Math.hypot(x, y - h.y, z) < h.r * 1.02) return a.spell ? .55 : 1; } return 0; };
// What can be heard and felt of a diver: 0 still, 1 swimming hard. The spell draws the eye.
const diveNoise = a => !a.dive ? 0 : clamp(smooth(a.speed || 0, .5, 4.2) * .85 + (a.spell ? .3 : 0), 0, 1) * (hiddenAt(a) && (a.speed || 0) < .6 ? .3 : 1);

// ----- Swimming in three dimensions -----
const BODY = 1.1;                                      // a body in the water is measured this far above the feet: where the breast is
const inWater = a => a.dive ? a.base : (a.base || 0) + (a.y || 0) + BODY;
const holds = (key, pad) => keys.has(key) || touching && pads[pad].classList.contains('held');
// Called first in collide(). True: the water has settled where this body is, and nothing else need look at it.
function deepCollide(a) {
  if (!isPlayer(a)) return false;
  if (!inVale(a)) { a.dive = false; return false; }
  const f = valeFloor(a.x, a.z); if (a.friend) return !!a.dive;
  if (!a.dive) {
    if (a.fly || valeStand(a.x, a.z) > -BODY) return false;      // valeStand: the planks of the jetty count
    const high = (a.base || 0) + (a.y || 0); if (high > -BODY + .06) { a.base = -BODY; a.y = high + BODY; if (a.y > .08) return true; }      // still in the air over the lake
    dipIn(a);
  }
  if (f > -BODY + .15 && a.base > -.7) { a.dive = false; a.base = f; a.y = 0; a.vy = 0; if (a.dv) a.speed = Math.min(2, a.speed); return false; }       // ground under the feet
  const p = divePoint.set(a.x, a.base, a.z), v = a.dv ||= V(0, 0, 0);
  if (deepPush(p, .5)) { const into = v.dot(pushOut); if (into < 0) v.addScaledVector(pushOut, -into); }
  a.x = Math.min(p.x, VALE.edge - 40); a.z = p.z; a.base = Math.min(0, p.y); if (a.base === 0 && v.y > 0) v.y = 0; a.y = 0; a.vy = 0; return true;
}
const divePoint = V(0, 0, 0), diveWant = V(0, 0, 0);
function dipIn(a) {
  const hard = clamp(-(a.vy || 0) / 9, 0, 1); a.dive = true; a.dv ||= V(0, 0, 0); a.dv.set(Math.sin(a.heading) * a.speed * .6, -hard * 6.5, Math.cos(a.heading) * a.speed * .6); a.base = Math.min(-.02, inWater({ ...a, dive: false })); a.y = 0; a.vy = 0;
  if (a.torch) a.dry = 1.2; Object.assign(a, { drawn: false, torch: false, guard: false, move: null, spring: null }); surfaceSplash(a, .25 + hard);
  if (a === mine) { eyes.on = false; if (!deep.toldSwim) { deep.toldSwim = true; tell(touching ? 'The roll button takes you under, the jump button brings you up' : 'Hold C to dive and Space to rise. Shift swims hard'); } }
}
function surfaceSplash(a, size) {
  burst(V(a.x, .06, a.z), 0xe4f4f2, Math.round(8 + size * 34), 1.3 + size * 3); if (sound.ctx && sound.on) play(size > .8 ? 'bigsplash' : 'splash', nearness(a.x, a.z) * (.16 + size * .45), 1.1 - size * .25 + Math.random() * .1);
}
// Called from update() for the player at this keyboard, in place of walking. The water carries you on for a while after every stroke.
function swimDeep(a, ix, iz, amount, running, dt) {
  const v = a.dv ||= V(0, 0, 0), w = diveWant.set(0, 0, 0), top = a.base > -.42, limp = a.down > 0;
  if (!limp) {
    const free = idleHands() ? 0 : 1, lift = free * ((holds('Space', 'jump') ? 1 : 0) - (holds('KeyC', 'roll') || keys.has('KeyE') ? 1 : 0));
    let el = 0; if (!top || pitch > .8) { const tip = pitch - .24; el = clamp(-(Math.abs(tip) < .1 ? 0 : tip - Math.sign(tip) * .1) * 1.2, -1.45, 1.45); }      // you go where you look
    const f = -iz, c = Math.cos(el); w.set(-Math.sin(yaw) * c * f + Math.cos(yaw) * ix, Math.sin(el) * f + lift * (amount > .05 ? .85 : 1), -Math.cos(yaw) * c * f - Math.sin(yaw) * ix); if (top && w.y > 0) w.y = 0;
    const l = w.length(), pulse = 1 + .42 * Math.sin((a.stroke || 0) * TURN + 2.4) * (1 - .5 * (a.hard || 0));      // each kick drives you on, and between them you glide
    if (l > .05) w.multiplyScalar(Math.min(1, l) / l * (running ? top ? 3.1 : 4.4 : top ? lift < 0 ? 2.9 : 1.7 : 2.15) * pulse * paceOf(a, false));
    v.lerp(w, 1 - Math.exp(-dt * (l > .05 ? running ? 2.1 : 1.7 : .8)));
    if (l < .05 && a.base > -2.4) v.y += (a.base < -.12 ? .55 : -v.y) * dt * 2;            // near the top a body floats up by itself
    const flat = Math.hypot(w.x, w.z); if (flat > .15) turnTo(a, Math.atan2(w.x, w.z), dt * (top ? 5 : 3.4));
  } else { v.multiplyScalar(Math.exp(-dt * .9)); v.y -= .5 * dt; }
  a.x += v.x * dt; a.z += v.z * dt; a.base += v.y * dt; a.speed = v.length(); a.y = 0; a.vy = 0; a.spring = null; a.guard = false; a.drawn = false;
}

// ----- What a body looks like in the water -----
// Laid over the finished pose, like swimPose(). Which way it moves is read from the movement itself, so friends need send nothing more.
const diveWas = Array.from({ length: 15 }, () => new THREE.Quaternion()), diveHips = V(0, 0, 0), diveUp = V(0, 0, 0), diveTurn = new THREE.Quaternion(), diveEuler = new THREE.Euler();
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
// Loose hair floats: a few strands at the nape, trailing behind a swimmer and rising round one who hangs still. A hood or a helmet hides it.
function diveHair(a, u, k, go, time) {
  const look = a === mine ? LOOK : a.look, cut = look && pick(look, 'cut'), wear = look && pick(look, 'outfit'), covered = pick(look || LOOK, 'head') === 'up' && (wear === 'wanderer' || wear === 'guard') || a.plated && wear !== 'wanderer';
  if (!u.strands) { if (!look || covered || k < .02 || cut !== 'long' && cut !== 'tail') return;
    const n = cut === 'long' ? 9 : 4, idx = [], g = new THREE.BufferGeometry(); for (let s = 0; s < n; s++) for (let j = 0; j < 5; j++) { const q = (s * 6 + j) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); if (cut === 'long' && s < n - 1 && j < 4) idx.push(q + 1, q + 12, q + 3, q + 12, q + 14, q + 3); }      // long hair hangs together, only its ends are loose
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 36), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 36 }, (_, i) => [0, .5, -.86][i % 3]), 3)); g.setIndex(idx);
    const m = u.strands = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: pick(look, 'hair'), side: THREE.DoubleSide })); m.layers.set(1); m.frustumCulled = false; m.userData = { n, tail: cut === 'tail' }; u.head.add(m); }
  const m = u.strands, { n, tail } = m.userData, p = m.geometry.attributes.position; m.visible = k > .02 && !covered; if (!m.visible) return;
  for (let s = 0; s < n; s++) { const f = n > 1 ? s / (n - 1) * 2 - 1 : 0, side = tail ? f * .02 : Math.sin(f * 1.5) * .088, long = (tail ? .3 : .27 + .07 * Math.sin(s * 2.3)) * k; let x = side, y = tail ? .15 : .1 + .03 * Math.sin(s * 3.1), z = tail ? -.13 : -.105 * Math.cos(f * 1.35);
    for (let j = 0; j < 6; j++) { const t = j / 5, w = (tail ? .011 : .021) * (1 - t * .75), q = (s * 6 + j) * 2; p.setXYZ(q, x - w, y, z); p.setXYZ(q + 1, x + w, y, z);
      const wave = Math.sin(time * 1.9 - t * 3.4 + s * (tail ? 1.3 : .45)) * (.25 + t * .5), up = (1 - go) * (tail ? .15 + t * 1.15 : t * 1.1 - .45), X = side * (tail ? 1 : 2.2) * (1.3 - go) + wave * (tail ? .55 : .35), Y = up - go * 1.05 - .2 * (1 - t) + wave * .18, Z = -.75 + .35 * go + Math.sin(time * 1.3 - t * 2.6 + s) * .3 * t, l = long / 5 / Math.hypot(X, Y, Z); x += X * l; y += Y * l; z += Z * l; } }
  p.needsUpdate = true;
}
function divePose(a, u, dt, time) {
  a.diveK = clamp((a.diveK || 0) + (a.dive ? 3.4 : -3.6) * dt, 0, 1); const k = smooth(a.diveK, 0, 1), B = inWater(a); if (k <= 0) { a.diveY = null; if (u.strands) u.strands.visible = false; return; }
  if (dt > 0) { const vy = a.diveY == null ? 0 : clamp((B - a.diveY) / dt, -7, 7); a.climb = (a.climb || 0) + (vy - (a.climb || 0)) * ease(dt, 6); a.diveY = B; const turned = clamp(angleGap(a.heading, a.diveWay ?? a.heading) / dt, -3, 3); a.diveWay = a.heading; a.diveBank = (a.diveBank || 0) + (turned * -.2 - (a.diveBank || 0)) * ease(dt, 3); }
  const E1 = ease(dt, 3.4), to = (n, want, r = E1) => a[n] = (a[n] || 0) + (want - (a[n] || 0)) * r, sunk = smooth(-B, .3, 1), limp = to('limpK', a.down > 0 || a.dead ? 1 : 0, ease(dt, 1.6));
  const go = to('glides', smooth(a.speed, .3, 1.1) * (1 - limp)), hard = to('hard', smooth(a.speed, 2.5, 3.5)), crawl = to('crawls', (1 - sunk) * smooth(a.speed, 2, 2.6)) * go, still = 1 - go; a.stroke = (a.stroke || 0) + dt * go * (.4 + .16 * hard + .28 * crawl + a.speed * .035);
  const c = a.stroke, roll = Math.sin(c * TURN) * .5 * crawl, pull = smooth(c % 1, .3, .55) * (1 - smooth(c % 1, .62, .85)) * go * (1 - crawl), ph = time * 1.5 + (a.phase || 0) * .01;
  const bones = SWIM_BONES(u); bones.forEach((b, i) => diveWas[i].copy(b.quaternion)); diveHips.copy(u.hips.position);
  const wave = Math.sin(c * TURN * 2) * .1 * hard * (1 - crawl);
  u.hips.position.set(0, .945, 0); u.hips.rotation.set(wave, roll * .55, Math.sin(time * .9) * .05 * still); u.torso.rotation.set(-.1 * go - pull * .16 - wave * .7 + (.12 + Math.sin(time * .8) * .03) * still + limp * .3, roll * .5 + Math.sin(time * .7) * .1 * still, 0);
  u.head.rotation.set((-.78 * go + crawl * .2 - pull * .16) * (1 - limp) - .06 * still + limp * .55, crawl * (-.25 + Math.max(0, Math.sin(c * TURN + .4)) * -.9) + Math.sin(time * .5) * .22 * still, limp * .2);
  const lamp = a.spellUp || 0;
  u.arms.forEach((arm, i) => {
    const s = i ? 1 : -1, q = loopThrough(BREAST_ARM, c), w = loopThrough(CRAWL_ARM, c + i * .5), scull = time * (1.5 + 1.2 * (1 - sunk)) + i * .5, up = crawl * smooth((c + i * .5) % 1, .55, .75) * (1 - smooth((c + i * .5) % 1, .85, 1));
    let x = q[0] + (w[0] - q[0]) * crawl, y = q[1] + (w[1] - q[1]) * crawl, z = q[2] + (w[2] - q[2]) * crawl;
    x += (.55 + Math.sin(scull) * .12 - x) * still; y += (.3 + Math.cos(scull * 2) * .05 - y) * still; z += (.2 + Math.cos(scull) * .14 - z) * still;
    if (limp > .01) { x += (.5 - x) * limp; y += (.72 + Math.sin(ph + i) * .04 - y) * limp; z += (.28 - z) * limp; }
    if (i && lamp && !limp) { const m = lamp * (.35 + .65 * still); x += (.27 - x) * m; y += (.42 + .5 * go - y) * m; z += (.42 - z) * m; }      // the hand with the light is held out in front
    arm.shoulder.quaternion.identity(); arm.elbow.quaternion.identity(); reach(arm, s, V(s * x, y, z), 1, .9 + up * 1.4); grip(arm, s, null, i && lamp ? .3 : .05);
  });
  u.legs.forEach((leg, i) => {
    const s = i ? 1 : -1, f = loopThrough(BREAST_LEG, c + .08), flut = Math.max(crawl, hard * .85), kick = Math.sin(c * TURN * 3 + i * Math.PI), egg = time * (1.7 + 1.5 * (1 - sunk)) + i * Math.PI;
    let x = f[0] + (.09 - f[0]) * flut, y = f[1] + (.12 - f[1]) * flut, z = f[2] + (.05 + kick * .17 - f[2]) * flut, p = f[3] + (1.3 - f[3]) * flut;
    x += (.15 + Math.cos(egg) * .05 - x) * still; y += (.2 + Math.sin(egg) * .06 - y) * still; z += (.02 + Math.sin(egg) * .2 - z) * still; p += (.85 - p) * still;
    if (limp > .01) { z += (-.12 + i * .1 - z) * limp; y += (.26 - y) * limp; }
    solveLeg(u.hips, leg, [s * x, y, z, p]);
  });
  bones.forEach((b, i) => b.quaternion.slerp(diveWas[i], 1 - k)); u.hips.position.lerpVectors(diveHips, u.hips.position, k);
  diveHair(a, u, k, go, time);
  if (u.cape) { const f = Math.sin(time * 1.5 - .4), g = Math.sin(time * 1.5 - 1.8); u.cape[0].rotation.set((.05 + .1 * f) * go + (.62 + .12 * f) * still, 0, roll * .3 + Math.sin(time * .8) * .1); u.cape[1].rotation.set((.04 + .2 * g) * go + (.3 + .16 * g) * still, 0, Math.sin(time * .8 - 1) * .12); }
  const flat = Math.sqrt(Math.max(0, a.speed ** 2 - a.climb ** 2)), el = Math.atan2(a.climb, Math.max(flat, .25)), tip = to('tipNow', (.16 + .1 * Math.sin(time * .6)) * still + go * clamp(1.42 - el * sunk - pull * .1, 0, 2.95) + limp * .5, ease(dt, 4));
  diveTurn.setFromEuler(diveEuler.set(tip * k, a.heading, (Math.sin(time * .9) * .05 * still + (a.diveBank || 0) * go) * k, 'YXZ')); a.group.rotation.copy(diveEuler);
  const big = a.size || 1, sink = (.24 - .2 * go) * (1 - sunk) + Math.sin(time * 1.15 + a.x * .1) * (.035 + .02 * still), at = (B - BODY); diveUp.set(0, 1.2 * big, 0).applyQuaternion(diveTurn);
  a.group.position.set(a.x - diveUp.x * k, at + (BODY - sink + pull * .06 - diveUp.y) * k, a.z - diveUp.z * k);
}

// ----- The light in the hand -----
const handAt = a => { const s = Math.sin(a.heading), c = Math.cos(a.heading), g = a.glides || 0, e = Math.atan2(a.climb || 0, Math.max(.3, a.speed || 0)) * g; return [a.x + s * (.5 + .5 * g * Math.cos(e)) + c * .3, inWater(a) + .05 + .7 * g * Math.sin(e), a.z + c * (.5 + .5 * g * Math.cos(e)) - s * .3]; };
const gifted = () => !!cheat.own.gift, knowsSpell = () => deep.learned || gifted();
function toggleSpell() {
  if (menu || seat || mine.down > 0) return; if (!knowsSpell()) return tell('You know no light that burns under water. The stone on the great island remembers one');
  mine.spell = !mine.spell; if (sound.ctx && sound.on) { play('ring', mine.spell ? .13 : .06, mine.spell ? .62 : .4); play('cloth', .1, .5); }
}

// ----- Where the camera floats -----
// Above water it stays above, below it stays below: it never rests half in, half out, and goes through the surface in one short plunge.
const float3 = { on: false, at: V(0, 0, 0), sunk: false, y: 0, rock: 6, roll: 0 }, floatWay = V(0, 0, 0);
function deepView(look, dt) {                          // true: the camera has been placed
  const a = mine, F = float3; if (!a.dive && !F.on) return false; if (!inVale(a)) { F.on = false; return false; }
  const B = inWater(a), c = camera.position; if (!F.on || Math.hypot(F.at.x - a.x, F.at.z - a.z) > 9) { F.on = true; F.at.set(a.x, B, a.z); F.sunk = B < -1; F.y = c.y; F.rock = 7; }
  F.at.x += (a.x - F.at.x) * ease(dt, 7); F.at.z += (a.z - F.at.z) * ease(dt, 7); F.at.y += (B - F.at.y) * ease(dt, F.sunk ? 5 : 8);
  F.sunk = a.dive && B < (F.sunk ? -.5 : -.85); if (!F.sunk && pitch < .06) pitch += (.06 - pitch) * ease(dt, 7);
  if (!a.dive && Math.abs(F.at.y - B) < .03 && c.y > 0) { F.on = false; return false; }
  const reach = clamp(dist * .95, 2.4, 7.5) * (a.ride ? 1.5 : 1), t = wind.value; look.set(F.at.x, F.at.y + (F.sunk ? .3 : .35), F.at.z); if (!F.sunk) look.y = Math.max(look.y, .3);
  c.set(look.x + Math.sin(yaw) * Math.cos(pitch) * reach, look.y + Math.sin(pitch) * reach, look.z + Math.cos(yaw) * Math.cos(pitch) * reach);
  if (F.sunk) { c.x += Math.sin(t * .41) * .07; c.y += Math.sin(t * .57 + 1) * .09; c.y = Math.min(c.y, -.6); } else c.y = Math.max(c.y, .5);
  F.y += (c.y - F.y) * ease(dt, (F.y < 0) !== F.sunk ? 16 : 30); c.y = F.y;
  // Come closer rather than looking from inside the rock, and ease back out.
  const way = floatWay.subVectors(c, look), full = way.length(); way.multiplyScalar(1 / full); let s = .35;
  for (let i = 0; i < 26 && s < full; i++) { const g = deepGap(look.x + way.x * s, look.y + way.y * s, look.z + way.z * s) - .34; if (g < .02) break; s += Math.max(.1, g * .85); }
  s = Math.min(s, full); F.rock = s < F.rock ? s : F.rock + (s - F.rock) * ease(dt, 2.6); if (F.rock < full) c.copy(look).addScaledVector(way, Math.max(.45, F.rock));
  player.visible = c.distanceTo(look) > .9;           // no room for the eye but in the body itself
  F.roll += ((F.sunk ? (a.diveBank || 0) * -.10 + Math.sin(t * .37) * .012 : 0) - F.roll) * ease(dt, 2.5); return true;
}

// ----- Breath, the draught and the things you do with T -----
const BREATH = 25, DRAUGHT = 360, FLASKS = 2, BELLS = 3;
const recall = () => { if (deep.recalled) return; deep.recalled = true; Object.assign(deep, { learned: !!SAVE.deepSpell, bells: clamp(Number(SAVE.bells) || 0, 0, 9), flasks: clamp(Number(SAVE.flasks) || 0, 0, FLASKS) }); };
const deepPane = document.createElement('div'), wetPane = document.createElement('div'), breath = document.createElement('div'), deepStyle = document.createElement('style');
deepStyle.textContent = `#breath{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);display:flex;gap:5px;align-items:center;z-index:2;pointer-events:none;opacity:0;transition:opacity .6s}
  #breath i{width:11px;height:11px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(214,246,250,.85),inset 3px 3px 0 -1px rgba(255,255,255,.55);transition:transform .35s,opacity .35s} #breath i.gone{transform:scale(.2) translateY(-22px);opacity:0}
  #breath b{font:15px Fell,Georgia,serif;font-weight:400;color:#d8f1ee;text-shadow:0 1px 3px #021;margin-left:3px;white-space:nowrap} #breath b svg{width:13px;height:15px;vertical-align:-3px;margin:0 3px 0 6px;fill:none;stroke:#bfe8e2;stroke-width:1.6}
  body.menu #breath,body.seated #breath,body.vision #breath{visibility:hidden} body.touch #breath{bottom:auto;top:62px}`;
deepPane.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(0,4,10,.12) 18%,rgba(0,4,10,.8) 62%,#00030a 92%)';
wetPane.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;background:linear-gradient(rgba(214,244,244,.75),rgba(120,205,210,.55) 45%,rgba(24,120,140,.6))';
breath.id = 'breath'; breath.innerHTML = '<i></i>'.repeat(8) + '<b></b>'; document.head.append(deepStyle); document.body.append(deepPane, wetPane, breath);
const FLASK_SVG = '<svg viewBox="0 0 13 15"><path d="M4.500 1h4M5.200 1v4L1.500 11.500A1.700 1.700 0 0 0 3 14h7a1.700 1.700 0 0 0 1.500-2.500L7.800 5V1M3.300 9.500h6.400"/></svg>', deepSeen = { text: '', dark: -1, wet: -1, on: null, left: 8 };
const keepStock = () => { save('bells', deep.bells); save('flasks', deep.flasks); };
const spotOf = p => p && { x: p.x ?? p.position?.x, z: p.z ?? p.position?.z }, nearSpot = (p, r) => { const s = spotOf(p); return !!s && Math.hypot(s.x - mine.x, s.z - mine.z) < r; };
// What the greet key does here: [what the button says, what happens], or null.
function deepDeed() {
  if (!inVale(mine) || hero !== mine || menu || mine.down > 0) return null;
  if (mine.dive) return deep.flasks > 0 && deep.potion < 30 && !gifted() ? ['Drink the draught', drinkDraught] : null;
  if (mine.y > 0 || busy(mine)) return null;
  const land = typeof vale === 'undefined' ? null : vale, i = moonbells.findIndex(b => b.wait <= 0 && Math.hypot(b.x - mine.x, b.z - mine.z) < 1.5);
  if (i >= 0) return deep.bells < 9 ? ['Pick the moonbell', () => pickBell(i)] : null;
  if (nearSpot(land?.stone, 3) && !deep.learned) return ['Touch the stone', learnSpell];
  if (nearSpot(land?.cauldron, 2.6)) return deep.flasks >= FLASKS ? null : deep.bells >= BELLS ? ['Brew a moonbell draught', brewDraught] : ['Look into the cauldron', () => tell(`It wants three moonbells. You have ${['none', 'one', 'two'][deep.bells]}. They shine along the shore and on the islands`)];
  if (deep.flasks > 0 && deep.potion < 30 && valeFloor(mine.x, mine.z) < .25) return ['Drink the moonbell draught', drinkDraught];
  return null;
}
function deepAct() { const d = deepDeed(); if (d) d[1](); return !!d; }
function pickBell(i) {
  const b = moonbells[i]; b.wait = 240; deep.bells++; keepStock(); showBells(); gesture(mine, 'pray', .7); burst(V(b.x, b.y + .4, b.z), 0xbfeaff, 12, 1.2); peal('ring', .1, 2.2); peal('ring', .06, 2.8, .12);
  tell(deep.bells < BELLS ? `A moonbell. ${BELLS - deep.bells === 1 ? 'One more' : 'Two more'} for a draught` : 'Enough moonbells for a draught. The cauldron stands on the shore');
}
function brewDraught() {
  deep.bells -= BELLS; deep.flasks++; keepStock(); const s = spotOf(vale.cauldron), y = valeFloor(s.x, s.z) + .9; for (let i = 0; i < 4; i++) setTimeout(() => burst(V(s.x, y, s.z), i % 2 ? 0xbfeaff : 0x8fe0c8, 16, 1.6), i * 260);
  peal('splash', .2, .7); peal('drip1', .3, .6, .5); peal('ring', .12, 1.4, 1); decree('A moonbell draught', 'Six minutes under the water. Drink it when you swim' + (deep.flasks < FLASKS ? '' : '. You can carry no more'));
}
function drinkDraught() {
  deep.flasks--; deep.potion = DRAUGHT; deep.air = 1; keepStock(); peal('drip2', .4, .7); peal('drip1', .35, .55, .25); peal('ring', .1, 1.1, .5); blowBubbles(mine, 10); tell('The water turns soft in your throat. You can breathe it');
}
function learnSpell() {
  deep.learned = true; save('deepSpell', 1); const s = spotOf(vale.stone); burst(V(s.x, valeFloor(s.x, s.z) + 1.3, s.z), 0xbfeaff, 40, 2.4); peal('ring', .2, .5); peal('ring', .14, .75, .3); peal('ring', .12, 1.5, .7);
  decree('The drowned light', touching ? 'Under water, the flame button lights it in your hand' : 'Under water, X lights it in your hand');
}
// ----- Moonbells: small pale flowers that give off their own light -----
const moonbells = [], bellMesh = { root: null, flower: null };
{ const at = (x, z) => moonbells.push({ x, z, y: valeFloor(x, z), wait: 0 }), shore = q => { for (let r = 300; r < 470; r += .5) { const x = VALE.x + Math.cos(q) * r, z = VALE.z + Math.sin(q) * r; if (valeShore(x, z) > 2.4 + 2 * Math.sin(q * 37)) return at(x, z); } };
  for (const q of [-.62, -.3, -.02, .2, .37, .66, .98]) shore(q); for (const [i, q, k] of [[0, .5, .62], [0, 2.6, .55], [1, 1, .5], [2, 0, .5], [3, 4, .45], [4, 1.7, .5]]) { const [x, z, r] = VALE.isles[i]; at(x + Math.cos(q) * r * k, z + Math.sin(q) * r * k); } }
function growBells() {
  const leaf = (a, l, c) => paint(new THREE.ConeGeometry(.035, l, 4).scale(1, 1, .35).translate(0, l / 2, 0).rotateX(.5).rotateY(a), c), g = [leaf(0, .34, 0x2f5a3a), leaf(2.1, .3, 0x3a6a44), leaf(4.2, .32, 0x2a5236)];
  for (const [a, h, b] of [[.6, .5, .13], [2.7, .42, .11], [4.6, .36, .1]]) { const x = Math.cos(a) * b, z = Math.sin(a) * b; g.push(paint(new THREE.CylinderGeometry(.008, .012, h, 4).translate(0, h / 2, 0).rotateZ(-x / h * .8).rotateX(z / h * .8), 0x4a7a52), paint(new THREE.CylinderGeometry(.022, .066, .09, 6, 1, true).translate(x, h - .05, z), (X, y) => y > h - .05 ? 0x8fc4ff : 0xe4fbff), paint(new THREE.SphereGeometry(.024, 5, 4).translate(x, h - .075, z), 0xfff4c0)); }
  const root = bellMesh.root = new THREE.Group(), list = moonbells.map(b => matrix(V(b.x, b.y, b.z), b.x * 7, 1.25)); scene.add(root);
  const f = bellMesh.flower = new THREE.InstancedMesh(merge(g), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x46586a }), list.length); f.frustumCulled = false; root.add(f);
  const halo = bellMesh.halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(moonbells.flatMap(b => [b.x, b.y + .5, b.z]), 3)), new THREE.PointsMaterial({ map: canvasTexture(16, (c, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; c.fillStyle = `rgba(150,215,255,${Math.max(0, 1 - d) ** 2 * .7})`; c.fillRect(x, y, 1, 1); } }, true), size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.frustumCulled = false; root.add(halo); showBells();
}
function showBells() { if (!bellMesh.root) return; moonbells.forEach((b, i) => { bellMesh.flower.setMatrixAt(i, matrix(V(b.x, b.y, b.z), b.x * 7, b.wait > 0 ? 0 : 1.25)); bellMesh.halo.geometry.attributes.position.setY(i, b.wait > 0 ? -999 : b.y + .5); }); bellMesh.flower.instanceMatrix.needsUpdate = true; bellMesh.halo.geometry.attributes.position.needsUpdate = true; }

// ----- Drowning -----
const valeBeach = (() => { for (let r = 300; r < 470; r += .5) { const x = VALE.x + Math.cos(.16) * r, z = VALE.z + Math.sin(.16) * r; if (valeShore(x, z) > 2.2) return { x, z }; } })();
function wakeOnBeach() {
  const p = valeBeach; Object.assign(mine, { x: p.x, z: p.z, dive: false, spell: false, base: valeFloor(p.x, p.z), y: 0, vy: 0, speed: 0, kx: 0, kz: 0, diveK: 0, limpK: 0, dry: 0, torch: false }); mine.dv?.set(0, 0, 0); heading = mine.heading = -Math.PI / 2; yaw = Math.PI / 2; pitch = .24; float3.on = false; deep.air = 1; deep.potion = 0; deep.lost = false; deep.wake = 1;
  if (!deep.toldBeach) { deep.toldBeach = true; tell('The lake has given you back'); }
}
function breathe(dt) {
  const under = mine.dive && mine.base < -.4, free = gifted() || mine.safe; deep.potion = gifted() ? DRAUGHT : Math.max(0, deep.potion - dt);
  if (mine.dive && mine.down > 0) deep.lost = true; if (deep.lost && !(mine.down > 0)) return wakeOnBeach();
  if (!under) { if (deep.air < .5 && mine.dive && deep.gasp !== 1) { deep.gasp = 1; peal('ragged1', .3, 1.2); } deep.air = Math.min(1, deep.air + dt / 2.2); if (deep.air > .9) deep.gasp = 0; return; }
  if (deep.potion > 0 || free) { deep.air = Math.min(1, deep.air + dt); if (!free) for (const [t, words] of [[60, 'A minute left of the draught'], [20, 'The water grows heavy in your chest']]) if (deep.potion < t && deep.potion + dt >= t) tell(words + (deep.flasks ? touching ? '. Drink again' : '. T drinks again' : '')); return; }
  if (mine.down > 0) return; deep.air -= dt / BREATH;
  if (deep.air < .42) { deep.beat = (deep.beat || 0) - dt; if (deep.beat <= 0) { deep.beat = .62 + deep.air * 1.1; const v = .16 + (.42 - deep.air) * .9; peal('land', v, .42); peal('land', v * .7, .36, .19); } }
  if (deep.air <= 0) { deep.air = 0; Object.assign(mine, { hp: 0, down: 3.6, downFor: 3.6, move: null, spell: false }); deep.lost = true; blowBubbles(mine, 22); peal('under', .6, .7); }
}
function showBreath(dt) {
  const seen = inVale(mine) && (mine.dive || deep.air < .98 || deep.bells > 0 && nearSpot(typeof vale === 'undefined' ? null : vale.cauldron, 9)), S = deepSeen; if (S.on !== seen) { S.on = seen; breath.style.opacity = seen ? 1 : 0; }
  const low = mine.dive || deep.lost ? smooth(.45 - deep.air, 0, .45) : 0, wake = deep.wake = Math.max(0, (deep.wake || 0) - dt * .45), dark = Math.round(Math.max(low * (.82 + .1 * Math.sin((deep.beat || 0) * 9)), deep.lost ? 1 - smooth(mine.down, 0, 1.6) * .3 : 0, wake) * 50) / 50; if (S.dark !== dark) deepPane.style.opacity = S.dark = dark; const full = deep.lost && mine.down < 1.2 || wake > 0 ? Math.max(wake, deep.lost ? 1 - mine.down / 1.2 : 0) : 0; deepPane.style.backgroundColor = full ? `rgba(0,3,8,${full.toFixed(2)})` : '';
  deep.splash = Math.max(0, (deep.splash || 0) - dt * 2.6); const wet = Math.round(deep.splash ** 2 * 25) / 25; if (S.wet !== wet) wetPane.style.opacity = S.wet = wet;
  if (!seen) return; const calm = deep.potion > 0 || gifted(), left = calm ? 0 : Math.ceil(deep.air * 8 - .01), full8 = calm || !mine.dive && deep.air >= .98; if (S.left !== left || S.calm !== full8) { S.left = left; S.calm = full8; [...breath.children].forEach((e, i) => { if (i < 8) { e.hidden = full8; e.classList.toggle('gone', i >= left); } }); }
  const m = Math.floor(deep.potion / 60), clock = gifted() ? 'without end' : deep.potion > 0 ? m + ':' + String(Math.floor(deep.potion % 60)).padStart(2, '0') : '', text = clock + '|' + deep.flasks + '|' + (mine.dive ? 0 : deep.bells); if (S.text === text) return; S.text = text;
  breath.lastChild.innerHTML = (clock ? FLASK_SVG + clock : '') + (deep.flasks && !gifted() ? (clock ? ' + ' : FLASK_SVG) + deep.flasks : '') + (!mine.dive && deep.bells ? ' &nbsp;' + deep.bells + ' moonbell' + (deep.bells > 1 ? 's' : '') : '');
}

// ----- Building it: shapes -----
// Its own dice, so nothing else in the world shifts.
let diceSeed = 90210; const dice = (a = 0, b = 1) => { diceSeed = diceSeed * 16807 % 2147483647; return a + (b - a) * diceSeed / 2147483647; }, anyOf3 = list => list[Math.floor(dice(0, list.length - .001))];
const deepLump = (x, y, z) => Math.sin(x * 1.31 + y * .73 + 1.1) * Math.cos(z * 1.17 - y * .91) + .5 * Math.sin(x * 2.9 - z * 2.3 + y * 1.7) + .25 * Math.sin(x * 6.1 + y * 5.3 - z * 5.7);
const deepC = new THREE.Color(), deepC2 = new THREE.Color();
// Colours by corner; `how` gets position and normal and answers with a Color or a number.
function tinge(g, how) { const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const c = typeof how === 'function' ? how(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)) : how; deepC2.set(c); col.set([deepC2.r, deepC2.g, deepC2.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
const plain3 = g => { g.deleteAttribute('uv'); if (g.index) { const i = g.toNonIndexed(); return i; } return g; }, fuse = list => mergeGeometries(list.map(plain3)), mix2 = (a, b, k) => deepC.set(a).lerp(deepC2.set(b), clamp(k, 0, 1)).getHex();
function lumpy(g, amount, size, sx = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1, k = 1 + deepLump(x * size + sx, y * size, z * size + sx) * amount / l; p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
// A bent limbOf: rings of `seg` corners along a line of points with a radius at each.
function limbOf(points, radii, seg, color, cap = true) {
  const pos = [], idx = [], n = points.length, side = V(0, 0, 0), up = V(0, 0, 0), dir = V(0, 0, 0), ref = V(.31, .2, .93).normalize();
  for (let i = 0; i < n; i++) { dir.subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]).normalize(); side.crossVectors(dir, Math.abs(dir.dot(ref)) > .9 ? UP : ref).normalize(); up.crossVectors(side, dir); for (let k = 0; k < seg; k++) { const a = k / seg * TURN, r = radii[i] ?? radii; pos.push(points[i].x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * r, points[i].y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * r, points[i].z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * r); } }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  if (cap) { const c = pos.length / 3; pos.push(...points[n - 1].toArray()); for (let k = 0; k < seg; k++) idx.push((n - 1) * seg + k, (n - 1) * seg + (k + 1) % seg, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return tinge(g, color);
}
const block = (w, h, d, x, y, z, color, ry = 0, rx = 0, rz = 0) => tinge(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z), color);
// Corals: living things in clear colours, paler where they grow.
function branches(size, color, tip, flat = 1, forks = 3) {
  const out = [], grow = (at, dir, len, r, level) => { const to = at.clone().addScaledVector(dir, len); out.push(limbOf([at, at.clone().lerp(to, .5).addScaledVector(UP, len * .06), to], [r, r * .85, r * .62], 4, (x, y) => mix2(color, tip, (y / size - .35) * 1.4), level === 0)); if (!level) return; for (let i = 0; i < (level > 1 ? forks : 2); i++) { const a = dice(0, TURN), s = dice(.5, .95); grow(to, V(dir.x + Math.cos(a) * s, dir.y + .35, dir.z + Math.sin(a) * s * flat).normalize(), len * dice(.62, .82), r * .66, level - 1); } };
  grow(V(0, -.1, 0), UP.clone(), size * .34, size * .085, 3); const g = fuse(out); g.scale(1, 1, flat); return g;
}
const brain = (r, color, dark) => { const g = new THREE.SphereGeometry(r, 14, 9, 0, TURN, 0, 1.75).scale(1, .82, 1); lumpy(g, r * .05, 4 / r); return tinge(g, (x, y, z) => mix2(dark, color, .55 + .9 * Math.sin(x * 17 / r + Math.sin(z * 9 / r) * 2) * Math.cos(z * 13 / r + y * 9 / r))); };
const table = (r, h, color, rim) => fuse([limbOf([V(0, -.1, 0), V(0, h * .6, 0), V(0, h, 0)], [r * .16, r * .12, r * .3], 6, color, false), tinge(lumpy(new THREE.CylinderGeometry(r, r * .3, h * .3, 13, 2).translate(0, h, 0), r * .05, 2 / r), (x, y, z) => mix2(color, rim, Math.hypot(x, z) / r * 1.5 - .6))]);
const tubes = (n, h, color, lip) => fuse(Array.from({ length: n }, (_, i) => { const a = i / n * TURN + dice(0, .6), k = i ? .16 + h * .1 : 0, H = h * dice(.55, 1), r = h * .1, x = Math.cos(a) * k, z = Math.sin(a) * k, lean = V(x * .7, 0, z * .7), P = [V(x, -.08, z), V(x, H * .5, z).addScaledVector(lean, .4), V(x, H, z).add(lean), V(x, H * .96, z).add(lean), V(x, H * .5, z).addScaledVector(lean, .5)]; return limbOf(P, [r * .8, r, r * 1.2, r * .8, r * .5], 6, (X, y) => y > H * .9 ? lip : mix2(color, 0x1a1020, y < H * .52 && y > H * .48 ? .8 : .35 - y / H * .4), false); }));
const anemone = (r, color, tip) => fuse([tinge(new THREE.SphereGeometry(r * .5, 7, 4, 0, TURN, 0, 1.6), color), ...Array.from({ length: 17 }, (_, i) => { const a = i * 2.4, k = Math.sqrt(i / 17), l = r * dice(.8, 1.1), b = V(Math.cos(a) * k * r * .4, r * .3, Math.sin(a) * k * r * .4), e = V(Math.cos(a) * k * r * 1.1, r * .3 + l * (1.1 - k * .7), Math.sin(a) * k * r * 1.1); return limbOf([b, b.clone().lerp(e, .5).addScaledVector(UP, l * .12), e], [r * .075, r * .06, r * .035], 3, (x, y) => mix2(color, tip, y / r - .4)); })]);
const fan3 = (r, color, tip) => branches(r * 1.25, color, tip, .16, 4);
const boulder = (r, detail, seed, squash = .75) => lumpy(new THREE.IcosahedronGeometry(r, detail).scale(1, squash, 1), r * .2, 1.6 / r, seed);
const REEF = [[0xe0584a, 0xffb088], [0xe8893a, 0xf8c878], [0xc24a86, 0xf4a4c4], [0x8a54c0, 0xc49cf0], [0xe0b440, 0xf4dc88], [0x35a89a, 0x9ae8d0], [0x4a78d0, 0x9cc8f4], [0xc8a86a, 0xf0dcb0]];
const stoneTint = (x, y, z, nx, ny) => { const l = deepLump(x * .5, y * .9, z * .5); return mix2(mix2(0x59605f, 0x7d8276, .5 + l * .4), 0x5d7a4e, smooth(ny, .35, .9) * .55); };
const reefTint = (x, y, z, nx, ny) => { const l = deepLump(x * .8, y * .8, z * .8); return mix2(stoneTint(x, y, z, nx, ny), l > .35 ? 0xb85878 : l > -.1 ? 0x8a6a9a : l > -.6 ? 0xb8844a : 0x4a8a78, .3 + .45 * Math.abs(deepLump(x * 2, y * 2, z * 2))); };
function growth(size) {                                // a rock grown over with coral: seven or eight sorts crowded together
  const list = [tinge(boulder(size * .62, 1, dice(0, 50), .6), stoneTint)], put = (g, a, k, s = 1) => { const y = size * .36 * Math.sqrt(Math.max(0, 1 - k * k)); list.push(g.scale(s, s, s).rotateX(Math.sin(a) * k * .5).rotateZ(-Math.cos(a) * k * .5).translate(Math.cos(a) * k * size * .62, y - .05, Math.sin(a) * k * size * .62)); };
  const kinds = [() => branches(size * .8, ...anyOf3(REEF)), () => brain(size * .3, ...[...anyOf3(REEF)].reverse()), () => table(size * .5, size * .4, ...anyOf3(REEF)), () => tubes(5, size * .7, ...anyOf3(REEF)), () => fan3(size * .8, ...anyOf3(REEF)), () => anemone(size * .24, ...anyOf3(REEF)), () => brain(size * .2, ...anyOf3(REEF))];
  put(anyOf3([kinds[0], kinds[2], kinds[4]])(), dice(0, 6), .1, 1.05); for (let i = 0; i < 6; i++) put(anyOf3(kinds)(), i / 6 * TURN + dice(-.3, .3), dice(.6, 1.05), dice(.6, 1)); return fuse(list);
}
// A grotto's shell in one piece: over the outside, round the lip of the mouth, and along the inside.
function* shellShape(h) {
  const N = 24, prof = [], pos = [], idx = [], R = h.rock.r, m = V(h.rock.mx, h.rock.my, h.rock.mz), s = V(0, 1, 0).cross(m).normalize(), t = V(0, 0, 0).crossVectors(m, s), w = h.rock.wide; for (let i = 0; i <= 11; i++) prof.push([Math.PI + (w - Math.PI) * i / 11, 1]); prof.push([w - .1, .35], [w - .1, -.35]); for (let i = 0; i <= 9; i++) prof.push([w + (Math.PI - w) * i / 9, -1]);
  const outer = d => .55 * deepLump(d.x * 2.3 + h.x, d.y * 2.3 + h.z, d.z * 2.3);
  for (const [q, side] of prof) for (let k = 0; k < N; k++) { const f = k / N * TURN, cq = Math.cos(q), sq = Math.sin(q), dx = m.x * cq + (s.x * Math.cos(f) + t.x * Math.sin(f)) * sq, dy = m.y * cq + (s.y * Math.cos(f) + t.y * Math.sin(f)) * sq, dz = m.z * cq + (s.z * Math.cos(f) + t.z * Math.sin(f)) * sq, l = deepLump(dx * 2.3 + h.x, dy * 2.3 + h.z, dz * 2.3), r = R + side * SHELL + (side > 0 ? Math.max(-.1, .45 + l * .55) : side < -.5 ? -l * .12 : l * .15); pos.push(dx * r, dy * r, dz * r); }
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const dark = h.kind !== 'coral' && h.y < -60;
  tinge(g, (x, y, z, nx, ny) => { const inside = Math.hypot(x, y, z) < R, l = deepLump(x, y * 1.6, z); return h.kind === 'coral' ? mix2(inside ? 0x5a5060 : 0x8a7a70, inside ? 0x7a4468 : reefTint(x, y, z, nx, ny), inside ? .3 + l * .35 : .8) : mix2(inside ? 0x3a3e42 : dark ? 0x4a4f55 : 0x5c625f, dark ? 0x6a6c70 : 0x7c8276, .4 + l * .4 + ny * .2); });
  const list = [plain3(g)];
  if (h.kind === 'carved') for (let i = 0; i < 13; i++) { const f = i / 13 * TURN, q = w - .03, c = Math.cos(q) * (R + .5), o = Math.sin(q) * (R + .35); const b = new THREE.BoxGeometry(o * .44, .8, .75).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().makeBasis(s.clone().multiplyScalar(-Math.sin(f)).addScaledVector(t, Math.cos(f)), s.clone().multiplyScalar(Math.cos(f)).addScaledVector(t, Math.sin(f)), m).setPosition(m.clone().multiplyScalar(c).addScaledVector(s, Math.cos(f) * o).addScaledVector(t, Math.sin(f) * o))); list.push(plain3(tinge(b, i % 3 ? 0x73777c : 0x868a8c))); }
  if (h.kind === 'coral') for (let i = 0; i < 74; i++) { if (i % 8 === 7) yield; const rim = i > 26, q = rim ? dice(w + .04, 1.35) : dice(w + .12, 2.4), f = dice(0, TURN), d = m.clone().multiplyScalar(Math.cos(q)).addScaledVector(s, Math.cos(f) * Math.sin(q)).addScaledVector(t, Math.sin(f) * Math.sin(q)); if (d.y < (rim ? -.55 : -.1)) continue; const small = rim ? .8 : 1.1; const c = anyOf3([() => branches(dice(.8, 1.4), ...anyOf3(REEF)), () => fan3(dice(.9, 1.6), ...anyOf3(REEF)), () => brain(dice(.35, .8), ...anyOf3(REEF)), () => tubes(4, dice(.6, 1.1), ...anyOf3(REEF)), () => anemone(.4, ...anyOf3(REEF)), () => table(dice(.5, .8), .3, ...anyOf3(REEF))])(); list.push(c.scale(small, small, small).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().lerp(UP, .3).normalize())).translate(...d.multiplyScalar(R + SHELL + .38 + outer(d)).toArray())); }
  return fuse(list);
}

// ----- Building it: the place -----
const deepParts = [];                                  // everything that is left out of the picture when it is far away: { m, x, y, z, r, reach }
function place3(geo, mat, x = 0, y = 0, z = 0, reach = 74) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.updateMatrix(); m.matrixAutoUpdate = false; geo.computeBoundingSphere(); const s = geo.boundingSphere; deep.root.add(m); deepParts.push({ m, x: x + s.center.x, y: y + s.center.y, z: z + s.center.z, r: s.radius, reach }); return m; }
function strew(geo, mat, list, reach, size = 30) {     // many of one shape, kept in squares; list: [x, y, z, turn, scale (number or Vector3), lean x, lean z]
  const cells = new Map(); for (const i of list) { const id = Math.floor(i[0] / size) + ',' + Math.floor(i[2] / size); (cells.get(id) || cells.set(id, []).get(id)).push(i); } geo.computeBoundingSphere();
  for (const c of cells.values()) { const m = new THREE.InstancedMesh(geo, mat, c.length); c.forEach((i, k) => m.setMatrixAt(k, matrix(V(i[0], i[1], i[2]), i[3] || 0, i[4] ?? 1, i[5] || 0, i[6] || 0))); m.computeBoundingSphere(); m.matrixAutoUpdate = false; const s = m.boundingSphere; deep.root.add(m); deepParts.push({ m, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, reach }); }
}
const slopeAt = (x, z) => Math.hypot(valeFloor(x + .8, z) - valeFloor(x - .8, z), valeFloor(x, z + .8) - valeFloor(x, z - .8)) / 1.6;
const clearOf = (x, z, more = 1.5) => deepHides.every(h => Math.hypot(x - h.x, z - h.z) > h.r + more);
function* sow(count, x0, x1, z0, z1, fits, tries = 14) { for (let n = 0, t = 0; n < count && t < count * tries; t++) { const x = dice(x0, x1), z = dice(z0, z1), y = valeFloor(x, z); if (y > -1 || !fits(x, y, z)) continue; n++; yield [x, y, z]; } }
const SHIP = { x: lakeX(-697), z: lakeZ(24), turn: .35, list: .34 };
const SHIP2 = { x: lakeX(-896), z: lakeZ(22), turn: 2.5, list: -.3 };
const WHOLE = [-1380, -596, -420, 300];                // the box the lake lies in
function* buildDeep() {
  const rockMat = deepMaterial({ vertexColors: true, grain: .16, rough: .34 }), livingMat = deepMaterial({ vertexColors: true, grain: .05, rough: .22, side: THREE.DoubleSide, sway: .02, high: 1 }), bigMat = deepMaterial({ vertexColors: true, grain: .11, rough: .4, side: THREE.DoubleSide });
  // The bed, in squares. Pale sand on the shelf, weed on what is level, bare rock where it is steep, grey silt in the dark.
  const S = 3.5, CH = 16;
  for (let bx = WHOLE[0]; bx < WHOLE[1]; bx += S * CH) { for (let bz = WHOLE[2]; bz < WHOLE[3]; bz += S * CH) {
    let low = 99; const pos = [], nor = [], col = [], idx = [], W = CH + 1; for (let k = 0; k < W; k++) for (let i = 0; i < W; i++) {
      const x = bx + i * S, z = bz + k * S, y = valeFloor(x, z), gx = (valeFloor(x + .7, z) - valeFloor(x - .7, z)) / 1.4, gz = (valeFloor(x, z + .7) - valeFloor(x, z - .7)) / 1.4, l = Math.hypot(gx, 1, gz), up = 1 / l, n = deepLump((x - VALE_WAS) * .16, y * .1, z * .16), band = Math.sin(y * 1.1 + n * 1.6); low = Math.min(low, y);
      pos.push(x - bx, Math.min(y, 3), z - bz); nor.push(-gx / l, up, -gz / l);
      const sand = mix2(0xd8c794, 0xb7a878, .5 + n * .4), weed = mix2(0x6f8a4a, 0x4f7a5a, .5 + n * .5), rock = mix2(mix2(0x6a7070, 0x868a80, .5 + band * .5), 0x4e5a58, smooth(-y, 28, 185) * .8), silt = mix2(0x5a5a5c, 0x46484e, .5 + n * .4), soft = mix2(mix2(sand, weed, smooth(n, .1, .9) * .75), silt, smooth(-y, 42, 165));
      deepC.set(mix2(rock, soft, smooth(up, .66, .88))); col.push(deepC.r, deepC.g, deepC.b);
    }
    for (let k = 0; k < CH; k++) for (let i = 0; i < CH; i++) { const a = k * W + i; if (pos[a * 3 + 1] > 1 && pos[(a + W + 1) * 3 + 1] > 1 && pos[(a + 1) * 3 + 1] > 1) continue; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    if (low < 0 && idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); place3(g, rockMat, bx, 0, bz, 96); }
    yield; }
  }
  // Hollows.
  for (const h of deepHides) if (h.rock) { place3(yield* shellShape(h), h.kind === 'coral' ? livingMat : bigMat, h.rock.x, h.rock.y, h.rock.z, 66); yield; }
  // Boulders and slabs: thick at the feet of the slopes, lying like steps in the blue.
  const stones = [0, 1, 2].map(i => fuse([tinge(boulder(1, 1, i * 13 + 3, .8), stoneTint)])), slab = fuse([tinge(lumpy(new THREE.BoxGeometry(2, .7, 1.5, 3, 2, 3), .16, 1.7, 5), stoneTint)]), heaps = [[], [], []], steps = [];
  for (const [x, y, z] of sow(1700, ...WHOLE, (x, y, z) => deepLump((x - VALE_WAS) * .07, 0, z * .07) > .1 && clearOf(x, z))) { if (++deepState.tick % 8 === 0) yield;  const s = dice(.35, 1) ** 2 * (y < -20 ? 3.4 : 1.9) + .25; heaps[Math.floor(dice(0, 2.99))].push([x, y - s * .15, z, dice(0, 6), V(s, s * dice(.7, 1.25), s)]); if (s > 1) addRock({ x, y: y - s * .1, z, r: s * .84 }); }
  for (let i = 0; i < 3; i++) { strew(stones[i], rockMat, heaps[i], 62); yield; }
  for (const [x, y, z] of sow(640, ...WHOLE, (x, y, z) => y < -18 && y > -215 && slopeAt(x, z) > .55 && clearOf(x, z, 3))) { if (++deepState.tick % 8 === 0) yield;  const s = dice(1.6, 4.2), e = 1.5, way = Math.atan2(valeFloor(x + e, z) - valeFloor(x - e, z), valeFloor(x, z + e) - valeFloor(x, z - e)); steps.push([x, y + dice(-.3, .5), z, way + dice(-.3, .3), V(s, dice(1, 2.6), s * .8), dice(-.08, .08), dice(-.08, .08)]); }
  strew(slab, rockMat, steps, 66); yield;
  // The reef: gardens along the eastern shelf and round the islands.
  const gardens = (x, y, z) => y < -2.6 && y > -19 && slopeAt(x, z) < .9 && (x > -795 || VALE.isles.some(i => Math.hypot(x - i[0], z - i[1]) < i[2] + 32) || Math.hypot(x - lakeX(-944), z - lakeZ(-92)) < 72 || deepLump((x - VALE_WAS) * .05, 3, z * .05) > .75), reefAt = (x, z) => deepLump((x - VALE_WAS) * .09 + 4, 1, z * .09);
  const clumps = []; for (let i = 0; i < 5; i++) { clumps.push([growth(1.7), []]); yield; }
  for (const [x, y, z] of sow(900, ...WHOLE, (x, y, z) => gardens(x, y, z) && reefAt(x, z) > .22 && clearOf(x, z, .8), 40)) { if (++deepState.tick % 8 === 0) yield;  const s = dice(.75, 1.7); anyOf3(clumps)[1].push([x, y - .1, z, dice(0, 6), s]); addRock({ x, y: y + .1, z, r: s * .95 }); }
  for (const [g, list] of clumps) { strew(g, livingMat, list, 56, 26); yield; }
  const singles = [branches(1, ...REEF[0]), branches(1.1, ...REEF[4]), fan3(1.3, ...REEF[2]), fan3(1.2, ...REEF[3]), brain(.6, 0xd8b45a, 0x6a5a2a), tubes(6, 1, ...REEF[1]), anemone(.35, ...REEF[5]), table(.8, .5, ...REEF[6])].map(g => [g, []]);
  for (const [x, y, z] of sow(2600, ...WHOLE, (x, y, z) => gardens(x, y, z) && reefAt(x, z) > -.25, 30)) { if (++deepState.tick % 8 === 0) yield; anyOf3(singles)[1].push([x, y, z, dice(0, 6), dice(.45, 1.15)]); }
  for (const [g, list] of singles) { strew(g, livingMat, list, 40, 34); yield; }
  // Arches grown over with coral, to swim through.
  for (const [ax, az, span, high, turn] of [[-636, -22, 8, 5, .3], [-646, -70, 10, 6.4, 1.2], [-652, 24, 9, 6, -.5], [-659, -110, 8, 5, .9], [-789, 12, 7, 5, .4], [-746, -112, 8, 5, 2], [-946, -50, 9, 5.5, .2], [-685, 47, 8, 5, 1.7], [-641, -46, 12, 8, .8], [-650, -2, 14, 9, 2.4], [-862, 60, 10, 6, 1.1]].map(([x, z, ...a]) => [lakeX(x), lakeZ(z), ...a])) {
    const P = [], R = [], cx = Math.cos(turn), sz = Math.sin(turn), base = Math.min(valeFloor(ax - cx * span / 2, az - sz * span / 2), valeFloor(ax + cx * span / 2, az + sz * span / 2)); for (let i = 0; i <= 14; i++) { const q = i / 14 * Math.PI, k = Math.cos(q); P.push(V(-k * span / 2 * cx, Math.sin(q) * high - 1.2 * Math.abs(k) ** 6 + deepLump(i * .6, ax, 0) * .25, -k * span / 2 * sz + deepLump(ax, i * .7, 0) * .35)); R.push(1.35 - .55 * Math.sin(q) + deepLump(i, 2, az) * .18); }
    const list = [limbOf(P, R, 10, reefTint, false)]; for (let i = 0; i < 46; i++) { if (++deepState.tick % 8 === 0) yield; const k = dice(1, 13), j = Math.floor(k), p = P[j].clone().lerp(P[j + 1], k - j), d = V(dice(-1, 1), dice(-.3, 1), dice(-1, 1)).normalize(); p.addScaledVector(d, R[j] * .85); list.push(anyOf3([() => branches(dice(.9, 1.6), ...anyOf3(REEF)), () => fan3(dice(1.1, 1.9), ...anyOf3(REEF)), () => brain(dice(.35, .75), ...anyOf3(REEF)), () => tubes(4, dice(.7, 1.3), ...anyOf3(REEF)), () => anemone(.42, ...anyOf3(REEF)), () => table(dice(.5, .9), .35, ...anyOf3(REEF))])().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d)).translate(p.x, p.y, p.z)); }
    place3(fuse(list), livingMat, ax, base, az, 60); for (let i = 0; i < 14; i += 2) addRock({ x: ax + P[i].x, y: base + P[i].y, z: az + P[i].z, X: ax + P[i + 2].x, Y: base + P[i + 2].y, Z: az + P[i + 2].z, r: R[i + 1] * .92 }); yield;
  }
  // Sea grass on the sand.
  { const g = fuse(Array.from({ length: 9 }, (_, i) => { const h = dice(.45, 1), a = dice(0, 6), r = dice(0, .3), b = new THREE.PlaneGeometry(.075, h, 1, 3).translate(0, h / 2, 0), p = b.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / h; p.setX(k, p.getX(k) * (1 - t * .75)); p.setZ(k, t * t * .16); } b.rotateY(a).translate(Math.cos(a * 3) * r, 0, Math.sin(a * 3) * r); b.computeVertexNormals(); const n = b.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); return tinge(b, (x, y) => mix2(0x2f5a34, 0xa8c860, y)); })), list = [];
    for (const [x, y, z] of sow(8200, ...WHOLE, (x, y, z) => y > -15 && y < -1.4 && deepLump((x - VALE_WAS) * .13 + 9, 0, z * .13) > -.05 && reefAt(x, z) < .7 && slopeAt(x, z) < .7, 12)) { if (++deepState.tick % 8 === 0) yield; list.push([x, y - .03, z, dice(0, 6), dice(.7, 1.5)]); }
    strew(g, deepMaterial({ vertexColors: true, side: THREE.DoubleSide, grain: 0, sway: .16, high: 1, reach: 34 }), list, 34, 34); yield; }
  // The kelp forest: whole trees of weed, from the slope up towards the light.
  { const H = 15, P = Array.from({ length: 11 }, (_, i) => V(Math.sin(i * .9) * .16, i / 10 * H, Math.cos(i * .7) * .16)), leaf = [limbOf(P, P.map((_, i) => .07 - i * .004), 4, (x, y) => mix2(0x4a4a1e, 0x8a7a2c, y / H))];
    for (let i = 0; i < 40; i++) { const y = .8 + i / 40 * (H - .8), a = i * 2.4, l = 1.15 + .5 * Math.sin(i * 1.7) - (y / H) ** 4 * .4, b = new THREE.PlaneGeometry(l, .22, 3, 1).translate(l / 2, 0, 0), p = b.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getX(k) / l; p.setY(k, p.getY(k) * (1 - t * .8) * (.6 + t) + t * .5 - t * t * .75); p.setZ(k, Math.sin(t * 5 + i) * .1); } b.rotateY(a).translate(Math.sin(y) * .1, y, 0); b.computeVertexNormals(); leaf.push(tinge(b, (x, Y) => mix2(0x5a6a24, 0xc0a23c, Y / H * .9 + .1 * Math.sin(i)))); }
    const list = [], wood = (x, z) => deepLump((x - VALE_WAS) * .06 + 2, 0, z * .06 + 5); for (const [x, y, z] of sow(1500, ...WHOLE, (x, y, z) => y < -14 && y > -78 && (x > -845 || deepLump((x - VALE_WAS) * .03, 7, z * .03) > .4) && wood(x, z) > .05 && clearOf(x, z, 2) && Math.hypot(x - SHIP.x, z - SHIP.z) > 15 && Math.hypot(x - SHIP2.x, z - SHIP2.z) > 15, 30)) { if (++deepState.tick % 8 === 0) yield;  const s = Math.min(dice(.65, 1.5), (-y - 3) / H); list.push([x, y - .2, z, dice(0, 6), V(.9 + s * .3, s, .9 + s * .3)]); }
    strew(fuse(leaf), deepMaterial({ vertexColors: true, side: THREE.DoubleSide, grain: .07, rough: .2, sway: 1.1, high: H }), list, 64, 26); yield; }
  yield* buildWreck(bigMat, SHIP); yield* buildWreck(bigMat, SHIP2); yield* buildDrowned(bigMat, rockMat); yield* buildDark(bigMat, rockMat);
}
// ----- The ship: a round-bellied trader, lying on her side against the slope -----
function* buildWreck(mat, SHIP) {
  const L = 19, half = 3.3, high = 4.6, wood = (x, y, z) => mix2(mix2(0x4a3826, 0x6a5236, .5 + .5 * Math.sin(Math.floor((y + 9) * 2.6) * 2.2)), 0x5a7058, smooth(deepLump(x * .6, y * .6, z * .6), .2, 1.1) * .7), skin = (t, q) => { const w = half * Math.pow(Math.sin(Math.PI * (.06 + .9 * t)), .55), sheer = high * (.86 + .5 * (t * 2 - 1) ** 2 * .7), a = q * Math.PI / 2; return V((t - .5) * L * (1 + .08 * q), sheer * Math.pow(1 - Math.cos(a), .75), w * Math.sin(a) ** .7); };
  const list = [], T = 22, G = 9; for (const s of [-1, 1]) { const pos = [], idx = []; for (let i = 0; i <= T; i++) for (let j = 0; j <= G; j++) { const p = skin(i / T, j / G); pos.push(p.x, p.y, p.z * s); }
    for (let i = 0; i < T; i++) for (let j = 0; j < G; j++) { const gone = s > 0 && Math.hypot((i - 13) / 3.2, (j - 5) / 2.6) < 1 || (deepLump(i * .62 + s * 7, j * .9, 1) > .85 || deepLump(i * 3.1, j * 4.7, s * 5) > 1.25) && j > 1; if (gone) continue; const a = i * (G + 1) + j; idx.push(a, a + 1, a + G + 1, a + 1, a + G + 2, a + G + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); list.push(tinge(g, wood));
    for (let i = 1; i < 12; i++) { const P = []; for (let j = 0; j <= 7; j++) { const p = skin(i / 12, j / 7 * 1.02); P.push(V(p.x, p.y + .05, p.z * s * .955)); } P.push(P[7].clone().add(V(0, dice(.1, .9), 0))); list.push(limbOf(P, .13, 4, 0x57432c)); }
    list.push(limbOf(Array.from({ length: 13 }, (_, i) => { const p = skin(i / 12, 1); return V(p.x, p.y + .05, p.z * s); }), .17, 4, 0x6a5434)); }
  list.push(limbOf([V(-L * .58, 5.4, 0), V(-L * .5, 2, 0), V(-L * .42, -.15, 0), V(0, -.25, 0), V(L * .42, -.15, 0), V(L * .52, 2.4, 0), V(L * .6, 6.4, 0)], [.2, .26, .3, .3, .3, .26, .16], 6, 0x4a3826));
  for (let i = 0; i < 7; i++) if (i !== 3) list.push(block(.32, .22, half * 1.72, -5.4 + i * 1.8, 2.75, 0, 0x5e4a30, dice(-.05, .05))); for (let i = 0; i < 15; i++) list.push(block(dice(1.4, 3.4), .07, .3, dice(4.2, 7.4), 2.95 + dice(0, .1), dice(-1.9, 1.9), wood(i, 2, i), dice(-.2, .2)));
  for (const [x, w] of [[-7.6, 1.5], [7.6, 1.7]]) { for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) list.push(block(.2, 2, .2, x + i * w * .9, high + 1.2, s * w, 0x57432c)); for (let i = 0; i < 9; i++) if (dice() > .2) list.push(block(.33, .1, w * 2.5, x - w * 1.1 + i * w * .27, high + 1.5, 0, wood(i, 1, x))); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) if (dice() > .25) list.push(block(.42, .9, .12, x - w + i * w * .5, high + 2.1, s * w * 1.2, 0x665034)); }
  list.push(limbOf([V(.4, 0, 0), V(.5, 4, .1), V(.9, 9.4, .5)], [.3, .27, .2], 7, 0x5e4a30), limbOf([V(1.1, 9.1, .6), V(3.4, 8.2, 3.6), V(5.2, 5.6, 6.6)], [.19, .16, .1], 6, 0x5a462c), limbOf([V(-1.6, 7.6, -3.4), V(.8, 7.7, .4), V(3, 7.4, 4)], [.09, .14, .09], 5, 0x57432c));
  for (let i = 0; i < 9; i++) list.push(tinge(new THREE.CylinderGeometry(.36, .36, .95, 9).rotateX(dice() > .5 ? 1.57 : 0).rotateY(dice(0, 3)).translate(dice(-5, 5), .75 + dice(0, .3), dice(-.9, .9)), (x, y, z) => mix2(0x6a5030, 0x3a3026, Math.sin(y * 9) * .5 + .5)));
  for (let i = 0; i < 34; i++) { if (++deepState.tick % 8 === 0) yield; const s = dice() > .5 ? 1 : -1, p = skin(dice(.08, .92), dice(.5, 1)); list.push(anyOf3([() => branches(dice(.4, .8), ...anyOf3(REEF)), () => anemone(.24, ...anyOf3(REEF)), () => brain(dice(.15, .3), ...anyOf3(REEF)), () => tubes(4, dice(.35, .7), ...anyOf3(REEF))])().rotateX(s * .8).translate(p.x, p.y, p.z * s * 1.02)); }
  const at = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(SHIP.list, SHIP.turn, .1, 'YXZ')), y = Math.max(...[-7, -3, 0, 3, 7].flatMap(l => [-1.5, 1.5].map(s => valeFloor(SHIP.x + Math.cos(SHIP.turn) * l + Math.sin(SHIP.turn) * s, SHIP.z - Math.sin(SHIP.turn) * l + Math.cos(SHIP.turn) * s)))) - 1.1;
  place3(fuse(list).applyMatrix4(at), mat, SHIP.x, y, SHIP.z, 72); SHIP.y = y; yield;
  const cloth = new THREE.PlaneGeometry(4.6, 4.4, 9, 9), p = cloth.attributes.position, keep = []; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) - 2.2, Math.sin(p.getX(i) * 1.3) * .3); for (let i = 0; i < cloth.index.count; i += 6) { const c = cloth.index.getX(i), Y = -p.getY(c) / 4.4; if (deepLump(p.getX(c) * 2.3, p.getY(c) * 1.7, 4) + Y * 1.5 < .95) for (let j = 0; j < 6; j++) keep.push(cloth.index.getX(i + j)); } cloth.setIndex(keep); cloth.scale(1, -1, 1).computeVertexNormals();
  const sail = tinge(cloth, (x, y) => mix2(0xb8a888, 0x6a7a62, y / 4.4)), hang = V(.8, 7.6, .4).applyMatrix4(at), M = new THREE.Mesh(plain3(sail), deepMaterial({ vertexColors: true, side: THREE.DoubleSide, grain: .1, sway: .5, high: 4.4 })); M.position.set(SHIP.x + hang.x, y + hang.y, SHIP.z + hang.z); M.rotation.set(Math.PI, SHIP.turn - 1, 0); deep.root.add(M); deepParts.push({ m: M, x: M.position.x, y: M.position.y, z: M.position.z, r: 5, reach: 60 });
  // What stops a swimmer: keel, planking and castles. Between the ribs above, and through the hole in her side, there is a way in.
  const beam = (a, b, r) => { a = a.applyMatrix4(at); b = b.applyMatrix4(at); addRock({ x: SHIP.x + a.x, y: y + a.y, z: SHIP.z + a.z, X: SHIP.x + b.x, Y: y + b.y, Z: SHIP.z + b.z, r }); };
  beam(V(-9, 0, 0), V(9, 0, 0), .5); for (const s of [-1, 1]) for (const q of [.45, .62, .78, .9, 1]) for (let i = 0; i < 6; i++) { if (s > 0 && (i === 3 || i === 4 && q < .8) && q < .95) continue; const a = skin(i / 6 + .02, q), b = skin((i + 1) / 6 - .02, q); a.z *= s; b.z *= s; beam(a, b, .38); }
  for (const x of [-7.6, 7.6]) beam(V(x - 1, high + 1.4, 0), V(x + 1, high + 1.4, 0), 1.3); beam(V(.4, 0, 0), V(.9, 9.4, .5), .3);
  const c = V(-.8, 1.9, 0).applyMatrix4(at); deepHides.push({ x: SHIP.x + c.x, y: y + c.y, z: SHIP.z + c.z, r: 2.5, kind: 'wreck' });
}
// ----- Twilight: bones, and a temple older than the lake -----
const LYING = { x: lakeX(-701), z: lakeZ(-46), turn: 1.25 }, TEMPLE = { x: lakeX(-784), z: lakeZ(-141), turn: .5 };
function* buildDrowned(mat, rockMat) {
  const bone = (x, y, z) => mix2(0xa8a48e, 0x5e665e, .35 + deepLump(x * .7, y * .7, z * .7) * .4), list = [], c = Math.cos(LYING.turn), s = Math.sin(LYING.turn), g0 = valeFloor(LYING.x, LYING.z), world = p => { const x = LYING.x + p.x * c + p.z * s, z = LYING.z - p.x * s + p.z * c; return V(x, 0, z); }, bed = p => { const w = world(p); return valeFloor(w.x, w.z) - g0; };
  for (let i = 0; i < 26; i++) { const x = -17 + i * 1.5, r = 1.05 * Math.sin((i + 5) / 34 * Math.PI) + .18, y = bed(V(x, 0, 0)) + r * .5; list.push(tinge(new THREE.CylinderGeometry(r * .8, r * .8, 1.05, 8).rotateZ(1.57).translate(x, y, 0), bone), block(.3, r * 1.5, .22, x, y + r * 1.2, 0, 0x8c8a78, 0, 0, dice(-.3, .1)), block(.4, .24, r * 3, x, y, 0, 0x8c8a78, dice(-.12, .12))); }
  for (let i = 0; i < 12; i++) for (const q of [-1, 1]) { const x = -7 + i * 1.75, big = Math.sin((i + 2.2) / 15 * Math.PI), H = 9.4 * big, W = 4.6 * big, broke = deepLump(i * 2.1, q * 3, 5) > .75 ? .55 : 1, P = []; for (let j = 0; j <= 9; j++) { const t = j / 9 * broke, a = t * 2.65; P.push(V(x + t * t * 1.6 + dice(-.05, .05), Math.max(-.6, bed(V(x, 0, q * W)) * smooth(t, 0, .4)) + H * .5 * (1 - Math.cos(a)) * 1.02 + .3, q * W * Math.sin(a) ** .8 * 1.12)); } list.push(limbOf(P, P.map((_, j) => .36 - j * .022), 6, bone)); const o = [0, 3, 6, 9].map(j => { const w = world(P[j]); return [w.x, g0 + P[j].y, w.z]; }); for (let j = 0; j < 3; j++) addRock({ x: o[j][0], y: o[j][1], z: o[j][2], X: o[j + 1][0], Y: o[j + 1][1], Z: o[j + 1][2], r: .36 }); }
  { const y = bed(V(-22, 0, 0)), skull = lumpy(new THREE.SphereGeometry(1, 18, 12), .07, 3), p = skull.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), Y = p.getY(i), z = p.getZ(i); const k = smooth(-x, -.4, 1), pit = Math.exp(-((x + .02) ** 2 + (Y - .32) ** 2 + (Math.abs(z) - .62) ** 2) * 14); x = x * 3 - k * 3.6; z *= 2.3 * (1 - k * .62) * (1 - pit * .55); Y = Y * 1.7 * (1 - k * .55) - pit * .3; p.setXYZ(i, x - 21, y + 1 + Y, z); } skull.computeVertexNormals(); list.push(tinge(skull, (x, Y, z, nx, ny) => ny < -.2 || Math.exp(-((x + 21) ** 2 * .1 + (Math.abs(z) - 1.3) ** 2 * 3)) > .8 && Y > y + 1.2 ? 0x4a4c46 : bone(x, Y, z)));
    for (const q of [-1, 1]) list.push(limbOf([V(-20, y + .3, q * 2.3), V(-24, y + .1, q * 2), V(-28.4, y + .25, q * .7)], [.5, .42, .28], 6, bone)); for (let i = 0; i < 18; i++) list.push(tinge(new THREE.ConeGeometry(.14, .75, 5).rotateZ(3.14).translate(-22.6 - (i >> 1) * .62, y + .55, (i % 2 ? 1 : -1) * (1.15 - (i >> 1) * .07)), 0xb8b49c));
    const w = world(V(-22, 0, 0)), e = world(V(-26, 0, 0)); addRock({ x: w.x, y: g0 + y + 1, z: w.z, X: e.x, Y: g0 + y + .8, Z: e.z, r: 1.6 }); }
  place3(fuse(list).rotateY(LYING.turn), mat, LYING.x, g0, LYING.z, 72); yield;
  // The temple: a broken colonnade, steps, and the faces of those it was built for.
  const T = [], ty = Math.min(...[-9, 0, 9].flatMap(a => [-7, 0, 7].map(b => valeFloor(TEMPLE.x + a, TEMPLE.z + b)))) + 1, pale = (x, y, z) => mix2(0x8c8f86, 0x5a6660, .4 + deepLump(x * .6, y * .5, z * .6) * .45), solid = (x, y, z, X, Y, Z, r) => { const C = Math.cos(TEMPLE.turn), S = Math.sin(TEMPLE.turn); addRock({ x: TEMPLE.x + x * C + z * S, y: ty + y, z: TEMPLE.z - x * S + z * C, X: TEMPLE.x + X * C + Z * S, Y: ty + Y, Z: TEMPLE.z - X * S + Z * C, r }); };
  for (let i = 0; i < 3; i++) T.push(tinge(new THREE.BoxGeometry(24 - i * 2.4, .8, 16 - i * 2.4, 10, 1, 7).translate(0, -.6 + i * .7, 0), pale)); for (let x = -9; x <= 9; x += 3) solid(x, .2, -5, x, .2, 5, 1.1);
  const column = (x, z, h, whole) => { const g = new THREE.CylinderGeometry(.72, .86, h, 12, Math.ceil(h / 1.2)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - .08 * (Math.round(a / TURN * 12) & 1); p.setX(i, p.getX(i) * k + (whole ? 0 : 0)); p.setZ(i, p.getZ(i) * k); if (!whole && p.getY(i) > h / 2 - .1) p.setY(i, h / 2 + deepLump(p.getX(i) * 3, 0, p.getZ(i) * 3) * .5); } g.computeVertexNormals(); T.push(tinge(g.translate(x, 1 + h / 2, z), pale), block(2.1, .4, 2.1, x, 1.1, z, 0x7a7e76)); if (whole) T.push(block(2.2, .6, 2.2, x, 1.3 + h, z, 0x868a80)); solid(x, 1, z, x, 1 + h, z, .85); };
  [-8, -4, 0, 4, 8].forEach((x, i) => { column(x, -5, [9, 9, 9, 3.2, 6][i], i < 3); column(x, 5, [4.6, 9, 2.2, 9, 9][i], i === 1 || i > 2); }); T.push(block(9.4, 1.2, 2, -4, 11.1, -5, 0x7e827a), block(5.4, 1.2, 2, 6, 11.1, 5, 0x7e827a)); solid(-8, 11.1, -5, 0, 11.1, -5, 1); solid(4, 11.1, 5, 8, 11.1, 5, 1);
  for (const [x, z, a] of [[3, -2.5, .6], [-2, 9.5, -.4], [12, 1, 1.9]]) { const h = 6, y = valeFloor(TEMPLE.x + x, TEMPLE.z + z) - ty; T.push(tinge(new THREE.CylinderGeometry(.72, .82, h, 10, 4).rotateZ(1.57).rotateY(a).translate(x, Math.max(y, Math.abs(x) < 9 && Math.abs(z) < 6 ? 1.2 : -9) + .6, z), pale)); }
  place3(fuse(T).rotateY(TEMPLE.turn), mat, TEMPLE.x, ty, TEMPLE.z, 72); yield;
  const face = (x, z, size, turn, tilt, roll, sink) => { x = lakeX(x); z = lakeZ(z); turn += Math.atan2(valeFloor(x - 3, z) - valeFloor(x + 3, z), valeFloor(x, z - 3) - valeFloor(x, z + 3));      // they look out over the edge
    const g = new THREE.SphereGeometry(1, 34, 26), p = g.attributes.position, bump = (X, Y, x0, y0, w, h) => Math.exp(-(((X - x0) / w) ** 2) - ((Y - y0) / h) ** 2);
    for (let i = 0; i < p.count; i++) { let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const f = smooth(Z, .1, .75), ax = Math.abs(X); let d = f * (.30 * bump(X, Y, 0, -.02, .11, .28) + .13 * bump(X, Y, 0, -.2, .17, .09) + .10 * bump(ax, Y, .3, .26, .26, .08) - .17 * bump(ax, Y, .31, .1, .16, .09) + .10 * bump(ax, Y, .31, .09, .12, .045) + .12 * bump(X, Y, 0, -.42, .24, .05) + .10 * bump(X, Y, 0, -.53, .2, .05) - .10 * bump(X, Y, 0, -.475, .27, .02) + .08 * bump(X, Y, 0, -.75, .2, .13)); const jaw = 1 - .24 * smooth(-Y, .15, 1); p.setXYZ(i, X * .8 * jaw * (1 + (Y > .42 ? .08 : 0)), Y * 1.14 + (Y > .42 ? .05 : 0), Z * .9 + d); }
    g.computeVertexNormals(); tinge(g, (X, Y, Z, nx, ny, nz) => mix2(0x949588, 0x505a56, .35 + deepLump(X * 4, Y * 4, Z * 4) * .3 - ny * .1 + (Y > .5 ? .25 : 0))); const y = valeFloor(x, z) + size * (.75 - sink); place3(plain3(g.scale(size, size, size).rotateZ(roll).rotateX(tilt).rotateY(turn)), mat, x, y, z, 72); addRock({ x, y, z, r: size * .92 }); };
  face(-775, -124, 3.4, .3, -.35, .45, .3); yield; face(-797, -152, 2.6, -.5, -.9, -.3, .35); yield; face(-812, -78, 7.5, .1, -.3, -.22, .3); yield;
  // Cold springs, and the few small things that make their own light down here.
  const mounds = [], vents = [[-804, -128], [-808, -124], [-801, -131], [-816, -58], [-812, -54], [-734, -70], [-730, -66]].map(([x, z], i) => [lakeX(x) + (i % 3) * 3, lakeZ(z)]); for (const [x, z] of vents) { const y = valeFloor(x, z), h = 2 + dice(0, 1.8); mounds.push(limbOf([V(0, -.5, 0), V(.1, h * .5, .1), V(0, h, -.1), V(0, h * .9, -.1), V(0, h * .4, 0)], [1.3, .8, .5, .3, .2], 8, (X, Y) => mix2(0x4a4e52, 0xc4d4d0, smooth(Y, h * .55, h) * .8), false).translate(x - lakeX(-770), y, z - lakeZ(-100))); addRock({ x, y, z, X: x, Y: y + h - .3, Z: z, r: .8 }); }
  place3(fuse(mounds), mat, lakeX(-770), 0, lakeZ(-100), 200);
  const lamp = fuse([limbOf([V(0, -.1, 0), V(.04, .35, 0), V(0, .75, .05)], [.02, .016, .012], 4, 0x24404a), tinge(new THREE.SphereGeometry(.13, 7, 5).scale(1, .8, 1).translate(0, .8, .05), 0xffffff), ...Array.from({ length: 5 }, (_, i) => limbOf([V(Math.cos(i * 1.26) * .08, .74, .05 + Math.sin(i * 1.26) * .08), V(Math.cos(i * 1.26) * .17, .55, .05 + Math.sin(i * 1.26) * .17)], [.014, .006], 3, 0xb0e0ff))]), spot = lamp.attributes.color, glowing = new Float32Array(spot.count); for (let i = 0; i < spot.count; i++) glowing[i] = spot.getX(i) > .4 ? 1 : .04; lamp.setAttribute('aGlow', new THREE.BufferAttribute(glowing, 1));
  for (const [hue, n] of [[0x2fd0ff, 150], [0x8a6cff, 100], [0x4affc0, 90]]) { const list = []; for (const [x, y, z] of sow(Math.ceil(n / 4), ...WHOLE, (x, y, z) => y < -110 && y > -270 && deepLump(x * .2, n, z * .2) > .3, 60)) for (let i = 0; i < 4; i++) { const X = x + dice(-1.1, 1.1), Z = z + dice(-1.1, 1.1); list.push([X, valeFloor(X, Z), Z, dice(0, 6), dice(.35, 1.05)]); } strew(lamp, deepMaterial({ vertexColors: true, glow: hue, spots: true, grain: 0, sway: .08, high: .8 }), list, 60, 60); } yield;
}
// ----- The black: chimneys, chains, and stones older than people -----
function* buildDark(mat, rockMat) {
  const stack = (h, k) => { const P = [], R = []; for (let i = 0; i <= 9; i++) { const t = i / 9; P.push(V(deepLump(t * 3, k, 0) * .5 * t * 2, t * h - .8, deepLump(k, t * 3, 4) * .5 * t * 2)); R.push((1.9 - 1.25 * t ** .7) * (1 + .22 * deepLump(i * 1.7, k, 2)) * h / 13); } R.push(R[9] * .6); P.push(P[9].clone().add(V(0, -.7, 0))); return limbOf(P, R, 9, (x, y, z) => mix2(0x3c3a40, 0x7a6a58, .3 + deepLump(x, y * 1.4, z) * .4 + smooth(y, h * .8, h) * .4), false); };
  const E0 = VALE.pit, RING = { x: E0.x + 15, z: E0.z - 1 }; const kinds = [stack(13, 1), stack(18, 5), stack(9, 9)].map(g => [fuse([g]), []]), high = [13, 18, 9];
  for (const [x, y, z] of sow(80, E0.x - 95, E0.x + 95, E0.z - 90, E0.z + 90, (x, y, z) => y < VALE.light.none - 8 && slopeAt(x, z) < 1.1 && clearOf(x, z, 3) && Math.hypot(x - RING.x, z - RING.z) > 15 && Math.hypot(x - DEEP_ONE.x, z - DEEP_ONE.z) > 30 && Math.hypot(x - sleeper.x, z - sleeper.z) > 16, 60)) { if (++deepState.tick % 8 === 0) yield;  const i = Math.floor(dice(0, 2.99)), s = dice(.7, 1.25); kinds[i][1].push([x, y, z, 0, s]); addRock({ x, y, z, X: x, Y: y + (high[i] - 1.5) * s, Z: z, r: s * high[i] / 13 }); }
  for (const [g, l] of kinds) { strew(g, mat, l, 60, 40); yield; }
  // Chains, each link as long as a man, running from the rim down to something in the middle.
  const link = plain3(tinge(new THREE.TorusGeometry(.62, .17, 6, 12).scale(1, 1.5, 1), (x, y, z) => mix2(0x3e3a38, 0x7a4e34, .4 + deepLump(x * 3, y * 3, z * 3) * .4))), links = [], E = VALE.pit;
  for (const [q, r, up] of [[.4, 118, 6], [1.7, 115, 9], [2.9, 104, 5], [4.1, 115, 8], [5.3, 115, 7]]) { const a = V(E.x + Math.cos(q) * r, 0, E.z + Math.sin(q) * r); a.y = valeFloor(a.x, a.z) + 1; const b = V(RING.x + Math.cos(q) * 5, 0, RING.z + Math.sin(q) * 5); b.y = valeFloor(b.x, b.z) + up; const len = a.distanceTo(b), n = Math.floor(len / 1.42); let was = null;
    for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y = Math.max(p.y - Math.sin(t * Math.PI) * 9, valeFloor(p.x, p.z) + .25); const d = b.clone().sub(a).normalize(); d.y -= Math.cos(t * Math.PI) * 9 * Math.PI / len; const way = Math.atan2(d.x, d.z), tip = Math.atan2(Math.hypot(d.x, d.z), d.y); links.push([p.x, p.y, p.z, way, 1, tip, 0, i & 1]); if (i % 4 === 0) { if (was) addRock({ x: was.x, y: was.y, z: was.z, X: p.x, Y: p.y, Z: p.z, r: .55 }); was = p; } }
    place3(plain3(tinge(boulder(3, 1, q * 9, .9), 0x55565a)), rockMat, a.x, a.y - 1, a.z, 60); addRock({ x: a.x, y: a.y - 1, z: a.z, r: 2.6 }); }
  { const flat = [], turned = links.filter(l => l[7]).map(l => l.slice(0, 7)), t = link.clone().rotateY(Math.PI / 2); flat.push(...links.filter(l => !l[7]).map(l => l.slice(0, 7))); strew(link, mat, flat, 60, 40); strew(t, mat, turned, 60, 40); } yield;
  // The ring. The marks are cut deep, and are not letters.
  const marks = canvasTexture(64, (c, n) => { c.fillStyle = '#8c8c90'; c.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? '30,32,40' : '190,190,180'},.16)`; c.fillRect(Math.random() * n | 0, Math.random() * n | 0, 1 + (i % 3), 1); } c.fillStyle = '#34353c'; const dot = (x, y) => c.fillRect(Math.round(x), Math.round(y), 1, 1);
    for (let i = 0; i < 260; i++) { const a = i * .085, r = i * .046; dot(16 + Math.cos(a) * r, 14 + Math.sin(a) * r); dot(17 + Math.cos(a) * r, 14 + Math.sin(a) * r); } for (let i = 0; i < 90; i++) { const a = i / 90 * TURN; dot(47 + Math.cos(a) * 12, 15 + Math.sin(a) * 7); dot(47 + Math.cos(a) * 11.4, 15 + Math.sin(a) * 6.3); dot(47 + Math.cos(a) * 3, 15 + Math.sin(a) * 4.5); } c.fillRect(46, 13, 2, 5); for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) dot(4 + k * 5 + Math.sin(i * .5 + k) * 1.6, 34 + i); for (let i = 0; i < 70; i++) { const a = i / 70 * TURN; dot(48 + Math.cos(a) * 11 * Math.sin(a * 3), 46 + Math.sin(a) * 11); } }, true);
  const stoneMat = deepMaterial({ map: marks, grain: .1, rough: .3 }), slabs = new THREE.BoxGeometry(2.4, 9, 1.5, 2, 6, 1), sp = slabs.attributes.position; for (let i = 0; i < sp.count; i++) { const t = sp.getY(i) / 9 + .5; sp.setX(i, sp.getX(i) * (1.1 - .35 * t)); sp.setZ(i, sp.getZ(i) * (1.15 - .4 * t)); } slabs.computeVertexNormals();
  const ring = []; for (let i = 0; i < 11; i++) { const q = i / 11 * TURN, x = RING.x + Math.cos(q) * 11.5, z = RING.z + Math.sin(q) * 11.5, y = valeFloor(x, z), fell = i === 4 || i === 9; ring.push(fell ? [x, y + .5, z, -q + 1.2, 1, 1.45, 0] : [x, y + 3.6, z, Math.PI / 2 - q, 1, dice(-.1, .1), dice(-.12, .12)]); if (!fell) addRock({ x, y, z, X: x, Y: y + 7.6, Z: z, r: 1.05 }); }
  strew(slabs, stoneMat, ring, 60, 60); const my = valeFloor(RING.x, RING.z); { const g = new THREE.CylinderGeometry(3.4, 4.2, 2.6, 9, 2), m = place3(g, stoneMat, RING.x, my + .4, RING.z, 60); addRock({ x: RING.x, y: my - 1, z: RING.z, r: 3.7 }); }
  // Dead things long as ships lie half in the silt: only the parts a small light can reach are ever seen.
  const D = []; for (let k = 0; k < 9; k++) { const x = -30 + k * 6.5, P = []; for (let j = 0; j <= 6; j++) { const a = j / 6 * 2.2; P.push(V(x + j * .3, 7.5 * (1 - Math.cos(a)) * .7 - 1, 6 * Math.sin(a) * (k % 2 ? 1 : -1))); } D.push(limbOf(P, P.map((_, j) => .6 - j * .06), 6, (X, Y, Z) => mix2(0x8a8878, 0x4c4e4c, .5 + deepLump(X, Y, Z) * .4))); } place3(fuse(D).rotateY(.7), mat, -872, valeFloor(-872, -104), -104, 60);
}

// ----- Water itself: the shining roof, shafts of light, drifting specks and bubbles -----
const waterDome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...DEEP_UNI }, vertexShader: 'varying vec3 vWay; void main(){ vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vWay; ${DEEP_GL} void main(){ vec3 c = waterSeen(cameraPosition.y, normalize(vWay)); c *= 1.0 + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .05; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` }));
waterDome.renderOrder = 60; waterDome.frustumCulled = false; deep.root.add(waterDome);
const waterRoof = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { ...DEEP_UNI, uTop: skyLook.top, uHaze: skyLook.haze, uDay: daylight }, vertexShader: 'varying vec3 vAt; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 vAt; uniform vec3 uTop, uHaze, uDay; ${DEEP_GL} ${NOISE_GL}
    void main(){ vec3 away = vAt - cameraPosition; float d = length(away); vec3 way = away / d; vec2 p = floor(vAt.xz * 14.0) / 14.0; float t = uDeepTime;
      vec2 s = noise(p * .22 + vec2(t * .16, t * .11)).yz * .30 + noise(p * .62 - vec2(t * .3, -t * .22)).yz * .20 + noise(p * 1.7 + vec2(-t * .42, t * .5)).yz * .11; s *= mix(1.0, .45, smoothstep(20.0, 60.0, d));
      vec3 n = normalize(vec3(s.x, -1.0, s.y)); vec3 out1 = refract(way, n, 1.33);
      vec3 inner = waterSeen(cameraPosition.y, reflect(way, n)) * 1.12 + waterAt(-.5) * .10, c = inner;
      if (dot(out1, out1) > .01) { float edge = max(dot(way, -n), 0.0), f = pow(1.0 - clamp((edge - .66) / .34, 0.0, 1.0), 3.0), sun = max(dot(out1, uSunRay), 0.0); vec3 sky = mix(uHaze, uTop, smoothstep(.1, .9, out1.y)) * uDay * 1.15 + vec3(.14, .30, .30) * uDeepSun; sky += vec3(1.0, .95, .78) * uDeepSun * (pow(sun, 60.0) * 2.4 + pow(sun, 7.0) * .5); c = mix(sky * vec3(.80, 1.0, .98), inner, f); }
      c += vec3(.7, .95, .9) * uDeepSun * smoothstep(.62, .9, noise(p * .62 - vec2(t * .3, -t * .22)).x * .6 + noise(p * 1.7 + vec2(-t * .42, t * .5)).x * .5) * .16;
      gl_FragColor = vec4(mix(c, waterSeen(cameraPosition.y, way), thick(d * .8, cameraPosition.y)), 1.0);
      #include <colorspace_fragment>
    }` }));
waterRoof.frustumCulled = false; deep.root.add(waterRoof);
// Shafts: tall soft sheets, always turned to the eye, that stand where the waves happen to gather the sun.
const SHAFTS = 15, waterRays = (() => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, -1, 0, -.5, -1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: SHAFTS * 2 }, (_, i) => (i * .61803) % 1)), 2)); g.instanceCount = SHAFTS;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { ...DEEP_UNI }, vertexShader: `attribute vec2 seed; varying vec2 vP; varying float vA, vSeed; ${DEEP_GL}
      void main(){ vec2 span = vec2(74.0), base = (seed + vec2(0.0, seed.x * 3.7)) * span, c = mod(base - cameraPosition.xz, span) - span * .5; float d = length(c); vP = vec2(position.x, -position.y); vSeed = seed.x * 40.0;
        vec3 foot = vec3(cameraPosition.x + c.x, 0.0, cameraPosition.z + c.y); float deep = 30.0 + 12.0 * seed.y; vec3 at = foot + vec3(-uSunRay.x, 0.0, -uSunRay.z) / max(uSunRay.y, .45) * (vP.y * deep) ; at.y = -vP.y * deep;
        vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), at - cameraPosition)); at += side * position.x * (3.0 + 5.0 * fract(seed.x * 7.3)) * (1.0 + vP.y * .8);
        vA = smoothstep(37.0, 22.0, d) * smoothstep(3.0, 9.0, d) * (.45 + .55 * sin(uDeepTime * (.18 + .2 * seed.y) + vSeed)) * uDeepSun * smoothstep(-44.0, -12.0, cameraPosition.y); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
    fragmentShader: `varying vec2 vP; varying float vA, vSeed; uniform float uDeepTime; void main(){ float x = vP.x * 2.0, a = (1.0 - x * x); a *= a * (.62 + .38 * sin(x * 7.0 + vSeed + uDeepTime * .33) * sin(x * 17.0 - uDeepTime * .21)); gl_FragColor = vec4(vec3(.62, 1.0, .88) * max(0.0, vA) * a * .20 * smoothstep(0.0, .05, vP.y) * pow(1.0 - vP.y, 1.6), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 70; deep.root.add(m); return m;
})();
// Specks everywhere; the first ones keep close to your own light and dance in it.
const SPECKS = 620, NEARBY = 170, waterMotes = (() => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: SPECKS * 3 }, () => Math.random()), 3)); g.setAttribute('near', new THREE.Float32BufferAttribute(Array.from({ length: SPECKS }, (_, i) => i < NEARBY ? 1 : 0), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...DEEP_UNI, uHigh: { value: 500 } }, vertexShader: `attribute float near; varying vec3 vC; uniform float uHigh; ${DEEP_GL}
      void main(){ float box = near > .5 ? 11.0 : 34.0, t = uDeepTime; vec3 mid = near > .5 ? uSpell[0].xyz : cameraPosition, p = position * box + vec3(sin(t * .13 + position.y * 40.0) * 1.2, -t * (.05 + .1 * position.x), cos(t * .11 + position.x * 40.0) * 1.2); p = mod(p - mid, box) - box * .5; float edge = smoothstep(box * .5, box * .36, length(p)); p += mid;
        vec3 c = vec3(.5, .85, .85) * dayAt(p.y) * uDeepSun * .34; for (int i = 0; i < 4; i++) { float d = distance(p, uSpell[i].xyz); c += uSpellColor * uSpell[i].w * exp(-d * .62) * 1.25; }
        vec4 v = viewMatrix * vec4(p, 1.0); vC = c * edge * (near > .5 && uSpell[0].w < .01 ? 0.0 : 1.0) * step(p.y, -.1) * smoothstep(.3, 1.2, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uHigh * (.012 + .018 * position.z) / -v.z, 1.0, 9.0); }`, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }' }));
  m.frustumCulled = false; m.renderOrder = 71; deep.root.add(m); return m;
})();
const BUBBLES = 110, bubbles3 = (() => {
  const g = new THREE.BufferGeometry(), size = new Float32Array(BUBBLES); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BUBBLES * 3).fill(-999), 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { ...DEEP_UNI, uHigh: waterMotes.material.uniforms.uHigh }, vertexShader: `attribute float size; varying vec3 vC; varying float vR; uniform float uHigh; ${DEEP_GL} void main(){ vec4 v = viewMatrix * vec4(position, 1.0); vec3 c = vec3(.75, 1.0, 1.0) * (dayAt(position.y) * uDeepSun + .004); for (int i = 0; i < 4; i++) c += uSpellColor * uSpell[i].w * exp(-distance(position, uSpell[i].xyz) * .5) * .8; vC = c; gl_Position = projectionMatrix * v; gl_PointSize = vR = clamp(uHigh * size / -v.z, 1.0, 40.0); if (size <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }`,
    fragmentShader: 'varying vec3 vC; varying float vR; void main(){ float n = clamp(floor(vR / 2.0), 2.0, 9.0); vec2 q = (floor(gl_PointCoord * n) + .5) / n - .5; float r = length(q); if (r > .5) discard; float ring = smoothstep(.26, .44, r), spot = step(length(q + vec2(.16, .16)), .12); gl_FragColor = vec4(vC * (.55 + spot), min(1.0, ring * .75 + spot + .12)); }' }));
  m.frustumCulled = false; m.renderOrder = 72; deep.root.add(m); return { m, next: 0, list: Array.from({ length: BUBBLES }, () => ({ x: 0, y: -999, z: 0, r: 0, v: 0, q: 0 })) };
})();
function bubbleAt(x, y, z, r) { const b = bubbles3.list[bubbles3.next]; bubbles3.next = (bubbles3.next + 1) % BUBBLES; Object.assign(b, { x, y, z, r, v: .1, q: Math.random() * 6 }); }
function blowBubbles(a, n) { const s = Math.sin(a.heading), c = Math.cos(a.heading), g = a.glides || 0, y = inWater(a) + .35 - .2 * g; for (let i = 0; i < n; i++) bubbleAt(a.x + s * (.2 + .7 * g) + (Math.random() - .5) * .22, y + Math.random() * .3, a.z + c * (.2 + .7 * g) + (Math.random() - .5) * .22, .018 + Math.random() ** 2 * .06); }
function moveBubbles(dt, time) {
  const p = bubbles3.m.geometry.attributes.position, s = bubbles3.m.geometry.attributes.size; let any = false;
  bubbles3.list.forEach((b, i) => { if (b.r) { any = true; b.v += (1 + b.r * 9 - b.v) * dt * 3; b.y += b.v * dt; b.q += dt * 5; b.x += Math.sin(b.q) * dt * .25; b.z += Math.cos(b.q * .8) * dt * .25; b.r *= 1 + dt * .06; if (b.y > -.05) b.r = 0; } p.setXYZ(i, b.x, b.y, b.z); s.setX(i, b.r); }); bubbles3.m.visible = any; if (any) p.needsUpdate = s.needsUpdate = true;
}

// ----- Each frame -----
const deepState = { tick: 0, work: null, was: false, near: 0, breath: 0, loops: {}, filter: null, warm: 0 }, deepHaze = new THREE.Color(), hazeAt = (y, out) => {      // the same colour of open water as in the shaders, for people and other ordinary things
  const l = Math.pow(clamp(1 - y / VALE.light.none, 0, 1), 2.6), a = smooth(l, 0, .19), b = smooth(l, .22, 1), k = smooth(l, 0, .07) * deepSun.value, one = (p, q, r) => { const c = p + (q - p) * a; return (c + (r - c) * b) * k; }; return out.setRGB(one(.0015, .006, .045), one(.0125, .092, .4), one(.036, .205, .44)); };
function growDeep(ms) { if (deep.built) return; deepState.work ||= buildDeep(); const until = performance.now() + ms; while (performance.now() < until) if (deepState.work.next().done) { deep.built = true; deepState.work = null; break; } }
const orb = (() => { const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.085, 1), new THREE.MeshBasicMaterial({ color: 0xf2fdff, fog: false })); core.layers.set(1); return core; })();
function lightHands(dt, time) {                        // every diver's spell: a small ball of light over the left hand
  let i = 0; for (const a of [mine, ...friends]) {
    if (a !== mine && !a.to) continue; a.spellUp = clamp((a.spellUp || 0) + (a.spell && a.dive && !(a.down > 0) ? 1.6 : -2.4) * dt, 0, 1); const s = spellLights.value[i++]; if (!s) break; const k = a.spellUp * a.spellUp;
    if (k > .001) { const [x, y, z] = handAt(a); if (s.w < .001) s.set(x, y, z, 0); const e = ease(dt, 9); s.x += (x - s.x) * e; s.y += (y + .14 - s.y) * e; s.z += (z - s.z) * e; s.w = k * (.94 + Math.sin(time * 2.3 + i) * .05 + Math.sin(time * 5.1) * .02) * .9; } else s.set(0, 999, 0, 0);
    if (k > .001 && !a.orb) { a.orb = orb.clone(); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: orbGlow(), color: 0x9fdcff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(1.15); a.orb.add(halo); a.halo = halo; scene.add(a.orb); }
    if (a.orb) { a.orb.visible = k > .001 && (a === mine ? deep.under : a.group.visible); if (a.orb.visible) { a.orb.position.set(s.x, s.y, s.z); a.orb.scale.setScalar(k * (1 + Math.sin(time * 3) * .07)); a.orb.rotation.set(time * .7, time, 0); a.halo.material.opacity = .55 * k; } }
  }
  for (; i < 4; i++) spellLights.value[i].set(0, 999, 0, 0);
}
let orbMap = null; const orbGlow = () => orbMap ||= canvasTexture(32, (c, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 16; c.fillStyle = `rgba(170,225,255,${(Math.max(0, 1 - d) ** 2.4 * .8).toFixed(3)})`; c.fillRect(x, y, 1, 1); } }, true);
function warmDeep() {                                  // the graphics card gets its orders ready before the first dive, without anybody waiting
  deepState.warm = 1; const was = renderer.getRenderTarget(), mask = camera.layers.mask; renderer.setRenderTarget(worldTarget); camera.layers.set(0); try { renderer.compileAsync(deep.root, camera, scene).catch(() => {}); } finally { camera.layers.mask = mask; renderer.setRenderTarget(was); }
}
function updateDeep(dt, time) {
  const a = mine, here = inVale(a); if (!here && !deep.built && vale.built && !menu && Math.hypot(a.x - PASS.x, a.z - PASS.z) < 60) growDeep(2);      // on the way to the pass
  if (!here && !deepState.was) return;
  recall(); if (here && !deep.built) growDeep(a.dive ? 30 : 5); if (here && deep.built && !deepState.warm && !menu) warmDeep();
  if (here && !bellMesh.root) growBells(); for (const b of moonbells) if (b.wait > 0 && (b.wait -= dt) <= 0) showBells();
  deepSun.value = 1 - .8 * day.dark; sunRay.value.copy(sunAt).normalize(); sunRay.value.y = Math.max(sunRay.value.y, .55); sunRay.value.normalize();
  lightHands(dt, time); breathe(dt); showBreath(dt);
  const y = camera.position.y, under = here && float3.on && y < 0; if (under !== deep.under) { deep.under = under; deep.splash = 1; surfaceSplash(a, .3); }
  deep.depth = under ? -y : 0; deep.spell = !!a.spell; deep.glow = a.spellUp || 0; deep.root.visible = under; if (bellMesh.root) bellMesh.root.visible = here && !under; if (typeof vale !== 'undefined' && vale.root) vale.root.visible = here && !under;
  for (const f of friends) if (here && inVale(f) && f.dive && !under && f.base < -9) f.group.visible = false;
  deepSound(dt, here); deepState.was = here; if (!here) { if (deepState.tinted) untint(); return; }
  // Breath rising from everybody who swims below.
  for (const f of [a, ...friends]) if (f.dive && inWater(f) < -.5 && !(f.down > 0 && f.limpK > .9)) { f.breathOut = (f.breathOut ?? 1) - dt * (.7 + Math.min(1.4, (f.speed || 0) * .3)); if (f.breathOut < 0) { f.breathOut = 2.4 + Math.random() * 1.6; blowBubbles(f, 4 + Math.floor(Math.random() * 5)); if (f === a) peal('drip1', .07, .32 + Math.random() * .12); } else if (f.speed > 3 && Math.random() < dt * 5) blowBubbles(f, 1); }
  if (!under) { if (deepState.tinted) untint(); return; }
  camera.rotateZ(float3.roll); moveBubbles(dt, time); waterDome.position.copy(camera.position); waterRoof.position.set(camera.position.x, 0, camera.position.z); waterRoof.visible = y > -70; waterRays.visible = y > -44 && deepSun.value > .3; waterMotes.material.uniforms.uHigh.value = worldTarget.height;
  // Light on people: what is left of the day at their depth, and the spells.
  deepState.tinted = true; sky.visible = false; const l = deepLight(Math.min(inWater(a), 0)); hazeAt(y, deepHaze); scene.fog.color.copy(deepHaze); scene.fog.near = 5; scene.fog.far = 52; hemi.color.setRGB(.42 + .3 * l, .8 + .1 * l, 1); hemi.groundColor.setRGB(.10, .26, .36); hemi.intensity = 1.55 * l; sun.color.setRGB(1, .97, .82); sun.intensity = 2.3 * l * l; sunAt.copy(sunRay.value).multiplyScalar(16);
  candleLights.forEach((c, i) => { const s = spellLights.value[i]; c.intensity = s.w > .001 ? s.w * 5.2 : 0; if (s.w > .001) { c.position.set(s.x, s.y, s.z); c.color.copy(spellColor.value); c.distance = 12; c.decay = 1.2; } });
  if (--deepState.near < 0) { deepState.near = 5; const c = camera.position, dark = y < -250 ? .55 : 1; for (const p of deepParts) p.m.visible = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2 < (p.reach * dark + p.r + 2) ** 2; }
}
function untint() { deepState.tinted = false; sky.visible = true; for (const l of candleLights) l.color.set(0xff9a3c); }
function deepDraw() {                                  // called from draw(): seen from above, a body under water shows faintly through it
  if (!inVale(mine)) { composite.uniforms.uInkDeep.value = 1; return; } const u = composite.uniforms; composite.uniforms.uInkDeep.value = deep.under ? Math.min(1, deepLight(camera.position.y) * 6 + .05) : 1; u.uPool.value = deep.under ? -999 : 0; if (!deep.under) { camera.updateMatrixWorld(); u.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); }
}
// ----- Sound: the world goes dull, and something hums -----
function deepSound(dt, here) {
  if (!sound.ctx || !sound.on) return; const S = deepState, now = sound.ctx.currentTime, k = deep.under ? 1 : 0;
  if (!S.filter) { if (!k) return; S.filter = sound.ctx.createBiquadFilter(); S.filter.type = 'lowpass'; S.filter.frequency.value = 20000; sound.master.disconnect(); sound.master.connect(S.filter).connect(sound.ctx.destination); }
  if (S.deaf !== k) { S.deaf = k; S.filter.frequency.setTargetAtTime(k ? 1150 : 20000, now, k ? .06 : .12); }
  for (const [name, clip, rate] of [['wash', 'under', .5], ['hum', 'caveair', .34], ['low', 'whirl', .22]]) if (!S.loops[name] && sound.clips[clip]) S.loops[name] = play(clip, 0, rate, true);
  const d = clamp(deep.depth / 110, 0, 1), set = (n, v) => { const l = S.loops[n]; if (l) l.gain.gain.setTargetAtTime(v * l.level, now, .5); }; set('wash', k * (.34 - .2 * d)); set('hum', k * (.12 + .5 * d)); set('low', k * smooth(d, .35, 1) * .5);
  if (!here) return; const v = mine.speed || 0;
  if (mine.dive && mine.glides > .3) { const beat = Math.floor((mine.stroke || 0) - .42); if (beat !== S.beat) { S.beat = beat; peal('stroke2', (.07 + v * .035) * (k ? 1.3 : 1), k ? .52 + Math.random() * .1 : .9 + Math.random() * .2); } }
  if (k) { S.breath -= dt; if (S.breath < 0) { S.breath = 3 + Math.random() * 8 * (1 + d); peal(Math.random() < .5 ? 'drip1' : 'drip2', .05 + Math.random() * .07, .2 + Math.random() * .2); if (d > .6 && Math.random() < .4) peal('land', .10 + .1 * d, .16 + Math.random() * .06); } }
}
