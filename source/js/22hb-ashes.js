// ---------- The end of days: the east country in ruins ----------
// Out there nothing is built twice. What stands keeps its shape and gets a burnt material for a while: its walls broken off at a jagged
// height that changes from place to place, its roofs burnt down to a few black rafters, all of it sooty. Small things, plants, glass and water go.
// It works on whatever the builders put there. Who knows better says so on the mesh: userData.burn = 'char' | 'soot' (black, but whole) | 'gone' | 'keep'; userData.holy stands untouched.
const eastern = (x, z) => x > 146 || z < -274 && x > VALE.edge;
const placeOf = m => { if (m.isInstancedMesh && !m.frustumCulled) return [0, 0, 0];      // trees, doors and the like: one list for the whole land, or filled again wherever one goes
  const s = m.isGroup ? null : m.boundingSphere || m.geometry && (m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)), p = m.position; return s ? [s.center.x + (m.boundingSphere ? 0 : p.x), s.center.z + (m.boundingSphere ? 0 : p.z), s.radius] : [p.x, p.z, 0]; };
const toneAt = new THREE.Color(), toneSum = new THREE.Color();
function toneOf(m) {                                   // its colour, taken all over: from the material, the corners and the single pieces
  const c = m.geometry.attributes.color, i0 = m.instanceColor, S = 24; toneSum.setRGB(0, 0, 0);
  for (let i = 0; i < S; i++) { toneAt.copy(m.material.color); if (c && m.material.vertexColors) { const k = Math.floor(i / S * c.count); toneAt.r *= c.getX(k); toneAt.g *= c.getY(k); toneAt.b *= c.getZ(k); } if (i0) { const k = Math.floor(i / S * m.count); toneAt.r *= i0.getX(k); toneAt.g *= i0.getY(k); toneAt.b *= i0.getZ(k); } toneSum.add(toneAt); }
  return toneSum.multiplyScalar(1 / S);
}
function burnKind(m) {
  if (m.userData.burn) return m.userData.burn; if (m.userData.holy) return 'keep'; const mat = m.material; if (!m.isMesh || !mat || Array.isArray(mat)) return 'gone';
  const key = mat.customProgramCacheKey(), T = townMaterials; if (key.startsWith('turf') || key === 'eastturf' || key === 'eastfareastturf' || key === 'acre cloth' || key === 'landmark' || /^wind.*(blade|wheat)$/.test(key)) return 'keep';      // these burn by themselves
  if (key.startsWith('eastfar')) return 'gone';        // the painted hills' trees and towns beyond the haze
  if (!mat.color || !(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial) || mat.transparent || mat.alphaTest > 0 || mat === T.cloth || m.layers.mask === 2) return 'gone';
  const c = toneOf(m); if (!mat.map && c.b > c.r * 1.25 && c.b > c.g * .8 || c.g > c.r * 1.08 && c.g > c.b * 1.12) return 'gone';      // water, and all that was green
  if (m.isInstancedMesh && (m.userData.reach === 'x' || !m.geometry.boundingSphere || m.geometry.boundingSphere.radius < .45)) return 'gone';
  return 'char';
}

// ----- The burnt materials: one for each there was -----
const BROKEN = `varying vec3 vPlan; float bh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float bn(vec2 p){ vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(bh(i), bh(i + vec2(1, 0)), f.x), mix(bh(i + vec2(0, 1)), bh(i + vec2(1, 1)), f.x), f.y); }
  float brokenAt(vec2 p, vec2 zero){                   // how high anything still stands at a place
    float far = smoothstep(150.0, 480.0, distance(p, zero)), big = bn(p / 11.0 + 3.7), mid = bn(p / 2.7), tall = smoothstep(.70, .86, bn(p / 19.0 + 9.3));
    return (.5 + 3.6 * big + 2.3 * mid * (.4 + big) + 11.0 * tall * (.5 + .5 * mid)) * (.55 + .45 * far) + .45 * bh(floor(p * 2.6)) + .25 * bh(floor(p * 7.0));
  }
  bool burntAway(vec3 p, vec3 dx, vec3 dy, vec2 zero, out float left){
    float top = brokenAt(p.xz, zero);
    #if BURNT == 1
      top += .9 * step(.5, bh(floor(p.xz * 3.0)));     // charred posts stand up out of the walls
    #endif
    #if BURNT == 2
      vec3 n = cross(dx, dy); float turn = floor(atan(n.z, n.x) * 20.0 + .5) / 20.0, along = abs((p.z * cos(turn) - p.x * sin(turn)) / .8); left = 1.0; return length(n.xz) < .3 * length(n) || abs(fract(along) - .5) < .41 || bh(vec2(floor(along), floor(p.x / 5.0) + floor(p.z / 5.0) * 7.0)) > .66 || p.y > top + 2.8;      // of a roof a few rafters
    #endif
    left = top - p.y; return left < 0.0;
  }\n`;
const planOf = s => s.vertexShader = 'varying vec3 vPlan;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlan = transformed;\n#ifdef USE_INSTANCING\nvPlan = (instanceMatrix * vec4(vPlan, 1.0)).xyz;\n#endif\nvPlan = (modelMatrix * vec4(vPlan, 1.0)).xyz;');
const burnt = new Map(), burntShade = [0, 1, 2].map(kind => {      // the shadow of it is as broken as the thing itself
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.defines = { BURNT: kind };
  m.onBeforeCompile = s => { planOf(s); s.fragmentShader = 'uniform vec4 uRuin;\n' + BROKEN + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat left; if (burntAway(vPlan, dFdx(vPlan), dFdy(vPlan), uRuin.zw, left)) discard;'); }; m.customProgramCacheKey = () => 'burntshade'; return m;
});
function burntOf(mat, single) {                        // single: rocks and the like, which only turn black
  const id = mat.uuid + single; if (burnt.has(id)) return burnt.get(id); const T = townMaterials, kind = single ? 3 : mat === T.roof || mat.userData.roof ? 2 : mat === T.wood ? 1 : 0;
  const m = new THREE.MeshLambertMaterial({ color: mat.color, map: mat.map || null, vertexColors: mat.vertexColors, flatShading: !!mat.flatShading, side: THREE.DoubleSide }); m.defines = { ...mat.defines, BURNT: kind }; m.userData.shade = burntShade[kind];
  m.onBeforeCompile = s => {
    planOf(s); s.uniforms.uTime = wind;
    s.fragmentShader = 'uniform vec4 uRuin; uniform float uTime;\n' + BROKEN + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float left = 9.0; vec3 px = dFdx(vPlan), py = dFdy(vPlan);
      #if BURNT < 3
        if (burntAway(vPlan, px, py, uRuin.zw, left)) discard;
      #endif`).replace('#include <color_fragment>', `#include <color_fragment>
      { float old = dot(diffuseColor.rgb, vec3(.35, .5, .15)), run = abs(px.x) + abs(py.x) > abs(px.z) + abs(py.z) ? vPlan.x : vPlan.z, spot = bh(floor(vec2(run, vPlan.y) * 9.0)), cloud = bn(vec2(run * .5, vPlan.y * .35 + run * .1)) * .6 + bn(vec2(run * 2.6, vPlan.y * .8)) * .4;
        float soot = smoothstep(.25, .7, cloud + (vPlan.y - 1.6) * .06);      // tongues of soot licking upward
        vec3 ash = mix(vec3(.38, .34, .30), vec3(.10, .085, .075), soot) * (.25 + old * 1.15);
        #if BURNT == 1 || BURNT == 2
          ash = vec3(.055, .045, .038) * (.5 + old * 2.2);
        #endif
        diffuseColor.rgb = ash * (.78 + .4 * spot); if (left < .16) diffuseColor.rgb *= 1.55;
        if (left < .35 && spot > .955) totalEmissiveRadiance += vec3(1.0, .30, .05) * uRuin.y * (.6 + .4 * sin(uTime * 1.7 + run * 9.0)); }`);
  }; m.customProgramCacheKey = () => 'burnt'; burnt.set(id, m); return m;
}

// ----- What becomes of each thing -----
function burnThing(K, m) {                             // K: the list of all that is changed (doomsday.keep)
  const kind = burnKind(m); if (kind === 'keep') return; if (kind === 'soot') return m.traverse(o => { if (o.isMesh) K.swap.push({ m: o, to: burntOf(o.material, true), was: null }); }); if (kind === 'gone' || !m.isMesh) return void m.traverse(o => K.gone.push([o, 0]));
  K.swap.push({ m, to: burntOf(m.material, m.isInstancedMesh), was: null });
}
function lateGrown(K) {                                // whatever has been built out there since the ruins were planned
  let any = false; const lists = new Set([...far, ...chunks, ...eastGround]);
  for (const m of scene.children) if (!K.seen.has(m)) { K.seen.add(m); if (m.isLight || doomsday.looks.includes(m) || !(m.isMesh || m.isPoints || m.isGroup) || !(lists.has(m) || m.userData.burn)) continue; const [x, z] = placeOf(m); if (!eastern(x, z)) continue; burnThing(K, m); any = true; }
  return any;
}
function burnEast(K) {                                 // under the white of the flash, and again when something new has grown
  for (const s of K.swap) if (!s.was) { s.was = s.m.material; s.shade = s.m.customDepthMaterial; s.m.material = s.to; s.m.customDepthMaterial = s.to.userData.shade; }
}
function mendEast(K) { for (const s of K.swap) if (s.was) { s.m.material = s.was; s.m.customDepthMaterial = s.shade; s.was = null; } }
function watchEast(K) { if ((K.look = (K.look || 0) + 1) % 40 || scene.children.length === K.count) return; K.count = scene.children.length; const n = K.gone.length; if (!lateGrown(K)) return; for (const e of K.gone.slice(n)) { e[1] = e[0].layers.mask; e[0].layers.mask = 0; } burnEast(K); }

// ----- What lies in and round a burnt-out house, and what of it still stops you -----
function ashHeap(P, h, fire, stop, block) {
  const F = matrix(V(h.x, 0, h.z), h.turn), put = (x, y, z, W, H, D, color, glow, ry, rx = 0) => P.box(F.clone().multiply(matrix(V(x, y, z), ry, 1, rx, 0)), W, H, D, color, glow, .1), w = h.w, d = h.d;
  for (let i = 0; i < 5 + h.storeys * 2; i++) put((rand() - .5) * w * .75, .1 + rand() * .5, (rand() - .7) * d * .6, .17, 1.2 + rand() * 2.4, .17, oneOf(CHAR), .16, rand() * 6.3, 1.2 + rand() * .3);      // fallen beams
  for (let i = 0; i < 9; i++) { const s = .25 + rand() * .6; put((rand() - .5) * w * .8, -.1, (rand() - .75) * d * .55, s * 1.5, s * .7, s * 1.2, oneOf(SOOTY), .06, rand() * 6); }
  for (let i = 0; i < 6; i++) { const a = rand() * TURN, r = Math.hypot(w, d) * .5 + rand() * 2.5, s = .15 + rand() * .3; put(Math.sin(a) * r, -.06, Math.cos(a) * r, s * 1.4, s, s, rand() < .5 ? oneOf(SOOTY) : oneOf(CHAR), .04, rand() * 6); }
  if (h.id % 4 === 1) fire(...V(0, .3, -d * .15).applyMatrix4(F).toArray(), .8 + rand() * .5, h.id % 8 === 1 ? 1 : 0);
  const quarter = Math.abs(Math.sin(h.turn * 2)) < .02, X = w / 2, Z = d / 2, G = .62;      // the walls, with the doorway open: whoever lives may walk in
  for (const [x0, z0, x1, z1] of [[-X, -Z, X, -Z], [-X, -Z, -X, Z], [X, -Z, X, Z], [-X, Z, -G, Z], [G, Z, X, Z]]) {
    if (quarter) { const a = V(x0, 0, z0).applyMatrix4(F), b = V(x1, 0, z1).applyMatrix4(F); block({ x0: Math.min(a.x, b.x) - .12, x1: Math.max(a.x, b.x) + .12, z0: Math.min(a.z, b.z) - .12, z1: Math.max(a.z, b.z) + .12, h: 1.4 }); }
    else { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .5); for (let i = 0; i <= n; i++) stop(F, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .2); }
  }
}
