// ---------- The cave under the mere ----------
// The rock is carved out of one sum, `caveField`: metres to the wall, below 0 in the open. Its walls, the camera and
// the crystals all use it. It lives on drawing layer 2, so in here nothing of the world above is drawn, and out there nothing of this.
const melt = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };      // like smooth, but may also run downhill
const POOL_TOP = -.12, PLUNGE = { x: CAVE.rooms[0].x, z: CAVE.rooms[0].z, r: 6.4, deep: 2.3 };
// From the foot of the stair a crack winds up to daylight: x, z, height.
const CREVICE = [[-182, 62, 0], [-177.2, 66.2, .9], [-172.6, 64.6, 2.3], [-170.2, 60.4, 3.5]], CREVICE_W = 1.1;
const COLUMNS = [[-247.5, 60.5, 1.05], [-259.5, 63.4, .8], [-210.5, 64, .75], [-201.4, 56.4, .9], [-228.2, 20.4, 1.1], [-265.5, -11, 1.0], [-255.6, -4.4, .7]];     // floor to roof
const caveSolids = COLUMNS.map(([x, z, r]) => [x, z, r + .25]);     // round things nobody walks through; crystals and stalagmites are added
const creviceAt = (x, z) => {                          // how far from the crack, and how high its floor is there
  let gap = 1e9, y = 0, along = 0; for (let i = 0; i < CREVICE.length - 1; i++) { const a = CREVICE[i], b = CREVICE[i + 1], X = b[0] - a[0], Z = b[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z), 0, 1), d = Math.hypot(x - a[0] - X * t, z - a[1] - Z * t); if (d < gap) { gap = d; y = a[2] + (b[2] - a[2]) * t; along = i + t; } }
  return { gap: gap - CREVICE_W, y, along };
};
const caveOpen = (x, z, bottom = false) => z < -400 ? gemOpen(x, z) : z > NETHER.z ? netherOpen(x, z, bottom) : x < -184 ? caveGap(x, z) : Math.min(caveGap(x, z), creviceAt(x, z).gap);
const inPool = (x, z) => Math.hypot(x - PLUNGE.x, z - PLUNGE.z) < PLUNGE.r || CAVE.ponds.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || z > 72 && streamGap(x, z) < 0;
// The floor: low swells of stone, sinking into the ponds and climbing the crack.
const caveFloor = (x = CAVE.rooms[3].x, z = CAVE.rooms[3].z) => {
  if (z < -400) return gemFloor(x, z);                 // hook: emerald
  if (z > NETHER.z) return netherFloor(x, z);          // hook: nether
  let y = .12 + .1 * Math.sin(x * .41 + 1) * Math.sin(z * .37) + .05 * Math.sin(x * 1.1 - z * .8);
  const bowl = (cx, cz, r, deep) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d > r * 1.35) return; const k = 1 - melt(d * (1 + .09 * Math.sin(Math.atan2(dz, dx) * 3 + cx)), r * .3, r * 1.12); y += (-deep - y) * k; };
  bowl(PLUNGE.x, PLUNGE.z, PLUNGE.r, PLUNGE.deep); for (const [a, b, r] of CAVE.ponds) bowl(a, b, r, .62);
  if (z > 70 && x < -240) y = streamBed(x, z, y);      // hook: nether
  if (x > -186) { const c = creviceAt(x, z); y += Math.max(0, c.y) * melt(c.gap, 2.2, .2); }
  return CAVE.y + y;
};
const lump3 = (() => {                                 // smooth noise in space, -1 to 1
  const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = e * e * (3 - 2 * e), m = (a, b, t) => a + (b - a) * t;
    return m(m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); };
})();
const blend2 = (a, b, k) => { const h = clamp(.5 + (b - a) / k / 2, 0, 1); return b + (a - b) * h - k * h * (1 - h); };
const dome = (d2, h, r, high) => { const a = Math.sqrt(d2) / r, b = Math.max(h, 0) / high, k0 = Math.hypot(a, b), k1 = Math.hypot(a / r, b / high); return k1 < 1e-4 ? -Math.min(r, high) : k0 * (k0 - 1) / k1; };
function caveShape(x, y, z) {                          // the rooms and passages before the rock is roughened
  if (z < -400) return gemShape(x, y, z);              // hook: emerald
  if (z > NETHER.z) return netherShape(x, y, z);       // hook: nether
  const h = y - CAVE.y; let d = 1e9;
  for (const q of HIGH_ROOMS) { const X = x - q.x, Z = z - q.z; if (Math.abs(X) < q.r + 12 && Math.abs(Z) < q.r + 12) d = blend2(d, dome(X * X + Z * Z, h, q.r + .35, q.high), 2.4); }
  for (const [i, j, w] of HIGH_WAYS) { const a = CAVE.rooms[i], b = CAVE.rooms[j], X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1), dx = x - a.x - X * t, dz = z - a.z - Z * t; d = blend2(d, dome(dx * dx + dz * dz, h, w + .4, w * 1.35 + 2 + Math.sin(t * 9 + i) * .5), 1.6); }
  if (x > -188) { const c = creviceAt(x, z); d = blend2(d, dome((c.gap + CREVICE_W) ** 2, Math.max(0, h - c.y + .4), CREVICE_W + .4, 3.2), .8); }
  if (h > 16) d = blend2(d, Math.hypot(x - PLUNGE.x, z - PLUNGE.z) - 2.5 - .4 * Math.sin(y * .7), 3);      // the shaft up to the mere
  return d;
}
function withColumns(d, x, y, z, rough) { const h = y - CAVE.y; for (const [cx, cz, r] of COLUMNS) { const X = x - cx, Z = z - cz; if (Math.abs(X) < 7 && Math.abs(Z) < 7) d = -blend2(-d, Math.hypot(X, Z) - r - .014 * (h - 4.2) ** 2 - .10 * Math.sin(h * 2.3) - rough, .7); } return d; }
function caveField(x, y, z, bare) {                     // bare: without the columns, for the camera, which sees through them
  if (z < -400) return gemField(x, y, z);              // hook: emerald
  if (z > NETHER.z) return netherField(x, y, z, bare); // hook: nether
  const d = caveShape(x, y, z); if (d > 3.4) return d; if (d < -4.5) return bare ? d : withColumns(d, x, y, z, 0);
  const h = y - CAVE.y, high = melt(h, 1.6, 6), shelf = y * .62 + lump3(x * .13, y * .1, z * .13) * 1.6, s = shelf - Math.floor(shelf);
  const rough = (x > -186 && z > 64 ? 1 - .7 * melt(z, 64, 68) : x > -183 ? 1 - .8 * melt(x, -183, -180) : 1) * (lump3(x * .2, y * .24, z * .2) * 1.5 + lump3(x * .5 + 9, y * .46, z * .5) * 1.0 + (s < .7 ? s / .7 : (1 - s) / .3) * .75 - .35);      // big swellings, knuckles, and beds of stone jutting out
  const wall = d + (rough > 0 ? rough * high : rough * (.45 + .55 * high)); return bare ? wall : withColumns(wall, x, y, z, rough * .14);
}
// Turn such a sum into a surface of small facets ("surface nets"): one point in each cell the wall passes through.
function* carve(field, [x0, y0, z0], [x1, y1, z1], cell, rough, keep = () => true) {
  const B = 5, nx = Math.ceil((x1 - x0) / cell / B) * B, ny = Math.ceil((y1 - y0) / cell / B) * B, nz = Math.ceil((z1 - z0) / cell / B) * B, sx = nx + 1, sy = ny + 1, f = new Float32Array(sx * sy * (nz + 1)).fill(99), at = (i, j, k) => (k * sy + j) * sx + i, busy = [], far = B * cell * .87 + rough;
  for (let k = 0; k < nz; k += B) { for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    if (i % 30 === 0) yield;
    const m = field(x0 + (i + B / 2) * cell, y0 + (j + B / 2) * cell, z0 + (k + B / 2) * cell), near = Math.abs(m) < far; if (near) busy.push([i, j, k]);
    for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const n = at(i + a, j + b, k + c); if (near) { if (f[n] === 99 || Math.abs(f[n]) > 50) f[n] = field(x0 + (i + a) * cell, y0 + (j + b) * cell, z0 + (k + c) * cell); } else if (f[n] === 99) f[n] = m < 0 ? -60 : 60; }
  } }
  const id = new Map(), pos = [], idx = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], v = new Float32Array(8); let n = 0;
  for (const [i0, j0, k0] of busy) { for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) {
    let mask = 0; for (let c = 0; c < 8; c++) { v[c] = f[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) mask |= 1 << c; } if (!mask || mask === 255) continue;
    let X = 0, Y = 0, Z = 0, m = 0; for (const [a, b] of E) if ((mask >> a & 1) !== (mask >> b & 1)) { const t = v[a] / (v[a] - v[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    id.set(at(i, j, k), pos.length / 3); pos.push(x0 + (i + X / m) * cell, y0 + (j + Y / m) * cell, z0 + (k + Z / m) * cell);
  } if (++n % 8 === 0) yield; }
  const quad = (a, b, c, d, flip) => { if ([a, b, c, d].some(q => q === undefined) || !keep(pos, a, b, c, d)) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  n = 0; for (const [i0, j0, k0] of busy) { for (let k = Math.max(1, k0); k < k0 + B; k++) for (let j = Math.max(1, j0); j < j0 + B; j++) for (let i = Math.max(1, i0); i < i0 + B; i++) {
    const p = at(i, j, k), s = f[p] < 0;
    if (s !== f[at(i + 1, j, k)] < 0) quad(id.get(at(i, j - 1, k - 1)), id.get(at(i, j, k - 1)), id.get(at(i, j - 1, k)), id.get(p), s);
    if (s !== f[at(i, j + 1, k)] < 0) quad(id.get(at(i - 1, j, k - 1)), id.get(at(i - 1, j, k)), id.get(at(i, j, k - 1)), id.get(p), s);
    if (s !== f[at(i, j, k + 1)] < 0) quad(id.get(at(i - 1, j - 1, k)), id.get(at(i, j - 1, k)), id.get(at(i - 1, j, k)), id.get(p), s);
  } if (++n % 8 === 0) yield; }
  return { pos, idx };
}

// Rock drawn from three sides with one small speckled picture, so walls, roof and floor all get square pixels.
const caveRockTex = canvasTexture(128, g => {
  const grid = n => { const v = Array.from({ length: n * n }, () => Math.random() * 2 - 1); return (x, y) => { x *= n / 128; y *= n / 128; const i = Math.floor(x), j = Math.floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), w = e * e * (3 - 2 * e), q = (a, b) => v[(b % n) * n + a % n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; }; }, a = grid(5), b = grid(11), c = grid(27);
  for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const v = 172 + Math.round(a(x, y) * 1.8 + b(x, y) * 2 + c(x, y) * 1.7 + Math.random() * 1.6 - .8) * 14; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 20; i++) { let x = Math.random() * 128, y = Math.random() * 128; const s = Math.random() < .5 ? 1 : -1; for (let k = 0; k < 11; k++) { g.fillStyle = 'rgba(34,34,44,.32)'; g.fillRect(x & 126, y & 126, 2, 2); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x & 126, (y & 126) + 2, 2, 2); x += Math.random() * 4 * s; y += Math.random() * 4; } }
}, true);
caveRockTex.minFilter = THREE.NearestMipmapLinearFilter; caveRockTex.generateMipmaps = true;
const caveClock = { value: 0 };
function caveRock(floor, below = false) {            // below: with the pale lichen of the lower cave in place of moss
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !floor });
  m.onBeforeCompile = s => {
    s.uniforms.uRock = { value: caveRockTex }; s.uniforms.uTime = wind;
    s.vertexShader = 'attribute vec3 lit, way; attribute float moss, thin; varying vec3 vLit, vWay, vAt; varying float vMoss, vThin;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit; vWay = way; vAt = position; vMoss = moss; vThin = thin;');
    s.fragmentShader = 'uniform sampler2D uRock; uniform float uTime; varying vec3 vLit, vWay, vAt; varying float vMoss, vThin;\nfloat fleck(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 facet = normalize(cross(dFdx(vAt), dFdy(vAt))), face = abs(facet); vec2 side = ${floor ? 'vAt.xz' : 'face.y > max(face.x, face.z) ? vAt.xz : face.x > face.z ? vAt.zy : vAt.xy'};
        float grain = texture2D(uRock, side / 3.6).r * .75 + texture2D(uRock, side.yx / 9.7 + .37).r * .35; diffuseColor.rgb *= grain * 1.3;
        vec3 cell = floor(vAt * 13.0); float spot = fleck(cell), patch2 = smoothstep(.25, .9, vMoss);
        float grown = step(1.0 - patch2 * .8, fleck(floor(vAt * 7.0) + 3.0) * .5 + spot * .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${below ? 'vec3(.15, .19, .18)' : 'vec3(.045, .13, .085)'} * (.6 + spot * .8), grown);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float lean = length(vWay), hits = max(0.0, dot(facet, vWay / max(lean, .001)));      // each facet turns its own way to the light
        totalEmissiveRadiance += vLit * diffuseColor.rgb * mix(.62, .12 + 1.5 * hits * hits, min(lean, 1.0)) + grown * step(${below ? '.93' : '.955'}, spot) * ${below ? 'vec3(.09, .23, .25)' : 'vec3(.06, .50, .36)'} * (.55 + .45 * sin(uTime * .9 + spot * 900.0)) * (.2 + patch2);`);
    if (!floor) { seeThrough(s); s.fragmentShader = s.fragmentShader.replace('if (away < uSight + 2.0) {', 'if (vThin > .02 && away < uSight + 2.0) {').replace('>= keep) discard', '>= mix(1.0, keep, vThin)) discard'); }
  };
  m.customProgramCacheKey = () => 'caveRock' + floor + below; return m;
}
// Crystals: six-sided, sharp-tipped, brightest at the heart.
const crystalGeo = (() => {
  const pos = [], uv = [], ring = (i, r, y) => { const a = i / 6 * TURN, k = i % 2 ? 1 : .86; return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; }, tri = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
  for (let i = 0; i < 6; i++) { const a = ring(i, .4, 0), b = ring(i + 1, .4, 0), c = ring(i, 1, .74 + (i % 3) * .05), d = ring(i + 1, 1, .74 + ((i + 1) % 3) * .05), tip = [.12, 1, -.06]; tri(a, c, b, [0, 0], [0, .75], [1, 0]); tri(b, c, d, [1, 0], [0, .75], [1, .75]); tri(c, tip, d, [0, .75], [.5, 1], [1, .75]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
})();
const crystalMat = new THREE.ShaderMaterial({
  uniforms: { uTime: wind, fogColor: { value: scene.fog.color }, uFog: { value: new THREE.Vector2(14, 62) }, uLamp: { value: V(0, 0, 0) }, uLampColor: { value: new THREE.Color(0, 0, 0) }, uSight: sight },
  vertexShader: `varying vec3 vEye; attribute vec3 tone; attribute vec2 size; varying vec3 vTone, vW, vL; varying vec2 vUv, vSize; varying float vSeed;
    void main(){ vUv = uv; vTone = tone; vSize = size; vL = position; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); vec3 at = (instanceMatrix * vec4(0,0,0,1)).xyz; vSeed = fract(at.x*1.7 + at.z*2.3); vW = p.xyz; vEye = (viewMatrix * p).xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `uniform float uTime, uSight; varying vec3 vEye; uniform vec3 fogColor, uLamp, uLampColor; uniform vec2 uFog; varying vec3 vTone, vW, vL; varying vec2 vUv, vSize; varying float vSeed;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){
      float away = length(vEye); if (away < uSight + 2.0) { float keep = min(max(smoothstep(.16, .5, length(vEye.xy) / max(-vEye.z, .01)), smoothstep(uSight - .9, uSight - .1, away)), smoothstep(1.4, 4.2, away)); if (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) >= keep) discard; }
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
      float rim = pow(1.0 - max(dot(n, v), 0.0), 2.2), pulse = .86 + .14 * sin(uTime * .7 + vSeed * 40.0);
      vec2 px = floor(vec2(vUv.x * max(3.0, vSize.x * 26.0), vUv.y * vSize.y * 11.0));      // square flecks, whatever the crystal's size
      float vein = hash(vec2(px.x, floor(px.y / (3.0 + 5.0 * hash(vec2(px.x, vSeed)))) + vSeed * 50.0)), crack = step(.93, hash(vec2(floor(px.x / 3.0 + px.y / 2.0), floor(px.y / 7.0)) + vSeed));
      float core = pow(1.0 - abs(dot(refract(-v, n, .72), normalize(vec3(.2, 1.0, .1)))), 1.5);     // looking through to the lit heart
      float glow = mix(1.0, .42, smoothstep(0.0, .85, vUv.y)) + smoothstep(.72, 1.0, vUv.y) * .55;
      float facet = .62 + .38 * dot(n, normalize(vec3(.35, .75, -.45)));
      vec3 deep = vTone * vTone * .22, c = mix(deep, vTone, clamp(glow * facet * (.55 + core * .6) + (vein - .5) * .26, 0.0, 1.3)) * pulse; c += vTone * vTone * smoothstep(.45, 0.0, vUv.y) * .5 * pulse;
      c += vTone * crack * .16 + mix(vTone, vec3(.55, .85, 1.0), .5) * rim * .38;
      float edge = smoothstep(.40, .5, abs(vUv.x - .5)); c += mix(vTone, vec3(.7, .92, 1.0), .5) * edge * .16 * facet;
      c = c * 1.12 + vTone * vTone * .10;
      vec3 l = uLamp - vW; float ld = length(l); l /= ld; c += uLampColor * (max(dot(n, l), 0.0) * .10 + pow(max(dot(reflect(-l, n), v), 0.0), 22.0) * .6) / (1.0 + ld * ld * .05);
      gl_FragColor = vec4(mix(c, fogColor, smoothstep(uFog.x, uFog.y, distance(cameraPosition, vW)) * .75), 1.0);
      #include <colorspace_fragment>
    }`
});
const cave = { root: new THREE.Group(), built: false, work: null, lamps: [], mirror: null, wet: null };
cave.root.visible = false; cave.root.layers.set(2); scene.add(cave.root);
const SHAFT_LIGHT = { value: new THREE.Color(1, 1, 1) };
const caveDrops = { value: Array.from({ length: 6 }, () => new THREE.Vector4(999, 999, 9, 0)) }; let nextRing = 0;      // rings made by feet and bodies: x, z, age, size
const caveRing = (x, z, size) => { caveDrops.value[nextRing].set(x, z, 0, size); nextRing = (nextRing + 1) % 6; };
const onWay = (x, z, m) => CAVE.ways.some(([i, j, w]) => { const a = CAVE.rooms[i], b = CAVE.rooms[j], X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1); return Math.hypot(x - a.x - X * t, z - a.z - Z * t) < w + m; });
const NEST = [CAVE.rooms[3].x - 5.6, CAVE.rooms[3].z - 5.2];        // where Grendel sleeps, under a crack in the roof
function* buildCave() {
  let own = 90210; const R = () => (own = (own * 16807) % 2147483647) / 2147483647, between = (a, b) => a + R() * (b - a);      // its own dice, so every player gets the same cave however it is spread out
  const { rooms } = CAVE, add = o => { o.traverse(m => m.layers.set(2)); cave.root.add(o); return o; };
  // ----- Where the crystals stand, found first because they light everything else -----
  const grown = [], lights = [], deep = [.05, .27, .95], sky2 = [.10, .55, 1.0], pale = [.20, .68, 1.0], violet = [.09, .14, 1.0];
  const dir = V(0, 0, 0), side = V(0, 0, 0), q = new THREE.Quaternion(), slopeAt = (x, y, z, e = .5) => dir.set(caveField(x - e, y, z) - caveField(x + e, y, z), caveField(x, y - e, z) - caveField(x, y + e, z), caveField(x, y, z - e) - caveField(x, y, z + e)).normalize();
  const cluster = (x, y, z, up, size, count, tone, power) => {
    for (let i = 0; i < count; i++) {
      const main = i === 0, out = Math.sqrt(i / count), s = main ? size : size * (.95 - out * .62) * between(.6, 1.1), lean = main ? between(0, .15) : .2 + out * .95 + between(-.12, .12), a = i * 2.4 + between(-.4, .4), t = R() < .2 ? pale : R() < .05 ? violet : tone;
      side.set(Math.cos(a), .001, Math.sin(a)).cross(up).normalize(); const way = up.clone().applyAxisAngle(side, lean); q.setFromUnitVectors(UP, way);
      const wide = s * between(.075, .115) * (s < size * .5 ? 1.35 : 1), foot = V(x, y, z).addScaledVector(side.clone().cross(up), main ? 0 : -size * .17 * out).addScaledVector(way, -s * .2).addScaledVector(up, -size * .06);
      for (let k = 0; k < 24 && caveField(foot.x, foot.y, foot.z) < .04 && foot.y > caveFloor(foot.x, foot.z) - .04; k++) foot.addScaledVector(up, -.05);      // every one of them rooted
      grown.push({ m: new THREE.Matrix4().compose(foot, q, V(wide, s, wide)), tone: t.map(v => v * between(.85, 1.1)), size: [wide, s] });
    }
    lights.push([x + up.x * size * .6, y + up.y * size * .6, z + up.z * size * .6, tone, power]);
  };
  const grow = c => Math.round(c * 1.9);
  const onWall = (room, a, h, size, count, tone, power) => {       // out from the room's middle until there is rock
    const c = Math.cos(a), s = Math.sin(a), y = CAVE.y + h; let r = .5; while (r < room.r + 9 && caveField(room.x + c * r, y, room.z + s * r) < -.12) r += .12;
    let x = room.x + c * r, z = room.z + s * r, Y = y; for (let k = 0; k < 90 && caveField(x, Y, z) < -.12 && Y > caveFloor(x, z); k++) { const u = slopeAt(x, Y, z); x -= u.x * .1; Y -= u.y * .1; z -= u.z * .1; }      // looking down a passage there is no rock ahead: go to the nearest
    const up = slopeAt(x, Y, z).clone(); up.y += h < 3 ? .75 : -.05; cluster(x, Y, z, up.normalize(), size, grow(count), tone, power);
  };
  const onFloor = (x, z, size, count, tone, power, solid = 0) => { cluster(x, caveFloor(x, z), z, V(between(-.12, .12), 1, between(-.12, .12)).normalize(), size, grow(count), tone, power); if (solid) caveSolids.push([x, z, solid]); };
  const onRoof = (x, z, size, count, tone, power) => { let y = CAVE.y + 3; while (caveField(x, y, z) < -.12 && y < CAVE.y + 30) y += .15; cluster(x, y, z, slopeAt(x, y, z).clone(), size, grow(count), tone, power); };
  { const h = rooms[1];                                // the great hall
    for (const [x, z, s, n, w] of [[-262.8, 60.0, 8.2, 12, 1.7], [-242.6, 75.0, 7.2, 11, 1.6], [-259.8, 54.6, 4.4, 8, 1.1], [-246.0, 68.6, 3.4, 8, .95], [-250.6, 78.2, 5.4, 9, 1.3], [-264.4, 71.6, 6.2, 10, 1.4], [-240.2, 64.4, 4.2, 8, 1.1], [-255.4, 66.4, 2.2, 7, .8]]) { onFloor(x, z, s, n, R() < .5 ? sky2 : deep, 2.2 + s * .75, w); yield; }
    for (let i = 0; i < 40; i++) { onWall(h, i * 2.4 + between(-.3, .3), between(.4, 11.5), R() < .25 ? between(2.6, 5) : between(.7, 2.4), 5 + Math.floor(R() * 4), R() < .5 ? deep : sky2, 2.2); yield; }
    for (let i = 0; i < 14; i++) { const a = R() * 6.3, r = between(1, 10); onRoof(h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, between(1.6, 6), 6, R() < .6 ? deep : sky2, 3.4); yield; }
    for (let i = 0; i < 22; i++) { const a = R() * 6.3, r = between(9.5, 13.2); onFloor(h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, between(.25, .8), 5, sky2, .5); } }
  for (let i = 0; i < 17; i++) { onWall(rooms[0], i * 2.4 + 1, between(.4, 11), between(.7, 2.8), 6, R() < .5 ? sky2 : deep, 2.2); yield; }
  for (const [x, z, s] of [[-247.4, 36.2, 2.6], [-225.6, 16.6, 3.2], [-245.4, 13.6, 1.7]]) onFloor(x, z, s, 7, sky2, 2.4, .8);
  for (let i = 0; i < 18; i++) { onWall(rooms[2], i * 2.4, between(.3, 7), between(.5, 2.2), 6, R() < .6 ? pale : sky2, 2); yield; }
  for (let i = 0; i < 5; i++) { const a = R() * 6.3, r = between(1, 6); onRoof(rooms[2].x + Math.cos(a) * r, rooms[2].z + Math.sin(a) * r, between(1, 2.4), 6, R() < .6 ? pale : sky2, 2.4); yield; }
  onFloor(-207.6, 69.0, 3.6, 9, pale, 3, .9); onFloor(-197.4, 60.2, 2.4, 8, sky2, 2.6, .8); onFloor(-214.6, 56.8, 2.2, 7, pale, 2.4, .7); onFloor(-205.6, 50.6, 1.6, 7, sky2, 2, .6);
  onWall(rooms[3], 1.4, 2.2, 1, 5, deep, 1.6); onWall(rooms[3], 4.6, 5, 1.2, 5, violet, 1.8); onWall(rooms[3], 2.7, 6, 1.3, 5, deep, 1.8); onWall(rooms[3], 5.6, 1.2, .6, 5, deep, 1); onWall(rooms[4], 2.6, .5, .7, 6, sky2, 1.4); onWall(rooms[4], 5.2, 2.2, .6, 6, sky2, 1.2);
  for (const [i, j, w] of CAVE.ways.slice(0, 5)) for (const t of [.42, .62]) { const a = rooms[i], b = rooms[j], X = b.x - a.x, Z = b.z - a.z, l = Math.hypot(X, Z), s = R() < .5 ? 1 : -1; onFloor(a.x + X * t - Z / l * (w - .1) * s, a.z + Z * t + X / l * (w - .1) * s, between(.35, .75), 5, sky2, .75); }
  { const c = CREVICE[1]; onFloor(-175.2, 66.4, .35, 4, sky2, .8); onFloor(c[0] - .2, c[1] + .95, .4, 4, sky2, .8); }
  // Standing and hanging stone: kept off the floor people walk on, apart from a few they walk round.
  const spikes = [], spike = (x, y, z, long, wide, down) => {
    const rows = 6, g = new THREE.ConeGeometry(1, 1, 7, rows, true), p = g.attributes.position, s = R() * 9; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, k = Math.pow(1 - t, .75) * (1 + .16 * Math.sin(t * 17 + s) + .1 * Math.sin(p.getX(i) * 9 + s)); p.setXYZ(i, p.getX(i) * k + Math.sin(t * 3 + s) * t * .06, t, p.getZ(i) * k); }
    g.scale(wide, down ? -long : long, wide).translate(x, y + (down ? .3 : -.15), z); g.deleteAttribute('uv'); spikes.push(g.toNonIndexed());
  };
  for (const [k, room] of rooms.entries()) for (let i = 0; i < [70, 74, 58, 50, 8][k]; i++) {
    const a = R() * 6.3, r = Math.sqrt(R()) * room.r * .97, x = room.x + Math.cos(a) * r, z = room.z + Math.sin(a) * r, big = Math.pow(R(), 2.2);
    if (r > 4 || k) { let y = CAVE.y + 2; while (caveField(x, y, z) < 0 && y < CAVE.y + 30) y += .25; const high = y - CAVE.y; if (high > 2.6 && high < 29) spike(x, y, z, Math.min(high - 2.7, .35 + big * room.high * .36), .1 + big * .42, true); }
    if (i % 2 === 0) { const a2 = R() * 6.3, r2 = room.r * between(.84, .99), X = room.x + Math.cos(a2) * r2, Z = room.z + Math.sin(a2) * r2; if (caveGap(X, Z) > -1.9 && !onWay(X, Z, .4) && !inPool(X, Z)) { const w = between(.16, .5); spike(X, caveFloor(X, Z), Z, between(.5, 2.6) * w * 2.6, w, false); caveSolids.push([X, Z, w * .8]); } }
    yield;
  }
  yield;
  // ----- Walls -----
  const keepAbove = (p, a, b, c, d) => { let top = -1e9; for (const i of [a, b, c, d]) top = Math.max(top, p[i * 3 + 1] - caveFloor(p[i * 3], p[i * 3 + 2])); return top > -.35 && p[a * 3 + 1] < CAVE.y + 39.2; };
  const wall = yield* carve((x, y, z) => caveField(x, y, z), [-280, CAVE.y - 1.6, -25], [-166.5, CAVE.y + 39.5, 85], .92, 3.4, keepAbove);
  const buckets = new Map(), near = 13; lights.forEach(l => { for (let i = Math.floor((l[0] - near) / 8); i <= Math.floor((l[0] + near) / 8); i++) for (let k = Math.floor((l[2] - near) / 8); k <= Math.floor((l[2] + near) / 8); k++) { const id = i * 999 + k; (buckets.get(id) || buckets.set(id, []).get(id)).push(l); } });
  const seen = (x, z, X, Z) => { for (const t of [.3, .5, .7]) if (caveOpen(x + (X - x) * t, z + (Z - z) * t) > .9) return false; return true; };
  // What the crystals, the shaft and the mossy glow lay on a spot of rock, and how much moss grows there.
  const shine = (x, y, z, nx, ny, nz, out) => {
    let r = 0, g = 0, b = 0, wx = 0, wy = 0, wz = 0;
    for (const [X, Y, Z, tone, power] of buckets.get(Math.floor(x / 8) * 999 + Math.floor(z / 8)) || NONE2) { const dx = X - x, dy = Y - y, dz = Z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > near * near) continue; const d = Math.sqrt(d2) || .01, face = clamp((nx * dx + ny * dy + nz * dz) / d * 1.4 + .75, 0, 1), k = 1.7 * power * face * (1 - d / near) ** 2 / (.9 + d2 * .17); if (k < .004 || d > 3 && !seen(x, z, X, Z)) continue; r += tone[0] * k; g += tone[1] * k; b += tone[2] * k; wx += dx / d * k; wy += dy / d * k; wz += dz / d * k; }
    const dx = PLUNGE.x - x, dz = PLUNGE.z - z, rr = Math.hypot(dx, dz); if (rr < 24) { const h = y - CAVE.y, dy = 9 - h, d = Math.hypot(rr, dy) || 1, k = 1.9 * clamp((nx * dx + ny * dy + nz * dz) / d * 1.4 + .75, 0, 1) * Math.exp(-rr / 7.5) * (h > 18 ? 1 + (h - 18) * .16 : 1) * (rr < 16 || seen(x, z, PLUNGE.x, PLUNGE.z) ? 1 : 0); r += k * .62; g += k * .86; b += k; wx += dx / d * k; wy += dy / d * k; wz += dz / d * k; }
    { const dx = NEST[0] - x, dz = NEST[1] - z, rr = Math.hypot(dx, dz); if (rr < 14) { const dy = 6 - (y - CAVE.y), d = Math.hypot(rr, dy) || 1, k = .85 * clamp((nx * dx + ny * dy + nz * dz) / d * 1.4 + .75, 0, 1) * Math.exp(-rr / 3.6); r += k * .62; g += k * .8; b += k; wx += dx / d * k; wy += dy / d * k; wz += dz / d * k; } }
    const cr = x > -180 ? creviceAt(x, z) : null; if (cr && cr.along > 1.2) { const k = melt(cr.along, 1.2, 3) * 1.5; r += k * .8; g += k * .85; b += k * .7; }
    const e = 1.3, open = clamp(-caveShape(x + nx * e, y + ny * e, z + nz * e) / e, .4, 1); out[0] = r * open; out[1] = g * open; out[2] = b * open; out[3] = open; const w = wx || wy || wz ? Math.max(.001, r, g, b) : 1; out[4] = wx / w; out[5] = wy / w; out[6] = wz / w;
  };
  const dress2 = function* (pos, normals, color, moss) {
    const n = pos.length / 3, lit = new Float32Array(n * 3), col = new Float32Array(n * 3), mo = new Float32Array(n), way = new Float32Array(n * 3), out = [0, 0, 0, 0, 0, 0, 0], c = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; shine(x, y, z, normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2], out); lit.set([out[0], out[1], out[2]], i * 3); way.set([out[4], out[5], out[6]], i * 3); color(c, x, y, z, normals[i * 3 + 1]); const k = .3 + .7 * out[3]; col.set([c.r * k, c.g * k, c.b * k], i * 3); mo[i] = moss(x, y, z, normals[i * 3 + 1]); if (i % 30 === 0) yield; }
    return { lit, col, mo, way };
  };
  const finish = function* (pos, idx, material, color, moss, normals, thin) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); yield; if (idx) g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); yield; if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); else yield* smoothNormals(g);
    const d = yield* dress2(g.attributes.position.array, g.attributes.normal.array, color, moss); g.setAttribute('lit', new THREE.BufferAttribute(d.lit, 3)); g.setAttribute('way', new THREE.BufferAttribute(d.way, 3)); g.setAttribute('color', new THREE.BufferAttribute(d.col, 3)); g.setAttribute('moss', new THREE.BufferAttribute(d.mo, 1)); { const p = g.attributes.position.array, n = p.length / 3, f = new Float32Array(n).fill(thin); if (thin < 0) for (let i = 0; i < n; i++) { f[i] = melt(-caveField(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], true), .35, 1.1); if (i % 60 === 0) yield; } g.setAttribute('thin', new THREE.BufferAttribute(f, 1)); }      // columns, spikes and stones may dissolve; walls never
    g.boundingSphere = CAVE_BALL; return add(new THREE.Mesh(g, material));
  };
  const slate = new THREE.Color(0x4d5566), rust = new THREE.Color(0x6e5646), pale2 = new THREE.Color(0x7c8596), den = new THREE.Color(0x4a4238);
  const rockTone = (c, x, y, z) => { const bed = Math.sin(y * 1.25 + lump3(x * .1, y * .1, z * .1) * 3), k = lump3(x * .16, y * .2, z * .16); c.copy(slate).lerp(bed > .55 ? rust : pale2, clamp((bed > .55 ? .55 : .25) + k * .4, 0, .75)).lerp(den, .7 * melt(Math.hypot(x - rooms[3].x, z - rooms[3].z), 17, 11)).multiplyScalar(.9 + k * .22); };
  const mossy = (x, y, z, ny) => { const den2 = melt(Math.hypot(x - rooms[2].x, z - rooms[2].z), 22, 9) * .35 + melt(Math.hypot(x - rooms[4].x, z - rooms[4].z), 12, 4) * .4; return clamp(lump3(x * .26 + 40, y * .26, z * .26) * 1.7 + den2 - .85 + Math.max(0, ny) * .25 - melt(y - CAVE.y, 7, 13), 0, 1); };
  const rockMat = caveRock(false), floorMat = caveRock(true); yield* finish(wall.pos, wall.idx, rockMat, rockTone, mossy, null, -1); yield;
  // ----- Floor: a sheet over everything that can be walked on -----
  { const S = .58, id = new Map(), pos = [], idx = [], nor = [], X0 = -278, Z0 = -21; const point = (i, k) => { const key = i * 9999 + k; if (id.has(key)) return id.get(key); const x = X0 + i * S, z = Z0 + k * S, y = caveFloor(x, z), a = y - caveFloor(x + .25, z), b = y - caveFloor(x, z + .25), l = Math.hypot(a, .25, b); id.set(key, pos.length / 3); pos.push(x, y, z); nor.push(a / l, .25 / l, b / l); return id.get(key); };
    for (let i = 0; i < 190; i++) { for (let k = 0; k < 182; k++) if (caveOpen(X0 + (i + .5) * S, Z0 + (k + .5) * S) < 1.5) { const a = point(i, k), b = point(i + 1, k), c = point(i, k + 1), d = point(i + 1, k + 1); (i + k) % 2 ? idx.push(a, c, b, b, c, d) : idx.push(a, c, d, a, d, b); } yield; }
    const wet = new THREE.Color(0x2b3440), sand = new THREE.Color(0x676a70);
    const m = yield* finish(pos, idx, floorMat, (c, x, y, z) => { const h = y - CAVE.y, k = lump3(x * .3, 0, z * .3); c.copy(wet).lerp(sand, melt(h, -.18, .16) * (.75 + k * .25)).lerp(den, .65 * melt(Math.hypot(x - rooms[3].x, z - rooms[3].z), 15, 10)); }, (x, y, z) => mossy(x, y, z, 0) * melt(y - CAVE.y, -.02, .14), nor, 0); m.receiveShadow = true; }
  { const g = yield* mergeSlowly(spikes); yield; yield* smoothNormals(g); yield* finish(g.attributes.position.array, null, rockMat, (c, x, y, z) => { rockTone(c, x, y, z); c.lerp(pale2, .35); }, () => 0, g.attributes.normal.array, 1); }
  // ----- Loose stones along the walls -----
  { const lump = new THREE.IcosahedronGeometry(1, 1), p = lump.attributes.position, all = []; for (let i = 0; i < p.count; i++) { const k = 1 + .25 * Math.sin(p.getX(i) * 4 + p.getY(i) * 3) * Math.cos(p.getZ(i) * 4); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .7, p.getZ(i) * k); } lump.deleteAttribute('uv'); lump.deleteAttribute('normal');
    for (let i = 0, n = 0; i < 4000 && n < 330; i++) { const x = between(-277, -177), z = between(-20, 81), g = caveGap(x, z), s = R() < .16 ? between(.4, 1.15) : between(.08, .3); if (g > .3 || g < (s > .35 ? -1.0 : -2.6) || inPool(x, z) && s > .3 || s > .35 && onWay(x, z, .2)) continue; n++; all.push(lump.clone().applyMatrix4(matrix(V(x, caveFloor(x, z) + s * .15, z), R() * 6, s, R() * .5, R() * .5))); if (s > .35) caveSolids.push([x, z, s * .75]); if (n % 12 === 0) yield; }
    yield; const g = yield* mergeSlowly(all); yield; yield* smoothNormals(g); yield* finish(g.attributes.position.array, null, rockMat, rockTone, (x, y, z, n) => clamp(n * .8 + mossy(x, y, z, 0) - .5, 0, 1), g.attributes.normal.array, 1); }
  // ----- Crystals, and the soft light hanging round them -----
  { const m = new THREE.InstancedMesh(crystalGeo.clone(), crystalMat, grown.length); grown.forEach((c, i) => m.setMatrixAt(i, c.m)); m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(grown.flatMap(c => c.tone)), 3)); m.geometry.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(grown.flatMap(c => c.size)), 2)); m.frustumCulled = false; add(m); cave.crystals = m; }
  cave.lamps = lights.filter(l => l[4] > .7).map(([x, y, z, tone, power]) => ({ at: V(x, Math.min(y, CAVE.y + 3.2), z), color: new THREE.Color(...tone).lerp(new THREE.Color(.5, .75, 1), .35), power: Math.min(5, 1.6 + power * .5), gap: 0 }));
  for (const [dx, dz] of [[3.4, 2.4], [-3.4, -2.4]]) cave.lamps.push({ at: V(PLUNGE.x + dx, CAVE.y + 4.2, PLUNGE.z + dz), color: new THREE.Color(.62, .85, 1), power: 5.5, gap: 0, day: true }); cave.lamps.push({ at: V(NEST[0] + .8, CAVE.y + 3, NEST[1] + .8), color: new THREE.Color(.6, .78, 1), power: 3, gap: 0, day: true });
  yield; yield* caveAir(lights, add); yield; yield* caveWater(add); yield; yield* dressDen(add, R, between);
}
const NONE2 = [], CAVE_BALL = new THREE.Sphere(V(-223, CAVE.y + 18, 30), 90);
function* mergeSlowly(parts) { while (parts.length > 12) { const next = []; for (let i = 0; i < parts.length; i += 12) { next.push(merge(parts.slice(i, i + 12))); yield; } parts = next; } return merge(parts); }
function* smoothNormals(g) {                            // what computeVertexNormals does, a little at a time
  const p = g.attributes.position.array, n = new Float32Array(p.length), idx = g.index?.array, count = idx ? idx.length : p.length / 3;
  for (let i = 0; i < count; i += 3) { const a = (idx ? idx[i] : i) * 3, b = (idx ? idx[i + 1] : i + 1) * 3, c = (idx ? idx[i + 2] : i + 2) * 3, ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2], vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; } if (i % 3000 === 0) yield; }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; if (i % 9000 === 0) yield; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
}
// Daylight in the mouth of the crack: a bright gap, and the beam it throws down the passage.
function dayHole() {
  const [x, z, y] = CREVICE[3], [bx, bz] = CREVICE[2], l = Math.hypot(bx - x, bz - z), dx = (bx - x) / l, dz = (bz - z) / l, turn = Math.atan2(dx, dz), at = V(x - dx * .25, CAVE.y + y + .75, z - dz * .25), one = new THREE.Color(1, 0, 0);
  const beam = new THREE.CylinderGeometry(.62, 1.35, 4.2, 20, 8, true).rotateX(-Math.PI / 2).rotateX(.3).translate(0, -.62, 2.05).rotateY(turn).translate(at.x, at.y, at.z);
  return [paint(new THREE.CircleGeometry(.72, 20).scale(1, .82, 1).rotateY(turn).translate(at.x, at.y, at.z), one), paint(beam, new THREE.Color(1.25, 0, 0))];
}
// Halos, mist, motes, the falling water and the shaft of light.
function* caveAir(lights, add) {
  const pos = [], info = [], col = [], put = (x, y, z, kind, size, c) => { pos.push(x, y, z); info.push(kind, size, Math.random()); col.push(...c); };
  for (const [x, y, z, tone, power] of lights) if (power > .6) put(x, y, z, 0, 1.6 + Math.sqrt(power) * 2.3, tone.map(v => v * Math.min(.34, .1 + power * .05)));
  const inside = () => { for (;;) { const x = -278 + Math.random() * 100, z = -20 + Math.random() * 100; if (caveGap(x, z) < -1) return [x, z]; } };
  for (let i = 0; i < 70; i++) { const [x, z] = inside(); put(x, CAVE.y + 1.15 + Math.random() * .7, z, 1, 5 + Math.random() * 5, Math.hypot(x - CAVE.rooms[3].x, z - CAVE.rooms[3].z) < 15 ? [.007, .012, .02] : [.022, .05, .085]); }
  yield; for (let i = 0; i < 24; i++) { const a = Math.random() * 6.3, r = Math.random() * 5; put(PLUNGE.x + Math.cos(a) * r, CAVE.y + 1.2 + Math.random() * 1.6, PLUNGE.z + Math.sin(a) * r, 2, 5 + Math.random() * 4, [.045, .065, .075]); }
  yield; for (let i = 0; i < 520; i++) { if (i % 60 === 0) yield; const [x, z] = inside(), g = Math.random() < .18; put(x, CAVE.y + .4 + Math.random() * 6, z, 3, g ? .05 : .035, g ? [.25, .95, .65] : [.45, .75, 1]); }
  for (let i = 0; i < 130; i++) { const a = Math.random() * 6.3, r = 1.1 + Math.random() * 1.6; put(PLUNGE.x + Math.cos(a) * r, CAVE.y - .1, PLUNGE.z + Math.sin(a) * r, 4, .035 + Math.random() * .035, [.62, .8, .9]); }
  for (const [x, z, r] of [...CAVE.ponds, ...CAVE.ponds]) { const a = Math.random() * 6.3; put(x + Math.cos(a) * r * .5, CAVE.y, z + Math.sin(a) * r * .5, 5, .05, [.6, .8, 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const air = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: wind, uHigh: { value: 600 }, uDay: SHAFT_LIGHT },
    vertexShader: `attribute vec3 info, color; uniform float uTime, uHigh; uniform vec3 uDay; varying vec3 vC; varying float vSoft, vFlat;
      void main(){ vec3 p = position; float k = info.x, s = info.z * 6.283, a = 1.0; vSoft = k < 2.5 ? 1.0 : 0.0; vFlat = k > .5 && k < 1.5 ? 3.2 : 1.0; vC = color;
        if (k < .5) a = .85 + .15 * sin(uTime * .7 + s); else if (k < 2.5) { p.x += sin(uTime*.07 + s) * 1.6; p.z += cos(uTime*.06 + s*2.0) * 1.6; a = .7 + .3 * sin(uTime*.2 + s*3.0); if (k > 1.5) vC *= .35 + uDay; }
        else if (k < 3.5) { p += vec3(sin(uTime*.23 + s), sin(uTime*.31 + s*3.0) * .7, cos(uTime*.19 + s*2.0)) * 1.1; a = smoothstep(-.2, 1.0, sin(uTime * (.5 + info.z) + s * 5.0)); }
        else if (k < 4.5) { float t = fract(uTime * (.9 + info.z * .5) + info.z * 7.0); vec2 out2 = normalize(position.xz - vec2(${PLUNGE.x.toFixed(1)}, ${PLUNGE.z.toFixed(1)})); p.xz += out2 * t * 1.5; p.y += (t - t*t) * (2.5 + info.z * 3.0); a = 1.0 - t; vC *= .4 + uDay; }
        else { float t = fract(uTime * .19 + info.z * 11.0); p.y += 7.0 - min(t * 9.0, 1.0) * 0.0 - 49.0 * t * t * 1.6; a = step(t, .3); }
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float far = -v.z; vC *= a * (1.0 - smoothstep(16.0, 60.0, far) * .8) * (vSoft > .5 ? smoothstep(.8, 5.0, far) : 1.0);
        gl_PointSize = min(uHigh * .75, max(vSoft > .5 ? 0.0 : 1.5, uHigh * info.y / far)); if (vSoft < .5) gl_PointSize = min(gl_PointSize, uHigh * .009); }`,
    fragmentShader: `varying vec3 vC; varying float vSoft, vFlat; void main(){ float d = length((gl_PointCoord - .5) * vec2(1.0, vFlat)) * 2.0, a = vSoft > .5 ? pow(max(0.0, 1.0 - d), 2.0) : 1.0; gl_FragColor = vec4(vC * a, 1.0); }` }));
  air.frustumCulled = false; air.renderOrder = 6; add(air); cave.air = air;
  // Falling water: two ragged curtains, and the daylight that comes down with it.
  const veil = (r0, r1, y0, y1, kind, seg = 26) => { const c = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 22, true).translate(PLUNGE.x, CAVE.y + (y0 + y1) / 2, PLUNGE.z), p = c.attributes.position; if (kind < 2) for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i) - PLUNGE.z, p.getX(i) - PLUNGE.x), w = Math.sin(a * 3 + p.getY(i) * .3 + kind * 2) * .16; p.setX(i, p.getX(i) + Math.cos(a) * w); p.setZ(i, p.getZ(i) + Math.sin(a) * w); } return paint(c, new THREE.Color(kind / 4, 0, 0)); };
  yield; const g2 = merge([veil(1.55, 1.75, -.2, 38.5, 0), veil(1.0, 1.45, -.2, 38.5, 1), veil(5.4, 2.2, -.1, 37, 2, 40), veil(3.4, 1.9, -.1, 37, 2, 32), paint(new THREE.CircleGeometry(3.6, 32).rotateX(Math.PI / 2).translate(PLUNGE.x, CAVE.y + 38.3, PLUNGE.z), new THREE.Color(.75, 0, 0)), ...dayHole(), paint(new THREE.CylinderGeometry(.25, 2.3, 11.6, 32, 8, true).translate(NEST[0], CAVE.y + 5.7, NEST[1]), new THREE.Color(1.5, 0, 0)), paint(new THREE.CylinderGeometry(.12, 1.2, 11.6, 24, 8, true).translate(NEST[0] - .2, CAVE.y + 5.7, NEST[1] + .15), new THREE.Color(1.5, 0, 0))]);
  const fall2 = new THREE.Mesh(g2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: wind, uDay: SHAFT_LIGHT },
    vertexShader: 'varying vec3 w; varying vec2 vUv; varying float kind; attribute vec3 color; void main(){ w = (modelMatrix * vec4(position, 1.0)).xyz; vUv = uv; kind = color.r * 4.0; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uDay; varying vec3 w; varying vec2 vUv; varying float kind;
      float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float wrap(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float a = mod(i.x, n), b = mod(i.x+1.0, n); return mix(mix(hash(vec2(a,i.y)), hash(vec2(b,i.y)), f.x), mix(hash(vec2(a,i.y+1.0)), hash(vec2(b,i.y+1.0)), f.x), f.y); }
      void main(){ float h = w.y - ${CAVE.y.toFixed(1)}; vec2 q = w.xz - vec2(${PLUNGE.x.toFixed(1)}, ${PLUNGE.z.toFixed(1)}); vec3 v = normalize(cameraPosition - w); vec3 c; float brow = smoothstep(.04, .6, abs(dot(normalize(vec3(v.x, 0.0, v.z)), normalize(vec3(q.x, 0.0, q.y)))));      // no hard edges where a curtain turns away
        if (kind < 1.5) {                              // speeds up as it falls, so it is stretched thinner lower down
          float y = sqrt(max(0.0, 41.0 - h)) * 2.6, t = uTime * 3.4, a = wrap(vec2(vUv.x * 34.0, y*1.1 - t + kind*9.0), 34.0), b = wrap(vec2(vUv.x * 90.0, y*2.4 - t*1.8), 90.0), s = a*.62 + b*.38;
          float body = smoothstep(.46, .86, s) * .8 + .07; c = vec3(.42,.68,.84) * body * (.16 + uDay * (.35 + .65 * smoothstep(4.0, 34.0, h))) * (kind < .5 ? .62 : .8); c += vec3(.5,.75,.9) * smoothstep(2.2, 0.0, h) * .16 * (s + .3); c *= brow; }
        else if (kind < 2.5) {                         // the shaft of light: strongest through the middle, broken into slanting rays
          vec3 n = normalize(vec3(q.x, 0.0, q.y)); float mid = pow(abs(dot(normalize(vec3(v.x, 0.0, v.z)), n)), 2.4), rays = .55 + .45 * wrap(vec2(vUv.x * 18.0 + sin(uTime*.05)*2.0, uTime*.12), 18.0) + .3 * wrap(vec2(vUv.x * 44.0, uTime*.2), 44.0);
          c = uDay * vec3(.62,.86,1.0) * mid * rays * (.03 + .13 * smoothstep(0.0, 34.0, h)) * smoothstep(0.0, 3.0, h); }
        else if (kind > 5.5) {                         // a thin beam over the nest in the den
          vec3 n = normalize(vec3(w.x - (${NEST[0].toFixed(1)}), 0.0, w.z - (${NEST[1].toFixed(1)}))); c = uDay * vec3(.62,.80,1.0) * pow(abs(dot(normalize(vec3(v.x, 0.0, v.z)), n)), 2.0) * smoothstep(2.5, 7.0, distance(cameraPosition, w)) * (.07 + .16 * h / 12.0) * (.5 + .6 * wrap(vec2(vUv.x * 16.0, uTime * .08), 16.0)); }
        else if (kind > 3.5) {                         // the gap where daylight comes in, and its beam
          float edge = length(vUv - .5) * 2.0 + (wrap(vec2(atan(vUv.y - .5, vUv.x - .5) / 6.28318 * 9.0 + 9.0, 3.0), 9.0) - .5) * .5; c = kind < 4.5 ? uDay * vec3(1.0,.95,.80) * 1.3 * smoothstep(.95, .35, edge) * smoothstep(2.6, 5.0, distance(cameraPosition, w)) : uDay * vec3(1.0,.92,.74) * .16 * smoothstep(2.0, 5.0, distance(cameraPosition, w)) * smoothstep(0.0, 1.0, vUv.y) * (.6 + .4 * wrap(vec2(vUv.x * 14.0, uTime * .1), 14.0)); }
        else { float r = length(q), a = atan(q.y, q.x) / 6.28318; float s = wrap(vec2((a + log(r + .2)*.4 - uTime*.2) * 12.0, r*2.0 + uTime), 12.0); c = uDay * vec3(.75,.92,1.0) * (.55 + .8 * s) * smoothstep(3.6, 1.0, r); }
        gl_FragColor = vec4(c * smoothstep(.4, 2.4, distance(cameraPosition, w)), 1.0); }` }));
  fall2.renderOrder = 5; fall2.frustumCulled = false; add(fall2);
}
// All the cave's ponds lie level, so one mirrored picture serves them all.
const caveMirrorCam = new THREE.PerspectiveCamera(), MIRROR = { matrix: new THREE.Matrix4(), target: null };
function* caveWater(add) {
  const list = []; for (const [x, z, r, plunge] of [[PLUNGE.x, PLUNGE.z, PLUNGE.r, 1], ...CAVE.ponds]) {
    const g = new THREE.RingGeometry(.01, r * 1.22, 44, 9).rotateX(-Math.PI / 2).translate(x, CAVE.y + POOL_TOP, z), p = g.attributes.position, deep = []; for (let i = 0; i < p.count; i++) deep.push(CAVE.y + POOL_TOP - caveFloor(p.getX(i), p.getZ(i)), plunge ? 1 : 0); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 2)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); list.push(g.toNonIndexed()); yield; }
  MIRROR.target = new THREE.WebGLRenderTarget(480, 270, { type: THREE.HalfFloatType });
  cave.wet = add(new THREE.Mesh(merge(list), new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime: wind, uMirror: { value: MIRROR.target.texture }, uFrom: { value: MIRROR.matrix }, uDay: SHAFT_LIGHT, fogColor: { value: scene.fog.color }, uDrops: caveDrops, uLamp: crystalMat.uniforms.uLamp, uLampColor: crystalMat.uniforms.uLampColor },
    vertexShader: 'attribute vec2 deep; uniform mat4 uFrom; varying vec3 w; varying vec2 vDeep; varying vec4 vM; void main(){ w = position; vDeep = deep; vM = uFrom * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uMirror; uniform float uTime; uniform vec3 uDay, fogColor, uLamp, uLampColor; uniform vec4 uDrops[6]; varying vec3 w; varying vec2 vDeep; varying vec4 vM;
      ${/* the same small noise as the mere */''}
      float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      vec3 noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f), du = 6.0*f*(1.0-f); float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1)); return vec3(a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y, du * (vec2(b-a, c-a) + (a-b-c+d)*u.yx)); }
      void main(){
        vec2 s = noise(w.xz*.9 + uTime*.05).yz * .008 + noise(w.xz*3.0 - uTime*.09).yz * .006; vec2 q = w.xz - vec2(${PLUNGE.x.toFixed(1)}, ${PLUNGE.z.toFixed(1)}); float r = length(q), churn = vDeep.y;
        vec2 cell = floor(w.xz / 2.7), at = (cell + .5 + (vec2(hash(cell), hash(cell + 9.0)) - .5) * .5) * 2.7;    // a drip falls now and then in each patch
        float rate = .12 + .1 * hash(cell + 3.0), t = fract(uTime * rate + hash(cell + 5.0)) / rate, d = length(w.xz - at), ringR = t * .55;
        s += (w.xz - at) / max(d, .01) * sin((d - ringR) * 26.0) * exp(-pow((d - ringR) * 5.0, 2.0)) * smoothstep(2.1, .3, t) * smoothstep(1.3, .7, d) * .16 * (1.0 - churn);
        for (int i = 0; i < 6; i++) { vec4 e = uDrops[i]; if (e.z > 4.0) continue; vec2 o = w.xz - e.xy; float l = length(o), R = e.z * 1.5; s += o / max(l, .01) * sin((l - R) * 13.0) * exp(-pow((l - R) * 2.4, 2.0)) * .3 * e.w * (1.0 - e.z / 4.0); }
        float froth = 0.0; if (churn > .5) { float n1 = noise(vec2(r * 2.2 - uTime * 1.5, atan(q.y, q.x) * 4.0)).x, n2 = 0.0; for (int k = 0; k < 2; k++) { float ph = fract(uTime * .7 + float(k) * .5), part = 1.0 - abs(2.0 * ph - 1.0); vec2 gone = w.xz - q / max(r, .3) * (ph - .5) * 1.7 + float(k) * 17.3; n2 += part * noise(gone * 4.2).x; s += part * noise(gone * 3.3).yz * .08 * exp(-r * .3); }
          s += q / max(r, .01) * sin(r * 6.5 - uTime * 6.0) * .13 * exp(-r * .42); froth = smoothstep(3.6, .7, r + n1 * 1.1) * smoothstep(.25, .62, n2 + (1.0 - r / 3.6) * .45); }
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), v = normalize(cameraPosition - w); float f = .05 + .95 * pow(1.0 - max(dot(n, v), 0.0), 3.6), far = distance(cameraPosition, w);
        vec2 uv = vM.xy / vM.w + n.xz * vec2(1.0, 1.6) * .22 / (1.0 + far * .06); vec3 refl = texture2D(uMirror, uv).rgb;
        float dep = max(vDeep.x, 0.0); vec3 body = mix(vec3(.007,.040,.058), vec3(.002,.012,.030), smoothstep(.15, 1.2, dep)); body += vec3(.02,.13,.16) * exp(-abs(dep - .06) * 16.0) * .35;     // the shallows hold a little of the glow
        body += churn * uDay * vec3(.10,.26,.30) * exp(-r * .34);
        vec3 c = mix(body, refl * 1.04, clamp(.10 + f * 1.3, 0.0, 1.0)); vec3 l = uLamp - w; float ld = length(l); c += uLampColor * pow(max(dot(reflect(-v, n), l / ld), 0.0), 60.0) * .9 / (1.0 + ld * .2);
        c = mix(c, vec3(.55,.74,.82) * (.18 + uDay * .75), froth * .8);
        float clear = smoothstep(0.0, .05, vDeep.x); gl_FragColor = vec4(mix(c, fogColor, smoothstep(18.0, 62.0, far) * .8), clear * mix(.45 + f * .5, .95, smoothstep(.05, .75, dep)));
        #include <colorspace_fragment>
      }` }))); cave.wet.renderOrder = 3;
}
const mirrorPlane = new THREE.Plane(), clipAt = new THREE.Vector4(), clipQ = new THREE.Vector4();
function caveMirror() {                               // called from draw() just before the world is drawn
  const low = netherSide(), wet = low ? nether.wet : cave.wet; if (!wet || !mine.cave) return; const level = caveLevel(), c = camera, m = caveMirrorCam;
  camera.updateMatrixWorld(); if (c.position.y < level + .02) return;
  // The camera, turned upside down below the water; its near plane is laid along the surface so nothing under it gets in the way.
  m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.makeScale(1, -1, 1).setPosition(0, 2 * level, 0).multiply(c.matrixWorld).multiply(floatFlip); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrix.copy(c.projectionMatrix);
  mirrorPlane.set(UP, -level + .01).applyMatrix4(m.matrixWorldInverse); clipAt.set(mirrorPlane.normal.x, mirrorPlane.normal.y, mirrorPlane.normal.z, mirrorPlane.constant); const e = m.projectionMatrix.elements;
  clipQ.set((Math.sign(clipAt.x) + e[8]) / e[0], (Math.sign(clipAt.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clipAt.multiplyScalar(2 / clipAt.dot(clipQ)); e[2] = clipAt.x; e[6] = clipAt.y; e[10] = clipAt.z + 1 - .002; e[14] = clipAt.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
  MIRROR.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  const w = Math.max(160, worldTarget.width >> 1), h = Math.max(90, worldTarget.height >> 1); if (MIRROR.target.width !== w || MIRROR.target.height !== h) MIRROR.target.setSize(w, h);
  const due = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; m.layers.set(2); m.layers.enable(1); wet.visible = false; const was = sight.value, other = low ? cave.root : nether.root, shown = other.visible; other.visible = false; const spared = nether.loose && low ? [nether.floor, nether.loose, nether.small].filter(o => o.visible) : NONE2; for (const o of spared) o.visible = false; sight.value = -9;      // nothing dissolves in the reflection
  renderer.setRenderTarget(MIRROR.target); renderer.render(scene, m); sight.value = was; wet.visible = true; other.visible = shown; for (const o of spared) o.visible = true; renderer.shadowMap.needsUpdate = due;
}
const floatFlip = new THREE.Matrix4().makeScale(1, -1, 1);       // turned over twice, so faces keep their right side
// Grendel's lair: what he has dragged down here.
function* dressDen(add, R, between) {
  const list = [], room = CAVE.rooms[3], bone = 0xcfc4a4, old = 0x9a8c6c, put = (g, x, z, y, ry, rx = 0, rz = 0, s = 1) => list.push(g.applyMatrix4(matrix(V(x, caveFloor(x, z) + y, z), ry, s, rx, rz)));
  const long = (l, c = bone) => merge([paint(new THREE.CylinderGeometry(.022, .026, l, 6).rotateZ(Math.PI / 2), c), ...[-1, 1].flatMap(s => [-1, 1].map(k => paint(new THREE.IcosahedronGeometry(.042, 0).translate(s * l / 2, 0, k * .026), c)))]);
  const skull = (c = bone) => merge([paint(new THREE.IcosahedronGeometry(.12, 1).scale(.88, .95, 1.12), c), paint(new THREE.BoxGeometry(.12, .08, .1).translate(0, -.09, .08), c), paint(new THREE.BoxGeometry(.13, .025, .09).translate(0, -.15, .07), old), ...[-1, 1].map(s => paint(new THREE.IcosahedronGeometry(.034, 0).translate(s * .045, -.005, .108), 0x120e0a)), paint(new THREE.BoxGeometry(.022, .035, .02).translate(0, -.05, .125), 0x120e0a)]);
  const ribs = (n, r) => { const g = [paint(new THREE.CylinderGeometry(.045, .05, n * .17, 6).rotateX(Math.PI / 2).translate(0, r * .96, 0), old)]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) g.push(paint(new THREE.TorusGeometry(r * (1 - Math.abs(i / n - .4) * .5), .028, 5, 9, 2.7).rotateZ(Math.PI / 2 - 2.7).scale(s, 1, 1).translate(0, r * (Math.abs(i / n - .4) * .5), (i - n / 2) * .17), i % 3 ? bone : old)); return merge(g); };
  const heap = NEST;            // the bed: a nest of rushes, hides and bones
  yield; for (let i = 0; i < 90; i++) { if (i % 12 === 0) yield; const a = R() * 6.3, r = 1.2 + R() * 1.5; put(paint(new THREE.BoxGeometry(.05, .035, between(.6, 1.3)), [0x6a5a34, 0x584a2a, 0x7a6a40, 0x463c24][i % 4]), heap[0] + Math.cos(a) * r, heap[1] + Math.sin(a) * r, .05 + R() * .32, -a + between(-.5, .5), between(-.2, .2)); }
  yield; for (const [c, a, r, s] of [[0x4a3524, .3, .4, 1.5], [0x5c4633, 2.2, .7, 1.2], [0x3a2c20, 4.1, .6, 1.3]]) put(paint(new THREE.IcosahedronGeometry(1, 1).scale(s, .16, s * .75), c), heap[0] + Math.cos(a) * r, heap[1] + Math.sin(a) * r, .1, a);
  yield; for (let i = 0; i < 74; i++) { if (i % 6 === 0) yield; const a = R() * 6.3, near = i < 44, r = near ? 2.1 + R() * 2.2 : R() * 10; const x = (near ? heap[0] : room.x) + Math.cos(a) * r, z = (near ? heap[1] : room.z) + Math.sin(a) * r; if (caveGap(x, z) > -.4) continue; if (i % 7 === 0) put(skull(i % 2 ? old : bone), x, z, .1, R() * 6, between(-.5, .3), between(-.6, .6), between(.85, 1.15)); else put(long(between(.25, .62), i % 3 ? bone : old), x, z, .035 + R() * (near ? .14 : 0), R() * 6, 0, between(-.25, .25)); }
  yield; put(ribs(9, .62), room.x + 3.6, room.z - 6.6, .02, .7, 0, .16); put(ribs(7, .42), room.x - 1.8, room.z + 7.2, 0, 2.2, 0, -.3); put(ribs(8, .5), heap[0] + 3.4, heap[1] - 2.2, 0, 1.4, 0, 1.2);
  // Arms of men who came looking: a split shield, bent swords, a helm, mail in a rusted heap.
  const sword = c => merge([paint(new THREE.BoxGeometry(.055, .012, .85), c), paint(new THREE.BoxGeometry(.24, .03, .04).translate(0, 0, -.44), 0x6a4a20), paint(new THREE.CylinderGeometry(.016, .016, .17, 6).rotateX(Math.PI / 2).translate(0, 0, -.54), 0x2c1c12), paint(new THREE.IcosahedronGeometry(.03, 0).translate(0, 0, -.64), 0x6a4a20)]);
  yield; put(sword(0x6e6a66), room.x + 1.2, room.z + 2.4, .03, 1.1); put(sword(0x7a5a44), heap[0] + 2.6, heap[1] + 1.8, .05, 3.9, .06); put(sword(0x6e6a66), room.x + 5.4, room.z - 2, .4, .4, 1.15);
  yield; for (const [x, z, ry, rx] of [[room.x - 1.5, room.z - 1.6, .4, .08], [heap[0] + 1.2, heap[1] + 3.1, 2.2, -.9]]) put(merge([paint(new THREE.CylinderGeometry(.44, .44, .04, 14, 1, false, 0, 4.9), 0x5a2a1c), paint(new THREE.TorusGeometry(.44, .022, 5, 14, 4.9).rotateX(Math.PI / 2).rotateY(0), 0x5b5652), paint(new THREE.SphereGeometry(.09, 8, 5).scale(1, .6, 1).translate(0, .03, 0), 0x6a645c)]), x, z, .08 + Math.abs(rx) * .35, ry, rx);
  yield; put(merge([paint(new THREE.SphereGeometry(.15, 9, 6, 0, 6.3, 0, 1.6), 0x6b655e), paint(new THREE.TorusGeometry(.15, .016, 5, 10).rotateX(Math.PI / 2), 0x4c4640), paint(new THREE.BoxGeometry(.03, .12, .02).translate(0, -.05, .15), 0x4c4640)]), room.x + 2.2, room.z - 3.4, .07, .8, .5, .4);
  const m = new THREE.Mesh(yield* mergeSlowly(list), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: 0x10141c })); m.receiveShadow = true; add(m); caveSolids.push([room.x + 3.6, room.z - 6.6, .8], [heap[0] + 3.4, heap[1] - 2.2, .5]);
}

// ----- Building it a little at a time while you play, or at once if somebody is falling in -----
function growCave(ms) {
  if (cave.built) return; cave.work ||= buildCave(); const until = performance.now() + ms;
  while (performance.now() < until) if (cave.work.next().done) { cave.built = true; cave.work = null; cave.root.traverse(m => { m.matrixAutoUpdate = false; }); break; }
}
// Once built, each part is drawn once onto the world's picture before the real one covers it, one a frame, so the graphics card has it all ready before anybody falls in.
const warmth = { list: null, cam: null, busy: false };
function warmCave() {
  if (warmth.busy) return;
  if (!warmth.list) { warmth.cam = new THREE.PerspectiveCamera(55, 1, .1, 200); warmth.cam.position.set(PLUNGE.x, CAVE.y + 5, PLUNGE.z + 9); warmth.cam.layers.set(2); warmth.list = [...cave.root.children].flatMap(m => [[m, true], [m, false]]); warmth.list.push([cave.crystals, false, true]); MIRROR.target.setSize(Math.max(160, worldTarget.width >> 1), Math.max(90, worldTarget.height >> 1)); return; }
  const next = warmth.list.shift(); if (!next) { cave.warm = true; return; }
  const [m, prepare, mirrored] = next, hidden = cave.root.children.filter(o => o !== m && o.visible), due = renderer.shadowMap.needsUpdate, old = renderer.getRenderTarget(), culled = m.frustumCulled;
  cave.root.visible = true; for (const o of hidden) o.visible = false; m.frustumCulled = false; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(mirrored ? MIRROR.target : worldTarget);
  if (prepare) { warmth.busy = true; renderer.compileAsync(m, warmth.cam, scene).then(() => { warmth.busy = false; }, () => { warmth.busy = false; }); } else renderer.render(scene, warmth.cam);
  renderer.setRenderTarget(old); renderer.shadowMap.needsUpdate = due; m.frustumCulled = culled; for (const o of hidden) o.visible = true; cave.root.visible = false;
}
// ----- Walking down here -----
const DEN_MARGIN = .55;
function walkCave(a) {
  if (a.z < -400) return walkGem(a);                   // hook: emerald
  if (a.fall) return;
  if (a.z > NETHER.z) return walkNether(a);            // hook: nether
  for (let i = 0; i < 3; i++) { const g = caveOpen(a.x, a.z) + DEN_MARGIN; if (g <= 0) break; const e = .15, gx = caveOpen(a.x + e, a.z) - caveOpen(a.x - e, a.z), gz = caveOpen(a.x, a.z + e) - caveOpen(a.x, a.z - e), l = Math.hypot(gx, gz) || 1; a.x -= gx / l * g; a.z -= gz / l * g; }
  for (const [x, z, r] of caveSolids) { const dx = a.x - x, dz = a.z - z, m = r + .22 * (a.girth || .55) / .55; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d < m && d > .001) { a.x = x + dx / d * m; a.z = z + dz / d * m; } }
  const bed = caveFloor(a.x, a.z), top = CAVE.y + POOL_TOP; a.base ??= bed;
  if (!isPlayer(a)) { const dx = a.x - PLUNGE.x, dz = a.z - PLUNGE.z, d = Math.hypot(dx, dz) || 1; if (d < 4.6) { a.x = PLUNGE.x + dx / d * 4.6; a.z = PLUNGE.z + dz / d * 4.6; } a.base += (bed - a.base) * .3; return; }
  if (bed < top && inPool(a.x, a.z)) settle(a, top, bed); else { a.swim = false; a.wet = 0; a.base += (bed - a.base) * .3; }
  if (a.wet > .05 && a.y < .1 && a.speed > .3) { a.step = (a.step || 0) + a.speed * .025; if (a.step > .7) { a.step = 0; caveRing(a.x, a.z, a.swim ? .55 : .3); } }
  if (a.y > .1) { let h = 1.9; while (h < 40 && caveShape(a.x, a.base + h, a.z) < -.5) h += .4; if (a.y > h - 1.9) { a.y = Math.max(0, h - 1.9); a.vy = Math.min(0, a.vy); } }     // heads do not go through the roof
}
// ----- The way out: a hole you would take for a badger's, low in a mossy outcrop -----
const HOLE = (() => { const { x, z, turn } = CAVE.exit, s = Math.sin(turn), c = Math.cos(turn); return { x, z, turn, at: (ax, az) => [x + ax * c + az * s, z - ax * s + az * c], to: (X, Z) => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c] }; })();
let rockAt = null;                                       // the shape of the rock round the hole, to keep the camera out of it
const crawl = { k: 0, way: 0, wait: 0 };                  // the moment of dark while you crawl through
{
  const stones = [[-1.5, .5, -1.2, 1.35], [1.45, .55, -1.1, 1.4], [0, 1.15, -1.7, 1.55], [-2.5, .2, -.5, .85], [2.45, .25, -.3, .9], [.6, 1.9, -2.2, 1.05], [-1.1, 1.5, -2.6, 1.15], [0, .5, -3.4, 1.7], [-.95, .25, .05, .62], [1.0, .2, .1, .66]];
  const outcrop = (x, y, z) => { let d = 9; for (const [a, b, c, r] of stones) d = blend2(d, Math.hypot((x - a) * .92, (y - b) * 1.15, z - c) - r, .35); d += lump3(x * 1.1, y * 1.6, z * 1.1) * .16 + lump3(x * 2.7, y * 3, z * 2.7) * .06; const hole = Math.max(Math.hypot(x * .95, (y - .3) * 1.02) - .66, -1.75 - z); return blend2(-d, hole, .12); };       // below 0 is open air, as in the cave
  rockAt = (X, y, Z) => { const [x, z] = HOLE.to(X, Z); return outcrop(x, y - crawl.rock.position.y, z); };
  const run = carve(outcrop, [-4.2, -.5, -5.6], [4.2, 3.9, 1.8], .24, .5, (p, a) => p[a * 3 + 1] > -.42); let step; while (!(step = run.next()).done);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(step.value.pos, 3)); g.setIndex(step.value.idx); g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, col = [], uv = [], c = new THREE.Color(), grey = new THREE.Color(0x7e7a70), moss = new THREE.Color(0x4f6b2c), dark = new THREE.Color(0x050506);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = n.getY(i), k = lump3(x * 1.4, y * 1.4, z * 1.4); c.copy(grey).multiplyScalar(.85 + k * .2).lerp(moss, melt(up + k * .5 + (y < .35 ? .25 : 0), .2, .75) * .92); if (Math.hypot(x * .95, y - .3) < .8 && z > -2.1 && z < .25) c.lerp(dark, melt(-z, .1, .75)); col.push(c.r, c.g, c.b); const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i)); uv.push((up > .7 ? x : ax > az ? z : x) / 2.2, (up > .7 ? z : y) / 2.2); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const rock = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: caveRockTex, vertexColors: true, flatShading: true })); rock.position.set(HOLE.x, rise(HOLE.x, HOLE.z), HOLE.z); rock.rotation.y = HOLE.turn; rock.castShadow = rock.receiveShadow = true; scene.add(rock);
  rock.geometry.computeBoundingSphere(); rock.userData.range = 72; rock.boundingSphere = rock.geometry.boundingSphere.clone().translate(rock.position); rock.frustumCulled = false; far.push(rock); crawl.rock = rock;      // its sphere is in world places, for cullOutdoors
  for (const [x, , z, r] of stones) if (Math.abs(x) > .8 || z < -1) { const [X, Z] = HOLE.at(x, z); solids.push([X, Z, r * .86]); }
}
function useHole(dt) {                                  // called every frame: the crawl in or out
  const a = mine; crawl.wait -= dt;
  if (crawl.way) {
    crawl.k += dt * 3; a.speed = Math.min(a.speed, .9);
    if (crawl.k >= 1.15 && !cave.built && crawl.way < 0) { growCave(25); crawl.k = 1.15; return; }      // wait in the dark until there is a cave
    if (crawl.k >= 1.15) { crawl.k = 1; const out = crawl.way > 0; crawl.way = 0; crawl.wait = 1.2; a.y = a.vy = 0; a.swim = false; a.wet = 0;
      if (out) { a.cave = false; [a.x, a.z] = HOLE.at(0, 2); a.base = 0; a.heading = heading = HOLE.turn; yaw = HOLE.turn + 1.2; pitch = .24; view.rock = 3; }
      else { a.cave = true; const e = CREVICE[3], b = CREVICE[2]; a.x = e[0] + (b[0] - e[0]) * .3; a.z = e[1] + (b[1] - e[1]) * .3; a.base = caveFloor(a.x, a.z); a.heading = heading = Math.atan2(b[0] - e[0], b[1] - e[1]); yaw = heading + Math.PI; view.rock = 2; }
      view.base = a.base; view.blend = 0; if (sound.ctx && sound.on) play('cloth', .4, .8); }
    return;
  }
  crawl.k = Math.max(0, crawl.k - dt * 1.6); if (crawl.wait > 0 || a.y > .3 || a.down > 0 || a.fall || menu) return;
  if (a.cave) { if (a.x > -178 && a.z < 70 && creviceAt(a.x, a.z).along > 2.86) crawl.way = 1; }
  else { const [x, z] = HOLE.to(a.x, a.z); if (Math.abs(x) < .6 && z > -1 && z < .42) crawl.way = -1; }
}
const caveHaze = new THREE.Color(0x081526), caveUp = new THREE.Color(0x3f62a0), caveDown = new THREE.Color(0x101c30), caveSun = new THREE.Color(0x8fb6e8);
// Every frame down here, in place of everything outdoors.
function updateCave(dt, time) {
  if (updateGem(dt, time)) { cave.root.visible = nether.root.visible = false; return; }      // hook: emerald
  const a = mine; if (!cave.warm && !menu && !a.cave && (cave.idle = (cave.idle || 0) + dt) > 4) { const near = Math.hypot(a.x - LAKE.x, a.z - LAKE.z) < 115 || Math.hypot(a.x - HOLE.x, a.z - HOLE.z) < 100; if (cave.built) { if (near) warmCave(); } else if (near || cave.idle > 40) growCave(near ? 2.5 : 1); }
  useHole(dt); cave.root.visible = !!a.cave && !(nether.built && a.z > 108); nether.root.visible = false; for (const d of caveDrops.value) d.z += dt; if (!a.cave) { if (cave.was) { cave.was = false; for (const l of candleLights) l.color.set(0xff9a3c); camera.fov = 55; camera.updateProjectionMatrix(); } return; }
  if (!cave.built) growCave(1e9); updateNether(dt, time);      // hook: nether
  if (!cave.was) { cave.was = true; bits.layers.enable(2); spots.layers.enable(2); puddleMesh.layers.enable(2); for (const l of [far, chunks]) for (const m of l) m.visible = false; }
  scene.fog.color.copy(caveHaze); scene.fog.near = 12; scene.fog.far = 64; hemi.color.copy(caveUp); hemi.groundColor.copy(caveDown); hemi.intensity = 1.15; sun.color.copy(caveSun); sun.intensity = .75; netherLight(); sunAt.set(1.6, 14, 1.2);
  SHAFT_LIGHT.value.setRGB(.86, .90, .84).lerp(tmpColor.setRGB(.16, .24, .42), day.dark).multiplyScalar(1 - .1 * Math.sin(time * .6) * Math.sin(time * .23)); cave.air.material.uniforms.uHigh.value = worldTarget.height;
  // The three lamps: torches first, then the nearest crystals.
  const torches = [mine, ...bodies()].filter(b => b.cave && b.torchUp > .05 && !b.dead).slice(0, 2); for (const l of cave.lamps) l.gap = (l.at.x - a.x) ** 2 + (l.at.z - a.z) ** 2; cave.lamps.sort((p, q) => p.gap - q.gap);
  crystalMat.uniforms.uLampColor.value.setScalar(0);
  candleLights.forEach((light, i) => {
    const t = torches[i], l = cave.lamps[i - torches.length];
    if (t) { light.color.set(0xff9a3c); light.position.copy(torchLight(t)); light.distance = 23; light.decay = .72; light.intensity = t.torchUp * 5 * (1 + Math.sin(time * 13) * .05 + Math.sin(time * 29) * .04); if (!i) { crystalMat.uniforms.uLamp.value.copy(light.position); crystalMat.uniforms.uLampColor.value.copy(light.color).multiplyScalar(light.intensity * .3); } }
    else if (l) { light.color.copy(l.color); light.position.copy(l.at); light.distance = 10; light.decay = 1.3; light.intensity = l.power * (l.day ? 1 - .55 * day.dark : 1) * melt(l.gap, 100, 20) * (.9 + .1 * Math.sin(time * .7 + l.at.x)); }
    else light.intensity = 0;
  });
}
