// ---------- Cobblestone street ----------
{
  const grain = canvasTexture(128, g => {
    g.fillStyle = '#d8d5cf'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rand() > .5 ? 'rgba(255,255,255,.35)' : 'rgba(40,35,30,.3)';
      g.fillRect(rand() * 128, rand() * 128, 1 + rand() * 2, 1 + rand() * 2);
    }
  });
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(STREET * 2 + .5, HALF * 2 + 14, 2, 91).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x4a3a2a, map: grain }));
  bed.position.set(0, .006, -7); bed.receiveShadow = true; scene.add(bed);

  // One lumpy, flattened stone, reused with different sizes, turns and colours.
  const shaped = stone => {
    const p = stone.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const lump = 1 + .1 * Math.sin(v.x * 4 + v.z * 3) + .07 * Math.sin(v.z * 7 - v.y * 5);
      const sq = c => Math.sign(c) * Math.pow(Math.abs(c), .65);   // squarer than a ball
      p.setXYZ(i, sq(v.x) * lump, sq(v.y) * .5, sq(v.z) * lump);
    }
    stone.computeVertexNormals(); return stone;
  };
  const stone = shaped(new THREE.IcosahedronGeometry(1, 1));
  const buried = stone.index ? stone.toNonIndexed() : stone;
  const stoneY = Array.from({ length: buried.attributes.position.count }, (_, i) => buried.attributes.position.getY(i));
  for (const name of Object.keys(buried.attributes)) {
    const a = buried.attributes[name], y = buried.attributes.position, kept = [];
    for (let i = 0; i < a.count; i += 3) {
      if (name === 'position' && Math.max(y.getY(i), y.getY(i + 1), y.getY(i + 2)) < -.02) continue;
      if (name !== 'position' && Math.max(...[0, 1, 2].map(k => stoneY[i + k])) < -.02) continue;
      kept.push(...a.array.slice(i * a.itemSize, (i + 3) * a.itemSize));
    }
    stone.setAttribute(name, new THREE.Float32BufferAttribute(kept, a.itemSize));
  }
  stone.setIndex(null);
  const mat = new THREE.MeshLambertMaterial({ map: grain });
  const shades = [0x8d877c, 0x77736b, 0x9a9080, 0x6d675f, 0x857868, 0x93918a];
  const half = g => { const q = g.attributes.position, keep = []; for (let i = 0; i < q.count; i += 3) if (Math.max(q.getY(i), q.getY(i + 1), q.getY(i + 2)) > .05) keep.push(i, i + 1, i + 2); g.setIndex(keep); return g; };   // without its buried underside
  const SEG = 17;
  const pave = seg => {                                // split so unseen stretches are skipped
    const list = [], z0 = -HALF + seg * HALF * 2 / SEG;
    for (let z = z0; z < z0 + HALF * 2 / SEG - .01; z += HALF * 2 / SEG / 27) {
      let x = -STREET + rand() * .1;
      while (x < STREET - .2) {
        const w = between(.24, .42);
        list.push(matrix(V(x + w / 2, .012 + rand() * .012 - Math.abs(x) * .004, z + .18 + between(-.04, .04)),
          between(-.2, .2), V(w * .53, between(.07, .1), between(.17, .2))));
        x += w + .025;
      }
    }
    while (list.length && list[0].elements[14] < ARENA.gate + 1.7) list.shift();     // the court has paving of its own
    const m = instanced(stone, mat, list);
    road.near = stone; road.far ||= half(shaped(new THREE.IcosahedronGeometry(1.06, 0)));
    road.dot ||= new THREE.ConeGeometry(1.35, .5, 4, 1, true).rotateY(Math.PI / 4).translate(0, .25, 0);          // further still, four sides
    road.meshes.push(m);
    list.forEach((_, i) => m.setColorAt(i, new THREE.Color(shades[Math.floor(rand() * shades.length)])));
  }
  for (let seg = 0; seg < SEG; seg++) pave(seg);
  aside(31, () => { pave(-1); pave(-2); });            // on to the gateway
  const kerb = [];
  for (let z = -HALF + .35; z < HALF; z += .66) for (const s of [-1, 1])
    kerb.push(matrix(V(s * (STREET + .17), .03, z), between(-.1, .1), V(.17, between(.16, .24), .32)));
  for (let z = -HALF - .31; z > ARENA.gate + 2; z -= .66) for (const s of [-1, 1]) if (s < 0 || Math.abs(z + 88) > 1.2) kerb.push(matrix(V(s * (STREET + .17), .03, z), Math.sin(z * 9) * .1, V(.17, .2 + Math.sin(z * 7) * .04, .32)));
  scattered(stone, new THREE.MeshLambertMaterial({ map: grain, color: 0x8a847a }), kerb, false, road.far, null, 24);
}

