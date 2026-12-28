/* Écrans, joueurs, boucle de jeu et branchement dans la plateforme. */
(() => {
  const toile = document.getElementById('jeu'), scene3d = document.getElementById('scene'), MAX = 8, COMBLER = [0, 2, 3, 4, 5, 6, 7, 8], TENIR = 0.8; ctx = toile.getContext('2d');
  const TOUCHES = { 'clavier:1': ['Espace', 'E', 'A'], 'clavier:2': ['Entrée', ';', '!'], 'clavier:3': ['U', 'O', 'P'], 'clavier:4': ['0', '.', '+'] };
  const entrees = window.Manettes || creerEntrees();
  const CHOIX = { circuit: ['coupe', ...CIRCUITS.map(c => c.id)], tours: [3, 5, 8], niveau: ['facile', 'normal', 'costaud'], objets: ['oui', 'non'] }, DEFAUT = { circuit: 'coupe', tours: 5, niveau: 'normal', objets: 'oui' };
  const NOMS = { coupe: 'la coupe, 4 circuits', facile: 'faciles', normal: 'normaux', costaud: 'costauds', oui: 'avec', non: 'sans' }; for (const c of CIRCUITS) NOMS[c.id] = c.nom;
  let ech = 1, ox = 0, oy = 0, qualite = 1, fixe = false, sans3d = false, enPanne = false, etat = 'salon', T = 0, avant = 0, reste = 0, mode = 'solo', combler = 4, reglages = { ...DEFAUT }, joueurs = [], robotsFixes = null, equipesRobots = {}, partie = null, course = null, piste = null;
  const EVT_TEL = new Set(['choc', 'mur', 'percute', 'oeuf', 'objet', 'elan', 'fleche', 'saut', 'terre', 'tour', 'assomme', 'glisse', 'ecrase', 'boum', 'abeilles', 'refile', 'bouclier', 'tope', 'propulse', 'coupe', 'sillage', 'chute', 'utilise', 'arrivee', 'refus', 'effraye', 'troupeau']); let recents = [], numEvt = 0, numSit = 0, numPartie = 0, cleSit = '', prochain = 0;
  let compte = 0, finT = 0, choixT = 0, pause = null, options = null, repartition = null, reglage = null, message = null, messageT = 0, banniere = null, textes = [], zones = [], souris = { x: -1, y: -1 }, tenue = 0, bloque = new Set(), plateforme = false, gele = false, ailleurs = false, arret = 0, dernierDino = {};
  const pistes = {}, laPiste = id => pistes[id] ??= new Piste(CIRCUITS.find(c => c.id === id)); const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; Vue.ouvrir(scene3d, calme);
  const prevenir = (type, d) => { if (plateforme && window.parent !== window) window.parent.postMessage({ type: `kayou:${type}`, jeu: 'speed-dino', ...d }, '*'); };

  function taille() { const d = Math.min(2, devicePixelRatio || 1) * qualite, l = innerWidth, h = innerHeight; ech = Math.min(l / 1600, h / 900) * d; const lim = Math.min(1, 1.2 / ech), q = d * lim; ech *= lim; toile.width = l * q; toile.height = h * q; ox = (l * q - 1600 * ech) / 2; oy = (h * q - 900 * ech) / 2; const k = Math.min(l / 1600, h / 900); Object.assign(scene3d.style, { left: (l - 1600 * k) / 2 + 'px', top: (h - 900 * k) / 2 + 'px', width: 1600 * k + 'px', height: 900 * k + 'px' }); Vue.taille(Math.round(1600 * k), Math.round(900 * k)); }
  addEventListener('resize', taille); taille();
  const pos = e => { const r = toile.getBoundingClientRect(), d = toile.width / r.width; return { x: ((e.clientX - r.left) * d - ox) / ech, y: ((e.clientY - r.top) * d - oy) / ech }; }, dedans = z => souris.x > z.x && souris.x < z.x + z.l && souris.y > z.y && souris.y < z.y + z.h;
  toile.addEventListener('pointermove', e => { souris = pos(e); toile.style.cursor = zones.some(dedans) ? 'pointer' : 'default'; });
  toile.addEventListener('pointerdown', e => { Son.reveiller(); window.focus(); souris = pos(e); const z = zones.filter(dedans).pop(); if (z) { Son.jouer('menu'); z.f(); } });
  addEventListener('keydown', e => { Son.reveiller(); if (plateforme || e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === 'm' || e.key === 'M') Son.basculer(); if (e.key === 'f' || e.key === 'F') pleinEcran(); });
  addEventListener('focus', () => ailleurs = false); addEventListener('blur', () => { ailleurs = true; if (etat === 'course' && !pause) mettrePause('Pause'); });
  function pleinEcran() { const non = () => dire('Pour le plein écran, clique sur le bouton ou appuie sur F11'); try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(non); } catch (e) { non(); } }
  function dire(t) { message = t; messageT = 3.5; }
  function mettrePause(titre, detail, muet) { if (etat !== 'course' || pause) return; pause = { titre: titre || 'Pause', detail, i: 0 }; toutBloquer(); Son.musique(false); if (!muet) prevenir('pause'); }
  function reprendre(muet) { gele = false; Son.geler(false); if (!pause) return; pause = null; toutBloquer(); if (muet !== true) prevenir('reprise'); }
  const toutBloquer = () => { for (const s of entrees.sources) bloque.add(s.id); tenue = 0; };

  /* ---------- Participants ---------- */
  const nomEq = e => ['rouge', 'bleue', 'jaune', 'violette'][e], MODES = { solo: 'chacun pour soi', equipes: 'en équipes' }, changerMode = () => { mode = mode === 'solo' ? 'equipes' : 'solo'; };
  const signe = j => j.signe ?? j.no, couleurDe = j => mode === 'solo' ? j.couleur || EQUIPES[SOLO + signe(j)].c : EQUIPES[j.equipe].c, foncee = j => mode === 'solo' ? mix(couleurDe(j), ENCRE, 0.48) : EQUIPES[j.equipe].f;
  const participants = () => joueurs.concat(robots()).sort((a, b) => a.no - b.no), nbEquipe = e => joueurs.filter(j => j.equipe === e).length, lookLibre = () => [0, 1, 2, 3, 4, 5, 6, 7].find(i => !joueurs.some(j => j.look === i)) || 0;
  const changerEquipe = (j, d) => { const e = (j.equipe + d + 4) % 4; if (j.robot) { robots().forEach(r => equipesRobots[r.no] = r.equipe); equipesRobots[j.no] = e; } else j.equipe = e; };
  function resume() { return mode === 'solo' ? MODES.solo : [0, 1, 2, 3].map(e => participants().filter(j => j.equipe === e).length).filter(Boolean).join(' contre '); }
  function nomSource(s) { const m = entrees.sources.filter(o => o.type === 'manette' && o.nom === s.nom); return m.length > 1 ? `${s.nom} ${m.indexOf(s) + 1}` : s.nom; }
  function rejoindre(s) {
    if (!s) return; if (joueurs.length >= MAX) { dire('La partie est complète : 8 joueurs maximum'); return; }
    let no = 0; while (joueurs.some(j => j.no === no)) no++; joueurs.push({ no, app: s.id, nomApp: nomSource(s), look: lookLibre(), dino: no % 8, equipe: equipesRobots[no] ?? (nbEquipe(0) <= nbEquipe(1) ? 0 : 1), absent: 0 }); joueurs.sort((p, q) => p.no - q.no); bloque.add(s.id); Son.jouer('rejoint'); entrees.vibrer(s.id, 0.4, 120);
  }
  const partir = j => { joueurs = joueurs.filter(k => k !== j); Son.jouer('coup'); };
  function robots() {
    const liste = robotsFixes || [], r = [], pris = joueurs.map(j => j.look), total = robotsFixes ? Math.min(MAX, joueurs.length + liste.length) : combler;
    for (let no = 0; joueurs.length + r.length < total; no++) { if (joueurs.some(j => j.no === no)) continue; const v = liste[r.length] || {}, libre = l => l >= 0 && l < 8 && !pris.includes(l), look = libre(v.tete) ? v.tete : [0, 1, 2, 3, 4, 5, 6, 7].find(libre) || 0; pris.push(look); r.push({ no, robot: true, look, dino: dernierDino[no] ?? no % 8, nom: v.nom && String(v.nom).slice(0, 12), signe: v.signe, couleur: v.couleur, equipe: robotsFixes ? ([0, 1, 2, 3].includes(v.equipe) ? v.equipe : undefined) : equipesRobots[no] }); }
    const nb = [0, 1, 2, 3].map(e => nbEquipe(e) + r.filter(j => j.equipe === e).length), eqs = [0, 1, 2, 3].filter(e => nb[e]); for (const e of [0, 1]) if (eqs.length < 2 && !eqs.includes(e)) eqs.push(e);
    for (const j of r) if (j.equipe === undefined) { j.equipe = eqs.slice().sort((a, b) => nb[a] - nb[b])[0]; nb[j.equipe]++; } return r;
  }
  const nomJ = j => j.nom || (j.robot ? `Ordi ${j.no + 1}` : 'J' + (j.no + 1)), court = j => j.nom ? j.nom.slice(0, 9) : 'J' + (j.no + 1);

  /* ---------- Une partie : une ou quatre courses, des points à chaque arrivée ---------- */
  class Partie {
    constructor(js) { this.js = js; this.liste = reglages.circuit === 'coupe' ? CIRCUITS.map(c => c.id) : [reglages.circuit]; this.no = 0; this.points = Object.fromEntries(js.map(j => [j.no, 0])); this.gain = {}; this.stats = {}; this.solo = mode === 'solo'; }
    fiche(no) { return this.js.find(j => j.no === no); }
    couleur(j) { return couleurDe(this.fiche(j.no)); }
    suivante() { this.no++; piste = laPiste(this.liste[this.no - 1]); const ordre = this.js.slice().sort((a, b) => this.no > 1 ? this.points[a.no] - this.points[b.no] || a.no - b.no : a.hasard - b.hasard); return new Course(piste, ordre.map(j => ({ no: j.no, dino: j.dino, equipe: this.solo ? j.no : j.equipe, robot: !!j.robot })), { tours: reglages.tours, objets: reglages.objets === 'oui', niveau: reglages.niveau }); } // les derniers du classement partent devant
    cloturer(C) { C.ordre.forEach((j, i) => { this.gain[j.no] = POINTS[i]; this.points[j.no] += POINTS[i]; const s = this.stats[j.no] ??= { coups: 0, chutes: 0, aides: 0, vols: 0, boosts: 0, touches: 0 }; for (const k in s) s[k] += j.stats[k]; }); return this.no >= this.liste.length; }
    /* en équipes, la moyenne par pilote : une équipe plus petite garde ses chances */
    equipes() { const m = {}; for (const j of this.js) (m[j.equipe] ??= []).push(j); return Object.entries(m).map(([e, l]) => ({ e: +e, l, pts: Math.round(l.reduce((s, j) => s + this.points[j.no], 0) / l.length * 10) / 10 })).sort((a, b) => b.pts - a.pts); }
    classement() { const l = this.js.slice().sort((a, b) => this.points[b.no] - this.points[a.no] || a.no - b.no); if (this.solo) return l.map(j => ({ j, rang: 1 + l.filter(k => this.points[k.no] > this.points[j.no]).length, pts: this.points[j.no] })); const E = this.equipes(); return E.flatMap(q => l.filter(j => j.equipe === q.e).map(j => ({ j, rang: 1 + E.filter(k => k.pts > q.pts).length, pts: this.points[j.no] }))); }
  }

  /* ---------- Du salon au choix du dino, puis à la course ---------- */
  let grille = [];
  function lancer() {
    if (!joueurs.length) { dire('Il faut au moins un joueur : appuie sur le bouton du bas ou Espace'); return; }
    options = null; const js = participants(); const pris = joueurs.map(j => j.dino); for (const j of js) if (j.robot) { const l = [0, 1, 2, 3, 4, 5, 6, 7].filter(d => !pris.includes(d)), q = l.length ? l : [0, 1, 2, 3, 4, 5, 6, 7]; j.dino = q[Math.random() * q.length | 0]; pris.push(j.dino); dernierDino[j.no] = j.dino; }
    grille = js; for (const j of joueurs) { j.pret = false; j.bouge = 0; } etat = 'choix'; choixT = 40; toutBloquer(); Son.jouer('rejoint');
  }
  function partirEnCourse() { for (const j of grille) j.hasard = Math.random(); partie = new Partie(grille); nouvelleCourse(); }
  function nouvelleCourse() { course = partie.suivante(); film = []; arrivee = cine = null; Vue.vider(); if (!sans3d) Vue.charger(piste); Vue.recadrer(); etat = 'course'; compte = partie.no === 1 ? 5.5 : 4.2; finT = 0; reste = 0; arret = 0; textes = []; banniere = null; pause = null; for (const j of joueurs) { j.garde = {}; j.pousse = null; } toutBloquer(); }
  function versSalon() { if (plateforme) prevenir('quitte'); plateforme = false; robotsFixes = null; for (const j of joueurs) j.remplace = false; etat = 'salon'; partie = course = null; cine = null; pause = options = repartition = null; Vue.vider(); toutBloquer(); }

  /* ---------- Menus parcourus à la manette, au clavier ou à la souris ---------- */
  const tourne = (k, d) => { const l = CHOIX[k]; reglages[k] = l[(l.indexOf(reglages[k]) + (d || 1) + l.length) % l.length]; };
  const menuPause = () => [['Reprendre', reprendre], [Son.muet ? 'Remettre le son' : 'Couper le son', () => Son.basculer()], ['Plein écran', pleinEcran], ['Quitter la partie (maintenir)', versSalon, true]];
  const paires = () => entrees.separable ? [...navigator.getGamepads()].filter(p => p && p.connected && entrees.separable(p)).slice(0, 3).map((p, i, l) => { const deux = entrees.separee(p); return [`${/joy-?con/i.test(p.id) ? 'Joy-Con' : 'Manette'}${l.length > 1 ? ' ' + (p.index + 1) : ''} : ${deux ? 'L et R séparés, 2 joueurs' : 'entière, 1 joueur'}`, () => { entrees.separer(p, !deux); toutBloquer(); }, false, true]; }) : [];
  const menuOptions = () => [[`Mode : ${MODES[mode]}`, changerMode, false, true], ...(mode === 'solo' ? [] : [[`Équipes : ${resume()}`, () => { repartition = { i: 0 }; toutBloquer(); }]]), [`Course : ${NOMS[reglages.circuit]}`, d => tourne('circuit', d), false, true], [`Tours : ${reglages.tours}`, d => tourne('tours', d), false, true], [`Objets : ${NOMS[reglages.objets]}`, d => tourne('objets', d), false, true], [`Ordis : ${combler ? `compléter à ${combler}` : 'aucun'}`, d => combler = COMBLER[(COMBLER.indexOf(combler) + d + COMBLER.length) % COMBLER.length], false, true], [`Ordis ${NOMS[reglages.niveau]}`, d => tourne('niveau', d), false, true], [Son.muet ? 'Son : coupé' : 'Son : activé', () => Son.basculer(), false, true], ...paires(), ['Régler une manette', () => { options = null; reglage = entrees.creerReglage(); }], ['Fermer', () => { options = null; toutBloquer(); }]];
  const menuEquipes = () => [...participants().map(j => [`${nomJ(j)} : équipe ${nomEq(j.equipe)}`, d => changerEquipe(j, d), false, true, EQUIPES[j.equipe].c]), ['Retour', () => { repartition = null; toutBloquer(); }]];
  function parcourir(m, liste, srcs, dt) {
    for (const s of srcs) { if (!s.action) bloque.delete(s.id); if (s.appui.bas || s.appui.haut) { m.i = (m.i + (s.appui.bas ? 1 : liste.length - 1)) % liste.length; tenue = 0; Son.jouer('menu'); } }
    m.i = Math.min(m.i, liste.length - 1); const [, f, tenir, reglable] = liste[m.i], prets = srcs.filter(s => s.action && !bloque.has(s.id));
    if (tenir) { if (prets.length) { tenue += dt; if (tenue > TENIR) { tenue = 0; f(); toutBloquer(); } } else tenue = 0; } else if (prets.length) { prets.forEach(s => bloque.add(s.id)); Son.jouer('menu'); f(1); } else if (reglable) for (const s of srcs) if (s.appui.gauche || s.appui.droite) { Son.jouer('menu'); f(s.appui.droite ? 1 : -1); break; }
  }
  function maintien(srcs, dt, f) { for (const s of srcs) if (!s.action) bloque.delete(s.id); if (srcs.some(s => s.action && !bloque.has(s.id))) { tenue += dt; if (tenue > TENIR) { tenue = 0; toutBloquer(); f(); } } else tenue = 0; }

  /* ---------- Une image ---------- */
  function tourner(ms) { requestAnimationFrame(tourner); const brut = (ms - avant) / 1000 || 0, dt = Math.min(0.1, Math.max(0, brut)); avant = ms; if (!fixe) Vue.mesure(brut * 1000); try { etape(dt); peindre(dt); enPanne = false; } catch (e) { if (!enPanne) console.error(e); enPanne = (+enPanne || 0) + 1; if (enPanne === 90) parent.postMessage({ type: 'kayou:erreur' }, '*'); } }
  function etape(dt) { etape_(dt); diffuser(dt); }
  function etape_(dt) {
    T += dt; messageT -= dt; if (gele) return; const srcs = entrees.lire(), par = id => srcs.find(s => s.id === id); if (srcs.some(s => s.action)) Son.reveiller();
    if (reglage) { reglage.avancer(); const e = reglage.etat(), pad = e.choisi !== null && [...navigator.getGamepads()].find(p => p && p.index === e.choisi), tient = !!pad && pad.buttons.some(b => b.pressed); tenue = e.refus === 'perdue' || (e.facultatif && e.refus === 'pris' && tient) ? tenue + dt : 0; if (e.refus === 'perdue' && tenue > 3) { reglage = null; toutBloquer(); dire('Réglage annulé : manette débranchée'); return; } if (e.facultatif && tenue > 1) { tenue = 0; reglage.passer(); } if (reglage.etat().fini || srcs.some(s => s.id === 'clavier:1' && s.appui.pause)) { if (reglage.etat().fini) dire('Manette réglée et mémorisée'); reglage = null; toutBloquer(); } return; }
    entrees.fusion = etat === 'salon';
    if (etat === 'salon') {
      Son.musique(true, 0.15);
      if (options) { if (srcs.some(s => s.appui.pause)) { if (repartition) repartition = null; else options = null; toutBloquer(); } else if (repartition) parcourir(repartition, menuEquipes(), srcs, dt); else parcourir(options, menuOptions(), srcs, dt); return; }
      for (const s of srcs) { const j = joueurs.find(j => j.app === s.id); if (s.appui.pause) { options = { i: 0 }; toutBloquer(); return; } if (!j) { if (s.appui.action) rejoindre(s); continue; } j.nomApp = nomSource(s); if (s.appui.gauche || s.appui.droite) { const d = s.appui.droite ? 1 : 7; do j.look = (j.look + d) % 8; while (joueurs.some(k => k !== j && k.look === j.look)); Son.jouer('menu'); } if (s.appui.haut || s.appui.bas) { if (mode === 'solo') dire('Chacun pour soi : change de mode pour faire des équipes'); else changerEquipe(j, s.appui.bas ? 1 : -1); Son.jouer('menu'); } if (s.appui.second) partir(j); }
      for (const j of joueurs.slice()) { j.absent = par(j.app) ? 0 : j.absent + dt; if (!j.absent) j.perdu = j.laisse = false; if (j.absent > 15) partir(j); }
      maintien(srcs.filter(s => joueurs.some(j => j.app === s.id)), dt, lancer); return;
    }
    if (etat === 'choix') { choisir(srcs, par, dt); return; }
    /* manette perdue : on n'attribue jamais sa place à une autre sans un appui */
    if (!plateforme) for (const j of joueurs) if (!j.perdu && !par(j.app)) { j.perdu = true; if (etat === 'course') { pause = null; mettrePause(`Manette de ${nomJ(j)} déconnectée`, 'perdu'); } }
    const perdus = joueurs.filter(j => j.perdu); if (perdus.length) for (const s of srcs) if (s.appui.action && (pause || etat !== 'course' || s.type === 'manette') && !joueurs.some(j => !j.perdu && j.app === s.id) && perdus.length) { let k = perdus.findIndex(j => j.app === s.id); if (k < 0) k = Math.max(0, perdus.findIndex(j => !par(j.app))); const j = perdus.splice(k, 1)[0]; j.app = s.id; j.perdu = j.laisse = false; bloque.add(s.id); Son.jouer('rejoint'); dire(`${nomJ(j)} est de retour`); if (pause) { pause.titre = perdus.length ? `Manette de ${nomJ(perdus[0])} déconnectée` : 'Pause'; pause.detail = perdus.length ? 'perdu' : null; } }
    let actifs = srcs.filter(s => joueurs.some(j => !j.perdu && j.app === s.id)); if (!actifs.length) actifs = srcs;
    if (etat === 'course') {
      if (plateforme && pause && (pause.t = (pause.t || 0) + dt) < 1) return; // sans réponse de la plateforme, le jeu montre son propre menu
      if (actifs.some(s => s.appui.pause) || srcs.some(s => s.id === 'clavier:1' && s.appui.pause && !actifs.includes(s))) { if (pause) reprendre(); else mettrePause('Pause'); }
      if (pause) { Son.musique(false); parcourir(pause, menuPause(), actifs, dt); return; } effets(dt);
      const cmds = {}; for (const j of joueurs) { const s = !j.perdu && !j.remplace && par(j.app); if (!s) continue; const g = j.garde ||= {}; g.action ||= s.appui.action; g.second ||= s.appui.second; cmds[j.no] = { x: s.x, z: s.y, tiers: s.tiers, action: g.action, second: g.second }; if (j.tel) cmds[j.no].volant = performance.now() - j.volantT < 900 ? j.volant : 0; if (compte > 0) { const m = j.tel ? s.action || s.tiers : Math.hypot(s.x, s.y) > 0.5; if (!m) j.pousse = null; else j.pousse ??= compte; } }
      if (cine) { projeter(dt, actifs); return; }
      if (compte > 0) { const n = Math.ceil(compte); compte -= dt; for (const j of joueurs) j.garde = {}; if (compte <= 0) { Son.jouer('go'); banniere = { t: 0, d: 0.9, txt: 'FONCEZ !' }; for (const j of course.js) { const f = partie.fiche(j.no), bon = f.robot ? Math.random() < 0.25 : f.pousse != null && f.pousse < 0.6; if (bon) { j.boost = 0.9; j.vx = Math.sin(j.a) * 8; j.vz = Math.cos(j.a) * 8; if (!f.robot) flotte('Départ canon !', j, '#ffc93c', 34); } } } else if (Math.ceil(compte) !== n && compte <= 3) Son.jouer('bip'); return; }
      const der = course.premier && course.premier.tour >= course.tours - 1; Son.musique(true, der ? 0.105 : 0.122); if (arret > 0) { arret -= dt; return; } reste += dt;
      while (reste >= 1 / 60 && etat === 'course') { reste -= 1 / 60; if (course.finie) { finT += 1 / 60; if (finT > 1.1) finCourse(); continue; } course.maj(1 / 60, cmds); filmer(); for (const j of joueurs) { j.garde = {}; const c = cmds[j.no]; if (c) c.action = c.second = false; } evenements(); }
      return;
    }
    Son.musique(etat === 'fin', 0.13); finT += dt; effets(dt); if (finT > 1) { if (etat === 'entre') maintien(actifs, dt, nouvelleCourse); else if (!plateforme) maintien(actifs, dt, versSalon); } if (etat === 'entre' && finT > 9 && !ailleurs) nouvelleCourse();
  }
  /* Tous choisissent en même temps, chacun avec sa manette */
  function choisir(srcs, par, dt) {
    Son.musique(true, 0.14); choixT -= dt; if (!plateforme && srcs.some(s => s.appui.pause)) { etat = 'salon'; toutBloquer(); return; }
    for (const j of joueurs) { j.bouge = Math.max(0, (j.bouge || 0) - dt); const s = par(j.app); if (!s || j.remplace) continue; if (!s.action) bloque.delete(s.id); if (!j.pret && (s.appui.gauche || s.appui.droite)) { j.dino = (j.dino + (s.appui.droite ? 1 : 7)) % 8; j.bouge = 0.18; Son.jouer('menu'); } if (s.appui.action && !bloque.has(s.id)) { if (!j.pret) { j.pret = true; Son.jouer('pret'); entrees.vibrer(j.app, 0.4, 100); } } if (s.appui.second) j.pret = false; }
    const reste_ = joueurs.filter(j => !j.pret && !j.remplace && (par(j.app) || !plateforme)); if (joueurs.some(j => j.pret) && choixT > 15) choixT = Math.min(choixT, 25); if (!reste_.length) choixT = Math.min(choixT, 0.7); if (choixT <= 0) partirEnCourse();
  }
  /* L'arrivée du vainqueur, revue de près et au ralenti */
  let film = [], arrivee = null, cine = null;
  function filmer() { if (Math.round(course.t * 60) % 2) return; if (arrivee?.film) return; film.push(Releve.prendre(course)); if (film.length > 90) film.shift(); if (!arrivee) { const v = course.js.find(j => j.fini); if (v) arrivee = { t: v.tempsFin, no: v.no }; } else if (course.t > arrivee.t + 0.9) { arrivee.film = film.filter(f => f.t > arrivee.t - 1.5); film = []; } }
  function finCourse() { const f = arrivee && (arrivee.film || film.filter(q => q.t > arrivee.t - 1.5)); if (!f || f.length < 15) return clore(); toutBloquer(); const ligne = piste.pos(0); Vue.recadrer(ligne.x, ligne.z, 11); cine = { film: f, h: f[0].t, v: arrivee.no, t: arrivee.t, vu: 0, m: new Releve.Miroir(piste, course.js.map(j => ({ no: j.no, dino: j.dino })), course.tours, course.objets) }; }
  function projeter(dt, srcs) { const d = cine.h - cine.t, passe = srcs.some(s => { if (!s.action) bloque.delete(s.id); return s.action && !bloque.has(s.id); }); cine.dt = dt * (d < -0.45 ? 0.8 : d < 0.3 ? 0.2 : 0.6); cine.h += cine.dt; cine.vu += dt; cine.m.poser(...Releve.aHeure(cine.film, cine.h)); if (cine.h >= cine.film[cine.film.length - 1].t || passe && cine.vu > 0.4) clore(); }
  function clore() { cine = null;
    const fini = partie.cloturer(course); finT = 0; reste = 0; toutBloquer(); etat = fini ? 'fin' : 'entre'; Son.jouer('victoire'); if (!fini) return;
    const E = partie.equipes(); prevenir('fin', { classement: partie.classement().map(({ j, rang, pts }) => ({ rang, joueur: j.robot ? null : j.no, nom: nomJ(j), score: partie.solo ? pts : E.find(e => e.e === j.equipe).pts, robot: !!j.robot, ...(partie.solo ? {} : { equipe: j.equipe }) })) });
  }

  /* ---------- Effets ---------- */
  const flotte = (t, o, c, g = 30) => { textes.push({ t, x: o.x, z: o.z, c, g, a: 0 }); };
  function effets(dt) { for (const t of textes) t.a += dt; textes = textes.filter(t => t.a < 1.25); if (banniere && (banniere.t += dt) > banniere.d) banniere = null; }
  const TERRE_ = ['#f3d9a8', '#c98d50', '#8a5a34'];
  function evenements() {
    const fx = Vue.fx || { eclate() {}, etoile() {}, onde() {}, boum() {}, eclairCiel() {} }, humain = no => { const f = no !== undefined && partie.fiche(no); return f && !f.robot && !f.remplace ? f : null; }, nom = no => court(partie.fiche(no)), vib = (no, f, ms) => { const h = humain(no); if (h) entrees.vibrer(h.app, f, ms); };
    for (const e of course.evts) {
      if (EVT_TEL.has(e.nom)) recents.push([++numEvt, e.nom, Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10, e.no ?? -1, e.par ?? e.autre ?? -1, e.vol || e.objet || (e.fort ? 1 : 0) || Math.round(e.r || e.v || e.rang || 0), course.t]);
      const { nom: n, x, z, no } = e, moi = humain(no), j = no !== undefined && course.js.find(q => q.no === no), dit = (t, c, g) => flotte(t, j || e, c, g);
      if (n === 'utilise') { Son.jouer(e.objet); j.gesteT = course.t + 0.35; } else if (n === 'refus') { if (moi) { Son.jouer('refus'); if (e.mot) dit(e.mot, OS, 22); } } else if (n === 'coup' || n === 'choc' || n === 'mur' || n === 'oeuf' || n === 'objet') { if (moi || e.v > 9 || humain(e.autre)) Son.jouer(n, e); } else if (n === 'elan' || n === 'fleche' || n === 'saut' || n === 'terre' || n === 'tour') { if (moi) Son.jouer(n, e); } else Son.jouer(n, e);
      if (n === 'choc') { fx.eclate(x, 1, z, ['#fff3d6', '#ffc93c'], 7, 4, 0.16, 0.35); vib(no, 0.35, 80); vib(e.autre, 0.35, 80); }
      if (n === 'mur') { fx.eclate(x, 0.6, z, TERRE_, 7, 4, 0.2, 0.4); vib(no, 0.5, 100); }
      if (n === 'percute') { fx.etoile(x, 2.6, z, '#ffc93c', 2.2); fx.onde(x, z, 3.2, '#fff3d6'); fx.secousse = Math.max(fx.secousse || 0, 0.16); if (moi || humain(e.par)) arret = 0.045; dit(e.vol ? `${nom(e.par)} chipe !` : pioche(['BONK !', 'PAF !', 'BING !']), e.vol ? '#ffc93c' : OS, e.vol ? 32 : 36); vib(no, 0.9, 200); vib(e.par, 0.4, 90); }
      if (n === 'oeuf') fx.eclate(x, 0.8, z, ['#fff3d6', '#f0382b', '#3f7bff', '#ffc91f'], 12, 4.5, 0.17, 0.5);
      if (n === 'elan') { if (e.fort) fx.onde(x, z, 2.6, '#ff3fa8', 0.35); vib(no, e.fort ? 0.5 : 0.3, e.fort ? 140 : 90); } if (n === 'fleche') vib(no, 0.35, 100); if (n === 'terre') vib(no, 0.3, 60);
      if (n === 'assomme') { fx.etoile(x, 2.4, z, '#ffffff', 2); dit('Aïe !', '#ff9f86', 32); vib(no, 0.9, 260); }
      if (n === 'glisse') { fx.eclate(x, 0.5, z, ['#8a5630', '#7a4a26'], 14, 4, 0.22, 0.5); dit('BEURK !', '#d9a86a', 36); vib(no, 0.8, 260); }
      if (n === 'ecrase') { fx.onde(x, z, 4, '#a05aff'); dit('SCROUNCH !', '#e6ccff', 38); fx.secousse = 0.25; vib(no, 1, 350); }
      if (n === 'boum') { fx.boum(x, z, e.r); }
      if (n === 'abeilles') { dit('Bzzz ! Refile-la !', '#ffc93c', 28); vib(no, 0.6, 300); } if (n === 'refile') { dit('Refilé !', '#ffc93c', 32); vib(no, 0.6, 200); }
      if (n === 'bouclier') { fx.onde(x, z, 3, '#7ff0dc'); dit('Protégé !', '#9fe8dc', 28); }
      if (n === 'tope') { fx.etoile(x, 2.6, z, '#a4cc4e', 1.7); dit('Tope là !', '#cde8a6', 32); vib(no, 0.3, 80); vib(e.autre, 0.3, 80); } if (n === 'propulse') { fx.onde(x, z, 3, '#a4cc4e'); dit('Hop, en avant !', '#cde8a6', 30); vib(no, 0.4, 120); }
      if (n === 'coupe') dit('Corde coupée !', OS, 28); if (n === 'sillage' && moi) dit('Aspiration !', '#9fe8ff', 24); if (n === 'compso') fx.eclate(x, 0.5, z, ['#5fb0d8', '#fff3d6'], 9, 4, 0.16, 0.4);
      if (n === 'chute') { const lave = piste.theme === 'volcan'; Son.jouer('plouf'); fx.onde(x, z, 3.4, lave ? '#ffd24a' : '#cdf1ff', 0.6); fx.eclate(x, 0.2, z, lave ? ['#ff7a1c', '#ffd24a'] : ['#8fd8ff', '#ffffff'], 24, 7, 0.24, 0.8); dit(e.par !== undefined && e.par !== null ? `Merci ${nom(e.par)} !` : lave ? 'AÏE ! CHAUD !' : 'PLOUF !', lave ? '#ff9f86' : '#9fe8ff', 36); vib(no, 1, 400); }
      if (n === 'utilise') { if (e.objet === 'cri') { fx.onde(x, z, 9.5, '#ffc93c', 0.5); fx.onde(x, z, 7, '#fff3d6', 0.4); fx.secousse = 0.3; dit('GROAAAR !', '#ffc93c', 46); } if (e.objet === 'geant') { fx.onde(x, z, 4, '#a05aff'); dit('ÉNORME !', '#e6ccff', 38); } if (e.objet === 'meteore' && e.autre !== undefined) flotte('Attention là-haut !', course.js.find(q => q.no === e.autre), '#ff9f86', 26); if (e.objet === 'lasso') dit('Yihaaa !', '#ffc93c', 30); if (e.objet === 'gigot') dit('Miam !', '#ffc93c', 28); }
      if (n === 'tour') { if (e.tour === course.tours && j.rang === 1) { Son.jouer('dernier'); banniere = { t: 0, d: 1.5, txt: 'DERNIER TOUR !' }; } else if (moi) dit(e.tour === course.tours ? 'Dernier tour' : `Tour ${e.tour}`, OS, 28); }
      if (n === 'troupeau') banniere ??= { t: 0, d: 1.3, txt: e.bete === 'mammouth' ? 'MAMMOUTHS !' : 'TROUPEAU !' };
      if (n === 'arrivee') { fx.eclate(x, 1.5, z, ['#f0382b', '#3f7bff', '#ffc91f', '#3be02c', '#ff3fa8'], 34, 8, 0.22, 1.2); dit(e.rang === 1 ? 'PREMIER !' : `${e.rang}e !`, '#ffc93c', 44); vib(no, 0.7, 400); }
    }
    course.evts = [];
  }
  const pioche = l => l[Math.random() * l.length | 0];

  /* ---------- Peinture : la scène 3D, puis les textes et les menus par-dessus ---------- */
  /* qui joue avec l'image du téléphone n'a pas besoin de la caméra de l'ordinateur : tout le circuit reste alors visible, comme sur un plan */
  function suivis() { if (!course) return []; const h = course.js.filter(j => { const f = partie.fiche(j.no); return !j.fini && !f.robot && !f.remplace; }); if (h.length) { const e = h.filter(j => !partie.fiche(j.no).tel); return e.length ? e : h; } return course.js.filter(j => !j.fini).slice(0, 8); }
  function peindre(dt = 0) {
    zones = []; const enScene = course && (etat === 'course' || etat === 'entre' || etat === 'fin'), fige = pause || arret > 0 || gele; scene3d.style.visibility = enScene ? 'visible' : 'hidden';
    if (enScene && !sans3d) { Vue.charger(piste); const l = suivis(), plan = l.length > 0 && l.every(j => partie.fiche(j.no).tel); if (cine) Vue.dessine({ dt: fige ? 0 : cine.dt || 0, course: cine.m, partie, etat: 'course', suivis: cine.m.js.filter(j => j.no === cine.v), serre: 8.5 }); else Vue.dessine({ dt: fige ? 0 : dt, course, partie, etat: etat === 'course' ? 'course' : 'pose', suivis: etat === 'course' && compte < 2.6 && !course.finie && !plan ? l : [], serre: l.length > 1 ? 15.5 : 17.5 }); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (enScene) ctx.clearRect(0, 0, toile.width, toile.height); else { ctx.fillStyle = '#2a1710'; ctx.fillRect(0, 0, toile.width, toile.height); } ctx.setTransform(ech, 0, 0, ech, ox, oy); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1600, 900); ctx.clip(); if (!enScene) fondMenu();
    if (etat === 'salon') salon(); else if (etat === 'choix') ecranChoix(); else if (etat === 'course' && cine) { texte('Ralenti', 1560, 60, 44, AMBRE, { bord: 12, al: 'right' }); if (cine.h > cine.t) { const v = partie.fiche(cine.v); dalle(350, 770, 900, 92, ENCRE, { bord: couleurDe(v), pied: 0, e: 6 }); texte(`${nomJ(v)} passe la ligne en premier !`, 800, 818, 46, OS, { max: 850 }); } } else if (etat === 'course') { pardessus(); bandeau(); if (compte > 0) prets(); if (pause && (!plateforme || pause.t >= 1)) ecranMenu(pause.titre, pause.detail === 'perdu' ? 'Appuie sur le bouton du bas de la manette à utiliser.\nSi tu reprends, un ordi jouera à sa place.' : null, menuPause(), pause); } else if (etat === 'entre') entre(); else fin();
    if (options && etat === 'salon') { if (repartition) ecranMenu('Qui joue avec qui ?', null, menuEquipes(), repartition); else ecranMenu('Options', null, menuOptions(), options); } if (reglage) ecranReglage(); if (!Vue.actif) texte('Ton navigateur bloque la 3D : active l’accélération graphique dans ses réglages', 800, 40, 28, OS, { corps: 1, bord: 8 }); ctx.restore();
    if (messageT > 0 && message) { ctx.font = `800 28px ${TEXTE}`; const l = Math.ceil((ctx.measureText(message).width + 70) / 40) * 40; dalle(800 - l / 2, 826, l, 58, ENCRE); texte(message, 800, 857, 28, OS, { corps: 1 }); }
  }
  /* fond des menus : rayons de soleil et empreintes, couleurs de Kayou */
  let fondCache; function fondMenu() { if (!fondCache) { fondCache = toileNeuve(1600, 900); const g = fondCache.getContext('2d'); g.fillStyle = '#e0a45c'; g.fillRect(0, 0, 1600, 900); g.fillStyle = '#d6954c'; for (let k = 0; k < 18; k += 1) { const a = k / 18 * TAU; g.beginPath(); g.moveTo(800, 420); g.lineTo(800 + Math.cos(a) * 1500, 420 + Math.sin(a) * 1500); g.lineTo(800 + Math.cos(a + 0.17) * 1500, 420 + Math.sin(a + 0.17) * 1500); g.fill(); } g.fillStyle = 'rgba(156,79,45,.28)'; for (let k = 0; k < 26; k++) { const x = hasard(k * 3) * 1600, y = hasard(k * 3 + 1) * 900, r = hasard(k) * 6; g.save(); g.translate(x, y); g.rotate(r); g.scale(1.3, 1.3); for (const a of [-0.55, 0, 0.55]) { g.beginPath(); g.ellipse(Math.sin(a) * 20, -Math.cos(a) * 20, 6, 17, a, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(0, 2, 11, 9, 0, 0, TAU); g.fill(); g.restore(); } } ctx.drawImage(fondCache, 0, 0); }
  function bouton_(q, x, y, r) { for (const [dx, dy, k] of [[0, 1, 'action'], [-1, 0, 'action'], [1, 0, 'second'], [0, -1, 'second']]) { rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.52, ENCRE); rond(ctx, x + dx * r * 0.72, y + dy * r * 0.72, r * 0.38, (dy === 1 && q === 'action') || (dx === 1 && q === 'second') ? AMBRE : '#a3907f'); } }
  function capuchon(t, x, y, h) { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; const l = Math.max(h, ctx.measureText(t).width + h * 0.55); bloc(ctx, x, y - h / 2, l, h, h * 0.24, ENCRE); bloc(ctx, x + 2.5, y - h / 2 + 2, l - 5, h - 8, h * 0.18, OS); texte(t, x + l / 2, y - 1.5, h * 0.62, ENCRE, { corps: 1 }); return l; }
  const quiJoue = () => { const c = joueurs.find(j => TOUCHES[j.app]); return { clavier: c && TOUCHES[c.app], manette: !c || joueurs.some(j => !TOUCHES[j.app]) }; }, VALIDER = () => { const q = quiJoue(); return q.clavier ? (q.manette && joueurs.length ? `le bouton du bas ou ${q.clavier[0]}` : q.clavier[0]) : 'le bouton du bas'; };
  /* une ligne de commandes : manette et clavier selon qui joue */
  function commandes(L, cx, y, max = 1500) {
    const q = quiJoue(), N = { action: 0, second: 1, tiers: 2 }, larg = (t, h) => { ctx.font = `800 ${h * 0.68}px ${TEXTE}`; return Math.max(h, ctx.measureText(t).width + h * 0.55); };
    const ligne = tr => { let x = 0; for (const [k, t] of L) { if (k === 'stick') { if (tr) { rond(ctx, x + 17, 0, 17, ENCRE); rond(ctx, x + 17, -2, 11, AMBRE); } x += 40; } else { if (q.manette) { if (k === 'tiers') { if (tr) capuchon('gâchette', x, 0, 34); x += larg('gâchette', 34) + 6; } else { if (tr) bouton_(k, x + 17, 0, 16); x += 40; } } if (q.clavier) { if (tr) capuchon(q.clavier[N[k]], x, 0, 34); x += larg(q.clavier[N[k]], 34) + 6; } } ctx.font = `800 26px ${TEXTE}`; if (tr) texte(t, x + 2, 1, 26, OS, { corps: 1, al: 'left' }); x += ctx.measureText(t).width + 28; } return x - 28; };
    const l = ligne(false), e = Math.min(1, max / l); bloc(ctx, cx - l * e / 2 - 22, y - 27, l * e + 44, 54, 14, 'rgba(42,23,16,.88)'); ctx.save(); ctx.translate(cx - l * e / 2, y); ctx.scale(e, e); ligne(true); ctx.restore();
  }
  function tetePortrait(j, x, y, r) { const c = couleurDe(j); bloc(ctx, x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6, 11, ENCRE); bloc(ctx, x - r, y - r, r * 2, r * 2, 8, c); const im = Vue.portrait(j.look, c, signe(j)); if (im) ctx.drawImage(im, x - r, y - r, r * 2, r * 2); }
  function pardessus() {
    const z = Math.min(1.25, 0.8 + (Vue.zoom - 1) * 0.5), place = (x, y, zz) => { const [a, b] = Vue.ecran(x, y, zz); return [a, b]; };
    for (const j of course.js) { if (j.chute > 0 || j.porte > 0) continue; const f = partie.fiche(j.no), [x, y] = place(j.x, 0, j.z), c = couleurDe(f), bas = y + 40 * z * Math.min(1.3, j.r / 1.4) * Vue.zoom ** 0.6;
      if (x < 0 || x > 1600 || y < 60 || y > 900) { const X = borne(x, 34, 1566), Y = borne(y, 122, 866); rond(ctx, X, Y, 20, ENCRE); rond(ctx, X, Y, 16, c); symbole(signe(f), X, Y, 8); continue; } // hors champ : une pastille au bord
      const t = f.robot ? '' : court(f); ctx.font = `800 ${21 * z}px ${TEXTE}`; const l = (t ? ctx.measureText(t).width + 38 * z : 28 * z), h = 27 * z, X = x - l / 2; bloc(ctx, X - 2.5, bas - 2.5, l + 5, h + 5, 9, ENCRE); bloc(ctx, X, bas, l, h, 7, c); symbole(signe(f), X + 14 * z, bas + h / 2, 7.5 * z); if (t) texte(t, X + 25 * z, bas + h / 2 + 1, 21 * z, '#fff', { corps: 1, al: 'left', bord: 5 });
      if (!f.robot && (j.objet || j.tirage > 0)) { const o = j.objet || Object.keys(OBJETS)[Math.floor(T * 14) % 9], r = 25 * z, Y = y - (62 * z) * Math.min(1.3, j.r / 1.4) * Vue.zoom ** 0.6; rond(ctx, x, Y + 3, r + 4, ENCRE); rond(ctx, x, Y, r + 4, ENCRE); rond(ctx, x, Y, r, j.objet ? OS : AMBRE); const im = Vue.image(o); if (im) ctx.drawImage(im, x - r * 0.95, Y - r * 0.95, r * 1.9, r * 1.9); }
      if (!f.robot && j.derape && j.charge > 0.2) { const k = Math.min(1, j.charge / 1.6), Y = bas + h + 9; bloc(ctx, x - 26, Y, 52, 9, 4, ENCRE); bloc(ctx, x - 24, Y + 2, 48 * k, 5, 2, j.charge > 1.6 ? '#ff3fa8' : j.charge > 0.75 ? AMBRE : OS); }
      if (!f.robot && j.envers > 0.9) texte('Demi-tour !', x, y - 100 * z, 34, '#ff9f86', { bord: 10 });
      if (j.sonne > 0.15 && j.tourne) for (let k = 0; k < 3; k++) { const a = T * 7 + k * 2.1; ctx.save(); ctx.translate(x + Math.cos(a) * 26 * z, y - 34 * z + Math.sin(a) * 10 * z); symbole(3, 0, 0, 8 * z, AMBRE); ctx.restore(); } }
    const poses = []; for (const t of textes) { const [x, y] = place(t.x, 2.5, t.z); const X = borne(x, 120, 1480), l = t.t.length * t.g * 0.3 + 12; let Y = Math.max(120, y - 48 - t.a * 46); for (let i = 0; i < 8; i++) { const q = poses.find(q => Math.abs(q[0] - X) < q[2] + l && Math.abs(q[1] - Y) < 34); if (!q) break; Y = q[1] - 35; } poses.push([X, Y, l]); ctx.globalAlpha = borne((1.25 - t.a) * 3, 0, 1); ctx.save(); ctx.translate(X, Y); const k = (1 + Math.max(0, 0.14 - t.a) * 3.4) * Math.min(1.1, z + 0.1); ctx.scale(k, k); ctx.rotate(-0.03); texte(t.t, 0, 0, t.g, t.c, { bord: 9 }); ctx.restore(); ctx.globalAlpha = 1; }
    if (banniere && !pause) { const k = borne(banniere.t * 7, 0, 1) * borne((banniere.d - banniere.t) * 6, 0, 1); ctx.save(); ctx.translate(800, 250); ctx.rotate(-0.03); ctx.scale(k, k); texte(banniere.txt, 0, 0, 104, AMBRE, { bord: 22, pierre: 1 }); ctx.restore(); }
    if (course.finT !== null && !course.finie && suivis().some(j => !partie.fiche(j.no).robot)) texte(`Arrivée dans ${Math.max(0, Math.ceil(course.finT))}`, 800, 116, 36, OS, { bord: 11 });
    if (partie.no === 1 && compte <= 0 && course.t < 16) commandes(ACTIONS, 800, 866);
  }
  const borne = (v, a, b) => v < a ? a : v > b ? b : v, ACTIONS = [['stick', 'Courir'], ['action', 'Objet'], ['second', 'Coup d’épaule'], ['tiers', 'Garder en virage : déraper']], place_ = r => r === 1 ? '1er' : `${r}e`;
  function bandeau() {
    const js = partie.js.slice().sort((a, b) => partie.solo ? a.no - b.no : a.equipe - b.equipe || a.no - b.no), n = js.length, l = Math.min(230, (1580 - (n - 1) * 6) / n); let x = 800 - (n * l + (n - 1) * 6) / 2;
    for (const f of js) { const j = course.js.find(q => q.no === f.no), c = couleurDe(f), moi = !f.robot; dalle(x, 8, l, 66, ENCRE, { bord: c, e: 4, pied: 0 }); tetePortrait(f, x + 36, 41, 25); texte(place_(j.rang), x + 70, 32, 31, j.rang === 1 ? AMBRE : OS, { al: 'left' }); symbole(signe(f), x + 77, 58, 6.5); texte(j.fini ? 'Arrivé' : `Tour ${borne(j.tour + 1, 1, course.tours)}/${course.tours}`, x + 89, 59, 17, BRUME, { corps: 1, al: 'left', max: l - 95 - ((j.objet || j.tirage > 0) && l > 175 ? 56 : 0) }); if ((j.objet || j.tirage > 0) && l > 175) { const im = Vue.image(j.objet || Object.keys(OBJETS)[Math.floor(T * 14) % 9]); rond(ctx, x + l - 34, 41, 25, moi ? OS : 'rgba(255,243,214,.45)'); if (im) ctx.drawImage(im, x + l - 57, 18, 46, 46); } x += l + 6; }
  }
  function prets() {
    const n = Math.ceil(compte), D = piste.def; ctx.save(); ctx.translate(800, 190); ctx.rotate(-0.02); texte(D.nom, 0, 0, 86, '', { bord: 24, pierre: 1 }); ctx.restore(); texte(`${partie.liste.length > 1 ? `Course ${partie.no} sur ${partie.liste.length}, ` : ''}${course.tours} tours. ${D.info}.`, 800, 262, 30, OS, { corps: 1, bord: 9 });
    if (n <= 3) { const k = 1 + (compte % 1) * 0.4; ctx.save(); ctx.translate(800, 470); ctx.scale(k, k); texte(String(n), 0, 0, 210, AMBRE, { bord: 34, pierre: 1 }); ctx.restore(); if (compte < 1.2) texte('Pousse le stick au dernier moment !', 800, 620, 28, OS, { corps: 1, bord: 8 }); }
    if (partie.no === 1) commandes(ACTIONS, 800, 866); if (Son.endormi) texte('Clique une fois dans le jeu pour entendre le son', 800, 800, 26, AMBRE, { corps: 1, bord: 8 });
  }
  /* ---------- Choix du dino ---------- */
  const NOTES = [['vitesse', 'Vitesse'], ['accel', 'Accélération'], ['mania', 'Maniabilité'], ['poids', 'Force']];
  function ecranChoix() {
    ctx.save(); ctx.translate(800, 52); ctx.rotate(-0.015); texte('Choisis ton dino', 0, 0, 72, '', { bord: 22, pierre: 1 }); ctx.restore(); const n = grille.length, rang = n > 4 ? 2 : 1, col = Math.ceil(n / rang), l = Math.min(400, 1560 / col - 14), h = rang === 2 ? 364 : 660, y0 = rang === 2 ? 100 : 124;
    grille.forEach((j, i) => {
      const r = Math.floor(i / col), k = i % col, dansR = Math.min(col, n - r * col), x = 800 - (dansR * (l + 14) - 14) / 2 + k * (l + 14), y = y0 + r * (h + 14), D = DINOS[j.dino], c = couleurDe(j), pret = j.pret || j.robot; dalle(x, y, l, h, OS, { haut: c, bord: j.pret ? '#5f8f2f' : ENCRE, e: j.pret ? 7 : 4 });
      ctx.save(); ctx.beginPath(); ctx.roundRect(x + 6, y + 18, l - 12, h - 24, 10); ctx.clip(); const ih = rang === 2 ? 184 : 330, iw = ih * 440 / 380, b = j.bouge || 0; ctx.globalAlpha = 0.22; rond(ctx, x + l / 2, y + 26 + ih * 0.55, ih * 0.46, c); ctx.globalAlpha = 1; const im = Vue.portraitMonture(j.dino, j.look, c, signe(j)); if (im) { const s = 1 + b * 0.7; ctx.drawImage(im, x + l / 2 - iw * s / 2, y + 22 + (1 - s) * ih / 2 - Math.abs(Math.sin(T * 3 + i)) * 4, iw * s, ih * s); } ctx.restore();
      symbole(signe(j), x + 26, y + 40, 11, c); texte(nomJ(j), x + 44, y + 41, 25, foncee(j), { corps: 1, al: 'left', max: l * 0.5 }); const yn = y + ih + 34; if (!j.robot && !j.pret) { texte('◄', x + 24, yn, 34, TERRE, { corps: 1 }); texte('►', x + l - 24, yn, 34, TERRE, { corps: 1 }); zones.push({ x, y, l: l / 2, h: h - 60, f: () => { j.dino = (j.dino + 7) % 8; j.bouge = 0.18; } }, { x: x + l / 2, y, l: l / 2, h: h - 60, f: () => { j.dino = (j.dino + 1) % 8; j.bouge = 0.18; } }, { x, y: y + h - 60, l, h: 60, f: () => { j.pret = true; } }); }
      texte(D.nom, x + l / 2, yn, rang === 2 ? 36 : 46, ENCRE, { max: l - 84 }); const ys = yn + (rang === 2 ? 30 : 74), ps = rang === 2 ? 20 : 38; if (rang === 1) texte(D.mot, x + l / 2, yn + 38, 24, ETEINT, { corps: 1, max: l - 40 });
      NOTES.forEach(([q, t], a) => { const Y = ys + a * ps, X = x + l * 0.47, L = l * 0.49, u = L / 6; texte(t, X - 10, Y, rang === 2 ? 17 : 23, ENCRE, { corps: 1, al: 'right', max: l * 0.42 }); for (let m = 0; m < 6; m++) bloc(ctx, X + m * u, Y - ps * 0.32, u - 4, ps * 0.6, 4, m < D[q] ? c : 'rgba(42,23,16,.16)'); });
      const yb = y + h - (rang === 2 ? 22 : 40); if (j.robot) texte('Ordi', x + l / 2, yb, 22, ETEINT, { corps: 1 }); else if (j.pret) { texte('PRÊT !', x + l / 2, yb, rang === 2 ? 30 : 44, '#5f8f2f'); } else texte(j.remplace ? 'Un ordi joue pour toi' : `Valide avec ${TOUCHES[j.app] ? TOUCHES[j.app][0] : 'le bouton du bas'}`, x + l / 2, yb, 19, TERRE, { corps: 1, max: l - 30 }); void pret;
    });
    if (rang === 1) texte(choixT < 26 ? `Départ dans ${Math.max(1, Math.ceil(choixT))}` : 'Gauche et droite pour changer de dino', 800, 838, 32, OS, { corps: 1, bord: 9 }); else texte(choixT < 26 ? `Départ dans ${Math.max(1, Math.ceil(choixT))}` : '', 1430, 54, 28, OS, { corps: 1, bord: 9 });
  }
  function voile(a = 0.6) { ctx.fillStyle = `rgba(42,23,16,${a})`; ctx.fillRect(-20, -20, 1640, 940); }
  function bouton(t, x, y, l, h, f, choisi, jauge, pastille) { const s = choisi || dedans({ x, y, l, h }); dalle(x, y, l, h, s ? TERRE : OS); if (jauge) { ctx.save(); ctx.globalAlpha = 0.6; bloc(ctx, x + 4, y + 4, (l - 8) * Math.min(1, tenue / TENIR), h - 8, 8, AMBRE); ctx.restore(); } texte(t, x + l / 2, y + h / 2 + 2, Math.min(32, h * 0.46), s ? '#fff' : ENCRE, { corps: h < 66, max: l - 34 }); if (pastille) { rond(ctx, x + 40, y + h / 2, 15, ENCRE); rond(ctx, x + 40, y + h / 2, 11.5, pastille); } zones.push({ x, y, l, h, f }); }
  function ecranMenu(titre, detail, liste, m) {
    const pas = Math.min(74, 610 / liste.length); voile(); zones = []; const n = liste.length, d = detail ? detail.split('\n') : [], h = 180 + d.length * 36 + n * pas, l = detail ? 860 : 760, y = 450 - h / 2, y0 = y + 122 + d.length * 36; dalle(800 - l / 2, y, l, h, OS); texte(titre, 800, y + 66, 58, ENCRE, { max: l - 90 });
    d.forEach((t, i) => texte(t, 800, y + 122 + i * 36, 26, ETEINT, { corps: 1, max: l - 80 })); liste.forEach(([t, f, tenir, , pastille], i) => bouton(t, 490, y0 + i * pas, 620, pas - 11, () => { m.i = i; f(1); }, m.i === i, tenir && m.i === i, pastille)); texte(`Choisis avec les directions, valide avec ${VALIDER()}`, 800, y0 + n * pas + 22, 23, ETEINT, { corps: 1, max: l - 80 });
  }
  function ecranReglage() {
    voile(); zones = []; const e = reglage.etat(), q = { gauche: 'Pousse le stick à gauche', droite: 'Pousse le stick à droite', haut: 'Pousse le stick en haut', bas: 'Pousse le stick en bas', action: 'Appuie sur le bouton pour les objets', second: 'Appuie sur le bouton pour le coup d’épaule', tiers: 'Appuie sur le bouton pour déraper', pause: 'Appuie sur le bouton pour la pause' };
    dalle(300, 270, 1000, 320, ENCRE); texte('Régler une manette', 800, 340, 56, '', { pierre: 1, bord: 12 }); texte(e.choisi === null ? 'Appuie sur un bouton de la manette à régler' : q[e.etape] || '', 800, 430, 36, OS, { corps: 1, max: 940 }); const refus = { pris: e.facultatif ? 'Ce bouton sert déjà. Garde-le une seconde pour passer cette étape' : 'Ce bouton sert déjà, choisis-en un autre', paire: 'Une paire de Joy-Con se règle toute seule : choisis une autre manette', perdue: 'Manette débranchée : rebranche-la', croix: 'Utilise plutôt le stick' }[e.refus]; texte(refus || (e.choisi === null ? 'Relâche tout avant de commencer' : `Étape ${e.numero + 1} sur ${e.total}`), 800, 490, 26, refus ? '#FF9F86' : BRUME, { corps: 1, max: 940 }); if (e.facultatif) bouton('Passer cette étape', 640, 700, 320, 62, () => reglage.passer()); bouton('Annuler (Échap)', 640, 620, 320, 62, () => { reglage = null; toutBloquer(); });
  }
  function salon() {
    ctx.save(); ctx.translate(800, 96); ctx.rotate(-0.025); texte('Speed Dino', 0, 0, 138, '', { bord: 36, pierre: 1 }); ctx.restore(); texte('Une course de dinos vue du ciel. Bouscule, chipe, lance des trucs, et passe la ligne en premier.', 800, 196, 28, OS, { corps: 1, max: 1440, bord: 8 }); const tous = participants();
    for (let i = 0; i < 8; i++) {
      const cx = 100 + i * 200, x = cx - 94, y = 236, l = 188, h = 330, j = tous.find(j => j.no === i); if (!j) { ctx.globalAlpha = 0.86; dalle(x, y, l, h, ENCRE); ctx.globalAlpha = 1; bouton_('action', cx - 60, y + 130, 18); texte('ou', cx - 24, y + 131, 19, BRUME, { corps: 1 }); capuchon('Espace', cx - 8, y + 131, 30); texte('Appuie', cx, y + 190, 32, OS); texte('pour entrer', cx, y + 222, 21, BRUME, { corps: 1 }); continue; }
      const c = couleurDe(j); dalle(x, y, l, h, OS, { haut: c }); if (mode === 'equipes') zones.push({ x, y, l, h, f: () => changerEquipe(j, 1) }); const im = Vue.portraitMonture(j.dino, j.look, c, signe(j)); if (im) ctx.drawImage(im, x + 4, y + 24, 180, 155);
      texte(j.nom || (j.robot ? `Ordi ${i + 1}` : 'Joueur ' + (i + 1)), cx, y + 202, 28, ENCRE, { max: l - 24 }); texte(j.robot ? 'laisse sa place' : j.absent ? `Débranchée, ${Math.ceil(15 - j.absent)} s` : j.nomApp, cx, y + 230, 18, ETEINT, { corps: 1, max: l - 24 }); symbole(signe(j), x + 26, y + 261, 9, c); texte(mode === 'solo' ? 'Pour soi' : 'Équipe ' + nomEq(j.equipe), cx + 12, y + 262, 20, foncee(j), { corps: 1, max: l - 56 }); texte(!j.robot ? `◄ ${TETES[j.look]} ►` : TETES[j.look], cx, y + 296, 20, ENCRE, { corps: 1, max: l - 24 });
    }
    dalle(20, 596, 930, 226, ENCRE); const col = [48, 212, 430, 560, 690, 820], lig = [['', 'Manette', 'ZQSD', 'Flèches', 'IJKL', 'Pavé'], ['Objet', 'action', 'Espace', 'Entrée', 'U', '0'], ['Épaule', 'second', 'E', ';', 'O', '.'], ['Déraper', 'tiers', 'A', '!', 'P', '+'], ['Pause', '+ ou −', 'Échap', '', '', '']];
    lig.forEach((r, i) => r.forEach((t, k) => { const Y = 624 + i * 34; if (k === 1 && i === 3) capuchon('gâchette', col[1] + 2, Y, 28); else if (k === 1 && i && i < 3) { bouton_(t, col[1] + 18, Y, 12); texte(['', 'bas', 'droite'][i], col[1] + 46, Y + 1, 21, OS, { corps: 1, al: 'left' }); } else if (k > 1 && i && t) capuchon(t, col[k], Y, 28); else texte(t, col[k], Y, 21, !i || !k ? AMBRE : OS, { corps: 1, al: 'left' }); }));
    const nb = entrees.sources.filter(s => s.type === 'manette').length; texte(`◄ ► personnage${mode === 'equipes' ? '     ▲ ▼ équipe' : ''}     Épaule : quitter sa place`, 48, 798, 20, BRUME, { corps: 1, al: 'left', max: 600 }); texte(entrees.bloque ? 'Manettes bloquées ici' : nb ? `${nb} manette${nb > 1 ? 's' : ''}` : 'Clique ici pour les manettes', 928, 798, 20, AMBRE, { corps: 1, al: 'right', max: 280 });
    bouton(`Mode : ${MODES[mode]}`, 980, 596, 600, 50, () => changerMode()); bouton('Options et équipes (Pause)', 980, 656, 352, 46, () => options = { i: 0 }); bouton('Plein écran (F)', 1344, 656, 236, 46, pleinEcran); texte(`${mode === 'equipes' ? resume() + ', ' : ''}${NOMS[reglages.circuit]}, ${reglages.tours} tours, ordis ${NOMS[reglages.niveau]}`, 1280, 722, 21, OS, { corps: 1, bord: 7, max: 590 });
    bouton(joueurs.length ? `Maintiens ${VALIDER()} pour choisir ton dino` : 'Appuie sur le bouton du bas ou Espace', 980, 746, 600, 76, () => joueurs.length ? lancer() : rejoindre(entrees.trouver('clavier:1')), true, tenue > 0);
  }
  /* tableau des points, joueurs triés */
  function tableau(y, h, gains) {
    const l = partie.classement(), pas = Math.min(62, h / l.length), L = partie.solo ? 860 : 820, x = partie.solo ? 370 : 60; l.forEach(({ j, rang, pts }, i) => { const Y = y + i * pas, c = couleurDe(j), H = pas - 8; dalle(x, Y, L, H, j.robot ? NUIT : ENCRE, { bord: c, pied: 0, e: 4, r: 12 }); texte(place_(rang), x + 50, Y + H / 2 + 2, H * 0.62, rang === 1 ? AMBRE : OS); tetePortrait(j, x + 120, Y + H / 2, H * 0.36); symbole(signe(j), x + 170, Y + H / 2, H * 0.18); texte(nomJ(j), x + 194, Y + H / 2 + 1, H * 0.52, '#fff', { corps: 1, al: 'left', max: 250 }); texte(DINOS[j.dino].nom, x + 470, Y + H / 2 + 1, H * 0.4, BRUME, { corps: 1, al: 'left', max: 170 }); if (gains) texte(`+${partie.gain[j.no]}`, x + L - 160, Y + H / 2 + 1, H * 0.5, '#cde8a6', { al: 'right' }); texte(`${pts} pts`, x + L - 26, Y + H / 2 + 1, H * 0.52, OS, { al: 'right' }); });
    if (!partie.solo) partie.equipes().forEach((e, i) => { const Y = y + i * 116; dalle(920, Y, 620, 104, ENCRE, { bord: EQUIPES[e.e].c, pied: 0, e: 6 }); texte(EQUIPES[e.e].nom, 950, Y + 54, 46, OS, { al: 'left' }); texte(String(e.pts).replace('.', ','), 1512, Y + 44, 50, AMBRE, { al: 'right' }); texte('points par pilote', 1512, Y + 82, 19, BRUME, { corps: 1, al: 'right' }); });
  }
  function entre() { voile(0.5); const g = course.ordre[0], f = partie.fiche(g.no); texte(`${nomJ(f)} gagne la course !`, 800, 96, 76, '', { bord: 20, max: 1450, pierre: 1 }); tableau(180, 500, true); bouton(`Maintiens ${VALIDER()} pour la suite`, 480, 740, 640, 78, nouvelleCourse, true, tenue > 0); texte(`Prochain circuit : ${CIRCUITS.find(c => c.id === partie.liste[partie.no]).nom}`, 800, 856, 28, OS, { corps: 1, bord: 8 }); }
  function fin() {
    voile(0.5); const C = partie.classement().filter(q => q.rang === 1), E = partie.equipes(), eq = E.filter(e => e.pts === E[0].pts); texte(partie.solo ? (C.length > 1 ? `Égalité entre ${C.map(q => nomJ(q.j)).join(' et ')}` : `${nomJ(C[0].j)} gagne ${partie.liste.length > 1 ? 'la coupe' : 'la course'} !`) : eq.length > 1 ? 'Égalité !' : `Victoire des ${EQUIPES[eq[0].e].nom} !`, 800, 72, 82, '', { bord: 22, max: 1450, pierre: 1 }); tableau(140, plateforme ? 340 : 410, false);
    const S = partie.stats, y = plateforme ? 498 : 572, lig = [['coups', 'Grosse brute', 'coup# donné#'], ['vols', 'Chipeur', 'objet# volé#'], ['aides', 'Bon copain', 'coup# de main'], ['chutes', 'Plongeur', 'plongeon#'], ['touches', 'Tête à claques', 'coup# reçu#']].filter(r => partie.js.some(j => S[j.no][r[0]] > 0)).slice(0, 4);
    lig.forEach((r, i) => { const j = partie.js.slice().sort((a, b) => S[b.no][r[0]] - S[a.no][r[0]])[0], v = S[j.no][r[0]], x = 640 + (i - (lig.length - 1) / 2) * 350; dalle(x, y, 334, 118, OS, { haut: couleurDe(j) }); tetePortrait(j, x + 54, y + 66, 36); texte(r[1], x + 210, y + 38, 25, ENCRE, { max: 220 }); texte(nomJ(j), x + 210, y + 68, 23, foncee(j), { corps: 1, max: 210 }); texte(`${v} ${r[2].replace(/#/g, v > 1 ? 's' : '')}`, x + 210, y + 96, 20, ETEINT, { corps: 1, max: 210 }); });
    if (!plateforme) bouton(`Maintiens ${VALIDER()} pour rejouer`, 480, 748, 640, 80, versSalon, true, tenue > 0);
  }

  /* ---------- Les téléphones : chacun montre son dino de derrière (telephone.html) ----------
     Un message peut se perdre : chaque relevé est complet, porte le numéro de la situation en cours, et redit les derniers événements. */
  const versTel = (joueur, m) => { if (plateforme && window.parent !== window) window.parent.postMessage({ type: 'kayou:versTelephone', jeu: 'speed-dino', joueur, m }, '*'); };
  function situation(j) {
    const l = etat === 'choix' ? grille : partie ? partie.js : [], o = { k: 'situation', n: numSit, etat, moi: j.no, J: l.map(f => ({ no: f.no, d: f.dino, l: f.look, c: couleurDe(f), s: signe(f), n: nomJ(f).slice(0, 12), r: f.robot ? 1 : 0, e: f.equipe })) }; if (!partie || etat === 'choix') return { ...o, suivant: reglages.circuit === 'coupe' ? CIRCUITS[0].id : reglages.circuit }; // le téléphone prépare le circuit d'avance
    Object.assign(o, { circuit: piste.id, tours: course.tours, no: partie.no, total: partie.liste.length, objets: course.objets ? 1 : 0, equipes: partie.solo ? 0 : 1 });
    if (etat === 'entre' || etat === 'fin') { const c = partie.classement().find(q => q.j.no === j.no), a = course.js.find(q => q.no === j.no); if (etat === 'entre') o.suivant = partie.liste[partie.no]; o.res = { place: a.rang, gain: partie.gain[j.no], rang: c.rang, pts: c.pts }; } return o;
  }
  function diffuser(dt) {
    for (const j of joueurs) if (j.tel && performance.now() - j.telVu > 8000) j.tel = false; // plus de nouvelles : la manette normale reprend
    if (!plateforme || !joueurs.some(j => j.tel)) return; const cle = `${etat}|${partie ? partie.no : 0}|${numPartie}`; if (cle !== cleSit) { cleSit = cle; numSit++; recents = []; for (const j of joueurs) if (j.tel) versTel(j.no, situation(j)); }
    if ((prochain -= dt) > 0) return; prochain = etat === 'course' ? 0.049 : 0.25; if (etat === 'choix') { versTel(null, { k: 'choix', n: numSit, d: grille.map(f => f.dino), p: grille.map(f => f.pret || f.robot ? 1 : 0), r: Math.ceil(choixT) }); return; }
    if (etat !== 'course') { versTel(null, { k: 'attend', n: numSit, r: finT > 1 ? 1 : 0 }); return; } recents = recents.filter(e => course.t - e[7] < 0.4); const m = { k: 'e', n: numSit, c: Math.max(0, Math.round(compte * 100) / 100), p: pause || gele ? 1 : 0, z: cine ? 1 : 0, ...Releve.prendre(course), v: recents.map(e => e.slice(0, 7)) }; while (m.v.length && JSON.stringify(m).length > 980) m.v.shift(); versTel(null, m);
  }
  function duTelephone({ joueur, m }) {
    const j = plateforme && joueurs[joueur]; if (!j || !m || typeof m !== 'object') return; const neuf = !j.tel; j.tel = true; j.telVu = performance.now(); if (neuf) { j.volant = 0; j.volantT = 0; } if (neuf || m.pret) versTel(j.no, situation(j));
    if (Number.isFinite(m.v)) { j.volant = borne(m.v, -1, 1); j.volantT = performance.now(); } if (etat === 'choix' && !j.remplace && m.n === numSit) { if (Number.isInteger(m.dino) && m.dino >= 0 && m.dino < 8 && !j.pret && j.dino !== m.dino) { j.dino = m.dino; j.bouge = 0.18; Son.jouer('menu'); } if (m.ok !== undefined && !!m.ok !== !!j.pret) { j.pret = !!m.ok; if (m.ok) Son.jouer('pret'); } }
    if (m.suite && etat === 'entre' && finT > 1 && m.n === numSit) nouvelleCourse(); if (m.parti) j.tel = false;
  }

  /* ---------- Branchement dans la plateforme ---------- */
  const signeDe = (j, pris) => { const v = SYMBOLES.indexOf(j.symbole), n = v >= 0 && !pris.includes(v) ? v : SYMBOLES.findIndex((_, i) => !pris.includes(i)); pris.push(n); return n; }, coul = c => /^#[0-9a-f]{6}$/i.test(c) ? c : undefined;
  function demarrer({ joueurs: l = [], robots: r = 0, ordis, options: o, son, mode: m } = {}) {
    versSalonMuet(); regler(son); reglage = null; l = Array.isArray(l) ? l.filter(j => j && typeof j === 'object') : []; o = o && typeof o === 'object' ? o : {}; for (const k in CHOIX) reglages[k] = CHOIX[k].find(v => String(v) === String(o[k])) ?? DEFAUT[k]; const anciens = joueurs.slice();
    joueurs = l.slice(0, MAX).map((j, i) => ({ no: i, nom: String(j.nom || `J${i + 1}`).slice(0, 12), app: String(j.source || ''), nomApp: 'Manette', couleur: coul(j.couleur), look: Number.isInteger(j.tete) && j.tete >= 0 && j.tete < 8 ? j.tete : i, dino: anciens.find(a => a.no === i)?.dino ?? i % 8, equipe: Number.isInteger(j.equipe) && j.equipe >= 0 && j.equipe < 4 ? j.equipe : i % 2, absent: 0 }));
    mode = m === 'equipes' ? 'equipes' : 'solo'; const pris = []; joueurs.forEach((j, i) => { j.signe = signeDe(l[i], pris); }); robotsFixes = (Array.isArray(ordis) ? ordis.filter(j => j && typeof j === 'object') : Array.from({ length: Math.max(0, Math.floor(r) || 0) }, () => ({}))).slice(0, MAX - joueurs.length).map(j => ({ ...j, couleur: coul(j.couleur), signe: signeDe(j, pris) })); if (!joueurs.length) return; plateforme = true; numPartie++; lancer(); prevenir('ecran', { page: 'speed-dino-telephone.html' });
  }
  const regler = s => { const c = s && typeof s === 'object' ? s.coupe : typeof s === 'boolean' ? !s : undefined; if (c !== undefined) Son.couper(c); };
  function versSalonMuet() { reprendre(true); plateforme = false; if (etat !== 'salon') versSalon(); }
  const API = { demarrer, pause() { mettrePause('Pause', null, true); if (plateforme) { gele = true; Son.geler(true); } }, reprendre: () => reprendre(true), arreter: versSalonMuet, son: regler, duTelephone, remplacer({ joueur, robot }) { if (plateforme && joueurs[joueur]) joueurs[joueur].remplace = !!robot; } };
  addEventListener('message', e => { if (window.parent === window || e.source !== window.parent || typeof e.data?.type !== 'string' || !e.data.type.startsWith('kayou:')) return; const n = e.data.type.slice(6); if (Object.hasOwn(API, n)) API[n](e.data); });
  window.speeddino = { ...API, entrees, reglages, get etat() { return { etat, joueurs, grille, partie, course, pause, options, compte, mode, combler }; }, regler(o) { if (o.combler !== undefined) combler = o.combler; if (o.fixe) fixe = true; if (o.mode) mode = o.mode; if (o.sans3d !== undefined) sans3d = o.sans3d; Object.assign(reglages, o.reglages); }, avancer(s) { for (let i = 0; i < Math.round(s * 60); i++) etape(1 / 60); } };
  Promise.race([Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { requestAnimationFrame(t => { avant = t; tourner(t); }); if (window.parent !== window) window.parent.postMessage({ type: 'kayou:pret', jeu: 'speed-dino' }, '*'); });
})();
