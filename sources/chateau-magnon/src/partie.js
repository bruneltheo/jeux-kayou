/* Règles de Château-Magnon, sans aucun dessin : tourne aussi dans Node pour les essais.
   Chaque camp vit dans son propre repère : x augmente du château vers l'ennemi. Le camp de droite est seulement dessiné en miroir. */
const SOL_Y = 745;
const alea = (a, b) => a + Math.random() * (b - a);
const choix = l => l[Math.floor(Math.random() * l.length)];
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/* deg : dégâts, cad : secondes entre deux tirs, v : vitesse, g : chute, nb : projectiles, disp : dispersion, perce : bêtes traversées, zone : rayon d'explosion */
const ARMES = [
  { id: 'caillou', nom: 'Caillou', deg: 9, cad: 0.52, v: 820, g: 1300, zone: 24 },
  { id: 'lance', nom: 'Lance', deg: 17, cad: 0.6, v: 980, g: 900, perce: 1 },
  { id: 'fronde', nom: 'Fronde', deg: 14, cad: 0.34, v: 1150, g: 800, zone: 28 },
  { id: 'fourche', nom: 'Fourches', deg: 15, cad: 0.5, v: 1050, g: 800, nb: 2, disp: 34, perce: 1 },
  { id: 'arc', nom: 'Arc', deg: 27, cad: 0.34, v: 1400, g: 600, perce: 1 },
  { id: 'arbalete', nom: 'Arbalète', deg: 62, cad: 0.58, v: 1800, g: 300, perce: 3 },
  { id: 'tromblon', nom: 'Tromblon', deg: 21, cad: 0.7, v: 1700, g: 200, nb: 5, disp: 80 },
  { id: 'fusil', nom: 'Fusil', deg: 74, cad: 0.38, v: 2600, g: 0, perce: 2 },
  { id: 'bazooka', nom: 'Bazooka', deg: 175, cad: 0.78, v: 1250, g: 120, zone: 115 },
  { id: 'minigun', nom: 'Minigun', deg: 27, cad: 0.075, v: 2600, g: 0, disp: 26, perce: 1 },
];
const DPS = ARMES.map(a => a.deg * (a.nb || 1) / a.cad);

/* pv et deg : valeurs relatives, mises à l'échelle à chaque vague. l, h : taille. */
const DINOS = {
  compso: { nom: 'Compsos', pv: 1, v: 92, l: 66, h: 48, deg: 5, cad: 0.75 },
  raptor: { nom: 'Raptors', pv: 2.4, v: 112, l: 125, h: 84, deg: 9, cad: 0.8, saute: 1 },
  ptero: { nom: 'Ptéros', pv: 1.7, v: 125, l: 110, h: 50, deg: 9, cad: 1.2, vole: 1 },
  cracheur: { nom: 'Cracheurs', pv: 3.4, v: 74, l: 125, h: 92, deg: 8, cad: 3.1, crache: 330 },
  ankylo: { nom: 'Ankylos', pv: 8, v: 46, l: 165, h: 86, deg: 20, cad: 1.3, casse: 3 },
  tricera: { nom: 'Tricératops', pv: 15, v: 52, l: 235, h: 150, deg: 30, cad: 1.5, charge: 1 },
  brachio: { nom: 'Brachiosaure', pv: 36, v: 31, l: 330, h: 330, deg: 46, cad: 2.2, haut: 1, gros: 1 },
  rex: { nom: 'T-rex', pv: 46, v: 37, l: 330, h: 270, deg: 58, cad: 1.6, gros: 1, rugit: 11 },
  roi: { nom: 'Le Roi Rex', pv: 82, v: 27, l: 430, h: 350, deg: 76, cad: 1.6, gros: 1, rugit: 8, roi: 1 },
};
const VAGUES = [
  { c: { compso: 8 } }, { c: { compso: 8, raptor: 3 } }, { c: { compso: 5, raptor: 4, ptero: 3 }, t: 'Attention au ciel !' },
  { c: { raptor: 5, cracheur: 3, ankylo: 1 }, t: 'Gare aux cracheurs !' }, { c: { compso: 13, ptero: 5, ankylo: 2 } }, { c: { tricera: 1, raptor: 6, cracheur: 3 }, t: 'Un tricératops charge !' },
  { c: { tricera: 2, ptero: 6, compso: 12 } }, { c: { rex: 1, raptor: 6, compso: 6 }, t: 'Le T-rex a faim !' }, { c: { ankylo: 4, cracheur: 5, tricera: 2 } },
  { c: { brachio: 1, ptero: 7, raptor: 8 }, t: 'La terre tremble…' }, { c: { rex: 1, tricera: 3, brachio: 1, compso: 12 }, t: 'Ils arrivent tous !' }, { c: { roi: 1, raptor: 8, ptero: 5, cracheur: 3 }, t: 'Le Roi Rex !' },
];
const COURTE = [0, 1, 2, 3, 5, 7, 9, 11]; // vagues gardées pour une partie courte

/* Améliorations. moi : pour soi seul ; sinon pour tout le château, avec un pot commun à remplir. */
const CHOIX = {
  force: { nom: 'Muscles', detail: '+18 % de dégâts', moi: 1 },
  vitesse: { nom: 'Doigts agiles', detail: '+15 % de cadence', moi: 1 },
  agrandir: { nom: 'Agrandir', detail: 'Tours hautes, portée, vie', max: 5, part: 0.7 },
  pieux: { nom: 'Pieux', detail: 'Barrage plus solide', max: 5, part: 0.4 },
  reparer: { nom: 'Réparer', detail: 'Rend de la vie' },
  oeuf: { nom: 'Œuf surprise', detail: 'Un dino chez les rivaux', duel: 1 },
};
const D_MUR = 6, D_PIEUX = 135, RECHARGE = 7;

/* Trois cartes. plaine : le château à gauche, l'ennemi à droite. deuxcotes : le château au milieu, l'ennemi des deux côtés. large : vue plongeante, le château en bas au milieu, l'ennemi sur toute la largeur en haut.
   Chaque bête avance sur sa propre ligne : d.x est sa distance au mur le long de cette ligne (comptée depuis xM), placer() en déduit sa vraie position et son cadre à l'écran. Ainsi ses règles sont les mêmes partout.
   Positions du monde : x, y (SOL_Y au sol, plus petit en hauteur) et z, la profondeur, qui ne sert que sur la carte large. */
const CARTES = {
  plaine: { nom: 'La Plaine', detail: 'Le château à gauche, les dinos à droite', k: 1, r: 1, v: 1 },
  deuxcotes: { nom: 'Deux fronts', detail: 'Le château au milieu, attaqué des deux côtés', k: 0.85, r: 0.82, v: 1 },
  large: { nom: 'Grande invasion', detail: 'Les dinos déferlent sur toute la largeur', k: 0.84, r: 0.72, v: 1 },
};
/* Caméra de la carte large, en unités 3D (50 points) : la même formule sert aux règles et au dessin */
const VUE = (() => { const a = 0.84, D = 38, f = 1596, e = 190 * D / f, s = Math.sin(a), c = Math.cos(a); return { a, s, c, f, y: D * s + e * c, z: D * c - e * s }; })();
const projeter = (X, Y, Z) => { const y = Y - VUE.y, z = Z - VUE.z, p = -y * VUE.s - z * VUE.c; return { x: 800 + VUE.f * X / p, y: 450 - VUE.f * (y * VUE.c - z * VUE.s) / p, k: VUE.f / p / 50 }; };
const rayon = (sx, sy) => { const u = (450 - sy) / VUE.f; return [(sx - 800) / VUE.f, -VUE.s + u * VUE.c, -VUE.c - u * VUE.s]; };
const surSol = (sx, sy, Y) => { const [a, b, c] = rayon(sx, sy), t = (Y - VUE.y) / b; return { X: a * t, Z: VUE.z + c * t }; }; // point visé à la hauteur Y
const surPlan = (sx, sy, Z) => { const [a, b, c] = rayon(sx, sy), t = (Z - VUE.z) / c; return { X: a * t, Y: VUE.y + b * t }; }; // point visé à la profondeur Z
const Z_MUR = 150, Z_PIED = -120; // carte large : devant du mur, allée de la cour

class Camp {
  constructor(partie, no, fiches) {
    this.partie = partie; this.no = no; this.n = fiches.length; const carte = this.carte = partie.carte, duel = partie.duel, n = this.n; this.large = carte === 'large'; this.deux = carte === 'deuxcotes'; this.larg = duel ? 800 : 1600;
    if (carte === 'plaine') {
      const W = duel ? 390 : 730, sp = this.pas = Math.min(118, (W - 130) / n); this.xM = Math.round(Math.max(duel ? 320 : 430, 130 + n * sp)); // xM : face avant du mur
      const x0 = this.xM - 40 - n * sp; this.tours = fiches.map((_, i) => ({ x: x0 + (i + 0.5) * sp })); this.xG = 16; this.C = this.xM / 2; this.q = 1; this.xc = 0;
    } else {
      const W0 = duel ? 340 : 560, sp = this.pas = Math.min(duel ? 80 : 112, ((duel ? 340 : 660) - 90) / n), W = Math.max(W0, n * sp + 90), C = this.C = this.larg / 2; this.xM = C + W / 2; this.xG = C - W / 2; this.tours = fiches.map((_, i) => ({ x: C + (i - (n - 1) / 2) * sp })); this.q = Math.min(1, W / 560); this.xc = C - 112 * this.q; // q : largeur des postes de la cour, xc : début de la catapulte
    }
    if (this.large) this.larg = this.xM + 930;
    this.L = this.larg + (duel || this.large ? 0 : 60) - this.xM; this.ech = duel ? (this.deux ? 0.66 : 0.8) : this.deux ? 0.9 : 1; // échelle des bêtes
    this.dP = Math.min(D_PIEUX, this.L * 0.42); this.taille = Math.min(1, this.pas / 84) * (duel ? 0.92 : 1); // distance des pieux, échelle des personnages
    this.stade = 0; this.pieux = 0; this.renfort = 0; this.pot = { agrandir: 0, pieux: 0 }; this.pvMax = 650 + 130 * n; this.pv = this.pvMax; this.barMax = this.barrage(); this.bars = this.deux ? [this.barMax, this.barMax] : [this.barMax];
    this.dinos = []; this.tirs = []; this.crachats = []; this.file = []; this.cata = { charge: 0, repos: 0, force: [] }; this.oeufs = 0; this.tombe = false; this.secoue = 0;
    this.js = fiches.map((f, i) => ({ no: f.no, robot: !!f.robot, i, etat: 'tour', tour: i, x: this.tours[i].x, y: 0, z: 0, sens: 1, vx: 0, vu: this.vuDepart(i), elan: 0, repos: 0, recul: 0, niveau: 0, xp: 0, points: 0, force: 1, vitesse: 1, trophees: 0, boost: 0, boue: 0, colle: 0, tremble: 0, ko: 0, sonne: 0, recharge: 0, tient: 0, geste: 0, anim: 0, choix: 0, pret: false, stats: { tues: 0, aides: 0, coups: 0, repare: 0 }, ia: { t: 0, but: null, err: [0, 0], travail: 0, gigot: alea(6, 14), boue: alea(18, 40), choix: 0, adresse: f.adresse || alea(0.72, 0.92) } }));
  }
  vuDepart(i) { return this.large ? { x: this.C + (i - (this.n - 1) / 2) * 70, y: 420 } : this.deux ? { x: this.C + (i % 2 ? -1 : 1) * (this.xM - this.C + this.L * 0.3), y: SOL_Y - 30 } : { x: this.xM + this.L * 0.35, y: SOL_Y - 30 }; }
  get bar() { return this.bars.reduce((s, b) => s + b, 0) / this.bars.length; } // moyenne des barrages, pour la jauge
  barrage() { return (110 + 45 * this.n) * (1 + this.pieux * 0.65) * (this.deux ? 0.7 : 1); }
  hauteur(i) { if (this.large) return 118 + this.stade * 12; return (this.partie.duel ? 170 : 185) + (this.deux ? Math.min(i, this.n - 1 - i) : this.n - 1 - i) * Math.min(24, 100 / this.n) + this.stade * 21; }
  sommet(i) { return SOL_Y - this.hauteur(i); }
  portee(j) { return this.xM + this.L * Math.min(1, (this.carte === 'plaine' ? 0.5 : 0.6) + 0.018 * Math.min(j.niveau, 9) + 0.055 * this.stade); }
  arme(j) { return ARMES[Math.min(j.niveau, ARMES.length - 1)]; }
  maitrise(j) { return 1 + 0.08 * Math.max(0, j.niveau - ARMES.length + 1); }
  dps(j) { return DPS[Math.min(j.niveau, 9)] * j.force * j.vitesse * this.maitrise(j); }
  ev(nom, x, y, o) { const z = o && o.z || 0, e = this.ecran(x, y, z); this.partie.evts.push({ nom, camp: this.no, ...o, x: e.x, y: e.y, z }); }
  /* Du monde du camp vers l'écran 1600 x 900 */
  ecran(x, y, z = 0) { let k = 1; if (this.large) { const e = projeter((x - 800) / 50, (SOL_Y - y) / 50, -z / 50); x = e.x; y = e.y; k = e.k; } return { x: this.no ? 1600 - x : x, y, k }; }
  virt(x, d) { return d.s < 0 ? 2 * this.C - x : x; } // du vrai x vers celui de la ligne d'une bête, et inversement
  /* Place une bête : museau (nx, nz), milieu (cx, cz), cadre à l'écran (bx, by, bl, bh), point à viser (ax, ay), éloignement (rang) */
  placer(d) {
    const hv = Math.min(d.h * 0.55, 150); d.hv = hv;
    if (!this.large) { d.bx = d.s < 0 ? 2 * this.C - d.x - d.l : d.x; d.nx = this.virt(d.x, d); d.nz = d.cz = 0; d.cx = d.bx + d.l / 2; d.bl = d.l; d.bh = d.h; d.by = SOL_Y - d.y - d.h; d.ax = this.virt(d.x + d.l * 0.42, d); d.ay = SOL_Y - d.y - hv; d.rang = d.x; return; }
    if (!d.D.vole) { const u = d.x - this.xM; d.nx = d.xA + d.dx * u; d.nz = Z_MUR + d.dz * u; } d.cx = d.nx + d.dx * d.l * 0.45; d.cz = d.nz + d.dz * d.l * 0.45; d.rang = this.xM + d.nz - Z_MUR;
    const e = projeter((d.cx - 800) / 50, (d.y + d.h * 0.5) / 50, -d.cz / 50), a = Math.abs(d.dx), b = Math.abs(d.dz); d.bl = (a + b * 0.42) * d.l * e.k; d.bh = (d.h * 0.67 + d.l * b * 0.6) * e.k; d.bx = e.x - d.bl / 2; d.by = e.y - d.bh / 2; d.ax = e.x; d.ay = e.y;
  }
  /* Écart au sol entre un point et le corps d'une bête, sur la carte large */
  ecart(d, x, z) { const u = borne((x - d.nx) * d.dx + (z - d.nz) * d.dz, 0, d.l * 0.9); return Math.max(0, Math.hypot(x - d.nx - d.dx * u, z - d.nz - d.dz * u) - Math.max(18, d.l * 0.19)); }

  /* ---------- Vagues ---------- */
  preparer(v, i, N) {
    const p = i / (N - 1), att = p * 9.7, a = Math.floor(att), dps = Math.min(a, 9) >= 9 ? DPS[9] : DPS[a] + (DPS[a + 1] - DPS[a]) * (att - a), n = this.n, d = this.partie.difficulte - 1, K = CARTES[this.carte], monte = q => 1 + (q - 1) * Math.min(1, (i + 1) / 5); // les premières vagues laissent le temps de s'installer
    const liste = []; for (const t in v.c) { const D = DINOS[t], q = Math.max(1, Math.round(v.c[t] * (D.gros ? 1 : 0.5 + 0.5 * n) * (this.partie.duel ? 0.75 : 1) * (D.gros ? 1 : monte(REGLAGE.nb[d])))); for (let k = 0; k < Math.min(q, D.gros ? 1 : 40); k++) liste.push(t); }
    const somme = liste.reduce((s, t) => s + DINOS[t].pv, 0); this.budget = dps * (1 + 0.045 * i) * 25 * REGLAGE.k * (1 + REGLAGE.m * p) * (1.38 * n - 0.98) * (this.partie.duel ? 0.85 : 1) * monte(REGLAGE.pv[d]) * monte(K.k) * (1 - 0.35 * Math.exp(-i / 2)) * (N < 10 ? 1.4 : 1); this.unite = this.budget / somme; this.rage = REGLAGE.r * (1 + 1.4 * p) * monte(REGLAGE.deg[d]) * K.r; this.allure = monte(REGLAGE.vit[d]) * K.v;
    for (; this.oeufs > 0; this.oeufs--) liste.push(choix(i < 3 ? ['ankylo', 'cracheur'] : ['ankylo', 'tricera']));
    /* les plus gros ferment la marche, le reste arrive par petits groupes mêlés */
    const gros = liste.filter(t => DINOS[t].gros), petits = liste.filter(t => !DINOS[t].gros).sort(() => Math.random() - 0.5), duree = 30 + 9 * p; let t = 0.4;
    /* Une petite bande arrive ensemble : du même côté, ou d'un même coin de l'horizon */
    let bande = 0; const lieu = () => this.large ? alea(-1, 1) : 0; let ou = lieu(), cote = Math.random() < 0.5 ? 1 : -1; const poser = (t, q, seul) => this.file.push({ t, q, s: this.deux ? (seul && this.partie.duel ? -1 : cote) : 1, ou: borne(ou + alea(-0.16, 0.16), -1, 1) });
    this.file = []; petits.forEach((q, k) => { poser(t, q); t += k % 3 === 2 ? duree / petits.length * 2.2 : duree / petits.length * 0.4; if (k % 3 === 2) { cote = -cote; ou = ++bande % 2 ? -Math.sign(ou) * alea(0.2, 1) : lieu(); } }); gros.forEach((q, k) => { ou = alea(-0.5, 0.5); cote = Math.random() < 0.5 ? 1 : -1; poser(duree * (0.35 + 0.35 * k), q, true); }); this.file.sort((a, b) => a.t - b.t); this.horloge = 0;
  }
  naitre({ q: type, s = 1, ou = 0 }) {
    const D = DINOS[type], k = this.ech * (this.large ? (D.gros ? 1.1 : 1.4) : 1), pv = D.pv * this.unite, duel = this.partie.duel;
    const d = { type, D, s, ech: k, x: this.larg + (duel || this.large ? 0 : 20), y: 0, dx: s, dz: 0, pv, pvMax: pv, l: D.l * k, h: D.h * k, v: D.v * this.L / 1000 * alea(0.92, 1.08) * (duel ? 1.35 : 1) * this.allure, t: alea(0, 5), att: 0, flash: 0, recul: 0, voie: alea(-9, 15), pause: alea(0, 46), cri: D.rugit ? 5 : 0, mord: 0, nait: (duel && s > 0) || this.large ? 0.4 : 0 };
    if (this.large) { const x0 = this.C + (duel ? ou * 545 - 185 : ou * 1130), W = this.xM - this.xG; d.xA = this.C + ou * W * 0.47; const X = x0 - d.xA, l = Math.hypot(X, this.L); d.dx = X / l; d.dz = this.L / l; d.x = this.xM + l; d.v *= l / this.L; d.nx = x0; d.nz = Z_MUR + this.L; }
    if (D.vole) { d.y = this.large ? alea(210, 280) : alea(330, 420); d.cible = null; d.phase = 'vient'; }
    if (type === 'cracheur') d.arret = this.xM + D.crache * k * alea(0.75, 1.1);
    this.placer(d); this.dinos.push(d); if (D.gros) this.ev('gros', d.cx, SOL_Y - d.h, { type, z: d.cz });
  }
  blesser(d, deg, j, x, y) {
    if (d.mort) return; const e = Math.min(d.pv, deg); d.pv -= deg; d.flash = 0.09; if (!d.D.gros && d.type !== 'tricera') d.recul = Math.min(60, d.recul + 260 * e / d.pvMax * 0.2);
    const xp = 100 * this.n * e / this.budget; if (j) this.gagner(j, xp * 0.5); for (const k of this.js) this.gagner(k, xp * 0.5 / this.n, !j || k !== j);
    if (d.pv <= 0) { d.mort = true; if (j) j.stats.tues++; this.ev('mort', d.cx, SOL_Y - d.y - d.h / 2, { type: d.type, no: j && j.no, z: d.cz, ech: d.ech }); } else this.ev('touche', x, y, { gros: e > this.budget * 0.02, z: d.cz });
  }
  gagner(j, xp, discret) {
    j.xp += xp; j.trophees += discret ? 0 : xp; const seuil = this.partie.seuil(j.niveau);
    if (j.xp >= seuil) { j.xp -= seuil; j.niveau++; j.points++; this.ev('niveau', j.x, this.yJ(j) - 120, { no: j.no, arme: j.niveau < ARMES.length ? j.niveau : -1 }); }
  }
  depart(j) { const e = this.ecran(j.x, this.yJ(j) - 60, j.z); return { dx: e.x, dy: e.y }; }
  yJ(j) { return j.etat === 'tour' ? this.sommet(j.tour) : SOL_Y - j.y; }

  /* ---------- Un pas de temps ---------- */
  maj(dt, cmds) {
    this.secoue = Math.max(0, this.secoue - dt);
    if (this.file.length) { const vide = !this.dinos.length; this.horloge += dt * (vide ? 2.5 : 1); while (this.file.length && this.file[0].t <= this.horloge) this.naitre(this.file.shift()); }
    for (const j of this.js) this.majJoueur(j, dt, j.robot ? this.penser(j, dt) : cmds[j.no] || {});
    this.majCata(dt); for (const d of this.dinos) { this.majDino(d, dt); this.placer(d); } this.dinos = this.dinos.filter(d => !d.mort && !d.parti); this.majTirs(dt);
    if (this.pv <= 0 && !this.tombe) { this.pv = 0; this.tombe = true; this.ev('chateau', this.xM - 100, SOL_Y - 150); }
  }
  voisin(j, sx, garde) { const l = this.js.filter(k => k !== j && garde(k)); if (!l.length) return null; const cote = l.filter(k => sx && Math.sign(k.x - j.x) === Math.sign(sx)); return (cote.length ? cote : l).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0]; }
  gigot(j, sx) {
    if (j.recharge > 0) { this.ev('vide', j.x, this.yJ(j) - 100, { no: j.no }); return; }
    const c = this.voisin(j, 0, k => k.etat === 'ko') || this.voisin(j, sx, k => k.boost <= 0) || this.voisin(j, sx, () => true); if (!c) { this.ev('vide', j.x, this.yJ(j) - 100, { no: j.no, seul: 1 }); return; }
    j.recharge = RECHARGE; j.stats.aides++; this.gagner(j, 5); this.ev('gigot', c.x, this.yJ(c) - 60, { no: j.no, a: c.no, ...this.depart(j), reveil: c.etat === 'ko' });
    if (c.etat === 'ko') { c.ko = 0; c.etat = this.large && c.z > 0 ? 'dehors' : 'sol'; } c.boost = 5; c.boue = c.colle = 0;
  }
  lancerBoue(j, sx) {
    if (j.recharge > 0) { this.ev('vide', j.x, this.yJ(j) - 100, { no: j.no }); return; }
    const rival = this.partie.duel ? this.partie.camps[1 - this.no] : this, tri = (a, b) => b.trophees - a.trophees, l = rival.js.filter(k => k !== j && k.etat !== 'ko'), cote = !this.partie.duel && sx ? l.filter(k => Math.sign(k.x - j.x) === Math.sign(sx)).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x)) : [], c = cote[0] || l.sort(tri)[0];
    if (!c) { this.ev('vide', j.x, this.yJ(j) - 100, { no: j.no, seul: 1 }); return; }
    j.recharge = RECHARGE; j.stats.coups++; c.boue = 3.5; c.boost = 0; rival.ev('boue', c.x, rival.yJ(c) - 60, { no: j.no, a: c.no, ...this.depart(j) });
  }
  assommer(j, duree) { if (j.etat === 'ko' || j.etat === 'vol') return; if (j.etat === 'tour') j.y = this.hauteur(j.tour); j.etat = 'ko'; j.ko = duree; j.sens = 1; j.x = borne(j.x, this.xG + 44, this.xM - 40); this.ev('ko', j.x, SOL_Y - j.y - 50, { no: j.no }); }
  majJoueur(j, dt, c) {
    for (const k of ['repos', 'recul', 'boost', 'boue', 'colle', 'tremble', 'recharge', 'geste', 'sonne']) j[k] = Math.max(0, j[k] - dt); j.anim += dt; j.tire = false; j.travaille = null;
    /* bouton d'entraide : court, un gigot ; gardé, de la boue */
    if (c.tiers) { const a = j.tient; j.tient += dt; if (a < 0.38 && j.tient >= 0.38 && j.etat !== 'ko') { this.lancerBoue(j, c.x); } } else { if (j.tient > 0 && j.tient < 0.38 && j.etat !== 'ko') this.gigot(j, c.x); j.tient = 0; }
    if (j.etat === 'ko') { j.y = Math.max(0, j.y - 620 * dt); if (!j.y) j.ko -= dt; if (j.ko <= 0) { j.etat = this.large && j.z > 0 ? 'dehors' : 'sol'; this.ev('leve', j.x, SOL_Y - 40, { no: j.no }); } return; }
    if (j.etat === 'vol') { const v = j.vol; v.t += dt; const k = v.t / v.d; j.x = v.x0 + (v.x1 - v.x0) * k; j.z = v.z1 * k; j.y = Math.sin(Math.min(1, k) * Math.PI) * 420; if (k >= 1) { j.y = 0; j.etat = 'dehors'; j.sonne = 0.5; this.souffle(j.x, SOL_Y - 40, 150, v.deg, j, j.z); this.ev('boum', j.x, SOL_Y - 30, { r: 150, z: j.z }); } return; }
    if (j.etat === 'monte' || j.etat === 'descend') { const s = j.etat === 'monte' ? 1 : -1, H = this.hauteur(j.tour); j.y = borne(j.y + s * dt * (s > 0 ? 620 : 900), 0, H); j.x += (this.tours[j.tour].x - j.x) * Math.min(1, dt * 14); if (s > 0 && j.y >= H) { j.etat = 'tour'; j.y = 0; j.sens = 1; } if (s < 0 && !j.y) { j.etat = 'sol'; j.tour = -1; } return; }
    if (j.etat === 'tour') {
      const duo = this.js.some(k => k !== j && k.etat === 'tour' && k.tour === j.tour); j.duo = duo; j.x = this.tours[j.tour].x; j.z = 0;
      if (c.second) { j.y = this.hauteur(j.tour); j.etat = 'descend'; this.ev('glisse', j.x, this.sommet(j.tour), { no: j.no }); return; }
      const n = Math.hypot(c.x || 0, c.y || 0), v = j.vu, gene = j.boue > 0; j.elan = n > 0.1 ? Math.min(1, j.elan + dt * 3.2) : 0;
      const vit = (300 + 780 * j.elan) * (gene ? 0.45 : n > 0.1 && n < 0.7 && this.proche(v.x, v.y, 60, j) ? 0.65 : 1); /* stick poussé doucement près d'une bête : le viseur ralentit */ v.x += (c.x || 0) * vit * dt; v.y += (c.y || 0) * vit * dt * 0.85;
      if (gene) { v.x += Math.sin(j.anim * 7 + j.i) * 560 * dt; v.y += Math.cos(j.anim * 5.3 + j.i) * 420 * dt; }
      else if (n < 0.1) { const d = this.proche(v.x, v.y, 80, j); if (d) { v.x += (d.ax - v.x) * Math.min(1, dt * 7); v.y += (d.ay - v.y) * Math.min(1, dt * 7); } } // le viseur suit une bête quand on lâche le stick
      if (this.large) { v.x = borne(v.x, 10, this.partie.duel ? 790 : 1590); v.y = borne(v.y, this.limite(j), this.yMur()); }
      else { const p = Math.min(this.portee(j), this.larg - 8); v.x = borne(v.x, this.deux ? 2 * this.C - p : this.xM + 14, p); v.y = borne(v.y, 170, SOL_Y - 6); } if (this.deux) j.sens = v.x < j.x ? -1 : 1;
      if (j.colle > 0 || j.tremble > 0) return;
      if (c.tir) { j.tire = true; if (j.repos <= 0) this.tirer(j); } return;
    }
    /* À pied : dans la cour, ou devant le mur après un vol en catapulte */
    if (j.sonne > 0) { j.vx *= 0.9; j.x += j.vx * dt; } else { j.vx += ((c.x || 0) * 340 * (j.boue > 0 ? 0.45 : j.boost > 0 ? 1.35 : 1) - j.vx) * (1 - Math.exp(-(Math.abs(c.x || 0) > 0.1 ? 14 : 18) * dt)); j.x += j.vx * dt; if (Math.abs(c.x || 0) > 0.2) j.sens = Math.sign(c.x); }
    const g0 = this.carte === 'plaine' ? 50 : this.xG + 34;
    if (j.etat === 'dehors') {
      if (this.large) { j.vz = j.sonne > 0 ? 0 : (j.vz || 0) + ((c.y || 0) * -340 * (j.boost > 0 ? 1.35 : 1) - (j.vz || 0)) * (1 - Math.exp(-(Math.abs(c.y || 0) > 0.1 ? 14 : 18) * dt)); j.z += j.vz * dt; j.z = Math.min(j.z, Z_MUR + this.L - 60); j.x = borne(j.x, this.C - (this.partie.duel ? 380 : 900), this.C + (this.partie.duel ? 380 : 900)); if (j.z < Z_MUR + 24) { j.etat = 'sol'; j.z = Z_PIED; j.x = borne(j.x, g0, this.xM - 34); } }
      else { j.x = borne(j.x, this.partie.duel ? 30 : 50, this.larg - 30); if (j.x < this.xM - 30 && (!this.deux || j.x > this.xG + 30)) j.etat = 'sol'; }
      if (j.etat === 'dehors') for (const d of this.dinos) if (!d.D.vole && d.mord > 0.12 && j.sonne <= 0 && this.contact(d, j, 50, 0.4)) { this.assommer(j, 3.5); return; }
    } else { j.x = borne(j.x, g0, this.xM - 34); if (this.large) j.z = Z_PIED; }
    if (j.sonne > 0) return;
    if (c.second && j.geste <= 0) { j.geste = 0.3; this.ev('swing', j.x + j.sens * 30, SOL_Y - 50, { no: j.no }); for (const k of this.js) if (k !== j && (k.etat === 'sol' || k.etat === 'dehors') && Math.abs(k.x - j.x - j.sens * 34) < 52) { k.sonne = 0.7; k.vx = j.sens * 520; j.stats.coups++; this.ev('pousse', k.x, SOL_Y - 60, { no: j.no, a: k.no }); }
      if (j.etat === 'dehors') for (const d of this.dinos) if (!d.D.vole && this.contact(d, j, 90, 1)) { this.blesser(d, this.dps(j) * 0.9, j, d.nx, SOL_Y - 50); if (!d.D.gros) d.recul += 40; } }
    if (j.etat === 'sol' && c.y < -0.55) { const t = this.tourProche(j); if (t >= 0) { j.tour = t; j.etat = 'monte'; this.ev('grimpe', j.x, SOL_Y - 40, { no: j.no }); return; } }
    if (c.tir && j.etat === 'sol') { const p = this.poste(j); if (p) { j.travaille = p; j.sens = p === 'cata' ? -1 : 1; this.travailler(j, p, dt); } }
  }
  limite(j) { return Math.max(104, projeter(0, 0, -(this.portee(j) - this.xM + Z_MUR) / 50).y); } // carte large : ligne d'écran la plus lointaine à portée
  yMur() { return projeter(0, 0, -(Z_MUR + 20) / 50).y; }
  tourProche(j) { let b = -1, m = Math.max(48, this.pas * 0.6); this.tours.forEach((t, i) => { const d = Math.abs(t.x - j.x); if (d < m && this.js.filter(k => k !== j && k.tour === i && ['tour', 'monte'].includes(k.etat)).length < 2) { m = d; b = i; } }); return b; }
  contact(d, j, r, part) { if (this.large) return this.ecart(d, j.x, j.z) < r * 0.7; const x = this.virt(j.x, d); return d.x - x < r && x < d.x + d.l * part; }
  /* Postes de la cour, de gauche à droite : cuillère de la catapulte, treuil, tas de pieux, mur */
  poste(j) { const q = this.q, x = j.x - this.xc, e = this.carte === 'plaine' ? this.xM - j.x : Math.min(this.xM - j.x, j.x - this.xG); return e < 88 * q ? 'mur' : e < 176 * q ? 'pieux' : x > 84 * q && x < 170 * q ? 'cata' : null; }
  cuillere(j) { const x = j.x - this.xc; return j.etat === 'sol' && x < 84 * this.q && (this.carte === 'plaine' || x > 18 * this.q); }
  coteDe(j) { return this.deux && j.x < this.C ? 1 : 0; } // barrage le plus proche : 0 à droite, 1 à gauche
  travailler(j, p, dt) {
    const k = j.boost > 0 ? 1.5 : 1, f = this.coteDe(j); let fait = false; if (this.carte !== 'plaine' && p !== 'cata') j.sens = j.x < this.C ? -1 : 1;
    if (p === 'mur' && this.pv < this.pvMax) { this.pv = Math.min(this.pvMax, this.pv + this.pvMax * 0.021 * k * dt); fait = true; } else if (p === 'mur' && this.renfort < 0.5) { const q = 0.007 * k * dt; this.renfort += q; const v = this.pvMax * q; this.pvMax += v; this.pv += v; fait = true; } // mur intact : on l'épaissit
    if (p === 'pieux' && this.bars[f] < this.barMax) { this.bars[f] = Math.min(this.barMax, this.bars[f] + this.barMax * 0.13 * k * dt); fait = true; }
    if (p === 'cata' && this.cata.repos <= 0) { this.cata.force.push(j); }
    if (fait) { this.gagner(j, 5 * dt); j.stats.repare += dt; j.coup = (j.coup || 0) + dt; if (j.coup > 0.38) { j.coup = 0; this.ev('marteau', p === 'mur' ? (j.sens < 0 ? this.xG : this.xM) - 30 * j.sens : j.x + 30 * j.sens, SOL_Y - 60, { no: j.no, z: j.z }); } }
  }
  majCata(dt) {
    const c = this.cata, f = c.force; c.force = []; c.repos = Math.max(0, c.repos - dt); c.tireurs = f.length; if (!f.length) { c.charge = Math.max(0, c.charge - dt * 0.12); return; }
    c.charge += dt * 0.2 * (f.length > 1 ? 1.25 * f.length : 1); if (c.charge < 1) return; c.charge = 0; c.repos = 2.5;
    const cible = this.dinos.filter(d => !d.D.vole && d.x < this.larg - 10).sort((a, b) => b.pv - a.pv)[0], moyenne = this.js.reduce((s, j) => s + this.dps(j), 0) / this.n;
    let x1, z1 = 0; const u = cible && cible.x + cible.l * 0.3 - (cible.stop ? 0 : cible.v * 0.8);
    if (this.large) { x1 = this.C; z1 = Z_MUR + this.L * 0.4; if (cible) { const q = Math.max(70, u - this.xM); x1 = cible.xA + cible.dx * q; z1 = Z_MUR + cible.dz * q; } } else x1 = cible ? this.virt(borne(u, this.xM + 60, this.larg - 60), cible) : this.xM + this.L * 0.5;
    const passager = this.js.find(j => this.cuillere(j) && !f.includes(j)), deg = moyenne * 3.4 * (f.length + (passager ? 2 : 0)), x0 = this.xc + 60 * this.q;
    f.forEach(j => { j.stats.aides++; }); this.ev('catapulte', x0 + 10, SOL_Y - 60, { passager: passager && passager.no });
    if (passager) { passager.etat = 'vol'; passager.sens = x1 < passager.x ? -1 : 1; passager.vol = { x0: passager.x, x1, z1, t: 0, d: 1.05, deg }; } else this.tirs.push({ a: 'rocher', x: x0, y: SOL_Y - 120, z: 0, vx: (x1 - x0) / 0.95, vy: -900, vz: z1 / 0.95, g: 2 * (900 * 0.95 + 80) / 0.95 / 0.95, deg, zone: 135, perce: 0, vus: new Set(), j: f[0], t: 0 });
  }
  proche(x, y, r, j) { let b = null, m = r; const lim = this.portee(j) + 30; for (const d of this.dinos) { if (d.rang > lim) continue; const cx = borne(x, d.bx, d.bx + d.bl), cy = borne(y, d.by, d.by + d.bh), q = Math.hypot(x - cx, y - cy); if (q < m) { m = q; b = d; } } return b; }
  tirer(j) {
    if (this.large) { this.tirerLoin(j); return; }
    const a = this.arme(j), x = j.x + 26 * this.taille * (j.vu.x < j.x ? -1 : 1), y = this.sommet(j.tour) - 52 * this.taille, d = this.proche(j.vu.x, j.vu.y, 62, j); let tx = j.vu.x, ty = j.vu.y;
    if (d) { const tf = Math.hypot(tx - x, ty - y) / a.v, bouge = d.stop ? 0 : d.v * d.s; tx = tx * 0.45 + d.ax * 0.55 - bouge * tf; const hy = SOL_Y - d.y - Math.min(d.h * 0.55, 160); ty = ty * 0.45 + hy * 0.55; }
    this.recharger(j, a); const nb = a.nb || 1;
    for (let i = 0; i < nb; i++) { const q = nb > 1 ? ((i / (nb - 1)) - 0.5) * 2 : 0, X = tx + q * (a.disp || 0) + (nb === 1 && a.disp ? alea(-1, 1) * a.disp : 0), Y = ty + (nb > 1 ? q * (a.disp || 0) * 0.35 : a.disp ? alea(-1, 1) * a.disp * 0.5 : 0), dx = X - x, dy = Y - y, tf = Math.max(0.09, Math.hypot(dx, dy) / a.v); this.tirs.push({ a: a.id, x, y, z: 0, vz: 0, vx: dx / tf, vy: (dy - a.g * tf * tf / 2) / tf, g: a.g, deg: a.deg * j.force * this.maitrise(j) ** 0.5, zone: a.zone || 0, perce: a.perce || 0, vus: new Set(), j, t: 0 }); }
    j.angle = Math.atan2(ty - y, tx - x); this.ev('tir', x, y, { a: a.id, no: j.no, ang: j.angle });
  }
  recharger(j, a) { j.repos = a.cad / (j.vitesse * this.maitrise(j) ** 0.5 * (j.boost > 0 ? 1.5 : 1) * (j.duo ? 1.2 : 1)); j.recul = Math.min(0.12, a.cad * 0.6); }
  /* Carte large : le viseur se promène à l'écran, le tir part vers le point du sol qu'il montre */
  tirerLoin(j) {
    const a = this.arme(j), x = j.x, y = this.sommet(j.tour) - 52 * this.taille, d = this.proche(j.vu.x, j.vu.y, 62, j), hy = d ? d.y + Math.min(d.h * 0.5, 150) : 14, V = surSol(j.vu.x, j.vu.y, hy / 50); let tx = 800 + V.X * 50, tz = -V.Z * 50; const ty = SOL_Y - hy;
    if (d) { const tf = Math.hypot(tx - x, tz) / a.v, u = d.stop || d.D.vole ? 0 : d.v * tf; tx = tx * 0.4 + d.cx * 0.6 - d.dx * u; tz = tz * 0.4 + d.cz * 0.6 - d.dz * u; } this.recharger(j, a); const nb = a.nb || 1;
    for (let i = 0; i < nb; i++) { const q = nb > 1 ? ((i / (nb - 1)) - 0.5) * 2 : 0, D = a.disp || 0, X = tx + (nb > 1 ? q * D : D ? alea(-1, 1) * D : 0), Z = tz + (D ? alea(-0.6, 0.6) * D : 0), dx = X - x, dy = ty - y, tf = Math.max(0.09, Math.hypot(dx, dy, Z) / a.v); this.tirs.push({ a: a.id, x, y, z: 0, vx: dx / tf, vz: Z / tf, vy: (dy - a.g * tf * tf / 2) / tf, g: a.g, deg: a.deg * j.force * this.maitrise(j) ** 0.5, zone: a.zone || 0, perce: a.perce || 0, ras: a.perce ? 0.32 * Math.min(1, 1500 / a.v) : 0, vus: new Set(), j, t: 0 }); }
    j.cible3 = [tx, ty, tz]; this.ev('tir', x, y, { a: a.id, no: j.no });
  }
  touche(p, d) { if (this.large) return p.y < SOL_Y - d.y + 14 && p.y > SOL_Y - d.y - d.h - 14 && this.ecart(d, p.x, p.z) < 8; return p.x >= d.bx - 6 && p.x <= d.bx + d.l + 6 && p.y <= SOL_Y - d.y + 6 && p.y >= d.by - 6; }
  voisine(p, q) { return this.large ? this.ecart(q, p.x, p.z) < p.zone : Math.abs(q.cx - p.x) < q.l / 2 + p.zone && Math.abs(SOL_Y - q.y - q.h / 2 - p.y) < q.h / 2 + p.zone; }
  souffle(x, y, r, deg, j, z = 0) { for (const d of this.dinos) { const cx = this.large ? d.cx : borne(x, d.bx, d.bx + d.l), cy = this.large ? SOL_Y - d.y - d.h / 2 : borne(y, d.by, SOL_Y - d.y), q = this.large ? Math.hypot(this.ecart(d, x, z), Math.max(0, d.y - SOL_Y + y)) : Math.hypot(x - cx, y - cy); if (q < r) this.blesser(d, deg * (1 - 0.45 * q / r), j, cx, cy); } }
  majTirs(dt) {
    for (const p of this.tirs) { const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / 22)), h = dt / n; p.t += dt;
      for (let i = 0; i < n && !p.fini; i++) { p.vy += p.g * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (p.ras > 0 && p.y > SOL_Y - 22) { p.y = SOL_Y - 22; p.vy = p.g = 0; p.ras -= h; if (p.ras <= 0) { p.fini = true; break; } } // une lance ou une balle rase le sol un instant, et peut encore traverser
        if (p.a !== 'rocher') for (const d of this.dinos) { if (d.mort || p.vus.has(d) || !this.touche(p, d)) continue; if (p.zone > 40) { this.exploser(p); break; } p.vus.add(d); this.blesser(d, p.deg, p.j, p.x, p.y); if (p.zone) for (const q of this.dinos) if (q !== d && !q.mort && this.voisine(p, q)) { this.blesser(q, p.deg * 0.5, p.j, p.x, p.y); break; } if (p.vus.size > p.perce) { p.fini = true; break; } }
        if (!p.fini && p.y > SOL_Y - 4) { if (p.zone > 40) this.exploser(p); else { p.fini = true; this.ev('sol', p.x, SOL_Y - 4, { a: p.a, z: p.z }); } }
        if (this.large ? p.z > Z_MUR + this.L + 300 : p.x > this.larg + 40 || p.x < -50 || p.y < -700) p.fini = true; } }
    this.tirs = this.tirs.filter(p => !p.fini);
    for (const c of this.crachats) { c.t += dt; c.vy += 700 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const j = c.j; if (c.t >= c.d) { c.fini = true; if (j.etat === 'tour' && Math.abs(c.x - j.x) < 60 && !(j.abri > this.partie.t)) { j.colle = 1.8; j.abri = this.partie.t + 6; this.ev('englue', j.x, this.yJ(j) - 50, { no: j.no }); } else this.ev('sol', c.x, c.y, { a: 'crachat', z: c.z }); if (c.deg) { this.pv -= c.deg; this.ev('mur', c.x, c.y, { z: c.z }); } } } this.crachats = this.crachats.filter(c => !c.fini);
  }
  exploser(p) { p.fini = true; this.souffle(p.x, p.y, p.zone, p.deg, p.j, p.z); this.ev('boum', p.x, p.y, { r: p.zone, z: p.z }); }
  frapper(d, y) { const x = d.nx, z = d.nz, b = d.s < 0 ? 1 : 0; const f = d.D.deg * this.rage * this.ech; d.mord = 0.3; if (d.surPieux) { this.bars[b] -= f * 1.1 * (d.D.casse || 1); this.ev('pieux', x, y, { z }); if (this.bars[b] <= 0) { this.bars[b] = 0; this.ev('perce', x, SOL_Y - 50, { z }); } } else { this.pv -= f; this.secoue = 0.15; this.ev('mur', x, y, { gros: d.D.deg > 25, z }); } }
  majDino(d, dt) {
    const D = d.D; d.t += dt; d.flash = Math.max(0, d.flash - dt); d.mord = Math.max(0, d.mord - dt); d.att -= dt; if (d.nait > 0) d.nait -= dt; d.stop = false;
    if (D.vole) { this.majPtero(d, dt); return; }
    if (d.recul > 0) { const r = Math.min(d.recul, 240 * dt); d.recul -= r; d.x += r; }
    if (D.rugit && (d.cri -= dt) < 0 && d.x < this.larg - 60) { d.cri = D.rugit; d.gueule = 1.1; for (const j of this.js) if (j.etat === 'tour') j.tremble = 0.8; this.ev('rugit', d.nx, SOL_Y - d.h, { roi: D.roi, z: d.nz }); } if (d.gueule > 0) { d.gueule -= dt; d.stop = true; return; }
    const xP = this.xM + this.dP, bar = this.bars[d.s < 0 ? 1 : 0]; let arret = this.xM + D_MUR + d.pause * 0.5; d.surPieux = false;
    if (bar > 0 && d.x > xP - 30) { if (!D.saute) { arret = Math.max(arret, xP + d.pause * 0.4); d.surPieux = true; } } if (D.saute && bar > 0) { const k = (xP + 55 - d.x) / 130; d.y = k > 0 && k < 1 ? Math.sin(k * Math.PI) * 105 : 0; } else d.y = 0;
    if (D.haut && !d.surPieux) arret += 40; if (d.arret && !d.surPieux) arret = Math.max(arret, d.arret);
    let v = d.v; if (d.surPieux && D.charge && d.x - arret < 330) { v *= 2.6; d.charge = true; } else if (D.charge && d.x - arret < 330) { v *= 2.6; d.charge = true; } else if (D.charge) d.charge = false;
    const lent = 1 - 0.06 * this.pieux * (d.x < xP + 200 ? 2 : 0); if (d.x > arret + 1) { d.x = Math.max(arret, d.x - v * lent * dt); return; }
    d.stop = true; if (d.charge) { d.charge = false; if (!d.choc) { d.choc = true; this.frapper(d, SOL_Y - 80); this.frapper(d, SOL_Y - 80); d.att = D.cad; this.ev('choc', d.nx, SOL_Y - 70, { z: d.nz }); return; } }
    if (d.att > 0) return; d.att = D.cad;
    if (d.type === 'cracheur' && !d.surPieux) { const l = this.js.filter(j => j.etat === 'tour'), j = l.length && choix(l); d.mord = 0.3; d.arret -= 35; if (j) { const y0 = SOL_Y - d.h * 0.9, dd = 0.95, X = j.x, Y = this.sommet(j.tour) - 45; this.crachats.push({ x: d.nx, y: y0, z: d.nz, vz: -d.nz / dd, vx: (X - d.nx) / dd, vy: (Y - y0 - 350 * dd * dd) / dd, t: 0, d: dd, j, deg: D.deg * this.rage * this.ech * 1.6 }); this.ev('crache', d.nx, y0, { z: d.nz }); } else this.frapper(d, SOL_Y - 80); return; }
    this.frapper(d, SOL_Y - Math.min(d.h * 0.6, 170)); if (D.haut && !d.surPieux && Math.random() < 0.4) { const j = this.js.find(j => j.etat === 'tour' && j.tour === (this.large ? this.tours.map((t, i) => [Math.abs(t.x - d.nx), i]).sort((a, b) => a[0] - b[0])[0][1] : d.s < 0 ? 0 : this.n - 1)); if (j) this.assommer(j, 2.5); }
  }
  majPtero(d, dt) {
    if (this.large) {
      const va = (x, y, z, v) => { const a = x - d.nx, b = y - d.y, c = z - d.nz, q = Math.hypot(a, b, c) || 1, g = Math.hypot(a, c) || 1, t = Math.min(1, dt * 5); d.nx += a / q * v * dt; d.y += b / q * v * dt; d.nz += c / q * v * dt; d.dx += (-a / g - d.dx) * t; d.dz += (-c / g - d.dz) * t; const n = Math.hypot(d.dx, d.dz) || 1; d.dx /= n; d.dz /= n; return q; }; d.recul = 0; d.x = this.xM + d.nz - Z_MUR;
      if (d.phase === 'vient') { let c = d.cible; if (!c || c.etat !== 'tour') { const l = this.js.filter(j => j.etat === 'tour'); c = d.cible = l.length ? choix(l) : null; if (!c) { if (va(this.C, 130, Z_MUR, d.v) < 30 && d.att <= 0) { d.att = d.D.cad; this.frapper(d, SOL_Y - 120); } return; } } const Y = this.hauteur(c.tour) + 30, loin = d.nz > 380; if (va(c.x, loin ? 200 : Y, loin ? 340 : 0, d.v * (loin ? 1 : 1.35)) < 34 && !loin) { this.assommer(c, 2.6); this.frapper(d, SOL_Y - d.y); d.phase = 'part'; d.cible = null; d.but = this.C + alea(-1, 1) * (this.partie.duel ? 300 : 700); } }
      else if (va(d.but, 250, Z_MUR + this.L * 0.6, d.v * 1.2) < 40) d.phase = 'vient'; return;
    }
    const va = (x, y, v) => { const dx = x - d.x, dy = y - d.y, q = Math.hypot(dx, dy) || 1; d.x += dx / q * v * dt; d.y += dy / q * v * dt; return q; }; d.recul = 0; d.sens = 1;
    if (d.phase === 'vient') { const c = d.cible; if (!c || c.etat !== 'tour') { const l = this.js.filter(j => j.etat === 'tour'); d.cible = l.length ? choix(l) : null; if (!d.cible) { if (d.x > this.xM + 20) va(this.xM + 10, 130, d.v); else if (d.att <= 0) { d.att = d.D.cad; this.frapper(d, SOL_Y - 120); } return; } } const Y = this.hauteur(d.cible.tour) + 30; if (d.x > this.xM + 300 * this.ech) va(this.xM, Math.max(d.y, Y + 40), d.v); else if (va(this.virt(d.cible.x, d) + 10, Y, d.v * 1.35) < 34) { this.assommer(d.cible, 2.6); this.frapper(d, SOL_Y - d.y); d.phase = 'part'; d.cible = null; } }
    else { d.sens = -1; if (va(this.xM + this.L * 0.62, 390, d.v * 1.2) < 40) d.phase = 'vient'; }
  }

  /* ---------- Les ordis ---------- */
  penser(j, dt) {
    const a = j.ia, c = { x: 0, y: 0 }; a.t -= dt; a.gigot -= dt; a.boue -= dt;
    if (a.tenir > 0) { a.tenir -= dt; c.tiers = true; } else if (a.gigot < 0 && j.recharge <= 0) { const ko = this.js.some(k => k.etat === 'ko' && k !== j); if (ko || this.dinos.length > 3) { a.gigot = alea(9, 17); a.tenir = 0.1; } } else if (a.boue < 0 && j.recharge <= 0 && this.partie.mode !== 'ensemble') { a.boue = alea(22, 45); a.tenir = 0.5; }
    if (j.etat === 'tour') {
      const aide = this.js.filter(k => k !== j && k.robot && k.etat !== 'tour' && k.etat !== 'ko').length; if (a.t <= 0 && !aide && this.n > 1 && (this.pv < this.pvMax * 0.45 || (Math.min(...this.bars) <= 0 && this.pv < this.pvMax * 0.85)) && Math.random() < 0.06 * dt * 60 * 0.05) { a.travail = alea(5, 9); a.ou = this.pv < this.pvMax * 0.45 ? 'mur' : 'pieux'; a.cote = this.deux && this.bars[1] < this.bars[0] ? -1 : 1; c.second = true; return c; }
      if (a.t <= 0 || !a.but || a.but.mort) { a.t = alea(0.35, 0.8) / a.adresse; let m = 1e9; a.but = null; const lim = this.portee(j) + 10; for (const d of this.dinos) if (d.rang < lim) { const s = d.x - this.xM + (d.D.vole ? -260 : 0) + ((j.i * 97 + d.v * 13) % 170) + (this.deux && (j.vu.x < this.C) !== (d.s < 0) ? 190 : 0); if (s < m) { m = s; a.but = d; } } const e = 58 * (1 - a.adresse) * 2.2; a.err = [alea(-e, e), alea(-e, e) * 0.6]; }
      const d = a.but; if (!d) { const X = this.vuDepart(j.i).x; c.x = borne((X - j.vu.x) / 100, -0.5, 0.5); return c; }
      const X = d.ax + a.err[0], Y = d.ay + a.err[1], dx = X - j.vu.x, dy = Y - j.vu.y, q = Math.hypot(dx, dy); if (q > 14) { const k = Math.min(1, q / 120) * a.adresse; c.x = dx / q * k; c.y = dy / q * k; } c.tir = q < 75; return c;
    }
    if (j.etat === 'dehors') { if (this.large) { c.y = 1; c.x = borne((this.C - j.x) / 300, -1, 1); } else c.x = j.x < this.xG + 40 ? 1 : -1; return c; }
    if (j.etat === 'sol') { a.travail -= dt; if (a.travail > 0) { const u = (a.ou === 'mur' ? 50 : 130) * this.q, X = a.cote < 0 ? this.xG + u : this.xM - u; if (Math.abs(X - j.x) > 14) c.x = Math.sign(X - j.x); else c.tir = true; if ((a.ou === 'mur' && this.pv > this.pvMax * 0.8) || (a.ou === 'pieux' && this.bars[this.coteDe(j)] >= this.barMax)) a.travail = 0; return c; }
      const libre = this.tours.map((t, i) => i).filter(i => !this.js.some(k => k !== j && k.tour === i && k.etat !== 'ko' && k.etat !== 'sol')), i = libre.includes(j.i) ? j.i : libre[0] ?? j.i, X = this.tours[i].x; if (Math.abs(X - j.x) > 12) c.x = Math.sign(X - j.x); else c.y = -1; }
    return c;
  }

  /* ---------- Améliorations entre deux vagues ---------- */
  prix(k) { return Math.max(1, Math.ceil(this.n * CHOIX[k].part)); }
  listeChoix() { return Object.keys(CHOIX).filter(k => !CHOIX[k].duel || this.partie.duel); }
  possible(k) { return k === 'agrandir' ? this.stade < 5 : k === 'pieux' ? this.pieux < 5 : k === 'reparer' ? this.pv < this.pvMax - 1 : true; }
  acheter(j, k) {
    if (j.points <= 0 || !this.possible(k)) return false; j.points--; const e = { no: j.no, k };
    if (k === 'force') j.force *= 1.18; if (k === 'vitesse') j.vitesse *= 1.15; if (k === 'reparer') this.pv = Math.min(this.pvMax, this.pv + this.pvMax * 0.55 / (0.6 + 0.4 * this.n)); if (k === 'oeuf') this.partie.camps[1 - this.no].oeufs++;
    if (CHOIX[k].part) { this.pot[k]++; if (this.pot[k] >= this.prix(k)) { this.pot[k] = 0; e.plein = true; if (k === 'agrandir') { this.stade++; const p = this.pvMax * 0.2; this.pvMax += p; this.pv += p; } else { this.pieux++; this.barMax = this.barrage(); this.bars.fill(this.barMax); } } }
    if (!CHOIX[k].moi) this.gagner(j, 6); this.ev('achat', j.x, 400, e); return true;
  }
  choisirRobot(j) { const o = { force: 1, vitesse: 1, agrandir: 1.5, pieux: 0.8, reparer: this.pv < this.pvMax * 0.6 ? 4 : this.pv < this.pvMax * 0.85 ? 1 : 0, oeuf: 0.7 }, l = this.listeChoix().filter(k => this.possible(k)); let r = Math.random() * l.reduce((s, k) => s + o[k], 0); return l.find(k => (r -= o[k]) < 0) || 'force'; }
}
/* pv, nb, deg, vit : solidité, nombre, dégâts et vitesse des bêtes en tranquille, normale et féroce */
const REGLAGE = { k: 1.65, m: 2.8, r: 0.75, pv: [0.85, 1.08, 1.14], nb: [1, 1.2, 1.32], deg: [0.85, 1.15, 1.3], vit: [1, 1.08, 1.14] };

class Partie {
  /* fiches : [{ no, robot, equipe }]. mode : ensemble, solo ou equipes (deux châteaux). */
  constructor(fiches, { mode = 'ensemble', vagues = 12, difficulte = 2, carte = 'plaine' } = {}) {
    this.carte = Object.hasOwn(CARTES, carte) ? carte : 'plaine';
    this.mode = mode; this.duel = mode === 'equipes'; this.difficulte = difficulte; this.liste = vagues === 8 ? COURTE.map(i => VAGUES[i]) : VAGUES; this.N = this.liste.length; this.evts = []; this.t = 0;
    this.camps = this.duel ? [0, 1].map(e => new Camp(this, e, fiches.filter(f => f.equipe === e))) : [new Camp(this, 0, fiches)]; this.vague = -1; this.phase = 'annonce'; this.tp = 0; this.suivante();
  }
  get js() { return this.camps.flatMap(c => c.js); }
  seuil(n) { return 100 * (this.N - 2.6) / 9 * (n === 0 ? 0.55 : n === 1 ? 0.8 : 1) * (n >= 9 ? 1.05 : 1); }
  suivante() { this.vague++; this.phase = 'annonce'; this.tp = 0; const v = this.liste[this.vague]; for (const c of this.camps) { c.preparer(v, this.vague, this.N); c.bars = c.bars.map(b => Math.max(b, c.barMax * 0.4)); c.clair = false; } this.evts.push({ nom: 'vague', titre: v.t }); }
  maj(dt, cmds) {
    this.t += dt; this.tp += dt; if (this.phase === 'fin') { return; }
    if (this.phase === 'choix') { this.majChoix(dt, cmds); return; }
    if (this.phase === 'annonce') { if (this.tp > 2.6) { this.phase = 'vague'; this.tp = 0; } for (const c of this.camps) { const h = c.file; c.file = []; c.maj(dt, cmds); c.file = h; } return; }
    for (const c of this.camps) c.maj(dt, cmds);
    if (this.camps.some(c => c.tombe)) { this.finir(false); return; }
    for (const c of this.camps) if (!c.clair && !c.file.length && !c.dinos.length) { c.clair = true; if (this.duel && this.camps.some(o => !o.clair)) this.evts.push({ nom: 'clair', camp: c.no }); }
    if (this.camps.every(c => c.clair)) { if (this.vague >= this.N - 1) { this.finir(true); return; } this.phase = 'choix'; this.tp = 0; this.evts.push({ nom: 'repousse' }); for (const c of this.camps) { c.tirs = []; c.crachats = []; for (const j of c.js) { j.choix = 0; j.pret = j.points <= 0; j.ia.choix = alea(1, 2.4); j.tient = 0; if (j.etat !== 'tour') { j.etat = 'tour'; j.tour = j.i; j.y = j.z = 0; j.x = c.tours[j.i].x; j.sens = 1; j.ko = 0; } } } }
  }
  majChoix(dt, cmds) {
    for (const c of this.camps) { const l = c.listeChoix(); for (const j of c.js) { j.anim += dt; if (j.robot) { if (j.points > 0 && (j.ia.choix -= dt) < 0) { const k = c.choisirRobot(j); j.choix = l.indexOf(k); c.acheter(j, k); j.ia.choix = alea(0.7, 1.4); } j.pret = j.points <= 0; continue; }
      const q = cmds[j.no] || {}; if (j.points <= 0) { j.pret = true; continue; } if (q.dy) j.choix = (j.choix + q.dy + l.length) % l.length; if (q.ok && this.tp > 0.8) { if (!c.acheter(j, l[j.choix])) this.evts.push({ nom: 'vide', x: 0, y: -99, no: j.no }); } } }
    const tous = this.js.every(j => j.pret); this.calme = tous ? (this.calme || 0) + dt : 0; if (this.calme > 1.3 || this.tp > 25) { this.calme = 0; this.suivante(); }
  }
  finir(tenu) { this.phase = 'fin'; this.tp = 0; this.tenu = tenu; for (const c of this.camps) c.etoiles = !tenu ? 0 : c.pv > c.pvMax * 0.66 ? 3 : c.pv > c.pvMax * 0.33 ? 2 : 1; if (this.duel) { const [a, b] = this.camps, ra = a.pv / a.pvMax, rb = b.pv / b.pvMax; this.gagnant = Math.abs(ra - rb) < 0.005 ? -1 : ra > rb ? 0 : 1; } this.evts.push({ nom: tenu || this.duel ? 'victoire' : 'defaite' }); }
  classement() { // du premier au dernier, avec les ex æquo
    const l = this.camps.flatMap(c => c.js.map(j => ({ j, c, s: Math.round(j.trophees) }))); if (this.duel) l.sort((a, b) => (b.c.no === this.gagnant) - (a.c.no === this.gagnant) || b.s - a.s); else l.sort((a, b) => b.s - a.s);
    return l.map(e => ({ ...e, rang: this.duel ? (this.gagnant < 0 || e.c.no === this.gagnant ? 1 : 2) : this.mode === 'ensemble' ? 1 : 1 + l.filter(o => o.s > e.s).length }));
  }
}
if (typeof module !== 'undefined') module.exports = { Partie, CARTES, projeter, surSol, ARMES, DINOS, CHOIX, REGLAGE, DPS };
