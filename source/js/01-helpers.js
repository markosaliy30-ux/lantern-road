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
// The land is three rectangles that overlap or touch. Is a place on it, and if not, where is the nearest place that is?
const within = (b, x, z, m = 0) => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m;
const inLand = (x, z, m = 0) => within(SHIRE, x, z, m) || within(NOOK, x, z, m) || within(MERE, x, z, m) || inEast(x, z, m);
const inOld = (x, z, m = 0) => within(SHIRE, x, z, m) || within(NOOK, x, z, m) || within(MERE, x, z, m);      // the land as it was before the east country
function keepOnLand(x, z, m) {
  if (x < -318) return keepInVale(x, z, m);            // VALE.edge
  if (x < -298 && Math.abs(z + 36) < 6) return [x, clamp(z, -40.4 + m, -31.6 - m)];      // the way into the gorge
  if (inLand(x, z, m)) return [x, z];
  let best = null, gap = Infinity;
  for (const b of [SHIRE, NOOK, MERE, MARCH.gap, MARCH.march, MARCH.fells]) { const X = clamp(x, b.x0 + m, b.x1 - m), Z = clamp(z, b.z0 + m, b.z1 - m), d = Math.hypot(X - x, Z - z); if (d < gap) { gap = d; best = [X, Z]; } }
  return best;
}
const inTown = (x, z, m = 0) => Math.abs(x) < 23 + m && z > -61 - m && z < -26 + m;

// The mountain and the tower can be made out through the haze from anywhere on the map.
const landmark = material => {
  material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(smoothstep(fogNear, fogFar, vFogDepth), uRuin.x > .5 ? .88 : .64));\n#endif');
    s.fragmentShader = 'uniform vec4 uRuin;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (uRuin.x > .5) diffuseColor.rgb = vec3(.36, .31, .27) * dot(diffuseColor.rgb, vec3(.35, .5, .15));');      // hook: nuke (burnt bare)
  };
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
  m.userData.reach = Math.max(size.x, size.y, size.z) < 1.3 && geo.boundingBox.max.y < 1.3 ? 'x' : 'y'; if (!material.userData.patchy) material.defines = { ...material.defines, REACH: m.userData.reach === 'x' ? 0 : 1 };
  if (material.userData.pixel) m.layers.set(1);
  scene.add(m);
  far.push(m);
  return m;
}
// A lighter shape for something small and far away: corners that share a little cube of space become one.
function coarse(geo, cube) {
  const p = geo.attributes.position, skin = geo.attributes.skinIndex, at = new Map(), ids = [], keep = [], out = new THREE.BufferGeometry();
  for (let i = 0; i < p.count; i++) {
    const id = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / cube)).join() + ',' + (skin ? skin.getX(i) : 0), c = at.get(id) || at.set(id, V(0, 0, 0)).get(id);
    c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); c.n = (c.n || 0) + 1; ids.push(c);
  }
  for (let i = 0; i < p.count; i += 3) if (ids[i] !== ids[i + 1] && ids[i + 1] !== ids[i + 2] && ids[i] !== ids[i + 2]) keep.push(i, i + 1, i + 2);
  for (const [name, a] of Object.entries(geo.attributes)) { const n = a.itemSize, to = new a.array.constructor(keep.length * n); keep.forEach((i, k) => { for (let j = 0; j < n; j++) to[k * n + j] = a.array[i * n + j]; }); out.setAttribute(name, new THREE.BufferAttribute(to, n, a.normalized)); }
  keep.forEach((i, k) => out.attributes.position.setXYZ(k, ids[i].x / ids[i].n, ids[i].y / ids[i].n, ids[i].z / ids[i].n));
  return out;
}
// Plants spread over the map, grouped in squares so unseen ones are skipped.
// `simple` is a lighter shape used for squares that are far away.
function scattered(geo, material, matrices, shadows = false, simple = null, tint = null, size = 36) {
  const cells = new Map(), v = V(0, 0, 0);
  for (const m of matrices) {
    v.setFromMatrixPosition(m);
    const id = Math.floor((v.x + 80) / size) + ',' + Math.floor((v.z + 80) / size);
    (cells.get(id) || cells.set(id, []).get(id)).push(m);
  }
  for (const list of cells.values()) {
    const m = instanced(geo, material, list, shadows);
    if (tint) list.forEach((x, i) => { v.setFromMatrixPosition(x); m.setColorAt(i, tint(v.x, v.z)); });
    if (simple) { m.userData.near = geo; m.userData.simple = simple; }
  }
}
const matrix = (pos, ry = 0, scale = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(pos,
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
  typeof scale === 'number' ? V(scale, scale, scale) : scale);
// Leaves and branches between the camera and the player dissolve, so the view is never blocked.
const sight = { value: 5 };
function seeThrough(s) {
  s.uniforms.uSight = sight;
  // Trees also dissolve from one shape into the next (aFade, see 09b-forest.js; 0 is whole).
  s.vertexShader = 'attribute float aFade; varying float vFade;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
  s.fragmentShader = 'uniform float uSight; varying float vFade;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
    float away = length(vViewPosition), speck = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
    if (vFade > 0.0 ? speck < vFade : speck >= 1.0 + vFade) discard;
    if (away < uSight + 2.0) {
      float keep = max(smoothstep(.16, .5, length(vViewPosition.xy) / max(vViewPosition.z, .01)), smoothstep(uSight - .9, uSight - .1, away));
      keep = min(keep, smoothstep(.9, 2.4, away));
      if (speck >= keep) discard;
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
const grassLook = { value: new THREE.Vector4(1, 42, 60, 0) };           // share of blades kept, how far grass and crops are drawn
function windy(material, height, strength, bend = false, clear = false, pixel = '') {
  material.userData.pixel = pixel;
  material.onBeforeCompile = s => {
    s.uniforms.uTime = wind; s.uniforms.uPlayer = playerPos; s.uniforms.uGrass = grassLook;
    s.vertexShader = 'uniform float uTime; uniform vec3 uPlayer; uniform vec4 uGrass;\n' + s.vertexShader.replace('#include <project_vertex>', `
      float up = 1.0; vec3 foot = (modelMatrix * instanceMatrix[3]).xyz;
      #ifdef REACH
        up = standing(uReach[REACH], foot);
      #endif
      float whole = modelMatrix[2][3] * 1e9;           // a patch of grass or crops: each blade has its own distance at which it sinks away
      if (abs(whole) > .5) {
        float d = distance(uPlayer.xz, foot.xz), share = whole > 0.0 ? 1.0 - .8 * smoothstep(8.0, 30.0, d) : 1.0 - .88 * smoothstep(14.0, 52.0, d), end = whole > 0.0 ? uGrass.y : uGrass.z;
        up = clamp((share * uGrass.x * 1.1 - float(gl_InstanceID) / abs(whole)) / .1, 0.0, 1.0) * (1.0 - smoothstep(end - 13.0, end, d));
      }
      if (uRuin.x > .5) up *= distance(foot.xz, uRuin.zw) < uRuin.x ? 0.0 : .42;      // hook: nuke (burnt to stubble, and nothing in the crater)
      vec4 world = modelMatrix * instanceMatrix * vec4(transformed * up, 1.0); world.w = 1.0; hill = hillAt(world.xyz);
      float tip = clamp(transformed.y / ${height.toFixed(2)}, 0.0, 1.0);
      float gust = sin(uTime*0.6 + world.x*0.12 + world.z*0.09)*0.5 + 0.8;
      float sway = (sin(uTime*1.7 + world.x*0.45 + world.z*0.3) + sin(uTime*3.9 + world.x*1.7 + world.y*2.0)*0.3) * ${strength.toFixed(3)} * gust;
      world.x += sway * tip * tip;
      world.z += sway * 0.55 * tip * tip;
      ${bend ? `vec2 away = world.xz - uPlayer.xz; float d = length(away);
      float push = smoothstep(0.85, 0.0, d) * step(uPlayer.y, 0.5) * tip;
      world.xz += away / max(d, 0.001) * push * 0.35; world.y -= push * 0.24;` : ''}
      world.y += hill.x; vec4 mvPosition = viewMatrix * world; ${BANDS[pixel] ? LEAN : ''}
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
      s.fragmentShader = 'varying float vUp; uniform vec4 uRuin;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= vUp < .22 ? vec3(${BANDS[pixel][0]}) : vUp < .5 ? vec3(${BANDS[pixel][1]}) : vUp < .8 ? vec3(${BANDS[pixel][2]}) : vec3(${BANDS[pixel][3]});
        if (uRuin.x > .5) diffuseColor.rgb = vUp < .4 ? vec3(.012, .010, .008) : vUp < .8 ? vec3(.035, .029, .024) : vec3(.13, .115, .10);`);
    }
  };
  material.customProgramCacheKey = () => 'wind' + height + strength + bend + clear + pixel;
  return material;
}

