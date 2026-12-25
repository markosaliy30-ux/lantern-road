// ---------- Hills walling in the map ----------
{
  const bump = (a, b) => Math.sin(a * .19 + b * .07) * .5 + Math.sin(a * .083 - b * .13 + 2) * .35 + Math.sin(a * .41 + b * .23) * .15;
  const OUT = [0, 1.2, 3, 5.5, 8.5, 12, 16, 21, 27], RISE = [-.15, 1.3, 3.2, 5.2, 7, 8.6, 9.4, 8, 3];
  const height = (i, u) => i === 0 ? RISE[0] : RISE[i] * (1 + .38 * bump(u, i * 4)) + bump(u * 2.3, i * 9) * .7;
  const mat = turf(new THREE.MeshLambertMaterial({ map: turfTexture, vertexColors: true, side: THREE.DoubleSide }));
  const green = new THREE.Color(.95, .95, .9), dry = new THREE.Color(1.5, 1.12, .8), rock = new THREE.Color(1.75, 1.0, 1.35), c = new THREE.Color();
  const firs = [], oaks = [];
  // Each corner of the outline is pushed outward along its own diagonal, so any right-angled shape can be walled in.
  const sides = RIM.map((p, i) => { const q = RIM[(i + 1) % RIM.length]; return { p, q, l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }), way = s => [(s.q[0] - s.p[0]) / s.l, (s.q[1] - s.p[1]) / s.l];
  // Between the dark wood and the lake there are only 8 m: the hills there shrink to one low wooded bank.
  const push = i => { const a = way(sides[(i + RIM.length - 1) % RIM.length]), b = way(sides[i % RIM.length]); return [a[1] + b[1], -a[0] - b[0]]; };
  const around = sides.reduce((n, s) => n + s.l, 0) / 1.6; let gone = 0;
  for (let side = 0; side < sides.length; side++) {
    const { p: P, q: T, l } = sides[side], N = Math.round(l / 2.8), o0 = push(side), o1 = push(side + 1), start = gone; gone += l / 1.6;
    const nick = (x, z) => x < -298 ? smooth(Math.abs(z + 36), 3.4, 11) : x > 130 ? smooth(Math.abs(z + 8), 5.5, 17) : 1;      // the ways into the gorge and into the east country are cut through them
    const place = (i, k) => { const p = rough(i, k), n = nick(p.x, p.z); if (n < 1) p.y = p.y * n - .5 * (1 - n); if (i === 8 && (p.x < -312 || p.x > 146 || p.z < -272)) p.y = -1.2; return p; };      // their backs, seen from the gorge, come down to the ground
    const rough = (i, k) => {                          // ring i, step k along this side
      const t = k / N, low = (c, o) => { const near = Math.abs(c[1] + 64) < 5; return [c[0] + o[0] * (near && c[0] === SHIRE.x0 ? 4.6 * i / 8 : OUT[i]), c[1] + o[1] * (near && c[0] !== MERE.x0 ? 4.6 * i / 8 : OUT[i])]; }, [x0, z0] = low(P, o0), [x1, z1] = low(T, o1), tall = Math.max(P[0], T[0]) < -80 || Math.max(P[1], T[1]) < -100 ? 1.35 : 1;
      const h = height(i, (start + t * l / 1.6) % around), x = x0 + (x1 - x0) * t; let z = z0 + (z1 - z0) * t;
      if (Math.abs(P[1] + 64) > 5 || Math.abs(T[1] + 64) > 5) return V(x, h * (i ? 1 + (tall - 1) * Math.sin(t * Math.PI) : 1), z);
      if (P[1] === T[1] && P[1] === MERE.z0) z = Math.max(z, MERE.z0 - 4.6 * i / 8 - Math.max(0, -278 - x));
      const k2 = 1 - smooth(-278 - x, 0, 16);          // out to the west the bank climbs into the ordinary hills
      return V(x, h * (1 - k2) + (i ? Math.sin(i / 8 * 1.7) * 3.3 * (1 + .3 * bump(x, 3)) : RISE[0]) * k2, z);
    };
    const pos = [], col = [], uv = [], idx = [];
    for (let i = 0; i < OUT.length; i++) for (let k = 0; k <= N; k++) {
      const p = place(i, k); pos.push(p.x, p.y, p.z); uv.push((P[0] === T[0] ? p.z : p.x), OUT[i] * 1.25);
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
    for (let n = 0; n < l * 1.35; n++) {                    // woods on the slopes
      const i = 1 + Math.floor(rand() * 6), k = Math.floor(rand() * N), t = rand(), s = rand();
      const p = place(i, k).lerp(place(i, k + 1), t).lerp(place(i + 1, k).lerp(place(i + 1, k + 1), t), s);
      const kind = rand() < .6 ? firs : oaks, m = matrix(p.add(V(0, -.2, 0)), rand() * 6, between(.7, 1.35)); if ((p.x > -298 || Math.abs(p.z + 36) > 8) && (p.x < 130 || Math.abs(p.z + 8) > 11)) kind.push(m);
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
  const leafy = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), vary = (x, z) => { const n = Math.sin(x * 7.1 + z * 3.3); return new THREE.Color(1 + n * .2, 1 + n * .08, .9 - n * .1); };
  leafy.onBeforeCompile = seeThrough;
  forest.push({ plain: [[fir, leafy, true]], list: firs, tint: vary, tone: 0x5c7a58, middle: 1.6, hill: true }, { plain: [[crown, leafy, true]], list: oaks, tint: vary, tone: 0x7c8a50, middle: 1.7, hill: true });
}

// Rolling country beyond the hills. Only seen, and only drawn, from the wizard's lookout.
const beyond = (() => {
  const g = new THREE.PlaneGeometry(2200, 2200, 88, 88).rotateX(-Math.PI / 2).translate(-70, 0, -90), p = g.attributes.position, c = [], a = new THREE.Color(0x4f7030), b = new THREE.Color(0x7d8445), d = new THREE.Color(0x2c4a24), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), n = Math.sin(x * .013 + z * .007) + Math.sin(z * .017 - x * .006 + 2) * .8 + Math.sin(x * .031 + z * .027) * .4;
    p.setY(i, inLand(x, z, -52) || x > 100 && x < 990 && z > -680 && z < 420 || z < -290 && z > -680 && x > -330 && x < 990 || x < -300 && Math.hypot(x + 600, z + 60) < 430 ? -14 : 3 + n * 9); t.copy(a).lerp(b, smooth(Math.sin(x * .05 + z * .03) + Math.sin(z * .06), .4, 1.2)).lerp(d, smooth(Math.sin(x * .041 - z * .037) + Math.sin(x * .02 + 4), .3, 1)); c.push(t.r, t.g, t.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.visible = false; scene.add(m); return m;
})();


seed = 220554151;                                     // and the town
