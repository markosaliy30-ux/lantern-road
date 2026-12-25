// ---------- Sound (only the clips approved in the sound review) ----------
const SOUND_DATA = /*SOUNDS*/;
const sound = { ctx: null, on: true, clips: {}, loops: {}, seen: new WeakMap() };
function startSound() {                                // browsers need a key press or click first
  if (sound.ctx) { if (sound.on && sound.ctx.state === 'suspended') sound.ctx.resume(); return; }
  const ctx = sound.ctx = new AudioContext();
  sound.master = ctx.createGain(); sound.master.connect(ctx.destination);
  for (const [name, text] of Object.entries(SOUND_DATA)) {
    ctx.decodeAudioData(Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer).then(buffer => {
      let peak = .01;                                  // even out the quiet and loud recordings
      for (const v of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(v));
      sound.clips[name] = { buffer, level: .8 / peak };
      if (['wind', 'birds', 'candle', 'battle', 'tune'].includes(name)) sound.loops[name] = play(name, 0, 1, true);
    });
  }
}
function play(name, volume, rate = 1, loop = false, from = 0) {
  const clip = sound.clips[name];
  if (!clip || (!loop && volume < .01)) return null;
  const source = sound.ctx.createBufferSource(), gain = sound.ctx.createGain();
  source.buffer = clip.buffer; source.loop = loop; source.playbackRate.value = rate;
  gain.gain.value = volume * clip.level;
  source.connect(gain).connect(sound.master);
  source.start(0, from);
  return { gain, source, level: clip.level };
}
const nearness = (x, z, reach = 16) => Math.max(0, 1 - Math.hypot(x - mine.x, z - mine.z) / reach) ** 2;
// Recorded voices, unpacked the first time each is heard.
const VOICES = /*VOICES*/;
const spoken = {};
function speak(n, name, must) {
  if (!sound.on || !sound.ctx || !VOICES[name]) return;
  const loud = n.boss ? 1 : Math.max(.12, nearness(n.x, n.z, 24)), now = performance.now() / 1000;
  if (loud < .125 && !must) return;
  sound.talking = now + 1.2;
  (spoken[name] ||= sound.ctx.decodeAudioData(Uint8Array.from(atob(VOICES[name]), c => c.charCodeAt(0)).buffer)).then(buffer => {
    const s = sound.ctx.createBufferSource(), g = sound.ctx.createGain(); s.buffer = buffer; s.playbackRate.value = n.tone || 1; g.gain.value = loud * .95;
    if (must && sound.voice) sound.voice.gain.setTargetAtTime(.12, sound.ctx.currentTime, .05);   // let the important words through
    s.connect(g).connect(sound.master); s.start(); sound.voice = g; sound.talking = performance.now() / 1000 + buffer.duration / (n.tone || 1); sound.said = (sound.said || 0) + 1;
  });
}
function updateAudio() {
  if (!sound.ctx || !sound.on) return;
  const clock = sound.ctx.currentTime, elapsed = Math.min(.1, clock - (sound.last ?? clock));
  sound.last = clock;
  const set = (name, volume) => { const l = sound.loops[name]; if (l) l.gain.gain.setTargetAtTime(volume * l.level, sound.ctx.currentTime, .6); };
  const fighting = hero.down <= 0 && npcs.some(n => n.angry && Math.hypot(n.x - hero.x, n.z - hero.z) < 16);
  set('wind', deep.under ? 0 : indoors ? .04 : mine.cave ? .015 : .12);      // hook: mere
  set('birds', (mine.cave || deep.under ? 0 : 1) * (1 - day.dark) * (inTown(hero.x, hero.z) ? .07 : .2) * (fighting ? .3 : 1) * (indoors ? .2 : 1));
  set('candle', .3 * Math.max(...(indoors?.room ? indoors.room.lights : lanterns).map(l => nearness(l.at.x, l.at.z, 5))));
  set('battle', fighting ? .35 : 0);
  set('tune', (fighting ? 0 : inTown(hero.x, hero.z) ? .22 : .1) * (1 - Math.min(1, sorrow * 1.6)));      // the music stops when someone dies
  // Compare each person with the last frame to find the moment something happens.
  for (const a of [hero, ...awake, ...friends]) {
    const now = { stride: Math.floor(a.phase / Math.PI), air: a.y > 0, move: a.move, t: a.t, hp: a.hp, clash: a.clash || 0 };
    const was = sound.seen.get(a) || now;
    sound.seen.set(a, now);
    const near = nearness(a.x, a.z), me = a === hero ? 1 : .6, rate = .92 + Math.random() * .16;
    if (now.stride !== was.stride && (!a.fiend || hunting(a)) && !a.grendel && a.speed > .4 && !now.air && !a.swim && !a.dive) play('step', near * (a === hero ? .28 : .12), rate);
    if (now.air && !was.air) play('cloth', near * .5 * me, rate);
    if (was.air && !now.air) play('land', near * .5 * me * clamp((a.hop?.hit || SPRING) / SPRING, .5, 1.7), rate);
    if (now.clash > was.clash) play('ring', near * .5, 1.25 + Math.random() * .15);   // blades meet
    else if (now.hp < was.hp - 1.2) {                             // a blade has landed
      const heavy = a !== hero && MOVES[hero.move]?.heavy;
      play(heavy ? 'blow' : 'hit', near * .7, rate);
      if (a === hero) play('hurt', .6, rate);
    }
    if (!a.move) continue;
    const before = now.move === was.move ? was.t : 0, passed = at => before < at && now.t >= at;
    if (a.move === 'draw' && passed(.3)) play('ring', near * .55 * me, rate);
    if (a.move === 'sheathe' && passed(.15)) play('draw', near * .55 * me, rate);
    if (a.move === 'roll') { if (passed(.05)) play('cloth', .5, rate * .9); if (passed(.56)) play('land', .4, rate); }
    const hit = MOVES[a.move]?.hit;
    if (hit && passed(hit[0])) play(MOVES[a.move].heavy ? 'heavy' : 'swing', near * .7 * me, rate);
  }
  fiendVoice(elapsed); grendelVoice(elapsed);
  if (!mine.cave) for (const d of ducks) {
    if (d.act === 'dabble' && sound.seen.get(d) !== 'dabble') play('splash', nearness(d.x, d.z) * .5, .9 + Math.random() * .2);
    sound.seen.set(d, d.act);
    if (d.mother) continue;                            // ducklings stay quiet
    const startled = Math.hypot(hero.x - d.x, hero.z - d.z) < d.pond.r * .45 + 1.6;
    d.hush = (d.hush ?? 2 + Math.random() * 9) - elapsed;
    if (d.hush <= 0 || (startled && !d.wasStartled)) {
      play('quack', nearness(d.x, d.z, 22) * .6, .93 + Math.random() * .14);
      d.hush = 6 + Math.random() * 14;
    }
    d.wasStartled = startled;
  }
}
function toggleSound() {
  startSound();
  sound.on = !sound.on;
  if (sound.on) sound.ctx.resume(); else { sound.ctx.suspend(); }
  setRow('sound', sound.on ? 'On' : 'Off'); save('sound', sound.on);
}
addEventListener('keydown', () => startSound()); addEventListener('pointerdown', () => startSound());
document.addEventListener('visibilitychange', () => { if (!sound.ctx) return; if (document.hidden) sound.ctx.suspend(); else if (sound.on) sound.ctx.resume(); });
$('sound').onclick = () => toggleSound();
if (SAVE.sound === false) { sound.on = false; setRow('sound', 'Off'); }

