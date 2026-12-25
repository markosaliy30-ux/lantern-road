// ---------- Wonders: the Broken Keep on its crag, and what is under it ----------
const KEEP = { ...WPLACE.keep, H: 6, tx: -7, tz: -8.5, tr: 4.6, top: 17, from: .9, turns: 1.42, gap: [.6, .655], hole: { x: -10, x0: -13.6, x1: -5.6, z0: 4, z1: 12.4, mouth: 19.8, high: 3.3, low: 2.5 } };
{
  const K = KEEP, D = K.hole, H = K.H, W = 3.3, wallR = 16.7, stairAt = z => clamp((33 - z) / 14 * H, 0, H);
  const crag = (x, z) => {
    if (Math.abs(x) < 2.5 && z > 17) return stairAt(z);
    if (Math.abs(x - D.x) < 2.3 && z > D.mouth) return 0;
    const r = Math.hypot(x, z), a = Math.atan2(x, z), R = 20.4 + 1.1 * Math.sin(3 * a + 1) + .7 * Math.sin(5 * a + 2) + .5 * Math.sin(11 * a); return r > R + W ? 0 : r < R ? H : H * cliffy((R + W - r) / W);
  };
  const sharpen = (v, n) => Math.round(v * n) / n;
  const wallTop = a => { const q = sharpen(a, 7), v = 2.6 + 2.6 * Math.sin(q * 2.3 + .4) + 1.3 * Math.sin(q * 5.1 + 2); return clamp(sharpen(v, 1.6), .5, 4.4); };      // what is left of the outer wall, by direction (0 is the gate)
  const crown = a => .9 + sharpen(6.2 * Math.max(0, Math.cos(a + 2.5)) ** 2.2, 1.4);      // and of the tower above its last floor
  const winding = (x, z) => { const t = ((Math.atan2(x - K.tx, z - K.tz) - K.from) / 6.2832 % 1 + 1) % 1, out = []; for (let k = t; k <= K.turns; k++) if (k < K.gap[0] || k > K.gap[1]) out.push(H + (K.top - H) * k / K.turns); return out; };
  const inHole = (x, z) => Math.abs(x - D.x) < 1.15 && z > D.z1 - .3 && z < D.mouth + .4 ? D.low : x > D.x0 && x < D.x1 && z > D.z0 && z < D.z1 ? D.high : 0;
  // Things to bump into: [x, z, how wide, from, to]
  const posts = [[-3.9, 17, 2, 0, 13], [3.9, 17, 2, 0, 11], [4.5, 3, .75, H, H + .8], [8.2, 5.2, 1.25, H, H + 1.6], [5.8, -1.3, 1.25, H, H + 1.6], [1.2, 4.9, .6, H, H + .9], [D.x, 7.4, .62, 0, 1], [D.x0 + .7, 4.8, .6, 0, 1.2], [D.x1 - .7, 4.7, .6, 0, 1.2], [D.x, 5.6, .4, 0, 1.4]];
  const solid = (X, y, Z) => {
    const [x, z] = wIn(K, X, Z), r = Math.hypot(x, z), d = Math.hypot(x - K.tx, z - K.tz);
    for (const p of posts) if (y > p[3] - .1 && y < p[4] && Math.hypot(x - p[0], z - p[1]) < p[2]) return true;
    if (Math.abs(x - D.x) < 2.8 && Math.abs(x - D.x) > 1.15 && Math.abs(z - D.mouth - .1) < .55 && y < 3.9) return true;
    if (y < crag(x, z) - .04) return !(y < inHole(x, z));
    if (Math.abs(x) > 2.35 && Math.abs(x) < 3.1 && z > 18.5 && z < 33 && y < stairAt(z) + .85) return true;
    if (d < K.tr && y < K.top) return true; if (d < K.tr && d > 3.75 && y < K.top + crown(Math.atan2(x - K.tx, z - K.tz))) return true;
    if (d < 6.5 && d > K.tr) for (const s of winding(x, z)) if (y < s && y > s - .4) return true;
    if (r > wallR - .65 && r < wallR + .65 && y < H + wallTop(Math.atan2(x, z)) && !(Math.abs(x) < 2.6 && z > 0) && d > 5.4) return true;
    return Math.abs(z + 9.2) < .5 && x > 3.4 && x < 12.4 && y < H + 8 && !(Math.abs(x - 5.2) < .75 && y < H + 2.3);
  };
  const floor = (X, Z, h) => {
    const [x, z] = wIn(K, X, Z), d = Math.hypot(x - K.tx, z - K.tz); let best = -1; const c = crag(x, z), hole = inHole(x, z);
    if (d <= K.tr && h >= K.top) best = K.top; else if (d > K.tr && d < 6.5) for (const s of winding(x, z)) if (s <= h && s > best) best = s;
    if (c <= h && c > best) best = c; if (best < 0) best = hole ? 0 : c; return best;
  };
  STANDS.push({ x: K.x, z: K.z, r: 34, floor, solid });

  aside(6401, () => {
    const { rock, drum, facets, stony, noise } = WK, { put, box } = KIT, R = Math.PI / 2, grey = (a = .75, b = 1.08) => { const v = between(a, b); return new THREE.Color(v, v * .985, v * .95); };
    // The crag: rings of rock, every ring a little out of true.
    const pos = [], idx = [], N = 132, rings = [0, 5, 10, 14, 17, 18.6, 19.6, 20.4, 21, 21.6, 22.2, 22.8, 23.4, 24, 24.7, 25.6, 27];
    rings.forEach((r, k) => { for (let i = 0; i <= N; i++) { const a = i % N / N * 6.2832, q = r + (k > 5 ? .28 * noise(a * 9, k, r) : 0), x = Math.sin(a) * q, z = Math.cos(a) * q; let h = crag(x, z); if (Math.abs(x) < 2.6 && z > 17) h -= .35; else if (h > .1 && h < H) h += noise(x, h, z) * .3; pos.push(x, h <= 0 ? -.3 : Math.min(h, H + (r > 15 ? .1 : 0)), z); if (k && i < N) { const b = k * (N + 1) + i; idx.push(b - N - 1, b, b - N, b - N, b, b + 1); } } });
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx.filter((_, i) => { const t = Math.floor(i / 3) * 3, m = [0, 1, 2].map(k => idx[t + k] * 3), x = m.reduce((s, k) => s + pos[k], 0) / 3, z = m.reduce((s, k) => s + pos[k + 2], 0) / 3, y = m.reduce((s, k) => s + pos[k + 1], 0) / 3; return !(Math.abs(x - D.x) < 1.6 && z > D.mouth - 2.6 && y < 2.9) && y > -.25; })); g = facets(g);
    { const p = g.attributes.position, n = g.attributes.normal, col = [], c = new THREE.Color(), grass = new THREE.Color(0x5b7d34), dirt = new THREE.Color(0x7d6a48); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, flat = smooth(n.getY(i), .72, .93); c.set(0x8b857a).multiplyScalar(.58 + .13 * Math.sin(y * 5.2 + x * .3 + z * .2) + .2 * noise(x, y, z) + .07 * y); if (noise(x * .5, y, z * .5) > .3) c.lerp(grass, .3); if (flat) c.lerp(y > H - .6 && Math.hypot(x, z) < 15.5 && noise(x * .3, 1, z * .3) > -.1 ? dirt : grass, flat * .92); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
    g.applyMatrix4(matrix(V(K.x, 0, K.z), K.turn)); WK.own(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 240);
    // The yard: old turf, worn bare where people walk and round the fire.
    WK.own(WK.mound(K, -18, 18, -18, 18, .75, (x, z) => Math.hypot(x, z) < 17.6 ? H + .03 : 0, (x, z) => { const bare = clamp(1.25 - Math.min(Math.hypot(x - 4.5, z - 3) / 4.2, Math.abs(x + .6 * Math.sin(z * .4)) / 1.9 + (z < 2 ? 1 : 0), Math.abs(Math.hypot(x - K.tx, z - K.tz) - 5.8) / 1.6) + noise(x * .4, 1, z * .4) * .45, 0, 1); return new THREE.Color(1, .92, .85).lerp(new THREE.Color(1.75, .82, .8), bare); }), WK.sward, 200, false);
    WK.at(K, 'keep');
    const ivy = (n, f) => { for (let i = 0; i < n; i++) { const [x, y, z, ry] = f(rand(), rand()), s = between(.5, .95), l = between(.55, 1.05); put('leaf', new THREE.PlaneGeometry(s, s).rotateZ(rand() * 6).rotateX(between(-.35, .1)).rotateY(ry).translate(x, y, z), new THREE.Color(l, l, l)); } };
    ivy(120, (p, q) => { const a = 1.9 + (p - .5) * (2.2 - q * 1.6), r = 2.12 - q * .15; return [-3.9 + Math.sin(a) * r, H + q * 6.6, 17 + Math.cos(a) * r, a]; }); ivy(130, (p, q) => { const a = .3 + (p - .5) * (1.9 - q * 1.2); return [K.tx + Math.sin(a) * 4.72, H + q * 8.5, K.tz + Math.cos(a) * 4.72, a]; });
    for (let i = 0; i < 70; i++) { const a = rand() * 6.28, c = Math.floor(a * 3) / 3, r = 24.6 + rand() * 1.4, x = Math.sin(c + rand() * .12) * r, z = Math.cos(c + rand() * .12) * r, s = between(.7, 1.3), l = between(.6, 1); if (z > 12 && x < 5) continue; put('leaf', new THREE.PlaneGeometry(s, s).rotateX(between(-.4, .4)).rotateY(rand() * 6).translate(x, s * .3, z), new THREE.Color(l, l, l)); }
    // The way up: broad worn steps between low walls.
    for (let i = 0; i < 24; i++) { const z = 33 - (i + .5) * 14 / 24, top = (i + 1) * H / 24 - .06; box('stone', 4.7, 1.1, .62, between(-.05, .05), top - .55, z, 0, 0, grey()); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 32.6 - i * 1.56, t = stairAt(z - .7) + (i % 4 === 2 && s > 0 ? .35 : .75); box('stone', .75, t + .4, 1.62, s * 2.72, t / 2 - .2, z, 0, 0, grey()); if (i % 4 === 0) { box('stone', .95, .35, .95, s * 2.72, t + .12, z, 0, 0, grey(.95, 1.1)); } }
    // The gate: two round towers, one of them half gone, and most of an arch.
    for (const [s, h] of [[-1, 7.4], [1, 5]]) {
      put('stone', drum(2.15, 1.9, h, 18).translate(s * 3.9, H + h / 2 - .5, 17), grey(.92, 1)); if (s < 0) { put('stone', drum(1.9, 2.25, .6, 18).translate(s * 3.9, H + h - .2, 17), grey()); for (let i = 0; i < 9; i++) { const a = i * .7; if (i !== 4 && i !== 5) put('stone', new THREE.BoxGeometry(.7, .8, .45).rotateY(a).translate(s * 3.9 + Math.sin(a) * 2, H + h + .5, 17 + Math.cos(a) * 2), grey()); } }
      else for (let i = 0; i < 12; i++) { const a = i * .5236, t = .3 + Math.abs(noise(a * 3, 1, 2)) * 1.9; put('stone', new THREE.BoxGeometry(.95, t, .5).rotateY(a).translate(s * 3.9 + Math.sin(a) * 1.68, H + h - .5 + t / 2, 17 + Math.cos(a) * 1.68), grey()); }
      box('plain', .16, 1.1, .1, s * 3.9, H + 2.6, 18.98, 0, 0, 0x14110f);
    }
    for (let i = 0; i < 9; i++) { const a = (i / 11 - .02) * Math.PI; if (i < 8) put('stone', new THREE.BoxGeometry(.72, .8, 1.5).rotateZ(-a).translate(-Math.cos(a) * 2.05, H + 2.7 + Math.sin(a) * 2.05, 17), grey()); }
    for (let i = -2; i <= 2; i++) box('plain', .09, 2.6, .09, i * .42 - .55, H + 4.1 - Math.abs(i) * .1, 17, .16, 0, 0x2c2622); for (let i = 0; i < 3; i++) box('plain', 2.1, .08, .09, -.5, H + 3.4 + i * .6, 17.02, .16, 0, 0x2c2622);
    // The outer wall, or what is left of it, with its teeth where it still stands high.
    for (let i = 0, n = 52; i < n; i++) { const a = (i + .5) / n * 6.2832, x = Math.sin(a) * wallR, z = Math.cos(a) * wallR, t = wallTop(a > Math.PI ? a - 6.2832 : a); if (Math.abs(x) < 5.4 && z > 0 || Math.hypot(x - K.tx, z - K.tz) < 5.6) continue; put('stone', new THREE.BoxGeometry(2.14, t + .8, 1.15).rotateY(a).translate(x, H + t / 2 - .4, z), grey(.8, 1)); if (t > 3) put('stone', new THREE.BoxGeometry(.95, .8, .5).rotateY(a).translate(Math.sin(a) * (wallR + .3), H + t + .35, Math.cos(a) * (wallR + .3)), grey()); }
    for (let i = 0; i < 26; i++) { const a = between(.35, 5.9), r = i % 2 ? between(12.6, 15.4) : between(24, 27.5), s = between(.25, .7), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - K.tx, z - K.tz) < 7 || Math.abs(x - D.x) < 3.4 && z > 0) continue; put('stone', new THREE.BoxGeometry(s * 1.5, s, s).rotateY(a * 5).rotateX(between(-.5, .5)).translate(x, (r < 20 ? H : 0) + s * .3, z), grey()); }      // fallen blocks
    // The great tower: broken off at the top like a tooth.
    WK.at(K, 'tower'); const T = [K.tx, K.tz];
    put('stone', drum(5, 4.7, 1.6, 26).translate(T[0], H + .3, T[1]), grey(.8, .85)); put('stone', drum(4.62, 4.5, 11.2, 26, true).translate(T[0], H + 5.5, T[1]), grey(.95, 1)); put('stone', new THREE.CircleGeometry(4.5, 26).rotateX(-R).translate(T[0], K.top - .01, T[1]), grey(.7, .75));
    for (let i = 0, n = 26; i < n; i++) { const a = (i + .5) / n * 6.2832, t = crown(a); for (let y = 0; y < t; y += 1.45) { const h = Math.min(1.45, t - y); put('stone', new THREE.BoxGeometry(1.12, h + .04, .72).rotateY(a).translate(T[0] + Math.sin(a) * 4.15, K.top + y + h / 2, T[1] + Math.cos(a) * 4.15), grey(.8, 1.05)); } }
    for (const [a, y] of [[1.2, 3], [2.2, 6.4], [.1, 8.2], [4.4, 5]]) { put('plain', new THREE.BoxGeometry(.24, 1.3, .2).rotateY(a).translate(T[0] + Math.sin(a) * 4.52, H + y, T[1] + Math.cos(a) * 4.52), 0x120f0d); for (const e of [-1, 1]) put('stone', new THREE.BoxGeometry(1, .26, .3).rotateY(a).translate(T[0] + Math.sin(a) * 4.56, H + y + e * .8, T[1] + Math.cos(a) * 4.56), grey()); }
    for (let i = 0, n = 62; i < n; i++) { const t = (i + .5) / n * K.turns; if (t > K.gap[0] - .008 && t < K.gap[1] + .008) continue; const a = K.from + t * 6.2832, y = H + (K.top - H) * t / K.turns; put('stone', new THREE.BoxGeometry(.98, .3, 1.95).rotateY(a).translate(T[0] + Math.sin(a) * 5.5, y - .1, T[1] + Math.cos(a) * 5.5), grey(.95, 1.15)); if (i % 3 === 0) put('stone', new THREE.BoxGeometry(.4, .7, 1.1).rotateY(a).translate(T[0] + Math.sin(a) * 4.95, y - .55, T[1] + Math.cos(a) * 4.95), grey(.7, .85)); }
    put('wood', drum(.09, .06, 7.6, 7, false, 1).translate(T[0] - 1.6, K.top + 3.8, T[1] - 1.8)); put('plain', new THREE.SphereGeometry(.16, 8, 6).translate(T[0] - 1.6, K.top + 7.7, T[1] - 1.8), 0xd8a83a);
    // One wall of the great hall still stands, with nothing behind its window but sky.
    WK.at(K, 'keep'); const hall = (x, w, y0, y1, l) => box('stone', w, y1 - y0, .8, x, H + (y0 + y1) / 2, -9.2, 0, 0, grey(l, l + .1));
    hall(4, 1.2, 0, 5.6, .85); hall(5.2, 1.4, 2.4, 6.2, .9); hall(6.35, .95, 0, 7, .9); hall(10.7, 1, 0, 7.6, .85); hall(11.7, 1.2, 0, 4.4, .9); hall(8.5, 3.5, 0, 1.8, .85);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI, w = 1.72; put('stone', new THREE.BoxGeometry(.78, .62, .84).rotateZ(R - a).translate(8.5 - Math.cos(a) * w * 1.02, H + 5.4 + Math.sin(a) * w * 1.45, -9.2), grey(.95, 1.12)); } box('stone', .2, 5.2, .3, 8.5, H + 4.3, -9.2, 0, 0, grey()); box('stone', 3.4, .2, .3, 8.5, H + 4.4, -9.2, 0, 0, grey());
    for (const [x, y] of [[6.2, 7.2], [10.9, 7.8]]) box('stone', .7, .6, .8, x, H + y, -9.2, .1, 0, grey());
    // The robbers' camp. They keep watch in turns; at the moment it is nobody's.
    WK.at(K, 'camp', 0, 0, 0, H);
    for (let i = 0; i < 9; i++) { const a = i * .7; put('plain', WK.facets(new THREE.IcosahedronGeometry(.2, 0)).translate(4.5 + Math.sin(a) * .72, .08, 3 + Math.cos(a) * .72), tint(0x77716a, between(.7, 1.1))); } for (let i = 0; i < 5; i++) put('wood', new THREE.CylinderGeometry(.07, .08, .9, 6).rotateZ(1.25).rotateY(i * 1.25).translate(4.5, .14, 3), tint(0x5a4030, between(.6, 1)));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; put('wood', limb(V(4.5 + Math.sin(a) * .8, 0, 3 + Math.cos(a) * .8), V(4.5, 1.75, 3), .035, .03, 5)); } put('plain', new THREE.SphereGeometry(.27, 10, 7).scale(1, .85, 1).translate(4.5, .92, 3), 0x25221f); put('plain', new THREE.CircleGeometry(.22, 10).rotateX(-R).translate(4.5, 1.1, 3), 0x8a5a28); box('plain', .02, .6, .02, 4.5, 1.42, 3, 0, 0, 0x1d1a18);
    for (const [x, z, turn, c] of [[8.2, 5.2, -2.1, 0x9a8a68], [5.8, -1.3, -.35, 0x8a5a44]]) {      // two tents, with somebody's boots sticking out of each
      const f = matrix(V(x, 0, z), turn), lay = (m, g, col) => put(m, g.applyMatrix4(f), col); for (const s of [-1, 1]) lay('plain', new THREE.PlaneGeometry(1.9, 2.7, 3, 6).rotateX(-R).rotateZ(-s).translate(s * .5, .78, 0), tint(c, s > 0 ? 1 : .84));
      lay('wood', new THREE.CylinderGeometry(.04, .04, 3, 6).rotateX(R).translate(0, 1.56, 0)); for (const e of [-1, 1]) lay('wood', new THREE.CylinderGeometry(.04, .04, 1.6, 6).translate(0, .8, e * 1.36));
      for (const e of [-1, 1]) { lay('plain', new THREE.CapsuleGeometry(.075, .32, 3, 7).rotateX(R).translate(e * .13, .1, 1.25), 0x3a2c22); lay('plain', new THREE.CapsuleGeometry(.07, .16, 3, 7).rotateZ(e * -.35).translate(e * .15, .2, 1.5), 0x2a1f18); } lay('plain', new THREE.CapsuleGeometry(.3, .9, 3, 8).rotateX(R).scale(1, .55, 1).translate(0, .16, .4), 0x5b4a3c);
    }
    for (const [x, z, s] of [[1.2, 4.9, .75], [1.75, 5.5, .5], [1.2, 4.9, 0]]) if (s) box('wood', s, s, s, x, s / 2, z, 0, 0, grey()); put('plain', new THREE.SphereGeometry(.26, 8, 6).scale(1, .9, 1).translate(1.15, .95, 4.85), 0xa8895a); put('plain', new THREE.CylinderGeometry(.06, .11, .12, 7).translate(1.15, 1.2, 4.85), 0x8a6a3c); for (let i = 0; i < 7; i++) put('plain', new THREE.CylinderGeometry(.05, .05, .012, 8).translate(1.35 + between(-.2, .25), .77, 5 + between(-.3, .2)), 0xe8b83a);
    put('wood', new THREE.CylinderGeometry(.2, .2, 2.2, 9).rotateX(R).rotateY(.7).translate(3.2, .2, 4.6)); put('wood', new THREE.CylinderGeometry(.18, .18, 1.6, 9).rotateX(R).rotateY(-.9).translate(5.9, .18, 4.4));
    // The way in underneath.
    WK.at(K, 'cellar'); const f = D.mouth + .1; for (const s of [-1, 1]) { box('stone', 1.6, 4, 1, D.x + s * 2, 1.9, f, 0, 0, grey(.8, .9)); for (let i = 0; i < 5; i++) box('stone', .5, 2.9 - i * .5, 1.2, D.x + s * 2.55, 1.2 - i * .2, f + .9 + i * .95, 0, 0, grey(.75, .95)); }
    box('stone', 2.6, 1.3, 1, D.x, 3.35, f, 0, 0, grey(.8, .9)); box('stone', 5.8, .3, 1.25, D.x, 4.1, f, 0, 0, grey(1, 1.1)); for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI; put('stone', new THREE.BoxGeometry(.5, .6, 1.12).rotateZ(R - a).translate(D.x - Math.cos(a) * 1.35, 1.95 + Math.sin(a) * .95, f), grey(1, 1.2)); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box('plain', .06, 2.6, .06, D.x + s * (1.12 + .1 * i), 1.3, f + .55 + .22 * i, 0, 0, 0x2a2420);      // the grille, folded back by somebody strong
    WK.done(240);
    // Inside: its light is painted on, so it is night in there at noon.
    const inner = [], candle = [V(D.x, 1.5, 7.4), V(D.x1 - .3, 2, 8), V(D.x0 + .3, 2, 8), V(D.x, 1.9, 16)];
    const face = (w, h, m, color) => { const q = new THREE.PlaneGeometry(w, h, Math.ceil(w / .33), Math.ceil(h / .33)), p = q.applyMatrix4(m).attributes.position, n = q.attributes.normal, col = [], c = new THREE.Color(), uv = q.attributes.uv; for (let i = 0; i < p.count; i++) { let l = .05; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const e of candle) { const dx = e.x - x, dy = e.y - y, dz = e.z - z, d = Math.hypot(dx, dy, dz); l += Math.max(0, (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / d * .8 + .2) * 1.25 / (.8 + d * d * .42); } l += .5 * smooth(z, 16.5, 20); const day2 = smooth(z, 16, 20); c.set(color).multiplyScalar(l); c.r *= 1.5 - .5 * day2; c.g *= 1.02; c.b *= .55 + .4 * day2; col.push(c.r, c.g, c.b); uv.setXY(i, uv.getX(i) * w * .6, uv.getY(i) * h * .6); } q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); inner.push(q); };
    const cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2, w = D.x1 - D.x0, d = D.z1 - D.z0, h = D.high, M4 = (x, y, z, ry, rx = 0) => matrix(V(x, y, z), ry, 1, rx), pale = 0xffffff, L = D.mouth - D.z1, mz = (D.mouth + D.z1) / 2;
    face(w, d, M4(cx, .015, cz, 0, -R), 0xc8bca8); face(w, d, M4(cx, h, cz, 0, R), pale); face(w, h, M4(cx, h / 2, D.z0, 0), pale); face(d, h, M4(D.x0, h / 2, cz, R), pale); face(d, h, M4(D.x1, h / 2, cz, -R), pale);
    const left = D.x - 1.15 - D.x0, right = D.x1 - D.x - 1.15; face(left, h, M4(D.x0 + left / 2, h / 2, D.z1, Math.PI), pale); face(right, h, M4(D.x1 - right / 2, h / 2, D.z1, Math.PI), pale); face(2.3, h - D.low, M4(D.x, (h + D.low) / 2, D.z1, Math.PI), pale);
    face(2.3, L + .6, M4(D.x, .015, mz + .3, 0, -R), 0xc8bca8); face(2.3, L, M4(D.x, D.low, mz, 0, R), pale); face(L, D.low, M4(D.x - 1.15, D.low / 2, mz, R), pale); face(L, D.low, M4(D.x + 1.15, D.low / 2, mz, -R), pale);
    // Furniture down there, lit the same way.
    const lit3 = (q, color, by = .9) => { q = q.index ? q.toNonIndexed() : q; const p = q.attributes.position, n = q.attributes.normal, c = new THREE.Color(), col = []; for (let i = 0; i < p.count; i++) { let l = .07; for (const e of candle) { const dx = e.x - p.getX(i), dy = e.y - p.getY(i), dz = e.z - p.getZ(i), k = Math.hypot(dx, dy, dz); l += Math.max(0, (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / k * .75 + .25) * by / (.5 + k * k * .4); } c.set(color).multiplyScalar(l); c.r *= 1.4; c.b *= .6; col.push(c.r, c.g, c.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); inner2.push(q); }, inner2 = [];
    lit3(new THREE.CylinderGeometry(.42, .42, .06, 14).translate(D.x, .86, 7.4), 0xb07a48); lit3(new THREE.CylinderGeometry(.36, .33, .85, 12).translate(D.x, .43, 7.4), 0x8a5a34); for (const y of [.2, .66]) lit3(new THREE.CylinderGeometry(.385, .385, .05, 12).translate(D.x, y, 7.4), 0x5a5048); lit3(new THREE.CylinderGeometry(.24, .28, .46, 10).translate(D.x, .23, 8.7), 0x8a5a34); lit3(new THREE.CylinderGeometry(.24, .28, .46, 10).translate(D.x, .23, 6.32), 0x8a5a34);
    lit3(new THREE.CylinderGeometry(.03, .035, .16, 7).translate(D.x - .26, .97, 7.2), 0xf0e4c0, 1.4); for (const s of [-1, 1]) { const x = s > 0 ? D.x1 : D.x0; lit3(limb(V(x, 1.45, 8), V(x - s * .3, 1.75, 8), .035, .05, 6), 0x6a4426); }
    for (const [x, z, a] of [[D.x0 + .7, 4.8, .3], [D.x1 - .7, 4.7, -.5]]) { lit3(new THREE.BoxGeometry(1, .5, .62).rotateY(a).translate(x, .25, z), 0x7a5030); lit3(new THREE.CylinderGeometry(.32, .32, 1, 10, 1, false, 0, Math.PI).rotateZ(R).rotateY(a).translate(x, .5, z), 0x8a5a34); }
    for (let i = 0; i < 46; i++) { const e = between(0, 1), x = i % 2 ? D.x0 + .5 + e * 1.2 : D.x1 - .5 - e * 1.3; lit3(new THREE.CylinderGeometry(.05, .05, .015, 7).rotateX(between(-.3, .3)).translate(x, .03 + (i % 5) * .012, 5.4 + between(-.2, .8)), 0xffcf4a, 1.6); }      // two hundred years of winnings
    for (const [x, z] of [[D.x1 - .25, 11.4], [D.x0 + .25, 10.8]]) for (let i = 0; i < 9; i++) lit3(new THREE.TorusGeometry(.055, .014, 4, 8).rotateY(i % 2 * R).translate(x, 2.2 - i * .09, z), 0x8a8478);
    const both2 = [merge(inner), merge(inner2)].map(q => q.applyMatrix4(matrix(V(K.x, 0, K.z), K.turn))); WK.own(both2[0], new THREE.MeshBasicMaterial({ map: townMaterials.stone.map, vertexColors: true }), 60, false); WK.own(both2[1], new THREE.MeshBasicMaterial({ vertexColors: true }), 50, false);
    // Banner, fires and lights.
    const flag = WK.cloth(4.6, 1.7, 12, 3, (x, y) => Math.abs(y) < .28 || Math.abs(x + 1.1) < .28 ? 0xe8dcc0 : 0x9a2a20, u => .05 + u * .55), q = flag.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) / 4.6 + .5; q.setY(i, q.getY(i) * (1 - .35 * u) + (u > .97 ? noise(q.getY(i) * 9, 1, 2) * .3 : 0) - u * .7); if (u > .97) q.setX(i, q.getX(i) - Math.abs(noise(q.getY(i) * 7, 3, 1)) * .8); }
    flag.computeVertexNormals(); WK.own(flag.translate(2.3, K.top + 6.6, 0).rotateY(-.6).translate(T[0] - 1.6, 0, T[1] - 1.8).applyMatrix4(matrix(V(K.x, 0, K.z), K.turn)), WK.flutter, 240);
    const o = (x, y, z) => { const [X, Z] = wOut(K, x, z); return [X, y, Z]; }; WK.flame(...o(4.5, H + .15, 3), 1.25, 150); for (const s of [-1, 1]) WK.flame(...o(s > 0 ? D.x1 - .3 : D.x0 + .3, 1.75, 8), .42, 50); WK.flame(...o(D.x - .26, 1.04, 7.2), .16, 40);
    KEEP.glow = WK.glows([[...o(4.5, H + .7, 3), 4.6, 0xb05018, 1], [...o(D.x, 1.5, 7.4), 1.6, 0x7a3a10, 1], [...o(D.x1 - .3, 2, 8), 1.7, 0x8a4212, 1], [...o(D.x0 + .3, 2, 8), 1.7, 0x8a4212, 1], [...o(D.x, 1.6, 15), 2.2, 0x5a2a0c, 1]], 170);
  });
}
