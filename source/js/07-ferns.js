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
    const g = new THREE.PlaneGeometry(.85, .34, 6, 1).rotateX(-Math.PI / 2).translate(.425, 0, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, x * .95 - x * x * .85); }   // arching
    g.computeVertexNormals(); g.rotateY(i / 9 * 6.28 + rand() * .4);
    fronds.push(paint(g, new THREE.Color().setScalar(between(.75, 1.1))));
  }
  const list = [];
  for (let i = 0; i < 620; i++) {
    const near = i < 90 ? PONDS[i % 3] : null;
    const [x, z] = spot(.45, near && (() => { const a = rand() * 6.3, r = rim(near, a) + between(.5, 2); return [near.x + Math.cos(a) * r, near.z + Math.sin(a) * r]; }));
    if (!near && rand() > .25 + woods(x, z)) continue;
    list.push(matrix(V(x, 0, z), rand() * 6.3, between(.6, 1.1)));
  }
  scattered(merge(fronds), windy(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide }), .4, .03, true, false, 'plant'), list);
}

