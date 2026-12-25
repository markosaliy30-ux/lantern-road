// ---------- Wonders of the east: things to stumble upon ----------
// Sixteen odd places. Here is the list, the ground you can climb (STANDS) and the tools they are built with; the building is in
// 10-z-wonders2.js to 4, what they do in 22t-wonders.js. `r`: how near you must come to have found it. `rumour`: what the menu says before you have.
const WONDERS = [
  { id: 'keep', name: 'The Broken Keep', says: 'It fell in an afternoon and has been falling since', x: 640, z: -540, r: 25, rumour: 'A ruin on a crag, far to the north-east, where the Keep track ends.' },
  { id: 'dice', name: 'The Patient Gambler', says: 'Dead two hundred years, and still up on the night', x: 640, z: -540, r: 25, rumour: 'Something rattles under the Broken Keep. It sounds like dice.' },
  { id: 'stones', name: 'The Listening Stones', says: 'By day they sleep', x: 110, z: -470, r: 14, rumour: 'A ring of stones on the Fell track. Go at night, and bring a friend if you have one.' },
  { id: 'ship', name: 'The Ship on the Hill', says: 'Nine days from the sea, and no way to turn round', x: 20, z: -560, r: 17, rumour: 'Somebody parked a ship on the high fells.' },
  { id: 'giant', name: 'The Sleeping Giant', says: 'Please walk softly', x: 350, z: -240, r: 22, rumour: 'There is a hill east of the North road that snores.' },
  { id: 'doors', name: 'The Doors to Elsewhere', says: 'One is here. The other is not', x: 226, z: -230, x2: 850, z2: -400, r: 9, rumour: 'A door stands in a field, west of the North road. There is no house.' },
  { id: 'foot', name: 'The Great Footprint', says: 'Nobody has found the other one. Nobody has looked very hard', x: 600, z: 285, r: 17, rumour: 'South of the Barley road there is a pond with five toes.' },
  { id: 'duck', name: 'The Duck King', says: 'Long may he quack', x: 607.5, z: 276, r: 7, rumour: 'By the pond with toes sits a very small throne.' },
  { id: 'mice', name: 'Crumbleby', says: 'A village of forty souls and two hundred tails', x: 640, z: 60, r: 9, rumour: 'The smallest village in the land is near the Hall lane. Mind your feet.' },
  { id: 'small', name: 'The Ring of Small', says: 'The grass is taller on the inside', x: 648.5, z: 68, r: 3.4, rumour: 'Red mushrooms in a ring, a few steps from Crumbleby.' },
  { id: 'leap', name: 'The Ring of Leaps', says: 'The ground here does not hold on tightly', x: 560, z: -350, r: 9, rumour: 'Blue mushrooms in a ring, in the woods east of the Forest road.' },
  { id: 'cat', name: 'The Hermit and Her Cat', says: 'She came here for the quiet. So did the cat', x: -235, z: -390, r: 14, rumour: 'Far in the west of the fells a chimney smokes, and something purrs.' },
  { id: 'well', name: 'The Well of Wishes', says: 'One crown each. It does not give change', x: 845, z: 280, r: 11, rumour: 'In the far south-east corner there is a well that answers.' },
  { id: 'swords', name: 'The Field of Swords', says: 'They forgot what it was about. They remember it was a Tuesday', x: 840, z: -520, r: 15, rumour: 'An old battlefield lies past the Broken Keep. One sword still shines.' },
  { id: 'yard', name: 'The Last Laugh', says: 'Read the stones. They worked hard on them', x: 846, z: -180, r: 13, rumour: 'There is a graveyard by the Hall road where people come out smiling.' },
  { id: 'tile', name: 'Where the World Began', says: 'Here it was: one green tile, and nothing else', x: 222, z: 235, r: 11, rumour: 'The oldest thing in the world is kept behind a rope, south of the stables.' },
  { id: 'chest', name: "The Captain's Chest", says: 'So that is where he left it', x: 856, z: -404, r: 0, rumour: 'The captain of the ship on the hill drew a map before he walked home.' }
];
const wonderOf = Object.fromEntries(WONDERS.map(w => [w.id, w]));
// A place's own measures: x to its right, z toward whoever arrives, turned by `turn`.
const WPLACE = {
  keep: { x: 640, z: -540, turn: Math.PI / 4 }, stones: { x: 110, z: -470, turn: 0 }, ship: { x: 20, z: -560, turn: .3 }, giant: { x: 350, z: -240, turn: -Math.PI / 2 - .12 },
  doorA: { x: 226, z: -230, turn: 1.25 }, doorB: { x: 848, z: -396, turn: -.75 }, foot: { x: 600, z: 285, turn: .35 }, duck: { x: 607.5, z: 276, turn: Math.PI - .5 },
  mice: { x: 640, z: 60, turn: 0 }, small: { x: 648.5, z: 68, turn: 0 }, leap: { x: 560, z: -350, turn: 0 }, cat: { x: -235, z: -390, turn: 0 }, well: { x: 845, z: 280, turn: -2.4 },
  swords: { x: 840, z: -520, turn: -.9 }, yard: { x: 846, z: -180, turn: -.75 }, tile: { x: 222, z: 235, turn: .15 + Math.PI }
};
const wOut = (p, x, z) => { const s = Math.sin(p.turn), c = Math.cos(p.turn); return [p.x + x * c + z * s, p.z - x * s + z * c]; };      // a place's measures to the map's
const wIn = (p, x, z) => { const s = Math.sin(p.turn), c = Math.cos(p.turn), X = x - p.x, Z = z - p.z; return [X * c - Z * s, X * s + Z * c]; };      // and back
const wSolid = (p, x, z, r) => { solids.push([...wOut(p, x, z), r]); };

// ----- Ground to climb -----
// The game is played on a flat plan. Here and there something stands on it that feet can walk on: a crag, a deck, a sleeper's belly.
// Each stand says how high the floor is under somebody whose feet are at height h (the highest floor they could step onto), and what is solid.
const STANDS = [], STEP_UP = .45;
const standAt = (x, z) => { for (const s of STANDS) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < s.r * s.r) return s; } return null; };
const inRock = q => { const s = standAt(q.x, q.z); return !!s && !(doomsday.ruined && !s.stays) && s.solid(q.x, q.y, q.z); };      // for the camera
const highFloor = (x, z, h) => { const s = standAt(x, z); return !s || doomsday.ruined && !s.stays ? 0 : Math.max(0, s.floor(x, z, h)); };
// Called at the end of collide(): sets how high somebody stands, and keeps them out of rock and walls. False: it is ordinary ground here.
function walkHigh(a) {
  const s = standAt(a.x, a.z), was = a.stood || (a.stood = { x: a.x, z: a.z, on: false });
  if (!s || doomsday.ruined && !s.stays) { if (was.on && (a.base || 0) > .3) { a.y += a.base; a.base = 0; } was.on = false; return false; }
  let base = a.base || 0, h = base + a.y; const dx = a.x - was.x, dz = a.z - was.z, go = Math.hypot(dx, dz), tall = Math.min(1.5, 1.45 * (a.size || 1));
  const shut = (x, z, ux, uz) => { const X = x + ux * .3, Z = z + uz * .3; return s.solid(X, h + .5, Z) || s.solid(X, h + tall, Z); };
  if (!was.on || go > 3) { if (!was.on && s.solid(a.x, h + .1, a.z) || go > 3 && s.solid(a.x, h + .1, a.z)) { base = a.base = s.floor(a.x, a.z, 1e3); h = base + a.y; } }
  else if (go > 1e-4 && shut(a.x, a.z, dx / go, dz / go)) {              // slide along whatever is in the way
    let free = null; for (const q of [.5, -.5, 1, -1, 1.35, -1.35]) { const c = Math.cos(q), n = Math.sin(q), X = (dx * c - dz * n) * c, Z = (dx * n + dz * c) * c, l = Math.hypot(X, Z); if (!shut(was.x + X, was.z + Z, X / l, Z / l)) { free = [was.x + X, was.z + Z]; break; } }
    [a.x, a.z] = free || [was.x, was.z];
  }
  const f = Math.max(0, s.floor(a.x, a.z, h + STEP_UP));
  if (a.y > 0) { a.y = Math.max(0, h - f); a.base = f; if (a.y === 0) a.vy = 0; }
  else if (f < base - .32) { a.y = base - f; a.base = f; a.vy = Math.min(a.vy, 0); }      // over the edge
  else a.base = f;
  was.x = a.x; was.z = a.z; was.on = true; return true;
}

// ----- Tools for building them -----
const WK = {};
{
  const noise = (x, y, z) => Math.sin(x * 7.3 + z * 3.1) * Math.sin(y * 5.7 + x * 2.3) * .6 + Math.sin(z * 9.7 + y * 4.1 + x) * .4;
  const jolt = (g, k, f = 1) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + noise(x * f, y * f, z * f) * k, y + noise(y * f + 3, z * f, x * f) * k * .7, z + noise(z * f + 7, x * f, y * f) * k); } return g; };
  const facets = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
  // Paint by height and slope: `low` at the foot, `high` on top, moss where it lies flat.
  const stony = (g, color, moss = 0, green = 0x5f7a35) => { const n = g.attributes.normal, c = new THREE.Color(), m = new THREE.Color(green), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, x = p.getX(i), z = p.getZ(i); c.set(color).multiplyScalar(.82 + .2 * noise(x * .7, y * .9, z * .7) + .12 * smooth(y, 0, 2)); if (moss) c.lerp(m, clamp(smooth(n.getY(i), .55, .95) * moss + (noise(x, y, z) > .55 ? moss * .4 : 0), 0, 1)); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
  const rock = (r, color = 0x8d8a82, moss = .5) => stony(facets(jolt(new THREE.IcosahedronGeometry(1, 1), .2).scale(r * between(.9, 1.25), r * between(.6, .9), r)), color, moss);
  const drum = (r0, r1, h, seg = 16, open = false, k = .55) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), uv = g.attributes.uv, n = Math.round(6.283 * r0 * k) || 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i) * h * k); return g; };
  // Everything put down since the last call becomes meshes, drawn within `range` metres.
  const done = range => { const from = far.length; KIT.flush(); for (let i = from; i < far.length; i++) far[i].userData.range = range; return far.slice(from); };
  const own = (g, material, range, shadow = true) => { const m = new THREE.Mesh(g, material); m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere; m.userData.range = range; m.castShadow = shadow; m.receiveShadow = true; far.push(m); scene.add(m); return m; };
  // Cloth that moves in the wind: `loose` says how much each corner may.
  const flutter = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  flutter.onBeforeCompile = s => { s.uniforms.uTime = wind; s.vertexShader = 'attribute float loose; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * loose * (sin(uTime * 3.1 + position.x * 1.1 + position.y * 1.6 + position.z * .9) * .7 + sin(uTime * 5.3 + position.y * 3.1 + position.x * 2.0) * .3);'); };
  flutter.customProgramCacheKey = () => 'flutter';
  const cloth = (w, h, nx, ny, color, loose) => { const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position; paint(g, color); g.setAttribute('loose', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => loose(p.getX(i) / w + .5, .5 - p.getY(i) / h)), 1)); return g; };
  // Soft lights without a lamp: [x, y, z, size, colour, how much it flickers]. All of a place are one draw; .k is its strength.
  const glows = (list, range) => {
    const g = new THREE.BufferGeometry(), c = new THREE.Color(), put = (n, size, f) => g.setAttribute(n, new THREE.Float32BufferAttribute(list.flatMap(f), size)); put('position', 3, e => e.slice(0, 3)); put('look', 3, (e, i) => [e[3], e[5] || 0, i * 1.7]); put('hue', 3, e => { c.set(e[4]); return [c.r, c.g, c.b]; });
    const k = { value: 1 }, m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...HILLS, uTime: wind, uK: k, uHigh: { value: 600 }, uHaze: { value: 100 } },
      vertexShader: `#include <hills>
        attribute vec3 look, hue; uniform float uTime, uK, uHigh, uHaze; varying vec3 c;
        void main(){ vec3 p = position; float t = uTime + look.z * 5.0; if (look.y > 1.5) p += vec3(sin(t * .7) * .5, sin(t * .43 + look.z) * .55, cos(t * .6) * .5);      // 2: it wanders, like a spark
          float d; float f = look.y > 1.5 ? .5 + .5 * sin(t * 1.9) : 1.0 - look.y * (.12 + .1 * sin(t * 11.0) + .08 * sin(t * 17.3)); p.y += hillAt(position).x; vec4 m = viewMatrix * vec4(p, 1.0); d = -m.z; c = hue * f * uK * (1.0 - smoothstep(uHaze * .5, uHaze, d)); gl_Position = projectionMatrix * m; gl_PointSize = min(look.x * uHigh / max(d, .1), 420.0); }`,
      fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2); if (a < .004) discard; gl_FragColor = vec4(c * a, 1.0);\n#include <colorspace_fragment>\n}' }));
    g.computeBoundingSphere(); g.boundingSphere.radius += 3; m.boundingSphere = g.boundingSphere; m.userData.range = range; m.frustumCulled = true; m.k = k; m.onBeforeRender = () => { const u = m.material.uniforms; u.uHigh.value = worldTarget.height * .95; u.uHaze.value = Math.min(scene.fog.far, range); }; far.push(m); scene.add(m); return m;
  };
  // A small fire. They all flicker in 22t.
  const flames = [], fireShape = merge([paint(new THREE.SphereGeometry(.2, 7, 5).scale(1, .6, 1).translate(0, .1, 0), 0xff6a18), paint(new THREE.ConeGeometry(.2, .7, 6).translate(0, .4, 0), 0xff8a22), paint(new THREE.ConeGeometry(.12, .5, 5).translate(.12, .3, .06), 0xffb040), paint(new THREE.ConeGeometry(.12, .55, 5).translate(-.09, .32, -.08), 0xffa030), paint(new THREE.SphereGeometry(.1, 6, 5).scale(1, 2, 1).translate(0, .24, .1), 0xffe490)]), fireStuff = new THREE.MeshBasicMaterial({ vertexColors: true });
  const flame = (x, y, z, s, range = 90) => { const m = new THREE.Mesh(fireShape, fireStuff); m.position.set(x, y, z); m.scale.setScalar(s); m.userData.size = s; m.boundingSphere = new THREE.Sphere(V(x, y, z), s); m.userData.range = range; far.push(m); scene.add(m); flames.push(m); return m; };
  // Ground pushed up or down: a sheet of squares over a height, in the same turf as the land around it, its rim just under the grass.
  const mound = (p, x0, x1, z0, z1, cell, height, color, extra = null) => {
    const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), pos = [], uv = [], nor = [], col = [], ex = [], idx = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, h = height(x, z), [X, Z] = wOut(p, x, z), e = .15, gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz), s = Math.sin(p.turn), k = Math.cos(p.turn);
      pos.push(X, h > .012 ? h : -.12, Z); uv.push(X + h * .5, -Z + h * .5); nor.push((-gx * k - gz * s) / l, 1 / l, (gx * s - gz * k) / l); c.set(color(x, z, h)); col.push(c.r, c.g, c.b); if (extra) ex.push(extra(x, z, h));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = i + j * (nx + 1), b = a + nx + 1; if (Math.max(pos[a * 3 + 1], pos[a * 3 + 4], pos[b * 3 + 1], pos[b * 3 + 4]) < 0) continue; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); for (const [n, a, size] of [['position', pos, 3], ['uv', uv, 2], ['normal', nor, 3], ['color', col, 3], ...(extra ? [['chest', ex, 1]] : [])]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, size)); g.setIndex(idx); return g;
  };
  const sward = turf(new THREE.MeshLambertMaterial({ map: turfTexture, vertexColors: true })), breath = { value: 0 }, living = turf(new THREE.MeshLambertMaterial({ map: turfTexture, vertexColors: true })), plainTurf = living.onBeforeCompile;
  living.onBeforeCompile = s => { plainTurf(s); s.uniforms.uBreath = breath; s.vertexShader = 'attribute float chest; uniform float uBreath;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += chest * uBreath;'); }; living.customProgramCacheKey = () => 'turf, breathing';
  Object.assign(WK, { noise, jolt, facets, stony, rock, drum, done, own, flutter, cloth, glows, flames, flame, mound, sward, living, breath, at: (p, name, x = 0, z = 0, turn = 0, y = 0) => { const [X, Z] = wOut(p, x, z); KIT.at(matrix(V(X, y, Z), p.turn + turn), 'w-' + name); } });
}
