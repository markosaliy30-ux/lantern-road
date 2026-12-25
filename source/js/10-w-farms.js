// ---------- The farms of the east: houses, barns, mills and the people who work there ----------
// Where they stand is in 08c-farmplan.js. Each farmyard is a district of its own; far away one plain shape stands for all of it.
const FARMYARDS = [];                                  // { x, z, r, at(across, forward) → [x, z], turn }, for the animals and the people
aside(9090, () => {
  let frame = null; const to = (m, name) => { frame = m; KIT.at(m, name); }, { box, put, limb, looks } = KIT, R = Math.PI / 2, first = far.length, kept = [], plain = g => (g.index ? g.toNonIndexed() : g);
  const cyl = (m, r0, r1, h, x, y, z, c, open = false, n = 12) => put(m, new THREE.CylinderGeometry(r1, r0, h, n, 1, open).translate(x, y, z), c), old = k => tint(0xffffff, between(.72, 1.08) * (k || 1));
  const wheel = (x, y, z, r, side = 0) => { put('wood', new THREE.TorusGeometry(r, .05, 5, 14).rotateY(side).translate(x, y, z)); for (let k = 0; k < 4; k++) box('wood', side ? .04 : r * 1.9, side ? r * 1.9 : .05, side ? .05 : .04, x, y, z, side ? 0 : k * .785, side ? k * .785 : 0); };
  const PEOPLE = [
    { style: 'man', skin: 0xc48a60, hair: 0x5a3a22, beard: 1, coat: 0xb89a68, accent: 0x7a3a2a, hose: 0x5a4a38, hat: 'straw', rolled: true }, { style: 'woman', skin: 0xdba47e, hair: 0x7a4a2a, coat: 0x6a7a4a, accent: 0xc9a23c, apron: 0xe0d6bc, kerchief: 0xd8c8a0 },
    { style: 'man', skin: 0x9a6a4a, hair: 0x2a1c14, beard: 2, coat: 0x5a6a58, accent: 0x8a6a3a, hose: 0x4a4034, hat: 'straw' }, { style: 'woman', skin: 0xb8805a, hair: 0x2e1e16, bun: true, coat: 0x8a5a4a, accent: 0xb8a070, apron: 0xd8ccb0 },
    { style: 'man', skin: 0xe0b48e, hair: 0xb8b0a4, beard: 2, age: 1, coat: 0x7a6a4a, accent: 0x4a5a3a, hose: 0x5c4c38, hat: 'cap', scale: .97 }, { style: 'woman', skin: 0xe3b795, hair: 0xc07a3a, coat: 0x4d6a8a, accent: 0xd8c08a, kerchief: 0xb8543e, apron: 0xe8dcc4 },
    { style: 'man', skin: 0x8a5a3e, hair: 0x1d1512, beard: 1, coat: 0x9a5a3a, accent: 0xb08a4a, hose: 0x3f4a52, rolled: true, scale: 1.04 }, { style: 'woman', skin: 0xcf9a74, hair: 0x8a8078, age: 1, bun: true, coat: 0x5a4a66, accent: 0xb8a070, apron: 0xcfc3a2, scale: .96 },
    { style: 'man', skin: 0xd6a283, hair: 0xa86a32, coat: 0xa8a070, accent: 0x5a3a24, hose: 0x5c4c38, hat: 'straw', rolled: true }, { style: 'woman', skin: 0x8a5a3c, hair: 0x1a1210, coat: 0xb0643a, accent: 0xe0d6bc, kerchief: 0xe0d5bd },
    { style: 'man', skin: 0xb97f58, hair: 0x3a261a, beard: 2, coat: 0xc0a878, accent: 0x3d5c3a, hose: 0x5a4a34, hat: 'cap' }, { style: 'woman', skin: 0xe0b08e, hair: 0xb0662e, coat: 0x9a4a42, accent: 0xc9a23c, apron: 0xd8ccb0, bun: true },
    { style: 'man', skin: 0xdcb090, hair: 0x4a3222, beard: 1, coat: 0x4f6b3a, accent: 0x7a2f2a, hose: 0x4c4238, hat: 'straw' }, { style: 'woman', skin: 0xd8a582, hair: 0xd0a050, coat: 0x7a5a7a, accent: 0xd8ccb0, apron: 0xe0d6bc, kerchief: 0x6a7a9a }
  ];
  let who = 0; const folk = (x, z, stops, extra = {}) => FOLK.push({ place: 'farms', look: PEOPLE[who++ % PEOPLE.length], x, z, stops, ...extra });

  const barn = (x, z, tiled, hay) => {                 // boards, a deep thatch, open at the front; x, z: its middle, in the yard's own measures
    const w = 7, d = 5.4, h = 3.1, rise = 2.4, W = (n, a) => new Array(n).fill(0).forEach((_, i) => a(i)), tar = 0xb09a80;
    for (const e of [-1, 1]) { W(9, i => box('wood', .07, h + between(-.05, .05), .57, x + e * w / 2, h / 2, z - d / 2 + .3 + i * .6, 0, 0, old().multiply(tint(tar, 1)))); for (const p of [-1, 0, 1]) box('wood', .2, h, .2, x + e * (w / 2 - .1), h / 2, z + p * (d / 2 - .1)); }
    W(12, i => box('wood', .56, h + between(-.05, .05), .07, x - w / 2 + .3 + i * .583, h / 2, z - d / 2, 0, 0, old().multiply(tint(tar, 1)))); box('wood', w + .2, .24, .24, x, h, z + d / 2); box('wood', .2, h, .2, x, h / 2, z + d / 2); box('stone', w + .3, .3, .3, x, .15, z - d / 2);
    const run = d / 2 + .5, slope = Math.hypot(run, rise * run / (d / 2)), tilt = Math.atan2(rise, d / 2), rows = 7;
    for (const e of [-1, 1]) for (let i = 0; i < rows; i++) { const t = (i + .5) / rows; put(tiled ? 'roof' : 'plain', new THREE.BoxGeometry(w + 1, tiled ? .08 : .17, slope / rows * 1.35, 5, 1, 1).rotateX(e * (tilt - .08)).translate(x, h + rise * (1 - t * run / (d / 2)) + .1, z + e * run * t), tint(tiled ? 0xffffff : 0xb0904e, between(.75, 1.05))); }
    if (!tiled) for (let i = 0; i < 8; i++) put('plain', new THREE.CylinderGeometry(.24, .24, 1, 6, 1).rotateZ(R).translate(x - 3.5 + i, h + rise + .12, z), tint(0x9a7a3c, between(.8, 1.1)));
    const g = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]); for (const e of [-1, 1]) put('wood', new THREE.ExtrudeGeometry(g, { depth: .06, bevelEnabled: false }).rotateY(R).translate(x + e * w / 2, h, z), tint(tar, 1));
    if (hay) for (const [a, b, r] of [[-2.2, -1.4, 1.1], [-.6, -1.7, .9], [-2.4, .1, .8]]) put('plain', new THREE.IcosahedronGeometry(r, 1).scale(1.1, .8, 1).translate(x + a, .2, z + b), tint(0xcfa64e, between(.85, 1.05)));
    else for (let i = 0; i < 9; i++) { const c = i % 3, a = x - 2.4 + c * .8 + (i > 5 ? .4 : 0), y = i > 5 ? 1.05 : .38 + 0; if (i > 5 && c > 1) continue; put('wood', new THREE.CylinderGeometry(.36, .36, .72, 9).translate(a, y, z - 1.4 + (i > 2 && i < 6 ? .85 : 0)), tint(0xd8c0a0, between(.8, 1.1))); }
  };
  const stack = (x, z, s) => {                         // a round haystack with a cap of thatch
    for (let i = 0; i < 6; i++) { const t = i / 5, r = 1.45 * Math.sqrt(1 - Math.pow(t * .93, 2.4)) * (i ? 1 : .9); put('plain', new THREE.CylinderGeometry(Math.max(.1, 1.45 * Math.sqrt(1 - Math.pow(Math.min(1, t + .2) * .96, 2.4))) * s, r * s * 1.04, .56 * s, 11, 1).translate(x, (.28 + i * .5) * s, z), tint(i > 3 ? 0x9a7a40 : 0xc9a04c, between(.84, 1.08))); }
    for (let i = 0; i < 30; i++) { const a = i * 2.4, y = between(.3, 2.2) * s, r = 1.36 * Math.sqrt(Math.max(.05, 1 - Math.pow(y / 3 / s, 2.4))) * s; put('plain', new THREE.ConeGeometry(.13, .5, 4, 1, true).rotateX(-.2).translate(0, y, r).rotateY(a).translate(x, 0, z), tint(0xd8b25c, between(.75, 1.1))); }
  };
  const cart = (x, z, load) => { for (const e of [-1, 1]) wheel(x, .55, z + e * .72, .5); box('wood', 2.3, .08, 1.1, x, .8, z); for (const e of [-1, 1]) { box('wood', 2.3, .3, .05, x, 1, z + e * .55); box('wood', 1.7, .07, .07, x + 1.9, .66, z + e * .4, -.17); } box('wood', .05, .3, 1.1, x - 1.15, 1, z);
    if (load) for (let i = 0; i < 5; i++) put('plain', new THREE.IcosahedronGeometry(between(.4, .55), 1).scale(1.2, .75, 1).translate(x - .75 + i * .37, 1.12 + (i % 2) * .16, z + between(-.12, .12)), tint(0xcfa64e, between(.82, 1.05))); };
  const well = (x, z) => { cyl('stone', 1, 1, .8, x, .4, z, 0xffffff, true); cyl('stone', .75, .75, .8, x, .4, z, 0xffffff, true); put('stone', new THREE.RingGeometry(.75, 1, 12).rotateX(-R).translate(x, .8, z)); put('plain', new THREE.CircleGeometry(.76, 12).rotateX(-R).translate(x, .4, z), 0x16282c); for (const s of [-1, 1]) { box('wood', .13, 2, .13, x + s * .9, 1, z); box('wood', 2.3, .06, .8, x, 2.25, z + s * .34, 0, s * .55); } box('wood', 1.9, .1, .1, x, 1.8, z); cyl('wood', .14, .17, .26, x, 1.3, z); box('wood', .03, .4, .03, x, 1.6, z); };
  const coop = (x, z, turn) => {                       // a hen house on legs, with a ladder
    const f = frame.clone(), q = f.clone().multiply(matrix(V(x, 0, z), turn)); to(q); box('wood', 1.7, .95, 1.2, 0, 1.05, 0, 0, 0, 0xcbb090); for (const a of [-.75, .75]) for (const b of [-.5, .5]) box('wood', .09, .7, .09, a, .3, b); for (const s of [-1, 1]) box('plain', 2, .08, .9, 0, 1.72, s * .36, 0, s * .6, 0xa8884a); box('plain', .36, .44, .04, .3, .86, .61, 0, 0, 0x1c1410); box('wood', .3, .05, 1.1, .3, .38, 1.05, 0, .62); to(f);
  };
  const sty = (x, z) => { for (const [w, d, a, b] of [[4, .32, 0, -1.6], [.32, 3.4, -2, 0], [.32, 3.4, 2, 0], [1.3, .32, -1.35, 1.6], [1.3, .32, 1.35, 1.6]]) box('stone', w, .85, d, x + a, .42, z + b); box('wood', 2.2, .08, 1.5, x - .9, 1.35, z - .95, 0, .16); for (const s of [-1.9, .1]) box('wood', .1, 1.3, .1, x + s, .65, z - .3); put('plain', new THREE.CircleGeometry(1.5, 12).rotateX(-R).scale(1.15, 1, .95).translate(x, .03, z), 0x4a3826); box('wood', 1.1, .2, .34, x + .9, .14, z + .5); };
  const garden = (x, z) => { put('plain', new THREE.PlaneGeometry(4.6, 2.8).rotateX(-R).translate(x, .03, z), 0x5c4630); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = x - 1.9 + i * .76, b = z - .9 + r * .9; if (r === 1) { box('wood', .035, 1.3, .035, a, .65, b); put('leaf', new THREE.PlaneGeometry(.55, 1.1).rotateY(i * 1.1).translate(a, .7, b)); } else for (let k = 0; k < 5; k++) put('plain', new THREE.CircleGeometry(.17, 5).scale(1, 1.2, 1).rotateX(-.75).translate(0, .1, .09).rotateY(k * 1.26).translate(a, .06, b), tint(r ? 0x7da35a : 0x8f9f5a, between(.75, 1.1))); } };
  const washing = (x, z) => { for (const e of [-1, 1]) box('wood', .09, 2, .09, x + e * 2.2, 1, z); box('plain', 4.4, .02, .02, x, 1.9, z, 0, 0, 0xd8ccb0); [[-1.5, .8, 1, 0xf0e8d8], [-.5, .6, .8, 0x9ab0c8], [.4, .7, 1.05, 0xe8dcc4], [1.4, .5, .7, 0xb86a54]].forEach(([a, w, h, c]) => put('plain', new THREE.PlaneGeometry(w, h, 2, 2).rotateX(.07).translate(x + a, 1.9 - h / 2, z + .02), c)); };
  const skeps = (x, z) => { box('wood', 2.6, .1, .6, x, .5, z); for (const e of [-1.1, 1.1]) box('wood', .1, .5, .5, x + e, .25, z); for (let i = 0; i < 3; i++) { for (let k = 0; k < 4; k++) put('plain', new THREE.TorusGeometry([.24, .25, .2, .1][k], .06, 5, 12).rotateX(R).translate(x - .85 + i * .85, .62 + k * .11, z), tint(0xc9a04c, between(.85, 1.08))); put('plain', new THREE.SphereGeometry(.23, 8, 5).scale(1, 1.4, 1).translate(x - .85 + i * .85, .68, z), 0xa8823c); box('plain', .1, .06, .03, x - .85 + i * .85, .6, z + .3, 0, 0, 0x1c1410); } };

  const barrel = new THREE.LatheGeometry([[0, 0], [.3, 0], [.37, .25], [.39, .45], [.37, .65], [.3, .9], [0, .9]].map(p => new THREE.Vector2(...p)), 10);
  const faraway = (list, x, z, turn, r) => kept.push([merge(list.map(g => plain(g))).applyMatrix4(matrix(V(x, 0, z), turn)), x, z, r]);
  const block = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c), ridge = (w, d, h, x, y, z, c) => {      // the plain roof of a far house
    const a = w / 2, b = d / 2, q = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, 0, b], [a, h, 0], [-a, h, 0], [a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, 0, -b], [-a, h, 0], [a, h, 0], [a, 0, b], [a, 0, -b], [a, h, 0], [-a, 0, -b], [-a, 0, b], [-a, h, 0]].flat(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(36), 2)); g.computeVertexNormals(); return paint(g.translate(x, y, z), c);
  };
  ACRES.yards.forEach(([x, z, r, q, mirror], i) => {
    const m = mirror ? -1 : 1, turn = q * R, c = Math.round(Math.cos(turn)), s = Math.round(Math.sin(turn)), at = (a, b) => [x + a * m * c + b * s, z - a * m * s + b * c], small = r < 12.2, look = looks[(i * 4 + 3) % 9], tiled = i % 3 === 1, two = i % 3 === 0 ? 2 : 1, solid = (a, b, k) => solids.push([...at(a, b), k]);
    const yard = { x, z, r, at, turn }; FARMYARDS.push(yard); const name = 'acre' + i, [hx, hz] = at(-5.4, -5.8), w = i % 2 ? 6.4 : 6;
    KIT.house(hx, hz, turn, w, 4.6, two, name, { ...look, kind: ['farm', 'family', 'farm', 'weaver', 'farm', 'woodcutter', 'farm', 'family'][i], sign: null }); to(matrix(V(x, 0, z), turn), name);
    barn(5 * m, -6, tiled, i % 2 === 0); for (let k = -3; k <= 3; k++) solid(5 + k, -8.7, .4); for (const e of [-1, 1]) for (let k = -2; k <= 2; k++) solid(5 + e * 3.5, -6 + k, .4); solid(5, -3.3, .2); solid(3.6, -7.2, 1.5);
    well(-1.2 * m, .8); solid(-1.2, .8, 1);
    const far1 = [block(w, 2.35 * two + .5, 4.6, -5.4 * m, 0, -5.8, tint(look.wall ?? 0xffffff, .72)), ridge(w + .8, 5.6, 2.9, -5.4 * m, 2.35 * two + .45, -5.8, 0x8d4e3a), block(.6, 1.2, .6, -3.7 * m, 2.35 * two + 2.6, -6.7, 0x7a7468), block(7, 3.1, 5.4, 5 * m, 0, -6, 0x5c4a38), ridge(8, 6.4, 2.7, 5 * m, 3, -6, tiled ? 0x8d4e3a : 0x9a7f48)];
    if (!small) { stack(9.6 * m, .2, i % 2 ? .95 : 1.1); solid(9.6, .2, 1.45); far1.push(paint(new THREE.CylinderGeometry(.5, 1.45, 2.7, 6, 1).translate(9.6 * m, 1.35, .2), 0xb08c46)); }
    [() => sty(7.6 * m, 5.6), () => cart(5.2 * m, 3.6, true), () => { washing(6.4 * m, 5.4); }][i % 3](); if (i % 3 === 0) for (const [a, b, k] of [[5.6, 4, .3], [5.6, 5.4, .3], [5.6, 6.8, .3], [9.6, 4, .3], [9.6, 5.4, .3], [9.6, 6.8, .3], [6.6, 4, .3], [7.6, 4, .3], [8.6, 4, .3], [6.2, 7.2, .4], [9, 7.2, .4]]) solid(a, b, k); else if (i % 3 === 1) solid(5.2, 3.6, 1.1); else { solid(4.2, 5.4, .1); solid(8.6, 5.4, .1); }
    yard.sty = i % 3 === 0 ? at(7.6, 5.6) : null;
    coop(-9.2 * m, 3.4, m * 1.2); solid(-9.2, 3.4, 1); if (!small) { garden(-6.4 * m, 8); if (i % 2) { skeps(1.6 * m, 8.6 + (r > 13 ? .6 : 0)); solid(1.6, 8.6 + (r > 13 ? .6 : 0), .9); } }
    for (const [a, b] of [[-1.7, -4.4], [-1.6, -5.2], [1.2, -8.3]]) { put('wood', barrel.clone().translate(a * m, 0, b)); cyl('stone', .395, .395, .06, a * m, .25, b, 0x8a8a8a, true); solid(a, b, .4); }
    for (let k = 0; k < 11; k++) put('wood', new THREE.CylinderGeometry(.12, .12, 1, 7).rotateX(R).translate((-9 + (k % 5) * .26 + (k > 4 ? .13 : 0)) * m, .13 + Math.floor(k / 5) * .22, -7.9), tint(0xffffff, between(.8, 1.2))); solid(-9, -7.6, .6);
    faraway(far1, x, z, turn, 13);
  });

  // The windmills on their hills.
  ACRES.mills.forEach(([x, z, dir], i) => {
    to(matrix(V(x, 0, z), dir, 1), 'acre mill' + i); const wall = [0xf6ecd8, 0xe8d8bc, 0xf0e4d0][i];
    put('stone', new THREE.CylinderGeometry(2.55, 2.78, 1.6, 14, 1).translate(0, .7, 0)); put('plaster', new THREE.CylinderGeometry(1.75, 2.45, 5.6, 14, 1).translate(0, 4.3, 0), wall);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TURN; put('wood', limb(V(Math.sin(a) * 2.48, 1.5, Math.cos(a) * 2.48), V(Math.sin(a) * 1.78, 7.1, Math.cos(a) * 1.78), .09, .09, 4)); }
    for (let k = 0; k < 6; k++) put('roof', new THREE.CylinderGeometry(2.05 * (1 - k / 6) + .02, 2.05 * (1 - (k - .35) / 6) + .12, .42, 14, 1).translate(0, 7.25 + k * .36, 0), tint(0xffffff, between(.8, 1.05)));
    box('wood', 1.05, 2, .12, 0, 1.05, 2.68); box('wood', 1.3, .16, .2, 0, 2.12, 2.7); for (const y of [3.4, 5.4]) { box('glass', .5, .6, .05, 0, y, 2.42 - y * .055); box('wood', .66, .09, .16, 0, y - .34, 2.46 - y * .055); }
    put('wood', new THREE.CylinderGeometry(.16, .2, 1.6, 8).rotateX(R).translate(0, 6.6, 2.4)); solids.push([x, z, 2.75]);
    for (let k = 0; k < 7; k++) put('plain', new THREE.SphereGeometry(.34, 7, 5).scale(1, .8 + (k % 2) * .2, .8).translate(2.9 + (k % 3) * .55 - 1, .25 + (k > 3 ? .42 : 0), 2 + (k % 2) * .5 - (k > 3 ? .2 : 0)), tint(0xcdbb92, between(.8, 1.05))); { const p = V(2.6, 0, 2.2).applyMatrix4(frame); solids.push([p.x, p.z, .8]); }      // sacks of flour
    kept.push([merge([paint(new THREE.CylinderGeometry(1.75, 2.6, 7.1, 8, 1).translate(0, 3.55, 0), tint(wall, .8)), paint(new THREE.CylinderGeometry(.05, 2.15, 2.3, 8, 1).translate(0, 8.2, 0), 0x8d4e3a)].map(plain)).applyMatrix4(matrix(V(x, 0, z), dir)), x, z, 4]);
  });
  // Two stalls where a farm track meets the road.
  for (const [i, [x, z, turn]] of [[354, 107.4, 0], [605.6, 206, -R]].entries()) {
    to(matrix(V(x, 0, z), turn), 'acre stall' + i); box('wood', 2.2, .12, .95, 0, .9, 0); box('wood', 2.1, .5, .06, 0, .55, .42); for (const a of [-1.05, 1.05]) for (const b of [-.45, .45]) box('wood', .1, b < 0 ? 2.35 : 2, .1, a, (b < 0 ? 2.35 : 2) / 2, b); box('cloth', 2.5, .04, 1.4, 0, 2.22, .02, 0, .35, i ? 0xe0eac0 : 0xf0d8c0);
    for (let k = 0; k < 30; k++) { const c = k % 3; put('plain', c ? new THREE.IcosahedronGeometry(c > 1 ? .09 : .055, 1).translate(-.75 + c * .72 + between(-.2, .2), 1.02 + (k > 18 ? .07 : 0), between(-.27, .27)) : new THREE.SphereGeometry(1, 7, 5).scale(.11, .07, .11).translate(-.75 + between(-.2, .2), 1.01, between(-.27, .27)), tint([0xc98a42, 0xb0402a, 0x8f9f4a][c], between(.75, 1.1))); }
    const a = V(-.6, 0, 0).applyMatrix4(frame), b = V(.6, 0, 0).applyMatrix4(frame); solids.push([a.x, a.z, .7], [b.x, b.z, .7]); const p = V(0, 0, -.95).applyMatrix4(frame); folk(p.x, p.z, [['sell', p.x, p.z, turn, 60]]);
  }
  to(null, 'farm'); KIT.flush();
  for (const m of far.slice(first)) { const c = middle(m); if (kept.some(k => Math.hypot(k[1] - c.x, k[2] - c.z) < k[3])) m.userData.range = 142; }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); acres.away = kept.map(([g, x, z]) => { const m = new THREE.Mesh(g, mat); g.computeBoundingSphere(); m.visible = false; m.userData.at = [x, z]; scene.add(m); return m; });
  acres.sails = ACRES.mills.map(([x, z, dir]) => { const m = new THREE.Mesh(sails.geometry, sails.material); m.position.set(x + Math.sin(dir) * 3.25, 6.6, z + Math.cos(dir) * 3.25); m.rotation.order = 'YXZ'; m.rotation.y = dir; m.userData.foot = { x, z }; m.castShadow = true; scene.add(m); return m; });

  // ----- The people. They walk straight from stop to stop, so each keeps to one yard or one field. -----
  const spotIn = (i, a, b, face) => { const y = FARMYARDS[i], [x, z] = y.at(a, b); return [x, z, (ACRES.yards[i][4] ? -face : face) + y.turn]; }, stop = (task, i, a, b, face, t, carry) => { const [x, z, f] = spotIn(i, a, b, face); return [task, x, z, f, t, ...(carry ? [carry] : [])]; }, live = (i, a, b, stops) => { const [x, z] = FARMYARDS[i].at(a, b); folk(x, z, stops); };
  const north = Math.PI, west = -R, east = R, door = (i, t) => stop('inside', i, -5.4, -2.9, north, t);
  live(0, -4, 2, [stop('well', 0, -1.2, 2.45, north, 11), stop('pick', 0, -6.4, 6, 0, 13, 'basket'), stop('pass', 0, -5.4, 0, 0, 0), door(0, 9), stop('pass', 0, -5.4, 0, 0, 0)]);
  live(1, 0, 4, [stop('sweep', 1, -4, -1.6, north, 14), stop('look', 1, 2, 4.4, 0, 8), stop('chat', 1, .5, 5.6, 0, 9)]);
  live(2, 2, 3, [stop('chop', 2, 2, 4, east, 22), stop('look', 2, 0, 6.5, 0, 7), stop('well', 2, -1.2, 2.45, north, 9)]);
  live(3, 0, 4, [stop('pick', 3, -6.4, 6, 0, 14, 'basket'), stop('sweep', 3, 1, 3, west, 12), stop('chat', 3, 2.2, 5.6, 0, 9)]);
  live(4, 0, 3, [stop('sweep', 4, 1, 2, north, 13), stop('well', 4, -1.2, 2.45, north, 10), stop('look', 4, .5, 5, 0, 8)]);
  live(5, 0, 4, [stop('well', 5, -1.2, 2.45, north, 11, 'bucket'), stop('pass', 5, -4, 1.6, 0, 0, 'bucket'), door(5, 10), stop('pass', 5, -4, 1.6, 0, 0)]);
  live(6, 1, 5, [stop('look', 6, 4.6, 5.6, east, 10), stop('sweep', 6, 1, 2, west, 13), stop('chat', 6, 0, 6.4, 0, 8)]);
  const inField = (stops) => folk(stops[0][1], stops[0][2], stops), on = (task, u, v, face, t, carry) => [task, ...acreBend(u, v), face, t, ...(carry ? [carry] : [])];
  inField([on('hoe', 290, 100, 0, 18), on('hoe', 290, 110, 0, 18), on('look', 296, 116, east, 6), on('hoe', 297, 108, north, 16)]);      // the cabbages
  inField([on('pick', 314, 121, east, 15, 'basket'), on('pick', 318, 131, 0, 15, 'basket'), on('look', 321, 140, 0, 6, 'basket')]);      // the lavender
  inField([on('hoe', 424, 236, west, 18), on('hoe', 420, 228, west, 16), on('look', 430, 230, 0, 7)]);
  inField([on('pick', 618, 104, 0, 15, 'basket'), on('pick', 624, 111, north, 14, 'basket'), on('look', 616, 100, east, 6)]);      // the vineyard
  inField([on('hoe', 772, 257, west, 18), on('look', 780, 257, 0, 8), on('hoe', 786, 258, east, 16)]);
});
// Turning sails, and the plain shapes that stand for a farm far away.
function turnMills(time) {
  const p = camera.position, end = scene.fog.far * 1.02, out = mine.cave || vale.shown || doomsday.ruined;
  for (const m of acres.away) { const d = Math.hypot(m.userData.at[0] - p.x, m.userData.at[1] - p.z); m.visible = !out && d > 147 && d < end + day.view * 900; }
  acres.sails.forEach((m, i) => { m.visible = !out && Math.hypot(m.position.x - p.x, m.position.z - p.z) < end; if (m.visible) m.rotation.z = -time * (.5 + i * .06) - i; });
}
