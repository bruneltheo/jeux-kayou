/* Écrans, joueurs, boucle de jeu et branchement dans la plateforme. */
(() => {
  const toile = document.getElementById('jeu'), vue = document.getElementById('vue'), S3 = Scene3, MAX = 8, COMBLER = [0, 2, 3, 4, 5, 6, 7, 8], TENIR = 0.8, PAS = 1 / 60;
  ctx = toile.getContext('2d');
  const NOMS_TOUCHES = { 'clavier:1': ['Espace', 'E', 'A'], 'clavier:2': ['Entrée', 'Maj', '!'], 'clavier:3': ['U', 'O', 'P'], 'clavier:4': ['0', '.', '+'] };
  const COULEURS = Kayou3D.JOUEURS.map(c => c.toUpperCase());
  const entrees = window.Manettes || creerEntrees();
  let dernierGel = -9, sansImage = false, couche3 = null, enPanne = false, ech = 1, ox = 0, oy = 0, etat = 'salon', T = 0, avant = 0, reste = 0, fixe = false;
  let joueurs = [], robotsFixes = null, combler = 4, mode = 'ensemble', equipesRobots = {}, repartition = null, defi = 'normal', voyage = 'normal', vue3 = 'cote', vueChoix = 'auto', jeu = 'parcours', regleB = '3', choixT = 0, tableau = [], partie = null, fiches = [], finT = 0, pause = null, options = null, reglage = null, dist = 0, secousse = 0, arret = 0, banniere = null, message = null, messageT = 0;
  let gele = false, parts = [], textes = [], tenue = 0, bloque = new Set(), zones = [], souris = { x: -1, y: -1 }, record = 0, nouveauRecord = false, plateforme = false, ondes = [], eclair = 0, chaud = [];
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { vueChoix = localStorage.getItem('ptero.vue2') || 'auto'; if (localStorage.getItem('ptero.jeu') === 'battle') jeu = 'battle'; } catch (e) { /* stockage indisponible */ }
  try { record = +localStorage.getItem('ptero.record') || 0; } catch (e) { /* stockage indisponible */ }
  const prevenir = (type, d) => { if (plateforme && window.parent !== window) window.parent.postMessage({ type: `kayou:${type}`, jeu: 'ptero-squad', ...d }, '*'); };

  try { S3.creer(vue); } catch (e) { const d = document.createElement('p'); d.textContent = 'La 3D est coupée dans ce navigateur. Active l’accélération graphique dans ses réglages, puis recharge la page.'; d.style.cssText = 'position:fixed;inset:35% 10% auto;text-align:center;font:800 26px Texte,sans-serif;color:#FFF3D6'; document.body.append(d); throw e; }
  /* La 3D occupe le cadre 16/9 ; la couche 2D couvre toute la fenêtre. Les deux gardent le même repère de 1600 sur 900. */
  function taille() { const d = Math.min(1.75, devicePixelRatio || 1), l = innerWidth, h = innerHeight, k = Math.min(l / 1600, h / 900); ech = k * d; toile.width = l * d; toile.height = h * d; ox = (l * d - 1600 * ech) / 2; oy = (h * d - 900 * ech) / 2; Object.assign(vue.style, { left: ox / d + 'px', top: oy / d + 'px', width: 1600 * k + 'px', height: 900 * k + 'px' }); S3.taille(1600 * k, 900 * k); }
  addEventListener('resize', taille); taille();
  const pos = e => { const r = toile.getBoundingClientRect(), d = toile.width / r.width; return { x: ((e.clientX - r.left) * d - ox) / ech, y: ((e.clientY - r.top) * d - oy) / ech }; };
  const dedans = z => souris.x > z.x && souris.x < z.x + z.l && souris.y > z.y && souris.y < z.y + z.h;
  toile.addEventListener('pointermove', e => { souris = pos(e); toile.style.cursor = zones.some(dedans) ? 'pointer' : 'default'; });
  toile.addEventListener('pointerdown', e => { Son.reveiller(); window.focus(); souris = pos(e); const z = zones.filter(dedans).pop(); if (z) { Son.jouer('menu'); z.f(); } });
  addEventListener('keydown', e => { Son.reveiller(); if (plateforme || e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === 'm' || e.key === 'M') Son.basculer(); if (e.key === 'f' || e.key === 'F') pleinEcran(); });
  addEventListener('blur', () => { if (etat === 'jeu' && !pause) mettrePause('Pause'); });
  function pleinEcran() { const non = () => dire('Pour le plein écran, clique sur le bouton ou appuie sur F11'); try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(non); } catch (e) { non(); } }
  function dire(t) { message = t; messageT = 3.5; }
  function mettrePause(titre, detail, muet) { if (etat !== 'jeu' || pause) return; pause = { titre: titre || 'Pause', detail, i: 0 }; toutBloquer(); Son.musique(false); if (!muet) prevenir('pause'); }
  function reprendre(muet) { gele = false; Son.geler(false); if (!pause) return; pause = null; toutBloquer(); if (muet !== true) prevenir('reprise'); }
  const toutBloquer = () => { for (const s of entrees.sources) bloque.add(s.id); tenue = 0; };

  /* ---------- Participants ---------- */
  const NOMS_EQ = ['rouge', 'bleue', 'jaune', 'violette'], MODES = { ensemble: 'tous ensemble', equipes: 'en équipes', solo: 'chacun pour soi' }, DEFIS_NOMS = { tranquille: 'tranquille', normal: 'normal', costaud: 'costaud' }, VOYAGES = { court: '4 époques, 4 minutes', normal: '6 époques, 6 minutes' }, JEUX = { parcours: 'Parcours', battle: 'Battle' }, REGLES = { 3: 'en 3 manches gagnées', 5: 'en 5 manches gagnées', chrono: '2 minutes, le plus de KO' };
  const VUES = { auto: 'automatique', cote: 'de côté', haut: 'du haut' }, garder = (k, v) => { if (!plateforme) try { localStorage.setItem('ptero.' + k, v); } catch (e) { /* stockage indisponible */ } };
  /* Automatique : Parcours de côté, Battle du haut */
  const poserVue = () => { vue3 = vueChoix === 'auto' || !VUES[vueChoix] ? (jeu === 'battle' ? 'haut' : 'cote') : vueChoix; if (partie) partie.haut = vue3 === 'haut'; };
  const changerVue = d => { if (partie) vueChoix = vue3 === 'haut' ? 'cote' : 'haut'; else vueChoix = tourner1(VUES, vueChoix, d); poserVue(); garder('vue2', vueChoix); }, changerJeu = () => { jeu = jeu === 'battle' ? 'parcours' : 'battle'; garder('jeu', jeu); poserVue(); };
  const modeReel = () => jeu === 'battle' && mode === 'ensemble' ? 'solo' : mode, changerMode = d => { do mode = tourner1(MODES, mode, d); while (jeu === 'battle' && mode === 'ensemble'); };
  const tourner1 = (o, v, d) => { const k = Object.keys(o); return k[(k.indexOf(v) + (d || 1) + k.length) % k.length]; };
  const signe = j => j.signe ?? j.no, couleurDe = j => mode === 'equipes' ? EQUIPES[j.equipe].c : j.couleur || COULEURS[signe(j)], fonce = c => mix(c, ENCRE, 0.48);
  const participants = () => joueurs.concat(robots()).sort((a, b) => a.no - b.no), nbEquipe = e => joueurs.filter(j => j.equipe === e).length, nomJ = j => j.nom || (j.robot ? `Robot ${j.no + 1}` : 'J' + (j.no + 1));
  const changerEquipe = (j, d) => { const e = (j.equipe + d + 4) % 4; if (j.robot) { robots().forEach(r => equipesRobots[r.no] = r.equipe); equipesRobots[j.no] = e; } else j.equipe = e; };
  function resume() { if (mode !== 'equipes') return MODES[modeReel()]; const t = [0, 1, 2, 3].map(e => participants().filter(j => j.equipe === e).length).filter(Boolean); return t.length < 2 ? 'une seule équipe' : t.join(' contre '); }
  const lookLibre = () => [0, 1, 2, 3, 4, 5, 6, 7].find(i => !joueurs.some(j => j.look === i)) || 0;
  function nomSource(s) { const m = entrees.sources.filter(o => o.type === 'manette' && o.nom === s.nom); return m.length > 1 ? `${s.nom} ${m.indexOf(s) + 1}` : s.nom; }
  function rejoindre(s) {
    if (joueurs.length >= MAX) { dire('La partie est complète : 8 joueurs maximum'); return; } let no = 0; while (joueurs.some(j => j.no === no)) no++;
    joueurs.push({ no, app: s.id, type: s.type, nomApp: nomSource(s), look: lookLibre(), equipe: equipesRobots[no] ?? (nbEquipe(0) <= nbEquipe(1) ? 0 : 1), absent: 0 }); joueurs.sort((p, q) => p.no - q.no); bloque.add(s.id); Son.jouer('rejoint'); entrees.vibrer(s.id, 0.4, 120);
  }
  const partir = j => { joueurs = joueurs.filter(k => k !== j); Son.jouer('vide'); };
  function robots() {
    const liste = Array.isArray(robotsFixes) ? robotsFixes : [], r = [], pris = joueurs.map(j => j.look), total = robotsFixes === null ? combler : Math.min(MAX, joueurs.length + (liste.length || +robotsFixes || 0));
    for (let no = 0; joueurs.length + r.length < total; no++) { if (joueurs.some(j => j.no === no)) continue; const v = liste[r.length] || {}, libre = l => l >= 0 && l < 8 && !pris.includes(l), look = libre(v.tete) ? v.tete : [0, 1, 2, 3, 4, 5, 6, 7].find(libre) || 0; pris.push(look); r.push({ no, robot: true, look, nom: v.nom && String(v.nom).slice(0, 12), signe: v.signe, couleur: v.couleur, equipe: robotsFixes === null ? equipesRobots[no] : [0, 1, 2, 3].includes(v.equipe) ? v.equipe : undefined }); }
    const nb = [0, 1, 2, 3].map(e => nbEquipe(e) + r.filter(j => j.equipe === e).length), eqs = [0, 1, 2, 3].filter(e => nb[e]); for (const e of [0, 1]) if (eqs.length < 2 && !eqs.includes(e)) eqs.push(e);
    for (const j of r) if (j.equipe === undefined) { j.equipe = eqs.slice().sort((a, b) => nb[a] - nb[b])[0]; nb[j.equipe]++; } return r;
  }
  /* ---------- Du salon au choix du ptéro, puis au vol ---------- */
  let dernierEsp = {};
  function lancer() {
    if (!joueurs.length) { dire('Il faut au moins un joueur : appuie sur le bouton du bas ou Espace'); return; }
    if (jeu === 'battle' && joueurs.length + robots().length < 2 && plateforme) robotsFixes = 1;
    fiches = participants().map(j => Object.create(j, { coul: { value: couleurDe(j) }, sig: { value: signe(j) }, esp: { value: j.look, writable: true } }));
    if (jeu === 'battle' && fiches.length < 2) { dire('Il faut au moins deux joueurs en Battle : ajoute des robots dans les options'); return; }
    if (jeu === 'battle' && mode === 'equipes' && new Set(fiches.map(j => j.equipe)).size < 2) { dire('Il faut deux équipes en Battle : change une équipe dans les options'); return; }
    poserVue(); const pris = []; for (const j of joueurs) { j.esp = j.esp ?? dernierEsp[j.app + j.look] ?? j.look; pris.push(j.esp); j.pret = false; j.bouge = 0; } for (const f of fiches) if (f.robot) { const l = [0, 1, 2, 3, 4, 5, 6, 7].filter(e => !pris.includes(e)); f.esp = choix(l.length ? l : [0, 1, 2, 3, 4, 5, 6, 7]); pris.push(f.esp); }
    options = repartition = pause = null; S3.oublier(); etat = 'choix'; choixT = 40; toutBloquer(); Son.jouer('rejoint');
  }
  /* Tous choisissent en même temps, chacun avec sa manette */
  function choisir(srcs, par, dt) {
    choixT -= dt; if (!plateforme && srcs.some(s => s.appui.pause)) { etat = 'salon'; toutBloquer(); return; }
    for (const j of joueurs) { j.bouge = Math.max(0, j.bouge - dt); const s = par(j.app); if (!s || j.remplace) continue; if (!s.action) bloque.delete(s.id); if (!j.pret && (s.appui.gauche || s.appui.droite)) { j.esp = (j.esp + (s.appui.droite ? 1 : 7)) % 8; j.bouge = 0.18; Son.jouer('menu'); } if (s.appui.action && !bloque.has(s.id) && !j.pret) valider(j); else if (s.appui.second) j.pret = false; }
    const attend = joueurs.filter(j => !j.pret && !j.remplace && (par(j.app) || !plateforme)); if (joueurs.some(j => j.pret) && choixT > 15) choixT = Math.min(choixT, 25); if (!attend.length) choixT = Math.min(choixT, 0.7); if (choixT <= 0) partirEnVol();
  }
  function valider(j) { j.pret = true; Son.jouer('pret'); entrees.vibrer(j.app, 0.4, 100); }
  function partirEnVol() {
    for (const f of fiches) if (!f.robot) { f.esp = joueurs.find(j => j.no === f.no).esp; dernierEsp[f.app + f.look] = f.esp; }
    const l = fiches.map(j => ({ no: j.no, robot: j.robot, esp: j.esp, equipe: modeReel() === 'solo' ? j.no : mode === 'ensemble' ? 0 : j.equipe })); partie = jeu === 'battle' ? new Battle(l, { mode: modeReel(), regle: regleB, defi, vue: vue3 }) : new Partie(l, { mode, defi, voyage, vue: vue3 });
    S3.oublier(); S3.chauffer(partie.ere, fiches, jeu === 'battle'); if (jeu === 'battle') S3.preparer(1e4); etat = 'jeu'; banniere = null; dist = 0; parts = []; textes = []; ondes = []; finT = 0; nouveauRecord = false; for (const j of joueurs) j.garde = {}; toutBloquer(); Son.jouer('bip'); reste = 0;
  }
  function versSalon() { if (plateforme) { prevenir('quitte'); mode = 'ensemble'; } plateforme = false; robotsFixes = null; etat = 'salon'; partie = null; pause = options = null; S3.oublier(); toutBloquer(); }
  const fiche = no => fiches.find(j => j.no === no);

  /* ---------- Menus parcourus à la manette, au clavier ou à la souris ---------- */
  const menuPause = () => [['Reprendre', reprendre], [`Vue : ${VUES[vue3]}`, changerVue, false, true], [Son.muet ? 'Remettre le son' : 'Couper le son', () => Son.basculer()], ['Plein écran', pleinEcran], ['Quitter la partie (maintenir)', versSalon, true]];
  const menuOptions = () => [
    [`Jeu : ${JEUX[jeu]}`, changerJeu, false, true], [`Mode : ${MODES[modeReel()]}`, changerMode, false, true], ...(mode !== 'equipes' ? [] : [[`Équipes : ${resume()}`, () => { repartition = { i: 0 }; toutBloquer(); }]]),
    [`${jeu === 'battle' ? 'Robots et dangers' : 'Difficulté'} : ${DEFIS_NOMS[defi]}`, d => defi = tourner1(DEFIS_NOMS, defi, d), false, true], jeu === 'battle' ? [`Battle : ${REGLES[regleB]}`, d => regleB = tourner1(REGLES, regleB, d), false, true] : [`Voyage : ${VOYAGES[voyage]}`, d => voyage = tourner1(VOYAGES, voyage, d), false, true], [`Vue : ${VUES[vueChoix]}`, changerVue, false, true],
    [combler ? `Robots : compléter à ${combler} joueurs` : 'Robots : aucun', d => combler = COMBLER[(COMBLER.indexOf(combler) + d + COMBLER.length) % COMBLER.length], false, true],
    [Son.muet ? 'Son : coupé' : 'Son : activé', () => Son.basculer(), false, true], ['Plein écran', pleinEcran], ...pads().map(p => [`Manette ${p.index + 1}, Joy-Con L et R : ${entrees.separee(p) ? 'séparés' : 'ensemble'}`, () => { entrees.separer(p, !entrees.separee(p)); toutBloquer(); }, false, true]), ['Régler une manette', () => { options = null; reglage = entrees.creerReglage(); }], ['Fermer', () => { options = null; toutBloquer(); }]];
  const pads = () => { try { return [...navigator.getGamepads()].filter(p => p && p.connected !== false && entrees.separable(p)).slice(0, 4); } catch (e) { return []; } };
  const menuEquipes = () => [...participants().map(j => [`${nomJ(j)} : équipe ${NOMS_EQ[j.equipe]}`, d => changerEquipe(j, d), false, true, EQUIPES[j.equipe].c]), ['Retour', () => { repartition = null; toutBloquer(); }]];
  function parcourir(m, liste, srcs, dt) {
    for (const s of srcs) { if (!s.action) bloque.delete(s.id); if (s.appui.bas || s.appui.haut) { m.i = (m.i + (s.appui.bas ? 1 : liste.length - 1)) % liste.length; tenue = 0; Son.jouer('menu'); } }
    m.i = Math.min(m.i, liste.length - 1); const [, f, tenir, reglable] = liste[m.i], prets = srcs.filter(s => s.action && !bloque.has(s.id));
    if (tenir) { if (prets.length) { tenue += dt; if (tenue > TENIR) { tenue = 0; f(); toutBloquer(); } } else tenue = 0; } else if (prets.length) { prets.forEach(s => bloque.add(s.id)); Son.jouer('menu'); f(1); } else if (reglable) for (const s of srcs) if (s.appui.gauche || s.appui.droite) { Son.jouer('menu'); f(s.appui.droite ? 1 : -1); break; }
  }
  function maintien(srcs, dt, f) { for (const s of srcs) if (!s.action) bloque.delete(s.id); if (srcs.some(s => s.action && !bloque.has(s.id))) { tenue += dt; if (tenue > TENIR) { tenue = 0; toutBloquer(); f(); } } else tenue = 0; }

  /* ---------- Une image ---------- */
  function tourner(ms) {
    requestAnimationFrame(tourner); const brut = (ms - avant) / 1000 || 0, dt = Math.min(0.1, brut); avant = ms; T += dt; messageT -= dt; if (!sansImage && !fixe && etat === 'jeu' && !pause && !gele && brut < 1) { S3.w.mesure(brut * 1000); leger = S3.w.qualite > 0; }
    try { etape(dt); if (!sansImage) { peindre3(dt); peindre(); } enPanne = false; } catch (e) { if (!enPanne) console.error(e); enPanne = (+enPanne || 0) + 1; if (enPanne === 90) parent.postMessage({ type: 'kayou:erreur' }, '*'); }
  }
  /* Les modèles de l'époque suivante se préparent pendant le voyage dans le temps, sans à-coup */
  function preparer() {
    if (sansImage) return; const e = partie ? partie.ere : 0, p = partie && partie.phase; if (partie && partie.battle) { if (partie.chauffe !== partie.manche) { partie.chauffe = partie.manche; S3.nettoyer(e, true); S3.chauffer(e, fiches, true); } S3.preparer(p === 'pret' ? 40 : 4); return; }
    if (partie && p === 'tunnel' && !partie.chauffe && partie.suivante !== null) { partie.chauffe = partie.suivante; S3.chauffer(partie.suivante, fiches); }
    if (partie && p === 'vagues' && partie.chauffe === e) { partie.chauffe = 0; S3.nettoyer(e); } S3.preparer(!partie || p === 'tunnel' || p === 'decollage' ? 8 : 3);
  }
  function peindre3(dt) {
    const p = partie && partie.phase, u = p === 'tunnel' && etat === 'jeu' ? partie.phaseT : -1, s = secousse > 0 && !calme ? [Math.sin(T * 90) * secousse * 14, Math.cos(T * 77) * secousse * 9] : [0, 0]; couche3 = null;
    if (etat === 'salon') { const l = participants(); couche3 = S3.calque(l.map(j => ({ look: j.look, coul: couleurDe(j), sig: signe(j), x: 52 + (j.no % 4) * 376 + 96, y: 210 + Math.floor(j.no / 4) * 212 + 112 + Math.sin(T * 2 + j.no) * 5, k: 1.12, t: T * 7 + j.no * 1.7 }))); }
    if (etat === 'choix') couche3 = S3.calque(joueurs.map((j, i) => { const c = carte(i); return { look: j.look, esp: j.esp, coul: couleurDe(j), sig: signe(j), x: c.x + c.l / 2, y: c.py - (j.pret ? Math.abs(Math.sin(T * 6)) * 10 : 0) + Math.sin(T * 2 + i) * 4, k: c.k * (j.bouge > 0 ? 0.88 : 1), t: T * (j.pret ? 12 : 7) + i }; }));
    if (etat === 'fin') { const m = partie, cl = m.classement(), n = cl.length, larg = Math.min(190, 1540 / n), bas = plateforme ? 0 : 40; for (const { j } of cl) { const f = fiche(j.no); S3.portrait(f.look, f.coul, f.sig); } couche3 = S3.calque(cl.map(({ j, rang }, i) => { const f = fiche(j.no), g = rang === 1 && (m.rivaux || m.gagne); return { look: f.look, esp: f.esp, coul: f.coul, sig: f.sig, ere: m.ere, ko: m.mode === 'ensemble' && !m.gagne, x: 800 + (i - (n - 1) / 2) * larg, y: 296 + bas - (g ? Math.abs(Math.sin(T * 4 + i)) * 16 : 0), k: Math.min(1.15, larg / 150), t: T * 8 + i }; })); }
    if (etat === 'jeu') for (const f of fiches) S3.portrait(f.look, f.coul, f.sig);
    S3.dessiner({ partie: etat === 'jeu' ? partie : null, ere: partie ? partie.ere : 0, fiches, dist, t: T, dt, parts, ondes, secousse: s, u, vueHaut: vue3 === 'haut' });
  }
  function etape(dt) {
    if (gele) return; entrees.fusion = etat === 'salon'; const srcs = entrees.lire(), par = id => srcs.find(s => s.id === id); if (srcs.some(s => s.action)) Son.reveiller(); preparer();
    if (reglage) { reglage.avancer(); const e = reglage.etat(), pad = e.choisi !== null && [...navigator.getGamepads()].find(p => p && p.index === e.choisi), tient = !!pad && pad.buttons.some(b => b.pressed);
      tenue = e.refus === 'perdue' || (e.facultatif && e.refus === 'pris' && tient) ? tenue + dt : 0; if (e.refus === 'perdue' && tenue > 3) { reglage = null; toutBloquer(); dire('Réglage annulé : manette débranchée'); return; } if (e.facultatif && tenue > 1) { tenue = 0; reglage.passer(); }
      if (reglage.etat().fini || srcs.some(s => s.id === 'clavier:1' && s.appui.pause)) { if (reglage.etat().fini) dire('Manette réglée et mémorisée'); reglage = null; toutBloquer(); } return; }
    if (etat === 'salon') {
      dist += dt * 0.35; Son.musique(true, 0);
      if (options) { if (srcs.some(s => s.appui.pause)) { if (repartition) repartition = null; else options = null; toutBloquer(); } else if (repartition) parcourir(repartition, menuEquipes(), srcs, dt); else parcourir(options, menuOptions(), srcs, dt); return; }
      for (const s of srcs) {
        const j = joueurs.find(j => j.app === s.id); if (s.appui.pause) { options = { i: 0 }; toutBloquer(); return; } if (!j) { if (s.appui.action) rejoindre(s); continue; } j.nomApp = nomSource(s);
        if (s.appui.gauche || s.appui.droite) { const d = s.appui.droite ? 1 : 7; do j.look = (j.look + d) % 8; while (joueurs.some(k => k !== j && k.look === j.look)); Son.jouer('menu'); }
        if (s.appui.haut || s.appui.bas) { if (mode !== 'equipes') dire(`Mode ${MODES[mode]} : passe en équipes dans Options pour en changer`); else changerEquipe(j, s.appui.bas ? 1 : -1); Son.jouer('menu'); }
        if (s.appui.tiers) partir(j);
      }
      for (const j of joueurs.slice()) { j.absent = par(j.app) ? 0 : j.absent + dt; if (!j.absent) j.perdu = j.laisse = false; if (j.absent > 15) partir(j); }
      maintien(srcs.filter(s => joueurs.some(j => j.app === s.id)), dt, lancer); return;
    }
    if (etat === 'choix') { Son.musique(true, 0); dist += dt * 0.35; choisir(srcs, par, dt); return; }
    /* Manette perdue : il faut appuyer pour reprendre la place */
    if (!plateforme) for (const j of joueurs) if (!j.perdu && !par(j.app)) { j.perdu = true; if (etat === 'jeu') { pause = null; mettrePause(`Manette de ${nomJ(j)} déconnectée`, 'perdu'); } }
    const perdus = joueurs.filter(j => j.perdu);
    if (perdus.length) for (const s of srcs) if (s.appui.action && (pause || etat !== 'jeu' || s.type === 'manette') && !joueurs.some(j => !j.perdu && j.app === s.id) && perdus.length) { let k = perdus.findIndex(j => j.app === s.id); if (k < 0) k = Math.max(0, perdus.findIndex(j => !par(j.app))); const j = perdus.splice(k, 1)[0]; j.app = s.id; j.type = s.type; j.perdu = j.laisse = false; bloque.add(s.id); Son.jouer('rejoint'); dire(`${nomJ(j)} est de retour`); if (pause) { pause.titre = perdus.length ? `Manette de ${nomJ(perdus[0])} déconnectée` : 'Pause'; pause.detail = perdus.length ? 'perdu' : null; } }
    let actifs = srcs.filter(s => joueurs.some(j => !j.perdu && j.app === s.id)); if (!actifs.length) actifs = srcs;
    if (etat === 'jeu') {
      if (plateforme && pause && (pause.t = (pause.t || 0) + dt) < 1) return;
      if (actifs.some(s => s.appui.pause) || srcs.some(s => s.id === 'clavier:1' && s.appui.pause && !actifs.includes(s))) { if (pause) reprendre(); else mettrePause('Pause'); }
      if (pause) { Son.musique(false); for (const j of joueurs) if (j.perdu) j.laisse = true; parcourir(pause, menuPause(), actifs, dt); return; }
      Son.musique(partie.phase !== 'victoire', partie.phase === 'tunnel' && partie.phaseT > 2.5 && partie.suivante !== null ? partie.suivante : partie.ere, (partie.battle && partie.zone < 0.7) || partie.phase === 'boss' || partie.phase === 'alerte');
      const cmds = {}; for (const j of joueurs) { const s = !j.perdu && !j.remplace && par(j.app), c = partie.js.find(c => c.no === j.no); c.robot = !s; if (!s) continue; const g = j.garde || (j.garde = {}); if (s.appui.second) g.aile = true; if (s.appui.tiers) g.serre = true; if (!s.action) bloque.delete(s.id); cmds[j.no] = { x: s.x, y: s.y, tir: s.action, ...g }; }
      if (arret > 0) { arret -= dt; effets(dt); return; }
      reste += dt; while (reste >= PAS && !partie.finie) { reste -= PAS; partie.maj(PAS, cmds); for (const j of partie.js) if (j.aile > 0 || j.boulet > 0) { const f = fiche(j.no); if (parts.length < 300) parts.push({ x: j.x - 20, y: j.y + alea(-22, 22), vx: partie.battle ? 0 : -60, vy: 0, t: 0, d: 0.32, r: alea(12, 20), c: j.boulet > 0 ? AMBRE : mix(f.coul, OS, 0.5), rond: 1, a: 0 }); } for (const j of joueurs) { j.garde = {}; const c = cmds[j.no]; if (c) c.aile = c.serre = false; } evenements(); }
      if (parts.length < (leger ? 90 : 240)) for (const b of partie.betes) if ((b.va === 'missile' || b.type === 'fusee' || (b.type === 'avion' && b.etat === 2)) && Math.random() < dt * 26) { const a = b.va === 'missile' ? b.angle : Math.PI; parts.push({ x: b.x - Math.cos(a) * b.r * 1.5, y: b.y - Math.sin(a) * b.r * 1.5, vx: 0, vy: 0, t: 0, d: 0.55, r: alea(6, 11), c: choix(['#FFF3D6', '#D9C4AC', '#FFC93C']), rond: 1, a: 0 }); }
      dist += dt * (partie.battle ? 0 : partie.phase === 'boss' ? 0.75 : partie.phase === 'decollage' ? Math.min(1, partie.phaseT / 2) : 1); effets(dt); if (partie.finie) { finT += dt; if (finT > 1.8) clore(); } else finT = 0; return;
    }
    Son.musique(true, 0); finT += dt; dist += dt * 0.5; effets(dt); if (finT > 1 && !plateforme) maintien(actifs, dt, versSalon);
  }
  const total = () => partie.js.reduce((s, j) => s + Math.round(j.score), 0);
  function clore() {
    etat = 'fin'; finT = 0; toutBloquer(); if (partie.mode === 'ensemble' && !partie.battle && total() > record) { record = total(); nouveauRecord = true; try { localStorage.setItem('ptero.record', record); } catch (e) { /* stockage indisponible */ } }
    prevenir('fin', { classement: partie.classement().map(({ j, rang }) => { const f = fiche(j.no); return { rang, joueur: f.robot ? null : joueurs.findIndex(k => k.no === j.no), nom: nomJ(f), score: partie.battle ? partie.points(j) : Math.round(j.score), robot: !!f.robot, ...(partie.mode === 'solo' ? {} : { equipe: j.equipe }) }; }), gagne: partie.gagne, etoiles: partie.etoiles() });
  }

  /* ---------- Effets ---------- */
  const eclats = (x, y, n, cs, v, o = {}) => { if (parts.length < (leger ? 160 : 320)) for (let i = 0; i < n; i++) { const a = alea(0, TAU), s = alea(0.3, 1) * v; parts.push({ x, y, vx: Math.cos(a) * s - 60, vy: Math.sin(a) * s, t: 0, d: alea(0.3, 0.75), r: alea(4, 11), c: choix(cs), a, w: alea(-9, 9), ...o }); } };
  const fumee = (x, y, n, cs, v, r) => { if (parts.length < (leger ? 160 : 320)) for (let i = 0; i < n; i++) { const a = alea(0, TAU), s = alea(0.2, 1) * v; parts.push({ x, y, vx: Math.cos(a) * s - 90, vy: Math.sin(a) * s, t: 0, d: alea(0.35, 0.7), r: alea(0.5, 1) * r, c: choix(cs), rond: 1 }); } };
  const flotte = (t, x, y, c, g) => { const pas = y < 260 ? 38 : -38; y = Math.max(152, y); for (let n = 0; n < 5 && textes.some(q => Math.abs(q.x - x) < 170 && Math.abs(q.y - q.a * 55 - y) < 36); n++) y += pas; if (textes.length < 14) textes.push({ t, x, y, c, g: g || 32, a: 0 }); };
  const onde = (x, y, r, c) => ondes.push({ x, y, r, c, t: 0 });
  function effets(dt) {
    secousse = Math.max(0, secousse - dt); eclair = Math.max(0, eclair - dt); for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.rond) p.vy += 700 * dt; else { p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; } p.a += (p.w || 0) * dt; } parts = parts.filter(p => p.t < p.d);
    for (const t of textes) t.a += dt; textes = textes.filter(t => t.a < 1.3); for (const o of ondes) o.t += dt; ondes = ondes.filter(o => o.t < 0.4); if (banniere && (banniere.t += dt) > banniere.d) banniere = null;
  }
  const FEU = [LAVE, AMBRE, '#FFE08A'], NOMS_OBJETS = { coeur: '+1 gigot', plume: 'Arme renforcée !', totem: 'Protégé !', tonnerre: 'TONNERRE !', enclume: 'Rivaux alourdis !', aimant: 'Aimant à missiles !', corne: 'GRAND SOUFFLE !' };
  function evenements() {
    for (const e of partie.evts) {
      const { x, y } = e, f = e.no !== undefined && fiche(e.no), de = e.de !== undefined && fiche(e.de), app = f && !f.robot && f.app; Son.jouer(e.nom, e.nom === 'tir' ? [0, 3, 2, 3, 5, 1, 0, 5][e.esp] ?? partie.ere : e.nom === 'touche' ? e.fort : undefined); if (e.esp !== undefined && e.nom === 'tir' && PTEROS[e.esp].boum && f && !f.robot) entrees.vibrer(app, 0.35, 70);
      if (e.nom === 'impact' || e.nom === 'impactFort') eclats(x, y, e.nom === 'impact' ? 2 : 4, e.nom === 'impact' ? ['#FFF6D8', OS] : FEU, 240, { r: 5, d: 0.2 });
      if (e.nom === 'mortBete' || e.nom === 'boum') { if (e.petit && parts.length > 200) { onde(x, y, e.r * 1.5, '#FFF0C0'); continue; } const r = e.r || 40; fumee(x, y, 7, ['#FFF0C0', AMBRE, LAVE, '#6B4A3C'], r * 5, r * 0.62); eclats(x, y, 8, FEU, r * 9); onde(x, y, r * 1.7, '#FFF0C0'); if (r > 60) secousse = Math.max(secousse, 0.12); }
      if (e.nom === 'touche') { eclats(x, y, e.fort ? 9 : 4, [f.coul, OS, LAVE], e.fort ? 420 : 260, { r: e.fort ? 9 : 6, d: 0.3 }); if (e.fort) { onde(x, y, 60, LAVE); entrees.vibrer(app, 0.55, 130); } else entrees.vibrer(app, 0.2, 50); }
      if (e.nom === 'ko') { onde(x, y, 190, LAVE); onde(x, y, 120, OS); fumee(x, y, 9, [OS, AMBRE, LAVE], 380, 26); eclats(x, y, 20, [f.coul, OS, AMBRE], 560); arret = 0.07; secousse = Math.max(secousse, 0.3); flotte(de ? `${nomJ(de)} met KO ${nomJ(f)} !` : `${nomJ(f)} est KO !`, x, y - 95, AMBRE, 36); entrees.vibrer(app, 1, 400); }
      if (e.nom === 'porte') { onde(x, y, 120, '#FFE08A'); eclats(x, y, 14, [AMBRE, OS, '#2FD3D0'], 420); flotte(PORTES[e.type] + (e.type === 'bulle' || e.type === 'super' ? '' : ' !'), x, y - 85, '#FFE08A', 34); entrees.vibrer(app, 0.4, 150); }
      if (e.nom === 'superPret') { onde(x, y, 95, AMBRE); if (!f.robot) flotte('SUPER prêt !', x, y - 95, AMBRE, 32); entrees.vibrer(app, 0.5, 120); }
      if (e.nom === 'super') { onde(x, y, 260, AMBRE); onde(x, y, 150, OS); secousse = Math.max(secousse, 0.22); flotte(PTEROS[e.esp].supNom + ' !', x, y - 110, '#FFE08A', 46); entrees.vibrer(app, 0.9, 300); }
      if (e.nom === 'voleur') banniere = { txt: 'Au voleur !', sous: 'Abattez-le vite : il transporte un trésor', t: 0, d: 2 };
      if (e.nom === 'tresor') { onde(x, y, 220, AMBRE); eclats(x, y, 24, [AMBRE, '#FFE08A', OS], 620); flotte('Trésor !', x, y - 70, '#FFE08A', 48); }
      if (e.nom === 'cogne') { fumee(x, y, 5, [OS, BRUME], 220, 18); eclats(x, y, 8, ['#A5805A', OS], 360); }
      if (e.nom === 'manche') banniere = { txt: partie.chrono ? ERES[partie.ere].nom : `Manche ${e.manche}`, sous: partie.chrono ? 'Deux minutes, le plus de KO gagne' : ERES[partie.ere].nom, t: 0, d: 1.9 };
      if (e.nom === 'go') banniere = { txt: 'Feu !', t: 0, d: 0.8 };
      if (e.nom === 'danger') flotte({ volcan: 'Le volcan crache !', fleches: 'Pluie de flèches !', obus: 'Obus !', missiles: 'Missiles !', grille: 'Lasers !', pluie: 'Pluie d’astéroïdes !' }[partie.E.danger], 800, 190, '#FFA07A', 36);
      if (e.nom === 'mancheFinie') { const g = partie.js.find(j => partie.camp(j) === e.camp); banniere = { txt: !g ? 'Match nul !' : partie.mode === 'equipes' ? `Manche pour les ${EQUIPES[g.equipe].nom}` : `Manche pour ${nomJ(fiche(g.no))}`, t: 0, d: 2.6 }; }
      if (e.nom === 'renvoi') { onde(x, y, 46, '#FFE08A'); if (app) { arret = Math.max(arret, 0.03); entrees.vibrer(app, 0.4, 70); } if (!textes.some(q => q.t === 'Renvoyé !' && q.a < 0.8)) flotte('Renvoyé !', x, y - 50, '#FFE08A', 26); }
      if (e.nom === 'aile') { onde(x, y, 60, OS); if (app) entrees.vibrer(app, 0.25, 60); fumee(x - 40, y, 3, [OS, BRUME], 120, 15); }
      if (e.nom === 'bonk') { if (!f.robot || (de && !de.robot)) arret = 0.04; eclats(x, y, 12, [OS, LAVE, '#FFE08A'], 420); onde(x, y, 80, LAVE); flotte('BONK !', x, y - 80, AMBRE, 42); entrees.vibrer(app, 0.6, 150); }
      if (e.nom === 'ralenti') { onde(x, y, 66, '#5FB8FF'); if (!e.ami || !f.robot) flotte('Ralenti !', x, y - 84, '#9FD4FF', e.ami ? 25 : 32); entrees.vibrer(app, e.ami ? 0.25 : 0.5, 140); }
      if (e.nom === 'heurt') { onde(x, y, e.ami ? 44 : 66, OS); if (!e.ami) eclats(x, y, 6, [OS, AMBRE], 320); }
      if (e.nom === 'carambole') { eclats(x, y, 12, [OS, LAVE, '#FFE08A'], 420); onde(x, y, 90, AMBRE); flotte('Carambolage !', x, y - 80, AMBRE, 36); entrees.vibrer(app, 0.5, 140); }
      if (e.nom === 'mur') { onde(x, y, 90, OS); fumee(x, y, 5, [OS, BRUME], 220, 18); secousse = Math.max(secousse, 0.1); entrees.vibrer(app, 0.5, 120); }
      if (e.nom === 'envoye') flotte('Bien envoyé ! +30', x, y - 120, '#FFE08A', 32);
      if (e.nom === 'abandon') { banniere = { txt: 'Un nid perdu', sous: `Personne n’a couvé ${nomJ(f)} à temps`, t: 0, d: 2 }; }
      if (e.nom === 'clang') { onde(x, y, 100, '#FFFFFF'); eclats(x, y, 14, ['#fff', AMBRE], 500); flotte('CLANG !', x, y - 70, '#FFFFFF', 44); secousse = 0.12; }
      if (e.nom === 'elan') { flotte('Hop !', x, y - 80, '#D6FF8A', 30); fumee(x - 60, y, 4, [MOUSSE, OS], 160, 14); entrees.vibrer(app, 0.3, 90); }
      if (e.nom === 'soigne') { flotte('Débarrassé !', x, y - 80, '#D6FF8A'); onde(x, y, 80, MOUSSE); }
      if (e.nom === 'attrape') { flotte(e.ami ? 'Je te tiens !' : 'Attrapé !', x, y - 90, e.ami ? '#D6FF8A' : AMBRE, 30); entrees.vibrer(app, 0.5, 120); }
      if (e.nom === 'lance') { flotte(e.ami ? 'BOULET !' : 'Du balai !', x, y - 80, e.ami ? '#D6FF8A' : AMBRE, 38); onde(x, y, 90, OS); }
      if (e.nom === 'don') flotte('+1 gigot offert', x, y - 90, '#D6FF8A'); if (e.nom === 'echappe') flotte('Échappé !', x, y - 80, '#D6FF8A'); if (e.nom === 'partage') flotte('Arme partagée', x, y - 80, '#D6FF8A', 26);
      if (e.nom === 'duo') flotte('Escadrille !', x, y - 90, '#FFE08A', 28);
      if (e.nom === 'objet') { flotte(NOMS_OBJETS[e.type], x, y - 95, ['enclume', 'aimant'].includes(e.type) ? '#FFA07A' : '#FFE08A', 30); onde(x, y, 70, '#FFE08A'); if (e.type === 'tonnerre') { eclair = calme ? 0 : 0.25; secousse = 0.3; onde(x, y, 900, '#FFF6D8'); } if (e.type === 'corne') { secousse = 0.25; Son.jouer('corne'); onde(x, y, 300, OS); onde(x, y, 620, '#9FE8DC'); fumee(x, y, 14, [OS, BRUME, '#9FE8DC'], 900, 22); } }
      if (e.nom === 'malus') { onde(x, y, 70, SPORE); entrees.vibrer(app, 0.5, 200); }
      if (e.nom === 'bulle') { eclats(x, y, 14, ['#9FE8DC', OS], 380); onde(x, y, 80, '#9FE8DC'); }
      if (e.nom === 'aie') { eclats(x, y, 12, ['#FF5A3A', OS, AMBRE], 420); if (!f.robot) { secousse = Math.max(secousse, 0.16); if (T - dernierGel > 0.5) { dernierGel = T; arret = Math.max(arret, 0.05); } } flotte('−1 gigot', x, y - 85, '#FFA07A', 28); entrees.vibrer(app, 0.8, 220); }
      if (e.nom === 'oeuf') { onde(x, y, 120, LAVE); eclats(x, y, 18, [f.coul, OS], 460); flotte(`${nomJ(f)} est dans l’œuf !`, x, y - 100, '#FFA07A', 32); entrees.vibrer(app, 1, 400); }
      if (e.nom === 'eclos') { eclats(x, y, 18, [OS, f.coul], 420); onde(x, y, 100, MOUSSE); const p = e.par !== undefined && fiche(e.par); flotte(p ? `${nomJ(p)} sauve ${nomJ(f)} !` : `${nomJ(f)} revient !`, x, y - 95, '#D6FF8A', 34); entrees.vibrer(app, 0.5, 250); }
      if (e.nom === 'nid') { banniere = { txt: e.nids ? `Encore ${e.nids} nid${e.nids > 1 ? 's' : ''}` : 'Dernière chance !', t: 0, d: 1.8 }; }
      if (e.nom === 'alerte') banniere = { txt: BOSS[e.boss].nom, sous: 'arrive !', t: 0, d: 2.4, alerte: 1 };
      if (e.nom === 'ere' && !partie.battle) banniere = { txt: ERES[e.ere].nom, sous: an(ERES[e.ere].an), t: 0, d: 2.6 };
      if (e.nom === 'cri') secousse = Math.max(secousse, 0.3); if (e.nom === 'bonkBoss') { secousse = 0.2; flotte('BOUM !', x, y - 80, AMBRE, 48); onde(x, y, 130, AMBRE); }
      if (e.nom === 'bossMort') { arret = 0.18; secousse = 0.8; eclair = calme ? 0 : 0.2; onde(x, y, 700, '#FFF6D8'); banniere = { txt: partie.ere === 5 ? 'Météorite pulvérisée !' : 'Chef vaincu !', t: 0, d: 2.4 }; for (const j of joueurs) entrees.vibrer(j.app, 0.7, 400); }
      if (e.nom === 'sol') fumee(x, y, 3, ['#B9A98F', '#A5805A'], 120, 16);
    }
    partie.evts.length = 0;
  }
  const an = a => a < 0 ? `${Math.abs(a).toLocaleString('fr-FR')} ans avant nous` : `An ${a}`;

  /* ---------- Dessin de la partie ---------- */
  function touche(q, x, y, r) { for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.52, ENCRE); rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.38, (dy === 1 && q === 'action') || (dx === 1 && q === 'second') ? AMBRE : '#B08A60'); } }
  function capuchon(t, x, y, h) { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; const l = Math.max(h, ctx.measureText(t).width + h * 0.55); bloc(ctx, x, y - h / 2, l, h, h * 0.24, ENCRE); bloc(ctx, x + 2.5, y - h / 2 + 2, l - 5, h - 8, h * 0.18, OS); texte(t, x + l / 2, y - 1.5, h * 0.62, ENCRE, { corps: 1 }); return l; }
  const quiJoue = () => { const c = joueurs.find(j => NOMS_TOUCHES[j.app]); return { clavier: c && NOMS_TOUCHES[c.app], manette: !c || joueurs.some(j => !NOMS_TOUCHES[j.app]) }; };
  const VALIDER = () => { const q = quiJoue(); return q.clavier ? (q.manette && joueurs.length ? `le bouton du bas ou ${q.clavier[0]}` : q.clavier[0]) : 'le bouton du bas'; };
  function peindre() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, toile.width, toile.height); zones = []; ctx.setTransform(ech, 0, 0, ech, ox, oy); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1600, 900); ctx.clip();
    if (secousse > 0 && !calme) ctx.translate(Math.sin(T * 90) * secousse * 14, Math.cos(T * 77) * secousse * 9);
    const p = partie && partie.phase, u = p === 'tunnel' && etat === 'jeu' ? partie.phaseT : -1;
    if (etat === 'jeu') scene();
    if (u >= 0) { const k = u < 1 ? 1 - Math.abs(u - 0.5) * 2 : u > 4.1 ? 1 - Math.abs(u - 4.6) * 2 : 0; if (k > 0) { ctx.globalAlpha = k; ctx.fillStyle = '#FFF4D2'; ctx.fillRect(-20, -20, 1640, 940); ctx.globalAlpha = 1; } }
    if (eclair > 0) { ctx.globalAlpha = eclair * 2; ctx.fillStyle = '#FFF6D8'; ctx.fillRect(-20, -20, 1640, 940); ctx.globalAlpha = 1; }
    if (etat === 'jeu') { pardessus(); if (pause && (!plateforme || pause.t >= 1)) ecranMenu(pause.titre, pause.detail === 'perdu' ? 'Appuie sur le bouton du bas de la manette à utiliser.\nSi tu reprends, un robot jouera à sa place.' : null, menuPause(), pause); }
    else if (etat === 'salon') salon(); else if (etat === 'choix') ecranChoix(); else fin();
    if (options) { if (repartition) ecranMenu('Qui vole avec qui ?', null, menuEquipes(), repartition); else ecranMenu('Options', null, menuOptions(), options); } if (reglage) ecranReglage();
    ctx.restore(); ctx.setTransform(ech, 0, 0, ech, ox, oy);
    if (messageT > 0 && message) { ctx.font = `800 28px ${TEXTE}`; const l = Math.ceil((ctx.measureText(message).width + 70) / 40) * 40, y = etat === 'jeu' && !pause ? 196 : 834; dalle(800 - l / 2, y, l, 58, NUIT); texte(message, 800, y + 31, 28, OS, { corps: 1 }); }
  }
  function scene() {
    const m = partie, js = m.js;
    for (const b of m.balles) if (b.attente > 0) { const q = 0.6 + 0.4 * Math.sin(T * 20), haut = b.y < 0; ctx.save(); ctx.translate(b.x + (haut ? b.vx * 0.5 : 0), haut ? 128 : 838); ctx.globalAlpha = q; piece(ctx, poly(haut ? [[-18, -12], [18, -12], [0, 17]] : [[-18, 12], [18, 12], [0, -17]]), LAVE, { vol: 0, trait: 4 }); ctx.restore(); }
    if (m.boss) { if (m.boss.menace > 0) { ctx.globalAlpha = 0.2 + 0.12 * Math.sin(T * 24); ctx.fillStyle = LAVE; ctx.fillRect(0, m.boss.y - 130, 1600, 260); ctx.globalAlpha = 1; for (let i = 0; i < 5; i++) { const x = ((i * 330 - T * 900) % 1650 + 1650) % 1650 - 20; ctx.globalAlpha = 0.65; ctx.fillStyle = OS; ctx.fill(poly([[x, m.boss.y], [x + 46, m.boss.y - 40], [x + 46, m.boss.y - 16], [x + 90, m.boss.y - 16], [x + 90, m.boss.y + 16], [x + 46, m.boss.y + 16], [x + 46, m.boss.y + 40]])); ctx.globalAlpha = 1; } } if (m.boss.aspire > 0) for (let i = 0; i < 26; i++) { const u = (hasard(i) + T * 0.9) % 1, a = hasard(i + 9) * TAU, r = (1 - u) * 1000; ctx.globalAlpha = u * 0.7; trait(ctx, [[m.boss.x - 60 + Math.cos(a) * r, m.boss.y + Math.sin(a) * r * 0.7], [m.boss.x - 60 + Math.cos(a) * r * 0.9, m.boss.y + Math.sin(a) * r * 0.63]], 4, SPORE); ctx.globalAlpha = 1; }  }
    for (const b of m.betes) if (b.va === 'fonce' && b.etat === 1) { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(T * 30); ctx.fillStyle = LAVE; ctx.fillRect(0, b.y - 9, b.x - 50, 18); ctx.globalAlpha = 1; }
    if (m.battle) zone2(m);
    if (m.phase === 'tunnel' && m.portes && m.portes.x > -150 && u2(m)) for (const q of m.portes.l) { icone(q.type, m.portes.x, q.y - 12, 1 + (q.flash || 0)); texte(PORTES[q.type], m.portes.x, q.y + 58, 29, '#FFE08A', { bord: 9 }); }
    const tags = [];
    js.forEach((j, i) => {
      const f = fiche(j.no), [x, y] = S3.place(m, j, i); if (j.oeuf) { if (!j.tenu && !m.battle) { ctx.save(); ctx.strokeStyle = ENCRE; ctx.lineWidth = 14; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(x, y, 60, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = '#A4FF5A'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x, y, 60, -Math.PI / 2, -Math.PI / 2 + TAU * j.couve); ctx.stroke(); ctx.restore(); } tags.push({ f, x, y: y - 78, aide: !m.battle && js.some(k => !k.oeuf), reste: m.mode === 'ensemble' && m.nids > 0 ? Math.max(0, m.D.seul - j.seul) : 99 }); return; }
      if (j.lent > 0) { const k = j.lent / (m.rivaux && j.lentK === 0.5 ? 1.6 : 0.7); ctx.save(); ctx.lineCap = 'round'; for (const [c, l] of [[ENCRE, 12], ['#5FB8FF', 6]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(x, y + 74, 22, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); ctx.stroke(); } ctx.restore(); }
      if (j.aimant > 0) { ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T * 14); ctx.strokeStyle = LAVE; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.lineDashOffset = T * 50; ctx.beginPath(); ctx.arc(x, y - 8, 88, 0, TAU); ctx.stroke(); ctx.restore(); }
      if (m.battle) barreVie(j, x, y + 62); if (!j.tenu) tags.push({ f, x: m.battle ? x : x - 8, y: y - (m.haut ? 88 : 116) }); else if (!m.allies(j, j.tenu) && !f.robot) capuchon(NOMS_TOUCHES[f.app] ? NOMS_TOUCHES[f.app][1] : 'bouton droit', x - 60, y + 88, 30 + Math.sin(T * 20) * 4);
    });
    tags.sort((a, b) => a.x - b.x).forEach((g, i) => { ctx.font = `800 21px ${TEXTE}`; g.l = g.f.robot ? 30 : ctx.measureText(nomJ(g.f)).width + 40; g.y = Math.max(112, g.y); for (let q = 0; q < i; q++) { const o = tags[q]; if (Math.abs(o.x - g.x) < (o.l + g.l) / 2 + 2 && Math.abs(o.y - g.y) < 29) { g.y = o.y - 30; q = -1; if (g.y < 100) break; } } });
    for (const g of tags) { bloc(ctx, g.x - g.l / 2 - 2.5, g.y - 16.5, g.l + 5, 31, 9, ENCRE); bloc(ctx, g.x - g.l / 2, g.y - 14, g.l, 26, 7, fonce(g.f.coul)); symbole(signe(g.f), g.f.robot ? g.x : g.x - g.l / 2 + 15, g.y - 1, 7.4); if (!g.f.robot) texte(nomJ(g.f), g.x + 12, g.y + 1, 21, OS, { corps: 1 }); if (g.aide) texte(g.reste < 6 ? `Sauve-moi ! ${Math.ceil(g.reste)}` : 'Sauve-moi !', g.x, g.y - 30 - Math.abs(Math.sin(T * 5)) * 6, 25, '#D6FF8A', { bord: 7 }); }
  }
  const u2 = m => m.phaseT > 0.6 && m.phaseT < 4.5;
  /* Icônes des portes du temps */
  function icone(type, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const P = (l, c) => piece(ctx, poly(l), c, { vol: 4, trait: 5 });
    if (type === 'puissance') P([[0, -40], [34, -2], [14, -2], [14, 30], [-14, 30], [-14, -2], [-34, -2]], LAVE); if (type === 'cadence') for (const d of [-22, 0, 22]) P([[d - 10, -30], [d + 14, 0], [d - 10, 30], [d - 4, 0]], AMBRE); if (type === 'vie') { ctx.restore(); ctx.save(); ctx.translate(x - 6, y); ctx.scale(k * 1.7, k * 1.7); gigot(ctx, 0, 0, 1, true); }
    if (type === 'bebe') { piece(ctx, ovale(0, 0, 24, 32), OS, { vol: 5, trait: 5 }); for (const [a, b] of [[-8, -10], [9, 2], [-5, 14]]) rond(ctx, a, b, 5, AMBRE); } if (type === 'super') P([[0, -40], [10, -13], [38, -12], [16, 6], [24, 33], [0, 17], [-24, 33], [-16, 6], [-38, -12], [-10, -13]], AMBRE); if (type === 'bulle') { rond(ctx, 0, -2, 34, ENCRE); rond(ctx, 0, -2, 28, '#9FE8DC'); rond(ctx, -9, -12, 8, '#FFFFFF'); } ctx.restore();
  }
  /* Battle : tout ce qui est hors de la zone brûle */
  function zone2(m) { if (m.zone >= 1.3) return; const [a, b] = m.rayonZone(); ctx.save(); ctx.beginPath(); ctx.rect(-20, -20, 1640, 940); ctx.ellipse(800, 460, a, b, 0, 0, TAU, true); ctx.globalAlpha = 0.42 + 0.06 * Math.sin(T * 5); ctx.fillStyle = '#C8301A'; ctx.fill('evenodd'); ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(800, 460, a, b, 0, 0, TAU); ctx.lineWidth = 14; ctx.strokeStyle = ENCRE; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = AMBRE; ctx.setLineDash([34, 18]); ctx.lineDashOffset = -T * 60; ctx.stroke(); ctx.restore(); }
  function barreVie(j, x, y) { const k = borne(j.pv / j.pvMax, 0, 1), l = 92; j.pvVu = Math.max(k, (j.pvVu ?? 1) - 0.012); if (j.pvVu < k) j.pvVu = k; bloc(ctx, x - l / 2 - 4, y, l + 8, 19, 8, ENCRE); bloc(ctx, x - l / 2, y + 4, l, 11, 5, '#5C2A1C'); bloc(ctx, x - l / 2, y + 4, Math.max(5, l * j.pvVu), 11, 5, OS); bloc(ctx, x - l / 2, y + 4, Math.max(5, l * k), 11, 5, k > 0.5 ? '#8FD14A' : k > 0.25 ? AMBRE : LAVE); }
  function tetePortrait(f, x, y, k) { const l = 104 * k; ctx.drawImage(S3.portrait(f.look, f.coul, f.sig), x - l / 2, y - l / 2, l, l); }
  function pardessus() {
    for (const t of textes) { ctx.globalAlpha = borne((1.3 - t.a) * 3, 0, 1); ctx.save(); ctx.font = `${t.g}px Titre`; const dm = Math.min(700, ctx.measureText(t.t).width / 2 + 40); ctx.translate(borne(t.x, dm, 1600 - dm), Math.max(150, t.y - t.a * 55)); const k = 1 + Math.max(0, 0.15 - t.a) * 3; ctx.scale(k, k); ctx.rotate(-0.03); texte(t.t, 0, 0, t.g, t.c, { bord: 9 }); ctx.restore(); ctx.globalAlpha = 1; }
    bandeau(); const m = partie, p = m.phaseT;
    if (m.battle) { if (m.phase === 'pret' && m.manche === 1) regles(); if (m.phase === 'pret' && m.phaseT > 1.9) texte('Prêts ?', 800, 320, 100, '', { bord: 24, pierre: 1 }); }
    if (m.phase === 'decollage') { const n = 3 - Math.floor(p / 0.75); if (n > 0) { const k = 1 + (1 - p / 0.75 % 1) * 0.35; ctx.save(); ctx.translate(800, 300); ctx.scale(k, k); texte(String(n), 0, 0, 150, '', { bord: 30, pierre: 1 }); ctx.restore(); } else texte('Décollage !', 800, 300, 120, '', { bord: 26, pierre: 1 }); regles(); if (Son.endormi) texte('Clique une fois dans le jeu pour entendre le son', 800, 180, 28, AMBRE, { corps: 1, bord: 8 }); }
    if (m.phase === 'tunnel' && p > 0.6 && p < 4.5) { const a = ERES[m.ere].an, b = ERES[m.suivante ?? m.ere].an, k = borne((p - 0.7) / 3, 0, 1), v = Math.round(a + (b - a) * k * k * (3 - 2 * k)); ctx.save(); ctx.translate(640, 162); ctx.scale(0.6, 0.6); texte(v < 0 ? `${Math.abs(v).toLocaleString('fr-FR')} ans avant nous` : `An ${v}`, 0, 0, 92, '', { bord: 22, pierre: 1, max: 1300 }); ctx.restore(); texte('Vole dans une porte : tu gardes son pouvoir jusqu’à la fin !', 640, 210, 30, OS, { corps: 1, bord: 9 }); }
    if (banniere && !pause && m.phase !== 'decollage') { const k = borne(banniere.t * 6, 0, 1) * borne((banniere.d - banniere.t) * 5, 0, 1); if (banniere.alerte) { ctx.globalAlpha = 0.72 * k; ctx.fillStyle = '#8A1F12'; ctx.fillRect(0, 238, 1600, 190); ctx.fillStyle = AMBRE; for (let x = -60 - (T * 120) % 60; x < 1660; x += 60) for (const y of [238, 412]) ctx.fill(poly([[x, y], [x + 30, y], [x + 14, y + 16], [x - 16, y + 16]])); ctx.globalAlpha = 1; } ctx.save(); ctx.translate(800, 320); ctx.scale(k, k); texte(banniere.txt, 0, 0, 96, '', { bord: 22, pierre: 1, max: 1400 }); if (banniere.sous) texte(banniere.sous, 0, 72, 38, OS, { corps: 1, bord: 9 }); ctx.restore(); }
    if (m.boss && m.phase === 'boss') { const b = m.boss, l = 760, k = borne(b.pv / b.pvMax, 0, 1); bloc(ctx, 800 - l / 2 - 5, 846, l + 10, 34, 12, ENCRE); bloc(ctx, 800 - l / 2, 851, l, 24, 8, '#5C2A1C'); if (k > 0) bloc(ctx, 800 - l / 2, 851, Math.max(16, l * k), 24, 8, k < 0.33 ? LAVE : AMBRE); for (const q of [0.33, 0.66]) trait(ctx, [[800 - l / 2 + l * q, 851], [800 - l / 2 + l * q, 875]], 3, ENCRE); texte(b.nom, 800, 834, 27, OS, { bord: 8 }); }
    else if ((m.battle ? m.manche === 1 && (m.phase === 'pret' || m.zoneT < 14) : m.ere === 0 && m.phase !== 'victoire' && m.phase !== 'tunnel')) rappel();
  }
  function regles() { const l = partie.battle ? [['Le stick oriente ton ptéro et son tir.', 'Garde le tir appuyé pour accrocher un rival.', partie.chrono ? 'Le plus de KO en deux minutes gagne.' : 'Reste dans la zone : dehors, ça brûle.']] : partie.mode === 'ensemble' ? [['Tombé dans l’œuf ? Couvez-le vite, sinon un nid est perdu.', 'Volez côte à côte pour tirer plus vite.', 'Jauge pleine : appuie sur Attraper pour le SUPER.']] : [['Tire sur un rival, pousse-le dans un tir : +30.', 'Jauge pleine : appuie sur Attraper pour le SUPER.', partie.mode === 'solo' ? 'Le plus d’ambres et de bêtes gagne.' : 'Sauve tes équipiers en touchant leur œuf.']]; const X = partie.battle ? 455 : 830, Y = partie.battle ? 560 : 520; dalle(X, Y, 690, 190, NUIT); l[0].forEach((t, i) => { rond(ctx, X + 38, Y + 42 + i * 52, 7, AMBRE); texte(t, X + 62, Y + 44 + i * 52, 27, OS, { corps: 1, al: 'left', max: 600 }); }); }
  function rappel() {
    const q = quiJoue(), K = { action: 0, second: 1, tiers: 2 }, L2 = [['action', 'Tirer (garde appuyé)'], ['second', 'Coup d’aile : pousse et renvoie les tirs'], ['tiers', 'Attraper et lancer, ou SUPER']], largeur = (t, h) => { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; return Math.max(h, ctx.measureText(t).width + h * 0.55); };
    const ligne = trace => { let x = 0; const cap = t => { if (trace) capuchon(t, x, 1, 34); x += largeur(t, 34) + 6; }; for (const [k, t] of L2) { if (q.manette) { if (k === 'tiers') cap('gâchette'); else { if (trace) touche(k, x + 17, 0, 16); x += 40; } } if (q.clavier) cap(q.clavier[K[k]]); ctx.font = `800 26px ${TEXTE}`; if (trace) texte(t, x + 2, 1, 26, OS, { corps: 1, al: 'left' }); x += ctx.measureText(t).width + 30; } return x - 30; };
    const l = ligne(false), e = Math.min(1, 1500 / l); bloc(ctx, 800 - l * e / 2 - 22, 844, l * e + 44, 50, 14, 'rgba(42,23,16,.86)'); ctx.save(); ctx.translate(800 - l * e / 2, 869); ctx.scale(e, e); ligne(true); ctx.restore();
  }
  function bandeau() {
    const m = partie, js = m.js.slice().sort((a, b) => (m.mode === 'equipes' ? a.equipe - b.equipe : 0) || a.no - b.no), n = js.length, ne = m.mode === 'equipes' ? new Set(js.map(j => j.equipe)).size : 1, ec = 22, l = Math.min(220, (1580 - (ne - 1) * ec - (n - 1) * 5) / n); let x = 800 - (n * l + (n - 1) * 5 + (ne - 1) * ec) / 2, av = null;
    const tete = m.rivaux && !m.battle && Math.max(...js.map(j => m.mode === 'equipes' ? m.totalEquipe(j.equipe) : j.score));
    for (const j of js) {
      const f = fiche(j.no); if (m.mode === 'equipes' && av !== null && av !== j.equipe) x += ec; av = j.equipe; ctx.globalAlpha = j.oeuf ? 0.62 : 1; dalle(x, 8, l, 82, fonce(f.coul)); tetePortrait(f, x + 38, 50, 0.86); symbole(signe(f), x + 82, 27, 8.4); texte(nomJ(f), x + 96, 29, 22, OS, { corps: 1, al: 'left', max: l - 104 });
      const v = m.mode === 'equipes' ? m.totalEquipe(j.equipe) : j.score, pas = (l - 92) / 4; if (m.battle) { if (m.chrono) texte(`${j.kos} KO`, x + 80, 53, 23, '#FFE08A', { al: 'left' }); else for (let i = 0; i < m.but; i++) { ctx.save(); ctx.translate(x + 88 + i * Math.min(26, (l - 96) / m.but), 52); piece(ctx, cheminSymbole('etoile', 0, 0, 10), i < j.victoires ? AMBRE : '#7A5540', { vol: 2, trait: 3 }); ctx.restore(); } } else { const pg = Math.min(pas, (l - 92) / j.max); for (let i = 0; i < j.max; i++) gigot(ctx, x + 84 + i * pg, 52, 0.6 * Math.min(1, pg / 20), i < j.coeurs); } bloc(ctx, x + 6, 93, l - 12, 13, 6, ENCRE); if (j.sup > 0.02) bloc(ctx, x + 9, 96, (l - 18) * Math.min(1, j.sup), 7, 3, j.sup >= 1 ? (Math.sin(T * 10) > 0 ? '#FFFFFF' : AMBRE) : '#2FB6A8'); if (j.sup >= 1) texte('SUPER', x + l / 2, 113, 20, AMBRE, { bord: 7 }); if (!m.battle) texte(String(Math.round(j.score)), x + l - 14, 74, 22, tete && v >= tete && v > 0 ? '#FFE08A' : OS, { al: 'right' }); for (let i = 0; i < NIVEAU_MAX; i++) { const X = x + 80 + i * 14; ctx.fillStyle = i < j.arme ? AMBRE : 'rgba(42,23,16,.5)'; ctx.fill(poly([[X - 5, 80], [X - 1, 66], [X + 6, 66], [X + 2, 80]])); } ctx.globalAlpha = 1; x += l + 5;
    }
    if (m.battle) { if (m.chrono && m.phase === 'combat') texte(`${Math.floor(Math.max(0, m.reste) / 60)}:${String(Math.floor(Math.max(0, m.reste) % 60)).padStart(2, '0')}`, 800, 150, 54, m.reste < 11 ? LAVE : OS, { bord: 12 }); return; }
    if (m.phase === 'decollage') return; for (let i = 0; i < m.nidsMax; i++) { nid(30 + i * 40, 872, 0.44, i < m.nids); } if (m.phase === 'boss' || m.ere > 0) { texte(m.nidsMax > 1 ? 'nids' : 'nid', 30 + m.nidsMax * 40 - 12, 873, 22, OS, { corps: 1, al: 'left', bord: 7 }); texte(`${m.E.nom}, ${m.E.an < 0 ? '−' + Math.abs(m.E.an).toLocaleString('fr-FR') : m.E.an}`, 1582, 873, 24, OS, { corps: 1, al: 'right', bord: 7 }); }
  }
  function nid(x, y, k, plein) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = plein ? 1 : 0.35; piece(ctx, ovale(0, -8, 17, 23), OS, { vol: 5, trait: 5 }); piece(ctx, lisse([[-46, 0], [46, 0], [36, 28], [0, 36], [-36, 28]]), '#A5622F', { vol: 7, trait: 6 }); ctx.restore(); }

  /* ---------- Menus et écrans ---------- */
  function voile(a = 0.7) { ctx.fillStyle = `rgba(42,23,16,${a})`; ctx.fillRect(-20, -20, 1640, 940); }
  function bouton(t, x, y, l, h, f, choisi, jauge, pastille) { const s = choisi || dedans({ x, y, l, h }); dalle(x, y, l, h, s ? TERRE : OS); if (jauge) { ctx.save(); ctx.globalAlpha = 0.6; bloc(ctx, x + 4, y + 4, Math.max(16, (l - 8) * Math.min(1, tenue / TENIR)), h - 8, 10, AMBRE); ctx.restore(); } texte(t, x + l / 2, y + h / 2 + 2, Math.min(34, h * 0.46), s ? '#FFFFFF' : ENCRE, { corps: h < 66, max: l - 34 }); if (pastille) { rond(ctx, x + 40, y + h / 2, 15, ENCRE); rond(ctx, x + 40, y + h / 2, 11.5, pastille); } zones.push({ x, y, l, h, f }); }
  function ecranMenu(titre, detail, liste, m) {
    const pas = Math.min(78, 600 / liste.length); voile(); zones = []; const n = liste.length, d = detail ? detail.split('\n') : [], h = 190 + d.length * 36 + n * pas, l = detail ? 860 : 720, y = 450 - h / 2, y0 = y + 132 + d.length * 36; dalle(800 - l / 2, y, l, h, OS); texte(titre, 800, y + 72, 62, ENCRE, { max: l - 90 });
    d.forEach((t, i) => texte(t, 800, y + 130 + i * 36, 27, '#7A5540', { corps: 1, max: l - 80 })); liste.forEach(([t, f, tenir, , pastille], i) => bouton(t, 530, y0 + i * pas, 540, pas - 12, () => { m.i = i; f(1); }, m.i === i, tenir && m.i === i, pastille)); texte(`Choisis avec les directions, valide avec ${VALIDER()}`, 800, y0 + n * pas + 20, 24, '#7A5540', { corps: 1, max: l - 80 });
  }
  function ecranReglage() {
    voile(); zones = []; const e = reglage.etat(), q = { gauche: 'Pousse le stick à gauche', droite: 'Pousse le stick à droite', haut: 'Pousse le stick en haut', bas: 'Pousse le stick en bas', action: 'Appuie sur le bouton pour tirer', second: 'Appuie sur le bouton pour le coup d’aile', tiers: 'Appuie sur le bouton pour attraper', pause: 'Appuie sur le bouton pour la pause' };
    dalle(300, 270, 1000, 320, NUIT); texte('Régler une manette', 800, 340, 56, '', { pierre: 1, bord: 12 }); texte(e.choisi === null ? 'Appuie sur un bouton de la manette à régler' : q[e.etape] || '', 800, 430, 36, OS, { corps: 1, max: 940 }); const refus = { pris: e.facultatif ? 'Ce bouton sert déjà. Garde-le une seconde pour passer cette étape' : 'Ce bouton sert déjà, choisis-en un autre', paire: 'Sépare d’abord les deux Joy-Con : garde L et R une seconde à l’accueil', perdue: 'Manette débranchée : rebranche-la' }[e.refus]; texte(refus || (e.choisi === null ? 'Relâche tout avant de commencer' : `Étape ${e.numero + 1} sur ${e.total}`), 800, 490, 26, refus ? '#FFA07A' : BRUME, { corps: 1, max: 940 }); if (e.facultatif) bouton('Passer cette étape', 640, 700, 320, 62, () => reglage.passer()); bouton('Annuler (Échap)', 640, 620, 320, 62, () => { reglage = null; toutBloquer(); });
  }
  function salon() {
    ctx.save(); ctx.translate(800, 84); ctx.rotate(-0.02); texte('Ptéro-Squad', 0, 0, 122, '', { bord: 26, pierre: 1 }); ctx.restore();
    texte(jeu === 'battle' ? 'Choisis ton ptéro, pars de ton coin et tire sur les autres. Le dernier en vol gagne la manche.' : mode === 'ensemble' ? 'De la préhistoire au futur, traversez le temps et arrêtez la météorite.' : mode === 'solo' ? 'Traverse les époques et bouscule les autres. Le plus gros score gagne.' : 'Traversez les époques. L’équipe au meilleur score par pilote gagne.', 800, 178, 29, OS, { corps: 1, max: 1440, bord: 8 }); const tous = participants();
    for (let i = 0; i < 8; i++) {
      const x = 52 + (i % 4) * 376, y = 210 + Math.floor(i / 4) * 212, l = 366, h = 198, j = tous.find(j => j.no === i);
      if (!j) { ctx.globalAlpha = 0.72; dalle(x, y, l, h, NUIT); ctx.globalAlpha = 1; touche('action', x + l / 2 - 62, y + 66, 22); texte('ou', x + l / 2 - 8, y + 67, 22, BRUME, { corps: 1 }); capuchon('Espace', x + l / 2 + 14, y + 67, 38); texte('Appuie', x + l / 2, y + 126, 28, OS, { corps: 1 }); texte('pour entrer', x + l / 2, y + 158, 24, BRUME, { corps: 1 }); continue; }
      const c = couleurDe(j); dalle(x, y, l, h, OS, { main: mix(c, OS, 0.45), mx: 200 }); if (mode === 'equipes') zones.push({ x, y, l, h, f: () => changerEquipe(j, 1) }); if (couche3) { ctx.save(); ctx.beginPath(); ctx.roundRect(x + 2, y + 2, 210, h - 4, 14); ctx.clip(); if (j.absent) ctx.globalAlpha = 0.45; const q = couche3.width / 1600; ctx.drawImage(couche3, x * q, y * q, 214 * q, h * q, x, y, 214, h); ctx.restore(); }
      const tx = x + 216, lx = 140; texte(j.robot ? `Robot ${j.no + 1}` : 'Joueur ' + (j.no + 1), tx, y + 38, 31, ENCRE, { al: 'left', max: lx }); texte(j.robot ? 'laisse sa place' : j.absent ? `Débranchée, ${Math.ceil(15 - j.absent)} s` : j.nomApp, tx, y + 74, 22, '#7A5540', { corps: 1, al: 'left', max: lx });
      symbole(signe(j), tx + 11, y + 114, 10); texte(modeReel() === 'solo' ? 'Pour soi' : mode === 'ensemble' ? 'Ensemble' : 'Équipe ' + NOMS_EQ[j.equipe], tx + 30, y + 116, 23, mode !== 'equipes' ? ENCRE : j.equipe === 2 ? '#6e4100' : EQUIPES[j.equipe].f, { corps: 1, al: 'left', max: lx - 30 }); if (!j.robot) texte('◄ ► pilote', tx, y + 157, 22, ENCRE, { corps: 1, al: 'left', max: lx });
    }
    dalle(52, 648, 900, 226, NUIT); const col = [84, 262, 508, 606, 716, 808], lig = [['', 'Manette', 'ZQSD', 'Flèches', 'IJKL', 'Pavé'], ['Tirer', 'action', 'Espace', 'Entrée', 'U', '0'], ['Coup d’aile', 'second', 'E', 'Maj', 'O', '.'], ['Attraper, super', 'tiers', 'A', '!', 'P', '+'], ['Pause', '+ ou −', 'Échap', '', '', '']];
    lig.forEach((r, i) => r.forEach((t, k) => { const Y = 676 + i * 34; if (k === 1 && i === 3) capuchon('gâchette', col[1] + 8, Y, 29); else if (k === 1 && i && i < 3) { touche(t, col[1] + 24, Y, 13); texte(['', 'bas ou gauche', 'droite ou haut'][i], col[1] + 50, Y + 1, 23, OS, { corps: 1, al: 'left' }); } else if (k > 1 && i && t) capuchon(t, col[k], Y, 29); else texte(t, col[k], Y, 23, !i || !k ? AMBRE : OS, { corps: 1, al: 'left' }); }));
    const nb = entrees.sources.filter(s => s.type === 'manette').length; texte((mode === 'equipes' ? '▲ ▼ équipe     ' : '') + '◄ ► pilote     Attraper : quitter sa place', 84, 850, 23, '#D6FF8A', { corps: 1, al: 'left', max: 580 }); texte(entrees.bloque ? 'Manettes bloquées ici' : nb ? `${nb} manette${nb > 1 ? 's' : ''}` : 'Clique ici pour les manettes', 930, 850, 23, AMBRE, { corps: 1, al: 'right', max: 250 });
    bouton('Parcours', 980, 646, 140, 54, () => { if (jeu === 'battle') changerJeu(); }, jeu === 'parcours'); bouton('Battle', 1126, 646, 140, 54, () => { if (jeu !== 'battle') changerJeu(); }, jeu === 'battle'); bouton(`Mode : ${MODES[modeReel()]}`, 1272, 646, 276, 54, () => changerMode(1)); bouton('Options et équipes (Pause)', 980, 708, 330, 50, () => options = { i: 0 }); bouton('Plein écran (F)', 1322, 708, 226, 50, pleinEcran);
    texte(`${mode === 'equipes' ? resume() + ', ' : ''}${DEFIS_NOMS[defi]}, ${jeu === 'battle' ? REGLES[regleB] : VOYAGES[voyage]}, vue ${VUES[vueChoix]}, ${combler ? `robots jusqu’à ${combler}` : 'sans robot'}${Son.muet ? ', son coupé' : Son.endormi ? ', clique pour le son' : ''}`, 1264, 780, 23, OS, { corps: 1, bord: 7, max: 560 });
    bouton(joueurs.length ? `Maintiens ${VALIDER()} pour choisir ton ptéro` : 'Appuie sur le bouton du bas ou Espace', 980, 800, 568, 76, () => joueurs.length ? lancer() : rejoindre(entrees.trouver('clavier:1')), true, tenue > 0);
  }
  /* Une carte par joueur : une rangée jusqu'à quatre, deux au-delà */
  function carte(i) { const n = joueurs.length, deux = n > 4, c = deux ? Math.ceil(n / 2) : n, r = deux ? Math.floor(i / c) : 0, nr = r ? n - c : c, l = Math.min(deux ? 384 : 400, 1540 / nr), h = deux ? 350 : 620, y = deux ? 128 + r * 364 : 148; return { x: 800 + (i - r * c - (nr - 1) / 2) * l - l / 2 + 7, y, l: l - 14, h, py: y + (deux ? 112 : 190), k: deux ? 0.95 : 1.6, deux }; }
  function ecranChoix() {
    voile(0.55); texte('Choisis ton ptéro', 800, 66, 78, '', { bord: 20, pierre: 1 }); joueurs.forEach((j, i) => { const c = carte(i), co = couleurDe(j); dalle(c.x, c.y, c.l, c.h, mix(co, OS, 0.8)); bloc(ctx, c.x + 6, c.y + 6, c.l - 12, c.deux ? 170 : 304, 14, mix(co, OS, 0.45)); if (j.pret) { ctx.globalAlpha = 0.35; bloc(ctx, c.x + 5, c.y + 5, c.l - 10, c.h - 12, 14, AMBRE); ctx.globalAlpha = 1; } });
    if (couche3) ctx.drawImage(couche3, 0, 0, 1600, 900);
    joueurs.forEach((j, i) => {
      const c = carte(i), P = PTEROS[j.esp], m = c.x + c.l / 2, d = c.deux; bloc(ctx, c.x + 10, c.y + 10, Math.min(c.l - 20, 170), 32, 9, fonce(couleurDe(j))); symbole(signe(j), c.x + 28, c.y + 26, 8); texte(nomJ(j), c.x + 44, c.y + 27, 22, OS, { corps: 1, al: 'left', max: Math.min(c.l - 60, 130) });
      const y = c.y + (d ? 200 : 350); texte(P.nom, m, y, d ? 34 : 46, ENCRE, { max: c.l - 70 }); texte(P.mot, m, y + (d ? 28 : 42), d ? 20 : 24, '#7A5540', { corps: 1, max: c.l - 24 });
      ['Dégâts', 'Cadence', 'Vitesse', 'Vie'].forEach((t, k) => { const Y = y + (d ? 54 : 84) + k * (d ? 21 : 33), X = c.x + (d ? 100 : 122), pas = (c.l - (d ? 116 : 142)) / 6; texte(t, c.x + 18, Y, d ? 19 : 24, ENCRE, { corps: 1, al: 'left' }); for (let q = 0; q < 6; q++) bloc(ctx, X + q * pas, Y - (d ? 6 : 9), pas - 4, d ? 11 : 17, 4, q < P.notes[k] ? [LAVE, AMBRE, '#2FB6A8', '#8FD14A'][k] : '#D9C4AC'); });
      if (!d) { texte(`Tir : ${P.arme}`, m, y + 220, 24, ENCRE, { corps: 1, max: c.l - 24 }); texte(`Super : ${P.supNom}`, m, y + 250, 24, '#8a3a12', { corps: 1, max: c.l - 24 }); }
      if (j.pret) { ctx.save(); ctx.translate(m, c.py + (d ? 30 : 60)); ctx.rotate(-0.08); texte('PRÊT !', 0, 0, d ? 50 : 72, AMBRE, { bord: 16 }); ctx.restore(); zones.push({ x: c.x, y: c.y, l: c.l, h: c.h, f: () => { j.pret = false; } }); }
      else { texte('◄', c.x + 28, c.py + 10, 40, ENCRE, { corps: 1 }); texte('►', c.x + c.l - 28, c.py + 10, 40, ENCRE, { corps: 1 }); zones.push({ x: c.x, y: c.y, l: c.l, h: c.h, f: () => valider(j) }, { x: c.x, y: c.py - 60, l: 70, h: 130, f: () => { j.esp = (j.esp + 7) % 8; j.bouge = 0.18; } }, { x: c.x + c.l - 70, y: c.py - 60, l: 70, h: 130, f: () => { j.esp = (j.esp + 1) % 8; j.bouge = 0.18; } }); }
    });
    if (joueurs.length <= 4) texte(`Gauche et droite pour changer, ${VALIDER()} pour valider`, 800, 806, 30, OS, { corps: 1, bord: 9 }); texte(String(Math.max(0, Math.ceil(choixT))), 1530, 66, 52, choixT < 10 ? '#FFA07A' : OS, { bord: 12 });
  }
  function fin() {
    voile(0.62); const m = partie, cl = m.classement(), un = cl.filter(c => c.rang === 1), bas = plateforme ? 0 : 40; let titre;
    if (m.mode === 'ensemble') titre = m.gagne ? 'La météorite est vaincue !' : 'La tribu est tombée'; else if (m.mode === 'solo') titre = un.length > 1 ? 'Égalité !' : `${nomJ(fiche(un[0].j.no))} gagne !`; else { const e = [...new Set(un.map(c => c.j.equipe))]; titre = e.length > 1 ? 'Égalité !' : `Victoire des ${EQUIPES[e[0]].nom} !`; }
    texte(titre, 800, 74 + bas, 88, '', { bord: 22, max: 1450, pierre: 1 });
    if (m.battle) texte(m.chrono ? 'Le plus de KO en deux minutes' : `Battle en ${m.but} manche${m.but > 1 ? 's' : ''} gagnée${m.but > 1 ? 's' : ''}`, 800, 152 + bas, 32, OS, { corps: 1, bord: 8 }); else if (m.mode === 'ensemble') { for (let i = 0; i < 3; i++) { const o = i < m.etoiles(), q = o ? 1 + 0.06 * Math.sin(T * 4 + i) : 1, p = cheminSymbole('etoile', 0, 0, 30 * q); ctx.save(); ctx.translate(680 + i * 76, 160 + bas); piece(ctx, p, o ? AMBRE : '#7A5540', { vol: 5, trait: 4 }); ctx.restore(); } texte(nouveauRecord ? `${total()} points, nouveau record !` : `${total()} points, record ${record}`, 900, 162 + bas, 30, OS, { corps: 1, al: 'left', bord: 8 }); texte(m.gagne ? '' : `${m.etape} époque${m.etape > 1 ? 's' : ''} traversée${m.etape > 1 ? 's' : ''} sur ${m.route.length}`, 640, 162 + bas, 28, OS, { corps: 1, al: 'right', bord: 8 }); }
    else if (m.mode === 'equipes') { const es = [...new Set(m.js.map(j => j.equipe))].sort((a, b) => m.totalEquipe(b) - m.totalEquipe(a)), l = 320; es.forEach((e, i) => { const x = 800 + (i - (es.length - 1) / 2) * (l + 14) - l / 2; dalle(x, 130 + bas, l, 62, EQUIPES[e].f); texte(`${EQUIPES[e].nom} : ${m.totalEquipe(e)} par pilote`, x + l / 2, 162 + bas, 27, OS, { max: l - 30 }); }); } else texte(m.gagne ? 'Et la météorite est vaincue !' : `La course s’arrête : ${m.E.nom}`, 800, 152 + bas, 32, OS, { corps: 1, bord: 8 });
    const n = cl.length, larg = Math.min(190, 1540 / n); cl.forEach(({ rang }, i) => { if (rang === 1 && (m.rivaux || m.gagne)) halo2(ctx, 800 + (i - (n - 1) / 2) * larg, 292 + bas, 130, '#FFE08A', 0.6); }); if (couche3) ctx.drawImage(couche3, 0, 0, 1600, 900); cl.forEach(({ j, rang }, i) => { const f = fiche(j.no), x = 800 + (i - (n - 1) / 2) * larg, g = rang === 1 && (m.rivaux || m.gagne), s = g ? Math.abs(Math.sin(T * 4 + i)) * 16 : 0;  dalle(x - larg / 2 + 5, 384 + bas, larg - 10, 74, fonce(f.coul)); symbole(signe(f), x - larg / 2 + 24, 408 + bas, 8); texte(nomJ(f), x - larg / 2 + 38, 410 + bas, 24, OS, { corps: 1, al: 'left', max: larg - 54 }); texte(`${m.rivaux ? rang + (rang === 1 ? 'er' : 'e') + '   ' : ''}${m.battle ? (m.chrono ? `${j.kos} KO` : `${j.victoires} manche${j.victoires > 1 ? 's' : ''}, ${j.kos} KO`) : Math.round(j.score)}`, x, 440 + bas, 27, '#FFE08A', { max: larg - 24 }); });
    const S = [...(m.battle ? [['tues', 'Terreur du ciel', 'KO']] : []), ['supers', 'Grand spectacle', 'super'], ['sauves', 'Bon cœur', 'sauvetage'], ...(m.battle ? [] : [['tues', 'Fine gâchette', 'bête']]), ['renvois', 'Raquette', 'tir# renvoyé'], ['coups', 'Grosse brute', 'coup'], ['ambres', 'Trésorier', 'ambre'], ['oeufs', 'Omelette', 'fois dans l’œuf']], prix = S.map(([k, t, u]) => { const j = m.js.slice().sort((a, b) => b.stats[k] - a.stats[k])[0]; return { j, t, v: j.stats[k], u }; }).filter(p => p.v > 0 && !(m.battle && (p.t === 'Trésorier' || p.t === 'Omelette'))).slice(0, 5);
    if (n > 1) prix.forEach((p, i) => { const l = 292, x = 800 + (i - (prix.length - 1) / 2) * (l + 12) - l / 2, y = 484 + bas; dalle(x, y, l, 116, OS); tetePortrait(fiche(p.j.no), x + 50, y + 64, 0.95); texte(p.t, x + 184, y + 30, 24, ENCRE, { max: 180 }); texte(nomJ(fiche(p.j.no)), x + 184, y + 61, 23, fonce(fiche(p.j.no).coul), { corps: 1, max: 180 }); texte(p.u.startsWith('fois') ? `${p.v} ${p.u}` : `${p.v} ${p.v > 1 ? (p.u.includes('#') ? p.u.replace('#', 's') + 's' : p.u === 'KO' ? p.u : p.u + 's') : p.u.replace('#', '')}`, x + 184, y + 91, 21, '#7A5540', { corps: 1, max: 180 }); });
    if (!plateforme) bouton(`Maintiens ${VALIDER()} pour continuer`, 480, 720, 640, 80, versSalon, true, tenue > 0);
  }

  /* ---------- Branchement dans la plateforme ---------- */
  const signeDe = (j, pris) => { const v = SYMBOLES.indexOf(j.symbole), n = v >= 0 && !pris.includes(v) ? v : SYMBOLES.findIndex((_, i) => !pris.includes(i)); pris.push(n); return n; }, coulDe = c => /^#[0-9a-f]{6}$/i.test(c) ? c : undefined;
  function demarrer({ joueurs: l = [], robots: r = 0, ordis, options: o = {}, son, mode: md } = {}) {
    versSalonMuet(); reprendre(true); regler(son); reglage = null; l = Array.isArray(l) ? l.filter(j => j && typeof j === 'object') : []; o = o || {};
    joueurs = l.slice(0, MAX).map((j, i) => ({ no: i, nom: String(j.nom || `J${i + 1}`).slice(0, 12), app: String(j.source || ''), nomApp: 'Manette', look: Number.isInteger(j.tete) && j.tete >= 0 && j.tete < 8 ? j.tete : i, couleur: coulDe(j.couleur), equipe: Number.isInteger(j.equipe) && j.equipe >= 0 && j.equipe < 4 ? j.equipe : i % 2, absent: 0 }));
    mode = MODES[md] ? md : 'ensemble'; defi = Object.hasOwn(DEFIS, o.defi) ? o.defi : 'normal'; voyage = Object.hasOwn(VOYAGES, o.voyage) ? o.voyage : 'normal'; vueChoix = Object.hasOwn(VUES, o.vue) ? o.vue : 'auto'; jeu = Object.hasOwn(JEUX, o.jeu) ? o.jeu : 'parcours'; regleB = Object.hasOwn(REGLES, String(o.battle)) ? String(o.battle) : '3'; for (const j of joueurs) j.esp = dernierEsp[j.app + j.look] ?? j.look; const pris = []; joueurs.forEach((j, i) => { j.signe = signeDe(l[i], pris); }); robotsFixes = Array.isArray(ordis) ? ordis.filter(j => j && typeof j === 'object').slice(0, MAX - joueurs.length).map(j => ({ ...j, couleur: coulDe(j.couleur), signe: signeDe(j, pris) })) : Math.max(0, Math.min(MAX - joueurs.length, Math.floor(r) || 0)); if (!joueurs.length) { robotsFixes = null; return; } plateforme = true; lancer(); if (o.choix === 'non') partirEnVol();
  }
  const regler = s => { const c = s && typeof s === 'object' ? s.coupe : typeof s === 'boolean' ? !s : undefined; if (c !== undefined) Son.couper(c); };
  function versSalonMuet() { reprendre(true); plateforme = false; if (etat !== 'salon') versSalon(); }
  // La vue de chacun, dessinée par son téléphone à partir d'une copie de la partie
  let vuePartie = null, vueEre = -1; const vueScene = {}, vueParts = [], vueOndes = [];
  if (window.KayouJeu && KayouJeu.miroir) KayouJeu.miroir({ rail: true, classes: { Partie, Battle }, sans: ['evts', 'garde', 'app', 'source', 'chauffe'], monde: () => S3.w, lisse: ['x', 'y', 't', 'phaseT', 'rot', 'angle', 'vise', 'a', 'dist', 'T', 'mort', 'charge'],
    prendre: () => etat === 'jeu' && partie ? [partie, Object.assign(vueScene, { fiches: fiches.map((f, i) => Object.assign(vueScene.fiches?.[i] || {}, { no: f.no, look: f.look, esp: f.esp, coul: f.coul, sig: f.sig })), dist, T, nos: joueurs.map(j => j.no) })] : null,
    dessiner([p, q], dt) {
      if (p !== vuePartie) { vuePartie = p; S3.oublier(); vueEre = -1; } if (p.ere !== vueEre) { vueEre = p.ere; S3.nettoyer(p.ere, !!p.battle); S3.chauffer(p.ere, q.fiches, !!p.battle); } S3.preparer(p.phase === 'vagues' ? 3 : 10);
      S3.dessiner({ partie: p, ere: p.ere, fiches: q.fiches, dist: q.dist, t: q.T, dt, parts: vueParts, ondes: vueOndes, secousse: [0, 0], u: p.phase === 'tunnel' ? p.phaseT : -1, vueHaut: false });
    },
    vueDe: (v, p, q) => { const no = q.nos[v.joueur]; return S3.vueDe(v, p, p.js.find(j => j.no === no), q.fiches.find(f => f.no === no)); } });
  const API = { demarrer, pause() { mettrePause('Pause', null, true); if (plateforme) { gele = true; Son.geler(true); } }, reprendre: () => reprendre(true), arreter: versSalonMuet, son: regler, remplacer({ joueur, robot }) { if (plateforme && joueurs[joueur]) joueurs[joueur].remplace = !!robot; } };
  addEventListener('message', e => { if (window.parent === window || e.source !== window.parent || typeof e.data?.type !== 'string' || !e.data.type.startsWith('kayou:')) return; const n = e.data.type.slice(6); if (Object.hasOwn(API, n)) API[n](e.data); });
  window.ptero = { ...API, S3, entrees, get etat() { return { etat, joueurs, partie, pause, options, mode, combler, defi, voyage, jeu, regleB, vue3, choixT }; }, partirEnVol, regler(o) { if (o.combler !== undefined) combler = o.combler; if (o.mode) mode = o.mode; if (o.defi) defi = o.defi; if (o.voyage) voyage = o.voyage; if (o.jeu) jeu = o.jeu; if (o.battle) regleB = String(o.battle); if (o.vue) vueChoix = o.vue; poserVue(); if (o.fixe) fixe = true; if (o.sansImage !== undefined) sansImage = o.sansImage; if (o.qualite !== undefined) S3.w.regle(o.qualite); }, get qualite() { return [S3.w.qualite, leger]; }, image(dt = PAS) { peindre3(dt); peindre(); }, avancer(s) { for (let i = 0; i < s * 60; i++) etape(PAS); T += s; } };
  Promise.race([Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { requestAnimationFrame(t => { avant = t; tourner(t); }); if (window.parent !== window) window.parent.postMessage({ type: 'kayou:pret', jeu: 'ptero-squad' }, '*'); });
})();
