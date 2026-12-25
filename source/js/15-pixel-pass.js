// ---------- Pixel-art characters ----------
// The world is drawn sharp. The character is drawn at low resolution, then laid over it,
// hidden wherever something in the world is nearer, with a one-pixel outline.
const PIXELS = [{ name: 'Fine', size: 2 }, { name: 'Medium', size: 3 }, { name: 'Chunky', size: 5 }];
let pixel = 0, worldTarget, charTarget;
let sharp = 1;                                       // share of full resolution the world is drawn at
const composite = new THREE.ShaderMaterial({
  uniforms: { tWorld: { value: null }, dWorld: { value: null }, tChar: { value: null }, dChar: { value: null }, texel: { value: new THREE.Vector2() },
    uPhase: { value: 0 }, uHit: { value: new THREE.Vector3() }, uInk: { value: new THREE.Color() }, uSorrow: { value: 0 }, aspect: { value: 1 }, uBack: { value: new THREE.Matrix4() }, uPool: { value: -999 }, uInkDeep: { value: 1 } },      // uBack, uPool: hook: mere
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tWorld, dWorld, tChar, dChar; uniform vec2 texel; varying vec2 vUv;
    uniform float uPhase, aspect, uSorrow; uniform vec3 uHit, uInk; uniform mat4 uBack; uniform float uPool, uInkDeep;
    float hash(float n){ return fract(sin(n * 78.23) * 4358.5); }
    void main(){
      vec3 world = texture2D(tWorld, vUv).rgb;
      float wd = texture2D(dWorld, vUv).r;
      vec4 c = texture2D(tChar, vUv);
      vec3 col = world; float figure = 0.0;
      bool plant = c.a > .5 && c.a < .85;
      if (c.a > .5) {
        if (texture2D(dChar, vUv).r <= wd) {
          vec3 s = pow(plant ? c.rgb : c.rgb / c.a, vec3(1.0/2.2));
          s = floor(s * 14.0 + .5) / 14.0;               // limited pixel-art palette
          col = pow(s, vec3(2.2)); figure = plant ? 0.0 : 1.0;
        } else if (uPool > -900.0 && !plant) {         // hook: mere (a body under water shows through it, fainter the deeper it is)
          vec4 a = uBack * vec4(vUv * 2.0 - 1.0, wd * 2.0 - 1.0, 1.0), b = uBack * vec4(vUv * 2.0 - 1.0, texture2D(dChar, vUv).r * 2.0 - 1.0, 1.0); a.xyz /= a.w; b.xyz /= b.w;
          if (a.y < uPool + .3) { vec3 s = pow(c.rgb / c.a, vec3(1.0/2.2)); s = floor(s * 14.0 + .5) / 14.0; col = mix(world, pow(s, vec3(2.2)) * vec3(.42, .78, .86), .62 * exp(-distance(a.xyz, b.xyz) * 1.5)); }
        }
      }
      if (c.a <= .5 || plant) {                        // the outline goes around people, not plants
        float near = 1.0, own = plant ? texture2D(dChar, vUv).r : 1.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(i == 0 ? 1.0 : i == 1 ? -1.0 : 0.0, i == 2 ? 1.0 : i == 3 ? -1.0 : 0.0) * texel;
          if (texture2D(tChar, vUv + o).a > .85) near = min(near, texture2D(dChar, vUv + o).r);
        }
        if (near < 1.0 && near <= wd && near < own) col = vec3(.012, .007, .006) * uInkDeep;      // uInkDeep: hook: vale-water (no outlines glowing in the black)
      }
      if (uSorrow > .001) {                            // the colour drains away for a while
        float grey = dot(col, vec3(.3, .59, .11)), edge = smoothstep(.25, .85, length(vUv - .5));
        bool blood = col.r > .05 && col.r > col.g * 3.2;
        col = mix(col, vec3(grey) * vec3(.9, .96, 1.08), uSorrow * (blood ? .0 : .78)) * (1.0 - uSorrow * .6 * edge);
      }
      if (uPhase > .5) {                               // impact frame
        vec2 cell = (floor(vUv / texel) + .5) * texel, q = (cell - uHit.xy) * vec2(aspect, 1.0);
        float r = length(q), turns = atan(q.y, q.x) / 6.28318 + .5;
        float spoke = turns * 96.0, id = mod(floor(spoke), 96.0) + uHit.z, across = abs(fract(spoke) - .5) * 2.0;
        // Wedges that thicken outward, each starting at its own distance from the hit.
        float lines = step(.45, hash(id)) * step(across, smoothstep(.2 + .4 * hash(id + 3.1), 1.3, r) * 1.5);
        float ray = turns * 14.0, length2 = hash(mod(floor(ray), 14.0) + uHit.z * 1.7);
        float size = uPhase > 3.5 ? .045 : .085, star = step(r, size * (.35 + (.5 + 1.5 * length2) * pow(1.0 - abs(fract(ray) - .5) * 2.0, 1.5)));
        float core = step(r, size * (.2 + .8 * length2 * pow(1.0 - abs(fract(ray) - .5) * 2.0, 2.0)));
        float light = dot(pow(max(col, 0.0), vec3(.4545)), vec3(.3, .59, .11));
        vec3 paper = vec3(.8, .74, .6), ink = vec3(.012, .009, .012);
        if (uPhase < 1.5) { col = figure > .5 ? mix(ink, uInk, step(.62, light)) : mix(paper, ink, max(lines, step(light, .2) * .75)); }
        else if (uPhase < 2.5) { col = figure > .5 ? mix(uInk, paper, step(.36, light)) : mix(ink, uInk * .5, lines); }
        else if (uPhase < 3.5) { col = figure > .5 ? col * 1.35 : mix(vec3(dot(col, vec3(.3, .59, .11))) * .45, paper * .55, lines * .8); }
        if (star > .5) col = mix(uInk, vec3(1.0, .96, .84), core);
      }
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
  depthTest: false, depthWrite: false
});
const screenScene = new THREE.Scene(), screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
screenScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composite));
// The world's picture needs only half the memory traffic in this packed format, where the graphics card supports it.
const packed = (() => {
  const t = new THREE.WebGLRenderTarget(8, 8, { format: THREE.RGBFormat, type: THREE.HalfFloatType, internalFormat: 'R11F_G11F_B10F', samples: 2, depthTexture: new THREE.DepthTexture(8, 8) }), gl = renderer.getContext();
  try { while (gl.getError()); renderer.setRenderTarget(t); renderer.clear(); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; renderer.setRenderTarget(null); return ok && !gl.getError() ? { format: THREE.RGBFormat, type: THREE.HalfFloatType, internalFormat: 'R11F_G11F_B10F' } : { type: THREE.HalfFloatType }; }
  catch { return { type: THREE.HalfFloatType }; } finally { renderer.setRenderTarget(null); t.dispose(); }
})();
function makeTargets() {
  worldTarget?.dispose(); charTarget?.dispose();
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  size.multiplyScalar(sharp).round();
  worldTarget = new THREE.WebGLRenderTarget(size.x, size.y, { ...packed, samples: quality ? 2 : 0, depthTexture: new THREE.DepthTexture(size.x, size.y) });
  const w = Math.ceil(innerWidth / PIXELS[pixel].size), h = Math.ceil(innerHeight / PIXELS[pixel].size);
  charTarget = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h) });
  Object.assign(composite.uniforms, {
    tWorld: { value: worldTarget.texture }, dWorld: { value: worldTarget.depthTexture },
    tChar: { value: charTarget.texture }, dChar: { value: charTarget.depthTexture }
  });
  composite.uniforms.texel.value.set(1 / w, 1 / h);
  composite.uniformsNeedUpdate = true;
}
renderer.setClearColor(0x000000, 0);
// Characters live on layer 1, which the world pass skips. Opening that layer just as the
// shadow map starts lets them cast shadows without being drawn twice.
const updateShadow = sun.shadow.updateMatrices;
sun.shadow.updateMatrices = function (light) { camera.layers.enable(1); updateShadow.call(this, light); };
let frame = 0;
function draw() {
  if (vision.on) return drawVision();                  // hook: gatehouse (the view from above)
  valeDraw(true);                                      // hook: vale-land (only one of the two lands is drawn)
  // World pass, including everyone's shadows.
  mereDraw();                                          // hook: mere (what the cave's ponds reflect)
  deepDraw();                                          // hook: vale-water
  riverDraw();                                         // hook: land (wading)
  if (nukeShow.on) nukeShow.made.draw(nukeShow.t);     // hook: nuke
  camera.layers.set(mine.cave && !nukeCamera() ? 2 : 0);                // hook: mere (the cave is on a layer of its own; !nukeCamera(): hook: nuke)
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = (frame++ & 1) === 0;
  const far = [...npcs, ...friends].filter(n => n.group.visible && Math.hypot(n.x - hero.x, n.z - hero.z) > 9);
  for (const n of far) n.group.visible = false;
  renderer.setRenderTarget(worldTarget);
  renderer.render(scene, camera);
  for (const n of far) n.group.visible = true;
  camera.layers.set(1);
  renderer.setRenderTarget(charTarget);
  renderer.render(scene, camera);
  valeDraw(false);                                     // hook: vale-land
  camera.layers.set(0);
  renderer.setRenderTarget(null);
  renderer.render(screenScene, screenCamera);
}

