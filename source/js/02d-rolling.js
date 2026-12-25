// ---------- Gentle English hills ----------
// Long soft swells, with level ground wherever people have built, water lies or a fight needs an even floor.
const LEVEL = [];                                     // [how far away a place is, metres kept level, metres to fade back, height]
{
  const swell = (x, z) => 1.6 * Math.sin(x * .052 + z * .031 + .6) + 1.15 * Math.sin(z * .068 - x * .027 + 2.1) + .6 * Math.sin(x * .089 + z * .047 + 4);
  const box = (x0, z0, x1, z1) => (x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), round = (a, b) => (x, z) => Math.hypot(x - a, z - b);
  LEVEL.push([box(-23, -61, 23, -26), 3, 20, 0], [box(-ARENA.half - 3, ARENA.far - 3, ARENA.half + 3, ARENA.gate + 6), 3, 18, 0], [round(PEAK.x, PEAK.z), PEAK.reach + 3, 28, 0],
    [(x, z) => x < -150 ? lakeGap(x, z) : 99, 5, 34, 0], [box(-158, 3, -110, 37.5), 3, 24, swell(-134, 20) * .5], [round(CAVE.exit.x, CAVE.exit.z), 6, 14, 0], [round(PASS.x, PASS.z), 7, 15, 0], [round(-322, -36), 12, 16, 0]);
  for (const p of PONDS) LEVEL.push([round(p.x, p.z), p.r * 1.24 + 1.5, 16, swell(p.x, p.z) * .5]);
  for (const [i, h] of [...HOMES, ...FARMS].entries()) { const near = h[6] === 'hamlet' ? [0, 55] : h[6] === 'far north' ? [0, -70] : h[6] === 'gate' ? null : [h[0], h[1]]; LEVEL.push([round(h[0], h[1]), h[3] * .82 + 1.2, 13, near ? swell(...near) * (near[1] === -70 ? .3 : .8) : 0]); }
  LEVEL.push([box(GARDEN[0] - GARDEN[2], GARDEN[1] - GARDEN[3], GARDEN[0] + GARDEN[2], GARDEN[1] + GARDEN[3]), 1, 12, swell(31, 30) * .8]);
  BARNS.forEach((b, i) => LEVEL.push([round(b[0], b[1]), 6, 13, swell(FARMS[i][0], FARMS[i][1]) * .8])); LEVEL.push([round(MILL[0], MILL[1]), 5, 14, swell(FARMS[2][0], FARMS[2][1]) * .8]);
  const { n, m, step, h } = HILL, half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = HILL.x + (i + .5) * step, z = HILL.z + (j + .5) * step; const out = Math.max(LAND.x0 - x, x - LAND.x1, LAND.z0 - z, z - LAND.z1, 0); if (out > 34) { h[i + j * n] = eastLand[i + j * n]; continue; } let most = 0, sum = 0, all = 0;
    for (const [far, keep, fade, y] of LEVEL) { const w = 1 - smooth(far(x, z), keep, keep + fade); if (w <= 0) continue; const k = w * w / (1.0001 - w); most = Math.max(most, w); sum += k * y; all += k; }
    const lane = laneGap(x, z), wild = x < -20 ? .55 : .25;             // years of carts have worn the lanes into the ground, deepest in the woods
    const free = swell(x, z) - wild * (1 - smooth(lane, 1.5, 6.5));
    h[i + j * n] = (all ? free + (sum / all - free) * most : free) * (1 - smooth(out, 26, 34)) + eastLand[i + j * n];
  }
  const d = hillMap.image.data, at = (i, j) => h[clamp(i, 0, n - 1) + clamp(j, 0, m - 1) * n];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) d.set([half(at(i, j)), half((at(i + 1, j) - at(i - 1, j)) / step / 2), half((at(i, j + 1) - at(i, j - 1)) / step / 2), 0], (i + j * n) * 4);
  hillMap.needsUpdate = true;
}
