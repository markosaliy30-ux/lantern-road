// ---------- Quests: small jobs from the notice boards ----------
// Each player has one job at a time, kept only on their own screen and only for this visit. The host is asked for two things: honour
// (reward()) and, for the job with the thief, that robbers come soon. What is carried is in a.holds, so friends see it.
const WORKSPOTS = { farm: [24.6, 25.6], inn: [-138.4, 29.7], mill: [115.6, 53.4], herbs: [11.3, -54.3], pond: [-6.7, -7.4] };
const GOOSELAND = [[21.5, 14.5, 'by Willow Water'], [-17, 54, 'behind the houses of the hamlet'], [19, 40, 'near the Old Farm'], [-26, -23, "by the woodcutter's house"], [12, -65, 'behind the market square']];
const STALLS = npcs.flatMap(n => (n.stops || []).filter((s, i) => s[0] === 'sell' || !i && n.role === 'butcher').map(s => [s[1], s[2]]));      // where the stallholders stand
const job = { id: '', step: 0, t: 0, clock: 0, lamps: [], place: null, done: '', doneFor: 0, rest: {}, last: [0, 0, 0], hp: 100, house: null, paused: false, reading: '', told: 0, near: null, ask: 0, empty: 0 };
const person = name => npcs.find(n => n.name?.startsWith(name)), away = (x, z) => Math.hypot(x - mine.x, z - mine.z);
const alive = n => n && !n.dead && !n.gone;
const answer = (name, text, reach = 15) => { const n = person(name); if (alive(n) && !n.inside && !n.angry && away(n.x, n.z) < reach) { mutter(n, text); return true; } return false; };
const laden = (a = hero) => !!((a.holds || 0) & (HOLDS.barrel | HOLDS.goose));
const burden = running => (hero.holds & HOLDS.barrel) ? running ? .58 : .85 : (hero.holds & HOLDS.goose) ? running ? .66 : 1 : 1;      // how much of the usual pace is left
const atWork = () => !!job.id && !job.paused && !doomsday.ruined && !mine.fly && !mine.swim && !mine.dive && !mine.cave && mine.y === 0 && !(mine.down > 0);
const workSpot = (key, text) => ({ x: WORKSPOTS[key][0], z: WORKSPOTS[key][1], text });
for (const [id, points, why] of [['beer', 8, 'You brought beer to the inn'], ['goose', 7, 'You brought the goose home'], ['thief', 10, 'You gave a thief to the guards'], ['meat', 8, 'You brought venison to the market'], ['herbs', 10, 'You brought the medicine in time'], ['late', 4, 'You brought the medicine, late'], ['lamps', 8, 'You lit the north road again'], ['sorry', 15, 'You did somebody a good turn']]) REWARDS[id] = [points, why];

const HASTE = 65;                                      // seconds for the medicine
const barrelGoal = (key, text) => () => holding(mine, 'barrel') ? workSpot(key, text) : (() => { const k = nearestKeg(); return k ? { x: k.x, z: k.z, text: k.home ? 'Fetch a barrel from the Old Farm' : 'Lift the barrel again' } : { text: '' }; })();
// name, crowns, the notice, what to do when it is taken, where to go now ({ x, z, text }; without x there is no marker), and every frame
const JOBS = {
  beer: { name: 'Beer for the inn', pay: 14, text: 'The inn at Brackenford has run dry. Fetch a barrel from the Old Farm and carry it to Robin the innkeeper. It takes both hands: you will be slow, and you cannot fight.', begin: setKegs, goal: barrelGoal('inn', 'Carry the barrel to the inn at Brackenford') },
  goose: { name: 'Lost goose', pay: 10, get text() { return 'White. Very rude. Last seen ' + job.near[2] + '. Do not run at her, she is faster than she looks. Creep up, and stand still when she looks at you. Bring her home to Isolde at Goose Pond.'; },
    begin() { job.place = job.near; job.told = 0; hideGoose(job.place); },
    goal() {
      if (job.step) return workSpot('pond', 'Bring the goose home to Goose Pond'); const [x, z, where] = job.place, d = away(goose.x, goose.z);
      if (d < 13) return { text: goose.act === 'flee' ? 'She is off! Go after her' : goose.alarm > .35 ? 'She has seen you. Stand still!' : 'Creep up on the goose. Do not run', ...(job.told > 60 ? { x: goose.x, z: goose.z } : {}) };
      if (away(x, z) < 24 || d < 24) return { text: 'Listen for honking. She is close', ...(job.told > 60 ? { x: goose.x, z: goose.z } : {}) };
      return { x, z, text: 'Look for the goose ' + where };
    }, tick(dt) { if (!job.step && away(job.place[0], job.place[1]) < 26) job.told += dt; } },
  thief: { name: 'A thief for the guards', pay: 20, text: 'Robbers trouble our people. Stay near the folk on the road and listen for a cry for help. Knock a robber down, and hand him to a guard alive.', begin() { job.ask = 0; },
    goal() { const v = robbery.victim; if (v && robbery.state !== 'none') return { x: v.x, z: v.z, text: robbery.state === 'robbing' ? 'Robbers! Help ' + v.name.split(',')[0] : 'Strangers are about. Keep your eyes open' }; return { text: GANG.some(b => !b.gone && !b.dead && away(b.x, b.z) < 40) ? 'Knock a robber down and hand him to a guard' : 'Stay near the people in town and listen for a cry for help' }; },
    tick(dt) { job.ask -= dt; if (job.ask < 0) { job.ask = 45; if (net.guest) toHost({ k: 'thieves' }); else callThieves(); } } },
  meat: { name: 'Venison for the market', pay: 12, text: 'The stalls have no meat. Take your bow into the woods, bring down a deer, and sell the meat at any market stall.', begin() { job.empty = 0; },
    goal() {
      if (job.step) { let best = STALLS[0]; for (const s of STALLS) if (away(...s) < away(...best)) best = s; return { x: best[0], z: best[1], text: 'Sell the meat at a market stall' }; }
      let best = null, least = Infinity; for (const d of deer) if (d.kind !== 'fawn' && !d.away2 && !d.felled?.taken) { const q = away(d.x, d.z) - (d.felled ? 60 : 0); if (q < least) { least = q; best = d; } } return best && !inVale(mine) ? { x: best.x, z: best.z, text: best.felled ? 'Take the meat of the deer' : least < 30 ? 'Creep close, and shoot a deer with your bow' : 'Hunt a deer in the woods' } : { text: 'Hunt a deer in the woods' };
    }, tick(dt) { job.empty = job.step && bag.meat <= 0 ? job.empty + dt : 0; if (job.empty > 3) { job.step = 0; tell('You have no meat left. Hunt again'); } } },      // eaten, or lost
  herbs: { name: 'Medicine in a hurry', pay: 16, text: 'Old Cuthbert lies in a fever. Fetch the medicine by the herbalist’s door in the market square, and run with it to Father Anselm in Brackenford. Once it is mixed, it is good for ' + HASTE + ' seconds.', begin() { chestOf().visible = true; },
    goal() { if (!job.step) return workSpot('herbs', 'Fetch the medicine at the market square'); const n = person('Father Anselm'); return { x: n.x, z: n.z, text: job.clock > 0 ? 'Run to Father Anselm in Brackenford' : 'Too slow, but bring it to Father Anselm all the same' }; },
    tick(dt) { if (job.step && job.clock > 0 && (job.clock -= dt) <= 0) tell('The medicine is losing its strength. Hurry!'); } },
  lamps: { name: 'Light the north road', pay: 12, dusk: true, text: 'The wind has blown out the lanterns on the north road, beyond the market. Folk are afraid to walk there. Take your torch and light them again.', begin: dimRoad,
    goal() { let best = null; for (const i of job.lamps) if (!best || away(lanterns[i].at.x, lanterns[i].at.z) < away(best.at.x, best.at.z)) best = lanterns[i]; return best ? { x: best.at.x, z: best.at.z, text: 'Light the lanterns on the north road: ' + job.lamps.length + ' left' } : { text: '' }; } },
  sorry: { name: 'Making good', pay: 0, sorry: true, text: 'For somebody with a heavy heart. A barrel must go from the Old Farm to Miller Thomas at the mill. He pays nothing, and he asks nothing. Walk around the guards, and leave your sword where it is.', begin: setKegs, goal: barrelGoal('mill', 'Carry the barrel to the mill') }
};
const inDusk = () => day.t > .6 && day.t < .95;

// ----- Taking, giving up, finishing -----
function takeJob(id) {
  if (job.id) dropJob(true); Object.assign(job, { id, step: 0, clock: 0, doneFor: 0, paused: false }); lineClock = 0; JOBS[id].begin(); closeDesk(); peal('cloth', .3, 1.3); tell(JOBS[id].goal().text);
}
function dropJob(quiet) {
  if (!job.id) return; if (holding(mine, 'goose')) freeGoose(mine.x, mine.z); if (holding(mine, 'barrel')) setDown(mine.x, mine.z); hold2(mine, 'goose', false); hold2(mine, 'barrel', false);
  if (job.id === 'lamps') lightRoad(); job.id = ''; job.lamps.length = 0; if (!quiet) tell('You gave it up. Somebody else will do it');
}
function finishJob(as = job.id, pay = JOBS[job.id].pay) {
  const id = job.id; job.id = ''; job.rest[id] = wind.value + 240; job.done = pay ? pay + ' crowns' : 'Thank you'; job.doneName = JOBS[id].name; job.doneFor = 7; reward(as); if (pay) earn(pay); else peal('ring', .1, 2.1);
}
DID.push(what => {
  if (what === 'thief' && job.id === 'thief') finishJob();
  if (job.id === 'meat') { if (what === 'deer' && !job.step) { job.step = 1; job.empty = -1; tell('Now sell the meat at a market stall'); } else if (what === 'sold' && job.step) finishJob(); }
});
const callThieves = () => { if (robbery.state === 'none' && !hideGame.phase) robbery.wait = Math.min(robbery.wait, 9); };
fromGuest.thieves = a => { const now = performance.now(); if (a.calledThieves > now) return; a.calledThieves = now + 30000; callThieves(); };

// ----- The notice board -----
const boardHere = () => { if (hideGame.phase || doomsday.ruined || mine.y > 0 || mine.x < VALE.edge || mine.cave || mine.house) return null; for (const b of BOARDS) if (Math.hypot(b[0] - mine.x, b[1] - mine.z) < 2.3) return b; return null; };
function readBoard() {
  if (laden()) return tell('Your hands are full'); job.reading = ''; job.near = GOOSELAND[Math.floor(Math.random() * GOOSELAND.length)]; const b = boardHere();
  openDesk('Notices', 'Work for honest hands', noticeRows, () => boardHere() === b);
}
function noticeRows() {
  const q = JOBS[job.reading], wanted = rank() >= 4, back = { text: 'Back to the notices', go() { job.reading = ''; } };
  if (q) return [q.name, q.text, 'Pay: ' + (q.pay ? q.pay + ' crowns, ' : 'none, ') + REWARDS[job.reading][0] + ' honour', job.id ? { text: 'You already have work', off: true } : { text: 'I will do it', value: 'Take', go: () => takeJob(job.reading) }, back];
  const list = []; if (job.id) list.push('You have work: ' + JOBS[job.id].name.toLowerCase() + '. ' + JOBS[job.id].goal().text + '.', { text: 'Give it up', go: () => dropJob() }); else if (wanted) list.push('Nobody will hire you. There is a price on your head. But one old notice hangs in the corner.');
  for (const [id, j] of Object.entries(JOBS)) {
    if (id === job.id || !!j.sorry !== wanted) continue; const resting = job.rest[id] > wind.value, early = j.dusk && !inDusk();
    list.push({ text: j.name, value: resting ? 'Done' : early ? 'At dusk' : j.pay ? j.pay + ' crowns' : 'No pay', off: resting || early || !!job.id, go() { job.reading = id; } });
  }
  return list;
}
// Things in your hands and at your feet come before greeting whoever stands near.
USES.push([() => boardHere() && !laden() ? 'Read the notices' : '', readBoard]);
USES.unshift(
  [() => { if (!atWork()) return ''; if (holding(mine, 'barrel')) return away(...WORKSPOTS[job.id === 'sorry' ? 'mill' : 'inn']) < 2.8 && !mine.house ? 'Hand over the barrel' : 'Put the barrel down'; if (holding(mine, 'goose')) return away(...WORKSPOTS.pond) < 3 ? 'Let the goose go home' : ''; return ''; }, () => {
    if (holding(mine, 'goose')) { hold2(mine, 'goose', false); freeGoose(mine.x + Math.sin(mine.heading) * .5, mine.z + Math.cos(mine.heading) * .5); goose.act = 'home'; goose.clock = 45; honk(goose, 1); finishJob(); if (!answer('Isolde', 'There you are, you rude thing!')) tell('She does not say thank you'); return; }
    const there = away(...WORKSPOTS[job.id === 'sorry' ? 'mill' : 'inn']) < 2.8 && !mine.house, s = Math.sin(mine.heading) * .55, c = Math.cos(mine.heading) * .55; setDown(mine.x + s, mine.z + c); peal('land', .4, .75);
    if (there) { const inn = job.id === 'beer'; finishJob(); setTimeout(() => answer(inn ? 'Robin' : 'Miller Thomas', inn ? 'Beer! You have saved the evening.' : 'There is some good in you yet.'), 900); }
  }],
  [() => atWork() && !laden() && kegHere() ? 'Lift the barrel' : '', () => {
    if (mine.drawn) return tell('Put your sword away first'); if (holding(mine, 'bow')) return tell('Put your bow away first'); if (mine.might) return tell('Your hands are full'); const k = kegHere(); k.held = true; k.home = false; k.group.visible = false; job.keg = k; job.step = 1; hold2(mine, 'barrel', true); peal('cloth', .5, .8); peal('land', .2, .6);
    if (!job.lifted) { job.lifted = true; answer('Alfred', 'Mind your back! It is heavy.'); tell('If somebody hits you, you drop it'); }
  }],
  [() => atWork() && job.id === 'goose' && !job.step && away(goose.x, goose.z) < 1.9 ? 'Grab the goose' : '', () => {
    if (mine.drawn) return tell('Put your sword away first'); if (holding(mine, 'bow')) return tell('Put your bow away first'); if (mine.might) return tell('Your hands are full'); job.step = 1; goose.group.visible = false; hold2(mine, 'goose', true); feathers(mine.x, mine.z, 16); honk(mine, 1); peal('cloth', .5, 1.4); tell('Got her! She is not happy about it');
  }],
  [() => atWork() && job.id === 'herbs' && !job.step && away(...WORKSPOTS.herbs) < 2 ? 'Take the medicine' : '', () => { job.step = 1; job.clock = HASTE; chestOf().visible = false; peal('ring', .06, 2.6); tell('Now run! ' + HASTE + ' seconds'); }],
  [() => { if (!atWork() || job.id !== 'herbs' || !job.step) return ''; const n = person('Father Anselm'); return away(n.x, n.z) < 2.8 ? 'Give the medicine' : ''; }, () => { const n = person('Father Anselm'), late = job.clock <= 0; finishJob(late ? 'late' : 'herbs', late ? 6 : JOBS.herbs.pay); mutter(n, late ? 'Late, but it may still help him.' : 'In time! Bless your quick feet.'); }],
  [() => job.id === 'lamps' && atWork() && lampHere() >= 0 ? mine.torch ? 'Light the lantern' : 'Light your torch and the lantern' : '', () => {
    const i = lampHere(), l = lanterns[i]; if (!mine.torch) toggleTorch(); relightLamp(i); job.lamps.splice(job.lamps.indexOf(i), 1); burst(l.at.clone(), 0xffc860, 16, 1.6); peal('blow', .12, 1.9); mine.act = { name: 'wave', length: .9, t: 0 };
    if (!job.lamps.length) { finishJob(); answer('Simon', 'Light! I can see my own feet.', 40); }
  }]);

// ----- The barrels. Three stand at the farm; whichever is carried, dropped or handed over is one of them -----
const kegs = [];
let kegShape = null;
function kegGeo() {                                    // staves, four hoops, a lid at each end and a bung; it stands on its end
  if (kegShape) return kegShape; const L = .31, iron = 0x4a4d54, ring = (y, r) => dress(new THREE.CylinderGeometry(r, r, .035, 18, 1, true).translate(0, y, 0), iron);
  const staves = new THREE.LatheGeometry([[0, -L + .025], [.155, -L + .025], [.16, -L], [.182, -L], [.205, -.17], [.22, 0], [.205, .17], [.182, L], [.16, L], [.155, L - .025], [0, L - .025]].map(p => new THREE.Vector2(...p)), 18);
  return kegShape = mergeGeometries([dress(staves, (x, y, z) => Math.hypot(x, z) < .158 ? 0xc09058 : tint(0xa86c36, 1.05 - Math.abs(y) * .5), ['quilt', 6, 1]), ring(-.27, .194), ring(-.13, .213), ring(.13, .213), ring(.27, .194), dress(new THREE.CylinderGeometry(.026, .03, .05, 8).rotateX(Math.PI / 2).translate(0, .02, .225), 0x5a3a20)]);
}
const newKeg = () => { const m = new THREE.Mesh(kegGeo(), bodyMaterial); m.castShadow = true; m.layers.set(1); return m; };
function setKegs() {
  for (let i = 0; i < 3; i++) { if (!kegs[i]) { const g = new THREE.Group(), m = newKeg(); m.position.y = .31; g.add(m); scene.add(g); kegs[i] = { group: g }; } homeKeg(kegs[i], i); }
}
function homeKeg(k, i = kegs.indexOf(k)) { Object.assign(k, { x: WORKSPOTS.farm[0] + [-.45, .1, .42][i], z: WORKSPOTS.farm[1] + [0, .5, -.12][i], base: 0, house: null, home: true, held: false }); k.group.position.set(k.x, 0, k.z); k.group.rotation.set(0, i * 2.1, 0); k.group.visible = true; }
function setDown(x, z, base = mine.base || 0) { const k = job.keg; hold2(mine, 'barrel', false); if (!k) return; Object.assign(k, { x, z, base, house: mine.house || null, held: false }); k.group.position.set(x, base, z); k.group.visible = true; burst(V(x, base + .06, z), 0x9a8462, 6, 1.2); }
const nearestKeg = () => { let best = null; for (const k of kegs) if (!k.held && (!best || away(k.x, k.z) < away(best.x, best.z))) best = k; return best; };
const kegHere = () => { if (job.id !== 'beer' && job.id !== 'sorry') return null; const k = nearestKeg(); return k && k.group.visible && away(k.x, k.z) < 1.8 && (k.house || null) === (mine.house || null) && Math.abs(k.base - (mine.base || 0)) < 1 ? k : null; };

// ----- The medicine by the herbalist's door -----
let chest = null;
function chestOf() {
  if (chest) return chest; const glassy = (x, z, c, h = .2) => [dress(new THREE.CylinderGeometry(.045, .055, h, 8).translate(x, .42 + h / 2, z), c), dress(new THREE.CylinderGeometry(.018, .025, .07, 7).translate(x, .455 + h, z), c), dress(new THREE.CylinderGeometry(.024, .022, .035, 7).translate(x, .5 + h, z), 0x9a7040)];
  const m = prop([dress(box(.62, .4, .42).translate(0, .2, 0), 0x8a5f38, ['quilt', 2, 1]), dress(box(.68, .04, .48).translate(0, .41, 0), 0x6a4526), ...glassy(-.2, 0, 0x4f9a6a), ...glassy(0, .04, 0xc0453a, .25), ...glassy(.19, -.02, 0x4f7ab0, .16)]); m.visible = true;
  chest = new THREE.Group(); chest.add(m); chest.position.set(WORKSPOTS.herbs[0], 0, WORKSPOTS.herbs[1]); chest.visible = false; scene.add(chest); return chest;
}

// ----- The lanterns on the north road (only on this screen) -----
function dimRoad() {
  job.lamps.length = 0; lanterns.forEach((l, i) => { if (l.big || l.lane || l.tower || l.room || l.at.z > -54 || l.at.z < -82 || Math.abs(l.at.x) > 40 || l.at.y < -40) return; job.lamps.push(i); l.at.y -= 60; l.pool = -60; showLamp(l, i); });
}
const relightLamp = i => { const l = lanterns[i]; if (l.at.y < -40) { l.at.y += 60; l.pool = undefined; showLamp(l, i); } };
const lightRoad = () => { for (const i of job.lamps) relightLamp(i); };
const lampHere = () => { for (const i of job.lamps) if (away(lanterns[i].at.x, lanterns[i].at.z) < 1.7) return i; return -1; };

// ----- The goose -----
const goose = { x: 0, z: 0, base: 0, y: 0, house: null, walk4: true, heading: 0, speed: 0, phase: 0, alarm: 0, act: 'graze', until: 0, clock: 0, tired: 0, look: 0, stuck: 0, honk: 0, next: 3, neck: 0, fly: 0, group: null, shape: null };
let gooseShape = null, gooseMat = null;
function makeGoose() {                                 // one skinned mesh in the same pixels as the people
  const group = new THREE.Group(), bones = [], bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  const body = bone(group, 0, .37, 0), neck = bone(body, 0, .07, .2), throat = bone(neck, 0, .2, .02), head = bone(throat, 0, .19, .02), jaw = bone(head, 0, -.012, .045), wings = [-1, 1].map(s => bone(body, s * .115, .09, .12)), feet = [-1, 1].map(s => bone(body, s * .065, -.1, -.03));
  group.updateMatrixWorld(true);
  if (!gooseShape) {
    const pieces = [], white = 0xfaf7ee, down = 0xd8d2c4, orange = 0xe8842a;
    const add = (b, geo, color, other = b, weigh = () => 0, pattern) => {
      dress(geo, color, pattern); const p = geo.attributes.position, ids = [], w = []; for (let i = 0; i < p.count; i++) { const k = weigh(p.getX(i), p.getY(i), p.getZ(i)); ids.push(bones.indexOf(b), bones.indexOf(other), 0, 0); w.push(1 - k, k, 0, 0); }
      geo.applyMatrix4(b.matrixWorld); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); pieces.push(geo);
    };
    const along = (rings, seg = 14) => loft(rings.map(([z, w, h, y]) => [z, w, h, -y]), { seg, sub: 2 }).rotateX(Math.PI / 2), shade = (x, y) => y < -.03 ? down : white;
    add(body, along([[-.4, .012, .008, .11], [-.34, .06, .025, .085], [-.24, .105, .075, .04], [-.08, .145, .125, 0], [.08, .15, .135, -.012], [.19, .115, .115, .005], [.26, .06, .07, .035], [.285, .012, .015, .05]]), shade);
    add(neck, loft([[-.08, .075, .085, -.015], [0, .062, .07, 0], [.1, .047, .052, .012], [.23, .04, .043, .02]], { seg: 10 }), white, throat, (x, y) => smooth(y, .08, .2));
    add(throat, loft([[-.02, .04, .043, 0], [.1, .037, .04, .004], [.2, .04, .044, .016]], { seg: 10 }), white, head, (x, y) => smooth(y, .1, .19));
    add(head, along([[-.055, .012, .014, .012], [-.035, .04, .042, .014], [.01, .046, .05, .012], [.045, .034, .036, .002], [.065, .014, .014, -.004]], 12), white);
    add(head, along([[.04, .03, .026, .004], [.075, .025, .017, -.001], [.12, .019, .01, -.008], [.142, .006, .004, -.012]], 8), orange); add(head, at(oval(.019, .018, .017), 0, .026, .052), 0xd86f1c);      // the knob on the beak
    add(jaw, along([[-.01, .022, .009, -.004], [.05, .017, .007, -.008], [.088, .006, .003, -.008]], 8), 0xc9631a);
    for (const s of [-1, 1]) { add(head, at(oval(.009, .013, .013), s * .043, .024, .016), 0x14100e); add(head, at(box(.008, .009, .04), s * .045, .04, .018, .5, s * .25, 0), 0x8a8478); }      // an eye, and the brow that makes her so rude
    wings.forEach((w, i) => { const s = i ? 1 : -1; add(w, along([[-.44, .004, .008, .02], [-.36, .012, .03, .008], [-.22, .02, .06, -.015], [-.06, .028, .078, -.02], [.05, .02, .055, -.012], [.09, .004, .01, 0]], 10).translate(s * .012, 0, 0), (x, y, z) => z < -.3 ? 0xb9b2a4 : z < -.16 ? 0xe6e0d2 : white, w, () => 0, ['quilt', 1, 5]); });
    feet.forEach((f, i) => { add(f, new THREE.CylinderGeometry(.013, .015, .25, 6).translate(0, -.125, 0), orange); add(f, at(new THREE.CylinderGeometry(.012, .075, .16, 3).scale(1, 1, .16).rotateX(-Math.PI / 2 + .02).rotateY(Math.PI), 0, -.255, .045), orange); });
    gooseShape = mergeGeometries(pieces); gooseMat = bodyMaterial.clone(); gooseMat.onBeforeCompile = bodyMaterial.onBeforeCompile;
  }
  const mesh = new THREE.SkinnedMesh(gooseShape, gooseMat); group.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(V(0, .4, 0), .9); mesh.castShadow = true; mesh.layers.set(1);
  return { group, body, neck, throat, head, jaw, wings, feet };
}
// s: speed, phase, neck (-1 stretched out low, 0 easy, 1 up and staring, 2 down in the grass), fly (wings, 0 to 1), honk (seconds left)
function poseGoose(o, s, dt, time) {
  const walk = smooth(s.speed, .05, .6), run = smooth(s.speed, 2, 4), w = Math.sin(s.phase), up = clamp(s.neck, 0, 1) * (s.neck > 1 ? 2 - s.neck : 1), graze = clamp(s.neck - 1, 0, 1), low = clamp(-s.neck, 0, 1), call = s.honk > 0 ? 1 : 0;
  o.body.rotation.set(-.12 * up + run * .12 + graze * .22, Math.sin(time * 17) * .1 * smooth(Math.sin(time * .7 + 1), .9, 1) * (1 - run), w * .13 * walk); o.body.position.y = .37 + Math.abs(w) * .02 * walk;
  o.neck.rotation.set(-.3 + .62 * (1 - up) * (1 - graze) * .5 + graze * 1.75 + low * 1.15 + Math.sin(s.phase * 2) * .07 * walk - call * .1, Math.sin(time * .8) * .25 * (1 - run) * (1 - graze), -w * .08 * walk);
  o.throat.rotation.set(.12 - .3 * (1 - up) * (1 - graze) + graze * .5 + low * .25, 0, 0); o.head.rotation.set(.15 - graze * .25 - low * 1.05 - call * .25 + graze * Math.sin(time * 8) * .12, Math.sin(time * 1.4) * .3 * (1 - up) * (1 - run), 0); o.jaw.rotation.x = call * (.45 + Math.sin(time * 30) * .15);
  const beat = Math.sin(time * (26 - s.fly * 3)); for (let i = 0; i < 2; i++) { const e = i ? 1 : -1; o.wings[i].rotation.set(0, e * -s.fly * 1.25, e * s.fly * (.35 + beat * .8)); o.feet[i].rotation.x = s.dangle ? .5 + Math.sin(time * 9 + i * 3) * .5 : Math.sin(s.phase + i * Math.PI) * (.5 * walk + .35 * run); }
}
const honk = (a, loud = .6) => { a.honk = .32; peal('quack', loud * nearness(a.x, a.z, 32), .52 + Math.random() * .07); };
const feathers = (x, z, n) => burst(V(x, (mine.base || 0) + 1, z), 0xf6f2e8, n, 1.5);
function hideGoose([x, z]) {
  if (!goose.group) { goose.shape = makeGoose(); goose.group = goose.shape.group; scene.add(goose.group); } let X = x, Z = z; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.3, r = Math.random() * 5; if (clearOfAll(x + Math.cos(a) * r, z + Math.sin(a) * r, .6)) { X = x + Math.cos(a) * r; Z = z + Math.sin(a) * r; break; } }
  Object.assign(goose, { x: X, z: Z, base: 0, act: 'graze', alarm: 0, until: 2, tired: 0, speed: 0, heading: Math.random() * 6.3, next: 2, fly: 0, neck: 2 }); goose.group.visible = true;
}
function freeGoose(x, z) { hold2(mine, 'goose', false); if (!goose.group) return; Object.assign(goose, { x, z, base: 0, act: 'flee', until: 1.6, alarm: 1, way: mine.heading + 1, speed: 3 }); goose.group.visible = true; feathers(x, z, 12); }
function updateGoose(dt, time) {
  const g = goose; if (!g.group?.visible) return; const d = away(g.x, g.z), home = g.act === 'home', [cx, cz] = job.id === 'goose' && job.place || [g.x, g.z];
  if (home && ((g.clock -= dt) < 0 && d > 30 || d > 70)) { g.group.visible = false; return; }
  if (d > 60) { g.group.position.set(g.x, 0, g.z); return; }
  let want = 0, to = g.heading, neck = 0, fly = 0; g.until -= dt; g.next -= dt; g.honk -= dt;
  if (home) {                                          // back into the pond, with a few last words
    const p = PONDS[0], a = time * .12, X = p.x + 2.6 + Math.cos(a) * 1.2, Z = p.z + Math.sin(a) * 1.8, q = Math.hypot(X - g.x, Z - g.z); g.wet = inside(p, g.x, g.z, .1); want = q > .4 ? g.wet ? .5 : 1.1 : .15; to = Math.atan2(X - g.x, Z - g.z); if (g.next < 0) { honk(g, .5); g.next = 6 + Math.random() * 7; }
  } else if (g.act === 'flee') {
    want = (4.7 - g.tired) * (g.until < .5 ? .6 : 1); neck = -1; fly = 1; if (Math.hypot(g.x - cx, g.z - cz) > 12) g.way = Math.atan2(cx - g.x, cz - g.z) + (g.x + g.z > cx + cz ? .7 : -.7); to = g.way + Math.sin(time * 5) * .4; if (g.next < 0) { honk(g, .8); g.next = .55; }
    if (g.stuck > .35 && d < 2.2 && !(g.bit > time)) { g.bit = time + 3; push(mine, g, 2.4, 4); peal('hit', .25, 1.6); feathers(g.x, g.z, 8); tell('Ow! She bit you'); g.way += 2.4; g.until = 1.4; }
    if (g.stuck > .35) { g.way += 1.9; g.stuck = 0; } if (g.until < 0) { g.act = 'graze'; g.alarm = .2; g.until = 2; g.tired = Math.min(1.5, g.tired + .22); g.heading += Math.PI; }
  } else {                                             // how much she minds you: running is worst, standing still calms her
    const seen = Math.abs(angleGap(Math.atan2(mine.x - g.x, mine.z - g.z), g.heading)) < 1.15, s = mine.speed, quick = s > 2.3 && d < 10 ? 2.6 : s > .4 ? d < 2.6 ? seen ? .95 : .3 : d < 6 && seen ? .55 : -.3 : -.7; g.alarm = clamp(g.alarm + quick * dt, 0, 1);
    if (g.alarm > .35) { neck = 1; to = Math.atan2(mine.x - g.x, mine.z - g.z) + .5; g.act = 'watch'; if (g.next < 0) { honk(g, .7); g.next = 1.6; } } else if (g.act === 'watch' && g.alarm < .15) { g.act = 'graze'; g.until = 3; to = g.heading += 1.9; }
    if (g.alarm >= 1) { g.act = 'flee'; g.until = 2.1; g.way = Math.atan2(g.x - mine.x, g.z - mine.z) + (Math.random() - .5); g.next = 0; g.stuck = 0; }
    else if (g.act === 'graze') { neck = 2; if (g.until < 0) { g.act = 'walk'; g.until = 1.5 + Math.random() * 2; g.way = Math.hypot(g.x - cx, g.z - cz) > 6 ? Math.atan2(cx - g.x, cz - g.z) : Math.random() * 6.3; } } else if (g.act === 'walk') { want = .6; to = g.way; if (g.until < 0) { g.act = 'graze'; g.until = 3 + Math.random() * 4; } }
    if (g.next < 0) { honk(g, .9); g.next = 3.5 + Math.random() * 4; }
  }
  g.speed += (want - g.speed) * Math.min(1, dt * 7); g.heading += clamp(angleGap(to, g.heading), -dt * (want > 2 ? 9 : 3), dt * (want > 2 ? 9 : 3)); const X = g.x, Z = g.z; g.x += Math.sin(g.heading) * g.speed * dt; g.z += Math.cos(g.heading) * g.speed * dt; if (!home) collide(g);
  g.stuck = want > 1 && Math.hypot(g.x - X, g.z - Z) < g.speed * dt * .55 ? g.stuck + dt : Math.max(0, g.stuck - dt * .5); g.phase += dt * (3 + g.speed * 5) * (g.speed > .05 ? 1 : 0); const k = Math.min(1, dt * 8); g.neck += (neck - g.neck) * k; g.fly += (fly - g.fly) * k;
  g.group.position.set(g.x, home && g.wet ? WATER - .2 : 0, g.z); g.group.rotation.y = g.heading; poseGoose(g.shape, g, dt, time);
}

// ----- How a body carries them -----
POSES.push((a, dt, time) => {
  const held = (a.holds || 0) & (HOLDS.barrel | HOLDS.goose); if (!held && !(a.loadUp > 0)) return; const u = a.model.userData, l = a.load ||= { speed: 0, phase: 0, neck: 0, fly: 0, honk: 0, next: 2, dangle: true, what: 0, fuss: 0 }; if (held) l.what = held;
  a.loadUp = clamp((a.loadUp || 0) + (held ? 4.5 : -6) * dt, 0, 1); const w = smooth(a.loadUp, 0, 1), beer = l.what & HOLDS.barrel; a.idle = 0;
  if (beer && !u.keg) { u.keg = newKeg(); u.torso.add(u.keg); u.keg.position.set(-.27, .69, .05); u.keg.rotation.set(Math.PI / 2 - .1, 0, .16); } if (!beer && !u.bird) { u.bird = makeGoose(); u.torso.add(u.bird.group); u.bird.group.position.set(-.285, -.27, .1); u.bird.group.rotation.set(-.18, .2, -.1); }
  if (u.keg) u.keg.visible = !!(held & HOLDS.barrel); if (u.bird) u.bird.group.visible = !!(held & HOLDS.goose);
  if (beer) {                                          // on the right shoulder; the left hand helps, unless it holds a torch
    u.torso.rotation.z += .1 * w; u.torso.rotation.y *= 1 - .6 * w; u.torso.rotation.x += .1 * w; u.head.rotation.z += .2 * w; u.head.rotation.y += .12 * w; reach(u.arms[0], -1, V(-.43, .74, .27), w, 1.2); grip(u.arms[0], -1, null, .25 * w);
    if (!(a.torchUp > .1)) { reach(u.arms[1], 1, V(-.1, .72, .33), w, .7); grip(u.arms[1], 1, null, .2 * w); } return;
  }
  reach(u.arms[0], -1, V(-.2, .1, .31), w, 1.5); grip(u.arms[0], -1, null, .5 * w); u.torso.rotation.z -= .05 * w; if (!held) return;
  l.next -= dt; l.honk -= dt; l.fuss -= dt; if (l.next < 0) { l.next = 2.5 + Math.random() * 4; honk(l0(l, a), .8); if (Math.random() < .55) { l.fuss = 1.1; burst(V(a.x, (a.base || 0) + 1.1, a.z), 0xf6f2e8, 5, 1.3); } }
  const k = Math.min(1, dt * 9); l.fly += ((l.fuss > 0 ? .8 : 0) - l.fly) * k; l.neck += ((l.fuss > 0 ? 1 : .35) - l.neck) * k; if (l.fuss > 0 && !(a.torchUp > .1)) { reach(u.arms[1], 1, V(-.12, .22, .38), Math.min(1, l.fuss * 3) * w); } poseGoose(u.bird, l, dt, time);
});
const l0 = (l, a) => { l.x = a.x; l.z = a.z; return l; };
// Something made you lose it: a blow, water, wings, or being suddenly somewhere else.
function lose(x, z, base, gone, why) {
  if (holding(mine, 'barrel')) { setDown(x, z, base); peal('land', .5, .7); if (gone) { homeKeg(job.keg); job.step = 0; } tell(gone ? 'The barrel is gone. There are more at the Old Farm' : why || 'You dropped the barrel'); }
  if (holding(mine, 'goose')) { hold2(mine, 'goose', false); job.step = 0; job.told = 0; if (gone || !goose.group || Math.abs(base) > 1 || mine.house) { job.place = GOOSELAND[Math.floor(Math.random() * GOOSELAND.length)]; hideGoose(job.place); tell('The goose flew off. She was seen ' + job.place[2]); } else { job.place = [x, z, 'where you lost her']; freeGoose(x, z); honk(goose, 1); tell('The goose got away!'); } }
}

// ----- What is written on the screen -----
const jobStyle = document.createElement('style'); jobStyle.textContent = `
  #quest{position:fixed;left:max(12px,env(safe-area-inset-left));top:12px;z-index:2;max-width:min(290px,36vw);padding:7px 14px 8px 12px;font:17px/1.22 Fell,Georgia,serif;color:#f3e6c6;background:rgba(24,14,7,.7);border-left:3px solid #e0b45a;border-radius:3px;pointer-events:none}
  #quest b{display:block;font-weight:400;font-size:15px;color:#ffcf73;letter-spacing:.03em} #quest i{font-style:normal;color:#ffcf73;white-space:nowrap} #quest.done{border-color:#9fce7a} #quest.done b{color:#c5e8a4} #quest.hurry i{color:#ff9a6a}
  #goal{position:fixed;left:0;top:0;z-index:1;pointer-events:none;text-align:center;font:16px Fell,Georgia,serif;color:#ffe7ae;text-shadow:0 1px 3px #000,0 0 8px #000;opacity:.92} #goal s{display:block;width:13px;height:13px;margin:0 auto 5px;background:#ffcf73;border:2px solid #4a2a10;transform:rotate(45deg);box-shadow:0 0 12px 3px rgba(255,190,90,.55)} #goal.edge s{border-radius:50% 50% 50% 0}
  body.menu #quest,body.menu #goal,body.vision #quest,body.vision #goal,body.seated #quest,body.seated #goal{visibility:hidden} body.touch #quest{font-size:15px;max-width:min(240px,31vw);padding:5px 10px 6px 9px} body.touch #quest b{font-size:13px}`; document.head.append(jobStyle);
const jobLine = Object.assign(document.createElement('div'), { id: 'quest', hidden: true }), jobMark = Object.assign(document.createElement('div'), { id: 'goal', hidden: true }), lineParts = ['b', 'span', 'i'].map(t => document.createElement(t)), markParts = [document.createElement('s'), document.createElement('span')];
jobLine.setAttribute('role', 'status'); jobLine.append(...lineParts); jobMark.append(...markParts); document.body.append(jobLine, jobMark);
let lineClock = 0; const goalAt = V(0, 0, 0), metres = d => (d > 60 ? Math.round(d / 5) * 5 : Math.round(d)) + ' m', NOWHERE = { text: '' };
function showJob(dt) {
  const on = !!job.id && !job.paused, done = !job.id && job.doneFor > 0; show2(jobLine, 'hidden', MAP.open || !on && !done); const goal = on ? JOBS[job.id].goal() : NOWHERE; job.goal = goal; if (done) job.doneFor -= dt;
  const here = goal.x !== undefined, d = here ? away(goal.x, goal.z) : 0, hidden3 = !here || mine.cave || mine.dive || d < 1.6 || MAP.open || nukeShow.on; show2(jobMark, 'hidden', hidden3);
  if (on || done) {
    show2(lineParts[0], 'text', on ? JOBS[job.id].name : job.doneName); show2(lineParts[1], 'text', on ? goal.text + ' ' : 'Done! '); show2(lineParts[2], 'text', done ? job.done : (here && d > 4 ? metres(d) : '') + (job.id === 'herbs' && job.step && job.clock > 0 ? ' · ' + clockOf(job.clock) : ''));
    if ((lineClock -= dt) < 0) { lineClock = .5; jobLine.className = done ? 'done' : job.id === 'herbs' && job.step && job.clock < 30 ? 'hurry' : ''; let top = 12; for (const id of ['fps', 'party', 'ear']) { const r = $(id)?.getBoundingClientRect(); if (r?.height && r.left < 200 && r.top < 200) top = Math.max(top, r.bottom + 8); } show2(jobLine, 'top', Math.round(top) + 'px'); }      // below whatever else is up there
  }
  if (hidden3) return; const base = goal.y ?? (goal.x < -80 && goal.x > VALE.edge ? groundAt(goal.x, goal.z) : 0), p = onScreen(goalAt.set(goal.x, base + 2.5, goal.z)), W = innerWidth, H = innerHeight, back = p.z > 1; let x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H;
  if (back) { x = W - x; y = H - 40; } const left = 30, right = W - 34, top = touching ? 130 : 96, low = H - (touching ? 120 : 130), edge = back || x < left || x > right || y < top || y > low; if (back) { const k = Math.max(Math.abs(x - W / 2) / (W / 2), .001); if (k < 1) x = W / 2 + (x - W / 2) / k; }
  x = clamp(x, left, right); y = clamp(back ? H * .6 : y, top, low); show2(markParts[1], 'text', metres(d)); if (jobMark.edge !== edge) { jobMark.edge = edge; jobMark.classList.toggle('edge', edge); } if (edge) show2(markParts[0], 'transform', `rotate(${x <= left ? 45 : x >= right ? 225 : y <= top ? 135 : -45}deg)`); else show2(markParts[0], 'transform', 'rotate(45deg)');
  show2(jobMark, 'transform', `translate(-50%,-50%) translate(${Math.round(x)}px,${Math.round(y)}px)`);
}
function questMark(g, X, Y, time) {                    // on the map
  const q = job.id && !job.paused && job.goal; if (!q || q.x === undefined) return; const x = X(q.x), y = Y(q.z), r = 20 + Math.sin(time * 4) * 3;
  g.lineJoin = 'round'; if (job.id === 'goose' && !job.step) { g.strokeStyle = 'rgba(163,60,14,.85)'; g.lineWidth = 5; g.setLineDash([12, 9]); g.beginPath(); g.arc(x, y, 44, 0, 6.3); g.stroke(); g.setLineDash([]); }
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.closePath(); g.lineWidth = 8; g.strokeStyle = '#f3e4bd'; g.stroke(); g.fillStyle = '#d98a12'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#3a1c05'; g.stroke();
}

// ----- Every frame -----
EACH.push((dt, time) => {
  const L = job.last;
  if (doomsday.ruined) { if (job.id) { if (laden(mine)) { hold2(mine, 'barrel', false); hold2(mine, 'goose', false); } dropJob(true); } for (const k of kegs) k.group.visible = false; if (goose.group) goose.group.visible = false; if (chest) chest.visible = false; job.doneFor = 0; showJob(dt); return; }
  if (laden(mine)) {
    const x = L[0], z = L[1], jumped = Math.hypot(mine.x - x, mine.z - z) > 6;
    if (hideGame.phase) lose(x, z, L[2], false, 'The barrel must wait'); else if (jumped) lose(x, z, L[2], false, 'You left the barrel behind');
    else if (mine.swim || mine.dive || mine.fall || mine.cave || inVale(mine)) lose(x, z, 0, true); else if (mine.fly || mine.might || mine.drawn || mine.ride || mine.down > 0 || mine.hp < job.hp - .5) lose(mine.x, mine.z, mine.base || 0, false);
  }
  L[0] = mine.x; L[1] = mine.z; L[2] = mine.base || 0; job.hp = mine.hp; job.paused = hideGame.phase > 0;
  if (goose.group && hideGame.phase) goose.group.visible = false; else if (job.id === 'goose' && !job.step && goose.group) goose.group.visible = true;
  if (job.id && !job.paused && !menu) JOBS[job.id].tick?.(dt);
  if (job.id !== 'beer' && job.id !== 'sorry') for (const k of kegs) if (k.group.visible && away(k.x, k.z) > 45) k.group.visible = false;      // tidied away when nobody looks
  if (chest?.visible && job.id !== 'herbs' && away(...WORKSPOTS.herbs) > 40) chest.visible = false;
  if (!job.paused) updateGoose(dt, time); showJob(dt);
  if (!SAVE.toldWork && !menu && !hideGame.phase && !seat && !job.id) for (const b of BOARDS) if (away(b[0], b[1]) < 5.5) { save('toldWork', 1); tell('There is work for you on the notice board'); break; }
});
