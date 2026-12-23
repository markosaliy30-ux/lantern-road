// ---------- The wizard's tower ----------
const tower = (() => {
  const T = TOWER, P = Math.PI, top = T.n * T.FH, root = new THREE.Group(); root.position.set(PEAK.x, T.F0, PEAK.z); scene.add(root);
  const pixels = (size, draw) => { const t = canvasTexture(size, draw, true); t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; return t; };
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)];
  const blocksTex = pixels(128, g => {                  // courses of dressed stone
    g.fillStyle = '#8f8a84'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const x0 = x * 32 + (y % 2) * 16, v = 188 + Math.floor(R() * 5) * 11; g.fillStyle = `rgb(${v},${v - 3},${v - 6})`; g.fillRect(x0 + 2, y * 16 + 2, 29, 13); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0 + 2, y * 16 + 2, 29, 2); g.fillStyle = 'rgba(40,34,44,.2)'; g.fillRect(x0 + 2, y * 16 + 13, 29, 2); for (let k = 0; k < 9; k++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(50,44,50,.18)'; g.fillRect(x0 + 2 + (R() * 27 & ~1), y * 16 + 2 + (R() * 11 & ~1), 2, 2); } }
  });
  const tilesTex = pixels(128, g => {                   // overlapping slates
    g.fillStyle = '#4b4b4b'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const x0 = x * 16 + (y % 2) * 8, v = 176 + Math.floor(R() * 5) * 16; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x0 + 1, y * 16, 14, 13); g.fillRect(x0 + 3, y * 16 + 13, 10, 2); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x0 + 1, y * 16, 14, 3); }
  });
  const planksTex = pixels(128, g => { for (let x = 0; x < 128; x += 16) { const v = 178 + Math.floor(R() * 5) * 13; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, 0, 16, 128); g.fillStyle = 'rgba(40,20,8,.5)'; g.fillRect(x, 0, 2, 128); for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(60,34,14,.2)'; g.fillRect(x + 2 + (R() * 12 & ~1), R() * 128 & ~1, 2, 8 + R() * 20); } } });
  const lit = (map, color = 0xffffff) => new THREE.MeshLambertMaterial({ map, color, vertexColors: true, side: THREE.DoubleSide });
  const stoneOut = landmark(lit(blocksTex)), slate = landmark(lit(tilesTex)), stone = lit(blocksTex), wood = lit(planksTex), plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const ang = f => T.from + f * TURN, add = (list, mat, to = root, shadow = true) => { const m = new THREE.Mesh(merge(list), mat); m.castShadow = shadow; m.receiveShadow = true; to.add(m); return m; };
  const uvBy = (g, f) => { const p = g.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(...f(p.getX(i), p.getY(i), p.getZ(i))); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  const flat = g => uvBy(g, (x, y, z) => [x / 2.4, z / 2.4]);
  // A curved band of wall between two heights, over part of the circle.
  const band = (r0, y0, r1, y1, f0, f1, color, n = Math.max(1, Math.round((f1 - f0) * 48))) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const f = f0 + (f1 - f0) * i / n, a = ang(f); pos.push(Math.cos(a) * r0, y0, Math.sin(a) * r0, Math.cos(a) * r1, y1, Math.sin(a) * r1); uv.push(f * 16, y0 / 2.6, f * 16, (y0 === y1 ? y0 + Math.abs(r1 - r0) : y1) / 2.6); if (i < n) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return paint(g, color);
  };
  const cube = (w, h, d, x, y, z, color, ry = 0, rx = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).applyMatrix4(matrix(V(x, y, z), ry, 1, rx, rz)), color);
  const tube = (r0, r1, h, x, y, z, color, n = 10) => paint(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), color);
  const ball = (r, x, y, z, color, n = 10) => paint(new THREE.SphereGeometry(r, n, Math.max(5, n * .7 | 0)).translate(x, y, z), color);
  const polar = (r, f, y = 0) => { const a = ang(f); return [Math.cos(a) * r, y, Math.sin(a) * r]; };

  // ----- Outside -----
  const D0 = .77, D1 = .83, greys = [0x9b95a0, 0x8d8794, 0xa39da6], walls = [], trim = [], violet = 0x54468e;
  const rAt = y => 7.9 - .75 * smooth(y, 0, 9) - .1 * smooth(y, 9, top);
  for (let i = 0; i < 11; i++) { const y0 = i * 2.5 - .5, y1 = i === 10 ? top - 1.6 : y0 + 2.5, c = greys[i % 3], doorway = y0 < 2.6; for (const [a, b] of doorway ? [[D1 - 1, D0]] : [[0, 1]]) walls.push(band(rAt(y0), y0, rAt(y1), y1, a, b, c)); }
  walls.push(band(rAt(3), 2.9, rAt(4.5), 4.5, D0, D1, greys[1]), band(rAt(2), 2.9, T.wall, 2.9, D0, D1, 0x6d6672));
  for (const f of [D0, D1]) { const a = polar(T.wall, f), b = polar(8, f), g = new THREE.PlaneGeometry(Math.hypot(a[0] - b[0], a[2] - b[2]), 3.3).rotateY(-ang(f)).translate((a[0] + b[0]) / 2, 1.3, (a[2] + b[2]) / 2); walls.push(paint(g, 0x7d7682)); }
  walls.push(band(7.05, top - 1.6, 8.35, top - .3, 0, 1, 0x7e7888), band(8.35, top - .3, 8.35, top + .95, 0, 1, 0x9b95a0), band(8.35, top + .95, 7.85, top + .95, 0, 1, 0xb0aab2), band(7.85, top + .95, 7.85, top, 0, 1, 0x8d8794));
  for (const y of [4.55, 13, 21.5]) { trim.push(band(rAt(y) + .22, y, rAt(y) + .22, y + .4, 0, 1, 0xb5aeb6), band(rAt(y) + .22, y + .4, rAt(y), y + .55, 0, 1, 0xb5aeb6), band(rAt(y) + .22, y, rAt(y), y - .1, 0, 1, 0x6d6672)); }
  for (let i = 0; i < 24; i++) { const [x, , z] = polar(7.75, i / 24); trim.push(cube(.7, .8, .34, x, top - 1.05, z, 0x6f6878, -ang(i / 24), 0, .5)); }
  for (let i = 0; i < 8; i++) if (i !== 6) { const f = .05 + i / 8, [x, , z] = polar(8, f); trim.push(cube(1.5, 5.2, 1.1, x, 1.6, z, 0x857f8c, -ang(f), 0, .12)); }      // buttresses
  for (let i = 0; i < 9; i++) { const s = i / 8 * P, a = ang(.8), u = Math.cos(s) * 1.15, y = 1.95 + Math.sin(s) * 1.05, r = 7.95; trim.push(cube(.42, .42, .5, Math.cos(a) * r - Math.sin(a) * u, y, Math.sin(a) * r + Math.cos(a) * u, i % 2 ? 0xc2bac0 : 0xa49ca6, -a, 0, 0)); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = ang(.8); trim.push(cube(.42, .46, .5, Math.cos(a) * 7.95 - Math.sin(a) * 1.15 * s, .1 + i * .48, Math.sin(a) * 7.95 + Math.cos(a) * 1.15 * s, i % 2 ? 0xa49ca6 : 0xc2bac0, -a)); }
  add([...walls, ...trim], stoneOut);
  // A little turret hanging off one side.
  { const f = .34, a = ang(f), ox = Math.cos(a) * 8, oz = Math.sin(a) * 8, t = (r0, r1, y, h, c, n = 14) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, true).translate(ox, y + h / 2, oz); return paint(uvBy(g, (x, y, z) => [Math.atan2(z - oz, x - ox) * 1.1, y / 2.6]), c); };
    add([t(.2, 1.7, 13.4, 2.6, 0x7e7888), t(1.7, 1.7, 16, 4.6, 0x9b95a0), t(1.7, 2, 20.6, .5, 0x7e7888)], stoneOut); const cone = t(2.25, .02, 21.1, 5.2, violet); add([cone], slate); }
  // The roof: a tall crooked hat on eight pillars, with a star at its tip.
  const brim = top + 4.05, bend = y => [Math.sin(clamp((y - 5) / 12, 0, 1) * 1.7) * 1.7, Math.sin(clamp((y - 8) / 9, 0, 1) * 2.4) * -.9];
  { const g = new THREE.LatheGeometry([[9.5, -.25], [9.2, 0], [7.4, 1.5], [5.7, 3.6], [4.3, 6], [3.1, 8.6], [2.05, 11.2], [1.15, 13.6], [.5, 15.4], [.06, 16.8]].map(p => new THREE.Vector2(...p)), 28), p = g.attributes.position;
    uvBy(g, (x, y, z) => [Math.atan2(z, x) * 4.4, y / 1.7]); for (let i = 0; i < p.count; i++) { const [bx, bz] = bend(p.getY(i)); p.setXYZ(i, p.getX(i) + bx, p.getY(i) + brim, p.getZ(i) + bz); } g.computeVertexNormals();
    add([paint(g, (x, y) => { const h = y - brim; return new THREE.Color(h > 1.1 && h < 1.9 || h > 9.6 && h < 10.2 ? 0xd8aa42 : violet).multiplyScalar(.9 + .1 * Math.sin(h * 2)); })], slate);
    const [bx, bz] = bend(16.8), star = []; star.push(ball(.42, bx, brim + 17.2, bz, 0xffe9a0)); for (let i = 0; i < 6; i++) star.push(paint(new THREE.ConeGeometry(.16, 1, 4).translate(0, .72, 0).rotateZ(i * P / 3).translate(bx, brim + 17.2, bz), 0xffc54a)); add(star, glow, root, false);
    const stars = []; for (let i = 0; i < 26; i++) { const h = 2.4 + (i * 1.37) % 10, a = i * 2.4, r = [7.4, 5.7, 4.3, 3.1, 2.05, 1.15][Math.min(5, Math.floor((h - 1.5) / 2.45))] - .25, [sx, sz] = bend(h); for (const t of [0, P / 4]) stars.push(paint(new THREE.PlaneGeometry(.34, .34).rotateZ(t).rotateX(-.5).rotateY(P / 2 - a).translate(Math.cos(a) * (r + .35) + sx, h + brim, Math.sin(a) * (r + .35) + sz), 0xe9c050)); } add(stars, plain, root, false); }
  const deckParts = [];
  for (let i = 0; i < 8; i++) { const f = i / 8 + .03, [x, , z] = polar(8.02, f); deckParts.push(tube(.24, .2, 3.1, x, top + .95, z, 0xb9b2ba, 8), tube(.34, .34, .22, x, top + .95, z, 0x8d8794, 8), tube(.22, .38, .3, x, top + 3.75, z, 0x8d8794, 8)); }
  add([...deckParts, band(8.3, brim - .28, 7.7, brim - .28, 0, 1, 0x7a5b3c), band(7.7, brim - .28, 7.7, brim, 0, 1, 0x6a4c30), band(7.7, brim - .02, 0, brim + 2.2, 0, 1, 0x3b3364)], plain);

  // ----- Inside: the stair, the floors and what stands on them -----
  const inner = new THREE.Group(); root.add(inner); const levels = Array.from({ length: T.n + 1 }, () => { const g = new THREE.Group(); inner.add(g); return g; });
  { const list = [], steps = [], rail = [], N = 46;
    for (let k = 0; k < T.n; k++) for (const [a, b] of k ? [[0, 1]] : [[D1 - 1, D0]]) list.push(band(T.wall, k ? k * T.FH : 0, T.wall, (k + 1) * T.FH, a, b, [0xa89a90, 0x9c9296, 0x94909e, 0xa3968a, 0x7f7c98][k]));
    list.push(band(T.wall, 2.9, T.wall, T.FH, D0, D1, 0xa89a90)); add(list, stone, inner, false);
    for (let i = 0; i < N * T.n; i++) {
      const u = i / N, f = u % 1, a = ang(u + .5 / N), y = (u + .5 / N) * T.FH; steps.push(uvBy(cube(T.wall - T.in + .1, .24, .88, Math.cos(a) * (T.wall + T.in) / 2, y - .12, Math.sin(a) * (T.wall + T.in) / 2, i % 2 ? 0x9d958f : 0x8f8782, -a), (x, y, z) => [x / 2, z / 2]));
      if (f > .09 && f < .91) { if (i % 3 === 0) rail.push(cube(.07, 1, .07, Math.cos(a) * (T.in + .06), y + .48, Math.sin(a) * (T.in + .06), 0x5a3a22, -a)); rail.push(cube(.1, .08, .74, Math.cos(a) * (T.in + .06), y + .98, Math.sin(a) * (T.in + .06), 0x74502e, -a, -Math.atan(T.FH / TURN / T.in))); }
    }
    add(steps, stone, inner); add(rail, plain, inner);
    const floor = [flat(paint(new THREE.CircleGeometry(T.wall + .02, 40).rotateX(-P / 2), 0x8d8580))]; floor.push(flat(paint(new THREE.PlaneGeometry(2.4, 2).rotateX(-P / 2).rotateY(-ang(.8)).translate(...polar(7, .8, .002)), 0x8d8580))); add(floor, stone, inner);
    for (let k = 1; k <= T.n; k++) {
      const disc = [flat(paint(new THREE.CylinderGeometry(T.in, T.in, .22, 40).translate(0, k * T.FH - .11, 0), 0xa9835a))];
      for (const f of [.2, .36, .5]) { const a = ang(f); disc.push(cube(T.wall * 2 - 1.4 - (f === .5 ? 0 : 1.2) - 3.2, .26, .3, Math.cos(a) * 3.1, k * T.FH - .34, Math.sin(a) * 3.1, 0x6e4c2e, -a)); }
      add(disc, wood, levels[k]);
    }
    const lid = [flat(band(T.in - .02, top, T.wall + .02, top, 0, .55, 0xa9835a)), flat(band(T.wall, top, 8.3, top, 0, 1, 0x9a9298)), band(T.in, top - .2, T.wall, top - .2, 0, .55, 0x7a5a3a)]; add(lid, wood, inner);
    const guard = []; for (const [r, a, b] of [[T.in + .05, .56, .92], [T.wall + .02, .56, .98]]) { for (let f = a; f <= b; f += .03) { const [x, , z] = polar(r, f); guard.push(cube(.08, .95, .08, x, top + .48, z, 0x5a3a22)); } guard.push(band(r - .06, top + .95, r + .06, top + .95, a, b, 0x74502e), band(r, top + .86, r, top + .95, a, b, 0x74502e)); }
    { const [x, , z] = polar(5.4, .553); guard.push(cube(1.6, .1, .1, x, top + .92, z, 0x74502e, -ang(.553)), cube(1.6, .1, .1, x, top + .5, z, 0x5a3a22, -ang(.553))); } add(guard, plain, inner);
    const pillars = []; for (let k = 0; k < T.n; k++) for (const f of [.15, .27, .39, .51, .66, .9]) { if (k === 0 && f > .6) continue; const [x, , z] = polar(T.in - .2, f); if (k && f === .9) continue; pillars.push(tube(.15, .13, T.FH - .3, x, k * T.FH, z, 0xb8aeb0, 8), tube(.24, .2, .22, x, k * T.FH, z, 0x857d84, 8), tube(.16, .28, .3, x, (k + 1) * T.FH - .52, z, 0x857d84, 8)); T.things[k].push([PEAK.x + x, PEAK.z + z, .16]); }
    add(pillars, plain, inner);
    // Tall leaded windows, climbing with the stair: warm outside, the colour of the sky from within.
    const panes = [], frames = [], sky = [];
    for (let k = 0; k < T.n; k++) for (const f of [.1, .3, .5, .72, .9]) {
      const y = (k + f) * T.FH + 1.75, a = ang(f); if (y > top - 1.9) continue; const R = rAt(y) + .03, face = (r, w, h, dy, c, list, d = 0) => list.push(paint(new THREE.PlaneGeometry(w, h).rotateY(P / 2 - a).translate(Math.cos(a) * r, y + dy, Math.sin(a) * r), c)); if (Math.abs(f - .72) < .03 && k === 0) continue;
      face(R + .02, .62, 1.2, 0, 0xffc466, panes); panes.push(paint(new THREE.CircleGeometry(.31, 10, 0, P).rotateY(P / 2 - a).translate(Math.cos(a) * (R + .02), y + .6, Math.sin(a) * (R + .02)), 0xffd88a));
      face(T.wall - .05, .62, 1.3, 0, 0xffffff, sky); for (const r of [R + .05, T.wall - .08]) { for (const [w, h, x, dy] of [[.05, 1.75, 0, .1], [.66, .05, 0, -.2], [.66, .05, 0, .3], [.12, 1.4, -.37, 0], [.12, 1.4, .37, 0], [.95, .14, 0, -.7], [.7, .12, 0, .88]]) frames.push(cube(.1, h, w, Math.cos(a) * r - Math.sin(a) * x, y + dy, Math.sin(a) * r + Math.cos(a) * x, w > .6 && h > .1 ? 0xb5aeb6 : 0x3c3440, -a)); }
    }
    add(panes, glow, root, false); add(frames, plain, root, false); }
  const skyPane = new THREE.MeshBasicMaterial({ color: 0x9fb4d8 });
  { const list = []; for (let k = 0; k < T.n; k++) for (const f of [.1, .3, .5, .72, .9]) { const y = (k + f) * T.FH + 1.75, a = ang(f); if (f === .72 && k === 0 || y > top - 1.9) continue; list.push(new THREE.PlaneGeometry(.62, 1.35).rotateY(-P / 2 - a).translate(Math.cos(a) * (T.wall - .05), y, Math.sin(a) * (T.wall - .05))); } inner.add(new THREE.Mesh(merge(list), skyPane)); }

  // Furniture helpers. Everything is placed on a storey by its distance from the middle and its bearing.
  const rooms = Array.from({ length: T.n + 1 }, () => ({ plain: [], glow: [] })), BOOKS = [0x7a2a22, 0x2f4a6a, 0x3f5a34, 0x8a6a2a, 0x5a3560, 0x6b4a30, 0xa08a60, 0x2a2a34];
  const stand = (k, r, f, face, parts, size, hot = []) => {   // parts are built round the origin, facing +z
    const [x, , z] = polar(r, f), m = matrix(V(x, k * T.FH, z), face === null ? 0 : face === 'in' ? -P / 2 - ang(f) : face === 'out' ? P / 2 - ang(f) : face);
    for (const g of parts) rooms[k].plain.push(g.applyMatrix4(m)); for (const g of hot) rooms[k].glow.push(g.applyMatrix4(m)); if (size) T.things[k].push([PEAK.x + x, PEAK.z + z, size]);
  };
  const candle = (x, y, z) => [[tube(.03, .03, .14, x, y, z, 0xf2e6c4, 6)], [paint(new THREE.SphereGeometry(.028, 6, 5).scale(1, 2, 1).translate(x, y + .2, z), 0xffd070)]];
  const shelf = (w = 1.7, h = 2.4) => {
    const out = [cube(w, h, .06, 0, h / 2, -.17, 0x4a2f1c), cube(.06, h, .36, -w / 2, h / 2, 0, 0x5d3c22), cube(.06, h, .36, w / 2, h / 2, 0, 0x5d3c22)];
    for (let y = .08; y < h; y += .46) { out.push(cube(w, .05, .36, 0, y, 0, 0x6b4628)); if (y > h - .3) break; let x = -w / 2 + .06; while (x < w / 2 - .1) { if (R() < .1) { out.push(ball(.07, x + .08, y + .1, .02, 0xd9cfb6, 7)); x += .2; continue; } const b = .04 + R() * .05, t = .24 + R() * .13; out.push(cube(b, t, .22, x + b / 2, y + .025 + t / 2, .03, pick(BOOKS), 0, 0, R() < .1 ? .16 : 0)); x += b + .006; } }
    return out;
  };
  const rug = (k, r, a, b) => { for (const [s, c, y] of [[1, a, .012], [.86, b, .018], [.78, a, .024], [.3, b, .03]]) rooms[k].plain.push(paint(new THREE.CircleGeometry(r * s, 30).rotateX(-P / 2).translate(0, k * T.FH + y, 0), c)); };
  const table = (r, h, c = 0x74502e) => [tube(r, r, .08, 0, h - .08, 0, c, 16), tube(.12, .09, h - .1, 0, 0, 0, 0x4a2f1c, 8), ...[0, 1, 2].map(i => cube(.5, .08, .12, Math.cos(i * 2.1) * .2, .05, Math.sin(i * 2.1) * .2, 0x4a2f1c, -i * 2.1))];
  const stool = () => [tube(.2, .2, .06, 0, .46, 0, 0x7d5733, 10), ...[0, 1, 2].map(i => cube(.05, .48, .05, Math.cos(i * 2.1) * .13, .23, Math.sin(i * 2.1) * .13, 0x4a2f1c))];
  const flask = (x, y, z, c, s = 1) => [ball(.085 * s, x, y + .085 * s, z, c, 9), tube(.03 * s, .03 * s, .12 * s, x, y + .14 * s, z, 0xcfe0dd, 7), tube(.022 * s, .028 * s, .05 * s, x, y + .25 * s, z, 0x8a6238, 6)];
  // 0: the hall
  rug(0, 2.5, 0x5a2430, 0xb08a48);
  { const [c1, h1] = candle(.5, .86, .2), [c2, h2] = candle(-.55, .86, -.1); stand(0, 0, 0, .4, [...table(1.15, .86), cube(1, .012, .7, 0, .872, 0, 0xe2cf9f, .2), cube(.3, .06, .22, .1, .9, -.5, 0x7a2a22, .5), cube(.28, .05, .2, .1, .95, -.5, 0x2f4a6a, .3), ball(.12, -.2, .98, .45, 0xe6dcc4, 9), ...c1, ...c2], 1.15, [...h1, ...h2]); }
  for (const f of [.1, .43, .76]) stand(0, 1.75, f, 0, stool(), .22);
  stand(0, 3.7, .33, 'in', shelf(), .7); stand(0, 3.7, .45, 'in', shelf(1.5, 2), .65);
  stand(0, 3.7, .21, 'in', [cube(1, .5, .55, 0, .25, 0, 0x6a4526), paint(new THREE.CylinderGeometry(.275, .275, 1, 10, 1, false, 0, P).rotateZ(P / 2).rotateX(-P / 2).rotateX(P / 2).translate(0, .5, 0), 0x7d5330), ...[-.38, 0, .38].map(x => cube(.06, .56, .58, x, .27, 0, 0x3a3634)), cube(.14, .16, .05, 0, .48, .29, 0xc9a23c)], .55);
  for (const [f, c] of [[.06, 0x4a3a86], [.57, 0x4a3a86]]) stand(0, 6.1, f, 'in', [cube(1.1, 2.3, .03, 0, 3.4 + (f < .1 ? 1.2 : 0), 0, c), cube(1.2, .07, .07, 0, 4.58 + (f < .1 ? 1.2 : 0), .02, 0xc9a23c), ...[0, 1, 2].map(i => cube(.44, .44, .02, 0, 3.6 + (f < .1 ? 1.2 : 0), .03, 0xe0b84a, 0, 0, i * P / 6))], 0);
  // 1: the library
  rug(1, 2.1, 0x2f4a5a, 0xc0a468);
  for (const f of [.21, .33, .45, .57]) stand(1, 3.85, f, 'in', shelf(1.75, 3), .72);
  stand(1, 1.6, .33, 'out', [...shelf(1.9, 1.5)], .75);
  { const [c, h] = candle(.36, 1.3, .1); stand(1, .5, .8, .6, [tube(.1, .07, 1.1, 0, 0, 0, 0x5d3c22, 8), tube(.3, .26, .06, 0, 0, 0, 0x4a2f1c, 10), cube(.8, .05, .5, 0, 1.18, 0, 0x74502e, 0, .35), cube(.33, .05, .42, -.17, 1.24, .01, 0xeee2c2, 0, .35, .08), cube(.33, .05, .42, .17, 1.24, .01, 0xe6d8b4, 0, .35, -.08), ...c], .4, h); }
  { const list = []; for (let i = 0; i < 9; i++) list.push(cube(.5, .05, .08, 0, .3 + i * .3, -i * .06, 0x8a6238)); for (const s of [-1, 1]) list.push(cube(.06, 3, .08, s * .27, 1.5, -.27, 0x6a4526, 0, -.195)); stand(1, 3, .39, 'in', list, .3); }
  for (let i = 0; i < 9; i++) { const y = i * .055; rooms[1].plain.push(cube(.34 - (i % 3) * .03, .05, .26, ...(p => [p[0], T.FH + .03 + y, p[2]])(polar(3.2, .73)), BOOKS[i % 8], i * .7)); } T.things[1].push([PEAK.x + polar(3.2, .73)[0], PEAK.z + polar(3.2, .73)[2], .25]);
  // 2: the workroom
  stand(2, 0, 0, 0, [paint(new THREE.LatheGeometry([[.05, .3], [.5, .36], [.72, .62], [.74, .9], [.62, 1.12], [.7, 1.18], [.66, 1.2]].map(p => new THREE.Vector2(...p)), 18), 0x2c2a30), ...[0, 1, 2].map(i => cube(.09, .5, .09, Math.cos(i * 2.1) * .45, .22, Math.sin(i * 2.1) * .45, 0x201e24)), ...[0, 1, 2, 3, 4].map(i => cube(.7, .13, .13, 0, .08, 0, 0x4a3020, i * 1.26))], .85, [paint(new THREE.CircleGeometry(.62, 18).rotateX(-P / 2).translate(0, 1.08, 0), 0x57e07a), ...[0, 1, 2, 3, 4, 5].map(i => ball(.05 + (i % 3) * .025, Math.cos(i * 2) * .35, 1.09, Math.sin(i * 2) * .35, 0xb4ffc0, 7)), ...[0, 1, 2, 3].map(i => paint(new THREE.ConeGeometry(.1, .3, 5).translate(Math.cos(i * 1.6) * .22, .22, Math.sin(i * 1.6) * .22), 0xff9a34))]);
  for (const f of [.24, .46]) { const list = [cube(2, .08, .7, 0, .9, 0, 0x74502e), ...[-.9, .9].flatMap(x => [-.27, .27].map(z => cube(.08, .88, .08, x, .44, z, 0x4a2f1c))), cube(1.9, .05, .5, 0, .35, 0, 0x5d3c22)]; [0x4fc3e0, 0xe0524f, 0x9a5ae0, 0x5fd06a, 0xf0b83a, 0xe07ab8].forEach((c, i) => list.push(...flask(-.8 + i * .3, .94, (i % 2) * .2 - .1, c, .9 + (i % 3) * .22))); list.push(cube(.4, .06, .3, .8, .97, .12, 0x7a2a22, .4), ball(.09, -.5, .47, 0, 0xe6dcc4, 7)); stand(2, 3.55, f, 'in', list, .8); }
  stand(2, 3.8, .35, 'in', shelf(1.3, 2.6), .6); stand(2, 3.5, .74, 'in', [tube(.34, .4, .8, 0, 0, 0, 0x6a4526, 12), tube(.36, .36, .06, 0, .2, 0, 0x3a3634, 12), tube(.4, .4, .06, 0, .6, 0, 0x3a3634, 12), paint(new THREE.CircleGeometry(.36, 12).rotateX(-P / 2).translate(0, .78, 0), 0x35506e)], .42);
  for (let i = 0; i < 9; i++) { const [x, , z] = polar(1.7 + (i % 3) * .7, i / 9); rooms[2].plain.push(tube(.008, .008, .7, x, T.FH * 3 - .95, z, 0xb0a080, 4), paint(new THREE.ConeGeometry(.12, .4, 6).rotateX(P).translate(x, T.FH * 3 - 1.1, z), [0x5a7a3a, 0x7a8a4a, 0x8a5a7a][i % 3])); }
  // 3: the bedchamber
  rug(3, 2.3, 0x3a3364, 0xd0b070);
  stand(3, 3.0, .39, 'in', [cube(1.5, .3, 2.1, 0, .3, .2, 0x5d3c22), cube(1.42, .22, 2, 0, .54, .2, 0xe9dfc8), cube(1.46, .16, 1.35, 0, .62, .55, 0x4a3a86), cube(1.46, .165, .16, 0, .625, -.06, 0xe0b84a), cube(.95, .16, .36, 0, .72, -.55, 0xf4ecd8), cube(1.6, 1.7, .1, 0, .85, -.88, 0x6a4526), ...[-.74, .74].flatMap(x => [-.84, 1.2].map(z => tube(.06, .05, 2.5, x, 0, z, 0x5d3c22, 7))), cube(1.62, .1, 2.2, 0, 2.5, .18, 0x4a3a86), cube(1.66, .28, .04, 0, 2.36, 1.28, 0x5a4a9a), ...[-.8, .8].map(x => cube(.04, .28, 2.2, x, 2.36, .18, 0x5a4a9a))], 1.15);
  stand(3, 3.7, .22, 'in', [cube(1.15, 2.2, .55, 0, 1.1, 0, 0x6a4526), cube(.5, 1.9, .03, -.27, 1.1, .29, 0x7d5733), cube(.5, 1.9, .03, .27, 1.1, .29, 0x7d5733), ball(.03, -.06, 1.1, .33, 0xc9a23c, 6), ball(.03, .06, 1.1, .33, 0xc9a23c, 6), cube(1.25, .1, .62, 0, 2.24, 0, 0x4a2f1c)], .6);
  { const [c, h] = candle(-.42, .8, -.1); stand(3, 3.4, .72, 'in', [cube(1.2, .07, .6, 0, .78, 0, 0x74502e), ...[-.52, .52].map(x => cube(.07, .78, .5, x, .39, 0, 0x4a2f1c)), cube(.5, .012, .34, .05, .822, .05, 0xeee2c2, .15), ball(.1, .42, .92, -.05, 0xe6dcc4, 9), cube(.03, .012, .03, .4, .9, .06, 0x201814), ...c], .6, h); }
  // 4: the star room
  rooms[4].plain.push(paint(new THREE.CircleGeometry(T.in - .1, 36).rotateX(P / 2).translate(0, top - .24, 0), 0x1c1b46)); for (let i = 0; i < 90; i++) { const r = Math.sqrt(R()) * 4.3, a = R() * 6.3, s = .03 + R() * .05; rooms[4].glow.push(paint(new THREE.PlaneGeometry(s, s).rotateZ(P / 4).rotateX(P / 2).translate(Math.cos(a) * r, top - .26, Math.sin(a) * r), pick([0xfff2c0, 0xffd880, 0xcfe0ff]))); }
  rug(4, 2.6, 0x20204a, 0xc9a23c); stand(4, 0, 0, 0, [tube(.45, .3, .35, 0, 0, 0, 0x8d8794, 12), tube(.06, .05, 1.35, 0, .3, 0, 0xb9964e, 8)], .5);
  { const [c, h] = candle(.5, .86, 0); stand(4, 3.3, .4, 'in', [...table(.7, .86), tube(.16, .1, .12, 0, .86, 0, 0xc9a23c, 10), ...c], .7, [ball(.2, 0, 1.16, 0, 0x9ad0ff, 14), ...h]); }
  stand(4, 3.8, .24, 'in', shelf(1.4, 2.2), .6); stand(4, 3.4, .72, 'in', [cube(1, .05, .7, 0, 1, 0, 0x74502e, 0, .4), ...[-.42, .42].map(x => cube(.06, 1, .5, x, .5, 0, 0x4a2f1c)), cube(.8, .02, .55, 0, 1.04, .01, 0x24305a, 0, .4)], .5);
  // The lookout: a brass spyglass on a stand
  stand(5, 6.9, .2, 'out', [tube(.05, .04, 1.05, 0, 0, 0, 0x5d3c22, 7), ...[0, 1, 2].map(i => cube(.05, .7, .05, Math.cos(i * 2.1) * .18, .3, Math.sin(i * 2.1) * .18, 0x5d3c22, -i * 2.1, 0, -.5)), paint(new THREE.CylinderGeometry(.055, .085, 1, 10).rotateX(P / 2 - .06).translate(0, 1.15, .1), 0xc9a23c), paint(new THREE.CylinderGeometry(.095, .095, .08, 10).rotateX(P / 2 - .06).translate(0, 1.12, .6), 0x8a6a2c)], 0);
  rooms.forEach((r, k) => { if (r.plain.length) add(r.plain, plain, levels[k]); if (r.glow.length) add(r.glow, glow, levels[k], false); });
  // Lamp brackets and the ring each middle lamp hangs from.
  { const iron = []; for (const [r, f, y, k] of TOWER_LAMPS) { const [x, , z] = polar(r, f); if (!r) { iron.push(tube(.012, .012, T.FH - 3.35 - .2, 0, y, 0, 0x201c1a, 5), paint(new THREE.TorusGeometry(.4, .025, 5, 18).rotateX(P / 2).translate(0, y - .1, 0), 0x2a2624), tube(.035, .035, .14, 0, y - .16, 0, 0xf2e6c4, 6)); for (let i = 0; i < 6; i++) iron.push(tube(.022, .022, .1, Math.cos(i * 1.05) * .4, y - .08, Math.sin(i * 1.05) * .4, 0xf2e6c4, 5)); } else iron.push(cube(.3, .04, .04, x * 1.02, y - .14, z * 1.02, 0x201c1a, -ang(f)), tube(.05, .03, .05, x, y - .14, z, 0x2a2624, 6), tube(.022, .022, .09, x, y - .1, z, 0xf2e6c4, 5)); } add(iron, plain, inner, false); }
  // The planets, always turning.
  const orrery = new THREE.Group(); orrery.position.set(0, T.FH * 4 + 1.7, 0); levels[4].add(orrery);
  orrery.add(new THREE.Mesh(ball(.22, 0, 0, 0, 0xffd070, 14), glow)); const planets = [[.45, .06, 0xb0a090, 1.6], [.7, .085, 0xe0a060, 1.1], [.98, .1, 0x5a90d0, .8], [1.25, .08, 0xc8553a, .6], [1.6, .16, 0xd8b080, .35]].map(([r, s, c, v]) => { const g = new THREE.Group(); g.add(new THREE.Mesh(merge([ball(s, r, 0, 0, c, 10), cube(r, .015, .015, r / 2, 0, 0, 0xb9964e), paint(new THREE.TorusGeometry(r, .006, 4, 40).rotateX(P / 2), 0x8a6a2c)]), plain)); g.v = v; orrery.add(g); return g; });
  return { root, inner, levels, planets, skyPane };
})();
function updateTower(time) {
  const p = mine, close = p.x < -80 && Math.hypot(p.x - PEAK.x, p.z - PEAK.z) < 24 && (p.base || 0) > PEAK.H - 9; tower.inner.visible = close; if (!close) return;
  const y = ((p.base || 0) - TOWER.F0) / TOWER.FH; tower.levels.forEach((g, k) => g.visible = p.tower ? k > y - 1.6 && k < y + 1.4 : k < 1);
  if (tower.levels[4].visible) tower.planets.forEach(g => g.rotation.y = time * g.v * .5);
}
