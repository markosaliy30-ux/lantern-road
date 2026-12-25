// ---------- Things to do: what the new trades, quests, thieves and words share ----------
// USES: things T can do here. Each is [text(), go()]; the first whose text is not empty is offered in the prompt.
// EACH: called every frame with (dt, time). POSES: called for every player's body after it is animated, with (a, dt, time).
const USES = [], EACH = [], POSES = [], DID = [];
const useHere = () => { for (const u of USES) { const text = u[0](); if (text) return { text, go: u[1] }; } return null; };
// What a player is holding or doing, sent to friends as one number (last in packHero). a.holds is kept by whoever sets it.
const HOLDS = { bow: 1, draw: 2, barrel: 4, goose: 8, throne: 16 };
const holding = (a, k) => !!((a.holds || 0) & HOLDS[k]), hold2 = (a, k, on) => { a.holds = on ? (a.holds || 0) | HOLDS[k] : (a.holds || 0) & ~HOLDS[k]; };

// ----- The purse and the bag: this player's own, kept in this browser -----
const BAGGED = ['coins', 'meat', 'bread', 'apple', 'pie', 'emerald'], bag = Object.fromEntries(BAGGED.map(k => [k, clamp(Math.floor(Number(SAVE.bag?.[k]) || 0), 0, 9999)]));
const keepBag = () => { save('bag', bag); };
function earn(crowns, why = '') { bag.coins += crowns; keepBag(); play('ring', .1, 2.1); if (why) tell(why + ': ' + crowns + ' crowns'); }
function spend(crowns) { if (bag.coins < crowns) { tell('You need ' + crowns + ' crowns'); return false; } bag.coins -= crowns; keepBag(); play('ring', .08, 1.6); return true; }

// ----- Something was done: did('thief') and so on. Quests listen by adding a function to DID. -----
function did(what, a = mine, n = 1) { if (a === mine) for (const f of DID) f(what, n); else if (net.host) send(net.conns.get(a.id), { k: 'did', w: what, n }); }
fromHost.did = m => { if (typeof m.w === 'string' && num(m.n)) did(m.w.slice(0, 20), mine, clamp(m.n, 0, 20)); };
// Honour for something finished on a player's own screen. The host keeps the honour, so a guest asks: only what is in this list, and not too often.
const REWARDS = {};                                    // id: [points, 'You did something']
function reward(id, a = mine) {
  const r = own(REWARDS, id) && REWARDS[id]; if (!r) return; if (net.guest) return toHost({ k: 'reward', r: id });
  if (a !== mine) { const now = performance.now(); if (a.rewards?.[id] > now) return; (a.rewards ||= {})[id] = now + 20000; } deed(r[0], r[1], a.id || 0);
}
fromGuest.reward = (a, m) => reward(m.r, a);

// ----- A villager says something that has no recorded voice: only the words over their head -----
function mutter(n, text, length = 0) {
  text = String(text).slice(0, 90); n.words = text; n.talk = length || Math.max(2.6, text.length * .08); n.quiet = 3.5;
  if (net.host) toAll({ k: 'mutter', i: npcs.indexOf(n), t: text });
}
fromHost.mutter = m => { const n = npcs[m.i]; if (n && !n.dead && typeof m.t === 'string') { n.words = m.t.slice(0, 90); n.talk = Math.max(2.6, n.words.length * .08); } };

// ----- A sheet of parchment with buttons: trade, notices -----
// openDesk(title, small, rows) where rows is a function giving a list of { text, value, go, off } or plain strings. It is drawn afresh after each press.
let desk = null;
function openDesk(title, small, rows, stay = null) {   // stay(): false closes it, when you have been pushed away
  if (seat || busy(hero)) return; keys.clear(); holdGuard = false; dropStick(); desk = { title, small, rows, stay }; hero.speed = 0; document.body.classList.add('seated'); drawDesk(); $('desk').hidden = false; mindView();
}
function closeDesk() { if (!desk) return; desk = null; $('desk').hidden = true; document.body.classList.remove('seated'); mindView(); }
function drawDesk() {
  if (!desk) return; const box = $('desk'), el = (t, text, cls) => { const e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e; }, at = box.scrollTop; box.replaceChildren(el('h2', desk.title), el('small', desk.small));
  for (const r of desk.rows()) {
    if (typeof r === 'string') { box.append(el('p', r)); continue; }
    const b = el('button', '', 'deal'); b.append(el('span', r.text), el('b', r.value || '')); b.disabled = !!r.off; b.onclick = () => { r.go(); drawDesk(); }; box.append(b);
  }
  const done = el('button', 'Walk on', 'done'); done.onclick = closeDesk; box.append(done); box.scrollTop = at;
}
document.body.append(Object.assign(document.createElement('div'), { id: 'desk', hidden: true }));
EACH.push(() => { if (desk && (menu || hero.down > 0 || npcs.some(n => n.angry && Math.hypot(n.x - mine.x, n.z - mine.z) < 6) || desk.stay && !desk.stay())) closeDesk(); });
