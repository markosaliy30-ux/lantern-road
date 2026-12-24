// ---------- The tailor's finishing touches ----------
// A long skirt is gathered up between the legs while you roll, or it would stand open like a box.
const gatherWay = V(0, 0, 0), gatherLeg = V(0, 0, 0), gatherTurn = new THREE.Quaternion(), DOWNWARD = V(0, -1, 0);
POSES.push(a => {
  const u = a.model?.userData, g = u?.gather; if (!g) return; const k = a.move === 'roll' ? smooth(a.t, 0, .14) * (1 - smooth(a.t, .62, .86)) : 0;
  if (!k) { if (g.scale.y !== 1) { g.scale.setScalar(1); g.quaternion.identity(); } return; }
  gatherWay.set(0, 0, 0); for (const l of u.legs) gatherWay.add(gatherLeg.copy(DOWNWARD).applyQuaternion(l.hip.quaternion)); gatherTurn.setFromUnitVectors(DOWNWARD, gatherWay.normalize());
  g.quaternion.identity().slerp(gatherTurn, k); g.scale.set(1, 1 - .55 * k, 1 - .3 * k);
});
// While you look at your clothes the barber steps out of the picture. Only where he is drawn changes, on this screen.
const stepAside = { k: 0 };
EACH.push(dt => {
  if (!barber?.model) return; const want = seat?.tab && !seat.near && barber.house === SHOP && !barber.dead ? 1 : 0; if (!want && !stepAside.k) return;
  stepAside.k = clamp(stepAside.k + (want ? dt : -dt) * 2.2, 0, 1); const k = smooth(stepAside.k, 0, 1), [ax, az] = toWorld(SHOP, -1.2, -.72), [bx, bz] = toWorld(SHOP, -1.5, .8), x = (bx - ax) * k, z = (bz - az) * k, s = Math.sin(barber.heading), c = Math.cos(barber.heading);
  barber.model.position.set(x * c - z * s, 0, x * s + z * c);
});
