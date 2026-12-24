// ---------- The wardrobe: everything a player can wear beyond the first two suits of clothes ----------
// makeCharacter() (12-characters.js) builds the plain body and then calls these. K is its workbox: part(), the bones, the colours and the look.
// Villagers never come here: they have none of these words in their looks.

const GOLD = 0xd2a23c, STEEL = 0xaeb6c0, WOOD = 0x6d4326, HIDE = 0x3d291c, FLAX = 0xd9cfb6;
const blend = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const bright = hex => { const c = new THREE.Color(hex); return c.r * .3 + c.g * .59 + c.b * .11; };

// What each dress is made of. up: what "hood up" means. cape: the cloak that goes with it. sleeve: plain, wide, puff, rolled or none.
const WEARS = {
  noble: { up: 'hood', cape: 'half', glove: 1, sleeve: 'puff' }, monk: { up: 'hood', sleeve: 'wide', robe: 1 }, hunter: { up: 'hood', glove: 1, tall: 1, bracers: 1 },
  gown: { up: 'hood', sleeve: 'wide', robe: 1, slender: 1 }, knight: { up: 'helm', cape: 'torn', tall: 1, steel: 1, glove: 1 }, smith: { up: 'hood', sleeve: 'rolled', body: 'linen', tall: 1 },
  furs: { up: 'hood', sleeve: 'none', body: 'skin' }, waistcoat: { up: 'hood', body: 'linen' }, scholar: { up: 'hood', sleeve: 'wide', robe: 1 }, surcoat: { up: 'coif', mail: 1, glove: 1, tall: 1, cape: 'none' }
};
// What each thing on the head hides: all of the hair, the top of it, or nothing.
const HATS = { up: 'all', down: 'none', cap: 'top', straw: 'top', bare: 'none', circlet: 'none', crown: 'none', garland: 'none', bandana: 'top', feather: 'top', pilgrim: 'top', fur: 'top', pointed: 'top', coif: 'top', cowl: 'all', wolf: 'all', jester: 'all', horned: 'top', helm: 'all' };
const hairHidden = (look, plated) => !!look && (HATS[pick(look, 'head')] === 'all' || plated && pick(look, 'outfit') === 'guard');
const bareFace = look => HATS[pick(look, 'head')] && (pick(look, 'head') === 'helm' || pick(look, 'head') === 'up' && WEARS[pick(look, 'outfit')]?.up === 'helm') ? { head: 'bare' } : {};      // a closed helm would hide a smile (22j-freeze.js)
const FLOATS = { long: 'long', waves: 'long', shoulder: 'long', locks: 'long', tail: 'tail', hightail: 'tail' };      // which cuts drift loose under water (13e-deep.js)

// ----- Small tools -----
function strand(points, r0, r1, n = 10, sides = 5) {   // a tapering tube: locks of hair, horns, cords
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), g = new THREE.TubeGeometry(curve, n, 1, sides), p = g.attributes.position, c = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / (sides + 1)) / n, r = r0 + (r1 - r0) * t; curve.getPointAt(t, c); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); }
  return g;
}
const bead = (rx, ry, rz) => new THREE.SphereGeometry(1, 7, 4).scale(rx, ry, rz);      // a cheaper oval, for things there are many of
// The height of the face at a point, so that scars and paint lie flat on it.
function faceMap(surface) {
  const g = surface.toNonIndexed().attributes.position.array, tris = [];
  for (let i = 0; i < g.length; i += 9) if (g[i + 2] > -.01 && g[i + 5] > -.01 && g[i + 8] > -.01) tris.push(i);
  return (x, y) => {
    let z = 0;
    for (const i of tris) {
      const ax = g[i], ay = g[i + 1], bx = g[i + 3], by = g[i + 4], cx = g[i + 6], cy = g[i + 7], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue;
      z = Math.max(z, u * g[i + 2] + v * g[i + 5] + (1 - u - v) * g[i + 8]);
    }
    return z;
  };
}
function ribbon(face, points, w, lift = .0024) {       // a painted line across the face
  const pos = [], uv = [], idx = [], fine = [];
  for (let i = 0; i < points.length - 1; i++) { const [a, b] = [points[i], points[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .008)); for (let k = 0; k < n; k++) fine.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  fine.push(points[points.length - 1]);
  fine.forEach(([x, y], i) => {
    const a = fine[Math.max(0, i - 1)], b = fine[Math.min(fine.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w / 2 * (i === 0 || i === fine.length - 1 ? .55 : 1), nx = -(b[1] - a[1]) / l * k, ny = (b[0] - a[0]) / l * k;
    for (const s of [-1, 1]) { const X = x + nx * s, Y = y + ny * s; pos.push(X, Y, face(X, Y) + lift); uv.push(0, 0); }
    if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Two-coloured cloth. Each little square of a loft gets one colour or the other, so the edges are crisp.
function twoCloths(geo, a, b, kind, way) {
  const { rows, n } = geo.userData, seg = n - 1, g = geo.toNonIndexed(), p = g.attributes.position; let low = 9; for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i));
  g.userData.hue = i => {
    const q = Math.floor(i / 6); if (q >= seg * (rows - 1)) return a;
    const col = q % seg, m = Math.min(col, seg - 1 - col), y = (p.getY(q * 6) + p.getY(q * 6 + 1)) / 2, step = Math.floor(y / .078), fine = way === 'sleeve' ? Math.floor(m * 5 / seg) : seg < 16 ? m : m;
    const second = { stripes: fine % 2, halves: way === 'sleeve' ? p.getX(q * 6) > 0 : col >= seg / 2, quarters: (way === 'sleeve' ? p.getX(q * 6) > 0 : col >= seg / 2) !== y > 1.02, checks: (fine + step) % 2, diamonds: (fine + step + (i % 6 < 3 ? 0 : 1)) % 2, bands: step % 2, border: way === 'body' ? y > 1.43 : way === 'sleeve' ? y < .95 || y > 1.4 : y < low + .1 }[kind];
    return second ? b : a;
  };
  return g;
}
const SPOTTED = ['stripes', 'halves', 'quarters', 'checks', 'diamonds', 'bands', 'border'];
function dyer(look, part, second) {                    // dye(): part() that knows about the pattern. shade(y) darkens toward the ground.
  return (geo, color, weigh, pattern, way, shade = null, kind = look.pattern) => {
    if (!SPOTTED.includes(kind)) return part(geo, shade ? (x, y) => tint(color, shade(y)) : color, weigh, pattern);
    const g = twoCloths(geo, color, second, kind, way); part(g, (x, y, z, i) => tint(g.userData.hue(i), shade ? shade(y) : 1), weigh, pattern);
  };
}

// ----- Build: the same bones with more or less on them -----
const BUILDS = {
  slim: { arm: .8, leg: .82, out: -.012, x: y => .88 - .04 * smooth(y, 1.3, 1.05), z: () => .86 },
  broad: { arm: 1.42, leg: 1.16, out: .034, x: y => 1.03 + .17 * smooth(y, 1.02, 1.34), z: y => 1.05 + .2 * smooth(y, 1.02, 1.3) },
  stout: { arm: 1.25, leg: 1.24, out: .024, x: y => 1.1 + .24 * Math.exp(-(((y - 1.06) / .22) ** 2)), z: (y, z) => 1.12 + (z > 0 ? .78 : .16) * Math.exp(-(((y - 1.08) / .19) ** 2)) }
};
function fitter(build, { hips, torso, legs, arms, cape }) {
  const B = BUILDS[build]; if (!B) return null; const how = new Map();
  for (const b of [hips, torso, ...(cape || [])]) how.set(b, (x, y, z) => [x * B.x(y), z + Math.sign(z) * (B.z(y, z) - 1) * Math.min(Math.abs(z), .115)]);      // what lies on the body is pushed out as far as the body, no further
  legs.forEach((l, i) => { const c = (i ? 1 : -1) * .095; for (const b of [l.hip, l.knee]) how.set(b, (x, y, z) => { const k = 1 + (B.leg - 1) * smooth(y, .05, .3), r = Math.abs(x - c) > .1 ? 1 + (B.x(y) - 1) * .8 : k; return [c + (x - c) * r + c * (B.x(1) - 1) * smooth(y, .1, .7), z * r]; }); });
  arms.forEach((a, i) => { const s = i ? 1 : -1; for (const b of [a.shoulder, a.elbow]) how.set(b, (x, y, z) => { const c = s * (y > 1.2 ? .23 - (y - 1.2) * .12 : .252 - (y - .85) * .063), k = 1 + (B.arm - 1) * smooth(y, .84, .98); return [c + (x - c) * k + s * B.out, z * k]; }); for (const b of [a.wrist, a.fingers, a.tips]) how.set(b, (x, y, z) => [x + s * B.out, z]); });
  return (p, i, a, b, t) => {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = how.get(a), g = how.get(b), [ax, az] = f ? f(x, y, z) : [x, z], [bx, bz] = g ? g(x, y, z) : [x, z]; p.setX(i, ax + (bx - ax) * t); p.setZ(i, az + (bz - az) * t);
  };
}

// ----- Hair -----
// Every cut is made of three parts: what hugs the head, what stands up from it, and what hangs down. A hat hides the middle one, a hood all but the first.
function cutHair(K) {
  const { look, part, hair, surface, head, torso, accent, HAIR, hairline, ragged, mantled } = K, cut = look.cut, cover = look.head === 'coif' && ['curls', 'tousled', 'bowl', 'bun', 'mohawk'].includes(cut) ? 'all' : K.cover;      // a coif is tied close: only long hair hangs out of it
  const drape = (x, y) => [head, torso, 1 - smooth(y, 1.44, 1.62)], lit = (y, k = 1) => tint(hair, k * (.8 + .35 * smooth(y, 1.6, 1.82))), base = (keep = hairline, lift = (x, y) => .009 + .009 * smooth(y, 1.7, 1.8)) => part(shell(surface, keep, lift), (x, y) => lit(y), head, HAIR);
  const free = cover === 'none', hang = cover !== 'all', back = mantled ? -.2 : -.135, fuzz = [HAIR[0], 3, 3];
  const scalp = (n, low, fn) => { for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.62, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; const x = Math.cos(a) * r, z = Math.sin(a) * r, Y = 1.735 + y * .09; if (Y < low || !hairline(x * .08, Y, z * .09 - .006)) continue; if (!free && Y > 1.722) continue; fn(x, Y, z, i); } };
  if (cut === 'curls') {
    base();
    if (hang) scalp(96, 1.6, (x, y, z, i) => { const r = .021 + .008 * ((i * 7) % 5) / 4; part(at(new THREE.SphereGeometry(r, 6, 4), x * .095, y + (y > 1.74 ? .012 : 0), z * .112 - .008, i, i * 2), lit(y, [.82, 1, 1.16][i % 3]), head, fuzz); });
  } else if (cut === 'tousled') {
    base();
    if (hang) scalp(70, 1.62, (x, y, z, i) => { const up = y > 1.75 ? 1 : .35, sway = Math.sin(i * 5.1) * .032, l = free ? .034 + .02 * ((i * 3) % 4) / 3 : .02; part(strand([[x * .074, y - .004, z * .09 - .008], [x * .098 + sway * .4, y + l * up, z * .117 - .004], [x * .11 + sway, y + l * .7 * up - .016, z * .124 + .01]], .024, .007, 3, 5), lit(y, [.85, 1.05, 1.2][i % 3]), head, HAIR); });
  } else if (cut === 'bowl') {
    base();
    if (free) part(loft([[1.662, .092, .108, -.014], [1.69, .098, .117, -.012], [1.722, .1, .121, -.01], [1.727, .1, .121, -.01], [1.77, .096, .116, -.012], [1.81, .074, .092, -.016], [1.836, .036, .046, -.018], [1.842, .004, .006, -.018]], { gap: y => y < 1.725 ? .82 : 0, wave: (a, y) => .02 * Math.sin(a * 17) * smooth(1.82 - y, 0, .1) }), (x, y) => tint(hair, .78 + .45 * smooth(y, 1.68, 1.83)), head, HAIR);
    else if (hang) part(loft([[1.662, .092, .108, -.014], [1.7, .097, .114, -.012], [1.745, .09, .108, -.012]], { gap: () => .82, sub: 1 }), (x, y) => lit(y), head, HAIR);
  } else if (cut === 'tonsure') {
    const ring = (x, y, z) => y < 1.782 + ragged(z, x) * .5 && y > (z > .045 ? 1.742 : z > -.012 ? 1.705 : 1.625); base(ring, (x, y) => .008 + .012 * smooth(1.79 - y, 0, .03));
  } else if (cut === 'mohawk') {
    part(shell(surface, hairline, .003), blend(K.skin, hair, .42), head, HAIR);
    if (hang) for (let i = 0; i < 15; i++) { const a = 1.12 - i * .205, y = 1.735 + Math.sin(a + .0) * .082, z = Math.cos(a) * .096 - .008; const tip = free ? .075 + .03 * Math.sin(Math.min(1, i / 9) * Math.PI) : .02; if (!free && y > 1.72) continue; const A = a - .28; part(strand([[0, y - .01, z], [0, y + Math.sin(a) * tip * .55, z + Math.cos(a) * tip * .55], [.004 * (i % 2 ? 1 : -1), y + Math.sin(A) * tip, z + Math.cos(A) * tip]], .027, .006, 3, 5), lit(y, i % 2 ? .85 : 1.15), head, HAIR); }
  } else if (cut === 'topknot') {
    base(); if (free) { part(at(oval(.02, .022, .02), 0, 1.835, -.03), accent, head); part(at(oval(.043, .036, .043), 0, 1.872, -.036, -.2), (x, y) => lit(y - .06), head, fuzz); for (let i = 0; i < 4; i++) part(strand([[0, 1.885, -.036], [Math.sin(i * 1.7) * .03, 1.915, -.05], [Math.sin(i * 1.7) * .06, 1.9, -.07 - .01 * i]], .009, .002, 3, 4), hair, head, HAIR); }
  } else if (cut === 'bun') {
    base(); const y = free ? 1.745 : 1.672, z = free ? -.13 : -.128; if (hang) { part(at(oval(.052, .048, .045), 0, y, z), (x, Y) => lit(Y, 1.05), head, fuzz); part(at(new THREE.TorusGeometry(.036, .009, 5, 12), 0, y, z + .026), accent, head); part(at(capsule(.004, .13), 0, y, z - .012, 0, 0, 1.1), GOLD, head); }
  } else if (cut === 'braids') {
    base(); if (hang) for (const s of [-1, 1]) {
      const p = new THREE.CatmullRomCurve3([V(s * .085, 1.695, -.03), V(s * .103, 1.61, .015), V(s * .112, 1.51, K.front(.11, 1.5) + .045), V(s * .1, 1.4, K.front(.1, 1.4) + .03), V(s * .098, 1.24, K.front(.1, 1.24) + .03)]), n = 15;
      for (let i = 0; i < n; i++) { const q = p.getPointAt(i / (n - 1)), r = .0225 - i * .0004; part(at(bead(r, .021, r * .85), q.x + (i % 2 ? .006 : -.006), q.y, q.z, 0, 0, i % 2 ? .5 : -.5), lit(1.72, i % 2 ? .82 : 1.12), drape, HAIR); }
      const e = p.getPointAt(1); part(at(oval(.02, .013, .019), e.x, e.y - .022, e.z), accent, torso); part(strand([[e.x, e.y - .02, e.z], [e.x, e.y - .07, e.z]], .016, .004, 2, 5), hair, torso, HAIR);
    }
  } else if (cut === 'waves') {
    const roll = (a, y) => (.075 * Math.sin(a * 5 + y * 46) + .05 * Math.sin(a * 11 - y * 38)) * smooth(1.78 - y, 0, .1);
    base(); if (hang) part(loft([[1.2, .1, .02, back - .004], [1.27, .135, .036, back - .002], [1.38, .152, .05, back + .008], [1.5, .138, .075, -.075], [1.6, .116, .108, -.026], [1.7, .104, .122, -.014], [1.745, .094, .114, -.013], ...(free ? [[1.79, .083, .1, -.016], [1.825, .05, .064, -.018], [1.838, .004, .006, -.018]] : [])], { gap: y => y < 1.745 ? .88 + (1.745 - y) * .55 : Math.max(0, .88 * (1 - ((y - 1.745) / .06))), wave: roll }), (x, y) => tint(hair, .78 + .36 * smooth(y, 1.25, 1.75)), drape, HAIR);
  } else if (cut === 'shoulder') {
    base(); if (hang) part(loft([[1.478, .102, .06, -.045], [1.5, .118, .088, -.034], [1.56, .115, .106, -.022], [1.64, .103, .115, -.016], [1.72, .096, .115, -.012], [1.75, .09, .108, -.012]], { gap: y => .92 + .1 * smooth(1.6 - y, 0, .1), wave: (a, y) => .03 * Math.sin(a * 11) * smooth(1.72 - y, 0, .2) }), (x, y) => tint(hair, .78 + .32 * smooth(y, 1.48, 1.74)), drape, HAIR);
  } else if (cut === 'hightail') {
    base(); if (hang) { const y = free ? 1.8 : 1.69, z = free ? -.095 : -.115; if (free) part(at(oval(.028, .024, .026), 0, y + .01, z - .008), accent, head); for (const [x, r, k] of [[0, .034, 1], [.022, .02, .85], [-.02, .021, 1.15]]) part(strand([[0, y, z + .01], [x * .6, y + (free ? .03 : -.03), z - .05], [x, y - .11, z - .085], [x * 1.4, y - .25, Math.min(z - .07, back - .02)], [x, y - .36, Math.min(z - .06, back - .01)]], r, .006, 9, 6), lit(1.74, k), drape, HAIR); }
  } else if (cut === 'locks') {
    base(); if (hang) for (let i = 0; i < 22; i++) { const a = -.62 + i / 21 * (Math.PI + 1.24), x = -Math.cos(a), z = -Math.sin(a), y0 = free ? 1.782 : 1.71, low = 1.46 + .05 * Math.sin(i * 2.7) - .05 * smooth(-z, 0, 1), side = Math.max(0, -z); part(strand([[x * .062, y0, z * .072 - .012], [x * .1, 1.7, z * .117 - .01], [x * .112, 1.58, z * .118 - .015], [x * .118 + .004 * Math.sin(i), low, side > .3 ? -.03 + z * (mantled ? .155 : .1) : z * .1 + .01]], .0175, .011, 7, 5), lit(1.7, [.8, 1, 1.15][i % 3]), drape, ['hair', 8, 2]); }
    if (free) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; part(strand([[0, 1.822, -.016], [Math.cos(a) * .05, 1.822, Math.sin(a) * .06 - .014], [Math.cos(a) * .09, 1.762, Math.sin(a) * .11 - .012]], .017, .015, 4, 5), lit(1.8, i % 2 ? .85 : 1.1), head, ['hair', 5, 2]); }
  }
}
const TAU = Math.PI * 2;
const NEW_CUTS = ['curls', 'tousled', 'bowl', 'tonsure', 'mohawk', 'topknot', 'bun', 'braids', 'waves', 'shoulder', 'hightail', 'locks'];

// ----- Beards -----
function growBeard(K) {
  const { look, part, hair, surface, head, torso, skin, HAIR } = K, b = look.beard, whole = (x, y, z) => z > -.012 && y < (Math.abs(x) > .05 ? 1.668 : 1.606) && !(Math.abs(x) < .02 && y > 1.602 && z > .05), lip = (x, y, z) => z > .08 && Math.abs(x) < .03 && y > 1.6215 && y < 1.6345;
  const full = () => { part(shell(surface, whole, (x, y) => .006 + .012 * smooth(1.62 - y, 0, .05)), hair, head, HAIR); part(shell(surface, lip, .007), hair, head, HAIR); }, fall = (x, y) => [torso, head, smooth(y, 1.4, 1.54)], lit = k => tint(hair, k);
  const tache = () => { for (const s of [-1, 1]) part(strand([[s * .001, 1.63, .104], [s * .02, 1.628, .103], [s * .039, 1.612, .088]], .0075, .003, 5, 5), hair, head, HAIR); };
  if (b === 'stubble') { part(shell(surface, whole, .0018), blend(skin, hair, .5), head, HAIR); part(shell(surface, lip, .0018), blend(skin, hair, .5), head, HAIR); }
  else if (b === 'moustache') tache();
  else if (b === 'handlebar') for (const s of [-1, 1]) part(strand([[0, 1.631, .103], [s * .024, 1.627, .106], [s * .05, 1.613, .098], [s * .072, 1.618, .09], [s * .078, 1.636, .088]], .0105, .003, 8, 5), hair, head, HAIR);
  else if (b === 'goatee') { tache(); part(shell(surface, (x, y, z) => z > .05 && Math.abs(x) < .03 && y < 1.601, .009), hair, head, HAIR); part(strand([[0, 1.592, .088], [0, 1.565, .094], [0, 1.535, .088]], .022, .004, 4, 6), hair, head, HAIR); }
  else if (b === 'chops') part(shell(surface, (x, y, z) => z > -.02 && Math.abs(x) > .036 && y < 1.715 && y > 1.588, (x, y) => .004 + .013 * smooth(1.69 - y, 0, .05)), hair, head, HAIR);
  else if (b === 'braided') {
    full(); part(at(oval(.044, .034, .04), 0, 1.565, .066), hair, head, HAIR); const run = new THREE.CatmullRomCurve3([V(0, 1.555, .085), V(0, 1.48, .13), V(0, 1.4, K.front(0, 1.4) + .028), V(0, 1.27, K.front(0, 1.27) + .026)]);
    for (let i = 0; i < 12; i++) { const q = run.getPointAt(i / 11), r = .026 - i * .0009; part(at(bead(r, .021, r * .8), q.x + (i % 2 ? .007 : -.007), q.y, q.z, 0, 0, i % 2 ? .5 : -.5), lit(i % 2 ? .82 : 1.1), fall, HAIR); } const e = run.getPointAt(1); part(at(bead(.02, .014, .018), 0, e.y - .02, e.z), GOLD, torso); part(at(bead(.026, .012, .024), 0, 1.545, .094), GOLD, head); part(strand([[0, e.y - .02, e.z], [0, e.y - .075, e.z]], .017, .004, 2, 5), hair, torso, HAIR);
  } else if (b === 'long') {
    full(); part(loft([[1.2, .014, .01, K.front(0, 1.2) + .026], [1.28, .042, .018, K.front(0, 1.28) + .024], [1.4, .064, .026, K.front(0, 1.4) + .018], [1.5, .062, .036, .098], [1.575, .056, .05, .05]], { wave: (a, y) => .06 * Math.sin(a * 9 + y * 26) }), (x, y) => lit(.82 + .3 * smooth(y, 1.25, 1.55)), fall, HAIR); tache();
  } else if (b === 'forked') { full(); part(at(oval(.046, .034, .042), 0, 1.565, .062), hair, head, HAIR); for (const s of [-1, 1]) part(strand([[s * .018, 1.57, .075], [s * .028, 1.5, .118], [s * .045, 1.43, K.front(.04, 1.43) + .03], [s * .062, 1.36, K.front(.06, 1.36) + .034]], .029, .005, 8, 6), hair, fall, HAIR); }
}

// ----- Marks on the face -----
function markFace(K) {
  const { look, part, skin, surface, head } = K, m = look.mark; if (!m || m === 'none') return; const face = faceMap(surface), line = (pts, w, c, lift) => part(ribbon(face, pts, w, lift), c, head), sides = fn => [-1, 1].forEach(fn);
  const pale = blend(skin, 0xffe4dc, .6), deep = blend(skin, 0x7a1a18, .72), dye = K.trim ?? 0x24406e;
  if (m === 'scar') { line([[.05, 1.752], [.04, 1.712]], .0125, deep); line([[.05, 1.752], [.04, 1.712]], .0046, pale, .0034); line([[.031, 1.677], [.024, 1.638]], .0125, deep); line([[.031, 1.677], [.024, 1.638]], .0046, pale, .0034); }
  else if (m === 'claws') for (const i of [0, 1, 2]) { const o = i * .021, p = [[.062 - o, 1.678 - i * .002], [.044 - o, 1.63 - i * .004]]; line(p, .0105, deep); line(p, .0036, pale, .0034); }
  else if (m === 'patch') {
    part(at(oval(.027, .0225, .008), .032, 1.69, .0935, 0, .26), 0x17120f, head); part(at(oval(.022, .0175, .004), .033, 1.692, .1, 0, .26), 0x2c221b, head);
    const g = loft([[-.0045, .0905, .1075, -.004], [.0045, .0905, .1075, -.004]], { seg: 28, sub: 1, gap: () => 0 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 1.722 - p.getX(i) * .52 - Math.max(0, -p.getZ(i)) * .1); part(relight(g), 0x17120f, head);
  } else if (m === 'band') part(shell(surface, (x, y, z) => z > -.02 && y > 1.672 && y < 1.714, .0022), dye, head);
  else if (m === 'stripes') { sides(s => { line([[s * .068, 1.673], [s * .034, 1.66]], .0085, dye); line([[s * .068, 1.654], [s * .036, 1.642]], .0085, dye); }); line([[0, 1.752], [0, 1.722]], .01, dye); line([[0, 1.6], [0, 1.578]], .012, dye); }
  else if (m === 'woad') part(shell(surface, (x, y, z) => z > -.03 && x < 0, .0018), dye, head);
  else if (m === 'freckles') for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26), x = Math.cos(a) * r * .056, y = 1.659 + Math.sin(a) * r * .017; if (Math.abs(x) < .012 && y < 1.65) continue; line([[x - .002, y], [x + .002, y]], .0052, blend(skin, 0x6a2c12, .68)); }
  else if (m === 'tattoo') { const c = blend(skin, 0x16323a, .82); line([[-.066, 1.71], [-.05, 1.735], [-.03, 1.744], [-.014, 1.732], [-.02, 1.72], [-.031, 1.725]], .0062, c); line([[-.063, 1.69], [-.056, 1.662], [-.04, 1.645], [-.046, 1.628], [-.06, 1.632]], .0062, c); line([[-.07, 1.665], [-.062, 1.64], [-.052, 1.618]], .0055, c); for (const [x, y] of [[-.03, 1.655], [-.034, 1.636]]) line([[x - .003, y], [x + .003, y]], .006, c); }
  else if (m === 'runes') { const c = blend(skin, 0x16202a, .85); for (const [x, y] of [[-.036, 0], [0, .003], [.036, 0]]) { line([[x - .004, 1.738 + y], [x - .004, 1.758 + y]], .0048, c); line([[x - .004, 1.757 + y], [x + .006, 1.75 + y], [x - .004, 1.746 + y]], .0044, c); } sides(s => { line([[s * .031, 1.672], [s * .031, 1.625]], .006, c); line([[s * .031, 1.652], [s * .042, 1.66]], .005, c); line([[s * .031, 1.642], [s * .042, 1.65]], .005, c); }); }
  else if (m === 'soot') part(shell(surface, (x, y, z) => z > .02 && Math.sin(x * 97 + 1) + Math.sin(y * 131 + x * 60) > .55 && y < 1.765, .0016), blend(skin, 0x1c1714, .72), head);
  else if (m === 'bones') { part(shell(surface, (x, y, z) => z > .0 && y > 1.585 && !(Math.hypot((Math.abs(x) - .032) / 1.15, y - 1.69) < .019), .0016), 0xe4dfcf, head); sides(s => part(shell(surface, (x, y, z) => z > .03 && Math.hypot((x - s * .032) / 1.15, y - 1.69) < .0225, .002), 0x14100f, head)); line([[-.012, 1.645], [0, 1.662], [.012, 1.645]], .008, 0x14100f); line([[-.045, 1.6135], [.045, 1.6135]], .004, 0x14100f, .006); for (let i = -4; i <= 4; i++) line([[i * .0095, 1.604], [i * .0095, 1.623]], .0028, 0x14100f, .0065); }
}

// ----- Hoods, hats, crowns and helmets -----
const HOOD = [[1.5, .112, .108, -.02], [1.56, .104, .112, -.016], [1.62, .104, .12, -.012], [1.7, .108, .128, -.01], [1.77, .1, .126, -.012], [1.82, .072, .1, -.02], [1.848, .036, .06, -.03], [1.858, .006, .01, -.034]];
const hoodGap = y => y < 1.58 ? .32 + (y - 1.5) * 3.5 : y < 1.75 ? .62 + (y - 1.58) * 2.2 : .99 * Math.max(0, (1.832 - y) / .082) ** .6;
function hem(rings, gap, from, to, r) {                // a rolled edge round a hood's opening
  const pts = [], ring = y => { let k = 0; while (k < rings.length - 2 && y > rings[k + 1][0]) k++; const A = rings[k], B = rings[k + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1); return A.map((v, i) => v + ((B[i] ?? 0) - v) * t); };
  for (let y = from; y < to; y += .027) { const [, rx, rz, cz] = ring(y), a = Math.PI / 2 + gap(y); pts.push(V(rx * Math.cos(a), y, cz + rz * Math.sin(a) + .003)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...pts, ...pts.slice().reverse().map(p => V(-p.x, p.y, p.z))]), 44, r, 5);
}
function coverHead(K) {
  const { look, part, head, torso, accent, second, trim, surface, WOOL, PLATE, MAIL, steel, W } = K, kind = look.head, band = trim ?? tint(accent, .6).getHex(), pelt = blend(accent, 0x6e5a48, .78), FUR = ['fur', 5, 9];
  const mailHood = () => { const m = tint(steel, .78); part(loft([[1.4, .236, .138, -.008], [1.47, .17, .108, -.008], [1.53, .09, .09, -.008], [1.58, .084, .09, -.006]], { gap: () => .01 }), m, (x, y) => [torso, head, smooth(y, 1.49, 1.58)], MAIL); };
  if (kind === 'up' && W?.up === 'coif') { mailHood(); part(loft([[1.54, .086, .092, -.006], [1.6, .087, .1, -.008], [1.68, .094, .112, -.012], [1.76, .094, .112, -.012], [1.81, .074, .09, -.014], [1.838, .03, .04, -.016], [1.843, .004, .006, -.016]], { gap: y => y < 1.575 ? .1 : y < 1.75 ? .82 : Math.max(0, .82 * (1 - (y - 1.75) / .035)) }), tint(steel, .8), head, MAIL); part(loft([[1.757, .1, .118, -.01], [1.775, .098, .115, -.01]], { sub: 1 }), trim ?? WOOD, head); return; }
  if (kind === 'up' && W?.up === 'helm') {              // a closed helm with a slit and a plume
    part(loft([[1.53, .1, .105, .004], [1.58, .112, .128, .006], [1.66, .115, .138, .006], [1.7, .113, .134, .002], [1.77, .106, .124, -.006], [1.83, .076, .09, -.012], [1.865, .02, .03, -.014], [1.87, .004, .005, -.014]], { seg: 24 }), tint(steel, .95), head, PLATE);
    part(loft([[1.6, .09, .16, .008], [1.64, .1, .172, .008], [1.672, .1, .16, .004]], { gap: () => 2.1, sub: 1 }).rotateY(Math.PI).translate(0, 0, .012), steel, head, PLATE);
    part(at(box(.15, .013, .03), 0, 1.695, .121), 0x0c0a0c, head); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) part(at(box(.008, .03, .02), s * (.022 + i * .018), 1.635, .163 - i * .009, 0, s * .3), 0x0c0a0c, head); part(at(box(.012, .3, .02), 0, 1.8, 0, 0), steel, head);
    for (let i = 0; i < 9; i++) { const t = i / 8; part(at(bead(.024 - t * .008, .042 - t * .014, .036), 0, 1.905 + Math.sin(t * 2.2) * .045 - t * .1, .02 - t * .23, -.4 - t * 1.4), tint(accent, i % 2 ? .85 : 1.15), head, ['hair', 2, 3]); } part(loft([[1.755, .109, .127, -.004], [1.77, .107, .125, -.005]], { sub: 1, seg: 24 }), trim ?? 0x8a6a2c, head);
    return;
  }
  if (kind === 'circlet') { part(loft([[1.744, .0955, .1135, -.008], [1.757, .0965, .1145, -.008]], { sub: 1, seg: 26 }), GOLD, head); part(at(oval(.012, .015, .008), 0, 1.752, .108), trim ?? accent, head); for (const s of [-1, 1]) part(at(oval(.006, .007, .005), s * .03, 1.751, .101), 0xf2ede2, head); }
  else if (kind === 'crown') {
    part(loft([[1.748, .099, .118, -.008], [1.786, .104, .123, -.008]], { sub: 1, seg: 26, gap: () => 0 }), GOLD, head); part(loft([[1.744, .1015, .1205, -.008], [1.753, .102, .121, -.008]], { sub: 1, seg: 26, gap: () => 0 }), tint(GOLD, .72), head);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 2, x = Math.cos(a), z = Math.sin(a); part(at(new THREE.ConeGeometry(.02, .052, 4), x * .104, 1.808, z * .123 - .008, z * .12, -a, -x * .12), GOLD, head); part(at(bead(.007, .007, .007), x * .108, 1.837, z * .127 - .008), 0xf6ecd0, head); part(at(bead(.008, .008, .008), x * .103, 1.768, z * .122 - .008), i % 2 ? 0xf2ede2 : trim ?? accent, head); }
  } else if (kind === 'garland') { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = Math.cos(a) * .099, z = Math.sin(a) * .118 - .008, y = 1.757 + .006 * Math.sin(i * 2.6); part(at(bead(.014, .009, .02), x, y - .006, z, i, a, .4), i % 2 ? 0x4f7a34 : 0x3a5f2a, head); if (i % 2) { const c = [trim ?? 0xf0e6d2, 0xd8596a, 0xf0c04a][(i >> 1) % 3]; part(at(bead(.017, .014, .017), x * 1.05, y + .006, z * 1.05), c, head); part(at(bead(.006, .006, .006), x * 1.18, y + .009, z * 1.16), 0xe8b030, head); } } }
  else if (kind === 'bandana') {
    part(shell(surface, (x, y, z) => y > 1.747 - (.06 - z) * .42, (x, y) => .0165 + .005 * smooth(y, 1.77, 1.8)), accent, head, WOOL); part(at(oval(.02, .018, .018), .012, 1.688, -.125), band, head, WOOL);
    for (const [x, e] of [[.03, .05], [-.012, -.02]]) part(strand([[.012, 1.688, -.128], [x, 1.63, -.155], [x + e, 1.555, mantledBack(K)]], .016, .006, 5, 4), tint(accent, .8), (px, y) => [head, torso, 1 - smooth(y, 1.5, 1.62)], WOOL);
    if (trim != null) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? .75 : 1; const x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.735 + .1 * Math.sqrt(Math.max(0, 1 - r * r * .84)); part(at(bead(.007, .007, .007), x * .094, y + .006, z * .112 - .008), trim, head); }
  } else if (kind === 'feather') {
    const lift = (x, z) => .06 * smooth(x, .02, .19); const g = loft([[1.762, .235, .245, -.012], [1.768, .232, .242, -.012], [1.776, .1, .118, -.01]], { seg: 26, sub: 2 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + lift(p.getX(i)) + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3) * .008); part(relight(g), accent, head, WOOL);
    part(loft([[1.768, .1, .118, -.01], [1.8, .101, .118, -.012], [1.85, .092, .108, -.016], [1.868, .06, .07, -.018], [1.872, .01, .012, -.018]], { wave: (a, y) => .05 * Math.sin(a * 2) * smooth(y, 1.8, 1.86) }), accent, head, WOOL); part(loft([[1.776, .1035, .122, -.01], [1.8, .1035, .121, -.011]], { sub: 1 }), trim ?? GOLD, head);
    for (let i = 0; i < 11; i++) { const t = i / 10, a = t * 1.9; part(at(bead(.012 + .017 * Math.sin(Math.min(1, t * 1.6) * 1.7), .012 + .012 * t, .034), .112 + .012 * Math.sin(t * 3), 1.815 + Math.sin(a) * .085, .05 - t * .27, -.9 + a * .95), tint(0xf0ead8, i % 2 ? .9 : 1.04), head, ['hair', 3, 2]); }
  } else if (kind === 'pilgrim') { const g = loft([[1.752, .265, .275, -.01], [1.758, .262, .272, -.01], [1.772, .1, .118, -.01]], { seg: 26 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .035 * smooth(Math.hypot(p.getX(i), p.getZ(i)), .13, .27) + .01 * Math.sin(p.getX(i) * 14)); part(relight(g), accent, head, WOOL); part(loft([[1.765, .1, .118, -.01], [1.81, .095, .111, -.012], [1.845, .066, .078, -.014], [1.856, .01, .012, -.014]]), accent, head, WOOL); part(loft([[1.772, .1025, .1205, -.01], [1.784, .102, .12, -.01]], { sub: 1 }), trim ?? HIDE, head); part(at(bead(.018, .02, .008), 0, 1.795, .108, -.2), 0xe8dcc0, head); }
  else if (kind === 'fur') { part(loft([[1.71, .1, .12, -.012], [1.725, .124, .145, -.012], [1.758, .134, .154, -.012], [1.79, .126, .146, -.012], [1.805, .1, .118, -.012]], { wave: (a, y) => .035 * Math.sin(a * 13 + y * 90) }), pelt, head, FUR); part(loft([[1.79, .106, .124, -.012], [1.84, .09, .106, -.014], [1.872, .05, .06, -.016], [1.88, .006, .008, -.016]]), accent, head, WOOL); part(at(oval(.02, .016, .02), 0, 1.884, -.016), trim ?? pelt, head, FUR); }
  else if (kind === 'pointed') {
    const g = loft([[1.755, .215, .225, -.01], [1.761, .212, .222, -.01], [1.772, .1, .118, -.01]], { seg: 24 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .02 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 2) * smooth(Math.hypot(p.getX(i), p.getZ(i)), .12, .2)); part(relight(g), accent, head, WOOL);
    part(loft([[1.765, .101, .119, -.01], [1.84, .084, .098, -.016], [1.93, .062, .072, -.03], [2.0, .046, .052, -.056], [2.06, .032, .036, -.1], [2.095, .016, .02, -.145], [2.1, .004, .005, -.165]], { wave: (a, y) => .05 * Math.sin(y * 60 + a) }), accent, head, WOOL); part(loft([[1.772, .104, .122, -.01], [1.797, .098, .1155, -.012]], { sub: 1 }), band, head); part(at(box(.034, .03, .01), 0, 1.784, .114), GOLD, head);
  } else if (kind === 'coif') { part(shell(surface, (x, y, z) => y > (z > .05 ? 1.75 : z > .012 ? 1.655 : 1.572), .021), FLAX, head, K.LINEN); part(loft([[1.742, .1, .1185, -.01], [1.756, .1, .1185, -.01]], { sub: 1, seg: 24 }), trim ?? tint(FLAX, .8), head); for (const s of [-1, 1]) part(strand([[s * .088, 1.66, .016], [s * .078, 1.61, .035], [s * .045, 1.572, .05], [0, 1.556, .06]], .008, .006, 6, 4), FLAX, head); }
  else if (kind === 'cowl') {
    const rings = [[1.49, .135, .125, -.012], [1.56, .12, .13, -.004], [1.63, .12, .14, .004], [1.71, .122, .15, .008], [1.78, .112, .15, .008], [1.835, .08, .125, .0], [1.868, .036, .07, -.02], [1.88, .006, .01, -.03]], gap = y => y < 1.58 ? .25 + (y - 1.49) * 3 : y < 1.76 ? .52 + (y - 1.58) * 1.3 : .754 * Math.max(0, (1.86 - y) / .1) ** .6;
    part(loft(rings, { gap, wave: (a, y) => .02 * Math.sin(y * 70 + Math.cos(a) * 3) * smooth(1.7 - y, 0, .15) }), accent, head, WOOL); part(hem(rings, gap, 1.5, 1.858, .0125), band, head);
  } else if (kind === 'wolf') {
    const rings = [[1.47, .15, .14, -.03], [1.56, .122, .13, -.018], [1.63, .116, .134, -.012], [1.71, .118, .138, -.01], [1.77, .112, .138, -.008], [1.825, .086, .115, -.01], [1.865, .045, .068, -.02], [1.878, .006, .01, -.026]], gap = y => y < 1.77 ? .55 + (y - 1.47) * 1.5 : 1.0 * Math.max(0, (1.835 - y) / .065) ** .6, dark = tint(pelt, .7).getHex(), pale = blend(pelt, 0xc8bca8, .5);
    part(loft(rings, { gap, wave: (a, y) => .04 * Math.sin(a * 11 + y * 60) * smooth(1.85 - y, 0, .1) }), (x, y, z) => tint(pelt, z < -.05 ? .8 : 1), head, FUR); part(at(oval(.056, .038, .075), 0, 1.852, .08, .22), pelt, head, FUR); part(at(oval(.032, .024, .062), 0, 1.838, .155, .2), pale, head, FUR); part(at(oval(.014, .011, .012), 0, 1.838, .215), 0x120e0c, head);
    for (const s of [-1, 1]) { part(at(new THREE.ConeGeometry(.034, .085, 4), s * .066, 1.915, .0, -.15, s * .5, -s * .25), dark, head, FUR); part(at(new THREE.ConeGeometry(.018, .055, 4), s * .066, 1.908, .012, -.15, s * .5, -s * .25), 0xa88a78, head); part(at(oval(.011, .007, .009), s * .032, 1.868, .13, 0, 0, s * -.35), 0x120e0c, head); part(at(new THREE.ConeGeometry(.007, .03, 4), s * .021, 1.808, .178, Math.PI), 0xefe8d2, head); }
  } else if (kind === 'jester') {
    const right = second === accent ? K.coat : second, half = x => x < 0 ? accent : right;
    const g = twoCloths(loft(HOOD, { gap: hoodGap }), accent, right, 'halves', 'body'); part(g, (x, y, z, i) => tint(g.userData.hue(i), 1), head, WOOL); part(hem(HOOD, hoodGap, 1.505, 1.83, .0105), GOLD, head);
    for (const [pts, c] of [[[[-.045, 1.8, -.01], [-.12, 1.9, .0], [-.21, 1.88, .01], [-.255, 1.77, .015]], accent], [[[.045, 1.8, -.01], [.12, 1.9, .0], [.21, 1.88, .01], [.255, 1.77, .015]], right], [[[0, 1.81, -.03], [0, 1.92, -.1], [0, 1.88, -.2], [0, 1.76, -.235]], blend(accent, right, .5)]]) { part(strand(pts, .062, .014, 10, 7), c, head, WOOL); const e = pts[3]; part(at(oval(.02, .02, .02), e[0], e[1] - .014, e[2]), GOLD, head); }
  } else if (kind === 'horned') {
    part(loft([[1.728, .1015, .1205, -.008], [1.745, .103, .122, -.008], [1.8, .096, .114, -.008], [1.85, .066, .08, -.01], [1.882, .02, .025, -.01], [1.887, .004, .005, -.01]], { seg: 22 }), steel, head, PLATE); part(loft([[1.73, .1065, .1255, -.008], [1.757, .1065, .1255, -.008]], { seg: 22, sub: 1 }), trim ?? 0x9a7430, head); part(at(box(.02, .085, .012), 0, 1.705, .121, -.04), trim ?? 0x9a7430, head); part(at(box(.014, .13, .2), 0, 1.815, -.008), tint(steel, .7), head);
    for (const s of [-1, 1]) { part(strand([[s * .09, 1.785, -.005], [s * .17, 1.81, .0], [s * .225, 1.88, .005], [s * .215, 1.975, .012]], .031, .003, 10, 7), (x, y) => tint(0xe6d9bc, 1.05 - smooth(y, 1.86, 1.97) * .6), head, ['hair', 1, 1]); part(at(new THREE.TorusGeometry(.032, .008, 5, 10), s * .108, 1.789, -.004, 0, Math.PI / 2), 0x9a7430, head); }
  } else if (kind === 'helm') {
    part(loft([[1.525, .108, .124, .004], [1.6, .113, .131, .004], [1.7, .112, .13, .0], [1.79, .106, .123, -.004], [1.835, .097, .112, -.006], [1.846, .05, .06, -.006], [1.85, .004, .005, -.006]], { seg: 22 }), steel, head, PLATE); const c = trim ?? 0xb08a36; part(at(box(.2, .013, .03), 0, 1.695, .112), 0x0c0a0c, head); part(at(box(.17, .008, .03), 0, 1.71, .114), c, head); part(at(box(.17, .008, .03), 0, 1.681, .115), c, head); part(at(box(.022, .29, .014), 0, 1.685, .13, .02), c, head);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) part(at(box(.008, .012, .02), s * (.032 + (i % 3) * .019), 1.63 - Math.floor(i / 3) * .028, .127 - (i % 3) * .008), 0x0c0a0c, head); part(loft([[1.825, .1015, .117, -.006], [1.838, .099, .1145, -.006]], { seg: 22, sub: 1 }), c, head); part(loft([[1.46, .16, .1, -.01], [1.5, .1, .1, -.008], [1.56, .09, .1, -.004]], { gap: () => .01 }), tint(steel, .72), (x, y) => [torso, head, smooth(y, 1.49, 1.55)], MAIL);
  }
}
const mantledBack = K => K.mantled ? -.2 : -.16;

// ----- Dresses -----
// Skirts hang from the hips; long ones follow the knee as well, so that they bend when sitting.
function clothe(K) {
  const { look, part, dye, hips, torso, head, legs, arms, coat, accent, second, trim, skin, steel, spine, skirt, mud, front, armOf, creases, belt, WOOL, LINEN, LEATHER, MAIL, PLATE, plated } = K, wear = look.wear, FUR = ['fur', 6, 9], dark = tint(coat, .55).getHex(), edge = trim ?? dark;
  const dusk = (low, high) => y => .62 + .38 * smooth(y, low, high), leg = (x, y) => { if (Math.abs(x) < .02) return [hips, K.hem, 1 - smooth(y, .8, 1.0)]; const l = legs[x < 0 ? 0 : 1]; return y > .56 ? [hips, l.hip, (1 - smooth(y, .78, 1.0)) * smooth(Math.abs(x), 0, .05)] : [l.hip, l.knee, smooth(.56 - y, 0, .16)]; };
  const panel = (rings, half, turn = 0, wave = null) => loft(rings, { gap: () => Math.PI - half, wave: wave && ((a, y) => wave(turn ? a : a + Math.PI, y)) }).rotateY(Math.PI + turn);      // only a strip of the surface: aprons and scapulars
  const bell = (color, low, wide, way = 'sleeve') => arms.forEach((arm, i) => { const s = i ? 1 : -1; if (plated) return; dye(loft([[low, .036 * wide, .062 * wide, -.026 * wide, s * .25], [low + .03, .036 * wide, .06 * wide, -.022 * wide, s * .25], [.98, .054, .066, -.012, s * .245], [1.1, .053, .058, -.004, s * .241], [1.2, .056, .062, 0, s * .231]], { gap: () => .02, wave: (a, y) => .05 * Math.sin(a * 4 + y * 20) }), color, armOf(i), WOOL, way); part(loft([[low - .003, .0375 * wide, .0645 * wide, -.026 * wide, s * .25], [low + .02, .038 * wide, .064 * wide, -.024 * wide, s * .25]], { gap: () => .02, sub: 1 }), edge, arms[i].elbow); });
  const robe = (low, flare, color = coat, gap = null, extra = 0) => { const wave = folds(9, 1.0, low, .06), at2 = (y, a, b, z) => [y, a + extra, b + extra, z]; dye(loft([at2(low, .235 * flare, .225 * flare, -.012), at2(.28, .222 * flare, .21 * flare, -.012), at2(.46, .212, .194, -.012), at2(.65, .2, .176, -.012), at2(.85, .178, .144, -.01), at2(1.03, .15, .108, 0)], { gap, wave }), color, leg, WOOL, 'skirt', dusk(.0, .4)); part(loft([at2(low - .002, .238 * flare, .228 * flare, -.012), at2(low + .035, .2365 * flare, .2265 * flare, -.012)], { gap: gap || (() => 0), wave, sub: 1 }), edge, leg); };
  const lace = (y0, y1, n, w, lift, c = FLAX) => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / (n - 1); part(at(box(w * 1.25, .007, .006), 0, y, front(0, y, 0) + lift, 0, 0, i % 2 ? .45 : -.45), c, y > 1.05 ? torso : hips); } };
  const gem = (x, y, r, c, lift = .008) => part(at(oval(r, r, r * .6), x, y, front(x, y, 0) + lift), c, torso);

  if (wear === 'noble') {                              // a fitted doublet, slashed sleeves and a ruff
    dye(loft([[.8, .218, .182, -.012], [.88, .194, .156, -.01], [1.03, .153, .111]], { gap: () => .12, wave: folds(10, 1.0, .8, .07) }), coat, skirt(.9, 1.0), WOOL, 'skirt'); part(loft([[.798, .221, .185, -.012], [.822, .214, .178, -.012]], { gap: () => .12, wave: folds(10, 1.0, .8, .07), sub: 1 }), edge, skirt(.9, 1.0));
    legs.forEach((l, i) => { const x = (i ? 1 : -1) * .095; dye(loft([[.585, .058, .064, 0, x], [.61, .085, .092, 0, x], [.7, .101, .11, -.004, x], [.82, .1, .112, -.008, x], [.92, .07, .09, -.008, x]]), tint(coat, .8).getHex(), (px, y) => [l.hip, hips, smooth(y, .8, .96)], WOOL, 'sleeve', null, 'stripes'); part(loft([[.57, .062, .068, .002, x], [.595, .064, .07, .002, x]], { sub: 1 }), trim ?? GOLD, l.hip); });
    if (!plated) arms.forEach((arm, i) => { const s = i ? 1 : -1; dye(loft([[1.21, .053, .059, 0, s * .229], [1.25, .078, .084, 0, s * .228], [1.33, .092, .098, 0, s * .222], [1.41, .086, .092, 0, s * .21], [1.465, .05, .06, -.004, s * .18]]), coat, armOf(i), WOOL, 'sleeve', null, 'stripes'); });
    part(at(box(.016, .36, .008), 0, 1.24, .129, -.03), edge, torso); for (let i = 0; i < 6; i++) gem(0, 1.09 + i * .055, .0085, GOLD, .012);
    if (!K.mantled) { part(loft([[1.5, .07, .072, -.006], [1.518, .124, .128, -.004], [1.536, .128, .132, -.002], [1.552, .07, .074, 0]], { gap: () => 0, wave: (a, y) => .07 * Math.sin(a * 16) * (y < 1.53 ? 1 : -.4) }), 0xefe8d8, (x, y) => [torso, head, .35], LINEN); for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1, x = t * .12, y = 1.27 + .165 * Math.abs(t) ** 1.7; gem(x, y, i === 7 ? .02 : .0105, i === 7 ? trim ?? 0x8a2f2a : GOLD, i === 7 ? .022 : .014); } }
    belt(1.03, GOLD);
  } else if (wear === 'monk') {
    robe(.09, 1.0); bell(coat, .83, 1.5); if (!K.mantled) part(loft([[1.47, .15, .1, -.012], [1.5, .115, .1, -.014], [1.53, .09, .092, -.012], [1.545, .075, .08, -.008]], { gap: () => .2, wave: (a, y) => .05 * Math.sin(a * 5 + y * 50) }), dark, torso, WOOL);
    for (const turn of [0, Math.PI]) dye(panel([[.2, .242, .228, turn ? -.012 : .012], [.46, .226, .208, turn ? -.012 : .012], [.65, .214, .192, turn ? -.012 : .012], [.85, .192, .16, turn ? -.01 : .01], [1.03, .165, .124]], .42, turn, folds(9, 1.0, .09, .06)), accent, (x, y) => leg(Math.abs(x) < .02 ? .03 * (x < 0 ? -1 : 1) : x, y), WOOL, 'skirt', dusk(.1, .4), 'plain');
    for (const turn of [0, Math.PI]) dye(panel([[1.03, .165, .124], [1.17, .164, .118, turn ? 0 : 0], [1.27, .19, .135, turn ? .008 : -.008], [1.35, .206, .13, turn ? .006 : -.006], [1.44, .19, .1]], .42, turn), accent, spine, WOOL, 'body', null, 'plain');
    if (look.belt === 'usual') rope(K); part(strand([[-.05, 1.46, front(.05, 1.46) + .008], [-.025, 1.36, front(0, 1.36) + .02], [0, 1.29, front(0, 1.29) + .02], [.025, 1.36, front(0, 1.36) + .02], [.05, 1.46, front(.05, 1.46) + .008]], .005, .005, 12, 4), HIDE, torso); part(at(box(.014, .075, .012), 0, 1.255, front(0, 1.25) + .024), 0x8a5a30, torso); part(at(box(.046, .014, .012), 0, 1.265, front(0, 1.25) + .024), 0x8a5a30, torso);
  } else if (wear === 'hunter') {
    const hide = blend(0x6a4a2c, coat, .18), rings = [[1.0, .158, .112], [1.08, .149, .105], [1.17, .163, .116], [1.27, .19, .134, .008], [1.35, .207, .13, .006], [1.42, .206, .108], [1.47, .152, .09, -.008]];
    dye(loft([[.68, .208, .168, -.014], [.85, .184, .15, -.012], [1.03, .15, .108]], { gap: () => .2, wave: folds(9, 1.0, .68, .07) }), coat, skirt(.92, 1.0), WOOL, 'skirt', dusk(.45, .8));
    part(loft([[.78, .212, .17, -.016], [.9, .19, .15, -.012], [1.02, .163, .118]], { gap: () => .5, wave: (a, y) => folds(9, 1.0, .68, .05)(a, y) + (y < .84 ? .05 * Math.sin(a * 16) : 0) }), tint(hide, .85), skirt(.9, 1.0), LEATHER);
    part(loft(rings, { gap: y => .06 + .5 * smooth(y, 1.2, 1.47), square: .1 }), hide, spine, LEATHER); lace(1.1, 1.26, 5, .05, .024); arms.forEach((arm, i) => { const s = i ? 1 : -1; if (!plated) part(loft([[1.39, .083, .088, 0, s * .212], [1.45, .068, .076, -.002, s * .192], [1.485, .02, .03, -.004, s * .165]]), tint(hide, .82), arm.shoulder, LEATHER); });
    part(at(box(.03, .52, .01), 0, 1.235, .146, -.05, 0, .62), HIDE, torso, LEATHER); belt(1.03); part(at(box(.075, .085, .05), .13, .955, .098, 0, .5), WOOD, hips, LEATHER); part(at(box(.08, .034, .055), .13, .988, .1, 0, .5), HIDE, hips);
    part(at(box(.034, .17, .02), -.168, .93, .05, .1, .5, -.1), HIDE, hips, LEATHER); part(at(capsule(.012, .06), -.166, 1.05, .062, .1, 0, -.1), 0xcbb890, hips);
  } else if (wear === 'gown') {
    robe(.05, 1.22); const wave = folds(9, 1.0, .05, .06); if (look.pattern === 'plain' || !look.pattern) part(panel([[.09, .29, .278, .012], [.28, .274, .26, .012], [.46, .222, .205, .012], [.65, .21, .187, .012], [.85, .186, .153, .01], [1.03, .155, .114]], .5, 0, wave), (x, y) => tint(second, .7 + .3 * smooth(y, .0, .4)), (x, y) => leg(Math.abs(x) < .02 ? 0 : x, y), LINEN);
    bell(coat, .76, 1.75); part(loft([[1.462, .146, .088, -.006], [1.478, .128, .084, -.006], [1.497, .09, .074, -.006]], { gap: () => 0, sub: 1 }), trim ?? GOLD, torso, LINEN); part(loft([[1.49, .092, .074, -.006], [1.51, .076, .07, -.006]], { gap: () => .5, sub: 1 }), 0xefe8d8, torso, LINEN);
    lace(1.1, 1.34, 7, .055, .01, trim ?? GOLD);
    if (look.belt === 'usual') { const g = trim ?? GOLD; part(loft([[1.0, .157, .114, .001], [1.035, .149, .108, .001]], { sub: 1 }), g, spine); for (let i = 0; i < 9; i++) part(at(bead(.012, .014, .008), .012 * (i % 2), .99 - i * .032, .122 + i * .0085), i % 2 ? tint(g, .75) : g, hips); part(at(bead(.02, .026, .012), .004, .695, .205), 0x9a2f3a, hips); }
  } else if (wear === 'knight') {                       // black plate from neck to toe, and a strip of colour down the front
    const s1 = steel, line = trim ?? 0x8a6a2c;
    part(loft([[1.03, .157, .115], [1.12, .16, .122], [1.27, .2, .15, .012], [1.37, .21, .143, .008], [1.44, .186, .112]], { square: .22 }), s1, spine, PLATE); part(loft([[1.435, .16, .112, -.004], [1.5, .11, .1, -.006], [1.545, .092, .096, -.002]], { gap: () => .01 }), tint(s1, .8), torso, PLATE);
    part(at(box(.02, .33, .014), 0, 1.245, .16, -.035), line, torso); for (const [y, w] of [[1.13, .15], [1.36, .26]]) part(panel([[y - .007, w, .142 + (y - 1.13) * .07, .01], [y + .007, w, .142 + (y - 1.13) * .07, .01]], .9), line, torso);
    part(loft([[.6, .19, .152, -.01], [.8, .182, .144, -.01], [1.0, .155, .116]], { gap: () => .16 }), tint(s1, .7), skirt(.88, 1.0), MAIL); part(loft([[.86, .205, .167, -.014], [.93, .193, .156, -.012], [.935, .183, .146, -.01], [1.02, .166, .126]], { gap: () => .28, sub: 1 }), s1, skirt(.8, 1.0), PLATE);
    dye(panel([[.42, .19, .172, .012], [.65, .19, .17, .012], [.85, .186, .156, .01], [1.02, .17, .13]], .4), accent, (x, y) => y > .5 ? skirt(.6, 1.0)(x, y) : [hips, legs[x < 0 ? 0 : 1].hip, .6 * smooth(Math.abs(x), 0, .07)], WOOL, 'skirt', dusk(.3, .8)); 
    legs.forEach((l, i) => { const x = (i ? 1 : -1) * .095; part(loft([[.56, .066, .074, .004, x], [.7, .078, .086, 0, x], [.84, .086, .094, -.004, x]]), tint(s1, .92), (px, y) => [l.hip, hips, smooth(y, .8, .95) * .5], PLATE); part(loft([[.44, .067, .075, .008, x], [.5, .076, .09, .018, x], [.57, .068, .076, .008, x]]), s1, l.knee, PLATE); part(loft([[.12, .055, .062, 0, x], [.3, .073, .086, -.014, x], [.43, .073, .082, -.004, x]]), s1, l.knee, PLATE); part(at(new THREE.ConeGeometry(.018, .05, 5), x, .5, .118, Math.PI / 2), line, l.knee); });
    arms.forEach((arm, i) => { const s = i ? 1 : -1; for (const [y, k] of [[1.28, .92], [1.325, 1.0], [1.37, 1.1]]) part(loft([[y - .026, .078 * k, .086 * k, 0, s * .218], [y + .028, .071 * k, .078 * k, 0, s * .21]], { sub: 1 }), tint(s1, .9), arm.shoulder, PLATE); part(at(oval(.105, .066, .108), s * .225, 1.43, 0, 0, 0, -s * .4), s1, arm.shoulder, PLATE); part(at(oval(.108, .012, .111), s * .235, 1.408, 0, 0, 0, -s * .4), line, arm.shoulder); part(loft([[.87, .044, .05, .01, s * .25], [.98, .058, .062, .006, s * .245], [1.06, .058, .062, .002, s * .242]]), s1, arm.elbow, PLATE); part(at(oval(.05, .045, .052), s * .246, 1.11, -.012), s1, arm.elbow); });
    belt(1.03, line);
  } else if (wear === 'smith') {
    const hide = 0x5a3a22; dye(loft([[.7, .2, .158, -.012], [.85, .182, .144, -.01], [1.03, .15, .108]], { gap: () => .05, wave: folds(8, 1.0, .7, .06) }), coat, skirt(.92, 1.0), LINEN, 'skirt', dusk(.45, .8));
    part(panel([[.46, .222, .178, .014], [.65, .214, .172, .012], [.85, .194, .154, .01], [1.02, .164, .12]], 1.0, 0, folds(8, 1.0, .7, .05)), (x, y) => tint(hide, .7 + .3 * smooth(y, .45, .8)), (x, y) => [hips, legs[x < 0 ? 0 : 1].hip, (1 - smooth(y, .72, 1.0)) * .75 * smooth(Math.abs(x), 0, .07)], LEATHER); part(panel([[1.02, .164, .12], [1.1, .152, .108], [1.2, .166, .12, -.004], [1.3, .192, .136, -.008], [1.37, .2, .127, -.006]], .72), hide, spine, LEATHER);
    for (const s of [-1, 1]) { part(strand([[s * .115, 1.365, front(.115, 1.36, 0) + .008], [s * .1, 1.44, .083], [s * .075, 1.495, .02], [s * .085, 1.47, -.075], [s * .06, 1.32, -.122], [s * -.04, 1.08, -.102]], .011, .011, 16, 4), HIDE, torso); part(at(oval(.012, .012, .008), s * .115, 1.36, front(.115, 1.36, 0) + .018), GOLD, torso); }
    part(loft([[1.485, .1, .082, -.006], [1.51, .076, .072, -.006], [1.53, .066, .066, -.004]], { gap: () => .35, sub: 1 }), tint(coat, .8), torso, LINEN); belt(1.03); part(at(box(.05, .1, .02), .06, .8, .182, -.1), HIDE, hips, LEATHER);
    part(at(capsule(.011, .2), -.165, .92, .068, .1, 0, -.08), 0x8a6238, hips); part(at(box(.045, .05, .1), -.176, 1.045, .075, .1, 0, -.08), 0x5a6068, hips); arms.forEach((arm, i) => { const s = i ? 1 : -1; if (!plated && look.hands === 'usual') part(loft([[.862, .035, .04, .012, s * .251], [.93, .041, .046, .008, s * .248]], { sub: 1 }), HIDE, arm.elbow, LEATHER); });
  } else if (wear === 'furs') {
    const pelt = blend(coat, 0x6a4c34, .55), pale = blend(pelt, 0xd0c0a4, .35), shag = (n, d) => (a, y) => d * Math.sin(a * n + Math.sin(y * 70) * 1.5);
    part(loft([[1.0, .16, .115], [1.08, .15, .107], [1.17, .163, .117], [1.27, .189, .134, .008], [1.35, .205, .13, .006], [1.42, .204, .108], [1.47, .15, .09, -.008]], { gap: y => .32 + .55 * smooth(y, 1.05, 1.47), square: .1, wave: shag(11, .025) }), pelt, spine, FUR);
    for (const s of [-1, 1]) part(strand([[s * .05, 1.02, .118], [s * .062, 1.17, front(.06, 1.17, 0) + .012], [s * .09, 1.32, front(.09, 1.32, 0) + .014], [s * .115, 1.44, .075], [s * .1, 1.485, -.01]], .021, .024, 12, 6), pale, spine, FUR);
    part(loft([[.66, .222, .185, -.014], [.68, .22, .183, -.014], [.85, .19, .156, -.012], [1.02, .158, .115]], { gap: () => .16, wave: (a, y) => shag(13, .05 * smooth(1.0 - y, 0, .2))(a, y) }), (x, y) => tint(pelt, .7 + .3 * smooth(y, .62, .85)), skirt(.92, 1.0), FUR);
    if (!plated) arms.forEach((arm, i) => { const s = i ? 1 : -1; part(at(oval(.098, .062, .1), s * .205, 1.45, -.004, 0, 0, -s * .4), pale, (x, y) => [torso, arm.shoulder, .6], FUR); if (look.hands === 'usual') { part(loft([[.87, .034, .039, .011, s * .251], [.98, .046, .05, .005, s * .246]]), HIDE, arm.elbow, LEATHER); for (const y of [.89, .95]) part(loft([[y - .006, .041, .046, .009, s * .249], [y + .006, .042, .047, .009, s * .249]], { sub: 1 }), trim ?? 0x9a7a3a, arm.elbow); } part(loft([[1.24, .052, .058, 0, s * .227], [1.262, .054, .06, 0, s * .225]], { sub: 1 }), GOLD, arm.shoulder); });
    legs.forEach((l, i) => { const x = (i ? 1 : -1) * .095; part(loft([[.1, .056, .062, -.004, x], [.24, .07, .08, -.014, x], [.36, .08, .09, -.014, x], [.4, .07, .08, -.01, x]], { wave: shag(9, .06) }), pelt, l.knee, FUR); for (const y of [.17, .27, .34]) part(loft([[y - .007, .064 + (y - .17) * .12, .074 + (y - .17) * .12, -.01, x], [y + .007, .066 + (y - .17) * .12, .076 + (y - .17) * .12, -.01, x]], { sub: 1 }), HIDE, l.knee); });
    belt(1.03, GOLD); part(strand([[-.075, 1.46, front(.07, 1.46, 0) + .006], [-.04, 1.39, front(.04, 1.39, 0) + .012], [0, 1.365, front(0, 1.36, 0) + .014], [.04, 1.39, front(.04, 1.39, 0) + .012], [.075, 1.46, front(.07, 1.46, 0) + .006]], .005, .005, 10, 4), HIDE, torso); for (const x of [-.045, -.022, 0, .022, .045]) part(at(new THREE.ConeGeometry(.0075, .04, 4), x, 1.348 + Math.abs(x) * .5, front(x, 1.35, 0) + .014, Math.PI), 0xefe6cc, torso);
  } else if (wear === 'waistcoat') {
    dye(loft([[1.0, .158, .112], [1.08, .149, .105], [1.17, .163, .116], [1.27, .189, .134, .008], [1.35, .205, .13, .006], [1.42, .2, .108], [1.465, .15, .09, -.008]], { gap: y => .05 + .62 * smooth(y, 1.24, 1.46), square: .1 }), coat, spine, WOOL, 'body'); dye(loft([[.86, .192, .152, -.012], [1.03, .153, .111]], { gap: () => .22, wave: folds(8, 1.0, .86, .05) }), coat, skirt(.9, 1.0), WOOL, 'skirt');
    legs.forEach((l, i) => { const x = (i ? 1 : -1) * .095, h = look.hose; part(loft([[.44, .062, .068, -.002, x], [.5, .076, .082, .004, x], [.66, .09, .096, 0, x], [.84, .096, .104, -.006, x], [.95, .08, .09, -.008, x * .9]]), h, (px, y) => y > .7 ? [l.hip, hips, smooth(y, .82, .98)] : [l.knee, l.hip, smooth(y, .44, .57)], WOOL); part(loft([[.2, .053, .062, -.012, x], [.3, .066, .08, -.022, x], [.37, .066, .079, -.02, x], [.44, .058, .066, -.006, x]]), 0xcfc4a8, l.knee, LINEN); });
    for (let i = 0; i < 4; i++) gem(.012, 1.08 + i * .052, .0095, trim ?? GOLD, .016); if (!K.mantled) { part(loft([[1.468, .13, .098, -.004], [1.5, .094, .09, .0], [1.525, .07, .074, .002]], { gap: () => 0, wave: (a, y) => .06 * Math.sin(a * 6 + y * 80) }), accent, torso, WOOL); part(at(bead(.026, .02, .018), 0, 1.468, .098), tint(accent, .8), torso, WOOL); for (const s of [-1, 1]) part(strand([[0, 1.465, .1], [s * .03, 1.42, front(.03, 1.42) + .012], [s * .038, 1.375, front(.03, 1.38) + .014]], .015, .008, 4, 4), accent, torso, WOOL); }
    belt(1.03);
  } else if (wear === 'scholar') {
    robe(.07, 1.0, second); robe(.1, 1.06, coat, () => .46, .012); bell(coat, .74, 1.9);
    dye(loft([[1.02, .163, .12], [1.08, .152, .109], [1.17, .165, .12], [1.27, .191, .137, .008], [1.35, .207, .132, .006], [1.42, .202, .11], [1.47, .15, .092, -.008]], { gap: y => .46 - .05 * smooth(y, 1.1, 1.4), square: .1 }), coat, spine, WOOL, 'body'); part(loft([[1.02, .156, .113], [1.08, .144, .1], [1.17, .157, .112], [1.27, .182, .129, .008], [1.35, .198, .124, .006], [1.42, .196, .102], [1.47, .14, .082, -.008]], { square: .15 }), second, spine, WOOL);
    const stole = trim ?? accent; for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const y = k < 1 ? 1.45 : 1.45 - k * .085, a = .46, rx = y > 1.02 ? .16 + .045 * smooth(y, 1.1, 1.35) : .16 + (1.02 - y) * .1, x = s * rx * Math.sin(a) * 1.02, z = y > 1.02 ? front(Math.abs(x), y, 0) + .015 : .118 + (1.02 - y) * .125, seg = y - .044; part(at(box(.052, .09, .012), x, y - .02, z - .003, y > 1.02 ? -.02 : -.12, s * .3, 0), k % 3 === 1 ? tint(stole, .72) : stole, y > 1.02 ? spine : (px, py) => leg(px, py), WOOL); }
    if (!K.mantled) part(loft([[1.47, .145, .1, -.02], [1.52, .1, .098, -.022], [1.575, .1, .102, -.026]], { gap: y => .75 + (y - 1.47) * 3 }), stole, (x, y) => [torso, head, .2], WOOL);
    if (look.belt === 'usual') { part(loft([[1.0, .16, .117], [1.045, .152, .11]], { sub: 1, gap: () => 0 }), tint(second, .55), spine, WOOL); part(at(box(.07, .09, .035), .145, .93, .115, 0, .6), 0x5a2a22, hips, LEATHER); part(at(box(.06, .08, .03), .148, .93, .12, 0, .6), 0xe6dcc0, hips); }
  } else if (wear === 'surcoat') {
    const m = tint(steel, .78).getHex(); part(loft([[.54, .2, .162, -.012], [.75, .188, .15, -.012], [1.0, .155, .114]], { gap: () => .1, wave: folds(8, 1.0, .54, .04) }), m, skirt(.92, 1.0), MAIL);
    dye(loft([[.3, .236, .2, -.014], [.46, .226, .19, -.014], [.65, .211, .175, -.014], [.85, .188, .15, -.01], [1.03, .157, .114]], { gap: () => .13, wave: folds(8, 1.0, .3, .07) }), coat, leg, WOOL, 'skirt', dusk(.2, .6)); part(loft([[.298, .239, .203, -.014], [.33, .236, .2, -.014]], { gap: () => .13, wave: folds(8, 1.0, .3, .07), sub: 1 }), edge, leg);
    dye(loft([[1.02, .156, .113], [1.08, .149, .106], [1.17, .163, .117], [1.27, .189, .135, .008], [1.35, .203, .131, .006], [1.42, .19, .108], [1.462, .15, .09, -.008]], { square: .15, wave: creases }), coat, spine, WOOL, 'body');
    const c = look.pattern && look.pattern !== 'plain' ? accent : trim ?? (bright(coat) > .25 ? 0x8a2a22 : 0xe0d4b4); part(at(box(.034, .17, .01), 0, 1.265, front(0, 1.265, 0) + .02, -.03), c, torso); part(at(box(.13, .034, .01), 0, 1.295, front(0, 1.29, 0) + .019, -.03), c, torso); for (const [x, y] of [[-.065, 1.295], [.065, 1.295], [0, 1.185]]) part(at(box(x ? .012 : .058, x ? .058 : .012, .012), x, y, front(Math.abs(x), y, 0) + .014 + (x ? .008 : .006), 0), c, torso);
    arms.forEach((arm, i) => { const s = i ? 1 : -1; if (!plated) part(at(oval(.082, .05, .088), s * .218, 1.445, 0, 0, 0, -s * .38), steel, arm.shoulder, PLATE); part(loft([[.87, .038, .044, .011, s * .251], [1.0, .054, .057, .005, s * .245]]), WOOD, arm.elbow, LEATHER); }); legs.forEach((l, i) => { const x = (i ? 1 : -1) * .095; part(loft([[.44, .064, .07, .008, x], [.5, .073, .083, .016, x], [.56, .065, .071, .008, x]]), steel, l.knee, PLATE); });
    if (look.head !== 'up' && look.head !== 'helm') part(loft([[1.4, .23, .134, -.008], [1.47, .168, .106, -.008], [1.525, .094, .09, -.008], [1.55, .08, .082, -.006]], { gap: () => .01 }), m, torso, MAIL); belt(1.03, 0xb9964e);
  }
}
function rope(K) { const { part, hips, spine } = K, c = 0xcab888; for (const y of [1.022, 1.042]) part(loft([[y - .012, .167, .125, 0], [y, .172, .13, 0], [y + .012, .167, .125, 0]], { sub: 1, gap: () => 0, wave: (a, h) => .02 * Math.sin(a * 26) }), c, spine, ['straw', 10, 20]); part(at(oval(.022, .02, .016), -.045, 1.028, .13), tint(c, .85), hips); for (const [x, l] of [[-.055, .34], [-.03, .27]]) { part(strand([[-.045, 1.02, .134], [x, 1.02 - l * .5, .165], [x - .008, 1.02 - l, .2]], .009, .009, 6, 4), c, hips); part(at(oval(.014, .02, .014), x - .008, 1.02 - l, .2), tint(c, .8), hips); } }

// ----- Belts, gloves and cloaks, which go with any dress -----
function girdle(K) {
  const { look, part, spine, hips, second, trim, accent, WOOL, LEATHER } = K; if (look.belt === 'sash') { const c = trim ?? accent; part(loft([[.985, .168, .127], [1.03, .163, .121], [1.075, .157, .117]], { gap: () => 0, wave: (a, y) => .03 * Math.sin(y * 210 + a * 2) }), c, spine, WOOL); part(at(oval(.036, .03, .024), -.11, 1.03, .098), tint(c, .8), hips, WOOL); for (const [x, l] of [[-.135, .3], [-.1, .24]]) part(at(box(.045, l, .012), x, 1.02 - l / 2, .152, -.17, -.35, 0), tint(c, x < -.12 ? 1 : .85), (px, y) => [hips, K.legs[0].hip, .5 * smooth(1.0 - y, 0, .3)], WOOL); }
  else if (look.belt === 'wide') { part(loft([[.965, .17, .13], [1.03, .164, .123], [1.09, .159, .119]], { gap: () => 0, square: .12 }), HIDE, spine, LEATHER); for (const y of [.985, 1.068]) part(loft([[y - .006, .171 - (y - .97) * .08, .131 - (y - .97) * .08], [y + .006, .171 - (y - .97) * .08, .131 - (y - .97) * .08]], { sub: 1, gap: () => 0 }), trim ?? 0x8a6a3a, spine); part(at(box(.09, .085, .012), 0, 1.03, .13), GOLD, hips); part(at(box(.052, .048, .016), 0, 1.03, .132), HIDE, hips); }
  else if (look.belt === 'rope') rope(K);
}
function cloak(K) {
  const { look, part, cape, accent, trim, torso, mantled, front, mud, WOOL } = K, kind = look.cape ?? 'short', c = tint(accent, .86).getHex(), edge = trim ?? tint(accent, .5).getHex(), hang = fold => (x, y) => [cape[0], cape[1], 1 - smooth(y, .98 - fold, 1.26)];
  const sheet = (rings, gap, wave, seg, low, turn = 0) => { const g = loft(rings, { gap: () => gap, wave, seg }), h = loft([[low - .003, rings[0][1] + .003, rings[0][2] + .003, rings[0][3], rings[0][4]], [low + .035, rings[0][1] + .001, rings[0][2] + .002, rings[0][3] + .001, rings[0][4]]], { gap: () => gap, wave, seg, sub: 1 }); for (const q of [g, h]) if (turn) q.rotateY(turn); part(g, (x, y) => tint(c, .62 + .38 * smooth(y, low - .15, low + .5)), hang(.1), WOOL); if (kind !== 'torn') part(h, edge, hang(.1)); };
  if (kind === 'long' || kind === 'fur') sheet([[.16, .33, .1, -.17], [.5, .315, .1, -.155], [.9, .285, .095, -.13], [1.2, .25, .09, -.1], [1.42, .21, .078, -.07], [1.49, .125, .065, -.045]], 1.92, folds(8, 1.45, .16, .1), 26, .16);
  else if (kind === 'torn') sheet([[.24, .34, .1, -.17], [.6, .32, .1, -.15], [.9, .29, .095, -.13], [1.2, .255, .09, -.1], [1.42, .215, .08, -.073], [1.5, .13, .07, -.05]], 1.95, (a, y) => .06 * Math.sin(a * 9) * smooth(1.4 - y, 0, .6) + (y < .4 ? .2 * Math.sin(a * 23) : y < .55 ? .08 * Math.sin(a * 23) : 0), 30, .24);
  else if (kind === 'half') sheet([[.66, .285, .215, -.03, .03], [.9, .268, .185, -.03, .03], [1.15, .25, .145, -.025, .028], [1.35, .235, .12, -.02, .02], [1.45, .185, .1, -.015, .01], [1.49, .115, .08, -.012, 0]], 2.05, folds(8, 1.45, .66, .06), 20, .66, .78);
  else if (kind === 'short') part(loft([[.72, .3, .1, -.13, -.03], [.9, .28, .095, -.115, -.025], [1.1, .25, .09, -.1, -.015], [1.3, .222, .085, -.08], [1.45, .19, .07, -.05], [1.49, .12, .06, -.04]], { gap: () => 2.0, wave: folds(8, 1.45, .72, .1) }), mud(tint(accent, .86), .5, 1.0), (x, y) => [cape[0], cape[1], 1 - smooth(y, .98, 1.26)], WOOL);
  if (kind === 'fur') part(loft([[1.4, .262, .165, -.02], [1.44, .27, .175, -.02], [1.49, .2, .15, -.022], [1.53, .13, .125, -.024], [1.545, .095, .1, -.02]], { gap: y => .28 + 2.2 * smooth(1.46 - y, 0, .06) * .12, wave: (a, y) => .05 * Math.sin(a * 14 + Math.sin(y * 80) * 2) }), (x, y) => tint(blend(accent, 0x8a7862, .82), .85 + .3 * smooth(y, 1.4, 1.5)), torso, ['fur', 7, 9]);
  if (kind === 'fur' || !mantled) { const z = kind === 'fur' ? .04 : 0; part(strand([[-.12, 1.462, .055 + z * 1.6], [-.05, 1.435, front(.05, 1.43, 0) + .02 + z], [0, 1.428, front(0, 1.43, 0) + .022 + z], [.05, 1.435, front(.05, 1.43, 0) + .02 + z], [.12, 1.462, .055 + z * 1.6]], .008, .008, 10, 4), GOLD, torso); for (const s of [-1, 1]) part(at(oval(.02, .02, .012), s * .118, 1.462, .062 + z * 1.6), GOLD, torso); }
}
const HANDWEAR = { bare: null, gloves: 0x3a2618, gauntlets: 0x6f757e, wraps: 0xcfc3a4 };
function dressHands(K) {
  const { look, part, arms, armOf, steel, LEATHER, PLATE, LINEN } = K; arms.forEach((arm, i) => { const s = i ? 1 : -1;
    if (look.hands === 'gloves') part(loft([[.845, .036, .046, .013, s * .252], [.875, .045, .054, .01, s * .251], [.93, .054, .062, .008, s * .248]], { gap: () => .02 }), HIDE, arm.elbow, LEATHER);
    else if (look.hands === 'gauntlets') { part(loft([[.8, .025, .047, .016, s * .252], [.845, .036, .047, .013, s * .252]], { sub: 1, seg: 10, gap: () => 0 }), steel, arm.wrist, PLATE); part(loft([[.85, .038, .046, .012, s * .252], [.93, .053, .058, .008, s * .248], [1.0, .06, .064, .004, s * .245]], { gap: () => .01 }), steel, arm.elbow, PLATE); }
    else if (look.hands === 'wraps') for (let k = 0; k < 6; k++) { const y = .862 + k * .026; part(loft([[y - .009, .04 + k * .0022, .046 + k * .002, .011 - k * .001, s * (.251 - k * .001)], [y + .011, .042 + k * .0022, .048 + k * .002, .01 - k * .001, s * (.2505 - k * .001)]], { sub: 1 }), tint(0xd6cbae, k % 2 ? .82 : 1), arm.elbow, LINEN); }
  });
}

// ----- The face on the wanted poster: 60 by 80 squares, the paper is drawn already -----
function drawWanted(g, look) {
  const hex = c => '#' + new THREE.Color(c).getHexString(), px = (c, ...r) => { g.fillStyle = typeof c === 'string' ? c : hex(c); for (const [x, y, w, h] of r) g.fillRect(x, y, w, h); }, of = k => pick(look, k);
  const wear = of('outfit'), head = of('head'), cut = of('cut'), hair = of('hair'), skin = of('skin'), cloak = of('cloak'), beard = of('beard'), mark = of('mark'), trim = of('trim') ?? 0xc9a23c, steel = wear === 'knight' ? 0x4a4c57 : 0x8d959b, own = WEARS[wear]?.up, over = head === 'up' ? wear === 'guard' || own === 'helm' || own === 'coif' ? 'mail' : 'hood' : HATS[head] === 'all' ? head : null;
  px('#2b211b', [16, 23, 28, 30]);
  if (over) px(over === 'mail' || over === 'helm' ? steel : over === 'wolf' ? blend(cloak, 0x6e5a48, .78) : cloak, [20, 25, 20, 26], [18, 30, 24, 23]);
  else {
    if (cut === 'bald') px(skin, [20, 25, 20, 10], [18, 30, 24, 4]); else if (cut === 'mohawk') { px(skin, [21, 27, 18, 8]); px(hair, [27, 19, 6, 13]); } else if (cut === 'tonsure') { px(skin, [21, 25, 18, 5]); px(hair, [20, 29, 20, 4], [19, 31, 3, 8], [38, 31, 3, 8]); }
    else px(hair, [20, 25, 20, 10], [18, 30, 24, FLOATS[cut] === 'long' ? 20 : cut === 'bowl' ? 10 : 4]);
    if (cut === 'curls') px(hair, [17, 26, 3, 3], [22, 22, 4, 3], [28, 21, 5, 4], [35, 22, 4, 3], [40, 26, 3, 4], [16, 32, 3, 4], [41, 33, 3, 4]); if (cut === 'tousled') px(hair, [19, 21, 2, 5], [24, 20, 2, 5], [30, 19, 2, 6], [35, 21, 2, 4], [40, 24, 3, 2]);
    if (cut === 'topknot' || cut === 'hightail') px(hair, [27, 19, 6, 7]); if (cut === 'bun') px(hair, [41, 28, 5, 6]); if (cut === 'braids') px(hair, [18, 34, 3, 17], [39, 34, 3, 17]); if (cut === 'tail') px(hair, [40, 34, 3, 14]);
    px(cloak, [16, 49, 28, 4]);
  }
  px(skin, [23, 32, 14, 15]); if (cut === 'bowl' && !over) px(hair, [22, 31, 16, 3]);
  if (mark === 'woad') px('#24406e', [23, 32, 7, 15]); if (mark === 'bones') px('#e4dfcf', [23, 32, 14, 15]); if (mark === 'band') px('#24406e', [23, 36, 14, 4]);
  px('#1c1310', [25, 37, 4, 2], [31, 37, 4, 2], [25, 35, 4, 1], [31, 35, 4, 1], [27, 44, 7, 1]);
  if (['stubble', 'moustache', 'handlebar', 'goatee', 'chops'].includes(beard)) { if (beard === 'chops') px(hair, [23, 37, 2, 9], [35, 37, 2, 9]); else if (beard === 'stubble') { g.globalAlpha = .4; px(hair, [23, 43, 14, 4]); g.globalAlpha = 1; } else { px(hair, [26, 42, 9, 1], ...(beard === 'handlebar' ? [[24, 40, 2, 2], [35, 40, 2, 2]] : [])); if (beard === 'goatee') px(hair, [28, 45, 5, 4]); } }
  else if (beard) { px(hair, [23, 43, 14, 1], [24, 45, 12, 2 + (typeof beard === 'number' ? beard : 3)]); if (beard === 'braided' || beard === 'long') px(hair, beard === 'long' ? [25, 49, 10, 5] : [28, 49, 4, 5]); if (beard === 'forked') px(hair, [25, 49, 3, 4], [32, 49, 3, 4]); }
  if (mark === 'patch') px('#120e0c', [30, 36, 6, 4], [23, 34, 14, 1]); if (mark === 'scar') px('#7a1a18', [33, 33, 1, 9]); if (mark === 'claws') px('#7a1a18', [32, 40, 1, 5], [34, 40, 1, 5]); if (mark === 'stripes') px('#24406e', [23, 40, 4, 1], [33, 40, 4, 1]);
  px('rgba(60,25,10,.3)', [29, 38, 2, 4]);
  if (over === 'helm' || over === 'mail' && own === 'helm') { px(steel, [22, 30, 16, 19]); px('#120e0c', [23, 37, 14, 2]); px(trim, [29, 30, 2, 19]); } else if (over === 'mail') px(steel, wear === 'guard' ? [14, 28, 32, 2] : [22, 28, 16, 3]);
  const band = { cap: cloak, bandana: cloak, coif: 0xd9cfb6 }[head]; if (band != null) px(band, [19, 24, 22, 5], [18, 28, 24, 2]);
  if (['straw', 'feather', 'pilgrim', 'pointed'].includes(head)) { const c = head === 'straw' ? 0xcfae62 : cloak; px(c, [19, 24, 22, 5], [14, 28, 32, 2]); if (head === 'pointed') px(c, [22, 21, 14, 4], [26, 19, 7, 3]); if (head === 'feather') px('#efe8d6', [38, 20, 3, 6], [40, 18, 3, 4]); }
  if (head === 'fur') { px(cloak, [21, 21, 18, 6]); px(blend(cloak, 0x6e5a48, .78), [17, 25, 26, 6]); } if (head === 'horned') { px(0x8d959b, [20, 22, 20, 8]); px('#e6d9bc', [15, 20, 3, 6], [17, 24, 4, 3], [42, 20, 3, 6], [39, 24, 4, 3]); }
  if (head === 'circlet') px(GOLD, [20, 30, 20, 1]); if (head === 'crown') px(GOLD, [20, 27, 20, 4], [20, 24, 2, 3], [25, 24, 2, 3], [29, 23, 2, 4], [33, 24, 2, 3], [38, 24, 2, 3]); if (head === 'garland') px('#4f7a34', [19, 28, 22, 3]), px('#d8596a', [21, 28, 2, 2], [27, 28, 2, 2], [33, 28, 2, 2], [38, 28, 2, 2]);
  if (over === 'wolf') px(blend(cloak, 0x6e5a48, .78), [19, 20, 4, 6], [37, 20, 4, 6]); if (over === 'jester') { px(trim, [30, 25, 10, 7]); px(cloak, [14, 22, 6, 4]); px(trim, [40, 22, 6, 4]); }
}
