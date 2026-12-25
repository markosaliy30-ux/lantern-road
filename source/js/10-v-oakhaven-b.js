// ----- Houses -----
// Those with a kind can be entered: their doors, windows and rooms are where KIT.house (10-town.js) would have them. The others are shut, and mostly front.
const OAK_WALLS = [0xfff4e0, 0xf3dcae, 0xe9e2d4, 0xf5d2b0, 0xfaf0dc, 0xe6dcb8, 0xfdf3e2, 0xeed4b8, 0xf4e6c4, 0xe8c8a0, 0xf0d8c8, 0xdfe0d0], OAK_PAINTS = [0x3f6a5c, 0x7a3a2c, 0x35506e, 0x55632e, 0x6a3a2a, 0x4a5f6b, 0x8a5a24, 0x5a3a5e, 0x7a2a22];
const OAK_TILES = [0xb4613f, 0xa3563a, 0xc07048, 0x9a5a40, 0x8f6a4a, 0xa86448, 0x7a7c86, 0xb06a4c], OAK_CLOTHS = [0xa8322a, 0x2f5a8a, 0xd0a03a, 0x4a7a3c, 0x6a3a7a, 0xe4dcc8];
const oakShops = [], oakSmoke = [];                    // where a shopkeeper could stand; which chimneys smoke
function oakHouse(u, v, turn, w, d, storeys, style = {}) {
  const R = Math.PI / 2, { kind = null, wall = OAK_WALLS[Math.floor(rand() * 12)], paintwork = OAK_PAINTS[Math.floor(rand() * 9)], tile = OAK_TILES[Math.floor(rand() * 8)], sign = null, stone = false, shop = false, gable = false, ivy = false, free = false, thatch = false, dormer = false, left = free, right = free } = style;
  const floor = 2.35, h = storeys * floor, top = .5 + h, out = storeys > 1 ? .3 : 0, solid = !kind, wob = k => between(-k, k), timber = () => O.dye(0xffffff, between(.68, 1.02)), DOOR = .5, body = stone ? 'stone' : 'plaster', stoneC = 0xd6cbb6;
  O.at(u, v, turn); const x = OAK.x + u, z = OAK.z + v;
  if (kind) O.tag = HOUSES.length + 1;
  // The ground floor: hollow where there is a room behind it.
  if (solid) { O.box('stone', w + .16, .55, d + .16, 0, .275, 0, 0xa09684, 'd'); O.box(body, w, floor, d, 0, .5 + floor / 2, 0, stone ? stoneC : wall, 'td'); }
  else {
    const wing = w / 2 + .1 - DOOR; O.box('stone', w + .2, .55, .2, 0, .275, -d / 2, 0xa09684, 'd');
    for (const e of [-1, 1]) { O.box('stone', .2, .55, d + .2, e * w / 2, .275, 0, 0xa09684, 'd'); O.box('stone', wing, .55, .2, e * (DOOR + wing / 2), .275, d / 2, 0xa09684, 'd'); O.box(body, .1, floor, d, e * (w / 2 - .05), .5 + floor / 2, 0, stone ? stoneC : wall, 'td'); O.box(body, w / 2 - DOOR, floor, .1, e * (w / 4 + DOOR / 2), .5 + floor / 2, d / 2 - .05, stone ? stoneC : wall, 'td'); }
    O.box(body, w, floor, .1, 0, .5 + floor / 2, -d / 2 + .05, stone ? stoneC : wall, 'td'); O.box(body, DOOR * 2, .8, .1, 0, .1 + floor, d / 2 - .05, stone ? stoneC : wall, 't');
  }
  for (let s = 0; s < storeys; s++) {
    const o = s ? out : 0, W = w + o * .6, D = d + o * 2, y0 = .5 + s * floor, mid = y0 + floor / 2, bare = !s && stone;
    if (s) O.box('plaster', W, floor, D, 0, mid, 0, wall, s === storeys - 1 ? '' : 't');
    if (!bare) for (const side of solid ? [1] : [1, -1]) {      // plates, posts and braces, none of them quite straight
      const Z = side * D / 2, skip = side > 0 ? 'b' : 'f', gone = !s && side > 0;
      for (const y of [y0 + .07, y0 + floor - .09]) if (gone && y < 1) for (const e of [-1, 1]) O.box('wood', W / 2 - DOOR, .17, .13, e * (W / 4 + DOOR / 2), y, Z, timber(), skip + 'rl'); else O.box('wood', W + .1, .17, .13, 0, y, Z, timber(), skip, wob(.004));
      const posts = solid && w < 4.6 ? 3 : 4; for (let i = 0; i <= posts; i++) if (!gone || i * 2 !== posts) O.box('wood', i % posts ? .13 : .2, floor, .11, -W / 2 + i * W / posts, mid, Z, timber(), skip + 'td', wob(.012));
      const len = Math.hypot(W / 4, floor - .3), lean = Math.atan2(W / 4, floor - .3); if (s || side < 0) for (const e of [-1, 1]) O.box('wood', .12, len, .08, e * W * 3 / 8, mid, Z + side * .01, timber(), skip + 'td', (s === 2 ? -e : e) * lean);
      if (s && side > 0) for (let i = 0; i <= 6; i++) O.box('wood', .14, .16, .34, -w / 2 + i * w / 6, y0 - .03, d / 2 + .16, timber(), 'bt');      // the ends of the joists
    }
    for (const side of [-1, 1]) if (kind || (side < 0 ? left : right)) {
      const X = side * W / 2, skip = side > 0 ? 'l' : 'r'; if (!bare) { for (const y of [y0 + .07, y0 + floor - .09]) O.box('wood', .13, .17, D + .1, X, y, 0, timber(), skip); for (let i = 0; i <= 3; i++) O.box('wood', .11, floor, i % 3 ? .13 : .2, X, mid, -D / 2 + i * D / 3, timber(), skip + 'td', 0, wob(.012)); }
      O.box('glass', .03, .8, .66, X + side * .05, y0 + 1.28, 0, 0xffffff, skip); for (const e of [-1, 1]) { O.box('wood', .12, .98, .09, X + side * .07, y0 + 1.28, e * .37, timber(), skip); O.box('wood', .12, .09, .84, X + side * .07, y0 + 1.28 + e * .44, 0, timber(), skip); }
    }
    const pane = (wx, side, wide = .66, fine = true) => {
      const Z = side * D / 2, y = y0 + 1.28, skip = side > 0 ? 'b' : 'f', H = wide / 2 + .04; O.box('glass', wide, .8, .03, wx, y, Z + side * .05, 0xffffff, skip + 'rltd'); for (const e of [-1, 1]) { O.box('wood', .09, .98, .12, wx + e * H, y, Z + side * .07, timber(), skip + 'td'); O.box('wood', wide + .18, .09, .12, wx, y + e * .44, Z + side * .07, timber(), skip); } O.box('wood', wide + .3, .06, .24, wx, y - .5, Z + side * .12, timber(), skip + 'd');
      if (!fine) return; for (const e of [-1, 1]) O.box('wood', .36, .9, .045, wx + e * (H + .25), y, Z + side * .075, O.dye(paintwork, 5), skip);
      if ((wx * 7 + s + w * 10 | 0) % 3) { O.box('wood', .86, .17, .2, wx, y - .6, Z + .2, timber(), 'b'); for (let i = 0; i < 7; i++) O.box('plain', .1, .09 + rand() * .07, .1, wx - .36 + i * .12, y - .47, Z + .2 + wob(.05), i % 3 === 0 ? 0x3f6a2a : [0xc8402f, 0xe8b23a, 0xb45a9a, 0xf0e8d8][(i + s + storeys) % 4], 'd', 0, 0, i); }
    };
    if (kind) { for (const e of [-1, 1]) { pane(e * w * .31, 1); pane(e * w * .31, -1, .66, false); } }
    else if (s || !shop) { if (w < 4.6) pane(s ? 0 : w * .22, 1, s ? .9 : .6, !!s); else for (const e of s ? [-1, 1] : [1]) pane(e * W * (w < 5.4 ? .25 : .27), 1); }
  }
  // The door: only drawn here where it stays shut.
  const dx = solid ? -w * (w < 4.6 ? .24 : .2) * (shop ? 1.1 : 1) : 0;
  for (const e of [-1, 1]) O.box('wood', .16, 2.12, .2, dx + e * .58, 1.1, d / 2 + .06, timber(), 'bd'); O.box('wood', 1.44, .18, .24, dx, 2.18, d / 2 + .07, timber(), 'b');
  if (solid) { O.box('wood', 1.02, 2, .06, dx, 1.12, d / 2 + .05, O.dye(paintwork, 3.6), 'bd'); for (const y of [.6, 1.65]) O.box('plain', .9, .06, .02, dx, y, d / 2 + .09, 0x16120f, 'b'); O.box('plain', .05, .12, .04, dx + .36, 1.1, d / 2 + .1, 0x16120f, 'b'); }
  { O.tag = 0; O.box('stone', 1.4, .12, .75, dx, .06, d / 2 + .225, 0xb8ae9c, 'd'); if (kind) O.tag = HOUSES.length + 1; }
  if (shop) {                                          // a wide opening with a board let down and the goods laid out on it
    const sx = w * .2, sw = Math.min(2.4, w * .48), Z = d / 2; O.box('plain', sw, 1.05, .04, sx, 1.55, Z + .02, 0x1a120c, 'b'); for (const e of [-1, 1]) O.box('wood', .12, 1.3, .14, sx + e * (sw / 2 + .04), 1.55, Z + .06, timber(), 'b');
    O.box('wood', sw + .1, .07, .62, sx, 1.0, Z + .33, 0xffffff, 'b'); for (const e of [-1, 1]) O.beam('wood', [sx + e * sw * .42, 1, Z + .55], [sx + e * sw * .42, .55, Z + .06], .06, 0xcccccc); O.quad('cloth', [sx - sw / 2 - .15, 1.98, Z + 1.05], [sx + sw / 2 + .15, 1.98, Z + 1.05], [sx + sw / 2 + .15, 2.42, Z + .06], [sx - sw / 2 - .15, 2.42, Z + .06], sw * 1.2, 1, [0xffffff, 0xc8d4ea, 0xe0eac0, 0xf0d8b0][Math.floor(rand() * 4)]);
    oakGoods(shop, sx, 1.035, Z + .33, sw); oakShops.push([u, v, turn, sx, Z + .9]);
  }
  // The roof, in courses. The ridge runs along the street, or toward it.
  const D = d + out * 2, W = w + out * .6, mat = thatch ? 'plain' : 'tiles', dyed = thatch ? 0xa8883e : tile, rows = thatch ? 5 : 8, thick = thatch ? .24 : .09, eL = left || kind ? .32 : .06, eR = right || kind ? .32 : .06; let ridge;
  if (gable) {
    const rise = W * (.62 + rand() * .1), run = W / 2 + .3, drop = rise * .3 / (W / 2), Z0 = -D / 2 - .1, Z1 = D / 2 + .42; ridge = top + rise;
    O.slope(mat, [run, top - drop, Z1], [run, top - drop, Z0], [0, ridge, Z0], [0, ridge, Z1], rows, dyed, .12, thick); O.slope(mat, [-run, top - drop, Z0], [-run, top - drop, Z1], [0, ridge, Z1], [0, ridge, Z0], rows, dyed, .12, thick);
    O.poly('plaster', [[-W / 2, top, D / 2], [W / 2, top, D / 2], [0, ridge, D / 2]], [[0, 0], [W, 0], [W / 2, rise]], wall); O.poly('plaster', [[W / 2, top, -D / 2], [-W / 2, top, -D / 2], [0, ridge, -D / 2]], [[0, 0], [W, 0], [W / 2, rise]], wall);
    O.box('wood', .15, rise, .1, 0, top + rise / 2, D / 2 + .03, timber(), 'btd'); O.box('wood', W * .56, .14, .1, 0, top + rise * .42, D / 2 + .03, timber(), 'b'); O.box('wood', W + .1, .16, .14, 0, top + .04, D / 2 + .02, timber(), 'b');
    for (const e of [-1, 1]) O.beam('wood', [e * run, top - drop, Z1 - .03], [0, ridge + .02, Z1 - .03], .16, timber());
    O.box('glass', .5, .6, .03, W * .13, top + rise * .22, D / 2 + .04, 0xffffff, 'brltd'); O.box('glass', .5, .6, .03, -W * .13, top + rise * .22, D / 2 + .04, 0xffffff, 'brltd'); O.box('wood', W * .26 + .7, .07, .16, 0, top + rise * .22 - .34, D / 2 + .06, timber(), 'b');
    O.box(mat, .24, .14, Z1 - Z0, 0, ridge + .05, (Z0 + Z1) / 2, dyed, 'd');
  } else {
    const rise = D * (kind ? .56 : .6 + rand() * .12), run = D / 2 + .45, drop = rise * .45 / (D / 2), X0 = -W / 2 - eL, X1 = W / 2 + eR; ridge = top + rise;
    O.slope(mat, [X0, top - drop, run], [X1, top - drop, run], [X1, ridge, 0], [X0, ridge, 0], rows, dyed, .12, thick); O.slope(mat, [X1, top - drop, -run], [X0, top - drop, -run], [X0, ridge, 0], [X1, ridge, 0], rows, dyed, .12, thick);
    for (const e of [-1, 1]) { const Q = [[e * W / 2, top, e * D / 2], [e * W / 2, top, -e * D / 2], [e * W / 2, ridge, 0]]; O.poly('plaster', Q, [[0, 0], [D, 0], [D / 2, rise]], wall); O.box('wood', .12, rise - .1, .14, e * (W / 2 + .02), top + rise / 2 - .05, 0, timber(), 'td'); O.box('wood', .11, .14, D * .52, e * (W / 2 + .02), top + rise * .45, 0, timber(), ''); const X = e < 0 ? X0 : X1; for (const k of [-1, 1]) O.beam('wood', [X, top - drop, k * run], [X, ridge + .02, 0], .15, timber()); }
    O.box(mat, X1 - X0, .14, .24, (X0 + X1) / 2, ridge + .05, 0, dyed, 'd');
    if (dormer) for (const e of w > 5.2 ? [-1, 1] : [0]) {      // a small gabled window in the roof
      const px = e * W * .24, y = top + .15, zz = D / 2 - .15, hh = 1.05, r = .75, deep = D * .34; O.box('plaster', 1.15, hh, deep, px, y + hh / 2, zz - deep / 2, wall, 'bd'); O.poly('plaster', [[px - .575, y + hh, zz], [px + .575, y + hh, zz], [px, y + hh + r, zz]], [[0, 0], [1, 0], [.5, 1]], wall); O.box('glass', .6, .66, .03, px, y + .56, zz + .03, 0xffffff, 'brltd'); for (const k of [-1, 1]) O.box('wood', .1, hh, .1, px + k * .45, y + hh / 2, zz + .03, timber(), 'btd'); O.box('wood', 1.2, .1, .14, px, y + .16, zz + .04, timber(), 'b'); O.box('wood', 1.2, .1, .1, px, y + hh, zz + .04, timber(), 'b');
      for (const k of [-1, 1]) { const a = [px + k * .75, y + hh - .2, zz + .25], b = [px + k * .75, y + hh - .2, zz - deep - .5], c = [px, y + hh + r + .06, zz - deep - .5], g = [px, y + hh + r + .06, zz + .25]; k > 0 ? O.slope(mat, a, b, c, g, 3, dyed) : O.slope(mat, b, a, g, c, 3, dyed); }
    }
  }
  if (!thatch) { const cx = w * .28 * (solid && gable ? 0 : 1), cz = gable ? -d * .3 : -d * .2, ct = ridge + .55; O.box('stone', .62, 2.4, .62, cx, ct - 1.2, cz, 0xb0a08c, 'd'); O.box('stone', .78, .12, .78, cx, ct, cz, 0xb0a08c); O.cyl('tiles', .13, .16, .34, cx, ct + .06, cz, 6, 0xa8604a); if (kind || rand() < .25) oakSmoke.push(O.pt(cx, ct + .4, cz)); }
  if (ivy) for (let i = 0; i < 46; i++) { const y = rand() ** .8 * h * .85, s = between(.5, .8), spread = .25 + (1 - y / h), bulge = y > floor + .3 ? out : 0, l = between(.6, 1.1), X = -w / 2 + rand() * spread, Z = d / 2 + bulge + between(.1, .2), a = rand() * 6, c = Math.cos(a) * s * .7, t = Math.sin(a) * s * .7; O.poly('leaf', [[X - c, y + .2 - t, Z], [X + t, y + .2 - c, Z + .1], [X + c, y + .2 + t, Z], [X - t, y + .2 + c, Z - .05]], [[0, 0], [1, 0], [1, 1], [0, 1]], [l, l, l]); }
  if (sign) {                                          // a trade sign on an iron bracket
    const sx = w * .14 + (shop ? w * .3 : 0), sy = 2.78, Z = d / 2 + out; O.box('plain', .03, .03, .85, sx, sy + .42, Z + .42, 0x26221f); O.box('wood', .06, .5, .62, sx, sy, Z + .5, 0xe8c8a0);
    for (const e of [-1, 1]) { const X = sx + e * .04, k = e > 0 ? 'l' : 'r';
      if (sign === 'mug') { O.box('plain', .02, .2, .15, X, sy - .02, Z + .47, 0xd8b04a, k); O.box('plain', .02, .1, .05, X, sy, Z + .58, 0xd8b04a, k); } else if (sign === 'loaf') O.box('plain', .03, .14, .36, X, sy, Z + .5, 0xd9a04c, k, 0, .1); else if (sign === 'anvil') { O.box('plain', .02, .08, .34, X, sy + .08, Z + .5, 0x9aa0a8, k); O.box('plain', .02, .12, .1, X, sy - .02, Z + .5, 0x9aa0a8, k); O.box('plain', .02, .05, .22, X, sy - .1, Z + .5, 0x9aa0a8, k); }
      else if (sign === 'swan') { O.box('plain', .02, .12, .26, X, sy - .05, Z + .5, 0xf4f0e4, k); O.box('plain', .02, .22, .05, X, sy + .06, Z + .64, 0xf4f0e4, k); } else if (sign === 'shears') for (const q of [-.4, .4]) O.box('plain', .02, .34, .04, X, sy, Z + .5, 0xd0d4d8, k, 0, q); else O.box('plain', .02, .26, .26, X, sy, Z + .5, 0xc9a23c, k, 0, .785); }
  }
  O.tag = 0;
  // From afar: painted boxes and a plain roof.
  const roofPic = thatch ? 10 : 8, frontPic = stone ? 3 : shop ? 4 : 2; O.farBox([frontPic, stone ? 11 : 7], w, floor + .5, d, 0, 0, 0, wall, 'td'); if (storeys > 1) O.farBox([gable || w < 5 ? 1 : 0, 5], W, h - floor, D, 0, .5 + floor, 0, wall, 't');
  const c = thatch ? 0xffffff : tile, tri = [[0, 0], [1, 0], [.5, 1]];
  if (gable) { const r = W / 2 + .3, y = top - .3, a = -D / 2 - .1, b = D / 2 + .4; O.pic(roofPic, [[r, y, b], [r, y, a], [0, ridge + .1, a], [0, ridge + .1, b]], c); O.pic(roofPic, [[-r, y, a], [-r, y, b], [0, ridge + .1, b], [0, ridge + .1, a]], c); O.pic(6, [[-W / 2, top, D / 2], [W / 2, top, D / 2], [0, ridge, D / 2]], wall, tri); O.pic(6, [[W / 2, top, -D / 2], [-W / 2, top, -D / 2], [0, ridge, -D / 2]], wall, tri); }
  else { const r = D / 2 + .45, y = top - .4, a = -W / 2 - eL, b = W / 2 + eR; O.pic(roofPic, [[a, y, r], [b, y, r], [b, ridge + .1, 0], [a, ridge + .1, 0]], c); O.pic(roofPic, [[b, y, -r], [a, y, -r], [a, ridge + .1, 0], [b, ridge + .1, 0]], c); for (const e of [-1, 1]) O.pic(6, [[e * W / 2, top, e * D / 2], [e * W / 2, top, -e * D / 2], [e * W / 2, ridge, 0]], wall, tri); }
  if (!thatch) O.farBox([11], .7, 1.7, .7, w * .28 * (solid && gable ? 0 : 1), ridge - 1, gable ? -d * .3 : -d * .2, 0xb0a08c);
  // What it is to the rest of the game.
  const side = Math.abs(Math.sin(turn)) > .5, hw = (side ? d : w) / 2 + .1, hd = (side ? w : d) / 2 + .1, wallBox = { x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, h: top + .2 };
  if (kind) { const me = { id: HOUSES.length, x, z, turn, w, d, storeys, name: 'oakhaven', style: { ...style, paintwork, wall, kind }, room: null, door: { open: 0, hold: 0, drawn: -1 } }; HOUSES.push(me); wallBox.house = me; }
  blocks.push(wallBox); return [u, v];
}
// Things to sell, in a row along x.
function oakGoods(what, x, y, z, wide) {
  const n = Math.round(wide / .26); for (let i = 0; i < n; i++) {
    const X = x - wide / 2 + (i + .5) * wide / n, k = i % 4;
    if (what === 'bread') { for (const q of [-.15, .12]) O.box('plain', .2, .1, .13, X, y + .05, z + q, O.dye(0xc98a42, between(.8, 1.15)), 'd', 0, 0, rand()); }
    else if (what === 'fruit') { const c = [0xb0402a, 0x8a5a9a, 0x7a9a3a, 0xd08a34][Math.floor(i / 2) % 4]; for (let q = 0; q < 5; q++) O.cyl('plain', .055, .03, .09, X + between(-.09, .09), y + (q > 3 ? .07 : 0), z + between(-.2, .2), 5, O.dye(c, between(.8, 1.15)), true); }
    else if (what === 'pots') O.cyl('plain', .06 + k * .012, .045, .16 + k * .05, X, y, z + (i % 2 ? .1 : -.1), 7, [0x9a5a38, 0x6d7f86, 0xc9b48a, 0x5a6a45][k], true);
    else if (what === 'cloth') O.box('plain', .22, .1 + k * .03, .5, X, y + .06, z, O.dye(OAK_CLOTHS[(i * 5 + 1) % 6], .9), 'd');
    else if (what === 'fish') O.box('plain', .09, .05, .42, X, y + .03, z, O.dye(0x9fb0b8, between(.8, 1.2)), 'd', 0, 0, between(-.2, .2));
    else if (what === 'cheese') O.cyl('plain', .1, .1, .1 + (k % 2) * .09, X, y, z + between(-.12, .12), 8, [0xe8c868, 0xd8a848, 0xf0dca0, 0xc88a3a][k], true);
    else O.box('plain', .05, .04, .5, X, y + .02, z, k % 2 ? 0x9aa0a8 : 0x6a6e76, 'd', 0, 0, between(-.1, .1));      // tools and blades
  }
}
// A row of houses with their fronts on one line. turn 0 faces south, 1 east, 2 north, 3 west; `line` is where the fronts stand, `from` the beginning (west or north).
function oakRow(turn, line, from, list) {
  let at = from; for (const [w, d, storeys, style = {}] of list) {
    if (!storeys) { at += w; continue; } const m = at + w / 2, back = line + (turn === 0 || turn === 1 ? -d / 2 : d / 2) + (style.in || 0) * (turn === 0 || turn === 1 ? -1 : 1);
    oakHouse(turn % 2 ? back : m, turn % 2 ? m : back, turn * Math.PI / 2, w, d, storeys, style); at += w + .12;
  }
}
aside(90210, () => {
  const K = (kind, o = {}) => ({ kind, ...o }), G = (o = {}) => ({ gable: true, ...o });
  // The high street from the west gate to the market, bending twice.
  oakRow(0, 1.2, -70, [[6.2, 4.8, 2, K('tavern', { sign: 'mug', left: true, wall: 0xf3dcae })], [4.2, 5.2, 3, G({ shop: 'tools', sign: 'anvil' })]]);
  oakRow(0, -2.4, -57, [[5.2, 5, 2, G({ shop: 'cloth', sign: 'shears', left: true })], [6, 4.8, 2, K('weaver', { ivy: true, right: true })]]);
  oakRow(0, 1.6, -41.2, [[6, 4.8, 2, K('merchant', { left: true, stone: true })], [4.3, 5.4, 3, G({ shop: 'pots' })], [3, 5, 3, G({ paintwork: 0x7a2a22, right: true })]]);
  oakRow(2, 8.8, -70, [[4.6, 5, 2, G({ left: true })], [6.2, 4.6, 2, K('family')]]);
  oakRow(2, 4.8, -57, [[6.2, 4.6, 2, K('bakery', { sign: 'loaf', left: true, wall: 0xf5d2b0 })], [4.4, 5.4, 3, G({ right: true })]]);
  oakRow(2, 9.2, -41.2, [[4.4, 5, 3, G({ left: true, shop: 'cheese' })], [6, 4.8, 2, K('herbalist', { ivy: true })], [4.4, 5, 2, G({ right: true })]]);
  // Round the market place.
  oakRow(1, -20, -11, [[6.6, 4.8, 2, K('tavern', { sign: 'swan', stone: true, left: true, right: true, wall: 0xfff4e0 })]]);
  oakRow(1, -20.3, 9.2, [[4.4, 5, 3, G({ shop: 'bread', right: true })], [4.4, 5, 3, G({ shop: 'fruit', left: true, tile: 0x7a7c86 })]]);
  oakRow(2, 18.6, -19.6, [[4.6, 5, 3, G({ shop: 'pots', right: true })], [6.4, 4.8, 2, K('scholar', { dormer: true, wall: 0xe9e2d4 })], [4.8, 5, 3, G({ left: true, shop: 'cloth' })]]);
  oakRow(2, 18.6, 7, [[4.6, 5, 3, G({ right: true, shop: 'fruit' })], [5.8, 4.8, 2, K('merchant', { sign: 'coin' })], [4.6, 5, 3, G({ left: true })]]);
  oakRow(3, 23.4, 6, [[4.6, 5, 3, G({ shop: 'fish', right: true })], [6.2, 4.8, 2, K('bakery', { sign: 'loaf', left: true })]]);
  // The way to the east gate, along the cathedral green.
  oakRow(2, 5.4, 29.6, [[4.4, 5, 3, G({ right: true })], [6.2, 4.8, 2, K('barber', { left: true, wall: 0xf0d8c8 })]]);
  oakRow(2, 2, 47.4, [[4.6, 5, 2, G({ right: true, shop: 'tools' })], [6.2, 4.8, 2, K('tavern', { sign: 'mug', left: true })]]);
  oakRow(2, -.8, 60, [[4.4, 4.8, 2, G({ right: true })], [5.4, 4.6, 1, K('family', { left: true })]]);
  oakRow(0, -8.6, 63.6, [[5.6, 4.6, 2, K('guard', { free: true, stone: true, sign: 'coin' })]]);
  // South street.
  oakRow(1, .4, 24.6, [[4.6, 5, 3, G({ right: true, shop: 'cloth' })], [6.2, 4.8, 2, K('family', { ivy: true, left: true })]]);
  oakRow(1, -4.2, 41, [[6.2, 4.8, 2, K('potter', { right: true, sign: 'coin' })], [4.8, 5, 2, G({ left: true })]]);
  oakRow(1, 1.6, 54.6, [[4.6, 5, 2, G({ right: true })], [5.8, 4.6, 1, K('farm', { left: true })]]);
  oakRow(3, 7.4, 24.6, [[4.6, 5, 2, G({ left: true })], [6, 4.8, 2, K('merchant', { right: true, stone: true })]]);
  oakRow(3, 2.6, 41.6, [[4.6, 5, 3, G({ left: true })], [4.6, 5, 2, G({ right: true, shop: 'tools', sign: 'anvil' })]]);
  // North street.
  oakRow(1, -7.6, -36, [[4.6, 5, 3, G({ right: true })], [6, 4.8, 2, K('family', { left: true })]]);
  oakRow(1, -2.4, -52.6, [[6.2, 4.8, 2, K('tavern', { sign: 'mug', right: true, dormer: true })], [4.6, 5, 2, G({ left: true, shop: 'fruit' })]]);
  oakRow(1, -8.2, -67, [[5.8, 4.6, 1, K('woodcutter', { right: true })], [4.6, 5, 2, G({ left: true })]]);
  oakRow(3, 3.8, -52.6, [[4.6, 5, 2, G({ left: true })], [6.2, 4.8, 2, K('family', { right: true, stone: true })]]);
  oakRow(3, -1.8, -67, [[4.8, 5, 2, G({ free: true })]]);
  // The gentlefolk's garden in the north-west.
  const rich = { stone: true, dormer: true, tile: 0x7a7c86, wall: 0xf4ecd8 };
  oakRow(0, -44, -48, [[7, 5.2, 2, K('merchant', { ...rich, left: true, paintwork: 0x35506e })], [1.4, 0, 0], [6.8, 5, 2, K('scholar', { ...rich, ivy: true, paintwork: 0x7a2a22 })], [1.4, 0, 0], [5.6, 5.2, 3, { ...rich, free: true }]]);
  oakRow(1, -50.6, -40, [[7, 5.2, 2, K('merchant', { ...rich, free: true, sign: 'coin' })], [1.6, 0, 0], [6.6, 5, 2, { ...rich, free: true, ivy: true }]]);
  oakRow(2, -20.6, -40.4, [[4.8, 5, 3, G({ right: true })], [1.4, 0, 0], [4.8, 5, 2, G({ left: true })], [1.4, 0, 0], [6.4, 4.8, 2, { ...rich, left: true, right: true }]]);
  // Crooked Lane in the south-west: small, old and thatched.
  oakRow(0, 36, -38, [[5.6, 4.4, 1, K('farm', { thatch: true, left: true })], [4.6, 4.4, 1, { thatch: true }], [5, 4.4, 1, { thatch: true, wall: 0xdccba8 }], [4.4, 4.6, 2, G({ right: true })]]);
  oakRow(2, 41, -42, [[4.6, 4.4, 1, { thatch: true, left: true, right: true }], [1.2, 0, 0], [5.6, 4.4, 1, K('family', { thatch: true, wall: 0xdccba8, right: true })], [4.6, 4.4, 1, { thatch: true }], [4.4, 4.4, 1, { thatch: true, right: true, left: true }]]);
  oakRow(1, -46.6, 15.6, [[4.6, 4.4, 1, { thatch: true, free: true }], [1, 0, 0], [5.6, 4.4, 1, K('woodcutter', { thatch: true, free: true })], [.9, 0, 0], [4.6, 4.4, 1, { thatch: true, free: true, wall: 0xdccba8 }]]);
  // Hammer Lane in the south-east: the craftsmen.
  oakRow(0, 36, 14.4, [[4.6, 5, 2, G({ left: true, shop: 'tools', sign: 'anvil' })], [6.2, 4.8, 1, K('smith', { stone: true, sign: 'anvil' })], [4.6, 5, 2, G({ shop: 'pots' })], [6, 4.8, 2, K('weaver', { sign: 'shears' })], [4.6, 5, 2, G({ right: true, shop: 'cloth' })]]);
  oakRow(2, 41, 9.4, [[4.6, 5, 2, G({ right: true })], [6, 4.8, 2, K('potter', { sign: 'coin' })], [4.6, 5, 2, G({ shop: 'tools' })], [5.2, 4.8, 1, { stone: true }], [6, 4.6, 1, K('woodcutter')], [4.6, 5, 2, G({ left: true })]]);
  oakRow(1, 44.4, 12, [[4.6, 5, 2, G({ right: true })], [6, 4.8, 2, K('smith', { stone: true, sign: 'anvil', left: true })]]);
  oakRow(3, 50.4, 9.6, [[4.6, 5, 2, G({ left: true, shop: 'tools' })], [6, 4.8, 1, K('family', {})], [4.6, 4.8, 2, G()], [4.6, 5, 2, G({ right: true, shop: 'cloth' })]]);
  // The barracks by the south gate, and the hall in the lord's yard.
  oakRow(2, 60.6, 13, [[7, 5.2, 2, K('guard', { stone: true, left: true, right: true, tile: 0x7a7c86, sign: 'coin' })], [6.4, 5, 2, { stone: true, left: true, right: true, tile: 0x7a7c86 }]]);
  oakRow(0, -57.6, 20.4, [[7, 5, 2, K('scholar', { stone: true, free: true, dormer: true, tile: 0x4f608c, paintwork: 0x7a2a22 })]]);
});
