// ---------- Sound: the dead men's chant, his voice, steel, stone and fire ----------
const CLIPS = /*SOUNDS*/, SPOKEN = /*VOICES*/;
const audio = { ctx: null, bufs: {}, loops: {}, song: '', speaking: null };
const unpack = async (list, tag) => { for (const [k, b] of Object.entries(list)) { const a = Uint8Array.from(atob(b), c => c.charCodeAt(0)); try { audio.bufs[tag + k] = await audio.ctx.decodeAudioData(a.buffer); } catch { /* skip what this browser cannot read */ } } };
let ready = null;
function wakeUp() {                                     // the first press: browsers keep quiet until then
  if (audio.ctx) { if (audio.ctx.state !== 'running') audio.ctx.resume(); return ready; }
  const c = audio.ctx = new (window.AudioContext || window.webkitAudioContext)(), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
  audio.out = g(settings.volume); const press = c.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 5; audio.out.connect(press); press.connect(c.destination);
  // The room: stone answers for three seconds in the hall, shorter in the tunnel.
  const n = c.sampleRate * 3.2 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let s = 0; s < 2; s++) { const d = ir.getChannelData(s); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * (.55 - .45 * i / n); d[i] = low * Math.exp(-i / c.sampleRate * 2.1); } }
  const room = c.createConvolver(); room.buffer = ir; audio.room = g(.3); audio.room.connect(room); room.connect(audio.out);
  audio.music = g(settings.music); audio.duck = g(1); audio.music.connect(audio.duck); audio.duck.connect(audio.out); audio.voice = g(1.5); audio.voice.connect(audio.out); { const w = g(.4); audio.voice.connect(w); w.connect(audio.room); }
  return ready = unpack(CLIPS, '').then(() => { audio.up = true; }).then(() => unpack(SPOKEN, 'v:'));
}
on('settings', () => { if (audio.ctx) { audio.out.gain.value = settings.volume; audio.music.gain.value = settings.music; } });
const earAt = V(0, 0, 0);
function play1(name, { at = null, vol = 1, rate = 1, vary = .06, room = .5, far = 22, wait = 0 } = {}) {
  const c = audio.ctx, b = audio.bufs[name]; if (!c || !b || c.state !== 'running') return null;
  let k = vol, pan = 0; if (at) { earAt.copy(at).applyMatrix4(camera.matrixWorldInverse); const d = earAt.length(); k *= 1 / (1 + (d / 7) ** 2 * .6); if (d > far * 3) return null; pan = clamp(earAt.x / (d + 2), -.8, .8); }
  const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = k; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(audio.out);
  const w = c.createGain(); w.gain.value = room; p.connect(w); w.connect(audio.room); s.start(c.currentTime + wait); s.onended = () => { p.disconnect(); w.disconnect(); }; return { s, g };
}
function loop(name, vol, { fade = 2, to = audio.out, sync = null } = {}) {   // a sound that goes on; vol 0 lets it die away
  const c = audio.ctx, b = audio.bufs[name]; let l = audio.loops[name]; if (!c || !b) return;
  if (!l) { if (!vol) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(to); s.start(0, sync ? sync % b.duration : 0); l = audio.loops[name] = { s, g, began: c.currentTime - (sync || 0), want: -1 }; }
  if (l.want !== vol) { l.want = vol; l.g.gain.cancelScheduledValues(c.currentTime); l.g.gain.setTargetAtTime(vol, c.currentTime, fade / 3); }
}
// The song has three layers of the same length and beat, so one slides into the other.
const SONG = { none: [0, 0, 0], hum: [.55, 0, 0], chant: [.12, .62, 0], rage: [0, .12, .8] };
function sing(which, fade = 2) { audio.song = which; audio.songFade = fade; }
everyFrame(70, dt => {
  if (!audio.up) return; const t = audio.loops.chant0 ? audio.ctx.currentTime - audio.loops.chant0.began : 0, w = SONG[audio.song] || SONG.none;
  ['chant0', 'chant1', 'chant2'].forEach((n, i) => { if (w[i] || audio.loops[n]) { if (!audio.loops.chant0 && i) loop('chant0', .0001, { to: audio.music }); loop(n, w[i], { fade: audio.songFade, to: audio.music, sync: t || null }); } });
  if (inTown()) { loop('air', below(me()) ? .4 : 0); const f = below(me()) ? 9e9 : clock.t > .97 ? 9e9 : Math.hypot(me().x - TOWN.x - SPOT.fire.x, me().z - SPOT.fire.z); loop('fire', Math.round(20 * .4 / (1 + (f / 4) ** 2)) / 20); return; }
  loop('air', game.stage === 'title' || game.stage === 'wake' || game.stage === 'book' ? .5 : .28); loop('fire', game.stage === 'fight' ? .1 : .16);
});

// ----- His words -----
const SAYS = {
  'notice': ['So. The dead were right. They told me you would come.'],
  'enter': { 1: 'One pair of footsteps. I would know that tread among nine thousand.', 2: 'You two. I knew your footsteps before the gate had moved.', 3: 'You all. So many footsteps, and not one of them honest.' },
  'traitor': { 1: 'Traitor! A wall only falls when a friend removes the stone.', 2: 'Traitors, you two! A wall only falls when a friend removes the stone.', 3: 'Traitors, you all! A wall only falls when a friend removes the stone.' },
  'helm': ['Look at me. This is the face that your silence bought!'],
  'fight': ['Come, then. The truth is a blade, and I have kept it sharp!'],
  'retry-1': { 1: 'You came back. Traitors usually run.', 2: 'You two came back. Traitors usually run.', 3: 'You all came back. Traitors usually run.' },
  'retry-2': ['Twice you have died, and you have only learned how to fall.'],
  'retry-3': ['A patient river drowns the strongest swimmer. Come, then. Drown.'],
  'retry-4': ['This is the last candle, soldier. Do not waste its light.'],
  'down-1': ['Sleep. My men were never allowed to.'], 'down-2': ['Betrayal is quick. Regret is not.'], 'down-3': ['Even now, you will not say their names.'], 'down-4': ['He who sells his brothers is always paid in dust.'],
  'lost': ['Go, then. I will not give you the mercy of a grave.'],
  'phase': ['Lend me your sword, brother. One hand for justice. One hand for grief!'], 'taken': ['The dead do not rest. They wait!'],
  'won-1': ['Wait. Those eyes. There is somebody else behind them.'], 'won-2': ['It was never your hand. Somebody wore you, like a glove.'], 'won-3': ['Forgive me, soldier. I mourned my men, and I hated the last one living.'],
  'one-left': ['Your friend is quiet now. Loneliness is an honest teacher.']
};
const crowd = () => players.length > 2 ? 3 : players.length;
// He never talks over himself: a line waits until the one before it has been said to the end.
const speech = { left: 0, line: null, queue: [] };
const inFight = key => key.startsWith('adapt-') || key === 'one-left';
function sayLine(key, given) {
  const say = SAYS[key], many = say && !Array.isArray(say), text = many ? say[crowd()] : say ? say[0] : given || LEARN.find(l => 'adapt-' + l.key === key)?.line; if (!text) return 0;
  const id = many ? `${key}.${crowd()}` : key, long = audio.bufs['v:' + id]?.duration || 2 + text.length * .05; if (!inFight(key)) speech.queue = speech.queue.filter(l => !inFight(l.key));      // what he had to say about the fight is old news now
  if (speech.line?.key === key || speech.queue.some(l => l.key === key)) return long;
  speech.queue.push({ key, id, text, long }); if (speech.left <= 0) nextLine(); return long;
}
function nextLine() {
  const l = speech.line = speech.queue.shift() || null; if (!l) return; const b = audio.bufs['v:' + l.id], c = audio.ctx; speech.left = l.long + .4; if (settings.words) subtitle(l.text, l.long + .35); emit('speaks', l.key, l.long);
  if (!c || !b) return; const s = c.createBufferSource(); s.buffer = b; s.connect(audio.voice); s.start(); audio.speaking = s; const d = audio.duck.gain; d.cancelScheduledValues(c.currentTime); d.setTargetAtTime(.3, c.currentTime, .12); d.setTargetAtTime(1, c.currentTime + b.duration, .6);
}
function hush() { speech.queue.length = 0; speech.left = 0; speech.line = null; try { audio.speaking?.stop(); } catch { /* it had ended */ } }      // only when somebody skips or leaves
everyFrame(63, dt => { if (speech.left > 0 && (speech.left -= dt) <= 0) { speech.line = null; nextLine(); } });
on('say', sayLine);

// ----- What is heard when -----
const foot = V(0, 0, 0), spot = (w, p) => p || (w && w.x !== undefined ? foot.set(w.x, w.y + 1, w.z) : null);
on('torch', (i, pos) => play1('torch', { at: pos, vol: .9, rate: .9 })); on('pageTurn', () => play1('page', { vol: .8 })); on('bookShut', () => { play1('shut', { vol: 1.5, vary: 0, room: 1 }); loop('air', .1, { fade: .2 }); });
on('openGate', () => play1('gate', { vol: 1.3, vary: 0, room: .9 })); on('step', (w, pos, heavy) => w === king ? play1('kstep', { at: spot(w, pos), vol: heavy ? 1.1 : .8, rate: .86, vary: .1 }) : play1('step', { at: spot(w, pos), vol: heavy ? .55 : .32, vary: .13, room: .35 }));
on('swing', (w, heavy) => play1(w === king ? 'kswing' : 'swing', { at: spot(w), vol: w === king ? 1.2 : .7, rate: heavy ? .82 : 1, vary: .08 }));
on('hit', (w, target, damage, pos) => { play1('flesh', { at: spot(target, pos), vol: damage > 25 ? 1.2 : .85, rate: damage > 25 ? .85 : 1 }); if (target === king) play1('mail', { at: spot(target, pos), vol: .5 }); });
on('parry', (p, pos) => { play1('parry', { at: spot(p, pos), vol: 1.5, vary: .03, room: 1 }); }); on('blocked', (p, pos) => play1('block', { at: spot(p, pos), vol: 1 })); on('roll', p => play1('cloth', { at: spot(p), vol: .7 }));
on('helmet', pos => play1('helmet', { at: spot(null, pos), vol: 1.4, vary: 0, room: 1 })); on('blow', (pos, size = 1) => play1('slam', { at: spot(null, pos), vol: .7 + .5 * Math.min(1.5, size), rate: 1.05 - .15 * Math.min(1.5, size), room: .9 }));
on('taken', () => { play1('holy', { vol: 1.3, vary: 0, room: 1 }); sing('rage', 1.2); }); on('hooked', p => play1('chain', { at: spot(p), vol: 1.2 })); on('adapt', () => play1('holy', { vol: .35, rate: .7 }));
on('phase', () => sing('none', .5));                   // his dead fall silent while he takes the sword from one of them
on('playerDown', p => play1('mail', { at: spot(p), vol: .8, rate: .8 }));
on('stage', s => { if (s === 'title') sing('hum', 4); if (s === 'wake') sing('none', 5); if (s === 'hall' || s === 'dare') sing('none', 1.6);      // nothing but your own steps
  if (s === 'king') sing('hum'); if (s === 'fight') sing(king.phase > 1 ? 'rage' : 'chant', 1.5); if (s === 'down') { sing('hum', 3); play1('bell', { vol: 1, vary: 0, rate: .8 }); } if (s === 'won') sing('none', 4); if (s === 'lost') { sing('none', 2); after(5.2, () => play1('bell', { vol: 1.2, vary: 0, rate: .7 })); } });
addEventListener('pointerdown', wakeUp); addEventListener('keydown', wakeUp);
