// ---------- Things to do in the town: doors, ale, dice, food, fishing, a fire to listen at, a bed, and small jobs for small money ----------
// Host and friends: ASKED = what a guest may ask the host to do, TOLD = what the host tells everybody. askHost and tellAll work the same when one plays alone.
const ASKED = {}, TOLD = {}, askHost = (what, ...a) => net.guest ? net.send(['deed', what, ...a]) : ASKED[what](me(), ...a), tellAll = (what, ...a) => { if (net.host) net.send(['deed', what, ...a]); TOLD[what](...a); };
const folkNear = (x, z, r = 5) => { let best = null, d = r; for (const f of folk) { if (f.asleep) continue; const k = Math.hypot(f.x - x, f.z - z); if (k < d) { d = k; best = f; } } return best; };      // world measures
const townSay = (f, text, s = 3.5) => f && typeof folkSay === 'function' ? folkSay(f, text, s) : subtitle(text, s), pickOne = list => list[Math.floor(Math.random() * list.length)];
const ownerOf = id => folk.find(f => f.home === id), houseName = id => HOUSES[id].kind === 'inn' ? 'the inn' : HOUSES[id].kind === 'brewery' ? 'the brewery' : ownerOf(id)?.name ? `the house of ${ownerOf(id).name}` : 'the marked house';
const inside = (h, side, deep) => ({ x: h.sill.x - h.out[0] * deep - h.out[1] * side, z: h.sill.z - h.out[1] * deep + h.out[0] * side });      // so far in from the door, so far to the side
const spotOf = { bar: () => SPOT.bar || { x: 3.3, z: 21.3 }, dice: () => SPOT.dice, bed: () => { const b = BEDS.find(b => b.player); return { x: b.x - .7, z: b.z + .7 }; } };

// ----- Small sounds made of nothing -----
function tone(f0, f1, long, vol, { type = 'sine', at = null, wait = 0, band = 0 } = {}) {
  const c = audio.ctx; if (!c || c.state !== 'running') return; let k = vol, pan = 0; if (at) { _tone.copy(at).applyMatrix4(camera.matrixWorldInverse); const d = _tone.length(); k /= 1 + (d / 9) ** 2 * .5; pan = clamp(_tone.x / (d + 2), -.8, .8); }
  const t = c.currentTime + wait, g = c.createGain(), p = c.createStereoPanner(); let s; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + Math.min(.02, long / 4)); g.gain.exponentialRampToValueAtTime(.0004, t + long); p.pan.value = pan;
  if (type === 'noise') { const n = c.sampleRate * long | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s = c.createBufferSource(); s.buffer = b; } else { s = c.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + long); }
  let to = g; if (band) { to = c.createBiquadFilter(); to.type = 'bandpass'; to.frequency.setValueAtTime(type === 'noise' ? f0 : band, t); if (type === 'noise') to.frequency.exponentialRampToValueAtTime(f1, t + long); to.Q.value = type === 'noise' ? 1.2 : 2.5; to.connect(g); }
  s.connect(to); g.connect(p); p.connect(audio.out); const w = c.createGain(); w.gain.value = .25; p.connect(w); w.connect(audio.room); s.start(t); s.stop(t + long); s.onended = () => { p.disconnect(); w.disconnect(); };
}
const _tone = V(0, 0, 0), ping = { coin: n => { for (let i = 0; i < Math.min(4, Math.abs(n)); i++) { tone(2350 + i * 160, 2300 + i * 160, .22, .06, { wait: i * .07 }); tone(3560, 3500, .14, .035, { wait: i * .07 }); } }, splash: at => { tone(1500, 380, .45, .5, { type: 'noise', band: 1, at }); tone(420, 160, .18, .12, { at }); },
  door: (at, open) => { tone(open ? 88 : 120, open ? 132 : 84, .42, .1, { type: 'sawtooth', band: 620, at }); play1('shut', { at, vol: open ? .16 : .34, rate: 1.7, wait: open ? 0 : .32 }); }, scream: at => { for (const [a, b, l, w] of [[620, 1050, .16, 0], [1050, 700, .5, .15]]) for (const band of [1050, 2700]) tone(a, b, l, .5, { type: 'sawtooth', band, at, wait: w }); }, gulp: () => { for (let i = 0; i < 3; i++) tone(190, 320, .1, .13, { wait: .3 + i * .28 }); }, dice: () => { for (let i = 0; i < 7; i++) tone(1900 + i * 90, 900, .035, .22, { type: 'noise', band: 1, wait: i * .055 + (i > 3 ? .12 : 0) }); } };

// ----- What is in the hands: 0 the axe, 1 his two swords, 2 a fishing rod. And on the back or the belt: 1 sack, 2 bucket, 3 basket -----
const things = {}, thing = (name, make) => things[name] ||= make();
const mirrored = p => { const f = p.f || HOLD.f, x = v => v && [-v[0], v[1], v[2]]; return { ...p, r: x(p.l), b: x(p.lb), e: x(p.le), l: x(p.r), lb: x(p.b), le: x(p.e), t: [p.t[0], -p.t[1], -p.t[2]], f: [-f[2], f[3], -f[0], f[1]], fy: p.fy && [-p.fy[1], -p.fy[0]] }; };
const PAIR = { ...EASY, s: .05, two: 0, lw: 1, r: [-.31, .02, .27], b: [-.2, .5, .85], e: [0, -.8, .5], l: [.31, -.02, .25], lb: [.25, .42, .87], le: [0, -.8, .5], t: [.1, -.14, 0], y: -.05, f: [-.16, -.15, .13, .16], fy: [-.5, .12] };
const pairStances = { ready: stanceOf(PAIR), running: stanceOf({ ...PAIR, r: [-.33, -.06, .12], b: [-.35, -.5, -.8], l: [.33, -.06, .12], lb: [.35, -.5, -.8], t: [.04, 0, 0], y: -.02 }), guard: stanceOf({ ...PAIR, r: [-.13, .24, .4], b: [.62, .75, .22], e: [.2, -.1, 1], l: [.13, .2, .35], lb: [-.62, .75, .22], le: [-.2, -.1, 1], t: [.14, 0, 0], y: -.1 }) };
{
  const back = { ...PAIR, l: [.33, .05, .12], lb: [.35, .6, .72], le: [0, -.8, .5] }, end = { ...back, r: [.2, .04, .34], b: [.86, -.22, .42], e: [.4, -.4, -.8], t: [.22, .62, -.05], y: -.12, f: [-.05, .3, .17, -.16], fy: [-.1, .5] };
  const cut = [[0, PAIR], [.1, { ...back, r: [-.4, .34, -.02], b: [-.5, .72, -.5], e: [.7, .2, .6], t: [-.04, -.72, .05], y: -.07 }], [.17, { ...back, r: [-.2, .27, .4], b: [-.7, .22, .7], e: [.75, -.1, .6], t: [.14, -.1, 0], y: -.1, f: [-.08, .3, .16, -.14] }], [.25, { ...back, r: [.08, .16, .45], b: [.45, 0, .9], e: [.86, -.2, -.4], t: [.22, .4, -.04], y: -.12, f: [-.05, .3, .17, -.16] }], [.33, end], [.4, end], [.62, PAIR]];
  const high = { ...PAIR, r: [-.26, .58, .04], b: [-.45, .7, -.55], e: [.2, .6, .75], l: [.26, .6, .04], lb: [.45, .7, -.55], le: [-.2, .6, .75], t: [-.2, 0, 0], y: 0 }, low = { ...PAIR, r: [.1, -.02, .4], b: [.62, -.52, .58], e: [.4, -.7, -.3], l: [-.08, .06, .44], lb: [-.62, -.5, .6], le: [-.4, -.7, -.3], t: [.56, 0, 0], y: -.18, f: [-.12, .42, .15, -.2], fy: [-.1, .4] };
  const put = (name, list, more) => { MOVES[name] = { ...flow(list, PAIR), ...more }; }, both = { reach: 1.95, go: [.08, .24, .6] };
  put('blades1', cut, { ...both, hit: [.15, .28], damage: 28, cut: .33, free: .38, length: .62, next: 'blades2' });
  put('blades2', cut.map(([t, p], i) => [t, i ? i === cut.length - 1 ? PAIR : mirrored(p) : end]), { ...both, hit: [.15, .28], damage: 30, cut: .34, free: .4, length: .64, next: 'blades3' });
  put('blades3', [[0, mirrored(end)], [.17, high], [.21, high], [.29, { ...PAIR, r: [-.1, .34, .46], b: [-.1, .4, .9], e: [.4, -.9, .2], l: [.1, .36, .46], lb: [.1, .4, .9], le: [-.4, -.9, .2], t: [.2, 0, 0], y: -.08, f: [-.13, .38, .15, -.18] }], [.36, low], [.5, low], [.8, PAIR]], { hit: [.26, .4], damage: 43, reach: 2.05, go: [.15, .34, .8], cut: .58, free: .58, length: .8, heavy: true, next: 'blades1' });
  const mug = { ...HOLD, two: 0, lw: 1, l: [.12, .47, .27] }; heroMove('drink', [[0, HOLD], [.45, { ...mug, l: [.2, .2, .36] }], [.8, { ...mug, hd: [-.12, 0, 0] }], [1.9, { ...mug, l: [.1, .5, .25], hd: [-.42, 0, 0], t: [-.08, -.1, 0] }], [2.4, { ...mug, l: [.22, .1, .34] }], [2.8, HOLD]], { length: 2.8, free: 2.3 });
  const low2 = { ...HOLD, two: 1, r: [-.16, .02, .3], b: [-.35, .85, .4], y: -.46, t: [.24, 0, 0], f: [-.17, .2, .15, -.24] }; heroMove('listen', [[0, HOLD], [.8, low2], [59, low2], [60, HOLD]], { length: 60, free: .8 });
  heroMove('pickUp', [[0, HOLD], [.35, { ...HOLD, two: 0, lw: 1, l: [.16, -.36, .42], t: [.8, 0, 0], y: -.38, f: [-.14, .18, .14, -.16] }], [.8, HOLD]], { length: .8, free: .5 });
}
const rodStance = stanceOf({ ...HOLD, r: [-.14, -.02, .3], b: [.02, .42, .9], e: [0, -1, .2], s: .34, t: [.04, 0, 0] });
function pairPose(a, P) { P.set(pairStances[a.stanceName] || pairStances.ready); }
function pairWarp(a, P) {                              // the moves made for the axe: the left hand does what the right does
  if (a.move.startsWith('blades') || a.move === 'drink') { P[AT.s] = .05; return; } P[AT.s] = .05; P[AT.two] = 0; for (const [l, r] of [['l', 'r'], ['lb', 'b'], ['le', 'e']]) for (let i = 0; i < 3; i++) P[AT[l] + i] = P[AT[r] + i] * (i ? 1 : -1); P[AT.r] = Math.min(P[AT.r], -.09); P[AT.l] = Math.max(P[AT.l], .09); P[AT.l + 1] += .03;
}
const rodPose = (a, P) => { if (!a.guarding && a.run < .5) P.set(rodStance); };
const makeRod = () => prop([dress(at(new THREE.CylinderGeometry(.005, .014, 2.3, 6), 0, 1.15, 0), 0x7a5a34), dress(at(new THREE.CylinderGeometry(.017, .017, .3, 7), 0, .3, 0), 0x4a2f1e)]);
function setArms(p, kit) {
  if ((p.kit || 0) === kit) return; const u = p.u, t = p.tools ||= { 0: u.axe }, wrist = u.arms[0].wrist; if (p.dropped) wrist.add(u.axe); u.axe.visible = false;
  if (kit === 1 && !t[1]) { t[1] = king.u.sword.clone(); u.sword2 = king.u.sword2.clone(); for (const [w, a] of [[t[1], 0], [u.sword2, 1]]) { w.scale.setScalar(.84); w.userData = { tip: 1.1 }; u.arms[a].wrist.add(w); } } if (kit === 2 && !t[2]) { t[2] = makeRod(); wrist.add(t[2]); }
  if (!t[kit]) kit = 0; p.kit = kit; u.axe = t[kit]; if (!p.dropped) wrist.add(u.axe); u.axe.visible = true; if (u.sword2) u.sword2.visible = kit === 1; p.twin = kit === 1; p.first = p.twin ? 'blades1' : null; p.over = p.twin ? pairPose : kit === 2 ? rodPose : null; p.warp = p.twin ? pairWarp : null; p.blend = 0; if (p.shown) p.from.set(p.shown); p.blendTime = .2;
}
const LOADS = [null, () => prop([dress(at(oval(.2, .27, .17), 0, 0, 0), (x, y) => tint(0x9a8258, .8 + .25 * Math.sin(y * 40 + x * 30)), ['wool', 5, 9]), dress(at(oval(.05, .06, .05), 0, .28, 0), 0x86704a), dress(at(new THREE.TorusGeometry(.045, .012, 4, 8), 0, .245, 0, R), 0x4a3a22)]),
  () => prop([dress(loft([[-.13, .095, .095], [0, .108, .108], [.13, .122, .122]], { seg: 11, sub: 1 }), (x, y) => tint(0x7a5834, .75 + .3 * (Math.round(Math.atan2(x, .1) * 9) & 1))), ...[-.08, .08].map(y => dress(at(new THREE.TorusGeometry(.112 + y * .1, .008, 4, 12), 0, y, 0, R), 0x5b5e66)), dress(at(oval(.112, .006, .112), 0, .11, 0), 0x4d7f94)]),
  () => prop([dress(loft([[-.07, .11, .08], [.05, .15, .11]], { seg: 10, sub: 1 }), (x, y) => tint(0xa07a3e, .7 + .4 * (Math.round((x + y) * 60) & 1))), ...[[-.06, 0], [.05, .03], [0, -.05]].map(([x, z]) => dress(at(oval(.05, .04, .045), x, .07, z), 0xc08a48))])];
function setLoad(p, n) {
  if ((p.load || 0) === n) return; p.load = n; if (p.loadMesh) p.loadMesh.removeFromParent(); p.loadMesh = null; if (!LOADS[n]) return; const m = p.loadMesh = thing('load' + n, LOADS[n]).clone(); m.visible = true;
  if (n === 1) { m.position.set(.1, .2, -.24); m.rotation.set(-.2, 0, .35); p.u.chest.add(m); } else { m.position.set(.26, .02, .06); p.u.hips.add(m); }
}

// ----- What is written: coins, the hour, one short line at the top -----
let coinEl, coinNote, skyEl, taskEl, taskText, taskArrow, restEl; const line = { text: '', x: 0, z: 0, way: false, t: 0 }, arrowOf = '<svg viewBox="0 0 20 20" width="20" height="20"><path d="M10 1 17 18 10 14 3 18Z" fill="#f3dd9b" stroke="#2a1c0c"/></svg>';
on('ready', () => {
  style(`#coins{position:absolute;right:max(24px,env(safe-area-inset-right));top:18px;font-size:21px;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .8s;text-align:right} #coins i{display:inline-block;width:15px;height:15px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a6,#c9962f 60%,#7a5312);border:1px solid #3d2808;margin-right:7px;vertical-align:-2px}
#coins small{display:block;font-size:15px;color:#e6dcc4;min-height:19px;transition:opacity .6s} #sky{position:relative;width:56px;height:26px;margin:4px 0 0 auto;border-bottom:1px solid #8b7650} #sky b{position:absolute;width:11px;height:11px;border-radius:50%;margin:-6px} #rest{font-size:14px;color:#e8cf8c}
#task{position:absolute;left:50%;top:18px;transform:translateX(-50%);display:flex;gap:10px;align-items:center;font-size:18px;color:#f3e7c6;padding:5px 40px;white-space:nowrap;background:radial-gradient(ellipse closest-side,rgba(0,0,0,.6),transparent);text-shadow:0 1px 3px #000;opacity:0;transition:opacity .4s} #task svg{flex:none}`);
  coinEl = el('div', '', '', hud); coinEl.id = 'coins'; coinEl.innerHTML = '<i></i><span></span><small></small>'; coinNote = coinEl.querySelector('small'); skyEl = el('div', '', '', coinEl); skyEl.id = 'sky'; el('b', '', '', skyEl); restEl = el('div', '', '', coinEl); restEl.id = 'rest'; taskEl = el('div', '', '', hud); taskEl.id = 'task'; taskEl.innerHTML = arrowOf; taskArrow = taskEl.firstChild; taskText = el('span', '', '', taskEl);
});
let noteLeft = 0; on('coins', (n, why) => { if (!coinNote || !n) return; ping.coin(n); coinNote.textContent = (n > 0 ? '+' : '\u2212') + Math.abs(n) + (why ? ' ' + why : ''); coinNote.style.opacity = 1; noteLeft = 3.2; });
const topLine = (text, s = 5, x, z) => { Object.assign(line, { text, t: s, way: x !== undefined, x: x || 0, z: z || 0 }); };      // x, z: the place an arrow points to, town measures
let shownLine = '', shownCoins = -1, shownSky = -1, shownRest = null;
everyFrame(61, dt => {
  if (!coinEl) return; const here = inTown(); fade(coinEl, here ? 1 : 0); if (!here) { fade(taskEl, 0); return; } if ((noteLeft -= dt) < 0 && coinNote.style.opacity !== '0') coinNote.style.opacity = 0;
  if (shownCoins !== purse.coins) coinEl.children[1].textContent = shownCoins = purse.coins; const s = Math.floor(clock.t * 200); if (s !== shownSky) { shownSky = s; const night = clock.t > .67, k = night ? (clock.t - .67) / .33 : clock.t / .67, b = skyEl.firstChild.style; b.left = 4 + k * 48 + 'px'; b.top = 24 - Math.sin(k * Math.PI) * 19 + 'px'; b.background = night ? '#c9d4ea' : '#ffc64a'; b.boxShadow = `0 0 7px ${night ? '#8ea2cf' : '#ffb52e'}`; }
  if (shownRest !== purse.bonus) { shownRest = purse.bonus; restEl.textContent = purse.bonus ? 'Well rested: stronger blows' : ''; }
  line.t -= dt; const j = line.t > 0 ? line : jobLine(); fade(taskEl, j ? 1 : 0); if (!j) return; if (shownLine !== j.text) taskText.textContent = shownLine = j.text; taskArrow.style.display = j.way && !below(me()) ? '' : 'none';
  if (j.way) { const p = me(), a = angleTo(view.yaw, Math.atan2(j.x + TOWN.x - p.x, j.z - p.z)); taskArrow.style.transform = `rotate(${(-a * 57.3).toFixed(0)}deg)`; }
});

// ----- What the E key does right now: the nearest thing that has something to offer -----
const deed = { text: '', fn: null, d: 9, last: '', wait: 0 }, offer = (x, z, r, text, fn) => { const d = Math.hypot(deed.x - x, deed.z - z) / r; if (d < 1 && d < deed.d) { deed.d = d; deed.text = text; deed.fn = fn; } };
const deeds = [];                                      // functions (player) that call offer(); x, z in town measures, or sewer measures below
everyFrame(58, dt => {
  if ((deed.wait -= dt) > 0) return; deed.wait = .1; const p = me(), was = deed.last; deed.text = ''; deed.fn = null; deed.d = 9;
  if (inTown() && !game.menu && !p.dead && canAct() && !sleeping.left) { const b = below(p); deed.x = p.x - (b ? SEWER.x : TOWN.x); deed.z = p.z; for (const d of b ? sewerDeeds : deeds) d(p); }
  if (deed.text) { prompt('E', deed.text, () => { deed.wait = 0; deed.fn?.(); }); deed.last = deed.text; } else if (was) { if (promptEl.dataset.t === was) prompt(); deed.last = ''; }
});
// Doors: they close by themselves; townspeople and thieves open them in passing.
for (const h of HOUSES) { h.want = 0; h.wide = 0; }
ASKED.door = (p, id, on) => { const h = HOUSES[id | 0]; if (!h) return; h.want = on ? 1 : 0; h.wide = on ? 5 : 0; tellAll('door', h.id, h.want); }; TOLD.door = (id, on) => { const h = HOUSES[id]; h.want = on; ping.door(_tone2.set(TOWN.x + h.sill.x, 1.2, h.sill.z), on); }; const _tone2 = V(0, 0, 0);
const atDoor = (h, list, r) => { for (const f of list) if (!f.asleep && !f.off && !f.dead && Math.hypot(f.x - TOWN.x - h.sill.x, f.z - h.sill.z) < r) return true; return false; }; let doorWait = 0;
deeds.push(() => { for (const h of HOUSES) offer(h.sill.x, h.sill.z, 1.5, h.want ? 'Close the door' : 'Open the door', () => askHost('door', h.id, h.want ? 0 : 1)); });
everyFrame(42, dt => {
  if (!inTown() || still()) return; const look = (doorWait -= dt) < 0; if (look) doorWait = .2;
  for (const h of HOUSES) { if (look && !net.guest) { if (!h.want && atDoor(h, thieves.filter(t => t.st !== 'sneak' && t.st !== 'break'), .9)) { h.want = 1; h.wide = 2; tellAll('door', h.id, 1); } else if (h.want && (h.wide -= .2) < 0 && !atDoor(h, players, 1.5) && !atDoor(h, thieves, 1.4)) { h.want = 0; tellAll('door', h.id, 0); } } const e = dt * 3.2, pass = h.folk > 0; if (pass && !h.want && h.open < .02) ping.door(_tone2.set(TOWN.x + h.sill.x, 1.2, h.sill.z), 1); h.byFolk = false; h.open += clamp((h.want || pass ? 1 : 0) - h.open, -e, e); }
});
deeds.push(() => offer(SPOT.grate.x, SPOT.grate.z, 1.4, 'Climb down', () => { play1('chain', { vol: .5, rate: .8 }); goBelow(me(), true); }));

// ----- The brewery -----
const ale = { k: 0, busy: 0 }, CHEERS = ['Good health to thee, stranger!', 'Drink deep! The well is free, but it singeth not.', 'To him in stone out there. May he know who sold him.', 'Another? Thou hast an honest thirst!', 'Hast thou heard? The brewer watereth the ale on Mondays.', 'My wife believeth I am at chapel. Thy health!', 'Careful, friend. The floor is lower than it looketh.'];
deeds.push(p => {
  const b = spotOf.bar(); if (houseAt(deed.x, deed.z)?.id !== 7 || clock.night > .85) return;
  offer(b.x, b.z, 2.2, ale.busy > 0 ? '' : 'Buy an ale (1 coin)', () => {
    if (purse.coins < 1) return topLine('You have no coins left.', 3); pay(-1, 'ale'); ale.busy = 3; act(p, 'drink', { blend: .2 }); const m = thing('mug', () => prop([dress(loft([[-.07, .045, .045], [.06, .042, .042]], { seg: 9, sub: 1 }), 0x7a5834), dress(at(oval(.041, .016, .041), 0, .066, 0), 0xf0e6cc), dress(at(new THREE.TorusGeometry(.034, .009, 4, 8), 0, 0, .052, 0, R), 0x5b4226)])); m.position.set(0, -.07, .05); p.u.arms[1].wrist.add(m); m.visible = true;
    ping.gulp(); after(2.6, () => { m.visible = false; ale.k = Math.min(3, ale.k + 1); p.hp = Math.min(p.max, p.hp + 10); }); after(1.1, () => { const f = folkNear(p.x, p.z, 7); townSay(f, ale.k > 2 ? 'Sit thee down, friend. The room will stop turning by and by.' : pickOne(CHEERS)); });
  });
});
everyFrame(51, dt => { ale.busy -= dt; if (!inTown() || still()) { return; } if (ale.k > 0) { ale.k = Math.max(0, ale.k - dt / 45); const s = Math.max(0, ale.k - .6) / 2.4, t = game.time; if (s > 0 && !film.on) { camera.rotateZ(Math.sin(t * .9) * .075 * s); camera.rotateY(Math.sin(t * .63 + 1) * .035 * s); const p = me(); if (p.speed > .5 && !p.dead) { p.kx += Math.cos(p.heading) * Math.sin(t * 1.25) * s * dt * 9; p.kz -= Math.sin(p.heading) * Math.sin(t * 1.25) * s * dt * 9; } } } });
// Dice: both throw two, the higher wins, the same means nobody does.
const diceGame = { bet: 2, busy: 0 }; addEventListener('keydown', e => { if (deed.last.startsWith('Throw the dice') && /^Digit[1-5]$/.test(e.code)) { diceGame.bet = +e.code[5]; deed.wait = 0; } });
function throwDice() {
  const n = Math.min(diceGame.bet, purse.coins); if (!n) return topLine('You have no coins to bet.', 3); diceGame.busy = 2.6; ping.dice(); topLine('The dice roll...', 1.1); const d = () => 1 + Math.floor(Math.random() * 6), mine = [d(), d()], his = [d(), d()], f = folkNear(me().x, me().z, 6), won = Math.sign(mine[0] + mine[1] - his[0] - his[1]);
  after(1.1, () => { topLine(`You: ${mine[0]} + ${mine[1]} = ${mine[0] + mine[1]}.  ${f?.name || 'The other'}: ${his[0]} + ${his[1]} = ${his[0] + his[1]}.  ${won > 0 ? `You win ${n}!` : won < 0 ? `You lose ${n}.` : 'Nobody wins.'}`, 4.5); if (won) pay(won * n, 'dice'); if (f) townSay(f, won > 0 ? pickOne(['Pah! The dice love thee.', 'Fortune is a fool, and so am I.']) : won < 0 ? pickOne(['Ha! Come, throw again.', 'My thanks for thy coin, friend.']) : 'Even! Again, again.'); });
}
deeds.push(() => { const s = spotOf.dice(); if (houseAt(deed.x, deed.z)?.id === 7 && diceGame.busy < 0) offer(s.x, s.z, 1.5, `Throw the dice (bet ${diceGame.bet}, keys 1 to 5)`, throwDice); });
// ----- The market -----
const FOOD = [['bread', 2, 35], ['fish', 2, 40], ['an apple', 1, 15], ['a hot pie', 3, 60]];
const eat = (p, n) => { p.hp = Math.min(p.max, p.hp + n); p.unhurt = 9; play1('cloth', { vol: .3, rate: 1.6 }); };
deeds.push(p => { if (clock.night > .5) return; SPOT.stalls.forEach((s, i) => { const f = FOOD[i], x = s.x, z = s.z + 1.15; if (i === 1 && purse.more?.fish) return offer(x, z, 1.5, `Sell ${purse.more.fish} fish (${purse.more.fish * 2} coins)`, () => { const n = purse.more.fish; purse.more.fish = 0; pay(n * 2, 'fish'); townSay(folkNear(p.x, p.z), 'Fresh from the pond! These will not lie here long.'); });
  offer(x, z, 1.45, `Eat ${f[0]} (${f[1]} coin${f[1] > 1 ? 's' : ''})`, () => { if (purse.coins < f[1]) return topLine('You do not have enough coins.', 3); pay(-f[1], f[0]); eat(p, f[2]); }); }); });
// ----- Fishing -----
const rod = { on: false, t: 0, bite: 0, x: 0, z: 0, float: null, line: null };
const reelIn = () => { if (!rod.on) return; rod.on = false; rod.float.visible = rod.line.visible = false; setArms(me(), rod.was || 0); };
deeds.push(p => {
  const s = SPOT.pond, d = Math.hypot(deed.x - s.x, deed.z - s.z) || 1; if (d > s.r + 1.5) return; if (rod.on) { const now = rod.t > rod.bite; deed.d = 0; deed.text = now ? 'Pull!' : 'Wait for a bite...'; deed.fn = pullFish; return; }
  offer(s.x, s.z, s.r + 1.5, 'Cast a line', () => {
    rod.was = p.kit || 0; setArms(p, 2); if (!rod.float) { rod.float = prop([dress(oval(.05, .06, .05), 0xb5382a), dress(at(oval(.045, .03, .045), 0, -.035, 0), 0xe8dcc0)]); rod.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(21), 3)), new THREE.LineBasicMaterial({ color: 0xd8d2c0 })); rod.line.frustumCulled = false; rod.line.layers.set(1); scene.add(rod.float, rod.line); rod.float.userData.stays = rod.line.userData.stays = true; }
    const k = Math.min(1, 1.9 / d); Object.assign(rod, { on: true, t: 0, bite: 4 + Math.random() * 7, px: p.x, pz: p.z, x: s.x + (deed.x - s.x) * k * .5, z: s.z + (deed.z - s.z) * k * .5 }); p.heading = Math.atan2(s.x - deed.x, s.z - deed.z); play1('swing', { vol: .3, rate: 1.4 }); after(.45, () => { if (rod.on) { ping.splash(rod.float.position); ripple(rod.x, rod.z); } }); });
});
function pullFish() {
  const late = rod.t - rod.bite, p = me(); if (late < 0) { if (rod.t < 1) return; reelIn(); topLine('Too soon. The water is still.', 2.5); return; } reelIn(); ping.splash(rod.float.position); for (let i = 0; i < 14; i++) fling(rod.float.position, _tone2.set((Math.random() - .5) * 2, 2 + Math.random() * 2, (Math.random() - .5) * 2), 0x9fc4d0, { life: .6, size: .03 });
  const f = pickOne(['a carp', 'a perch', 'a small pike', 'an eel']), more = purse.more ||= {}; more.fish = (more.fish || 0) + 1; keepTown(); topLine(`You caught ${f}. You carry ${more.fish} fish. The fish stall buys them.`, 4.5);
}
everyFrame(43, dt => {
  diceGame.busy -= dt; if (!rod.on) return; const p = me(); if (!inTown() || p.dead || Math.hypot(p.x - rod.px, p.z - rod.pz) > .7 || p.move || p.kit !== 2) return reelIn(); if (still()) return; rod.t += dt; const b = rod.t - rod.bite, y = b > 0 ? -.05 + Math.sin(rod.t * 34) * .035 : .03 + Math.sin(game.time * 2) * .012, u = Math.min(1, rod.t / .45);
  if (b > 0 && b - dt <= 0) { ripple(rod.x, rod.z, 1.4); ping.splash(rod.float.position); deed.wait = 0; } if (b > 1.25) { rod.bite = rod.t + 3 + Math.random() * 6; topLine('It got away.', 2); deed.wait = 0; }
  const tip = p.u.axe.localToWorld(_tone2.set(0, 2.3, 0)); rod.float.visible = rod.line.visible = true; rod.float.position.set(tip.x + (TOWN.x + rod.x - tip.x) * u, tip.y + (y + .05 - tip.y) * u * u, tip.z + (rod.z - tip.z) * u); const q = rod.line.geometry.attributes.position, f = rod.float.position; for (let i = 0; i < 7; i++) { const k = i / 6; q.setXYZ(i, tip.x + (f.x - tip.x) * k, tip.y + (f.y - tip.y) * k - Math.sin(k * Math.PI) * (b > 0 ? .05 : .3), tip.z + (f.z - tip.z) * k); } q.needsUpdate = true;
});
// ----- The fire: sit down and listen -----
const TALES = ['Hast thou heard? Nine thousand went east with the king, and one came home.', 'They say the lanterns went out all at once. Lanterns do not do that by themselves.', 'A traitor, I tell thee. A man who ate from the king\u2019s own bowl.', 'And who was it? Nobody knoweth. He may sit at any fire. He may sit at this one.', 'The mason saith the statue is for a dead man. The priest saith, for a living one.', 'My brother walked that road. I keep his lantern lit in the window still.', 'If the king lived, would he not come home? Or would he be ashamed to?', 'Old Marta heareth steps under the street at night. Rats, say I. Rats in boots, saith she.', 'Enough of ghosts! Who hath seen my goose? She hath a white foot and a wicked heart.'];
const tale = { on: 0, i: Math.floor(Math.random() * 9) }; deeds.push(p => { const s = SPOT.fire; if (p.move !== 'listen') offer(s.x, s.z, s.r + 1.8, 'Sit and listen', () => { p.heading = Math.atan2(s.x - deed.x, s.z - deed.z); act(p, 'listen', { blend: .4 }); tale.on = 1.2; }); });
everyFrame(44, dt => { const p = me(); if (!inTown() || p?.move !== 'listen' || still()) return; if (!p.dead) p.hp = Math.min(p.max, p.hp + dt * 2); if ((tale.on -= dt) > 0) return; tale.on = 6.5; townSay(folkNear(p.x, p.z, 6), TALES[tale.i++ % TALES.length], 5); });
// ----- The inn -----
const sleeping = { left: 0, day: 0, who: new Set() }; ASKED.sleep = (p, on) => { on ? sleeping.who.add(p) : sleeping.who.delete(p); for (const q of sleeping.who) if (!players.includes(q)) sleeping.who.delete(q); if (on && players.every(q => sleeping.who.has(q))) { sleeping.who.clear(); clock.t = 1; } };
deeds.push(p => { const b = spotOf.bed(); if (houseAt(deed.x, deed.z)?.id !== 2) return; offer(b.x, b.z, 2, 'Sleep till dawn (5 coins)', () => { if (purse.coins < 5) return topLine('A bed costs 5 coins.', 3); pay(-5, 'a bed'); darken(1, 1.2); sleeping.day = clock.day; sleeping.left = net.on ? 9 : 4; after(1.3, () => askHost('sleep', 1)); if (players.length > 1) topLine('Dawn comes when all of you sleep.', 6); }); });
everyFrame(45, dt => { if (!sleeping.left) return; if (clock.day !== sleeping.day && sleeping.left > 1.2) sleeping.left = 1.2; if ((sleeping.left -= dt) > 0) return; sleeping.left = 0; askHost('sleep', 0); if (!inTown()) return; const p = me(); if (!p.dead) p.hp = p.max; ale.k = 0; purse.bonus = .12; keepTown(); darken(0, 2.4); topLine(clock.day !== sleeping.day ? 'You slept well. Your blows are a little stronger today.' : 'You rested a little. Your blows are stronger until dawn.', 5); });

// ----- Small jobs: five kinds, new ones every morning. A few golden motes show where somebody needs a hand -----
const TOWN_LAMPS = LAMP_POSTS, lampLit = TOWN_LAMPS.map(() => false), lampAt = i => ({ x: TOWN_LAMPS[i][0], z: TOWN_LAMPS[i][1] });
const postLight = TOWN_LAMPS.map(([x, z], i) => { const k = { k: 0, phase: i * 2 }, n = glowSpots.findIndex(s => s[4] < 0 && Math.abs(s[0] - x - .42) < .01 && Math.abs(s[2] - z) < .01), l = lightSpots.find(s => Math.abs(s.x - TOWN.x - x - .42) < .01 && Math.abs(s.z - z) < .01); if (l) l.from = [k]; return { k, n, on: null }; });      // each post burns by itself, once somebody has lit it
const JOBS = [], job = { on: null, step: 0, got: 0, done: 0, day: 0 }; let appleMesh = null; const apples = Array.from({ length: 6 }, () => ({ x: 0, z: 0, on: false }));
function newJobs() {
  const homes = HOUSES.filter(h => h.kind === 'home'); aside(clock.day * 97 + 5, () => { const some = () => homes[Math.floor(rand() * homes.length)], a = some(), b = some(); let c = some(); if (c === a) c = homes[(homes.indexOf(a) + 3) % homes.length]; JOBS.length = 0;
    const s = SPOT.stalls, from = i => ({ x: s[i].x - 1.75, z: s[i].z + 1 }); JOBS.push({ kind: 'sack', load: 1, at: from(3), to: [rand() < .5 ? HOUSES[7] : a], ask: 'Carry a sack', pay: 3, thanks: 'My back thanketh thee!' }, { kind: 'water', load: 2, at: { x: b.step.x + b.out[0] * .5, z: b.step.z + b.out[1] * .5 }, to: [b], ask: 'Fetch water from the well', pay: 3, thanks: 'Bless thee! The pot was dry as a sermon.' },
      { kind: 'apples', load: 0, at: from(2), ask: 'Gather the fallen apples', pay: 3, thanks: 'Not one is lost! Well, one hath a bite in it.' }, { kind: 'bread', load: 3, at: from(0), to: [c], ask: 'Take bread to a house', pay: 2, thanks: 'Still warm! Thou art quick.' }, { kind: 'lamps', load: 0, at: lampAt(Math.floor(rand() * TOWN_LAMPS.length)), ask: 'Light the lanterns', pay: 4, thanks: 'Now the night hath fewer corners.' });
    for (const q of apples) { const w = rand() * TURN, r = 1.6 + rand() * 2.6; q.x = s[2].x + Math.sin(w) * r; q.z = s[2].z + 3 + Math.cos(w) * r * .6; q.on = true; _tone2.set(TOWN.x + q.x, 0, q.z); keepInTown(_tone2, .4); q.x = _tone2.x - TOWN.x; q.z = _tone2.z; } });
  if (job.day !== clock.day) { dropJob(); job.day = clock.day; job.done = purse.more?.jobs?.[0] === clock.day ? purse.more.jobs[1] : 0; lampLit.fill(false); }
}
const dropJob = () => { job.on = null; job.step = 0; job.got = 0; if (me()) setLoad(me(), 0); }, jobOpen = (j, i) => !(job.done >> i & 1) && (j.kind !== 'lamps' || clock.t > .54 && clock.t < .77);
ASKED.job = (p, i) => { job.done |= 1 << (i & 7); if (JOBS[i]?.kind === 'lamps') lampLit.fill(true); }; ASKED.lamp = (p, i) => { lampLit[i | 0] = true; };
function finishJob(where) { const j = job.on, i = JOBS.indexOf(j); dropJob(); askHost('job', i); job.done |= 1 << i; (purse.more ||= {}).jobs = [clock.day, job.done]; pay(j.pay, { sack: 'the sack', water: 'the water', apples: 'the apples', bread: 'the bread', lamps: 'the lanterns' }[j.kind]); townSay(ownerNear(where), j.thanks); }
const ownerNear = () => folkNear(me().x, me().z, 8);
const _jobline = { text: '', way: true, x: 0, z: 0 }, toLine = (text, at) => { _jobline.text = text; _jobline.x = at.x; _jobline.z = at.z; return _jobline; };
function jobLine() {
  const j = job.on; if (!j) return null; if (j.kind === 'sack') return toLine(j.line ||= `Carry the sack to ${houseName(j.to[0].id)}`, j.to[0].step); if (j.kind === 'bread') return toLine(j.line ||= `Bring the bread to ${houseName(j.to[0].id)}`, j.to[0].step);
  if (j.kind === 'water') return job.step ? toLine(j.line2 ||= `Bring the water to ${houseName(j.to[0].id)}`, j.to[0].step) : toLine('Fill the bucket at the well', SPOT.well);
  let best = null, d = 1e9; const x = me().x - TOWN.x, z = me().z, n = j.kind === 'lamps' ? TOWN_LAMPS.length : apples.length; if (j.kind === 'apples' && job.got >= apples.length) return toLine('Bring the apples back to the stall', j.at);
  for (let i = 0; i < n; i++) { if (j.kind === 'lamps' ? lampLit[i] : !apples[i].on) continue; const s = j.kind === 'lamps' ? lampSpots[i] : apples[i], k = (s.x - x) ** 2 + (s.z - z) ** 2; if (k < d) { d = k; best = s; } } return best ? toLine(j.kind === 'lamps' ? 'Light the lanterns' : 'Gather the fallen apples', best) : null;
}
const lampSpots = TOWN_LAMPS.map((l, i) => lampAt(i));
deeds.push(p => {
  if (!job.on) return JOBS.forEach((j, i) => { if (jobOpen(j, i)) offer(j.at.x, j.at.z, 1.5, `${j.ask} (${j.pay} coins)`, () => { job.on = j; job.step = job.got = 0; setLoad(p, j.load); play1('cloth', { vol: .5 }); act(p, 'pickUp', { blend: .15 }); townSay(ownerNear(), pickOne(['Bless thee, stranger. My knees are not what they were.', 'Thou wouldst? I shall not forget it.', 'A kind soul! There is coin in it for thee.'])); if (j.kind === 'apples') { for (const a of apples) a.on = true; } }); });
  const j = job.on, near = (s, r, text, fn) => offer(s.x, s.z, r, text, fn);
  if (j.kind === 'sack' || j.kind === 'bread' || job.step) { const h = j.to[0]; offer(h.step.x, h.step.z, 1.7, j.kind === 'water' ? 'Set down the bucket' : j.kind === 'sack' ? 'Set down the sack' : 'Knock and hand over the bread', () => { act(p, 'pickUp', { blend: .15 }); play1('shut', { vol: .3, rate: 1.9 }); finishJob(h); }); }
  else if (j.kind === 'water') near(SPOT.well, SPOT.well.r + 1.3, 'Fill the bucket', () => { act(p, 'pickUp', { blend: .15 }); ping.splash(_tone2.set(p.x, .8, p.z)); job.step = 1; });
  else if (j.kind === 'lamps') lampSpots.forEach((s, i) => { if (!lampLit[i]) near(s, 1.4, 'Light the lantern', () => { askHost('lamp', i); lampLit[i] = true; play1('torch', { at: _tone2.set(p.x, 1.6, p.z), vol: .6, rate: 1.2 }); if (lampLit.every(v => v)) finishJob(s); }); });
  else if (job.got >= apples.length) near(j.at, 1.7, 'Give back the apples', () => finishJob(j.at));
});
function buildJobs() {                                 // the apples
  if (appleMesh) return; appleMesh = new THREE.InstancedMesh(merge([paint(oval(.05, .046, .05), 0xa8281e), paint(at(box(.008, .03, .008), 0, .055, 0), 0x4a3018)]), new THREE.MeshLambertMaterial({ vertexColors: true }), apples.length); appleMesh.frustumCulled = false; town.add(appleMesh);
}
let mote = 0; everyFrame(46, dt => {
  if (!inTown() || still()) return; if (!appleMesh) return; if (job.day !== clock.day) newJobs(); const p = me(), x = p.x - TOWN.x;
  if (!net.guest && clock.t > .77 && job.on?.kind !== 'lamps') lampLit.fill(true); postLight.forEach((l, i) => { l.k.k = lampLit[i] ? outLamp.k : 0; if (l.on !== lampLit[i] && l.n >= 0) { l.on = lampLit[i]; const a = glowSpots.mesh.geometry.attributes.at; a.setW(l.n, l.on ? .36 : .00001); a.needsUpdate = true; } });      // nobody lit them by nightfall: the townspeople do
  if (job.on?.kind === 'apples') for (const a of apples) if (a.on && Math.hypot(a.x - x, a.z - p.z) < .75) { a.on = false; job.got++; play1('step', { vol: .3, rate: 1.8 }); if (isFree(p) && p.speed < 1) act(p, 'pickUp'); }
  if ((mote -= dt) < 0) { mote = .42; const showing = jobOpen(JOBS[2], 2); appleMesh.visible = showing; if (showing) { apples.forEach((a, i) => appleMesh.setMatrixAt(i, FXM.makeScale(1, 1, 1).setPosition(a.x, a.on ? .05 : -9, a.z))); appleMesh.instanceMatrix.needsUpdate = true; }
    if (!job.on && !below(p)) JOBS.forEach((j, i) => { if (jobOpen(j, i) && Math.hypot(j.at.x - x, j.at.z - p.z) < 16) fling(_tone2.set(TOWN.x + j.at.x + (Math.random() - .5) * .6, .3 + Math.random() * .5, j.at.z + (Math.random() - .5) * .6), _w.set(0, .5, 0), 0xffd873, { life: 1.3, size: .022, fall: 0 }); }); }
});
on('dawn', () => { if (inTown()) newJobs(); });
on('townBegins', first => { buildJobs(); dropJob(); job.day = 0; newJobs(); ale.k = 0; sleeping.left = 0; sleeping.who.clear(); for (const h of HOUSES) h.want = h.open = 0; if (first) after(6, () => topLine('Look round the town. Golden motes show where somebody needs a hand.', 7)); });
on('stage', (s, was) => { if (was === 'town') { reelIn(); dropJob(); for (const p of players) { setArms(p, 0); setLoad(p, 0); } prompt(); } });
on('playerDown', p => { if (p === me() && inTown()) { reelIn(); dropJob(); } });
