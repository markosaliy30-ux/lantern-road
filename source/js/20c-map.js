// ---------- The map: an old crumpled sheet, opened with M ----------
// Drawn once, the first time it is opened. After that only the ink marks on top change.
const MAP = { k: 4.4, left: 118, top: 128, w: Math.round(236 + (LAND.x1 - LAND.x0) * 4.4), h: Math.round(214 + (LAND.z1 - LAND.z0) * 4.4), drawn: false, open: false };
const mapX = x => MAP.left + (x - LAND.x0) * MAP.k, mapY = z => MAP.top + (z - LAND.z0) * MAP.k;
// One sheet for the whole world, 2 to the metre. Each country is drawn in measures of its own (MAP.w by MAP.h, the old land's or the
// vale's) and laid down in its true place; a new country gets its own drawing and one more line in drawSheet.
const SHEET = { k: 2, x0: -1545, z0: -610, w: 3400, h: 2160 }, sheetX = x => (x - SHEET.x0) * SHEET.k, sheetY = z => (z - SHEET.z0) * SHEET.k;
const MAP_FONT = '"Fell", Georgia, serif', INK = '#3b2614';
function drawSheet(g) {
  let s = 77; const R = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + s / 2147483647 * (b - a); }, k = MAP.k; let { w, h } = SHEET, big = 1;
  const wob = 1.3, pen = (width, color = INK) => { g.lineWidth = width; g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; };
  const line = (...p) => {                             // a line drawn by an unsteady hand
    g.beginPath(); g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 16)); for (let j = 1; j <= n; j++) g.lineTo(ax + (bx - ax) * j / n + R(-wob, wob) * .6, ay + (by - ay) * j / n + R(-wob, wob) * .6); }
    g.stroke();
  };
  const shape = (p, fill) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); };
  const words = (text, x, y, size, turn = 0, color = INK) => { size *= 1.08 * big; g.save(); g.translate(x, y); g.rotate(turn); g.font = size + 'px ' + MAP_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .28; g.strokeStyle = 'rgba(217,193,145,.8)'; g.strokeText(text, 0, 0); g.fillStyle = color; g.fillText(text, 0, 0); g.restore(); };

  // The torn sheet: everything after this stays inside its ragged edge.
  const edge = [], side = (x0, y0, x1, y1) => { const n = 46, nx = Math.sign(y0 - y1), ny = Math.sign(x1 - x0); let d = 12; for (let i = 0; i < n; i++) { d = clamp(d + R(-7, 7), 3, 24); const tear = R() < .07 ? R(10, 26) : 0, t = i / n; edge.push([x0 + (x1 - x0) * t + nx * (d + tear), y0 + (y1 - y0) * t + ny * (d + tear)]); } };
  side(8, 8, w - 8, 8); side(w - 8, 8, w - 8, h - 8); side(w - 8, h - 8, 8, h - 8); side(8, h - 8, 8, 8);
  shape(edge, '#d8bf8e'); g.save(); g.clip();
  // Stains and grime.
  for (let i = 0; i < 60; i++) { const x = R(0, w), y = R(0, h), r = R(60, 230), dark = R() < .5, f = g.createRadialGradient(x, y, 0, x, y, r), c = dark ? '146,104,52' : '246,228,184'; f.addColorStop(0, `rgba(${c},${R(.08, .22)})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = R() < .6 ? 'rgba(92,60,26,.13)' : 'rgba(255,240,205,.16)'; g.fillRect(R(0, w), R(0, h), R(1, 3), R(1, 2)); }

  const country = (scale, x, z, atX, atY) => { g.save(); g.translate(sheetX(x) - atX * scale, sheetY(z) - atY * scale); g.scale(scale, scale); w = MAP.w; h = MAP.h; }, done = () => { g.restore(); w = SHEET.w; h = SHEET.h; big = 1; };
  country(SHEET.k / VMAPK, VALE.x, VALE.z, valeMapX(VALE.x), valeMapY(VALE.z)); big = 1.12; drawValePage({ g, line, pen, shape, words, R, w, h }); done();
  country(SHEET.k / k, LAND.x0, LAND.z0, MAP.left, MAP.top); big = 1.36; {
  // Fields: soft washes with furrows, each crop its own.
  const crops = { wheat: ['rgba(196,146,48,.42)', 7], barley: ['rgba(186,160,84,.42)', 8], cabbage: ['rgba(104,124,62,.38)', 10], stubble: ['rgba(170,128,72,.3)', 12], plough: ['rgba(116,76,42,.36)', 6], pasture: ['rgba(120,136,74,.3)', 0] };
  for (const [a, b, c, d, crop] of FIELDS) {
    const [x0, y0, x1, y1] = [mapX(a) + 3, mapY(b) + 3, mapX(c) - 3, mapY(d) - 3], [wash, gap] = crops[crop]; shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], wash);
    pen(.9, 'rgba(59,38,20,.5)'); if (gap) for (let x = x0 + gap; x < x1 - 2; x += gap) crop === 'cabbage' ? (() => { for (let y = y0 + 8; y < y1 - 4; y += 11) { g.beginPath(); g.arc(x, y, 2, 0, 6.3); g.stroke(); } })() : line([x, y0 + 4], [x, y1 - 4]);
    else for (let i = 0; i < 26; i++) { const x = R(x0 + 6, x1 - 6), y = R(y0 + 6, y1 - 6); line([x - 2, y - 4], [x, y], [x + 2, y - 4]); }
    pen(1.5); line([x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]);
  }
  // Paths and the cobbled road.
  const path = (pts, width) => { g.setLineDash([]); pen(width + 3.4, 'rgba(59,38,20,.75)'); line(...pts); pen(width, '#dcc698'); line(...pts); };
  for (const [a, b, c, d] of LANES) path([[mapX(a), mapY(b)], [mapX(c), mapY(d)]], 6);
  for (const [a, b, z] of TRACKS) path(Array.from({ length: 9 }, (_, i) => { const x = a + (b - a) * i / 8; return [mapX(x), mapY(z + Math.sin(x * .3) * .5)]; }), 4);
  shape([[mapX(-12), mapY(-52)], [mapX(12), mapY(-52)], [mapX(12), mapY(-30)], [mapX(-12), mapY(-30)]], 'rgba(158,122,76,.42)');
  path([[mapX(0), mapY(82)], [mapX(0), mapY(ARENA.gate)]], 17);
  pen(1, 'rgba(59,38,20,.4)'); for (let z = 81; z > ARENA.gate; z -= 1.7) { const y = mapY(z), o = R(-5, 5); line([mapX(0) - 8, y], [mapX(0) + 8, y + R(-1, 1)]); line([mapX(0) + o, y], [mapX(0) + o, y - 8]); }
  // Ponds with ripples and a duck.
  for (const p of PONDS) {
    const ring = (f, dy = 0) => Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI * 2, r = rim(p, a) * f * k; return [mapX(p.x) + Math.cos(a) * r, mapY(p.z) + Math.sin(a) * r + dy]; });
    shape(ring(1.02), 'rgba(82,120,122,.55)'); pen(2); line(...ring(1.02)); pen(1, 'rgba(30,54,60,.6)'); line(...ring(.82)); line(...ring(.62));
    const x = mapX(p.x), y = mapY(p.z); shape([[x - 9, y - 1], [x - 3, y + 1], [x + 3, y - 1], [x + 3, y - 8], [x + 7, y - 9], [x + 11, y - 6], [x + 7, y - 5], [x + 7, y + 3], [x + 2, y + 6], [x - 5, y + 5]], INK);
  }
  // The mere, with its whirlpool drawn as a curling line.
  {
    const cx = mapX(LAKE.x), cy = mapY(LAKE.z), shore = Array.from({ length: 91 }, (_, i) => { const a = i / 90 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); let r = 12; while (r < 70 && lakeGap(LAKE.x + c * r, LAKE.z + q * r) < 0) r += .25; return [c * r * k, q * r * k]; });
    const ring = f => shore.map(([x, y]) => [cx + x * f, cy + y * f]);
    shape(ring(1), 'rgba(82,120,122,.55)'); shape(ring(.62), 'rgba(52,92,100,.22)'); shape(ring(.36), 'rgba(34,70,80,.24)'); pen(2.4); line(...ring(1)); pen(1, 'rgba(30,54,60,.6)'); line(...ring(.955)); line(...ring(.9));
    for (let i = 0; i < 60; i++) { const a = R(0, 6.283), f = R(.42, .85), [x, y] = ring(f)[Math.floor(a / 6.284 * 90)], l = R(6, 14); line([x - l, y], [x - l * .3, y - 2.5], [x + l * .3, y + 1], [x + l, y - 1]); }
    for (let arm = 0; arm < 4; arm++) { pen(2.2 - arm * .25, 'rgba(24,46,54,.85)'); line(...Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = arm * Math.PI / 2 + t * 6.6, r = 7 + (74 - arm * 7) * (1 - t) ** 1.35; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .9]; })); }
    g.fillStyle = '#182428'; g.beginPath(); g.ellipse(cx, cy, 8, 7, 0, 0, 6.3); g.fill();
  }
  // Woods: little inked trees, thickest where the real woods are.
  const tree = (x, y, z, pine) => {
    pen(1.5); line([x, y], [x, y - z * .4]);
    if (pine) { shape([[x, y - z * 1.7], [x + z * .55, y - z * .3], [x - z * .55, y - z * .3]], '#b7ad74'); shape([[x, y - z * 1.7], [x + z * .55, y - z * .3], [x + z * .1, y - z * .3]], 'rgba(59,46,20,.45)'); pen(1.4); line([x - z * .55, y - z * .3], [x, y - z * 1.7], [x + z * .55, y - z * .3], [x - z * .55, y - z * .3]); }
    else { const p = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2, r = z * (.62 + (i % 2) * .1); return [x + Math.cos(a) * r, y - z + Math.sin(a) * r * .9]; }); shape(p, '#b5ae78'); g.save(); g.globalAlpha = .4; shape(p.slice(0, 4).concat(p.slice(10)).map(([a, b]) => [Math.max(a, x + z * .05), b]), INK); g.restore(); pen(1.4); line(...p); }
  };
  const trees = [], taken = [[PEAK.x, PEAK.z - 12, 60, 60], [-226, -212, 30, 8], [104, -205, 21, 22], [LAKE.x, LAKE.z, 15, 99], [-55, 12, 21, 9], [56, -52, 22, 9], [-34, -10, 13, 3.5], [31, 39, 11, 3.5], [-14, 3, 11, 3.5], [16, 19.5, 13, 3.5], [0, 0, 7, 99], [120, 60, 10, 3], [-134, 21, 27, 23], [24, -49, 10, 4]];     // room for the title and the compass
  for (let i = 0; i < 15000 && trees.length < 1150; i++) {
    const x = R(LAND.x0 + 2, LAND.x1 - 2), z = R(LAND.z0 + 3, LAND.z1 - 1), old = oldLand(x, z), dark = inDarkwood(x, z); if (!inLand(x, z, 2)) continue;
    if (old ? !clearOfAll(x, z, 2.6) || R() > woods(x, z) * .95 + .05 : !openGround(x, z, 2.6) || R() > (dark ? 1 : .4)) continue;
    if (taken.some(([a, b, c, d]) => Math.abs(x - a) < c && Math.abs(z - b) < d) || HOUSES.some(h => Math.hypot(h.x - x, h.z - z) < 7) || trees.some(t => Math.hypot(t[0] - x, (t[1] - z) * 1.2) < (dark ? 3.5 : 4.4))) continue;
    trees.push([x, z, R(9, 13), R() < (dark ? .8 : .5)]);
  }
  // Houses, barns, trees and the mill, from the back to the front so nearer ones overlap.
  const icons = trees.map(([x, z, size, pine]) => [z, () => tree(mapX(x), mapY(z) + 6, size, pine)]);
  const house = (x, y, z, roof, tall = 1, chimney = true) => {
    const W = z, H = z * .62 * tall; shape([[x - W, y], [x + W, y], [x + W, y - H], [x - W, y - H]], '#ead7ab'); if (chimney) shape([[x + W * .45, y - H - z * .3], [x + W * .7, y - H - z * .3], [x + W * .7, y - H - z * 1.05], [x + W * .45, y - H - z * 1.05]], INK);
    shape([[x - W * 1.2, y - H], [x - W * .75, y - H - z * .8], [x + W * .75, y - H - z * .8], [x + W * 1.2, y - H]], roof); pen(1.6); line([x - W, y - H], [x - W, y], [x + W, y], [x + W, y - H]); line([x - W * 1.2, y - H], [x - W * .75, y - H - z * .8], [x + W * .75, y - H - z * .8], [x + W * 1.2, y - H], [x - W * 1.2, y - H]);
    shape([[x - z * .18, y], [x + z * .18, y], [x + z * .18, y - z * .42], [x - z * .18, y - z * .42]], INK);
  };
  for (const h of HOUSES) icons.push([h.z + 1, () => house(mapX(h.x), mapY(h.z) + 9, 12.5, '#a8573a', h.storeys > 1 ? 1.5 : 1)]);
  for (const [x, z] of BARNS) icons.push([z + 1, () => house(mapX(x), mapY(z) + 9, 13, '#80603c', 1.1, false)]);
  icons.push([MILL[1] + 2, () => {
    const x = mapX(MILL[0]), y = mapY(MILL[1]) + 14; shape([[x - 11, y], [x + 11, y], [x + 7, y - 30], [x - 7, y - 30]], '#ead7ab'); pen(1.7); line([x - 11, y], [x - 7, y - 30], [x + 7, y - 30], [x + 11, y], [x - 11, y]); shape([[x - 9, y - 30], [x, y - 42], [x + 9, y - 30]], '#a8573a');
    for (let i = 0; i < 4; i++) { const a = .5 + i * Math.PI / 2, c = Math.cos(a), t = Math.sin(a), at = (u, v) => [x + c * u - t * v, y - 31 + t * u + c * v]; pen(2); line(at(0, 0), at(27, 0)); shape([at(8, 0), at(27, 0), at(27, 7), at(8, 7)], 'rgba(234,215,171,.95)'); pen(1.2); line(at(8, 0), at(8, 7), at(27, 7), at(27, 0)); line(at(17, 0), at(17, 7)); }
  }]);
  icons.push([PEAK.z + 40, () => {                      // the mountain, its winding path and the tower
    const x = mapX(PEAK.x), y = mapY(PEAK.z) + 120, L = [[-196, 0], [-150, -58], [-118, -84], [-74, -150], [-46, -168], [46, -170], [80, -146], [112, -92], [152, -54], [198, 0]].map(([a, b]) => [x + a, y + b]);
    shape(L, '#c9b07c'); shape([[x + 10, y - 170], [x + 46, y - 170], [x + 80, y - 146], [x + 112, y - 92], [x + 152, y - 54], [x + 198, y], [x + 60, y]], 'rgba(59,38,20,.26)'); pen(2.6); line(...L);
    pen(1.1, 'rgba(59,38,20,.6)'); for (let i = 0; i < 46; i++) { const t = R(), u = R(-1, 1) * (1 - t * .7) * 160, v = -t * 150; line([x + u, y + v], [x + u + R(2, 8) * Math.sign(u), y + v + R(12, 24)]); }
    const way = p => { pen(8, 'rgba(59,38,20,.75)'); line(...p); pen(5, '#e2cd9e'); line(...p); }; way([[x + 60, y + 6], [x + 130, y - 22], [x + 146, y - 44]]); way([[x - 140, y - 58], [x - 40, y - 34], [x + 80, y - 36], [x + 146, y - 52]]); way([[x - 128, y - 68], [x - 60, y - 98], [x + 40, y - 104], [x + 96, y - 112]]); way([[x - 72, y - 142], [x - 10, y - 128], [x + 60, y - 126], [x + 92, y - 116]]);
    const b = y - 166, W = 27, H = 118; shape([[x - W, b], [x + W, b], [x + W - 4, b - H], [x - W + 4, b - H]], '#d9c9a4'); shape([[x + 6, b], [x + W, b], [x + W - 4, b - H], [x + 6, b - H]], 'rgba(59,38,20,.3)'); shape([[x - W - 7, b - H + 10], [x + W + 7, b - H + 10], [x + W + 7, b - H - 12], [x - W - 7, b - H - 12]], '#d9c9a4'); shape([[x - W - 15, b - H - 12], [x - 4, b - H - 70], [x + 12, b - H - 104], [x + 13, b - H - 62], [x + W + 15, b - H - 12]], '#5b4a86');
    pen(2.4); line([x - W, b], [x - W + 4, b - H + 10]); line([x + W, b], [x + W - 4, b - H + 10]); line([x - W - 7, b - H + 10], [x + W + 7, b - H + 10], [x + W + 7, b - H - 12], [x - W - 7, b - H - 12], [x - W - 7, b - H + 10]); line([x - W - 15, b - H - 12], [x - 4, b - H - 70], [x + 12, b - H - 104], [x + 13, b - H - 62], [x + W + 15, b - H - 12], [x - W - 15, b - H - 12]);
    shape([[x - 8, b], [x + 8, b], [x + 8, b - 18], [x, b - 26], [x - 8, b - 18]], INK); for (const [u, v] of [[-10, 46], [6, 66], [-8, 88]]) shape([[x + u, b - v], [x + u + 6, b - v], [x + u + 6, b - v - 12], [x + u, b - v - 12]], INK);
    g.fillStyle = '#c98a1e'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 4 : 10; g.lineTo(x + 12 + Math.cos(a) * q, b - H - 110 + Math.sin(a) * q); } g.closePath(); g.fill(); pen(1.2); g.stroke();
  }]);
  icons.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
  { const x = mapX(-134), y = mapY(8.6) + 12; shape([[x - 9, y], [x + 21, y], [x + 21, y - 15], [x - 9, y - 15]], '#ead7ab'); shape([[x - 9, y - 15], [x - 3, y - 27], [x + 17, y - 27], [x + 23, y - 15]], '#8a8494'); shape([[x - 14, y], [x - 2, y], [x - 2, y - 30], [x - 14, y - 30]], '#ead7ab'); shape([[x - 16, y - 30], [x - 8, y - 54], [x, y - 30]], '#8a8494'); pen(1.6); line([x - 2, y - 15], [x + 21, y - 15], [x + 21, y], [x - 14, y], [x - 14, y - 30], [x - 2, y - 30], [x - 2, y]); line([x - 16, y - 30], [x - 8, y - 54], [x, y - 30]); line([x - 8, y - 54], [x - 8, y - 64]); line([x - 12, y - 60], [x - 4, y - 60]); line([x - 2, y - 27], [x + 17, y - 27], [x + 23, y - 15]); shape([[x - 11, y], [x - 5, y], [x - 5, y - 9], [x - 11, y - 9]], INK); }
  // The well in the square.
  { const x = mapX(5.5), y = mapY(-40); pen(2); g.fillStyle = '#dcc698'; g.beginPath(); g.ellipse(x, y, 8, 5, 0, 0, 6.3); g.fill(); g.stroke(); line([x - 8, y], [x - 8, y - 13], [x, y - 19], [x + 8, y - 13], [x + 8, y]); }
  // The walled court and its gate.
  {
    const x0 = mapX(-ARENA.half), x1 = mapX(ARENA.half), y0 = mapY(ARENA.far), y1 = mapY(ARENA.near), x = mapX(0), wall = '#c9b183';
    shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'rgba(120,84,52,.35)');
    pen(10); line([x0, y1], [x0, y0], [x1, y0], [x1, y1]); line([x0, y1], [x1, y1]); pen(6, wall); line([x0, y1], [x0, y0], [x1, y0], [x1, y1], [x0, y1]);
    const tower = (a, b, r, t) => { shape([[a - r, b], [a + r, b], [a + r, b - t], [a - r, b - t]], wall); shape([[a + r * .3, b], [a + r, b], [a + r, b - t], [a + r * .3, b - t]], 'rgba(59,38,20,.35)'); pen(1.8); const top = []; for (let i = 0; i <= 5; i++) { const u = a - r + 2 * r * i / 5, up = b - t - (i % 2 ? 0 : 6); top.push([u, i ? b - t - (i % 2 ? 6 : 0) : up], [u, up]); } line([a - r, b], ...top, [a + r, b], [a - r, b]); };
    for (const a of [x0, x1]) { tower(a, y0 + 14, 10, 26); tower(a, y1 + 8, 10, 26); } tower(x - 24, y1 + 14, 14, 48); tower(x + 24, y1 + 14, 14, 48);
    shape([[x - 11, y1 + 14], [x - 11, y1 - 10], [x, y1 - 21], [x + 11, y1 - 10], [x + 11, y1 + 14]], '#241409'); pen(1.4, '#a88a58'); for (const u of [-6, 0, 6]) line([x + u, y1 + 12], [x + u, y1 - 12]); line([x - 10, y1], [x + 10, y1]);
    const q = mapY(-119); g.fillStyle = '#7a1c12'; g.beginPath(); g.arc(x, q - 5, 14, 0, 6.3); g.fill(); g.fillRect(x - 8, q + 4, 16, 11); g.fillStyle = '#d8bf8e'; g.beginPath(); g.arc(x - 5.5, q - 3, 3.8, 0, 6.3); g.arc(x + 5.5, q - 3, 3.8, 0, 6.3); g.fill(); g.fillRect(x - 4, q + 9, 1.6, 6); g.fillRect(x - .8, q + 9, 1.6, 6); g.fillRect(x + 2.4, q + 9, 1.6, 6);
  }
  // Hills around the rim, and a double border.
  const hill = (x, y, z) => { shape([[x - z, y], [x - z * .5, y - z * .55], [x, y - z * .72], [x + z * .5, y - z * .5], [x + z, y]], '#cdb27c'); pen(1.6); line([x - z, y], [x - z * .5, y - z * .55], [x, y - z * .72], [x + z * .5, y - z * .5], [x + z, y]); pen(.9, 'rgba(59,38,20,.6)'); for (let i = 0; i < 5; i++) { const u = x + z * (.15 + i * .14); line([u, y - z * (.6 - i * .11)], [u + z * .1, y - z * (.25 - i * .04)]); } };
  for (let x = 92; x < w - 70; x += 47) hill(x + R(-6, 6), MAP.top - 8 + R(-7, 7), R(24, 36));
  for (let y = MAP.top + 40; y < h - 90; y += 40) { if (Math.abs(y - mapY(-36)) > 62) hill(84 + R(-5, 5), y, R(21, 29)); hill(w - 80 + R(-5, 5), y, R(19, 25)); }
  for (let x = 92; x < w - 70; x += 47) hill(x + R(-6, 6), h - 62 + R(-4, 4), R(22, 32));
  for (let y = MAP.top + 20; y < h - 70; y += 44) for (let x = 100 + (Math.round(y / 44) % 2) * 26; x < w - 70; x += 56) { const a = LAND.x0 + (x - MAP.left) / MAP.k, b = LAND.z0 + (y - MAP.top) / MAP.k; if (!inLand(a, b, -4) && !(Math.abs(a - 24) < 46 && Math.abs(b + 208) < 22) && Math.hypot(a - 104, b + 205) > 28 && lakeGap(a, b) > 6) hill(x + R(-6, 6), y + 14, R(22, 32)); }      // the hills where the land steps in
  // Compass.
  { const x = mapX(104), y = mapY(-203), r = 78; pen(1.4); for (const q of [r * .62, r * .55]) { g.beginPath(); g.arc(x, y, q, 0, 6.3); g.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2 + (i % 2 ? 0 : 0), l = i % 2 ? r * .55 : r, at = (d, t) => [x + Math.cos(t) * d, y + Math.sin(t) * d]; shape([at(l, a), at(r * .2, a + .39), [x, y]], INK); shape([at(l, a), at(r * .2, a - .39), [x, y]], '#ead7ab'); pen(1.2); line(at(r * .2, a - .39), at(l, a), at(r * .2, a + .39)); } words('N', x, y - r - 15, 28, 0, '#7a1c12'); }
  // Names.
  { const x = mapX(24), y = mapY(-208); shape([[x - 158, y - 48], [x + 158, y - 48], [x + 144, y], [x + 158, y + 48], [x - 158, y + 48], [x - 144, y]], '#e6d2a4'); pen(2.2); line([x - 158, y - 48], [x + 158, y - 48], [x + 144, y], [x + 158, y + 48], [x - 158, y + 48], [x - 144, y], [x - 158, y - 48]); words('Lantern Road', x, y - 11, 46); words('and the lands about it', x, y + 28, 21); }
  words('Lantern Road', mapX(0) - 24, mapY(24), 25, -Math.PI / 2); words('Market Square', mapX(0), mapY(-54.5), 27); words('The Hamlet', mapX(0), mapY(67.5), 28); words('Northgate End', mapX(0), mapY(-79), 25);
  words('Goose Pond', mapX(-14), mapY(2.6), 24); words('Willow Water', mapX(17), mapY(19), 24); words('Woodcutter', mapX(-34), mapY(-10.5), 24); words('Old Farm', mapX(31), mapY(38.7), 24);
  words('South Farm', mapX(101), mapY(41.8), 24); words('North Farm', mapX(101), mapY(-62.7), 24); words('The Mill', mapX(123), mapY(37.2), 24); words('The Last Gate', mapX(0), mapY(-90.5), 29, 0, '#7a1c12'); words('The Ashen Warden', mapX(0), mapY(-131), 24, 0, '#7a1c12');
  words("The Wizard's Tower", mapX(PEAK.x), mapY(PEAK.z) + 150, 36, 0, '#7a1c12'); words('The Dark Wood', mapX(-226), mapY(-210), 40, -.12); words('Walk not here by night', mapX(-226), mapY(-203), 23, -.12, '#7a1c12');
  words('The Mere', mapX(LAKE.x), mapY(LAKE.z + 34), 34); words('Brackenford', mapX(-134), mapY(40.6), 33); words('The Barbour', mapX(27.5), mapY(-48.6), 24); words('Far Fields', mapX(-134), mapY(-41), 25); words('Westwood', mapX(-55), mapY(12), 42, -.35); words('Deer Wood', mapX(56), mapY(-52), 42, .3);

  }
  done();
  // The gorge, and the mountains it goes through.
  { const top = (x, y, z) => { const L = [[x - z * .6, y], [x - z * .3, y - z * .55], [x, y - z], [x + z * .28, y - z * .5], [x + z * .6, y]]; shape(L, '#cfb988'); shape([L[2], L[3], L[4], [x + z * .08, y]], 'rgba(90,64,30,.34)'); pen(2); line(...L); if (z > 74) { const S = [[x - z * .13, y - z * .76], [x, y - z], [x + z * .13, y - z * .77], [x + z * .05, y - z * .7], [x - z * .04, y - z * .79]]; shape(S, '#f6ecd0'); pen(1.2); line(...S, S[0]); } };
    for (let z = -560; z < 440; z += 22) for (let x = -505; x < -330; x += 50) { const X = x + R(-17, 17) + (z % 34 ? 23 : 0), Z = z + R(-7, 7); if (R() < .2) continue; if (gorgeAt(X, Z - 8)[0] > 17 && gorgeAt(X, Z)[0] > 13) top(sheetX(X), sheetY(Z), R(52, 118) * smooth(-X, 290, 420)); }
    const p = [...PASS.way, ...GORGE.filter((_, i) => i % 5 === 0)].map(([x, z]) => [sheetX(x), sheetY(z)]); pen(7, 'rgba(59,38,20,.7)'); line(...p); pen(4, '#e2cd9e'); line(...p); words('The Gorge', sheetX(-420), sheetY(2), 30, 0, '#7a1c12'); }
  // Country nobody has drawn yet.
  { const x = sheetX(-70), y = h - 330; words('Here the map-maker laid down the pen', x, y, 38, -.02, 'rgba(59,38,20,.75)'); words('There is more of the world than this', x, y + 48, 25, -.02, 'rgba(59,38,20,.6)'); }
  pen(4); line([40, 40], [w - 40, 40], [w - 40, h - 40], [40, h - 40], [40, 40]); pen(1.5); line([51, 51], [w - 51, 51], [w - 51, h - 51], [51, h - 51], [51, 51]);
  // Crumpling: small facets of paper, each catching the light its own way, then two old folds.
  const nx = 22, ny = 14, P = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([(i + R(-.42, .42)) * w / nx, (j + R(-.42, .42)) * h / ny, R(-1, 1)]);
  const facet = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = (b[2] - a[2]) * 34, vx = c[0] - a[0], vy = c[1] - a[1], vz = (c[2] - a[2]) * 34, n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) * Math.sign(n[2]), light = (n[0] * -.6 + n[1] * -.7) / l;
    shape([a, b, c], light > 0 ? `rgba(255,243,212,${Math.min(.34, light * .62)})` : `rgba(62,36,12,${Math.min(.34, -light * .56)})`); };
  const lift = document.createElement('canvas'); lift.width = w; lift.height = h; const keep = g; g = lift.getContext('2d');
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], c = P[(j + 1) * (nx + 1) + i + 1], d = P[(j + 1) * (nx + 1) + i]; if (R() < .5) { facet(a, b, c); facet(a, c, d); } else { facet(a, b, d); facet(b, c, d); } }
  g = keep; g.filter = 'blur(1.6px)'; g.drawImage(lift, 0, 0); g.filter = 'none';
  const crease = (a, b) => { const o = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? [0, 1.6] : [1.6, 0]; pen(1.1, 'rgba(66,40,14,.34)'); line(a, b); pen(1.1, 'rgba(255,244,214,.42)'); line([a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]]); };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = P[j * (nx + 1) + i]; if (i < nx && R() < .5) crease(a, P[j * (nx + 1) + i + 1]); if (j < ny && R() < .5) crease(a, P[(j + 1) * (nx + 1) + i]); }
  const fold = (x0, y0, x1, y1) => { const up = x0 === x1, f = up ? g.createLinearGradient(x0 - 30, 0, x0 + 30, 0) : g.createLinearGradient(0, y0 - 30, 0, y0 + 30); f.addColorStop(0, 'rgba(255,244,214,0)'); f.addColorStop(.47, 'rgba(255,244,214,.42)'); f.addColorStop(.5, 'rgba(60,34,10,.62)'); f.addColorStop(.56, 'rgba(60,34,10,.24)'); f.addColorStop(1, 'rgba(60,34,10,0)'); g.fillStyle = f; up ? g.fillRect(x0 - 30, 0, 60, h) : g.fillRect(0, y0 - 30, w, 60);
    for (let i = 0; i < 60; i++) { const t = R(); g.fillStyle = `rgba(242,226,186,${R(.3, .8)})`; g.fillRect(x0 + (x1 - x0) * t + R(-2, 2), y0 + (y1 - y0) * t + R(-2, 2), up ? R(1, 3) : R(4, 16), up ? R(4, 16) : R(1, 3)); } };
  fold(w / 3, 0, w / 3, h); fold(w * 2 / 3, 0, w * 2 / 3, h); fold(0, h / 2, w, h / 2);
  // Browned, dirty edges.
  g.filter = 'blur(14px)'; pen(46, 'rgba(74,42,14,.62)'); g.beginPath(); edge.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); g.filter = 'none';
  pen(3, 'rgba(52,28,8,.75)'); g.beginPath(); edge.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke();
  // The ring left by somebody's mug.
  pen(5, 'rgba(96,56,20,.2)'); g.beginPath(); g.arc(w - 330, h - 300, 58, .4, 5.7); g.stroke(); pen(2, 'rgba(96,56,20,.26)'); g.beginPath(); g.arc(w - 330, h - 300, 61, .2, 5.9); g.stroke();
  g.restore();
}
// The marks on top: you, the graves, and anybody calling for help.
function markMap(time) {
  const g = $('marks').getContext('2d'), mapX = sheetX, mapY = sheetY; g.clearRect(0, 0, SHEET.w, SHEET.h);
  g.strokeStyle = '#241409'; g.lineWidth = 3.4; g.lineCap = 'round';
  for (const v of graves) { const x = mapX(v.x), y = mapY(v.z); g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x, y - 9); g.moveTo(x - 6, y - 4); g.lineTo(x + 6, y - 4); g.stroke(); }
  if (robbery.state === 'robbing' && robbery.victim) { g.font = '54px ' + MAP_FONT; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#ead7ab'; g.fillStyle = '#a3180e'; const x = mapX(robbery.victim.x), y = mapY(robbery.victim.z) - 6 - Math.abs(Math.sin(time * 4)) * 8; g.strokeText('!', x, y); g.fillText('!', x, y); }
  questMark(g, mapX, mapY, time);                      // hook: quests
  for (const f of bodies()) if (f.to || freeze.on) { const x = mapX(f.x), y = mapY(f.z); g.fillStyle = '#1f4a7a'; g.strokeStyle = '#f3e4bd'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.stroke(); g.fill(); g.font = '30px ' + MAP_FONT; g.textAlign = 'center'; g.lineWidth = 6; g.strokeText(f.name, x, y - 18); g.fillText(f.name, x, y - 18); }
  g.save(); g.translate(mapX(hero.x), mapY(hero.z)); g.scale(1.35, 1.35); zoomMap(0);
  g.strokeStyle = 'rgba(163,24,14,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 25 + Math.sin(time * 3) * 3, 0, 6.3); g.stroke();
  g.rotate(Math.PI - hero.heading); g.beginPath(); g.moveTo(0, -21); g.lineTo(13, 14); g.lineTo(0, 7); g.lineTo(-13, 14); g.closePath(); g.fillStyle = '#b01c10'; g.strokeStyle = '#f3e4bd'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); g.fill(); g.strokeStyle = '#3a0a05'; g.lineWidth = 1.8; g.stroke(); g.restore();
}
// The wheel brings the sheet closer, always about the place where you are.
function zoomMap(way) { MAP.zoom = clamp((MAP.zoom || 1) * Math.exp(way), 1, 4); const x = sheetX(hero.x) / SHEET.w * 100, y = sheetY(hero.z) / SHEET.h * 100; for (const id of ['sheet', 'marks']) { $(id).style.transformOrigin = x.toFixed(1) + '% ' + y.toFixed(1) + '%'; $(id).style.transform = MAP.zoom > 1 ? 'scale(' + MAP.zoom.toFixed(3) + ')' : ''; } }
addEventListener('wheel', e => { if (MAP.open) { e.stopPropagation(); zoomMap(-e.deltaY * .0016); } }, { capture: true, passive: true });
async function toggleMap(open = !MAP.open) {
  MAP.open = open; $('map').classList.toggle('open', open); if (!open) return; MAP.zoom = touching ? 1.8 : 1; if (!MAP.hinted && !touching) { MAP.hinted = true; tell('Scroll to bring the map closer'); }
  if (!MAP.drawn) {
    MAP.drawn = true; for (const id of ['sheet', 'marks']) { $(id).width = SHEET.w; $(id).height = SHEET.h; }
    try { await document.fonts.load('40px "Fell"'); } catch { /* Georgia will do */ }
    drawSheet($('sheet').getContext('2d'));
  }
  markMap(performance.now() / 1000);
}
