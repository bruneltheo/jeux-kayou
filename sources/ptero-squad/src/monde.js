/* Règles du jeu, sans aucun dessin : pilotes, tirs, bêtes, chefs, objets, époques. Se teste seul dans Node. */
const L = 1600, H = 900, HAUT = 120, BAS = 800, SOL = 850;
const alea = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.floor(Math.random() * l.length)], borne = (v, a, b) => Math.max(a, Math.min(b, v));
const approche = (v, c, k) => v + (c - v) * k;
const PISTES = [205, 775]; // vue du haut : hauteur à l'écran des deux pistes
const NIVEAU_MAX = 3;
/* plus : projectiles en plus ; double : une vague sur tant arrive accompagnée ; vise : à quel point les tirs anticipent le vol ; inv : répit après un coup ;
   seul : temps pour éclore sans aide ; couve : temps pour couver un ami ; foule : tout s'accélère un peu à chaque pilote de plus ; rythme : temps entre deux vagues ; pause : repos du chef entre deux attaques. */
const DEFIS = {
  tranquille: { nids: 5, vite: 0.82, dur: 0.78, cadence: 1.28, plus: 0, double: 0, vise: 0, inv: 1.7, seul: 13, couve: 1.25, foule: 0.02, rythme: 1.1, pause: 1.15 },
  normal: { nids: 3, vite: 1.26, dur: 1.2, cadence: 0.6, plus: 1, double: 3, vise: 0.5, inv: 1.2, seul: 17, couve: 1.9, foule: 0.14, rythme: 0.88, pause: 0.5 },
  costaud: { nids: 1, vite: 1.5, dur: 1.65, cadence: 0.38, plus: 2, double: 2, vise: 0.85, inv: 1.1, seul: 22, couve: 2.3, foule: 0.09, rythme: 0.78, pause: 0.38 },
};
/* Tir reçu d'un autre pilote. t : durée du ralenti ; k : vitesse gardée ; abri : temps ensuite où les tirs ne font plus rien. */
const LENT = { rival: { t: 1.6, k: 0.5, abri: 2.6 }, ami: { t: 0.7, k: 0.6, abri: 3.5 } };
const RAGE = { volcan: 5, fleches: 2, obus: 4, missiles: 2, grille: 1, pluie: 5 }; // danger ajouté quand le chef est blessé

/* Projectile de chaque époque, pour les ptéros qui n'ont pas le leur. */
const ARMES = ['caillou', 'carreau', 'plomb', 'cartouche', 'rai', 'plasma'];
/* Les huit ptéros. Chacun a son tir, sa vitesse, sa vie et son super.
   pas : temps entre deux tirs ; d : dégâts ; v : vitesse du projectile ; n, ang, k : nombre, écart et force par niveau d'arme ;
   perce : traverse ; guide : suit ; portee : durée de vie ; boum : rayon d'explosion ; boomerang : revient ; rebond : ricochets.
   vit : vitesse de vol ; vie : gigots ; poids : résiste aux poussées ; dist : distance où il est bon ; notes sur 6 pour l'écran de choix. */
const PTEROS = [
  { nom: 'Ptéranodon', mot: 'Bon partout', arme: 'Cailloux', pas: 0.2, d: 1.2, v: 1000, n: [1, 2, 3], ang: 0.075, k: [1, 0.75, 0.68], vit: 460, vie: 4, poids: 1, dist: 380, sup: 'salve', supNom: 'Feu d’artifice', notes: [3, 4, 4, 4] },
  { nom: 'Tapéjara', mot: 'Mitraille sans arrêt', arme: 'Mitraille', pas: 0.085, d: 0.5, v: 1250, n: [1, 1, 2], ang: 0.05, k: [1, 1.45, 1], flou: 0.06, taille: 0.75, vit: 490, vie: 3, poids: 0.8, dist: 330, sup: 'deluge', supNom: 'Déluge', notes: [1, 6, 5, 2] },
  { nom: 'Cornu', mot: 'Gros boulets qui explosent', arme: 'Boulets', p: 'boulet', pas: 0.82, d: 5.2, v: 780, n: [1, 1, 1], ang: 0.1, k: [1, 1.45, 1.95], boum: 105, taille: 1.35, r: 26, vit: 395, vie: 6, poids: 1.7, dist: 400, sup: 'meteore', supNom: 'Météore', notes: [6, 1, 2, 6] },
  { nom: 'Hérisson', mot: 'Terrible de tout près', arme: 'Gerbe de pics', p: 'pic', pas: 0.46, d: 0.75, v: 1050, n: [5, 7, 9], ang: 0.115, k: [1, 1.02, 1.05], portee: 0.4, vit: 445, vie: 5, poids: 1.2, dist: 200, sup: 'epines', supNom: 'Boule de pics', notes: [5, 3, 3, 5] },
  { nom: 'Feuillu', mot: 'Ses graines suivent leur cible', arme: 'Graines', p: 'graine', pas: 0.29, d: 1.25, v: 760, n: [1, 2, 3], ang: 0.3, k: [1, 0.72, 0.62], guide: 4.2, vit: 435, vie: 4, poids: 1, dist: 430, sup: 'essaim', supNom: 'Essaim', notes: [2, 4, 3, 4] },
  { nom: 'Croco', mot: 'Transperce tout, de très loin', arme: 'Javelot', p: 'javelot', pas: 0.64, d: 3.6, v: 1900, n: [1, 1, 1], ang: 0.05, k: [1, 1.45, 1.95], perce: 4, r: 16, vit: 420, vie: 4, poids: 1.1, dist: 560, sup: 'rayon', supNom: 'Grand rayon', notes: [5, 2, 3, 4] },
  { nom: 'Plumeau', mot: 'Boomerangs qui touchent deux fois', arme: 'Boomerangs', p: 'boomerang', pas: 0.4, d: 1.35, v: 900, n: [1, 2, 3], ang: 0.26, k: [1, 0.75, 0.66], perce: 99, boomerang: 0.42, r: 20, vit: 535, vie: 3, poids: 0.8, dist: 270, sup: 'tornade', supNom: 'Tornade', notes: [3, 3, 6, 2] },
  { nom: 'Pélican', mot: 'Ses bulles rebondissent partout', arme: 'Bulles', p: 'bulle', pas: 0.27, d: 1.4, v: 720, n: [1, 2, 3], ang: 0.2, k: [1, 0.74, 0.64], rebond: 3, r: 18, vit: 440, vie: 5, poids: 1.1, dist: 340, sup: 'souffle', supNom: 'Grand souffle', notes: [3, 4, 3, 5] },
];
/* Améliorations offertes par les portes du temps, entre deux époques */
const PORTES = { puissance: 'Plus fort', cadence: 'Plus vite', vie: '+1 gigot', bebe: 'Bébé ptéro', super: 'Super rapide', bulle: 'Bulle offerte' };

/* Bêtes et machines. va : façon de bouger ; tir : ce qu'elle lance et à quel rythme. */
const BETES = {
  libellule: { va: 'vol', pv: 1.6, r: 30, v: 270, amp: 60, w: 3.2, pts: 10 },
  crecelle: { va: 'fonce', pv: 3.4, r: 40, pts: 20 },
  meduse: { va: 'poste', pv: 9, r: 48, pts: 35, tir: { f: 'rond', p: 'spore', n: 7, v: 170, pas: 2.6 } },
  longcou: { va: 'sol', pv: 14, r: 46, haut: 250, pts: 40, tir: { f: 'arc', p: 'roche', pas: 1.9 } },
  corbeau: { va: 'vol', pv: 2, r: 30, v: 310, amp: 90, w: 2.6, pts: 12 },
  gargouille: { va: 'fonce', pv: 5, r: 42, pts: 25 },
  dragonnet: { va: 'poste', pv: 12, r: 52, pts: 40, tir: { f: 'vise', p: 'feu', n: 3, ang: 0.2, v: 330, pas: 2.3 } },
  catapulte: { va: 'sol', pv: 14, r: 56, haut: 60, pts: 40, tir: { f: 'arc', p: 'roche', pas: 2 } },
  pigeon: { va: 'vol', pv: 2.4, r: 30, v: 330, amp: 40, w: 5, pts: 14 },
  biplan: { va: 'vol', pv: 6, r: 48, v: 240, amp: 110, w: 1.6, pts: 25, tir: { f: 'droit', p: 'balle', v: 460, pas: 1.7 } },
  fusee: { va: 'fonce', pv: 5, r: 36, pts: 25 },
  ballon: { va: 'poste', pv: 13, r: 60, haut: 1, pts: 40, tir: { f: 'lache', p: 'bombe', pas: 1.5 } },
  canon: { va: 'sol', pv: 14, r: 52, haut: 50, pts: 40, tir: { f: 'eclate', p: 'obus', pas: 2.1 } },
  drone: { va: 'vol', pv: 2.8, r: 30, v: 340, amp: 70, w: 4, pts: 15, tir: { f: 'droit', p: 'balle', v: 480, pas: 2.4 } },
  avion: { va: 'fonce', pv: 7, r: 50, pts: 30, missile: 1 },
  helico: { va: 'poste', pv: 17, r: 62, pts: 50, tir: { f: 'rafale', p: 'balle', n: 5, v: 520, pas: 2.4 } },
  lanceur: { va: 'sol', pv: 16, r: 56, haut: 50, pts: 45, tir: { f: 'missile', pas: 2.7 } },
  bille: { va: 'vol', pv: 3.4, r: 30, v: 360, amp: 130, w: 2.4, pts: 16, tir: { f: 'vise', p: 'laser', n: 1, v: 560, pas: 2.3 } },
  moto: { va: 'fonce', pv: 7, r: 46, pts: 30 },
  robot: { va: 'poste', pv: 18, r: 56, pts: 55, tir: { f: 'rayon', pas: 3.4 } },
  tourelle: { va: 'sol', pv: 18, r: 50, haut: 60, pts: 45, tir: { f: 'vise', p: 'laser', n: 3, ang: 0.16, v: 520, pas: 1.9 } },
  soucoupe: { va: 'vol', pv: 5, r: 42, v: 320, amp: 150, w: 2, pts: 22, tir: { f: 'vise', p: 'plasmaE', n: 1, v: 480, pas: 1.8 } },
  chasseur: { va: 'fonce', pv: 8, r: 46, pts: 32, missile: 1 },
  satellite: { va: 'poste', pv: 20, r: 60, pts: 55, tir: { f: 'rayon', pas: 3 } },
  asteroide: { va: 'bloc', pv: 13, r: 66, v: 210, pts: 25, casse: 'fragment' },
  fragment: { va: 'bloc', pv: 2.5, r: 32, v: 300, pts: 8 },
  missile: { va: 'missile', pv: 1.4, r: 20, v: 370, pts: 10 },
};
/* Vagues : [formation, bête, nombre]. « passage » : des colonnes à traverser. « voleur » : un voleur doré qui file avec un trésor. */
const ERES = [
  { nom: 'Préhistoire', an: -40000, boss: 'quetzal', danger: 'volcan', vagues: [['file', 'libellule', 6], ['fonce', 'crecelle', 3], ['passage', '', 3], ['voleur', 'libellule', 1], ['sol', 'longcou', 1], ['danger', 'volcan', 7], ['pince', 'libellule', 4]] },
  { nom: 'Moyen Âge', an: 1250, boss: 'dragon', danger: 'fleches', vagues: [['v', 'corbeau', 6], ['sol', 'catapulte', 2], ['danger', 'fleches', 5], ['voleur', 'corbeau', 1], ['passage', '', 3], ['poste', 'dragonnet', 2], ['fonce', 'gargouille', 4]] },
  { nom: 'Âge de la vapeur', an: 1900, boss: 'dirigeable', danger: 'obus', vagues: [['vague', 'biplan', 3], ['fonce', 'fusee', 4], ['passage', '', 4], ['poste', 'ballon', 2], ['voleur', 'pigeon', 1], ['sol', 'canon', 2], ['v', 'pigeon', 7]] },
  { nom: 'Aujourd’hui', an: 2026, boss: 'bombardier', danger: 'missiles', vagues: [['v', 'drone', 6], ['danger', 'missiles', 4], ['fonce', 'avion', 3], ['voleur', 'drone', 1], ['passage', '', 4], ['poste', 'helico', 1], ['sol', 'lanceur', 2]] },
  { nom: 'Futur', an: 2187, boss: 'mecarex', danger: 'grille', vagues: [['vague', 'bille', 6], ['passage', '', 4], ['danger', 'grille', 3], ['voleur', 'bille', 1], ['fonce', 'moto', 5], ['poste', 'robot', 2], ['sol', 'tourelle', 2]] },
  { nom: 'Espace', an: 3000, boss: 'meteorite', danger: 'pluie', espace: true, vagues: [['vague', 'asteroide', 5], ['v', 'soucoupe', 5], ['danger', 'pluie', 10], ['voleur', 'soucoupe', 1], ['fonce', 'chasseur', 4], ['passage', '', 5], ['poste', 'satellite', 2]] },
];
const ROUTES = { normal: [0, 1, 2, 3, 4, 5], court: [0, 1, 3, 5] };

class Partie {
  /* joueurs : [{ no, equipe, robot }]. mode : solo, equipes ou ensemble. */
  /* esp : numéro du ptéro choisi */
  constructor(joueurs, { mode = 'ensemble', defi = 'normal', voyage = 'normal', vue = 'cote' } = {}) {
    this.haut = vue === 'haut'; // vue du haut : plus de pesanteur à l'écran, et les engins au sol roulent sur deux pistes
    this.mode = mode; this.route = ROUTES[voyage] || ROUTES.normal; this.etape = 0; this.murs = []; this.D0 = this.D = DEFIS[defi] || DEFIS.normal; this.voyage = voyage; this.rivaux = mode !== 'ensemble';
    this.nids = this.nidsMax = this.D.nids + (joueurs.length === 1 ? 2 : this.rivaux ? 1 : joueurs.length > 2 && this.D.nids === 3 ? -1 : 0); // seul, personne ne vient couver l'œuf
    this.evts = []; this.t = 0; this.finie = false; this.gagne = false; this.ere = 0;
    this.js = joueurs.map((j, i) => ({
      no: j.no, equipe: j.equipe, robot: !!j.robot, esp: PTEROS[j.esp] ? j.esp : i % 8, vise: 0, sup: 0, force: 1, cad: 1, charge: 1, bebes: 0, bebeT: 0, offre: false, rage: 0, tornade: 0, max: PTEROS[PTEROS[j.esp] ? j.esp : i % 8].vie, x: 330 - (i % 2) * 130, y: 0, vx: 0, vy: 0, dir: 0, coeurs: PTEROS[PTEROS[j.esp] ? j.esp : i % 8].vie, arme: 1, tir: 0, inv: 0, sonne: 0, aile: 0, repos: 0, ax: 1, ay: 0,
      tient: null, tenu: null, prise: 0, boulet: 0, oeuf: false, couve: 0, seul: 0, enclume: 0, aimant: 0, bulle: false, elan: 0, lent: 0, lentK: 1, abri: 0, glisse: 0, pousse: 0, par: null, heurt: 0, duo: 0, score: 0, tirT: 9, flash: 0,
      stats: { tues: 0, sauves: 0, coups: 0, ambres: 0, renvois: 0, oeufs: 0, dons: 0, supers: 0 }, ia: { t: Math.random() * 0.2, x: 0, y: 0, humeur: Math.random(), serre: 0 },
    }));
    const n = this.js.length, pas = Math.min(120, 600 / Math.max(1, n)); this.js.forEach((j, i) => { j.y = 460 + (i - (n - 1) / 2) * pas; });
    this.commencerEre(0); this.phase = 'decollage'; this.phaseT = 0;
  }
  get n() { return this.js.length; }
  get E() { return ERES[this.ere]; }
  dire(nom, x, y, o) { this.evts.push({ nom, x, y, ...o }); }
  allies(a, b) { return a !== b && this.mode !== 'solo' && a.equipe === b.equipe; }
  libre(j) { return !j.oeuf && j.sonne <= 0; }
  force() { return this.D.dur * (0.56 + 0.44 * this.n) * (1 + 0.07 * this.etape); } // points de vie des bêtes selon le nombre de pilotes

  commencerEre(i) {
    const D = this.D0, g = this.rivaux ? 1 : Math.max(0.66, 1.12 - D.foule * (this.n - 1)); this.D = { ...D, vite: D.vite * (0.93 + 0.035 * i), cadence: D.cadence * (1.08 - 0.03 * i) * g, rythme: D.rythme * (0.5 + 0.5 * g), pause: D.pause * g }; // chaque époque est un peu plus rude
    this.ere = i; this.betes = []; this.murs = []; this.portes = null; this.tirs = []; this.balles = []; this.rayons = []; this.objets = this.objets || []; this.boss = null; this.file = []; this.numero = 0; this.prochaine = 1; this.phase = 'vagues'; this.phaseT = 0; this.offrande = 0;
    this.vagues = ERES[i].vagues; this.dire('ere', 800, 400, { ere: i });
  }
  changer(p) { this.phase = p; this.phaseT = 0; }

  maj(dt, cmds) {
    if (this.finie) return; this.t += dt; this.phaseT += dt; const p = this.phaseT;
    this.piloter(dt, cmds);
    for (const f of this.file) f.t -= dt; const prets = this.file.filter(f => f.t <= 0); this.file = this.file.filter(f => f.t > 0); for (const f of prets) f.f();
    if (this.phase === 'decollage') { if (p > 2.7) this.changer('vagues'); }
    else if (this.phase === 'vagues') this.vaguesMaj(dt);
    else if (this.phase === 'alerte') { if (p > 1.7) { this.changer('boss'); this.boss = creerBoss(this, this.E.boss); } }
    else if (this.phase === 'boss') { bossMaj(this, this.boss, dt); }
    else if (this.phase === 'victoire') { const b = this.boss; if (b) { b.mort += dt; if (!this.haut) b.y += dt * 90 * b.mort; if (Math.random() < dt * 14) this.dire('boum', b.x + alea(-150, 150), b.y + alea(-110, 110), { r: alea(40, 90) }); } if (p > 2.1) { if (this.suivante === null) return this.terminer(true); this.boss = null; this.changer('tunnel'); this.pluieAmbre = 0; this.preparerPortes(); this.dire('tunnel', 800, 450); } }
    else if (this.phase === 'tunnel') {
      this.pluieAmbre -= dt; if (this.pluieAmbre < 0 && p > 0.3 && p < 1.5) { this.pluieAmbre = 0.13; const q = p * 2.1; for (const s of [-1, 1]) this.objets.push({ type: 'ambre', x: L + 40, y: 460 + Math.sin(q) * 250 * s, vx: -620, vy: 0, t: 0, pts: 10 }); }
      this.portesMaj(dt);
      if (p > 5) { for (const j of this.js) { if (j.oeuf) this.eclore(j); if (!this.D.plus) j.coeurs = Math.min(j.max, j.coeurs + 1); if (j.offre) j.bulle = true; } this.etape++; this.commencerEre(this.route[this.etape]); }
    }
    this.mursMaj(dt); this.betesMaj(dt); this.tirsMaj(dt); this.rayonsMaj(dt); this.objetsMaj(dt); this.finDesOeufs(dt);
  }
  get suivante() { return this.etape + 1 < this.route.length ? this.route[this.etape + 1] : null; }

  /* ---------- Portes du temps : chacun prend l'amélioration de la porte la plus proche quand elle le croise ---------- */
  preparerPortes() { const l = Object.keys(PORTES).sort(() => Math.random() - 0.5).slice(0, 3); this.portes = { x: L + 500, l: l.map((type, i) => ({ type, y: 262 + i * 220 })), pris: new Set() }; }
  portesMaj(dt) {
    const P = this.portes; if (!P) return; P.x -= 500 * dt;
    for (const j of this.js) if (!P.pris.has(j) && P.x < j.x) { P.pris.add(j); const q = P.l.reduce((a, b) => Math.abs(b.y - j.y) < Math.abs(a.y - j.y) ? b : a); q.flash = 0.4; this.ameliorer(j, q.type); }
    for (const q of P.l) q.flash = Math.max(0, (q.flash || 0) - dt);
  }
  ameliorer(j, type) {
    if (type === 'puissance') j.force *= 1.3; if (type === 'cadence') j.cad *= 0.8; if (type === 'vie') { j.max++; if (!j.oeuf) j.coeurs = Math.min(j.max, j.coeurs + 2); } if (type === 'bebe') j.bebes = Math.min(3, j.bebes + 1); if (type === 'super') { j.charge *= 1.5; j.sup = 1; } if (type === 'bulle') { j.offre = true; j.bulle = !j.oeuf; }
    this.dire('porte', j.x, j.y, { no: j.no, type });
  }

  /* ---------- Colonnes : un trou à trouver. Les tirs s'arrêtent dessus, on s'y cogne une fois. ---------- */
  passage(n) {
    let c = alea(330, 580); const trou = 135 + 6 * this.n + (this.D.plus ? 0 : 25);
    for (let i = 0; i < n; i++) { const y = c = borne(c + choix([-1, 1]) * alea(90, 210), 300, 620); this.plus(i * 1.45, () => { const v = -350 * Math.min(1.2, this.D.vite), g = { c: y, trou }; this.murs.push({ x: L + 90, y: (70 + y - trou) / 2, l: 55, h: (y - trou - 70) / 2, vx: v, g, haut: true }, { x: L + 90, y: (y + trou + 890) / 2, l: 55, h: (890 - y - trou) / 2, vx: v, g }); for (let k = -1; k < 2; k++) this.objets.push({ type: 'ambre', x: L + 90 + k * 62, y, vx: v, vy: 0, t: 0, pts: 15, fixe: v }); }); }
  }
  mursMaj(dt) {
    for (const w of this.murs) { w.x += (w.vx || 0) * dt; for (const j of this.js) if (!j.oeuf && Math.abs(j.x - w.x) < w.l + 26 && Math.abs(j.y - w.y) < w.h + 18) { if (w.g) j.y += Math.sign(w.g.c - j.y) * 260 * dt; if (this.touchable(j)) { this.aie(j, w); this.dire('cogne', j.x, j.y); } } }
    this.murs = this.murs.filter(w => !w.vx || w.x > -120);
  }
  dansMur(x, y, r = 0) { return this.murs.find(w => Math.abs(x - w.x) < w.l + r && Math.abs(y - w.y) < w.h + r); }

  terminer(gagne) { this.finie = true; this.gagne = gagne; this.dire(gagne ? 'triomphe' : 'perdu', 800, 450); }

  /* ---------- Vagues ---------- */
  vaguesMaj(dt) {
    this.prochaine -= dt; const reste = this.betes.filter(b => b.va !== 'missile').length;
    if (this.numero < this.vagues.length) { if (this.prochaine <= 0 || (reste === 0 && !this.file.length && this.prochaine < 2)) { this.lancerVague(this.vagues[this.numero++]); if (this.D.double && this.numero > 2 && this.numero % this.D.double === 0) this.renfort(); this.prochaine = (this.vagues[this.numero - 1][0] === 'passage' ? 5.4 : 3.7) * this.D.rythme; } }
    else if (!this.file.length && (reste === 0 || this.prochaine < -3.5) && this.prochaine < 1.6 && !this.murs.length) { for (const b of this.betes) b.fuit = true; this.changer('alerte'); if (!this.D.plus || this.n > 4) this.offrir('coeur', L + 30, 300); this.offrir('plume', L + 30, 600); if (this.n > 3) this.offrir('totem', L + 100, 450); this.dire('alerte', 800, 400, { boss: this.E.boss }); }
  }
  /* Une deuxième formation arrive avec la vague */
  renfort() { const l = this.E.vagues.filter(v => ['file', 'vague', 'v', 'fonce'].includes(v[0])), v = choix(l); this.plus(1.4, () => this.lancerVague([v[0], v[1], Math.max(2, Math.round(v[2] * 0.6))])); }
  plus(t, f) { this.file.push({ t, f }); }
  lancerVague([forme, type, n0]) {
    if (forme === 'passage') return this.passage(n0); if (forme === 'voleur') { this.naitre(type, L + 90, 450, { va: 'voleur', dore: true, pv: 13 * this.force(), r: BETES[type].r * 1.6, tir: 1e9 }); this.dire('voleur', 1300, 450); return; }
    const n = forme === 'danger' ? Math.round(n0 * (1 + 0.05 * this.n) * (1 + 0.18 * this.D.plus)) : forme === 'poste' || forme === 'sol' ? n0 + (this.n > 4 && n0 > 1 ? 1 : 0) + (this.D.plus && this.n > 2 ? 1 : 0) : Math.round(n0 * (0.92 + 0.08 * this.n)), y = alea(230, 690), don = Math.floor(Math.random() * n), porte = i => i === don && ++this.offrande % 2 === 1;
    const B = (t, Y, i, o) => this.plus(t, () => this.naitre(type, L + 90, Y, { objet: porte(i) ? this.tirerObjet() : null, ...o }));
    if (forme === 'file') for (let i = 0; i < n; i++) B(i * 0.36, y, i, { ph: 0 });
    if (forme === 'vague') for (let i = 0; i < n; i++) B(i * 0.5, alea(190, 730), i);
    if (forme === 'v') for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; B(Math.abs(k) * 0.3, 450 + k * Math.min(82, 540 / n), i, { ph: 0 }); }
    if (forme === 'pince') for (let i = 0; i < n * 2; i++) B(Math.floor(i / 2) * 0.42, i % 2 ? 230 : 680, i, { ph: i % 2 ? 0 : Math.PI });
    if (forme === 'fonce') for (let i = 0; i < n; i++) B(i * 0.65, alea(180, 740), i);
    if (forme === 'poste') for (let i = 0; i < n; i++) B(i * 0.7, n === 1 ? 420 : 240 + i * 420 / (n - 1), i, { stop: 1330 - (i % 2) * 170 });
    if (forme === 'sol') for (let i = 0; i < n; i++) B(i * 2.1, SOL, i);
    if (forme === 'danger') this.danger(type, n);
  }
  tirerObjet() { const l = ['plume', 'plume', 'coeur', 'totem', 'tonnerre', 'corne']; if (this.rivaux) l.push('corne', 'enclume', 'aimant', 'enclume', 'aimant'); return choix(l); }
  danger(type, n) {
    const v = this.D.vite, bas = i => this.haut && i % 2 === 1; // vue du haut : le danger arrive des deux bords
    if (type === 'volcan' || type === 'pluie') for (let i = 0; i < n; i++) this.plus(i * 0.42, () => this.tirer(alea(250, 1560), bas(i) ? SOL + 30 : -40, type === 'pluie' ? alea(-260, -120) : alea(-120, 60), alea(330, 470) * (bas(i) ? -v : v), 'braise', { r: 24, attente: 1 }));
    if (type === 'fleches') for (let i = 0; i < n; i++) this.plus(i * 1, () => { const x = alea(200, 1100); for (let k = 0; k < 6; k++) this.tirer(x + k * 46, bas(i) ? -40 : SOL + 30, alea(-10, 10) - 60, (bas(i) ? 600 : this.haut ? -600 : -760) * v, 'fleche', { r: 13, g: 420, attente: 0.9 }); });
    if (type === 'obus') for (let i = 0; i < n; i++) this.plus(i * 0.6, () => this.tirer(alea(300, 1450), bas(i) ? -40 : SOL + 30, 0, alea(560, 780) * (bas(i) ? 0.7 : this.haut ? -0.7 : -1) * v, 'obus', { r: 20, g: 300, attente: 0.9, eclate: alea(0.8, 1.3) }));
    if (type === 'missiles') for (let i = 0; i < n; i++) this.plus(i * 1, () => this.naitre('missile', L + 40, alea(180, 720), {}));
    if (type === 'grille') for (let i = 0; i < n; i++) this.plus(i * 1.9, () => { if (i % 2) { const x = alea(150, 500); for (let k = 0; k < 3; k++) this.rayon(x + k * 420, -20, Math.PI / 2, 30, 1.25, 0.6); } else { const y = alea(170, 330); for (let k = 0; k < 3; k++) this.rayon(L + 20, y + k * 210, Math.PI, 30, 1.25, 0.6); } });
  }
  naitre(type, x, y, o) {
    const B = BETES[type], b = { type, va: B.va, x, y, y0: y, vx: 0, vy: 0, r: B.r, t: 0, ph: alea(0, 6), pv: B.pv * (B.pv < 3 ? Math.sqrt(this.force()) : this.force()), tir: B.tir ? B.tir.pas * alea(0.4, 0.8) : 0, flash: 0, rot: alea(0, 6), w: alea(-1, 1), etat: 0, angle: Math.PI, ...o };
    if (b.va === 'sol') { b.y = this.haut ? ((this.piste = !this.piste) ? PISTES[0] : PISTES[1]) : SOL - (B.haut || 40); b.y0 = b.y; } b.pvMax = b.pv; this.betes.push(b); return b;
  }
  cible(x, y) { const l = this.js.filter(j => !j.oeuf); if (!l.length) return { x: 200, y: 450 }; const a = l.filter(j => j.aimant > 0); if (a.length) return choix(a); return Math.random() < 0.5 ? choix(l) : l.reduce((p, j) => Math.hypot(j.x - x, j.y - y) < Math.hypot(p.x - x, p.y - y) ? j : p); }
  tirer(x, y, vx, vy, p, o) { const b = { x, y, vx, vy, p, r: 13, t: 0, attente: 0, ...o }; if (this.haut && b.g) { b.g = 0; if (Math.hypot(vx, vy) < 200) b.vy += 260 * this.D.vite; } this.balles.push(b); return b; }
  vers(x, y, c, v) { const a = Math.atan2(c.y - y, c.x - x); return [Math.cos(a) * v, Math.sin(a) * v, a]; }
  /* Point visé : là où le pilote sera, plus ou moins bien deviné selon la difficulté */
  mene(x, y, c, v) { const t = Math.min(1.1, Math.hypot(c.x - x, c.y - y) / v) * this.D.vise; return { x: borne(c.x + (c.vx || 0) * t, 60, 1540), y: borne(c.y + (c.vy || 0) * t, HAUT + 20, BAS) }; }
  eventail(x, y, c, n, ang, v, p, o) { n += this.D.plus > 1 || (this.D.plus && n > 2 && Math.random() < 0.5) ? 2 : 0; ang = ang || 0.2; c = this.mene(x, y, c, v); const a = Math.atan2(c.y - y, c.x - x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * ang; this.tirer(x, y, Math.cos(b) * v, Math.sin(b) * v, p, o); } }
  rond(x, y, n, v, p, ph = 0, o) { n += this.D.plus * 2; for (let i = 0; i < n; i++) { const a = ph + i * Math.PI * 2 / n; this.tirer(x, y, Math.cos(a) * v, Math.sin(a) * v, p, o); } }
  rayon(x, y, a, large, charge, duree, o) { const r = { x, y, a, large, charge, duree, t: 0, ...o }; this.rayons.push(r); this.dire('charge', x, y); return r; }

  faireTirer(b) {
    const T = BETES[b.type].tir, v = (T.v || 300) * this.D.vite, x = b.x - b.r * 0.6, y = b.y; b.gueule = 0.35;
    if (T.f === 'rond') this.rond(b.x, y, T.n, v, T.p, Math.random() * 6);
    if (T.f === 'vise') this.eventail(x, y, this.cible(x, y), T.n, T.ang || 0, v, T.p);
    if (T.f === 'droit') this.tirer(x, y, -v - 120, 0, T.p);
    if (T.f === 'lache') this.tirer(b.x, y + 60, -60, 40, T.p, { g: 330, r: 18 });
    if (T.f === 'rafale') { const c = this.mene(x, y, this.cible(x, y), v), q = this.vers(x, y, c, v); for (let i = 0; i < T.n + this.D.plus * 2; i++) this.plus2(i * 0.09, () => b.pv > 0 && this.tirer(b.x - b.r * 0.6, b.y + 14, q[0], q[1], T.p)); }
    if (T.f === 'arc') { const c = this.cible(b.x, y), d = c.x - b.x, tv = 1.5; if (this.haut) { const q = this.vers(b.x, y, this.mene(b.x, y, c, 430), 430 * this.D.vite); this.tirer(b.x - 20, y, q[0], q[1], T.p, { r: 20 }); } else this.tirer(b.x - 20, y - 30, d / tv, (c.y - y + 30) / tv - 0.5 * 420 * tv, T.p, { g: 420, r: 20 }); }
    if (T.f === 'eclate') { const c = this.cible(b.x, y), q = this.vers(b.x, y - 40, c, 520); this.tirer(b.x - 24, y - 44, q[0], this.haut ? q[1] : Math.min(-200, q[1]), T.p, { r: 18, eclate: borne(Math.hypot(c.x - b.x, c.y - y) / 520 * 0.85, 0.5, 1.6) }); }
    if (T.f === 'missile') { const m = this.naitre('missile', b.x - 10, y - 60, { angle: (this.haut && y < 450 ? 1 : -1) * Math.PI * 0.6 }); m.t = 0; }
    if (T.f === 'rayon') { const c = this.cible(x, y), q = this.vers(x, y, c, 1); this.rayon(x, y, q[2], 22, 1.1, 0.5, { de: b }); }
    this.dire(T.f === 'vise' && T.p === 'feu' ? 'feu' : 'tirBete', b.x, b.y);
  }
  plus2(t, f) { (this.apres = this.apres || []).push({ t, f }); }

  /* ---------- Bêtes ---------- */
  betesMaj(dt) {
    if (this.apres) { for (const a of this.apres) a.t -= dt; const p = this.apres.filter(a => a.t <= 0); this.apres = this.apres.filter(a => a.t > 0); for (const a of p) a.f(); }
    for (const b of this.betes) {
      const B = BETES[b.type]; b.t += dt; b.flash = Math.max(0, b.flash - dt); b.gueule = Math.max(0, (b.gueule || 0) - dt); b.rot += b.w * dt;
      if (b.fuit) { b.x -= 420 * dt; b.y -= 160 * dt; continue; }
      if (b.va === 'vol') { b.x -= B.v * dt; b.y = borne(b.y0 + Math.sin(b.t * B.w + b.ph) * B.amp, HAUT + 30, BAS); }
      if (b.va === 'voleur') { if (b.t < 6.5) { b.x = approche(b.x, 1240 + Math.sin(b.t * 2.1) * 200, 1 - Math.exp(-2.5 * dt)); b.y = 450 + Math.sin(b.t * 2.9 + b.ph) * 260; } else { b.x += 620 * dt; if (b.x > L + 120) b.fini = true; } }
      if (b.va === 'bloc') { b.x -= (B.v + (b.vx || 0)) * dt; b.y += (b.vy || Math.sin(b.ph) * 40) * dt; }
      if (b.va === 'fonce') {
        if (b.etat === 0) { b.x = approche(b.x, 1470, 1 - Math.exp(-4 * dt)); const c = b.c || (b.c = this.cible(b.x, b.y)); b.y = approche(b.y, borne(c.y, HAUT + 40, BAS - 10), 1 - Math.exp(-3 * dt)); if (b.t > 1.05) { b.etat = 1; b.t = 0; this.dire('vise', b.x, b.y); } }
        else if (b.etat === 1) { b.x += 60 * dt; if (b.t > 0.55) { b.etat = 2; b.t = 0; this.dire('charge2', b.x, b.y); if (B.missile) { const m = this.naitre('missile', b.x - 40, b.y + 20, {}); m.angle = Math.PI; } } }
        else { b.vx = Math.min(1150, b.vx + 2600 * dt); b.x -= b.vx * this.D.vite * dt; }
      }
      if (b.va === 'poste') { const s = b.stop || 1300; if (b.t < 11) b.x = approche(b.x, s, 1 - Math.exp(-2.2 * dt)); else b.x -= 230 * dt; b.y = borne(b.y0 + Math.sin(b.t * 1.3 + b.ph) * 70, HAUT + 50, BAS - 30); }
      if (b.va === 'sol') b.x -= 165 * dt;
      if (b.va === 'missile') { const c = b.c && !b.c.oeuf && b.t < 5 ? b.c : (b.c = this.cible(b.x, b.y)); if (b.t < 5) { let d = Math.atan2(c.y - b.y, c.x - b.x) - b.angle; d = Math.atan2(Math.sin(d), Math.cos(d)); b.angle += borne(d, -1.7 * dt, 1.7 * dt); } const v = B.v * this.D.vite * Math.min(1.25, 0.7 + b.t * 0.25); b.x += Math.cos(b.angle) * v * dt; b.y += Math.sin(b.angle) * v * dt; if (b.t > 7.5 || b.y > SOL) { b.pv = 0; b.fini = true; this.dire('boum', b.x, b.y, { r: 40 }); } }
      if (B.tir && b.x < 1560 && b.x > (b.va === 'poste' ? 250 : 420)) { b.tir -= dt; if (b.tir <= 0) { b.tir = B.tir.pas * this.D.cadence * alea(0.9, 1.15); this.faireTirer(b); } }
      for (const j of this.js) if (this.touchable(j) && Math.hypot(j.x - b.x, (j.y - b.y) * (b.va === 'sol' ? 0.8 : 1)) < b.r * 0.78 + 20) { if (j.boulet > 0 || j.aile > 0) { if (!b.choc || b.choc < this.t) { b.choc = this.t + 0.3; this.blesser(b, j.boulet > 0 ? 9 : 3, j); if (b.va === 'missile') b.pv = Math.min(b.pv, 0) || this.tuer(b, j); } } else { this.aie(j, b); this.blesser(b, 3, j); } }
    }
    this.betes = this.betes.filter(b => b.pv > 0 && !b.fini && b.x > -160 && b.y > -200 && b.y < H + 200 && b.x < L + 400);
  }
  blesser(b, d, j) { if (b.pv <= 0) return; b.pv -= d; if (!(b.eclairT > b.t)) { b.flash = 0.06; b.eclairT = b.t + 0.18; } if (b.pv <= 0) this.tuer(b, j); }
  tuer(b, j) {
    if (b.fini) return; b.fini = true; b.pv = 0; const B = BETES[b.type]; if (j) { j.score += B.pts; j.stats.tues++; this.charger(j, B.pts / 260); } if (b.dore) { for (let i = 0; i < 12; i++) this.objets.push({ type: 'ambre', x: b.x, y: b.y, vx: alea(-420, 60), vy: alea(-360, 360), t: 0, pts: 20 }); this.offrir('plume', b.x, b.y); for (const k of this.js) if (k === j || (j && this.allies(j, k))) this.charger(k, 0.5); this.dire('tresor', b.x, b.y, { no: j && j.no }); }
    this.dire('mortBete', b.x, b.y, { type: b.type, r: b.r }); if (b.objet) this.offrir(b.objet, b.x, b.y);
    const n = B.pts >= 35 ? 4 : B.pts >= 20 ? 2 : b.type === 'missile' || b.type === 'fragment' ? 0 : 1; for (let i = 0; i < n; i++) this.objets.push({ type: 'ambre', x: b.x, y: b.y, vx: alea(-60, 160), vy: alea(-160, 120), t: 0, pts: 10 });
    if (B.casse) for (let i = 0; i < 3; i++) this.naitre(B.casse, b.x, b.y, { vy: (i - 1) * 170, vx: alea(-120, 60) });
  }

  /* ---------- Projectiles ---------- */
  proie(s) { let m = null, dm = 560; for (const b of this.betes) { const d = Math.hypot(b.x - s.x, b.y - s.y); if (b.x > s.x - 40 && b.x < 1580 && d < dm) { dm = d; m = b; } } return m || (this.boss && this.phase === 'boss' ? this.boss : null); }
  /* Fin de course d'un boulet : il souffle autour de lui */
  exploser(s) { if (!s.boum) return; this.dire('boum', s.x, s.y, { r: s.boum * 0.62, petit: true }); for (const b of this.betes) if (!(s.vus && s.vus.has(b)) && Math.hypot(b.x - s.x, b.y - s.y) < s.boum + b.r) this.blesser(b, s.d * 0.5, this.js[s.j]); }
  volerTir(s, dt) {
    s.t += dt; const de = this.js[s.j];
    if (s.guide) { const m = this.proie(s); if (m) { const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx); let d = Math.atan2(m.y - s.y, m.x - s.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const q = a + borne(d, -s.guide * dt, s.guide * dt); s.vx = Math.cos(q) * v; s.vy = Math.sin(q) * v; } }
    if (s.boomerang && s.t > s.boomerang && de) { if (!s.revient) { s.revient = true; s.vus = null; } const q = this.vers(s.x, s.y, de, 1150), k = 1 - Math.exp(-7 * dt); s.vx = approche(s.vx, q[0], k); s.vy = approche(s.vy, q[1], k); if (s.t > s.boomerang + 0.2 && Math.hypot(de.x - s.x, de.y - s.y) < 46 || s.t > 2.6) s.fini = true; }
    s.x += s.vx * dt; s.y += s.vy * dt; if (s.portee && s.t > s.portee) s.fini = true;
    if (s.rebond > 0) { const X = (s.x > 1570 && s.vx > 0) || (s.x < 30 && s.vx < 0), Y = (s.y < HAUT && s.vy < 0) || (s.y > SOL - 20 && s.vy > 0); if (X) s.vx *= -1; if (Y) s.vy *= -1; if (X || Y) { s.rebond--; s.vus = null; this.dire('rebond', s.x, s.y); } }
    if (this.murs.length && !s.boomerang) { const w = this.dansMur(s.x, s.y, 6); if (w) { if (s.rebond > 0) { s.rebond--; const px = w.l + 6 - Math.abs(s.x - w.x), py = w.h + 6 - Math.abs(s.y - w.y); if (px < py) { s.x += Math.sign(s.x - w.x) * px; s.vx = Math.abs(s.vx) * Math.sign(s.x - w.x); } else { s.y += Math.sign(s.y - w.y) * py; s.vy = Math.abs(s.vy) * Math.sign(s.y - w.y); } this.dire('rebond', s.x, s.y); } else { s.fini = true; this.dire('impact', s.x, s.y, { p: s.p }); this.exploser(s); } } }
  }
  tirsMaj(dt) {
    for (const s of this.tirs) {
      this.volerTir(s, dt); const r = s.r || 12;
      for (const b of this.betes) { if (s.fini || b.x > 1590 || (s.vus && s.vus.has(b))) continue; if (Math.hypot(b.x - s.x, b.y - s.y) < b.r + r) { this.dire('impact', s.x, s.y, { p: s.p }); (s.vus = s.vus || new Set()).add(b); this.blesser(b, s.d, this.js[s.j]); if (s.rebond > 0) { s.rebond--; const v = Math.hypot(s.vx, s.vy), m = this.betes.filter(k => k !== b && k.pv > 0 && !s.vus.has(k) && k.x < 1580).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0], a = m ? Math.atan2(m.y - s.y, m.x - s.x) : alea(0, 6.28); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; } else if (s.perce-- > 0) { /* continue */ } else { s.fini = true; this.exploser(s); } } }
      if (!s.fini) this.tirSurPilote(s);
      const B = this.boss; if (!s.fini && B && this.phase === 'boss' && B.t > 1.2 && !(s.vus && s.vus.has(B))) for (const q of B.parties) if (Math.hypot(B.x + q.x - s.x, B.y + q.y - s.y) < q.r + r - 4) { if (s.boomerang) (s.vus = s.vus || new Set()).add(B); else s.fini = true; blesserBoss(this, B, s.d * (q.k || 1) * (s.boum || s.portee ? 1.12 : 1), this.js[s.j]); this.dire(q.k > 1 ? 'impactFort' : 'impact', s.x, s.y, { p: s.p }); if (s.boum) this.dire('boum', s.x, s.y, { r: s.boum * 0.6, petit: true }); break; }
    }
    this.tirs = this.tirs.filter(s => !s.fini && s.x < L + 40 && s.x > -40 && s.y > -40 && s.y < H + 20);
    for (const b of this.balles) {
      if (b.attente > 0) { b.attente -= dt; continue; } b.t += dt; if (b.g) b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.eclate && b.t > b.eclate) { b.fini = true; this.rond(b.x, b.y, 7, 230 * this.D.vite, 'eclat', Math.random(), { r: 10 }); this.dire('boum', b.x, b.y, { r: 46 }); continue; }
      for (const j of this.js) {
        if (b.fini || j.oeuf) continue; const d = Math.hypot(j.x - b.x, j.y - b.y);
        if (j.aile > 0 && d < 74 + b.r) { b.fini = true; j.stats.renvois++; j.score += 5; this.dire('renvoi', b.x, b.y, { no: j.no }); const m = this.plusProche(j), q = m ? this.vers(j.x, j.y, m, 1100) : [1100, 0]; this.tirs.push({ x: b.x, y: b.y, vx: q[0], vy: q[1], d: 4, p: 'renvoi', j: this.js.indexOf(j), t: 0, perce: 1 }); break; }
        if (this.touchable(j) && d < b.r + 17) { b.fini = true; if (j.boulet <= 0) this.aie(j, b); }
      }
      if (b.g > 0 && b.y > SOL && b.vy > 0 && !this.E.espace) { b.fini = true; this.dire('sol', b.x, SOL, { p: b.p }); if (b.p === 'bombe') this.rond(b.x, SOL - 20, 4, 200, 'eclat', -Math.PI * 0.9, { r: 9 }); }
    }
    this.balles = this.balles.filter(b => !b.fini && b.x > -80 && b.x < L + 120 && b.y > -260 && b.y < H + 120);
  }
  /* Un tir touche un autre pilote : jamais de gigot perdu, mais il est ralenti et repoussé. Un ami l'est peu de temps, et le tir continue sa route. */
  tirSurPilote(s) {
    const de = this.js[s.j]; if (!de || this.phase === 'tunnel') return;
    for (const j of this.js) {
      if (j === de || j.oeuf || j.tenu === de || de.tenu === j || j.boulet > 0) continue; const ami = this.allies(de, j), d = Math.hypot(j.x - s.x, j.y - s.y);
      if (!ami && j.aile > 0 && d < 80 && !s.retour) { const q = this.vers(s.x, s.y, de, 1100); s.vx = q[0]; s.vy = q[1]; s.j = this.js.indexOf(j); s.p = 'renvoi'; s.retour = true; s.guide = s.portee = s.boomerang = s.rebond = 0; s.vus = null; j.stats.renvois++; this.dire('renvoi', s.x, s.y, { no: j.no }); return; }
      if (d > 38 || (j.abri > 0 && j.lent <= 0)) continue;
      if (j.bulle) { if (!ami) s.fini = true; continue; }
      const l = ami ? LENT.ami : LENT.rival;
      if (j.lent <= 0) { j.lent = l.t; j.lentK = l.k; j.abri = l.t + l.abri; if (!ami) { j.par = de.no; j.pousse = 1.8; de.stats.coups++; this.semer(j, 1); } this.dire('ralenti', j.x, j.y, { no: j.no, de: de.no, ami }); }
      if (!ami) { s.fini = true; if ((j.choc || 0) < this.t) { const v = Math.hypot(s.vx, s.vy) || 1; j.choc = this.t + 0.08; j.vx += s.vx / v * 150; j.vy += s.vy / v * 150; this.dire('impact', s.x, s.y, { p: s.p }); } return; }
    }
  }
  plusProche(j) { if (this.boss && this.phase === 'boss') return this.boss; let m = null, d = 1e9; for (const b of this.betes) { const q = Math.hypot(b.x - j.x, b.y - j.y); if (q < d && b.x > j.x - 100) { d = q; m = b; } } return m; }
  rayonsMaj(dt) {
    for (const r of this.rayons) {
      r.t += dt; if (r.de) { if (r.de.pv <= 0 && !r.de.motif) { r.fini = true; continue; } r.x = r.de.x + (r.ox ?? -r.de.r * 0.6); r.y = r.de.y + (r.oy || 0); } if (r.tourne && r.t > r.charge) r.a += r.tourne * dt;
      const actif = r.t > r.charge && r.t < r.charge + r.duree; if (actif && !r.sonne) { r.sonne = true; this.dire('rayon', r.x, r.y); } if (r.t > r.charge + r.duree + 0.18) r.fini = true; if (!actif) continue;
      const c = Math.cos(r.a), s = Math.sin(r.a); for (const j of this.js) { if (!this.touchable(j) || j.boulet > 0) continue; const X = j.x - r.x, Y = j.y - r.y; if (X * c + Y * s > 0 && Math.abs(-X * s + Y * c) < r.large / 2 + 14) this.aie(j, r); }
    }
    this.rayons = this.rayons.filter(r => !r.fini);
  }

  /* ---------- Objets ---------- */
  offrir(type, x, y) { this.objets.push({ type, x, y: borne(y, HAUT + 40, BAS - 20), vx: -90, vy: 0, t: 0, ph: alea(0, 6) }); }
  objetsMaj(dt) {
    for (const o of this.objets) {
      o.t += dt; const amb = o.type === 'ambre'; if (amb && !o.fixe) { o.vx = approche(o.vx, this.phase === 'tunnel' ? -620 : -120, 1 - Math.exp(-1.5 * dt)); o.vy *= Math.exp(-2 * dt); }
      o.x += o.vx * dt; o.y += (o.vy || 0) * dt + (amb ? 0 : Math.sin(o.t * 2.4 + o.ph) * 34 * dt); o.y = borne(o.y, HAUT, BAS + 10); if (o.verrou) o.verrou -= dt;
      let m = null, dm = amb ? 135 : 80; for (const j of this.js) { if (!this.libre(j) || (o.verrou > 0 && o.de === j.no)) continue; const d = Math.hypot(j.x - o.x, j.y - o.y); if (d < dm) { dm = d; m = j; } }
      if (m && amb && dm > 40) { const q = this.vers(o.x, o.y, m, 520 * dt); o.x += q[0]; o.y += q[1]; } else if (m) { o.fini = true; this.prendre(m, o); }
    }
    this.objets = this.objets.filter(o => !o.fini && o.x > -60 && o.t < 30);
  }
  prendre(j, o) {
    if (o.type === 'ambre') { j.score += o.pts; j.stats.ambres++; this.charger(j, 0.012); this.dire('ambre', o.x, o.y, { no: j.no }); return; }
    if (o.type === 'coeur') { if (j.coeurs < j.max) j.coeurs++; else j.score += 50; }
    if (o.type === 'plume') { if (j.arme < NIVEAU_MAX) j.arme++; else { const a = this.js.filter(k => this.allies(j, k) && !k.oeuf && k.arme < NIVEAU_MAX)[0]; if (a) { a.arme++; this.dire('partage', a.x, a.y, { no: a.no }); } else j.score += 50; } }
    if (o.type === 'totem') for (const k of this.js) if ((k === j || this.allies(j, k)) && !k.oeuf) k.bulle = true;
    if (o.type === 'tonnerre') { this.balles = []; this.rayons = this.rayons.filter(r => r.t < r.charge); for (const b of this.betes) if (b.x < L) this.blesser(b, 14 * this.force(), j); if (this.boss && this.phase === 'boss') blesserBoss(this, this.boss, 14 * this.force(), j); }
    if (o.type === 'corne') { // grand souffle : renvoie les tirs, chasse les rivaux, propulse les amis
      let n = 0; for (const b of this.balles) { const d = Math.hypot(b.x - j.x, b.y - j.y); if (b.attente > 0 || d > 560) continue; b.fini = true; if (n++ < 14) this.tirs.push({ x: b.x, y: b.y, vx: (b.x - j.x) / (d || 1) * 1000, vy: (b.y - j.y) / (d || 1) * 1000, d: 4, p: 'renvoi', j: this.js.indexOf(j), t: 0, perce: 1, retour: true }); }
      for (const b of this.betes) if (b.x < L && Math.hypot(b.x - j.x, b.y - j.y) < 560) this.blesser(b, 5 * this.force(), j);
      for (const k of this.js) { const X = k.x - j.x, Y = k.y - j.y, d = Math.hypot(X, Y) || 1; if (k === j || k.oeuf || d > 640) continue; if (this.allies(j, k)) { k.elan = 2; k.lent = 0; } else if (k.bulle) { k.bulle = false; this.dire('bulle', k.x, k.y); } else { this.bousculer(j, k, X / d, Y / d, 1350, 0.75, 3); this.dire('bonk', k.x, k.y, { no: k.no, de: j.no }); } }
    }
    if (o.type === 'enclume' || o.type === 'aimant') { let l = this.js.filter(k => k !== j && !k.oeuf && !this.allies(j, k)); if (o.type === 'aimant') l = l.sort((a, b) => b.score - a.score).slice(0, 1); for (const k of l) { if (k.bulle) { k.bulle = false; this.dire('bulle', k.x, k.y); } else { k[o.type] = o.type === 'aimant' ? 7 : 5; this.dire('malus', k.x, k.y, { no: k.no, type: o.type }); } } if (l.length) j.stats.coups++; }
    this.dire('objet', j.x, j.y, { no: j.no, type: o.type });
  }
  semer(j, n) { n = Math.min(n, Math.floor(j.score / 10)); j.score -= n * 10; for (let i = 0; i < n; i++) this.objets.push({ type: 'ambre', x: j.x, y: j.y, vx: alea(-260, 320), vy: alea(-380, 380), t: 0, pts: 10, verrou: 0.8, de: j.no }); return n; }

  /* Pousser un rival : il part dans la direction donnée, et ce qu'il percute ensuite compte pour celui qui l'a poussé */
  bousculer(j, k, ux, uy, v, sonne, n) { if (k.tenu) this.lacher(k.tenu); this.lacher(k); k.sonne = Math.max(k.sonne, sonne); k.vx = ux * v / PTEROS[k.esp].poids ** 0.5; k.vy = uy * v / PTEROS[k.esp].poids ** 0.5; k.par = j.no; k.pousse = 1.8; k.mur = false; k.aile = 0; j.stats.coups++; this.semer(k, n); }

  /* ---------- Pilotes ---------- */
  touchable(j) { return !j.oeuf && j.inv <= 0 && this.phase !== 'victoire' && this.phase !== 'tunnel' && this.phase !== 'decollage'; }
  aie(j) {
    if (j.inv > 0 || j.oeuf) return; j.inv = this.D.inv; if (j.bulle) { j.bulle = false; this.dire('bulle', j.x, j.y, { no: j.no }); return; }
    j.coeurs--; j.flash = 0.2; if (j.arme > 1) j.arme--; this.dire('aie', j.x, j.y, { no: j.no }); const de = j.pousse > 0 && this.js.find(k => k.no === j.par); if (de) { de.score += 30; j.pousse = 0; this.dire('envoye', j.x, j.y, { no: j.no, de: de.no }); } if (this.rivaux) this.semer(j, de ? 5 : 2); if (j.coeurs <= 0) this.tomber(j);
  }
  tomber(j) { this.lacher(j); if (j.tenu) this.lacher(j.tenu); j.coeurs = 0; j.oeuf = true; j.couve = 0; j.seul = 0; j.stats.oeufs++; j.vx = -60; j.vy = -240; j.sonne = j.aile = j.boulet = j.enclume = j.aimant = j.lent = j.glisse = j.pousse = 0; j.bulle = false; this.dire('oeuf', j.x, j.y, { no: j.no }); }
  eclore(j, par) { j.oeuf = false; j.coeurs = par ? 2 : 2; j.inv = 2.4; j.arme = Math.max(1, j.arme); j.vx = j.vy = 0; this.dire('eclos', j.x, j.y, { no: j.no, par: par && par.no }); if (par) { par.stats.sauves++; par.score += 60; } }
  lacher(j) { if (j.tient) { j.tient.tenu = null; j.tient = null; } }
  finDesOeufs() {
    if (this.finie || !this.js.length || !this.js.every(j => j.oeuf) || this.phase === 'victoire') return; if (this.nidT === undefined) { this.nidT = this.t + 1.6; return; } if (this.t < this.nidT) return; this.nidT = undefined;
    if (this.nids <= 0) return this.terminer(false); this.nids--; this.balles = []; this.rayons = []; for (const b of this.betes) if (b.va === 'missile' || b.va === 'fonce') b.fuit = true;
    this.js.forEach((j, i) => { j.x = 260 - (i % 2) * 90; j.y = 300 + (i + 0.5) * 340 / this.n; this.eclore(j); j.coeurs = Math.min(3, j.max); j.arme = Math.max(2, j.arme); }); this.dire('nid', 800, 400, { nids: this.nids });
  }
  piloter(dt, cmds) {
    for (const j of this.js) {
      for (const k of ['inv', 'sonne', 'aile', 'repos', 'boulet', 'enclume', 'aimant', 'elan', 'lent', 'abri', 'glisse', 'pousse', 'flash', 'tir', 'rage', 'tornade']) if (j[k] > 0) j[k] = Math.max(0, j[k] - dt); j.tirT += dt;
      if (j.oeuf && !this.battle) { this.oeufMaj(j, dt); continue; }
      const c = j.robot ? (this.battle ? penserBattle : penser)(this, j, dt) : (cmds && cmds[j.no]) || {}; if (j.oeuf) { this.oeufMaj(j, dt, c); continue; } let x = c.x || 0, y = c.y || 0;
      if (this.phase === 'decollage') { x = y = 0; } const vmax = PTEROS[j.esp].vit * this.allure * Math.min(j.enclume > 0 ? 0.5 : 1, j.lent > 0 ? j.lentK : 1) * (j.elan > 0 ? 1.35 : 1) * (j.tient ? 0.82 : 1);
      if (j.tenu) { // porté dans les serres : on tire toujours, et on peut se débattre
        const p = j.tenu; j.x = approche(j.x, p.x + 6, 1 - Math.exp(-22 * dt)); j.y = approche(j.y, p.y + 66, 1 - Math.exp(-22 * dt)); j.vx = p.vx; j.vy = p.vy;
        if (c.aile) { if (this.allies(j, p)) { this.lacher(p); j.vy = 260; } else { j.prise -= 1; this.dire('debat', j.x, j.y); if (j.prise <= 0) { this.lacher(p); p.sonne = 0.7; j.inv = Math.max(j.inv, 0.6); this.dire('echappe', j.x, j.y, { no: j.no }); } } }
        if (j.tenu && !this.allies(j, p)) { j.duree -= dt; if (j.duree <= 0) this.lacher(p); }
      } else {
        if (j.sonne > 0 || j.boulet > 0) { const f = Math.exp(-(j.boulet > 0 ? 0.6 : 2.6) * dt); j.vx *= f; j.vy *= f; }
        else if (j.aile > 0) { j.vx = j.ax * 1080; j.vy = j.ay * 1080; }
        else { const k = 1 - Math.exp(-(j.glisse > 0 ? 3.5 : j.lent > 0 ? 5 : j.enclume > 0 ? 6 : 13) * dt); j.vx = approche(j.vx, x * vmax, k); j.vy = approche(j.vy, y * vmax + (j.enclume > 0 && !this.haut ? 90 : 0), k); }
        j.x += j.vx * dt; j.y += j.vy * dt;
        j.veutAile = c.aile ? 0.12 : Math.max(0, (j.veutAile || 0) - dt); // appui un peu trop tôt : gardé
        if (j.veutAile > 0 && j.sonne <= 0 && j.repos <= 0 && j.boulet <= 0 && this.phase !== 'decollage') { j.veutAile = 0;
          if (j.tient && this.allies(j, j.tient)) { const a = j.tient; if (j.coeurs > 1 && a.coeurs < a.max) { j.coeurs--; a.coeurs++; j.stats.dons++; j.score += 40; j.repos = 0.5; this.dire('don', a.x, a.y, { no: a.no }); } else this.dire('vide', j.x, j.y); }
          else { const n = Math.hypot(x, y); j.ax = n > 0.2 ? x / n : 1; j.ay = n > 0.2 ? y / n : 0; j.aile = 0.2; j.repos = 0.85; j.vus = new Set(); this.dire('aile', j.x, j.y, { no: j.no }); }
        }
        if (c.serre && j.sonne <= 0 && this.phase !== 'decollage') { if (j.tient) this.lancerPilote(j, x, y); else if (j.sup >= 1 && this.combat) this.superTir(j); else this.attraper(j); }
      }
      if (j.sonne > 0 && j.pousse > 0 && !j.mur && (j.x < 60 || j.x > 1540 || j.y < HAUT + 20 || j.y > BAS) && Math.hypot(j.vx, j.vy) > 420) { j.mur = true; j.sonne += 0.35; const X = j.x < 60 || j.x > 1540; j.x = borne(j.x, 60, 1540); j.y = borne(j.y, HAUT + 20, BAS); if (X) j.vx *= -0.7; else j.vy *= -0.7; this.dire('mur', j.x, j.y, { no: j.no }); }
      if (j.x < 60) { j.x = 60; j.vx = Math.max(0, j.vx); } if (j.x > 1540) { j.x = 1540; j.vx = Math.min(0, j.vx); } if (j.y < HAUT + 20) { j.y = HAUT + 20; j.vy = Math.max(0, j.vy); } if (j.y > BAS) { j.y = BAS; j.vy = Math.min(0, j.vy); }
      this.viser(j, c, x, y, dt); if (this.combat) { this.charger(j, 0.014 * dt); this.compagnons(j, dt); if (c.tir && j.tir <= 0 && j.sonne <= 0) this.feu(j); }
    }
    this.contacts(dt);
  }
  get allure() { return 1; }
  get portee() { return 1.55; } // dans le Parcours, les tirs courts vont plus loin
  get combat() { return this.phase === 'vagues' || this.phase === 'boss' || this.phase === 'alerte' || this.phase === 'victoire'; }
  viser() { /* dans le Parcours, on tire toujours vers l'avant */ }
  charger(j, k) { if (j.sup < 1 && !j.oeuf) { j.sup = Math.min(1, j.sup + k * j.charge); if (j.sup >= 1) this.dire('superPret', j.x, j.y, { no: j.no }); } }
  projectile(j, a, o = {}) { const P = PTEROS[j.esp], v = o.v || P.v, dx = Math.cos(a), dy = Math.sin(a), e = o.ecart || 0; const s = { x: j.x + dx * (o.pres ?? 70) - dy * e, y: j.y - 2 + dy * (o.pres ?? 70) + dx * e, vx: dx * v, vy: dy * v, d: P.d, p: P.p || ARMES[this.ere], j: this.js.indexOf(j), t: 0, perce: P.perce || 0, guide: P.guide || 0, portee: (P.portee || 0) * this.portee, boum: P.boum || 0, boomerang: (P.boomerang || 0) * this.portee, rebond: P.rebond || 0, taille: P.taille || 1, r: P.r || 12, ...o }; s.v = undefined; this.tirs.push(s); return s; }
  feu(j) {
    const P = PTEROS[j.esp], q = j.arme - 1, n = P.n[q], porte = (j.tenu && this.allies(j, j.tenu)) || (j.tient && this.allies(j, j.tient)); j.tir = P.pas * j.cad * (j.duo > 0 ? 0.78 : 1) * (j.rage > 0 ? 0.45 : 1); j.tirT = 0;
    for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; this.projectile(j, j.vise + k * P.ang + (P.flou ? alea(-P.flou, P.flou) : 0), { ecart: k * 12, d: P.d * P.k[q] * j.force * (porte ? 1.5 : 1), taille: (P.taille || 1) * (porte ? 1.4 : 1) * (1 + 0.12 * q) }); }
    this.dire('tir', j.x + Math.cos(j.vise) * 70, j.y + Math.sin(j.vise) * 70, { no: j.no, esp: j.esp });
  }
  /* Les bébés ptéros gagnés aux portes tirent à côté de leur maître */
  compagnons(j, dt) { if (!j.bebes) return; j.bebeT -= dt; if (j.bebeT > 0) return; j.bebeT = 0.55; for (let i = 0; i < j.bebes; i++) { const [x, y] = this.placeBebe(j, i); this.projectile({ ...j, x, y, esp: 0 }, j.vise, { pres: 26, d: 0.9 * j.force, taille: 0.7, j: this.js.indexOf(j) }); } }
  placeBebe(j, i) { const a = this.t * 2.2 + i * Math.PI * 2 / j.bebes; return [j.x - 26 + Math.cos(a) * 62, j.y + Math.sin(a) * 74]; }

  /* ---------- Supers : un par ptéro, quand la jauge est pleine ---------- */
  superTir(j) {
    const P = PTEROS[j.esp], f = j.force, i = this.js.indexOf(j), encore = (t, g) => this.plus2(t, () => { if (!j.oeuf && this.combat) g(); }); j.sup = 0; j.stats.supers++; j.inv = Math.max(j.inv, 0.7); this.dire('super', j.x, j.y, { no: j.no, esp: j.esp });
    if (P.sup === 'salve') for (let k = 0; k < 3; k++) encore(k * 0.22, () => { for (let q = 0; q < 16; q++) this.projectile(j, j.vise + (q + k * 0.5) * Math.PI / 8, { d: 2.2 * f, taille: 1.3, r: 16 }); });
    if (P.sup === 'deluge') j.rage = 3.6;
    if (P.sup === 'meteore') this.projectile(j, j.vise, { d: 17 * f, v: 620, taille: 3.2, r: 60, boum: 260, perce: 0 });
    if (P.sup === 'epines') for (let k = 0; k < 2; k++) encore(k * 0.25, () => { for (let q = 0; q < 22; q++) this.projectile(j, j.vise + (q + k * 0.5) * Math.PI / 11, { d: 2.4 * f, portee: 0.55, perce: 2, taille: 1.4, r: 16 }); });
    if (P.sup === 'essaim') for (let k = 0; k < 12; k++) encore(k * 0.05, () => this.projectile(j, j.vise + alea(-1.2, 1.2), { d: 2.3 * f, guide: 8, v: 900, taille: 1.2 }));
    if (P.sup === 'rayon') for (let k = 0; k < 22; k++) encore(k * 0.045, () => this.projectile(j, j.vise, { d: 1.7 * f, v: 2200, p: 'rai', perce: 9, taille: 2.3, r: 30 }));
    if (P.sup === 'tornade') j.tornade = 4;
    if (P.sup === 'souffle') { this.prendre(j, { type: 'corne', x: j.x, y: j.y }); for (const k of this.js) if ((k === j || this.allies(j, k)) && !k.oeuf) k.bulle = true; }
    void i;
  }
  /* Tornade de boomerangs : elle balaie tout ce qui l'approche */
  tornades(dt) {
    for (const j of this.js) { if (!(j.tornade > 0) || j.oeuf) continue; for (const b of this.balles) if (!(b.attente > 0) && Math.hypot(b.x - j.x, b.y - j.y) < 165) { b.fini = true; this.dire('impact', b.x, b.y, {}); } if ((j.tornadeT = (j.tornadeT || 0) - dt) > 0) continue; j.tornadeT = 0.12; for (const b of this.betes) if (Math.hypot(b.x - j.x, b.y - j.y) < 165 + b.r) this.blesser(b, 2.1 * j.force, j); const B = this.boss; if (B && this.phase === 'boss' && Math.hypot(B.x - j.x, B.y - j.y) < 165 + 190) blesserBoss(this, B, 2.1 * j.force, j); this.tornadeRivaux(j); }
  }
  tornadeRivaux(j) { for (const k of this.js) { const X = k.x - j.x, Y = k.y - j.y, d = Math.hypot(X, Y) || 1; if (k !== j && !k.oeuf && !this.allies(j, k) && d < 165 && k.sonne <= 0) { this.bousculer(j, k, X / d, Y / d, 900, 0.5, 1); this.dire('bonk', k.x, k.y, { no: k.no, de: j.no }); } } }
  attraper(j) {
    let m = null, dm = 135; for (const k of this.js) { if (k === j || k.tenu || k.tient || k.boulet > 0 || j.tenu) continue; const d = Math.hypot(k.x - j.x, k.y - j.y); if (d < dm) { dm = d; m = k; } }
    if (!m) { j.serreT = 0.25; this.dire('vide', j.x, j.y); return; } j.tient = m; m.tenu = j; m.prise = 4; m.duree = 2.2; const ami = this.allies(j, m); if (!ami && !m.oeuf) j.stats.coups++; this.dire('attrape', m.x, m.y, { no: m.no, de: j.no, ami });
  }
  lancerPilote(j, x, y) {
    const m = j.tient, ami = this.allies(j, m), n = Math.hypot(x, y), ux = n > 0.2 ? x / n : 1, uy = n > 0.2 ? y / n : 0; this.lacher(j); m.vx = ux * 1250; m.vy = uy * 1250; j.repos = Math.max(j.repos, 0.3);
    if (m.oeuf) { m.vx = ux * 700; m.vy = uy * 700; } else if (ami) { m.boulet = 0.75; m.inv = Math.max(m.inv, 1); } else this.bousculer(j, m, ux, uy, 1450, 1, 3);
    this.dire('lance', m.x, m.y, { no: m.no, de: j.no, ami });
  }
  contacts(dt) {
    this.tornades(dt);
    const js = this.js; for (const j of js) j.duo = Math.max(0, j.duo - dt);
    for (let i = 0; i < js.length; i++) for (let k = i + 1; k < js.length; k++) {
      const a = js[i], b = js[k]; if (a.tenu === b || b.tenu === a || a.oeuf || b.oeuf) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ami = this.allies(a, b);
      for (const [p, q] of [[a, b], [b, a]]) if (p.aile > 0 && d < 102 && !p.vus.has(q)) {
        p.vus.add(q); if (ami) { q.elan = 1.4; q.vx += p.ax * 620; q.vy += p.ay * 620; q.inv = Math.max(q.inv, 0.35); if (q.enclume > 0 || q.aimant > 0 || q.sonne > 0 || q.lent > 0) { q.enclume = q.aimant = q.sonne = q.lent = 0; p.stats.sauves++; p.score += 20; this.dire('soigne', q.x, q.y, { no: q.no }); } else this.dire('elan', q.x, q.y, { no: q.no }); }
        else if (q.aile > 0) { p.vx = -p.ax * 700; p.vy = -p.ay * 700; p.aile = 0; p.sonne = 0.35; q.aile = 0; q.sonne = 0.35; q.vx = p.ax * 700; q.vy = p.ay * 700; q.vus.add(p); this.dire('clang', (p.x + q.x) / 2, (p.y + q.y) / 2); }
        else if (q.bulle) { q.bulle = false; this.dire('bulle', q.x, q.y, { no: q.no }); }
        else if (q.inv <= 0.2) { this.bousculer(p, q, p.ax, p.ay, 1200, 0.75, 4); this.dire('bonk', q.x, q.y, { no: q.no, de: p.no }); }
      }
      /* Boule de billard : un pilote poussé renverse celui qu'il percute */
      for (const [p, q] of [[a, b], [b, a]]) if (p.sonne > 0 && p.pousse > 0 && d < 84 && q.sonne <= 0 && q.inv <= 0.2 && !q.tenu && q.boulet <= 0 && q.no !== p.par && Math.hypot(p.vx, p.vy) > 380) { const de = js.find(k => k.no === p.par); if (!de || this.allies(de, q)) continue; const v = Math.hypot(p.vx, p.vy); this.bousculer(de, q, p.vx / v, p.vy / v, Math.min(1000, v), 0.55, 2); p.vx *= -0.3; p.vy *= -0.3; this.dire('carambole', q.x, q.y, { no: q.no, de: de.no }); }
      /* Rentrer dans quelqu'un à pleine vitesse le pousse pour de bon : le plus rapide gagne */
      if (d < 82 && !a.tenu && !b.tenu && !a.aile && !b.aile && a.sonne <= 0 && b.sonne <= 0 && a.heurt < this.t && b.heurt < this.t) {
        const ux = dx / d, uy = dy / d, va = a.vx * ux + a.vy * uy, vb = b.vx * ux + b.vy * uy, choc = va - vb;
        if (choc > 230) { const f = ami ? 0.7 : 1.25; a.heurt = b.heurt = this.t + 0.45; b.vx += ux * choc * f * (va > -vb ? 1 : 0.4); b.vy += uy * choc * f * (va > -vb ? 1 : 0.4); a.vx -= ux * choc * f * (va > -vb ? 0.4 : 1); a.vy -= uy * choc * f * (va > -vb ? 0.4 : 1); a.glisse = b.glisse = ami ? 0.12 : 0.32; if (!ami) { const [p, q] = va > -vb ? [a, b] : [b, a]; q.par = p.no; q.pousse = 1.2; } this.dire('heurt', (a.x + b.x) / 2, (a.y + b.y) / 2, { ami }); }
      }
      if (d < 78 && !a.tenu && !b.tenu && !a.aile && !b.aile) { const f = (78 - d) * 5 * dt / d; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; }
      if (ami && d < 175 && a.sonne <= 0 && b.sonne <= 0) { if (a.duo <= 0 && b.duo <= 0 && (a.duoT || 0) < this.t) { if (!a.robot || !b.robot) this.dire('duo', (a.x + b.x) / 2, (a.y + b.y) / 2); a.duoT = b.duoT = this.t + 30; } a.duo = b.duo = 0.15; }
    }
  }
  oeufMaj(j, dt) {
    if (j.tenu) { const p = j.tenu; j.x = p.x; j.y = p.y + 66; j.vx = j.vy = 0; } else { j.vx *= Math.exp(-1.6 * dt); j.vy = approche(j.vy, this.haut ? 0 : 45, 1 - Math.exp(-1.8 * dt)); j.x += (j.vx - 26) * dt; j.y += j.vy * dt; if (j.x < 80) { j.x = 80; j.vx = Math.abs(j.vx) * 0.6; } if (j.x > 1500) { j.x = 1500; j.vx = -Math.abs(j.vx) * 0.6; } if (j.y > 740) { j.y = 740; j.vy = -30; } if (j.y < 160) { j.y = 160; j.vy = 40; } }
    j.seul += dt; let chauffe = null; for (const k of this.js) if (k !== j && !k.oeuf && Math.hypot(k.x - j.x, k.y - j.y) < 100) { if (k.aile > 0 && !this.allies(j, k) && (j.cogne || 0) < this.t) { j.cogne = this.t + 0.4; j.vx = k.ax * 800; j.vy = k.ay * 800; j.seul = Math.max(0, j.seul - 2); this.dire('oeufCogne', j.x, j.y); } else if (k.sonne <= 0) chauffe = chauffe && this.allies(j, chauffe) ? chauffe : k; }
    if (chauffe) { j.couve += dt / this.D.couve; if (j.couve >= 1) { this.eclore(j, chauffe); return; } } else j.couve = Math.max(0, j.couve - dt * 0.3);
    if (j.seul > (this.mode === 'solo' ? 8 : this.D.seul) && this.js.some(k => !k.oeuf)) { // à plusieurs, un œuf que personne ne vient couver coûte un nid
      if (this.mode === 'ensemble') { if (this.nids <= 0) return; this.nids--; this.dire('abandon', j.x, j.y, { no: j.no, nids: this.nids }); }
      this.eclore(j); }
  }

  /* ---------- Fin ---------- */
  totalEquipe(e) { const l = this.js.filter(j => j.equipe === e); return l.length ? Math.round(l.reduce((s, j) => s + j.score, 0) / l.length) : 0; } // moyenne par pilote : juste même à un contre trois
  classement() {
    const pts = j => this.mode === 'ensemble' ? 0 : this.mode === 'equipes' ? this.totalEquipe(j.equipe) : j.score, cle = j => this.mode === 'equipes' ? j.equipe : j.no;
    return this.js.slice().sort((a, b) => pts(b) - pts(a) || b.score - a.score).map(j => ({ j, rang: 1 + new Set(this.js.filter(k => pts(k) > pts(j)).map(cle)).size }));
  }
  etoiles() { return this.gagne ? (this.nids >= this.nidsMax ? 3 : 2) : this.etape >= this.route.length / 2 ? 1 : 0; }
}

/* ---------- Chefs de fin d'époque : chaque attaque est une petite suite d'actions, « yield » donne l'attente ---------- */
const BOSS = {
  quetzal: { nom: 'Le Grand Quetzal', pv: 165, parties: [{ x: -120, y: -40, r: 48, k: 1.6 }, { x: 0, y: 10, r: 80 }, { x: 95, y: 10, r: 50 }], attaques: [
    function* (m, b) { for (let i = 0; i < 3; i++) { b.gueule = 0.5; yield 0.45; m.eventail(b.x - 150, b.y - 40, m.cible(b.x, b.y), 5, 0.2, 330 * m.D.vite, 'plume'); m.dire('feu', b.x, b.y); b.ty = alea(260, 640); yield 0.55; } },
    function* (m, b) { yield* foncer(m, b); },
    function* (m, b) { b.gueule = 1; m.dire('cri', b.x, b.y); for (let i = 0; i < 4; i++) { m.naitre('libellule', L + 60, alea(200, 700), {}); yield 0.3; } yield 1; },
    function* (m, b) { b.vent = 2; m.dire('cri', b.x, b.y); for (let i = 0; i < 9; i++) { m.tirer(b.x - 60, b.y + alea(-160, 160), -alea(280, 440) * m.D.vite, alea(-70, 70), 'plume'); yield 0.2; } }] },
  dragon: { nom: 'Le dragon du donjon', pv: 215, parties: [{ x: -170, y: -50, r: 56, k: 1.6 }, { x: 0, y: 20, r: 92 }, { x: 115, y: 40, r: 60 }], attaques: [
    function* (m, b) { b.ty = alea(300, 620); yield 0.7; b.gueule = 2.3; const a = Math.PI + (Math.random() < 0.5 ? -0.42 : 0.42); m.rayon(b.x - 200, b.y - 30, a, 74, 1, 1.25, { de: b, ox: -200, oy: -30, tourne: a > Math.PI ? -0.62 : 0.62, feu: 1 }); yield 2.6; },
    function* (m, b) { for (let i = 0; i < 4; i++) { b.gueule = 0.4; m.eventail(b.x - 190, b.y - 40, m.cible(b.x, b.y), 3, 0.28, 370 * m.D.vite, 'feu', { r: 18 }); m.dire('feu', b.x, b.y); b.ty = alea(250, 650); yield 0.75; } },
    function* (m, b) { yield* foncer(m, b); },
    function* (m, b) { m.dire('cri', b.x, b.y); b.gueule = 1; m.danger('fleches', 3); yield 3; }] },
  dirigeable: { nom: 'Le Cuirassé des nuages', pv: 255, parties: [{ x: 0, y: -40, r: 105 }, { x: -140, y: -40, r: 80 }, { x: 140, y: -40, r: 80 }, { x: -10, y: 95, r: 46, k: 1.7 }], attaques: [
    function* (m, b) { b.tx = 900; b.ty = 260; yield 1; for (let i = 0; i < 9; i++) { m.tirer(b.x + alea(-150, 150), b.y + 110, alea(-60, 60), 80, 'bombe', { g: 320, r: 18 }); m.dire('tirBete', b.x, b.y); b.tx = 900 + Math.sin(i * 0.8) * 330; yield 0.36; } b.tx = 1250; yield 0.5; },
    function* (m, b) { yield* mur(m, b, 'boulet', 3); },
    function* (m, b) { for (let i = 0; i < 3; i++) { for (const s of [-110, 0, 100]) { const c = m.cible(b.x + s, b.y); const q = m.vers(b.x + s, b.y + 60, c, 480); m.tirer(b.x + s, b.y + 60, q[0], q[1], 'obus', { r: 18, eclate: alea(0.8, 1.4) }); m.dire('canon', b.x, b.y); yield 0.22; } b.ty = alea(230, 500); yield 0.8; } },
    function* (m, b) { for (let i = 0; i < 2; i++) { m.naitre('biplan', L + 70, i ? 650 : 250, {}); yield 0.5; } yield 1.4; }] },
  bombardier: { nom: 'La Forteresse volante', pv: 295, parties: [{ x: -150, y: 10, r: 55, k: 1.6 }, { x: 0, y: 0, r: 85 }, { x: 130, y: -10, r: 65 }], attaques: [
    function* (m, b) { for (let i = 0; i < 4; i++) { const k = m.naitre('missile', b.x - 40, b.y + (i % 2 ? 70 : -70), { angle: i % 2 ? 2.3 : -2.3 }); k.t = 0; m.dire('canon', b.x, b.y); yield 0.45; } yield 1.2; },
    function* (m, b) { const s = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 24; i++) { const a = Math.PI + s * (-0.75 + i * 0.0625); m.tirer(b.x - 180, b.y + 20, Math.cos(a) * 510 * m.D.vite, Math.sin(a) * 510 * m.D.vite, 'balle'); if (i % 3 === 0) m.dire('tirBete', b.x, b.y); yield 0.075; } yield 0.4; },
    function* (m, b) { yield* foncer(m, b); },
    function* (m, b) { for (let i = 0; i < 5; i++) { m.naitre('drone', L + 60, 220 + i * 120, {}); yield 0.2; } yield 1; },
    function* (m, b) { yield* mur(m, b, 'balle', 3); }] },
  mecarex: { nom: 'Méca-Rex 2187', pv: 335, parties: [{ x: -110, y: -100, r: 66, k: 1.6 }, { x: 20, y: 10, r: 92 }, { x: 110, y: 70, r: 55 }], attaques: [
    function* (m, b) { b.gueule = 2.4; b.ty = 450; yield 0.5; const s = Math.random() < 0.5 ? 1 : -1; m.rayon(b.x, b.y, Math.PI - s * 0.6, 52, 1.1, 1.5, { de: b, ox: -165, oy: -85, tourne: s * 0.78 }); yield 3; },
    function* (m, b) { for (const v of [170, 380, 590]) m.rayon(L + 20, v + alea(-20, 60), Math.PI, 28, 1.3, 0.5); yield 1.9; const x = alea(100, 300); for (let k = 0; k < 4; k++) m.rayon(x + k * 270, -20, Math.PI / 2, 28, 1.2, 0.5); yield 1.9; },
    function* (m, b) { for (let i = 0; i < 5; i++) { m.eventail(b.x - 100, b.y, m.cible(b.x, b.y), 4 - (i % 2), 0.2, 470 * m.D.vite, 'laser'); m.dire('tirBete', b.x, b.y); yield 0.42; } b.ty = alea(330, 620); },
    function* (m, b) { yield* foncer(m, b); }] },
  meteorite: { nom: 'La Météorite', pv: 420, parties: [{ x: -30, y: 0, r: 150 }, { x: 80, y: 0, r: 140 }, { x: -120, y: 10, r: 66, k: 1.5 }], attaques: [
    function* (m, b) { let a = 0; for (let i = 0; i < 26; i++) { a += 0.36; for (const s of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) m.tirer(b.x - 60, b.y, Math.cos(a + s) * 270 * m.D.vite, Math.sin(a + s) * 270 * m.D.vite, 'plasmaE'); if (i % 4 === 0) m.dire('tirBete', b.x, b.y); yield 0.12; } yield 0.6; },
    function* (m, b) { b.gueule = 1.4; m.dire('cri', b.x, b.y); for (let i = 0; i < 4; i++) { m.naitre('fragment', b.x - 120, b.y + alea(-120, 120), { vy: alea(-160, 160), vx: 120 }); yield 0.25; } m.danger2('pluie', 7); yield 1.6; },
    function* (m, b) { yield* mur(m, b, 'braise', 3); },
    function* (m, b) { b.aspire = 3; b.gueule = 3; m.dire('aspire', b.x, b.y); yield 1.2; m.rond(b.x - 60, b.y, 18, 250 * m.D.vite, 'plasmaE'); yield 1.1; m.rond(b.x - 60, b.y, 18, 250 * m.D.vite, 'plasmaE', 0.17); yield 1; },
    function* (m, b) { b.gueule = 2.6; const s = Math.random() < 0.5 ? 1 : -1; m.rayon(b.x, b.y, Math.PI - s * 0.5, 84, 1.2, 1.4, { de: b, ox: -150, oy: 10, tourne: s * 0.7 }); yield 3; }] },
};
Partie.prototype.danger2 = function (type, n) { for (let i = 0; i < n; i++) this.plus2(i * 0.3, () => this.tirer(alea(150, 1100), -40, alea(-120, 40), alea(330, 460) * this.D.vite, 'braise', { r: 22, attente: 0.9 })); };
/* Charge à travers l'écran, annoncée par une bande rouge */
function* foncer(m, b) { const c = m.cible(b.x, b.y); b.ty = borne(c.y, 260, 660); b.tx = 1340; yield 0.7; b.menace = 0.9; b.ty = b.y; m.dire('charge2', b.x, b.y); yield 0.9; b.charge = 1; yield 1.05; b.charge = 2; b.x = L + 350; b.tx = 1250; yield 1.2; b.charge = 0; }
/* Rideaux de projectiles avec une ouverture à trouver */
function* mur(m, b, p, n) { n += m.D.plus; for (let i = 0; i < n; i++) { const t = alea(230, 690); b.ty = borne(t, 280, 620); yield 0.55; for (let y = 150; y < 850; y += 58) if (Math.abs(y - t) > 108 - 7 * m.D.plus) m.tirer(b.x - 60, y, -350 * m.D.vite, 0, p, { r: 15 }); m.dire('canon', b.x, b.y); yield 0.95; } }
const PV_CHEF = (m, B) => (m.rivaux ? 0.46 : 0.8) * (1 + 0.13 * m.etape) * B.pv * m.D.dur * (0.35 + 0.65 * m.n); // en rivalité, une partie des tirs finit dans les autres
function creerBoss(m, type) { const B = BOSS[type]; return { type, nom: B.nom, x: L + 320, y: 420, tx: 1250, ty: 420, pv: PV_CHEF(m, B), pvMax: PV_CHEF(m, B), parties: B.parties, t: 0, r: 100, motif: null, attente: 1.6, dernier: -1, mort: 0, flash: 0, gueule: 0, charge: 0 }; }
function bossMaj(m, b, dt) {
  b.t += dt; for (const k of ['flash', 'gueule', 'menace', 'vent', 'aspire']) b[k] = Math.max(0, (b[k] || 0) - dt);
  if (b.charge === 1) b.x -= 2150 * m.D.vite * dt; else { const k = 1 - Math.exp(-2.4 * dt); b.x = approche(b.x, b.tx, k); b.y = approche(b.y, b.ty + Math.sin(b.t * 1.6) * 22, k); }
  if (b.aspire > 0) for (const j of m.js) if (!j.oeuf && !j.tenu) { const d = Math.hypot(b.x - j.x, b.y - j.y) || 1; j.x += (b.x - j.x) / d * 190 * dt; j.y += (b.y - j.y) / d * 190 * dt; }
  if (m.D.plus && b.pv < b.pvMax * 0.5 && (b.rage = (b.rage ?? 1) - dt) < 0) { b.rage = 9 - 1.5 * m.D.plus; m.danger(m.E.danger, RAGE[m.E.danger] + m.D.plus - 1); } // blessé, il déchaîne l'époque
  b.attente -= dt; if (b.attente <= 0 && b.t > 1.2) { if (!b.motif) { const l = BOSS[b.type].attaques; let i; do i = Math.floor(Math.random() * l.length); while (i === b.dernier); b.dernier = i; b.motif = l[i](m, b); } const r = b.motif.next(); if (r.done) { b.motif = null; b.charge = 0; b.attente = (0.5 + 0.8 * b.pv / b.pvMax) * m.D.pause; } else b.attente = r.value; }
  for (const j of m.js) if (m.touchable(j)) for (const q of b.parties) if (Math.hypot(b.x + q.x - j.x, b.y + q.y - j.y) < q.r * 0.85 + 16) { if (j.boulet > 0) { blesserBoss(m, b, 14, j); j.boulet = 0; j.vx = -700; m.dire('bonkBoss', j.x, j.y); } else { m.aie(j, b); j.vx = -500; } break; }
}
function blesserBoss(m, b, d, j) {
  if (b.pv <= 0 || m.phase !== 'boss') return; b.pv -= d; if (!(b.eclairT > b.t)) { b.flash = 0.05; b.eclairT = b.t + 0.22; } if (j) j.score += d * 0.6; const f = b.pv / b.pvMax; if (!b.don1 && f < 0.66) { b.don1 = true; m.offrir('coeur', b.x - 80, b.y); if (m.rivaux) m.offrir('aimant', b.x - 80, b.y + 80); } if (!b.don2 && f < 0.33) { b.don2 = true; m.offrir('plume', b.x - 80, b.y); if (!m.D.plus) m.offrir('coeur', b.x - 80, b.y - 70); m.dire('cri', b.x, b.y); }
  if (b.pv <= 0) { m.balles = []; m.rayons = []; m.apres = []; for (const k of m.betes) { k.fini = true; m.dire('mortBete', k.x, k.y, { type: k.type, r: k.r }); } m.betes = []; for (let i = 0; i < 14 + 3 * m.n; i++) m.objets.push({ type: 'ambre', x: b.x + alea(-90, 90), y: b.y + alea(-90, 90), vx: alea(-700, 60), vy: alea(-420, 420), t: 0, pts: 10 }); if (j) j.score += 100; for (const k of m.js) k.score = Math.round(k.score); m.changer('victoire'); m.dire('bossMort', b.x, b.y, { no: j && j.no }); }
}

/* ---------- Ordis : ils évitent, visent, ramassent, sauvent, et chahutent un peu ---------- */
const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]];
function penser(m, j, dt) {
  const ia = j.ia; ia.t -= dt; ia.serre -= dt; ia.coup = (ia.coup || 1) - dt; const c = { x: ia.x, y: ia.y, tir: m.combat, aile: false, serre: false };
  if (j.tenu) { if (!m.allies(j, j.tenu)) c.aile = Math.random() < dt * 5; else c.aile = Math.random() < dt * 0.3; return c; }
  if (j.tient) { ia.port = (ia.port || 0) + dt; if (ia.port > (m.allies(j, j.tient) ? 2.2 : 0.5)) { ia.port = 0; c.serre = true; c.x = m.allies(j, j.tient) ? 1 : choix([-0.7, 0.3]); c.y = choix([-1, 0, 1]) * 0.6; return c; } }
  if (m.js.some(k => m.allies(j, k) && !k.robot && !k.oeuf && (k.abri <= 0 || k.lent > 0) && k.x > j.x + 60 && Math.abs(k.y - j.y) < 48)) c.tir = false; // pas dans le dos d'un ami
  if (j.sup >= 1 && m.combat && !j.tient && (m.boss || m.betes.length > 3) && Math.random() < dt * 1.5) { c.serre = true; return c; }
  if (ia.t > 0) return c; ia.t = 0.09 + Math.random() * 0.05;
  /* Où aller : un œuf à sauver, un objet, ou la ligne de tir d'une bête */
  let tx = 330 + (m.js.indexOf(j) % 3) * 95, ty = 200 + ((m.js.indexOf(j) + 0.5) / m.n) * 540, best = 1e9; const oeuf = m.js.find(k => k.oeuf && (m.mode !== 'solo' ? k.equipe === j.equipe : ia.humeur > 0.5)); if (oeuf) { tx = oeuf.x - 20; ty = oeuf.y; }
  else { for (const o of m.objets) { const d = Math.hypot(o.x - j.x, o.y - j.y) * (o.type === 'ambre' ? 1.5 : 0.6); if (o.x < 1150 && d < best && d < 420) { best = d; tx = o.x; ty = o.y; } } if (best > 420) { let b = null; for (const q of m.betes) { if (q.x < j.x + 120) continue; const d = Math.abs(q.y - j.y) + (q.x - j.x) * 0.25; if (d < best) { best = d; b = q; } } if (m.boss && m.phase === 'boss') { const p = m.boss.parties.reduce((a, q) => (q.k || 1) > (a.k || 1) ? q : a); ty = m.boss.y + p.y + (m.js.indexOf(j) - (m.n - 1) / 2) * 40; } else if (b) ty = b.y; } }
  /* Par moments, un ordi se place derrière un rival pour le ralentir et le pousser */
  if (m.rivaux && !oeuf) { ia.chasse = (ia.chasse ?? alea(3, 9)) - 0.11; if (ia.chasse < -2) ia.chasse = alea(8, 18); if (ia.chasse < 0) { const l = m.js.filter(k => k !== j && !k.oeuf && !m.allies(j, k) && k.x > 260).sort((a, b) => Math.hypot(a.x - j.x, a.y - j.y) - Math.hypot(b.x - j.x, b.y - j.y))[0]; if (l) { tx = l.x - 190; ty = l.y; } } }
  if (m.phase === 'tunnel' && m.portes && !m.portes.pris.has(j)) { ia.porte = ia.porte?.p === m.portes ? ia.porte : { p: m.portes, y: choix(m.portes.l).y }; ty = ia.porte.y; tx = 420; }
  const mur = m.murs.filter(w => w.g && w.x > j.x - 90).sort((a, b) => a.x - b.x)[0]; if (mur && mur.x - j.x < 620) { ty = mur.g.c + (m.js.indexOf(j) - (m.n - 1) / 2) * Math.min(26, mur.g.trou / m.n); tx = Math.min(tx, 420); }
  const D = PTEROS[j.esp]; if (m.boss && m.phase === 'boss' && D.dist < 300 && m.boss.charge !== 1) tx = Math.max(tx, m.boss.x - 520 - (m.js.indexOf(j) % 3) * 40); // tirs courts : il faut s'approcher
  if ((ia.vif = (ia.vif ?? alea(2, 7)) - 0.11) < -1.1) ia.vif = alea(3, 8); const distrait = ia.vif < 0; // un moment d'inattention : les ordis aussi se font toucher
  let mieux = 1e9, dx = 0, dy = 0, urgence = 0; const v = PTEROS[j.esp].vit * m.allure * Math.min(j.enclume > 0 ? 0.5 : 1, j.lent > 0 ? j.lentK : 1);
  for (const [ax, ay] of DIRS) {
    let cout = 0; if (!distrait) for (const t of [0.12, 0.3, 0.55]) {
      const X = borne(j.x + ax * v * t, 60, 1540), Y = borne(j.y + ay * v * t, HAUT + 20, BAS), k = 1.3 - t;
      for (const b of m.balles) { if (b.attente > 0.35 || Math.abs(b.x - j.x) > 460) continue; const d = Math.hypot(b.x + b.vx * t - X, b.y + b.vy * t + (b.g || 0) * t * t / 2 - Y); if (d < b.r + 52) cout += (b.r + 52 - d) * 9 * k; }
      for (const b of m.betes) { const bv = b.va === 'fonce' ? (b.etat === 2 ? 1100 : 0) : b.va === 'missile' ? 0 : 280, X2 = b.va === 'missile' ? b.x + Math.cos(b.angle) * 370 * t : b.x - bv * t, Y2 = b.va === 'missile' ? b.y + Math.sin(b.angle) * 370 * t : b.y; const d = Math.hypot(X2 - X, Y2 - Y); if (d < b.r + 60) cout += (b.r + 60 - d) * 9 * k; if (b.va === 'fonce' && b.etat >= 1 && b.x > X && Math.abs(b.y - Y) < b.r + 40) cout += (b.r + 40 - Math.abs(b.y - Y)) * 5; }
      for (const r of m.rayons) { if (r.t > r.charge + r.duree) continue; const a = r.a + (r.tourne || 0) * Math.max(0, r.t + t - r.charge), X3 = X - r.x, Y3 = Y - r.y, q = Math.abs(-X3 * Math.sin(a) + Y3 * Math.cos(a)); if (X3 * Math.cos(a) + Y3 * Math.sin(a) > 0 && q < r.large / 2 + 46) cout += (r.large / 2 + 46 - q) * 8 * k; }
      for (const w of m.murs) { const dx2 = Math.abs(w.x + (w.vx || 0) * t - X) - w.l - 46, dy2 = Math.abs(w.y - Y) - w.h - 34; if (dx2 < 0 && dy2 < 0) cout += Math.min(-dx2, -dy2) * 8 * k + 60; }
      const B = m.boss; if (B && m.phase === 'boss') { for (const q of B.parties) { const d = Math.hypot(B.x + q.x - X, B.y + q.y - Y); if (d < q.r + 90) cout += (q.r + 90 - d) * 8; } if ((B.menace > 0 || B.charge === 1) && Math.abs(B.y - Y) < 190) cout += (190 - Math.abs(B.y - Y)) * 6; }
    }
    if (ax === 0 && ay === 0) urgence = cout; cout += Math.hypot(j.x + ax * 90 - tx, (j.y + ay * 90 - ty) * 1.4) * 0.55; if (cout < mieux) { mieux = cout; dx = ax; dy = ay; }
  }
  if (Math.hypot(tx - j.x, ty - j.y) < 34 && urgence < 5) dx = dy = 0; ia.x = c.x = dx; ia.y = c.y = dy;
  if (urgence > 420 && j.repos <= 0 && Math.random() < 0.35) c.aile = true;
  if (ia.coup <= 0 && m.phase !== 'decollage') { // de temps en temps : un coup d'aile au rival, ou porter un ami
    for (const k of m.js) { if (k === j || k.oeuf || k.tenu) continue; const X = k.x - j.x, Y = k.y - j.y, d = Math.hypot(X, Y); if (d < 170 && m.rivaux && !m.allies(j, k) && urgence < 60) { ia.coup = alea(3.5, 8); if (Math.random() < 0.7) { c.aile = true; ia.x = c.x = X / d; ia.y = c.y = Y / d; } else if (d < 130) c.serre = true; break; } if (m.allies(j, k) && k.robot && d < 120 && j.coeurs > 1 && Math.random() < 0.03) { c.serre = true; ia.coup = alea(12, 25); break; } }
  }
  return c;
}
if (typeof module !== 'undefined') module.exports = { Partie, choix, alea, borne, approche, L, H, HAUT, BAS, SOL, ERES, BETES, BOSS, ARMES, PTEROS };
