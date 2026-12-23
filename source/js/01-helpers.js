// ---------- Shared helpers ----------
let seed = 7;                                        // repeatable random numbers
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const wind = { value: 0 };
const playerPos = { value: V(0, 0, 0) };
const solids = [];                                   // circles nobody can enter: [x, z, radius]
const road = { meshes: [], near: null, far: null };
const blocks = [];                                   // houses, as boxes
const far = [];                                      // scenery hidden when too distant
// The land is two rectangles that overlap. Is a place on it, and if not, where is the nearest place that is?
const within = (b, x, z, m = 0) => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m;
const inLand = (x, z, m = 0) => within(SHIRE, x, z, m) || within(NOOK, x, z, m);
function keepOnLand(x, z, m) {
  if (inLand(x, z, m)) return [x, z];
  const [a, b] = [SHIRE, NOOK].map(b => [clamp(x, b.x0 + m, b.x1 - m), clamp(z, b.z0 + m, b.z1 - m)]);
  return Math.hypot(a[0] - x, a[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? a : b;
}
const inTown = (x, z, m = 0) => Math.abs(x) < 23 + m && z > -61 - m && z < -26 + m;

// The mountain and the tower can be made out through the haze from anywhere on the map.
const landmark = material => {
  material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(smoothstep(fogNear, fogFar, vFogDepth), .64));\n#endif'); };
  material.customProgramCacheKey = () => 'landmark'; return material;
};
function canvasTexture(size, draw, pixel = false) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (pixel) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else t.anisotropy = 4;
  return t;
}
// Give a geometry one colour (or a colour per vertex) so pieces can be merged.
function paint(geo, color) {
  const p = geo.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}
const merge = list => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));
function instanced(geo, material, matrices, shadows = false) {
  const m = new THREE.InstancedMesh(geo, material, matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = shadows; m.receiveShadow = true;
  m.computeBoundingSphere();
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(V(0, 0, 0));
  m.userData.range = Math.max(size.x, size.y, size.z) < 1.3 && geo.boundingBox.max.y < 1.3 ? 44 : 72;
  if (material.userData.pixel) m.layers.set(1);
  scene.add(m);
  far.push(m);
  return m;
}
// Plants spread over the map, grouped in squares so unseen ones are skipped.
// `simple` is a lighter shape used for squares that are far away.
function scattered(geo, material, matrices, shadows = false, simple = null, tint = null, size = 32, distant = null) {
  const cells = new Map(), v = V(0, 0, 0);
  for (const m of matrices) {
    v.setFromMatrixPosition(m);
    const id = Math.floor((v.x + 80) / size) + ',' + Math.floor((v.z + 80) / size);
    (cells.get(id) || cells.set(id, []).get(id)).push(m);
  }
  for (const list of cells.values()) {
    const m = instanced(geo, material, list, shadows);
    if (tint) list.forEach((x, i) => { v.setFromMatrixPosition(x); m.setColorAt(i, tint(v.x, v.z)); });
    if (simple) { m.userData.near = geo; m.userData.simple = simple; m.userData.distant = distant || simple; }
  }
}
const matrix = (pos, ry = 0, scale = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(pos,
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
  typeof scale === 'number' ? V(scale, scale, scale) : scale);
// Leaves and branches between the camera and the player dissolve, so the view is never blocked.
const sight = { value: 5 };
function seeThrough(s) {
  s.uniforms.uSight = sight;
  s.fragmentShader = 'uniform float uSight;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
    float away = length(vViewPosition);
    if (away < uSight + 2.0) {
      float keep = max(smoothstep(.16, .5, length(vViewPosition.xy) / max(vViewPosition.z, .01)), smoothstep(uSight - .9, uSight - .1, away));
      keep = min(keep, smoothstep(.9, 2.4, away));
      if (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) >= keep) discard;
    }`);
}
// Makes leaves, grass and flowers sway; taller parts move more.
// Plants marked `pixel` are drawn with the characters, in the low-resolution pixel-art pass: pass 'plant'
// to only draw them there, or 'blade' to also shade them in flat bands and keep far blades a pixel wide.
// Flat colours from the foot of a blade to its tip.
const BANDS = {
  blade: ['.030, .085, .017', '.066, .185, .032', '.145, .32, .055', '.36, .55, .115'],
  wheat: ['.10, .075, .02', '.30, .20, .05', '.50, .34, .085', '.80, .55, .16']
};
function windy(material, height, strength, bend = false, clear = false, pixel = '') {
  material.userData.pixel = pixel;
  material.onBeforeCompile = s => {
    s.uniforms.uTime = wind; s.uniforms.uPlayer = playerPos;
    s.vertexShader = 'uniform float uTime; uniform vec3 uPlayer;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 world = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
      float tip = clamp(transformed.y / ${height.toFixed(2)}, 0.0, 1.0);
      float gust = sin(uTime*0.6 + world.x*0.12 + world.z*0.09)*0.5 + 0.8;
      float sway = (sin(uTime*1.7 + world.x*0.45 + world.z*0.3) + sin(uTime*3.9 + world.x*1.7 + world.y*2.0)*0.3) * ${strength.toFixed(3)} * gust;
      world.x += sway * tip * tip;
      world.z += sway * 0.55 * tip * tip;
      ${bend ? `vec2 away = world.xz - uPlayer.xz; float d = length(away);
      float push = smoothstep(0.85, 0.0, d) * step(uPlayer.y, 0.5) * tip;
      world.xz += away / max(d, 0.001) * push * 0.35; world.y -= push * 0.24;` : ''}
      vec4 mvPosition = viewMatrix * world;
      gl_Position = projectionMatrix * mvPosition;`);
    // Keep both faces of a leaf lit the same way.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    if (clear) seeThrough(s);
    if (pixel) s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = .7;');   // .7 means plant: no outline
    if (BANDS[pixel]) {
      s.vertexShader = 'varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vUp = position.y / ${height.toFixed(2)};
        transformed.x *= max(1.0, length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz) * .085);`);
      s.fragmentShader = 'varying float vUp;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= vUp < .22 ? vec3(${BANDS[pixel][0]}) : vUp < .5 ? vec3(${BANDS[pixel][1]}) : vUp < .8 ? vec3(${BANDS[pixel][2]}) : vec3(${BANDS[pixel][3]});`);
    }
  };
  material.customProgramCacheKey = () => 'wind' + height + strength + bend + clear + pixel;
  return material;
}

