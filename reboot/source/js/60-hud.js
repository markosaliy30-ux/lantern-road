// ---------- What is written over the picture: hearts, bars, his words, the great announcements ----------
const style = css => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); };
const el = (tag, cls = '', text = '', to = null) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to?.append(e); return e; };
style(`
#hearts,#mybars{opacity:0} #hearts{position:absolute;right:max(22px,env(safe-area-inset-right));top:18px;display:flex;gap:7px;transition:opacity .8s}
#hearts svg{width:30px;height:30px;filter:drop-shadow(0 2px 3px #000)} #hearts path{fill:#a81c1c;stroke:#2a0808;stroke-width:1.6;transition:fill .8s}
#hearts .gone path{fill:#1b1717;stroke:#5a4a44} #hearts .break{animation:heartbreak 1.6s both}
@keyframes heartbreak{0%{transform:scale(1)}18%{transform:scale(1.75)}30%{transform:scale(1.5) rotate(-9deg)}42%{transform:scale(1.6) rotate(8deg)}100%{transform:scale(1)}}
#mybars{position:absolute;left:max(22px,env(safe-area-inset-left));top:20px;width:min(300px,38vw);transition:opacity .8s}
.life{height:13px;background:rgba(0,0,0,.62);border:1px solid #8b7650;position:relative;overflow:hidden;margin-bottom:9px}
.life i,.life b{position:absolute;inset:0;transform-origin:0 50%} .life i{background:linear-gradient(#b8322a,#6d1410)} .life b{background:#d9b25a;transition:transform .9s .35s}
.life.mend{border-color:#e9d9a4;box-shadow:0 0 9px #c8a85099}
.life.friend{height:8px;width:62%;margin-top:18px} .fname{position:absolute;font-size:15px;margin-top:-17px;text-shadow:0 1px 2px #000}
#kingbar{position:absolute;left:50%;bottom:max(44px,env(safe-area-inset-bottom));width:min(720px,74vw);transform:translateX(-50%);opacity:0;transition:opacity 1.4s}
#kingbar span{display:block;font-size:19px;letter-spacing:.06em;margin-bottom:5px;text-shadow:0 2px 4px #000} #kingbar .life{height:12px;margin:0}
#words{position:absolute;left:50%;bottom:112px;transform:translateX(-50%);width:min(760px,86vw);text-align:center;font-size:23px;line-height:1.35;text-wrap:balance;padding:7px 60px;box-sizing:border-box;background:radial-gradient(ellipse closest-side,rgba(0,0,0,.5),transparent);color:#f6ecd4;text-shadow:0 0 5px #000,0 0 5px #000,0 2px 3px #000;opacity:0;transition:opacity .35s}
#learnt{position:absolute;left:50%;top:11%;width:max-content;max-width:96vw;transform:translateX(-50%);text-align:center;white-space:nowrap;opacity:0;transition:opacity .5s;color:#f3dd9b;font-size:21px;letter-spacing:.05em;padding:9px 90px;background:radial-gradient(ellipse closest-side,rgba(0,0,0,.66),transparent);text-shadow:0 0 5px #000,0 0 5px #000,0 1px 3px #000}
#learnt small{display:block;font-size:17px;color:#e6dcc4;margin-top:3px;white-space:normal;max-width:86vw}
#prompt{position:absolute;left:50%;bottom:23%;transform:translateX(-50%);padding:9px 20px;background:rgba(8,6,4,.72);border:1px solid #6e5c3c;font-size:18px;pointer-events:auto;cursor:pointer}
#prompt b{display:inline-block;min-width:24px;margin-right:9px;text-align:center;border:1px solid #cbb27a;color:#f3dd9b}
#great{position:absolute;inset:0;display:grid;place-items:center;opacity:0;transition:opacity 1.6s;pointer-events:none}
#great div{width:100%;padding:26px 0;text-align:center;background:linear-gradient(90deg,transparent,rgba(0,0,0,.86) 28%,rgba(0,0,0,.86) 72%,transparent)}
#great h1{margin:0;font-weight:400;font-size:clamp(38px,8.4vw,92px);letter-spacing:.14em;color:#8f1717;transform:scale(1);transition:transform 6s linear} #great.on h1{transform:scale(1.09)}
#great.gold h1{color:#e3c778;font-size:clamp(30px,5.4vw,66px)} #great p{margin:8px 0 0;font-size:19px;color:#cdbf9f}
#dark{position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.2s} #hurt{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(120,8,4,.75))}
#watching{position:absolute;left:50%;bottom:176px;width:86vw;text-align:center;transform:translateX(-50%);text-shadow:0 1px 3px #000}
`);
const hud = $('hud'), hurtEl = el('div', '', '', hud), heartsEl = el('div', '', '', hud), myBars = el('div', '', '', hud), kingBar = el('div', '', '', hud), wordsEl = el('div', '', '', hud), learntEl = el('div', '', '', hud), darkEl = el('div', '', '', hud), greatEl = el('div', '', '', hud), promptEl = el('div', '', '', hud), watchEl = el('div', '', '', hud);
Object.entries({ hurt: hurtEl, hearts: heartsEl, mybars: myBars, kingbar: kingBar, words: wordsEl, learnt: learntEl, dark: darkEl, great: greatEl, prompt: promptEl, watching: watchEl }).forEach(([k, e]) => e.id = k); promptEl.hidden = watchEl.hidden = true;
// Everything written is laid out for 1280 x 720 and grows or shrinks with the window.
const fitWords = () => { const k = clamp(Math.min(innerWidth / 1280, innerHeight / 720), .7, 2.4); hud.style.zoom = k; if (typeof menuEl !== 'undefined') menuEl.style.zoom = k; }; addEventListener('resize', fitWords); on('ready', fitWords);
for (let i = 0; i < 5; i++) heartsEl.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 32 32"><path d="M16 28C5 20 2 15 3 9.500C4 4 11 2.500 16 9C21 2.500 28 4 29 9.500C30 15 27 20 16 28Z"/></svg>');
const showHearts = () => [...heartsEl.children].forEach((h, i) => { const gone = i >= game.hearts; if (gone && !h.classList.contains('gone') && game.stage === 'down') h.classList.add('break'); h.classList.toggle('gone', gone); if (!gone) h.classList.remove('break'); });
const bar = (to, cls = '') => { const b = el('div', 'life ' + cls, '', to), slow = el('b', '', '', b), quick = el('i', '', '', b); return { b, was: -1, set(k) { k = clamp(k, 0, 1); k = Math.round(k * 200) / 200; if (k === this.was) return; b.classList.toggle('mend', this.was >= 0 && k > this.was && k < 1); this.was = k; quick.style.transform = slow.style.transform = `scaleX(${k})`; } }; };
const myBar = bar(myBars); el('span', '', 'Alexander the Crusader', kingBar); const hisBar = bar(kingBar), friendBars = new Map();

// What he says, letter by letter as it is heard. The voice itself: 90-sound.js.
let wordsLeft = 0; const wordQueue = [];
function subtitle(text, seconds = 1.6 + text.length * .062) { wordsEl.textContent = text; wordsEl.style.opacity = 1; wordsLeft = seconds; }
let learntLeft = 0;
on('adapt', (key, level) => { const l = LEARN.find(x => x.key === key); if (!l) return; learntEl.replaceChildren(document.createTextNode(`He has learnt: ${l.name}${level > 1 ? ' ' + 'I'.repeat(level) : ''}`), el('small', '', l.text)); learntEl.style.opacity = 1; learntLeft = 5; });

function great(title, below = '', gold = false) { greatEl.className = gold ? 'gold' : ''; greatEl.replaceChildren(el('div')); el('h1', '', title, greatEl.firstChild); if (below) el('p', '', below, greatEl.firstChild); void greatEl.offsetWidth; greatEl.classList.add('on'); greatEl.style.opacity = 1; }
const greatOff = () => { greatEl.style.opacity = 0; }, darken = (k, s = 1.2) => { darkEl.style.transitionDuration = s + 's'; darkEl.style.opacity = k; };
let promptDo = null; function prompt(keyName, text, fn) { if (!text) { promptEl.hidden = true; promptDo = null; return; } if (promptEl.hidden || promptEl.dataset.t !== text) { promptEl.dataset.t = text; promptEl.replaceChildren(el('b', '', keyName), document.createTextNode(text)); promptEl.hidden = false; } promptDo = fn; }
promptEl.onclick = () => promptDo?.();
let hurtK = 0; on('hit', (who, target) => { if (target === me()) hurtK = 1; });
let hudShown = {};
const fade = (e, k) => { if (hudShown[e.id] !== k) { hudShown[e.id] = k; e.style.opacity = k; } };
everyFrame(60, dt => {
  const film = typeof reel !== 'undefined' && reel.on, p = me(), inside = ['hall', 'dare', 'fight', 'down'].includes(game.stage), playing = !['title', 'book', 'lost', 'won'].includes(game.stage);
  if ((wordsLeft -= dt) < 0 && wordsEl.style.opacity !== '0') wordsEl.style.opacity = 0;
  if ((learntLeft -= dt) < 0 && learntEl.style.opacity !== '0') learntEl.style.opacity = 0;
  fade(heartsEl, game.stage === 'down' || playing && !film && !['wake', 'town'].includes(game.stage) ? 1 : 0); fade(myBars, playing && !film && game.stage !== 'king' ? 1 : 0); fade(kingBar, game.stage === 'fight' && !film ? 1 : 0);
  if (p) { myBar.set(p.hp / p.max); if (hurtK > 0 || p.hp < p.max * .3) { hurtK = Math.max(0, hurtK - dt * 1.8); hurtEl.style.opacity = Math.max(hurtK * .9, inside && p.hp < p.max * .3 && !p.dead ? .32 + .12 * Math.sin(game.time * 4) : 0); } else if (hurtEl.style.opacity !== '0') hurtEl.style.opacity = 0; }
  if (typeof king !== 'undefined') hisBar.set(king.hp / king.max);
  for (const q of players.slice(1)) { let f = friendBars.get(q); if (!f) { f = bar(myBars, 'friend'); f.name = el('span', 'fname'); f.b.before(f.name); friendBars.set(q, f); } if (f.name.textContent !== q.name) f.name.textContent = q.name || 'Friend'; f.set(q.dead ? 0 : q.hp / q.max); }
  for (const [q, f] of friendBars) if (!players.includes(q)) { f.b.remove(); f.name.remove(); friendBars.delete(q); }
  const watch = p?.dead && game.stage === 'fight' && players.some(q => !q.dead); if (watchEl.hidden === !!watch) { watchEl.hidden = !watch; watchEl.textContent = 'You have fallen. Your friends fight on.'; }
});
