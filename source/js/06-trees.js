// ---------- Trees ----------
const forest = [];                                    // the kinds of tree and where each one stands; drawn by 09b-forest.js
function leafTexture(hues, shape) {
  return canvasTexture(256, g => {
    g.translate(128, 128);
    g.strokeStyle = '#4a3a22'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {                     // twigs
      const a = i / 7 * Math.PI * 2 + rand();
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 40, Math.sin(a) * 40, Math.cos(a + .4) * 95, Math.sin(a + .4) * 95); g.stroke();
    }
    for (let i = 0; i < 170; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 108;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a + between(-1, 1));
      const s = between(.55, .92); g.scale(s, s);
      g.fillStyle = hues[Math.min(hues.length - 1, Math.floor((rand() * .5 + i / 340) * hues.length))];   // lighter leaves on top
      g.beginPath();
      if (shape === 'oak') for (let k = 0; k <= 24; k++) {   // lobed outline
        const t = k / 24 * Math.PI * 2, r = 1 + .22 * Math.cos(t * 7);
        g.lineTo(Math.cos(t) * 19 * r, Math.sin(t) * 11 * r);
      } else { g.moveTo(-14, 0); g.quadraticCurveTo(-4, -13, 16, 0); g.quadraticCurveTo(-4, 13, -14, 0); }
      g.fill();
      g.strokeStyle = 'rgba(215,230,150,.32)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-15, 0); g.lineTo(13, 0); g.stroke();
      g.restore();
    }
  });
}
const needleTexture = canvasTexture(256, g => {
  for (let k = 0; k < 9; k++) {                       // sprigs thick with needles
    const x0 = k === 0 ? 0 : between(10, 170), y0 = 128, a = k === 0 ? 0 : (k % 2 ? 1 : -1) * between(.35, .75);
    const len = k === 0 ? 245 : between(55, 100);
    for (let i = 0; i < len; i += 3) {
      const x = x0 + Math.cos(a) * i, y = y0 + Math.sin(a) * i;
      for (const s of [-1, 1]) {
        g.strokeStyle = ['#1f4a2c', '#2b5c34', '#3a6e3c'][Math.floor(rand() * 3)]; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + s * .9) * 24, y + Math.sin(a + s * .9) * 24); g.stroke();
      }
    }
  }
});
function barkTexture(base, dark, light, birch) {
  return canvasTexture(256, g => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    if (birch) {
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rand() > .5 ? '255,250,240' : '150,140,125'},.18)`; g.fillRect(rand() * 256, rand() * 256, between(20, 90), between(3, 14)); }
      for (let i = 0; i < 120; i++) { g.fillStyle = dark; g.globalAlpha = between(.35, .9); g.fillRect(rand() * 256, rand() * 256, between(5, 30), between(1, 4)); }
      g.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { g.fillStyle = dark; g.beginPath(); g.ellipse(rand() * 256, rand() * 256, between(6, 14), between(4, 8), 0, 0, 7); g.fill(); }
      return;
    }
    for (let i = 0; i < 90; i++) {                     // deep cracks that wander up the trunk, lit on one side
      let x = rand() * 256, y = rand() * 256;
      for (let k = 0; k < 9; k++) {
        const w = between(2, 6), h = between(10, 22);
        g.fillStyle = dark; g.fillRect(x, y, w, h); g.fillStyle = light; g.globalAlpha = .55; g.fillRect(x + w, y, 2, h - 3); g.globalAlpha = 1;
        x += between(-6, 6); y += h;
      }
    }
    for (let i = 0; i < 300; i++) { g.fillStyle = i % 4 ? 'rgba(20,12,6,.25)' : 'rgba(95,115,55,.3)'; g.fillRect(rand() * 256, rand() * 256, between(1, 5), between(2, 8)); }   // grit and moss
  });
}
// A card of leaves; its normal points away from the crown's centre for soft lighting.
function card(pos, size, centre, tint, euler) {
  const g = new THREE.PlaneGeometry(size, size);
  g.applyQuaternion(new THREE.Quaternion().setFromEuler(euler));
  g.translate(pos.x, pos.y, pos.z);
  const n = pos.clone().sub(centre).normalize().add(V(0, .5, 0)).normalize(), nm = g.attributes.normal;
  for (let i = 0; i < nm.count; i++) nm.setXYZ(i, n.x, n.y, n.z);
  return paint(g, tint);
}
function limb(a, b, r0, r1, sides = r0 > .1 ? 10 : 5) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len * 1.06, sides, 1, true);
  g.attributes.uv.array.forEach((v, i, arr) => { if (i % 2) arr[i] = v * len; });
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
// Leaves deep inside or under the crown get less light.
const shaded = (p, centre, reach) => between(.86, 1.12) * (.5 + .5 * smooth(p.distanceTo(centre) + (p.y - centre.y) * .55, reach * .2, reach));
// Each tree also has a simple version for the distance: main limbs only, fewer and larger leaf cards.
class Tree {
  wood = []; leaves = []; plainWood = []; plainLeaves = []; count = 0;
  constructor(centre, reach) { this.centre = centre; this.reach = reach; }
  branch(a, b, r0, r1, main) { const g = limb(a, b, r0, r1); this.wood.push(g); if (main) this.plainWood.push(g.clone()); }
  leaf(p, size, tilt = 1.4) {
    const l = shaded(p, this.centre, this.reach), c = new THREE.Color(l, l, l * .92), e = new THREE.Euler(between(-tilt, tilt), between(0, 6.3), between(-1, 1));
    this.leaves.push(card(p, size, this.centre, c, e));
    if (this.count++ % 3 === 0) this.plainLeaves.push(card(p, size * 1.65, this.centre, c, e));
  }
  done(radius) { return { wood: merge(this.wood), leaves: merge(this.leaves), plainWood: merge(this.plainWood), plainLeaves: merge(this.plainLeaves), middle: this.centre.y, radius }; }
}
function roots(tree, r, n = 6) {
  for (let i = 0; i < n; i++) {                       // roots flaring into the soil
    const a = i / n * 6.28 + rand() * .7, l = between(2.2, 3.2), out = V(Math.cos(a), 0, Math.sin(a));
    tree.branch(out.clone().multiplyScalar(r * l).setY(-.05), out.clone().multiplyScalar(r * 1.15).setY(.1), r * .12, r * .36, true);
    tree.branch(out.clone().multiplyScalar(r * 1.15).setY(.1), out.clone().multiplyScalar(r * .5).setY(.62), r * .36, r * .45, true);
  }
}
function broadleaf(birch) {
  const t = new Tree(V(0, birch ? 4.6 : 3.9, 0), birch ? 1.9 : 2.6);
  function grow(start, dir, len, r, depth) {
    let p = start, d = dir.clone();
    for (let i = 0; i < 3; i++) {                    // each limb bends a little
      d.add(V(between(-.2, .2), between(0, birch ? .2 : .1), between(-.2, .2))).normalize();
      const q = p.clone().addScaledVector(d, len / 3);
      t.branch(p, q, r * (1 - i * .13), r * (1 - (i + 1) * .13), depth > 1);
      p = q;
      if (depth === 1 && i > 0 || depth === 2 && i > 1) for (let k = 0; k < (birch ? 1 : 3); k++) t.leaf(p.clone().add(V(between(-.45, .45), between(-.2, .4), between(-.45, .45))), birch ? .6 : .8);
    }
    if (depth === 0) {
      for (let i = 0; i < (birch ? 6 : 9); i++) t.leaf(p.clone().add(V(between(-.55, .55), between(birch ? -.75 : -.4, .45), between(-.55, .55))), birch ? between(.5, .75) : between(.65, .95));
      return;
    }
    const n = depth === 3 ? (birch ? 4 : 5) : 3;
    for (let i = 0; i < n; i++) {                    // the first branch carries on upward as a leader
      const a = i / n * Math.PI * 2 + rand() * 1.2, spread = i === 0 ? between(.05, .25) : between(.55, birch ? .85 : 1.15), side = V(Math.cos(a), 0, Math.sin(a));
      grow(p, d.clone().multiplyScalar(Math.cos(spread)).addScaledVector(side, Math.sin(spread)).normalize(), len * between(.62, .8), r * (i ? .48 : .66), depth - 1);
    }
  }
  const r = birch ? .13 : .29;
  grow(V(0, 0, 0), V(0, 1, 0), birch ? 2.3 : 1.75, r, 3);
  roots(t, r);
  return t.done(r + .1);
}
function pine(old = false) {                          // old: a forest pine, bare to well above head height
  const t = new Tree(V(0, old ? 5 : 2.5, 0), 2.4), tall = old ? 9.2 : 6.6, foot = old ? 2.9 : 1.15, wide = old ? 2.3 : 2.15;
  if (old) for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 1.3 + i * .27, l = .25 + (i % 3) * .16; t.branch(V(0, y, 0), V(Math.cos(a) * l, y - .08, Math.sin(a) * l), .028, .012, false); }   // snapped-off dead boughs
  for (let i = 0; i < 5; i++) t.branch(V(0, i * tall / 5, 0), V(0, (i + 1) * tall / 5, 0), .24 - i * .042, .2 - i * .042, true);
  roots(t, .2, 5);
    let row = 0;
  for (let y = foot; y < tall - .15; y += old ? .34 : .25, row++) {      // whorls of drooping boughs that lift at the tips
    const reach = Math.pow((tall + .2 - y) / (tall + .2 - foot), .85) * wide + .12, n = y > tall - 1.2 ? 5 : old ? 6 : 7, off = rand() * 6;
    for (let i = 0; i < n; i++) {
      const a = off + i / n * 6.28 + between(-.2, .2), len = reach * between(.72, 1.15), droop = between(.25, .5) * (1 - y / 12);
      const roll = -Math.PI / 2 + between(-.25, .25);
      for (const plain of [false, true]) {
        const g = new THREE.PlaneGeometry(len, len * .72, plain ? 1 : 3, plain ? 1 : 2).translate(len / 2, 0, 0).rotateX(roll), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { const f = p.getX(k) / len; p.setY(k, p.getY(k) - Math.abs(p.getZ(k)) * .35 + (-droop * f + droop * .55 * f * f) * len); }
        g.rotateY(a).translate(0, y + between(-.1, .1), 0);
        const nm = g.attributes.normal, out = V(Math.cos(a), .8, -Math.sin(a)).normalize(), l = between(.7, 1.1);
        const local = V(0, 0, 0);
        for (let k = 0; k < nm.count; k++) nm.setXYZ(k, out.x, out.y, out.z);
        paint(g, (x, yy, z) => new THREE.Color().setScalar(l * (.42 + .68 * smooth(local.set(x, 0, z).length() / (reach + .01), .05, .8))));   // dark near the trunk
        (plain ? t.plainLeaves : t.leaves).push(g);
      }
    }
  }
  const tip = card(V(0, tall - .05, 0), .6, t.centre, 0xffffff, new THREE.Euler(0, 0, Math.PI / 2)); t.leaves.push(tip); t.plainLeaves.push(tip.clone());
  return t.done(.32);
}
// A weeping willow: arching limbs hung with long curtains of narrow leaves.
function willow() {
  const t = new Tree(V(0, 3.4, 0), 2.6), r = .3;
  t.branch(V(0, 0, 0), V(.08, .9, .04), r, r * .86, true); t.branch(V(.08, .9, .04), V(-.02, 1.9, 0), r * .86, r * .74, true);
  roots(t, r);
  const hang = (p, len) => {
    const a = rand() * 6.3, g = new THREE.PlaneGeometry(.62, len, 1, 4).translate(0, -len / 2, 0), q = g.attributes.position, out = V(p.x, 0, p.z).normalize();
    for (let k = 0; k < q.count; k++) { const f = -q.getY(k) / len; q.setZ(k, Math.sin(f * 2.2) * .16); }
    g.rotateY(a).translate(p.x, p.y, p.z);
    const nm = g.attributes.normal; for (let k = 0; k < nm.count; k++) nm.setXYZ(k, out.x * .8, .6, out.z * .8);
    const l = between(.78, 1.12); paint(g, (x, y) => new THREE.Color().setScalar(l * (.68 + .36 * smooth(y, 1.4, 4.6))));
    t.leaves.push(g); if (t.count++ % 2 === 0) t.plainLeaves.push(g.clone());
  };
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.28 + rand() * .5, far = between(1.5, 2.5), top = between(3.6, 5), out = V(Math.cos(a), 0, Math.sin(a));
    const curve = new THREE.QuadraticBezierCurve3(V(0, 1.85, 0), out.clone().multiplyScalar(far * .35).setY(top + .5), out.clone().multiplyScalar(far).setY(top - .5));
    let p = curve.getPoint(0);
    for (let k = 1; k <= 6; k++) {
      const q = curve.getPoint(k / 6); t.branch(p, q, .15 * (1 - (k - 1) / 7), .15 * (1 - k / 7), true); p = q;
      if (k > 1) for (let h = 0; h < 5; h++) { const s = p.clone().add(V(between(-.55, .55), between(-.1, .3), between(-.55, .55))); hang(s, Math.min(s.y - .35, between(1.5, 3.1))); }
    }
  }
  return t.done(r + .1);
}
const willowTexture = canvasTexture(256, g => {
  for (let k = 0; k < 7; k++) {                       // strands with slim paired leaves
    let x = 22 + k * 35;
    for (let y = 0; y < 256 - (k * 53) % 60; y += 5) {
      x += Math.sin(y * .03 + k) * .5; g.fillStyle = '#5b5a2a'; g.fillRect(x, y, 1.6, 6);
      for (const s of [-1, 1]) {
        g.save(); g.translate(x, y); g.rotate(s * between(.35, .8)); g.fillStyle = ['#6f8f35', '#86a544', '#a3b95a', '#5c7c2c'][Math.floor(rand() * 4)];
        g.beginPath(); g.ellipse(0, 9, 2.7, 11, 0, 0, 7); g.fill(); g.restore();
      }
    }
  }
});
{
  const leafMat = (map, strength) => windy(new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide }), 6, strength, false, true);
  const barkMat = map => { const m = new THREE.MeshLambertMaterial({ map }); m.onBeforeCompile = seeThrough; return m; };
  const oakBark = barkMat(barkTexture('#5a4a38', '#2c2118', '#8a7558'));
  const birchBark = barkMat(barkTexture('#cfcbc0', '#2f2b27', '#f2efe6', true));
  const oakLeaf = leafTexture(['#2f5220', '#3d6726', '#4f7c2c', '#668f36'], 'oak');
  const birchLeaf = leafTexture(['#55752a', '#6f8f33', '#8ba540', '#a6b24a'], 'birch');
  const kinds = [
    [broadleaf(false), oakBark, leafMat(oakLeaf, .06)], [broadleaf(false), oakBark, leafMat(oakLeaf, .06)],
    [broadleaf(true), birchBark, leafMat(birchLeaf, .09)], [pine(), oakBark, leafMat(needleTexture, .05)],
    [willow(), oakBark, leafMat(willowTexture, .22)], [aside(5151, () => pine(true)), oakBark, leafMat(needleTexture, .05)]
  ];
  const lists = kinds.map(() => []), taken = [];
  PONDS.forEach((pond, i) => {                         // a willow leaning over each pond
    const a = [2.4, .5, -.6][i], r = rim(pond, a) + 1.1, x = pond.x + Math.cos(a) * r, z = pond.z + Math.sin(a) * r;
    taken.push([x, z]); lists[4].push(matrix(V(x, 0, z), i * 2, 1 + i * .06)); solids.push([x, z, .4]);
  });
  const plant = (x, z, k, s, gap) => {
    if (taken.some(t => Math.abs(t[0] - x) < gap && Math.hypot(t[0] - x, t[1] - z) < gap) || Math.hypot(x, z - 6) < 8) return;
    taken.push([x, z]);
    lists[k].push(matrix(V(x, 0, z), rand() * 6.3, s));
    solids.push([x, z, kinds[k][0].radius * s]);
  };
  for (let i = 0; i < 38; i++) plant(...spot(1.6, () => [(i % 2 ? 1 : -1) * between(6, 11), -78 + i * 4.2]), Math.floor(rand() * 4), between(.75, 1.15), 3.6);   // beside the street
  for (let i = 0; i < 4000 && taken.length < 820; i++) {   // woods: close together, in stands of one kind; open land: scattered
    const [x, z] = spot(1.4), deep = woods(x, z);
    if (rand() > .035 + deep) continue;
    const stand = Math.sin(x * .09 + 4) + Math.cos(z * .11 + x * .04), kind = rand() < .3 ? Math.floor(rand() * 4) : stand > .55 ? 3 : stand < -.75 ? 2 : i % 2;
    plant(x, z, kind, between(.75, 1.3), 5.2 - deep * 2.3);
  }
  // The newer land: thick woods to the north-west, single trees and copses among the fields.
  for (const list of lists) for (let i = list.length - 1; i >= 0; i--) { const e = list[i].elements; if (laneGap(e[12], e[14]) < 1.9) { solids.splice(solids.findIndex(s => s[0] === e[12] && s[1] === e[14]), 1); list.splice(i, 1); } }
  aside(907, () => {
    for (let i = 0; i < 8200; i++) {
      const x = between(SHIRE.x0, SHIRE.x1), z = between(SHIRE.z0, SHIRE.z1), wild = x < -26 && z < -HALF ? .9 : x < -HALF ? .5 * smooth(Math.sin(x * .071 + 1.3) * Math.cos(z * .063 - .4) + .3, 0, .6) : 0;
      if (oldLand(x, z) || !oldShire(x, z) || !openGround(x, z, 1.5) || rand() > .045 + wild) continue;
      const stand = Math.sin(x * .09 + 4) + Math.cos(z * .11 + x * .04);
      plant(x, z, wild ? (rand() < .3 ? Math.floor(rand() * 4) : stand > .3 ? 3 : stand < -.75 ? 2 : i % 2) : i % 5 === 0 ? 2 : i % 2, between(.75, 1.3), wild ? 3.4 : 6);
    }
  });
  // The dark wood: old pines and oaks standing close, with crooked lanes between them.
  aside(1313, () => {
    const near = new Map(), key = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
    for (const [x, z] of taken) (near.get(key(x, z)) || near.set(key(x, z), []).get(key(x, z))).push([x, z]);
    for (let i = 0; i < 26000; i++) {
      const x = between(NOOK.x0 + 1, NOOK.x1), z = between(NOOK.z0 + 1, NOOK.z1), deep = gloom(x, z);
      if (oldShire(x, z) || !openGround(x, z, 1.1) || rand() > .16 + deep) continue;
      let ok = true; for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const [p, q] of near.get(key(x + a * 4, z + b * 4)) || []) if (Math.hypot(p - x, q - z) < 3.9 - deep * 1.15) { ok = false; break; }
      if (!ok) continue;
      (near.get(key(x, z)) || near.set(key(x, z), []).get(key(x, z))).push([x, z]);
      const k = rand() < .7 ? 5 : rand() < .7 ? i % 2 : rand() < .5 ? 2 : 3, s = k === 5 ? between(.9, 1.4) : between(.95, 1.4), r = kinds[k][0].radius * s;
      lists[k].push(matrix(V(x, 0, z), rand() * 6.3, s)); solids.push([x, z, r]); if (k !== 2) darkTrees.push([x, z, r, k]);   // hook: beasts (k: the thing in the wood prefers old pines)
    }
    for (let i = 0; i < 520; i++) {                    // pines clinging to the mountain, off the path
      const q = rand() * TURN, r = between(14, 52), x = PEAK.x + Math.cos(q) * r, z = PEAK.z + Math.sin(q) * r, f = peakTurn(x - PEAK.x, z - PEAK.z), s = slice(f), h = peakHeight(r, f);
      if (s.ledges.some(l => Math.abs(r - l.r) < PEAK.w + 1.4) || r < s.edge + .5 && r < 14.5 || r > s.foot || lists[3].some(m => Math.hypot(m.elements[12] - x, m.elements[14] - z) < 3)) continue;
      lists[3].push(matrix(V(x, h - .35, z), rand() * 6, between(.5, .95)));
    }
  });
  // The lake's corner: willows leaning over the shore, alders and birches behind them, and small copses in the meadow.
  aside(6060, () => {
    const free = (x, z, m) => openGround(x, z, m) && !(x > -204 && Math.abs(z - 27) < 6);      // the way down to the water stays open
    for (let i = 0; i < 900; i++) {
      const x = between(MERE.x0 + 1, MERE.x1 + 7), z = between(MERE.z0 + 1, MERE.z1 - 1), gap = lakeGap(x, z), copse = Math.sin(x * .11 + 1) * Math.cos(z * .09 + 2) + Math.sin(x * .05 - z * .07) * .6;
      if (!within(MERE, x, z) && z > SHIRE.z1 || !free(x, z, .9)) continue;
      if (gap < 7) { if (rand() < .3) plant(x, z, rand() < .62 ? 4 : 2, between(.85, 1.3), 8.5); }
      else if (rand() < (copse > .62 ? .9 : .035) + (gap > 34 ? .2 : 0)) plant(x, z, rand() < .4 ? 2 : i % 3 ? i % 2 : 4, between(.75, 1.3), copse > .62 ? 3.6 : 7);
    }
    // A few trees shelter the rocks outside Brackenford.
    for (const [a, r, k] of [[.4, 7.4, 2], [1.7, 6.6, 1], [3.9, 7.8, 0], [5.3, 6.9, 2]]) plant(CAVE.exit.x + Math.cos(a) * r, CAVE.exit.z + Math.sin(a) * r, k, .8 + r * .02, 3);
  });
  for (const list of lists) for (let i = list.length - 1; i >= 0; i--) { const e = list[i].elements; if (passGap(e[12], e[14]) < 2.2) { const at = s => s[0] === e[12] && s[1] === e[14], k = darkTrees.findIndex(at); solids.splice(solids.findIndex(at), 1); if (k >= 0) darkTrees.splice(k, 1); list.splice(i, 1); } }      // the footpath to the pass
  // No two trees are quite the same green.
  const greens = (x, z) => { const n = Math.sin(x * 12.9 + z * 78.2), m = Math.sin(x * 39.3 - z * 11.1); return new THREE.Color(1 + n * .16, 1 + m * .08, .95 + n * .08); };
  kinds.forEach(([tree, bark, leaf], k) => forest.push({ near: [[tree.wood, bark], [tree.leaves, leaf, true]], plain: [[tree.plainWood, bark], [tree.plainLeaves, leaf, true]], list: lists[k], tint: greens, tone: [0x6f7a48, 0x6f7a48, 0x8b9450, 0x4f6a4c, 0x8a9658, 0x4f6a4c][k], middle: tree.middle }));

  // Bushes: low mounds of the same leaves.
  const bush = [];
  for (let i = 0; i < 70; i++) {
    const d = V(between(-1, 1), between(0, 1), between(-1, 1)).normalize().multiply(V(.6, .55, .6));
    bush.push(card(d.add(V(0, .12, 0)), between(.35, .55), V(0, 0, 0), new THREE.Color().setScalar(between(.65, 1.1)),
      new THREE.Euler(between(-1.3, 1.3), between(0, 6.3), 0)));
  }
  const bushes = [];
  for (let i = 0; i < 900 && bushes.length < 430; i++) {
    const [x, z] = spot(.9);
    if (rand() > .3 + woods(x, z)) continue;           // undergrowth
    bushes.push(matrix(V(x, 0, z), rand() * 6.3, between(.55, 1.15)));
  }
  for (let i = bushes.length - 1; i >= 0; i--) if (laneGap(bushes[i].elements[12], bushes[i].elements[14]) < 1.6) bushes.splice(i, 1);
  aside(511, () => {                                   // hedgerow bushes along the field edges, and undergrowth
    for (const [x0, z0, x1, z1, kind] of FIELDS) if (kind !== 'pasture') for (const x of [x0, x1]) for (let z = z0 + 1; z < z1; z += 1.35) if (Math.abs(x - 112) > 5 && x < LAND.x1 && rand() < .8) bushes.push(matrix(V(x + between(-.3, .3), 0, z), rand() * 6.3, between(.8, 1.25)));
    for (let i = 0; i < 260; i++) { const x = between(SHIRE.x0, -26), z = between(SHIRE.z0, -HALF); if (openGround(x, z, .8) && oldShire(x, z)) bushes.push(matrix(V(x, 0, z), rand() * 6.3, between(.55, 1.15))); }
  });
  aside(77, () => { for (let i = 0; i < 4200; i++) { const x = between(NOOK.x0, NOOK.x1), z = between(NOOK.z0, NOOK.z1); if (!oldShire(x, z) && openGround(x, z, .7) && rand() < .2 + gloom(x, z) * .5) bushes.push(matrix(V(x, 0, z), rand() * 6.3, between(.6, 1.3) + gloom(x, z) * .35)); } });
  aside(606, () => {
    for (let i = 0; i < 420; i++) { const x = between(MERE.x0, MERE.x1), z = between(MERE.z0, MERE.z1); if (openGround(x, z, .7) && rand() < (lakeGap(x, z) > 24 ? .45 : .14) && !(x > -206 && Math.abs(z - 27) < 5)) bushes.push(matrix(V(x, 0, z), rand() * 6.3, between(.6, 1.3))); }
    for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, r = between(4.3, 6.2); if (Math.abs(a - 5.4) < .5) continue; bushes.push(matrix(V(CAVE.exit.x + Math.cos(a) * r, 0, CAVE.exit.z + Math.sin(a) * r), rand() * 6.3, between(1.1, 1.8))); }     // a thicket round the rocks, with one gap
  });
  for (let i = bushes.length - 1; i >= 0; i--) if (passGap(bushes[i].elements[12], bushes[i].elements[14]) < 1.6) bushes.splice(i, 1);
  const thinBush = bush.filter((_, i) => i % 3 === 0).map(g => { const p = g.attributes.position, c = V(0, 0, 0), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) c.add(v.fromBufferAttribute(p, i)); c.divideScalar(p.count); return g.clone().translate(-c.x, -c.y, -c.z).scale(1.6, 1.6, 1.6).translate(c.x, c.y, c.z); });
  const mound = leafMat(oakLeaf, .03); forest.push({ near: [[merge(bush), mound]], plain: [[merge(thinBush), mound]], list: bushes, tint: () => new THREE.Color(1, 1, 1), tone: 0x6f7a48, middle: .1, low: true });
}

