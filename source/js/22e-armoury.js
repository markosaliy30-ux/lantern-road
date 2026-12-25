// ---------- The king's armoury ----------
// Three weapons for the code 777: the Star-caller, which calls light down out of the sky; the Thunder-maul; and the
// Dragon's Brand. Everything is made the first time the code is used, so it costs nothing before that.
// A blow is described by a few numbers (who, which, where, which way). Every screen plays the same blow from them;
// only the host decides whom it kills.
let armoury = null;
const vision = { on: false, t: 0, seen: false, full: true, then: null };
const GREAT = [{ name: 'The Star-caller', says: 'Light from beyond the sky falls where the ring is' }, { name: 'The Thunder-maul', says: 'One blow, and the ground remembers it' }, { name: "The Dragon's Brand", says: 'Three swings, three fires. Keep striking' }];
{
  const slow3 = (keys, at, before, after) => paced(keys, at, before, after).map(k => ({ ...k }));
  MOVES.beckon = { length: 2.2, keys: [key(0, READY), key(.3, { r: [-.16, .06, .3], blade: [.1, 1, .25], t: [.34, .1, 0], y: -.12, R: [-.3, .12, .5], L: [.25, .1, .4] }), key(.62, { r: [-.2, .86, .14], blade: [-.02, 1, .02], t: [-.22, -.05, 0], y: .02 }), key(1.3, { r: [-.2, .88, .12], blade: [0, 1, 0], t: [-.26, -.05, 0], y: .02 }),
    key(1.5, { r: [-.12, .44, .5], blade: [0, .42, .95], t: [.24, .2, 0], y: -.1 }), key(1.95, { r: [-.12, .42, .5], blade: [0, .4, .95], t: [.24, .2, 0], y: -.1 }), key(2.2, READY)] };
  MOVES.quake = { keys: slow3(LEAP, .7, 1.5, 1.05), length: 2.35, hit: [1.14, 1.3], damage: 60, reach: 3, heavy: true };
  MOVES.fire1 = { keys: SLASH, length: 1.1, speed: 1.2, hit: [.44, .68], damage: 45, reach: 3, next: 'fire2', heavy: true };
  MOVES.fire2 = { keys: SLASH2, length: .85, speed: 1.1, hit: [.24, .52], damage: 45, reach: 3, next: 'fire3', heavy: true };
  MOVES.fire3 = { keys: slow3(CHOP, .36, 1.7, 1.2), length: 1.6, speed: 1.1, hit: [.6, .84], damage: 70, reach: 3.2, heavy: true };
}
const MOMENT = { quake: 1.14, fire1: .48, fire2: .34, fire3: .66 };      // when the blow leaves the weapon

function unleash() {                                   // attack, with one of the three in hand
  if (hero.down > 0 || vision.on) return; const m = hero.move && MOVES[hero.move];
  if (m) { if (m.next && hero.t > m.length * .25) hero.queued = true; return; }
  if (mine.house || mine.tower || mine.cave) return note('Not in here. It would come down on your head');
  holdGuard = false; start(hero, ['beckon', 'quake', 'fire1'][mine.might - 1]); hero.loosed = null;
  if (mine.might === 1) { const s = armoury.spot; hero.aimAt3 = { x: s.x, z: s.z, h: s.h }; heading = hero.heading = s.h; peal('ring', .22, .5); peal('ring', .18, .75, .3); peal('ring', .18, 1.12, .6); }
  else peal('draw', .2, .7);
}
function nextWeapon() {
  if (!mine.might || hero.move || vision.on) return; mine.might = mine.might % 3 + 1; peal('draw', .3, .8); burst(V(mine.x, (mine.base || 0) + mine.y + 1.1, mine.z), [0xaecbff, 0xcfe0ff, 0xff9a3c][mine.might - 1], 20, 2.6); decree(GREAT[mine.might - 1].name, GREAT[mine.might - 1].says);
}
// ----- Between players -----
fromGuest.smite = (a, m) => {
  const now = performance.now(), n = [m.w, m.v, m.x, m.z, m.h]; if (!net.charms || !n.every(num) || m.w !== a.might || !a.might || !(m.v >= 0 && m.v < 3) || a.down > 0 || a.cave || a.house || Math.hypot(m.x - a.x, m.z - a.z) > (m.w === 1 ? 62 : 9) || a.smites > now) return;
  a.smites = now + (m.w === 1 ? 2200 : m.w === 2 ? 1000 : 260); strike3(a, m.w, Math.floor(m.v), m.x, m.z, m.h); toAll({ k: 'smite', id: a.id, w: m.w, v: m.v, x: m.x, z: m.z, h: m.h }, a.id);
};
fromHost.smite = m => { const a = byId(m.id); if (a && a !== mine && [m.w, m.v, m.x, m.z, m.h].every(num) && GREAT[m.w - 1]) strike3(a, m.w, m.v, m.x, m.z, m.h); };
function letFly(w, v, x, z, h) {                       // my own blow: seen at once here, and told to the others
  strike3(mine, w, v, x, z, h); const m = { k: 'smite', id: mine.id || 0, w, v, x: near2(x), z: near2(z), h: near2(h) }; if (net.guest) toHost(m); else if (net.host) toAll(m);
}
function strike3(a, w, v, x, z, h) { openArmoury(); armoury.strike(a, w, v, x, z, h); }

// ----- What is broken, and how it is put back -----
const razed = { inst: [], solids: [], trunks: [], corners: new Map(), soot: [], lamps: [], wild: [] };
const isRock = g => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.min.y < -.28 && g.boundingBox.max.y < 1.2; };
// Destroy everything that grows or stands within r of a spot: trees, bushes, grass, fences, lamp posts, carts. Returns where trees stood.
function fell(x, z, r) {
  if (doomsday.ruined) return [];                          // hook: nuke
  const stumps = [], seen = new Set(), found = (tx, tz, s) => { const id = Math.round(tx * 4) + ',' + Math.round(tz * 4); if (!seen.has(id)) { seen.add(id); stumps.push([tx, tz, s]); } };
  const pass = (m, total) => {
    const at = middle(m), R = m.boundingSphere.radius + r + (m.userData.center ? 6 : 0); if ((at.x - x) ** 2 + (at.z - z) ** 2 > R * R || isRock(m.geometry) || road.meshes.includes(m)) return;
    if (m.userData.center && !m.userData.own) { m.userData.own = true; m.instanceMatrix = m.instanceMatrix.clone(); }      // patches of farmland share one list of blades; this one now differs
    const e = m.instanceMatrix.array, w = m.matrixWorld.elements, box = m.geometry.boundingBox; let any = false;
    for (let i = 0; i < total; i++) {
      const k = i * 16, px = e[k + 12], pz = e[k + 14], wx = w[0] * px + w[8] * pz + w[12], wz = w[2] * px + w[10] * pz + w[14], dx = wx - x, dz = wz - z; if (dx * dx + dz * dz > r * r || !(e[k] || e[k + 1] || e[k + 2])) continue;
      const tall = Math.hypot(e[k + 4], e[k + 5], e[k + 6]) * box.max.y; if (tall > 3 && box.min.y > -.2 && box.min.y < .02) found(wx, wz, Math.hypot(e[k], e[k + 1], e[k + 2]));
      razed.inst.push([m, k, e.slice(k, k + 12)]); e.fill(0, k, k + 12); any = true;
    }
    if (any) m.instanceMatrix.needsUpdate = true;
  };
  for (const m of far) if (m.isInstancedMesh && !m.userData.total) pass(m, m.count);
  for (const m of chunks) pass(m, m.userData.total || m.count);
  const cells = typeof forest !== 'undefined' && forest.cells;      // the forest that dissolves into the distance keeps its own lists
  if (cells) for (const c of cells.values()) { if (Math.abs(c.x - x) > 8 + r || Math.abs(c.z - z) > 8 + r) continue; for (let i = c.trees.length - 1; i >= 0; i--) { const t = c.trees[i]; if (Math.hypot(t.x - x, t.z - z) > r) continue; if (t.tall > 3) found(t.x, t.z, t.s); razed.wild.push([c, t]); c.trees.splice(i, 1); forest.stale = true; } }
  const gone = s => Math.hypot(s[0] - x, s[1] - z) < r + Math.min(.3, s[2] * .4) && s[2] <= 1;
  for (let i = solids.length - 1; i >= 0; i--) if (gone(solids[i])) { razed.solids.push(solids[i]); solids[i] = solids[solids.length - 1]; solids.pop(); grid = null; }
  for (let i = darkTrees.length - 1; i >= 0; i--) if (gone(darkTrees[i])) { const t = darkTrees[i]; razed.trunks.push(t); darkTrees.splice(i, 1); if (fiend.tree === t) fiend.tree = null; }
  lanterns.forEach((l, i) => { if (l.at.y < -40 || l.room || l.tower || Math.hypot(l.at.x - x, l.at.z - z) > r + .5) return; razed.lamps.push([l, i, l.at.y, l.pool]); l.at.y -= 60; l.pool = -60; showLamp(l, i); });
  return stumps;
}
function showLamp(l, i) {
  lanterns.halo.geometry.attributes.position.setY(i, l.at.y); lanterns.halo.geometry.attributes.position.needsUpdate = true;
  lanterns.pools.setMatrixAt(i, matrix(V(l.at.x, l.pool ?? .075, l.at.z))); lanterns.pools.instanceMatrix.needsUpdate = true; lanterns.flame.setMatrixAt(i, matrix(l.at)); lanterns.flame.instanceMatrix.needsUpdate = true;
}
// Things built into the town (carts, stalls, benches) are cut out of its walls triangle by triangle; houses are only blackened.
function wreck(x, z, r) {
  if (doomsday.ruined) return 0;                           // hook: nuke
  let hits = 0;
  for (const m of scene.children) {
    const g = m.geometry, tag = !m.isInstancedMesh && !m.userData.holy && g?.attributes.house; if (!tag || !g.attributes.color) continue; if (!g.boundingSphere) g.computeBoundingSphere();
    const c = g.boundingSphere.center, R = g.boundingSphere.radius + r + 2; if ((c.x - x) ** 2 + (c.z - z) ** 2 > R * R) continue;
    const p = g.attributes.position, col = g.attributes.color, a = p.array, h = tag.array; let cut = false, burnt = false;
    for (let i = 0; i < p.count; i += 3) {
      const k = i * 3;
      if (h[i] === 0) {
        const dx = (a[k] + a[k + 3] + a[k + 6]) / 3 - x, dz = (a[k + 2] + a[k + 5] + a[k + 8]) / 3 - z; if (dx * dx + dz * dz > r * r || a[k + 1] > 4.5 || a[k + 1] < -5 || Math.max(a[k + 1], a[k + 4], a[k + 7]) < .1) continue;
        if (!razed.corners.has(m)) razed.corners.set(m, []); razed.corners.get(m).push([k, a.slice(k, k + 9)]); for (let j = 3; j < 9; j++) a[k + j] = a[k + j % 3]; cut = true; hits++;
      } else for (let j = i; j < i + 3; j++) { const dx = p.getX(j) - x, dz = p.getZ(j) - z, d = Math.sqrt(dx * dx + dz * dz); if (d > r + 1.7) continue; const s = .22 + .5 * smooth(d, r * .5, r + 1.7), o = [col.getX(j), col.getY(j), col.getZ(j)]; if (o[0] + o[1] + o[2] < .06) continue; razed.soot.push([col, j, o]); col.setXYZ(j, o[0] * s, o[1] * s * .92, o[2] * s * .85); burnt = true; }
    }
    if (cut) p.needsUpdate = true; if (burnt) col.needsUpdate = true;
  }
  return hits;
}
function restoreAll() {
  mendDoom();                                          // hook: nuke
  for (const [m, k, e] of razed.inst.reverse()) { m.instanceMatrix.array.set(e, k); m.instanceMatrix.needsUpdate = true; }
  for (const s of razed.solids) solids.push(s); for (const t of razed.trunks) darkTrees.push(t); if (razed.solids.length) grid = null;
  for (const [c, t] of razed.wild) { c.trees.push(t); forest.stale = true; }
  for (const [l, i, y, pool] of razed.lamps) { l.at.y = y; l.pool = pool; showLamp(l, i); }
  for (const [m, list] of razed.corners) { for (const [k, a] of list) m.geometry.attributes.position.array.set(a, k); m.geometry.attributes.position.needsUpdate = true; }
  for (const [col, j, o] of razed.soot.reverse()) { col.setXYZ(j, ...o); col.needsUpdate = true; }
  razed.inst = []; razed.solids = []; razed.trunks = []; razed.lamps = []; razed.soot = []; razed.wild = []; razed.corners.clear(); armoury?.clean();
}
const skinOf = n => n.folk && !n.body ? null : n.model.userData.body?.material;      // hook: folk (no body yet: dressPerson() blackens it)
const char = n => { const m = skinOf(n); if (!m && n.folk) n.charred = true; if (m?.color && !n.charred) { n.charred = true; m.color.setRGB(.1, .085, .08); } }, unchar = n => { if (n.charred) { n.charred = false; skinOf(n)?.color.setRGB(1, 1, 1); } };
// Everyone within r of a spot. Only the host's game (or a player alone) comes past the first line.
function blast(a, x, z, r, damage, { force = 7, lift = 0, burn = true, once = null } = {}) {
  if (net.guest) return; smiting = true;
  try {
    for (const n of npcs) {
      if (n.inside || n.gone || n.dead || n.holy || n.house || !!n.cave !== !!a.cave || once?.has(n)) continue; const dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz) || .01; if (d > r + (n.girth || .55) - .4) continue;
      once?.add(n); const from = { x: n.x - dx / d, z: n.z - dz / d, y: 0, freeze: 0, kx: 0, kz: 0, move: 'leap', killer: false, friend: a.friend, id: a.id }, big = n.boss || n.grendel;
      n.hp = Math.max(0, n.hp - damage * (big ? 1.4 : 1));
      if (n.hp === 0) {
        if (n.boss) { if (cheat.loose) wardenFalls(a); else bossFalls(a); } else { n.group.updateMatrixWorld(true); die(n, a, 'leap', 'head'); if (n.dead) { if (n.dead.t < 0) n.dead.t = 0; n.dead.knelt = false; if (!n.grendel && !n.fiend && damage > 80) for (const cut of ['sword', 'leg', 'arm']) if (Math.random() < .6) sever(n, cut, Math.atan2(dx, dz)); } }
        n.kx += dx / d * force * 1.6; n.kz += dz / d * force * 1.6; if (burn) char(n);
      } else {
        n.stun = Math.max(n.stun || 0, big ? .5 : 1.3); n.wince = { t: 0, side: 1 }; if (n.boss) { if (n.state === 'fight') staggerBoss(n, 100); } else if (!n.grendel) { n.move = null; leaveTask(n); push(n, from, force, 8); if (lift && !n.fiend) n.vy = lift; if (!n.armed && !n.fiend) n.scared = 8; }
        burst(V(n.x, (n.base || 0) + 1.2, n.z), 0xffc878, 8, 3);
      }
      if (!n.bandit && !n.boss && !n.fiend && !n.grendel) alarm(n);
    }
    if (net.duel) for (const b of company()) if (b !== a && !b.cave === !a.cave && !b.house && Math.hypot(b.x - x, b.z - z) < r && !once?.has(b)) { once?.add(b); const from = a === mine ? mine : a; if (b === mine) hurt(mine, from, Math.min(60, damage), { crush: true }); else hurtFriend(b, from, Math.min(60, damage), { crush: true }); }
  } finally { smiting = false; }
}

// ----- In the hand -----
function bearArms(a, dt, time) {
  const u = a.model.userData, want = a.might || 0; if (!u.sword) return; if (want) openArmoury();
  if ((u.great || 0) !== want) {
    u.plainSword ||= u.sword.geometry; u.sword.geometry = want ? armoury.arms[want - 1].geo : u.plainSword; u.glow?.removeFromParent(); u.glow = null; u.great = want; a.armed3 = want;
    if (want) { u.glow = armoury.arms[want - 1].glow(); u.sword.add(u.glow); a.drawn = true; } else if (a === mine) { a.drawn = false; if (a.move && MOMENT[a.move] || a.move === 'beckon') a.move = null; }
  }
  if (!want) return; if (!a.move) a.drawn = true;
  if (a !== mine) return; const m = a.move;            // the moment the blow leaves the weapon
  if (m === 'beckon' && a.t > .62) {
    if (a.loosed !== a.seq) { a.loosed = a.seq; armoury.beacon(a); peal('swing', .4, .5); const at = a.aimAt3; showVision(() => letFly(1, 0, at.x, at.z, at.h)); }
  } else if (MOMENT[m] && a.t > MOMENT[m] && a.loosed !== a.seq) {
    a.loosed = a.seq; const s = Math.sin(a.heading), c = Math.cos(a.heading), k = m === 'quake' ? 1.7 * Math.sqrt(a.size || 1) : .7; letFly(want, m === 'fire2' ? 1 : m === 'fire3' ? 2 : 0, a.x + s * k, a.z + c * k, a.heading);
  }
  if (m === 'quake') { if (a.t > .3 && a.called !== a.seq) { a.called = a.seq; armoury.gather(a); } if (a.t > .28 && a.t < .4 && a.y === 0 && !a.fly) a.vy = 4.2; }
}

// ----- Light, fire, smoke and stone: everything below is built once, the first time it is wanted -----
const HILLY = typeof HILLS === 'undefined' ? { head: '', lift: '', uniforms: {} } : { head: '#include <hills>\n', lift: 'w.y += hillAt(w.xyz).x;', uniforms: HILLS };
const NOISE = `float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }`;
// A material of light: `place` may move the point p, `paint` sets the colour c (added to the picture unless solid).
const lightMat = (uniforms, place, paintIt, solid = false) => new THREE.ShaderMaterial({
  uniforms: { ...uniforms, ...HILLY.uniforms, uTime: wind }, side: THREE.DoubleSide, transparent: !solid, depthWrite: solid, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
  vertexShader: `${HILLY.head}uniform float uTime; varying vec2 vS; varying vec3 vN, vW; varying float vH;
    void main(){ vS = uv; vec3 p = position; vH = p.y; ${place}
      vec4 w = modelMatrix * vec4(p, 1.0); w.w = 1.0; ${HILLY.lift} vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uTime; varying vec2 vS; varying vec3 vN, vW; varying float vH; ${NOISE}
    ${Object.entries(uniforms).map(([k, u]) => `uniform ${u.value.isColor || u.value.isVector3 ? 'vec3' : 'float'} ${k};`).join(' ')}
    void main(){ vec4 c = vec4(1.0); ${paintIt} gl_FragColor = c;\n#include <colorspace_fragment>\n}`
});
const FLAME = `vec3 flame(float k){ return k > .82 ? vec3(1.0, .95, .72) : k > .62 ? vec3(1.0, .72, .2) : k > .38 ? vec3(1.0, .36, .05) : vec3(.62, .09, .02); }`;

function openArmoury() {
  if (armoury) return;
  const pixels = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const level = () => FLASH[flash][1], at = (x, z) => groundAt(x, z), lie = (x, z) => (Math.abs(x) < STREET ? .085 : .03) + at(x, z), rnd = k => (Math.random() - .5) * 2 * k;

  // ----- Motes: one pool of soft, blocky puffs for flame, smoke, dust and sparks. Glowing ones add light, the others cover. -----
  const MOTES = 620, mp = new Float32Array(MOTES * 3), mc = new Float32Array(MOTES * 4), ml = new Float32Array(MOTES * 3), moteGeo = new THREE.BufferGeometry(), motes = Array.from({ length: MOTES }, () => ({ life: 0 })); let nextMote = 0, moteLeft = false;
  for (const [n, a, k] of [['position', mp, 3], ['aColor', mc, 4], ['aLook', ml, 3]]) moteGeo.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage));
  const moteMat = new THREE.ShaderMaterial({ uniforms: { ...HILLY.uniforms, uTall: { value: 400 }, uDay: daylight }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `${HILLY.head}attribute vec4 aColor; attribute vec3 aLook; uniform float uTall; varying vec4 vC; varying vec3 vL;
      void main(){ vC = aColor; vL = aLook; vec4 w = modelMatrix * vec4(position, 1.0); w.w = 1.0; ${HILLY.lift} vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; gl_PointSize = min(uTall * .7, aLook.x * uTall * projectionMatrix[1][1] * .5 / max(.3, -v.z)); if (aLook.x < .001) gl_Position = vec4(2.0); }`,
    fragmentShader: `uniform vec3 uDay; varying vec4 vC; varying vec3 vL; ${NOISE}
      void main(){ vec2 q = (floor(gl_PointCoord * 9.0) + .5) / 9.0 - .5; float d = length(q) * 2.0, puff = smoothstep(1.0, .35, d + (hash(floor(gl_PointCoord * 9.0) + vL.z * 37.0) - .5) * .5) * vC.a; if (puff < .02) discard;
        gl_FragColor = vec4(vC.rgb * mix(uDay * .8 + .06, vec3(1.0), vL.y) * puff, puff * (1.0 - vL.y));\n#include <colorspace_fragment>\n}` });
  const cloud = new THREE.Points(moteGeo, moteMat); cloud.frustumCulled = false; cloud.renderOrder = 40; cloud.visible = false; scene.add(cloud);
  const hue1 = new THREE.Color(), hue2 = new THREE.Color();
  function mote(x, y, z, vx, vy, vz, o) { const m = motes[nextMote]; nextMote = (nextMote + 1) % MOTES; m.x = x; m.y = y; m.z = z; m.vx = vx; m.vy = vy; m.vz = vz; m.life = m.long = o.life * (.7 + Math.random() * .6); m.o = o; m.seed = Math.random(); }
  function updateMotes(dt) {
    let any = false;
    for (let i = 0; i < MOTES; i++) {
      const m = motes[i]; if (m.life <= 0) { ml[i * 3] = 0; continue; } any = true; m.life -= dt; const o = m.o, k = 1 - Math.max(0, m.life / m.long), drag = Math.exp(-(o.drag || 0) * dt);
      m.vx *= drag; m.vz *= drag; m.vy = m.vy * drag + (o.up || 0) * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; if (o.bounce && m.y < .05 + groundAt(m.x, m.z)) { m.vy = Math.abs(m.vy) * .4; m.y = .05 + groundAt(m.x, m.z); }
      hue1.copy(o.from).lerp(hue2.copy(o.to), Math.min(1, k * 1.3)); mp[i * 3] = m.x; mp[i * 3 + 1] = m.y; mp[i * 3 + 2] = m.z; mc[i * 4] = hue1.r; mc[i * 4 + 1] = hue1.g; mc[i * 4 + 2] = hue1.b; mc[i * 4 + 3] = (o.alpha || 1) * (1 - k * k) * Math.min(1, k * 12 + .3);
      ml[i * 3] = m.life > 0 ? o.size * (1 + (o.grow || 0) * k) * (.7 + m.seed * .6) : 0; ml[i * 3 + 1] = o.glow ?? 1; ml[i * 3 + 2] = m.seed;
    }
    cloud.visible = any; if (any) { for (const n of ['position', 'aColor', 'aLook']) moteGeo.attributes[n].needsUpdate = true; moteMat.uniforms.uTall.value = worldTarget.height; }
    return any;
  }
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const FIRE = { life: .7, size: .55, grow: .5, up: 5, drag: 1.4, from: C(0xffc860, 1.5), to: C(0xc02a08), alpha: .85 }, EMBER = { life: 1.6, size: .075, up: 1.4, drag: .9, from: C(0xffd070, 2.4), to: C(0xff4a10, 1.4) }, SMOKE = { life: 2.6, size: .8, grow: 2.2, up: .8, drag: 1.1, from: C(0x3a332e), to: C(0x6b635c), alpha: .5, glow: 0 },
    DUST = { life: 1.7, size: .9, grow: 2, up: -.5, drag: 2.2, from: C(0x8f7d62), to: C(0xa39680), alpha: .62, glow: 0 }, SPARK = { life: .8, size: .1, up: -9, drag: .3, from: C(0xffffff, 2.5), to: C(0x6aa8ff, 2), bounce: true }, STAR = { life: .7, size: .14, up: 0, drag: 1, from: C(0xffffff, 2), to: C(0x5a90ff, 1.6) }, HOT = { ...SPARK, from: C(0xfff0c0, 2.6), to: C(0xff5a14, 1.6) };

  // ----- Lumps: earth, stone and burning wood thrown into the air -----
  const LUMPS = 130, lumpMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), LUMPS), lumps = Array.from({ length: LUMPS }, () => ({ age: 99, p: V(0, -90, 0), v: V(0, 0, 0), s: V(1, 1, 1), r: V(0, 0, 0) })); let nextLump = 0;
  lumpMesh.frustumCulled = false; lumpMesh.castShadow = true; lumpMesh.visible = false; for (let i = 0; i < LUMPS; i++) lumpMesh.setColorAt(i, C(0xffffff)); scene.add(lumpMesh);
  function lump(x, y, z, force, up, size, color, long = 1) { const l = lumps[nextLump], a = Math.random() * 6.3, f = force * (.3 + Math.random() * .9); l.age = 0; l.p.set(x, y, z); l.v.set(Math.cos(a) * f, up * (.5 + Math.random() * .8), Math.sin(a) * f); const s = size * (.5 + Math.random()); l.s.set(s, s * (.6 + Math.random() * .5), s * long); l.r.set(Math.random() * 6, Math.random() * 6, 4 + Math.random() * 8); lumpMesh.setColorAt(nextLump, C(color, .7 + Math.random() * .6)); lumpMesh.instanceColor.needsUpdate = true; nextLump = (nextLump + 1) % LUMPS; }
  function updateLumps(dt) {
    let any = false; lumps.forEach((l, i) => {
      if (l.age < 9) { any = true; l.age += dt; const floor = at(l.p.x, l.p.z) + l.s.y * .6; if (!l.still) { l.v.y -= 13 * dt; l.p.addScaledVector(l.v, dt); l.r.x += l.r.z * dt; l.r.y += l.r.z * .6 * dt; if (l.p.y < floor && l.v.y < 0) { l.p.y = floor; l.v.multiplyScalar(.42); l.v.y = Math.abs(l.v.y) * .7; l.r.z *= .4; } } }
      lumpMesh.setMatrixAt(i, matrix(l.p, l.r.y, l.age < 9 ? l.s.clone().multiplyScalar(1 - smooth(l.age, 7, 9)) : 0, l.r.x)); });
    lumpMesh.visible = any; lumpMesh.instanceMatrix.needsUpdate = true;
  }
  // Burnt stumps: black, split and still red inside.
  const STUMPS = 90, stumpMesh = (() => {
    const g = new THREE.CylinderGeometry(.24, .36, .62, 9, 3).translate(0, .3, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i); if (y > .55 && Math.hypot(p.getX(i), p.getZ(i)) > .1) p.setY(i, y + .16 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5)); else if (y > .55) p.setY(i, .4); if (y < .1) { const k = 1 + .3 * Math.max(0, Math.sin(a * 4)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
    g.computeVertexNormals(); paint(g, (x, y, z) => Math.hypot(x, z) < .1 && y > .35 ? 0xff7a20 : tint(0x1c1613, .7 + .8 * Math.abs(Math.sin(x * 40 + z * 31)))); const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), STUMPS); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  })(); let nextStump = 0;
  function burn(list) { for (const [x, z, s] of list) { stumpMesh.setMatrixAt(nextStump, matrix(V(x, at(x, z), z), Math.random() * 6, V(1, .7 + Math.random() * .7, 1).multiplyScalar(clamp(s, .6, 1.5)))); nextStump = (nextStump + 1) % STUMPS; stumpMesh.count = Math.min(STUMPS, stumpMesh.count + 1); stumpMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 5; i++) lump(x + rnd(.4), 1 + Math.random() * 3.5, z + rnd(.4), 6, 8, .13, i % 2 ? 0x241a14 : 0x5a3c24, 3 + Math.random() * 3); for (let i = 0; i < 9; i++) mote(x + rnd(.6), .5 + Math.random() * 5, z + rnd(.6), rnd(3), 1 + Math.random() * 4, rnd(3), i % 3 ? EMBER : FIRE); mote(x, 1.6, z, rnd(.5), 1.2, rnd(.5), SMOKE); } }

  // ----- Marks on the ground: a strip burnt by the beam, and discs of soot or cracks. All follow the ground point by point. -----
  const charTex = pixels(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const e = Math.abs(x + 1 - w / 2) / (w / 2), n = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1, wob = .16 * Math.sin(y / h * 12.566) + .1 * Math.sin(y / h * 31.4 + x); if (e + n * .34 + wob * .5 > .98) continue; const s = 10 + n * 16; g.fillStyle = `rgba(${s + 6},${s + 2},${s},${clamp((1.02 - e) * 2.4, .25, .94)})`; g.fillRect(x, y, 2, 2); } });
  const hotTex = pixels(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { let x = w * (.28 + .44 * ((k * .37) % 1)), a = 0; for (let y = 0; y <= h; y += 2) { const back = Math.sin(y / h * Math.PI); x += Math.sin(y * .5 + k * 9) * 1.2 * back + Math.sin(y * .17 + k * 5) * back; g.fillStyle = k % 3 ? '#ff8a2a' : '#ffd890'; g.fillRect(Math.round(x / 2) * 2, y, 2 + (y >> 3 & 1) * 2, 2); } } const s = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.globalCompositeOperation = 'lighter'; const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(.12, '#000'); l.addColorStop(.5, '#7a3208'); l.addColorStop(.88, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const BIT = .5, LONG = 58, flat = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10, transparent: true, depthWrite: false };
  const strips = Array.from({ length: 6 }, () => {
    const pos = new Float32Array(LONG * 5 * 3), col = new Float32Array(LONG * 5 * 3), uv = [], idx = [], nor = []; for (let i = 0; i < LONG; i++) for (let j = 0; j < 5; j++) { uv.push(j / 4, i * BIT / 3); nor.push(0, 1, 0); if (i && j) { const a = i * 5 + j; idx.push(a - 6, a - 5, a, a - 6, a, a - 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); const hot = geo.clone(); hot.setAttribute('position', geo.attributes.position); hot.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const soot = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: charTex, side: THREE.DoubleSide, ...flat })), glow = new THREE.Mesh(hot, new THREE.MeshBasicMaterial({ map: hotTex, vertexColors: true, side: THREE.DoubleSide, ...flat, blending: THREE.AdditiveBlending, polygonOffsetUnits: -14 }));
    for (const m of [soot, glow]) { m.frustumCulled = false; m.visible = false; m.renderOrder = m === soot ? 20 : 21; m.receiveShadow = m === soot; scene.add(m); } return { soot, glow, pos, col, born: [], n: 0, spots: [], age: 1e9 };
  }); let nextStrip = 0;
  function newStrip() { const s = strips[nextStrip]; nextStrip = (nextStrip + 1) % strips.length; s.n = 0; s.age = 0; s.born.length = s.spots.length = 0; s.col.fill(0); s.soot.visible = s.glow.visible = true; return s; }
  function addBit(s, x, z, h, wide, hide) { if (s.n >= LONG) return; const c = Math.cos(h), n = Math.sin(h); for (let j = 0; j < 5; j++) { const o = (j / 2 - 1) * wide, px = x + c * o, pz = z - n * o, k = (s.n * 5 + j) * 3; s.pos[k] = px; s.pos[k + 1] = hide ? -40 : lie(px, pz); s.pos[k + 2] = pz; } s.born.push(s.age); s.spots.push([x, z]); s.n++; for (const m of [s.soot, s.glow]) { m.geometry.setDrawRange(0, Math.max(0, s.n - 1) * 24); m.geometry.attributes.position.needsUpdate = true; } }
  function updateStrip(s, dt) {
    if (s.age > 40) return; s.age += dt; if (s.n && s.age < 24) smoulder(s, dt);
    if (s.glow.visible) { for (let i = 0; i < s.n; i++) { const q = s.age - s.born[i], k = Math.exp(-q * .32) * (1 + 2.2 * Math.exp(-q * 2.5)) * (.82 + .18 * Math.sin(wind.value * 3 + i * 1.7)), b = Math.exp(-q * .9); for (let j = 0; j < 5; j++) { const n = (i * 5 + j) * 3; s.col[n] = k * 1.5; s.col[n + 1] = k * (.75 + b); s.col[n + 2] = k * (.45 + b * 2); } } s.glow.geometry.attributes.color.needsUpdate = true; if (s.age > 22) s.glow.visible = false; }
  }
  function smoulder(s, dt) { const k = 1 - smooth(s.age, 8, 24); s.puff = (s.puff || 0) + dt * 26 * k; while (s.puff > 1) { s.puff--; const [x, z] = s.spots[Math.floor(Math.random() * s.spots.length)]; if (Math.random() < .35) mote(x + rnd(.8), .3 + at(x, z), z + rnd(.8), rnd(.3), .7, rnd(.3), SMOKE); else mote(x + rnd(.9), .1 + at(x, z), z + rnd(.9), rnd(.5), .8 + Math.random(), rnd(.5), Math.random() < .3 && s.age < 5 ? FIRE : EMBER); } }
  const discGeo = () => { const g = new THREE.PlaneGeometry(2, 2, 12, 12).rotateX(-Math.PI / 2); g.setAttribute('flat', g.attributes.position.clone()); return g; };
  const crackTex = pixels(384, 384, (g, w) => {        // a few long cracks that thin out and fork
    g.translate(w / 2, w / 2); g.fillStyle = '#fff'; const s = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(77);
    const run = (x, y, a, l, t, fork) => { const a0 = a; for (let d = 0; d < l; d++) { if (d % 9 === 0) a = a0 + (s() - .5) * 1.5; x += Math.cos(a); y += Math.sin(a); const q = Math.max(1, Math.round(t * (1 - d / l) + s() * .8)); g.fillRect(Math.round(x - q / 2), Math.round(y - q / 2), q, q); if (fork && d > 14 && s() < .028) run(x, y, a0 + (s() < .5 ? 1 : -1) * (.45 + s() * .6), (l - d) * .55, t * (1 - d / l) * .75, fork - 1); } };
    for (let i = 0; i < 9; i++) run(0, 0, i * .698 + s() * .4, 105 + s() * 75, 6, 2);
  });
  const sootTex = pixels(128, 128, (g, w) => { for (let y = 0; y < w; y += 2) for (let x = 0; x < w; x += 2) { const dx = x - w / 2, dy = y - w / 2, d = Math.hypot(dx, dy) / (w / 2), a = Math.atan2(dy, dx), n = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1, ray = .14 * Math.sin(a * 9) + .1 * Math.sin(a * 17 + 2); if (d + n * .3 - ray > .9) continue; const s = 9 + n * 14; g.fillStyle = `rgba(${s + 5},${s + 1},${s},${clamp((1 - d) * 2.6, .3, .95)})`; g.fillRect(x, y, 2, 2); } });
  const heatTex = pixels(128, 128, (g, w) => { const l = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); l.addColorStop(0, '#fff'); l.addColorStop(.3, '#ff9a40'); l.addColorStop(.62, '#7a2206'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, w); });
  const discs = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(discGeo(), new THREE.MeshLambertMaterial({ map: sootTex, side: THREE.DoubleSide, ...flat })), h = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ map: heatTex, side: THREE.DoubleSide, ...flat, blending: THREE.AdditiveBlending, polygonOffsetUnits: -14 })); for (const o of [m, h]) { o.frustumCulled = false; o.visible = false; o.renderOrder = o === m ? 19 : 22; scene.add(o); } m.receiveShadow = true; return { m, h, age: 99, hold: 60 }; }); let nextDisc = 0;
  function disc(x, z, r, kind = 'soot', heat = 1) {
    const d = discs[nextDisc]; nextDisc = (nextDisc + 1) % discs.length; const g = d.m.geometry, f = g.attributes.flat, p = g.attributes.position, turn = Math.random() * 6.3, c = Math.cos(turn) * r, s = Math.sin(turn) * r; for (let i = 0; i < p.count; i++) { const px = x + f.getX(i) * c - f.getZ(i) * s, pz = z + f.getX(i) * s + f.getZ(i) * c; p.setXYZ(i, px, lie(px, pz) + .004, pz); } p.needsUpdate = true; g.boundingSphere = null;
    d.m.material.map = kind === 'crack' ? crackTex : sootTex; d.m.material.color.setHex(kind === 'crack' ? 0x15100c : 0xffffff); d.h.material.map = kind === 'crack' ? crackTex : heatTex; d.kind = kind; d.heat = heat; d.age = 0; d.m.visible = d.h.visible = true;
  }
  const updateDisc = (d, dt) => { if (d.age > 60) return; d.age += dt; if (d.h.visible) { const k = d.heat * Math.exp(-d.age * (d.kind === 'crack' ? .55 : .8)), w = Math.exp(-d.age * 1.6); d.h.material.color.setRGB(k * 1.6, k * (.45 + w), k * (.12 + w * 1.3)); if (k < .01) d.h.visible = false; } };

  // ----- The beam -----
  const beams = Array.from({ length: 2 }, () => {
    const g = new THREE.Group(), tube = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0), u = { uK: { value: 0 }, uBase: { value: 0 } };
    const layer = (wide, power, r, gg, b, grain) => { const m = new THREE.Mesh(tube, lightMat({ uK: u.uK }, 'p.xz *= 1.0 + .05 * sin(uTime * 38.0 + p.y * 9.0);', `
      float e = abs(dot(normalize(vec3(vN.x, 0.0, vN.z)), normalize(vec3(cameraPosition.x - vW.x, 0.0, cameraPosition.z - vW.z)))); float y = vW.y; float n = noise(vec2(vS.x * 22.0, y * .22 + uTime * 26.0)) * .6 + noise(vec2(vS.x * 60.0, y * .5 + uTime * 40.0)) * .4;
      float k = pow(e, ${power.toFixed(1)}) * (1.0 - ${grain.toFixed(2)} + ${grain.toFixed(2)} * 2.0 * n) * uK; k = floor(k * 12.0 + .5) / 12.0; c = vec4(vec3(${r}, ${gg}, ${b}) * k, 1.0);`)); m.userData.wide = wide; m.frustumCulled = false; m.renderOrder = 30; g.add(m); return m; };
    const layers = [layer(.62, 1.1, '3.2', '3.3', '3.4', .1), layer(1.35, 2, '.75', '1.15', '2.2', .55), layer(3.1, 3, '.1', '.2', '.62', .5)];
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lightMat({ uK: u.uK }, '', 'float d = length(vS - .5) * 2.0; float k = pow(max(0.0, 1.0 - d), 2.2) * uK; k = floor(k * 14.0 + .5) / 14.0; c = vec4(vec3(1.5, 1.35, 1.6) * k, 1.0);')); halo.frustumCulled = false; halo.renderOrder = 31; g.add(halo); g.visible = false; scene.add(g); return { g, layers, halo, u, on: false };
  });
  const rings = Array.from({ length: 5 }, () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(1, .93, 1, 56, 1, true).translate(0, .5, 0), lightMat({ uK: { value: 0 }, uTint: { value: new THREE.Color() } }, '', 'float n = noise(vec2(vS.x * 90.0, uTime * 6.0)) * .6 + noise(vec2(vS.x * 34.0, 3.0)) * .6; float k = step(vS.y, n * .9) * pow(1.0 - vS.y, 1.4) * uK; c = vec4(uTint * k, 1.0);')); m.frustumCulled = false; m.renderOrder = 29; g.add(m); g.visible = false; scene.add(g); return { g, m, t: 9, reach: 1 }; }); let nextRing = 0;
  function ring(x, z, reach, color, tall = 1.6, last = .7) { const r = rings[nextRing]; nextRing = (nextRing + 1) % rings.length; r.g.position.set(x, at(x, z), z); r.m.material.uniforms.uTint.value.set(color).multiplyScalar(1.8); Object.assign(r, { t: 0, reach, tall, last }); r.g.visible = true; }
  const updateRing = (r, dt) => { if (!r.g.visible) return; r.t += dt; const k = r.t / r.last; if (k >= 1) { r.g.visible = false; return; } const e = 1 - (1 - k) ** 3; r.m.scale.set(r.reach * e + .2, r.tall * (1 - k * .7), r.reach * e + .2); r.m.material.uniforms.uK.value = (1 - k) ** 1.2; };

  // ----- Lightning -----
  const bolts = Array.from({ length: 9 }, () => { const n = 15, g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 12).fill(1), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 8).map((_, i) => i % 4 < 2 ? 0 : 1), 2));
    for (let i = 1; i < n; i++) for (const s of [0, 2]) { const a = i * 4 + s, b = a - 4; idx.push(b, b + 1, a, b + 1, a + 1, a); } g.setIndex(idx); const m = new THREE.Mesh(g, lightMat({ uK: { value: 0 } }, '', 'float e = 1.0 - abs(vS.x - .5) * 2.0; c = vec4((e > .45 ? vec3(2.6, 2.8, 3.2) : vec3(.35, .6, 1.8)) * uK, 1.0);')); m.frustumCulled = false; m.visible = false; m.renderOrder = 32; scene.add(m); return { m, n, life: 0, a: V(0, 0, 0), b: V(0, 0, 0), wide: .1 }; }); let nextBolt = 0;
  function shapeBolt(o) { const p = o.m.geometry.attributes.position, d = o.a.distanceTo(o.b), j = Math.min(2.2, d * .07); for (let i = 0; i < o.n; i++) { const k = i / (o.n - 1), e = Math.sin(k * Math.PI), x = o.a.x + (o.b.x - o.a.x) * k + rnd(j) * e, y = o.a.y + (o.b.y - o.a.y) * k + rnd(j * .5) * e, z = o.a.z + (o.b.z - o.a.z) * k + rnd(j) * e, w = o.wide * (1.2 - k * .7); p.setXYZ(i * 4, x - w, y, z); p.setXYZ(i * 4 + 1, x + w, y, z); p.setXYZ(i * 4 + 2, x, y, z - w); p.setXYZ(i * 4 + 3, x, y, z + w); } for (let i = 0; i < o.n; i++) { o.m.geometry.attributes.uv.setX(i * 4, 0); o.m.geometry.attributes.uv.setX(i * 4 + 1, 1); o.m.geometry.attributes.uv.setX(i * 4 + 2, 0); o.m.geometry.attributes.uv.setX(i * 4 + 3, 1); } o.m.geometry.attributes.uv.needsUpdate = p.needsUpdate = true; }
  function bolt(a, b, wide = .1, life = .26) { const o = bolts[nextBolt]; nextBolt = (nextBolt + 1) % bolts.length; o.a.copy(a); o.b.copy(b); o.wide = wide; o.life = o.long = life; o.flick = 0; o.m.visible = true; shapeBolt(o); }
  const updateBolt = (o, dt) => { if (o.life <= 0) return; o.life -= dt; o.flick += dt; if (o.flick > .05) { o.flick = 0; shapeBolt(o); } o.m.material.uniforms.uK.value = Math.max(0, o.life / o.long) * (.6 + Math.random() * .5); if (o.life <= 0) o.m.visible = false; };

  // ----- Teeth of rock thrown up around the maul's blow -----
  const TEETH = 46, toothGeo = (() => { const g = new THREE.ConeGeometry(.34, 1.5, 5, 2).translate(0, .55, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.2) { p.setX(i, p.getX(i) + Math.sin(p.getY(i) * 5 + i) * .05); } g.computeVertexNormals(); return paint(g, (x, y) => y > .9 ? 0x9a9184 : y > .3 ? 0x7a7064 : 0x4a3a2a); })();
  const teethSets = Array.from({ length: 2 }, () => { const m = new THREE.InstancedMesh(toothGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), TEETH); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return { m, t: 99, list: [] }; }); let nextTeeth = 0;
  function teeth(x, z, r) { const o = teethSets[nextTeeth]; nextTeeth = (nextTeeth + 1) % 2; o.t = 0; o.m.visible = true; o.list = Array.from({ length: TEETH }, (_, i) => { const k = i / TEETH, d = r * (.34 + .66 * Math.sqrt(k)), a = i * 2.4 + rnd(.2); return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, a, d, s: (.5 + Math.random() * .75) * (1.25 - k * .55) }; }); }
  const updateTeeth = (o, dt) => { if (!o.m.visible) return; o.t += dt; if (o.t > 4.4) { o.m.visible = false; return; } o.list.forEach((q, i) => { const t = o.t - q.d / 26, up = t < 0 ? 0 : Math.min(1, t / .09) * (1 + .18 * Math.exp(-t * 9) * Math.cos(t * 40)) * (1 - smooth(o.t, 2.6 + q.d * .1, 4.3)); o.m.setMatrixAt(i, matrix(V(q.x, at(q.x, q.z) - .1 + (up - 1) * 1.3 * q.s, q.z), -q.a + Math.PI / 2, up > 0 ? q.s : 0, .5 + .25 * Math.sin(i * 7))); }); o.m.instanceMatrix.needsUpdate = true; };

  // ----- Waves of fire from the Brand -----
  const waveGeo = (() => { const pos = [], uv = [], idx = [], N = 30, sheet = (fn) => { const base = pos.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= 4; j++) { const q = (i / N * 2 - 1), k = j / 4; pos.push(...fn(q, k)); uv.push(i / N, k); if (i && j) { const a = base + i * 5 + j; idx.push(a - 6, a - 5, a, a - 6, a, a - 1); } } };
    const arc = (q, r) => [Math.sin(q * 1.25) * r, Math.cos(q * 1.25) * r - .45]; sheet((q, k) => { const [x, z] = arc(q, 1 - k * .5 * (1 - q * q)); return [x, .05 * k, z]; }); sheet((q, k) => { const [x, z] = arc(q, 1); return [x, k * .85 * (1 - q * q * .8), z - k * .22]; }); sheet((q, k) => { const [x, z] = arc(q, .97); return [x, -k * .3 * (1 - q * q), z - k * .1]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const fires = Array.from({ length: 5 }, () => { const g = new THREE.Group(), m = new THREE.Mesh(waveGeo, lightMat({ uK: { value: 0 } }, '', `${''}
      float n = noise(vec2(vS.x * 17.0, vS.y * 3.2 - uTime * 7.5)) * .62 + noise(vec2(vS.x * 41.0, vS.y * 7.0 - uTime * 12.0)) * .38, heat = (1.12 - vS.y) * (.52 + n * .8) * smoothstep(0.0, .16, vS.x) * smoothstep(1.0, .84, vS.x) * (.35 + .65 * uK);
      if (heat < .24 + (1.0 - uK) * .4) discard; vec3 f = heat > .86 ? vec3(1.9, 1.75, 1.2) : heat > .64 ? vec3(1.7, 1.0, .25) : heat > .42 ? vec3(1.35, .42, .06) : vec3(.6, .1, .02); c = vec4(f * uK, 1.0);`)); m.frustumCulled = false; m.renderOrder = 33; g.add(m); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); return { g, m, on: false }; }); let nextFire = 0;

  // ----- The ring that shows where the light will fall -----
  const markTex = pixels(256, 256, (g, w) => { g.translate(w / 2, w / 2); g.strokeStyle = g.fillStyle = '#fff'; for (const [r, t] of [[120, 4], [108, 2], [74, 2]]) { g.lineWidth = t; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.translate(0, -91); g.lineWidth = 3; g.beginPath(); g.moveTo(-5, 9); g.lineTo(-5, -9); g.lineTo(i % 3 ? 5 : -5, i % 2 ? -1 : -9); g.moveTo(-5, i % 4 * 3 - 4); g.lineTo(6, i % 5 * 3 - 5); g.stroke(); g.restore(); } g.lineWidth = 3; for (const s of [0, Math.PI]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = s + i * Math.PI * 2 / 3; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * 72, Math.cos(a) * 72); } g.stroke(); } g.fillRect(-4, -4, 8, 8); });
  const mark = new THREE.Mesh(discGeo(), new THREE.MeshBasicMaterial({ map: markTex, ...flat, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); mark.frustumCulled = false; mark.visible = false; mark.renderOrder = 23; scene.add(mark);
  const spot = { x: 0, z: 0, h: 0, k: 0 };
  function aimMark(dt, time) {
    const show = mine.might === 1 && !menu && !vision.on && !mine.house && !mine.tower && !mine.cave && !(mine.down > 0), busy3 = mine.move === 'beckon' || beams.some(b => b.on && b.a === mine); spot.k = clamp(spot.k + (show ? 4 : -4) * dt, 0, 1); mark.visible = spot.k > 0; if (!mark.visible) return;
    if (!busy3 || !mark.placed) {                      // look up to reach further, down to bring it nearer
      const h = yaw + Math.PI, far3 = clamp(9.5 + (.32 - pitch) * 68 + mine.y * .5, 8, 48);
      const to = keepOnLand(mine.x + Math.sin(h) * far3, mine.z + Math.cos(h) * far3, 3), k = mark.placed ? Math.min(1, dt * 14) : 1; spot.x += (to[0] - spot.x) * k; spot.z += (to[1] - spot.z) * k; spot.h = Math.atan2(spot.x - mine.x, spot.z - mine.z); mark.placed = true;
    }
    const r = 2.7 * (mine.move === 'beckon' ? 1 - .35 * smooth(mine.t, .2, .7) : 1 + Math.sin(time * 3) * .03) * smooth(spot.k, 0, 1), f = mark.geometry.attributes.flat, p = mark.geometry.attributes.position, a = time * (mine.move === 'beckon' ? 3 : .5), c = Math.cos(a) * r, s = Math.sin(a) * r;
    for (let i = 0; i < p.count; i++) { const x = spot.x + f.getX(i) * c - f.getZ(i) * s, z = spot.z + f.getX(i) * s + f.getZ(i) * c; p.setXYZ(i, x, lie(x, z) + .03, z); } p.needsUpdate = true; const glow = mine.move === 'beckon' ? 2.4 : 1.1; mark.material.color.setRGB(.5 * glow, .72 * glow, 1.25 * glow);
  }

  // ----- The weapons themselves -----
  const S = (r1, r2, h, y, n = 8) => new THREE.CylinderGeometry(r1, r2, h, n).translate(0, y, 0), gold = 0xc9993f, iron = 0x6d7480, dark = 0x3a3f4a, wood = 0x4a3020;
  const flameGeo = (() => { const list = []; for (let i = 0; i < 3; i++) list.push(new THREE.PlaneGeometry(.62, 1.75, 6, 14).translate(0, 1.02, 0).rotateY(i * Math.PI / 3)); return merge(list); })();
  const solidLight = body => lightMat({}, body[0], body[1], true), glowMesh = (geo, mat) => () => { const m = new THREE.Mesh(geo, mat); m.layers.set(1); return m; };
  const starMat = solidLight(['p *= 1.0 + .06 * sin(uTime * 7.0);', 'float k = .5 + .5 * sin(vH * 40.0 + uTime * 6.0); c = vec4(mix(vec3(.35, .62, 1.0), vec3(.95, .98, 1.0), step(.45, k)), 1.0);']);
  const stormMat = solidLight(['', 'float k = noise(vec2(vS.x * 9.0 + floor(uTime * 14.0) * 3.7, vS.y * 9.0)); if (vS.x > 1.5) discard; c = vec4(k > .52 ? vec3(.93, .97, 1.0) : vec3(.3, .55, 1.0), 1.0);']);
  const brandMat = solidLight(['p.x += sin(uTime * 11.0 + p.y * 7.0) * .035 * p.y; p.z += cos(uTime * 9.0 + p.y * 6.0) * .035 * p.y;', `float e = abs(vS.x - .5) * 2.0, up = vS.y, n = noise(vec2(vS.x * 5.0, up * 6.0 - uTime * 6.0)) * .65 + noise(vec2(vS.x * 12.0, up * 13.0 - uTime * 9.0)) * .35, heat = (1.0 - e) * (1.25 - up * .72) + n * .6 - .42; if (heat < .3) discard; c = vec4(heat > .8 ? vec3(1.0, .92, .62) : heat > .6 ? vec3(1.0, .66, .16) : heat > .43 ? vec3(.95, .3, .04) : vec3(.55, .08, .02), 1.0);`]);
  const arms = [
    { // a long staff with a brass sphere of rings, and a splinter of a star held inside
      geo: mergeGeometries([dress(S(.021, .026, 1.75, .28), wood, ['leather', 2, 14]), dress(S(.032, .036, .05, 1.13), gold), dress(S(.036, .03, .04, -.58), gold), dress(S(.03, .03, .16, .0), 0x7a2a20, ['leather', 2, 20]), dress(new THREE.TorusGeometry(.19, .014, 5, 18).translate(0, 1.36, 0), gold), dress(new THREE.TorusGeometry(.17, .012, 5, 18).rotateY(Math.PI / 2).translate(0, 1.36, 0), 0xa87a2c), dress(new THREE.TorusGeometry(.2, .011, 5, 18).rotateX(1.2).translate(0, 1.36, 0), 0xe0b860), ...[0, 1, 2, 3].map(i => dress(new THREE.ConeGeometry(.018, .13, 5).translate(0, 1.62, 0).applyMatrix4(matrix(V(0, 0, 0), i * Math.PI / 2, 1, 0)), gold)).slice(0, 1), dress(new THREE.ConeGeometry(.012, .1, 4).rotateX(Math.PI).translate(0, -.65, 0), iron)]),
      glow: glowMesh(new THREE.OctahedronGeometry(.085, 0).scale(1, 1.5, 1).translate(0, 1.36, 0), starMat) },
    { // a maul far too big to lift, its iron split by light
      geo: mergeGeometries([dress(S(.024, .027, 1.35, .32), wood, ['leather', 2, 18]), dress(S(.04, .03, .07, -.37), iron), dress(box(.4, .4, .74).translate(0, 1.08, 0), dark, ['plate', 1, 1]), ...[-1, 1].flatMap(s => [dress(box(.48, .48, .13).translate(0, 1.08, s * .36), iron, ['plate', 1, 1]), dress(box(.36, .36, .06).translate(0, 1.08, s * .45), 0x8d95a2), dress(box(.42, .05, .05).translate(0, 1.3, s * .18), gold), dress(box(.42, .05, .05).translate(0, .86, s * .18), gold)]), dress(new THREE.ConeGeometry(.07, .18, 6).translate(0, 1.37, 0), iron)]),
      glow: glowMesh(merge([box(.415, .24, .05).translate(0, 1.08, 0), box(.415, .05, .3).translate(0, 1.13, 0), box(.415, .05, .16).rotateX(.7).translate(0, 1.0, .09), box(.415, .05, .16).rotateX(-.7).translate(0, 1.0, -.09)].map(g => { g.computeVertexNormals(); return g; })), stormMat) },
    { // a greatsword, black iron with a red-hot heart, always burning
      geo: mergeGeometries([dress(new THREE.CylinderGeometry(.045, .085, 1.35, 4, 6).scale(1, 1, .3).translate(0, .82, 0), (x, y) => Math.abs(x) < .02 ? 0xff9a40 : tint(0x3b3238, 1 + .3 * Math.sin(y * 40))), dress(new THREE.CylinderGeometry(.001, .045, .2, 4).scale(1, 1, .3).translate(0, 1.59, 0), 0x3b3238), dress(box(.46, .05, .06).translate(0, .12, 0), gold), ...[-1, 1].map(s => dress(new THREE.ConeGeometry(.034, .12, 5).rotateZ(-s * 2.1).translate(s * .27, .15, 0), gold)), dress(oval(.05, .05, .04).translate(0, .12, 0), 0xb02a18), dress(S(.02, .021, .34, -.07), 0x5a1c14, ['leather', 2, 30]), dress(oval(.042, .042, .034).translate(0, -.26, 0), gold)]),
      glow: glowMesh(flameGeo, brandMat) }
  ];

  // ----- The blows -----
  const jobs = [], later = (t, fn) => jobs.push({ t, fn }), glare = $('glare'), lamp = candleLights[0]; let blaze = 0, lampK = 0;
  const lampAt = V(0, 0, 0), lampColor = new THREE.Color(0xff9a3c), OLD = new THREE.Color(0xff9a3c);
  const dazzle = k => { blaze = Math.max(blaze, k * level()); }, shine = (x, y, z, k, color) => { lampAt.set(x, y, z); lampK = Math.max(lampK, k); lampColor.set(color); }, quake3 = (x, z, k) => { shake = Math.max(shake, k * clamp(1.15 - Math.hypot(x - mine.x, z - mine.z) / 70, 0, 1)); }, loud = (x, z) => clamp(1.1 - Math.hypot(x - mine.x, z - mine.z) / 80, 0, 1);
  const inHouse = (x, z) => blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  function clear(x, z, r) { burn(fell(x, z, r)); }
  function smash(x, z, r) { const n = Math.min(26, wreck(x, z, r) / 6); for (let i = 0; i < n; i++) lump(x + rnd(r * .7), .4 + Math.random(), z + rnd(r * .7), 6, 8, .09, i % 3 ? 0x6a4626 : 0x2a1c14, 2 + Math.random() * 5); }
  function strike(a, w, v, x, z, h) { if (w === 1) callBeam(a, x, z, h); else if (w === 2) maul3(a, x, z, h); else swing3(a, v, x, z, h); }

  const PATH = 16, SLAM = .5, SWEEP = 2.5, TAIL = .55;
  function callBeam(a, x, z, h) { const b = beams.find(b => !b.on) || beams[0]; Object.assign(b, { on: true, a, x, z, h, t: 0, far: 0, done: 0, slam: false, once: new Set(), strip: null, gone: 0 }); b.g.visible = true; peal('ring', .3 * loud(x, z), 3); peal('swing', .5 * loud(x, z), .4); }
  const along = (b, s) => { const d = s * PATH, o = Math.sin(s * 5.6) * 4.6 * smooth(s, 0, .3), sn = Math.sin(b.h), c = Math.cos(b.h); return keepOnLand(b.x + sn * d + c * o, b.z + c * d - sn * o, 1); };
  function updateBeam(b, dt) {
    if (!b.on) return; b.t += dt; const L = b.layers;
    if (!b.slam) {                                     // a thread of light finds the place
      const k = b.t / SLAM; place3(b, b.x, b.z); b.u.uK.value = .35 + .5 * k; L.forEach((m, i) => m.scale.set(m.userData.wide * (.05 + .03 * i), 190, m.userData.wide * (.05 + .03 * i))); b.halo.scale.setScalar(1 + k * 2); if (Math.random() < dt * 60) { const q = Math.random() * 6.3, r = 3 + Math.random() * 2; mote(b.x + Math.cos(q) * r, .2 + Math.random() * 2, b.z + Math.sin(q) * r, -Math.cos(q) * 5, 1, -Math.sin(q) * 5, STAR); } shine(b.x, 2, b.z, k * .4, 0xbcd0ff);
      if (b.t < SLAM) return; b.slam = true; slam(b); }
    const t = b.t - SLAM, s = clamp(t / SWEEP, 0, 1), e = s < .12 ? 0 : (s - .12) / .88, end = clamp((t - SWEEP) / TAIL, 0, 1), [x, z] = along(b, e * (2 - e) * .55 + e * .45);
    place3(b, x, z); const throb = 1 + Math.sin(b.t * 61) * .06, hit = 1 + 1.6 * Math.exp(-t * 7), wide = hit * throb * (1 - end) ** 2; b.u.uK.value = (1 + Math.exp(-t * 6)) * (1 - end * .6); L.forEach(m => m.scale.set(m.userData.wide * wide, 190, m.userData.wide * wide)); b.halo.scale.setScalar((7.5 + 9 * Math.exp(-t * 5)) * (1 - end)); 
    if (end >= 1) { b.on = false; b.g.visible = false; ring(x, z, 5, 0x8ab4ff, .8, .5); return; }
    shine(x, 2.4, z, 1.3 * (1 - end), 0xc4d6ff); if (end > .3) return; quake3(x, z, .75);
    const d = Math.hypot(x - b.px, z - b.pz); if (!b.strip) { b.strip = newStrip(); b.px = x; b.pz = z; addBit(b.strip, x, z, b.h, 1.75, inHouse(x, z)); }
    else if (d > BIT) { addBit(b.strip, x, z, Math.atan2(x - b.px, z - b.pz), 1.6 + Math.random() * .4, inHouse(x, z)); b.px = x; b.pz = z; b.gone += d; clear(x, z, 2.7); if (b.gone > 1.5) { b.gone = 0; smash(x, z, 2.6); } for (let i = 0; i < 3; i++) lump(x + rnd(1), .2 + at(x, z), z + rnd(1), 5, 9, .13, i ? 0x3a2c20 : 0x15100d); }
    blast(b.a, x, z, 3.1, 400, { force: 9, lift: 4, once: b.once });
    const n = dt * 150; for (let i = Math.random(); i < n; i++) { const q = Math.random() * 6.3, c = Math.cos(q), sn = Math.sin(q), y = at(x, z); Math.random() < .45 ? mote(x + c * 1.3, y + .3, z + sn * 1.3, c * 4, 3 + Math.random() * 5, sn * 4, FIRE) : Math.random() < .5 ? mote(x + c, y + .2, z + sn, c * 9, 5 + Math.random() * 8, sn * 9, SPARK) : mote(x + c * 1.8, y + .4, z + sn * 1.8, c * 5, 2 + Math.random() * 2, sn * 5, Math.random() < .5 ? DUST : SMOKE); }
  }
  function place3(b, x, z) { b.g.position.set(x, at(x, z) - .1, z); b.halo.position.y = 1; b.halo.quaternion.copy(camera.quaternion); }
  function slam(b) {
    const { x, z } = b, k = loud(x, z); dazzle(.62 * k); quake3(x, z, 3.2); ring(x, z, 17, 0xbfd4ff, 3.4, .95); ring(x, z, 10, 0xffc070, 2, .7); disc(x, z, 5.2, 'soot', 1.7); disc(x, z, 6.4, 'crack', .8);
    peal('land', 1 * k, .32); peal('heavy', 1 * k, .28); peal('hit', .8 * k, .3); peal('wind', .9 * k, .42); peal('splash', .5 * k, .35, .06); if (b.a === mine || k > .6) impactFrame(V(x, 1.5, z), 'heavy');
    clear(x, z, 7); smash(x, z, 6); blast(b.a, x, z, 7, 400, { force: 13, lift: 6, once: b.once });
    const y = at(x, z); for (let i = 0; i < 34; i++) lump(x + rnd(1.6), .3 + y, z + rnd(1.6), 9, 13, .2, i % 3 ? 0x4a3826 : 0x6a6258); for (let i = 0; i < 90; i++) { const q = Math.random() * 6.3, c = Math.cos(q), s = Math.sin(q), f = 5 + Math.random() * 11; mote(x + c * 2, y + .4, z + s * 2, c * f, .5 + Math.random() * 3, s * f, i % 4 === 0 ? SPARK : i % 4 === 1 ? FIRE : DUST); }
  }

  function gather(a) {                                 // the storm comes to the maul while it is held high
    peal('ring', .16, .4); later(.24, () => { const y = (a.base || 0) + a.y; bolt(V(a.x + rnd(5), y + 26, a.z + rnd(5)), V(a.x, y + 2.7 * (a.size || 1), a.z), .13, .34); dazzle(.25); shine(a.x, y + 3, a.z, 1.1, 0x9cc0ff); peal('hit', .5, 1.7); peal('land', .4, 1.3); for (let i = 0; i < 26; i++) mote(a.x + rnd(.4), y + 2.6, a.z + rnd(.4), rnd(6), rnd(5), rnd(6), SPARK); });
  }
  function maul3(a, x, z, h) {
    const k = loud(x, z), y = at(x, z), once = new Set(); dazzle(.6 * k); quake3(x, z, 2.6); if (a === mine) impactFrame(V(x, .8, z), 'heavy'); shine(x, 2, z, 1.4, 0xa9c8ff); peal('land', .9 * k, .42); peal('heavy', 1 * k, .36); peal('hit', .9 * k, .4); peal('splash', .4 * k, .3);
    disc(x, z, 8.2, 'crack', 1.5); disc(x, z, 3.2, 'soot', .8); teeth(x, z, 7.6); ring(x, z, 13, 0x9fc2ff, 2.2, .8); ring(x, z, 7, 0xffffff, 1.2, .4); clear(x, z, 4.4); smash(x, z, 3.6);
    blast(a, x, z, 4.4, 220, { force: 12, lift: 6.5, burn: false, once }); later(.22, () => blast(a, x, z, 9.6, 60, { force: 8, lift: 4.5, burn: false, once }));
    for (let i = 0; i < 40; i++) lump(x + rnd(2), .3 + y, z + rnd(2), 8, 11, .19, i % 2 ? 0x4e3c2a : 0x7c7468); for (let i = 0; i < 70; i++) { const q = i / 70 * 6.3 + rnd(.1), f = 8 + Math.random() * 6; mote(x + Math.cos(q) * 1.5, y + .3, z + Math.sin(q) * 1.5, Math.cos(q) * f, .6 + Math.random() * 2, Math.sin(q) * f, i % 5 ? DUST : SPARK); }
    for (let i = 0; i < 7; i++) later(.05 + i * .085, () => { const q = h + i * 2.4, r = 3 + i * .9, [bx, bz] = keepOnLand(x + Math.sin(q) * r, z + Math.cos(q) * r, 1), by = at(bx, bz); bolt(V(bx + rnd(6), by + 24, bz + rnd(6)), V(bx, by, bz), .11, .3); shine(bx, by + 2, bz, .9, 0x9cc0ff); peal('hit', .3 * k, 1.5 + Math.random() * .6); disc(bx, bz, 1.1, 'soot', 1); blast(a, bx, bz, 1.7, 120, { force: 6, lift: 3 }); clear(bx, bz, 1.1); for (let j = 0; j < 9; j++) mote(bx, by + .2, bz, rnd(6), 2 + Math.random() * 5, rnd(6), SPARK); });
  }

  const LAUNCH = [{ tilt: .42, y: .95, size: 2.1, go: 14 }, { tilt: -.42, y: 1, size: 2.1, go: 14 }, { tilt: Math.PI / 2, y: 1.15, size: 2.7, go: 20 }];
  function swing3(a, v, x, z, h) {
    const L = LAUNCH[v], f = fires[nextFire], k = loud(x, z), big = Math.sqrt(a.size || 1); nextFire = (nextFire + 1) % fires.length; Object.assign(f, { on: true, a, v, x, z, h, t: 0, d: 0, L, big, once: new Set(), strip: v === 2 ? newStrip() : null, gone: 0, base: (a.base || 0) + (a.y || 0) }); f.g.visible = true; f.m.scale.setScalar(.1);
    peal('blow', .5 * k, .7 + v * .1); peal('swing', .6 * k, .55); peal('wind', .3 * k, .9); quake3(x, z, v === 2 ? 1.5 : .6); if (v === 2) { dazzle(.22 * k); peal('land', .7 * k, .5); disc(x + Math.sin(h), z + Math.cos(h), 2.2, 'soot', 1.4); }
  }
  function updateFire(f, dt) {
    if (!f.on) return; f.t += dt; const last = f.v === 2 ? .85 : .62, k = f.t / last; if (k >= 1) { f.on = false; f.g.visible = false; return; }
    const was = f.d; f.d = f.L.go * (1 - (1 - k) ** 2); const s = Math.sin(f.h), c = Math.cos(f.h), [x, z] = keepOnLand(f.x + s * f.d, f.z + c * f.d, .5), y = Math.max(at(x, z), f.base * (1 - k)), size = f.L.size * f.big * (.55 + .6 * Math.min(1, k * 3)); f.g.position.set(x, y + f.L.y * f.big, z); f.g.rotation.set(0, f.h, f.L.tilt); f.m.scale.setScalar(size); f.m.material.uniforms.uK.value = Math.min(1, k * 12) * (1 - smooth(k, .55, 1)); shine(x, y + 1.6, z, .95 * (1 - k), 0xff8a30);
    if (f.v === 2) {                                   // the last one splits the ground: fire stands up along the line
      f.gone += f.d - was; while (f.gone > BIT) { f.gone -= BIT; const q = f.d - f.gone, [px, pz] = keepOnLand(f.x + s * q, f.z + c * q, .5), py = at(px, pz); if (inHouse(px, pz)) continue; addBit(f.strip, px, pz, f.h, 1.05, false); for (let i = 0; i < 5; i++) mote(px + rnd(.5), py + Math.random() * .6, pz + rnd(.5), rnd(.8), 4 + Math.random() * 6, rnd(.8), i ? FIRE : HOT); for (let i = 0; i < 2; i++) lump(px, .2 + py, pz, 3, 6, .1, 0x3a2a1e); clear(px, pz, 1.9); if (Math.floor(q) % 2 === 0) smash(px, pz, 1.7); }
      blast(f.a, x, z, 2.3 * f.big, 170, { force: 8, lift: 5, once: f.once });
    } else blast(f.a, x, z, 2.3 * f.big, 75, { force: 5, lift: 2, once: f.once });
    const n = dt * 150 * (1 - k); for (let i = Math.random(); i < n; i++) { const q = rnd(1.2), r = size * .9, ox = Math.sin(f.h + q) * r, oz = Math.cos(f.h + q) * r; mote(x + ox - s * size * .5, y + (f.v === 2 ? Math.random() * 2.6 : .9 + rnd(.5) + Math.sin(q) * Math.sin(f.L.tilt) * size * -.6), z + oz - c * size * .5, s * 4 + rnd(1), 1 + rnd(1), c * 4 + rnd(1), i % 3 ? FIRE : EMBER); }
  }

  armoury = {
    arms, spot, mark, gather, strike, beams, strips, fires, vision: null,
    beacon(a) { const y = (a.base || 0) + a.y + 2.6 * (a.size || 1); dazzle(.18); shine(a.x, y, a.z, 1, 0xa8c4ff); ring(a.x, a.z, 4, 0x8fb4ff, .7, .5); bolt(V(a.x, y - .2, a.z), V(a.x + rnd(1), y + 60, a.z + rnd(1)), .07, .4); for (let i = 0; i < 30; i++) mote(a.x + rnd(.3), y, a.z + rnd(.3), rnd(2.5), 2 + Math.random() * 7, rnd(2.5), STAR); },
    clean() { for (const s of strips) { s.soot.visible = s.glow.visible = false; s.age = 1e9; } for (const d of discs) { d.m.visible = d.h.visible = false; d.age = 99; } stumpMesh.count = nextStump = 0; },
    scars: () => strips.filter(s => s.n > 1 && s.soot.visible).map(s => [s.spots[0], s.spots[s.n >> 1], s.spots[s.n - 1]].flat().map(near2)),
    scar(l) { const s = newStrip(); let px = l[0], pz = l[1]; for (let i = 0; i < 34; i++) { const k = i / 33, u = 1 - k, x = u * u * l[0] + 2 * u * k * (2 * l[2] - (l[0] + l[4]) / 2) + k * k * l[4], z = u * u * l[1] + 2 * u * k * (2 * l[3] - (l[1] + l[5]) / 2) + k * k * l[5]; addBit(s, x, z, i ? Math.atan2(x - px, z - pz) : 0, 1.6, inHouse(x, z)); fell(x, z, 2.5).forEach(() => {}); px = x; pz = z; } s.age = 30; s.glow.visible = false; },
    // The camera rises and stands back while your own great blow is falling, so that you see it all.
    lookTo: V(0, 1, 0), face(look) { const b = beams.find(b => b.on && b.a === mine); if (b) this.lookTo.lerp(V(b.g.position.x, b.g.position.y + 2.4, b.g.position.z), b.slam ? .12 : 1); if (b || this.faced) look.lerp(this.lookTo, .42 * this.watching); this.faced = b || this.watching > .02 && this.faced; },
    watching: 0, stand(dt) { const on = beams.some(b => b.on && b.a === mine) ? 1 : mine.move === 'quake' && mine.t > .5 ? .45 : 0; return this.watching += (on - this.watching) * Math.min(1, dt * (on ? 5 : 2)); },
    update(dt, time) {
      for (let i = jobs.length - 1; i >= 0; i--) if ((jobs[i].t -= dt) <= 0) jobs.splice(i, 1)[0].fn();
      aimMark(dt, time); beams.forEach(b => updateBeam(b, dt)); fires.forEach(f => updateFire(f, dt)); updateMotes(dt); if (lumpMesh.visible || lumps.some(l => l.age < 9)) updateLumps(dt); strips.forEach(s => updateStrip(s, dt)); discs.forEach(d => updateDisc(d, dt)); rings.forEach(r => updateRing(r, dt)); bolts.forEach(o => updateBolt(o, dt)); teethSets.forEach(o => updateTeeth(o, dt));
      if (mine.might === 3 && !mine.house && Math.random() < dt * 14) { const u = mine.model.userData.sword; if (u?.visible) { const p = u.localToWorld(V(0, .4 + Math.random() * 1.1, 0)); mote(p.x, p.y, p.z, rnd(.3), 1, rnd(.3), EMBER); } }
      blaze *= Math.exp(-dt * 4.2); if (blaze < .01) blaze = 0; show2(glare, 'opacity', Math.round(Math.min(1, blaze * 1.15) * 50) / 50);
      if (lampK > .02) { lamp.position.copy(lampAt); lamp.color.copy(lampColor); lamp.distance = 34; lamp.decay = .8; lamp.intensity = lampK * 26 * (1.15 - .75 * Math.min(1, daylight.value.r)); lampK *= Math.exp(-dt * 8); } else if (lampK) { lampK = 0; lamp.color.copy(OLD); }
    }
  };
}
const updateArmoury = (dt, time) => armoury.update(dt, time);
