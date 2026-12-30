/* Accueil, joueurs, lancement des jeux, pause et scores de la soirée.
 * La plateforme lit seule les manettes. Chaque jeu tourne dans une iframe et reçoit une manette propre par joueur (voir hote.js). */
(() => {
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const net = (v) => String(v).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
  // Téléphones servant de manettes : possible sur le site, pas dans la page Claude.
  let liaison = null;
  const telephones = creerTelephones({ room: liaisonHote().then((l) => { liaison = l; $('[data-faire=telephone]').hidden = !l; return l?.room; }) });
  const entrees = creerEntrees({ autresPads: () => telephones.pads() }), son = creerSon(), scene = (() => { try { return creerScene($('#decor')); } catch { return sceneSimple(); } })();
  const POSITIONS = [3, 4, 2, 5, 1, 6, 0, 7]; // J1 et J2 près du feu, les suivants vers les bords
  const TOUCHES = { 'clavier:1': { bouger: 'Z Q S D', action: 'Espace', second: 'E', tiers: 'A', bas: 'S' }, 'clavier:2': { bouger: 'Flèches', action: 'Entrée', second: ':', tiers: '!', bas: '↓' }, 'clavier:3': { bouger: 'I J K L', action: 'U', second: 'O', tiers: 'P', bas: 'K' }, 'clavier:4': { bouger: '8 4 5 6', action: '0', second: '.', tiers: '+', bas: '5' } };
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let ecran = 'feu', joueurs = [], jeu = null, page = null, partie = null, panneau = null, vise = null, dernierJeu = 0;
  // Une sauvegarde abîmée ne doit jamais bloquer la page : chaque champ est vérifié.
  function lireGarde(g) {
    if (!g || typeof g !== 'object') return; const huit = (l, ok) => Array.isArray(l) && l.length === 8 && l.every(ok);
    if (huit(g.tetes, (v) => Number.isInteger(v) && v >= 0 && v < 8) && new Set(g.tetes).size === 8) garde.tetes = g.tetes;
    if (huit(g.os, (v) => Number.isInteger(v) && v >= 0) && Date.now() - g.date < 12 * 3600e3) garde.os = g.os;
    if (Array.isArray(g.noms)) garde.noms = Array.from({ length: 8 }, (_, i) => (typeof g.noms[i] === 'string' ? g.noms[i].slice(0, 8) : ''));
    for (const k of ['equipes', 'equipesOrdis']) if (Array.isArray(g[k])) garde[k] = g[k].slice(0, 8).map((v) => (Number.isInteger(v) && v >= 0 && v < 4 ? v : null));
    if (g.options && typeof g.options === 'object') for (const j of JEUX) if (g.options[j.id] && typeof g.options[j.id] === 'object') garde.options[j.id] = g.options[j.id];
  }
  let garde = { options: {}, tetes: [0, 1, 2, 3, 4, 5, 6, 7], noms: [], equipes: [], equipesOrdis: [], os: Array(8).fill(0), date: 0 };
  try { const g = JSON.parse(localStorage.getItem('kayou.soiree')); lireGarde(g); } catch { /* première visite */ }
  { const o = garde.options?.['ptero-squad']; if (o && !o.jeu) o.vue = 'auto'; } // la vue automatique est arrivée avec le mode Battle
  const sauver = () => { garde.date = Date.now(); try { localStorage.setItem('kayou.soiree', JSON.stringify(garde)); } catch { /* gardé pour cette session */ } };

  /* ---------- Petits outils d'affichage ---------- */
  const GLYPHES = { action: 2, second: 1, haut: 0, gauche: 3 };
  function glyphe(nom) {
    if (nom.startsWith('signes:')) return [glyphe('gauche') + glyphe('haut'), '<kbd>L1 R1 L2 R2</kbd>', '<kbd>clics des sticks</kbd>'][+nom[7]];
    if (nom === 'tiers') return '<kbd>gâchette</kbd>'; if (nom === 'bouger') return '<kbd>stick</kbd>'; if (nom === 'monter') return '<kbd>stick ↑</kbd>'; if (nom === 'tierssecond') return `<kbd>gâchette</kbd> ${glyphe('second')}`; if (nom === 'bas') return '<kbd>stick ↓</kbd>'; if (nom === 'bastiers') return '<kbd>stick ↓ + gâchette</kbd>'; if (nom === 'pause') { const l = new Set(joueurs.map((j) => (/Xbox/.test(j.appareil) ? 'Menu' : /PS5|PlayStation/.test(j.appareil) ? 'Options' : /Switch|Joy/.test(j.appareil) ? '+ ou −' : '')).filter(Boolean)); return `<kbd>${l.size === 1 ? [...l][0] : 'Pause'}</kbd>`; }
    const p = [[12, 5.5], [18.5, 12], [12, 18.5], [5.5, 12]]; return `<span class="bouton" role="img" aria-label="${{ action: 'bouton du bas', second: 'bouton de droite', gauche: 'bouton de gauche', haut: 'bouton du haut' }[nom]}"><svg viewBox="0 0 24 24">${p.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === GLYPHES[nom] ? 4.2 : 2.6}" fill="${i === GLYPHES[nom] ? '#ffc93c' : '#8d7768'}"/>`).join('')}</svg></span>`;
  }
  let motT = 0; function dire(t) { $('#mot').textContent = t; $('#mot').classList.add('vu'); motT = 3.5; }
  const symb = (p) => `<img src="${imageSymbole(p)}" alt="${SYMBOLES[p]}">`;
  const nomDe = (j) => garde.noms[j.place] || `J${j.place + 1}`;

  /* Au feu, le jeu visé s'ouvre en grand et les autres se serrent. */
  /* La grande affiche du jeu visé : son image vivante, son nom, sa promesse */
  function etaler(e) {
    const g = JEUX[+e.dataset.v], a = $('#affiche'); for (const t of $$('.tablette')) t.classList.toggle('large', t === e); if (a.dataset.jeu === g.id) return;
    a.dataset.jeu = g.id; $('h2', a).textContent = g.nom; $('p', a).textContent = g.accroche; $('ul', a).innerHTML = `<li>${g.min} à ${g.max} joueurs</li><li>${g.duree || 'Bientôt'}</li>`;
    peindreVignette($('canvas', a), g.id, 0.4); a.classList.remove('arrive'); void a.offsetWidth; a.classList.add('arrive');
  }
  function viser(e) { if (vise === e) return; const a = vise; vise = e; if (e?.classList.contains('tablette')) etaler(e); if (a) { a.classList.remove('vise'); } if (e) { e.classList.add('vise'); } }
  const zone = () => (panneau ? $('#voile') : ecran === 'jeu' ? null : $(`#${ecran}`));
  const cibles = () => { const z = zone(); return z ? $$('[data-nav]', z).filter((b) => !b.disabled && b.offsetParent) : []; };

  function deplacer(d) {
    const l = cibles(); if (!l.length) return; if (!l.includes(vise)) { viser(l.find((b) => b.dataset.defaut !== undefined) || l[0]); return; }
    if ((d === 'gauche' || d === 'droite') && vise.dataset.option) { changerOption(vise.dataset.option, d === 'droite' ? 1 : -1); return; }
    const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; }, [x, y, r0] = c(vise), h = d === 'gauche' || d === 'droite', s = d === 'droite' || d === 'bas' ? 1 : -1;
    let mieux = null, note = Infinity;
    for (const e of l) { if (e === vise) continue; const [a, b, r] = c(e), av = (h ? a - x : b - y) * s; if (av < 4) continue; const cote = h ? Math.max(0, Math.max(r.top, r0.top) - Math.min(r.bottom, r0.bottom)) : Math.max(0, Math.max(r.left, r0.left) - Math.min(r.right, r0.right)), n = av + cote * 3 + Math.abs(h ? b - y : a - x) * 0.3; if (h && cote > 0 && ecran === 'feu' && !panneau) continue; if (n < note) { note = n; mieux = e; } }
    if (mieux) { viser(mieux); son.jouer('bouge'); }
  }
  function appuyer(e) { if (!e) return; if (e.dataset.faire === 'lancer' && delai > 0) return; if (e.dataset.sur && !e.sur) { e.sur = e.innerHTML; e.innerHTML = e.dataset.sur; son.jouer('bouge'); setTimeout(() => { if (e.sur) { e.innerHTML = e.sur; e.sur = null; } }, 3000); return; } if (e.sur) { e.innerHTML = e.sur; e.sur = null; } FAIRE[e.dataset.faire]?.(e.dataset.v); }

  /* ---------- Joueurs ---------- */
  const joueurDe = (id) => joueurs.find((j) => j.source === id);
  function rejoindre(s) {
    if (joueurs.length >= MAX_JOUEURS) { dire('Le feu est complet : 8 joueurs.'); return null; }
    let place = 0; while (joueurs.some((j) => j.place === place)) place++;
    const prises = joueurs.map((j) => garde.tetes[j.place]); if (prises.includes(garde.tetes[place])) garde.tetes[place] = [0, 1, 2, 3, 4, 5, 6, 7].find((k) => !prises.includes(k)) ?? 0;
    const j = { place, source: s.id, appareil: s.nom, geste: 0.75, neuf: 0.8, vu: 5, joues: Math.max(0, ...joueurs.map((k) => k.joues)), sortie: 0 }; joueurs.push(j); joueurs.sort((a, b) => a.place - b.place);
    son.jouer('rejoint', place); entrees.vibrer(s.id, 0.6, 180); peindrePlaces(); if (ecran === 'fiche') { dire(`${nomDe(j)} rejoint la partie`); ouvrirFiche(dernierJeu, true); } else if (panneau === 'fin') { dire(`${nomDe(j)} jouera la prochaine`); peindreSuite(); } return j;
  }
  function partir(j) { joueurs = joueurs.filter((k) => k !== j); son.jouer('annule'); peindrePlaces(); }
  function reprendrePlace(s) { const l = joueurs.filter((j) => !j.source), j = l.find((k) => k.appareil === s.nom && k.ancienne === s.id) || l.find((k) => k.appareil === s.nom) || l[0]; if (j.remplace) { j.remplace = false; envoyer('remplacer', { joueur: partie.liste.indexOf(j), robot: false }); } j.source = s.id; j.appareil = s.nom; j.absence = 0; j.geste = 0.75; attente.add(j.place); son.jouer('rejoint', j.place); entrees.vibrer(s.id, 0.6, 180); dire(`${nomDe(j)} est de retour`); peindrePlaces(); if (panneau === 'pause') montrerPause(); if (ecran === 'fiche') peindreOptions(); }
  function changerTete(j) { let k = garde.tetes[j.place]; do k = (k + 1) % 8; while (joueurs.some((q) => q !== j && garde.tetes[q.place] === k)); garde.tetes[j.place] = k; j.geste = 0.3; son.jouer('tete'); sauver(); }

  const OSSELET = '<svg class="os" viewBox="0 0 40 20" aria-label="os"><path d="M9 6.5C5 0 0 4 3 9c-4 5 2 10 6 5h22c4 5 10 0 6-5 3-5-2-9-6-2.5z" fill="#F3E7CF" stroke="#16202B" stroke-width="2.4" stroke-linejoin="round"/></svg>';
  const jeton = (x) => (x.ordi ? `<span class="pastille ordi" style="--c:${COULEURS[x.place]}">${symb(x.place)}Ordi ${x.i + 1}</span>` : pastille(x));
  const pastille = (j) => `<span class="pastille${j.source ? '' : ' absente'}" style="--c:${COULEURS[j.place]}">${symb(j.place)}${net(nomDe(j))}</span>`;
  function moitieLibre() { // l'autre Joy-Con d'une paire dont une moitié joue déjà
    const j = joueurs.map((k) => /^(pad:\d+):([GD])$/.exec(k.source)).find((m) => m && !joueurDe(`${m[1]}:${m[2] === 'G' ? 'D' : 'G'}`)); return j ? (j[2] === 'G' ? 'Joy-Con droit\u00a0:\u00a0A' : 'Joy-Con gauche\u00a0:\u00a0◀') : '';
  }
  function peindrePlaces() {
    const h = [], haut = Math.max(...joueurs.map((j) => garde.os[j.place]), 0), actif = document.activeElement, saisie = actif?.dataset?.place && { p: actif.dataset.place, v: actif.value, a: actif.selectionStart, b: actif.selectionEnd };
    for (const j of joueurs) { const o = garde.os[j.place]; h.push(`<div class="place${j.source ? '' : ' absente'}${o && o === haut ? ' chef' : ''}" style="left:${scene.PLACES[POSITIONS[j.place]]}px"><b class="nom sombre" style="color:${COULEURS[j.place]}">${symb(j.place)}<input maxlength="8" size="4" style="width:${Math.max(2, nomDe(j).length) * 0.6 + 0.3}em" value="${net(nomDe(j))}" data-place="${j.place}" aria-label="Nom du joueur ${j.place + 1}">${o ? `<em>${o}</em>${OSSELET}` : ''}</b><span>${j.source ? (j.vu > 0 ? net(j.appareil) : '') : 'Débranchée : appuie'}</span></div>`); }
    if (joueurs.length < MAX_JOUEURS) { let p = 0; while (joueurs.some((j) => j.place === p)) p++; h.push(`<div class="place vide" style="left:${scene.PLACES[POSITIONS[p]]}px"><i>${glyphe('action')}</i><span>${moitieLibre() || (joueurs.length ? 'Rejoins-nous' : 'À toi !')}</span></div>`); }
    $('#places').innerHTML = h.join('');
    for (const i of $$('#places input')) { i.onkeydown = i.onkeyup = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') i.blur(); }; i.onchange = () => { garde.noms[+i.dataset.place] = i.value.trim().slice(0, 8); sauver(); peindrePlaces(); }; }
    if (saisie) { const i = $(`#places input[data-place="${saisie.p}"]`); if (i) { i.value = saisie.v; i.focus(); i.setSelectionRange(saisie.a, saisie.b); } }
    const cl = joueurs.length && joueurs.every((j) => TOUCHES[j.source]) && joueurs[0].source, G = (n) => (cl ? `<kbd>${TOUCHES[cl][n]}</kbd>` : glyphe(n));
    $('#aide').innerHTML = entrees.bloque ? 'Ici, le navigateur bloque les manettes. Joue au clavier : <kbd>Espace</kbd> ou <kbd>Entrée</kbd> pour rejoindre.'
      : joueurs.length ? `${G('action')} choisir un jeu <u></u> ${G('tiers')} changer de tête <u></u> garder ${G('second')} pour partir`
        : `Rejoins le feu : ${glyphe('action')} sur ta manette, <kbd>Espace</kbd> ou <kbd>Entrée</kbd> au clavier`;
  }

  /* ---------- Écrans ---------- */
  function montrer(nom) { ecran = nom; $('#feu').hidden = nom !== 'feu'; $('#fiche').hidden = nom !== 'fiche'; $('#cadre').hidden = nom !== 'jeu'; $('#cadre').classList.toggle('couve', nom === 'fiche' && !!page); document.body.classList.toggle('jeu', nom === 'jeu'); viser(null); }
  function versFeu() { fermerPanneau(); lacherPage(); partie = null; jeu = null; montrer('feu'); peindrePlaces(); viser($$('.tablette')[dernierJeu]); entrees.fusion = true; }

  const optionsDe = (g) => { const o = garde.options[g.id] ||= {}; for (const x of g.options || []) if (!x.valeurs.some(([v]) => v === o[x.id])) o[x.id] = x.defaut; return o; };
  const nbHumains = (g) => Math.min(g.max, Math.max(1, joueurs.length));
  const modeDe = (g) => { const [mode, n] = String(optionsDe(g).mode || 'ensemble').split(':'); return { mode, n: +n || 1 }; };
  const minRobots = (g) => Math.max(0, g.min - nbHumains(g), modeDe(g).n - nbHumains(g)); // au moins une personne par équipe
  function nbRobots(g) { const n = nbHumains(g), v = optionsDe(g).robots; return Math.max(minRobots(g), Math.min(g.max - n, v ?? g.robots(n))); }
  /* Les ordis prennent les couleurs et les têtes des places libres. */
  function ordisDe(g, l) { const pris = l.map((j) => j.place), assis = joueurs.map((j) => j.place), libres = [0, 1, 2, 3, 4, 5, 6, 7].filter((p) => !pris.includes(p)).sort((a, b) => assis.includes(a) - assis.includes(b) || a - b); return libres.slice(0, Math.max(0, Math.min(g.max - l.length, nbRobots(g)))).map((place, i) => ({ ordi: true, i, place })); }
  /* Qui joue, et dans quelle équipe. Un choix fait à la main est gardé ; les autres vont dans l'équipe la plus petite. */
  function repartir(g, auto) {
    const { mode, n } = modeDe(g), l = choisis(g), gens = [...l, ...ordisDe(g, l)];
    if (mode !== 'equipes') { gens.forEach((x, i) => { x.equipe = mode === 'solo' ? i : 0; }); return { mode, n: mode === 'solo' ? gens.length : 1, gens }; }
    const taille = Array(n).fill(0); for (const x of gens) { const v = auto ? null : x.ordi ? garde.equipesOrdis[x.i] : garde.equipes[x.place]; x.equipe = Number.isInteger(v) && v < n ? v : null; if (x.equipe !== null) taille[x.equipe] += 1; }
    for (const x of gens) if (x.equipe === null) { x.equipe = taille.indexOf(Math.min(...taille)); taille[x.equipe] += 1; }
    return { mode, n, gens, vides: taille.flatMap((t, e) => (t ? [] : [e])) };
  }
  function placer(x, e) { if (x.equipe === e) return; if (x.ordi) garde.equipesOrdis[x.i] = e; else garde.equipes[x.place] = e; for (const y of repartition().gens) if (y.ordi === x.ordi && y.place === x.place) y.equipe = e; son.jouer('bouge'); sauver(); peindreOptions(); }
  /* Avant de bouger quelqu'un, l'équipe de chacun est fixée : personne d'autre ne change de camp par ricochet. */
  function repartition() { const r = repartir(jeu); if (r.mode === 'equipes') for (const x of r.gens) if (x.ordi) garde.equipesOrdis[x.i] = x.equipe; else garde.equipes[x.place] = x.equipe; return r; }
  const selon = (g) => (g.variante && optionsDe(g)[g.variante.cle] === g.variante.valeur ? { ...g, ...g.variante } : g); // règles et commandes propres à un réglage, comme la vue du haut
  function changerOption(id, sens) {
    const o = optionsDe(jeu);
    if (id === 'robots') { const n = nbHumains(jeu), bas = minRobots(jeu), haut = jeu.max - n, e = haut - bas + 1; if (e > 1) o.robots = bas + (nbRobots(jeu) - bas + sens + e) % e; } else { const v = jeu.options.find((x) => x.id === id).valeurs, i = v.findIndex(([k]) => k === o[id]); o[id] = v[(i + sens + v.length) % v.length][0]; }
    if (o.jeu === 'battle' && o.mode === 'ensemble') o.mode = id === 'mode' && sens < 0 ? 'solo' : id === 'mode' ? 'equipes:2' : 'solo'; // en Battle, il n'y a pas de camp commun
    else if (id === 'jeu' && o.jeu === 'parcours' && o.mode === 'solo') o.mode = 'ensemble';
    son.jouer('bouge'); sauver(); if (jeu.variante?.cle === id) ouvrirFiche(JEUX.indexOf(jeu), true); else peindreOptions();
  }
  function peindreOptions() {
    const o = optionsDe(jeu), n = nbRobots(jeu), r = repartir(jeu), t = Array.from({ length: r.n }, (_, e) => r.gens.filter((x) => x.equipe === e).length);
    $$('#fiche .option').forEach((b) => { const id = b.dataset.option, si = jeu.options.find((x) => x.id === id)?.si; if (si) b.hidden = o[si[0]] !== si[1]; if (id) $('output', b).textContent = id === 'robots' ? (n || 'aucun') : jeu.options.find((x) => x.id === id).valeurs.find(([k]) => k === o[id])[1]; });
    const [cle, v, autres] = jeu.reglesSi || [], u = $('#fiche ul'); if (u) u.innerHTML = (cle && o[cle] === v ? autres : selon(jeu).regles).map((x) => `<li>${x}</li>`).join('');
    const b = $('#fiche [data-faire=equipes]'); if (b) { b.hidden = r.mode !== 'equipes'; $('output', b).textContent = t.length === 2 ? t.join(' contre ') : t.join(', '); if (b.hidden && vise === b) viser($('[data-defaut]', $('#fiche'))); }
    peindreEquipe(); if (panneau === 'equipes') peindreRepartition();
  }
  const choisis = (g) => [...joueurs].sort((a, b) => a.joues - b.joues || a.place - b.place).slice(0, g.max).sort((a, b) => a.place - b.place);
  function peindreEquipe() { // qui joue, qui attend, et les équipes
    const b = $('#fiche .equipe'); if (!b) return; const r = repartir(jeu), att = joueurs.filter((j) => !r.gens.includes(j)); let h;
    if (r.mode === 'equipes') h = Array.from({ length: r.n }, (_, e) => `<small style="background:${EQUIPES[e].f}">${EQUIPES[e].nom}</small>${r.gens.filter((x) => x.equipe === e).map(jeton).join('') || '<small class="manque">personne</small>'}`).join(''); else h = `<small>${r.mode === 'solo' ? 'Chacun pour soi' : 'Tous ensemble'}</small>${r.gens.map(jeton).join('')}`;
    if (r.mode === 'equipes') h += `<small>${glyphe('tiers')} changer d’équipe</small>`;
    if (att.length) h += `<small>À la suivante</small>${att.map(pastille).join('')}`; else if (joueurs.length < MAX_JOUEURS) h += `<small>${glyphe('action')} pour rejoindre</small>`;
    const p = joueurs.filter((j) => !j.source); if (p.length) h += `<small class="manque">${p.map((j) => net(nomDe(j))).join(', ')} : manette débranchée</small>`;
    b.innerHTML = h;
  }

  function ouvrirFiche(i, memes) {
    if (JEUX[i].bientot) { son.jouer('annule'); dire(`${JEUX[i].nom} arrive bientôt.`); return; }
    const visait = memes && vise && [vise.dataset.faire, vise.dataset.v];
    dernierJeu = i; jeu = JEUX[i]; if (!memes) { son.jouer('valide'); delai = 0.6; retourT = 0; } chargerPage(jeu);
    let cls = joueurs.filter((j) => TOUCHES[j.source]); const pad = joueurs.some((j) => !TOUCHES[j.source]) || !joueurs.length; if (!joueurs.length) cls = [{ source: 'clavier:1' }];
    const reglages = (jeu.options || []).filter((o) => o.valeurs.length > 1);
    const SIGNES = { 'clavier:1': ['A R', 'F C X 1', '2 3'], 'clavier:2': ['! ;', 'M ù ^ $', ') ='], 'clavier:3': ['P Y', 'H N B 7', '8 9'], 'clavier:4': ['+ 7', '9 1 3 /', '* -'] };
    const touche = (j, k) => { if (k.startsWith('signes:') && !jeu.touches) return pad ? '' : `<kbd>${SIGNES[j.source][+k[7]]}</kbd>`; const T = { ...TOUCHES[j.source], ...selon(jeu).touches?.[j.source] }; return `<kbd${cls.length > 1 ? ` style="box-shadow:inset 0 -4px ${COULEURS[j.place]}"` : ''}>${k === 'pause' ? 'Échap' : k === 'bastiers' ? `${T.bas} + ${T.tiers.split(' ')[0]}` : k === 'tierssecond' ? `${T.tiers}, ${T.second}` : k === 'monter' ? { 'clavier:1': 'Z', 'clavier:2': '↑', 'clavier:3': 'I', 'clavier:4': '8' }[j.source] : T[k]}</kbd>`; };
    const cmd = [['bouger', 'Bouger'], ...selon(jeu).commandes, ['pause', 'Pause']].map(([k, t]) => `<div><span>${t}</span><i>${pad ? glyphe(k) : ''}${(k === 'pause' ? cls.slice(0, 1) : cls).map((j) => touche(j, k)).join('')}</i></div>`).join('');
    $('#fiche').innerHTML = `<section class="plaque fiche-g"><canvas width="1056" height="660"></canvas><h2>${jeu.nom.replace('-', '-<br>').replace(' ', '<br>')}</h2><p class="duree">${jeu.min} à ${jeu.max} joueurs<br>${jeu.duree}</p><ul>${jeu.regles.map((x) => `<li>${x}</li>`).join('')}</ul></section>
      <div class="fiche-d n${reglages.filter((x) => !x.si || optionsDe(jeu)[x.si[0]] === x.si[1]).length}"><button type="button" class="pierre gros" data-nav data-defaut data-faire="lancer">C’est parti !</button>
      <button type="button" class="pierre option" data-nav data-option="robots" data-faire="option" data-v="robots">Ordis <output></output></button>${reglages.map((o) => `<button type="button" class="pierre option" data-nav data-option="${o.id}" data-faire="option" data-v="${o.id}">${o.nom} <output></output></button>`).join('')}<button type="button" class="pierre option" data-nav data-faire="equipes" hidden>Équipes <output></output></button>
      <section class="pierre commandes${cls.length + pad > 2 ? ' serre' : ''}"><h3>Commandes</h3>${cmd}</section></div>
      <button type="button" class="pierre retour" data-nav data-faire="feu"><i class="tenir"></i><span>${pad ? `Garder ${glyphe('second')}` : `Garder <kbd>${TOUCHES[cls[0].source].second}</kbd>`} : retour</span></button><div class="equipe"></div>`;
    if (!memes) montrer('fiche'); peindreOptions(); viser((visait && $$('[data-nav]', $('#fiche')).find((b) => b.dataset.faire === visait[0] && b.dataset.v === visait[1])) || $('[data-defaut]', $('#fiche')));
  }
  let delai = 0, retourT = 0;

  /* ---------- La page du jeu ---------- */
  function chargerPage(g) {
    if (page && page.jeu === g) return; lacherPage();
    const f = document.createElement('iframe'); f.allow = 'gamepad; fullscreen; autoplay'; f.title = g.nom; f.src = g.fichier; f.tabIndex = -1;
    page = { jeu: g, f, pret: false, t: 0 }; $('#cadre').className = 'couve'; $('#cadre').append(f);
  }
  function lacherPage() { if (page) { page.f.remove(); page = null; } $('#cadre').className = ''; verrou(false); }
  const envoyer = (type, d = {}) => page?.f.contentWindow?.postMessage({ type: `kayou:${type}`, ...d }, '*');
  const regime = (muet, allure) => { try { const k = page?.f.contentWindow.KayouJeu; k?.silence(muet); k?.allure(allure); } catch { /* page pas encore prête */ } };
  const majSon = () => { const vit = ecran === 'jeu' && !!partie?.lancee && (!panneau || panneau === 'fin'); regime(!vit || son.muet, vit ? 1 : ecran === 'jeu' && partie?.lancee ? 0 : ecran === 'jeu' ? 1 : 6); envoyer('son', { coupe: son.muet }); $('[data-faire=son]', $('#feu')).textContent = son.muet ? 'Son coupé' : sonBloque() ? 'Clique : son' : 'Son activé'; };
  // le navigateur garde le son coupé tant que personne n'a cliqué ni touché le clavier : une manette ne compte pas
  const sonBloque = () => navigator.userActivation?.hasBeenActive === false;
  for (const e of ['pointerup', 'keyup']) addEventListener(e, () => majSon(), { capture: true, once: true });

  function lancer() {
    if (!joueurs.length) rejoindre(entrees.trouver('clavier:1'));
    let r = repartir(jeu);
    if (r.vides?.length) { const m = `Il manque quelqu’un chez les ${r.vides.map((e) => EQUIPES[e].nom).join(' et les ')}.`; if (ecran === 'fiche') { son.jouer('annule'); montrerEquipes(m); return; } r = repartir(jeu, true); dire('Équipes refaites pour que chacune ait quelqu’un.'); }
    const l = r.gens.filter((x) => !x.ordi); for (const j of l) { j.joues += 1; j.remplace = false; }
    partie = { liste: l, mode: r.mode, nbEquipes: r.n, camps: l.map((j) => j.equipe), ordis: r.gens.filter((x) => x.ordi), lancee: false, attente: 0 }; dernierJeu = JEUX.indexOf(jeu); chargerPage(jeu); son.jouer('lancer'); fermerPanneau(); montrer('jeu'); $('#cadre').className = page.pret && page.t > 0 ? 'pret' : '';
    if (page.pret) demarrer(); else montrerCharge();
  }
  function demarrer() {
    const { mode: _, robots: __, equipes: ___, ...o } = optionsDe(jeu), l = partie.liste, qui = (place, equipe) => ({ couleur: COULEURS[place], symbole: SYMBOLES[place], tete: garde.tetes[place], equipe });
    partie.lancee = true; partie.finie = false; partie.prets = new Map(); $('#cadre').classList.remove('finie'); fermerPanneau(); entrees.fusion = false; page.t += 1; joueurs.forEach((j) => attente.add(j.place)); majSon();
    envoyer('demarrer', { mode: partie.mode, nbEquipes: partie.nbEquipes, joueurs: l.map((j, i) => ({ nom: nomDe(j), ...qui(j.place, partie.camps[i]), source: j.source && TOUCHES[j.source] ? j.source : `pad:${j.place}` })),
      ordis: partie.ordis.map((x) => ({ nom: `Ordi ${x.i + 1}`, ...qui(x.place, x.equipe) })), robots: partie.ordis.length, options: o, ...(o.courses ? { courses: o.courses } : {}), son: !son.muet });
    l.forEach((j, i) => { if (!j.source && j.remplace) envoyer('remplacer', { joueur: i, robot: true }); }); // un ordi tenait déjà sa place : il la garde
    if (sonBloque() && !son.muet) dire('Clique une fois dans la page pour avoir le son.'); $('#cadre').className = 'pret'; focaliser(); verrou(true); if (l.some((j) => !j.source && !j.remplace)) pauser();
  }
  const focaliser = () => { try { const w = page?.f.contentWindow; if (!w || (document.activeElement === page.f && w.document.hasFocus())) return; page.f.focus(); w.focus(); } // déjà là : redonner la main ferait croire au jeu qu'on l'a quitté
    catch { /* sans gravité : les touches sont transmises */ } };
  let ecranAllume = null, vouluAllume = false;
  async function verrou(oui) { vouluAllume = oui; try { if (oui && !ecranAllume) { const v = await navigator.wakeLock.request('screen'); if (!vouluAllume) { await v.release(); return; } ecranAllume = v; v.addEventListener('release', () => { if (ecranAllume === v) ecranAllume = null; }); } else if (!oui && ecranAllume) await ecranAllume.release(); } catch { /* non permis ici : l'écran suit ses réglages */ } }

  /* Une manette standard par joueur, au numéro de sa place. Neutre quand un menu de la plateforme est ouvert. */
  const signes = creerSignes(entrees.bouton); signes.detruire(); // seul lire() sert ici : tous les boutons d'une manette, à leur place standard
  const attente = new Set(); // boutons tenus à la fermeture d'un menu : ignorés jusqu'au relâchement
  const B = (v) => ({ pressed: v, touched: v, value: v ? 1 : 0 });
  /* Un bouton choisi à la main échange sa place avec celui qui tenait ce rôle : aucun ne fait deux choses, aucun n'est perdu. */
  function rolesDe(s) {
    const r = new Map(), liens = s.pad.mapping === 'standard' && entrees.liens(s.pad); if (!liens) return r;
    for (const [nom, role] of [['action', 0], ['second', 1], ['tiers', jeu.tiers]]) {
      const p = liens[nom]?.bouton; if (p === undefined) continue; const avant = r.get(p) ?? p; if (avant === role) { r.set(p, role); continue; }
      const tenant = signes.PLACES.find((k) => k !== p && (r.get(k) ?? k) === role); if (tenant !== undefined) r.set(tenant, avant); r.set(p, role);
    }
    return r;
  }
  function manettes() {
    const l = Array(MAX_JOUEURS).fill(null); if (!partie?.lancee) return l;
    for (const j of partie.liste) {
      if (j.source && TOUCHES[j.source]) continue;
      const s = !panneau && !partie.finie && j.source && entrees.trouver(j.source), libre = s && !attente.has(j.place), b = Array.from({ length: 17 }, () => B(false));
      if (libre && jeu.signes && s.pad) { // chaque bouton à sa place ; un bouton réglé à la main reste compris
        const l = signes.lire(s), roles = rolesDe(s); l.forEach((v, i) => { const k = roles.get(signes.PLACES[i]) ?? signes.PLACES[i]; if (v) b[k] = B(true); });
        if (roles.size) { if (s.action) b[0] = B(true); if (s.second) b[1] = B(true); if (s.tiers) b[jeu.tiers] = B(true); }
        else { if (s.action && !l[0] && !l[2]) b[0] = B(true); if (s.second && !l[1] && !l[3]) b[1] = B(true); if (s.tiers && !l.slice(2, 8).some(Boolean)) b[jeu.tiers] = B(true); }
      } else if (libre) { b[0] = B(s.action); b[1] = B(s.second); b[jeu.tiers] = B(s.tiers); if (s.pad?.id === 'Téléphone') for (const i of [10, 11]) b[i] = B(s.pad.buttons[i].pressed); } // les boutons en plus qu'une vue de téléphone a nommés
      l[j.place] = { id: `${j.appareil} (Kayou ${j.place + 1})`, index: j.place, connected: true, mapping: 'standard', timestamp: performance.now(), kayou: 1, cap: libre ? s.pad?.cap : undefined, axes: s ? [s.x, s.y, s.x2, s.y2] : [0, 0, 0, 0], brut: s ? [s.bx, s.by] : [0, 0], buttons: b, vibrationActuator: { playEffect: (_, o = {}) => { if (j.source) entrees.vibrer(j.source, o.strongMagnitude || 0, o.duration || 120, o.weakMagnitude || 0); return Promise.resolve('complete'); } } };
    }
    return l;
  }
  const enPleinEcran = () => !!document.fullscreenElement;
  let veutPlein = false, sortieVoulue = false;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (veutPlein) { veutPlein = false; pleinEcran(); } }, true);
  document.addEventListener('fullscreenchange', () => { const oui = enPleinEcran(); $$('[data-faire=plein]').forEach((b) => { b.textContent = oui ? 'Réduire' : 'Plein écran'; }); if (!oui && !sortieVoulue && ecran === 'jeu') pauser(); sortieVoulue = false; });
  function pleinEcran() { sortieVoulue = enPleinEcran(); const non = () => { veutPlein = !sortieVoulue; dire('Clique n’importe où ou appuie sur une touche du clavier pour passer en plein écran.'); }; try { const p = enPleinEcran() ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p?.catch) p.catch(non); } catch { non(); } }
  let echapVu = false; const tenues = new Set(); // touches encore enfoncées à la fermeture d'un menu
  addEventListener('keydown', (e) => { if (panneau || ecran !== 'jeu') tenues.add(e.code); }, true); addEventListener('keyup', (e) => tenues.delete(e.code), true);
  /* Une touche tapée dans la page du jeu : vrai si le jeu peut la recevoir. */
  function touche(e) {
    if (ecran === 'jeu' && !panneau && partie?.lancee && !partie.finie) { if (e.code !== 'Escape') { if (e.type === 'keyup') tenues.delete(e.code); return !(e.repeat && tenues.has(e.code)); } if (e.type === 'keydown' && !e.repeat) { echapVu = true; pauser(joueurs.find((j) => TOUCHES[j.source])); } return false; }
    if (e.code === 'F11' || e.ctrlKey || e.metaKey) return true;
    dispatchEvent(new KeyboardEvent(e.type, { code: e.code, key: e.key, repeat: e.repeat })); return false;
  }
  /* La vue de chaque joueur, dessinée par le jeu (KayouJeu.vue dans hote.js) et envoyée en vidéo à son téléphone. */
  function vues() {
    if (!page?.video || ecran !== 'jeu' || panneau || !partie?.lancee || partie.finie) return [];
    return partie.liste.map((j, i) => { const k = telephoneDe(j), r = k && telephones.direct(k) ? telephones.regard(k) : null; return r && { joueur: i, ...r }; }).filter(Boolean);
  }
  const montrerVue = (i, c, n) => { const k = telephoneDe(partie?.liste[i]); if (k) telephones.montrer(k, c, n); }, regarderVers = (i, cap) => { const k = telephoneDe(partie?.liste[i]); if (k) telephones.versTelephone(k, { regarde: cap }); };
  window.KayouHote = { manettes, pleinEcran, enPleinEcran, touche, vues, montrer: montrerVue, regarder: regarderVers, avecVues(o = {}) { if (page) { page.video = true; page.rail = !!o.rail; } }, sansVues() { if (page) page.video = false; } };
  for (const type of ['keydown', 'keyup']) addEventListener(type, (e) => { // le focus est resté sur la plateforme pendant une partie
    if (!e.isTrusted || ecran !== 'jeu' || panneau || !partie?.lancee || e.ctrlKey || e.metaKey) return;
    if (!touche(e)) return; try { const w = page.f.contentWindow, k = new w.KeyboardEvent(type, { code: e.code, key: e.key, repeat: e.repeat, bubbles: true, cancelable: true }); k.kayou = true; (w.document.body || w).dispatchEvent(k); if (type === 'keyup') focaliser(); } catch { /* page en cours de chargement */ }
  });

  addEventListener('message', (e) => {
    if (!page || e.source !== page.f.contentWindow || typeof e.data?.type !== 'string' || !e.data.type.startsWith('kayou:')) return;
    const n = e.data.type.slice(6);
    if (n === 'ecran') ecranJeu(e.data); else if (n === 'versTelephone') versTelephone(e.data);
    else if (n === 'pret') { page.pret = true; majSon(); if (partie && !partie.lancee && ecran === 'jeu') demarrer(); } else if (!partie?.lancee) return;
    else if (n === 'pause') { if (!panneau && !partie.finie) pauser(); } else if (n === 'erreur') { if (!panneau && !partie.finie) { souci = true; pauser(); } } else if (n === 'quitte') versFeu(); else if (n === 'fin' && !partie.finie) finir(e.data);
  });

  /* ---------- Panneaux ---------- */
  function ouvrirPanneau(nom, html, classe = 'boite') { panneau = nom; $('#voile').hidden = false; $('#voile').innerHTML = `<div class="${classe}">${html}</div>`; viser($('[data-defaut]', $('#voile'))); if (ecran === 'jeu') { $('#cadre').classList.toggle('fige', nom !== 'fin'); window.focus(); document.body.classList.remove('jeu'); } majSon(); }
  function fermerPanneau() { souci = false; if (reglage) reglage = null; panneau = null; retourVers = null; $('#voile').hidden = true; $('#voile').innerHTML = ''; $('#cadre').classList.remove('fige'); viser(null); document.body.classList.toggle('jeu', ecran === 'jeu'); majSon(); }
  const choix = (faire, texte, plus = '') => `<button type="button" class="pierre choix" data-nav data-faire="${faire}" ${plus}>${texte}</button>`;

  let parQui = null, souci = false;
  function pauser(qui = null) { if (panneau || !partie?.lancee || partie.finie) return; envoyer('pause'); parQui = qui; son.jouer('pause'); montrerPause(); }
  function montrerPause() {
    const perdus = partie.liste.filter((j) => !j.source && !j.remplace);
    ouvrirPanneau('pause', `<h2>${souci ? 'Oups !' : 'Pause'}</h2>${souci ? '<p class="alerte">Le jeu s’est coincé. Recommence la partie pour le remettre d’aplomb.</p>' : ''}${parQui && !perdus.length ? `<p>demandée par ${pastille(parQui)}</p>` : ''}${perdus.length ? `<p class="alerte">${perdus.map((j) => net(nomDe(j))).join(', ')} n’${perdus.length > 1 ? 'ont' : 'a'} plus de manette. Appuie sur ${glyphe('action')} d’une manette libre, la même ou une autre, pour reprendre ta place.</p>` : ''}
      ${choix('reprendre', perdus.length ? `Un ordi remplace ${perdus.map((j) => net(nomDe(j))).join(', ')}` : 'Reprendre', perdus.length ? 'data-sur="Sûr ? Appuie encore"' : 'data-defaut')}${choix('rejouer', 'Recommencer', 'data-sur="Sûr ? Appuie encore"')}${choix('reglages', 'Régler les manettes')}<div class="ligne">${choix('son', son.muet ? 'Son coupé' : 'Son activé')}${choix('plein', 'Plein écran')}</div>${choix('feu', 'Changer de jeu', 'data-sur="Quitter la partie ? Appuie encore"')}`);
  }
  function reprendre() { for (const j of partie.liste) if (!j.source && !j.remplace) { j.remplace = true; envoyer('remplacer', { joueur: partie.liste.indexOf(j), robot: true }); } fermerPanneau(); verrou(true); joueurs.forEach((j) => attente.add(j.place)); envoyer('reprendre'); focaliser(); }

  function gains(d) {
    const l = (Array.isArray(d.classement) ? d.classement : []).map((x) => (partie.mode === 'solo' ? { ...x, equipe: null } : x)), r = new Map();
    const eq = [...new Set(l.filter((x) => Number.isInteger(x.equipe)).map((x) => x.equipe))];
    const rg = (e) => Math.min(...l.filter((x) => x.equipe === e).map((x) => x.rang ?? 9));
    for (const x of l) {
      const j = partie.liste[Number.isInteger(x.joueur) ? x.joueur : x.place]; if (!j || x.robot) continue;
      let n; if (partie.mode === 'ensemble' && Number.isInteger(d.etoiles)) n = Math.max(1, d.etoiles); else if (eq.length) n = eq.length === 1 ? 2 : [3, 1][eq.filter((e) => rg(e) < rg(x.equipe)).length] ?? 0; else n = [3, 2, 1][(x.rang ?? x.place) - 1] ?? 0;
      r.set(j, n);
    }
    return r;
  }
  function finir(d) {
    partie.finie = true; const g = gains(d); for (const [j, n] of g) garde.os[j.place] += n; sauver(); verrou(false); entrees.fusion = true; $('#cadre').classList.add('finie'); const p = partie;
    setTimeout(() => { if (partie !== p || !p.finie || ecran !== 'jeu') return; son.jouer('fin');
      const l = joueurs.filter((j) => p.liste.includes(j)).sort((a, b) => (g.get(b) || 0) - (g.get(a) || 0) || garde.os[b.place] - garde.os[a.place]), mieux = g.get(l[0]) || 0, file = []; l.forEach((j, i) => (i % 2 ? file.push(j) : file.unshift(j)));
      ouvrirPanneau('fin', `<div class="podium${file.length > 5 ? ' nombreux' : ''}">${file.map((j) => { const n = g.get(j) || 0, v = n === mieux && n > 0, i = l.indexOf(j); return `<div class="${v ? 'gagne' : ''}" style="--i:${i}"><canvas width="288" height="420" data-place="${j.place}" data-v="${v ? 1 : ''}"></canvas><b class="nom sombre" style="color:${COULEURS[j.place]}">${symb(j.place)}${net(nomDe(j))}</b><span><em>+${n}</em>${garde.os[j.place]}${OSSELET}</span></div>`; }).join('')}</div>
        <p class="suite"></p><div class="ligne">${choix('rejouer', 'Rejouer', 'data-defaut')}${choix('feu', 'Changer de jeu')}</div>`, 'fin entre'); finT = 1.5; peindreSuite(); }, 2500);
  }
  function peindreSuite() { const e = $('.suite'); if (!e) return; e.innerHTML = joueurs.length > jeu.max || joueurs.some((j) => !partie.liste.includes(j)) ? `Prochaine partie : ${choisis(jeu).map(pastille).join('')}` : 'Les os comptent pour toute la soirée.'; }
  function peindrePodium() {
    for (const t of $$('.podium canvas')) { const c = t.getContext('2d'), p = +t.dataset.place, v = !!t.dataset.v, k = Math.abs(Math.sin(temps * 5 + p)); c.clearRect(0, 0, 320, 420);
      if (v) { c.save(); c.translate(160, 236); c.rotate(temps * 0.25); c.fillStyle = 'rgba(255,201,60,.7)'; for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(0, 0); c.lineTo(-22, -158); c.lineTo(22, -158); c.fill(); } c.restore(); }
      c.drawImage(scene.portrait(garde.tetes[p], p, v), 0, v ? -k * 30 : 0); }
  }
  let finT = 0;
  function montrerCharge() { ouvrirPanneau('charge', `<canvas width="960" height="600"></canvas><h2>${jeu.nom}</h2><p>Le jeu se prépare…</p>${choix('feu', 'Retour au feu')}`, 'charge'); peindreVignette($('.charge canvas'), jeu.id, 0); }

  /* Téléphone : le QR code, et ce que chaque téléphone affiche. */
  function montrerTelephone() {
    if (!liaison) return; const u = new URL(`manette.html#${liaison.code}`, location.href).href, q = qrcode(0, 'M'); q.addData(u); q.make();
    ouvrirPanneau('telephone', `<h2>Ton téléphone est une manette</h2><div class="qr"><div>${q.createSvgTag({ cellSize: 4, margin: 8, scalable: true })}</div><div><p>Scanne ce code avec l’appareil photo. Rien à installer.</p><p>Mets-le sur le même Wi-Fi que l’ordinateur : il répondra plus vite.</p><p class="relies"></p></div></div>${choix('fermer', 'Fermer', 'data-defaut')}`, 'boite large');
  }
  const court = (t) => { const v = t.replace(/^Garder : /, '').replace(/\s*\(.*?\)/g, '').split(', ')[0].replace(/^Au sol : /, ''), c = v.length > 14 ? v.split(' ')[0] : v; return c[0].toUpperCase() + c.slice(1); };
  function nomsBoutons(duJeu = !panneau) {
    if (!duJeu || ecran !== 'jeu') return { 0: 'Choisir', 1: !duJeu || ecran === 'fiche' ? 'Retour' : 'Partir', ...(ecran === 'feu' && duJeu ? { 5: 'Changer de tête' } : {}) };
    const n = {}, S = { 'signes:0': [2, 3], 'signes:1': [4, 5, 6, 7], 'signes:2': [10, 11] };
    for (const [k, t] of selon(jeu).commandes) { const i = { action: 0, second: 1, gauche: 2, haut: 3, tiers: jeu.signes ? jeu.tiers : 5 }[k]; if (i !== undefined) n[i] = court(t); else if (S[k]) t.split(', ').forEach((v, x) => { n[S[k][x]] = court(v); }); }
    return n;
  }
  /* Un jeu peut afficher sa page sur les téléphones et lui parler : kayou:ecran, kayou:versTelephone, kayou:duTelephone. Voir protocole.md. */
  const telephoneDe = (j) => +(/^pad:(1\d\d)$/.exec(j?.source)?.[1] || 0);
  telephones.recevoir = (index, m) => { const i = partie?.lancee ? partie.liste.findIndex((j) => telephoneDe(j) === index) : -1; if (i >= 0) envoyer('duTelephone', { joueur: i, m }); };
  function ecranJeu(d) { page.ecranOblige = d.oblige === true; page.ecranManette = d.manette === true; page.ecran = typeof d.page === 'string' && /^[\w-]+\.html$/.test(d.page) ? d.page + (typeof PAGES_TELEPHONE === 'object' && PAGES_TELEPHONE[d.page] ? `?v=${PAGES_TELEPHONE[d.page]}` : '') : null; }
  function versTelephone(d) { if (!partie?.lancee) return; const l = d.joueur === null || d.joueur === undefined ? partie.liste : [partie.liste[d.joueur]]; for (const j of l) { const k = telephoneDe(j); if (k) telephones.versTelephone(k, d.m); } }
  function parlerTelephones() {
    if (!liaison) return; if (!telephones.nombre && panneau !== 'telephone') return;
    const jouant = ecran === 'jeu' && !panneau, places = {}; for (const j of joueurs) { const m = /^pad:(1\d\d)$/.exec(j.source); if (m) places[m[1]] = { nom: nomDe(j), couleur: COULEURS[j.place], symbole: SYMBOLES[j.place], ...(page?.video && partie?.liste.includes(j) && telephones.direct(+m[1]) ? { ecran: 'video', rail: !!page.rail, vu: jouant && !!partie.lancee, manette: true } : page?.video && partie?.liste.includes(j) ? { sansImage: true } : page?.ecran && partie?.liste.includes(j) ? { ecran: page.ecran, vu: jouant && !!partie.lancee, oblige: !!page.ecranOblige, manette: !!page.ecranManette } : {}) }; }
    telephones.dire({ mode: jouant && jeu.signes ? 'complet' : 'simple', titre: panneau === 'pause' ? 'Pause' : ecran === 'feu' ? 'Choisis un jeu' : jeu.nom, consigne: ecran === 'jeu' && panneau !== 'fin' && joueurs.every((j) => j.source) ? 'Partie en cours : tu joueras la prochaine' : 'Appuie sur A pour rejoindre', noms: nomsBoutons(), places, stick2: jouant && !!jeu.stick2, gros: jouant && jeu.gros || 0, ecran: page?.ecran || '', regle: ecran === 'jeu' && panneau ? { mode: jeu.signes ? 'complet' : 'simple', noms: nomsBoutons(true) } : null });
    if (page?.ecran && partie?.lancee) partie.liste.forEach((j, i) => { const k = telephoneDe(j), v = k && telephones.pret(k); if (v && partie.prets.get(i) !== `${k}:${v}`) { partie.prets.set(i, `${k}:${v}`); envoyer('duTelephone', { joueur: i, m: { pret: 1 } }); } });
    const r = $('.relies'), n = telephones.nombre, t = n ? `${n} téléphone${n > 1 ? 's' : ''} relié${n > 1 ? 's' : ''}. Suis ce que dit ton téléphone pour rejoindre.` : ''; if (r && r.textContent !== t) r.textContent = t;
  }

  /* Réglages : essai des manettes, réglage guidé, scores. */
  let reglage = null, retourVers = null, padsVus = '';
  function montrerReglages() {
    const r = retourVers || panneau; padsVus = '';
    ouvrirPanneau('reglages', `<h2>Manettes</h2><p>${entrees.bloque ? 'Cette page n’a pas le droit de lire les manettes dans ce navigateur. Le clavier marche.' : 'Bouge les sticks et appuie partout : chaque geste s’affiche ici. Une paire de Joy-Con peut servir à deux joueurs, L et R tenus couchés, ou à un seul.'}</p><div class="pads"></div><div class="ligne">${choix('sensibilite', nomConfort('sensibilite'))}${choix('vibration', nomConfort('vibration'))}</div><div class="ligne">${choix('recentrer', 'Recentrer les sticks', 'data-sur="Lâche tout, puis appuie encore"')}${choix('regler', 'Changer les boutons')}</div>${choix('oublier', 'Effacer les réglages', 'data-sur="Sûr ? Appuie encore"')}${choix('fermer', 'Fermer', 'data-defaut')}`, 'boite large'); retourVers = r; peindrePads();
  }
  const CONFORT = { sensibilite: { nom: 'Sticks', douce: 'doux', normale: 'normaux', directe: 'directs' }, vibration: { nom: 'Vibrations', normale: 'normales', douce: 'douces', aucune: 'coupées' } };
  function nomConfort(k) { return `${CONFORT[k].nom} : ${CONFORT[k][entrees.confort[k]]}`; }
  function changerConfort(k) {
    const l = Object.keys(CONFORT[k]).slice(1); entrees.reglerConfort(k, l[(l.indexOf(entrees.confort[k]) + 1) % l.length]); son.jouer('valide');
    $(`#voile [data-faire=${k}]`).textContent = nomConfort(k); if (k === 'vibration') for (const s of entrees.sources) if (s.pad) entrees.vibrer(s.id, 0.7, 220);
  }
  let coupee = null; // manette qu'on vient de séparer ou de réunir : son bouton garde le choix
  function separer(i) { const s = entrees.sources.find((k) => k.pad?.index === i); if (!s) return; const oui = !entrees.separee(s.pad); coupee = i; entrees.separer(s.pad, oui); son.jouer('valide'); dire(oui ? 'L et R font maintenant deux joueurs' : 'L et R ne font plus qu’une manette'); }
  // Deux manettes du même modèle portent un numéro, pour savoir laquelle est laquelle.
  const numeroDe = (s, l) => { const m = l.filter((k) => k.nom === s.nom); return m.length > 1 ? ` ${m.indexOf(s) + 1}` : ''; };
  // Seuls des Joy-Con se coupent en deux ; Steam et certains pilotes les montrent comme une manette XInput.
  const peutSeparer = (s) => !s.id.endsWith(':D') && entrees.separable(s.pad) && (s.id.endsWith(':G') || /joy-?con|200e|xinput/i.test(s.pad.id));
  function peindrePads() {
    const l = entrees.sources.filter((s) => s.type === 'manette'), cle = l.map((s) => s.id + s.nom + (joueurDe(s.id)?.place ?? '')).join() || 'rien', b = $('.pads'); if (!b) return;
    if (cle !== padsVus) { padsVus = cle; b.classList.toggle('double', l.length > 4); b.innerHTML = l.map((s) => { const j = joueurDe(s.id); return `<div>${j ? symb(j.place) : '<i></i>'}<span>${net(s.nom)}${numeroDe(s, l)}${j ? `, ${net(nomDe(j))}` : ''}</span><svg class="stick" viewBox="-22 -22 44 44" aria-hidden="true"><circle r="20"/><circle r="3" class="mort"/><circle r="6" class="point"/></svg><output></output>${peutSeparer(s) ? `<button type="button" class="couper" data-nav tabindex="-1" data-faire="separer" data-v="${s.pad.index}">${s.id.endsWith(':G') ? 'Réunir L et R' : 'Séparer L et R'}</button>` : '<i></i>'}</div>`; }).join('') || '<p>Aucune manette vue. Branche-la ou associe-la en Bluetooth, puis appuie sur un de ses boutons.</p>'; if (!vise?.isConnected) viser((coupee !== null && $(`.couper[data-v="${coupee}"]`)) || $('#voile [data-defaut]')); }
    const o = $$('output', b); l.forEach((s, i) => { const a = []; if (s.gauche) a.push('gauche'); if (s.droite) a.push('droite'); if (s.haut) a.push('haut'); if (s.bas) a.push('bas'); if (s.action) a.push('action'); if (s.second) a.push('second'); if (s.tiers) a.push('gâchette'); if (s.pause) a.push('pause'); const pt = $$('.point', b)[i]; if (pt) { pt.setAttribute('cx', (s.x * 14).toFixed(1)); pt.setAttribute('cy', (s.y * 14).toFixed(1)); } if (o[i]) o[i].textContent = a.join(' + ') || (s.pad?.mapping === 'standard' || entrees.regle(s.pad) ? 'prête' : 'disposition inconnue, à vérifier'); });
  }
  const ETAPES = { gauche: 'Pousse à gauche', droite: 'Pousse à droite', haut: 'Pousse en haut', bas: 'Pousse en bas', action: 'Bouton principal : sauter, prendre, valider', second: 'Second bouton : pousser, crier, annuler', tiers: 'Troisième bouton : une gâchette', pause: 'Bouton pause' };
  function commencerReglage() { reglage = { r: entrees.creerReglage(), vue: '', t: 0 }; }
  function suivreReglage(dt) {
    const { r } = reglage; r.avancer(); const e = r.etat(), cle = `${e.choisi}|${e.numero}|${e.refus}`; reglage.t += dt; if (entrees.sources.some((s) => s.type === 'clavier' && s.appui.pause)) { FAIRE.annulerReglage(); return; }
    if (e.facultatif && reglage.t > 7) { r.passer(); reglage.t = 0; return; }
    if (e.fini || e.refus === 'perdue' || reglage.t > 20) { reglage = null; dire(e.fini ? 'Manette réglée et mémorisée.' : 'Réglage abandonné : rien n’a changé.'); montrerReglages(); son.jouer(e.fini ? 'valide' : 'annule'); return; }
    if (cle !== reglage.vue) { const k = reglage, v = retourVers; k.vue = cle; k.t = 0; ouvrirPanneau('reglages', `<h2>Régler une manette</h2><p>${e.choisi === null ? e.refus === 'paire' ? 'Deux Joy-Con réunis n’ont pas besoin de réglage. Choisis une autre manette.' : 'Appuie sur un bouton de la manette à régler.' : e.refus === 'croix' ? 'Cette croix ne peut pas servir : utilise le stick.' : e.refus === 'pris' ? 'Ce bouton sert déjà : prends-en un autre.' : e.facultatif ? 'Fais le geste, ou attends pour passer.' : 'Fais le geste, puis relâche.'}</p><p style="font:400 40px/1.1 var(--titre)">${e.choisi === null ? 'Laquelle ?' : ETAPES[e.etape]}</p><div class="jauge"><i style="width:${e.numero / e.total * 100}%"></i></div>${choix('annulerReglage', 'Annuler')}`, 'boite large'); retourVers = v; reglage = k; viser(null); son.jouer('bouge'); }
  }
  /* Noms et scores : chacun fait défiler les surnoms avec sa propre manette. */
  function montrerNoms() {
    ouvrirPanneau('noms', `<h2>Les noms</h2><p>${joueurs.length ? 'Chacun choisit avec son stick, à gauche ou à droite. Au clavier, clique sur un nom près du feu pour l’écrire.' : 'Rejoins d’abord le feu.'}</p><div class="noms"></div><div class="ligne">${choix('zero', 'Remettre les os à zéro', 'data-sur="Sûr ? Appuie encore"')}${choix('fermer', 'C’est bon', 'data-defaut')}</div>`, 'boite large'); peindreNoms();
  }
  function peindreNoms() { const b = $('.noms'); if (b) b.innerHTML = joueurs.map((j) => `<span class="pastille" style="--c:${COULEURS[j.place]}">◂ ${symb(j.place)}${net(nomDe(j))} ▸</span>`).join(''); }
  function changerNom(j, sens) { const l = ['', ...SURNOMS], pris = joueurs.filter((k) => k !== j).map((k) => garde.noms[k.place]).filter(Boolean); let i = Math.max(0, l.indexOf(garde.noms[j.place] || '')); do i = (i + sens + l.length) % l.length; while (pris.includes(l[i])); garde.noms[j.place] = l[i]; son.jouer('bouge'); sauver(); peindreNoms(); }

  /* Équipes : chacun déplace son nom avec sa manette, et tout le monde peut déplacer un ordi. */
  const regard = new Map(); // place du joueur -> ligne qu'il déplace
  function montrerEquipes(message = '') {
    regard.clear(); repartition(); const { n } = modeDe(jeu);
    ouvrirPanneau('equipes', `<h2>Les équipes</h2><p${message ? ' class="alerte"' : ''}>${message || `◂ ▸ : changer d’équipe${nbRobots(jeu) ? '. ▴ ▾ : choisir un ordi à déplacer' : ''}.`}</p><div class="camps" style="--n:${n}"></div><div class="ligne">${choix('equilibrer', `${glyphe('tiers')} Équilibrer`)}${choix('fermer', 'C’est bon', 'data-defaut')}</div>`, 'boite large'); peindreRepartition();
  }
  function peindreRepartition() {
    const b = $('.camps'); if (!b) return; const { gens, n } = repartition(), L = Array.from({ length: n });
    b.innerHTML = `<i></i>${L.map((_, e) => `<b style="background:${EQUIPES[e].f}">${EQUIPES[e].nom}</b>`).join('')}<i></i>` + gens.map((x, i) => { const par = joueurs.filter((j) => ligneDe(j, gens) === i && x.ordi); return `<div class="${par.length ? 'suivi' : ''}">${jeton(x)}</div>${L.map((_, e) => `<button type="button" tabindex="-1" data-case="${i}:${e}" class="${x.equipe === e ? 'ici' : ''}" style="--e:${EQUIPES[e].c}" aria-label="${EQUIPES[e].nom}">${x.equipe === e ? symb(x.place) : ''}</button>`).join('')}<i>${par.map((j) => symb(j.place)).join('')}</i>`; }).join('');
  }
  function ligneDe(j, gens) { const v = regard.get(j.place), i = gens.indexOf(j); return v !== undefined && gens[v]?.ordi ? v : i >= 0 ? i : gens.findIndex((x) => x.ordi); }
  function bougerEquipe(j, d) {
    const { gens, n } = repartition(), i = ligneDe(j, gens); if (i < 0) return;
    if (d === 'gauche' || d === 'droite') { placer(gens[i], Math.max(0, Math.min(n - 1, gens[i].equipe + (d === 'droite' ? 1 : -1)))); return; }
    const l = gens.flatMap((x, k) => (x === j || x.ordi ? [k] : [])), k = l[(l.indexOf(i) + (d === 'bas' ? 1 : -1) + l.length) % l.length]; if (k !== i) { regard.set(j.place, k); son.jouer('bouge'); peindreRepartition(); }
  }
  function equilibrer() { garde.equipes = []; garde.equipesOrdis = []; sauver(); son.jouer('valide'); peindreOptions(); }

  function fermerReglages() { const v = retourVers; reglage = null; retourVers = null; if (v === 'pause') montrerPause(); else fermerPanneau(); if (ecran === 'feu') { peindrePlaces(); viser($('.tablette')); } }

  const FAIRE = {
    fiche: (v) => ouvrirFiche(+v), feu: () => { son.jouer('annule'); versFeu(); }, lancer, option: (v) => changerOption(v, 1),
    reprendre, rejouer: () => { if (page?.pret) { if (panneau === 'fin') { lancer(); } else { son.jouer('lancer'); demarrer(); } } }, plein: pleinEcran,
    son: () => { son.basculer(); if (panneau === 'pause') { const b = $('#voile [data-faire=son]'); b.textContent = son.muet ? 'Son coupé' : 'Son activé'; } majSon(); son.jouer('valide'); },
    separer: (v) => separer(+v), sensibilite: () => changerConfort('sensibilite'), vibration: () => changerConfort('vibration'), recentrer: () => { entrees.recentrer(); son.jouer('valide'); dire('Sticks recentrés.'); }, equipes: () => montrerEquipes(), equilibrer, noms: montrerNoms, telephone: montrerTelephone, manettes: montrerReglages, reglages: montrerReglages, regler: commencerReglage, annulerReglage: () => { reglage = null; montrerReglages(); }, fermer: fermerReglages,
    oublier: () => { entrees.oublierReglages(); dire('Réglages effacés.'); }, zero: () => { garde.os.fill(0); sauver(); peindrePlaces(); dire('Tous les compteurs d’os sont à zéro.'); }, recharger: () => { for (const j of partie.liste) j.joues -= 1; lacherPage(); lancer(); },
  };

  /* ---------- Entrées ---------- */
  const rep = new Map();
  function direction(s, dt) { // répétition quand la direction reste tenue
    const d = ['gauche', 'droite', 'haut', 'bas'].find((k) => s.appui[k]) || ['gauche', 'droite', 'haut', 'bas'].find((k) => s[k]) || '', r = rep.get(s.id) || { d: '', t: 0 }; rep.set(s.id, r);
    if (!d) { r.d = ''; return ''; } if (d !== r.d) { r.d = d; r.t = 0.38; return d; } r.t -= dt; if (r.t > 0) return ''; r.t = 0.14; return d;
  }
  function perdre(j) { // une moitié de paire qui change de forme suit son joueur
    const m = /^(pad:\d+)(:[GD])?$/.exec(j.source), pris = (id) => joueurs.some((k) => k !== j && k.source === id), autre = m && (m[2] ? [m[1]] : [`${m[1]}:G`, `${m[1]}:D`]).find((id) => entrees.trouver(id) && !pris(id));
    if (autre && (ecran !== 'jeu' || panneau)) { j.source = autre; j.appareil = entrees.trouver(autre).nom; dire(m[2] ? `${nomDe(j)} joue avec les deux Joy-Con` : 'Les Joy-Con font deux joueurs'); peindrePlaces(); return; }
    if (m?.[2] && entrees.trouver(m[1]) && ecran !== 'jeu') { partir(j); if (ecran === 'fiche') peindreOptions(); return; }
    j.ancienne = j.source; j.source = null; j.absence = 0; peindrePlaces(); if (ecran === 'fiche') peindreOptions(); if (panneau === 'pause') montrerPause(); else if (ecran === 'jeu' && partie?.lancee && partie.liste.includes(j)) pauser();
  }
  function lire(dt) {
    const src = entrees.lire(); if (src.some((s) => s.action || s.pause)) son.reveiller(); finT -= dt; delai -= dt;
    if (echapVu) { echapVu = false; for (const s of src) if (s.type === 'clavier') s.appui.pause = false; }
    for (const j of [...joueurs]) {
      if (j.vu > 0 && (j.vu -= dt) <= 0 && ecran === 'feu') peindrePlaces(); j.neuf = Math.max(0, (j.neuf || 0) - dt);
      if (j.source && !entrees.trouver(j.source)) perdre(j);
      if (!j.source && joueurs.includes(j)) {
        j.absence += dt; const revenu = /^pad:1\d\d$/.test(j.ancienne) && src.find((s) => s.id === j.ancienne && !joueurDe(s.id)); if (revenu) { reprendrePlace(revenu); continue; } // un téléphone garde son numéro : il reprend sa place tout seul
        const meme = /^Joy-Con (gauche|droit)$/.test(j.appareil) && j.absence < 3 && src.filter((s) => s.nom === j.appareil && !joueurDe(s.id)); if (meme && meme.length === 1) { reprendrePlace(meme[0]); continue; }
        if (ecran === 'feu' && !panneau && j.absence > 45) partir(j);
      }
      const s = j.source && entrees.trouver(j.source); if (attente.has(j.place) && (!s || !(s.action || s.second || s.tiers || s.pause))) attente.delete(j.place);
    }
    if (reglage) { suivreReglage(dt); return; }
    if (panneau === 'reglages') peindrePads();
    const jouant = ecran === 'jeu' && !panneau;
    // D'abord les arrivées et les retours, pour que personne ne soit oublié si quelqu'un valide au même instant.
    const neufs = new Set();
    for (const s of src) {
      if (joueurDe(s.id) || !s.appui.action) continue;
      const perdus = joueurs.filter((k) => !k.source), ici = ecran === 'feu' && !panneau;
      if (s.type === 'manette' && perdus.length && (!ici || perdus.some((k) => k.appareil === s.nom))) { reprendrePlace(s); neufs.add(s.id); } else if (ici || panneau === 'telephone' || (ecran === 'fiche' && !panneau) || (panneau === 'fin' && finT <= 0)) { const n = rejoindre(s); neufs.add(s.id); if (n && ici && !vise) viser($('.tablette')); }
    }
    for (const s of src) {
      const j = joueurDe(s.id); if (neufs.has(s.id)) continue;
      if (jouant) { if (s.type === 'manette' && s.appui.pause && j && !attente.has(j.place)) { pauser(j); return; } continue; }
      if (!j && joueurs.length && s.type === 'manette') continue;
      if (panneau === 'charge') { if ((s.appui.second || s.appui.pause || s.appui.action) && partie.attente > 1.5) { versFeu(); return; } continue; }
      const d = direction(s, dt);
      if (panneau === 'noms' && j && (d === 'gauche' || d === 'droite')) { changerNom(j, d === 'droite' ? 1 : -1); continue; }
      if (panneau === 'equipes' && j) { if (d) { bougerEquipe(j, d); continue; } if (s.appui.tiers) { equilibrer(); continue; } }
      if (ecran === 'fiche' && !panneau && j && s.appui.tiers) { const r = repartition(); if (r.mode === 'equipes' && r.gens.includes(j)) placer(j, (j.equipe + 1) % r.n); continue; }
      if (d && (j || !joueurs.length || panneau)) deplacer(d);
      if (ecran === 'feu' && !panneau) {
        if (!j) continue; if (s.appui.tiers) changerTete(j);
        if (s.appui.second) j.sortie = 0.001; j.sortie = s.second && j.sortie ? j.sortie + dt : 0; if (j.sortie > 0.7) { j.sortie = 0; partir(j); continue; }
      }
      if (ecran === 'fiche' && !panneau && s.appui.pause && s.type === 'clavier') { FAIRE.feu(); return; }
      if (panneau === 'fin' && finT > 0) continue;
      if (s.appui.action && !j?.neuf) { if (!vise || !cibles().includes(vise)) { viser(cibles()[0]); continue; } son.jouer('valide'); appuyer(vise); return; }
      if (panneau === 'pause' && (s.appui.pause || s.appui.second)) { if (partie.liste.every((k) => k.source || k.remplace)) { reprendre(); return; } } else if (['reglages', 'noms', 'equipes', 'telephone'].includes(panneau) && (s.appui.pause || s.appui.second)) { fermerReglages(); return; } else if (ecran === 'feu' && !panneau && s.appui.pause && j) { montrerReglages(); return; }
    }
    if (ecran === 'fiche' && !panneau) { // garder le second bouton ramène au feu : un appui bref ne dérange personne
      const t = src.some((s) => s.second && joueurDe(s.id)); if (!t) retourPret = true; retourT = t && retourPret ? retourT + dt : 0; const b = $('.tenir'); if (b) b.style.width = `${Math.min(100, retourT * 180)}%`; if (retourT > 0.55) { retourT = 0; FAIRE.feu(); }
    } else retourPret = false;
  }
  let retourPret = false;

  /* ---------- Souris ---------- */
  document.addEventListener('click', (e) => { const q = e.target.closest?.('[data-case]'); if (q && panneau === 'equipes') { const [i, t] = q.dataset.case.split(':').map(Number); placer(repartition().gens[i], t); return; } const b = e.target.closest?.('[data-nav]'); if (b) { if (b.dataset.option) { const r = b.getBoundingClientRect(); changerOption(b.dataset.option, e.clientX < r.left + r.width * 0.55 ? 1 : e.clientX < r.right - r.width * 0.2 ? -1 : 1); } else { if (['fermer', 'reprendre', 'manettes', 'regler', 'reglages'].includes(b.dataset.faire)) son.jouer('valide'); appuyer(b); } } });
  document.addEventListener('pointermove', (e) => { souris = 2.5; document.body.classList.add('souris'); const b = e.target.closest?.('[data-nav]'); if (b && !reglage) viser(b); });
  document.addEventListener('pointerup', () => setTimeout(() => { if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); }, 0));
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => son.reveiller(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ecran === 'jeu') pauser(); son.ambiance(false, 0); } else if (ecran === 'jeu' && !panneau) verrou(true); });
  // Fenêtre quittée en pleine partie : pause, seulement si la page avait bien le focus.
  let focalisee = false, sansFocus = 0; const surveillerFocus = (dt) => { const f = document.hasFocus(); if (f) { focalisee = true; sansFocus = 0; } else if (focalisee && (sansFocus += dt) > 0.4) { focalisee = false; if (ecran === 'jeu') pauser(); } };
  let souris = 0;

  /* ---------- Dessin et boucle ---------- */
  const images = Object.fromEntries(JEUX.map((g) => { const m = new Image(); m.src = `images/${g.id}.jpg`; m.onload = () => { for (const c of $$('canvas[data-jeu]')) if (c.dataset.jeu === g.id) peindreVignette(c, g.id, temps); }; return [g.id, m]; }));
  function peindreVignette(t, id, temps) { // une vignette étroite montre surtout le centre d'intérêt du jeu
    if (!t) return; t.dataset.jeu = id; const m = images[id]; if (!m.complete || !m.naturalWidth) return;
    const c = t.getContext('2d'), z = 1.03 + Math.sin(temps * 0.5) * 0.03, k = Math.max(t.width / 480, t.height / 300) * z, centre = JEUX.find((g) => g.id === id).centre, L = 480 * k, H = 300 * k;
    c.drawImage(m, Math.min(0, Math.max(t.width - L, t.width / 2 - centre * k)), (t.height - H) / 2, L, H);
  }
  let temps = 0, avant = performance.now(), vueT = 0;
  function boucle(ms) {
    const dtMs = ms - avant, dt = Math.min(0.1, Math.max(0, dtMs / 1000)); avant = ms; temps += dt; surveillerFocus(dt); lire(dt); parlerTelephones();
    if (motT > 0 && (motT -= dt) <= 0) $('#mot').classList.remove('vu'); if (souris > 0 && (souris -= dt) <= 0) document.body.classList.remove('souris');
    if (partie && !partie.lancee && panneau === 'charge' && (partie.attente += dt) > 15) { ouvrirPanneau('erreur', `<h2>Le jeu ne répond pas</h2><p>${jeu.nom} ne s’est pas chargé.</p>${choix('recharger', 'Réessayer', 'data-defaut')}${choix('feu', 'Retour au feu')}`); }
    if (panneau === 'fin') peindrePodium();
    son.ambiance(ecran !== 'jeu', dt);
    if (ecran !== 'jeu' || panneau === 'charge' || panneau === 'erreur') {
      for (const j of joueurs) j.geste = Math.max(0, (j.geste || 0) - dt);
      scene.dessiner(calme ? dt * 0.3 : dt, { joueurs: ecran === 'feu' ? joueurs.map((j) => ({ place: j.place, x: POSITIONS[j.place], tete: garde.tetes[j.place], geste: j.geste, absent: !j.source })) : [], feuVisible: ecran === 'feu', ms: dtMs, sombre: panneau ? 0.66 : ecran === 'fiche' ? 0.3 : 0, jeu: JEUX[ecran === 'feu' && vise?.classList.contains('tablette') ? +vise.dataset.v : dernierJeu].id });
      if (!calme && (vueT += dt) > 1 / 32) { vueT = 0; if (ecran === 'fiche') peindreVignette($('#fiche canvas'), jeu.id, temps); else if (ecran === 'feu' && !panneau && vise?.classList.contains('tablette')) peindreVignette($('#affiche canvas'), JEUX[+vise.dataset.v].id, temps); }
    }
    requestAnimationFrame(boucle);
  }
  function taille() { const l = innerWidth, h = innerHeight, k = Math.min(l / 1600, h / 900), t = `translate(${(l - 1600 * k) / 2}px,${(h - 900 * k) / 2}px) scale(${k})`; document.body.classList.toggle('etroit', k < 0.6); $('#scene').style.transform = $('#calque').style.transform = t; scene.taille(l, h); }
  addEventListener('resize', taille); taille();
  $('#jeux').innerHTML = JEUX.map((g, i) => `<button type="button" class="pierre tablette${g.bientot ? ' bientot' : ''}" data-nav data-faire="fiche" data-v="${i}"><canvas width="344" height="148" data-jeu="${g.id}"></canvas><h2>${g.nom}</h2></button>`).join('');
  const polices = Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]);
  Promise.race([polices, new Promise((r) => { setTimeout(r, 2000); })]).catch(() => {}).then(() => {
    peindrePlaces(); majSon(); viser($('.tablette')); avant = performance.now(); requestAnimationFrame(boucle);
  });
  window.Kayou = { get etat() { return { ecran, panneau, joueurs, jeu: jeu?.id, page, partie, garde, vise }; }, entrees, FAIRE };
})();
