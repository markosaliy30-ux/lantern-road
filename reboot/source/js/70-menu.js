// ---------- Title, save files, friends, pause ----------
style(`
#menu{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:9px;padding:20px;box-sizing:border-box;overflow:auto;background:linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.28) 40%,rgba(0,0,0,.8));transition:background .5s}
#menu.page{background:radial-gradient(ellipse at center,rgba(0,0,0,.86) 25%,rgba(0,0,0,.6) 65%,rgba(0,0,0,.72))} #menu.end{background:#000}
#menu.pause{background:rgba(0,0,0,.74)} #menu h1{margin:0;font-weight:400;font-size:clamp(44px,9vw,104px);letter-spacing:.07em;color:#ead9ae;text-shadow:0 0 34px rgba(240,170,70,.45),0 4px 8px #000;line-height:1} #menu h1+small{letter-spacing:.62em;margin:0 0 26px .62em;color:#c5a465;font-size:17px}
#menu h2{font-weight:400;margin:0 0 12px;font-size:34px;color:#ead9ae} #menu p{margin:2px 0 10px;max-width:600px;font-size:18px;text-align:center;color:#c9bda1;line-height:1.45}
#menu button{font:inherit;font-size:22px;color:#e8dcc0;background:none;border:0;border-bottom:1px solid transparent;padding:8px 26px;min-width:240px;cursor:pointer;transition:.2s} #menu button:hover,#menu button:focus-visible{outline:0;color:#fff1c8;border-color:#a9884e;background:radial-gradient(ellipse at bottom,rgba(200,150,60,.32),transparent 70%)} #menu button:disabled{opacity:.4}
#menu .slot{display:flex;justify-content:space-between;align-items:center;width:min(560px,92vw);border:1px solid #5d4c30;background:rgba(12,9,6,.72);padding:13px 18px;text-align:left} #menu .slot small{color:#c4b694;font-size:17px} #menu .slot i{font-style:normal;color:#b02a22;letter-spacing:3px;font-size:21px} #menu .slot i s{text-decoration:none;color:#4b3a34} #menu .under{width:min(560px,92vw);text-align:right;margin-top:-7px;height:26px}
#menu .wipe{min-width:0;font-size:16px;padding:2px 4px;color:#b3a27f} #menu .wipe.sure{color:#e0574a} #menu input{font:inherit;font-size:20px;padding:9px 12px;width:250px;box-sizing:border-box;text-align:center;color:#f4e8c8;background:rgba(0,0,0,.6);border:1px solid #7a6440}
#menu input[type=range]{padding:0;accent-color:#b98c42} #menu label{display:flex;justify-content:space-between;align-items:center;gap:18px;width:min(460px,90vw);font-size:19px} #menu ul{list-style:none;margin:0 0 12px;padding:0;width:min(620px,92vw);max-height:400px;overflow:auto;font-size:19px} #menu li{padding:7px 4px;border-bottom:1px solid #4a3c26} #menu li b{font-weight:400;color:#f3dd9b} #menu li small{display:block;color:#c0b394;font-size:17px;margin-top:1px} #menu .keys{display:grid;grid-template-columns:auto auto;gap:4px 26px;margin:4px 0 12px;font-size:19px;color:#c9bda1} #menu .keys b{font-weight:400;color:#f3dd9b;text-align:right}
#menu .code{font-size:46px;letter-spacing:.22em;color:#f3dd9b;margin:0 0 4px .22em}
`);
const menuEl = el('div', '', '', document.body); menuEl.id = 'menu'; 
const settings = Object.assign({ volume: .8, music: .8, sense: 1, words: true, name: '' }, STORE.settings); STORE.settings = settings;
const button = (text, fn, cls = '') => { const b = el('button', cls, text, menuEl); b.onclick = fn; return b; };
let menuPage = 'title';
function openMenu(which, more) { menuPage = which; game.menu = true; menuEl.hidden = false; menuEl.className = which === 'end' ? 'end' : game.stage !== 'title' ? 'pause' : which === 'title' ? '' : 'page'; menuEl.replaceChildren(); document.exitPointerLock?.(); prompt(); MENUS[which](more); }
function closeMenu() { game.menu = false; menuEl.hidden = true; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* needs a click */ } }
const hearts = n => '\u2665'.repeat(n), when = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const MENUS = {
  title() { el('h1', '', 'Lantern Road', menuEl); el('small', '', 'REBOOT', menuEl); button('Play', () => openMenu('slots')); button('Join a friend', () => openMenu('join')); button('Settings', () => openMenu('settings')); button('Controls', () => openMenu('controls')); button('Credits', () => openMenu('credits')); },
  credits() { el('h2', '', 'Credits', menuEl); el('p', '', 'Alexander\u2019s voice was made by computer, from British Isles speech recordings (OpenSLR 83, Google, CC BY-SA 4.0) and the VCTK Corpus (University of Edinburgh, CC BY 4.0), with the Piper and Chatterbox models, then changed. Neither speaker said or endorses these words.', menuEl); el('p', '', 'The chant was sung by computer voices (Kokoro). The other sounds are public domain recordings from freesound.org, listed with the game\u2019s source.', menuEl); back(); },
  slots() {
    el('h2', '', 'Pick a save file', menuEl);
    STORE.slots.forEach((s, i) => {
      const b = button('', () => openMenu('party', i), 'slot'), left = el('span', '', s ? 'Save ' + (i + 1) : 'New game', b); if (!s) { el('small', '', 'Empty', b); return; }
      left.append(document.createElement('br'), el('small', '', s.done === 'won' ? 'In the town' : s.done === 'lost' ? 'He let you live' : (s.tries ? 'Before the gate, ' : 'In the tunnel, ') + when(s.at))); const n = s.hearts ?? 5, h = el('i', '', s.done ? '' : hearts(n), b); if (!s.done && n < 5) el('s', '', hearts(5 - n), h);
      let sure = false; const w = button('Erase', () => { if (!sure) { sure = true; w.textContent = 'Press again to erase it for good'; w.classList.add('sure'); return; } STORE.slots[i] = null; store(); openMenu('slots'); }, 'wipe'); el('div', 'under', '', menuEl).append(w);
    });
    button('Back', () => openMenu('title'));
  },
  party(i) { el('h2', '', 'Who goes down there?', menuEl); button('Alone', () => play(i)); button('With friends', () => openMenu('host', i)); el('p', '', 'He gets harder with every friend, and you all share the same five hearts.', menuEl); button('Back', () => openMenu('slots')); },
  host(i) { el('h2', '', 'With friends', menuEl); nameField(); const code = el('div', 'code', '....', menuEl), who = el('p', '', 'Making a room.', menuEl), go = button('Start', () => play(i)); go.disabled = true; button('Back', () => { leaveRoom(); openMenu('slots'); }); hostRoom({ code: c => { code.textContent = c; go.disabled = false; who.textContent = 'Give your friends this code. Up to three can join.'; }, who: names => { who.textContent = names.length ? 'Here with you: ' + names.join(', ') : 'Give your friends this code. Up to three can join.'; }, fail: t => { who.textContent = t; } }); },
  join() { el('h2', '', 'Join a friend', menuEl); nameField(); const c = el('input', '', '', menuEl), who = el('p', '', 'Type the code your friend gave you.', menuEl); c.maxLength = 4; c.placeholder = 'CODE'; c.autocapitalize = 'characters'; const go = button('Join', () => { go.disabled = true; who.textContent = 'Knocking.'; joinRoom(c.value.toUpperCase().trim(), { ok: () => { who.textContent = 'You are in. Your friend starts the game.'; }, fail: t => { who.textContent = t; go.disabled = false; } }); }); button('Back', () => { leaveRoom(); openMenu('title'); }); },
  pause() { el('h2', '', 'He waits', menuEl); button('Go on', closeMenu); button('What he has learnt', () => openMenu('learnt')); button('Settings', () => openMenu('settings')); button('Controls', () => openMenu('controls')); button(net.on ? 'Leave your friends' : 'Save and leave', toTitle); },
  learnt() { el('h2', '', 'What he has learnt about you', menuEl); const known = LEARN.filter(l => learnt[l.key]); if (!known.length) el('p', '', 'Nothing yet. He is watching.', menuEl); else { const u = el('ul', '', '', menuEl); for (const l of known) { const li = el('li', '', '', u); el('b', '', l.name + (learnt[l.key] > 1 ? ' ' + 'I'.repeat(learnt[l.key]) : ''), li); el('small', '', l.text, li); } } if (known.length) el('p', '', 'He forgets none of it until your last heart is gone.', menuEl); back(); },
  settings() {
    el('h2', '', 'Settings', menuEl); const slide = (text, k, a, b) => { const l = el('label', '', text, menuEl), r = el('input', '', '', l); Object.assign(r, { type: 'range', min: a, max: b, step: .05 }); r.value = settings[k]; r.oninput = () => { settings[k] = +r.value; store(); emit('settings'); }; };
    slide('Sound', 'volume', 0, 1); slide('Chant', 'music', 0, 1); slide('Mouse speed', 'sense', .3, 2.5);
    const q = button('', () => { quality = (quality + 1) % 3; settings.quality = quality; store(); resize(); name(); }), name = () => { q.textContent = 'Picture: ' + ['Low', 'Medium', 'High'][quality]; }; name();
    const w = button('', () => { settings.words = !settings.words; store(); wn(); }), wn = () => { w.textContent = 'His words as text: ' + (settings.words ? 'On' : 'Off'); }; wn(); back();
  },
  controls() { el('h2', '', 'Controls', menuEl); const k = el('div', 'keys', '', menuEl); for (const [a, b] of [['W A S D', 'Walk'], ['Shift', 'Run'], ['Mouse', 'Look around'], ['Left click', 'Swing the axe'], ['Hold left click', 'A heavy blow'], ['Hold right click', 'Block'], ['Tap right click', 'Parry, just before his blade lands'], ['Space', 'Roll'], ['Q or Tab', 'Keep your eyes on him'], ['E', 'Interact'], ['R', 'Axe or two swords, once you have found them'], ['Esc or P', 'Menu']]) { el('b', '', a, k); el('span', '', b, k); } el('p', '', 'A gold glint can be parried. A red one must be dodged. Wounds close by themselves if nothing hits you for a while.', menuEl); back(); },
  end(won) { el('h2', '', won ? 'You remembered yourself' : 'You wake somewhere else', menuEl); el('p', '', won ? 'He is alive, and he knows it was never truly you. The road will be different because of it. What waits beyond this hall is still being built.' : 'What waits beyond this hall is still being built. Until then, the gate will open for you again.', menuEl); if (!net.guest) button('Face him again', again); button('Title', toTitle); }
};
const back = () => button('Back', () => openMenu(game.stage === 'title' ? 'title' : 'pause'));
const nameField = () => { const n = el('input', '', '', menuEl); n.maxLength = 14; n.placeholder = 'Your name'; n.value = settings.name; n.oninput = () => { settings.name = n.value.trim(); store(); net.rename?.(); }; };
const showEnd = won => { openMenu('end', won); };
function play(slot) {                                   // begin or go on; guests are taken along by the host
  game.slot = slot; const s = STORE.slots[slot], fresh = !s || s.done;
  game.hearts = fresh ? 5 : s.hearts ?? 5; game.tries = fresh ? 0 : s.tries || 0; game.won = null; for (const k in learnt) delete learnt[k]; if (!fresh) Object.assign(learnt, s.learnt);
  autosave({ hearts: game.hearts, tries: game.tries, learnt: { ...learnt }, done: null, met: fresh ? false : !!s.met, won: s?.won || false }); emit("settings"); if (s?.done === 'won') { autosave({ done: 'won', met: true }); beginTown(); return; } beginStory(!fresh && s.met);
}
function beginStory(atGate) {
  clearLater(); closeMenu(); wakeUp?.(); darken(1, 0); showHearts();
  if (atGate) { startTry(); return; }
  resetFight(); gateOpen.now(false); setStage('wake'); emit('freshTunnel'); players.forEach((p, n, all, i = seatOf(p)) => putPlayer(p, PLACE.wake.x + (i % 2 ? .9 : -.9) * Math.ceil(i / 2), PLACE.wake.z + (i > 1 ? 1.2 : 0), PLACE.wake.heading));
  game.fresh = true; setStage('wake'); after(.6, () => darken(0, 4)); net.on && net.host && net.send(['start', 0]);
}
function again() { const s = game.slot; if (STORE.slots[s]) STORE.slots[s] = { ...STORE.slots[s], done: null, hearts: 5, tries: 0, learnt: {}, met: true }; play(s); }
function toTitle() { leaveRoom(); clearLater(); bookBox?.remove(); bookBox = null; game.slot = null; resetFight(); gateOpen.now(false); setStage('title'); emit('freshTunnel'); putPlayer(me(), PLACE.wake.x, PLACE.wake.z, PLACE.wake.heading); openMenu('title'); }
addEventListener('keydown', e => { if (e.repeat || e.target.tagName === 'INPUT') return; if (e.code === 'KeyP' || e.code === 'Escape') { if (!game.menu && !bookBox) openMenu('pause'); else if (game.menu && menuPage !== 'end') { if (game.stage === 'title' || !['pause', 'end'].includes(menuPage)) [...menuEl.querySelectorAll('button')].find(b => b.textContent === 'Back')?.click(); else closeMenu(); } } });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !game.menu && !bookBox && game.stage !== 'title' && document.hasFocus()) openMenu('pause'); });
// Behind the title: a slow walk of the eye down the tunnel, with the torches already burning.
on('freshTunnel', () => { douseTorches(); if (game.stage === 'title') torches.forEach((t, i) => { if (i < 12) lightTorch(i, true); }); });
everyFrame(51, (dt, time) => {
  if (game.stage !== 'title') return; const z = 86 - 5 * (1 - Math.cos(time * .05)), a = wayAt(z), b = wayAt(z - 11);
  camera.position.set(a.x + Math.sin(time * .11) * .35, 1.75 + Math.sin(time * .17) * .1, a.z); camera.lookAt(b.x, 2.5, b.z);
});
const noMouse = !matchMedia('(any-pointer: fine)').matches && navigator.maxTouchPoints > 0;
on('ready', () => { emit('freshTunnel'); openMenu('title'); if (noMouse) { menuEl.querySelectorAll('button').forEach(b => b.remove()); el('p', '', 'This road can only be walked with a keyboard and a mouse. Please open the game on a computer.', menuEl); } });
