// ---------- Grass and flowers ----------
const tileKit = { grass: null, flowers: [] };        // shapes used again for the farmland
const chunks = [], patchy = m => { m.userData.patchy = true; return m; };                                    // patches that thin out with distance
const CHUNKS = 21, SIZE = HALF * 2 / CHUNKS;
function meadow(geo, material, perChunk, scale, cluster, spread, tint, wide = 1) {      // wide: how many squares share one draw
  const fields = new Map();
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  for (let cx = 0; cx < CHUNKS; cx++) for (let cz = 0; cz < CHUNKS; cz++) {
    const list = [], tints = [];
    let tx, tz;
    for (let i = 0; i < perChunk * 1; i++) {
      if (i % cluster === 0) { tx = -HALF + (cx + rand()) * SIZE; tz = -HALF + (cz + rand()) * SIZE; }
      const x = tx + between(-spread, spread), z = tz + between(-spread, spread);
      if (!clearOfAll(x, z, .3) || laneGap(x, z) < 1.35 || (cluster > 9 && rand() < woods(x, z) * .45)) continue;   // thinner in the shade
      dummy.position.set(x, 0, z);
      dummy.rotation.set(between(-.2, .2), rand() * 6.3, between(-.2, .2));
      dummy.scale.setScalar(between(scale[0], scale[1]));
      dummy.updateMatrix();
      list.push(dummy.matrix.clone());
      if (tint) tints.push(tint(x, z, color).clone());
    }
    if (!list.length) continue;
    // Shuffle, so that drawing only part of the list thins the patch evenly.
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]]; [tints[i], tints[j]] = [tints[j], tints[i]];
    }
    const id = Math.floor(cx / wide) + ',' + Math.floor(cz / wide), f = fields.get(id) || fields.set(id, { list: [], tints: [] }).get(id); f.list.push(...list); f.tints.push(...tints);
  }
  for (const { list, tints } of fields.values()) {
    if (wide > 1) for (let i = list.length - 1; i > 0; i--) { const j = (i * 7919) % (i + 1); [list[i], list[j]] = [list[j], list[i]]; }
    const m = instanced(geo, material, list);
    tints.forEach((c, i) => c && m.setColorAt(i, c));
    m.userData.total = list.length;
    chunks.push(m);
  }
}
{
  const pos = [], col = [], nor = [];
  const point = (t, s) => {
    pos.push(s * .03 * (1 - t * .8), t * .52, t * t * .16); col.push(1, 1, 1); nor.push(0, 1, 0);
  };
  point(0, -1); point(0, 1); point(.5, 1); point(0, -1); point(.5, 1); point(.5, -1); point(.5, -1); point(.5, 1); point(1, -.4); point(.5, 1); point(1, .6); point(1, -.4);
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  blade.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const mat = patchy(windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .52, .08, true, false, 'blade'));
  // Far off a blade is a few dots wide: two triangles do.
  const thin = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(blade.attributes)) thin.setAttribute(name, new THREE.Float32BufferAttribute([0, 1, 10, 0, 10, 8].flatMap(i => [...a.array.slice(i * 3, i * 3 + 3)]), 3));
  blade.userData.thin = thin; thin.userData.whole = blade;
  tileKit.grass = [blade, mat];
  meadow(blade, mat, 2000, [.45, 1.25], 14, .17, (x, z, color) => {  // patches of lush and dry grass
    const n = Math.sin(x * .31) * Math.sin(z * .27) + Math.sin(x * .11 + z * .17);
    const [r, g, b] = [[.78, .9, 1], [1, 1, 1], [1.12, 1.06, .9], [1.45, 1.12, .75]][clamp(Math.floor(n * 1.1 + 1.4 + rand() * .9), 0, 3)];   // four hues, never blended
    return color.setRGB(r, g, b);
  });
}
{
  const stem = (h, lean) => {
    const parts = [paint(limb(V(0, 0, 0), V(lean, h, 0), .009, .006), 0x4d7a2a)];
    for (const s of [-1, 1]) parts.push(paint(new THREE.SphereGeometry(1, 4, 2).scale(.07, .006, .022)
      .translate(s * .06, 0, 0).rotateZ(s * .5).translate(lean * .3, h * (.28 + s * .08), 0), 0x558a30));
    return parts;
  };
  // A curved, cupped petal pointing outward from the flower's centre.
  const petals = (n, len, wide, lift, color, y, x) => Array.from({ length: n }, (_, i) => {
    const g = new THREE.PlaneGeometry(wide, len, 2, 1).rotateX(-Math.PI / 2).translate(0, 0, len / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getZ(k) / len, side = p.getX(k) / wide;
      p.setXYZ(k, p.getX(k) * Math.sin(Math.min(1, t * .8 + .15) * Math.PI) * 1.2, t * lift + side * side * wide * .6, p.getZ(k));
    }
    g.computeVertexNormals(); g.rotateY(i / n * 6.283 + rand() * .2);
    return paint(g.translate(x, y + rand() * .004, 0), color);
  });
  const heart = (r, color, y, x) => paint(new THREE.OctahedronGeometry(r * 1.15).scale(1, .6, 1).translate(x, y, 0), color);
  const daisy = [...stem(.34, .03), ...petals(10, .07, .028, .012, 0xfbf8ee, .34, .03), heart(.022, 0xf2b417, .346, .03)];
  const poppy = [...stem(.45, .05), ...petals(5, .085, .1, .055, 0xd8301c, .45, .05), heart(.02, 0x1c1210, .462, .05)];
  const corn = [...stem(.42, -.04), ...petals(9, .06, .025, .03, 0x3f62d6, .42, -.04), ...petals(6, .032, .016, .024, 0x5b3fb8, .425, -.04)];
  const butter = [...stem(.24, .02), ...petals(5, .038, .042, .022, 0xf6d21f, .24, .02), heart(.01, 0xc98a10, .248, .02)];
  const lupine = [...stem(.62, .02)];                 // a spike of many small blooms
  for (let i = 0; i < 16; i++) {
    const t = i / 16, a = i * 2.4, r = .045 * (1 - t) + .006;
    lupine.push(paint(new THREE.OctahedronGeometry(.031 * (1 - t * .6)).scale(1, .75, 1)
      .translate(.015 + Math.cos(a) * r, .36 + t * .3, Math.sin(a) * r), t > .8 ? 0xc7b2e6 : 0x7a4fc0));
  }
  const mat = patchy(windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .55, .06, true, false, 'plant'));
  [[daisy, 12], [poppy, 7], [corn, 6], [butter, 10], [lupine, 3]].forEach(([g, n]) =>
  { const shape = merge(g); tileKit.flowers.push([shape, mat]); shape.userData.thin = coarse(shape.index ? shape.toNonIndexed() : shape, .03); shape.userData.thin.userData.whole = shape; shape.userData.away = 15; meadow(shape, mat, n, [.75, 1.3], n > 6 ? n / 2 : 5, .55, null, 2); });
}


seed = 169727225;                                     // likewise, for the hills
