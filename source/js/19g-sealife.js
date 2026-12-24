// ---------- The gentle animals of the vale's lake ----------
// Seals, whales, dolphins, mere-steeds, turtles, octopuses, rays, shoals and small things. Nothing here hurts anybody.
// Where everything is comes from the shared clock (day.t): each animal has a `course`, a closed way it goes round a whole number
// of times a day, and swims after its place on it with real turns and limits. What it does about divers is worked out on each
// screen from the divers themselves, so friends see nearly the same. Only who rides a mere-steed travels between players (a.ride).
// Built in small steps the first time somebody comes to the vale; only what is near is moved and drawn.
const sealife = { root: new THREE.Group(), hush: 0, beasts: [], shoals: [], small: [], steeds: [], built: false, t: 0, folk: [], calm: 1 };
sealife.root.visible = false; scene.add(sealife.root);
const seaUnder = () => camera.position.y < 0;

// ----- Painting: every hide is a small picture worked out from the shape itself, one texel at a time -----
const seaHex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const seaMix = (a, b, k) => { k = clamp(k, 0, 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const seaMul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const seaHash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function seaNoise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), m = (p, q, k) => p + (q - p) * k, h = seaHash;
  return m(m(m(h(X, Y, Z), h(X + 1, Y, Z), a), m(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), a), b), m(m(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), a), m(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), a), b), c);
}
// Nearest of a scattering of points: [distance to it, a number of its own].
function seaCells(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let best = 9, id = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = X + i, b = Y + j, c = Z + k, d = Math.hypot(a + seaHash(a, b, c) - x, b + seaHash(b, c, a + 9) - y, c + seaHash(c, a + 5, b) - z); if (d < best) { best = d; id = seaHash(a + 3, b, c); } }
  return [best, id];
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
let seaDot = 0;                                        // the dither of the texel being painted
const seaStep = (a, b, k, n = 4) => seaMix(a, b, Math.round(clamp(k, 0, 1) * n + seaDot * .9) / n);      // from one colour to another in a few dithered steps

// ----- Shapes: everything is made of tubes, round in section, along z, out along x (fins), or along a curve in the middle plane -----
// A ring is [along, half width, half height, centre x or z, centre y, squareness]. Fins: [out, half chord, half thickness, sweep, lift].
function seaRing(rings, v, out) {
  const n = rings.length - 1, t = clamp(v, 0, 1) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, a = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(n, i + 2)];
  for (let k = 0; k < 6; k++) { const B = b[k] || 0, C = c[k] || 0, m = ((c[k] || 0) - (a[k] || 0)) * .5, q = ((d[k] || 0) - (b[k] || 0)) * .5; let r = B + (C - B) * f * f * (3 - 2 * f) + m * f * (1 - f) * (1 - f) + q * f * f * (f - 1); if (k === 1 || k === 2) r = Math.max(r, Math.min(B, C) * .6); out[k] = r; }
  return out;
}
const seaR = [0, 0, 0, 0, 0, 0], seaC = V(0, 0, 0), seaT = V(0, 0, 0);
function seaPoint(part, u, v, out) {
  const r = seaRing(part.rings, v, seaR), q = u * Math.PI * 2, e = r[5] || 1, c0 = Math.cos(q), s0 = Math.sin(q), c = e === 1 ? c0 : Math.sign(c0) * Math.abs(c0) ** e, s = e === 1 ? s0 : Math.sign(s0) * Math.abs(s0) ** e;
  if (part.curve) { part.curve.getPoint(clamp(r[0], 0, 1), seaC); part.curve.getTangent(clamp(r[0], 0, 1), seaT); const w = r[1] * c + r[3], n = r[2] * s + r[4]; out.set(seaC.x + w, seaC.y + n * seaT.z, seaC.z - n * seaT.y); if (part.side) { out.set(seaC.x + r[1] * c * seaT.z + r[3], seaC.y + n, seaC.z - r[1] * c * seaT.x); } }
  else if (part.axis === 'x') out.set((part.side || 1) * r[0], r[4] + r[2] * s, r[3] + r[1] * c);
  else out.set(r[3] + r[1] * c, r[4] + r[2] * s, r[0]);
  part.warp?.(out, u, v); if (part.at) out.applyMatrix4(part.at);
  return out;
}
// Build one kind of animal: { bones: [[name, parent, x, y, z]], parts, size }. A generator, so that the work can be spread over frames.
function* seaGrow(spec) {
  const [W, H] = spec.size, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = g.createImageData(W, H), P = V(0, 0, 0), geos = [], index = Object.fromEntries((spec.bones || []).map((b, i) => [b[0], i]));
  let X = 0, Y = 0, row = 0, work = 0;
  for (const part of spec.parts) {
    const tile = part.tile;                            // [wide, high]; parts that share one array share the picture
    if (tile.x === undefined) { const [w, h] = tile; if (X + w > W) { X = 0; Y += row; row = 0; } Object.assign(tile, { x: X, y: Y, w, h }); if (Y + h > H) throw Error('no room for the hide of ' + spec.name); X += w; row = Math.max(row, h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const u = (i + .5) / w, v = (j + .5) / h; seaPoint(part, u, v, P); seaDot = BAYER[(i & 3) + (j & 3) * 4];
        const q = part.paint(P, u, v), k = ((tile.y + j) * W + tile.x + i) * 4; img.data[k] = q[0]; img.data[k + 1] = q[1]; img.data[k + 2] = q[2]; img.data[k + 3] = q[3] ?? 255;
        if (++work % 2600 === 0) yield;
      }
    }
    const nu = part.around || 10, nv = part.along || (part.rings.length - 1) * 2, pos = [], uv = [], si = [], sw = [], ids = [], flip = (part.rings.at(-1)[0] < part.rings[0][0]) !== (part.axis === 'x' && (part.side || 1) > 0) !== !!part.turned;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      seaPoint(part, i / nu, j / nv, P); pos.push(P.x, P.y, P.z); uv.push((tile.x + .5 + i / nu * (tile.w - 1)) / W, 1 - (tile.y + .5 + j / nv * (tile.h - 1)) / H);
      if (spec.bones) { const b = typeof part.bone === 'function' ? part.bone(P, i / nu, j / nv) : [index[part.bone], 0, 0]; si.push(b[0], b[1], 0, 0); sw.push(1 - b[2], b[2], 0, 0); }
      if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; flip ? ids.push(a, d, b, b, d, e) : ids.push(a, b, d, b, e, d); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ids);
    if (spec.bones) { geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
    geo.computeVertexNormals(); const N = geo.attributes.normal;
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; seaT.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, seaT.x, seaT.y, seaT.z); N.setXYZ(b, seaT.x, seaT.y, seaT.z); }
    geos.push(geo); yield;
  }
  g.putImageData(img, 0, 0); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 2;
  return { spec, geo: mergeGeometries(geos), map, index };
}
// The water team's stuff. `shape` puts lines of our own into the vertex shader: they make seaP and seaN, the moved corner and its normal.
function seaStuff(params, shape = null, name = '', uniforms = null) {
  const m = deepMaterial(params), was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = s => {
    was(s); Object.assign(s.uniforms, uniforms);
    // Seen from the air: no veil on what is out of the water, and for what is in it only the water that lies between.
    s.fragmentShader = s.fragmentShader.replace('outgoingLight = mix(outgoingLight, waterSeen(', 'if (cameraPosition.y > 0.0) veil = vAt.y > -.12 ? .3 * smoothstep(60.0, 420.0, dist) : thick(4.0 + 3.0 * dist * -vAt.y / (cameraPosition.y - vAt.y), vAt.y); outgoingLight = mix(outgoingLight, waterSeen(');
    if (shape) {
      s.vertexShader = shape.head + s.vertexShader.replace('#include <beginnormal_vertex>', shape.body + '\n#include <beginnormal_vertex>\nobjectNormal = seaN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = seaP;');
      if (shape.paint) s.fragmentShader = shape.paint[0] + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + shape.paint[1]);
    }
  };
  m.customProgramCacheKey = () => key() + '|sea-' + name;
  return m;
}
// Weights along a chain of bones: each has a middle; between two middles the skin belongs to both.
const seaChain = (list, along = p => p.z) => (p, u, v) => { const z = along(p, u, v); if (z >= list[0][1]) return [list[0][0], 0, 0]; for (let i = 1; i < list.length; i++) if (z >= list[i][1]) return [list[i][0], list[i - 1][0], smooth(z, list[i][1], list[i - 1][1])]; return [list.at(-1)[0], 0, 0]; };
function seaBody(kind, mat, scale = 1) {
  const group = new THREE.Group(), bones = [], b = {};
  for (const [name, parent, x, y, z] of kind.spec.bones) { const q = new THREE.Bone(); q.position.set(x, y, z); q.userData.rest = q.position.clone(); (parent ? b[parent] : group).add(q); bones.push(b[name] = q); }
  // bones are given where they stand in the animal; make each one relative to its parent
  for (const [name, parent, x, y, z] of kind.spec.bones) if (parent) { const p = kind.spec.bones.find(k => k[0] === parent); b[name].position.set(x - p[2], y - p[3], z - p[4]); b[name].userData.rest.copy(b[name].position); }
  group.updateMatrixWorld(true); const mesh = new THREE.SkinnedMesh(kind.geo, mat); group.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(V(0, 0, 0), kind.spec.reach); group.scale.setScalar(scale); group.visible = false; group.rotation.order = 'YXZ'; sealife.root.add(group);
  return { group, mesh, b };
}
// An eye: a ball with its picture round the pole that looks outward (x), and a lid that is a slightly larger half ball.
function seaEye(name, s, x, y, z, r, iris, o = {}) {
  const ball = [[r, .001, .001], [r * .92, r * .39, r * .39], [r * .7, r * .71, r * .71], [r * .3, r * .95, r * .95], [-r * .3, r * .95, r * .95], [-r * .9, r * .3, r * .3]].map(q => [q[0], q[1], q[2], 0, 0]), at = new THREE.Matrix4().makeTranslation(s * x, y, z).multiply(new THREE.Matrix4().makeRotationY(-s * (o.fore || 0)));
  const paint = (p, u, v) => { const k = v * 5, cu = Math.cos(u * 6.283), su = Math.sin(u * 6.283), wide = o.slit ? Math.abs(su) * .75 + .35 : 1; if (Math.hypot(k * cu * s - .55, k * su - .75) < .42) return [250, 250, 240]; return k < (o.pupil || 1.1) * wide ? [10, 10, 14] : k < (o.ring || 2.2) ? seaMul(seaHex(iris), .75 + .35 * seaHash(Math.floor(u * 14), Math.floor(v * 12), 3) + (su < 0 ? .18 : 0)) : k < (o.ring || 2.2) + .4 ? [18, 16, 18] : seaHex(o.white || 0xd8d2c0); };
  return { name: 'eye', axis: 'x', side: s, rings: ball, at, around: 12, along: 6, tile: [24, 14], paint, bone: name + (s > 0 ? 'L' : 'R') };
}

// ----- The clock, courses and the way of swimming -----
class SeaCourse {                                      // points [x, y, z] of a closed way; `laps` whole rounds in a day
  constructor(points, laps) {
    const c = new THREE.CatmullRomCurve3(points.map(p => V(...p)), true, 'catmullrom', .5); this.p = c.getSpacedPoints(320); this.len = c.getLength(); this.laps = laps; this.speed = this.len * laps / DAY;
    for (const q of this.p) { const f = valeFloor(q.x, q.z); if (q.y < f + 1.5) q.y = Math.min(-.6, f + 1.5); }
  }
  at(t, shift, out) { const k = (((t / DAY * this.laps + shift) % 1) + 1) % 1 * 320, i = Math.floor(k); return out.lerpVectors(this.p[i % 320], this.p[(i + 1) % 320], k - i); }
}
const seaRoute = (way, laps) => new SeaCourse(way.map(lakeP), laps * .6);      // ways are written in the old measures; twice the way, and not quite so many rounds
const seaGo = V(0, 0, 0), seaP2 = V(0, 0, 0), seaS = V(1, 1, 1);
// Turn, tilt and drive a body toward a place. k: { turn, bank, push, dive, clear (above the bed), top (below the surface), long }.
function seaSwim(b, gx, gy, gz, want, dt, k = b.kin) {
  const dx = gx - b.x, dy = gy - b.y, dz = gz - b.z, flat = Math.hypot(dx, dz);
  b.look = (b.look || 0) - dt; const to = flat > .05 ? Math.atan2(dx, dz) : b.yaw;
  if (b.look <= 0) {                                   // feel for rock ahead: over it where there is water enough, else round it, always on the side first chosen
    b.look = .12 + Math.random() * .08; const l = k.long * .8 + 1.5 + b.v * 1.6, h = w => Math.max(valeFloor(b.x + Math.sin(w) * l, b.z + Math.cos(w) * l), valeFloor(b.x + Math.sin(w) * l * .5, b.z + Math.cos(w) * l * .5)) + k.clear, high = Math.min(-k.top, b.y + l * .45);
    b.under = valeFloor(b.x, b.z); b.over = h(b.yaw); b.shy = 0;
    if (flat > k.long * .5 && h(to) > high) { let low = 1e9; const side = b.side0 || 1; for (const o of [.45, -.45, .9, -.9, 1.4, -1.4, 2, -2, 2.7, -2.7]) { const q = h(to + o * side); if (q < low) { low = q; b.shy = o * side; } if (q <= high) break; } b.side0 = Math.sign(b.shy); }
  }
  const yawTo = to + b.shy, slow = .35 + .65 * smooth(b.v, 0, k.pace || 1.5);
  const w = clamp(angleGap(yawTo, b.yaw) * 1.7, -k.turn, k.turn) * (k.still ? 1 : slow); b.w += (w - b.w) * Math.min(1, dt * (k.ease || 3)); b.yaw += b.w * dt;
  const up = b.over > b.y - .5 ? clamp((b.over - b.y + 1) * .4, 0, k.dive) : clamp(Math.atan2(dy, Math.max(flat, k.long)), -k.dive, k.dive), wp = clamp((up - b.pitch) * 1.8, -k.turn, k.turn); b.wp += (wp - b.wp) * Math.min(1, dt * (k.ease || 3)); b.pitch += b.wp * dt;
  b.v += (want - b.v) * Math.min(1, dt * (want > b.v ? k.push : k.push * .5));
  const lean = clamp(-b.w * k.bank * Math.min(1.4, b.v / (k.pace || 1.5)), -1.15, 1.15) + (b.spin || 0); b.roll += (lean - b.roll) * Math.min(1, dt * 4);
  const c = Math.cos(b.pitch) * b.v * dt; b.x += Math.sin(b.yaw) * c; b.z += Math.cos(b.yaw) * c; b.y += Math.sin(b.pitch) * b.v * dt + (k.lift || 0) * clamp(dy, -1, 1) * dt;
  const low = b.under + k.clear * .55; if (b.y < low) b.y += (low - b.y) * Math.min(1, dt * 3); if (b.y > -k.top) { b.y += (-k.top - b.y) * Math.min(1, dt * 5); b.pitch = Math.min(b.pitch, .06); }
  if (b.under > -k.clear) { const n = 2, gxx = valeFloor(b.x + n, b.z) - valeFloor(b.x - n, b.z), gzz = valeFloor(b.x, b.z + n) - valeFloor(b.x, b.z - n), g = Math.hypot(gxx, gzz) || 1; const q = dt * (2 + b.v * 1.1) * smooth(b.under, -k.clear, -k.clear * .4); b.x -= gxx / g * q; b.z -= gzz / g * q; }
  if (b.away < 45 && k.long < 5 && deepPush(seaS.set(b.x, b.y, b.z), k.clear * .4)) { b.x = seaS.x; b.y = Math.min(seaS.y, -k.top); b.z = seaS.z; }      // corals, stones and grottoes
  return flat;
}
const seaPlace = b => { const g = b.body.group; g.position.set(b.x, b.y, b.z); g.rotation.set(-b.pitch, b.yaw, b.roll + (b.whirl || 0)); };
// The stroke: `beat` runs with speed, and most animals kick for a while and then glide.
function seaBeat(b, dt, rate, perSpeed, glide = .5) { b.beat = (b.beat || b.seed * 9) + dt * (rate + b.v * perSpeed); const work = clamp(.5 + (b.wantV - b.v) * 1.5, 0, 1), kick = smooth(Math.sin(b.beat * .16 + b.seed * 40) + work * 1.4, -.2, .7); b.kick = (b.kick ?? 1) + ((1 - glide) + glide * kick - (b.kick ?? 1)) * Math.min(1, dt * 1.6); return b.beat; }
// A wave running down a chain of bones toward the tail. axis 'x': up and down (whales, dolphins); 'y': from side to side (seals, fish).
function seaWave(b, names, axis, amp, lag, grow, bend) {
  const B = b.body.b; for (let i = 0; i < names.length; i++) { const q = B[names[i]].rotation, r = amp * (grow ** i) * Math.sin(b.beat - i * lag); q.x = (axis === 'x' ? r : 0) - b.wp * bend * .7; q.y = (axis === 'y' ? r : 0) - b.w * bend; }
}
const seaFleeFrom = V(0, 0, 0);
// While something hunts in the lake every animal makes for the outer water, away from it, and is lost from sight.
function seaFlee(b, dt, speed) {
  let x = VALE.pit.x, z = VALE.pit.z, near = 1e9; if (typeof giants !== 'undefined') for (const g of giants) { const d = Math.hypot(g.x - b.x, g.z - b.z); if (d < near && !(g.state === 'gone' || g.state === 'asleep')) { near = d; x = g.x; z = g.z; } }
  if (near > 75) { x = mine.x - Math.sin(b.seed * 6.3) * 9; z = mine.z - Math.cos(b.seed * 6.3) * 9; }
  b.wayFor = (b.wayFor || 0) - dt; if (b.wayFor <= 0) {      // the way out: away from it, but over deep water
    b.wayFor = .5 + Math.random() * .4; const a = Math.atan2(b.x - x, b.z - z); let best = -9; for (let i = -3; i <= 3; i++) { const w = a + i * .55 + (b.seed - .5) * .5, wet = r => clamp(-valeFloor(b.x + Math.sin(w) * r, b.z + Math.cos(w) * r) / (b.kin.clear * 2 + 3), -.5, 1), q = Math.cos(i * .55) * .8 + wet(9) * 1.6 + wet(22) + wet(40) * .6; if (q > best) { best = q; b.wayOut = w; } }
  }
  b.wantV = speed; seaSwim(b, b.x + Math.sin(b.wayOut) * 20, Math.min(b.y, Math.max(-9, b.under * .5)), b.z + Math.cos(b.wayOut) * 20, speed, dt);
}
const seaNearest = (b, reach) => { let best = null, d = reach; for (const f of sealife.folk) { const q = Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z); if (q < d) { d = q; best = f; } } if (best) best.gap = d; return best; };
const seaWhen = (every, from, seedy = 0) => (((sealife.t + from) / every + seedy) % 1 + 1) % 1;      // where we are, 0 to 1, in something that comes round

// ----- The hides: how each kind is made -----
const seaFin = (side, x, y, z, droop, rings, paint, bone, o = {}) => ({ name: 'fin', axis: 'x', side, rings, around: o.around || 10, along: o.along || 10, tile: o.tile, warp: o.warp, paint, bone,
  at: new THREE.Matrix4().makeTranslation(x * side, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.tilt || 0, -side * (o.back || 0), -side * droop, 'YZX'))) });
const seaUpright = (z, y, rings, paint, bone, o = {}) => ({ name: 'back fin', axis: 'x', side: 1, rings, around: o.around || 10, along: o.along || 8, tile: o.tile, warp: o.warp, paint, bone, at: new THREE.Matrix4().makeTranslation(o.x || 0, y, z).multiply(new THREE.Matrix4().makeRotationZ(o.down ? -Math.PI / 2 : Math.PI / 2)) });
const seaWhisker = (from, to, r, bone) => { const c = new THREE.LineCurve3(V(...from), V(...to)); return { name: 'whisker', curve: c, rings: [[0, r, r], [1, r * .3, r * .3]], around: 3, along: 1, tile: null, paint: () => [230, 224, 205], bone }; };

// The hooded whale. Slate green above, wax below, with a pale cowl drawn over the brow like a monk's hood, and rows of ring marks
// along the flanks like notes on a stave. A low ridge of knuckles instead of a back fin; very long scalloped wings.
function seaWhaleSpec(old) {
  const deepBlue = seaHex(old ? 0x24343c : 0x2f5260), mid = seaHex(old ? 0x41545a : 0x4f7d86), wax = seaHex(old ? 0xb9b096 : 0xddd6bb), cowl = seaHex(old ? 0xa8a48f : 0xcdd2bd), ink = seaHex(0x16232a), moss = seaHex(0x5c7440), shell = seaHex(0xd9d3bd);
  const body = [[13.3, .06, .06, 0, -.42], [13.1, .62, .42, 0, -.42], [12.4, 1.15, .95, 0, -.34], [11, 1.62, 1.5, 0, -.18], [9, 2.02, 2, 0, 0], [6.8, 2.36, 2.38, 0, .02], [4, 2.56, 2.55, 0, -.04], [1, 2.5, 2.5, 0, 0], [-2, 2.25, 2.28, 0, .06], [-5, 1.8, 1.9, 0, .16], [-7.8, 1.25, 1.45, 0, .26], [-10.4, .72, 1, 0, .34], [-12.4, .4, .62, 0, .4], [-13.8, .3, .3, 0, .42]];
  const lip = z => z > 6.6 ? -.62 - .1 * Math.sin(z * .9) - .75 * smooth(z, 11, 7.6) + .75 * smooth(z, 7.9, 6.6) : -9;      // the long mouth, curling up in a smile below the eye
  const paint = (p, u, v) => {
    const n = seaNoise(p.x * 1.3, p.y * 1.3, p.z * .8), fine = seaNoise(p.x * 5, p.y * 5, p.z * 4), h = (p.y - .1) / 2.5; let q = seaStep(mid, deepBlue, h * .9 + .35 + (n - .5) * .5, 5);
    const under = smooth(-h - .1 + (n - .5) * .25 + .28 * smooth(p.z, 3, 11), .12, .42); if (under > 0) { q = seaStep(q, wax, under, 5); if (p.z > .5 && h < -.12) { const pleat = Math.abs(Math.sin(u * Math.PI * 2 * 11)); if (pleat < .3) q = seaMul(q, .62); else if (pleat > .85) q = seaMul(q, 1.06); } }
    // The cowl: brow, crown and a point down each side behind the eye, with a dark hem.
    const hood = p.z - 6.2 + .7 * Math.sin(p.y * 1.6) + 2.2 * smooth(p.y, 1.1, 2.3) + (n - .5) * .7, face = Math.min(hood, 11.2 - p.z + (n - .5)); if (p.y > -.85) { const k = Math.min(face, (p.y + .85) * 2); if (k > .15) q = seaStep(q, cowl, .62 + (n - .5) * .7 - .3 * smooth(p.y, 1.4, 2.6), 4); else if (k > 0) q = ink; }
    if (p.z < 4.6 && p.z > -9 && h > -.35 && h < .55) {      // ring marks on four staves
      const line = (p.y + .85 - .25 * Math.sin(p.z * .5)) / .62, r = Math.floor(line), zz = p.z / .92 + r * .37, i = Math.floor(zz), on = seaHash(r, i, 5); if (r >= 0 && r < 4 && on > .42) { const d = Math.hypot(line - r - .5, (zz - i - .5) * 1.4), big = .2 + .2 * seaHash(i, r, 8); if (d < big && d > big - .13 || d < .09) q = seaMix(q, cowl, .82); }
    }
    const L = lip(p.z), m = p.y - L; if (Math.abs(m) < .075 && p.z < 13.2) q = ink; else if (m > 0 && m < .2 && p.z > 6.8) q = seaMul(q, 1.14);
    const e = Math.hypot(p.z - 7.15, (p.y + .42) * 1.25); if (Math.abs(p.x) > 1.2) { if (e < .4) q = seaMix(ink, q, .25); else if (e < 1.15 && Math.sin(e * 17 + p.y * 2) > .55) q = seaMul(q, .74); }      // the folds round the eye
    if (p.z > 11.3 && Math.abs(Math.abs(p.x) - .3) < .13 && p.y > .4 && p.z < 11.8) q = ink;
    const c = seaCells(p.x * 1.6, p.y * 1.6, p.z * 1.6); if (old ? n > .5 && c[0] < .3 && c[1] > .4 : c[0] < .16 && c[1] > .86) q = c[0] < .1 ? ink : shell;
    if (old) { if (h > .55 && fine + n > 1.12) q = seaMix(moss, seaMul(moss, .6), fine); if (Math.abs(((p.z * .9 + p.y * 1.7 + 40) % 7.3) - 1.2 * n) < .07 && n > .4) q = seaMix(q, wax, .6); }
    return seaMul(q, .93 + fine * .14);
  };
  const wing = (p, u, v) => { const n = seaNoise(p.x * 2, p.y * 2, p.z * 2), q = p.y > 0 ? seaStep(deepBlue, mid, .2 + n * .5 + v * .2) : seaStep(wax, mid, v * .5 + (n - .5) * .5), c = seaCells(p.x * 1.8, 0, p.z * 1.8); return seaMul(c[0] < .26 && p.y > 0 && c[1] > .4 ? cowl : v > .1 && Math.cos(u * 6.283) > .86 ? seaMix(q, wax, .5) : q, .92 + n * .14); };
  const chain = [['head', 8.4], ['body', 2.4], ['b1', -3], ['b2', -6.6], ['b3', -10], ['b4', -12.6], ['fluke', -14.6]], bones = [['body', null, 0, 0, 2.4], ['head', 'body', 0, 0, 5.8], ['b1', 'body', 0, .05, -1], ['b2', 'b1', 0, .15, -5], ['b3', 'b2', 0, .3, -8.4], ['b4', 'b3', 0, .4, -11.4], ['fluke', 'b4', 0, .42, -13.4]];
  const idx = Object.fromEntries(['body', 'head', 'b1', 'b2', 'b3', 'b4', 'fluke', 'armL', 'armR', 'handL', 'handR', 'eyeL', 'eyeR', 'lidL', 'lidR'].map((n, i) => [n, i])), spine = seaChain(chain.map(([n, z]) => [idx[n], z]));
  for (const [n, s] of [['L', 1], ['R', -1]]) bones.push(['arm' + n, 'body', s * 2, -1.2, 5]); for (const [n, s] of [['L', 1], ['R', -1]]) bones.push(['hand' + n, 'arm' + n, s * 4.7, -2.5, 3.9]);
  for (const [n, s] of [['L', 1], ['R', -1]]) bones.push(['eye' + n, 'head', s * 2.16, -.42, 7.15]); for (const [n, s] of [['L', 1], ['R', -1]]) bones.push(['lid' + n, 'head', s * 2.16, -.42, 7.15]);
  const wingRings = [[0, .85, .34, 0, 0], [1.4, 1.02, .28, -.15, 0], [3.1, .98, .2, -.7, 0], [4.8, .78, .14, -1.5, .05], [6.4, .5, .08, -2.5, .15], [7.3, .1, .03, -3.2, .22]], fluke = [[0, .95, .2, 0, 0], [1.1, 1.1, .16, -.25, 0], [2.4, .86, .1, -.95, .04], [3.7, .42, .05, -1.8, .1], [4.4, .05, .02, -2.5, .14]];
  const parts = [{ name: 'body', rings: body, around: 28, along: 52, tile: [168, 300], paint, bone: spine, warp: (p, u) => {
    if (p.z > 6.2 && p.z < 10 && Math.abs(p.x) > 1) { const k = Math.exp(-((p.z - 7.3) ** 2) * 1.1); p.x += Math.sign(p.x) * .22 * k * Math.exp(-((p.y - .15) ** 2) * 6); p.x -= Math.sign(p.x) * .16 * k * Math.exp(-((p.y + .42) ** 2) * 9); }      // a heavy brow over a sunken eye
    if (p.z < 0 && p.z > -12 && p.y > .6 && Math.abs(p.x) < .7) p.y += (.16 + .16 * Math.max(0, Math.sin(p.z * 3.1))) * (1 - Math.abs(p.x) / .7) * smooth(p.z, 0, -3);
    if (p.z > 1 && p.y < -.6) p.y -= .18 * Math.sin((p.z - 1) / 11 * Math.PI) * smooth(-p.y, .6, 1.8);
  } }];
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', w = seaFin(s, 1.95, -1.25, 5, .42, wingRings, wing, (p, u, v) => [idx['arm' + L], idx['hand' + L], smooth(v, .32, .6)], { tile: [40, 76], along: 14, warp: (p, u, v) => { const lead = Math.max(0, Math.cos(u * 6.283)); p.z += lead * .16 * Math.sin(v * 34) * (1 - v * .5); } }); if (s < 0) w.tile = parts[1].tile; parts.push(w);
    parts.push({ ...seaFin(s, 0, .42, -14, -.04, fluke, wing, () => [idx.fluke, idx.fluke, 0], { tile: s > 0 ? [36, 48] : null }) }); if (s < 0) parts.at(-1).tile = parts[2].tile;
    parts.push(seaEye('eye', s, 2.16, -.42, 7.15, .25, 0xe0a63c, { pupil: 1.35, ring: 2.5, slit: true, fore: .25, white: 0x3a3230 }));
    parts.push({ name: 'lid', axis: 'x', side: s, rings: [[.33, .001, .001], [.3, .14, .14], [.2, .27, .27], [0, .34, .34], [-.1, .33, .33]], at: new THREE.Matrix4().makeTranslation(s * 2.16, -.42, 7.15), around: 12, along: 5, tile: [16, 10], paint: (p, u) => Math.abs(Math.sin(u * 6.283)) < .3 ? ink : seaMul(cowl, .8), bone: 'lid' + L });
  }
  if (old) for (let i = 0; i < 34; i++) {                // barnacles stand up from brow and ridge
    const a = seaHash(i, 1, 2), z = i < 20 ? 7.6 + a * 4.6 : -8 + a * 10, q = .25 + (seaHash(i, 4, 7) - .5) * (i < 20 ? .5 : .16), P = V(0, 0, 0); seaPoint(parts[0], q, clamp((13.3 - z) / 27.1, 0, 1), P); const r = .1 + .12 * seaHash(i, 5, 5), o = V(P.x, P.y, 0).normalize();
    parts.push({ name: 'barnacle', axis: 'x', side: 1, rings: [[-.08, r * 1.5, r * 1.5], [r * .8, r * .8, r * .8], [r * .75, r * .45, r * .45], [r * .3, .01, .01]], around: 6, along: 3, tile: i ? parts.find(k => k.name === 'barnacle').tile : [12, 8], paint: (p, u, v) => v > .72 ? [40, 38, 34] : seaMul(shell, .75 + .3 * Math.abs(Math.sin(u * 19))), bone: spine, at: new THREE.Matrix4().makeTranslation(P.x, P.y, P.z).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(o.y, o.x))) });
  }
  return { name: old ? 'old whale' : 'whale', size: [256, 384], reach: 19, bones, parts };
}

// The seal: grey above, pale below, with dark blots in pale rings.
function seaSealSpec() {
  const back = seaHex(0x4d565c), side = seaHex(0x8b9290), pale = seaHex(0xd9d2bd), ink = seaHex(0x14161a);
  const rings = [[.985, .012, .012, 0, .02], [.965, .055, .05, 0, .02], [.925, .09, .076, 0, .024], [.865, .105, .092, 0, .04], [.79, .128, .126, 0, .066], [.68, .145, .15, 0, .076], [.56, .145, .15, 0, .06], [.43, .17, .17, 0, .03], [.24, .232, .222], [0, .272, .248, 0, -.01], [-.25, .25, .228], [-.5, .188, .172], [-.7, .118, .108], [-.86, .072, .06], [-.93, .03, .03]];
  const paint = (p, u, v) => {
    const n = seaNoise(p.x * 9, p.y * 9, p.z * 7), h = p.y / .24; let q = seaStep(seaStep(pale, side, h * .8 + .55 + (n - .5) * .4), back, h * .9 + .05 + (n - .5) * .5);
    const c = seaCells(p.x * 9, p.y * 9, p.z * 8); if (h > -.5 && p.z < .62) { if (c[0] < .27 && c[1] > .3) q = seaMix(q, ink, .62); else if (c[0] < .42 && c[1] > .3) q = seaMix(q, pale, .5); }
    if (p.z > .8) { q = seaStep(q, pale, smooth(p.z, .8, .9) * .8 + (n - .5) * .3); if (p.z > .93 && p.y > .036 - .3 * Math.abs(p.x) && Math.abs(p.x) < .036) q = ink; if (Math.abs(p.x) < .006 && p.y < .03 && p.y > -.012 && p.z > .93) q = ink; const m = p.y - (-.012 - .03 * smooth(p.z, .95, .84)); if (Math.abs(m) < .009 && p.z > .845) q = seaMul(ink, 1.4); if (Math.abs(p.x) > .05 && p.y < .04 && p.y > -.005 && p.z > .89 && (Math.floor(p.z * 80) + Math.floor(p.y * 90)) % 2 === 0) q = seaMul(q, .6); }
    const e = Math.hypot(p.z - .795, p.y - .118); if (Math.abs(p.x) > .045) { if (e < .05) q = ink; else if (e < .066) q = seaMix(q, pale, .7); if (Math.hypot(p.z - .8, p.y - .185) < .013) q = ink; }
    if (Math.hypot(p.z - .645, p.y - .115) < .013) q = ink; return q;
  };
  const flip = (p, u, v) => { const n = seaNoise(p.x * 20, p.y * 20, p.z * 20); return seaMul(v > .86 && Math.sin(u * 40) > 0 ? ink : seaStep(back, side, n), .85 + .2 * n); };
  const names = ['body', 'neck', 'head', 'b1', 'b2', 'b3', 'armL', 'armR', 'tailL', 'tailR', 'eyeL', 'eyeR', 'lidL', 'lidR'], I = Object.fromEntries(names.map((n, i) => [n, i])), spine = seaChain([[2, .74], [1, .45], [0, .1], [3, -.32], [4, -.58], [5, -.8]]);
  const bones = [['body', null, 0, 0, .1], ['neck', 'body', 0, .02, .36], ['head', 'neck', 0, .06, .58], ['b1', 'body', 0, 0, -.16], ['b2', 'b1', 0, 0, -.45], ['b3', 'b2', 0, 0, -.7], ['armL', 'body', .19, -.12, .27], ['armR', 'body', -.19, -.12, .27], ['tailL', 'b3', .03, 0, -.86], ['tailR', 'b3', -.03, 0, -.86], ...['eye', 'lid'].flatMap(k => [[k + 'L', 'head', .084, .118, .795], [k + 'R', 'head', -.084, .118, .795]])];
  const parts = [{ name: 'body', rings, around: 16, along: 30, tile: [72, 128], paint, bone: spine }];
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', same = i => s < 0 ? parts[i].tile : null;
    parts.push(seaFin(s, .19, -.12, .27, .55, [[0, .085, .045], [.1, .088, .03, -.02], [.22, .076, .018, -.06], [.32, .056, .012, -.11], [.38, .012, .006, -.15]], flip, 'arm' + L, { tile: same(1) || [16, 24], along: 7 }));
    parts.push({ name: 'hind flipper', rings: [[0, .022, .045, s * .035, 0], [-.09, .018, .075, s * .045, 0], [-.2, .013, .12, s * .055, 0], [-.29, .009, .125, s * .06, 0], [-.33, .004, .06, s * .062, 0]].map(r => [r[0] - .85, ...r.slice(1)]), around: 8, along: 7, tile: same(2) || [12, 20], paint: flip, bone: 'tail' + L });
    parts.push(seaEye('eye', s, .084, .118, .795, .043, 0x38220f, { pupil: 2, ring: 2.8, fore: .75, white: 0x30241c }));
    parts.push({ name: 'lid', axis: 'x', side: s, rings: [[.052, .001, .001], [.048, .024, .024], [.03, .044, .044], [0, .054, .054]], at: new THREE.Matrix4().makeTranslation(s * .084, .118, .795).multiply(new THREE.Matrix4().makeRotationY(-s * .75)), around: 10, along: 4, tile: same(4) || [14, 8], paint: (p, u, v) => Math.abs(p.y - .114) < .008 ? ink : seaMix(side, back, .6), bone: 'lid' + L });
    for (let i = 0; i < 3; i++) { const w = seaWhisker([s * .07, .015 - i * .012, .925 - i * .008], [s * (.17 + i * .012), -.03 - i * .022 + .02, .9 - i * .02], .0028, 'head'); w.tile = s > 0 && !i ? [2, 2] : parts.find(k => k.name === 'whisker').tile; parts.push(w); }
  }
  return { name: 'seal', size: [128, 192], reach: 1.5, bones, parts };
}

// The dolphin: ink blue cape, a pale flank crossed by a wave of gold, white belly. They go in a pod of six.
function seaDolphinSpec() {
  const cape = seaHex(0x24394e), side = seaHex(0x7d95a4), gold = seaHex(0xd9b877), white = seaHex(0xeeeadb), ink = seaHex(0x10161d);
  const rings = [[1.3, .008, .008, 0, -.03], [1.28, .03, .022, 0, -.03], [1.14, .046, .036, 0, -.026], [1.02, .062, .055, 0, -.015], [.955, .115, .115, 0, .025], [.86, .165, .172, 0, .045], [.66, .218, .225, 0, .02], [.35, .252, .268], [0, .245, .262], [-.38, .19, .222], [-.72, .11, .158], [-.98, .052, .1], [-1.12, .026, .045]];
  const paint = (p, u, v) => {
    const n = seaNoise(p.x * 9, p.y * 9, p.z * 6), h = p.y / .25, w = .28 + .34 * Math.cos((p.z - .15) * 3.1) * smooth(p.z, -1.1, -.2), low = -.42 + .2 * Math.sin(p.z * 4 + .6); let q = h > w + .22 ? seaStep(side, cape, (h - w) * 2.2 + n * .5) : h > w - .06 ? seaStep(gold, side, (h - w + .06) * 3.2 + (n - .5) * .5) : h > low ? seaStep(side, gold, smooth(p.z, -.7, .5) * .55 + (n - .5) * .4 + (1 - Math.abs(h)) * .2) : seaStep(white, side, (h - low + .3) * 1.5);
    if (h > w - .1 && h < w - .02) q = seaMix(q, white, .7);
    if (p.z > .97) q = p.y < -.035 ? seaStep(white, side, .3) : seaStep(side, cape, .6); const m = p.y + .036 - .05 * smooth(p.z, 1.02, .87); if (p.z > .87 && Math.abs(m) < .0085) q = ink; if (p.z < .97 && p.z > .93 && p.y > -.02) q = seaMul(q, .72);
    const e = Math.hypot(p.z - .86, p.y - .045); if (Math.abs(p.x) > .06) { if (e < .042) q = ink; else if (Math.abs(p.y - .05 - (p.z - .86) * .25) < .012 && p.z < 1.02 && p.z > .8) q = ink; else if (Math.abs(p.y + .02 - (p.z - .62) * .3) < .016 && p.z < .82 && p.z > .45) q = seaMix(q, cape, .8); } if (Math.hypot(p.x, (p.z - .8) * 1.6) < .02 && p.y > .1) q = ink; return seaMul(q, .95 + n * .1);
  };
  const fin = (p, u, v) => { const n = seaNoise(p.x * 14, p.y * 14, p.z * 14); return seaStep(side, cape, .55 + n * .5 + v * .2); };
  const names = ['body', 'head', 'b1', 'b2', 'b3', 'fluke', 'armL', 'armR', 'eyeL', 'eyeR', 'lidL', 'lidR'], I = Object.fromEntries(names.map((n, i) => [n, i])), spine = seaChain([[1, .9], [0, .3], [2, -.2], [3, -.52], [4, -.82], [5, -1.05]]);
  const bones = [['body', null, 0, 0, .25], ['head', 'body', 0, .02, .66], ['b1', 'body', 0, 0, -.04], ['b2', 'b1', 0, 0, -.38], ['b3', 'b2', 0, 0, -.68], ['fluke', 'b3', 0, 0, -.97], ['armL', 'body', .19, -.13, .52], ['armR', 'body', -.19, -.13, .52], ...['eye', 'lid'].flatMap(k => [[k + 'L', 'head', .142, .045, .86], [k + 'R', 'head', -.142, .045, .86]])], T = {};
  const parts = [{ name: 'body', rings, around: 16, along: 28, tile: [80, 144], paint, bone: spine }, seaUpright(.02, .2, [[0, .2, .035, .02], [.1, .155, .026, -.03], [.2, .1, .016, -.1], [.29, .05, .008, -.18], [.33, .012, .004, -.24]], fin, 'body', { tile: [16, 18] })];
  for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R';
    parts.push(seaFin(s, .19, -.13, .52, .6, [[0, .085, .03], [.12, .08, .022, -.03], [.27, .055, .013, -.11], [.38, .012, .004, -.2]], fin, 'arm' + L, { tile: T.arm ||= [14, 18], along: 6 }), seaFin(s, 0, 0, -1.08, 0, [[0, .1, .028, .01], [.12, .11, .02, -.02], [.26, .075, .012, -.1], [.36, .012, .004, -.2]], fin, 'fluke', { tile: T.fluke ||= [14, 18], along: 6 }));
    parts.push(seaEye('eye', s, .142, .045, .86, .03, 0x3a2a1c, { pupil: 1.8, ring: 2.6, fore: .25, white: 0x20242a }), { name: 'lid', axis: 'x', side: s, rings: [[.035, .001, .001], [.032, .018, .018], [.018, .031, .031], [0, .036, .036]], at: new THREE.Matrix4().makeTranslation(s * .142, .045, .86), around: 8, along: 4, tile: T.lid ||= [8, 6], paint: p => Math.abs(p.y - .04) < .006 ? side : cape, bone: 'lid' + L }); }
  return { name: 'dolphin', size: [128, 176], reach: 1.6, bones, parts };
}

// The mere-steed, out of the margin of some old psalter: a shell of ridged walnut with gilded knotwork, an otter's kind face on a long
// maned neck, bronze-green hide with a banded ochre throat, fins edged in vermilion, two soft barbels at the chin.
function seaSteedSpec() {
  const green = seaHex(0x3e7462), deepG = seaHex(0x1f463f), ochre = seaHex(0xd8b56c), red = seaHex(0xb4462c), ink = seaHex(0x14181a), wood = seaHex(0x5e4028), dark = seaHex(0x33241a), gilt = seaHex(0xd3a444), alga = seaHex(0x55703a);
  const names = ['body', 'n1', 'n2', 'n3', 'head', 'b1', 'b2', 'b3', 'armL', 'armR', 'legL', 'legR', 'eyeL', 'eyeR', 'lidL', 'lidR', 'handL', 'handR', 'jaw'], I = Object.fromEntries(names.map((n, i) => [n, i]));
  const line = [[0, .02, .7], [0, .14, 1.12], [0, .46, 1.46], [0, .92, 1.62], [0, 1.4, 1.62], [0, 1.78, 1.68], [0, 1.96, 1.78]].map(q => V(...q)), curve = new THREE.CatmullRomCurve3(line);
  const bones = [['body', null, 0, 0, 0], ['n1', 'body', 0, .1, .98], ['n2', 'n1', 0, .52, 1.5], ['n3', 'n2', 0, 1.16, 1.63], ['head', 'n3', 0, 1.88, 1.73], ['b1', 'body', 0, 0, -1.1], ['b2', 'b1', 0, .01, -1.6], ['b3', 'b2', 0, .02, -2.1], ['armL', 'body', .72, -.08, .62], ['armR', 'body', -.72, -.08, .62], ['legL', 'body', .56, -.08, -.86], ['legR', 'body', -.56, -.08, -.86], ['eyeL', 'head', .122, 1.985, 1.87], ['eyeR', 'head', -.122, 1.985, 1.87], ['lidL', 'head', .122, 1.985, 1.87], ['lidR', 'head', -.122, 1.985, 1.87], ['handL', 'armL', 1.18, -.26, .36], ['handR', 'armR', -1.18, -.26, .36], ['jaw', 'head', 0, 1.86, 1.86]];
  const order = names.map(n => bones.findIndex(b => b[0] === n)), neckBone = seaChain([[I.head, .93], [I.n3, .72], [I.n2, .5], [I.n1, .28], [I.body, .08]], (p, u, v) => v), tail = seaChain([[I.body, -.95], [I.b1, -1.4], [I.b2, -1.85], [I.b3, -2.3]]);
  const hide = (p, u, v, belly, along) => { const n = seaNoise(p.x * 6, p.y * 6, p.z * 6), c = seaCells(p.x * 8, p.y * 8, p.z * 8); let q = seaStep(green, deepG, n * .9 + .1); if (c[0] < .3 && c[1] > .55) q = seaMix(q, ochre, .55); if (belly > 0) { q = seaStep(q, ochre, belly * 3, 3); if (belly > .22) q = Math.sin(along * 60) > .55 ? seaMix(red, ochre, .35) : q; } return seaMul(q, .9 + n * .2); };
  const fin = (p, u, v) => { const n = seaNoise(p.x * 9, p.y * 9, p.z * 9), rib = Math.sin(u * 6.283 * 3 + v * 3); return v > .84 || Math.abs(Math.cos(u * 6.283)) > .93 ? seaMul(red, .8 + n * .4) : seaStep(green, deepG, .3 + n * .6 + (rib > .6 ? .5 : 0)); };
  const knot = (x, z) => { const a = Math.sin(x * 7.2) * .5, k = z * 5; return Math.min(Math.abs(Math.sin(k + a * 2.2)), Math.abs(Math.sin(k - a * 2.2 + 1.57))); };
  const shell = { name: 'shell', rings: [[1.2, .05, .03, 0, .1], [1.12, .42, .2, 0, .1], [.85, .76, .36, 0, .1], [.45, .96, .5, 0, .1], [0, 1.03, .56, 0, .1], [-.45, .95, .52, 0, .1], [-.85, .74, .4, 0, .1], [-1.15, .4, .22, 0, .1], [-1.32, .05, .04, 0, .08]], around: 36, along: 20, tile: [144, 112],
    warp: (p, u, v) => { const q = u * 6.283, up = Math.sin(q); if (up < 0) { p.y = .1 - .1 * Math.min(1, -up * 3); return; } const keel = Math.abs(Math.cos(q * 3.5 + 1.57 * 0)) ** 6; p.y += keel * .075 * smooth(up, .1, .4) * (1 + .5 * Math.sin(p.z * 11)); p.y -= .17 * Math.exp(-((p.z - .42) ** 2) * 9 - p.x * p.x * 7); },
    paint: (p, u, v) => { const q = u * 6.283, up = Math.sin(q), n = seaNoise(p.x * 7, p.y * 7, p.z * 7), keel = Math.abs(Math.cos(q * 3.5)) ** 6; let c = seaStep(dark, wood, .35 + n * .7 - (keel > .1 && keel < .4 ? .5 : 0)); if (keel > .55) c = seaStep(wood, seaMul(wood, 1.7), n); else if (up > .12 && knot(p.x, p.z) < .16) c = seaMul(gilt, .72 + n * .4); if (up < .16) c = n > .35 && up > .05 ? seaMul(gilt, .8) : dark; if (n > .66 && p.z < .1 && up > .1) c = seaStep(alga, seaMul(alga, .6), n); return c; }, bone: 'body' };
  const parts = [{ name: 'under', rings: [[1.25, .2, .2, 0, .02], [1.0, .5, .26], [.55, .84, .32], [0, .96, .36], [-.6, .78, .32], [-1.05, .42, .23], [-1.35, .2, .15], [-1.8, .1, .1, 0, .01], [-2.25, .05, .06, 0, .02], [-2.45, .01, .02, 0, .02]], around: 16, along: 22, tile: [96, 96], paint: (p, u, v) => hide(p, u, v, -.05 - p.y * (p.z > -1.4 ? 1.6 : 4), p.z * .5), bone: tail }, shell,
    { name: 'neck', curve, rings: [[0, .34, .26], [.12, .29, .24], [.3, .2, .19], [.5, .15, .155], [.72, .125, .13], [.9, .125, .125], [1, .1, .1]], around: 12, along: 24, tile: [64, 112], paint: (p, u, v) => hide(p, u, v, -Math.sin(u * 6.283) - .35, v * 1.6), bone: neckBone },
    { name: 'mane', curve, rings: [[.16, .012, .03, 0, .2], [.24, .012, .11, 0, .24], [.4, .012, .15, 0, .24], [.6, .012, .16, 0, .22], [.8, .012, .15, 0, .2], [.95, .012, .1, 0, .16], [1, .006, .03, 0, .1]], around: 6, along: 26, tile: [16, 64], warp: (p, u, v) => { const k = Math.sin(u * 6.283); if (k > .5) { const w = Math.abs(Math.sin(v * 30)); p.z -= .07 * w; p.y += .03 * w; } }, paint: (p, u, v) => Math.sin(u * 6.283) > .62 ? red : Math.abs(Math.sin(v * 30)) < .35 ? deepG : seaMix(green, ochre, .4), bone: neckBone }];
  const H = [0, 1.96, 1.78]; parts.push({ name: 'head', rings: [[-.17, .03, .03, 0, -.02], [-.13, .1, .1, 0, -.01], [-.02, .15, .15, 0, .025], [.1, .152, .148, 0, .02], [.22, .118, .108, 0, -.01], [.33, .098, .086, 0, -.03], [.41, .09, .078, 0, -.034], [.46, .06, .05, 0, -.03], [.475, .01, .01, 0, -.028]].map(r => [r[0] + H[2], r[1], r[2], 0, r[4] + H[1]]), around: 16, along: 18, tile: [72, 72], bone: 'head',
    paint: (p, u, v) => { const x = Math.abs(p.x), y = p.y - H[1], z = p.z - H[2]; let q = hide(p, u, v, -y - .02 + .02 * smooth(z, .1, .3), 0); const m = y + .055 - .045 * smooth(z, .3, .1) + .02 * smooth(z, .38, .46); if (z > .1 && Math.abs(m) < .0085) q = ink; if (z > .435 && y > -.045) q = seaMul(dark, 1.2); if (Math.hypot(x - .035, z - .445) < .013 && y > -.03) q = ink; const e = Math.hypot(z - .09, y - .025); if (x > .07) { if (e < .055) q = ink; else if (e < .072) q = ochre; } if (y > .1 && x < .03 && z < .3) q = seaMix(q, ochre, .6); if (z > .28 && y > -.04 && y < .0 && x > .06 && seaHash(Math.floor(z * 60), Math.floor(y * 60), 1) > .72) q = ink; return q; } });
  const T = {}; for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R';
    parts.push(seaFin(s, .7, -.06, .62, .38, [[0, .24, .1], [.28, .24, .075, -.04], [.65, .2, .045, -.18], [1, .13, .025, -.42], [1.24, .02, .008, -.66]], fin, (p, u, v) => [I['arm' + L], I['hand' + L], smooth(v, .3, .65)], { tile: T.a ||= [32, 48], along: 12, around: 10 }), seaFin(s, .54, -.06, -.86, .3, [[0, .17, .08], [.22, .17, .055, -.08], [.46, .12, .03, -.24], [.62, .02, .008, -.4]], fin, 'leg' + L, { tile: T.b ||= [24, 32], along: 8 }));
    for (let i = 0; i < 3; i++) parts.push(seaFin(s, .1, H[1] + .05 - i * .05, H[2] - .07, -.42 + i * .42, [[0, .035, .012], [.09, .042, .008, -.07], [.17 - i * .02, .024, .005, -.17], [.2 - i * .025, .003, .002, -.25]], (p, u, v) => v > .55 ? red : seaMix(green, ochre, v), 'head', { tile: T.c ||= [6, 10], along: 5, around: 6 }));      // three feathery fins behind each cheek, where ears would be
    parts.push({ name: 'barbel', curve: new THREE.QuadraticBezierCurve3(V(s * .04, H[1] - .1, H[2] + .36), V(s * .07, H[1] - .24, H[2] + .4), V(s * .09, H[1] - .32, H[2] + .28)), rings: [[0, .011, .011], [.6, .008, .008], [1, .003, .003]], around: 4, along: 5, tile: T.d ||= [4, 8], paint: (p, u, v) => v > .7 ? red : ochre, bone: 'head' });
    parts.push(seaEye('eye', s, .122, H[1] + .025, H[2] + .09, .05, 0x5a3216, { pupil: 2.05, ring: 2.8, fore: .4, white: 0x1e1814 }), { name: 'lid', axis: 'x', side: s, rings: [[.06, .001, .001], [.054, .028, .028], [.034, .05, .05], [0, .06, .06]], at: new THREE.Matrix4().makeTranslation(s * .122, H[1] + .025, H[2] + .09), around: 10, along: 4, tile: T.l ||= [12, 8], paint: p => Math.abs(p.y - H[1] - .02) < .008 ? ink : green, bone: 'lid' + L }); }
  parts.push(seaFin(1, 0, .02, -2.36, 0, [[0, .16, .02], [.12, .2, .016, -.04], [.3, .12, .01, -.16], [.42, .01, .004, -.3]], fin, 'b3', { tile: T.t ||= [24, 24], along: 8 }), seaFin(-1, 0, .02, -2.36, 0, [[0, .16, .02], [.12, .2, .016, -.04], [.3, .12, .01, -.16], [.42, .01, .004, -.3]], fin, 'b3', { tile: T.t, along: 8 }));
  return { name: 'mere-steed', size: [256, 256], reach: 3.3, bones: order.map(i => bones[i]), parts };
}

// Turtle, octopus, ray and pike.
function seaTurtleSpec() {
  const amber = seaHex(0xa8702c), brown = seaHex(0x4a2f1a), cream = seaHex(0xe6d6a4), olive = seaHex(0x4d5a34), ink = seaHex(0x17130f), T = {};
  const skin = (p, u, v) => { const c = seaCells(p.x * 22, p.y * 22, p.z * 22); return c[0] > .56 ? cream : seaMul(seaStep(brown, olive, c[1]), .8 + c[1] * .5); };
  const bones = [['body', null, 0, 0, 0], ['head', 'body', 0, .02, .42], ['armL', 'body', .3, -.02, .28], ['armR', 'body', -.3, -.02, .28], ['legL', 'body', .2, -.02, -.36], ['legR', 'body', -.2, -.02, -.36], ['handL', 'armL', .56, -.02, .2], ['handR', 'armR', -.56, -.02, .2]];
  const parts = [{ name: 'shell', rings: [[.48, .02, .02], [.44, .16, .08], [.32, .32, .16], [.1, .41, .21], [-.12, .39, .2], [-.34, .25, .13], [-.5, .07, .05], [-.55, .01, .01]], around: 18, along: 14, tile: [80, 72], bone: 'body', warp: (p, u) => { const s = Math.sin(u * 6.283); if (s < 0) p.y *= .5; else p.y += .03 * Math.exp(-p.x * p.x * 300) * smooth(s, .5, 1); },
    paint: (p, u, v) => { if (Math.sin(u * 6.283) < -.05) return seaStep(cream, amber, seaNoise(p.x * 14, 1, p.z * 14)); const mid2 = Math.abs(p.x) < .13, r = mid2 ? p.z / .19 : p.z / .24 + .5, f = r - Math.floor(r), ex = mid2 ? .13 - Math.abs(p.x) : Math.min(Math.abs(Math.abs(p.x) - .13), .33 - Math.abs(p.x) + .25 * 0), edge = Math.min(Math.min(f, 1 - f) * .2, Math.abs(ex)); if (Math.sin(u * 6.283) < .22) return Math.sin(v * 44) > .1 ? brown : cream; if (edge < .013) return cream; const a = Math.atan2(f - .5, (Math.abs(p.x) - (mid2 ? 0 : .22)) * 5); return seaStep(brown, amber, .5 + .5 * Math.sin(a * 9 + Math.floor(r) * 2) + edge * 2); } },
  { name: 'head', rings: [[.38, .06, .055, 0, 0], [.5, .06, .06, 0, .02], [.58, .075, .075, 0, .035], [.66, .07, .068, 0, .035], [.72, .045, .045, 0, .025], [.755, .01, .012, 0, .01]], around: 12, along: 10, tile: [40, 36], bone: 'head', paint: (p, u, v) => { const e = Math.hypot(p.z - .67, p.y - .05); if (Math.abs(p.x) > .03 && e < .021) return Math.hypot(p.z - .677, p.y - .058) < .006 ? [250, 250, 240] : ink; if (p.z > .66 && Math.abs(p.y - .012 - (p.z - .7) * -.2) < .004) return ink; return p.z > .71 ? seaMul(amber, 1.1) : skin(p); } }];
  for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R', q = s > 0 ? 0 : 1; parts.push(seaFin(s, .28, -.03, .28, .12, [[0, .09, .035], [.16, .095, .028, .02], [.38, .075, .018, -.06], [.58, .045, .01, -.2], [.68, .008, .004, -.3]], skin, (p, u, v) => [2 + q, 6 + q, smooth(v, .3, .65)], { tile: T.a ||= [28, 44], along: 9 }), seaFin(s, .18, -.03, -.38, .1, [[0, .06, .025], [.12, .07, .018, -.05], [.24, .045, .01, -.12], [.29, .008, .004, -.16]], skin, 'leg' + L, { tile: T.b ||= [20, 20], along: 6 })); }
  return { name: 'turtle', size: [128, 128], reach: 1.1, bones, parts };
}
const OCTO_ARMS = 8, OCTO_JOINTS = 4;
function seaOctopusSpec() {
  const pale = seaHex(0xe8d8c8), mid2 = seaHex(0xc0a090), dark = seaHex(0x7a5a50), ink = seaHex(0x16100e), T = {}, bones = [['body', null, 0, 0, 0], ['bag', 'body', 0, .1, -.05]], parts = [], len = .2;
  const skin = (p, u, v) => { const n = seaNoise(p.x * 18, p.y * 18, p.z * 18), c = seaCells(p.x * 20, p.y * 20, p.z * 20); return c[0] < .24 ? pale : seaStep(dark, mid2, n * 1.2); };
  for (let i = 0; i < OCTO_ARMS; i++) { const a = (i + .5) / OCTO_ARMS * 6.283; for (let j = 0; j < OCTO_JOINTS; j++) bones.push([`a${i}${j}`, j ? `a${i}${j - 1}` : 'body', Math.sin(a) * (.07 + j * len), -.03, Math.cos(a) * (.07 + j * len)]); }
  // the bag of the body lies back and up behind the eyes
  parts.push({ name: 'bag', rings: [[.12, .02, .02, 0, 0], [.09, .1, .08, 0, .01], [0, .125, .105, 0, .06], [-.1, .13, .115, 0, .12], [-.24, .165, .15, 0, .19], [-.4, .14, .13, 0, .23], [-.52, .06, .06, 0, .24], [-.56, .01, .01, 0, .24]], around: 16, along: 16, tile: [64, 64], paint: skin, bone: (p, u, v) => [0, 1, smooth(v, .3, .55)] });
  for (const s of [1, -1]) { parts.push({ name: 'brow', axis: 'x', side: s, rings: [[.075, .01, .01], [.06, .035, .035], [.02, .055, .055], [-.05, .05, .05]], at: new THREE.Matrix4().makeTranslation(s * .085, .13, .02), around: 9, along: 5, tile: T.e ||= [18, 12], paint: (p, u, v) => { const y = Math.sin(u * 6.283); return v < .3 && Math.abs(p.y - .13) < .011 && Math.abs(p.z - .02) < .033 ? ink : v < .5 && Math.abs(p.y - .13) < .02 ? seaHex(0xe0b040) : skin(p); }, bone: 'body' }); }
  for (let i = 0; i < OCTO_ARMS; i++) { const a = (i + .5) / OCTO_ARMS * 6.283, sx = Math.sin(a), cz = Math.cos(a), end = .05 + OCTO_JOINTS * len; parts.push({ name: 'arm', side: 1, curve: new THREE.LineCurve3(V(sx * .05, -.03, cz * .05), V(sx * end, -.03, cz * end)), rings: [[0, .066, .058], [.15, .056, .048], [.5, .036, .032], [.85, .015, .015], [1, .002, .002]], around: 7, along: 18, tile: T.a ||= [16, 72],
    paint: (p, u, v) => { const y = Math.sin(u * 6.283); return y < -.45 ? (Math.sin(v * 95) > -.2 && Math.abs(Math.cos(u * 6.283)) > .2 ? pale : seaMix(pale, dark, .45)) : seaStep(dark, mid2, seaNoise(u * 9, v * 40, i) * 1.2); }, bone: (p, u, v) => { const t = Math.max(0, v * end / len - .5), j = Math.min(OCTO_JOINTS - 1, Math.floor(t)), base = 2 + i * OCTO_JOINTS; return [base + j, base + Math.min(OCTO_JOINTS - 1, j + 1), smooth(t - j, .2, .8)]; } }); }
  return { name: 'octopus', size: [128, 96], reach: 1.4, bones, parts };
}
function seaRaySpec() {
  const top = seaHex(0x4a5a62), sand = seaHex(0x9a9078), white = seaHex(0xe6e0cc), ink = seaHex(0x14181b), bones = [['body', null, 0, 0, 0], ['wL', 'body', .28, 0, 0], ['wR', 'body', -.28, 0, 0], ['tL', 'wL', .68, 0, 0], ['tR', 'wR', -.68, 0, 0], ['t1', 'body', 0, 0, -.6], ['t2', 't1', 0, 0, -1.1]];
  const parts = [{ name: 'body', rings: [[.6, .001, .001], [.595, .08, .03], [.56, .18, .05], [.4, .42, .075], [.2, .8, .085], [0, 1.08, .08, 0, 0], [-.18, .92, .07], [-.4, .46, .06], [-.6, .12, .045], [-.85, .035, .03], [-1.3, .018, .016], [-1.9, .004, .004]], around: 26, along: 30, tile: [128, 128], warp: p => { const r = Math.abs(p.x); p.y *= 1 - .8 * smooth(r, .2, .9); if (p.z > -.6) p.z -= .16 * r * r; if (r < .16) p.y += .05 * Math.exp(-r * r * 90) * smooth(p.z, -.6, 0) * (1 - smooth(p.z, .3, .58)) * Math.sign(p.y || 1) * (p.y > 0 ? 1 : .2); },
    bone: p => { const r = Math.abs(p.x), q = p.x > 0 ? 0 : 1; if (p.z < -.55 && r < .14) return p.z < -1.1 ? [6, 5, smooth(p.z, -1.35, -1.1)] : [5, 0, smooth(p.z, -.85, -.55)]; return r < .5 ? [0, 1 + q, smooth(r, .14, .48)] : [1 + q, 3 + q, smooth(r, .5, .9)]; },
    paint: (p, u, v) => { const r = Math.abs(p.x), n = seaNoise(p.x * 9, 1, p.z * 9), c = seaCells(p.x * 6, 0, p.z * 6); if (Math.sin(u * 6.283) < 0) { const s = p.z < .34 && p.z > .1 && r > .1 && r < .2 && Math.sin(p.z * 130) > .3; return s ? ink : p.z > .4 && p.z < .43 && r < .1 ? ink : seaStep(white, sand, n * .6 + smooth(r, .6, 1)); } let q = seaStep(top, sand, n * .8); if (c[0] < .34 && c[1] > .25) q = c[0] < .2 ? seaMul(sand, 1.35) : ink; if (Math.hypot(r - .1, p.z - .36) < .034) q = Math.hypot(r - .11, p.z - .365) < .017 ? ink : seaHex(0xd8b04a); if (p.z < -.62 && Math.sin(p.z * 40) > .3) q = ink; return q; } }];
  return { name: 'ray', size: [128, 128], reach: 2, bones, parts };
}
function seaPikeSpec() {
  const olive = seaHex(0x4a5a2c), dark = seaHex(0x26331e), cream = seaHex(0xe0d8a8), gold = seaHex(0xc8b050), ink = seaHex(0x12140e), T = {}, bones = [['body', null, 0, 0, .3], ['head', 'body', 0, 0, .55], ['b1', 'body', 0, 0, 0], ['b2', 'b1', 0, 0, -.35], ['b3', 'b2', 0, 0, -.65]];
  const spine = seaChain([[1, .75], [0, .3], [2, -.15], [3, -.5], [4, -.8]]), fin = (p, u, v) => Math.sin(v * 9 + u * 30) > .2 ? seaHex(0xa85a2c) : seaHex(0x6e4a24);
  const parts = [{ name: 'body', rings: [[1, .01, .008, 0, -.01], [.97, .05, .016, 0, -.01], [.86, .06, .035, 0, -.005], [.72, .075, .07], [.55, .1, .11], [.25, .115, .13], [-.15, .11, .125], [-.45, .08, .095], [-.7, .035, .05], [-.82, .02, .05]], around: 12, along: 26, tile: [56, 120], bone: spine,
    paint: (p, u, v) => { const h = p.y / .12, n = seaNoise(p.x * 18, p.y * 18, p.z * 14), c = seaCells(p.y * 16, p.z * 13, 2); let q = h > -.35 ? seaStep(olive, dark, h * .8 + n * .5) : cream; if (h > -.5 && h < .75 && c[0] < .3 && p.z < .6) q = gold; if (p.z > .62 && Math.abs(p.y + .012 + (.9 - p.z) * .05) < .006 && p.z > .68) q = ink; const e = Math.hypot(p.z - .72, p.y - .038); if (e < .013) q = ink; else if (e < .026) q = gold; if (Math.abs(p.z - .52) < .012) q = dark; return q; } },
  { name: 'tail', rings: [[-.78, .008, .05], [-.9, .006, .13], [-1.02, .003, .2]], around: 6, along: 5, tile: [24, 16], paint: fin, bone: 'b3', warp: p => { if (p.z < -.9) p.z += .1 * (1 - Math.min(1, Math.abs(p.y) / .14)); } }, seaUpright(-.55, .06, [[0, .12, .008], [.1, .1, .005, -.05], [.16, .03, .002, -.09]], fin, 'b2', { tile: T.f ||= [14, 10], along: 4 }), seaUpright(-.56, -.06, [[0, .1, .008], [.09, .08, .005, -.05], [.14, .02, .002, -.09]], fin, 'b2', { tile: T.f, along: 4, down: true })];
  for (const s of [1, -1]) parts.push(seaFin(s, .08, -.06, .45, .7, [[0, .05, .008], [.12, .05, .005, -.05], [.17, .01, .002, -.09]], fin, 'body', { tile: T.f, along: 4 }), seaFin(s, .05, -.1, -.1, .9, [[0, .045, .008], [.1, .045, .005, -.05], [.14, .01, .002, -.08]], fin, 'b1', { tile: T.f, along: 4 }));
  return { name: 'pike', size: [96, 128], reach: 1.2, bones, parts };
}

// ----- Shoals: hundreds of fish in one drawing, moved in the vertex shader -----
// The shoal's leader swims a course; the last stretch of his way is given to the shader as eight points, and every fish has its own
// place along and beside it. They part round divers, flash when they turn, and burst apart when a hunter comes through.
const SEA_TRAIL = 8, seaWho = { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 999, 0, 0)) };
const seaFishShape = {
  head: `attribute vec4 aFish; uniform vec3 uTrail[${SEA_TRAIL}]; uniform vec4 uWho[5]; uniform vec3 uHome; uniform vec4 uShoal; uniform vec2 uFin; uniform float uSea; varying float vFlash;
    vec3 seaWay(float t){ t = clamp(t, 0.0, ${SEA_TRAIL - 1}.0 - .001); int i = int(t); float f = t - float(i); vec3 b = uTrail[i], c = uTrail[i + 1], a = i > 0 ? uTrail[i - 1] : b * 2.0 - c, d = i < ${SEA_TRAIL - 2} ? uTrail[i + 2] : c * 2.0 - b;
      return .5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f); }\n`,
  body: `vec3 seaP, seaN; {
      float seed = aFish.w, t0 = uSea * (.6 + .5 * seed), lag = aFish.z * ${SEA_TRAIL - 1.6} + .28 * sin(t0 * .7 + seed * 40.0) + .3;
      vec3 at = seaWay(lag), way = normalize(seaWay(max(lag - .35, 0.0)) - seaWay(lag + .35) + vec3(1e-4)), side = normalize(cross(vec3(0.0, 1.0, 0.0), way) + vec3(1e-4)), over = cross(way, side);
      float turn = seed * 6.283 + uSea * .13 * (seed > .5 ? 1.0 : -1.0), thick = .35 + .65 * sin(clamp(aFish.z * 1.15 + .12, 0.0, 1.0) * 3.1416);
      vec2 ring = mat2(cos(turn * .25), sin(turn * .25), -sin(turn * .25), cos(turn * .25)) * aFish.xy; float loose = 1.0 + uShoal.z * 1.7 + .12 * sin(uSea * .5 + seed * 5.0);
      vec3 out0 = (side * ring.x * uShoal.x + over * ring.y * uShoal.y) * thick * loose; at += out0;
      if (uShoal.z > .01) { vec3 off = normalize(out0 + vec3(sin(seed * 91.0), sin(seed * 57.0) * .6, cos(seed * 77.0)) * uShoal.x * .5); at += off * uShoal.z * (1.0 + 2.0 * seed); way = normalize(way + off * uShoal.z * 2.2); }
      float scared = 0.0;
      for (int i = 0; i < 5; i++) { vec3 d = at + uHome - uWho[i].xyz; float r = uWho[i].w, l = length(d); if (r > 0.0 && l < r) { float k = 1.0 - l / r; vec3 n = d / max(l, .01); at += n * r * k * k * .95 + n * k * .5; way = normalize(way + n * k * 1.5 * (1.0 - .6 * abs(dot(n, way))) - n * min(dot(n, way), 0.0) * k); scared = max(scared, k); } }
      side = normalize(cross(vec3(0.0, 1.0, 0.0), way) + vec3(1e-4)); over = cross(way, side);
      float s = uFin.x * (.78 + .44 * fract(seed * 17.0)), back = .5 - position.z / 1.0, wag = sin(uSea * uFin.y * (1.0 + scared + uShoal.z) + seed * 60.0 - back * 3.4) * (.02 + .15 * back * back);
      // a flash runs through the shoal as each fish rolls its side to the light in turn
      float wave = sin(uSea * .9 - aFish.z * 9.0 + aFish.x * 1.5 + uShoal.w), glint = smoothstep(.72, 1.0, wave + .22 * sin(seed * 80.0 + uSea * 3.0)); float lean = glint * .9 + scared * .6 * sin(seed * 9.0);
      vec3 s2 = side * cos(lean) + over * sin(lean), o2 = over * cos(lean) - side * sin(lean);
      vec3 p = position; p.x += wag; seaP = at + (s2 * p.x + o2 * p.y + way * p.z) * s; seaN = s2 * normal.x + o2 * normal.y + way * normal.z; vFlash = max(glint, scared * .5) * (.5 + .5 * abs(normal.x));
    }`,
  paint: ['varying float vFlash; uniform vec3 uFlash;\n', 'diffuseColor.rgb += uFlash * vFlash * (.35 + diffuseColor.g);']
};
// name, how many, length (m), how the body is built [deep, wide], colours [back, side, belly, fin], pattern, width and height of the shoal, spacing of the way, speed of tail, laps, course
const SHOALS = [
  { name: 'silver bleak', n: 340, size: .17, deep: .13, wide: .06, tones: [0x35606a, 0xb9cdd0, 0xf0f2e8, 0x9fb0ac], mark: 'line', spread: [2.2, 1.5], step: 1.25, wag: 13, laps: 9, flash: 0xb8d8e0, way: [[-790, -4, 32], [-768, -5, 42], [-730, -8, 20], [-718, -7, -24], [-735, -6, -58], [-772, -9, -50], [-808, -8, -30], [-816, -5, 4]] },
  { name: 'red-fin roach', n: 130, size: .36, deep: .19, wide: .08, tones: [0x3b4c36, 0xa9a878, 0xe8dfb8, 0xb8442c], mark: 'scales', spread: [2.4, 1.6], step: 1.35, wag: 7, laps: 6, flash: 0xc8b070, way: [[-700, -6, -90], [-725, -7, -122], [-768, -9, -112], [-785, -8, -84], [-758, -6, -64], [-718, -8, -62]] },
  { name: 'church-window perch', n: 90, size: .4, deep: .22, wide: .09, tones: [0x274a3a, 0xc69a3a, 0xe9dcae, 0xc65a26], mark: 'bars', spread: [2, 1.7], step: 1.2, wag: 6, laps: 5, flash: 0xd0a040, way: [[-850, -8, -28], [-868, -10, 8], [-895, -7, 0], [-904, -8, -34], [-880, -11, -50]] },
  { name: 'blue char', n: 260, size: .3, deep: .15, wide: .075, tones: [0x1f4a78, 0x3f86b0, 0xd98a4a, 0xe8dcc8], mark: 'spots', spread: [3.4, 2.2], step: 1.7, wag: 8, laps: 7, flash: 0x70b0e0, way: [[-800, -18, -60], [-830, -24, -50], [-862, -20, -70], [-870, -26, -110], [-830, -30, -125], [-800, -22, -98]] },
  { name: 'stained-glass darter', n: 320, size: .1, deep: .2, wide: .08, tones: [0x7a2f6a, 0xe0a63a, 0x3fa0a0, 0xd8482c], mark: 'glass', spread: [1.5, 1], step: .75, wag: 16, laps: 8, flash: 0xffc860, way: [[-792, -3, -8], [-785, -4, 14], [-762, -3, 16], [-745, -4, 2], [-748, -5, -22], [-772, -4, -32]] },
  { name: 'moon bream', n: 110, size: .55, deep: .29, wide: .09, tones: [0x4a5668, 0xc0c8d0, 0xe8e8e4, 0x70788a], mark: 'scales', spread: [3.2, 2.4], step: 1.7, wag: 5, laps: 4, flash: 0xc0d0f0, way: [[-680, -24, -40], [-668, -28, -10], [-685, -22, 14], [-715, -26, 6], [-725, -30, -30], [-705, -26, -60]] },
  { name: 'lantern minnow', n: 260, size: .12, deep: .16, wide: .08, tones: [0x10202c, 0x20445a, 0x58e0d0, 0x2a5a68], mark: 'lamps', glow: true, spread: [3.2, 2.2], step: 1.4, wag: 10, laps: 5, flash: 0x50d8d0, way: [[-810, -46, -60], [-840, -54, -52], [-880, -58, -80], [-870, -62, -120], [-830, -56, -125], [-805, -50, -95]] }
];
for (const k of SHOALS.slice()) SHOALS.push({ ...k, n: Math.ceil(k.n * .8), way: k.way.map(lakeAcross) });      // and as many on the far side
function seaFishSpec(k) {
  const [back, side, belly, fin] = k.tones.map(seaHex), ink = [12, 14, 18], D = k.deep, W = k.wide;
  const paint = (p, u, v) => {
    const h = p.y / D, z = p.z, n = seaHash(Math.floor(u * 24), Math.floor(v * 40), 2); let q = h > .3 ? seaStep(side, back, (h - .3) * 2) : seaStep(belly, side, (h + .75) * 1.4); const X = Math.floor(v * 40), Yy = Math.floor(u * 24);
    if (k.mark === 'line' && Math.abs(h - .12) < .13) q = seaMul(back, 1.1); if (k.mark === 'scales' && (X + (Yy & 1)) % 2 === 0 && h < .7) q = seaMul(q, .84); if (k.mark === 'bars' && z < .3 && h > -.45 && Math.sin(z * 26) > .45) q = seaMul(back, .8);
    if (k.mark === 'spots' && n > .82 && h > -.3) q = [232, 214, 180]; if (k.mark === 'glass') { const c = seaCells(z * 7, h * 1.4, 3); q = c[0] > .52 ? ink : seaHex(k.tones[Math.floor(c[1] * 4)]); } if (k.mark === 'lamps') { q = h < .1 && h > -.45 && X % 4 === 0 ? [150, 255, 235] : seaMul(q, .8); }
    if (Math.abs(z - .24) < .016) q = seaMul(q, .6); const e = Math.hypot(z - .365, p.y - D * .2); if (e < .028) q = ink; else if (e < .052) q = k.mark === 'lamps' ? [190, 255, 240] : [240, 220, 150]; if (z > .47) q = seaMul(q, .55); return q;
  };
  const web = (p, u, v) => seaMul(fin, Math.sin(v * 22 + u * 3) > .1 ? 1 : .72), sheet = (pts, tile) => ({ pts, tile });
  const parts = [{ name: 'body', rings: [[.5, .004, .008], [.44, W * .55, D * .42, 0, -.01], [.3, W * .95, D * .86], [.08, W, D], [-.16, W * .7, D * .72], [-.34, W * .3, D * .32], [-.42, .006, D * .22]], around: 6, along: 6, tile: [24, 40], paint, bone: 'x' }];
  parts.push({ name: 'tail', rings: [[-.38, .004, D * .2], [-.47, .003, D * .62], [-.56, .002, D * 1.05]], around: 4, along: 2, tile: [8, 12], paint: (p, u, v) => v > .6 && Math.abs(p.y) < D * .35 && Math.hypot(p.z + .58, p.y) < .06 ? seaMul(fin, .5) : web(p, u, v), bone: 'x' });
  parts.push(seaUpright(.02, D * .8, [[0, .15, .004, .02], [D * .75, .06, .002, -.06]], web, 'x', { around: 4, along: 1, tile: [10, 8] }), seaUpright(-.1, -D * .75, [[0, .09, .004, 0], [D * .55, .03, .002, -.05]], web, 'x', { around: 4, along: 1, tile: [10, 8], down: true }));
  return { name: k.name, size: [64, 40], reach: 1, parts };
}
function seaMakeShoal(k, kind) {
  const geo = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'uv']) geo.setAttribute(n, kind.geo.attributes[n]); geo.setIndex(kind.geo.index); geo.instanceCount = k.n;
  const at = new Float32Array(k.n * 4); for (let i = 0; i < k.n; i++) { const a = seaHash(i, 1, k.n) * 6.283, r = Math.sqrt(seaHash(i, 2, k.n)); at.set([Math.cos(a) * r, Math.sin(a) * r, (i + seaHash(i, 3, 3)) / k.n, seaHash(i, 4, k.n)], i * 4); } geo.setAttribute('aFish', new THREE.InstancedBufferAttribute(at, 4));
  const uniforms = { uTrail: { value: Array.from({ length: SEA_TRAIL }, () => V(0, 0, 0)) }, uWho: seaWho, uHome: { value: V(0, 0, 0) }, uShoal: { value: new THREE.Vector4(k.spread[0], k.spread[1], 0, seaHash(k.n, 2, 2) * 6) }, uFin: { value: new THREE.Vector2(k.size, k.wag) }, uSea: { value: 0 }, uFlash: { value: new THREE.Color(k.flash).multiplyScalar(k.glow ? .5 : .85) } };
  const mesh = new THREE.Mesh(geo, seaStuff({ map: kind.map, color: new THREE.Color(1.55, 1.5, 1.45), side: THREE.DoubleSide, grain: 0, ...(k.glow ? { glow: .8 } : {}) }, seaFishShape, 'fish', uniforms)); mesh.visible = false; sealife.root.add(mesh);
  const long = (SEA_TRAIL - 1) * k.step; geo.boundingSphere = new THREE.Sphere(V(0, 0, 0), long + k.spread[0] * 3 + 4);
  const c = seaRoute(k.way, k.laps), b = { kind: 'shoal', k, mesh, uniforms, course: c, seed: seaHash(k.n, 1, 1), reach: 62, long, kin: { turn: 1.5, bank: 0, push: 2, dive: .7, clear: k.spread[1] + 1.2, top: k.spread[1] * .8 + .5, long: 2, pace: 1, ease: 4 }, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 1, w: 0, wp: 0, over: -99, under: -99, shy: 0, burst: 0, trail: Array.from({ length: SEA_TRAIL * 4 }, () => V(0, 0, 0)), since: 0 };
  sealife.shoals.push(b); return b;
}
function seaSnapShoal(b) {
  b.course.at(sealife.t, 0, seaGo); b.x = seaGo.x; b.y = seaGo.y; b.z = seaGo.z; for (let i = 0; i < b.trail.length; i++) b.course.at(sealife.t, -i * b.k.step / 4 / b.course.len, b.trail[i]);
  b.yaw = Math.atan2(b.x - b.trail[2].x, b.z - b.trail[2].z); b.v = b.course.speed; b.since = 0; b.burst = 0;
}
function seaMoveShoal(b, dt) {
  const c = b.course; if (b.fresh) { seaSnapShoal(b); b.fresh = false; }
  c.at(sealife.t, 5 / c.len, seaGo); const lost = Math.hypot(seaGo.x - b.x, seaGo.y - b.y, seaGo.z - b.z);
  if (sealife.hush > .5) seaFlee(b, dt, 5.5); else { b.wantV = Math.min(5, c.speed * clamp(lost / 5, .5, 4)); seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt); }
  b.since += b.v * dt; const s = b.k.step / 4; while (b.since > s) { b.since -= s; const p = b.trail.pop(); p.set(b.x, b.y, b.z); b.trail.unshift(p); }
  const f = b.since / s, T = b.uniforms.uTrail.value; for (let i = 0; i < SEA_TRAIL; i++) { const j = i * 4; if (!i) T[0].set(b.x, b.y, b.z); else T[i].lerpVectors(b.trail[j], b.trail[j - 1], f); T[i].x -= b.x; T[i].y -= b.y; T[i].z -= b.z; }
  b.mesh.position.set(b.x, b.y, b.z); b.uniforms.uHome.value.copy(b.mesh.position); b.uniforms.uSea.value += dt * (1 + b.burst * 1.2 + sealife.hush);
  b.burst = Math.max(0, b.burst - dt * .45); b.uniforms.uShoal.value.z += (b.burst - b.uniforms.uShoal.value.z) * Math.min(1, dt * 5);
}

// ----- Beasts: the common part -----
function seaBeast(kind, type, mat, o) {
  const b = { kind: type, body: seaBody(kind, mat, o.scale || 1), seed: seaHash(sealife.beasts.length, 3, 9), x: 0, y: -3, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, w: 0, wp: 0, over: -99, under: -99, shy: 0, wantV: 1, scale: 1, fresh: true, heed: 0, ...o }; b.body.group.traverse(q => { q.castShadow = false; }); sealife.beasts.push(b); return b;
}
const seaBlink = (b, dt, shut = 0) => { b.wink = (b.wink ?? 2) - dt; if (b.wink < -.16) b.wink = 2.5 + Math.random() * 5; const k = Math.max(shut, b.wink < 0 ? 1 : 0); for (const n of ['lidL', 'lidR']) { const q = b.body.b[n]; if (q) q.scale.setScalar(.72 + .28 * (b.lid = k)); } };
// Turn the head (and eyes) toward somebody. Returns how far off to the side they are, in the body's own terms.
function seaRegard(b, at, dt, most = .7) {
  let yaw = 0, pit = 0; if (at) { const dx = at.x - b.x, dy = at.y - b.y, dz = at.z - b.z, a = angleGap(Math.atan2(dx, dz), b.yaw); if (Math.abs(a) < 2.2) { yaw = clamp(a, -most, most); pit = clamp(Math.atan2(dy, Math.hypot(dx, dz)) - b.pitch, -most, most); } }
  b.hy = (b.hy || 0) + (yaw - (b.hy || 0)) * Math.min(1, dt * 3); b.hp = (b.hp || 0) + (pit - (b.hp || 0)) * Math.min(1, dt * 3); return b.hy;
}

// ----- Whales -----
const SEA_WHALES = [
  { name: 'mother', scale: 1, shift: 0, way: 0, y: 0 }, { name: 'calf', scale: .37, shift: 0, way: 0, calf: true }, { name: 'old bull', scale: 1.16, old: true, shift: 0, way: 1 }
];
const seaWhaleWays = () => [seaRoute([[-890, -34, -88], [-866, -30, -62], [-830, -31, -52], [-792, -34, -51], [-755, -33, -46], [-716, -31, -32], [-684, -33, -4], [-666, -36, -22], [-688, -38, -52], [-730, -34, -56], [-780, -39, -62], [-822, -42, -84], [-848, -44, -118], [-880, -42, -118]], 5),
  seaRoute([[-812, -52, -100], [-834, -56, -124], [-866, -52, -126], [-892, -48, -98], [-880, -40, -72], [-850, -36, -58], [-822, -44, -62]], 4)];
const seaBack = V(0, 0, 0);
function seaMoveWhale(b, dt) {
  const c = b.course, near = seaNearest(b, 60 * Math.max(.6, b.scale)); let goal = c.at(sealife.t, 16 / c.len, seaGo);
  if (b.calf) {                                        // the calf keeps to its mother's flank, now one side, now the other, and plays round divers
    const m = b.mother, side = Math.sin(sealife.t * .021) > 0 ? 1 : -1, s = 6.2 + 1.5 * Math.sin(sealife.t * .11), up = 1.5 + 2.5 * Math.sin(sealife.t * .07), play2 = near && near.gap < 26 && seaWhen(90, 0) < .55;
    goal.set(m.x + Math.sin(m.yaw) * 9 + Math.cos(m.yaw) * s * side, m.y + up, m.z + Math.cos(m.yaw) * 9 - Math.sin(m.yaw) * s * side);
    if (play2) { const a = sealife.t * .35; goal.set(near.x + Math.cos(a) * 8, near.y - 1 + Math.sin(a * .7) * 2, near.z + Math.sin(a) * 8); }
    goal.y = Math.min(-2, Math.max(goal.y, valeFloor(goal.x, goal.z) + 3.5));
    if (b.fresh) Object.assign(b, { x: goal.x, y: goal.y, z: goal.z, yaw: m.yaw, v: m.v }); const d = goal.distanceTo(seaP2.set(b.x, b.y, b.z)); b.wantV = play2 ? 2.4 : clamp(m.v + (d - 6) * .3, .4, 6);
  } else {
    if (b.fresh) { c.at(sealife.t, 0, seaP2); Object.assign(b, { x: seaP2.x, y: seaP2.y, z: seaP2.z, yaw: Math.atan2(goal.x - seaP2.x, goal.z - seaP2.z), v: c.speed }); }
    const d = goal.distanceTo(seaP2.set(b.x, b.y, b.z)), slow = near && near.gap < 22 * b.scale ? .45 : 1;      // she slows for somebody swimming at her side
    b.slow = (b.slow ?? 1) + (slow - (b.slow ?? 1)) * dt * .4; b.wantV = c.speed * clamp(d / 16, .7, 2.6) * (d > 60 ? 1 : b.slow);
  }
  if (b.fresh) { b.pitch = b.roll = b.w = b.wp = 0; b.fresh = false; }
  if (sealife.hush > .5) seaFlee(b, dt, b.calf ? 6 : 5.4); else seaSwim(b, goal.x, goal.y, goal.z, b.wantV, dt);
  if (near && near.gap < 20 && !b.calf) b.roll += (Math.sign(angleGap(Math.atan2(near.x - b.x, near.z - b.z), b.yaw)) * -.16 - b.roll) * dt * .3;      // and tips a little, to see better
  seaPlace(b); const B = b.body.b; seaBeat(b, dt, .35, .3, .55); const amp = (.05 + .035 * Math.min(2, b.wantV)) * b.kick * (b.calf ? 1.25 : 1);
  seaWave(b, ['b1', 'b2', 'b3', 'b4', 'fluke'], 'x', amp * .62, .62, 1.42, .55); B.body.position.y = -Math.sin(b.beat + .5) * amp * 1.4;
  seaRegard(b, near, dt, .22); B.head.rotation.set(-b.hp * .35 + Math.sin(b.beat + .9) * amp * .35, b.hy * .45 + b.w * .7, 0);
  const row = Math.sin(b.beat * .5 + b.seed * 6); for (const [n, s] of [['L', 1], ['R', -1]]) { const turn = clamp(-s * b.w * 2.2, -.4, .4); B['arm' + n].rotation.set(b.wp * -1.2 + row * .05, s * (.1 + .12 * row * b.kick), s * (.16 * Math.sin(b.beat * .5 + .4) + .1 + turn)); B['hand' + n].rotation.set(0, s * .07 * row, s * .16 * Math.sin(b.beat * .5 - .5)); }
  // The eye on the diver's side follows them; both look ahead otherwise.
  for (const [n, s] of [['L', 1], ['R', -1]]) { const e = B['eye' + n]; let ex = 0, ey = 0; if (near) { seaP2.set(near.x, near.y, near.z); b.body.group.worldToLocal(seaP2).sub(seaBack.set(s * 2.16, -.42, 7.15)); if (seaP2.x * s > 0) { ey = clamp(-s * Math.atan2(seaP2.z, seaP2.x * s) , -.5, .5); ex = clamp(Math.atan2(seaP2.y, seaP2.x * s), -.4, .4) * s; } } e.rotation.y += (ey - e.rotation.y) * Math.min(1, dt * 4); e.rotation.z += (ex - e.rotation.z) * Math.min(1, dt * 4); }
  b.wink2 = (b.wink2 ?? 3) - dt; if (b.wink2 < -1) b.wink2 = 5 + Math.random() * 7; const shut = b.wink2 < 0 ? Math.sin(-b.wink2 * Math.PI) : 0; for (const n of ['lidL', 'lidR']) B[n].scale.setScalar(.6 + .4 * shut);      // slow, sleepy blinks
}
// Nobody swims through a whale: her flank carries the local player gently aside.
function seaBrush(b, r, z0, z1) {
  if (!mine.dive || mine.ride) return; const s = b.scale, P = seaP2.set(mine.x, (mine.base || 0), mine.z); b.body.group.worldToLocal(P); if (P.z < z0 || P.z > z1) return;
  const thick = r * (1 - .72 * smooth(-P.z, 0, -z0)) * (1 - .5 * smooth(P.z, z1 - 5, z1)), d = Math.hypot(P.x, P.y); if (d > thick + .5 / s) return; const k = (thick + .5 / s) / Math.max(d, .01); P.x *= k; P.y *= k; b.body.group.localToWorld(P); mine.x = P.x; mine.z = P.z; mine.base = Math.min(0, P.y);
}

// ----- Seals -----
// Low rocks beside the islands, where they haul out: [x, z, turn, size]. The top lies half a metre over the water.
const SEAL_ROCKS = [[0, .9], [0, -2.5], [2, 2.3], [3, .5]].map(([i, a]) => { const [x, z, r] = VALE.isles[i], d = r * 1.12 + 5.2; return { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, turn: a, size: .9 + .25 * seaHash(i, a, 3) }; });
function seaRockSpec() {
  const rings = [[-24, 9, 8.5], [-9, 5.6, 5], [-3, 4.1, 3.4], [-1, 3.6, 2.9], [-.1, 3.2, 2.6], [.28, 2.8, 2.2], [.46, 2, 1.55], [.54, .9, .7], [.55, .02, .02]], stone = seaHex(0x5a584f), dark = seaHex(0x2a2c26), weed = seaHex(0x3f4a22), white = seaHex(0xc9c4ae);
  return { name: 'seal rock', size: [256, 160], reach: 25, parts: [{ name: 'rock', rings, around: 26, along: 22, tile: [256, 160], at: new THREE.Matrix4().makeRotationX(-Math.PI / 2), warp: (p, u, v) => { const n = seaNoise(p.x * .9 + 7, p.y * .9, p.z * .8), k = 1 + (n - .5) * .5 * smooth(-p.z, -.3, .4); p.x *= k; p.y *= k; p.z += (seaNoise(p.x * 1.4, p.y * 1.4, 4) - .5) * .14 * smooth(p.z, -.4, .3); },
    paint: p => { const n = seaNoise(p.x * 1.7, p.y * 2.5, p.z * 1.7), f = seaNoise(p.x * 6, p.y * 7, p.z * 6); let q = seaStep(dark, stone, n * .8 + .1 + smooth(p.y, -.4, .3) * .4); if (p.y < .16 && p.y > -1.6 && f + n > .95) q = seaStep(weed, seaMul(weed, 1.6), f); if (p.y > .3 && n > .62 && f > .5) q = seaMix(q, white, .22 + .3 * f); if (Math.abs(n - .5) < .011) q = seaMul(q, .6); return seaMul(q, .82 + f * .3); } }] };
}
const seaRockTop = (r, x, z) => { const c = Math.cos(r.turn), s = Math.sin(r.turn), dx = (x - r.x) / r.size, dz = (z - r.z) / r.size, X = dx * c - dz * s, Z = dx * s + dz * c, d = Math.hypot(X / 3.2, Z / 2.6); return (d > 1.4 ? -1 : .52 - .62 * smooth(d, .5, 1.05) - 1.1 * smooth(d, 1, 1.4)); };
const SEALS = 9, seaBed = V(0, 0, 0);
function seaMoveSeal(b, dt) {
  const r = b.rock, B = b.body.b, S = b.scale, near = seaNearest(b, 26), hush = sealife.hush > .5; b.t = (b.t || 0) + dt;
  const cycle = seaWhen(300, 0, b.i * .137), wants = cycle < .52 && !hush && !(b.shyFor > 0); b.shyFor = Math.max(0, (b.shyFor || 0) - dt);
  const bx = r.x + b.bed[0] * Math.cos(r.turn) + b.bed[1] * Math.sin(r.turn), bz = r.z - b.bed[0] * Math.sin(r.turn) + b.bed[1] * Math.cos(r.turn), out = Math.atan2(bx - r.x, bz - r.z), ex = r.x + Math.sin(out) * 4.6 * r.size, ez = r.z + Math.cos(out) * 4.6 * r.size;
  if (b.fresh) { b.fresh = false; b.w = b.wp = b.pitch = b.roll = 0; b.state = wants ? 'sleep' : 'swim'; b.v = 1; b.course.at(sealife.t, b.shift, seaGo); Object.assign(b, wants ? { x: bx, z: bz, yaw: b.lie } : { x: seaGo.x, y: seaGo.y, z: seaGo.z, yaw: b.seed * 6 }); }
  const go2 = s => { b.state = s; b.t = 0; b.fx = b.x; b.fy = b.y; b.fz = b.z; b.fyaw = b.yaw; };
  if (b.state === 'sleep') {
    const scared = sealife.folk.some(f => Math.hypot(f.x - b.x, f.z - b.z) < (f.v > 2.2 ? 11 : f.v > .8 ? 6 : 3.2)); b.x = bx; b.z = bz; b.y = seaRockTop(r, bx, bz) + .2 * S; b.v = 0;
    const up = near && near.gap < 15 || hush ? 1 : Math.max(0, Math.sin(sealife.t * .13 + b.i * 2.1) * 6 - 5); b.heed += (up - b.heed) * Math.min(1, dt * 2.5); seaRegard(b, near, dt, 1);
    if (scared || !wants && b.t > 1) go2('slip'); else if (sealife.hush > .3 && b.t > .4 + b.seed) go2('slip');
    b.beat = (b.beat || 0) + dt; const br = Math.sin(b.beat * 1.15 + b.i), h = b.heed, itch = Math.max(0, Math.sin(sealife.t * .31 + b.i * 1.7) * 5 - 4) * (1 - h);
    b.pitch = 0; b.roll = b.side * (.5 - .45 * h); B.body.scale.set(1 + br * .018, 1 + br * .03, 1); B.neck.rotation.set(.12 - .5 * h, b.hy * .4 * h, 0); B.head.rotation.set(.1 - .12 * h, b.hy * .6 * h, -b.roll * .5); ['b1', 'b2', 'b3'].forEach((n, k) => B[n].rotation.set(.05 - h * .1, b.side * (.13 + .05 * Math.sin(b.beat * .21 + b.i)), 0));
    B.armL.rotation.set(0, 0, -.05 + itch * .5 * Math.sin(b.beat * 9)); B.armR.rotation.set(0, 0, .05); for (const [n, s] of [['tailL', 1], ['tailR', -1]]) B[n].rotation.set(0, -s * .12 * (1 + h), 0); seaBlink(b, dt, 1 - smooth(h, .1, .35)); return seaPlace(b);
  }
  if (b.state === 'slip' || b.state === 'haul') {      // over the edge nose first, or up the side in heaves
    const T = b.state === 'slip' ? 1.15 : 4.4, k = clamp(b.t / T, 0, 1), up = b.state === 'haul', q = up ? smooth(k, 0, 1) : k * k, tx = up ? bx : ex, tz = up ? bz : ez, heave = up ? Math.abs(Math.sin(b.t * 4.4)) : Math.sin(k * 3.1), x = b.fx + (tx - b.fx) * q, z = b.fz + (tz - b.fz) * q, dy0 = b.y;
    const floor = Math.max(seaRockTop(r, x, z), -.75) + .2 * S; b.y = up ? Math.max(b.fy + (floor - b.fy) * smooth(k, 0, .3), floor - .5 * (1 - k)) + heave * .05 : floor + heave * .1 - .3 * q; const want = up ? k < .8 ? Math.atan2(bx - ex, bz - ez) : b.lie : out; b.yaw += angleGap(want, b.yaw) * Math.min(1, dt * (up ? 3.4 : 6));
    b.pitch += (clamp((b.y - dy0) / Math.max(dt, .001) * (up ? .5 : .35), -.9, .8) - b.pitch) * Math.min(1, dt * 7); b.x = x; b.z = z; b.roll *= 1 - Math.min(1, dt * 5); b.heed = 1;
    B.neck.rotation.set(-.3 - heave * .2, 0, 0); B.head.rotation.set(-.1, 0, 0); ['b1', 'b2', 'b3'].forEach(n => B[n].rotation.set((up ? .22 : .1) * heave, 0, 0)); B.armL.rotation.set(0, heave * .5, -.2); B.armR.rotation.set(0, -heave * .5, .2); seaBlink(b, dt);
    if (k >= 1) { if (up) go2('sleep'); else { if (b.away < 60) { seaSplash(b.x, b.z, .8); seaPlay('splash', b, 40, .5, 1.1); } b.shyFor = 25 + 30 * b.seed; b.v = 3; b.y = -.7; go2('swim'); } } return seaPlace(b);
  }
  // In the water. A diver draws up to three of them, who spiral round, hang upside down and come to look, then lose interest for a while.
  const keen = near && !hush && near.dive && seaWhen(80, 0, b.i * .31) < .72 && sealife.beasts.filter(o => o.kind === 'seal' && o !== b && o.near === near && o.i < b.i).length < 3; b.near = keen ? near : null; b.spin = 0; b.whirl = b.whirl || 0;
  if (hush) { seaFlee(b, dt, 5.6); if (b.t > 8) b.shyFor = 20; }
  else if (keen) {
    const act = seaWhen(26, 0, b.i * .23), a = sealife.t * (.75 + b.seed * .25) * b.side + b.i * 2.1, look = act > .62 && act < .86;
    if (look) { const f = near.a.heading + b.side * .5; seaGo.set(near.x + Math.sin(f) * 2, near.y + .15 + Math.sin(b.t) * .2, near.z + Math.cos(f) * 2); const d = seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)); b.wantV = clamp(d * 1.3 - .3, 0, 3.4); if (d < 1.1) seaGo.set(near.x, near.y, near.z); }
    else { const R = 2.5 + .8 * Math.sin(b.t * .4), n = Math.min(near.v * .8, 3); seaGo.set(near.x + Math.sin(a) * R + Math.sin(near.a.heading) * n, near.y + Math.sin(a * .7 + b.i) * 1.7, near.z + Math.cos(a) * R + Math.cos(near.a.heading) * n); b.wantV = clamp(1.6 + near.gap * .32 + near.v * .7, 1.6, 6); b.spin = act < .3 ? Math.PI * .9 * Math.sin(b.t * .8) : 0; }
    seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt); b.whirl += (b.whirling || 0) * dt; if (!look && !(b.whirling) && seaHash(Math.floor(b.t / 5), b.i, 1) > .55) { b.whirling = b.side * 3.4; b.whirl = 0; } if (Math.abs(b.whirl) > 6.28) b.whirl = b.whirling = 0;
  } else {
    if (wants && b.t > 6) { seaGo.set(ex, -.6, ez); const d = Math.hypot(b.x - ex, b.z - ez); b.wantV = d < 6 ? 1.2 : 2.6; if (d < 1.5) go2('haul'); }
    else { b.course.at(sealife.t, b.shift, seaGo); seaGo.y += Math.sin(sealife.t * .22 + b.i) * 2; b.wantV = clamp(seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)) * .35, .8, 4.2); }
    seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt); b.whirl *= 1 - Math.min(1, dt * 2); b.whirling = 0;
  }
  seaPlace(b); seaBeat(b, dt, 1.6, 2.1, .85); seaRegard(b, near, dt, .8); const amp = (.07 + .05 * Math.min(3, b.wantV)) * b.kick + .02;
  B.body.scale.setScalar(1); seaWave(b, ['b1', 'b2', 'b3'], 'y', amp, .7, 1.35, .22); B.body.rotation.y = -Math.sin(b.beat + .7) * amp * .3; B.neck.rotation.set(-b.hp * .35, b.hy * .4 + b.w * .16, 0); B.head.rotation.set(-b.hp * .4, b.hy * .5 + b.w * .12 + Math.sin(b.beat + 1.2) * amp * .2, 0);
  const slow = 1 - smooth(b.v, .4, 1.8); for (const [n, s] of [['L', 1], ['R', -1]]) { B['arm' + n].rotation.set(0, s * (.75 * (1 - slow) + .1 * Math.sin(b.t * 2.6)), s * (-.35 * (1 - slow) + slow * .35 * Math.sin(b.t * 2.6 + s)) - clamp(b.w * .4, -.4, .4)); B['tail' + n].rotation.set(0, Math.sin(b.beat - 2.4) * amp * 1.3 - s * (.1 + .16 * Math.max(0, Math.sin(b.beat * 1 - 2 + s))), 0); }
  seaBlink(b, dt);
}

// ----- Dolphins: six of them, now and then leaping beside the islands -----
function seaMoveDolphin(b, dt) {
  const B = b.body.b, near = seaNearest(b, 34), hush = sealife.hush > .5; b.t = (b.t || 0) + dt; b.course.at(sealife.t, b.shift + 7 / b.course.len, seaGo);
  if (b.fresh) { b.fresh = false; b.course.at(sealife.t, b.shift, seaP2); Object.assign(b, { x: seaP2.x, y: seaP2.y, z: seaP2.z, yaw: Math.atan2(seaGo.x - seaP2.x, seaGo.z - seaP2.z), v: b.course.speed, w: 0, wp: 0, pitch: 0, roll: 0, state: 'swim', whirl: 0 }); }
  const beat = seaWhen(13, -b.i * .55 - (b.i % 2) * .2), isle = VALE.isles.some(([x, z, r]) => Math.hypot(b.x - x, b.z - z) < r + 42), turnNow = beat < b.last; b.last = beat;
  if (b.state === 'air') {                             // a true arc: up, over, and in head first
    b.vy -= 9.8 * dt; b.y += b.vy * dt; b.x += Math.sin(b.yaw) * b.vx * dt; b.z += Math.cos(b.yaw) * b.vx * dt; const p = Math.atan2(b.vy, b.vx); b.wp = (p - b.pitch) / Math.max(dt, .001); b.pitch = p; b.wp = clamp(b.wp, -2.4, 2.4); b.whirl += b.twist * dt;
    if (b.y < -.35 && b.vy < 0) { b.state = 'swim'; b.v = 7.5; b.wp = -1; if (b.away < 170) { seaSplash(b.x, b.z, 1.5); seaPlay('bigsplash', { x: b.x, y: 0, z: b.z }, 90, .16, 1.5 + .2 * b.seed); } }
  } else if (b.state === 'rise') {
    b.v += (8.2 - b.v) * Math.min(1, dt * 4); const want = b.y < -1.6 || b.t < .35 ? .8 : .72; b.pitch += (want - b.pitch) * Math.min(1, dt * 6); b.y += Math.sin(b.pitch) * b.v * dt; b.x += Math.sin(b.yaw) * Math.cos(b.pitch) * b.v * dt; b.z += Math.cos(b.yaw) * Math.cos(b.pitch) * b.v * dt; b.whirl = 0; b.wantV = 8;
    if (b.y > -.1) { b.state = 'air'; b.vy = 5.2 + b.seed * 1.6; b.vx = 5.4; b.twist = seaHash(Math.floor(sealife.t / 13), b.i, 3) > .7 ? 5.4 * (b.i & 1 ? 1 : -1) : 0; if (b.away < 170) seaSplash(b.x, b.z, .9); }
  } else {
    const keen = near && near.dive && !hush && seaWhen(110, 0, .2) < .7; b.whirl += -Math.sin(b.whirl) * dt * 2; if (Math.abs(b.whirl) > 6.28) b.whirl %= 6.28;
    if (hush) seaFlee(b, dt, 9);
    else {
      if (keen) { const s = (b.i - 2.5) * 1.25, h = near.a.heading, on = near.v > .9 ? 1.5 + near.v * .9 + (b.i % 3) : 0, a = sealife.t * .8 + b.i * 1.05; if (on) seaGo.set(near.x + Math.sin(h) * on + Math.cos(h) * s, near.y - .3 + (b.i % 2) * .9, near.z + Math.cos(h) * on - Math.sin(h) * s); else seaGo.set(near.x + Math.sin(a) * 4.2, near.y - .5 + Math.sin(a * .6 + b.i) * 1.8, near.z + Math.cos(a) * 4.2); }
      else { const s = ((b.i % 3) - 1) * 1.7 + .5 * Math.sin(sealife.t * .2 + b.i * 2); seaGo.x += Math.cos(b.yaw) * s; seaGo.z -= Math.sin(b.yaw) * s; seaGo.y -= (b.i >> 1) * .5; }
      const d = seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)); b.wantV = keen ? clamp(near.v + (d - .8) * .9, .8, 9) : clamp(b.course.speed * d / 7, 2.4, 8.5); seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt);
      if (turnNow && b.y > -5 && (isle || near) && b.v > 1.8 && valeFloor(b.x + Math.sin(b.yaw) * 9, b.z + Math.cos(b.yaw) * 9) < -3.5 && seaHash(Math.floor(sealife.t / 13), b.i, 1) < .72) { b.state = 'rise'; b.t = 0; }
      b.chirp = (b.chirp ?? b.seed * 6) - dt; if (b.chirp < 0) { b.chirp = 3 + Math.random() * 8; seaPlay('quack', b, 38, .1, 3.2 + Math.random(), 4.6, .2); if (Math.random() < .5) setTimeout(() => { if (sealife.hush < .5) seaPlay('quack', b, 38, .07, 4.4, 3.1, .15); }, 160); }
    }
  }
  seaPlace(b); seaBeat(b, dt, 2, 1.15, .5); seaRegard(b, near, dt, .5); const amp = b.state === 'air' ? .05 : (.07 + .018 * Math.min(9, b.wantV)) * b.kick; seaWave(b, ['b1', 'b2', 'b3', 'fluke'], 'x', amp, .62, 1.4, .16); B.body.position.y = b.body.b.body.userData.rest.y - Math.sin(b.beat + .4) * amp * .12; B.body.rotation.x = Math.sin(b.beat + .9) * amp * .35;
  B.head.rotation.set(-b.hp * .4 - b.wp * .12, b.hy * .4 + b.w * .1, 0); for (const [n, s] of [['L', 1], ['R', -1]]) B['arm' + n].rotation.set(-b.wp * .25, s * .12 * Math.sin(b.beat * .5), clamp(-b.w * .4, -.4, .4) + s * .1 * Math.sin(b.beat * .5 + 1)); seaBlink(b, dt);
}

// ----- The mere-steeds -----
// One comes to a swimmer who waits quietly at the surface, and lets itself be ridden. a.ride = 1, 2 says which one somebody sits on (it
// travels in the packet); whoever rides moves it on their own screen, and everybody else sees it under that rider.
const SEAT = V(0, .5, .56), seaUp = V(0, 0, 0), RIDE = { turn: .95, bank: .3, push: .9, dive: .6, clear: 1.1, top: .16, long: 3, pace: 2.4, ease: 3, still: true };
const riderOf = b => { if (mine.ride === b.i + 1) return mine; for (const f of friends) if (f.ride === b.i + 1) return f; return null; };
const steedNear = () => { if (!mine.dive || mine.ride || mine.down > 0 || sealife.hush > .5) return null; for (const b of sealife.steeds) if (b.body.group.visible && !riderOf(b) && Math.hypot(b.x - mine.x, b.y - (mine.base || 0), b.z - mine.z) < 4.6) return b; return null; };
function rideOrLeave() {                               // the greet key or button. True if it was meant for a steed
  if (mine.ride) { const b = sealife.steeds[mine.ride - 1]; mine.ride = 0; if (b) { mine.x = b.x + Math.cos(b.yaw) * 1.9; mine.z = b.z - Math.sin(b.yaw) * 1.9; mine.base = Math.min(0, b.y); b.state = 'wait'; b.t = 0; b.met = mine; } mine.speed = 0; return true; }
  const b = steedNear(); if (!b) return false; mine.ride = b.i + 1; b.v = Math.min(b.v, .5); b.b0 = V(mine.x, mine.base || 0, mine.z); b.mount = 0; note(touching ? 'It goes where you look. Push the stick right out for speed' : 'It goes where you look. Shift: faster. Space: up. C: down'); seaPlay('quack', b, 40, .3, .3, .42, .5); return true;
}
const rideDeed = () => mine.ride ? ['Slip off'] : steedNear() ? ['Climb on its back'] : null;
function seaMoveSteed(b, dt) {
  const B = b.body.b, hush = sealife.hush > .5, rider = riderOf(b); b.t = (b.t || 0) + dt; let near = null;
  b.course.at(sealife.t, 6 / b.course.len, seaGo);
  if (b.fresh) { b.fresh = false; b.course.at(sealife.t, 0, seaP2); Object.assign(b, { x: seaP2.x, y: seaP2.y, z: seaP2.z, yaw: Math.atan2(seaGo.x - seaP2.x, seaGo.z - seaP2.z), v: 1, w: 0, wp: 0, pitch: 0, roll: 0, state: 'roam' }); if (rider && rider !== mine) { b.x = rider.x; b.z = rider.z; b.y = Math.min(-.16, (rider.base || 0) - .2); b.yaw = rider.heading; } }
  if (rider === mine) {
    for (const f of friends) if (f.ride === mine.ride && f.id < (mine.id ?? 1e9) && b.mount < 1.5) { mine.ride = 0; return; }      // both reached for it at once: one of them has it
    const idle = idleHands(), held = (p, q) => !idle && (keys.has(p) || keys.has(q)) ? 1 : 0, ix = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + (idle ? 0 : stick.x), iz = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + (idle ? 0 : stick.y), on = Math.min(1, Math.hypot(ix, iz)), fast = held('ShiftLeft', 'ShiftRight') || Math.hypot(stick.x, stick.y) > .95;
    const wayTo = on > .05 ? Math.atan2(ix, iz) + yaw : b.yaw, tip = pitch - .24, el = b.y > -.6 && pitch < .8 ? 0 : clamp(-(Math.abs(tip) < .1 ? 0 : tip - Math.sign(tip) * .1) * 1.2, -1.2, 1.2); let up = clamp((idle ? 0 : (holds('Space', 'jump') ? 1 : 0) - (holds('KeyC', 'roll') ? 1 : 0)) - Math.sin(el) * iz, -1, 1); if (Math.abs(up) < .1) up = 0; if (deep.air < .28) up = 1;      // it knows when your breath runs short
    const k = Math.cos(clamp(angleGap(wayTo, b.yaw), -1.5, 1.5)), away = 9; b.wantV = on * (fast ? 7.2 : 3.6) * (.45 + .55 * Math.max(0, k)) + Math.abs(up) * (on > .05 ? 0 : .9); if (up || on < .05 || b.y < -.7) b.keep = up ? b.y + up * 6 : b.keep ?? b.y; else b.keep = b.y > -.7 ? -.1 : b.y; b.keep = clamp(b.keep, -26, -.1);
    const f = valeFloor(b.x + Math.sin(b.yaw) * 3.4, b.z + Math.cos(b.yaw) * 3.4); if (f > -1.6) { b.wantV = Math.min(b.wantV, Math.max(0, (-f - .9) * .8) + (Math.abs(angleGap(wayTo, b.yaw)) > 1 ? .8 : 0)); if (f > -.9) b.v *= 1 - Math.min(1, dt * 4); }
    seaSwim(b, b.x + Math.sin(wayTo) * away, b.keep, b.z + Math.cos(wayTo) * away, b.wantV, dt, RIDE); if (Math.abs(up) && on < .05) b.y = clamp(b.y + up * dt * 1.1, b.under + 1, -.16);
    b.mount = Math.min(2, (b.mount || 0) + dt); near = null;
  } else if (rider) {                                  // a friend's: it lies under them wherever their own screen says they are
    const h = rider.heading, x = rider.x - Math.sin(h) * SEAT.z, z = rider.z - Math.cos(h) * SEAT.z, y = Math.min(-.16, (rider.base || 0) - .2), q = Math.min(1, dt * 9), sp = Math.hypot(x - b.x, y - b.y, z - b.z) / Math.max(dt, .001) * q; b.wantV = b.v; b.v += (Math.min(9, sp) - b.v) * Math.min(1, dt * 5); const py = clamp(Math.atan2((y - b.y) * 6, Math.max(b.v, 1)), -.6, .6);
    const w = angleGap(h, b.yaw) * 6; b.w += (clamp(w, -1.2, 1.2) - b.w) * Math.min(1, dt * 5); b.yaw += angleGap(h, b.yaw) * Math.min(1, dt * 7); b.pitch += (py - b.pitch) * Math.min(1, dt * 3); b.roll += (-b.w * .28 - b.roll) * Math.min(1, dt * 3); b.x += (x - b.x) * q; b.y += (y - b.y) * q; b.z += (z - b.z) * q; b.mount = 2;
  } else if (hush) { seaFlee(b, dt, 6.5); b.state = 'roam'; }
  else {
    // Who waits quietly at the surface? It comes slowly, stops before them, and bows its head.
    for (const f of sealife.folk) { if (!f.dive || f.a.ride || f.y < -2.6) continue; const d = Math.hypot(f.x - b.x, f.z - b.z); if (d < (b.state === 'roam' ? 70 : 90) && (f.still > 5 || b.met === f.a && d < 16 && f.v < 2.6) && !(sealife.steeds.some(o => o !== b && o.met === f.a && o.state !== 'roam'))) { near = f; near.gap = d; break; } }
    if (near) { b.met = near.a; b.patience = 14; } else if (b.state !== 'roam' && (b.patience -= dt) < 0) { b.state = 'roam'; b.met = null; }
    if (near) { const a = Math.atan2(b.x - near.x, b.z - near.z), g = near.gap; b.state = g < 4.4 ? 'wait' : 'come'; const stop = 2.9; seaGo.set(near.x + Math.sin(a) * stop, -.16, near.z + Math.cos(a) * stop); b.wantV = clamp((g - stop) * .5, 0, 4.4); if (g < stop + 1.2) { seaGo.set(near.x, -.16, near.z); b.v *= 1 - Math.min(1, dt * 2); if (g < 2.4) { b.x += Math.sin(a) * dt * .8; b.z += Math.cos(a) * dt * .8; } } }
    else if (b.state !== 'roam') { b.wantV = .15; seaGo.set(b.x + Math.sin(b.yaw) * 5, -.16, b.z + Math.cos(b.yaw) * 5); }
    else b.wantV = clamp(b.course.speed * seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)) / 6, .4, 4.5);
    seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt); near ||= seaNearest(b, 18);
  }
  const top = smooth(b.y, -1, -.25), g = b.body.group; seaPlace(b); g.position.y += top * (.05 * Math.sin(sealife.t * 1.25 + b.i * 2) + .015 * b.v * Math.sin(b.beat || 0)); g.rotation.x += top * .035 * Math.sin(sealife.t * .95 + 1); g.rotation.z += top * .03 * Math.sin(sealife.t * .8 + b.i);
  seaBeat(b, dt, .9, .62, .4); const c = b.beat, deep2 = 1 - top, go2 = smooth(b.v, .2, 4), bow = b.state === 'wait' && !rider ? 1 : 0; b.bow = (b.bow || 0) + (bow - (b.bow || 0)) * Math.min(1, dt * 1.5); seaRegard(b, rider ? null : near, dt, 1.1); const k = .35 + .65 * b.kick * (.4 + .6 * go2);
  // All four oars: the front pair beat like slow wings, the hind pair follow and steer.
  for (const [n, s] of [['L', 1], ['R', -1]]) { const st = Math.sin(c), sw = Math.cos(c); B['arm' + n].rotation.set(sw * .42 * k, s * st * .4 * k, s * (st * .62 * k + .06) - b.w * .22); B['hand' + n].rotation.set(sw * .25 * k, 0, s * Math.sin(c - 1) * .5 * k); B['leg' + n].rotation.set(Math.cos(c - 1.8) * .3 * k, s * Math.sin(c - 1.8) * .3 * k - b.w * .4, s * Math.sin(c - 1.4) * .4 * k); }
  const lean = .12 * go2 + .34 * deep2 + .5 * b.bow, sway = Math.sin(c * .5) * .04; B.n1.rotation.set(lean + b.pitch * -.15, b.hy * .22 + b.w * .16 + sway, 0); B.n2.rotation.set(lean * .7 + .05 * Math.sin(c - .6) * k, b.hy * .26 + b.w * .16, 0); B.n3.rotation.set(-.1 * go2 + .1 * deep2 + .06 * Math.sin(c - 1.2) * k, b.hy * .3 + b.w * .12, 0); B.head.rotation.set(-lean * 1.35 + .1 * b.bow - b.hp * .4 - .1 * go2 + .15 * deep2 * 0, b.hy * .28, Math.sin(sealife.t * .4 + b.i) * .06 + b.bow * .16 * Math.sin(sealife.t * .7));
  seaWave(b, ['b1', 'b2', 'b3'], 'y', .1 + .05 * go2, .7, 1.25, .25); seaBlink(b, dt);
  if (top > .3 && b.v > 2.4 && Math.random() < dt * b.v * 1.2) seaSplash(b.x + Math.sin(b.yaw) * 1.3, b.z + Math.cos(b.yaw) * 1.3, .5);
  if (rider) { g.updateMatrixWorld(true); if (rider === mine) { const m = smooth(b.mount, 0, .7); seaP2.copy(SEAT); g.localToWorld(seaP2); mine.x = seaP2.x; mine.z = seaP2.z; mine.base = Math.min(0, b.y + .2); mine.y = mine.vy = mine.speed = 0; mine.heading = heading = b.yaw; mine.dive = true; mine.kx = mine.kz = 0; mine.dv?.set(0, 0, 0); if (m < 1 && b.b0) { mine.x += (b.b0.x - mine.x) * (1 - m); mine.z += (b.b0.z - mine.z) * (1 - m); } } seaSit(rider, b, dt); }
}
// The rider sits before the hump of the shell, legs either side of the neck, hands in the mane.
function seaSit(a, b, dt) {
  const u = a.model.userData, g = b.body.group, m = a === mine ? smooth(b.mount || 0, 0, .8) : 1, go2 = smooth(b.v, 2, 7), hold = Math.sin(b.beat) * .04; if (!u.hips) return;
  u.hips.position.set(0, .945, 0); u.hips.rotation.set(-.05, 0, 0); u.torso.rotation.set(.1 + .24 * go2 + hold, b.w * -.1, 0); u.head.rotation.set(-.08 - .2 * go2 - hold, b.w * .25, 0);
  u.arms.forEach((arm, i) => { const s = i ? 1 : -1; arm.shoulder.quaternion.identity(); arm.elbow.quaternion.identity(); reach(arm, s, V(s * .13, .22, .44), 1, .8); grip(arm, s, null, .7); }); u.legs.forEach((leg, i) => solveLeg(u.hips, leg, [(i ? 1 : -1) * .36, .5, .42, .3]));
  if (u.cape) { const f = Math.sin(sealife.t * 3 + b.i) * .06; u.cape[0].rotation.set(.18 + go2 * .5 + f, 0, 0); u.cape[1].rotation.set(.1 - f, 0, 0); } if (a.drawn && a !== mine) a.drawn = false;
  seaUp.copy(SEAT); g.localToWorld(seaUp); a.group.rotation.copy(g.rotation); a.group.rotation.order = 'YXZ'; seaP2.set(0, .945, 0).applyEuler(a.group.rotation); a.group.position.set(seaUp.x - seaP2.x, seaUp.y - seaP2.y - (1 - m) * .8, seaUp.z - seaP2.z);
}

// ----- Turtles, rays, octopuses, pike -----
function seaMoveTurtle(b, dt) {
  const B = b.body.b, near = seaNearest(b, 9); b.course.at(sealife.t, b.shift + 3 / b.course.len, seaGo); if (b.fresh) { b.fresh = false; b.course.at(sealife.t, b.shift, seaP2); Object.assign(b, { x: seaP2.x, y: seaP2.y, z: seaP2.z, yaw: Math.atan2(seaGo.x - seaP2.x, seaGo.z - seaP2.z), v: .6, w: 0, wp: 0, pitch: 0, roll: 0 }); }
  if (seaWhen(170, 0, b.seed) < .12) seaGo.y = -.2;    // up for a breath
  const rush = near && near.v > 2 && near.gap < 4; b.wantV = rush ? 2.2 : clamp(b.course.speed * seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)) / 3, .35, 1.7); if (sealife.hush > .5) seaFlee(b, dt, 3); else seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt);
  seaPlace(b); seaBeat(b, dt, 1.1, 1.1, .75); seaRegard(b, near, dt, .9); const c = b.beat, k = .25 + .75 * b.kick; b.body.group.position.y += Math.sin(c + 2) * .04 * k;
  for (const [n, s] of [['L', 1], ['R', -1]]) { B['arm' + n].rotation.set(Math.cos(c) * .5 * k, s * (.25 + Math.sin(c + .8) * .3 * k), s * (Math.sin(c) * .75 * k - .05)); B['hand' + n].rotation.set(Math.cos(c - .7) * .35 * k, 0, s * Math.sin(c - 1) * .55 * k); B['leg' + n].rotation.set(0, s * .15 * Math.sin(c * .5) - b.w * .5, s * .15 * Math.sin(c * .5 + 1)); } B.head.rotation.set(-b.hp * .6 - .1 * Math.sin(c), b.hy * .8, 0);
}
function seaMoveRay(b, dt) {
  const B = b.body.b, near = seaNearest(b, 12); b.course.at(sealife.t, b.shift + 4 / b.course.len, seaGo); if (b.fresh) { b.fresh = false; b.course.at(sealife.t, b.shift, seaP2); Object.assign(b, { x: seaP2.x, y: seaP2.y, z: seaP2.z, yaw: Math.atan2(seaGo.x - seaP2.x, seaGo.z - seaP2.z), v: 1, w: 0, wp: 0, pitch: 0, roll: 0 }); }
  b.wantV = clamp(b.course.speed * seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)) / 4 + (near && near.gap < 3 ? 1.5 : 0), .6, 3.6); if (sealife.hush > .5) seaFlee(b, dt, 4.5); else seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt);
  seaPlace(b); seaBeat(b, dt, 1, .95, .7); const c = b.beat, k = (.2 + .8 * b.kick) * (.75 + .1 * b.wantV); b.body.group.position.y -= Math.sin(c) * .07 * k; for (const [n, s] of [['L', 1], ['R', -1]]) { B['w' + n].rotation.set(Math.cos(c) * .1 * k, 0, s * (Math.sin(c) * .5 * k + .08) + b.w * -.1); B['t' + n].rotation.set(Math.cos(c - .8) * .16 * k, 0, s * Math.sin(c - .95) * .8 * k); } seaWave(b, ['t1', 't2'], 'y', .08, .8, 1.3, .3); B.t1.rotation.x += Math.sin(c - 1.6) * .08;
}
const seaInk = [0xb4512c, 0x9a6a3c, 0xd8cdb8, 0x5e6a44, 0x7a3a5a].map(h => new THREE.Color(h).multiplyScalar(1.5)), seaHue = new THREE.Color();
function seaMoveOctopus(b, dt) {
  // It creeps over the bottom between three stones, changing colour as it goes. Come too close and it turns white, then jets off backwards.
  const B = b.body.b, near = seaNearest(b, 14), leg = Math.floor(sealife.t / 26 + b.seed * 9), k = seaWhen(26, b.seed * 9 * 26), to = b.spots[leg % 3], from = b.spots[(leg + 2) % 3], w = smooth(k, .1, .75); b.t = (b.t || 0) + dt;
  const hx = from[0] + (to[0] - from[0]) * w, hz = from[1] + (to[1] - from[1]) * w; if (b.fresh) { b.fresh = false; b.x = hx; b.z = hz; b.y = valeFloor(hx, hz) + .12; b.state = 'creep'; b.jet = 0; b.yaw = Math.atan2(to[0] - from[0], to[1] - from[1]); b.pitch = b.roll = b.w = b.wp = 0; b.hue = 0; }
  if (b.state !== 'jet' && (near && near.gap < (near.v > 1.6 ? 4.2 : 1.7) || sealife.hush > .5 && b.t > 5)) { b.state = 'jet'; b.t = 0; const a = near ? Math.atan2(b.x - near.x, b.z - near.z) : b.seed * 6.3; b.go = a; b.from2 = b.y; burst(V(b.x, b.y + .2, b.z), 0x120c14, 16, 1.1); seaPlay('stroke2', b, 14, .2, .7); }
  const c = sealife.t; if (b.state === 'jet') {        // arms trail behind in one bundle; each squeeze of the bag throws it on
    const squeeze = Math.max(0, Math.sin(b.t * 5.4)) ** 2, f = valeFloor(b.x, b.z); b.v += ((b.t < 2.4 ? 1.4 + squeeze * 4.2 : .3) - b.v) * Math.min(1, dt * 7); b.yaw += angleGap(b.go + Math.PI, b.yaw) * Math.min(1, dt * 7); b.x += Math.sin(b.go) * b.v * dt; b.z += Math.cos(b.go) * b.v * dt; const want = b.t < 1.8 ? Math.min(-.8, f + 1.9) : f + .12; b.y += (want - b.y) * Math.min(1, dt * (b.t < 1.8 ? 1.6 : 1.4)); b.jet += (1 - b.jet) * Math.min(1, dt * 8); b.pitch += (-.3 - b.pitch) * Math.min(1, dt * 5);
    if (b.t > 3.2 && b.y < f + .25) { b.state = 'creep'; b.t = 0; b.hide = 6; } B.bag.scale.setScalar(1 - squeeze * .16); seaHue.setRGB(1.5, 1.45, 1.35);
  } else {
    b.hide = Math.max(0, (b.hide || 0) - dt); const dx = hx - b.x, dz = hz - b.z, d = Math.hypot(dx, dz), sp = b.hide ? 0 : clamp(d * .8, 0, .55); b.v += (sp - b.v) * Math.min(1, dt * 3); if (d > .1) { b.yaw += angleGap(Math.atan2(dx, dz), b.yaw) * Math.min(1, dt * 1.6); b.x += dx / d * b.v * dt; b.z += dz / d * b.v * dt; } const f = valeFloor(b.x, b.z), e = .3; b.y += (f + .1 + .02 * Math.sin(c * 2) - b.y) * Math.min(1, dt * 5); b.jet *= 1 - Math.min(1, dt * 3);
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); b.pitch += (Math.atan2(valeFloor(b.x + fx * e, b.z + fz * e) - f, e) * .8 - b.pitch) * Math.min(1, dt * 4); b.roll = Math.atan2(valeFloor(b.x + fz * e, b.z - fx * e) - f, e) * .7; B.bag.scale.setScalar(1 + .05 * Math.sin(c * 1.5 + b.seed)); seaHue.copy(seaInk[(leg + (near && near.gap < 6 ? 2 : 0)) % 5]).lerp(seaInk[(leg + 1) % 5], .5 + .5 * Math.sin(c * .7 + b.seed * 9));
  }
  b.mat.color.lerp(seaHue, Math.min(1, dt * 2.6)); seaPlace(b); B.bag.rotation.set(b.jet * -.5 + Math.sin(c * .8) * .05, 0, Math.sin(c * .5) * .08);
  for (let i = 0; i < OCTO_ARMS; i++) { const a = (i + .5) / OCTO_ARMS * 6.283, sx = Math.sin(a), cz = Math.cos(a), step = Math.sin(c * 2.4 * (.3 + b.v * 1.8) + i * 2.4); for (let j = 0; j < OCTO_JOINTS; j++) { const q = B[`a${i}${j}`].rotation, curl = Math.sin(c * .9 + i * 1.7 - j * .8), lift = (j === 0 ? -.34 + step * .2 * (.3 + b.v) : j === 3 ? -.75 - curl * .5 : j === 1 ? .42 + curl * .16 : .1 + curl * .3) * (1 - b.jet), side = (Math.sin(c * .55 + i * 2.1 - j * .6) * (.22 + j * .2) + (i & 1 ? .16 : -.16) * j) * (1 - b.jet);
    // turned about the level line across the arm (lift) and about the upright (side); in a jet all eight fold forward together
    const fold = b.jet * (j === 0 ? 1 : .05), ax = cz * lift, az = -sx * lift; q.set(ax * 1, side + fold * angleGap(0, a) * .82, az * 1); } }
}
function seaMovePike(b, dt) {                          // hangs beside its shoal like a branch, and every so often goes through it
  const S = b.prey, B = b.body.b, k = seaWhen(48, b.seed * 48), near = seaNearest(b, 5), dash = k > .86 && k < .95, a = b.seed * 6.3 + sealife.t * .05; const R = S.long * .5 + 3.5; seaGo.set(S.x + Math.sin(a) * R, S.y - .6, S.z + Math.cos(a) * R);
  if (b.fresh) { b.fresh = false; Object.assign(b, { x: seaGo.x, y: seaGo.y, z: seaGo.z, yaw: a + 2, v: .5, w: 0, wp: 0, pitch: 0, roll: 0, done: true }); }
  if (dash) { const T = S.trail[Math.min(S.trail.length - 1, 10)]; if (!b.struck) seaGo.set(T.x, T.y, T.z); else seaGo.set(b.x + Math.sin(b.yaw) * 6, b.y, b.z + Math.cos(b.yaw) * 6); if (Math.hypot(T.x - b.x, T.z - b.z) < 3.4 && !b.struck) { b.struck = true; S.burst = 1; if (b.away < 30) seaPlay('stroke2', b, 24, .3, 1.7); } b.wantV = 7.5; } else { b.struck = false; const d = seaGo.distanceTo(seaP2.set(b.x, b.y, b.z)); b.wantV = near && near.gap < 3 ? 4 : clamp(d * .45, .15, 3); }
  if (sealife.hush > .5) seaFlee(b, dt, 6); else seaSwim(b, seaGo.x, seaGo.y, seaGo.z, b.wantV, dt); seaPlace(b); seaBeat(b, dt, 1.4, 1.9, .8); const amp = .035 + .03 * Math.min(6, b.wantV) * b.kick; seaWave(b, ['b1', 'b2', 'b3'], 'y', amp, .8, 1.4, .25); B.head.rotation.y = b.w * .1 - Math.sin(b.beat + .9) * amp * .3; B.body.rotation.y = Math.sin(b.beat + .6) * amp * .25;
}

// ----- Small things: jellyfish, seahorses, crabs, starfish -----
const SEA_SMALL = [
  { name: 'jelly', n: 34, spots: [[-762, -13, -44, 14], [-806, -15, -20, 13], [-700, -14, -70, 14]], reach: 48, look: { transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, glow: .22 } },
  { name: 'seahorse', n: 16, spots: [[-629, 0, -44, 4], [-643, 0, 8, 4], [-738, 0, 40, 4], [-757, 0, -112, 4]], floor: .9, reach: 24 }, { name: 'crab', n: 18, spots: [[-638, 0, -20, 12], [-745, 0, 52, 10], [-680, 0, 44, 12]], floor: .05, reach: 28 }, { name: 'starfish', n: 44, spots: [[-632, 0, -40, 10], [-646, 0, 10, 10], [-738, 0, 42, 10], [-757, 0, -108, 10], [-664, 0, 38, 9], [-651, 0, -94, 9]], floor: .02, reach: 32 }
];
function seaSmallSpec(name) {
  const ink = [18, 15, 16], n3 = p => seaNoise(p.x * 30, p.y * 30, p.z * 30), parts = [], T = {}, flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2), c = { jelly: [0xe8b8c8, 0xb8607a], seahorse: [0xe0a040, 0x8a4a24], crab: [0xc85a30, 0x7a2c1c], starfish: [0xd8683a, 0xf0c070] }[name].map(seaHex);
  if (name === 'jelly') { parts.push({ name: 'bell', rings: [[.2, .01, .01], [.19, .1, .1], [.13, .19, .19], [.03, .25, .25], [-.05, .24, .24], [-.02, .17, .17], [.06, .1, .1]], around: 14, along: 12, tile: [48, 32], at: flat, bone: 'x', paint: (p, u, v) => v > .66 ? seaMul(c[1], .9) : Math.abs(Math.sin(u * 6.283 * 4)) < .22 ? c[1] : seaMix([250, 240, 245], c[0], v * 1.6) });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = i % 3 ? .2 : .06, l = i % 3 ? .55 + .3 * seaHash(i, 1, 1) : .75; parts.push({ name: 'thread', curve: new THREE.QuadraticBezierCurve3(V(Math.sin(a) * r, -.02, Math.cos(a) * r), V(Math.sin(a) * r * 1.1, -.4 * l, Math.cos(a) * r * 1.1), V(Math.sin(a + .5) * r * .9, -l, Math.cos(a + .5) * r * .9)), rings: [[0, .006 + (i % 3 ? 0 : .014), .006], [.5, .005 + (i % 3 ? 0 : .02), .004], [1, .001, .001]], around: 3, along: 6, tile: T.a ||= [2, 8], bone: 'x', paint: () => c[0] }); } }
  if (name === 'seahorse') { const curve = new THREE.CatmullRomCurve3([[0, .11, .055], [0, .115, .0], [0, .06, -.012], [0, -.01, .02], [0, -.08, .005], [0, -.13, .0], [0, -.155, .025], [0, -.14, .045], [0, -.125, .035]].map(q => V(...q))); parts.push({ name: 'horse', curve, rings: [[0, .006, .006], [.1, .008, .01], [.18, .019, .024], [.28, .014, .016], [.42, .028, .034], [.56, .02, .022], [.72, .01, .01], [1, .003, .003]], around: 8, along: 30, tile: [24, 56], bone: 'x', paint: (p, u, v) => v > .13 && v < .19 && Math.abs(Math.abs(Math.sin(u * 6.283 + 1.57)) - 1) < .25 ? ink : Math.sin(v * 95) > .35 ? c[1] : seaMix(c[0], [250, 230, 180], Math.max(0, n3(p) - .4)) }, seaUpright(-.02, 0, [[0, .022, .002, .0], [.02, .02, .001, -.004]], () => [250, 225, 160], 'x', { tile: [4, 4], along: 1, around: 4 })); }
  if (name === 'crab') { parts.push({ name: 'back', rings: [[.07, .03, .01], [.055, .085, .028], [0, .1, .04], [-.05, .07, .03], [-.07, .02, .01]], around: 12, along: 8, tile: [32, 20], bone: 'x', paint: p => p.y < -.01 ? [225, 200, 160] : Math.hypot(Math.abs(p.x) - .045, p.z + .01) < .014 ? c[1] : seaStep(c[1], c[0], n3(p) * 1.4) });
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const z = .035 - i * .032; parts.push({ name: 'leg', curve: new THREE.QuadraticBezierCurve3(V(s * .08, 0, z), V(s * .15, .06, z * 1.6), V(s * .19, -.045, z * 2.2)), rings: [[0, .009, .009], [.5, .008, .008], [1, .002, .002]], around: 4, along: 5, tile: T.l ||= [4, 8], bone: 'x', paint: (p, u, v) => v > .6 ? c[1] : c[0] }); }
      parts.push({ name: 'claw', curve: new THREE.QuadraticBezierCurve3(V(s * .07, .0, .05), V(s * .15, .01, .1), V(s * .05, .015, .15)), rings: [[0, .01, .01], [.4, .013, .012], [.6, .03, .02], [.8, .026, .016], [1, .003, .003]], around: 6, along: 7, tile: T.c ||= [8, 12], bone: 'x', paint: (p, u, v) => v > .86 ? ink : seaMix(c[0], [240, 180, 120], v * .4) }, { name: 'eye', rings: [[-.012, .003, .003], [0, .011, .011], [.012, .003, .003]], around: 5, along: 3, tile: T.e ||= [2, 2], bone: 'x', at: new THREE.Matrix4().makeTranslation(s * .03, .03, .058), paint: () => ink }); } }
  if (name === 'starfish') parts.push({ name: 'star', rings: [[-.012, .15, .15], [.004, .15, .15], [.02, .1, .1], [.034, .02, .02]], around: 30, along: 3, tile: [60, 12], at: flat, bone: 'x', warp: (p, u) => { const k = .3 + .7 * (Math.abs(Math.cos(u * Math.PI * 5)) ** 1.6); p.x *= k; p.y *= k; }, paint: (p, u, v) => Math.sin(u * 188) > .4 && Math.sin(v * 40) > 0 ? c[1] : Math.abs(Math.cos(u * Math.PI * 5)) > .985 ? c[1] : seaMul(c[0], .8 + .3 * n3(p)) });
  return { name, size: name === 'jelly' || name === 'starfish' ? [64, 48] : [48, 64], reach: 1, parts };
}
const seaM = new THREE.Matrix4(), seaQ = new THREE.Quaternion(), seaE = new THREE.Euler(), seaN2 = V(0, 0, 0), seaQ2 = new THREE.Quaternion();
function seaMakeSmall(k, kind) {
  const mat = seaStuff({ map: kind.map, grain: 0, ...(k.look || {}) }), groups = k.spots.map(lakeP).map((s, g) => {
    const n = Math.ceil(k.n / k.spots.length), m = new THREE.InstancedMesh(kind.geo, mat, n), each = []; m.visible = false; m.castShadow = false; for (let i = 0; i < n; i++) { let x, z, f; for (let j = 0; j < 9; j++) { const a = seaHash(i, g, 1 + j * 8) * 6.283, r = Math.sqrt(seaHash(i, g, 2 + j * 8)) * s[3]; x = s[0] + Math.sin(a) * r; z = s[2] + Math.cos(a) * r; f = valeFloor(x, z); if (deepGap(x, f + .8, z) > .4) break; } each.push({ x, y: k.floor === undefined ? s[1] + (seaHash(i, g, 3) - .5) * 10 : f + k.floor, z, a: seaHash(i, g, 4) * 6.283, s: k.name === 'jelly' ? .7 + seaHash(i, g, 5) * 1.9 : k.name === 'starfish' ? .7 + seaHash(i, g, 5) : k.name === 'seahorse' ? 1 + seaHash(i, g, 5) * .7 : 1 + seaHash(i, g, 5) * .8, q: seaHash(i, g, 6), run: 0 }); }
    m.boundingSphere = new THREE.Sphere(V(s[0], each.reduce((q, e) => q + e.y, 0) / n, s[2]), s[3] + 9); if (k.name !== 'jelly') for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color().setHSL(.0, 0, .7 + .3 * seaHash(i, g, 7))); sealife.root.add(m); return { k, m, each, laid: false }; }); sealife.small.push(...groups);
}
function seaSlope(x, z) { const e = .2; return seaN2.set(valeFloor(x - e, z) - valeFloor(x + e, z), 2 * e, valeFloor(x, z - e) - valeFloor(x, z + e)).normalize(); }
function seaMoveSmall(g, dt, eye, under) {
  const c = g.m.boundingSphere.center, d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z) - g.m.boundingSphere.radius; g.m.visible = under && d < g.k.reach; if (!g.m.visible || g.k.name === 'starfish' && g.laid) return; g.laid = true; const t = sealife.t, name = g.k.name;
  g.each.forEach((e, i) => {
    let x = e.x, y = e.y, z = e.z, sx = e.s, sy = e.s;
    if (name === 'jelly') { const p = t * (1.3 / Math.sqrt(e.s)) + e.q * 40, sq = Math.sin(p); sx *= 1 + .16 * sq; sy *= 1 - .2 * sq; y += 1.6 * Math.sin(t * .05 + e.a) + .16 * e.s * Math.sin(p - 1.9); x += 2.5 * Math.sin(t * .03 + e.q * 9); z += 2.5 * Math.cos(t * .026 + e.a); for (const f of sealife.folk) { const q = Math.hypot(f.x - x, f.y - y, f.z - z); if (q < 1.6) { x += (x - f.x) / (q + .1) * (1.6 - q); z += (z - f.z) / (q + .1) * (1.6 - q); } } seaE.set(.22 * Math.sin(t * .21 + e.a), e.a + t * .04, .22 * Math.cos(t * .17 + e.q * 9)); seaQ.setFromEuler(seaE); }
    else if (name === 'seahorse') { y += .12 * Math.sin(t * .6 + e.a); x += .25 * Math.sin(t * .13 + e.q * 20); z += .25 * Math.cos(t * .11 + e.a); seaE.set(.12 * Math.sin(t * .9 + e.q * 9), e.a + Math.sin(t * .2 + e.a) * .9, .08 * Math.sin(t * 1.1 + e.a)); seaQ.setFromEuler(seaE); }
    else { if (name === 'crab') { let scared = 0; for (const f of sealife.folk) if (Math.hypot(f.x - x, f.y - y, f.z - z) < 4) scared = 1; e.run += dt * (scared || sealife.hush > .5 ? 2.2 : seaWhen(17, 0, e.q) < .3 ? .55 : 0); const r = Math.sin(e.run * .5) * 2.2; x += Math.cos(e.a) * r; z -= Math.sin(e.a) * r; y = valeFloor(x, z) + .055 * e.s + .008 * Math.abs(Math.sin(e.run * 16)); } seaQ.setFromUnitVectors(UP, seaSlope(x, z)); seaQ.multiply(seaQ2.setFromAxisAngle(UP, e.a + (name === 'crab' ? .1 * Math.sin(e.run * 16) : 0))); }
    seaS.set(sx, sy, sx); g.m.setMatrixAt(i, seaM.compose(seaP2.set(x, y, z), seaQ, seaS));
  }); g.m.instanceMatrix.needsUpdate = true;
}

// ----- Voices: slowed and hurried copies of sounds the game already has -----
function seaPlay(name, at, reach, volume, rate, to = null, secs = 1, from = 0) {
  if (!sound.on || !sound.ctx || menu) return; const d = Math.hypot(at.x - camera.position.x, at.y - camera.position.y, at.z - camera.position.z), k = Math.max(0, 1 - d / reach) ** 2 * volume * (seaUnder() === at.y < -.2 ? 1 : .3); if (k < .01) return;
  const s = play(name, k, rate, false, from); if (!s) return; const now = sound.ctx.currentTime, g = s.gain.gain, full = g.value; if (to) s.source.playbackRate.linearRampToValueAtTime(to, now + secs);
  if (secs > 1) { g.setValueAtTime(.0001, now); g.linearRampToValueAtTime(full, now + secs * .2); g.setValueAtTime(full, now + secs * .6); g.linearRampToValueAtTime(.0001, now + secs); s.source.stop(now + secs + .1); }      // long notes swell and die away
}
const seaSplash = (x, z, k) => { for (let i = 0; i < 3; i++) burst(seaP2.set(x + (Math.random() - .5) * k * .5, .1, z + (Math.random() - .5) * k * .5), 0xdff0f2, Math.round(6 * k), 1.6 + k * 1.8); };
// The whales' song: a slot every eleven seconds of the shared clock; which notes it holds is fixed, so friends hear one song.
function seaSing() {
  const slot = Math.floor(sealife.t / 11); if (slot === sealife.slot) return; const first = sealife.slot === undefined; sealife.slot = slot; if (first || sealife.hush > .2) return;
  const who = sealife.beasts.filter(b => b.kind === 'whale'), h = seaHash(slot, 3, 1), b = who[Math.floor(h * 2.99)]; if (!b || seaHash(slot, 8, 2) < .3) return;
  // A clean falling tone (a duck, five times slower) is the voice; the tail of a struck blade, slower still, rings along with it like glass.
  const low = b.calf ? .36 : b.old ? .12 : .19, tone = Math.floor(seaHash(slot, 5, 5) * 4), steps = [1, 1.19, 1.5, 1.33]; b.beat += .3;
  seaPlay('quack', b, 130, .5, low * steps[tone], low * steps[(tone + 2) % 4], 6.5); if (h > .4) seaPlay('ring', b, 130, .22, low * steps[tone] * 1.1, low * steps[tone] * 1.02, 4, .52);
}

// ----- Building, and each frame -----
function* seaBuild() {
  const L = sealife, stuff = {}; L.root.visible = true;
  for (const k of SHOALS) { const kind = yield* seaGrow(seaFishSpec(k)); const s = seaMakeShoal(k, kind); s.fresh = true; yield; }
  const whale = yield* seaGrow(seaWhaleSpec(false)), old = yield* seaGrow(seaWhaleSpec(true)), ways = seaWhaleWays(), wk = { turn: .16, bank: 1.1, push: .35, dive: .4, clear: 5.5, top: 5, long: 14, pace: 2, ease: 1 };
  const skin = seaStuff({ map: whale.map, grain: .1, rough: .22 }), oldSkin = seaStuff({ map: old.map, grain: .1, rough: .3 }), young = seaStuff({ map: whale.map, color: 0xf0f6ff, grain: .1, rough: .22 }); let mother = null;
  for (const w of SEA_WHALES) { const b = seaBeast(w.old ? old : whale, 'whale', w.old ? oldSkin : w.calf ? young : skin, { ...w, course: ways[w.way], reach: 125, mother, move: seaMoveWhale, kin: w.calf ? { ...wk, turn: .5, clear: 2.4, top: 1.6, long: 5, push: .8, dive: .7, ease: 2 } : { ...wk, clear: 5.5 * w.scale } }); if (w.calf) b.body.b.head.scale.setScalar(1.12); else mother ||= b; yield; }
  const seal = yield* seaGrow(seaSealSpec()), coats = [0xffffff, 0xd8b48c, 0xf4ecd8, 0x9aa0a6].map(color => seaStuff({ map: seal.map, color, grain: .016, rough: .2 })), rock = yield* seaGrow(seaRockSpec()), stone = seaStuff({ map: rock.map });
  for (const r of SEAL_ROCKS) { const m = new THREE.Mesh(rock.geo, stone); m.position.set(r.x, 0, r.z); m.rotation.y = r.turn; m.scale.setScalar(r.size); m.scale.y = 1; m.receiveShadow = true; L.root.add(m); (L.rocks ||= []).push(m); }
  const beds = [[-.9, -.5], [1.1, .5], [.1, .9]]; for (let i = 0; i < SEALS; i++) {
    const n = i % 4, r = SEAL_ROCKS[n], j = Math.floor(i / 4), [ix, iz, ir] = VALE.isles[[0, 0, 2, 3][n]], ring = Array.from({ length: 7 }, (_, q) => { const a = q / 7 * 6.283 * (i & 1 ? 1 : -1), d = ir + 9 + 5 * Math.sin(q * 2.4 + i); return [ix + Math.sin(a) * d, -2.4 - 2 * Math.sin(q * 1.7 + i), iz + Math.cos(a) * d]; });
    const pup = i === 6; seaBeast(seal, 'seal', coats[pup ? 2 : [0, 1, 3, 0, 1][i % 5]], { i, rock: r, bed: beds[j], lie: r.turn + 1.2 + j * 1.9, side: i & 1 ? 1 : -1, course: new SeaCourse(ring, 11), shift: i * .37, scale: pup ? .66 : 1 + .16 * seaHash(i, 4, 4), reach: 65, seen: 120, move: seaMoveSeal, kin: { turn: 2.6, bank: .55, push: 2.6, dive: 1.1, clear: .9, top: .28, long: 1.6, pace: 1.6, ease: 5 } }); yield;
  }
  const dolphin = yield* seaGrow(seaDolphinSpec()), dm = seaStuff({ map: dolphin.map, grain: .025, rough: .16 }), pod = seaRoute([[-785, -2.2, 34], [-745, -3, 24], [-725, -2.4, -12], [-712, -3.4, -58], [-718, -2.6, -108], [-755, -4, -118], [-785, -3, -96], [-800, -6, -58], [-850, -4, -52], [-862, -3, -4], [-850, -2.4, 40], [-822, -3, 58], [-800, -2.4, 48]], 10);
  for (let i = 0; i < 6; i++) { seaBeast(dolphin, 'dolphin', dm, { i, course: pod, shift: -(i * 2.6 + (i % 2) * 1.2) / pod.len, scale: i === 5 ? .68 : .95 + .1 * seaHash(i, 9, 9), reach: 70, seen: 260, move: seaMoveDolphin, kin: { turn: 1.7, bank: .5, push: 1.6, dive: .9, clear: 1.4, top: .45, long: 2.4, pace: 3, ease: 4 } }); yield; }
  const steed = yield* seaGrow(seaSteedSpec()), sk = { ...RIDE, turn: .7 }, sways = [[[-730, -.16, 8], [-705, -.5, -20], [-700, -.16, -60], [-722, -4, -84], [-760, -3, -62], [-788, -.4, -44], [-796, -.16, 0], [-775, -.16, 34]], [[-852, -.3, 30], [-862, -.16, 4], [-850, -3, -30], [-810, -5, -70], [-800, -.2, -110], [-830, -.2, -140], [-862, -3, -126], [-900, -.3, -80], [-912, -.2, -20], [-890, -.2, 24]]];
  for (let i = 0; i < 2; i++) { L.steeds.push(seaBeast(steed, 'steed', seaStuff({ map: steed.map, grain: .025, rough: .2, color: i ? 0xe0c8a8 : 0xffffff }), { i, course: seaRoute(sways[i], 5), scale: i ? 1.08 : 1, reach: 80, seen: 260, state: 'roam', move: seaMoveSteed, kin: sk })); yield; }
  const turtle = yield* seaGrow(seaTurtleSpec()), tm = seaStuff({ map: turtle.map, grain: 0 }), tw = [seaRoute([[-636, -4, -52], [-646, -5, -20], [-640, -4, 14], [-662, -6, 42], [-684, -8, 20], [-666, -7, -30]], 5), seaRoute([[-744, -5, 46], [-768, -4, 34], [-790, -6, 20], [-806, -6, 48], [-775, -5, 62]], 7), seaRoute([[-940, -6, -30], [-925, -7, 10], [-900, -5, 40], [-890, -8, 0], [-915, -7, -40]], 6)]; for (let i = 0; i < 8; i++) seaBeast(turtle, 'turtle', tm, { i, course: tw[i % 3], shift: i * .29, scale: [1.15, 1, .8, 1.3, .7, 1.2, .9, 1.4][i], reach: 42, move: seaMoveTurtle, kin: { turn: .8, bank: .6, push: 1, dive: .7, clear: .9, top: .2, long: 1.2, pace: .8, ease: 2.5 } }); yield;
  const ray = yield* seaGrow(seaRaySpec()), rm = seaStuff({ map: ray.map, grain: 0 }), rw = [seaRoute([[-668, -12, -52], [-680, -16, -22], [-672, -12, 12], [-698, -17, 26], [-725, -20, 10], [-705, -20, -40]], 6), seaRoute([[-810, -20, -52], [-840, -26, -40], [-870, -20, -66], [-852, -30, -120], [-805, -24, -110]], 6), seaRoute([[-690, -26, -120], [-730, -30, -150], [-770, -24, -170], [-810, -30, -150], [-760, -34, -110]], 5)]; for (let i = 0; i < 9; i++) seaBeast(ray, 'ray', rm, { i, course: rw[i % 3], shift: i * .23 + (i >> 1) * .02, scale: [1.5, 1.2, 1, 2.1, .8, 2.6, 1.4, 1, 1.8][i], reach: 55, move: seaMoveRay, kin: { turn: .8, bank: .7, push: 1.2, dive: .6, clear: 1.3, top: 1, long: 2, pace: 1.4, ease: 2.5 } }); yield;
  const octo = yield* seaGrow(seaOctopusSpec()); for (let i = 0; i < 4; i++) { const [x, z] = (([x, z]) => [lakeX(x), lakeZ(z)])([[-634, -38], [-646, 14], [-740, 45], [-759, -106]][i]), mat = seaStuff({ map: octo.map, grain: 0 }), spots = [0, 1, 2].map(j => [x + Math.sin(j * 2.1 + i) * 5, z + Math.cos(j * 2.1 + i) * 5]); seaBeast(octo, 'octopus', mat, { i, mat, spots, scale: .9 + .35 * seaHash(i, 5, 1), reach: 36, move: seaMoveOctopus, kin: {} }); yield; }
  const pike = yield* seaGrow(seaPikeSpec()), pm = seaStuff({ map: pike.map, grain: 0 }); [0, 1, 3, 5].forEach((n, i) => seaBeast(pike, 'pike', pm, { i, prey: L.shoals[n], scale: [1, .9, 1.35, 1.6][i], reach: 48, move: seaMovePike, kin: { turn: 2.2, bank: .15, push: 2.4, dive: .7, clear: 1, top: .6, long: 1.8, pace: 1.2, ease: 5 } })); yield;
  for (const k of SEA_SMALL) { seaMakeSmall(k, yield* seaGrow(seaSmallSpec(k.name))); yield; }
  L.built = true;
}
function seaFolk(dt) {                                 // everybody who is in the vale, as the animals feel them
  const L = sealife.folk; L.length = 0; let i = 0;
  for (const a of [mine, ...friends]) { if (!inVale(a) || a.dead) continue; const y = a.dive ? a.base || 0 : (a.base || 0) + 1, f = a.feel || (a.feel = { x: a.x, y, z: a.z, v: 0, still: 0, a }); const v = Math.min(9, Math.hypot(a.x - f.x, y - f.y, a.z - f.z) / Math.max(dt, .001)); f.v += (v - f.v) * Math.min(1, dt * 5); f.x = a.x; f.y = y; f.z = a.z; f.dive = !!a.dive; f.still = f.v < .7 ? f.still + dt : 0; L.push(f); if (a.dive && i < 5) seaWho.value[i++].set(f.x, f.y, f.z, a.ride ? 3.6 : 2.3); }
  for (; i < 5; i++) seaWho.value[i].set(0, 999, 0, 0);
}
function updateSealife(dt, time) {
  const S = sealife, here = typeof vale === 'object' && vale ? !!vale.here : inVale(mine); S.root.visible = here; if (mine.ride && (!here || mine.down > 0 || mine.dead)) mine.ride = 0; if (!here) { if (S.was) { S.was = false; for (const b of [...S.beasts, ...S.shoals]) b.fresh = true; } return; } S.was = true;
  if (!S.built) { S.work ||= seaBuild(); const t = performance.now(); do { if (S.work.next().done) break; } while (performance.now() - t < 5); }
  const want = day.t * DAY, off = ((want - S.t + DAY * 1.5) % DAY) - DAY / 2; S.t = Math.abs(off) > 2 ? want : S.t + dt + clamp(off - dt, -.4, .4) * Math.min(1, dt); S.hush = clamp(S.hush, 0, 1); dt = Math.min(dt, .1);
  seaFolk(dt); const eye = camera.position, under = seaUnder(), way = camera.getWorldDirection(ahead);
  for (const b of S.shoals) { const d = Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z); if (b.fresh) seaSnapShoal(b), b.fresh = false; if (d > b.reach + 50) { b.course.at(S.t, 0, seaGo); b.x = seaGo.x; b.y = seaGo.y; b.z = seaGo.z; b.idle = true; b.mesh.visible = false; continue; } if (b.idle) { b.idle = false; b.fresh = true; } seaMoveShoal(b, dt); b.mesh.visible = d - b.long < b.reach && (under || b.y > -7); }
  for (const b of S.beasts) {
    const far2 = under ? b.reach : b.seen || b.reach; let d = Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z); b.away = d;
    if (d > far2 + 25 && !(b.kind === 'steed' && riderOf(b))) { b.body.group.visible = false; b.idle = true; if (b.course && !b.calf) { b.course.at(S.t, b.shift || 0, seaGo); b.x = seaGo.x; b.y = seaGo.y; b.z = seaGo.z; } else if (b.calf) { b.x = b.mother.x; b.y = b.mother.y; b.z = b.mother.z; } if (b.prey) { b.x = b.prey.x; b.y = b.prey.y; b.z = b.prey.z; } if (b.spots) { [b.x, b.z] = b.spots[0]; b.y = valeFloor(b.x, b.z); } if (b.rock) { b.x = b.rock.x; b.z = b.rock.z; b.y = 0; } continue; }
    if (b.idle) { b.idle = false; b.fresh = true; }
    b.move(b, dt); const r = b.body.mesh.boundingSphere.radius * b.scale; b.body.group.visible = d - r < far2 && (under || b.y + r * .3 > -5);
  }
  for (const b of S.beasts) if (b.kind === 'whale' && b.body.group.visible) seaBrush(b, 2.6, -13, 13.2);
  for (const g of S.small) seaMoveSmall(g, dt, eye, under);
  seaSing();
}
