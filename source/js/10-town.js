// ---------- The town ----------
let townMaterials;                                   // shared with the interiors
const HOUSES = [], KIT = {};                         // KIT: the tools this file builds with, for the towns of the east (files called 10-*.js after this one)
// The outside of the house the player is in dissolves so the room can be seen. Every piece of a house
// carries that house's number, and the shader leaves out the one that is open.
const openHouse = { value: 0 }, openness = { value: 0 };
let houseTag = 0;
{
  const tex = (base, draw, rx = 1, ry = 1) => { const t = canvasTexture(128, g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); draw(g); }); t.repeat.set(rx, ry); return t; };
  const speck = (g, n, colors, w = 3, h = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(rand() * 128, rand() * 128, 1 + rand() * w, 1 + rand() * h); } };
  const std = (map, extra) => new THREE.MeshLambertMaterial({ map, ...extra });
  const M = {
    plaster: std(tex('#dccfae', g => {                 // patched, rain-stained limewash
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${rand() > .5 ? '255,248,225' : '150,122,80'},.13)`; g.beginPath(); g.ellipse(rand() * 128, rand() * 128, between(8, 28), between(6, 18), rand() * 3, 0, 7); g.fill(); }
      speck(g, 500, ['rgba(110,85,50,.16)', 'rgba(255,250,230,.22)'], 3, 3);
      g.strokeStyle = 'rgba(85,62,38,.35)'; g.lineWidth = 1;
      for (let i = 0; i < 4; i++) { let x = rand() * 128, y = rand() * 128; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += between(-9, 9), y += between(2, 9)); g.stroke(); }
    }, .4, .4)),
    wood: std(tex('#6a4a2e', g => {                    // long wandering grain with knots
      for (let i = 0; i < 90; i++) { const x = rand() * 128; g.strokeStyle = i % 3 ? 'rgba(32,18,8,.45)' : 'rgba(190,145,95,.35)'; g.lineWidth = between(.6, 2.2); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + between(-5, 5), 42, x + between(-5, 5), 84, x, 128); g.stroke(); }
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(28,14,6,.6)'; g.beginPath(); g.ellipse(rand() * 128, rand() * 128, 2.5, 5, 0, 0, 7); g.fill(); }
    })),
    stone: std(tex('#4d483f', g => {
      for (let y = 0; y < 4; y++) { let x = -rand() * 20; while (x < 128) { const w = between(24, 46), l = between(-16, 16); g.fillStyle = `rgb(${138 + l},${132 + l},${120 + l})`; g.beginPath(); g.roundRect(x + 2, y * 32 + 2, w - 4, 28, 6); g.fill(); g.fillStyle = 'rgba(255,250,235,.16)'; g.fillRect(x + 5, y * 32 + 4, w - 10, 3); x += w; } }
      speck(g, 700, ['rgba(40,35,28,.25)', 'rgba(230,225,210,.18)', 'rgba(80,105,50,.3)']);
    })),
    roof: std(tex('#8a4a36', g => {                    // one course of clay tiles; the courses themselves are modelled
      for (let x = 0; x < 128; x += 16) {
        g.fillStyle = ['#8f4a35', '#a1573d', '#7b3c2b', '#94523c', '#86563f'][Math.floor(rand() * 5)]; g.fillRect(x, 0, 15, 128);
        g.fillStyle = 'rgba(255,205,160,.16)'; g.fillRect(x + 3, 0, 4, 128); g.fillStyle = 'rgba(25,8,4,.6)'; g.fillRect(x + 15, 0, 1, 128);
      }
      speck(g, 260, ['rgba(35,15,8,.3)', 'rgba(110,125,60,.4)', 'rgba(230,170,130,.2)'], 3, 5);
    })),
    glass: windowPanes[0] = new THREE.MeshBasicMaterial({ map: tex('#ffc872', g => {   // leaded panes, warmer in the middle
      const r = g.createRadialGradient(64, 74, 6, 64, 64, 84); r.addColorStop(0, '#ffe3a0'); r.addColorStop(1, '#b9702c'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#3a2614'; g.lineWidth = 3; for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); }
    }) }),
    cloth: std(tex('#d9c7a0', g => { g.fillStyle = '#93372c'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 16, 128); }), { side: THREE.DoubleSide }),
    plain: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),      // coloured by vertex only
    leaf: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .4, map: leafTexture(['#33561f', '#45702a', '#5d8a35', '#7a9a3c'], 'birch') }),
    dirt: std(tex('#6b5639', g => speck(g, 1400, ['rgba(40,28,15,.35)', 'rgba(180,155,110,.3)', 'rgba(90,100,50,.25)']), 14, 10))
  };
  // Other roofs, for style.roof (hook: mill): straw thatch, and plain slates that take any colour.
  aside(4410, () => {
    M.thatch = std(tex('#b39a62', g => {               // combed straw, running from the ridge down to the eaves
      for (let i = 0; i < 520; i++) { const x = rand() * 128, y = rand() * 128, l = between(14, 46); g.strokeStyle = ['rgba(70,52,26,.42)', 'rgba(238,214,150,.34)', 'rgba(150,118,62,.5)', 'rgba(96,84,52,.34)'][i % 4]; g.lineWidth = between(.7, 1.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + between(-2.5, 2.5), y + l); g.stroke(); }
      speck(g, 90, ['rgba(96,112,48,.3)', 'rgba(50,38,18,.4)'], 3, 4);
    }));
    M.slate = std(tex('#c9c7c2', g => {
      for (let x = 0; x < 128; x += 16) { const l = between(168, 226); g.fillStyle = `rgb(${l},${l},${l - 3})`; g.fillRect(x, 0, 15, 128); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 2, 0, 3, 128); g.fillStyle = 'rgba(20,20,24,.55)'; g.fillRect(x + 15, 0, 1, 128); }
      speck(g, 240, ['rgba(30,30,34,.22)', 'rgba(120,135,70,.32)', 'rgba(255,255,255,.2)'], 3, 5);
    }));
  });
  townMaterials = M;
  for (const [name, m] of Object.entries(M)) if (name !== 'dirt') {
    m.vertexColors = true;
    m.onBeforeCompile = s => {
      s.uniforms.uHouse = openHouse; s.uniforms.uOpen = openness;
      s.vertexShader = 'attribute float house; uniform float uHouse, uOpen; varying float vGone;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vGone = uHouse > .5 && abs(house - uHouse) < .5 ? uOpen : 0.0; if (vGone > .995) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
      s.fragmentShader = 'varying float vGone;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vGone > 0.0 && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) < vGone) discard;`);
    };
    m.customProgramCacheKey = () => 'town';
  }
  // Pieces are gathered by district and material, then merged: few draw calls, and
  // districts behind the camera are skipped entirely.
  const piles = new Map();
  let frame = new THREE.Matrix4(), district = '';
  let hue = 0xffffff;                                  // tint for the next pieces
  const put = (material, geo, color = hue) => {
    const c = new THREE.Color(color);                  // walls darken toward the ground and under the eaves
    if (!geo.attributes.color) paint(geo, (x, y) => c.clone().multiplyScalar(material === 'glass' ? 1 : .72 + .28 * smooth(y, 0, 1.1)));
    geo.setAttribute('house', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(houseTag), 1));
    geo.applyMatrix4(frame);
    const id = district + material;
    (piles.get(id) || piles.set(id, { material, list: [] }).get(id)).list.push(geo.index ? geo.toNonIndexed() : geo);
  };
  const box = (material, w, h, d, x, y, z, rz = 0, rx = 0, color = hue) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); });
    put(material, g.rotateX(rx).rotateZ(rz).translate(x, y, z), color);
  };

  const chimneys = [];
  // A roof of straw, thick and round: one soft skin from eave to eave with a cut edge, a stitched cap along the ridge. For a house W wide and D deep whose walls end at `top`.
  function thatch(W, D, top, rise, over = .42, color = 0xffffff) {
    const nx = 22, prof = [], hd = D / 2, k = rise / hd, T = .36, c = new THREE.Color(), mossy = rand() * 9, L = W + 1.1;
    const line = t => { const z = t * (hd + over), y = top + rise - Math.abs(z) * k; return [z, y - .07 * Math.sin(Math.min(1, Math.abs(t)) * Math.PI)]; };     // the under side: straight, a little hollow
    for (let i = 0; i <= 14; i++) { const t = i / 7 - 1, [z, y] = line(t), n = Math.hypot(1, k), e = Math.sign(t); prof.push([z + e * T * k / n * (Math.abs(t) > .1 ? .7 : 0), y + T / n * (Math.abs(t) < .1 ? 1.35 : 1.1), Math.abs(t)]); }
    const under = [line(1), line(.72), line(0), line(-.72), line(-1)], ring = [...prof, ...under.map(([z, y]) => [z, y, 2])], n = ring.length, pos = [], col = [], uv = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= n; j++) {
      const [z, y, t] = ring[j % n], u = i / nx, x = (u - .5) * L, end = Math.abs(u - .5) * 2, wave = Math.sin(x * 1.3 + mossy) * .035 + Math.sin(x * 3.1 + z * 2 + mossy) * .018, brow = t > .7 ? .13 * (Math.exp(-(((Math.abs(x) - W * .31) / .55) ** 2)) + Math.exp(-((x / .75) ** 2))) * (t < .9 ? .4 : 1) : 0;      // the eaves lift a little over the windows and the door
      pos.push(x + (t < 2 ? (i === 0 ? -.05 : i === nx ? .05 : 0) * (1 - t) : 0), y + (t < 2 ? wave : 0) + brow - Math.cos(x / L * 3) * .05, z);
      const moss = t < 2 ? smooth(Math.sin(x * .9 + mossy * 3) + Math.sin(z * 1.7 + x * .6 + mossy) + t * .9, .9, 2.2) * .5 : 0, l = t === 2 ? .42 : (.8 + .2 * Math.sin(x * 2.3 + z * 3.7 + mossy) * .5 + .12 * (1 - t)) * (j === 0 || j === 14 ? .8 : 1);
      c.set(color).lerp(new THREE.Color(0x8f9a58), moss).multiplyScalar(l); col.push(c.r, c.g, c.b); uv.push(x * .55, j <= 14 ? j * .32 : j * .2);
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    for (const i of [0, nx]) {                         // the cut ends at both gables: between the straw's top and under side
      const at = j => i * (n + 1) + j, f = pos.length / 3; for (let j = 0; j < n; j++) { const p = at(j); pos.push(pos[p * 3], pos[p * 3 + 1], pos[p * 3 + 2]); col.push(.52, .47, .36); uv.push(pos[p * 3 + 2] * .9, pos[p * 3 + 1] * .1); }
      const low = [19, 18, 18, 18, 17, 17, 17, 17, 17, 17, 17, 16, 16, 16, 15];      // for each point of the top edge, the point of the under edge below it
      for (let j = 0; j < 14; j++) { const q = [f + j, f + j + 1, f + low[j], f + low[j + 1]]; const tri = !i ? [q[0], q[2], q[1], q[1], q[2], q[3]] : [q[0], q[1], q[2], q[1], q[3], q[2]]; idx.push(...tri); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); put('thatch', g);
    // The cap over the ridge, its lower edge cut in points, held down with hazel rods.
    const m = Math.max(6, Math.round(L / .62)), P = [], C = [], U = [], q = T / Math.hypot(1, k), S = q * (1.1 + k * k * .7), at = (x, s, d, up) => [x, top + rise + (d < .1 ? S - .24 : S - d * k) - .05 * Math.cos(x / L * 3) + up + Math.sin(x * 1.3 + mossy) * .035, s * d];
    for (const s of [-1, 1]) for (let i = 0; i < m; i++) {
      const x0 = (i / m - .5) * (L + .1), x1 = ((i + 1) / m - .5) * (L + .1), xm = (x0 + x1) / 2, a = at(x0, s, 0, .1), b = at(x1, s, 0, .1), c0 = at(x0, s, .32, .1), c1 = at(x1, s, .32, .1), d0 = at(x0, s, .56, .1), d1 = at(x1, s, .56, .1), e = at(xm, s, .84, .1), e2 = at(xm, s, .82, -.06), d2 = at(x0, s, .54, -.06), d3 = at(x1, s, .54, -.06);
      const tri = (...l) => { if (s < 0) l.reverse(); for (const v of l) { P.push(...v); const k2 = v === e2 || v === d2 || v === d3 ? .45 : v === e ? .8 : v === a || v === b ? 1.08 : .94; c.set(color).multiplyScalar(k2); C.push(c.r, c.g, c.b); U.push(v[0] * .5, v[2] * .6); } };
      tri(a, c0, b); tri(b, c0, c1); tri(c0, d0, c1); tri(c1, d0, d1); tri(d0, e, d1); if (i === 0) for (const v of [[a, d0, d2], [a, c0, d0]]) tri(...v); if (i === m - 1) for (const v of [[b, d3, d1], [b, d1, c1]]) tri(...v); tri(d0, d2, e); tri(e, d2, e2); tri(e, e2, d1); tri(d1, e2, d3);
    }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); put('thatch', g);
    for (const s of [-1, 1]) { for (const d of [.3, .62]) { const y = at(0, s, d, .1); box('wood', L * .98, .035, .035, 0, y[1], y[2], 0, 0, 0xb89a68); } }
  }
  // A timber-framed house. It faces +z before being turned toward the square. style.roof: 'thatch', or a colour for slates; red tiles if nothing is said.
  function house(x, z, turn, w, d, storeys, name, style) {
    const { wall = 0xffffff, paintwork = 0x5a7a6a, ivy = false, sign = null, roof = null, stone = false, boards = false, pitch = .56 } = style, face = stone ? 'stone' : boards ? 'wood' : 'plaster', tiles = roof === 'thatch' ? 'thatch' : roof === null ? 'roof' : 'slate', clay = k => roof === null || tiles === 'thatch' ? k : k.multiply(new THREE.Color(roof));      // hook: mill (roof), timber (stone, boards: what the walls are made of; pitch: how steep the roof is)
    district = name; houseTag = HOUSES.length + 1;
    frame = matrix(V(x, 0, z), turn);
    const floor = 2.35, h = storeys * floor, top = .5 + h, out = storeys > 1 && !stone ? .3 : 0;   // upper floors lean out over the street
    const beam = () => new THREE.Color().setScalar(between(.72, 1.05)), wob = k => between(-k, k);
    // The ground floor is hollow, with a real doorway in the front.
    const DOOR = .5, wing = w / 2 + .1 - DOOR;
    box('stone', w + .2, .55, .2, 0, .275, -d / 2);
    for (const e of [-1, 1]) { box('stone', .2, .55, d + .2, e * w / 2, .275, 0); box('stone', wing, .55, .2, e * (DOOR + wing / 2), .275, d / 2); }
    for (let s = 0; s < storeys; s++) {
      const o = s ? out : 0, W = w + o * .6, D = d + o * 2, y0 = .5 + s * floor, mid = y0 + floor / 2;
      if (s) box(face, W, floor, D, 0, mid, 0, 0, 0, wall);
      else {
        box(face, W, floor, .1, 0, mid, -D / 2 + .05, 0, 0, wall); box(face, DOOR * 2, .8, .1, 0, y0 + floor - .4, D / 2 - .05, 0, 0, wall);
        for (const e of [-1, 1]) { box(face, .1, floor, D, e * (W / 2 - .05), mid, 0, 0, 0, wall); box(face, W / 2 - DOOR, floor, .1, e * (W / 4 + DOOR / 2), mid, D / 2 - .05, 0, 0, wall); }
      }
      if (stone) for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i < 5; i++) { const l = between(.9, 1.15) * 1.25, k = i % 2; box('stone', k ? .62 : .4, floor / 5 - .02, k ? .4 : .62, a * (W / 2 - (k ? .25 : .14)), y0 + (i + .5) * floor / 5, b * (D / 2 - (k ? .14 : .25)), 0, 0, new THREE.Color(wall).multiplyScalar(l)); }      // dressed stones at the corners
      else for (const side of [-1, 1]) {               // sills, plates and posts, none of them quite straight
        for (const y of [y0 + .07, y0 + floor - .09]) { if (!s && side > 0 && y < 1) for (const e of [-1, 1]) box('wood', W / 2 - DOOR, .17, .13, e * (W / 4 + DOOR / 2), y, D / 2, 0, 0, beam()); else box('wood', W + .14, .17, .13, 0, y, side * D / 2, wob(.004), 0, beam()); box('wood', .13, .17, D + .14, side * W / 2, y, 0, 0, wob(.004), beam()); }
        for (let i = 0; i <= 4; i++) if (s || side < 0 || i !== 2) box('wood', i % 4 ? .13 : .2, floor, .11, -W / 2 + i * W / 4, mid, side * D / 2, wob(.012), 0, beam());
        for (let i = 0; i <= 3; i++) box('wood', .11, floor, i % 3 ? .13 : .2, side * W / 2, mid, -D / 2 + i * D / 3, 0, wob(.012), beam());
        const len = Math.hypot(W / 4, floor - .3), lean = Math.atan2(W / 4, floor - .3);
        for (const e of [-1, 1]) if (s || side < 0) box('wood', .12, len, .08, e * W * 3 / 8, mid, side * (D / 2 + .01), e * lean, 0, beam());
        if (s) for (let i = 0; i <= 8; i++) box('wood', .12, .14, .34, -w / 2 + i * w / 8, y0 - .03, side * (d / 2 + .16), 0, 0, beam());   // joist ends
      }
      const window = (wx, sideways, side) => {
        const at = sideways ? W / 2 : D / 2, f = frame.clone(), wy = y0 + 1.28;
        frame = frame.clone().multiply(sideways ? matrix(V(side * at, wy, 0), side * R) : matrix(V(wx, wy, side * at), side > 0 ? 0 : Math.PI));
        box('glass', .66, .8, .03, 0, 0, .05);
        for (const e of [-1, 1]) { box('wood', .09, .98, .12, e * .37, 0, .07); box('wood', .84, .09, .12, 0, e * .44, .07); }
        box('wood', .05, .8, .05, 0, 0, .08); box('wood', .66, .05, .05, 0, .08, .08); box('wood', .98, .06, .24, 0, -.5, .12);
        if (!sideways) for (const e of [-1, 1]) {      // painted shutters folded back
          box('wood', .36, .9, .045, e * .62, 0, .075, 0, 0, tint(paintwork, 5));
          for (const y of [-.28, .28]) box('plain', .32, .05, .02, e * .62, y, .105, 0, 0, 0x2b241d);
        }
        if (!sideways && side > 0) {                   // a box of flowers under each front window
          box('wood', .86, .17, .2, 0, -.6, .2);
          for (let i = 0; i < (stone || boards ? 9 : 16); i++) put('plain', new (style.kind ? THREE.OctahedronGeometry : THREE.IcosahedronGeometry)(between(.035, .06), 0).translate(between(-.38, .38), -.5 + rand() * .13, .2 + between(-.09, .1)), i % 3 ? 0x3f6a2a : [0xc8402f, 0xe8b23a, 0xb45a9a, 0xf0e8d8][(i + s) % 4]);
        }
        frame = f;
      };
      for (const wx of [-w * .31, w * .31]) { window(wx, false, 1); window(wx, false, -1); }
      for (const side of [-1, 1]) window(0, true, side);
    }
    // A heavy door frame and a worn step. The door itself is hung further down.
    for (const e of [-1, 1]) box('wood', .16, 2.12, .2, e * .58, 1.1, d / 2 + .06); box('wood', 1.44, .18, .24, 0, 2.18, d / 2 + .07);
    { const t = houseTag; houseTag = 0; box('stone', 1.4, .12, .75, 0, .06, d / 2 + .225); houseTag = t; }   // the step stays when the walls dissolve
    if (storeys < 2 && tiles !== 'thatch') for (const side of [-1, 1]) box(tiles, .95, .06, .75, side * .42, 2.62, d / 2 + .4, side * -.5, .1, tiles === 'slate' ? roof : hue);   // little porch roof
    // Steep gabled roof laid in overlapping courses; the ridge runs across the house.
    const D = d + out * 2, W = w + out * .6, over = .5, run = D / 2 + over, rise = D * pitch, tilt = Math.atan2(rise, D / 2), slope = Math.hypot(run, run * rise / (D / 2)), rows = 11;
    if (tiles === 'thatch') thatch(W, D, top, rise); else for (const side of [-1, 1]) for (let i = 0; i < rows; i++) {
      const t = (i + .5) / rows, sag = Math.sin(t * Math.PI) * -.05, l = between(.84, 1.1);
      const g = new THREE.BoxGeometry(W + .8 + wob(.03), .06, slope / rows * 1.3, style.kind ? 3 : 6, 1, 1), uv = g.attributes.uv, p = g.attributes.position;
      for (let k = 0; k < uv.count; k++) { uv.setXY(k, uv.getX(k) * W * .45 + i * .37, uv.getY(k) * .3); p.setY(k, p.getY(k) + Math.sin(p.getX(k) * 1.7 + i * .4) * .014 - Math.cos(p.getX(k) / W * 2.6) * .035); }
      put(tiles, g.rotateX(side * (tilt - .07)).translate(0, top + rise * (1 - t * run / (D / 2)) + .1 + sag, side * run * t), clay(new THREE.Color(l, l * between(.95, 1.03), l)));
    }
    if (tiles !== 'thatch') for (let i = 0; i < 9; i++) put(tiles, new THREE.CylinderGeometry(.13, .13, (W + .8) / 8.6, 7, 1, true, 0, Math.PI).rotateZ(R).rotateX(-R).translate(-(W + .8) / 2 + (i + .5) * (W + .8) / 9, top + rise + .06, 0), clay(beam()));
    const gable = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rise)]);
    for (const side of [-1, 1]) {
      put(face, new THREE.ExtrudeGeometry(gable, { depth: .1, bevelEnabled: false }).rotateY(R).translate(side * W / 2 - .05, top, 0), wall);
      if (!stone) { box('wood', .13, rise - .1, .15, side * (W / 2 + .03), top + rise / 2 - .05, 0, 0, 0, beam()); box('wood', .12, .14, D * .52, side * (W / 2 + .03), top + rise * .45, 0, 0, 0, beam()); }
      if (tiles !== 'thatch') for (const e of [-1, 1]) box('wood', .07, .2, slope, side * (W / 2 + .4), top + rise * (1 - .5 * run / (D / 2)) + .04, e * run / 2, 0, e * tilt, beam());   // barge boards
    }
    // Chimney with a lip and a clay pot.
    const cx = w * .28, cz = -d * .2, ct = top + rise + .55;
    box('stone', .62, rise + 1, .62, cx, ct - (rise + 1) / 2, cz); box('stone', .76, .12, .76, cx, ct, cz);
    put(tiles === 'roof' ? 'roof' : 'plain', new THREE.CylinderGeometry(.13, .17, .34, 9, 1, true).translate(cx, ct + .22, cz), tiles === 'roof' ? hue : 0x8a4a36);
    chimneys.push(V(cx, ct + .4, cz).applyMatrix4(frame));
    if (ivy) for (let i = 0; i < 75; i++) {            // ivy climbing one front corner
      const y = Math.pow(rand(), .8) * (h * .85), s = between(.45, .75), spread = .25 + (1 - y / h) * .8, g = new THREE.PlaneGeometry(s, s).rotateZ(rand() * 6).rotateX(between(-.35, .1));
      const front = rand() < .65, bulge = y > floor + .3 ? out : 0, l = between(.6, 1.1);
      if (front) g.translate(-w / 2 + rand() * spread, y + .2, d / 2 + bulge + between(.1, .2)); else g.rotateY(-R).translate(-w / 2 - bulge * .3 - between(.1, .2), y + .2, d / 2 - rand() * spread);
      put('leaf', g, new THREE.Color(l, l, l));
    }
    if (sign === 'barber') {                           // the red and white pole, with a brass basin on top
      const px = -w * .18, pz = d / 2 + .52; for (let i = 0; i < 26; i++) { const g = new THREE.CylinderGeometry(.075, .075, .082, 12, 1); put('plain', g.translate(px, .3 + i * .08, pz), i % 4 < 2 ? 0xa3241a : 0xf4ead6); }
      put('plain', new THREE.CylinderGeometry(.13, .16, .26, 10).translate(px, .13, pz), 0x5a3a22); put('plain', new THREE.SphereGeometry(.17, 12, 6, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(1, .7, 1).translate(px, 2.5, pz), 0xd8a83a); put('plain', new THREE.TorusGeometry(.17, .018, 5, 14).rotateX(R).translate(px, 2.5, pz), 0xf0c860); solids.push([...V(px, 0, pz).applyMatrix4(frame).toArray().filter((_, i) => i !== 1), .12]);
    }
    if (sign) {                                        // a trade sign on an iron bracket
      const sx = w * .14, sy = 2.75, sz = d / 2 + out;
      box('plain', .03, .03, .85, sx, sy + .42, sz + .42, 0, 0, 0x26221f); box('wood', .06, .5, .62, sx, sy, sz + .5);
      for (const e of [-1, 1]) {
        if (sign === 'barber') { for (const k of [-1, 1]) { put('plain', new THREE.TorusGeometry(.05, .013, 4, 10).rotateY(R).translate(sx + e * .036, sy - .12, sz + .5 + k * .07), 0xc8ccd0); box('plain', .016, .3, .03, sx + e * .036, sy + .06, sz + .5, 0, k * .28, 0xd8dce0); } }
        else if (sign === 'loaf') { put('plain', new THREE.SphereGeometry(1, 10, 6).scale(.03, .1, .2).translate(sx + e * .035, sy, sz + .5), 0xd9a04c); for (const k of [-.08, 0, .08]) box('plain', .02, .1, .02, sx + e * .06, sy + .03, sz + .5 + k, 0, .4, 0x8a5520); }
        else { box('plain', .02, .2, .15, sx + e * .035, sy - .02, sz + .47, 0, 0, 0xd8b04a); put('plain', new THREE.TorusGeometry(.055, .014, 4, 8).rotateY(R).translate(sx + e * .035, sy, sz + .58), 0xd8b04a); }
      }
    }
    const sideways = Math.abs(Math.sin(turn)) > .5, hw = (sideways ? d : w) / 2 + .1, hd = (sideways ? w : d) / 2 + .1;
    const h_ = { id: HOUSES.length, x, z, turn, w, d, storeys, name, style, room: null, door: { open: 0, hold: 0, drawn: -1 } };
    HOUSES.push(h_); houseTag = 0;
    blocks.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, h: top + .2, house: h_ });
  }
  const R = Math.PI / 2;
  const looks = [{ wall: 0xfff4e0, paintwork: 0x3f6a5c, ivy: true }, { wall: 0xf3dcae, paintwork: 0x7a3a2c, sign: 'loaf' }, { wall: 0xe9e2d4, paintwork: 0x35506e }, { wall: 0xf5d2b0, paintwork: 0x55632e },
    { wall: 0xfaf0dc, paintwork: 0x6a3a2a, ivy: true, sign: 'mug' }, { wall: 0xe6dcb8, paintwork: 0x4a5f6b }, { wall: 0xfdf3e2, paintwork: 0x8a5a24 }, { wall: 0xeed4b8, paintwork: 0x3f6a5c, ivy: true }, { wall: 0xf4e6c4, paintwork: 0x7a3a2c, ivy: true }];
  [[-33, 2], [-41, 1], [-49, 2]].forEach(([z, s], i) => house(-16.5, z, R, 6.2, 4.6, s, 'west', looks[i]));
  [[-33, 1], [-41, 2], [-49, 1]].forEach(([z, s], i) => house(16.5, z, -R, 6.2, 4.6, s, 'east', i === 2 ? { ...looks[5], paintwork: 0x7a2a22, sign: 'barber' } : looks[i + 3]));
  house(-10, -57.5, 0, 7, 4.6, 2, 'north', looks[6]); house(9, -57.5, 0, 6, 4.4, 1, 'north', looks[7]);
  HOMES.forEach(([x, z, turn, w, d, s, name], i) => house(x, z, turn * R, w, d, s, name, { ...looks[(i + 8) % 9], sign: name === 'hamlet' && s > 1 ? 'mug' : null }));

  aside(640, () => FARMS.forEach(([x, z, turn, w, d, s, name], i) => house(x, z, turn * R, w, d, s, name, { ...looks[(i * 3 + 2) % 9], sign: null })));
  aside(815, () => {
    FORD.forEach(([x, z, turn, w, d, s, name], i) => house(x, z, turn * R, w, d, s, name, { ...looks[(i * 4 + 3) % 9], sign: i === 6 ? 'mug' : i === 1 ? 'loaf' : null }));
    // The chapel: a stone nave with a square tower and a spire that can be seen across the fields.
    district = 'chapel'; frame = matrix(V(-134, 0, 8.6), 0);
    box('stone', 6, 5, 9, 0, 2.5, -1.5, 0, 0, 0xe4dccb); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { box('stone', .5, 3.9, .7, e * 3.15, 1.95, -5.4 + i * 2.6, 0, 0, 0xc9c0ae); if (i < 3) { box('glass', .06, 1.9, .8, e * 3.02, 2.6, -4.1 + i * 2.6); box('stone', .1, .16, 1.1, e * 3.06, 1.58, -4.1 + i * 2.6); } }
    { const run = 3.6, rise = 3.6, tilt = Math.atan2(3.3, 3), slope = Math.hypot(run, run * 1.1); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const t = (i + .5) / 9; put('roof', new THREE.BoxGeometry(9.7, .07, slope / 9 * 1.3).rotateX(tilt - .06).rotateY(e * R).translate(e * run * t, 5 + 3.3 * (1 - t * run / 3) + .1, -1.5), tint(0xc4c4d4, between(.7, .95))); }
      const g = new THREE.Shape([new THREE.Vector2(-3, 0), new THREE.Vector2(3, 0), new THREE.Vector2(0, 3.3)]); for (const z of [-6, 2.9]) put('stone', new THREE.ExtrudeGeometry(g, { depth: .1, bevelEnabled: false }).translate(0, 5, z), 0xe4dccb); }
    box('stone', 3.3, 10.4, 3.3, 0, 5.2, 4.1, 0, 0, 0xe9e1d0); box('stone', 3.6, .3, 3.6, 0, 7.2, 4.1, 0, 0, 0xc4bba9); box('stone', 3.7, .4, 3.7, 0, 10.4, 4.1, 0, 0, 0xc4bba9);
    for (const a of [0, 1, 2, 3]) { const f = frame.clone(); frame = frame.clone().multiply(matrix(V(0, 0, 4.1), a * R)); box('plain', .8, 1.5, .06, 0, 8.8, 1.66, 0, 0, 0x1c1614); for (let i = 0; i < 4; i++) box('wood', .78, .07, .14, 0, 8.3 + i * .32, 1.68, 0, .5); box('stone', .5, .55, .5, 1.6, 10.85, 1.6, 0, 0, 0xc4bba9); frame = f; }
    for (let i = 0; i < 8; i++) put('roof', new THREE.CylinderGeometry(2.05 * (1 - (i + 1) / 8) + .03, 2.05 * (1 - i / 8) + .14, .66, 4, 1).rotateY(Math.PI / 4).translate(0, 10.95 + i * .6, 4.1), tint(0xb8b8cc, between(.75, .95)));
    box('plain', .07, 1, .07, 0, 16.1, 4.1, 0, 0, 0xc9a23c); box('plain', .55, .07, .07, 0, 16.25, 4.1, 0, 0, 0xc9a23c);
    box('wood', 1.3, 2.3, .1, 0, 1.15, 5.78, 0, 0, tint(0xffffff, .7)); for (const e of [-1, 1]) { box('stone', .28, 2.5, .3, e * .8, 1.25, 5.85, 0, 0, 0xc4bba9); box('stone', .95, .26, .3, e * .38, 2.62, 5.85, e * -.5, 0, 0xc4bba9); } box('stone', 2.2, .14, .9, 0, .07, 6.2); box('glass', .7, 1.2, .06, 0, 5, 5.76);
    blocks.push({ x0: -137.4, x1: -130.6, z0: 2.4, z1: 11.2, h: 7, holy: true }, { x0: -135.75, x1: -132.25, z0: 11, z1: 14.5, h: 11, holy: true });
    // The market place: a stepped cross, stalls, benches and barrels.
    district = 'ford square'; frame = new THREE.Matrix4();
    const cx = -131, cz = 26.6; [[1.7, .28], [1.25, .56], [.82, .84]].forEach(([q, y]) => put('stone', new THREE.CylinderGeometry(q, q + .05, .28, 8).translate(cx, y - .14, cz), 0xd8cfbd)); box('stone', .32, 2.7, .32, cx, 2.1, cz); box('stone', .56, .2, .56, cx, 3.45, cz); box('stone', .2, 1, .2, cx, 4, cz); box('stone', .72, .2, .2, cx, 4.1, cz); solids.push([cx, cz, 1.7]);
    for (const [x, z, kind] of [[-123, 26.4, 0], [-140, 26.2, 1]]) {
      frame = matrix(V(x, 0, z), Math.PI); box('wood', 2.2, .12, .95, 0, .9, 0); box('wood', 2.1, .5, .06, 0, .55, .42); for (const sx of [-1.05, 1.05]) for (const sz of [-.45, .45]) box('wood', .1, sz < 0 ? 2.35 : 2.0, .1, sx, (sz < 0 ? 2.35 : 2) / 2, sz); box('cloth', 2.5, .04, 1.4, 0, 2.22, .02, 0, .35, kind ? 0xc8d4ea : 0xe0eac0);
      for (let i = 0; i < 34; i++) { const c = i % 4; if (kind) put('plain', new THREE.CylinderGeometry(.09, .1, .1, 9).translate(-.85 + c * .55 + between(-.1, .1), 1.02 + (i % 3) * .1, between(-.25, .25)), [0xe8c868, 0xd8a848, 0xf0dca0][i % 3]); else put('plain', new THREE.IcosahedronGeometry(c === 2 ? .085 : .055, 1).translate(-.8 + c * .53 + between(-.17, .17), 1.02 + (i > 20 ? .07 : 0), between(-.28, .28)), tint([0xb0402a, 0x8a5a9a, 0x7a9a3a, 0xd08a34][c], between(.75, 1.1))); }
      frame = new THREE.Matrix4(); solids.push([x - .6, z, .7], [x + .6, z, .7]);
    }
    for (const [x, z] of [[-128, 17.4], [-140.5, 17.4]]) { box('wood', 1.8, .1, .45, x, .48, z); box('wood', 1.8, .4, .08, x, .82, z - .22); for (const e of [-.75, .75]) box('stone', .16, .45, .4, x + e, .22, z); solids.push([x - .5, z, .42], [x + .5, z, .42]); }
  });

  // Outlying places: a farm garden, a woodcutter's yard, and somewhere to sit in the hamlet.
  district = 'farm'; frame = new THREE.Matrix4();
  {
    const [gx, gz, gw, gd] = GARDEN;
    const fence = (x0, z0, x1, z1) => {                // split-rail fence
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5)), along = Math.abs(x1 - x0) > .1;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; box('wood', .1, 1.05, .1, x, .52, z, between(-.05, .05), between(-.05, .05)); solids.push([x, z, .2]); if (i < n) solids.push([x + (x1 - x0) / n / 2, z + (z1 - z0) / n / 2, .3]); }
      for (const y of [.42, .82]) for (let i = 0; i < n; i++) box('wood', along ? Math.abs(x1 - x0) / n + .15 : .06, .07, along ? .06 : Math.abs(z1 - z0) / n + .15, x0 + (x1 - x0) * (i + .5) / n, y + between(-.03, .03), z0 + (z1 - z0) * (i + .5) / n);
    };
    fence(gx - gw, gz - gd, gx - 1, gz - gd); fence(gx + 1, gz - gd, gx + gw, gz - gd); fence(gx - gw, gz + gd, gx + gw, gz + gd); fence(gx - gw, gz - gd, gx - gw, gz + gd); fence(gx + gw, gz - gd, gx + gw, gz + gd);
    put('plain', new THREE.PlaneGeometry(gw * 2, gd * 2).rotateX(-R).translate(gx, .012, gz), 0x6d5130);
    for (let r = 0; r < 5; r++) {                      // cabbages, carrots and beans on poles
      const z = gz - gd + .8 + r * 1.05;
      put('plain', new THREE.CylinderGeometry(.3, .3, gw * 2 - .8, 7, 1).rotateZ(R).scale(1, .35, 1).translate(gx, .02, z), 0x7a5a36);
      for (let x = gx - gw + .7; x < gx + gw - .5; x += r % 3 === 2 ? .75 : .5) {
        if (r % 3 === 0) for (let k = 0; k < 6; k++) put('plain', new THREE.CircleGeometry(.15, 6).scale(1, 1.2, 1).rotateX(-.7 - k * .08).translate(0, .1, .08).rotateY(k * 1.05).translate(x, .1, z), tint(0x7da35a, between(.75, 1.1)));
        else if (r % 3 === 1) for (let k = 0; k < 5; k++) put('plain', new THREE.ConeGeometry(.035, .34, 3).translate(0, .17, 0).rotateX(.45).rotateY(k * 1.3).translate(x, .1, z), 0x4f8434);
        else { box('wood', .03, 1.3, .03, x, .65, z); for (let k = 0; k < 7; k++) put('leaf', new THREE.PlaneGeometry(.34, .34).rotateY(k * 1.1).translate(x + between(-.06, .06), .25 + k * .15, z + between(-.06, .06))); }
      }
    }
    for (const [x, z] of [[27.6, 34.4], [35.2, 34.6]]) {   // hay
      put('plain', new THREE.CylinderGeometry(.62, .62, 1.1, 14).rotateZ(R).translate(x, .6, z), 0xd9b45a); solids.push([x, z, .75]);
    }
  }
  district = 'woods';
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) put('wood', new THREE.CylinderGeometry(.13, .13, 1.1, 8).rotateX(R).translate(-35.9 + i * .27 + r * .135, .14 + r * .23, -13.6), tint(0xffffff, between(.8, 1.15)));   // log pile
  solids.push([-35.4, -13.6, .7], [-34.4, -13.6, .7]);
  put('wood', new THREE.CylinderGeometry(.3, .34, .55, 11).translate(-29.4, .27, -14.6)); solids.push([-29.4, -14.6, .34]);   // chopping block
  for (let i = 0; i < 12; i++) box('wood', .1, .09, .34, -29.4 + between(-.9, .9), .05, -15.2 + between(-.5, .4), 0, 0, tint(0xffffff, 1.4));
  district = 'hamlet';
  for (const [x, z] of [[-4.6, 53.4], [4.6, 57]]) {   // benches facing the road
    const s = Math.sign(-x); box('wood', .45, .1, 1.8, x, .48, z); box('wood', .08, .4, 1.8, x - s * .22, .82, z);
    for (const e of [-.75, .75]) box('stone', .4, .45, .16, x, .22, z + e);
    solids.push([x, z - .5, .42], [x, z + .5, .42]);
  }

  // Town square furniture.
  district = 'square'; frame = new THREE.Matrix4();
  const cyl = (m, r0, r1, h, x, y, z, open = false) => put(m, new THREE.CylinderGeometry(r1, r0, h, 14, 1, open).translate(x, y, z));
  // the well
  const wx = 6, wz = -41;
  cyl('stone', 1.15, 1.15, .8, wx, .4, wz, true); cyl('stone', .85, .85, .8, wx, .4, wz, true);
  put('stone', new THREE.RingGeometry(.85, 1.15, 14).rotateX(-R).translate(wx, .8, wz));
  put('plain', new THREE.CircleGeometry(.86, 14).rotateX(-R).translate(wx, .42, wz), 0x16282c);
  for (const s of [-1, 1]) { box('wood', .14, 2.1, .14, wx + s, 1.05, wz); for (let i = 0; i < 4; i++) box('roof', 2.6, .05, .3, wx, 2.56 - i * .13, wz + s * (.1 + i * .19), 0, s * .5); }
  box('wood', 2.1, .1, .1, wx, 1.9, wz); cyl('wood', .15, .19, .28, wx, 1.35, wz); box('wood', .03, .5, .03, wx, 1.65, wz);
  solids.push([wx, wz, 1.15]);
  for (const [x, z, turn] of [[-8, -35, R], [-8, -46, R], [8.5, -48, -R]]) {   // market stalls
    frame = matrix(V(x, 0, z), turn);
    box('wood', 2.2, .12, .95, 0, .9, 0); box('wood', 2.1, .5, .06, 0, .55, .42);
    for (const sx of [-1.05, 1.05]) for (const sz of [-.45, .45]) box('wood', .1, sz < 0 ? 2.35 : 2.0, .1, sx, (sz < 0 ? 2.35 : 2) / 2, sz);
    box('cloth', 2.5, .04, 1.4, 0, 2.22, .02, 0, .35);
    const kind = z === -35 ? 'fruit' : z === -46 ? 'bread' : 'pots';
    if (kind === 'fruit') for (let c = 0; c < 4; c++) {   // trays heaped with produce
      const tx = -.8 + c * .53, colour = [0xa8322a, 0xc9a63a, 0x6f9a3a, 0xc8702c][c];
      box('wood', .48, .07, .62, tx, 1.0, 0); for (const e of [-1, 1]) { box('wood', .48, .13, .03, tx, 1.04, e * .31); box('wood', .03, .13, .62, tx + e * .235, 1.04, 0); }
      for (let i = 0; i < 20; i++) { const r = c === 2 ? .075 : .05; put('plain', new THREE.IcosahedronGeometry(r, 1).scale(1, .92, 1).translate(tx + between(-.17, .17), 1.07 + (i > 12 ? .07 : 0), between(-.24, .24)), tint(colour, between(.75, 1.15))); }
    } else if (kind === 'bread') for (let i = 0; i < 16; i++) {
      const long = i % 3 === 0, g = new THREE.SphereGeometry(1, 9, 6).scale(long ? .055 : .11, long ? .05 : .07, long ? .24 : .11).rotateY(between(-.3, .3)).translate(-.95 + (i % 8) * .27, 1.01, i < 8 ? -.2 : .2);
      put('plain', paint(g, (px, py) => tint(0xc98a42, .65 + (py - .96) * 5)));
      if (!long) for (const k of [-.03, .03]) box('plain', .12, .008, .012, -.95 + (i % 8) * .27, 1.08, (i < 8 ? -.2 : .2) + k, 0, 0, 0xf0dcae);
    } else for (let i = 0; i < 13; i++) {              // jugs, bowls and jars
      const s = between(.75, 1.15), jar = [[0, 0], [.06, 0], [.095, .07], [.09, .14], [.05, .2], [.045, .24], [.06, .26]], bowl = [[0, 0], [.05, 0], [.1, .05], [.125, .1], [.115, .1], [0, .03]];
      put('plain', new THREE.LatheGeometry((i % 3 ? jar : bowl).map(q => new THREE.Vector2(q[0] * s, q[1] * s)), 10).translate(-.92 + (i % 7) * .3, .96, i < 7 ? -.22 : .18), [0x9a5a38, 0x6d7f86, 0xc9b48a, 0x5a6a45, 0xb0713f][i % 5]);
    }
    frame = new THREE.Matrix4();
    solids.push([x, z - .6, .7], [x, z + .6, .7]);
  }
  const barrel = new THREE.LatheGeometry([[0, 0], [.3, 0], [.37, .25], [.39, .45], [.37, .65], [.3, .9], [0, .9]].map(p => new THREE.Vector2(...p)), 12);
  for (const [x, z] of [[-6.4, 44.2], [-6.3, 45], [6.5, 47.6], [-6.4, -67.2], [28, 26.4], [-31, -21.4], [-13, -37], [-13.4, -37.7], [12.8, -37], [13, -45], [-6.6, -33.6], [10, -31], [-120.3, 14.6], [-120.9, 15.3], [-140.6, 14.4], [-141, 30], [-121.8, 29.8], [-149.4, 14.8]]) {
    put('wood', barrel.clone().translate(x, 0, z)); cyl('stone', .395, .395, .06, x, .25, z, true); cyl('stone', .395, .395, .06, x, .65, z, true);
    solids.push([x, z, .4]);
  }
  for (const [x, z, s] of [[-12.6, -44, .7], [-12.5, -44.8, .55], [13, -30.6, .7], [7, -33, .6]]) {   // crates
    box('wood', s, s, s, x, s / 2, z); box('plaster', s + .02, .08, s + .02, x, s * .5, z); solids.push([x, z, s * .7]);
  }
  for (const [x, z] of [[4, -48.5], [-4.5, -32]]) {   // benches
    box('wood', 1.8, .1, .45, x, .48, z); box('wood', 1.8, .4, .08, x, .82, z - .22);
    for (const s of [-.75, .75]) box('stone', .16, .45, .4, x + s, .22, z);
    solids.push([x - .5, z, .42], [x + .5, z, .42]);
  }
  aside(98, () => {                                    // barns open at the front, and the windmill
    BARNS.forEach(([x, z, turn], n) => {
      district = 'barn' + n; frame = matrix(V(x, 0, z), turn);
      const w = 7, d = 5.4, h = 3.1, rise = 2.3;
      for (const e of [-1, 1]) { for (let i = 0; i < 18; i++) box('wood', .06, h + between(-.05, .05), .29, e * w / 2, h / 2, -d / 2 + .15 + i * .3, 0, 0, tint(0xffffff, between(.7, 1.1))); for (const p of [-1, 0, 1]) box('wood', .2, h, .2, e * (w / 2 - .1), h / 2, p * (d / 2 - .1)); }
      for (let i = 0; i < 24; i++) box('wood', .29, h + between(-.05, .05), .06, -w / 2 + .15 + i * .292, h / 2, -d / 2, 0, 0, tint(0xffffff, between(.7, 1.1)));
      box('wood', w + .2, .24, .24, 0, h, d / 2); box('wood', .2, h, .2, 0, h / 2, d / 2);
      const slope = Math.hypot(d / 2 + .5, rise * (d / 2 + .5) / (d / 2)), tilt = Math.atan2(rise, d / 2);
      for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; put('plain', new THREE.BoxGeometry(w + 1, .16, slope / 7 * 1.35, 10, 1, 1).rotateX(e * (tilt - .08)).translate(0, h + rise * (1 - t * (d / 2 + .5) / (d / 2)) + .1, e * (d / 2 + .5) * t), tint(0xb0904e, between(.75, 1.05))); }   // thatch
      const g = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]); for (const e of [-1, 1]) put('wood', new THREE.ExtrudeGeometry(g, { depth: .06, bevelEnabled: false }).rotateY(R).translate(e * w / 2, h, 0));
      for (const [a, b, r] of [[-2.2, -1.4, 1.1], [-.6, -1.7, .9], [-2.4, .1, .8]]) put('plain', new THREE.IcosahedronGeometry(r, 2).scale(1.1, .8, 1).translate(a, .2, b), 0xcfa64e);   // hay
      for (const e of [-1, 1]) { put('wood', new THREE.TorusGeometry(.48, .05, 5, 16).rotateY(R).translate(1.7 + e * .62, .52, .1)); for (let k = 0; k < 4; k++) box('wood', .04, .9, .05, 1.7 + e * .62, .52, .1, 0, k * .785); }   // hand cart
      box('wood', 1.05, .07, 1.7, 1.7, .72, .1); for (const e of [-1, 1]) { box('wood', .05, .32, 1.7, 1.7 + e * .52, .9, .1); box('wood', .05, .05, 1.3, 1.7 + e * .36, .66, 1.5, 0, .14); }
      for (let i = -3; i <= 3; i++) { solids.push([x + i, z - d / 2, .4]); } for (const e of [-1, 1]) for (let i = -2; i <= 2; i++) solids.push([x + e * w / 2, z + i, .4]);
      solids.push([x - 1.6, z - 1.3, 1.5], [x + 1.7, z + .1, .9], [x, z + d / 2, .2]);
    });
    district = 'mill2'; frame = matrix(V(MILL[0], 0, MILL[1]), -R);
    put('stone', new THREE.CylinderGeometry(2.55, 2.75, 1.5, 14, 1).translate(0, .75, 0)); put('plaster', new THREE.CylinderGeometry(1.75, 2.45, 5.6, 14, 1).translate(0, 4.3, 0), 0xf6ecd8);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; put('wood', limb(V(Math.sin(a) * 2.48, 1.5, Math.cos(a) * 2.48), V(Math.sin(a) * 1.78, 7.1, Math.cos(a) * 1.78), .09, .09, 4)); }
    for (let i = 0; i < 6; i++) put('roof', new THREE.CylinderGeometry(2.05 * (1 - i / 6) + .02, 2.05 * (1 - (i - .35) / 6) + .12, .42, 14, 1).translate(0, 7.25 + i * .36, 0), tint(0xffffff, between(.8, 1.05)));
    box('wood', 1.05, 2, .12, 0, 1.05, 2.68); box('wood', 1.3, .16, .2, 0, 2.12, 2.7); for (const y of [3.4, 5.4]) { box('glass', .5, .6, .05, 0, y, 2.42 - y * .055); box('wood', .66, .09, .16, 0, y - .34, 2.46 - y * .055); }
    put('wood', new THREE.CylinderGeometry(.16, .2, 1.6, 8).rotateX(R).translate(0, 6.6, 2.4)); solids.push([MILL[0], MILL[1], 2.75]);
  });
  const flush = () => { for (const [id, { material, list }] of piles) {
    const mesh = new THREE.Mesh(mergeGeometries(list), M[material]);
    mesh.castShadow = material !== 'glass' && material !== 'leaf';
    mesh.geometry.computeBoundingSphere(); mesh.receiveShadow = true;
    mesh.boundingSphere = mesh.geometry.boundingSphere; mesh.userData.range = 130; if (/^(chapel|church|cathedral|minster|abbey)/.test(id)) mesh.userData.holy = true; far.push(mesh);     // beyond the haze there is nothing to see
    scene.add(mesh);
  } piles.clear(); };
  flush();
  // How to use it: KIT.at(matrix, 'district'), then KIT.box / KIT.put / KIT.house, and KIT.flush() at the end of the file. One district and material is one draw: keep a district within about 40 m.
  Object.assign(KIT, { M, box, put, house, thatch, looks, limb, flush, chimneys: [], at(m, name) { frame = m || new THREE.Matrix4(); if (name) district = name; } }); Object.defineProperty(KIT, 'frame', { get: () => frame });      // hook: mill (a getter does not survive Object.assign)
  const oldChimneys = chimneys.slice(); KIT.chimneys = chimneys; KIT.tag = n => { houseTag = n; };      // hook: mill (tag: the next pieces dissolve like the house of that number)

  // Smoke curling from the chimneys: soft puffs that rise, widen and fade.
  // KIT.smoke(places) does the same for the towns of the east: one draw for each call.
  let smokeMat = null; const smokeOf = oldChimneys => {
  const PUFFS = 7, smokeGeo = new THREE.BufferGeometry(), at = [], ages = [];
  for (const c of oldChimneys) for (let i = 0; i < PUFFS; i++) { at.push(c.x, c.y, c.z); ages.push(i / PUFFS + rand() * .05); }
  smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); smokeGeo.setAttribute('age', new THREE.Float32BufferAttribute(ages, 1));
  const smoke = new THREE.Points(smokeGeo, smokeMat ||= new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...HILLS, uTime: wind, uLight: daylight },
    vertexShader: `#include <hills>
      attribute float age; uniform float uTime; varying float t; varying float far;
      void main(){ t = fract(age + uTime*.085); vec3 p = position; p.y += t*4.2; p.x += t*t*1.7 + sin(uTime*.7 + age*20.0)*.25*t; p.z += sin(uTime*.5 + age*31.0)*.3*t;
        p.y += hillAt(position).x; vec4 m = viewMatrix*vec4(p,1.0); far = -m.z; gl_Position = projectionMatrix*m; gl_PointSize = min((.35 + t*1.5) * 620.0 / far, 160.0); }`,
    fragmentShader: `uniform vec3 uLight; varying float t; varying float far; void main(){ float d = length(gl_PointCoord - .5)*2.0; float a = (1.0-smoothstep(.1,1.0,d)) * smoothstep(0.0,.08,t) * (1.0-t) * .3 * (1.0-smoothstep(45.0,80.0,far)); if(a<.004) discard; gl_FragColor = vec4(vec3(.62,.54,.47) * uLight, a);\n#include <colorspace_fragment>\n}`
  }));
  smoke.geometry.computeBoundingSphere(); smoke.geometry.boundingSphere.radius += 5; scene.add(smoke); return smoke;
  }; smokeOf(oldChimneys); KIT.smoke = smokeOf;      // hook: mill

  // Trodden earth around the houses, and a cobbled square.
  const earth = new THREE.Mesh(new THREE.PlaneGeometry(46, 36).rotateX(-R), M.dirt);
  earth.position.set(0, .004, -43); earth.receiveShadow = true; scene.add(earth);
  for (const [x, z, , w] of [...HOMES, ...FARMS, ...FORD]) {                   // a trodden yard around each outlying house
    const yard = new THREE.CircleGeometry(w * .82, 18), q = yard.attributes.position, uv = yard.attributes.uv;
    for (let i = 1; i < q.count; i++) { const f = 1 + .12 * Math.sin(i * 2.4 + x); q.setXY(i, q.getX(i) * f, q.getY(i) * f); }
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .22, uv.getY(i) * .28);
    const m = new THREE.Mesh(yard.rotateX(-R), M.dirt); m.position.set(x, .005, z); m.receiveShadow = true; scene.add(m);
  }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(47, 21, 1, 1).rotateX(-R), M.dirt); m.position.set(-134, .006, 22); m.receiveShadow = true; scene.add(m); }
  {                                                    // cart tracks to the farmland, with a green ridge between the ruts
    const strips = [];
    for (const [x0, z0, x1, z1] of LANES) {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l), g = new THREE.PlaneGeometry(l, 2.5, n, 2).rotateX(-R), q = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i); uv.setXY(i, x * .022, q.getZ(i) * .03); q.setZ(i, q.getZ(i) * (1 + .14 * Math.sin(x * .9) + .1 * Math.sin(x * 2.3))); }
      strips.push(g.rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, .009, (z0 + z1) / 2));
    }
    const m = new THREE.Mesh(mergeGeometries(strips), M.dirt); m.receiveShadow = true; scene.add(m);
  }
  for (const [a, b, at] of TRACKS) {                  // winding footpaths
    const n = 40, g = new THREE.PlaneGeometry(b - a, 1.5, n, 1).rotateX(-R), q = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i) + (a + b) / 2; q.setXYZ(i, x, .008, at + q.getZ(i) * (1 + .25 * Math.sin(x * 1.9)) + Math.sin(x * .3) * .5); uv.setXY(i, x * .022, q.getZ(i) * .03); }
    const m = new THREE.Mesh(g, M.dirt); m.receiveShadow = true; scene.add(m);
  }
  const cobbles = [], stone = new THREE.LatheGeometry([[1, -.4], [.98, .25], [.74, .8], [0, 1]].map(q => new THREE.Vector2(...q)), 7);
  { const q = stone.attributes.position; for (let i = 0; i < q.count; i++) { const f = 1 + .11 * Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 3 + 1); q.setXYZ(i, q.getX(i) * f, q.getY(i), q.getZ(i) * f); } stone.computeVertexNormals(); }
  for (let z = -52; z <= -30; z += .46) for (let x = -12; x <= 12; x += .5) {
    if (Math.abs(x) < STREET + .4) continue;           // the street already has its own
    cobbles.push(matrix(V(x + between(-.05, .05) + (Math.round(z / .46) % 2) * .24, .004, z + between(-.04, .04)), rand() * 6, V(between(.22, .29), between(.05, .07), between(.2, .26))));
  }
  aside(33, () => { for (let z = 23.8; z <= 29.6; z += .46) for (let x = -138; x <= -124; x += .5) if (Math.hypot((x + 131) / 7, (z - 26.6) / 3) < 1 + Math.sin(x * 2.3) * .08) cobbles.push(matrix(V(x + between(-.05, .05) + (Math.round(z / .46) % 2) * .24, .005, z + between(-.04, .04)), rand() * 6, V(between(.22, .29), between(.05, .07), between(.2, .26)))); });
  scattered(stone, new THREE.MeshLambertMaterial({ color: 0x8b8378 }), cobbles, false, new THREE.ConeGeometry(1, .9, 6, 1, true), (x, z) => { const n = Math.sin(x * 91.7 + z * 47.3) * .14 + 1; return new THREE.Color(n, n * .985, n * .95); });
}
// The windmill's sails, turning in the wind.
const sails = new THREE.Mesh(merge([0, 1, 2, 3].flatMap(i => [new THREE.BoxGeometry(.13, 4.9, .1).translate(0, 2.45, 0), ...Array.from({ length: 9 }, (_, k) => new THREE.BoxGeometry(1.15, .05, .05).translate(.5, .9 + k * .48, 0)), new THREE.BoxGeometry(.05, 4, .05).translate(1.06, 2.8, 0)].map(g => paint(g.rotateZ(i * Math.PI / 2), 0x6a4a30))
  .concat(paint(new THREE.PlaneGeometry(1, 3.9).translate(.54, 2.8, .04).rotateZ(i * Math.PI / 2), 0xd9ceb2)))), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
sails.position.set(MILL[0] - 3.25, 6.6, MILL[1]); sails.rotation.order = 'YXZ'; sails.rotation.y = -Math.PI / 2; sails.castShadow = true; scene.add(sails);

