// ---------- Ferns ----------
{
  const tex = canvasTexture(256, g => {
    g.strokeStyle = '#4c6b23'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 128); g.lineTo(250, 128); g.stroke();
    for (let x = 12; x < 240; x += 13) for (const s of [-1, 1]) {
      const len = 75 * Math.sin((x + 20) / 270 * Math.PI);
      g.fillStyle = x % 2 ? '#4f8430' : '#629a38';
      g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 2, 128 + s * len * .6, x + 24, 128 + s * len);
      g.quadraticCurveTo(x + 20, 128 + s * len * .4, x + 13, 128); g.fill();
    }
  });
  const fronds = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.PlaneGeometry(.85, .34, 4, 1).rotateX(-Math.PI / 2).translate(.425, 0, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, x * .95 - x * x * .85); }   // arching
    g.computeVertexNormals(); g.rotateY(i / 9 * 6.28 + rand() * .4);
    fronds.push(paint(g, new THREE.Color().setScalar(between(.75, 1.1))));
  }
  // Far away each frond bends once instead of three times.
  const plain = fronds.map(f => { const g = f.clone(); g.setIndex([0, 5, 2, 5, 7, 2, 2, 7, 4, 7, 9, 4]); return g; });
  const list = [];
  for (let i = 0; i < 620; i++) {
    const near = i < 90 ? PONDS[i % 3] : null;
    const [x, z] = spot(.45, near && (() => { const a = rand() * 6.3, r = rim(near, a) + between(.5, 2); return [near.x + Math.cos(a) * r, near.z + Math.sin(a) * r]; }));
    if (!near && rand() > .25 + woods(x, z)) continue;
    list.push(matrix(V(x, 0, z), rand() * 6.3, between(.6, 1.1)));
  }
  aside(626, () => { for (let i = 0; i < 3400; i++) { const x = between(NOOK.x0, NOOK.x1), z = between(NOOK.z0, NOOK.z1); if (!oldShire(x, z) && openGround(x, z, .4) && rand() < gloom(x, z) * .75) list.push(matrix(V(x, 0, z), rand() * 6.3, between(.8, 1.5))); } });     // knee-deep bracken in the dark wood
  aside(616, () => { for (let i = 0; i < 700; i++) { const x = between(MERE.x0, MERE.x1), z = between(MERE.z0, MERE.z1), gap = lakeGap(x, z); if (openGround(x, z, .5) && rand() < (gap < 6 ? .5 : .16)) list.push(matrix(V(x, 0, z), rand() * 6.3, between(.6, 1.2))); } });
  forest.fern = [merge(fronds), merge(plain), tex];         // hook: nature
  scattered(merge(fronds), windy(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide }), .4, .03, true, false, 'plant'), list, false, merge(plain));
}

