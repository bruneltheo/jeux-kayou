/* La manette affichée sur le téléphone. Va avec telephone-hote.js, côté ordinateur.
 *   creerManetteTactile(document.body, { room: (dire) => liaisonTelephone(code, dire) });   // voir telephone-liaison.js
 * Les places viennent de telephone-plan.js, calculées pour l'écran. Tenue droite, la manette se dessine couchée, sauf si le joueur préfère debout.
 * Stick : le pouce gauche se pose où il veut. À droite, le bouton le plus proche du pouce répond.
 * Un jeu peut dessiner sa vue dessous (kayou:ecran avec manette: true) : FPS ou d'en haut, au choix du joueur. En FPS, glisser à droite tourne la tête, et le stick part déjà tourné.
 * Quatre modèles (MODELES), au choix de chaque joueur, et des boutons à échanger : gardés dans localStorage « kayou.manette ».
 * L'ordinateur n'en sait rien : il reçoit toujours les numéros d'une manette standard. */
function creerManetteTactile(racine, options = {}) {
  const FORMES = { rond: '<circle cx="12" cy="12" r="8"/>', triangle: '<path d="M12 3l10 17H2z"/>', carre: '<path d="M4 4h16v16H4z"/>', etoile: '<path d="M12 1.5l3.1 7 7.6.7-5.7 5 1.7 7.4L12 17.7l-6.7 3.9L7 14.2l-5.7-5 7.6-.7z"/>', losange: '<path d="M12 1.5L21 12l-9 10.5L3 12z"/>', croix: '<path d="M8.5 3h7v5.5H21v7h-5.5V21h-7v-5.5H3v-7h5.5z"/>', lune: '<path d="M15.5 2.5a10 10 0 1 0 6 13.5A8.5 8.5 0 0 1 15.5 2.5z"/>', goutte: '<path d="M12 1.5c5 6.5 7 9.5 7 13a7 7 0 0 1-14 0c0-3.5 2-6.5 7-13z"/>' };
  const BOUTONS = [0, 1, 2, 3, 4, 6, 5, 7, 10, 11, 9]; // numéros dans une manette standard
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
  .mt *{box-sizing:border-box;touch-action:none}.mt [hidden]{display:none!important}
  .mt .sonde{position:absolute;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0)}
  .mt .corps{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden}
  .mt .entete{position:absolute;display:grid;align-content:center;justify-items:center;text-align:center;pointer-events:none;overflow:hidden}
  .mt .qui{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:2px 10px;border-radius:99px;border:3px solid #2a1710;background:var(--c);font-size:15px;white-space:nowrap}
  .mt .qui:empty{display:none}.mt .qui svg{width:16px;height:16px;flex:none;fill:#fff3d6;stroke:#2a1710;stroke-width:2.5}
  .mt .touche svg{width:.9em;height:.9em;vertical-align:-.08em;fill:none;stroke:currentColor;stroke-width:4}.mt .mot{font-size:13px;line-height:1.15;max-width:100%;text-wrap:balance}.mt .delai{font-size:11px;line-height:1.1}
  .mt button{min-height:44px;padding:0 14px;border:3px solid #2a1710;border-radius:14px;background:#fff3d6;color:#2a1710;font:inherit;font-size:14px}
  .mt .outils{position:absolute;display:flex;justify-content:center;gap:6px}.mt .outils button{flex:1 1 0;min-width:0;max-width:56px;min-height:0;height:100%;padding:0;border-radius:12px;font-size:10px;line-height:1;display:grid;place-content:center;justify-items:center;gap:2px}.mt .outils svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.mt .outils .fini{max-width:none;font-size:14px}
  .mt .base,.mt .pouce{position:absolute;border-radius:50%;translate:-50% -50%;pointer-events:none;border:4px solid #2a1710}
  .mt .base{background:rgba(42,23,16,.16)}.mt .pouce{background:var(--c);box-shadow:0 4px 0 #2a1710}
  .mt .b{position:absolute;display:grid;place-content:center;justify-items:center;text-align:center;border:4px solid #2a1710;border-radius:14px;background:#fff3d6;color:#2a1710;box-shadow:0 4px 0 #2a1710;pointer-events:none;overflow:hidden}
  .mt .b.rond{border-radius:50%}.mt .b b{font:400 calc(var(--f)*1.7)/1.25 Titre,Impact,sans-serif}.mt .b small{display:block;font-size:var(--f);line-height:1.05;margin-top:2px}.mt .b small:empty{display:none}
  .mt .b.on{background:var(--c);box-shadow:none;translate:0 4px}.mt .b b svg{display:block;width:calc(var(--f)*1.9);height:calc(var(--f)*1.9);fill:none;stroke:currentColor;stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round}
  .mt .pause b{font:inherit;font-size:14px}.mt.peu.m-kayou .n0,.mt.m-grand .n0{background:#ffc93c}.mt.peu .n0.on{background:var(--c)}
  .mt.m-switch .corps{background:linear-gradient(90deg,#3bb3d4 50%,#ef6a4c 50%)}
  .mt.m-ps4 .corps{background:#2f3b4a;color:#fff3d6}.mt.m-ps4 .b{color:#2a1710}.mt.m-ps4 .base{background:rgba(255,243,214,.16)}
  .mt.m-ps4 .n0 b{color:#2563b8}.mt.m-ps4 .n1 b{color:#c2321f}.mt.m-ps4 .n2 b{color:#a23a86}.mt.m-ps4 .n3 b{color:#1d7d4f}.mt.m-ps4 .on b{color:#2a1710}
  .mt.echange .b{opacity:.45}.mt.echange .b.libre{opacity:1}.mt .b.pris{background:var(--c);border-color:#fff3d6}.mt.echange .base,.mt.echange .pouce,.mt.echange .delai,.mt.echange .qui{display:none}
  .mt.dessus .corps{background:none;color:#fff3d6}.mt.dessus .b,.mt.dessus .outils,.mt.dessus .base,.mt.dessus .pouce{opacity:.72}.mt.dessus .b.on{opacity:1}.mt.dessus .base{background:rgba(255,243,214,.2)}.mt.dessus .entete,.mt.dessus .nomme b,.mt.dessus .regler span,.mt.dessus .plein span{display:none}.mt.dessus .nomme small{margin:0}.mt.dessus .outils svg{width:22px;height:22px}.mt.dessus .changer svg{width:18px;height:18px}.mt.libre-page .corps>:not(iframe){display:none}
  .mt .regle{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:6px;padding:4px 8px;background:#d8b06a;color:#2a1710;text-align:center}.mt .regle p{margin:0;font-size:14px}
  .mt .regle .rang{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}.mt .regle h2{margin:0;font:400 24px/1 Titre,Impact,sans-serif}.mt .regle button{min-height:38px}
  .mt .cartes{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:8px;width:min(100%,680px)}.mt .cartes button{padding:6px 4px;font-size:13px}.mt .cartes svg{display:block;width:100%;height:clamp(34px,16cqh,64px);margin:0 auto 4px;fill:#fff3d6;stroke:#2a1710;stroke-width:3}.mt .cartes .j{fill:#ffc93c}.mt .cartes .g{fill:#3bb3d4}.mt .cartes .d{fill:#ef6a4c}.mt .cartes .n{fill:#2f3b4a}
  .mt button[aria-pressed=true]{background:#ffc93c;box-shadow:0 0 0 2px #2a1710}
  .film{position:absolute;inset:0;overflow:hidden;background:#d8b06a;visibility:hidden;pointer-events:none}.film video{position:absolute;width:2px;height:2px;opacity:.01}.film canvas{position:absolute;left:-12.5%;top:-12.5%;width:125%;height:125%}.film i{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-6px;border:2px solid #fff3d6;border-radius:50%;box-shadow:0 0 0 1.5px #2a1710}.mt.ecran .film{visibility:visible}
  .mt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden;background:#d8b06a}.mt.ecran iframe{visibility:visible}.mt.dessus:not(.libre-page) iframe{pointer-events:none}
  .mt .seul{position:absolute;inset:0;display:grid;place-content:center;gap:12px;justify-items:center;padding:24px;text-align:center;background:#d8b06a;font-size:18px}.mt .seul[hidden]{display:none}
  .mt .seul b{font:400 38px/1.05 Titre,Impact,sans-serif}.mt .seul p{margin:0;max-width:34ch}`;
  document.head.append(style);
  const m = document.createElement('div'); m.className = 'mt simple peu m-kayou';
  const DESSIN = { vue: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', manette: '<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M8 10v4M6 12h4M16 12h.01"/>', plein: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' };
  m.innerHTML = `<div class="sonde"></div><div class="corps"><div class="base"></div><div class="pouce"></div><div class="base base2" hidden></div><div class="pouce pouce2" hidden></div>${BOUTONS.map((i) => `<div class="b n${i}${i === 9 ? ' pause' : ''}" data-i="${i}"><b></b><small></small></div>`).join('')}<div class="entete"><div class="qui"></div><div class="mot"></div><div class="delai"></div></div><div class="outils"><button type="button" class="changer" hidden>${signe(DESSIN.vue)}<span></span></button><button type="button" class="regler">${signe(DESSIN.manette)}<span>Manette</span></button><button type="button" class="plein" hidden>${signe(DESSIN.plein)}<span>Plein</span></button><button type="button" class="fini" hidden>Terminé</button></div><div class="regle" hidden></div><div class="seul"><b>Manette Kayou</b><p>Connexion…</p></div></div>`;
  racine.append(m);
  const $ = (s) => m.querySelector(s), corps = $('.corps'), base = $('.base'), pouce = $('.pouce'), RAYON = 56;
  const touches = [...m.querySelectorAll('.b')].map((e) => ({ e, i: +e.dataset.i, face: +e.dataset.i < 4 }));

  /* Le choix du joueur. L'échange de boutons est gardé par modèle, et à part pour les jeux qui les montrent tous. */
  let choix = {}; try { choix = JSON.parse(localStorage.getItem('kayou.manette')) || {}; } catch { /* d'origine */ }
  if (typeof choix !== 'object' || !MODELES[choix.modele]) choix = { modele: 'kayou' }; if (!choix.boutons || typeof choix.boutons !== 'object') choix.boutons = {};
  const garderChoix = () => { try { localStorage.setItem('kayou.manette', JSON.stringify(choix)); } catch { /* le temps de la page */ } };
  let complet = false, echange = null; // echange : { pris } pendant l'échange de boutons
  let nommes = null; // au-dessus d'une vue, seulement les boutons que le jeu nomme
  const montres = () => nommes || (complet ? TOUS : MODELES[choix.modele].peu), cleChoix = () => `${choix.modele}:${nommes ? 'vue' + nommes.join('') : complet ? 'tous' : 'peu'}`;
  const envoi = (i) => { const l = montres(), c = choix.boutons[cleChoix()]; return Array.isArray(c) && c.length === l.length && l.every((k) => c.includes(k)) && l.includes(i) ? c[l.indexOf(i)] : i; }; // place du bouton -> numéro envoyé

  const recents = Array(12).fill(-1e9), etat = { x: 0, y: 0, x2: 0, y2: 0, b: 0, f: 0, c: Array(12).fill(0) }, doigts = new Map(); // doigt -> 'stick' ou bouton
  let room = null, hote = null, origine = null, sale = true, envois = 0, q = 0, delai = null;
  let cle = ''; try { cle = localStorage.getItem('kayou.telephone') || ''; if (!cle) localStorage.setItem('kayou.telephone', cle = Math.random().toString(36).slice(2, 12)); } catch { cle = Math.random().toString(36).slice(2, 12); }
  function appliquer() {
    let b = etat.f; for (const v of doigts.values()) if (v?.e) b |= 1 << envoi(v.i);
    for (let i = 0; i < 12; i++) if ((b >> i) & 1 && !((etat.b >> i) & 1)) { etat.c[i] += 1; recents[i] = performance.now(); try { navigator.vibrate?.(8); } catch { /* sans */ } }
    for (const t of touches) t.e.classList.toggle('on', !!((b >> envoi(t.i)) & 1));
    if (b !== etat.b) { etat.b = b; sale = true; }
    envoyer();
  }
  /* La place de tout, refaite quand l'écran, le modèle ou les boutons montrés changent. */
  let plan = null, L = 1, H = 1, tourne = false, cleplan = '';
  function placer() {
    const l = innerWidth, h = innerHeight, haut = h > l, debout = haut && choix.tenue === 'debout' && !dessus(), s = getComputedStyle($('.sonde')), [mh, md, mb, mg] = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(s[`padding${k}`]) || 0);
    tourne = haut && !debout; L = tourne ? h : l; H = tourne ? l : h; const marges = tourne ? { g: mh, d: mb, h: md, b: mg } : { g: mg, d: md, h: mh, b: mb };
    const outils = [...$('.outils').children].filter((e) => !e.hidden).length, gros = montres().find((i) => envoi(i) === (hote?.presence.gros || 0)) ?? 0, cle2 = JSON.stringify([L, H, tourne, debout, marges, choix.modele, montres(), outils, dessus(), gros]); if (cle2 === cleplan) return; cleplan = cle2;
    Object.assign(corps.style, { width: `${L}px`, height: `${H}px`, transform: tourne ? `translate(${l}px,0) rotate(90deg)` : 'none' }); m.style.setProperty('--n', debout ? 2 : 4);
    plan = planManette({ L, H, marges, modele: choix.modele, boutons: montres(), outils: Math.max(2, outils), debout, dessus: dessus(), gros });
    for (const t of touches) { const p = t.r = plan.b[t.i]; if (!p) continue; Object.assign(t.e.style, { left: `${p.x - p.l / 2}px`, top: `${p.y - p.h / 2}px`, width: `${p.l}px`, height: `${p.h}px` }); t.e.classList.toggle('rond', p.rond); }
    for (const [e, k] of [['.entete', 'entete'], ['.outils', 'outils']]) { const p = plan[k]; if (p) Object.assign($(e).style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.l}px`, height: `${p.h}px` }); }
    for (const s of Object.values(sticks)) { const p = plan[s.place]; s.r = p?.r || 0; s.base.hidden = s.pouce.hidden = !p; if (p) { s.x = p.x; s.y = p.y; s.base.style.width = s.base.style.height = `${2 * p.r}px`; s.pouce.style.width = s.pouce.style.height = `${p.r}px`; } dessinerStick(s); }
    ecrire();
  }
  /* Le texte rétrécit pour tenir dans son bouton. */
  function ecrire() { for (const t of touches) { if (!t.r || t.e.hidden) continue; const mots = t.e.querySelector('small').textContent.split(' '), long = Math.max(4, ...mots.map((v) => v.length)), place = t.r.rond ? t.r.l * 0.84 : t.r.l - 14; t.e.style.setProperty('--f', `${Math.max(9, Math.min(t.r.rond ? t.r.l * (dessus() ? 0.2 : 0.17) : 14, place / long / 0.6, dessus() ? 16 : 18, t.r.rond ? 99 : (t.r.h - 10) / 3.2)).toFixed(1)}px`); } }
  const point = (e) => (tourne ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);
  function proche(x, y, marge, faces) {
    let mieux = null, note = Infinity;
    for (const t of touches) { const r = t.r; if (!r || t.e.hidden || (faces && !t.face)) continue; const d = r.rond ? Math.hypot(x - r.x, y - r.y) - r.l / 2 : Math.hypot(Math.max(0, Math.abs(x - r.x) - r.l / 2), Math.max(0, Math.abs(y - r.y) - r.h / 2)); if (d < note) { note = d; mieux = t; } }
    return note <= marge ? mieux : null;
  }

  /* Les sticks. Le centre suit le pouce, et le dessin reste dans sa place : il ne passe jamais sur un bouton. */
  const sticks = { stick: { place: 'base', base, pouce, ax: ['x', 'y'], o: null }, stick2: { place: 'base2', base: $('.base2'), pouce: $('.pouce2'), ax: ['x2', 'y2'], o: null } };
  const tenus = (k) => [...doigts.values()].includes(k);
  function dessinerStick(s) { const c = s.r * 0.55; for (const e of [s.base, s.pouce]) { e.style.left = `${s.x}px`; e.style.top = `${s.y}px`; } s.pouce.style.transform = `translate(${etat[s.ax[0]] * c}px,${etat[s.ax[1]] * c}px)`; }
  function pousser(s, x, y) {
    const R = Math.max(38, s.r * 0.85); let dx = x - s.o.x, dy = y - s.o.y; const d = Math.hypot(dx, dy);
    if (d > R) { const k = (d - R) / d; s.o.x += dx * k; s.o.y += dy * k; dx = x - s.o.x; dy = y - s.o.y; } // demi-tour immédiat
    const v = [dx, dy].map((k) => Math.round(k / R * 50) / 50); if (v[0] !== etat[s.ax[0]] || v[1] !== etat[s.ax[1]]) { [etat[s.ax[0]], etat[s.ax[1]]] = v; sale = true; } dessinerStick(s);
  }
  function lacherStick(k) { for (const n of k ? [k] : Object.keys(sticks)) { const s = sticks[n]; s.o = null; if (etat[s.ax[0]] || etat[s.ax[1]]) { etat[s.ax[0]] = etat[s.ax[1]] = 0; sale = true; } if (plan) dessinerStick(s); } }

  /* Le regard, en FPS : glisser tourne la tête tout de suite, sans attendre l'ordinateur. 0 regarde vers le haut de la carte, dans le sens des aiguilles d'une montre. */
  const regard = { cap: 0, pente: 0 }, glisse = new Map(), SENS = { doux: 3.2, normal: 5, vif: 7.5 }; let avantTour = 0, dernierRegard = 0; // SENS : radians pour toute la largeur de l'écran
  function tourner(dc, dp) { regard.cap = Math.atan2(Math.sin(regard.cap + dc), Math.cos(regard.cap + dc)); if (maPlace?.rail) regard.cap = Math.max(-1.5, Math.min(1.5, regard.cap)); regard.pente = Math.max(-0.7, Math.min(0.7, regard.pente + dp)); sale = true; cadre?.f.caler?.(); versPage({ type: 'kayou:cap', cap: regard.cap, pente: regard.pente }); }
  const pousse = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.12) ** 1.5 * 3.4;
  function tour(t) { requestAnimationFrame(tour); const dt = Math.min(0.05, (t - avantTour) / 1000); avantTour = t; if (sale && enFps() && t - dernierRegard > 30) { dernierRegard = t; envoyer(); } if (enFps() && (etat.x2 || etat.y2)) { tourner(pousse(etat.x2) * dt, -pousse(etat.y2) * dt * 0.6); } }
  requestAnimationFrame(tour);

  m.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || !regle.hidden || m.classList.contains('libre-page')) return; e.preventDefault(); const [x, y] = point(e), t = proche(x, y, 12), z = plan.zone, b2 = plan.base2;
    if (echange) { echanger(t); return; }
    const prendre = (k) => { if (tenus(k)) return; doigts.set(e.pointerId, k); sticks[k].o = { x, y }; pousser(sticks[k], x, y); };
    if (t) { doigts.set(e.pointerId, t); if (enFps()) glisse.set(e.pointerId, [x, y]); }
    else if (y >= z.y && y <= z.y + z.h && x < Math.max(z.x + z.l, z.l < L ? L * 0.42 : 0)) prendre('stick');
    else if (b2 && Math.hypot(x - b2.x, y - b2.y) < b2.r * 1.4) prendre('stick2');
    else if (enFps()) { doigts.set(e.pointerId, 'regard'); glisse.set(e.pointerId, [x, y]); }
    else doigts.set(e.pointerId, proche(x, y, 60, true));
    try { m.setPointerCapture(e.pointerId); } catch { /* déjà relâché */ }
    appliquer();
  });
  m.addEventListener('pointermove', (e) => {
    if (!doigts.has(e.pointerId)) return; const v = doigts.get(e.pointerId), [x, y] = point(e);
    const de = glisse.get(e.pointerId); if (enFps() && de) { const k = SENS[choix.sens] || SENS.normal, u = k / Math.max(500, L); tourner((x - de[0]) * u, (de[1] - y) * u); glisse.set(e.pointerId, [x, y]); return; } // aussi en gardant le gros bouton : tirer et viser du même pouce
    else if (sticks[v]) { pousser(sticks[v], x, y); envoyer(); } else if ((!v || v.face) && !dessus()) { doigts.set(e.pointerId, proche(x, y, 60, true)); appliquer(); }
  });
  const fin = (e) => { if (!doigts.has(e.pointerId)) return; const v = doigts.get(e.pointerId); if (sticks[v]) lacherStick(v); doigts.delete(e.pointerId); glisse.delete(e.pointerId); appliquer(); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(t, fin);
  for (const t of ['contextmenu', 'touchstart', 'touchmove', 'gesturestart', 'dblclick']) m.addEventListener(t, (e) => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });
  for (const n of ['resize', 'orientationchange']) addEventListener(n, () => { toutLacher(); placer(); setTimeout(placer, 300); });

  /* Choix du modèle, puis échange : toucher deux boutons les échange, donc aucune action ne se perd. Pause ne bouge pas. */
  const regle = $('.regle'), motDe = (noms, i) => noms[i] || (complet ? '' : noms[{ 2: 0, 3: 1, 4: 5, 6: 5, 7: 5 }[i]]) || '';
  function habiller() {
    const d = hote?.presence || {}, en = (echange || !regle.hidden) && d.regle ? d.regle : d, vu = en.mode === 'complet', M = MODELES[choix.modele]; complet = vu; // on règle les boutons du jeu en cours, même en pause
    const sur = dessus() && (echange || regle.hidden) && !d.regle, noms = sur ? { ...d.noms, ...cadre.noms } : en.noms || {}; nommes = sur ? TOUS.filter((i) => (cadre.noms || d.noms || {})[i]) : null;
    const l = montres(), nom = vu && choix.modele === 'grand' ? 'kayou' : choix.modele;
    for (const k of Object.keys(MODELES)) m.classList.toggle(`m-${k}`, k === nom); m.classList.toggle('peu', !vu); m.classList.toggle('echange', !!echange);
    for (const t of touches) {
      t.e.hidden = t.i !== 9 && !l.includes(t.i); t.e.classList.toggle('libre', t.i !== 9); t.e.classList.toggle('nomme', !!motDe(noms, envoi(t.i))); t.e.classList.toggle('pris', !!echange && echange.pris === t);
      const b = t.e.querySelector('b'), s = t.e.querySelector('small'), n = t.i === 5 && !vu && nom === 'kayou' ? 'Gâchette' : M.noms[t.i], v = String(motDe(noms, envoi(t.i))).slice(0, 26); if (t.n !== n) b.innerHTML = t.n = n; if (s.textContent !== v) { s.textContent = v; cleplan = ''; }
    }
    placer();
  }
  function toutLacher() { doigts.clear(); glisse.clear(); if (!plan) return; lacherStick(); lacherCadre(); }
  function echanger(t) {
    if (!t || t.i === 9) return; if (!echange.pris) echange.pris = t;
    else { const a = echange.pris; echange.pris = null; if (a !== t) { const l = montres(), c = l.map(envoi), i = l.indexOf(a.i), j = l.indexOf(t.i); [c[i], c[j]] = [c[j], c[i]]; choix.boutons[cleChoix()] = c; garderChoix(); } }
    habiller();
  }
  function ouvrirRegle() {
    toutLacher(); echange = null; regle.hidden = false; habiller(); const bouton = (f, t, p) => `<button type="button" data-f="${f}"${p === undefined ? '' : ` aria-pressed="${p}"`}>${t}</button>`;
    regle.innerHTML = `<div class="rang"><h2>Ta manette</h2>${bouton('fermer', 'Terminé')}</div><div class="cartes">${Object.entries(MODELES).map(([k, v]) => bouton(`modele:${k}`, `<svg viewBox="0 0 120 60">${DESSINS[k]}</svg>${v.nom}`, k === choix.modele)).join('')}</div>
      <div class="rang">${bouton('echanger', 'Changer les boutons')}${choix.boutons[cleChoix()] ? bouton('origine', 'Boutons d’origine') : ''}${bouton('tenue:couche', 'Téléphone couché', choix.tenue !== 'debout')}${bouton('tenue:debout', 'Debout', choix.tenue === 'debout')}</div>
      <div class="rang"><p>Vue du jeu sur le téléphone :</p>${VUES.map(([k, n]) => bouton(`vue:${k}`, n, k === vue)).join('')}${vue === 'fps' ? `<button type="button" data-f="sens">Regard ${choix.sens || 'normal'}</button>` : ''}</div>`;
  }
  regle.addEventListener('click', (e) => {
    const f = e.target.closest('button')?.dataset.f; if (!f) return; const [quoi, v] = f.split(':');
    if (quoi === 'fermer') { regle.hidden = true; suivre(); return; }
    if (quoi === 'echanger') { regle.hidden = true; echange = { pris: null }; $('.plein').hidden = $('.regler').hidden = $('.changer').hidden = true; $('.fini').hidden = false; $('.mot').textContent = 'Touche deux boutons pour les échanger'; habiller(); return; }
    if (quoi === 'modele') choix.modele = v; else if (quoi === 'vue') choisirVue(v); else if (quoi === 'tenue') choix.tenue = v; else if (quoi === 'sens') { const l = Object.keys(SENS); choix.sens = l[(l.indexOf(choix.sens || 'normal') + 1) % l.length]; } else if (quoi === 'origine') delete choix.boutons[cleChoix()];
    garderChoix(); ouvrirRegle();
  });
  /* Quelle vue du jeu montrer : gardé pour tous les jeux. */
  const VUES = [['fps', 'FPS'], ['haut', 'D’en haut'], ['sans', 'Sans vue']]; let vue = 'fps'; try { vue = VUES.some(([k]) => k === localStorage.getItem('kayou.vue')) ? localStorage.getItem('kayou.vue') : choix.sansVue ? 'sans' : 'fps'; } catch { /* FPS */ }
  function choisirVue(v) { vue = v; delete choix.sansVue; try { localStorage.setItem('kayou.vue', v); } catch { /* le temps de la page */ } toutLacher(); versPage({ type: 'kayou:vue', vue }); envoyer(true); }
  $('.changer').onclick = () => { const l = VUES.filter(([k]) => k !== 'sans' || !maPlace?.oblige); choisirVue(l[(l.findIndex(([k]) => k === vue) + 1) % l.length][0]); suivre(); };
  $('.regler').onclick = ouvrirRegle;
  $('.fini').onclick = () => { echange = null; $('.regler').hidden = false; $('.fini').hidden = true; $('.plein').hidden = !document.documentElement.requestFullscreen || !!document.fullscreenElement; suivre(); };

  /* Un jeu peut afficher sa propre page (kayou:ecran) : à la place de la manette, qu'elle rend alors par kayou:manette, ou dessous (manette: true). */
  let cadre = null, maPlace = null; // cadre : { page, f, pret, sous, noms }
  const dessus = () => !!cadre?.sous && m.classList.contains('ecran'), enFps = () => dessus() && vue === 'fps' && !m.classList.contains('libre-page'), versPage = (d) => { if (cadre?.sous && cadre.pret) cadre.f.contentWindow?.postMessage(d, '*'); };
  function lacherCadre() { etat.f = 0; appliquer(); }
  /* L'image du jeu, envoyée par l'ordinateur. Elle déborde de l'écran : quand la tête tourne, elle glisse tout de suite, avant que l'image suivante arrive. En bas, vingt cases noires ou blanches donnent l'angle de la caméra. */
  function film() {
    const f = document.createElement('div'), v = document.createElement('video'), c = document.createElement('canvas'), viseur = document.createElement('i'), g = c.getContext('2d', { alpha: false }), petit = document.createElement('canvas'), pg = petit.getContext('2d', { willReadFrequently: true }); f.className = 'film'; f.append(v, c, viseur); petit.width = 20; petit.height = 1;
    const recues = []; f.cadence = () => { const n = performance.now(), l = recues.filter((x) => n - x < 2000); return Math.round(l.length / 2); }; v.muted = v.playsInline = v.autoplay = true; v.setAttribute('playsinline', ''); let vuA = null, vie = true;
    const jouer = () => v.play().catch(() => {}); m.addEventListener('pointerdown', () => { if (v.paused && v.srcObject) jouer(); });
    function image() {
      if (!vie) return; suite(); const w = v.videoWidth, h = v.videoHeight; if (!w || v.readyState < 2) return; const utile = Math.floor(h * 24 / 25);
      if (c.width !== w || c.height !== utile) { c.width = w; c.height = utile; } g.drawImage(v, 0, 0, w, utile, 0, 0, w, utile); recues.push(performance.now()); while (recues.length > 60) recues.shift();
      pg.drawImage(v, 0, h * 0.975, w, h * 0.01, 0, 0, 20, 1); const d = pg.getImageData(0, 0, 20, 1).data, b = Array.from({ length: 20 }, (_, i) => (d[i * 4] > 127 ? 1 : 0)), lire = (a, n) => b.slice(a, a + n).reduce((s, x) => s * 2 + x, 0);
      vuA = b[0] && !b[1] ? { cap: lire(2, 10) / 1023 * 2 * Math.PI, pente: lire(12, 8) / 255 * 2 - 1 } : null; caler();
      if (cadre?.f === f && !cadre.pret) { cadre.pret = Date.now(); suivre(); }
    }
    const suite = () => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(image) : requestAnimationFrame(image));
    function caler() {
      const fps = enFps() && vuA; viseur.hidden = !fps; let x = 0, y = 0;
      if (fps) { const foyer = L / 2 / Math.tan(0.75), borne = (n, k) => Math.max(-k, Math.min(k, n)), dc = Math.atan2(Math.sin(regard.cap - vuA.cap), Math.cos(regard.cap - vuA.cap)); x = borne(-Math.tan(borne(dc, 1)) * foyer, L * 0.125); y = borne(Math.tan(borne(regard.pente - vuA.pente, 1)) * foyer, H * 0.125); }
      c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
    room.onVideo?.((s) => { if (!vie) return; v.srcObject = s; jouer(); }); suite(); f.caler = caler; f.finir = () => { vie = false; v.srcObject = null; }; return f;
  }
  function montrerCadre(page, vu, sous) {
    if (page && page !== 'video' && !/^[\w-]+\.html(\?v=\w+)?$/.test(page)) page = '';
    if ((cadre?.page || '') !== page) {
      if (cadre) { cadre.f.finir?.(); cadre.f.remove(); cadre = null; m.classList.remove('dessus', 'libre-page'); lacherCadre(); envoyer(true); }
      if (page === 'video') { const f = film(); cadre = { page, f, pret: 0, sous: true, noms: null }; regard.cap = regard.pente = 0; corps.prepend(f); envoyer(true); }
      else if (page) { const f = document.createElement('iframe'); f.allow = 'fullscreen; autoplay; screen-wake-lock'; f.title = 'Vue du jeu'; f.src = `jeux/${page}`; cadre = { page, f, pret: 0, sous: !!sous, noms: null }; if (sous) corps.prepend(f); else m.append(f); }
    }
    const oui = !!(cadre?.pret && vu && regle.hidden && !echange); if (oui === m.classList.contains('ecran')) return;
    m.classList.toggle('ecran', oui); m.classList.toggle('dessus', oui && cadre.sous); if (!oui) m.classList.remove('libre-page'); toutLacher(); cadre?.f.contentWindow?.postMessage({ type: 'kayou:vu', vu: oui }, '*');
  }
  addEventListener('message', (e) => {
    if (!cadre || e.source !== cadre.f.contentWindow || typeof e.data?.type !== 'string') return; const d = e.data;
    if (d.type === 'kayou:ecranPret') { cadre.pret = Date.now(); versPage({ type: 'kayou:vue', vue }); versPage({ type: 'kayou:cap', cap: regard.cap, pente: regard.pente }); envoyer(true); suivre(); }
    else if (d.type === 'kayou:versJeu') room?.vers?.('hote', d.m);
    else if (d.type === 'kayou:regarde' && Number.isFinite(d.cap)) { regard.cap = d.cap; regard.pente = 0; tourner(0, 0); envoyer(); }
    else if (d.type === 'kayou:noms' && cadre.sous) { const n = {}; for (const i of TOUS) if (typeof d.noms?.[i] === 'string') n[i] = d.noms[i].slice(0, 26); const s = JSON.stringify(n); if (s !== JSON.stringify(cadre.noms)) { const montre = Object.keys(n).join() !== Object.keys(cadre.noms || {}).join(); cadre.noms = n; if (montre) toutLacher(); habiller(); } }
    else if (d.type === 'kayou:doigts' && cadre.sous) { m.classList.toggle('libre-page', d.page === true && dessus()); toutLacher(); }
    else if (d.type === 'kayou:manette' && !cadre.sous && m.classList.contains('ecran') && document.visibilityState !== 'hidden') {
      const v = (n) => (Number.isFinite(n) ? Math.round(Math.max(-1, Math.min(1, n)) * 50) / 50 : 0), x = v(d.x), y = v(d.y); if (x !== etat.x || y !== etat.y) { etat.x = x; etat.y = y; sale = true; }
      etat.f = (Array.isArray(d.b) ? d.b : []).reduce((a, i) => (Number.isInteger(i) && i >= 0 && i < 12 ? a | (1 << i) : a), 0); appliquer();
    }
  });

  function envoyer(force) {
    if (!room || !(sale || force)) return; sale = false;
    // Sans vue FPS, le stick droit dirige aussi quand le gauche est libre, sauf dans un jeu qui s'en sert pour viser.
    const fps = enFps(), { x2, y2 } = etat, seul2 = !fps && !hote?.presence.stick2 && !etat.x && !etat.y; let x = seul2 ? x2 : etat.x, y = seul2 ? y2 : etat.y;
    if (fps && !maPlace?.rail) { const c = Math.cos(regard.cap), s = Math.sin(regard.cap), n = (v) => Math.round(v * 100) / 100; [x, y] = [n(x * c - y * s), n(x * s + y * c)]; }
    versPage({ type: 'kayou:stick', x, y }); // la page peut faire bouger son joueur sans attendre l'ordinateur
    room.presence({ role: document.visibilityState === 'hidden' ? 'cache' : 'manette', x, y, x2: fps ? 0 : x2, y2: fps ? 0 : y2, a: fps ? Math.round(regard.cap * 100) / 100 : null, b: etat.b, r: recents.reduce((v, t, i) => v | (performance.now() - t < 900 ? 1 << i : 0), 0), c: [...etat.c], k: cle, v: cadre?.page === 'video' && maPlace?.vu ? vue : null, u: Math.round(regard.pente * 100) / 100, s: cadre?.page === 'video' ? [Math.round(L), Math.round(H)] : null, e: cadre?.pret || 0, n: ++envois, q, d: delai }).catch(() => { sale = true; });
  }
  // Tant qu'un doigt est posé, l'état est répété : l'ordinateur relâche tout s'il n'entend plus rien.
  setInterval(() => { if (etat.b || etat.x || etat.y || etat.x2 || etat.y2) envoyer(true); }, 200);
  setInterval(() => { q = Math.round(performance.now()); envoyer(true); }, 1000); // sert à mesurer le délai
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') toutLacher(); envoyer(true); veille(); });
  addEventListener('pagehide', toutLacher);

  let garde = null; async function veille() { try { if (document.visibilityState === 'visible') garde = await navigator.wakeLock?.request('screen'); } catch { garde = null; } }
  veille();
  const plein = $('.plein'); plein.hidden = !document.documentElement.requestFullscreen;
  plein.onclick = async () => { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}); } catch { /* refusé */ } };
  document.addEventListener('fullscreenchange', () => { plein.hidden = !!document.fullscreenElement; placer(); });
  habiller();

  const seul = $('.seul'), dire = (t) => { $('.seul p').textContent = t; };
  let temps = [], dernierEcho = 0;
  function suivre() {
    const l = room.peers().filter((p) => !p.sameTab && p.presence.role === 'jeux').sort((a, b) => (b.presence.debut || 0) - (a.presence.debut || 0));
    hote = l[0] || null; seul.hidden = !!hote; if (!hote) { m.classList.remove('ecran', 'dessus', 'libre-page'); placer(); return; }
    const moi = room.peers().find((p) => p.sameTab)?.peer, d = hote.presence, place = d.places?.[moi];
    maPlace = place; const page = String(place?.ecran || (cadre && d.ecran === cadre.page ? d.ecran : '')); // une coupure cache la vue du jeu sans la recharger
    if (vue === 'sans' && !place?.oblige) montrerCadre('', false); else montrerCadre(page, !!place?.vu, place ? !!place.manette : cadre?.sous);
    $('.changer').hidden = !!echange || !(place?.manette && place.vu); $('.changer span').textContent = { fps: 'FPS', haut: place?.rail ? 'Côté' : 'Haut', sans: 'Vue' }[vue];
    const avant = complet; habiller(); if (avant !== complet && doigts.size) toutLacher(); // les places ont changé sous les doigts
    const couleur = /^#[0-9a-f]{6}$/i.test(place?.couleur) ? place.couleur : '#c4552b'; m.style.setProperty('--c', couleur);
    const qui = $('.qui'); qui.innerHTML = place ? (FORMES[place.symbole] ? `<svg viewBox="0 0 24 24">${FORMES[place.symbole]}</svg>` : '') : ''; if (place) qui.append(String(place.nom || '').slice(0, 10));
    if (!echange) { const mot = place ? (place.sansImage && vue !== 'sans' ? 'Mets le téléphone sur le Wi-Fi de l’ordinateur pour voir le jeu ici' : String(d.titre || '').slice(0, 40)) : String(d.consigne || 'Appuie sur A pour rejoindre').slice(0, 60), [av, ap] = mot.split(/sur A\b/), a = touches.find((x) => envoi(x.i) === 0); $('.mot').textContent = av; if (ap !== undefined) { const s = document.createElement('span'); s.className = 'touche'; s.innerHTML = a.n; $('.mot').append('sur ', s, ap); } }
    const t = d.echo?.[moi]; if (t && t !== dernierEcho) { dernierEcho = t; temps.push(performance.now() - t); if (temps.length > 20) temps.shift(); }
    if (temps.length > 4) { const s = [...temps].sort((a, b) => a - b); delai = Math.round(s[s.length >> 1] / 2); $('.delai').textContent = `délai ${delai} ms`; }
  }
  Promise.resolve(typeof options.room === 'function' ? options.room(dire) : options.room).then((r) => {
    if (!r) { dire('Scanne le QR code affiché sur l’ordinateur.'); return; }
    room = r; r.on('flux', (v) => cadre?.page === 'video' ? Number.isFinite(v.data?.regarde) && (regard.cap = v.data.regarde, regard.pente = 0, tourner(0, 0), envoyer()) : cadre?.f.contentWindow?.postMessage({ type: 'kayou:message', m: v.data }, '*')); r.on('vibre', (v) => { const moi = r.peers().find((p) => p.sameTab)?.peer; if (v.data?.a === moi) { try { navigator.vibrate?.(Math.min(400, +v.data.ms || 0)); } catch { /* sans */ } } });
    r.onPeers(suivre, () => { room = null; seul.hidden = false; dire('La liaison est coupée. Recharge la page.'); }); envoyer(true); suivre();
  });
  return { etat };
}
