// ---------- Only what is seen is drawn: exact boxes for the big pieces of the town, and coarser people in the distance ----------
const townBoxes = [], seenM = new THREE.Matrix4(), seenF = new THREE.Frustum();
for (const o of town.children) { if (!o.isMesh || o.castShadow || o.isSkinnedMesh || o.material.isShaderMaterial || !o.layers.isEnabled(0) || o === doorMesh) continue; o.geometry.computeBoundingBox(); if (o.isInstancedMesh) o.computeBoundingBox(); const box = (o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).clone(); box.min.x += TOWN.x; box.max.x += TOWN.x; o.frustumCulled = false; townBoxes.push({ o, box }); }
everyFrame(52, () => { if (!inTown() || !town.visible) return; camera.updateMatrixWorld(); seenF.setFromProjectionMatrix(seenM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (let i = 0; i < townBoxes.length; i++) townBoxes[i].o.visible = seenF.intersectsBox(townBoxes[i].box); });
// The same points with fewer triangles: points that share a small cell and a bone become one.
function coarser(g, cell) {
  const P = g.attributes.position, B = g.attributes.skinIndex, C = g.attributes.color, I = g.index || { count: P.count, getX: i => i }, first = new Map(), to = new Uint32Array(P.count), idx = [];
  for (let i = 0; i < P.count; i++) { const k = [Math.round(P.getX(i) / cell), Math.round(P.getY(i) / cell), Math.round(P.getZ(i) / cell), B ? B.getX(i) : 0, Math.round(C.getX(i) * 3), Math.round(C.getZ(i) * 3)].join(); if (!first.has(k)) first.set(k, i); to[i] = first.get(k); }
  for (let i = 0; i < I.count; i += 3) { const a = to[I.getX(i)], b = to[I.getX(i + 1)], c = to[I.getX(i + 2)]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(idx); n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; return n;
}
// Nobody sleeps in a hat: the same body without it, made when it is first needed. Seeded alike, so the face stays the same.
const bareHead = p => { const l = PEOPLE[p.id][5]; return l.hood || l.straw ? p.bare ||= aside(9000 + p.id, () => { const m = makeTownsman(p.sex, p.age, { ...l, hood: 0, straw: 0, shawl: l.shawl || (l.hood ? tint(l.hood, 1) : 0) }); return m.userData.body.geometry; }) : p.fine; };
{ const m = pack.mesh; m.geometry = coarser(m.geometry, .009); const king1 = town.children.find(o => o.material === statueMat); if (king1) { const fine = king1.geometry, plain = coarser(fine, .06); everyFrame(53, () => { if (!inTown()) return; const g = Math.hypot(camera.position.x - TOWN.x, camera.position.z) > 14 ? plain : fine; if (king1.geometry !== g) king1.geometry = g; }); }
  for (const o of town.children) if (o.isMesh && o.layers.isEnabled(3) && o.geometry.attributes.position.count > 20000) o.geometry = coarser(o.geometry, .13); }
for (const p of folk) { const m = p.u.body; p.fine = m.geometry; p.plain = coarser(m.geometry, .035); }
let folkTurn = 0; everyFrame(44, () => { if (!inTown() || !folk.length) return; for (let k = 0; k < 4; k++) { const p = folk[folkTurn = (folkTurn + 1) % folk.length]; if (!p.plain) continue; const g = p.asleep && p.shown ? bareHead(p) : p.far > (p.u.body.geometry === p.plain ? 12 : 13.5) ? p.plain : p.fine; if (p.u.body.geometry !== g) p.u.body.geometry = g; } });
