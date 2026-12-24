// ---------- The gateway at the end of the road, and the court behind it ----------
const portcullis = { y: 6.2, shut: false };
const PILLARS = [[-9.5, -108, 5.4], [9.5, -108, 5.4], [-9.5, -118, 2.1], [9.5, -118, 5.4], [-9.5, -128, 5.4], [9.5, -128, 1.4]];
const STAND_AT = [4.7, -91.4];                       // where the suit of armour waits
aside(1313, () => {
  const M = townMaterials, piles = { stone: [], wood: [], plain: [], cloth: [] };
  const put = (m, g, color = 0xffffff) => { const c = new THREE.Color(color); if (!g.attributes.color) paint(g, () => c); g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); piles[m].push(g); };
  const box = (m, w, h, d, x, y, z, color, ry = 0, k = .55) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a * k, uv.getY(i) * b * k); });
    put(m, g.rotateY(ry).translate(x, y, z), color);
  };
  const round = (r0, r1, h, x, y, z, color, sides = 18) => { const g = new THREE.CylinderGeometry(r1, r0, h, sides, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r0 * 3.4, uv.getY(i) * h * .55); put('stone', g.translate(x, y, z), color); };
  const DARK = 0x9a94a0, grey = () => new THREE.Color(DARK).multiplyScalar(between(.8, 1.1));
  const G = ARENA.gate, half = ARENA.half;
  // Two great round towers with overhanging tops.
  for (const s of [-1, 1]) {
    const x = s * 6.6;
    round(3.7, 3.1, 1.6, x, .8, G, grey()); round(3.05, 2.8, 11.5, x, 7, G, DARK); round(2.8, 3.35, .8, x, 13.1, G, grey()); round(3.35, 3.35, 1, x, 14, G, DARK);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; box('stone', 1.15, 1, .55, x + Math.sin(a) * 3.08, 15, G + Math.cos(a) * 3.08, grey(), a); }
    for (const y of [4.6, 8.4, 11.2]) for (const a of [0, s * 1.0]) box('plain', .2, 1.1, .1, x + Math.sin(a) * (3.05 - y * .02), y, G + Math.cos(a) * (3.05 - y * .02) - .02, 0x0b0909, a);   // arrow slits
    // Long banners: a black tower on faded red.
    for (let k = 0; k < 7; k++) { const w = 1.5 - (k === 6 ? .5 : 0); box('plain', w, .8, .04, x - s * .5, 10.2 - k * .8, G + 3.12 + Math.sin(k * 1.1) * .06, tint(0x7a1c1a, 1 - k * .04)); }
    box('plain', .5, 1.5, .05, x - s * .5, 8.4, G + 3.19, 0x120c0c); for (const e of [-.2, 0, .2]) box('plain', .13, .22, .05, x - s * .5 + e, 9.25, G + 3.19, 0x120c0c); box('wood', 1.9, .12, .12, x - s * .5, 10.65, G + 3.12);
    box('wood', .14, .14, .8, s * 3.7, 2.7, G + 2.1, 0xffffff); round(.2, .3, .3, s * 3.7, 2.86, G + 2.4, 0x55505a, 8);
  }
  // The arch between them, built of wedge stones, with a walk and battlements above.
  const arch = new THREE.Shape(); arch.moveTo(-4.4, 0); arch.lineTo(-4.4, 11); arch.lineTo(4.4, 11); arch.lineTo(4.4, 0); arch.lineTo(2.7, 0); arch.lineTo(2.7, 4); arch.absarc(0, 4, 2.7, 0, Math.PI, false); arch.lineTo(-2.7, 0); arch.closePath();
  { const g = new THREE.ExtrudeGeometry(arch, { depth: 3, bevelEnabled: false, curveSegments: 14 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .55, uv.getY(i) * .55); put('stone', g.translate(0, 0, G - 1.5), DARK); }
  for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, g = new THREE.BoxGeometry(.72, i === 6 ? 1.15 : .85, 3.3); put('stone', g.translate(0, 3.12, 0).rotateZ(a - Math.PI / 2).translate(0, 4, G), grey()); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box('stone', .55, .98, 3.3, s * 2.92, .5 + i, G, grey());
  box('stone', 9, .5, 3.7, 0, 11.2, G, grey()); for (let i = -3; i <= 3; i++) for (const e of [-1, 1]) box('stone', .75, .9, .5, i * 1.25, 11.9, G + e * 1.6, grey());
  { // a lantern carved over the arch, its light long dead
    box('plain', 1.1, 1.4, .3, 0, 8.6, G + 1.55, 0x2c2830); box('plain', .7, .95, .34, 0, 8.55, G + 1.56, 0x5a1a12); box('plain', 1.4, .2, .4, 0, 9.4, G + 1.56, 0x2c2830); box('plain', .1, .95, .4, 0, 8.55, G + 1.56, 0x2c2830);
    for (let i = 0; i < 5; i++) { box('plain', .07, .6, .07, -2.2 + i * 1.1, 10.4 - Math.abs(i - 2) * .1, G + 1.62, 0x2a2628); }
  }
  // Curtain walls around the court, crumbling in places.
  const wall = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > 1, n = Math.round(l / 2);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, ruin = Math.max(0, Math.sin(x * .33 + z * .21 + 1) - .45) * 3.4, h = 6.2 - ruin;
      box('stone', along ? l / n + .02 : 1.7, h, along ? 1.7 : l / n + .02, x, h / 2, z, grey()); box('stone', along ? l / n + .04 : 2, .8, along ? 2 : l / n + .04, x, .4, z, grey());
      if (ruin < .1 && i % 2 === 0) for (const e of [-1, 1]) box('stone', along ? 1.2 : .45, .85, along ? .45 : 1.2, x + (along ? 0 : e * .6), h + .42, z + (along ? e * .6 : 0), grey());
      if (ruin > .8) for (let k = 0; k < 3; k++) { const s = between(.25, .6); box('stone', s, s * .7, s, x + (along ? between(-1, 1) : Math.sign(-x) * between(1.1, 1.9)), s * .32, z + (along ? 1.4 : between(-1, 1)), grey(), rand() * 3); }
    }
  };
  wall(-half - .8, G, -9, G); wall(9, G, half + .8, G); wall(-half - .8, G, -half - .8, ARENA.far); wall(half + .8, G, half + .8, ARENA.far); wall(-half - .8, ARENA.far, half + .8, ARENA.far);
  for (const [x, z] of [[-half - .8, ARENA.far], [half + .8, ARENA.far]]) { round(2.4, 2.2, 8.4, x, 4.2, z, DARK, 14); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; box('stone', .9, .9, .5, x + Math.sin(a) * 2, 8.8, z + Math.cos(a) * 2, grey(), a); } }
  blocks.push({ x0: -half - 2, x1: -2.95, z0: G - 1.3, z1: G + 1.3, h: 5 }, { x0: 2.95, x1: half + 2, z0: G - 1.3, z1: G + 1.3, h: 5 }, { x0: -half - 1.7, x1: -half, z0: ARENA.far, z1: G, h: 3.6 }, { x0: half, x1: half + 1.7, z0: ARENA.far, z1: G, h: 3.6 }, { x0: -half - 1.7, x1: half + 1.7, z0: ARENA.far - 1, z1: ARENA.far + .9, h: 3.6 });
  solids.push([-6.6, G, 3.6], [6.6, G, 3.6]);
  // Paving: big worn flags, with a ring set in the middle.
  for (let x = -half + 1; x < half; x += 2) for (let z = ARENA.far + 1; z < G - 1; z += 2) {
    const r = Math.hypot(x, z + 117), edge = Math.abs(r - 7.4) < 1; box('stone', 1.94, .1, 1.94, x + between(-.03, .03), .0 + between(-.014, .012), z + between(-.03, .03), edge ? new THREE.Color(.62, .34, .32).multiplyScalar(between(.85, 1.1)) : grey().multiplyScalar(.9), between(-.012, .012), .42);
  }
  box('plain', half * 2, .02, G - ARENA.far, 0, .002, (G + ARENA.far) / 2, 0x1c1916); box('stone', 5.2, .06, 3.4, 0, .03, G, grey());
  // Pillars, some snapped short, their pieces lying where they fell.
  for (const [x, z, h] of PILLARS) {
    box('stone', 2, .5, 2, x, .25, z, grey()); round(.78, .7, h, x, .5 + h / 2, z, DARK, 12); solids.push([x, z, 1.05]);
    if (h > 5) { box('stone', 1.9, .5, 1.9, x, h + .7, z, grey()); } else { const g = new THREE.CylinderGeometry(.68, .7, 2.2, 12).rotateZ(Math.PI / 2).rotateY(1 + x).translate(x + Math.sign(x) * 3.4, .66, z + 1.2); put('stone', g, DARK); solids.push([x + Math.sign(x) * 3.4, z + 1.2, 1]); }
  }
  // The dais and the empty throne: two steps, a seat a man can fill, and a back far too tall for anybody. (Who sits there: 22m-throne.js.)
  { const F = ARENA.far, pale = 0x6a6470, dim = 0x5a5460, red = 0x5a1614, spike = (r, h, x, y, z, lean = 0, c = dim) => put('stone', new THREE.ConeGeometry(r, h, 4).rotateY(.785).translate(0, h / 2, 0).rotateZ(lean).translate(x, y, z), c);
    box('stone', 9, .16, 4, 0, .08, F + 3.2, grey()); box('stone', 4.6, .3, 3.5, 0, .15, F + 2.6, pale); box('stone', 3.4, .46, 2.9, 0, .23, F + 2.3, dim); box('stone', 1.7, .84, 1.5, 0, .42, F + 2.1, pale); box('stone', 2.5, 4.9, .5, 0, 2.45, F + 1.5, dim);
    for (const e of [-1, 1]) {
      box('stone', .42, 1.18, 1.35, e * .7, .59, F + 2.12, dim); box('stone', .5, .12, 1.5, e * .7, 1.2, F + 2.14, pale); put('stone', new THREE.OctahedronGeometry(.17).translate(e * .7, 1.4, F + 2.78), 0x7a2a1c);
      box('stone', .62, 3.5, .7, e * 1.42, 1.75, F + 1.5, pale); box('stone', .74, .16, .82, e * 1.42, 3.5, F + 1.5, dim); spike(.32, 1.9, e * 1.42, 3.55, F + 1.5, -e * .1);
      spike(.26, 2.1, e * .95, 4.8, F + 1.5, -e * .22); spike(.27, 2.6, e * .5, 4.85, F + 1.5, -e * .1); box('plain', .09, 3.4, .08, e * .62, 2.9, F + 1.78, 0x3a3238);
    }
    spike(.4, 3.4, 0, 4.7, F + 1.5); put('plain', new THREE.OctahedronGeometry(.26).scale(1, 1.5, .5).translate(0, 4.2, F + 1.76), 0x8a2014); box('plain', 1.02, .08, 1.1, 0, .87, F + 2.28, red); box('plain', 1.06, 2.7, .16, 0, 2.2, F + 1.82, red); box('plain', 1.5, .02, 2.2, 0, .472, F + 2.7, red); box('plain', 1.5, .02, .56, 0, .312, F + 4.05, red); solids.push([0, F + 2.2, 1.6]); }
  // Fire bowls (their flames are drawn with the lanterns), and swords left by those who tried before.
  for (const l of lanterns) if (l.big && l.at.y < 2) { round(.16, .12, 1.1, l.at.x, .55, l.at.z, 0x4a4650, 7); put('plain', new THREE.CylinderGeometry(.5, .22, .36, 9, 1, true).translate(l.at.x, 1.25, l.at.z), 0x2a2628); for (let i = 0; i < 5; i++) box('wood', .1, .1, .5, l.at.x + between(-.2, .2), 1.32, l.at.z + between(-.2, .2), 0x4a3a30, rand() * 3); }
  for (let i = 0; i < 11; i++) { const x = between(-17, 17), z = between(-134, -102), a = rand() * 6, g = merge([paint(new THREE.BoxGeometry(.06, .9, .02).translate(0, .4, 0), 0x8a8e94), paint(new THREE.BoxGeometry(.26, .04, .04).translate(0, .86, 0), 0x5a4a34), paint(new THREE.BoxGeometry(.035, .18, .035).translate(0, .96, 0), 0x3a2618)]); if (Math.hypot(x, z + 117) < 8) continue; put('plain', g.rotateX(between(-.35, .35)).rotateZ(between(-.4, .4)).rotateY(a).translate(x, 0, z)); }
  for (const [m, list] of Object.entries(piles)) if (list.length) {
    const mesh = new THREE.Mesh(mergeGeometries(list), m === 'plain' ? M.plain : M[m]); mesh.castShadow = mesh.receiveShadow = true;
    mesh.geometry.computeBoundingSphere(); mesh.boundingSphere = mesh.geometry.boundingSphere; mesh.userData.range = 130; scene.add(mesh); far.push(mesh);
  }
});
// The portcullis, raised until somebody goes in.
const bars2 = []; for (let i = -5; i <= 5; i++) bars2.push(paint(new THREE.BoxGeometry(.13, 6.6, .13).translate(i * .5, 3.3, 0), 0x3a3634), paint(new THREE.ConeGeometry(.1, .3, 4).rotateX(Math.PI).translate(i * .5, -.1, 0), 0x55504c)); for (let i = 0; i < 8; i++) bars2.push(paint(new THREE.BoxGeometry(5.5, .13, .16).translate(0, .5 + i * .8, 0), 0x45403c));
const grate = new THREE.Mesh(merge(bars2), new THREE.MeshLambertMaterial({ vertexColors: true })); grate.castShadow = true; scene.add(grate);
function updateGate(dt) {
  portcullis.y = portcullis.shut ? Math.max(.05, portcullis.y - dt * 11) : Math.min(5.1, portcullis.y + dt * 1.6);
  grate.position.set(0, portcullis.y, ARENA.gate); grate.visible = Math.abs(hero.z - ARENA.gate) < 80;
}
