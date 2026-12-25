// ---------- The nuclear button: everything seen and heard ----------
// A short film (jet, bomb, flash, the cloud from afar), then the cloud stands over the players until it has blown away.
// Everything follows from nukeShow.t alone, so all screens in a room show the same thing. Nothing is made before first use.
const nukeShow = { on: false, t: 0, cued: 0, film: false, made: null, sounds: [], calm: false };
const nukeCamera = () => nukeShow.on && nukeShow.film;
function startNukeShow(t0 = 0) {
  if (nukeShow.on) stopNukeShow(); if (vision.on) endVision();
  const made = nukeShow.made ||= buildNukeShow(); Object.assign(nukeShow, { on: true, t: t0, cued: t0 > .3 ? t0 : -1, film: t0 < NUKE.free && !ownEyes(), calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
  if (nukeShow.film) { keys.clear(); document.body.classList.add('nukefilm'); } made.begin();
}
function stopNukeShow() {
  const s = nukeShow; if (!s.on) return; s.on = false; s.t = 0; if (s.film) endNukeFilm(); s.made.end();
}
function endNukeFilm() {                               // the view goes back to the player
  nukeShow.film = false; document.body.classList.remove('nukefilm'); camera.fov = 55; camera.updateProjectionMatrix(); if (!mine.tower) day.view = 0;
}
function updateNukeShow(dt) {                          // called from update(), when the player's own view has been set and before anything is culled
  const s = nukeShow; if (!s.on) return; s.t += dt; if (s.t >= NUKE.end) return stopNukeShow();
  if (s.film && (s.t >= NUKE.free || s.t < NUKE.hit && ownEyes())) endNukeFilm(); else if (s.film && s.t >= NUKE.cut && !mine.cave && zeroGap(mine.x, mine.z) > NUKE.far) { endNukeFilm(); if (!indoors && !mine.tower && !(mine.down > 0)) { yaw = Math.atan2(mine.x - NUKE.x, mine.z - NUKE.z); pitch = -.02; } }      // far off: look toward it
  s.made.update(s.t, dt);
}

// ----- The jet: an F-16, nose toward +z, one unit to the metre -----
function buildNukeJet() {
  const P = 32, W = 512, H = 1024, HALFSPAN = 5, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  // One small picture holds it all: seen from above, from below and from the side.
  { const g = canvas.getContext('2d'), X = z => (8 - z) * P, top = x => (HALFSPAN - x) * P, low = x => 320 + (HALFSPAN - x) * P, side = y => 640 + (4 - y) * P, box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const rnd = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(77), poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    box('#6d757e', 0, 0, W, 320); box('#a4abb1', 0, 320, W, 320); box('#8f979e', 0, 640, W, 384);
    // Darker grey over the back and the inner wings, lighter ahead of the wings and along the belly.
    for (const [Y, light, dark] of [[top, '#87909a', '#59616b'], [low, '#a4abb1', '#989fa6']]) { box(light, 0, Y(1.6), X(2.3), 3.2 * P); poly(dark, [[X(2.9), Y(.5)], [X(1.4), Y(1.9)], [X(-.6), Y(3.3)], [X(-3.2), Y(3.5)], [X(-3.4), Y(1.6)], [X(-6.9), Y(1.5)], [X(-6.9), Y(-1.5)], [X(-3.4), Y(-1.6)], [X(-3.2), Y(-3.5)], [X(-.6), Y(-3.3)], [X(1.4), Y(-1.9)], [X(2.9), Y(-.5)]]); }
    box('#747c85', 0, side(4), W, 3.55 * P); poly('#59616b', [[X(1.5), side(1)], [X(-2.5), side(.45)], [X(-7), side(.2)], [X(-7), side(1.2)], [X(-2), side(1.4)]]);
    for (const y of [0, 320, 640]) box(y === 640 ? '#7a8187' : '#7d858c', 0, y, X(5.75), y === 640 ? 192 : 320);      // the radar's nose cone
    for (let i = 0; i < 2600; i++) { const c = rnd() < .5 ? '20,24,30' : '225,232,238'; box(`rgba(${c},${.03 + rnd() * .05})`, rnd() * W, rnd() * 832, 1 + rnd() * 9, 1 + rnd() * 2); }     // wear and streaks
    const line = (x, y, w, h) => box('rgba(28,32,38,.55)', x, y, w, h);
    for (const Y of [top, low]) { for (const z of [5.75, 4.9, 2.1, 1.1, .1, -.9, -1.9, -2.6, -3.6, -4.6, -5.5]) line(X(z), Y(1.25), 1, 2.5 * P);
      for (const s of [1, -1]) { for (const x of [1.25, 2.1, 3, 3.9]) line(X(1.4 - (x - 1.2) * .84), Y(s * x), ((x - 1.2) * -.84 + 4.3) * P, 1); for (const [z0, x0, x1] of [[-2.15, 1.3, 3.9], [-.7, 1.3, 3.2]]) line(X(z0), Math.min(Y(s * x0), Y(s * x1)), 1, (x1 - x0) * P); line(X(-4.6), Y(s * 1.6), 2.2 * P, 1); line(X(-5.4), Y(s * 2.2), 1.4 * P, 1); } line(X(5.7), Y(0), 1.2 * P, 1); line(X(1.9), Y(.35), 8 * P, 1); line(X(1.9), Y(-.35), 8 * P, 1); }
    for (const z of [5.75, 4.7, 2.1, .9, -.3, -1.5, -2.7, -3.9, -5.1, -6.1]) line(X(z), side(.9), 1, 2.3 * P); line(X(5.75), side(-.05), 12 * P, 1); line(X(3), side(-.7), 8 * P, 1); for (const y of [1.5, 2.3, 3]) line(X(-4 - y * .45), side(y), 2.2 * P, 1); line(X(-5.9), side(3.2), 1, 2.2 * P);
    // Marks: stars, tail letters, a band, and the yellow-and-black sign on the bomb bay side.
    const star = (x, y, r, c = '#3c434c') => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .4 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }, badge = (x, y, r) => { box('#3c434c', x - r * 2, y - r * .36, r * 4, r * .72); box('#8b939b', x - r * 1.8, y - r * .16, r * 3.6, r * .32); g.fillStyle = '#3c434c'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); star(x, y, r * .95, '#a9b0b6'); };
    badge(X(-1), top(3.1), 15); badge(X(-1), low(-3.1), 15); badge(X(1.55), side(-.18), 9); g.fillStyle = '#2b3038'; g.font = 'bold 21px monospace'; g.fillText('LR', X(-4.95), side(2.0)); g.font = 'bold 9px monospace'; g.fillText('AF 1066', X(-4.95) - 4, side(1.55)); box('#8c2f16', X(-4.9), side(3.35), 1.8 * P, 7); box('#e0b45a', X(-4.9), side(3.35) + 7, 1.8 * P, 2);
    g.fillStyle = 'rgba(20,20,24,.4)'; for (let i = 0; i < 40; i++) g.fillRect(X(-5.9 - rnd() * .9), 640 + rnd() * 192, 14 + rnd() * 20, 2); }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.anisotropy = 8;
  const parts = [], put = (geo, color = 0xffffff) => { const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals(); g.deleteAttribute('uv'); parts.push(paint(g, color)); return g; }, twin = (make, color) => { for (const s of [1, -1]) put(make(s), color); };
  const mesh = (points, across, flip = false) => { const g = new THREE.BufferGeometry(), id = [], n = points.length / across; for (let i = 0; i < n - 1; i++) for (let j = 0; j < across - 1; j++) { const a = i * across + j, b = a + 1, c = a + across, d = c + 1; flip ? id.push(a, b, c, b, d, c) : id.push(a, c, b, b, c, d); } g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); g.setIndex(id); g.computeVertexNormals(); return g; };
  // A body drawn through a row of rounded sections: [z, half width, top, bottom, squareness].
  const loft = (rows, n = 24, x0 = 0) => { const pts = []; for (const [z, w, t, b, e = 2] of rows) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = (t + b) / 2; pts.push([x0 + w * Math.sign(c) * Math.abs(c) ** (2 / e), m + (t - m) * Math.sign(s) * Math.abs(s) ** (2 / e), z]); }
    const g = mesh(pts, n + 1), N = g.attributes.normal; for (let i = 0; i < rows.length; i++) { const a = i * (n + 1), b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g; };
  // A wing or fin: four corners (front and back edge at the root, at the tip), which way is thick, and how thick at root and tip.
  const foil = (A, B, C, D, up, tr, tt) => { const k = [0, .06, .2, .45, .75, 1], h = [0, .5, .9, 1, .6, .06], u = V(...up).normalize(), gs = []; for (const s of [1, -1]) { const pts = []; for (const [f, b, t] of [[A, B, tr], [C, D, tt]]) k.forEach((q, i) => { const p = V(...f).lerp(V(...b), q).addScaledVector(u, s * h[i] * t / 2); pts.push([p.x, p.y, p.z]); }); const way = V(...B).sub(V(...A)).cross(V(...C).sub(V(...A))).dot(u) > 0; gs.push(mesh(pts, k.length, way !== (s > 0)).toNonIndexed()); }
    { const p = [], a = V(...C), b = V(...D); for (let i = 0; i < k.length - 1; i++) { const q = [i, i + 1].flatMap(j => [1, -1].map(s => a.clone().lerp(b, k[j]).addScaledVector(u, s * h[j] * tt / 2))); for (const j of [0, 1, 2, 1, 3, 2, 0, 2, 1, 1, 2, 3]) p.push(q[j].x, q[j].y, q[j].z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); gs.push(g); } return mergeGeometries(gs.map(g => { g.deleteAttribute('uv'); return g; })); };
  const rod = (r0, r1, z0, z1, x = 0, y = 0, n = 10) => new THREE.CylinderGeometry(r1, r0, z1 - z0, n).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2);
  // The body: a long pointed nose that droops a little, the back rising behind the pilot, flat flanks by the tail.
  put(loft([[7.75, .012, -.1, -.13], [7.45, .07, -.02, -.2], [6.9, .18, .1, -.32], [6.2, .31, .22, -.45], [5.4, .43, .33, -.56], [4.6, .53, .42, -.64], [3.6, .64, .5, -.66], [2.6, .74, .6, -.66], [1.6, .84, .74, -.72], [.4, .92, .72, -.86, 2.3], [-1, .96, .64, -.95, 2.5], [-2.6, .95, .55, -.95, 2.6], [-4, .88, .46, -.86, 2.4], [-5.2, .78, .42, -.72, 2.2], [-6.1, .66, .4, -.6, 2], [-6.35, .62, .38, -.58, 2]], 28));
  put(rod(.013, .035, 7.7, 8.35, 0, -.115, 6), 0x9aa0a8);
  // The great smiling intake under the pilot, hung a hand's breadth below the body, and the duct behind it.
  put(loft([[3.35, .74, -.74, -1.42, 2.7], [3.2, .8, -.72, -1.5, 2.7], [2.2, .84, -.7, -1.55, 2.6], [.8, .86, -.62, -1.52, 2.6], [-1, .82, -.6, -1.38, 2.5], [-3, .72, -.6, -1.15, 2.3], [-4.6, .5, -.55, -.86, 2.1]], 24));
  put(loft([[3.35, .74, -.74, -1.42, 2.7], [3.2, .66, -.8, -1.36, 2.7], [2, .55, -.82, -1.3, 2.5]], 24).scale(1, 1, 1), 0x1a1c20); { const g = new THREE.CircleGeometry(.62, 20).scale(1, .5, 1).translate(0, -1.07, 2.25); put(g, 0x050506); } put(foil([0, -.8, 3.1], [0, -.8, 2.2], [0, -1.36, 3.1], [0, -1.36, 2.2], [1, 0, 0], .06, .06), 0x55595f); put(new THREE.BoxGeometry(.8, .16, 2).translate(0, -.68, 2.1), 0x2c3036);
  // Strakes that sweep out from the cockpit and melt into the wings.
  twin(s => foil([s * .52, .02, 4.7], [s * .52, .02, .6], [s * .98, .0, 2.55], [s * .98, 0, .6], [0, 1, 0], .16, .07)); twin(s => foil([s * .9, .0, 2.75], [s * .9, 0, -.2], [s * 1.5, -.01, 1.2], [s * 1.5, -.01, -.2], [0, 1, 0], .16, .1));
  twin(s => foil([s * .8, -.02, 1.75], [s * .8, -.02, -3.05], [s * 4.66, -.05, -1.5], [s * 4.66, -.05, -2.72], [0, 1, 0], .3, .07));                    // cropped delta wings
  twin(s => new THREE.BoxGeometry(.5, .5, 3.6).translate(s * .82, -.1, -4.6), 0xd8dce0); twin(s => foil([s * .95, -.12, -4.35], [s * .95, -.12, -6.75], [s * 2.8, -.42, -6.1], [s * 2.8, -.42, -6.95], [.16 * s, 1, 0], .16, .05));     // the shelves by the tail, and the tailplanes
  put(foil([0, .5, -2.2], [0, .3, -6.3], [0, 1.25, -4.05], [0, 1.25, -6.42], [1, 0, 0], .2, .17)); put(foil([0, 1.2, -4.0], [0, 1.2, -6.42], [0, 3.72, -5.95], [0, 3.72, -6.98], [1, 0, 0], .17, .06)); put(rod(.13, .1, -6.85, -5.2, 0, .78, 8), 0xc8ccd0);     // the one tall fin
  twin(s => foil([s * .62, -.7, -4.0], [s * .62, -.62, -5.3], [s * .86, -1.38, -4.55], [s * .86, -1.32, -5.25], [1, .35 * s, 0], .09, .04));                                             // ventral fins
  // The nozzle: dark overlapping petals.
  put(loft([[-6.3, .62, .38, -.6], [-6.6, .64, .5, -.72], [-7.3, .5, .37, -.59], [-7.42, .47, .34, -.56]], 20), (x, y, z) => tint(0x4a4a4e, .7 + .5 * (Math.floor(Math.atan2(y + .11, x) / Math.PI * 10) & 1))); put(new THREE.CylinderGeometry(.44, .36, .9, 20, 1, true).rotateX(Math.PI / 2).scale(-1, 1, 1).translate(0, -.11, -6.95), 0x17120f);
  // Missiles on the wingtips and under the wings, two tanks.
  const missile = (x, y, z, k = 1) => { put(rod(.065 * k, .065 * k, z - 1.35 * k, z + 1.15 * k, x, y, 8), 0xe8e8e4); put(new THREE.SphereGeometry(.065 * k, 8, 6).scale(1, 1, 2.2).translate(x, y, z + 1.15 * k), 0x3a3c40); put(rod(.067 * k, .067 * k, z + .3 * k, z + .42 * k, x, y, 8), 0xa87a28); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (r, dz) => [x + c * r * k, y + s * r * k, z + dz * k]; put(foil(at(.05, .95), at(.05, .62), at(.24, .72), at(.24, .62), [-s, c, 0], .02, .02), 0xc9ccce); put(foil(at(.05, -.75), at(.05, -1.32), at(.3, -1.02), at(.3, -1.32), [-s, c, 0], .02, .02), 0xc9ccce); } };
  twin(s => new THREE.BoxGeometry(.1, .12, 2.6).translate(s * 4.72, -.05, -2.0), 0xb8bdc2); for (const s of [1, -1]) { missile(s * 4.86, -.05, -1.75); missile(s * 3.7, -.52, -1.5, 1.15); put(foil([s * 3.7, -.05, -.9], [s * 3.7, -.05, -2.4], [s * 3.7, -.42, -1.1], [s * 3.7, -.42, -2.3], [1, 0, 0], .08, .08), 0xc0c4c8); }
  twin(s => loft([[1.75, .02, -.86, -.88], [1.4, .16, -.7, -1.03], [.8, .28, -.58, -1.15], [0, .33, -.53, -1.2], [-2, .33, -.53, -1.2], [-3, .24, -.62, -1.1], [-3.9, .04, -.82, -.9]], 14, s * 2.15)); twin(s => foil([s * 2.15, -.05, .3], [s * 2.15, -.05, -2.7], [s * 2.15, -.6, .1], [s * 2.15, -.6, -2.6], [1, 0, 0], .1, .1), 0xc0c4c8);
  const all = mergeGeometries(parts.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; })), p = all.attributes.position, uv = new Float32Array(p.count * 2), n = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0);
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); n.fromBufferAttribute(p, i + 2).sub(a); b.cross(n); const side = Math.abs(b.x) > Math.abs(b.y) * 1.15, low = b.y < 0; for (let j = i; j < i + 3; j++) { uv[j * 2] = (8 - p.getZ(j)) * P / W; uv[j * 2 + 1] = 1 - (side ? 640 + (4 - p.getY(j)) * P : (low ? 320 : 0) + (HALFSPAN - p.getX(j)) * P) / H; } }
  all.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const jet = new THREE.Group(), skin = new THREE.MeshPhongMaterial({ map, vertexColors: true, specular: 0x39404a, shininess: 26, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .02, side: THREE.DoubleSide }), body = new THREE.Mesh(all, skin); jet.add(body);
  skin.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vCut;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = position;'); s.fragmentShader = 'varying vec3 vCut;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (abs(vCut.x) < .43 - max(0.0, vCut.z - 4.0) * .12 && vCut.y > 0.0 && vCut.z > 2.3 && vCut.z < 4.72) discard;'); }; skin.customProgramCacheKey = () => 'nukeskin';     // the hole the pilot sits in
  // The bubble: clear, a breath of gold in it, with the sky lying on its curves.
  const bubble = new THREE.Mesh(loft([[5.35, .05, .36, .2], [5.0, .28, .62, .2], [4.5, .42, .96, .2], [3.9, .5, 1.24, .2], [3.2, .53, 1.36, .2], [2.6, .51, 1.28, .2], [2.0, .43, 1.04, .3], [1.4, .28, .8, .4]], 28), nukeGlass(true)), crew = buildNukePilot(); bubble.renderOrder = 68; jet.add(crew.group, bubble);
  { const hoop = new THREE.TorusGeometry(.5, .035, 6, 18, Math.PI).scale(1, 1.56, 1.4).translate(0, .5, 2.45), sill = [1, -1].map(s => rod(.03, .03, 1.7, 2.5, s * .46, .44, 5)); const m = new THREE.Mesh(merge([hoop, ...sill]), new THREE.MeshLambertMaterial({ color: 0x4a5058 })); jet.add(m); }
  // Fire from the nozzle, with the bright beads that stand in it.
  const burn = { uK: { value: 1 }, uTime: { value: 0 } }, flame = new THREE.Mesh(mergeGeometries([[.5, 9, 0], [.36, 6.5, 1]].map(([r, l, i]) => { const g = new THREE.CylinderGeometry(.1, r, l, 16, 10, true).translate(0, l / 2, 0).rotateX(-Math.PI / 2).translate(0, -.11, -7.3); g.setAttribute('aIn', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); return g; })), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: burn,
    vertexShader: 'attribute float aIn; varying float vIn, vZ; varying vec3 vN, vW; void main(){ vIn = aIn; vZ = -(position.z + 7.3); vec4 w = modelMatrix * vec4(position, 1.0); w.w = 1.0; vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uK, uTime; varying float vIn, vZ; varying vec3 vN, vW; void main(){ float l = mix(9.0, 6.5, vIn) * uK, k = clamp(1.0 - vZ / max(l, .1), 0.0, 1.0), e = abs(dot(normalize(vN), normalize(cameraPosition - vW))); float bead = pow(.5 + .5 * cos(vZ * 4.6 - .4), 3.0) * smoothstep(5.5, .5, vZ);
      vec3 c = mix(vec3(.9, .24, .05) * .8, vec3(.75, .7, 1.5), vIn * smoothstep(0.0, .5, k)) + vec3(1.5, 1.0, .55) * bead * (.35 + vIn); gl_FragColor = vec4(c * e * e * k * k * uK * (.9 + .1 * sin(uTime * 40.0 + vZ * 3.0)), 1.0);\n#include <colorspace_fragment>\n}` })); jet.add(flame);
  // Mist torn off the wings in a hard turn, and the threads the wingtips and the engine leave behind.
  const pull = { uK: { value: 0 }, uTime: burn.uTime, uTint: { value: new THREE.Color(1, 1, 1) } }, mist = new THREE.Mesh(mergeGeometries([1, -1].flatMap(s => [.22, .42].map(y => { const g = new THREE.PlaneGeometry(3.6, 5.4, 4, 4).rotateX(-Math.PI / 2).translate(s * 2.5, y, -1.6), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - (Math.abs(q.getX(i)) - .7) * .55); return g; }))), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: pull, vertexShader: 'varying vec2 vS; varying vec3 vP; void main(){ vS = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK, uTime; uniform vec3 uTint; varying vec2 vS; varying vec3 vP; ${NOISE} void main(){ vec2 q = vec2(vP.x * 2.2, vP.z * .7 + uTime * 22.0); float n = noise(q) * .6 + noise(q * 2.7) * .4, e = smoothstep(0.0, .3, vS.x) * smoothstep(1.0, .7, vS.x) * smoothstep(1.0, .8, vS.y) * smoothstep(0.0, .45, vS.y); gl_FragColor = vec4(uTint, smoothstep(.3, .85, n * (.55 + e * .6)) * e * uK);\n#include <colorspace_fragment>\n}` })); jet.add(mist);
  const thread = (x, y, z, long, w0, w1, k) => { const pts = [], id = [], N = 24; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) pts.push(x, y, z - (i / N) ** 1.6 * long, s, (i / N) ** 1.6 * long, w0 + (w1 - w0) * (i / N)); for (let i = 0; i < N; i++) { const a = i * 2; id.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } return { pts, id, k }; };
  const threads = [thread(4.86, -.05, -3.1, 130, .05, .9, .55), thread(-4.86, -.05, -3.1, 130, .05, .9, .55), thread(0, -.1, -10, 190, .4, 3.4, .34)], tg = new THREE.BufferGeometry(), at = [], ex = [], ids = []; for (const t of threads) { const base = at.length / 3; for (let i = 0; i < t.pts.length; i += 6) { at.push(t.pts[i], t.pts[i + 1], t.pts[i + 2]); ex.push(t.pts[i + 3], t.pts[i + 4], t.pts[i + 5], t.k); } ids.push(...t.id.map(i => i + base)); } tg.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); tg.setAttribute('aEx', new THREE.Float32BufferAttribute(ex, 4)); tg.setIndex(ids);
  const wake = { uTime: burn.uTime, uTint: pull.uTint, uK: { value: 1 } }, trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: wake,
    vertexShader: 'attribute vec4 aEx; varying vec2 vS; varying float vK, vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); w.w = 1.0; vec3 d = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)); w.xyz += normalize(cross(d, cameraPosition - w.xyz)) * aEx.x * aEx.z; vS = vec2(aEx.x, aEx.y); vK = aEx.w; vL = aEx.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, uK; uniform vec3 uTint; varying vec2 vS; varying float vK, vL; ${NOISE} void main(){ float n = noise(vec2(vS.y * .6 + uTime * 40.0, vS.x * 1.5)); float a = (1.0 - vS.x * vS.x) * vK * uK * exp(-vL * .018) * (.5 + .7 * n) * smoothstep(0.0, 3.0, vL); gl_FragColor = vec4(uTint, a);\n#include <colorspace_fragment>\n}` })); jet.add(trail);
  // Lamps: red to the left, green to the right.
  const lamps = [[4.8, .06, -.7, 0xff3020], [-4.8, .06, -.7, 0x30ff60], [0, 3.75, -6.5, 0xffffff]].map(([x, y, z, c]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nukeGlow(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(.7); jet.add(s); return s; });

  // The bomb: slim, silver, with a red band and four fins.
  const bomb = new THREE.Group(), bc = document.createElement('canvas'); bc.width = 128; bc.height = 64; { const g = bc.getContext('2d'); g.fillStyle = '#aab0b4'; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(20,24,30,.08)' : 'rgba(255,255,255,.08)'; g.fillRect(i * 37 % 128, i * 53 % 64, 3 + i % 9, 1); } g.fillStyle = 'rgba(30,34,40,.6)'; for (const x of [18, 46, 84, 104]) g.fillRect(x, 0, 1, 64); g.fillStyle = '#a3261a'; g.fillRect(88, 0, 7, 64); g.fillStyle = '#e0b020'; g.fillRect(99, 0, 3, 64);
    for (const y of [16, 48]) { g.fillStyle = '#e6b91e'; g.beginPath(); g.arc(66, y, 11, 0, 7); g.fill(); g.fillStyle = '#17130c'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; g.beginPath(); g.moveTo(66, y); g.arc(66, y, 9, a - .5, a + .5); g.fill(); } g.fillStyle = '#e6b91e'; g.beginPath(); g.arc(66, y, 3, 0, 7); g.fill(); g.fillStyle = '#17130c'; g.beginPath(); g.arc(66, y, 1.9, 0, 7); g.fill(); } }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.magFilter = THREE.NearestFilter; bt.anisotropy = 8; const rows = [[1.9, .01], [1.82, .1], [1.6, .19], [1.2, .26], [.7, .285], [-.9, .285], [-1.4, .24], [-1.85, .16], [-1.9, .02]], bg = mesh(rows.flatMap(([z, r]) => Array.from({ length: 19 }, (_, i) => [Math.cos(i / 18 * 6.2832) * r, Math.sin(i / 18 * 6.2832) * r, z])), 19), bu = []; for (const [z] of rows) for (let i = 0; i <= 18; i++) bu.push((z + 1.9) / 3.8, i / 18); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
  const steel = new THREE.MeshPhongMaterial({ map: bt, specular: 0x9aa4b0, shininess: 50, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .04 }); bomb.add(new THREE.Mesh(bg, steel), new THREE.Mesh(mergeGeometries([0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (r, z) => [c * r, s * r, z]; return foil(at(.12, -.95), at(.12, -1.85), at(.52, -1.45), at(.52, -1.95), [-s, c, 0], .035, .02); })), new THREE.MeshPhongMaterial({ color: 0x59616b, specular: 0x9aa4b0, side: THREE.DoubleSide })));
  for (const o of [jet, bomb]) { o.userData.foot = { x: 9e3, z: 9e3 }; o.traverse(m => { m.frustumCulled = false; m.userData.foot = o.userData.foot; }); o.rotation.order = 'YXZ'; }     // not lifted with the hills: they fly
  return { jet, bomb, skin, steel, burn, pull, wake, lamps, trail, crew };
}
// Something that mirrors the sky, the land and the sun: the canopy (clear) and the pilot's visor (dark).
const nukeGlass = clear => new THREE.ShaderMaterial({ transparent: clear, depthWrite: !clear, uniforms: { ...skyLook, uDay: daylight }, vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); w.w = 1.0; vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 top, haze, sun, glow, moon, uDay; uniform float stars; varying vec3 vN, vW; void main(){ vec3 v = normalize(cameraPosition - vW), n = normalize(vN), r = reflect(-v, n); float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0), day = min(1.0, uDay.r);
    vec3 e = mix(mix(vec3(.05, .075, .03) * (.25 + 2.2 * day), haze, smoothstep(-.6, -.02, r.y)), mix(haze, top, smoothstep(0.0, .6, r.y)), smoothstep(-.04, .03, r.y)); float g = pow(max(dot(r, sun), 0.0), 420.0) * step(.01, glow.r) * 1.5 + pow(max(dot(r, moon), 0.0), ${clear ? '1400.0) * stars * .35' : '160.0) * stars * .9'};
    ${clear ? 'float a = clamp(.022 + f * .46 + g, 0.0, .92); gl_FragColor = vec4(mix(vec3(.62, .54, .40) * (.12 + .8 * day), e * 1.15, smoothstep(.0, .25, f + g * .3)) + g, a);' : 'gl_FragColor = vec4(vec3(.010, .009, .014) + e * e * (.14 + .8 * f) * vec3(1.0, .82, .58) + g * .8, 1.0);'}\n#include <colorspace_fragment>\n}` });

// ----- The cockpit and the pilot -----
// The seat, the tub and the panel are always there; the pilot's fine parts only when the camera is close.
function buildNukePilot() {
  const group = new THREE.Group(), fine = new THREE.Group(), glow = { uGlow: { value: 0 }, uPanel: { value: V(0, 0, 0) } }, OLIVE = 0x616a40, VEST = 0x2b3026, STRAP = 0x1d2019, GLOVE = 0x7a7a58, BLACK = 0x16181b; group.add(fine);
  // Cloth, metal and leather in one material; at night the screens light it from the front.
  const stuff = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x1c1e20, shininess: 18, side: THREE.DoubleSide }); stuff.onBeforeCompile = s => { Object.assign(s.uniforms, glow); s.vertexShader = 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vAt = (modelMatrix * vec4((instanceMatrix * vec4(position, 1.0)).xyz, 1.0)).xyz;
      #else
        vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      #endif`); s.fragmentShader = 'uniform float uGlow; uniform vec3 uPanel; varying vec3 vAt;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 toP = uPanel - vAt; float dP = length(toP); outgoingLight += (diffuseColor.rgb + .03) * vec3(.42, 1.0, .62) * uGlow * max(0.0, .12 + dot(normal, normalize((viewMatrix * vec4(toP, 0.0)).xyz))) / (.3 + dP * dP * 1.6);\n#include <opaque_fragment>'); }; stuff.customProgramCacheKey = () => 'nukestuff';
  const cloth = (hex, k = .16) => (x, y, z) => tint(hex, 1 + k * Math.sin(x * 61 + y * 43) * Math.sin(z * 57 - y * 31) + k * .5 * Math.sin(y * 120 + x * 90)), P = (g, color) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return paint(g, color); }, make = (list, to) => { const m = new THREE.Mesh(mergeGeometries(list), stuff); to.add(m); return m; };
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), block = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), aim3 = new THREE.Quaternion();
  const limb = (a, b, r0, r1, n = 12) => { const from = V(...a), way = V(...b).sub(from), l = way.length(); return new THREE.CylinderGeometry(r1, r0, l, n, 5).translate(0, l / 2, 0).applyQuaternion(aim3.setFromUnitVectors(UP, way.normalize())).translate(from.x, from.y, from.z); };
  const strap = (pts, w, h = .012) => { const gs = []; for (let i = 0; i < pts.length - 1; i++) { const a = V(...pts[i]), d = V(...pts[i + 1]).sub(a), l = d.length(); gs.push(new THREE.BoxGeometry(w, l * 1.08, h).translate(0, l / 2, 0).applyQuaternion(aim3.setFromUnitVectors(UP, d.normalize())).translate(a.x, a.y, a.z)); } return mergeGeometries(gs); }, two = f => [1, -1].map(f);
  const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 8; return t; };

  // Tub, side shelves, seat, panel and its hood: one still mesh.
  make([P(block(.86, .02, 2.42, 0, -.36, 3.51), 0x1c2128), ...two(s => P(block(.02, .82, 1.7, s * .432, .04, 3.15), 0x39434f)), ...two(s => P(block(.02, .82, .75, s * .388, .04, 4.36, 0, -s * .12), 0x39434f)), ...two(s => P(limb([s * .45, .2, 2.3], [s * .45, .2, 4.0], .05, .05, 4).scale(.55, 1, 1).translate(s * .205, 0, 0).scale(1, 3.4, 1).translate(0, -.46, 0), 0x59616b)), ...two(s => P(block(.03, .4, .8, s * .408, .22, 4.37, 0, -s * .12), 0x6a727b)), P(block(.86, .8, .02, 0, .04, 2.31), 0x2a323c), P(block(.7, .8, .02, 0, .02, 4.71), 0x1c2128),
    ...two(s => P(block(.13, .5, 1.15, s * .36, -.09, 3.6), 0x2c343e)), ...two(s => P(limb([s * .45, .435, 2.28], [s * .45, .435, 4.02], .032, .032, 10), 0x50575f)), ...two(s => P(limb([s * .45, .435, 4.0], [s * .33, .42, 4.86], .032, .028, 10), 0x50575f)), P(block(.9, .06, .3, 0, .4, 2.42), 0x50575f),
    // The seat, leaning back: pan, back, side rails, padded headrest with its striped edge, and the pull between the knees.
    P(block(.44, .14, .56, 0, -.16, 3.2), 0x3b4238), P(block(.42, .92, .1, 0, .36, 2.84, -.2), 0x2e353c), P(block(.36, .7, .05, 0, .3, 2.93, -.2), 0x4a5240), ...two(s => P(block(.045, 1.06, .16, s * .225, .42, 2.8, -.2), 0x242b34)),
    P(block(.36, .25, .1, 0, .97, 2.715, -.12), 0x242b34), P(block(.25, .2, .05, 0, .96, 2.785, -.12), 0x3b3f3a), ...[...Array(18).keys()].flatMap(i => { const c = i & 1 ? 0x15140f : 0xe8b81c; return i < 9 ? two(s => P(block(.026, .028, .07, s * .17, .972 - .112 + i * .028, 2.735 - i * .0034, -.12), c)) : [P(block(.04, .026, .07, (i - 13) * .04, 1.106, 2.718, -.12), c)]; }),
    ...two(s => P(limb([s * .2, 1.0, 2.68], [s * .2, .5, 2.72], .022, .022, 8), 0x8d949a)),
    P(new THREE.TorusGeometry(.06, .014, 7, 20).scale(1, 1.15, 1).rotateX(-.35).translate(0, .13, 3.52), (x, y) => Math.floor(Math.atan2(y - .13, x) * 3.2) & 1 ? 0x15140f : 0xe8b81c), P(limb([0, -.1, 3.46], [0, .06, 3.5], .016, .016, 8), 0x15140f),
    P(block(.75, .4, .16, 0, .3, 4.36, -.18), 0x20262e),
    P(block(.74, .035, .42, 0, .53, 4.36, .09), 0x17191c), P(block(.3, .07, .34, 0, .57, 4.42, .06), 0x1d2024)], group);

  // From afar, one lump will do.
  const plain = make([P(ball(.17, 0, .95, 3.06, 1, 1.1, 1.15), 0xd8d4c4), P(ball(.15, 0, .94, 3.13, 1, .8, 1), BLACK), P(ball(.25, 0, .5, 3.05, 1, .95, .7), OLIVE), P(limb([0, .1, 3.1], [0, .5, 3.05], .2, .22), OLIVE)], group);

  // Trunk: suit, vest with pockets, harness, legs running under the panel. It breathes about the waist.
  const trunk = new THREE.Group(); trunk.position.set(0, -.02, 3.14); fine.add(trunk); const T = ([x, y, z]) => [x, y + .02, z - 3.14], at = g => g.translate(0, .02, -3.14);
  make([P(at(limb([0, -.06, 3.16], [0, .3, 3.09], .185, .19, 18).scale(1, 1, 1)), cloth(OLIVE)), P(at(ball(.215, 0, .4, 3.07, 1.06, 1.05, .74)), cloth(OLIVE)), ...two(s => P(at(ball(.092, s * .215, .555, 3.03, 1.05, .92, 1)), cloth(OLIVE))), P(at(limb([0, .56, 3.03], [0, .8, 3.05], .074, .056, 14)), 0xa87c5e), P(at(limb([0, .6, 3.035], [0, .682, 3.045], .088, .066, 16)), 0x23262a), P(at(new THREE.TorusGeometry(.082, .026, 8, 18).rotateX(1.35).translate(0, .628, 3.05)), cloth(OLIVE, .1)),
    // The vest stands a finger proud of the chest.
    P(at(ball(.238, 0, .385, 3.085, 1.0, .98, .84)), cloth(VEST, .1)), ...two(s => P(at(block(.105, .11, .05, s * .095, .29, 3.262, -.12, s * .3)), cloth(0x3d4433, .1))), ...two(s => P(at(block(.11, .028, .056, s * .095, .335, 3.264, -.12, s * .3)), 0x2c3126)), P(at(block(.075, .1, .045, .105, .425, 3.245, -.38, .36)), cloth(0x3d4433, .1)), P(at(block(.03, .13, .03, .105, .47, 3.262, -.38, .36)), BLACK), P(at(limb([.115, .53, 3.225], [.125, .6, 3.2], .006, .005, 5)), BLACK),
    ...two(s => P(at(strap([[s * .12, .5, 2.89], [s * .14, .61, 2.93], [s * .15, .645, 3.01], [s * .15, .625, 3.1], [s * .138, .56, 3.215], [s * .11, .45, 3.283], [s * .065, .31, 3.302], [s * .03, .14, 3.285]], .046)), (x, y) => tint(0xb9ad84, .85 + .15 * (Math.floor(y * 160) & 1)))), P(at(strap([[-.125, .455, 3.285], [0, .45, 3.303], [.125, .455, 3.285]], .034)), STRAP), P(at(block(.05, .045, .02, 0, .452, 3.312, -.15)), 0xaab0b4), ...two(s => P(at(block(.056, .032, .02, s * .124, .505, 3.262, -.5)), 0xaab0b4)), P(at(new THREE.CylinderGeometry(.038, .038, .022, 14).rotateX(1.45).translate(0, .12, 3.285)), 0x9aa0a4), P(at(strap([[-.2, .06, 3.14], [-.1, .1, 3.27], [.1, .1, 3.27], [.2, .06, 3.14]], .045)), 0xa59a74),
    P(at(limb([.13, .4, 3.27], [.13, .33, 3.29], .03, .03, 10)), 0x23262a)], trunk);
  make([...two(s => P(limb([s * .1, -.05, 3.18], [s * .135, .07, 3.66], .098, .078, 14), cloth(OLIVE))), ...two(s => P(ball(.082, s * .135, .07, 3.68), cloth(OLIVE))), ...two(s => P(limb([s * .135, .07, 3.68], [s * .13, -.26, 4.02], .07, .055, 12), cloth(OLIVE))), ...two(s => P(block(.1, .012, .17, s * .125, .168, 3.55, -.25), cloth(0x3d4433, .1))), P(block(.075, .004, .1, .125, .176, 3.55, -.25), 0xe9e4d0), ...[0, 1, 2, 3].map(i => P(block(.05, .002, .006, .125, .1845 - i * .0052, 3.52 + i * .02, -.25), 0x5a5648)), ...two(s => P(block(.1, .09, .24, s * .13, -.3, 4.1), 0x15130f))], fine);

  // Arms bend at the elbow: the right hand flies with the side stick, the left holds the throttle.
  const arm = side => {
    const E = [side * .345, .235, 3.17], H = [side * .352, .405, 3.5], g = new THREE.Group(); g.position.set(...E); fine.add(g); const L = q => q.map((v, i) => v - E[i]), h = L(H);
    make([P(limb([side * .23, .545, 3.03], E, .076, .06, 14), cloth(OLIVE)), P(limb([side * .29, .395, 3.1], [side * .3, .37, 3.112], .073, .073, 14), cloth(0x4d5534, .1))], trunk).position.set(0, .02, -3.14);
    const fingers = []; for (let i = 0; i < 4; i++) { const y = h[1] + .032 - i * .021, z = h[2] + .062; fingers.push(P(limb([h[0] + side * .026, y, z - .035], [h[0] + side * .03, y - .003, z + .006], .0125, .012, 7), cloth(GLOVE, .1)), P(limb([h[0] + side * .03, y - .003, z + .006], [h[0] - side * .006, y - .004, z + .022], .012, .011, 7), cloth(GLOVE, .1)), P(limb([h[0] - side * .006, y - .004, z + .022], [h[0] - side * .024, y - .004, z + .002], .011, .009, 7), cloth(0x6b6b4c, .1))); }
    make([P(ball(.062, 0, 0, 0), cloth(OLIVE)), P(limb([0, 0, 0], h.map(v => v * .86), .062, .043, 14), cloth(OLIVE)), P(limb(h.map(v => v * .74), h.map(v => v * .95), .049, .044, 12), cloth(GLOVE, .1)), P(limb(h.map(v => v * .76), h.map(v => v * .79), .0515, .0515, 12), STRAP), P(ball(.042, h[0] + side * .012, h[1] + .002, h[2] + .02, .72, 1.05, 1.15), cloth(GLOVE, .1)), ...fingers, P(limb([h[0] - side * .012, h[1] + .036, h[2] + .02], [h[0] - side * .02, h[1] + .062, h[2] + .058], .0135, .011, 7), cloth(GLOVE, .1)),
      // What the hand holds goes with it.
      P(limb([h[0] - side * .002, h[1] - .085, h[2] + .06], [h[0] - side * .002, h[1] + .052, h[2] + .064], .02, .021, 10), BLACK), P(ball(.024, h[0] - side * .002, h[1] + .058, h[2] + .064, 1, .8, 1.15), 0x26292d), P(ball(.0085, h[0] + side * .004, h[1] + .079, h[2] + .062), side < 0 ? 0xc8281a : 0xb8bcc0)], g); return g; };
  const right = arm(-1), left = arm(1);

  // The patch on the shoulder: a lantern on a road.
  const badge = new THREE.Mesh(new THREE.CircleGeometry(.047, 20).rotateY(Math.PI / 2).rotateZ(.32).rotateY(-.14).translate(.3525, .455, 3.075), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: picture(32, 32, g => { const b = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; b('#e0b45a', 0, 0, 32, 32); g.fillStyle = '#1c2a4c'; g.beginPath(); g.arc(16, 16, 13.5, 0, 7); g.fill(); g.fillStyle = '#7a6a50'; g.beginPath(); g.moveTo(15, 18); g.lineTo(17, 18); g.lineTo(23, 28); g.lineTo(9, 28); g.fill(); b('#15100c', 12, 8, 8, 1); b('#15100c', 12, 9, 1, 9); b('#15100c', 19, 9, 1, 9); b('#15100c', 12, 17, 8, 2); b('#15100c', 15, 5, 2, 3); b('#ffb43c', 13, 9, 6, 8); b('#fff2b0', 15, 11, 2, 5); }) })); trunk.add(badge); badge.position.set(0, .02, -3.14);

  // Head: turns on the neck. The shell carries a red-and-gold band and Saint George's shield.
  const head = new THREE.Group(); head.position.set(0, .7, 3.05); fine.add(head);
  const shellMap = picture(256, 128, g => { const b = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; b('#c9cbc6', 0, 0, 256, 128); for (let i = 0; i < 260; i++) b(i % 3 ? 'rgba(40,44,50,.09)' : 'rgba(255,255,255,.14)', i * 97 % 256, i * 53 % 128, 2 + i % 6, 1); for (const x of [64, 192]) { b('#8c2f16', x - 9, 0, 18, 128); b('#e0b45a', x - 12, 0, 3, 128); b('#e0b45a', x + 9, 0, 3, 128); } for (const x of [128, 0, 256]) { g.fillStyle = '#23262b'; g.beginPath(); g.moveTo(x - 13, 40); g.lineTo(x + 13, 40); g.lineTo(x + 13, 56); g.quadraticCurveTo(x + 11, 70, x, 76); g.quadraticCurveTo(x - 11, 70, x - 13, 56); g.fill(); g.save(); g.clip(); b('#f0ead8', x - 11, 42, 22, 32); b('#b01c1c', x - 2, 42, 5, 32); b('#b01c1c', x - 11, 50, 22, 5); g.restore(); } b('rgba(30,33,38,.7)', 0, 92, 256, 2); g.fillStyle = '#23262b'; g.font = 'bold 9px monospace'; g.fillText('LANTERN', 142, 60); });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.168, 28, 20, 0, Math.PI * 2, 0, 2.2).scale(.95, 1.08, 1.13).translate(0, .215, 0), new THREE.MeshPhongMaterial({ map: shellMap, specular: 0x8a9098, shininess: 55, side: THREE.DoubleSide })); head.add(shell);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(.176, 26, 12, Math.PI / 2 - 1.22, 2.44, 1.02, .82).scale(.965, 1.08, 1.15).translate(0, .213, .004), nukeGlass(false)); head.add(visor);
  const rim2 = []; for (let i = 0; i <= 18; i++) { const a = Math.PI / 2 - 1.24 + 2.48 * i / 18; rim2.push([-Math.cos(a) * Math.sin(1.0) * .178 * .965, Math.cos(1.0) * .178 * 1.08 + .213, Math.sin(a) * Math.sin(1.0) * .178 * 1.15 + .004]); }
  make([P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim2.map(p => V(...p))), 24, .0075, 6), 0x23262b), ...two(s => P(new THREE.CylinderGeometry(.03, .034, .022, 14).rotateZ(Math.PI / 2).translate(s * .164, .225, .035), 0x3a3e44)), ...two(s => P(ball(.062, s * .128, .155, .0, .55, 1.15, 1), 0x9fa19c)), P(ball(.125, 0, .15, .03, .9, 1, .95), 0x8d684e),
    // Oxygen mask: a hard dark muzzle, its valve, and the clips that hold it to the shell.
    P(ball(.082, 0, .115, .128, .9, 1.02, 1.0), 0x3b3f38), P(ball(.05, 0, .16, .172, .78, 1.0, .75), 0x33372f), P(limb([0, .1, .185], [0, .083, .226], .04, .034, 14), 0x1c1e20), P(limb([0, .086, .219], [0, .083, .228], .037, .037, 14), 0x8d949a), ...two(s => P(strap([[s * .055, .118, .175], [s * .11, .14, .115], [s * .148, .165, .05]], .02, .008), 0x24271f)), ...two(s => P(block(.014, .036, .03, s * .15, .167, .048), 0xaab0b4)), P(limb([-.052, .09, .165], [-.105, .07, .1], .008, .008, 6), BLACK)], head);
  // The hose: ribs strung between the mask and the vest, laid out anew as the head turns.
  const RIBS = 22, hose = new THREE.InstancedMesh(P(new THREE.TorusGeometry(.0165, .0078, 6, 12), 0x2b2e2a), stuff, RIBS); fine.add(hose); const h0 = V(0, 0, 0), h1 = V(0, 0, 0), h2 = V(.13, .39, 3.29), hp = V(0, 0, 0), hd = V(0, 0, 0), one = V(1, 1, 1), FRONT = V(0, 0, 1), hq = new THREE.Quaternion(), hm = new THREE.Matrix4();

  // Screens, warning lamps and the glass with its green writing.
  const lit3 = picture(192, 96, g => { const b = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; b('#14161a', 0, 0, 192, 96); for (const x of [10, 126]) { b('#2c3036', x - 4, 22, 64, 64); b('#04140a', x, 26, 56, 56); for (let i = 0; i < 5; i++) { b('#7a8088', x + 4 + i * 11, 22, 6, 3); b('#7a8088', x + 4 + i * 11, 84, 6, 3); } } g.strokeStyle = '#4dff8c'; g.lineWidth = 1; for (const r of [8, 17, 26]) { g.beginPath(); g.arc(38, 78, r * 1.8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } g.beginPath(); g.moveTo(38, 78); g.lineTo(52, 34); g.stroke(); b('#ff5038', 44, 46, 4, 4); b('#d8ffe0', 24, 54, 3, 3); b('#0b3a5a', 128, 28, 52, 24); b('#5a3c1c', 128, 52, 52, 28); b('#f4f4e8', 136, 52, 36, 1); b('#ffd24a', 146, 53, 16, 2); for (const y of [36, 44, 60, 68]) b('#f4f4e8', 148, y, 12, 1); b('#2c3036', 74, 26, 44, 26); b('#062010', 77, 29, 38, 20); for (let i = 0; i < 4; i++) b('#63ff9a', 80, 32 + i * 4, 12 + i * 37 % 20, 2); for (const [x, y] of [[84, 66], [108, 66]]) { g.fillStyle = '#e8e4cc'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#0a0b0c'; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill(); b('#ffb640', x, y - 6, 1, 7); } for (let i = 0; i < 12; i++) b(['#ffb03a', '#3a3226', '#ff4a30', '#2a3a2c'][i % 4], 14 + i * 14, 8, 9, 6); });
  const shelf = picture(32, 128, g => { g.fillStyle = '#24272b'; g.fillRect(0, 0, 32, 128); for (let y = 4; y < 124; y += 15) { g.fillStyle = '#33373c'; g.fillRect(3, y, 26, 12); for (let i = 0; i < 4; i++) { g.fillStyle = (y + i * 7) % 5 ? '#aeb2b4' : y % 2 ? '#ffb03a' : '#5cff96'; g.fillRect(6 + i * 6, y + 4, 2, 3); } } });
  const screenMat = new THREE.MeshBasicMaterial({ map: lit3, fog: false }), shelfMat = new THREE.MeshBasicMaterial({ map: shelf, fog: false }), panel = new THREE.Mesh(new THREE.PlaneGeometry(.74, .38).rotateY(Math.PI).rotateX(-.18).translate(0, .3, 4.272), screenMat); fine.add(panel); fine.add(new THREE.Mesh(mergeGeometries(two(s => new THREE.PlaneGeometry(.126, 1.0).rotateX(-Math.PI / 2).translate(s * .36, .1625, 3.65))), shelfMat));
  const hudU = { uK: { value: 1 }, uTime: { value: 0 } }, hud = new THREE.Mesh(new THREE.PlaneGeometry(.25, .28).rotateY(Math.PI).rotateX(.5).translate(0, .755, 4.36), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: hudU, vertexShader: 'varying vec2 vS; void main(){ vS = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK, uTime; varying vec2 vS; float bar(float d, float w){ return smoothstep(w, w * .4, abs(d)); } void main(){ vec2 q = vS * 2.0 - 1.0; float e = max(abs(q.x), abs(q.y)), k = 0.0; float c = length(q - vec2(0.0, -.1)); k += bar(c - .16, .03) + bar(q.y + .1, .025) * step(.16, abs(q.x)) * step(abs(q.x), .34); for (int i = -1; i < 3; i++) { float y = q.y - float(i) * .36 + .28 - fract(uTime * .15) * .36; k += bar(y, .022) * step(.3, abs(q.x)) * step(abs(q.x), .62); } k += bar(abs(q.x) - .78, .02) * step(abs(q.y), .6) + step(.78, abs(q.x)) * step(abs(q.x), .86) * step(abs(q.y), .6) * step(.6, fract(q.y * 7.0 + uTime * sign(q.x)));
      vec3 col = mix(vec3(.55, .8, .75), vec3(.25, 1.6, .55), min(1.0, k)); gl_FragColor = vec4(col, max(min(1.0, k) * .8, .09 + .5 * smoothstep(.93, .99, e)) * uK);\n#include <colorspace_fragment>\n}` })); hud.renderOrder = 67; fine.add(hud); make([...two(s => P(limb([s * .135, .58, 4.5], [s * .13, .87, 4.3], .008, .007, 6), BLACK))], fine);

  const turns = V(0, 0, 0);
  return {
    group, fine,
    // roll: how fast the jet is banking; look: where the camera sits in the jet's own space
    live(t, near, night, roll, look, from, until) {
      fine.visible = near; plain.visible = !near; glow.uGlow.value = .55 * night; if (!near) return; hudU.uTime.value = t; hudU.uK.value = .85; screenMat.color.setScalar(1.05 - .25 * night); shelfMat.color.setScalar(.75 - .45 * night); group.localToWorld(glow.uPanel.value.set(0, .42, 4.1));
      const breath = Math.sin(t * 2.6), see = smooth(t, from + .28, from + .55) * (1 - smooth(t, until - .32, until - .08)), nod = Math.sin(clamp((t - from - .66) / .34, 0, 1) * Math.PI), to = clamp(Math.atan2(look.x, look.z - 3.05), -1.05, 1.05);
      trunk.scale.set(1 + breath * .006, 1 + breath * .005, 1 + breath * .014); trunk.rotation.set(0, see * to * .08, 0); turns.set(.16 + Math.sin(t * 1.9) * .015 - see * .24 + nod * .22, -.16 + Math.sin(t * 1.3) * .03 + see * (to * .97 + .16), -.05 * see + clamp(roll * .1, -.12, .12)); head.rotation.set(turns.x, turns.y, turns.z, 'YXZ'); head.position.y = .7 + breath * .002;
      right.rotation.set(Math.sin(t * 5.1) * .008 - .02, 0, clamp(-roll * .16, -.12, .12) + Math.sin(t * 7.3) * .01); const push = smooth(t, until - .5, until); left.rotation.set(-.03 * push + Math.sin(t * 2.1) * .006, 0, 0); left.position.z = 3.17 + push * .035;
      head.updateMatrix(); h0.set(0, .078, .232).applyMatrix4(head.matrix); h1.set(h0.x * .7 + .02, .5, Math.max(3.42, h0.z + .05)); for (let i = 0; i < RIBS; i++) { const k = i / (RIBS - 1), a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k; hp.set(0, 0, 0).addScaledVector(h0, a).addScaledVector(h1, b).addScaledVector(h2, c); hd.set(0, 0, 0).addScaledVector(h0, k - 1).addScaledVector(h1, 1 - 2 * k).addScaledVector(h2, k).normalize(); hose.setMatrixAt(i, hm.compose(hp, hq.setFromUnitVectors(FRONT, hd), one)); } hose.instanceMatrix.needsUpdate = true;
    }
  };
}
const nukeGlow = () => nukeShow.glow ||= canvasTexture(64, (g, s) => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, '#fff'); l.addColorStop(.2, 'rgba(255,255,255,.55)'); l.addColorStop(.5, 'rgba(255,255,255,.12)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, s, s); });

// ----- The cloud -----
// Smoke with real depth: for each point of a small picture (a few hundred lines high) a ray is followed through the cloud's
// shape, roughened with billows from a little block of noise. The picture is then laid into the world, hidden by what stands before it.
function buildNukeCloud() {
  const N = 64, block = new THREE.WebGL3DRenderTarget(N, N, N, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType }); Object.assign(block.texture, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, generateMipmaps: false });
  const flat = 'varying vec2 vS; void main(){ vS = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', stage = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; stage.add(quad);
  const kiln = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uZ: { value: 0 } }, vertexShader: flat, fragmentShader: `uniform float uZ; varying vec2 vS;
    vec3 h3(vec3 p, float n){ p = mod(p, n); p = fract(p * vec3(.1031, .1030, .0973) + .13); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float dome(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i; float d = 9.0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(x, y, z), q = o + h3(i + o, n) - f; d = min(d, dot(q, q)); } return 1.0 - min(1.0, d); }
    void main(){ vec3 p = vec3(vS, uZ); float a = dome(p, 4.0), b = dome(p + .37, 8.0), c = dome(p + .71, 16.0), d = dome(p + .13, 32.0); gl_FragColor = vec4((a * .52 + b * .29 + c * .19 - .42) / .48, (b * .5 + c * .3 + d * .2 - .42) / .48, a, 1.0); }` });
  let baked = false; const bake = () => { if (baked) return; baked = true; const was = renderer.getRenderTarget(); quad.material = kiln; for (let i = 0; i < N; i++) { kiln.uniforms.uZ.value = (i + .5) / N; renderer.setRenderTarget(block, i); renderer.render(stage, screenCamera); } renderer.setRenderTarget(was); quad.material = smoke; };
  const v3 = () => ({ value: V(0, 0, 0) }), f1 = (x = 0) => ({ value: x }), u = { tN: { value: block.texture }, uEye: v3(), uTurn: { value: new THREE.Matrix3() }, uLens: { value: new THREE.Vector2() }, uSun: { value: V(0, 1, 0) }, uSunC: v3(), uUp: v3(), uDown: v3(), uHaze: v3(), uAge: f1(), uH: f1(), uR: f1(), uA: f1(), uRoll: f1(), uStem: f1(), uClimb: f1(), uGrow: f1(1), uSkirt: { value: new THREE.Vector4() }, uRing: { value: new THREE.Vector4() }, uCollar: { value: new THREE.Vector4() }, uHeat: f1(), uGone: f1(), uBlow: f1(), uFar: f1(400), uThick: f1(1), uLift: f1(-60) };
  const smoke = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'out vec2 vS; void main(){ vS = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp sampler3D;
    uniform sampler3D tN; uniform vec3 uEye, uSun, uSunC, uUp, uDown, uHaze; uniform mat3 uTurn; uniform vec2 uLens; uniform float uAge, uH, uR, uA, uRoll, uStem, uClimb, uGrow, uHeat, uGone, uBlow, uFar, uThick, uLift; uniform vec4 uSkirt, uRing, uCollar;
    in vec2 vS; layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oDep;
    float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * .25; }
    float cap(vec2 q){ vec2 c = vec2(q.x - uR, q.y - uH); c.y *= c.y > 0.0 ? 1.1 : 1.3; float t = length(c) - uA; float d = (length(vec2(q.x / (uR + uA * .45), (q.y - uH - uA * .1) / (uA * (q.y > uH + uA * .1 ? 1.5 : .55)))) - 1.0) * uA; return smin(t, d, uA * .5); }
    float stem(vec2 q){ float r = uStem * (.8 + 1.7 * exp(-max(q.y, 0.0) / (uStem * .9)) + 1.5 * smoothstep(uH - uA * 2.6, uH - uA * .2, q.y)); return max(q.x - r, q.y - uH); }
    float skirt(vec2 q){ vec2 c = vec2(max(0.0, abs(q.x - uSkirt.x) - uSkirt.x * .16), q.y - 1.0); c.y *= 1.5; return length(c) - uSkirt.y; }
    vec3 lean(vec3 p){ float k = p.y / 120.0; p.x -= uBlow * k * k * .8; p.z -= uBlow * k * .35; return p; }
    float rings(vec2 q){ return min(length((q - uRing.xy) * vec2(1.0, 2.4)) - uRing.z, length((q - uCollar.xy) * vec2(1.0, 2.0)) - uCollar.z); }
    // The billows: carried round the ring as it rolls, and up the stem. Bumps are near 1, the creases between them near 0.
    vec4 grain(vec3 p, vec2 q, float kCap, float kLow, bool fine){
      vec2 dir = p.xz / max(q.x, .01); vec4 n = vec4(0.0);
      if (kCap > .01) {                                // two rolls taken in turn, each let go before it is wound too tight
        float turns = uRoll / 1.3, w1 = 1.0 - abs(fract(turns) * 2.0 - 1.0), w2 = 1.0 - w1; vec2 v = vec2(q.x - uR, q.y - uH), m = vec2(0.0);
        for (int i = 0; i < 2; i++) { float k = i == 0 ? w1 : w2; if (k < .04) continue; float a = (fract(turns + float(i) * .5) - .5) * 1.3 * smoothstep(0.0, uR * .8, q.x), c = cos(a), s = sin(a); vec2 r = vec2(c * v.x - s * v.y, s * v.x + c * v.y); vec3 w = vec3(dir * (uR + r.x), r.y).xzy / uGrow + float(i) * 23.0 + floor(turns + float(i) * .5) * 11.0; m += k * vec2(textureLod(tN, w * .0105, 0.0).r, fine ? textureLod(tN, w * .035 + .3, 0.0).g : .5); }
        n.xy += kCap * clamp(.55 + (m - .55) / sqrt(w1 * w1 + w2 * w2), 0.0, 1.1); }
      if (kCap < .99) { vec3 w = mix(vec3(p.x, p.y * .62 - uClimb, p.z) * .0165, vec3(dir * q.x * uSkirt.w, p.y * uSkirt.w - uAge * .8).xzy * .015, kLow); n += (1.0 - kCap) * vec4(textureLod(tN, w, 0.0).r, fine ? textureLod(tN, w * 3.1, 0.0).g : .5, 0.0, 0.0); }
      return n; }
    vec3 fire(float t){ t = clamp(t, 0.0, 1.6); return vec3(3.2 * t * t + .25 * t, 2.3 * t * t * t, 1.5 * t * t * t * t * t); }
    void main(){
      vec3 rd = normalize(uTurn * vec3((vS * 2.0 - 1.0) * uLens, -1.0)), ro = uEye; float dither = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
      // Only the part of the ray inside a tall drum round the cloud.
      float B = max(uR + uA * 1.4, max(uSkirt.x * 1.2 + uSkirt.y, max(uRing.x + uRing.z, uCollar.x + uCollar.z))) + uBlow * 1.6 + 4.0, top = max(uH + uA * 1.45, uRing.y + uRing.z) + 4.0, a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - B * B, h = b * b - a * c;
      oCol = vec4(0.0); oDep = vec4(2000.0); if (h < 0.0) return; h = sqrt(h); float t0 = max((-b - h) / a, .5), t1 = (-b + h) / a, y0 = (-15.0 - ro.y) / rd.y, y1 = (top - ro.y) / rd.y; t0 = max(t0, min(y0, y1)); t1 = min(t1, max(y0, y1)); if (t1 <= t0) return;
      float t = t0 + dither * 1.2, clear = 1.0, depth = 2000.0; vec3 col = vec3(0.0); float amp = uA * .8, least = max(1.0, (t0 + 40.0) * .0045) * (1.0 + uA * .01);
      for (int i = 0; i < 84; i++) {
        if (t > t1 || clear < .03) break;
        vec3 p = lean(ro + rd * t); vec2 q = vec2(length(p.xz), p.y); float floorY = q.x < 52.0 ? -15.0 * (1.0 - q.x * q.x / 2704.0) : 0.0;
        float dc = cap(q), ds = stem(q), dk = skirt(q), dr = rings(q), lowA = uStem * .5, skA = uSkirt.y * 1.1, body = min(smin(dc, ds, uA * .5) - amp * .62, dk - skA * .75), d = min(body, dr);
        if (q.y < floorY - 1.0) break;
        if (d > .0) { t += max(d * .85, least); continue; }
        float step = least * 1.25;
        if (dr < 0.0) { vec4 w = textureLod(tN, vec3(p.x, p.y * 1.6 + uAge * .7, p.z) * .015, 0.0); float thin = clamp(-dr / 6.0 - (1.0 - w.r) * 1.15 + .12, 0.0, 1.0) * (.35 + .65 * w.g) * mix(uCollar.w, uRing.w, smoothstep(-1.0, 1.0, q.y - (uRing.y + uCollar.y) * .5)), al = 1.0 - exp(-thin * step * .17); vec3 white = uSunC * .8 + uUp * .9 + fire(uHeat) * .3; col += clear * al * white; clear *= 1.0 - al; }
        if (body < 0.0) {
          float up = smin(dc, ds, uA * .5), kCap = smoothstep(uA * .25, -uA * .25, dc - ds), kLow = smoothstep(4.0, -4.0, dk - up); if (dk < up - 4.0) kCap = 0.0;
          vec4 g = grain(p, q, kCap, kLow, true); float n = g.x * .7 + g.y * .3, A = mix(mix(lowA, amp, kCap), skA, kLow), s = min(up, dk) - A * (n * 1.5 - .5) + uGone * (.35 + 1.2 * (1.0 - g.x));
          if (s < 0.0) {
            vec3 l = uSun; float e = A * .5; vec3 pl = p + l * e; vec2 ql = vec2(length(pl.xz), pl.y); float nl = grain(pl, ql, kCap, kLow, false).x, sl = min(smin(cap(ql), stem(ql), uA * .5), skirt(ql)) - A * (nl * 1.05 - .5 + .45 * g.y) + uGone * (.35 + 1.2 * (1.0 - nl));
            float lit = smoothstep(-.35, .9, (sl - s) / e); vec3 pf = p + l * uA * 1.3; float block = max(0.0, -cap(vec2(length(pf.xz), pf.y))); lit *= mix(.06, 1.0, exp(-block * .085));
            float crease = smoothstep(.22, .72, n), high = clamp(p.y / (uH + uA), 0.0, 1.0);
            vec3 soot = mix(vec3(.17, .125, .10), vec3(.56, .49, .42), smoothstep(1.5, 16.0, uAge + high * 7.0 - 3.0) * (.55 + .45 * high)); soot = mix(soot, vec3(.29, .21, .14), kLow * .85); soot *= .5 + .65 * g.y;
            vec3 light = uSunC * lit + mix(uDown, uUp, .35 + .65 * high) * (.12 + .88 * crease) * (1.0 - .45 * smoothstep(0.0, uA * 1.6, block));
            vec2 v = vec2(q.x - uR * .8, q.y - uH + uA * .25) / uA; float core = exp(-dot(v, v) * .8), under = kCap * smoothstep(.5, -.7, (q.y - uH) / uA) * smoothstep(uR + uA, uR * .3, q.x), glow = uHeat * (1.6 + 1.0 * core + .7 * under + .5 * (1.0 - kCap) * smoothstep(uH - uA * 3.0, uH, q.y)) - n * (1.5 - uHeat * .6) + .28 * min(1.0, uHeat * 6.0);
            light += vec3(1.5, .46, .1) * uHeat * (.35 + 1.5 * core + 1.6 * under) * (.3 + .7 * crease);
            vec3 here = soot * light + fire(glow * (1.0 - kLow * .75)) * (1.0 - .6 * kLow);
            float dense = clamp(-s / 2.5, 0.0, 1.0) * uThick * mix(1.0, uSkirt.z, kLow) * smoothstep(2.0, 14.0, t) * smoothstep(uLift, uLift + 26.0, p.y), al = 1.0 - exp(-dense * step * .42); if (dense < .5) step *= .7;
            col += clear * al * here; clear *= 1.0 - al; if (clear < .55 && depth > 1999.0) depth = t;
          } else step = max(step * .8, s * .55);
        }
        t += step;
      }
      float al = 1.0 - clear; if (al < .02) return; if (clear < .05) al = 1.0; float dist = min(depth, t); col = mix(col, uHaze * al, 1.0 - exp(-dist / uFar)); col = col / (1.0 + max(0.0, max(col.r, max(col.g, col.b)) - 1.0) * .35);
      oCol = vec4(col, al); oDep = vec4(depth, 0.0, 0.0, 1.0); }` });
  // Laid into the world: first its colour, then its depth, so that plants and people behind it stay hidden.
  const pic = { tCol: { value: null }, tDep: { value: null }, uTurn: u.uTurn, uLens: u.uLens, uNF: { value: new THREE.Vector2(.1, 900) } }, lay = extra => { const m = new THREE.Mesh(quad.geometry, new THREE.ShaderMaterial({ transparent: true, depthTest: true, uniforms: pic, vertexShader: 'varying vec2 vS; void main(){ vS = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', ...extra })); m.frustumCulled = false; return m; };
  const deep = 'float ndc(float d){ float z = max(.2, d / length(vec3((vS * 2.0 - 1.0) * uLens, 1.0))); return .5 + .5 * ((uNF.y + uNF.x) - 2.0 * uNF.y * uNF.x / z) / (uNF.y - uNF.x); }', head = `uniform sampler2D tCol, tDep; uniform vec2 uLens, uNF; varying vec2 vS; ${deep}`;
  const over = lay({ depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fragmentShader: `${head} void main(){ vec2 o = .4 / vec2(textureSize(tCol, 0)); vec4 c = .25 * (texture2D(tCol, vS + o) + texture2D(tCol, vS - o) + texture2D(tCol, vS + vec2(o.x, -o.y)) + texture2D(tCol, vS + vec2(-o.x, o.y))); if (c.a < .01) discard; float d = texture2D(tDep, vS).r; gl_FragDepth = min(.99999, ndc(min(d, 880.0))); gl_FragColor = c;\n#include <colorspace_fragment>\n}` }), mask = lay({ depthWrite: true, colorWrite: false, fragmentShader: `${head} void main(){ if (texture2D(tCol, vS).a < .6) discard; float d = texture2D(tDep, vS).r; if (d > 1500.0) discard; gl_FragDepth = min(.99999, ndc(d)); gl_FragColor = vec4(0.0); }` });
  over.renderOrder = 70; mask.renderOrder = 71; const LINES = [150, 200, 250]; let target = null;
  const eye = V(0, 0, 0), m4 = new THREE.Matrix4();
  return {
    over, mask, u, bake, warm: () => { bake(); quad.material = smoke; return [stage]; },
    show(on) { over.visible = mask.visible = on; },
    render() {                                         // before the world is drawn, with the finished camera
      const lines = LINES[quality], h = Math.min(lines, innerHeight), w = Math.round(h * camera.aspect); if (!target || target.width !== w || target.height !== h) { target?.dispose(); target = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, depthBuffer: false }); target.textures[1].minFilter = target.textures[1].magFilter = THREE.NearestFilter; pic.tCol.value = target.textures[0]; pic.tDep.value = target.textures[1]; }
      camera.updateMatrixWorld(); const e = camera.projectionMatrix.elements; u.uLens.value.set(1 / e[0], 1 / e[5]); u.uTurn.value.setFromMatrix4(camera.matrixWorld); u.uEye.value.setFromMatrixPosition(camera.matrixWorld); u.uEye.value.x -= NUKE.x; u.uEye.value.z -= NUKE.z; pic.uNF.value.set(camera.near, camera.far);
      const was = renderer.getRenderTarget(); quad.material = smoke; renderer.setRenderTarget(target); renderer.render(stage, screenCamera); renderer.setRenderTarget(was);
    },
    rest() { target?.dispose(); target = null; }
  };
}

// ----- What races over the ground, the pale shell in the air, and the ash afterwards -----
function buildNukeAir() {
  const group = new THREE.Group(), look = { uTime: { value: 0 }, uWave: { value: 0 }, uK: { value: 0 }, uLit: { value: V(1, 1, 1) }, uHot: { value: 0 }, uHaze: { value: scene.fog.color }, uFar: { value: 400 }, uFrom: { value: new THREE.Vector2(NUKE.x, NUKE.z) }, uTurnTo: { value: V(0, 1, 0) } };
  // The wall of dust: three curtains, one behind the other, each a ring of billows higher at its crest.
  const pos = [], id = [], SEG = 180, UPS = 7; for (let l = 0; l < 3; l++) for (let i = 0; i <= SEG; i++) for (let j = 0; j <= UPS; j++) pos.push(i / SEG, j / UPS, l); for (let l = 0; l < 3; l++) for (let i = 0; i < SEG; i++) for (let j = 0; j < UPS; j++) { const a = l * (SEG + 1) * (UPS + 1) + i * (UPS + 1) + j, b = a + UPS + 1; id.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(id);
  const wall = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...HILLS, ...look },
    vertexShader: `#include <hills>
      uniform float uWave, uTime; uniform vec2 uFrom; varying vec3 vQ, vW; varying float vL, vA; ${NOISE} void main(){ float a = position.x * 6.28319, l = position.z, y = position.y, r = max(2.0, uWave - l * (7.0 + uWave * .02)); vec2 d = vec2(cos(a), sin(a)); float lump = noise(vec2(a * 14.0 + l * 7.0, uTime * .7)) , high = (15.0 + min(uWave * .06, 12.0)) * (.6 + .8 * lump) * (1.0 - l * .12);
        float bow = sin(y * 2.6) * (4.0 + lump * 4.0) - y * y * 5.0; vec4 w = vec4(uFrom.x + d.x * (r + bow), y * high - 1.0, uFrom.y + d.y * (r + bow), 1.0); w.y += hillAt(w.xyz).x; vW = w.xyz; vQ = vec3(a * r, y, y * high); vA = a; vL = l; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uWave, uK, uHot, uFar; uniform vec3 uLit, uHaze, uTurnTo; varying vec3 vQ, vW; varying float vL, vA; ${NOISE}
      float puff(vec2 p){ float s = 0.0, a = .5; for (int i = 0; i < 4; i++) { s += a * abs(noise(p) * 2.0 - 1.0); p = p * 2.07 + 3.1; a *= .5; } return min(1.0, s * 1.7); }
      void main(){ vec2 q = vec2(vQ.x * .075 + vL * 9.0, vQ.z * .1 + vL * 3.0 - uTime * .5); q += (noise(q * .6 + uTime * .2) - .5) * .5; float n = puff(q), n2 = puff(q + vec2(uTurnTo.x > 0.0 ? .22 : -.22, .3)); float edge = 1.0 - smoothstep(.55, .9, vQ.y * vQ.y + (.7 - n) * .55), foot = smoothstep(-.02, .1, vQ.y); float lit = clamp(.55 + (n - n2) * 2.4 + vQ.y * .35, .15, 1.25);
        vec3 c = mix(vec3(.15, .10, .06), vec3(.56, .43, .30), n * n * .7 + vQ.y * .25) * uLit * lit + vec3(1.0, .30, .05) * uHot * (.12 + .9 * smoothstep(.6, .2, vQ.y)) * n; float far = distance(vW, cameraPosition); c = mix(c, uHaze, 1.0 - exp(-far / uFar)); gl_FragColor = vec4(c, clamp(edge * foot * (.8 + .5 * n), 0.0, .97) * uK);\n#include <colorspace_fragment>\n}` })); wall.renderOrder = 73;
  // Damp air turned to mist for a moment behind the shock: a great pale dome.
  const domeU = { uK: { value: 0 }, uLit: look.uLit, uTime: look.uTime }, dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI * .56), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: domeU, vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); w.w = 1.0; vW = w.xyz; vN = position; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uK, uTime; uniform vec3 uLit; varying vec3 vN, vW; ${NOISE} void main(){ vec3 n = normalize(vN); float e = 1.0 - abs(dot(n, normalize(cameraPosition - vW))), a = atan(n.z, n.x), m = noise(vec2(a * 5.0, n.y * 9.0)) * .6 + noise(vec2(a * 13.0, n.y * 26.0)) * .4; float k = (.05 + pow(e, 2.6)) * (.55 + .6 * m) * smoothstep(.98, .55, n.y) * uK; gl_FragColor = vec4(uLit * 1.15 + .05, min(.85, k));\n#include <colorspace_fragment>\n}` })); dome.renderOrder = 74; dome.position.set(NUKE.x, 0, NUKE.z);
  // Ash and a few sparks, in a box of air that goes with the viewer.
  const flakes = [], some = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(5); for (let i = 0; i < 420; i++) flakes.push(some(), some(), some()); const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(flakes, 3));
  const ashU = { uTime: look.uTime, uK: { value: 0 }, uLit: look.uLit, uHigh: { value: 600 }, uHot: { value: 0 } }, ash = new THREE.Points(ag, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: ashU, vertexShader: `uniform float uTime, uHigh; varying float vS, vA; void main(){ float k = fract(position.x * 57.0); vec3 p = position * 26.0 + vec3(uTime * 1.1 + sin(uTime * .9 + position.y * 40.0) * .8, -uTime * (.7 + k * .9), uTime * .5 + cos(uTime * .7 + position.x * 40.0) * .8); p = mod(p - cameraPosition, 26.0) - 13.0; vA = smoothstep(13.0, 8.0, length(p)) * smoothstep(.6, 1.6, length(p)); vS = k; vec4 v = viewMatrix * vec4(p + cameraPosition, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, (.022 + .035 * fract(k * 7.0)) * uHigh * projectionMatrix[1][1] * .5 / -v.z); }`,
    fragmentShader: 'uniform float uK, uHot; uniform vec3 uLit; varying float vS, vA; void main(){ vec2 q = abs(gl_PointCoord - .5); if (q.x + q.y * (.6 + vS) > .5) discard; bool spark = vS > .9; gl_FragColor = vec4(spark ? vec3(2.0, .6, .12) * uHot + .05 : uLit * (.32 + .3 * vS), vA * uK);\n#include <colorspace_fragment>\n}' })); ash.renderOrder = 75;
  // Shreds of cloud that rush past the jet.
  const wisps = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTint: { value: new THREE.Color() }, uK: { value: 0 } }, vertexShader: 'varying vec2 vS; varying float vI; void main(){ vS = uv; vI = float(gl_InstanceID); vec4 v = viewMatrix * vec4(instanceMatrix[3].xyz, 1.0); v.xy += position.xy * vec2(instanceMatrix[0][0], instanceMatrix[1][1]); gl_Position = projectionMatrix * v; }', fragmentShader: `uniform vec3 uTint; uniform float uK; varying vec2 vS; varying float vI; ${NOISE} void main(){ vec2 q = vS * 2.0 - 1.0; float n = noise(vS * vec2(5.0, 3.0) + vI * 7.3) * .6 + noise(vS * vec2(13.0, 8.0) + vI) * .4; gl_FragColor = vec4(uTint, smoothstep(.35, .9, n * (1.15 - dot(q, q))) * uK);\n#include <colorspace_fragment>\n}` }), 16); wisps.renderOrder = 69;
  for (const m of [wall, dome, ash, wisps]) { m.frustumCulled = false; m.visible = false; group.add(m); } return { group, wall, look, dome, domeU, ash, ashU, wisps };
}

// ----- The film -----
function buildNukeShow() {
  const J = buildNukeJet(), C = buildNukeCloud(), S = buildNukeAir(), { jet, bomb } = J, stage = new THREE.Group(); stage.add(jet, bomb, S.group, C.over, C.mask); scene.add(stage);
  const style = document.createElement('style'); style.textContent = `#nukefilm{position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden} #nukefilm i{position:absolute;left:0;right:0;height:9vh;background:#000;display:none} #nukefilm i:first-child{top:0} #nukefilm i:nth-child(2){bottom:0} #nukefilm b{position:absolute;inset:0;opacity:0} body.nukefilm #nukefilm i{display:block}
    ${['.hud', '#health', '#armour', '#boss', '#fps', '.bar', '.say', '.tag', '#touch', '#prompt', '#party', '#rank', '#aim', '#note', '#decree', '#glare', '#typed', '#banner', '#msg'].map(s => 'body.nukefilm ' + s).join()}{visibility:hidden!important}`; document.head.append(style);
  const veil = document.createElement('div'); veil.id = 'nukefilm'; veil.innerHTML = '<i></i><i></i><b></b><b></b>'; document.body.append(veil); const [, , dust, white] = veil.children;
  const D = V(Math.sin(NUKE.way), 0, Math.cos(NUKE.way)), L = V(D.z, 0, -D.x), zero = V(NUKE.x, 0, NUKE.z), a = V(0, 0, 0), look = V(0, 0, 0), at = V(0, 0, 0), t3 = V(0, 0, 0), bombAt = V(0, 0, 0), HIGH = 95, FALL = NUKE.hit - NUKE.drop, SPEED = 78, BACK = 89, lamp = candleLights[0], lampColor = new THREE.Color(0xff9a3c), tone = new THREE.Color(), fogTo = new THREE.Color(), was = { lamp: false };
  const from = (o, base, along, left, up) => o.copy(base).addScaledVector(D, along).addScaledVector(L, left).setY(base.y + up), inJet = (o, x, y, z) => jet.localToWorld(o.set(x, y, z));
  const TOWN = { x: -128, z: 24 }, PASS = 1.18;        // the first shot: over Brackenford's market
  // Where the jet is. Its first pass, over the second town, is only for the first shot.
  function fly(t) {
    if (t < 1.9) { const s = (t - PASS) * 150; at.set(TOWN.x, 34 + rise(TOWN.x, TOWN.z), TOWN.z).addScaledVector(D, s).addScaledVector(L, -30); jet.position.copy(at); jet.rotation.set(-.03, NUKE.way, .16 + .35 * smooth(t, 1.2, 1.9)); }
    else { const s = -BACK + (t - NUKE.drop) * SPEED, after = Math.max(0, t - NUKE.drop - .25), roll = -.5 * (1 - smooth(t, 2.1, 3.5)) + Math.sin(t * 1.7) * .02 + after * after * 1.5; from(jet.position, zero, s + after * 22, -after * after * 16, HIGH + after * after * 13); jet.rotation.set(-.02 - Math.min(.75, after * .5) + Math.sin(t * 2.3) * .006, NUKE.way - after * after * .22, Math.min(1.35, roll)); }
    const k = Math.min(1, (t < 1.9 ? 1 : .55 + .45 * smooth(t, 4.6, 5))); J.burn.uK.value = k; J.burn.uTime.value = t; J.pull.uK.value = t < 1.9 ? .35 : .5 * (1 - smooth(t, 2.2, 3.2)) + .95 * smooth(t, 4.8, 5.2); J.wake.uK.value = t < 1.9 ? 1 : .4 + .6 * J.pull.uK.value;
    J.lamps.forEach((l, i) => l.scale.setScalar(i < 2 ? .9 : .2 + .9 * smooth(Math.sin(t * 6), .7, 1))); jet.updateMatrixWorld();
  }
  const rolling = t => .5 * (smooth(t + .1, 2.1, 3.5) - smooth(t - .1, 2.1, 3.5)) / .2 + Math.cos(t * 1.7) * .034 + .35 * Math.sin(t * 6.1);
  const K = .85, slowed = q => (1 - Math.exp(-K * q)) / (1 - Math.exp(-K * FALL)); let fell = V(0, 0, 0);
  function drop(t) {
    const q = clamp(t - NUKE.drop, 0, FALL); if (t < NUKE.drop) { inJet(bomb.position, 0, -1.86, -.6); bomb.quaternion.copy(jet.quaternion); return; }
    const y0 = HIGH - 1.86, f = q / FALL; from(bomb.position, zero, -BACK - .6 + (BACK + .6) * slowed(q), 0, y0 + (1.5 - y0) * f * f); const vx = (BACK + .6) * K * Math.exp(-K * q) / (1 - Math.exp(-K * FALL)), vy = -2 * (y0 - 1.5) * q / FALL / FALL; bomb.rotation.set(Math.atan2(-vy, vx) * .92 + Math.sin(q * 5) * .05 * Math.exp(-q * .6), NUKE.way + Math.cos(q * 4.3) * .04 * Math.exp(-q * .6), q * 1.3); fell.copy(D).multiplyScalar(vx).setY(vy).normalize();
  }
  const FAR = { x: -246, y: 26, z: 74 }, NEAR = { x: 112, y: 17, z: 78 }, CUT = NUKE.cut;
  const CLOSE = 3.02, RELEASE = 4.4;                   // the pilot fills the picture between these
  function shoot(t) {                                  // seven shots; returns the lens
    if (t < 1.9) { a.set(TOWN.x + 3, 2.1, TOWN.z + .5); a.y += rise(a.x, a.z); const k = smooth(t, .2, 1.9); at.copy(jet.position).addScaledVector(D, -10 * k); const near = at.distanceTo(a); look.copy(at); look.y -= near * .1 * (1 - smooth(t, .7, 1.2)); return 58 + 10 * smooth(t, .8, 1.3); }
    if (t < CLOSE) { const k = (t - 1.9) / (CLOSE - 1.9) * .62, e = smooth(k, 0, 1); from(a, jet.position, 12 - 19 * e, 11.5 - 1.5 * Math.sin(k * 3.1), 4.4 - 3.4 * e); from(look, jet.position, 1.2 - 2 * e, 0, -.5 + .5 * e); return 46 - 4 * e; }
    if (t < RELEASE) { const e = smooth(t, CLOSE - .1, RELEASE + .1); inJet(a, 1.2 + .22 * Math.sin(e * 3.1), 1.36 + .24 * e, 4.62 - 1.75 * e); inJet(look, .03 - .1 * e, .7 - .06 * e, 3.24 + .46 * e); return 42 + 5 * e; }
    if (t < 5.75) { const k = (t - 4.35) / 1.4, s = -BACK + (Math.min(t, 4.75) - NUKE.drop) * SPEED + Math.max(0, t - 4.75) * 60; from(a, zero, s - 11.5 + 2 * k, 6, HIGH - 5 - 5 * k * k); from(look, a, 0, 0, 0); look.lerpVectors(jet.position, bomb.position, .5 + .5 * smooth(t, 4.7, 5.3)); return 58; }
    if (t < 7.7) { const k = (t - 5.75) / 1.95; a.copy(bomb.position).addScaledVector(D, -5.4 + .6 * k).addScaledVector(L, 2.3 - .9 * k); a.y += 2.1 + k * 1.6; look.copy(bomb.position).addScaledVector(D, 9); look.y -= 1.6 + 4.4 * k; return 58 + 8 * k; }
    if (t < NUKE.hit + .28) { a.set(-1.7, 1.5, -7.5); look.copy(bomb.position); look.y = 4 + look.y * .5; return 64; }
    if (t < CUT) { const k = (t - NUKE.hit) / (CUT - NUKE.hit); a.set(FAR.x + 8 * k, FAR.y + 5 * k, FAR.z - 5 * k); look.copy(zero).setY(24 + 42 * smooth(k, .05, 1)); return 48 + 8 * k; }
    { const k = (t - CUT) / (NUKE.free - CUT); a.set(NEAR.x - 12 * k, NEAR.y + 2 * k, NEAR.z + 5 * k); a.y += rise(a.x, a.z); look.copy(zero).setY(62 + 40 * smooth(k, 0, 1)); return 80 + 5 * k; }
  }
  // ----- Light: the fireball outshines the sun, then the land lies under brown haze -----
  const heatOf = u => u < 0 ? 0 : Math.exp(-u / 3.6);
  function weather(t, film) {
    const u = t - NUKE.hit, out = !mine.cave && !indoors && !(mine.tower && !day.high), night = day.dark; if (!film && !out) return;
    const murk = smooth(u, 1.5, 6) * (1 - smooth(t, 30, NUKE.end)), hot = u > 0 ? Math.exp(-u / 3.2) : 0;
    if (film) { const close = t < 1.9 || t > 7.7 && t < NUKE.hit ? 1 : 0; scene.fog.near = close ? 60 : u > 0 ? 80 : 170; scene.fog.far = close ? 260 : u > 0 ? 400 : 700; }
    fogTo.setRGB(.30, .20, .13).multiplyScalar(.25 + 1.1 * Math.min(1, daylight.value.r) * (1 - night * .6)); fogTo.r += hot * .5; fogTo.g += hot * .17; scene.fog.color.lerp(fogTo, Math.max(murk * .62, hot * .6)); skyLook.top.value.lerp(tone.copy(fogTo).multiplyScalar(.55), Math.max(murk * .5, hot * .45)); skyLook.stars.value *= 1 - Math.max(murk, hot) * .8;
    sun.intensity *= 1 - .45 * murk; hemi.color.lerp(tone.setRGB(1, .55, .25), hot * .8); hemi.intensity += hot * 1.5 + film * night * .22;
  }
  // ----- The cloud's shape at a moment u after the hit -----
  function grow(t) {
    const u = t - NUKE.hit, U = C.u, gone = clamp((t - 27) / (NUKE.end - 27.3), 0, 1) ** 1.3; C.show(u > 0 && gone < .999); if (u <= 0) return;
    const set = (k, v) => { U[k].value = v; }, R = 9 + 52 * (1 - Math.exp(-u / 3.6)) + u * .4, A = 15 + 17 * (1 - Math.exp(-u / 2.2)) + u * .1, H = 5 + 150 * (1 - Math.exp(-u / 4.7)) + u * .9;
    set('uAge', u); set('uH', H); set('uR', R); set('uA', A); set('uRoll', 2.6 * (1 - Math.exp(-u / 5)) + u * .1); set('uStem', 8 + 9 * (1 - Math.exp(-u / 4))); set('uClimb', 90 * (1 - Math.exp(-u / 7)) + u * 2.2); set('uGrow', .35 + .75 * (1 - Math.exp(-u / 4)));
    const b = 20 + 42 * (1 - Math.exp(-u / 2.4)); U.uSkirt.value.set(b, 6 + 9 * (1 - Math.exp(-u / 2)), (1 - smooth(u, 6, 11.5)) * .9, 50 / b); if (u > 11.4) U.uSkirt.value.set(20, .01, 0, 0);
    const r1 = smooth(u, 1.3, 2.6) * (1 - smooth(u, 6, 11)), r2 = smooth(u, 2.8, 4.6) * (1 - smooth(u, 13, 21)); U.uRing.value.set(R + A * (.55 + u * .11), H + A * (.62 - .04 * u), r1 > .01 ? 8 : .01, r1); U.uCollar.value.set(24 + u * 1.8, H * .56, r2 > .01 ? 9 : .01, r2);
    set('uHeat', heatOf(u)); set('uLift', -40 + 80 * smooth(t, NUKE.free, NUKE.free + 5) * (1 - smooth(Math.hypot(camera.position.x - NUKE.x, camera.position.z - NUKE.z), 30, 52)));      // whoever walks into the column finds clear air under it, and sees the crater
    set('uGone', gone * 62); set('uThick', (1 - gone) ** 1.2 * Math.min(1, (1 - gone) * 6)); set('uBlow', 60 * smooth(t, 14, 60) + 46 * gone);
    // The same light that falls on the land.
    U.uSun.value.copy(sunAt); U.uSun.value.setY(Math.hypot(sunAt.x, sunAt.z) * .8).normalize(); const n = day.dark; U.uSunC.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * (.52 + n * .4)); const h = hemi.intensity * .36; U.uUp.value.set(hemi.color.r, hemi.color.g, hemi.color.b).multiplyScalar(h); U.uDown.value.set(hemi.groundColor.r, hemi.groundColor.g, hemi.groundColor.b).multiplyScalar(h); U.uHaze.value.set(scene.fog.color.r, scene.fog.color.g, scene.fog.color.b); U.uFar.value = nukeShow.film ? 2600 : 1500;
  }
  function sweep(t) {                                  // dust wall, pale dome, ash
    const u = t - NUKE.hit, r = nukeReach(t), lit = S.look.uLit.value, hot = heatOf(u * 1.4); lit.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * .22).add(t3.set(hemi.color.r, hemi.color.g, hemi.color.b).multiplyScalar(hemi.intensity * .32));
    S.wall.visible = u > 0 && r < 1000 && (nukeShow.film || !mine.cave); S.look.uTime.value = t; S.look.uWave.value = r; S.look.uK.value = smooth(u, .1, .5) * (1 - smooth(r, 760, 1000)); S.look.uHot.value = hot * .9; S.look.uTurnTo.value.copy(sunAt); S.look.uFar.value = nukeShow.film ? 900 : Math.max(260, scene.fog.far);
    const k = Math.sin(clamp((u - .5) / 2.3, 0, 1) * Math.PI); S.dome.visible = k > 0; S.dome.scale.setScalar(Math.max(1, 30 + 85 * Math.max(0, u - .4) * .95)); S.domeU.uK.value = k * .42;
    const fall = smooth(t, 12.5, 18) * (1 - smooth(t, 36, NUKE.end)); S.ash.visible = fall > 0 && (nukeShow.film || !mine.cave && !indoors); S.ashU.uK.value = fall * .85; S.ashU.uHigh.value = worldTarget.height; S.ashU.uHot.value = Math.exp(-Math.max(0, u - 6) / 9);
  }
  function shreds(t) { const on = t > 1.9 && t < 5.75; S.wisps.visible = on; if (!on) return; const m = S.wisps.material.uniforms; m.uK.value = .3 - .08 * day.dark; m.uTint.value.copy(scene.fog.color).lerp(tone.setRGB(1, 1, 1), .35 * (1 - day.dark)).multiplyScalar(1.1); for (let i = 0; i < 16; i++) { const s = ((i * 61.8 - t * (SPEED + i % 3 * 14)) % 260 + 260) % 260 - 120; from(at, jet.position, s, -14 - (i * 37.7 % 60), -26 + i * 23.3 % 42); if (t > RELEASE) at.y -= 12; m4.makeScale(16 + i % 5 * 7, 5 + i % 4 * 2.4, 1).setPosition(at); S.wisps.setMatrixAt(i, m4); } S.wisps.instanceMatrix.needsUpdate = true; }
  const m4 = new THREE.Matrix4();

  // ----- Sound: clips the game already has, slowed, sped and laid over each other -----
  const keep = (s, rate) => { if (s) { s.rate = rate; nukeShow.sounds.push(s); s.source.onended = () => { const i = nukeShow.sounds.indexOf(s); if (i >= 0) nukeShow.sounds.splice(i, 1); }; } return s; }, due = [];
  const strike = (name, volume, rate, after = 0) => { volume *= faint(); if (after) due.push([nukeShow.t + after, name, volume / faint(), rate]); else keep(peal(name, volume, rate), rate); };      // like peal(), but it waits on the show's own clock
  const loop = (name, volume, rate) => { if (!sound.ctx || !sound.on) return null; const s = keep(play(name, 0, rate, true), rate); s?.gain.gain.setTargetAtTime(volume * s.level, sound.ctx.currentTime, .08); return s; }, to = (s, volume, rate, ease) => { if (!s) return; const now = sound.ctx.currentTime; if (volume !== null) s.gain.gain.setTargetAtTime(volume * faint() * s.level, now, ease); if (rate) { s.rate = rate; s.source.playbackRate.setTargetAtTime(rate, now, ease); } };
  let still = false; const hold = on => { if (on === still) return; still = on; if (!sound.ctx) return; const now = sound.ctx.currentTime; for (const s of nukeShow.sounds) { const p = s.source.playbackRate; p.cancelScheduledValues(now); p.setValueAtTime(on ? 0 : s.rate, now); } };      // a lone player pauses: every sound stops where it is, and goes on from there
  const bed = {}; const CUES = [
    [0, () => { bed.roar = loop('falls', .05, 1.9); bed.howl = loop('wind', .12, 2.6); to(bed.roar, .75, 1.75, .45); to(bed.howl, .7, 2.3, .4); }],
    [PASS - .12, () => { strike('swing', .8, .35); strike('land', .8, .55); to(bed.roar, 1, .8, .16); to(bed.howl, .6, 1.05, .2); }],      // it goes by, and its voice drops
    [1.9, () => { to(bed.roar, .5, 1.15, .05); to(bed.howl, .5, 1.5, .05); bed.low = loop('whirl', .4, .5); }],
    [NUKE.drop - .05, () => { strike('ring', .22, .45); strike('land', .5, 1.1); strike('draw', .5, .5); }], [NUKE.drop + .3, () => { to(bed.roar, .95, 1.5, .15); strike('wind', .7, .9); }],
    [5.75, () => { to(bed.roar, .1, .7, .5); to(bed.low, 0, .5, .3); to(bed.howl, .55, 1.7, .1); bed.fall = loop('wind', .3, 3.4); to(bed.fall, .75, 1.5, 1.5); }],                    // the whistle, falling
    [7.7, () => { to(bed.howl, .12, .8, .2); to(bed.roar, 0, .6, .2); }], [NUKE.hit - .16, () => { for (const s of Object.values(bed)) to(s, 0, 0, .03); }],                             // a breath of silence
    [NUKE.hit, () => { for (const [n, v, r, w] of [['hit', 1, .22], ['heavy', 1, .1], ['land', 1, .24], ['bigsplash', 1, .24], ['land', 1, .14, .12], ['falls', .9, .42, .05], ['gr-roar', .4, .28, .2]]) strike(n, v, r, w); bed.rumble = loop('falls', 1, .3); bed.deep = loop('whirl', .9, .24); to(bed.rumble, .6, .22, 2.4); }],
    [NUKE.hit + 1.6, () => { strike('land', .9, .17); strike('bigsplash', .7, .2, .3); }],
    [11.7, () => { to(bed.rumble, 1, .5, .2); strike('wind', 1, 1.3); strike('land', 1, .28); strike('bigsplash', .9, .32); strike('hit', .7, .3); }],      // the wind of it comes past
    [12.6, () => { to(bed.rumble, .55, .22, .7); to(bed.deep, .8, .2, 1); }], [14.4, () => strike('land', .5, .13)], [NUKE.free, () => { to(bed.rumble, .3, .2, 2); to(bed.deep, .5, .18, 2); }], [19.5, () => strike('land', .35, .12)], [24, () => { strike('land', .25, .11); to(bed.rumble, .12, .18, 4); to(bed.deep, .3, .17, 4); }], [33, () => { to(bed.rumble, 0, .17, 3); to(bed.deep, 0, .16, 4); }]
  ];
  function hear(t) {
    for (const [when, fn] of CUES) if (when > nukeShow.cued && when <= t) fn(); nukeShow.cued = t; for (let i = due.length - 1; i >= 0; i--) if (due[i][0] <= t) { const [, n, v, r] = due.splice(i, 1)[0]; strike(n, v, r); }
    if (t > NUKE.hit && t < 38) for (const n of ['birds', 'tune']) to(sound.ctx && sound.on && sound.loops[n], 0, 0, .1);      // nothing sings now
  }
  const quiet = () => { still = false; due.length = 0; for (const s of [...nukeShow.sounds]) try { s.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, .2); s.source.stop(sound.ctx.currentTime + 1.5); } catch { /* already over */ } nukeShow.sounds.length = 0; for (const k in bed) delete bed[k]; };

  function flashes(t) {                                // white over everything while the land is swapped; dust between shots
    const u = t - NUKE.hit, soft = nukeShow.calm || flash > 0; let w = 0; if (u > (soft ? -.3 : -.12)) w = soft ? smooth(u, -.3, -.07) * (1 - smooth(u, .55, 1.7)) : u > -.05 ? 1 - smooth(u, .5, 1.6) : 0; if (mine.cave && !nukeShow.film) w = 0;
    show2(white, 'opacity', Math.round(w * 100) / 100); show2(white, 'background', soft ? '#cfc2a6' : u < .3 ? '#fff' : '#fffaf0');
    const d = !nukeShow.film && t < NUKE.cut ? 0 : Math.max(smooth(t, CUT - .35, CUT - .06) * (1 - smooth(t, CUT + .05, CUT + .9)), smooth(t, NUKE.free - .4, NUKE.free - .05) * (1 - smooth(t, NUKE.free + .05, NUKE.free + .7))); show2(dust, 'opacity', Math.round(d * 100) / 100); const k = .35 + .65 * (1 - day.dark); show2(dust, 'background', `rgb(${Math.round(104 * k)},${Math.round(80 * k)},${Math.round(60 * k)})`);
  }
  function quake(t) {                                  // how hard the picture shakes
    const u = t - NUKE.hit; let k = t < 1.9 ? 1.6 * Math.exp(-(((t - PASS - .1) / .28) ** 2)) : t < CLOSE ? .12 : t < RELEASE ? .035 : t < 5.75 ? .3 : t < 7.7 ? .35 : u < 0 ? .1 : .5 * Math.exp(-u * .5) + (nukeShow.film ? 3 * Math.exp(-(((t - 11.95) / .4) ** 2)) + .25 : (nukeReach(t) > zeroGap(mine.x, mine.z) ? .6 : .12) * Math.exp(-Math.max(0, t - NUKE.free) / 5)); return !nukeShow.film && mine.cave ? 0 : k * (nukeShow.calm ? .2 : 1);
  }
  return {
    begin() {
      C.warm(); const lens = renderer.getRenderTarget(); for (const m of [S.wall, S.dome, S.ash, S.wisps, C.over, C.mask]) m.visible = true; stage.visible = jet.visible = bomb.visible = true; renderer.setRenderTarget(worldTarget); renderer.compileAsync?.(stage, camera, scene); renderer.setRenderTarget(lens); C.render(); veil.style.display = ''; if (nukeShow.t > NUKE.hit + 1 && nukeShow.t < 33) { bed.rumble = loop('falls', .35, .2); bed.deep = loop('whirl', .5, .18); }      // somebody who joins late hears it still rolling
    },
    end() { stage.visible = false; C.rest(); quiet(); for (const e of [white, dust]) show2(e, 'opacity', 0); veil.style.display = 'none'; if (was.lamp) { was.lamp = false; lamp.color.copy(lampColor); } },
    update(t, dt) {
      hold(false);
      const film = nukeShow.film, shown = film && t < NUKE.hit; if (film && (mine.cave || indoors || mine.tower)) { day.in = 0; updateDay(0); hemi.intensity = Math.max(hemi.intensity, .5); if (mine.cave) updateOutdoors(dt, t, player.position); }
      if (film) day.view = t > 7.7 && t < NUKE.hit || t < 1.9 ? .56 : t > NUKE.hit ? .16 : .3; stage.visible = true; jet.visible = shown && t < 7.7; bomb.visible = shown && t > 1.9;
      weather(t, film); if (shown) { fly(t); drop(t); shreds(t); } else S.wisps.visible = false; grow(t); sweep(t); hear(t); flashes(t);
      const night = day.dark; J.skin.emissiveIntensity = .03 + .035 * night; J.steel.emissiveIntensity = .04 + .06 * night; J.pull.uTint.value.setRGB(1, 1, 1).lerp(scene.fog.color, .25 + .3 * night).multiplyScalar(1 - .6 * night);
      const k = quake(t); if (k > .01) shake = Math.max(shake, k); if (!film) return;
      camera.up.set(0, 1, 0); const fov = shoot(t) * (camera.aspect < 1 ? 1.3 : 1); if (Math.abs(camera.fov - fov) > .001) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.position.copy(a); camera.lookAt(look); if (t > 1.9 && t < CLOSE) camera.rotateZ(-.05 + .03 * (t - 1.9)); else if (t >= CLOSE && t < RELEASE) camera.rotateZ(-jet.rotation.z * .5);
      const close = t >= CLOSE && t < RELEASE; if (t > 1.9 && shown) J.crew.live(t, camera.position.distanceTo(jet.position) < 20, day.dark, close || t < CLOSE ? rolling(t) : 0, jet.worldToLocal(t3.copy(camera.position)), CLOSE, RELEASE); else J.crew.live(t, false, 0, 0, t3, 0, 1);
      const m = (close ? Math.min(shake, .06) : shake) * (t < NUKE.hit ? 1 : 1.6); camera.position.x += Math.sin(t * 71) * m * .05; camera.position.y += Math.sin(t * 93) * m * .045; camera.rotateX(Math.sin(t * 61) * m * .005); camera.rotateZ(Math.sin(t * 83) * m * .007);
      sky.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z); sight.value = 0; camera.updateMatrixWorld(); if (mine.cave) cullOutdoors();
    },
    draw(t) {                                          // at the start of draw(): the small picture of the cloud, and the fireball's light on the land
      if (menu === 'pause' && !net.on) hold(true);
      const u = t - NUKE.hit; if (u <= 0) return; if (C.over.visible && (nukeShow.film || !mine.cave)) C.render();
      const k = Math.exp(-u / 3.4) * (nukeShow.film || !indoors && !mine.cave ? 1 : 0); if (k > .02) { was.lamp = true; lamp.color.setRGB(1, .5, .2); lamp.position.set(NUKE.x, C.u.uH.value * .8 + 6, NUKE.z); lamp.distance = 0; lamp.decay = .6; lamp.intensity = 95 * k; } else if (was.lamp) { was.lamp = false; lamp.color.copy(lampColor); lamp.intensity = 0; }
    }
  };
}
