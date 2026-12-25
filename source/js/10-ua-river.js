// ---------- The river of the east: water, falls, bridges and wading ----------
// The water's surface has heights of its own (riverTop), falling all the way south; the ground's bed is cut in below it.
const riverStuff = { root: [], foam: null };
const riverMat = new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, fog: false,
  uniforms: { uTime: wind, uLight: daylight, uTop: skyLook.top, fogColor: { value: scene.fog.color }, uFog: { value: new THREE.Vector2(40, 115) }, uWho: { value: new THREE.Vector4(0, 0, 0, 0) }, uOpen: eastLook.uOpen },
  vertexShader: `attribute vec4 flow; varying vec4 vFlow; varying vec3 w; varying float vFar;                      // flow: metres down the river, how far across (-1 to 1), how wild, and what it is (0 water, 1 foam behind a stone, 2 a fall)
    void main(){ vFlow = flow; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; vec4 v = viewMatrix * p; vFar = -v.z; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `uniform float uTime, uOpen; uniform vec3 uLight, uTop, fogColor; uniform vec2 uFog; uniform vec4 uWho; varying vec4 vFlow; varying vec3 w; varying float vFar;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    vec3 noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f), du = 6.0*f*(1.0-f); float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
      return vec3(a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y, du * (vec2(b-a, c-a) + (a-b-c+d)*u.yx)); }
    void main(){
      float wild = vFlow.z, side = abs(vFlow.y), haze = smoothstep(uFog.x, uFog.y, vFar) * mix(1.0, .93, uOpen); vec3 white = vec3(.80, .86, .86) * uLight;
      if (vFlow.w > 1.5) {                              // falling water: long strands that break up on the way down
        float down = vFlow.x - uTime * 5.5, x = floor(vFlow.y * 46.0) / 46.0, a = noise(vec2(x * 13.0, down * .32)).x, b = noise(vec2(x * 41.0 + 7.0, down * .8)).x, c = a * .6 + b * .4; c = floor(c * 6.0 + .5) / 6.0;
        vec3 col = mix(vec3(.10, .22, .24) * uLight, white, smoothstep(.28, .62, c + vFlow.z * .28)); float edge = smoothstep(1.0, .8, side + (b - .5) * .34);
        if (edge < .3) discard; gl_FragColor = vec4(mix(col, fogColor, haze), .93);
      } else if (vFlow.w > .5) {                        // foam pushed up in front of a stone and trailing away behind it
        vec2 q = floor(vec2(vFlow.y * 9.0, vFlow.x * 7.0)) ; float n = noise(vec2(vFlow.y * 3.2, vFlow.x * 1.3 - uTime * 1.5)).x + .5 * noise(vec2(vFlow.y * 8.0, vFlow.x * 4.0 - uTime * 3.2)).x;
        float a = smoothstep(.62, .82, n * (1.25 - side * .65) * (1.0 - .55 * vFlow.z)) * smoothstep(1.0, .72, side); if (a < .35) discard; gl_FragColor = vec4(mix(white, fogColor, haze), a * .8 * (1.0 - vFlow.z));
      } else {
        vec2 p = vec2(vFlow.y * 5.0, vFlow.x); float t = uTime * (1.0 + wild * 1.6), near = 1.0 - smoothstep(18.0, 60.0, vFar);
        vec3 a = noise(vec2(p.x * 1.1, p.y * .42 - t * .55)), b = noise(vec2(p.x * 2.6 + 3.0, p.y * 1.15 - t * 1.25)), c = noise(vec2(p.x * 6.0, p.y * 2.9 - t * 2.3)); vec2 slope = a.yz * .035 + b.yz * .04 * (.6 + wild) + c.yz * .026 * near * (.5 + wild);
        vec2 q = w.xz - uWho.xy; float r = length(q); if (uWho.z > .05 && r < 3.2) slope += q / max(r, .05) * cos(r * 15.0 - uTime * 9.0) * .13 * uWho.z * exp(-r * 1.5) * smoothstep(.15, .4, r);
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)), view = normalize(cameraPosition - w), ray = reflect(-view, n); float f = .03 + .97 * pow(1.0 - max(dot(view, n), 0.0), 4.4);
        vec3 sky = mix(fogColor * 1.03, uTop, smoothstep(0.0, .6, ray.y)); float az = atan(ray.x, ray.z), trees = .13 + .06 * sin(az * 9.0) + .04 * sin(az * 23.0 + 1.0); sky = mix(vec3(.03, .05, .02) * uLight, sky, smoothstep(trees - .04, trees + .04, ray.y));
        float shallow = smoothstep(.45, 1.0, side); vec3 body = mix(vec3(.022, .066, .062), vec3(.105, .115, .062), shallow) * uLight, col = mix(body, sky, f);
        vec3 s = normalize(vec3(.68, .42, .36)); col += vec3(1.0, .75, .42) * pow(max(dot(ray, s), 0.0), 180.0) * 1.2 * uLight;
        float streak = noise(vec2(p.x * 3.4, p.y * .55 - t * .8)).x * .6 + noise(vec2(p.x * 9.0, p.y * 1.9 - t * 1.9)).x * .4, foam = smoothstep(.80 - wild * .30, .90 - wild * .26, streak + (side > .86 ? .05 : 0.0)); foam = floor(foam * 3.0 + .5) / 3.0;
        col = mix(col, white, foam * (.22 + .6 * wild) * mix(.55, 1.0, near + wild));
        float lap = side + (noise(vec2(p.y * 1.7, uTime * .4)).x - .5) * .09; col = mix(col, white * .8, smoothstep(.90, .93, lap) * (1.0 - smoothstep(.96, 1.0, lap)) * .45 * near);
        gl_FragColor = vec4(mix(col, fogColor, haze), clamp(mix(.84, .46, shallow * shallow) + f * .5 + foam * .3 + haze, 0.0, 1.0));
      }
      #include <colorspace_fragment>
    }`
});
// The top of a bridge here, or null.
function deckAt(x, z) {
  for (const b of EAST_CROSSINGS) { const X = x - b.x, Z = z - b.z, u = X * b.dx + Z * b.dz, v = X * b.dz - Z * b.dx; if (Math.abs(u) < b.long && Math.abs(v) < b.wide) { const k = u / b.long; return b.end + b.rise * (1 - k * k) + .02; } }
  return null;
}
aside(77031, () => {
  const P = EAST_RIVER.path, N = P.length, at = i => P[clamp(i, 0, N - 1)], way = i => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const broad = (x, z) => EAST_RIVER.wide * (1 + .16 * Math.sin(x * .11 + z * .07)), drop = i => (RIVER_TOPS[clamp(i - 3, 0, N - 1)] - RIVER_TOPS[clamp(i + 3, 0, N - 1)]) / 12, dist = [0]; for (let i = 1; i < N; i++) dist.push(dist[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  // Stones in the stream: a few along all of it, many where it runs steep.
  const stones = [], rocks = []; riverStuff.stones = stones;
  for (let i = 24; i < N - 4; i++) {
    const [x, z] = P[i], [dx, dz] = way(i), w = broad(x, z), steep = clamp(drop(i) * 11, 0, 1); if (z < FALLS.foot + 3 || rand() > .10 + steep * .55) continue;
    if (EAST_CROSSINGS.some(b => Math.hypot(b.x - x, b.z - z) < b.wide + 5)) continue;
    const e = (rand() * 2 - 1) * .9, s = between(.28, .55) + steep * between(0, .75), X = x - dz * e * w, Z = z + dx * e * w; stones.push([X, Z, s]); rocks.push([X, Z, s, RIVER_TOPS[i]]); if (s > .5) solids.push([X, Z, s * .8]);
  }
  // A ford of stepping stones south of Millbrook, and boulders where the river leaves the country at either end.
  { const i = P.findIndex(p => p[1] > 252), [x, z] = P[i], [dx, dz] = way(i), w = broad(x, z); riverStuff.ford = [x, z]; for (let e = -w - .6; e <= w + .6; e += 1.05) { const X = x - dz * e + between(-.15, .15), Z = z + dx * e; rocks.push([X, Z, -between(.42, .5), RIVER_TOPS[i]]); stones.push([X, Z, .5]); } }
  { const i = P.findIndex(p => p[1] > 327), [x, z] = P[i], [dx, dz] = way(i); for (let e = -7; e <= 7; e += 1.7) { const s = between(1.0, 1.7), X = x - dz * e, Z = z + dx * e + between(-.6, .6); rocks.push([X, Z, s, RIVER_TOPS[i]]); stones.push([X, Z, s]); solids.push([X, Z, s * .9]); } }
  for (let from = 0; from < N - 1; from += 32) {
    const to = Math.min(N - 1, from + 32), pos = [], flow = [], idx = [], E = [-1.13, -.92, -.6, 0, .6, .92, 1.13]; let low = 1e9, high = -1e9;
    for (let i = from; i <= to; i++) {
      const [x, z] = P[i], [dx, dz] = way(i), w = broad(x, z), y = RIVER_TOPS[i]; low = Math.min(low, y); high = Math.max(high, y);
      for (const e of E) { pos.push(x - dz * w * e, y, z + dx * w * e); flow.push(dist[i], e / 1.05, clamp(drop(i) * 9 - .35 + smooth(z, -560, FALLS.foot) * .7, 0, 1), 0); }
      if (i > from && !(z > FALLS.lip && P[i - 1][1] < FALLS.foot)) for (let k = 0; k < E.length - 1; k++) { const a = (i - from - 1) * E.length + k; idx.push(a, a + 1, a + E.length, a + 1, a + E.length + 1, a + E.length); }
    }
    for (const [x, z, s] of stones) {                  // foam round the stones, drawn with the water
      const g = riverGap(x, z), i = Math.round(riverMid.near.at); if (i < from || i >= to || Math.abs(g) > 40) continue; const [dx, dz] = way(i), y = RIVER_TOPS[i] + .025, q = pos.length / 3, long = s * 4.2;
      for (let r = 0; r <= 4; r++) for (const e of [-1, 0, 1]) { const u = r / 4 * long - s * 1.5, v = e * s * (1.35 + r * .16); pos.push(x + dx * u - dz * v, y - drop(i) * u * 1.0, z + dz * u + dx * v); flow.push(u + x, e, r / 4, 1); if (r && e < 1) { const a = q + (r - 1) * 3 + e + 1; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
    }
    if (from === 0) {                                  // the falls: over the lip, down in a curve, into the pool
      const i = P.findIndex(p => p[1] > FALLS.lip), [x, z] = P[i], [dx, dz] = way(i), w = broad(x, z) * .92; let q = 0;
      for (const [out, back, thin] of [[0, 1, 1], [1.4, .8, .82]]) {
        q = pos.length / 3; for (let r = 0; r <= 12; r++) { const t = r / 12, u = -.6 + t * 1.2 + Math.pow(t, .5) * 3.9 + out, y = FALLS.high + .05 - Math.max(0, t - .06) * Math.max(0, t - .06) * (FALLS.high - FALLS.low + .6) / .8836 * back - out * .5; for (let k = 0; k <= 8; k++) { const e = (k / 4 - 1) * (thin - .12 * t + .06 * Math.sin(k * 2.3 + r)); pos.push(x + dx * u - dz * w * e, Math.max(y, FALLS.low - .3), z + dz * u + dx * w * e); flow.push(t * 15, k / 4 - 1, t * (out ? .6 : 1), 2); if (r && k) { const a = q + (r - 1) * 9 + k - 1; idx.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } } }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 4)); g.setIndex(idx); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, riverMat); o.renderOrder = 12; const c = g.boundingSphere; o.userData.at = c.center.clone(); o.boundingSphere = c.clone(); o.boundingSphere.center.y -= rise(c.center.x, c.center.z); riverStuff.root.push(o); scene.add(o);
  }
  riverStuff.rocks = rocks;                            // [x, z, size (below 0: a flat stepping stone), height of the water]: made of real rock in 10-ub-crags.js
  // ----- Bridges -----
  const stone = new THREE.MeshLambertMaterial({ map: townMaterials.stone.map, vertexColors: true, color: new THREE.Color(1.75, 1.7, 1.6) }), timber = new THREE.MeshLambertMaterial({ map: townMaterials.wood.map, vertexColors: true, color: new THREE.Color(2.6, 2.5, 2.3) });
  for (const b of EAST_CROSSINGS) {
    const { long: L, wide: W, top, end, rise: arch, wood } = b, foot = rise(b.x, b.z), parts = [], deck = u => end + arch * (1 - (u / L) ** 2) - foot, bed = top - RIVER_DEEP - foot;
    const add = (g, hex, uv = .45) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); const p = q.attributes.position, nn = q.attributes.normal, t = q.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)); t.setXY(i, (ax > .7 ? Z : X) * uv, (ay > .7 ? Z : Y) * uv); } parts.push(paint(q, hex)); };
    const box = (x, y, z, w, h, d, hex, turn = 0) => add(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), hex, wood ? .8 : .45);
    if (wood) {                                        // planks on two beams, posts in the bed, a rail on either side
      for (let u = -L; u < L; u += .32) box(u + .16, deck(u + .16) - .05, between(-.03, .03), .28, .07, W * 2 + between(-.08, .12), tint(0xa5835c, between(.8, 1.15)));
      for (const s of [-1, 1]) { const steps = 8; for (let i = 0; i < steps; i++) { const u0 = -L + i / steps * 2 * L, u1 = u0 + 2 * L / steps, y0 = deck(u0), y1 = deck(u1), beam = (y, h, d, z, hex) => add(new THREE.BoxGeometry(Math.hypot(u1 - u0, y1 - y0) + .04, h, d).rotateZ(Math.atan2(y1 - y0, u1 - u0)).translate((u0 + u1) / 2, (y0 + y1) / 2 + y, z), hex, .8); beam(-.2, .2, .18, s * (W - .18), 0x7a5c3e); beam(.92, .09, .09, s * (W + .02), 0x8a6a48); if (i % 2 === 0 || i === 7) beam(.5, .06, .05, s * (W + .02), 0x7e6042); }
        for (const u of [-L + .2, -L / 3, L / 3, L - .2]) { const low = Math.abs(u) > L * .8 ? deck(u) - .8 : bed - .4; box(u, (low + deck(u) + 1) / 2, s * (W + .04), .16, deck(u) + 1 - low, .16, 0x6b4f34); } }
    } else {
      const n = 2, r = (L - 2.6) / n * .86, up = Math.min(r, top + .95 - foot - bed), arcs = Array.from({ length: n }, (_, i) => ((i + .5) / n * 2 - 1) * (L - 2.6)), side = (o, lo) => { const s = new THREE.Shape(); s.moveTo(-L - .7, lo); for (const c of arcs) { s.lineTo(c - r, lo); for (let k = 0; k <= 12; k++) { const q = Math.PI * (1 - k / 12); s.lineTo(c + Math.cos(q) * r, bed + .1 + Math.sin(q) * (deck(c) - .42 - bed)); } s.lineTo(c + r, lo); } s.lineTo(L + .7, lo); for (let k = 0; k <= 14; k++) { const u = (L + .7) * (1 - k / 7); s.lineTo(u, deck(clamp(u, -L, L)) + o); } return s; };
      const slab = (o, lo, z, d, hex) => add(new THREE.ExtrudeGeometry(side(o, lo), { depth: d, bevelEnabled: false }).translate(0, 0, z), hex);
      slab(-.06, bed - .6, -W - .1, W * 2 + .2, 0xcfc6b4);
      for (const s of [-1, 1]) {                       // the parapet, its coping, and a ring of stones round each arch
        for (let i = 0; i < 14; i++) { const u0 = -L - .7 + i / 14 * (2 * L + 1.4), u1 = u0 + (2 * L + 1.4) / 14, y0 = deck(clamp(u0, -L, L)), y1 = deck(clamp(u1, -L, L)), a = Math.atan2(y1 - y0, u1 - u0), l = Math.hypot(u1 - u0, y1 - y0); add(new THREE.BoxGeometry(l + .03, .78, .34).rotateZ(a).translate((u0 + u1) / 2, (y0 + y1) / 2 + .32, s * (W + .1)), tint(0xc8bfae, between(.9, 1.06))); add(new THREE.BoxGeometry(l - .03, .15, .5).rotateZ(a).translate((u0 + u1) / 2, (y0 + y1) / 2 + .77, s * (W + .1)), tint(0xded6c4, between(.85, 1.08))); }
        for (const c of arcs) for (let k = 0; k < 11; k++) { const q = Math.PI * (k + .5) / 11, h = deck(c) - .42 - bed; add(new THREE.BoxGeometry(.4, r * Math.PI / 11 * .94, .14).rotateZ(Math.atan2(Math.sin(q) * h, Math.cos(q) * r)).translate(c + Math.cos(q) * (r + .16), bed + .1 + Math.sin(q) * (h + .16), s * (W + .12)), tint(0xe2d8c4, between(.8, 1.05))); }
        box(0, (bed + deck(0) - .3) / 2, s * (W + .3), .95, deck(0) - .5 - bed, .7, 0xbcb3a2); for (const u of [-L - .55, L + .55]) { box(u, deck(L) + .35, s * (W + .1), .62, 1.5, .62, 0xc4baa8); box(u, deck(L) + 1.15, s * (W + .1), .78, .16, .78, 0xddd4c2); }
      }
      for (let i = 0; i < 20; i++) { const u0 = -L - .6 + i / 20 * (2 * L + 1.2), u1 = u0 + (2 * L + 1.2) / 20, y0 = deck(clamp(u0, -L, L)), y1 = deck(clamp(u1, -L, L)); add(new THREE.BoxGeometry(u1 - u0 + .02, .1, W * 2 - .1).rotateZ(Math.atan2(y1 - y0, u1 - u0)).translate((u0 + u1) / 2, (y0 + y1) / 2 - .04, 0), tint(0x9a8a6c, between(.9, 1.08)), .6); }
    }
    const o = new THREE.Mesh(mergeGeometries(parts), wood ? timber : stone), g = new THREE.Group(); o.castShadow = o.receiveShadow = true; g.position.set(b.x, 0, b.z); g.rotation.y = -Math.atan2(b.dz, b.dx); g.add(o); scene.add(g); o.renderOrder = 6; g.userData.burn = 'soot';      // hook: nuke

    o.updateWorldMatrix(true, false); o.geometry.computeBoundingSphere(); o.userData.range = 330; riverStuff.root.push(o); o.userData.at = V(b.x, 0, b.z);
    for (let u = -L - .3; u <= L + .3; u += .45) for (const s of [-1, 1]) solids.push([b.x + b.dx * u + b.dz * s * (W + .22), b.z + b.dz * u - b.dx * s * (W + .22), .3]);
  }
});
// From collide(): how deep somebody stands in the river, or whether a bridge carries them. True: feet are settled.
function wade(a, x = a.x, z = a.z) {
  const deck = a.y > 2.5 && a.fly ? null : deckAt(x, z);
  if (deck !== null) { a.wet = 0; a.wading = false; a.onDeck = true; a.base = Math.max(0, deck - rise(x, z)); return true; }
  if (a.onDeck) { a.onDeck = false; a.base = 0; }
  const g = riverGap(x, z), deep = g < .5 && !a.fly && a.y < .1 ? Math.min(.78, riverTopHere() - rise(x, z)) : 0;
  if (deep < .06) { if (a.wading) { a.wading = false; a.wet = 0; } return false; }
  if (!a.wading) { a.wading = true; a.splashed = 0; a.wet = deep; if (deep > .2 || a.vy < -2) splash(a, .22); } a.wet = deep; return false;
}
const wadePace = a => a.wading ? 1 - .52 * smooth(a.wet, .12, .75) : 1;      // water round the legs: slower
const mistMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: wind, uLight: daylight, uHigh: { value: 600 } },
  vertexShader: `attribute float age; uniform float uTime, uHigh; varying float t; void main(){ t = fract(age + uTime * (.16 + .1 * fract(age * 7.0))); vec3 p = position; p.y += t * 3.2 * (.5 + fract(age * 13.0)); p.z += t * 5.0; p.x += (fract(age * 29.0) - .5) * 6.0 * t; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = min(uHigh * (1.6 + t * 4.5) / -v.z, 220.0); }`,
  fragmentShader: `uniform vec3 uLight; varying float t; void main(){ float d = length(gl_PointCoord - .5) * 2.0, a = (1.0 - smoothstep(.0, 1.0, d)) * smoothstep(0.0, .12, t) * (1.0 - t) * .34; if (a < .01) discard; gl_FragColor = vec4(vec3(.86, .92, .94) * uLight, a);\n#include <colorspace_fragment>\n}` });
const riverMist = (() => { const p = EAST_RIVER.path.find(q => q[1] > FALLS.foot - 1.5), pos = [], age = []; for (let i = 0; i < 46; i++) { pos.push(p[0] + ((i * .618) % 1 - .5) * 9, FALLS.low, p[1] + ((i * .387) % 1 - .5) * 3); age.push((i * .7548) % 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('age', new THREE.Float32BufferAttribute(age, 1)); const o = new THREE.Points(g, mistMat); o.frustumCulled = false; o.renderOrder = 14; o.visible = false; scene.add(o); return o; })();
function updateRiver(dt) {
  const eye = camera.position, seen = !mine.cave && !vale.shown, end = Math.min(330, scene.fog.far * 1.03), u = riverMat.uniforms; u.uFog.value.set(scene.fog.near, scene.fog.far);
  for (const o of riverStuff.root) { const c = o.userData.at; o.visible = seen && Math.hypot(c.x - eye.x, c.z - eye.z) - 34 < end; }
  riverMist.visible = seen && Math.hypot(riverMist.geometry.attributes.position.array[0] - eye.x, -592 - eye.z) < 110; mistMat.uniforms.uHigh.value = innerHeight * .9;
  const a = mine, wet = a.wading ? a.wet : 0; u.uWho.value.set(a.x, a.z, u.uWho.value.z + ((wet > .1 ? .35 + Math.min(1, a.speed * .35) : 0) - u.uWho.value.z) * Math.min(1, dt * 5), 0);
  if (wet > .12 && a.speed > .4 && (a.splashed = (a.splashed || 0) - dt * (.6 + a.speed * .5)) <= 0) { a.splashed = .42; splash(a, .02 + a.speed * .012); }
}
// From draw(): legs under water show through it, as they do in the mere.
function riverDraw() { if (!mine.wading || vale.shown || mine.cave) return; const u = composite.uniforms; u.uPool.value = rise(mine.x, mine.z) + mine.wet; camera.updateMatrixWorld(); u.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); }
