// ---------- Horses: how one is made and how it moves ----------
// One mesh moved by bones, drawn in the pixel pass like the people. All horses share the same shape; a coat is only another list of
// colours, and the saddle, the bridle and the reins are the last part of the shape, left out for the ones at grass.
// The feet come first, as with people (17-actors.js): each hoof stands where it stands and the leg is worked out to meet it.
const COATS = {
  bay: { body: 0x8a4a24, belly: 0x6f3a1c, mane: 0x1c1310, points: 0x20150f, socks: [0, 0, .2, 0], face: 'star', cloth: 0x7d2a24 },
  chestnut: { body: 0xa9561f, belly: 0x8c4519, mane: 0xc4793a, points: 0x8a431a, socks: [.3, .3, .34, .22], face: 'blaze', cloth: 0x2f4a7a },
  black: { body: 0x35302f, belly: 0x282423, mane: 0x141112, points: 0x1b1717, socks: [0, .2, 0, 0], face: 'star', cloth: 0xb08a3a },
  grey: { body: 0xb9b8b4, belly: 0xa6a4a0, mane: 0x8b8984, points: 0x5e5c5c, socks: [0, 0, 0, 0], face: '', dapple: true, cloth: 0x2c625a },
  honey: { body: 0xd09a4c, belly: 0xb98240, mane: 0xf1e4c4, points: 0xb98444, socks: [.2, .3, .34, .3], face: 'blaze', cloth: 0x55306a },
  pied: { body: 0xe8dfcf, belly: 0xd6cab6, mane: 0x3a2418, points: 0xe2d8c6, socks: [.1, .1, .1, .1], face: 'blaze', patch: 0x6e3f22, cloth: 0x3d5c3a }
};
// The barrel of the body, slice by slice: [along, half width, half height, height of the middle].
const HORSE_BODY = [[-.8, .03, .06, 1.24], [-.75, .14, .19, 1.2], [-.62, .235, .275, 1.205], [-.42, .275, .3, 1.2], [-.16, .28, .3, 1.155], [.1, .278, .325, 1.13], [.3, .262, .35, 1.16], [.46, .228, .335, 1.17], [.59, .18, .27, 1.13], [.68, .105, .17, 1.09], [.715, .02, .05, 1.08]];
const horseGirth = z => { let i = 0; while (i < HORSE_BODY.length - 2 && z > HORSE_BODY[i + 1][0]) i++; const a = HORSE_BODY[i], b = HORSE_BODY[i + 1], f = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, k) => v + (b[k] - v) * f); };
const HORSE_Y = 1.17, NECK_LEAN = .8, FACE_DOWN = .72, POLL = [1.28 + .8 * Math.cos(NECK_LEAN), .42 + .8 * Math.sin(NECK_LEAN)];
// Legs, [height, along]: shoulder or hip, knee or hock, fetlock. In the order left fore, right fore, left hind, right hind.
const FORELEG = [[1.17, .36], [.56, .405], [.135, .385]], HINDLEG = [[1.2, -.4], [.6, -.645], [.135, -.6]];
const horseKit = { shape: null, plain: null, coats: {}, material: null };
function horseShape() {
  const pos = [], nor = [], pat = [], ids = [], wts = [], what = [], names = []; let bare = 0; const at0 = HORSE_BONES;
  const add = (geo, name, weigh, pattern = ['plain', 1, 1]) => {      // weigh: a bone, or a function giving [bone, bone, share of the second]
    if (geo.index) geo = geo.toNonIndexed(); const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; if (!names.includes(name)) names.push(name); const id = names.indexOf(name);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [a, b = a, t = 0] = typeof weigh === 'function' ? weigh(x, y, z) : [weigh];
      pos.push(x, y, z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); pat.push(uv ? uv.getX(i) * pattern[1] : 0, uv ? uv.getY(i) * pattern[2] : 0, PATTERN[pattern[0]]); ids.push(at0[a].i, at0[b].i, 0, 0); wts.push(1 - t, t, 0, 0); what.push(id);
    }
  };
  const along = (rings, seg = 14, sub = 3) => loft(rings.map(([s, w, h, y]) => [s, w, h, -y]), { seg, sub }).rotateX(Math.PI / 2);      // a shape lying along z
  add(along(HORSE_BODY, 16, 2), 'body', 'body');
  // Neck: built upright, then leaned forward about its foot.
  const neckPlace = g => g.rotateX(NECK_LEAN).translate(0, 1.28, .42), upNeck = (y, z) => (y - 1.28) * Math.cos(NECK_LEAN) + (z - .42) * Math.sin(NECK_LEAN);
  const neckBy = (x, y, z) => { const s = upNeck(y, z); return s < .2 ? ['body', 'neck1', smooth(s, -.22, .12)] : s < .66 ? ['neck1', 'neck2', smooth(s, .26, .58)] : ['neck2', 'head', smooth(s, .72, .88)]; };
  const NECK = [[-.26, .09, .16, .03], [-.16, .165, .285, .035], [-.02, .162, .29, .02], [.14, .136, .25, 0], [.3, .112, .212, -.018], [.46, .096, .184, -.03], [.62, .084, .16, -.024], [.76, .077, .136, .002], [.87, .055, .09, .03]];
  add(neckPlace(loft(NECK, { seg: 12, sub: 2 })), 'neck', neckBy);
  const crest = s => { let i = 0; while (i < NECK.length - 2 && s > NECK[i + 1][0]) i++; const a = NECK[i], b = NECK[i + 1], f = (s - a[0]) / (b[0] - a[0]); return a[3] - a[2] + (b[3] - b[2] - a[3] + a[2]) * f; };
  // The mane: broad overlapping locks, most of them falling to the right.
  const lock = (points, wide, name, weigh, pattern = ['hair', 5, 6]) => {       // points: [x, y, z]; wide: half widths; each lock lies along the neck
    const p = [], n = [], uv = [], idx = [], w = V(0, Math.cos(NECK_LEAN), Math.sin(NECK_LEAN)); points.forEach(([x, y, z], i) => { const k = wide[i]; for (const e of [-1, 0, 1]) { p.push(x + (e ? 0 : Math.sign(x || -1) * .014), y + w.y * k * e, z + w.z * k * e); n.push(Math.sign(x || -1) * .9, .45, 0); uv.push(e * .1 + points[0][2], i * .1); } if (i) for (const e of [0, 1]) { const k0 = (i - 1) * 3 + e; idx.push(k0, k0 + 1, k0 + 3, k0 + 1, k0 + 4, k0 + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); add(g, name, weigh, pattern);
  };
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const s = .06 + i * .088, c = crest(s), long = (side < 0 ? .3 : .15) * (1 - .25 * Math.abs(i - 4) / 4) * (.9 + .2 * Math.abs(Math.sin(i * 2.7 + side))), Y = 1.28 + s * Math.cos(NECK_LEAN) - c * Math.sin(NECK_LEAN), Z = .42 + s * Math.sin(NECK_LEAN) + c * Math.cos(NECK_LEAN), out = .1 - .035 * s;
    const up = s < .42 ? 'neck1' : 'neck2', wave = up === 'neck1' ? 'mane1' : 'mane2', top = Y + .025;
    lock([[0, top, Z], [side * out * .72, top - .035, Z + .012], [side * (out + .034), top - long * .45, Z + .02], [side * (out + .04), top - long * .8, Z + .01], [side * (out + .02), top - long, Z - .015]], [.06, .068, .062, .046, .008], 'mane', (x, y) => [up, wave, smooth(top - y, .06, long)]);
  }
  add(neckPlace(loft([[.02, .014, .03, crest(.02) + .005], [.2, .02, .036, crest(.2)], [.5, .022, .036, crest(.5)], [.78, .018, .032, crest(.78)]], { seg: 6, sub: 2 })), 'mane', neckBy, ['hair', 2, 8]);
  // Head, made level and tipped down.
  const headPlace = g => g.scale(1.07, 1.07, 1.07).rotateX(FACE_DOWN).translate(0, ...POLL), head = (g, name, pattern) => add(headPlace(g), name, 'head', pattern);
  const HEAD = [[-.13, .025, .04, -.02], [-.09, .07, .09, -.02], [0, .096, .138, -.04], [.09, .094, .142, -.048], [.18, .076, .108, -.03], [.28, .058, .08, -.02], [.38, .053, .064, -.02], [.46, .06, .064, -.026], [.52, .055, .055, -.034], [.56, .03, .03, -.04]], skull = z => { let i = 0; while (i < HEAD.length - 2 && z > HEAD[i + 1][0]) i++; const a = HEAD[i], b = HEAD[i + 1], f = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, k) => v + (b[k] - v) * f); };
  head(along(HEAD, 12, 2), 'head');
  for (const s of [-1, 1]) {
    head(oval(.02, .024, .03).translate(s * .081, .022, .115), 'eye'); head(oval(.007, .007, .007).translate(s * .098, .034, .125), 'glint'); head(oval(.026, .012, .042).rotateX(-.1).translate(s * .078, .05, .112), 'lid');
    head(oval(.012, .02, .017).translate(s * .046, -.012, .52), 'dark'); head(box(.012, .005, .1).translate(s * .043, -.062, .49), 'dark');
    add(headPlace(loft([[0, .026, .022], [.05, .034, .024, .004], [.11, .024, .016, .008], [.16, .004, .004, .012]], { seg: 7, sub: 1 }).rotateZ(-s * .22).translate(s * .048, .085, -.045)), 'ear', s > 0 ? 'ear1' : 'ear0'); add(headPlace(oval(.016, .05, .006).translate(0, .07, .024).rotateZ(-s * .22).translate(s * .048, .085, -.045)), 'inner', s > 0 ? 'ear1' : 'ear0');
  }
  for (const [x, l] of [[-.03, .17], [.026, .2], [0, .24]]) { const g = loft([[0, .006, .03], [-l * .5, .008, .034, .008], [-l, .003, .006, .004]].map(r => [r[0], r[2], r[1], r[3]]), { seg: 5, sub: 2 }); add(headPlace(g.rotateX(-Math.PI / 2 + .14).translate(x, .122, -.03)), 'mane', 'head', ['hair', 2, 8]); }
  // Tail: a strong dock and a long fall of hair.
  const T0 = HORSE_BONES.tail0; add(loft([[.03, .035, .03, .05], [-.03, .05, .045, 0], [-.13, .06, .055, -.055], [-.35, .08, .07, -.09], [-.6, .088, .075, -.09], [-.8, .07, .06, -.075], [-.96, .012, .012, -.06]], { seg: 8, sub: 2, wave: (a, y) => .13 * Math.sin(a * 4 + y * 9) * smooth(-y, .05, .3) }).translate(0, T0.y, T0.z), 'mane', (x, y) => { const d = T0.y - y; return d < .5 ? ['tail0', 'tail1', smooth(d, .16, .4)] : ['tail1', 'tail2', smooth(d, .5, .76)]; }, ['hair', 4, 6]);
  // Legs.
  for (const [i, s, L] of [[0, 1, FORELEG], [1, -1, FORELEG], [2, 1, HINDLEG], [3, -1, HINDLEG]]) {
    const fore = i < 2, x = s * .165, top = 'top' + i, joint = 'joint' + i, foot = 'foot' + i, name = 'leg' + i, r = (y, w, d, z, X = x) => [y, w, d, z, X];
    add(loft(fore ? [r(.53, .042, .05, .405), r(.6, .05, .06, .402), r(.7, .049, .066, .39), r(.82, .062, .092, .38), r(.95, .078, .13, .375, s * .158), r(1.1, .082, .165, .37, s * .15), r(1.26, .04, .1, .36, s * .13)]
      : [r(.565, .043, .058, -.648), r(.65, .046, .066, -.625), r(.77, .062, .1, -.555), r(.91, .092, .165, -.475, s * .16), r(1.07, .118, .215, -.435, s * .15), r(1.22, .115, .21, -.425, s * .14), r(1.36, .05, .12, -.43, s * .12)], { seg: 10, sub: 2 }), name, (X, y) => y > .9 ? [top, 'body', smooth(y, 1.02, 1.3) * .8] : [top, joint, 1 - smooth(y, L[1][0] - .05, L[1][0] + .06)]);
    add(loft(fore ? [r(.125, .04, .046, .388), r(.18, .031, .039, .386), r(.31, .028, .036, .39), r(.45, .03, .038, .398), r(.53, .043, .051, .404), r(.585, .047, .056, .408), r(.64, .04, .05, .402)]
      : [r(.125, .041, .047, -.597), r(.185, .032, .041, -.602), r(.34, .031, .043, -.62), r(.49, .036, .05, -.636), r(.575, .046, .062, -.655), r(.625, .044, .058, -.662), r(.68, .036, .044, -.64)], { seg: 9, sub: 2 }), name, (X, y) => y > .4 ? [joint, top, smooth(y, L[1][0], L[1][0] + .1)] : [joint, foot, 1 - smooth(y, .125, .2)]);
    const F = L[2][1]; add(loft([r(.05, .046, .052, F + .055), r(.095, .038, .044, F + .03), r(.15, .038, .045, F + .002)], { seg: 9, sub: 2 }), name, foot); add(loft([r(0, .062, .072, F + .07), r(.02, .06, .069, F + .066), r(.068, .047, .054, F + .05)], { seg: 9, sub: 1 }), 'hoof', foot);
  }
  bare = pos.length / 3;
  // ----- Saddle, bridle and reins -----
  // A sheet laid over the back: for each place along and round the body, how far out it lies.
  const sheet = (name, z0, z1, a0, a1, lift, nz, na, pattern, weigh = 'body') => {
    const p = [], uv = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= na; i++) { const z = z0 + (z1 - z0) * j / nz, a = a0 + (a1 - a0) * i / na, [, w, h, y] = horseGirth(z), o = lift(z, a); p.push(Math.sin(a) * (w + .012 + o), y + Math.cos(a) * (h + .012 + o), z); uv.push(a * .3, z); if (i && j) { const k = j * (na + 1) + i; idx.push(k - na - 2, k - 1, k - na - 1, k - na - 1, k - 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, name, weigh, pattern);
  }, LEATHERY = ['leather', 3, 8];
  sheet('cloth', -.4, .33, -1.62, 1.62, (z, a) => .012 + .012 * Math.sin(z * 26) * smooth(Math.abs(a), .9, 1.6), 6, 12, ['wool', 20, 20]); for (const [z0, z1] of [[-.415, -.37], [.3, .345]]) sheet('trim', z0, z1, -1.63, 1.63, () => .02, 1, 12); for (const s of [-1, 1]) sheet('trim', -.41, .34, s * 1.54, s * 1.65, z => .021 + .012 * Math.sin(z * 26), 9, 1);
  const seat = (z, a) => .036 + (.085 * smooth(z, .06, .22) + .105 * smooth(-z, .06, .25)) * Math.cos(clamp(a * 1.1, -1.57, 1.57)) ** .8;
  sheet('leather', -.27, .235, -.98, .98, seat, 8, 10, LEATHERY); for (const e of [-1, 1]) sheet('leather', e < 0 ? -.3 : .235, e < 0 ? -.27 : .262, -.98, .98, (z, a) => (e < 0 ? z > -.285 : z < .25) ? seat(e < 0 ? -.27 : .235, a) : .02, 1, 10, LEATHERY);
  for (const s of [-1, 1]) sheet('strap', -.13, .19, s * .62, s * 1.5, () => .044, 3, 6, LEATHERY); sheet('strap', .13, .2, -Math.PI, Math.PI, () => .02, 1, 16, LEATHERY);
  add(new THREE.TorusGeometry(.052, .012, 5, 9).scale(1, .8, 1).translate(0, 1.13 + .33 + .135, .235), 'metal', 'body');
  for (const s of [-1, 1]) { add(limb(V(s * .3, 1.3, .06), V(s * .352, .965, .1), .011, .011, 4), 'strap', 'body'); add(new THREE.TorusGeometry(.066, .011, 5, 10).rotateY(Math.PI / 2 * 0).translate(s * .352, .905, .1), 'metal', 'body'); add(box(.13, .014, .06).translate(s * .352, .845, .1), 'metal', 'body'); }
  const band = (z0, z1, o = .007) => { const a = skull(z0), b = skull(z1); head(along([[z0, a[1] + o, a[2] + o, a[3]], [z1, b[1] + o, b[2] + o, b[3]]], 14, 1), 'strap'); }; band(.315, .35); band(-.028, .0); for (const s of [-1, 1]) { head(limb(V(s * .1, .03, -.01), V(s * .066, -.03, .33), .008, .008, 4), 'strap'); head(limb(V(s * .063, -.03, .33), V(s * .062, -.055, .43), .008, .008, 4), 'strap'); head(new THREE.TorusGeometry(.024, .007, 5, 9).rotateY(Math.PI / 2).translate(s * .064, -.05, .44), 'metal'); head(oval(.012, .012, .012).translate(s * .105, .055, -.012), 'metal'); }
  const bit = s => V(s * .071, -.054, .47).applyAxisAngle(V(1, 0, 0), FACE_DOWN).add(V(0, ...POLL)), R0 = HORSE_BONES.rein;
  for (const s of [-1, 1]) { const from = bit(s), to = V(s * .03, R0.y, R0.z), n = 10, p = t => from.clone().lerp(to, t).add(V(s * Math.sin(Math.PI * t) * .085, -Math.sin(Math.PI * t) * .05, 0)); for (let k = 0; k < n; k++) add(limb(p(k / n), p((k + 1) / n), .0085, .0085, 3), 'strap', (x, y, z) => ['head', 'rein', clamp((z - from.z) / (to.z - from.z), 0, 1)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('pattern', new THREE.Float32BufferAttribute(pat, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
  g.setAttribute('from', new THREE.Uint32BufferAttribute(what.map((_, i) => i), 1)); const plain = coarse(g, .12); g.deleteAttribute('from'); let few = 0; while (few < plain.attributes.from.count && plain.attributes.from.getX(few) < bare) few++;
  Object.assign(horseKit, { shape: g, plain, bare, few, what, names }); horseKit.material = bodyMaterial.clone(); horseKit.material.onBeforeCompile = bodyMaterial.onBeforeCompile;
}
// Bones: name: [parent, height and place]. x is to the horse's left.
const HORSE_BONES = (() => {
  const B = {}, bone = (name, parent, x, y, z) => { B[name] = { i: Object.keys(B).length, parent, x, y, z }; }, up = s => [1.28 + s * Math.cos(NECK_LEAN), .42 + s * Math.sin(NECK_LEAN)];
  bone('body', null, 0, HORSE_Y, 0); bone('neck1', 'body', 0, ...up(0)); bone('neck2', 'neck1', 0, ...up(.42)); bone('head', 'neck2', 0, ...POLL); bone('mane1', 'neck1', 0, ...up(.2).map((v, i) => v + (i ? -.14 : .14))); bone('mane2', 'neck2', 0, ...up(.6).map((v, i) => v + (i ? -.1 : .1)));
  for (const s of [-1, 1]) { const y = .085, z = -.045, c = Math.cos(FACE_DOWN), q = Math.sin(FACE_DOWN); bone(s > 0 ? 'ear1' : 'ear0', 'head', s * .048, POLL[0] + y * c - z * q, POLL[1] + y * q + z * c); }
  bone('tail0', 'body', 0, 1.36, -.75); bone('tail1', 'tail0', 0, 1.06, -.84); bone('tail2', 'tail1', 0, .74, -.84);
  [[1, FORELEG], [-1, FORELEG], [1, HINDLEG], [-1, HINDLEG]].forEach(([s, L], i) => { bone('top' + i, 'body', s * .15, ...L[0]); bone('joint' + i, 'top' + i, s * .165, ...L[1]); bone('foot' + i, 'joint' + i, s * .165, ...L[2]); });
  bone('rein', 'body', 0, 1.62, .42); return B;
})();
function horseColours(kind, geo, from) {                // the coat, corner by corner
  const C = COATS[kind], K = horseKit, p = K.shape.attributes.position, n = K.shape.attributes.normal, count = geo.attributes.position.count, out = new Float32Array(count * 3), c = new THREE.Color(), d = new THREE.Color(), WHITE = 0xe9e2d6;
  for (let i = 0; i < count; i++) {
    const k = from ? from.getX(i) : i, x = p.getX(k), y = p.getY(k), z = p.getZ(k), name = K.names[K.what[k]]; let shade = .8 + .2 * (n.getY(k) + 1) / 2;
    const Y = y - POLL[0], Z = z - POLL[1], nose = -Y * Math.sin(FACE_DOWN) + Z * Math.cos(FACE_DOWN), brow = Y * Math.cos(FACE_DOWN) + Z * Math.sin(FACE_DOWN);      // place on the head: along it, and up from it
    const patch = C.patch && Math.sin(x * 5 + z * 5.2 + 1.1) + Math.sin(y * 6.3 - z * 3.1 + x * 3) > .15;
    if (name === 'body' || name === 'neck') { c.set(patch ? C.patch : C.body); if (!patch) c.lerp(d.set(C.belly), 1 - smooth(y, .84, 1.12)); if (C.dapple) { const s = Math.sin(x * 34 + Math.sin(z * 21) * 1.3) * Math.sin(z * 33 + y * 8) * Math.sin(y * 31 + x * 9); shade *= 1 + .16 * smooth(s, .15, .5) - .07 * smooth(-z - .1, .1, .5); } }
    else if (name.startsWith('leg')) { const L = +name[3], sock = C.socks[L]; c.set(C.patch && patch && y > .7 ? C.patch : C.body).lerp(d.set(C.points), 1 - smooth(y, .5, .86)); if (y < sock) c.set(WHITE); }
    else if (name === 'head' || name === 'lid') { c.set(patch && C.patch ? C.patch : C.body); if (C.dapple) shade *= .95; c.lerp(d.set(C.patch ? 0x8a6a5c : 0x2a201d), smooth(nose, .4, .5) * .85); if (name === 'head' && brow > .015 && (C.face === 'blaze' && Math.abs(x) < .03 + .012 * Math.sin(nose * 12) && nose < .5 && nose > .01 || C.face === 'star' && Math.hypot(x, (nose - .1) * .7) < .032)) c.set(WHITE); if (name === 'lid') shade *= .72; }
    else if (name === 'ear') c.set(C.patch || C.body).multiplyScalar(.9); else if (name === 'mane') c.set(C.mane); else if (name === 'hoof') c.set(C.socks[0] > .2 ? 0x8a7a62 : 0x2f2620); else if (name === 'inner') c.set(0x9c7560); else if (name === 'eye') c.set(0x0d0908); else if (name === 'glint') c.set(0xffffff); else if (name === 'dark') c.set(0x120d0c);
    else if (name === 'cloth') c.set(C.cloth); else if (name === 'trim') c.set(0xd8b45a); else if (name === 'leather') c.set(0x7a4526); else if (name === 'strap') c.set(0x4a2a18); else c.set(0xb7bcc2);
    if (!['glint', 'eye'].includes(name)) c.multiplyScalar(shade); c.toArray(out, i * 3);
  }
  return new THREE.Float32BufferAttribute(out, 3);
}
function horseCoat(kind, saddled) {                    // [near, far] shapes in this coat, made when first wanted
  if (!horseKit.shape) horseShape(); const id = kind + (saddled ? 1 : 0); if (horseKit.coats[id]) return horseKit.coats[id];
  const other = horseKit.coats[kind + (saddled ? 0 : 1)], K = horseKit; return K.coats[id] = [[K.shape, null, K.bare], [K.plain, K.plain.attributes.from, K.few]].map(([base, from, bare], j) => {
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'pattern', 'skinIndex', 'skinWeight']) g.setAttribute(k, base.attributes[k]); g.setAttribute('color', other ? other[j].attributes.color : horseColours(kind, base, from)); if (!saddled) g.setDrawRange(0, bare); return g;
  });
}
function makeHorse(coat = 'bay', saddled = true) {
  const group = new THREE.Group(), B = {}, bones = [], [near, far2] = horseCoat(coat, saddled);
  for (const [name, d] of Object.entries(HORSE_BONES)) { const b = new THREE.Bone(), up = d.parent && HORSE_BONES[d.parent]; b.position.set(d.x - (up ? up.x : 0), d.y - (up ? up.y : 0), d.z - (up ? up.z : 0)); (up ? B[d.parent] : group).add(b); B[name] = b; bones.push(b); b.userData.rest = b.position.clone(); }
  group.updateMatrixWorld(true); const mesh = new THREE.SkinnedMesh(near, horseKit.material); group.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(V(0, 1.15, .1), 1.9); mesh.castShadow = true; mesh.layers.set(1); group.rotation.order = 'YXZ';
  return { group, mesh, B, near, far: far2, away(d) { mesh.geometry = d < 20 ? near : far2; mesh.castShadow = d < 34; } };
}

// ----- How it moves -----
// When each hoof comes down, as a share of the stride: walk in four even beats, trot in two, canter in three, gallop in four quick ones and a leap.
const GAITS = [[1.9, [.25, .75, 0, .5]], [4.4, [.5, 1, 0, .5]], [7.2, [.35, 1.05, .05, .75]], [10.5, [.35, 1.21, -.02, .85]]], gaitNow = [0, 0, 0, 0];
const strideOf = v => .95 + .35 * v;                   // metres in one stride
const legRest = [FORELEG, HINDLEG].map(L => { const turn = (a, b) => Math.atan2(b[1] - a[1], a[0] - b[0]), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); return { a: len(L[0], L[1]), b: len(L[1], L[2]), u: turn(L[0], L[1]), l: turn(L[1], L[2]) }; });
// o: speed, turn (radians a second), y and vy (off the ground), graze and alert 0..1, rear (seconds left), nod (a small number of its own). What it remembers is kept in o.gait.
function poseHorse(shape, o, dt, time) {
  const B = shape.B, g = o.gait ||= { phase: (o.nod || 0) % 1, v: 0, down: 0, up: 0, air: 0, turn: 0, rear: 0, fast: 0, lead: 1, tail: 0, ripple: 0 }, ease = k => 1 - Math.exp(-dt * k), nod = o.nod || 0;
  const v = Math.max(o.speed || 0, Math.min(1, Math.abs(o.turn || 0) * .55)); g.v += (v - g.v) * ease(14); g.turn += ((o.turn || 0) - g.turn) * ease(6); g.down += ((o.graze || 0) - g.down) * ease(1.9); g.up += ((o.alert || 0) - g.up) * ease(5);
  const V0 = g.v, L = strideOf(V0), go = smooth(V0, .05, .6), trot = smooth(V0, 2.2, 3.4), run = smooth(V0, 5.4, 7), fast = smooth(V0, 7.6, 10.5), two = Math.PI * 2, flies = (o.y || 0) > .03; g.fast = fast;
  g.phase = (g.phase + dt * V0 / L * (flies ? .35 : 1)) % 1; g.air += ((flies ? 1 : 0) - g.air) * ease(flies ? 16 : 13); if (o.rear > 0) o.rear = Math.max(0, o.rear - dt); g.rear += ((o.rear > .28 ? 1 : 0) - g.rear) * ease(o.rear > .28 ? 8 : 6);
  if (go < .1 || trot > .2 && trot < .8) g.lead = g.turn < -.25 ? -1 : g.turn > .25 ? 1 : g.lead;      // the leading leg is the one on the inside of the bend
  { let i = 0; while (i < 2 && V0 > GAITS[i + 1][0]) i++; const [a, A] = GAITS[i], [b, C] = GAITS[i + 1], f = smooth(V0, a + (b - a) * .25, a + (b - a) * .7); for (let k = 0; k < 4; k++) gaitNow[k] = A[k] + (C[k] - A[k]) * f; }
  const c0 = g.phase, u = clamp((o.vy || 0) / 5, -1, 1), air = g.air, rear = g.rear, paw = Math.sin(time * 9);
  // The body: two small bobs a stride at walk and trot, one long rocking at canter and gallop.
  const bob = (Math.cos((c0 - .37) * two * 2) * .012 * go * (1 - trot) + Math.cos((c0 - .92) * two * 2) * .034 * trot * (1 - run) + Math.cos((c0 - .68) * two) * (.055 + .02 * fast) * run) * (1 - air);
  const rock = (Math.cos((c0 - .4) * two) * (.075 - .015 * fast) * run + Math.cos((c0 - .1) * two * 2) * .012 * go * (1 - run)) * (1 - air), shift = Math.sin(time * .31 + nod * 7) * (1 - go);
  const pitch = rock - .3 * u * air - .72 * rear + .07 * g.down, by = HORSE_Y - .014 - .03 * go - .022 * run + bob + .27 * rear + .02 * air, bz = -.12 * rear, sin = Math.sin(pitch), cos = Math.cos(pitch);
  B.body.position.set(shift * .012, by, bz); B.body.rotation.set(pitch, 0, Math.sin((c0 + .1) * two) * .022 * go * (1 - trot) + shift * .018);
  for (let i = 0; i < 4; i++) {
    const fore = i < 2, hind = !fore, M = legRest[fore ? 0 : 1], R = fore ? FORELEG : HINDLEG, k = g.lead > 0 || run < .02 ? i : i ^ 1, off = gaitNow[i] + (gaitNow[k] - gaitNow[i]) * run, half = Math.min(.44 + .09 * run, .31 * L), duty = 2 * half / L, c = (((c0 - off) % 1) + 1) % 1;
    let z, y = 0, p = 0;
    if (c < duty) { const s = c / duty; z = half * (1 - 2 * s); p = .62 * smooth(s, .68, 1); }                    // on the ground: straight back, as fast as the ground goes by
    else { const s = (c - duty) / (1 - duty), e = s * s * (3 - 2 * s) * .7 + s * .3, lift = (fore ? .11 + .13 * trot + .1 * run : .085 + .09 * trot + .12 * run) * Math.sin(Math.PI * Math.pow(s, .82)); z = -half + 2 * half * e + .1 * half * Math.sin(Math.PI * s) * (s > .5 ? 1 : -1) * run; y = lift; p = .62 * (1 - smooth(s, 0, .12)) + (1.25 + .3 * run) * Math.sin(Math.PI * clamp(s / .78, 0, 1)) * smooth(s, 0, .15) * (s < .78 ? 1 : 0) - .16 * Math.sin(Math.PI * clamp((s - .7) / .3, 0, 1)); }
    z *= go; y *= go; p *= go;
    if (hind && i === (nod > .5 ? 2 : 3)) { const rest = (1 - go) * smooth(Math.sin(time * .13 + nod * 9), .1, .4) * (1 - air) * (1 - rear); z += .07 * rest; p += .5 * rest; }     // one hind leg takes its ease
    if (air > .01) { const push = smooth(u, .35, 1), land = smooth(-u, .35, 1), side = i % 2 ? .06 : -.06; const Z = fore ? .2 + .12 * land + side : -.5 * push + .06 * (1 - push) + side, Y = fore ? .5 * (1 - land) * (1 - push * .5) + .03 : .42 * (1 - push) * (1 - land * .75) + .02, P = fore ? 1.35 * (1 - land) : .9 * push + .9 * (1 - push) * (1 - land); z += (Z - z) * air; y += (Y - y) * air; p += (P - p) * air; }
    if (rear > .01) { if (fore) { const q = i % 2 ? paw : -paw; z += (.34 + q * .12 - z) * rear; y += (.86 + q * .13 - y) * rear; p += (1.1 - p) * rear; } else { z += ((i % 2 ? .06 : -.05) - z) * rear; y *= 1 - rear; p *= 1 - rear; } }
    // From the hoof to the fetlock; it rolls over the toe.
    const fy = y + .135 * Math.cos(p) + .145 * Math.sin(Math.max(0, p)), fz = R[2][1] + z + .135 * Math.sin(p) + .145 * (1 - Math.cos(p)), slide2 = clamp(z, -.5, .5) * .2, top = B['top' + i], joint = B['joint' + i], rest = top.userData.rest; top.position.z = rest.z + slide2 * (1 - rear);
    const dy = fy - by, dz = fz - bz, ty = dy * cos + dz * sin - rest.y, tz = -dy * sin + dz * cos - top.position.z;      // seen from the shoulder or hip
    const d = clamp(Math.hypot(ty, tz), Math.abs(M.a - M.b) + .05, M.a + M.b - .0015), to = Math.atan2(tz, -ty), A = Math.acos(clamp((M.a * M.a + d * d - M.b * M.b) / (2 * M.a * d), -1, 1)) * (fore ? 1 : -1), up = to + A, ky = -Math.cos(up) * M.a, kz = Math.sin(up) * M.a, low = Math.atan2(Math.sin(to) * d - kz, Math.cos(to) * d + ky);
    top.rotation.x = M.u - up; joint.rotation.x = M.l - low - top.rotation.x; B['foot' + i].rotation.x = p - pitch - top.rotation.x - joint.rotation.x;
  }
  // Neck and head: they balance the body, look round, and go down to the grass.
  const still = (1 - go) * (1 - g.down), look = Math.sin(time * .37 + nod * 11) * .3 * still * (1 - g.up), beat = Math.cos((c0 - .15) * two * 2) * .05 * go * (1 - trot) - rock * .9 * run, chew = Math.sin(time * 5.2 + nod * 20) * .02 * g.down;
  const stoop = g.down, high = g.up * .16 + rear * .1;
  B.neck1.rotation.set(-.1 * still - high + .02 * go + .26 * run + .14 * fast + beat + stoop * 1.2 + .18 * rear - .16 * u * air, look * .5 + clamp(g.turn * .16, -.3, .3), 0); B.neck2.rotation.set(-.08 * still - high * .7 + stoop * .46 - .06 * run + beat * .5, look * .7 + clamp(g.turn * .14, -.25, .25), 0);
  B.head.rotation.set(.04 * still + high * 1.2 - .16 * run - .12 * fast - beat * .9 - stoop * .98 + chew + .34 * rear, look * .3, Math.sin(time * .21 + nod * 5) * .05 * still);
  const swish = Math.max(0, Math.sin(time * .9 + nod * 13) - .72) * 3.2 * (1 - run), flick = k => Math.max(0, Math.sin(time * (1.5 + k * .47) + nod * 17 + k * 2) - .86) * 5;
  B.ear0.rotation.set(-.55 * run - .5 * rear + .18 * g.up, .5 * flick(0) * still, .2 * flick(0)); B.ear1.rotation.set(-.55 * run - .5 * rear + .18 * g.up, -.5 * flick(1) * still, -.2 * flick(1));
  const flow = run * .95 + trot * .3 + go * .08 + air * .3 + rear * .3; g.tail += (flow - g.tail) * ease(5); const wag = Math.sin(time * 5.5 + nod * 3) * swish, wave = Math.sin(c0 * two * (run > .5 ? 1 : 2));
  B.tail0.rotation.set(g.tail * .92 + wave * .06 * go + swish * .1 - pitch * .6, 0, wag * .28 + clamp(-g.turn * .12, -.3, .3)); B.tail1.rotation.set(-g.tail * .22 + Math.sin(time * 7 + nod) * .07 * run - wave * .06 * go, 0, wag * .4); B.tail2.rotation.set(-g.tail * .2 + Math.sin(time * 7 - 1.2 + nod) * .16 * run, 0, wag * .5 + Math.sin(time * 1.3 + nod * 4) * .03);
  const blow = .05 + run * .55 + air * .35 + trot * .1, rip = Math.sin(time * 11 + nod) * .12 * run + wave * .1 * go; B.mane1.rotation.set(-blow * .7 - rip, 0, -(blow * .55 + rip)); B.mane2.rotation.set(-blow * .7 + rip, 0, -(blow * .5 - rip));
}
