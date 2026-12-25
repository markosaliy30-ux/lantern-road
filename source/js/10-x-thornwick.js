// ---------- Thornwick: a stone mining town under the fells ----------
// Two levels: streets, market and inn below; mine, smelter, church and quarry on a terrace above, under a wall of rock. Places are given from the middle of the town.
const THORN = { x: MARCH.sites.thornwick.x, z: MARCH.sites.thornwick.z, high: 1.2, mine: [-6, -39.4], crane: [21, -21.5], fire: [-17.6, -21.1] };
aside(30400, () => {
  const { quarter, townLamps, townSmoke, lay, yard, gableRoof, gableEnd, barrelAt, crateAt, benchAt, logsAt, stallAt, doorstep } = TIMBER, { box, put, limb } = KIT, X = THORN.x, Z = THORN.z, H = THORN.high, R = Math.PI / 2, N = Math.PI, at = (x, z) => [X + x, Z + z], C = (r, g, b) => new THREE.Color().setRGB(r, g, b);
  const slate = [0xaab6c4, 0x8f9cab, 0xb9bec2], grey = C(1.02, 1.05, 1.1), dressed = C(1.4, 1.38, 1.32), lamps = [], smoke = [], homes = {};
  const stone = (n, more) => ({ stone: true, roof: slate[n % 3], pitch: .5, wall: [C(1.32, 1.36, 1.42), C(1.08, 1.14, 1.24), C(1.5, 1.44, 1.32), C(1.18, 1.2, 1.2)][n % 4], paintwork: [0x3c5666, 0x6a3a2c, 0x4a5a48, 0x59606a][(n * 3) % 4], ...more });
  const home = (id, x, z, turn, w, d, s, n, more) => { KIT.house(X + x, Z + z, turn, w, d, s, 'thorn', stone(n, more)); homes[id] = HOUSES[HOUSES.length - 1]; };
  const plain = () => KIT.at(null, 'thorn');
  // A drystone wall: rough courses, a row of stones on edge along the top.
  const drystone = (x0, z0, x1, z1, h = .95) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)), turn = -Math.atan2(z1 - z0, x1 - x0); KIT.at(matrix(V(X + (x0 + x1) / 2, 0, Z + (z0 + z1) / 2), turn));
    for (let i = 0; i < n; i++) { const g = h * between(.94, 1.06); box('stone', l / n + .06, g, .42 * between(.9, 1.1), -l / 2 + (i + .5) * l / n, g / 2, between(-.03, .03), 0, 0, tint(grey, between(.8, 1))); }
    for (let i = 0, m = Math.round(l / .34); i < m; i++) box('stone', .16, .3, .4, -l / 2 + (i + .5) * l / m, h + .08, 0, between(-.25, .25), between(-.1, .1), tint(grey, between(.72, 1.05)));
    for (let i = 0, m = Math.max(1, Math.round(l / .7)); i <= m; i++) solids.push([X + x0 + (x1 - x0) * i / m, Z + z0 + (z1 - z0) * i / m, .3]); plain();
  };
  const lampPost = (x, z, turn, y = 0) => {            // a stone foot, an iron arm
    KIT.at(matrix(V(X + x, y, Z + z), turn)); box('stone', .36, .7, .36, 0, .35, 0, 0, 0, dressed); box('wood', .13, 2.3, .13, 0, 1.6, 0); box('plain', .7, .045, .045, .3, 2.6, 0, 0, 0, 0x26221f); box('plain', .5, .03, .03, .22, 2.4, 0, .75, 0, 0x26221f); cage(.55, 2.24, 0); plain();
    const c = Math.cos(turn) * .55, s = -Math.sin(turn) * .55; lamps.push([X + x + c, y + 2.24, Z + z + s, y]); solids.push([X + x, Z + z, .24]);
  };
  const cage = (x, y, z) => { put('plain', new THREE.ConeGeometry(.2, .13, 4).rotateY(Math.PI / 4).translate(x, y + .22, z), 0x26221f); box('plain', .24, .025, .24, x, y - .15, z, 0, 0, 0x26221f); for (const a of [-.1, .1]) for (const b of [-.1, .1]) box('plain', .02, .3, .02, x + a, y, z + b, 0, 0, 0x26221f); };
  const wallLamp = h => { const s = Math.sin(h.turn), c = Math.cos(h.turn), side = h.w * .5 - .32, out = h.d / 2 + .34; KIT.at(matrix(V(h.x, 0, h.z), h.turn)); box('plain', .04, .04, .5, side, 2.32, h.d / 2 + .2, 0, 0, 0x26221f); cage(side, 2.02, out); plain(); lamps.push([h.x + side * c + out * s, 2.02, h.z - side * s + out * c, 0]); };

  // ----- The south street -----
  quarter(null, () => {
    home('a1', -7.5, 31.5, R, 6, 4.6, 1, 0, { kind: 'family', ivy: true }); home('a2', 7.7, 27.6, -R, 6.2, 4.6, 2, 1, { kind: 'weaver' }); home('a3', -7.6, 21, R, 6.2, 4.6, 2, 2, { kind: 'bakery', sign: 'loaf' }); home('a4', 7.6, 16.6, -R, 5.8, 4.4, 1, 3, { kind: 'potter' });
    home('e1', 18.4, 28.6, N, 6, 4.4, 1, 5, { kind: 'herbalist', ivy: true }); home('e2', 28.4, 27.2, N, 6, 4.4, 1, 6, { kind: 'family' });
    plain(); lay('dirt', [at(0, 43.5), at(-.4, 32), at(.4, 20), at(0, 5)], 4.9, .022, .8); lay('dirt', [at(1.6, 22.4), at(9, 22.2), at(20, 23), at(32, 22.6)], 2.8, .021, .8); lay('stone', [at(0, 43.5), at(-.4, 32), at(.4, 20), at(0, 5)], 2.5, .035, .62); lay('stone', [at(1.6, 22.4), at(9, 22.2), at(20, 23), at(31, 22.6)], 1.3, .032, .56);
    for (const id of ['a1', 'a3']) wallLamp(homes[id]);
    // The town gate: two stout piers with a crossed pick and hammer between lamps.
    for (const e of [-1, 1]) { KIT.at(matrix(V(X + e * 3.5, 0, Z + 41.5), 0)); box('stone', 1.2, 2.6, 1.2, 0, 1.3, 0, 0, 0, dressed); box('stone', 1.5, .22, 1.5, 0, 2.7, 0, 0, 0, grey); put('slate', new THREE.ConeGeometry(.95, .8, 4).rotateY(Math.PI / 4).translate(0, 3.2, 0), slate[1]); box('wood', .06, .06, 1, 0, 1.75, .66, .7 * e, R, tint(0xffffff, 1.4)); box('plain', .5, .1, .1, 0, 2.1, .68, .7, 0, 0x7c848c); solids.push([X + e * 3.5, Z + 41.5, .85]); lampPost(e * 5.2, 41.3, e > 0 ? N : 0); }
    drystone(-10.4, 41.5, -5.9, 41.5); drystone(5.9, 41.5, 11.5, 41); drystone(11.5, 41, 14, 33.6); drystone(14, 33.6, 14, 25.2); drystone(-10.6, 41.5, -13.4, 36); drystone(-13.4, 36, -13.4, 17);
    drystone(23.4, 32.8, 23.4, 25.4); drystone(14, 33.6, 23.4, 33.6);
    for (const [x, z] of [[-4.6, 27.6], [5, 24]]) barrelAt(X + x, Z + z); crateAt(...at(-4.6, 17.3), .7); crateAt(...at(4.9, 20.9), .55); benchAt(...at(4.7, 31.4), -R);
    logsAt(...at(12.6, 18), 0, 2, .16, 1.4);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) put('plain', new THREE.IcosahedronGeometry(between(.13, .19), 0).scale(1, .75, 1).translate(X + 25 + i * .8, .09, Z + 30.6 + r * .75), tint(r % 2 ? 0x6f8f4a : 0x8a9a52, between(.75, 1.1)));   // kale behind the house
  });

  // ----- The market square, the inn and the west road -----
  quarter(() => [paint(new THREE.BoxGeometry(3.6, 11.6, 3.6).translate(X - 37.6, 5.8, Z - 9), 0x8f897d), paint(new THREE.ConeGeometry(3.3, 3, 4).rotateY(Math.PI / 4).translate(X - 37.6, 14.4, Z - 9), 0x3c4249)], () => {
    home('inn', -16.4, 8, N, 8.4, 5.4, 2, 1, { kind: 'tavern', sign: 'mug', wall: C(1.62, 1.54, 1.38), paintwork: 0x7a2f26 }); home('b1', -27.6, 7.2, N, 6, 4.4, 1, 3, { kind: 'woodcutter' }); home('b2', -19.4, -6.6, 0, 6.2, 4.6, 2, 4, { kind: 'merchant' }); home('b3', -28.6, -6.6, 0, 5.8, 4.4, 1, 2, { kind: 'family' });
    plain(); lay('dirt', [at(-42, 0), at(-30, .6), at(-18, .4), at(-6, 0)], 4.2, .022, .8); yard('dirt', ...at(0, -.8), 12.4, .023, .8, .95); lay('stone', [at(-42, 0), at(-30, .6), at(-18, .4), at(-6, 0)], 2.1, .034, .58); yard('stone', ...at(0, -.4), 9.2, .038, .72, .95);
    wallLamp(homes.inn); lampPost(-29.6, 2.9, N / 2); lampPost(-12.4, -3.2, -R);
    { const [x, z] = at(-16.4, 5.2), f = matrix(V(x, 0, z), N); KIT.at(f); for (const e of [-1, 1]) box('wood', .16, 2.5, .16, e * 1.5, 1.25, 1.35); for (let i = 0; i < 5; i++) box('slate', 3.6, .07, .42, 0, 2.95 - i * .1, .15 + i * .33, 0, .3, slate[i % 3]); solids.push([x - 1.5, z - 1.35, .15], [x + 1.5, z - 1.35, .15]); plain(); }      // the inn's porch
    benchAt(...at(-20.3, 4.3), N); benchAt(...at(-12.7, 4.3), N); barrelAt(...at(-21.9, 4.6)); barrelAt(...at(-11.4, 5));
    // The fells signpost and a hitching rail.
    KIT.at(matrix(V(X - 9.6, 0, Z + 3.9), 0)); box('wood', .16, 3, .16, 0, 1.5, 0); for (const [y, a, l] of [[2.7, N - .1, 1.3], [2.35, .2, 1.1], [2, -R, 1.2]]) { const g = new THREE.BoxGeometry(l, .24, .05).translate(l / 2, y, 0).rotateY(a); put('wood', g, tint(0xffffff, 1.5)); } plain(); solids.push([X - 9.6, Z + 3.9, .2]);
    box('wood', 3, .1, .1, X - 24.6, 1, Z + 3.4); for (const e of [-1.4, 0, 1.4]) box('wood', .12, 1.05, .12, X - 24.6 + e, .52, Z + 3.4); solids.push([X - 25.6, Z + 3.4, .3], [X - 24.6, Z + 3.4, .3], [X - 23.6, Z + 3.4, .3]);
    // The spring: water from the fells falls into a long trough under a miner's stone.
    KIT.at(matrix(V(X + .4, 0, Z - .6), 0)); put('stone', new THREE.CylinderGeometry(2.1, 2.2, .3, 8).translate(0, .15, 0), dressed); for (const e of [-1, 1]) { box('stone', 2.6, .75, .24, 0, .62, e * .95, 0, 0, grey); box('stone', .24, .75, 2.1, e * 1.25, .62, 0, 0, 0, grey); } put('plain', new THREE.PlaneGeometry(2.3, 1.7).rotateX(-R).translate(0, .86, 0), 0x3f6a74);
    put('stone', new THREE.CylinderGeometry(.42, .62, 3, 6).translate(0, 1.9, 0), dressed); put('stone', new THREE.CylinderGeometry(.62, .5, .3, 6).translate(0, 3.4, 0), grey); put('stone', new THREE.IcosahedronGeometry(.42, 0).translate(0, 3.85, 0), 0x9fb4c4); for (const a of [-1, 1]) { box('wood', .07, 1.3, .07, 0, 2.6, .56, a * .75, 0, tint(0xffffff, 1.5)); box('plain', .5, .12, .1, a * -.42, 3.05, .58, a * .75, 0, 0x78828a); box('plain', .1, .1, .5, a * .55, 1.35, 0, 0, 0, 0x5b4a30); put('plain', new THREE.CylinderGeometry(.025, .05, .5, 5).translate(a * .8, 1.1, 0), 0xbfe0e8); } plain(); solids.push([X + .4, Z - .6, 2.05]);
    stallAt(...at(6.9, -4.6), -R * .5, 0xb8c0c8, 'tools'); stallAt(...at(-6.6, -5.4), R * .5, 0xe0d0a8, [0xc98a42, 0xe0c060, 0x9a6a3a, 0xd8b070]);
    crateAt(...at(8.9, -5.6), .6); barrelAt(...at(-8.6, -6.6));
    // The watchtower, looking up the Fell track.
    KIT.at(matrix(V(X - 37.6, 0, Z - 9), 0)); box('stone', 4.2, 1.2, 4.2, 0, .6, 0, 0, 0, grey); box('stone', 3.6, 9.6, 3.6, 0, 4.8, 0, 0, 0, dressed); for (const y of [3.4, 6.6]) box('stone', 3.8, .2, 3.8, 0, y, 0, 0, 0, grey);
    for (let q = 0; q < 4; q++) { const f = KIT.frame.clone(); KIT.at(f.clone().multiply(matrix(V(0, 0, 0), q * R))); for (let i = 0; i < 5; i++) { const y = .3 + i * 2; for (const e of [-1, 1]) box('stone', i % 2 ? .7 : .45, .9, .14, e * (1.8 - (i % 2 ? .35 : .22)), y + 1.2, 1.78, 0, 0, 0xffffff); } for (const y of [4.6, 7.7]) { box('glass', .3, .9, .06, 0, y, 1.81); for (const e of [-1, 1]) box('stone', .16, 1.1, .16, e * .24, y, 1.84, 0, 0, 0xffffff); }
      for (const e of [-1.7, -.6, .6, 1.7]) box('wood', .16, .16, .9, e, 9.35, 2.0, 0, -.5); box('wood', 4.9, 1, .1, 0, 10.05, 2.4, 0, 0, tint(0xffffff, .85)); for (const e of [-1, 1]) box('wood', .18, 2.4, .18, e * 2.3, 10.8, 2.3); KIT.at(f); }
    for (let i = 0; i < 6; i++) put('slate', new THREE.CylinderGeometry(3.5 * i / 6 + .01, 3.7 * (i + 1) / 6, .52, 4, 1, true).rotateY(Math.PI / 4).translate(0, 14.4 - i * .5, 0), slate[i % 3]);
    box('wood', 4.9, .16, 4.9, 0, 9.6, 0, 0, 0, tint(0xffffff, .7)); box('wood', 1.1, 2.1, .12, 1.0, 1.05, 2.12, 0, 0, tint(0xffffff, .7)); box('stone', 1.6, .24, .3, 1, 2.2, 2.12, 0, 0, 0xffffff); put('stone', new THREE.CylinderGeometry(.6, .35, .6, 8, 1, true).translate(0, 10.1, 0), 0x55504a); lamps.push([X - 37.6, 10.7, Z - 9, null, 1]);
    box('wood', .08, 2.6, .08, 0, 15.6, 0); box('cloth', .04, .9, 1.5, 0, 16.3, .8, 0, 0, 0x7a90a8); plain(); blocks.push({ x0: X - 39.8, x1: X - 35.4, z0: Z - 11.2, z1: Z - 6.8, h: 12 });
    // Sheep pens behind the houses.
    drystone(-31, 14.5, -16, 14.5); drystone(-16, 14.5, -16, 22); drystone(-16, 24.4, -16, 30.5); drystone(-31, 14.5, -31, 27.5); drystone(-31, 27.5, -28, 30.5); drystone(-28, 30.5, -16, 30.5); drystone(-24, 14.5, -24, 20.4); drystone(-24, 23, -24, 30.5);
    for (const [x, z] of [[-29, 17], [-18.4, 28.4]]) { put('plain', new THREE.IcosahedronGeometry(.95, 1).scale(1.2, .7, 1).translate(X + x, .3, Z + z), 0xc9a552); solids.push([X + x, Z + z, 1]); } box('wood', 2.4, .35, .5, X - 21, .35, Z + 16.2, 0, 0, tint(0xffffff, .9)); solids.push([X - 21.6, Z + 16.2, .4], [X - 20.4, Z + 16.2, .4]);
    KIT.at(matrix(V(X - 28.6, 0, Z + 28), 0)); box('stone', .3, 1.7, 3, -2, .85, 0, 0, 0, grey); box('stone', .3, 1.7, 3, 2, .85, 0, 0, 0, grey); plain();
  });

  // ----- East of the square: the smithy, a shop, and the way out to the forest -----
  quarter(null, () => {
    home('c1', 17.6, -6.2, 0, 6.4, 4.6, 2, 5, { kind: 'smith', paintwork: 0x3a3a3c }); home('c2', 27.6, -5.4, 0, 6, 4.4, 1, 1, { kind: 'scholar' }); home('c3', 19.6, 9, N, 6.4, 4.6, 1, 0, { kind: 'merchant' });
    plain(); lay('dirt', [at(42, 2), at(30, 1.4), at(18, 1.8), at(6, .4)], 4.2, .022, .8); lay('stone', [at(42, 2), at(30, 1.4), at(18, 1.8), at(6, .4)], 2.1, .034, .58); wallLamp(homes.c1); lampPost(31.8, -2, -R); lampPost(12, 4.6, R);
    // The smith's yard: a lean-to with an anvil, a grindstone and a rack of picks.
    KIT.at(matrix(V(X + 11.9, 0, Z - 6.4), 0)); for (const a of [-1.3, 1.3]) for (const b of [-1.5, 1.5]) box('wood', .16, b > 0 ? 2.2 : 2.7, .16, a, (b > 0 ? 2.2 : 2.7) / 2, b); for (let i = 0; i < 6; i++) box('slate', 3.2, .07, .68, 0, 2.86 - i * .11, -1.5 + i * .6, 0, .19, slate[i % 3]);
    put('wood', new THREE.CylinderGeometry(.3, .34, .5, 10).translate(0, .25, .4)); box('plain', .7, .16, .26, 0, .66, .4, 0, 0, 0x4c5056); box('plain', .3, .12, .2, 0, .54, .4, 0, 0, 0x4c5056); put('plain', new THREE.ConeGeometry(.1, .35, 6).rotateZ(R).translate(-.5, .68, .4), 0x4c5056); solids.push([X + 11.9, Z - 6, .5]);
    box('stone', 1.6, .9, .8, 0, .45, -1.2, 0, 0, grey); box('plain', 1.1, .08, .5, 0, .92, -1.2, 0, 0, 0x1c1614); put('glass', new THREE.IcosahedronGeometry(.2, 0).scale(1.8, .4, .9).translate(0, .96, -1.2), 0xff9040); lamps.push([X + 11.9, 1.25, Z - 7.5, null]); solids.push([X + 11.4, Z - 7.6, .6], [X + 12.4, Z - 7.6, .6]);
    put('stone', new THREE.CylinderGeometry(.45, .45, .14, 14).rotateZ(R).translate(1.1, .7, 1.1), 0xc0b8a8); for (let i = 0; i < 5; i++) { box('wood', .045, 1.2, .045, -1.42, .65, -1 + i * .45, 0, .12, tint(0xffffff, 1.5)); box('plain', .06, .06, .5, -1.42, 1.25, -1 + i * .45, 0, .12, 0x767e86); } plain();
    for (const [x, z] of [[15.4, 5.6], [24.4, 5.9]]) barrelAt(X + x, Z + z); benchAt(...at(27.7, -2), 0); crateAt(...at(23.4, -3.4), .7); crateAt(...at(23.5, -4.2), .5);
    drystone(34, 5.6, 34, 14); drystone(34, 14, 16, 14); drystone(34, 5.6, 25, 5.6);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) put('plain', new THREE.ConeGeometry(.12, .32, 5).translate(X + 26.4 + i * 1.1, .16, Z + 8 + r * 1.6), tint(0x5f8a48, between(.75, 1.1)));
    // The east gate pier and a wayside pile of cut stone.
    for (let i = 0; i < 7; i++) box('stone', 1.1, .5, .7, X + 36 + (i % 3) * 1.15 + (i > 2 ? .5 : 0), .25 + Math.floor(i / 3) * .5, Z - 4, 0, 0, tint(dressed, between(.88, 1.05))); solids.push([X + 36.2, Z - 4, .7], [X + 37.4, Z - 4, .7], [X + 38.4, Z - 4, .7]);
  });

  // ----- The terrace: its walls and steps, the smelter and the mine -----
  const TX0 = -27, TX1 = 31, TZ = -13, steps = [[-3, 3], [23.4, 26]];
  const parapet = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.2)), along = Math.abs(x1 - x0) > .1; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n, z = z0 + (z1 - z0) * (i + .5) / n, w = l / n + .02; box('stone', along ? w : .5, H, along ? .5 : w, X + x, H / 2, Z + z, 0, 0, tint(grey, between(.86, 1))); box('stone', along ? w * .97 : .4, .62, along ? .4 : w * .97, X + x, H + .31, Z + z, 0, 0, tint(grey, between(.8, .95))); box('stone', along ? w : .56, .12, along ? .56 : w, X + x, H + .67, Z + z, 0, 0, tint(dressed, between(.9, 1))); }
    for (let i = 0, m = Math.max(1, Math.round(l / .62)); i <= m; i++) solids.push([X + x0 + (x1 - x0) * i / m, Z + z0 + (z1 - z0) * i / m, .32]);
  };
  quarter(() => [paint(new THREE.BoxGeometry(TX1 - TX0, H, 16).translate(X + 2, H / 2, Z + TZ - 8), 0x7d7663), paint(new THREE.CylinderGeometry(.75, 2.7, 10, 7).translate(X - 18, 6, Z - 24.5), 0x6f675c)], () => {
    plain(); { const s = new THREE.Shape([[TX0, -TZ], [TX1, -TZ], [TX1, 30], [22, 37.5], [10, 41], [-6, 42], [-18, 38.5], [TX0, 33]].map(p => new THREE.Vector2(...p))), g = new THREE.ShapeGeometry(s).rotateX(-R).translate(X, H, Z), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * .03, p.getZ(i) * .03); put('dirt', g); }
    lay('stone', [at(0, -13), at(.6, -16.4), at(8, -17), at(11, -17.6)], 1.5, H + .015, .62); lay('stone', [at(0, -14), at(-2.4, -16.4), at(-10, -18.8), at(-18, -18.6)], 1.2, H + .012, .55); lay('stone', [at(11, -17.4), at(17, -15.6), at(24.7, -13)], 1.1, H + .012, .55);
    parapet(TX0, TZ, -3.3, TZ); parapet(3.3, TZ, 23.1, TZ); parapet(26.3, TZ, TX1, TZ); parapet(TX0, TZ, TX0, -33); parapet(TX1, TZ, TX1, -29);
    for (const [a, b] of steps) { for (let i = 0; i < 5; i++) box('stone', b - a, H - i * .24, .42, X + (a + b) / 2, (H - i * .24) / 2, Z + TZ + .05 + i * .4, 0, 0, tint(dressed, 1.02 - i * .03)); for (const e of [a - .28, b + .28]) { box('stone', .5, 1.5, 2.3, X + e, .5, Z + TZ + .95, 0, 0, grey); for (let i = 0; i < 4; i++) solids.push([X + e, Z + TZ + i * .6, .3]); } }
    for (const e of [-3.3, 3.3]) { box('stone', .8, 2.3, .8, X + e, 1.15, Z + TZ, 0, 0, dressed); put('stone', new THREE.IcosahedronGeometry(.36, 1).translate(X + e, 2.6, Z + TZ), grey); }
    lampPost(-4.8, -14.6, 0, H); lampPost(5, -14.8, N, H); lampPost(-10.6, -31, R, H); lampPost(22, -14.8, R, H);
    // The way into the rock: heavy timbers, darkness, rails and carts.
    const [mx, mz] = THORN.mine; KIT.at(matrix(V(X + mx, H, Z + mz), 0));
    box('plain', 3, 3.1, .2, 0, 1.55, -.9, 0, 0, 0x070605); for (const q of [0, 1]) { for (const e of [-1, 1]) box('wood', .4, 3.2, .4, e * (1.75 - q * .1), 1.6, .5 - q * 1.1, e * -.05, 0, tint(0xffffff, 1 - q * .5)); box('wood', 4.5, .46, .5, 0, 3.35, .5 - q * 1.1, .015, 0, tint(0xffffff, .95 - q * .5)); }
    for (let i = 0; i < 5; i++) box('wood', .5, .1, 1.5, -1.5 + i * .75, 3.62, .2, 0, 0, tint(0xffffff, between(.6, .9))); box('wood', 1.5, .5, .08, 0, 3.95, .72, 0, 0, tint(0xffffff, 1.5)); for (const a of [-1, 1]) { box('wood', .06, .8, .05, 0, 4.0, .8, a * .8, 0, tint(0xffffff, .5)); } cage(1.35, 2.75, .85); lamps.push([X + mx + 1.35, H + 2.75, Z + mz + .85, H]);
    KIT.at(matrix(V(X + mx, H, Z), 0)); const rail0 = -39.8, rail1 = -15.4; for (const e of [-.42, .42]) box('plain', .07, .1, rail1 - rail0, e, .13, (rail0 + rail1) / 2, 0, 0, 0x5c5a58); for (let q = rail0 + .4; q < rail1; q += .85) box('wood', 1.35, .09, .24, between(-.04, .04), .045, q, 0, 0, tint(0xffffff, between(.6, .95)));
    box('wood', 1.6, .35, .35, 0, .3, rail1 + .1, 0, 0, tint(0xffffff, .8));
    const cart = (x, z, turn, load, tip = 0) => { const f = KIT.frame; KIT.at(matrix(V(X + x, H + .18, Z + z), turn, 1, 0, tip)); for (const e of [-1, 1]) { box('wood', .08, .62, 1.5, e * .52, .62, 0, e * -.14, 0, tint(0xffffff, 1.05)); box('wood', 1.05, .62, .08, 0, .62, e * .74, 0, 0, tint(0xffffff, .95)); for (const q of [-1, 1]) put('plain', new THREE.CylinderGeometry(.2, .2, .08, 10).rotateZ(R).translate(e * .42, .18, q * .48), 0x3c3a3a); box('plain', 1.16, .06, .06, 0, .9, e * .72, 0, 0, 0x4a4846); } box('wood', 1, .08, 1.45, 0, .34, 0); if (load) for (let i = 0; i < 16; i++) put('plain', new THREE.IcosahedronGeometry(between(.14, .22), 0).rotateY(i).translate(between(-.35, .35), .85 + between(0, .2), between(-.55, .55)), tint([0x7a7672, 0x8a6048, 0x5f6a74][i % 3], between(.8, 1.15))); KIT.at(f); if (!tip) solids.push([X + x, Z + z - .35, .62], [X + x, Z + z + .35, .62]); };
    cart(mx, -28.4, 0, true); cart(mx, -17.2, 0, false); cart(-10.4, -17.4, .7, false, 1.35); solids.push([X - 10.4, Z - 17.4, .9]);
    const heap = (x, z, r, colours, n) => { KIT.at(matrix(V(0, H, 0)), 'thorn'); put('plain', new THREE.ConeGeometry(r, r * .75, 9).translate(X + x, r * .33, Z + z), tint(colours[0], .8)); for (let i = 0; i < n; i++) { const a = rand() * 6.3, q = Math.sqrt(rand()) * r; put('plain', new THREE.IcosahedronGeometry(between(.12, .24), 0).rotateY(a).translate(X + x + Math.cos(a) * q, Math.max(.08, (r - q) * .72), Z + z + Math.sin(a) * q), tint(colours[i % colours.length], between(.8, 1.15))); } solids.push([X + x, Z + z, r * .85]); };
    logsAt(...at(-1.6, -25.4), .06, 3, .17, 3.4, H); logsAt(...at(-12.6, -34.6), R * .8, 3, .17, 3, H);      // pit props
    KIT.at(matrix(V(X - 9.2, H, Z - 22.6), 2.2), 'thorn'); box('wood', .8, .4, 1.1, 0, .52, 0, 0, 0, tint(0xffffff, 1.1)); for (const e of [-.3, .3]) box('wood', .06, .06, 1.9, e, .4, .5, 0, -.12, tint(0xffffff, 1.2)); put('wood', new THREE.CylinderGeometry(.24, .24, .09, 10).rotateZ(R).translate(0, .24, -.7)); solids.push([X - 9.2, Z - 22.6, .6]);
    KIT.at(null, 'thorn'); for (let i = 0; i < 26; i++) { const x = between(-25, 30), z = between(-37, -15); if (Math.hypot(x, z) < 37 && Math.abs(x - 11) > 5 && Math.abs(x) > 3) put('plain', new THREE.IcosahedronGeometry(between(.08, .22), 0).rotateY(i).scale(1.2, .7, 1).translate(X + x, H + .04, Z + z), tint(0x8d897f, between(.8, 1.1))); }
    heap(-10.6, -26, 1.5, [0x7a5a48, 0x8a6048, 0x6a6a6e], 34); heap(-1.6, -33.5, 1.3, [0x77736c, 0x8d897f], 26); heap(-24.2, -21, 1.3, [0x24211f, 0x2e2a28], 24);
    // The smelter: a great bottle of stone, always alight, with a roofed hearth in front.
    KIT.at(matrix(V(X - 18, H, Z - 24.6), 0)); const ring = (r0, r1, h, y, c) => put('stone', new THREE.CylinderGeometry(r1, r0, h, 12, 1, true).translate(0, y + h / 2, 0), c);
    ring(3, 2.7, 1.6, 0, grey); ring(2.75, 1.75, 2.9, 1.6, 0xc8b8a4); ring(1.95, 1.9, .24, 4.4, dressed); ring(1.6, 1.05, 3.4, 4.6, 0xb8a898); ring(1.05, .9, 2.4, 8, 0x9a8c80); ring(1.12, 1.12, .3, 10.2, 0x8a8078); for (const y of [2.6, 5.9, 8.8]) put('plain', new THREE.CylinderGeometry(y < 3 ? 2.46 : y < 6 ? 1.4 : 1.02, y < 3 ? 2.5 : y < 6 ? 1.43 : 1.05, .12, 12, 1, true).translate(0, y, 0), 0x3e3a38);
    box('stone', .6, 1.9, .9, -1, .95, 2.75, 0, 0, dressed); box('stone', .6, 1.9, .9, 1, .95, 2.75, 0, 0, dressed); box('stone', 2.8, .6, 1, 0, 2.1, 2.75, 0, 0, dressed); box('plain', 1.4, 1.6, .1, 0, .9, 2.8, 0, 0, 0x1a0d08); put('glass', new THREE.PlaneGeometry(1.3, .95).translate(0, .62, 2.88), 0xff8a3a); for (let i = 0; i < 9; i++) put('plain', new THREE.IcosahedronGeometry(.13, 0).translate(between(-.5, .5), .16, 3.05 + between(-.1, .15)), i % 2 ? 0x2a1d18 : 0x5a2416); lamps.push([X - 18, H + .8, Z - 21.5, null, 1]);
    for (const a of [-2.6, 2.6]) { box('wood', .2, 2.9, .2, a, 1.45, 5.4); solids.push([X - 18 + a, Z - 19.2, .2]); } box('wood', 5.6, .2, .2, 0, 2.9, 5.4); for (let i = 0; i < 6; i++) box('slate', 6, .08, .7, 0, 3.75 - i * .16, 2.3 + i * .62, 0, .26, slate[i % 3]);
    box('wood', 1.1, .3, 1.7, 2.6, .8, 3.2, 0, .12, tint(0xffffff, 1.1)); put('plain', new THREE.BoxGeometry(1, .5, 1.4, 1, 3, 1).translate(2.6, 1.15, 3.2), 0x6d4326); box('wood', .1, .1, 1.7, 2.6, 1.45, 4.3); solids.push([X - 15.4, Z - 21.4, .8]);
    for (let i = 0; i < 9; i++) box('plain', .5, .13, .2, -2.8 + (i % 3) * .56 - 0, .1 + Math.floor(i / 3) * .14, 4.6, 0, 0, tint(0xa8865a, between(.8, 1.2))); solids.push([X - 18, Z - 24.6, 3.05]); for (const e of [-1, 1]) solids.push([X - 18 + e * 1.1, Z - 22, .5]); smoke.push([V(X - 18, H + 10.6, Z - 24.6), 2.6, 11, .75]); plain();
    barrelAt(...at(-22.8, -16), H); barrelAt(...at(-23.6, -16.4), H); crateAt(...at(-24.6, -15.4), .7, H);
  });

  // ----- The church: low and strong, two bells in an open gable. Nothing can harm it -----
  const kx = 11, kz = -24;
  quarter(() => [paint(new THREE.BoxGeometry(6.4, 4.6, 10).translate(X + kx, H + 2.3, Z + kz), 0x98917f), paint(new THREE.BoxGeometry(2.8, 9.4, .9).translate(X + kx, H + 4.7, Z + kz + 5.1), 0x98917f), paint(new THREE.CylinderGeometry(1, 1, 10.4, 3, 1).rotateY(R).rotateZ(R).scale(1, 1 / 1.5, 1 / 1.732).translate(0, 1 / 3, 0).scale(1, 3, 7.4).rotateY(R).translate(X + kx, H + 4.5, Z + kz), 0x444b52)], () => {
    KIT.at(matrix(V(X + kx, 0, Z + kz), 0), 'chapel thornwick'); box('stone', 7.2, H + .3, 11, 0, (H + .3) / 2, 0, 0, 0, grey); box('stone', 6.4, 4.4, 10, 0, H + 2.2, 0, 0, 0, dressed);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { box('stone', .8, 2.6, .7, e * 3.4, H + 1.3, -4.4 + i * 2.9, 0, 0, grey); box('stone', .6, 1.4, .6, e * 3.3, H + 3, -4.4 + i * 2.9, e * .16, 0, grey); if (i < 3) { box('glass', .06, 1.5, .6, e * 3.22, H + 2.5, -2.95 + i * 2.9); put('glass', new THREE.CylinderGeometry(.3, .3, .06, 10, 1).rotateZ(R).translate(e * 3.22, H + 3.25, -2.95 + i * 2.9)); box('stone', .16, .14, 1, e * 3.25, H + 1.68, -2.95 + i * 2.9, 0, 0, 0xffffff); } }
    const f = KIT.frame.clone(); KIT.at(f.clone().multiply(matrix(V(0, 0, 0), R))); gableRoof(10, 6.4, H + 4.4, 2.7, { rows: 8, color: slate[0], ends: .25, over: .5 }); gableEnd('stone', 9.8, 6.4, H + 4.4, 2.7, dressed, .3); KIT.at(f);
    // The bell gable over the door.
    box('stone', 3, 3.2, .9, 0, H + 5.6, 5.1, 0, 0, dressed); for (const e of [-1.2, 0, 1.2]) box('stone', .5, 1.7, .9, e, H + 8, 5.1, 0, 0, dressed); box('stone', 3.2, .5, 1.05, 0, H + 9, 5.1, 0, 0, grey); put('stone', new THREE.CylinderGeometry(.01, 1.5, 1.3, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, .42).translate(0, H + 9.85, 5.1), dressed);
    for (const e of [-.6, .6]) { put('plain', new THREE.LatheGeometry([[0, .62], [.13, .6], [.2, .42], [.24, .16], [.34, 0], [.3, 0]].map(p => new THREE.Vector2(...p)), 10).translate(e, H + 7.7, 5.1), 0xb08a3c); box('wood', .75, .12, .16, e, H + 8.42, 5.1); }
    box('plain', .1, 1.1, .1, 0, H + 10.9, 5.1, 0, 0, 0xc9a23c); box('plain', .6, .1, .1, 0, H + 11.05, 5.1, 0, 0, 0xc9a23c); put('glass', new THREE.CylinderGeometry(.62, .62, .08, 14).rotateX(R).translate(0, H + 4.9, 5.54)); put('stone', new THREE.TorusGeometry(.7, .11, 5, 14).translate(0, H + 4.9, 5.56), 0xffffff); for (let i = 0; i < 3; i++) box('stone', .07, 1.3, .08, 0, H + 4.9, 5.6, i * 1.047, 0, 0xffffff);
    box('stone', 2.7, 3, 1.3, 0, H + 1.5, 5.5, 0, 0, grey); box('plain', 1.5, 2.3, .1, 0, H + 1.45, 6.12, 0, 0, 0x17110d); for (const e of [-1, 1]) { box('wood', .7, 2.1, .1, e * .36, H + 1.35, 6.17, 0, 0, tint(0xffffff, .8)); box('plain', .6, .06, .04, e * .36, H + .9, 6.23, 0, 0, 0x2a2624); box('plain', .6, .06, .04, e * .36, H + 1.9, 6.23, 0, 0, 0x2a2624); box('stone', 1.8, .3, 1.5, e * .75, H + 3.35, 5.5, e * -.62, 0, dressed); box('stone', .3, 2.4, .36, e * .92, H + 1.35, 6.2, 0, 0, dressed); }
    for (let i = 0; i < 2; i++) box('stone', 3.2 + i * .6, .15 + (1 - i) * .15, .5, 0, H + (.15 + (1 - i) * .15) / 2, 6.45 + i * .42, 0, 0, dressed); blocks.push({ x0: X + kx - 3.7, x1: X + kx + 3.7, z0: Z + kz - 5.6, z1: Z + kz + 6.2, h: 9, holy: true });
  });

  // ----- The quarry yard: cut blocks, sheds and the crane -----
  quarter(null, () => {
    const L = (x, z, turn = 0) => KIT.at(matrix(V(X + x, H, Z + z), turn), 'thorn quarry'); L(0, 0);
    for (const [x, z, n, turn] of [[26.6, -19, 9, .1], [17.6, -31.6, 12, -.2], [24.6, -29.8, 7, .5]]) { L(x, z, turn); for (let i = 0; i < n; i++) box('stone', 1.2, .56, .78, (i % 3 - 1) * 1.24 + (i > 5 ? .3 : 0), .28 + Math.floor(i / 6) * .57, i % 6 > 2 ? .42 : -.42, 0, 0, tint(dressed, between(.9, 1.08))); solids.push([X + x - Math.cos(turn) * 1.2, Z + z + Math.sin(turn) * 1.2, .95], [X + x, Z + z, .95], [X + x + Math.cos(turn) * 1.2, Z + z - Math.sin(turn) * 1.2, .95]); }
    // The crane's foot: a turntable of timbers with a treadwheel. Its arm is further down, for it moves.
    const [cx, cz] = THORN.crane; L(cx, cz); for (const a of [.785, 2.356]) { box('wood', 4.4, .3, .34, 0, .15, 0); const g = new THREE.BoxGeometry(4.4, .3, .34).rotateY(a).translate(0, .16, 0); put('wood', g); } for (let i = 0; i < 4; i++) { const a = i * R + .785; put('wood', limb(V(Math.cos(a) * 1.9, .3, Math.sin(a) * 1.9), V(Math.cos(a) * .25, 3.1, Math.sin(a) * .25), .11, .1, 5)); } put('wood', new THREE.CylinderGeometry(.22, .28, 4.6, 8).translate(0, 2.3, 0), tint(0xffffff, .9));
    solids.push([X + cx, Z + cz, 1.9]);
    // A shed for the masons, and a sledge with a block on it.
    L(28, -24.2, -R); for (const a of [-1.7, 1.7]) for (const b of [-1, 1]) box('wood', .16, b > 0 ? 2.1 : 2.6, .16, a, (b > 0 ? 2.1 : 2.6) / 2, b); for (let i = 0; i < 5; i++) box('slate', 4.2, .07, .62, 0, 2.8 - i * .13, -1.1 + i * .55, 0, .24, slate[i % 3]); box('wood', 2.2, .12, .8, 0, .85, -.4); box('stone', .8, .5, .6, .2, 1.15, -.4, .06, 0, 0xffffff); for (const e of [-1, 1]) solids.push([X + 28.4, Z - 24.2 + e * .8, .7]);
    L(15.4, -17.4, .5); for (const e of [-.5, .5]) box('wood', .14, .16, 2.4, e, .08, 0); for (let i = 0; i < 4; i++) box('wood', 1.2, .08, .16, 0, .2, -.9 + i * .6); box('stone', .95, .7, 1.3, 0, .6, .1, 0, 0, tint(dressed, 1.05)); solids.push([X + 15.4, Z - 17.4, .85]);
    barrelAt(X + 24, Z - 15.2, 0); KIT.at(null, 'thorn quarry');
  });

  // ----- The wall of rock behind it all -----
  {
    const pos = [], col = [], idx = [], c = new THREE.Color(), rows = [[-1.2, 0], [0, .28], [.5, .55], [1.7, .6], [2.3, .92], [3.6, 1], [7, 1.05], [11, .7], [15, .3], [19, -.02]], K = 74, noise = (a, b) => Math.sin(a * 5.1 + b * 2.3) * .5 + Math.sin(a * 11.7 - b * 3.1 + 1) * .3 + Math.sin(a * 23.3 + b * 7.7 + 2) * .2;
    for (let i = 0; i <= K; i++) {
      const f = -1.16 + 2.3 * i / K, edge = smooth(1.16 - Math.abs(f), 0, .34), cut = smooth(f, .32, .4) * (1 - smooth(f, .86, .95)), tall = (9.4 + 2.6 * Math.sin(f * 4 + .6) + noise(f * 3, 1) * 1.6) * edge + H * edge, step = Math.round(f * 13) / 13;
      const mouth = 1 - smooth(Math.abs(f + .145), .035, .06);
      rows.forEach(([out, h], k) => {
        let r = 41.3 + out + (k && k < 7 ? noise(f * 6, k * 1.7) * 1.1 * (1 - cut) + (k > 1 ? noise(f * 16, k) * .5 * (1 - cut) : 0) : 0), y = tall * h; if (k === 0) y = -.2;
        if (cut && k < 6) { r = r * (1 - cut) + (41.5 + [-.2, -.1, -.1, 2.2, 2.3, 4.6][k]) * cut; y = y * (1 - cut) + [-.2, tall * .3, tall * .46, tall * .46, tall * .98, tall][k] * cut; r += Math.sin(step * 40) * .8 * cut; }
        if (mouth && k < 3) r += mouth * 1.6; if (mouth && k === 1) y += mouth * (H + 3.4 - y); if (mouth && k === 2) { y += mouth * (H + 3.6 - y); r -= mouth * 1.9; }
        const x = X + Math.sin(f) * r, z = Z - Math.cos(f) * r; pos.push(x, y, z);
        const g = smooth(k, 4.2, 5.8) + (1 - edge) * .8 + (k === 3 ? .45 * (1 - cut) : 0), v = .86 + noise(f * 9, k * 2.1) * .2; c.set(cut > .5 ? 0xb0aa9c : 0x7f7c77).multiplyScalar(v * .62); if (g) c.lerp(new THREE.Color(0x4c5e2e).multiplyScalar(v * .8), Math.min(1, g)); col.push(c.r, c.g, c.b);
      });
      if (i) for (let k = 0; k < rows.length - 1; k++) { const a = (i - 1) * rows.length + k, b = a + rows.length; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.castShadow = m.receiveShadow = true; m.boundingSphere = g.boundingSphere; m.userData.range = 330; far.push(m); scene.add(m);
    for (let f = -1.08; f <= 1.06; f += .055) { solids.push([X + Math.sin(f) * 44.6, Z - Math.cos(f) * 44.6, 3]); if (Math.abs(f) < 1) solids.push([X + Math.sin(f) * 51, Z - Math.cos(f) * 51, 4.2]); }
  }

  for (const [x, z, r] of [[-19, -23, 9.4], [-8, -29, 12], [4, -23, 9.6], [18, -23, 10], [25, -20, 7], [-24, -16, 3], [-24, -29, 5], [28, -26, 4]]) eastBare.push([X + x, Z + z, r]);
  // ----- What people stand on -----
  DECKS.push({ x0: X + TX0 - .1, x1: X + TX1 + .1, z0: Z - 46, z1: Z + TZ + 2.2, ground: true, at: (x, z) => { const q = z - Z - TZ; if (q < .26) return H; for (const [a, b] of steps) if (x - X > a - .3 && x - X < b + .3) return H * clamp(1 - (q - .1) / 1.95, 0, 1); return q < .5 ? H : null; } });

  townLamps(lamps); townSmoke([...KIT.chimneys.slice(-13).map(v => [v, 1, 4.2, 0]), ...smoke]);

  // ----- Things that move: the crane's arm and the sheep -----
  {
    const [cx, cz] = THORN.crane, arm = new THREE.Group(), bark = [], w = (a, b, r) => bark.push(paint(limb(a, b, r, r * .85, 5), 0x7a5636)); arm.position.set(X + cx, H, Z + cz);
    w(V(0, 3.2, 0), V(0, 7.2, 0), .2); w(V(0, 4, 0), V(0, 8.2, 4.8), .15); w(V(0, 7.1, 0), V(0, 8.2, 4.8), .05); w(V(0, 4.2, 0), V(0, 6.2, -2), .12); w(V(0, 7.1, 0), V(0, 6.2, -2), .08); bark.push(paint(new THREE.BoxGeometry(1.1, 1, 1.1).translate(0, 5.9, -2.1), 0x6f6a62)); for (const e of [-1, 1]) bark.push(paint(new THREE.TorusGeometry(1.05, .08, 4, 14).rotateY(R).translate(e * .7, 4.2, -.3), 0x6a4a30)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; bark.push(paint(new THREE.BoxGeometry(1.4, .05, .2).translate(0, 4.2 + Math.sin(a) * 1.05, -.3 + Math.cos(a) * 1.05), 0x8a6844)); } bark.push(paint(new THREE.CylinderGeometry(.2, .2, .16, 9).rotateZ(R).translate(0, 8.15, 4.85), 0x3c3a3a));
    const load = merge([paint(new THREE.BoxGeometry(.035, 1, .035).translate(0, .5, 0), 0xb09a6c)]), block = merge([paint(new THREE.BoxGeometry(1.15, .7, .8).translate(0, -.75, 0), 0xb4ae9f), ...[-1, 1].map(e => paint(new THREE.BoxGeometry(.04, .62, .04).rotateZ(e * .75).translate(e * .22, -.2, 0), 0xb09a6c)), paint(new THREE.BoxGeometry(.06, .76, .86).translate(-.3, -.75, 0), 0xb09a6c), paint(new THREE.BoxGeometry(.06, .76, .86).translate(.3, -.75, 0), 0xb09a6c)]);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), body = new THREE.Mesh(merge(bark), mat), rope = new THREE.Mesh(load, mat), stoneBlock = new THREE.Mesh(block, mat); for (const m of [body, rope, stoneBlock]) { m.castShadow = true; arm.add(m); } scene.add(arm); arm.visible = false;
    STEADS.lively.push({ x: X, z: Z, far: 125, show(on) { arm.visible = on; }, move(dt, time) {
      const k = time * .05 % 1, up = smooth(k, 0, .2) * (1 - smooth(k, .5, .7)), way = smooth(k, .22, .46) * (1 - smooth(k, .72, .97)); arm.rotation.y = -.5 + way * 1.9; const y = 1.1 + up * 3.6; stoneBlock.position.set(Math.sin(time * .9) * .04, y, 4.95); rope.position.set(0, y, 4.95); rope.scale.y = 8.1 - y;
    } });
    const wool = Array.from({ length: 9 }, (_, i) => ({ x: X + (i < 5 ? between(-22.5, -17.5) : between(-29.5, -25.5)), z: Z + between(17.5, 27), a: rand() * 6.3, s: i % 4 === 3 ? .62 : between(.9, 1.06), t: rand() * 9 })), herd = [sheepBody, sheepHead].map(g => { const m = new THREE.InstancedMesh(g, woolMat, wool.length); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(V(X - 23, .5, Z + 22), 10); m.visible = false; scene.add(m); return m; });
    STEADS.lively.push({ x: X - 23, z: Z + 22, far: 70, show(on) { for (const m of herd) m.visible = on; }, move(dt, time) {      // they stay where they are, and eat
      wool.forEach((s, i) => { const eat = smooth(Math.sin(time * .23 + s.t), -.3, .1), b = matrix(V(s.x, 0, s.z), s.a + Math.sin(time * .07 + s.t) * .6, s.s); herd[0].setMatrixAt(i, b); herd[1].setMatrixAt(i, b.multiply(matrix(V(0, .74 - eat * .38, .46 + eat * .06), Math.sin(time * .5 + i) * .3 * (1.3 - eat), 1, eat * .9 + Math.sin(time * 5 + i) * .06 * eat))); }); for (const m of herd) m.instanceMatrix.needsUpdate = true;
    } });
  }

  // ----- The people -----
  const go = (task, x, z, face = 0, t = 0, carry) => [task, X + x, Z + z, face, t, ...(carry ? [carry] : [])], into = (id, t = 8, carry) => { const [x, z, a] = doorstep(homes[id]); return ['inside', x, z, a, t, ...(carry ? [carry] : [])]; }, S = 0, E = R, W = -R;
  const folk = (look, stops, role) => { const o = { place: 'thornwick', look, x: stops[0][1], z: stops[0][2], stops }; if (role) o.role = role; FOLK.push(o); };
  const up = [go('pass', 0, -9.6), go('pass', 0, -14.6)], down = [go('pass', 0, -14.6), go('pass', 0, -9.6)], round = go('pass', 3.6, -2);      // the steps, and past the spring
  folk({ style: 'guard', armed: true, skin: 0xc99070, hair: 0x4a3222, beard: 1, coat: 0x6f7479, accent: 0x35506e, accent2: 0xb9bcc0 }, [go('look', -33.4, 1.6, W, 12), go('pass', -10, .6), go('look', -2, 8, S, 8), go('look', 0, 36, S, 10), go('pass', 0, 10), go('pass', -9, 1)], 'guard');
  folk({ style: 'guard', armed: true, skin: 0x8a5a3c, hair: 0x1d1512, coat: 0x7a7c78, accent: 0x35506e, accent2: 0xb9bcc0 }, [go('look', 34, 1.4, E, 11), go('chat', 13.6, 1.4, W, 9), round, ...up, go('look', 1.6, -18, S, 9), ...down, round, go('pass', 12, 1.4)], 'guard');
  folk({ style: 'man', skin: 0xb97f58, hair: 0x2c1c14, beard: 2, coat: 0x55504a, accent: 0x7a5a30, hose: 0x3a3632, rolled: true, scale: 1.05 }, [go('chop', -3.6, -31.2, W, 24), go('pass', -3.6, -20), go('look', -4.2, -17.4, W, 7), go('pass', -3.6, -24)]);
  folk({ style: 'man', skin: 0xd2a07a, hair: 0x7a3f1e, beard: 1, coat: 0x6a5a46, accent: 0x3a3a3c, hose: 0x46403a, hat: 'cap', rolled: true }, [go('pick', -8.6, -25.4, W, 14, 'basket'), go('pass', -8.4, -19.4, 0, 0, 'basket'), go('look', -15.8, -17.6, N, 8, 'basket'), go('hoe', -21.6, -20.4, W, 14), go('pass', -8.4, -20)]);
  folk({ style: 'man', skin: 0x9a6846, hair: 0x201612, coat: 0x7a3a2c, accent: 0x3a3026, hose: 0x3c3834, apron: 0x6d4326, rolled: true, scale: 1.08 }, [go('hoe', -17.8, -18.6, N, 26), go('look', -13.4, -18.4, E, 7), go('sweep', -20.6, -17, W, 10)]);
  folk({ style: 'man', skin: 0xdcae8a, hair: 0xa86a3a, beard: 2, coat: 0x8a8474, accent: 0x55606a, hose: 0x54504a, apron: 0xb0a488, rolled: true }, [go('chop', 24.9, -23.6, E, 22), go('look', 23.6, -17.6, W, 8), go('chop', 20.6, -30.4, W, 16), go('pass', 24.4, -26)]);
  folk({ style: 'man', skin: 0xc48a60, hair: 0x5a3a22, beard: 1, coat: 0x3f4448, accent: 0x7a3a2a, hose: 0x33302e, apron: 0x5a3a22, rolled: true, scale: 1.04 }, [go('chop', 11.9, -4.9, N, 28), go('look', 12, -2.4, S, 6), into('c1', 8), go('pass', 13.2, -2.9)]);
  folk({ style: 'woman', skin: 0xd9a07c, hair: 0x6b3f22, coat: 0x4f6472, accent: 0xb8a070, apron: 0xd8ccb0, kerchief: 0xc8ccd0 }, [go('sell', 7.4, -5.1, Math.PI * 1.75, 60)]);
  folk({ style: 'man', skin: 0xe0b48e, hair: 0xb8b0a4, beard: 2, coat: 0x8a4a34, accent: 0xc9a23c, hose: 0x4a4038, apron: 0xe0d6bc }, [go('sweep', -16.4, 2.7, S, 14), into('inn', 16), go('look', -13, 2.4, N, 8)], 'innkeeper');
  folk({ style: 'man', skin: 0xe0b896, hair: 0xd8d4cc, age: 1, coat: 0x33333a, accent: 0x6a5a3a, hose: 0x2a2624 }, [go('look', 11, -16.4, S, 16), go('sweep', 13, -16.6, N, 12), go('chat', 7.6, -16.2, W, 12)], 'priest');
  folk({ style: 'woman', skin: 0xb87c56, hair: 0x2a1a14, bun: true, coat: 0x6a4a5c, accent: 0xb8a070, apron: 0xe0d6bc }, [go('well', 2.9, -.6, W, 11), go('pass', 2, 9, 0, 0, 'bucket'), go('pass', .4, 21, 0, 0, 'bucket'), into('a1', 8, 'bucket'), go('pass', 0, 26), go('browse', 5.6, -3.2, E * 1.4, 9, 'basket')]);
  folk({ style: 'woman', skin: 0xe2b594, hair: 0xc07a3a, coat: 0x7a6a3c, accent: 0x9a4a42, kerchief: 0xe0d5bd }, [into('a4', 9), go('chat', .8, 14, W, 12), go('pass', -4, 4), go('browse', -5.4, -4, W * 1.4, 9, 'basket'), go('pass', -8, 1.4, 0, 0, 'basket'), go('sit', -12.7, 4, N, 14, 'basket'), go('pass', -7, 2, 0, 0, 'basket'), go('pass', 1, 10, 0, 0, 'basket')]);
  folk({ style: 'man', skin: 0xa8744e, hair: 0x8a8580, beard: 2, age: 1, coat: 0x6b6f5a, accent: 0x4a3a2c, hose: 0x54483a, hat: 'straw' }, [go('look', -13.8, 23.2, W, 16), go('pick', -19, 24, W, 12), go('look', -21.4, 21.8, W, 10), go('pass', -14.4, 23.2)]);
});
