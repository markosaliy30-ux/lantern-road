// ---------- Stone, wood, iron and cloth: textures, and the bag every wall is built from ----------
const grit = aside(3, () => Float32Array.from({ length: 4096 }, rand));
const speck = (x, y, n) => {                           // smooth noise that repeats every n steps
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = ((xi % n) + n) % n, b = (a + 1) % n, c = (((yi % n) + n) % n) * 71 + n, d = ((((yi + 1) % n) + n) % n) * 71 + n;
  const p = grit[(a * 13 + c) & 4095], q = grit[(b * 13 + c) & 4095], r = grit[(a * 13 + d) & 4095], s = grit[(b * 13 + d) & 4095];
  return p + (q - p) * sx + (r - p + (p - q - r + s) * sx) * sy;
};
// The same clouds are asked for again and again by the big pictures: worked out once per picture point and kept while the pictures are made.
const CLOUDS = 512, cloudStore = new Map(); let storing = true;
function cloudField(n, oct) {
  const S = CLOUDS, out = new Float32Array(S * S), x0 = new Int32Array(S), x1 = new Int32Array(S), sx = new Float32Array(S); let k = .5, t = 0;
  for (let o = 0; o < oct; o++, n *= 2, k *= .5) {
    t += k; for (let x = 0; x < S; x++) { const X = x / S * n, i = Math.floor(X), f = X - i; x0[x] = i % n * 13; x1[x] = (i + 1) % n * 13; sx[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < S; y++) { const Y = y / S * n, j = Math.floor(Y), f = Y - j, sy = f * f * (3 - 2 * f), c = j % n * 71 + n, d = (j + 1) % n * 71 + n, row = y * S; for (let x = 0; x < S; x++) { const p = grit[(x0[x] + c) & 4095], q = grit[(x1[x] + c) & 4095], r = grit[(x0[x] + d) & 4095], s = grit[(x1[x] + d) & 4095]; out[row + x] += (p + (q - p) * sx[x] + (r - p + (p - q - r + s) * sx[x]) * sy) * k; } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= t; return out;
}
const cloud = (u, v, n, oct) => { if (storing && Number.isInteger(n)) { const key = n * 16 + oct; let f = cloudStore.get(key); if (!f) cloudStore.set(key, f = cloudField(n, oct)); return f[(Math.round(v * CLOUDS) & 511) * CLOUDS + (Math.round(u * CLOUDS) & 511)]; } return freshCloud(u, v, n, oct); };
const freshCloud = (u, v, n, oct) => { let s = 0, k = .5, t = 0; for (let i = 0; i < oct; i++) { s += speck(u * n, v * n, n) * k; t += k; k *= .5; n *= 2; } return s / t; };
const vein = (u, v, n, w) => { const d = Math.abs(cloud(u, v, n, 3) - .5) / w; return d < 1 ? (1 - d) * smooth(cloud(u + .5, v + .3, 5, 1), .42, .66) : 0; };      // thin wandering cracks that die out
// A tile made of a height for every point (gives the light its relief) and a colour (0..255).
function relief(size, height, colour, bump) {
  const h = new Float32Array(size * size), map = document.createElement('canvas'), nor = document.createElement('canvas'); map.width = map.height = nor.width = nor.height = size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const mg = map.getContext('2d'), ng = nor.getContext('2d'), mi = mg.createImageData(size, size), ni = ng.createImageData(size, size), m = size - 1, k = bump * size / 512;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, o = i * 4, c = colour(h[i], x / size, y / size), dx = (h[y * size + ((x - 1) & m)] - h[y * size + ((x + 1) & m)]) * k, dy = (h[((y + 1) & m) * size + x] - h[((y - 1) & m) * size + x]) * k, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
    mi.data[o] = c[0]; mi.data[o + 1] = c[1]; mi.data[o + 2] = c[2]; mi.data[o + 3] = 255;
    ni.data[o] = dx * l + 127.5; ni.data[o + 1] = dy * l + 127.5; ni.data[o + 2] = l + 127.5; ni.data[o + 3] = 255;
  }
  mg.putImageData(mi, 0, 0); ng.putImageData(ni, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(map, true), normalMap: tex(nor) };
}
const grey = (v, r = 1, g = 1, b = 1) => [v * r, v * g, v * b];
const SKIN = {
  // hewn cave rock: strata, pits and cracks
  rock: relief(512, (u, v) => cloud(u, v, 5, 5) * .75 + cloud(u, v * 1 + .3, 32, 2) * .28 - vein(u + .2, v, 4, .03) * .16, (h, u, v) => grey(112 + h * 165 - vein(u + .2, v, 4, .03) * 26, 1, .98, .95), 13),
  // dressed stone: tooled surface, chips and stains
  stone: relief(512, (u, v) => { const chip = Math.max(0, cloud(u, v, 9, 3) - .62); return .5 + cloud(u, v, 40, 2) * .16 - chip * 1.6 - vein(u, v + .4, 3, .012) * .12; },
    (h, u, v) => { const s = cloud(u + .5, v, 4, 4); return grey(120 + h * 110 + (s - .5) * 90 - vein(u, v + .4, 3, .012) * 34, 1, .985, .95); }, 12),
  // courses of cut stone, 4 m to a tile
  mason: (() => {
    const rows = 6, joint = (u, v) => { const y = v * rows, r = Math.floor(y), n = 3, x = u * n + (r % 2) * .5 + speck(r * 3.3, 1, 32) * .3, f = x - Math.floor(x), g = y - r, dx = Math.min(f, 1 - f) / n, dy = Math.min(g, 1 - g) / rows, id = grit[((Math.floor(x) % n) * 57 + r * 131) & 4095]; return [Math.min(dx, dy) + (cloud(u, v, 30, 2) - .5) * .007, id]; };
    return relief(512, (u, v) => { const [d, id] = joint(u, v); return smooth(d, .004, .014) * (.42 + id * .12) + cloud(u, v, 22, 3) * .22 - Math.max(0, cloud(u, v, 9, 3) - .63) * 1.2; },
      (h, u, v) => { const [d, id] = joint(u, v), s = cloud(u, v, 3, 4); return grey((96 + id * 60 + (s - .5) * 110 + h * 55) * (.42 + .58 * smooth(d, .002, .012)), 1, .98, .94); }, 13);
  })(),
  // vault webs: sunk square coffers with a faded blue ground, a worn gold rosette in each
  coffer: relief(512, (u, v) => { const n = 4, x = Math.abs((u * n) % 1 - .5) * 2, y = Math.abs((v * n) % 1 - .5) * 2, m = Math.max(x, y), r = Math.hypot(x, y); return smooth(m, .62, .68) * .4 + smooth(m, .8, .86) * .35 + (r < .34 ? .25 + .14 * Math.cos(Math.atan2(y, x) * 8) * smooth(r, .08, .2) : 0) + cloud(u, v, 20, 3) * .16 - vein(u, v, 3, .014) * .4; },
    (h, u, v) => { const n = 4, x = Math.abs((u * n) % 1 - .5) * 2, y = Math.abs((v * n) % 1 - .5) * 2, m = Math.max(x, y), r = Math.hypot(x, y), worn = smooth(cloud(u + .3, v, 4, 5), .38, .6), s = 95 + cloud(u, v, 5, 4) * 90, k = vein(u, v, 3, .014) * 60;
      const c = r < .34 ? [178, 138, 66] : m < .64 ? [44, 66, 112] : m < .82 ? [128, 52, 40] : [s, s * .98, s * .92]; return c.map((q, i) => q + (s * [1, .97, .9][i] - q) * worn * .8 - k); }, 12),
  wood: relief(256, (u, v) => { const g = u * 14 + (cloud(u, v, 3, 3) - .5) * 2.4; return .5 + .3 * Math.sin(g * TURN) * .5 + freshCloud(u, v * .06, 60, 2) * .5 - vein(u * 2, v * .25, 8, .05) * .5; }, (h, u, v) => grey(78 + h * 150 + cloud(u, v, 4, 3) * 40, 1, .93, .83), 7),
  iron: relief(256, (u, v) => cloud(u, v, 14, 4) * .5 - Math.max(0, cloud(u, v, 8, 3) - .55) * 1.4, (h, u, v) => { const rust = .6 * smooth(cloud(u + .4, v, 6, 4), .46, .7); return [96 + h * 80 + rust * 22, 96 + h * 80 - rust * 22, 99 + h * 80 - rust * 46]; }, 4),
  leather: relief(256, (u, v) => cloud(u, v, 26, 3) * .6 - vein(u, v, 9, .05) * .35, (h, u, v) => grey(120 + h * 130 + (cloud(u, v, 3, 3) - .5) * 90), 7)
};
const mat = (skin, more = {}) => new THREE.MeshLambertMaterial({ ...SKIN[skin], vertexColors: true, ...more });
const MAT = {
  rock: mat('rock'), stone: mat('stone'), mason: mat('mason'), coffer: mat('coffer', { emissive: 0x3a4458, emissiveMap: SKIN.coffer.map, emissiveIntensity: .16 }), wood: mat('wood'), leather: mat('leather'),
  wet: new THREE.MeshPhongMaterial({ ...SKIN.rock, vertexColors: true, shininess: 24, specular: 0x3a3c42 }), flag: new THREE.MeshPhongMaterial({ ...SKIN.stone, normalScale: new THREE.Vector2(.65, .65), vertexColors: true, shininess: 26, specular: 0x33363c }), cloth: mat('leather', { side: THREE.DoubleSide }), bone: mat('stone'),
  iron: new THREE.MeshPhongMaterial({ ...SKIN.iron, vertexColors: true, shininess: 38, specular: 0x3c3c42 })
};
const shadeOf = new THREE.Color();
const mix3 = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
// A bag of loose triangles that becomes one mesh. uv: straight on to each face, `tile` metres to one picture.
class Bag {
  constructor(tile = 2, tone = null) { this.count = 0; this.room = 1536; this.d = new Float32Array(this.room * 11); this.tile = tile; this.tone = tone; }
  vert(x, y, z, nx, ny, nz, c, u, v) {
    if (this.count === this.room) { const d = new Float32Array((this.room *= 2) * 11); d.set(this.d); this.d = d; } if (this.tone) { shadeOf.copy(c); this.tone(shadeOf, x, y, z, nx, ny, nz); c = shadeOf; }
    const d = this.d; let i = this.count++ * 11; d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = nx; d[i++] = ny; d[i++] = nz; d[i++] = c.r; d[i++] = c.g; d[i++] = c.b; d[i++] = u; d[i] = v;
  }
  // flat triangle; `from` are the points that decide the picture's place (block before it was tilted)
  tri(a, b, c, col, from = null, ou = 0, ov = 0) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const q = from || [a, b, c]; let mx = nx, my = ny, mz = nz;
    if (from) { const [f, g, h] = from, ax = g[0] - f[0], ay = g[1] - f[1], az = g[2] - f[2], bx = h[0] - f[0], by = h[1] - f[1], bz = h[2] - f[2]; mx = ay * bz - az * by; my = az * bx - ax * bz; mz = ax * by - ay * bx; }
    mx = Math.abs(mx); my = Math.abs(my); mz = Math.abs(mz); const U = mx > my && mx > mz ? 2 : 0, W = my >= mx && my >= mz ? 2 : 1, k = 1 / this.tile, pts = [a, b, c];
    for (let i = 0; i < 3; i++) this.vert(pts[i][0], pts[i][1], pts[i][2], nx, ny, nz, Array.isArray(col) ? col[i] : col, q[i][U] * k + ou, q[i][W] * k + ov);
  }
  quad(a, b, c, d, col, from = null, ou = 0, ov = 0) {
    const m = Array.isArray(col); this.tri(a, b, c, m ? [col[0], col[1], col[2]] : col, from && [from[0], from[1], from[2]], ou, ov); this.tri(a, c, d, m ? [col[0], col[2], col[3]] : col, from && [from[0], from[2], from[3]], ou, ov);
  }
  // A block with worn edges. m: where; sizes; cut: how much the edges are worn; skip: faces nobody sees ('-x','+y'...)
  block(m, sx, sy, sz, col, cut = .03, rough = 0, skip = '') {
    if (typeof col === 'number') col = new THREE.Color(col); if (this.slim && sx + sy + sz - Math.max(sx, sy, sz) - Math.min(sx, sy, sz) < this.slim) cut = 0;      // slim: thin sticks need no worn edges
    const e = m.elements, at = p => [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]];
    const H = [sx / 2, sy / 2, sz / 2], ou = rand(), ov = rand(), v = [], w = [];      // three points per corner: one on each face
    for (let i = 0; i < 8; i++) {
      const s = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], j = [0, 1, 2].map(k => (rand() - .5) * rough * Math.min(1, H[k] * 4)), worn = cut * (rand() < .16 ? 1.5 + rand() * 1.8 : .7 + rand() * .6);
      for (let a = 0; a < 3; a++) { const p = [0, 1, 2].map(k => s[k] * (H[k] - (k === a ? 0 : Math.min(worn, H[k] * .7))) + j[k]); v.push(p); w.push(at(p)); }
    }
    const lit = mix3(col, 0xffffff, .09).multiplyScalar(1.12), Q = (a, b, c, d, cc) => { this.quad(w[a], w[b], w[c], w[d], cc, [v[a], v[b], v[c], v[d]], ou, ov); };
    const id = (i, a) => i * 3 + a, F = [[0, [1, 3, 7, 5], [0, 4, 6, 2]], [1, [2, 6, 7, 3], [0, 1, 5, 4]], [2, [4, 5, 7, 6], [0, 2, 3, 1]]], face = ['x', 'y', 'z'];
    for (const [a, plus, minus] of F) { if (!skip.includes('+' + face[a])) Q(...plus.map(i => id(i, a)), col); if (!skip.includes('-' + face[a])) Q(...minus.map(i => id(i, a)), col); }
    if (cut <= 0) return;
    const centre = [e[12], e[13], e[14]], out = (a, b, c) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2]; return (y1 * z2 - z1 * y2) * (a[0] - centre[0]) + (z1 * x2 - x1 * z2) * (a[1] - centre[1]) + (x1 * y2 - y1 * x2) * (a[2] - centre[2]) > 0; };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3;      // the edges that run along axis a
      for (let k = 0; k < 4; k++) { const i = (k & 1 ? 1 << b : 0) | (k & 2 ? 1 << c : 0), j = i | 1 << a, sb = (k & 1 ? '+' : '-') + face[b], sc = (k & 2 ? '+' : '-') + face[c]; if (skip.includes(sb) || skip.includes(sc)) continue;
        const q = [id(i, b), id(j, b), id(j, c), id(i, c)]; out(w[q[0]], w[q[1]], w[q[2]]) ? Q(...q, lit) : Q(q[3], q[2], q[1], q[0], lit); } }
    if (!skip) for (let i = 0; i < 8; i++) { const q = [id(i, 0), id(i, 1), id(i, 2)]; if (!out(w[q[0]], w[q[1]], w[q[2]])) q.reverse(); this.tri(w[q[0]], w[q[1]], w[q[2]], lit, q.map(k => v[k]), ou, ov); }
  }
  // Any three.js shape. col: colour or (x, y, z) => colour, in the shape's own measures. flat: hard facets.
  add(geo, m = null, col = 0xffffff, { flat = false, uv = 'box', tile = this.tile } = {}) {
    const X = geo.index?.array, P = geo.attributes.position.array, N = geo.attributes.normal?.array, T = geo.attributes.uv?.array, total = X ? X.length : P.length / 3, fn = typeof col === 'function' ? col : null, base = fn ? null : new THREE.Color(col), ou = rand(), ov = rand();
    const e = m?.elements, nm = m && new THREE.Matrix3().getNormalMatrix(m).elements, flip = m && m.determinant() < 0, at = new Float64Array(9), cs = [base, base, base];
    for (let i = 0; i < total; i += 3) {
      const a = X ? X[i] : i, s = X ? X[i + 1] : i + 1, t = X ? X[i + 2] : i + 2, id = flip ? [a, t, s] : [a, s, t];
      for (let k = 0, q = 0; k < 3; k++) { const j = id[k] * 3, x = P[j], y = P[j + 1], z = P[j + 2]; if (fn) cs[k] = new THREE.Color(fn(x, y, z)); if (e) { const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); at[q++] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; at[q++] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; at[q++] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; } else { at[q++] = x; at[q++] = y; at[q++] = z; } }
      if (flat) { this.tri([at[0], at[1], at[2]], [at[3], at[4], at[5]], [at[6], at[7], at[8]], [cs[0], cs[1], cs[2]], id.map(j => [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]), ou, ov); continue; }
      const mx = Math.abs(N[a * 3] + N[s * 3] + N[t * 3]), my = Math.abs(N[a * 3 + 1] + N[s * 3 + 1] + N[t * 3 + 1]), mz = Math.abs(N[a * 3 + 2] + N[s * 3 + 2] + N[t * 3 + 2]), U = mx > my && mx > mz ? 2 : 0, W = my >= mx && my >= mz ? 2 : 1;
      for (let k = 0; k < 3; k++) { const j = id[k] * 3; let x = N[j], y = N[j + 1], z = N[j + 2]; if (nm) { const p = nm[0] * x + nm[3] * y + nm[6] * z, q = nm[1] * x + nm[4] * y + nm[7] * z, r = nm[2] * x + nm[5] * y + nm[8] * z, l = 1 / (Math.sqrt(p * p + q * q + r * r) || 1); x = p * l; y = q * l; z = r * l; } this.vert(at[k * 3], at[k * 3 + 1], at[k * 3 + 2], x, y, z, cs[k], uv === 'own' ? T[id[k] * 2] : P[j + U] / tile + ou, uv === 'own' ? T[id[k] * 2 + 1] : P[j + W] / tile + ov); }
    }
  }
  geometry() { const g = new THREE.BufferGeometry(), n = this.count, d = this.d; for (const [k, o, s] of [['position', 0, 3], ['normal', 3, 3], ['color', 6, 3], ['uv', 9, 2]]) { const a = new Float32Array(n * s); for (let i = 0, j = o, q = 0; i < n; i++, j += 11) { a[q++] = d[j]; a[q++] = d[j + 1]; if (s === 3) a[q++] = d[j + 2]; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); } return g; }
  mesh(material, parent = scene, { cast = false, receive = true } = {}) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false; parent.add(m); this.d = null; return m; }
}
// Hewn rock: a sheet of blocks that stand out by different amounts, edges broken off. at(i, j) => [x, y, z, inward x, y, z] for grid places.
function rockSheet(bag, nu, nv, at, depth, colour, { edge = .13, wild = .12 } = {}) {
  const C = [], D = [], put = (i, j, d, k) => { const p = at(i, j); return [p[0] + p[3] * d + k * (rand() - .5), p[1] + p[4] * d + k * (rand() - .5), p[2] + p[5] * d + k * (rand() - .5)]; };
  for (let i = 0; i < nu; i++) { C.push([]); D.push([]); for (let j = 0; j < nv; j++) { const d = depth(i, j), e = () => edge * (.6 + rand() * .9), w = wild * (d.still ? .2 : 1), k = +d.d; D[i].push(colour(i, j, k)); C[i].push([put(i + e(), j + e(), k, w), put(i + 1 - e(), j + e(), k, w), put(i + 1 - e(), j + 1 - e(), k, w), put(i + e(), j + 1 - e(), k, w)]); } }
  let turn = 0; const q = (a, b, c, d, col) => turn > 0 ? bag.quad(a, b, c, d, col) : bag.quad(d, c, b, a, col);
  { const [a, b, c] = C[0][0], p = at(.5, .5), u = [0, 1, 2].map(k => b[k] - a[k]), w = [0, 1, 2].map(k => c[k] - a[k]); turn = (u[1] * w[2] - u[2] * w[1]) * p[3] + (u[2] * w[0] - u[0] * w[2]) * p[4] + (u[0] * w[1] - u[1] * w[0]) * p[5]; }
  const dim = c => c.clone().multiplyScalar(.7);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = C[i][j], ca = D[i][j]; q(a[0], a[1], a[2], a[3], ca);
    const r = i + 1 < nu && C[i + 1][j], t = j + 1 < nv && C[i][j + 1];
    if (r) { const cr = dim(D[i + 1][j]), c0 = dim(ca); q(a[1], r[0], r[3], a[2], [c0, cr, cr, c0]); } if (t) { const ct = dim(D[i][j + 1]), c0 = dim(ca); q(a[3], a[2], t[1], t[0], [c0, c0, ct, ct]); }
    if (r && t) { const x = C[i + 1][j + 1]; q(a[2], r[3], x[0], t[1], dim(dim(ca))); }
  }
}
// A moulding pulled along a line of points. shape: [across, out] pairs; frames: { p, side, up }.
function sweep(bag, frames, shape, col, closed = false) {
  const ring = f => shape.map(([s, u]) => [f.p.x + f.side.x * s + f.up.x * u, f.p.y + f.side.y * s + f.up.y * u, f.p.z + f.side.z * s + f.up.z * u]); let last = ring(frames[0]), run = 0;
  for (let i = 1; i < frames.length; i++) { const now = ring(frames[i]), step = frames[i].p.distanceTo(frames[i - 1].p); let across = 0;
    for (let k = 0; k < shape.length - (closed ? 0 : 1); k++) { const l = (k + 1) % shape.length, w = Math.hypot(shape[l][0] - shape[k][0], shape[l][1] - shape[k][1]); bag.quad(last[k], now[k], now[l], last[l], col, [[across, run, 0], [across, run + step, 0], [across + w, run + step, 0], [across + w, run, 0]]); across += w; }
    last = now; run += step; }
}
const turned = (points, n = 16) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
const COL = { cave: new THREE.Color(0x6b6660), stone: new THREE.Color(0x9a9488), old: new THREE.Color(0x7d776c), marble: new THREE.Color(0xcfc8ba), oak: new THREE.Color(0x6d5138), iron: new THREE.Color(0x55555c), steel: new THREE.Color(0x9a9aa2), gold: new THREE.Color(0xb08a3c), bone: new THREE.Color(0xc4b591), blood: new THREE.Color(0x3a0b08) };
