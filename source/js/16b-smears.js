// ---------- Smear frames ----------
// Two kinds, both drawn in the pixel pass. Fast limbs are stretched back toward where they were a
// moment ago (in the vertex shader), and a swung blade leaves a solid, streaky crescent.
const SMEAR_LAG = .06, SMEAR_LIFE = .09;             // seconds of motion each one covers
const wrapped = new THREE.Matrix4();
function smearLimbs(a, dt, amount) {
  a.smear = (a.smear || 0) + (amount - (a.smear || 0)) * Math.min(1, dt * 14);
  const mesh = a.model.userData.body, s = mesh.userData;
  s.uSmear.value = a.smear < .03 ? 0 : a.smear;
  if (!s.uSmear.value) { s.past.length = 0; return; }
  if (dt <= 0) return;                                 // frozen on impact: the smear holds
  // Bone positions relative to the body, so only the swing shows, not the travel.
  a.group.updateMatrixWorld(true);
  const bones = mesh.skeleton.bones, inverse = mesh.skeleton.boneInverses, size = bones.length * 16;
  const now = s.past.length > 11 ? s.past.pop() : { m: new Float32Array(size), age: 0 }, away = mesh.matrixWorld.clone().invert();
  bones.forEach((b, i) => wrapped.multiplyMatrices(away, b.matrixWorld).multiply(inverse[i]).toArray(now.m, i * 16));
  for (const p of s.past) p.age += dt;
  now.age = 0; s.past.unshift(now);
  const old = s.past.find(p => p.age >= SMEAR_LAG) || s.past[s.past.length - 1];
  s.uPast.value.image.data.set(old.m); s.uPast.value.needsUpdate = true;
}
const SLICES = 28;
const smearMaterial = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { ...HILLS },         // hook: land. The streak rises with whoever swings (userData.foot)
  vertexShader: '#include <hills>\nvarying vec2 vS; void main(){ vS = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(0.0, hillAt(position).x, 0.0), 1.0); }',
  fragmentShader: `varying vec2 vS;
    float hash(float n){ return fract(sin(n * 91.7) * 4375.5); }
    void main(){                                       // x: age, 0 at the blade. y: 0 near the hand, 1 at the tip
      float streak = hash(floor(vS.y * 11.0));
      if (vS.x > .34 + .66 * streak * smoothstep(-.2, .8, vS.y)) discard;      // torn, dry-brush tail
      vec3 c = vS.y > .84 ? vec3(1.0, .97, .88) : vS.y > .5 ? vec3(.62, .72, .8) : vec3(.3, .39, .5);
      if (vS.x < .16) c = vec3(1.0, .98, .92);
      if (vS.x > .62) c *= .62;
      gl_FragColor = vec4(c, 1.0);
    }`
});
const arcs = Array.from({ length: 4 }, () => {
  const geo = new THREE.BufferGeometry(), uv = [], idx = [];
  for (let i = 0; i < SLICES; i++) { uv.push(i / (SLICES - 1), 0, i / (SLICES - 1), 1); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SLICES * 6), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, smearMaterial); m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m);
  return m;
});
const curve = (p, k, f, out) => {                      // smooth path through the recorded blade positions
  const at = i => p[clamp(i, 0, p.length - 1)][k], a = at(f - 1), b = at(f), c = at(f + 1), d = at(f + 2);
  return t => out.set(...['x', 'y', 'z'].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
};
function updateSmears(dt) {
  let used = 0;
  for (const a of [hero, ...awake, ...friends]) {
    const m = a.move && MOVES[a.move], swinging = m?.hit && a.t > m.hit[0] - .1 && a.t < m.hit[1] + .05 && a.group.visible, path = a.path ||= [];
    if (dt > 0) {
      for (const p of path) p.age += dt;
      while (path.length > 2 && path[path.length - 2].age > SMEAR_LIFE) path.pop();
      if (path.length && path[path.length - 1].age > SMEAR_LIFE * 2) path.length = 0;
      if (swinging) {
        const sword = a.model.userData.sword; sword.updateWorldMatrix(true, false);
        path.unshift({ age: 0, a: sword.localToWorld(V(0, .2, 0)), b: sword.localToWorld(V(0, .95, 0)) });
      }
    }
    if (path.length < 3 || used === arcs.length || !a.group.visible) continue;
    const sweep = path[0].b.distanceTo(path[path.length - 1].b);
    if (sweep < .45) continue;                         // only the fast part of a swing smears
    const mesh = arcs[used++], q = mesh.geometry.attributes.position, lo = V(0, 0, 0), hi = V(0, 0, 0);
    for (let i = 0; i < SLICES; i++) {
      const s = i / (SLICES - 1) * (path.length - 1), f = Math.min(path.length - 2, Math.floor(s)), k = i / (SLICES - 1);
      curve(path, 'a', f, lo)(s - f); curve(path, 'b', f, hi)(s - f);
      lo.lerp(hi, Math.pow(k, 1.4) * .8);              // narrows to a point at the tail
      q.setXYZ(i * 2, lo.x, lo.y, lo.z); q.setXYZ(i * 2 + 1, hi.x, hi.y, hi.z);
    }
    q.needsUpdate = true; mesh.visible = true; mesh.userData.foot = a;       // hook: land
  }
  for (let i = used; i < arcs.length; i++) arcs[i].visible = false;
}

// ---------- Impact frames ----------
// For a few hundredths of a second a hit turns the picture into ink: dark figures on pale paper, then
// the reverse for heavy blows, with lines rushing to the point of impact.
const FLASH = [['Full', 1], ['Soft', .5], ['Off', 0]];
let flash = FLASH[SAVE.flash] ? SAVE.flash : 0; setRow('flash', FLASH[flash][0]);
const impact = { at: V(0, 0, 0), age: 9, frames: [], lastFull: 9, seed: 0 };
function impactFrame(at, kind) {                       // 'light', 'heavy', 'hurt' (the player) or 'clash'
  const level = FLASH[flash][1];
  if (!level) return;
  // Pale frames are kept well under three a second, which is safer for people sensitive to flashing.
  const full = level === 1 && kind !== 'clash' && impact.lastFull > .45;
  impact.at.copy(at); impact.age = 0; impact.seed = Math.random() * 50;
  impact.frames = kind === 'clash' ? [[4, .05]] : !full ? [[3, .09]] : kind === 'light' ? [[1, .045], [3, .06]] : [[1, .05], [2, .055], [3, .07]];
  if (full) impact.lastFull = 0;
  composite.uniforms.uInk.value.set(kind === 'hurt' ? 0x9c1408 : 0xf0a624);
}
function updateImpact(dt) {
  impact.age += dt; impact.lastFull += dt;
  let t = impact.age, phase = 0;
  for (const [p, length] of impact.frames) { if (t < length) { phase = p; break; } t -= length; }
  const u = composite.uniforms; u.uPhase.value = phase;
  if (!phase) return;
  const p = onScreen(impact.at.clone());
  u.uHit.value.set(clamp(p.x * .5 + .5, .05, .95), clamp(p.y * .5 + .5, .05, .95), impact.seed + phase * 7);
  u.aspect.value = camera.aspect;
}
$('flash').onclick = () => { flash = (flash + 1) % FLASH.length; setRow('flash', FLASH[flash][0]); save('flash', flash); };
