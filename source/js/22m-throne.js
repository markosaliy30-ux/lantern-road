// ---------- The Warden's aura, and his throne once he is beaten ----------
// The aura is one draw: square patches turned to the camera in the pixel pass, each a tongue of black fire, a breath of
// smoke, an ember, the dark creeping over the floor, or one of his eyes. Everything about them is worked out on the
// graphics card from the time; here only a few points of his body and the strength (uK) are handed over.
const AURA = { fire: 96, smoke: 54, ember: 46, blade: 22 };
const auraGeo = (() => {
  const g = new THREE.InstancedBufferGeometry(), seeds = [], kinds = [], put = (kind, n) => { for (let i = 0; i < n; i++) { const r = k => { const v = Math.sin((kinds.length + 1) * k) * 43758.55; return v - Math.floor(v); }; seeds.push(r(12.99), (i + .5) / n, r(39.42), r(73.16)); kinds.push(kind); } };
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  put(3, 1); put(5, 2); put(4, AURA.blade); put(0, AURA.fire); put(2, AURA.ember); put(1, AURA.smoke);
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seeds), 4)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 1)); g.instanceCount = kinds.length; return g;
})();
const auraLook = throne => new THREE.ShaderMaterial({
  uniforms: { ...HILLS, uTime: wind, uK: { value: 0 }, uThrone: { value: throne ? 1 : 0 }, uFeet: { value: V(0, 0, 0) }, uChest: { value: V(0, 0, 0) }, uHead: { value: V(0, 0, 0) }, uFace: { value: new THREE.Vector2(0, 1) }, uHand: { value: V(0, 0, 0) }, uTip: { value: V(0, 0, 0) }, uBlade: { value: 0 }, uDrag: { value: V(0, 0, 0) }, fogColor: { value: scene.fog.color }, uFog: { value: new THREE.Vector2(38, 115) } },
  side: THREE.DoubleSide,
  vertexShader: `#include <hills>
    attribute vec4 aSeed; attribute float aKind; uniform float uTime, uK, uThrone, uBlade; uniform vec3 uFeet, uChest, uHead, uHand, uTip, uDrag; uniform vec2 uFace;
    varying vec2 vP; varying vec4 vS; varying float vKind, vAge, vFar;
    void main() {
      vP = position.xy; vS = aSeed; vKind = aKind; vAge = 0.0; vec3 w = uFeet; float show = 1.0, big = .72 + .4 * uK;
      vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), toEye = normalize(vec3(cameraPosition.x - uFeet.x, 0.0, cameraPosition.z - uFeet.z));
      if (aKind > 2.5 && aKind < 3.5) {                 // the dark on the floor
        float r = mix(1.3 + 1.7 * uK, 1.5 + uK, uThrone); w += vec3(position.x * r, .1, (position.y * 2.0 - 1.0) * r); show = step(.02, uK);
      } else if (aKind > 4.5) {                         // his eyes, trailing fire
        float s = aSeed.y < .5 ? -1.0 : 1.0; vec3 f = vec3(uFace.x, 0.0, uFace.y), r = vec3(uFace.y, 0.0, -uFace.x);
        w = uHead + f * .235 + r * s * .062 + side * position.x * .04 + vec3(0.0, position.y * (.09 + .15 * uK) - .025, 0.0) - (uDrag * .12 + f * .05) * position.y; show = (1.0 - uThrone) * step(.05, uK);
      } else {
        float speed = aKind < .5 ? .75 + .5 * aSeed.z : aKind < 1.5 ? .24 + .14 * aSeed.z : aKind < 2.5 ? .22 + .3 * aSeed.z : 1.3 + aSeed.z, turn = uTime * speed + aSeed.x * 7.0, age = fract(turn), again = floor(turn);
        vAge = age; float a = (aSeed.x + fract(again * .618)) * 6.283, h = fract(aSeed.y + again * .37); vec3 way = vec3(sin(a), 0.0, cos(a)); show = step(aSeed.w, uK * 1.05);
        if (aKind > 3.5) {                              // along the blade
          w = mix(uHand, uTip, aSeed.y); float s = .055 + .035 * uK; w += side * position.x * s * (1.0 - age * .5) + vec3(0.0, position.y * s * 4.2 + age * .3, 0.0) - uDrag * age * .1; show *= uBlade * step(.3, uK);
        } else {
          vec3 foot = uFeet, from; float wide, near = dot(way, toEye);
          if (uThrone > .5) {                           // behind the back of the throne, up its sides and over the top
            float u = h * 2.0 - 1.0, up = 1.0 - abs(u); from = vec3(uChest.x + sign(u) * (min(1.0, abs(u) * 2.6) * 1.8 + aSeed.z * .5), uFeet.y - .1 + min(1.0, up * 1.75) * 4.1, uChest.z - .1 + way.z * .12); big *= 1.6;
            if (aKind > .5 && aKind < 1.5 && aSeed.w > .45) { from = uFeet + way * vec3(2.1, 0.0, .8) * (1.0 + .6 * aSeed.z) * (1.0 - age * .6) - vec3(0.0, .2, .2); big *= .42; }      // the dark drawn in along the floor to whoever sits
            wide = 1.0;
          } else {
            way -= toEye * max(0.0, near) * 1.75 * smoothstep(.12, .4, h);                // above his knees it burns behind him, so that his blows stay clear to see
            from = mix(uFeet, uChest, min(1.0, h * 1.25)); from = mix(from, uHead, max(0.0, h * 5.0 - 4.0)); wide = mix(.72, .4, h) * (h > .8 ? .55 : 1.0); from += way * wide;
          }
          if (aKind < .5) {                             // tongues of fire
            float s = big * (.13 + .1 * aSeed.z) * (1.15 - age), tall = s * (2.6 + 1.8 * aSeed.w); w = from + vec3(0.0, age * (.55 + .75 * uK) * big - .1, 0.0) - uDrag * age * .34;
            w += side * (position.x * s + sin(uTime * 7.0 + aSeed.x * 40.0 + position.y * 2.5) * .09 * position.y * big + sin(turn * 5.0) * .07 * age) + vec3(0.0, position.y * tall, 0.0) - uDrag * position.y * tall * .12;
          } else if (aKind < 1.5) {                     // smoke
            bool low = uThrone > .5 && aSeed.w > .45; if (low) show = step(.5, uK); float s = big * (.15 + .3 * age + .12 * aSeed.z) * (1.0 - .35 * uThrone); w = from + way * age * (low ? .0 : .75) + vec3(sin(age * 5.0 + a) * .4, low ? .12 + age * .15 : age * (1.3 + 1.5 * uK) + .1, cos(age * 3.0 + a) * .3) - uDrag * age * .8 - toEye * (low ? 0.0 : (.65 + age * .6) * min(1.0, smoothstep(.1, .3, h) + age * 2.0) * (1.0 - uThrone));
            w += side * position.x * s + vec3(0.0, (position.y - .5) * 2.0 * s, 0.0);
          } else {                                      // embers
            float s = .009 + .013 * aSeed.z; w = from + way * age * .7 + vec3(sin(age * 9.0 + a) * .22, age * (1.6 + 2.2 * uK) * (.5 + aSeed.w), cos(age * 7.0 + a) * .22) - uDrag * age * .9;
            s *= 1.0 + length(cameraPosition - w) * .07; w += side * position.x * s + vec3(0.0, (position.y * 2.0 - 1.0) * s, 0.0);
          }
        }
      }
      w.y += hillAt(w).x; vec4 v = viewMatrix * vec4(w, 1.0); vFar = -v.z; gl_Position = show > .5 ? projectionMatrix * v : vec4(0.0, 0.0, -9.0, 1.0);
    }`,
  fragmentShader: `
    uniform float uTime, uK, uThrone; uniform vec3 fogColor; uniform vec2 uFog; varying vec2 vP; varying vec4 vS; varying float vKind, vAge, vFar;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
    float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
    float net() { vec2 p = mod(floor(gl_FragCoord.xy), 4.0); float a = mod(p.x + p.y * 2.0, 4.0), b = mod(floor(p.x * .5) * 2.0 + floor(p.y * .5) * 3.0, 4.0); return (a * 4.0 + b + .5) / 16.0; }
    void main() {
      vec3 c; float glow = 1.0, x = vP.x, y = vP.y, t = uTime;
      if (vKind < .5 || vKind > 3.5 && vKind < 4.5) {
        float n = lump(vec2(x * 2.2 + vS.x * 30.0, y * 3.0 - t * 5.0 + vS.z * 9.0)), body = (1.0 - y) * (.35 + 1.3 * smoothstep(0.0, .3, y)) * (.55 + .75 * n); if (abs(x) > body) discard;
        float heat = (1.0 - abs(x) / max(body, .01)) * (1.1 - y) * (1.15 - vAge) * (.8 + .5 * n) * (.78 + .22 * uK); if (vAge > .7 && net() > (1.0 - vAge) * 3.4) discard;
        c = heat > .74 ? vec3(1.0, .62, .16) : heat > .5 ? vec3(.95, .2, .025) : heat > .27 ? vec3(.42, .028, .012) : vec3(.03, .003, .004);
      } else if (vKind < 1.5) {
        vec2 p = vec2(x, y * 2.0 - 1.0); float n = lump(p * 2.1 + vS.xz * 20.0 + vec2(0.0, -t * .7)), d = length(p) + (n - .5) * .9; if (d > .95) discard;
        float thick = (1.05 - d) * smoothstep(0.0, .1, vAge) * (1.0 - vAge * vAge) * (1.6 + .6 * uK); if (thick < .18 + net() * .34) discard;
        c = mix(vec3(.004, .002, .004), vec3(.2, .014, .01), smoothstep(.45, 1.0, n) * (1.0 - vAge) * (1.0 - vAge)); glow = .35;
      } else if (vKind < 2.5) { if (vAge > .55 && hash(vec2(floor(t * 14.0), vS.x * 99.0)) > (1.0 - vAge) * 2.2) discard; c = vAge < .35 ? vec3(1.0, .7, .25) : vAge < .7 ? vec3(1.0, .26, .03) : vec3(.5, .05, .015); }
      else if (vKind < 3.5) {                           // arms of dark reaching out from under him
        vec2 p = vec2(x, y * 2.0 - 1.0); float r = length(p), a = atan(p.y, p.x) + r * 1.5 * sin(t * .23) + sin(r * 8.0 - t * 1.4) * .22; vec2 q = vec2(cos(a), sin(a));
        float arms = lump(q * 3.6 + 9.0) * .62 + lump(q * 8.0 + vec2(3.0, t * .25)) * .38, end = .3 + arms * .9 * (.75 + .25 * sin(t * .9 + a * 2.0)), k = end - r; if (r > .99 || k < 0.0) discard;
        if (k < .3 && net() > k * 3.3 + .12) discard; float vein = abs(lump(vec2(a * 3.0, r * 7.0 - t * .9)) - .5);
        c = vein < .035 && r > .16 ? vec3(.8, .11, .015) * (1.15 - r) : k < .07 ? vec3(.24, .02, .01) : vec3(.004, .002, .004); glow = .5;
      } else { if (abs(x) > 1.0 - y * y) discard; c = y < .35 ? vec3(1.0, .9, .5) : y < .65 ? vec3(1.0, .42, .06) : vec3(.6, .06, .015); }
      gl_FragColor = vec4(mix(c, fogColor, smoothstep(uFog.x, uFog.y, vFar) * (1.0 - glow * .55)), .7);      // .7: painted as it is, with no outline round it (see 15-pixel-pass.js)
    }` });
const makeAura = throne => { const m = new THREE.Mesh(auraGeo, auraLook(throne)); m.layers.set(1); m.frustumCulled = false; m.visible = false; m.k = 0; return m; };
const aura = makeAura(false), throneFire = makeAura(true); boss.group.add(aura); scene.add(throneFire);      // his is part of his body: gone when he is not drawn
// A red glow in the air round it, drawn with the sharp world.
const auraGlow = new THREE.Points(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0)]), new THREE.PointsMaterial({ map: lanterns.halo.material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, size: 6, color: 0xff3a14 })); auraGlow.frustumCulled = false; auraGlow.visible = false; scene.add(auraGlow);
const auraLamp = { at: V(0, 0, 0), big: true, flicker: 1, gap: 0, on: false };      // one of the three lights lamps and torches share is his while he is near (05-lanterns.js)
const auraWas = { x: boss.x, y: 0, z: boss.z, drag: V(0, 0, 0), warm: 0 }, auraAt = V(0, 0, 0);
function auraWants(b) {                                // how strongly he burns
  if (b.dead || b.state === 'dead') return 0;
  const k = { wait: .36, rise: .9, roar: 1.6, reel: .5 }[b.state] ?? (b.rage ? 1.2 : .78); return b.move === 'bossFlood' && b.t < 1.4 ? 1.7 : b.state === 'reel' && b.rage ? .7 : k;
}
function updateAura(dt) {
  const b = boss, U = aura.material.uniforms, u = b.model.userData, seen = b.group.visible, fog = scene.fog, want = auraWants(b);
  aura.k += clamp(want - aura.k, -dt * (b.dead ? .55 : .9), dt * 1.5); if (!seen && b.dead) aura.k = 0;
  if (dt > 0) { const v = auraWas.drag, k = Math.min(1, dt * 5), far = Math.hypot(b.x - auraWas.x, b.z - auraWas.z) > 3; v.x += ((far ? 0 : clamp((b.x - auraWas.x) / dt, -9, 9)) - v.x) * k; v.z += ((far ? 0 : clamp((b.z - auraWas.z) / dt, -9, 9)) - v.z) * k; v.y += ((far ? 0 : clamp((b.y - auraWas.y) / dt, -5, 5)) - v.y) * k; auraWas.x = b.x; auraWas.y = b.y; auraWas.z = b.z; }
  aura.visible = seen && aura.k > .02;
  if (aura.visible) {
    U.uK.value = aura.k; U.uDrag.value.copy(auraWas.drag); U.uFeet.value.set(b.x, (b.base || 0) + b.y, b.z); U.uFog.value.set(fog.near, fog.far);
    b.group.updateMatrixWorld(true); U.uChest.value.set(0, .4, -.08).applyMatrix4(u.torso.matrixWorld); U.uHead.value.set(0, .125, 0).applyMatrix4(u.head.matrixWorld);
    auraAt.set(0, 0, 1).transformDirection(u.head.matrixWorld); const l = Math.hypot(auraAt.x, auraAt.z) || 1; U.uFace.value.set(auraAt.x / l, auraAt.z / l);
    U.uBlade.value = b.drawn && u.sword.visible ? 1 : 0; if (U.uBlade.value) { U.uHand.value.set(0, .1, 0).applyMatrix4(u.sword.matrixWorld); U.uTip.value.set(0, .86, 0).applyMatrix4(u.sword.matrixWorld); }
  }
}

// ----- The throne -----
// Whoever stands in the court when the Warden is dead may sit in his chair. It smoulders until somebody does, and then his fire is theirs.
const THRONE = { x: 0, z: ARENA.far + 2.42, front: ARENA.far + 4.7 }, throneWon = () => (!!boss.dead || boss.state === 'dead') && !doomsday.on && !doomsday.ruined;
const throneTaken = () => friends.find(f => holding(f, 'throne'));
let throneTold = false;
const atThrone = () => throneWon() && !hideGame.phase && !mine.house && !mine.cave && !mine.tower && !mine.dive && !mine.fly && mine.y === 0 && !(mine.down > 0) && !cheat.own.giant && Math.abs(mine.x) < 2.2 && mine.z > ARENA.far + 1 && mine.z < ARENA.far + 6.3;
USES.push([() => atThrone() ? throneTaken() ? 'Somebody sits there already' : 'Sit on the throne' : '', () => { if (!throneTaken()) sitThrone(); }]);
function sitThrone() {
  if (seat || busy(hero) || !atThrone()) return; keys.clear(); holdGuard = false; dropStick(); stick.x = stick.y = 0;
  seat = { throne: true, t: 0, x: mine.x, z: mine.z, way: mine.heading, eye: camera.position.clone(), to: null, net: net.on }; Object.assign(mine, { drawn: false, act: null, speed: 0, guard: false, torch: false, spring: null, queued: false }); mine.kx = mine.kz = 0;
  hold2(mine, 'throne', true); document.body.classList.add('enthroned'); mindView(); did('throne');
}
function holdThrone() {
  const k = smooth(seat.t, 0, .7); mine.x = seat.x + (THRONE.x - seat.x) * k; mine.z = seat.z + (THRONE.z - seat.z) * k; mine.heading = heading = seat.way + Math.atan2(Math.sin(-seat.way), Math.cos(-seat.way)) * k;
  mine.speed = mine.base = mine.y = mine.vy = mine.kx = mine.kz = 0;
}
function leaveThrone() {
  seat = null; hold2(mine, 'throne', false); mine.x = THRONE.x; mine.z = THRONE.front; mine.base = mine.y = mine.vy = 0; mine.heading = heading = 0; collide(mine); yaw = 0; pitch = .12; document.body.classList.remove('enthroned'); mindView();
}
// From in front and below, very slowly coming closer and drifting from side to side.
function throneView(look) {
  const t = seat.t, k = 1 - (1 - clamp(t / 3.4, 0, 1)) ** 3, near = smooth(t, 1, 24), tall = Math.max(1, 1.15 / camera.aspect), d = (5.6 - 2.25 * near) * tall, a = Math.sin(t * .085 + .5) * .34;
  auraAt.set(THRONE.x + Math.sin(a) * d, .74 + .14 * Math.sin(t * .06), THRONE.z + .3 + Math.cos(a) * d);
  if (!seat.to) seat.to = look.clone(); camera.position.lerpVectors(seat.eye, auraAt, k); look.set(THRONE.x, 1.72 + .5 * (1 - near), THRONE.z + .1).lerp(seat.to, 1 - k);
}
const throneWords = () => seat.t > 2.2 && seat.t < 9 || touching ? 'Stand up' : '';
// The body in the chair: thrown back a little and over to one side, chin on the fist, one foot forward.
const throneHip = V(0, 0, 0), throneFeet = [[-.25, .55, .56, 0], [.21, .55, .44, 0]];
POSES.push((a, dt, time) => {
  const on = holding(a, 'throne'); a.throneK = clamp((a.throneK || 0) + (on ? 2.2 : -6) * dt, 0, 1); if (a.throneK <= 0) return;
  const w = smooth(a.throneK, .1, 1), u = a.model.userData, air = Math.sin(time * 1.25), tap = Math.max(0, Math.sin(time * .37) - .86) * 7 * Math.abs(Math.sin(time * 9)), turn = (b, x, y, z) => { b.rotation.x += (x - b.rotation.x) * w; b.rotation.y += (y - b.rotation.y) * w; b.rotation.z += (z - b.rotation.z) * w; };
  u.hips.position.lerp(throneHip.set(.02, .985, 0), w); turn(u.hips, -.1, .06, .03); turn(u.torso, -.03 + air * .008, .1, .17); turn(u.head, .06 - air * .008, -.08 + Math.sin(time * .21) * .1, .03);
  u.legs.forEach((leg, i) => solveLeg(u.hips, leg, throneFeet[i].map((v, j) => v * w + [i ? .1 : -.1, ANKLE, 0, 0][j] * (1 - w))));
  reach(u.arms[0], -1, throneHip.set(-.06, .56 + air * .003, .17), w, .3); grip(u.arms[0], -1, null, .95 * w); reach(u.arms[1], 1, throneHip.set(.52, .11, .33), w, .5); grip(u.arms[1], 1, null, (.45 - tap * .2) * w);
  if (u.cape) { u.cape[0].rotation.x += (.16 - u.cape[0].rotation.x) * w; u.cape[1].rotation.x += (.5 - u.cape[1].rotation.x) * w; }
});
EACH.push((dt, time) => {
  if (!throneWon()) throneTold = false;
  if (seat?.throne) {
    seat.t += dt; const other = throneTaken();
    if (!throneWon() || hideGame.phase || mine.down > 0 || mine.dead || mine.house || mine.cave || mine.dive || seat.net && !net.on) standUp();
    else if (other && other.id < mine.id) { standUp(); tell(other.name + ' was quicker'); }      // two at once: one of them gives way
    else if (!throneTold && seat.t > 1.6) { throneTold = true; banner('The court is yours', 'Nobody is left to stand against you'); }
  } else if (holding(mine, 'throne')) hold2(mine, 'throne', false);
  updateAura(dt);
  // The throne's own fire.
  const near = !mine.house && !mine.cave && Math.abs(mine.x) < 60 && mine.z < -60, sat = seat?.throne || !!throneTaken(), want = throneWon() ? sat ? 1.6 : .3 : 0, T = throneFire.material.uniforms;
  throneFire.k = near ? throneFire.k + clamp(want - throneFire.k, -dt * .8, dt * .5) : want && .3; throneFire.visible = near && throneFire.k > .02 && !doomsday.ruined;
  if (throneFire.visible) { T.uK.value = throneFire.k; T.uFeet.value.set(0, .16, ARENA.far + 4.1); T.uChest.value.set(0, 2.4, ARENA.far + 1.02); T.uFog.value.set(scene.fog.near, scene.fog.far); }
  // One glow serves both: he is dead when the throne burns.
  const his = aura.visible, k = his ? aura.k : throneFire.visible ? throneFire.k : 0; auraGlow.visible = k > .03;
  if (auraGlow.visible) { if (his) auraGlow.position.copy(aura.material.uniforms.uChest.value).setY(boss.group.position.y + 1.9); else auraGlow.position.set(0, 3, ARENA.far + 1.1); auraGlow.material.size = (his ? 3.6 : 7) + 2 * k; auraGlow.material.opacity = Math.min(1, (.2 + .32 * k) * (.92 + .08 * Math.sin(time * 9) * Math.sin(time * 5.3))) * (.5 - .1 * day.dark); }
  auraLamp.on = k > .1; if (auraLamp.on) { const p = auraLamp.at, dx = mine.x - boss.x, dz = mine.z - boss.z, d = Math.hypot(dx, dz) || 1; if (his) p.set(boss.x + dx / d * 1.1, (boss.base || 0) + boss.y + 1.5, boss.z + dz / d * 1.1); else p.set(-.9, 2.1, ARENA.far + 4.6); auraLamp.flicker = k * (his ? 1 : .5) * (1 + .12 * Math.sin(time * 13) + .1 * Math.sin(time * 29)); auraLamp.gap = (p.x - mine.x) ** 2 + (p.z - mine.z) ** 2; }
  if (auraWas.warm < 3) { auraWas.warm++; auraGlow.visible = throneFire.visible = true; throneFire.material.uniforms.uK.value = throneFire.k; }      // made ready behind the title, not in the middle of the fight
});
canvas.addEventListener('pointerdown', () => { if (touching && seat?.throne && seat.t > 1 && !menu) standUp(); });
document.head.append(Object.assign(document.createElement('style'), { textContent: 'body.enthroned #health,body.enthroned #armour,body.enthroned #rank,body.enthroned #touch,body.enthroned #aim{visibility:hidden} body.enthroned #prompt{opacity:.8}' }));
