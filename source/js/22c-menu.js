// ---------- The menu ----------
// It lies over the living road. On the title page the camera wanders; when paused alone, the world waits.
const CONTROLS = {
  keys: [['WASD', 'Walk (arrow keys work too)'], ['Shift', 'Run'], ['Space', 'Jump'], ['Right mouse', 'Hold and drag to look around; scroll to zoom'], ['Z', 'Hold the view: the mouse turns you, you side-step, and blows go where you look'], ['Click or F', 'Slash. Press again for combos'], ['V', 'Stab: long reach, narrow aim'], ['G', 'Jump slash'], ['Q', 'Guard, while held'],
    ['C or E', 'Roll. Nothing can hit you'], ['R', 'Draw the sword or put it away'], ['Y', 'Take out the bow or put it away. Hold the attack to draw, let go to shoot'], ['U', 'Eat something from your bag'], ['X or L', 'Light the torch or put it out'], ['T', 'Greet, and whatever the sign on the screen offers: trade, take meat, tie up a thief, read a notice board, sit'], ['K', 'Whistle for your horse. In the saddle: Shift gallops, Space jumps, T gets off'], ['M', 'Map'], ['N', 'With friends: talk, or mute your microphone'], ['Esc', 'Let go of the view, or open this menu']],
  touch: [['Left thumb', 'Touch and slide to walk. Push all the way to run'], ['Drag', 'Look around; pinch to zoom'], ['Red button', 'Slash. Tap again for combos'], ['Bow', 'With the bow out, hold the red button to draw, slide to aim, let go to shoot'], ['Bread', 'Tap it to eat'], ['Horseshoe', 'Whistle for your horse'], ['Small ring', 'Stab, roll, guard (hold) and jump'], ['Top corner', 'Hold the view (you face where you look), torch, sword, bow, map and this menu; with friends, your microphone']]
};
function drawControls() {
  const list = document.createElement('dl');
  for (const [k, v] of touching ? CONTROLS.touch : CONTROLS.keys) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; list.append(a, b); }
  $('p-controls').innerHTML = '<h2>Controls</h2><p><small>Doors open when you walk up to them. To change how you look, sit down at the Barbour in the market square.</small></p><button class="seal plain back">Back</button>';
  $('p-controls').firstElementChild.after(list);
}
function showPage(name) {
  for (const p of ['friends', 'settings', 'controls', 'cheats', 'words']) $('p-' + p).hidden = p !== name;
  $('mainmenu').hidden = !!name; $('menu').classList.toggle('open-sheet', !!name);
  if (name === 'controls') drawControls(); if (name === 'friends') drawFriends(); if (name === 'cheats') drawCheats();
  showWonders(name === 'wonders');                     // hook: wonders
  if (name === 'words') drawWords();                 // hook: words
  $('menu').page = name;
}
let intro = 0;                                       // the camera's glide from the title view down to the player
function openMenu(kind = 'pause', page = null) {
  if (menu === kind && $('menu').page === page) return;
  menu = kind; keys.clear(); holdGuard = false; dropStick(); if (MAP.open) toggleMap(false); mindView(); if (mouseHeld()) holdMouse(false);
  $('play').textContent = kind === 'title' ? 'Start' : 'Continue'; document.body.classList.add('menu'); $('menu').classList.remove('away'); showPage(page);
}
function closeMenu() {
  if (menu === 'title') { intro = 1; tell(touching ? 'Follow the road' : 'Follow the road. Esc opens the menu'); }
  menu = null; aim.on = !!SAVE.lock || bowOut(); document.body.classList.remove('menu'); $('menu').classList.add('away'); document.activeElement?.blur(); mindView();
}
function escapeMenu() { if (!menu) openMenu('pause'); else if ($('menu').page) showPage($('menu').page === 'cheats' ? 'settings' : $('menu').page === 'words' ? wordsFrom : null); else if (menu === 'pause') closeMenu(); }
$('play').onclick = () => {
  if (touching && menu === 'title') document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* not allowed here: play in the page */ });
  closeMenu();
};
$('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.page) showPage(b.dataset.page); else if (b.classList.contains('back')) showPage(null); });
// The title view: low by the road, with the traveller to one side and the lanterns running away behind.
function titleView(time) {
  const a = 2.62 + Math.sin(time * .07) * .13, d = 4.3, p = player.position, eye = V(p.x + Math.sin(a) * d, 1.25 + Math.sin(time * .11) * .1, p.z + Math.cos(a) * d);
  const side = V(Math.cos(a), 0, -Math.sin(a)); return [eye, V(p.x, 1.18, p.z).addScaledVector(side, -innerWidth / innerHeight * .74)];
}
document.body.classList.add('menu');
