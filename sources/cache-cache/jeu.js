/* Déroulé : accueil → salon → (choix du chasseur → looks → manche → scores) × n → podium. */
{
  const $ = (s) => document.querySelector(s);
  const cadre = $('#cadre'), ecran = $('#ecran'), hud = $('#hud'), annonce = $('#annonce');
  const son = creerSon(), entrees = window.Manettes || creerEntrees(), signes = creerSignes(), rendu = creerRendu($('#toile'), son);
  const COULEURS = ['#F0382B', '#3F7BFF', '#FFC91F', '#3BE02C', '#A05AFF', '#FF8A1F', '#1FD6D0', '#FF3FA8'];
  const MAX = 8, NOMS_ETAPES = { gauche: 'Pousse à gauche', droite: 'Pousse à droite', haut: 'Pousse en haut', bas: 'Pousse en bas', action: 'Appuie sur le bouton d’action (tirer, valider)', second: 'Appuie sur le second bouton (crier, annuler)', tiers: 'Appuie sur une gâchette', pause: 'Appuie sur le bouton pause' };

  const DUREES = { decor: 15, arme: 12, looks: 15, bilan: 7 };
  let etape = 'accueil', t = 0, humains = [], robots = 0, joueurs = [], partie = null, manche = null, demo = null;
  const EQUIPES = [['Rouges', '#F0382B'], ['Bleus', '#3F7BFF'], ['Jaunes', '#FFC91F'], ['Violets', '#A05AFF']].map(([nom, couleur], id) => ({ id, nom, couleur }));
  const JEUX = { 1: 'Dans la foule', 2: 'Désert de cailloux' }, FOULES = { 1: 'Peu de monde', 2: 'Moyenne', 3: 'Beaucoup de monde' }, NIVEAUX = { 1: 'facile', 2: 'normal', 3: 'difficile' };
  /* Réglages du salon. equipesRobots[i] : équipe du robot i. ordis : robots décrits par la plateforme. */
  const reglages = { jeu: 1, mode: 'solo', foule: 2, equipesRobots: [], ordis: null };
  let ligne = 0, camps = [];
  let pause = null, reglage = null, choix = null, seau = 0, hudCle = '', lent = 0;
  // Les noms peuvent venir de la plateforme : jamais de HTML brut.
  const net = (v) => String(v).slice(0, 16).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
  let plateforme = false;
  const prevenir = (type, d = {}) => { if (plateforme && window.parent !== window) window.parent.postMessage({ type: `kayou:${type}`, jeu: 'cache-cache', ...d }, '*'); };
  const alea = () => Math.floor(Math.random() * 1e9);
  const style = (j) => `style="--c:${j.couleur}"`;
  const pastille = (j) => `<span class="pastille" ${style(j)}>${symboleSVG(j.symbole)}${net(j.nom)}</span>`;
  const taillesDe = (d) => LOOKS[d.id].map((l) => ({ h: 24 + (l.gros ? 4 : 0), q: 34, o: 27, p: 31, d: 28 })[l.g] * (l.k || 1));

  /* ---------- Cadre 16:9 ---------- */
  /* Sur un ordinateur trop lent, l'image s'allège d'elle-même : [largeur la plus grande, qualité du rendu]. */
  const PALIERS = [[1920, 0], [1600, 0], [1366, 1], [1100, 2], [854, 2]]; let palier = 0, plafond = 1920;
  function cadrer() {
    const l = Math.min(innerWidth, innerHeight * 16 / 9), h = l * 9 / 16;
    cadre.style.width = `${l}px`; cadre.style.height = `${h}px`; cadre.style.fontSize = `${h / 50}px`;
    const n = Math.min(1920, l * Math.min(2, devicePixelRatio || 1));
    rendu.taille(Math.min(plafond, n), n); // les textes gardent leur netteté même quand la 3D s'allège
  }

  /* ---------- Accueil et salon ---------- */
  function lancerDemo() {
    const decor = DECORS[Math.floor(Math.random() * DECORS.length)], g = alea(), plan = installerDecor(decor, creerHasard(g));
    const deux = [{ robot: true }, { robot: true }];
    demo = { m: creerManche({ joueurs: deux, chasseurs: [0], arme: ARMES[0], looks: [0, 0], decor: { ...plan, tailles: taillesDe(decor) }, graine: g, compte: 1e9 }), t: 0 };
    rendu.installer(decor, plan, g);
  }
  /* Nom du bouton d'action ou du second bouton, selon ce que le joueur a en main. */
  function touche(j, second) { const n = +String(j?.source).split(':')[1]; return `<span class="touche">${String(j?.source).startsWith('clavier') ? (second ? ['E', ':', 'O', '.'] : ['Espace', 'Entrée', 'U', '0'])[n - 1] : second ? 'bouton de droite' : 'bouton du bas'}</span>`; }
  const aide = (j, h) => (j && !j.robot ? `<p class="aide">${h}</p>` : '');
  function accueil() {
    etape = 'accueil'; hud.hidden = true; annonce.textContent = ''; manche = null; partie = null; lancerDemo();
    ecran.innerHTML = `<div class="accueil"><h1><span>Cache</span>Kayou</h1><div class="bas"><p>Fonds-toi dans la foule, ou deviens un caillou parmi les cailloux.<br>Le chasseur a une arme et peu d’essais. Chacun chasse à son tour.</p><button class="principal" id="jouer" type="button">Jouer</button></div></div>`;
    $('#jouer').onclick = () => { son.reveiller(); salon(); };
    $('#jouer').focus({ preventScroll: true });
  }

  function salon() {
    plateforme = false; etape = 'salon'; hud.hidden = true; annonce.textContent = ''; manche = null; partie = null;
    for (const j of humains) j.pret = false;
    rendu.affiche(vignettes[DECORS[fondMenu].id]);
    ecran.innerHTML = `<div class="page salon"><h2>Qui joue ?</h2><div class="places"></div><div class="salonbas"><table class="commandes"><thead><tr><th></th><th>Bouger</th><th>Rejoindre, agir</th><th>Crier, annuler</th></tr></thead><tbody>
      <tr><td>Manette</td><td>stick ou croix</td><td><span class="touche">bouton du bas</span></td><td><span class="touche">bouton de droite</span></td></tr>
      <tr><td>Clavier 1</td><td><span class="touche">Z Q S D</span></td><td><span class="touche">Espace</span></td><td><span class="touche">E</span></td></tr>
      <tr><td>Clavier 2</td><td><span class="touche">Flèches</span></td><td><span class="touche">Entrée</span></td><td><span class="touche">: ou Maj droite</span></td></tr>
      <tr><td>Clavier 3</td><td><span class="touche">I J K L</span></td><td><span class="touche">U</span></td><td><span class="touche">O</span></td></tr>
      <tr><td>Pavé num.</td><td><span class="touche">8 4 5 6</span></td><td><span class="touche">0</span></td><td><span class="touche">. ou Entrée</span></td></tr>
      </tbody></table><div class="droite"><div class="reglages"></div><p class="info" id="etatsalon"></p><p class="alerte" id="alertemanettes" hidden></p><div class="ligne"><button class="principal" id="partir" type="button" style="font-size:2em">Commencer</button><button id="regler" type="button">Régler une manette</button></div></div></div></div>`;
    $('#partir').onclick = () => { if (!humains.length) rejoindre('clavier:1'); if (humains.length + robots < 2) robots = 3; if (enEquipes() && new Set(presents().map((x) => x.equipe)).size < 2) { son.jouer('annule'); return peindreSalon(); } commencer(); };
    $('#regler').onclick = ouvrirReglage;
    peindreSalon();
  }
  function changerRobots(d) { const r = Math.max(0, Math.min(MAX - Math.max(1, humains.length), robots + d)); if (r !== robots) { robots = r; son.jouer('bouge'); } peindreSalon(); }
  const enEquipes = () => reglages.mode === 'equipes';
  /* Tous ceux du salon, dans l'ordre des places. Chacun porte son équipe ; un nouveau venu va dans la plus petite des deux premières. */
  function presents() {
    const l = [];
    for (let k = 0, r = 0; k < MAX; k++) { const j = humains.find((x) => x.place === k); if (j) l.push({ j, k }); else if (r < robots) l.push({ r: r++, k }); }
    const lire = (x) => (x.j ? x.j.equipe : reglages.equipesRobots[x.r]);
    for (const x of l) if (lire(x) === undefined) { const n = [0, 1].map((e) => l.filter((y) => lire(y) === e).length); changer(x, n[1] < n[0] ? 1 : 0); }
    return l.map((x) => ({ ...x, equipe: lire(x) }));
  }
  function changer(x, e) { if (x.j) x.j.equipe = e; else reglages.equipesRobots[x.r] = e; }
  function regler(quoi, d) {
    const l = presents();
    if (quoi === 0) reglages.jeu = 3 - reglages.jeu;
    else if (quoi === 1) reglages.mode = enEquipes() ? 'solo' : 'equipes';
    else if (quoi === 2) reglages.foule = (reglages.foule + d + 2) % 3 + 1;
    else if (quoi === 3) return changerRobots(d);
    else if (l[quoi - 4]) changer(l[quoi - 4], (l[quoi - 4].equipe + d + 4) % 4);
    son.jouer('bouge'); peindreSalon();
  }
  function rejoindre(id) {
    if (humains.length >= MAX || humains.some((j) => j.source === id)) return;
    const s = entrees.trouver(id), n = [...Array(MAX).keys()].find((k) => !humains.some((j) => j.place === k));
    humains.push({ place: n, nom: `J${n + 1}`, couleur: COULEURS[n], symbole: SYMBOLES[n], source: id, appareil: s ? s.nom : 'Clavier ZQSD', pret: false });
    humains.sort((a, b) => a.place - b.place);
    if (humains.length + robots > MAX) robots = MAX - humains.length;
    son.jouer('valide'); entrees.vibrer(id, 0.5, 150);
  }
  /* Une paire de Joy-Con vaut deux joueurs, ou un seul : au choix, ici. */
  function boutonPaire(j) {
    const p = entrees.trouver(j.source)?.pad; if (!p || !entrees.separable(p)) return '';
    const oui = entrees.separee(p); return oui || /joy|xbox|xinput|x-box/i.test(`${p.id} ${j.appareil}`) ? ` <button type="button" class="paire" data-p="${j.place}">${oui ? 'Réunir L et R' : 'Séparer L et R'}</button>` : '';
  }
  function peindreSalon() {
    if (etape !== 'salon') return;
    const l = presents(), eq = enEquipes(), places = []; ligne = Math.min(ligne, eq ? 3 + l.length : 3);
    for (let k = 0; k < MAX; k++) {
      const n = l.findIndex((x) => x.k === k), x = l[n];
      if (!x) { places.push('<div class="place vide"><p>Appuie sur ton bouton<br>pour rejoindre</p></div>'); continue; }
      const c = x.j || { couleur: COULEURS[k], symbole: SYMBOLES[k], nom: `Robot ${x.r + 1}`, appareil: 'Joue tout seul', pret: true }, e = EQUIPES[x.equipe];
      places.push(`<div class="place prise ${eq && ligne === n + 4 ? 'visee' : ''}" ${style(c)}><span class="nomj">${symboleSVG(c.symbole)}${net(c.nom)}</span><p>${c.appareil}${x.j ? boutonPaire(x.j) : ''}</p><div class="basplace"><span class="etat">${c.pret ? 'Prêt !' : 'Pas encore prêt'}</span>${eq ? `<button type="button" class="equipe" data-n="${n}" style="--e:${e.couleur}" aria-label="Changer l’équipe de ${net(c.nom)}">${e.nom} ▸</button>` : ''}</div></div>`);
    }
    $('.places').innerHTML = places.join('');
    const rang = (i, nom, valeur) => `<div class="reglage ${ligne === i ? 'visee' : ''}"><span>${nom}</span><button type="button" data-q="${i}" data-d="-1" aria-label="${nom} : valeur précédente">◂</button><b>${valeur}</b><button type="button" data-q="${i}" data-d="1" aria-label="${nom} : valeur suivante">▸</button></div>`;
    $('.reglages').innerHTML = rang(0, 'Mode', JEUX[reglages.jeu]) + rang(1, 'Partie', eq ? 'En équipes' : 'Chacun pour soi') + rang(2, reglages.jeu === 2 ? 'Cailloux' : 'Foule', `${reglages.jeu === 2 ? { 1: 'Quelques-uns', 2: 'Beaucoup', 3: 'Partout' }[reglages.foule] : FOULES[reglages.foule]}<small>${NIVEAUX[reglages.foule]}</small>`) + rang(3, 'Robots', robots);
    ecran.querySelectorAll('.reglages button').forEach((b) => { b.onclick = () => { ligne = +b.dataset.q; regler(ligne, +b.dataset.d); }; });
    ecran.querySelectorAll('button.equipe').forEach((b) => { b.onclick = () => regler(+b.dataset.n + 4, 1); });
    ecran.querySelectorAll('button.paire').forEach((b) => { b.onclick = () => { const p = entrees.trouver(humains.find((j) => j.place === +b.dataset.p)?.source)?.pad; if (p) { entrees.separer(p, !entrees.separee(p)); son.jouer('valide'); } }; });
    const nb = l.length, nc = eq ? new Set(l.map((x) => x.equipe)).size : nb, manches = nc < 2 ? 0 : nc <= 3 ? nc * 2 : nc, chef = humains[0];
    $('#etatsalon').textContent = (nb < 2 ? 'Il faut être au moins deux : ajoute un robot si tu es seul.' : nc < 2 ? 'Il faut au moins deux équipes : change quelqu’un de camp.' : `${nb} joueurs, ${manches} manches de ${dureePour(manches)} secondes, ${Math.ceil(manches * (66 + dureePour(manches) + (nb - 1) * 1.8) / 60)} minutes au maximum.`) + (chef ? ` ${chef.nom} règle la partie : haut et bas pour la ligne, gauche et droite pour changer.${eq && humains.length > 1 ? ' Les autres : gauche et droite pour changer d’équipe.' : ''}` : '');
    const al = $('#alertemanettes'); al.hidden = !entrees.bloque;
    if (entrees.bloque) al.textContent = 'Ici, le navigateur bloque les manettes. Le clavier marche : jusqu’à quatre joueurs dessus.';
  }
  function majSalon() {
    let change = false;
    for (const s of entrees.sources) {
      const j = humains.find((x) => x.source === s.id);
      if (!j) { if (s.appui.action) { rejoindre(s.id); change = true; } continue; }
      if (s.appui.action) { j.pret = true; son.jouer('valide'); change = true; }
      if (s.appui.second) { if (j.pret) j.pret = false; else humains = humains.filter((x) => x !== j); son.jouer('annule'); change = true; }
      const d = s.appui.droite ? 1 : s.appui.gauche ? -1 : 0, v = s.appui.bas ? 1 : s.appui.haut ? -1 : 0;
      if (j === humains[0]) {
        if (v) { const n = enEquipes() ? 4 + presents().length : 4; ligne = (ligne + v + n) % n; son.jouer('bouge'); change = true; }
        if (d) regler(ligne, d);
      } else if (d && enEquipes()) regler(4 + presents().findIndex((x) => x.j === j), d);
    }
    // Une manette débranchée ou une paire de Joy-Con séparée libère sa place.
    const reste = humains.filter((j) => entrees.trouver(j.source));
    if (reste.length !== humains.length) { humains = reste; change = true; }
    if (entrees.bloque !== !$('#alertemanettes').hidden) change = true;
    if (change) peindreSalon();
    if (humains.length && humains.every((j) => j.pret)) { if (humains.length + robots >= 2 && (!enEquipes() || new Set(presents().map((x) => x.equipe)).size > 1)) commencer(); else { humains.forEach((j) => { j.pret = false; }); peindreSalon(); } }
  }

  /* ---------- Partie ---------- */
  function commencer() {
    if (humains.length + robots < 2) robots = Math.min(MAX - humains.length, 3);
    const libres = [...Array(MAX).keys()].filter((k) => !humains.some((j) => j.place === k));
    // Les robots prennent les couleurs et symboles que personne n'a, même si la plateforme les a distribués autrement.
    const reste = COULEURS.map((couleur, i) => ({ couleur, symbole: SYMBOLES[i] })).filter((k) => !humains.some((j) => j.symbole === k.symbole || j.couleur.toUpperCase() === k.couleur));
    const parOrdi = (i, k) => (reglages.ordis ? reglages.ordis[i] : { equipe: reglages.equipesRobots[i] ?? k % 2 });
    if (!reglages.ordis) presents(); // donne une équipe à ceux qui n'en ont pas
    joueurs = [...humains.map((j) => ({ ...j, robot: false })), ...libres.slice(0, robots).map((k, i) => ({ nom: `Robot ${i + 1}`, ...(reste[i] || { couleur: COULEURS[k], symbole: SYMBOLES[k] }), ...parOrdi(i, k), robot: true, place: k }))].map((j) => ({ ...j, score: 0, captures: 0 }));
    // Un camp chasse ensemble : une personne en solo, toute une équipe sinon.
    const membres = (e) => joueurs.map((_, i) => i).filter((i) => joueurs[i].equipe === e);
    camps = enEquipes() ? EQUIPES.map((e) => ({ ...e, membres: membres(e.id) })).filter((e) => e.membres.length) : [];
    if (camps.length < 2) camps = joueurs.map((j, i) => ({ nom: j.nom, couleur: j.couleur, solo: true, membres: [i] }));
    debuter();
  }
  function debuter() { partie = { ordre: ordreDesChasseurs(camps.length, Math.random), numero: 0, vus: [] }; nouvelleManche(); }

  /* ---------- Branchement dans une plateforme ----------
   * Protocole commun : plateforme/protocole.md. demarrer({ joueurs: [{ nom, couleur, symbole, source }], robots, son }) saute le salon. source : un identifiant de manettes.js (« pad:0 », « clavier:1 »...).
   * Même chose par message depuis la page parente : { type: 'kayou:demarrer', joueurs, robots }, 'kayou:pause', 'kayou:reprendre', 'kayou:arreter'.
   * Le jeu répond 'kayou:pret', 'kayou:pause', 'kayou:reprise', 'kayou:quitte' et 'kayou:fin' avec le classement. */
  function demarrer(d = {}) {
    const { joueurs: l = [], options: o = {} } = d; arreter();
    const propre = (j, i, nom) => ({ nom: String(j.nom || nom).slice(0, 16), couleur: /^#[0-9a-f]{6}$/i.test(j.couleur) ? j.couleur : COULEURS[i % 8], symbole: SYMBOLES.includes(j.symbole) ? j.symbole : SYMBOLES[i % 8], equipe: [0, 1, 2, 3].includes(j.equipe) ? j.equipe : i % 2 });
    humains = l.slice(0, MAX).map((j, i) => ({ ...propre(j, i, `J${i + 1}`), place: i, source: String(j.source || ''), appareil: 'Manette', pret: true }));
    reglages.mode = d.mode === 'equipes' ? 'equipes' : 'solo'; reglages.foule = [1, 2, 3].includes(+o?.foule) ? +o.foule : 2; reglages.jeu = o?.partie === 'desert' ? 2 : 1;
    reglages.ordis = Array.isArray(d.ordis) ? d.ordis.slice(0, MAX - humains.length).map((j, i) => propre(j || {}, humains.length + i, `Robot ${i + 1}`)) : null;
    robots = reglages.ordis ? reglages.ordis.length : Math.max(0, Math.min(MAX - humains.length, Math.floor(d.robots) || 0));
    if (humains.length + robots < 2) { robots = 2 - humains.length; reglages.ordis = null; }
    plateforme = true; if (typeof d.son === 'boolean') { son.couper(!d.son); montrerSon(); } commencer();
  }
  function arreter() { plateforme = false; reglages.ordis = null; pause?.remove(); pause = null; ecran.inert = false; fermerReglage(); accueil(); }
  /* Une équipe de chasse partage ses essais. Son capitaine choisit le décor et l'arme : un humain si possible, et pas toujours le même. */
  const campActuel = () => camps[partie.ordre[partie.numero]];
  function capitaine() { const l = campActuel().membres, h = l.filter((i) => !joueurs[i].robot), q = h.length ? h : l; return q[partie.ordre.slice(0, partie.numero).filter((x) => x === partie.ordre[partie.numero]).length % q.length]; }
  const etiquette = (c) => (c.solo ? pastille(joueurs[c.membres[0]]) : `<span class="pastille camp" style="--c:${c.couleur}">${c.nom}</span>`);
  const totalCamp = (c, manche) => c.membres.reduce((n, i) => n + joueurs[i].score + (manche ? manche.points[i] : 0), 0);

  const enDesert = () => reglages.jeu === 2, decorChoisi = () => (enDesert() ? DESERT : DECORS[choix.decor]);
  function nouvelleManche() {
    const chasseur = capitaine(), chasseurs = campActuel().membres, j = joueurs[chasseur], seul = chasseurs.length < 2;
    if (partie.vus.length >= DECORS.length) partie.vus = [];
    const libres = DECORS.map((_, i) => i).filter((i) => !partie.vus.includes(i));
    choix = { chasseur, chasseurs, decor: libres[Math.floor(Math.random() * libres.length)], arme: Math.floor(Math.random() * ARMES.length), looks: joueurs.map(() => 0), valides: joueurs.map(() => false), rep: {} };
    manche = null; hud.hidden = true; annonce.textContent = '';
    if (enDesert()) { rendu.affiche(vignettes.desert); return choisirArme(); }
    etape = 'decor'; t = j.robot ? 1.8 : DUREES.decor;
    ecran.innerHTML = `<div class="page"><div class="tete"><h2>${seul ? `${pastille(j)} chasse. Dans quel décor ?` : `Les ${campActuel().nom} chassent. ${pastille(j)}, dans quel décor ?`}<small>Manche ${partie.numero + 1} sur ${partie.ordre.length}. Les décors déjà joués sont grisés.</small></h2><span class="chrono"></span></div><div class="grille g-decors">${DECORS.map((d, i) => `<button type="button" class="carte ${partie.vus.includes(i) ? 'jouee' : ''}" data-i="${i}" ${style(j)}><b>${d.nom}</b></button>`).join('')}</div>${aide(j, `Bouge pour choisir, ${touche(j)} pour valider.`)}</div>`;
    ecran.querySelectorAll('.carte').forEach((b, i) => { b.prepend(vignettes[DECORS[i].id].cloneNode()); b.onclick = () => { if (!j.robot) { choix.decor = i; marquerCarte(i); validerDecor(); } }; });
    marquerCarte(choix.decor);
  }
  /* Un décor déjà joué dans la partie ne peut pas être repris. */
  function validerDecor() { if (partie.vus.includes(choix.decor)) son.jouer('annule'); else choisirArme(); }
  /* Les photos des décors, prêtes avant le premier écran. */
  const vignettes = {}, fondMenu = Math.floor(Math.random() * 10);
  const chargerVignettes = () => Promise.all(Object.entries(VIGNETTES).map(([id, src]) => { const im = vignettes[id] = new Image(); im.alt = ''; im.src = src; return im.decode().catch(() => {}); }));
  const marquerCarte = (n) => { ecran.querySelectorAll('.carte').forEach((b, i) => b.classList.toggle('choisie', i === n)); if (etape === 'decor') rendu.affiche(vignettes[DECORS[n].id]); };

  function choisirArme() {
    const j = joueurs[choix.chasseur], nbCaches = joueurs.length - choix.chasseurs.length; son.jouer('valide');
    etape = 'arme'; t = j.robot ? 1.8 : DUREES.arme;
    ecran.innerHTML = `<div class="page"><div class="tete"><h2>${pastille(j)} choisit son arme<small>${enDesert() ? `Manche ${partie.numero + 1} sur ${partie.ordre.length}. ` : ''}${essaisPour(nbCaches)} essais pour trouver ${nbCaches > 1 ? `les ${nbCaches} joueurs cachés` : 'le joueur caché'}${choix.chasseurs.length > 1 ? ', à partager. Toute l’équipe aura cette arme' : ''}.</small></h2><span class="chrono"></span></div><div class="grille g-armes">${ARMES.map((a) => `<button type="button" class="carte" ${style(j)}><div><b>${a.nom}</b><p>${a.texte}</p></div></button>`).join('')}</div><p class="regle">Chaque tir coûte un essai, même raté. Garde ${j.robot ? 'le second bouton' : touche(j, 1)} enfoncé pour viser sans avancer.</p>${aide(j, `Bouge pour choisir, ${touche(j)} pour valider.`)}</div>`;
    ecran.querySelectorAll('.carte').forEach((b, i) => { b.prepend(rendu.arme(ARMES[i].id)); b.onclick = () => { if (!j.robot) { choix.arme = i; fermerYeux(); } }; });
    marquerCarte(choix.arme);
  }
  const cachesHumains = () => joueurs.map((j, i) => i).filter((i) => !choix.chasseurs.includes(i) && !joueurs[i].robot);
  const chasseursHumains = () => choix.chasseurs.map((i) => joueurs[i]).filter((j) => !j.robot);
  const nomsDe = (l) => l.map((j) => net(j.nom)).join(l.length > 2 ? ', ' : ' et ');

  /* Le décor se peint pendant que tout le monde regarde ailleurs : pas d'à-coup au départ. */
  function preparer() {
    if (choix.plan) return;
    choix.graine = alea(); choix.plan = installerDecor(decorChoisi(), creerHasard(choix.graine)); const c = choix;
    setTimeout(() => { if (choix === c && !c.peint) { c.peint = true; rendu.installer(decorChoisi(), c.plan, c.graine); } }, 120);
  }
  function fermerYeux() {
    const l = chasseursHumains(), j = l[0]; son.jouer('valide'); partie.vus.push(choix.decor);
    if (!l.length || !cachesHumains().length) return choisirLooks();
    preparer(); etape = 'yeux'; t = 3.4;
    ecran.innerHTML = `<div class="yeux" ${style(j)}><div class="paupieres"><i></i><i></i></div><h2>${nomsDe(l)}, ${l.length > 1 ? 'fermez' : 'ferme'} les yeux !</h2><p>${l.length > 1 ? 'Tournez-vous. Vous pourrez les rouvrir à la fanfare' : 'Tourne-toi. Tu pourras les rouvrir quand tu entendras la fanfare'}${String(j.source).startsWith('pad') ? ', quand la manette vibre' : ''}.</p></div>`;
  }
  function choisirLooks() {
    const caches = cachesHumains(), d = decorChoisi();
    choix.looks = joueurs.map((_, i) => (caches.includes(i) ? Math.floor(Math.random() * 30) : Math.floor(Math.random() * 30)));
    if (!caches.length) return lancerManche();
    preparer(); etape = 'looks'; t = DUREES.looks;
    ecran.innerHTML = `<div class="page pagelooks"><div class="tete"><h2>${d.nom} : choisis ton ${enDesert() ? 'caillou' : 'look'}<small>${!chasseursHumains().length ? 'Bouge pour choisir, bouton d’action pour valider.' : `${chasseursHumains().map(pastille).join(' ')} ${chasseursHumains().length > 1 ? 'gardent' : 'garde'} les yeux fermés ! Les autres : bouge pour choisir, bouton d’action pour valider.`}</small></h2><span class="chrono"></span></div><div class="grille g-looks" style="--sol:${d.sol[1]}">${LOOKS[d.id].map((l) => `<button type="button" class="look"><span class="n" style="--n:${Math.min(1, 8.5 / Math.max(...l.nom.split(/[ -]/).map((x) => x.length))).toFixed(2)}">${l.nom}</span></button>`).join('')}</div><p class="regle">${enDesert() ? 'Tu es un caillou : si tu roules, ça se voit. Déplace-toi pendant les tempêtes de sable ! ' : ''}Chaque signe rapporte 1 point s’il change du précédent : enchaîne les boutons, mais tu te feras repérer. Coller le chasseur : +2 par seconde. Éléments cerclés de jaune : +3. Survivre : +15. Cri obligatoire à 1 minute, 30 et 10 secondes de la fin : +5.</p>${tableSignes(caches)}</div>`;
    ecran.querySelectorAll('.look').forEach((b, i) => { b.prepend(rendu.portrait(d, i)); b.onclick = () => { const k = caches.find((x) => !choix.valides[x]); if (k !== undefined) { choix.looks[k] = i; choix.valides[k] = true; son.jouer('valide'); peindreCurseurs(); } }; });
    peindreCurseurs();
  }
  /* Quel bouton fait quoi, pour les appareils vraiment en jeu. */
  const T_MANETTE = ['Bas', 'Droite', 'Gauche', 'Haut', 'L1', 'R1', 'L2', 'R2', 'Stick G', 'Stick D'], T_JOYCON = ['Bas', 'Droite', 'Gauche', 'Haut', 'SL', 'SR', 'L ou R', 'ZL ou ZR', 'Stick', ''];
  const T_CLAVIERS = [['ZQSD', 'Espace', 'E', 'A', 'R', 'F', 'C', 'X', '1', '2', '3'], ['flèches', 'Entrée', ':', '!', ';', 'M', 'ù', '^', '$', ')', '='], ['IJKL', 'U', 'O', 'P', 'Y', 'H', 'N', 'B', '7', '8', '9'], ['numérique', '0', '.', '+', '7', '9', '1', '3', '/', '*', '−']];
  function tableSignes(l) {
    const rangs = new Map();
    for (const i of l) {
      const s = entrees.trouver(joueurs[i].source), nom = `${s?.nom || ''} ${s?.pad?.id || ''}`, n = T_CLAVIERS.findIndex(([k], q) => s?.id === `clavier:${q + 1}` || (/clavier|pavé/i.test(nom) && nom.toLowerCase().includes(k.toLowerCase())));
      if (n >= 0) rangs.set(`Clavier ${T_CLAVIERS[n][0]}`, T_CLAVIERS[n].slice(1)); else if (/joy-con (gauche|droit)/i.test(nom)) rangs.set('Joy-Con', T_JOYCON); else rangs.set('Manette', T_MANETTE);
    }
    return `<table class="commandes signes"><thead><tr><th></th>${SIGNES.map((k) => `<th>${k.nom}</th>`).join('')}</tr></thead><tbody>${[...rangs].map(([n, k]) => `<tr><td>${n}</td>${k.map((x) => `<td>${x ? `<span class="touche">${x}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function peindreCurseurs() {
    const l = cachesHumains();
    ecran.querySelectorAll('.look').forEach((b, i) => {
      b.querySelector('.curseurs')?.remove(); b.style.zIndex = '';
      const ici = l.filter((k) => choix.looks[k] === i); if (!ici.length) return;
      const s = document.createElement('span'); s.className = `curseurs ${ici.length > 1 ? 'serres' : ''}`; b.style.zIndex = 3; s.style.boxShadow = ici.map((k, n) => `0 0 0 ${0.3 * (n + 1)}em ${joueurs[k].couleur}`).join(',');
      s.innerHTML = ici.map((k) => `<i class="${choix.valides[k] ? 'ok' : ''}" ${style(joueurs[k])}>${symboleSVG(joueurs[k].symbole)}${ici.length > 1 ? '' : net(joueurs[k].nom)}${choix.valides[k] ? ' ✓' : ''}</i>`).join(''); b.append(s);
    });
  }
  /* Déplacement dans une grille, avec répétition quand la direction reste tenue. */
  function naviguer(s, n, colonnes, total, dt) {
    const r = choix.rep[s.id] || (choix.rep[s.id] = { t: 0 });
    const d = s.droite ? 'd' : s.gauche ? 'g' : s.bas ? 'b' : s.haut ? 'h' : '';
    if (!d) { r.d = ''; return n; }
    if (d !== r.d) { r.d = d; r.t = 0.32; } else { r.t -= dt; if (r.t > 0) return n; r.t = 0.11; }
    const lignes = Math.ceil(total / colonnes), x = n % colonnes, y = Math.floor(n / colonnes); son.jouer('bouge');
    return d === 'd' ? y * colonnes + (x + 1) % colonnes : d === 'g' ? y * colonnes + (x + colonnes - 1) % colonnes : d === 'b' ? ((y + 1) % lignes) * colonnes + x : ((y + lignes - 1) % lignes) * colonnes + x;
  }

  function lancerManche() {
    preparer(); const d = decorChoisi(), g = choix.graine, plan = choix.plan, secret = chasseursHumains().length > 0 && cachesHumains().length > 0;
    manche = { decor: d, plan, secret, m: creerManche({ joueurs, chasseurs: choix.chasseurs, foule: reglages.foule, duree: dureePour(partie.ordre.length), arme: ARMES[choix.arme], looks: choix.looks, decor: { ...plan, cailloux: d.cailloux, tailles: taillesDe(d) }, graine: g, compte: cachesHumains().length ? REGLES.compte : 3 }) };
    if (!choix.peint) { choix.peint = true; rendu.installer(d, plan, g); }
    demo = null; ecran.innerHTML = ''; hud.hidden = false; hudCle = ''; etape = 'manche'; seau = 0; dernierTic = 0; monterHud();
  }
  let dernierTic = 0;

  /* Le bandeau se monte une fois par manche, puis se met à jour sur place : les « +1 » ont le temps de s'envoler. */
  let cases = [];
  function monterHud() {
    const { m } = manche, chasse = m.chasseurs.map((c) => c.joueur), eq = !camps[0].solo;
    const bloc = (i) => `<div class="bloc joueur" data-i="${i}" ${eq ? `style="--e:${EQUIPES[joueurs[i].equipe].couleur}"` : ''}>${pastille(joueurs[i])}<strong></strong><div class="gauge" ${style(joueurs[i])}><i></i></div><div class="gains" ${style(joueurs[i])}></div></div>`;
    hud.className = `${joueurs.length > 5 ? 'long' : ''} ${eq ? 'eneq' : ''}`;
    hud.innerHTML = `<div class="chasse"><div class="rangee">${chasse.map(bloc).join('')}</div><div class="bloc munitions"><div class="essais"></div><span class="essaist"></span></div></div>
      <div class="centre"><div class="bloc temps"></div>${eq ? `<div class="totaux">${camps.map((c) => `<span class="pastille" style="--c:${c.couleur}">${c.nom} <b></b></span>`).join('')}</div>` : ''}</div>
      <div class="caches">${joueurs.map((_, i) => i).filter((i) => !chasse.includes(i)).map(bloc).join('')}</div>`;
    cases = []; hud.querySelectorAll('.joueur').forEach((e) => { e.querySelector('.pastille').style.setProperty('--n', Math.min(1.25, (joueurs.length > 5 ? 6.4 : 7.8) / (joueurs[+e.dataset.i].nom.length + 1)).toFixed(2)); cases[+e.dataset.i] = { e, total: e.querySelector('strong'), jauge: e.querySelector('.gauge i'), gains: e.querySelector('.gains') }; });
    hudCle = ''; peindreHud();
  }
  function peindreHud() {
    const { m } = manche, sec = Math.ceil(m.phase === 'jeu' ? Math.max(0, m.t) : m.phase === 'compte' ? m.duree : 0);
    const cle = `${sec}|${m.essais}|${m.phase}|${m.points.join()}|${m.fantomes.length}|${joueurs.map((j) => j.nom).join()}`;
    if (cle === hudCle) return; hudCle = cle;
    const tp = hud.querySelector('.temps'); tp.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; tp.classList.toggle('vite', m.phase === 'jeu' && sec <= 10);
    hud.querySelector('.essais').innerHTML = Array.from({ length: m.essaisMax }, (_, i) => `<i class="${i < m.essais ? '' : 'vide'}"></i>`).join('');
    hud.querySelector('.essaist').textContent = `${m.essais} essai${m.essais > 1 ? 's' : ''}`;
    // Toutes les jauges ont la même échelle : on compare d'un coup d'œil.
    const totaux = joueurs.map((j, i) => j.score + m.points[i]), max = Math.max(50, ...totaux);
    cases.forEach((k, i) => { k.total.textContent = totaux[i]; k.jauge.style.width = `${totaux[i] / max * 100}%`; k.e.classList.toggle('mort', m.fantomes.some((f) => f.joueur === i)); });
    hud.querySelectorAll('.totaux b').forEach((b, i) => { b.textContent = totalCamp(camps[i], m); });
  }
  /* Un gain s'affiche tout de suite sous le nom. Le chasseur le voit aussi, et c'est voulu. */
  function gagner(e) {
    const k = cases[e.joueur]; if (!k) return;
    const g = document.createElement('span'); g.textContent = `+${e.n}`; if (e.n >= 10) g.className = 'gros'; g.style.left = `${(k.n = ((k.n || 0) + 1) % 3) * 32}%`;
    while (k.gains.childElementCount > 3) k.gains.firstChild.remove();
    k.gains.append(g); k.e.style.setProperty('--j', joueurs[e.joueur].couleur); k.e.classList.remove('gagne'); void k.e.offsetWidth; k.e.classList.add('gagne');
    setTimeout(() => g.remove(), e.n >= 10 ? 1800 : 1000);
  }

  function annoncer() {
    const { m, secret } = manche, l = m.chasseurs.map((c) => joueurs[c.joueur]), hum = l.filter((j) => !j.robot), plus = l.length > 1; let h = '';
    if (rendu.occupe) h = ''; // rien ne doit recouvrir le nom d'un mort
    else if (m.phase === 'compte') {
      const s = Math.ceil(m.t);
      h = secret ? `${nomsDe(hum)}, yeux fermés : ${s}<small>Les autres : mêlez-vous ${enDesert() ? 'aux cailloux' : 'à la foule'}.</small>` : cachesHumains().length ? `${s}<small>Ton nom est au-dessus de toi. Mêle-toi ${enDesert() ? 'aux cailloux' : 'à la foule'}.</small>` : `Prépare-toi : ${s}`;
      if (s !== dernierTic && s <= 3) { son.jouer('tic'); } dernierTic = s;
    } else if (m.phase === 'jeu') {
      if (m.t > m.duree - 2) h = !hum.length ? 'La chasse commence !' : `${nomsDe(hum)}, ${hum.length > 1 ? 'ouvrez' : 'ouvre'} les yeux !`;
      const cri = REGLES.crisForces.map((x) => m.t - x).find((x) => x > 0 && x <= 3);
      if (cri) h = `<small>Cri obligatoire dans ${Math.ceil(cri)}</small>`; else if (m.tempete > REGLES.tempeteDuree - 1.6) h = 'Tempête de sable !'; else if (m.criForce !== null && m.temps - m.criForce < 1.3) h = 'Tout le monde crie !';
      const s = Math.ceil(m.t); if (s <= 5 && s !== dernierTic) son.jouer('tic'); dernierTic = s;
    } else {
      const n = m.persos.filter((p) => p.joueur >= 0 && !p.mort).length;
      h = m.fin === 'pris' ? `${plus ? `Les ${campActuel().nom} ont` : `${net(l[0].nom)} a`} trouvé tout le monde !` : m.fin === 'essais' ? `Plus d’essais !<small>${n} joueur${n > 1 ? 's' : ''} encore caché${n > 1 ? 's' : ''}</small>` : `Temps écoulé !<small>${n} joueur${n > 1 ? 's' : ''} encore caché${n > 1 ? 's' : ''}</small>`;
    }
    if (annonce.innerHTML !== h && annonce.dataset.h !== h) { annonce.innerHTML = h; annonce.dataset.h = h; }
  }

  const tenus = new Map(); // boutons déjà enfoncés à l'image d'avant
  function commandes() {
    return joueurs.map((j) => {
      const s = !j.robot && entrees.trouver(j.source); if (!s) return {};
      const l = signes.lire(s), avant = tenus.get(s.id) || l; tenus.set(s.id, l);
      return { x: s.x, y: s.y, action: s.appui.action, vise: s.second, signe: l.findIndex((v, i) => v && !avant[i]) };
    });
  }
  let gel = 0; // court arrêt sur image à l'impact
  function majManche(dt) {
    const { m } = manche;
    // La mort d'un joueur arrête l'action le temps de l'annonce.
    if (gel > 0) gel -= dt;
    else if (!rendu.occupe) {
      seau = Math.min(seau + dt, 0.1);
      let c = commandes(); if (tampon) c = c.map((k, i) => ({ ...k, action: k.action || tampon[i].action, signe: k.signe >= 0 ? k.signe : tampon[i].signe }));
      tampon = c;
      while (seau >= 1 / 60) {
        m.avancer(1 / 60, c); seau -= 1 / 60; tampon = null;
        c = c.map((k) => ({ ...k, action: false, signe: -1 }));
        const evts = m.evenements.splice(0); let stop = false;
        for (const e of evts) {
          rendu.recevoir(e, joueurs);
          const src = e.joueur >= 0 && joueurs[e.joueur] && joueurs[e.joueur].source;
          if (e.type === 'points') { gagner(e); if (e.quoi === 'suivi' && src) entrees.vibrer(src, 0.25, 60); }
          if (e.type === 'criForce') { son.jouer('tic'); for (const j of joueurs) if (!j.robot) entrees.vibrer(j.source, 0.6, 200); }
          if (e.type === 'objet' && src) entrees.vibrer(src, 0.45, 110);
          if (e.type === 'chatouille' && src) entrees.vibrer(src, 0.9, 500);
          if (e.type === 'refus' && !joueurs[e.joueur].robot) { son.jouer('tic'); entrees.vibrer(src, 0.15, 40); }
          if (e.type === 'tir' && !joueurs[e.joueur].robot) entrees.vibrer(src, 0.6, 120);
          if (e.type === 'mort' && e.joueur >= 0) { stop = true; if (src) entrees.vibrer(src, 1, 700); }
          if (e.type === 'debut') { son.jouer('debut'); for (const j of chasseursHumains()) entrees.vibrer(j.source, 0.8, 400); }
          if (e.type === 'fin') son.jouer('fin');
        }
        if (evts.some((e) => e.type === 'mort' || (e.type === 'impact' && e.arme === 'piano'))) { gel = 0.08; seau = 0; break; }
        if (stop) { seau = 0; break; }
      }
    }
    rendu.dessiner(m, joueurs, dt, { marqueurs: m.phase === 'compte' && m.t > 0.8 });
    if (!rendu.occupe) son.ambiance(manche.decor.id, m.temps);
    peindreHud(); annoncer();
    if (m.phase === 'fin' && m.t <= 0 && !rendu.occupe) bilan();
  }
  let tampon = null;

  function bilan() {
    const { m } = manche;
    joueurs.forEach((j, i) => { j.score += m.points[i]; j.captures += (m.detail[i].captures || 0) / REGLES.points.capture; });
    partie.numero += 1; hud.hidden = true; annonce.textContent = ''; annonce.dataset.h = '';
    if (partie.numero >= partie.ordre.length) return podium();
    etape = 'bilan'; t = DUREES.bilan; rendu.affiche(vignettes[manche.decor.id]);
    const max = Math.max(1, ...joueurs.map((j) => j.score)), noms = { captures: 'trouvés', toutPris: 'tout le monde trouvé', objets: 'objets', tour: 'tour complet', survie: 'jamais trouvé', signes: 'signes et paroles', cris: 'cris obligatoires', dores: 'élément doré', leurre: 'chasseur leurré', suivi: 'collé au chasseur' };
    const l = joueurs.map((j, i) => ({ j, i })).sort((a, b) => b.j.score - a.j.score);
    ecran.innerHTML = `<div class="voile"><h2>Scores après la manche ${partie.numero} sur ${partie.ordre.length}</h2>${camps[0].solo ? '' : `<p class="totaux">${[...camps].sort((a, b) => totalCamp(b) - totalCamp(a)).map((c) => `<span class="pastille" style="--c:${c.couleur}">${c.nom} ${totalCamp(c)}</span>`).join(' ')}</p>`}<ol class="scores">${l.map(({ j, i }) => `<li>${pastille(j)}<div class="barre" ${style(j)}><i style="width:${j.score / max * 100}%"></i><span>${Object.entries(m.detail[i]).map(([k, v]) => `+${v} ${noms[k]}`).join(', ') || 'rien cette fois'}</span></div><strong>${j.score}</strong></li>`).join('')}</ol><div class="pied"><p style="font-size:1.5em">${campActuel().membres.length > 1 ? 'Prochaine équipe à chasser' : 'Prochain chasseur'} : ${etiquette(campActuel())}</p><button class="principal" style="font-size:1.8em" id="suite" type="button">Continuer</button></div>${aideTous('pour continuer')}</div>`;
    $('#suite').onclick = nouvelleManche;
  }
  /* Même aide pour tous, quand n'importe qui peut avancer. */
  function aideTous(quoi) { const h = joueurs.filter((j) => !j.robot); return h.length ? aide(h[0], `${[...new Set(h.map((j) => touche(j)))].join(' ou ')} ${quoi}.`) : ''; }
  function podium() {
    etape = 'podium'; t = 1.5; son.jouer('debut'); rendu.affiche(vignettes[manche.decor.id]);
    // Une marche par camp : un joueur en solo, une équipe entière sinon.
    const l = camps.map((c) => ({ ...c, score: totalCamp(c), captures: c.membres.reduce((n, i) => n + joueurs[i].captures, 0) })).sort((a, b) => b.score - a.score || b.captures - a.captures), eq = !l[0].solo;
    const haut = [46, 34, 22], rang = (c) => l.filter((k) => k.score > c.score || (k.score === c.score && k.captures > c.captures)).length, premiers = l.filter((c) => !rang(c)), places = l.slice(0, 3).map((c) => [c, rang(c)]);
    const vue = [places[1], places[0], places[2]].filter(Boolean);
    prevenir('fin', { classement: l.flatMap((c) => [...c.membres].sort((a, b) => joueurs[b].score - joueurs[a].score).map((i) => ({ rang: 1 + rang(c), joueur: i, nom: joueurs[i].nom, score: joueurs[i].score, robot: joueurs[i].robot, ...(eq ? { equipe: c.id } : {}) }))) });
    ecran.innerHTML = `<div class="voile"><h2>${premiers.length > 3 ? `Égalité à ${premiers.length} !` : premiers.length > 1 ? `Égalité ! ${premiers.map(etiquette).join(' ')}` : eq ? `Les ${etiquette(l[0])} gagnent la partie !` : `${etiquette(l[0])} gagne la partie !`}</h2><div class="podium">${vue.map(([c, i]) => `<div class="marche ${eq ? 'large' : ''}" ${eq ? `style="width:${Math.max(12, c.membres.length * 4 + 3)}em"` : ''}>${etiquette(c)}<div class="membres" data-m="${c.membres.join()}"></div><div style="--c:${c.couleur}" class="socle h${i}">${c.score}</div></div>`).join('')}</div>${eq ? `<p>${l.flatMap((c) => c.membres).map((i) => `${pastille(joueurs[i])} ${joueurs[i].score}`).join(' &nbsp; ')}</p>` : l.length > 3 ? `<p>${l.slice(3).map((c) => `${etiquette(c)} ${c.score}`).join(' &nbsp; ')}</p>` : ''}<div class="pied"><button class="principal" style="font-size:1.9em" id="encore" type="button">Rejouer</button><button id="retour" type="button">Changer les joueurs</button></div>${aideTous('pour rejouer')}</div>`;
    vue.forEach(([, i]) => ecran.querySelectorAll(`.h${i}`).forEach((e) => { e.style.height = `${haut[i] / 11}em`; }));
    ecran.querySelectorAll('.membres').forEach((e) => { for (const i of e.dataset.m.split(',')) e.append(portraitChasseur(joueurs[+i])); });
    $('#encore').onclick = commencer; $('#retour').onclick = () => { prevenir('quitte'); salon(); };
  }
  const portraits = new Map(); // photos des joueurs, une par personnage et couleur
  function portraitChasseur(j) { const cle = j.symbole + j.couleur; if (!portraits.has(cle)) portraits.set(cle, rendu.portraitChasseur(j)); const s = portraits.get(cle), k = document.createElement('canvas'); k.width = s.width; k.height = s.height; k.getContext('2d').drawImage(s, 0, 0); return k; }

  /* ---------- Pause et réglage ---------- */
  let sortie = 0;
  /* muette : la plateforme affiche son propre écran de pause, le jeu se fige seulement. */
  function mettrePause(raison, muette = false) {
    if (pause && muette) { pause.muette = pause.hidden = true; return; }
    if (pause || ['accueil', 'salon', 'podium'].includes(etape)) return;
    pause = document.createElement('div'); pause.className = 'boite'; pause.raison = raison || 'La partie attend.'; sortie = 0; pause.muette = muette; pause.hidden = muette;
    ecran.inert = true; cadre.append(pause); peindrePause(); prevenir('pause');
  }
  function peindrePause() {
    const perdu = joueurs.find((j) => !j.robot && !j.source);
    pause.perdu = perdu;
    pause.innerHTML = perdu
      ? `<h2>${pastille(perdu)} n’a plus de manette</h2><p>Appuie sur le bouton d’action de la manette qui doit jouer pour ${net(perdu.nom)}. C’est la même ou une autre, au choix.</p><div class="ligne"><button type="button" id="robot">Un robot joue à sa place</button><button type="button" id="quitter">Quitter la partie</button></div>`
      : `<h2>Pause</h2><p>${pause.raison}</p><div class="ligne"><button class="principal" type="button" id="reprendre" style="font-size:2em">Reprendre</button><button type="button" id="quitter">Quitter la partie</button></div><p class="info">À la manette : bouton d’action pour reprendre. Garde le second bouton enfoncé deux secondes pour quitter.</p><div class="jauge"><i></i></div>`;
    if (perdu) $('#robot').onclick = () => { perdu.robot = true; perdu.nom = `Robot ${perdu.nom}`; hudCle = ''; peindrePause(); };
    else $('#reprendre').onclick = reprendre;
    const q = $('#quitter'); q.onclick = () => { if (q.dataset.sur) quitter(); else { q.dataset.sur = 1; q.textContent = 'Sûr ? Clique encore pour quitter'; } };
  }
  function majPause(dt) {
    if (pause.muette) return;
    const s = entrees.sources;
    if (pause.perdu) {
      const libre = s.find((x) => x.appui.action && !joueurs.some((j) => j.source === x.id));
      if (libre) { pause.perdu.source = libre.id; pause.perdu.appareil = libre.nom; const h = humains.find((j) => j.place === pause.perdu.place); if (h) { h.source = libre.id; h.appareil = libre.nom; } entrees.vibrer(libre.id, 0.6, 200); son.jouer('valide'); pause.raison = 'Toutes les manettes sont là.'; peindrePause(); }
      return;
    }
    if (perdre()) return peindrePause();
    const miens = s.filter((x) => joueurs.some((j) => j.source === x.id));
    if (miens.some((x) => x.appui.pause || x.appui.action)) return reprendre();
    sortie = miens.some((x) => x.second) ? sortie + dt : 0;
    const g = pause.querySelector('.jauge i'); if (g) g.style.width = `${Math.min(100, sortie * 50)}%`;
    if (sortie >= 2) quitter();
  }
  /* Une manette perdue ne récupère jamais sa place toute seule : deux manettes identiques pourraient s'échanger. */
  function perdre() { if (plateforme) return 0; let n = 0; // la plateforme gère elle-même les manettes perdues
    for (const j of joueurs) if (!j.robot && j.source && !entrees.trouver(j.source)) { j.source = null; n++; } return n; }
  function quitter() { reprendre(); prevenir('quitte'); salon(); }
  function reprendre() { if (joueurs.some((j) => !j.robot && !j.source)) return; pause?.remove(); pause = null; ecran.inert = false; tampon = null; prevenir('reprise'); }
  function ouvrirReglage() {
    if (reglage) return;
    ecran.inert = true;
    reglage = { r: entrees.creerReglage(), vue: '', boite: document.createElement('div') };
    reglage.boite.className = 'boite'; cadre.append(reglage.boite);
  }
  function majReglage() {
    const { r, boite } = reglage; r.avancer(); const e = r.etat(), cle = `${e.choisi}|${e.numero}|${e.refus}`, refus = { pris: 'Ce bouton est déjà pris, choisis-en un autre.', paire: 'Deux Joy-Con réunis n’ont pas besoin de réglage.', perdue: 'La manette est débranchée. Rebranche-la ou annule.' }[e.refus];
    if (e.fini) { fermerReglage(); son.jouer('valide'); return; }
    if (cle === reglage.vue) return; reglage.vue = cle;
    boite.innerHTML = `<h2>Régler une manette</h2><p>${e.choisi === null ? 'Appuie sur n’importe quel bouton de la manette à régler. À faire seulement si elle répond mal.' : `${NOMS_ETAPES[e.etape]}, puis relâche. Étape ${e.numero + 1} sur ${e.total}.`}</p>${refus ? `<p class="alerte">${refus}</p>` : ''}<div class="ligne">${e.facultatif ? '<button type="button" id="passer">Passer cette étape</button>' : ''}<button type="button" id="annuler">Annuler</button><button type="button" id="oublier">Effacer tous les réglages</button></div>`;
    if (e.facultatif) $('#passer').onclick = () => r.passer();
    $('#annuler').onclick = fermerReglage; $('#oublier').onclick = () => { entrees.oublierReglages(); fermerReglage(); };
  }
  function fermerReglage() { reglage?.boite.remove(); reglage = null; ecran.inert = false; }

  /* ---------- Boucle ---------- */
  function image(dt) {
    if (vueDe !== etape) { vueDe = etape; vueAu = performance.now(); }
    entrees.fusion = etape === 'accueil' || etape === 'salon'; // en partie, garder L et R ne sépare pas deux Joy-Con
    entrees.lire();
    const s = entrees.sources;
    if (reglage) return majReglage();
    if (pause) return majPause(dt);
    if (etape === 'accueil') {
      demo.t += dt; demo.m.avancer(Math.min(dt, 0.05), []); demo.m.evenements.length = 0; rendu.dessiner(demo.m, [], dt, { demo: true });
      if (demo.t > 14) lancerDemo();
      if (s.some((x) => x.appui.action)) { son.reveiller(); salon(); }
      return;
    }
    if (etape === 'salon') return majSalon();
    if (etape !== 'podium') {
      if (s.some((x) => x.appui.pause)) return mettrePause();
      if (perdre() || joueurs.some((j) => !j.robot && !j.source)) return mettrePause();
    }
    if (etape === 'manche') return majManche(dt);
    const avant = Math.ceil(t); t -= dt;
    const chrono = ecran.querySelector('.chrono'); if (chrono && Math.ceil(t) !== avant | chrono.textContent === '') chrono.textContent = Math.max(0, Math.ceil(t));
    const chef = choix && joueurs[choix.chasseur], sc = chef && !chef.robot && entrees.trouver(chef.source);
    if (etape === 'decor') {
      if (sc) { const n = naviguer(sc, choix.decor, 5, 10, dt); if (n !== choix.decor) { choix.decor = n; marquerCarte(n); } }
      if (sc && sc.appui.action) validerDecor();
      else if (t <= 0) { if (partie.vus.includes(choix.decor)) choix.decor = DECORS.findIndex((_, i) => !partie.vus.includes(i)); choisirArme(); }
    } else if (etape === 'arme') {
      if (sc) { const n = naviguer(sc, choix.arme, 3, 6, dt); if (n !== choix.arme) { choix.arme = n; marquerCarte(n); } }
      if ((sc && sc.appui.action) || t <= 0) fermerYeux();
    } else if (etape === 'yeux') { if (t <= 0) choisirLooks(); } else if (etape === 'looks') {
      let change = false;
      for (const i of cachesHumains()) {
        const e = entrees.trouver(joueurs[i].source); if (!e) continue;
        if (!choix.valides[i]) { const n = naviguer(e, choix.looks[i], 10, 30, dt); if (n !== choix.looks[i]) { choix.looks[i] = n; change = true; } }
        if (e.appui.action && !choix.valides[i]) { choix.valides[i] = true; son.jouer('valide'); change = true; } else if (e.appui.second && choix.valides[i]) { choix.valides[i] = false; son.jouer('annule'); change = true; }
      }
      if (change) peindreCurseurs();
      if (cachesHumains().every((i) => choix.valides[i])) t = Math.min(t, 0.5);
      if (t <= 0) lancerManche();
    } else if (etape === 'bilan') { if (t <= 0 || (t < DUREES.bilan - 1.2 && s.some((x) => x.appui.action && joueurs.some((j) => j.source === x.id)))) nouvelleManche(); } else if (etape === 'podium') { if (t <= 0 && s.some((x) => x.appui.action && joueurs.some((j) => j.source === x.id))) commencer(); }
  }

  let avant = performance.now(), vueDe = '', vueAu = 0;
  const alerteSon = $('#alerteson'), mesure = { somme: 0, n: 0 };
  let erreurs = 0;
  /* Une erreur isolée passe ; trente de suite ramènent au salon, avec un mot d'explication. */
  function secourir() {
    erreurs = 0; pause?.remove(); pause = null; ecran.inert = false; prevenir('quitte'); salon();
    const p = document.createElement('p'); p.className = 'alerte'; p.textContent = 'Désolé, la partie s’est arrêtée à cause d’une erreur du jeu. Vous pouvez en relancer une.'; $('.places').before(p);
  }
  // Le second clic d'un double-clic ne doit pas valider l'écran suivant.
  ecran.addEventListener('click', (e) => { if (['salon', 'decor', 'arme', 'looks', 'bilan', 'podium'].includes(etape) && (vueDe !== etape || performance.now() - vueAu < 300)) { e.stopPropagation(); e.preventDefault(); } }, true);
  function boucle(maintenant) {
    const reel = maintenant - avant, dt = Math.min(0.1, Math.max(0, reel / 1000)); avant = maintenant;
    // Au-dessus de 22 ms en moyenne pendant une seconde et demie de jeu, on descend d'un palier, jusqu'à la fin de la visite.
    if (palier < PALIERS.length - 1 && (etape === 'manche' || etape === 'accueil') && !pause && reel > 0 && reel < 400) { mesure.somme += reel; mesure.n += 1; if (mesure.somme > 1500 && mesure.n > 5) { if (mesure.somme / mesure.n > 22) { [plafond, mesure.q] = PALIERS[++palier]; rendu.qualite(mesure.q); cadrer(); } mesure.somme = mesure.n = 0; } }
    requestAnimationFrame(boucle); // demandé d'abord : une erreur ne doit pas figer le jeu
    if (alerteSon.hidden === son.dort) alerteSon.hidden = !son.dort;
    try { image(dt); erreurs = 0; } catch (e) { console.error(e); erreurs++; if (plateforme ? erreurs === 90 : erreurs >= 30) { if (plateforme) prevenir('erreur'); else secourir(); } }
    cadre.classList.toggle('enjeu', etape === 'manche'); cadre.classList.toggle('auxlooks', etape === 'looks'); cadre.classList.toggle('plateforme', plateforme); hud.classList.toggle('efface', etape === 'manche' && !!rendu.occupe);
  }
  addEventListener('resize', cadrer);
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { try { son.reveiller(); } catch (e) { console.error(e); } }, { passive: true });
  // Un clic ne doit pas laisser le focus sur un bouton : Espace et Entrée servent à jouer.
  addEventListener('pointerup', () => setTimeout(() => document.activeElement?.blur?.(), 0));
  const montrerSon = () => { $('#b-son').textContent = `Son ${son.niveau}`; };
  $('#b-son').onclick = () => { son.basculer(); montrerSon(); };
  $('#b-plein').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  $('#b-pause').onclick = () => (pause ? reprendre() : mettrePause());
  document.addEventListener('visibilitychange', () => { if (document.hidden) mettrePause('La partie s’est arrêtée quand tu as changé de fenêtre.'); });

  // Les enseignes des décors sont peintes avec la police : l'attendre, mais pas plus d'une seconde et demie.
  const pret = chargerVignettes();
  Promise.race([Promise.all([pret, document.fonts?.load ? document.fonts.load('40px Titre') : 0]), new Promise((r) => { setTimeout(r, 2500); })]).catch(() => {}).then(() => { cadrer(); if (!partie) accueil(); avant = performance.now(); requestAnimationFrame(boucle); if (window.parent !== window) window.parent.postMessage({ type: 'kayou:pret', jeu: 'cache-cache' }, '*'); });
  /* Un robot tient la place d'un joueur débranché, ou la lui rend. */
  function remplacer(d) {
    const j = joueurs[d?.joueur]; if (!j || !j.source) return;
    j.robot = !!d.robot;
    if (j.robot && choix && j === joueurs[choix.chasseur] && (etape === 'decor' || etape === 'arme')) t = Math.min(t, 1.8);
  }
  const API = { demarrer, remplacer, pause: () => mettrePause('', plateforme), reprendre, arreter, son: (d) => { son.couper(!!d?.coupe); montrerSon(); } };
  addEventListener('message', (e) => {
    if (window.parent === window || e.source !== window.parent || typeof e.data?.type !== 'string' || !e.data.type.startsWith('kayou:')) return;
    const n = e.data.type.slice(6); if (Object.hasOwn(API, n)) API[n](['demarrer', 'son', 'remplacer'].includes(n) ? e.data : undefined);
  });
  window.cacheCache = { ...API, get etat() { return { etape, manche, joueurs, choix, partie, humains, robots }; }, image, salon };
}
