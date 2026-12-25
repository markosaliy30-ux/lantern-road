// ---------- Oakhaven, the walled city ----------
// Four files: a) the plan and the tools, b) houses, c) the great buildings, d) streets, goods, lamps and people.
// Places in these files are measured from the middle of the city: u to the east, v to the south.
// The city is cut into squares of 34 m. Each has its true shape (one draw for each material) and a far shape: a few painted boxes.
// All far shapes lie in one long list, so that from outside the whole city is one draw (and one more for the cathedral, which nothing can destroy).
const OAK = {
  x: 500, z: -130, walk: 5.2, thick: 2.8, cell: 34, gate: 2.2,      // walk: how high one walks on the wall; gate: half the width of a gateway
  // The outer face of the wall, all the way round. After a corner marked with a name comes that gate.
  corners: [[-80, -2, 'a'], [-76, -28, 'roof'], [-59, -55], [-36, -73, 'roof'], [-12, -80, 'north'], [2, -80, 'b'], [29, -76], [55, -60, 'roof'], [73, -37], [80, -12, 'east'], [80, 2, 'a'], [76, 28, 'roof'], [59, 55], [36, 73, 'roof'], [12, 80, 'south'], [-2, 80, 'a'], [-29, 76], [-55, 60, 'roof'], [-73, 37], [-80, 12, 'west']],
  stairs: [[0, 7], [5, 9], [11, 12], [16, 8]],          // [side of the wall, metres along it where the steps begin]
  stairLong: 8, stairWide: 1.5
};
const oakSides = OAK.corners.map(([u, v, mark], i) => { const [a, b] = OAK.corners[(i + 1) % OAK.corners.length], long = Math.hypot(a - u, b - v), s = (a - u) / long, t = (b - v) / long; return { u, v, s, t, n: -t, m: s, long, gate: /north|east|south|west/.test(mark) ? mark : null, tower: mark !== 'a' && mark !== 'b' && !/north|east|south|west/.test(mark || '') ? mark || 'open' : null }; });
// [n, m] points into the city. A tower stands at the start of a side, its middle on the middle of the wall.
oakSides.forEach((e, i) => { const p = oakSides[(i + oakSides.length - 1) % oakSides.length], a = e.n + p.n, b = e.m + p.m, l = Math.hypot(a, b), k = OAK.thick / 2 / ((a * e.n + b * e.m) / l); e.tu = e.u + a / l * k; e.tv = e.v + b / l * k; });
const oakLamps = [], oakSmall = [];                    // [x, y, z, size, in a room, flame only, over a street]; ground, flames and smoke

// ----- Tools: boxes, tiles, arches and rounds, written straight into long lists. About ten times quicker than KIT, with no hidden faces. -----
const O = (() => {
  const squares = new Map(), dyes = new Map(); let here = null, name = '', tag = 0, F = [0, 0, 0, 1, 0];      // the frame: x, z, sin, cos, y
  const dye = (hex, k = 1) => { let c = dyes.get(hex); if (!c) { const t = new THREE.Color(hex); dyes.set(hex, c = [t.r, t.g, t.b]); } return k === 1 ? c : [c[0] * k, c[1] * k, c[2] * k]; };
  const into = m => { let b = here.get(m); if (!b) here.set(m, b = { n: 0, size: 1536, a: new Float32Array(1536 * 12) }); return b; };
  const at = (u, v, turn = 0, y = 0, keep = null) => { F = [OAK.x + u, OAK.z + v, Math.sin(turn), Math.cos(turn), y]; const id = keep || Math.floor((u + 85) / OAK.cell) + ',' + Math.floor((v + 85) / OAK.cell); if (id !== name) { name = id; here = squares.get(id); if (!here) squares.set(id, here = new Map()); } };
  const pt = (x, y, z) => [F[0] + x * F[3] + z * F[2], F[4] + y, F[1] - x * F[2] + z * F[3]];
  const vert = (b, p, nx, ny, nz, u, v, c, lit) => {
    if (b.n === b.size) { const a = new Float32Array(b.size * 24); a.set(b.a); b.a = a; b.size *= 2; }
    const i = b.n++ * 12, a = b.a, k = lit ? 1 : p[1] < 1.1 ? .72 + .28 * smooth(p[1], 0, 1.1) : 1;
    a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; a[i + 3] = nx; a[i + 4] = ny; a[i + 5] = nz; a[i + 6] = u; a[i + 7] = v; a[i + 8] = c[0] * k; a[i + 9] = c[1] * k; a[i + 10] = c[2] * k; a[i + 11] = tag;
  };
  const bright = m => m === 'glass' || m === 'stain';
  // Any flat piece, its corners [x, y, z] in the frame, counter-clockwise from the front. uv: a list of pairs.
  const poly = (m, pts, uv, color = 0xffffff, both = false) => {
    const b = into(m), c = typeof color === 'number' ? dye(color) : color, P = pts.map(p => pt(...p)), [A, B, C] = P, lit = bright(m);
    let nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let i = 1; i < P.length - 1; i++) for (const k of [0, i, i + 1]) vert(b, P[k], nx, ny, nz, uv[k][0], uv[k][1], c, lit);
    if (both) for (let i = 1; i < P.length - 1; i++) for (const k of [0, i + 1, i]) vert(b, P[k], -nx, -ny, -nz, uv[k][0], uv[k][1], c, lit);
  };
  const quad = (m, a, b, c, d, w, h, color, both) => poly(m, [a, b, c, d], [[0, 0], [w, 0], [w, h], [0, h]], color, both);
  const SIDES = { r: [5, 4, 6, 7], l: [0, 1, 3, 2], t: [3, 7, 6, 2], d: [0, 4, 5, 1], f: [1, 5, 7, 3], b: [4, 0, 2, 6] };      // corners: 4·(right) + 2·(up) + 1·(front)
  const scale = { stone: .55 };
  // A box. skip: letters of the faces nobody sees (r l t d f b). Turned about x, then z, then y.
  const box = (m, w, h, d, x, y, z, color = 0xffffff, skip = '', rz = 0, rx = 0, ry = 0) => {
    const b = into(m), c = typeof color === 'number' ? dye(color) : color, sz = Math.sin(rz), cz = Math.cos(rz), sx = Math.sin(rx), cx = Math.cos(rx), sy = Math.sin(ry), cy = Math.cos(ry), P = [], lit = bright(m), k = scale[m] || 1;
    for (let i = 0; i < 8; i++) { const X = i & 4 ? w / 2 : -w / 2, Y0 = i & 2 ? h / 2 : -h / 2, Z0 = i & 1 ? d / 2 : -d / 2, Y = Y0 * cx - Z0 * sx, Z1 = Y0 * sx + Z0 * cx, X1 = X * cz - Y * sz, Y1 = X * sz + Y * cz; P.push(pt(x + X1 * cy + Z1 * sy, y + Y1, z - X1 * sy + Z1 * cy)); }
    for (const f of 'rltdfb') {
      if (skip.includes(f)) continue; const [i0, i1, i2, i3] = SIDES[f], A = P[i0], B = P[i1], D = P[i3];
      let nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let U = (f === 'r' || f === 'l' ? d : w) * k, W = (f === 't' || f === 'd' ? d : h) * k; const turned = m === 'wood' && U > W * 1.5, s = turned ? 0 : x * k, t = turned ? 0 : y * k;
      if (m === 'glass' || m === 'stain') { U = W = 1; }
      const uv = turned ? [[0, 0], [0, U], [W, U], [W, 0]] : [[s, t], [s + U, t], [s + U, t + W], [s, t + W]];
      for (const q of [0, 1, 2, 0, 2, 3]) vert(b, P[[i0, i1, i2, i3][q]], nx, ny, nz, lit ? [0, 1, 1, 0][q] : uv[q][0], lit ? [0, 0, 1, 1][q] : uv[q][1], c, lit);
    }
  };
  // A round: r0 at the foot, r1 at the top; `from` and `to` in turns, for half rounds.
  const cyl = (m, r0, r1, h, x, y, z, n = 10, color = 0xffffff, top = false, flat = false, from = 0, to = 1) => {
    const b = into(m), c = typeof color === 'number' ? dye(color) : color, k = scale[m] || 1, lit = bright(m), lean = (r0 - r1) / Math.max(h, .01), L = Math.hypot(1, lean);
    for (let i = 0; i < n; i++) {
      const a = (from + (to - from) * i / n) * TURN, e = (from + (to - from) * (i + 1) / n) * TURN, q = (a + e) / 2, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e);
      const A = pt(x + sa * r0, y, z + ca * r0), B = pt(x + se * r0, y, z + ce * r0), C = pt(x + se * r1, y + h, z + ce * r1), D = pt(x + sa * r1, y + h, z + ca * r1), N = g => { const s = Math.sin(g) / L, t = Math.cos(g) / L; return [s * F[3] + t * F[2], lean / L, -s * F[2] + t * F[3]]; };
      const n0 = N(flat ? q : a), n1 = N(flat ? q : e), w = TURN * Math.max(r0, r1) * k * (to - from) / n, u0 = i * w, u1 = u0 + w, v0 = y * k, v1 = (y + Math.hypot(h, r0 - r1)) * k;
      vert(b, A, ...n0, u0, v0, c, lit); vert(b, B, ...n1, u1, v0, c, lit); vert(b, C, ...n1, u1, v1, c, lit);
      if (r1 > .001) { vert(b, A, ...n0, u0, v0, c, lit); vert(b, C, ...n1, u1, v1, c, lit); vert(b, D, ...n0, u0, v1, c, lit); }
      if (top) { const T = pt(x, y + h, z); vert(b, T, 0, 1, 0, 0, 0, c, lit); vert(b, D, 0, 1, 0, sa * r1 * k, ca * r1 * k, c, lit); vert(b, C, 0, 1, 0, se * r1 * k, ce * r1 * k, c, lit); }
    }
  };
  const beam = (m, a, b, r, color) => {                // a thin square bar from one place to another
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); box(m, r, r, l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, color, '', 0, -Math.asin(dy / l), Math.atan2(dx, dz));
  };
  // A piece of wall from x0 to x1 with an arch through it, standing at z (its middle). The opening is 2a wide around x; `pointed` or round.
  const arch = (m, x0, x1, top, x, a, spring, z, thick, color, { pointed = true, n = 5, k = 1, inner = color, legs = true, back = true } = {}) => {
    const pts = []; for (let i = -n; i <= n; i++) { const e = i / n * a; pts.push([x + e, spring + k * (pointed ? Math.sqrt(4 * a * a - (a + Math.abs(e)) ** 2) : Math.sqrt(Math.max(0, a * a - e * e)))]); }
    const s = scale[m] || 1, sheet = (A, B, C, D) => { const f = p => [p[0] * s, p[1] * s]; for (const e of back ? [1, -1] : [1]) { const zz = z + e * thick / 2, q = [A, B, C, D].map(p => [p[0], p[1], zz]); poly(m, e > 0 ? q : q.reverse(), e > 0 ? [A, B, C, D].map(f) : [D, C, B, A].map(f), color); } };
    if (legs) { sheet([x0, 0], [x - a, 0], [x - a, top], [x0, top]); sheet([x + a, 0], [x1, 0], [x1, top], [x + a, top]); for (const e of [-1, 1]) if (spring > 0) { const X = x + e * a, q = [[X, 0, z + e * thick / 2], [X, 0, z - e * thick / 2], [X, spring, z - e * thick / 2], [X, spring, z + e * thick / 2]]; quad(m, ...(e > 0 ? [q[1], q[0], q[3], q[2]] : q), thick * s, spring * s, inner); } }
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1]; sheet(A, B, [B[0], top], [A[0], top]); quad(m, [A[0], A[1], z - thick / 2], [B[0], B[1], z - thick / 2], [B[0], B[1], z + thick / 2], [A[0], A[1], z + thick / 2], .5, thick * s, inner); }
  };
  // A sloping roof in courses: from the eave line a-b up to the ridge line d-c (as seen from outside, counter-clockwise).
  const slope = (m, a, b, c, d, rows, color, wob = .1, thick = .09, size = .45) => {
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], w0 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * size;
    const base = typeof color === 'number' ? dye(color) : color, A = pt(...a), B = pt(...b), D = pt(...d); let nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const lx = nx * F[3] - nz * F[2], lz = nx * F[2] + nz * F[3], out = (p, k) => [p[0] + lx * k, p[1] + ny * k, p[2] + lz * k];
    for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = Math.min(1, (i + 1.12) / rows), k = between(1 - wob, 1 + wob * .6), c2 = [base[0] * k, base[1] * k * between(.97, 1.03), base[2] * k], p = out(mix(a, d, t0), thick), q = out(mix(b, c, t0), thick), r = out(mix(b, c, t1), .01), s = out(mix(a, d, t1), .01), g = i * .37;
      poly(m, [p, q, r, s], [[g, 0], [g + w0, 0], [g + w0, .3], [g, .3]], c2); poly(m, [mix(a, d, t0), mix(b, c, t0), q, p], [[g, 0], [g + w0, 0], [g + w0, .05], [g, .05]], [c2[0] * .55, c2[1] * .55, c2[2] * .55]);
    }
  };
  // ----- Far shapes: pieces of one painted sheet, 8 × 8 pictures -----
  const pic = (n, pts, color, uv) => { const c = n % 8, r = Math.floor(n / 8), e = .004; poly('far', pts, (uv || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(([a, b]) => [(c + e + a * (1 - 2 * e)) / 8, 1 - (r + 1 - e - b * (1 - 2 * e)) / 8]), color); };
  const farBox = (pics, w, h, d, x, y, z, color, skip = 'd') => {      // pics: [front, sides, back, top]; wide walls take several pictures
    const X = w / 2, Z = d / 2, H = y + h, [f, s = f, b = s, t = 23] = pics;
    if (!skip.includes('f')) pic(f, [[x - X, y, z + Z], [x + X, y, z + Z], [x + X, H, z + Z], [x - X, H, z + Z]], color); if (!skip.includes('b')) pic(b, [[x + X, y, z - Z], [x - X, y, z - Z], [x - X, H, z - Z], [x + X, H, z - Z]], color);
    if (!skip.includes('r')) pic(s, [[x + X, y, z + Z], [x + X, y, z - Z], [x + X, H, z - Z], [x + X, H, z + Z]], color); if (!skip.includes('l')) pic(s, [[x - X, y, z - Z], [x - X, y, z + Z], [x - X, H, z + Z], [x - X, H, z - Z]], color);
    if (!skip.includes('t')) pic(t, [[x - X, H, z + Z], [x + X, H, z + Z], [x + X, H, z - Z], [x - X, H, z - Z]], color);
  };
  const farCone = (n, r0, r1, h, x, y, z, sides, color, turn = 0) => { for (let i = 0; i < sides; i++) { const a = (i / sides) * TURN + turn, e = ((i + 1) / sides) * TURN + turn, A = [x + Math.sin(a) * r0, y, z + Math.cos(a) * r0], B = [x + Math.sin(e) * r0, y, z + Math.cos(e) * r0], C = [x + Math.sin(e) * r1, y + h, z + Math.cos(e) * r1], D = [x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1]; if (r1 > .01) pic(n, [A, B, C, D], color); else pic(n, [A, B, C], color, [[0, 0], [1, 0], [.5, 1]]); } };
  return { squares, dye, at, poly, quad, box, cyl, beam, arch, slope, pic, farBox, farCone, pt, set tag(n) { tag = n; }, get name() { return name; } };
})();

// ----- Paint -----
const oakPaint = aside(4242, () => {
  const speck = (g, S, n, colors, w = 3, h = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(rand() * S, rand() * S, 1 + rand() * w, 1 + rand() * h); } };
  const std = (map, extra) => new THREE.MeshLambertMaterial({ map, vertexColors: true, ...extra });
  const ashlar = (g, x0, y0, S, rows, light = 205) => {      // pale dressed stone; the colour comes from the piece itself
    g.fillStyle = '#8f8a80'; g.fillRect(x0, y0, S, S); const H = S / rows;
    for (let r = 0; r < rows; r++) { const odd = r % 2 * H * .9; for (let x = -odd; x < S; x += H * 1.8) { const l = light + between(-22, 22), a = Math.max(0, x + 1), b = Math.min(S, x + H * 1.8 - 1); if (b <= a) continue; g.fillStyle = `rgb(${l},${l - 4},${l - 12})`; g.fillRect(x0 + a, y0 + r * H + 1, b - a, H - 2); g.fillStyle = 'rgba(255,255,248,.28)'; g.fillRect(x0 + a, y0 + r * H + 1, b - a, 2); g.fillStyle = 'rgba(60,55,45,.18)'; g.fillRect(x0 + a, y0 + r * H + H - 4, b - a, 2); } }
  };
  const stone = std(canvasTexture(256, (g, S) => { ashlar(g, 0, 0, S, 8); speck(g, S, 900, ['rgba(70,62,48,.16)', 'rgba(255,255,245,.2)', 'rgba(96,110,60,.12)']); }));
  const cobble = canvasTexture(512, (g, S) => {        // worn round stones in crooked rows, a little pool of shade between them
    g.fillStyle = '#4a4238'; g.fillRect(0, 0, S, S); const rows = 22, H = S / rows;
    for (let r = 0; r < rows; r++) { let x = -rand() * 20; const from = x; while (x < from + S - 6) { let w = between(22, 38); if (from + S - x - w < 16) w = from + S - x; const l = between(-20, 20), y = r * H, warm = between(-6, 8); for (const X of [x, x + S, x - S]) { if (X > S || X + w < 0) continue; g.fillStyle = `rgb(${126 + l + warm},${118 + l},${106 + l - warm})`; g.beginPath(); g.roundRect(X + 1.5, y + 1.5, w - 3, H - 3, 8); g.fill(); g.fillStyle = 'rgba(255,246,225,.17)'; g.beginPath(); g.roundRect(X + 4, y + 3, w - 9, H * .42, 6); g.fill(); g.fillStyle = 'rgba(20,14,8,.2)'; g.fillRect(X + 4, y + H - 5, w - 9, 2); } x += w; } }
    speck(g, S, 1500, ['rgba(40,30,18,.25)', 'rgba(230,220,195,.12)', 'rgba(84,104,48,.25)'], 3, 3);
  }); cobble.repeat.set(1 / 4.2, 1 / 4.2);
  const stain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, map: canvasTexture(128, (g, S) => {      // coloured glass between lead
    const C = ['#24439a', '#a3261e', '#d9a02c', '#2d6e44', '#5a2c7a', '#3a7ab0', '#c8602a', '#e2c878']; g.fillStyle = '#0d0a08'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { g.fillStyle = C[Math.floor(rand() * 8)]; g.globalAlpha = between(.65, 1); g.beginPath(); const X = x * 16 + (y % 2 ? 8 : 0), Y = y * 8; for (const q of [X, X - S]) { g.moveTo(q + 8, Y - 4); g.lineTo(q + 15, Y + 4); g.lineTo(q + 8, Y + 12); g.lineTo(q + 1, Y + 4); } g.fill(); } g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,236,190,.5)'; for (const [x, y, r] of [[64, 34, 13], [64, 92, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#7a2a22'; for (const y of [34, 92]) { g.beginPath(); g.arc(64, y - 3, 5, 0, 7); g.fill(); g.fillRect(58, y + 2, 12, 9); }
  }) }); windowPanes.push(stain);

  // The far sheet: walls, roofs and windows, painted small. The second sheet holds only what glows.
  const S = 1024, Q = 128, lit = document.createElement('canvas'); lit.width = lit.height = S; const L = lit.getContext('2d'); L.fillStyle = '#000'; L.fillRect(0, 0, S, S);
  const map = canvasTexture(S, g => {
    const wood = '#5c4029', cell = n => [n % 8 * Q, Math.floor(n / 8) * Q], inside = (n, draw) => { const [x, y] = cell(n); g.save(); L.save(); for (const c of [g, L]) { c.beginPath(); c.rect(x, y, Q, Q); c.clip(); c.translate(x, y); } draw(); g.restore(); L.restore(); };
    const plaster = () => { g.fillStyle = '#dccfae'; g.fillRect(0, 0, Q, Q); for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(${rand() > .5 ? '255,250,232' : '150,122,80'},.13)`; g.fillRect(rand() * Q, rand() * Q, 20 + rand() * 30, 8 + rand() * 18); } };
    const pane = (x, y, w, h, shut = true, c = '#e0a04c') => { if (shut) { g.fillStyle = '#6a7468'; g.fillRect(x - w * .62, y, w * .52, h); g.fillRect(x + w * 1.1, y, w * .52, h); } g.fillStyle = '#4a3220'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = '#000'; g.fillRect(x, y, w, h); L.fillStyle = c; L.fillRect(x, y, w, h); L.fillStyle = '#2a1a0c'; for (let k = 1; k < 3; k++) L.fillRect(x + k * w / 3 - .7, y, 1.5, h); L.fillRect(x, y + h / 2 - 1, w, 2); g.fillStyle = wood; g.fillRect(x - 6, y + h + 3, w + 12, 4); };
    const bars = (posts, braces) => { g.fillStyle = wood; g.fillRect(0, 0, Q, 9); g.fillRect(0, Q - 9, Q, 9); for (const p of posts) g.fillRect(p - 4, 0, 8, Q); g.strokeStyle = wood; g.lineWidth = 7; for (const [a, b, c, d] of braces) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } };
    const door = (x, w, h) => { g.fillStyle = '#3c281a'; g.fillRect(x - w / 2 - 5, Q - h - 6, w + 10, h + 6); g.fillStyle = '#6d5236'; g.fillRect(x - w / 2, Q - h, w, h); g.fillStyle = 'rgba(20,10,4,.5)'; for (let k = 1; k < 4; k++) g.fillRect(x - w / 2 + k * w / 4, Q - h, 1.5, h); };
    const stony = (rows, l) => ashlar(g, 0, 0, Q, rows, l);
    inside(0, () => { plaster(); bars([4, 34, 64, 94, 124], [[6, 118, 30, 12], [122, 118, 98, 12]]); pane(28, 38, 20, 38); pane(80, 38, 20, 38); });
    inside(1, () => { plaster(); bars([4, 44, 84, 124], [[44, 118, 64, 64], [84, 118, 64, 64], [44, 10, 64, 64], [84, 10, 64, 64]]); pane(12, 40, 20, 36, false); pane(96, 40, 20, 36, false); });
    inside(2, () => { plaster(); bars([4, 40, 88, 124], []); g.fillStyle = '#8d877a'; g.fillRect(0, Q - 22, Q, 22); door(64, 26, 86); pane(12, 42, 18, 34, false); pane(98, 42, 18, 34, false); });
    inside(3, () => { stony(9, 190); door(64, 26, 88); pane(12, 44, 18, 34, false); pane(98, 44, 18, 34, false); });
    inside(4, () => { plaster(); bars([4, 124], []); g.fillStyle = '#8d877a'; g.fillRect(0, Q - 22, Q, 22); door(30, 24, 86); pane(56, 34, 58, 38, false, '#c98838'); g.fillStyle = '#7a5a36'; g.fillRect(50, 74, 72, 8); for (let i = 0; i < 9; i++) { g.fillStyle = ['#b0402a', '#d9a04c', '#7a9a3a'][i % 3]; g.fillRect(54 + i * 7, 69, 6, 6); } });
    inside(5, () => { plaster(); bars([4, 44, 84, 124], []); pane(54, 40, 20, 36, false); });
    inside(6, () => { plaster(); g.fillStyle = wood; g.fillRect(60, 0, 8, Q); g.fillRect(0, Q - 9, Q, 9); g.fillRect(20, 68, 88, 7); g.strokeStyle = wood; g.lineWidth = 9; g.beginPath(); g.moveTo(0, Q); g.lineTo(64, 0); g.lineTo(Q, Q); g.stroke(); pane(54, 82, 18, 26, false); });
    inside(7, () => plaster());
    inside(8, () => { for (let r = 0; r < 11; r++) for (let x = 0; x < 16; x++) { const k = between(.8, 1.12); g.fillStyle = `rgb(${206 * k},${200 * k},${194 * k})`; g.fillRect(x * 8, r * 12, 7.4, 11); } g.fillStyle = 'rgba(20,8,4,.45)'; for (let r = 0; r < 11; r++) g.fillRect(0, r * 12 + 10, Q, 2.4); speck(g, Q, 60, ['rgba(110,125,60,.4)'], 6, 4); });
    inside(9, () => { for (let r = 0; r < 14; r++) for (let x = 0; x < 13; x++) { const k = between(.82, 1.12); g.fillStyle = `rgb(${200 * k},${200 * k},${204 * k})`; g.fillRect(x * 10 + (r % 2) * 5, r * 9.2, 9.4, 8.6); } g.fillStyle = 'rgba(8,10,20,.4)'; for (let r = 0; r < 14; r++) g.fillRect(0, r * 9.2 + 7.6, Q, 1.8); });
    inside(10, () => { g.fillStyle = '#a58a50'; g.fillRect(0, 0, Q, Q); speck(g, Q, 900, ['rgba(70,50,20,.3)', 'rgba(225,200,130,.3)'], 1, 12); });
    inside(11, () => { stony(8, 205); speck(g, Q, 200, ['rgba(70,62,48,.2)', 'rgba(96,110,60,.2)']); });
    inside(12, () => { stony(8, 205); g.fillStyle = '#2a241e'; g.fillRect(58, 40, 12, 44); g.fillRect(50, 58, 28, 7); });
    const lancet = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w); c.quadraticCurveTo(x, y + w * .3, x + w / 2, y); c.quadraticCurveTo(x + w, y + w * .3, x + w, y + w); c.lineTo(x + w, y + h); c.fill(); }, jewel = ['#3a5cc0', '#b8382c', '#e0ac3c', '#3f8a58', '#7a48a0'];
    inside(13, () => { stony(8, 205); g.fillStyle = '#b8b2a4'; lancet(g, 34, 8, 60, 112); g.fillStyle = '#0a0a10'; lancet(g, 41, 18, 46, 100); L.save(); L.beginPath(); lancet(L, 41, 18, 46, 100); L.clip(); for (let i = 0; i < 70; i++) { L.fillStyle = jewel[i % 5]; L.fillRect(41 + (i % 5) * 9.4, 14 + Math.floor(i / 5) * 8, 8, 7); } L.restore(); g.fillStyle = '#b8b2a4'; g.fillRect(62, 18, 4, 100); L.fillStyle = '#000'; L.fillRect(62, 18, 4, 100); });
    inside(14, () => { stony(8, 205); g.fillStyle = '#b8b2a4'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.fillStyle = '#0a0a10'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill(); for (let k = 0; k < 24; k++) { L.fillStyle = jewel[k % 5]; L.beginPath(); L.moveTo(64, 64); L.arc(64, 64, k % 2 ? 46 : 40, k / 24 * 6.283 + .04, (k + 1) / 24 * 6.283 - .04); L.fill(); } L.fillStyle = '#e8c060'; L.beginPath(); L.arc(64, 64, 11, 0, 7); L.fill(); });
    inside(15, () => { g.fillStyle = '#6a4a2e'; g.fillRect(0, 0, Q, Q); g.fillStyle = 'rgba(25,12,5,.55)'; for (let x = 0; x < Q; x += 16) g.fillRect(x, 0, 2, Q); speck(g, Q, 200, ['rgba(30,16,8,.3)', 'rgba(190,145,95,.3)'], 1, 14); });
    inside(16, () => { stony(8, 205); g.fillStyle = '#1c1614'; lancet(g, 40, 22, 48, 92); g.fillStyle = '#5c4029'; for (let k = 0; k < 6; k++) g.fillRect(42, 48 + k * 11, 44, 5); });      // belfry
    inside(17, () => { stony(8, 205); pane(20, 36, 18, 44, false); pane(90, 36, 18, 44, false); pane(55, 36, 18, 44, false); });      // town hall
    inside(18, () => { stony(8, 205); g.fillStyle = '#1c1814'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(21 + k * 43, 50, 16, Math.PI, 0); g.lineTo(37 + k * 43, Q); g.lineTo(5 + k * 43, Q); g.fill(); } });      // arcade
    inside(19, () => { stony(8, 205); g.fillStyle = '#15110e'; g.beginPath(); g.arc(64, 62, 40, Math.PI, 0); g.lineTo(104, Q); g.lineTo(24, Q); g.fill(); });      // gateway
    inside(20, () => { for (let i = 0; i < 260; i++) { g.fillStyle = ['#3d5a26', '#4a6b2e', '#5c7f36', '#2f4720'][i % 4]; g.beginPath(); g.arc(rand() * Q, rand() * Q, 7, 0, 7); g.fill(); } });
    inside(23, () => { stony(5, 178); });
  });
  const glow = new THREE.CanvasTexture(lit); glow.colorSpace = THREE.SRGBColorSpace; glow.anisotropy = 4;
  const far2 = new THREE.MeshLambertMaterial({ map, emissiveMap: glow, emissive: 0xffffff, vertexColors: true }), most = { value: .74 };
  far2.onBeforeCompile = s => { s.uniforms.uMost = most; s.fragmentShader = 'uniform float uMost;\n' + s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(smoothstep(fogNear, fogFar, vFogDepth), uMost));\n#endif'); };      // the outline of the city shows through the haze from far off
  far2.customProgramCacheKey = () => 'oakfar'; far2.userData.most = most;
  const paving = new THREE.MeshLambertMaterial({ map: cobble, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  // Roof tiles that take any colour: clay, slate or old and mossy. Walls and tiles of a house one can enter dissolve like those of the old town.
  const tiles = std(canvasTexture(128, (g, S) => { g.fillStyle = '#b8b0a8'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 16) { const l = between(168, 226); g.fillStyle = `rgb(${l},${l - 4},${l - 8})`; g.fillRect(x, 0, 15, S); g.fillStyle = 'rgba(255,255,250,.22)'; g.fillRect(x + 3, 0, 4, S); g.fillStyle = 'rgba(25,12,8,.55)'; g.fillRect(x + 15, 0, 1, S); } speck(g, S, 260, ['rgba(35,20,12,.25)', 'rgba(110,125,60,.3)', 'rgba(255,245,230,.2)'], 3, 5); }));
  for (const m of [stone, tiles]) { m.onBeforeCompile = townMaterials.wood.onBeforeCompile; m.customProgramCacheKey = () => 'town'; }
  return { stone, tiles, stain, far: far2, paving };
});

// ----- The wall for everybody who walks: solid below, a walk on top, and steps up to it at four places. -----
// How far inside the outer face of the wall a place is (below 0: outside the city). Leaves behind which side is nearest, and how far along it.
function oakGap(x, z) {
  const u = x - OAK.x, v = z - OAK.z; let least = 1e9; for (let i = 0; i < oakSides.length; i++) { const e = oakSides[i], q = (u - e.u) * e.n + (v - e.v) * e.m; if (q < least) { least = q; oakGap.side = i; } }
  const e = oakSides[oakGap.side]; oakGap.along = (u - e.u) * e.s + (v - e.v) * e.t; return least;
}
oakGap.side = 0; oakGap.along = 0;
const oakDrums = oakSides.flatMap((e, i) => e.gate ? [-1, 1].map(k => { const s = e.long / 2 + k * 4.75; return { side: i, x: OAK.x + e.u + e.s * s - e.n * 1.9, z: OAK.z + e.v + e.t * s - e.m * 1.9, r: 2.55, h: 15 }; }) : e.tower ? [{ side: i, x: OAK.x + e.tu, z: OAK.z + e.tv, r: 3.2, h: OAK.walk, walk: true }] : []);
const oakRing = (x, z) => { const d = (x - OAK.x) ** 2 + (z - OAK.z) ** 2; return d > 4356 && d < 8464 && !doomsday.ruined; };      // near the wall at all?
const oakSteps = (i, s, q) => q > OAK.thick - .02 && q < OAK.thick + OAK.stairWide ? OAK.stairs.find(([k, from]) => k === i && s > from && s < from + OAK.stairLong + 1.3) : null;
function oakWall(a) {                                  // from collide(): true when they stand on the wall or its steps
  if (!oakRing(a.x, a.z)) return false; const T = OAK.thick, H = OAK.walk, q = oakGap(a.x, a.z), i = oakGap.side, s = oakGap.along, e = oakSides[i], feet = (a.base || 0) + a.y;
  const to = (Q, S) => { a.x += e.n * (Q - q) + e.s * (S - s); a.z += e.m * (Q - q) + e.t * (S - s); }, stand = h => { a.y = Math.max(0, feet - h); if (a.y < .3 && a.vy <= 0) a.y = 0; a.base = h; return true; };
  const steps = oakSteps(i, s, q);
  if (steps) {
    const from = steps[1], h = H * clamp((s - from) / OAK.stairLong, 0, 1), side = T + OAK.stairWide - .28;
    if (feet > h - .6) { to(clamp(q, h > H - .3 ? 0 : T + .25, a.y > .5 ? 99 : side), Math.min(s, from + OAK.stairLong + 1.05)); return stand(a.y > 0 ? h : (a.base || 0) + (h - (a.base || 0)) * .45); }
    const out = T + OAK.stairWide + .25 - q, front = s - from + .25, rear = from + OAK.stairLong + 1.55 - s, m = Math.min(out, front, rear); m === out ? to(q + out, s) : m === front ? to(q, s - front) : to(q, s + rear); return false;
  }
  if (feet > H - .7) {                                 // up on the walk
    for (const d of oakDrums) if (d.walk) { const g = Math.hypot(a.x - d.x, a.z - d.z); if (g < 3.4 && (q < .7 || q > T - .25 || g < 2.4)) { if (g > 2.5 && !(q > .7 && q < T - .25) && a.y < 1.2) { a.x = d.x + (a.x - d.x) / g * 2.5; a.z = d.z + (a.z - d.z) / g * 2.5; } if (g < 2.9) return stand(H); } }
    if (q > -.6 && q < T + .12) {
      const gap = OAK.stairs.some(([k, from]) => k === i && s > from + OAK.stairLong - .1 && s < from + OAK.stairLong + 1.2); to(clamp(q, a.y > 1.3 ? -9 : .7, a.y > .5 || gap ? 99 : T - .25), s); return stand(H);
    }
  }
  if ((a.base || 0) > .5) { a.y = feet; a.base = 0; }      // stepped off the edge: down they go
  if (feet > H + .8) return false;
  for (const d of oakDrums) { const g = Math.hypot(a.x - d.x, a.z - d.z), r = d.r + .25; if (g < r && g > .01) { a.x = d.x + (a.x - d.x) / g * r; a.z = d.z + (a.z - d.z) / g * r; return false; } }
  const outer = q + .25, inner = T + .25 - q; if (outer <= 0 || inner <= 0) return false;
  const lane = e.gate ? Math.abs(s - e.long / 2) - OAK.gate + .25 : 9, m = Math.min(outer, inner, lane); if (lane <= 0) return false;
  m === lane ? to(q, s - Math.sign(s - e.long / 2) * lane) : m === outer ? to(-.25, s) : to(T + .25, s); return false;
}
// Is a point in the air (height over the plan) inside the masonry? For the camera, arrows and whoever flies.
function oakStone(x, y, z) {
  if (y > 15 || y < -5 || !oakRing(x, z)) return false; for (const d of oakDrums) if (y < d.h && Math.hypot(x - d.x, z - d.z) < d.r + .1) return true; if (y > OAK.walk) return false;
  const q = oakGap(x, z), s = oakGap.along, e = oakSides[oakGap.side]; if (q > -.1 && q < OAK.thick + .1) return !(e.gate && y < 4.4 && Math.abs(s - e.long / 2) < OAK.gate);
  const st = oakSteps(oakGap.side, s, q); return !!st && y < OAK.walk * clamp((s - st[1]) / OAK.stairLong, 0, 1);
}
function oakAir(a, high) {                             // flying: the walk is a floor to land on, everything below it a wall
  if (!oakRing(a.x, a.z)) return 0; const q = oakGap(a.x, a.z); if (q > 0 && q < OAK.thick && high > OAK.walk - 1.2) { if (high > OAK.walk + 1.6 || q > .7) return OAK.walk; }
  if (oakStone(a.x, high, a.z)) { const m = Math.hypot(a.x - OAK.x, a.z - OAK.z), k = q < OAK.thick / 2 ? 1 : -1; a.x += (a.x - OAK.x) / m * k * .35; a.z += (a.z - OAK.z) / m * k * .35; } return 0;
}
