// ---------- Pixel-art characters over a sharp world ----------
let quality = STORE.settings.quality ?? (matchMedia('(pointer: coarse)').matches ? 0 : 1);      // 0 low, 1 medium, 2 high
const PIXELS = [{ name: 'Fine', size: 2 }, { name: 'Medium', size: 3 }, { name: 'Chunky', size: 5 }];
let pixel = 0, worldTarget, charTarget;
let sharp = 1;                                       // share of full resolution the world is drawn at
const composite = new THREE.ShaderMaterial({
  uniforms: { tWorld: { value: null }, dWorld: { value: null }, tChar: { value: null }, dChar: { value: null }, texel: { value: new THREE.Vector2() },
    uPhase: { value: 0 }, uHit: { value: new THREE.Vector3() }, uInk: { value: new THREE.Color() }, uSorrow: { value: 0 }, uHalo: { value: new THREE.Vector4() }, uHaloBox: { value: new THREE.Vector4() }, uHaloTime: { value: 0 }, aspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tWorld, dWorld, tChar, dChar; uniform vec2 texel; varying vec2 vUv;
    uniform float uPhase, aspect, uSorrow; uniform vec3 uHit, uInk; uniform vec4 uHalo, uHaloBox; uniform float uHaloTime;
    float hash(float n){ return fract(sin(n * 78.23) * 4358.5); }
    float haloHash(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 4375.5); }
    float haloNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(haloHash(i), haloHash(i + vec2(1, 0)), f.x), mix(haloHash(i + vec2(0, 1)), haloHash(i + vec2(1, 1)), f.x), f.y); }
    // A thin light that hugs one figure and licks upward. uHalo: colour and strength; uHaloBox: his middle and half his size on the screen.
    vec3 halo(vec2 at, float wd){
      vec2 q = (at - uHaloBox.xy) / uHaloBox.zw; if (abs(q.x) > 1.0 || abs(q.y) > 1.0) return vec3(0.0);
      vec2 cell = (floor(at / texel) + .5) * texel, m = (cell - uHaloBox.xy) / uHaloBox.w * vec2(aspect, 1.0);
      float lick = haloNoise(vec2(m.x * 9.0, m.y * 4.5 - uHaloTime * 1.7)) * .6 + haloNoise(vec2(m.x * 21.0, m.y * 9.0 - uHaloTime * 3.1)) * .4, reach = uHaloBox.w * (.045 + .36 * lick * lick * lick), sum = 0.0, turn = haloHash(floor(at / texel)) * 6.283;
      for (int i = 0; i < 14; i++) { float a = float(i) * 2.39996 + turn, r = sqrt((float(i) + .5) / 14.0); vec2 o = vec2(cos(a) / aspect, sin(a) - .55) * r * reach; vec4 c = texture2D(tChar, cell + o); if (c.a > .9 && c.a < .96 && texture2D(dChar, cell + o).r <= wd) sum += 1.0; }
      float edge = sum / 14.0; return uHalo.a * (uHalo.rgb * pow(edge, 1.75) * (.55 + 1.9 * lick * lick) + vec3(1., .8, .45) * pow(edge, 6.) * .9);
    }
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
        }
      }
      if (c.a <= .5 || plant) {                        // the outline goes around people, not plants
        float near = 1.0, own = plant ? texture2D(dChar, vUv).r : 1.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(i == 0 ? 1.0 : i == 1 ? -1.0 : 0.0, i == 2 ? 1.0 : i == 3 ? -1.0 : 0.0) * texel;
          if (texture2D(tChar, vUv + o).a > .85) near = min(near, texture2D(dChar, vUv + o).r);
        }
        if (near < 1.0 && near <= wd && near < own) col = vec3(.012, .007, .006);
      }
      if (uHalo.a > .01 && figure < .5) col += halo(vUv, wd);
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
sun.shadow.updateMatrices = function (light) { camera.layers.enable(1); camera.layers.enable(3); updateShadow.call(this, light); };
let frame = 0, placeHalo = null;
function draw() {
  placeHalo?.();
  camera.layers.set(0); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (frame++ & 1) === 0;
  renderer.setRenderTarget(worldTarget); renderer.render(scene, camera);
  camera.layers.set(1); renderer.setRenderTarget(charTarget); renderer.render(scene, camera);
  camera.layers.set(0); renderer.setRenderTarget(null); renderer.render(screenScene, screenCamera);
}
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(quality === 2 ? Math.min(devicePixelRatio, 2) : quality ? Math.min(devicePixelRatio, 1.25) : .75); renderer.setSize(innerWidth, innerHeight); composite.uniforms.aspect.value = camera.aspect; makeTargets(); }
addEventListener('resize', resize);
