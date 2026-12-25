// ---------- House interiors ----------
// The room is built inside the house when the player comes up to the door, and thrown away once they
// have gone, so only one interior ever exists. It is drawn only while its door is open or they are in it.
// Each room is made of parts (four walls, ceiling, middle). A wall between the camera and the room is
// hidden along with whatever stands against it, so the view is always clear.
let indoors = null;                                  // the house the player is in
const SILL = .12, STOREY = 2.73, STAIR = { x0: 0, x1: .35, run: 2.7, wide: .92 };
const fireMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const rayMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .1, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const KINDS = ['weaver', 'bakery', 'scholar', 'family', 'tavern', 'barber', 'merchant', 'herbalist', 'guard', 'tavern', 'family', 'smith', 'tavern', 'family', 'merchant', 'farm', 'woodcutter', 'farm', 'family', 'bakery',
  'weaver', 'bakery', 'merchant', 'potter', 'scholar', 'smith', 'tavern', 'family'];
HOUSES.forEach(h => { if (h.style.kind) KINDS[h.id] = h.style.kind; });      // houses of the east country say themselves what they are
const toLocal = (h, x, z) => { const s = Math.sin(h.turn), c = Math.cos(h.turn), dx = x - h.x, dz = z - h.z; return [dx * c - dz * s, dx * s + dz * c]; };
const toWorld = (h, x, z) => { const s = Math.sin(h.turn), c = Math.cos(h.turn); return [h.x + x * c + z * s, h.z - x * s + z * c]; };

function furnish(h) {
  const keep = seed; seed = 4001 + h.id * 7919;        // each house always looks the same inside
  const X = h.w / 2 - .12, Z = h.d / 2 - .12, two = h.storeys > 1, kind = KINDS[h.id], R = Math.PI / 2;
  const root = new THREE.Group(); root.position.set(h.x, 0, h.z); root.rotation.y = h.turn;
  const piles = new Map(), solidBoxes = [[], []], lights = [], fires = [];
  const stairs = two ? { x0: STAIR.x1 - STAIR.run, x1: STAIR.x1, z1: -Z + STAIR.wide } : null;
  let level = 0, part = 'mid', F = new THREE.Matrix4();
  const floorY = () => SILL + level * STOREY;
  const put = (material, geo, color = 0xffffff) => {
    const c = new THREE.Color(color);
    if (!geo.attributes.color) paint(geo, () => c);
    geo.applyMatrix4(F); if (geo.index) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    const id = level + part + material; (piles.get(id) || piles.set(id, { level, part, material, list: [] }).get(id)).list.push(geo);
  };
  const box = (m, w, ht, d, x, y, z, color, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, ht, d), uv = g.attributes.uv;
    [[d, ht], [d, ht], [w, d], [w, d], [w, ht], [w, ht]].forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a + x, uv.getY(i) * b + z); });
    if (m === 'wood' && w > ht && w > d) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));   // grain follows the length
    put(m, g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), color);
  };
  const turned = (points, color, x, y, z, m = 'plain', seg = 10) => put(m, new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), seg).translate(x, y, z), color);
  const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => put('plain', new THREE.SphereGeometry(r, 8, 6).scale(sx, sy, sz).translate(x, y, z), color);
  const rod = (r, a, b, color, m = 'wood') => put(m, limb(a, b, r, r), color);
  const grey = (a, b) => new THREE.Color().setScalar(between(a, b));
  // Frames of reference. On a wall: x runs along it, z points into the room.
  const WALLS = { back: [0, -Z, 0, X], front: [0, Z, Math.PI, X], left: [-X, 0, R, Z], right: [X, 0, -R, Z] };
  const on = (wall, u, draw) => { const [x, z, a] = WALLS[wall]; part = wall; F = matrix(V(x, floorY(), z), a).multiply(matrix(V(u, 0, 0))); draw(); };
  const mid = (x, z, a, draw) => { part = 'mid'; F = matrix(V(x, floorY(), z), a); draw(); };
  const solid = (x0, x1, z0, z1) => {
    const a = V(x0, 0, z0).applyMatrix4(F), b = V(x1, 0, z1).applyMatrix4(F);
    solidBoxes[level].push([Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)]);
  };
  const lamp = (x, y, z, power) => { const p = V(x, y, z).applyMatrix4(F); lights.push({ level, at: V(...[toWorld(h, p.x, p.z)[0], p.y, toWorld(h, p.x, p.z)[1]]), power, phase: rand() * 9 }); };

  // ----- Small things -----
  const CLAY = [0xb5673f, 0x9c5434, 0x6f8a86, 0xc2a26e, 0x7a4a34];
  const mug = (x, y, z) => { turned([[0, 0], [.045, 0], [.042, .11], [.036, .11], [.036, .02]], 0x8a6238, x, y, z); put('plain', new THREE.TorusGeometry(.03, .008, 4, 8).translate(x + .05, y + .055, z), 0x6b4a2a); };
  const bowl = (x, y, z, food) => { turned([[0, 0], [.05, 0], [.095, .06], [.085, .06], [.04, .015]], 0x9a7044, x, y, z); if (food) turned([[0, .045], [.075, .043]], food, x, y, z); };
  const jug = (x, y, z, color = CLAY[Math.floor(rand() * 5)], s = 1) => turned([[0, 0], [.07, 0], [.1, .08], [.085, .17], [.045, .23], [.055, .28]].map(p => p.map(v => v * s)), color, x, y, z);
  const pot = (x, y, z, s = 1, color = CLAY[Math.floor(rand() * 5)]) => turned([[0, 0], [.08, 0], [.12, .09], [.1, .19], [.075, .21], [.085, .24]].map(p => p.map(v => v * s)), color, x, y, z);
  const loaf = (x, y, z, a = rand() * 3) => { put('plain', new THREE.SphereGeometry(.1, 9, 6).scale(1.35, .62, .85).rotateY(a).translate(x, y + .05, z), 0xc08a45); for (const k of [-.05, .02, .09]) put('plain', new THREE.BoxGeometry(.016, .012, .11).translate(k, .112 - k * k * 2, 0).rotateY(a).translate(x, y, z), 0xe8c88a); };
  const bottle = (x, y, z, color) => turned([[0, 0], [.035, 0], [.037, .12], [.014, .17], [.014, .22], [.019, .225]], color, x, y, z, 'plain', 8);
  const books = (x, y, z, n) => { for (let i = 0; i < n; i++) { const t = between(.028, .05), ht = between(.19, .26); box('plain', t, ht, .17, x + t / 2, y + ht / 2, z, [0x7a2f2a, 0x35506e, 0x4f6b3a, 0x8a6a34, 0x55306a, 0x3a3026][Math.floor(rand() * 6)], 0, 0, i === n - 1 ? -.12 : 0); box('plain', t * 1.02, .012, .172, x + t / 2, y + ht * .8, z, 0xc9a23c); x += t + .003; } };
  const candle = (x, y, z, tall = .13, light = 0) => {
    turned([[0, 0], [.055, 0], [.06, .012], [.02, .018], [.02, .03]], 0x8a7a4a, x, y, z);
    put('plain', new THREE.CylinderGeometry(.016, .019, tall, 7).translate(x, y + .02 + tall / 2, z), 0xf0e2bc);
    put('fire', new THREE.SphereGeometry(.013, 6, 5).scale(1, 2.4, 1).translate(x, y + tall + .055, z), 0xffdf8a);
    if (light) lamp(x, y + tall + .25, z, light);
  };
  const herbs = (x, y, z) => { rod(.004, V(x, y, z), V(x, y - .16, z), 0xb8a070, 'plain'); for (let i = 0; i < 7; i++) put('leaf', new THREE.PlaneGeometry(.17, .28).rotateY(i * .9).rotateZ(between(-.25, .25)).translate(x + between(-.03, .03), y - .28, z), [0xa8b878, 0xb098c0, 0xd8c078][i % 3]); };
  const garlic = (x, y, z) => { for (let i = 0; i < 7; i++) ball(.034, 0xe8dcc4, x + Math.sin(i * 2.4) * .035, y - i * .055, z + Math.cos(i * 2.4) * .035); };
  const ham = (x, y, z) => { rod(.004, V(x, y, z), V(x, y - .12, z), 0xb8a070, 'plain'); turned([[0, -.42], [.07, -.38], [.095, -.28], [.05, -.15], [.02, -.1], [0, -.1]], 0x9c4a34, x, y, z); };
  const crock = [() => pot, () => jug];

  // ----- Furniture, each standing at the origin with its back to -z -----
  const barrel = (x, z, r = .27, tall = .8) => {
    turned([[0, 0], [r * .82, 0], [r, tall * .35], [r, tall * .65], [r * .82, tall], [r * .74, tall], [r * .74, tall - .03], [0, tall - .03]], tint(0xffffff, between(.8, 1)), x, 0, z, 'wood', 14);
    for (const k of [.12, .3, .7, .88]) turned([[r * (.85 + .3 * Math.sin(k * 3.14) * .55) + .006, tall * k - .02], [r * (.85 + .3 * Math.sin(k * 3.14) * .55) + .006, tall * k + .02]], 0x4a4a4c, x, 0, z, 'plain', 14);
    solid(x - r, x + r, z - r, z + r);
  };
  const sack = (x, z, color = 0xc2a878, fill = 0) => { turned([[0, 0], [.17, 0], [.21, .12], [.19, .34], [.12, .43], [.15, .49]], color, x, 0, z, 'plain', 11); if (fill) turned([[0, .47], [.13, .44]], fill, x, 0, z); else put('plain', new THREE.TorusGeometry(.12, .012, 4, 11).rotateX(R).translate(x, .43, z), 0x8a6a3a); solid(x - .2, x + .2, z - .2, z + .2); };
  const chest = (w = .95, color = 1.1) => {
    box('wood', w, .36, .5, 0, .2, .3, grey(color - .1, color)); put('wood', new THREE.CylinderGeometry(.25, .25, w, 10, 1, false, 0, Math.PI).rotateZ(R).scale(1, .6, 1).translate(0, .38, .3), grey(color - .1, color));
    for (const e of [-.36, 0, .36]) { box('plain', .05, .38, .52, e * w, .2, .3, 0x3a3632); put('plain', new THREE.CylinderGeometry(.258, .258, .05, 10, 1, false, 0, Math.PI).rotateZ(R).scale(1, .6, 1).translate(e * w, .38, .3), 0x3a3632); }
    box('plain', .1, .12, .03, 0, .36, .56, 0x8a7434); solid(-w / 2, w / 2, 0, .58);
  };
  const crate = (x, y, z, s, fill) => { for (const e of [-1, 1]) { box('wood', s, s * .5, .025, x, y + s * .26, z + e * s * .38, grey(.9, 1.2)); box('wood', .025, s * .5, s * .76, x + e * s * .49, y + s * .26, z, grey(.9, 1.2)); } box('wood', s, .02, s * .76, x, y + .03, z); for (let i = 0; i < 11; i++) ball(s * .1, tint(fill, between(.8, 1.15)), x + between(-.36, .36) * s, y + s * between(.36, .5), z + between(-.25, .25) * s); };
  const stool = (x, z) => { put('wood', new THREE.CylinderGeometry(.17, .16, .045, 10).translate(x, .45, z), grey(1, 1.3)); for (let i = 0; i < 3; i++) rod(.018, V(x + Math.cos(i * 2.1) * .09, .44, z + Math.sin(i * 2.1) * .09), V(x + Math.cos(i * 2.1) * .16, 0, z + Math.sin(i * 2.1) * .16), grey(.8, 1)); solid(x - .13, x + .13, z - .13, z + .13); };
  const chair = (x, z, a) => {
    const f = F; F = F.clone().multiply(matrix(V(x, 0, z), a));
    box('wood', .42, .045, .4, 0, .45, 0, grey(1, 1.2)); for (const i of [-1, 1]) { box('wood', .045, .45, .045, i * .18, .225, .17, grey(.8, 1)); box('wood', .045, 1.0, .045, i * .18, .5, -.18, grey(.8, 1)); }
    for (const y of [.65, .8, .95]) box('wood', .36, .07, .025, 0, y, -.18, grey(.9, 1.1)); solid(-.2, .2, -.2, .2); F = f;
  };
  const table = (w, d, tall = .76) => { for (let i = 0; i < 4; i++) box('wood', w, .05, d / 4 - .006, 0, tall - .025, -d / 2 + (i + .5) * d / 4, grey(1, 1.35)); for (const a of [-1, 1]) for (const b of [-1, 1]) box('wood', .075, tall - .05, .075, a * (w / 2 - .09), tall / 2 - .02, b * (d / 2 - .08), grey(.8, 1)); for (const b of [-1, 1]) box('wood', w - .2, .08, .035, 0, tall - .1, b * (d / 2 - .08), grey(.8, 1)); box('wood', w - .2, .05, .05, 0, .16, 0, grey(.8, 1)); solid(-w / 2, w / 2, -d / 2, d / 2); };
  const supper = (y, w) => { candle(0, y, 0, .15, 2.6); loaf(-w * .27, y, .06); bowl(w * .28, y, .17, 0xa8763a); bowl(-w * .2, y, -.22, 0x8a5a2a); mug(w * .13, y, .2); mug(-w * .36, y, -.16); jug(w * .24, y, -.12); put('plain', new THREE.CylinderGeometry(.09, .09, .055, 12, 1, false, 0, 5.2).translate(-.02, y + .03, .24), 0xe2b84a); box('plain', .13, .006, .016, -w * .12, y + .008, .2, 0xb8bcc0, 0, .5); };
  const bed = (color, wide = 1.02) => {
    const l = 1.95; for (const e of [-1, 1]) { box('wood', .08, .95, .08, e * wide / 2, .475, .06, grey(.8, 1)); box('wood', .08, .55, .08, e * wide / 2, .275, l, grey(.8, 1)); box('wood', .05, .18, l, e * wide / 2, .3, l / 2 + .03, grey(.9, 1.1)); }
    for (let i = 0; i < 4; i++) box('wood', wide / 4 - .01, .55, .035, -wide / 2 + (i + .5) * wide / 4, .62, .06, grey(.95, 1.25)); box('wood', wide, .3, .035, 0, .34, l, grey(.9, 1.1));
    box('plain', wide - .06, .16, l - .12, 0, .42, l / 2 + .02, 0xd8ccb0);
    const quilt = new THREE.PlaneGeometry(wide + .1, l * .7, 14, 14).rotateX(-R), p = quilt.attributes.position, main = new THREE.Color(color), pale = main.clone().lerp(new THREE.Color(0xe8d8b0), .55);
    for (let i = 0; i < p.count; i++) { const e = Math.abs(p.getX(i)) / (wide / 2); p.setY(i, .56 + .025 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 5) * Math.sin(p.getZ(i) * 8) - Math.max(0, e - .86) * 1.5); }
    quilt.computeVertexNormals();
    const cloth = quilt.toNonIndexed(), col = [];      // one flat colour per patch
    for (let i = 0; i < cloth.attributes.position.count; i += 6) { const patchwork = i / 6, c = (Math.floor(patchwork % 14 / 2) + Math.floor(Math.floor(patchwork / 14) / 2)) % 2 ? main : pale; for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
    cloth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); put('plain', cloth.translate(0, 0, l * .62));
    put('plain', new THREE.SphereGeometry(1, 12, 8).scale(wide * .36, .09, .19).translate(0, .57, .32), 0xeee6d2); solid(-wide / 2 - .04, wide / 2 + .04, 0, l + .04);
  };
  const shelves = (w, rows, fill, tall = 1.9) => {
    for (const e of [-1, 1]) box('wood', .045, tall, .32, e * w / 2, tall / 2, .17, grey(.8, 1)); box('wood', w, tall, .02, 0, tall / 2, .02, grey(.55, .7));
    for (let r = 0; r <= rows; r++) { const y = .08 + r * (tall - .12) / rows; box('wood', w, .035, .31, 0, y, .17, grey(1, 1.2)); if (r < rows) for (let x = -w / 2 + .14; x < w / 2 - .08; x += fill(x, y + .018, .18, r) || .2) ; }
    solid(-w / 2, w / 2, 0, .36);
  };
  const crockery = (x, y, z, r) => { const k = rand(); if (k < .35) { pot(x, y, z, between(.7, 1)); return .24; } if (k < .6) { jug(x, y, z, undefined, between(.8, 1)); return .22; } if (k < .8) { for (let i = 0; i < 3; i++) bowl(x, y + i * .025, z); return .23; } mug(x, y, z); return .16; };
  const wardrobe = () => { box('wood', 1.05, 1.85, .5, 0, .98, .27, grey(.75, .85)); for (const e of [-1, 1]) { box('wood', .48, 1.6, .03, e * .25, 1, .53, grey(1, 1.2)); for (const y of [.62, 1.36]) box('wood', .34, .58, .02, e * .25, y, .55, grey(.75, .9)); ball(.022, 0x8a7434, e * .05, 1, .57); } box('wood', 1.16, .09, .58, 0, 1.93, .28, grey(.9, 1)); box('wood', 1.12, .1, .54, 0, .05, .27, grey(.7, .8)); solid(-.55, .55, 0, .56); };
  const hearth = () => {
    const stone = () => grey(.75, 1.1);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) box('stone', .3, .29, .58, e * .62 + between(-.015, .015), .145 + i * .29, .29, stone());
    for (let i = 0; i < 4; i++) box('stone', .4, .24, .6, -.6 + i * .4, 1.28, .3, stone());
    box('stone', .98, 1.2, .06, 0, .6, .05, 0x2a2420); box('stone', 1.5, .06, .95, 0, .03, .45, stone());
    const breast = new THREE.CylinderGeometry(.34, .84, two && !level ? 1.2 : 2.2, 4, 1, true).rotateY(Math.PI / 4).scale(1.2, 1, .52).translate(0, (two && !level ? .6 : 1.1) + 1.4, .28); put('plaster', breast, 0xe8dcc4);
    box('wood', 1.7, .09, .7, 0, 1.45, .34, grey(.8, .95));
    for (const [a, z] of [[.3, .3], [-.35, .26], [.05, .36]]) put('wood', new THREE.CylinderGeometry(.05, .06, .6, 7).rotateZ(R).rotateY(a).translate(0, .13 + z * .1, z), 0x6a5040);
    for (let i = 0; i < 9; i++) put('fire', new THREE.IcosahedronGeometry(between(.02, .04), 0).translate(between(-.24, .24), .09, between(.2, .42)), i % 2 ? 0xff6a1c : 0xc83a10);
    turned([[0, .5], [.13, .5], [.19, .58], [.17, .72], [.15, .74], [.14, .72], [0, .7]], 0x2a2a2c, 0, 0, .3, 'plain', 12); rod(.008, V(0, 1.16, .3), V(0, .8, .3), 0x2a2a2c, 'plain'); put('plain', new THREE.TorusGeometry(.16, .008, 4, 12, Math.PI).translate(0, .72, .3), 0x2a2a2c); turned([[0, .715], [.14, .715]], 0xa8702c, 0, 0, .3);
    jug(-.62, 1.495, .34); candle(.6, 1.495, .36, .1); pot(-.3, 1.495, .32, .7); bowl(.25, 1.495, .36);
    box('plain', .02, .7, .02, .84, .35, .62, 0x2f2d2c, .12); box('plain', .02, .62, .02, .9, .31, .6, 0x2f2d2c, .16);
    const f = new THREE.Group(); f.applyMatrix4(F);
    for (const [x, z, s] of [[0, .3, 1], [-.13, .32, .7], [.14, .28, .75], [.05, .38, .5]]) for (const [k, c] of [[1, 0xff7a1e], [.58, 0xffd65a]]) { const m = new THREE.Mesh(paint(new THREE.ConeGeometry(.095 * k, .42 * k, 6, 1, true).translate(0, .2 * k, k < 1 ? .03 : 0), c), fireMat); m.position.set(x, .1, z); m.scale.setScalar(s); m.userData = { s, phase: rand() * 9 }; f.add(m); fires.push(m); }
    root.add(f); lamp(0, .8, 1, 4.6); solid(-.8, .8, 0, .72);
  };
  const desk = () => { box('wood', 1.1, .05, .56, 0, .76, .32, grey(1, 1.2)); for (const e of [-1, 1]) box('wood', .06, .74, .5, e * .5, .37, .32, grey(.8, 1)); box('wood', .96, .14, .03, 0, .66, .56, grey(.9, 1.1)); box('plain', .26, .008, .2, -.1, .792, .34, 0xeadfc0, 0, .15); box('plain', .24, .03, .3, .3, .8, .3, 0x7a2f2a, 0, -.2); box('plain', .22, .012, .28, .3, .822, .3, 0xf0e6cc, 0, -.2); turned([[0, 0], [.03, 0], [.03, .04], [.012, .05]], 0x22222a, .08, .785, .2); rod(.004, V(.08, .82, .2), V(.16, 1.02, .16), 0xf2ece0, 'plain'); candle(-.42, .785, .22, .12, 2.4); solid(-.56, .56, 0, .6); };
  const counter = w => { for (let i = 0; i < Math.round(w / .2); i++) box('wood', .19, .92, .04, -w / 2 + (i + .5) * .2, .46, .2, grey(.85, 1.15)); box('wood', w + .1, .06, .55, 0, .95, 0, grey(1.05, 1.25)); box('wood', w, .92, .03, 0, .46, -.18, grey(.6, .7)); solid(-w / 2 - .05, w / 2 + .05, -.28, .28); };
  const rug = (w, d, a, b) => { const g = new THREE.PlaneGeometry(w, d, 14, 10).rotateX(-R).translate(0, .012, 0).toNonIndexed(), A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(0xd8c8a0); const p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, e = Math.max(Math.abs(x) / w, Math.abs(z) / d) * 2, c = e > .86 ? C : e > .7 ? B : Math.abs(x) / w + Math.abs(z) / d < .2 ? C : Math.abs(x) / w + Math.abs(z) / d < .34 ? B : A; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); put('plain', g); };
  const tapestry = (y, w, ht, a, b) => { rod(.014, V(-w / 2 - .06, y + ht / 2, .05), V(w / 2 + .06, y + ht / 2, .05), 0x9a7044); const g = new THREE.PlaneGeometry(w, ht, 12, 16).toNonIndexed().translate(0, y, .045), p = g.attributes.position, col = [], A = new THREE.Color(a), B = new THREE.Color(b);
    for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 / w, q = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 - y, c = Math.abs(x) > .42 || Math.abs(q / ht) > .43 || (Math.abs(x) < .3 && Math.abs(Math.abs(q / ht) - (.3 - Math.abs(x)) * .8) < .05) ? B : A; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); put('plain', g); };
  const logs = (w, rows) => { for (let r = 0; r < rows; r++) for (let i = 0; i < Math.floor(w / .17) - r; i++) put('wood', new THREE.CylinderGeometry(.08, .085, .46, 7).rotateX(R).translate(-w / 2 + .1 + i * .17 + r * .085, .085 + r * .145, .28), grey(.75, 1.2)); solid(-w / 2, w / 2, 0, .54); };
  const kegs = () => { for (const e of [-1, 1]) for (const k of [0, 1]) { put('wood', new THREE.LatheGeometry([[0, -.3], [.18, -.3], [.23, 0], [.18, .3], [0, .3]].map(p => new THREE.Vector2(...p)), 12).rotateX(R).translate(e * .27 * (1 - k * 1), .42 + k * .47, .36), grey(.8, 1.1)); put('plain', new THREE.CylinderGeometry(.02, .02, .1, 6).rotateX(R).translate(e * .27 * (1 - k), .34 + k * .47, .7), 0x8a7434); } box('wood', 1.1, .18, .5, 0, .09, .34, grey(.7, .9)); solid(-.55, .55, 0, .74); };
  const bench = (x, z, w, a = 0) => { const f = F; F = F.clone().multiply(matrix(V(x, 0, z), a)); box('wood', w, .05, .27, 0, .45, 0, grey(1, 1.25)); for (const e of [-1, 1]) box('wood', .05, .44, .25, e * (w / 2 - .12), .22, 0, grey(.8, 1)); solid(-w / 2, w / 2, -.13, .13); F = f; };
  const weapons = () => { box('wood', 1.2, .07, .06, 0, 1.55, .06, grey(.8, 1)); box('wood', 1.2, .07, .06, 0, .7, .06, grey(.8, 1)); for (const x of [-.45, -.15]) { box('plain', .045, .95, .012, x, 1.1, .11, 0xb4b8bc); box('plain', .2, .03, .03, x, .66, .11, 0x8a7434); box('plain', .03, .16, .03, x, .56, .11, 0x4a2c1c); } put('plain', new THREE.CylinderGeometry(.27, .27, .04, 18).rotateX(R).translate(.32, 1.15, .1), 0x2f4a7a); put('plain', new THREE.CylinderGeometry(.075, .09, .07, 12).rotateX(R).translate(.32, 1.15, .14), 0xa8acb0); put('plain', new THREE.TorusGeometry(.27, .018, 5, 20).translate(.32, 1.15, .12), 0xa8acb0); };
  const wheel = () => {                                // spinning wheel with a basket of wool
    put('wood', new THREE.TorusGeometry(.34, .022, 5, 20).translate(0, .72, .45), 0xffffff); for (let i = 0; i < 8; i++) rod(.009, V(0, .72, .45), V(Math.cos(i * .785) * .33, .72 + Math.sin(i * .785) * .33, .45), 0xd8d8d8);
    box('wood', .95, .05, .16, .18, .34, .45, undefined, 0, 0, .1); for (const [x, z] of [[-.2, .38], [-.2, .52], [.6, .45]]) rod(.018, V(x, .34, .45), V(x * 1.1, 0, z), 0xbbbbbb); for (const z of [.4, .5]) rod(.016, V(0, .34, z), V(0, .74, z), 0xcccccc); rod(.014, V(.55, .38, .45), V(.6, .8, .45), 0xcccccc); ball(.07, 0xeee6d6, .6, .84, .45, 1, 1.4, 1);
    turned([[0, 0], [.16, 0], [.21, .2], [.19, .2]], 0xb58a4a, -.62, 0, .4); for (let i = 0; i < 6; i++) ball(.08, [0xeee6d6, 0x9a4a42, 0x4d6a8a][i % 3], -.62 + Math.cos(i) * .08, .2, .4 + Math.sin(i) * .08); solid(-.8, .7, 0, .68);
  };
  const loom = () => { for (const e of [-1, 1]) { box('wood', .08, 1.75, .08, e * .6, .875, .12, grey(.9, 1.1)); box('wood', .08, 1.1, .08, e * .6, .55, .8, grey(.9, 1.1)); box('wood', .06, .06, .75, e * .6, .75, .45, grey(.9, 1.1)); } for (const [y, z] of [[1.72, .12], [.8, .8], [.45, .45]]) put('wood', new THREE.CylinderGeometry(.045, .045, 1.25, 8).rotateZ(R).translate(0, y, z), grey(1, 1.2));
    const g = new THREE.PlaneGeometry(1.0, 1.16, 20, 10).toNonIndexed(), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i += 3) { const y = p.getY(i) + p.getY(i + 1) + p.getY(i + 2), c = new THREE.Color(y > .4 ? 0xe6dcc6 : Math.floor((y + 3) * 4) % 3 ? 0x7a2f3a : 0xd8b45a); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); put('plain', g.rotateX(-.63).translate(0, 1.27, .47)); box('wood', 1.2, .1, .05, 0, 1.2, .5, grey(1, 1.2)); solid(-.66, .66, 0, .86); };
  const oven = () => { put('stone', new THREE.SphereGeometry(.72, 14, 8, 0, 6.3, 0, R).scale(1, 1.15, .78).translate(0, .75, .56), 0xe8d8c4); box('stone', 1.46, .78, 1.12, 0, .39, .56, 0xcfc4b4); put('fire', new THREE.CircleGeometry(.23, 12).scale(1, .85, 1).translate(0, 1.02, 1.09), 0xd8560f); put('stone', new THREE.TorusGeometry(.26, .06, 6, 14).scale(1, .85, 1).translate(0, 1.02, 1.07), 0x9a8a7a); box('wood', .02, .02, 1.3, .9, .9, .6, undefined, .9); solid(-.75, .75, 0, 1.12); };
  const potters = () => { put('wood', new THREE.CylinderGeometry(.34, .34, .05, 16).translate(0, .18, .5), grey(.9, 1.1)); rod(.03, V(0, 0, .5), V(0, .66, .5), 0xcccccc); put('wood', new THREE.CylinderGeometry(.18, .18, .04, 14).translate(0, .68, .5), 0xffffff); pot(0, .7, .5, 1.1, 0xa88a70); ball(.14, 0x9a7a60, .5, .1, .5, 1, .8, 1); solid(-.36, .36, .14, .86); };
  const anvil = () => { put('wood', new THREE.CylinderGeometry(.22, .25, .5, 10).translate(0, .25, .5), 0xffffff); box('plain', .2, .1, .16, 0, .55, .5, 0x3a3c40); box('plain', .5, .11, .18, 0, .67, .5, 0x4a4d52); put('plain', new THREE.ConeGeometry(.08, .24, 8).rotateZ(R).translate(-.36, .68, .5), 0x4a4d52); box('plain', .13, .06, .06, .08, .76, .5, 0x5c6168, 0, .5); rod(.014, V(.08, .76, .5), V(.32, .76, .38), 0xbb9966); solid(-.3, .3, .24, .76); };

  // ----- Shell: floors, walls, windows, door, ceiling -----
  const plank = (w, d, x, y, z, up) => { const g = new THREE.PlaneGeometry(w, d).rotateX(up ? -R : R), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, g.attributes.position.getZ(i) * .9 + z, g.attributes.position.getX(i) * .45 + x); put('boards', g.translate(x, y, z), up ? 0xffffff : 0xb8a898); };
  const opening = (y, w = .66) => {                    // a window with a deep sill, curtains and light falling in
    box('glass', w, .8, .02, 0, y, .02); for (const e of [-1, 1]) { box('wood', .08, .98, .1, e * (w / 2 + .04), y, .05, grey(.8, 1)); box('wood', w + .2, .08, .1, 0, y + e * .44, .05, grey(.8, 1)); }
    box('wood', .035, .8, .04, 0, y, .04, grey(.8, 1)); box('wood', w, .035, .04, 0, y + .08, .04, grey(.8, 1)); box('wood', w + .3, .05, .24, 0, y - .5, .12, grey(1, 1.2));
    rod(.012, V(-w / 2 - .22, y + .55, .1), V(w / 2 + .22, y + .55, .1), 0x9a8a7a); const dye = [0x7a3a34, 0x4d6a5a, 0x4a5f7a, 0xb08a4a][h.id % 4];
    for (const e of [-1, 1]) { const g = new THREE.PlaneGeometry(.24, 1.1, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 52) * .022); g.computeVertexNormals(); put('plain', g.translate(e * (w / 2 + .1), y, .11), dye); }
    if (rand() < .6) pot(-.18, y - .475, .13, .55); if (rand() < .5) candle(.18, y - .475, .13, .07);
    const g = new THREE.BufferGeometry().setFromPoints([V(-w / 2, y + .4, .03), V(w / 2, y + .4, .03), V(w / 2 - .5, 0.02, 1.9), V(-w / 2 - .5, .02, 1.9)]); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(8), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], 3)); put('ray', g);   // fades out toward the floor
  };
  const wallOf = (wall, tall, gable) => on(wall, 0, () => {
    const L = WALLS[wall][3], tone = new THREE.Color(h.style.wall ?? 0xffffff).multiplyScalar(.92), g = new THREE.PlaneGeometry(L * 2, tall).translate(0, tall / 2, 0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * L * 2, uv.getY(i) * tall);
    if (wall === 'front' && !level) {                  // leave the doorway open
      const side = L - .5; for (const e of [-1, 1]) { box('plaster', side, tall, .02, e * (.5 + side / 2), tall / 2, -.01, tone); box('stone', side, .16, .05, e * (.5 + side / 2), .08, .02, grey(.8, .9)); }
      box('plaster', 1, tall - 1.98, .02, 0, (tall + 1.98) / 2, -.01, tone);
    } else { put('plaster', g, tone); box('stone', L * 2, .16, .05, 0, .08, .02, grey(.8, .9)); }
    box('wood', L * 2, .13, .1, 0, tall - .06, .04, grey(.8, .95));
    for (let i = 0; i <= 3; i++) box('wood', .13, tall, .09, -L + .06 + i * (L * 2 - .12) / 3, tall / 2, .03, grey(.75, 1));
    if (!open(level)) box('wood', L * 2, .16, .04, 0, tall + .07, .0, grey(.7, .85));   // the joint between storeys
    if (gable) { const s = new THREE.Shape([new THREE.Vector2(-L, 0), new THREE.Vector2(L, 0), new THREE.Vector2(0, L)]); put('plaster', new THREE.ShapeGeometry(s).translate(0, tall, 0), tone); box('wood', .12, L - .15, .08, 0, tall + L / 2 - .08, .03, grey(.8, 1)); }
  });
  const open = l => l === h.storeys - 1;               // the top storey is open to the rafters
  for (level = 0; level < h.storeys; level++) {
    const tall = open(level) ? 2.1 : STOREY - .13;
    part = 'floor'; F = matrix(V(0, floorY(), 0));
    if (!level) { if (['family', 'merchant', 'scholar', 'weaver'].includes(kind)) plank(X * 2, Z * 2, 0, 0, 0, true); else { const g = new THREE.PlaneGeometry(X * 2, Z * 2).rotateX(-R), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * X * 1.6, uv.getY(i) * Z * 1.6); put('stone', g, 0xc2b6a4); } }
    else { plank(X * 2, Z * 2 - STAIR.wide, 0, 0, STAIR.wide / 2, true); plank(X - stairs.x1, STAIR.wide, (X + stairs.x1) / 2, 0, -Z + STAIR.wide / 2, true); plank(X + stairs.x0, STAIR.wide, (stairs.x0 - X) / 2, 0, -Z + STAIR.wide / 2, true); }
    for (const w of ['back', 'front', 'left', 'right']) wallOf(w, tall, open(level) && (w === 'left' || w === 'right'));
    part = 'ceil'; F = matrix(V(0, floorY(), 0));
    if (open(level)) {
      const slope = Math.hypot(Z, Z) + .1;
      for (const e of [-1, 1]) { const g = new THREE.PlaneGeometry(X * 2, slope), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getY(i) * slope, uv.getX(i) * X); put('boards', g.rotateY(e > 0 ? Math.PI : 0).rotateX(e * Math.PI / 4).translate(0, tall + Z / 2, e * Z / 2), 0x8a7868);
        for (let i = 0; i <= 5; i++) box('wood', .09, .1, slope, -X + .1 + i * (X * 2 - .2) / 5, tall + Z / 2 - .06, e * Z / 2, grey(.8, 1.05), e * Math.PI / 4); }
      box('wood', X * 2, .13, .13, 0, tall + Z - .1, 0, grey(.8, 1)); for (const x of [-X * .5, X * .5]) box('wood', .13, .14, Z * 2, x, tall + .05, 0, grey(.8, 1));
    } else {
      plank(X * 2, Z * 2 - STAIR.wide, 0, tall, STAIR.wide / 2, false); plank(X - stairs.x1, STAIR.wide, (X + stairs.x1) / 2, tall, -Z + STAIR.wide / 2, false); plank(X + stairs.x0, STAIR.wide, (stairs.x0 - X) / 2, tall, -Z + STAIR.wide / 2, false);
      for (let i = 0; i <= 4; i++) box('wood', .13, .15, Z * 2 - STAIR.wide, -X + .3 + i * (X * 2 - .6) / 4, tall - .07, STAIR.wide / 2, grey(.8, 1)); box('wood', X * 2, .17, .14, 0, tall - .08, -Z + STAIR.wide, grey(.8, 1));
    }
    const hang = [herbs, garlic, ham]; if (!level) for (let i = 0; i < 4; i++) hang[(i + h.id) % 3](X * (.1 + i * .16), tall - .12, open(0) ? X * .02 : -.45 + (i % 2) * .5);
    for (const e of [-1, 1]) on('front', e * h.w * .31, () => opening(1.3));
    if (level) on('left', 0, () => opening(1.3));
  }
  level = 0;
  on('front', 0, () => { for (const e of [-1, 1]) box('wood', .12, 2.02, .16, e * .56, 1.01, .02, grey(.8, 1)); box('wood', 1.24, .13, .17, 0, 2.03, .02, grey(.8, 1)); });
  part = 'floor'; F = matrix(V(0, SILL, 0)); box('stone', 1, .05, .36, 0, -.026, Z + .14, 0xa89c8a);
  mid(0, Z - .42, 0, () => rug(.95, .55, 0x8a7448, 0x6a5434));
  if (two) {                                           // a steep closed stair along the back wall
    part = 'back'; F = matrix(V(0, SILL, 0)); const n = 13, z = -Z + STAIR.wide / 2;
    for (let i = 0; i < n; i++) { const x = stairs.x1 - (i + .5) * STAIR.run / n, y = (i + 1) * STOREY / n; box('wood', STAIR.run / n + .05, .045, STAIR.wide - .04, x, y - .02, z, grey(1.05, 1.3)); box('wood', .03, STOREY / n, STAIR.wide - .08, x + STAIR.run / n / 2, y - STOREY / n / 2, z, grey(.7, .85)); }
    part = 'mid'; const side = new THREE.Shape([new THREE.Vector2(stairs.x1, 0), new THREE.Vector2(stairs.x0, STOREY - .1), new THREE.Vector2(stairs.x0, 0)]); put('plaster', new THREE.ShapeGeometry(side).translate(0, 0, stairs.z1 - .02), 0xe8dcc4);
    const slope = Math.atan2(STOREY, STAIR.run); box('wood', Math.hypot(STAIR.run, STOREY), .2, .05, (stairs.x0 + stairs.x1) / 2, STOREY / 2 - .02, stairs.z1, grey(.8, 1), 0, 0, -slope);
    for (let i = 0; i <= 5; i++) { const t = i / 6; box('wood', .05, .85, .05, stairs.x1 - t * STAIR.run, t * STOREY + .45, stairs.z1, grey(.9, 1.1)); } box('wood', Math.hypot(STAIR.run, STOREY) * .86, .06, .07, stairs.x1 - STAIR.run * .42, STOREY * .42 + .87, stairs.z1, grey(1, 1.2), 0, 0, -slope);
    level = 1; F = matrix(V(0, floorY(), 0)); for (let i = 0; i <= 6; i++) box('wood', .05, .85, .05, stairs.x0 + i * STAIR.run / 6, .43, stairs.z1 + .03, grey(.9, 1.1)); box('wood', STAIR.run + .1, .06, .08, (stairs.x0 + stairs.x1) / 2, .87, stairs.z1 + .03, grey(1, 1.2)); level = 0;
  }

  // ----- What is in it -----
  const cloth = [0x7a2f3a, 0x35506e, 0x4f6b3a, 0x8a5a24, 0x55406a][h.id % 5];
  on('right', -.35, hearth);
  const tx = X - 1.78, tz = -.12;
  const wide = two ? X - .55 : X * .8, bx = two ? (X + .45) / 2 : .55;   // free stretch of the back wall
  if (kind === 'tavern') {
    on('left', -.35, kegs); mid(-X + 1.35, .35, R, () => { counter(1.35); mug(-.45, .98, .05); mug(-.3, .98, -.08); jug(.2, .98, 0); candle(.5, .98, 0, .12, 2.6); bowl(0, .98, .08, 0xb8863a); });
    mid(tx + .15, tz + .05, 0, () => { table(1.15, .7); supper(.76, 1.15); bench(0, .55, 1.0); bench(0, -.55, 1.0); }); on('back', bx, () => shelves(Math.min(1.5, wide), 4, (x, y, z, r) => r > 1 ? (bottle(x, y, z, [0x3f6a4a, 0x7a4a24, 0x5a2f3a][Math.floor(rand() * 3)]), .1) : crockery(x, y, z, r)));
    on('front', -X + .5, () => { barrel(-.05, .3); }); on('front', X - .5, () => barrel(0, .3));
  } else if (kind === 'barber') {
    on('left', -.45, () => shelves(1.3, 5, (x, y, z) => (bottle(x, y, z, [0x4a7a4a, 0x8a3a3a, 0x35506e, 0xb08a2a, 0xd8d0c0][Math.floor(rand() * 5)]), .115))); on('back', -X + .75, () => { chest(1); herbs(-.3, 2.2, .3); herbs(.25, 2.2, .3); });
    // The polished mirror, the wash table, and the chair everybody sits in.
    on('back', .5, () => { put('plain', new THREE.CylinderGeometry(.36, .36, .04, 24).rotateX(R).translate(0, 1.5, .05), 0x7a4a24); put('plain', new THREE.CylinderGeometry(.3, .3, .05, 24).rotateX(R).translate(0, 1.5, .055), 0xaebfc8); put('plain', new THREE.PlaneGeometry(.09, .5).rotateZ(-.6).translate(-.06, 1.5, .083), 0xd8e4ea); candle(-.5, 1.32, .12, .14, 2.8); candle(.5, 1.32, .12, .14); for (const e of [-1, 1]) box('wood', .2, .04, .2, e * .5, 1.3, .1, grey(.9, 1.1)); });
    mid(.42, -.72, 0, () => { table(.72, .5); turned([[0, 0], [.09, 0], [.2, .09], [.185, .09], [.08, .015]], 0xd8a83a, -.12, .76, 0, 'plain', 18); turned([[0, .05], [.15, .06]], 0xc8d8dc, -.12, .76, 0); for (const k of [-1, 1]) { box('plain', .02, .012, .2, .22 + k * .012, .775, -.02, 0xd8dce0, 0, k * .16); put('plain', new THREE.TorusGeometry(.028, .008, 4, 9).rotateX(R).translate(.22 + k * .03, .775, .1), 0x8d959e); } box('plain', .14, .012, .03, .24, .77, .19, 0xe0cfa8); box('plain', .26, .03, .2, .1, .775, -.17, 0xeae2cc); });
    mid(-.55, -.6, 0, () => { box('wood', .56, .06, .52, 0, .45, 0, grey(1.05, 1.3)); for (const a of [-1, 1]) { for (const b of [-1, 1]) box('wood', .07, b < 0 ? 1.14 : .72, .07, a * .26, b < 0 ? .57 : .36, b * .23, grey(.8, 1)); box('wood', .08, .045, .54, a * .26, .72, .02, grey(1, 1.2)); } for (let i = 0; i < 4; i++) box('wood', .11, .56, .03, -.18 + i * .12, .78, -.24, grey(.95, 1.25)); box('wood', .62, .09, .06, 0, 1.1, -.24, grey(.8, 1)); box('plain', .48, .05, .44, 0, .49, .01, 0x7a2a22); box('wood', .5, .05, .24, 0, .1, .4, grey(.9, 1.1)); solid(-.31, .31, -.28, .3); });
    on('front', X - .7, () => { bench(0, .3, 1.1); solid(-.55, .55, .1, .5); }); on('front', -X + .5, () => barrel(0, .3));
  } else if (kind === 'bakery') {
    on('back', X * .28, oven); on('left', -.55, () => shelves(1.2, 4, (x, y, z) => (loaf(x + .06, y, z, .2), .3))); on('back', -X + .7, () => shelves(1.1, 3, crockery, 1.4));
    mid(tx - .1, tz + .5, 0, () => { table(1.1, .62); for (const [x, z] of [[-.4, -.1], [-.1, .1], [.2, -.12]]) loaf(x, .76, z); ball(.1, 0xead9b4, .42, .8, .1, 1.3, .6, 1); rod(.03, V(.25, .8, .2), V(.5, .8, -.05), 0xddccbb); candle(-.48, .76, .2, .13, 2.6); });
    on('front', X - .55, () => { sack(-.2, .28, undefined, 0xf0e8d8); sack(.22, .3); }); on('front', -X + .6, () => { sack(0, .3, 0xb89a68, 0xd8b45a); });
  } else if (kind === 'smith') {
    on('left', -.5, () => { weapons(); chest(.9, .95); }); mid(tx, tz - .5, 0, anvil); on('back', -X + .75, () => bed(cloth)); on('back', .7, () => { shelves(1.2, 3, (x, y, z) => (box('plain', .16, .05, .08, x, y + .03, z, [0x4a4d52, 0x8a5a34, 0x6a6d72][Math.floor(rand() * 3)], 0, rand()), .2), 1.3); candle(.3, 1.3, .18, .12, 2.6); });
    on('front', X - .55, () => { barrel(0, .3, .25, .6); }); on('front', -X + .6, () => logs(.8, 3));
  } else {
    const trade = { weaver: loom, scholar: () => shelves(Math.min(1.5, wide), 5, (x, y, z) => (books(x - .1, y, z, 5), .25)), potter: () => shelves(1.4, 4, (x, y, z) => (pot(x, y, z, between(.8, 1.1)), .26)), herbalist: () => shelves(1.4, 5, (x, y, z) => (bottle(x, y, z, [0x4a7a4a, 0x8a3a3a, 0x35506e, 0xb08a2a, 0x6a4a7a][Math.floor(rand() * 5)]), .105)), guard: weapons }[kind] || (() => shelves(Math.min(1.4, wide), 4, crockery));
    if (two) on('back', bx, trade); else { on('back', -X + .72, () => bed(cloth)); on('back', .45, trade); }
    on('left', -.6, { weaver: wheel, scholar: desk, potter: potters, merchant: () => { chest(1.1, 1.2); tapestry(1.55, .9, 1.1, 0x55306a, 0xc9a23c); }, farm: () => { crate(-.35, 0, .34, .5, 0x7a9a3a); crate(.25, 0, .34, .5, 0xc87a34); crate(-.05, .27, .34, .46, 0xb84a30); solid(-.6, .5, 0, .6); }, woodcutter: () => { logs(1.3, 4); }, guard: () => { chest(1); tapestry(1.55, .7, 1, 0x2f4a7a, 0xd8d0b8); }, herbalist: () => { table(1.1, .5); } }[kind] || (() => { shelves(1.1, 3, crockery, 1.35); candle(0, 1.36, .18, .1); }));
    if (kind === 'herbalist') on('left', -.6, () => { turned([[0, 0], [.08, 0], [.11, .1], [.09, .1]], 0xa8a498, 0, .76, .1); for (let i = 0; i < 4; i++) bottle(-.45 + i * .09, .76, .12, [0x4a7a4a, 0x8a3a3a, 0x35506e, 0xb08a2a][i]); });
    mid(tx, tz, 0, () => { table(1.02, .66); supper(.76, 1.02); if (kind === 'family') { chair(0, .55, Math.PI); chair(0, -.55, 0); } else { stool(-.15, .52); stool(.12, -.52); } });
    on('front', X - .55, () => { if (kind === 'woodcutter' || kind === 'farm') { sack(-.2, .28); sack(.22, .32, 0xb89a68, 0xd8b45a); } else barrel(.05, .3); }); on('front', -X + .6, () => { if (kind === 'family' || kind === 'scholar') chest(.8); else crate(0, 0, .3, .5, [0xb84a30, 0xd8a83a, 0x7a9a3a][h.id % 3]), solid(-.27, .27, .05, .52); });
    if (!two) on('left', .55, () => tapestry(1.5, .6, .8, cloth, 0xd8c08a));
  }
  mid(-X * .36, two ? .45 : .35, .06, () => rug(1.5, 1.05, cloth, 0xb08a4a));
  if (two) {
    level = 1;
    on('right', -Z + .68, () => bed(cloth)); on('right', -Z + 1.52, () => { box('wood', .42, .5, .4, 0, .25, .24, grey(.9, 1.1)); box('wood', .46, .04, .44, 0, .52, .24, grey(1.05, 1.2)); candle(0, .54, .24, .12, 3.4); solid(-.22, .22, 0, .46); });
    on('right', Z - .62, wardrobe); on('front', h.w * .31, desk); mid(-h.w * .31, Z - .88, Math.PI, () => stool(0, 0));
    on('front', -h.w * .31 + .2, () => chest(1.0));
    if (['family', 'tavern', 'weaver'].includes(kind)) on('left', .12, () => bed([0x4d6a5a, 0x8a5a24, 0x7a3a34][h.id % 3], .85)); else on('left', .2, () => { box('wood', .9, .05, .4, 0, .78, .22, grey(1, 1.2)); for (const e of [-1, 1]) box('wood', .06, .76, .36, e * .4, .38, .22, grey(.8, 1)); turned([[0, 0], [.09, 0], [.2, .1], [.18, .1], [.08, .02]], 0xc8d0c8, 0, .805, .22); jug(.32, .805, .2, 0xc8d0c8); solid(-.46, .46, 0, .44); });
    mid(.35, .35, -.08, () => rug(1.8, 1.2, [0x7a3a34, 0x4a5f7a, 0x5a6a4a][h.id % 3], 0xc9a860));
    on('back', X - .5, () => tapestry(1.45, .7, .9, cloth, 0xd8c08a));
  }

  // ----- Merge every part into a few meshes -----
  const parts = new Map();
  for (const { level: l, part: p, material, list } of piles.values()) {
    const m = new THREE.Mesh(mergeGeometries(list), material === 'fire' ? fireMat : material === 'ray' ? rayMat : material === 'boards' ? townMaterials.wood : townMaterials[material]);
    const small = !['fire', 'ray', 'glass'].includes(material); m.castShadow = small && p !== 'ceil' && p !== 'floor' && !(material === 'plaster'); m.receiveShadow = small;
    const id = l + p; if (!parts.has(id)) { const g = new THREE.Group(); g.userData = { level: l, part: p }; root.add(g); parts.set(id, g); }
    parts.get(id).add(m);
  }
  seed = keep;
  return { root, parts: [...parts.values()], X, Z, two, stairs, solids: solidBoxes, lights, fires, nooks: kind === 'barber' ? [[-1.2, -.72, R], [.9, 1.0, -2.2], [-1.4, .8, 1.6]] : [[X - .98, .52, 2.35], [-X * .36, two ? .5 : .75, .5], [-X * .1, Z - 1.1, 3]], top: open(0) ? 2.1 : STOREY - .13 };
}

// ---------- Doors and going indoors ----------
// Houses are ordinary places on the map: `house` says which one somebody is standing in, if any.
const houseAt = (x, z) => HOUSES.find(h => { const [a, b] = toLocal(h, x, z); return Math.abs(a) < 1.2 && Math.abs(b - h.d / 2) < 1.6; });
let loaded = null;                                   // the one house whose room exists
function load(h) {
  if (loaded === h) return;
  if (loaded) { scene.remove(loaded.room.root); loaded.room.root.traverse(o => o.geometry?.dispose()); loaded.room = null; }
  loaded = h; if (h) { h.room = furnish(h); scene.add(h.room.root); }
}
const doorSpot = matrix(V(0, 0, 0)), hidden0 = new THREE.Matrix4().makeScale(0, 0, 0);
function updateDoors(dt) {
  if (doomsday.ruined && !mine.house) return loaded ? load(null) : undefined;      // hook: nuke
  let near = null, best = 5;
  for (const h of HOUSES) {
    if (Math.abs(h.x - hero.x) > 60 || Math.abs(h.z - hero.z) > 60) { if (h.door.drawn >= 0) continue; }
    const [x, z] = toLocal(h, hero.x, hero.z), gap = Math.hypot(x, z - h.d / 2), D = h.door;
    if (gap < best) { best = gap; near = h; }
    if (Math.abs(x) < .95 && z > h.d / 2 - 1.5 && z < h.d / 2 + 1.6 && hero.storey !== 'upper') D.hold = .7;   // push it open by walking up
    D.hold -= dt; D.open = clamp(D.open + (D.hold > 0 ? 3.4 : -2) * dt, 0, 1);
    const cut = indoors === h && !h.room.front, state = D.open + (cut ? 5 : 0) + (h.room ? 10 : 0);
    if (state === D.drawn) continue;
    D.drawn = state;
    const e = D.open * D.open * (3 - 2 * D.open), place = matrix(V(h.x, 0, h.z), h.turn);
    doors.setMatrixAt(h.id, cut ? hidden0 : doorSpot.copy(place).multiply(matrix(V(-.487, .13, h.d / 2 - .01), e * 1.72))); doors.instanceMatrix.needsUpdate = true;
    darkDoors.setMatrixAt(h.id, h.room ? hidden0 : doorSpot.copy(place).multiply(matrix(V(0, 0, h.d / 2 - .13)))); darkDoors.instanceMatrix.needsUpdate = true;
  }
  if (indoors) load(indoors);
  else if (near) load(near);
  else if (loaded && Math.hypot(loaded.x - hero.x, loaded.z - hero.z) > 9) load(null);
}
// Notice when the player has stepped over a threshold, and let the walls dissolve or return.
function updateIndoors(dt) {
  if (!hero.house) hero.storey = 'lower';
  if (hero.house !== indoors) { indoors = hero.house; if (indoors) { if (openHouse.value !== indoors.id + 1) openness.value = 0; openHouse.value = indoors.id + 1; } }
  openness.value = clamp(openness.value + (indoors ? 5 : -5) * dt, 0, 1);
  if (!indoors && openness.value === 0) openHouse.value = 0;
}
function enter(h) { load(h); hero.house = h; hero.storey = 'lower'; hero.wasIn = null; [hero.x, hero.z] = toWorld(h, 0, h.room.Z - .85); heading = hero.heading = h.turn + Math.PI; hero.base = SILL; hero.y = hero.vy = hero.kx = hero.kz = 0; updateIndoors(1); }
function leave() { const h = hero.house; hero.house = null; [hero.x, hero.z] = toWorld(h, 0, h.d / 2 + .8); heading = hero.heading = h.turn; hero.base = 0; updateIndoors(1); }
// The way to a place that may be in another house, or outside: through the door. Opens it on the way.
function wayTo(a, x, z, house) {
  if ((a.house || null) === (house || null)) return [x, z];
  const h = a.house || house, [lx, lz] = toLocal(h, a.x, a.z), face = h.d / 2;
  if (Math.abs(lx) < 1.1 && Math.abs(lz - face) < 1.7) h.door.hold = .8;
  if (a.house) return toWorld(h, 0, Math.abs(lx) < .28 ? face + 1.1 : face - .75);
  if (lz < face + .3 && Math.abs(lx) > .4) return toWorld(h, Math.sign(lx) * (Math.abs(lx) > h.w / 2 ? h.w / 2 + .9 : .2), face + 1.1);   // come round to the front
  return toWorld(h, 0, Math.abs(lx) < .28 ? face - 1 : face + 1);
}
// Walls and doorways from the outside. Returns true if the house has dealt with this person.
function threshold(a, h) {
  const [x, z] = toLocal(h, a.x, a.z), face = h.d / 2;
  if (Math.abs(x) > .7 || z < face - 1 || z > face + .62) return false;
  a.onStep = true;
  if (Math.abs(x) > .52 || h.door.open < .5 || a.walk4) return false;
  if (z < face + .25) [a.x, a.z] = toWorld(h, clamp(x, -.3, .3), z);
  if (z < face - .12 && (a !== hero || h.room)) { a.house = h; a.storey = 'lower'; a.wasIn = null; }
  return true;
}
// Keep someone inside the room, out of the furniture, and on the stairs.
function collideIndoors(a) {
  const h = a.house, X = h.w / 2 - .12, Z = h.d / 2 - .12, r = .2, boxes = h.room ? h.room.solids : [[], []], s = a === hero ? h.room.stairs : null;
  const step = h.room?.stairs;
  let [x, z] = toLocal(h, a.x, a.z);
  const [wx] = a.wasIn || [x, z];
  if (a.storey !== 'upper' && a.storey !== 'stairs' && Math.abs(x) < .5 && z > Z - .3 && h.door.open > .5) {   // in the doorway
    x = clamp(x, -.3, .3); a.base = SILL; a.wasIn = [x, z]; [a.x, a.z] = toWorld(h, x, z);
    if (z > h.d / 2 + .02) { a.house = null; a.wasIn = null; a.onStep = true; }
    return;
  }
  const inStair = s && z < s.z1 + r && x < s.x1 + r && x > s.x0 - r;
  if (inStair && a.storey === 'lower' && wx >= s.x1 + r - .06 && z < s.z1 - .1) a.storey = 'stairs';
  if (inStair && a.storey === 'upper' && wx <= s.x0 - r + .06 && z < s.z1 - .1) a.storey = 'stairs';
  if (a.storey === 'stairs') {
    z = clamp(z, -Z + r + .03, s.z1 - r); a.base = SILL + STOREY * clamp((s.x1 - x) / STAIR.run, 0, 1);
    if (x >= s.x1 + r) a.storey = 'lower'; else if (x <= s.x0 - r + .02) { a.storey = 'upper'; x = Math.min(x, s.x0 - r); }
  } else {
    const up = a.storey === 'upper'; a.base = SILL + (up ? STOREY : 0);
    const list = step ? [...boxes[up ? 1 : 0], [step.x0, step.x1, -Z - 1, step.z1]] : boxes[0];
    for (let pass = 0; pass < 2; pass++) for (const [x0, x1, z0, z1] of list) {
      const l = x - x0 + r, q = x1 + r - x, n = z - z0 + r, f = z1 + r - z, m = Math.min(l, q, n, f);
      if (m <= 0) continue;
      if (m === l) x -= l; else if (m === q) x += q; else if (m === n) z -= n; else z += f;
    }
  }
  x = clamp(x, -X + r, X - r); z = clamp(z, -Z + r, Z - r);
  a.wasIn = [x, z]; [a.x, a.z] = toWorld(h, x, z);
}
function updateRoom(time) {
  const room = loaded?.room; if (!room) return;
  const { parts, X, Z, lights, fires, top, two } = room, [cx, cz] = toLocal(loaded, camera.position.x, camera.position.z), cy = camera.position.y, inIt = indoors === loaded;
  room.root.visible = inIt || loaded.door.open > .01 || openness.value > 0;
  room.front = !inIt || cz < Z - .05;
  if (!room.root.visible) return;
  const up = inIt && (hero.storey === 'upper' || hero.base > 1.3 + SILL);
  for (const g of parts) {
    const { level, part } = g.userData, y = cy - SILL - level * STOREY, open = !two || level === 1;
    if (!inIt) { g.visible = level === 0; continue; }     // looking in from outside: the real walls do the hiding
    g.visible = !(level === 1 && !up && y > -.25) && (part === 'back' ? cz > -Z + .05 : part === 'front' ? cz < Z - .05 : part === 'left' ? cx > -X + .05 : part === 'right' ? cx < X - .05
      : part === 'ceil' ? (Math.abs(cx) < X && Math.abs(cz) < Z && (open ? y < 2.05 + Math.max(0, Z - Math.abs(cz)) : y < top - .2)) : true);
  }
  for (const f of fires) { const k = Math.sin(time * 9 + f.userData.phase) * .16 + Math.sin(time * 17 + f.userData.phase * 2) * .1; f.scale.set(f.userData.s * (1 - k * .4), f.userData.s * (1 + k), f.userData.s); f.rotation.z = k * .5; }
  // The three lights nearest the player's storey shine; the rest are only drawn flames. From outside, only the hearth.
  const near = [...lights].sort((a, b) => Math.abs(a.at.y - hero.base - 1) - Math.abs(b.at.y - hero.base - 1));
  candleLights.forEach((light, i) => {
    if (!inIt && i) return;
    const l = near[i]; if (!l) { light.intensity = 0; return; }
    light.position.copy(l.at); light.intensity = l.power * (1 + Math.sin(time * 11 + l.phase) * .07 + Math.sin(time * 23 + l.phase * 3) * .05);
  });
}

