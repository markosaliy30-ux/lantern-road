// ---------- Meadow, heath and undergrowth of the east country ----------
// The east is far too wide to plant beforehand. One set of patches travels with the player: a patch that falls behind is
// planted again in front, always with the same plants in the same place, and nobody sees it, for it happens beyond the end of the grass.
// 1. What grows where is worked out square by square (16 m) into a small picture of the land round the player, `lay4`:
//    r how high the grass stands, g its hue from lush to dry, b flowers, a damp and shade (for fireflies).
// 2. The blades (`sward`) are the same patches of blades as in the old land; the graphics card reads that picture for each blade.
// 3. Flowers, ferns, heather, reeds, tall grass and toadstools are set out plant by plant for each square; stones, logs and berry bushes stand in fixed lists.
const PLOT = 16, PLOTS = 8, WIDE4 = PLOT * PLOTS;      // squares of 16 m, eight each way
const lay4 = new THREE.DataTexture(new Uint8Array(WIDE4 * WIDE4 * 4), WIDE4, WIDE4); lay4.wrapS = lay4.wrapT = THREE.RepeatWrapping; lay4.minFilter = lay4.magFilter = THREE.LinearFilter; lay4.needsUpdate = true; lay4.clone = () => lay4;
const eastMow = [];                                    // others may have a say: (x, z) => 0 bare .. 1 meadow, or undefined for no opinion. The last word counts
const lushSites = { stones: 1, keep: 1 };              // places with grass right up to their middle
const flowerAt = (x, z) => smooth(Math.sin(x * .047 - z * .022 + .5) * Math.cos(z * .041 + x * .013) + .35 * Math.sin(x * .11 + z * .09 + 2) + .15 * Math.sin(x * .27 - z * .21), .22, .78);      // sheets of flowers on the downs
const soil4 = [0, 0, 0, 0];                            // the answer of groundOf()
function groundOf(x, z) {
  const out = soil4; out[0] = out[1] = out[2] = out[3] = 0; if (x < 133 && z > -262 || !inEast(x, z, -40)) return out;
  const river = riverGap(x, z), road = roadGap(x, z), way = roadGap.near.path; let h = smooth(river, .05, 1.3); if (way >= 0) h *= smooth(road - EAST_ROADS[way].wide, -.15, 1.7);
  h *= smooth(footGap(x, z), .3, 1.3); if (h > 0) for (const k in MARCH.sites) { const s = MARCH.sites[k], d = Math.hypot(x - s.x, z - s.z); if (d < s.r * .8 + 5 && !lushSites[k]) h *= smooth(d, s.r * .8 - 1, s.r * .8 + 5); }
  if (h > 0 && farmAt(x, z, -.4)) h = 0;
  for (const f of eastMow) { const k = f(x, z); if (k !== undefined) h = k; }
  if (h > 0) { for (const b of blocksAt(x, z)) if (x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35) h = 0; for (const [a, b, r] of eastBare) h *= smooth(Math.hypot(x - a, z - b), r - .6, r + .8); }
  const wood = greatWood(x, z), fell = highFell(x, z), heath = heathAt(x, z), n = Math.sin(x * .31) * Math.sin(z * .27) + Math.sin(x * .11 + z * .17), damp = Math.max(1 - smooth(river, 2, 16), wood * .55);
  out[0] = h * (.66 + .1 * Math.sin(x * .19 - z * .13) + .1 * Math.sin(x * .057 + z * .071)) * (1 - .42 * wood) * (1 - .3 * fell) * (1 - .38 * smooth(flowerAt(x, z), .3, .9) * (1 - wood) * (1 - heath));
  out[1] = clamp((n - 1.1 * wood + fell * .7 + .35 * Math.sin(x * .023 - z * .031) + 2.6) / 5.2, 0, 1);
  out[2] = h * (1 - wood * .8) * (1 - heath) * (.13 + .87 * flowerAt(x, z)) * (1 - fell * .5); out[3] = damp; out.wood = wood; out.fell = fell; out.heath = heath; out.river = river; out.high = h; return out;
}

// ----- The blades -----
const sward = [], SWARD = 12, SWARDS = 9;
{
  const blade = tileKit.grass[0].clone(), m = new THREE.Object3D(), per = 3900, kits = [];
  const mat = patchy(windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .52, .08, true, false, 'blade')), before = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    before(s); s.uniforms.tLay = { value: lay4 }; const from = 'if (uRuin.x > .5) up *='; if (!s.vertexShader.includes(from)) throw Error('windy() has changed');
    s.vertexShader = 'uniform sampler2D tLay;\n' + s.vertexShader.replace(from, `
      vec4 lay = textureLod(tLay, foot.xz / ${WIDE4}.0, 0.0); float chance = fract(float(gl_InstanceID) * .618034 + .37);
      up *= min(lay.r * 1.5, 1.35) * smoothstep(chance * .5, chance * .5 + .12, lay.r);
      { float hue = floor((lay.g * 5.2 - 2.6) * 1.1 + 1.4 + fract(chance * 17.3) * .9); vColor.rgb *= hue < .5 ? vec3(.78, .9, 1.0) : hue < 1.5 ? vec3(1.0) : hue < 2.5 ? vec3(1.12, 1.06, .9) : vec3(1.45, 1.12, .75); }
      ` + from);
  }; mat.customProgramCacheKey = () => 'sward';
  blade.userData = { thin: tileKit.grass[0].userData.thin.clone(), away: 1.5 }; blade.userData.thin.userData = { whole: blade }; blade.computeBoundingBox(); blade.userData.thin.boundingBox = blade.boundingBox;
  aside(5151, () => { for (let k = 0; k < 2; k++) {
    const kit = new THREE.InstancedBufferAttribute(new Float32Array(per * 16), 16); let x = 0, z = 0; const places = [];
    for (let i = 0; i < per; i++) { if (i % 14 === 0) { x = between(-SWARD / 2, SWARD / 2); z = between(-SWARD / 2, SWARD / 2); } places.push([x + between(-.17, .17), z + between(-.17, .17)]); }
    for (let i = per - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [places[i], places[j]] = [places[j], places[i]]; }
    places.forEach(([x, z], i) => { m.position.set(x, 0, z); m.rotation.set(between(-.2, .2), rand() * 6.3, between(-.2, .2)); m.scale.setScalar(between(.45, 1.25)); m.updateMatrix(); m.matrix.toArray(kit.array, i * 16); }); kits.push(kit);
  } });
  for (let i = 0; i < SWARDS * SWARDS; i++) {
    const o = new THREE.InstancedMesh(blade, mat, 0); o.instanceMatrix = kits[i % 2]; o.boundingSphere = new THREE.Sphere(V(0, .3, 0), SWARD * .72); o.receiveShadow = true; o.layers.set(1); o.matrixAutoUpdate = false; o.visible = false;
    o.userData = { total: per, all: per, center: V(1e6, .4, 1e6), holy: true, kit: kits[i % 2] }; scene.add(o); chunks.push(o); sward.push(o);      // holy: 22h-nuke-world.js leaves it standing; the shader burns it to stubble
  }
}
function moveSward(px, pz) {
  const a = Math.round(px / SWARD) - (SWARDS >> 1), b = Math.round(pz / SWARD) - (SWARDS >> 1);
  for (let i = a; i < a + SWARDS; i++) for (let j = b; j < b + SWARDS; j++) {
    const o = sward[(i % SWARDS + SWARDS) % SWARDS * SWARDS + (j % SWARDS + SWARDS) % SWARDS], c = o.userData.center, x = i * SWARD, z = j * SWARD; if (c.x === x && c.z === z) continue;
    if (o.userData.own) { o.userData.own = false; o.instanceMatrix = o.userData.kit; }      // it had been cut down somewhere else (22e-armoury.js)
    o.userData.total = Math.round(o.userData.all * (1 - .45 * greatWood(x, z))); c.set(x, .4, z); o.position.set(x, 0, z); o.rotation.y = ((i * 7 + j * 13) % 4 + 4) % 4 * Math.PI / 2; o.updateMatrix();
  }
}

// ----- Single plants and stones: each kind is one or two draws, filled again as the player moves -----
const strewn = {};
{
  const plantMat = (tall, sway, map = null) => { const m = windy(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...(map ? { alphaTest: .4 } : {}) }), tall, sway, true, false, 'plant'); m.defines = { ...m.defines, REACH: 0 }; return m; };
  const kind = (name, geo, thin, mat, { plot = 0, cap = 900, reach = 46, shadow = false, close = 14 } = {}) => {      // plot: how many may stand in one square; 0: a fixed list
    const make = (g, n, cast) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; m.visible = false; if (mat.userData.pixel) m.layers.set(1); scene.add(m); return m; };
    strewn[name] = { name, plot, reach, close, cap, near: make(geo, thin ? Math.min(cap, 420) : cap, shadow), away: thin ? make(thin, cap, false) : null, store: new Float32Array((plot * PLOTS * PLOTS || 0) * 16), counts: new Uint16Array(PLOTS * PLOTS), fixed: 0, first: true };
  };
  const small = new THREE.Color(), sprig = (h, w, lean, turn, x, z, low, high, top = 1) => {      // a stalk as a slim kite, coloured from foot to tip
    const g = new THREE.BufferGeometry(), p = [-w * .4, 0, 0, w * .4, 0, 0, w, h * .62, lean * .5, -w * .4, 0, 0, w, h * .62, lean * .5, -w, h * .62, lean * .5, -w, h * .62, lean * .5, w, h * .62, lean * .5, 0, h, lean];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    paint(g, (a, y) => small.set(low).lerp(new THREE.Color(high), smooth(y / h, .25, .62 * top)).clone()); return g.rotateY(turn).translate(x, 0, z);
  };
  aside(7117, () => {
    const names = ['daisy', 'poppy', 'corn', 'butter', 'lupine'], soft = plantMat(.55, .06); tileKit.flowers.forEach(([g], i) => kind(names[i], g, coarse(g.index ? g.toNonIndexed() : g, .045), soft, { plot: 150, cap: 2000, close: 9 }));
    kind('fern', forest.fern[0], forest.fern[1], plantMat(.4, .03, forest.fern[2]), { plot: 34, cap: 760, close: 12 });
    const heather = n => merge(Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = .34 * Math.sqrt(i / n), k = n < 20 ? 2.1 : 1; return sprig(between(.2, .36) * (1 - r * .5), .0135 * k, r * .35 + .03, 1.57 - a, Math.cos(a) * r, Math.sin(a) * r, 0x26331a, [0x8f56a0, 0x6f3f86, 0xa8689f, 0x7d4a72][i % 4]); }));
    kind('heather', heather(54), heather(15), plantMat(.4, .025), { plot: 130, cap: 2600, close: 11 });
    const tall = n => merge(Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = .22 * Math.sqrt(i / n), h = between(.7, 1.12), ear = i % 3 === 0; return sprig(h, (ear ? .021 : .014) * (n < 9 ? 1.8 : 1), between(.12, .34), a, Math.cos(a) * r, Math.sin(a) * r, 0x35541c, ear ? 0xd2b368 : 0x9aa748, ear ? 1.4 : 1); }));
    kind('tall', tall(17), tall(7), plantMat(1.05, .11), { plot: 70, cap: 1300, close: 12 });
    kind('reed', tileKit.reed, coarse(tileKit.reed.index ? tileKit.reed.toNonIndexed() : tileKit.reed, .16), plantMat(1.1, .07), { plot: 110, cap: 900, close: 14 });
    const stool = (x, z, s, cap, spots) => [paint(new THREE.CylinderGeometry(.018 * s, .026 * s, .13 * s, 5).translate(x, .065 * s, z), 0xe8dcc0), paint(new THREE.SphereGeometry(.075 * s, 6, 3, 0, 6.3, 0, 1.6).scale(1, .8, 1).translate(x, .115 * s, z), cap), ...(spots ? [.4, 2.5, 4.4].map(a => paint(new THREE.OctahedronGeometry(.013 * s).translate(x + Math.cos(a) * .047 * s, .158 * s, z + Math.sin(a) * .047 * s), 0xfaf3e2)) : [])];
    const toadstools = c => merge([...stool(0, 0, 1.25, c[0], c[2]), ...stool(.13, .05, .8, c[1], c[2]), ...stool(-.06, .13, .65, c[0], c[2]), ...stool(-.12, -.07, .95, c[1], c[2])]);
    kind('toadstool', toadstools([0xc22a1c, 0xd23a22, 1]), null, plantMat(9, 0), { plot: 5, cap: 130, reach: 30 }); kind('mushroom', toadstools([0x9a6a3c, 0xb98a55, 0]), null, strewn.toadstool.near.material, { plot: 7, cap: 160, reach: 30 });
    // Stones and fallen trunks.
    const stony = new THREE.MeshLambertMaterial({ color: 0x7d776a, flatShading: true }), rock = new THREE.DodecahedronGeometry(1, 1), rp = rock.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < rp.count; i++) { v.fromBufferAttribute(rp, i); v.multiplyScalar(1 + .2 * Math.sin(v.x * 4 + v.y * 3) * Math.sin(v.z * 4 + 1)); rp.setXYZ(i, v.x, v.y * .8, v.z); } rock.computeVertexNormals();
    kind('stone', new THREE.IcosahedronGeometry(1, 0).scale(1, .7, 1), null, stony, { plot: 9, cap: 330 }); kind('boulder', rock, null, stony, { cap: 420, reach: 200, shadow: true });
    const log = [], bark = (x, y, z) => tint(0x54422f, .72 + .4 * Math.abs(Math.sin(Math.atan2(z, y - .24) * 7 + x * 1.3)) * (y > .3 ? 1 : .7)).lerp(new THREE.Color(0x5d7434), smooth(y + Math.sin(x * 3 + z * 9) * .1, .36, .5) * .8);
    log.push(paint(new THREE.CylinderGeometry(.23, .28, 3.4, 9, 6, true).rotateZ(Math.PI / 2).translate(0, .22, 0), bark)); for (const s of [-1, 1]) log.push(paint(new THREE.CircleGeometry(s > 0 ? .28 : .23, 9).rotateY(s * Math.PI / 2).translate(s * 1.7, .22, 0), (x, y, z) => Math.hypot(y - .22, z) < .1 ? 0xb08d5c : 0x8d6c42));
    for (const [x, a, l] of [[-.8, .5, .7], [.3, -1.1, .5], [1, .9, .45]]) log.push(paint(limb(V(x, .3, 0), V(x - .15, .3 + Math.cos(a) * l, Math.sin(a) * l), .06, .025), 0x4a3928));
    kind('log', merge(log), null, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { cap: 60, reach: 75, shadow: true });
    // A bramble with ripe berries.
    const bramble = [], leafy = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); for (let i = 0; i < 120; i++) { const d = V(between(-1, 1), between(-.1, 1), between(-1, 1)).normalize(), s = between(.8, 1.05), p = V(d.x * .72 * s, .1 + Math.max(0, d.y) * .78 * s, d.z * .72 * s); bramble.push(paint(new THREE.CircleGeometry(between(.09, .15), 4).scale(1, .72, 1).rotateX(between(-1.4, -.4)).rotateY(Math.atan2(d.x, d.z) + between(-.7, .7)).translate(p.x, p.y, p.z), tint([0x3b6426, 0x4d7a2c, 0x5f8a34][i % 3], .6 + p.y * .6))); if (i % 4 === 0) bramble.push(paint(new THREE.OctahedronGeometry(.04).translate(p.x * 1.08, p.y + .03, p.z * 1.08), i % 8 ? 0xb51f3a : 0x35204e)); }
    leafy.defines = { REACH: 1 }; kind('bramble', merge(bramble), null, leafy, { cap: 90, reach: 90, shadow: true });
  });
}
const brambles = [];                                   // [x, z] of each berry bush, for whoever is hungry (22s-forage.js)
const fixedList = (name, places) => { const k = strewn[name]; k.store = new Float32Array(places.length * 16); k.fixed = places.length; places.forEach(([x, z, s, tilt = 0, y = 0], i) => matrix(V(x, y, z), rand() * 6.3, s, rand() * tilt, rand() * tilt).toArray(k.store, i * 16)); };
aside(31977, () => {
  const stones = [], logs = [], free = (x, z, m) => woodFree(x, z, m) && !treeWithin(x, z, m + .5);
  for (let i = 0; i < 15000; i++) {
    const x = between(-276, 882), z = between(-598, 328), dice = rand(); if (z > -331 && x < 188) continue; const fell = highFell(x, z), wood = greatWood(x, z), rocky = fell * smooth(Math.sin(x * .06 + z * .05) + Math.sin(z * .09 - x * .04), .3, 1.3);
    if (stones.length < 900 && dice < .012 + rocky * .32 && free(x, z, 1.2)) { const s = between(.3, .7) + rand() ** 3 * (1 + fell * 1.3); stones.push([x, z, V(s * between(1, 1.35), s, s), .4, s * .1]); if (s > .55) solids.push([x, z, s]); if (s > 1) for (let k = 0; k < 2; k++) { const a = rand() * 6.3; stones.push([x + Math.cos(a) * s * 1.7, z + Math.sin(a) * s * 1.7, s * between(.25, .5), .5, 0]); } }
    else if (brambles.length < 330 && dice > .8 && dice < .8 + .02 + .12 * copseAt(x, z) + .1 * wood * (1 - wood) * 4 && fell < .5 && free(x, z, 1)) brambles.push([x, z]);
  }
  for (let i = 0; i < 2600 && logs.length < 130; i++) { const x = between(630, 882), z = between(-560, -56); if (greatWood(x, z) > .45 && free(x, z, 1.4)) logs.push([x, z]); }
  fixedList('boulder', stones); fixedList('bramble', brambles.map(([x, z]) => [x, z, between(.8, 1.25)]));
  const L = strewn.log; L.store = new Float32Array(logs.length * 16); L.fixed = logs.length; logs.forEach(([x, z], i) => { const turn = rand() * 6.3, s = between(.8, 1.4); matrix(V(x, -.03, z), turn, s).toArray(L.store, i * 16); for (const d of [-1.3, -.65, 0, .65, 1.3]) solids.push([x + Math.cos(turn) * d * s, z - Math.sin(turn) * d * s, .27 * s]); });
});

// ----- Planting one square -----
let dice4 = 1; const roll4 = () => (dice4 = (dice4 * 16807) % 2147483647) / 2147483647;      // each square has its own row of random numbers
const plotAt = new Array(PLOTS * PLOTS).fill(null), peg4 = new THREE.Object3D();
function setPlant(k, slot, x, z, s, tilt = .12, y = 0) {
  k = strewn[k]; if (k.counts[slot] >= k.plot) return; peg4.position.set(x, y, z); peg4.rotation.set((roll4() - .5) * tilt * 2, roll4() * 6.3, (roll4() - .5) * tilt * 2); peg4.scale.setScalar(s); peg4.updateMatrix(); peg4.matrix.toArray(k.store, (slot * k.plot + k.counts[slot]++) * 16);
}
function* growPlot(i, j) {                             // in small steps, so that no frame has to wait for it at a gallop
  const u = (i % PLOTS + PLOTS) % PLOTS, v = (j % PLOTS + PLOTS) % PLOTS, slot = u * PLOTS + v, d = lay4.image.data, x0 = i * PLOT, z0 = j * PLOT; let most = 0;
  for (let b = 0; b < PLOT; b++) { if (b % 4 === 3) yield; for (let a = 0; a < PLOT; a++) { const g = groundOf(x0 + a + .5, z0 + b + .5), o = ((v * PLOT + b) * WIDE4 + u * PLOT + a) * 4; for (let k = 0; k < 4; k++) d[o + k] = g[k] * 255; most = Math.max(most, g[0], g[3]); } }
  lay4.needsUpdate = true; for (const k in strewn) if (strewn[k].plot) strewn[k].counts[slot] = 0;
  if (most <= 0) return; dice4 = 1 + ((i + 900) * 73856 + (j + 900) * 19349 + 77) % 2147480000; for (let n = 0; n < 5; n++) roll4();
  let cx = 0, cz = 0;
  for (let n = 0; n < 420; n++) {                      // flowers, tall grass, heather, ferns: in little companies of six
    if (n % 84 === 83) yield; if (n % 6 === 0) { cx = roll4() * PLOT; cz = roll4() * PLOT; } const x = x0 + clamp(cx + (roll4() - .5) * 2.6, 0, PLOT), z = z0 + clamp(cz + (roll4() - .5) * 2.6, 0, PLOT), p = roll4(), q = roll4(), s = roll4(), g = groundOf(x, z); if (g[0] <= .12) continue;
    if (g.heath > .25 && p < g.heath * .62) { setPlant('heather', slot, x, z, .85 + s * .75); continue; }
    if (g.wood > .3 && p < g.wood * .16) { setPlant('fern', slot, x, z, .7 + s * .75); continue; }
    const f = g[2], grown = smooth(Math.sin(x * .083 + 2) * Math.cos(z * .071) + .4 * Math.sin(x * .031 + z * .043) + .2 * Math.sin(x * .4 + z * .3), .35, .8) * (1 - g.wood) * g.high;
    if (p < f * .72) { const t = Math.sin(x * .023 + z * .015 + 1) + Math.sin(z * .031 - x * .012) * .8 + (q - .5) * 1.1, name = g.fell > .5 || g.wood > .25 ? (q < .5 ? 'corn' : 'lupine') : f < .2 ? (q < .4 ? 'daisy' : q < .8 ? 'butter' : 'poppy') : t < -.75 ? 'corn' : t < -.05 ? 'daisy' : t < .5 ? 'butter' : t < 1.25 ? 'poppy' : 'lupine'; setPlant(name, slot, x, z, 1 + s * .6); }
    else if (p > 1 - grown * .5 - (g.fell > .3 ? .03 : .006)) setPlant('tall', slot, x, z, .7 + s * .6);
    else if (g.wood > .4 && q < .008) setPlant(s < .4 ? 'toadstool' : 'mushroom', slot, x, z, .9 + s * .6);
    else if (q > .985 - g.fell * .03) setPlant('stone', slot, x, z, .05 + s * s * (.16 + .2 * g.fell), .6);
  }
  if (riverMid(x0 + 8, z0 + 8) < 22) for (let n = 0; n < 900; n++) {      // reeds stand in beds along the banks
    if (n % 180 === 179) yield; if (n % 9 === 0) { cx = roll4() * PLOT; cz = roll4() * PLOT; } const x = x0 + clamp(cx + (roll4() - .5) * 1.1, 0, PLOT), z = z0 + clamp(cz + (roll4() - .5) * 1.1, 0, PLOT), s = roll4(), gap = riverGap(x, z);
    if (gap > .7 || gap < -.9 || footGap(x, z) < 2.5 || Math.sin(x * .13 + z * .19) + Math.sin(z * .23 - x * .07) * .7 < -.1 || roadGap(x, z) < 4.5 || Object.values(MARCH.sites).some(a => Math.hypot(a.x - x, a.z - z) < a.r * .7)) continue; setPlant('reed', slot, x, z, .85 + s * .75, .1, -.05);
  }
}
// ----- Each frame -----
const wilds = { on: false, work: null, x: 1e9, z: 0, way: 0, bx: 1e9, bz: 0, fresh: false }, look4 = V(0, 0, 0);
function fillStrewn(k, cam, dx, dz, always) {          // copy what stands ahead and within reach into what is drawn
  const reach = Math.min(k.reach === 200 ? SEEN[quality].large : k.reach, scene.fog.far) + 3, near2 = k.close * k.close, far2 = reach * reach, A = k.near.instanceMatrix, B = k.away?.instanceMatrix, a = A.array, b = B?.array, S = k.store; let n = 0, m = 0;
  const take = (from, to) => { for (let i = from; i < to; i += 16) {
    const x = S[i + 12] - cam.x, z = S[i + 14] - cam.z, q = x * x + z * z; if (q > far2 || q > 30 && !k.near.castShadow && x * dx + z * dz < Math.sqrt(q) * .42 - 2.5) continue;
    if (!b || q < near2) { if (n >= A.count) continue; for (let c = 0; c < 16; c++) a[n * 16 + c] = S[i + c]; n++; } else if (m < B.count) { for (let c = 0; c < 16; c++) b[m * 16 + c] = S[i + c]; m++; }
  } };
  if (k.fixed) take(0, k.fixed * 16); else for (let s = 0; s < plotAt.length; s++) { const p = plotAt[s]; if (!p || !k.counts[s]) continue; const x = p[0] * PLOT + 8 - cam.x, z = p[1] * PLOT + 8 - cam.z; if (x * x + z * z < (reach + 12) ** 2) take(s * k.plot * 16, (s * k.plot + k.counts[s]) * 16); }
  for (const [o, c, at] of [[k.near, n, A], [k.away, m, B]]) if (o) { o.count = c; o.visible = c > 0; if (c) { at.clearUpdateRanges(); at.addUpdateRange(0, c * 16); at.needsUpdate = true; } }
}
function updateMeadow() {
  const W = wilds, p = player.position, on = !mine.cave && !vale.shown && !indoors && (p.x > 74 || p.z < -205 && p.x > -316) && p.x < 1200;
  if (!on) { if (W.on) { W.on = false; for (const k in strewn) { strewn[k].near.visible = false; if (strewn[k].away) strewn[k].away.visible = false; } } return; }
  if (!W.on) { W.on = true; W.fresh = true; }
  moveSward(p.x, p.z);
  if (doomsday.ruined) { W.fresh = true; for (const k in strewn) { strewn[k].near.visible = false; if (strewn[k].away) strewn[k].away.visible = false; } return; }      // hook: nuke
  // Plant what is missing, the nearest first: one square at a time, in small steps, or all at once after a leap across the map.
  const a = Math.round(p.x / PLOT) - PLOTS / 2, b = Math.round(p.z / PLOT) - PLOTS / 2, leap = Math.hypot(p.x - W.x, p.z - W.z) > 40; if (leap) { W.x = p.x; W.z = p.z; }
  if (W.work) { do { if (W.work.next().done) { W.work = null; W.fresh = true; } } while (leap && W.work); }
  for (let turns = leap ? 64 : W.work ? 0 : 1; turns > 0; turns--) {
    let best = -1, bi = 0, bj = 0, least = 1e9; for (let i = a; i < a + PLOTS; i++) for (let j = b; j < b + PLOTS; j++) { const s = (i % PLOTS + PLOTS) % PLOTS * PLOTS + (j % PLOTS + PLOTS) % PLOTS, q = plotAt[s]; if (q && q[0] === i && q[1] === j) continue; const d = Math.hypot(i * PLOT + 8 - p.x, j * PLOT + 8 - p.z); if (d < least) { least = d; best = s; bi = i; bj = j; } }
    if (best < 0) break; const q = plotAt[best] ||= [0, 0]; q[0] = bi; q[1] = bj; W.work = growPlot(bi, bj); if (leap) { for (const _ of W.work); W.work = null; W.fresh = true; }
  }
  if (!leap) { W.x = p.x; W.z = p.z; }
  const c = camera.position; camera.getWorldDirection(look4); const l = Math.hypot(look4.x, look4.z) || 1, dx = look4.x / l, dz = look4.z / l, way = Math.atan2(dx, dz);
  if (!W.fresh && Math.hypot(c.x - W.bx, c.z - W.bz) < 1.2 && Math.abs(angleGap(way, W.way)) < .1) return; W.bx = c.x; W.bz = c.z; W.way = way; W.fresh = false;
  const down = -look4.y > .75 ? 0 : 1; for (const k in strewn) fillStrewn(strewn[k], c, dx * down, dz * down);
}
