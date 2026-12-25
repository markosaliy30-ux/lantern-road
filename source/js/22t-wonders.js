// ---------- Wonders: what they do ----------
// The places themselves are built in 10-z-wonders*.js. Here: what moves, what can be pressed, what is found, and the list in the menu.
// Between players one message is enough: { k: 'wonder', w, n, by }. A guest asks the host, the host looks whether they stand there, and tells the others.
const oldWonders = SAVE.wonders && typeof SAVE.wonders === 'object' ? SAVE.wonders : {}, wonders = {
  found: Array.isArray(oldWonders.found) ? WONDERS.map(w => w.id).filter(id => oldWonders.found.includes(id)) : [], map: !!oldWonders.map, dug: !!oldWonders.dug, purse: !!oldWonders.purse, sang: !!oldWonders.sang, sword: !!oldWonders.sword, all: !!oldWonders.all,
  look: 0, sites: {}, busy: 0
};
const keepWonders = () => { const { found, map, dug, purse, sang, sword, all } = wonders; save('wonders', { found, map, dug, purse, sang, sword, all }); };
const wNear = (k, r, x = 0, z = 0, a = mine) => { if (doomsday.ruined || a.cave || a.house) return false; const p = WPLACE[k], [X, Z] = wIn(p, a.x, a.z); return Math.hypot(X - x, Z - z) < r; };
const wSpot = (k, x, y, z) => { const [X, Z] = wOut(WPLACE[k], x, z); return V(X, y, Z); };
const inDungeon = a => { if ((a.base || 0) + a.y > 3) return false; const D = KEEP.hole, [x, z] = wIn(WPLACE.keep, a.x, a.z); return x > D.x0 - .3 && x < D.x1 + .3 && z > D.z0 - .3 && z < D.z1 + .3; };
function findWonder(id) {
  if (wonders.found.includes(id)) return; wonders.found.push(id); const w = wonderOf[id], n = wonders.found.length; banner(w.name, w.says + ' · Wonders found ' + n + ' of ' + WONDERS.length); peal('ring', .16, 1.5); peal('ring', .12, 2, .25); bag.coins += 5; keepBag();
  if (n === WONDERS.length && !wonders.all) { wonders.all = true; setTimeout(() => { earn(100, 'You have found them all. Somebody hoped you would'); }, 5200); }
  keepWonders();
}
const foundHere = w => {
  if (w.id === 'dice') return inDungeon(mine); if (w.id === 'keep' && (mine.base || 0) < 3) return Math.hypot(mine.x - w.x, mine.z - w.z) < 23 && !inDungeon(mine);
  return w.r > 0 && (Math.hypot(mine.x - w.x, mine.z - w.z) < w.r || w.x2 !== undefined && Math.hypot(mine.x - w.x2, mine.z - w.z2) < w.r);
};

// ----- Things that move. Each is made when somebody first comes near, and stands still again when they have gone. -----
const wBone = 0xe6dcc4, wPart = (list, layer = 0) => { const m = prop(list); m.traverse(o => { o.layers.set(layer); o.castShadow = true; }); return m; }, wPuppet = new THREE.Object3D();
const wGroup = (k, x = 0, y = 0, z = 0, turn = 0) => { const g = new THREE.Group(), p = WPLACE[k]; g.position.copy(wSpot(k, x, y, z)); g.rotation.y = p.turn + turn; scene.add(g); return g; };
const wMany = (geo, n) => { const m = new THREE.InstancedMesh(geo, bodyMaterial, n); m.layers.set(1); m.frustumCulled = false; m.castShadow = false; return m; };
const paintAll = list => merge(list.map(([g, c]) => { g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); return paint(g, c); }));
const wPaint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), wMesh = (list, layer = 1) => { const m = new THREE.Mesh(paintAll(list), wPaint); m.layers.set(layer); m.castShadow = true; return m; }, wFlock = (list, n) => { const m = new THREE.InstancedMesh(paintAll(list), wPaint, n); m.layers.set(1); m.frustumCulled = false; return m; };
const setOne = (m, i, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => { const p = wPuppet; p.position.set(x, y, z); p.rotation.set(rx, ry, rz, 'YXZ'); p.scale.setScalar(s); p.updateMatrix(); m.setMatrixAt(i, p.matrix); };
const veilStuff = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: wind, uOpen: { value: 0 } }, vertexShader: `#include <hills>\nvarying vec2 q; void main(){ q = uv; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillAt(w.xyz).x; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec2 q; uniform float uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
  void main(){ vec2 p = q * vec2(12.0, 26.0) + vec2(sin(q.y * 6.0 + uTime * .5) * .4, uTime * .25); vec2 c = floor(p); float s = step(.86, h(c)) * smoothstep(.32, .0, length(fract(p) - .5)) * (.5 + .5 * sin(uTime * 3.0 + h(c + 3.0) * 6.3)); vec3 col = mix(vec3(.010, .014, .05), vec3(.05, .02, .10), q.y + .3 * sin(q.x * 5.0 + uTime * .7)); gl_FragColor = vec4(col + vec3(.8, .9, 1.0) * s, 1.0);\n#include <colorspace_fragment>\n}` });
Object.assign(veilStuff.uniforms, HILLS);
const doorLeaf = (k, color) => { const g = wGroup(k, 0, .14, 0), hinge = new THREE.Group(), v = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.42).translate(0, 1.21, 0), veilStuff); hinge.position.set(-.64, 0, .04); hinge.add(wMesh([[box(1.28, 2.42, .07).translate(.64, 1.21, 0), color], ...[-1, 1].flatMap(s => [.62, 1.78].map(y => [box(.86, .8, .02).translate(.64, y, s * .04), tint(color, .78)])), [new THREE.SphereGeometry(.05, 8, 6).translate(1.14, 1.12, .08), 0xe0b23a], [new THREE.SphereGeometry(.05, 8, 6).translate(1.14, 1.12, -.08), 0xe0b23a]], 0)); g.add(hinge, v); return { g, hinge, v, open: 0 }; };
const wSites = {
  doorA: { range: 90, make: () => doorLeaf('doorA', 0xa3322a), run: (o, dt) => leafRun('doorA', o, dt) }, doorB: { range: 90, make: () => doorLeaf('doorB', 0x2f5a8a), run: (o, dt) => leafRun('doorB', o, dt) },
  mice: { range: 55, make() {
    const g = wGroup('mice'), m = wFlock([[oval(.05, .045, .085).translate(0, .05, 0), 0x9a8878], [oval(.034, .034, .045).translate(0, .075, .085), 0xa89684], ...[-1, 1].map(s => [oval(.026, .028, .008).translate(s * .03, .112, .07), 0xd8a498]), [limb(V(0, .04, -.08), V(.03, .03, -.2), .008, .003, 4), 0xd8a498], [oval(.007, .007, .007).translate(0, .078, .132), 0x3a2420], [box(.075, .03, .05).translate(0, .07, .01), 0xa8322a]], 12);
    g.add(m); return { g, m, out: 0, mice: Array.from({ length: 12 }, (_, i) => ({ h: i % MICE.homes.length, t: i * 1.7, p: i * .52 })) }; },
  run(o, dt, time) {
    let big = 0; for (const a of company()) if (wNear('mice', 6.5, 0, 0, a) && (a.size || 1) > .6) big = 1; o.out = clamp(o.out + (big ? -2.4 : .5) * dt, 0, 1);
    o.mice.forEach((q, i) => { const [hx, hz, turn] = MICE.homes[q.h], a = q.p + time * .16, r = 2.15 + .35 * Math.sin(i * 2.3), X = Math.sin(a) * r, Z = .1 + Math.cos(a) * r, k = smooth(o.out, i / 26, .5 + i / 26), hop = Math.abs(Math.sin(time * 9 + i)) * .03, dx = hx + Math.sin(turn) * .4, dz = hz + Math.cos(turn) * .4; setOne(o.m, i, dx + (X - dx) * k, .02 + hop, dz + (Z - dz) * k, k < .97 ? Math.atan2(dx - X, dz - Z) + (big ? 0 : Math.PI) : a + Math.PI / 2, 0, 0, k < .03 ? 0 : 1); }); o.m.instanceMatrix.needsUpdate = true; } },
  duck: { range: 70, make() {
    const g = wGroup('duck'), d = makeDuck(true, false); let skin; d.duck.traverse(o => { if (o.isSkinnedMesh) skin = o; }); d.duck.removeFromParent(); const m = new THREE.InstancedMesh(skin.geometry, skin.material, 9); m.layers.mask = skin.layers.mask; m.frustumCulled = false;
    const crown = wMesh([[new THREE.CylinderGeometry(.05, .045, .035, 8, 1, true).translate(0, .02, 0), 0xf0c040], ...Array.from({ length: 6 }, (_, i) => [new THREE.ConeGeometry(.012, .04, 4).translate(Math.sin(i * 1.047) * .046, .055, Math.cos(i * 1.047) * .046), 0xf0c040])]); g.add(m, crown); return { g, m, crown, bow: 0 }; },
  run(o, dt, time) {
    o.bow = Math.max(0, o.bow - dt); const b = o.bow > 0 ? Math.sin(Math.min(1, o.bow) * 1.57) : 0; setOne(o.m, 0, 0, .67, .02, Math.sin(time * .5) * .12, -b * .1, 0, 1.5); o.crown.position.set(Math.sin(Math.sin(time * .5) * .12) * .3, .67 + .46 + b * .02, .34); o.crown.scale.setScalar(1.35);
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = 1.7 + Math.floor(i / 2) * .85; setOne(o.m, i + 1, s * .85, .02 + (o.bow > 1.6 ? Math.abs(Math.sin(time * 11 + i)) * .08 : 0), z, -s * 1.57 + s * .5 + Math.sin(time * .7 + i) * .15, b * .35, 0, .92 + i % 3 * .07); } o.m.instanceMatrix.needsUpdate = true; } },
  keep: { range: 60, make() {
    const D = KEEP.hole, g = wGroup('keep', D.x, 0, 0), b = wBone, bone = (p, q, r = .024) => [limb(V(...p), V(...q), r, r * .85, 6), b], ball = (p, r) => [oval(r, r, r).translate(...p), b];
    // He leans over the barrel with one hand beside the dice, and has a hat on, because there is a draught.
    const parts = [ball([0, .53, 6.3], .09), [box(.24, .1, .12).translate(0, .54, 6.3), b], ...Array.from({ length: 7 }, (_, i) => ball([0, .6 + i * .08, 6.3 + .012 * i * (i > 3 ? 1.4 : 1)], .034)), ...Array.from({ length: 5 }, (_, i) => [new THREE.TorusGeometry(.125 - Math.abs(i - 2) * .014, .013, 5, 14).rotateX(1.57).scale(1.12, 1, .82).translate(0, .8 + i * .062, 6.4), b]), bone([-.2, 1.09, 6.34], [.2, 1.09, 6.34], .02),
      bone([0, 1.1, 6.38], [0, 1.2, 6.42]), [oval(.098, .115, .115).translate(0, 1.31, 6.44), b], [box(.1, .05, .09).translate(0, 1.215, 6.49), b], ...[-1, 1].map(s => [oval(.026, .03, .02).translate(s * .04, 1.31, 6.542), 0x17110c]), [oval(.012, .02, .012).translate(0, 1.268, 6.55), 0x17110c], [box(.07, .008, .01).translate(0, 1.222, 6.537), 0x3a2e22],
      [new THREE.ConeGeometry(.12, .2, 9).translate(0, 1.48, 6.4), 0x7a2f2a], [new THREE.CylinderGeometry(.19, .19, .02, 12).translate(0, 1.4, 6.42), 0x7a2f2a], [limb(V(.1, 1.44, 6.4), V(.24, 1.62, 6.3), .012, .004, 4), 0xe8e0cc]];
    for (const s of [-1, 1]) parts.push(bone([s * .09, .53, 6.34], [s * .16, .5, 6.72], .03), bone([s * .16, .5, 6.72], [s * .17, .07, 6.8]), [box(.07, .04, .2).translate(s * .17, .03, 6.86), b], ball([s * .16, .5, 6.72], .038), ball([s * .2, 1.09, 6.34], .035)); parts.push(bone([-.2, 1.08, 6.34], [-.34, .84, 6.6]), bone([-.34, .84, 6.6], [-.16, .93, 7.18]), ...[-1, 0, 1].map(k => bone([-.16, .92, 7.18], [-.15 + k * .03, .9, 7.3], .009)));
    const arm = new THREE.Group(); arm.position.set(.2, 1.08, 6.34); arm.add(wMesh([bone([0, 0, 0], [.1, -.2, .3]), bone([.1, -.2, .3], [-.02, -.08, .74]), ...[-1, 0, 1].map(k => bone([-.02, -.09, .74], [-.03 + k * .03, -.12, .85], .009))])); g.add(wMesh(parts), arm);
    const die = wFlock([[box(.07, .07, .07), 0xf4ead0], ...[[0, 0, 1, 1], [1, 0, 0, 2], [0, 1, 0, 3], [0, -1, 0, 4], [-1, 0, 0, 5], [0, 0, -1, 6]].flatMap(([x, y, z, n]) => ({ 1: [[0, 0]], 2: [[1, 1], [-1, -1]], 3: [[1, 1], [0, 0], [-1, -1]], 4: [[1, 1], [-1, 1], [1, -1], [-1, -1]], 5: [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 0]], 6: [[1, 1], [1, 0], [1, -1], [-1, 1], [-1, 0], [-1, -1]] })[n].map(([a, b2]) => [box(x ? .003 : .013, y ? .003 : .013, z ? .003 : .013).translate(x * .035 + (x ? 0 : a * .019), y * .035 + (y ? 0 : x ? a * .019 : b2 * .019), z * .035 + (z ? 0 : b2 * .019)), 0x201812]))], 4); g.add(die);
    // Ravens on the tower.
    const flock = wFlock([[oval(.09, .1, .22), 0x14141a], [oval(.07, .07, .08).translate(0, .11, .2), 0x14141a], [new THREE.ConeGeometry(.022, .1, 5).rotateX(1.57).translate(0, .1, .31), 0x2e2a26], [box(.1, .015, .2).translate(0, 0, -.28), 0x101016], ...[-1, 1].map(s => [new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([s * .06, .05, .12, s * .06, .05, -.14, s * .5, .14, -.02], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)), 0x1a1a22])], 5); flock.position.set(KEEP.tx - D.x, KEEP.top, KEEP.tz); g.add(flock); return { g, arm, die, flock, roll: 9, dice: [3, 4, 6, 6], up: 0 }; },
  run(o, dt, time) {
    o.roll += dt; const r = o.roll; for (let i = 0; i < 4; i++) { const his = i > 1, from = his ? 1.5 : 0, t = clamp((r - from) / .9, 0, 1), n = o.dice[i], side = [[0, 0], [-1.57, 0], [0, -1.57], [0, 0], [3.14, 0], [0, 1.57], [1.57, 0]][n], e = 1 - t; setOne(o.die, i, (i % 2 ? .1 : -.06) + (his ? .06 : 0) + e * .1, .925 + Math.abs(Math.sin(t * 9)) * e * .3, 7.4 + (his ? -.13 : .13) + e * (his ? -.3 : .4), i * .8, side[0] + e * 14, side[1] + e * 9); } o.die.instanceMatrix.needsUpdate = true;
    o.arm.rotation.x = Math.sin(time * 1.3) * .03 - (r > 1.1 && r < 1.9 ? Math.sin((r - 1.1) / .8 * 3.14) * .5 : 0);
    let near = false; for (const a of company()) if (wNear('keep', 5.5, KEEP.tx, KEEP.tz, a) && (a.base || 0) + a.y > 8) near = true; o.up = clamp(o.up + (near ? .8 : -.12) * dt, 0, 1); for (let i = 0; i < 5; i++) { const a = i * 1.257 + (o.up > .02 ? time * .55 : 0), k = smooth(o.up, 0, 1), R = 3.9 + k * (3 + i); setOne(o.flock, i, Math.sin(a) * R, 1.2 + k * (4 + i * .8) + (k > .02 ? Math.sin(time * 9 + i) * .09 : 0), Math.cos(a) * R, k > .02 ? a + 1.57 : a + 3.14 + Math.sin(time * .6 + i * 2) * .5, 0, k * .25); } o.flock.instanceMatrix.needsUpdate = true; } },
  cat: { range: 45, make() {
    const g = wGroup('cat', 2.6, .51, 1.4, .5), c = 0xd8883a, w = 0xf4ead8; g.add(wMesh([[oval(.11, .13, .2).rotateX(-.5).translate(0, .15, -.02), c], [oval(.075, .1, .06).translate(0, .17, .1), w], ...[-1, 1].flatMap(s => [[limb(V(s * .05, .16, .1), V(s * .05, .02, .15), .028, .024, 6), w], [oval(.06, .07, .1).translate(s * .08, .07, -.08), c]])]));
    const head = new THREE.Group(); head.position.set(0, .33, .1); head.add(wMesh([[oval(.082, .075, .075), c], [oval(.04, .03, .03).translate(0, -.022, .06), w], [oval(.01, .008, .008).translate(0, -.008, .088), 0xc87a7a], ...[-1, 1].flatMap(s => [[new THREE.ConeGeometry(.03, .065, 4).rotateZ(-s * .25).translate(s * .048, .078, -.005), c], [oval(.014, .015, .008).translate(s * .032, .016, .07), 0x4a7a2a], [oval(.005, .013, .004).translate(s * .032, .016, .078), 0x101010], [limb(V(s * .03, -.02, .08), V(s * .13, -.01, .07), .0016, .001, 3), w]])]));
    const tail = new THREE.Group(); tail.position.set(0, .07, -.17); tail.add(wMesh([[limb(V(0, 0, 0), V(.12, -.02, -.06), .028, .026, 6), c], [limb(V(.12, -.02, -.06), V(.2, -.12, .02), .026, .022, 6), c], [limb(V(.2, -.12, .02), V(.2, -.27, .05), .022, .016, 6), w]])); g.add(head, tail); return { g, head, tail, purr: 0 }; },
  run(o, dt, time) { o.purr = Math.max(0, o.purr - dt); const [x, z] = wIn({ x: o.g.position.x, z: o.g.position.z, turn: o.g.rotation.y }, mine.x, mine.z), want = Math.hypot(x, z) < 7 && !o.purr ? clamp(Math.atan2(x, z), -1.2, 1.2) : Math.sin(time * .3) * .5; o.head.rotation.y += (want - o.head.rotation.y) * Math.min(1, dt * 3); o.head.rotation.z = o.purr ? Math.sin(time * 2.4) * .22 : 0; o.head.rotation.x = o.purr ? -.3 : 0; o.tail.rotation.z = Math.sin(time * (o.purr ? 3 : 1.1)) * .16; } },
  swords: { range: 90, make() {
    const g = wGroup('swords'), s = wMesh([[new THREE.CylinderGeometry(.012, .05, 1.05, 4).rotateY(.785).scale(1, 1, .4).rotateX(3.14).translate(0, -.52, 0), 0xf4f8ff], [box(.34, .05, .06), 0xe8b83a], [new THREE.CylinderGeometry(.022, .022, .2, 7).translate(0, .12, 0), 0x3a4a8a], [new THREE.IcosahedronGeometry(.04, 1).translate(0, .25, 0), 0xe8b83a]]); s.material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x54606e }); s.frustumCulled = false; g.add(s); return { g, s, who: null, t: 0 }; },
  run(o, dt, time) {
    const s = o.s; if (o.who) { o.t += dt; const a = o.who; if (o.t > 6.5 || a.down > 0 || !company().includes(a) || Math.hypot(a.x - o.g.position.x, a.z - o.g.position.z) > 25) { a.shine = 0; o.who = null; burst(wSpot('swords', 0, 2, 0), 0xfff0b0, 14, 2); return; }
      a.shine = smooth(o.t, 0, .5) * (1 - smooth(o.t, 6, 6.5)); const k = a.size || 1, [x, z] = wIn(WPLACE.swords, a.x - Math.cos(a.heading) * .24 * k, a.z + Math.sin(a.heading) * .24 * k); s.position.set(x, (a.base || 0) + a.y + 1.98 * k * (.55 + .45 * a.shine), z); s.rotation.set(3.14, 0, 0); s.scale.setScalar(k); if (Math.floor(o.t * 6) !== Math.floor((o.t - dt) * 6)) burst(wSpot('swords', x, s.position.y + .6 * k, z), 0xfff2c0, 2, 1.2);
    } else { s.position.set(0, 1.95 + .001 * Math.sin(time), 0); s.rotation.set(.06, .4, .05); s.scale.setScalar(1); if (Math.random() < dt * .8) burst(wSpot('swords', 0, 2.05, 0), 0xfff2c0, 1, .5); } } },
  yard: { range: 40, make() { const [x, z, turn] = GRAVES[11], g = wGroup('yard', x, 0, z, turn), h = new THREE.Group(); h.position.set(.1, -.7, .75); h.add(wMesh([[limb(V(0, 0, 0), V(0, .5, 0), .045, .04, 7), wBone], [oval(.055, .07, .025).translate(0, .56, 0), wBone], ...[-.045, -.015, .015, .045].map(q => [limb(V(q, .6, 0), V(q * 1.5, .73 - Math.abs(q) * .5, 0), .011, .008, 5), wBone]), [limb(V(-.05, .54, 0), V(-.12, .62, 0), .012, .009, 5), wBone]])); g.add(h); return { g, h, t: 9 }; },
    run(o, dt, time) { o.t += dt; if (day.dark > .6 && o.t > 25 && Math.random() < dt * .08 && wNear('yard', 12)) o.t = 0; const k = smooth(o.t, .7, 1.1) * (1 - smooth(o.t, 3.4, 3.9)); o.h.position.y = -.75 + k * .75; o.h.rotation.z = Math.sin(time * 9) * .4 * k; o.h.visible = k > .01; } },
  chest: { range: 60, make() {
    const g = wGroup('chest'), lid = new THREE.Group(); lid.position.set(0, .34, -.24); lid.add(wMesh([[new THREE.CylinderGeometry(.25, .25, .8, 10, 1, false, 0, 3.14).rotateZ(1.57).rotateX(3.14).rotateY(0).scale(1, .7, 1).translate(0, .02, .25), 0x7a4a2a], [box(.84, .05, .05).translate(0, .02, .5), 0xc89a3a]])); g.add(wMesh([[box(.8, .36, .5).translate(0, .16, 0), 0x6a4024], ...[-.3, .3].map(x => [box(.06, .37, .52).translate(x, .165, 0), 0xc89a3a]), [box(.68, .02, .4).translate(0, .33, 0), 0xe8b83a], ...Array.from({ length: 14 }, (_, i) => [new THREE.CylinderGeometry(.05, .05, .014, 8).rotateX(i * .7).translate(Math.sin(i * 2.4) * .26, .35, Math.cos(i * 2.4) * .14), 0xffd45a])]), lid, wMesh([[oval(.75, .16, .4).translate(-.95, 0, .1), 0x5a4028], [oval(.4, .1, .5).translate(.8, 0, -.2), 0x4e3824]])); return { g, lid, t: wonders.dug ? 9 : -1 }; },
    run(o, dt) { if (o.t < 0) { o.g.visible = false; return; } o.t += dt; const k = smooth(o.t, 0, 1.2); o.g.position.y = -.5 + k * .5; o.lid.rotation.x = -1.9 * smooth(o.t, 1.2, 1.9); } }
};
const leafRun = (k, o, dt) => { let near = false; for (const a of company()) if (wNear(k, 2.8, 0, 0, a)) near = true; if (hideGame.phase === 2) near = false; if (near && !o.open) playFrom('step', o.g.position.x, o.g.position.z, .2, 25, { rate: .6 }); o.open = clamp(o.open + (near ? 1.8 : -1.1) * dt, 0, 1); o.hinge.rotation.y = 1.95 * smooth(o.open, 0, 1); o.v.visible = o.open > .02; };
const wLive = k => wonders.sites[k]?.o;
GIANTFOOT.pool.material.dispose?.(); GIANTFOOT.pool.material = waterMat;

// ----- Through the door -----
const doorWas = { doorA: null, doorB: null };
function throughDoors() {
  if (hideGame.phase === 2 || mine.mount || mine.down > 0 || mine.cave || mine.house || (mine.base || 0) + mine.y > 1.2) { doorWas.doorA = doorWas.doorB = null; return; }
  for (const [k, to] of [['doorA', 'doorB'], ['doorB', 'doorA']]) {
    const P = WPLACE[k], [x, z] = wIn(P, mine.x, mine.z), was = doorWas[k], close = Math.abs(x) < .66 && Math.abs(z) < 1.6; doorWas[k] = close ? z : null; if (!close || was === null || was > 0 === z > 0) continue;
    const Q = WPLACE[to], turn = Q.turn - P.turn + Math.PI, side = -Math.sign(z) * Math.max(Math.abs(z), .35); [mine.x, mine.z] = wOut(Q, -x * .8, side); heading += turn; mine.heading += turn; yaw += turn; mine.stood = null; doorWas[k] = null; doorWas[to] = side;
    peal('wind', .16, 1.7); peal('ring', .1, .7); burst(V(mine.x, 1.2, mine.z), 0x9ab8ff, 22, 2.6); break;
  }
}

// ----- The mushroom rings: small, or light on your feet, for most of a minute -----
const ring = { kind: null, left: 0, grace: 0, in: null }, ringed = () => ring.left > 0 || ring.grace > 0, ringSmall = () => ring.left > 0 && ring.kind === 'small', RINGTIME = 45;
function wonderCharms() {
  if (hideGame.phase || mine.dead || doomsday.ruined) ring.left = 0; if (ring.kind && ring.left <= 0) { if (ring.kind === 'leap') mine.moon = !!cheat.own.moon; ring.kind = null; ring.grace = 4; burst(V(mine.x, (mine.base || 0) + 1, mine.z), 0xffd0b0, 10, 1.6); } if (ringSmall() && (mine.house || mine.cave || mine.mount)) ring.left = 0; if (ring.left > 0 && ring.kind === 'leap') mine.moon = true;
}
function stepRings(dt) {
  if (ring.left > 0) ring.left -= dt; else if (ring.grace > 0) ring.grace -= dt; let on = null; if (wNear('small', 1.35)) on = 'small'; else if (wNear('leap', 1.9)) on = 'leap';
  if (on && on !== ring.in && !hideGame.phase && !mine.mount && mine.y < 1) { if (ring.kind && ring.kind !== on && ring.kind === 'leap') mine.moon = !!cheat.own.moon; ring.kind = on; ring.left = RINGTIME; peal('ring', .14, on === 'small' ? 2.6 : 1.2); burst(V(mine.x, .6, mine.z), on === 'small' ? 0xff9a70 : 0x70b0ff, 20, 2.4); tell(on === 'small' ? 'The grass grows very quickly. Or is it you?' : 'Your feet forget the ground. Jump'); } ring.in = on;
}
// The host: a guest may be small or light if they have just stood in that ring.
function ringGuest(a, flags, size) {
  const now = performance.now(), R = a.rings ||= { small: 0, leap: 0 }; if (hideGame.phase) return; if (wNear('small', 2.6, 0, 0, a)) R.small = now + (RINGTIME + 12) * 1000; if (wNear('leap', 3.2, 0, 0, a)) R.leap = now + (RINGTIME + 12) * 1000; if (R.small > now && num(size) && size < 1) a.size = clamp(size, .3, 1); if (R.leap > now && flags & 128) a.moon = true;
}

// ----- What is done at a place, and seen by everybody -----
const WISHES = ['Splash. A voice says: Thank you, come again', 'Splash. A voice says: Exact change only', 'Your wish is number four hundred and six. Please wait', 'Splash. Somebody down there says: Ow'];
const WACTS = {                                        // [place, how near one must be, the largest number, what happens (n, who, is it you)]
  sneeze: ['giant', 24, 0, () => { const p = wSpot('giant', ...[GIANT2.nose[0], 4, 0]); wonders.sneeze = 1.3; setTimeout(() => { if (doomsday.ruined) return; playFrom('gr-snarl1', p.x, p.z, .9, 90, { rate: .6 }); playFrom('blow', p.x, p.z, .8, 90, { rate: .6 }); burst(p, 0xf0f6ff, 40, 9); if (wNear('giant', 9, ...GIANT2.nose) && !mine.mount && !(mine.down > 0)) { const d = Math.atan2(mine.x - p.x, mine.z - p.z); mine.y = Math.max(mine.y, .1); mine.vy = 7.5; wonders.gust = [Math.sin(d) * 8, Math.cos(d) * 8, 1]; tell('Bless you'); } }, 1300); }],
  well: ['well', 5, 7, (n, a, own) => { const p = wSpot('well', 0, 1, 0); burst(p, 0xffe080, 16, 2.4); playFrom('drip1', p.x, p.z, .6, 30, { rate: .7 }); setTimeout(() => { playFrom('splash', p.x, p.z, .4, 40); if (n === 3) rainDucks(p.x, p.z); if (!own) return; if (n === 0) earn(4, 'The well gives you change after all'); else if (n === 1) { if (bag.apple < 10) bag.apple++; keepBag(); tell('An apple floats up. It is dry'); } else if (n === 2) { mine.hp = mine.max || 100; tell('You feel as if you had slept for a week'); } else if (n === 3) tell('You wished for more ducks. Everybody does'); else tell(WISHES[n - 4]); }, 900); }],
  knock: ['yard', 14, 0, () => { const o = wLive('yard'), p = wSpot('yard', ...[GRAVES[11][0], 0, GRAVES[11][1]]); for (const t of [0, 250, 500]) setTimeout(() => playFrom('step', p.x, p.z, .5, 25, { rate: .8 }), t); if (o) o.t = 0; }],
  sword: ['swords', 5, 0, (n, a) => { const o = wLive('swords'); if (!o || o.who) return; o.who = a; o.t = 0; const p = o.g.position; playFrom('draw', p.x, p.z, .8, 60, { rate: .8 }); playFrom('ring', p.x, p.z, .5, 60, { rate: .8 }); burst(wSpot('swords', 0, 2, 0), 0xfff2c0, 30, 4); }],
  dig: ['chest', 5, 0, (n, a, own) => { const o = wLive('chest'), p = wSpot('chest', 0, .2, 0); burst(p, 0x6a4a2c, 26, 3.4); playFrom('heavy', p.x, p.z, .4, 40, { rate: 1.2 }); if (o && o.t < 0) o.t = 0; if (own) setTimeout(() => { wonders.dug = true; earn(60, "The captain's chest"); findWonder('chest'); keepWonders(); }, 2000); }],
  cat: ['cat', 6, 0, () => { const o = wLive('cat'); if (o) { o.purr = 6; playFrom('gr-sleep', o.g.position.x, o.g.position.z, .16, 14, { rate: 1.9, dull: .5 }); } }],
  dice: ['keep', 24, 1295, (n, a, own) => { const o = wLive('keep'), d = [0, 1, 2, 3].map(i => Math.floor(n / 6 ** i) % 6 + 1); if (o) { o.dice = d; o.roll = 0; } const p = wSpot('keep', KEEP.hole.x, 1, 7.4); for (const t of [100, 300, 1600, 1800]) setTimeout(() => playFrom('step', p.x, p.z, .4, 20, { rate: 1.9 }), t); if (own) setTimeout(() => { const you = d[0] + d[1], he = d[2] + d[3], won = you > he; if (won) { bag.coins += 10; keepBag(); play('ring', .1, 2.1); } tell('You: ' + you + '. The gambler: ' + he + (won ? '. He pays, and rattles' : you === he ? '. A tie is his. House rules' : '. He has all the time in the world')); wonders.busy = 0; }, 2700); }],
  bow: ['duck', 8, 0, () => { const o = wLive('duck'); if (o) o.bow = 2.4; const p = wSpot('duck', 0, 1, 0); for (let i = 0; i < 5; i++) setTimeout(() => playFrom('quack', p.x, p.z, .6 - i * .08, 40, { rate: i ? .9 + i * .14 : .6 }), i ? 500 + i * 160 : 100); }],
  janitor: ['janitor', 6, 0, () => { if (!net.guest && janitor) { janitor.asked = (janitor.asked || 0) + 1; mutter(janitor, janitor.asked % 2 ? 'They open every door here. Most should stay shut.' : 'Mind the wet part. It is all the wet part.'); } }]
};
const wonderHeard = (w, n, a) => { WACTS[w][3](n, a, a === mine); };
function wonderAct(w, n = 0) { wonders.busy = performance.now() + 700; if (net.guest) toHost({ k: 'wonder', w, n }); else if (net.host) toAll({ k: 'wonder', w, n, by: mine.id || 0 }); wonderHeard(w, n, mine); }
const wonderOk = m => own(WACTS, m.w) && Number.isInteger(m.n) && m.n >= 0 && m.n <= WACTS[m.w][2];
fromGuest.wonder = (a, m) => { const now = performance.now(); if (!wonderOk(m) || a.wondered > now) return; const [k, r] = WACTS[m.w], p = WPLACE[k]; if (doomsday.ruined || a.down > 0 || Math.hypot(a.x - p.x, a.z - p.z) > r + 6) return; a.wondered = now + 500; toAll({ k: 'wonder', w: m.w, n: m.n, by: a.id }, a.id); wonderHeard(m.w, m.n, a); };
fromHost.wonder = m => { const a = byId(m.by); if (a && a !== mine && wonderOk(m)) wonderHeard(m.w, m.n, a); };

const wFree = () => !wonders.busy || wonders.busy < performance.now(), wSit = () => !mine.mount && !(mine.down > 0) && wFree(), epitaphNear = () => { if (!wNear('yard', 11)) return -1; const [x, z] = wIn(WPLACE.yard, mine.x, mine.z); let best = -1, d = 1.7; GRAVES.forEach(([a, b], i) => { const q = Math.hypot(a - x, b + .5 - z); if (q < d) { d = q; best = i; } }); return best; };
USES.push(
  [() => wNear('giant', 3.4, ...GIANT2.nose) && !(wonders.sneeze > 0) && wSit() ? 'Tickle the nose' : '', () => { gesture(mine, 'pluck', 1.2); wonderAct('sneeze'); }],
  [() => wNear('well', 2.6) && wSit() ? 'Throw in a crown' : '', () => { if (spend(1)) wonderAct('well', Math.floor(Math.random() * 8)); }],
  [() => { const i = wSit() ? epitaphNear() : -1; return i < 0 ? '' : i === 11 ? 'Knock' : 'Read the stone'; }, () => { const i = epitaphNear(); if (i < 0) return; decree(...EPITAPHS[i]); if (i === 11) wonderAct('knock'); }],
  [() => wNear('swords', 2.6) && wSit() && !wLive('swords')?.who ? 'Pull the shining sword' : '', () => { if (honour.score < 25) { tell('It does not move. It seems to be thinking about you'); return peal('land', .2, 1.4); } wonderAct('sword'); banner('The sword comes out like butter', 'It was only waiting for somebody decent'); if (!wonders.sword) { wonders.sword = true; keepWonders(); earn(25, 'A purse was tied to the hilt'); } }],
  [() => wonders.map && !wonders.dug && wNear('chest', 1.8) && wSit() ? 'Dig here' : '', () => { gesture(mine, 'bow', 1.6); wonderAct('dig'); wonders.busy = performance.now() + 4000; }],
  [() => wNear('cat', 1.6, 2.6, 1.4) && wSit() && !(wLive('cat')?.purr > 0) ? 'Stroke the cat' : '', () => { gesture(mine, 'bow', 1.4); wonderAct('cat'); }],
  [() => wNear('duck', 2.6, 0, 1.6) && wSit() && !(wLive('duck')?.bow > 0) ? 'Bow to the king' : '', () => { gesture(mine, 'bow', 1.6); wonderAct('bow'); }],
  [() => wNear('tile', 1.5, 1.9, 4.7) && wSit() ? 'Read the plaque' : '', () => decree('Here the world began', 'One green tile. No sky, no road, nobody to see it. Please do not step on the grass')],
  [() => inDungeon(mine) && wNear('keep', 2, KEEP.hole.x, 8.4) && wSit() ? 'Play dice for 5 crowns' : '', () => { if (spend(5)) { gesture(mine, 'pluck', 1); wonderAct('dice', Math.floor(Math.random() * 1296)); wonders.busy = performance.now() + 3000; } }],
  [() => !wonders.purse && wNear('keep', 1.5, 1.2, 4.9) && (mine.base || 0) > 4 && wSit() ? 'Take the lost purse' : '', () => { wonders.purse = true; keepWonders(); earn(12, 'A purse, and a note: I will be right back'); }],
  [() => wNear('ship', 1.8, ...HILLSHIP.table) && (mine.base || 0) > 3 && wSit() ? 'Read the log book' : '', () => { const p = wSpot('ship', HILLSHIP.table[0], 0, HILLSHIP.table[1]); if (!wonders.map) { wonders.map = true; keepWonders(); }
    openDesk("The captain's log", 'The last pages', () => ['Day 1. Took the river. The cook says it is not on the chart.', 'Day 4. Less water than I had hoped.', 'Day 9. No water. The view is excellent.', 'Day 12. The crew have gone home on foot. I am burying the chest where a dead tree points, by the blue door in the far north-east, and then I shall go home too.', 'A map falls out from between the pages. You put it in your bag.'], () => Math.hypot(mine.x - p.x, mine.z - p.z) < 3); }],
  [() => wNear('stones', 7.5) && day.dark < .5 && wSit() && !wonders.sang && RUNES.spots.some(([x, z]) => wNear('stones', 1, x, z)) ? 'Listen' : '', () => { tell('Four flat stones, and all of them asleep. Come back in the dark'); wonders.busy = performance.now() + 4000; }]
);
USES.unshift([() => janitorNear(3.6) && wSit() ? 'Ask about the keys' : '', () => wonderAct('janitor')]);      // before the candlestick beside him
POSES.push((a, dt, time) => { if (a.shine > 0) { arm0(a.model.userData, -.24, .86, .1, a.shine, 1); a.model.userData.head.rotation.x -= .3 * a.shine; } });

// ----- The Listening Stones: at night each flat stone wakes under a foot and stays awake a little; all four together sing -----
const stoneAwake = [0, 0, 0, 0];
function listenStones(dt, time) {
  const L = RUNES.lit.value, night = day.dark > .45 && !doomsday.ruined; let all = night; for (let i = 0; i < 4; i++) { const [x, z] = RUNES.spots[i]; let on = false; if (night) for (const a of company()) if (a.y < .3 && !a.mount && wNear('stones', 1.05, x, z, a)) on = true; if (on && stoneAwake[i] <= 0) { const p = wSpot('stones', x, 0, z); playFrom('ring', p.x, p.z, .4, 50, { rate: [.6, .75, .9, 1.2][i] }); } stoneAwake[i] = on ? 12 : night ? Math.max(0, stoneAwake[i] - dt) : 0; if (!stoneAwake[i]) all = false; }
  if (all && RUNES.singing <= 0) { RUNES.singing = 40; RUNES.beat = 0; if (wNear('stones', 14)) { mine.hp = mine.max || 100; banner('The stones are awake', 'They have been waiting to be asked'); if (!wonders.sang) { wonders.sang = true; keepWonders(); earn(20, 'Something bright lies on the altar'); } } }
  if (RUNES.singing > 0) { RUNES.singing = night ? RUNES.singing - dt : 0; RUNES.beat -= dt; if (RUNES.beat <= 0) { RUNES.beat = 1.15; const p = WPLACE.stones, n = Math.floor(RUNES.singing * .87); playFrom('ring', p.x, p.z, .28, 60, { rate: [.6, .75, .9, .75, 1.2, .9, 1.5, 1.2][n % 8] }); } }
  const s = RUNES.singing > 0 ? Math.min(1, RUNES.singing / 3) : 0; for (let i = 0; i < 14; i++) { const want = !night ? 0 : i === 13 ? s : i > 8 ? Math.min(1, stoneAwake[i - 9] / 3) : s ? s * (.55 + .45 * Math.sin(time * 1.4 + i * .7)) : .1 * day.dark; L[i] += (want - L[i]) * Math.min(1, dt * 3); } RUNES.halo.k.value = s;
}
RUNES.singing = 0;

// ----- The janitor -----
WPLACE.janitor = { x: GC.ox + 3.4, z: GC.oz + 16.7, turn: 0 };
const janitor = npcs.find(n => n.look?.gold === 'janitor'); GOLD_SAY.janitor = ['Good evening.'];
const jan = { near: 0, said: 0, out: false, g: null }, janitorNear = r => !!janitor && jan.out && !mine.cave && !mine.house && Math.hypot(janitor.x - mine.x, janitor.z - mine.z) < r && Math.abs((janitor.base || 0) - (mine.base || 0)) < 1.6;
if (janitor) Object.assign(janitor, { holy: true, mute: true, goldSaid: Infinity, base: GC.U, gcl: 2, adorn(model, u) {      // white collar, a grey patch with no name on it, and the keys to every door
  model.updateMatrixWorld(true); const chest = (x, y) => { let z = .1; model.traverse(o => { const p = o.isMesh && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < .07 && Math.abs(p.getY(i) - y) < .07) z = Math.max(z, p.getZ(i)); }); return z; };
  const z = chest(.085, 1.27), list = [dress(box(.11, .055, .05).translate(.085, 1.27, z + .012), 0xa9adb4), ...[-1, 1].map(s => dress(box(.1, .06, .016).rotateZ(s * .5).rotateX(-.35).translate(s * .05, 1.425, chest(s * .05, 1.42) + .022), 0xffffff)), dress(new THREE.TorusGeometry(.05, .006, 5, 14).translate(-.17, .95, .175), 0x8a8478), ...Array.from({ length: 6 }, (_, i) => dress(box(.012, .075, .006).rotateZ((i - 2.5) * .28).translate(-.17 + (i - 2.5) * .017, .88, .175 + (i % 2) * .01), i % 2 ? 0xc8a040 : 0xa8a49a))];
  const p = this.badge = prop(list); p.traverse(o => o.layers.set(1)); p.visible = true; u.torso.add(p); p.applyMatrix4(new THREE.Matrix4().copy(u.torso.matrixWorld).invert().multiply(model.matrixWorld));
} });
function janitorCorner() {                             // his table, a mug of hot chocolate with cream, one candle, and its light on the polished floor
  const g = new THREE.Group(), R = Math.PI / 2; g.position.set(GC.ox + 5.4, GC.U, GC.oz + 16.9); const t = wMesh([[new THREE.CylinderGeometry(.34, .34, .04, 18).translate(0, .72, 0), 0x6a4028], [new THREE.CylinderGeometry(.035, .05, .7, 8).translate(0, .36, 0), 0x5a3420], [new THREE.CylinderGeometry(.18, .22, .04, 12).translate(0, .03, 0), 0x5a3420],
    [new THREE.CylinderGeometry(.055, .05, .12, 14).translate(-.1, .8, .06), 0xf0ece2], [new THREE.TorusGeometry(.034, .009, 6, 12).translate(-.165, .8, .06), 0xf0ece2], [new THREE.CylinderGeometry(.05, .05, .01, 14).translate(-.1, .858, .06), 0x4a2614], ...[[0, 0, .03], [.02, .012, .022], [-.018, .01, .022], [0, .026, .017]].map(([x, y, r]) => [oval(r, r * .7, r).translate(-.1 + x, .868 + y, .06 + x * .5), 0xfffaf0]), [new THREE.CylinderGeometry(.05, .06, .015, 12).translate(.12, .748, -.06), 0xc89a3a], [new THREE.CylinderGeometry(.02, .022, .16, 8).translate(.12, .83, -.06), 0xf4ead0]]);
  t.material = new THREE.MeshBasicMaterial({ vertexColors: true }); t.layers.set(0); t.castShadow = false;      // the rooms of the hall are painted with their light
  const flame = new THREE.Mesh(oval(.013, .038, .013).translate(.12, .95, -.06), new THREE.MeshBasicMaterial({ color: 0xffd890 })), pool = new THREE.Mesh(new THREE.CircleGeometry(3.3, 28).rotateX(-R).translate(-.7, .035, -.25), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...HILLS, uTime: wind }, vertexShader: `#include <hills>\nvarying vec2 q; void main(){ q = uv - .5; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillAt(modelMatrix[3].xyz).x; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `varying vec2 q; uniform float uTime; void main(){ float d = length(q) * 2.0, f = .94 + .06 * sin(uTime * 9.0) * sin(uTime * 5.3); gl_FragColor = vec4(vec3(.62, .34, .11) * pow(max(0.0, 1.0 - d), 1.7) * f + vec3(.5, .34, .16) * exp(-abs(q.x - .1) * 26.0) * smoothstep(.5, .0, abs(q.y)) * .35, 1.0);\n#include <colorspace_fragment>\n}` })); pool.renderOrder = 3; g.add(t, flame, pool); scene.add(g); return g;
}
function runJanitor(dt, time) {
  const n = janitor; if (!n) return; const far0 = Math.hypot(mine.x - GC.ox, mine.z - GC.oz) > 60; jan.out = day.dark > .4; if (!net.guest) { n.inside = !jan.out; n.hp = n.max; n.scared = 0; n.angry = false; if (jan.out && !doomsday.ruined && Math.abs((n.base || 0) - GC.U) > .4) { n.base = GC.U; n.gcl = 2; } }
  const up = !far0 && jan.out && !doomsday.ruined && mine.gcl >= 2; if (up && !jan.g) jan.g = janitorCorner(); if (jan.g) jan.g.visible = up; if (!jan.out) { n.group.visible = n.small = false; return; } if (far0) return;
  let who = null, d = 5.2; for (const a of company()) { const q = Math.hypot(a.x - n.x, a.z - n.z); if (q < d && !a.cave && Math.abs((a.base || 0) - (n.base || 0)) < 1.6) { d = q; who = a; } }
  jan.near = clamp(jan.near + (who ? 2.2 : -1.4) * dt, 0, 1); const k = smooth(jan.near, 0, 1), u = n.body?.userData; if (who && !net.guest) { n.speed = 0; n.quiet = 4; const t = Math.atan2(who.x - n.x, who.z - n.z), q = Math.atan2(Math.sin(t - n.heading), Math.cos(t - n.heading)); n.heading += q * Math.min(1, dt * 3.5); n.taskFor = Math.max(n.taskFor, 2.5); if (jan.said < performance.now() && jan.near > .9) { jan.said = performance.now() + 60000; mutter(n, 'I just did that floor.'); } }
  if (n.badge) n.badge.visible = true; if (k > 0 && u && n.group.visible && !n.small) { u.torso.rotation.x *= 1 - k; u.torso.rotation.y *= 1 - k; u.head.rotation.x = u.head.rotation.x * (1 - k) - .02 * k; wield(n, u, V(-.24, .12, .26), V(0, 1, 0), k); u.arms[1].shoulder && reach(u.arms[1], 1, V(.23, -.42, .06), k); }
}

// ----- Every frame, little; every quarter of a second, a little more -----
EACH.push((dt, time) => {
  const ruined = doomsday.ruined, calm = !mine.cave && !mine.house && !mine.tower; runJanitor(dt, time); if (mine.x < -300 && !wonders.gust) return;
  if (calm && !ruined) { throughDoors(); stepRings(dt); } if (wonders.gust) { const g = wonders.gust; mine.x += g[0] * dt; mine.z += g[1] * dt; if ((g[2] -= dt) < 0) wonders.gust = null; }
  wonders.look -= dt; if (wonders.look <= 0) {
    wonders.look = .25; const lamp = Math.min(1, day.lamp), glow = ruined ? 0 : .3 + .7 * lamp; if (calm && !ruined && !menu && !(mine.down > 0)) for (const w of WONDERS) if (!wonders.found.includes(w.id) && foundHere(w)) { findWonder(w.id); break; }
    for (const k in wSites) { const S = wonders.sites[k] ||= { o: null, on: false }, p = WPLACE[k], d = Math.hypot(camera.position.x - p.x, camera.position.z - p.z); S.on = !ruined && d < wSites[k].range && !mine.cave; if (S.on && !S.o) S.o = aside(6500, () => wSites[k].make()); if (S.o) S.o.g.visible = S.on; }
    for (const g of [KEEP.glow, MICE.glow, WPLACE.wellLight, WPLACE.yardLight]) if (g?.k) g.k.value = glow; for (const g of Object.values(WK.rings)) if (g?.k) g.k.value = ruined ? 0 : .55 + .45 * lamp; for (const m of WK.flames) { m.userData.range0 ??= m.userData.range; m.userData.range = ruined ? 0 : m.userData.range0; }
  }
  if (ruined) { RUNES.lit.value.fill(0); RUNES.halo.k.value = 0; for (const m of WK.flames) m.visible = false; return; }
  for (const k in wonders.sites) { const S = wonders.sites[k]; if (S.on) wSites[k].run(S.o, dt, time); } for (const m of WK.flames) if (m.visible) { const s = m.userData.size; m.scale.set(s * (1 + .08 * Math.sin(time * 9 + s * 9)), s * (1 + .16 * Math.sin(time * 12 + s * 5)), s); }
  const G = WPLACE.giant, near = Math.hypot(mine.x - G.x, mine.z - G.z); if (near < 260) { wonders.sneeze = Math.max(0, (wonders.sneeze || 0) - dt); const t = time % 6; WK.breath.value += ((wonders.sneeze ? 1.1 : .42 - .42 * Math.cos(time * 1.047)) - WK.breath.value) * Math.min(1, dt * 4); if (near < 45 && !wonders.sneeze && t < wonders.snore) playFrom('gr-sleep', G.x, G.z, .5, 55, { rate: .34, dull: .45 }); wonders.snore = t; }
  if (Math.hypot(mine.x - WPLACE.stones.x, mine.z - WPLACE.stones.z) < 170) listenStones(dt, time);
});

// ----- The list in the menu -----
{
  const s = document.createElement('section'), b = document.createElement('button'); s.className = 'sheet'; s.id = 'p-wonders'; s.hidden = true; $('p-friends').before(s); b.dataset.page = 'wonders'; b.textContent = 'Wonders'; $('mainmenu').append(b);
}
function showWonders(on) {
  const s = $('p-wonders'); s.hidden = !on; if (!on) return; const el = (t, text, cls) => { const e = document.createElement(t); e.textContent = text; if (cls) e.className = cls; return e; };
  s.replaceChildren(el('h2', 'Wonders'), el('p', 'Found ' + wonders.found.length + ' of ' + WONDERS.length + '. They are off the road, and nobody will show you the way.')); for (const w of WONDERS) { const got = wonders.found.includes(w.id), p = el('p', ''); p.append(el('b', got ? w.name : 'Not found yet'), document.createElement('br'), got ? w.says + '.' : w.rumour); if (!got) p.style.opacity = .72; s.append(p); } if (wonders.map && !wonders.dug) s.append(el('p', 'In your bag: a map. A blue door, a dead tree with one arm out, and a cross.')); s.append(el('button', 'Back', 'seal plain back')); s.scrollTop = 0;
}
