/* Règles de la course, sans aucun dessin ni lecture de manette.
   Repère : x vers la droite de l'écran (0 à 1600), h = hauteur au-dessus du sol,
   z = profondeur, vers le bas de l'écran en vue du haut (toujours 0 en vue de côté ; voir haut.js). */
/* Interactions, en secondes */
const POUSSEE = 1050;        // vitesse donnée par une poussée
const TEMPS_A_TERRE = 0.15; // après la chute d'un joueur poussé
const TEMPS_RALENTI = 0.25; // quand un adversaire saute sur la tête
const TEMPS_ANNONCE = 0.6;  // chaque bête est signalée au bord droit avant d'entrer
const TEMPS_VOL = 1.6;      // blessé dans ce délai après une poussée ou un saut : l'agresseur vole la vie
const T_REX_ARRIVE = 10, GUEULE = 170; // le T-rex mord ceux qui restent derrière cette limite

const BORD_G = 45, BORD_D = 1540; // les joueurs vont où ils veulent sur tout l'écran
const COURSE = 540, ACCROUPI = 230; // vitesses de déplacement
const LARGEUR = 1600, VIES = 3, DUREE_MAX = 300, GRAVITE = 3000, SAUT = 1130;
const alea = (a, b) => a + Math.random() * (b - a);
const choix = l => l[Math.floor(Math.random() * l.length)];
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Dinosaures ----------
   v : vitesse propre, qui s'ajoute au défilement ; l, H : taille de la zone de contact ; des : dessus sans danger */
const ANIMAUX = {
  compso:    { nom: 'Compso', l: 50, H: 40, v: 30 },
  ankylo: { nom: 'Ankylosaure', l: 88, H: 64, v: 45, des: 'rebond' },
  ptero:     { nom: 'Ptérodactyle', l: 70, H: 34, v: 130 },
  pachy:   { nom: 'Pachycéphalosaure', l: 54, H: 42, v: 90 },
  tricera:  { nom: 'Tricératops', l: 156, H: 112, v: 20, des: 'appui' },
  fouisseur: { nom: 'Oryctodromeus', l: 54, H: 78, v: 0 },
  raptor:    { nom: 'Raptor', l: 104, H: 66, v: 480, alerte: 1.1 },
  micro: { nom: 'Microraptor', l: 62, H: 44, v: 70 }
};
/* À partir de quel moment (en secondes) chaque animal peut apparaître, et sa fréquence */
const ARRIVEES = [['compso', 0, 3], ['ankylo', 6, 2.4], ['ptero', 14, 2.4], ['pachy', 26, 2], ['tricera', 38, 1.6], ['fouisseur', 52, 1.8], ['raptor', 66, 1.8], ['micro', 82, 1.8]];

class Animal {
  constructor(type, x) {
    Object.assign(this, ANIMAUX[type]); this.type = type; this.x = x; this.z = 0; this.h = 0; this.t = 0; this.phase = alea(0, 6.28); this.touches = new Set();
    this.attente = this.alerte || 0;
    if (type === 'ptero') this.base = Math.random() < 0.65 ? 60 : 185;
    if (type === 'micro') this.base = 125;
    if (type === 'fouisseur') this.sortieX = alea(560, 1300);
    this.h = this.hauteur(0);
  }
  hauteur(dans) {
    const t = this.t + dans;
    if (this.type === 'ptero') return this.base + Math.sin(t * 4 + this.phase) * 6;
    if (this.type === 'micro') return this.base + Math.sin(t * 2.6 + this.phase) * 105;
    if (this.type === 'pachy') return Math.max(0, Math.sin((t * 1.25 + this.phase) % 1.35 / 1 * Math.PI)) * 150;
    return 0;
  }
  xDans(dans, vit) { return this.x - (vit + this.v) * Math.max(0, dans - this.attente); }
  maj(dt, vit) {
    this.t += dt;
    if (this.attente > 0) { this.attente -= dt; return; }
    this.x -= (vit + this.v) * dt; this.h = this.hauteur(0);
    if (this.type === 'fouisseur') this.sortie = borne((this.sortieX - this.x) / (vit * 0.12), 0, 1);
    if (this.x < -140) this.fini = true;
  }
  /* zone dangereuse, ou null */
  boite(dans, vit) {
    if (this.attente > dans) return null;
    const x = this.xDans(dans, vit); let H = this.H;
    if (this.type === 'fouisseur') { const s = borne((this.sortieX - x) / (vit * 0.12), 0, 1); if (s < 0.35) return null; H *= s; }
    return { g: x - this.l / 2, d: x + this.l / 2, b: dans ? this.hauteur(dans) : this.h, H };
  }
}

/* ---------- Caisses surprises ---------- */
const CAISSES = {
  coeur:    { nom: '+1 vie', aide: true },
  bulle:    { nom: 'Totem pour l’équipe', aide: true },
  enclume:  { nom: 'Rochers aux adversaires', aide: false },
  vertige:  { nom: 'Champignons aux adversaires', aide: false }
};

class Course {
  /* joueurs : [{ no, equipe, robot }] */
  constructor(joueurs) {
    this.t = 0; this.dist = 0; this.vit = 430; this.animaux = []; this.caisses = []; this.os = []; this.evts = []; this.finie = false; this.gagnantes = [];
    this.proch = 3.5; this.prochCaisse = 5; this.prochTroupeau = 40; this.troupeau = 0; this.rex = -1; this.morsure = 0; this.dernierType = null;
    this.equipes = [...new Set(joueurs.map(j => j.equipe))]; this.coop = this.equipes.length === 1;
    const n = joueurs.length, taille = e => joueurs.filter(j => j.equipe === e).length, max = Math.max(...this.equipes.map(taille)); // une équipe plus petite part avec un totem
    this.js = joueurs.map((j, i) => ({ no: j.no, equipe: j.equipe, robot: j.robot, x: 280 + (n > 1 ? i * Math.min(110, 640 / (n - 1)) : 160), h: 0, z: 0, vx: 0, vz: 0, vh: 0, kx: 0, kz: 0, dir: 1, vies: VIES, vivant: true, mort: 0,
      sol: true, baisse: false, inv: 0, sonne: 0, bulle: taille(j.equipe) < max && 'renfort', renfort: taille(j.equipe) < max, totemDans: 0, totemSur: 0, enclume: 0, vertige: 0, chute: false, terre: 0, lent: 0, equilibre: 0, agresseur: null, vols: 0, croque: 0, rPousse: 0, rAide: 0, tampon: 0, sursis: 0, ecrase: 0, geste: null, gesteT: 0, pas: Math.random(), aides: 0, coups: 0, dist: 0,
      cerveau: { t: alea(0, 0.1), cmd: { x: 0, y: 0 }, retard: new WeakMap(), adresse: alea(0.94, 0.985), but: alea(300, 800), butT: 0 } }));
  }
  evt(nom, o, plus) { this.evts.push(Object.assign({ nom, x: o ? o.x : 0, h: o ? o.h : 0, z: o ? o.z || 0 : 0, no: o ? o.no : undefined }, plus)); }
  vivants() { return this.js.filter(j => j.vivant); }
  niveau() { return borne(this.t / 130, 0, 1.8); }

  creer(type, dx) { const a = new Animal(type, 0); a.x = (a.alerte ? LARGEUR + 90 : LARGEUR + a.l / 2 + TEMPS_ANNONCE * (this.vit + a.v)) + (dx || 0); this.animaux.push(a); if (a.alerte) this.evt('alerte', a); return a; }
  apparitions(dt) {
    const n = this.niveau();
    if (this.troupeau > 0) {
      this.troupeau -= dt;
      if (this.t >= this.proch) { this.creer(choix(['ankylo', 'ankylo', 'tricera', 'ankylo', 'compso'])); this.proch = this.t + alea(0.5, 0.72) * 620 / Math.max(520, this.vit) ; }
      if (this.troupeau <= 0) { this.proch = this.t + 1.8; this.prochTroupeau = this.t + 40; this.caisse(); }
      return;
    }
    if (this.t >= this.prochTroupeau && this.t > 30) { this.troupeau = 4.5 + n * 2; this.proch = this.t + 1.3; this.evt('troupeau'); return; }
    if (this.t < this.proch) return;
    const l = ARRIVEES.filter(a => a[1] <= this.t); let s = l.reduce((q, a) => q + a[2] * (a[0] === this.dernierType ? 0.45 : 1), 0) * Math.random(), type = l[0][0];
    for (const a of l) { s -= a[2] * (a[0] === this.dernierType ? 0.45 : 1); if (s <= 0) { type = a[0]; break; } }
    this.dernierType = type; this.creer(type);
    if (type === 'compso' && Math.random() < n * 0.7) this.creer('compso', 58);
    if (type === 'ptero' && Math.random() < n * 0.5) this.creer('ptero', 95).base = this.animaux[this.animaux.length - 2].base;
    const base = 2.6 - 2 * Math.pow(Math.min(1, n), 0.7) - Math.max(0, n - 1) * 0.5;
    this.proch = this.t + Math.max(0.3, base) * alea(0.8, 1.25);
  }
  caisse() {
    const type = Math.random() < 0.35 ? 'coeur' : choix(this.coop ? ['bulle'] : ['bulle', 'enclume', 'vertige']), haut = type === 'coeur' ? 235 : alea(150, 235);
    this.caisses.push({ type, x: LARGEUR + 60, z: 0, h: haut, t: 0 }); this.prochCaisse = this.t + alea(6.5, 10);
  }

  /* cmd : { no: { x, y, tient (saut maintenu), sauter, pousser, aider } } ; les trois derniers sont vrais à l'appui */
  maj(dt, cmds) {
    this.t += dt; const n = this.niveau(); this.vit = 430 + 470 * Math.min(1, n) + 150 * Math.max(0, n - 1); this.dist += this.vit * dt / 25;
    this.apparitions(dt);
    if (this.t >= this.prochCaisse && this.troupeau <= 0) this.caisse();
    for (const a of this.animaux) a.maj(dt, this.vit);
    this.animaux = this.animaux.filter(a => !a.fini);
    for (const j of this.js) {
      const c = j.robot ? this.penser(j, dt) : cmds[j.no] || { x: 0, y: 0 };
      if (j.vivant) this.bouger(j, dt, c); else this.majEsprit(j, dt, c);
    }
    this.entreJoueurs(dt); this.contacts(); this.majRex(dt); this.majCaisses(dt); this.majOs(dt);
    const eq = this.equipes.filter(e => this.js.some(j => j.vivant && j.equipe === e));
    if (this.coop ? !eq.length : eq.length <= 1) { this.finie = true; this.gagnantes = eq; }
    else if (this.t >= DUREE_MAX) { // toujours debout : l'équipe avec le plus de vies l'emporte
      this.finie = true; const v = e => this.js.reduce((s, j) => s + (j.equipe === e && j.vivant ? j.vies : 0), 0), m = Math.max(...eq.map(v)); this.gagnantes = eq.filter(e => v(e) === m);
    }
  }

  bouger(j, dt, c) {
    for (const k of ['inv', 'sonne', 'enclume', 'vertige', 'rPousse', 'rAide', 'ecrase', 'gesteT', 'terre', 'lent', 'equilibre', 'totemSur']) j[k] = Math.max(0, j[k] - dt);
    if (j.totemDans > 0 && (j.totemDans -= dt) <= 0 && !j.bulle) j.bulle = 'renfort'; // le totem de l'équipe la plus petite ne se vole pas et revient
    j.dist = this.dist; j.tient = !!c.tient;
    let x = c.x; if (j.vertige > 0) x = -x;
    if (j.agresseur && (j.agresseur.t -= dt) <= 0) j.agresseur = null;
    const libre = j.sonne <= 0 && !j.chute && j.terre <= 0;
    j.tampon = c.sauter ? 0.12 : Math.max(0, j.tampon - dt); j.sursis = j.sol ? 0.08 : Math.max(0, j.sursis - dt);
    j.baisse = libre && c.y > 0.55 && j.sol;
    const v = (j.baisse ? ACCROUPI : COURSE) * (j.enclume > 0 ? 0.6 : 1) * (j.lent > 0 ? 0.3 : 1), k = Math.min(1, dt * (j.sol ? 16 : 10));
    j.vx += ((libre ? x * v : 0) - j.vx) * k; if (libre && Math.abs(x) > 0.3) j.dir = Math.sign(x);
    if (libre && j.lent <= 0 && j.tampon > 0 && j.sursis > 0) { j.vh = SAUT * (j.enclume > 0 ? 0.78 : 1); j.sol = false; j.sursis = 0; j.tampon = 0; j.appui = null; j.coupe = true; this.evt('saut', j); }
    if (!j.sol) {
      if (j.coupe && !c.tient && j.vh > 430) { j.vh = 430; j.coupe = false; } // petit saut si on relâche tôt
      j.vh -= GRAVITE * (c.y > 0.55 && libre ? 1.9 : 1) * dt; if (j.vh < 0) j.coupe = false;
    }
    const traine = j.terre > 0 ? this.vit : j.lent > 0 ? this.vit * 0.55 : 0; // à terre, on recule avec le sol
    j.x = borne(j.x + (j.vx + j.kx - traine) * dt, BORD_G, BORD_D); j.kx *= Math.exp(-dt * 4.5); j.hAvant = j.h; j.h += j.vh * dt; j.pas += dt * (this.vit + j.vx * 0.5) / 200;
    if (j.appui && (j.appui.fini || Math.abs(j.appui.x - j.x) > j.appui.l / 2 + 16)) { j.appui = null; j.sol = false; }
    if (j.appui) { j.h = j.appui.H; j.vh = 0; }
    else if (j.h <= 0) { if (!j.sol && j.vh < -300) this.evt('pose', j); j.h = 0; j.vh = 0; j.sol = true; if (j.chute) this.aTerre(j); }
    else j.sol = false;
    j.veutPousser = c.pousser ? 0.12 : Math.max(0, (j.veutPousser || 0) - dt); if (libre && j.veutPousser > 0 && j.rPousse <= 0) { j.veutPousser = 0; this.pousser(j); }
    if (libre && c.aider && j.rAide <= 0) this.aider(j, c.y > 0.55);
  }

  aTerre(j) { j.chute = false; j.terre = TEMPS_A_TERRE; j.equilibre = 2; j.kx *= 0.3; this.evt('terre', j); }
  /* Retient qui vient de gêner j : si j se blesse juste après, l'adversaire lui vole sa vie */
  viser(j, par) { if (par.equipe !== j.equipe) j.agresseur = { no: par.no, t: TEMPS_VOL }; }

  voisin(j, portee, devant) {
    let m = null, md = portee;
    for (const o of this.js) { if (o === j || !o.vivant || Math.abs(o.h - j.h) > 85 || (devant && o.equilibre > 0)) continue; const dx = o.x - j.x, d = Math.abs(dx) + (devant && dx * j.dir < -8 ? 45 : 0); if (d < md) { md = d; m = o; } }
    return m;
  }
  pousser(j) {
    j.rPousse = 1.5; j.geste = 'pousse'; j.gesteT = 0.22; const o = this.voisin(j, 115, true);
    if (!o) { this.evt('vide', j, { refus: 'Trop loin' }); return; }
    const s = Math.sign(o.x - j.x) || j.dir; j.dir = s; o.kx = s * POUSSEE; o.inv = Math.max(o.inv, 0.6); if (o.cerveau && o.equipe !== j.equipe) o.cerveau.rancune = { equipe: j.equipe, t: this.t + 5 }; o.vh = 340; o.sol = false; o.appui = null; o.coupe = false; o.chute = true; o.sens = s; j.coups++; this.viser(o, j);
    if (o.bulle && o.bulle !== 'renfort' && o.totemSur <= 0 && o.equipe !== j.equipe) { o.bulle = false; j.bulle = true; j.totemSur = 3; this.evt('volTotem', j); }
    this.evt('pousse', o, { sens: s, de: j.no });
  }
  /* Aider : courte échelle, ou don d'une vie si on est baissé */
  aider(j, don) {
    j.geste = 'aide'; j.gesteT = 0.25; const o = this.voisin(j, 120, false);
    if (!o) { j.rAide = 0.3; this.evt('vide', j, { refus: 'Trop loin' }); return; }
    if (don) {
      if (j.equipe > 3) { j.rAide = 0.4; this.evt('vide', j, { refus: 'Chacun pour soi !' }); } // 4 et plus : une équipe par personne
      else if (j.vies > 1 && o.vies < VIES) { j.vies--; o.vies++; j.aides++; j.rAide = 1.5; this.evt('don', o, { de: j.no, dx: j.x, dz: j.z, dh: j.h }); } else { j.rAide = 0.4; this.evt('vide', j, { refus: j.vies > 1 ? 'Déjà 3 vies' : 'C’est ta dernière vie' }); }
      return;
    }
    j.rAide = 1; j.aides++; o.vh = 1500; o.sol = false; o.appui = null; o.coupe = false; o.sonne = 0; o.chute = false; o.terre = 0; o.inv = Math.max(o.inv, 0.35); this.evt('echelle', o, { de: j.no });
  }
  entreJoueurs(dt) {
    const v = this.vivants();
    for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) {
      const a = v[i], b = v[k], dx = b.x - a.x;
      if (Math.abs(dx) < 44) {
        // sauter sur la tête : un adversaire est aplati et ralenti, un coéquipier sert de tremplin si on garde le saut appuyé
        for (const [p, q] of [[a, b], [b, a]]) {
          const rival = p.equipe !== q.equipe; if (!(rival || p.tient) || p.chute || p.vh >= -150 || p.hAvant < q.h + 70 || p.h >= q.h + 86) continue;
          p.vh = rival && !p.tient ? 900 : 1330; p.coupe = false; p.h = q.h + 86; q.ecrase = 0.25;
          if (rival) { q.lent = TEMPS_RALENTI; this.viser(q, p); p.coups++; }
          this.evt('tete', p, { sur: q.no, rival });
        }
        if (Math.abs(a.h - b.h) < 50) { const s = (dx || (i - k)) > 0 ? 1 : -1, f = (44 - Math.abs(dx)) * 3.2 * dt; a.x = borne(a.x - s * f, BORD_G, BORD_D); b.x = borne(b.x + s * f, BORD_G, BORD_D); }
      }
    }
  }
  /* En vue du haut, on évite aussi en passant à côté */
  ecarte() { return false; }
  contacts() {
    for (const j of this.vivants()) for (const a of this.animaux) {
      const b = a.boite(0, this.vit); if (!b || j.x + 15 < b.g || j.x - 15 > b.d || this.ecarte(j, a)) continue;
      const bas = j.h + 5, haut = j.h + (j.baisse ? 46 : 84); if (bas > b.b + b.H || haut < b.b) continue;
      if (j.appui === a) continue;
      if (a.des && (j.vh <= 0 || j.appui) && (j.hAvant >= b.b + b.H - 26 || j.appui)) {
        if (a.des === 'rebond') { j.h = b.b + b.H; j.vh = 1180; j.sol = false; j.appui = null; j.coupe = false; a.ecrase = 0.25; this.evt('rebond', j); }
        else if (!j.appui) { j.appui = a; j.h = b.b + b.H; j.vh = 0; j.sol = true; this.evt('pose', j); }
        continue;
      }
      if (j.inv > 0) continue;
      this.blesser(j, a);
    }
  }
  blesser(j, a) {
    j.chute = false; j.terre = 0; j.inv = 1.9; j.kx = -420; j.sonne = 0.25; j.vh = 480; j.sol = false; j.appui = null; j.coupe = false;
    if (j.bulle) { j.bulle = false; if (j.renfort) j.totemDans = 20; this.evt('eclate', j); return; }
    j.vies--; this.evt('aie', j, { animal: a.type });
    const v = j.agresseur && this.js.find(o => o.no === j.agresseur.no); j.agresseur = null;
    if (v && v.vivant) { v.vols++; const vie = v.vies < VIES; if (vie) v.vies++; else v.bulle = true; this.evt('vol', v, { dx: j.x, dz: j.z, dh: j.h, vie }); }
    if (j.vies <= 0) { j.vivant = false; j.mort = 0; j.cause = a.type; this.evt('mort', j, { animal: a.type }); }
  }
  /* Un joueur éliminé devient un esprit : il vole en haut de l'écran et lâche des os.
     Un os assomme une petite bête ou ralentit un adversaire, sans jamais blesser : il ne décide pas seul de la partie. */
  majEsprit(j, dt, c) {
    j.mort += dt; if (j.mort < 1.6) return; j.tirOs = Math.max(0, (j.tirOs === undefined ? 1 : j.tirOs) - dt);
    j.x = borne(j.x + c.x * 560 * dt, 60, BORD_D); if (Math.abs(c.x) > 0.3) j.dir = Math.sign(c.x);
    if ((c.sauter || c.pousser) && j.tirOs <= 0) { j.tirOs = 2.5; this.os.push({ x: j.x, z: j.z, h: 470, vh: 0, no: j.no, equipe: j.equipe, t: 0 }); this.evt('os', j); }
  }
  majOs(dt) {
    for (const o of this.os) {
      o.t += dt; o.vh -= 1500 * dt; o.h += o.vh * dt; if (o.h < 0) { o.fini = true; continue; }
      const a = this.animaux.find(a => ['compso', 'pachy', 'ptero', 'micro'].includes(a.type) && Math.abs(a.x - o.x) < a.l / 2 + 16 && Math.abs(a.z - o.z) < 50 && Math.abs(a.h + a.H / 2 - o.h) < a.H / 2 + 18);
      if (a) { a.fini = o.fini = true; this.evt('assomme', { x: a.x, z: a.z, h: a.h }); continue; }
      const j = this.vivants().find(j => j.equipe !== o.equipe && j.inv <= 0 && j.equilibre <= 0 && Math.abs(j.x - o.x) < 34 && Math.abs(j.z - o.z) < 38 && o.h > j.h && o.h < j.h + 100);
      if (j) { o.fini = true; j.lent = TEMPS_RALENTI; j.ecrase = 0.2; j.equilibre = 0.7; this.evt('bosse', j); }
    }
    this.os = this.os.filter(o => !o.fini); this.animaux = this.animaux.filter(a => !a.fini);
  }

  /* Le T-rex court derrière le groupe et croque ceux qui se laissent distancer */
  aPortee(j) { return j.x < GUEULE; }
  majRex(dt) {
    if (this.t < T_REX_ARRIVE) return;
    if (this.rex < 0) { this.rex = 0; this.evt('rex'); }
    this.rex = Math.min(1, this.rex + dt * 0.8); this.morsure = Math.max(0, this.morsure - dt);
    let proche = 0;
    for (const j of this.vivants()) {
      if (j.x < 300) proche = Math.max(proche, 1 - (j.x - 45) / 255);
      j.croque = this.aPortee(j) && j.inv <= 0 && this.rex >= 1 ? j.croque + dt : 0;
      if (j.croque > 0.3) { j.croque = 0; this.morsure = 0.35; this.evt('croque', j); this.blesser(j, { type: 'rex' }); j.kx = 1500; j.vh = 900; }
    }
    this.faim = (this.faim || 0) + (proche - (this.faim || 0)) * Math.min(1, dt * 6);
  }
  majCaisses(dt) {
    for (const c of this.caisses) {
      c.t += dt; c.x -= this.vit * 0.62 * dt; if (c.x < -60) c.fini = true;
      const j = this.vivants().find(j => Math.abs(j.x - c.x) < 46 && Math.abs(j.z - c.z) < 50 && j.h + 92 > c.h - 26 && j.h < c.h + 26);
      if (!j) continue;
      c.fini = true; const amis = this.vivants().filter(o => o.equipe === j.equipe), autres = this.vivants().filter(o => o.equipe !== j.equipe); let cibles = [];
      const absent = c.type === 'coeur' && this.js.find(o => !o.vivant && o.equipe === j.equipe && o.mort > 1.6);
      if (absent) { // un cœur ramène d'abord un coéquipier éliminé
        Object.assign(absent, { vivant: true, vies: 1, inv: 2.5, h: 320, vh: 0, vx: 0, kx: 0, sol: false, chute: false, terre: 0, lent: 0, sonne: 0, enclume: 0, vertige: 0, agresseur: null, appui: null, croque: 0, geste: null }); j.aides++; cibles = [absent]; this.evt('retour', absent);
      } else if (c.type === 'coeur') { const o = j.vies < VIES ? j : amis.slice().sort((p, q) => p.vies - q.vies)[0]; if (o.vies < VIES) o.vies++; cibles = [o]; }
      if (c.type === 'bulle') { amis.forEach(o => o.bulle = o.bulle || true); cibles = amis; }
      if (c.type === 'enclume') { autres.forEach(o => o.enclume = 5); cibles = autres; }
      if (c.type === 'vertige') { autres.forEach(o => o.vertige = 4); cibles = autres; }
      this.evt('caisse', j, { type: c.type, cibles: cibles.map(o => o.no) });
    }
    this.caisses = this.caisses.filter(c => !c.fini);
  }

  /* ---------- Robots : ils simulent chaque action possible sur la seconde à venir ---------- */
  danger(j, act) {
    let x = j.x, vx = j.vx + j.kx, h = j.h, vh = j.vh, sol = j.sol, r = j.x + act.x * 120 < 260 ? 0.5 : 0; const c = j.cerveau, pas = 0.05, vmax = j.enclume > 0 ? COURSE * 0.6 : COURSE;
    if (act.saut && sol) { vh = SAUT * (j.enclume > 0 ? 0.78 : 1); sol = false; }
    for (let t = pas; t < 0.95; t += pas) {
      vx += (act.x * (act.bas ? ACCROUPI / COURSE : 1) * vmax - vx) * (sol ? 0.55 : 0.4); x = borne(x + vx * pas, BORD_G, BORD_D);
      if (!sol) { if (act.petit && vh > 430) vh = 430; vh -= GRAVITE * (act.bas ? 1.9 : 1) * pas; h += vh * pas; if (h <= 0) { h = 0; sol = true; } }
      for (const a of this.animaux) {
        if (!c.retard.has(a)) c.retard.set(a, Math.random() > c.adresse ? alea(1.1, 2.4) : 0.15);
        if (a.t < c.retard.get(a) || a.x > 1650) continue;
        const b = a.boite(t, this.vit), b0 = a.boite(t - pas, this.vit); if (!b || x + 24 < b.g || x - 24 > (b0 || b).d) continue; // b0 : voir aussi la bête qui passe déjà au-dessus
        if (h + 2 > b.b + b.H + 4 || h + (act.bas && sol ? 46 : 90) < b.b - 4) continue;
        if (a.des && vh < 0 && h > b.b + b.H - 40) { if (a.des === 'rebond') return r; h = b.b + b.H; vh = 0; continue; }
        return r + 1.4 - t;
      }
    }
    return r;
  }
  penser(j, dt) {
    const c = j.cerveau, cmd = c.cmd; cmd.sauter = cmd.pousser = cmd.aider = false; c.t -= dt; if (c.t > 0) return cmd; c.t = 0.05;
    if (!j.vivant) { cmd.x = Math.sin(this.t * 0.7 + j.no * 2); cmd.sauter = Math.random() < 0.02; return cmd; }
    if (this.t > c.butT) { c.butT = this.t + alea(2, 5); c.but = alea(260, 1050); const k = this.caisses.find(k => k.x < 1500 && k.x > j.x && k.h < 260); if (k && Math.random() < 0.6) c.but = Math.min(1150, k.x - 200); }
    let best = Infinity, m = null;
    for (const a of [{ x: 0 }, { x: 0, bas: 1 }, { x: 0, saut: 1 }, { x: 0, saut: 1, petit: 1 }, { x: 1, saut: 1 }, { x: -1, saut: 1 }, { x: 0.5 }, { x: -0.5 }, { x: 1 }, { x: -1 }]) {
      if (a.saut && !j.sol) continue;
      const caisse = a.saut && this.caisses.some(k => Math.abs(k.x - this.vit * 0.15 - j.x) < 60 && k.h < 270) ? -0.25 : 0;
      const s = this.danger(j, a) * 10 + (a.saut ? 0.2 : 0) + (a.bas ? 0.15 : 0) + (Math.abs(a.x) === 1 ? 0.05 : 0) + Math.abs(borne(j.x + a.x * 80, 0, 1600) - c.but) / 900 + caisse; if (s < best) { best = s; m = a; }
    }
    if (Math.abs(j.x - c.but) < 60 && m.x && !m.saut && best < 1) m = { x: 0 };
    cmd.x = j.vertige > 0 && Math.random() < 0.85 ? -m.x : m.x; cmd.y = m.bas ? 1 : 0; cmd.sauter = !!m.saut; cmd.tient = !m.petit;
    const cible = c.rancune && c.rancune.t > this.t && j.rPousse <= 0 && best < 5 && this.voisin(j, 110, true); // un robot poussé rend la pareille
    if (cible && cible.equipe === c.rancune.equipe && Math.random() < 0.6) cmd.pousser = true;
    else if (best < 2 && Math.random() < 0.05) {
      const o = this.voisin(j, 110, true);
      if (o && o.equipe !== j.equipe) cmd.pousser = Math.random() < 0.2; // les robots restent raisonnables
      else if (o && j.vies === VIES && o.vies === 1) { cmd.aider = true; cmd.y = 1; }
      else if (o && this.caisses.some(k => Math.abs(k.x - o.x - 60) < 90)) cmd.aider = true;
    }
    return cmd;
  }
}

/* ---------- Une partie : une ou plusieurs courses ---------- */
class Partie {
  constructor(joueurs, courses, haut) { this.haut = !!haut; this.joueurs = joueurs; this.courses = courses; this.no = 0; this.points = {}; this.record = 0; this.stats = {}; for (const j of joueurs) { this.points[j.equipe] = 0; this.stats[j.no] = { aides: 0, coups: 0, vols: 0, dist: 0 }; } this.coop = Object.keys(this.points).length === 1; }
  suivante() { this.no++; return new (this.haut ? CourseHaut : Course)(this.joueurs); }
  cloturer(c) {
    for (const e of c.gagnantes) this.points[e]++;
    for (const j of c.js) { const s = this.stats[j.no]; s.aides += j.aides; s.coups += j.coups; s.vols += j.vols; s.dist += j.dist; }
    this.record = Math.max(this.record, Math.round(c.dist)); return this.no >= this.courses;
  }
  gagnantes() { const m = Math.max(...Object.values(this.points)); return Object.keys(this.points).map(Number).filter(e => this.points[e] === m); }
}
