// ---------- The people of the east, and how a hundred and fifty people fit into one game ----------
// Towns push their people into FOLK (02cc-east.js); here they join `npcs`, in the same order for everybody (the network sends the number).
// What makes that possible on a small computer:
//   A body is made only when somebody is about to see it (n.model makes it when first asked for), a few a second, and thrown away again far off.
//   At most BODIES bodies are drawn, and of the people of the east only the FULLFOLK nearest (four, if they stand right by you or are in trouble). Everybody else in sight is a small figure; all the small figures together are one draw.
//   Whoever is far from every player sleeps: once a second they are moved along their round, without thinking, so they are at a likely place when you come.
const BODIES = 14, FULLFOLK = 2, KEPT = 34, SMALLAT = 32, WAKE = 92, DOZE = 104;      // bodies drawn, bodies kept, metres
const awake = [], wild = [];                          // everybody but the sleepers; monsters on the loose. Made afresh every frame by stepPeople()

// ----- Who they are -----
const GIVEN = {
  f: 'Adela,Alma,Avice,Beatrix,Berta,Bettris,Cate,Clemence,Constance,Dora,Edony,Ela,Ella,Emma,Estrild,Eva,Felice,Flora,Frida,Gerda,Gunnora,Hawise,Helga,Hester,Ida,Idony,Ingrid,Ivy,Jocosa,Judith,Juliana,Lettice,Linnet,Lora,Mabel,Magda,Margery,Merle,Mildred,Nesta,Nora,Olive,Orva,Petra,Quenilda,Reina,Rohese,Sibyl,Sunniva,Tilda,Thea,Ursula,Wenna,Wilma,Winifred,Ysolt,Yvette'.split(','),
  m: 'Aelred,Albin,Arnold,Baldwin,Barnaby,Basil,Bennet,Berold,Blaise,Bram,Brand,Conrad,Corwin,Crispin,Denis,Drogo,Dunstan,Edgar,Edric,Egbert,Elias,Emery,Ernald,Everard,Fabian,Felix,Finn,Fulk,Gerard,Gervase,Giles,Gilbert,Gregor,Guy,Harold,Herbert,Hubert,Hugh,Ivo,Jasper,Jerome,Joss,Kenric,Lambert,Laurence,Lewin,Magnus,Miles,Nicol,Norris,Odo,Oliver,Orson,Osric,Oswin,Otto,Pascal,Ranulf,Reynold,Roger,Roland,Rowan,Rufus,Sampson,Sayer,Silas,Stephen,Swithin,Theobald,Thurstan,Tobias,Ulric,Valentine,Vincent,Walter,Warin,Wilfred,Wymond'.split(',')
};
const LIVES = {                                        // what is told of them when they are gone. $ is He or She, % is his or her
  guard: ['$ had the night watch, and never once fell asleep.', '$ gave % supper to the gate cat every evening.', '$ was saving for a small house by the river.', '$ had just taught % son to whistle.'],
  baker: ['% oven is still warm.', '$ got up at three every morning of % life.'], butcher: ['$ always gave the bones to the dogs.', '% shop smelled of sage and smoke.'], innkeeper: ['$ never sent anybody away in the rain.', '$ knew everybody\'s song, and sang it badly.'],
  priest: ['$ would have prayed for you.'], groom: ['The horses will stand at the gate and wait.', '$ slept in the straw when a mare was ill.'], noble: ['All that gold, and nobody to leave it to.', '$ was afraid of the dark, and told no one.'],
  trader: ['$ always put one more in the bag.', '% scales were the only honest ones in the market.'], farmer: ['The field is half done.', '$ could smell rain a day before it came.'], traveller: ['$ was halfway home.', 'Somebody has set a place for % supper.', '$ had a letter to bring. It will not arrive.'],
  '': ['$ had left the kettle on the fire.', '$ was going to mend the roof before winter.', '$ owed nobody anything.', '$ planted a pear tree this spring.', '$ laughed at % own jokes, and so did everyone else.', '$ was on the way to see a new grandchild.', '$ had never seen the sea, and spoke of it often.', '$ kept bees, and told them everything.', '$ had a sweet tooth and four teeth left.', '$ was the best dancer in the street.', '$ had made up with % brother only yesterday.', '$ always waved first.']
};
const PLACENAME = Object.fromEntries(Object.entries(MARCH.sites).map(([k, s]) => [k, s.name]));
const folkWoman = l => l.style === 'woman' || !!l.soft || l.wear === 'gown';
function tradeName(f) {                                // the word after the name
  const does = t => f.stops.some(s => s[0] === t), town = PLACENAME[f.place]?.replace(/^The /, '');
  return { guard: town ? town + ' guard' : 'road guard', baker: 'baker', butcher: 'butcher', innkeeper: 'innkeeper', priest: 'priest', groom: 'groom', noble: '', traveller: 'traveller', pedlar: 'pedlar' }[f.role] ?? (does('sell') ? 'stallholder' : does('hoe') ? 'farmer' : does('chop') ? 'woodcutter' : f.look.age ? '' : town && f.stops.length % 2 ? 'of ' + town : '');
}

// ----- A body that is made when it is needed -----
const standTool = on => ({ visible: !!on });           // holds the place of a broom or a basket while there is no hand to hold it
function dressPerson(n) {
  const model = makeCharacter({ ...n.look, npc: true }), u = model.userData; n.body = model; n.bodyAt = wind.value;
  for (const name of Object.keys(n.tools)) if (own(TOOLS, name)) {
    const t = TOOLS[name](), was = n.tools[name]; (name === 'bucket' ? u.arms[1].wrist : u.torso).add(t); if (name === 'basket') t.position.set(.21, -.05, .25);
    t.visible = was.visible; n.tools[name] = t; if (n.tool === was) n.tool = t;
  }
  n.adorn?.(model, u);                                 // hook: wonders
  n.group.add(model); if (n.charred) u.body.material.color.setRGB(.1, .085, .08); return model;
}
function undressPerson(n) {                            // only somebody whole, alive and far away
  for (const name of Object.keys(n.tools)) if (own(TOOLS, name)) { const was = n.tools[name], t = n.tools[name] = standTool(was.visible); if (n.tool === was) n.tool = t; }
  undress(n); n.body = null;
}
function addPerson(f) {
  const { x, z } = f, role = f.role || '', look = role === 'guard' ? { ...f.look, armed: true } : f.look, stops = f.stops.map(s => TASKS[s[0]] && !(s[0] === 'inside' && !houseAt(s[1], s[2])) ? s : ['look', ...s.slice(1)]), woman = folkWoman(look);      // no house at that door: stand there instead
  const n = makeActor(null, { look, x, z, stops, stop: 0, armed: !!look.armed || role === 'guard', vx: 0, vz: 0, wait: 0, quiet: 0, talk: 0, stare: 0, max: 70, hp: 70, cool: 1, scared: 0, calm: 0,
    stun: 0, plan: 'circle', side: rand() < .5 ? -1 : 1, brave: between(.3, .75), voice: f.voice ?? rand() * 6, gaze: 0, taskFor: 0, stuck: 0, task: null, carry: null, folk: true, place: f.place || '', role, body: null, asleep: true, due: rand(), woman });
  delete n.model; Object.defineProperty(n, 'model', { get: () => n.body || dressPerson(n), configurable: true });
  n.pace = f.pace || between(.95, 1.25); n.tools = {}; n.vox = (woman ? 'f' : 'm') + (look.beard === 2 ? 1 : 1 + npcs.length % 3); if (role === 'priest') n.holy = true;
  for (const s of stops) for (const name of [TASKS[s[0]].tool, s[5]]) if (name && Object.hasOwn(TOOLS, name)) n.tools[name] ||= standTool(false); else if (name && name === s[5]) s[5] = undefined;
  if (n.armed && look.style === 'guard') n.tools.hood = standTool(false);      // the law asks for it; never worn, the scaffold is far away
  n.group.position.set(x, 0, z); n.group.visible = false; scene.add(n.group); npcs.push(n); return n;
}

// ----- Travellers: a few who walk the long roads, there and back -----
const onRoad = (name, back) => { const p = EAST_ROADS.find(r => r.name === name).path; return back ? [...p].reverse() : p; };
function wander(path, side = .7, step = 5) {           // `pass` stops every ten metres, a little to the right of the middle
  const out = []; for (let i = 0; i < path.length; i += step) { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.push(['pass', near2f(path[i][0] - (b[1] - a[1]) / l * side), near2f(path[i][1] + (b[0] - a[0]) / l * side)]); } return out;
}
const near2f = v => Math.round(v * 100) / 100;
const TRAVELLERS = [];
aside(1402, () => {
  // who, the roads one after the other, what they carry, a rest on the way
  const walk = (look, role, roads, { carry, side = .7, from = 0, pace, voice } = {}) => {
    const there = roads.flatMap(([r, back]) => onRoad(r, back)), rest = (p, t) => { const [x, z] = p[p.length - 1], q = p[p.length - 4]; return ['look', x, z, Math.atan2(x - q[0], z - q[1]), t]; };
    const back = [...there].reverse(), stops = [...wander(there, side), rest(there, 14), ...wander(back, side), rest(back, 9)]; if (carry) stops.forEach(s => { if (s[0] === 'pass') { s[3] = s[4] = 0; s[5] = carry; } });
    const i = Math.floor(from * stops.length) % stops.length, turned = [...stops.slice(i), ...stops.slice(0, i)]; TRAVELLERS.push({ place: 'road', look, role, x: turned[0][1], z: turned[0][2], stops: turned, pace, voice });
  };
  const cape = (skin, hair, coat, accent, more) => ({ style: 'wanderer', skin, hair, coat, accent, hose: 0x4a4034, ...more });
  walk({ style: 'man', skin: 0xc99a70, hair: 0x6a4a30, beard: 2, coat: 0x6a4a5a, accent: 0xc9a23c, hose: 0x4a3f34, hat: 'cap', apron: 0xb5a27c, scale: 1.03 }, 'pedlar', [['The East Road']], { carry: 'basket', from: .12 });
  walk({ ...GUARDS[1], skin: 0xc58f6a, hair: 0x4a3222, accent: 0x8a2a20, accent2: 0xd8c79a }, 'guard', [['The East Road']], { from: .36 });
  walk({ style: 'woman', skin: 0xd8a582, hair: 0x6b3f22, coat: 0x4f6a7a, accent: 0xb8543e, apron: 0xe0d6bc, kerchief: 0xd8c48a }, 'traveller', [['The East Road']], { carry: 'basket', from: .71 });
  walk(cape(0xa8714c, 0x2a1c14, 0x7a6a4c, 0x4f6b3a), 'traveller', [['City road']], { from: .3 });
  walk({ style: 'woman', skin: 0xe0b08e, hair: 0xc07a3a, bun: true, coat: 0x8a4a5a, accent: 0xc9b48a }, 'traveller', [['City road'], ['Hall road']], { from: .6 });
  walk({ style: 'man', skin: 0xb97f58, hair: 0x2c1c14, beard: 1, coat: 0xa8a070, accent: 0x7a2f2a, hose: 0x5a4a34, hat: 'straw', rolled: true }, 'traveller', [['Mill road']], { carry: 'bucket', from: .2 });
  walk({ style: 'woman', skin: 0x9a6846, hair: 0x201612, coat: 0x5b7a4a, accent: 0xd8ccb0, apron: 0xcfc3a2, kerchief: 0xc8d0b0 }, 'traveller', [['Mill road']], { carry: 'basket', from: .65 });
  walk(cape(0xdcb090, 0xb9b4aa, 0x5a5a6a, 0x3a4a5a, { beard: 2, age: 1 }), 'traveller', [['North road']], { from: .25, side: .5, pace: .98, voice: 0 });
  walk(cape(0xd0a07c, 0x8a8580, 0x6b6f5a, 0x55306a, { beard: 1, age: 1 }), 'traveller', [['North road']], { from: .25, side: 1.35, pace: .98, voice: Math.PI });      // two old friends side by side
  walk({ style: 'man', skin: 0xd6a283, hair: 0xa86a32, coat: 0x39566b, accent: 0xb08a4a, hose: 0x4a4038, hat: 'cap' }, 'traveller', [['South road']], { from: .5 });
  walk(cape(0xc58a62, 0x33211a, 0x8c4a30, 0x2c625a, { beard: 1 }), 'traveller', [['Forest road']], { from: .4 });
  walk({ style: 'woman', skin: 0xa06c48, hair: 0x1e1410, coat: 0x44603a, accent: 0x8a6a3a, kerchief: 0x9a8a5a }, 'traveller', [['Fell track']], { carry: 'basket', from: .15, side: .4 });
  walk({ style: 'man', skin: 0xe0b48e, hair: 0x5a4030, beard: 2, coat: 0xc0a878, accent: 0x3a5a6a, hose: 0x5c4c38, hat: 'straw' }, 'traveller', [['Barley road']], { carry: 'basket', from: .3 });
  walk({ style: 'man', skin: 0xcf9b78, hair: 0x3a241a, coat: 0x2f4a7a, accent: 0xd8ccb0, hose: 0x3a3440, hat: 'cap', scale: 1.04 }, 'traveller', [['Hall lane'], ['City road']], { from: .8, pace: 1.35 });      // somebody with a message
});

// Everybody joins in, with a name of their own and people who will miss them.
aside(1401, () => {
  const all = [...FOLK, ...TRAVELLERS], first = npcs.length, used = { f: 0, m: 0 }; for (const f of all) addPerson(f);
  all.forEach((f, i) => {
    const n = npcs[first + i], g = n.woman ? 'f' : 'm', list = GIVEN[g], k = used[g]++, given = list[(k * 17 + 5) % list.length], trade = tradeName(f), lives = LIVES[Object.hasOwn(LIVES, f.role || '') && f.role || (n.stops.some(s => s[0] === 'sell') ? 'trader' : n.stops.some(s => s[0] === 'hoe') ? 'farmer' : f.role === 'pedlar' ? 'trader' : '')];
    const name = f.name || (f.role === 'priest' ? (n.woman ? 'Mother ' : 'Father ') : f.look.age && !f.role ? 'Old ' : k >= list.length && !trade.startsWith('of ') ? 'Young ' : '') + given + (trade ? (trade.startsWith('of ') ? ' ' : ', ') + trade : ''), word = (n.woman ? { $: 'She', '%': 'her' } : { $: 'He', '%': 'his' });
    const life = f.life || lives[i * 7 % lives.length].replace(/[$%]/g, c => word[c]).replace(/^\p{Ll}/u, c => c.toUpperCase());
    const near = all.map((o, j) => [j, o.place === f.place && j !== i && o.role !== 'priest' ? Math.hypot(o.x - f.x, o.z - f.z) : Infinity]).filter(e => e[1] < 60).sort((a, b) => a[1] - b[1]).slice(0, 2).map(e => first + e[0]);
    n.who = [name, life, near];                        // 19a-feelings.js reads it like its own list
  });
});

// ----- The small figures: everybody too far off, or too many, to be drawn in full -----
// One shape holds the parts of all kinds of people. A table with one row per person says which parts they wear, and in which colours; arms and legs move in the shader.
const WEAR = ['robe', 'tunic', 'cap', 'straw', 'veil', 'helmet', 'apron', 'pinny', 'bun', 'beard', 'surcoat', 'braid', 'hood', 'cloak', 'legs'].reduce((o, k, i) => (o[k] = i + 1, o), {});
const DYES = ['skin', 'coat', 'accent', 'hose', 'hair', 'apron', 'veil', 'leather', 'second', 'steel', 'straw', 'linen', 'flags'], dyeAt = Object.fromEntries(DYES.map((k, i) => [k, i]));
let throng = null;
function makeThrong() {
  const list = [], add = (g, dye, joint = 0, wear = 0, shade = () => 1) => {      // joint: 1, 2 legs, 3, 4 arms, 5 skirts
    const p = g.attributes.position, part = []; for (let i = 0; i < p.count; i++) part.push(dyeAt[typeof dye === 'function' ? dye(p.getX(i)) : dye], joint, WEAR[wear] || 0, shade(p.getY(i)));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4)); g.morphAttributes = {}; list.push(g);
  }, L = (rings, seg = 8, more) => loft(rings, { seg, sub: 1, ...more }), low = (a, b, k) => y => k + (1 - k) * smooth(y, a, b);
  add(L([[.86, .1, .085], [.95, .15, .105], [1.08, .134, .092], [1.27, .172, .12, .006], [1.42, .19, .096], [1.48, .13, .075, -.008], [1.52, .05, .05, -.008]]), 'coat');
  add(L([[1.47, .062, .06, -.006], [1.58, .052, .056]], 6), 'skin', 0, 0, () => .85);
  add(L([[1.556, .03, .036, .03], [1.59, .056, .066, .018], [1.65, .074, .09, .004], [1.72, .08, .1, -.004], [1.79, .066, .084, -.01], [1.83, .02, .03, -.01]]), 'skin'); add(at(box(.02, .034, .03), 0, 1.655, .1), 'skin', 0, 0, () => .9);
  for (const s of [-1, 1]) add(at(box(.026, .014, .012), s * .031, 1.692, .088), 'leather', 0, 0, () => .3);      // eyes
  add(L([[1.6, .078, .05, -.05], [1.66, .092, .092, -.03], [1.74, .092, .108, -.016], [1.8, .08, .096, -.014], [1.85, .02, .03, -.012]], 9, { gap: y => y < 1.77 ? 1.05 : .12 }), 'hair');
  add(L([[1.505, .014, .012, .075], [1.55, .044, .036, .058], [1.61, .068, .05, .046], [1.64, .076, .04, .02]], 7), 'hair', 0, 'beard');
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const x = s * .095; add(L([[.08, .046, .05, -.004, x], [.3, .064, .078, -.018, x], [.48, .056, .062, 0, x], [.72, .078, .084, 0, x], [.95, .07, .08, 0, x * .9]], 6), 'hose', 1 + i, 0, low(.05, .4, .75)); add(at(box(.1, .09, .25), x, .05, .055), 'leather', 1 + i, 0, () => .8); add(L([[.08, .052, .058, -.004, x], [.2, .056, .062, -.006, x]], 6), 'leather', 1 + i);
    add(L([[.86, .036, .041, .01, s * .252], [1.04, .05, .054, 0, s * .243], [1.3, .058, .064, 0, s * .22], [1.42, .066, .07, 0, s * .2], [1.475, .02, .03, 0, s * .165]], 6), 'coat', 3 + i, 0, y => .92 + .08 * Math.sign(y - 1.1)); add(at(oval(.026, .062, .042), s * .252, .8, .016), 'skin', 3 + i); add(L([[.845, .036, .041, .012, s * .252], [.878, .039, .044, .01, s * .25]], 6), 'linen', 3 + i, 'pinny');
    add(L([[1.36, .076, .084, 0, s * .212], [1.47, .058, .066, 0, s * .186], [1.5, .014, .02, 0, s * .166]], 6), 'steel', 3 + i, 'helmet'); add(L([[.87, .044, .049, .01, s * .25], [1.05, .06, .062, 0, s * .242]], 6), 'steel', 3 + i, 'helmet');
  }
  add(L([[.62, .21, .166, -.012], [.8, .19, .15, -.012], [1.04, .152, .11]]), 'coat', 5, 'tunic', low(.5, .9, .72)); add(L([[1.012, .158, .114], [1.052, .154, .111]]), 'leather');
  add(L([[.08, .266, .256, -.01], [.35, .238, .225, -.012], [.65, .206, .186, -.012], [.88, .173, .143, -.008], [1.04, .13, .1]], 10, { wave: (a, y) => .05 * Math.sin(a * 5) * smooth(1 - y, 0, .5) }), 'coat', 5, 'robe', low(0, .6, .6));
  add(at(box(.23, .5, .016), 0, .87, .163, -.06), 'apron', 5, 'apron'); add(L([[.2, .266, .262, .012], [.45, .242, .228, .012], [.7, .216, .194, .012], [.9, .186, .158, .008], [1.05, .14, .11]], 5, { gap: () => 1.75 }).rotateY(Math.PI), 'apron', 5, 'pinny');
  const both2 = x => x < 0 ? 'accent' : 'second'; add(L([[1.03, .16, .118], [1.27, .19, .138, .008], [1.37, .204, .133, .006], [1.44, .18, .106]]), both2, 0, 'surcoat'); add(L([[.56, .22, .176, -.012], [.78, .197, .158, -.012], [1.04, .158, .115]]), both2, 5, 'surcoat', low(.45, .85, .72));
  add(at(box(.07, .09, .012), 0, 1.29, .148), 'straw', 0, 'surcoat'); add(L([[1.45, .19, .115, -.008], [1.54, .09, .086, -.008], [1.64, .092, .1, -.012], [1.76, .092, .11, -.012]], 8, { gap: y => y < 1.6 ? .1 : .85 }), 'steel', 0, 'helmet', () => .72);
  add(L([[1.728, .15, .17, -.004], [1.742, .154, .174, -.004], [1.765, .102, .118, -.008], [1.835, .078, .09, -.008], [1.885, .01, .012, -.008]], 10), 'steel', 0, 'helmet'); add(at(box(.05, .74, .03), .205, .68, -.06, .28, 0, .08), 'leather', 5, 'helmet', () => .6);
  add(L([[1.745, .102, .12, -.01], [1.79, .102, .118, -.01], [1.85, .05, .06, -.016], [1.86, .01, .01, -.016]]), 'accent', 0, 'cap', y => y < 1.76 ? .72 : 1); add(L([[1.748, .2, .212, -.008], [1.762, .196, .208, -.008], [1.77, .1, .118, -.008], [1.825, .086, .102, -.008], [1.842, .02, .03, -.008]], 10), 'straw', 0, 'straw');
  add(L([[1.4, .152, .102, -.055], [1.5, .12, .1, -.04], [1.6, .103, .107, -.022], [1.72, .104, .117, -.014], [1.79, .088, .104, -.014], [1.845, .02, .03, -.02]], 8, { gap: y => y < 1.76 ? 1 : .15 }), 'veil', 0, 'veil');
  add(at(oval(.052, .048, .044), 0, 1.735, -.122), 'hair', 0, 'bun'); add(L([[1.24, .016, .016, -.085, -.08], [1.4, .026, .026, -.09, -.06], [1.55, .062, .045, -.075], [1.68, .09, .07, -.045]], 6), 'hair', 0, 'braid');
  add(L([[1.35, .275, .166, -.008], [1.42, .28, .168, -.006], [1.48, .18, .125, -.014], [1.53, .1, .1, -.018], [1.64, .108, .12, -.018], [1.75, .106, .124, -.02], [1.84, .06, .08, -.03], [1.87, .01, .012, -.05]], 9, { gap: y => y < 1.5 ? .08 : .82 }), 'accent', 0, 'hood');
  add(L([[.32, .33, .1, -.17], [.8, .29, .1, -.13], [1.2, .24, .09, -.1], [1.47, .17, .08, -.06]], 6, { gap: () => 1.7 }), 'accent', 0, 'cloak', low(.2, 1, .7));
  const geo = mergeGeometries(list), most = npcs.length, inst = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }, who = inst('aWho'), pose = inst('aPose');
  // The table.
  const W2 = DYES.length, data = new Float32Array(W2 * most * 4), c = new THREE.Color(), put = (i, k, hex) => { c.set(hex); const o = (i * W2 + dyeAt[k]) * 4; data[o] = c.r; data[o + 1] = c.g; data[o + 2] = c.b; data[o + 3] = 1; };
  npcs.forEach((n, i) => {
    const l = n.look; if (!l) return; const guard = l.style === 'guard', woman = l.style === 'woman', coat = l.coat ?? 0x8a7a5c, W = WEARS[l.wear], head = l.head, up = (head ?? 'up') === 'up', has = [];
    put(i, 'skin', l.skin ?? 0xc98f66); put(i, 'coat', coat); put(i, 'accent', l.accent ?? coat); put(i, 'hose', l.hose ?? (guard ? 0x5a4a5c : 0x5b4a3e)); put(i, 'hair', l.hair ?? 0x33211a); put(i, 'apron', l.apron || 0xd8ccb0); put(i, 'veil', l.kerchief || 0xd8ccb0);
    put(i, 'leather', 0x4d3524); put(i, 'second', l.accent2 ?? l.trim ?? 0xcdbb8a); put(i, 'steel', 0xaeb6c0); put(i, 'straw', 0xcfae62); put(i, 'linen', 0xd9cfb6);
    has.push(woman || W?.robe ? 'robe' : guard ? 'surcoat' : 'tunic'); if (guard && up) has.push('helmet'); if (l.apron && !guard) has.push(woman ? 'pinny' : 'apron'); if (woman && l.kerchief) has.push('veil'); else if (woman) has.push(l.bun ? 'bun' : 'braid'); if (['long', 'tail', 'waves', 'shoulder', 'braids'].includes(l.cut)) has.push('braid');
    if (l.beard) has.push('beard'); if (l.hat === 'straw' || head === 'straw') has.push('straw'); else if (l.hat || ['cap', 'feather', 'pilgrim', 'fur', 'pointed'].includes(head)) has.push('cap'); if (up && (l.style === 'wanderer' || W?.up === 'hood') || head === 'cowl') has.push('hood'); if (l.cape ? l.cape !== 'none' : l.style === 'wanderer') has.push('cloak');
    data[(i * W2 + dyeAt.flags) * 4] = has.reduce((s, k) => s + 2 ** WEAR[k], 0);
  });
  const table = new THREE.DataTexture(data, W2, most, THREE.RGBAFormat, THREE.FloatType); table.needsUpdate = true;
  const mat = new THREE.MeshToonMaterial({ gradientMap: ramp, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    s.uniforms.tFolk = { value: table };
    s.vertexShader = `attribute vec4 aPart, aWho, aPose; uniform highp sampler2D tFolk; varying vec3 vDye; vec3 fp, fn;
      void turnX(float y0, float a) { float c = cos(a), s = sin(a); fp.y -= y0; fp = vec3(fp.x, fp.y * c - fp.z * s, fp.y * s + fp.z * c); fp.y += y0; fn = vec3(fn.x, fn.y * c - fn.z * s, fn.y * s + fn.z * c); }
      void figure() {
        fp = position; fn = normal; int row = int(aWho.x + .5), part = int(aPart.z + .5), joint = int(aPart.y + .5); float sits = aPose.y;
        vDye = texelFetch(tFolk, ivec2(int(aPart.x + .5), row), 0).rgb * aPart.w;
        if (part > 0 && (int(texelFetch(tFolk, ivec2(${dyeAt.flags}, row), 0).r + .5) >> part & 1) == 0) { fp = vec3(0.0, 1.0, 0.0); return; }
        if (joint == 1 || joint == 2) { float a = joint == 1 ? aWho.y : -aWho.y; if (fp.y < .5) turnX(.5, max(0.0, a) * .8 + abs(a) * .25); turnX(.93, a); }
        if (joint == 5 && fp.y < .95) { float k = (.95 - fp.y); fp.z *= 1.0 + abs(aWho.y) * k * .5; }
        if (joint == 3 || joint == 4) { float a = joint == 3 ? aWho.z : aWho.w; if (fp.y < 1.12) turnX(1.12, -.18 - abs(a) * .55); turnX(1.42, -a); }
        if (fp.y > 1.0 && joint != 1 && joint != 2 && joint != 5 || joint > 2 && joint < 5) turnX(1.0, aPose.x);
        if (sits > 0.0) { if (joint == 1 || joint == 2 || joint == 5) { float k = clamp((.93 - fp.y) / .43, 0.0, 1.0); fp.z += k * .42 * sits; fp.y += min(k, 1.0) * .36 * sits; } fp.y -= .36 * sits; }
      }\n` + s.vertexShader.replace('#include <beginnormal_vertex>', 'figure(); vec3 objectNormal = fn;').replace('#include <begin_vertex>', 'vec3 transformed = fp;');
    s.fragmentShader = 'varying vec3 vDye;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vDye;');
  }; mat.customProgramCacheKey = () => 'throng';
  const mesh = new THREE.InstancedMesh(geo, mat, most); mesh.frustumCulled = false; mesh.layers.set(1); mesh.count = 0; mesh.visible = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
  return { mesh, who, pose, order: new Map(npcs.map((n, i) => [n, i])) };
}
// How a small figure holds itself: [leg swing, right arm, left arm, lean, sitting]. Arms: 0 hangs, 1.5 straight ahead, 3 straight up.
const held = [0, 0, 0, 0, 0], hold5 = (a, b, c, d, e) => { held[0] = a; held[1] = b; held[2] = c; held[3] = d; held[4] = e; };
const STILL = {
  sell: t => hold5(0, .5, .5, .1, 0), browse: t => hold5(0, .7 + .3 * Math.sin(t), .6, .16, 0), chat: (t, n) => hold5(0, .55 + .35 * Math.sin(t * 2.3 + n.voice), .35 + .2 * Math.sin(t * 1.9), 0, 0), feed: t => hold5(0, .8 + .5 * Math.sin(t * 2.2), .5, .2, 0), sit: () => hold5(0, .7, .7, .1, 1),
  look: () => hold5(0, .35, .35, 0, 0), sweep: t => hold5(0, .8 + .35 * Math.sin(t * 3), .7 - .3 * Math.sin(t * 3), .28, 0), hoe: t => hold5(0, 1 + .6 * Math.sin(t * 2.4), .9 + .6 * Math.sin(t * 2.4), .4, 0), chop: t => hold5(0, 1.3 + 1.1 * Math.sin(t * 2.4), 1.3 + 1.1 * Math.sin(t * 2.4), .25, 0),
  pick: t => hold5(0, .9, .5, .35 + .45 * Math.sin(t * 1.5), 0), well: t => hold5(0, 1 + .4 * Math.sin(t * 3), 1 - .4 * Math.sin(t * 3), .25, 0), weep: () => hold5(0, 1.8, 1.8, .7, .9)
};
const gazeDir = V(0, 0, 0);
function drawThrong(list, time) {
  if (!list.length) { if (throng) { throng.mesh.count = 0; throng.mesh.visible = false; } return; }
  throng ||= makeThrong(); const { mesh, who, pose, order } = throng, m = mesh.instanceMatrix.array;
  // Whoever is outside the picture is left out: the camera's own cone, with a little to spare.
  camera.getWorldDirection(gazeDir); const wide = Math.min(Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)) + .12, 1.5), edge = Math.cos(wide); let k = -1;
  for (const n of list) {
    const ax = n.x - camera.position.x, ay = (n.base || 0) + n.y + 1 + rise(n.x, n.z) - camera.position.y, az = n.z - camera.position.z; if (ax * gazeDir.x + ay * gazeDir.y + az * gazeDir.z + 2.5 < edge * Math.hypot(ax, ay, az)) continue;
    k++; const go = smooth(n.speed, .05, .7), run = smooth(n.speed, 2.1, 4.4), s = Math.sin(n.phase) * go * (.42 + .3 * run), still = n.task && STILL[n.task.name];
    if (go > .1 || !still) hold5(s, -s * (.75 + run * .4) + run * .5, s * (.75 + run * .4) + run * .5, run * .16, 0); else still(time + (n.idle || 0) * 7, n);
    if (n.carry) held[2] = .75; if (n.drawn) held[1] = .7; const act = n.act?.name; if (act === 'wave') held[1] = 2.6 + .2 * Math.sin(time * 9); else if (act === 'handsup' || act === 'cower' || act === 'dance') held[1] = held[2] = 2.5; else if (act === 'bow') held[3] = .5; else if (act === 'pray') { held[1] = held[2] = 1; held[4] = .9; }
    const i = order.get(n); who.setXYZW(k, i, held[0], held[1], held[2]); pose.setXYZW(k, held[3], held[4], 0, 0);
    const z = n.look.scale || 1, sin = Math.sin(n.heading) * z, cos = Math.cos(n.heading) * z, o = k * 16, down = n.dead && n.dead.t > 0 ? n.dead.back || 1 : 0; m[o] = cos; m[o + 1] = 0; m[o + 2] = -sin; m[o + 3] = 0;
    if (down) { m[o + 4] = -sin * down; m[o + 5] = 0; m[o + 6] = -cos * down; m[o + 8] = 0; m[o + 9] = z * down; m[o + 10] = 0; } else { m[o + 4] = m[o + 6] = m[o + 9] = 0; m[o + 5] = z; m[o + 8] = sin; m[o + 10] = cos; } m[o + 7] = m[o + 11] = 0;
    m[o + 12] = n.x; m[o + 13] = (n.base || 0) + n.y + (down ? .13 : Math.abs(s) * -.03); m[o + 14] = n.z; m[o + 15] = 1;
  }
  mesh.count = k + 1; mesh.visible = k >= 0; mesh.instanceMatrix.needsUpdate = who.needsUpdate = pose.needsUpdate = true;
}

// ----- Finding the way, from one land into the other -----
const EASTTOWNS = ['oakhaven', 'millbrook', 'thornwick', 'fairhollow', 'dunmoor', 'stable', 'mansion'], townOf = n => { const k = siteAt(n.x, n.z, 8); return EASTTOWNS.includes(k) ? k : null; };
const landOf = (x, z) => z < -300 && x < 192 ? 'fells' : x > 160 ? 'east' : 'old';
const nearTown = a => [['The town', 0, -41], ['Brackenford', -134, 22], ...EASTTOWNS.slice(0, 5).map(k => [PLACENAME[k], MARCH.sites[k].x, MARCH.sites[k].z])].sort((p, q) => Math.hypot(p[1] - a.x, p[2] - a.z) - Math.hypot(q[1] - a.x, q[2] - a.z))[0];
const OVERLAND = {                                     // the land you are in, the land you ask for: where to go first, and how it is told
  'old east': [[150, -8], 'East by the farm lane, through the gap in the hills. A long walk.'], 'old fells': [[150, -8], 'Through the eastern gap, north to Thornwick, then the fell track.'],
  'east old': [[170, -8], 'Back west, through the gap in the hills.'], 'east fells': [[300, -380], 'Go to Thornwick, then west along the fell track.'], 'fells east': [[258, -400], 'Down the fell track to Thornwick first.'], 'fells old': [[258, -400], 'Down to Thornwick, then south, and west through the gap.']
};
const overland = (n, x, z) => { const a = landOf(n.x, n.z), b = landOf(x, z), w = a !== b && OVERLAND[a + ' ' + b]; return w ? { turn: Math.atan2(w[0][0] - n.x, w[0][1] - n.z), text: w[1] } : null; };

// ----- Asleep and awake -----
const rounds = n => n.stops?.length > 0 && !n.boss && !n.bandit && !n.fiend && !n.grendel;      // people with a round of their own, old land and east
const busyNow = n => n.angry || n.law || n.robbed || n.mourn || n.dead || n.scared > 0 || n.foe || n.heeds || n.move || n.stun > 0 || n.down > 0 || n.freeze > 0 || n.y > 0 || robbery.victim === n;
const sleepless = n => !rounds(n) || n.angry || n.law || n.robbed || n.mourn || n.dead && !n.gone || n.scared > 0 || robbery.victim === n;
// By night three in five of the east stay at home until the morning; guards, innkeepers and travellers do not.
const bedtime = n => n.folk && day.dark > .55 && !n.armed && n.role !== 'innkeeper' && n.role !== 'traveller' && n.pace * 1e4 % 5 < 3;
const nextStop = n => { n.stop = (n.stop + 1) % n.stops.length; n.stuck = 0; n.best = null; };
function doze(n) { n.asleep = true; n.due = 0; if (n.carry) { n.tools[n.carry].visible = false; n.carry = null; } n.speed = n.vx = n.vz = n.gaze = 0; n.act = null; n.talk = 0; n.words = ''; }
function rouse(n) { n.asleep = false; n.due = 0; n.stuck = 0; n.best = null; if (!n.inside && !n.house && !net.guest) for (let i = 0; i < 4; i++) collide(n); }
function sleepwalk(n, dt) {                            // the round of somebody nobody can see: straight from stop to stop, with the right time at each
  for (let i = 0; i < 12 && dt > 0; i++) {
    const [name, x, z, facing, time] = n.stops[n.stop];
    if (n.visit) {
      const v = n.visit; if (v.leg === 'in') { v.leg = 'stay'; n.inside = true; n.house = v.h; n.task = null; }
      if (v.leg === 'stay') { n.wait -= dt; if (n.wait > 0 || bedtime(n)) return; dt = Math.min(-n.wait, dt); }
      n.visit = null; n.inside = false; n.house = null; n.wasIn = null; n.base = 0; n.task = null; n.x = x; n.z = z; nextStop(n); continue;
    }
    if (n.house) { n.house = null; n.wasIn = null; n.base = 0; n.x = x; n.z = z; }
    if (n.task) { n.wait -= dt; if (n.wait > 0) return; dt = Math.min(-n.wait, dt); leaveTask(n); nextStop(n); continue; }
    const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz), step = n.pace * dt; if (d > .05) n.heading = Math.atan2(dx, dz);
    if (d > step) { n.x += dx / d * step; n.z += dz / d * step; return; }
    n.x = x; n.z = z; dt -= d / n.pace; if (name === 'pass') { nextStop(n); continue; }
    n.wait = time; n.taskFor = 1; if (name === 'inside') { const h = houseAt(x, z); if (h) { n.visit = { h, leg: 'in' }; continue; } }
    n.task = { name }; n.heading = facing; if (TASKS[name].tool && n.tools[TASKS[name].tool]) { n.tool = n.tools[TASKS[name].tool]; n.tool.visible = true; }
  }
}
// Called by routine() for the people of the east: held up by something, they go on to the next place rather than stand there for ever.
function heldUp(n, dt, gap, x, z) {
  if (n.best == null || gap < n.best - .4) { n.best = gap; n.bestFor = 0; } else n.bestFor += dt;
  if (n.bestFor < 9) return false; n.bestFor = 0; if (n.gap > 30) { n.x = x; n.z = z; } else nextStop(n); n.best = null; return true;
}
// What animate() would have done for somebody who is not drawn in full.
function lightly(n, dt) {
  if (n.freeze > 0) { n.freeze -= dt; return; }
  n.phase += dt * n.speed / (.6 + .36 * n.speed) * Math.PI * 2; n.taskFor += dt; if (n.act && (n.act.t += dt) >= n.act.length) n.act = null;
  if (n.dead) { n.dead.t += dt; if (n.dead.t > lying(n) + SINK && !n.gone && !doomsday.ruined) { n.gone = true; bury(n); } }
}
// Every frame, in place of a loop over everybody: who thinks, who is drawn, and how.
const inSight = [], smallOnes = []; let tailorWait = 0, sweepWait = 0, heardOnce = false;
function stepPeople(dt, time) {
  const crew = company(), guest = net.guest, east = Math.max(eastOpen(hero.x, hero.z), 0), high = day.view > .5, reach = high ? 400 : 42 + 34 * east, fullTo = high ? 60 : 42 - (42 - SMALLAT) * east, fx = -Math.sin(yaw), fz = -Math.cos(yaw), peers = net.host && friends.length;
  awake.length = wild.length = inSight.length = smallOnes.length = 0; for (const n of npcs) if (n.rampage && !n.dead && !n.inside) wild.push(n);
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i]; let gap = Infinity; for (const a of crew) gap = Math.min(gap, Math.hypot(a.x - n.x, a.z - n.z)); n.gap = gap;
    if (gap > (n.asleep ? WAKE : DOZE) && !sleepless(n)) { if (!(wild.length && wild.some(m => Math.hypot(m.x - n.x, m.z - n.z) < 24))) { if (!n.asleep) doze(n); } else if (n.asleep) rouse(n); } else if (n.asleep) rouse(n);
    if (!n.asleep) awake.push(n);
  }
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (guest) { if (n.asleep && n.to) { n.x = n.to.x; n.z = n.to.z; n.heading = n.to.h; n.talk -= dt; } else mirror(n, dt); }
    else if (n.asleep) { if (!n.gone && !n.dead && (n.due += dt) > .8 + i % 9 * .06) { sleepwalk(n, n.due); n.due = 0; } }
    else {
      n.due = (n.due || 0) + dt;
      if (n.gap < 45 || !rounds(n) || busyNow(n) || (n.beat = (n.beat || 0) + 1) % 3 === 0) { const d = Math.min(n.due, .16); n.due = 0; asPlayer(nearestPlayer(n), () => apart(n, () => think(n, d))); }
    }
    n.group.visible = n.small = false; if (n.asleep || n.inside || n.gone || n.house && !n.house.room || !n.cave !== !hero.cave) { if (n.freeze > 0) n.freeze -= dt; continue; }
    const dx = n.x - hero.x, dz = n.z - hero.z, d = Math.hypot(dx, dz);
    if (d >= reach) { if (peers && friends.some(f => Math.hypot(n.x - f.x, n.z - f.z) < 42)) { if (n.folk && !n.body && !n.move && !n.dead) lightly(n, dt); else animate(n, dt, time); } else if (n.freeze > 0) n.freeze -= dt; continue; }      // a friend far from the host may be fighting somebody the host cannot see: keep them moving
    if (!rounds(n)) { if (d < (high ? 400 : 42)) { n.group.visible = true; animate(n, dt, time); } else if (n.freeze > 0) n.freeze -= dt; continue; }
    // Nearest first; whoever is fighting, weeping or talking to you comes before others, and what lies behind your back comes last.
    const off = glass.on ? Math.abs(angleGap(Math.atan2(dx, dz), yaw + Math.PI)) * 90 : d; n.rank = off * (d > 6 && dx * fx + dz * fz < 0 ? 1.6 : 1) - (n.wasFull ? 1.5 : 0) - (busyNow(n) && d < 30 ? 8 : 0); inSight.push(n); n.away = d;
  }
  inSight.sort((a, b) => a.rank - b.rank); tailorWait -= dt; let made = false, k = 0;
  for (let i = 0; i < inSight.length; i++) {
    const n = inSight[i], close = n.folk && k < 4 && (k < FULLFOLK || n.away < 4.5 || n.move || busyNow(n) && n.away < 14), full = i < BODIES && (!n.folk || close) && (n.away < (n.folk ? 22 : fullTo) + (n.wasFull ? 2 : 0) || glass.on);
    if (n.folk && !n.body && !made && k < 6 && (close && n.away < 11 || tailorWait <= 0 && n.away < 30)) { made = true; tailorWait = .16; dressPerson(n); }
    if (n.folk) { k++; if (n.body && full) for (const o of n.body.children) if (o.isMesh) o.castShadow = k < 2; }
    n.wasFull = full && (!n.folk || !!n.body); if (n.wasFull) { n.group.visible = true; n.bodyAt = time; animate(n, dt, time); } else { n.small = true; smallOnes.push(n); if (n.move || n.dead && (!n.folk || n.body)) animate(n, dt, time); else lightly(n, dt); }
  }
  if (made) heardOnce = true; drawThrong(smallOnes, time);
  if (heardOnce && (sweepWait -= dt) <= 0) {           // bodies nobody has seen for a while go, the longest unseen first
    sweepWait = .7; let many = 0, old = null; for (const n of npcs) if (n.folk && n.body) { many++; if (!n.group.visible && !n.dead && !n.gone && !n.cuts?.length && n.gap > 60 && !n.move && (!old || n.bodyAt < old.bodyAt)) old = n; } if (many > KEPT && old) undressPerson(old);
  }
}

// ----- What the host tells each friend -----
// Those near them twelve times a second, those further off less often, sleepers now and then. Never more than 80 at once (the most a friend will read).
const tellList = [];
function peopleFor(a) {
  tellList.length = 0; const T = net.tick, far2 = 48 + 30 * eastOpen(a.x, a.z);
  npcs.forEach((n, i) => { if (n.dead) return; const d = Math.hypot(n.x - a.x, n.z - a.z), every = n.gone || d > far2 ? n.folk || !rounds(n) ? n.folk ? 36 : 12 : 12 : d < 26 || busyNow(n) || !rounds(n) ? 1 : d < 48 ? 2 : 4; if (T % every === i % every) { n.tellAt = d; tellList.push(n); } });
  if (tellList.length > 80) { tellList.sort((p, q) => p.tellAt - q.tellAt); tellList.length = 80; } return tellList.map(packNpc);
}

// ----- A thief handed to a guard of the east -----
// The scaffold is a day's walk away, so the guard brings him to the nearest house with a cellar, along his own round where the way is clear.
const LOCKED = ['In you go. The cart comes for you in the morning.', 'Mind your head. Or do not.', 'The cellar is cold. Think about that.'];
const wayClear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .7); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (blocksAt(x, z).some(b => x > b.x0 - .2 && x < b.x1 + .2 && z > b.z0 - .2 && z < b.z1 + .2)) return false; } return true; };
function lockUp(n, L, thieves, dt) {                   // called by escort() (22n-law.js) for guards of the east
  if (!L.way) {                                        // along his stops to the first door he can reach
    const front = h => toWorld(h, 0, h.d / 2 + .9), doors = HOUSES.filter(h => Math.hypot(h.x - n.x, h.z - n.z) < 70), from = (x, z) => { let best = null, least = 34; for (const h of doors) { const [a, b] = front(h), d = Math.hypot(a - x, b - z); if (d < least && wayClear(x, z, a, b)) { least = d; best = h; } } return best; };
    L.way = []; let h = from(n.x, n.z); for (let i = 0; !h && i < Math.min(n.stops.length, 24); i++) { const s = n.stops[(n.stop + i) % n.stops.length]; L.way.push([s[1], s[2]]); h = from(s[1], s[2]); } L.door = h; if (h) L.way.push(front(h)); L.t = 0;
  }
  const next = L.way[0], gone = L.door && !next || L.t > 150 || !L.door && L.t > 25, unseen = n.gap > 45;
  if (gone || unseen) {
    if (!unseen && L.door) { L.door.door.hold = 1.2; mutter(n, lawPick(LOCKED)); shout('The thief is locked in a cellar in ' + (PLACENAME[n.place] || 'the east')); } else if (!unseen) shout('The guard marches the thief away');
    for (const b of thieves) { lawTask(b, null); b.law = null; b.gone = true; b.base = 0; } n.stop = n.stops.reduce((b, s, i) => Math.hypot(s[1] - n.x, s[2] - n.z) < Math.hypot(n.stops[b][1] - n.x, n.stops[b][2] - n.z) ? i : b, 0); return unlaw(n);
  }
  if (stroll(n, dt, next[0], next[1], 1.5) || (L.legFor = (L.legFor || 0) + dt) > 28) { L.way.shift(); L.legFor = 0; }
}
