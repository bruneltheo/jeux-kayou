/* La manette affichée sur le téléphone. Va avec telephone-hote.js, côté ordinateur.
 *   creerManetteTactile(document.body, { room: (dire) => liaisonTelephone(code, dire) });   // voir telephone-liaison.js
 * Stick : le pouce gauche se pose où il veut. À droite, le bouton le plus proche du pouce répond.
 * Quatre modèles (MODELES), au choix de chaque joueur, et des boutons à échanger : gardés dans localStorage « kayou.manette ».
 * L'ordinateur n'en sait rien : il reçoit toujours les numéros d'une manette standard. */
function creerManetteTactile(racine, options = {}) {
  const FORMES = { rond: '<circle cx="12" cy="12" r="8"/>', triangle: '<path d="M12 3l10 17H2z"/>', carre: '<path d="M4 4h16v16H4z"/>', etoile: '<path d="M12 1.5l3.1 7 7.6.7-5.7 5 1.7 7.4L12 17.7l-6.7 3.9L7 14.2l-5.7-5 7.6-.7z"/>', losange: '<path d="M12 1.5L21 12l-9 10.5L3 12z"/>', croix: '<path d="M8.5 3h7v5.5H21v7h-5.5V21h-7v-5.5H3v-7h5.5z"/>', lune: '<path d="M15.5 2.5a10 10 0 1 0 6 13.5A8.5 8.5 0 0 1 15.5 2.5z"/>', goutte: '<path d="M12 1.5c5 6.5 7 9.5 7 13a7 7 0 0 1-14 0c0-3.5 2-6.5 7-13z"/>' };
  const BOUTONS = [[0, 'bas'], [1, 'droite'], [2, 'gauche'], [3, 'haut'], [4, 'l1'], [6, 'l2'], [5, 'r1'], [7, 'r2'], [10, 'l3'], [11, 'r3'], [9, 'pause']]; // [numéro dans une manette standard, place]
  const TOUS = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11], signe = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
  // peu : les boutons montrés dans les jeux à trois boutons. Les autres jeux (mode complet) les montrent tous.
  const LETTRES = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 9: 'Pause', 10: 'L3', 11: 'R3' };
  const MODELES = {
    kayou: { nom: 'Kayou', peu: [0, 1, 5], noms: LETTRES },
    switch: { nom: 'Type Switch', peu: [0, 1, 2, 3, 5], losange: 1, noms: { ...LETTRES, 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR' } },
    ps4: { nom: 'Type PS4', peu: [0, 1, 2, 3, 4, 5, 6, 7], losange: 1, noms: { ...LETTRES, 0: signe('<path d="M4 4l16 16M20 4L4 20"/>'), 1: signe('<circle cx="12" cy="12" r="9"/>'), 2: signe('<path d="M4 4h16v16H4z"/>'), 3: signe('<path d="M12 3l10 17H2z"/>') } },
    grand: { nom: 'Grands boutons', peu: [0, 1, 5], noms: LETTRES }, // en mode complet, il laisse la place au modèle Kayou
  };
  const DESSINS = {
    kayou: '<circle cx="28" cy="36" r="13"/><circle class="j" cx="80" cy="40" r="12"/><circle cx="104" cy="28" r="10"/><rect x="82" y="5" width="32" height="9" rx="4"/>',
    switch: '<path class="g" d="M58 2H16A14 14 0 0 0 2 16v28a14 14 0 0 0 14 14h42z"/><path class="d" d="M62 2h42a14 14 0 0 1 14 14v28a14 14 0 0 1-14 14H62z"/><circle cx="28" cy="32" r="13"/><circle cx="90" cy="18" r="6"/><circle cx="90" cy="46" r="6"/><circle cx="76" cy="32" r="6"/><circle cx="104" cy="32" r="6"/>',
    ps4: '<rect class="n" x="2" y="2" width="116" height="56" rx="14"/><circle cx="28" cy="38" r="12"/><circle cx="68" cy="42" r="10"/><circle cx="97" cy="16" r="5"/><circle cx="97" cy="40" r="5"/><circle cx="85" cy="28" r="5"/><circle cx="109" cy="28" r="5"/>',
    grand: '<circle cx="28" cy="34" r="13"/><rect x="60" y="4" width="56" height="15" rx="5"/><rect class="j" x="60" y="23" width="32" height="33" rx="5"/><rect x="96" y="23" width="20" height="33" rx="5"/>',
  };
  const style = document.createElement('style');
  style.textContent = `
  .mt{--c:#c4552b;position:fixed;inset:0;overflow:hidden;background:#d8b06a;color:#2a1710;font:800 16px/1.2 Texte,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
  .mt *{box-sizing:border-box;touch-action:none}
  .mt header{position:absolute;left:50%;top:8px;translate:-50% 0;width:34%;text-align:center;pointer-events:none}
  .mt .qui{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:5px 12px;border-radius:99px;border:3px solid #2a1710;background:var(--c);color:#2a1710;font-size:18px}
  .mt .qui:empty{display:none}.mt .qui svg{width:20px;height:20px;flex:none;fill:#fff3d6;stroke:#2a1710;stroke-width:2.5}
  .mt .touche svg{width:.9em;height:.9em;vertical-align:-.08em;fill:none;stroke:currentColor;stroke-width:4}.mt .mot{margin-top:6px;font-size:15px;text-wrap:balance}.mt .delai{margin-top:2px;font-size:13px}
  .mt .outils{position:absolute;left:50%;bottom:10px;translate:-50% 0;display:flex;gap:8px;white-space:nowrap}.mt button{min-height:44px;padding:0 14px;border:3px solid #2a1710;border-radius:14px;background:#fff3d6;color:inherit;font:inherit;font-size:14px}
  .mt .aire{position:absolute;left:0;top:0;bottom:0;width:50%}
  .mt .base,.mt .pouce{position:absolute;border-radius:50%;translate:-50% -50%;pointer-events:none}
  .mt .base{left:20%;top:62%;width:132px;height:132px;border:4px solid #2a1710;background:rgba(42,23,16,.16)}
  .mt .pouce{left:20%;top:62%;width:64px;height:64px;border:4px solid #2a1710;background:var(--c);box-shadow:0 5px 0 #2a1710}
  .mt .b{position:absolute;display:grid;place-content:center;text-align:center;border:4px solid #2a1710;background:#fff3d6;box-shadow:0 6px 0 #2a1710;pointer-events:none}
  .mt .b b{font:400 24px/1 Titre,Impact,sans-serif}.mt .b small{display:block;font-size:13px;line-height:1.1;padding:0 4px;margin-top:3px;max-width:96px;text-wrap:balance}.mt .b small:empty{display:none}
  .mt .b.on{background:var(--c);box-shadow:none;margin-top:6px}
  .mt .bas,.mt .droite,.mt .gauche,.mt .haut{--t:clamp(62px,21vh,84px);width:var(--t);height:var(--t);border-radius:50%;translate:-50% -50%;left:76%;top:62%}
  .mt.complet .b small{font-size:12px;margin-top:2px;padding:0 1px}.mt.complet .b b{font-size:20px}.mt.complet .bas{top:calc(62% + var(--t)*.98)}.mt.complet .haut{top:calc(62% - var(--t)*.98)}.mt{--lx:76%}.mt.complet .gauche{left:calc(var(--lx) - var(--t)*.98)}.mt.complet .droite{left:calc(var(--lx) + var(--t)*.98)}
  .mt.simple .bas{--t:clamp(96px,34vh,124px);left:70%;top:68%;background:#ffc93c}.mt.simple .droite{--t:clamp(84px,30vh,108px);left:88%;top:50%}.mt.simple .bas.on{background:var(--c)}
  .mt .l1,.mt .l2,.mt .r1,.mt .r2{top:10px;height:clamp(46px,16vh,62px);width:15%;border-radius:16px}.mt .l1{left:17%}.mt .l2{left:1%}.mt .r1{right:17%}.mt .r2{right:1%}
  .mt.simple .r1{right:2%;width:30%}
  .mt .l3,.mt .r3{bottom:12px;width:80px;height:48px;border-radius:14px}.mt .l3{left:12px}.mt .r3{right:12px}.mt .l3 b,.mt .r3 b{font-size:18px}
  .mt .pause{left:50%;translate:-50% 0;top:44%;width:92px;height:46px;border-radius:14px}.mt .pause b{font:inherit;font-size:16px}
  .mt .b[hidden],.mt button[hidden],.mt [hidden].base,.mt [hidden].pouce{display:none}.mt .b b svg{display:block;width:26px;height:26px;margin:0 auto;fill:none;stroke:currentColor;stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round}
  .mt .base2{left:60%;top:76%;width:104px;height:104px}.mt .pouce2{left:60%;top:76%;width:54px;height:54px}
  .mt.m-switch{background:linear-gradient(90deg,#3bb3d4 50%,#ef6a4c 50%)}.mt.m-switch.peu .r1{right:2%;width:30%}
  .mt.m-ps4{background:#2f3b4a;color:#fff3d6}.mt.m-ps4 .b,.mt.m-ps4 button{color:#2a1710}.mt.m-ps4 .outils{left:31%}.mt.m-ps4 .base{background:rgba(255,243,214,.16)}
  .mt.m-ps4 .bas,.mt.m-ps4 .droite,.mt.m-ps4 .gauche,.mt.m-ps4 .haut{--x:82%;--y:52%;left:var(--x);top:var(--y)}.mt.m-ps4 .bas{top:calc(var(--y) + var(--t)*.98)}.mt.m-ps4 .haut{top:calc(var(--y) - var(--t)*.98)}.mt.m-ps4 .gauche{left:calc(var(--x) - var(--t)*.98)}.mt.m-ps4 .droite{left:calc(var(--x) + var(--t)*.98)}
  .mt.m-ps4 .bas b{color:#2563b8}.mt.m-ps4 .droite b{color:#c2321f}.mt.m-ps4 .gauche b{color:#a23a86}.mt.m-ps4 .haut b{color:#1d7d4f}.mt.m-ps4 .on b{color:#2a1710}
  .mt.m-grand .b:not(.pause){translate:none;border-radius:22px}.mt.m-grand .bas,.mt.m-grand .droite{width:auto;height:auto}.mt.m-grand .b:not(.pause) b{font-size:34px}.mt.m-grand .b:not(.pause) small{font-size:16px;max-width:none}
  .mt.m-grand .r1{left:51%;right:10px;top:10px;height:27%;width:auto}.mt.m-grand .bas{left:51%;right:22%;top:calc(27% + 26px);bottom:16px}.mt.m-grand .droite{left:calc(78% + 10px);right:10px;top:calc(27% + 26px);bottom:16px}
  .mt.m-grand header{left:25%;width:44%}.mt.m-grand .outils{left:25%}.mt.m-grand .pause{left:43%;top:44%;width:84px}
  .mt.echange .b{opacity:.45}.mt.echange .b.libre{opacity:1}.mt .b.pris{outline:6px solid #fff3d6;outline-offset:3px;background:var(--c)}.mt.echange .base,.mt.echange .pouce,.mt.echange .delai,.mt.echange .qui{display:none}
  @media (orientation:portrait){.mt{--lx:72%}.mt header{top:16px;width:92%}.mt .pause{top:128px}.mt .l1,.mt .l2,.mt .r1,.mt .r2{top:200px;width:22%}.mt .l1{left:26%}.mt .r1{right:26%}.mt.simple .r1{width:46%}.mt .plein{bottom:14px}
    .mt .bas,.mt .droite,.mt .gauche,.mt .haut{--t:min(18.4vw,78px);left:72%}.mt.simple .bas{--t:min(27vw,120px);left:68%;top:70%}.mt.simple .droite{--t:min(24vw,104px);left:84%;top:55%}.mt .base,.mt .pouce{left:24%}
    .mt .l3{bottom:72px}.mt .r3{bottom:72px}}
  .mt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden;background:#d8b06a}.mt.ecran iframe{visibility:visible}
  @media (orientation:portrait){.mt.m-ps4 .bas,.mt.m-ps4 .droite,.mt.m-ps4 .gauche,.mt.m-ps4 .haut{--x:72%;--y:51%}.mt.m-ps4 .outils{left:50%}.mt .base2,.mt .pouce2{left:72%;top:76%}.mt.m-switch.peu .r1{right:2%;width:46%}
    .mt.m-grand header{left:50%;width:92%}.mt.m-grand .outils{left:50%;bottom:14px}.mt.m-grand .pause{left:50%;top:128px}.mt.m-grand .base,.mt.m-grand .pouce{left:50%;top:37%}
    .mt.m-grand .r1{left:12px;right:12px;top:51%;height:11%;width:auto}.mt.m-grand .bas{left:12px;right:42%;top:calc(62% + 18px);bottom:76px}.mt.m-grand .droite{left:calc(58% + 12px);right:12px;top:calc(62% + 18px);bottom:76px}}
  .mt .regle{position:absolute;inset:0;overflow:auto;display:grid;align-content:center;justify-items:center;gap:12px;padding:12px;background:#d8b06a;color:#2a1710;text-align:center}.mt .regle h2{margin:0;font:400 26px/1 Titre,Impact,sans-serif}.mt .regle p{margin:0;font-size:15px;max-width:52ch}
  .mt .cartes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;width:min(100%,720px)}.mt .cartes button{padding:10px 6px;font-size:15px}.mt .cartes svg{display:block;width:100%;max-width:130px;margin:0 auto 6px;fill:#fff3d6;stroke:#2a1710;stroke-width:3}.mt .cartes .j{fill:#ffc93c}.mt .cartes .g{fill:#3bb3d4}.mt .cartes .d{fill:#ef6a4c}.mt .cartes .n{fill:#2f3b4a}
  .mt button[aria-pressed=true]{background:#ffc93c;box-shadow:0 0 0 3px #2a1710}.mt .rang{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center}
  @media (orientation:portrait){.mt .cartes{grid-template-columns:repeat(2,minmax(0,1fr))}.mt .rang button{min-height:50px}}
  .mt .regle[hidden]{display:none}
  .mt .seul{position:absolute;inset:0;display:grid;place-content:center;gap:12px;justify-items:center;padding:24px;text-align:center;background:#d8b06a;font-size:18px}.mt .seul[hidden]{display:none}
  .mt .seul b{font:400 38px/1.05 Titre,Impact,sans-serif}.mt .seul p{margin:0;max-width:34ch}`;
  document.head.append(style);
  const m = document.createElement('div'); m.className = 'mt simple peu m-kayou';
  m.innerHTML = `<div class="aire"></div><div class="base"></div><div class="pouce"></div><div class="base base2" hidden></div><div class="pouce pouce2" hidden></div>${BOUTONS.map(([i, c]) => `<div class="b ${c}" data-i="${i}"><b></b><small></small></div>`).join('')}<header><div class="qui"></div><div class="mot"></div><div class="delai"></div></header><div class="outils"><button type="button" class="plein" hidden>Plein écran</button><button type="button" class="regler">Manette</button><button type="button" class="fini" hidden>Terminé</button></div><div class="regle" hidden></div><div class="seul"><b>Manette Kayou</b><p>Connexion…</p></div>`;
  racine.append(m);
  const $ = (s) => m.querySelector(s), aire = $('.aire'), base = $('.base'), pouce = $('.pouce'), RAYON = 56;
  const touches = [...m.querySelectorAll('.b')].map((e) => ({ e, i: +e.dataset.i, face: /\b(bas|droite|gauche|haut)\b/.test(e.className) }));

  /* Le choix du joueur. L'échange de boutons est gardé par modèle, et à part pour les jeux qui les montrent tous. */
  let choix = {}; try { choix = JSON.parse(localStorage.getItem('kayou.manette')) || {}; } catch { /* d'origine */ }
  if (typeof choix !== 'object' || !MODELES[choix.modele]) choix = { modele: 'kayou' }; if (!choix.boutons || typeof choix.boutons !== 'object') choix.boutons = {};
  const garderChoix = () => { try { localStorage.setItem('kayou.manette', JSON.stringify(choix)); } catch { /* le temps de la page */ } };
  let complet = false, echange = null; // echange : { pris } pendant l'échange de boutons
  const montres = () => (complet ? TOUS : MODELES[choix.modele].peu), cleChoix = () => `${choix.modele}:${complet ? 'tous' : 'peu'}`;
  const envoi = (i) => { const l = montres(), c = choix.boutons[cleChoix()]; return Array.isArray(c) && c.length === l.length && l.every((k) => c.includes(k)) && l.includes(i) ? c[l.indexOf(i)] : i; }; // place du bouton -> numéro envoyé

  const recents = Array(12).fill(-1e9), etat = { x: 0, y: 0, b: 0, f: 0, c: Array(12).fill(0) }, doigts = new Map(); // doigt -> 'stick' ou bouton
  let room = null, hote = null, origine = null, sale = true, envois = 0, q = 0, delai = null;
  let cle = ''; try { cle = localStorage.getItem('kayou.telephone') || ''; if (!cle) localStorage.setItem('kayou.telephone', cle = Math.random().toString(36).slice(2, 12)); } catch { cle = Math.random().toString(36).slice(2, 12); }
  function appliquer() {
    let b = etat.f; for (const v of doigts.values()) if (v?.e) b |= 1 << envoi(v.i);
    for (let i = 0; i < 12; i++) if ((b >> i) & 1 && !((etat.b >> i) & 1)) { etat.c[i] += 1; recents[i] = performance.now(); try { navigator.vibrate?.(8); } catch { /* sans */ } }
    for (const t of touches) t.e.classList.toggle('on', !!((b >> envoi(t.i)) & 1));
    if (b !== etat.b) { etat.b = b; sale = true; }
    envoyer();
  }
  function proche(x, y, marge, faces) {
    let mieux = null, note = Infinity;
    for (const t of touches) { if (faces && !t.face) continue; const r = t.e.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < note) { note = d; mieux = t; } }
    return note <= marge ? mieux : null;
  }
  const poser = (e, x, y) => { e.style.left = `${x}px`; e.style.top = `${y}px`; };
  const base2 = $('.base2'), pouce2 = $('.pouce2'), libres = () => ![...doigts.values()].some((v) => v === 'stick' || v === 'stick2');
  let main = [base, pouce]; // le stick tenu. Avec deux sticks, les deux dirigent : aucun jeu n'en demande deux pour l'instant
  function prendreStick(id, lequel, x, y) { doigts.set(id, lequel); main = lequel === 'stick2' ? [base2, pouce2] : [base, pouce]; origine = { x, y }; stick(x, y); }
  function stick(x, y) {
    let dx = x - origine.x, dy = y - origine.y; const d = Math.hypot(dx, dy);
    if (d > RAYON) { const k = (d - RAYON) / d; origine.x += dx * k; origine.y += dy * k; dx = x - origine.x; dy = y - origine.y; } // le centre suit le pouce : demi-tour immédiat
    poser(main[0], origine.x, origine.y); poser(main[1], origine.x + dx, origine.y + dy);
    const a = Math.round(dx / RAYON * 50) / 50, b = Math.round(dy / RAYON * 50) / 50; if (a !== etat.x || b !== etat.y) { etat.x = a; etat.y = b; sale = true; }
  }
  function lacherStick() { origine = null; for (const e of [base, pouce, base2, pouce2]) { e.style.left = ''; e.style.top = ''; } if (etat.x || etat.y) { etat.x = etat.y = 0; sale = true; } }
  m.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; if (!regle.hidden) return; e.preventDefault(); const x = e.clientX, y = e.clientY, t = proche(x, y, 14);
    if (echange) { echanger(t); return; }
    if (t) doigts.set(e.pointerId, t);
    else if (x < innerWidth / 2 || m.classList.contains('m-grand')) { if (libres()) prendreStick(e.pointerId, 'stick', x, y); }
    else if (!base2.hidden && surStick2(x, y)) { if (libres()) prendreStick(e.pointerId, 'stick2', x, y); }
    else doigts.set(e.pointerId, proche(x, y, 70, true));
    try { m.setPointerCapture(e.pointerId); } catch { /* déjà relâché */ }
    appliquer();
  });
  m.addEventListener('pointermove', (e) => {
    if (!doigts.has(e.pointerId)) return; const v = doigts.get(e.pointerId);
    if (v === 'stick' || v === 'stick2') { stick(e.clientX, e.clientY); envoyer(); } else if (!v || v.face) { doigts.set(e.pointerId, proche(e.clientX, e.clientY, 70, true)); appliquer(); }
  });
  const fin = (e) => { if (!doigts.has(e.pointerId)) return; if (/^stick/.test(doigts.get(e.pointerId))) lacherStick(); doigts.delete(e.pointerId); appliquer(); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(t, fin);
  for (const t of ['contextmenu', 'touchstart', 'touchmove', 'gesturestart', 'dblclick']) m.addEventListener(t, (e) => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });

  const surStick2 = (x, y) => { const r = base2.getBoundingClientRect(); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width * 0.75; };

  /* Choix du modèle, puis échange : toucher deux boutons les échange, donc aucune action ne se perd. Pause ne bouge pas. */
  const regle = $('.regle'), motDe = (noms, i) => noms[i] || (complet ? '' : noms[{ 2: 0, 3: 1, 4: 5, 6: 5, 7: 5 }[i]]) || '';
  function habiller() {
    const d = hote?.presence || {}, en = (echange || !regle.hidden) && d.regle ? d.regle : d, vu = en.mode === 'complet', M = MODELES[choix.modele]; complet = vu; // on règle les boutons du jeu en cours, même en pause
    const l = montres(), nom = vu && choix.modele === 'grand' ? 'kayou' : choix.modele;
    for (const k of Object.keys(MODELES)) m.classList.toggle(`m-${k}`, k === nom); m.classList.toggle('peu', !vu); m.classList.toggle('complet', vu || !!M.losange); m.classList.toggle('simple', !vu && !M.losange); m.classList.toggle('echange', !!echange);
    for (const e of [base2, pouce2]) e.hidden = nom !== 'ps4' || !!echange;
    const noms = en.noms || {};
    for (const t of touches) {
      t.e.hidden = t.i !== 9 && !l.includes(t.i); t.e.classList.toggle('libre', t.i !== 9); t.e.classList.toggle('pris', !!echange && echange.pris === t);
      const b = t.e.querySelector('b'), s = t.e.querySelector('small'), n = t.i === 5 && !vu && nom === 'kayou' ? 'Gâchette' : M.noms[t.i], v = String(motDe(noms, envoi(t.i))).slice(0, 26); if (t.n !== n) b.innerHTML = t.n = n; if (s.textContent !== v) s.textContent = v;
    }
  }
  function toutLacher() { doigts.clear(); lacherStick(); lacherCadre(); }
  function echanger(t) {
    if (!t || t.i === 9) return; if (!echange.pris) echange.pris = t;
    else { const a = echange.pris; echange.pris = null; if (a !== t) { const l = montres(), c = l.map(envoi), i = l.indexOf(a.i), j = l.indexOf(t.i); [c[i], c[j]] = [c[j], c[i]]; choix.boutons[cleChoix()] = c; garderChoix(); } }
    habiller();
  }
  function ouvrirRegle() {
    toutLacher(); echange = null; regle.hidden = false; habiller(); const bouton = (f, t, p) => `<button type="button" data-f="${f}"${p === undefined ? '' : ` aria-pressed="${p}"`}>${t}</button>`;
    regle.innerHTML = `<h2>Ta manette</h2><div class="cartes">${Object.entries(MODELES).map(([k, v]) => bouton(`modele:${k}`, `<svg viewBox="0 0 120 60">${DESSINS[k]}</svg>${v.nom}`, k === choix.modele)).join('')}</div>
      <div class="rang">${bouton('echanger', 'Changer les boutons')}${choix.boutons[cleChoix()] ? bouton('origine', 'Boutons d’origine') : ''}</div>
      <div class="rang"><p>Quand un jeu a son propre écran :</p>${bouton('vue:oui', 'Écran du jeu', !choix.sansVue)}${bouton('vue:non', 'Ma manette', !!choix.sansVue)}</div>
      <div class="rang">${bouton('fermer', 'Terminé')}</div>`;
  }
  regle.addEventListener('click', (e) => {
    const f = e.target.closest('button')?.dataset.f; if (!f) return; const [quoi, v] = f.split(':');
    if (quoi === 'fermer') { regle.hidden = true; suivre(); return; }
    if (quoi === 'echanger') { regle.hidden = true; echange = { pris: null }; $('.plein').hidden = $('.regler').hidden = true; $('.fini').hidden = false; $('.mot').textContent = 'Touche deux boutons pour les échanger'; habiller(); return; }
    if (quoi === 'modele') choix.modele = v; else if (quoi === 'vue') choix.sansVue = v === 'non'; else if (quoi === 'origine') delete choix.boutons[cleChoix()];
    garderChoix(); ouvrirRegle();
  });
  $('.regler').onclick = ouvrirRegle;
  $('.fini').onclick = () => { echange = null; $('.regler').hidden = false; $('.fini').hidden = true; $('.plein').hidden = !document.documentElement.requestFullscreen || !!document.fullscreenElement; suivre(); };

  /* Un jeu peut afficher sa propre page à la place de la manette (kayou:ecran). Elle rend les boutons par kayou:manette. */
  let cadre = null; // { page, f, pret }
  function lacherCadre() { etat.f = 0; if (etat.x || etat.y) { etat.x = etat.y = 0; sale = true; } appliquer(); }
  function montrerCadre(page, vu) {
    if (page && !/^[\w-]+\.html(\?v=\w+)?$/.test(page)) page = '';
    if ((cadre?.page || '') !== page) {
      if (cadre) { cadre.f.remove(); cadre = null; lacherCadre(); envoyer(true); }
      if (page) { const f = document.createElement('iframe'); f.allow = 'fullscreen; autoplay; screen-wake-lock'; f.title = 'Vue du jeu'; f.src = `jeux/${page}`; cadre = { page, f, pret: 0 }; $('.seul').before(f); }
    }
    const oui = !!(cadre?.pret && vu); if (oui === m.classList.contains('ecran')) return;
    m.classList.toggle('ecran', oui); doigts.clear(); lacherStick(); lacherCadre(); cadre?.f.contentWindow?.postMessage({ type: 'kayou:vu', vu: oui }, '*');
  }
  addEventListener('message', (e) => {
    if (!cadre || e.source !== cadre.f.contentWindow || typeof e.data?.type !== 'string') return; const d = e.data;
    if (d.type === 'kayou:ecranPret') { cadre.pret = Date.now(); envoyer(true); suivre(); }
    else if (d.type === 'kayou:versJeu') room?.vers?.('hote', d.m);
    else if (d.type === 'kayou:manette' && m.classList.contains('ecran') && document.visibilityState !== 'hidden') {
      const v = (n) => (Number.isFinite(n) ? Math.round(Math.max(-1, Math.min(1, n)) * 50) / 50 : 0), x = v(d.x), y = v(d.y); if (x !== etat.x || y !== etat.y) { etat.x = x; etat.y = y; sale = true; }
      etat.f = (Array.isArray(d.b) ? d.b : []).reduce((a, i) => (Number.isInteger(i) && i >= 0 && i < 12 ? a | (1 << i) : a), 0); appliquer();
    }
  });

  function envoyer(force) {
    if (!room || !(sale || force)) return; sale = false;
    room.presence({ role: document.visibilityState === 'hidden' ? 'cache' : 'manette', x: etat.x, y: etat.y, b: etat.b, r: recents.reduce((v, t, i) => v | (performance.now() - t < 900 ? 1 << i : 0), 0), c: [...etat.c], k: cle, e: cadre?.pret || 0, n: ++envois, q, d: delai }).catch(() => { sale = true; });
  }
  // Tant qu'un doigt est posé, l'état est répété : l'ordinateur relâche tout s'il n'entend plus rien.
  setInterval(() => { if (etat.b || etat.x || etat.y) envoyer(true); }, 200);
  setInterval(() => { q = Math.round(performance.now()); envoyer(true); }, 1000); // sert à mesurer le délai
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { doigts.clear(); lacherStick(); lacherCadre(); } envoyer(true); veille(); });
  addEventListener('pagehide', () => { doigts.clear(); lacherStick(); appliquer(); });

  let garde = null; async function veille() { try { if (document.visibilityState === 'visible') garde = await navigator.wakeLock?.request('screen'); } catch { garde = null; } }
  veille();
  const plein = $('.plein'); plein.hidden = !document.documentElement.requestFullscreen;
  plein.onclick = async () => { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}); } catch { /* refusé */ } };
  document.addEventListener('fullscreenchange', () => { plein.hidden = !!document.fullscreenElement; });

  const seul = $('.seul'), dire = (t) => { $('.seul p').textContent = t; };
  let temps = [], dernierEcho = 0;
  function suivre() {
    const l = room.peers().filter((p) => !p.sameTab && p.presence.role === 'jeux').sort((a, b) => (b.presence.debut || 0) - (a.presence.debut || 0));
    hote = l[0] || null; seul.hidden = !!hote; if (!hote) { return; }
    const moi = room.peers().find((p) => p.sameTab)?.peer, d = hote.presence, place = d.places?.[moi];
    if (choix.sansVue && !place?.oblige) montrerCadre('', false); else montrerCadre(String(place?.ecran || (cadre && d.ecran === cadre.page ? d.ecran : '')), !!place?.vu); // une coupure cache la vue du jeu sans la recharger
    const avant = complet; habiller(); if (avant !== complet && doigts.size) { doigts.clear(); lacherStick(); appliquer(); } // les places ont changé sous les doigts
    const couleur = /^#[0-9a-f]{6}$/i.test(place?.couleur) ? place.couleur : '#c4552b'; m.style.setProperty('--c', couleur);
    const qui = $('.qui'); qui.innerHTML = place ? (FORMES[place.symbole] ? `<svg viewBox="0 0 24 24">${FORMES[place.symbole]}</svg>` : '') : ''; if (place) qui.append(String(place.nom || '').slice(0, 10));
    if (!echange) { const mot = place ? String(d.titre || '').slice(0, 40) : String(d.consigne || 'Appuie sur A pour rejoindre').slice(0, 60), [av, ap] = mot.split(/sur A\b/), a = touches.find((x) => envoi(x.i) === 0); $('.mot').textContent = av; if (ap !== undefined) { const s = document.createElement('span'); s.className = 'touche'; s.innerHTML = a.n; $('.mot').append('sur ', s, ap); } }
    const t = d.echo?.[moi]; if (t && t !== dernierEcho) { dernierEcho = t; temps.push(performance.now() - t); if (temps.length > 20) temps.shift(); }
    if (temps.length > 4) { const s = [...temps].sort((a, b) => a - b); delai = Math.round(s[s.length >> 1] / 2); $('.delai').textContent = `délai ${delai} ms`; }
  }
  Promise.resolve(typeof options.room === 'function' ? options.room(dire) : options.room).then((r) => {
    if (!r) { dire('Scanne le QR code affiché sur l’ordinateur.'); return; }
    room = r; r.on('flux', (v) => cadre?.f.contentWindow?.postMessage({ type: 'kayou:message', m: v.data }, '*')); r.on('vibre', (v) => { const moi = r.peers().find((p) => p.sameTab)?.peer; if (v.data?.a === moi) { try { navigator.vibrate?.(Math.min(400, +v.data.ms || 0)); } catch { /* sans */ } } });
    r.onPeers(suivre, () => { room = null; seul.hidden = false; dire('La liaison est coupée. Recharge la page.'); }); envoyer(true); suivre();
  });
  return { etat };
}
