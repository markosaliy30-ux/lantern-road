// ---------- Where everything is: the shape of the free floor, without any pictures ----------
// heading: 0 looks to +z, Math.PI looks north to -z (direction = sin h, cos h).
const GATE = { half: 3.5, high: 9, deep: 4 }, HALL = { half: 15, south: -4, north: -64, bays: 7, pillar: 12.6, thick: 1.15, spring: 10, rise: 13, foot: -54.4 };
HALL.bay = (HALL.south - HALL.north) / HALL.bays;
const PLACE = {
  wake: { x: 0, z: 100, heading: Math.PI }, gate: { x: 0, z: 0 }, book: { x: 0, z: 5 }, retry: { x: 0, z: -1.6, heading: Math.PI },
  seat: { x: 0, y: 1.75, z: -57.9, heading: 0 },       // y = height of the seat itself
  stand: { x: 0, z: -44 }, blade: { x: 7, y: 1.12, z: -34 },      // blade.y = where the grip is
  fire: []                                             // filled by 18-light.js: { x, y, z } of every brazier in the hall
};
// The tunnel's middle line: soft bends through these points.
const BENDS = [[108, 0], [98, 0], [86, 3], [73, -3.8], [60, 3.2], [48, 5], [36, -2.6], [25, -3.4], [14, 0], [4, 0]];
function tunnelX(z) {
  let i = 1; while (i < BENDS.length - 3 && z < BENDS[i + 1][0]) i++;
  const [z1, b] = BENDS[i], [z2, c] = BENDS[i + 1], a = BENDS[i - 1][1], d = BENDS[i + 2][1], t = clamp((z - z1) / (z2 - z1), 0, 1);
  return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}
const tunnelSlope = z => (tunnelX(z + .2) - tunnelX(z - .2)) / .4;
const tunnelHalf = z => 1.95 + .22 * Math.sin(z * .43) + .13 * Math.sin(z * 1.1 + 2);      // free half width, measured across
const anteHalf = z => z > 12 ? 5.4 - 3.2 * smooth(z, 12, 15.5) : z < 2 ? 5.4 - .5 * (1 - z / 2) : 5.4;
const TUNNEL_END = 15.5, WAKE_END = 103;
const heat = { k: 0 };                                 // 0..1, the king's anger: set by the fight, answered by the hall (18-light.js)
const bladeProp = new THREE.Group();                   // the second blade in the dead knight, filled by 17-dead.js; visible = false once it is taken
bladeProp.position.set(PLACE.blade.x, PLACE.blade.y, PLACE.blade.z); scene.add(bladeProp);
const gateOpen = { k: 0, going: false, slam: 0, now(open) { this.going = false; this.slam = 0; this.k = open ? 1 : 0; } };      // slam: 0..1 while it falls shut, then 1..2 while it still trembles; 0: it does not
const GATE_TIME = 6.5;
on('openGate', () => { if (gateOpen.k < 1) gateOpen.going = true; });
const SLAM_TIME = .25;
everyFrame(40, dt => {
  if (gateOpen.slam) { const was = gateOpen.slam; gateOpen.slam = Math.min(2, was + dt / (was < 1 ? SLAM_TIME : .6)); gateOpen.k = Math.max(0, 1 - gateOpen.slam ** 2); if (was < 1 && gateOpen.slam >= 1) { gateOpen.slam = Math.max(1.001, Math.min(gateOpen.slam, 1.1)); emit('gateSlammed'); } if (gateOpen.slam >= 2) gateOpen.slam = 0; return; }
  if (!gateOpen.going) return; gateOpen.k = Math.min(1, gateOpen.k + dt / GATE_TIME);
  if (gateOpen.k === 1) { gateOpen.going = false; emit('gateOpened'); }
});
const roundSolids = [{ x: PLACE.book.x, z: PLACE.book.z, r: .62 }, { x: PLACE.blade.x, z: PLACE.blade.z, r: .3, on: () => bladeProp.visible }];
function keepInside(p, r = .4) {
  if (game.stage === 'town') return keepInTown(p, r);
  for (const s of roundSolids) {
    if (s.on && !s.on()) continue; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r;
    if (d < m) { if (d < 1e-4) p.z += m; else { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } }
  }
  p.z = Math.min(p.z, WAKE_END - r);
  if (p.z > 0) {                                       // tunnel and antechamber
    if (p.z < r + .35 && (gateOpen.k < .8 || Math.abs(p.x) > GATE.half - .4 - r)) p.z = r + .35;
    const z = p.z, inTunnel = z > TUNNEL_END, mid = inTunnel ? tunnelX(z) : tunnelX(z) * smooth(z, 12, TUNNEL_END), s = inTunnel ? tunnelSlope(z) : 0;
    const wide = (inTunnel ? tunnelHalf(z) : z > 12 ? THREE.MathUtils.lerp(tunnelHalf(TUNNEL_END), 5.4, 1 - smooth(z, 12, TUNNEL_END)) : anteHalf(z)) * Math.sqrt(1 + s * s) - r;
    p.x = clamp(p.x, mid - wide, mid + wide);
  } else if (p.z > HALL.south - r && (p.z > HALL.south || Math.abs(p.x) > GATE.half - .4 - r)) {      // in the gateway, or against the hall's south wall
    const wide = GATE.half - .4 - r;
    if (p.z < HALL.south || Math.abs(p.x) > GATE.half + 1) { p.z = Math.min(p.z, HALL.south - r); } else p.x = clamp(p.x, -wide, wide);
    if (gateOpen.k < .8) p.z = Math.min(p.z, -r - .35);
  }
  if (p.z < HALL.south) { p.x = clamp(p.x, -11.35 + r, 11.35 - r); p.z = Math.max(p.z, HALL.foot + r); }
  return p;
}
// Height of the floor: 0 everywhere, except the steps up to the throne.
const STEPS = { n: 6, z: -55, deep: .42, high: .2, half: 4.6 };
const floorAt = (x, z) => z > STEPS.z || Math.abs(x) > STEPS.half + 1.6 ? 0 : Math.min(STEPS.n, Math.floor((STEPS.z - z) / STEPS.deep) + 1) * STEPS.high;
// The pointed arch: 1 at the top (t = 0), 0 where it springs (t = 1).
const pointed = t => { t = Math.min(1, Math.abs(t)); return Math.sqrt(Math.max(0, 5.29 - (t + 1.3) * (t + 1.3))) / Math.sqrt(3.6); };
const vaultAt = (x, z) => {                            // underside of the hall's roof
  const tz = ((((HALL.south - z) / HALL.bay) % 1 + 1) % 1) * 2 - 1, tx = x / HALL.pillar;
  return HALL.spring + HALL.rise * pointed(Math.min(Math.abs(tz), Math.abs(tx)));
};
// Inside rock, wall, pillar or roof? For the camera; keep about .3 away from what this says.
function solidAt(x, y, z) {
  if (game.stage === 'town') return solidInTown(x, y, z);
  if (y < .12) return true;
  if (z > TUNNEL_END) return z > WAKE_END || y > 5.6 || Math.abs(x - tunnelX(z)) > (tunnelHalf(z) - (y > 3.4 ? (y - 3.4) * .5 : 0)) * Math.sqrt(1 + tunnelSlope(z) ** 2);
  if (z > 0) return Math.abs(x) > (z > 12 ? THREE.MathUtils.lerp(2, 5.3, 1 - smooth(z, 12, TUNNEL_END)) : 5.3) || y > (z > 12 ? 5.8 : 9.5) || (z < .3 && gateOpen.k < .8) || (Math.hypot(x, z - PLACE.book.z) < .5 && y < 1.3);
  if (z > HALL.south) return Math.abs(x) > 3.2 || y > 8.8;
  if (z < -63 || y > vaultAt(x, z) - .8 || Math.abs(x) > 14.3) return true;
  if (z < STEPS.z && Math.abs(x) < 5.5 && y < floorAt(x, z) + .1) return true;
  if (z < -57.2 && Math.abs(x) < 3 && y < 7) return true;
  if (Math.abs(x) > 11) { const i = Math.round((HALL.south - z) / HALL.bay); if (Math.hypot(Math.abs(x) - HALL.pillar, z - HALL.south + i * HALL.bay) < HALL.thick + .15) return true; if (y < 1.6) return true; }
  return false;
}
