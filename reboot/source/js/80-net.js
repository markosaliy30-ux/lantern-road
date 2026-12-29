// ---------- Friends: a room with a code, up to four players ----------
// The host's machine runs the king, the hearts and the story. Everybody runs their own player, and decides themselves whether a blow reached them.
const PEER_LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', PEER_HASH = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
const CODE_OK = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ROOM = 'lantern-road-reboot-2-', MOST = 4;
Object.assign(net, { peer: null, links: [], say: null, wait: 0, heard: 0 });
let peerLib = null; const getPeerLib = () => globalThis.Peer ? Promise.resolve() : peerLib ||= new Promise((ok, no) => { const s = document.createElement('script'); Object.assign(s, { src: PEER_LIB, integrity: PEER_HASH, crossOrigin: 'anonymous', onload: ok, onerror: () => { peerLib = null; s.remove(); no(); } }); document.head.append(s); });
const myName = () => cleanName(settings.name) || 'Soldier', cleanName = n => String(n || '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14);
const dial = id => new Peer(id, { debug: 0, ...globalThis.LANTERN_PEER });
net.send = (m, but = null) => { for (const l of net.links) if (l !== but && l.c.open) l.c.send(m); };
net.rename = () => net.send(['name', me().id, myName()]);
const tellRoom = () => net.say?.who?.(players.slice(1).map(p => p.name));
function hostRoom(say) {
  leaveRoom(); net.say = say; const mark = net.mark = {};
  getPeerLib().then(() => {
    if (net.mark !== mark) return; const code = [...crypto.getRandomValues(new Uint8Array(4))].map(n => CODE_OK[n % 32]).join(''), peer = net.peer = dial(ROOM + code);
    peer.on('open', () => { if (net.peer !== peer) return; Object.assign(net, { on: true, host: true, guest: false }); me().id = 0; me().name = myName(); say.code(code); });
    peer.on('error', e => { if (net.peer !== peer || net.links.length) return; if (e.type === 'unavailable-id') hostRoom(say); else say.fail('The room could not be made. Check your internet and try again.'); });
    peer.on('disconnected', () => setTimeout(() => { if (net.peer === peer && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2500));
    peer.on('connection', c => c.on('open', () => {
      if (net.peer !== peer) return; if (players.length >= MOST || game.stage !== 'title') { c.send(['no', players.length >= MOST ? 'That room is full.' : 'They have already gone down. Ask your friend to start again.']); setTimeout(() => c.close(), 500); return; }
      const id = [1, 2, 3].find(n => !players.some(p => p.id === n)), l = { c, id, last: performance.now() }; net.links.push(l);
      c.send(['you', id, players.map(p => [p.id, p.name])]); c.on('data', m => { l.last = performance.now(); try { fromGuest(l, m); } catch (e) { console.warn(e); } }); const gone = () => dropLink(l); c.on('close', gone); c.on('error', gone);
    }));
  }).catch(() => say.fail('The room could not be made. Check your internet and try again.'));
}
function joinRoom(code, say) {
  leaveRoom(); net.say = say; const mark = net.mark = {}; if (code.length !== 4) { say.fail('The code has four letters or numbers.'); return; }
  getPeerLib().then(() => {
    if (net.mark !== mark) return; const peer = net.peer = dial(); let inside = false; const fail = t => { if (net.peer !== peer) return; if (inside) lostHost(); else { leaveRoom(); say.fail(t); } };
    const slow = setTimeout(() => { if (!inside) fail('No answer. Check the code and try again.'); }, 14000);
    peer.on('error', e => { if (e.type === 'peer-unavailable') fail('There is no room with that code.'); else if (!inside) fail('Could not connect. Check your internet and try again.'); });
    peer.on('open', () => {
      const c = peer.connect(ROOM + code, { reliable: true, serialization: 'json' }), l = { c, id: 0, last: performance.now() };
      c.on('data', m => { l.last = performance.now(); if (m[0] === 'no') { fail(String(m[1]).slice(0, 90)); return; } if (m[0] === 'you') { inside = true; clearTimeout(slow); Object.assign(net, { on: true, host: false, guest: true, links: [l] }); me().id = m[1] | 0; me().name = myName(); for (const [id, n] of m[2]) friend(id, n); net.rename(); say.ok(); return; } try { fromHost(m); } catch (e) { console.warn(e); } });
      c.on('close', () => fail('The room was closed.'));
    });
  }).catch(() => say.fail('Could not connect. Check your internet and try again.'));
}
const friend = (id, name) => { if (id === me().id) return me(); let p = players.find(q => q.id === id); if (!p) { p = addPlayer(id, cleanName(name) || 'Friend'); } else if (name !== undefined) p.name = cleanName(name) || p.name; return p; };
function dropLink(l) { if (!net.links.includes(l)) return; net.links = net.links.filter(x => x !== l); const p = players.find(q => q.id === l.id); if (p) removePlayer(p); net.send(['left', l.id]); tellRoom(); }
function lostHost() { if (!net.guest) return; leaveRoom(); toTitle(); el('p', '', 'Your friend left, so the room has closed.', menuEl); }
function leaveRoom() { const p = net.peer; net.mark = null; net.peer = null; for (const l of net.links) l.c.close?.(); Object.assign(net, { on: false, host: false, guest: false, links: [], say: null }); for (const q of players.slice(1)) removePlayer(q); p?.destroy(); }

// ----- What is sent -----
const SHARED = ['pageTurn', 'bookShut', 'openGate', 'swing', 'hit', 'parry', 'blocked', 'roll', 'playerDown', 'helmet', 'blow', 'taken', 'phase', 'adapt', 'hooked', 'say', 'kingDown', 'castSkipped'];      // heard at every machine
let echo = false; const idOf = v => v === king ? 'k' : players.includes(v) ? 'p' + v.id : v?.isVector3 ? ['v', +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)] : v ?? null, unId = v => v === 'k' ? king : typeof v === 'string' && /^p\d$/.test(v) ? players.find(p => p.id === +v[1]) : Array.isArray(v) && v[0] === 'v' ? V(+v[1], +v[2], +v[3]) : v;
const MINE = new Set(['swing', 'parry', 'blocked', 'roll', 'playerDown', 'hit']);      // a guest may only tell what their own player did
for (const name of SHARED) on(name, (...a) => { if (!net.on || echo) return; if (net.guest && !MINE.has(name)) return; if (net.guest && name === 'hit' && a[1] !== me() || net.guest && name !== 'hit' && a[0] !== me()) return; net.send(['e', name, a.map(idOf)]); });
on('stage', s => { if (net.host) net.send(['stage', s, game.hearts, game.tries, { ...learnt }]); });
function replay(name, a) { if (!SHARED.includes(name)) return; echo = true; try { emit(name, ...a.map(unId)); } finally { echo = false; } }
function fromGuest(l, m) {
  const p = players.find(q => q.id === l.id);
  if (m[0] === 'name') { friend(l.id, m[2]); net.send(['name', l.id, players.find(q => q.id === l.id).name], l); tellRoom(); }
  else if (!p) return; else if (m[0] === 'p') { readPlayer(p, m[1]); }
  else if (m[0] === 'strike' && game.stage === 'fight') hearStrike(p, m[1]);
  else if (m[0] === 'e' && MINE.has(m[1])) { replay(m[1], m[2]); net.send(m, l); if (m[1] === 'parry') hearParry?.(p); }
  else if (m[0] === 'do' && m[1] === 'book') openBook(); else if (m[0] === 'deed' && inTown() && Object.hasOwn(ASKED, m[1])) ASKED[m[1]](p, ...m.slice(2));
}
function fromHost(m) {
  if (m[0] === 'w') { readKing(m[1]); for (const [id, d] of m[2]) if (id !== me().id) readPlayer(friend(id), d); }
  else if (m[0] === 'town') hearTown(m[1]); else if (m[0] === 'deed') { if (inTown() && Object.hasOwn(TOLD, m[1])) TOLD[m[1]](...m.slice(2)); }
  else if (m[0] === 'helm') readHelm([m[1], m[2]]);
  else if (m[0] === 'e') { if (m[1] === 'pageTurn') turnPage(null, true); else if (m[1] === 'bookShut') shutBook(); else if (m[1] === 'openGate') { /* follows from the book */ } else { if (m[1] === 'adapt') learnt[m[2][0]] = m[2][1]; replay(m[1], m[2]); } }
  else if (m[0] === 'name') friend(m[1], m[2]); else if (m[0] === 'left') { const p = players.find(q => q.id === m[1]); if (p) removePlayer(p); }
  else if (m[0] === 'start') { game.slot = null; game.won = null; game.hearts = 5; game.tries = 0; for (const k in learnt) delete learnt[k]; beginStory(false); }
  else if (m[0] === 'stage') {
    const s = m[1], was = game.stage; for (const k in learnt) delete learnt[k]; Object.assign(learnt, m[4] || {});
    if (s === 'book') openBook(); else if (s === 'title') lostHost(); else if (s === 'wake' || s === 'gate') return;      // the walk begins with 'start', the gate follows from the book
    else if (s === 'town') beginTown(); else if (s === 'down') { game.hearts = m[2] + 1; game.tries = m[3] - 1; setStage(s); }      // the listener in 75-book.js takes one away, as it did for the host
    else if (s === 'hall' && ['title', 'down', 'lost', 'won'].includes(was)) { game.slot = null; game.hearts = m[2]; game.tries = m[3]; game.won = null; was === 'down' ? startTry() : beginStory(true); }
    else { setStage(s); if (s === 'dare') beginDare(); if (s === 'king') beginEntrance(game.tries > 0); }
  }
}
everyFrame(80, dt => {
  if (!net.on || game.stage === 'title') return; if ((net.wait -= dt) > 0) return; net.wait = .05;
  if (net.host) { net.send(['w', packKing(), players.map(p => [p.id, packPlayer(p)])]); const now = performance.now(); for (const l of [...net.links]) if (now - l.last > 9000) { l.c.close(); dropLink(l); } }
  else net.send(['p', packPlayer(me())]);
});
