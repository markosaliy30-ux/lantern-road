// ---------- The vale above the water: the pass, the mountains, the lake as seen from the shore ----------
// Its shape is in 02e-vale.js. It is built the first time somebody comes near the pass, a slice at a time. The mountains
// on the old land's side and the gorge through them (vale.east) belong to both lands. Halfway up the gorge, where neither land can be
// seen, the old land stops being drawn and the lake begins: `vale.shown`. Nobody notices; there is no door and no wait.
const HALFWAY = -440;
const vale = { root: new THREE.Group(), east: new THREE.Group(), built: false, here: false, shown: false, solids: [], boxes: [], bare: [], work: null, k: 0, way: 0, wait: 0, idle: 0, old: [], hid: [],
  cauldron: { x: 0, z: 0 }, stone: { x: 0, z: 0 }, jetty: { x: 0, z: 0 } };
vale.root.visible = false;
const valeGate = { x: -538.5, z: -28, turn: -Math.PI / 2 };                      // the mouth of the pass on this side
// Metres from the lake's middle to its shore, in the direction a; and the place s metres outside the shore.
const valeRim = a => { const c = Math.cos(a), s = Math.sin(a), q = Math.hypot(c, s * 1.12); return { c, s, q, r: q - valeShore(VALE.x + c, VALE.z + s) }; };
const valeAt = (deg, s) => { const m = valeRim(deg * Math.PI / 180), d = (s + m.r) / m.q; return [VALE.x + m.c * d, VALE.z + m.s * d]; };
// The paths, as [degrees round the lake, metres from the shore]. 0 is east, 90 south.
const VALE_WAYS = [
  [[7.6, 66], [7.6, 56], [9.5, 50.5], [15, 47], [22, 42.5], [27, 38.5], [28.6, 35.5], [26, 33], [18, 30], [9, 27.5], [2, 25], [-1.6, 22], [1, 19], [9, 16.5], [18, 13], [26, 10], [31, 7], [33, 3]],
  [[9.5, 50.5], [3, 55], [-8, 57], [-20, 55], [-30, 50], [-37, 42], [-40, 34], [-36, 28], [-29, 23], [-24, 17], [-26, 11], [-30, 5]],
  [[-52, 3.4], [-42, 4.2], [-30, 5], [-16, 3.8], [0, 4.6], [14, 4.2], [26, 4.6], [33, 3], [38, 2.4], [44, 3], [56, 4.4], [68, 4]]
].map(w => {                                            // smoothed into short steps
  const p = w.map(([a, s]) => valeAt(a, s)), out = [], q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .8); for (let k = 0; k < n; k++) out.push([q(a[0], b[0], c[0], d[0], k / n), q(a[1], b[1], c[1], d[1], k / n)]); }
  return out;
});
const onVale = (x, z, r) => { for (const w of VALE_WAYS) for (let i = 0; i < w.length; i += 2) if (Math.abs(w[i][0] - x) < r && Math.hypot(w[i][0] - x, w[i][1] - z) < r) return true; return false; };

// ----- Pictures shared by everything here: soft noise, and the lie of the land for the water and the grass -----
const VMAP = { x: -1490, z: -650, size: 1180, n: 768 };
const valeMap = new THREE.DataTexture(new Uint16Array(VMAP.n * VMAP.n * 4), VMAP.n, VMAP.n, THREE.RGBAFormat, THREE.HalfFloatType); valeMap.minFilter = valeMap.magFilter = THREE.LinearFilter;      // height, grass, path, tint
const valeNoiseTex = (() => {                            // r: billows, g: finer billows, b: streaks, a: single dots
  const n = 256, d = new Uint8Array(n * n * 4); let s = 90210; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const layer = (cx, cy) => { const v = Float32Array.from({ length: cx * cy }, R); return (x, y) => { x *= cx / n; y *= cy / n; const i = Math.floor(x), j = Math.floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), w = e * e * (3 - 2 * e), q = (a, b) => v[(b % cy) * cx + a % cx]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; }; };
  const A = [4, 8, 16, 32, 64].map(k => layer(k, k)), B = [16, 32, 64, 128].map(k => layer(k, k)), C = [[32, 4], [64, 8], [128, 16]].map(k => layer(...k));
  const sum = (L, x, y, fall) => { let t = 0, w = 1, all = 0; for (const l of L) { t += l(x, y) * w; all += w; w *= fall; } return t / all; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (x + y * n) * 4, wide = (v, m) => clamp((v - .5) * m + .5, 0, 1) * 255; d[k] = wide(sum(A, x, y, .55), 1.9); d[k + 1] = wide(sum(B, x, y, .6), 1.8); d[k + 2] = wide(sum(C, x, y, .7), 1.8); d[k + 3] = R() * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const valeGrain = valeNoiseTex.clone(); valeGrain.magFilter = THREE.NearestFilter; valeGrain.minFilter = THREE.NearestMipmapLinearFilter; valeGrain.needsUpdate = true;      // the same, in square dots
const valeLook = { uSoft: { value: valeNoiseTex }, uGrain: { value: valeGrain }, uVale: { value: valeMap }, uCloud: { value: V(0, 0, 0) } };       // uCloud: how far the clouds have drifted, and how dark their shadows are
const inkOf = hex => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const VALE_GLSL = `
  uniform sampler2D uSoft, uGrain, uVale; uniform vec3 uCloud;
  float cloudShade(vec2 p) { float c = texture2D(uSoft, (p + uCloud.xy) * .00105).r * .72 + texture2D(uSoft, (p + uCloud.xy * 1.15) * .0046).g * .28; return 1.0 - uCloud.z * smoothstep(.52, .64, c); }
  vec4 landAt(vec2 p) { return texture2D(uVale, (p - vec2(${VMAP.x.toFixed(1)}, ${VMAP.z.toFixed(1)})) / ${VMAP.size.toFixed(1)}); }
`;
// Anything solid in the vale: vertex colours, with the clouds' shadows passing over.
function valeLit(material, more = '') {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, valeLook);
    s.vertexShader = 'varying vec3 vSpot;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 spot = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nspot = instanceMatrix * spot;\n#endif\nvSpot = (modelMatrix * spot).xyz;');
    s.fragmentShader = 'varying vec3 vSpot;\n' + VALE_GLSL + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vSpot.xz);' + more);
  };
  material.customProgramCacheKey = () => 'vale' + more; return material;
}

// ----- The rock and the meadows -----
const valeGround = new THREE.MeshLambertMaterial();
valeGround.onBeforeCompile = s => {
  Object.assign(s.uniforms, valeLook);
  s.vertexShader = 'attribute vec3 lot; varying vec3 vLot, vSpot, vFace;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLot = lot; vSpot = position; vFace = normal;');
  s.fragmentShader = 'varying vec3 vLot, vSpot, vFace;\n' + VALE_GLSL + s.fragmentShader.replace('#include <color_fragment>', `
    vec3 P = vSpot, N = normalize(vFace); float flat1 = N.y, away = distance(cameraPosition, P);
    vec4 land = landAt(P.xz); float inMap = step(-1488.0, P.x) * step(-648.0, P.z) * step(P.z, 528.0) * step(P.x, -470.0);
    float big = texture2D(uSoft, P.xz * .0061).r, mid = texture2D(uSoft, P.xz * .043).g, dots = texture2D(uGrain, P.xz * .125).g, speck = texture2D(uGrain, P.xz * .125).a;
    // Rock: beds of stone lying one on another, a little tipped, stained by water running down.
    float beds = P.y + (big - .5) * 13.0 + sin(vLot.x * .013) * 6.0 + (mid - .5) * 1.6;
    vec2 at1 = vec2(vLot.x * .0021, beds * .0125), at2 = vec2(vLot.x * .0125, beds * .043); float bed = texture2D(uGrain, at1).r, fine = texture2D(uGrain, at2).g, edge = fine - texture2D(uGrain, at2 + vec2(.004, .011)).g;      // edge: light on the upper lip of each bed, shadow under it
    float run = texture2D(uSoft, vec2(vLot.x * .0065, P.y * .0022)).b, crack = texture2D(uGrain, vec2(vLot.x * .021 + P.y * .003, P.y * .017)).r, chip = texture2D(uGrain, vec2(vLot.x * .11, P.y * .11)).g;
    vec3 rock = mix(${inkOf(0x7b848e)}, ${inkOf(0xc0c2c0)}, smoothstep(.3, .7, bed)); rock = mix(rock, ${inkOf(0xd2c4aa)}, smoothstep(.60, .8, bed * .5 + big * .5) * .45);
    rock *= .92 + clamp(edge * 2.6, -.42, .38); rock *= 1.0 - .4 * smoothstep(.62, .74, crack) * (1.0 - flat1);
    rock *= 1.0 - .36 * smoothstep(.52, .78, run) * (1.0 - flat1); rock = mix(rock, ${inkOf(0xd2d2cc)}, smoothstep(.66, .9, texture2D(uSoft, vec2(vLot.x * .009 + .3, P.y * .004)).b) * .26 * (1.0 - flat1)); rock *= .86 + .28 * step(.5, chip) * smoothstep(260.0, 30.0, away) + .14 * smoothstep(30.0, 260.0, away);
    vec3 scree = mix(${inkOf(0x8d8b84)}, ${inkOf(0xb7b3a6)}, step(.5, dots)) * (.8 + .4 * speck);
    // Grass: broad washes of sunlit and deeper green, drier on the shoulders.
    float g = big * .75 + mid * .5 + (dots - .5) * .22;
    vec3 grass = g > .82 ? ${inkOf(0x9fb04e)} : g > .66 ? ${inkOf(0x7fa544)} : g > .48 ? ${inkOf(0x62903a)} : ${inkOf(0x47762f)}; grass *= .98 + .28 * speck;
    grass = mix(grass, ${inkOf(0xb3a95c)}, smoothstep(.55, .75, texture2D(uSoft, P.xz * .017 + .4).r) * .55 * smoothstep(3.0, 26.0, P.y));
    float ragged = (mid - .5) * .34 + (dots - .5) * .12, high = smoothstep(95.0, 170.0, P.y + (big - .5) * 60.0);
    float turf = smoothstep(.5 + high * .3, .56 + high * .3, flat1 + ragged) * (1.0 - high * .75);
    vec3 c = mix(rock, grass, turf);
    float loose = smoothstep(.36, .46, flat1 + ragged * .7) * (1.0 - smoothstep(.62, .72, flat1 + ragged)) * smoothstep(6.0, 14.0, vLot.y); c = mix(c, scree * .92, loose * .8);
    // Snow keeps to whatever is not too steep, high up.
    c = mix(c, ${inkOf(0x2f666c)}, smoothstep(-2.0, -10.0, P.y));      // the deep bed goes dim and blue
    float snow = smoothstep(150.0, 205.0, P.y + (mid - .5) * 70.0) * smoothstep(.34, .52, flat1 + ragged * .8); c = mix(c, vec3(.86, .9, .97) * (.92 + .1 * dots), snow);
    // The shore: pale pebbles, dark where they are wet.
    float beach = (1.0 - smoothstep(.75, 1.35, P.y + ragged * 1.6)) * step(-60.0, vLot.y) * step(vLot.y, 40.0) * step(P.x, -470.0); float far3 = smoothstep(9.0, 38.0, away), round3 = 1.0, peb2 = .5;
    if (beach > .01 && far3 < 1.0) {                   // every pebble has its own place, size and shade
      vec2 at3 = floor(P.xz * 34.0) / 34.0 * 5.2, cell = floor(at3); float d1 = 9.0, d2 = 9.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 c2 = cell + vec2(float(i), float(j)); float h1 = fract(sin(dot(c2, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h1 * 91.7), h3 = fract(h1 * 517.3); vec2 q = at3 - c2 - .15 - .7 * vec2(h1, h2); float a3 = h3 * 6.28; q = vec2(q.x * cos(a3) - q.y * sin(a3), (q.x * sin(a3) + q.y * cos(a3)) * (1.1 + h2 * .7)); float d = length(q) + h3 * .14; if (d < d1) { d2 = d1; d1 = d; peb2 = h2; } else d2 = min(d2, d); }
      round3 = smoothstep(.03, .22, d2 - d1);
    }
    vec3 stones = mix(${inkOf(0x8f8b81)}, ${inkOf(0xcdc6b5)}, mix(peb2, .5, far3)) * (.8 + .4 * mid) * mix(.55 + .5 * round3, .9, far3); stones *= mix(.5, 1.0, smoothstep(.02, .3, P.y + (mid - .5) * .25)); if (P.y < 0.0) stones = mix(stones, ${inkOf(0xa8a88c)}, .45);
    c = mix(c, stones, beach * smoothstep(.3, .5, flat1));
    float way = smoothstep(.5, .68, land.b + (mid - .5) * .4 + (dots - .5) * .3) * inMap * step(.2, P.y); float grit = texture2D(uGrain, P.xz * .5).a; vec3 dust = mix(${inkOf(0xa3977d)}, ${inkOf(0xcfc4a8)}, .5 + (dots - .5) * .5 + (grit - .5) * .6 * smoothstep(40.0, 8.0, away)); c = mix(c, dust, way);
    diffuseColor.rgb = c * vLot.z * cloudShade(P.xz);`);
};
// How the mountains look: valeFloor where people walk, broken up into buttresses, gullies and ledges where nobody can.
function valeDrawn(a, s, rim, out) {
  const all = (s + rim.r) / rim.q, d = rim.c > 0 ? Math.min(all, (-324 - VALE.x) / rim.c) : all, x = VALE.x + rim.c * d, z = VALE.z + rim.s * d; let y = valeFloor(x, z), ao = 1; if (s < 5) return out.set(x, s < -60 ? Math.min(y - 5, -16) : y, z, ao);      // the deep bed is only a dark floor: it stays below the islands' feet
  const mild = valeMild(x, z), rough = 1 - smooth(mild, .38, .84), up = smooth(s, 98, 155), w = Math.max(rough, up) * smooth(s, 5, 15), X = rim.c * 420, Z = rim.s * 420, rid = v => 1 - Math.abs(v);
  if (w > .001) {
    const b0 = lump3(X * .0085, 8, Z * .0085), b1 = rid(lump3(X * .022, 1.5, Z * .022)), b2 = rid(lump3(X * .062 + 7, y * .006, Z * .062)), b3 = lump3(X * .19, y * .02, Z * .19), gully = w * (24 * b0 * smooth(s, 12, 34) + 15 * (b1 * b1 - .35) + 6 * (b2 - .5) + 2 * b3) * (1 - .4 * up); ao = clamp(1.04 - (gully - w * 20 * b0) * .024, .6, 1.14);
    const e = Math.max(s - gully, 2 + s * .1), k = (e + rim.r) / rim.q, sh = valeFloor(VALE.x + rim.c * k, VALE.z + rim.s * k); y += (sh * (1 + .34 * lump3(X * .013, 11, Z * .013) * smooth(s, 14, 44)) - y) * w;
    const t = y + lump3((x - VALE_WAS) * .02, 4, z * .02) * 14; y += w * smooth(y, 4, 24) * (3.1 * Math.sin(t * .2) + .9 * Math.sin(t * .62 + 1) + .9 * lump3((x - VALE_WAS) * .3, y * .12, z * .3));
    const far = smooth(s, 40, 210), jag = rid(lump3((x - VALE_WAS) * .0105, 2, z * .0105)) ** 2 * 105 + rid(lump3((x - VALE_WAS) * .026, 5, z * .026)) ** 2 * 46 + rid(lump3((x - VALE_WAS) * .07, 9, z * .07)) * 15 + lump3((x - VALE_WAS) * .2, 3, z * .2) * 5; y += far * Math.min(1, w * 3) * (jag - 34) * (.5 + .5 * rough);
  }
  if (x > -470) y = valeFloor(x, z) + (y - valeFloor(x, z)) * valeFoot(x);
  if (x > -556) { const [gap] = gorgeAt(x, z); if (gap < 40) { const h = valeFloor(x, z); y = h + (y - h) * smooth(gap, 26, 40); } }      // the gorge has a finer skin of its own
  return out.set(x, y, z, ao);
}
const VALE_ROWS = (() => { const r = [-330, -240, -170, -112, -84, -62, -46, -36, -28, -22, -17, -13, -10, -7.5, -5.5, -4, -2.7, -1.6, -.7, 0, .8, 1.8, 3, 4.4]; let s = 5.6; while (s < 60) { r.push(s); s += 1.25; } while (s < 90) { r.push(s); s += 2; } while (s < 132) { r.push(s); s += 3.2; } while (s < 190) { r.push(s); s += 5.5; } while (s < 335) { r.push(s); s += 10; } return r; })();
// The middle of the gorge at x, without corners.
const gorgeZ = x => { const u = clamp((-318 - x) / 236 * 150, 0, 150), k = Math.min(149, Math.floor(u)), p = i => GORGE[clamp(i, 0, 150)][1], t = u - k; return .5 * (2 * p(k) + (p(k + 1) - p(k - 1)) * t + (2 * p(k - 1) - 5 * p(k) + 4 * p(k + 1) - p(k + 2)) * t * t + (3 * p(k) - p(k - 1) - 3 * p(k + 1) + p(k + 2)) * t * t * t); };
function* growValeLand() {
  // The map picture first: height, how much grass grows, how near a path is.
  const { x: x0, z: z0, size, n } = VMAP, data = valeMap.image.data, half = THREE.DataUtils.toHalfFloat, step = size / n, track = new Float32Array(n * n);
  for (const w of [...VALE_WAYS, GORGE]) for (const [px, pz] of w) { const i = (px - x0) / step, j = (pz - z0) / step; for (let b = Math.floor(j) - 3; b <= j + 4; b++) for (let a = Math.floor(i) - 3; a <= i + 4; a++) { const g = Math.hypot(a + .5 - i, b + .5 - j) * step, k = a + b * n; if (k >= 0 && k < n * n) track[k] = Math.max(track[k], 1 - smooth(g, .1, 1.9)); } }
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const x = x0 + (i + .5) * step, z = z0 + (j + .5) * step, s = valeShore(x, z), k = i + j * n; if (s > 150) { data[k * 4] = half(160); continue; }
    const h = valeFloor(x, z), land = s > 0 || h > .3; let green = 0;
    if (land && (s > 0 ? valeMild(x, z) > .5 && s < 112 : true)) { const slope = Math.hypot(valeFloor(x + .6, z) - h, valeFloor(x, z + .6) - h) / .6; green = smooth(h, .9, 1.7) * (1 - smooth(slope, 1.6, 2.1)) * (1 - smooth(track[k], .16, .4)) * (1 - .52 * smooth(Math.hypot((x - VALE.ledge.x + 6) * .7, (z - VALE.ledge.z) * .6), 13, 5)); for (const [a, b, r] of vale.bare) green *= smooth(Math.hypot(x - a, z - b), r, r + .8); }
    data[k * 4] = half(h); data[k * 4 + 1] = half(green); data[k * 4 + 2] = half(track[k]); data[k * 4 + 3] = half(s);
  } if (j % 6 === 0) yield; }
  valeMap.needsUpdate = true;
  // One great ring of land, laid out along the shore, in eighteen pieces.
  const N = 900, S = VALE_ROWS.length, pos = new Float32Array(N * S * 3), lot = new Float32Array(N * S * 3), v = new THREE.Vector4();
  for (let i = 0; i < N; i++) { const a = i / N * TURN, rim = valeRim(a); for (let j = 0; j < S; j++) { valeDrawn(a, VALE_ROWS[j], rim, v); const k = (i * S + j) * 3; pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z; lot[k] = a * 420; lot[k + 1] = VALE_ROWS[j]; lot[k + 2] = v.w; } if (i % 5 === 0) yield; }
  const nor = new Float32Array(N * S * 3), P = (i, j, c) => pos[(((i + N) % N) * S + clamp(j, 0, S - 1)) * 3 + c];
  for (let i = 0; i < N; i++) { for (let j = 0; j < S; j++) { const u = [0, 1, 2].map(c => P(i + 1, j, c) - P(i - 1, j, c)), w = [0, 1, 2].map(c => P(i, j + 1, c) - P(i, j - 1, c)), q = [u[2] * w[1] - u[1] * w[2], u[0] * w[2] - u[2] * w[0], u[1] * w[0] - u[0] * w[1]], l = -Math.hypot(...q), k = (i * S + j) * 3; nor[k] = q[0] / l; nor[k + 1] = q[1] / l; nor[k + 2] = q[2] / l; if (nor[k + 1] < 0) { nor[k] *= -1; nor[k + 1] *= -1; nor[k + 2] *= -1; } } if (i % 30 === 0) yield; }
  const W = 50;
  for (let c = 0; c < N / W; c++) {
    const g = new THREE.BufferGeometry(), idx = [], cut = (src, last) => { const out = new Float32Array((W + 1) * S * 3); for (let i = 0; i <= W; i++) { const from = ((c * W + i) % N) * S * 3; out.set(src.subarray(from, from + S * 3), i * S * 3); } if (last && c === N / W - 1) for (let j = 0; j < S; j++) out[(W * S + j) * 3] = TURN * 420; return out; };
    g.setAttribute('position', new THREE.BufferAttribute(cut(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cut(nor), 3)); g.setAttribute('lot', new THREE.BufferAttribute(cut(lot, true), 3));
    for (let i = 0; i < W; i++) for (let j = 0; j < S - 1; j++) { const a = i * S + j, b = a + S; for (const t of (i + j) % 2 ? [[a, b, a + 1], [b, b + 1, a + 1]] : [[a, b, b + 1], [a, b + 1, a + 1]]) if (!t.every(q => { const p = g.attributes.position, x = p.getX(q); return x > -546 && x < -319 && Math.abs(p.getZ(q) - gorgeZ(x)) < 32; })) idx.push(...t); }      // no coarse rock where the gorge has its own
    g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, valeGround); m.receiveShadow = true; m.renderOrder = 8; (c < 3 || c > 14 ? vale.east : vale.root).add(m); yield;
  }
  // The gorge: a strip along the way, fine enough to walk on, its walls broken into ledges.
  {
    const half = [1.2, 2.6, 4, 5.2, 6.4, 7.6, 8.8, 10, 11.2, 12.5, 13.8, 15.2, 16.8, 18.5, 20.5, 22.5, 25, 28, 31.5, 35, 39], side = [...half.map(v => -v).reverse(), 0, ...half], M = side.length, n = 210, ps = [], lots = [], idx = [];
    for (let i = 0; i <= n; i++) { const u = i / n * 146, k = Math.floor(u), a = GORGE[k], b = GORGE[k + 1], t = u - k, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); side.forEach((o, j) => { const x = a[0] + dx * t, z = a[1] + dz * t + o, g = gorgeAt(x, z)[0], h = valeFloor(x, z), w = smooth(g, 6, 13) * valeFoot(x) * smooth(x, -552, -535); let y = h + w * (2.6 * lump3(x * .11, h * .05, z * .11) + 1.1 * lump3(x * .4, h * .2, z * .4) + 1.3 * Math.sin(h * .55 + lump3(x * .05, 2, z * .05) * 5)); if (Math.abs(o) > 33) y -= (Math.abs(o) > 37 ? 14 : 2) * smooth(-x, 332, 350); ps.push(x, y, z); lots.push(i * 1.2, 90, clamp(1.02 - .3 * w * (1 - smooth(h - a[2], 2, 40)), .6, 1.1)); }); if (i % 30 === 0) yield; }
    for (let i = 0; i < n; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; for (const [q, w, e] of [[a, b, a + 1], [b, b + 1, a + 1]]) if ((ps[w * 3] - ps[q * 3]) * (ps[e * 3 + 2] - ps[q * 3 + 2]) - (ps[w * 3 + 2] - ps[q * 3 + 2]) * (ps[e * 3] - ps[q * 3]) < 0) idx.push(q, w, e); }      // on the inside of a bend the strip folds over itself: leave the fold out
    const make = f => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('lot', new THREE.Float32BufferAttribute(lots, 3)); g.setIndex(f ? idx.map((_, i) => idx[i - i % 3 + 2 - i % 3]) : idx); g.computeVertexNormals(); return g; }; let g = make(false); if (g.attributes.normal.getY((M - 1) / 2) < 0) g = make(true);
    const m = new THREE.Mesh(g, valeGround); m.receiveShadow = true; m.renderOrder = 7; vale.east.add(m); yield;
    // Level ground under the seam between the two lands, a hand's breadth below both.
    { const q = [], l = [], n2 = [], id = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 60; j++) { q.push(-338 + i * 6, -.12, -336 + j * 10); l.push(j * 10, 90, 1); n2.push(0, 1, 0); if (i < 8 && j < 60) { const a = i * 61 + j; id.push(a, a + 1, a + 61, a + 1, a + 62, a + 61); } }
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(n2, 3)); f.setAttribute('lot', new THREE.Float32BufferAttribute(l, 3)); f.setIndex(id); const seam = new THREE.Mesh(f, valeGround); seam.receiveShadow = true; seam.renderOrder = 9; vale.east.add(seam); }
    const rp = [], ru = [], rn = [], ri = [], G = [[-298, -36, 0], [-303, -36, 0], [-308, -36, 0], [-313, -36, 0], ...Array.from({ length: 581 }, (_, i) => { const x = GORGE[0][0] - i * .393; return [x, gorgeZ(x)]; })], T = G.length - 2; for (let i = 0; i <= T; i++) { const a = G[i], b = G[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), w = .85 * (1 + .1 * Math.sin(a[0] * .9) + .07 * Math.sin(a[0] * 2.1)); for (const e of [-1, 0, 1]) { const x = a[0] + dz / l * w * e, z = a[1] - dx / l * w * e; rp.push(x, (x < -318 ? valeFloor(x, z) : 0) + .045, z); ru.push(x * .022, (z + e) * .03); rn.push(0, 1, 0); } if (i < T) for (const e of [0, 1]) { const q = i * 3 + e; ri.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } }
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); t.setAttribute('normal', new THREE.Float32BufferAttribute(rn, 3)); t.setIndex(ri); const path = new THREE.Mesh(t, townMaterials.dirt); path.receiveShadow = true; path.renderOrder = 6; vale.east.add(path); yield;
  }
  // The islands: small worn rocks standing up out of the deep.
  for (const [ix, iz, r] of VALE.isles) {
    const A = 72, rows = [0, .2, .4, .56, .7, .8, .88, .94, .98, 1.01, 1.06, 1.13, 1.24, 1.4, 1.7], ps = [], lots = [], idx = [];
    for (let i = 0; i <= A; i++) for (const f of rows) { const a = i / A * TURN, R = r * (1 + .12 * Math.sin(4 * a + ix)) * f, x = ix + Math.cos(a) * R, z = iz + Math.sin(a) * R, y = valeFloor(x, z); ps.push(x, f ? y : valeFloor(ix, iz), z); lots.push(a * r + ix, 20, 1); }
    for (let i = 0; i < A; i++) for (let j = 0; j < rows.length - 1; j++) { const a = i * rows.length + j, b = a + rows.length; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('lot', new THREE.Float32BufferAttribute(lots, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(5) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, valeGround); m.receiveShadow = true; m.renderOrder = 7; vale.root.add(m); yield;
  }
}

// ----- The lake from above -----
const valeWater = new THREE.ShaderMaterial({
  transparent: true, uniforms: { ...valeLook, uTime: wind, uFog: { value: new THREE.Vector2(100, 1500) }, uLight: daylight, ...skyLook, uSunny: { value: 1 } },
  vertexShader: 'varying vec3 vSpot; void main(){ vSpot = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime, uSunny, stars; uniform vec2 uFog; uniform vec3 uLight, top, haze, sun, glow, moon; varying vec3 vSpot;
    ${VALE_GLSL}
    void main(){
      vec3 P = vSpot, V = cameraPosition - P; float away = length(V); V /= away; vec4 land = landAt(P.xz); float deep = max(-land.r, 0.0);
      vec2 a = texture2D(uSoft, P.xz * .021 + uTime * vec2(.006, .004)).rg, b = texture2D(uSoft, P.xz * .087 - uTime * vec2(.011, -.008)).gr; vec2 c = texture2D(uGrain, P.xz * .31 + uTime * vec2(.02, .013)).rg;
      vec2 wave = (a - .5) * .10 + (b - .5) * .11 * smoothstep(420.0, 30.0, away) + (c - .5) * .10 * smoothstep(60.0, 4.0, away); vec3 N = normalize(vec3(wave.x, 1.0, wave.y));
      float cloud = cloudShade(P.xz); vec3 light = uLight * mix(cloud, 1.0, .25) * mix(1.0, .5, stars);
      vec3 body = mix(${inkOf(0x63bfb2)}, ${inkOf(0x2f9fae)}, smoothstep(.2, 4.5, deep)); body = mix(body, ${inkOf(0x1a7189)}, smoothstep(5.0, 50.0, deep)); body = mix(body, ${inkOf(0x0d4860)}, smoothstep(70.0, 170.0, deep)); body = mix(body, ${inkOf(0x062b40)}, smoothstep(180.0, 350.0, deep));
      body *= light * (.86 + .28 * a.r);
      float face = max(dot(N, V), 0.0), fres = .03 + .97 * pow(1.0 - face, 5.0); fres = min(fres, .78);
      vec3 R = reflect(-V, N); R.y = abs(R.y);
      vec3 skyc = mix(haze, top, smoothstep(0.0, .6, R.y));
      // The mountains stand upside down in it: how high they reach in the direction of the reflection.
      vec2 way = normalize(R.xz + 1e-5), m = P.xz - vec2(${VALE.x.toFixed(1)}, ${VALE.z.toFixed(1)}); float along = dot(m, way), reach = -along + sqrt(max(along * along - dot(m, m) + 180625.0, 0.0)); vec2 hit = (m + way * reach) / 425.0;
      float mild = smoothstep(-.15, .55, hit.x * .976 + hit.y * .218), rise1 = R.y / max(length(R.xz), .05) * reach, crest = mix(205.0, 120.0, mild) + (texture2D(uSoft, hit * .9).r - .5) * 150.0;
      vec3 hills = mix(${inkOf(0x6e767a)}, ${inkOf(0x55703c)}, mild) * (.7 + .6 * texture2D(uSoft, vec2(hit.x + hit.y, rise1 * .006)).g) * uLight; skyc = mix(skyc, mix(hills, haze, .3), smoothstep(crest + 50.0, crest - 50.0, rise1));
      vec3 col = mix(body, skyc, fres);
      float s = max(dot(R, sun), 0.0), grid = exp2(floor(log2(max(away, 8.0) * .009))); vec2 fleck = floor(P.xz / grid); float spark = fract(sin(dot(fleck, vec2(127.1, 311.7))) * 43758.5453); spark = pow(.5 + .5 * sin(spark * 700.0 + uTime * (2.0 + 5.0 * fract(spark * 31.0))), 3.0) * (.4 + .6 * fract(spark * 97.0));      // flecks of light, much the same size however far off
      col += glow * uSunny * cloud * (pow(s, 60.0) * .5 + pow(s, 9.0) * step(.62, spark) * 1.5);
      float lane = max(dot(normalize(R.xz + 1e-5), normalize(sun.xz + 1e-5)), 0.0); col += glow * uSunny * cloud * pow(lane, 42.0) * smoothstep(.5, .85, spark) * .55 * smoothstep(.0, .25, R.y);
      if (stars > .01) { float road = max(dot(normalize(R.xz + 1e-5), normalize(moon.xz)), 0.0); col += vec3(.62, .72, .95) * stars * (pow(road, 60.0) * smoothstep(.34, .6, spark) * .8 + pow(road, 14.0) * smoothstep(.55, .75, spark) * .25) * smoothstep(.0, .2, R.y); float q = max(dot(R, moon), 0.0); col += vec3(.62, .72, .95) * stars * (pow(q, 220.0) * .9 + pow(q, 24.0) * step(.5, spark) * .55 + pow(q, 6.0) * .035); vec2 cell = floor(P.xz * .55 + wave * 14.0); float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453); col += vec3(.6, .7, .95) * stars * step(.9925, h) * fres * 1.7 * (.6 + .4 * sin(uTime * 2.0 + h * 900.0)) * step(crest, rise1 + 60.0); }
      // A thin line of foam that comes and goes at the edge.
      float lap = deep - .10 - .06 * sin(uTime * .8 + a.r * 14.0); float foam = (1.0 - smoothstep(.0, .13, abs(lap))) * step(.4, c.r) * smoothstep(160.0, 40.0, away); col = mix(col, vec3(.85, .92, .92) * light, foam * .6);
      float alpha = max(1.0 - exp(-deep * .42 / clamp(abs(V.y) * 1.6, .25, 1.0)) * .93, fres);      // looking along the water you look through more of it alpha = max(alpha, foam * .6);
      col = mix(col, haze, smoothstep(uFog.x, uFog.y, away)); gl_FragColor = vec4(col, alpha);
      #include <colorspace_fragment>
    }`
});
function growValeWater() {
  const N = 216, rows = [1.6, 0, -2, -5, -10, -18, -30, -48, -72, -100, -140, -190, -250, -320], pos = [], idx = [];
  for (let i = 0; i < N; i++) { const rim = valeRim(i / N * TURN); for (const s of rows) { const d = Math.max(0, (s + rim.r) / rim.q); pos.push(VALE.x + rim.c * d, 0, VALE.z + rim.s * d); } }
  const S = rows.length, mid = N * S; pos.push(VALE.x, 0, VALE.z);
  for (let i = 0; i < N; i++) { const n = (i + 1) % N; for (let j = 0; j < S - 1; j++) idx.push(i * S + j, i * S + j + 1, n * S + j, n * S + j, i * S + j + 1, n * S + j + 1); idx.push(i * S + S - 1, mid, n * S + S - 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); valeWater.side = THREE.DoubleSide;
  const m = new THREE.Mesh(g, valeWater); m.renderOrder = 20; vale.root.add(m); vale.water = m;
}

// Where things stand, known before anything is built.
const valeHut = valeAt(38.6, 8.2);
[vale.cauldron.x, vale.cauldron.z] = valeAt(35.4, 5.6); [vale.jetty.x, vale.jetty.z] = valeAt(32.6, -11); [vale.stone.x, vale.stone.z] = [VALE.isles[0][0] + .5, VALE.isles[0][1]];
{ const [x, z] = valeAt(32.6, 1.2), l = Math.hypot(vale.jetty.x - x, vale.jetty.z - z); vale.deck = { x, z, y: .62, s: (vale.jetty.x - x) / l, c: (vale.jetty.z - z) / l, long: 14 }; }
vale.bare.push([...valeHut, 3.6], [vale.cauldron.x, vale.cauldron.z, 1.8], [vale.stone.x, vale.stone.z, 1.6], [valeGate.x - 1, valeGate.z, 3.2]);

// ----- What grows and stands there -----
const valeLamps = [], valeFires = [], vTurn = new THREE.Matrix4();
const valeStand = (x, z) => { const j = vale.deck; if (j) { const u = (x - j.x) * j.s + (z - j.z) * j.c, v = (x - j.x) * j.c - (z - j.z) * j.s; if (Math.abs(v) < .85 && u > -1.2 && u < j.long) return Math.max(j.y, valeFloor(x, z)); } return valeFloor(x, z); };      // like valeFloor, but the planks of the jetty count
const valeSlope = (x, z) => Math.hypot(valeFloor(x + .7, z) - valeFloor(x - .7, z), valeFloor(x, z + .7) - valeFloor(x, z - .7)) / 1.4;
function* growValeThings() {
  const add = (g, mat = valePlain, shadow = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; vale.root.add(m); return m; };
  // The mouth of the pass, a lantern beside it, and a sign for whoever goes down.
  const wood = [], iron = [], glow = [], lantern = (x, y, z) => { iron.push(paint(new THREE.BoxGeometry(.17, .03, .17).translate(x, y - .14, z), 0x2a2827), paint(new THREE.ConeGeometry(.14, .12, 4).rotateY(.785).translate(x, y + .19, z), 0x2a2827)); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) iron.push(paint(new THREE.BoxGeometry(.02, .28, .02).translate(x + a * .07, y, z + b * .07), 0x2a2827)); glow.push(paint(new THREE.SphereGeometry(.045, 6, 5).scale(1, 1.7, 1).translate(x, y - .02, z), 0xffd070)); valeLamps.push({ at: V(x, y, z), power: 4.6, far: 9 }); };
  { const x = valeGate.x - 2.6, z = valeGate.z + 3.4, y = valeFloor(x, z); wood.push(paint(new THREE.CylinderGeometry(.055, .07, 2.3, 6).translate(x, y + 1.05, z), 0x4c3422), paint(new THREE.BoxGeometry(.06, .06, .5).translate(x, y + 2.05, z - .2), 0x4c3422)); lantern(x, y + 1.75, z - .4); valeSolid(x, z, .14); }
  { const x = -549.6, z = -24.4, y = valeFloor(x, z); vale.root.add(signpost(x, z, y, 'To the water', Math.PI * .86)); valeSolid(x, z, .14); }
  yield;

  // ----- Trees: dark spruces in stands, more of them the higher you go; a few old ones bent or dead -----
  const stand = [], cells = new Map(), free = (x, z, gap) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const t of cells.get((Math.floor(x / 5) + i) * 1000 + Math.floor(z / 5) + k) || []) if (Math.hypot(t.x - x, t.z - z) < gap) return false; return true; };
  const tree = (x, z, y, size, lean = 0, kind = 0) => { const t = { x, y, z, s: size, kind, m: matrix(V(x, y, z), rand() * 6.3, V(size * .8, size * between(1.28, 1.62), size * .8), lean, lean * .6), c: new THREE.Color(between(.72, .95), between(.78, .98), between(.74, .9)) }; stand.push(t); const id = Math.floor(x / 5) * 1000 + Math.floor(z / 5); (cells.get(id) || cells.set(id, []).get(id)).push(t); if (kind < 2) valeSolid(x, z, .3 * size, 6); };
  const L = VALE.ledge, clear = (x, z, y) => { const out = L.x + 4 - x; return out > 0 && Math.abs(z - L.z - 2) < 9 + out * .95 && y > 41 - out * .62 - 9; };      // nothing may stand in the first view of the lake
  for (const [x, z, s, l] of [[-557.5, -44.5, 1.35, .03], [-553.5, -49, 1.15, 0], [-560.5, -50.5, 1.05, -.04], [-551, -9.5, 1.25, .02], [-547, -5, 1.05, 0], [-545, -44, .9, 0]]) tree(x, z, valeFloor(x, z) - .25, s, l);
  for (let i = 0; i < 12500; i++) {
    const deg = between(-68, 98), s = 5 + rand() ** .8 * 118, [x, z] = valeAt(deg, s); if (valeMild(x, z) < .55) continue;
    const grove = Math.sin((x - VALE_WAS) * .055 + 1.2) * Math.cos(z * .049 - .7) + .6 * Math.sin((x - VALE_WAS) * .021 - z * .033 + 2), high = smooth(s, 56, 82), y = valeFloor(x, z); if (y < 1.5 || rand() > (grove > .42 ? .85 : .035) + high * .8) continue;
    if (valeSlope(x, z) > 2.7 || onVale(x, z, 2.5) || x > -556 && gorgeAt(x, z)[0] < 9 || vale.bare.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] + 2) || Math.hypot(x - valeGate.x, z - valeGate.z) < 9 || clear(x, z, y) || !free(x, z, 3.1 - high * .6)) continue;
    const old = rand() < .035 && s < 70; tree(x, z, y - .3, between(.62, 1.3) * (old ? .9 : 1), old ? between(-.3, .3) : between(-.03, .03), old ? 1 : 0); if (i % 300 === 0) yield;
  }
  // Out on the cliffs they hang on wherever there is a ledge.
  const spot = new THREE.Vector4(), next = new THREE.Vector4();
  for (let i = 0; i < 7000; i++) {
    const a = between(70, 300) * Math.PI / 180, s = between(4, 96), rim = valeRim(a); valeDrawn(a, s, rim, spot); valeDrawn(a, s + 1.6, rim, next); const climb = (next.y - spot.y) / 1.6; if (climb > 1.25 || climb < -.8 || valeMild(spot.x, spot.z) > .55 || spot.y > 170 || rand() > .7 || !free(spot.x, spot.z, 2.2)) continue;
    tree(spot.x, spot.z, spot.y - .3, between(.4, .95), 0, 2); if (i % 200 === 0) yield;
  }
  VALE.isles.forEach(([ix, iz, r], n) => { for (let i = 0, put = 0; i < 40 && put < [13, 8, 9, 6, 7, 5, 6, 4][n]; i++) { const a = rand() * TURN, q = Math.sqrt(rand()) * r * .74, x = ix + Math.cos(a) * q, z = iz + Math.sin(a) * q; if (n === 0 && q < 5 || !free(x, z, 2.6)) continue; put++; tree(x, z, valeFloor(x, z) - .25, between(.5, .92), between(-.12, .12), rand() < .2 ? 1 : 0); } });
  yield;
  // Three shapes: as in the old land close by, its plainer form further off, and a handful of ragged cones beyond.
  const leafless = g => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) if (k !== 'aFade') o.setAttribute(k, g.attributes[k]); if (g.index) o.setIndex(g.index); return o; };
  const cone = merge([0, 1, 2, 3].map(i => { const r = 1.75 - i * .4, g = new THREE.ConeGeometry(r, 2.5 - i * .12, 6, 1, true), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const f = k % 2 ? 1.16 : .66; p.setXYZ(k, p.getX(k) * f, p.getY(k) - (k % 2 ? .3 : 0), p.getZ(k) * f); } g.computeVertexNormals(); return paint(g.rotateY(i * .8).translate(0, 1.85 + i * 1.32, 0), (x, y) => new THREE.Color(0x12241a).lerp(new THREE.Color(0x33513a), clamp((y - i * 1.32) / 2.6 + Math.hypot(x) * .1, 0, 1))); }).concat(paint(new THREE.CylinderGeometry(.1, .2, 1.4, 3, 1, true).translate(0, .4, 0), 0x3a2a1c)));
  const pineK = forest[3], bare = (() => {              // a dead one: a bent grey trunk with broken boughs
    const parts = [], P = [[0, -.3, 0], [.12, 1.5, .02], [.42, 2.9, .1], [.95, 4.1, .12], [1.35, 5.2, -.05]]; for (let i = 0; i < 4; i++) parts.push(limb(V(...P[i]), V(...P[i + 1]), .25 - i * .055, .19 - i * .05, 7));
    for (let i = 0; i < 17; i++) { const t = .9 + i * .19, k = Math.min(3, Math.floor(t * .88)), f = t * .88 - k, b = V(...P[k]).lerp(V(...P[k + 1]), clamp(f, 0, 1)), a = i * 2.4, l = between(.5, 1.7) * (1.1 - i * .035), m = b.clone().add(V(Math.cos(a) * l * .6, between(-.05, .2), Math.sin(a) * l * .6)); parts.push(limb(b, m, .055, .035, 5), limb(m, m.clone().add(V(Math.cos(a + .5) * l * .5, between(-.3, .15), Math.sin(a + .5) * l * .5)), .035, .01, 4)); }
    return paint(merge(parts), (x, y) => new THREE.Color(0x7d766a).multiplyScalar(.7 + .3 * Math.sin(x * 9 + y * 3) ** 2 + y * .02));
  })();
  const sets = [[pineK.near, 12], [pineK.plain, 90], [[[cone, valeLit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), true]], stand.length], [[[bare, valePlain]], stand.length]].map(([parts, cap], k) => {
    const m = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16).setUsage(THREE.DynamicDrawUsage), c = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    return { cap, m, c, n: 0, meshes: parts.map(([g, mat, tinted]) => { const o = new THREE.InstancedMesh(leafless(g), mat, 0); o.instanceMatrix = m; if (tinted) o.instanceColor = c; o.frustumCulled = false; o.castShadow = k === 0 || k === 3; o.receiveShadow = k < 2; o.renderOrder = k ? 5 : 2; vale.root.add(o); return o; }) };
  });
  vale.trees = { stand, sets, x: 1e9, z: 0 }; yield;

  // ----- Boulders, on the slopes and along the shore -----
  const lumpy = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .3 * lump3(x * 1.7 + 3, y * 1.7, z * 1.7) - (y > .5 ? (y - .5) * .5 : 0); p.setXYZ(i, x * f, y * f * .8, z * f); } g.computeVertexNormals(); return g; };
  const stones = []; for (let i = 0; i < 900 && stones.length < 260; i++) { const deg = between(-72, 100), s = rand() < .55 ? between(-3.5, 6) : between(6, 90), [x, z] = valeAt(deg, s); if (onVale(x, z, 1.9) || clear(x, z, valeFloor(x, z) + 3) && s > 40 || vale.bare.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] + 1) || valeMild(x, z) < .4) continue; const r = .22 + rand() ** 3 * 1.7; stones.push(matrix(V(x, valeFloor(x, z) + r * .12, z), rand() * 6, V(r * between(.8, 1.35), r * between(.6, 1), r), between(-.3, .3))); if (r > .45) valeSolid(x, z, r * .85, r * .9); }
  for (const [ix, iz, r] of VALE.isles) for (let i = 0; i < 13; i++) { const a = rand() * TURN, q = r * between(.82, 1.12), x = ix + Math.cos(a) * q, z = iz + Math.sin(a) * q, R = between(.4, 1.5); stones.push(matrix(V(x, valeFloor(x, z) + .05, z), rand() * 6, V(R, R * between(.6, 1.1), R * between(.7, 1.2)), between(-.4, .4))); valeSolid(x, z, R * .7, R * .7); }
  const rocks = new THREE.InstancedMesh(lumpy(new THREE.IcosahedronGeometry(1, 2)), valeLit(new THREE.MeshLambertMaterial({ map: caveRockTex, flatShading: true })), stones.length); stones.forEach((m, i) => { rocks.setMatrixAt(i, m); rocks.setColorAt(i, new THREE.Color(0xb4b2aa).multiplyScalar(between(.75, 1.05))); }); rocks.frustumCulled = false; rocks.castShadow = rocks.receiveShadow = true; rocks.renderOrder = 4; vale.root.add(rocks); yield;

  growValeHut(wood, iron, glow, lantern); yield;
  growValeStone(); yield;
  add(merge(wood)); add(merge(iron)); const lights = add(merge(glow), new THREE.MeshBasicMaterial({ vertexColors: true }), false); lights.receiveShadow = false;
  growValeFalls(); yield; growValeSky(); growValeGrass(); yield;
}
const valePlain = valeLit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));

// ----- The fisherman's place -----
function growValeHut(wood, iron, glow, lantern) {
  const [hx, hz] = valeHut, turn = Math.atan2(VALE.x - hx, VALE.z - hz), floor = 1.35, H = new THREE.Matrix4().makeRotationY(turn).setPosition(hx, floor, hz), plank = (w, h, d, x, y, z, tone, ry = 0, rz = 0, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), new THREE.Color(tone).multiplyScalar(between(.78, 1.12))), put = g => wood.push(g.applyMatrix4(H));
  // Stone footing, upright boards gone silver with weather, a steep thatch weighted with nets and stones.
  for (let i = 0; i < 46; i++) { const e = i % 4, t = between(-1, 1), y = between(-1.3, -.12); put(paint(new THREE.DodecahedronGeometry(between(.24, .4)).scale(1.2, .75, 1), new THREE.Color(0x85837b).multiplyScalar(between(.7, 1.1))).translate(e < 2 ? t * 2.4 : (e === 2 ? -2.35 : 2.35), y, e < 2 ? (e ? 1.8 : -1.8) : t * 1.75)); }
  put(plank(4.7, .12, 3.7, 0, -.02, 0, 0x6e5a40)); const board = (x, z, h, ry) => put(plank(.27, h, .06, x, h / 2, z, rand() < .3 ? 0x8a7c68 : 0x74644e, ry, between(-.012, .012)));
  for (let x = -2.2; x <= 2.21; x += .275) { board(x, -1.75, 2.1, 0); if (Math.abs(x + .7) > .5) board(x, 1.75, 2.1, 0); else put(plank(.27, .28, .06, x, 1.97, 1.75, 0x74644e)); }
  for (let z = -1.62; z <= 1.63; z += .27) for (const s of [-1, 1]) board(s * 2.24, z, 2.1 + (1.78 - Math.abs(z)) * 1.05, Math.PI / 2);
  for (const [x, z] of [[-2.25, -1.78], [2.25, -1.78], [-2.25, 1.78], [2.25, 1.78]]) put(plank(.17, 2.25, .17, x, 1.1, z, 0x4d3a28));
  for (const s of [-1, 1]) for (let r = 0; r < 7; r++) for (let x = -2.55; x < 2.6; x += .3) { const u = r / 7; put(paint(new THREE.BoxGeometry(.33, .13, .5).rotateX(s * .82).translate(x + between(-.03, .03), 3.98 - u * 2.05 + between(-.02, .03), s * (.14 + u * 2.05)), new THREE.Color([0xb29a5e, 0x9c8752, 0xc2ab6c, 0x877848][Math.floor(rand() * 4)]).multiplyScalar(between(.8, 1.05)))); }
  put(plank(5.3, .17, .3, 0, 4.08, 0, 0x6d5c3a)); put(paint(new THREE.CylinderGeometry(.24, .3, 1.5, 7).translate(1.5, 4.0, -.7), 0x6f6c66));
  for (let i = 0; i < 4; i++) put(plank(.24, 1.72, .05, -1.05 + i * .235, .9, 1.70, 0x5d4a33)); for (const y of [.4, 1.4]) iron.push(paint(new THREE.BoxGeometry(.9, .06, .02), 0x201d1b).translate(-.7, y, 1.74).applyMatrix4(H)); for (let i = 0; i < 3; i++) put(plank(1.3 + i * .1, .16, .34, -.7, -.22 - i * .2, 2.05 + i * .32, 0x6a573e));
  glow.push(paint(new THREE.PlaneGeometry(.62, .5), 0xd98b34).translate(1.1, 1.3, 1.79).applyMatrix4(H)); for (const [w, h, x, y] of [[.74, .06, 1.1, 1.58], [.74, .06, 1.1, 1.02], [.05, .6, .76, 1.3], [.05, .6, 1.44, 1.3], [.04, .52, 1.1, 1.3], [.64, .035, 1.1, 1.3]]) put(plank(w, h, .06, x, y, 1.81, 0x4d3a28));
  { const p = V(.05, 1.86, 2.05).applyMatrix4(H); lantern(p.x, p.y, p.z); put(plank(.05, .05, .4, .05, 2.1, 1.93, 0x4d3a28)); }
  vale.boxes.push({ x: hx, z: hz, c: Math.cos(turn), s: Math.sin(turn), w: 2.4, d: 1.9, top: 5 });
  // Drying racks with split fish, and a net hung out.
  const [rx, rz] = valeAt(47, 6.2), R = new THREE.Matrix4().makeRotationY(turn + .5).setPosition(rx, valeFloor(rx, rz), rz), at = g => wood.push(g.applyMatrix4(R));
  for (const x of [-1.4, 1.4]) for (const s of [-1, 1]) at(plank(.07, 2.1, .07, x, .95, s * .32, 0x5b4933, 0, 0, -s * .3)); at(plank(3.2, .06, .06, 0, 1.8, 0, 0x5b4933)); at(plank(3.2, .05, .05, 0, 1.2, .2, 0x5b4933));
  for (let i = 0; i < 9; i++) at(paint(new THREE.ConeGeometry(.09, .5, 4).scale(1, 1, .3).rotateY(between(-.4, .4)).translate(-1.25 + i * .31, 1.5, 0), i % 2 ? 0xa8a294 : 0x8d8c86)); valeSolid(rx, rz, .9, 2);
  // The cauldron, on three legs over a fire that is never quite out.
  const c = vale.cauldron, cy = valeFloor(c.x, c.z), pot = new THREE.LatheGeometry([[0, .32], [.3, .36], [.5, .56], [.56, .8], [.5, 1.02], [.47, 1.08], [.57, 1.14], [.55, 1.17], [.44, 1.1], [.44, .98]].map(q => new THREE.Vector2(...q)), 14); iron.push(paint(pot.translate(c.x, cy, c.z), (x, y) => new THREE.Color(0x2c2a2b).multiplyScalar(.7 + (y - cy) * .7)));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; iron.push(paint(new THREE.CylinderGeometry(.035, .03, .62, 5).rotateZ(Math.cos(a) * .2).rotateX(-Math.sin(a) * .2).translate(c.x + Math.cos(a) * .42, cy + .3, c.z + Math.sin(a) * .42), 0x201d1c)); const s = a + 1; wood.push(paint(new THREE.CylinderGeometry(.06, .07, .75, 6).rotateX(1.45).rotateY(s).translate(c.x + Math.cos(s) * .18, cy + .1, c.z + Math.sin(s) * .18), 0x33241a)); }
  for (let i = 0; i < 11; i++) { const a = i / 11 * TURN; wood.push(paint(new THREE.DodecahedronGeometry(between(.13, .2)).scale(1, .7, 1).translate(c.x + Math.cos(a) * .82, cy + .05, c.z + Math.sin(a) * .82), 0x77746c)); }
  const brew = new THREE.Mesh(new THREE.CircleGeometry(.45, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2f8f86 })); brew.position.set(c.x, cy + 1.03, c.z); vale.root.add(brew); vale.brew = brew;
  const flame = new THREE.Mesh(merge([[0, 0, 1], [.16, .1, .7], [-.13, .14, .8], [.05, -.17, .75]].flatMap(([x, z, s]) => [paint(new THREE.ConeGeometry(.1 * s, .42 * s, 6).translate(x, .21 * s, z), 0xff7a1c), paint(new THREE.ConeGeometry(.055 * s, .26 * s, 6).translate(x, .14 * s, z + .03), 0xffe08a)])), torchFlameVale); flame.position.set(c.x, cy + .08, c.z); vale.root.add(flame); valeFires.push(flame); valeLamps.push({ at: V(c.x, cy + .55, c.z), power: 5, far: 9, fire: true }); valeSolid(c.x, c.z, .62, 1.2);
  // The jetty, and a boat made fast to it.
  const j = vale.deck, J = new THREE.Matrix4().makeRotationY(Math.atan2(j.s, j.c)).setPosition(j.x, j.y, j.z), on = g => wood.push(g.applyMatrix4(J));
  for (let z = -1.1; z < j.long; z += .3) on(plank(1.62 + between(-.08, .08), .06, .27, between(-.03, .03), -.03, z, rand() < .3 ? 0x8d8170 : 0x7a6c57, between(-.02, .02))); for (const x of [-.6, .6]) on(plank(.12, .14, j.long + 1, x, -.13, j.long / 2 - .5, 0x54432f));
  for (let z = 1; z < j.long; z += 2.7) for (const x of [-.8, .8]) on(paint(new THREE.CylinderGeometry(.085, .1, 5 + between(0, .5), 6).rotateZ(between(-.04, .04)).translate(x, -2.05 + between(0, .25), z), 0x4a3b2b));
  { const p = V(.8, 1.35, j.long - .2).applyMatrix4(J); on(plank(.1, 1.7, .1, .8, .8, j.long - .2, 0x4a3b2b)); on(plank(.05, .05, .35, .8, 1.6, j.long - .05, 0x4a3b2b)); lantern(p.x + j.s * .12, p.y + .06, p.z + j.c * .12); }
  const hull = [], T = 13, U = 8, pos = [], idx = [], col = [], tone = new THREE.Color();
  for (let i = 0; i <= T; i++) for (let k = 0; k <= U; k++) { const t = i / T * 2 - 1, b = Math.max(.02, 1 - Math.abs(t) ** 2.6) ** .7, a = (k / U - .5) * Math.PI; pos.push(Math.sin(a) * .66 * b * (1 - .1 * (t < 0 ? -t : 0)), -.18 + (1 - Math.cos(a)) * .5 + t * t * .24, t * 1.95); tone.set(k === 0 || k === U ? 0x5b7a78 : k % 2 ? 0x7d684b : 0x6b5840); col.push(tone.r, tone.g, tone.b); if (i < T && k < U) { const q = i * (U + 1) + k; idx.push(q, q + 1, q + U + 1, q + 1, q + U + 2, q + U + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const shell = g.toNonIndexed(); shell.computeVertexNormals(); shell.deleteAttribute('uv'); hull.push(shell);
  for (const z of [-1, .1, 1.1]) hull.push(plank(1.12, .05, .26, 0, .16, z, 0x86724f)); for (const s of [-1, 1]) hull.push(paint(new THREE.CylinderGeometry(.022, .022, 2.3, 5).rotateX(Math.PI / 2 - .06).translate(s * .22, .25, .1), 0x9a8660), plank(.13, .02, .5, s * .22, .19, 1.35, 0x9a8660)); for (const h of hull) h.deleteAttribute('uv');
  const boat = new THREE.Mesh(merge(hull), valePlain); boat.castShadow = boat.receiveShadow = true; const b = V(1.75, 0, 8.6).applyMatrix4(J); boat.position.set(b.x, .05, b.z); boat.rotation.y = Math.atan2(j.s, j.c) + .12; vale.root.add(boat); vale.boat = boat; valeSolid(b.x, b.z, .8, .7);
}
const torchFlameVale = new THREE.MeshBasicMaterial({ vertexColors: true });

// ----- The standing stone on the largest island -----
function growValeStone() {
  const { x, z } = vale.stone, y = valeFloor(x, z), g = new THREE.BoxGeometry(1.25, 3.7, .62, 6, 14, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let X = p.getX(i), Y = p.getY(i) + 1.85, Z = p.getZ(i); const t = Math.max(0, Y / 3.7), w = 1 - .34 * t ** 2.2; X = X * w + .14 * t; Z *= w; const n = lump3(X * 1.3 + 5, Y * 1.1, Z * 1.3 + (Z > 0 ? 3 : 9)); X += n * .07; Z += Math.abs(Z) > .2 && Math.abs(X) < .5 ? n * .015 : n * .05; Y += t > .95 ? X * .32 + n * .1 : 0; p.setXYZ(i, X, Y - .25, Z); }
  g.computeVertexNormals(); const s = new THREE.Mesh(g, valeLit(new THREE.MeshLambertMaterial({ map: caveRockTex, color: 0x9b9c98, flatShading: true }))); s.castShadow = s.receiveShadow = true;
  // Runes cut down the face that looks at the pass: a spiral, a fish, a sun going down through waves.
  const c = document.createElement('canvas'); c.width = 64; c.height = 192; const q = c.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 3; q.lineCap = 'square'; const draw = (...a) => { q.beginPath(); a.forEach(([u, v], i) => i ? q.lineTo(u, v) : q.moveTo(u, v)); q.stroke(); };
  draw(...Array.from({ length: 40 }, (_, i) => { const t = i / 39; return [32 + Math.cos(t * 14) * t * 17, 30 + Math.sin(t * 14) * t * 17]; })); let k = 77; const R = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const u = 13 + i * 15, v = 60 + r * 21; draw([u, v], [u, v + 14]); if (R() < .7) draw([u, v + 2], [u + 7, v + 7]); if (R() < .6) draw([u, v + 9], [u + 7, v + (R() < .5 ? 4 : 14)]); if (R() < .3) draw([u - 4, v + 4], [u + 4, v]); }
  for (let i = 0; i < 3; i++) draw(...Array.from({ length: 12 }, (_, n) => [10 + n * 4, 156 + i * 10 + Math.sin(n * 1.2 + i) * 3])); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter;
  const runes = new THREE.Mesh(new THREE.PlaneGeometry(.86, 2.6), new THREE.MeshBasicMaterial({ map: t, color: 0x6fe8dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); runes.position.set(.04, 1.75, .345); runes.rotation.x = -.035; vale.runes = runes;
  const root = new THREE.Group(); root.add(s, runes); root.position.set(x, y, z); root.rotation.set(.03, Math.atan2(VALE.ledge.x - x, VALE.ledge.z - z), -.045); vale.root.add(root); valeSolid(x, z, .62, 3.6); valeLamps.push({ at: V(x + Math.sin(root.rotation.y) * .9, y + 1.7, z + Math.cos(root.rotation.y) * .9), power: 2.6, far: 7, cold: true });
  const ring = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TURN + .2, X = x + Math.cos(a) * 2.9, Z = z + Math.sin(a) * 2.9, h = between(.35, .8); const o = new THREE.DodecahedronGeometry(.36).scale(1, h * 1.8, .8).rotateY(a); ring.push(paint(o.translate(X, valeFloor(X, Z) + h * .3, Z), new THREE.Color(0x8b8c88).multiplyScalar(between(.8, 1.05)))); valeSolid(X, Z, .3, .7); } const m = new THREE.Mesh(merge(ring), valePlain); m.castShadow = m.receiveShadow = true; vale.root.add(m);
}

// ----- Waterfalls: white ribbons down the cliffs, and the spray where they land -----
const VALE_FALLS = [[138, 5, 150], [156, 3, 120], [171, 9, 190], [203, 4.4, 165], [221, 2.6, 120], [237, 7, 180], [262, 3.6, 125]];      // degrees, width, how high up it starts
const valeSpray = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: wind, uHigh: { value: 360 }, uLight: daylight, haze: skyLook.haze, uFog: valeWater.uniforms.uFog },
  vertexShader: 'attribute vec4 seed; uniform float uTime, uHigh; uniform vec2 uFog; varying float vA, vF; void main(){ float t = fract(uTime * (.05 + seed.x * .05) + seed.y); vec3 p = position + vec3((seed.z - .5) * 6.0 * (1.0 + t), t * (4.0 + seed.w * 5.0), (seed.w - .5) * 6.0 * (1.0 + t)); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; vF = smoothstep(uFog.x, uFog.y, -v.z); vA = sin(t * 3.1416) * .17; gl_PointSize = min(uHigh * .6, uHigh * (4.0 + t * 6.0) / -v.z); }',
  fragmentShader: 'uniform vec3 uLight, haze; varying float vA, vF; void main(){ float a = smoothstep(.5, .05, length(gl_PointCoord - .5)) * vA; gl_FragColor = vec4(mix(vec3(.86, .92, .96) * uLight, haze, vF), a);\n#include <colorspace_fragment>\n}' });
const valeFallMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...valeLook, uTime: wind, uLight: daylight, haze: skyLook.haze, uFog: valeWater.uniforms.uFog },
  vertexShader: 'varying vec2 vUv; varying vec3 vSpot; void main(){ vUv = uv; vSpot = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime; uniform vec3 uLight, haze; uniform vec2 uFog; varying vec2 vUv; varying vec3 vSpot; ${VALE_GLSL}
    void main(){ float a = texture2D(uGrain, vec2(vUv.x * .11, vUv.y * .010 + uTime * .16)).b, b = texture2D(uGrain, vec2(vUv.x * .31 + .3, vUv.y * .026 + uTime * .31)).g, e = 1.0 - pow(abs(vUv.x * 2.0 - 1.0), 2.2);
      float d = smoothstep(.30, .62, a * .6 + b * .5) * e; d = floor(d * 5.0 + .5) / 5.0; vec3 c = mix(vec3(.58, .70, .76), vec3(.95, .98, 1.0), d) * uLight; gl_FragColor = vec4(mix(c, haze, smoothstep(uFog.x, uFog.y, distance(cameraPosition, vSpot))), clamp(d * .95 + e * .22, 0.0, .96));
      #include <colorspace_fragment>
    }` });
// The same spray made small is the steam over the cauldron.
const valeSteam = valeSpray.clone(); valeSteam.uniforms = valeSpray.uniforms; valeSteam.vertexShader = valeSpray.vertexShader.replace(/\* 6\.0 \*/g, '* .45 *').replace('(4.0 + seed.w * 5.0)', '(1.4 + seed.w)').replace('.05 + seed.x * .05', '.2 + seed.x * .15').replace('(4.0 + t * 6.0)', '(.3 + t * .9)').replace('* .17', '* .22');
function growValeFalls() {
  { const { x, z } = vale.cauldron, y = valeFloor(x, z) + 1.1, at = [], s = []; for (let i = 0; i < 14; i++) { at.push(x, y, z); s.push(rand(), rand(), rand(), rand()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 4)); const m = new THREE.Points(g, valeSteam); m.frustumCulled = false; m.renderOrder = 23; vale.root.add(m); }
  const pos = [], uv = [], idx = [], spray = [], seeds = [], v = new THREE.Vector4();
  for (const [deg, wide, high] of VALE_FALLS) {
    // Follow the drawn rock down from the brim; falling water goes out over every ledge, never back in under it.
    let a = 0, least = Infinity; for (let o = -7; o <= 7; o++) { const b = (deg + o) * Math.PI / 180, r = valeRim(b); let top = 0, pocket = Math.abs(o) * .6; for (let s = 2; s < 90; s += 2) { valeDrawn(b, s, r, v); if (top > high) break; top = Math.max(top, v.y); pocket += (top - v.y); } if (pocket < least) { least = pocket; a = b; } }      // where no spur of rock stands in front of it
    const rim = valeRim(a), line = []; for (let s = 90; s > .4; s -= .7) { valeDrawn(a, s, rim, v); if (!line.length && v.y > high) continue; line.push([s, v.y]); } if (!line.length) continue;
    let low = Infinity, front = Infinity; const path = []; for (const [s, y] of line) { if (y > low) continue; low = y; front = Math.min(front, s); path.push([front - 1.6, y + .4]); }
    for (let i = path.length - 1; i > 0; i--) { const [s1, y1] = path[i], [s0, y0] = path[i - 1], n = Math.floor(Math.hypot(s0 - s1, y0 - y1) / 2.5); path.splice(i, 0, ...Array.from({ length: Math.max(0, n - 1) }, (_, k) => [s0 + (s1 - s0) * (k + 1) / n, y0 + (y1 - y0) * (k + 1) / n])); }      // close enough together that no rock comes through between
    const beside = [-.75, -.35, 0, .35, .75].map(f => [a + f * wide / 200, valeRim(a + f * wide / 200)]); for (const q of path) for (let k = 0; k < 40; k++) { let over = false; for (const [b, e] of beside) for (const ds of [0, .9]) { valeDrawn(b, q[0] + ds, e, v); if (v.y > q[1]) over = true; } if (!over) break; q[0] -= .6; } for (let i = 1; i < path.length; i++) path[i][0] = Math.min(path[i][0], path[i - 1][0]); path.push([path[path.length - 1][0] - 1, -.3]);
    let run = 0; const from = pos.length / 3; path.forEach(([s, y], i) => { if (i) run += Math.hypot(s - path[i - 1][0], y - path[i - 1][1]); const w = wide * (.5 + .7 * i / path.length) * (1 + .12 * Math.sin(i * 1.7)), d = (s + rim.r) / rim.q; for (const e of [-1, 1]) { pos.push(VALE.x + rim.c * d - rim.s * w * e / 2, y, VALE.z + rim.s * d + rim.c * w * e / 2); uv.push(e > 0 ? 1 : 0, run); } if (i) { const q = from + i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
    const f = path[path.length - 1], d = (f[0] - 1 + rim.r) / rim.q; for (let i = 0; i < 16; i++) { spray.push(VALE.x + rim.c * d, 0, VALE.z + rim.s * d); seeds.push(rand(), rand(), rand(), rand()); } valeLamps.falls ||= []; valeLamps.falls.push([VALE.x + rim.c * d, VALE.z + rim.s * d, wide]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, valeFallMat); m.renderOrder = 22; vale.root.add(m);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(spray, 3)); q.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 4)); const fog = new THREE.Points(q, valeSpray); fog.frustumCulled = false; fog.renderOrder = 23; vale.root.add(fog);
}

// ----- Big white clouds over the peaks -----
const valeClouds = new THREE.Mesh(new THREE.SphereGeometry(1600, 32, 10, 0, TURN, 0, Math.PI / 2 - .02), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...valeLook, ...skyLook, uLight: daylight, uDark: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top, haze, sun, glow, moon, uLight; uniform float stars, uDark; varying vec3 d; ${VALE_GLSL}
    float puff(vec2 p) { return texture2D(uSoft, p).r * .62 + texture2D(uSoft, p * 3.1 + .37).g * .27 + texture2D(uGrain, p * 7.0).g * .11; }
    void main(){ vec3 n = normalize(d); vec2 p = n.xz / (n.y + .16) * .21 + uCloud.xy * .00016; float low = smoothstep(.02, .12, n.y);
      float bank = texture2D(uSoft, p * .37 + .11).r, c = puff(p), edge = mix(.57, .43, bank), a = smoothstep(edge, edge + .055, c); if (a < .01) discard;
      vec2 to = normalize(sun.xz + 1e-4) * .022; float thick = smoothstep(edge, edge + .22, puff(p + to)) * .6 + smoothstep(edge, edge + .3, c) * .4; thick = floor(thick * 6.0 + .5) / 6.0;
      vec3 lit = mix(vec3(1.05), glow * .55 + .45, .5) * uLight, shade = mix(haze, top, .35) * .92; vec3 col = mix(lit, shade, thick * .72); col = mix(col, mix(haze, vec3(.10, .13, .22), .5), uDark);
      gl_FragColor = vec4(mix(haze, col, .35 + .65 * low), a * mix(1.0, .55, uDark) * smoothstep(.0, .06, n.y) * (1.0 - .45 * uDark));
      #include <colorspace_fragment>
    }` }));
function growValeSky() { valeClouds.frustumCulled = false; valeClouds.renderOrder = 61; vale.root.add(valeClouds); }

// ----- Long grass round whoever walks there -----
// The same few squares of blades are laid again and again on a grid that goes along with the player; the picture of the
// land tells each blade how high the ground is under it, and whether any grass grows there at all.
const valeTall = material => {
  const m = material.clone(), old = material.onBeforeCompile; m.userData = { ...material.userData };
  m.onBeforeCompile = s => { old(s); s.uniforms.uVale = { value: valeMap }; s.vertexShader = `uniform sampler2D uVale;\n` + s.vertexShader.replace('vec4 world = modelMatrix * instanceMatrix * vec4(transformed * up, 1.0);', `vec4 lie = texture2D(uVale, (foot.xz - vec2(${VMAP.x.toFixed(1)}, ${VMAP.z.toFixed(1)})) / ${VMAP.size.toFixed(1)}); up *= smoothstep(.25, .75, lie.g + (fract(foot.x * 7.3 + foot.z * 3.1) - .5) * .4); if (lie.g < .02) up = 0.0;
      vec4 world = modelMatrix * instanceMatrix * vec4(transformed * up, 1.0); world.y += lie.r;`); };
  m.customProgramCacheKey = () => material.customProgramCacheKey() + 'vale'; return m;
};
function growValeGrass() {
  const d = new THREE.Object3D(), c = new THREE.Color(), kit = ([geo, mat], n, per, spread, lo, hi, tones) => { const m = new THREE.InstancedMesh(geo, mat, n); let x, z; const list = []; for (let i = 0; i < n; i++) { if (i % per === 0) { x = between(-4, 4); z = between(-4, 4); } list.push([x + between(-spread, spread), z + between(-spread, spread)]); } list.sort(() => rand() - .5); list.forEach(([a, b], i) => { d.position.set(a, 0, b); d.rotation.set(between(-.22, .22), rand() * 6.3, between(-.22, .22)); const s = between(lo, hi); d.scale.set(s, s, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.setRGB(...tones[Math.floor(rand() * tones.length)])); }); return m; };
  const blade = [tileKit.grass[0], valeTall(tileKit.grass[1])], bloom = tileKit.flowers.map(([g, m]) => [g, valeTall(m)]);
  const kits = [0, 1, 2].map(i => kit(blade, 1500, 12, .24, .55, 1.45, [[1.05, 1, .8], [1.25, 1.1, .75], [.85, .95, .9], [1.75, 1.3, .8], [1.05, 1.08, .8]])), flowers = bloom.map((b, i) => kit(b, [52, 30, 26, 60, 22][i], 5, .7, .8, 1.35, [[1, 1, 1]])), G = 11;
  vale.grass = { tiles: [], x: 1e9, z: 0 };
  for (let i = 0; i < G * G; i++) for (const kind of [0, 1]) { const m = new THREE.InstancedMesh(kits[0].geometry, kits[0].material, 0); m.receiveShadow = true; m.layers.set(1); m.boundingSphere = new THREE.Sphere(V(0, 0, 0), 9.5); m.visible = false; vale.root.add(m); vale.grass.tiles.push({ m, i: i % G, k: Math.floor(i / G), kind, kits: kind ? flowers : kits }); }
}
function updateValeGrass(p) {
  const t = vale.grass, cx = Math.floor(p.x / 8), cz = Math.floor(p.z / 8), look = grassLook.value, G = 11; if (cx !== t.x || cz !== t.z) {
    t.x = cx; t.z = cz;
    for (const q of t.tiles) {                         // each square of the grid keeps its place in the land until the player has gone past it
      const gx = cx - 5 + (((q.i - cx + 5) % G) + G) % G, gz = cz - 5 + (((q.k - cz + 5) % G) + G) % G; if (q.gx === gx && q.gz === gz) continue; q.gx = gx; q.gz = gz;
      const x = gx * 8 + 4, z = gz * 8 + 4, h = Math.abs(Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)), from = q.kits[h % q.kits.length], m = q.m; let grows = 0; for (const [a, b] of [[0, 0], [-3.5, -3.5], [3.5, 3.5], [3.5, -3.5], [-3.5, 3.5]]) { const y = valeFloor(x + a, z + b), s = valeShore(x + a, z + b); if (y > .9 && (s < 0 || s < 112 && valeMild(x + a, z + b) > .5)) grows++; }
      q.grows = grows > 0 && (!q.kind || h % 7 < 4); m.geometry = from.geometry; m.material = from.material; m.instanceMatrix = from.instanceMatrix; m.instanceColor = from.instanceColor; q.total = from.count = from.instanceMatrix.count; m.position.set(x, 0, z); m.rotation.y = (h >> 4 & 3) * Math.PI / 2; m.userData.total = q.total; m.boundingSphere.center.y = valeFloor(x, z);
    }
  }
  for (const q of t.tiles) { const d = Math.max(0, Math.hypot(q.gx * 8 + 4 - p.x, q.gz * 8 + 4 - p.z) - 5.7); q.m.visible = q.grows && d < look.y; if (!q.m.visible) continue; q.m.count = Math.ceil(q.total * Math.min(1, look.x * 1.1 * (1 - .8 * smooth(d, 8, 30)))); const whole = q.m.geometry.userData.whole || q.m.geometry; if (whole.userData.thin) q.m.geometry = d > (whole.userData.away || 8) ? whole.userData.thin : whole; q.m.renderOrder = 1 + Math.floor(d / 5); }
}
function updateValeTrees() {
  const T = vale.trees, c = camera.position, e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, X = -e[8] / l, Z = -e[10] / l; if (Math.abs(c.x - T.x) + Math.abs(c.z - T.z) < 3 && X * T.lx + Z * T.lz > .995 && Math.abs(e[9] - T.ly) < .05 && camera.aspect === T.wide && camera.fov === T.fov) return; T.x = c.x; T.z = c.z; T.lx = X; T.lz = Z; T.ly = e[9]; T.wide = camera.aspect; T.fov = camera.fov;
  // Trees well outside the picture are left out; looking steeply up or down, all of them count.
  const half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect / Math.max(.2, l - .35)) + .2, least = l < .6 || half > 3 ? -2 : Math.cos(half); for (const s of T.sets) s.n = 0;
  for (const t of T.stand) { const d = Math.hypot(t.x - c.x, t.z - c.z); if (d > 30 && (t.x - c.x) * X + (t.z - c.z) * Z < least * d) continue; const s = T.sets[t.kind === 1 ? 3 : t.kind === 2 ? 2 : d < 18 && T.sets[0].n < T.sets[0].cap ? 0 : d < 46 && T.sets[1].n < T.sets[1].cap ? 1 : 2]; t.m.toArray(s.m.array, s.n * 16); s.c.array[s.n * 3] = t.c.r; s.c.array[s.n * 3 + 1] = t.c.g; s.c.array[s.n * 3 + 2] = t.c.b; s.n++; }
  for (const s of T.sets) { for (const o of s.meshes) { o.count = s.n; o.visible = s.n > 0; } s.m.needsUpdate = s.c.needsUpdate = true; }
}

// ----- Building it all, a little at a time -----
function* raiseVale() { yield* growValeLand(); growValeWater(); yield; yield* growValeThings(); }
function growVale(ms) {
  if (vale.built) return; if (!vale.work) { scene.add(vale.root, vale.east); vale.work = raiseVale(); }
  const end = performance.now() + ms; do { const was = seed; seed = vale.seed ||= 8128; const step = vale.work.next(); vale.seed = seed; seed = was; if (step.done) { vale.built = true; vale.work = null; } } while (!vale.built && performance.now() < end);
}

// ----- Standing, walking and bumping into things -----
const VALE_STEEP = 1.95;
function keepInVale(x, z, m) {                         // the bowl's edge: nobody, and no camera, goes over the mountains
  const s = valeShore(x, z), most = 116 - m; if (s <= most) return [x, z];
  if (x > -556) { const [g, , X, Z] = gorgeAt(x, z), room = 5.5 + 12 * smooth(-x, 330, 360) - m; if (g <= room) return [x, z]; if (g < 40) return [X + (x - X) * room / g, Z + (z - Z) * room / g]; }
  const dx = x - VALE.x, dz = z - VALE.z, d = Math.hypot(dx, dz), q = Math.hypot(dx, dz * 1.12) / d, k = (d - (s - most) / q) / d; return [VALE.x + dx * k, VALE.z + dz * k];
}
function valeCollide(a) {
  a.house = null; a.onStep = false; a.swim = false; a.wet = 0; [a.x, a.z] = keepInVale(a.x, a.z, .6);
  const w = a.valeWas ||= { x: a.x, z: a.z }; let dx = a.x - w.x, dz = a.z - w.z; const step = Math.hypot(dx, dz);
  if (step > 1e-5 && step < 3 && !a.dive) {
    // Steps are measured along the ground, so a slope takes its time; and what is too steep cannot be climbed.
    const h = valeFloor(w.x, w.z), g = (valeFloor(a.x, a.z) - h) / step, k = 1 / Math.hypot(1, g * (g > 0 ? 1.1 : .8)); dx *= k; dz *= k;
    const X = w.x + dx, Z = w.z + dz, gx = (valeFloor(X + .3, Z) - valeFloor(X - .3, Z)) / .6, gz = (valeFloor(X, Z + .3) - valeFloor(X, Z - .3)) / .6, slope = Math.hypot(gx, gz), up = (dx * gx + dz * gz) / (slope || 1);
    if (slope > (valeShore(X, Z) < 0 ? 3.4 : VALE_STEEP) && up > 0) { dx -= gx / slope * up; dz -= gz / slope * up; }
    a.x = w.x + dx; a.z = w.z + dz;
  }
  valeThings(a);
  if (typeof deep === 'undefined' && !a.dive && valeStand(a.x, a.z) < -1.12 && valeStand(w.x, w.z) >= valeStand(a.x, a.z)) { a.x = w.x; a.z = w.z; }      // until there are divers
  w.x = a.x; w.z = a.z; if (!a.dive) a.base = valeStand(a.x, a.z);
}
function valeThings(a) {
  const cell = vale.grid?.get(Math.floor(a.x / 8) * 1000 + Math.floor(a.z / 8)), low = (a.base || 0) + a.y;
  if (cell) for (const [x, z, r, top] of cell) { const d = Math.hypot(a.x - x, a.z - z), min = r + .22; if (d < min && d > .001 && low < top) { a.x = x + (a.x - x) / d * min; a.z = z + (a.z - z) / d * min; } }
  for (const b of vale.boxes) { const X = (a.x - b.x) * b.c - (a.z - b.z) * b.s, Z = (a.x - b.x) * b.s + (a.z - b.z) * b.c, w = b.w + .25, d = b.d + .25; if (Math.abs(X) >= w || Math.abs(Z) >= d || low > b.top) continue; let p = X, q = Z; if (w - Math.abs(X) < d - Math.abs(Z)) p = Math.sign(X) * w; else q = Math.sign(Z) * d; a.x = b.x + p * b.c + q * b.s; a.z = b.z - p * b.s + q * b.c; }
}
function valeSolid(x, z, r, high = 9) {
  const s = [x, z, r, valeFloor(x, z) + high]; vale.solids.push(s); vale.grid ||= new Map();
  for (let i = Math.floor((x - r - .6) / 8); i <= Math.floor((x + r + .6) / 8); i++) for (let k = Math.floor((z - r - .6) / 8); k <= Math.floor((z + r + .6) / 8); k++) { const id = i * 1000 + k; (vale.grid.get(id) || vale.grid.set(id, []).get(id)).push(s); }
}
const valeWall = q => valeFloor(q.x, q.z) + .4 > q.y || q.y < .25 && !mine.dive;      // for the camera

// ----- The way in and the way out -----
function valeTravel(a, into) {                         // puts somebody on the other side of the pass
  const to = into ? VALE.ledge : { x: PASS.x + 3.4, z: PASS.z, y: 0, turn: Math.PI / 2 };
  Object.assign(a, { x: to.x, z: to.z, base: to.y, y: 0, vy: 0, kx: 0, kz: 0, speed: 0, lift: 0, fly: false, swim: false, wet: 0, dive: false, fall: null, spring: null, tower: null, house: null, cave: false, valeWas: null, heading: to.turn }); if (into) a.base = valeFloor(a.x, a.z);
  if (a !== mine) return; heading = to.turn; yaw = to.turn + Math.PI; pitch = into ? .34 : .16; view.base = a.base; if (into) growVale(1e9);
}
function valePass() {                                    // where the gorge opens: the lake, for the first time
  const a = mine, out = inVale(a) && a.x < VALE.ledge.x + 7 && !a.dive; if (!inVale(a)) vale.told = false; if (!out || vale.told || !vale.built) return;
  vale.told = true; banner('The Vale', 'Still water, and no end to it'); if (!vale.met) { vale.met = true; vale.sight = 1; vale.gaze = 0; }
}
// ----- The way to it through the old land: drawn only when somebody is near enough to see it -----
const valeWay = new THREE.Group();
{
  scene.add(valeWay); 
  const pos = [], uv = [], nor = [], idx = [], P = new THREE.CatmullRomCurve3(PASS.way.map(([x, z]) => V(x, 0, z))), N = 130, at = V(0, 0, 0), to = V(0, 0, 0);
  for (let i = 0; i <= N; i++) { P.getPoint(i / N, at); P.getTangent(i / N, to); const w = .78 * (1 + .2 * Math.sin(i * 1.3) + .12 * Math.sin(i * .47)); for (const e of [-1, 0, 1]) { pos.push(at.x + to.z * w * e, .012, at.z - to.x * w * e); uv.push(at.x * .022, (at.z + e) * .03); nor.push(0, 1, 0); } if (i < N) for (const e of [0, 1]) { const a = i * 3 + e; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, townMaterials.dirt); m.receiveShadow = true; valeWay.add(m);
}
// A signpost: a board cut to a point, the words burnt into it.
function signpost(x, z, y, words, turn) {
  const root = new THREE.Group(), wood = []; wood.push(paint(new THREE.CylinderGeometry(.06, .075, 2.5, 6).translate(0, 1.15, 0), 0x5b4128), paint(new THREE.ConeGeometry(.1, .16, 6).translate(0, 2.46, 0), 0x6e5033));
  const plank = new THREE.Shape([[-.62, -.15], [.5, -.16], [.74, 0], [.5, .15], [-.6, .16], [-.56, .02]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(plank, { depth: .05, bevelEnabled: false }); wood.push(paint(g.translate(.12, 2.0, .05), 0xb08c5c));
  const pole = new THREE.Mesh(merge(wood), new THREE.MeshLambertMaterial({ vertexColors: true })), c = document.createElement('canvas'); c.width = 256; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .275).translate(.1, 1.995, .106), new THREE.MeshLambertMaterial({ map: t, transparent: true })), back = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .275).rotateY(Math.PI).translate(.1, 1.995, .044), face.material); pole.castShadow = true;
  const write = () => { const q = c.getContext('2d'); q.clearRect(0, 0, 256, 64); q.font = '40px "Fell", Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#22140a'; q.fillText(words, 128, 34); t.needsUpdate = true; }; write(); document.fonts?.load('40px "Fell"').then(write, () => {});
  root.add(pole, face, back); root.position.set(x, y, z); root.rotation.y = turn; return root;
}
for (const [x, z, words] of [[-174.6, -35.2, 'The Vale'], [-291.5, -32.6, 'The Pass']]) { valeWay.add(signpost(x, z, 0, words, Math.PI)); solids.push([x, z, .15]); }
// The first sight of it: from out over the edge, then gently back to whoever is standing there.
const valeEye = V(0, 0, 0), valeAim = V(0, 0, 0);
function valeView(look, dt) {
  if (!vale.sight) { if (vale.wide) { vale.wide = false; camera.fov = 55; camera.updateProjectionMatrix(); } return; }
  if (!inVale(mine)) { vale.sight = 0; return; }
  vale.gaze += dt; if (vale.gaze > 4.2 || mine.speed > 1 && vale.gaze > 1.6) vale.sight = Math.max(0, vale.sight - dt / 2.6);
  const k = smooth(vale.sight, 0, 1), L = VALE.ledge, g = Math.min(vale.gaze, 8); valeEye.set(L.x - 5 - g * .35, L.y + 14 - g * .45, L.z + 7 - g * .5); valeAim.set(-860, 14, -62 - g * 1.5); camera.position.lerp(valeEye, k); look.lerp(valeAim, k);
  camera.fov = 55 + 11 * k; camera.updateProjectionMatrix(); vale.wide = true;
}
// Only one land is in the picture. Called at the start and the end of draw().
for (const o of scene.children) if (!o.isLight && o !== sky && o !== sun.target) vale.old.push(o);
const valeRuin = V(0, 0, 0);
function valeDraw(begin) {
  if (!vale.shown) return;
  if (begin) { vale.hid.length = 0; for (const list of [vale.old, doomsday.looks]) for (const o of list) if (o.visible) { o.visible = false; vale.hid.push(o); } valeRuin.x = ruinLook.x; ruinLook.x = 0; }
  else { for (const o of vale.hid) o.visible = true; ruinLook.x = valeRuin.x; }
}
const valeFar = { near: 0, far: 0 };
function updateVale(dt, time) {
  { const p = player.position; valeWay.visible = p.x > HALFWAY && Math.hypot(Math.max(p.x + 172, 0), p.z + 37) < scene.fog.far + 12; }
  valePass(); const here = vale.here = mine.x < HALFWAY, under = typeof deep !== 'undefined' && deep.under; vale.east.visible = !under && !mine.cave && (player.position.x < -170 || day.view > .02);
  if (!vale.built) { if (here) growVale(1e9); else if (!menu) { const gap = Math.hypot(mine.x - PASS.x, mine.z - PASS.z); vale.idle += dt; if (inVale(mine)) growVale(9); else if (gap < 110) growVale(4); else if (vale.idle > 45) growVale(1); } }
  const was = vale.shown; vale.shown = here && !nukeCamera(); if (was !== vale.shown) { camera.far = vale.shown ? 1700 : 900; camera.updateProjectionMatrix(); } if (was && !vale.shown) { valeQuiet(); for (const l of candleLights) l.color.set(0xff9a3c); } vale.root.visible = vale.shown && !under; if (!vale.shown) return;
  // Great distances: the haze stands much further off than in the old land.
  const f = scene.fog; if (doomsday.ruined) valeClear(); const k = smooth(f.far, 74, 125); const open = smooth(-mine.x, -HALFWAY, 525); f.near += (50 + 140 * k - f.near) * open; f.far += (820 + 1500 * k - f.far) * open; valeWater.uniforms.uFog.value.set(f.near, f.far); setReach();
  sunAt.y *= 1 - .34 * open; hemi.intensity *= 1 + (.12 + .5 * day.dark) * open; sun.intensity *= 1 + .8 * day.dark * open;                // in here the light comes in lower, along the lake, and finds the cliffs
  valeSound(dt, time); valeLamplight(time); updateValeTrees(); updateValeGrass(player.position); valeClouds.position.set(camera.position.x, camera.position.y - 60, camera.position.z); valeClouds.material.uniforms.uDark.value = day.dark; valeSpray.uniforms.uHigh.value = worldTarget.height;
  vale.boat.position.y = .05 + Math.sin(time * 1.1) * .035; vale.boat.rotation.z = Math.sin(time * .9) * .035; vale.boat.rotation.x = Math.sin(time * .7 + 1) * .02; vale.brew.material.color.setRGB(.05, .3, .27).multiplyScalar(1 + .25 * Math.sin(time * 3)); vale.runes.material.color.setRGB(.13, .8, .72).multiplyScalar((.35 + .9 * day.dark) * (.8 + .2 * Math.sin(time * 1.3)));
  for (const f of valeFires) f.scale.set(1, 1 + .22 * Math.sin(time * 13) + .12 * Math.sin(time * 29), 1);
  valeLook.uCloud.value.set(time * 2.1, time * .8, .5 * smooth(sun.intensity, .3, 2) * (1 - day.dark)); valeWater.uniforms.uSunny.value = smooth(sun.intensity, .2, 1.8);
}
function valeLamplight(time) {                         // the same three lights as everywhere: torches first, then whatever burns close by
  const p = player.position, torches = [mine, ...friends].filter(a => a.torchUp > .05 && !a.dead && inVale(a) && Math.hypot(a.x - p.x, a.z - p.z) < 26).slice(0, 2); for (const l of valeLamps) l.gap = Math.hypot(l.at.x - p.x, l.at.y - p.y, l.at.z - p.z); valeLamps.sort((a, b) => a.gap - b.gap);
  candleLights.forEach((light, i) => {
    const a = torches[i], l = valeLamps[i - torches.length], beat = 1 + Math.sin(time * 13 + i) * .05 + Math.sin(time * 29) * .04; light.color.set(l && !a && l.cold ? 0x6fe8dc : 0xff9a3c);
    if (a) { light.position.copy(torchLight(a)); light.distance = 23; light.decay = .72; light.intensity = a.torchUp * (4 + 3.6 * day.dark) * beat; } else if (l && l.gap < 40) { light.position.copy(l.at); light.distance = l.far; light.decay = 1.5; light.intensity = l.power * beat * Math.min(1.6, day.lamp) * (l.cold ? day.dark : 1); } else light.intensity = 0;
  });
}
// Wind, the lap of the lake and the falls, from the clips there are, at other speeds.
const valeLoops = { gale: ['wind', .62, 0], lap: ['stroke2', .5, 0], falls: ['falls', .8, 0] };
function valeSound(dt, time) {
  if (!sound.ctx || !sound.on) return; const p = player.position, s = valeShore(p.x, p.z), high = smooth(p.y, 4, 45), under = typeof deep !== 'undefined' && deep.under;
  for (const n in valeLoops) { const [clip, rate] = valeLoops[n], id = 'vale' + n; if (n !== 'lap' && !sound.loops[id] && sound.clips[clip]) sound.loops[id] = play(clip, 0, rate, true); }
  const near = Math.max(0, ...valeLamps.falls.map(([x, z, w]) => (1 - Math.hypot(x - p.x, z - p.z) / (130 + w * 25)) * (.6 + w * .1))), set = (id, v) => { const l = sound.loops[id]; if (l) l.gain.gain.setTargetAtTime((under ? 0 : v) * l.level, sound.ctx.currentTime, .5); };
  set('valegale', (.06 + .16 * high) * (1 + .5 * Math.sin(time * .31) * Math.sin(time * .13 + 1))); set('valefalls', .03 + near ** 2 * .7);
  vale.lap = (vale.lap ?? 1) - dt; if (vale.lap < 0) { vale.lap = 2.2 + Math.random() * 2.4; if (!under) play('stroke2', .13 * smooth(s, 26, 1) , .42 + Math.random() * .14); }
  if (!mine.dive && p.y < -.12 && mine.speed > .4) { vale.wade = (vale.wade || 0) + mine.speed * dt; if (vale.wade > 1.1) { vale.wade = 0; play('stroke2', .16, 1 + Math.random() * .2); burst(V(p.x, .05, p.z), tmpColor.setRGB(.8, .88, .92).multiply(daylight.value).getHex(), 5, 1.3); } }
}
function valeQuiet() { for (const id of ['valegale', 'valefalls']) { const l = sound.loops[id]; if (l) l.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, .3); } }
function valeClear() { const was = doomsday.ruined; doomsday.ruined = false; try { updateDay(0); } finally { doomsday.ruined = was; } }      // the smoke of the old land does not come over the mountains

// ----- The page of the map that shows the vale -----
const VMAPK = 1.9, valeMapX = x => MAP.w / 2 + (x - VALE.x) * VMAPK + 18, valeMapY = z => MAP.h / 2 + (z + 62) * VMAPK + 40;
function drawValePage({ g, line, pen, shape, words, R, w, h }) {
  const at = (deg, s) => { const [x, z] = valeAt(deg, s); return [valeMapX(x), valeMapY(z)]; }, ring = s => Array.from({ length: 181 }, (_, i) => at(i * 2, s)), cx = valeMapX(VALE.x), cy = valeMapY(VALE.z);
  // Meadows, then the lake, darker toward the pit.
  shape(Array.from({ length: 81 }, (_, i) => at(-60 + i * 2, 6)).concat(Array.from({ length: 81 }, (_, i) => at(100 - i * 2, 88))), 'rgba(140,146,70,.34)');
  shape(ring(0), 'rgba(82,128,130,.6)'); shape(ring(-26), 'rgba(48,96,108,.26)'); shape(ring(-70), 'rgba(34,74,90,.28)'); { const x = valeMapX(VALE.pit.x), y = valeMapY(VALE.pit.z), q = f => Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TURN; return [x + Math.cos(a) * VALE.pit.r * VMAPK * f * (1 + .06 * Math.sin(a * 5)), y + Math.sin(a) * VALE.pit.r * VMAPK * f * .92]; }); shape(q(1), 'rgba(16,40,56,.34)'); shape(q(.7), 'rgba(10,26,40,.4)'); shape(q(.4), 'rgba(6,16,28,.5)'); pen(1, 'rgba(20,34,44,.55)'); for (const f of [1, .7, .4]) line(...q(f)); }
  pen(3); line(...ring(0)); pen(1.1, 'rgba(30,54,60,.65)'); line(...ring(-5)); line(...ring(-10)); for (let i = 0; i < 110; i++) { const [x, y] = at(R(0, 360), -R(20, 150)), l = R(7, 15); line([x - l, y], [x - l * .3, y - 2.5], [x + l * .3, y + 1], [x + l, y - 1]); }
  // Something was drawn in the deep water, and somebody has tried to scratch it out.
  { const x = valeMapX(VALE.pit.x) - 6, y = valeMapY(VALE.pit.z) + 16; pen(3.4, 'rgba(12,16,20,.8)'); line([x - 58, y + 52], [x - 50, y + 12], [x - 34, y - 20], [x - 22, y - 48], [x, y - 60], [x + 22, y - 48], [x + 34, y - 20], [x + 50, y + 12], [x + 58, y + 52]); g.fillStyle = '#e6d2a4'; for (const s of [-10, 10]) { g.beginPath(); g.ellipse(x + s, y - 34, 5, 6, 0, 0, 6.3); g.fill(); } pen(1.6, 'rgba(59,38,20,.7)'); for (let i = 0; i < 17; i++) { const a = R(-66, 60), b = R(-62, 48); line([x + a, y + b], [x + a + R(26, 60), y + b - R(8, 30)]); } }
  // The paths.
  for (const v of VALE_WAYS) { const p = v.filter((_, i) => i % 6 === 0 || i === v.length - 1).map(([x, z]) => [valeMapX(x), valeMapY(z)]); g.setLineDash([]); pen(8, 'rgba(59,38,20,.7)'); line(...p); pen(5, '#e2cd9e'); line(...p); }
  // Mountains all round, the far ones first, each with a lit and a dark side; little trees at their feet in the east.
  const peak = (x, y, z, snow) => { const a = R(-.12, .12) * z, L = [[x - z * .62, y], [x - z * .34, y - z * .5], [x - z * .2, y - z * .58], [x + a, y - z], [x + z * .2, y - z * .6], [x + z * .33, y - z * .46], [x + z * .62, y]]; shape(L, '#cfb988'); shape([L[3], L[4], L[5], L[6], [x + z * .1, y], [x + z * .04, y - z * .5]], 'rgba(59,38,20,.3)'); if (snow) shape([L[3], [x + a - z * .13, y - z * .76], [x + a - z * .04, y - z * .68], [x + a + z * .03, y - z * .77], [x + a + z * .1, y - z * .7], [x + a + z * .12, y - z * .8]], '#f0e6c8'); pen(2.2); line(...L); pen(1, 'rgba(59,38,20,.6)'); for (let i = 0; i < 7; i++) { const u = R(.02, .4) * z, v = R(.12, .62) * z; line([x + u, y - v], [x + u + R(3, 9), y - v + R(10, 24)]); } };
  const peaks = []; for (const [s, z0, z1, step] of [[92, 96, 150, 9.5], [44, 70, 112, 8]]) for (let d = 0; d < 360; d += step) { const deg = d + R(-3, 3), east = Math.cos((deg - 12) * Math.PI / 180) > .3; if (east && s < 80) continue; const [x, y] = at(deg, s + (east ? 28 : 0)); if (x < 96 || x > w - 96 || y < 130 || y > h - 70) continue; peaks.push([y + 40, () => peak(x, y + 40, R(z0, z1) * (east ? .7 : 1), !east || R() < .4)]); }
  const fir = (x, y, z) => { shape([[x, y - z * 1.8], [x + z * .5, y], [x - z * .5, y]], '#a9a56c'); shape([[x, y - z * 1.8], [x + z * .5, y], [x + z * .08, y]], 'rgba(59,46,20,.5)'); pen(1.4); line([x - z * .5, y], [x, y - z * 1.8], [x + z * .5, y], [x - z * .5, y]); line([x, y], [x, y + z * .3]); };
  for (let i = 0; i < 420; i++) { const deg = R(-62, 98), s = R(14, 88), [X, Z] = valeAt(deg, s); if (onVale(X, Z, 7) || Math.hypot(X - VALE.ledge.x, Z - VALE.ledge.z) < 22 || Math.hypot(X - valeHut[0], Z - valeHut[1]) < 17 || peaks.some(p => p[2] && Math.hypot(p[2] - X, p[3] - Z) < 6.5) || R() > .35 + s / 90) continue; const x = valeMapX(X), y = valeMapY(Z); peaks.push([y, () => fir(x, y, R(10, 15)), X, Z]); }
  for (const [ix, iz, r] of VALE.isles) { const x = valeMapX(ix), y = valeMapY(iz); peaks.push([y + 8, () => { const q = r * VMAPK, L = [[x - q, y + 6], [x - q * .8, y - q * .3], [x - q * .3, y - q * .62], [x + q * .25, y - q * .55], [x + q * .8, y - q * .25], [x + q, y + 6], [x + q * .4, y + q * .3], [x - q * .5, y + q * .28]]; shape(L, '#cdb982'); shape([L[3], L[4], L[5], L[6], [x + q * .1, y]], 'rgba(59,38,20,.25)'); pen(2); line(...L, L[0]); fir(x - q * .35, y - q * .3, 11); fir(x + q * .42, y - q * .25, 10); if (r < 12.5) fir(x + 2, y - q * .4, 12); }]); }
  peaks.sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
  // The falls, the hut, the jetty, the stone, the mouth of the pass.
  for (const [deg] of VALE_FALLS) { const [x, y] = at(deg, 3); pen(7, 'rgba(59,38,20,.7)'); line([x, y - 74], [x + 2, y + 4]); pen(4, '#eef0e4'); line([x, y - 74], [x + 2, y + 4]); pen(1.4, 'rgba(59,38,20,.6)'); for (const s of [-9, 0, 9]) line([x + s - 5, y + 9], [x + s, y + 5], [x + s + 5, y + 9]); }
  { const x = valeMapX(valeHut[0]) + 8, y = valeMapY(valeHut[1]) + 10; shape([[x - 13, y], [x + 13, y], [x + 13, y - 11], [x - 13, y - 11]], '#ead7ab'); shape([[x - 17, y - 10], [x - 9, y - 26], [x + 9, y - 26], [x + 17, y - 10]], '#8f7a4c'); pen(1.7); line([x - 13, y - 11], [x - 13, y], [x + 13, y], [x + 13, y - 11]); line([x - 17, y - 10], [x - 9, y - 26], [x + 9, y - 26], [x + 17, y - 10], [x - 17, y - 10]); shape([[x - 4, y], [x + 3, y], [x + 3, y - 8], [x - 4, y - 8]], INK); const d = vale.deck, p = [[valeMapX(d.x), valeMapY(d.z)], [valeMapX(vale.jetty.x), valeMapY(vale.jetty.z)]]; pen(8); line(...p); pen(4.5, '#e2cd9e'); line(...p); }
  { const x = valeMapX(vale.stone.x), y = valeMapY(vale.stone.z) - 12, L = [[x - 8, y], [x - 7, y - 34], [x + 1, y - 40], [x + 8, y - 33], [x + 8, y]]; shape(L, '#c9b183'); pen(2.2); line(...L, L[0]); pen(1.6, '#1f6a68'); line([x - 3, y - 28], [x - 3, y - 18], [x + 3, y - 24]); line([x + 2, y - 15], [x + 2, y - 6]); line([x - 4, y - 12], [x + 5, y - 9]); }
  // Border, title, compass and names.
  { const x = w / 2, y = 116; shape([[x - 170, y - 46], [x + 170, y - 46], [x + 156, y], [x + 170, y + 46], [x - 170, y + 46], [x - 156, y]], '#e6d2a4'); pen(2.2); line([x - 170, y - 46], [x + 170, y - 46], [x + 156, y], [x + 170, y + 46], [x - 170, y + 46], [x - 156, y], [x - 170, y - 46]); words('The Vale', x, y - 9, 48); words('beyond the western pass', x, y + 28, 22); }
  words("Fisherman's Rest", valeMapX(valeHut[0]) + 66, valeMapY(valeHut[1]) + 32, 27); words('The Graven Stone', valeMapX(vale.stone.x), valeMapY(vale.stone.z) + 44, 25); words('The Water Under the Mountains', cx + 6, valeMapY(66), 38, .03); words('no line has found the bottom', valeMapX(VALE.pit.x) - 4, valeMapY(VALE.pit.z) + 122, 25, -.04, '#7a1c12'); words('The Weeping Wall', ...at(186, 27), 36, -Math.PI / 2 + .1);
}
