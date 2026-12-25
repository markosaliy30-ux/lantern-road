// ---------- The farms of the east: fields, crops, hedges ----------
// Three layers. ACRE_SHEET: one coloured cloth for each group of fields; near you it is bare soil, far off it rises to the height
// and the colour of the crop, so the patchwork can be read from any hill. Crops: a patch of 2 m of each plant, drawn wherever it
// is wanted near the player in one draw for each kind and shape; every plant sinks away at a distance of its own, as in windy().
// Barriers: hedges, walls, rails, vines and stooks, likewise one draw for each kind and shape.
{
  // What each field looks like: soil and far colour (as light, not as paint), height of the crop, metres between rows, width of the swaths, how strongly they show, and whether it is green ground.
  const SOIL = 0x6d5130, KINDS_OF_FIELD = {
    wheat: [0x7d5d30, [.50, .325, .085], .8, .5, 12, .16, 0], barley: [0x77663a, [.47, .41, .17], .7, .5, 12, .14, 0], rape: [0x5f5a34, [.66, .53, .05], .85, .5, 12, .16, 0], flax: [0x5f5a34, [.20, .29, .46], .5, .5, 10, .1, 0],
    lavender: [0x7a6244, [.27, .19, .42], .45, 1, 2, .3, 0], cabbage: [0x5c4a33, [.21, .28, .13], .2, 1, 4, .16, 0], plough: [0x5c4833, [.15, .097, .055], .08, 1, 6, .12, 0], stubble: [0xa88a4c, [.52, .39, .185], .1, .5, 5, .13, 0],
    hay: [0x8a8a4a, [.40, .43, .13], .06, 2.5, 5, .22, 1], meadow: [0x5f7a3a, [.24, .33, .085], .25, 0, 0, 0, 1], pasture: [0x5f7a3a, [.185, .31, .075], .04, 0, 0, 0, 1], orchard: [0x5f7a3a, [.17, .27, .07], .05, 0, 0, 0, 1], vines: [0x7a6540, [.23, .27, .10], .3, 2.4, 0, .5, 0]
  };

  // ----- The cloth -----
  const soil = canvasTexture(128, g => {
    for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const v = 172 + Math.floor(rand() * 4) * 20 + (rand() < .05 ? -46 : 0); g.fillStyle = `rgb(${v},${v * .96 | 0},${v * .9 | 0})`; g.fillRect(x, y, 2, 2); }
  }, true); soil.minFilter = THREE.NearestMipmapLinearFilter; soil.generateMipmaps = true;
  const cloth = new THREE.MeshLambertMaterial({ map: soil, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  cloth.onBeforeCompile = s => {
    s.uniforms.uFrom = acres.from; s.uniforms.uAcre = acres.look; s.uniforms.tTurf = { value: turfTexture };
    s.vertexShader = `attribute vec4 info; attribute vec3 crop, earth; attribute vec2 row; attribute float brim, green; uniform vec3 uFrom; uniform vec4 uAcre; varying vec4 vInfo; varying vec3 vCrop, vEarth, vAt; varying vec2 vRow; varying float vFar, vMid;\n` + s.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position; float away = distance(uFrom.xz, position.xz); vFar = smoothstep(uAcre.z - 34.0, uAcre.z - 9.0, away);
      transformed.y += vFar * (1.0 - uRuin.x) * info.x * smoothstep(0.0, 1.6, brim) * .8 + away * .0007; vInfo = info; vCrop = crop; vEarth = earth; vRow = row; vAt = vec3(position.xz, brim); vInfo.x = green; vMid = max(vFar, .62 * smoothstep(7.0, 34.0, away));`);
    s.fragmentShader = `uniform sampler2D tTurf; varying vec4 vInfo; varying vec3 vCrop, vEarth, vAt; varying vec2 vRow; varying float vFar, vMid;
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 dot8 = floor(vAt.xy * 8.0); float fine = 1.0 - smoothstep(.06, .3, fwidth(vAt.x) + fwidth(vAt.y)), rag = (grain(dot8) - .5) * .5 * fine; if (vAt.z + rag < .12) discard;
      vec2 at = floor(vAt.xy * 2.0) * .5; float patchy = sin(at.x * .31 + sin(at.y * .23) * 1.5) * sin(at.y * .27) + sin(at.x * .13 + at.y * .19) + (grain(at) - .5) * .7; float tone = patchy > .8 ? 1.12 : patchy < -.8 ? .87 : patchy < -.2 ? .95 : 1.0;
      vec4 clod = texture2D(map, vRow / 3.2), lawn = texture2D(tTurf, vec2(vAt.x, -vAt.y));
      float rowy = vInfo.y > 0.0 ? abs(fract(vRow.x / vInfo.y) - .5) * 2.0 : .5, see = 1.0 - smoothstep(.25, .9, fwidth(vRow.x) / max(vInfo.y, .01)); rowy = mix(.5, step(.45, rowy), see);
      float swath = vInfo.z > 0.0 ? mix(.5, step(.5, fract(vRow.x / vInfo.z)), 1.0 - smoothstep(.3, .9, fwidth(vRow.x) / vInfo.z)) : .5;
      vec3 near = vInfo.x > .5 ? lawn.rgb * (vEarth / vec3(.115, .194, .042)) * (1.0 + (swath - .5) * vInfo.w * 1.6) : vEarth * clod.rgb * (.74 + .5 * rowy);
      vec3 far = vCrop * tone * (1.0 + (rowy - .5) * vInfo.w * 1.3) * (1.0 + (swath - .5) * vInfo.w * 1.6) * (.93 + .14 * mix(.5, grain(floor(vAt.xy * 4.0)), fine));
      diffuseColor.rgb = mix(near * tone, far, vMid);`).replace('#include <color_fragment>', '#include <color_fragment>\nif (uRuin.x > .5) scorch(diffuseColor.rgb, totalEmissiveRadiance, vAt.xy);'); s.fragmentShader = SCORCH + s.fragmentShader;      // hook: nuke
  };
  cloth.customProgramCacheKey = () => 'acre cloth';
  const heaps = new Map(), shade = new THREE.Color();
  for (const f of ACRES.fields) {
    const id = Math.floor(f.x0 / 110) + ',' + Math.floor(f.z0 / 110), h = heaps.get(id) || heaps.set(id, { pos: [], nor: [], row: [], info: [], crop: [], earth: [], brim: [], green: [], idx: [] }).get(id);
    const [ground, crop, tall, rows, swath, show, green] = KINDS_OF_FIELD[f.kind], nx = Math.round((f.x1 - f.x0) / 3), nz = Math.round((f.z1 - f.z0) / 3), from = h.pos.length / 3; shade.set(ground); const odd = 1 + .07 * Math.sin(f.i * 5.1);
    const step = (i, n, a, b) => i <= 0 ? a : i >= n + 2 ? b : i === 1 ? a + 1.2 : i === n + 1 ? b - 1.2 : a + (b - a) * (i - 1) / n;
    for (let j = 0; j <= nz + 2; j++) for (let i = 0; i <= nx + 2; i++) {
      const u = step(i, nx, f.x0, f.x1), v = step(j, nz, f.z0, f.z1), [x, z] = acreBend(u, v), brim = Math.min(u - f.x0, f.x1 - u, v - f.z0, f.z1 - v, acreGap(x, z));
      h.pos.push(x, .03, z); h.nor.push(0, 1, 0); h.row.push(...(f.along ? [v - f.z0, u] : [u - f.x0, v])); h.info.push(tall, rows, swath, show); h.crop.push(crop[0] * odd, crop[1] * odd, crop[2] * odd); h.earth.push(shade.r * odd, shade.g * odd, shade.b * odd); h.brim.push(brim + .14); h.green.push(green);
      if (i && j && true) { const k = from + i + j * (nx + 3), w = nx + 3; h.idx.push(k - w - 1, k - 1, k - w, k - w, k - 1, k); }
    }
  }
  for (const h of heaps.values()) {
    const keep = []; for (let i = 0; i < h.idx.length; i += 3) if (h.brim[h.idx[i]] > -.2 || h.brim[h.idx[i + 1]] > -.2 || h.brim[h.idx[i + 2]] > -.2) keep.push(h.idx[i], h.idx[i + 1], h.idx[i + 2]);
    const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', h.pos, 3], ['normal', h.nor, 3], ['row', h.row, 2], ['uv', h.row, 2], ['info', h.info, 4], ['crop', h.crop, 3], ['earth', h.earth, 3], ['brim', h.brim, 1], ['green', h.green, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.setIndex(keep); g.computeBoundingSphere(); const m = new THREE.Mesh(g, cloth); m.receiveShadow = true; m.renderOrder = 7; scene.add(m); acres.sheets.push(m);
  }

  // Tracks with a green ridge between the ruts, and trodden yards.
  const dirt = [];
  for (const p of ACRES.paths) for (const e of [-1, 1]) {
    const pos = [], uv = [], nor = [], idx = [];
    p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, X = -(b[1] - a[1]) / l, Z = (b[0] - a[0]) / l; for (const o of [.22 + .07 * Math.sin(i * 1.3 + e), 1.25 + .16 * Math.sin(i * .9 + e * 2)]) { pos.push(x + X * o * e, .05, z + Z * o * e); uv.push((x + X * o * e) * .022, (z + Z * o * e) * .03); nor.push(0, 1, 0); } if (i) { const k = i * 2; idx.push(...(e > 0 ? [k - 2, k - 1, k, k - 1, k + 1, k] : [k - 2, k, k - 1, k - 1, k, k + 1])); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); dirt.push(g);
  }
  for (const [x, z, r] of [...ACRES.yards.map(([x, z, r]) => [x, z, r * .86]), ...ACRES.mills.map(([x, z]) => [x, z, 5]), ...ACRES.ponds.map(([x, z, r]) => [x, z, r + .8])]) {
    const g = new THREE.RingGeometry(0, r, 26, 4), q = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), f = 1 + .07 * Math.sin(a * 3 + x) + .05 * Math.sin(a * 7 + z); q.setXY(i, q.getX(i) * f, q.getY(i) * f); uv.setXY(i, (q.getX(i) + x) * .022, (q.getY(i) + z) * .03); }
    dirt.push(g.rotateX(-Math.PI / 2).translate(x, .054, z));
  }
  const piles = new Map(); for (const g of dirt) { g.computeBoundingSphere(); const c = g.boundingSphere.center, id = Math.floor(c.x / 170) + ',' + Math.floor(c.z / 170); (piles.get(id) || piles.set(id, []).get(id)).push(g); }
  for (const list of piles.values()) { const m = new THREE.Mesh(merge(list.map(g => g.toNonIndexed())), townMaterials.dirt); m.geometry.computeBoundingSphere(); m.receiveShadow = true; m.renderOrder = 6; scene.add(m); acres.sheets.push(m); }
  const pools = new THREE.Mesh(merge(ACRES.ponds.map(([x, z, r]) => { const g = new THREE.CircleGeometry(r, 26), q = g.attributes.position; for (let i = 1; i < q.count; i++) { const f = 1 + .06 * Math.sin(i * .9 + x); q.setXY(i, q.getX(i) * f, q.getY(i) * f); } return g.rotateX(-Math.PI / 2).translate(x, .09, z); })), new THREE.MeshLambertMaterial({ color: 0x4d8c93, emissive: 0x0c1c20 }));
  pools.geometry.computeBoundingSphere(); pools.receiveShadow = true; scene.add(pools); acres.sheets.push(pools);

  // ----- Plants -----
  // A shape is a list of corners: [x, y, z, half width across x, across z, how far up its bands of colour it is (or -1: its own colour), own colour].
  const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, blade = (h, w, lean, w1 = w * .3, u0 = 0, u1 = 1) => [[0, 0, 0, -w, 0, u0], [0, 0, 0, w, 0, u0], [0, h, lean, w1, 0, u1]];
  const YELLOW = lin(0xf4d012), GOLD = lin(0xdfae0a), BLUE = lin(0x7397ec), DEEP = lin(0x4f70cf), LILAC = lin(0x8d62cf), VIOLET = lin(0x6b43ad), PALE = lin(0xb596e4), LEAF = [.09, .2, .04], LEAFD = [.05, .12, .025];
  const dab = (x, y, z, s, c) => [[x - s, y, z, 0, 0, -1, c], [x + s, y, z, 0, 0, -1, c], [x, y + s * 1.5, z + s * .3, 0, 0, -1, c]], star = (x, y, z, s, c) => [...dab(x, y - s * .5, z, s, c), [x + s, y + s * .4, z, 0, 0, -1, c], [x - s, y + s * .4, z, 0, 0, -1, c], [x, y - s * 1.05, z, 0, 0, -1, c]];
  const CORN = { wheat: ['.10, .075, .02', '.30, .20, .05', '.50, .34, .085', '.80, .55, .16'], barley: ['.09, .085, .03', '.27, .25, .08', '.47, .42, .16', '.74, .68, .33'], green: ['.030, .085, .017', '.066, .185, .032', '.145, .32, .055', '.36, .55, .115'], leek: ['.03, .08, .02', '.07, .17, .04', '.13, .27, .06', '.2, .36, .09'], straw: ['.30, .22, .08', '.48, .36, .15', '.62, .48, .21', '.72, .58, .28'] };
  const PLANTS = {
    wheat: { bands: 'wheat', tall: 1.06, sway: .11, rows: .25, step: .138, size: [.85, 1.12], shape: l => l > 1 ? [...blade(.8, .016, .02, .012, 0, .6), [0, .64, .02, -.045, 0, .72], [0, .64, .02, .045, 0, .72], [0, 1.08, .1, 0, 0, 1]] : [...blade(.74, .013, .02, .009, 0, .68), [0, .72, .02, -.034, 0, .72], [0, .74, .03, .034, 0, .74], [0, .97, .07, .02, 0, .92], ...(l ? [] : [[0, .72, .02, -.034, 0, .72], [0, .97, .07, .02, 0, .92], [0, .95, .06, -.02, 0, .92], [0, .95, .06, -.02, 0, .92], [0, .97, .07, .02, 0, .92], [0, 1.06, .11, 0, 0, 1], [0, .35, 0, 0, 0, .3], [.03, .38, 0, 0, 0, .3], [.16, .28, .08, 0, 0, .4]])] },
    barley: { bands: 'barley', tall: .95, sway: .13, rows: .25, step: .138, size: [.82, 1.05], shape: l => [...blade(.68, .012, .03, .008, 0, .6), [0, .64, .03, -.035, 0, .72], [0, .64, .03, .035, 0, .72], [0, .84, .15, 0, 0, .86], ...(l > 1 ? [] : [[0, .74, .08, -.03, 0, .85], [0, .74, .08, .03, 0, .85], [0, .97, .22, 0, 0, 1], ...(l ? [] : [[0, .3, 0, 0, 0, .3], [-.03, .33, 0, 0, 0, .3], [-.16, .24, .06, 0, 0, .45]])])] },
    rape: { bands: 'leek', tall: 1, sway: .07, rows: .33, step: .2, size: [.85, 1.15], shape: l => l > 1 ? [...blade(.85, .03, .02, .02, 0, .9), ...dab(0, .72, .02, .13, YELLOW), ...dab(.05, .62, -.05, .1, GOLD)] : [...blade(.85, .014, .02, .01, 0, .9), [0, .2, 0, 0, 0, .3], [.05, .3, .02, 0, 0, .5], [.2, .3, .1, 0, 0, .7], ...dab(0, .82, .02, .075, YELLOW), ...dab(.08, .74, .04, .06, YELLOW), ...dab(-.08, .72, -.02, .065, GOLD), ...(l ? [] : [[0, .15, 0, 0, 0, .3], [-.05, .25, .02, 0, 0, .5], [-.19, .22, -.1, 0, 0, .7], ...dab(.02, .68, -.08, .06, GOLD), ...dab(-.03, .9, .05, .05, YELLOW)])] },
    flax: { bands: 'leek', tall: .62, sway: .06, rows: .25, step: .17, size: [.8, 1.15], shape: l => l > 1 ? [...blade(.5, .02, .02, .015, 0, 1), ...dab(0, .42, .02, .085, BLUE)] : [...blade(.52, .009, .02, .006, 0, .95), ...star(0, .56, .02, .045, BLUE), ...dab(.07, .44, -.04, .045, DEEP), ...(l ? [] : dab(-.07, .4, .05, .042, BLUE))] },
    lavender: { bands: 'leek', tall: .55, sway: .03, rows: 1, step: .4, size: [.85, 1.12], jitter: .05, shape: l => { const out = [], n = [15, 9, 4][l], w = [.022, .034, .075][l]; for (let i = 0; i < n; i++) { const a = i * 2.399, r = .3 * Math.sqrt((i + .4) / n), c = Math.cos(a), s = Math.sin(a), h = .52 - r * .55; out.push([c * r * .3, 0, s * r * .3, -w * .6, 0, 0], [c * r * .3, 0, s * r * .3, w * .6, 0, 0], [c * r, h * .62, s * r, 0, 0, .8], ...[[c * r * .92, h * .5, s * r * .92, -w, 0], [c * r * .92, h * .5, s * r * .92, w, 0], [c * r * 1.12, h + .06, s * r * 1.12, 0, 0]].map((p, k) => [...p, -1, k === 2 ? PALE : i % 3 ? LILAC : VIOLET])); } return out; } },
    cabbage: { bands: 'leek', tall: .4, sway: .004, rows: .67, step: .55, size: [.85, 1.15], jitter: .05, shape: l => { const out = [], ring = (n, r, y0, y1, w, c, off) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + off, x = Math.cos(a), z = Math.sin(a), p = (R, y, W) => [x * R - z * W, y, z * R + x * W, 0, 0, -1, c]; out.push(p(.04, .03, 0), p(r * .7, y0, w), p(r * .7, y0, -w), p(r * .7, y0, w), p(r, y1, 0), p(r * .7, y0, -w)); } }; if (l > 1) { ring(4, .3, .08, .16, .16, [.10, .2, .06], 0); ring(3, .15, .16, .24, .1, [.3, .42, .14], 1); } else { ring(6, .31, .05, .12, .12, [.055, .15, .045], 0); ring(5, .24, .11, .22, .1, [.12, .26, .08], .5); if (!l) ring(4, .16, .15, .28, .08, [.24, .37, .12], .9); ring(3, .1, .2, .25, .07, [.42, .55, .2], .2); } return out; } },
    stubble: { bands: 'straw', tall: .24, sway: 0, rows: .5, step: .16, size: [.7, 1.2], short: true, shape: l => [...blade(.22, .014, .03, .012, .1, 1), ...(l ? [] : [...blade(.17, .013, -.04, .011, .1, .9), ...blade(.12, .013, .02, .011, 0, .7).map(p => [p[0] + .05, ...p.slice(1)])])] },
    grass: { bands: 'green', tall: .52, sway: .08, rows: 0, count: 114, size: [.45, 1.2], short: true, bend: true, hues: true, shape: l => l ? [[0, 0, 0, -.034, 0, 0], [0, 0, 0, .034, 0, 0], [0, .5, .15, .012, 0, 1]] : [[0, 0, 0, -.03, 0, 0], [0, 0, 0, .03, 0, 0], [0, .26, .04, .018, 0, .5], [0, 0, 0, -.03, 0, 0], [0, .26, .04, .018, 0, .5], [0, .26, .04, -.018, 0, .5], [0, .26, .04, -.018, 0, .5], [0, .26, .04, .018, 0, .5], [0, .52, .16, 0, 0, 1]] },
    sward: { bands: 'green', tall: .95, sway: .1, rows: 0, count: 100, size: [.5, 1.15], bend: true, hues: true, shape: l => l ? [[0, 0, 0, -.03, 0, 0], [0, 0, 0, .03, 0, 0], [0, .85, .2, .01, 0, 1]] : [[0, 0, 0, -.022, 0, 0], [0, 0, 0, .022, 0, 0], [0, .5, .06, .014, 0, .6], [0, .45, .05, -.012, 0, .55], [0, .5, .06, .014, 0, .6], [0, .95, .24, 0, 0, 1]] },
    bloom: { bands: 'green', tall: .6, sway: .08, rows: 0, count: 11, size: [.7, 1.25], shape: (l, i) => { const c = [[0xfbf8ee, .055], [0xd8301c, .06], [0xf6d21f, .035], [0x4f70e0, .04], [0xfbf8ee, .05], [0xc75ba8, .05]][(i || 0) % 6], h = .42 + (i || 0) % 4 * .07; return [...blade(h, .01, .02, .006, 0, .8), ...star(0, h + .03, .02, c[1] * (l > 1 ? 1.6 : 1.15), lin(c[0])), ...(l ? [] : star(.002, h + .04, .035, .018, lin(i % 6 === 1 ? 0x1c1210 : 0xf2b417)))]; } }
  };
  const lay = (P, l) => {                              // 2 m of it as one shape; root: where in the patch each plant stands, and its turn in the thinning out
    const spots = [], pos = [], root = [], side = [], up = [], col = [], nor = [];
    if (P.rows) for (let x = -1 + P.rows / 2; x < 1; x += P.rows) for (let z = -1 + P.step / 2; z < 1; z += P.step) spots.push([x + between(-1, 1) * (P.jitter ?? .06), z + between(-1, 1) * (P.jitter ?? .04)]); else { let x, z; for (let i = 0; i < P.count; i++) { if (i % 12 === 0 || P.count < 20) { x = between(-1, 1); z = between(-1, 1); } spots.push([x + between(-.17, .17), z + between(-.17, .17)]); } }
    const order = spots.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    order.forEach((k, i) => {
      const rank = i / order.length, a = rand() * 6.283, s = between(...P.size), c = Math.cos(a) * s, q = Math.sin(a) * s, light = between(.84, 1.12), [X, Z] = spots[k]; if (l > 1 && rank > .4 || l === 1 && rank > .92) return;
      for (const [x, y, z, w, , u, own] of P.shape(l, k)) { pos.push(x * c + z * q, y * s, z * c - x * q); side.push(w * c, -w * q); root.push(X, Z, rank); up.push(u); nor.push(0, 1, 0); own ? col.push(own[0] * light, own[1] * light, own[2] * light) : col.push(light, light, light); }
    });
    const g = new THREE.InstancedBufferGeometry(); for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['root', root, 3], ['side', side, 2], ['up', up, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); return g;
  };
  const sow = (P, l) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), b = CORN[P.bands];
    m.onBeforeCompile = s => {
      s.uniforms.uTime = wind; s.uniforms.uPlayer = playerPos; s.uniforms.uFrom = acres.from; s.uniforms.uAcre = acres.look;
      s.vertexShader = `attribute vec4 spot; attribute vec3 root; attribute vec2 side; attribute float up; uniform float uTime; uniform vec3 uPlayer, uFrom; uniform vec4 uAcre; varying float vUp;\n` + s.vertexShader.replace('#include <project_vertex>', `
        vec2 way = vec2(cos(spot.z), sin(spot.z)); vec3 foot = vec3(spot.x + root.x * way.x + root.y * way.y, 0.0, spot.y - root.x * way.y + root.y * way.x);
        float d = distance(uFrom.xz, foot.xz), end = ${P.short ? 'uAcre.y' : 'uAcre.z'}, share = ${P.short ? '1.0 - .82 * smoothstep(6.0, 25.0, d)' : '1.0 - .86 * smoothstep(6.0, 42.0, d)'};
        float whole = clamp((share * uAcre.x * 1.1 - root.z) / .1, 0.0, 1.0) * (1.0 - smoothstep(end - 13.0, end, d));
        vec3 body = transformed; body.xz += side * max(1.0, d * ${P.hues ? '.085' : '.075'}); vec3 world = foot + vec3(body.x * way.x + body.z * way.y, body.y, body.z * way.x - body.x * way.y) * whole;
        float tip = clamp(body.y / ${P.tall.toFixed(2)}, 0.0, 1.0), gust = sin(uTime * .6 + world.x * .12 + world.z * .09) * .5 + .8, sway = (sin(uTime * 1.7 + world.x * .45 + world.z * .3) + sin(uTime * 3.9 + world.x * 1.7 + world.y * 2.0) * .3) * ${P.sway.toFixed(3)} * gust * whole;
        world.x += sway * tip * tip; world.z += sway * .55 * tip * tip;
        vec2 off = world.xz - uPlayer.xz; float gap = length(off), push = smoothstep(.85, 0.0, gap) * step(uPlayer.y, .5) * tip; world.xz += off / max(gap, .001) * push * .35; world.y -= push * .24;
        vUp = up; hill = hillAt(world); transformed = world; world.y += hill.x; vec4 mvPosition = viewMatrix * vec4(world, 1.0); ${LEAN}
        ${P.hues ? 'vColor *= spot.w < .22 ? vec3(.78, .9, 1.0) : spot.w < .6 ? vec3(1.0) : spot.w < .85 ? vec3(1.12, 1.06, .9) : vec3(1.4, 1.12, .75);' : 'vColor *= .9 + .2 * spot.w;'} gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = 'varying float vUp;\n' + s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= vColor; if (vUp > -.01) diffuseColor.rgb *= vUp < .22 ? vec3(${b[0]}) : vUp < .5 ? vec3(${b[1]}) : vUp < .8 ? vec3(${b[2]}) : vec3(${b[3]});`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = .7;');
    };
    m.customProgramCacheKey = () => 'sown' + P.bands + P.tall + P.sway + !!P.short + !!P.hues; return m;
  };
  const REACH2 = [[0, 13], [13, 31], [31, 1e3]];        // which shape at what distance

  // ----- Things: hedges, walls, rails, gates, vines, sheaves. Each has a near, a middle and a far look: lists of [shape, material]. -----
  const wood = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), leafy = forest[6].near[0][1], bush = forest[6].near[0][0], thinBush = forest[6].plain[0][0];
  const plank = (w, h, d, x, y, z, c, rz = 0, ry = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), tint(c, between(.82, 1.12)));
  const shaped = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; }, lump = (x, y, z) => 1 + .1 * Math.sin(x * 5.1 + y * 3.7 + z * 4.3);
  const core = (h, w, c) => paint(shaped(new THREE.BoxGeometry(2.1, h, w, 3, 2, 1).translate(0, h / 2, 0), (x, y, z) => [x, y * lump(x, 0, z), z * (y > h * .8 ? .62 : 1) * lump(x, y, 0)]).toNonIndexed(), (x, y) => tint(c, .62 + .5 * y / h));
  const clad = g => { const h = g.clone(); h.deleteAttribute('aFade'); return h.index ? h.toNonIndexed() : h; }, hedge = src => merge([-.68, 0, .68].map((x, i) => clad(src).scale(1.02, 1.42 + (i % 2) * .16, .92).rotateY(i * 2.1 + .3).translate(x, .3, (i % 2 - .5) * .12)));
  const stones = () => { const out = []; for (let r = 0; r < 4; r++) for (let x = -1 + (r % 2) * .12; x < .98;) { const w = between(.24, .46), h = .2, d = .42 - r * .045; out.push(paint(shaped(new THREE.BoxGeometry(w * .97, h, d).translate(x + w / 2, r * .19 + h / 2, 0), (a, b, c) => [a + between(-.02, .02), b + between(-.018, .018), c + between(-.03, .03)]).toNonIndexed(), tint([0x8d8678, 0x9a9384, 0x7d776a, 0x868c74][Math.floor(rand() * 4)], between(.8, 1.1)))); x += w; } for (let x = -.94; x < 1; x += .17) out.push(paint(new THREE.BoxGeometry(.13, .24, .34).rotateZ(between(-.25, .1)).translate(x, .86, 0).toNonIndexed(), tint(0x8b8576, between(.8, 1.12)))); return merge(out); };
  const slab = (w, h, d, c, y = h / 2) => paint(new THREE.BoxGeometry(w, h, d).translate(0, y, 0), (a, b) => tint(c, .75 + .3 * b / h));
  const rail = merge([paint(new THREE.BoxGeometry(.11, 1.15, .11).translate(-1, .57, 0), 0x6b4c31), paint(new THREE.BoxGeometry(.09, 1.05, .09).rotateZ(.04).translate(0, .52, 0), 0x5f432b), ...[.36, .68, .98].map((y, i) => plank(2.08, .085, .055, 0, y, .06, 0x7a583a, i % 2 ? .02 : -.018))]);
  const gate = merge([paint(new THREE.BoxGeometry(.16, 1.35, .16).translate(-1.05, .67, 0), 0x5a3f28), ...[.25, .5, .75, 1].map(y => plank(2, .09, .045, 0, y, 0, 0x8a6a48)), ...[-.95, .95].map(x => plank(.09, .95, .06, x, .62, 0, 0x7a5a3a)), plank(2.1, .08, .04, 0, .62, .03, 0x7a5a3a, .38)]);
  const straw = (r0, r1, h, x, z, y, lean, light) => paint(new THREE.CylinderGeometry(r1, r0, h, 7, 1).translate(0, y, 0).rotateX(lean).translate(x, 0, z), (a, b, c) => tint(light ? 0xe0b95c : 0xc39a48, .72 + .3 * Math.abs(Math.sin(a * 31 + c * 27)) + b * .1));
  const stook = merge([[-.22, .24, -.24], [.22, .24, -.24], [-.22, -.24, .24], [.22, -.24, .24]].flatMap(([x, z, l]) => [straw(.2, .09, .62, x, z, .31, l), straw(.08, .24, .42, x, z, .82, l, 1)]));
  const cock = paint(shaped(new THREE.SphereGeometry(1, 11, 5, 0, 6.3, 0, 1.6), (x, y, z) => [x * .82 * lump(x * 2, y, z), y * 1.05, z * .82 * lump(z * 2, y, x)]).toNonIndexed(), (x, y, z) => tint(0xb9ab58, .62 + .3 * y + .16 * Math.abs(Math.sin(x * 23 + z * 19 + y * 31))));
  const vineLeaf = (n, s) => { const out = []; for (let i = 0; i < n; i++) out.push(card(V(-1 + (i + .5) / n * 2, .75 + .42 * Math.sin(i * 2.4), .16 * Math.sin(i * 4.1)), between(.5, .68) * s, V(-1 + (i + .5) / n * 2, .5, 0), new THREE.Color().setScalar(between(.75, 1.15)), new THREE.Euler(between(-.5, .5), between(-1.2, 1.2), between(0, 6)))); return merge(out); };
  const vineWood = fruit => merge([plank(.07, 1.5, .07, -.9, .75, 0, 0x7a5c3c), paint(limb(V(0, 0, 0), V(.12, .75, 0), .045, .03), 0x4a3524), plank(2, .02, .02, 0, 1.1, 0, 0x4a3a2a), ...(fruit ? [-.7, -.2, .25, .6, .85].flatMap((x, i) => [0, 1].map(k => paint(new THREE.OctahedronGeometry(.085 - k * .025).scale(1, 1.25, 1).translate(x, .62 - k * .12 + i % 2 * .1, i % 2 ? .22 : -.2), i % 3 ? 0x4a2a63 : 0x6a3a74))) : [])].map(g => g.index ? g.toNonIndexed() : g));
  const dummyOf = () => merge([plank(.08, 2.1, .08, 0, 1.05, 0, 0x6a4a2e), plank(1.55, .07, .07, 0, 1.5, 0, 0x6a4a2e, .05), paint(shaped(new THREE.CylinderGeometry(.2, .3, .78, 8, 2), (x, y, z) => [x * lump(x * 3, y, z), y, z * .7]).translate(0, 1.22, 0), 0x6d5a3a), ...[-1, 1].flatMap(s => [paint(new THREE.CylinderGeometry(.085, .12, .56, 6).rotateZ(s * 1.52).translate(s * .46, 1.5, 0), 0x6d5a3a), ...Array.from({ length: 5 }, (_, i) => paint(new THREE.ConeGeometry(.02, .24, 3).rotateZ(-s * (1.57 + (i - 2) * .22)).translate(s * .84, 1.52 + (i - 2) * .025, (i % 2 - .5) * .05), 0xd8b45c))]), plank(.24, .2, .02, .07, 1.2, .2, 0x8a3a2c, .1), ...Array.from({ length: 9 }, (_, i) => paint(new THREE.ConeGeometry(.02, .26, 3).rotateX(Math.PI).translate(Math.cos(i * .7) * .22, .76, Math.sin(i * .7) * .16), 0xcfa850))]);
  const face = merge([paint(new THREE.SphereGeometry(.2, 9, 7).scale(1, 1.1, 1).translate(0, .2, 0), (x, y) => tint(0xcdb487, .7 + y)), paint(new THREE.CylinderGeometry(.42, .44, .035, 12).rotateX(-.08).translate(0, .34, 0), 0xb99448), paint(new THREE.CylinderGeometry(.13, .22, .26, 9).translate(0, .47, 0), 0xc9a352), paint(new THREE.CylinderGeometry(.215, .225, .05, 9).translate(0, .37, 0), 0x7a2f2a), ...[-1, 1].map(s => paint(new THREE.SphereGeometry(.028, 5, 4).translate(s * .075, .22, .185), 0x1c1512)), plank(.13, .015, .02, 0, .1, .185, 0x3a2418), paint(new THREE.ConeGeometry(.025, .13, 5).rotateX(1.57).translate(0, .16, .24), 0xc87a30)].map(g => g.index ? g.toNonIndexed() : g)); acres.face = face; acres.wood = wood;
  const THINGS = {
    hedge: [[[hedge(bush), leafy], [core(1.05, .7, 0x2f4a1c), wood]], [[hedge(thinBush), leafy], [core(1.1, .8, 0x35521f), wood]], [[core(1.45, 1.1, 0x466428), wood]]],
    wall: [[[stones(), wood]], [[merge([slab(2.02, .78, .4, 0x827c6e), slab(2.02, .2, .34, 0x938d7e, .87)]), wood]], [[slab(2.02, .95, .4, 0x8b8576), wood]]],
    rail: [[[rail, wood]], [[merge([slab(.1, 1.1, .1, 0x6b4c31).translate(-1, 0, 0), ...[.36, .68, .98].map(y => slab(2.05, .08, .03, 0x74543a, y))]), wood]], [[merge([.4, .9].map(y => paint(new THREE.PlaneGeometry(2.05, .14).translate(0, y, 0), 0x6f5238))), wood]]],
    gate: [[[gate, wood]], [[gate, wood]], [[merge([.4, .9].map(y => paint(new THREE.PlaneGeometry(2, .16).translate(0, y, 0), 0x84654a))), wood]]],
    stook: [[[stook, wood]], [[paint(new THREE.CylinderGeometry(.5, .5, 1.05, 6, 2).translate(0, .52, 0), (x, y) => tint(0xcfa650, .6 + y * .4)), wood]], [[paint(new THREE.CylinderGeometry(.3, .55, 1.1, 4, 1).translate(0, .55, 0), 0xc9a24e), wood]]],
    cock: [[[cock, wood]], [[cock, wood]], [[paint(new THREE.ConeGeometry(.85, 1.05, 5).translate(0, .5, 0), 0xa89c50), wood]]],
    vine: [[[vineLeaf(15, 1), leafy], [vineWood(1), wood]], [[vineLeaf(6, 1.5), leafy], [vineWood(0), wood]], [[paint(new THREE.BoxGeometry(2.05, .8, .42).translate(0, .8, 0), (x, y) => tint(0x4d6a2c, y > 1 ? 1.15 : .7)), wood]]],
    scarecrow: [[[merge([dummyOf(), face.clone().translate(0, 1.62, 0)]), wood]], null, null]
  };
  THINGS.scarecrow[1] = THINGS.scarecrow[0]; THINGS.scarecrow[2] = [[coarse(THINGS.scarecrow[0][0][0], .22), wood]];

  // ----- Where everything stands: 16 m squares, each with its own lists -----
  const cells = new Map(), cellAt = (x, z) => { const i = Math.floor(x / 16), j = Math.floor(z / 16), id = i + ',' + j; return cells.get(id) || cells.set(id, { x: i * 16 + 8, z: j * 16 + 8, plants: {}, things: {} }).get(id); };
  const plant = (kind, x, z, turn) => (cellAt(x, z).plants[kind] ||= []).push(x, z, turn, rand()), stand = (kind, x, z, turn, sx = 1, sy = 1, sz = 1, y = 0) => (cellAt(x, z).things[kind] ||= []).push({ x, z, m: Float32Array.from(matrix(V(x, y, z), turn, V(sx, sy, sz)).elements) });
  const SOWN = { wheat: 'wheat', barley: 'barley', rape: 'rape', flax: 'flax', lavender: 'lavender', cabbage: 'cabbage', stubble: 'stubble', meadow: 'sward' };
  for (const f of ACRES.fields) {
    const kind = SOWN[f.kind], nx = Math.floor((f.x1 - f.x0) / 2), nz = Math.floor((f.z1 - f.z0) / 2), px = (f.x1 - f.x0) / nx, pz = (f.z1 - f.z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const u = f.x0 + (i + .5) * px, v = f.z0 + (j + .5) * pz, [x, z] = acreBend(u, v); if (acreGap(x, z) < .7) continue; const turn = acreTurn(u, v) + (f.along ? Math.PI / 2 : 0) + (rand() < .5 ? Math.PI : 0);
      if (kind) plant(kind, x, z, turn); if (kind === 'sward' || (f.kind === 'orchard' || f.kind === 'pasture') && rand() < .4) plant('bloom', x, z, rand() * 6.3); if ((kind === 'barley' || kind === 'wheat') && (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) && rand() < .5) plant('bloom', x, z, rand() * 6.3);
      if (f.kind === 'orchard' || f.kind === 'pasture' || f.kind === 'hay' && rand() < .3) plant('grass', x, z, rand() * 6.3);
    }
    if (f.kind === 'stubble' || f.kind === 'hay') for (let u = f.x0 + 2.6; u < f.x1 - 1.6; u += 4.4) for (let v = f.z0 + 2.6; v < f.z1 - 1.6; v += 4.8) { if (rand() < .22) continue; const [x, z] = acreBend(u + between(-.4, .4), v + between(-.4, .4)), s = between(.9, 1.15); if (acreGap(x, z) < 1.4) continue; stand(f.kind === 'hay' ? 'cock' : 'stook', x, z, rand() * 3, s, s, s); solids.push([x, z, f.kind === 'hay' ? .7 : .45]); }
    if (f.kind === 'vines') for (let v = f.z0 + 1.3; v < f.z1; v += 2.4) for (let u = f.x0 + 1; u < f.x1; u += 2) { const [x, z] = acreBend(u, v); if (acreGap(x, z) < .9 || Math.abs(u - (f.x0 + f.x1) / 2) < 1.4) continue; stand('vine', x, z, acreTurn(u, v), 1, between(.92, 1.1), rand() < .5 ? 1 : -1); solids.push([x - .5, z, .25], [x + .5, z, .25]); }
  }
  for (const [x0, z0, x1, z1] of MARCH.farms) for (let x = x0 + 1; x < x1; x += 2) for (let z = z0 + 1; z < z1; z += 2) { if (roadGap(x, z) < 2.4 || farmTrack(x, z) < 2) continue; const gap = acreGap(x, z); if (gap < -1.2 || gap > .2 && acreAt(x, z, -.2) || riverGap(x, z) < 1.5 || MARCH.farms.some(b => b[0] !== x0 && x > b[0] && x < b[2] && z > b[1] && z < b[3] && b[0] > x0)) continue; plant('grass', x, z, rand() * 6.3); if (rand() < .28) plant('bloom', x, z, rand() * 6.3); }
  for (const h of ACRES.hedges) stand(h.type, h.x, h.z, h.turn, h.long, h.type === 'hedge' ? between(.88, 1.15) : 1, 1);
  ACRES.scarecrows.forEach(([x, z, turn], i) => { solids.push([x, z, .3]); if (i < ACRES.scarecrows.length - 1) stand('scarecrow', x, z, turn); else acres.odd = { x, z, turn, body: dummyOf() }; });
  for (const [x, z, r] of ACRES.ponds) for (let i = 0; i < 26; i++) { const a = i * .2417 * 1.07, q = r + between(-.1, .5); if (Math.sin(a * 2 + x) > -.25) plant('sward', x + Math.cos(a) * q, z + Math.sin(a) * q, rand() * 6); }
  acres.cells = [...cells.values()]; for (const c of acres.cells) for (const k in c.plants) c.plants[k] = Float32Array.from(c.plants[k]);

  // ----- One draw for each kind and shape -----
  const total = (what, k) => acres.cells.reduce((n, c) => n + (c[what][k]?.length || 0), 0);
  for (const k in PLANTS) { const P = PLANTS[k], most = Math.min(total('plants', k) / 4, 5200); if (!most) continue; const mat = sow(P); acres.plants[k] = { short: P.short, sets: [0, 1, 2].map(l => { const g = lay(P, l), a = new THREE.InstancedBufferAttribute(new Float32Array((l ? Math.ceil(most) : Math.min(300, Math.ceil(most))) * 4), 4).setUsage(THREE.DynamicDrawUsage), m = new THREE.Mesh(g, mat); g.setAttribute('spot', a); g.instanceCount = 0; m.frustumCulled = false; m.receiveShadow = true; m.layers.set(1); m.visible = false; scene.add(m); return { m, a, g, n: 0 }; }) }; }
  for (const k in THINGS) { const most = total('things', k); if (!most) continue; acres.things[k] = [0, 1, 2].map(l => { const cap = l ? most : Math.min(most, 200), a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16).setUsage(THREE.DynamicDrawUsage); return { a, cap, n: 0, list: THINGS[k][l].map(([g, mat]) => { const m = new THREE.InstancedMesh(g, mat, 0); m.instanceMatrix = a; m.frustumCulled = false; m.castShadow = l === 0; m.receiveShadow = true; m.renderOrder = l + 3; m.visible = false; scene.add(m); return m; }) }; }); }

  const view = new THREE.Frustum(), m4 = new THREE.Matrix4(), ball = new THREE.Sphere(), to = V(0, 0, 0), last = { x: 1e9, z: 0, a: V(0, 0, 0), far: 0, q: -1, n: 0 };
  const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
  acres.hide = () => { if (!acres.shown) return; acres.shown = false; last.x = 1e9; for (const k in acres.plants) for (const s of acres.plants[k].sets) s.m.visible = false; for (const k in acres.things) for (const s of acres.things[k]) for (const m of s.list) m.visible = false; for (const m of acres.sheets) m.visible = false; };
  acres.bare = () => { last.x = 1e9; for (const k in acres.plants) for (const s of acres.plants[k].sets) s.m.visible = false; for (const k in acres.things) for (const s of acres.things[k]) for (const m of s.list) m.visible = false; };
  acres.gather = eye => {                               // called before each picture of the land is drawn
    const p = eye.position, S = SEEN[quality], haze = scene.fog.far * 1.02, wide = day.view > .02;
    if (mine.cave || vale.shown || inVale(mine) || p.x < 90 && !wide) return acres.hide();
    acres.shown = true; const L = acres.look.value; L.set(QUALITY[quality].blades * thin_(), Math.min(S.grass, haze), Math.min(S.crop, haze), 0); acres.from.value.copy(p);
    for (const m of acres.sheets) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius < haze + day.view * 900; }
    if (doomsday.ruined) return void acres.bare();      // hook: nuke
    eye.getWorldDirection(to); if (Math.hypot(p.x - last.x, p.z - last.z) < 1.2 && to.dot(last.a) > .9985 && Math.abs(haze - last.far) < 1.5 && last.q === quality + eye.fov) return; last.x = p.x; last.z = p.z; last.a.copy(to); last.far = haze; last.q = quality + eye.fov;
    view.setFromProjectionMatrix(m4.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
    for (const k in acres.plants) for (const s of acres.plants[k].sets) s.n = 0; for (const k in acres.things) for (const s of acres.things[k]) s.n = 0;
    const lift = p.y; const things = wide ? 330 : haze;
    for (const c of acres.cells) {
      const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > things + 12) continue; ball.center.set(c.x, rise(c.x, c.z) + 1, c.z); ball.radius = 14 + d * .06; if (!view.intersectsSphere(ball)) continue;
      if (d < L.z + 12) for (const k in c.plants) {
        const K = acres.plants[k], list = c.plants[k], end = (K.short ? L.y : L.z) + 1.5; if (d > end + 12) continue;
        for (let i = 0; i < list.length; i += 4) { const g = Math.hypot(list[i] - p.x, list[i + 1] - p.z); if (g > end) continue; const s = K.sets[g < 9 ? 0 : g < 31 ? 1 : 2], o = s.n * 4, a = s.a.array; if (o >= a.length) continue; a[o] = list[i]; a[o + 1] = list[i + 1]; a[o + 2] = list[i + 2]; a[o + 3] = list[i + 3]; s.n++; }
      }
      for (const k in c.things) for (const t of c.things[k]) { const g = Math.hypot(t.x - p.x, t.z - p.z); if (g > things || k === 'stook' && g > 200) continue; const s = acres.things[k][g < 15 ? 0 : g < 62 ? 1 : 2]; if (s.n < s.cap) s.a.array.set(t.m, s.n++ * 16); }
    }
    for (const k in acres.plants) for (const s of acres.plants[k].sets) { s.m.visible = s.n > 0; s.g.instanceCount = s.n; if (s.n) send(s.a, s.n); }
    for (const k in acres.things) for (const s of acres.things[k]) { for (const m of s.list) { m.visible = s.n > 0; m.count = s.n; } if (s.n) send(s.a, s.n); }
  };
  const thin_ = () => thin;                             // the share of blades kept when the picture is slow (23-loop.js)
  const before = scene.onBeforeRender; scene.onBeforeRender = function (r, s, eye, target) { before.call(this, r, s, eye, target); if (eye === camera && eye.layers.mask & 1) acres.gather(eye); };
}
