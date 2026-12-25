// ---------- The east country: its heights ----------
// Broad downs, hills with a view, fells in the north, the valley of the river and steep hills all round the edge.
// eastLand holds a height for every point of HILL; 02d-rolling.js adds it to the old land's own. Places and roads are worn level afterwards.
const EAST_HILLS = [                                    // [name, x, z, metres above the downs, how far its foot reaches]
  ['Larkrise', 211, -120, 25, 66], ['Beacon Hill', 606, -254, 32, 94], ['Harrow Down', 826, 168, 28, 86], ['Cuckoo Hill', 214, 126, 20, 62], ['Middle Down', 722, -128, 19, 66], ['Lantern Knoll', 574, 24, 15, 54],
  ['Grey Down', 556, -468, 19, 76], ['The Old Man', 200, -540, 25, 82], ['Wolf Crag', -52, -398, 23, 70], ['High Stile', 378, -528, 24, 76], ['Raven Fell', 756, -506, 22, 74], ['Emerald Tor', -176, -582, 18, 60]
];
const EAST_LEVEL = { stable: 6, oakhaven: 15.5, thornwick: 24, fairhollow: 16, dunmoor: 9, mansion: 17, emerald: 25, keep: 37, stones: 28 };      // how high each place lies (Millbrook: just above its river)
// The river's surface, falling all the way. It comes over a cliff at the northern edge.
const FALLS = { lip: -599, foot: -593, high: 43, low: 28 };
const riverTop = (() => {
  const at = [[-660, 44], [FALLS.lip, FALLS.high], [FALLS.foot, FALLS.low], [-560, 26.6], [-520, 24.6], [-470, 21.4], [-430, 19.6], [-380, 17], [-330, 14.2], [-250, 10.8], [-180, 8.8], [-90, 7.4], [-20, 6.3], [60, 5.2], [110, 4.5], [165, 3.7], [230, 2.8], [330, 1.5], [400, .8]];
  return z => { let i = 0; while (i < at.length - 2 && z > at[i + 1][0]) i++; const [a, p] = at[i], [b, q] = at[i + 1]; return p + (q - p) * clamp((z - a) / (b - a), 0, 1); };
})();
const RIVER_TOPS = EAST_RIVER.path.map(p => riverTop(p[1]));
const riverTopHere = () => { const { at, path } = riverMid.near, i = Math.floor(at), T = RIVER_TOPS; return path < 0 ? 0 : T[i] + (T[Math.min(T.length - 1, i + 1)] - T[i]) * (at - i); };      // straight after asking riverGap
// The same, but answering out to 100 m, for the valley: the river runs from north to south, so only the pieces near this height need asking.
const riverFar = (() => {
  const P = EAST_RIVER.path, said = { gap: 0, top: 0 }, rows = new Map(); P.forEach(([, z], i) => { const r = Math.floor(z / 8); if (!rows.has(r)) rows.set(r, i); });
  return (x, z) => {
    let least = 1e9, at = 0; const c = rows.get(clamp(Math.floor(z / 8), -80, 45)) ?? 0;
    for (let i = Math.max(0, c - 34); i < Math.min(P.length, c + 40); i += 2) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < least) { least = d; at = i; } }
    const g = least < 700 ? riverGap(x, z) : Math.sqrt(least) - EAST_RIVER.wide; said.gap = g; said.top = least < 700 ? riverTopHere() : riverTop(P[at][1]); return said;
  };
})();
const DECK = 1.55, RIVER_DEEP = .82;                    // bridges above the water; the water's depth in the middle
// How deep inside the country a place is (below 0: outside it). The fells and the wide country count as one.
const eastDepth = (x, z) => {
  const M = MARCH, wide = Math.min(x - M.march.x0, M.march.x1 - x, z - M.march.z0, M.march.z1 - z), high = Math.min(x - M.fells.x0, M.march.x1 - x, z - M.fells.z0, M.fells.z1 - z), gap = Math.min(x - M.gap.x0 + 60, M.gap.x1 + 60 - x, z - M.gap.z0, M.gap.z1 - z);
  return Math.max(wide, high, gap);
};
// Soft lumps without a pattern, about -1 to 1.
const knolls = (a, b) => {
  const x = a * .82 - b * .57, z = a * .57 + b * .82, i = Math.floor(x), j = Math.floor(z), h = (p, q) => { let n = Math.imul(p, 374761393) + Math.imul(q, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1; };
  let u = x - i, v = z - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
};
const eastRaw = (x, z) => {
  const slow = knolls(x / 105, z / 95), mid = knolls(x / 46 + 9, z / 50), small = knolls(x / 19, z / 21 + 5), north = Math.max(smooth(-z, 340, 560), smooth(300 - x, 0, 160) * smooth(-z, 290, 400));
  let y = 9.5 + 5.5 * slow + 3 * mid + .8 * small + (17 + 3 * mid) * north;
  for (const [, a, b, high, foot] of EAST_HILLS) { const X = x - a + small * 5, Z = z - b + mid * 9; if (X * X + Z * Z > foot * foot) continue; y += high * (1 - smooth(Math.hypot(X, Z), 4, foot)) * (1 + .1 * small); }
  return Math.max(2.4, y);
};
const eastLand = (() => {
  const { n, m, step } = HILL, out = new Float32Array(n * m), X = i => HILL.x + (i + .5) * step, Z = j => HILL.z + (j + .5) * step;
  const flats = [...Object.entries(MARCH.sites).map(([k, s]) => [s.x, s.z, s.r, k === 'millbrook' ? riverTop(s.z) + 1.5 : EAST_LEVEL[k], 48]), ...MARCH.nooks.map(([x, z, r]) => [x, z, r, eastRaw(x, z), 34]), ...[[581.5, 186.5, 11], [636, 245, 10], [606.5, -2.5, 12], [336.5, 179, 4], [463, 298, 4], [571, 136.5, 4]].map(([x, z, r]) => [x, z, r, eastRaw(x, z), 20])];      // hook: farms (three farmyards and the mills)
  // Worked out every 4 m; the points between follow a smooth curve through their neighbours.
  const height = (x, z) => {
    const away = smooth(Math.max(LAND.x0 - x, x - LAND.x1, LAND.z0 - z, z - LAND.z1, 0), 18, 42) * Math.max(smooth(x, 150, 174), smooth(-z, 278, 302)); if (away <= 0 || x < -318) return 0;
    let y = eastRaw(x, z), most = 0, sum = 0, all = 0, held = 0; const deep = eastDepth(x, z), loose = knolls(x / 27, z / 27 + 3);
    // The edge of the country: hills too steep to climb, their foot wandering in and out.
    if (deep < 26) { const wave = knolls(x / 62 + 4, z / 62), k = Math.max(3, 9 + 11 * wave + 5 * loose); y += (42 + 12 * knolls(x / 80, z / 80 + 8) + 7 * loose) * smooth(k - deep, 0, 46 + k); }
    for (const [a, b, r, high, fade] of flats) {
      const u = x - a, v = z - b, far = r + 2 + fade; if (u > far || u < -far || v > far || v < -far) continue; let d = Math.hypot(u, v); d += loose * 13 * smooth(d, r + 2, r + 22); const w = 1 - smooth(d, r + 2, far); if (w <= 0) continue;
      const k = w * w / (1.0001 - w); most = Math.max(most, w); sum += k * high; all += k; if (fade > 40) held = Math.max(held, 1 - smooth(d, r + 2, r + 24));
    }
    if (all) y += (sum / all - y) * most;
    if (x > 270 && x < 630) {                         // the valley: broad, with level meadows by the water
      const { gap: g, top: W } = riverFar(x, z);
      if (g < 100) y = W + 1 + (y - W - 1) * Math.max(smooth(g, 3 + 3 * loose, 100), held);
      if (z < FALLS.foot + 4 && g < 50) y += Math.max(0, FALLS.high + 1.5 + g * .12 - y) * (1 - smooth(z, FALLS.lip, FALLS.foot)) * (1 - smooth(g, 20, 50));      // the cliff the river comes over
    }
    return y * away;
  };
  for (let j = 0; j < m; j += 2) for (let i = 0; i < n; i += 2) out[i + j * n] = height(X(i), Z(j));
  for (let j = 0; j < m; j += 2) for (let i = 1; i < n; i += 2) { const k = i + j * n, a = out[k - 1], b = i + 1 < n ? out[k + 1] : a; out[k] = i > 2 && i + 3 < n ? (9 * (a + b) - out[k - 3] - out[k + 3]) / 16 : (a + b) / 2; }
  for (let j = 1; j < m; j += 2) for (let i = 0; i < n; i++) { const k = i + j * n, a = out[k - n], b = j + 1 < m ? out[k + n] : a; out[k] = j > 2 && j + 3 < m ? (9 * (a + b) - out[k - 3 * n] - out[k + 3 * n]) / 16 : (a + b) / 2; }
  // Roads: worn even along their whole length, and cut softly into the slopes beside them.
  const lift = (x, z) => { const u = (x - HILL.x) / step - .5, v = (z - HILL.z) / step - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = i + j * n; return (out[k] * (1 - a) + out[k + 1] * a) * (1 - b) + (out[k + n] * (1 - a) + out[k + n + 1] * a) * b; };
  const beside = (p, y, FAR) => {                       // every point near a path: how far from it (squared), and how high the path is there
    const near = new Map();
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1], [c, d] = p[i], U = c - a, V = d - b, L = U * U + V * V || 1, i0 = Math.max(0, Math.floor((Math.min(a, c) - FAR - HILL.x) / step)), i1 = Math.min(n, Math.ceil((Math.max(a, c) + FAR - HILL.x) / step)), j0 = Math.max(0, Math.floor((Math.min(b, d) - FAR - HILL.z) / step)), j1 = Math.min(m, Math.ceil((Math.max(b, d) + FAR - HILL.z) / step));
      for (let v = j0; v < j1; v++) for (let u = i0; u < i1; u++) { const x = X(u), z = Z(v), t = clamp(((x - a) * U + (z - b) * V) / L, 0, 1), g = (x - a - U * t) ** 2 + (z - b - V * t) ** 2; if (g > FAR * FAR) continue; const id = u + v * n, was = near.get(id); if (!was) near.set(id, [g, y[i - 1] + (y[i] - y[i - 1]) * t]); else if (g < was[0]) { was[0] = g; was[1] = y[i - 1] + (y[i] - y[i - 1]) * t; } }
    }
    return near;
  };
  for (const r of EAST_ROADS) {
    const p = r.path, N = p.length, y = p.map(([x, z]) => lift(x, z)), pin = p.map(([x, z], i) => i < 2 || i > N - 3 || x < 150 || flats.some(f => f[4] > 40 && Math.hypot(x - f[0], z - f[1]) < f[2] + 6)), next = y.slice();
    p.forEach(([x, z], i) => { const g = riverGap(x, z); if (g < 3.5) { y[i] = riverTopHere() + DECK; pin[i] = true; } });
    for (let t = 0; t < 420; t++) { for (let i = 0; i < N; i++) next[i] = pin[i] ? y[i] : (y[i - 1] + y[i] + y[i + 1]) / 3; for (let i = 0; i < N; i++) y[i] = next[i]; }
    r.rise = y;
    const FAR = r.wide + 18; for (const [id, [g, high]] of beside(p, y, FAR)) { const x = X(id % n); if (x < 150) continue; let own = 1; for (const [a, b, q, , fade] of flats) if (fade > 40) own = Math.min(own, smooth(Math.hypot(x - a, Z(Math.floor(id / n)) - b), q - 1, q + 9)); if (own > 0) out[id] += (high - out[id]) * own * (1 - smooth(Math.sqrt(g), r.wide + 1.4, FAR)); }
  }
  // The bed of the river and its banks, last of all.
  for (const [id, [, top]] of beside(EAST_RIVER.path, RIVER_TOPS, 13)) { const g = riverGap(X(id % n), Z(Math.floor(id / n))); if (g > 2.8) continue; const bed = top - RIVER_DEEP; out[id] = bed + (Math.max(out[id], top + .5) - bed) * smooth(g, -2.6, 2.8); }
  return out;
})();
// Narrow paths for walkers: up to the views, and over the footbridges. Drawn like the roads, only thinner.
const EAST_PATHS = [
  ['Larkrise path', [272, -118], [256, -104], [238, -112], [222, -108], [213, -119]], ['Beacon path', [668, -212], [648, -214], [636, -232], [622, -238], [608, -252]],
  ['Harrow path', [756, 112], [782, 122], [800, 146], [812, 150], [825, 166]], ['Cuckoo path', [360, 92], [356, 30], [354, 30]],
  ['Knoll path', [515, 26], [534, 18], [552, 32], [572, 25]], ['Middle path', [660, -192], [682, -168], [694, -140], [708, -138], [721, -129]],
  ['Crag path', [-20, -468], [-26, -444], [-46, -430], [-42, -412], [-52, -399]], ['Old Man path', [170, -434], [176, -462], [192, -486], [186, -512], [199, -538]],
  ['Stile path', [328, -442], [334, -474], [352, -490], [360, -512], [377, -527]], ['Raven path', [722, -450], [738, -466], [734, -486], [755, -505]],
  ['Upper river path', [377, -527], [404, -508], [430, -488], [452, -486], [470, -486], [508, -476], [536, -462], [555, -467]],
  ['Meadow path', [366, 62], [394, 48], [418, 34], [434, 30], [474, 36], [514, 26]]
].map(([name, ...corners]) => ({ name, wide: .62, path: eastCurve(corners) }));
const footGap = pathGap(EAST_PATHS.map(p => p.path));      // metres to the middle of the nearest footpath
