// ---------- Voices: talking to the friends who are near ----------
// Off until a player turns it on, and off again the moment they leave the room. Voices go straight from browser to browser.
// Nothing is recorded, kept or sent anywhere else, and no words are looked at here: the monsters only get one number, how loud it is.
// (Understanding words is something else, with a switch of its own that is off until asked for: 22r-words.js.)
//   voice.on      this player has turned voices on        voice.level   how loud they are being now, 0..1
//   a.loud        what a friend's own computer says of them: undefined voices off, -1 on but silent (muted, no microphone), else 0..1
// Two players who both have voices on are joined directly, guests too. The room's own lines carry only the introductions,
// so nobody from outside the room can ever be on the other end. If a line fails, the game does not care.
const voice = { on: false, busy: false, muted: false, level: 0, ctx: null, mic: null, track: null, out: null, echo: null, links: new Map(), tries: new Map(), hushed: new Set(), says: '', step: null, turn: 0, clock: 0, held: 0, db: -99, hush: false };
const EARSHOT = 35;                                    // metres: beyond this nothing is heard
const ICE_ELSE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const ears = { whisper: -52, talk: -34 };             // loudness on this microphone, in decibels; "Set my voice" measures them
if (Array.isArray(SAVE.voice) && SAVE.voice.length === 2 && SAVE.voice.every(num) && SAVE.voice[1] - SAVE.voice[0] >= 6) [ears.whisper, ears.talk] = SAVE.voice;
// 0 nothing, about .15 a whisper, .5 ordinary talk, over .7 loud, over .88 shouting.
const loudnessOf = db => { const x = (db - ears.whisper) / (ears.talk - ears.whisper); return x <= 0 ? .15 * clamp((x + .4) / .4, 0, 1) : x <= 1 ? .15 + .35 * x : Math.min(1, .5 + (db - ears.talk) / 32); };
// How loud somebody's real voice is right now, 0..1. Players without a microphone, or with voices off, are always 0.
function voiceNoise(a) {
  if (a === mine) return voice.on ? voice.level : 0;
  return a?.friend && a.loud > 0 && performance.now() - a.loudAt < 1500 ? a.loud : 0;
}
const voiceWord = a => a === mine ? !voice.on ? -2 : voice.track && !voice.muted ? near2(voice.level) : -1 : a.loud ?? -2;      // the number that travels with every packet
function heardVoice(a, v) {
  if (!a || a === mine) return; const was = a.loud; a.loud = !num(v) || v < -1 ? undefined : v < 0 ? -1 : Math.min(1, v); a.loudAt = performance.now();
  if ((was === undefined) !== (a.loud === undefined)) {
    if (a.loud === undefined) closeLink(a.id); else if (!voice.on && !voice.busy) note(a.name + ' wants to talk. ' + PRESSN + ' to turn on your voice too'); else if (voice.on) note(a.name + ' can talk with you now, when you are near each other');
    redrawVoices();
  }
}

// ----- What one player hears of another -----
const PRESSN = matchMedia('(pointer: coarse)').matches ? 'Tap the microphone' : 'Press N';
const sunken = a => inVale(a) && (a.base || 0) < -1.3 || a === mine && ['under', 'throat'].includes(a.fall?.stage);      // head under water
function voicePath(a, me = mine) {                     // how loud, how dull (the highest tone that gets through), how much echo
  const dx = a.x - me.x, dz = a.z - me.z, dy = (a.base || 0) + (a.y || 0) - (me.base || 0) - (me.y || 0), d = Math.hypot(dx, dy, dz);
  if (!a.cave !== !me.cave || d >= EARSHOT) return { gain: 0, low: 400, echo: 0, d };      // no sound finds the way
  let gain = (3 / Math.max(3, d)) ** .85 * smooth(EARSHOT - d, 0, 14), low = 16000 - 11000 * smooth(d, 6, EARSHOT);
  if ((a.house || null) !== (me.house || null)) for (const h of [a.house, me.house]) if (h) { const open = clamp(h.door?.open || 0, 0, 1); gain *= .32 + .5 * open; low = Math.min(low, 520 + 2600 * open); }
  const wetA = sunken(a), wetB = sunken(me); if (wetA || wetB) { gain *= wetA && wetB ? .8 : .4; low = Math.min(low, wetA && wetB ? 850 : 420); } else if (a.swim || me.swim) low = Math.min(low, 3400);      // water in the ears
  return { gain, low, echo: me.cave ? .25 + .5 * smooth(d, 2, 22) : 0, d };
}

// ----- The microphone -----
const MICTROUBLE = { NotAllowedError: 'The browser did not give the game your microphone. You hear your friends, but they do not hear you. Allow it beside the page\'s address, then turn voices off and on.', NotFoundError: 'No microphone was found. You hear your friends, but they do not hear you.', NotReadableError: 'Another program is holding the microphone. You hear your friends, but they do not hear you.' };
async function voiceOn() {
  if (voice.on || voice.busy || !net.on) return;
  if (!globalThis.RTCPeerConnection || !globalThis.AudioContext) { voice.says = 'This browser cannot carry voices.'; return redrawVoices(); }
  const turn = ++voice.turn, ctx = new AudioContext(), stale = () => turn !== voice.turn || !net.on; ctx.resume().catch(() => {});      // made inside the click, or some browsers keep it silent
  voice.busy = true; voice.says = 'The browser is asking for your microphone…'; redrawVoices();
  let mic = null, says = '';
  try { mic = await askMic(); } catch (e) { says = MICTROUBLE[e?.name] || 'The microphone cannot be used here. You hear your friends, but they do not hear you.'; }
  if (stale()) { mic?.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); return; }
  Object.assign(voice, { on: true, busy: false, muted: false, level: 0, ctx, says }); voice.tries.clear();
  const out = voice.out = ctx.createGain(), guard = ctx.createDynamicsCompressor(); out.connect(guard).connect(ctx.destination);      // three friends shouting at once stay bearable
  voice.echo = null; if (mic) try { wireMic(mic); } catch { dropMic(); mic.getTracks().forEach(t => t.stop()); voice.says = 'The microphone cannot be used here. You hear your friends, but they do not hear you.'; }
  await listMics(); redrawVoices(); drawParty(); if (turn !== voice.turn) return;
  if (!voice.track) note(voice.says); else if (friends.some(a => a.loud !== undefined)) note('Your microphone is on. Stand near each other to talk'); else note('Your microphone is on. Your friends must turn on their voices too');
}
// The microphone the player chose, or the browser's own choice. If it is no longer there, any other.
async function askMic(id = SAVE.micId) {
  if (!navigator.mediaDevices?.getUserMedia) throw { name: 'none' };
  const want = { echoCancellation: true, noiseSuppression: true, autoGainControl: false };      // no automatic loudness: a whisper must stay a whisper. learnVoice lifts quiet microphones instead
  try { return await navigator.mediaDevices.getUserMedia({ audio: id ? { ...want, deviceId: { exact: id } } : want, video: false }); }
  catch (e) { if (e?.name === 'NotAllowedError' || !id && e?.name === 'NotFoundError') throw e; return navigator.mediaDevices.getUserMedia({ audio: true, video: false }); }
}
async function listMics() { try { voice.mics = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'communications'); } catch { voice.mics = []; } }
const micName = () => voice.mic?.getAudioTracks()[0]?.label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '').slice(0, 40) || 'Microphone';
async function nextMic() {                             // the next microphone in the list takes over; the lines to friends stay up
  if (!voice.on || voice.busy) return; const turn = voice.turn; voice.busy = true; await listMics();
  const l = voice.mics || [], now = voice.micId ?? voice.mic?.getAudioTracks()[0]?.getSettings().deviceId, to = l.length ? l[(l.findIndex(d => d.deviceId === now) + 1) % l.length] : null; let mic = null;
  dropMic(); voice.says = '';                          // some headsets and laptops only open one microphone at a time
  try { mic = await askMic(to?.deviceId); } catch (e) { voice.says = MICTROUBLE[e?.name] || 'That microphone cannot be used.'; }
  if (turn !== voice.turn || !voice.on) { mic?.getTracks().forEach(t => t.stop()); voice.busy = false; return; }
  voice.busy = false; if (mic) try { wireMic(mic); if (to) save('micId', voice.micId = to.deviceId); } catch { dropMic(); mic.getTracks().forEach(t => t.stop()); voice.says = 'That microphone cannot be used.'; }
  voice.muted = false; redrawVoices();
}
navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (voice.on) listMics().then(redrawVoices); });      // a headset plugged in: it appears in the list
function wireMic(mic) {
  voice.floor = null; voice.said = voice.dumb = 0; if (!SAVE.voice) { ears.whisper = -52; ears.talk = -34; }
  const ctx = voice.ctx, from = ctx.createMediaStreamSource(mic), meter = ctx.createAnalyser(), lift = voice.lift = ctx.createGain(), guard = ctx.createDynamicsCompressor(), to = ctx.createMediaStreamDestination();
  meter.fftSize = 1024; from.connect(meter); from.connect(lift).connect(guard).connect(to); liftMic();
  Object.assign(voice, { mic, meter, heardNow: new Float32Array(1024), track: to.stream.getAudioTracks()[0] });
  mic.getAudioTracks()[0].onended = () => { if (voice.mic !== mic) return; dropMic(); voice.says = 'The microphone was unplugged or taken away. You still hear your friends.'; redrawVoices(); };
}
const liftMic = () => { if (voice.lift) voice.lift.gain.setTargetAtTime(clamp(10 ** (Math.min(-24 - ears.talk, Math.max(10, -46 - (voice.floor ?? -60))) / 20), .7, 50), voice.ctx.currentTime, .15); };      // quiet microphones are lifted, so that ordinary talk is equally loud from everybody
// Every microphone is different: a headset can be thirty times quieter than another. The game learns from the talk itself what
// ordinary talk is on this one, quickly at first and then slowly, so that a shout is still a shout and a whisper a whisper.
function learnVoice(db, dt) {
  if (db > -95) voice.floor = voice.floor == null ? db : voice.floor + (db - voice.floor) * (1 - Math.exp(-dt / (db < voice.floor ? .25 : 14)));
  if (db < -78) voice.dumb += dt; else voice.dumb = 0;
  if (voice.dumb > 8 && !voice.says) { voice.says = 'Nothing at all comes from this microphone. Is it muted on the headset? Or try another one: “Which microphone”.'; note('Your microphone is silent. Look in the menu, under Multiplayer'); redrawVoices(); } else if (!voice.dumb && voice.says.startsWith('Nothing at all')) { voice.says = ''; redrawVoices(); }
  if (SAVE.voice || voice.step || voice.floor == null || db < voice.floor + 10 || db < -72) return;
  voice.said += dt; if (voice.said < .25) return; const to = clamp(db, -64, -18); ears.talk += (to - ears.talk) * (1 - Math.exp(-dt / Math.min(10, .3 + voice.said * .6))); ears.whisper = ears.talk - 18; liftMic();
}
function dropMic() { voice.mic?.getTracks().forEach(t => { t.onended = null; t.stop(); }); Object.assign(voice, { mic: null, track: null, meter: null, lift: null, level: 0, step: null, db: -99 }); }
function voiceOff() {                                  // everything is let go at once: lines, sound and microphone
  voice.turn++; voice.busy = false; for (const id of [...voice.links.keys()]) closeLink(id, true);
  dropMic(); voice.ctx?.close().catch(() => {}); Object.assign(voice, { on: false, muted: false, ctx: null, out: null, echo: null, says: '' }); showMic(); redrawVoices();
}
function muteMe(yes = !voice.muted) { if (!voice.track) return; voice.muted = yes; for (const t of voice.mic.getAudioTracks()) t.enabled = !yes; voice.level = 0; voice.step = null; note(yes ? 'Muted. ' + PRESSN + ' to talk again' : 'Your microphone is on'); showMic(); mindEars(); redrawVoices(); }      // hook: words (muted: the villagers do not hear you either)
function micKey() {                                    // the key N, the button on the screen
  if (!net.on) return void (earKey() || note('Voices are for playing with friends'));      // hook: words
  if (!voice.on) return voice.busy ? undefined : void voiceOn(); if (!voice.track) return note('No microphone. Turn voices off and on in the menu to try again'); muteMe();
}
addEventListener('pagehide', () => voiceOff());
for (const type of ['pointerup', 'click', 'keydown']) addEventListener(type, () => { if (voice.ctx?.state === 'suspended') voice.ctx.resume().catch(() => {}); });

// ----- The lines between players -----
// The one with the lower number calls. Every call has its own mark (s), so words from an older call are never mistaken for this one's.
const tellVoice = (id, d) => net.host ? send(net.conns.get(id), { k: 'voice', from: 0, d }) : toHost({ k: 'voice', to: id, d });
const VOICE_WORDS = ['offer', 'answer', 'ice', 'again', 'bye'];
function cleanVoice(d) {                               // only what a line needs, and nothing long
  if (!d || typeof d !== 'object' || !VOICE_WORDS.includes(d.t) || d.t !== 'again' && (typeof d.s !== 'string' || !/^[0-9a-f]{8}$/.test(d.s))) return null;
  if (d.t === 'offer' || d.t === 'answer') return typeof d.sdp === 'string' && d.sdp.length < 14000 ? { t: d.t, s: d.s, sdp: d.sdp } : null;
  if (d.t === 'ice') { const c = d.c; return c && typeof c.candidate === 'string' && c.candidate.length < 1200 ? { t: 'ice', s: d.s, c: { candidate: c.candidate, sdpMid: typeof c.sdpMid === 'string' ? c.sdpMid.slice(0, 40) : null, sdpMLineIndex: Number.isInteger(c.sdpMLineIndex) ? c.sdpMLineIndex : null } } : null; }
  return { t: d.t, s: d.s };
}
fromGuest.voice = (a, m) => {                          // the host passes introductions on between two members of the room, nothing else
  const now = performance.now(); if (now - (a.wordsAt || 0) > 10000) { a.wordsAt = now; a.words10 = 0; } if (++a.words10 > 300) return;
  const d = cleanVoice(m.d); if (!d || m.to === a.id) return; if (m.to === 0) return void hearLink(a.id, d); if (byId(m.to)) send(net.conns.get(m.to), { k: 'voice', from: a.id, d });
};
fromHost.voice = m => { const d = cleanVoice(m.d); if (d && num(m.from) && m.from !== net.id && byId(m.from)) hearLink(m.from, d); };
function openLink(id, s) {
  closeLink(id); const pc = new RTCPeerConnection(net.peer?.options?.config || ICE_ELSE), l = { id, pc, s, age: 0, good: 0, bad: 0, dead: false, early: [], late: [], told: false, ready: false, ways: null };
  voice.links.set(id, l); const mine2 = () => voice.links.get(id) === l;
  pc.onicecandidate = e => { if (!e.candidate || !mine2()) return; const d = { t: 'ice', s, c: e.candidate.toJSON() }; if (l.told) tellVoice(id, d); else l.late.push(d); };
  pc.ontrack = e => { if (mine2() && e.track.kind === 'audio' && !l.ways) wireFriend(l, e.track); };
  pc.onconnectionstatechange = () => { if (mine2()) { if (pc.connectionState === 'failed') l.dead = true; redrawVoices(); } };
  return l;
}
const spoken2 = (l, d) => { tellVoice(l.id, d); l.told = true; for (const w of l.late.splice(0)) tellVoice(l.id, w); };
async function callFriend(id) {
  const l = openLink(id, [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join(''));
  try { l.send = l.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender; const o = await l.pc.createOffer(); await l.pc.setLocalDescription(o); if (voice.links.get(id) === l) spoken2(l, { t: 'offer', s: l.s, sdp: o.sdp }); } catch { l.dead = true; }
}
async function hearLink(id, d) {
  if (!voice.on) return; let l = voice.links.get(id);
  try {
    if (d.t === 'offer') {
      if (id > net.id) return; l = openLink(id, d.s); await l.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); if (voice.links.get(id) !== l) return;
      const t = l.pc.getTransceivers()[0]; t.direction = 'sendrecv'; l.send = t.sender; await heardIce(l); const a = await l.pc.createAnswer(); await l.pc.setLocalDescription(a); if (voice.links.get(id) === l) spoken2(l, { t: 'answer', s: l.s, sdp: a.sdp });
    } else if (d.t === 'again') { if (id > net.id && (!l || l.age > 2)) { if (l) l.dead = true; } }
    else if (!l || d.s !== l.s) return;
    else if (d.t === 'answer') { if (l.pc.signalingState !== 'have-local-offer') return; await l.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); await heardIce(l); }
    else if (d.t === 'ice') { if (l.ready) await l.pc.addIceCandidate(d.c).catch(() => {}); else if (l.early.length < 60) l.early.push(d.c); }
    else closeLink(id);
  } catch { if (l && voice.links.get(id) === l) l.dead = true; }
}
async function heardIce(l) { l.ready = true; for (const c of l.early.splice(0)) await l.pc.addIceCandidate(c).catch(() => {}); }
function closeLink(id, tell2) {
  const l = voice.links.get(id); if (!l) return; voice.links.delete(id); if (tell2) tellVoice(id, { t: 'bye', s: l.s });
  l.pc.onicecandidate = l.pc.ontrack = l.pc.onconnectionstatechange = null; try { l.pc.close(); } catch { /* already gone */ }
  if (l.tag) { l.tag.srcObject = null; } if (l.ways) for (const n of Object.values(l.ways)) n.disconnect(); l.ways = null;
}
function voiceGone(a) { closeLink(a.id); voice.tries.delete(a.id); voice.hushed.delete(a.id); }      // a friend has left
function wireFriend(l, track) {                        // friend -> dullness -> loudness -> direction -> your ears, with a side way through the cave's echo
  const ctx = voice.ctx, stream = new MediaStream([track]); l.tag = new Audio(); l.tag.muted = true; l.tag.srcObject = stream; l.tag.play().catch(() => {});      // Chrome only lets a friend's sound flow once an audio element holds it too
  const from = ctx.createMediaStreamSource(stream), low = ctx.createBiquadFilter(), loud = ctx.createGain(), way = ctx.createPanner(), back = ctx.createGain();
  low.type = 'lowpass'; low.Q.value = .3; loud.gain.value = back.gain.value = 0; way.panningModel = 'HRTF'; way.rolloffFactor = 0; if (way.positionZ) way.positionZ.value = -1;
  from.connect(low).connect(loud).connect(way).connect(voice.out); loud.connect(back); l.ways = { from, low, loud, way, back };
}
function caveEcho() {                                  // the hall of the cave, worked out once: a few hard walls, then a long dying murmur
  const ctx = voice.ctx, rate = ctx.sampleRate, room = ctx.createBuffer(2, rate * 2.4, rate), c = ctx.createConvolver();
  for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); let soft = 0; for (let i = rate * .03 | 0; i < d.length; i++) { const t = i / rate; soft += ((Math.random() * 2 - 1) - soft) * (.55 - .15 * Math.min(2, t)); d[i] = soft * Math.exp(-t * 2.6) * .5; } for (const [at, v] of [[.041, .9], [.067, -.7], [.113, .6], [.171, .5], [.26, -.35]]) d[(at + ch * .006) * rate | 0] += v; }
  c.buffer = room; return c;
}
function placeVoice(l, a, soon = .06) {
  const w = l.ways, p = voicePath(a), t = voice.ctx.currentTime, turn = angleGap(Math.atan2(a.x - mine.x, a.z - mine.z), yaw + Math.PI), k = Math.min(1, p.d / 2.5); l.path = p;
  const gain = voice.hushed.has(a.id) || voice.hush ? 0 : p.gain; w.loud.gain.setTargetAtTime(gain, t, soon); w.low.frequency.setTargetAtTime(Math.min(p.low, voice.ctx.sampleRate / 2.2), t, soon);
  const at = [-Math.sin(turn) * k, 0, -Math.cos(turn) * k - (1 - k) * .6]; if (w.way.positionX) { w.way.positionX.setTargetAtTime(at[0], t, soon); w.way.positionZ.setTargetAtTime(at[2], t, soon); } else w.way.setPosition(...at);
  if (p.echo && !voice.echo) { voice.echo = caveEcho(); voice.echo.connect(voice.out); } if (p.echo && !l.echoing) { l.echoing = true; w.back.connect(voice.echo); } else if (!p.echo && l.echoing) { l.echoing = false; w.back.disconnect(); }
  w.back.gain.setTargetAtTime(p.echo * .7, t, soon);
}

// ----- Each frame -----
function measureMic(dt) {
  if (!voice.meter || voice.muted) { voice.level = 0; return; }
  voice.meter.getFloatTimeDomainData(voice.heardNow); let sum = 0; for (const v of voice.heardNow) sum += v * v; const db = voice.db = 10 * Math.log10(sum / 1024 + 1e-10), want = loudnessOf(db); learnVoice(db, dt);
  voice.level += (want - voice.level) * (1 - Math.exp(-dt / (want > voice.level ? .07 : .35))); if (voice.level < .005) voice.level = 0;
  const s = voice.step; if (!s) return;                // "Set my voice": three seconds of whispering, then three of talk; only the time while something is said counts
  s.wait -= dt; if (s.wait > 0) return; if (db > s.floor) { s.all.push(db); s.t += dt; } if ((s.past = (s.past || 0) + dt) < 14 && s.t < 3) return;
  if (s.all.length < 12) { voice.step = null; voice.says = 'The microphone hears next to nothing. Nothing was changed.'; return redrawVoices(); }
  s.all.sort((a, b) => a - b); const mid = s.all[Math.floor(s.all.length * .6)];
  if (s.k === 'whisper') { voice.step = { k: 'talk', t: 0, wait: 1.2, all: [], floor: mid + 2, whisper: mid }; return redrawVoices(); }
  voice.step = null; if (mid - s.whisper < 6) voice.says = 'Those two sounded the same. Nothing was changed. Try again, and whisper very softly first.';
  else { ears.whisper = s.whisper; ears.talk = mid; save('voice', [Math.round(s.whisper * 10) / 10, Math.round(mid * 10) / 10]); liftMic(); voice.says = 'Done. The monsters now know a whisper from a shout.'; }
  redrawVoices();
}
function updateVoice(dt) {
  if (!voice.on) return; measureMic(dt); voice.clock -= dt; if (voice.clock > 0) return; const step = .06 - voice.clock; voice.clock = .06;
  voice.out.gain.setTargetAtTime(voice.hush ? 0 : 1, voice.ctx.currentTime, .004);
  for (const a of friends) {
    const id = a.id; let l = voice.links.get(id); if (a.loud === undefined) { if (a.tag) a.tag.classList.remove('talks'); continue; }
    if (!l) {                                          // nobody on the line: call, or remind the one who should
      const w = voice.tries.get(id) || { n: 0, wait: 0 }; voice.tries.set(id, w); w.wait -= step; if (w.wait > 0) continue; w.wait = 4;
      if (net.id < id) callFriend(id); else if (w.asked) tellVoice(id, { t: 'again' }); w.asked = true; continue;
    }
    l.age += step; const state = l.pc.connectionState, up = state === 'connected';
    if (up) { l.good += step; l.bad = 0; if (l.good > 20) voice.tries.delete(id); } else l.bad += step;
    if (l.dead || l.bad > (l.good ? 6 : 22)) { closeLink(id, true); const w = voice.tries.get(id) || { n: 0 }; w.n++; w.wait = Math.min(40, 2 * w.n * w.n); w.asked = true; voice.tries.set(id, w); if (w.n === 2) note('Your voices cannot reach each other on this internet connection. Still trying'); redrawVoices(); continue; }      // broken: again, but ever less often
    if (l.ways) placeVoice(l, a);
    const far = voicePath(mine, a), sends = voice.track && (far.gain > 0 || far.d < EARSHOT + 8 && l.sends) ? voice.track : null;      // too far to be heard: nothing is sent at all
    if (l.send && l.sends !== sends) { l.sends = sends; l.send.replaceTrack(sends).catch(() => {}); }
    a.talkFor = voiceNoise(a) > .1 && l.path?.gain > .01 && !voice.hushed.has(id) && up && !voice.hush ? .35 : (a.talkFor || 0) - step; a.tag.classList.toggle('talks', a.talkFor > 0);
  }
  showMic();
}

// ----- What the player sees -----
const micMark = (() => {                               // always there while in a room; it can never be on without showing it
  const b = document.createElement('button'); b.id = 'mic'; b.hidden = true; b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7"/><path class="off" d="M4 3l16 18"/></svg><span></span><i></i>';
  b.onclick = () => { micKey(); b.blur(); }; document.body.append(b); return b;
})();
function showMic() {
  const live = !!voice.track && !voice.muted, state = !net.on ? '' : live ? 'live' : voice.track ? 'muted' : voice.on ? 'deaf' : 'none'; if (state === 'live') { const w = Math.round(voice.level * 20) / 20; if (micMark.w !== w) micMark.style.setProperty('--v', micMark.w = w); }
  if (micMark.state === state) return; micMark.state = state; micMark.hidden = !state; micMark.className = state; if (pads.mic) { pads.mic.hidden = !state; pads.mic.classList.toggle('lit', live); pads.mic.classList.toggle('off', !live); }
  const says = { live: 'Your microphone is on', muted: 'Muted', deaf: 'Listening only', none: 'Voices are off' }[state] || ''; micMark.children[1].textContent = says; micMark.title = says + (state === 'live' ? '. N mutes it' : state === 'muted' ? '. N opens it' : state === 'none' ? '. Press to talk to your friends' : ''); micMark.setAttribute('aria-label', micMark.title);
}
DO.mic = () => micKey();
function redrawVoices() {
  showMic(); if ($('menu').page !== 'friends' || !net.on) return; const s = $('p-friends'), at = s.scrollTop, had = document.activeElement?.id; drawFriends(); s.scrollTop = at; if (had && s.contains($(had))) $(had).focus({ preventScroll: true });
}
const linkSays = a => a.loud === undefined ? voice.on ? 'has voices off: they must turn them on too' : 'voices off' : !voice.on ? 'voices on' : voice.hushed.has(a.id) ? 'muted by you' : voice.links.get(a.id)?.pc.connectionState === 'connected' ? voicePath(a).gain <= 0 ? 'too far away to hear' : a.loud < 0 ? 'only listening: muted, or no microphone' : 'you can talk' : voice.tries.get(a.id)?.n > 1 ? 'cannot be reached by voice' : 'connecting…';
function voiceFriend(a, li, el, button) {              // one friend's line in the list
  if (!voice.on && a.loud === undefined) return; li.className = 'mate'; li.append(el('small', linkSays(a)));
  if (voice.on && a.loud !== undefined) { const hush = voice.hushed.has(a.id), b = button(hush ? 'Unmute' : 'Mute', 'seal plain', () => { hush ? voice.hushed.delete(a.id) : voice.hushed.add(a.id); redrawVoices(); }); b.id = 'mute' + a.id; b.setAttribute('aria-label', b.textContent + ' ' + a.name); li.append(b); }
}
function voicePage(s, el, button) {
  const row = (id, name, value, fn) => { const b = button('', 'row', fn); b.id = id; b.append(el('span', name), el('b', value)); s.append(b); };
  row('voices', 'Talk with your voices', voice.on ? 'On' : voice.busy ? '…' : 'Off', () => voice.on || voice.busy ? voiceOff() : voiceOn());
  if (voice.track) {
    row('mymic', 'Your microphone', voice.muted ? 'Muted' : 'On', () => muteMe());
    row('whichmic', 'Which microphone', micName(), () => nextMic());
    if (!voice.step) { const p = el('p', 'Say something. The line moves when the game hears you:'), bar = el('i', '', 'fill'); bar.id = 'hearbar'; p.append(bar); s.append(p); }
    const st = voice.step, p = el('p'); if (st) { p.append(st.k === 'whisper' ? 'Now whisper, as softly as you would beside a sleeping monster, until the line is full.' : 'Now talk as you do to a friend, until the line is full.'); const bar = el('i', '', 'fill'); bar.id = 'voicebar'; p.append(bar); s.append(p, button('Leave it as it was', 'seal plain', () => { voice.step = null; redrawVoices(); })); }
    else row('setvoice', 'Teach the monsters your voice', 'Set', () => { if (voice.muted) muteMe(false); voice.says = ''; voice.step = { k: 'whisper', t: 0, wait: .5, all: [], floor: -75 }; redrawVoices(); });
  }
  if (voice.on && !voice.track) row('whichmic', 'Which microphone', 'Try again', () => nextMic());
  if (voice.says) { const p = el('p', voice.says); p.id = 'voicesays'; p.setAttribute('role', 'status'); s.append(p); }
  const p = el('p'); p.append(el('small', voice.on ? 'Near friends are loud, far ones fade, and the monsters hear you too. Voices go directly between the players\' browsers and are never recorded. Wear headphones, or your friends will hear themselves.' : 'Off until you turn it on; then the browser asks for your microphone. Voices go directly between the players\' browsers and are never recorded. Wear headphones.')); s.append(p);
  voiceWords(s, el, button);                           // hook: words
}
setInterval(() => { const h = $('hearbar'); if (h) h.style.setProperty('--w', Math.round(voice.level * 100) + '%'); const bar = $('voicebar'); if (bar && voice.step) bar.style.setProperty('--w', Math.min(100, voice.step.t / 3 * 100) + '%'); }, 100);

// ----- Monsters hear you -----
// How far a voice carries, 0..1: a whisper is nothing, talk is some of it, a shout all of it.
const voiceCarries = a => smooth(voiceNoise(a), .24, .95);
// Grendel. Talk close by makes him stir but not wake; loud talk wakes him and he comes to look; a shout and he knows where you are.
function hearTalk(g, near, dt, asleep) {               // called while he listens; gives back how sharply he noticed
  let top = 0; if (g.rampage || g.calmFor > 0) return 0;
  for (const a of near) {
    const v = a.down > 0 ? 0 : voiceNoise(a), carry = voiceCarries(a); if (carry <= .02) continue;
    const reach = (5 + 43 * carry) * (asleep ? .75 : 1) * (g.cave && !caveClear(g, a) ? .7 : 1), k = 1 - Math.hypot(a.x - g.x, a.z - g.z) / reach; if (k <= 0) continue;
    const most = v > .88 ? 1 : v > .68 ? .85 : asleep ? .55 : .75; if (g.wary < most) g.wary = Math.min(most, g.wary + (.12 + k) * carry * dt * (v > .88 ? 2.4 : 1.1));
    if (!engaged(g)) { g.who = a; g.spot = { x: a.x, z: a.z }; } else if (a === g.prey) { g.lost = 0; g.spot = { x: a.x, z: a.z }; }
    top = Math.max(top, v > .88 && k > .3 ? 1.2 : .3 * carry);
  }
  return top;
}
