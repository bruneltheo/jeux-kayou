/* Écrans, joueurs, boucle de jeu et branchement dans la plateforme. L'accueil, les menus et les pannes de manette reprennent ceux de l'esquive. */
(() => {
  const vue = document.getElementById('vue'), toile = document.getElementById('jeu'), MAX = 8, COMBLER = [0, 2, 3, 4, 5, 6, 7, 8], TENIR = 0.8, PAS = 1 / 60;
  ctx = toile.getContext('2d'); let S = null, demo = null; // S : la scène en 3D ; demo : la partie de robots qui tourne derrière l'accueil
  const NOMS_TOUCHES = { 'clavier:1': ['Z', 'S', 'Espace', 'E', 'A'], 'clavier:2': ['↑', '↓', 'Entrée', 'Maj droite', '!'], 'clavier:3': ['I', 'K', 'U', 'O', 'P'], 'clavier:4': ['8', '5', '0', '.', '+'] };
  const entrees = window.Manettes || creerEntrees(), lireTout = () => { const l = entrees.lire(); for (const s of l) { s.ok = s.action; s.appui.ok = s.appui.action; } return l; };
  const coupMur = [];
  let fixe = false, enPanne = false, ech = 1, ox = 0, oy = 0, etat = 'salon', T = 0, avant = 0, reste = 0;
  let joueurs = [], robotsFixes = null, combler = 4, mode = 'ensemble', equipesRobots = {}, repartition = null, vagues = 12, difficulte = 2, carte = 'plaine', partie = null, finT = 0, pause = null, options = null, reglage = null, ralenti = 0, secousse = 0, banniere = null, message = null, messageT = 0;
  let ailleurs = false, reposDecor = 0, arret = 0, gele = false, dtVue = 0;
  let textes = [], tenue = 0, bloque = new Set(), zones = [], souris = { x: -1, y: -1 }, plateforme = false;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prevenir = (type, d) => { if (plateforme && window.parent !== window) window.parent.postMessage({ type: `kayou:${type}`, jeu: 'chateau-magnon', ...d }, '*'); };

  function taille() { const d = Math.min(1.5, devicePixelRatio || 1), l = innerWidth, h = innerHeight; ech = Math.min(l / 1600, h / 900) * d; toile.width = l * d; toile.height = h * d; ox = (l * d - 1600 * ech) / 2; oy = (h * d - 900 * ech) / 2; if (S) S.taille(l, h); }
  addEventListener('resize', taille); taille();
  const pos = e => { const r = toile.getBoundingClientRect(), d = toile.width / r.width; return { x: ((e.clientX - r.left) * d - ox) / ech, y: ((e.clientY - r.top) * d - oy) / ech }; };
  const dedans = z => souris.x > z.x && souris.x < z.x + z.l && souris.y > z.y && souris.y < z.y + z.h;
  toile.addEventListener('pointermove', e => { souris = pos(e); toile.style.cursor = zones.some(dedans) ? 'pointer' : 'default'; });
  toile.addEventListener('pointerdown', e => { Son.reveiller(); window.focus(); souris = pos(e); const z = zones.filter(dedans).pop(); if (z) { Son.jouer('menu'); z.f(); } });
  addEventListener('keydown', e => { Son.reveiller(); if (plateforme || e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === 'm' || e.key === 'M') Son.basculer(); if (e.key === 'f' || e.key === 'F') pleinEcran(); });
  addEventListener('focus', () => ailleurs = false); addEventListener('blur', () => { ailleurs = true; if (etat === 'jeu' && !pause) mettrePause('Pause'); });
  function pleinEcran() { const non = () => dire('Pour le plein écran, clique sur le bouton ou appuie sur F11'); try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(non); } catch (e) { non(); } }
  function dire(t) { message = t; messageT = 3.5; }
  function mettrePause(titre, detail, muet) { if (etat !== 'jeu' || pause) return; pause = { titre: titre || 'Pause', detail, i: 0 }; toutBloquer(); Son.musique(false); if (muet) return; prevenir('pause'); }
  function reprendre(muet) { gele = false; Son.geler(false); if (!pause) return; pause = null; toutBloquer(); if (muet !== true) prevenir('reprise'); }
  const toutBloquer = () => { for (const s of entrees.sources) bloque.add(s.id); tenue = 0; };

  /* ---------- Participants ---------- */
  const nomEq = e => ['rouge', 'bleue', 'jaune', 'violette'][e];
  /* Chacun pour soi : chaque participant forme sa propre équipe, à sa couleur. L'équipe choisie reste en mémoire. */
  const MODES = { ensemble: 'tous ensemble', solo: 'chacun pour soi', equipes: 'château contre château' }, changerCarte = d => { const l = Object.keys(CARTES); carte = l[(l.indexOf(carte) + (d || 1) + l.length) % l.length]; if (etat === 'salon') demo = null; }, changerMode = d => { const m = Object.keys(MODES); mode = m[(m.indexOf(mode) + (d || 1) + 3) % 3]; };
  const signe = j => j.signe ?? j.no; // couleur et symbole de la personne, donnés par la plateforme ou par la place
  const equipeDe = j => mode === 'equipes' ? j.equipe : SOLO + signe(j); // hors duel, chacun garde sa couleur
  const participants = () => joueurs.concat(robots()).sort((a, b) => a.no - b.no);
  const changerEquipe = (j, d) => { const e = (j.equipe + d + 2) % 2; if (j.robot) { robots().forEach(r => equipesRobots[r.no] = r.equipe); equipesRobots[j.no] = e; } else j.equipe = e; };
  function resume() { return [0, 1].map(e => participants().filter(j => j.equipe === e).length).join(' contre '); }
  const nbEquipe = e => joueurs.filter(j => j.equipe === e).length;
  const lookLibre = () => [0, 1, 2, 3, 4, 5, 6, 7].find(i => !joueurs.some(j => j.look === i)) || 0;
  function nomSource(s) { const m = entrees.sources.filter(o => o.type === 'manette' && o.nom === s.nom); return m.length > 1 ? `${s.nom} ${m.indexOf(s) + 1}` : s.nom; }
  function rejoindre(s) {
    if (joueurs.length >= MAX) { dire('La partie est complète : 8 joueurs maximum'); return; }
    let no = 0; while (joueurs.some(j => j.no === no)) no++; joueurs.push({ no, app: s.id, type: s.type, nomApp: nomSource(s), look: lookLibre(), equipe: equipesRobots[no] ?? (nbEquipe(0) <= nbEquipe(1) ? 0 : 1), absent: 0 });
    joueurs.sort((p, q) => p.no - q.no); bloque.add(s.id); Son.jouer('rejoint'); entrees.vibrer(s.id, 0.4, 120);
  }
  const partir = j => { joueurs = joueurs.filter(k => k !== j); Son.jouer('vide'); };
  function robots() {
    const liste = Array.isArray(robotsFixes) ? robotsFixes : [], r = [], pris = joueurs.map(j => j.look), total = robotsFixes === null ? combler : Math.min(MAX, joueurs.length + (liste.length || +robotsFixes || 0));
    for (let no = 0; joueurs.length + r.length < total; no++) { if (joueurs.some(j => j.no === no)) continue; const voulu = liste[r.length] || {}, libre = l => l >= 0 && l < 8 && !pris.includes(l), look = libre(voulu.tete) ? voulu.tete : [0, 1, 2, 3, 4, 5, 6, 7].find(libre) || 0; pris.push(look); r.push({ no, robot: true, look, nom: voulu.nom && String(voulu.nom).slice(0, 12), signe: voulu.signe, equipe: robotsFixes === null ? equipesRobots[no] : Number.isInteger(voulu.equipe) ? voulu.equipe % 2 : undefined }); }
    /* Les robots sans équipe choisie complètent les plus petites */
    const nb = [0, 1].map(e => nbEquipe(e) + r.filter(j => j.equipe === e).length), eqs = [0, 1].filter(e => nb[e]); for (const e of [0, 1]) if (eqs.length < 2 && !eqs.includes(e)) eqs.push(e);
    for (const j of r) if (j.equipe === undefined) { j.equipe = eqs.slice().sort((a, b) => nb[a] - nb[b])[0]; nb[j.equipe]++; }
    return r;
  }
  function lancer() {
    if (!joueurs.length) { dire('Il faut au moins un joueur : appuie sur le bouton du bas ou Espace'); return; }
    const tous = participants(); let m = mode; if (m === 'equipes' && ![0, 1].every(e => tous.some(j => j.equipe === e))) { if (!plateforme) { dire('Il faut quelqu’un dans chaque château : ajoute un robot ou change une équipe'); return; } m = 'ensemble'; }
    partie = new Partie(tous.map(j => ({ no: j.no, robot: !!j.robot, equipe: j.equipe })), { mode: m, vagues, difficulte, carte }); partie.fiches = tous.map(j => ({ ...j, eq: m === 'equipes' ? j.equipe : SOLO + signe(j) }));
    repartition = options = pause = banniere = null; etat = 'jeu'; reste = ralenti = arret = 0; textes = []; lent = 0; for (const j of joueurs) { j.garde = {}; j.remplace = false; }
    demo = null; S.nouvelle(partie, partie.fiches.map(vueFiche), couleurFiche); S.lieu(0, true); toutBloquer(); Son.jouer('go');
  }
  const couleurFiche = f => EQUIPES[f.eq].c, vueFiche = f => { f.signe = signe(f); return f; };
  /* Derrière l'accueil, des robots défendent un château */
  function lancerDemo() { demo = new Partie([0, 1, 2, 3].map(no => ({ no, robot: true })), { vagues: 12, difficulte: 1, carte }); demo.vague = 2; S.nouvelle(demo, [0, 1, 2, 3].map(no => ({ no, look: (no * 3 + 2) % 8, eq: SOLO + no, signe: no })), couleurFiche); S.lieu(Math.floor(Math.random() * S.lieux), true); }
  function versSalon() { if (plateforme) { prevenir('quitte'); mode = 'ensemble'; } plateforme = false; robotsFixes = null; etat = 'salon'; partie = null; pause = options = null; demo = null; toutBloquer(); }
  const fiche = no => partie.fiches.find(j => j.no === no);
  const nomJ = j => j.nom || (j.robot && `Robot ${j.no + 1}`) || 'J' + (j.no + 1);

  /* ---------- Menus parcourus à la manette, au clavier ou à la souris ---------- */
  const menuPause = () => [['Reprendre', reprendre], [Son.muet ? 'Remettre le son' : 'Couper le son', () => Son.basculer()], ['Plein écran', pleinEcran], ['Quitter la partie (maintenir)', versSalon, true]];
  /* Une ligne : [texte, action(sens), maintien demandé, réglable à gauche et à droite] */
  const menuOptions = () => [
    [`Mode : ${MODES[mode]}`, changerMode, false, true], [`Map : ${CARTES[carte].nom}`, changerCarte, false, true],
    ...(mode !== 'equipes' ? [] : [[`Équipes : ${resume()}`, () => { repartition = { i: 0 }; toutBloquer(); }]]),
    [combler ? `Robots : compléter à ${combler} joueurs` : 'Robots : aucun', d => combler = COMBLER[(COMBLER.indexOf(combler) + d + COMBLER.length) % COMBLER.length], false, true],
    [`Durée : ${vagues} vagues, environ ${vagues === 8 ? 8 : 12} minutes`, () => vagues = vagues === 8 ? 12 : 8, false, true], [`Difficulté : ${DIFF[difficulte]}`, d => difficulte = (difficulte - 1 + d + 3) % 3 + 1, false, true],
    [Son.muet ? 'Son : coupé' : 'Son : activé', () => Son.basculer(), false, true], ['Plein écran', pleinEcran], ...paires().map(p => [`Joy-Con ${p.index + 1} : ${entrees.separee(p) ? 'L et R séparés, 2 joueurs' : 'L et R réunis, 1 joueur'}`, () => separer(p), false, true]), ['Régler une manette', () => { options = null; reglage = entrees.creerReglage(); }], ['Fermer', () => { options = null; toutBloquer(); }]];
  /* Une paire de Joy-Con vaut deux joueurs ou un seul. Une manette que Steam montre comme une Xbox peut aussi être une paire : elle est proposée si elle s'annonce comme telle. */
  const paires = () => [...navigator.getGamepads()].filter(p => p && p.connected && entrees.separable(p)), separer = p => { entrees.separer(p, !entrees.separee(p)); joueurs = joueurs.filter(j => !(j.app + ':').startsWith(`pad:${p.index}:`)); toutBloquer(); };
  const DIFF = ['', 'tranquille', 'normale', 'féroce'];
  /* Qui joue avec qui : joueurs et robots, une ligne chacun */
  const menuEquipes = () => [...participants().map(j => [`${nomJ(j)} : équipe ${nomEq(j.equipe)}`, d => changerEquipe(j, d), false, true, EQUIPES[j.equipe].c]), ['Retour', () => { repartition = null; toutBloquer(); }]];
  function parcourir(m, liste, srcs, dt) {
    for (const s of srcs) { if (!s.ok) bloque.delete(s.id); if (s.appui.bas || s.appui.haut) { m.i = (m.i + (s.appui.bas ? 1 : liste.length - 1)) % liste.length; tenue = 0; Son.jouer('menu'); } }
    m.i = Math.min(m.i, liste.length - 1); const [, f, tenir, reglable] = liste[m.i], prets = srcs.filter(s => s.ok && !bloque.has(s.id));
    if (tenir) { if (prets.length) { tenue += dt; if (tenue > TENIR) { tenue = 0; f(); toutBloquer(); } } else tenue = 0; } else if (prets.length) { prets.forEach(s => bloque.add(s.id)); Son.jouer('menu'); f(1); } else if (reglable) for (const s of srcs) if (s.appui.gauche || s.appui.droite) { Son.jouer('menu'); f(s.appui.droite ? 1 : -1); break; }
  }
  function maintien(srcs, dt, f) { for (const s of srcs) if (!s.ok) bloque.delete(s.id); if (srcs.some(s => s.ok && !bloque.has(s.id))) { tenue += dt; if (tenue > TENIR) { tenue = 0; toutBloquer(); f(); } } else tenue = 0; }

  /* ---------- Une image ---------- */
  function tourner(ms) {
    requestAnimationFrame(tourner); const brut = (ms - avant) / 1000 || 0, dt = Math.min(0.1, brut); avant = ms; T += dt; messageT -= dt; dtVue = dt; adapter(brut * 1000);
    try { etape(dt); peindre(); enPanne = false; } catch (e) { if (!enPanne) console.error(e); enPanne = (+enPanne || 0) + 1; if (enPanne === 90) parent.postMessage({ type: 'kayou:erreur' }, '*'); } // une erreur ne fige pas la partie
  }
  /* Ordinateur lent : la 3D s'allège toute seule (grain, trait, finesse), puis ses ombres et sa résolution */
  let lent = 0; const adapter = ms => { if (fixe || !S || etat === 'salon' || ms <= 0 || ms > 1500) return; S.w.mesure(ms); if (S.w.qualite < 2) return; lent = ms > 30 ? lent + ms : Math.max(0, lent - ms * 0.5); if (lent > 4000 && S.w.soleil.castShadow) { S.w.soleil.castShadow = false; lent = 0; } else if (lent > 4000 && !S.w.reduit) { S.w.reduit = true; S.w.rendu.setPixelRatio(0.55); } };
  function etape(dt) {
    if (gele) return; // la plateforme affiche sa propre pause
    entrees.fusion = etat === 'salon'; // réunir ou séparer deux Joy-Con : seulement à l'accueil
    const srcs = lireTout(), par = id => srcs.find(s => s.id === id); if (srcs.some(s => s.ok)) Son.reveiller();
    if (etat !== 'jeu' || pause) { const debut = performance.now(); while (performance.now() - debut < 9 && S.preparer()); } else if ((reposDecor -= dt) < 0) { reposDecor = 0.35; S.preparer(); } // les modèles se fabriquent hors des combats, puis petit à petit
    if (etat === 'salon') { if (!demo || demo.phase === 'fin') lancerDemo(); demo.maj(Math.min(dt, 0.034), {}); for (const e of demo.evts) { S.z = e.z; if (e.nom === 'tir') S.tir(e.no, e.a); if (e.nom === 'mort') S.mort(e.type, e.x, e.y, e.camp, e.ech); if (e.nom === 'boum') S.boum(e.x, e.y, e.r); } demo.evts.length = 0; }
    if (reglage) { reglage.avancer(); const e = reglage.etat(), pad = e.choisi !== null && [...navigator.getGamepads()].find(p => p && p.index === e.choisi), tient = !!pad && pad.buttons.some(b => b.pressed);
      tenue = e.refus === 'perdue' || (e.facultatif && e.refus === 'pris' && tient) ? tenue + dt : 0; if (e.refus === 'perdue' && tenue > 3) { reglage = null; toutBloquer(); dire('Réglage annulé : manette débranchée'); return; } if (e.facultatif && tenue > 1) { tenue = 0; reglage.passer(); }
      if (reglage.etat().fini || srcs.some(s => s.id === 'clavier:1' && s.appui.pause)) { if (reglage.etat().fini) dire('Manette réglée et mémorisée'); reglage = null; toutBloquer(); } return; }
    if (etat === 'salon') {
      Son.musique(true, 0.15);
      if (options) { if (srcs.some(s => s.appui.pause)) { if (repartition) repartition = null; else options = null; toutBloquer(); } else if (repartition) parcourir(repartition, menuEquipes(), srcs, dt); else parcourir(options, menuOptions(), srcs, dt); return; }
      for (const s of srcs) {
        const j = joueurs.find(j => j.app === s.id); if (s.appui.pause) { options = { i: 0 }; toutBloquer(); return; } if (!j) { if (s.appui.ok) rejoindre(s); continue; }
        j.nomApp = nomSource(s);
        if (s.appui.gauche || s.appui.droite) { const d = s.appui.droite ? 1 : 7; do j.look = (j.look + d) % 8; while (joueurs.some(k => k !== j && k.look === j.look)); Son.jouer('menu'); }
        if (s.appui.haut || s.appui.bas) { if (mode !== 'equipes') dire(`Mode ${MODES[mode]} : change de mode pour jouer château contre château`); else changerEquipe(j, s.appui.bas ? 1 : -1); Son.jouer('menu'); }
        if (s.appui.tiers) partir(j);
      }
      for (const j of joueurs.slice()) { j.absent = par(j.app) ? 0 : j.absent + dt; if (!j.absent) j.perdu = j.laisse = false; if (j.absent > 15) partir(j); } // une coupure courte ne fait pas perdre sa place
      maintien(srcs.filter(s => joueurs.some(j => j.app === s.id)), dt, lancer); return;
    }
    /* Manette perdue : jamais de réattribution silencieuse, il faut appuyer pour reprendre la place */
    if (!plateforme) for (const j of joueurs) if (!j.perdu && !par(j.app)) { j.perdu = true; if (etat === 'jeu') { pause = null; mettrePause(`Manette de ${nomJ(j)} déconnectée`, 'perdu'); } }
    const perdus = joueurs.filter(j => j.perdu); if (etat === 'jeu' && partie.phase !== 'fin' && perdus.length && !pause && !perdus.every(j => j.laisse)) mettrePause(`Manette de ${nomJ(perdus[0])} déconnectée`, 'perdu');
    if (perdus.length) for (const s of srcs) if (s.appui.ok && (pause || etat !== 'jeu' || s.type === 'manette') && !joueurs.some(j => !j.perdu && j.app === s.id) && perdus.length) { let k = perdus.findIndex(j => j.app === s.id); if (k < 0) k = Math.max(0, perdus.findIndex(j => !par(j.app))); const j = perdus.splice(k, 1)[0]; j.app = s.id; j.type = s.type; j.perdu = j.laisse = false; bloque.add(s.id); Son.jouer('rejoint'); dire(`${nomJ(j)} est de retour`); if (pause) { pause.titre = perdus.length ? `Manette de ${nomJ(perdus[0])} déconnectée` : 'Pause'; pause.detail = perdus.length ? 'perdu' : null; } }
    let actifs = srcs.filter(s => joueurs.some(j => !j.perdu && j.app === s.id)); if (!actifs.length) actifs = srcs;
    if (etat === 'jeu') {
      if (plateforme && pause && (pause.t = (pause.t || 0) + dt) < 1) return; // sans réponse de la plateforme, le jeu montre son propre menu
      if (actifs.some(s => s.appui.pause) || srcs.some(s => s.id === 'clavier:1' && s.appui.pause && !actifs.includes(s))) { if (pause) reprendre(); else mettrePause('Pause'); }
      if (pause) { Son.musique(false); for (const j of joueurs) if (j.perdu) j.laisse = true; parcourir(pause, menuPause(), actifs, dt); return; }
      const p = partie, boss = p.camps.some(c => c.dinos.some(d => d.D.gros)); Son.musique(true, p.phase === 'choix' ? 0.15 : boss ? 0.105 : 0.135 - 0.02 * p.vague / p.N);
      const cmds = {}; for (const j of joueurs) { const s = !j.perdu && !j.remplace && par(j.app), e = p.js.find(c => c.no === j.no); e.robot = !s; if (!s) continue; if (!s.ok) bloque.delete(s.id); const g = j.garde || (j.garde = {}), libre = !bloque.has(s.id);
        if (s.appui.second) g.second = true; if (s.appui.haut) g.dy = -1; if (s.appui.bas) g.dy = 1; if (s.appui.ok && libre) g.ok = true; const camp = p.camps.find(c => c.js.includes(e)); cmds[j.no] = { x: camp.no ? -s.x : s.x, y: s.y, tir: s.action && libre, tiers: s.tiers, ...g }; }
      if (arret > 0) { arret -= dt; effets(dt); return; }
      ralenti = Math.max(0, ralenti - dt); reste += dt * (ralenti > 0 ? 0.35 : 1);
      while (reste >= PAS && etat === 'jeu') { reste -= PAS; if (p.phase === 'fin') { finT += PAS; if (finT > 1.6) clore(); continue; } p.maj(PAS, cmds); for (const j of joueurs) { j.garde = {}; const c = cmds[j.no]; if (c) c.second = c.ok = c.dy = 0; } evenements(); if (p.phase === 'fin') { finT = 0; ralenti = 1; } }
      S.lieu(Math.min(4, Math.floor(p.vague / p.N * 5)));
      effets(dt); return;
    }
    Son.musique(etat === 'fin', 0.13); finT += dt; effets(dt); if (finT > 1 && !plateforme) maintien(actifs, dt, versSalon);
  }
  function clore() {
    finT = 0; toutBloquer(); reste = 0; etat = 'fin'; const p = partie, l = p.classement();
    prevenir('fin', { classement: l.map(({ j, s, rang, c }) => { const f = fiche(j.no); return { rang, joueur: f.robot ? null : f.no, nom: nomJ(f), score: s, robot: !!f.robot, ...(p.duel ? { equipe: c.no } : {}) }; }), ...(p.mode === 'ensemble' ? { gagne: p.tenu, etoiles: p.camps[0].etoiles } : {}), vague: p.vague + 1 });
  }


  /* ---------- Effets ---------- */
  const eclats = (x, y, n, cs, v, terre) => S.eclats(x, y, n, cs, v, terre);
  const flotte = (t, x, y, c, g) => { for (const q of textes) if (Math.abs(q.x - x) < 150 && Math.abs(q.y - q.a * 55 - y) < 36) y -= 38; textes.push({ t, x, y, c, g: g || 32, a: 0 }); };
  const POUSSIERE = ['#F3D9A8', '#C9A878', '#FFF3D6'];
  const BOUE = ['#8a5a38', '#b98556', '#6b4a35'];
  function effets(dt) {
    if (secousse > 0) { S.secoue(secousse); secousse = 0; } for (const t of textes) t.a += dt; textes = textes.filter(t => t.a < 1.3); if (banniere && (banniere.t += dt) > banniere.d) banniere = null;
  }
  function evenements() {
    for (const e of partie.evts) {
      S.z = e.z || 0; const { x, y, nom } = e, f = e.no !== undefined && fiche(e.no), app = f && !f.robot && f.app, cible = e.a !== undefined && fiche(e.a); // cible : celui qui reçoit
      if (nom === 'tir') { S.tir(e.no, e.a); Son.jouer('tir_' + e.a, 0.07); if (app && e.a !== 'minigun') entrees.vibrer(app, 0.12, 40); continue; }
      if (nom === 'mort') { const gros = DINOS[e.type].gros; Son.jouer(gros ? 'mortG' : 'mortP'); S.mort(e.type, x, y, e.camp, e.ech); eclats(x, y, gros ? 34 : 9, [OS, AMBRE, LAVE], gros ? 620 : 330); if (gros) { secousse = 0.6; ralenti = 0.5; flotte(`${DINOS[e.type].nom} vaincu !`, x, y - 120, AMBRE, 52); } continue; }
      if (nom === 'touche') { Son.jouer('touche', 0.06); if (e.gros) S.etoile(x, y, 0.55); eclats(x, y, e.gros ? 6 : 3, [OS, '#FFE08A'], 220); continue; }
      if (nom === 'boum') { Son.jouer('boum'); S.boum(x, y, e.r); secousse = Math.max(secousse, 0.12); continue; }
      Son.jouer(nom === 'defaite' || nom === 'victoire' ? nom : nom === 'niveau' ? 'niveau' : nom);
      if (nom === 'sol') eclats(x, y, 3, POUSSIERE, 120, true);
      if (nom === 'vague') { if (partie.vague) Son.jouer('corne'); banniere = { t: 0, d: 2.5, txt: `Vague ${partie.vague + 1}`, sous: e.titre }; }
      if (nom === 'repousse') { banniere = null; Son.jouer('victoire'); }
      if (nom === 'gros') { secousse = 0.5; flotte(`${DINOS[e.type].nom} !`, partie.carte === 'plaine' ? (e.camp ? 260 : 1340) : borne(x, 260, 1340), partie.carte === 'plaine' ? 330 : Math.max(220, y), '#FF9F86', 54); }
      if (nom === 'rugit') { secousse = 0.7; for (const q of [4, 7]) S.cercle(x + (e.camp ? 60 : -60), y + 30, q, '#fff3c4'); flotte('ROAAAR !', x + (e.camp ? 60 : -30), y - 30, '#FF9F86', e.roi ? 76 : 60); }
      if (nom === 'niveau') { eclats(x, y + 60, 18, [f.robot ? OS : AMBRE, '#FFE08A', OS], 380); if (e.arme >= 0) flotte(f.robot ? ARMES[e.arme].nom : `Nouvelle arme : ${ARMES[e.arme].nom} !`, x, y - 20, AMBRE, f.robot ? 24 : 36); else if (!f.robot) flotte('Niveau gagné !', x, y - 20, AMBRE, 32); if (app) entrees.vibrer(app, 0.5, 220); }
      if (nom === 'mur') { secousse = Math.max(secousse, e.gros ? 0.16 : 0.05); eclats(x, y, e.gros ? 9 : 4, STYLES3[Math.min(5, partie.camps[e.camp].stade)], 260); }
      if (nom === 'pieux') eclats(x, y, 4, ['#A67C52', '#C99B68'], 230); if (nom === 'perce') { eclats(x, y, 22, ['#A67C52', '#C99B68', OS], 460); flotte('Pieux cassés !', x, y - 60, '#FF9F86', 32); } if (nom === 'choc') { arret = 0.05; secousse = 0.3; S.etoile(x, y, 1.6, '#ff8a2a'); flotte('BOUM !', x, y - 60, AMBRE, 48); }
      if (nom === 'marteau') { eclats(x, y, 4, ['#FFE08A', OS], 200); S.coup(e.no); }
      if (nom === 'pousse') { arret = 0.05; S.etoile(x, y, 1.1); eclats(x, y, 12, [OS, LAVE, '#FFE08A'], 380); flotte('BONK !', x, y - 80, AMBRE, 40); entrees.vibrer(cible && !cible.robot && cible.app, 0.6, 150); } if (nom === 'swing') S.coup(e.no);
      if (nom === 'gigot') { S.cadeau('gigot', e.dx, e.dy, x, y); if (!f.robot || !cible.robot) flotte(e.reveil ? 'Debout !' : 'Miam ! Tir rapide', x, y - 70, '#CDE8A6', 28); if (app) entrees.vibrer(app, 0.2, 80); }
      if (nom === 'boue') { S.cadeau('boue', e.dx, e.dy, x, y); S.etoile(x, y, 1, '#8a5a35'); eclats(x, y, 14, BOUE, 320); flotte('SPLOTCH !', x, y - 70, '#E0B08A', 38); entrees.vibrer(cible && !cible.robot && cible.app, 0.7, 260); }
      if (nom === 'ko') { eclats(x, y, 12, ['#FFE08A', OS], 320); flotte('Assommé !', x, y - 60, '#FF9F86', 30); entrees.vibrer(app, 0.9, 260); } if (nom === 'englue') { eclats(x, y, 12, ['#B6E34B', '#7FB03A'], 260); flotte('Beurk !', x, y - 70, '#CDE8A6', 30); entrees.vibrer(app, 0.5, 200); }
      if (nom === 'mur' && T - (coupMur[e.camp || 0] || -9) > 0.6) { coupMur[e.camp || 0] = T; partie.fiches.forEach(q => { if (!q.robot && (!partie.duel || q.equipe === (e.camp || 0))) entrees.vibrer(q.app, e.gros ? 0.5 : 0.25, 150); }); } // ton château encaisse
      if (nom === 'catapulte') { if (app) entrees.vibrer(app, 0.5, 120); secousse = 0.15; if (e.passager !== undefined) flotte('Boulet humain !', borne(x, 160, 1440), y - 160, AMBRE, 40); }
      if (nom === 'vide' && app) flotte(e.y === -99 ? 'Pas possible' : e.seul ? 'Personne à viser' : 'Pas encore prêt', e.y === -99 ? 800 : x, e.y === -99 ? 200 : y, OS, 25);
      if (nom === 'achat' && e.plein) { Son.jouer('bati'); const c = partie.camps[e.camp]; flotte(e.k === 'agrandir' ? 'Le château grandit !' : 'Pieux renforcés !', partie.duel ? (e.camp ? 1300 : 300) : 800, 180, '#CDE8A6', 44); S.z = 0; c.tours.forEach((t, i) => { const q = c.ecran(t.x, c.sommet(i)); eclats(q.x, q.y, 9, POUSSIERE, 260, true); }); }
      if (nom === 'clair') flotte('Vague repoussée ! Répare en attendant', e.camp ? 1300 : 300, 220, '#CDE8A6', 28); if (nom === 'chateau') { secousse = 1.2; S.z = 0; for (const t of partie.camps[e.camp].tours) { const q = partie.camps[e.camp].ecran(t.x, SOL_Y - 160); eclats(q.x, q.y, 26, [...POUSSIERE, ...STYLES3[partie.camps[e.camp].stade]], 620); } }
    }
    partie.evts = [];
  }

  /* ---------- Peinture ---------- */
  /* Un bonhomme en 3D dans une carte : pieds en (x, y), haut de h points */
  const corps = (cle, look, eq, sig, geste, x, y, h, o) => { const c = S.corps(cle, look, EQUIPES[eq].c, sig, geste, o); if (c) ctx.drawImage(c, x - h * 0.51, y - h * 1.08, h * 1.02, h * 1.224); };
  const arme = (id, x, y, l) => { const c = S.objet(TENUES[id][0]); if (c) ctx.drawImage(c, x - l / 2, y - l * 0.325, l, l * 0.65); };
  /* Dessins des commandes : losange de boutons, gâchette, stick */
  function touche(q, x, y, r) {
    for (const [dx, dy, k] of [[0, 1, 'action'], [-1, 0, 'action'], [1, 0, 'second'], [0, -1, 'second']]) { rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.52, ENCRE); rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.38, (dy === 1 && q === 'action') || (dx === 1 && q === 'second') ? AMBRE : '#7D8A8C'); }
  }
  function capuchon(t, x, y, h) { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; const l = Math.max(h, ctx.measureText(t).width + h * 0.55); bloc(ctx, x, y - h / 2, l, h, h * 0.24, ENCRE); bloc(ctx, x + 2.5, y - h / 2 + 2, l - 5, h - 8, h * 0.18, OS); texte(t, x + l / 2, y - 1.5, h * 0.62, ENCRE, { corps: 1 }); return l; }
  const quiJoue = () => { const c = joueurs.find(j => NOMS_TOUCHES[j.app]); return { clavier: c && NOMS_TOUCHES[c.app], manette: !c || joueurs.some(j => !NOMS_TOUCHES[j.app]) }; };
  const VALIDER = () => { const q = quiJoue(); return q.clavier ? (q.manette && joueurs.length ? `le bouton du bas ou ${q.clavier[2]}` : q.clavier[2]) : 'le bouton du bas'; };
  function peindre() {
    S.debutPhotos(); S.image(partie || demo, pause || gele ? 0 : arret > 0 ? 0.002 : dtVue * (ralenti > 0 ? 0.35 : 1), calme); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, toile.width, toile.height); zones = []; ctx.setTransform(ech, 0, 0, ech, ox, oy);
    if (etat === 'salon') salon(); else if (etat === 'jeu') { pardessus(); bandeau(); if (partie.phase === 'choix') ecranChoix(); if (pause && (!plateforme || pause.t >= 1)) ecranMenu(pause.titre, pause.detail === 'perdu' ? 'Appuie sur le bouton du bas de la manette à utiliser.\nSi tu reprends, un robot jouera à sa place.' : null, menuPause(), pause); } else fin();
    if (options) { if (repartition) ecranMenu('Qui défend quel château ?', null, menuEquipes(), repartition); else ecranMenu('Options', null, menuOptions(), options); } if (reglage) ecranReglage();
    if (messageT > 0 && message) { ctx.font = `600 28px ${TEXTE}`; const l = Math.ceil((ctx.measureText(message).width + 70) / 40) * 40; const y = etat === 'jeu' && !pause ? 196 : 834; dalle(800 - l / 2, y, l, 58, NUIT); texte(message, 800, y + 31, 28, OS, { corps: 1 }); }
  }
  const MX = (c, x) => c.no ? 1600 - x : x;
  function pardessus() {
    const tags = [], vaste = partie.carte === 'large';
    for (const c of partie.camps) {
      for (const d of c.dinos) if (d.pv < d.pvMax && !d.D.gros && d.pv > 0 && d.ex) { const l = Math.min(70, d.l * 0.7); bloc(ctx, d.ex - l / 2 - 3, d.ey - 21, l + 6, 11, 5, ENCRE); bloc(ctx, d.ex - l / 2, d.ey - 18, l * d.pv / d.pvMax, 5, 2, LAVE); }
      for (const j of c.js) { const f = fiche(j.no), E = EQUIPES[f.eq]; tags.push({ f, x: j.ex ?? MX(c, j.x), y: (j.ey ?? 300) - 4 }); if (j.etat !== 'tour' || partie.phase === 'fin') continue; const X = MX(c, j.vu.x), Y = j.vu.y, r = f.robot ? 11 : 24, cc = E.c; ctx.globalAlpha = f.robot ? 0.55 : 1; // viseur
        for (const [e, q] of [[f.robot ? 6 : 9, ENCRE], [f.robot ? 3 : 4.6, cc]]) { ctx.lineWidth = e; ctx.strokeStyle = q; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); for (let a = 0; a < 4; a++) { const u = a * TAU / 4; ctx.moveTo(X + Math.cos(u) * (r - 5), Y + Math.sin(u) * (r - 5)); ctx.lineTo(X + Math.cos(u) * (r + 7), Y + Math.sin(u) * (r + 7)); } ctx.stroke(); } if (!f.robot) symbole(signe(f), X, Y, 7, cc);
        if (!f.robot && vaste && j.vu.y < c.limite(j) + 5 && c.limite(j) > 110) { ctx.setLineDash([10, 12]); trait(ctx, [[X - 90, Y - 32], [X + 90, Y - 32]], 4, voileC(OS, 0.75)); ctx.setLineDash([]); texte('Portée maximum', borne(X, 100, 1500), Y - 52, 22, OS, { corps: 1, bord: 7 }); }
        if (!f.robot && !vaste && c.portee(j) < c.larg - 20 && (j.vu.x > c.portee(j) - 6 || (c.deux && j.vu.x < 2 * c.C - c.portee(j) + 6))) { ctx.setLineDash([10, 12]); trait(ctx, [[X, Y + 34], [X, SOL_Y]], 4, voileC(OS, 0.75)); ctx.setLineDash([]); texte('Portée maximum', borne(X, 100, 1500), Math.max(220, Y - 48), 22, OS, { corps: 1, bord: 7 }); } ctx.globalAlpha = 1; }
      const pris = []; // conseils au-dessus des joueurs à pied, l'un sous l'autre s'ils se touchent
      for (const j of c.js) { const f = fiche(j.no); if (f.robot || j.robot || partie.phase === 'fin') continue; let t = '', b = false; if (j.etat === 'sol' && j.sonne <= 0) { const p = c.poste(j); b = true; if (p === 'mur' && (c.pv < c.pvMax || c.renfort < 0.5)) t = c.pv < c.pvMax ? 'Réparer' : 'Renforcer'; else if (p === 'pieux' && c.bars[c.coteDe(j)] < c.barMax) t = 'Planter des pieux'; else if (p === 'cata') t = 'Armer'; else { b = false; if (c.cuillere(j)) t = 'Prêt à décoller !'; else if (c.tourProche(j) >= 0) t = '▲ Monter'; } } else if (j.etat === 'dehors') t = 'Rentre vite !'; else if (j.etat === 'ko') t = 'Un gigot te relève'; if (!t) continue;
        const n = NOMS_TOUCHES[f.app]?.[2], h = 32; ctx.font = `600 24px ${TEXTE}`; const w = ctx.measureText(t).width; ctx.font = `800 ${h * 0.68}px ${TEXTE}`; const wb = b ? (n ? Math.max(h, ctx.measureText(n).width + h * 0.55) : 34) + 8 : 0, X = borne(j.ex ?? MX(c, j.x), (w + wb) / 2 + 12, 1588 - (w + wb) / 2); let Y = Math.min(vaste ? 700 : SOL_Y - 200, (j.ey ?? 540) - 42); while (pris.some(q => q.y === Y && Math.abs(q.x - X) < (q.l + w + wb) / 2 + 14)) Y -= 38; pris.push({ x: X, y: Y, l: w + wb });
        if (b) { if (n) capuchon(n, X - (w + wb) / 2, Y, h); else touche('action', X - (w + wb) / 2 + 17, Y, 14); } texte(t, X - (w + wb) / 2 + wb, Y + 1, 24, '#FFE9B0', { corps: 1, bord: 8, al: 'left' }); }
      const g = c.dinos.filter(d => d.D.gros).sort((a, b) => b.pvMax - a.pvMax)[0]; if (g) { const l = partie.duel ? 380 : 620, x = partie.duel ? (c.no ? 1010 : 210) : 660, y = partie.duel ? 126 : 104; bloc(ctx, x - 4, y - 4, l + 8, 24, 10, ENCRE); bloc(ctx, x, y, l, 16, 6, '#6d2a1c'); bloc(ctx, x, y, Math.max(8, l * g.pv / g.pvMax), 16, 6, LAVE); texte(g.D.nom, x + l / 2, y + 34, 24, OS, { bord: 8 }); }
    }
    tags.sort((a, b) => a.x - b.x).forEach((g, i) => { ctx.font = `600 22px ${TEXTE}`; g.l = g.f.robot ? 32 : ctx.measureText(nomJ(g.f)).width + 42; for (let q = 0; q < i; q++) { const o = tags[q]; if (Math.abs(o.x - g.x) < (o.l + g.l) / 2 + 2 && Math.abs(o.y - g.y) < 31) { g.y = o.y - 32; q = -1; } } const E = EQUIPES[g.f.eq]; bloc(ctx, g.x - g.l / 2 - 2.5, g.y - 17.5, g.l + 5, 33, 10, ENCRE); bloc(ctx, g.x - g.l / 2, g.y - 15, g.l, 28, 8, E.f); symbole(signe(g.f), g.f.robot ? g.x : g.x - g.l / 2 + 16, g.y - 1, 8); if (!g.f.robot) texte(nomJ(g.f), g.x + 12, g.y + 1, 22, OS, { corps: 1 }); });
    for (const t of textes) { ctx.globalAlpha = borne((1.3 - t.a) * 3, 0, 1); ctx.save(); ctx.font = `${t.g}px ${TITRE}`; const w = ctx.measureText(t.t).width / 2 + 14; ctx.translate(borne(t.x, w, 1600 - w), Math.max(150, t.y - t.a * 55)); const k = 1 + Math.max(0, 0.15 - t.a) * 3; ctx.scale(k, k); ctx.rotate(-0.03); texte(t.t, 0, 0, t.g, t.c, { bord: 9 }); ctx.restore(); ctx.globalAlpha = 1; }
    if (banniere && !pause) { const k = borne(banniere.t * 6, 0, 1) * borne((banniere.d - banniere.t) * 5, 0, 1); ctx.save(); ctx.translate(partie.duel || partie.carte !== 'plaine' ? 800 : 960, 300); ctx.scale(k, k); ctx.rotate(-0.03); texte(banniere.txt, 0, 0, 108, '', { bord: 22, pierre: 1 }); if (banniere.sous) texte(banniere.sous, 0, 84, 46, AMBRE, { bord: 12 }); ctx.restore(); }
  }
  const portrait = (f, x, y, k) => { const r = 36 * k, c = S.tete(f.look, EQUIPES[f.eq].c, signe(f)); rond(ctx, x, y, r + 3, ENCRE); rond(ctx, x, y, r, mix(EQUIPES[f.eq].c, OS, 0.55)); if (c) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); ctx.drawImage(c, x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24); ctx.restore(); } };
  function jauge(x, y, l, h, v, c, fond) { bloc(ctx, x - 3, y - 3, l + 6, h + 6, h * 0.5, ENCRE); bloc(ctx, x, y, l, h, h * 0.36, fond || '#6B4A35'); if (v > 0) { bloc(ctx, x, y, Math.max(h * 0.7, l * Math.min(1, v)), h, h * 0.36, c); bloc(ctx, x + 4, y + 2.5, Math.max(1, l * Math.min(1, v) - 8), h * 0.22, 2, 'rgba(255,255,255,.35)'); } }
  function bandeau() {
    const p = partie; for (const c of p.camps) { const l = p.duel ? 520 : 560, x = c.no ? 1600 - l - 16 : 16, r = c.pv / c.pvMax, coul = r > 0.5 ? '#3BC93C' : r > 0.25 ? AMBRE : LAVE; dalle(x, 10, l, 74, p.duel ? EQUIPES[c.no].f : NUIT); iconeChoix('agrandir', x + 42, 46, 0.62); jauge(x + 82, 24, l - 104, 24, r, coul); texte(`${Math.ceil(c.pv)} / ${Math.ceil(c.pvMax)}`, x + 82 + (l - 104) / 2, 37, 20, OS, { corps: 1, bord: 5 }); const nb = c.bars.length, lb = (l - 104 - (nb - 1) * 14) / nb; [...c.bars].reverse().forEach((b, i) => jauge(x + 82 + (c.no && nb > 1 ? 1 - i : i) * (lb + 14), 62, lb, 8, b / c.barMax, '#C99B68')); if (r < 0.3 && Math.floor(T * 3) % 2) texte('Le mur va céder : descends réparer !', x + l / 2, 106, 27, '#FF9F86', { bord: 8 }); }
    dalle(p.duel ? 690 : 1290, 10, p.duel ? 220 : 294, 74, NUIT); const cx = p.duel ? 800 : 1437, reste = p.camps.reduce((s, c) => s + c.file.length + c.dinos.length, 0); texte(`Vague ${p.vague + 1} sur ${p.N}`, cx, 36, p.duel ? 28 : 33, OS); texte(p.phase === 'choix' ? 'Repoussée !' : `${reste} dino${reste > 1 ? 's' : ''}`, cx, 64, 21, AMBRE, { corps: 1 });
    for (const c of p.camps) { const n = c.js.length, L = p.duel ? 780 : 1570, l = Math.min(p.duel ? 250 : 290, (L - (n - 1) * 6) / n), x0 = c.no ? 1590 - n * (l + 6) + 6 : p.duel ? 10 : 800 - (n * (l + 6) - 6) / 2; c.js.forEach((j, i) => { const f = fiche(j.no), E = EQUIPES[f.eq], x = c.no ? x0 + (n - 1 - i) * (l + 6) : x0 + i * (l + 6), y = 804, serre = l < 165, a = c.arme(j), s = p.seuil(j.niveau);
      dalle(x, y, l, 82, E.f); if (!serre) portrait(f, x + 38, y + 44, 0.78); const tx = x + (serre ? 12 : 74), w = l - (serre ? 24 : 86); symbole(signe(f), tx + 9, y + 20, 8.5); texte(nomJ(f), tx + 24, y + 22, 21, OS, { corps: 1, al: 'left', max: w - 26 - (l > 220 ? 66 : 0) }); if (l > 220) texte(`${Math.round(j.trophees)} pts`, x + l - 14, y + 22, 19, '#FFE9B0', { corps: 1, al: 'right' });
      arme(a.id, tx + (l < 220 ? w / 2 : 24), y + 46, l < 220 ? 52 : 54); if (l >= 220) texte(a.nom, tx + 60, y + 47, 21, '#FFE9B0', { corps: 1, al: 'left', max: w - 60 }); jauge(tx + 2, y + 63, w - 6, 9, j.xp / s, AMBRE); if (j.points > 0) { rond(ctx, x + l - 8, y + 4, 16, ENCRE); rond(ctx, x + l - 8, y + 4, 13, AMBRE); texte(`+${j.points}`, x + l - 8, y + 5, 18, ENCRE, { corps: 1 }); } if (j.recharge > 0) { ctx.globalAlpha = 0.9; jauge(tx + 2, y + 75, w - 6, 2.5, 1 - j.recharge / RECHARGE, '#CDE8A6'); ctx.globalAlpha = 1; } }); }
    if (p.vague < 2 && p.phase !== 'choix') aides();
  }
  function aides() { // rappel des commandes pendant les deux premières vagues
    const q = quiJoue(), sol = partie.js.some(j => !j.robot && j.etat === 'sol'), M = { stick: 'stick', tiers: 'gâchette' }, K = { action: 2, second: 3, tiers: 4 }, L = sol ? [[['stick'], 'Bouger, ▲ monter'], [['action'], 'Réparer, armer'], [['second'], 'Bousculer'], [['tiers'], 'Gigot']] : [[['stick'], 'Viser'], [['action'], 'Tirer (garde)'], [['second'], 'Descendre'], [['tiers'], 'Gigot à un ami, garde : boue !']];
    const largeur = (t, h) => { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; return Math.max(h, ctx.measureText(t).width + h * 0.55); };
    const ligne = trace => { let x = 0; const cap = t => { if (trace) capuchon(t, x, 1, 32); x += largeur(t, 32) + 6; }; for (const [ks, t] of L) { if (q.manette) for (const k of ks) if (M[k]) cap(M[k]); else { if (trace) touche(k, x + 17, 0, 15); x += 38; } if (q.clavier) for (const k of ks) cap(k === 'stick' ? (q.clavier[0] === 'Z' ? 'ZQSD' : q.clavier[0] === '↑' ? 'flèches' : 'directions') : q.clavier[K[k]]); ctx.font = `600 25px ${TEXTE}`; if (trace) texte(t, x + 2, 1, 25, OS, { corps: 1, al: 'left' }); x += ctx.measureText(t).width + 24; } return x - 24; };
    const l = ligne(false), e = Math.min(1, 1500 / l), Y = 774; bloc(ctx, 800 - l * e / 2 - 18, Y - 23, l * e + 36, 46, 13, 'rgba(42,23,16,.86)'); ctx.save(); ctx.translate(800 - l * e / 2, Y); ctx.scale(e, e); ligne(true); ctx.restore();
  }

  /* ---------- Améliorations ---------- */
  function iconeChoix(k, x, y, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (k === 'force') { ctx.translate(-4, 24); gourdin(ctx, 0, 0, 0.5); }
    if (k === 'vitesse') for (let i = 0; i < 3; i++) { const p = poly([[-24 + i * 15, -18], [-12 + i * 15, -18], [2 + i * 15, 0], [-12 + i * 15, 18], [-24 + i * 15, 18], [-10 + i * 15, 0]]); piece(ctx, p, i === 2 ? AMBRE : '#F7DDA4', { vol: 3, trait: 3 }); }
    if (k === 'agrandir') { piece(ctx, poly([[-17, 26], [-15, -8], [15, -8], [17, 26]]), '#B9A48C', { vol: 5, trait: 3 }); creneaux(ctx, -21, 21, -10, 12, '#E0CDA8'); piece(ctx, lisse([[-6, 26], [-6, 12], [0, 5], [6, 12], [6, 26]]), ENCRE, { vol: 0, trait: 2 }); }
    if (k === 'pieux') for (let i = 0; i < 3; i++) piece(ctx, poly([[-22 + i * 15, 22], [-16 + i * 15, -14], [-4 + i * 15, -28], [-6 + i * 15, -10], [-10 + i * 15, 22]]), '#C99B68', { vol: 3, trait: 3 });
    if (k === 'reparer') { ctx.rotate(0.6); piece(ctx, poly([[-4, -8], [4, -8], [5, 28], [-5, 28]]), BOIS, { vol: 3, trait: 3 }); piece(ctx, poly([[-19, -24], [16, -24], [22, -14], [16, -6], [-19, -6]]), FER, { vol: 4, trait: 3 }); }
    if (k === 'oeuf') { piece(ctx, lisse([[-16, 18], [-22, 2], [-10, -24], [10, -24], [22, 2], [16, 18], [0, 25]]), OS, { vol: 6, trait: 3 }); for (const [a, b, r] of [[-7, -6, 5], [8, 4, 6], [-6, 12, 4], [5, -15, 3]]) rond(ctx, a, b, r, '#A05AFF'); }
    ctx.restore();
  }
  function ecranChoix() {
    const p = partie, entree = borne(p.tp * 3 - 0.6, 0, 1); if (entree <= 0) return; ctx.globalAlpha = entree; ctx.fillStyle = 'rgba(42,20,10,.55)'; ctx.fillRect(-ox / ech, 98, toile.width / ech, 692); ctx.globalAlpha = 1;
    texte('Choisis tes améliorations', 800, 140, 58, '', { bord: 16, pierre: 1 }); const hs = p.camps.flatMap(c => c.js.filter(j => !j.robot).map(j => ({ c, j }))), n = hs.length, ecart = 12, l = Math.min(400, (1560 - (n - 1) * ecart) / Math.max(1, n)), serre = l < 270; let x = 800 - (n * (l + ecart) - ecart) / 2;
    for (const { c, j } of hs) { const f = fiche(j.no), E = EQUIPES[f.eq], liste = c.listeChoix(), fini = j.points <= 0, y = 190 + (1 - entree) * 60, h = 524, ph = (h - 92) / liste.length; dalle(x, y, l, h, OS); bloc(ctx, x + 8, y + 9, l - 16, 58, 10, E.f); if (!serre) portrait(f, x + 44, y + 38, 0.6); symbole(signe(f), x + (serre ? 26 : 86), y + 38, 10); texte(nomJ(f), x + (serre ? 42 : 104), y + 40, 27, OS, { corps: 1, al: 'left', max: l - (serre ? 100 : 170) }); bloc(ctx, x + l - 66, y + 19, 48, 38, 10, ENCRE); texte(`+${j.points}`, x + l - 42, y + 40, 26, AMBRE);
      liste.forEach((k, i) => { const Q = CHOIX[k], Y = y + 78 + i * ph, sel = !fini && j.choix === i, ok = c.possible(k), prix = Q.part && c.prix(k), der = Q.max && !ok; if (sel) bloc(ctx, x + 8, Y - 2, l - 16, ph - 4, 14, ENCRE), bloc(ctx, x + 11, Y + 1, l - 22, ph - 10, 11, TERRE); ctx.globalAlpha = ok ? (fini ? 0.6 : 1) : 0.38; iconeChoix(k, x + (serre ? 36 : 48), Y + ph / 2 - 5, serre ? 0.62 : 0.85); const tx = x + (serre ? 66 : 92), w = l - (serre ? 78 : 112); texte(Q.nom, tx, Y + ph * (prix && !der ? 0.24 : 0.32), serre ? 22 : 27, sel ? OS : ENCRE, { al: 'left', max: w - 40 }); texte(der ? 'Au maximum' : k === 'reparer' && !ok ? 'Rien à réparer' : Q.detail, tx, Y + ph * (prix && !der ? 0.51 : 0.62), serre ? 17 : 20, sel ? '#FFE3B0' : GRIS, { corps: 1, al: 'left', max: w });
        if (Q.moi) texte('Toi', x + l - 18, Y + ph * 0.32, 18, sel ? OS : E.f, { corps: 1, al: 'right' }); if (prix && !der) { const m = Math.min(26, w / prix); for (let q = 0; q < prix; q++) bloc(ctx, tx + q * m, Y + ph * 0.7, m - 5, 9, 3, q < c.pot[k] ? (sel ? AMBRE : '#3BA83C') : 'rgba(42,23,16,.35)'); } ctx.globalAlpha = 1; });
      if (fini) { ctx.save(); ctx.translate(x + l / 2, y + h * 0.56); ctx.rotate(-0.07); texte('Prêt !', 0, 0, serre ? 44 : 62, '#CDE8A6', { bord: 14 }); ctx.restore(); } x += l + ecart; }
    const q = quiJoue(), s = Math.max(0, Math.ceil(25 - p.tp)); texte(`▲ ▼ pour choisir, ${VALIDER()} pour prendre. Une barre pleine améliore le château pour ${p.duel ? 'toute l’équipe' : 'tout le monde'}.  ${s} s`, 800, 746, 26, OS, { corps: 1, bord: 8, max: 1540 });
  }

  function voile() { ctx.fillStyle = 'rgba(42,20,10,.62)'; ctx.fillRect(-ox / ech, -oy / ech, toile.width / ech, toile.height / ech); }
  function bouton(t, x, y, l, h, f, choisi, jauge, pastille) { const s = choisi || dedans({ x, y, l, h }); dalle(x, y, l, h, s ? TERRE : OS); if (jauge) { ctx.save(); ctx.globalAlpha = 0.6; bloc(ctx, x + 4, y + 4, (l - 8) * Math.min(1, tenue / TENIR), h - 8, 12, AMBRE); ctx.restore(); } texte(t, x + l / 2, y + h / 2 + 2, Math.min(34, h * 0.46), s ? OS : ENCRE, { corps: h < 66, max: l - 34 }); if (pastille) { rond(ctx, x + 40, y + h / 2, 15, ENCRE); rond(ctx, x + 40, y + h / 2, 11.5, pastille); } zones.push({ x, y, l, h, f }); }
  function ecranMenu(titre, detail, liste, m) { // panneau d'os, comme la pause de la plateforme ; lignes resserrées quand il y en a beaucoup
    const pas = Math.min(78, 600 / liste.length);
    voile(); zones = []; const n = liste.length, d = detail ? detail.split('\n') : [], h = 190 + d.length * 36 + n * pas, l = detail ? 860 : 720, y = 450 - h / 2, y0 = y + 132 + d.length * 36; dalle(800 - l / 2, y, l, h, OS); texte(titre, 800, y + 72, 62, ENCRE, { max: l - 90 });
    d.forEach((t, i) => texte(t, 800, y + 130 + i * 36, 27, GRIS, { corps: 1, max: l - 80 })); liste.forEach(([t, f, tenir, , pastille], i) => bouton(t, 530, y0 + i * pas, 540, pas - 12, () => { m.i = i; f(1); }, m.i === i, tenir && m.i === i, pastille)); texte(`Choisis avec les directions, valide avec ${VALIDER()}`, 800, y0 + n * pas + 20, 24, GRIS, { corps: 1, max: l - 80 });
  }
  function ecranReglage() {
    voile(); zones = []; const e = reglage.etat(), q = { gauche: 'Pousse le stick à gauche', droite: 'Pousse le stick à droite', haut: 'Pousse le stick en haut', bas: 'Pousse le stick en bas', action: 'Appuie sur le bouton pour tirer', second: 'Appuie sur le bouton pour descendre et pousser', tiers: 'Appuie sur le bouton pour aider', pause: 'Appuie sur le bouton pour la pause' };
    dalle(300, 270, 1000, 320, NUIT); texte('Régler une manette', 800, 340, 56, '', { pierre: 1, bord: 12 }); texte(e.choisi === null ? 'Appuie sur un bouton de la manette à régler' : q[e.etape] || '', 800, 430, 36, OS, { corps: 1, max: 940 }); const refus = { pris: e.facultatif ? 'Ce bouton sert déjà. Garde-le une seconde pour passer cette étape' : 'Ce bouton sert déjà, choisis-en un autre', paire: 'Sépare d’abord les deux Joy-Con : garde L et R une seconde à l’accueil', perdue: 'Manette débranchée : rebranche-la' }[e.refus]; texte(refus || (e.choisi === null ? 'Relâche tout avant de commencer' : `Étape ${e.numero + 1} sur ${e.total}`), 800, 490, 26, refus ? '#FF9F86' : BRUME, { corps: 1, max: 940 }); if (e.facultatif) bouton('Passer cette étape', 640, 700, 320, 62, () => reglage.passer()); bouton('Annuler (Échap)', 640, 620, 320, 62, () => { reglage = null; toutBloquer(); });
  }
  function salon() {
    ctx.fillStyle = 'rgba(42,20,10,.34)'; ctx.fillRect(-ox / ech, -oy / ech, toile.width / ech, toile.height / ech); ctx.save(); ctx.translate(800, 92); ctx.rotate(-0.02); os(ctx, 0, 8, 1060, 0.012, 26); texte('Château-Magnon', 0, 0, 96, '', { bord: 26, pierre: 1 }); ctx.restore();
    texte(mode === 'ensemble' ? 'Une tour chacun, un seul château : repousse les dinos, vague après vague !' : mode === 'solo' ? 'Même château, mais chacun compte ses trophées. Le meilleur chasseur gagne.' : 'Deux châteaux face à face. Le dernier debout, ou le plus solide, gagne.', 800, 172, 29, OS, { corps: 1, max: 1440, bord: 9 });
    const tous = participants();
    for (let i = 0; i < 8; i++) {
      const x = 52 + (i % 4) * 376, y = 210 + Math.floor(i / 4) * 212, l = 366, h = 198, j = tous.find(j => j.no === i);
      if (!j) { ctx.globalAlpha = 0.72; dalle(x, y, l, h, NUIT); ctx.globalAlpha = 1; touche('action', x + l / 2 - 62, y + 66, 22); texte('ou', x + l / 2 - 8, y + 67, 22, BRUME, { corps: 1 }); capuchon('Espace', x + l / 2 + 14, y + 67, 38); texte('Appuie', x + l / 2, y + 126, 28, OS, { corps: 1 }); texte('pour entrer', x + l / 2, y + 158, 24, BRUME, { corps: 1 }); continue; }
      const eq = equipeDe(j), E = EQUIPES[eq]; dalle(x, y, l, h, OS, { main: E.c }); if (mode === 'equipes') zones.push({ x, y, l, h, f: () => changerEquipe(j, 1) }); corps(i, j.look, eq, signe(j), j.absent ? 'assomme' : 'repos', x + 86, y + 190, 158);
      const tx = x + 178; texte(j.robot ? `Robot ${j.no + 1}` : 'Joueur ' + (i + 1), tx, y + 48, 31, ENCRE, { al: 'left' }); texte(j.robot ? 'laisse sa place' : j.absent ? `Débranchée, ${Math.ceil(15 - j.absent)} s` : j.nomApp, tx, y + 83, 22, GRIS, { corps: 1, al: 'left', max: 172 });
      symbole(signe(j), tx + 11, y + 118, 10); texte(mode === 'solo' ? 'Pour soi' : mode === 'ensemble' ? 'Ensemble' : 'Château ' + nomEq(j.equipe), tx + 30, y + 120, 24, mode !== 'equipes' ? ENCRE : E.f, { corps: 1, al: 'left', max: 146 }); if (!j.robot || mode === 'equipes') texte(j.robot ? 'Clic : château' : '◄ ► ' + NOMS[j.look], tx, y + 160, 23, ENCRE, { corps: 1, al: 'left', max: 172 });
    }
    dalle(52, 648, 900, 226, NUIT); const col = [84, 200, 428, 546, 682, 806], lig = [['', 'Manette', 'ZQSD', 'Flèches', 'IJKL', 'Pavé'], ['Tirer', 'action', 'Espace', 'Entrée', 'U', '0'], ['Descendre', 'second', 'E', 'Maj dr.', 'O', '.'], ['Entraide', 'tiers', 'A', '!', 'P', '+'], ['Pause', '+ ou −', 'Échap', '', '', '']];
    lig.forEach((r, i) => r.forEach((t, k) => { const Y = 676 + i * 34; if (k === 1 && i === 3) capuchon('gâchette', col[1] + 8, Y, 29); else if (k === 1 && i && i < 3) { touche(t, col[1] + 24, Y, 13); texte(['', 'bas ou gauche', 'droite ou haut'][i], col[1] + 56, Y + 1, 23, OS, { corps: 1, al: 'left' }); } else if (k > 1 && i && t) capuchon(t, col[k], Y, 29); else texte(t, col[k], Y, 23, !i || !k ? AMBRE : OS, { corps: 1, al: 'left' }); }));
    const nb = entrees.sources.filter(s => s.type === 'manette').length; texte((mode === 'equipes' ? '▲ ▼ château' : '') + '     ◄ ► personnage     Entraide : quitter', 96, 850, 23, '#CDE8A6', { corps: 1, al: 'left', max: 560 }); texte(entrees.bloque ? 'Manettes bloquées ici' : nb ? `${nb} manette${nb > 1 ? 's' : ''}` : 'Clique ici pour les manettes', 930, 850, 23, AMBRE, { corps: 1, al: 'right', max: 250 });
    bouton(`Mode : ${MODES[mode]}`, 980, 646, 568, 46, () => changerMode(1)); bouton(`Map : ${CARTES[carte].nom}`, 980, 698, 568, 46, () => changerCarte(1)); bouton('Options (Pause)', 980, 750, 330, 44, () => options = { i: 0 }); bouton('Plein écran (F)', 1322, 750, 226, 44, pleinEcran);
    texte(`${mode === 'equipes' ? resume() + ', ' : ''}${vagues} vagues, ${DIFF[difficulte]}, ${combler ? `robots jusqu’à ${combler}` : 'sans robot'}, ${Son.muet ? 'son coupé' : Son.endormi ? 'clique une fois pour le son' : 'son activé'}`, 1264, 808, 21, OS, { corps: 1, bord: 7, max: 560 });
    bouton(joueurs.length ? `Maintiens ${VALIDER()} pour partir` : 'Appuie sur le bouton du bas ou Espace', 980, 824, 568, 56, () => joueurs.length ? lancer() : rejoindre(entrees.trouver('clavier:1')), true, tenue > 0);
  }
  function etoile(x, y, r, plein) { piece(ctx, poly(Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? r * 0.5 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; })), plein ? AMBRE : GRIS, { vol: 6, trait: 5 }); }
  function fin() {
    voile(); const p = partie, l = p.classement(), f = plateforme, prem = l.filter(e => e.rang === 1), nom = l => l.map(e => nomJ(fiche(e.j.no))).join(', ').replace(/, ([^,]*)$/, ' et $1'); // la plateforme occupe les 270 px du bas
    const titre = p.duel ? (p.gagnant < 0 ? 'Égalité parfaite !' : `Le château ${['rouge', 'bleu'][p.gagnant]} gagne !`) : p.mode === 'solo' ? `${nom(prem)} ${prem.length > 1 ? 'gagnent' : 'gagne'} !` : p.tenu ? 'Le château a tenu !' : 'Le château est tombé !'; texte(titre, 800, f ? 66 : 100, f ? 76 : 92, '', { bord: 22, max: 1450, pierre: 1 });
    const y1 = f ? 134 : 196; if (p.mode === 'ensemble' && p.tenu) for (let i = 0; i < 3; i++) etoile(800 + (i - 1) * 92, y1 + 4 + (i === 1 ? -6 : 0), 36, i < p.camps[0].etoiles); else texte(p.tenu ? `Les ${p.N} vagues sont repoussées` : `${p.duel ? 'Un château est tombé' : 'Tombé'} à la vague ${p.vague + 1} sur ${p.N}`, 800, y1, 34, OS, { corps: 1, bord: 8 });
    const n = l.length, w = Math.min(250, 1560 / n - 10), y = f ? 186 : 270, h = f ? 260 : 270; l.forEach((e, i) => { const g = fiche(e.j.no), E = EQUIPES[g.eq], x = 800 - (n * (w + 10) - 10) / 2 + i * (w + 10), gagne = e.rang === 1 && (p.tenu || p.mode !== 'ensemble'); dalle(x, y, w, h, OS, {}); bloc(ctx, x + 8, y + h - 100, w - 16, 84, 10, E.f); corps(i, g.look, g.eq, signe(g), gagne ? (i % 2 ? 'fete' : 'danse') : p.mode === 'ensemble' ? 'assomme' : 'repos', x + w / 2, y + h - 100, Math.min(150, w * 0.92), { n: i });
      if (p.mode !== 'ensemble') { rond(ctx, x + 28, y + 30, 21, ENCRE); rond(ctx, x + 28, y + 30, 17, e.rang === 1 ? AMBRE : BRUME); texte(e.rang, x + 28, y + 32, 24, ENCRE); } symbole(signe(g), x + 25, y + h - 78, 9); texte(nomJ(g), x + 42, y + h - 76, 25, OS, { corps: 1, al: 'left', max: w - 56 }); texte(`${e.s} points`, x + w / 2, y + h - 48, 23, '#FFE9B0', { corps: 1 }); texte(`${e.j.stats.tues} dinos, ${ARMES[Math.min(9, e.j.niveau)].nom}`, x + w / 2, y + h - 26, 18, OS, { corps: 1, max: w - 28 }); });
    const js = p.js, prix = [['tues', 'Terreur des dinos', 'dino# vaincu#'], ['aides', 'Bon cœur', 'coup# de main'], ['repare', 'Bâtisseur', 's de travaux'], ['coups', 'Chipie', 'coup# bas']].map(([k, t, u]) => { const j = js.slice().sort((a, b) => b.stats[k] - a.stats[k])[0], v = Math.round(j.stats[k]); return v > 0 && { j, t, u: `${v} ${u.replace(/#/g, v > 1 ? 's' : '')}` }; }).filter(Boolean), Y = f ? 470 : 570;
    if (js.length > 1) prix.forEach((q, i) => { const g = fiche(q.j.no), x = 640 + (i - (prix.length - 1) / 2) * 340; dalle(x, Y, 320, 118, OS); portrait(g, x + 54, Y + 64, 0.9); texte(q.t, x + 202, Y + 30, 25, ENCRE, { max: 208 }); texte(nomJ(g), x + 202, Y + 62, 24, EQUIPES[g.eq].f, { corps: 1, max: 200 }); texte(q.u, x + 202, Y + 92, 21, GRIS, { corps: 1, max: 200 }); });
    if (!f) bouton(`Maintiens ${VALIDER()} pour rejouer`, 480, 755, 640, 80, versSalon, true, tenue > 0);
  }


  /* ---------- Branchement dans la plateforme : même protocole que le cache-cache ---------- */
  const signeDe = (j, pris) => { const v = SYMBOLES.indexOf(j.symbole), n = v >= 0 && !pris.includes(v) ? v : SYMBOLES.findIndex((_, i) => !pris.includes(i)); pris.push(n); return n; };
  function demarrer({ joueurs: l = [], robots: r = 0, ordis, options: reglages, son, mode: m } = {}) {
    versSalonMuet(); reprendre(true); regler(son); reglage = null; l = Array.isArray(l) ? l.filter(j => j && typeof j === 'object') : [];
    joueurs = l.slice(0, MAX).map((j, i) => ({ no: i, nom: String(j.nom || `J${i + 1}`).slice(0, 12), app: String(j.source || ''), nomApp: 'Manette', look: Number.isInteger(j.tete) && j.tete >= 0 && j.tete < 8 ? j.tete : i, equipe: Number.isInteger(j.equipe) && j.equipe >= 0 ? j.equipe % 2 : i % 2, absent: 0 }));
    mode = MODES[m] ? m : 'ensemble'; const pris = []; joueurs.forEach((j, i) => { j.signe = signeDe(l[i], pris); }); robotsFixes = Array.isArray(ordis) ? ordis.filter(j => j && typeof j === 'object').slice(0, MAX - joueurs.length).map(j => ({ ...j, signe: signeDe(j, pris) })) : Math.max(0, Math.min(MAX - joueurs.length, Math.floor(r) || 0)); const o = reglages || {}; vagues = +o.vagues === 8 ? 8 : 12; difficulte = [1, 2, 3].includes(+o.difficulte) ? +o.difficulte : 2; carte = Object.hasOwn(CARTES, o.carte) ? o.carte : 'plaine'; if (!joueurs.length) return; plateforme = true; lancer();
  }
  const regler = s => { const c = s && typeof s === 'object' ? s.coupe : typeof s === 'boolean' ? !s : undefined; if (c !== undefined) Son.couper(c); };
  function versSalonMuet() { reprendre(true); plateforme = false; if (etat !== 'salon') versSalon(); }
  // La vue de chacun, dessinée par son téléphone à partir d'une copie de la partie
  let vuePartie = null, vueLieu = -1; const vueScene = {};
  if (window.KayouJeu && KayouJeu.miroir) KayouJeu.miroir({ rail: true, classes: { Partie, Camp }, sans: ['evts', 'garde', 'source', 'entree'], fige: ['liste', 'D'], monde: () => S && S.w,
    prendre: () => partie && etat === 'jeu' ? [partie, Object.assign(vueScene, { vite: pause || gele ? 0 : ralenti > 0 ? 0.35 : 1, fiches: partie.fiches, nos: joueurs.map(j => j.no) })] : null,
    dessiner([p, q], dt) { if (p !== vuePartie) { vuePartie = p; vueLieu = -1; S.nouvelle(p, p.fiches, couleurFiche); } const l = Math.min(4, Math.floor(p.vague / p.N * 5)); if (l !== vueLieu) { S.lieu(l, vueLieu < 0); vueLieu = l; } S.preparer(); S.image(p, dt * q.vite, true); },
    vueDe: (v, p, q) => S.vueDe(v, q.nos[v.joueur]) });
  const API = { demarrer, pause() { mettrePause('Pause', null, true); if (plateforme) { gele = true; Son.geler(true); } }, reprendre: () => reprendre(true), arreter: versSalonMuet, son: regler, remplacer({ joueur, robot }) { if (plateforme && joueurs[joueur]) joueurs[joueur].remplace = !!robot; } };
  addEventListener('message', e => { if (window.parent === window || e.source !== window.parent || typeof e.data?.type !== 'string' || !e.data.type.startsWith('kayou:')) return; const n = e.data.type.slice(6); if (Object.hasOwn(API, n)) API[n](e.data); });
  window.ChateauMagnon = { ...API, entrees, get participants() { return participants(); }, get etat() { return { etat, joueurs, partie, pause, options, repartition, reglage, combler, vagues, difficulte, mode, carte }; }, regler(o) { if (o.combler !== undefined) combler = o.combler; if (o.vagues) vagues = o.vagues; if (o.fixe) fixe = true; if (o.mode) mode = o.mode; if (o.carte) { carte = o.carte; demo = null; } }, get qualite() { return S.w.qualite; }, rendu: () => S.w.rendu, avancer(s) { for (let i = 0; i < s * 60; i++) { T += PAS; etape(PAS); } dtVue = 0.016; S.passer(); } };
  Promise.race([Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { S = creerScene(Kayou3D, vue); S.lieux = LIEUX.length; taille(); requestAnimationFrame(t => { avant = t; tourner(t); }); if (window.parent !== window) window.parent.postMessage({ type: 'kayou:pret', jeu: 'chateau-magnon' }, '*'); });
})();
