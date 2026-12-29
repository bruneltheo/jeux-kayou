/* Le téléphone : mon dino vu de derrière, le pouce gauche pour tourner, trois boutons à droite.
   La course se passe sur l'ordinateur ; ici on lisse ses relevés, et on lui dit ce que font les doigts.
   Reçoit { type: 'kayou:message', m }. Envoie 'kayou:ecranPret', 'kayou:versJeu' et 'kayou:manette'. */
(() => {
  const $ = s => document.querySelector(s), tel = $('#tel'), borne = (v, a, b) => v < a ? a : v > b ? b : v, maintenant = () => performance.now(), ecrit = (e, t) => { if (e.textContent !== t) e.textContent = t; }, place = r => r === 1 ? '1er' : `${r}e`;
  const hote = window.parent !== window ? window.parent : null, poster = d => hote && hote.postMessage(d, '*'), versJeu = m => poster({ type: 'kayou:versJeu', m }), lit = k => { try { return localStorage.getItem(k); } catch { return null; } }, garde = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sans mémoire */ } };
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; Vue.ouvrir($('#scene'), calme, true); if (Vue.actif) Vue.regle(1);
  let sit = null, moi = -1, piste = null, miroir = null, fiches = [], releves = [], dernierR = 0, pas = 45, tete = 0, joue = false, compte = 0, pause = false, cine = false, vus = new Set(), choixN = null, pretN = false, attendN = 0;
  const fiche = no => fiches.find(f => f.no === no), partie = { fiche: no => { const f = fiche(no); return f && { no, look: f.l, signe: f.s }; }, couleur: j => fiche(j.no).c }, nom = no => fiche(no)?.n || '';

  /* ---------- L'écran, toujours en largeur : tenu droit, tout est tourné ---------- */
  let debout = false, L = 1, H = 1; function taille() { const l = innerWidth, h = innerHeight; debout = h > l; L = debout ? h : l; H = debout ? l : h; tel.style.width = L + 'px'; tel.style.height = H + 'px'; tel.style.transform = debout ? `translate(${l}px,0) rotate(90deg)` : ''; if (Vue.actif) { Vue.monde.L = 0; Vue.taille(L, H); Vue.monde.rendu.setPixelRatio(Math.min(devicePixelRatio || 1, [1.6, 1.5, 1][Vue.monde.qualite])); Vue.monde.rendu.setSize(L, H, false); } }
  addEventListener('resize', taille); taille(); const point = e => debout ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

  /* ---------- Les doigts ---------- */
  const zone = $('#zoneG'), manche = $('#manche'), bouton = $('#manche i'), touches = [...document.querySelectorAll('.b')].map(e => ({ e, n: +e.dataset.b })), doigts = new Map(), clavier = new Set(); let pouce = null, brut = 0, volant = 0, dit = null, ditT = 0, tenus = '', tenusT = 0;
  const tenu = n => [...doigts.values()].some(t => t && t.n === n) || clavier.has(n);
  function proche(x, y) { const r0 = tel.getBoundingClientRect(); void r0; let m = null, e = 90; for (const t of touches) { const l = t.e.offsetWidth / 2, d = Math.hypot(x - t.e.offsetLeft - l, y - t.e.offsetTop - l) - l; if (d < e) { e = d; m = t; } } return m; }
  const lever = () => { pouce = null; brut = 0; doigts.clear(); clavier.clear(); manche.style.left = manche.style.top = ''; bouton.style.transform = ''; manette(); };
  $('#course').addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return; e.preventDefault(); const [x, y] = point(e); try { $('#course').setPointerCapture(e.pointerId); } catch { /* déjà levé */ }
    if (x < L / 2) { if (!pouce) { pouce = { id: e.pointerId, x }; manche.style.left = x + 'px'; manche.style.top = y + 'px'; } } else { doigts.set(e.pointerId, proche(x, y)); vibre(8); manette(); }
  });
  $('#course').addEventListener('pointermove', e => {
    const [x, y] = point(e); if (pouce && pouce.id === e.pointerId) { let q = (x - pouce.x) / 56; if (Math.abs(q) > 1.2) { pouce.x = x - Math.sign(q) * 56 * 1.2; manche.style.left = pouce.x + 'px'; } brut = borne(q, -1, 1); bouton.style.transform = `translateX(${brut * 44}px)`; } // le centre suit le pouce : on contre-braque tout de suite
    else if (doigts.has(e.pointerId)) { const t = proche(x, y); if (t !== doigts.get(e.pointerId)) { doigts.set(e.pointerId, t); manette(); } }
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('#course').addEventListener(n, e => { if (pouce && pouce.id === e.pointerId) { pouce = null; brut = 0; bouton.style.transform = ''; manche.style.left = manche.style.top = ''; } else if (doigts.delete(e.pointerId)) manette(); });
  const CLES = { Space: 0, KeyE: 1, ShiftLeft: 5, KeyA: 5 }, fleches = new Set(); addEventListener('keydown', e => { if (e.code in CLES) clavier.add(CLES[e.code]); fleches.add(e.code); manette(); }); addEventListener('keyup', e => { if (e.code in CLES) clavier.delete(CLES[e.code]); fleches.delete(e.code); manette(); });
  function manette(force) { const b = [0, 1, 5].filter(tenu); if (pauseT > maintenant()) b.push(9); for (const t of touches) t.e.classList.toggle('on', tenu(t.n)); const s = b.join(); if (s === tenus && !force) return; tenus = s; tenusT = maintenant(); poster({ type: 'kayou:manette', x: 0, y: 0, b }); }
  const VUES = { derriere: 'Dos', fps: 'FPS', haut: 'Haut' }; let vue = lit('speeddino.vue') in VUES ? lit('speeddino.vue') : 'derriere'; const changerVue = v => { vue = v; Vue.vue = v; $('#vue').textContent = VUES[v]; }; changerVue(vue); // la vue, au choix
  $('#vue').addEventListener('click', () => { const l = Object.keys(VUES); changerVue(l[(l.indexOf(vue) + 1) % l.length]); garde('speeddino.vue', vue); });
  let pauseT = 0; $('#pause').addEventListener('click', () => { pauseT = maintenant() + 120; manette(); setTimeout(manette, 140); });
  function piloter(dt) {
    const k = (fleches.has('ArrowRight') ? 1 : 0) - (fleches.has('ArrowLeft') ? 1 : 0) || brut, but = Math.sign(k) * Math.abs(k) ** 1.35; volant += (but - volant) * Math.min(1, dt * 22); if (Math.abs(volant) < 0.01) volant = 0; const v = Math.round(volant * 50) / 50, t = maintenant();
    if (v !== dit && t - ditT > 28 || t - ditT > (v ? 180 : 900)) { dit = v; ditT = t; versJeu({ v }); } if (tenus && t - tenusT > 200) manette(true);
  }
  addEventListener('blur', lever); document.addEventListener('visibilitychange', () => { lever(); if (!document.hidden) veille(); }); for (const n of ['contextmenu', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  const vibre = q => { try { navigator.vibrate?.(q); } catch { /* sans */ } }, veille = async () => { try { await navigator.wakeLock?.request('screen'); } catch { /* sans */ } };
  function pleinEcran() { const e = document.documentElement; if (e.requestFullscreen && !document.fullscreenElement) e.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); veille(); }

  /* ---------- Ce que dit l'ordinateur ---------- */
  function recevoir(m) {
    if (!m || typeof m !== 'object') return; if (m.k === 'situation') { situer(m); return; }
    if (!sit || m.n !== sit.n) { if (maintenant() - attendN > 300) { attendN = maintenant(); versJeu({ pret: 1 }); } return; } // une situation perdue en route : on la redemande
    if (m.k === 'choix') { fiches.forEach((f, i) => { f.d = m.d[i]; f.p = m.p[i]; }); choix(m.r); } else if (m.k === 'attend') $('#suite').hidden = !(sit.etat === 'entre' && m.r);
    else if (m.k === 'e' && miroir) {
      const t = maintenant(); compte = m.c; pause = !!m.p; if (!cine && m.z) lever(); cine = !!m.z; const der = releves[releves.length - 1]; if (der && m.t < der.t) return; if (!der || m.t > der.t) { if (der) pas += (borne(t - dernierR, 16, 300) - pas) * 0.08; releves.push(m); if (releves.length > 12) releves.shift(); dernierR = t; if (releves.length === 1) tete = m.t; } else releves[releves.length - 1] = m;
      for (const e of m.v || []) if (!vus.has(e[0])) { vus.add(e[0]); if (vus.size > 300) vus = new Set([...vus].slice(-150)); evenement(e); }
    }
  }
  /* Charger le circuit et dessiner une première image pendant qu'on choisit : le départ ne fige plus */
  let prepT = 0; function preparer(id) { clearTimeout(prepT); prepT = setTimeout(() => { if (!Vue.actif || joue) return; if (!piste || piste.id !== id) piste = new Piste(CIRCUITS.find(c => c.id === id)); Vue.sansCoureurs(); Vue.charger(piste); const c = new Course(piste, fiches.map(f => ({ no: f.no, dino: f.d, equipe: f.no, robot: true })), {}), m = new Releve.Miroir(piste, fiches.map(f => ({ no: f.no, dino: f.d })), 3, true), r = Releve.prendre(c); m.poser(r, r, 1); Vue.dessine({ dt: 0.016, course: m, partie, etat: 'course', moi: m.js.find(j => j.no === moi) }); prets.push(id); }, 350); }
  const prets = [];
  function situer(m) {
    const redite = sit && sit.n === m.n && sit.etat === m.etat && sit.moi === m.moi; if (redite && m.etat !== 'choix') return; // déjà reçu : ne rien recommencer
    sit = m; moi = m.moi; fiches = m.J; const f = fiche(moi); if (f) tel.style.setProperty('--c', f.c); if (redite) { fiches.forEach(q => q.p = q.r); choix(); return; } /* garder le dino que le doigt vient de choisir */ releves = []; vus = new Set(); lever(); joue = false; choixN = null;
    if (m.etat === 'choix') { pretN = !!f.p; choix(); } if (m.etat === 'course') { clearTimeout(prepT); if (!piste || piste.id !== m.circuit) piste = new Piste(CIRCUITS.find(c => c.id === m.circuit)); miroir = new Releve.Miroir(piste, fiches.map(q => ({ no: q.no, dino: q.d })), m.tours, !!m.objets); if (Vue.actif) { Vue.sansCoureurs(); Vue.charger(piste); } fond = null; joue = true; pas = 45; }
    if (m.suivant) preparer(m.suivant); if (m.res) { const r = m.res, fin = m.etat === 'fin'; ecrit($('#mot h1'), fin ? `${place(r.rang)}${m.total > 1 ? ' de la coupe' : ''}` : place(r.place)); ecrit($('#mot p'), fin ? `${r.pts} points en ${m.total} course${m.total > 1 ? 's' : ''}` : `+${r.gain} points, ${r.pts} en tout`); $('#suite').hidden = true; const c = $('#mot canvas'), g = c.getContext('2d'), im = Vue.portraitMonture(f.d, f.l, f.c, f.s); g.clearRect(0, 0, 440, 380); if (im) g.drawImage(im, 0, 0); c.hidden = !im; if (r.place === 1) vibre([60, 60, 160]); }
    $('#course').hidden = m.etat !== 'course'; $('#choix').hidden = m.etat !== 'choix'; $('#mot').hidden = !m.res;
  }
  const attendre = t => { $('#mot').hidden = false; ecrit($('#mot h1'), 'Speed Dino'); ecrit($('#mot p'), t); };
  $('#suite').addEventListener('click', () => { vibre(15); versJeu({ suite: 1, n: sit.n }); });

  /* ---------- Choisir son dino ---------- */
  const NOTES = [['vitesse', 'Vitesse'], ['accel', 'Accélération'], ['mania', 'Maniabilité'], ['poids', 'Force']]; let montre = -1; $('dl').innerHTML = NOTES.map(([, t]) => `<dt>${t}</dt><dd>${'<i></i>'.repeat(6)}</dd>`).join('');
  function choix(reste) {
    const f = fiche(moi); if (!f) return; choixN ??= f.d; const autres = fiches.filter(q => !q.r && q.no !== moi && !q.p).length, D = DINOS[choixN]; if (montre !== choixN) { montre = choixN; ecrit($('#fiche h1'), D.nom); ecrit($('#fiche p'), D.mot); document.querySelectorAll('dd').forEach((e, i) => [...e.children].forEach((b, k) => b.classList.toggle('p', k < D[NOTES[i][0]]))); const c = $('#photo canvas'), g = c.getContext('2d'), im = Vue.portraitMonture(choixN, f.l, f.c, f.s); g.clearRect(0, 0, 440, 380); if (im) g.drawImage(im, 0, 0); c.classList.remove('neuf'); void c.offsetWidth; c.classList.add('neuf'); }
    ecrit($('#ok'), pretN ? 'Prêt !' : 'C’est prêt !'); $('#ok').classList.toggle('fait', pretN); $('#avant').disabled = $('#apres').disabled = pretN; ecrit($('#note'), pretN ? autres ? `On attend ${autres} joueur${autres > 1 ? 's' : ''}` : 'C’est parti !' : reste && reste < 26 ? `Départ dans ${reste}` : '');
    if (!!f.p !== pretN || (f.d !== choixN && !pretN)) redire(); // l'ordinateur n'a pas encore entendu
  }
  let rediT = 0; function redire() { const t = maintenant(); if (t - rediT < 180) return; rediT = t; versJeu({ dino: choixN, ok: pretN ? 1 : 0, n: sit.n }); }
  const change = d => { if (pretN) return; choixN = (choixN + d + 8) % 8; vibre(10); rediT = 0; redire(); choix(); }; $('#avant').addEventListener('click', () => change(-1)); $('#apres').addEventListener('click', () => change(1)); $('#ok').addEventListener('click', () => { pretN = !pretN; vibre(25); pleinEcran(); rediT = 0; versJeu({ dino: choixN, ok: 0, n: sit.n }); redire(); choix(); });
  let glisse = null; $('#photo').addEventListener('pointerdown', e => glisse = point(e)[0]); $('#photo').addEventListener('pointerup', e => { if (glisse === null) return; const d = point(e)[0] - glisse; glisse = null; if (Math.abs(d) > 30) change(d < 0 ? 1 : -1); });

  /* ---------- Ce qui m'arrive ---------- */
  let alerteT = 0; function alerte(t, c = OS, d = 1.1) { const e = $('#alerte'); ecrit(e, t); e.style.color = c; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); alerteT = d; }
  function evenement([, n, x, z, no, par, q]) {
    const fx = Vue.fx, m = no === moi, p = par === moi, pres = miroir && (() => { const j = miroir.js.find(o => o.no === moi); return j && Math.hypot(j.x - x, j.z - z) < 45; })(); if (fx && pres) {
      if (n === 'choc') fx.eclate(x, 1, z, ['#fff3d6', '#ffc93c'], 7, 4, 0.16, 0.35); if (n === 'mur') fx.eclate(x, 0.6, z, ['#f3d9a8', '#c98d50', '#8a5a34'], 7, 4, 0.2, 0.4); if (n === 'percute') { fx.etoile(x, 2.6, z, '#ffc93c', 2.2); fx.onde(x, z, 3.2, '#fff3d6'); } if (n === 'oeuf') fx.eclate(x, 0.8, z, ['#fff3d6', '#f0382b', '#3f7bff', '#ffc91f'], 12, 4.5, 0.17, 0.5);
      if (n === 'assomme') fx.etoile(x, 2.4, z, '#ffffff', 2); if (n === 'glisse') fx.eclate(x, 0.5, z, ['#8a5630', '#7a4a26'], 14, 4, 0.22, 0.5); if (n === 'ecrase' || (n === 'utilise' && q === 'geant')) fx.onde(x, z, 4, '#a05aff'); if (n === 'boum') fx.boum(x, z, q); if (n === 'bouclier') fx.onde(x, z, 3, '#7ff0dc'); if (n === 'tope') fx.etoile(x, 2.6, z, '#a4cc4e', 1.7); if (n === 'propulse') fx.onde(x, z, 3, '#a4cc4e'); if (n === 'utilise' && q === 'cri') fx.onde(x, z, 9.5, '#ffc93c', 0.5);
      if (n === 'chute') { const l = piste.theme === 'volcan'; fx.eclate(x, 0.2, z, l ? ['#ff7a1c', '#ffd24a'] : ['#8fd8ff', '#ffffff'], 24, 7, 0.24, 0.8); } if (n === 'arrivee') fx.eclate(x, 1.5, z, ['#f0382b', '#3f7bff', '#ffc91f', '#3be02c', '#ff3fa8'], 34, 8, 0.22, 1.2);
      if (m && ['percute', 'assomme', 'ecrase', 'mur', 'chute'].includes(n)) fx.secousse = Math.max(fx.secousse || 0, n === 'mur' ? 0.12 : 0.28);
    }
    const J = '#ffc93c', R = '#ff9f86', V = '#cde8a6', B = '#9fe8ff', vol = typeof q === 'string';
    if (m) { const dit = { percute: [vol ? `${nom(par)} t’a chipé ton objet !` : `${nom(par)} te bouscule !`, R], assomme: ['Aïe !', R], glisse: ['BEURK !', '#d9a86a'], ecrase: [`${nom(par)} t’écrase !`, R], abeilles: ['Des abeilles ! Touche quelqu’un', J, 2], refile: ['On te refile les abeilles !', J, 2], bouclier: ['Protégé !', B], tope: ['Tope là !', V], propulse: [`${nom(par)} te pousse, fonce !`, V], coupe: ['Corde coupée !'], sillage: ['Aspiration !', B], chute: [piste.theme === 'volcan' ? 'AÏE ! CHAUD !' : 'PLOUF !', R], refus: ['Personne à viser'], arrivee: [q === 1 ? 'PREMIER !' : `Arrivé ${place(q)} !`, J, 3], tour: [q === sit.tours ? 'Dernier tour !' : `Tour ${q}`, OS, 1.4] }[n]; if (dit) alerte(...dit);
      const v = { choc: 30, mur: 40, percute: [60, 30, 60], assomme: [90, 40, 90], glisse: 180, ecrase: 300, abeilles: [40, 40, 40, 40, 40], refile: [40, 40, 40], bouclier: 60, tope: 40, propulse: 90, chute: 260, arrivee: [60, 60, 200], fleche: 45, elan: q ? 60 : 30, objet: 25, saut: 25, terre: 35, effraye: 90 }[n]; if (v) vibre(v); if (n === 'elan') faits.elan = true; if (n === 'objet') faits.oeuf = true; if (n === 'utilise') faits.objet = true; }
    else if (p) { if (n === 'percute') { alerte(vol ? `Objet volé à ${nom(no)} !` : `Bien tapé, ${nom(no)} !`, J); vibre(50); } if (n === 'chute') alerte(`${nom(no)} à l’eau !`.replace('à l’eau', piste.theme === 'volcan' ? 'au four' : 'à l’eau'), J); if (['assomme', 'ecrase', 'abeilles'].includes(n)) { alerte(`${nom(no)}, dans le mille !`, J); vibre(40); } if (n === 'refile') alerte(`Abeilles refilées à ${nom(no)} !`, J); if (n === 'tope') { alerte('Tope là !', V); vibre(40); } if (n === 'choc') vibre(30); if (n === 'utilise' && q === 'meteore') alerte('Attention là-haut !', R, 1.6); }
  }

  /* ---------- Les leçons : la première fois, chaque geste se valide en le faisant ---------- */
  const faits = {}; let lecon = lit('speeddino.lecons') ? 9 : 0, leconT = 0; const LECONS = [['Glisse ton pouce gauche pour tourner', () => Math.abs(volant) > 0.4], ['Dans un virage, garde Déraper, puis lâche : tu bondis', () => faits.elan], ['Attrape un œuf pour avoir un objet', () => faits.oeuf], ['Appuie sur Objet pour t’en servir', () => faits.objet], ['Tout près d’un autre : Épaule, et tu lui voles son objet', () => tenu(1)]];
  function apprendre(dt) { const e = $('#lecon'), l = LECONS[lecon]; e.hidden = !l || compte > 0 || cine; if (e.hidden) return; ecrit(e, l[0]); leconT += dt; if (leconT > 1.2 && l[1]() || leconT > 13) { leconT = 0; lecon++; if (lecon >= LECONS.length) garde('speeddino.lecons', '1'); } }

  /* ---------- La petite carte ---------- */
  let fond = null; const carte = $('#carte'), gc = carte.getContext('2d'); function dessinerCarte() {
    const X = x => (x + TERRAIN.x) * 2, Y = z => (z + TERRAIN.z) * 2; if (!fond) { fond = document.createElement('canvas'); fond.width = 228; fond.height = 136; const g = fond.getContext('2d'); g.lineJoin = g.lineCap = 'round'; for (const [l, c] of [[17, '#2a1710'], [10, '#fff3d6']]) for (const [liste, ferme] of [[piste.p.slice(0, piste.N), true], ...piste.branches.map(b => [b, false])]) { g.beginPath(); liste.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.z)) : g.moveTo(X(p.x), Y(p.z))); if (ferme) g.closePath(); g.lineWidth = ferme ? l : l - 3; g.strokeStyle = c; g.stroke(); } }
    gc.clearRect(0, 0, 228, 136); gc.drawImage(fond, 0, 0); for (const j of [...miroir.js].sort((a, b) => (a.no === moi) - (b.no === moi))) { const r = j.no === moi ? 9 : 6; gc.beginPath(); gc.arc(X(j.x), Y(j.z), r + 3, 0, 7); gc.fillStyle = j.no === moi ? '#fff' : '#2a1710'; gc.fill(); gc.beginPath(); gc.arc(X(j.x), Y(j.z), r, 0, 7); gc.fillStyle = fiche(j.no).c; gc.fill(); }
  }

  /* ---------- Chaque image ---------- */
  let cache = false; // la manette normale est affichée par-dessus : ne rien dessiner
  let avant = 0, hudT = 0, fixe = false; const imO = $('#objet canvas').getContext('2d'); let imN = null;
  function image(ms) {
    requestAnimationFrame(image); if (cache) { avant = ms; return; } const dt = borne((ms - avant) / 1000, 0, 0.1); if (avant && !fixe) { const q = Vue.actif && Vue.monde.qualite; Vue.mesure(ms - avant); if (Vue.actif && Vue.monde.qualite !== q) taille(); } avant = ms; avancer(dt);
  }
  function avancer(dt) {
    piloter(dt); if (!joue || !releves.length) return; const der = releves[releves.length - 1], retard = borne(pas * 1.25, 40, 260) / 1000, cible = Math.min(der.t + 0.06, der.t + borne((maintenant() - dernierR) / 1000, 0, 0.35) - retard + (pas > 90 ? 0 : 0.012)); // un peu derrière le dernier relevé, pour glisser sans à-coups
    const bouge = !pause && !cine && compte <= 0; if (bouge) tete += dt; const e = cible - tete; if (Math.abs(e) > 0.4) tete = cible; else tete += e * Math.min(1, dt * 5); miroir.poser(...Releve.aHeure(releves, tete)); const j = miroir.js.find(q => q.no === moi); if (!j) return;
    Vue.dessine({ dt: pause ? 0 : dt, course: miroir, partie, etat: 'course', moi: j, penche: volant }); if ((alerteT -= dt) <= 0) ecrit($('#alerte'), j.envers > 0.5 ? 'Demi-tour !' : ''); apprendre(dt);
    if ((hudT -= dt) > 0) return; hudT = 0.08; ecrit($('#rang b'), place(j.rang)); $('#rang').classList.toggle('un', j.rang === 1); ecrit($('#rang span'), j.fini ? 'Arrivé' : miroir.finT >= 0 ? `Plus que ${miroir.finT} s` : `Tour ${borne(j.tour + 1, 1, sit.tours)}/${sit.tours}`); dessinerCarte();
    ecrit($('#compte'), pause ? 'Pause' : cine ? 'Regarde l’arrivée !' : compte > 3 ? '' : compte > 0 ? String(Math.ceil(compte)) : miroir.t < 0.8 ? 'Fonce !' : ''); $('#compte').style.fontSize = cine || pause ? '54px' : ''; if (compte > 0 && !releves.v) alerteT = 0;
    const o = j.objet || (j.tirage ? Releve.NOMS[Math.floor(maintenant() / 70) % Releve.NOMS.length] : null); $('#objet').classList.toggle('plein', !!o); if (o !== imN) { imN = o; imO.clearRect(0, 0, 128, 128); const im = o && Vue.image(o); if (im) imO.drawImage(im, 0, 0); }
    $('#deraper i').style.height = `${borne((j.charge || 0) / 1.6, 0, 1) * 100}%`; $('#deraper').classList.toggle('fort', j.charge > 1.6); $('#epaule').classList.toggle('attend', j.coupT > 0);
  }
  addEventListener('message', e => { if (!hote || e.source !== hote || !e.data) return; if (e.data.type === 'kayou:message') recevoir(e.data.m); else if (e.data.type === 'kayou:vu') { cache = e.data.vu === false; lever(); if (e.data.vu) veille(); } });
  window.dinotel = { recevoir, avancer, get etat() { return { prets, sit, moi, miroir, volant, tete, pas, compte, releves, lecon, pretN, choixN }; }, fixe() { fixe = true; }, sansLecon() { lecon = 9; } };
  attendre('La course se prépare sur l’ordinateur.'); Promise.race([Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { requestAnimationFrame(image); poster({ type: 'kayou:ecranPret' }); versJeu({ pret: 1 }); });
})();
