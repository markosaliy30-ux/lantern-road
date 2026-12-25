// ---------- The east country: the ground ----------
// Bare ground in 64 m pieces that all share two shapes (fine near the player, plain further off). Everything lying in it, roads with
// their ruts, footpaths, river banks, heath, leaf mould and bare rock on steep slopes, is painted by the shader from two small pictures of the plan.
const eastGround = [];                                 // pieces of ground, left out beyond the haze
// How wooded a place is, 0 to 1: the floor is leaf mould there.
const eastShade = (x, z) => typeof eastWoods === 'function' ? clamp(eastWoods(x, z), 0, 1) : 0, eastHeath = (x, z) => typeof heathAt === 'function' ? heathAt(x, z) : 0;      // both from 09a-eastwood.js
const EAST_CROSSINGS = [];                             // every bridge: { x, z, dx, dz (along the way), long, wide, end, top, wood }. Filled below, built in 10-ua-river.js
const eastHorizon = new THREE.Color(), eastLook = { tGuide: { value: null }, tCover: { value: null }, tDirt: { value: townMaterials.dirt.map }, uHorizon: { value: eastHorizon }, uNear: { value: 300 }, uOpen: { value: 0 } };
// The far haze: nothing vanishes quite into it, and beyond it the hills stand as blue shapes that pale towards the sky.
const eastFog = `#ifdef USE_FOG
    float thick = smoothstep(fogNear, fogFar, vFogDepth);
    #ifdef EAST_FAR
      gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uHorizon, smoothstep(fogFar * .85, 830.0, vFogDepth)), thick * .93); gl_FragColor.rgb = mix(uHorizon, gl_FragColor.rgb, uOpen);
    #else
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, thick * mix(1.0, .93, uOpen));
    #endif
  #endif`;
const eastFar = (material, own = 'attribute float own;') => {      // for shapes seen beyond the haze: left out where the real thing is drawn
  const before = material.onBeforeCompile; material.defines = { ...material.defines, EAST_FAR: 1 };
  material.onBeforeCompile = s => {
    before(s); Object.assign(s.uniforms, eastLook); if (!s.fragmentShader.includes('uniform vec3 uHorizon')) s.fragmentShader = 'uniform vec3 uHorizon; uniform float uOpen;\n' + s.fragmentShader.replace('#include <fog_fragment>', eastFog);
    s.vertexShader = own + ' varying float vOwn; varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = 'uniform float uNear; varying float vOwn; varying vec3 vAt;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if (vOwn > .99 && distance(cameraPosition.xz, vAt.xz) < uNear) discard;');
  };
  const key = material.customProgramCacheKey?.() || ''; material.customProgramCacheKey = () => 'eastfar' + key; return material;
};
const eastTurf = far => {
  const m = new THREE.MeshLambertMaterial({ map: turfTexture });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, eastLook);
    s.vertexShader = 'varying vec2 vPlace; varying vec3 vLie;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.0)).xz; vMapUv = vec2(vPlace.x, -vPlace.y) / 7.0;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + (far ? 'vLie = vec3(position.y, -normal.xz / max(normal.y, .2));' : 'vLie = hill;')).replace('#include <uv_vertex>', '');
    s.fragmentShader = `varying vec2 vPlace; varying vec3 vLie; uniform sampler2D tGuide, tCover, tDirt; uniform vec3 uHorizon; uniform float uOpen;\n` + SCORCH + `
      void eastGround(inout vec3 c, float fine) {
        vec2 p = floor(vPlace * 18.29 + .5) / 18.29, at = (p - vec2(${HILL.x}.0, ${HILL.z}.0)) / vec2(${HILL.n * HILL.step}.0, ${HILL.m * HILL.step}.0);
        vec4 g = texture2D(tGuide, at), k = texture2D(tCover, at);
        float h1 = ruinHash(floor(p * 18.29 + .5)), h2 = ruinHash(floor(vPlace * 9.14)), j1 = (h1 - .5) * fine, j2 = (h2 - .5) * fine, loose = g.a - .5, steep = length(vLie.yz);
        // Meadow, dry down and lush hollow, in soft steps.
        float dry = floor((k.r + loose * .30 + j1 * .16) * 7.0) / 6.0;
        c *= 1.0 + loose * .45; c *= mix(vec3(.74, .92, .86), mix(vec3(1.02, 1.0, .9), vec3(2.0, 1.34, .92), smoothstep(.42, .9, dry)), smoothstep(.1, .42, dry));
        float heath = step(.5, k.b + loose * .5 + j2 * .7); c = mix(c, h2 > .62 ? vec3(.13, .055, .085) : h1 > .5 ? vec3(.085, .07, .035) : vec3(.06, .075, .03), heath * (.62 + .25 * fine));
        float wood = smoothstep(.35, .7, k.g + loose * .4 + j2 * .35); c = mix(c, h2 > .66 ? vec3(.135, .075, .032) : h1 > .45 ? vec3(.075, .058, .026) : vec3(.05, .072, .024), wood * .8);
        // Bare rock where it is too steep for turf, in ledges.
        float bare = smoothstep(.66, .84, steep + k.a * .3 + loose * .5 + j2 * .16);
        if (bare > .0) {
          float ledge = vLie.x * .8 + loose * 3.0 + sin(p.x * .21) * .5 + sin(p.y * .17) * .5, band = fract(ledge), id = ruinHash(vec2(floor(ledge), floor((p.x + p.y) * .35 + ruinHash(vec2(floor(ledge), 3.0)) * 9.0)));
          vec3 r = mix(vec3(.155, .150, .135), vec3(.275, .262, .235), id) * (.86 + h2 * .28 * fine + .14 * (1.0 - fine)); r *= band < .16 ? .55 : band > .86 ? 1.25 : 1.0; if (h1 > .9) r *= mix(1.0, .72, fine);
          r = mix(r, c * 1.05, step(.62, band) * step(.45, id) * .75);      // turf holding on to the ledges
          c = mix(c, r, step(.5, bare + j1 * .6) * .5 + bare * .5);
        } else if (steep > .4 && h2 > .955) c = mix(c, vec3(.2, .19, .17), fine);
        // The river: shingle on the banks, mud and gravel below the water.
        float bank = g.b * 18.0 - 6.0, off = bank + loose * 1.6 + j2 * 1.1;
        if (off < 1.25 && bank < 4.0) { vec3 s = h2 > .74 ? vec3(.30, .275, .225) : h2 > .5 ? vec3(.185, .16, .125) : h2 < .14 ? vec3(.09, .08, .065) : vec3(.16, .12, .072); c = mix(c, mix(vec3(.17, .145, .1), s, .35 + .65 * fine), step(off, 1.05 + j1)); if (bank < .2) c *= mix(.42, 1.0, smoothstep(-1.4, .2, bank)); }
        // Roads and footpaths: ruts, a green ridge between them, and edges the grass has nibbled at.
        float s = (g.r * 255.0 - 128.0) / 34.0, near = g.g * 12.75; if (near > 1.2) s = max(abs(s), near / 1.75);      // between two roads the side flips from left to right: no false road there
        float e = abs(s) + j2 * .34 + loose * .5;
        if (near < 4.6 && e < 1.7) {
          vec3 d = texture2D(tDirt, vec2(p.x * .022, p.y * .03)).rgb * (.92 + h1 * .16); float mid = abs(s);
          d *= 1.0 - .36 * smoothstep(.17, .05, abs(mid - .5 + loose * .12)); d *= 1.0 + .16 * smoothstep(.3, .1, abs(mid - .82)); if (h2 > .985) d = mix(d, vec3(.2, .175, .14), fine * .8);
          if (mid < .2 + loose * .5 && h1 > .3) d = mix(d, c, .75);
          c *= mix(vec3(1.0), vec3(1.22, 1.06, .74), smoothstep(1.7, 1.2, e)); c = mix(c, d, e < 1.0 ? 1.0 : mix(1.0 - smoothstep(1.0, 1.3, e), step((e - 1.0) / .34, h1), fine));
        }
      }\n` + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat fine = 1.0 - smoothstep(18.0, 70.0, length(vViewPosition)); eastGround(diffuseColor.rgb, fine);')
      .replace('#include <color_fragment>', '#include <color_fragment>' + burntGround).replace('#include <fog_fragment>', eastFog);
  };
  m.customProgramCacheKey = () => 'eastturf'; return m;
};
{
  const { n, m, step } = HILL, X = i => HILL.x + (i + .5) * step, Z = j => HILL.z + (j + .5) * step, half = 8;
  // ----- Bridges: where a way and the river cross -----
  for (const w of [...EAST_ROADS, ...EAST_PATHS]) {
    let from = -1; w.path.forEach(([x, z], i) => {
      const wet = riverGap(x, z) < 0; if (wet && from < 0) from = i; if (from < 0 || wet && i < w.path.length - 1) return;
      const mid = Math.round((from + i) / 2), a = w.path[Math.max(0, mid - 2)], b = w.path[Math.min(w.path.length - 1, mid + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), wood = w.wide < .8; let [cx, cz] = w.path[mid];
      const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, reach = s => { let t = 0; while (t < 16 && riverGap(cx + dx * t * s, cz + dz * t * s) < 0) t += .25; return t; }, p = reach(1), q = reach(-1); cx += dx * (p - q) / 2; cz += dz * (p - q) / 2; riverGap(cx, cz); const top = riverTopHere();
      EAST_CROSSINGS.push({ name: w.name, x: cx, z: cz, dx, dz, long: (p + q) / 2 + (wood ? 2.6 : 3.4), wide: wood ? .75 : w.wide + .55, top, end: top + (wood ? 1 : DECK), rise: wood ? .22 : .62, wood }); from = -1;
    });
  }
  // ----- The two pictures of the plan -----
  const guide = new Uint8Array(n * m * 4), gap = new Float32Array(n * m).fill(99), side = new Float32Array(n * m).fill(9);
  for (const w of [...EAST_ROADS, ...EAST_PATHS]) for (let i = 1; i < w.path.length; i++) {
    const [a, b] = w.path[i - 1], [c, d] = w.path[i], U = c - a, V = d - b, L = U * U + V * V || 1, R = 9, end = i === 1 || i === w.path.length - 1;
    const i0 = Math.max(0, Math.ceil((Math.min(a, c) - R - HILL.x) / step)), i1 = Math.min(n - 1, Math.floor((Math.max(a, c) + R - HILL.x) / step)), j0 = Math.max(0, Math.ceil((Math.min(b, d) - R - HILL.z) / step)), j1 = Math.min(m - 1, Math.floor((Math.max(b, d) + R - HILL.z) / step));
    for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) {
      const x = X(u) - a, z = Z(v) - b, t = (x * U + z * V) / L, k = clamp(t, 0, 1), g = Math.hypot(x - U * k, z - V * k), id = u + v * n; if (g - w.wide >= gap[id]) continue;
      gap[id] = g - w.wide; side[id] = g / w.wide * (end && (t < 0 || t > 1) ? 1 : Math.sign(U * z - V * x) || 1);
    }
  }
  const cover = new Uint8Array(162 * 128 * 4), wild = (x, z) => smooth(-z, 330, 430);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = i + j * n, x = X(i), z = Z(j), edge = i < 2 || j < 2 || i > n - 3 || j > m - 3, r = edge || x < 440 - 80 || x > 560 ? 30 : riverGap(x, z); guide.set([clamp(128 + side[k] * 34, 0, 255), clamp((gap[k] + 1.7) * 20, 0, 255), clamp((r + 6) / 18 * 255, 0, 255), clamp(128 + (knolls(x / 7, z / 7) * .55 + knolls(x / 17, z / 17) * .6) * 110, 0, 255)], k * 4); }
  for (let j = 0; j < 128; j++) for (let i = 0; i < 162; i++) {
    const x = HILL.x + (i + .5) * half, z = HILL.z + (j + .5) * half, up = rise(x, z), f = wild(x, z), a = knolls(x / 130, z / 130), b = knolls(x / 52 + 7, z / 52), low = x > 330 && x < 570 ? 1 - smooth(riverFar(x, z).gap, 6, 60) : 0;
    cover.set([255 * clamp(.44 + .3 * a + .2 * b + smooth(up, 14, 34) * .3 * (1 - f * .6) - low * .35, 0, 1), 255 * eastShade(x, z), 255 * eastHeath(x, z), 255 * f * smooth(up, 26, 44) * .8], (i + j * 162) * 4);
  }
  const picture = (d, w, h) => { const t = new THREE.DataTexture(d, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  eastLook.tGuide.value = picture(guide, n, m); eastLook.tCover.value = picture(cover, 162, 128);
  // ----- The pieces -----
  const B = 64, mat = eastTurf(false), here = (x, z) => x > -318 && (z < -274 || x > 146 || x > 132 && Math.abs(z + 8) < 18);
  const shape = (C, keep) => {                         // a square of ground in steps of C metres; its outer edge always goes in steps of 4, so neighbours fit
    const pos = [], nor = [], idx = [], N = B / C, snap = (i, j) => (j === 0 || j === N) && C < 4 ? i - i % 2 : i;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pos.push(snap(i, j) * C, 0, snap(j, i) * C); nor.push(0, 1, 0); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (keep && !keep((i + .5) * C, (j + .5) * C)) continue; const a = i + j * (N + 1); (i + j) % 2 ? idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2) : idx.push(a, a + N + 2, a + 1, a, a + N + 1, a + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(B / 2, 0, B / 2), 58); return idx.length ? g : null;
  };
  const near = shape(2), plain = shape(4);
  for (let x = -344; x < 930; x += B) for (let z = -640; z < 384; z += B) {
    const all = here(x + 1, z + 1) && here(x + B - 1, z + 1) && here(x + 1, z + B - 1) && here(x + B - 1, z + B - 1), own = all ? null : shape(4, (a, b) => here(x + a, z + b)); if (!all && !own) continue;
    const o = new THREE.Mesh(all ? plain : own, mat); o.position.set(x, 0, z); o.receiveShadow = true; o.renderOrder = 8; o.userData.lod = all; o.visible = false; eastGround.push(o); scene.add(o);
  }
  eastGround.near = near; eastGround.plain = plain;
  // ----- The land beyond: one wide sheet of far hills, with the edge of the haze between it and the real ground -----
  const line = (...parts) => parts.flatMap(([a, b, k]) => Array.from({ length: k }, (_, i) => a + (b - a) * i / k)).concat(parts[parts.length - 1][1]);
  const xs = line([-1150, -318, 17], [-318, 146, 20], [146, 928, 36], [928, 936, 1], [936, 1750, 17]), zs = line([-1450, -640, 17], [-640, -632, 1], [-632, -274, 17], [-274, 376, 28], [376, 384, 1], [384, 1200, 16]), pos = [], own = [], idx = [], W = xs.length;
  const peaks = (x, z) => { const a = 1 - Math.abs(knolls(x / 210, z / 210)), b = knolls(x / 90, z / 90 + 4); return 8 + (22 + 80 * smooth(-z, 640, 1150) + 46 * smooth(x, 950, 1500) + 22 * smooth(z, 480, 1000)) * (a * a * 1.15 + .28 * b) + 12 * (knolls(x / 330, z / 330) + 1); };
  for (const z of zs) for (const x of xs) {
    const out = Math.hypot(Math.max(-318 - x, 0, x - 936), Math.max(-640 - z, 0, z - 384)), old = !here(x, z) && out === 0 || x <= -318 && z > -300; let y;
    if (old) y = -7; else if (out === 0) y = rise(clamp(x, -314, 934), clamp(z, -638, 380)) - .4; else { const t = smooth(out, 0, 150); y = rise(clamp(x, -312, 934), clamp(z, -638, 380)) * (1 - t) + peaks(x, z) * t; }
    const hem = !old && out === 0 && x < 937 && (x > 927 && x < 929 || z > 375 && z < 377 || z > -633 && z < -631); if (hem) y -= 2.5;      // tucked under the edge of the real ground
    pos.push(x, y, z); own.push(out === 0 && !old && !hem && x < 936 && z < 384 && z > -640 || old && x < -150 ? 1 : 0);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = i + j * W; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  const sheet = new THREE.Mesh(g, eastFar(eastTurf(true))); sheet.renderOrder = 10; sheet.frustumCulled = false; sheet.userData.foot = { x: 9999, z: 9999 };
  // What can be made out from far away: the city on its rise, the old keep and the great house.
  const boxes = [], tone = (g, hex) => { const q = paint(g, hex); q.setAttribute('own', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count).fill(1), 1)); boxes.push(q.toNonIndexed()); };
  const block = (x, z, w, h, d, turn = 0, up = 0, hex = 0x8d8574) => tone(new THREE.BoxGeometry(w, h + 3, d).translate(0, h / 2 - 1.5 + up, 0).rotateY(turn).translate(x, rise(x, z), z), hex), spike = (x, z, r, h, up, hex = 0x59463c) => tone(new THREE.ConeGeometry(r, h, 6).translate(x, rise(x, z) + up + h / 2, z), hex);
  { const { x, z } = MARCH.sites.oakhaven; for (let i = 0; i < 20; i++) { const a = i / 20 * TURN; block(x + Math.cos(a) * 78, z + Math.sin(a) * 78, 2.4, 7, 25, -a); if (i % 2) { block(x + Math.cos(a) * 78, z + Math.sin(a) * 78, 6, 11, 6, -a); if (i % 4 === 1) spike(x + Math.cos(a) * 78, z + Math.sin(a) * 78, 5, 6, 11); } }
    // Oakhaven as it is built in 10-v-oakhaven: the walls and round towers, the cathedral, the keep, the town hall and the roofs between them.
    const C = [[-80, -2], [-76, -28], [-59, -55], [-36, -73], [-12, -80], [2, -80], [29, -76], [55, -60], [73, -37], [80, -12], [80, 2], [76, 28], [59, 55], [36, 73], [12, 80], [-2, 80], [-29, 76], [-55, 60], [-73, 37], [-80, 12]]; C.forEach(([a, b], i) => { const [c, d] = C[(i + 1) % C.length], l = Math.hypot(c - a, d - b); block(x + (a + c) / 2, z + (b + d) / 2, 2.8, 6.4, l, Math.atan2(c - a, d - b), 0, 0x8d8674); block(x + a, z + b, 5, 9.6, 5, i, 0, 0x8d8674); spike(x + a, z + b, 4, 4.6, 9.6); });
    aside(4242, () => { for (let a = -60; a < 62; a += 13) for (let b = -58; b < 62; b += 12) if (Math.hypot(a, b) < 66 && !(a > -22 && a < 60 && b > -34 && b < 18)) { const h = between(5, 7.5), w = between(8, 11), X = x + a, Z = z + b; block(X, Z, w, h, 8, 0, 0, 0xa8977a); tone(new THREE.ConeGeometry(6.6, 4, 4).rotateY(.785).translate(X, rise(X, Z) + h + 2, Z), 0x7a4632); } });
    block(x + 40, z - 24, 34, 15, 11, 0, 0, 0x9a9484); for (const q of [-29.5, -18.5]) { block(x + 21.5, z + q, 5.4, 24, 5.4, 0, 0, 0x9a9484); spike(x + 21.5, z + q, 3.8, 15, 24, 0x4a5458); } spike(x + 46.5, z - 24, 3, 16, 17, 0x4a5458); block(x + 37, z - 56, 12, 18, 12, 0, 0, 0x8d8674); block(x - 12, z - 18, 12, 10, 8, 0, 0, 0xa8977a); block(x - 12, z - 18, 4, 15, 4, 0, 0, 0xa8977a); spike(x - 12, z - 18, 3.4, 7, 15); }
  { const { x, z } = MARCH.sites.keep; block(x, z, 13, 17, 13, .4, 0, 0x77736a); block(x + 5, z - 4, 5, 22, 5, .4, 0, 0x77736a); block(x - 14, z + 6, 16, 6, 3, .7, 0, 0x77736a); }
  { const x = 778, z = 21, r = 0x66748c, c = 0xe0d4b8; block(x, z, 45, 9.6, 19, 0, 0, c); block(x, z, 41, 3.3, 15, 0, 9.6, r); for (const e of [-1, 1]) { block(x + e * 27.2, z, 9.5, 5, 12, 0, 0, c); for (const a of [10.5, 19.2]) for (const b of [-4, 4]) block(x + e * a, z + b, 1.5, 4.4, 1.1, 0, 12.4, c); } for (const e of [-1, 1]) block(x, z + e * 9.6, 14, 12, 2.4, 0, 0, c); tone(new THREE.SphereGeometry(3.3, 8, 4, 0, 6.3, 0, 1.6).translate(x, rise(x, z) + 15.6, z), 0x5f9a8a); block(723.4, 33, 5, 5, 21, 0, 0, r); }      // hook: hall (as built in 10-y-goldcrest)
  const towns = new THREE.Mesh(mergeGeometries(boxes), eastFar(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); towns.renderOrder = 9; towns.frustumCulled = false; towns.userData.foot = { x: 9999, z: 9999 };
  for (const o of [sheet, towns]) { o.visible = false; scene.add(o); } eastGround.beyond = [sheet, towns];
  // The first metres of the road lie on the old land's own ground.
  const p = EAST_ROADS[0].path.filter(([x]) => x < 137), sp = [], uv = [], nor = [], si = [];
  p.forEach(([x, z], i) => { const w = 1.45 * (1 + .1 * Math.sin(x * .9)); for (const e of [-1, 0, 1]) { sp.push(x, .012, z + w * e); uv.push(x * .022, (z + w * e) * .03); nor.push(0, 1, 0); } if (i) for (const e of [0, 1]) { const k = (i - 1) * 3 + e; si.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); sg.setIndex(si);
  const strip = new THREE.Mesh(sg, townMaterials.dirt); strip.receiveShadow = true; strip.userData.range = 60; strip.geometry.computeBoundingSphere(); strip.boundingSphere = strip.geometry.boundingSphere; scene.add(strip); far.push(strip);
  const flat = new THREE.Matrix4().makeScale(0, 0, 0);      // and no grass of the old meadow grows on them
  for (const c of [...chunks, ...far]) if (c.isInstancedMesh) { const e = c.instanceMatrix.array; let cut = false; for (let i = 0; i < c.instanceMatrix.count; i++) { const x = e[i * 16 + 12] + c.position.x, z = e[i * 16 + 14] + c.position.z; if (x > 113 && x < 137 && Math.abs(z + 8) < 1.35) { flat.setPosition(x, -3, z); c.setMatrixAt(i, flat); cut = true; } } if (cut) c.instanceMatrix.needsUpdate = true; }
}
// How far out into the east somebody is, 0 to 1: there the haze stands further off.
const eastOpen = (x, z) => Math.max(smooth(x, 150, 360), smooth(-z, 290, 410) * (x > -318 ? 1 : 0));
function updateEast(dt, time) {
  const at = player.position, seen = !mine.cave && !vale.shown, k = seen ? eastOpen(at.x, at.z) * (doomsday.ruined ? .3 : 1) : 0, fog = scene.fog;
  skyLook.haze.value = k > 0 ? eastHorizon : fog.color; eastHorizon.copy(fog.color);
  if (k > 0) { fog.near *= 1 + 1.6 * k; fog.far *= 1 + 1.5 * k; fog.color.lerp(skyLook.top.value, .24 * k); }
  const range = Math.min(fog.far * 1.03, 330), high = day.view > .02; eastLook.uOpen.value = high ? 1 : smooth(k, 0, .35); eastLook.uNear.value = Math.min(fog.far, 320);
  for (const o of eastGround.beyond) o.visible = seen && (k > .01 || high);
  for (const o of eastGround) { const X = o.position.x + 32 - camera.position.x, Z = o.position.z + 32 - camera.position.z, d = Math.sqrt(X * X + Z * Z); o.visible = seen && d - 45 < range; if (o.userData.lod) o.geometry = d < 76 ? eastGround.near : eastGround.plain; }
  updateRiver(dt, time); updateOakhaven(dt, time);      // hook: oakhaven
}
