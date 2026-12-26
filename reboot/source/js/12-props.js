// ---------- Small things that lie about: bones, arms and armour, drawn into shared bags ----------
const newKit = (tone = null) => ({ rock: new Bag(1.6, tone), wet: new Bag(2.2, tone), flag: new Bag(2.6, tone), stone: new Bag(1.5, tone), mason: new Bag(4, tone), coffer: new Bag(4.3, tone), wood: new Bag(.7, tone), iron: new Bag(.6, tone), bone: new Bag(.8, tone), cloth: new Bag(.5, tone), leather: new Bag(.5, tone), shield: new Bag(1, tone) });
const finishKit = (kit, parent, cast = false) => Object.entries(kit).filter(([, b]) => b.count).map(([k, b]) => b.mesh(MAT[k], parent, { cast }));
const M4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => matrix(V(x, y, z), ry, s, rx, rz), under = (m, ...a) => m.clone().multiply(M4(...a));
const toward = (a, b) => { const d = b.clone().sub(a), l = d.length(); return new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.multiplyScalar(1 / l)), V(1, 1, 1)); };      // +y runs from a to b
const boneTone = (y, k = 1) => mix3(COL.bone, 0x5c4a30, clamp(.35 * k + rand() * .3, 0, 1));
const KNOB = new THREE.SphereGeometry(1, 5, 4);
function bone(kit, a, b, r = .02) {                    // a long bone with two knuckles at each end
  const l = a.distanceTo(b), m = toward(a, b), c = boneTone(0); if (l < .02) return;
  kit.bone.add(turned([[r * 1.15, 0], [r * .82, l * .2], [r * .72, l * .5], [r * .85, l * .8], [r * 1.2, l]], 6), m, c);
  for (const y of [0, l]) for (const s of [-1, 1]) kit.bone.add(KNOB, under(m, s * r * .75, y, 0, 0, 0, 0, V(r * 1.05, r * 1.1, r * 1.15)), c);
}
const SKULL = (() => {                                 // a skull looking to +z, about .23 high; origin in the middle of the brain-pan
  const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position, col = [], v = new THREE.Vector3(), eye = [V(-.36, -.1, .92), V(.36, -.1, .92)].map(e => e.normalize()), nose = V(0, -.46, .9).normalize();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let d = 1, dark = 1; const u = v.clone();
    for (const e of eye) { const k = smooth(u.dot(e), .955, .985); d -= k * .34; dark = Math.min(dark, 1 - k * .93); }
    const n = smooth(u.dot(nose), .975, .992); d -= n * .25; dark = Math.min(dark, 1 - n * .9);
    const face = smooth(u.z, .1, .8) * smooth(-u.y, -.1, .6); d *= 1 + face * .14; const cheek = smooth(-u.y, .15, .8) * (1 - smooth(u.z, .2, .9)); d *= 1 - cheek * .22;
    p.setXYZ(i, u.x * d * .078 * (1 - face * .12), u.y * d * .092, u.z * d * .1); const s = (.8 + .25 * speck(u.x * 3 + 9, u.y * 3 + u.z * 2 + 9, 32)) * dark; col.push(s, s * .97, s * .9);
  }
  g.setAttribute('shade', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
})();
function skull(kit, m, jaw = true) {
  const s = SKULL.attributes.shade, base = boneTone(0, .5); let i = 0; const g = SKULL.index ? SKULL.toNonIndexed() : SKULL, sh = g.attributes.shade; void s;
  kit.bone.add(g, m, () => { const c = base.clone().multiplyScalar(sh.getX(i)); i++; return c; });
  for (let k = -3; k <= 3; k++) if (k !== 2) kit.bone.add(new THREE.BoxGeometry(.0085, .017, .009), under(m, k * .0098, -.083, .088 - k * k * .0016), 0xb9a77c);
  if (!jaw) return;
  const arc = []; for (let k = 0; k <= 8; k++) { const a = -1.9 + k / 8 * 3.8, up = Math.pow(Math.abs(k - 4) / 4, 3) * .055; arc.push({ p: V(Math.sin(a) * .055, -.128 + up, Math.cos(a) * .068 + .012).applyMatrix4(m), side: V(Math.sin(a), 0, Math.cos(a)).transformDirection(m), up: V(0, 1, 0).transformDirection(m) }); }
  sweep(kit.bone, arc, [[-.007, -.014], [-.007, .016], [.007, .016], [.009, -.014]].reverse(), base, true);
  for (let k = -3; k <= 3; k++) if (k !== -1) kit.bone.add(new THREE.BoxGeometry(.008, .014, .008), under(m, k * .0095, -.106, .079 - k * k * .0015), 0xb09c70);
}
// An arrow whose point is at m's origin and whose shaft runs along +y; snapped at `len` if shorter than whole (.74)
function arrow(kit, m, len = .74) {
  kit.wood.add(new THREE.CylinderGeometry(.0065, .007, len, 5), under(m, 0, len / 2, 0), 0x8a6a44); kit.iron.add(new THREE.ConeGeometry(.014, .07, 4), under(m, 0, .02, 0, 0, Math.PI), 0x3a3638);
  if (len > .7) for (let k = 0; k < 3; k++) kit.cloth.add(new THREE.PlaneGeometry(.045, .13), under(m, Math.sin(k * 2.09 + R) * .024, len - .1, Math.cos(k * 2.09 + R) * .024, k * 2.09), k ? 0x8b8378 : 0x7a2a20);
  else kit.wood.add(new THREE.ConeGeometry(.007, .05, 4), under(m, .002, len + .02, 0, 0, .1), 0xb08c5c);
}
// The face of a shield, painted: red cross on the left half, gold on the right; boards and scars show through
MAT.shield = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTexture(512, (c, S) => aside(17, () => { for (let k = 0; k < 2; k++) {
  const X = k * 256, W = 256; c.save(); c.beginPath(); c.rect(X, 0, W, S); c.clip(); c.fillStyle = '#d9ceb2'; c.fillRect(X, 0, W, S); const cx = X + 128, cy = 200, A = (dx, dy, l, w) => { c.beginPath(); c.moveTo(cx - dy * 17, cy + dx * 17); c.lineTo(cx + dx * l - dy * w, cy + dy * l + dx * w); c.lineTo(cx + dx * l + dy * w, cy + dy * l - dx * w); c.lineTo(cx + dy * 17, cy - dx * 17); c.fill(); };
  for (const [col, g] of k ? [['#5c3d12', 5], ['#bb8a2c', 0]] : [['#3d0e0a', 5], ['#8f2419', 0]]) { c.fillStyle = col; A(0, -1, 150 + g, 38 + g); A(0, 1, 250 + g, 34 + g); A(1, 0, 104 + g, 36 + g); A(-1, 0, 104 + g, 36 + g); c.fillRect(cx - 17 - g, cy - 17 - g, 34 + g * 2, 34 + g * 2); }
  for (let i = 0; i < 40; i++) { const x = X + rand() * W, y = rand() * S, r = 14 + rand() * 60, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rand() < .7 ? 'rgba(40,26,14,.42)' : 'rgba(80,14,8,.4)'); q.addColorStop(1, 'rgba(40,26,14,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 26; i++) { const x = X + rand() * W, y = rand() * S, r = 4 + rand() * 13; c.fillStyle = rand() < .5 ? '#6a4c30' : '#4f3722'; c.beginPath(); for (let q = 0; q < 8; q++) { const a = q / 8 * TURN, d = r * (.4 + rand()); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5); } c.fill(); }
  for (let i = 0; i < 15; i++) { const x = X + rand() * W, y = rand() * S, a = rand() * 3, l = 30 + rand() * 100; for (const [col, o] of [['#2b1b0f', 0], ['rgba(225,205,165,.55)', 1.6]]) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y + o); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l + o); c.stroke(); } }
  for (let x = 0; x < W; x += 43) { c.fillStyle = 'rgba(25,15,8,.4)'; c.fillRect(X + x, 0, 1.6, S); } c.restore(); } })) });
const cruxShape = (s, w) => { const h = new THREE.Shape(), a = w * .5, f = w * .95; h.moveTo(-a, a); h.lineTo(-f, s); h.lineTo(f, s); h.lineTo(a, a); h.lineTo(s * .72, f); h.lineTo(s * .72, -f); h.lineTo(a, -a); h.lineTo(f, -s * 1.5); h.lineTo(-f, -s * 1.5); h.lineTo(-a, -a); h.lineTo(-s * .72, -f); h.lineTo(-s * .72, f); return h; };      // the long flared cross of his order
// Heater shield, face to +z, origin in the middle; curved, dented, painted with the flared cross, bitten edges
function shield(kit, m, size = 1, { cloth = 0xb9ab8c, mark = 0x7c1f17, bite = 1 } = {}) {
  const nx = 10, ny = 12, W = .31 * size, H = .42 * size, P = [], worn = [], ph = rand() * 9;
  for (let j = 0; j <= ny; j++) { const y = j / ny, half = y < .45 ? 1 : Math.cos((y - .45) / .55 * R * .98) ** .8, row = []; for (let i = 0; i <= nx; i++) { const x = (i / nx * 2 - 1) * half, gap = bite && Math.abs(x) > .7 ? Math.max(0, Math.sin(j * 2.7 + ph + i) - .72) * .34 : 0; row.push(V(x * W * (1 - gap), (.42 - y) * H * 2, -(x * x) * .085 * size + Math.sin(i * 1.7 + j * 2.3 + ph) * .003)); } P.push(row); }
  const lightMark = new THREE.Color(mark), gold = lightMark.g > lightMark.r * .35, tint2 = mix3(0xffffff, new THREE.Color(cloth).multiplyScalar(1.15), .8), grime = rand() * 9, uvAt = (i, j) => [(gold ? .5 : 0) + .02 + i / nx * .46, 1 - j / ny * .98 - .01, 0], colour = (i, j) => tint2.clone().multiplyScalar(.72 + .4 * speck(i * .8 + grime, j * .7 + grime, 64));
  for (const [z, s, bag] of [[0, 1, kit.shield], [-.018 * size, -1, kit.wood]]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [P[j][i], P[j + 1][i], P[j + 1][i + 1], P[j][i + 1]].map(v => v.clone().setZ(v.z + z).applyMatrix4(m).toArray()); if (s < 0) q.reverse(); s > 0 ? bag.quad(...q, [colour(i, j), colour(i, j + 1), colour(i + 1, j + 1), colour(i + 1, j)], [uvAt(i, j), uvAt(i, j + 1), uvAt(i + 1, j + 1), uvAt(i + 1, j)]) : bag.quad(...q, new THREE.Color(0x4d3823)); }
  const rim = [...P[0], ...P.slice(1).map(r => r[nx]), ...P.slice(0, -1).reverse().map(r => r[0])].map(v => v.clone()); const fr = rim.map((p, i) => { const a = rim[Math.max(0, i - 1)], b = rim[Math.min(rim.length - 1, i + 1)], t = b.clone().sub(a).normalize(), out = V(t.y, -t.x, 0).normalize(); return { p: p.clone().applyMatrix4(m), side: out.negate().transformDirection(m), up: V(0, 0, 1).transformDirection(m) }; });
  sweep(kit.iron, fr, [[-.012, -.026], [-.012, .009], [.02, .009], [.02, -.026]].map(q => q.map(c => c * size)), COL.iron, true);
  for (const [x, y] of [[-.17, .24], [.17, .24], [-.2, .02], [.2, .02], [0, -.3]]) kit.iron.add(new THREE.SphereGeometry(.014 * size, 6, 4), under(m, x * size, y * size, .002 - (x / .31) ** 2 * .085 * size), 0x7d7468);
  for (const y of [.1, -.06]) kit.leather.add(new THREE.TorusGeometry(.055 * size, .011 * size, 4, 8, Math.PI), under(m, 0, y * size, -.022 * size, 0, -R), 0x3f2b1a);
}
// A long sword: grip at the origin, blade along +y. A knight's plain arm, notched and dull.
function plainSword(kit, m, len = .86, broken = 0) {
  const L = len * (1 - broken), n = 7, w = .027, edge = i => w * (1 - i / n * .35) * (i === n && !broken ? .1 : 1) * (1 - (Math.sin(i * 7.7 + L * 40) > .8 ? .18 : 0)); let last = null;
  for (let i = 0; i <= n; i++) { const y = .1 + L * i / n, k = edge(i), r = [[-k, y, 0], [0, y, .0065], [k, y, 0], [0, y, -.0065]].map(p => V(...p).applyMatrix4(m).toArray()); if (last) for (let q = 0; q < 4; q++) kit.iron.quad(last[q], last[(q + 1) % 4], r[(q + 1) % 4], r[q], mix3(0x8e8d90, 0x4e2f1c, .15 + rand() * .3)); else kit.iron.quad(...r, COL.iron); last = r; }
  if (broken) kit.iron.quad(...[...last].reverse(), 0xb4b4b8);
  kit.iron.add(turned([[0, -.1], [.007, -.1], [.0105, 0], [.007, .1], [0, .1]], 6), under(m, 0, .09, 0, 0, 0, R), 0x6a5c42); kit.leather.add(turned([[.013, -.06], [.017, -.01], [.013, .075]], 7), m, 0x38261a); kit.iron.add(new THREE.SphereGeometry(.026, 8, 6), under(m, 0, -.08, 0, 0, 0, 0, V(1, 1, .6)), 0x6a5c42);
}
// Great helm, face to +z, origin where the middle of the head would be.
const HELM = turned([[.105, -.17], [.118, -.15], [.122, -.02], [.128, 0], [.126, .03], [.112, .1], [.085, .135], [0, .15]], 14);
function helm(kit, m, dent = 1, steel = 0x77767a) {
  const c = mix3(steel, 0x4a3324, rand() * .35), s = rand() * 9; const g = HELM.toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), d = 1 - dent * .16 * smooth(Math.cos(a - s), .7, 1) * smooth(.14 - Math.abs(y - .03), 0, .14); p.setXYZ(i, x * d * .9, y, z * d * 1.08); } g.computeVertexNormals();
  kit.iron.add(g, m, (x, y, z) => c.clone().multiplyScalar(.75 + .4 * speck(x * 40 + 20, y * 30 + z * 20 + 20, 64)));
  for (const x of [-.047, .047]) kit.iron.add(new THREE.BoxGeometry(.062, .012, .01), under(m, x, .022, .126 - .009, x * 5), 0x060506);
  kit.iron.add(new THREE.BoxGeometry(.017, .25, .012), under(m, 0, -.02, .137, 0, 0), 0x8a7340); kit.iron.add(new THREE.BoxGeometry(.15, .016, .012), under(m, 0, .036, .13), 0x8a7340);
  for (const x of [-1, 1]) for (let k = 0; k < 6; k++) kit.iron.add(new THREE.BoxGeometry(.007, .007, .006), under(m, x * (.03 + (k % 3) * .015), -.05 - Math.floor(k / 3) * .022, .124 - (k % 3) * .006, x * .3), 0x050405);
}
