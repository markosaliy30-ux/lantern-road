// ---------- The scaffold in the market square ----------
// A wooden stage east of the street, facing it: a pillory with two places and a guillotine. What happens on it is in 22n-law.js.
// Places are given as [across, out]: across runs to the right as you look at it from the street, out runs toward the street.
const SCAFFOLD = { x: 8.6, z: -36.35, tall: .85, wide: 2.35, deep: 1.3, steps: -.3, hole: 1.17, block: .7, blade: [-1.45, .5], up: 2.02, basket: [-1.45, .86] };
const onStage = (across, out) => [SCAFFOLD.x - out, SCAFFOLD.z + across];
// How high somebody stands here: on the boards, on the steps, or on the ground.
const stageAt = (x, z) => {
  const out = SCAFFOLD.x - x, across = z - SCAFFOLD.z; if (Math.abs(across) > SCAFFOLD.wide || out < -SCAFFOLD.deep) return 0;
  return out <= SCAFFOLD.deep ? SCAFFOLD.tall : Math.abs(across - SCAFFOLD.steps) < .6 ? SCAFFOLD.tall * clamp(1 - (out - SCAFFOLD.deep) / .95, 0, 1) : 0;
};
const scaffold = aside(4242, () => {
  const S = SCAFFOLD, H = S.tall, turn = matrix(V(S.x, 0, S.z), -Math.PI / 2), piles = { wood: [], plain: [] }, grey = 0xd8cfc2;
  const add = (kind, geo, color) => { paint(geo, (x, y) => tint(color, .74 + .26 * smooth(y, 0, .9))); geo = geo.index ? geo.toNonIndexed() : geo; geo.setAttribute('house', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count), 1)); piles[kind].push(geo); };
  const plank = (w, h, d, x, y, z, color = tint(grey, between(1.05, 1.45)), rz = 0, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }); add('wood', g.rotateX(rx).rotateZ(rz).translate(x, y, z), color);
  };
  const iron = (geo, color = 0x2c2a2b) => add('plain', geo, color), rod = (r, h, x, y, z, color, rx = 0, rz = 0) => iron(new THREE.CylinderGeometry(r, r, h, 8).rotateX(rx).rotateZ(rz).translate(x, y, z), color);
  const hole = (r, x, y, z) => { for (const e of [-1, 1]) { iron(new THREE.CircleGeometry(r, 14).rotateY(e > 0 ? 0 : Math.PI).translate(x, y, z + e * .047), 0x0d0907); iron(new THREE.TorusGeometry(r, .011, 4, 14).translate(x, y, z + e * .045), 0x3a3634); } };
  // The stage: posts, a floor of boards, and a skirt of upright boards round it.
  for (const x of [-S.wide + .1, -.9, .9, S.wide - .1]) for (const z of [-S.deep + .1, S.deep - .1]) plank(.16, H, .16, x, H / 2, z);
  for (let i = 0; i < 14; i++) plank(.32, .07, S.deep * 2 + between(.02, .12), -S.wide + .17 + i * .335, H - .035, between(-.03, .03));
  for (const e of [-1, 1]) { for (let i = 0; i < 16; i++) { const x = -S.wide + .15 + i * .293; if (e > 0 && Math.abs(x - S.steps) < .42) continue; plank(.25, H - .1 - between(0, .08), .04, x, H / 2 - .02, e * (S.deep - .02), undefined, between(-.03, .03)); } for (let i = 0; i < 9; i++) plank(.04, H - .1 - between(0, .08), .25, e * (S.wide - .02), H / 2 - .02, -S.deep + .15 + i * .29); }
  for (let i = 0; i < 3; i++) plank(.95, .07, .34, S.steps, H * (1 - (i + 1) / 4) - .02, S.deep + .16 + i * .3); for (const e of [-1, 1]) plank(.07, .16, 1.22, S.steps + e * .45, H * .43, S.deep + .42, undefined, 0, .73);
  // The pillory: two posts and a board with a hole for the head and two for the hands, twice.
  const px = 1.3, pz = .42, py = H + S.hole;
  for (const e of [-1, 1]) { plank(.15, S.hole + .42, .15, px + e * 1.03, H + (S.hole + .42) / 2, pz); iron(new THREE.ConeGeometry(.12, .12, 4).rotateY(Math.PI / 4).translate(px + e * 1.03, py + .48, pz), 0x4a3422); plank(.08, .7, .08, px + e * 1.03, H + .26, pz - .24, undefined, 0, .75); }
  plank(1.94, .19, .08, px, py + .1, pz); plank(1.94, .19, .08, px, py - .1, pz); for (const e of [-1, 1]) { rod(.02, .34, px + e * .9, py, pz + .05); iron(new THREE.BoxGeometry(.13, .12, .05).translate(px + e * .9, py, pz + .06), 0x6b6f75); }
  for (const e of [-1, 1]) { hole(.085, px + e * .47, py, pz); for (const s of [-1, 1]) hole(.045, px + e * .47 + s * .24, py, pz); }
  // The guillotine: two tall grooved posts with braces, a neck board at the foot, a lever, and a basket.
  const [gx, gz] = S.blade, G = 2.95;
  for (const e of [-1, 1]) { plank(.13, G, .15, gx + e * .37, H + G / 2, gz); plank(.03, G - .5, .05, gx + e * .3, H + G / 2 + .1, gz + .02, 0x6a5a4a); plank(.09, 1.25, .09, gx + e * .37, H + .5, gz - .42, undefined, 0, .72); plank(.13, .1, 1.35, gx + e * .37, H + .05, gz - .1); }
  plank(1.02, .15, .2, gx, H + G + .05, gz); plank(.84, .09, .1, gx, H + .06, gz); plank(.62, .26, .07, gx, H + S.block - .13 - .04, gz - .07); plank(.62, .2, .07, gx, H + S.block + .1 - .04, gz - .07); hole(.095, gx, H + S.block, gz - .07);
  iron(new THREE.TorusGeometry(.07, .02, 6, 12).translate(gx, H + G - .02, gz + .02), 0x4a4642); rod(.009, 1.9, gx + .46, H + 2.0, gz - .03, 0xb59a68); rod(.022, .34, gx + .5, H + 1.05, gz - .06, 0x5a3a22, 0, .5);      // the ring at the top, the cord and the lever
  { const [bx, bz] = S.basket; iron(new THREE.CylinderGeometry(.235, .19, .3, 12, 3, true).translate(bx, H + .15, bz), 0x9c7440); iron(new THREE.TorusGeometry(.235, .024, 5, 14).rotateX(Math.PI / 2).translate(bx, H + .3, bz), 0xb58a4a); iron(new THREE.CircleGeometry(.2, 12).rotateX(-Math.PI / 2).translate(bx, H + .06, bz), 0x8a7a50); for (let i = 0; i < 12; i++) { const a = i * .524; plank(.03, .28, .012, bx + Math.sin(a) * .215, H + .15, bz + Math.cos(a) * .215, 0x8a6236); } }
  const meshes = ['wood', 'plain'].map(kind => {
    const m = new THREE.Mesh(mergeGeometries(piles[kind]).applyMatrix4(turn), townMaterials[kind]); m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere; m.userData.range = 130; far.push(m); scene.add(m); return m;
  });
  // The blade under its heavy beam, apart from the rest so that it can fall (no house number: the great weapons look for that, and this one hangs elsewhere). Its lowest corner is at 0.
  const steel = new THREE.Shape([[-.29, .12], [.29, 0], [.29, .36], [-.29, .36]].map(p => new THREE.Vector2(...p))), parts = [paint(new THREE.ExtrudeGeometry(steel, { depth: .024, bevelEnabled: false }).translate(0, 0, -.012), (x, y) => y < .13 - (x + .29) * .2 + .03 ? 0xffffff : 0x8b95a1), paint(new THREE.BoxGeometry(.62, .17, .11).translate(0, .42, 0), 0x4a3220), ...[-.2, 0, .2].map(x => paint(new THREE.SphereGeometry(.022, 6, 4).translate(x, .42, .058), 0x8d959e))].map(g => g.index ? g.toNonIndexed() : g);
  const blade = new THREE.Mesh(mergeGeometries(parts), townMaterials.plain); blade.rotation.y = -Math.PI / 2; { const [x, z] = onStage(gx, gz + .02); blade.position.set(x, H + S.up, z); } blade.castShadow = blade.receiveShadow = true; scene.add(blade);
  // What nobody can walk through. The last number tells steer() (19-npcs.js) to go round the whole of it, not each piece.
  const heart = [S.x, S.z, 1, 1]; solids.push(heart, [S.x, S.z - 1.4, 1, 1], [S.x, S.z + 1.4, 1, 1]); for (const a of [-1.95, -.65, .65, 1.95]) for (const o of [-.9, .9]) solids.push([...onStage(a, o), .42, 1]); solids.push([...onStage(S.steps, 1.75), .35, 1]);
  return { meshes, blade, heart };
});
