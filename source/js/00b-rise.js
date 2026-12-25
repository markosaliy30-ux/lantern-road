// ---------- The lie of the land ----------
// The game itself is played on a flat plan (a.y, a.base, collisions, distances). The gentle hills are added only
// when things are drawn: `rise` is how much a place is lifted. Anything put on the screen by hand uses onScreen().
//   A mesh put straight into the scene is draped over the land point by point; so is anything drawn many times (InstancedMesh).
//   A mesh inside a Group is lifted whole, by the height where the group stands: people, animals, furniture.
//   userData.foot = { x, z } on a mesh in the scene lifts it whole with whoever stands there.
//   Below y = -5 (the cave), and in any other scene than the world, nothing is lifted.
// A ShaderMaterial of your own: uniforms { ...HILLS }, '#include <hills>' at the top of the vertex shader, then add hillAt(world.xyz).x to world.y.
const HILL = { n: 648, m: 512, step: 2, x: -345, z: -641, h: new Float32Array(648 * 512) };      // heights every 2 m, n along x and m along z, filled in by 02d-rolling.js
const rise = (x, z) => {
  const u = (x - HILL.x) / HILL.step - .5, v = (z - HILL.z) / HILL.step - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > HILL.n - 2 || j > HILL.m - 2) return 0;
  const a = u - i, b = v - j, k = i + j * HILL.n, h = HILL.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + HILL.n] * (1 - a) + h[k + HILL.n + 1] * a) * b;
};
const riseAt = v => v.y < -5 ? 0 : rise(v.x, v.z);
const onScreen = v => { v.y += riseAt(v); return v.project(camera); };
// The same heights as a picture for the graphics card: height, and how steeply it climbs along x and z.
const hillMap = new THREE.DataTexture(new Uint16Array(HILL.n * HILL.m * 4), HILL.n, HILL.m, THREE.RGBAFormat, THREE.HalfFloatType);
hillMap.minFilter = hillMap.magFilter = THREE.LinearFilter; hillMap.clone = () => hillMap;     // three copies its uniforms for each material: all must share this one
const hillsOn = new THREE.Vector2(1, 0); hillsOn.clone = () => hillsOn;
// Small plants and stones shrink into the ground at the end of their range instead of vanishing: how far, for small things and for large.
const reachOf = new THREE.Vector2(44, 90); reachOf.clone = () => reachOf;
// The land in ruins (22h-nuke-world.js). x: nothing stands nearer to ground zero than this (0: all is whole); y: heat left in the crater; z, w: ground zero.
const ruinLook = new THREE.Vector4(0, 0, 0, 0); ruinLook.clone = () => ruinLook;      // hook: nuke
const HILLS = { tHills: { value: hillMap }, uHills: { value: hillsOn }, uReach: { value: reachOf }, uRuin: { value: ruinLook } };      // hook: nuke (uRuin)
for (const kind of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'dashed', 'depth', 'distanceRGBA', 'sprite', 'normal']) Object.assign(THREE.ShaderLib[kind].uniforms, HILLS);
THREE.ShaderChunk.hills = `
  uniform sampler2D tHills; uniform vec2 uHills, uReach; uniform vec4 uRuin; vec3 hill = vec3(0.0);
  float standing(float reach, vec3 foot) { return 1.0 - smoothstep(reach * .78, reach, distance(cameraPosition.xz, foot.xz)); }
  vec3 hillAt(vec3 w) {                                // height, climb along x, climb along z
    if (modelMatrix[0][3] > 5e-7) return vec3(modelMatrix[1][3] * 1e6, 0.0, 0.0);     // lifted whole: see below
    if (uHills.x < .5 || w.y < -5.0) return vec3(0.0);
    return textureLod(tHills, (w.xz - vec2(${HILL.x.toFixed(1)}, ${HILL.z.toFixed(1)})) / vec2(${(HILL.n * HILL.step).toFixed(1)}, ${(HILL.m * HILL.step).toFixed(1)}), 0.0).xyz;
  }`;
const LEAN = 'vNormal = normalize(vNormal - (viewMatrix * vec4(hill.y, 0.0, hill.z, 0.0)).xyz * max(0.0, dot(vNormal, viewMatrix[1].xyz)));';   // slopes catch the light
{
  const C = THREE.ShaderChunk, swap = (name, from, to) => { if (!C[name].includes(from)) throw Error('three has changed: ' + name); C[name] = C[name].replace(from, to); };
  C.clipping_planes_pars_vertex += C.hills;
  swap('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', `hill = hillAt((modelMatrix * mvPosition).xyz);
    mvPosition = modelViewMatrix * mvPosition; mvPosition.xyz += viewMatrix[1].xyz * hill.x; mvPosition.w = 1.0;
    #if defined(LAMBERT) && !defined(FLAT_SHADED)
      ${LEAN}
    #endif`);
  swap('project_vertex', 'mvPosition = instanceMatrix * mvPosition;', `
    #ifdef REACH
      vec3 foot = (modelMatrix * instanceMatrix[3]).xyz; mvPosition.xyz *= standing(uReach[REACH], foot) * step(uRuin.x, distance(foot.xz, uRuin.zw));
    #endif
    mvPosition = instanceMatrix * mvPosition;`);
  swap('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition; worldPosition.y += hill.x; worldPosition.w = 1.0;');
  // Lifted whole: the height travels in two unused corners of the object's own matrix, too small to disturb anything else.
  const mark = o => {
    let top = o; while (top.parent && !top.parent.isScene) top = top.parent;
    const e = o.matrixWorld.elements, foot = o.userData.foot || (top !== o && (top.position.x || top.position.z) ? top.position : null);
    e[3] = foot ? 1e-6 : 0; e[7] = foot && top.position.y > -5 && hillsOn.x ? rise(foot.x, foot.z) * 1e-6 : 0;
    e[11] = o.userData.total ? o.userData.total * (o.userData.crop ? -1e-9 : 1e-9) : 0;    // how many plants this patch has in full: see windy()
  };
  THREE.Mesh.prototype.onBeforeRender = function () { mark(this); };
  THREE.Mesh.prototype.onBeforeShadow = function () { mark(this); };
  THREE.Scene.prototype.onBeforeRender = function () { hillsOn.x = this === scene ? 1 : 0; };
  // What is out of view is judged where it is drawn, not where it is planned.
  const ball = new THREE.Sphere();
  THREE.Frustum.prototype.intersectsObject = function (o) {
    if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); ball.copy(o.boundingSphere); }
    else { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); ball.copy(g.boundingSphere); }
    ball.applyMatrix4(o.matrixWorld); if (hillsOn.x) { ball.center.y += riseAt(ball.center); ball.radius += Math.min(2.5, ball.radius * .2); }
    return this.intersectsSphere(ball);
  };
}
