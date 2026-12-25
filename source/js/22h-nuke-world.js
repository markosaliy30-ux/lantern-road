// ---------- The end of days: who may call it, whom it kills, what it leaves, and how all of it is mended ----------
// Nothing old is broken. While the land lies in ruins the old things are only left out of the picture and others are
// drawn in their place, so 0505 puts back exactly what was there. The film itself is 22g-nuke-show.js; numbers: 00c-nuke.js.
//   doomsday.t       seconds since the button was pressed; the host's clock counts (every world message carries it)
//   doomsday.ruined  from the moment it bursts until the great mending. Nobody whom it killed gets up again while this is true.
const doomsday = { on: false, ruined: false, t: 0, done: false, spared: false, me: null, kept: new Map(), fires: [], keep: null, work: null, looks: [], built: false };
const zeroGap = (x, z) => Math.hypot(x - NUKE.x, z - NUKE.z), CLEAR = NUKE.hole * 1.55;      // nothing old is left standing nearer than CLEAR

// ----- The owner's key -----
// The bomb is the owner's alone. This page is public, so it holds only the half of a key pair that checks, and the half
// that signs locked up with the owner's password. The rest of the password is in nobody's file.
const OWNER_SEAL = {"pub":"BCO5cip9CRVM8Wwnz/byEIDKkzX7DlboJnezU8lNJoK5sHbUxESaRcFVn8jnZG3jZCCj61fINC6FZ+WNGJL8Hts=","salt":"UaveMgIU/DKrqJJFWbtefg==","iv":"7rexQwg5sTcihooq","rounds":600000,"box":"SC5tNHwdFgJazudqSDTtblBFv2rMy7sv8U2MCPyyaRS0T8zBMzLDgCZ4xRsWmMd3m0o9aGfHOBikElVC3loCeaC/1+CpeZGhK3Dv7xSRYBC4ZxXhlbArUw7gEVnzQPUkgOqqaczmgtZaib8sbydyH/2ETXaZRD4G0GdvBZYtP5U6X3efII+Zexuow8W3077EtMMxwvy9pOBraQ=="};
const OWNER = { key: null, asked: null, open: false, said: '' }, unpack = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), safePlace = () => !!globalThis.crypto?.subtle;
const DOOM = { code: '0606', id: 'nuke', name: 'The end of days', says: 'One bomb. Only the caves are safe, and you. Only you can bring the others back, with 0505', touch: 'One bomb. Only the caves are safe, and you. Only you can bring the others back, with 0505' };
function ownerIs(key) {                                // with the key the code exists; without it there is no such code
  OWNER.key = key; const at = CHEATS.indexOf(DOOM); if (at >= 0) CHEATS.splice(at, 1); delete byCode[DOOM.code];
  if (key) { CHEATS.splice(CHEATS.length - 2, 0, DOOM); byCode[DOOM.code] = DOOM; }
  const chill = CHEATS.indexOf(CHILL); if (chill >= 0) CHEATS.splice(chill, 1); delete byCode[CHILL.code]; if (key) { CHEATS.splice(CHEATS.length - 2, 0, CHILL); byCode[CHILL.code] = CHILL; }      // hook: vale-voice
  if ($('menu').page === 'cheats') drawCheats();
}
// The browser keeps the key itself, in a form no script can read out again, never the password.
const strongbox = (mode, fn) => new Promise((ok, no) => {
  const q = indexedDB.open('lantern-road', 1); q.onupgradeneeded = () => q.result.createObjectStore('owner'); q.onerror = () => no(q.error);
  q.onsuccess = () => { const db = q.result, t = db.transaction('owner', mode), r = fn(t.objectStore('owner')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; };
});
async function unlockOwner(word) {
  const S = crypto.subtle, plain = word.toLowerCase().replace(/[^a-z0-9]/g, ''), P = OWNER_SEAL;
  const lock = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unpack(P.salt), iterations: P.rounds }, await S.importKey('raw', new TextEncoder().encode(plain), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const bytes = await S.decrypt({ name: 'AES-GCM', iv: unpack(P.iv) }, lock, unpack(P.box));      // a wrong password fails here
  const key = await S.importKey('pkcs8', bytes, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); new Uint8Array(bytes).fill(0);
  let kept = true; try { await strongbox('readwrite', s => s.put(key, 'key')); } catch { kept = false; } ownerIs(key); return kept;
}
async function forgetOwner() { ownerIs(null); try { await strongbox('readwrite', s => s.delete('key')); } catch { /* nothing was kept */ } }
async function recallOwner() { try { const key = await strongbox('readonly', s => s.get('key')); if (key && await proven('nuke', 'here', 0, 'hello', await signed(key, 'nuke', 'here', 0, 'hello'))) ownerIs(key); } catch { /* a private window keeps nothing */ } }
if (safePlace()) recallOwner();
// What is signed: the deed, the room, who asks, and a number the host has just made up. It is good for that one time only.
const ownerText = (verb, room, id, nonce) => new TextEncoder().encode(`lantern-road owner 1|${verb}|${room}|${id}|${nonce}`), ECDSA = { name: 'ECDSA', hash: 'SHA-256' };
const signed = async (key, verb, room, id, nonce) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign(ECDSA, key, ownerText(verb, room, id, nonce)))));
async function proven(verb, room, id, nonce, sig) {
  try { return await crypto.subtle.verify(ECDSA, await crypto.subtle.importKey('raw', unpack(OWNER_SEAL.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), unpack(sig), ownerText(verb, room, id, nonce)); } catch { return false; }
}
const newNonce = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const doomSays = text => { peal('blow', .12, .7); decree(DOOM.name, text); };
async function pressDoom() {
  if (!OWNER.key) return; if (doomsday.on) return doomSays('It has fallen already. First mend the world with 0505');
  if (net.guest) return askOwner('nuke');
  const nonce = newNonce(); if (await proven('nuke', 'here', 0, nonce, await signed(OWNER.key, 'nuke', 'here', 0, nonce)) && !net.guest) callDoom();
}
function askOwner(verb) {                              // the host answers with a number to sign
  OWNER.asked = { verb, at: performance.now() }; toHost({ k: 'owner' }); if (menu) drawCheats('Sent to the host'); }    
fromHost.owner = async m => {
  const q = OWNER.asked; OWNER.asked = null; if (m.no) return doomSays('The host cannot check who you are. Their page must be opened over https');
  if (!q || !OWNER.key || performance.now() - q.at > 15000 || typeof m.n !== 'string' || !/^[0-9a-f]{32}$/.test(m.n)) return;
  toHost({ k: 'owner', v: q.verb, sig: await signed(OWNER.key, q.verb, net.code, net.id, m.n) });
};
fromGuest.owner = async (a, m) => {                    // works whether or not the host lets friends cheat
  const now = performance.now(), c = net.conns.get(a.id); if (!safePlace()) return send(c, { k: 'owner', no: 1 });
  if (m.sig === undefined) { if (a.nonceAt > now) return; a.nonceAt = now + 400; a.nonce = { n: newNonce(), until: now + 20000 }; return send(c, { k: 'owner', n: a.nonce.n }); }
  const q = a.nonce; a.nonce = null; if (!q || q.until < now || !['nuke', 'mend'].includes(m.v) && !/^freeze:[0-3]$/.test(m.v) || typeof m.sig !== 'string' || m.sig.length > 120) return;      // each number serves once
  if (!await proven(m.v, net.code, a.id, q.n, m.sig) || !net.host || !friends.includes(a)) return;
  if (m.v.startsWith('freeze')) return ownerFreeze(m.v, c);      // hook: vale-voice
  const why = m.v === 'mend' ? cast('mend', a, true) : doomsday.on ? 'It has fallen already. First mend the world with 0505' : callDoom(); if (why) send(c, { k: 'decree', t: m.v === 'mend' ? 'The great mending' : DOOM.name, s: why });
};
function ownerRow(s, el) {                             // at the foot of the Cheats page
  if (!OWNER.open) { const b = el('button', 'Owner', 'owner'); b.onclick = () => { OWNER.open = true; OWNER.said = ''; drawCheats(); s.scrollTop = 9e9; $('ownerword')?.focus(); }; return s.append(b); }
  const says = el('p', OWNER.said); says.setAttribute('role', 'status');
  if (OWNER.key) { const b = el('button', 'Lock this browser again', 'seal plain'); b.onclick = () => { OWNER.open = false; forgetOwner(); drawCheats(); }; return s.append(el('p', 'This browser is the owner\'s. 0606 and 0808 are in the list above.'), b, says); }
  if (!safePlace()) return s.append(el('p', 'This needs a safe connection. Open the game at an address that begins with https.'));
  const l = el('label', 'Owner\'s password'), i = el('input'), b = el('button', 'Unlock', 'seal'); i.type = 'password'; i.id = l.htmlFor = 'ownerword'; i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false;
  b.onclick = async () => { if (b.disabled) return; b.disabled = true; says.textContent = 'Trying the lock…'; try { const kept = await unlockOwner(i.value); OWNER.said = kept ? 'Unlocked. This browser will remember.' : 'Unlocked until the page is closed. This browser would not keep the key.'; } catch { OWNER.said = 'That is not the password.'; } if ($('menu').page === 'cheats') { drawCheats(); s.scrollTop = 9e9; $('ownerword')?.focus(); } };
  i.onkeydown = e => { if (e.key === 'Enter') b.onclick(); }; s.append(l, i, b, says);
}

// ----- The course of it -----
function callDoom() {                                  // only the host, or somebody alone, comes here
  const text = 'Look to the sky'; decree(DOOM.name, text); if (net.host) toAll({ k: 'decree', t: DOOM.name, s: text }); beginDoom(0);
}
function beginDoom(t) {
  Object.assign(doomsday, { on: true, ruined: false, t, done: false, me: null, spared: t > NUKE.hit + .5 && nukeReach(t) > zeroGap(mine.x, mine.z) + 20 }); doomsday.kept.clear(); doomsday.work ||= doomsday.built ? null : buildRuins();
  if (menu === 'pause' && !$('menu').contains(document.activeElement?.closest?.('input'))) closeMenu(); if (MAP.open) toggleMap(false);
  if (t < NUKE.end && typeof startNukeShow === 'function') startNukeShow(t);
}
function hearDoom(t) {                                 // a guest: what the host's clock says
  if (t < 0) { if (doomsday.on) mendDoom(); return; }
  if (!doomsday.on) return beginDoom(t); const off = t - doomsday.t; if (Math.abs(off) > .25) doomsday.t = Math.abs(off) > 3 || off > 0 ? t : doomsday.t - .02;      // ahead of the host: wait for him a little
}
function updateDoom(dt, time) { stepDoom(dt, time); updateRefuge(dt); }
function stepDoom(dt, time) {
  if (!doomsday.on) return;
  dt /= cheat.tempo || 1; doomsday.t += dt; if (typeof nukeShow === 'object' && nukeShow.on && Math.abs(nukeShow.t - doomsday.t) > .15) nukeShow.t = doomsday.t;      // the film keeps the same time
  if (doomsday.work) { const until = performance.now() + 5; do if (doomsday.work.next().done) doomsday.work = null; while (doomsday.work && performance.now() < until); }      // the ruins are made ready while the bomb is on its way
  if (doomsday.t >= NUKE.hit && !doomsday.ruined) ruinLand();
  if (!doomsday.ruined) return;
  const reach = nukeReach(doomsday.t);
  if (!doomsday.done) { for (const n of npcs) if (!n.holy && !n.cave && !doomsday.kept.has(n) && (reach > zeroGap(n.x, n.z) || reach > NUKE.all)) reap(n); doomsday.done = reach > NUKE.all; }
  for (const [n, was] of doomsday.kept) if (n.dead && (n.dead.t > 20 || n.dead.t < 3 && was && doomsday.t > was.fell + 4)) n.dead.t = 20;      // they lie where they fell: nobody is left to bury them
  if (!doomsday.me && !doomsday.spared && (reach > zeroGap(mine.x, mine.z) || reach > NUKE.all)) { if (underRock(mine)) holdMe(); else OWNER.key ? spareMe() : reapMe(); }
  if (doomsday.me && !(mine.down > 0)) layMeDown();
  for (const f of friends) if (f.down > 0 && !f.cave && !(f.slain > 99)) { f.slain = Infinity; f.laid = 0; char(f); } else if (!(f.down > 0) && f.slain > 99) { regrow(f); unchar(f); }
  watchEast(doomsday.keep); ruinLook.y = .22 + .78 * Math.exp(-(doomsday.t - NUKE.hit) / 70); smoulder(time);
  const el = $('doom'), show = !!doomsday.me && (doomsday.t > NUKE.free || typeof startNukeShow !== 'function' && doomsday.t > NUKE.hit + 3); if (el.hidden === show) el.hidden = !show;
  if (show) { const text = !OWNER.key ? 'Everything is gone. Only the one who called it down can mend it' : touching ? 'Everything is gone. Only 0505 can mend this. Tap here for the codes' : 'Everything is gone. Only 0505 can mend this'; if (el.textContent !== text) el.textContent = text; }
}
$('doom').onclick = () => { if (OWNER.key) openMenu('pause', 'cheats'); };

// ----- Death. No invincibility, no roof, no water and no height helps: this does not go through hurt(). Only the caves do (22ha-refuge.js). -----
function reap(n) {
  if (n.dead) return void doomsday.kept.set(n, null);      // fell earlier, by another hand
  const was = { x: n.x, z: n.z, heading: n.heading, base: n.base || 0, house: n.house || null, inside: !!n.inside, visit: n.visit || null, cave: n.cave, gone: !!n.gone, state: n.state, rest: n.rest, fell: doomsday.t }; doomsday.kept.set(n, was);
  const unseen = was.inside || was.gone, late = doomsday.t > nukeReach(0) + NUKE.hit + zeroGap(n.x, n.z) / NUKE.wave + 2;
  leaveTask(n); if (n === clutched) clutched = null;
  Object.assign(n, { dead: { t: unseen || late ? 20 : 0, back: n.x * 7 % 2 > 1 ? 1 : -1, pool: true, knelt: false }, down: Infinity, hp: 0, move: null, act: null, guard: false, angry: false, scared: 0, talk: 0, words: '', grief: 0, mourn: null, weeping: false, house: null, inside: false, visit: null, speed: 0, vx: 0, vz: 0, y: 0, vy: 0, stun: 0, freeze: 0, rampage: false, quarry: null, prey: null });
  if (!n.cave) n.base = groundAt(n.x, n.z); if (n.boss) n.state = 'dead'; if (n.fiend) n.state = 'gone';
  const d = zeroGap(n.x, n.z) || 1; n.gone = unseen || !n.cave && d < CLEAR; if (!n.gone && !late) { n.kx = (n.x - NUKE.x) / d * 9; n.kz = (n.z - NUKE.z) / d * 9; } char(n);      // near the middle nothing at all is left of them
}
function comeBack(n, was) {                            // alive again where they fell
  raise(n); const { state, rest, fell, ...place } = was; if (n.fiend || n.boss) return;
  Object.assign(n, place); if (n.grendel) n.state = state; if (n.to) { n.to.x = n.x; n.to.z = n.z; n.to.base = n.base; } if (n.bandit) n.gone = true;
}
const lieStill = (n, dt) => { n.talk = 0; n.vx = n.vz = n.speed = 0; if (n.freeze > 0) n.freeze = 0; if (n.dead.t < 1) { slide(n, dt); collide(n); } };
const layMeDown = () => Object.assign(mine, { hp: 0, down: Infinity, downFor: Infinity, slain: Infinity });
function spareMe() {                                   // the owner stands untouched where the wave went by; only roofs, towers and seats are gone from under them
  const m = mine; doomsday.spared = true; if (seat) standUp(); if (scare.held) scare.held = false; if (glass.on) lookOut();
  if (m.tower) { m.tower = null; m.x = PEAK.x + Math.cos(TOWER.door) * 10; m.z = PEAK.z + Math.sin(TOWER.door) * 10; m.y = m.vy = 0; }
  { m.house = null; m.wasIn = null; m.storey = 'lower'; m.base = groundAt(m.x, m.z); }
  if (m.down > 0) regrow(m); Object.assign(m, { down: 0, hp: m.max, flung: null });
}
function reapMe() {
  const m = mine; if (seat) standUp(); if (scare.held) scare.held = false; m.flung = null; m.fall = null; eyes.on = false; if (glass.on) lookOut();
  doomsday.me = { x: m.x, z: m.z, base: m.base || 0, house: m.house || null, wasIn: m.wasIn || null, storey: m.storey, tower: m.tower || null, cave: m.cave, heading: m.heading, yaw, pitch, drawn: m.drawn, torch: m.torch };
  Object.assign(m, { laid: 0, move: null, queued: false, guard: false, act: null, task: null, house: null, wasIn: null, storey: 'lower', y: 0, vy: 0, fly: false, lift: 0, kx: 0, kz: 0, speed: 0, torch: false }); layMeDown(); char(m); shake = 2;
  if (!m.cave) {
    let d = zeroGap(m.x, m.z), a = d > 1 ? Math.atan2(m.x - NUKE.x, m.z - NUKE.z) : Math.random() * 6.28; if (m.tower) { m.tower = null; const q = TOWER.door; m.x = PEAK.x + Math.cos(q) * 10; m.z = PEAK.z + Math.sin(q) * 10; }
    const lip = NUKE.hole * 1.06; if (d < lip + 1) { m.x = NUKE.x + Math.sin(a) * lip; m.z = NUKE.z + Math.cos(a) * lip; yaw = a; pitch = .3; }      // flung out onto the rim, looking down into what is left
    m.base = groundAt(m.x, m.z); m.heading = heading = a + Math.PI;
  }
}

// ----- What is left out, what is changed, and what stands instead -----
const pinned = {};                                     // lists and tables that change for a while: name -> their contents before
const cutOut = m => {                                  // a piece of ground without the part the crater takes
  const g = m.geometry, p = g.attributes.position, n = g.index ? g.index.count : p.count, idx = [], at = i => g.index ? g.index.getX(i) : i, off = m.position, inside = i => zeroGap(p.getX(i) + off.x, p.getZ(i) + off.z) < CLEAR; let any = false;
  for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (inside(a) || inside(b) || inside(c)) any = true; else idx.push(a, b, c); }
  if (!any) return null; const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a); o.setIndex(idx); if (!g.boundingSphere) g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
};
function sortLand() {                                  // once: what stays and is only blackened, and what goes
  const T = townMaterials, stony = new Set([0x8a847a, 0x8d8678, 0x8b8378, 0x76746a, 0x7d776a]), grass = tileKit.grass[1], corn = fieldKits.wheat[0].material, K = doomsday.keep = { gone: [], dark: new Map(), cut: [], swap: [], seen: new Set(scene.children), count: 0 }, listed = new Set([...far, ...chunks]), ground = new Set(eastGround), folk = new Set([player, cave.root, mere.root, ...npcs.map(n => n.group)]);
  const turfy = m => m.customProgramCacheKey().startsWith('turf'), dim = (m, r, g, b) => K.dark.set(m, [r, g, b]), stay = new Set([sky, bits, spots, puddleMesh, graveMesh, beyond]), roadBed = m => m.material.color?.getHex() === 0x4a3a2a;
  for (const m of new Set([...standing0, ...far, ...chunks])) {
    if (folk.has(m) || stay.has(m) || m.isLight) continue; { const [x, z] = placeOf(m); if (eastern(x, z) && !(ground.has(m) && m.material === T.dirt)) { burnThing(K, m); continue; } if (ground.has(m)) { dim(T.dirt, .37, .4, .46); continue; } }      // the east: 22hb-ashes.js
    if (m.isLight || m.userData.holy || folk.has(m) || stay.has(m) || !(m.isMesh || m.isPoints || m.isGroup)) continue; const mat = m.material;
    if (mat === grass || mat === corn) continue; const inLists = listed.has(m);
    if (m.isMesh && !inLists && m.layers.mask === 2 && m !== suitStand) continue;      // strokes and waves: they come and go by themselves
    if (mat && !Array.isArray(mat) && mat.color) {
      if (lands.includes(m) || mat === T.dirt || roadBed(m)) { const c = cutOut(m); if (c) K.cut.push([m, m.geometry, c]); }
      if (turfy(mat)) continue; if (lands.includes(m) || mat === T.dirt || roadBed(m)) { dim(mat, .37, .4, .46); continue; }
      if (m.geometry.attributes.position.count === 29700) continue;      // the mountain, which landmark() darkens
      if (road.meshes.includes(m) || m === crawl.rock || m.isInstancedMesh && stony.has(mat.color.getHex())) { dim(mat, .34, .31, .29); continue; }
    }
    if (m === beyond) continue; m.traverse(o => K.gone.push([o, 0]));
  }
  dim(beyond.material, .25, .2, .17);
}
function ruinLand() {                                  // under the white of the flash
  if (cheat.dance > 0) stopDance(); if (cheat.loose && !net.guest) calmWorld(); if (duckFall) { duckFall.list.length = 0; for (const m of duckFall.kinds) m.visible = false; }
  while (doomsday.work) if (doomsday.work.next().done) doomsday.work = null; doomsday.ruined = true; robbery.state = 'none'; if (robbery.victim) robbery.victim.robbed = null; robbery.victim = null; portcullis.shut = portcullis.dropped = false; waves.length = 0;
  const K = doomsday.keep, h = HILL.h, d = hillMap.image.data;
  pinned.h = h.slice(); pinned.d = d.slice(); h.set(doomsday.h); d.set(doomsday.d); hillMap.needsUpdate = true;
  lateGrown(K); for (const e of K.gone) { e[1] = e[0].layers.mask; e[0].layers.mask = 0; }
  for (const [m, , c] of K.cut) m.geometry = c; burnEast(K);
  for (const [m, k] of K.dark) { k.was = m.color.clone(); m.color.multiply(tmpColor.setRGB(...k)); }
  for (const [name, list, now] of [['solids', solids, doomsday.solids], ['blocks', blocks, doomsday.blocks], ['trunks', darkTrees, []]]) { pinned[name] = list.slice(); list.length = 0; for (const x of now) list.push(x); } grid = null; fiend.tree = null;
  for (const m of doomsday.looks) m.visible = true; ruinLook.set(CLEAR, 1, NUKE.x, NUKE.z); if (loaded && !indoors) load(null);
}
function mendDoom() {                                  // everything back exactly as it was: called by 0505, and on entering or leaving a room
  if (!doomsday.on) return; const ruined = doomsday.ruined; doomsday.on = doomsday.ruined = false; doomsday.t = 0; if (typeof stopNukeShow === 'function') stopNukeShow(); $('doom').hidden = true; if (!ruined) { doomsday.kept.clear(); return; }
  const K = doomsday.keep, refill = (list, was) => { list.length = 0; for (const x of was) list.push(x); };
  HILL.h.set(pinned.h); hillMap.image.data.set(pinned.d); hillMap.needsUpdate = true; ruinLook.set(0, 0, 0, 0);
  for (const e of K.gone) e[0].layers.mask = e[1]; for (const [m, g] of K.cut) m.geometry = g; mendEast(K); for (const [m, k] of K.dark) m.color.copy(k.was);
  refill(solids, pinned.solids); refill(blocks, pinned.blocks); refill(darkTrees, pinned.trunks); grid = null; for (const k in pinned) delete pinned[k]; for (const m of doomsday.looks) m.visible = false; forest.stale = true;
  for (const [n, was] of doomsday.kept) {
    if (was) comeBack(n, was);
  }
  for (const l of candleLights) { const [c, far0, decay] = l.userData.was; l.color.setHex(c); l.distance = far0; l.decay = decay; }
  doomsday.kept.clear(); for (const f of friends) if (f.slain > 99) { regrow(f); unchar(f); f.down = 0; }
  const me = doomsday.me; doomsday.me = null; if (!me) return;
  regrow(mine); unchar(mine); Object.assign(mine, { down: 0, hp: mine.max, fellInCourt: undefined, y: 0, vy: 0, source: null }); if (me.house) load(me.house);
  const { yaw: y, pitch: p, ...place } = me; Object.assign(mine, place); heading = mine.heading; yaw = y; pitch = p;
}

// ----- The light over it: smoke from end to end, and the glow of what still burns -----
const SMOG = { day: [0x9a7f69, 0x3a2f29, 0x9c8c80, 0x33241c, 0xf0a468], night: [0x24150f, 0x080506, 0x7c6a68, 0x3a1c10, 0xa0563a] }; for (const k in SMOG) SMOG[k] = SMOG[k].map(c => new THREE.Color(c));
function smokeOver() {                                 // after the hour of the day has been worked out
  if (mine.cave) return; const k = day.dark, mix = (c, i) => c.copy(SMOG.day[i]).lerp(SMOG.night[i], k), f = scene.fog;
  mix(f.color, 0); mix(skyLook.top.value, 1); mix(hemi.color, 2); mix(hemi.groundColor, 3); mix(sun.color, 4); f.near = 52 - 26 * k; f.far = 265 - 75 * k + day.view * 260; sunAt.set(15, 8.5, 5);      // clear enough to see across the crater; a low sun, so its walls have a bright and a dark side
  hemi.intensity = 1.45 + .3 * k; sun.intensity = 3.6 - 2.7 * k; skyLook.stars.value = 0; skyLook.glow.value.setRGB(.5, .17, .05).multiplyScalar(1 - k * .75); daylight.value.setRGB(.46, .38, .32).multiplyScalar(1 - .68 * k);
}
function smoulder(time) {                              // the three lamps nobody needs now light the ground round the nearest fires
  if (mine.cave) return; const p = mine; let i = 0;
  if (doomsday.near === undefined || (doomsday.look = (doomsday.look || 0) + 1) % 15 === 0 || !doomsday.near) { for (const f of doomsday.fires) f.gap = Math.hypot(f.x - p.x, f.z - p.z); doomsday.near = doomsday.fires.slice().sort((a, b) => a.gap - b.gap).slice(0, 3); }
  for (const l of candleLights) { const f = doomsday.near[i++]; if (!f || f.gap > 45) { l.intensity = 0; continue; } l.position.set(f.x, f.y + rise(f.x, f.z) + .9 * f.s, f.z); l.color.setHex(0xff6a24); l.distance = 14 * f.s; l.decay = 1.4; l.intensity = (4 + 5 * day.dark) * f.s * (1 + Math.sin(time * 11 + f.x) * .16 + Math.sin(time * 23 + f.z) * .1); }
  const end = scene.fog.far, eye = camera.position; doomsday.far.value = end; for (const m of doomsday.looks) if (m.userData.at) { const u = m.userData, gap = Math.hypot(u.at.x - eye.x, u.at.z - eye.z) - u.wide; m.visible = gap < end * .96; if (u.plain) m.geometry = gap + eye.y * .5 < 26 ? u.near : u.plain; m.castShadow = gap < 30; }
}

// ----- What stands there afterwards. Made once, a slice at a time, while the bomb is on its way. -----
const cinder = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });      // burnt stone and wood, with embers in it (glow: how many)
cinder.onBeforeCompile = s => {
  s.uniforms.uTime = wind;
  s.vertexShader = 'attribute float glow; varying float vGlow; varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vAt = position;\n#ifdef USE_INSTANCING\nvAt = (instanceMatrix * vec4(position, 1.0)).xyz;\n#endif');
  s.fragmentShader = `uniform float uTime; uniform vec4 uRuin; varying float vGlow; varying vec3 vAt; float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 q = floor(vAt * 14.0 + .01), big = floor(vAt * 3.5 + .01); float h = hash3(q), g = hash3(big); diffuseColor.rgb *= .62 + h * .5 + g * .25;
    float live = step(1.0 - vGlow, g * .75 + h * .25); totalEmissiveRadiance += (h > .7 ? vec3(1.0, .42, .08) : vec3(.62, .10, .015)) * live * uRuin.y * (.65 + .35 * sin(uTime * 1.7 + g * 40.0));`);
}; cinder.customProgramCacheKey = () => 'cinder';
const CHAR = [0x1c1815, 0x2a231e, 0x15110f, 0x352c25], SOOTY = [0x5b534a, 0x48413a, 0x6a6157, 0x39332d];
const boxPile = () => {                                // boxes with crooked tops, gathered into one shape
  const pos = [], col = [], hot = [], p = Array.from({ length: 8 }, () => V(0, 0, 0)), c = new THREE.Color(), SIDES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  return {
    pos, box(m, w, h, d, color, glow = 0, crook = 0) {      // stands on its own foot at the matrix's place
      for (let i = 0; i < 8; i++) p[i].set((i & 4 ? .5 : -.5) * w, i & 2 ? h + (rand() - .5) * crook : 0, (i & 1 ? .5 : -.5) * d).applyMatrix4(m);
      c.set(color); for (const s of SIDES) for (const i of [s[0], s[1], s[2], s[0], s[2], s[3]]) { pos.push(p[i].x, p[i].y, p[i].z); const k = i & 2 ? 1 : .7; col.push(c.r * k, c.g * k, c.b * k); hot.push(i & 2 ? glow : glow * .4); }
    },
    raw(g, shade, glow = 0) { g = g.index ? g.toNonIndexed() : g; const q = g.attributes.position; for (let i = 0; i < q.count; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); c.set(shade(i)); col.push(c.r, c.g, c.b); hot.push(glow); } },
    done() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(hot, 1)); g.computeBoundingSphere(); return g;
    }
  };
};
const ruinMesh = (m, wide = 0) => { m.visible = false; m.castShadow = m.receiveShadow = true; scene.add(m); doomsday.looks.push(m); if (wide) { const s = m.boundingSphere || m.geometry.boundingSphere; m.userData.at = { x: s.center.x, z: s.center.z }; m.userData.wide = s.radius; } return m; };
const oneOf = list => list[Math.floor(rand() * list.length)], outward = (x, z) => Math.atan2(x - NUKE.x, z - NUKE.z);
function* buildRuins() {
  sortLand(); for (const l of candleLights) l.userData.was = [l.color.getHex(), l.distance, l.decay]; yield;
  const keep = seed; let mine0 = 60606; const own0 = fn => { const was = seed; seed = mine0; const r = fn(); mine0 = seed; seed = was; return r; };      // its own row of random numbers: alike on every screen
  // The hole in the height map.
  const h = doomsday.h = HILL.h.slice(), d = doomsday.d = hillMap.image.data.slice(), n = HILL.n, cell = (x, o) => Math.floor((x - o) / HILL.step), half = THREE.DataUtils.toHalfFloat, R = NUKE.hole * 1.6 + 6;
  const i0 = cell(NUKE.x - R, HILL.x), i1 = cell(NUKE.x + R, HILL.x), j0 = cell(NUKE.z - R, HILL.z), j1 = cell(NUKE.z + R, HILL.z), at = (i, j) => h[i + j * n];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) h[i + j * n] += craterAt(zeroGap(HILL.x + (i + .5) * HILL.step, HILL.z + (j + .5) * HILL.step));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) d.set([half(at(i, j)), half((at(i + 1, j) - at(i - 1, j)) / HILL.step / 2), half((at(i, j + 1) - at(i, j - 1)) / HILL.step / 2), 0], (i + j * n) * 4);
  yield;
  // Its floor and walls: one round mesh of the same scorched ground, lumpy where nobody has walked yet.
  own0(() => {
    const pos = [], uv = [], shore = [], idx = [], N = 132, rings = []; for (let r = 0; r < 94; r += r < 80 ? 1.7 : 2.6) rings.push(r);
    rings.forEach((r, k) => { for (let i = 0; i <= N; i++) { const a = i / N * TURN, x = NUKE.x + Math.sin(a) * r, z = NUKE.z + Math.cos(a) * r, q = i % N; pos.push(x, r > 78 ? -.05 : Math.sin(q * 2.7 + r * 1.9) * .1 + Math.sin(q * 7.1 - r * .7) * .13 - .05, z); uv.push(x, -z); shore.push(99); if (k && i < N) { const b = k * (N + 1) + i, t = b - N - 1; idx.push(t, b, b + 1, t, b + 1, t + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('shore', new THREE.Float32BufferAttribute(shore, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = ruinMesh(new THREE.Mesh(g, lands[0].material)); m.castShadow = false; m.renderOrder = 8; m.frustumCulled = false;
  });
  yield;
  // Where stones and walls still block the way, and where it burns.
  const rocky = new Set(), v = new THREE.Matrix4(), K = doomsday.keep, solidsNow = doomsday.solids = [], fires = doomsday.fires, fire = (x, y, z, s, smoke = 0) => fires.push({ x, y, z, s, smoke });
  const stony = new Set(K.swap.map(s => s.m)); for (const m of scene.children.slice()) if (m.isInstancedMesh && (K.dark.has(m.material) || stony.has(m))) { if (m.count > 200) yield; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, v); rocky.add(Math.round(v.elements[12] * 5) + ',' + Math.round(v.elements[14] * 5)); } }
  yield;
  for (const s of solids) if (zeroGap(s[0], s[1]) > CLEAR && (rocky.has(Math.round(s[0] * 5) + ',' + Math.round(s[1] * 5)) || Math.hypot(s[0] - HOLE.x, s[1] - HOLE.z) < 9 || s[1] < ARENA.gate + 1 && s[1] > ARENA.far - 3 && Math.abs(s[0]) < 24)) solidsNow.push(s);
  const out = b => eastern((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) && b.h > 1.2; doomsday.blocks = blocks.filter(b => b.holy || !b.house && out(b) || !b.house && b.x0 >= -ARENA.half - 3 && b.x1 <= ARENA.half + 3 && b.z1 <= ARENA.gate + 2).map(b => b.holy ? b : { ...b, h: Math.min(b.h, 2.6) });
  yield;
  const stop = (m, x, z, r) => { const p = V(x, 0, z).applyMatrix4(m); solidsNow.push([p.x, p.z, r]); };
  // A house: a broken ring of stone, black posts leaning out of it, fallen beams, a heap of ash and the chimney, which always stands longest.
  const shell = (pile, x, z, turn, w, d, tall, storeys, chimney = true) => {
    const F = matrix(V(x, 0, z), turn), hit = outward(x, z) - turn, put = (X, Y, Z, W, H, D, color, glow, crook, ry = 0, rx = 0, rz = 0) => pile.box(F.clone().multiply(matrix(V(X, Y, Z), ry, 1, rx, rz)), W, H, D, color, glow, crook);
    for (const side of [0, 1, 2, 3]) {
      const long = side % 2 ? d : w, off = (side % 2 ? w : d) / 2, steps = Math.round(long / .55), facing = Math.cos(hit - side * Math.PI / 2), wave = rand() * 6;      // the side the blast came from is the lowest
      for (let i = 0; i < steps; i++) {
        const t = (i + .5) / steps, u = (t - .5) * long; if (side === 0 && Math.abs(u) < .75) continue;
        const corner = Math.pow(Math.abs(t - .5) * 2, 3), H = Math.max(.12, tall * (.32 + .95 * corner + .45 * Math.sin(wave + t * 7) + rand() * .35) * (.75 + .45 * facing)), [X, Z] = [[u, off], [off, u], [u, -off], [-off, u]][side];
        put(X, -.1, Z, side % 2 ? .34 : long / steps + .02, H + .1, side % 2 ? long / steps + .02 : .34, oneOf(SOOTY), .03, .3); if (H > .5) stop(F, X, Z, .34);
        if (rand() < .16) { const L = (.8 + rand() * 2.2) * storeys * (.4 + tall * .4), lean = .1 + rand() * .3; put(X, 0, Z, .17, L, .17, oneOf(CHAR), .16, .25, hit, lean); if (rand() < .3) fire(...V(X, L * .5, Z).applyMatrix4(F).toArray(), .35); }
      }
    }
    for (let i = 0; i < 9 + storeys * 4; i++) put((rand() - .5) * w * .9, .1 + rand() * .5, (rand() - .5) * d * .9, .16, 1 + rand() * 2.6, .16, oneOf(CHAR), .22, .1, rand() * 6.3, 1.25 + rand() * .3);      // beams across the floor
    for (let i = 0; i < 26; i++) { const a = hit + (rand() - .5) * 2.4, r = 1 + rand() * rand() * 11, s = .12 + rand() * .42; put(Math.sin(a) * r, -.08, Math.cos(a) * r, s * 1.4, s, s, rand() < .6 ? oneOf(SOOTY) : oneOf(CHAR), .05, s * .4, rand() * 6, (rand() - .5) * .8); }      // thrown away from the blast
    const heap = new THREE.ConeGeometry(Math.min(w, d) * .46, .75, 9, 2).translate(0, .3, 0), q = heap.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setXYZ(i, q.getX(i) + (rand() - .5) * .3, q.getY(i) + (rand() - .5) * .22, q.getZ(i)); pile.raw(heap.applyMatrix4(F), () => oneOf([0x6d655c, 0x544c44, 0x7c746a]), .12);
    if (chimney) { const H = 1.6 + tall * 1.7 + rand() * 1.2, lean = (rand() - .5) * .07; for (let y = 0; y < H; y += .34) put(w * .28 + y * lean + (rand() - .5) * .04, y, -d * .2, .66 * (1 - y * .012), .345, .66, oneOf(SOOTY), y < .8 ? .2 : .02, y + .34 > H ? .3 : .02, (rand() - .5) * .05); stop(F, w * .28, -d * .2, .55); }
    fire(...V((rand() - .5) * w * .5, .35, (rand() - .5) * d * .4).applyMatrix4(F).toArray(), .8 + rand() * .7, 1);
  };
  const power = (x, z) => .35 + 1.25 * smooth(zeroGap(x, z), 60, 170);      // how much is left standing
  const settle = pile => pile.pos.length && ruinMesh(new THREE.Mesh(pile.done(), cinder), 1);
  const plots = new Map(), plot = (x, z) => { const id = Math.floor(x / 60) + ',' + Math.floor(z / 60); return plots.get(id) || plots.set(id, boxPile()).get(id); };
  for (const o of HOUSES) if (eastern(o.x, o.z)) { own0(() => ashHeap(plot(o.x, o.z), o, fire, stop, b => doomsday.blocks.push(b))); yield; } else if (zeroGap(o.x, o.z) > 62) { own0(() => shell(plot(o.x, o.z), o.x, o.z, o.turn, o.w, o.d, 1.15 * power(o.x, o.z), o.storeys)); yield; }
  own0(() => {
    shell(plot(...MILL), MILL[0], MILL[1], .3, 4.6, 4.6, 2.6, 2, false); for (const [x, z] of BARNS) shell(plot(x, z), x, z, Math.PI / 2, 9, 6, .5, 1, false);
  }); yield;
  own0(() => {                                         // lamp posts, bent away from the blast, and posts that were fences
    for (const l of lanterns) if (l.at.y > 1.5 && l.at.y < 5 && !l.tower && zeroGap(l.at.x, l.at.z) > 64) { const a = outward(l.at.x, l.at.z), k = .25 + rand() * .5, P = plot(l.at.x, l.at.z), H = 1 + rand() * .8, M = matrix(V(l.at.x, 0, l.at.z), a, 1, k * .4); P.box(M, .11, H, .11, 0x1a1614, .04); P.box(M.clone().multiply(matrix(V(0, H, 0), 0, 1, k + .5)), .09, .9, .09, 0x1a1614, .06); }
    for (const [x0, z0, x1, z1] of FIELDS) for (const x of [x0, x1]) for (let z = z0; z < z1; z += 2 + rand() * 5) if (zeroGap(x, z) > 84) plot(x, z).box(matrix(V(x, -.05, z), outward(x, z), 1, .1 + rand() * .5), .1, .3 + rand() * .7, .1, oneOf(CHAR), .12, .1);
    for (const s of flock) { const g = sheepBody.clone().rotateZ(1.5).rotateY(rand() * 6).scale(.9, .7, .9).translate(s.x, .22, s.z); plot(s.x, s.z).raw(g, () => 0x1c1715, .03); }
    // What came out of the hole and fell back round it.
    for (let i = 0; i < 330; i++) { const a = rand() * TURN, r = i < 90 ? 50 * Math.sqrt(rand()) : 50 + 75 * rand() * rand(), x = NUKE.x + Math.sin(a) * r, z = NUKE.z + Math.cos(a) * r, s = .2 + 1.5 * rand() ** 3; plot(x, z).box(matrix(V(x, -s * .25, z), rand() * 6, 1, rand() - .5, rand() - .5), s * (1 + rand() * .6), s, s * (.8 + rand() * .4), oneOf([0x2a221c, 0x3a2d23, 0x1b1714]), r < 45 ? .3 : .1, s * .45); if (s > .7 && r > 52) solidsNow.push([x, z, s * .6]); }
    for (let i = 0; i < 9; i++) { const a = i * .7 + rand() * .4, r = i < 4 ? 8 + rand() * 20 : 50 + rand() * 16; fire(NUKE.x + Math.sin(a) * r, 0, NUKE.z + Math.cos(a) * r, .9 + rand() * .7, 1); }
  }); yield;
  // The court of the Warden: the very same walls, sheared off and blackened.
  const court = boxPile(); for (const m of far.filter(m => !m.isInstancedMesh && m.userData.range === 130 && !eastern(...placeOf(m)))) {
    const g = m.geometry, p = g.attributes.position, c = g.attributes.color, cut = (x, z) => 1.5 + 1.5 * Math.sin(x * .31 + 1) * Math.sin(z * .27) + 1.1 * Math.sin(x * 1.3 + z * 1.7) + 1.4 * smooth(Math.abs(Math.abs(x) - 6.6), 5, 0) + 1.5 * smooth(-z, 100, 138);
    for (let i = 0; i < p.count; i += 3) {
      const T = [i, i + 1, i + 2].map(k => [p.getX(k), p.getY(k), p.getZ(k), .05 + (c.getX(k) + c.getY(k) + c.getZ(k)) * .055]), top = T.map(t => Math.max(.12, cut(t[0], t[2]))); if (Math.min(...T.map(t => t[1])) > Math.max(...top) || T[0][2] > ARENA.gate + 8) continue;
      T.forEach((t, k) => { court.pos.push(t[0], Math.min(t[1], top[k]), t[2]); }); court.shade ||= []; for (const t of T) court.shade.push(t[3]);
    }
    yield;
  }
  if (court.pos.length) {
    const g = new THREE.BufferGeometry(), N = court.pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(court.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(N * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(court.shade.flatMap(k => [k, k * .92, k * .85]), 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(court.shade.map((_, i) => court.pos[i * 3 + 1] > 1.2 ? .07 : 0), 1)); g.computeBoundingSphere(); ruinMesh(new THREE.Mesh(g, cinder), 1);
    fire(-12, 0, -104, 1.1, 1); fire(9, 0, -122, .8, 1); fire(0, .6, -135, .9); yield;
  }
  own0(() => {                                         // the wizard's tower: a broken tooth on the mountain
    const P = boxPile(), wide = TOWER.wall + .9; for (let i = 0; i < 40; i++) { const a = i / 40 * TURN, H = 1.2 + 8 * Math.max(0, Math.sin(a - outward(PEAK.x, PEAK.z) + 1.4)) ** 2 + 1.6 * rand(), X = PEAK.x + Math.sin(a) * wide, Z = PEAK.z + Math.cos(a) * wide; for (let y = 0; y < H; y += 1.1) P.box(matrix(V(X, PEAK.H + y - .2, Z), a + (rand() - .5) * .04), 1.18, y + 1.1 > H ? H - y + .3 : 1.32, 1.6, oneOf(SOOTY), .03, y + 1.1 > H ? .7 : .05); }
    for (let i = 0; i < 70; i++) { const a = rand() * TURN, r = 1 + rand() * 13, s = .3 + rand() * .9; if (r > 5.6 && r < 8.2) continue; P.box(matrix(V(PEAK.x + Math.sin(a) * r, groundAt(PEAK.x + Math.sin(a) * r, PEAK.z + Math.cos(a) * r) - .15, PEAK.z + Math.cos(a) * r), rand() * 6, 1, rand() - .5), s * 1.4, s, s, oneOf(SOOTY), .06, .2); }
    settle(P); fire(PEAK.x, PEAK.H, PEAK.z, 2.2, 1);
  }); yield;
  for (const p of plots.values()) { settle(p); yield; }
  // The forest: black trunks, snapped off or laid flat, every one pointing away from ground zero.
  const trunk = own0(() => { const P = boxPile(), g = new THREE.CylinderGeometry(.6, 1, 1, 6, 4, true).translate(0, .5, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > .9) q.setY(i, .84 + .3 * Math.abs(Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 2.5 + 1))); P.raw(g, i => i % 5 ? 0x231c18 : 0x382e27, .07); for (const [y, a, l] of [[.42, 0, 3.4], [.58, 2.2, 2.6], [.74, 4.1, 2.9]]) P.box(matrix(V(Math.sin(a) * .5, y, Math.cos(a) * .5), a, V(1, .3, 1), 1.25), .34, l, .34, 0x1d1815, .1); return P.done(); }), stand = new Map(); let count = 0;
  { const all = [...forest.cells.values()]; for (let from = 0; from < all.length; from += 16) { own0(() => { for (const c of all.slice(from, from + 16)) for (const t of c.trees) {
      const r = zeroGap(t.x, t.z), s = t.tall; if (r < 68 || forest[t.k].low || s < 2.2 || rand() < .12 || r > 330 && rand() < .4) continue;
      const up = rand() < .2 + .5 * smooth(r, 80, 240), a = outward(t.x, t.z) + (rand() - .5) * (up ? 1 : .5), thick = Math.min(.34, .09 + s * .02) * (.8 + rand() * .4), long = up ? Math.max(.7, s * (.12 + .5 * rand() * smooth(r, 70, 200))) : Math.min(s, 11) * (.45 + rand() * .4);
      const wide = eastern(t.x, t.z) ? 112 : 56, id = wide + ',' + Math.floor(t.x / wide) + ',' + Math.floor(t.z / wide); (stand.get(id) || stand.set(id, []).get(id)).push(matrix(V(t.x, t.y + (up ? -.1 : thick * .7), t.z), a, V(thick, long, thick), up ? rand() * .3 : 1.5 + rand() * .06));
      if (up && t.y < 1) solidsNow.push([t.x, t.z, thick + .08]); if (count++ % 70 === 5 && t.y < 1) fire(t.x, up ? long * .7 : .1, t.z, .5 + rand() * .6, count % 140 === 6 ? 1 : 0);
    } }); yield; } }
  const stick = own0(() => { const P = boxPile(); P.raw(new THREE.CylinderGeometry(.55, 1, 1, 3, 1, true).translate(0, .5, 0), () => 0x231c18, .05); return P.done(); });      // the same from far away: three sides
  for (const list of stand.values()) { yield; const m = new THREE.InstancedMesh(trunk, cinder, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); ruinMesh(m, 1); m.userData.near = trunk; m.userData.plain = stick; }
  yield;
  // Fire, smoke and falling ash: flat pictures that turn to the camera.
  const quads = (list, wide, tall, frag, solid, order) => {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 1, solid ? 1 : 6).translate(0, .5, 0); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setIndex(q.index); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => [f.x, f.y, f.z, f.s])), 4));
    const m = ruinMesh(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...HILLS, uTime: wind, fogColor: { value: scene.fog.color }, uFar: doomsday.far ||= { value: 100 }, uLight: daylight }, transparent: !solid, depthWrite: solid, side: THREE.DoubleSide,
      vertexShader: `#include <hills>\nattribute vec4 at; uniform float uTime; varying vec2 vS; varying float vSeed, vAway; void main(){ vS = uv; vSeed = fract(at.x * .37 + at.z * .73) * 40.0; vec2 to = normalize(cameraPosition.xz - at.xz); float y = position.y, s = at.w; vec3 w = at.xyz; w.y += hillAt(w).x; w += vec3(to.y, 0.0, -to.x) * position.x * s * ${wide}; w.y += y * s * ${tall}; ${solid ? '' : 'w.xz += vec2(6.0, 2.5) * y * y * s * (1.0 + .2 * sin(uTime * .2 + vSeed));'} vAway = distance(cameraPosition, w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform float uTime, uFar; uniform vec3 fogColor, uLight; uniform vec4 uRuin; varying vec2 vS; varying float vSeed, vAway; ${NOISE} void main(){ vec4 c = vec4(1.0); ${frag} if (c.a < .02) discard; gl_FragColor = c;\n#include <colorspace_fragment>\n}` }))); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = order; return m;
  };
  quads(fires, '1.1', '1.7', `vec2 q = floor(vS * vec2(16.0, 26.0)) / vec2(16.0, 26.0); float n = noise(vec2(q.x * 5.0 + vSeed, q.y * 4.0 - uTime * 2.6)) * .62 + noise(vec2(q.x * 11.0 - vSeed, q.y * 8.0 - uTime * 4.2)) * .38;
      float k = (1.0 - abs(q.x - .5) * (2.2 + q.y * 1.6)) * (1.02 - q.y) * (.55 + uRuin.y * .35) + n * .62 - .42; if (k < .08) discard; c.rgb = k > .42 ? vec3(1.0, .80, .34) : k > .24 ? vec3(1.0, .42, .07) : vec3(.60, .10, .02); c.rgb = mix(c.rgb, fogColor, smoothstep(uFar * .35, uFar, vAway) * .7);`, true, 4);
  quads(fires.filter(f => f.smoke).map(f => ({ ...f, y: f.y + f.s, s: f.s * 1.1 })), '(1.6 + 7.0 * y)', '27.0', `vec2 q = vec2(vS.x * 2.4, vS.y * 5.0); float n = noise(q * 1.6 + vec2(vSeed, -uTime * .42)) * .6 + noise(q * 4.0 + vec2(-vSeed, -uTime * .8)) * .4; float side = 1.0 - abs(vS.x - .5) * 2.0;
      c.a = smoothstep(.30, .74, n + side * .42 - .14) * smoothstep(0.0, .3, side) * smoothstep(0.0, .05, vS.y) * pow(1.0 - vS.y, .8) * .72 * smoothstep(2.0, 9.0, vAway); c.rgb = mix(vec3(.05, .042, .038), vec3(.24, .20, .175), vS.y * .7 + n * .3) * uLight * 1.6 + vec3(.5, .13, .02) * smoothstep(.14, 0.0, vS.y) * uRuin.y; c.rgb = mix(c.rgb, fogColor, smoothstep(uFar * .3, uFar * 1.05, vAway));`, false, 61);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(own0(() => Array.from({ length: 420 * 3 }, () => rand() * 44)), 3));
    const m = ruinMesh(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uTime: wind, uLight: daylight }, transparent: true, depthWrite: false, vertexShader: `uniform float uTime; varying float vK; void main(){ vec3 p = position; p.y -= uTime * (.5 + fract(position.x) * .5); p.x += uTime * .7 + sin(uTime + position.z) * .4; vec3 w = mod(p - cameraPosition, 44.0) - 22.0 + cameraPosition; vK = fract(position.z * 7.0); vec4 v = viewMatrix * vec4(w, 1.0); gl_PointSize = clamp(26.0 / -v.z, 1.0, 3.0); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform vec3 uLight; varying float vK; void main(){ gl_FragColor = vK > .94 ? vec4(1.0, .42, .08, 1.0) : vec4(vec3(.42, .39, .36) * uLight, .75);\n#include <colorspace_fragment>\n}` }))); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 62; }
  yield; doomsday.built = true; if (seed !== keep) seed = keep;
  // The shaders are made ready one by one, so nothing waits for them under the flash.
  { const done = new Set(), ready = (o, mat) => { const id = mat.uuid + !!o.isInstancedMesh + !!o.instanceColor; if (done.has(id)) return false; done.add(id); const was = o.material; o.material = mat; try { renderer.compile({ traverse: f => f(o), traverseVisible() {} }, camera, scene); } catch { /* it will be done when first drawn */ } o.material = was; return true; };
    for (const e of K.swap) if (ready(e.m, e.to)) yield; for (const m of doomsday.looks) if (!Array.isArray(m.material) && m.material && ready(m, m.material)) yield; }
}
