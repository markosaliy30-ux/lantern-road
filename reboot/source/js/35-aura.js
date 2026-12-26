// ---------- What is left of his holiness: a thin gold light round him, stronger with the second blade ----------
// It is drawn in 05-pixel.js, out of his own outline. It dies when he understands.
const aura = { k: 0, spark: 0, at: V(0, 1.4, 0), low: V(0, 0, 0), light: 0, two: 0 };
const auraRims = [king.u.body, king.u.cloak.mesh].map(m => m.material.userData.uAura.value);
everyFrame(66, dt => {                                 // after the camera has found its place
  const s = game.stage, seen = king.u.helm.parent !== king.u.head || king.awake, want = s === 'won' ? 0 : s === 'king' ? (seen ? .8 : .35) : ['fight', 'down', 'lost'].includes(s) ? (king.phase > 1 ? 1.7 : 1) : s === 'hall' ? .35 : 0;
  aura.k += (want - aura.k) * (1 - Math.exp(-dt * (s === 'won' ? 1 : 2))); const two = clamp(aura.k - 1, 0, .7) / .7, k = aura.k * (1 + .08 * Math.sin(game.time * 2.1) + .04 * Math.sin(game.time * 5.3));
  aura.light = 0; if (k < .02) { composite.uniforms.uHalo.value.set(0, 0, 0, 0); auraRims.forEach(r => r.set(0, 0, 0)); return; }
  aura.light = k; aura.two = two; boneAt(king.u.hips, 0, 0, 0, aura.at);
  auraRims.forEach(r => r.set(1, .6 + .15 * two, .22 + .2 * two).multiplyScalar(k * .09));
  if ((aura.spark -= dt) < 0 && aura.k > .5 && !still()) { aura.spark = two > .3 ? .09 : .28; const a = Math.random() * TURN, r = .3 + Math.random() * .4; _v.set(aura.at.x + Math.sin(a) * r, .1 + Math.random() * 1.9, aura.at.z + Math.cos(a) * r); fling(_v, _w.set(Math.sin(a) * .15, .5 + Math.random() * .6, Math.cos(a) * .15), two > .3 ? 0xffd890 : 0xffb84a, { life: .7 + Math.random() * .7, size: .01 + Math.random() * .01, fall: -.5 }); }
});
placeHalo = () => {                                    // for whatever camera is about to look at him
  const u = composite.uniforms, k = aura.light; if (!k) return; camera.updateMatrixWorld(); const far = camera.position.distanceTo(aura.at), tall = Math.min(3, 1.9 / Math.max(.3, far) / Math.tan(camera.fov * Math.PI / 360) * .5); aura.low.copy(aura.at).setY(aura.at.y + .15).project(camera);
  if (aura.low.z > 1) { u.uHalo.value.w = 0; return; } u.uHaloBox.value.set(aura.low.x * .5 + .5, aura.low.y * .5 + .5, tall / camera.aspect * 1.1, tall); u.uHalo.value.set(1, .4 + .13 * aura.two, .06 + .1 * aura.two, k * .95); u.uHaloTime.value = game.time % 600;
};
