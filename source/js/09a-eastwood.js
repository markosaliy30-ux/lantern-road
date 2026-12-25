// ---------- The woods of the east country ----------
// Woods with a character of their own: the great old forest round Fairhollow, birch groves, pines on the fells, willows
// along the river, avenues on the roads to the rich, an orchard here and there, and on the wide downs only a lone oak.
// They join the lists of the old land's trees (06-trees.js) and are drawn with them by 09b-forest.js.
const eastBare = [];                                   // [x, z, r]: more places without grass or scattered things; a later file may add its own while loading
const orchards = [];                                   // the apple trees: [x, z]
// How deep in the woods a place in the east is, 0 to 1; how high on the bare fells; where heather grows.
const greatWood = (x, z) => {                          // the old forest, with a ragged edge and glades in it
  const wave = 13 * Math.sin(x * .052 + z * .031) + 9 * Math.sin(z * .083 - x * .024 + 2), d = Math.min(x - 632 + wave, 906 - x, z + 566 + wave, -52 - z - wave * .8); if (d < 0) return 0;
  const glade = Math.sin(x * .061 + 1.7) * Math.cos(z * .049 - .6) + .3 * Math.sin(x * .13 - z * .11); return smooth(d, 0, 26) * (1 - .93 * smooth(glade, .52, .76));
};
const highFell = (x, z) => z > -330 ? 0 : smooth(-z, 335, 420) * smooth(690 - x, 0, 90);
const copseAt = (x, z) => smooth(Math.sin(x * .043 + 1.1) * Math.cos(z * .037 + .7) + .42 * Math.sin(x * .021 - z * .029 + 4) + .16 * Math.sin(x * .16 + z * .12), .7, .86);
const heathAt = (x, z) => highFell(x, z) * smooth(Math.sin(x * .034 + z * .021) + .7 * Math.sin(z * .057 - x * .026 + 1) + .25 * Math.sin(x * .17 + z * .19), -.15, .55) * (1 - copseAt(x, z));
const eastWoods = (x, z) => Math.max(greatWood(x, z), copseAt(x, z) * (x < 440 && z > -300 ? .8 : 1));
const woodFree = (x, z, m = 0) => eastFree(x, z, m) && footGap(x, z) > 1.5 + m;
const treesNear = new Map(), treeCell = (x, z) => Math.floor(x / 6) * 4000 + Math.floor(z / 6);
const treeWithin = (x, z, gap) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of treesNear.get(treeCell(x + a * 6, z + b * 6)) || NOTREES) if (Math.hypot(t[0] - x, t[1] - z) < gap) return true; return false; }, NOTREES = [];
aside(140977, () => {
  const [OAK, OAK2, BIRCH, PINE, WILLOW, OLDPINE, BUSH, FIR, CROWN] = [0, 1, 2, 3, 4, 5, 6, 7, 8], bark = forest[OAK].near[0][1], oakLeaves = forest[OAK].near[1][1], birchLeaves = forest[BIRCH].near[1][1], plainMat = forest[FIR].plain[0][1];
  // Two new shapes. A poplar: a tall green flame.
  const poplar = () => {
    const t = new Tree(V(0, 6, 0), 1.5), tall = 11.4; for (let i = 0; i < 5; i++) t.branch(V(Math.sin(i * 2) * .05, i * 2, 0), V(Math.sin(i * 2 + 2) * .05, i * 2 + 2, 0), .2 - i * .034, .17 - i * .034, true); roots(t, .17, 5);
    for (let i = 0; i < 34; i++) { const y = 1.5 + i * .26, a = i * 2.4, l = .95 * Math.sin(Math.min(1, (y - .8) / 4.2) * 1.57) * (1 - smooth(y, 6.5, 12) * .75), tip = V(Math.cos(a) * l * .62, y + l * 1.5, Math.sin(a) * l * .62); t.branch(V(0, y, 0), tip, .035, .012, false); for (let k = 0; k < 4; k++) t.leaf(V(Math.cos(a + between(-.8, .8)) * l * between(.35, 1), Math.min(tall, y + l * between(.3, 1.7)), Math.sin(a + between(-.8, .8)) * l * between(.35, 1)), between(.6, .95), 1); }
    return t.done(.24);
  };
  // An apple tree: short, wide and hung with red.
  const apples = [], fruit = () => {
    const t = new Tree(V(0, 2.5, 0), 1.7); t.branch(V(0, 0, 0), V(.1, .7, .03), .17, .14, true); t.branch(V(.1, .7, .03), V(.03, 1.25, -.04), .14, .13, true); roots(t, .15, 5);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.28 + rand() * .5, r = between(1, 1.6), knee = V(Math.cos(a) * r * .55, between(1.7, 2.1), Math.sin(a) * r * .55), end = V(Math.cos(a) * r, between(2.2, 3), Math.sin(a) * r); t.branch(V(.03, 1.2, -.04), knee, .08, .055, true); t.branch(knee, end, .055, .02, true);
      for (let k = 0; k < 13; k++) { const p = (k % 3 ? end : knee).clone().add(V(between(-.6, .6), between(-.3, .65), between(-.6, .6))); t.leaf(p, between(.5, .8)); if (k % 3 === 0) apples.push(paint(new THREE.IcosahedronGeometry(.062, 0).translate(p.x * 1.12, p.y - .28, p.z * 1.12), k % 2 ? 0xc8321e : 0xd9612a)); }
    }
    return t.done(.22);
  };
  const add = (tree, leaf, tone, tint, more = null) => forest.push({ near: [[tree.wood, bark], [tree.leaves, leaf, true], ...(more ? [[more, plainMat]] : [])], plain: [[tree.plainWood, bark], [tree.plainLeaves, leaf, true]], list: [], tint, tone, middle: tree.middle }) - 1;
  const green = forest[OAK].tint, POPLAR = add(poplar(), birchLeaves, 0x74813f, green), APPLE = add(fruit(), oakLeaves, 0x6f7a48, green, merge(apples));
  const girth = { [OAK]: .39, [OAK2]: .39, [BIRCH]: .23, [PINE]: .32, [WILLOW]: .4, [OLDPINE]: .32, [POPLAR]: .24, [APPLE]: .22 };
  const plant = (x, z, k, s, gap) => {
    if (Math.abs(x - 735) < 3.4 && z > -306 && z < -286) return false;      // hook: timber (the way in through Fairhollow's south gate)
    if (gap && treeWithin(x, z, gap)) return false; const id = treeCell(x, z), t = [x, z, k]; (treesNear.get(id) || treesNear.set(id, []).get(id)).push(t);
    forest[k].list.push(matrix(V(x, 0, z), rand() * 6.3, s)); solids.push([x, z, girth[k] * s]); return true;
  };
  const bushes = forest[BUSH].list, shrub = (x, z, s) => bushes.push(matrix(V(x, 0, z), rand() * 6.3, s));
  // Avenues: trees in pairs at even steps along a stretch of road.
  const avenue = (name, from, to, step, k, s) => {
    const road = EAST_ROADS.find(r => r.name === name); let gone = 0, next = 0; road.path.forEach(([x, z], i, p) => {
      if (!i) return; const [a, b] = p[i - 1], l = Math.hypot(x - a, z - b); gone += l; if (i < p.length * from || i > p.length * to || gone < next) return; next = gone + step;
      for (const e of [-1, 1]) { const X = x - (z - b) / l * e * (road.wide + 2.5), Z = z + (x - a) / l * e * (road.wide + 2.5); if (woodFree(X, Z, .2)) plant(X, Z, k, s * between(.94, 1.06), 3); }
    });
  };
  avenue('Hall road', .52, 1, 9.5, POPLAR, 1.12); avenue('Hall lane', 0, .45, 9.5, POPLAR, 1.12); avenue('City road', .1, .5, 13, OAK, 1.15); avenue('Mill road', .3, .75, 15, OAK2, 1); avenue('Barley road', .1, .6, 17, POPLAR, .9);
  // Orchards, in rows.
  for (const [x0, z0, x1, z1] of [[396, 62, 428, 120], [642, 128, 678, 166], [236, -384, 262, -352], [660, 262, 704, 300]]) for (let x = x0; x <= x1; x += 6.2) for (let z = z0; z <= z1; z += 6.2) { const X = x + between(-.5, .5), Z = z + between(-.5, .5); if (woodFree(X, Z, 1) && rand() < .93 && plant(X, Z, APPLE, between(.85, 1.15), 4)) orchards.push([X, Z]); }
  // The river: willows with their hair in the water, birches between them.
  EAST_RIVER.path.forEach(([x, z], i, p) => {
    if (!i || i % 4) return; const [a, b] = p[i - 1], l = Math.hypot(x - a, z - b), e = rand() < .5 ? -1 : 1, off = between(7.4, 11), X = x - (z - b) / l * e * off, Z = z + (x - a) / l * e * off;
    if (rand() < .25 || siteAt(X, Z, -8) || roadGap(X, Z) < 4 || riverGap(X, Z) < 1.1 || footGap(X, Z) < 2.6 || HITCHES.some(h => Math.hypot(X - h.x, Z - h.z) < 6) || nookAt(X, Z, 1) || farmAt(X, Z, .5) || !inEast(X, Z, 1)) return; plant(X, Z, z < -420 ? (rand() < .6 ? PINE : BIRCH) : rand() < .64 ? WILLOW : rand() < .6 ? BIRCH : OAK, between(.9, 1.35), 5);
  });
  // Hedgerows: round the farmland an old tree every so often, and bushes where the plough turns.
  for (const [x0, z0, x1, z1] of MARCH.farms) for (const [ax, az, bx, bz, nx, nz] of [[x0, z0, x1, z0, 0, -1], [x0, z1, x1, z1, 0, 1], [x0, z0, x0, z1, -1, 0], [x1, z0, x1, z1, 1, 0]]) {
    const l = Math.hypot(bx - ax, bz - az); for (let d = 1.5; d < l; d += 1.5) {
      const t = d / l, X = ax + (bx - ax) * t + nx * between(1.6, 3), Z = az + (bz - az) * t + nz * between(1.6, 3), run = Math.sin(d * .11 + x0) + .5 * Math.sin(d * .31 + z1); if (run < -.35 || roadGap(X, Z) < 5 || riverGap(X, Z) < 1 || footGap(X, Z) < 2.6 || HITCHES.some(h => Math.hypot(X - h.x, Z - h.z) < 6) || siteAt(X, Z) || nookAt(X, Z) || farmAt(X, Z, .4)) continue;
      if (rand() < .075) plant(X, Z, rand() < .6 ? OAK : rand() < .5 ? OAK2 : BIRCH, between(.8, 1.25), 9); else if (rand() < .72) shrub(X, Z, between(.8, 1.4));
    }
  }
  // Everything else grows by itself.
  const S = 4.3; for (let gx = -278; gx < 884; gx += S) for (let gz = -598; gz < 328; gz += S) {
    const x = gx + rand() * S, z = gz + rand() * S, dice = rand(), sort = rand(), size = rand(); if (z > -331 && x < 186) continue;
    const deep = greatWood(x, z), fell = highFell(x, z), copse = copseAt(x, z), edge = eastDepth(x, z), low = fell ? 1 - smooth(rise(x, z), 24, 38) : 1;
    const p = Math.max(deep * .86, copse * (fell > .3 ? .62 * low : .7), fell > .3 ? .035 * low : x > 600 ? .02 : .0085, .42 * (1 - smooth(edge, 9, 24))); if (dice > p + .1 || edge < 5 || !woodFree(x, z, 1)) continue;
    if (dice > p) { if (dice < p + .1 * Math.max(deep, copse * .8, .06)) shrub(x, z, between(.6, 1.3)); continue; }      // undergrowth
    const stand = Math.sin(x * .031 + 4) + Math.cos(z * .037 + x * .012); let k, s;
    if (deep > .1) { k = stand > .85 ? OLDPINE : stand < -1.15 ? BIRCH : sort < .12 ? OLDPINE : sort < .2 ? BIRCH : sort < .62 ? OAK : OAK2; s = k === OLDPINE ? between(1, 1.6) : k === BIRCH ? between(.95, 1.45) : 1 + size * size * .85; }
    else if (fell > .3) { k = sort < .78 ? PINE : sort < .9 ? BIRCH : OLDPINE; s = (.65 + size * .65) * (k === OLDPINE ? 1.1 : 1); }
    else if (copse > .15) { k = stand < .1 ? (sort < .88 ? BIRCH : OAK2) : sort < .7 ? (sort < .4 ? OAK : OAK2) : sort < .85 ? BIRCH : PINE; s = .8 + size * .5; }
    else { k = sort < .75 ? OAK : sort < .9 ? OAK2 : BIRCH; s = 1.05 + size * .6; }      // alone on the downs: old and broad
    plant(x, z, k, s, deep > .1 ? 2.6 : copse > .15 ? 2.9 : 9);
  }
  // Beyond the borders nobody walks: the same woods in their simple shapes, so that the land seems to go on.
  for (let gx = -312; gx < 934; gx += 4.5) for (let gz = -632; gz < 372; gz += 4.5) {
    const x = gx + rand() * 4.5, z = gz + rand() * 4.5, dice = rand(), sort = rand(), size = rand(); if (inEast(x, z, -4) || z > -296 && x < 160) continue;
    const thick = .55 + .4 * smooth(Math.sin(x * .037 + z * .023) + Math.sin(z * .051 - x * .017 + 1) * .7, -.5, .8); if (dice > thick || riverGap(x, z) < 3) continue;
    forest[sort < (z < -330 ? .85 : .35) ? FIR : CROWN].list.push(matrix(V(x, -.15, z), rand() * 6.3, 1.75 + size * 1.1));
  }
});
