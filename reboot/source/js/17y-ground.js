// ---------- What the light and the weather do to stone: moonlight that falls only where the roof is open, wet floor that mirrors the fires, snow under the great hole ----------
const gust = { value: new THREE.Vector2(0, 0) };       // x: how hard the air was struck by a heavy blow; y: a little faster then
const MIRRORS = 12, mirrorFires = { value: Array.from({ length: MIRRORS }, () => new THREE.Vector4(0, -9, 0, 0)) }, snowLies = { value: 1 };      // trampled and melted once the fight goes over it, so that his warnings stay clear
const WORLD_AT = '(-vViewPosition - viewMatrix[3].xyz) * mat3(viewMatrix)';
const GROUND_NOISE = 'float gh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }\n';
const SNOW_GLSL = `{ vec2 sq = gw.xz - vec2(${PLACE.stand.x.toFixed(2)}, ${PLACE.stand.z.toFixed(2)}); float sr = length(sq); if (sr < 4.6) { float sn = gn(gw.xz * 1.7) * .6 + gn(gw.xz * 6.) * .28 + gn(gw.xz * 19.) * .12; snow = smoothstep(.0, .22, sn - .16 - sr * .125) * .75 * snowLies; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .33, .37), snow); } }`;
function snowed(m) { m.onBeforeCompile = s => { s.uniforms.snowLies = snowLies; s.fragmentShader = 'uniform float snowLies;\n' + GROUND_NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec3 gw = ${WORLD_AT}; float snow = 0.; ${SNOW_GLSL}`); }; return m; }
MAT.flag.onBeforeCompile = s => {
  s.uniforms.mirrorFires = mirrorFires; s.uniforms.groundHeat = fireHeat; s.uniforms.snowLies = snowLies;
  s.fragmentShader = `uniform vec4 mirrorFires[${MIRRORS}]; uniform float groundHeat, snowLies;\n` + GROUND_NOISE + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 gw = ${WORLD_AT}; float snow = 0.; ${SNOW_GLSL}
      float damp = gn(gw.xz * .31 + 3.) * .62 + gn(gw.xz * .9) * .26 + gn(gw.xz * 3.1) * .12, pool = smoothstep(.56, .64, damp) * (1. - snow), film = smoothstep(.36, .56, damp) * (1. - snow); diffuseColor.rgb *= 1. - .3 * film - .28 * pool;`)
    .replace('#include <opaque_fragment>', `if (film > .01) {
      vec3 gv = normalize(gw - cameraPosition), gN = normalize(mix(normal * mat3(viewMatrix), vec3(0., 1., 0.), .55 + .42 * pool)); vec3 gr = reflect(gv, gN); gr.y = abs(gr.y) + .001;
      float fres = mix(.10, 1., pow(1. - clamp(-gv.y, 0., 1.), 3.)), soft = mix(.09, .022, pool), flat2 = dot(gr.xz, gr.xz) + 1e-4; vec3 sum = vec3(0.);
      for (int i = 0; i < ${MIRRORS}; i++) { vec4 f = mirrorFires[i]; vec3 d = f.xyz - gw; float t = dot(d.xz, gr.xz) / flat2; if (t < 0. || f.w < .01) continue; float across = length(d.xz - gr.xz * t), up = gr.y * t - d.y, w = .2 + soft * t, h = .5 + soft * 2.2 * t; sum += mix(vec3(1.5, .62, .2), vec3(1.6, .36, .12), groundHeat) * f.w * exp(-across * across / (w * w) - up * up / (h * h)) * min(1., .55 / w); }
      if (gr.z < 0.) { float t = (${(HALL.north).toFixed(1)} - gw.z) / gr.z; vec2 q = gw.xy + gr.xy * t - vec2(0., 14.6); float e = .5 + soft * t * .8; sum += vec3(.22, .34, .56) * (1. - smoothstep(3.3 - e, 3.3 + e, length(q))) * (.75 + .25 * step(.2, abs(fract(atan(q.y, q.x) * 1.91) - .5))); }
      outgoingLight += sum * fres * mix(.16 * film, .85, pool); }
    #include <opaque_fragment>`);
};
