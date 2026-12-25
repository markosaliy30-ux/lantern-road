// Doors: planks, straps and a ring, hung on the left. All of them are one draw. Behind each closed-up
// house is a dark panel, so a door opened by someone far away does not show an empty shell.
const doorGeo = merge([0, 1, 2, 3, 4].map(i => paint(new THREE.BoxGeometry(.19, 1.94, .07).translate(.097 + i * .195, .97, 0), new THREE.Color().setScalar([.95, .82, 1.05, .88, 1][i])))
  .concat([.42, 1.5].flatMap(y => [-1, 1].map(e => paint(new THREE.BoxGeometry(.86, .06, .02).translate(.45, y, e * .042), 0x120f0d))))
  .concat([-1, 1].map(e => paint(new THREE.TorusGeometry(.055, .012, 4, 10).translate(.86, .95, e * .055), 0x120f0d))));
const doors = new THREE.InstancedMesh(doorGeo, new THREE.MeshLambertMaterial({ map: townMaterials.wood.map, vertexColors: true }), HOUSES.length);
const darkDoors = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.04, 2.1).translate(0, 1.1, 0), new THREE.MeshBasicMaterial({ color: 0x0c0806 }), HOUSES.length);
doors.castShadow = doors.receiveShadow = true; doors.frustumCulled = darkDoors.frustumCulled = false; scene.add(doors, darkDoors);
HOUSES.forEach((h, i) => doors.setColorAt(i, tint(h.style.paintwork ?? 0x5a7a6a, 3.9)));
