// ---------- Rocks of the east: crags on the fells, the cliff at the falls, stones in the river ----------
// Solid things to walk round. All rocks within 96 m are one draw.
const cragMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: new THREE.Color(1.4, 1.38, 1.32), map: canvasTexture(64, g => {
  let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { const n = r() + .35 * Math.sin(y * .59 + Math.sin(x * .2) * 1.2); g.fillStyle = n < .12 ? '#97928a' : n < .3 ? '#aeaaa0' : n > .98 ? '#e8e3d6' : '#c9c4b8'; g.fillRect(x, y, 2, 2); }
  g.fillStyle = '#75716a'; for (let i = 0; i < 9; i++) { let x = Math.floor(r() * 32) * 2, y = Math.floor(r() * 32) * 2; for (let k = 0; k < 11; k++) { g.fillRect(x % 64, y % 64, 2, 2); if (r() < .3) y += 2; else x += 2; } }
}, true) });
const crags = [];
aside(60913, () => {
  const cells = new Map(), v = V(0, 0, 0), c = new THREE.Color(), moss = new THREE.Color(0x5c7034), pale = new THREE.Color(0x9b968a), dark = new THREE.Color(0x5d5a53);
  const kinds = [0, 1, 2, 3].map(k => {                // a few shapes, cut square and worn, used again at every size
    const g = (k < 3 ? new THREE.BoxGeometry(2, 2, 2, 2, 3, 2) : new THREE.IcosahedronGeometry(1.1, 1)), q = g.index ? g.toNonIndexed() : g, p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = knolls(v.x * 1.3 + k * 9.1, v.y * 1.3 + v.z * 2.1 + k * 5), t = 1 - .17 * (v.y + 1), step = 1 + .1 * Math.sin(v.y * 7 + k * 2); p.setXYZ(i, v.x * t * step * (1 + n * .24), v.y * (1 + knolls(v.x + k * 3, v.z + 7) * .22), v.z * t * step * (1 - n * .24)); }
    q.computeVertexNormals(); return q;
  });
  const rock = (x, z, w, h, d, turn = rand() * 6, up = 0) => {      // half its width, whole height, half its depth
    const id = Math.floor(x / 96) + ',' + Math.floor(z / 96), g = kinds[Math.floor(rand() * 4)].clone(), p = g.attributes.position, tone = between(.8, 1.12), col = [], uv = [], n0 = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const a = Math.floor(i / 3) * 3, y = p.getY(i), top = n0.getY(i); c.copy(dark).lerp(pale, clamp((y + 1) * .55, 0, 1)).multiplyScalar(tone); if (top > .6 && (a * 7 + Math.floor(x)) % 3 && h > .7) c.lerp(moss, .75); col.push(c.r, c.g, c.b);
      uv.push((Math.abs(n0.getX(i)) > .6 ? p.getZ(i) * d : p.getX(i) * w) * .3, (Math.abs(top) > .7 ? p.getZ(i) * d : y * h * .5) * .3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.applyMatrix4(matrix(V(x, h * .5 - h * .16 + up, z), turn, V(w, h * .58, d))); (cells.get(id) || cells.set(id, []).get(id)).push(g);
  };
  const solid = (x, z, r) => solids.push([x, z, r]), clear = (x, z, m) => !treeWithin(x, z, Math.min(5.5, m + .7)) && roadGap(x, z) > 3 + m && riverGap(x, z) > 2 + m && !siteAt(x, z, m) && !nookAt(x, z, m) && !farmAt(x, z, m) && !EAST_PATHS.some(p => p.path.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.6 + m));      // hook: nature (treeWithin)
  const slab = (x, z, w, h, d, turn) => {              // a long rock, kept out of with a row of circles
    rock(x, z, w, h, d, turn); const r = d * .92, n = Math.max(1, Math.ceil((w - r) / (r * .9))); for (let i = -n; i <= n; i++) { const u = i / n * Math.max(0, w - r); solid(x + Math.cos(turn) * u, z - Math.sin(turn) * u, r); }
  };
  // Along the borders: broken cliffs where the ground gets too steep, with wooded gaps between them.
  const edge = (x0, z0, x1, z1, nx, nz) => {
    const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l; for (let d = 4; d < l; d += between(7, 12)) {
      const x = x0 + ux * d, z = z0 + uz * d, m = knolls(x / 46, z / 46 + 3); if (m < -.25 || Math.abs(z + 8) < 13 && x < 200 || riverGap(x, z) < 12) continue;
      const big = 1.6 + 1.6 * smooth(m, -.2, .6), off = between(-3.6, .8); slab(x + nx * off, z + nz * off, big * between(1.4, 2), big * between(1.5, 2.3), big * between(.75, 1), -Math.atan2(uz, ux) + between(-.3, .3));
    }
  };
  { const M = MARCH.march, F = MARCH.fells; edge(F.x0, M.z0, M.x1, M.z0, 0, -1); edge(M.x1, M.z0, M.x1, M.z1, 1, 0); edge(M.x0, M.z1, M.x1, M.z1, 0, 1); edge(M.x0, F.z1, M.x0, M.z1, -1, 0); edge(F.x0, F.z1, M.x0, F.z1, 0, 1); edge(F.x0, M.z0, F.x0, F.z1, -1, 0); }
  // Crags round the tops of the hills: a crown for the fells, a few stones on the downs.
  for (const [, x, z, high, foot] of EAST_HILLS) {
    const wildTop = z < -380; for (let i = 0; i < (wildTop ? 11 : 4); i++) { const a = rand() * TURN, r = between(7, foot * (wildTop ? .5 : .3)), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, s = wildTop ? between(1, 2.5) : between(.6, 1.2); if (!inEast(X, Z, 3) || !clear(X, Z, s * 1.4)) continue; slab(X, Z, s * between(1.1, 1.7), s * between(1.3, 2.4), s, rand() * 6); rock(X + s * 2, Z + s, s * .5, s * .6, s * .45); }
  }
  // Outcrops where the fells are steep.
  for (let i = 0, n = 0; i < 2600 && n < 90; i++) { const x = between(-272, 876), z = between(-590, -340), k = Math.hypot(rise(x + 2, z) - rise(x - 2, z), rise(x, z + 2) - rise(x, z - 2)) / 4; if (k < .5 || !clear(x, z, 3)) continue; const s = between(.8, 2.1); n++; slab(x, z, s * 1.6, s * between(1.2, 1.9), s, -Math.atan2(rise(x, z + 2) - rise(x, z - 2), rise(x + 2, z) - rise(x - 2, z)) + Math.PI / 2); }
  // The falls: walls of rock on either side of the water, and boulders in the pool.
  { const p = EAST_RIVER.path.find(q => q[1] > FALLS.lip + 2); for (let e = 5.6; e < 40; e += 3.6) for (const s of [-1, 1]) { const x = p[0] + s * e, lip = rise(x, FALLS.lip - 3), low = rise(x, FALLS.foot + 2.5), tall = Math.max(3, lip - low); if (tall < 5 && e > 20) continue; const z = FALLS.lip + 2.4 + between(-.6, .6), foot = rise(x, z); rock(x, z, between(2.2, 2.8), tall + between(.5, 2.5), between(2.3, 3), between(-.25, .25), low - foot - 1); solid(x, z + 1.2, 2.6); if (rand() < .7) rock(x + between(-1, 1), z + between(2.8, 4), 1.4, between(2, 5), 1.3, rand() * 6, -.6); } }
  // In the river: heights here are the water's, not the bed's.
  for (const [x, z, s, top] of riverStuff.rocks) { const up = top - rise(x, z); if (s < 0) rock(x, z, -s, .55, -s * .85, rand() * 6, up - .34); else rock(x, z, s, s * 1.25 + up * .8, s * .85, rand() * 6, -.1); }
  for (const list of cells.values()) {
    const g = mergeGeometries(list), m = new THREE.Mesh(g, cragMat); g.computeBoundingSphere(); g.boundingSphere.radius += 6; m.boundingSphere = g.boundingSphere; m.userData.range = 330; m.userData.burn = 'soot'; m.receiveShadow = true; crags.push(m); scene.add(m); far.push(m);
  }
});
