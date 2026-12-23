// ---------- The dark wood and the bare rock of the mountain ----------
{
  const rockTexture = canvasTexture(128, g => {        // speckled stone, light enough to be tinted
    for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const v = 190 + Math.round(Math.sin(x * .19 + Math.sin(y * .11) * 2) * 1.6 + Math.sin(y * .37 + x * .05) * 1.4 + Math.random() * 2 - 1) * 13; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x, y, 2, 2); }
    for (let i = 0; i < 26; i++) { let x = Math.random() * 128, y = Math.random() * 128; g.fillStyle = 'rgba(60,52,46,.55)'; for (let k = 0; k < 9; k++) { g.fillRect(x & ~1, y & ~1, 2, 4); x += Math.random() * 6 - 3; y += 3; } }
  }, true);
  rockTexture.minFilter = THREE.NearestMipmapLinearFilter; rockTexture.generateMipmaps = true;
  const pos = [], col = [], uv = [], idx = [], A = 150, STEP = 9, c = new THREE.Color();
  const crag = (x, y, z) => Math.sin(x * .9 + y * .7) * Math.cos(z * .8 - y * .5) * .7 + Math.sin(x * 2.1 - z * 1.7 + y * 1.3) * .4;
  const columns = f => {                               // the same number of points in every direction, so they can be stitched together
    const s = slice(f), out = [], [a, b] = s.ledges, cliff = (r0, h0, r1, h1) => { for (let i = 1; i < STEP; i++) { const t = i / STEP; out.push([r0 + (r1 - r0) * t, h0 + (h1 - h0) * cliffy(t), 1]); } };
    const top = r => out.push([r, PEAK.H, 0]);
    out.push([s.foot + 3, -.12, 0], [s.foot, 0, 0]); cliff(s.foot, 0, a.r + PEAK.w, a.h); out.push([a.r + PEAK.w, a.h, 2], [a.r - PEAK.w, a.h, 2]);
    if (b) { cliff(a.r - PEAK.w, a.h, b.r + PEAK.w, b.h); out.push([b.r + PEAK.w, b.h, 2], [b.r - PEAK.w, b.h, 2]); cliff(b.r - PEAK.w, b.h, s.edge, PEAK.H); }
    else { cliff(a.r - PEAK.w, a.h, s.edge, PEAK.H); for (let i = 0; i <= STEP; i++) top(s.edge); }
    top(s.edge); top(s.edge * .66); top(s.edge * .33); top(0); return out;
  };
  let rows = 0;
  for (let i = 0; i <= A; i++) {
    const f = Math.min(i / A, .99999), q = PEAK.from + f * TURN, list = columns(f); rows = list.length;
    list.forEach(([r, h, kind], k) => {
      const x = PEAK.x + Math.cos(q) * r, z = PEAK.z + Math.sin(q) * r, n = kind === 1 ? crag(x, h, z) : 0, away = r + n * .9;
      pos.push(PEAK.x + Math.cos(q) * away, h + n * .35, PEAK.z + Math.sin(q) * away); uv.push(q * 32 / 4, (h * 1.1 - r) / 4);
      const m = Math.sin(x * .31 + z * .17) * .5 + Math.sin(z * .43 - x * .12) * .5;
      if (kind === 2) c.set(0x9a7f5c).multiplyScalar(1 + m * .08); else if (kind === 0) c.set(0x5f7a3a).multiplyScalar(.95 + m * .12); else c.set(0x8b8479).lerp(new THREE.Color(0x5f7440), smooth(m + n * .6, .35, .8) * .75).multiplyScalar(.82 + h / PEAK.H * .22);
      col.push(c.r, c.g, c.b);
    });
  }
  for (let i = 0; i < A; i++) for (let k = 0; k < rows - 1; k++) { const p = i * rows + k, q = p + rows; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals();
  const mat = landmark(new THREE.MeshLambertMaterial({ map: rockTexture, vertexColors: true, side: THREE.DoubleSide }));
  const peak = new THREE.Mesh(g, mat); peak.receiveShadow = true; scene.add(peak);
  // Loose boulders: along the outer edge of the path as a kerb, and strewn about the wood.
  aside(4411, () => {
    const stones = [], lump = new THREE.IcosahedronGeometry(.5, 1), p = lump.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + .22 * Math.sin(p.getX(i) * 7 + p.getY(i) * 5) * Math.cos(p.getZ(i) * 6); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .75, p.getZ(i) * k); } lump.computeVertexNormals();
    for (let u = .03; u < PEAK.U - .02; u += .0125 / (1 + u * .1)) { const l = ledge(u), q = PEAK.from + u * TURN; if (rand() < .82) stones.push(matrix(V(PEAK.x + Math.cos(q) * (l.r + PEAK.w - .05), l.h + .02, PEAK.z + Math.sin(q) * (l.r + PEAK.w - .05)), rand() * 6, between(.45, .85))); }
    for (let i = 0; i < 300; i++) { const x = between(NOOK.x0, NOOK.x1), z = between(NOOK.z0, NOOK.z1), s = between(.5, 2.4); if (oldShire(x, z) || !openGround(x, z, 1.6) || nearPeak(x, z, 0)) continue; stones.push(matrix(V(x, 0, z), rand() * 6, s)); if (s > .8) solids.push([x, z, s * .42]); }
    scattered(lump, new THREE.MeshLambertMaterial({ map: rockTexture, color: 0x8d8678 }), stones, true);
  });
}
