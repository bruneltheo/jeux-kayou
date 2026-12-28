/* La manette affichée sur le téléphone. Va avec telephone-hote.js, côté ordinateur.
 *   creerManetteTactile(document.body, { room: (dire) => liaisonTelephone(code, dire) });   // voir telephone-liaison.js
 * Stick : le pouce gauche se pose où il veut. À droite, le bouton le plus proche du pouce répond. */
function creerManetteTactile(racine, options = {}) {
  const FORMES = { rond: '<circle cx="12" cy="12" r="8"/>', triangle: '<path d="M12 3l10 17H2z"/>', carre: '<path d="M4 4h16v16H4z"/>', etoile: '<path d="M12 1.5l3.1 7 7.6.7-5.7 5 1.7 7.4L12 17.7l-6.7 3.9L7 14.2l-5.7-5 7.6-.7z"/>', losange: '<path d="M12 1.5L21 12l-9 10.5L3 12z"/>', croix: '<path d="M8.5 3h7v5.5H21v7h-5.5V21h-7v-5.5H3v-7h5.5z"/>', lune: '<path d="M15.5 2.5a10 10 0 1 0 6 13.5A8.5 8.5 0 0 1 15.5 2.5z"/>', goutte: '<path d="M12 1.5c5 6.5 7 9.5 7 13a7 7 0 0 1-14 0c0-3.5 2-6.5 7-13z"/>' };
  // [numéro dans une manette standard, nom, place, seulement en mode complet]
  const BOUTONS = [[0, 'A', 'bas'], [1, 'B', 'droite'], [2, 'X', 'gauche', 1], [3, 'Y', 'haut', 1], [4, 'L1', 'l1', 1], [6, 'L2', 'l2', 1], [5, 'R1', 'r1'], [7, 'R2', 'r2', 1], [10, 'L3', 'l3', 1], [11, 'R3', 'r3', 1], [9, 'Pause', 'pause']];
  const style = document.createElement('style');
  style.textContent = `
  .mt{--c:#c4552b;position:fixed;inset:0;overflow:hidden;background:#d8b06a;color:#2a1710;font:800 16px/1.2 Texte,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
  .mt *{box-sizing:border-box;touch-action:none}
  .mt header{position:absolute;left:50%;top:8px;translate:-50% 0;width:34%;text-align:center;pointer-events:none}
  .mt .qui{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:5px 12px;border-radius:99px;border:3px solid #2a1710;background:var(--c);color:#2a1710;font-size:18px}
  .mt .qui:empty{display:none}.mt .qui svg{width:20px;height:20px;flex:none;fill:#fff3d6;stroke:#2a1710;stroke-width:2.5}
  .mt .mot{margin-top:6px;font-size:15px;text-wrap:balance}.mt .delai{margin-top:2px;font-size:13px}
  .mt .plein{position:absolute;left:50%;bottom:10px;translate:-50% 0;min-height:44px;padding:0 14px;border:3px solid #2a1710;border-radius:14px;background:#fff3d6;color:inherit;font:inherit;font-size:14px}
  .mt .aire{position:absolute;left:0;top:0;bottom:0;width:50%}
  .mt .base,.mt .pouce{position:absolute;border-radius:50%;translate:-50% -50%;pointer-events:none}
  .mt .base{left:20%;top:62%;width:132px;height:132px;border:4px solid #2a1710;background:rgba(42,23,16,.16)}
  .mt .pouce{left:20%;top:62%;width:64px;height:64px;border:4px solid #2a1710;background:var(--c);box-shadow:0 5px 0 #2a1710}
  .mt .b{position:absolute;display:grid;place-content:center;text-align:center;border:4px solid #2a1710;background:#fff3d6;box-shadow:0 6px 0 #2a1710;pointer-events:none}
  .mt .b b{font:400 24px/1 Titre,Impact,sans-serif}.mt .b small{display:block;font-size:13px;line-height:1.1;padding:0 4px;margin-top:3px;max-width:96px;text-wrap:balance}.mt .b small:empty{display:none}
  .mt .b.on{background:var(--c);box-shadow:none;margin-top:6px}
  .mt .bas,.mt .droite,.mt .gauche,.mt .haut{--t:clamp(62px,21vh,84px);width:var(--t);height:var(--t);border-radius:50%;translate:-50% -50%;left:76%;top:62%}
  .mt.complet .b small{font-size:12px;margin-top:2px;padding:0 1px}.mt.complet .b b{font-size:20px}.mt.complet .bas{top:calc(62% + var(--t)*.98)}.mt.complet .haut{top:calc(62% - var(--t)*.98)}.mt.complet .gauche{left:calc(76% - var(--t)*.98)}.mt.complet .droite{left:calc(76% + var(--t)*.98)}
  .mt.simple .bas{--t:clamp(96px,34vh,124px);left:70%;top:68%;background:#ffc93c}.mt.simple .droite{--t:clamp(84px,30vh,108px);left:88%;top:50%}.mt.simple .bas.on{background:var(--c)}
  .mt .l1,.mt .l2,.mt .r1,.mt .r2{top:10px;height:clamp(46px,16vh,62px);width:15%;border-radius:16px}.mt .l1{left:17%}.mt .l2{left:1%}.mt .r1{right:17%}.mt .r2{right:1%}
  .mt.simple .r1{right:2%;width:30%}
  .mt .l3,.mt .r3{bottom:12px;width:80px;height:48px;border-radius:14px}.mt .l3{left:12px}.mt .r3{right:12px}.mt .l3 b,.mt .r3 b{font-size:18px}
  .mt .pause{left:50%;translate:-50% 0;top:44%;width:92px;height:46px;border-radius:14px}.mt .pause b{font:inherit;font-size:16px}
  .mt.simple .c{display:none}
  @media (orientation:portrait){.mt header{top:16px;width:92%}.mt .pause{top:128px}.mt .l1,.mt .l2,.mt .r1,.mt .r2{top:200px;width:22%}.mt .l1{left:26%}.mt .r1{right:26%}.mt.simple .r1{width:46%}.mt .plein{bottom:14px}
    .mt .bas,.mt .droite,.mt .gauche,.mt .haut{--t:min(16vw,70px);left:75%}.mt.simple .bas{--t:min(27vw,120px);left:68%;top:70%}.mt.simple .droite{--t:min(24vw,104px);left:84%;top:55%}.mt .base,.mt .pouce{left:24%}
    .mt .l3{bottom:72px}.mt .r3{bottom:72px}}
  .mt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden;background:#d8b06a}.mt.ecran iframe{visibility:visible}
  .mt .seul{position:absolute;inset:0;display:grid;place-content:center;gap:12px;justify-items:center;padding:24px;text-align:center;background:#d8b06a;font-size:18px}.mt .seul[hidden]{display:none}
  .mt .seul b{font:400 38px/1.05 Titre,Impact,sans-serif}.mt .seul p{margin:0;max-width:34ch}`;
  document.head.append(style);
  const m = document.createElement('div'); m.className = 'mt simple';
  m.innerHTML = `<div class="aire"></div><div class="base"></div><div class="pouce"></div>${BOUTONS.map(([i, n, c, x]) => `<div class="b ${c}${x ? ' c' : ''}" data-i="${i}"><b>${n}</b><small></small></div>`).join('')}<header><div class="qui"></div><div class="mot"></div><div class="delai"></div></header><button type="button" class="plein" hidden>Plein écran</button><div class="seul"><b>Manette Kayou</b><p>Connexion…</p></div>`;
  racine.append(m);
  const $ = (s) => m.querySelector(s), aire = $('.aire'), base = $('.base'), pouce = $('.pouce'), RAYON = 56;
  const touches = [...m.querySelectorAll('.b')].map((e) => ({ e, i: +e.dataset.i, face: /\b(bas|droite|gauche|haut)\b/.test(e.className) }));

  const recents = Array(12).fill(-1e9), etat = { x: 0, y: 0, b: 0, f: 0, c: Array(12).fill(0) }, doigts = new Map(); // doigt -> 'stick' ou bouton
  let room = null, hote = null, origine = null, sale = true, envois = 0, q = 0, delai = null;
  let cle = ''; try { cle = localStorage.getItem('kayou.telephone') || ''; if (!cle) localStorage.setItem('kayou.telephone', cle = Math.random().toString(36).slice(2, 12)); } catch { cle = Math.random().toString(36).slice(2, 12); }
  function appliquer() {
    let b = etat.f; for (const v of doigts.values()) if (v && v !== 'stick') b |= 1 << v.i;
    for (const t of touches) { const v = !!((b >> t.i) & 1), avant = !!((etat.b >> t.i) & 1); if (v && !avant) { etat.c[t.i] += 1; recents[t.i] = performance.now(); try { navigator.vibrate?.(8); } catch { /* sans */ } } if (v !== avant) t.e.classList.toggle('on', v); }
    if (b !== etat.b) { etat.b = b; sale = true; }
    envoyer();
  }
  function proche(x, y, marge, faces) {
    let mieux = null, note = Infinity;
    for (const t of touches) { if (faces && !t.face) continue; const r = t.e.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < note) { note = d; mieux = t; } }
    return note <= marge ? mieux : null;
  }
  const poser = (e, x, y) => { e.style.left = `${x}px`; e.style.top = `${y}px`; };
  function stick(x, y) {
    let dx = x - origine.x, dy = y - origine.y; const d = Math.hypot(dx, dy);
    if (d > RAYON) { const k = (d - RAYON) / d; origine.x += dx * k; origine.y += dy * k; dx = x - origine.x; dy = y - origine.y; } // le centre suit le pouce : demi-tour immédiat
    poser(base, origine.x, origine.y); poser(pouce, origine.x + dx, origine.y + dy);
    const a = Math.round(dx / RAYON * 50) / 50, b = Math.round(dy / RAYON * 50) / 50; if (a !== etat.x || b !== etat.y) { etat.x = a; etat.y = b; sale = true; }
  }
  function lacherStick() { origine = null; for (const e of [base, pouce]) { e.style.left = ''; e.style.top = ''; } if (etat.x || etat.y) { etat.x = etat.y = 0; sale = true; } }
  m.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; e.preventDefault(); const x = e.clientX, y = e.clientY, t = proche(x, y, 14);
    if (t) doigts.set(e.pointerId, t);
    else if (x < innerWidth / 2) { if (![...doigts.values()].includes('stick')) { doigts.set(e.pointerId, 'stick'); origine = { x, y }; stick(x, y); } }
    else doigts.set(e.pointerId, proche(x, y, 70, true));
    try { m.setPointerCapture(e.pointerId); } catch { /* déjà relâché */ }
    appliquer();
  });
  m.addEventListener('pointermove', (e) => {
    if (!doigts.has(e.pointerId)) return; const v = doigts.get(e.pointerId);
    if (v === 'stick') { stick(e.clientX, e.clientY); envoyer(); } else if (!v || v.face) { doigts.set(e.pointerId, proche(e.clientX, e.clientY, 70, true)); appliquer(); }
  });
  const fin = (e) => { if (!doigts.has(e.pointerId)) return; if (doigts.get(e.pointerId) === 'stick') lacherStick(); doigts.delete(e.pointerId); appliquer(); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(t, fin);
  for (const t of ['contextmenu', 'touchstart', 'touchmove', 'gesturestart', 'dblclick']) m.addEventListener(t, (e) => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });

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
    const moi = room.peers().find((p) => p.sameTab)?.peer, d = hote.presence, complet = d.mode === 'complet', place = d.places?.[moi];
    m.classList.toggle('complet', complet); m.classList.toggle('simple', !complet);
    montrerCadre(String(place?.ecran || (cadre && d.ecran === cadre.page ? d.ecran : '')), !!place?.vu); // une coupure cache la vue du jeu sans la recharger
    const noms = d.noms || {}; for (const x of touches) { const s = x.e.querySelector('small'), v = String(noms[x.i] || '').slice(0, 26); if (s.textContent !== v) s.textContent = v; }
    m.querySelector('[data-i="5"] b').textContent = complet ? 'R1' : 'Gâchette';
    const couleur = /^#[0-9a-f]{6}$/i.test(place?.couleur) ? place.couleur : '#c4552b'; m.style.setProperty('--c', couleur);
    const qui = $('.qui'); qui.innerHTML = place ? (FORMES[place.symbole] ? `<svg viewBox="0 0 24 24">${FORMES[place.symbole]}</svg>` : '') : ''; if (place) qui.append(String(place.nom || '').slice(0, 10));
    $('.mot').textContent = place ? String(d.titre || '').slice(0, 40) : String(d.consigne || 'Appuie sur A pour rejoindre').slice(0, 60);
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
