// ---------- Bodies: what people are made of (patterns, smooth surfaces, bones, cloth) ----------
// Every character is one skinned mesh with one shared look, so each costs a single draw. Colour is stored per
// vertex; cloth, mail, leather and so on come from a stack of tiny pixel patterns, also chosen per vertex.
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
const ramp = new THREE.DataTexture(new Uint8Array([84, 146, 210, 255]), 4, 1, THREE.RedFormat); ramp.needsUpdate = true;
// Two layers are not pictures: 'glow' shines by itself (holy light), 'rag' is cloth with holes and a torn hem.
// 'royal' is that cloth with a worn gold border and a great faded cross, for a king's back.
Object.assign(PATTERN, { glow: 10, rag: 11, royal: 12 });
const bodyMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
const bodyShader = function (s) {
  Object.assign(s.uniforms, { uPatterns: { value: patternStack }, uGlow: this.userData.uGlow, uFlash: this.userData.uFlash, uAura: this.userData.uAura });
  s.vertexShader = 'attribute vec3 pattern; varying vec3 vPattern;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPattern = pattern;');
  s.fragmentShader = `uniform mediump sampler2DArray uPatterns; varying vec3 vPattern; uniform vec3 uGlow, uAura; uniform float uFlash;
    float ragHash(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 4375.5); }
    float ragNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ragHash(i), ragHash(i + vec2(1, 0)), f.x), mix(ragHash(i + vec2(0, 1)), ragHash(i + vec2(1, 1)), f.x), f.y); }
  ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float layer = floor(vPattern.z + .5);
    if (layer > 10.5) {                                // x across, y 0 at the top to 1 at the hem
      if (layer > 11.5) {
        vec2 t = (floor(vPattern.xy * vec2(74.0, 92.0)) + .5) / vec2(74.0, 92.0); float use = ragNoise(t * vec2(15.0, 19.0)) * .6 + ragHash(floor(t * 90.0)) * .4;
        vec2 e = vec2(abs(t.x - .5) * (1.0 + t.y), t.y - .47) * vec2(1.0, 1.9); float arm = .045 + .16 * max(abs(e.x), abs(e.y)) * max(abs(e.x), abs(e.y)) * 4.0;      // arms that widen outward
        float cross = step(max(abs(e.x), abs(e.y)), .33) * max(step(abs(e.x), arm), step(abs(e.y), arm)); float ring = step(abs(length(e) - .4), .012);
        float gold = max(step(.462, abs(t.x - .5)), step(abs(t.y + .05 * ragNoise(vec2(t.x * 9.0, 1.0)) - .86), .014)); float thin = step(abs(abs(t.x - .5) - .44), .006);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .45, .2), max(cross * mix(.3, .78, smoothstep(.74, .5, use)), ring * smoothstep(.7, .4, use) * .45)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .43, .13), max(gold * smoothstep(.85, .5, use) * .9, thin * smoothstep(.7, .4, use) * .6));
      }
      float torn = ragNoise(vec2(vPattern.x * 9.0, vPattern.y * 2.6)) * .55 + ragNoise(vec2(vPattern.x * 27.0, vPattern.y * 5.0)) * .3;
      if (vPattern.y + torn * .5 > 1.12) discard;
      if (vPattern.y > .3 && ragNoise(vPattern.xy * vec2(8.0, 9.0) + 3.7) > .87) discard;
      diffuseColor.rgb *= texture(uPatterns, vec3(vPattern.xy * vec2(5.0, 9.0), 1.0)).r * 1.275;
      diffuseColor.rgb *= 1.0 - .45 * smoothstep(.98, 1.12, vPattern.y + torn * .5);
    } else if (layer > 9.5) { totalEmissiveRadiance += diffuseColor.rgb * uGlow * (.75 + .25 * uGlow); }
    else diffuseColor.rgb *= texture(uPatterns, vec3(vPattern.xy, layer)).r * 1.275;
    `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if (layer > 5.5 && layer < 6.5) {                  // steel shows what is around it: dark ground, a bright skyline, a cold sky
      float up = reflect(-normalize(vViewPosition), normal).y + .05 * diffuseColor.g, grey = dot(diffuseColor.rgb, vec3(.33)); float cold = 1.0 - smoothstep(.0, .22, diffuseColor.r - diffuseColor.b);
      vec3 tone = mix(diffuseColor.rgb, grey * vec3(.66, 1.02, 1.42), cold * .88);
      tone *= up < -.5 ? .6 : up < -.1 ? .84 : up < .03 ? .52 : up < .27 ? 1.0 : up < .4 ? 1.45 : up < .85 ? .95 : 1.15; diffuseColor.rgb = tone;
      totalEmissiveRadiance += tone * (up > .27 && up < .4 ? .5 : .1);
    }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);      // a thin cold edge, so nobody drowns in the dark
    totalEmissiveRadiance += diffuseColor.rgb * vec3(.55, .62, .8) * rim * .5 + uFlash * vec3(.9, .82, .7) + uAura * rim;`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (uAura.r > 0.0) { vec3 kc = gl_FragColor.rgb; float crease = clamp(length(fwidth(normal)) * .55, 0., .42), under = mix(.58, 1.08, smoothstep(-.75, .45, normal.y)); kc *= under * (1. - crease); float kl = dot(kc, vec3(.3, .59, .11)); kc = mix(vec3(kl) * vec3(1.04, 1., .92), kc, .86); kc = mix(kc, kc * smoothstep(-.12, .5, kl) * 1.28, .6); gl_FragColor = vec4(min(kc, 1.) * .93, .93); }');      // .93 tells 05-pixel.js: light goes round this one
};
const freshMaterial = () => { const m = bodyMaterial.clone(); m.userData = { uGlow: { value: new THREE.Vector3(1, 1, 1) }, uFlash: { value: 0 }, uAura: { value: new THREE.Vector3(0, 0, 0) } }; m.onBeforeCompile = bodyShader; return m; };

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
const oval = (rx, ry, rz) => { const small = Math.max(rx, ry, rz) < .013; return new THREE.SphereGeometry(1, small ? 6 : 10, small ? 3 : 6).scale(rx, ry, rz); };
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
    pat.push(uv.getX(i) * pattern[1], uv.getY(i) * pattern[2] + (pattern[3] || 0), PATTERN[pattern[0]]);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('pattern', new THREE.Float32BufferAttribute(pat, 3));
  if (!geo.index) geo.setIndex(Array.from({ length: p.count }, (_, i) => i));
  geo.deleteAttribute('uv'); if (sh) geo.deleteAttribute('shade');
  return geo;
}

// ----- The head: a smooth skull with the features pushed out of it -----
function sculptHead({ jaw = 1, nose = 1, age = 0, fine = 2 } = {}) {
  const geo = loft([[1.562, .02, .022, .066], [1.578, .043 * jaw, .046, .046], [1.6, .058 * jaw, .066, .026], [1.63, .067 * jaw, .08, .014],
    [1.665, .074, .089, .006], [1.7, .078, .094, 0], [1.735, .08, .098, -.006], [1.77, .075, .092, -.01], [1.797, .055, .069, -.014], [1.813, .016, .022, -.016]],
    { seg: fine > 3 ? 36 : 26, sub: fine, crowd: .1 });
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

const HOOD = [[1.5, .112, .108, -.02], [1.56, .104, .112, -.016], [1.62, .104, .12, -.012], [1.7, .108, .128, -.01], [1.77, .1, .126, -.012], [1.82, .072, .1, -.02], [1.848, .036, .06, -.03], [1.858, .006, .01, -.034]];
const hoodGap = y => y < 1.58 ? .32 + (y - 1.5) * 3.5 : y < 1.75 ? .62 + (y - 1.58) * 2.2 : .99 * Math.max(0, (1.832 - y) / .082) ** .6;
function hem(rings, gap, from, to, r) {                // a rolled edge round a hood's opening
  const pts = [], ring = y => { let k = 0; while (k < rings.length - 2 && y > rings[k + 1][0]) k++; const A = rings[k], B = rings[k + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1); return A.map((v, i) => v + ((B[i] ?? 0) - v) * t); };
  for (let y = from; y < to; y += .027) { const [, rx, rz, cz] = ring(y), a = Math.PI / 2 + gap(y); pts.push(V(rx * Math.cos(a), y, cz + rz * Math.sin(a) + .003)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...pts, ...pts.slice().reverse().map(p => V(-p.x, p.y, p.z))]), 44, r, 5);
}
const strand = (points, r, thin = .8, n = 8, sides = 5) => {      // a lock of hair, a strap, a chain: thinner toward its end
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), g = new THREE.TubeGeometry(curve, n, r, sides), p = g.attributes.position, c = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const k = 1 - (i / n) ** 1.6 * thin; for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } }
  return g;
};

// ----- Bones. Measured in a body 1.86 m tall; bigger people are the same body, scaled -----
// hips 0.95, waist 0.99, chest 1.2, head 1.56; hip joint 0.92, knee 0.50, ankle 0.09; shoulder 1.42, elbow 1.12, wrist 0.85.
function makeRig(wide = 0) {
  const root = new THREE.Group(), bones = [], bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  const hips = bone(root, 0, .95, 0), torso = bone(hips, 0, .04, 0), chest = bone(torso, 0, .21, 0), head = bone(chest, 0, .36, 0);
  const legs = [-1, 1].map(s => { const hip = bone(hips, s * .095, -.03, 0), knee = bone(hip, 0, -.42, 0); return { hip, knee, foot: bone(knee, 0, -.41, 0) }; });
  const arms = [-1, 1].map(s => {
    const shoulder = bone(chest, s * (.2 + wide), .22, 0), elbow = bone(shoulder, s * .04, -.3, 0), wrist = bone(elbow, s * .012, -.27, .012), fingers = bone(wrist, 0, -.065, .004);
    return { shoulder, elbow, wrist, fingers, tips: bone(fingers, 0, -.036, 0) };
  });
  const jaw = bone(head, 0, .075, .02), face = { jaw, gape: bone(head, 0, .0525, .098), brows: [-1, 1].map(s => bone(head, s * .032, .156, .0965)), lids: [-1, 1].map(s => bone(head, s * .031, .131, .0835)), lows: [-1, 1].map(s => bone(head, s * .031, .131, .0835)), lips: [-1, 1].map(s => bone(jaw, s * .02, -.0225, .078)), eyes: [-1, 1].map(s => bone(head, s * .031, .131, .0745)) };
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), index = new Map(bones.map((b, i) => [b, i])); let pieces = [];
  // weigh is a bone, or a function of position giving [boneA, boneB, shareOfB].
  function part(geo, color, weigh, pattern) {
    dress(geo, color, pattern); const p = geo.attributes.position, ids = [], w = [];
    for (let i = 0; i < p.count; i++) { const [a, b = a, t = 0] = typeof weigh === 'function' ? weigh(p.getX(i), p.getY(i), p.getZ(i)) : [weigh]; ids.push(index.get(a), index.get(b), 0, 0); w.push(1 - t, t, 0, 0); }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); pieces.push(geo);
  }
  function finish() {
    const mesh = new THREE.SkinnedMesh(mergeGeometries(pieces), freshMaterial()); root.add(mesh); mesh.bind(skeleton, new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(V(0, 1, 0), 2.4); mesh.castShadow = true; mesh.layers.set(1); root.userData = { hips, torso, chest, head, legs, arms, face, body: mesh, skeleton }; return root;
  }
  // The usual shares: spine, a skirt that follows the thighs, sleeves, and what lies between chest and head.
  const spine = (x, y) => y < 1.13 ? [hips, torso, smooth(y, .95, 1.09)] : [torso, chest, smooth(y, 1.1, 1.3)];
  const skirt = (share, top) => (x, y) => [hips, x < 0 ? legs[0].hip : legs[1].hip, (1 - smooth(y, top - .28, top)) * share * smooth(Math.abs(x), 0, .07)];
  const armOf = i => (x, y) => { const a = arms[i]; return y > 1.3 ? [a.shoulder, chest, smooth(y, 1.37, 1.5) * .6] : y > .95 ? [a.elbow, a.shoulder, smooth(y, 1.06, 1.19)] : [a.elbow]; };
  return { root, part, finish, hips, torso, chest, head, legs, arms, face, spine, skirt, armOf };
}
// Something held or lying about, drawn in the same pixel style.
function prop(list) { const m = new THREE.Mesh(mergeGeometries(list), freshMaterial()); m.castShadow = true; m.layers.set(1); return m; }
const mud = (hex, low, high) => (x, y) => tint(hex, .62 + .38 * smooth(y, low, high));      // darker toward the ground
// A hand: palm, four jointed fingers and a thumb, open and hanging down.
function handParts(rig, i, color, fat = 1, x0 = .252) {
  const s = i ? 1 : -1, hx = s * x0, arm = rig.arms[i], { part } = rig;
  part(loft([[.782, .017 * fat, .037 * fat, .016, hx], [.81, .02 * fat, .04 * fat, .016, hx], [.84, .02 * fat, .034 * fat, .014, hx], [.868, .021 * fat, .027 * fat, .012, hx]], { square: .25, seg: 10 }), color, (x, y) => [arm.wrist, arm.elbow, smooth(y, .845, .87) * .6]);
  [[-.012, .9], [.007, 1.08], [.026, 1.05], [.044, .85]].forEach(([z, l]) => { part(at(capsule(.0098 * fat, .026 * l), hx, .768, z), color, arm.fingers); part(at(capsule(.0085 * fat, .024 * l), hx, .733, z), color, arm.tips); });
  part(at(capsule(.0115 * fat, .034), hx - s * .012, .802, .05, .55, 0, -s * .25), color, arm.wrist);
}

// ----- Cloth that really hangs: points tied together, pulled by weight and wind, kept off the body -----
class Cloth {
  constructor({ cols, rows, width, length, flare = 1.4, color, scale = 1, hold, rag = true, bodies }) {
    Object.assign(this, { cols, rows, scale, hold, bodies }); const n = cols * rows, g = new THREE.BufferGeometry();
    this.p = Array.from({ length: n }, () => V(0, 1, 0)); this.q = this.p.map(v => v.clone()); this.links = []; this.carry = 0; this.age = 0;
    const col = [], pat = [], idx = [], c = new THREE.Color();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = j / (rows - 1), u = i / (cols - 1), wide = width * scale * (1 + (flare - 1) * v) / (cols - 1), tall = length * scale / (rows - 1), k = j * cols + i;
      if (i) this.links.push([k - 1, k, wide, 1]); if (j) this.links.push([k - cols, k, tall, 1]); if (j > 1) this.links.push([k - cols * 2, k, tall * 2, .25]); if (i > 1) this.links.push([k - 2, k, wide * 2, .12]);
      c.set(color(u, v)); col.push(c.r, c.g, c.b); pat.push(rag ? u : u * 5, rag ? v : v * 9, rag ? PATTERN[rag === true ? 'rag' : rag] : PATTERN.wool);
      if (i && j) idx.push(k - cols - 1, k - 1, k - cols, k - cols, k - 1, k);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('pattern', new THREE.Float32BufferAttribute(pat, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, freshMaterial()); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.layers.set(1); scene.add(this.mesh); this.pin = V(0, 0, 0); this.fresh = true;
  }
  hang(gust = 0) {                                     // one small step
    const { cols, rows, p, q, scale } = this, g = -17 * .0002778, t = wind.value;
    for (let k = cols; k < p.length; k++) {
      const a = p[k], b = q[k], vx = (a.x - b.x) * .965, vy = (a.y - b.y) * .965, vz = (a.z - b.z) * .965; b.copy(a); const w = .00006 * (1 + gust * 8);
      a.x += clamp(vx, -.11, .11) + Math.sin(t * 1.7 + k * .7) * w; a.y += clamp(vy, -.14, .14) + g; a.z += clamp(vz, -.11, .11) + Math.cos(t * 1.3 + k * .4) * w;
    }
    for (let turn = 0; turn < 4; turn++) {
      for (const [i, j, len, stiff] of this.links) {
        const a = p[i], b = p[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-5, k = (d - len) / d * stiff, fa = i < cols ? 0 : j < cols ? 1 : .5, fb = j < cols ? 0 : i < cols ? 1 : .5;
        if (stiff < .5 && d > len) continue; a.x += dx * k * fa; a.y += dy * k * fa; a.z += dz * k * fa; b.x -= dx * k * fb; b.y -= dy * k * fb; b.z -= dz * k * fb;
      }
      if (turn & 1) for (let k = cols; k < p.length; k++) {
        const a = p[k], w = this.wall; if (w) { const f = (a.x - w.x) * w.fx + (a.z - w.z) * w.fz - w.out; if (f > 0) { a.x -= w.fx * f; a.z -= w.fz * f; } if (a.y > w.top) a.y = w.top; }      // it never blows round to the front or over his head if (a.y < .025) { a.y = .025; q[k].x += (a.x - q[k].x) * .5; q[k].z += (a.z - q[k].z) * .5; }
        for (const [o, h, r] of this.capsules) {       // from o to h, r thick: push straight out
          const ax = h.x - o.x, ay = h.y - o.y, az = h.z - o.z, l = ax * ax + ay * ay + az * az, s = clamp(((a.x - o.x) * ax + (a.y - o.y) * ay + (a.z - o.z) * az) / l, 0, 1), dx = a.x - o.x - ax * s, dy = a.y - o.y - ay * s, dz = a.z - o.z - az * s, d = Math.hypot(dx, dy, dz);
          if (d < r) { const f = (r - d) / (d || 1e-5); a.x += dx * f; a.y += dy * f; a.z += dz * f; }
        }
      }
    }
  }
  update(dt, gust) {
    const { cols, rows, p, q } = this; this.hold(.5, this.pin); const from = this.was ||= this.pin.clone(), sx = (this.pin.x - from.x) * .62, sy = (this.pin.y - from.y) * .5, sz = (this.pin.z - from.z) * .62; from.copy(this.pin); if (!this.fresh) for (let k = cols; k < p.length; k++) for (const v of [p[k], q[k]]) { v.x += sx; v.y += sy; v.z += sz; }      // part of the body's own dash is shared, or it would fly like a flag
    for (let i = 0; i < cols; i++) this.hold(i / (cols - 1), this.pin.set(0, 0, 0)), p[i].copy(this.pin), q[i].copy(this.pin);
    this.capsules = this.bodies(); const far = this.fresh || p[cols].distanceTo(p[0]) > 3;
    if (far) { this.fresh = false; for (let k = cols; k < p.length; k++) { p[k].copy(p[k % cols]); p[k].y -= Math.floor(k / cols) * .08 * this.scale; q[k].copy(p[k]); } for (let i = 0; i < 90; i++) this.hang(0); }
    this.carry = Math.min(this.carry + dt, .05); while (this.carry >= 1 / 60) { this.hang(gust); this.carry -= 1 / 60; }
    const a = this.mesh.geometry.attributes.position; for (let k = 0; k < p.length; k++) a.setXYZ(k, p[k].x, p[k].y, p[k].z); a.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
const cloakWall = (a, k) => { const c = boneAt(a.u.hips, 0, 0, 0), w = a.u.cloak.wall ||= {}; w.x = c.x; w.z = c.z; w.fx = Math.sin(a.heading); w.fz = Math.cos(a.heading); w.out = .04 * k; w.top = boneAt(a.u.chest, 0, .3, -.1, c).y; };
const boneAt = (b, x, y, z, out = V(0, 0, 0)) => out.set(x, y, z).applyMatrix4(b.matrixWorld);
// What a cloak must stay clear of: back, seat and both legs.
const bodyCapsules = (u, k, fat = 1) => [[boneAt(u.chest, 0, .2, -.01), boneAt(u.hips, 0, -.02, -.01), .15 * k * fat], ...u.legs.flatMap(l => { const a = boneAt(l.hip, 0, 0, 0), b = boneAt(l.knee, 0, 0, 0), c = boneAt(l.foot, 0, 0, -.02); return [[a, b, .115 * k * fat], [b, c, .1 * k * fat]]; })];
const dropModel = m => m.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); });
