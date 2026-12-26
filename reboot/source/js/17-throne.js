// ---------- The throne: stone swords grown together into a crown, his cross in the middle, wax and scars ----------
const dustier = new THREE.Color(), throneTone = (c, x, y, z, nx, ny) => { c.multiplyScalar(.8 + .4 * speck(x * 1.7 + 40, y * 1.3 + z + 90, 64)); if (ny > .55) c.lerp(dustier.set(0x8d8576), .3); c.multiplyScalar(1 - .25 * smooth(y, 4.2, 8.6)); };
const throneStone = new Bag(1.5, throneTone), wreck = newKit();      // wreck: iron, wax, bones and leather of throne and dead together, so that they cost one draw each
// A sword of stone: m = its foot, +y to the point. w: half width, th: half thickness, snap: share that broke off, hilt: with guard, grip and pommel below the foot
function stoneSword(m, len, w, th, { snap = 0, hilt = false, col = 0x5a5757 } = {}) {
  const B = throneStone, n = Math.max(4, Math.round(len * 1.7)), L = len * (1 - snap), c = mix3(col, hilt ? 0x9a9080 : rand() < .5 ? 0x3f3d40 : 0x77716a, rand() * .5), ou = rand() * 5; let last = null, old = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n * (1 - snap), y = i / n * L, chip = () => i && i < n && rand() < .2 ? .7 + rand() * .2 : 1, point = t < .86 ? 1 : Math.max(.03, 1 - (t - .86) / .14), k = w * point * (1 - Math.min(t, .86) * .38), h = th * point * (1 - Math.min(t, .86) * .3), g = k * .3, jag = () => i === n && snap ? (rand() - .5) * w * 1.6 : 0;
    const own = [[-k * chip(), y + jag(), 0], [-g, y + jag(), h], [0, y + jag(), h * .62], [g, y + jag(), h], [k * chip(), y + jag(), 0], [g, y + jag(), -h], [-g, y + jag(), -h]], now = own.map(p => V(...p).applyMatrix4(m).toArray());
    if (last) for (let j = 0; j < 7; j++) { const e = (j + 1) % 7; B.quad(last[j], last[e], now[e], now[j], c.clone().multiplyScalar(j === 1 || j === 2 ? .7 : j === 5 ? .85 : 1), [old[j], old[e], own[e], own[j]], ou, 0); }
    last = now; old = own;
  }
  if (snap) { const mid = [0, 1, 2].map(a => last.reduce((s, p) => s + p[a], 0) / 7); for (let j = 0; j < 7; j++) B.tri(last[j], last[(j + 1) % 7], mid, mix3(c, 0xc9c2b2, .55)); }
  if (hilt) {
    B.block(under(m, 0, -w * .3, 0), w * 5.6, w * .62, th * 2.6, c, w * .1, w * .08); for (const s of [-1, 1]) B.block(under(m, s * w * 2.7, -w * .22, 0, 0, 0, s * -.12), w * .8, w * .95, th * 2.9, c, w * .13, w * .06);
    B.add(turned([[w * .3, -w * 3.6], [w * .42, -w * 2.4], [w * .36, -w * .4]], 9), m, c); for (let k = 0; k < 4; k++) B.add(new THREE.TorusGeometry(w * .39, w * .06, 4, 9), under(m, 0, -w * (.9 + k * .7), 0, 0, R), c);
    B.add(new THREE.SphereGeometry(w * .72, 10, 7), under(m, 0, -w * 4.1, 0, 0, 0, 0, V(1, 1, .72)), c);
  }
}
// A crack: a dark thin line that dies out, on a surface with normal n
function crackLine(from, to, n, w, wild = .05) {
  const a = V(...from), b = V(...to), N = V(...n), s = b.clone().sub(a).cross(N).normalize(), k = 9, dark = new THREE.Color(0x0d0b0a), p = Array.from({ length: k + 1 }, (_, i) => a.clone().lerp(b, i / k).addScaledVector(s, i && i < k ? (rand() - .5) * 2 * wild : 0).addScaledVector(N, .005)), wide = i => w * Math.sin(Math.PI * (i + .35) / (k + 1.2));
  for (let i = 0; i < k; i++) { const q = [[i, -1], [i, 1], [i + 1, 1], [i + 1, -1]].map(([j, d]) => p[j].clone().addScaledVector(s, d * wide(j)).toArray()); throneStone.quad(...q.reverse(), dark); }
}
const waxRun = (x, y, z, l, w = .02) => { for (const [d, r, h] of [[l / 2, w, l / 2], [l, w * 1.25, w * 1.5]]) wreck.bone.add(new THREE.SphereGeometry(1, 6, 5), M4(x, y - d + .01, z + .003, 0, 0, 0, V(r, h, w * .5)), 0xcdbd92); };
// Painted shield faces, four in one picture: white and red, the king's own in gold, red and white, quartered. They lie over the plain shield of 12-props.js.
const SHIELDS = canvasTexture(1024, (g, S) => aside(907, () => { for (let k = 0; k < 4; k++) {
  g.save(); g.translate((k % 2) * 512, Math.floor(k / 2) * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); const field = ['#a89c80', '#c6bb9d', '#6e2219', '#9a8f76'][k], mark = ['#6f241a', '#a5792a', '#b5a987', '#2f3848'][k]; g.fillStyle = field; g.fillRect(0, 0, 512, 512); if (k === 3) { g.fillStyle = '#54201a'; g.fillRect(0, 0, 256, 210); g.fillRect(256, 210, 256, 302); }
  for (let i = 0; i < 512; i += 2) { g.fillStyle = `rgba(50,36,20,${rand() * .12})`; g.fillRect(i, 0, 1 + rand() * 2, 512); }
  const cross = (s, w, col, up = 0) => { g.save(); g.translate(256, 205 + up); g.scale(s, s); g.fillStyle = col; g.beginPath(); cruxShape(150, w).getPoints().forEach((p, i) => i ? g.lineTo(p.x * 1.25, -p.y) : g.moveTo(p.x * 1.25, -p.y)); g.fill(); g.restore(); }; if (k < 3) { cross(1.1, 56, 'rgba(30,18,8,.55)', 4); cross(1.05, 52, mark); if (k === 1) { cross(.86, 26, '#d2ab56'); cross(.8, 16, '#7f2a1c'); g.fillStyle = '#7f2a1c'; for (const [x, y] of [[-105, -100], [105, -100], [-105, 95], [105, 95]]) { g.beginPath(); g.moveTo(256 + x, 205 + y - 26); g.lineTo(256 + x + 17, 205 + y); g.lineTo(256 + x, 205 + y + 26); g.lineTo(256 + x - 17, 205 + y); g.fill(); } } }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,28,16,${.06 + rand() * .12})`; g.beginPath(); g.ellipse(rand() * 512, rand() * 512, 10 + rand() * 60, 8 + rand() * 40, rand() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 46; i++) { const x = rand() * 512, y = rand() * 512, r = 3 + rand() ** 2 * 30; for (const [m, c] of [[1.25, 'rgba(35,24,14,.7)'], [1, '#4f3a24']]) { g.fillStyle = c; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q / 8 * TURN, t = r * m * (.6 + .5 * Math.sin(q * 2.7 + i)); g.lineTo(x + Math.cos(a) * t, y + Math.sin(a) * t * .8); } g.fill(); } }
  for (let i = 0; i < 15; i++) { const x = rand() * 512, y = rand() * 400, a = rand() * 3, l = 30 + rand() * 170, X = Math.cos(a) * l, Y = Math.sin(a) * l; g.strokeStyle = 'rgba(20,13,8,.85)'; g.lineWidth = 2 + rand() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + X, y + Y); g.stroke(); g.strokeStyle = 'rgba(214,196,150,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 3, y - 3); g.lineTo(x + X + 2, y + Y - 3); g.stroke(); }
  g.restore(); } })), shieldFaces = new Bag(1);
function paintedShield(kit, m, size, k) {
  const none = { quad() {}, add() {}, vert() {}, tri() {} }; shield({ ...kit, leather: none, shield: none }, m, size, { bite: 0 }); const nx = 10, ny = 14, W = .305 * size, H = .42 * size, n = V(0, 0, 0), P = (i, j) => { const y = j / ny, half = y < .45 ? 1 : Math.cos((y - .45) / .55 * R * .98) ** .8, x = (i / nx * 2 - 1) * half; const p = V(x * W, (.42 - y) * H * 2, -(x * x) * .085 * size + .007).applyMatrix4(m); n.set(x * .5, .02 * Math.sin(i + j * 2), 1).transformDirection(m); return [p.x, p.y, p.z, n.x, n.y, n.z, new THREE.Color(1, 1, 1), (k % 2) * .5 + (x * .49 + .5) * .5, 1 - Math.floor(k / 2) * .5 - (.004 + y * .99) * .5]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) shieldFaces.vert(...P(a, b));
}
function buildThrone() {
  const S = throneStone, top = STEPS.n * STEPS.high, tone = () => mix3(0x827b72, 0x635e57, rand()), D = STEPS.deep, H = STEPS.high, front = i => STEPS.z - i * D;
  // Steps on three sides, each stone a little lower where feet have gone up and down the middle
  for (let i = 0; i < STEPS.n; i++) {
    const half = 6.05 - i * .3, z0 = front(i), y = i * H; let x = -half;
    while (x < half - .01) { let l = .95 + rand() * .8; if (half - x - l < .5) l = half - x; const m = x + l / 2, gone = (i === 1 && x < 2.9 && x + l > 2.9) || (i === 3 && x < -3.9 && x + l > -3.9), worn = -.014 * Math.max(0, 1 - Math.abs(m) / 1.7);
      S.block(M4(m, y + H / 2 + worn - .02, z0 - .43 + (rand() - .5) * .02 - (gone ? .2 : 0), (rand() - .5) * .008, 0, (rand() - .5) * .012), l - .012, H + .04, .86, tone(), gone ? .07 : .022, gone ? .07 : .012);
      if (gone) { S.block(M4(m + l * .3, y + .08, z0 - .1, .1), l * .3, .19, .3, tone(), .05, .05); S.block(M4(m - l * .2, .1, STEPS.z + .3, .7, .15, .1), .38, .2, .26, tone(), .05, .06); S.block(M4(m + .25, .06, STEPS.z + .22, 1.9, .1), .2, .12, .15, tone(), .04, .04); }
      x += l; }
    for (const s of [-1, 1]) for (let z = z0 - .86; z > -63.6; z -= 1.5) S.block(M4(s * (half - .42), y + H / 2 - .02, z - .75, 0, 0, (rand() - .5) * .012), .84, H + .04, 1.49, tone(), .024, .014);
  }
  for (let x = -4.02; x < 4; x += 1.34) for (let z = -57.4; z > -63.9; z -= 1.34) S.block(M4(x + .67, top - .1, z - .67), 1.33, .2, 1.33, tone(), .02, .01);
  // The seat, hollowed by many kings, and the block it was cut from
  const c0 = 0x79736b; S.block(M4(0, 1.42, -58.22), 1.3, .46, 1.3, c0, .035, .02); S.block(M4(0, 1.69, -58.2, 0, .015), 1.24, .11, 1.42, 0x8b8479, .03, .01);
  for (const s of [-1, 1]) { S.block(M4(s * .95, 1.29, -58.25), .8, .24, 1.75, tone(), .05, .03); S.block(M4(s * 1.6, 1.36, -58.9, s * .12), .9, .42, 1.6, tone(), .08, .05); }
  // his cross, cut into the front of the seat; a sword stroke runs through it
  S.add(new THREE.ExtrudeGeometry(cruxShape(.13, .07), { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }), M4(0, 1.45, -57.575), 0xa39a86, { flat: true });
  crackLine([.3, 1.62, -57.54], [-.36, 1.27, -57.54], [0, 0, 1], .013, .03);
  // Back: a solid leaf behind him, then the swords, layer before layer
  const leaf = (w, y0, y1, k) => { const h = new THREE.Shape(); h.moveTo(-w, y0); h.lineTo(w, y0); for (let i = 0; i <= 14; i++) { const t = 1 - i / 7; h.lineTo(t * w, y1 + pointed(t) * w * k); } return h; };
  S.add(new THREE.ExtrudeGeometry(leaf(.58, 0, 1.75, 1.5), { depth: .2, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1 }), M4(0, 1.5, -58.99, 0, -.05), 0x68625b, { flat: true });
  for (const s of [-1, 1]) sweep(S, Array.from({ length: 12 }, (_, i) => { const t = 1 - Math.max(0, i - 3) / 8; return { p: V(s * t * .44, i < 3 ? 1.8 + i * .5 : 3.2 + pointed(t) * .7, -58.75 - (i < 3 ? i * .025 : .072 + pointed(t) * .035)), side: V(0, 0, 1), up: V(-s, 0, 0) }; }), s > 0 ? [[-.03, -.03], [.03, -.022], [.03, .022], [-.03, .03]] : [[-.03, .03], [.03, .022], [.03, -.022], [-.03, -.03]], new THREE.Color(0x8f887c), true);
  S.block(M4(0, 1.95, -59.5), 2.4, 1.6, .8, 0x3f3b38, .1, .1);
  const fan = (n, z, from, to, lens, w, th, lean, xs) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const t = i / (n - 1), a = THREE.MathUtils.lerp(from, to, t) + (rand() - .5) * .07, snap = rand() < .2 ? .18 + rand() * .3 : 0;
    stoneSword(M4(s * (.16 + xs * i), 1.25 - t * .1, z + (rand() - .5) * .12, (rand() - .5) * .35, lean, -s * a), lens(t) * (.9 + rand() * .2), w * (.85 + rand() * .3), th, { snap }); } };
  fan(9, -59.8, .05, .6, t => 7.7 - 3.6 * t ** 1.4 - (t < .1 ? 1.2 : 0), .25, .11, -.05, .21);
  fan(8, -59.42, .1, .82, t => 5.7 - 2.7 * t, .2, .09, -.03, .2);
  fan(7, -59.12, .05, .8, t => 4  - 1.5 * t, .15, .075, -.02, .2);
  fan(4, -58.98, .02, .46, t => 2.75 - .3 * t, .125, .06, -.05, .19);
  // The great cross: a sword of stone set point down behind his head
  stoneSword(M4(0, 7.05, -59.02, 0, -.03, Math.PI), 5.5, .3, .13, { hilt: true, col: 0xc9bda6 });
  // Arms: a block, three blades point down before it, and a lying sword whose pommel is worn smooth under his fist
  for (const s of [-1, 1]) {
    const x = s * .79; S.block(M4(x, 1.6, -58.18), .27, .74, 1.5, c0, .04, .02); S.block(M4(x, 1.985, -58.24, 0, .01), .34, .1, 1.62, 0x89827a, .03, .015);
    for (let k = -1; k <= 1; k++) stoneSword(M4(x + k * .105, 1.95 - (k ? .06 : 0), -57.4, 0, Math.PI - .03), k ? .74 : .76, .058, .035, { col: 0x8a8378 });
    for (let k = 0; k < 4; k++) stoneSword(M4(x + s * .135, 1.95 - (k % 2) * .05, -57.68 - k * .3, R, Math.PI), .72, .085, .03, { col: 0x8a8378 });
    S.add(turned([[0, -.42], [.05, -.42], [.058, -.2], [.05, .1], [0, .1]], 10), M4(x, 2.045, -57.83, 0, R), 0x8f887c); S.add(new THREE.SphereGeometry(.095, 14, 9), M4(x, 2.045, -57.36, 0, 0, 0, V(.95, .92, 1)), 0xa79f90);
    S.block(M4(x, 2.05, -57.97, s * .04), .46, .085, .1, 0x8f887c, .02, .012); stoneSword(M4(x, 2.05, -58, 0, -R), 1.05, .1, .05, { col: 0x837c72 });
    // thorns: shorter swords that burst out sideways and forward beside the arms
    [[1.0, -58.95, .8, .2, 2.5, .13], [1.12, -58.6, 1.18, .42, 1.75, .11], [1.3, -59.2, .62, .1, 3.1, .15], [1.1, -58.25, 1.1, .75, 1.15, .085], [1.7, -59.5, 1.05, -.1, 2.3, .13], [.98, -58.5, .5, .12, 1.9, .1], [1.3, -58.9, 1.42, .3, 1.5, .1]].forEach(([X, z, a, f, l, w], i) => stoneSword(M4(s * X, 1.3, z, (rand() - .5) * .4, f + (rand() - .5) * .1, -s * (a + (rand() - .5) * .12)), l * (.92 + rand() * .16), w, w * .5, { snap: (i + (s > 0 ? 2 : 0)) % 5 === 1 ? .35 : 0 }));
  }
  // What broke off lies where it fell
  for (const [x, y, z, ry, l] of [[2.75, 1.2, -57.7, .7, .95], [-2.5, 1.2, -58.1, 2.3, .7], [-3.1, 0, -54.72, 1.2, .62], [3.3, .8, -56.93, 1.5, .5]]) stoneSword(M4(x, y + .06, z, ry, R, .5), l, .15, .06, { col: 0x827b70 });
  for (let i = 0; i < 26; i++) { const x = (rand() < .5 ? -1 : 1) * (1.5 + rand() * 2.6), k = .03 + rand() * .09; S.block(M4(x, top + k * .3, -57.4 - rand() * 1.2, rand() * 6, rand() - .5, rand() - .5), k * 1.7, k, k * 1.2, tone(), k * .25, k * .4); }
  crackLine([-1.9, top + .004, -57.2], [-.45, top + .004, -57.75], [0, 1, 0], .016, .07); crackLine([.55, 1.75, -57.55], [.05, 1.76, -58.5], [0, 1, 0], .011, .05); crackLine([-.2, 3.75, -58.81], [.42, 2.1, -58.72], [0, 0, 1], .016, .05);
  for (const [x, w] of [[-2.4, .9], [1.2, .7], [3.9, .8]]) for (let i = 0; i < 3; i++) crackLine([x + i * .12, i * H + H, front(i) + .008], [x + .16 + i * .12, i * H, front(i) + .008], [0, 0, 1], .011 * w, .03);
  // Candles, set out by hands that no longer live; wax has run over the edges of the steps
  for (const [i, x, h, r, lit = true, dz = .2] of [[1, -4.75, .24, .04], [1, -4.6, .13, .035, true, .3], [1, -4.9, .08, .045, false, .27], [2, -4.55, .3, .042], [3, -4.75, .19, .04], [3, -4.62, .1, .032, false, .3], [0, -5.45, .15, .045], [0, -5.3, .07, .04, false],
    [1, 5.05, .21, .042], [2, 4.45, .16, .04], [2, 4.6, .29, .045, true, .27], [2, 4.72, .09, .035, false], [3, 4.1, .25, .04], [0, 4.6, .11, .045], [4, 3.6, .2, .04], [4, 3.72, .12, .035], [4, -3.55, .27, .042], [4, -3.7, .14, .04, false, .28]]) { candle(wreck, x, (i + 1) * H - .004, front(i) - dz, h, r, lit); if (h > .12) waxRun(x + (rand() - .5) * .05, (i + 1) * H, front(i), .06 + rand() * .1); }
  for (const [x, y, z, h, r, lit = true] of [[-1.62, 1.565, -58.5, .26, .045], [-1.78, 1.565, -58.62, .15, .05], [-1.5, 1.565, -58.66, .1, .04, false], [1.55, 1.565, -58.45, .18, .05], [1.7, 1.565, -58.6, .3, .045], [-1.95, 1.19, -57.75, .16, .04], [2.05, 1.19, -57.95, .22, .045]]) candle(wreck, x, y, z, h, r, lit);
  // His shield: great, scarred, a gold cross on white, set down against the arm for the last time
  paintedShield(wreck, M4(1.36, 1.83, -57.32, .1, -.2, -.07), 1.55, 1);
  throneStone.mesh(throneMat, hallWorld, { cast: true });
}
// From far away the real lights are with you, not with the throne: a borrowed candle glow keeps it in sight until they arrive.
const throneMat = new THREE.MeshLambertMaterial({ ...SKIN.stone, vertexColors: true, emissive: 0xffb27a, emissiveMap: SKIN.stone.map, emissiveIntensity: 0 });
everyFrame(42, () => { throneMat.emissiveIntensity = .07 * smooth(camera.position.z, -44, -24) * (1 + .06 * Math.sin(wind.value * 2.1) + .04 * Math.sin(wind.value * 5.3)); });
