// ---------- Skipping what cannot be seen ----------
// Is a thing (at x,z, this wide and tall) completely hidden behind one house?
function hidden(x, z, radius, height) {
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
    return Math.min(c.y + (height - c.y) * t0, c.y + (height - c.y) * t1) < b.h;
  };
  return blocks.some(b => (!indoors || b.house !== indoors) && behind(b, x + sx, z + sz) && behind(b, x - sx, z - sz) && behind(b, x, z));
}

