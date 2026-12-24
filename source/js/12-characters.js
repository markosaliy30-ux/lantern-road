// ---------- Characters (original designs) ----------
// Every character is one mesh with one shared material, so each costs a single draw.
// Colour is stored per vertex; cloth, mail, leather and so on come from a stack of tiny
// pixel patterns, chosen per vertex.
const PATTERN = { plain: 0, wool: 1, linen: 2, quilt: 3, mail: 4, leather: 5, plate: 6, hair: 7, straw: 8, fur: 9 };
const patternStack = (() => {
  const S = 16, names = Object.keys(PATTERN), data = new Uint8Array(S * S * names.length);
  names.forEach((name, layer) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 200;                                     // 200 leaves the colour unchanged
      const odd = (x * 7 + y * 13 + ((x * y) % 5) * 3) % 17;
      if (name === 'wool') v += (x + y) % 4 === 0 ? -16 : odd === 3 ? 12 : 0;
      if (name === 'linen') v += (x % 2 ? -7 : 5) + (y % 2 ? -6 : 4);
      if (name === 'quilt') v += x % 8 === 0 ? -72 : x % 8 === 1 ? 26 : x % 8 === 7 ? -26 : odd === 5 ? -14 : 0;
      if (name === 'mail') { const k = (x + (y >> 1) * 2) % 4; v += y % 2 === 0 ? (k < 2 ? 46 : -72) : (k === 1 || k === 2 ? -38 : 16); }
      if (name === 'leather') v += odd === 2 ? -24 : odd === 9 ? 14 : 0;
      if (name === 'plate') v += y === 0 ? -80 : y === 1 ? 44 : x === 4 && y === 8 ? 48 : 0;
      if (name === 'hair') v += [0, -34, 12, -14, 24, -40, 6, -10][(x + (y >> 3)) % 8];
      if (name === 'straw') v += ((x >> 1) + (y >> 1)) % 2 ? -34 : 20;
      if (name === 'fur') v += [0, -44, 20, -18, 34, -52, 8, -26][(x + ((y * 5) >> 3) + (y % 5 === 0 ? 2 : 0)) % 8] + (y % 4 === 0 ? -16 : 0);
      data[(layer * S + y) * S + x] = clamp(v, 0, 255);
    }
  });
  const t = new THREE.DataArrayTexture(data, S, S, names.length);
  t.format = THREE.RedFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
})();
const ramp = new THREE.DataTexture(new Uint8Array([88, 150, 212, 255]), 4, 1, THREE.RedFormat);
ramp.needsUpdate = true;
const bodyMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
// Each person has a copy of this material holding where their bones were a moment ago. Parts of the
// surface facing away from the motion are dragged back in uneven streaks: a smear frame.
const smearVertex = `#include <skinning_vertex>
#ifdef USE_SKINNING
  if (uSmear > 0.0) {
    vec4 rest = bindMatrix * vec4(position, 1.0); vec3 was = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      int j = int(k == 0 ? skinIndex.x : skinIndex.y); float w = k == 0 ? skinWeight.x : skinWeight.y;
      was += w * (mat4(texelFetch(uPast, ivec2(0, j), 0), texelFetch(uPast, ivec2(1, j), 0), texelFetch(uPast, ivec2(2, j), 0), texelFetch(uPast, ivec2(3, j), 0)) * rest).xyz;
    }
    vec3 back = was - transformed; float far = length(back);
    float behind = smoothstep(-.1, .55, dot(normalize(objectNormal), back / max(far, .0001)));
    float streak = .45 + .75 * fract(sin(floor(position.y * 34.0) * 12.99 + floor(position.x * 20.0) * 4.1) * 437.5);
    transformed += back * behind * streak * smoothstep(.07, .2, far) * uSmear;
  }
#endif`;
bodyMaterial.onBeforeCompile = function (s) {
  s.uniforms.uPatterns = { value: patternStack };
  s.uniforms.uSmear = this.userData.uSmear || { value: 0 }; s.uniforms.uPast = this.userData.uPast || { value: null };
  s.vertexShader = 'attribute vec3 pattern; varying vec3 vPattern; uniform float uSmear; uniform highp sampler2D uPast;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPattern = pattern;').replace('#include <skinning_vertex>', smearVertex);
  s.fragmentShader = 'uniform mediump sampler2DArray uPatterns; varying vec3 vPattern;\n' + s.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\ndiffuseColor.rgb *= texture(uPatterns, vec3(vPattern.xy, floor(vPattern.z + .5))).r * 1.275;');
};

// Smooth surface through elliptical slices [y, halfWidth, halfDepth, centreZ, centreX].
//   gap(y)      leaves an opening at the front, as a half angle
//   square      flattens the sides; crowd packs more points toward the front
//   wave(a, y)  pushes the surface in and out, for folds of cloth
let detail = { seg: 20, sub: 2 };
function loft(rings, { seg = detail.seg, sub = detail.sub, gap = null, square = 0, crowd = 0, wave = null } = {}) {
  const r = rings.map(a => [a[0], a[1], a[2], a[3] || 0, a[4] || 0]).sort((a, b) => a[0] - b[0]), fine = [];
  for (let i = 0; i < r.length - 1; i++) for (let k = 0; k < sub; k++) {
    const t = k / sub;
    fine.push(r[i].map((_, j) => {
      const p0 = r[Math.max(i - 1, 0)][j], p1 = r[i][j], p2 = r[i + 1][j], p3 = r[Math.min(i + 2, r.length - 1)][j];
      const v = .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
      return j === 1 || j === 2 ? Math.max(v, .001) : j === 0 ? p1 + (p2 - p1) * t : v;
    }));
  }
  fine.push(r[r.length - 1]);
  const pos = [], uv = [], shade = [], idx = [], n = seg + 1, pw = v => Math.sign(v) * Math.pow(Math.abs(v), 1 - square);
  for (const [y, rx, rz, cz, cx] of fine) {
    const g = gap ? gap(y) : 0;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, a = Math.PI / 2 + g + (Math.PI * 2 - g * 2) * (t - crowd * Math.sin(t * Math.PI * 2));
      const w = wave ? wave(a, y) : 0;
      pos.push(cx + rx * (1 + w) * pw(Math.cos(a)), y, cz + rz * (1 + w) * pw(Math.sin(a)));
      uv.push(t, y); shade.push(1 + w * 3.2);
    }
  }
  for (let i = 0; i < fine.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * n + j, b = a + n;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  if (!gap) for (const [row, flip] of [[0, false], [fine.length - 1, true]]) {   // close both ends
    const c = pos.length / 3, f = fine[row];
    pos.push(f[4], f[0], f[3]); uv.push(0, f[0]); shade.push(1);
    for (let j = 0; j < seg; j++) { const a = row * n + j; flip ? idx.push(c, a, a + 1) : idx.push(c, a + 1, a); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (wave) geo.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
  geo.setIndex(idx);
  geo.userData = { rows: fine.length, n, seam: !gap };
  return relight(geo);
}
function relight(geo) {                                // fresh normals, hiding the seam down the front
  geo.computeVertexNormals();
  const { rows, n, seam } = geo.userData, nm = geo.attributes.normal, p = V(0, 0, 0), q = V(0, 0, 0);
  if (seam) for (let i = 0; i < rows; i++) {
    const a = i * n, b = a + n - 1;
    p.fromBufferAttribute(nm, a).add(q.fromBufferAttribute(nm, b)).normalize();
    nm.setXYZ(a, p.x, p.y, p.z); nm.setXYZ(b, p.x, p.y, p.z);
  }
  return geo;
}
// A small rigid piece: any geometry, moved and turned into place.
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 2, 6);
const oval = (rx, ry, rz) => new THREE.SphereGeometry(1, 10, 6).scale(rx, ry, rz);
// Folds that deepen toward the hem.
const folds = (count, top, hem, depth) => (a, y) => depth * smooth(top - y, 0, top - hem) * (Math.sin(a * count + Math.sin(a * 2) * 1.4) * .7 + Math.sin(a * count * 1.9 + 2) * .3);

// Give a piece its colour and pattern. [pattern name, repeats around, repeats per metre]
function dress(geo, color, pattern = ['plain', 1, 1]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, sh = geo.attributes.shade;
  const col = [], pat = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i), i) : color);
    const k = (.84 + .16 * (n.getY(i) + 1) / 2) * (sh ? clamp(sh.getX(i), .6, 1.25) : 1);   // soft shading in the folds
    col.push(c.r * k, c.g * k, c.b * k);
    pat.push(uv.getX(i) * pattern[1], uv.getY(i) * pattern[2], PATTERN[pattern[0]]);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('pattern', new THREE.Float32BufferAttribute(pat, 3));
  if (!geo.index) geo.setIndex(Array.from({ length: p.count }, (_, i) => i));
  geo.deleteAttribute('uv'); if (sh) geo.deleteAttribute('shade');
  return geo;
}

// ----- The head: a smooth skull with the features pushed out of it -----
function sculptHead({ jaw = 1, nose = 1, age = 0 } = {}) {
  const geo = loft([[1.562, .02, .022, .066], [1.578, .043 * jaw, .046, .046], [1.6, .058 * jaw, .066, .026], [1.63, .067 * jaw, .08, .014],
    [1.665, .074, .089, .006], [1.7, .078, .094, 0], [1.735, .08, .098, -.006], [1.77, .075, .092, -.01], [1.797, .055, .069, -.014], [1.813, .016, .022, -.016]],
    { seg: detail.seg > 16 ? 40 : 26, sub: detail.seg > 16 ? 3 : 2, crowd: .1 });
  const p = geo.attributes.position, bump = (d, s) => Math.exp(-d * d / (2 * s * s));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
    if (z < .02) continue;
    let d = 0;
    if (y > 1.63 && y < 1.715) d += .03 * nose * smooth(1.715 - y, 0, .062) * smooth(y, 1.632, 1.643) * bump(x, .0085 + .005 * smooth(1.7 - y, 0, .05));
    d += .008 * bump(ax - .012, .006) * bump(y - 1.644, .006) * nose;            // nostrils
    d -= .013 * bump(ax - .031, .016) * bump(y - 1.69, .011);                    // eye sockets
    d += .007 * bump(ax - .026, .026) * bump(y - 1.712, .007);                   // brow ridge
    d += .006 * bump(ax - .05, .015) * bump(y - 1.662, .014);                    // cheekbones
    d -= (.004 + age * .004) * bump(ax - .042, .013) * bump(y - 1.625, .014);    // hollow of the cheek
    d += .007 * bump(ax, .017) * (bump(y - 1.619, .0042) + bump(y - 1.608, .0045)); // lips
    d -= .005 * bump(ax, .02) * bump(y - 1.6135, .0028);
    d += .009 * bump(ax, .018) * bump(y - 1.58, .009);                           // chin
    p.setZ(i, z + d);
  }
  return relight(geo);
}
// Hair, beards and caps: a patch of the head's own surface, lifted off it.
function shell(head, keep, lift) {
  const src = head.toNonIndexed(), p = src.attributes.position, n = src.attributes.normal, pos = [], nor = [], uv = [];
  for (let i = 0; i < p.count; i += 3) {
    let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < 3; k++) { cx += p.getX(i + k) / 3; cy += p.getY(i + k) / 3; cz += p.getZ(i + k) / 3; }
    if (!keep(cx, cy, cz)) continue;
    for (let k = i; k < i + 3; k++) {
      const l = typeof lift === 'function' ? lift(p.getX(k), p.getY(k), p.getZ(k)) : lift;
      pos.push(p.getX(k) + n.getX(k) * l, p.getY(k) + n.getY(k) * l, p.getZ(k) + n.getZ(k) * l);
      nor.push(n.getX(k), n.getY(k), n.getZ(k)); uv.push(src.attributes.uv.getX(k), src.attributes.uv.getY(k));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  return g;
}

// look.style: 'wanderer', 'guard', 'man' or 'woman'. Other fields are colours and options.
function makeCharacter(look) {
  detail = look.npc ? { seg: 12, sub: 2 } : { seg: 20, sub: 2 };
  const style = look.style, wanderer = style === 'wanderer', guard = style === 'guard', woman = style === 'woman', man = style === 'man', W = WEARS[look.wear] || null;      // W and all it leads to: only players (12b-wardrobe.js)
  const skin = look.skin ?? 0xc98f66, hair = look.hair ?? 0x33211a;
  const soft = woman || look.soft, geared = (look.head ?? 'up') === 'up', hooded = geared && (wanderer || W?.up === 'hood'), helmed = guard && geared, hat = look.hat || (['cap', 'straw'].includes(look.head) ? look.head : null);
  const coat = look.coat, accent = look.accent, leather = 0x6d4326, darkLeather = 0x3d291c, steel = look.steel ?? (W?.steel ? 0x4a4c57 : 0xaeb6c0), linen = 0xd9cfb6;
  const WOOL = ['wool', 6, 14], LINEN = ['linen', 6, 16], LEATHER = ['leather', 2, 8], MAIL = ['mail', 7, 14], PLATE = ['plate', 1, 6];

  const root = new THREE.Group(), bones = [];
  const bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  const hips = bone(root, 0, .95, 0), torso = bone(hips, 0, .04, 0), head = bone(torso, 0, .57, 0);
  const legs = [-1, 1].map(s => {                      // hip at 0.92 m, knee 0.50, ankle 0.09
    const hip = bone(hips, s * .095, -.03, 0), knee = bone(hip, 0, -.42, 0);
    return { hip, knee, foot: bone(knee, 0, -.41, 0) };
  });
  const arms = [-1, 1].map(s => {                      // shoulder at 1.42 m, elbow 1.12, wrist 0.85
    const shoulder = bone(torso, s * .2, .43, 0), elbow = bone(shoulder, s * .04, -.3, 0), wrist = bone(elbow, s * .012, -.27, .012);
    const fingers = bone(wrist, 0, -.065, .004);
    return { shoulder, elbow, wrist, fingers, tips: bone(fingers, 0, -.036, 0) };
  });
  // Brows, lips, lids and tears each have a tiny bone, so faces can change.
  const face = { brows: [-1, 1].map(s => bone(head, s * .032, .156, .0965)), lips: [-1, 1].map(() => bone(head, 0, .0535, .1)), lids: [-1, 1].map(s => bone(head, s * .031, .141, .0835)), gape: bone(head, 0, .0525, .098), tears: bone(head, 0, .12, .09) };
  const cape = (look.cape ? look.cape !== 'none' : wanderer) || look.warden ? [bone(torso, 0, .47, -.1)] : null;
  if (cape) cape.push(bone(cape[0], 0, -.34, -.03));
  const gather = W ? bone(hips, 0, -.03, 0) : null;    // the middle of a long skirt, drawn in for a roll (22lb-tailor.js)
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), index = new Map(bones.map((b, i) => [b, i]));

  // weigh is a bone, or a function of position giving [boneA, boneB, shareOfB].
  let pieces = [];
  const fit = fitter(look.build, { hips, torso, legs, arms, cape });
  function part(geo, color, weigh, pattern) {
    dress(geo, color, pattern);
    const p = geo.attributes.position, ids = [], w = [];
    for (let i = 0; i < p.count; i++) {
      const [a, b = a, t = 0] = typeof weigh === 'function' ? weigh(p.getX(i), p.getY(i), p.getZ(i)) : [weigh];
      ids.push(index.get(a), index.get(b), 0, 0); w.push(1 - t, t, 0, 0); if (fit) fit(p, i, a, b, t);
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
    pieces.push(geo);
  }
  function finish() {
    const own = bodyMaterial.clone(); own.onBeforeCompile = bodyMaterial.onBeforeCompile;
    const mesh = new THREE.SkinnedMesh(mergeGeometries(pieces), own), rows = skeleton.bones.length;
    const past = new THREE.DataTexture(new Float32Array(rows * 16), 4, rows, THREE.RGBAFormat, THREE.FloatType); past.needsUpdate = true;
    own.userData = { uSmear: { value: 0 }, uPast: { value: past } }; Object.assign(mesh.userData, own.userData, { past: [] });
    pieces = [];
    root.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(V(0, 1, 0), 1.7);
    mesh.castShadow = true;
    mesh.layers.set(1);                                // drawn only in the pixel pass
    return mesh;
  }
  const spine = (x, y) => [hips, torso, smooth(y, .97, 1.17)];
  const skirt = (share, top) => (x, y) => [hips, x < 0 ? legs[0].hip : legs[1].hip, (1 - smooth(y, top - .28, top)) * share * smooth(Math.abs(x), 0, .07)];
  const mud = (hex, low, high) => (x, y) => tint(hex, .62 + .38 * smooth(y, low, high));   // darker toward the ground

  const trim = look.trim ?? null, second = trim ?? tint(coat, bright(coat) > .06 ? .32 : 3).getHex(), dye = dyer(look, part, second);      // dye: cloth that may have a pattern

  // ----- Torso -----
  const chest = woman || W?.slender ? [[.9, .13, .1], [1.0, .125, .09], [1.08, .112, .082], [1.18, .125, .094, .004], [1.28, .148, .122, .014], [1.36, .162, .11, .006], [1.42, .172, .088], [1.47, .13, .072, -.008], [1.51, .06, .056, -.008]]
    : [[.86, .09, .075], [.93, .152, .108, -.005], [1.0, .146, .1], [1.08, .136, .092], [1.17, .15, .104], [1.27, .176, .122, .008], [1.35, .193, .118, .006], [1.42, .194, .096], [1.47, .148, .08, -.008], [1.51, .066, .06, -.008]];
  const linenOf = look.wear === 'smith' ? coat : linen;
  const creases = (a, y) => .02 * Math.exp(-((y - 1.1) ** 2) / .004) * Math.sin(a * 7 + y * 60);   // cloth gathers above the belt
  if (W?.body || W?.mail) part(loft(chest, { square: .15, wave: W.body === 'skin' ? null : creases }), W.mail ? tint(steel, .78) : W.body === 'skin' ? skin : linenOf, spine, W.mail ? MAIL : W.body === 'skin' ? undefined : LINEN); else
  dye(loft(chest, { square: .15, wave: creases }), coat, spine, guard ? ['quilt', 4, 6] : WOOL, 'body');
  part(loft([[1.46, .06, .058, -.006], [1.54, .05, .052, -.002], [1.6, .052, .056, .004]]), (x, y) => tint(skin, .7 + .25 * smooth(y, 1.6, 1.5)),
    (x, y) => [torso, head, smooth(y, 1.5, 1.58)]);

  // ----- Legs and feet -----
  legs.forEach((leg, i) => {
    const s = i ? 1 : -1, x = s * .095;
    const w = (px, y) => y > .7 ? [leg.hip, hips, smooth(y, .85, .99)] : [leg.knee, leg.hip, smooth(y, .44, .57)];
    const ankle = (px, y) => [leg.foot, leg.knee, smooth(y, .07, .14)];
    const hose = W?.mail ? tint(steel, .7) : look.hose ?? (guard ? 0x5a4a5c : 0x5b4a3e);
    const under = wanderer || W ? .92 : .76;               // slimmer where a tunic or skirt covers the thigh
    part(loft([[.09, .04, .044, -.004, x], [.18, .043, .047, -.01, x], [.3, .058, .07, -.02, x * 1.02], [.37, .058, .068, -.018, x * 1.02],
      [.44, .05, .054, -.004, x], [.5, .056, .062, .008, x], [.56, .056, .06, .004, x], [.66, .068, .074, 0, x], [.76, .08 * under, .086 * under, 0, x],
      [.86, .088 * under, .092 * under, -.004, x * .97], [.94, .072 * under, .082 * under, -.008, x * .85]]), hose, w, W?.mail ? MAIL : WOOL);
    const tall = wanderer || guard || !!W?.tall, top = tall ? .43 : .2, boot = tall ? darkLeather : 0x4d3524;
    const slouch = (a, y) => .035 * Math.exp(-((y - .13) ** 2) / .0012) * Math.sin(y * 230) + .012 * Math.sin(a * 3 + y * 40);
    part(loft(tall ? [[.05, .052, .058, -.004, x], [.1, .049, .054, -.004, x], [.16, .05, .056, -.008, x], [.3, .066, .078, -.02, x], [.38, .067, .076, -.014, x], [top, .07, .076, -.006, x]]
      : [[.05, .05, .056, -.004, x], [.1, .048, .052, -.004, x], [top, .052, .058, -.008, x]], { wave: slouch }), mud(boot, .02, .3), ankle, LEATHER);
    if (tall) part(loft([[.395, .073, .08, -.01, x], [.42, .079, .085, -.008, x], [.45, .076, .082, -.006, x]]), leather, leg.knee, LEATHER);
    // The foot is built upright, then laid forward: heel, arch, ball and toe.
    part(loft([[-.072, .026, .03, -.004], [-.05, .04, .046, -.008], [-.01, .043, .05, -.012], [.05, .044, .046, -.004], [.1, .052, .036, .012], [.15, .049, .029, .02], [.185, .034, .022, .026], [.2, .012, .01, .03]], { square: .12 })
      .rotateX(Math.PI / 2).translate(x + s * .006, .058, 0), mud(boot, -.02, .2), leg.foot, LEATHER);
    part(at(box(.09, .016, .2), x + s * .006, .008, .07), 0x1a1411, leg.foot);
    part(at(box(.078, .022, .06), x + s * .004, .011, -.045), 0x1a1411, leg.foot);
    if (tall) { part(at(box(.1, .018, .1), x, .115, -.004), leather, leg.foot); part(at(box(.02, .026, .012), x + s * .052, .115, 0), steel, leg.foot); }
  });

  // ----- Arms and hands -----
  arms.forEach((arm, i) => {
    const s = i ? 1 : -1;
    const w = (x, y) => y > 1.3 ? [arm.shoulder, torso, smooth(y, 1.37, 1.5) * .6] : y > .95 ? [arm.elbow, arm.shoulder, smooth(y, 1.06, 1.19)] : [arm.elbow];
    const full = guard ? 1.16 : woman ? .92 : 1.04;    // sleeves are roomier than the arm
    const sleeve = (a, y) => .045 * Math.exp(-((y - 1.13) ** 2) / .0025) * Math.sin(y * 170 + a) + .02 * Math.sin(a * 4 + y * 30);
    const bare = man && look.rolled || W?.sleeve === 'rolled', naked = W?.sleeve === 'none';                   // working sleeves pushed up to the elbow
    (W?.body || W?.mail ? part : dye)(loft([...(bare ? [] : [[.85, .028, .033, .012, s * .252], [.93, .036, .041, .008, s * .248]]), [1.03, .047 * full, .05 * full, .002, s * .242], [1.12, .043 * full, .046 * full, -.006, s * .24],
      [1.21, .05 * full, .056 * full, 0, s * .229], [1.31, .054 * full, .061 * full, 0, s * .218], [1.4, .067, .071, 0, s * .203], [1.45, .05, .057, -.004, s * .182], [1.475, .012, .02, -.004, s * .16]],
      { wave: naked ? null : sleeve }), naked ? skin : W?.mail ? tint(steel, .78) : W?.body === 'linen' ? linenOf : coat, w, naked ? undefined : guard ? ['quilt', 2, 9] : W?.mail ? MAIL : W?.body === 'linen' ? LINEN : WOOL, W?.body || W?.mail ? 'plain' : 'sleeve');
    if (bare) part(loft([[.85, .025, .03, .012, s * .252], [.95, .036, .04, .006, s * .247], [1.06, .042, .044, 0, s * .241]]), skin, w);
    if (wanderer || W?.bracers) {                      // laced bracers
      part(loft([[.86, .034, .039, .011, s * .251], [.93, .042, .046, .008, s * .248], [1.02, .052, .054, .003, s * .243], [1.035, .052, .054, .003, s * .243]]), leather, arm.elbow, LEATHER);
      for (const y of [.885, .935, .985]) part(loft([[y - .006, .044, .048, .008, s * .248], [y + .006, .046, .05, .008, s * .248]], { sub: 1 }), darkLeather, arm.elbow);
    } else if (!guard && !bare && !naked && !W?.steel && !W?.mail) part(loft([[.848, .034, .039, .012, s * .252], [.878, .036, .041, .01, s * .25]], { sub: 1 }), linen, arm.elbow, LINEN);
    // Hand: palm, four jointed fingers and a thumb.
    const glove = HANDWEAR[look.hands] !== undefined ? HANDWEAR[look.hands] ?? skin : wanderer || guard || W?.glove ? W?.steel ? 0x34343c : 0x5b3a24 : skin, hx = s * .252;
    part(loft([[.782, .017, .037, .016, hx], [.81, .02, .04, .016, hx], [.84, .02, .034, .014, hx], [.868, .021, .027, .012, hx]], { square: .25, seg: 10 }), glove, (x, y) => [arm.wrist, arm.elbow, smooth(y, .845, .87) * .6]);
    [[-.012, .9], [.007, 1.08], [.026, 1.05], [.044, .85]].forEach(([z, l]) => {
      part(at(capsule(.0098, .026 * l), hx, .768, z), glove, arm.fingers);
      part(at(capsule(.0085, .024 * l), hx, .733, z), glove, arm.tips);
    });
    part(at(capsule(.0115, .034), hx - s * .012, .802, .05, .55, 0, -s * .25), glove, arm.wrist);
    if (guard) part(loft([[.8, .024, .046, .016, hx], [.845, .034, .044, .013, hx]], { sub: 1, seg: 10, gap: () => 0 }), steel, arm.wrist, PLATE);
  });

  // ----- Head -----
  const HAIR0 = ['hair', 2, 2], skull = sculptHead({ jaw: look.jaw ?? (soft ? .92 : guard ? 1.06 : 1), nose: look.nose ?? (soft ? .8 : 1), age: look.age ?? 0 });
  const surface = skull.clone(); surface.userData = skull.userData;
  const lip = new THREE.Color(soft ? 0xb04a48 : 0xa35a4a), blush = new THREE.Color(0xc2604a), base = new THREE.Color(skin), stubble = new THREE.Color(hair);
  part(skull, (x, y, z) => {
    const c = base.clone(), ax = Math.abs(x);
    if (z < .02) return c;
    c.lerp(blush, .3 * Math.exp(-((ax - .045) ** 2) / .0004 - ((y - 1.655) ** 2) / .0003) + .22 * Math.exp(-(x * x) / .0001 - ((y - 1.645) ** 2) / .0002));
    if (z > .08 && ax < .024 && Math.abs(y - 1.6135) < .0095) c.lerp(lip, .8);
    if (Math.abs(ax - .031) < .024 && Math.abs(y - 1.694) < .014) c.multiplyScalar(.78);
    if (!soft && y < 1.632) c.lerp(stubble, .16);
    return c;
  }, head);
  for (const s of [-1, 1]) {
    const e = s * .031;
    part(at(oval(.0155, .0082, .007), e, 1.691, .0835, 0, s * .2), 0xf2ede2, head);
    part(at(oval(.0072, .0076, .004), e - s * .001, 1.691, .0895, 0, s * .12), s > 0 && look.mark === 'scar' ? 0xc4d0d4 : look.eyes ?? 0x4f6b52, head);
    part(at(oval(.0036, .0038, .003), e - s * .001, 1.691, .0925, 0, s * .12), 0x0e0a08, head);
    part(at(box(.036, .0045, .008), e, 1.7, .0895, .2, s * .22, s * -.06), 0x2a1a14, head);      // lashes and lid
    const [bw, bh, bt] = { thick: [1.12, 1.75, 0], thin: [1, .55, 0], fierce: [1.12, 1.5, -.26], raised: [1, 1, s > 0 ? .22 : -.06], none: [.01, .01, 0] }[look.brows] || [1, 1, 0];
    part(at(box(.04 * bw, .0085 * bh, .009), s * .032, 1.716 + (look.brows === 'raised' && s > 0 ? .006 : 0), .0965, 0, s * .28, s * ((look.stern ?? guard ? -.04 : .1) + bt)), tint(hair, .85), face.brows[(s + 1) / 2], ['hair', 1, 1]);
    part(at(box(.018, .0036, .007), s * .0088, 1.6135, .1), 0x5a241e, face.lips[(s + 1) / 2]);
    part(at(oval(.0172, .0098, .0125), e, 1.691, .0845, 0, s * .2), tint(skin, .86), face.lids[(s + 1) / 2]);
    part(at(box(.0055, .034, .004), e, 1.662, .0935, -.1), 0xa9dcf2, face.tears);
    part(at(oval(.011, .027, .018), s * .08, 1.678, -.008, -.15, s * .25), tint(skin, .92), head);
    part(at(oval(.005, .016, .009), s * .0875, 1.68, -.004, -.15, s * .25), tint(skin, .66), head);
  }
  part(at(oval(.0125, .012, .0065), 0, 1.6125, .098), 0x35100e, face.gape);
  const HAIR = ['hair', 5, 6], ragged = (x, z) => .006 * Math.sin(x * 190) + .005 * Math.sin(z * 160);
  const hairline = (x, y, z) => y > (z > .045 ? 1.758 + ragged(x, z) : z > -.012 ? 1.708 + (Math.abs(x) > .07 ? -.012 : .02) : 1.612 + ragged(x, z));
  const cover = HATS[look.head] || 'none', enclosed = look.head === 'helm' || W?.up === 'helm' && geared, mantled = wanderer && look.cape !== 'none' || hooded || W?.up === 'hood' && look.head === 'down' || wanderer && look.head === 'down' || ['cowl', 'jester', 'wolf'].includes(look.head) || look.cape === 'fur';
  if (!look.bald && look.cut !== 'bald' && !NEW_CUTS.includes(look.cut)) part(shell(surface, hairline, (x, y) => .009 + .009 * smooth(y, 1.7, 1.8)), (x, y, z) => tint(hair, .8 + .35 * smooth(y, 1.62, 1.8)), head, HAIR);
  if (look.beard && look.beard > 0) {
    const long = look.beard;                           // 1 is a trimmed beard, 2 a full one
    part(shell(surface, (x, y, z) => z > -.012 && y < (Math.abs(x) > .05 ? 1.668 : 1.606) && !(Math.abs(x) < .02 && y > 1.602 && z > .05), (x, y, z) => .006 + .006 * long * smooth(1.62 - y, 0, .05)), hair, head, HAIR);
    part(shell(surface, (x, y, z) => z > .08 && Math.abs(x) < .03 && y > 1.6215 && y < 1.6345, .006), hair, head, HAIR);   // moustache
    if (long > 1) part(loft([[1.49, .012, .01, .085], [1.53, .036, .03, .066], [1.575, .05, .046, .046]]), hair, head, HAIR);
  }

  if (cover !== 'all' && !helmed && (look.cut === 'long' || look.cut === 'tail')) {     // the player's longer cuts; a hood or helmet hides them
    const drape = (x, y) => [head, torso, 1 - smooth(y, 1.44, 1.62)], strands = (a, y) => .03 * Math.sin(a * 11) * smooth(1.72 - y, 0, .2);
    if (look.cut === 'long') part(loft([[1.4, .1, .035, -.1], [1.46, .108, .045, -.092], [1.54, .1, .07, -.056], [1.64, .095, .1, -.022], [1.74, .091, .109, -.013]], { gap: y => 1.05 + (1.74 - y) * .5, wave: strands }), (x, y) => tint(hair, .8 + .3 * smooth(y, 1.42, 1.7)), drape, HAIR);
    else {
      part(at(oval(.026, .022, .024), 0, 1.722, -.128), accent, head);
      for (let k = 0; k < 7; k++) part(at(oval(.029 - k * .0026, .032, .025 - k * .002), .004 * (k % 2 ? 1 : -1), 1.7 - k * .036, -.143 - .012 * Math.sin(k / 6 * 3)), tint(hair, k % 2 ? .85 : 1), drape, HAIR);
    }
  }
  if (hat && !man) {
    if (hat === 'straw') { part(loft([[1.75, .2, .21, -.008], [1.76, .195, .205, -.008], [1.768, .096, .115, -.008], [1.82, .084, .1, -.008], [1.838, .02, .03, -.008]], { seg: 18 }), 0xcfae62, head, ['straw', 12, 40]); part(loft([[1.768, .1, .119, -.008], [1.785, .096, .114, -.008]], { seg: 18, sub: 1 }), accent, head); }
    else { part(shell(surface, (x, y, z) => y > (z > .03 ? 1.752 : 1.715), .022), accent, head, WOOL); part(loft([[1.745, .096, .114, -.01], [1.766, .1, .119, -.01]], { sub: 1 }), tint(accent, .72), head, WOOL); part(at(oval(.06, .022, .07), .02, 1.822, -.02, 0, 0, -.12), accent, head, WOOL); part(at(new THREE.ConeGeometry(.012, .15, 5), -.085, 1.84, -.03, -.5, 0, .5), 0xe8e0cc, head); }
  }

  // ----- Clothes for each kind of person -----
  const K = { look, W, hem: gather, part, dye, skin, hair, surface, hairline, ragged, coat, accent, second, trim, steel, cover, mantled, hips, torso, head, legs, arms, cape, spine, skirt, mud, creases, plated: look.plated, WOOL, LINEN, LEATHER, MAIL, PLATE, HAIR,
    armOf: i => (x, y) => { const arm = arms[i]; return y > 1.3 ? [arm.shoulder, torso, smooth(y, 1.37, 1.5) * .6] : y > .95 ? [arm.elbow, arm.shoulder, smooth(y, 1.06, 1.19)] : [arm.elbow]; },
    front(x, y, over = mantled ? 1 : 0) {              // how far out the chest (and what lies on the shoulders) is here
      let k = 0; while (k < chest.length - 2 && y > chest[k + 1][0]) k++; const A = chest[k], B = chest[k + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), of = i => (A[i] || 0) + ((B[i] || 0) - (A[i] || 0)) * t, z = of(3) + of(2) * Math.sqrt(Math.max(.05, 1 - (x / of(1)) ** 2));
      return over && y > 1.34 ? Math.max(z, y > 1.5 ? .085 : y > 1.41 ? .168 - (y - 1.41) * .85 : .152 + (y - 1.355) * .29) : z + (look.plated ? .03 : W ? .012 : 0);
    } };
  if (look.build !== undefined) {                      // a player
    if (NEW_CUTS.includes(look.cut)) cutHair(K); if (typeof look.beard === 'string' && !enclosed) growBeard(K); if (!enclosed) markFace(K); coverHead(K);
  }
  const belt = (y, buckle = steel) => {
    if (look.belt && look.belt !== 'usual') return girdle(K);
    part(loft([[y - .02, woman ? .13 : .153, woman ? .098 : .108], [y + .02, woman ? .126 : .15, woman ? .095 : .106]], { square: .15, sub: 1 }), leather, spine, LEATHER);
    part(at(box(.05, .044, .012), 0, y, woman ? .1 : .11), buckle, hips);
    part(at(box(.026, .024, .014), 0, y, woman ? .102 : .112), darkLeather, hips);
    part(at(box(.026, .13, .008), .036, y - .07, woman ? .106 : .116, -.1, 0, .06), leather, hips);   // strap end
  };
  const mantle = () => {                               // a scalloped shoulder cape, which goes with any hood
    const scallop = (a, y) => .03 * smooth(1.42 - y, 0, .08) * Math.cos(a * 14);
    part(loft([[1.355, .272, .16, -.008], [1.41, .285, .172, -.004], [1.455, .245, .146, -.008], [1.485, .175, .12, -.014], [1.51, .108, .098, -.018], [1.535, .086, .09, -.018]], { gap: () => .06, wave: scallop }), accent, torso, WOOL);
    if (trim != null) part(loft([[1.352, .275, .163, -.008], [1.374, .282, .169, -.006]], { gap: () => .06, wave: scallop, sub: 1 }), trim, torso);
    part(at(oval(.02, .02, .01), 0, 1.462, .112), 0xc9a23c, torso); part(at(oval(.01, .01, .008), 0, 1.462, .12), 0x8a2f2a, torso);   // brooch
  };
  const hood = () => {                                 // a hood with a rolled edge and a long trailing tail
    part(loft(HOOD, { gap: hoodGap, wave: (a, y) => .018 * Math.sin(y * 85 + Math.cos(a) * 3) * smooth(1.68 - y, 0, .12) }), accent, head, WOOL);
    part(hem(HOOD, hoodGap, 1.505, 1.83, .0105), trim ?? tint(accent, .72), head);
    const tail = new THREE.CatmullRomCurve3([V(0, 1.8, -.09), V(.01, 1.74, -.155), V(.02, 1.62, -.17), V(.015, 1.48, -.165)]);
    part(new THREE.TubeGeometry(tail, 10, .02, 6), tint(accent, .82), (x, y) => [head, torso, 1 - smooth(y, 1.5, 1.66)], WOOL);
  };
  const hoodDown = () => {                             // the hood pushed back, lying in folds round the neck
    part(loft([[1.475, .125, .115, -.03], [1.5, .13, .13, -.045], [1.53, .118, .125, -.05], [1.55, .096, .104, -.042], [1.54, .078, .086, -.03]], { gap: () => .3, wave: (a, y) => .06 * Math.sin(a * 5 + y * 60) }), tint(accent, .9), torso, WOOL);
    part(at(oval(.085, .075, .05), 0, 1.47, -.145, .3), tint(accent, .8), torso, WOOL);
  };
  if (W) { K.belt = belt;
    if (mantled && look.cape !== 'fur') mantle(); if (hooded) hood(); else if (W.up === 'hood' && look.head === 'down') hoodDown();
    if (cape) cloak(K); clothe(K); if (HANDWEAR[look.hands] !== undefined) dressHands(K); if (look.belt !== 'usual' && ['monk', 'gown', 'scholar'].includes(look.wear)) girdle(K);
  } else if (wanderer) {
    dye(loft([[.56, .222, .18, -.018], [.72, .204, .172, -.02], [.9, .178, .144, -.016], [1.03, .15, .108]], { gap: () => .34, wave: folds(9, 1.0, .56, .075) }),
      coat, skirt(.92, 1.0), WOOL, 'skirt', y => .62 + .38 * smooth(y, .4, .75));
    part(loft([[.558, .227, .185, -.018], [.585, .222, .181, -.018]], { gap: () => .34, wave: folds(9, 1.0, .56, .075), sub: 1 }), trim ?? tint(coat, .55), skirt(.92, 1.0));   // hem band
    part(at(box(.018, .36, .008), -.01, 1.24, .13, -.03), trim ?? tint(coat, .5), torso);             // front opening
    for (const y of [1.14, 1.22, 1.3, 1.37]) part(at(oval(.009, .009, .006), .012, y, y > 1.25 ? .134 : .117), 0xb9964e, torso);
    belt(1.03);
    part(at(box(.082, .09, .046), .128, .962, .088, 0, .5), leather, hips, LEATHER); part(at(box(.088, .036, .052), .128, .995, .089, 0, .5), darkLeather, hips);
    part(at(box(.032, .5, .01), 0, 1.24, .134, -.05, 0, .62), darkLeather, torso, LEATHER);           // satchel strap
    if (hooded) hood(); else if (look.head === 'down' || mantled && !['cowl', 'jester', 'wolf', 'helm'].includes(look.head) && look.cape !== 'fur') hoodDown();
    if (mantled && look.cape !== 'fur') mantle();
    if (cape) cloak(K); if (HANDWEAR[look.hands] !== undefined) dressHands(K);
  } else if (guard) {
    const cloth2 = trim ?? look.accent2 ?? 0xcdbb8a, patterned = look.pattern && look.pattern !== 'plain', coatOf = patterned ? dyer(look, part, cloth2) : null, halved = (x, y) => tint(x < 0 ? accent : cloth2, .72 + .28 * smooth(y, .5, .85));   // two-colour surcoat
    (patterned ? (g, c, w, p) => coatOf(g, accent, w, p, 'body') : part)(loft([[1.04, .15, .11], [1.17, .158, .114], [1.27, .184, .132, .008], [1.36, .2, .13, .006], [1.43, .18, .105]], { square: .2, wave: creases }), halved, spine, LINEN);
    (patterned ? (g, c, w, p) => coatOf(g, accent, w, p, 'skirt', y => .72 + .28 * smooth(y, .5, .85)) : part)(loft([[.56, .216, .172, -.012], [.76, .196, .156, -.012], [.93, .176, .132, -.008], [1.03, .153, .11]], { gap: () => .16, wave: folds(8, 1.0, .56, .06) }), halved, skirt(.92, 1.0), LINEN);
    part(loft([[.68, .196, .152, -.01], [.82, .182, .14, -.01]], { gap: () => .2 }), 0x7d848d, skirt(.85, 1.0), MAIL);
    // The town's badge: a small lantern.
    part(at(box(.06, .07, .008), 0, 1.285, .142, -.03), 0x4a3516, torso); part(at(box(.04, .05, .01), 0, 1.283, .144, -.03), 0xf4c453, torso);
    part(at(box(.076, .014, .012), 0, 1.326, .143), 0x4a3516, torso); part(at(box(.032, .018, .012), 0, 1.341, .142), 0x4a3516, torso); part(at(box(.076, .012, .012), 0, 1.244, .143), 0x4a3516, torso);
    belt(1.03, 0xc9a23c);
    if (look.cape && cape) cloak(K); if (HANDWEAR[look.hands] !== undefined) dressHands(K);
    if (mantled && look.head !== 'helm' && look.cape !== 'fur') mantle();
    // Mail collar and coif, then a brimmed kettle helmet with a riveted band.
    part(loft([[1.4, .236, .138, -.008], [1.47, .17, .108, -.008], [1.53, .09, .084, -.008], [1.58, .078, .08, -.006]], { gap: () => .01 }), look.warden ? 0x2c2a30 : 0x8b929b, (x, y) => [torso, head, smooth(y, 1.49, 1.58)], MAIL);
    if (helmed) {
    part(loft([[1.54, .083, .088, -.006], [1.6, .083, .096, -.008], [1.68, .09, .108, -.012], [1.76, .088, .106, -.012]], { gap: y => y < 1.575 ? .1 : .85 }), look.warden ? 0x2c2a30 : 0x8b929b, head, MAIL);
    part(loft([[1.728, .15, .17, -.004], [1.737, .154, .174, -.004], [1.752, .125, .142, -.006], [1.766, .098, .115, -.008], [1.81, .09, .106, -.008], [1.85, .064, .076, -.008], [1.875, .02, .026, -.008], [1.88, .004, .005, -.008]], { seg: 22 }), steel, head, PLATE);
    part(loft([[1.764, .1015, .1185, -.008], [1.782, .099, .1155, -.008]], { seg: 22, sub: 1 }), 0x7c838c, head);
    part(at(box(.008, .07, .15), 0, 1.84, -.008), 0x8d959e, head);
    }
    legs.forEach((leg, i) => { const x = (i ? 1 : -1) * .095; part(loft([[.44, .06, .064, .008, x], [.5, .068, .076, .016, x], [.56, .06, .064, .008, x]]), steel, leg.knee, PLATE); });
    arms.forEach((arm, i) => {
      const s = i ? 1 : -1;
      for (const [y, k] of [[1.335, .92], [1.372, 1], [1.41, 1.06]]) part(loft([[y - .022, .073 * k, .08 * k, 0, s * .213], [y + .024, .068 * k, .074 * k, 0, s * .206]], { sub: 1 }), steel, arm.shoulder, PLATE);
      part(loft([[1.42, .072, .08, 0, s * .204], [1.462, .056, .064, -.004, s * .186], [1.49, .014, .02, -.004, s * .166]]), steel, arm.shoulder);
      part(loft([[.87, .04, .045, .01, s * .25], [.98, .054, .057, .006, s * .245], [1.05, .056, .058, .002, s * .242]]), steel, arm.elbow, PLATE);
    });
    if (look.warden) {                                 // black plate split by embers, a barred helm under a crown of horns, and a long torn cloak
      const front = (x, y) => { const k = smooth(y, 1.02, 1.27), up = smooth(y, 1.27, 1.45), rx = .165 + .04 * k - .035 * up, rz = .125 + .042 * k - .057 * up; return rz * Math.max(.05, 1 - Math.abs(x / rx) ** 2.67) ** .375; }, hot = k => tint(k > .5 ? 0xffb04a : 0xff5a14, 3);
      const crack = (points, bone2, depth, w = .011) => points.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = points[i], x = (x0 + x1) / 2, y = (y0 + y1) / 2; part(at(box(w * (1 - i * .12), Math.hypot(x1 - x0, y1 - y0) + .008, .014), x, y, depth(x, y), 0, 0, -Math.atan2(x1 - x0, y1 - y0)), hot(i ? .2 : .8), bone2); });
      part(loft([[1.02, .165, .125], [1.12, .168, .13], [1.27, .205, .155, .012], [1.38, .214, .146, .008], [1.45, .17, .11]], { square: .25 }), tint(steel, 0.31), spine, PLATE);
      part(at(box(.03, .36, .02), 0, 1.25, .168, -.04), 0x6a4a1c, torso); for (const y of [1.1, 1.2, 1.3]) part(at(box(.22 - (1.3 - y) * .3, .016, .02), 0, y, .15 + (y - 1.1) * .1), 0x1a181e, torso);
      for (const [s, l] of [[1, [[.02, 1.36], [.055, 1.31], [.045, 1.27], [.09, 1.22], [.08, 1.17], [.115, 1.12]]], [1, [[.09, 1.22], [.125, 1.25], [.15, 1.24]]], [-1, [[.03, 1.4], [.07, 1.35], [.06, 1.3], [.1, 1.26], [.13, 1.27]]], [-1, [[.03, 1.2], [.06, 1.15], [.05, 1.1], [.085, 1.06]]]]) crack(l.map(([x, y]) => [x * s, y]), torso, front, .013);
      part(loft([[1.4, .2, .15, 0], [1.5, .15, .14, -.012], [1.6, .16, .15, -.03], [1.67, .19, .17, -.045]], { gap: y => .75 + (y - 1.4) * 1.6 }), tint(steel, 0.26), torso, PLATE);      // a high collar, open in front
      part(loft([[1.55, .1, .105, .004], [1.6, .108, .124, .004], [1.68, .112, .132, .002], [1.75, .112, .13, 0], [1.79, .104, .122, -.002]]), tint(steel, 0.34), head, PLATE); part(at(box(.024, .2, .02), 0, 1.76, .134, -.05), tint(steel, 0.56), head);
      for (const [a, h] of [[0, .3], [-.5, .2], [.5, .2], [-1, .15], [1, .15]]) part(at(new THREE.ConeGeometry(.02, h, 4).translate(0, h / 2, 0), Math.sin(a) * .115, 1.78, Math.cos(a) * .128, .1 * Math.cos(a), 0, -a * .2), (x, y) => tint(0x4a4038, 1.3 - (y - 1.78) * 3), head);      // the crown
      for (const s of [-1, 1]) {
        part(at(box(.062, .02, .02), s * .042, 1.695, .127, 0, s * .28, s * .24), tint(0xff4a10, 1.6), head); part(at(box(.03, .01, .022), s * .038, 1.694, .132, 0, s * .28, s * .24), tint(0xffc860, 1.5), head);
        for (let i = 0; i < 3; i++) part(at(box(.01, .055, .012), s * (.014 + i * .024), 1.62, .13 - i * .008), i === 1 ? tint(0xc02808, 1.6) : 0x080608, head);
        const horn = (points, r, thin) => {              // thick at the root, a point at the end
          const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => V(s * x, y, z))), g = new THREE.TubeGeometry(curve, 14, r, 7), p = g.attributes.position, c = V(0, 0, 0);
          for (let i = 0; i <= 14; i++) { curve.getPointAt(i / 14, c); const k = 1 - (i / 14) ** 1.6 * thin; for (let j = 0; j <= 7; j++) { const n = i * 8 + j; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k); } }
          part(g, (x, y) => y > 2.16 ? tint(0xff4a10, .5 + (y - 2.16) * 6) : tint(0x5a4e44, 1.2 - (y - 1.75) * 2), head, ['hair', 3, 9]);
        };
        horn([[.085, 1.77, .01], [.21, 1.8, .02], [.33, 1.93, .02], [.34, 2.12, -.02], [.25, 2.32, -.06]], .042, .94); horn([[.09, 1.72, -.04], [.2, 1.71, -.07], [.27, 1.78, -.1], [.29, 1.9, -.13]], .026, .92);
        const arm = arms[(s + 1) / 2];
        for (const [y, o, l] of [[1.47, .22, .24], [1.45, .28, .22], [1.39, .32, .15]]) part(at(new THREE.ConeGeometry(.028, l, 5).translate(0, l / 2, 0), s * o, y, 0, 0, 0, -s * (.35 + (1.47 - y) * 9)), (x, y) => tint(0x6a6068, 1.25 - (y - 1.4) * 2.4), arm.shoulder);
        part(at(oval(.125, .085, .125), s * .245, 1.42, 0, 0, 0, -s * .3), tint(steel, 0.31), arm.shoulder, PLATE); part(at(oval(.105, .05, .115), s * .27, 1.35, 0, 0, 0, -s * .5), tint(steel, 0.26), arm.shoulder, PLATE);
        crack([[s * .2, 1.47], [s * .23, 1.44], [s * .22, 1.41], [s * .27, 1.37]], arm.shoulder, () => .118, .012); crack([[s * .245, 1.06], [s * .255, 1.01], [s * .24, .97], [s * .25, .91]], arm.elbow, () => .06, .011);
        const leg = legs[(s + 1) / 2]; part(loft([[.16, .062, .07, 0, s * .095], [.3, .078, .09, -.012, s * .095], [.45, .08, .09, 0, s * .095], [.52, .07, .08, .012, s * .095]]), tint(steel, 0.31), leg.knee, PLATE); part(at(new THREE.ConeGeometry(.026, .13, 5).rotateX(1.2), s * .095, .5, .12), 0x4a4038, leg.knee); crack([[s * .1, .42], [s * .085, .36], [s * .11, .3], [s * .095, .23]], leg.knee, () => .082, .011);
        part(loft([[.66, .1, .13, 0, s * .12], [.8, .1, .13, 0, s * .11], [.95, .085, .115, 0, s * .09]], { sub: 1 }), tint(steel, 0.29), (x, y) => [hips, leg.hip, (1 - smooth(y, .8, .95)) * .8], PLATE);
      }
      // The cloak hangs to the ground in rags, with embers eating at the edge.
      const torn = (a, y) => .05 * Math.sin(a * 9) * smooth(1.4 - y, 0, .6) + (y < .5 ? .09 * Math.sin(a * 23) : 0), rag = (x, z) => .13 + .13 * Math.sin(x * 31 + z * 9) + .1 * Math.sin(x * 74 + 1);
      const cloth = loft([[.1, .5, .12, -.24], [.34, .46, .12, -.22], [.62, .4, .115, -.18], [.9, .34, .11, -.145], [1.2, .28, .1, -.1], [1.42, .235, .09, -.075], [1.5, .15, .08, -.05]], { gap: () => 1.85, wave: torn, seg: 44 }), q = cloth.attributes.position;
      for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = 1 - smooth(y, .1, .62); if (k > 0) q.setY(i, Math.max(.03, y + rag(q.getX(i), 0) * k)); }
      part(relight(cloth), (x, y) => y < rag(x, 0) + .125 ? tint(0xff4a10, 1.1 + Math.sin(x * 57)) : tint(0x4a0e0e, .25 + .75 * smooth(y, .35, 1.2)), (x, y) => [cape[0], cape[1], 1 - smooth(y, .8, 1.26)], WOOL);
    }
  } else if (woman) {
    part(loft([[.1, .26, .25, -.01], [.35, .235, .222, -.012], [.65, .205, .184, -.012], [.88, .172, .142, -.008], [1.03, .128, .096]], { wave: folds(9, 1.0, .1, .06) }), mud(coat, .02, .45), skirt(.55, 1.0), WOOL);
    part(loft([[1.468, .137, .083, -.006], [1.482, .118, .078, -.006], [1.5, .078, .068, -.006]], { gap: () => 0, sub: 1 }), linen, torso, LINEN);     // chemise neckline
    belt(1.04, 0xb9964e);
    if (look.apron) {                                  // follows the folds of the dress, front half only
      const drape = folds(9, 1.0, .1, .06);
      part(loft([[.22, .262, .256, .012], [.4, .243, .23, .012], [.65, .221, .2, .012], [.88, .187, .157, .008], [1.045, .137, .106]], { gap: () => 1.75, wave: (a, y) => drape(a + Math.PI, y) }).rotateY(Math.PI), look.apron, skirt(.55, 1.0), LINEN);
    }
    const fall = (x, y) => [head, torso, 1 - smooth(y, 1.44, 1.62)], strands = (a, y) => .03 * Math.sin(a * 11) * smooth(1.72 - y, 0, .2);
    if (look.kerchief) {                               // a linen veil over the hair, pinned at the brow
      part(loft([[1.4, .15, .1, -.055], [1.5, .118, .098, -.04], [1.6, .1, .105, -.022], [1.7, .1, .114, -.014], [1.77, .09, .108, -.014], [1.815, .055, .07, -.018], [1.832, .008, .01, -.02]],
        { gap: y => y < 1.72 ? .95 + (1.72 - y) * 1.6 : .95 * Math.max(0, (1.8 - y) / .08) ** .7, wave: (a, y) => strands(a * .7, y) }), look.kerchief, fall, LINEN);
    } else if (look.bun) {
      part(at(oval(.05, .046, .042), 0, 1.735, -.118), hair, head, HAIR); part(at(oval(.052, .012, .044), 0, 1.722, -.106, .9), accent, head);
    } else {                                           // long hair gathered into a braid over the shoulder
      part(loft([[1.5, .062, .04, -.075], [1.58, .084, .07, -.045], [1.66, .092, .1, -.02], [1.74, .089, .108, -.014]], { gap: () => 1.25, wave: strands }), hair, fall, HAIR);
      for (let k = 0; k < 9; k++) part(at(oval(.024 - k * .001, .025, .021), -.05 - .035 * Math.sin(k / 8 * 1.6) + (k % 2 ? .006 : -.006), 1.545 - k * .034, -.095 + .005 * k), tint(hair, k % 2 ? .85 : 1), fall, HAIR);
      part(at(oval(.02, .012, .018), -.085, 1.25, -.055), accent, torso);
    }
  } else {                                             // working man: tunic, hose, belt
    part(loft([[.62, .206, .162, -.012], [.78, .19, .15, -.012], [.92, .172, .13, -.01], [1.03, .15, .108]], { gap: () => .05, wave: folds(8, 1.0, .62, .06) }), mud(coat, .45, .8), skirt(.92, 1.0), WOOL);
    part(loft([[1.488, .1, .078, -.006], [1.512, .072, .068, -.006], [1.525, .06, .06, -.004]], { gap: () => .1, sub: 1 }), linen, torso, LINEN);
    belt(1.03);
    if (look.apron) part(at(box(.23, .5, .012), 0, .87, .158, -.06), look.apron, (x, y) => [hips, x < 0 ? legs[0].hip : legs[1].hip, (1 - smooth(y, .72, 1.0)) * .5], LINEN);
    if (look.hat === 'straw') {
      part(loft([[1.75, .2, .21, -.008], [1.76, .195, .205, -.008], [1.768, .096, .115, -.008], [1.82, .084, .1, -.008], [1.838, .02, .03, -.008]], { seg: 18 }), 0xcfae62, head, ['straw', 12, 40]);
      part(loft([[1.768, .1, .119, -.008], [1.785, .096, .114, -.008]], { seg: 18, sub: 1 }), accent, head);
    } else if (look.hat === 'cap') {
      part(shell(surface, (x, y, z) => y > (z > .03 ? 1.752 : 1.715), .02), accent, head, WOOL);
      part(loft([[1.745, .094, .112, -.01], [1.766, .098, .117, -.01]], { sub: 1 }), tint(accent, .72), head, WOOL);
      part(at(oval(.06, .022, .07), .02, 1.82, -.02, 0, 0, -.12), accent, head, WOOL);
    }
  }
  if (look.plated && !guard && look.wear !== 'knight') {                                   // steel over the wanderer's own clothes; the hood stays
    const plate = 0xb8c0ca;
    part(loft([[1.05, .162, .12], [1.15, .163, .125], [1.27, .196, .15, .012], [1.36, .208, .143, .008], [1.42, .19, .115]], { square: .2 }), plate, spine, PLATE); part(at(box(.016, .3, .02), 0, 1.25, .163, -.03), 0xe2e8ee, torso);
    part(loft([[.86, .2, .162, -.014], [.94, .186, .15, -.012], [1.02, .164, .124]], { gap: () => .3 }), tint(plate, .85), skirt(.8, 1.0), PLATE);
    legs.forEach((leg, i) => { const x = (i ? 1 : -1) * .095; part(loft([[.44, .066, .074, .008, x], [.5, .074, .084, .016, x], [.57, .066, .074, .008, x]]), plate, leg.knee, PLATE); part(loft([[.16, .058, .066, .0, x], [.3, .073, .086, -.012, x], [.42, .074, .084, -.004, x]]), tint(plate, .9), leg.knee, PLATE); });
    arms.forEach((arm, i) => { const s = i ? 1 : -1; for (const [y, k] of [[1.3, .95], [1.345, 1.04], [1.395, 1.16]]) part(loft([[y - .026, .078 * k, .086 * k, 0, s * .216], [y + .03, .071 * k, .078 * k, 0, s * .208]], { sub: 1 }), plate, arm.shoulder, PLATE); part(at(oval(.1, .062, .1), s * .222, 1.445, 0, 0, 0, -s * .35), plate, arm.shoulder, PLATE); part(loft([[.87, .044, .05, .01, s * .25], [.98, .058, .062, .006, s * .245], [1.06, .06, .062, .002, s * .242]]), plate, arm.elbow, PLATE); });
  }
  // Scabbard on the left hip; its hilt is a separate mesh so it can vanish when drawn.
  if (look.armed) {
    part(at(box(.05, .7, .022), .205, .66, -.06, .28, 0, .08), darkLeather, hips, LEATHER);
    part(at(box(.054, .05, .026), .177, .985, .032, .28, 0, .08), 0xb9964e, hips); part(at(box(.054, .06, .026), .233, .335, -.153, .28, 0, .08), 0xb9964e, hips);
  }
  const body = finish();
  let sword = null, hilt = [];
  if (look.armed) {
    part(at(box(.17, .022, .032), .176, 1.03, .045, .28), steel, hips);
    part(at(capsule(.015, .11), .172, 1.11, .067, .28), leather, hips); part(at(oval(.026, .026, .02), .167, 1.2, .092), 0xb9964e, hips);
    hilt = [finish()];
    sword = prop([
      dress(new THREE.CylinderGeometry(.012, .031, .72, 4, 1).scale(1, 1, .26).translate(0, .44, 0), look.warden ? (x, y) => Math.abs(x) < .006 ? tint(0xff4a10, 2.4 - y * 1.6) : tint(0x3a363e, 1 + y * .5) : (x, y) => tint(0xe4eaf0, Math.abs(x) < .006 ? .78 : 1)),
      dress(new THREE.CylinderGeometry(.0005, .012, .07, 4, 1).scale(1, 1, .26).translate(0, .835, 0), 0xf2f6fa),
      dress(at(box(.2, .024, .032), 0, .07, 0), 0x8d959e), dress(at(oval(.016, .016, .02), .1, .07, 0), 0xb9964e), dress(at(oval(.016, .016, .02), -.1, .07, 0), 0xb9964e),
      dress(new THREE.CylinderGeometry(.0165, .0175, .15, 7), 0x5b3a24, ['leather', 2, 30]), dress(at(oval(.028, .028, .02), 0, -.095, 0), 0xb9964e)
    ]);
    sword.position.set(.012, -.062, .012);
    arms[0].wrist.add(sword);
  }
  root.userData = { woman, gather, face, hips, torso, head, legs, arms, cape, sword, hilt, body };
  if (look.scale) root.scale.setScalar(look.scale);
  return root;
}
// Something held or carried, drawn in the same pixel style.
function prop(list) {
  const m = new THREE.Mesh(mergeGeometries(list), bodyMaterial);
  m.castShadow = true; m.layers.set(1); m.visible = false;
  return m;
}
