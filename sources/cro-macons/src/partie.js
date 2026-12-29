/* Règles du jeu, sans affichage ni son : une cabane à finir ensemble avant l'orage, ou une cabane par camp et la première finie gagne.
   Avance par pas de 1/60 s et publie ce qui se passe dans « evts ». */
(function (racine) {
  'use strict';
  const { BASE, DECOS, RECETTES, dansRect } = racine.Carte;
  const R = 20, DEMI = 52;       // rayon d'un personnage ; demi-longueur d'un tronc
  const REGLES = {
    duree: 600, orage: 90, vitesse: 235, charge: 205, duo: 175, recolte: 1.1, prise: 62, portee: 56,
    lancer: 520, elan: 0.22, vitesseElan: 640, recharge: 0.9,
    chute: 0.85, repit: 2.5, jete: 470, porteCopain: 165, debat: 5, tenue: 2, solo: 20, garde: 1, traits: 10, hisses: 5, synchro: 0.4,
    arrache: 1.5, alarme: 14,
    etoiles: [420, 510]          // 3 étoiles sous 7 min, 2 sous 8 min 30
  };
  // Quantités de base selon le nombre de joueurs, pour des parties de 5 à 10 minutes.
  const QUANTITES = {
    2: { poteau: 4, planche: 6, mur: [5, 2], toit: [5, 2], deco: 5 },
    3: { poteau: 4, planche: 8, mur: [5, 3], toit: [5, 3], deco: 6 },
    4: { poteau: 6, planche: 12, mur: [7, 3], toit: [6, 3], deco: 7 },
    5: { poteau: 7, planche: 16, mur: [8, 3], toit: [7, 3], deco: 8 },
    6: { poteau: 8, planche: 18, mur: [8, 4], toit: [8, 3], deco: 8 },
    7: { poteau: 8, planche: 20, mur: [9, 4], toit: [8, 4], deco: 8 },
    8: { poteau: 10, planche: 22, mur: [10, 4], toit: [9, 4], deco: 8 }
  };
  // Une cabane par camp : quantités selon la taille de l'équipe, pour que 1 contre 3 reste jouable.
  const DUEL = {
    1: { poteau: 4, planche: 6, mur: [5, 2], toit: [5, 2], deco: 3 },
    2: { poteau: 6, planche: 12, mur: [5, 3], toit: [5, 3], deco: 6 },
    3: { poteau: 8, planche: 18, mur: [7, 3], toit: [7, 3], deco: 8 },
    4: { poteau: 8, planche: 22, mur: [8, 4], toit: [7, 4], deco: 8 },
    5: { poteau: 10, planche: 24, mur: [9, 4], toit: [8, 4], deco: 8 },
    6: { poteau: 10, planche: 26, mur: [10, 4], toit: [9, 4], deco: 8 },
    7: { poteau: 12, planche: 28, mur: [11, 4], toit: [10, 4], deco: 8 }
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* Un camp : son équipe, sa cabane et où elle en est. */
  class Camp {
    constructor(p, i, taille, cabane, versus) {
      this.p = p; this.i = i; this.taille = taille; this.cabane = cabane; this.site = p.carte.sites[i];
      const q = versus ? DUEL[Math.min(7, taille)] : QUANTITES[Math.max(2, Math.min(8, taille))], r = versus ? {} : RECETTES[cabane] || {}; // les uns contre les autres : mêmes quantités pour tous
      // À plus de quatre cabanes, elles ne sont pas toutes aussi près de la réserve et de l'enclos : les mieux placées demandent un peu plus.
      const s0 = this.site, large = versus && p.carte.sites.length > 4, bord = large && Math.abs(s0.x - p.carte.L / 2) > 500, pres = large && !bord && s0.y < p.carte.H / 2;
      const g = c => [Math.max(3, q[c][0] + (r[c] || 0) + (pres && c === 'mur' ? 1 : 0) - (bord && c === 'toit' ? 1 : 0)), q[c][1]];
      this.grilles = { mur: g('mur'), toit: g('toit') };
      const n = g => g[0] * g[1];
      this.etapes = [
        { nom: 'Fondations', besoins: { poteau: q.poteau + (r.poteau || 0), planche: q.planche + (r.planche || 0) } },
        { nom: 'Murs', besoins: { mur: n(this.grilles.mur), porte: 1, fenetre: 2 } },
        { nom: 'Toit', besoins: { toit: n(this.grilles.toit) } },
        { nom: 'Oh hisse !', besoins: { hisse: REGLES.hisses } },
        { nom: 'Décoration', besoins: { deco: q.deco } }
      ];
      // Étoiles : une recette plus longue laisse plus de temps.
      const charge = (a, b, m, t) => (a + b / 2) * 2 + m + t, k = charge(q.poteau + (r.poteau || 0), q.planche + (r.planche || 0), n(this.grilles.mur), n(this.grilles.toit)) / charge(q.poteau, q.planche, n(q.mur), n(q.toit));
      this.seuils = REGLES.etoiles.map(s => s * Math.max(0.9, Math.min(1.12, k)));
      this.etape = 0;
      this.fait = { poteau: [], planche: [], mur: [], porte: [], fenetre: [], toit: [], hisse: [], deco: [] };
      this.appuis = [-9, -9]; this.tire = 0; this.cadeau = 0; this.allege = false; this.secousse = 0; this.alarme = 0; this.fini = false;
      if (bord) { // et les plus éloignées ont des fondations déjà commencées
        this.fait.poteau.push('tronc', 'tronc'); this.fait.planche.push('planche', 'planche'); }
      const s = this.site; this.cordes = [0, 1].map(k => ({ x: s.x + (k ? 1 : -1) * (BASE.l / 2 + 40), y: s.y + 20 }));
    }
    reste(cat) { return !cat ? 0 : (this.etapes[this.etape].besoins[cat] || 0) - (this.fait[cat] || []).length; }
    categorie(o) { // à quoi peut servir cet objet maintenant ?
      const c = o.cat === 'materiau' ? (this.etape === 1 ? 'mur' : this.etape === 2 ? 'toit' : null) : o.cat;
      if (this.p.versus && c === 'deco' && this.fait.deco.includes(o.nom)) return null; // jamais deux fois la même
      return c && this.reste(c) > 0 ? c : null;
    }
    dist(p) { const s = this.site; return Math.hypot(Math.max(0, Math.abs(p.x - s.x) - s.l / 2), Math.max(0, Math.abs(p.y - s.y) - s.h / 2)); }
    avancement() { // de 0 à 1, pour l'affichage et pour départager à la fin du temps
      if (this.fini) return 1;
      const poids = { poteau: 2.5, planche: 1.3, porte: 2, fenetre: 2, hisse: 0.6, deco: 1.5 }; let a = 0, b = 0;
      for (const e of this.etapes) for (const c in e.besoins) { const k = poids[c] || 1; b += e.besoins[c] * k; a += Math.min(e.besoins[c], this.fait[c].length) * k; }
      return a / b;
    }
    arrachable() { return this.fini ? null : [['planche'], ['mur'], ['toit'], [], []][this.etape].find(c => this.fait[c].length) || null; } // ce qu'un voleur peut démonter
  }

  class Partie {
    /* equipes[i] = numéro du camp du joueur i ; sans lui, tout le monde construit la même cabane. */
    constructor({ carte, cabane, joueurs, equipes }) {
      this.carte = carte;
      this.rnd = racine.Carte.hasard(Math.floor(carte.rnd() * 1e9));
      const nb = joueurs, eq = Array.from({ length: nb }, (_, i) => equipes ? equipes[i] : 0), nc = Math.max(...eq) + 1;
      this.versus = nc > 1;
      this.camps = Array.from({ length: nc }, (_, i) => new Camp(this, i, eq.filter(e => e === i).length, Array.isArray(cabane) ? cabane[i % cabane.length] : cabane, this.versus));
      this.gagnant = -1;
      this.t = 0;
      this.temps = REGLES.duree;
      this.finie = false; this.gagne = false;
      this.evts = [];
      this.objets = []; this.num = 0;
      this.troncs = []; this.repousseTronc = 0;
      this.scies = carte.scies.map(s => ({ x: s.x, y: s.y, tronc: false, traits: 0, dernier: -1, places: [0, 1].map(k => ({ x: s.x + (k ? 78 : -78), y: s.y + 4 })) }));
      this.ouvert = false;
      this.enferme = 0; this.sortie = false; this.attentePlaque = 0; this.coince = 0; this.tic = 11;
      const d = carte.decor; this.regle = { voleur: d === 'foret' ? 0.5 : 1, banane: d === 'plage' ? 0.4 : 1, mammouth: d === 'canyon' ? 0.55 : 1, frein: d === 'banquise' ? 0.02 : 0.000004, jete: d === 'grotte' ? 1.4 : 1 };
      this.voleur = null; this.prochainVoleur = carte.decor === 'foret' ? 28 : 45;
      this.mammouth = null; this.prochainMammouth = carte.decor === 'canyon' ? 32 : 55; this.prochaineBanane = 12;
      const rang = eq.map((e, i) => eq.slice(0, i).filter(f => f === e).length);
      this.joueurs = eq.map((e, i) => { const camp = this.camps[e], s = camp.site, p = { x: s.x + (rang[i] - (camp.taille - 1) / 2) * 62, y: Math.min(carte.bord.b, s.y + 58) }; return {
        i, camp, x: p.x, y: p.y, vx: 0, vy: 0, dx: 0, dy: 1, porte: null, tronc: null, bout: 0,
        poste: null, cote: 0, scie: null, recolte: 0, source: null, elan: 0, recharge: 0, etourdi: 0, tient: null, tenuPar: null, debat: 0, tenue: 0, air: false, z: 0, vz: 0, jetePar: -1, invul: 0, avant: {}, pas: 0,
        pieces: 0, vols: 0, duos: 0, farces: 0, plumes: 0, turbo: 0, seul: 0, immobile: 0, garde: 0
      }; });
      if (carte.echelle > 1) for (const j of this.joueurs) if (j.camp.taille > 4) this.degager(j); // une longue rangée peut déborder sur un obstacle
      this.maxTroncs = nc + (this.versus ? 1 : nb > 4 ? 2 : 1) + (this.versus && nb > 4 && nc < 4 ? 1 : 0);
      for (let k = 0; k < this.maxTroncs; k++) this.ajouterTronc();
    }

    evt(t, d) { this.evts.push(Object.assign({ t }, d)); }
    reste(cat, camp) { return (camp || this.camps[0]).reste(cat); }
    categorie(o, camp) { return (camp || this.camps[0]).categorie(o); }
    // Planches encore à scier, une fois comptées celles déjà prêtes.
    planchesManquantes(camp) {
      const c = camp || this.camps[0], pres = o => !this.versus || this.scies.some(s => dist(s, c.site) < 520 * this.carte.echelle && dist(s, o) < 220);
      const enCours = this.objets.filter(o => o.cat === 'planche' && pres(o)).length + this.joueurs.filter(j => j.camp === c && j.porte && j.porte.cat === 'planche').length;
      return Math.max(0, c.reste('planche') - enCours - this.scies.filter(s => s.tronc && pres(s)).length * 2);
    }
    distSite(p, camp) { return camp ? camp.dist(p) : Math.min(...this.camps.map(c => c.dist(p))); }
    passe(x, y, r) { return this.carte.passe(x, y, r, this.ouvert); }

    objet(cat, nom, x, y, o) {
      const p = Object.assign({ id: ++this.num, cat, nom, x, y, z: 0, vx: 0, vy: 0, vz: 0, vol: false, lanceur: -1, rot: 0, age: 0 }, o);
      this.objets.push(p);
      return p;
    }
    ajouterTronc() {
      const p = this.carte.parc, rangs = this.versus ? [0, -52, 52, -26, 26] : [-26, 26, -78, 78], cols = this.camps.length > 4 ? [-62, 62] : [0];
      const places = rangs.flatMap(y => cols.map(x => ({ x: p.x + x, y: p.y + y })));
      const q = places.find(k => !this.troncs.some(t => Math.abs(t.y - k.y) < 30 && Math.abs(t.x - k.x) < 80)) || places[0];
      this.troncs.push({ id: ++this.num, x: q.x, y: q.y, a: 0, porteurs: [null, null], tension: 0 });
    }
    bouts(t) { return [-1, 1].map(s => ({ x: t.x + Math.cos(t.a) * DEMI * s, y: t.y + Math.sin(t.a) * DEMI * s })); }

    ajouter(cat, nom, j, camp) {
      camp.fait[cat].push(nom);
      camp.secousse = 0.25;
      this.evt('pose', { cat, nom, j: j ? j.i : -1, camp: camp.i });
      this.verifier(camp);
    }

    verifier(c) {
      const b = c.etapes[c.etape].besoins;
      if (Object.keys(b).some(k => c.fait[k].length < b[k])) return;
      this.evt('etape', { n: c.etape, camp: c.i });
      for (const j of this.joueurs) if (!this.versus || j.camp === c && j.poste === 'corde') j.poste = null;
      if (c.etape === c.etapes.length - 1) {
        c.fini = true; this.finie = this.gagne = true; this.gagnant = c.i;
        this.etoiles = this.versus ? 0 : this.t < c.seuils[0] ? 3 : this.t < c.seuils[1] ? 2 : 1;
        this.evt('gagne', { camp: c.i });
        return;
      }
      if (!this.versus) this.adapter(c);
      c.etape++;
      if (c.etape === 1) {
        if (this.camps.every(k => k.etape > 0)) { // plus personne n'a besoin de troncs
          for (const j of this.joueurs) { j.tronc = null; if (j.poste === 'scie') j.poste = null; if (j.porte && j.porte.cat === 'planche') j.porte = null; }
          this.troncs = []; this.objets = this.objets.filter(o => o.cat !== 'planche'); for (const s of this.scies) s.tronc = false;
        }
        const e = this.carte.enclos;
        if (this.camps.length > 4) { const u = e.x + (c.i % 4 - 1.5) * 62, v = e.y + (c.i > 3 ? 34 : -34); this.objet('porte', 'porte', u, v); this.objet('fenetre', 'fenetre', u - 21, v + 22); this.objet('fenetre', 'fenetre', u + 21, v + 22); }
        else { const k = this.versus ? (c.i % 2 ? 34 : -34) : 0, d = this.versus ? (c.i > 1 ? 24 : 0) : 0; // chaque camp a droit à sa porte et à ses deux fenêtres, mais tout est mélangé
        this.objet('porte', 'porte', e.x + d, e.y + k); this.objet('fenetre', 'fenetre', e.x - 72 + d, e.y + k); this.objet('fenetre', 'fenetre', e.x + 72 - d, e.y + k); }
      }
      if (c.etape === 2) for (const m = this.carte.sources; c.cadeau > 0; c.cadeau--) c.fait.toit.push(m[Math.floor(this.rnd() * m.length)].materiau);
      if (c.etape === 4) this.semerDecos();
    }

    // La suite s'adapte au rythme de l'équipe, pour finir entre 5 et 10 minutes.
    adapter(c) {
      const ajuster = (cat, k) => { const g = c.grilles[cat]; g[0] = Math.max(3, g[0] + k); c.etapes[cat === 'mur' ? 1 : 2].besoins[cat] = g[0] * g[1]; };
      if (c.etape === 0) {
        const b = c.etapes[0].besoins, r = this.t / ((b.poteau + b.planche / 2) * [18, 16, 10.7, 9, 8, 7, 6.2][Math.max(0, Math.min(6, this.joueurs.length - 2))]);
        if (r < 0.75) { ajuster('mur', 2); ajuster('toit', 3); } else if (r < 0.95) { ajuster('mur', 1); ajuster('toit', 2); } else if (r > 1.4) { ajuster('mur', -2); ajuster('toit', -2); } else if (r > 1.2) { ajuster('mur', -1); ajuster('toit', -1); }
      } else if (c.etape === 1) {
        if (this.t < 180) ajuster('toit', 2); else if (this.t < 240) ajuster('toit', 1); else if (this.t > 360) { ajuster('toit', -2); this.alleger(c); }
      } else if (c.etape === 3 && this.t < 285) c.etapes[4].besoins.deco = Math.min(DECOS.length, c.etapes[4].besoins.deco + (this.t < 255 ? 2 : 1));
    }
    alleger(c) {
      if (c.allege) return;
      c.allege = true; c.cadeau = 2; c.etapes[3].besoins.hisse -= 2; c.etapes[4].besoins.deco -= 2; this.evt('allege', {});
    }

    semerDecos() { // plus de décorations que nécessaire : on choisit celles qu'on préfère
      const sac = DECOS.slice();
      while (sac.length) {
        const nom = sac.splice(Math.floor(this.rnd() * sac.length), 1)[0];
        for (let k = 0; k < 200; k++) {
          const E = this.carte.echelle, x = (80 + this.rnd() * 1440) * E, y = (200 + this.rnd() * 640) * E;
          if (this.distSite({ x, y }) > (k < 100 ? 380 : 200) && this.carte.passe(x, y, 26, false) && this.carte.accessible(x, y) &&
            !dansRect(x, y, this.carte.enclos, 10) && this.objets.every(o => dist(o, { x, y }) > (this.versus ? 70 : 120))) {
            this.objet('deco', nom, x, y, { z: 300, vol: true });
            break;
          }
        }
      }
    }

    // ---------- objets ----------
    majObjets(dt) {
      for (const o of this.objets.slice()) {
        o.age += dt;
        if (!o.vol) continue;
        o.x = Math.max(this.carte.bord.g, Math.min(this.carte.bord.d, o.x + o.vx * dt));
        o.y = Math.max(this.carte.bord.h, Math.min(this.carte.bord.b, o.y + o.vy * dt));
        o.vz -= 900 * dt; o.z += o.vz * dt; o.rot += dt * 8;
        const l = o.lanceur >= 0 ? this.joueurs[o.lanceur] : null;
        if (l && o.z < 75) {
          if (o.cat === 'banane') {
            const v = this.joueurs.find(j => j !== l && !j.air && j.tenuPar === null && dist(j, o) < 38);
            if (v && this.tomber(v, 0.8, o.vx * 0.4, o.vy * 0.4, l.i)) { this.objets.splice(this.objets.indexOf(o), 1); this.evt('banane', { x: o.x, y: o.y, j: v.i }); continue; }
          }
          // Lancer réussi directement sur le chantier
          if (l.camp.dist(o) < 16 && l.camp.categorie(o)) {
            this.objets.splice(this.objets.indexOf(o), 1);
            this.livrer(o, l, true);
            continue;
          }
          const q = this.joueurs.find(j => j !== l && !j.porte && !j.tronc && !j.poste && !j.tient && !j.air && j.tenuPar === null && j.etourdi <= 0 && o.cat !== 'banane' && dist(j, o) < 40);
          if (q) {
            this.objets.splice(this.objets.indexOf(o), 1);
            this.mettreEnMain(q, o);
            this.evt('passe', { x: q.x, y: q.y, j: q.i, rival: q.camp !== l.camp });
            continue;
          }
        }
        if (o.z <= 0) {
          o.z = 0; o.vol = false; o.vx = o.vy = 0; o.rot = 0; o.lanceur = -1;
          const eau = this.carte.bordEau(o.x, o.y) < 6 && !this.carte.surPont(o.x, o.y, 0);
          if (eau) this.evt('plouf', { x: o.x, y: o.y });
          if (eau || !this.passe(o.x, o.y, 12) || !this.carte.accessible(o.x, o.y)) Object.assign(o, this.carte.refuge(o.x, o.y));
          if (!eau) this.evt('atterrit', { x: o.x, y: o.y });
        }
      }
      // Les matériaux oubliés finissent par disparaître.
      this.objets = this.objets.filter(o => o.cat !== 'materiau' || o.age < 60);
    }

    mettreEnMain(j, o) { Object.assign(o, { vol: false, z: 0, vx: 0, vy: 0, rot: 0, lanceur: -1, age: 0 }); j.porte = o; j.recolte = 0; }

    livrer(o, j, panier) {
      const cat = j.camp.categorie(o);
      j.pieces += o.cat === 'materiau' || o.cat === 'planche' ? 1 : 2;
      if (panier) this.evt('panier', { x: o.x, y: o.y, j: j.i });
      this.ajouter(cat, o.nom, j, j.camp);
    }

    lancer(j) {
      const o = j.porte, s = j.camp.site;
      j.porte = null;
      let a = Math.atan2(j.dy, j.dx);
      if (j.camp.categorie(o) && dist(j, s) < 330) { // petite aide à la visée
        const b = Math.atan2(s.y - j.y, s.x - j.x), e = Math.atan2(Math.sin(b - a), Math.cos(b - a));
        if (Math.abs(e) < 0.5) a = b;
      }
      const v = REGLES.lancer;
      this.objets.push(Object.assign(o, { x: j.x, y: j.y, z: 42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 210, vol: true, lanceur: j.i, age: 0 }));
      if (o.cat === 'banane') o.de = j.i;
      this.evt('lance', { x: j.x, y: j.y, j: j.i });
    }

    // ---------- troncs portés à deux ----------
    lacherTronc(t, glisse) {
      for (const j of t.porteurs) if (j) { j.tronc = null; if (glisse) { j.etourdi = 0.35; } }
      t.porteurs = [null, null]; t.tension = 0;
      this.evt(glisse ? 'glisse' : 'depose', { x: t.x, y: t.y });
    }

    majTroncs(dt, entrees) {
      if (this.troncs.length < this.maxTroncs && (this.repousseTronc += dt) > 4 && this.camps.some(c => c.etape === 0)) { this.repousseTronc = 0; this.ajouterTronc(); }
      for (const t of this.troncs.slice()) {
        const [p, q] = t.porteurs;
        if (!p && !q) continue;
        const lire = j => { const e = j && entrees[j.i]; return e ? { x: e.x, y: e.y } : { x: 0, y: 0 }; };
        const u = { x: Math.cos(t.a), y: Math.sin(t.a) }, n = { x: -u.y, y: u.x };
        const solo = !(p && q) && this.peutSolo(p || q);
        const v = p && q ? REGLES.duo : solo ? REGLES.duo * (this.versus ? 1.25 : 2 / 3) : 22; // seul, on ne fait que le traîner
        const a = lire(p), b = lire(q);
        const ecart = { x: (b.x - a.x) * v, y: (b.y - a.y) * v };
        const vx = (a.x + b.x) / 2 * v, vy = (a.y + b.y) / 2 * v;
        const w = (ecart.x * n.x + ecart.y * n.y) / (2 * DEMI);
        const essai = (x, y, ang) => {
          const f = { x, y, a: ang };
          return this.passe(x, y, 14) && this.bouts(f).every(e => this.passe(e.x, e.y, 14));
        };
        const x = t.x + vx * dt, y = t.y + vy * dt, na = t.a + w * dt;
        const bouge = Math.hypot(vx, vy);
        if (essai(x, y, na)) { t.x = x; t.y = y; t.a = na; }
        else if (essai(x, y, t.a)) { t.x = x; t.y = y; }
        else if (Math.abs(vx) > 25 && essai(x, t.y, t.a)) t.x = x;
        else if (Math.abs(vy) > 25 && essai(t.x, y, t.a)) t.y = y;
        else if (Math.abs(w) > 0.1 && essai(t.x, t.y, na)) t.a = na;
        else for (const s of [1, -1]) { // coincé : on aide à pivoter
          const c = t.a + s * dt * 1.6;
          if (bouge > 60 && essai(t.x, t.y, c)) { t.a = c; break; }
        }
        // Tirer chacun de son côté fait glisser le tronc.
        if (p && q) {
          const tire = Math.abs(ecart.x * u.x + ecart.y * u.y) / v;
          t.tension = tire > 1.35 ? t.tension + dt : Math.max(0, t.tension - dt * 2);
        }
        this.bouts(t).forEach((e, k) => {
          const j = t.porteurs[k];
          if (!j) return;
          j.pas += Math.hypot(e.x - j.x, e.y - j.y);
          j.vx = j.vy = 0; j.x = e.x; j.y = e.y;
          const i = entrees[j.i]; if (i && Math.hypot(i.x, i.y) > 0.3) { const d = Math.hypot(i.x, i.y); j.dx = i.x / d; j.dy = i.y / d; }
        });
        if (t.tension > 0.45) { this.lacherTronc(t, true); continue; }
        if ((!p || !q) && !solo) continue;
        const eux = [p, q].filter(Boolean), fini = () => {
          this.troncs.splice(this.troncs.indexOf(t), 1);
          for (const j of eux) { j.tronc = null; if (!solo) j.duos++; j.pieces++; }
          if (!solo) this.evt('duo', { x: t.x, y: t.y, j: eux.map(j => j.i) });
        };
        const but = eux.map(j => j.camp).find(c => c.reste('poteau') > 0 && c.dist(t) < 95);
        const scie = this.scies.find(s => !s.tronc && dist(t, s) < 105);
        if (scie && (this.versus ? this.camps.some(c => c.reste('planche') > 0) : this.planchesManquantes() > 0)) {
          fini(); scie.tronc = true; scie.traits = 0; scie.dernier = -1;
          for (const j of eux) this.degager(j);
          this.evt('surScie', { x: scie.x, y: scie.y });
        } else if (but) {
          fini(); for (const j of eux) this.degager(j);
          this.ajouter('poteau', 'tronc', null, but);
        }
      }
    }

    degager(j) { if (!this.passe(j.x, j.y, R - 2)) Object.assign(j, this.carte.refuge(j.x, j.y)); }
    // Après une longue attente sans aide, on a le droit de faire seul, bien plus lentement, une tâche à deux.
    // Les uns contre les autres, un camp d'une seule personne n'attend jamais, et une équipe attend moins.
    peutSolo(j) { return j.seul >= (this.versus ? (j.camp.taille === 1 ? 0 : 6) : REGLES.solo); }

    // ---------- postes à deux : scie et cordes ----------
    // La scie sert à tous, même à scier avec un rival ; les cordes seulement à leur camp.
    postes(camp) {
      const l = this.scies.filter(s => s.tronc).map(s => ({ type: 'scie', scie: s, places: s.places }));
      for (const c of this.camps) if ((!camp || c === camp) && c.reste('hisse') > 0) l.push({ type: 'corde', scie: null, camp: c, places: c.cordes });
      return l;
    }
    placeLibre(j) {
      let m = null, dm = 58;
      for (const p of this.postes(j.camp)) p.places.forEach((c, k) => {
        const d = dist(c, j);
        if (d < dm && !this.occupant(p, k)) { dm = d; m = { type: p.type, scie: p.scie, cote: k, x: c.x, y: c.y }; }
      });
      return m;
    }
    occupant(p, k) { return this.joueurs.find(q => q.poste === p.type && q.cote === k && (p.type === 'scie' ? q.scie === p.scie : q.camp === p.camp)); }
    voisin(j) { return this.joueurs.find(q => q !== j && q.poste === j.poste && q.cote === 1 - j.cote && (j.poste === 'scie' ? q.scie === j.scie : q.camp === j.camp)); } // celui d'en face, au même poste

    actionPoste(j) {
      const autre = this.voisin(j), camp = j.camp, vite = this.versus;
      const solo = !autre && this.peutSolo(j);
      if (solo) { if (this.t - (j.effort || -9) < (vite ? 0.3 : 0.5)) return; j.effort = this.t; } // seul, chaque effort prend du temps
      if (!autre && !solo) { this.evt('seul', { x: j.x, y: j.y, j: j.i }); return; }
      if (j.poste === 'scie') {
        const c = j.scie;
        if (autre && c.dernier === j.cote) { this.evt('rate', { x: j.x, y: j.y, j: j.i }); return; }
        c.dernier = solo ? (c.dernier === 0 ? 1 : 0) : j.cote; c.traits += solo ? (vite ? 0.5 : 1 / 3) : 1;
        c.duo = c.traits <= 1 ? !!autre : c.duo && !!autre;
        this.evt('scie', { x: c.x, y: c.y });
        if (c.traits > REGLES.traits - 0.01) {
          c.tronc = false;
          for (const q of [j, autre]) if (q) { q.poste = null; if (autre) q.duos++; q.pieces++; }
          const n = vite && autre && c.duo ? 3 : 2; // scier à deux du début à la fin donne une planche de plus : à qui la troisième ?
          for (let k = 0; k < n; k++) this.objet('planche', 'planche', c.x + (k - (n - 1) / 2) * (n > 2 ? 56 : 68), c.y + 20, { z: 30, vz: 160 + (n > 2 && k === 1 ? 110 : 0), vy: 90, vol: true });
          if (n > 2) this.evt('troisieme', { x: c.x, y: c.y });
          else if (autre) this.evt('duo', { x: c.x, y: c.y, j: [j.i, autre.i] });
        }
      } else if (solo) {
        this.evt('tire', { x: j.x, y: j.y, j: j.i });
        if ((camp.tire += vite ? 1 / 2 : 1 / 3) > 0.99) { camp.tire = 0; this.evt('hisse', { camp: camp.i }); this.ajouter('hisse', 'hisse', null, camp); }
      } else {
        camp.appuis[j.cote] = this.t;
        const e = Math.abs(camp.appuis[0] - camp.appuis[1]);
        if (e <= REGLES.synchro) {
          camp.appuis = [-9, -9];
          j.duos++; autre.duos++;
          this.evt('hisse', { camp: camp.i });
          this.ajouter('hisse', 'hisse', null, camp);
        }
      }
    }

    // Démonter une pièce de la cabane d'en face : il faut rester appuyé, et l'alarme laisse ensuite un répit.
    arracher(j, c) {
      const cat = c.arrachable(); if (!cat) return;
      const nom = c.fait[cat].pop(); c.alarme = REGLES.alarme; c.secousse = 0.25;
      this.mettreEnMain(j, { id: ++this.num, cat: cat === 'planche' ? 'planche' : 'materiau', nom, x: j.x, y: j.y });
      j.vols++; const v = this.joueurs.find(q => q.camp === c); if (v) { this.plume(j, v); for (const q of this.joueurs) if (q.camp === c) q.rancune = j.i; }
      this.evt('arrache', { x: c.site.x, y: c.site.y, j: j.i, camp: c.i });
    }

    // ---------- bousculades ----------
    // Chaque farce rapporte une plume ; trois plumes donnent des ailes pendant 8 secondes.
    // La même victime n'en redonne pas avant 5 secondes.
    plume(j, victime) {
      const v = j.victimes = j.victimes || {};
      if (this.t - (v[victime.i] === undefined ? -9 : v[victime.i]) < 5 || j.turbo > 0) return;
      v[victime.i] = this.t;
      if (++j.plumes < 3) this.evt('plume', { x: j.x, y: j.y, j: j.i, n: j.plumes });
      else { j.plumes = 0; j.turbo = 8; this.evt('turbo', { x: j.x, y: j.y, j: j.i }); }
    }
    /* Met un joueur par terre : il lâche tout ce qu'il tient. par = numéro du farceur, ou -1. */
    tomber(j, duree, vx, vy, par, force) {
      if ((j.invul > 0 || j.etourdi > 0) && !force) return false;
      if (j.tronc) this.lacherTronc(j.tronc, false);
      j.poste = null; j.recolte = 0; j.elan = 0;
      if (j.tient) this.reposer(j);
      if (j.tenuPar !== null) this.liberer(j);
      if (j.porte) {
        const o = j.porte, a = this.rnd() * 6.283; j.porte = null;
        this.objets.push(Object.assign(o, { x: j.x, y: j.y, z: 44, vx: Math.cos(a) * 170 + vx * 0.3, vy: Math.sin(a) * 170 + vy * 0.3, vz: 260, vol: true, lanceur: -1, age: 0 }));
      }
      j.etourdi = duree; j.invul = duree + REGLES.repit; j.vx = vx; j.vy = vy;
      if (par >= 0 && par !== j.i) { this.joueurs[par].farces++; this.plume(this.joueurs[par], j); j.rancune = par; }
      this.evt('tombe', { x: j.x, y: j.y, j: j.i, par });
      return true;
    }
    liberer(j) { const p = this.joueurs[j.tenuPar]; if (p) p.tient = null; j.tenuPar = null; j.debat = 0; }
    reposer(p) { // repose doucement le copain porté
      const q = p.tient; this.liberer(q);
      q.x = p.x; q.y = p.y; this.degager(q); q.invul = Math.max(q.invul, REGLES.repit);
    }
    copainProche(j) {
      let m = null, dm = 58;
      for (const q of this.joueurs) {
        if (q === j || q.tenuPar !== null || q.tient || q.air || q.tronc) continue;
        const d = Math.hypot(q.x - j.x - j.dx * 16, q.y - j.y - j.dy * 16) + (this.versus && q.camp === j.camp ? 22 : 0); // un rival passe avant un équipier
        if (d < dm) { dm = d; m = q; }
      }
      return m;
    }
    attraper(j) {
      const q = this.copainProche(j);
      if (!q) return;
      if (q.porte && !j.porte && q.garde > 0) return;
      if (q.porte && !j.porte) { // les mains pleines : on lui chipe son objet
        const o = q.porte; q.porte = null; this.mettreEnMain(j, o); j.vols++; j.garde = REGLES.garde; this.plume(j, q); q.rancune = j.i;
        this.evt('vol', { x: q.x, y: q.y, j: j.i, de: q.i });
      } else if (!j.porte && q.invul <= 0) {
        q.poste = null; q.recolte = 0; q.elan = 0; q.etourdi = 0;
        q.tenuPar = j.i; q.debat = 0; q.tenue = 0; j.tient = q; q.rancune = j.i;
        this.evt('souleve', { x: j.x, y: j.y, j: j.i, de: q.i });
      }
    }
    jeter(j) {
      const q = j.tient, v = REGLES.jete * this.regle.jete; this.liberer(q);
      Object.assign(q, { x: j.x, y: j.y, z: 46, vz: 340, vx: j.dx * v, vy: j.dy * v, air: true, jetePar: j.i });
      this.evt('jete', { x: j.x, y: j.y, j: j.i, de: q.i });
    }
    majAir(j, dt) { // copain lancé : il survole l'eau, les barrières et les cailloux
      j.x = Math.max(this.carte.bord.g, Math.min(this.carte.bord.d, j.x + j.vx * dt)); j.y = Math.max(this.carte.bord.h, Math.min(this.carte.bord.b, j.y + j.vy * dt));
      j.vz -= 900 * dt; j.z += j.vz * dt;
      if (j.z < 50) for (const q of this.joueurs) if (q !== j && q.i !== j.jetePar && !q.air && dist(q, j) < 40) this.tomber(q, REGLES.chute, j.vx * 0.5, j.vy * 0.5, j.jetePar);
      if (j.z > 0) return;
      j.z = 0; j.air = false;
      this.mouiller(j, 0.55, j.jetePar);
    }
    // Fin de vol ou de glissade : à l'eau, contre un obstacle, ou simplement par terre.
    mouiller(j, duree, par) {
      const eau = this.carte.bordEau(j.x, j.y) < 4 && !this.carte.surPont(j.x, j.y, 0);
      if (eau) { this.evt('plouf', { x: j.x, y: j.y, j: j.i }); duree = 1.4; }
      if (eau || !this.passe(j.x, j.y, R - 2) || !this.carte.accessible(j.x, j.y)) Object.assign(j, this.carte.refuge(j.x, j.y));
      j.invul = 0; j.etourdi = 0;
      this.tomber(j, duree, 0, 0, par === j.i ? -1 : par, true);
    }

    // Peaux de banane : on les ramasse, on les lance, on glisse dessus.
    majBananes(dt) {
      if ((this.prochaineBanane -= dt) <= 0) {
        this.prochaineBanane = (16 + this.rnd() * 14) * this.regle.banane;
        if (this.objets.filter(o => o.cat === 'banane').length < (this.regle.banane < 1 ? 6 : 3)) for (let k = 0; k < 60; k++) {
          const E = this.carte.echelle, x = (90 + this.rnd() * 1420) * E, y = (210 + this.rnd() * 620) * E;
          if (this.carte.passe(x, y, 30, false) && this.carte.accessible(x, y) && !dansRect(x, y, this.carte.enclos, 10) && this.distSite({ x, y }) > 90 && this.carte.scies.every(s => dist(s, { x, y }) > 90)) { this.objet('banane', 'banane', x, y, { z: 320, vol: true }); break; }
        }
      }
      for (const o of this.objets) {
        if (o.cat !== 'banane' || o.vol || o.age < 0.5) continue;
        const j = this.joueurs.find(q => !q.air && q.tenuPar === null && q.etourdi <= 0 && q.invul <= 0 && dist(q, o) < 24 && Math.hypot(q.vx, q.vy) > 90);
        if (!j) continue;
        this.objets.splice(this.objets.indexOf(o), 1);
        this.evt('banane', { x: o.x, y: o.y, j: j.i });
        this.tomber(j, REGLES.chute, j.vx * 1.5, j.vy * 1.5, o.de === undefined ? -1 : o.de);
        break;
      }
    }

    // De temps en temps, un mammouth traverse la carte et renverse tout le monde.
    majMammouth(dt) {
      const m = this.mammouth;
      if (!m) {
        if ((this.prochainMammouth -= dt) > 0) return;
        const g = this.rnd() < 0.5;
        let y = 0;
        for (let k = 0; k < 40; k++) { y = (260 + this.rnd() * 560) * this.carte.echelle; if (this.camps.every(c => Math.abs(y - c.site.y) > 130)) break; }
        this.mammouth = { x: g ? -140 : this.carte.L + 140, y, sens: g ? 1 : -1, alerte: 2.6, pas: 0 };
        this.evt('alerte', { x: g ? 60 : this.carte.L - 60, y });
        return;
      }
      if (m.alerte > 0) { m.alerte -= dt; return; }
      m.x += m.sens * 330 * dt; m.pas += 330 * dt;
      for (const j of this.joueurs) if (!j.air && j.tenuPar === null && Math.abs(j.x - m.x) < 82 && Math.abs(j.y - m.y) < 40)
        if (this.tomber(j, 1.4, m.sens * 300, (j.y < m.y ? -1 : 1) * 330, -1)) this.evt('pietine', { x: j.x, y: j.y });
      if (m.x < -160 || m.x > this.carte.L + 160) { this.mammouth = null; this.prochainMammouth = (50 + this.rnd() * 35) * this.regle.mammouth; }
    }

    // ---------- joueurs ----------
    materiauUtile(c) { return c.reste(c.etape === 1 ? 'mur' : c.etape === 2 ? 'toit' : null) > 0; }
    // Ce que ferait le bouton Action à cet instant (sert aussi aux bulles d'aide).
    contexte(j) {
      if (j.poste) return { quoi: j.poste };
      if (j.tronc) return { quoi: 'lacher' };
      if (j.tient) return { quoi: 'jeter' };
      if (j.porte) return j.camp.dist(j) < REGLES.portee && j.camp.categorie(j.porte) ? { quoi: 'poser' } : { quoi: 'lancer' };
      let m = null, dm = REGLES.prise;
      for (const o of this.objets) {
        if (o.vol) continue;
        const d = Math.hypot(o.x - j.x - j.dx * 10, o.y - j.y - j.dy * 10);
        if (d < dm) { dm = d; m = { quoi: 'prendre', o }; }
      }
      for (const t of this.troncs) this.bouts(t).forEach((b, k) => {
        const d = dist(b, j);
        if (d < dm && !t.porteurs[k]) { dm = d; m = { quoi: 'tronc', t, k }; }
      });
      if (m) return m;
      const p = this.placeLibre(j);
      if (p) return { quoi: 'poste', p };
      if (this.materiauUtile(j.camp)) for (const s of this.carte.sources) {
        const d = dist(s, j);
        if (d < dm && s.reste > 0) { dm = d; m = { quoi: 'recolter', s }; }
      }
      if (!m && this.versus) { const c = this.camps.find(q => q !== j.camp && q.dist(j) < REGLES.portee && q.arrachable()); if (c) return { quoi: 'arracher', c, pret: c.alarme <= 0 }; }
      return m;
    }

    majJoueur(j, e, dt) {
      j.recharge = Math.max(0, j.recharge - dt); j.invul = Math.max(0, j.invul - dt); j.garde = Math.max(0, j.garde - dt); j.turbo = Math.max(0, j.turbo - dt);
      j.immobile = e.action || e.charger || e.attraper || Math.hypot(e.x, e.y) > 0.2 ? 0 : j.immobile + dt;
      const neufA = e.action && !j.avant.action, neufB = e.charger && !j.avant.charger, neufC = e.attraper && !j.avant.attraper;
      const dir = Math.hypot(e.x, e.y) > 0.6 ? (Math.round(Math.atan2(e.y, e.x) / 1.571) + 4) % 4 : null;
      const secoue = neufA || neufB || neufC || (dir !== null && dir !== j.avant.dir);
      j.avant = { action: e.action, charger: e.charger, attraper: e.attraper, dir };
      if (j.air) { this.majAir(j, dt); return; }
      if (j.tenuPar !== null) { // porté par un copain : gigoter pour se libérer
        const p = this.joueurs[j.tenuPar];
        j.x = p.x; j.y = p.y; j.vx = j.vy = 0; j.tenue += dt;
        if (secoue) j.debat++;
        if (j.debat >= REGLES.debat || j.tenue > REGLES.tenue) {
          this.liberer(j); this.degager(j); j.invul = REGLES.repit;
          this.tomber(p, 0.7, -p.dx * 120, -p.dy * 120, j.i, true);
          this.evt('libre', { x: j.x, y: j.y, j: j.i });
        }
        return;
      }
      if (j.etourdi > 0) { // par terre : on glisse, puis on se relève (plus vite en gigotant)
        j.etourdi -= dt + (secoue ? 0.06 : 0); j.recolte = 0;
        const av = Math.hypot(j.vx, j.vy);
        if (av > 150) { // une forte poussée peut finir à l'eau
          const x = j.x + j.vx * dt, y = j.y + j.vy * dt;
          if (this.carte.bordEau(x, y) < 16 && !this.carte.surPont(x, y, 0)) { j.x += j.vx * 0.12; j.y += j.vy * 0.12; this.mouiller(j, 1.4, -1); return; }
        }
        this.deplacer(j, j.vx * dt, j.vy * dt);
        const f = Math.pow(0.02, dt); j.vx *= f; j.vy *= f;
        if (j.etourdi <= 0) { j.etourdi = 0; this.degager(j); }
        return;
      }

      if (j.poste) {
        const c = (j.poste === 'scie' ? j.scie.places : j.camp.cordes)[j.cote];
        j.x = c.x; j.y = c.y; j.vx = j.vy = 0; j.dx = j.cote ? -1 : 1; j.dy = 0;
        j.fuite = Math.hypot(e.x, e.y) > 0.7 ? (j.fuite || 0) + dt : 0;
        if (neufB || j.fuite > 0.45) { j.poste = null; j.fuite = 0; } else if (neufA) this.actionPoste(j);
        return;
      }
      if (j.tronc) { if (neufA || neufB) this.lacherTronc(j.tronc, false); return; }

      if (j.elan > 0) {
        j.elan -= dt;
        const ex = j.dx + e.x * dt * 3, ey = j.dy + e.y * dt * 3, en = Math.hypot(ex, ey) || 1; j.dx = ex / en; j.dy = ey / en; // on infléchit un peu sa course
        this.deplacer(j, j.dx * REGLES.vitesseElan * dt, j.dy * REGLES.vitesseElan * dt);
        this.percuter(j);
        return;
      }
      const n = Math.hypot(e.x, e.y), v = (j.tient ? REGLES.porteCopain : j.porte ? REGLES.charge : REGLES.vitesse) * (j.turbo > 0 ? 1.3 : 1), k = 1 - Math.pow(this.regle.frein, dt);
      if (n > 0.05) { j.dx = e.x / n; j.dy = e.y / n; }
      const frein = j.recolte > 0 ? 0 : 1;
      j.vx += (e.x * v * frein - j.vx) * k; j.vy += (e.y * v * frein - j.vy) * k;
      this.deplacer(j, j.vx * dt, j.vy * dt);
      j.pas += Math.hypot(j.vx, j.vy) * dt;

      if (j.tient) { if (neufA || neufB || neufC) this.jeter(j); return; }
      if (neufC) { this.attraper(j); return; }
      j.veutElan = neufB ? 0.15 : Math.max(0, (j.veutElan || 0) - dt); // appui un peu trop tôt : gardé
      if (j.veutElan > 0 && j.recharge <= 0) {
        j.veutElan = 0;
        j.elan = REGLES.elan; j.recharge = REGLES.recharge; j.recolte = 0; j.aChipe = false;
        this.evt('elan', { x: j.x, y: j.y, j: j.i });
        return;
      }
      if (neufA) {
        const c = this.contexte(j);
        if (!c && this.carte.sources.some(s => dist(s, j) < REGLES.prise)) this.evt('pasEncore', { x: j.x, y: j.y, j: j.i, etape: j.camp.etape });
        if (c) switch (c.quoi) {
          case 'poser': { const o = j.porte; j.porte = null; o.x = j.x; o.y = j.y; this.livrer(o, j, false); break; }
          case 'lancer': this.lancer(j); break;
          case 'prendre':
            this.objets.splice(this.objets.indexOf(c.o), 1); this.mettreEnMain(j, c.o);
            this.evt('prend', { x: j.x, y: j.y, j: j.i }); break;
          case 'tronc':
            c.t.porteurs[c.k] = j; j.tronc = c.t; j.bout = c.k;
            this.evt('prend', { x: j.x, y: j.y, j: j.i }); break;
          case 'poste': j.poste = c.p.type; j.scie = c.p.scie; j.cote = c.p.cote; j.fuite = 0; this.evt('prend', { x: j.x, y: j.y, j: j.i }); break;
          case 'recolter': j.recolte = 0.0001; j.source = c.s; break;
          case 'arracher': if (c.pret) { j.recolte = 0.0001; j.source = c.c; } else this.evt('alarme', { x: j.x, y: j.y, j: j.i }); break;
        }
      }
      if (j.recolte > 0) {
        const s = j.source;
        if (s instanceof Camp) {
          if (!e.action || j.porte || s.alarme > 0 || !s.arrachable()) j.recolte = 0;
          else {
            const avant = Math.floor(j.recolte / 0.3); j.recolte += dt;
            if (Math.floor(j.recolte / 0.3) > avant) { s.secousse = 0.12; this.evt('demonte', { x: j.x, y: j.y - 30, j: j.i, camp: s.i }); }
            if (j.recolte >= REGLES.arrache) { j.recolte = 0; this.arracher(j, s); }
          }
        } else if (!e.action || j.porte || s.reste <= 0) j.recolte = 0;
        else {
          const avant = Math.floor(j.recolte / 0.27);
          j.recolte += dt;
          if (Math.floor(j.recolte / 0.27) > avant) { s.secousse = 0.2; this.evt('tape', { x: s.x, y: s.y, nom: s.materiau }); }
          if (j.recolte >= REGLES.recolte) {
            j.recolte = 0; s.reste--;
            j.porte = { id: ++this.num, cat: 'materiau', nom: s.materiau, x: j.x, y: j.y, z: 0, vx: 0, vy: 0, vz: 0, vol: false, lanceur: -1, rot: 0, age: 0 };
            this.evt('recolte', { x: s.x, y: s.y, j: j.i, nom: s.materiau });
          }
        }
      }
    }

    percuter(j) { // foncer : fait tomber les autres et rattrape l'animal voleur
      const w = this.voleur;
      if (w && w.butin && dist(w, j) < 48) this.recuperer(j);
      for (const q of this.joueurs) {
        if (q === j || q.air || q.tenuPar !== null || dist(q, j) > 46 || j.aChipe) continue;
        if (this.tomber(q, REGLES.chute, j.dx * 430, j.dy * 430, j.i)) { j.aChipe = true; j.elan = 0; j.invul = Math.max(j.invul, 0.3); }
      }
    }

    deplacer(j, dx, dy) {
      const r = R - 2;
      if (this.passe(j.x + dx, j.y + dy, r)) { j.x += dx; j.y += dy; return; }
      if (this.passe(j.x + dx, j.y, r)) { j.x += dx; return; }
      if (this.passe(j.x, j.y + dy, r)) { j.y += dy; return; }
      // glisser le long des obstacles arrondis
      const d = Math.hypot(dx, dy);
      if (d < 0.01) return;
      const a = Math.atan2(dy, dx);
      for (const e of [0.5, -0.5, 1, -1, 1.4, -1.4]) {
        const x = j.x + Math.cos(a + e) * d * 0.7, y = j.y + Math.sin(a + e) * d * 0.7;
        if (this.passe(x, y, r)) { j.x = x; j.y = y; return; }
      }
      if (!this.passe(j.x, j.y, r)) { // portail refermé sur quelqu'un : on le pousse du bon côté
        const p = this.carte.refuge(j.x, j.y);
        j.x += (p.x - j.x) * 0.2; j.y += (p.y - j.y) * 0.2;
      }
    }

    // ---------- petit animal voleur ----------
    recuperer(j) {
      const w = this.voleur, o = w.butin;
      w.butin = null; w.fuit = true; w.peur = true;
      this.objets.push(Object.assign(o, { x: w.x, y: w.y, z: 30, vz: 180, vx: 0, vy: 0, vol: true, lanceur: -1, age: 0 }));
      this.evt('attrape', { x: w.x, y: w.y, j: j.i });
    }
    majVoleur(dt) {
      let w = this.voleur;
      if (!w) {
        if ((this.prochainVoleur -= dt) > 0) return;
        const c = this.objets.filter(o => !o.vol && o.cat !== 'banane' && !dansRect(o.x, o.y, this.carte.enclos, 0));
        if (!c.length) { this.prochainVoleur = 4; return; }
        const o = c[Math.floor(this.rnd() * c.length)];
        const g = o.x < this.carte.L / 2;
        w = this.voleur = { x: g ? -30 : this.carte.L + 30, y: o.y, cible: o, butin: null, fuit: false, sens: g ? -1 : 1, pas: 0 };
        this.evt('voleur', { x: w.x, y: w.y });
      }
      const va = (x, y, v) => {
        const d = Math.hypot(x - w.x, y - w.y), m = Math.min(d, v * dt);
        if (d > 0.1) { w.x += (x - w.x) / d * m; w.y += (y - w.y) / d * m; w.regard = Math.sign(x - w.x) || w.regard; }
        w.pas += m;
        return d;
      };
      if (!w.fuit) {
        if (!this.objets.includes(w.cible) || w.cible.vol) { w.fuit = true; return; }
        if (va(w.cible.x, w.cible.y, 130) < 12) {
          this.objets.splice(this.objets.indexOf(w.cible), 1);
          w.butin = w.cible; w.fuit = true;
          this.evt('larcin', { x: w.x, y: w.y });
        }
      } else {
        va(w.sens < 0 ? -40 : this.carte.L + 40, w.y, w.peur ? 330 : 120);
        if (w.butin) { const j = this.joueurs.find(q => dist(q, w) < 40 && !q.tronc && !q.poste && q.etourdi <= 0); if (j) this.recuperer(j); }
        if (w.x < -35 || w.x > this.carte.L + 35) {
          // Il abandonne les pièces importantes au bord de la carte ; les matériaux sont perdus.
          if (w.butin && w.butin.cat !== 'materiau') {
            const p = this.carte.rivage(w.x, w.y, false);
            this.objets.push(Object.assign(w.butin, p, { vol: false, z: 0, age: 0 }));
          }
          this.voleur = null;
          this.prochainVoleur = (28 + this.rnd() * 22) * this.regle.voleur;
        }
      }
    }

    // Attente d'un équipier. Celui qui ne touche plus à rien depuis 20 s libère sa place et ce qu'il porte.
    majDuos(dt) {
      const absent = this.joueurs.some(j => j.immobile > REGLES.solo);
      for (const j of this.joueurs) {
        if (!j.tronc && !j.poste) { j.avec = 0; if (j.seul > 0 && !absent && (j.pauseSolo = (j.pauseSolo || 0) + dt) > 3) j.seul = 0; }
        else {
          const ami = j.tronc ? j.tronc.porteurs[1 - j.bout] : this.voisin(j);
          j.pauseSolo = 0; j.avec = ami ? (j.avec || 0) + dt : 0; j.seul = ami ? 0 : j.seul + dt;
          if (ami && j.avec > 4 && j.immobile > REGLES.solo) { // l'autre n'a pas à attendre une seconde fois
            if (j.tronc) { j.tronc.porteurs[j.bout] = null; j.tronc.tension = 0; j.tronc = null; } else j.poste = null;
            j.avec = 0; ami.seul = REGLES.solo;
          }
        }
        if (j.porte && j.immobile > REGLES.solo && !j.air && j.tenuPar === null) { const o = j.porte; j.porte = null; this.objets.push(Object.assign(o, { x: j.x, y: j.y, z: 40, vx: 0, vy: 0, vz: 60, vol: true, lanceur: -1, age: 0 })); }
      }
    }
    tresor(c) { return this.objets.some(o => !o.vol && dansRect(o.x, o.y, this.carte.enclos, 0) && (c ? c.categorie(o) : this.camps.some(k => k.categorie(o)))); } // l'enclos contient-il quelque chose d'utile ?
    // La dalle ouvre l'enclos ; de l'intérieur il finit par s'ouvrir, et une longue attente seul sur la dalle le coince ouvert.
    majEnclos(dt, dalle) {
      const e = this.carte.enclos, dedans = m => this.joueurs.some(j => dansRect(j.x, j.y, e, m));
      this.enferme = dedans(0) && !this.ouvert ? this.enferme + dt : 0;
      if (this.enferme > 5) this.sortie = true; else if (!dedans(32)) this.sortie = false;
      this.coince = Math.max(0, this.coince - dt);
      const utile = this.tresor();
      this.attentePlaque = dalle && utile && !dedans(60) ? this.attentePlaque + dt : 0;
      if (this.attentePlaque > (this.versus ? 3 : REGLES.solo)) { this.attentePlaque = 0; this.coince = this.versus ? 9 : 25; this.evt('coince', { x: this.carte.portail.x, y: this.carte.portail.y }); }
      return dalle || this.sortie || this.coince > 0;
    }
    // Annonces de l'orage, et coup de pouce si les murs traînent après 6 minutes.
    rythme() {
      if (this.temps <= REGLES.orage && !this.orage) { this.orage = true; this.evt('orage', {}); }
      const s = Math.ceil(this.temps); if (s < this.tic && s > 0) { this.tic = s; this.evt('tic', { s }); }
      if (!this.versus && this.t > 360 && this.camps[0].etape <= 1) this.alleger(this.camps[0]);
    }

    /* entrees[i] = { x, y, action, charger } */
    pas(dt, entrees) {
      for (const c of this.camps) { c.secousse = Math.max(0, c.secousse - dt); c.alarme = Math.max(0, c.alarme - dt); }
      if (this.finie) return;
      this.t += dt;
      this.temps = Math.max(0, this.temps - dt);
      const ouvert = this.majEnclos(dt, this.joueurs.some(j => !j.air && j.tenuPar === null && this.carte.plaques.some(pl => dist(j, pl) < 34)));
      this.majDuos(dt);
      this.rythme();
      if (ouvert !== this.ouvert) { this.ouvert = ouvert; this.evt('portail', { ouvert }); }
      for (const s of this.carte.sources) {
        s.secousse = Math.max(0, s.secousse - dt);
        if (s.reste < 3 && (s.repousse += dt) > (this.versus ? 7 : 12)) { s.repousse = 0; s.reste++; }
      }
      for (const j of this.joueurs) { this.majJoueur(j, entrees[j.i] || { x: 0, y: 0 }, dt); if (this.finie) return; }
      for (const p of this.joueurs) for (const q of this.joueurs) {
        if (p.i >= q.i || p.air || q.air || p.tenuPar !== null || q.tenuPar !== null || p.tronc || q.tronc || p.poste || q.poste || p.elan > 0 || q.elan > 0) continue;
        const d = dist(p, q);
        if (d < 32) {
          const ux = d < 0.01 ? 1 : (q.x - p.x) / d, uy = d < 0.01 ? 0 : (q.y - p.y) / d, m = (32 - d) / 2;
          this.deplacer(p, -ux * m, -uy * m); this.deplacer(q, ux * m, uy * m);
        }
      }
      this.majTroncs(dt, entrees);
      this.majObjets(dt);
      this.majVoleur(dt);
      this.majBananes(dt);
      this.majMammouth(dt);
      if (!this.finie && this.temps <= 0) {
        this.finie = true; this.etoiles = 0;
        if (this.versus) { const a = this.camps.map(c => c.avancement()), m = Math.max(...a); this.gagnant = a.filter(v => v > m - 0.005).length > 1 ? -1 : a.indexOf(m); } // la cabane la plus avancée gagne
        this.evt('perdu', {});
      }
    }
  }

  // Raccourcis vers le premier camp, le seul quand on joue tous ensemble.
  for (const n of ['etape', 'etapes', 'fait', 'grilles', 'appuis', 'cordes', 'secousse', 'cabane', 'seuils', 'allege', 'cadeau']) Object.defineProperty(Partie.prototype, n, { get() { return this.camps[0][n]; }, set(v) { this.camps[0][n] = v; } });
  Object.defineProperty(Partie.prototype, 'scie', { get() { return this.scies[0]; } });
  racine.Partie = Partie;
  Object.assign(Partie, { Camp, REGLES, DEMI, R });
})(typeof JEU !== 'undefined' ? JEU : globalThis);
