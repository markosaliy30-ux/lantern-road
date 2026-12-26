// ---------- The book on the pedestal, and the way from one part of the story to the next ----------
// Two leaves of old paper in one picture: fibres, foxing, a scorched corner, candle wax, the shadow of the spine
const LEAF = aside(2024, () => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1100, H = c.height = 680; g.fillStyle = '#ccb283'; g.fillRect(0, 0, W, H); const blot = (x, y, r, col, a, sq = 1) => { const k = g.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, `rgba(${col},${a})`); k.addColorStop(.7, `rgba(${col},${a * .6})`); k.addColorStop(1, `rgba(${col},0)`); g.save(); g.translate(x, y); g.scale(1, sq); g.fillStyle = k; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
  for (let i = 0; i < 90; i++) blot(rand() * W, rand() * H, 30 + rand() * 150, rand() < .5 ? '232,212,168' : '146,108,58', .05 + rand() * .1, .5 + rand()); for (let i = 0; i < 2600; i++) { const x = rand() * W, y = rand() * H, a = rand() * 3; g.strokeStyle = rand() < .5 ? 'rgba(92,62,28,.13)' : 'rgba(244,228,190,.16)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 5); g.stroke(); }
  for (let i = 0; i < 130; i++) blot(rand() * W, rand() * H, 1.5 + rand() ** 3 * 9, '112,66,26', .3);      // foxing
  for (let i = 0; i < 70; i++) { const t = rand() * (W + H), x = t < W ? t : rand() < .5 ? 0 : W, y = t < W ? (rand() < .5 ? 0 : H) : t - W; blot(x, y, 40 + rand() * 80, '74,44,16', .16); }      // edges browned by many thumbs
  blot(1080, 660, 150, '30,14,6', .85); blot(1100, 690, 90, '8,4,2', 1); blot(60, 640, 76, '92,26,14', .32, .7); for (let i = 0; i < 12; i++) blot(40 + rand() * 130, 560 + rand() * 90, 3 + rand() * 9, '92,20,12', .5);
  for (const [x, r] of [[180, 44]]) { g.strokeStyle = 'rgba(96,58,22,.22)'; g.lineWidth = 5; g.beginPath(); g.arc(x, 96, r, .3, 5.4); g.stroke(); }
  for (const [x, d] of [[W / 2, -1], [W / 2, 1]]) { const k = g.createLinearGradient(x, 0, x + d * 120, 0); k.addColorStop(0, 'rgba(34,18,6,.82)'); k.addColorStop(.25, 'rgba(50,28,10,.4)'); k.addColorStop(1, 'rgba(60,34,12,0)'); g.fillStyle = k; g.fillRect(d < 0 ? x - 120 : x, 0, 120, H); }
  return c.toDataURL('image/jpeg', .86);
});
style(`
#book{position:fixed;inset:0;display:grid;place-items:center;background:radial-gradient(ellipse at center,rgba(20,12,4,.55),rgba(0,0,0,.93));opacity:0;transition:opacity .9s;cursor:pointer;perspective:1900px}
#book.on{opacity:1} #book .leaves{position:relative;width:min(94vw,125vh);height:min(58vw,78vh);display:flex}
#book .leaf{position:relative;flex:1;padding:min(4.2vw,7.4vh) min(3.7vw,6.6vh);box-sizing:border-box;color:#2c1a0c;font-size:min(2.2vw,3.75vh);line-height:1.5;overflow:hidden;
 background:url(${LEAF}) 0 0/200% 100%}
#book .leaves::before{content:'';position:absolute;inset:-13px -17px -15px;border-radius:12px;background:linear-gradient(90deg,#2a1609,#4a2a14 4%,#3a1f0e 47%,#170b04 50%,#3a1f0e 53%,#4a2a14 96%,#241207);box-shadow:inset 0 0 0 2px #1a0d05,inset 0 0 0 5px #6d522866,0 22px 44px #000} #book .leaves::after{content:'';position:absolute;inset:-4px -8px -8px;border-radius:7px;z-index:-1;background:repeating-linear-gradient(90deg,#8d7040 0 2px,#c4a870 2px 4px)}
#book .leaves{isolation:isolate} #book .leaf:first-child{border-radius:7px 2px 2px 9px} #book .leaf:last-child{background-position:100% 0} #book .leaf:nth-child(2){background-position:100% 0;border-radius:2px 7px 9px 2px}
#book .leaf p{margin:0 0 1em} #book .leaf span{opacity:0;transition:opacity .5s} #book .leaf span.ink{opacity:1}
#book h2{font-weight:400;font-size:1.9em;text-align:center;margin:22% 0 .4em;letter-spacing:.06em} #book h2+p{text-align:center;font-size:.92em}
#book .leaves{perspective:1900px} #book .turn{position:absolute;left:50%;top:0;bottom:0;width:50%;transform-origin:0 50%;transform-style:preserve-3d;z-index:3;pointer-events:none;visibility:hidden}
#book .turn .leaf{position:absolute;inset:0;backface-visibility:hidden} #book .turn .leaf:first-child{transform:rotateY(180deg)} #book .turn .leaf::after{content:'';position:absolute;inset:0;background:#1a0d04;opacity:0}
#book .turn.go{visibility:visible;animation:leafturn .85s cubic-bezier(.45,.05,.4,1) both} #book .turn.go .leaf::after{animation:leafdark .85s ease-in-out both} @keyframes leafturn{to{transform:rotateY(-180deg)}} @keyframes leafdark{50%{opacity:.5}}
#book.shut .leaves{animation:bookshut .22s cubic-bezier(.7,0,1,.6) both} @keyframes bookshut{to{transform:scaleX(.03) scaleY(1.04)}}
#book .more{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#cdbb92;font-size:max(15px,2.3vh)} #book .leaf .face{position:absolute;inset:3% 5% 4%;display:flex;flex-direction:column;align-items:center;justify-content:center;transition-duration:2.6s} #book canvas{flex:1;min-height:0;max-width:100%;object-fit:contain;mix-blend-mode:multiply}
#book em{position:relative;font-style:normal;font-size:1.05em;line-height:1.3;transform:rotate(-2deg)} #book em::after{content:'';position:absolute;left:-14%;right:-10%;top:52%;height:.2em;background:#84120cd0;border-radius:60% 20% 70% 30%;transform:rotate(-3deg)}
#book .first{font-size:2.5em;float:left;line-height:.86;margin:.06em .1em 0 0;color:#7c1a10}
`);
const STORY = [
  [['title', 'Lantern Road', 'The last account of Alexander, called the Crusader'], 'He was crowned at eighteen, in a helm too large for his head. The bishops told him to wait for God. He said that God had waited long enough for him.'],
  ['Nine thousand followed him east. By night each soldier carried a lantern, so that nobody would walk in the dark alone. From the hills it looked like a river of small fires. They named it the Lantern Road.', 'He knew their names. He knew their mothers\u2019 names. He had promised every one of them the way home.'],
  ['On the last night, before the last wall, someone put the lanterns out. Blind, his army marched into the spears. The king called to them until his voice was gone. By morning there was nobody left to answer.', 'A king who loses a battle may keep his crown. Alexander kept only his dead. He carried them under the mountain, one by one, and sat down among them. His honour he left on the field.'],
  ['He does not ask who put out the lights. He saw the one who did it. One of his own. A soldier he had called a friend. So that he will never forget that face, he has drawn it here.', ['drawing']]
];
// The face he drew: pen and brown ink, a little green wash, and then, on another night, red.
const HOODED = (() => aside(1187, () => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 760; c.height = 1000; g.lineCap = g.lineJoin = 'round';
  const INK = [30, 16, 8], ink = (a, col = INK) => `rgba(${col},${a})`, curve = (p, n = 40) => { const q = new THREE.CatmullRomCurve3(p.map(([x, y]) => V(x, y, 0)), false, 'centripetal'); return q.getPoints(n).map(v => [v.x, v.y]); }, flip = p => p.map(([x, y]) => [760 - x, y]), blend = (A, B, t) => A.map((a, i) => [a[0] + (B[i][0] - a[0]) * t, a[1] + (B[i][1] - a[1]) * t]);
  const pen = (p, w, a = .9, u0 = 0, u1 = 1, wob = 1.1) => { const n = p.length - 1, i0 = Math.round(u0 * n), i1 = Math.round(u1 * n), ph = rand() * 9; if (i1 - i0 < 2) return; g.strokeStyle = ink(a); for (let i = i0; i < i1; i++) { const t = (i - i0) / (i1 - i0), j = k => [p[k][0] + Math.sin(k * .9 + ph) * wob, p[k][1] + Math.cos(k * .7 + ph * 2) * wob], A = j(i), B = j(i + 1); g.lineWidth = Math.max(.5, w * (.25 + .9 * Math.sin(Math.PI * Math.min(1, t * .92 + .1)))); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); } };
  const shape = p => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); };
  const OL = curve([[380, 52], [312, 84], [240, 176], [207, 300], [210, 425], [186, 552]]), IL = curve([[380, 150], [330, 182], [284, 258], [266, 352], [278, 462], [334, 580]]), OR = flip(OL), IR = flip(IL), CL = curve([[186, 552], [112, 612], [58, 716], [34, 862]]), HL = curve([[34, 862], [120, 902], [250, 930], [380, 936]]), NL = curve([[186, 552], [262, 606], [334, 634], [380, 640]]);
  // first thoughts in faint lines
  g.strokeStyle = ink(.16); g.lineWidth = 1.3; for (const [x, y, rx, ry] of [[380, 330, 148, 196], [377, 326, 158, 205], [384, 340, 96, 170]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, .4, 6.5); g.stroke(); } g.beginPath(); g.moveTo(382, 18); g.lineTo(378, 700); g.moveTo(190, 352); g.lineTo(580, 346); g.stroke();
  // wash
  g.globalCompositeOperation = 'multiply'; const cape = [...CL, ...HL, ...flip(HL).reverse(), ...flip(CL).reverse(), ...[...flip(NL)], ...[...NL].reverse()], hood = [...OL, ...NL, ...flip(NL).reverse(), ...[...OR].reverse()];
  for (let i = 0; i < 5; i++) { g.save(); g.translate(rand() * 10 - 5, rand() * 10 - 5); shape(i % 2 ? hood : cape); const l = g.createLinearGradient(120, 0, 660, 400); l.addColorStop(0, 'rgba(150,158,104,.05)'); l.addColorStop(.5, 'rgba(112,130,80,.13)'); l.addColorStop(1, 'rgba(58,78,46,.27)'); g.fillStyle = l; g.beginPath(); shape(hood); g.fill(); shape(cape); g.clip(); const m = g.createLinearGradient(0, 560, 0, 900); m.addColorStop(0, 'rgba(84,102,58,.24)'); m.addColorStop(.55, 'rgba(98,116,70,.12)'); m.addColorStop(1, 'rgba(110,126,80,0)'); g.fillStyle = m; g.fillRect(0, 540, 760, 420); g.restore(); }
  g.globalCompositeOperation = 'source-over';
  // the dark inside the hood; only the lower face comes out of it
  const mouthOf = [...IL, [352, 612], [380, 628], [408, 612], ...[...IR].reverse()]; g.save(); shape(mouthOf); g.clip(); { const l = g.createLinearGradient(0, 150, 0, 585); [[0, .97], [.3, .95], [.46, .8], [.58, .4], [.7, .16], [.9, .2], [1, .6]].forEach(([k, a]) => l.addColorStop(k, ink(a))); g.fillStyle = l; g.fillRect(200, 100, 360, 500); const r = g.createLinearGradient(370, 0, 500, 0); r.addColorStop(0, ink(0)); r.addColorStop(1, ink(.9)); g.fillStyle = r; g.fillRect(200, 100, 360, 500); const s = g.createLinearGradient(262, 0, 318, 0); s.addColorStop(0, ink(.8)); s.addColorStop(1, ink(0)); g.fillStyle = s; g.fillRect(200, 100, 360, 500); }
  for (const [x, s] of [[334, 1], [426, -1]]) { const r = g.createRadialGradient(x, 352, 4, x, 352, 50); r.addColorStop(0, ink(1)); r.addColorStop(.5, ink(.95)); r.addColorStop(1, ink(0)); g.save(); g.translate(0, 352 * .38); g.scale(1, .62); g.fillStyle = r; g.fillRect(x - 60, 290, 120, 124); g.restore(); void s; }
  for (let i = 0; i < 150; i++) { const x = 275 + rand() * 210, y = 170 + rand() * 260, l = 26 + rand() * 50; pen(curve([[x, y], [x + l * .5, y - l * .24], [x + l, y - l * .62]], 8), 2.2, .35 + rand() * .4); }      // hatching over brow and cheeks
  // light that a pen leaves out: brow, nose, cheekbones, lip
  const paper = (p, w, a) => { g.strokeStyle = `rgba(214,188,136,${a})`; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
  for (let i = 0; i < 9; i++) { paper(curve([[374 + i * .8, 352 + i * 2], [370 - i * .6, 392], [364 - i * .9, 424 - i]], 8), 1.5, .34); paper(curve([[300 + i * 2, 404 + i * 3], [316 + i * 2, 414 + i * 3.4], [340 + i, 420 + i * 4]], 8), 1.4, .3); if (i < 5) paper(curve([[430 + i * 2, 420 + i * 4], [448, 412 + i * 4], [460 - i, 402 + i * 3]], 8), 1.2, .16); if (i < 4) paper([[308 + i * 4, 322 + i * 1.5], [346, 328 + i * 2], [362, 336 + i * 2]], 1.2, .22); }
  paper([[324, 354], [331, 356], [337, 355]], 2.2, .75); paper([[423, 355], [429, 356], [435, 354]], 2, .55);      // two small wet lights: he looks at you
  pen(curve([[384, 340], [392, 390], [402, 424], [388, 438], [366, 436], [356, 426]], 24), 3.6, .95); for (let i = 0; i < 12; i++) pen(curve([[386 + i * 1.6, 372 + i * 5], [398 + i * 1.7, 376 + i * 5], [416 + i, 366 + i * 5]], 8), 1.8, .6);
  pen(curve([[340, 478], [362, 472], [380, 477], [400, 471], [424, 477]], 20), 4.4, 1); pen(curve([[356, 494], [380, 499], [406, 493]], 12), 2, .6);
  for (let i = 0; i < 420; i++) { const a = rand(), lip = i % 4 === 0, x = lip ? 336 + a * 90 : 296 + a * 170, k = (x - 381) / 88, y = lip ? 454 + Math.abs(k) * 16 + rand() * 8 : 470 + rand() * 84 - k * k * 44 + (Math.abs(k) < .42 ? 24 : -14), l = lip ? 13 : 16 + rand() * 20; pen(curve([[x, y], [x + k * l * (lip ? 1 : .35), y + l * .55], [x + k * l * (lip ? 1.5 : .1), y + l]], 6), 1.9, .5 + rand() * .45, 0, 1, .3); }      // beard
  g.restore();
  // hood: strokes that run with the cloth, closer together where it turns away from the light
  for (const [O, I, dark] of [[OL, IL, 0], [OR, IR, 1]]) {
    for (let i = 0; i < 74; i++) { const t = rand(), u = rand() * .8, edge = Math.max(smooth(t, .62, 1), smooth(.2 - t, 0, .2) * .5), a = .16 + edge * .5 + dark * .3; pen(blend(O, I, t), 1.5 + rand() * 1.4, a, u, Math.min(1, u + .16 + rand() * .34)); }
    for (let i = 0; i < (dark ? 120 : 64); i++) { const u = .05 + rand() * .93, k = Math.round(u * 40), from = I[k], to = O[k], l = (dark ? .45 : .2) + rand() * .45, m = [from[0] + (to[0] - from[0]) * l * .5, from[1] + (to[1] - from[1]) * l * .5 - 9], e = [from[0] + (to[0] - from[0]) * l, from[1] + (to[1] - from[1]) * l + 3]; pen(curve([from, m, e], 12), 2, .4 + dark * .22); }
    for (const [t, a, b, w] of [[.34, .1, .62, 3], [.62, .3, .95, 3.4], [.2, .52, 1, 3], [.8, .04, .4, 2.6]]) pen(blend(O, I, t + dark * .06), w, .85, a, b, 1.8); pen(O, 5.4, .95); pen(O, 2.2, .6, .02, .9, 3); pen(I, 6, 1); pen(I, 3, .8, 0, 1, 2.4);
  }
  pen(curve([[380, 52], [383, 84], [378, 118], [381, 150]], 16), 2.6, .8);
  // cape: folds from the collar to a hem that he never finished
  for (const s of [0, 1]) { const f = s ? flip : p => p, C = f(CL), H = f(HL), N = f(NL); pen(C, 5.2, .95, 0, .94); pen(C, 2, .5, .1, .8, 3.5); pen(N, 5, .95); pen(N, 2.4, .6, 0, 1, 3); pen(H, 3.6, .7, .04, .5, 2.5); pen(H, 3, .5, .58, .92, 3);
    for (let i = 0; i < 100; i++) { const u = i / 100, k = Math.min(40, Math.round(u * 40)), a = N[k], b = H[k], deep = Math.max(0, Math.sin(u * 17 + s)) ** 2, bow = [(a[0] + b[0]) / 2 + (s ? 1 : -1) * (1 - u) * 60, (a[1] + b[1]) / 2 - 30 * (1 - u)]; const p = curve([a, bow, b], 26), q = rand() * .3; pen(p, 1.4 + deep * 2.4, .18 + deep * .5 + s * .16, q, Math.min(.98, q + .25 + rand() * .55 * (.4 + deep)), 1.5); }
    for (let i = 0; i < 40 + s * 50; i++) { const k = Math.floor(rand() * 38), a = N[k], x = a[0] + (rand() - .5) * 20, y = a[1] + 6 + rand() * 60, l = 18 + rand() * 30; pen(curve([[x, y], [x + l * .5, y + 6], [x + l, y - 2]], 8), 1.8, .5); } }
  // the clasp
  g.fillStyle = 'rgba(205,176,116,.9)'; g.strokeStyle = ink(.95); g.lineWidth = 4.5; g.save(); g.translate(380, 662); g.rotate(.05); g.fillRect(-20, -22, 40, 44); g.strokeRect(-20, -22, 40, 44); g.lineWidth = 2.4; g.strokeRect(-11, -13, 22, 26); g.beginPath(); g.moveTo(-26, 2); g.lineTo(14, 0); g.stroke(); g.restore();
  // blots, and what is written under it
  for (let i = 0; i < 34; i++) { g.fillStyle = ink(.35 + rand() * .5); g.beginPath(); g.arc(rand() * 760, 40 + rand() * 900, .8 + rand() ** 5 * 8, 0, 7); g.fill(); }
  // red: a broad brush, twice, with all his weight on it; the hairs part and the paint runs
  const slash = (p, w) => { const L = curve(p, 70); for (const [mode, n, a] of [['multiply', 54, .5], ['source-over', 40, .3]]) { g.globalCompositeOperation = mode; for (let h = 0; h < n; h++) { const o = (rand() - .5) * w, ph = rand() * 9, end = 68 - rand() ** 2 * 16 - Math.abs(o / w) * 12; g.strokeStyle = `rgba(${142 + rand() * 26},${12 + rand() * 12},${8 + rand() * 8},${a * (.6 + rand() * .6)})`; g.lineWidth = 1 + rand() * 3; let on = false; g.beginPath();
    for (let i = Math.floor(rand() * 3); i < end; i++) { const dry = Math.sin(i * .23 + ph) + Math.sin(i * .61 + ph * 3) * .5 > 1.75 - i / 52; if (dry) { on = false; continue; } const A = L[i], B = L[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], q = Math.hypot(dx, dy), k = o * (1 - .35 * i / 70) + Math.sin(i * .2 + ph) * .8, X = A[0] - dy / q * k, Y = A[1] + dx / q * k; on ? g.lineTo(X, Y) : g.moveTo(X, Y); on = true; } g.stroke(); } } g.globalCompositeOperation = 'multiply'; };
  slash([[96, 172], [300, 372], [452, 520], [676, 792]], 36); slash([[672, 160], [494, 346], [330, 502], [82, 770]], 32);
  for (const [x, y, l, w] of [[176, 256, 120, 5], [438, 512, 190, 6], [604, 722, 90, 4.5], [322, 512, 150, 5], [566, 274, 84, 4], [146, 706, 96, 4.5]]) { g.fillStyle = 'rgba(134,14,10,.72)'; g.beginPath(); g.moveTo(x - w * .5, y); g.lineTo(x - w * .28, y + l); g.arc(x, y + l, w * .62, Math.PI, 0, true); g.lineTo(x + w * .5, y); g.fill(); }
  for (let i = 0; i < 46; i++) { g.fillStyle = 'rgba(132,14,10,.66)'; const a = rand() * TURN, d = 60 + rand() * 330; g.beginPath(); g.arc(385 + Math.cos(a) * d, 390 + Math.sin(a) * d, .8 + rand() ** 3 * 5.5, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over'; return c;
}))();
let turning = 0, page = -1, bookBox = null, inkAt = 0, inkSpans = [], closing = 0;
function fillPage(i) {
  const leaves = bookBox.querySelectorAll('.leaves > .leaf'); inkSpans = []; inkAt = -.35;
  STORY[i].forEach((part, side) => {
    const leaf = leaves[side]; leaf.replaceChildren();
    if (part[0] === 'title') { const h = el('h2', '', '', leaf); inkSpans.push(el('span', '', part[1], h)); const p = el('p', '', '', leaf); inkSpans.push(el('span', '', part[2], p)); }
    else if (part[0] === 'drawing') { const d = el('span', '', '', leaf); d.className = 'face'; d.append(HOODED, el('em', '', 'My friend')); inkSpans.push(d); }
    else { const p = el('p', '', '', leaf); part.split(' ').forEach((w, k) => { if (!k && !side) { inkSpans.push(el('span', 'first', w[0], p)); w = w.slice(1); } inkSpans.push(el('span', '', w + ' ', p)); }); }
  });
}
function openBook() {
  if (game.stage !== 'wake' || bookBox) return; setStage('book'); emit('pageTurn');
  bookBox = el('div', '', '', document.body); bookBox.id = 'book'; const l = el('div', 'leaves', '', bookBox); el('div', 'leaf', '', l); el('div', 'leaf', '', l); { const t = el('div', 'turn', '', l); el('div', 'leaf', '', t); el('div', 'leaf', '', t); } el('div', 'more', '', bookBox);
  page = 0; closing = turning = 0; fillPage(0); void bookBox.offsetWidth; bookBox.classList.add('on'); bookBox.onclick = turnPage;
  if (net.guest) bookBox.querySelector('.more').textContent = 'Your friend is reading aloud.';
}
function turnPage(e, forced) {
  if (!bookBox || closing || net.guest && !forced) return;
  if (turning) { landLeaf(); if (!forced) return; }      // pressed while it turns: the leaf falls at once
  if (!forced && inkAt < inkSpans.length) { inkSpans.forEach(q => q.classList.add('ink')); inkAt = 1e4; return; }      // the first press shows the whole page
  if (page === STORY.length - 1) return;               // the last page: it shuts by itself
  page++; emit('pageTurn', page); turning = .88;
  // The old words go over with the leaf; under it lies empty paper, and nothing is written there before it has landed.
  const t = bookBox.querySelector('.turn'), right = bookBox.querySelectorAll('.leaves > .leaf')[1], front = t.lastElementChild; front.replaceChildren(...right.childNodes); front.querySelectorAll('span').forEach(q => q.classList.add('ink')); right.replaceChildren(); t.classList.add('go');
}
function landLeaf() { turning = 0; fillPage(page); const t = bookBox.querySelector('.turn'); t.classList.remove('go'); t.lastElementChild.replaceChildren(); }
function shutBook() {
  if (!bookBox) return; const b = bookBox; bookBox = null; b.classList.add('shut'); emit('bookShut'); autosave({ met: true });
  if (typeof shake === 'function') shake(.5); setTimeout(() => b.remove(), 260);
  after(1.1, () => { setStage('gate'); emit('openGate'); });
}
everyFrame(61, dt => {
  if (bookBox && turning) { if ((turning -= dt) <= 0) landLeaf(); }
  else if (bookBox) {
    const was = Math.floor(inkAt); inkAt += dt * (page === 0 ? 7 : 11); for (let i = Math.max(0, was); i < Math.min(inkSpans.length, inkAt); i++) inkSpans[i].classList.add('ink');
    const all = inkAt >= inkSpans.length, last = page === STORY.length - 1;
    if (!net.guest) bookBox.querySelector('.more').textContent = last ? '' : all ? 'E: turn the page' : '';
    if (last && all && (closing += dt) > 4.6) shutBook();
  }
  if (typeof bookProp !== 'undefined') bookProp.open += ((game.stage === 'book' && bookBox ? 1 : 0) - bookProp.open) * Math.min(1, dt * (bookBox ? 3 : 30));
  const p = me(), b = typeof PLACE !== 'undefined' && PLACE.book;
  if (p && b && game.stage === 'wake' && !game.menu && Math.hypot(p.x - b.x, p.z - b.z) < 2.6) prompt('E', 'Read the book', () => net.guest ? net.send(['do', 'book']) : openBook()); else if (promptEl.dataset.t === 'Read the book') prompt();
  if (game.stage === 'gate' && gateOpen.k > .97) setStage('hall');
  if (game.stage === 'hall' && !net.guest && game.fresh !== false && (hallFor += dt) > 1.5 && players.some(q => q.z < PLACE.gate.z - 7)) { game.fresh = false; beginEntrance(game.tries > 0); }
});
addEventListener('keydown', e => { if (e.repeat || game.menu) return; if (e.code === 'KeyE' || bookBox && ['Space', 'Enter', 'ArrowRight'].includes(e.code)) { if (bookBox) turnPage(); else promptDo?.(); } });

// ----- Losing a heart, losing them all, winning -----
let hallFor = 0;
function startTry() {                                   // at the gate, which stands open; he is already waiting
  clearLater(); greatOff(); resetFight(); gateOpen.now(true); players.forEach(p => putPlayer(p, PLACE.retry.x + (seatOf(p) - (players.length - 1) / 2) * 1.3, PLACE.retry.z, PLACE.retry.heading));
  game.fresh = true; setStage('hall'); darken(0, 1.6); showHearts();
}
on('stage', s => {
  if (s === 'hall') hallFor = 0;                       // a friend's last place may still be on its way here
  if (s === 'down') {
    game.hearts = Math.max(0, game.hearts - 1); game.tries++; autosave({ hearts: game.hearts, tries: game.tries, learnt: { ...learnt }, done: game.hearts ? null : 'lost' });
    after(1.2, showHearts); after(4.6, () => darken(1)); if (!net.guest) after(6.2, () => game.hearts ? startTry() : setStage('lost'));
  }
  if (s === 'lost') { darken(1, .2); after(.8, () => { sayLine('lost'); }); after(5.2, () => great('YOU LOST', 'He lets you live. That is not mercy.')); after(11, () => showEnd(false)); }
  if (s === 'won') { game.won = true; autosave({ won: true, done: 'won', learnt: { ...learnt } }); after(2, () => great('THE TRUTH REMEMBERED', 'Alexander lives, and so does what he knows now.', true)); after(9.5, () => { darken(1, 2.5); }); after(12.5, () => { if (!net.guest) beginTown(); }); }
  if (s === 'title') { darken(0); greatOff(); }
});
