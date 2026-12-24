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
// The lake's edge, in metres from the water: turf, then pebbles, then mud that darkens as it goes under.
const SHORE = `
      if (vShore < 5.0) {
        vec2 dot8 = floor(at * 18.29), big = floor(at * 9.14 + .5); float h1 = fract(sin(dot(dot8, vec2(12.9, 78.2))) * 43758.5), h2 = fract(sin(dot(big, vec2(39.3, 11.1))) * 24634.6);
        float off = vShore + sin(at.x * .7 + sin(at.y * .5) * 2.0) * .55 + (h1 - .5) * .9;
        vec3 mud = vec3(.115, .078, .042) * (.85 + h1 * .3), stones = h2 > .72 ? vec3(.30, .27, .22) : h2 > .5 ? vec3(.19, .165, .13) : h2 < .12 ? vec3(.10, .085, .07) : vec3(.17, .125, .075) * (.85 + h1 * .3);
        vec3 bank = off < .35 ? mud : stones; bank = mix(bank, vec3(.018, .034, .024) * (.8 + h1 * .4), smoothstep(-.3, -9.0, vShore) * .9);
        if (off < 1.9 + h1 * .8) diffuseColor.rgb = bank;
      }`;
// The same ground after 22h-nuke-world.js: ash and streaks of soot running away from ground zero; in the crater layers of
// baked earth, and on its floor a skin of glass with fire in the cracks. Only worked out while uRuin.x says so.   // hook: nuke
const SCORCH = `uniform vec4 uRuin;
  float ruinHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float ruinNoise(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(ruinHash(i), ruinHash(i + vec2(1, 0)), f.x), mix(ruinHash(i + vec2(0, 1)), ruinHash(i + vec2(1, 1)), f.x), f.y); }
  void scorch(inout vec3 c, inout vec3 glow, vec2 w) {
    vec2 d = w - uRuin.zw; float r = length(d), k = r / ${NUKE.hole.toFixed(1)}, a = atan(d.y, d.x), grain = ruinHash(floor(w * 9.14)), old = dot(c, vec3(.4, .5, .1));
    float drift = ruinNoise(w * .16) * .6 + ruinNoise(w * .7) * .4, ray = ruinNoise(vec2(a * 14.0, r * .035)) * .65 + ruinNoise(vec2(a * 43.0, r * .06)) * .35;
    vec3 ash = drift > .62 ? vec3(.135, .122, .108) : drift > .42 ? vec3(.066, .055, .046) : vec3(.030, .024, .020);
    ash = mix(ash, ray > .56 ? vec3(.018, .014, .012) : ray < .36 ? vec3(.15, .13, .11) : ash, smoothstep(190.0, 60.0, r) * .75);
    c = ash * (.62 + old * 3.2 + grain * .3);
    if (grain > .985) glow += vec3(.9, .2, .03) * uRuin.y * step(.55, drift);
    if (k > 1.12) return;
    float edge = k + (drift - .5) * .22, band = floor(fract(edge * 9.0) * 3.0);
    vec3 wall = (band < 1.0 ? vec3(.095, .058, .038) : band < 2.0 ? vec3(.052, .036, .028) : vec3(.12, .085, .058)) * (.6 + ruinNoise(vec2(a * 60.0, r * .5)) * .55 + grain * .22);
    float gully = ruinNoise(vec2(a * 17.0, r * .05)) * .6 + ruinNoise(vec2(a * 41.0, r * .09)) * .4, steep = smoothstep(.42, .62, k) * smoothstep(1.06, .92, k);      // the walls: washed out in gullies, and lit from one side
    wall *= mix(1.25, (.30 + 1.9 * smoothstep(.28, .72, gully)) * (1.0 - .62 * dot(d / max(r, .1), normalize(vec2(15.0, 5.0)))), steep);
    float melt = smoothstep(.72, .5, edge);
    c = mix(c, wall, smoothstep(1.1, .98, edge)); c = mix(c, vec3(.022, .030, .028) * (.6 + grain * .5 + step(.93, grain) * 3.0), melt);
    if (edge > .86) return;
    vec2 q = w * .34 + vec2(ruinNoise(w * .8), ruinNoise(w * .8 + 7.0)) * .55, id = floor(q); float n1 = 9.0, n2 = 9.0;      // plates of glass: how near the crack between two of them
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = id + vec2(i, j); float l = distance(q, g + .15 + .7 * vec2(ruinHash(g), ruinHash(g + 31.0))); if (l < n1) { n2 = n1; n1 = l; } else n2 = min(n2, l); }
    float crack = n2 - n1, hot = uRuin.y * smoothstep(.84, .15, edge + (1.0 - uRuin.y) * .25);
    glow += (crack < .05 ? vec3(1.25, .52, .12) : crack < .12 ? vec3(.85, .17, .025) : crack < .24 ? vec3(.24, .035, .006) : vec3(.05, .008, .002)) * hot;
    c *= 1.0 - .5 * hot;
  }\n`;
const burntGround = '\n      if (uRuin.x > .5) scorch(diffuseColor.rgb, totalEmissiveRadiance, vPlace);';
// Large stepped patches of lusher and drier colour, so the texture never looks repeated.
const turf = (material, shore = false) => {
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 at = floor(vMapUv * 128.0) / 128.0 * 7.0;
      float patchy = sin(at.x*.31 + sin(at.y*.23)*1.5) * sin(at.y*.27) + sin(at.x*.11 + at.y*.17);
      patchy += (fract(sin(dot(floor(vMapUv * 128.0), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .5;
      diffuseColor.rgb *= patchy > .75 ? vec3(1.2, 1.08, .82) : patchy < -.7 ? vec3(.82, .93, .95) : vec3(1.0);${shore ? SHORE : ''}`).replace('#include <color_fragment>', '#include <color_fragment>' + burntGround); s.fragmentShader = 'varying vec2 vPlace;\n' + SCORCH + s.fragmentShader;      // hook: nuke
    s.vertexShader = 'varying vec2 vPlace;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.0)).xz;');      // hook: nuke
    if (shore) { s.vertexShader = 'attribute float shore; varying float vShore;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = shore;'); s.fragmentShader = 'varying float vShore;\n' + s.fragmentShader; }
  };
  material.customProgramCacheKey = () => 'turf' + shore;
  return material;
};
// How finely an 8 m square of ground is cut, and how much the ground is pressed down under roads laid on it.
const pressed = (x, z) => {
  const flat = Math.abs(rise(x + 2, z) - rise(x, z)) + Math.abs(rise(x, z + 2) - rise(x, z)) + Math.abs(rise(x - 2, z) - rise(x, z)) + Math.abs(rise(x, z - 2) - rise(x, z)) < .004; if (flat) return 0;
  return Math.abs(x) < 2.7 && z < 85 && z > ARENA.gate ? .06 : laneGap(x, z) < 1.6 || passGap(x, z) < 1.2 || inField(x, z, -1.2) || onTrack(x, z, .3) ? .05 : 0;
};
function groundCut(cx, cz) {                           // middle of the square: is it level, nearly level or rolling?
  const h = (a, b) => rise(cx + a, cz + b), [p, q, r, s] = [h(-4, -4), h(4, -4), h(4, 4), h(-4, 4)]; let bend = 0, road = false;
  for (let a = -4; a <= 4; a += 2) for (let b = -4; b <= 4; b += 2) { const u = a / 8 + .5, v = b / 8 + .5; bend = Math.max(bend, Math.abs(h(a, b) - (p * (1 - u) + q * u) * (1 - v) - (s * (1 - u) + r * u) * v)); road ||= pressed(cx + a, cz + b) > 0; }
  return road || bend > .035 ? 4 : bend > .006 ? 2 : 1;
}
// The outline of the land, clockwise from its north-west corner.
const RIM = [[NOOK.x0, NOOK.z0], [NOOK.x1, NOOK.z0], [NOOK.x1, SHIRE.z0], [SHIRE.x1, SHIRE.z0], [SHIRE.x1, SHIRE.z1], [MERE.x1, SHIRE.z1], [MERE.x1, MERE.z1], [MERE.x0, MERE.z1],
  [MERE.x0, MERE.z0], [SHIRE.x0, MERE.z0], [SHIRE.x0, NOOK.z1], [NOOK.x0, NOOK.z1]];
// How far the drawn ground dips below the plain at the lake: a short bank, a bowl about 3 m deep, and the whirlpool's hole.
function lakeBed(x, z) {
  if (x > -190) return 0;
  const gap = lakeGap(x, z); if (gap > 1.4) return 0;
  return -.5 * smooth(1.4 - gap, 0, 1.9) - 2.5 * smooth(-gap, 0, 15) - 9 * (1 - smooth(whirlGap(x, z), LAKE.mouth, LAKE.mouth * 2.2));
}
// ---------- Ground: pixel-art turf with holes for the ponds ----------
const lands = [];                                      // pieces of bare ground, left out once the haze has swallowed them
// Laid in 8 m squares, each cut finer where the ground is not flat. Where a coarse square meets a fine one,
// its edge takes the fine one's points, so there are never cracks.
{
  const B = 8, W = (LAND.x1 - LAND.x0) / B, D = (LAND.z1 - LAND.z0) / B, cuts = new Uint8Array(W * D), TILE = 9;
  const place = (i, j) => [LAND.x0 + i * B, LAND.z0 + j * B], cut = (i, j) => i < 0 || j < 0 || i >= W || j >= D ? 0 : cuts[i + j * W];
  const pools = PONDS.map(p => { const r = p.r * 1.24, lo = [p.x - r - LAND.x0, p.z - r - LAND.z0].map(v => Math.floor(v / B)), hi = [p.x + r - LAND.x0, p.z + r - LAND.z0].map(v => Math.ceil(v / B)); return { p, i0: lo[0], j0: lo[1], i1: hi[0], j1: hi[1] }; });
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    const [x, z] = place(i, j), cx = x + B / 2, cz = z + B / 2; if (!inLand(cx, cz)) continue;
    const gap = cx < -190 ? lakeGap(cx, cz) : 99;
    cuts[i + j * W] = Math.abs(gap) < 9 || whirlGap(cx, cz) < 12 ? 8 : gap < 0 ? 4 : groundCut(cx, cz);
  }
  const tiles = new Map(), mat = turf(new THREE.MeshLambertMaterial({ map: turfTexture }), true);
  const tileOf = (i, j) => { const id = Math.floor(i / TILE) + ',' + Math.floor(j / TILE); return tiles.get(id) || tiles.set(id, { pos: [], idx: [], known: new Map() }).get(id); };
  const point = (t, x, z) => { const id = Math.round(x * 16) * 100000 + Math.round(z * 16); let k = t.known.get(id); if (k === undefined) { k = t.pos.length / 3; t.pos.push(x, lakeBed(x, z) - pressed(x, z), z); t.known.set(id, k); } return k; };
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    const n = cut(i, j); if (!n || pools.some(q => i >= q.i0 && i < q.i1 && j >= q.j0 && j < q.j1)) continue;
    const t = tileOf(i, j), [x, z] = place(i, j), s = B / n, at = (u, v) => point(t, x + u * s, z + v * s);
    const need = [cut(i, j - 1), cut(i + 1, j), cut(i, j + 1), cut(i - 1, j)].map(m => Math.max(1, m / n));
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      if (whirlGap(x + (a + .5) * s, z + (b + .5) * s) < LAKE.mouth * .7) continue;          // open: the way down
      const more = [b === 0 ? need[0] : 1, a === n - 1 ? need[1] : 1, b === n - 1 ? need[2] : 1, a === 0 ? need[3] : 1];
      if (Math.max(...more) === 1) { const p = at(a, b), q = at(a + 1, b), r = at(a + 1, b + 1), o = at(a, b + 1); (a + b + i + j) % 2 ? t.idx.push(p, o, q, q, o, r) : t.idx.push(p, r, q, p, o, r); continue; }
      const ring = [], mid = at(a + .5, b + .5);
      more.forEach((m, e) => { for (let k = 0; k < m; k++) { const f = k / m; ring.push(e === 0 ? at(a + f, b) : e === 1 ? at(a + 1, b + f) : e === 2 ? at(a + 1 - f, b + 1) : at(a, b + 1 - f)); } });
      ring.forEach((p, k) => t.idx.push(mid, ring[(k + 1) % ring.length], p));
    }
  }
  const lay = g => {
    const p = g.attributes.position, uv = [], nor = [], shore = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), wet = x < -186, dx = wet ? lakeBed(x + .5, z) - lakeBed(x - .5, z) : 0, dz = wet ? lakeBed(x, z + .5) - lakeBed(x, z - .5) : 0, l = Math.hypot(dx, 1, dz);
      uv.push(x, -z); nor.push(-dx / l, 1 / l, -dz / l); shore.push(wet ? lakeGap(x, z) : 99);
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('shore', new THREE.Float32BufferAttribute(shore, 1));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 8; g.computeBoundingSphere(); lands.push(m); scene.add(m);
  };
  for (const t of tiles.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); g.setIndex(t.idx); lay(g); }
  for (const { p, i0, j0, i1, j1 } of pools) {         // round a pond: one piece with a hole in it
    const [x0, z0] = place(i0, j0), [x1, z1] = place(i1, j1), edge = [], walk = (ax, az, bx, bz) => { const n = Math.hypot(bx - ax, bz - az) / 2; for (let k = 0; k < n; k++) edge.push(new THREE.Vector2(ax + (bx - ax) * k / n, -(az + (bz - az) * k / n))); };
    walk(x0, z1, x1, z1); walk(x1, z1, x1, z0); walk(x1, z0, x0, z0); walk(x0, z0, x0, z1);
    const shape = new THREE.Shape(edge); shape.holes.push(new THREE.Path(Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2, r = rim(p, a); return new THREE.Vector2(p.x + Math.cos(a) * r, -(p.z + Math.sin(a) * r)); })));
    lay(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2));
  }
}
seed = 1233690879;                                    // the layout below depends on this: the texture must not shuffle the map
