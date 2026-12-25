// ---------- Skipping what cannot be seen ----------
// Houses near enough to hide something: gathered again when the view has moved 20 m.
const nearWalls = { x: 1e9, z: 0, n: 0, list: [] };
function wallsNear(x, z) { const w = nearWalls; if (Math.abs(w.x - x) > 20 || Math.abs(w.z - z) > 20 || w.n !== blocks.length) { w.x = x; w.z = z; w.n = blocks.length; w.list = blocks.filter(b => Math.hypot((b.x0 + b.x1) / 2 - x, (b.z0 + b.z1) / 2 - z) < 150); } return w.list; }
// Is a thing (at x,z, this wide and tall) completely hidden behind one house?
function hidden(x, z, radius, height) {
  height += rise(x, z);
  const c = camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
  if (d < radius + 1) return false;
  const sx = -dz / d * radius, sz = dx / d * radius;
  const behind = (b, px, pz) => {                      // does the sight line pass through this house?
    let t0 = 0, t1 = 1;
    for (const [from, to, lo, hi] of [[c.x, px, b.x0, b.x1], [c.z, pz, b.z0, b.z1]]) {
      const v = to - from;
      if (Math.abs(v) < 1e-6) { if (from < lo || from > hi) return false; continue; }
      const a = (lo - from) / v, e = (hi - from) / v;
      t0 = Math.max(t0, Math.min(a, e)); t1 = Math.min(t1, Math.max(a, e));
      if (t0 > t1) return false;
    }
    return Math.min(c.y + (height - c.y) * t0, c.y + (height - c.y) * t1) < b.h + rise((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
  };
  return wallsNear(c.x, c.z).some(b => (!indoors || b.house !== indoors) && behind(b, x + sx, z + sz) && behind(b, x - sx, z - sz) && behind(b, x, z));
}

// How far things are drawn right now. It depends on the quality, and on the haze: past the end of that there is nothing to see.
function setReach() {
  const S = SEEN[quality], end = scene.fog.far * 1.04;
  reachOf.set(Math.min(S.small, end) + day.view * 60, Math.min(S.large, end) + day.view * 900);
  grassLook.value.set(QUALITY[quality].blades * thin, S.grass + day.view * 60, Math.min(S.crop, end) + day.view * 900, 0);
}
const rangeOf = m => m.userData.reach ? reachOf[m.userData.reach] : Math.min(m.userData.range, scene.fog.far * (m.isInstancedMesh ? 1.04 : .96)) + day.view * 900;
// Distant patches of grass, flowers and crops draw fewer plants. The shader does the same sum blade by blade (see windy).
function thinGrass(p) {
  setReach(); const g = grassLook.value;
  for (const c of chunks) {
    const m = middle(c), d = Math.max(0, Math.hypot(m.x - p.x, m.z - p.z) - (c.boundingSphere?.radius || 6)), crop = c.userData.crop;
    const whole = c.geometry.userData.whole || c.geometry; if (whole.userData.thin) c.geometry = d > (whole.userData.away || 8) ? whole.userData.thin : whole;
    c.visible = d < (indoors ? 24 : crop ? g.z : g.y); if (!c.visible) continue;
    c.count = Math.ceil(c.userData.total * Math.min(1, g.x * 1.1 * (crop ? 1 - .88 * smooth(d, 14, 52) : 1 - .8 * smooth(d, 8, 30))));
  }
}
