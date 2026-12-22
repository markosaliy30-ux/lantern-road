// ---------- Pixel-art turf ----------
// Drawn one texel at a time from a small palette: soft patches, then little tufts, each a few pixels tall.
const GREENS = ['#2f5524', '#3b682a', '#487a30', '#578c37', '#6da043', '#8bb953'];
const turfTexture = canvasTexture(256, g => {
  const S = 256, wave = (x, y) => {                    // smooth noise that repeats at the edges
    const u = x / S * Math.PI * 2, v = y / S * Math.PI * 2;
    return Math.sin(u * 3 + Math.sin(v * 2) * 1.7) * Math.cos(v * 4 + Math.sin(u * 2) * 1.4) + Math.sin(u * 7 - v * 5 + 1) * .45 + Math.sin(u * 2 + v * 11) * .3;
  };
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) {
    const n = wave(x, y) + between(-.45, .45);
    g.fillStyle = GREENS[n < -.75 ? 1 : n < .7 ? 2 : 3]; g.fillRect(x, y, 2, 2);
  }
  const dot = (x, y, c, h = 1) => { g.fillStyle = c; g.fillRect((x + S) % S, (y + S) % S, 1, h); };
  for (let i = 0; i < 1500; i++) {                     // tufts: a dark foot and three lit blades
    const x = Math.floor(rand() * S), y = Math.floor(rand() * S), light = 3 + Math.floor(rand() * 2.4);
    for (let k = -1; k <= 2; k++) dot(x + k, y + 3, GREENS[0]);
    dot(x - 1, y, GREENS[light], 3); dot(x + 1, y - 2, GREENS[light], 5); dot(x + 3, y + 1, GREENS[light], 2); dot(x + 1, y - 2, GREENS[Math.min(5, light + 1)]);
  }
}, true);
turfTexture.minFilter = THREE.NearestMipmapLinearFilter; turfTexture.generateMipmaps = true;
turfTexture.repeat.set(1 / 7, 1 / 7);
// Large stepped patches of lusher and drier colour, so the texture never looks repeated.
const turf = material => {
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 at = floor(vMapUv * 128.0) / 128.0 * 7.0;
      float patchy = sin(at.x*.31 + sin(at.y*.23)*1.5) * sin(at.y*.27) + sin(at.x*.11 + at.y*.17);
      patchy += (fract(sin(dot(floor(vMapUv * 128.0), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .5;
      diffuseColor.rgb *= patchy > .75 ? vec3(1.2, 1.08, .82) : patchy < -.7 ? vec3(.82, .93, .95) : vec3(1.0);`);
  };
  material.customProgramCacheKey = () => 'turf';
  return material;
};
function turfShape() {
  const shape = new THREE.Shape([[LAND.x0, -LAND.z1], [LAND.x1, -LAND.z1], [LAND.x1, -LAND.z0], [LAND.x0, -LAND.z0]].map(p => new THREE.Vector2(...p)));
  for (const pond of PONDS) {
    shape.holes.push(new THREE.Path(Array.from({ length: 64 }, (_, i) => {
      const a = i / 64 * Math.PI * 2, r = rim(pond, a);
      return new THREE.Vector2(pond.x + Math.cos(a) * r, -(pond.z + Math.sin(a) * r));
    })));
  }
  return shape;
}
// ---------- Ground: pixel-art turf with holes for the ponds ----------
{
  const top = new THREE.Mesh(new THREE.ShapeGeometry(turfShape()).rotateX(-Math.PI / 2), turf(new THREE.MeshLambertMaterial({ map: turfTexture })));
  top.receiveShadow = true;
  scene.add(top);
}
seed = 1233690879;                                    // the layout below depends on this: the texture must not shuffle the map
