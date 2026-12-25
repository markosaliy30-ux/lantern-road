// ---------- Faces and gestures ----------
// Each face: how far the inner brows rise, brow height, smile, eyelids, open mouth, tears.
const FACES = { calm: [0, 0, 0, .1, 0, 0], glad: [.1, .003, .5, .3, 0, 0], sad: [.5, .003, -.55, .42, 0, 0], weep: [.6, .003, -.65, .8, .5, 1], afraid: [.42, .009, -.4, 0, .8, 0],
  angry: [-.5, -.004, -.35, .22, .25, 0], pain: [.55, -.001, -.6, .7, .9, 1], dead: [.1, 0, -.1, 1, .3, 0] };
function feeling(a) {
  if (a.dead) return a.dead.t < 0 ? 'pain' : 'dead';
  if (a.task && TASKS[a.task.name].face) return TASKS[a.task.name].face;      // hook: law
  if (a === hero) return sorrow > .15 ? 'sad' : a.guard || (a.move && MOVES[a.move].hit) ? 'angry' : 'calm';
  if (a.weeping) return 'weep';
  if (a.angry || a.boss || a.bandit) return 'angry';
  if (a.scared > 0) return 'afraid';
  if (a.moodFor > 0) return a.mood;
  return a.grief > 0 ? 'sad' : rank() <= 1 ? 'glad' : rank() >= 4 && Math.hypot(a.x - hero.x, a.z - hero.z) < 9 ? 'afraid' : 'calm';
}
function showFace(a, u, dt, time) {
  const f = a.face ||= [0, 0, 0, .1, 0, 0], want = FACES[feeling(a)], k = Math.min(1, dt * 7);
  for (let i = 0; i < 6; i++) f[i] += (want[i] - f[i]) * k;
  const blink = !a.dead && (time * .9 + a.phase * .01 + (a.vox || 0) * 1.7) % 3.7 < .12 ? 1 : 0, talking = a.talk > 0 ? .35 + .5 * Math.abs(Math.sin(time * 13)) : 0;
  [-1, 1].forEach((s, i) => {
    u.face.brows[i].rotation.z = -s * f[0]; u.face.brows[i].position.y = .156 + f[1];
    u.face.lips[i].rotation.z = s * f[2]; u.face.lids[i].scale.y = Math.max(.04, f[3], blink);
  });
  const open = Math.max(f[4] * .9, talking); u.face.gape.scale.set(open > .06 ? 1 - open * .15 : .0001, Math.max(.0001, open), open > .06 ? 1 : .0001);
  u.face.tears.scale.setScalar(f[5] > .1 ? 1 : .0001); u.face.tears.position.y = .12 - (time * .5 % 1) * .008 * f[5];
}
const arm0 = (u, x, y, z, w, fist = 0) => { reach(u.arms[0], -1, V(x, y, z), w); grip(u.arms[0], -1, null, fist * w); };
const arm1 = (u, x, y, z, w, fist = 0) => { reach(u.arms[1], 1, V(x, y, z), w); grip(u.arms[1], 1, null, fist * w); };
const kneelDown = (u, w, feet) => {                    // both knees on the ground
  u.hips.position.y += (.5 - u.hips.position.y) * w;
  feet.forEach((f, i) => { f[0] += ((i ? .11 : -.11) - f[0]) * w; f[1] += (.12 - f[1]) * w; f[2] += (-.4 - f[2]) * w; f[3] += (1.35 - f[3]) * w; });
};
const ACTS = {
  wave(u, w, t) { arm0(u, -.36 + Math.sin(t * 9) * .08, .72, .2, w, -.15); },
  bow(u, w) { u.torso.rotation.x += .5 * w; u.head.rotation.x += .25 * w; arm0(u, .04, .3, .2, w); },
  nod(u, w, t) { u.head.rotation.x += (.12 + .16 * Math.sin(t * 6)) * w; },
  salute(u, w) { arm0(u, .07, .34, .2, w, 1); u.torso.rotation.x -= .05 * w; u.head.rotation.x += .1 * w; },
  gasp(u, w) { arm0(u, -.05, .62, .19, w); arm1(u, .05, .6, .19, w); u.torso.rotation.x -= .1 * w; },
  handsup(u, w, t) { arm0(u, -.32, .66 + Math.sin(t * 15) * .01, .18, w, -.1); arm1(u, .32, .66 + Math.cos(t * 15) * .01, .18, w, -.1); u.torso.rotation.x -= .06 * w; },
  cower(u, w, t) { u.hips.position.y -= .2 * w; u.torso.rotation.x += .55 * w; u.head.rotation.x += .35 * w; arm0(u, -.1, .76 + Math.sin(t * 19) * .008, .2, w); arm1(u, .1, .74, .22, w); },
  flinch(u, w) { u.torso.rotation.x -= .2 * w; u.torso.rotation.y += .3 * w; arm0(u, -.04, .52, .34, w); arm1(u, .16, .56, .3, w); u.head.rotation.y += .35 * w; },
  laugh(u, w, t) { u.torso.rotation.x += (-.1 + Math.sin(t * 12) * .045) * w; u.head.rotation.x -= .16 * w; arm0(u, -.02, .1, .2, w); arm1(u, .1, .06, .2, w); },
  shake(u, w, t) { u.head.rotation.y += Math.sin(t * 8) * .32 * w; arm0(u, -.2, .04, .1, w, .8); arm1(u, .2, .04, .1, w, .8); },
  shrug(u, w) { arm0(u, -.36, .16, .26, w, -.1); arm1(u, .36, .16, .26, w, -.1); u.head.rotation.z += .16 * w; },
  wipe(u, w, t) { arm0(u, -.04 + Math.sin(t * 4) * .05, .72, .17, w); u.torso.rotation.x += .06 * w; },
  point(u, w) { arm0(u, -.2, .46, .6, w, .4); },
  pray(u, w, t, feet) { kneelDown(u, w, feet); u.torso.rotation.x += .22 * w; u.head.rotation.x += .5 * w; arm0(u, -.02, .3, .24, w); arm1(u, .02, .3, .24, w); }
};
TASKS.weep = { pose(a, u, t, w, feet) {                // on their knees, shoulders shaking
  const sob = Math.max(0, Math.sin(t * 1.7)) * Math.sin(t * 17) * .035, reachOut = smooth(Math.sin(t * .55 - 1.2), .3, .8);
  kneelDown(u, w, feet); u.torso.rotation.x += (.5 + reachOut * .3 + sob) * w; u.head.rotation.x += (.4 + sob) * w;
  arm0(u, -.05 - reachOut * .1, .58 - reachOut * .62, .19 + reachOut * .3, w); arm1(u, .05, .56 - reachOut * .5, .19 + reachOut * .26, w);
} };
const gesture = (a, name, length = 1.7) => { if (!a.act && !a.dead) a.act = { name, length, t: 0 }; };
const feel = (a, mood, time) => { a.mood = mood; a.moodFor = time; };

// ----- Who they are, and who will miss them: [name and trade, a line about them, their people] -----
const WHO = [
  ['Aldric, road guard', 'Eleven winters on this road. He was going to retire in spring.', [1, 2]], ['Osmund, road guard', 'He carried a wooden horse in his pouch, for his son.', [0]],
  ['Godwin, sergeant', 'He taught every guard in this town to hold a sword.', [0, 3]], ['Wulfric, town guard', 'He walked the widows home at night.', [2, 7]],
  ['Agnes, stallholder', 'She gave the last loaf away every evening.', [5, 8]], ['Hob, stallholder', 'He sang while he sold his turnips.', [4]],
  ['Matilda, water carrier', 'Two small children are waiting for her to come home.', [9, 7]], ['Old Edwin', 'He swept these steps for forty years.', [6, 3]],
  ['Rose, seamstress', 'She was sewing her wedding dress.', [9, 4]], ['Tom, carter', 'He had promised to marry Rose in May.', [8]],
  ['Isolde', 'She fed the ducks every day. They will come looking for her.', [8, 6]], ['Will, gardener', 'His beans were just coming up.', [12]], ['Perrin, traveller', 'He was nearly home.', [11]],
  ['Marian of the hamlet', 'She had a pot of soup on the fire.', [15, 14]], ['Grandfather Bertram', 'He only wanted to sit in the sun.', [13, 16]], ['Jack, smith', 'He had just finished a toy sword for the boy next door.', [13]],
  ['Cecily', 'She was picking flowers for her mother.', [14, 13]], ['Ralf, hamlet guard', 'He had never once drawn his sword before today.', [16]],
  ['Alfred, farmer', 'He worried about the frost, never about you.', [19]], ['Joan, farmer', 'She was on her way back to Alfred.', [18]],
  ['Gareth, woodcutter', 'The whole town was warm because of him.', [21]], ['Elswyth, herbwife', 'She had cured half the town of fever.', [20]],
  ['Simon, watchman', 'He was the last light on the north road.', [23]], ['Widow Hilda', 'She had already buried two sons.', [24, 22]], ['Martin', 'He looked after Hilda as if she were his mother.', [23]], ['Piers, pedlar', 'His pack was full of ribbons for the children.', [23, 4]],
  ['Ned, reaper', 'The harvest was nearly in.', [27]], ['Beatrice, farmer', 'She sang to the cabbages. She swore that it helped.', [28, 26]], ['Miller Thomas', 'The mill will stand still tomorrow.', [27]],
  ['Colin, shepherd', 'He knew every sheep by name.', [30]], ['Edith of the north farm', 'She left the door open for Colin.', [29]],
  ['Leofric, Brackenford guard', 'He sent half his pay home to his mother.', [32]], ['Hamo, Brackenford guard', 'He was learning to read, one word a day.', [31, 35]], ['Sabina, stallholder', 'She saved the best plums for the children.', [37, 34]],
  ['Wat, cheesemaker', 'His cheeses will have nobody to turn them.', [33]], ['Father Anselm', 'He would have forgiven you.', [31, 36]], ['Robin, innkeeper', 'There was always a bed for anyone who had none.', [35, 37]],
  ['Edda, baker', 'Her bread is still in the oven.', [33, 36]], ['Old Cuthbert', 'He was telling the story of how he met his wife.', [39]], ['Maud', 'She was bringing old Cuthbert his supper.', [38]], ['Master Ambrose, barber-surgeon', 'He had stitched up half the town, and never asked for payment.', [7, 21]]
];
npcs.forEach((n, i) => {
  [n.name, n.life, n.kin] = n.who || WHO[i] || ['A guard', 'Somebody was waiting for them.', []];
  n.kin = n.kin.map(k => npcs[k]); if (!n.folk) n.woman = n.model.userData.woman; n.tone = .94 + (i * 7 % 11) / 11 * .13; n.seen = {}; n.grief = n.moodFor = 0;
});

// ----- After a death -----
let sorrow = 0;                                        // how heavy it feels, 0 to 1
function mourn(n) {                                    // an innocent has been struck down
  if (charmed()) return;                               // hook: gatehouse
  sorrow = 1; $('epitaph').innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = n.name; s.textContent = n.life; $('epitaph').append(b, s);
  $('epitaph').classList.remove('show'); void $('epitaph').offsetWidth; $('epitaph').classList.add('show');
  if (net.guest) return;                               // the host's villagers do the rest
  const near = npcs.filter(o => o !== n && !o.boss && !o.bandit && !o.dead && !o.inside && Math.hypot(o.x - n.x, o.z - n.z) < 40).sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z));
  let spoke = false;
  for (const o of near) {
    const d = Math.hypot(o.x - n.x, o.z - n.z), loved = n.kin.includes(o);
    if (d < 15 || loved) { o.grief = Math.max(o.grief, loved ? 400 : 90); if (!o.angry) { gesture(o, 'gasp', 1.3); feel(o, 'afraid', 5); if (!spoke && d < 15) { spoke = true; setTimeout(() => { if (!o.dead) say(o, 'witness', true); }, 3300); } } }
  }
  // Whoever loved them most comes back to them. Failing that, whoever was nearest.
  const who = near.filter(o => !o.armed && !o.mourn && n.kin.includes(o))[0] || near.filter(o => !o.armed && !o.mourn)[0] || near.filter(o => !o.angry && !o.mourn)[0];
  if (who) { who.mourn = { body: n, kneel: 0, tries: 0 }; who.scared = Math.min(who.scared, 2.5); leaveTask(who); }
}
function mourning(n, dt, go, face) {
  const m = n.mourn, b = m.body, x = b.x + Math.cos(b.heading) * .75, z = b.z - Math.sin(b.heading) * .75, gap = Math.hypot(x - n.x, z - n.z);
  m.tries += dt;
  if (n.house || m.tries > 45 || (b.gone && !m.kneel)) { if (m.kneel) leaveTask(n); n.weeping = false; n.mourn = null; return; }
  if (!m.kneel && gap > .5) return go(steer(n, x, z, gap > 3 ? 3.4 : 1.6));
  if (!m.kneel) { n.task = { name: 'weep' }; n.taskFor = 0; n.weeping = true; m.tries = 0; say(n, 'mourn', true); }
  m.kneel += dt; face(Math.atan2(b.x - n.x, b.z - n.z));
  if (!m.blamed && m.kneel > 4 && Math.hypot(hero.x - n.x, hero.z - n.z) < 5) { m.blamed = true; say(n, 'blame', true); }
  if (m.kneel > 26) { n.weeping = false; leaveTask(n); n.mourn = null; }
}
// A small cross with flowers and a candle stays where each of them fell.
const graves = [], graveMesh = (() => {
  const g = [paint(new THREE.BoxGeometry(.08, .95, .06).translate(0, .47, 0), 0x6b4c31), paint(new THREE.BoxGeometry(.5, .08, .06).translate(0, .68, .005), 0x76553a), paint(new THREE.SphereGeometry(.42, 8, 5, 0, 6.3, 0, 1.5).scale(1, .22, 1.7).translate(0, -.01, .7), 0x4c3a26),
    paint(new THREE.CylinderGeometry(.035, .04, .13, 7).translate(.27, .06, .12), 0xe9dcc0), paint(new THREE.ConeGeometry(.02, .07, 5).translate(.27, .17, .12), 0xffc45a)];
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .05 + i * .016; g.push(paint(new THREE.IcosahedronGeometry(.036, 0).translate(-.06 + Math.sin(a) * r, .1 + (i % 3) * .03, .2 + Math.cos(a) * r), [0xf4ead8, 0xc9414a, 0x8a7ac8][i % 3]), paint(new THREE.ConeGeometry(.02, .12, 4).translate(-.06 + Math.sin(a) * r, .05, .2 + Math.cos(a) * r), 0x4f7a3a)); }
  const m = new THREE.InstancedMesh(merge(g), new THREE.MeshLambertMaterial({ vertexColors: true }), 24); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
})();
function bury(n) {
  let x = n.x, z = n.z; const street = Math.abs(x) < STREET + 1.1;
  if (street) x = (x < 0 ? -1 : 1) * (STREET + 1.15);
  if (n.house) { [x, z] = toWorld(n.house, n.house.w / 2 - .5, n.house.d / 2 + 1); }
  for (let i = 0; i < 12 && solids.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2] + .9); i++) z += i % 2 ? .45 * (i + 1) : -.45 * (i + 1);      // clear of posts and trees
  dig(x, z, street ? (x < 0 ? Math.PI / 2 : -Math.PI / 2) : n.heading, n.name);
}
function dig(x, z, turn, name) {
  const slot = graves.length % 24;
  graves[slot] = { x, z, name, honoured: false }; if (graves.length === 24) graves.shift();
  graves.forEach((g, i) => { g.turn ??= turn; graveMesh.setMatrixAt(i, matrix(V(g.x, 0, g.z), g.turn)); }); graveMesh.count = graves.length; graveMesh.instanceMatrix.needsUpdate = true;
}
