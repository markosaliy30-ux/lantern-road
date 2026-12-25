// ---------- What people do all day ----------
// Hand positions are measured from the waist, like the sword poses. w fades a pose in.
const both = (u, x, y, z, w) => { reach(u.arms[0], -1, V(-x, y, z), w); reach(u.arms[1], 1, V(x, y, z), w); };
// Hold a long tool in both hands: `low` is the lower grip, `dir` points up the handle.
function wield(a, u, low, dir, w) {
  dir.normalize();
  reach(u.arms[1], 1, low, w); reach(u.arms[0], -1, low.clone().addScaledVector(dir, .36), w);
  grip(u.arms[1], 1, dir, w, .9); grip(u.arms[0], -1, dir, w, .9);
  a.tool.position.copy(low); a.tool.quaternion.setFromUnitVectors(UP, dir);
}
const TASKS = {
  sweep: { tool: 'broom', pose(a, u, t, w) {
    const s = Math.sin(t * 2.7);
    u.torso.rotation.x += .24 * w; u.torso.rotation.y += s * .22 * w; u.head.rotation.x += .2 * w;
    wield(a, u, V(.06 + s * .1, .16, .36), V(-.3 - s * .22, .9, -.3), w);
  } },
  hoe: { tool: 'hoe', pose(a, u, t, w) {
    const s = .5 - .5 * Math.cos(t * 2.6 + Math.sin(t * 2.6) * .7);
    u.torso.rotation.x += (.5 - s * .4) * w; u.head.rotation.x += .1 * w;
    wield(a, u, V(.04, .06 + s * .32, .42), V(-.18, .75 - s * .5, -.62 - s * .3), w);
  } },
  well: { pose(a, u, t, w) {
    const s = t * 3.1;
    u.torso.rotation.x += (.2 + Math.cos(s) * .06) * w;
    reach(u.arms[0], -1, V(-.16, .24 + Math.sin(s) * .13, .42 + Math.cos(s) * .1), w); reach(u.arms[1], 1, V(.12, .24 + Math.sin(s) * .13, .42 + Math.cos(s) * .1), w);
    grip(u.arms[0], -1, null, w); grip(u.arms[1], 1, null, w);
  } },
  sell: { pose(a, u, t, w) {
    const k = t % 9, call = smooth(k, 4, 4.6) * (1 - smooth(k, 6.6, 7.2)) * w;
    u.torso.rotation.x += (.2 - call * .18) * w; u.head.rotation.y += Math.sin(t * .6) * .4 * w;
    both(u, .27, .0, .36, w * (1 - call * .99)); if (call) reach(u.arms[1], 1, V(.27, 0, .36), w);
    reach(u.arms[0], -1, V(-.42 + Math.sin(t * 8) * .09, .74, .22), call); grip(u.arms[0], -1, null, -.15 * call);
  } },
  browse: { pose(a, u, t, w) {
    const k = t % 7, take = smooth(k, 3.4, 4) * (1 - smooth(k, 5.6, 6.2)) * w;
    u.torso.rotation.x += (.12 + take * .16) * w; u.head.rotation.set(.32 * w, Math.sin(t * .8) * .22 * w, .08 * w);
    reach(u.arms[1], 1, V(-.06, .14, .2), w * .9);
    reach(u.arms[0], -1, V(-.03, .5, .19).lerp(V(-.12, .06, .52), take), w); grip(u.arms[0], -1, null, .4 * w);
  } },
  chat: { pose(a, u, t, w) {
    const turnOf = smooth(Math.sin(t * .75 + a.voice), -.1, .35) * w;      // they take turns talking
    u.head.rotation.x += (Math.sin(t * 5) * .06 * turnOf + Math.max(0, Math.sin(t * 2.2)) * .07 * (1 - turnOf)) * w;
    u.torso.rotation.y += Math.sin(t * 1.1) * .06 * w; u.hips.position.x += Math.sin(t * .6) * .02;
    reach(u.arms[0], -1, V(-.24 + Math.sin(t * 2.3) * .09, .2 + Math.sin(t * 3.7) * .07, .36), turnOf);
    reach(u.arms[1], 1, V(.26 + Math.sin(t * 1.9 + 1) * .06, .12 + Math.sin(t * 2.9) * .05, .33), turnOf * .8); grip(u.arms[0], -1, null, -.1 * turnOf);
  } },
  feed: { pose(a, u, t, w) {
    const k = t % 2.8; if (k > 1.35) { crumbs.x = PONDS[0].x + 3.1 + Math.sin(t) * .3; crumbs.z = PONDS[0].z + .5; crumbs.until = wind.value + 3; }
    const back = smooth(k, .6, 1.1) * (1 - smooth(k, 1.15, 1.4)), out = smooth(k, 1.15, 1.4) * (1 - smooth(k, 1.7, 2.4));
    u.torso.rotation.x += (.12 + out * .12) * w; u.torso.rotation.y += (-back * .25 + out * .3) * w; u.head.rotation.x += .15 * w;
    reach(u.arms[1], 1, V(.1, .03, .22), w);
    reach(u.arms[0], -1, V(0, .06, .24).lerp(V(-.36, -.12, -.02), back).lerp(V(-.22, .28, .56), out), w); grip(u.arms[0], -1, null, (.7 - out) * w);
  } },
  sit: { free: true, pose(a, u, t, w, feet) {
    u.hips.position.y += (.6 - u.hips.position.y) * w; u.hips.position.z -= .06 * w;
    feet.forEach((f, i) => { const side = i ? 1 : -1; f[0] += (side * .13 - f[0]) * w; f[1] = ANKLE; f[2] += ((i ? .4 : .34) - f[2]) * w; f[3] = 0; });
    u.torso.rotation.x += (.1 + Math.sin(t * .5) * .05) * w; u.head.rotation.y += Math.sin(t * .37) * .5 * w;
    both(u, .14, .03, .28, w); grip(u.arms[0], -1, null, .25); grip(u.arms[1], 1, null, .25);
  } },
  look: { pose(a, u, t, w) {                           // a guard taking stock, thumbs in the belt
    u.head.rotation.y += Math.sin(t * .55) * .75 * w; u.torso.rotation.y += Math.sin(t * .55) * .12 * w;
    both(u, .16, .05, .16, w); grip(u.arms[0], -1, null, .5); grip(u.arms[1], 1, null, .5);
  } },
  chop: { tool: 'axe', pose(a, u, t, w) {              // split a log, then set up the next
    const k = t % 2.6, up = smooth(k, .2, 1.1) * (1 - smooth(k, 1.25, 1.45));
    u.torso.rotation.x += (.34 - up * .5) * w; u.head.rotation.x += .12 * w;
    wield(a, u, V(-.02, .02 + up * .52, .4 - up * .14), V(0, -.42 + up * 1.2, .9 - up * 1.5), w);
  } },
  pick: { pose(a, u, t, w) {                           // stoop to gather, then look the find over
    const k = t % 4, down = smooth(k, .3, 1.1) * (1 - smooth(k, 1.9, 2.7));
    u.hips.position.y -= .2 * down * w; u.torso.rotation.x += (.1 + down * .85) * w; u.head.rotation.x += (.25 - down * .2) * w;
    reach(u.arms[0], -1, V(-.08, .24, .3).lerp(V(-.12, -.3, .5), down), w); grip(u.arms[0], -1, null, (.8 - down * .4) * w);
    reach(u.arms[1], 1, V(.2, .08, .22), w);
  } },
  pass: { pose() {} },                                 // a corner on the way: no stopping
  inside: { free: true, pose(a, u, t, w) {             // seen only if the player calls: stirring the pot
    if (a.barber) {                                    // or snipping
      const cut = seat?.near && !seat.throne || friends.some(f => f.task), s = Math.sin(t * 13) * (Math.sin(t * 1.3) > -.2 ? 1 : 0); if (!cut) { u.torso.rotation.x += .05 * w; both(u, .07, .12, .24, w); return; }
      u.torso.rotation.x += .14 * w; u.head.rotation.x += .22 * w; reach(u.arms[0], -1, V(-.02 + Math.sin(t * .8) * .06, .36 + Math.sin(t * .5) * .05, .5), w); reach(u.arms[1], 1, V(.13 + Math.sin(t * .8) * .05, .38, .47), w); grip(u.arms[0], -1, null, (.55 + s * .25) * w); grip(u.arms[1], 1, null, .5 * w); return;
    }
    u.torso.rotation.x += .2 * w; u.head.rotation.x += .15 * w;
    reach(u.arms[0], -1, V(-.08 + Math.cos(t * 2.4) * .07, .1, .46 + Math.sin(t * 2.4) * .06), w); grip(u.arms[0], -1, null, w); reach(u.arms[1], 1, V(.2, .02, .16), w);
  } }
};
const CARRY = {
  bucket(u) { const arm = u.arms[1]; arm.shoulder.rotation.set(arm.shoulder.rotation.x * .2, 0, .16); arm.elbow.rotation.x = -.06; grip(arm, 1, null, 1); u.torso.rotation.z += .06; },
  basket(u) { reach(u.arms[1], 1, V(.2, .1, .3), 1); grip(u.arms[1], 1, null, .8); }
};
const stick2 = (r, len, y) => new THREE.CylinderGeometry(r, r, len, 6).translate(0, y, 0);
const TOOLS = {
  broom: () => prop([dress(stick2(.013, 1.65, -.28), 0x8a6238), dress(new THREE.CylinderGeometry(.03, .1, .3, 9).translate(0, -1.18, 0), 0xb08c46, ['hair', 3, 3]), dress(new THREE.CylinderGeometry(.036, .036, .03, 9).translate(0, -1.03, 0), 0x5a2f22)]),
  hoe: () => prop([dress(stick2(.014, 1.6, -.2), 0x8a6238), dress(box(.15, .012, .12).rotateX(.35).translate(0, -1.0, .06), 0x7d848d)]),
  axe: () => prop([dress(stick2(.015, .82, .2), 0x8a6238), dress(box(.022, .1, .15).translate(0, .56, .06), 0x7d848d), dress(box(.03, .09, .05).translate(0, .56, -.02), 0x5c6168)]),
  bucket: () => prop([dress(new THREE.CylinderGeometry(.12, .095, .22, 10, 1, true).translate(0, -.34, 0), 0x7a5532, ['quilt', 3, 1]), dress(new THREE.CylinderGeometry(.11, .11, .01, 10).translate(0, -.26, 0), 0x4d7480),
    dress(new THREE.TorusGeometry(.115, .007, 4, 12, Math.PI).translate(0, -.23, 0), 0x4a4d52), dress(new THREE.CylinderGeometry(.123, .118, .02, 10, 1, true).translate(0, -.27, 0), 0x4a4d52)]),
  basket: () => prop([dress(new THREE.SphereGeometry(.14, 12, 6, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(1.1, .85, .8), 0xb58a4a, ['straw', 8, 4]), dress(new THREE.TorusGeometry(.14, .01, 4, 14, Math.PI).scale(1, 1.05, 1), 0x9a7238),
    ...[[-.05, 0xb8452f], [.03, 0xd9a441], [.08, 0x9fae4a]].map(([x, c], i) => dress(new THREE.IcosahedronGeometry(.045, 1).translate(x, .01, i % 2 * .05 - .02), c))])
};

// ---------- The people ----------
// A stop on someone's round: [task, x, z, facing, seconds, what they carry on the way].
const N = Math.PI, SOUTH = 0, EAST = Math.PI / 2, WEST = -Math.PI / 2;
function addNpc(look, x, z, stops) {
  const model = makeCharacter({ ...look, npc: true });
  const n = makeActor(model, { look, x, z, stops, stop: 0, armed: !!look.armed, vx: 0, vz: 0, wait: 0, quiet: 0, talk: 0, stare: 0, max: 70, hp: 70, cool: 1, scared: 0, calm: 0,
    stun: 0, plan: 'circle', side: rand() < .5 ? -1 : 1, brave: between(.3, .75), voice: 0, gaze: 0, taskFor: 0, stuck: 0, task: null, carry: null });
  n.pace = between(.95, 1.25); n.tools = {}; n.vox = (look.style === 'woman' ? 'f' : 'm') + (look.beard === 2 ? 1 : 1 + npcs.length % 3);
  for (const s of stops) for (const [name, parent] of [[TASKS[s[0]].tool, model.userData.torso], [s[5], s[5] === 'bucket' ? model.userData.arms[1].wrist : model.userData.torso]])
    if (name && !n.tools[name]) { parent.add(n.tools[name] = TOOLS[name]()); if (name === 'basket') n.tools[name].position.set(.21, -.05, .25); }
  n.group.add(model); scene.add(n.group); npcs.push(n);
  return n;
}
const GUARDS = [
  { skin: 0xd8a27e, hair: 0x5b3a22, coat: 0x9a8f7c, accent: 0x2f4a7a, accent2: 0xb9b2a0 },
  { skin: 0x8a5a3c, hair: 0x1d1512, beard: 1, coat: 0x8c7850, accent: 0x3d5c3a, accent2: 0xc2b487 },
  { skin: 0xc99070, hair: 0x8a8580, beard: 2, age: 1, coat: 0x7c6a5c, accent: 0x55306a, accent2: 0xb8a884 },
  { skin: 0xdba884, hair: 0xa86a32, coat: 0xa59a86, accent: 0x8a2a20, accent2: 0xcdb98a }
].map(l => ({ style: 'guard', armed: true, ...l }));
addNpc(GUARDS[0], 1.3, -9, [['look', 1.5, 44, N, 5], ['look', 1.4, -28, SOUTH, 6]]);
addNpc(GUARDS[1], -1.2, 19, [['look', -1.5, -20, N, 5], ['look', -1.3, 52, SOUTH, 5]]);
addNpc(GUARDS[2], 1.4, 30, [['look', 1.8, -31, N, 7], ['chat', 1.6, 6, WEST, 9], ['look', 1.4, 36, SOUTH, 5]]);
addNpc(GUARDS[3], 5, -36, [['look', 3.6, -33, SOUTH, 8], ['look', -10, -39, EAST, 6], ['look', 3.4, -51, SOUTH, 7], ['chat', 10.4, -40, N, 9]]);

const door = { w1: [-13.3, -33], w2: [-13.3, -41], w3: [-13.3, -49], e1: [13.4, -33], e2: [13.4, -41], e3: [13.4, -49] };
const home = (d, t = 8) => ['inside', ...door[d], d[0] === 'w' ? WEST : EAST, t];
// Two stallholders, who mind their stalls and tidy up.
addNpc({ style: 'woman', skin: 0xd9a07c, hair: 0x6b3f22, coat: 0x6a4d7a, accent: 0xb8a070, apron: 0xd8ccb0, kerchief: 0xc9b487 }, -9.1, -35, [['sell', -9.05, -35, EAST, 40]]);
addNpc({ style: 'man', skin: 0xc48a64, hair: 0x4a3020, beard: 2, coat: 0x4f6b3a, accent: 0x7a2f2a, hose: 0x4c4238, apron: 0xb5a27c, hat: 'cap', rolled: true, scale: 1.02 }, 9.6, -48, [['sell', 9.55, -48, WEST, 40]]);
// Water carrier: well, home, market.
addNpc({ style: 'woman', skin: 0xb87c56, hair: 0x2a1a14, bun: true, coat: 0x3f6b74, accent: 0xb8a070, apron: 0xe0d6bc, scale: .97 }, 6, -38.5, [['well', 6, -39.35, N, 11], ['inside', ...door.w2, WEST, 7, 'bucket'], ['browse', -6.75, -35.2, WEST, 9, 'basket'], home('w2', 6)]);
// Sweeps the step, then rests on the bench.
addNpc({ style: 'man', skin: 0xd6a283, hair: 0xb9b4aa, beard: 2, age: 1, coat: 0x7a6a4c, accent: 0x5b4632, hose: 0x5f5648, scale: .97 }, 12.4, -34.5, [['sweep', 12.7, -35.2, SOUTH, 14], ['sweep', 12.6, -31.9, WEST, 10], ['sit', 4.4, -48.42, SOUTH, 18], home('e1', 7)]);
// Friends who meet, chat and go to market.
addNpc({ style: 'woman', skin: 0xe0b08e, hair: 0xb0662e, coat: 0x9a4a42, accent: 0xc9a23c, kerchief: 0xe0d5bd }, -5, -40, [['chat', -5.5, -41, EAST, 16], ['browse', -6.75, -46.3, WEST, 9, 'basket'], home('w3'), ['chat', -5.5, -41, EAST, 12]]).voice = 0;
addNpc({ style: 'man', skin: 0x9a6846, hair: 0x201612, beard: 1, coat: 0x8a5a2e, accent: 0x3a5a6a, hose: 0x3f4a52, hat: 'cap' }, -3.6, -41, [['chat', -4.4, -41, WEST, 18], ['browse', 7.3, -48.2, EAST, 9], ['sit', -4.1, -31.92, SOUTH, 14], home('w3', 5)]).voice = Math.PI;
// Feeds the ducks, then walks back to town.
addNpc({ style: 'woman', skin: 0xd8a582, hair: 0xd0a050, coat: 0x5b7a4a, accent: 0xd8ccb0, apron: 0xcfc3a2 }, -6.2, -6.5, [['feed', -6.1, -6.6, WEST, 26, 'basket'], ['browse', -6.75, -34.6, WEST, 8, 'basket'], ['chat', -5, -39.9, SOUTH, 9, 'basket']]);
// Tends a patch by the road, and a traveller passing through.
addNpc({ style: 'man', skin: 0xb97f58, hair: 0x3a261a, beard: 1, coat: 0xc0a878, accent: 0x7a2f2a, hose: 0x5a4a34, hat: 'straw', rolled: true }, 5, -3, [['hoe', 5.2, -3.2, EAST, 16], ['hoe', 5.1, -5.4, EAST, 14], ['hoe', 6.4, -4.4, N, 12]]);
addNpc({ style: 'man', skin: 0xcf9b78, hair: 0x5a3a24, coat: 0x51607a, accent: 0xb08a4a, hose: 0x4a3a30, hat: 'cap', scale: 1.04 }, -1.4, -2, [['look', -1.5, 50, SOUTH, 3, 'basket'], ['browse', -6.75, -45.6, WEST, 8, 'basket'], home('w1', 6)]);
// ----- Beyond the town -----
// The hamlet to the south: a sweeper, an elder on the bench, neighbours, and a guard on the road.
const inn = (x, z, t = 7, carry) => ['inside', x, z, x < 0 ? WEST : EAST, t, carry];
addNpc({ style: 'woman', skin: 0xcf9a74, hair: 0x5a3524, bun: true, coat: 0x7a5a3c, accent: 0x9a4a42, apron: 0xd8ccb0 }, -6, 50.6, [['sweep', -5.9, 50.6, WEST, 15], ['sweep', -5.7, 48.6, WEST, 12], inn(-6.8, 48, 8), ['chat', -3.9, 60.4, EAST, 13]]);
addNpc({ style: 'man', skin: 0xdcb090, hair: 0xd8d4cc, beard: 2, age: 1, coat: 0x6b6f5a, accent: 0x4a3a2c, hose: 0x54483a, hat: 'cap', scale: .95 }, -4, 53.4, [['sit', -4.52, 53.4, EAST, 45], ['look', -3.4, 56.5, EAST, 6]]);
addNpc({ style: 'man', skin: 0xa8714c, hair: 0x2a1c14, beard: 1, coat: 0x39566b, accent: 0xb08a4a, hose: 0x4a4038, apron: 0x8a6a48, rolled: true }, -2.8, 60.4, [['chat', -2.8, 60.4, WEST, 20], inn(-7, 59, 9), ['sit', 4.52, 57, WEST, 14]]).voice = Math.PI;
addNpc({ style: 'woman', skin: 0xe3b795, hair: 0xc07a3a, coat: 0x4d6a8a, accent: 0xd8c08a, kerchief: 0xb8543e }, 5, 64, [inn(7, 62, 9), ['pick', 5.6, 70, EAST, 14, 'basket'], ['pick', 4.6, 73, EAST, 12, 'basket'], ['chat', 3.6, 60, WEST, 8, 'basket']]);
addNpc({ ...GUARDS[1], skin: 0xc58f6a, hair: 0x6a4428, accent: 0x7a3a20 }, 1.4, 66, [['look', 1.6, 74, SOUTH, 6], ['look', -1.6, 46, N, 7], ['chat', -3.2, 54.6, WEST, 9]]);
// The farm: one tends the vegetables, the other gathers them and takes them to market by the footpath.
addNpc({ style: 'man', skin: 0xb5774f, hair: 0x3f2a1c, beard: 2, coat: 0xa8a070, accent: 0x5a3a24, hose: 0x5c4c38, hat: 'straw', rolled: true }, 24.2, 36, [['hoe', 24.3, 36.2, EAST, 18], ['hoe', 22.6, 38.3, SOUTH, 16], ['pass', 24.2, 34], ['pass', 25.5, 31.2], ['inside', 28.1, 30, EAST, 10], ['pass', 25.5, 31.2], ['pass', 24.2, 34]]);
addNpc({ style: 'woman', skin: 0xd8a683, hair: 0x3a241a, coat: 0x8a4a5a, accent: 0xc9b48a, apron: 0xe0d6bc, kerchief: 0xd8c48a }, 25.4, 37, [['pick', 25.6, 37.4, SOUTH, 14, 'basket'], ['pass', 24.2, 34, 0, 0, 'basket'], ['pass', 20, 28, 0, 0, 'basket'], ['pass', 11, 28, 0, 0, 'basket'], ['pass', 2, 28, 0, 0, 'basket'], ['browse', -6.75, -45.2, WEST, 10, 'basket'], ['pass', 1.6, 28], ['pass', 11, 28], ['pass', 20, 28], ['pass', 24.2, 34]]);
// The woods: a woodcutter at the block, and someone gathering along the path.
addNpc({ style: 'man', skin: 0xc08a66, hair: 0x7a3f1e, beard: 2, coat: 0x7a3a2c, accent: 0x3a3026, hose: 0x4c4436, rolled: true, scale: 1.06 }, -29.4, -16, [['chop', -29.4, -15.25, SOUTH, 26], ['look', -33.6, -14.8, SOUTH, 6], ['inside', -31, -18, WEST, 9]]);
addNpc({ style: 'woman', skin: 0xa06c48, hair: 0x1e1410, bun: true, coat: 0x44603a, accent: 0x8a6a3a, kerchief: 0x9a8a5a }, -18, -18, [['pick', -20, -17, N, 12, 'basket'], ['pick', -14, -18.8, SOUTH, 12, 'basket'], ['pass', -8, -18.2, 0, 0, 'basket'], ['pass', -1.8, -18, 0, 0, 'basket'], ['browse', -6.75, -35.6, WEST, 9, 'basket'], ['pass', -1.8, -18], ['pass', -8, -18.2]]);
// The far north road: a watchman, a couple at their doors, and a pedlar who walks the whole street.
addNpc({ ...GUARDS[0], skin: 0x9a6a48, hair: 0x2a1c16, beard: 1, accent: 0x6a5a20 }, 1.4, -62, [['look', 1.6, -76, N, 7], ['look', -1.5, -57, SOUTH, 6]]);
addNpc({ style: 'woman', skin: 0xdeae8a, hair: 0x8a8078, age: 1, bun: true, coat: 0x5a4a66, accent: 0xb8a070, apron: 0xcfc3a2, scale: .96 }, -5.6, -69, [['sweep', -5.8, -69, WEST, 14], inn(-6.8, -71, 8), ['chat', -3.6, -66.4, EAST, 12]]);
addNpc({ style: 'man', skin: 0xb07e58, hair: 0x4a2e1c, beard: 1, coat: 0x5a6a4a, accent: 0x8a3a2a, hose: 0x4a4034, hat: 'cap' }, -2.5, -66.4, [['chat', -2.5, -66.4, WEST, 16], inn(6.8, -70, 9), ['pick', 5.6, -64.6, EAST, 10, 'basket']]).voice = Math.PI;
addNpc({ style: 'man', skin: 0xd2a07a, hair: 0x6a5a4a, beard: 2, coat: 0x8a6a34, accent: 0x40566a, hose: 0x54402e, hat: 'straw', scale: 1.03 }, 1.2, 34, [['look', 1.5, 76, SOUTH, 4, 'basket'], ['chat', 1.4, 20, WEST, 7, 'basket'], ['browse', 7.3, -47.6, EAST, 9, 'basket'], ['look', 1.5, -77, N, 4, 'basket']]);
// The farmland to the east: reapers in the wheat, a couple at the cabbages, the miller and a shepherd.
addNpc({ style: 'man', skin: 0xc48a60, hair: 0x5a3a22, beard: 1, coat: 0xb89a68, accent: 0x7a3a2a, hose: 0x5a4a38, hat: 'straw', rolled: true }, 110, 10, [['hoe', 109.4, 12, WEST, 20], ['look', 111.6, 6, SOUTH, 6], ['hoe', 109.4, 5, WEST, 18]]);
addNpc({ style: 'woman', skin: 0xdba47e, hair: 0x7a4a2a, coat: 0x6a7a4a, accent: 0xc9a23c, apron: 0xe0d6bc, kerchief: 0xd8c8a0 }, 110, 50, [['pick', 109.6, 48, WEST, 16, 'basket'], ['pick', 109.6, 53, WEST, 14, 'basket'], ['chat', 111, 50, SOUTH, 9, 'basket']]);
addNpc({ style: 'man', skin: 0xe0b48e, hair: 0xb8b0a4, beard: 2, coat: 0xd8ceb8, accent: 0x7a6a4a, hose: 0x6a5c48, apron: 0xf0e8d8, hat: 'cap' }, 118, 53, [['look', 118.4, 51, WEST, 9], ['inside', 118.5, 55.5, EAST, 11], ['sweep', 117.6, 53, WEST, 14]]);
addNpc({ style: 'man', skin: 0x9a6a4a, hair: 0x2a1c14, beard: 1, coat: 0x5a6a58, accent: 0x8a6a3a, hose: 0x4a4034, hat: 'straw' }, 113.6, -64, [['look', 114.2, -64, EAST, 18], ['look', 114.2, -58, EAST, 14]]);
addNpc({ style: 'woman', skin: 0xb8805a, hair: 0x2e1e16, bun: true, coat: 0x8a5a4a, accent: 0xb8a070, apron: 0xd8ccb0 }, 106, -68, [['sweep', 105.6, -67, WEST, 14], ['inside', 103.7, -69, WEST, 10], ['pick', 105.4, -72.6, SOUTH, 12, 'basket']]);
// Brackenford: two guards, two stallholders, a priest, an innkeeper and their neighbours.
addNpc({ ...GUARDS[2], skin: 0xd8a27e, hair: 0x4a3222, beard: 1, age: 0, accent: 0x2f5a4a }, -114, 22, [['look', -113, 21, EAST, 7], ['look', -128, 21.6, SOUTH, 6], ['look', -154, 22.6, WEST, 7]]);
addNpc({ ...GUARDS[3], skin: 0x7a5238, hair: 0x1a1210, accent: 0x5a3a6a }, -138, 20, [['chat', -137.2, 20.6, EAST, 12], ['look', -146, 21, SOUTH, 7], ['look', -120, 23, EAST, 6]]);
addNpc({ style: 'woman', skin: 0xc88e66, hair: 0x4a2a1a, coat: 0x3f5a7a, accent: 0xc9a23c, apron: 0xe0d6bc, kerchief: 0xc8d0b0 }, -123, 27.4, [['sell', -123, 27.45, N, 40]]);
addNpc({ style: 'man', skin: 0xdcae8a, hair: 0xa86a3a, beard: 2, coat: 0x8a6a4a, accent: 0x3a4a5a, hose: 0x4a4034, apron: 0xd8ccb0, hat: 'cap', scale: 1.03 }, -140, 27.2, [['sell', -140, 27.25, N, 40]]);
addNpc({ style: 'man', skin: 0xe0b896, hair: 0xc8c4bc, age: 1, coat: 0x2e2a2c, accent: 0x6a5a3a, hose: 0x2a2624, nose: 1.1 }, -134, 16.4, [['look', -134, 16.2, SOUTH, 14], ['chat', -136.2, 20.6, WEST, 13], ['sweep', -132.4, 15.6, N, 12]]).holy = true;
addNpc({ style: 'man', skin: 0xb87c58, hair: 0x2c1c14, beard: 1, coat: 0x7a2f2a, accent: 0xc9a23c, hose: 0x3f3a34, apron: 0xe0d6bc, rolled: true }, -136, 29.2, [['sweep', -134.6, 29.4, N, 13], ['inside', -136, 30.7, SOUTH, 14], ['chat', -129, 21, EAST, 9]]);
addNpc({ style: 'woman', skin: 0xe2b594, hair: 0xd0924a, bun: true, coat: 0x5a7a5a, accent: 0xb8543e, apron: 0xd8ccb0 }, -128, 20, [['chat', -128, 21, WEST, 14], ['browse', -123, 25.2, SOUTH, 9, 'basket'], ['inside', -124.5, 13.3, N, 8], ['pick', -121, 40.4, SOUTH, 12, 'basket'], ['pass', -121.4, 30, 0, 0, 'basket']]);
addNpc({ style: 'man', skin: 0xa8744e, hair: 0x5a4030, beard: 2, age: 1, coat: 0x5a5a6a, accent: 0x8a6a3a, hose: 0x4a4238, hat: 'straw', scale: .98 }, -140.5, 18.2, [['sit', -140.5, 17.98, SOUTH, 40], ['browse', -140, 25, SOUTH, 9], ['look', -148, 20, SOUTH, 6]]);
addNpc({ style: 'woman', skin: 0x8a5a3e, hair: 0x1a1210, coat: 0x9a5a3a, accent: 0xd8c08a, kerchief: 0xe0d5bd }, -146, 29, [['sweep', -145.4, 29.6, N, 12], ['browse', -140.4, 25, SOUTH, 9, 'basket'], ['inside', -146, 30.8, SOUTH, 9]]);
// The barber-surgeon, always at his chair.
addNpc({ style: 'man', skin: 0xd0a07c, hair: 0x2c2420, beard: 1, age: 1, coat: 0x6a2a2a, accent: 0xb8b0a0, hose: 0x3a3440, apron: 0xf0e8d8, hat: 'cap', rolled: true }, 13.2, -49, [['inside', ...door.e3, EAST, 1e9]]).barber = true;
npcs.forEach(n => n.group.position.set(n.x, 0, n.z));

const angleGap = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function leaveTask(n) {
  if (n.task) { if (n.task.name === 'weep') n.weeping = false; if (n.tool) n.tool.visible = false; n.task = n.tool = null; }
  if (n.visit) { n.visit = null; n.inside = false; }
  if (n.carry) { n.tools[n.carry].visible = false; n.carry = null; }
}
// Others nearby notice a blow: guards come to help, everyone else gets clear.
function alarm(victim) {
  let helpers = npcs.filter(n => n.angry).length;
  for (const n of npcs.filter(n => n !== victim && !n.boss && !n.bandit && !(n.down > 0) && !n.inside).sort((a, b) => Math.hypot(a.x - victim.x, a.z - victim.z) - Math.hypot(b.x - victim.x, b.z - victim.z))) {
    const d = Math.hypot(n.x - victim.x, n.z - victim.z);
    if (n.armed && d < 11 && !n.angry && helpers < 3) { n.angry = true; n.calm = 0; n.cool = between(1, 2.2); leaveTask(n); helpers++; }
    if (!n.armed && d < 9 && n.scared <= 0) { n.scared = between(4, 6.5); leaveTask(n); }
  }
}
// Walk toward a point, bending around posts, trees, stalls and people.
function steer(n, x, z, speed) {
  let vx = x - n.x, vz = z - n.z;
  const gap = Math.hypot(vx, vz) || 1; vx /= gap; vz /= gap;
  const fx = vx, fz = vz;                              // the way they want to go
  const around = (ox, oz, r) => {
    const dx = ox - n.x, dz = oz - n.z, d = Math.hypot(dx, dz), ahead = dx * fx + dz * fz;
    if (d < .01 || d > r + 1.3 || ahead < 0 || gap < d) return;
    const side = dx * fz - dz * fx >= 0 ? 1 : -1, k = (1 - (d - r) / 1.3) * 1.3 * Math.max(0, ahead / d);
    vx += fz * side * -k; vz += -fx * side * -k;
  };
  for (const [ox, oz, r, whole] of solidsNear(n.x, n.z)) if (!whole) around(ox, oz, r + .25);
  if (Math.abs(n.x - SCAFFOLD.x) < 5 && Math.abs(n.z - SCAFFOLD.z) < 5 && stageStands()) around(SCAFFOLD.x, SCAFFOLD.z, 2.75);      // hook: law (round all of it at once)
  for (const o of awake) if (o !== n && !o.inside && !o.dead && Math.abs(o.x - n.x) < 2 && Math.abs(o.z - n.z) < 2) around(o.x, o.z, .4);
  const l = Math.hypot(vx, vz) || 1;
  return [vx / l * speed, vz / l * speed];
}

// A monster on the loose close by (n.rampage, see 19d). Guards and robbers turn on it, everyone else runs from it.
function dread(n) {
  let best = null, least = n.armed ? 17 : 14;
  for (const m of wild) if (m.rampage && !m.dead && !m.inside && !m.cave) { const d = Math.hypot(m.x - n.x, m.z - n.z); if (d < least) { least = d; best = m; } }
  if (!best && n.foe) { n.foe = null; n.angry = false; n.scared = Math.min(n.scared, 1.2); }
  if (!best || n.inside) return null;
  if (n.foe !== best) { n.foe = best; n.mourn = null; n.weeping = false; leaveTask(n); if (!n.armed && n.quiet <= 0) say(n, 'flee'); }
  if (n.armed) { n.angry = true; n.calm = 0; } else n.scared = Math.max(n.scared, 2.6);
  return best;
}
function think(n, dt) {
  if (doomsday.ruined && n.dead) return lieStill(n, dt);      // hook: nuke (nobody gets up again by himself)
  if (n.fiend && (n.inside || n.dead)) n.freeze = 0;
  if (n.grendel) return thinkGrendel(n, dt);
  if (n.freeze > 0) return;
  if (n.fiend) return thinkFiend(n, dt);
  if (n.boss && !n.dead) return thinkBoss(n, dt);
  if (n.law && !n.dead && lawThink(n, dt)) return;          // hook: law
  if (!n.dead && !n.rampage && !hero.rampage) { const m = dread(n); if (m) return asPlayer(m, () => think(n, dt)); }      // for a moment the monster is who they are minding
  if (n.dead) { n.talk -= dt; n.vx = n.vz = n.speed = 0; if (n.dead.t < 1) { slide(n, dt); collide(n); } return; }
  n.talk -= dt; n.quiet -= dt; n.stare -= dt; n.stun -= dt; n.moodFor -= dt; n.grief -= dt;
  const apart = !together(n, hero), dx = hero.x - n.x, dz = hero.z - n.z, d = (Math.hypot(dx, dz) || .01) + (apart ? 4.5 : 0), toHero = Math.atan2(dx, dz);
  const ux = dx / d, uz = dz / d;
  let want = [0, 0], look = null, rate = 5;
  n.guard = n.guard && n.angry && !n.move && !(n.down > 0);
  if (n.angry && hero.down <= 0 && d < 18) {
    look = toHero; rate = n.move ? 3 : 9;
    if (!n.drawn && !n.move) start(n, 'draw', 1.3);
    // Put your sword away and keep your distance, and they let it go.
    n.calm = hero.drawn || hero.move || n.bandit || (n.armed && rank() >= 4) ? 0 : n.calm + dt;
    if (n.calm > 4) n.angry = false;
    if (n.stun > 0) n.guard = false;
    else if (n.drawn && !n.move) {
      n.cool -= dt;
      const swing = hero.move && MOVES[hero.move].hit, tired = n.hp < n.max * .4;
      if (swing && hero.move + hero.queued !== n.saw && d < 3) {   // decide once per swing: block, step away or take it
        n.saw = hero.move + hero.queued; const r = Math.random();
        n.guard = r < n.brave + (tired ? .15 : 0); if (!n.guard && r < .85) { n.plan = 'back'; n.wait = .45; }
      }
      if (!swing) { n.saw = null; if (n.guard && Math.random() < dt * 4) { n.guard = false; if (Math.random() < .5) n.cool = Math.min(n.cool, .15); } }
      if (n.plan === 'back') {
        want = [-ux * 2.2, -uz * 2.2]; n.wait -= dt; if (n.wait <= 0) n.plan = 'circle';
      } else if (n.plan === 'strike') {
        want = steer(n, ...wayTo(n, hero.x, hero.z, hero.house), d > 1.5 ? 3 : 0);
        if (d < 1.65) {
          const r = Math.random(); start(n, r < .5 ? 'slash1' : r < .74 ? 'stab' : 'slash3', r < .5 ? .82 : r < .74 ? .85 : .72); n.queued = r < .3 && !tired;
          n.plan = 'back'; n.wait = between(.5, 1); n.cool = between(.9, 2.1) * (tired ? 1.5 : 1);
        }
      } else if (d > 4) want = steer(n, ...wayTo(n, hero.x, hero.z, hero.house), apart && Math.hypot(dx, dz) < .8 ? 0 : d > 6 ? 4.2 : 2.4);
      else {                                           // circle just out of reach, waiting for a turn
        const near = clamp((d - 2.6) * 1.6, -1.6, 1.6);
        if (Math.random() < dt * .35) n.side = -n.side;
        want = [ux * near + uz * n.side * .85, uz * near - ux * n.side * .85];
        if (n.cool <= 0 && !npcs.some(o => o !== n && o.angry && (o.plan === 'strike' || (o.move && MOVES[o.move].hit)))) n.plan = 'strike';
      }
      if (n.guard) want = [want[0] * .35, want[1] * .35];
      for (const o of npcs) if (o !== n && o.angry) {  // spread out rather than bunching up
        const q = Math.hypot(n.x - o.x, n.z - o.z); if (q < 1.7 && q > .01) { want[0] += (n.x - o.x) / q * 1.3; want[1] += (n.z - o.z) / q * 1.3; }
      }
    }
  } else {
    n.angry = false; n.plan = 'circle'; if (n.weeping && (n.scared > 0 || !n.mourn)) { n.weeping = false; leaveTask(n); }
    if (n.drawn && !n.move && !n.bandit) start(n, 'sheathe');
    n.rested = (n.rested || 0) + dt; if (n.rested > 8 && n.scared <= 0) { n.hp = Math.min(n.max, n.hp + dt * 12); }
    if (n.move || n.stun > 0) { /* finish what they are doing */ }
    else if (n.scared > 0) {                           // unarmed folk run off, then look back
      n.scared -= dt; n.rested = 0;
      if (n.scared > 1.2) want = steer(n, n.x - ux * 5 + uz * n.side * 1.5, n.z - uz * 5 - ux * n.side * 1.5, 4.1); else look = toHero;
    } else if (n.bandit) banditry(n, dt, s => want = s, f => look = f);
    else if (n.robbed) { look = Math.atan2(n.robbed.x - n.x, n.robbed.z - n.z); rate = 7; }
    else if (n.armed && !n.inside && d < 11 && rank() >= 4 && hero.down <= 0) { leaveTask(n); n.angry = true; n.calm = 0; n.cool = 1; say(n, 'wanted'); }   // the guards know your face
    else if (!n.armed && !n.inside && rank() >= 4 && hero.drawn && d < 12) { leaveTask(n); if (n.mourn) { n.mourn = null; n.weeping = false; } n.scared = between(5, 8); if (d < 9) say(n, 'flee'); }   // everyone knows what that blade has done
    else if (n.mourn) mourning(n, dt, s => want = s, f => look = f);
    else if (n.heeds && heedWords(n, dt, s => want = s, f => look = f)) rate = 7;      // hook: words
    else if (n.stare > 0) { look = toHero; rate = 7; if (n.shy > 0 && d < 5) { n.shy -= dt; want = [-ux * 1.1, -uz * 1.1]; } }
    else if (!n.armed && !n.inside && d < (rank() >= 3 ? 4 : 2.6) && (rank() >= 4 || (hero.drawn && rank() > 1))) { leaveTask(n); look = toHero; want = [-ux * .9, -uz * .9]; }   // wary of a bare blade, unless they trust you
    else routine(n, dt, s => want = s, f => look = f);
  }
  // Movement is separate from facing, so people can sidestep and back away.
  const k = Math.min(1, dt * 7);
  n.vx += (want[0] - n.vx) * k; n.vz += (want[1] - n.vz) * k;
  n.speed = Math.hypot(n.vx, n.vz);
  if (look === null && n.speed > .15) look = Math.atan2(n.vx, n.vz);
  if (look !== null) turnTo(n, look, dt * rate);
  if (n.speed > .05) {
    const s = Math.sin(n.heading), c = Math.cos(n.heading);
    n.along = [(n.vx * c - n.vz * s) / n.speed, (n.vx * s + n.vz * c) / n.speed];
  }
  if (!n.move || n.move === 'draw') { n.x += n.vx * dt; n.z += n.vz * dt; }
  else if (n.t > .3 && n.t < MOVES[n.move].hit?.[1] && d > 1.25) { n.x += Math.sin(n.heading) * 1.5 * dt; n.z += Math.cos(n.heading) * 1.5 * dt; }   // step into the blow
  // Glance at the player when they come close.
  const g = angleGap(toHero, n.heading), notice = d < 5 && Math.abs(g) < 1.5 && !n.angry && !n.move && !(n.down > 0) ? clamp(g, -.9, .9) * smooth(5 - d, 0, 2) : 0;
  n.gaze += (notice - n.gaze) * Math.min(1, dt * 3.5);
  fall(n, dt); slide(n, dt);
  if (!(n.task && TASKS[n.task.name].free)) collide(n);
  if (n.foe) asPlayer(mine, () => strikes(n, [n.foe])); else strikes(n, [hero]);
}
// Go from stop to stop, doing the job at each.
function routine(n, dt, go, face) {
  const [name, x, z, facing, time, carry] = n.stops[n.stop], gap = Math.hypot(x - n.x, z - n.z);
  if (n.visit) return visit(n, dt, go, face);
  if (n.house) { n.stuck += dt; if (n.stuck > 12) { n.house = null; n.x = x; n.z = z; } return go(steer(n, ...wayTo(n, x, z, null), n.pace)); }   // find the door first
  if (n.task) {
    face(facing); n.wait -= dt;
    if (TASKS[name].free) { n.x += (x - n.x) * Math.min(1, dt * 4); n.z += (z - n.z) * Math.min(1, dt * 4); }
    if (name === 'chat') { const o = awake.find(o => o !== n && o.task?.name === 'chat' && Math.hypot(o.x - n.x, o.z - n.z) < 2); if (o) face(Math.atan2(o.x - n.x, o.z - n.z)); }
    if (n.wait <= 0) { leaveTask(n); n.stop = (n.stop + 1) % n.stops.length; n.stuck = 0; }
    return;
  }
  if (carry && !n.carry) { n.carry = carry; n.tools[carry].visible = true; }
  const close = TASKS[name].free ? .75 : .28; if (n.folk && heldUp(n, dt, gap, x, z)) return;      // hook: folk
  n.stuck += dt;
  if (name === 'pass') { if (gap < .9) { n.stop = (n.stop + 1) % n.stops.length; n.stuck = 0; if (n.carry && n.stops[n.stop][5] !== n.carry) { n.tools[n.carry].visible = false; n.carry = null; } return; } }
  else if (gap < close || (gap < 1.6 && n.stuck > 90)) {
    if (n.carry) { n.tools[n.carry].visible = false; n.carry = null; }
    n.taskFor = 0; n.wait = time * between(.8, 1.25); n.stuck = 0;
    if (name === 'inside') { n.visit = { h: houseAt(x, z), leg: 'in' }; return; }
    n.task = { name };
    if (TASKS[name].tool) { n.tool = n.tools[TASKS[name].tool]; n.tool.visible = true; }
    return;
  }
  // Long trips follow the street; the last stretch goes straight to the spot.
  const lane = n.x > 0 ? 1.4 : -1.4, far = !n.folk && Math.abs(n.x) < 60 && Math.abs(z - n.z) > 7 && !(inTown(n.x, n.z, -3) && inTown(x, z, -3));
  const via = far ? [Math.abs(n.x) > 2.4 ? lane : clamp(n.x, -1.7, 1.7), Math.abs(n.x) > 2.4 && !inTown(n.x, n.z) ? n.z + Math.sign(z - n.z) * .8 : n.z + Math.sign(z - n.z) * 4] : [x, z];
  go(steer(n, via[0], via[1], n.pace * (gap < .8 ? .7 : 1)));
}
// Going home: in through the door, a while by the hearth, and out again. If the player is nowhere near
// the house there is no room to stand in, so they simply wait out of sight.
function visit(n, dt, go, face) {
  const { h, leg } = n.visit, [, x, z] = n.stops[n.stop];
  n.stuck += dt;
  if (leg === 'in') {
    if (n.house === h && !h.room) { n.inside = true; n.visit.leg = 'stay'; return; }
    const others = npcs.filter(o => o !== n && o.visit?.h === h && o.visit.spot != null).map(o => o.visit.spot);
    n.visit.spot ??= [0, 1, 2].find(i => !others.includes(i)) ?? 2;
    const nook = h.room ? h.room.nooks[n.visit.spot] : [0, h.d / 2 - .8], [nx, nz] = toWorld(h, nook[0], nook[1]);
    if ((n.house === h && (Math.hypot(nx - n.x, nz - n.z) < .3 || n.stuck > 9)) || n.stuck > 20) {
      if (n.house !== h) { n.house = h; n.inside = !h.room; }
      n.visit.leg = 'stay'; n.taskFor = 0; if (h.room) n.task = { name: 'inside' }; return;
    }
    return go(steer(n, ...wayTo(n, nx, nz, h), n.pace));
  }
  if (leg === 'stay') {
    n.wait -= dt;
    if (h.room && n.inside) { n.inside = false; const k = h.room.nooks[n.visit.spot ??= 0]; [n.x, n.z] = toWorld(h, k[0], k[1]); n.house = h; n.storey = 'lower'; n.wasIn = null; n.heading = h.turn + k[2]; n.task = { name: 'inside' }; n.taskFor = 1; }
    if (!h.room) { n.inside = true; n.task = null; } else face(h.turn + h.room.nooks[n.visit.spot][2]);
    if (n.wait > 0 || bedtime(n)) return;               // hook: folk
    n.visit.leg = 'out'; n.stuck = 0; n.task = null;
    if (n.inside) { n.inside = false; n.house = h; [n.x, n.z] = toWorld(h, 0, h.d / 2 - .7); }
    return;
  }
  if (!n.house && Math.hypot(x - n.x, z - n.z) < .9 || n.stuck > 15) {
    if (n.house) { n.house = null; n.x = x; n.z = z; }
    n.visit = null; n.stop = (n.stop + 1) % n.stops.length; n.stuck = 0; return;
  }
  go(steer(n, ...wayTo(n, x, z, null), n.pace));
}
