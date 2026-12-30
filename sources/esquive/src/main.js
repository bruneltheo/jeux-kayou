/* Écrans, joueurs, boucle de jeu et branchement dans la plateforme. */
(() => {
  const toile = document.getElementById('jeu'), MAX = 8, COMBLER = [0, 2, 3, 4, 5, 6, 7, 8], TENIR = 0.8;
  ctx = toile.getContext('2d'); const scene3d = document.getElementById('scene');
  /* Touches demandées par Théo : Z sauter, Q et D se déplacer, S se baisser, Espace pousser. Codes physiques, donc valables aussi en QWERTY.
     La même logique vaut pour les autres claviers : haut saute, la touche du pouce pousse.
     En vue du haut, haut et bas déplacent : « action » saute. En vue de côté, cette touche aide, comme « tiers ». */
  const CLAVIERS = [
    { id: 'clavier:1', nom: 'Clavier ZQSD', haut: ['KeyW'], bas: ['KeyS'], gauche: ['KeyA'], droite: ['KeyD'], action: ['KeyE'], second: ['Space'], tiers: ['KeyQ'], pause: ['Escape'] },
    { id: 'clavier:2', nom: 'Clavier flèches', haut: ['ArrowUp'], bas: ['ArrowDown'], gauche: ['ArrowLeft'], droite: ['ArrowRight'], action: ['Period'], second: ['Enter'], tiers: ['Slash', 'ShiftRight'], pause: [] },
    { id: 'clavier:3', nom: 'Clavier IJKL', haut: ['KeyI'], bas: ['KeyK'], gauche: ['KeyJ'], droite: ['KeyL'], action: ['KeyP'], second: ['KeyU'], tiers: ['KeyO'], pause: [] },
    { id: 'clavier:4', nom: 'Pavé numérique', haut: ['Numpad8'], bas: ['Numpad5', 'Numpad2'], gauche: ['Numpad4'], droite: ['Numpad6'], action: ['NumpadEnter'], second: ['Numpad0'], tiers: ['NumpadAdd'], pause: [] }
  ];
  const NOMS_TOUCHES = { 'clavier:1': ['Z', 'S', 'Espace', 'A'], 'clavier:2': ['↑', '↓', 'Entrée', '!'], 'clavier:3': ['I', 'K', 'U', 'O'], 'clavier:4': ['8', '5', '0', '+'] }, SAUTS = { 'clavier:1': 'E', 'clavier:2': ':', 'clavier:3': 'P', 'clavier:4': 'Entrée' }; // saut en vue du haut
  /* Valider : bouton du bas sur une manette, touche du pouce sur un clavier (haut y sert déjà à se déplacer dans les menus) */
  const lireTout = () => { const l = entrees.lire(); for (const s of l) { s.ok = s.type === 'clavier' ? s.second : s.action; s.appui.ok = s.type === 'clavier' ? s.appui.second : s.appui.action; s.aide = s.tiers || (s.type === 'clavier' && s.action); s.appui.aide = s.appui.tiers || (s.type === 'clavier' && s.appui.action); } return l; };
  const entrees = window.Manettes || creerEntrees({ claviers: CLAVIERS });
  let qualite = 1, fixe = false, sans3d = false, enPanne = false, ech = 1, ox = 0, oy = 0, etat = 'salon', T = 0, avant = 0, reste = 0;
  let joueurs = [], robotsFixes = null, combler = 4, mode = 'equipes', vue = 'cote', equipesRobots = {}, repartition = null, courses = 3, partie, course, compte = 0, finT = 0, pause = null, options = null, reglage = null, px = 0, ralenti = 0, secousse = 0, banniere = null, message = null, messageT = 0;
  let vueRecue = 'cote', ailleurs = false, etiquettes = [], reposDecor = 0, arret = 0, gele = false, poses = {}; // arrêt très bref à l'impact, pause venue de la plateforme, écrasement à la réception
  let textes = [], traces = [], tenue = 0, bloque = new Set(), zones = [], souris = { x: -1, y: -1 }, meilleur = 0, nouveauRecord = false, plateforme = false;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; sansEclairs = calme; Vue.ouvrir(scene3d, calme);
  try { if (localStorage.getItem('troupeau.vue') === 'haut') vue = 'haut'; } catch (e) { /* stockage indisponible */ }
  try { meilleur = +localStorage.getItem('troupeau.record') || 0; } catch (e) { /* stockage indisponible */ }
  const prevenir = (type, d) => { if (plateforme && window.parent !== window) window.parent.postMessage({ type: `kayou:${type}`, jeu: 'esquive', ...d }, '*'); };

  function taille() { const d = Math.min(2, devicePixelRatio || 1) * qualite, l = innerWidth, h = innerHeight; ech = Math.min(l / 1600, h / 900) * d; const lim = Math.min(1, 1.2 / ech), q = d * lim; ech *= lim; toile.width = l * q; toile.height = h * q; ox = (l * q - 1600 * ech) / 2; oy = (h * q - 900 * ech) / 2; const k = Math.min(l / 1600, h / 900); Object.assign(scene3d.style, { left: (l - 1600 * k) / 2 + 'px', top: (h - 900 * k) / 2 + 'px', width: 1600 * k + 'px', height: 900 * k + 'px' }); Vue.taille(Math.round(1600 * k), Math.round(900 * k)); }
  addEventListener('resize', taille); taille();
  const pos = e => { const r = toile.getBoundingClientRect(), d = toile.width / r.width; return { x: ((e.clientX - r.left) * d - ox) / ech, y: ((e.clientY - r.top) * d - oy) / ech }; };
  const dedans = z => souris.x > z.x && souris.x < z.x + z.l && souris.y > z.y && souris.y < z.y + z.h;
  toile.addEventListener('pointermove', e => { souris = pos(e); toile.style.cursor = zones.some(dedans) ? 'pointer' : 'default'; });
  toile.addEventListener('pointerdown', e => { Son.reveiller(); window.focus(); souris = pos(e); const z = zones.filter(dedans).pop(); if (z) { Son.jouer('menu'); z.f(); } });
  addEventListener('keydown', e => { Son.reveiller(); if (plateforme || e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === 'm' || e.key === 'M') Son.basculer(); if (e.key === 'f' || e.key === 'F') pleinEcran(); });
  addEventListener('focus', () => ailleurs = false); addEventListener('blur', () => { ailleurs = true; if (etat === 'course' && !pause) mettrePause('Pause'); });
  function pleinEcran() { const non = () => dire('Pour le plein écran, clique sur le bouton ou appuie sur F11'); try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(non); } catch (e) { non(); } }
  function dire(t) { message = t; messageT = 3.5; }
  function mettrePause(titre, detail, muet) { if (etat !== 'course' || pause) return; pause = { titre: titre || 'Pause', detail, i: 0 }; toutBloquer(); Son.musique(false); if (muet) return; prevenir('pause'); }
  function reprendre(muet) { gele = false; Son.geler(false); if (!pause) return; pause = null; toutBloquer(); if (muet !== true) prevenir('reprise'); }
  const toutBloquer = () => { for (const s of entrees.sources) bloque.add(s.id); tenue = 0; };

  /* ---------- Participants ---------- */
  const nomEq = e => ['rouge', 'bleue', 'jaune', 'violette'][e];
  /* Chacun pour soi : chaque participant forme sa propre équipe, à sa couleur. L'équipe choisie reste en mémoire. */
  const MODES = { equipes: 'en équipes', solo: 'chacun pour soi', ensemble: 'tous ensemble' }, changerMode = d => { const m = Object.keys(MODES); mode = m[(m.indexOf(mode) + (d || 1) + 3) % 3]; };
  const VUES = { cote: 'de côté', haut: 'du haut' }, changerVue = () => { vue = vue === 'haut' ? 'cote' : 'haut'; try { localStorage.setItem('troupeau.vue', vue); } catch (e) { /* stockage indisponible */ } };
  const signe = j => j.signe ?? j.no; // couleur et symbole de la personne, donnés par la plateforme ou par la place
  const equipeDe = j => mode === 'solo' ? SOLO + signe(j) : mode === 'ensemble' ? 0 : j.equipe;
  const participants = () => joueurs.concat(robots()).sort((a, b) => a.no - b.no);
  const changerEquipe = (j, d) => { const e = (j.equipe + d + 4) % 4; if (j.robot) { robots().forEach(r => equipesRobots[r.no] = r.equipe); equipesRobots[j.no] = e; } else j.equipe = e; };
  function resume() { if (mode !== 'equipes') return MODES[mode]; const t = [0, 1, 2, 3].map(e => participants().filter(j => j.equipe === e).length).filter(Boolean); return t.length < 2 ? 'tous ensemble pour le record' : t.join(' contre '); }
  const nbEquipe = e => joueurs.filter(j => j.equipe === e).length;
  const lookLibre = () => [0, 1, 2, 3, 4, 5, 6, 7].find(i => !joueurs.some(j => j.look === i)) || 0;
  function nomSource(s) { const m = entrees.sources.filter(o => o.type === 'manette' && o.nom === s.nom); return m.length > 1 ? `${s.nom} ${m.indexOf(s) + 1}` : s.nom; }
  function rejoindre(s) {
    if (joueurs.length >= MAX) { dire('La partie est complète : 8 joueurs maximum'); return; }
    let no = 0; while (joueurs.some(j => j.no === no)) no++; joueurs.push({ no, app: s.id, type: s.type, nomApp: nomSource(s), look: lookLibre(), equipe: equipesRobots[no] ?? (nbEquipe(0) <= nbEquipe(1) ? 0 : 1), absent: 0 });
    joueurs.sort((p, q) => p.no - q.no); bloque.add(s.id); joueurs.find(j => j.app === s.id).arrive = T; Son.jouer('rejoint'); entrees.vibrer(s.id, 0.4, 120);
  }
  const partir = j => { joueurs = joueurs.filter(k => k !== j); Son.jouer('vide'); };
  function robots() {
    const liste = Array.isArray(robotsFixes) ? robotsFixes : [], r = [], pris = joueurs.map(j => j.look), total = robotsFixes === null ? combler : Math.min(MAX, joueurs.length + (liste.length || +robotsFixes || 0));
    for (let no = 0; joueurs.length + r.length < total; no++) { if (joueurs.some(j => j.no === no)) continue; const voulu = liste[r.length] || {}, libre = l => l >= 0 && l < 8 && !pris.includes(l), look = libre(voulu.tete) ? voulu.tete : [0, 1, 2, 3, 4, 5, 6, 7].find(libre) || 0; pris.push(look); r.push({ no, robot: true, look, nom: voulu.nom && String(voulu.nom).slice(0, 12), signe: voulu.signe, equipe: robotsFixes === null ? equipesRobots[no] : [0, 1, 2, 3].includes(voulu.equipe) ? voulu.equipe : undefined }); }
    /* Les robots sans équipe choisie complètent les plus petites */
    const nb = [0, 1, 2, 3].map(e => nbEquipe(e) + r.filter(j => j.equipe === e).length), eqs = [0, 1, 2, 3].filter(e => nb[e]); for (const e of [0, 1]) if (eqs.length < 2 && !eqs.includes(e)) eqs.push(e);
    for (const j of r) if (j.equipe === undefined) { j.equipe = eqs.slice().sort((a, b) => nb[a] - nb[b])[0]; nb[j.equipe]++; }
    return r;
  }
  function lancer() { if (!joueurs.length) { dire('Il faut au moins un joueur : appuie sur le bouton du bas ou Espace'); return; } partie = new Partie(participants().map(j => Object.create(j, { equipe: { value: equipeDe(j), enumerable: true } })), courses, (plateforme ? vueRecue : vue) === 'haut'); partie.solo = mode === 'solo'; repartition = null; nouveauRecord = false; options = null; Vue.prevoir(partie.joueurs); nouvelleCourse(); }
  function nouvelleCourse() { for (const j of joueurs) j.garde = {}; course = partie.suivante(); etat = 'course'; compte = partie.no === 1 ? 5 : 3; px = 0; Vue.vider(); poses = {}; textes = []; traces = []; banniere = null; pause = null; ralenti = 0; toutBloquer(); Son.jouer('bip'); }
  function versSalon() { const lie = plateforme; if (lie) { prevenir('quitte'); mode = 'equipes'; } plateforme = false; robotsFixes = null; etat = 'salon'; partie = course = null; pause = options = null; toutBloquer(); }
  const fiche = no => partie.joueurs.find(j => j.no === no);
  const nomJ = j => j.nom || (j.robot && `Robot ${j.no + 1}`) || 'J' + (j.no + 1);

  /* ---------- Menus parcourus à la manette, au clavier ou à la souris ---------- */
  const menuPause = () => [['Reprendre', reprendre], [Son.muet ? 'Remettre le son' : 'Couper le son', () => Son.basculer()], ['Plein écran', pleinEcran], ['Quitter la partie (maintenir)', versSalon, true]];
  /* Une ligne : [texte, action(sens), maintien demandé, réglable à gauche et à droite] */
  const menuOptions = () => [
    [`Mode : ${MODES[mode]}`, changerMode, false, true], [`Vue : ${VUES[vue]}`, changerVue, false, true],
    ...(mode !== 'equipes' ? [] : [[`Équipes : ${resume()}`, () => { repartition = { i: 0 }; toutBloquer(); }]]),
    [combler ? `Robots : compléter à ${combler} joueurs` : 'Robots : aucun', d => combler = COMBLER[(COMBLER.indexOf(combler) + d + COMBLER.length) % COMBLER.length], false, true],
    [`Durée : ${courses} course${courses > 1 ? 's' : ''}`, () => courses = courses === 1 ? 3 : 1, false, true], [Son.muet ? 'Son : coupé' : 'Son : activé', () => Son.basculer(), false, true], ['Plein écran', pleinEcran], ...paires(), ['Régler une manette', () => { options = null; reglage = entrees.creerReglage(); }], ['Fermer', () => { options = null; toutBloquer(); }]];
  /* Une paire de Joy-Con, ou une manette qui la cache : un joueur ou deux */
  const paires = () => entrees.separable ? [...navigator.getGamepads()].filter(p => p && p.connected && entrees.separable(p)).slice(0, 3).map((p, i, l) => { const deux = entrees.separee(p); return [`${/joy-?con/i.test(p.id) ? 'Joy-Con' : 'Manette'}${l.length > 1 ? ' ' + (p.index + 1) : ''} : ${deux ? 'L et R séparés, 2 joueurs' : 'entière, 1 joueur'}`, () => { entrees.separer(p, !deux); toutBloquer(); }, false, true]; }) : [];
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
    requestAnimationFrame(tourner); const brut = (ms - avant) / 1000 || 0, dt = Math.min(0.1, brut); avant = ms; T += dt; messageT -= dt; if (!fixe) Vue.mesure(brut * 1000);
    try { etape(dt); peindre(dt); enPanne = false; } catch (e) { if (!enPanne) console.error(e); enPanne = (+enPanne || 0) + 1; if (enPanne === 90) parent.postMessage({ type: 'kayou:erreur' }, '*'); } // une erreur ne fige pas la partie
  }
  function etape(dt) {
    if (gele) return; // la plateforme affiche sa propre pause
    const srcs = lireTout(), par = id => srcs.find(s => s.id === id); if (srcs.some(s => s.ok)) Son.reveiller();
    const debut = performance.now(); if (etat !== 'course' || compte > 0) while (performance.now() - debut < 9 && Vue.preparer()); // modèles 3D fabriqués à l'accueil et pendant le décompte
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
        if (s.appui.haut || s.appui.bas) { if (mode !== 'equipes') dire(`Mode ${MODES[mode]} : change de mode dans Options pour faire des équipes`); else changerEquipe(j, s.appui.bas ? 1 : -1); Son.jouer('menu'); }
        if (s.appui.aide) partir(j);
      }
      for (const j of joueurs.slice()) { j.absent = par(j.app) ? 0 : j.absent + dt; if (!j.absent) j.perdu = j.laisse = false; if (j.absent > 15) partir(j); } // une coupure courte ne fait pas perdre sa place
      maintien(srcs.filter(s => joueurs.some(j => j.app === s.id)), dt, lancer); return;
    }
    /* Manette perdue : jamais de réattribution silencieuse, il faut appuyer pour reprendre la place */
    if (!plateforme) for (const j of joueurs) if (!j.perdu && !par(j.app)) { j.perdu = true; if (etat === 'course') { pause = null; mettrePause(`Manette de ${nomJ(j)} déconnectée`, 'perdu'); } }
    const perdus = joueurs.filter(j => j.perdu); if (etat === 'course' && compte > 0 && perdus.length && !pause && !perdus.every(j => j.laisse)) mettrePause(`Manette de ${nomJ(perdus[0])} déconnectée`, 'perdu');
    if (perdus.length) for (const s of srcs) if (s.appui.ok && (pause || etat !== 'course' || s.type === 'manette') && !joueurs.some(j => !j.perdu && j.app === s.id) && perdus.length) { let k = perdus.findIndex(j => j.app === s.id); if (k < 0) k = Math.max(0, perdus.findIndex(j => !par(j.app))); const j = perdus.splice(k, 1)[0]; j.app = s.id; j.type = s.type; j.perdu = j.laisse = false; bloque.add(s.id); Son.jouer('rejoint'); dire(`${nomJ(j)} est de retour`); if (pause) { pause.titre = perdus.length ? `Manette de ${nomJ(perdus[0])} déconnectée` : 'Pause'; pause.detail = perdus.length ? 'perdu' : null; } }
    let actifs = srcs.filter(s => joueurs.some(j => !j.perdu && j.app === s.id)); if (!actifs.length) actifs = srcs;
    if (etat === 'course') {
      if (plateforme && pause && (pause.t = (pause.t || 0) + dt) < 1) return; // sans réponse de la plateforme, le jeu montre son propre menu
      if (actifs.some(s => s.appui.pause) || srcs.some(s => s.id === 'clavier:1' && s.appui.pause && !actifs.includes(s))) { if (pause) reprendre(); else mettrePause('Pause'); }
      if (pause) { Son.musique(false); for (const j of joueurs) if (j.perdu) j.laisse = true; parcourir(pause, menuPause(), actifs, dt); return; }
      if (compte > 0) { const n = Math.ceil(compte); compte -= dt; if (compte <= 0) Son.jouer('go'); else if (Math.ceil(compte) !== n) Son.jouer('bip'); for (const j of course.js) j.pas += dt * 2.6; px += dt * 430; effets(dt); return; }
      Son.musique(true, 0.135 - 0.04 * Math.min(1, course.niveau()));
      const cmds = {}; for (const j of joueurs) { const s = !j.perdu && !j.remplace && par(j.app), c = course.js.find(c => c.no === j.no); c.robot = !s; if (!s) continue;
        const cl = s.type === 'clavier', g = j.garde || (j.garde = {}), v = partie.haut ? { sauter: s.appui.action, pousser: s.appui.second, ...aideTenue(j, s, dt) } : { sauter: cl ? s.appui.haut : s.appui.action, pousser: s.appui.second, aider: s.appui.aide }; for (const k in v) g[k] = g[k] || v[k]; // un appui est gardé jusqu'au prochain pas de simulation
        cmds[j.no] = { x: s.x, y: s.y, tient: partie.haut || !cl ? s.action : s.haut, ...g }; }
      if (arret > 0) { arret -= dt; effets(dt); return; }
      ralenti = Math.max(0, ralenti - dt); reste += dt * (ralenti > 0 ? 0.35 : 1);
      while (reste >= 1 / 120 && etat === 'course') {
        reste -= 1 / 120; if (course.finie) { finT += 1 / 120; if (finT > 1.3) clore(); continue; }
        course.maj(1 / 120, cmds); px += course.vit / 120; for (const j of joueurs) { j.garde = {}; const c = cmds[j.no]; if (c) c.sauter = c.pousser = c.aider = c.don = false; } evenements(); if (course.finie) { finT = 0; ralenti = 0.8; }
      }
      effets(dt); return;
    }
    Son.musique(etat === 'fin', 0.13); finT += dt; effets(dt);
    if (finT > 1) { if (etat === 'entre') maintien(actifs, dt, nouvelleCourse); else if (!plateforme) maintien(actifs, dt, apresFin); }
    if (etat === 'entre' && finT > 8 && !ailleurs) nouvelleCourse();
  }
  /* Vue du haut : un appui court propulse, un appui gardé donne une vie (se baisser n'existe pas) */
  function aideTenue(j, s, dt) {
    const r = { aider: false, don: false }; if (partie.solo) { r.aider = s.appui.tiers; return r; }
    if (s.appui.tiers) j.aideT = 0; if (j.aideT === undefined || j.aideT < 0) return r;
    if (s.tiers) { j.aideT += dt; if (j.aideT > 0.35) { r.don = true; j.aideT = -1; } } else { r.aider = true; j.aideT = -1; } return r;
  }
  function apresFin() { versSalon(); }
  function clore() {
    const fini = partie.cloturer(course); finT = 0; toutBloquer(); reste = 0;
    if (partie.coop && partie.record > meilleur) { meilleur = partie.record; nouveauRecord = true; try { localStorage.setItem('troupeau.record', meilleur); } catch (e) { /* stockage indisponible */ } }
    etat = fini ? 'fin' : 'entre'; Son.jouer('victoire');
    if (fini) { const g = partie.gagnantes(), l = partie.joueurs.slice().sort((a, b) => g.includes(b.equipe) - g.includes(a.equipe) || partie.points[b.equipe] - partie.points[a.equipe] || partie.stats[b.no].dist - partie.stats[a.no].dist); const pts = j => partie.coop ? 0 : partie.points[j.equipe]; prevenir('fin', { classement: l.map(j => ({ rang: 1 + new Set(l.filter(k => pts(k) > pts(j)).map(k => partie.solo ? k.no : k.equipe)).size, joueur: j.robot ? null : j.no, nom: nomJ(j), score: partie.coop ? partie.record : partie.points[j.equipe], ...(partie.solo ? {} : { equipe: j.equipe }), robot: !!j.robot })), distance: partie.record }); }
  }

  /* ---------- Effets ---------- */
  const eclats = (x, y, n, cs, v, terre) => Vue.eclat(x, y, n, cs, v, terre);
  let zEvt = 0; const versEcran = (x, y, z) => partie && partie.haut ? Vue.ecran(x, SOL_Y - y, z) : { x, y }; // un point du jeu à l'écran, selon la vue
  const flotte = (t, X, Y, c, g) => { let { x, y } = versEcran(X, Y, zEvt); for (const q of textes) if (Math.abs(q.x - x) < 150 && Math.abs(q.y - q.a * 55 - y) < 36) y -= 38; textes.push({ t, x, y, c, g: g || 32, a: 0 }); };
  const POUSSIERE = ['#D9CDB4', '#A79A86', '#EFE6D0'];
  function effets(dt) {
    secousse = Math.max(0, secousse - dt); 
    for (const t of textes) t.a += dt; textes = textes.filter(t => t.a < 1.3); for (const t of traces) t.a += dt; traces = traces.filter(t => t.a < 0.5); if (banniere && (banniere.t += dt) > banniere.d) banniere = null;
  }
  const trace = (e, x, y) => { const a = versEcran(e.dx, SOL_Y - e.dh - 60, e.dz), b = versEcran(x, y - 60, zEvt); traces.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, a: 0 }); };
  function evenements() {
    for (const e of course.evts) {
      const x = e.x, y = SOL_Y - e.h, f = e.no !== undefined && fiche(e.no), app = f && !f.robot && f.app; Son.jouer(e.nom); zEvt = e.z || 0; Vue.profondeur = zEvt;
      if (e.nom === 'pose' && e.no !== undefined) { poses[e.no] = T; if (app) entrees.vibrer(app, 0.2, 40); }
      if (e.nom === 'tete') entrees.vibrer(app, 0.35, 80);
      if (e.nom === 'pose' || e.nom === 'saut') eclats(x, y, 5, POUSSIERE, 130, true);
      if (e.nom === 'pousse') { arret = 0.05; eclats(x, y - 50, 12, [OS, LAVE, '#FFE08A'], 380); Vue.etoile(x, y - 60, '#ffc93c', 1.5); flotte('BONK !', x, y - 128, '#F9C65A', 40); secousse = Math.max(secousse, 0.1); entrees.vibrer(app, 0.5, 130); }
      if (e.nom === 'retour') { eclats(x, y - 50, 22, [MOUSSE, OS, '#CDE8A6'], 420); flotte(`${nomJ(f)} revient !`, x, y - 110, '#CDE8A6', 38); entrees.vibrer(app, 0.5, 250); }
      if (e.nom === 'terre') { eclats(x, y, 14, POUSSIERE, 260, true); Vue.onde(x, 1.8, '#fff3d6'); entrees.vibrer(app, 0.6, 90); }
      if (e.nom === 'tete') { if (e.rival) { arret = 0.045; Vue.etoile(x, y, '#ffffff', 1.3); } eclats(x, y, 9, e.rival ? ['#FFE08A', OS] : POUSSIERE, 260); if (e.rival) flotte('SCROUNCH !', x, y - 60, '#F9C65A', 34); }
      if (e.nom === 'vol') { trace(e, x, y); flotte(e.vie ? 'Vie volée !' : 'Totem gagné !', x, y - 140, '#FFE08A', 40); entrees.vibrer(app, 0.4, 200); }
      if (e.nom === 'volTotem') flotte('Totem volé !', x, y - 150, '#9FE8DC', 34);
      if (e.nom === 'echelle') { eclats(x, y, 8, [MOUSSE, OS], 260); flotte('Hop là !', x, y - 130, '#CDE8A6'); }
      if (e.nom === 'don') { trace(e, x, y); flotte('+1 vie', x, y - 130, '#CDE8A6'); }
      if (e.nom === 'rebond') { eclats(x, y, 7, POUSSIERE, 240); const a = course.animaux.find(a => Math.abs(a.x - x) < a.l && Math.abs(a.z - zEvt) < 80 && a.des); if (a) a.ecrase = 0.16; }
      if (e.nom === 'aie') { arret = 0.06; eclats(x, y - 45, 16, ['#ff5a3a', OS, '#F9C65A'], 440); Vue.etoile(x, y - 50, '#ff5a3a', 1.8); flotte('−1 vie', x, y - 120, '#FF9F86', 36); secousse = 0.22; entrees.vibrer(app, 0.9, 260); }
      if (e.nom === 'croque') { flotte('CROC !', x + 60, y - 170, '#FF9F86', 54); secousse = 0.45; }
      if (e.nom === 'rex') { banniere = { t: 0, d: 2.2, txt: 'LE T-REX A FAIM !' }; secousse = 0.6; }
      if (e.nom === 'eclate') { eclats(x, y - 45, 18, ['#5BA69A', '#9FE8DC', OS], 420); flotte('Totem brisé', x, y - 120, '#9FE8DC'); }
      if (e.nom === 'mort') { eclats(x, y - 45, 26, [EQUIPES[f.equipe].c, OS], 560); ralenti = 0.3; entrees.vibrer(app, 1, 500); }
      if (e.nom === 'assomme') { eclats(x, y - 20, 12, POUSSIERE, 300); flotte('Assommé !', x, y - 70, '#CDE8A6', 28); } if (e.nom === 'bosse') { eclats(x, y - 90, 8, [OS], 240); flotte('Aïe !', x, y - 125, '#F9C65A'); }
      if (e.nom === 'caisse') { const b = CAISSES[e.type].aide; eclats(x, y - 60, 14, b ? [MOUSSE, OS] : [LAVE, NUIT], 380); flotte(partie.solo && e.type === 'bulle' ? 'Totem !' : CAISSES[e.type].nom, x, y - 155, b ? '#CDE8A6' : '#FFB48F', 34); }
      if (e.nom === 'vide' && e.refus && app) flotte(e.refus, x, y - 120, OS, 25);
      if (e.nom === 'troupeau') { banniere = { t: 0, d: 2.2, txt: 'LE TROUPEAU ARRIVE !' }; secousse = 0.8; }
    }
    course.evts = [];
  }

  /* ---------- Peinture : la scène 3D, puis les textes et les menus par-dessus ---------- */
  /* Dessins des commandes : losange de boutons, gâchette, stick */
  function touche(q, x, y, r) {
    for (const [dx, dy, k] of [[0, 1, 'action'], [-1, 0, 'action'], [1, 0, 'second'], [0, -1, 'second']]) { rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.52, ENCRE); rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.38, (dy === 1 && q === 'action') || (dx === 1 && q === 'second') ? AMBRE : '#7D8A8C'); }
  }
  function capuchon(t, x, y, h) { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; const l = Math.max(h, ctx.measureText(t).width + h * 0.55); bloc(ctx, x, y - h / 2, l, h, h * 0.24, ENCRE); bloc(ctx, x + 2.5, y - h / 2 + 2, l - 5, h - 8, h * 0.18, OS); texte(t, x + l / 2, y - 1.5, h * 0.62, ENCRE, { corps: 1 }); return l; }
  const quiJoue = () => { const c = joueurs.find(j => NOMS_TOUCHES[j.app]); return { clavier: c && (partie && partie.haut ? [SAUTS[c.app], ...NOMS_TOUCHES[c.app].slice(1)] : NOMS_TOUCHES[c.app]), manette: !c || joueurs.some(j => !NOMS_TOUCHES[j.app]) }; };
  const tenueDe = j => EQUIPES[j.equipe].c;
  const VALIDER = () => { const q = quiJoue(); return q.clavier ? (q.manette && joueurs.length ? `le bouton du bas ou ${q.clavier[2]}` : q.clavier[2]) : 'le bouton du bas'; };
  function peindre(dt = 0) {
    zones = []; const t = course ? course.t : 0, er = !!course && etat === 'course' && course.troupeau > 0, fige = pause || arret > 0;
    if (!sans3d) Vue.dessine({ px, T, dt: fige ? 0 : dt * (ralenti > 0 && etat === 'course' ? 0.35 : 1), t, course, partie, etat, poses, eruption: er, secousse, rang: rang(), solY: etat === 'course' ? SOL_Y : etat === 'salon' ? 508 : etat === 'fin' && plateforme ? 452 : 566 });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, toile.width, toile.height);
    ctx.setTransform(ech, 0, 0, ech, ox, oy); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1600, 900); ctx.clip();
    if (!Vue.actif) { ctx.fillStyle = '#d8b06a'; ctx.fillRect(0, 0, 1600, 900); }
    if (secousse > 0 && !calme) ctx.translate(Math.sin(T * 90) * secousse * 14, Math.cos(T * 77) * secousse * 9);
    if (etat === 'course') { scene(); pardessus(); }
    if (etat === 'salon') salon(); else if (etat === 'course') { bandeau(); if (compte > 0) prets(); if (pause && (!plateforme || pause.t >= 1)) ecranMenu(pause.titre, pause.detail === 'perdu' ? 'Appuie sur le bouton du bas de la manette à utiliser.\nSi tu reprends, un robot jouera à sa place.' : null, menuPause(), pause); } else if (etat === 'entre') entre(); else fin();
    if (options) { if (repartition) ecranMenu('Qui joue avec qui ?', null, menuEquipes(), repartition); else ecranMenu('Options', null, menuOptions(), options); } if (reglage) ecranReglage();
    if (!Vue.actif) texte('Ton navigateur bloque la 3D : active l’accélération graphique dans ses réglages', 800, 40, 28, OS, { corps: 1, bord: 8 });
    ctx.restore(); ctx.setTransform(ech, 0, 0, ech, ox, oy);
    if (messageT > 0 && message) { ctx.font = `800 28px ${TEXTE}`; const l = Math.ceil((ctx.measureText(message).width + 70) / 40) * 40; const y = etat === 'course' && !pause ? 196 : 834; dalle(800 - l / 2, y, l, 58, ENCRE); texte(message, 800, y + 31, 28, OS, { corps: 1 }); }
  }
  /* Ceux qui posent : tout le monde à l'accueil, les gagnants aux résultats */
  function rang() {
    if (etat === 'salon') return participants().map(j => ({ j, c: EQUIPES[equipeDe(j)].c, x: 100 + j.no * 200, e: 1.5, pose: j.absent ? 'assomme' : j.arrive && T - j.arrive < 1.6 ? 'salut' : 'repos', ry: (3.5 - j.no) * 0.06 + (j.arrive && T - j.arrive < 0.45 ? (0.45 - T + j.arrive) * 14 : 0) }));
    if (etat === 'course') return []; const g = etat === 'fin' ? partie.gagnantes() : course.gagnantes, js = partie.joueurs.filter(j => partie.coop || g.includes(j.equipe)), n = js.length;
    return js.map((j, i) => ({ j, c: tenueDe(j), x: 800 + (i - (n - 1) / 2) * Math.min(230, 1360 / n), e: etat === 'fin' && plateforme ? 1.55 : Math.min(2, 2.3 - n * 0.09), pose: 'danse', n: (i + partie.no) % 8, ry: 0 }));
  }
  function scene() {
    for (const a of course.animaux) {
      if (a.attente > 0) { const k = 1 + 0.12 * Math.sin(T * 22); ctx.save(); ctx.translate(1525, partie.haut ? Vue.ecran(1525, 30, a.z).y : SOL_Y - 70); ctx.scale(k, k); piece(ctx, poly([[0, -58], [54, 40], [-54, 40]]), LAVE, { vol: 6, trait: 7 }); texte('!', 0, 12, 60, OS, { bord: 9 }); ctx.restore(); continue; }
      if (a.type !== 'fouisseur' && a.x - a.l / 2 > 1600 && a.x < 1600 + a.l / 2 + 1.05 * TEMPS_ANNONCE * (course.vit + a.v)) { const Y = partie.haut ? Vue.ecran(1568, a.H / 2, a.z).y : Math.min(SOL_Y - 26, SOL_Y - a.h - a.H / 2), k = 1 + 0.12 * Math.sin(T * 24); ctx.save(); ctx.translate(1568, Y); ctx.scale(k, k); piece(ctx, poly([[-24, 0], [14, -24], [14, 24]]), AMBRE, { vol: 4, trait: 6 }); ctx.restore(); }
    }
    const tags = [];
    course.js.forEach((j, i) => {
      const f = fiche(j.no); if (!j.vivant) { if (j.mort >= 1.6 && !f.robot) if (partie.haut) { const q = Vue.ecran(j.x, 215, j.z); texte(nomJ(f), q.x, q.y, 24, '#e6f6ff', { corps: 1, bord: 7 }); } else texte(nomJ(f), j.x, 236 + Math.sin(T * 2.4 + i) * 14, 24, '#e6f6ff', { corps: 1, bord: 7 }); return; }
      const pied = partie.haut ? Vue.ecran(j.x, j.h + 50, j.z) : { x: j.x, y: SOL_Y - j.h }, x = pied.x, y = pied.y + (partie.haut ? 62 : 0); if (j.lent > 0 || j.terre > 0 || j.sonne > 0) for (let q = 0; q < 3; q++) { const a = T * 9 + q * 2.1, Y = y - (j.baisse || j.terre > 0 ? 66 : 118) + Math.sin(a) * 8; ctx.fillStyle = AMBRE; const p = cheminSymbole('etoile', x + Math.cos(a) * 34, Y, 8); courbe(ctx, p, 5, ENCRE); ctx.fill(p); }
      const tete = y - (j.baisse ? 96 : 134); if (j.enclume > 0) icone(ctx, 'enclume', x, tete + 2, 1.7); if (j.vertige > 0) icone(ctx, 'vertige', x + Math.sin(T * 8) * 14 + (j.enclume > 0 ? 40 : 0), tete - 4, 1.2);
      tags.push({ f, x, y: tete - (j.enclume > 0 || j.vertige > 0 ? 34 : 6), tx: x });
    });
    /* Étiquettes : rangées de gauche à droite, décalées vers le haut quand elles se touchent */
    tags.sort((a, b) => a.x - b.x).forEach((g, i) => { ctx.font = `800 23px ${TEXTE}`; g.l = g.f.robot ? 34 : ctx.measureText(nomJ(g.f)).width + 46; for (let q = 0; q < i; q++) { const o = tags[q]; if (Math.abs(o.x - g.x) < (o.l + g.l) / 2 + 2 && Math.abs(o.y - g.y) < 33) { g.y = o.y - 34; q = -1; } } });
    etiquettes = tags;
    for (const t of traces) { const k = t.a / 0.5; gigot(ctx, t.x1 + (t.x2 - t.x1) * k, t.y1 + (t.y2 - t.y1) * k - Math.sin(k * Math.PI) * 90, 1.7, true); }
  }
  function pardessus() {
    for (const t of textes) { ctx.globalAlpha = borne((1.3 - t.a) * 3, 0, 1); ctx.save(); ctx.translate(borne(t.x, 150, 1450), Math.max(190, t.y - t.a * 55)); const k = 1 + Math.max(0, 0.15 - t.a) * 3; ctx.scale(k, k); ctx.rotate(-0.03); texte(t.t, 0, 0, t.g, t.c, { bord: 9 }); ctx.restore(); ctx.globalAlpha = 1; }
    for (const g of etiquettes) { const E = EQUIPES[g.f.equipe]; bloc(ctx, g.x - g.l / 2 - 2.5, g.y - 18.5, g.l + 5, 35, 10, ENCRE); bloc(ctx, g.x - g.l / 2, g.y - 16, g.l, 30, 8, E.c); symbole(signe(g.f), g.f.robot ? g.x : g.x - g.l / 2 + 17, g.y - 1, 8.5); if (!g.f.robot) texte(nomJ(g.f), g.x + 13, g.y + 1, 23, '#fff', { corps: 1, bord: 5 }); }
    if (banniere && !pause) { const k = borne(banniere.t * 6, 0, 1) * borne((banniere.d - banniere.t) * 5, 0, 1); ctx.save(); ctx.translate(800, 330); ctx.rotate(-0.03); ctx.scale(k, k); texte(banniere.txt, 0, 0, 100, AMBRE, { bord: 22, pierre: 1 }); ctx.restore(); }
    if (partie.no === 1 && compte <= 0) { // rappel des commandes pendant la première course
      const q = quiJoue(), K = { action: 0, bas: 1, second: 2, tiers: 3 }, M = { bas: 'stick ↓', tiers: 'gâchette' }, L = partie.haut ? [[['action'], 'Sauter'], [['second'], 'Pousser'], [['tiers'], 'Propulser'], ...(partie.solo ? [] : [[['tiers'], '(garder) Donner une vie']])] : [[['action'], 'Sauter'], [['bas'], 'Se baisser'], [['second'], 'Pousser'], [['tiers'], 'Propulser'], ...(partie.solo ? [] : [[['bas', 'tiers'], 'Donner une vie']])];
      const largeur = (t, h) => { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; return Math.max(h, ctx.measureText(t).width + h * 0.55); };
      const ligne = trace => { let x = 0; const cap = t => { if (trace) capuchon(t, x, 1, 36); x += largeur(t, 36) + 6; }; for (const [ks, t] of L) { if (q.manette) for (const k of ks) if (M[k]) cap(M[k]); else { if (trace) touche(k, x + 17, 0, 16); x += 40; } if (q.clavier) for (const k of ks) cap(q.clavier[K[k]]); ctx.font = `800 28px ${TEXTE}`; if (trace) texte(t, x + 2, 1, 28, OS, { corps: 1, al: 'left' }); x += ctx.measureText(t).width + 26; } return x - 26; };
      const l = ligne(false), e = Math.min(1, 1530 / l); bloc(ctx, 800 - l * e / 2 - 22, 840, l * e + 44, 54, 14, 'rgba(42,23,16,.88)'); ctx.save(); ctx.translate(800 - l * e / 2, 867); ctx.scale(e, e); ligne(true); ctx.restore();
    }
  }
  function tetePortrait(j, x, y, r) { const c = tenueDe(j); bloc(ctx, x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6, 11, ENCRE); bloc(ctx, x - r, y - r, r * 2, r * 2, 8, c); const im = Vue.portrait(j, c); if (im) ctx.drawImage(im, x - r, y - r, r * 2, r * 2); }
  function bandeau() {
    const js = course.js.slice().sort((a, b) => a.equipe - b.equipe || a.no - b.no), n = js.length, ne = new Set(js.map(j => j.equipe)).size, ecart = partie.solo ? 4 : 22, l = Math.min(186, (1570 - (ne - 1) * ecart - (n - 1) * 6) / n); let x = 800 - (n * l + (n - 1) * 6 + (ne - 1) * ecart) / 2, av = null;
    for (const j of js) { const f = fiche(j.no), E = EQUIPES[f.equipe]; if (av !== null && av !== j.equipe) x += ecart; av = j.equipe; ctx.globalAlpha = j.vivant ? 1 : 0.55; dalle(x, 10, l, 74, ENCRE, { bord: E.c, e: 4, pied: 0 }); tetePortrait(f, x + 41, 47, 30); symbole(signe(f), x + 88, 30, 9); texte(nomJ(f), x + 103, 32, 22, '#fff', { corps: 1, al: 'left', max: l - 110 }); for (let i = 0; i < 3; i++) gigot(ctx, x + 91 + i * (l - 100) / 2.9, 62, 0.74, i < j.vies); ctx.globalAlpha = 1; x += l + 6; }
    texte(`${Math.round(course.dist)} m`, 800, 122, 46, '', { bord: 12, pierre: 1 }); if (partie.coop ? meilleur : partie.courses > 1) texte(partie.coop ? `Record ${meilleur} m` : `Course ${partie.no} sur ${partie.courses}`, 800, 162, 25, OS, { corps: 1, bord: 7 });
  }
  function prets() {
    const n = Math.ceil(compte), k = 1 + (compte % 1) * 0.35; ctx.save(); ctx.translate(partie.haut ? 1030 : 800, partie.no === 1 ? 278 : 370); ctx.scale(k, k); texte(String(n), 0, 0, 170, AMBRE, { bord: 30, pierre: 1 }); ctx.restore(); if (Son.endormi) texte('Clique une fois dans le jeu pour entendre le son', 800, 612, 28, '#F9C65A', { corps: 1, bord: 8 }); if (partie.no > 1) return;
    ctx.save(); if (partie.haut) ctx.translate(230, 0); dalle(250, 366, 1100, 172, ENCRE); const l = partie.coop ? [['coeur', 'Une vie, ou un ami revient'], ['bulle', 'Un totem protège toute l’équipe']] : [['coeur', partie.solo ? 'Une vie en plus' : 'Une vie, ou un ami revient'], ['bulle', partie.solo ? 'Un totem te protège' : 'Un totem protège l’équipe'], ['enclume', 'Alourdit les adversaires'], ['vertige', 'Inverse leurs directions']];
    l.forEach(([t, s], i) => { const x = 250 + 1100 * (i + 0.5) / l.length; medaille(t, x, 432, 38); texte(s, x, 508, 23, OS, { corps: 1, max: 1050 / l.length }); }); ctx.save(); texte(partie.coop ? 'Reste loin du bord gauche : le T-rex croque les retardataires' : 'Pousse ou écrase un adversaire : s’il se blesse juste après, tu voles sa vie', 800, 566, 30, OS, { corps: 1, bord: 8 }); ctx.restore(); ctx.restore();
  }
  function voile() { ctx.fillStyle = etat === 'fin' || etat === 'entre' ? 'rgba(42,23,16,.12)' : 'rgba(42,23,16,.66)'; ctx.fillRect(-20, -20, 1640, 940); }
  function bouton(t, x, y, l, h, f, choisi, jauge, pastille) { const s = choisi || dedans({ x, y, l, h }); dalle(x, y, l, h, s ? TERRE : OS); if (jauge) { ctx.save(); ctx.globalAlpha = 0.6; bloc(ctx, x + 4, y + 4, (l - 8) * Math.min(1, tenue / TENIR), h - 8, 8, AMBRE); ctx.restore(); } texte(t, x + l / 2, y + h / 2 + 2, Math.min(34, h * 0.46), s ? '#fff' : ENCRE, { corps: h < 66, max: l - 34 }); if (pastille) { rond(ctx, x + 40, y + h / 2, 15, ENCRE); rond(ctx, x + 40, y + h / 2, 11.5, pastille); } zones.push({ x, y, l, h, f }); }
  function ecranMenu(titre, detail, liste, m) { // panneau d'os, comme la pause de la plateforme ; lignes resserrées quand il y en a beaucoup
    const pas = Math.min(78, 600 / liste.length);
    voile(); zones = []; const n = liste.length, d = detail ? detail.split('\n') : [], h = 190 + d.length * 36 + n * pas, l = detail ? 860 : 720, y = 450 - h / 2, y0 = y + 132 + d.length * 36; dalle(800 - l / 2, y, l, h, OS); texte(titre, 800, y + 72, 62, ENCRE, { max: l - 90 });
    d.forEach((t, i) => texte(t, 800, y + 130 + i * 36, 27, ETEINT, { corps: 1, max: l - 80 })); liste.forEach(([t, f, tenir, , pastille], i) => bouton(t, 530, y0 + i * pas, 540, pas - 12, () => { m.i = i; f(1); }, m.i === i, tenir && m.i === i, pastille)); texte(`Choisis avec les directions, valide avec ${VALIDER()}`, 800, y0 + n * pas + 20, 24, ETEINT, { corps: 1, max: l - 80 });
  }
  function ecranReglage() {
    voile(); zones = []; const e = reglage.etat(), q = { gauche: 'Pousse le stick à gauche', droite: 'Pousse le stick à droite', haut: 'Pousse le stick en haut', bas: 'Pousse le stick en bas', action: 'Appuie sur le bouton pour sauter', second: 'Appuie sur le bouton pour pousser', tiers: 'Appuie sur le bouton pour aider', pause: 'Appuie sur le bouton pour la pause' };
    dalle(300, 270, 1000, 320, ENCRE); texte('Régler une manette', 800, 340, 56, '', { pierre: 1, bord: 12 }); texte(e.choisi === null ? 'Appuie sur un bouton de la manette à régler' : q[e.etape] || '', 800, 430, 36, OS, { corps: 1, max: 940 }); const refus = { pris: e.facultatif ? 'Ce bouton sert déjà. Garde-le une seconde pour passer cette étape' : 'Ce bouton sert déjà, choisis-en un autre', paire: 'Une paire de Joy-Con se règle toute seule : choisis une autre manette', perdue: 'Manette débranchée : rebranche-la' }[e.refus]; texte(refus || (e.choisi === null ? 'Relâche tout avant de commencer' : `Étape ${e.numero + 1} sur ${e.total}`), 800, 490, 26, refus ? '#FF9F86' : BRUME, { corps: 1, max: 940 }); if (e.facultatif) bouton('Passer cette étape', 640, 700, 320, 62, () => reglage.passer()); bouton('Annuler (Échap)', 640, 620, 320, 62, () => { reglage = null; toutBloquer(); });
  }
  function salon() {
    ctx.save(); ctx.translate(800, 92); ctx.rotate(-0.02); texte('Dino-squive', 0, 0, 122, '', { bord: 34, pierre: 1 }); ctx.restore();
    texte(mode === 'ensemble' ? 'Esquive les dinos tous ensemble et va le plus loin possible.' : mode === 'solo' ? 'Esquive les dinos et bouscule les autres. Le dernier debout gagne.' : 'Esquive les dinos, aide ta tribu ou bouscule les autres. La dernière tribu debout gagne.', 800, 186, 27, OS, { corps: 1, max: 1440, bord: 8 });
    const tous = participants();
    for (let i = 0; i < 8; i++) {
      const cx = 100 + i * 200, x = cx - 94, y = 528, l = 188, h = 128, j = tous.find(j => j.no === i);
      if (!j) { ctx.globalAlpha = 0.86; dalle(x, y, l, h, ENCRE); ctx.globalAlpha = 1; touche('action', cx - 56, y + 40, 18); texte('ou', cx - 14, y + 41, 19, BRUME, { corps: 1 }); capuchon('Espace', cx + 6, y + 41, 32); texte('Appuie', cx, y + 82, 27, OS); texte('pour entrer', cx, y + 107, 19, BRUME, { corps: 1 }); continue; }
      const eq = equipeDe(j), E = EQUIPES[eq]; dalle(x, y, l, h, OS, { haut: E.c }); if (mode === 'equipes') zones.push({ x, y: 300, l, h: y + h - 300, f: () => changerEquipe(j, 1) });
      texte(j.nom || (j.robot ? `Robot ${i + 1}` : 'Joueur ' + (i + 1)), cx, y + 37, 26, ENCRE, { max: l - 24 }); texte(j.robot ? 'laisse sa place' : j.absent ? `Débranchée, ${Math.ceil(15 - j.absent)} s` : j.nomApp, cx, y + 61, 17, ETEINT, { corps: 1, max: l - 24 });
      symbole(signe(j), x + 24, y + 85, 8.5, E.c); texte(mode === 'solo' ? 'Pour soi' : mode === 'ensemble' ? 'Ensemble' : 'Équipe ' + nomEq(j.equipe), cx + 12, y + 86, 19, mode !== 'equipes' ? ENCRE : E.f, { corps: 1, max: l - 56 }); texte(!j.robot ? `◄ ${TETES[j.look]} ►` : mode === 'equipes' ? 'Clic : équipe' : TETES[j.look], cx, y + 110, 18, ENCRE, { corps: 1, max: l - 24 });
    }
    dalle(20, 672, 930, 210, ENCRE); const col = [48, 170, 406, 530, 668, 796], lig = [['', 'Manette', 'ZQSD', 'Flèches', 'IJKL', 'Pavé'], ['Sauter', 'action', ...(vue === 'haut' ? ['E', ':', 'P', 'Entrée'] : ['Z', '↑', 'I', '8'])], ['Pousser', 'second', 'Espace', 'Entrée', 'U', '0'], ['Aider', 'tiers', 'A', '!', 'O', '+'], ['Pause', '+ ou −', 'Échap', '', '', '']];
    lig.forEach((r, i) => r.forEach((t, k) => { const Y = 700 + i * 32; if (k === 1 && i === 3) capuchon('gâchette', col[1] + 8, Y, 28); else if (k === 1 && i && i < 3) { touche(t, col[1] + 24, Y, 12); texte(['', 'bas ou gauche', 'droite ou haut'][i], col[1] + 54, Y + 1, 21, OS, { corps: 1, al: 'left' }); } else if (k > 1 && i && t) capuchon(t, col[k], Y, 28); else texte(t, col[k], Y, 21, !i || !k ? AMBRE : OS, { corps: 1, al: 'left' }); }));
    const nb = entrees.sources.filter(s => s.type === 'manette').length; texte((mode === 'equipes' ? '▲ ▼ équipe' : '') + '     ◄ ► personnage     Aider : quitter sa place', 48, 860, 21, BRUME, { corps: 1, al: 'left', max: 590 }); texte(entrees.bloque ? 'Manettes bloquées ici' : nb ? `${nb} manette${nb > 1 ? 's' : ''}` : 'Clique ici pour les manettes', 928, 860, 21, AMBRE, { corps: 1, al: 'right', max: 280 });
    bouton(`Mode : ${MODES[mode]}`, 980, 672, 352, 48, () => changerMode(1)); bouton(`Vue : ${VUES[vue]}`, 1344, 672, 236, 48, changerVue); bouton('Options et équipes (Pause)', 980, 730, 352, 44, () => options = { i: 0 }); bouton('Plein écran (F)', 1344, 730, 236, 44, pleinEcran);
    texte(`${mode === 'equipes' ? resume() + ', ' : ''}${courses} course${courses > 1 ? 's' : ''}, ${combler ? `robots jusqu’à ${combler}` : 'sans robot'}, ${Son.muet ? 'son coupé' : Son.endormi ? 'clique une fois pour le son' : 'son activé'}`, 1280, 794, 21, OS, { corps: 1, bord: 7, max: 590 });
    bouton(joueurs.length ? `Maintiens ${VALIDER()} pour partir` : 'Appuie sur le bouton du bas ou Espace', 980, 812, 600, 68, () => joueurs.length ? lancer() : rejoindre(entrees.trouver('clavier:1')), true, tenue > 0);
  }
  function scores(y) { const es = Object.keys(partie.points).map(Number), l = Math.min(290, 1540 / es.length - 16); let x = 800 - (es.length * (l + 16) - 16) / 2; for (const e of es) { dalle(x, y, l, 66, ENCRE, { bord: EQUIPES[e].c, pied: 0 }); texte(nomE(e), x + 18, y + 36, 28, '#fff', { al: 'left', max: l - 38 - partie.courses * 32 }); for (let i = 0; i < partie.courses; i++) { const X = x + l - 28 - (partie.courses - 1 - i) * 32, p = i < partie.points[e]; ctx.globalAlpha = p ? 1 : 0.3; piece(ctx, lisse([[X - 10, y + 17], [X + 10, y + 17], [X + 9, y + 34], [X - 7, y + 54], [X - 3, y + 34]]), p ? '#F9C65A' : OS, { vol: 2 }); ctx.globalAlpha = 1; } x += l + 16; } }
  const nomE = e => partie.solo ? nomJ(partie.joueurs.find(j => j.equipe === e)) : EQUIPES[e].nom, noms = l => l.map(nomE).join(', ').replace(/, ([^,]*)$/, ' et $1');
  function entre() { voile(); const g = course.gagnantes; texte(partie.coop ? `${Math.round(course.dist)} mètres !` : g.length ? partie.solo ? `${noms(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} la course` : `Les ${noms(g).replace(/, | et /g, m => m + 'les ')} gagnent la course` : 'Égalité : tout le monde est tombé', 800, 150, 80, '', { bord: 20, max: 1450, pierre: 1 }); if (!partie.coop) scores(632); bouton(`Maintiens ${VALIDER()} pour continuer`, 480, 745, 640, 80, nouvelleCourse, true, tenue > 0); }
  function fin() {
    voile(); const g = partie.gagnantes(); texte(partie.coop ? `${partie.record} mètres !` : g.length === 1 ? `Victoire ${partie.solo ? 'de' : 'des'} ${noms(g)} !` : `Égalité entre ${partie.solo ? '' : 'les '}${noms(g)}`, 800, plateforme ? 72 : 110, plateforme ? 80 : 92, '', { bord: 22, max: 1450, pierre: 1 }); if (partie.coop) texte(nouveauRecord ? 'Nouveau record !' : `Record à battre : ${meilleur} m`, 800, plateforme ? 150 : 200, 36, OS, { corps: 1 }); else scores(plateforme ? 124 : 168);
    const yc = plateforme ? 486 : 580; // la plateforme occupe les 270 px du bas
    const js = partie.joueurs, S = partie.stats, m = k => js.slice().sort((a, b) => S[b.no][k] - S[a.no][k])[0], lig = [['aides', 'Bon cœur', 'coup# de main'], ['coups', 'Grosse brute', 'coup# donné#'], ['vols', 'Voleur de gigots', 'vie# volée#'], ['dist', 'Increvable', 'mètre# couru#']];
    const prix = lig.filter(r => js.some(j => Math.round(S[j.no][r[0]]) > 0)); if (js.length > 1) prix.forEach((r, i) => { const j = m(r[0]), v = Math.round(S[j.no][r[0]]), x = 640 + (i - (prix.length - 1) / 2) * 340; dalle(x, yc, 320, 130, OS, { haut: tenueDe(j) }); tetePortrait(j, x + 56, yc + 66, 42); texte(r[1], x + 208, yc + 40, 25, ENCRE, { max: 210 }); texte(nomJ(j), x + 208, yc + 73, 25, EQUIPES[j.equipe].f, { corps: 1, max: 200 }); texte(`${v} ${r[2].replace(/#/g, v > 1 ? 's' : '')}`, x + 208, yc + 103, 21, ETEINT, { corps: 1, max: 200 }); });
    if (!plateforme) bouton(`Maintiens ${VALIDER()} pour rejouer`, 480, 755, 640, 80, apresFin, true, tenue > 0);
  }

  /* ---------- Branchement dans la plateforme : même protocole que le cache-cache ---------- */
  const signeDe = (j, pris) => { const v = SYMBOLES.indexOf(j.symbole), n = v >= 0 && !pris.includes(v) ? v : SYMBOLES.findIndex((_, i) => !pris.includes(i)); pris.push(n); return n; };
  function demarrer({ joueurs: l = [], robots: r = 0, ordis, options: reglages, vue: v = reglages && reglages.vue, courses: n = reglages && +reglages.courses, son, mode: m } = {}) {
    versSalonMuet(); reprendre(true); regler(son); vueRecue = v === 'haut' ? 'haut' : 'cote'; reglage = null; l = Array.isArray(l) ? l.filter(j => j && typeof j === 'object') : [];
    joueurs = l.slice(0, MAX).map((j, i) => ({ no: i, nom: String(j.nom || `J${i + 1}`).slice(0, 12), app: String(j.source || ''), nomApp: 'Manette', look: Number.isInteger(j.tete) && j.tete >= 0 && j.tete < 8 ? j.tete : i, equipe: Number.isInteger(j.equipe) && j.equipe >= 0 && j.equipe < 4 ? j.equipe : i % 2, absent: 0 }));
    mode = MODES[m] ? m : 'equipes'; const pris = []; joueurs.forEach((j, i) => { j.signe = signeDe(l[i], pris); }); robotsFixes = Array.isArray(ordis) ? ordis.filter(j => j && typeof j === 'object').slice(0, MAX - joueurs.length).map(j => ({ ...j, signe: signeDe(j, pris) })) : Math.max(0, Math.min(MAX - joueurs.length, Math.floor(r) || 0)); if (n === 1 || n === 3) courses = n; if (!joueurs.length) return; plateforme = true; lancer();
  }
  const regler = s => { const c = s && typeof s === 'object' ? s.coupe : typeof s === 'boolean' ? !s : undefined; if (c !== undefined) Son.couper(c); };
  function versSalonMuet() { reprendre(true); plateforme = false; if (etat !== 'salon') versSalon(); }
  // La vue de chacun, dessinée par son téléphone à partir d'une copie de la partie
  let vuePartie = null, vueCourse = null, vueScene = {};
  if (window.KayouJeu && KayouJeu.miroir) KayouJeu.miroir({ rail: true, classes: { Partie, Course, CourseHaut, Animal, AnimalHaut }, sans: ['evts', 'cerveau', 'garde', 'app', 'stats', 'memoire'], monde: () => Vue.actif && Vue.monde,
    prendre: () => course && etat === 'course' ? [partie, course, Object.assign(vueScene, { px, T, vite: ralenti > 0 ? 0.35 : 1, fige: !!(pause || gele), poses, eruption: course.troupeau > 0, nos: joueurs.map(j => j.no) })] : null,
    dessiner([p, c, q], dt) { if (p !== vuePartie) { vuePartie = p; Vue.prevoir(p.joueurs); } if (c !== vueCourse) { vueCourse = c; Vue.vider(); } Vue.preparer(); Vue.dessine({ px: q.px, T: q.T, dt: q.fige ? 0 : dt * q.vite, t: c.t, course: c, partie: p, etat: 'course', poses: q.poses, eruption: q.eruption, secousse: 0, rang: null, solY: SOL_Y }); },
    vueDe: (v, p, c, q) => (f => f && Vue.vueDe(v, f, f.equipe))(p.joueurs.find(f => f.no === q.nos[v.joueur])) });
  const API = { demarrer, pause() { mettrePause('Pause', null, true); if (plateforme) { gele = true; Son.geler(true); } }, reprendre: () => reprendre(true), arreter: versSalonMuet, son: regler, remplacer({ joueur, robot }) { if (plateforme && joueurs[joueur]) joueurs[joueur].remplace = !!robot; } };
  addEventListener('message', e => { if (window.parent === window || e.source !== window.parent || typeof e.data?.type !== 'string' || !e.data.type.startsWith('kayou:')) return; const n = e.data.type.slice(6); if (Object.hasOwn(API, n)) API[n](e.data); });
  window.esquive = { ...API, entrees, get participants() { return participants(); }, get etat() { return { etat, joueurs, partie, course, pause, options, repartition, reglage, combler, courses, mode, vue }; }, regler(o) { if (o.vue) vue = o.vue; if (o.combler !== undefined) combler = o.combler; if (o.courses) courses = o.courses; if (o.fixe) fixe = true; if (o.mode) mode = o.mode; if (o.sans3d !== undefined) sans3d = o.sans3d; }, get qualite() { return Vue.qualite; }, avancer(s) { for (let i = 0; i < s * 60; i++) etape(1 / 60); } };
  Promise.race([Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { Vue.prevoir([]); requestAnimationFrame(t => { avant = t; tourner(t); }); if (window.parent !== window) window.parent.postMessage({ type: 'kayou:pret', jeu: 'esquive' }, '*'); });
})();
