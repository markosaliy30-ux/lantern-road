// ---------- Hills walling in the map ----------
{
  const bump = (a, b) => Math.sin(a * .19 + b * .07) * .5 + Math.sin(a * .083 - b * .13 + 2) * .35 + Math.sin(a * .41 + b * .23) * .15;
  const OUT = [0, 1.2, 3, 5.5, 8.5, 12, 16, 21, 27], RISE = [-.15, 1.3, 3.2, 5.2, 7, 8.6, 9.4, 8, 3];
  const height = (i, u) => i === 0 ? RISE[0] : RISE[i] * (1 + .38 * bump(u, i * 4)) + bump(u * 2.3, i * 9) * .7;
  const N = 96, mat = turf(new THREE.MeshLambertMaterial({ map: turfTexture, vertexColors: true, side: THREE.DoubleSide }));
  const green = new THREE.Color(.95, .95, .9), dry = new THREE.Color(1.5, 1.12, .8), rock = new THREE.Color(1.75, 1.0, 1.35), c = new THREE.Color();
  const firs = [], oaks = [];
  for (let side = 0; side < 4; side++) {
    const cx = (LAND.x0 + LAND.x1) / 2, cz = (LAND.z0 + LAND.z1) / 2;
    const place = (i, k) => {                          // ring i, step k along this side
      const X = (LAND.x1 - LAND.x0) / 2 + OUT[i], Z = (LAND.z1 - LAND.z0) / 2 + OUT[i], t = k / N * 2 - 1, y = height(i, (side * N * 2 + k * 2) % (N * 8));
      return V(cx + [t * X, -X, -t * X, X][side], y, cz + [-Z, -t * Z, Z, t * Z][side]);
    };
    const pos = [], col = [], uv = [], idx = [];
    for (let i = 0; i < OUT.length; i++) for (let k = 0; k <= N; k++) {
      const p = place(i, k); pos.push(p.x, p.y, p.z); uv.push((side % 2 ? p.z : p.x), OUT[i] * 1.25);
      const n = bump(p.x * 1.7, p.z * 1.7);
      c.copy(green).lerp(dry, clamp(n + p.y / 18, 0, 1)).lerp(rock, smooth(n + bump(p.z, p.x) * .6 + (i > 0 && i < 4 ? .25 : 0), .5, .85));
      col.push(c.r, c.g, c.b);
      if (i < OUT.length - 1 && k < N) { const q = i * (N + 1) + k; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, mat));
    for (let n = 0; n < 380; n++) {                    // woods on the slopes
      const i = 1 + Math.floor(rand() * 6), k = Math.floor(rand() * N), t = rand(), s = rand();
      const p = place(i, k).lerp(place(i, k + 1), t).lerp(place(i + 1, k).lerp(place(i + 1, k + 1), t), s);
      (rand() < .6 ? firs : oaks).push(matrix(p.add(V(0, -.2, 0)), rand() * 6, between(.7, 1.35)));
    }
  }
  // Woods on the slopes: ragged firs and lumpy crowns, light enough to draw by the hundred.
  const shade = (g, low, high, top) => paint(g, (x, y, z) => new THREE.Color(low).lerp(new THREE.Color(high), clamp(y / top + Math.sin(x * 19 + z * 23 + y * 11) * .16, 0, 1)));
  const fir = merge([0, 1, 2, 3, 4].map(i => {
    const r = 1.05 - i * .2, g = new THREE.ConeGeometry(r, 1.05, 12, 1, true), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const f = k % 2 ? 1.12 : .74; p.setXYZ(k, p.getX(k) * f, p.getY(k) - (k % 2 ? .12 : 0), p.getZ(k) * f); }
    g.computeVertexNormals();
    return shade(g.rotateY(i * .7).translate(0, .85 + i * .56, 0), 0x14281a, 0x3a5a34, 4.2);
  }).concat(paint(new THREE.CylinderGeometry(.07, .12, .7, 5, 1, true).translate(0, .2, 0), 0x3a2a1c)));
  const crown = merge([[0, 2.1, 0, .85], [.62, 1.65, .2, .62], [-.58, 1.75, -.25, .66], [.1, 1.6, -.6, .6], [-.1, 1.55, .62, .58]].map(([x, y, z, r]) => {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const f = 1 + .16 * Math.sin(p.getX(k) * 13 + p.getY(k) * 17) * Math.cos(p.getZ(k) * 15 + x * 9); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * .85, p.getZ(k) * f); }
    g.computeVertexNormals();
    return shade(g.translate(x, y, z), 0x1f3816, 0x64803a, 3);
  }).concat(paint(new THREE.CylinderGeometry(.09, .15, 1.4, 5, 1, true).translate(0, .7, 0), 0x3d2d1e)));
  const plainFir = merge([0, 1, 2].map(i => shade(new THREE.ConeGeometry(1.05 - i * .28, 1.5, 6, 1, true).translate(0, 1.05 + i * .85, 0), 0x14281a, 0x33502f, 4.2)));
  const plainCrown = merge([[0, 2, 0, 1], [.55, 1.6, .2, .7], [-.5, 1.65, -.25, .72]].map(([x, y, z, r]) => shade(new THREE.IcosahedronGeometry(r, 0).scale(1, .85, 1).translate(x, y, z), 0x1f3816, 0x5a763a, 3)));
  const leafy = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), vary = (x, z) => { const n = Math.sin(x * 7.1 + z * 3.3); return new THREE.Color(1 + n * .2, 1 + n * .08, .9 - n * .1); };
  const before = far.length;
  scattered(fir, leafy, firs, false, plainFir, vary); scattered(crown, leafy, oaks, false, plainCrown, vary);
  for (const m of far.slice(before)) { m.receiveShadow = false; m.userData.range = 95; }   // too far away for shadows to reach
}


seed = 220554151;                                     // and the town
