// ---------- The forest: every tree on the map, near and far ----------
// Close by a tree is its full shape, further off a plainer one, and from there to the end of sight a flat picture of
// itself, painted once when the game starts. Bushes are treated the same. One shape dissolves into the next, tree by tree, so nothing pops up.
// Each kind and shape is a single draw: its list is filled again whenever the view moves.
const SEEN = [{ near: 8, plain: 20, haze: .8, small: 36, large: 78, grass: 32, crop: 46 }, { near: 12, plain: 29, haze: .92, small: 46, large: 96, grass: 40, crop: 58 }, { near: 15, plain: 34, haze: 1.02, small: 46, large: 122, grass: 44, crop: 70 }];   // how far things are drawn on Low, Medium and High
{
  const FRAMES = 6, W = 192, H = 256, COLS = forest.length, BAND = 3.5;
  // ----- Painting the pictures: every kind of tree from six sides -----
  const atlas = new THREE.WebGLRenderTarget(W * COLS, H * FRAMES, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const studio = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60), size = [], slim = [], was = renderer.getClearColor(new THREE.Color()), wasAlpha = renderer.getClearAlpha();
  const film = map => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: map || null } }, vertexColors: true, defines: map ? { MAPPED: 1 } : {},
    vertexShader: 'varying vec2 u; varying vec3 c; void main(){ u = uv; c = vec3(1.0);\n#ifdef USE_COLOR\nc = color;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec3 c; void main(){ vec4 t = vec4(1.0);\n#ifdef MAPPED\nt = texture2D(map, u);\n#endif\nif (t.a < .4) discard; gl_FragColor = vec4(sqrt(t.rgb * c), 1.0); }'
  });
  renderer.setRenderTarget(atlas); renderer.autoClear = false; atlas.scissorTest = true;
  forest.forEach((kind, k) => {
    const parts = (kind.near || kind.plain), box = new THREE.Box3(), group = new THREE.Group(); studio.add(group);
    for (const [geo, mat] of parts) { geo.computeBoundingBox(); box.union(geo.boundingBox); const m = film(mat.map); m.vertexColors = !!geo.attributes.color; group.add(new THREE.Mesh(geo, m)); }
    const wide = 2 * Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z), foot = -.25, tall = Math.max(box.max.y - foot, wide / (W / H)) * 1.01, half = tall * W / H / 2; size.push(new THREE.Vector4(half * 2, tall, foot, kind.middle)); slim.push(Math.min(1, wide * 1.02 / half / 2));
    Object.assign(eye, { left: -half, right: half, top: tall + foot, bottom: foot }); eye.updateProjectionMatrix();
    for (let f = 0; f < FRAMES; f++) {
      const a = f / FRAMES * TURN; eye.position.set(Math.sin(a) * 30, 0, Math.cos(a) * 30); eye.rotation.set(0, a, 0);
      atlas.viewport.set(k * W, f * H, W, H); atlas.scissor.set(k * W, f * H, W, H); renderer.setRenderTarget(atlas); renderer.setClearColor(kind.tone, 0); renderer.clear(); renderer.render(studio, eye);
    }
    group.children.forEach(m => m.material.dispose()); studio.remove(group);
  });
  renderer.setRenderTarget(null); renderer.autoClear = true; renderer.setClearColor(was, wasAlpha);

  // ----- The pictures standing in the landscape -----
  const all = forest.reduce((n, k) => n + k.list.length, 0), at = new Float32Array(all * 4), look = new Float32Array(all * 4);
  const cardGeo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); for (const n of ['position', 'normal', 'uv']) cardGeo.setAttribute(n, quad.attributes[n]); cardGeo.setIndex(quad.index);
  const atA = new THREE.InstancedBufferAttribute(at, 4).setUsage(THREE.DynamicDrawUsage), lookA = new THREE.InstancedBufferAttribute(look, 4).setUsage(THREE.DynamicDrawUsage); cardGeo.setAttribute('at', atA); cardGeo.setAttribute('look', lookA);
  const cardMat = new THREE.MeshLambertMaterial({ map: atlas.texture, side: THREE.DoubleSide });
  cardMat.onBeforeCompile = s => {
    s.uniforms.uTime = wind; s.uniforms.uSize = { value: size }; s.uniforms.uSlim = { value: slim };
    s.vertexShader = `attribute vec4 at, look; uniform float uTime; uniform vec4 uSize[${COLS}]; uniform float uSlim[${COLS}]; varying vec3 vCard; varying vec2 vPic; varying vec3 vTint;\n` + s.vertexShader
      .replace('#include <project_vertex>', `
        vec4 box = uSize[int(look.x)]; float across = position.x * uSlim[int(look.x)]; vec2 to = normalize(cameraPosition.xz - at.xz); vec3 side = vec3(to.y, 0.0, -to.x);
        vec3 world = at.xyz + side * across * box.x * at.w + vec3(0.0, (position.y * box.y + box.z) * at.w, 0.0);
        world += side * sin(uTime * 1.3 + at.x * .45 + at.z * .3) * .05 * position.y; hill = hillAt(at.xyz); world.y += hill.x;
        float turn = (atan(to.x, to.y) - look.y) / 6.2831853 * ${FRAMES}.0; vPic = vec2(across + .5, position.y); vCard = vec3(look.x, mod(turn, ${FRAMES}.0), look.z);
        vec3 n = side * across * 1.7 + vec3(0.0, (position.y * box.y + box.z - box.w) / box.x * 1.7 + .5, 0.0) + vec3(to.x, 0.0, to.y) * .75; vNormal = (viewMatrix * vec4(n, 0.0)).xyz;
        float a = sin(at.x * 12.9 + at.z * 78.2), b = sin(at.x * 39.3 - at.z * 11.1); float v = sin(at.x * 7.1 + at.z * 3.3); vTint = look.w > 1.5 ? vec3(1.0) : look.w > .5 ? vec3(1.0 + v * .2, 1.0 + v * .08, .9 - v * .1) : vec3(1.0 + a * .16, 1.0 + b * .08, .95 + a * .08);
        vec4 mvPosition = viewMatrix * vec4(world, 1.0); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = 'varying vec3 vCard; varying vec2 vPic; varying vec3 vTint;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `float h = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))); if (vCard.z > 0.0 ? h < vCard.z : h >= 1.0 + vCard.z) discard;`)
      .replace('#include <map_fragment>', `
        vec2 cell = vec2(1.0 / ${COLS}.0, 1.0 / ${FRAMES}.0); float g = fract(h * 7.31), f = mod(floor(vCard.y + g), ${FRAMES}.0);      // between two sides, a speckle of both
        vec4 pic = textureGrad(map, (vec2(floor(vCard.x + .5), f) + clamp(vPic, .004, .996)) * cell, dFdx(vPic) * cell, dFdy(vPic) * cell);
        if (pic.a < .38) discard; diffuseColor.rgb = pic.rgb * pic.rgb * vTint;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <alphamap_fragment>', '').replace('#include <alphatest_fragment>', '');
  };
  cardMat.customProgramCacheKey = () => 'card';
  const cards = new THREE.Mesh(cardGeo, cardMat); cards.frustumCulled = false; cards.renderOrder = 9; scene.add(cards);

  // ----- Real trees: one instanced mesh for each piece -----
  const CAP = [160, 420], cells = new Map();
  forest.forEach((kind, k) => {
    kind.sets = ['near', 'plain'].map((level, l) => {
      if (!kind[level]) return null;
      const n = Math.min(CAP[l], kind.list.length), m = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage), c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage), fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
      const meshes = kind[level].map(([geo, mat, tinted]) => { geo.setAttribute('aFade', fade); const o = new THREE.InstancedMesh(geo, mat, 0); o.instanceMatrix = m; if (tinted) o.instanceColor = c; o.frustumCulled = false; o.castShadow = l === 0; o.receiveShadow = !kind.hill; o.renderOrder = l ? 5 : 2; scene.add(o); return o; });
      return { n, m, c, fade, meshes, count: 0 };
    });
    for (const m of kind.list) {
      const e = m.elements, x = e[12], z = e[14], s = Math.hypot(e[0], e[1], e[2]), c = kind.tint(x, z), id = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      const cell = cells.get(id) || cells.set(id, { x: Math.floor(x / 16) * 16 + 8, z: Math.floor(z / 16) * 16 + 8, low: 0, high: 0, trees: [] }).get(id); cell.high = Math.max(cell.high, e[13]);
      cell.trees.push({ x, y: e[13], z, k, s, up: rise(x, z), turn: Math.atan2(e[8], e[0]), e: Float32Array.from(e), c: [c.r, c.g, c.b], tall: size[k].y * s });
    }
  });
  forest.cells = cells;                                // fell() in 22e-armoury.js takes trees out of here and sets forest.stale
  const list = [...cells.values()], rows = Array.from({ length: 60 }, () => []), ball = new THREE.Sphere(), view = new THREE.Frustum(), m4 = new THREE.Matrix4(), last = new Float32Array(20);
  const put = (set, t, fade) => { if (set.count >= set.n) return; const i = set.count++; set.m.array.set(t.e, i * 16); set.c.array.set(t.c, i * 3); set.fade.array[i] = fade; };
  const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
  forest.update = () => {
    if (!(camera.layers.mask & 1)) return;             // no trees in the characters' pass, nor in the cave
    const p = forest.from || camera.position, e = camera.matrixWorldInverse.elements, S = SEEN[quality], end = scene.fog.far * S.haze, farthest = end, low = Math.min(end, S.small * 1.35 + day.view * 60); let moved = Math.abs(end - last[16]) + (last[17] !== quality ? 9 : 0) + Math.abs(camera.fov - last[18]);
    for (let i = 0; i < 16; i++) moved += Math.abs(e[i] - last[i]); if (moved < .02 && !forest.from && !forest.stale) return; forest.stale = false; last.set(e); last[16] = end; last[17] = quality; last[18] = camera.fov;
    view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const high = day.view > .5, near = high ? 0 : S.near, plain = high ? 0 : S.plain, seen = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; return view.intersectsSphere(ball); };
    for (const k of forest) for (const s of k.sets) if (s) s.count = 0; for (const r of rows) r.length = 0;
    for (const c of list) {
      const far = Math.hypot(c.x - p.x, c.z - p.z); if (far > end + 12 || far > 34 && !seen(c.x, c.high / 2 + 5, c.z, 18 + c.high / 2)) continue;
      for (const t of c.trees) {
        const d = Math.hypot(t.x - p.x, t.z - p.z), end = forest[t.k].low ? low : farthest; if (d > end || d > near + BAND && !seen(t.x, t.y + t.up + t.tall / 2, t.z, t.tall * .62)) continue;
        t.d = d; rows[Math.min(59, d / 2.5 | 0)].push(t);
      }
    }
    let n = 0;                                         // nearest first, so what they cover is never painted
    for (const r of rows) for (const t of r) {
      const d = t.d, end = forest[t.k].low ? low : farthest, sets = forest[t.k].sets, a = sets[0] ? clamp((d - near) / BAND, 0, 1) : 1, b = clamp((d - plain) / (BAND * 1.6), 0, 1);
      if (a < 1) put(sets[0], t, a); if (a > 0 && b < 1) put(sets[1], t, b > 0 ? b : a - 1);
      if (b > 0) { const i = n++ * 4; at[i] = t.x; at[i + 1] = t.y; at[i + 2] = t.z; at[i + 3] = t.s; look[i] = t.k; look[i + 1] = t.turn; look[i + 2] = b < 1 ? b - 1 : d > end - 14 ? (d - end + 14) / 14 : 0; look[i + 3] = forest[t.k].hill ? 1 : forest[t.k].low ? 2 : 0; }
    }
    for (const k of forest) for (const s of k.sets) if (s) { for (const o of s.meshes) o.count = s.count; if (s.count) { send(s.m, s.count); send(s.c, s.count); send(s.fade, s.count); } }
    cardGeo.instanceCount = n; cards.visible = n > 0; if (n) { send(atA, n); send(lookA, n); }
  };
  scene.onBeforeRender = function (r, s, eye) { hillsOn.x = 1; if (eye === camera) { setReach(); forest.update(); } };
}
