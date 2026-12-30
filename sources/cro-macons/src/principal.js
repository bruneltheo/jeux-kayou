/* Écrans, joueurs et boucle principale. */
(function (racine) {
  'use strict';
  const { Carte, Partie, Robot, Rendu, Sons, Manettes } = racine;
  const { DECORS, CABANES, L, H } = Carte;
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const scene = $('#scene'), toile = $('#jeu'), ctx = toile.getContext('2d');
  const MAX = 8, PAS = 1 / 60;

  const joueurs = [];                 // humains : { source, nom }
  const choix = { mode: 'equipes', decor: '', cabane: '', robots: 'auto' };
  // Équipes : mêmes noms et mêmes couleurs que dans la plateforme.
  const EQUIPES = [{ nom: 'Rouges', couleur: '#F0382B' }, { nom: 'Bleus', couleur: '#3F7BFF' }, { nom: 'Jaunes', couleur: '#FFC91F' }, { nom: 'Violets', couleur: '#A05AFF' }];
  const equipesOrdis = [];            // équipe choisie pour chaque robot ; vide : répartition automatique
  let imposee = null;                 // composition envoyée par la plateforme : { mode, equipes, ordis, couleurs, symboles }
  let ecran = 'salon', partie = null, vue = null, robots = [], cumul = 0, latence = [], attenteFin = 0, focus = null, reglage = null, attente = 0;
  let apercu = { decor: 'foret', cabane: 'rondins', graine: 1, t: 0, fond: null };
  let depuisPause = 0, final = null, temps = 0, avant = performance.now(), plateforme = false;
  const orphelins = () => plateforme ? [] : joueurs.map((j, i) => j.source ? -1 : i).filter(i => i >= 0 && !joueurs[i].robot);
  const prevenir = (type, d) => { if (plateforme && window.parent !== window) window.parent.postMessage(Object.assign({ type: 'kayou:' + type, jeu: 'cro-macons' }, d), '*'); };
  // Touches à montrer dans les bulles ; rien pour une manette : on y dessine la place du bouton.
  const TOUCHES = { 'clavier:1': { action: 'Espace', second: 'E', tiers: 'A' }, 'clavier:2': { action: 'Entrée', second: 'Maj droite', tiers: '!' }, 'clavier:3': { action: 'U', second: 'O', tiers: 'P' }, 'clavier:4': { action: '0', second: '.', tiers: '+' } };
  let calme = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  try { const v = localStorage.getItem('cromacons.calme'); if (v !== null) calme = v === '1'; } catch (e) { /* stockage indisponible */ }
  const glyphe = quoi => { // même dessin que dans la plateforme : la place du bouton, jamais sa lettre ni sa couleur
    if (quoi === 'tiers') return '<kbd>gâchette</kbd>';
    const n = quoi === 'action' ? 2 : 1;
    return `<span class="glyphe" role="img" aria-label="${n === 2 ? 'bouton du bas' : 'bouton de droite'}"><svg viewBox="0 0 24 24">${[[12, 5.5], [18.5, 12], [12, 18.5], [5.5, 12]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === n ? 4.2 : 2.6}" fill="${i === n ? '#ffc93c' : '#8a7565'}"/>`).join('')}</svg></span>`;
  };
  // Rappel des trois commandes, avec les boutons ou les touches de ceux qui jouent vraiment.
  function rappel() {
    const cl = joueurs.map(j => TOUCHES[j.source]).filter(Boolean), pad = joueurs.some(j => j.source && !TOUCHES[j.source]) || !cl.length;
    return [['action', 'prendre, lancer'], ['second', 'foncer'], ['tiers', 'chiper, porter']].map(([k, t]) => `<div>${pad ? glyphe(k) : ''}${cl.map(q => `<kbd>${q[k]}</kbd>`).join('')} ${t}</div>`).join('');
  }
  const nomDe = i => i < joueurs.length ? joueurs[i].surnom || 'Joueur ' + (i + 1) : imposee && imposee.ordis[i - joueurs.length] ? imposee.ordis[i - joueurs.length].nom : nbRobots() > 1 ? 'Robot ' + (i - joueurs.length + 1) : 'Robot';

  // ---------- mise à l'échelle ----------
  let echelle = 1, confirme = null;
  function taille() {
    echelle = Math.min(innerWidth / L, innerHeight / H);
    scene.style.transform = `translate(${(innerWidth - L * echelle) / 2}px, ${(innerHeight - H * echelle) / 2}px) scale(${echelle})`;
    const d = Math.min(2, Math.max(0.75, echelle * (devicePixelRatio || 1)));
    toile.width = Math.round(L * d); toile.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    Rendu.taille(echelle);
  }
  addEventListener('resize', taille);

  // ---------- navigation des menus ----------
  const zone = () => reglage !== null ? $('#manettes') : ecran === 'jeu' ? null : $('#' + ecran);
  const boutons = () => { const z = zone(); return z ? Array.from(z.querySelectorAll('[data-nav]')).filter(b => !b.disabled && b.offsetParent && !b.classList.contains('vide')) : []; };
  function viser(b) { if (focus) focus.classList.remove('vise'); focus = b; if (b) b.classList.add('vise'); }
  function bouger(e) {
    const l = boutons();
    if (!l.length) return;
    let i = l.indexOf(focus);
    if (i < 0) return viser(l[0]);
    if (e.haut) i = (i + l.length - 1) % l.length; else if (e.bas) i = (i + 1) % l.length;
    if (l[i] !== focus) { viser(l[i]); Sons.jouer('menu'); }
    const opt = focus.dataset.option;
    if (opt && (e.versGauche || e.versDroite)) changer(opt, e.versDroite ? 1 : -1);
  }
  function montrer(nom) {
    ecran = nom; Manettes.fusion(nom === 'salon');
    for (const s of ['salon', 'pause', 'fin']) $('#' + s).hidden = s !== nom;
    confirme = null;
    viser(nom === 'jeu' ? null : zone().querySelector('[data-defaut]'));
  }

  // ---------- salon ----------
  const SIGNES = { rond: 'M9 0A9 9 0 1 1 -9 0A9 9 0 1 1 9 0Z', triangle: 'M0 -9L10 8L-10 8Z', carre: 'M-8 -8H8V8H-8Z', etoile: 'M0 -10L3 -3.6L9.8 -3L4.6 1.6L6 8.6L0 5L-6 8.6L-4.6 1.6L-9.8 -3L-3 -3.6Z', losange: 'M0 -10L8.5 0L0 10L-8.5 0Z', croix: 'M-9 -5L-5 -9L0 -4L5 -9L9 -5L4 0L9 5L5 9L0 4L-5 9L-9 5L-4 0Z', lune: 'M5 7.5A9 9 0 1 1 5 -7.5A7.5 7.5 0 0 0 5 7.5Z', goutte: 'M0 -10.5C5 -4 7.5 -1 7.5 3A7.5 7.5 0 0 1 -7.5 3C-7.5 -1 -5 -4 0 -10.5Z' };
  const VALEURS = {
    mode: ['equipes', 'solo', 'ensemble'], decor: ['', ...Object.keys(DECORS)], cabane: ['', ...Object.keys(CABANES)], robots: ['auto', '0', '1', '2', '3', '4', '5', '6', '7']
  };
  const LIBELLES = {
    mode: v => ({ equipes: 'En équipes', solo: 'Chacun pour soi', ensemble: 'Tous ensemble' })[v],
    decor: v => v ? DECORS[v].nom : 'Surprise', cabane: v => v ? CABANES[v] : 'Surprise',
    robots: () => { const n = nbRobots(); return (n ? n + (n > 1 ? ' robots' : ' robot') : 'Aucun') + (choix.robots === 'auto' ? ' (auto)' : ''); }
  };
  function nbRobots() {
    const n = joueurs.length;
    const v = choix.robots === 'auto' ? (choix.mode === 'equipes' ? (n ? Math.max(4 - n, n % 2) : 0) : choix.mode === 'solo' ? Math.max(0, 3 - n) : n === 1 ? 1 : 0) : +choix.robots;
    return Math.min(v, MAX - n);
  }
  // Équipe de chacun, joueurs puis robots. Ceux qui n'ont rien choisi vont dans la moins nombreuse.
  function repartition() {
    const n = joueurs.length, total = n + nbRobots();
    if (choix.mode === 'ensemble') return Array(total).fill(0);
    if (choix.mode === 'solo') return Array.from({ length: total }, (_, i) => i);
    const l = Array.from({ length: total }, (_, i) => i < n ? joueurs[i].equipe : equipesOrdis[i - n]);
    return l.map((e, i) => { if (e === undefined) { const c = k => l.filter(q => q === k).length; e = l[i] = c(0) <= c(1) ? 0 : 1; } return e; });
  }
  let teinteVue = '';
  function teinter(eq, mode, couleurs, symboles) { // en équipes, chacun porte la couleur de son camp et garde son symbole
    const l = Array.from({ length: MAX }, (_, i) => mode === 'equipes' && eq[i] !== undefined ? EQUIPES[eq[i]].couleur : couleurs && couleurs[i]), cle = JSON.stringify([l, symboles]);
    if (cle !== teinteVue) { teinteVue = cle; Rendu.couleurs(l, symboles); }
  }
  function changer(opt, sens) {
    if (opt.startsWith('place')) {
      const i = +opt.slice(5), eq = repartition();
      if (choix.mode !== 'equipes' || i >= eq.length) return;
      eq.forEach((e, k) => { if (k < joueurs.length) joueurs[k].equipe = e; else equipesOrdis[k - joueurs.length] = e; }); // les autres ne bougent pas
      const v = (eq[i] + sens + 4) % 4; if (i < joueurs.length) joueurs[i].equipe = v; else equipesOrdis[i - joueurs.length] = v;
      Sons.jouer('menu'); peindreSalon(); return;
    }
    const l = VALEURS[opt];
    choix[opt] = l[(l.indexOf(choix[opt]) + sens + l.length) % l.length];
    Sons.jouer('menu');
    if (opt === 'robots' || opt === 'mode') equipesOrdis.length = 0; else nouvelApercu();
    peindreSalon();
  }
  const auHasard = t => t[Math.floor(Math.random() * t.length)];
  function nouvelApercu() {
    const autre = (t, a) => { const l = t.filter(x => x !== a); return auHasard(l); };
    const decor = choix.decor || autre(Object.keys(DECORS), apercu.decor), cabane = choix.cabane || autre(Object.keys(CABANES), apercu.cabane);
    apercu = { decor, cabane, graine: Math.floor(Math.random() * 1e6), t: 0 };
    apercu.modele = Rendu.cabaneFinie(apercu.graine, decor);
  }
  function peindreSalon() {
    Rendu.tetes(joueurs.map(j => j.tete));
    const n = joueurs.length, r = nbRobots(), eq = repartition(), enEquipes = choix.mode === 'equipes';
    teinter(eq, choix.mode);
    $$('#places li').forEach((li, i) => {
      const j = joueurs[i], rob = !j && i < n + r;
      li.className = (j ? (j.source ? 'pris' : 'pris perdu') : rob ? 'robot' : 'vide') + (li === focus ? ' vise' : '');
      li.style.setProperty('--camp', enEquipes && (j || rob) ? EQUIPES[eq[i]].couleur : 'transparent');
      const sg = li.querySelector('path'); sg.setAttribute('d', SIGNES[Rendu.SYMBOLES[i]] || SIGNES.rond); sg.setAttribute('fill', j || rob ? Rendu.COULEURS[i] : 'none'); sg.setAttribute('stroke', j || rob ? '#2a1710' : '#b9a07c'); sg.setAttribute('stroke-width', 2.2); sg.setAttribute('stroke-linejoin', 'round');
      li.querySelector('b').textContent = j || rob ? nomDe(i) : 'Place libre';
      li.querySelector('span').textContent = enEquipes && (j && j.source || rob) ? '◂ ' + EQUIPES[eq[i]].nom + ' ▸' : j ? (j.source ? j.nom : 'Débranchée : appuie !') : rob ? (choix.mode === 'solo' ? 'Il construit sa cabane' : 'Il donne un coup de main') : 'Appuie pour rejoindre';
    });
    for (const o in LIBELLES) $(`[data-option="${o}"] output`).textContent = LIBELLES[o](choix[o]);
    const go = $('#commencer'), seuls = enEquipes && new Set(eq).size < 2, assez = n >= 1 && n + r >= 2 && !seuls;
    go.disabled = !assez;
    go.textContent = assez ? 'Construire !' : n && n + r >= 2 ? 'Il faut au moins deux équipes' : n ? 'Il faut être deux (ou un robot)' : 'Un joueur doit rejoindre';
    $('#salon .sous').hidden = false; $('#salon .sous').textContent = enEquipes ? 'Gauche ou droite sur une place : son équipe' : 'Gâchettes : changer de personnage';
    if (Manettes.bloquees()) $('#salon .sous').textContent = 'Manettes bloquées par cette page : joue au clavier.';
    if (focus && (focus.disabled || focus.classList.contains('vide'))) viser($('[data-option="mode"]'));
  }
  function reprendrePlace(i, e) { // une manette (la même ou une autre) reprend la place d'un joueur débranché
    Object.assign(joueurs[i], { source: e.id, nom: e.nom, robot: false, perdu: 0, sourd: true }); // sourd : l'appui qui rend la place n'agit pas en jeu
    if (partie && ecran !== 'salon') { robots[i] = null; vue.infos[i].robot = false; partie.joueurs[i].robot = false; partie.joueurs[i].but = null; }
    Sons.jouer('ok'); Manettes.vibrer(e.id, 150, 0.6);
  }
  function rejoindre(e) {
    const o = joueurs.findIndex(j => !j.source);
    if (o >= 0) { reprendrePlace(o, e); peindreSalon(); return; }
    if (joueurs.length >= MAX) return;
    let tete = joueurs.length; while (joueurs.some(j => j.tete === tete)) tete = (tete + 1) % 8;
    joueurs.push({ source: e.id, nom: e.nom, modele: e.modele, tete, equipe: undefined }); equipesOrdis.length = 0;
    Sons.jouer('ok'); Manettes.vibrer(e.id, 150, 0.6);
    peindreSalon();
    if (joueurs.length === 1) viser($('#commencer'));
  }
  function quitterPlace(k) { joueurs.splice(k, 1); equipesOrdis.length = 0; Sons.jouer('menu'); peindreSalon(); }

  // ---------- partie ----------
  function commencer() {
    for (let i = joueurs.length - 1; i >= 0; i--) if (!joueurs[i].source) joueurs.splice(i, 1);
    const mode = imposee ? imposee.mode : choix.mode, eq = imposee ? imposee.equipes : repartition(), n = eq.length, nums = [...new Set(eq)].sort((a, b) => a - b), duel = mode !== 'ensemble';
    for (const j of joueurs) j.robot = false;
    if (joueurs.length < 1 || n < 2 || duel && nums.length < 2) { if (ecran !== 'salon') auSalon(); return; }
    const deja = commencer.dernier || {};
    const autre = (t, a) => auHasard(t.filter(x => x !== a));
    const decor = choix.decor || autre(Object.keys(DECORS), deja.decor), cabane = choix.cabane || autre(Object.keys(CABANES), deja.cabane);
    const modeles = [cabane]; while (modeles.length < nums.length) { const l = Object.keys(CABANES).filter(k => !modeles.includes(k)); modeles.push(choix.cabane || auHasard(l.length ? l : Object.keys(CABANES))); } // chaque camp a son modèle, tant qu'il en reste
    commencer.dernier = { decor, cabane };
    Rendu.tetes([...joueurs, ...(imposee ? imposee.ordis : [])].map(j => j.tete));
    teinter(eq, mode, imposee && imposee.couleurs, imposee && imposee.symboles);
    const graine = Math.floor(Math.random() * 2 ** 31);
    const carte = new Carte(graine, decor, null, duel ? nums.length : 1, n);
    partie = new Partie({ carte, cabane: duel ? modeles : cabane, joueurs: n, equipes: duel ? eq.map(e => nums.indexOf(e)) : undefined });
    const equipes = duel ? nums.map((e, k) => mode === 'equipes' ? EQUIPES[e] : { nom: nomDe(eq.indexOf(e)), couleur: Rendu.COULEURS[eq.indexOf(e)] }) : null;
    robots = partie.joueurs.map((_, i) => i < joueurs.length ? null : new Robot(i, Carte.hasard(graine + i)));
    Rendu.fond(carte, equipes);
    vue = { equipes, mode, numeros: nums, effets: new Rendu.Effets(), hisses: partie.camps.map(() => 0), t: 0, arret: 0, corps: partie.joueurs.map(() => ({ e: 0, v: 0 })), infos: robots.map(r => ({ robot: !!r })) };
    latence = partie.joueurs.map(() => ({ action: false, charger: false, attraper: false }));
    cumul = 0; attente = 4; attenteFin = 0; final = null;
    $('#annonce').innerHTML = '';
    const a = document.createElement('strong'), b = document.createElement('span');
    a.textContent = !duel ? CABANES[cabane] : mode === 'solo' ? 'Chacun sa cabane !' : equipes.map(q => q.nom).join(' contre '); b.textContent = duel ? 'La première cabane finie gagne. Scier à deux donne 3 planches !' : Carte.RECETTES[cabane].mot;
    if (duel && equipes.length > 2) a.style.fontSize = '62px';
    const r = document.createElement('span'), g = document.createElement('div');
    r.textContent = DECORS[decor].nom + ' : ' + DECORS[decor].regle; g.className = 'rappel'; g.innerHTML = rappel();
    b.className = 'recette'; $('#annonce').append(a, b, r, g); $('#annonce').hidden = false;
    montrer('jeu');
    Sons.musique(true, decor);
  }
  function pause(raison) {
    if (ecran !== 'jeu') return;
    $('#raison').textContent = raison || '';
    $('#annonce').hidden = true; montrer('pause'); depuisPause = temps; peindrePause(); Sons.musique(false); prevenir('pause');
  }
  function peindrePause() {
    const l = orphelins(), b = $('#reprendre');
    if (l.length) $('#raison').textContent = `${nomDe(l[0])} : manette déconnectée. Appuie sur le bouton du bas d’une manette (l’ancienne ou une autre) pour reprendre ta place.`;
    $('#pause .rappel').innerHTML = rappel();
    b.textContent = l.length ? 'Laisser un robot jouer à sa place' : 'Reprendre';
  }
  // Quitter ou recommencer demande deux appuis, pour ne pas perdre une partie par erreur.
  function confirmer(id, faire) {
    const b = $(id), texte = b.textContent;
    b.addEventListener('click', () => {
      if (confirme === id) { b.textContent = texte; confirme = null; faire(); return; }
      confirme = id; b.textContent = 'Appuie encore pour confirmer';
      setTimeout(() => { if (confirme === id) confirme = null; b.textContent = texte; }, 2500);
    });
  }
  function reprendre() {
    if (ecran !== 'pause') return;
    Manettes.purger(); for (const l of latence) l.action = l.charger = l.attraper = false; // l'appui qui ferme le menu n'agit pas en jeu
    for (const i of orphelins()) { joueurs[i].robot = true; robots[i] = new Robot(i, Math.random); vue.infos[i].robot = true; }
    prevenir('reprise');
    avant = performance.now(); montrer('jeu'); $('#annonce').hidden = attente <= 0; Sons.musique(true, partie.carte.decor); }
  function auSalon() {
    prevenir('quitte'); sousPlateforme(false); imposee = null; teinteVue = ''; Rendu.couleurs(null);
    for (let i = joueurs.length - 1; i >= 0; i--) if (!joueurs[i].source) joueurs.splice(i, 1);
    partie = null; $('#annonce').hidden = true; Sons.musique(false); nouvelApercu(); montrer('salon'); peindreSalon(); }

  function reagir(e) {
    if (e.t === 'tic' && e.s > 10) return;
    const f = vue.effets, s = partie.camps[e.camp || 0].site, duel = partie.versus, { echelle: E, L: LT } = partie.carte, coul = i => Rendu.COULEURS[i];
    Sons.jouer(e.t === 'portail' && !e.ouvert ? 'depose' : e.t === 'orage' ? 'tonnerre' : e.t);
    const secouer = (i, d, v) => { if (i >= 0 && joueurs[i]) Manettes.vibrer(joueurs[i].source, d, v); };
    const tasser = (i, v) => { if (vue.corps[i]) { vue.corps[i].e = v; vue.corps[i].v = 0; } };
    switch (e.t) {
      case 'prend': case 'lance': tasser(e.j, 0.2); break;
      case 'pose': if (e.cat !== 'hisse') f.jet(s.x, s.y - 40, 14, ['#fff', '#ffc93c', '#e3aa66'], 220); if (e.j >= 0) f.mot('+1', partie.joueurs[e.j].x, partie.joueurs[e.j].y - 60, coul(e.j), 34); secouer(e.j, 90, 0.4); break;
      case 'panier': f.mot('Panier !', e.x, e.y - 90, '#ffc93c', 36); break;
      case 'tape': f.jet(e.x, e.y - 18, 5, Rendu.MAT[e.nom][0], 150); break;
      case 'recolte': tasser(e.j, 0.22); f.jet(e.x, e.y - 18, 10, Rendu.MAT[e.nom].slice(0, 2), 200); break;
      case 'vol': f.mot('Chipé !', e.x, e.y - 70, coul(e.j), 34); secouer(e.de, 200, 0.8); break;
      case 'passe': f.mot(e.rival ? 'Intercepté !' : 'Bien rattrapé !', e.x, e.y - 70, coul(e.j), 26); break;
      case 'tombe': f.choc(e.x, e.y - 34, e.par >= 0 ? coul(e.par) : '#ffc93c'); vue.arret = e.par >= 0 ? 0.09 : 0.05; tasser(e.j, 0.4); f.jet(e.x, e.y - 30, 7, '#ffd34a', 200); f.poussiere(e.x, e.y, 10); f.tremble = 6; secouer(e.j, 200, 0.9); if (e.par >= 0) f.mot(auHasard(['Paf !', 'Boum !', 'Bim !', 'Et hop !']), e.x, e.y - 70, coul(e.par), 36); break;
      case 'souleve': tasser(e.j, 0.35); f.mot('Hop là !', e.x, e.y - 130, coul(e.j), 32); secouer(e.de, 250, 0.6); break;
      case 'jete': tasser(e.j, 0.3); vue.arret = 0.05; f.mot('Ouaaah !', e.x, e.y - 130, coul(e.de), 40); f.poussiere(e.x, e.y, 8); secouer(e.j, 120, 0.5); break;
      case 'libre': f.mot('Libre !', e.x, e.y - 90, coul(e.j), 32); break;
      case 'banane': f.mot('Glissade !', e.x, e.y - 80, '#f7da55', 36); f.jet(e.x, e.y, 8, '#f7da55', 200); break;
      case 'alerte': f.tremble = 18; break;
      case 'pietine': f.choc(e.x, e.y - 40, '#ff6a4a', 90); vue.arret = 0.11; f.mot('Piétiné !', e.x, e.y - 80, '#ff8a5a', 38); f.tremble = 16; break;
      case 'glisse': f.mot('Oups !', e.x, e.y - 50, '#ff6a4a', 34); f.tremble = 8; break;
      case 'elan': tasser(e.j, -0.3); f.poussiere(e.x, e.y, 6); secouer(e.j, 50, 0.2); break;
      case 'seul': tasser(e.j, 0.25); f.mot('Trop lourd tout seul !', e.x, e.y - 80, '#ff8a5a', 28); secouer(e.j, 70, 0.25); break;
      case 'surScie': f.poussiere(e.x, e.y, 8); f.jet(e.x, e.y - 24, 6, '#f0cc94', 160); break;
      case 'plouf': f.jet(e.x, e.y, 22, partie.carte.decor === 'canyon' ? ['#ffe06a', '#ff7a1c'] : ['#fff', '#a5e4ea'], 260); if (e.j !== undefined) f.mot(partie.carte.decor === 'canyon' ? 'Ça brûle !' : 'Plouf !', e.x, e.y - 60, '#fff', 38); break;
      case 'atterrit': f.poussiere(e.x, e.y, 4); break;
      case 'scie': f.jet(e.x, e.y - 24, 9, '#f0cc94', 200); break;
      case 'rate': f.mot('À l’autre !', e.x, e.y - 70, '#ff6a4a', 24); break;
      case 'duo': f.mot('À deux !', e.x, e.y - 60, '#a4cc4e', 36); for (const i of e.j) secouer(i, 120, 0.5); break;
      case 'hisse': vue.arret = 0.06; partie.joueurs.forEach((j, i) => { if (j.camp.i === (e.camp || 0)) tasser(i, 0.3); }); f.mot('Oh hisse !', s.x, s.y - 250, '#ffc93c', duel ? 34 : 48); f.tremble = duel ? 3 : 7; break;
      case 'troisieme': f.mot('3 planches ! Qui prend la dernière ?', e.x, e.y - 80, '#ffc93c', 32); f.jet(e.x, e.y - 20, 14, ['#f0cc94', '#ffc93c'], 260); break;
      case 'demonte': f.jet(e.x, e.y, 5, '#e3aa66', 160); tasser(e.j, 0.2); partie.joueurs.forEach((j, i) => { if (j.camp.i === e.camp) secouer(i, 80, 0.4); }); break;
      case 'arrache': f.mot('Au voleur !', s.x, s.y - 170, '#ff6a4a', 44); f.jet(s.x, s.y - 40, 16, ['#e3aa66', '#8f6c50'], 260); partie.joueurs.forEach((j, i) => { if (j.camp.i === e.camp) secouer(i, 300, 0.9); }); break;
      case 'alarme': f.mot('Ils se méfient, attends un peu !', e.x, e.y - 100, '#fff3d6', 26); break;
      case 'orage': f.mot('L’orage arrive ! Plus que 1 min 30', LT / 2, 300 * E, '#bfe9ff', 58 * E); f.tremble = 14; break;
      case 'plume': f.mot('Plume ' + e.n + '/3', e.x, e.y - 116, '#ffc93c', 28); break;
      case 'turbo': f.mot('3 plumes : des ailes !', e.x, e.y - 100, '#ffc93c', 34); break;
      case 'tire': tasser(e.j, 0.25); break;
      case 'coince': f.mot('L’enclos est coincé ouvert !', e.x, e.y - 70, '#ffc93c', 36); break;
      case 'allege': f.mot('Coup de pouce : la cabane sera plus simple !', LT / 2, 300 * E, '#a4cc4e', 46 * E); break;
      case 'pasEncore': f.mot(['Pas encore : il faut des troncs !', 'Murs complets ! Il manque la porte ou les fenêtres', 'Le toit est complet !', 'Aux cordes !', 'Il faut des décorations !'][e.etape], e.x, e.y - 100, '#fff3d6', 28); break;
      case 'larcin': f.mot('Au voleur !', e.x, e.y - 60, '#ff6a4a', 32); break;
      case 'attrape': f.mot('Attrapé !', e.x, e.y - 60, coul(e.j), 32); break;
      case 'etape': if (duel) { f.mot(['Fondations finies !', 'Murs finis !', 'Toit fini !', 'Toit en place !', 'Cabane décorée !'][e.n], s.x, s.y - 215, vue.equipes[e.camp].couleur, 38); f.jet(s.x, s.y - 100, 24, vue.equipes[e.camp].couleur, 320); break; }
        f.mot(['Fondations terminées !', 'Murs terminés !', 'Toit terminé !', 'Le toit est en place !', 'Cabane décorée !'][e.n], LT / 2, 330 * E, '#fff', 58 * E); f.jet(s.x, s.y - 100, 50, Rendu.COULEURS, 420); break;
      case 'gagne': case 'perdu': attenteFin = 1.6; break;
    }
  }

  function finir() {
    if (!partie || ecran === 'fin') return;
    Sons.musique(false);
    const p = partie, js = p.joueurs;
    const av = p.camps.map(c => c.avancement()), rangCamp = av.map(a => 1 + av.filter(b => b > a + 0.005).length), camp = p.camps[Math.max(0, rangCamp.indexOf(1))]; // on montre la cabane gagnante
    final = { etat: Rendu.etatCabane(camp, camp.fini ? 1 : camp.fait.hisse.length / camp.etapes[3].besoins.hisse), decor: p.carte.decor, cabane: camp.cabane, gagne: p.gagne || p.gagnant >= 0, heureux: js.map(j => !p.versus || j.camp.i === p.gagnant), t: 0 };
    const m = Math.floor(p.t / 60), s = String(Math.floor(p.t % 60)).padStart(2, '0');
    $('#fin h2').textContent = p.gagne ? 'La cabane est finie !' : 'L’orage est arrivé…';
    $('#fin .sous').textContent = p.gagne ? `${CABANES[p.cabane]} construite en ${m} min ${s}` : `La cabane est restée à l’étape « ${p.etapes[p.etape].nom} ». ${p.etape >= 3 ? 'Tu y étais presque !' : p.etape ? 'Encore un effort, la prochaine sera la bonne !' : 'La prochaine fois, commence vite par les troncs, à deux !'}`;
    if (p.versus) {
      const g = p.gagnant >= 0 && vue.equipes[p.gagnant].nom, pc = i => Math.round(av[i] * 100) + '\u00a0%';
      $('#fin h2').textContent = g ? (vue.mode === 'equipes' ? `Les ${g} gagnent\u00a0!` : `${g} gagne\u00a0!`) : 'Égalité\u00a0!';
      $('#fin .sous').textContent = (p.gagne ? `${CABANES[camp.cabane]} terminée en ${m} min ${s}. ` : 'L’orage arrête tout : la cabane la plus avancée gagne. ') + p.camps.map((c, i) => i).sort((a, b) => rangCamp[a] - rangCamp[b]).slice(0, 4).map(i => `${vue.equipes[i].nom}\u00a0: ${pc(i)}`).join(', ');
    }
    $('#etoiles').hidden = p.versus;
    $('#etoiles').innerHTML = [0, 1, 2].map(i => `<i class="${i < p.etoiles ? 'plein' : ''}">★</i>`).join('');
    $('#etoiles').setAttribute('aria-label', p.etoiles + ' étoiles sur 3');
    const max = k => Math.max(...js.map(j => j[k])), corps = $('#bilan tbody');
    corps.innerHTML = ''; $('#bilan').classList.toggle('dense', js.length > 4);
    const ordre = js.map((j, i) => i); if (p.versus) ordre.sort((a, b) => rangCamp[js[a].camp.i] - rangCamp[js[b].camp.i] || js[a].camp.i - js[b].camp.i);
    ordre.forEach(i => {
      const j = js[i], tr = document.createElement('tr'); tr.dataset.joueur = i;
      const titre = !(j.pieces + j.duos + j.vols + j.farces) ? 'As de la sieste' : j.farces && j.farces === max('farces') ? 'Roi de la bagarre' : j.vols && j.vols === max('vols') ? 'Chipeur en chef' : j.pieces && j.pieces === max('pieces') ? 'Maître bâtisseur' : (p.versus && vue.mode === 'solo' ? 'Bâtisseur solitaire' : 'Équipier en or');
      [nomDe(i) + (i < joueurs.length && joueurs[i].robot ? ' (robot)' : ''), j.pieces, j.duos, j.vols, j.farces, titre].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); });
      tr.firstChild.style.setProperty('--c', Rendu.COULEURS[i]);
      tr.firstChild.insertAdjacentHTML('afterbegin', `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${SIGNES[Rendu.SYMBOLES[i]] || SIGNES.rond}" fill="${Rendu.COULEURS[i]}" stroke="#2a1710" stroke-width="2.2" stroke-linejoin="round"/></svg>`);
      corps.append(tr);
    });
    montrer('fin');
    if (p.versus) {
      prevenir('fin', { duree: Math.round(p.t), classement: ordre.map(i => ({ rang: rangCamp[js[i].camp.i], joueur: i, nom: nomDe(i), score: Math.round(av[js[i].camp.i] * 100), robot: i >= joueurs.length || !!joueurs[i].robot, equipe: vue.mode === 'equipes' ? vue.numeros[js[i].camp.i] : null })) });
      return;
    }
    const rang = js.map((j, i) => i).sort((a, b) => js[b].pieces - js[a].pieces);
    prevenir('fin', { gagne: p.gagne, etoiles: p.etoiles, duree: Math.round(p.t), classement: rang.map(i => ({ rang: 1 + js.filter(q => q.pieces > js[i].pieces).length, joueur: i, nom: nomDe(i), score: js[i].pieces, robot: i >= joueurs.length || !!joueurs[i].robot, farces: js[i].farces })) });
  }

  // ---------- réglage des manettes ----------
  function ouvrirManettes() { reglage = {}; $('#bloque').hidden = !Manettes.bloquees(); $('#manettes').hidden = false; peindreManettes([]); viser($('#fermer')); }
  function fermerManettes() { if (reglage && reglage.en) reglage.en.annuler(); reglage = null; $('#manettes').hidden = true; viser(boutons()[0]); }
  let listeVue = '';
  function peindreManettes(etats) {
    const pads = etats.filter(e => e.type === 'manette'), cle = pads.map(p => p.id + p.regle + Manettes.separee(p.pad)).join() || 'rien', l = $('#liste');
    if (cle !== listeVue || !l.children.length) {
      listeVue = cle; l.innerHTML = '';
      if (!pads.length) { const q = document.createElement('p'); q.textContent = 'Aucune manette détectée. Branche-la ou associe-la en Bluetooth, puis appuie sur un de ses boutons.'; l.append(q); }
      for (const p of pads) {
        const d = document.createElement('div'); d.dataset.id = p.id;
        const n = document.createElement('b'), etat = document.createElement('span'), b = document.createElement('button');
        const place = joueurs.findIndex(j => String(j.source).startsWith(p.id)), rang = pads.filter(q => q.nom === p.nom).indexOf(p) + 1;
        n.textContent = p.nom + (pads.filter(q => q.nom === p.nom).length > 1 ? ' n° ' + rang : '') + (place >= 0 ? ' (joueur ' + (place + 1) + ')' : ''); etat.className = 'temoin'; b.textContent = 'Régler les boutons'; b.type = 'button'; b.dataset.nav = '';
        b.addEventListener('click', regler);
        d.append(n, etat, b);
        if (p.regle) { const o = document.createElement('button'); o.type = 'button'; o.dataset.nav = ''; o.textContent = 'Effacer les réglages'; o.addEventListener('click', () => { Manettes.oublier(); listeVue = ''; }); d.append(o); }
        if (Manettes.separable(p.pad) && !p.id.endsWith(':D')) { // une paire de Joy-Con, ou une manette complète qui en cache une
          const q = document.createElement('button'), oui = Manettes.separee(p.pad); q.type = 'button'; q.dataset.nav = ''; q.className = 'separer'; q.textContent = oui ? 'Réunir L et R' : 'Séparer L et R (deux joueurs)';
          q.addEventListener('click', () => { Manettes.separer(p.pad, !oui); listeVue = ''; setTimeout(() => { if (reglage) viser($('#liste .separer') || $('#fermer')); }, 80); }); d.append(q);
        }
        l.append(d);
      }
    }
    for (const p of pads) {
      const t = l.querySelector(`[data-id="${p.id}"] .temoin`), a = [];
      if (Math.hypot(p.x, p.y) > 0.3) a.push('stick ' + (Math.abs(p.x) > Math.abs(p.y) ? (p.x > 0 ? '→' : '←') : (p.y > 0 ? '↓' : '↑')));
      if (p.action) a.push('action'); if (p.charger) a.push('foncer'); if (p.attraper) a.push('attraper'); if (p.pause) a.push('pause');
      if (t) t.textContent = a.join(' + ') || (p.standard || p.regle ? 'prête' : 'disposition inconnue : à régler');
    }
  }
  function regler() {
    if (reglage.en) reglage.en.annuler();
    const c = $('#consigne');
    reglage.en = Manettes.regler((t, n, m, facultatif) => { $('#passer').hidden = !facultatif; c.textContent = `${n + 1}/${m} : ${t}. Échap pour annuler.`; });
    reglage.en.promesse.then(ok => { $('#passer').hidden = true; c.textContent = ok ? 'C’est réglé et mémorisé sur cet ordinateur.' : ''; if (reglage) reglage.en = null; listeVue = ''; });
  }

  addEventListener('keydown', e => { if (e.code === 'Escape' && reglage && reglage.en) { reglage.en.annuler(); $('#passer').hidden = true; } });

  // ---------- boucle ----------
  function entreesMenus(etats) {
    if (plateforme) return; // la plateforme a ses propres menus
    if (ecran === 'salon') placesPerdues(etats);
    if (ecran === 'fin' && final.t < 2.2) { final.garde = true; return; } // marteler le bouton ne doit pas sauter le bilan
    if (ecran === 'fin' && final.garde) { final.garde = false; Manettes.purger(); return; }
    for (const e of etats) {
      const n = e.neuf;
      if (reglage !== null) { if (!reglage.en && (n.charger || n.pause)) { fermerManettes(); return; } if (!reglage.en && (n.haut || n.bas || n.versGauche || n.versDroite)) bouger({ haut: n.haut || n.versGauche, bas: n.bas || n.versDroite }); if (!reglage.en && n.action && focus) { focus.click(); return; } continue; }
      const k = joueurs.findIndex(j => j.source === e.id);
      if (ecran === 'salon') {
        if (k < 0) { if (n.action) rejoindre(e); continue; }
        if (n.charger) { quitterPlace(k); continue; }
        if (n.attraper) { const pris = joueurs.map(j => j.tete); let v = joueurs[k].tete; do v = (v + 1) % 8; while (pris.includes(v)); joueurs[k].tete = v; Sons.jouer('menu'); peindreSalon(); continue; }
        if (n.pause && e.type === 'manette') { commencer(); return; }
      }
      if (ecran === 'fin' && k < 0 && n.action) { const r = joueurs.findIndex(j => j.robot); if (r >= 0) { reprendrePlace(r, e); $(`#bilan [data-joueur="${r}"]`).firstChild.lastChild.textContent = nomDe(r); return; } continue; }
      if (ecran === 'pause') {
        const o = orphelins();
        if (o.length && k < 0) {
          if (n.action) { reprendrePlace(o[0], e); $('#raison').textContent = 'Manette retrouvée !'; peindrePause(); return; }
          continue;
        }
        if (n.pause && !o.length) { reprendre(); return; }
      }
      if (n.haut || n.bas || n.versGauche || n.versDroite) bouger(n);
      if (ecran === 'pause' && orphelins().length && temps - depuisPause < 1.5) continue; // ne pas donner la place à un robot par réflexe
      if (n.action && focus && !focus.disabled) { Sons.jouer('ok'); focus.click(); return; }
    }
  }

  // Au salon, une manette débranchée garde sa place 5 secondes.
  function placesPerdues(etats) {
    let change = false;
    for (let i = joueurs.length - 1; i >= 0; i--) {
      const j = joueurs[i];
      if (j.source && !etats.some(e => e.id === j.source)) { j.source = null; j.perdu = temps; change = true; }
      else if (!j.source && temps - (j.perdu || 0) > 5) { joueurs.splice(i, 1); change = true; }
    }
    if (change) peindreSalon();
  }

  function boucle(maintenant) {
    requestAnimationFrame(boucle);
    const brut = maintenant - avant, dt = Math.min(0.1, brut / 1000); avant = maintenant;
    if (ecran === 'jeu') Rendu.mesure(brut); // ordinateur lent : l'image s'allège toute seule
    avancer(dt, Manettes.lire());
  }

  function avancer(dt, etats) {
    temps += dt;
    if (etats.some(e => e.neuf.action || e.neuf.pause || e.neuf.charger)) Sons.reveiller();
    if (reglage !== null) peindreManettes(etats);
    if (ecran !== 'jeu') { entreesMenus(etats); if (ecran === 'jeu') return; }
    else jouer(dt, etats);
    // dessin
    if (ecran === 'salon') {
      if ((apercu.t += dt) > 4 && (!choix.decor || !choix.cabane)) nouvelApercu();
      vitrine(apercu.decor, apercu.cabane, apercu.modele, joueurs.length + nbRobots(), Math.min(1, apercu.t * 5));
    } else if (ecran === 'fin') { final.t += dt; vitrine(final.decor, final.cabane, final.etat, partie.joueurs.length, 1, final.gagne); }
    else if (partie) Rendu.dessiner(ctx, partie, vue);
  }

  function jouer(dt, etats) {
    vue.t += dt; vue.effets.maj(dt);
    for (const k of vue.corps) { k.v += (-k.e * 420 - k.v * 16) * Math.min(dt, 0.03); k.e = Math.max(-0.4, Math.min(0.5, k.e + k.v * Math.min(dt, 0.03))); }
    if (attenteFin > 0 && (attenteFin -= dt) <= 0) { finir(); return; }
    const mm = partie.mammouth; if (mm && !partie.finie && mm.alerte > 0) { if (mm.alerte > 1.8) vue.effets.tremble = Math.max(vue.effets.tremble, 6); }
    if (mm && mm.alerte <= 0 && !partie.finie) { if (Math.random() < 0.3) vue.effets.poussiere(mm.x - mm.sens * 60, mm.y + 8, 2); }
    for (const j of partie.joueurs) if (Math.hypot(j.vx, j.vy) > 150 && Math.random() < 0.06) vue.effets.poussiere(j.x, j.y + 3, 1);
    partie.camps.forEach((m, i) => { vue.hisses[i] += (m.fait.hisse.length / m.etapes[3].besoins.hisse - vue.hisses[i]) * Math.min(1, dt * 7); });
    if (attente > 0) { attente -= dt; if (attente <= 0) $('#annonce').hidden = true; }
    const parId = {}; for (const e of etats) parId[e.id] = e;
    // Un joueur remplacé par un robot reprend sa place d'un appui, avec sa manette ou une manette libre.
    for (const e of etats) if (e.neuf.action || e.neuf.charger || e.neuf.attraper) {
      const siens = joueurs.findIndex(j => j.robot && j.source === e.id), libre = !plateforme && e.neuf.action && !joueurs.some(j => j.source === e.id) ? joueurs.findIndex(j => j.robot) : -1;
      const i = siens >= 0 ? siens : libre;
      if (i >= 0) { reprendrePlace(i, e); vue.effets.mot('Me revoilà !', partie.joueurs[i].x, partie.joueurs[i].y - 100, Rendu.COULEURS[i], 34); }
    }
    for (let i = 0; i < joueurs.length; i++) {
      if (joueurs[i].robot) continue;
      if (plateforme && !parId[joueurs[i].source]) { parId[joueurs[i].source] = { x: 0, y: 0, neuf: {} }; continue; } // la plateforme s'en occupe
      if (!parId[joueurs[i].source]) joueurs[i].source = null; // deux manettes identiques pourraient revenir inversées : chacun redemande sa place
    }
    if (orphelins().length) { pause(''); return; }
    if (etats.some(e => e.neuf.pause && !partie.finie && (e.type !== 'manette' || joueurs.some(j => j.source === e.id)))) { pause(''); return; }
    joueurs.forEach((j, i) => { if (j.robot) return; for (const b of ['action', 'charger', 'attraper']) if (parId[j.source].neuf[b]) latence[i][b] = true; });
    joueurs.forEach((j, i) => { vue.infos[i].touches = TOUCHES[j.source]; });
    vue.calme = calme;
    // court arrêt sur image aux gros impacts
    if (vue.arret > 0) vue.arret -= dt; else cumul += dt;
    while (cumul >= PAS) {
      cumul -= PAS;
      if (attente > 0) { for (const l of latence) l.action = l.charger = l.attraper = false; continue; }
      const en = partie.joueurs.map((j, i) => {
        if (robots[i]) return null;
        const e = parId[joueurs[i].source], l = latence[i];
        if (joueurs[i].sourd) { if (e.action || e.charger || e.attraper || l.action || l.charger || l.attraper) { l.action = l.charger = l.attraper = false; return { x: e.x, y: e.y, action: false, charger: false, attraper: false }; } joueurs[i].sourd = false; }
        // un appui très bref entre deux pas n'est jamais perdu
        const r = { x: e.x, y: e.y, action: e.action || l.action, charger: e.charger || l.charger, attraper: e.attraper || l.attraper };
        l.action = l.charger = l.attraper = false;
        j.derniere = r;
        return r;
      });
      robots.forEach((r, i) => { if (r) { en[i] = r.entree(partie, PAS); partie.joueurs[i].derniere = en[i]; } });
      partie.pas(PAS, en);
    }
    for (const e of partie.evts.splice(0)) try { reagir(e); } catch (x) { console.error(x); } // un effet raté ne doit pas figer la partie
    if (calme) { vue.effets.tremble = 0; }
    if (partie.temps < Partie.REGLES.orage) Sons.presser(true);
  }

  // Grande cabane de l'accueil et de l'écran de fin.
  function vitrine(decor, cabane, etat, n, apparition, fete) {
    Rendu.vitrine(ctx, { decor, cabane, etat, n, apparition, fete, heureux: final && final.heureux, t: temps, reduit: plateforme });
  }

  // ---------- branchements ----------
  $$('[data-glyphe]').forEach(b => { b.innerHTML = glyphe(b.dataset.glyphe); });
  $$('[data-option]').forEach(b => {
    b.addEventListener('click', () => changer(b.dataset.option, 1));
    b.addEventListener('contextmenu', e => { e.preventDefault(); changer(b.dataset.option, -1); });
  });
  $$('[data-nav]').forEach(b => b.addEventListener('mousemove', () => { if (focus !== b) viser(b); }));
  // Le clavier passe par la même lecture que les manettes : pas de double clic du navigateur.
  addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON' && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault(); });
  addEventListener('keyup', e => { if (e.target.tagName === 'BUTTON' && e.code === 'Space') e.preventDefault(); });
  addEventListener('pointerdown', () => { Sons.reveiller(); window.focus(); });
  addEventListener('mousedown', e => { if (e.target.tagName === 'BUTTON') e.preventDefault(); }); // le bouton ne garde pas le clavier pour lui
  addEventListener('focusin', e => { if (e.target.tagName === 'BUTTON') { viser(e.target); e.target.blur(); } });
  addEventListener('keydown', () => Sons.reveiller());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause('Le jeu s’est mis en pause tout seul.'); });
  $('#commencer').addEventListener('click', commencer);
  $('#reprendre').addEventListener('click', reprendre);
  confirmer('#recommencer', commencer);
  confirmer('#quitter', auSalon);
  $('#rejouer').addEventListener('click', commencer);
  $('#salonner').addEventListener('click', auSalon);
  $('#fermer').addEventListener('click', fermerManettes);
  $('#passer').addEventListener('click', () => { if (reglage && reglage.en) reglage.en.passer(); });
  $$('.ouvrirManettes').forEach(b => b.addEventListener('click', ouvrirManettes));
  const son = () => $$('.son').forEach(b => { b.textContent = Sons.muet() ? 'Son : coupé' : Sons.attente() ? 'Son : clique ici' : 'Son : activé'; });
  Sons.surChangement(son);
  const effets = () => $$('.effets').forEach(b => { b.textContent = calme ? 'Effets : calmes' : 'Effets : vifs'; });
  $$('.effets').forEach(b => b.addEventListener('click', () => { calme = !calme; try { localStorage.setItem('cromacons.calme', calme ? '1' : '0'); } catch (e) { /* idem */ } effets(); }));
  effets();
  $$('.son').forEach(b => b.addEventListener('click', () => { if (Sons.attente()) Sons.reveiller(); else Sons.basculer(); son(); }));

  if (Manettes.bloquees()) $('#salon .sous').classList.add('alerte');
  son(); taille(); nouvelApercu(); montrer('salon'); peindreSalon();
  if (document.fonts) for (const f of ['400 30px Titre', '800 20px Texte']) document.fonts.load(f).catch(() => {});
  requestAnimationFrame(boucle);
  /* ---------- Branchement dans la plateforme ----------
     Protocole commun : /mnt/project-files/plateforme/protocole.md. La plateforme lit les manettes et affiche sa pause. */
  function sousPlateforme(v) { plateforme = v; document.body.classList.toggle('plateforme', v); }
  function remplacer(d) { // un robot tient la place d'un joueur débranché, ou la lui rend
    const i = d ? +d.joueur : -1, j = joueurs[i];
    if (!j || !partie || partie.finie) return;
    j.robot = !!d.robot; vue.infos[i].robot = j.robot; partie.joueurs[i].robot = j.robot; partie.joueurs[i].but = null;
    robots[i] = j.robot ? new Robot(i, Math.random) : null; j.sourd = !j.robot;
  }
  function demarrer(d) {
    d = d || {};
    const vus = new Set(), l = (Array.isArray(d.joueurs) ? d.joueurs : []).filter(j => j && typeof j === 'object' && !(j.source && vus.has(j.source)) && vus.add(j.source)).slice(0, MAX);
    if (!l.length) return;
    joueurs.length = 0;
    for (const j of l) joueurs.push({ source: String(j.source || '') || null, nom: 'Manette', surnom: j.nom ? String(j.nom).slice(0, 14) : '', tete: j.tete });
    const ordis = (Array.isArray(d.ordis) ? d.ordis : Array.from({ length: Math.max(0, Math.floor(+d.robots) || 0) }, () => ({}))).filter(j => j && typeof j === 'object').slice(0, MAX - l.length).map(j => ({ nom: j.nom ? String(j.nom).slice(0, 14) : 'Robot', tete: j.tete, couleur: j.couleur, symbole: j.symbole, equipe: j.equipe }));
    if (l.length + ordis.length < 2) ordis.push({ nom: 'Robot', equipe: 1 }); // seul, il faut au moins quelqu'un d'autre
    const tous = [...l, ...ordis];
    let mode = d.mode === 'solo' || d.mode === 'equipes' ? d.mode : 'ensemble', eq = tous.map((j, i) => mode === 'solo' ? i : mode === 'ensemble' ? 0 : Math.max(0, Math.min(3, Math.floor(+j.equipe) || 0)));
    if (mode === 'equipes' && new Set(eq).size < 2) { mode = 'ensemble'; eq = eq.map(() => 0); }
    imposee = { mode, equipes: eq, ordis, couleurs: tous.map(j => j.couleur), symboles: tous.map(j => j.symbole) };
    if (d.son !== undefined) reglerSon(!d.son || d.son.coupe === true);
    const sansSource = joueurs.some(j => !j.source);
    if (sansSource) joueurs.forEach((j, i) => { if (!j.source) j.source = 'absente:' + i; });
    Sons.reveiller(); sousPlateforme(true); commencer();
  }
  const API = { demarrer, remplacer, pause: () => pause(''), reprendre, arreter: () => { if (ecran !== 'salon') auSalon(); }, son: d => reglerSon(!!(d && d.coupe)) };
  function reglerSon(coupe) { if (Sons.muet() !== coupe) { Sons.basculer(); son(); } }
  addEventListener('message', e => {
    if (window.parent === window || e.source !== window.parent || !e.data || typeof e.data.type !== 'string' || !e.data.type.startsWith('kayou:')) return;
    const n = e.data.type.slice(6);
    if (Object.prototype.hasOwnProperty.call(API, n)) API[n](e.data);
  });
  // La vue de chacun, dessinée par son téléphone à partir d'une copie de la partie
  if (window.KayouJeu && KayouJeu.miroir) KayouJeu.miroir({ classes: { Partie, Camp: Partie.Camp, Carte }, sans: ['evts', 'effets', 'rnd'], monde: Rendu.monde, vueDe: (v, p) => Rendu.vueDe(v, p),
    prendre: () => ecran === 'jeu' && partie ? [partie, vue, { couleurs: Rendu.COULEURS, symboles: Rendu.SYMBOLES, tetes: Rendu.TETES }] : null, dessiner: ([p, v, q]) => Rendu.copie(p, v, q) });
  if (window.parent !== window) window.parent.postMessage({ type: 'kayou:pret', jeu: 'cro-macons' }, '*');
  // « avancer » et « etat » servent aussi aux essais automatiques.
  window.CroMacons = Object.assign({ avancer, etat: () => ({ ecran, partie, robots, vue, joueurs, choix }), outils: racine }, API);
})(typeof JEU !== 'undefined' ? JEU : window);
