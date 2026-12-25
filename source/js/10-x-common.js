// ---------- Thornwick and Fairhollow: what both are built with ----------
// Raised places (terraces, steps, tree decks, rope bridges): each says how high its floor is at a spot, or null. `high` is how high the feet are now.
// Somebody only steps up onto a floor at most half a metre above their feet, so one may walk under a deck as well as over it.
const DECKS = [];                                      // { x0, x1, z0, z1, rail, ground (nothing under it), at(x, z, high) }
function perchAt(x, z, high) {
  let best = 0; perchAt.rail = false;
  for (const d of DECKS) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) { const h = d.at(x, z, high); if (h !== null && h > best && (d.ground || h < high + .5)) { best = h; perchAt.rail = !!d.rail; } }
  return best;
}
function footing(a) {                                  // from collide(): true if it has settled how high they stand
  if (!DECKS.length || a.x < 250 || a.house || doomsday.ruined || !DECKS.some(d => a.x > d.x0 - 1 && a.x < d.x1 + 1 && a.z > d.z0 - 1 && a.z < d.z1 + 1)) return false;
  const was = a.base || 0, high = was + a.y, from = a.deck; let h = perchAt(a.x, a.z, high);
  if (from?.rail && h < was - .6 && a.y < .7 && Math.hypot(a.x - from.x, a.z - from.z) < 1.5) {      // the rail: slide along it. A jump goes over
    if (perchAt(from.x, a.z, high) > was - .6) a.x = from.x; else if (perchAt(a.x, from.z, high) > was - .6) a.z = from.z; else { a.x = from.x; a.z = from.z; }
    h = perchAt(a.x, a.z, high);
  }
  a.deck = h > .05 ? Object.assign(a.deck || {}, { x: a.x, z: a.z, rail: perchAt.rail }) : null;
  if (h < .02 && was < .35) return false;              // plain ground
  if (h < was - .6) { if (a === mine || a.friend) { a.y = high - h; a.vy = Math.min(a.vy || 0, 0); } a.base = h; }      // over the edge
  else if (a.y > 0) { a.base = h; a.y = Math.max(0, high - h); }
  else a.base = was + (h - was) * .4;
  return true;
}

const STEADS = Object.assign([], { lamps: [], smoke: [], lively: [], whole: 62 });      // what 22lt-towns.js looks after; how far off a quarter is shown in full
// The building pieces, on top of KIT.
const TIMBER = (() => {
  // ----- A quarter of a town: near by it is itself; from far off one simple shape stands for all of it -----
  const steadFar = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  function quarter(simple, make) {                       // simple: more plain pieces for the far shape, or a function giving them once it is built
    const from = far.length, first = HOUSES.length; make(); KIT.flush(); const near = far.slice(from), box = new THREE.Box3(), ball = new THREE.Sphere();
    for (const m of near) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); } box.getBoundingSphere(ball);
    for (const m of near) { m.boundingSphere = ball; if (m.material === KIT.M.plain) m.castShadow = false; m.userData.range = undefined; Object.defineProperty(m.userData, 'range', { get: () => STEADS.whole - day.view * 900 }); }      // the whole quarter changes at once, and also seen from the wizard's tower
    const parts = [...(typeof simple === 'function' ? simple() : simple || [])];
    for (const h of HOUSES.slice(first)) {
      const top = .5 + h.storeys * 2.35, s = h.style, rise = h.d * (s.pitch ?? .56), D = h.d / 2 + .5, r = rise * D / (h.d / 2), R = Math.PI / 2, at = matrix(V(h.x, 0, h.z), h.turn), wall = tint(s.stone ? 0x8f897d : s.boards ? 0x6a4a2e : 0xd0c09a, s.stone || s.boards ? 1 : .8).multiply(new THREE.Color(s.wall ?? 0xffffff)), tile = new THREE.Color(0xbab8b3).multiply(new THREE.Color(s.roof ?? 0xffffff));
      parts.push(paint(new THREE.BoxGeometry(h.w, top, h.d).translate(0, top / 2, 0), wall).applyMatrix4(at), paint(new THREE.CylinderGeometry(1, 1, h.w + .8, 3, 1).rotateY(R).rotateZ(R).scale(1, 1 / 1.5, 1 / 1.732).translate(0, 1 / 3, 0).scale(1, r, D * 2).translate(0, top + rise - r + .12, 0), tile).applyMatrix4(at),
        paint(new THREE.BoxGeometry(.7, rise + 1, .7).translate(h.w * .28, top + rise * .5 + .1, -h.d * .2), 0x8a847a).applyMatrix4(at));
    }
    if (!parts.length) return near;
    const m = new THREE.Mesh(merge(parts.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; })), steadFar); m.visible = false; m.geometry.computeBoundingSphere(); scene.add(m); STEADS.push([near, m, ball]); return near;
  }
  // ----- Lamps: a flame, a glow and a pool of light each; the three nearest to you cast real light with the other lanterns -----
  function townLamps(list) {                             // [x, y, z, height of the ground under it, or null for no pool, how large the glow]
    const at = list.map(l => V(l[0], l[1], l[2])), under = list.filter(l => l[3] !== null), mid = at.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(at.length);
    at.forEach((v, i) => lanterns.push({ at: v, phase: i * 1.7 + v.x, lane: true, big: !!list[i][4], pool: (list[i][3] ?? -60) + .075 }));
    const flames = new THREE.Mesh(merge(at.map((v, i) => new THREE.SphereGeometry(.03, 6, 5).scale(1, 2.1, 1).scale(...(list[i][4] ? [4, 3.4, 4] : [1, 1, 1])).translate(v.x, v.y, v.z))), new THREE.MeshBasicMaterial({ color: 0xffd070 }));
    const glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(at), new THREE.PointsMaterial({ map: lanterns.halo.material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, size: 1.3, fog: false }));
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), lanterns.pools.material, under.length); under.forEach((l, i) => pools.setMatrixAt(i, matrix(V(l[0], (l[3] || 0) + .09, l[2])))); pools.computeBoundingSphere();
    scene.add(flames, glow, pools); STEADS.lamps.push({ flames, glow, pools, mid });
  }
  // ----- Smoke: [place, how wide, how high it climbs, how dark] -----
  function townSmoke(list) {
    const pos = [], age = [], kind = []; for (const [c, wide, tall, dark] of list) for (let i = 0; i < 8; i++) { pos.push(c.x, c.y, c.z); age.push(i / 8 + rand() * .05); kind.push(wide, tall, dark); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('age', new THREE.Float32BufferAttribute(age, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...HILLS, uTime: wind, uLight: daylight },
      vertexShader: `#include <hills>
        attribute float age; attribute vec3 kind; uniform float uTime; varying float t, far, dark, big;
        void main(){ t = fract(age + uTime * .085 / sqrt(kind.y / 4.2)); vec3 p = position; float k = kind.y / 4.2; p.y += t * kind.y; p.x += (t * t * 1.7 + sin(uTime * .7 + age * 20.0) * .25 * t) * k; p.z += sin(uTime * .5 + age * 31.0) * .3 * t * k;
          p.y += hillAt(position).x; vec4 m = viewMatrix * vec4(p, 1.0); far = -m.z; dark = kind.z; big = step(1.5, kind.x); gl_Position = projectionMatrix * m; gl_PointSize = min((.35 + t * 1.5) * kind.x * 620.0 / far, 190.0); }`,
      fragmentShader: `uniform vec3 uLight; varying float t, far, dark, big; void main(){ float d = length(gl_PointCoord - .5) * 2.0; float a = (1.0 - smoothstep(.1, 1.0, d)) * smoothstep(0.0, .08, t) * (1.0 - t) * .32 * (1.0 - smoothstep(mix(60.0, 170.0, big), mix(100.0, 260.0, big), far)); if (a < .004) discard; gl_FragColor = vec4(mix(vec3(.62, .54, .47), vec3(.24, .22, .21), dark) * uLight, a);\n#include <colorspace_fragment>\n}` }));
    g.computeBoundingSphere(); g.boundingSphere.radius += 9; scene.add(m); STEADS.smoke.push(m);
  }

  // ----- Building pieces -----
  const flat = (geo, k) => paint(geo, (x, y, z) => new THREE.Color().setScalar(k * (.92 + .1 * Math.sin(x * 1.7 + z * .9) + .06 * Math.sin(z * 3.1 - x * 2.3))));
  // A way along some corners: `wide` is half its width, narrower at the start (where the road comes in), its edges a little uneven. Give corners on the plan.
  function lay(material, corners, wide, y, shade = 1) {
    const path = eastCurve(corners); path.forEach(([x, z], i) => { if (i % 2 === 0) eastBare.push([x, z, wide * .95]); }); const pos = [], uv = [], nor = [], idx = [], k = material === 'stone' ? .85 : .03;
    path.forEach(([x, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (const e of [-1, 0, 1]) { const w = wide * (.62 + .38 * smooth(i, 0, 5)) * (1 + .1 * Math.sin(x * .9 + z * 1.3 + e)) * e, X = x - (b[1] - a[1]) / l * w, Z = z + (b[0] - a[0]) / l * w; pos.push(X, y, Z); uv.push(X * k, Z * k); nor.push(0, 1, 0); } if (i) for (const e of [0, 1]) { const q = (i - 1) * 3 + e; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); KIT.put(material, flat(g, shade));
  }
  // A trodden or paved round, uneven at the edge.
  function yard(material, x, z, r, y, shade = 1, deep = 1) {
    eastBare.push([x, z, r * .95]); const g = new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, k = material === 'stone' ? .85 : .03;
    for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .07 * Math.sin(a * 5 + x) + .05 * Math.sin(a * 3 + z); p.setXYZ(i, p.getX(i) * f, 0, p.getZ(i) * f * deep); }
    g.translate(x, y, z); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * k, p.getZ(i) * k); KIT.put(material, flat(g, shade));
  }
  // A steep roof in courses over a box w by d, the ridge along x; in the frame of the moment.
  function gableRoof(w, d, y, rise, { rows = 7, over = .45, color = 0xffffff, ends = .4 } = {}) {
    const run = d / 2 + over, tilt = Math.atan2(rise, d / 2), slope = Math.hypot(run, run * rise / (d / 2));
    for (const e of [-1, 1]) for (let i = 0; i < rows; i++) { const t = (i + .5) / rows, g = new THREE.BoxGeometry(w + ends * 2, .08, slope / rows * 1.32), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w * .45 + i * .37, uv.getY(k) * .3); KIT.put('slate', g.rotateX(e * (tilt - .07)).translate(0, y + rise * (1 - t * run / (d / 2)) + .1, e * run * t), new THREE.Color(color).multiplyScalar(between(.8, 1.08))); }
    KIT.box('slate', w + ends * 2, .14, .22, 0, y + rise + .13, 0, 0, 0, new THREE.Color(color).multiplyScalar(.9));
  }
  const gableEnd = (material, w, d, y, rise, color, thick = .12) => { for (const e of [-1, 1]) KIT.put(material, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]), { depth: thick, bevelEnabled: false }).rotateY(Math.PI / 2).translate(e * w / 2 - thick / 2, y, 0), color); };
  const barrelGeo = new THREE.LatheGeometry([[0, 0], [.3, 0], [.37, .25], [.39, .45], [.37, .65], [.3, .9], [0, .9]].map(p => new THREE.Vector2(...p)), 10);
  const barrelAt = (x, z, y = 0) => { KIT.put('wood', barrelGeo.clone().translate(x, y, z)); for (const h of [.25, .65]) KIT.put('plain', new THREE.CylinderGeometry(.397, .397, .06, 12, 1, true).translate(x, y + h, z), 0x55524c); solids.push([x, z, .4]); };
  const crateAt = (x, z, s, y = 0) => { KIT.box('wood', s, s, s, x, y + s / 2, z, 0, 0, tint(0xffffff, 1.15)); for (const e of [-1, 1]) { KIT.box('wood', s + .04, .07, s + .04, x, y + s * (.5 + e * .42), z, 0, 0, tint(0xffffff, .7)); } solids.push([x, z, s * .62]); };
  function benchAt(x, z, turn, y = 0) { const f = KIT.frame; KIT.at(matrix(V(x, y, z), turn)); KIT.box('wood', 1.7, .09, .42, 0, .47, 0, 0, 0, tint(0xffffff, 1.1)); for (const e of [-.65, .65]) KIT.box('wood', .1, .45, .36, e, .22, 0); KIT.at(f); const c = Math.cos(turn) * .5, s = -Math.sin(turn) * .5; solids.push([x - c, z - s, .3], [x + c, z + s, .3]); }
  const logsAt = (x, z, turn, n, r, long, y = 0) => { const f = KIT.frame; KIT.at(matrix(V(x, y, z), turn)); for (let row = 0; row < n; row++) for (let i = 0; i < n + 2 - row; i++) { const q = r * between(.88, 1.06); KIT.put('wood', new THREE.CylinderGeometry(q, q, long * between(.94, 1.04), 9).rotateX(Math.PI / 2).translate((i - (n + 1 - row) / 2) * r * 2.02, r + row * r * 1.76, 0), tint(0xffffff, between(.8, 1.2))); } KIT.at(f); for (let k = -1; k <= 1; k++) solids.push([x + Math.sin(turn) * k * long * .33, z + Math.cos(turn) * k * long * .33, Math.max(.4, n * r)]); };
  // A market stall: the seller stands behind it, on the side it is turned toward. goods: list of colours, tools for iron.
  function stallAt(x, z, turn, cloth, goods) {
    const f = KIT.frame; KIT.at(matrix(V(x, 0, z), turn)); KIT.box('wood', 2.2, .12, .95, 0, .9, 0); KIT.box('wood', 2.1, .5, .06, 0, .55, .42); for (const e of [-1.05, 1.05]) for (const q of [-.45, .45]) KIT.box('wood', .1, q < 0 ? 2.35 : 2, .1, e, (q < 0 ? 2.35 : 2) / 2, q);
    KIT.box('cloth', 2.5, .04, 1.4, 0, 2.22, .02, 0, .35, cloth);
    if (goods === 'tools') for (let i = 0; i < 7; i++) { const q = -.9 + i * .3; KIT.box('wood', .035, .035, .6, q, .98, 0, 0, 0, tint(0xffffff, 1.4)); KIT.box('plain', i % 3 ? .2 : .1, .05, i % 3 ? .06 : .16, q, 1, -.28, 0, 0, i % 3 ? 0x6d747c : 0x8a9098); }
    else for (let i = 0; i < 26; i++) KIT.put('plain', new THREE.IcosahedronGeometry(between(.05, .085), 0).translate(-.85 + (i % goods.length) * 1.7 / (goods.length - 1) + between(-.14, .14), 1.01 + (i > 17 ? .07 : 0), between(-.28, .28)), tint(goods[i % goods.length], between(.75, 1.15)));
    KIT.at(f); for (const e of [-.6, .6]) solids.push([x + Math.cos(turn) * e, z - Math.sin(turn) * e, .65]);
  }
  // Where somebody stands to go in at a house: x, z and which way they face.
  const doorstep = h => [h.x + Math.sin(h.turn) * (h.d / 2 + .9), h.z + Math.cos(h.turn) * (h.d / 2 + .9), h.turn + Math.PI];
  return { quarter, townLamps, townSmoke, flat, lay, yard, gableRoof, gableEnd, barrelAt, crateAt, benchAt, logsAt, stallAt, doorstep };
})();
