// ---------- Candle lanterns along the street ----------
const lanterns = [];
{
  const wood = [], iron = [], wax = [], posts = [];
  const bx = (w, h, d, x, y, z, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z);
  wood.push(bx(.13, 1.55, .13, 0, .77, 0), bx(.52, .09, .09, .2, 1.5, 0), bx(.4, .06, .06, .13, 1.34, 0, .7), bx(.22, .1, .22, 0, .05, 0));
  const lx = .4;                                      // lantern hangs toward the street
  iron.push(bx(.02, .1, .02, lx, 1.43, 0), bx(.25, .025, .25, lx, 1.06, 0), bx(.27, .025, .27, lx, 1.34, 0),
    new THREE.ConeGeometry(.19, .11, 4).rotateY(Math.PI / 4).translate(lx, 1.41, 0));
  for (const x of [-.11, .11]) for (const z of [-.11, .11]) iron.push(bx(.018, .28, .018, lx + x, 1.2, z));
  wax.push(new THREE.CylinderGeometry(.035, .04, .13, 8).translate(lx, 1.14, 0));
  const flames = [], glowTex = canvasTexture(64, g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,200,110,.9)'); r.addColorStop(.3, 'rgba(255,140,40,.35)'); r.addColorStop(1, 'rgba(255,100,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
  const glow = opacity => ({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity });
  const places = [[-11.5, -30.5], [11.5, -30.5], [-11.5, -51.5], [11.5, -51.5]];
  for (let z = -80; z <= 80; z += 8) if (z < -53 || z > -29) places.push([-(STREET + .65), z], [STREET + .65, z]);
  const old = places.length;                           // then along the lane to Brackenford, and round its market place
  for (let x = -14, i = 0; x > -108; x -= 12, i++) places.push([x, i % 2 ? 20.2 : 23.8]);
  for (const x of [-112.5, -121, -149, -156]) places.push([x, 19.6], [x, 25.2]);
  for (const [i, [x, z]] of places.entries()) {
    const lane = i >= old, s = Math.sign(x), turn = lane ? (z < 22 ? -Math.PI / 2 : Math.PI / 2) : s < 0 ? 0 : Math.PI, at = lane ? V(x, 1.23, z + (z < 22 ? lx : -lx)) : V(x - s * lx, 1.23, z);
    posts.push(matrix(V(x, 0, z), turn));
    solids.push([x, z, .2]);
    lanterns.push({ at, phase: lane ? i * 1.7 : rand() * 9, lane });
    flames.push(matrix(at));
  }
  // Torches and fire bowls at the gateway share the flames and glows, on stands of their own.
  for (const [x, y, z] of [[-3.7, 3.1, -93.6], [3.7, 3.1, -93.6], [-14, 1.5, -104], [14, 1.5, -104], [-14, 1.5, -131], [14, 1.5, -131], [-3.4, 1.5, -134], [3.4, 1.5, -134]]) {
    const at = V(x, y, z); lanterns.push({ at, phase: x + z, big: true }); flames.push(matrix(at)); if (y < 2) solids.push([x, z, .45]);
  }
  const std = color => new THREE.MeshLambertMaterial({ color });
  instanced(merge(wood), std(0x4c3422), posts, true);
  instanced(merge(iron), std(0x2a2827), posts, true);
  instanced(merge(wax), new THREE.MeshLambertMaterial({ color: 0xf2e6c4, emissive: 0x7a5522 }), posts);
  const flame = instanced(new THREE.SphereGeometry(.028, 8, 6).scale(1, 2.1, 1), new THREE.MeshBasicMaterial({ color: 0xffd070 }), flames);
  flame.frustumCulled = false;
  lanterns.flame = flame;
  // Glows around the flames and pools of light below them: one draw each.
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lanterns.map(l => l.at)), new THREE.PointsMaterial({ ...glow(.7), size: 1.05 }));
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(glow(.28)), lanterns.length);
  lanterns.forEach((l, i) => pools.setMatrixAt(i, matrix(V(l.at.x, .075, l.at.z))));
  scene.add(halo, pools); lanterns.halo = halo;
}
// Only the three lanterns nearest the player cast real light, which keeps it fast.
const candleLights = Array.from({ length: 3 }, () => {
  const l = new THREE.PointLight(0xff9a3c, 5, 8, 1.6); l.layers.enableAll(); scene.add(l); return l;
});
function updateLanterns(time, p) {
  const near = [...lanterns].sort((a, b) => a.at.distanceToSquared(p) - b.at.distanceToSquared(p));
  lanterns.forEach((l, i) => {
    l.flicker = 1 + Math.sin(time * 11 + l.phase) * .08 + Math.sin(time * 23 + l.phase * 3) * .06;
    lanterns.flame.setMatrixAt(i, matrix(l.at, 0, l.big ? V(5, 4.6 * l.flicker * l.flicker, 5) : V(1, l.flicker * l.flicker, 1), 0, Math.sin(time * 7 + l.phase) * .1));
  });
  lanterns.flame.instanceMatrix.needsUpdate = true;
  lanterns.halo.material.opacity = .7 * near[0].flicker;
  candleLights.forEach((light, i) => { light.position.copy(near[i].at); light.intensity = (near[i].big ? 9 : 4.5) * near[i].flicker; });
}

