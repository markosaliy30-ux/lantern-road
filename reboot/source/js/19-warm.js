// ---------- Warming up: every shader, picture and shape goes to the graphics card while the loading text shows ----------
// warmUp(): call once, when every file has been read and before the first frame. Draws one small hidden picture of everything there is, seen or unseen.
function warmUp() {
  const was = [], fine = sharp, place = camera.position.clone(), look = camera.quaternion.clone();
  scene.traverse(o => { if (o.isLight) return; was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  try {
    sharp = .12; makeTargets(); camera.position.set(0, 40, 0); camera.lookAt(0, 60, 0); camera.updateMatrixWorld();      // looks at nothing, so that almost no point has to be painted
    renderer.setRenderTarget(worldTarget); renderer.compile(scene, camera); renderer.setRenderTarget(null);      // all shaders are asked for at once, so that the graphics card makes them side by side instead of one after the other
    composite.uniforms.uNear.value.z = 1; frame = 1; draw(); composite.uniforms.uNear.value.z = 0; draw(); frame = 0;      // twice: the shadow shaders depend on the lights, which are only counted after the first picture
    scene.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'normalMap', 'emissiveMap', 'alphaMap', 'gradientMap']) if (m[k]?.image) renderer.initTexture(m[k]); });
  } finally {
    for (const [o, v, c] of was) { o.visible = v; o.frustumCulled = c; } camera.position.copy(place); camera.quaternion.copy(look); sharp = fine; makeTargets();
  }
  camera.updateMatrixWorld(); draw(); frame = 0;      // and once as it really looks, for the shadows of what is in view
}
