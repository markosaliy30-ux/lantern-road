// ---------- What is left of his holiness: a thin gold light round him, stronger with the second blade ----------
// It is drawn in 05-pixel.js, out of his own outline. It dies when he understands.
const aura = { k: 0, spark: 0, at: V(0, 1.4, 0), low: V(0, 0, 0), light: 0, two: 0 };
const auraRims = [king.u.body, king.u.cloak.mesh].map(m => m.material.userData.uAura.value);
// The light he stands in: a glow on the stones with two slow turning rings of rays and crosses.
const auraFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2).rotateX(-R), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { k: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz / 2.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform vec2 k; varying vec2 p; void main(){ float r = length(p), a = atan(p.y, p.x), g = pow(max(0., 1. - r), 2.) * .8; float rays = pow(.5 + .5 * cos(a * 12. + k.y * .25), 10.) * smoothstep(.3, .5, r) * smoothstep(.95, .6, r) * .35; float ring = smoothstep(.012, .0, abs(r - .62)) * .5 + smoothstep(.01, .0, abs(r - .56)) * .3 * step(.25, fract(a * 3.8197 - k.y * .06)); gl_FragColor = vec4(vec3(1., .58, .2) * (g + rays + ring) * k.x, 1.); }' })); auraFloor.visible = false; auraFloor.renderOrder = 3; scene.add(auraFloor);
everyFrame(66, dt => {                                 // after the camera has found its place
  const s = game.stage, seen = king.u.helm.parent !== king.u.head || king.awake, want = s === 'won' ? 0 : s === 'king' ? (seen ? .8 : .35) : ['fight', 'down', 'lost'].includes(s) ? (king.phase > 1 ? 1.7 : 1) : s === 'hall' || s === 'dare' ? .35 : 0;
  aura.k += (want - aura.k) * (1 - Math.exp(-dt * (s === 'won' ? 1 : 2))); const two = clamp(aura.k - 1, 0, .7) / .7, k = aura.k * (1 + .08 * Math.sin(game.time * 2.1) + .04 * Math.sin(game.time * 5.3));
  aura.light = 0; auraFloor.visible = k > .02; if (k < .02) { composite.uniforms.uHalo.value.set(0, 0, 0, 0); auraRims.forEach(r => r.set(0, 0, 0)); return; }
  aura.light = k; aura.two = two; boneAt(king.u.hips, 0, 0, 0, aura.at); auraFloor.position.set(aura.at.x, king.y + .035, aura.at.z); auraFloor.material.uniforms.k.value.set(k * (.32 + .3 * two), game.time % 600);
  auraRims.forEach(r => r.set(1, .6 + .15 * two, .22 + .2 * two).multiplyScalar(k * .09));
  if ((aura.spark -= dt) < 0 && aura.k > .5 && !still()) { aura.spark = two > .3 ? .035 : .09; const a = Math.random() * TURN, r = .3 + Math.random() * .4; _v.set(aura.at.x + Math.sin(a) * r, .1 + Math.random() * 1.9, aura.at.z + Math.cos(a) * r); fling(_v, _w.set(Math.sin(a) * .15, .5 + Math.random() * .6, Math.cos(a) * .15), two > .3 ? 0xffd890 : 0xffb84a, { life: .9 + Math.random() * 1.1, size: .01 + Math.random() * .016, stretch: Math.random() < .3 ? 1 : 0, fall: -.5 }); }
});
placeHalo = () => {                                    // for whatever camera is about to look at him
  const u = composite.uniforms, k = aura.light; if (!k) return; camera.updateMatrixWorld(); const far = camera.position.distanceTo(aura.at), tall = Math.min(3, 2.5 / Math.max(.3, far) / Math.tan(camera.fov * Math.PI / 360) * .5); aura.low.copy(aura.at).setY(aura.at.y + .15).project(camera);
  if (aura.low.z > 1) { u.uHalo.value.w = 0; return; } u.uHaloBox.value.set(aura.low.x * .5 + .5, aura.low.y * .5 + .5, tall / camera.aspect * 1.1, tall); u.uHalo.value.set(1, .4 + .13 * aura.two, .06 + .1 * aura.two, k * .95); u.uHaloTime.value = game.time % 600;
};
