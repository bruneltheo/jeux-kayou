/* Décors, types de cabanes et génération d'une carte différente à chaque partie. */
(function (racine) {
  'use strict';
  const L = 1600, H = 900;
  const CASE = 25;
  const GRAND = 1.25;             // à plus de quatre, le terrain s'agrandit et la caméra recule d'autant
  const BASE = { l: 250, p: 56 };   // emprise au sol de la cabane

  function hasard(graine) { // mulberry32
    let a = graine >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const DECORS = {
    foret: { nom: 'Vallée des fougères', regle: 'le dodo chapardeur rôde', materiaux: ['bois', 'pierre', 'mousse', 'peau'], voleur: 'dodo', arbre: 'fougere' },
    plage: { nom: 'Lagon perdu', regle: 'une pluie de bananes', materiaux: ['bambou', 'corail', 'palme', 'coquille'], voleur: 'crabe', arbre: 'palmier' },
    banquise: { nom: 'Âge de glace', regle: 'le sol glisse', materiaux: ['glace', 'neige', 'os', 'peau'], voleur: 'pingouin', arbre: 'sapin' },
    canyon: { nom: 'Canyon du volcan', regle: 'les mammouths sont énervés', materiaux: ['argile', 'paille', 'os', 'roche'], voleur: 'raptor', arbre: 'mort' },
    grotte: { nom: 'Grotte aux cristaux', regle: 'les copains volent plus loin', materiaux: ['cristal', 'champi', 'liane', 'pierre'], voleur: 'grenouille', arbre: 'champignon' }
  };
  const CABANES = {
    rondins: 'Cabane de chasseur', ronde: 'Hutte ronde', tipi: 'Grande tente', dome: 'Hutte en os de mammouth',
    perchee: 'Cabane perchée', pilotis: 'Maison du lac', champignon: 'Hutte champignon'
  };
  /* Chaque cabane a sa recette : écarts avec les quantités de base (murs et toit en colonnes). */
  const RECETTES = {
    rondins: { mot: 'beaucoup de troncs', poteau: 1, planche: 2, toit: -1 }, ronde: { mot: 'de grands murs', mur: 1, poteau: -1 },
    tipi: { mot: 'presque tout en toit', mur: -2, toit: 2, planche: -2 }, dome: { mot: 'des murs épais, peu de planches', mur: 1, planche: -2 },
    perchee: { mot: 'un grand plancher', planche: 4, mur: -1 }, pilotis: { mot: 'plein de poteaux', poteau: 2, mur: -1 }, champignon: { mot: 'un énorme chapeau', toit: 1, poteau: -1 }
  };
  const DECOS = ['torche', 'etendard', 'fleurs', 'dents', 'totem', 'crane', 'hamac', 'feu'];

  const dansRect = (x, y, r, m) => Math.abs(x - r.x) < r.l / 2 + m && Math.abs(y - r.y) < r.h / 2 + m;

  class Carte {
    constructor(graine, decor, eau, camps, joueurs) {
      const rnd = this.rnd = hasard(graine);
      const tirer = t => t[Math.floor(rnd() * t.length)];
      this.decor = decor;
      const E = this.echelle = joueurs > 4 || camps > 4 ? GRAND : 1;
      this.L = L * E; this.H = H * E; this.nx = this.L / CASE; this.ny = this.H / CASE;
      this.bord = { g: 40 * E, d: this.L - 40 * E, h: 175 * E, b: 842 * E };
      this.camps = camps || 1;
      if (this.camps > 1) {
        this.eau = 'lac';
        for (let essai = 0; essai < 2000; essai++) { this.essais = essai + 1; if (this.genererDuel(rnd, tirer)) return; }
        throw new Error('carte impossible');
      }
      this.eau = eau || tirer(['riviere', 'lac', 'torrent']);
      for (let essai = 0; essai < 2000; essai++) { this.essais = essai + 1; if (this.generer(rnd, tirer)) return; }
      throw new Error('carte impossible');
    }

    // Distance signée au bord de l'eau : négative dans l'eau (les ponts comptent comme terre).
    bordEau(x, y) {
      const o = this.o;
      let d;
      if (this.eau === 'lac') {
        const k = Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry);
        d = (k - 1) * Math.min(o.rx, o.ry);
      } else if (this.eau === 'riviere') d = Math.abs(x - this.axe(y)) - 48;
      else d = Math.abs(y - this.axe(x)) - 40;
      return d;
    }
    axe(t) { const o = this.o; return o.c + Math.sin(t / o.k + o.f) * o.a; }
    surPont(x, y, m) {
      // la marge ne vaut que pour les côtés du pont, pas pour ses deux entrées
    const v = this.eau === 'riviere';
    return this.ponts.some(p => Math.abs(x - p.x) < p.l / 2 - (v ? 0 : m) && Math.abs(y - p.y) < p.h / 2 - (v ? m : 0));
    }

    generer(rnd, tirer) {
      const entre = (a, b) => a + rnd() * (b - a);
      const { L, H, echelle: E } = this, grand = E > 1, loinE = (a, b) => entre(a, b) * E;
      const miroir = rnd() < 0.5, mx = x => miroir ? L - x : x;
      this.ponts = [];
      this.solides = [];
      if (this.eau === 'riviere') {
        this.o = { c: L / 2 + entre(-60, 60), k: entre(90, 150), f: entre(0, 6), a: entre(15, 45) };
        for (const y of grand ? [entre(330, 410), entre(610, 690), entre(890, 960)] : [entre(270, 380), entre(660, 760)]) this.ponts.push({ x: this.axe(y), y, l: 240, h: 176 });
      } else if (this.eau === 'lac') {
        this.o = { x: L / 2 + entre(-90, 90), y: loinE(470, 570), rx: loinE(170, 230), ry: loinE(90, 125) };
      } else {
        this.o = { c: loinE(400, 440), k: entre(170, 260), f: entre(0, 6), a: entre(12, 26) };
        for (const x of grand ? [entre(290, 500), entre(860, 1140), entre(1500, 1710)] : [entre(230, 420), entre(1120, 1370)]) this.ponts.push({ x, y: this.axe(x), l: 176, h: 220 });
      }

      const cx = mx(loinE(230, 330)), cy = this.eau === 'torrent' ? loinE(725, 785) : loinE(520, 800);
      this.site = { x: cx, y: cy, l: BASE.l, h: BASE.p };
      this.enclos = { x: mx(loinE(1390, 1420)), y: this.eau === 'torrent' ? 268 * E : tirer([275 * E, 742 * E]), l: 250, h: 160 };
      this.cloturer();
      const e = this.enclos;

      // Placement par essais : chaque zone garde ses distances avec l'eau et les autres.
      const zones = [];
      const libre = (x, y, r) => {
        if (x < this.bord.g + r || x > this.bord.d - r || y < this.bord.h + r || y > this.bord.b - r) return false;
        if (this.bordEau(x, y) < r + 14 || this.ponts.some(p => dansRect(x, y, p, r + 20))) return false;
        if (dansRect(x, y, this.site, r + 50)) return false;
        if (Math.abs(x - cx) < 165 && y < cy && y > cy - 290) return false;           // caché derrière la cabane
        if (dansRect(x, y, e, r + 36) || Math.hypot(x - this.portail.x, y - this.portail.y) < r + 110) return false;
        return zones.every(z => Math.hypot(z.x - x, z.y - y) > z.r + r);
      };
      const placer = (r, ok) => {
        for (let i = 0; i < 120; i++) {
          const x = entre(this.bord.g, this.bord.d), y = entre(this.bord.h, this.bord.b);
          if (libre(x, y, r) && (!ok || ok(x, y))) { const z = { x, y, r }; zones.push(z); return z; }
        }
        return null;
      };
      const loin = (x, y) => Math.hypot(x - cx, y - cy);
      this.parc = placer(95, (x, y) => loin(x, y) > 650);
      this.scie = this.parc && placer(105, (x, y) => loin(x, y) > 300 && loin(x, y) < 900);
      const scie2 = grand && this.scie && placer(105, (x, y) => loin(x, y) > 300 && loin(x, y) < 1100); // une deuxième scie quand on est nombreux
      if (grand && !scie2) return false;
      this.plaque = this.scie && placer(40, (x, y) => { const d = Math.hypot(x - this.portail.x, y - this.portail.y); return d > 210 && d < 420; });
      if (!this.plaque) return false;
      this.sources = [];
      for (let k = 0; k < (grand ? 3 : 2); k++) for (const m of DECORS[this.decor].materiaux) {
        const z = placer(44, (x, y) => loin(x, y) > (k ? 520 : 260));
        if (!z) return false;
        this.sources.push({ x: z.x, y: z.y, materiau: m, reste: 3, repousse: 0, secousse: 0 });
      }
      this.arbres = [];
      for (let k = 0; k < (grand ? 13 : 9); k++) {
        // un arbre est haut : il ne doit rien cacher d'important derrière lui
        const cacherait = (x, y, p, l, h) => Math.abs(x - p.x) < l && y > p.y && y < p.y + h;
        const z = placer(38, (x, y) => !cacherait(x, y, this.site, 190, 215) && ![this.plaque, this.scie, ...(scie2 ? [scie2] : []), this.parc, this.portail, ...this.sources].some(p => cacherait(x, y, p, 74, 150)));
        if (z) this.arbres.push({ x: z.x, y: z.y, v: rnd(), t: entre(0.85, 1.25) });
      }
      // Petits détails sans collision.
      this.details = [];
      for (let k = 0; k < (grand ? 140 : 90); k++) {
        const x = entre(20, L - 20), y = entre(130, H - 15);
        if (this.bordEau(x, y) > 14 && !this.surPont(x, y, -10) && !dansRect(x, y, e, 6)) this.details.push({ x, y, v: rnd(), g: rnd() });
      }
      this.solides = [
        ...this.barrieres, this.site,
        ...this.sources.map(s => ({ x: s.x, y: s.y, r: 24 })),
        ...this.arbres.map(a => ({ x: a.x, y: a.y, r: 18 })),
        ...(scie2 ? [this.scie, scie2] : [this.scie]).map(s => ({ x: s.x, y: s.y, l: 70, h: 34 }))
      ];
      this.sites = [this.site]; this.scies = scie2 ? [this.scie, scie2] : [this.scie]; this.plaques = [this.plaque];
      // Tout doit être accessible, y compris en portant un tronc à deux.
      this.grille = [null, null, this.calculGrille(66, false)]; // le plus exigeant d'abord : on abandonne vite une carte ratée
      if (this.scies.some(s => this.champ(s, 100, 2)[this.index(this.parc.x, this.parc.y)] > 1e6)) return false;
      if (this.champ(this.site, 185, 2)[this.index(this.parc.x, this.parc.y)] > 1e6) return false;
      this.grille[0] = this.calculGrille(20, false); this.grille[1] = this.calculGrille(20, true);
      const petit = this.champ(this.site, 185, 0), ouvert = this.champ(this.enclos, 40, 1);
      const v = (c, p) => c[this.index(p.x, p.y)];
      const ok = [...this.scies, this.plaque, ...this.sources].every(p => this.voisinAtteint(petit, p));
      this.relie = petit;
      return ok && v(ouvert, this.parc) < 1e6 &&
        v(petit, this.enclos) >= 1e6;
    }

    cloturer() {
      const e = this.enclos, bas = e.y < this.H / 2, ep = 14, trou = 96;
      const yPorte = bas ? e.y + e.h / 2 : e.y - e.h / 2, yMur = bas ? e.y - e.h / 2 : e.y + e.h / 2, c1 = (e.l - trou) / 2;
      this.barrieres = [
        { x: e.x, y: yMur, l: e.l + ep, h: ep }, { x: e.x - e.l / 2, y: e.y, l: ep, h: e.h }, { x: e.x + e.l / 2, y: e.y, l: ep, h: e.h },
        { x: e.x - trou / 2 - c1 / 2, y: yPorte, l: c1, h: ep }, { x: e.x + trou / 2 + c1 / 2, y: yPorte, l: c1, h: ep }
      ];
      this.portail = { x: e.x, y: yPorte, l: trou, h: ep };
    }

    /* Carte à plusieurs cabanes, symétrique pour être juste : une cabane par camp sur les côtés, un coin de bois à gauche
       et un à droite, et au milieu la seule réserve de troncs et de matériaux, que tout le monde se dispute. */
    genererDuel(rnd, tirer) {
      const entre = (a, b) => a + rnd() * (b - a), n = this.camps, { L, echelle: E } = this, ME = L / 2, grand = E > 1, pos = (a, b) => entre(a, b) * E, haut = n > 2 || rnd() < 0.5, my = y => haut ? y : this.bord.h + this.bord.b - y;
      this.ponts = []; this.solides = [];
      const sx = pos(200, 232), site = (x, y) => ({ x, y, l: BASE.l, h: BASE.p });
      let sc;
      if (n > 4) { // jusqu'à huit cabanes : une colonne au bord et une plus au centre, de chaque côté
        const xs = [entre(212, 222), entre(632, 648)], ys = [entre(436, 446), entre(985, 992)], s = (g, k, l) => site(g ? xs[k] : L - xs[k], ys[l]);
        this.sites = [s(1, 0, 0), s(0, 0, 1), s(0, 0, 0), s(1, 0, 1), s(1, 1, 0), s(0, 1, 1), s(0, 1, 0), s(1, 1, 1)].slice(0, n);
        sc = { x: entre(405, 420), y: entre(612, 622) };
      } else if (n === 2) { // coin de bois à l'opposé de l'enclos
        const y = haut ? pos(430, 490) : pos(650, 740);
        this.sites = [site(sx, y), site(L - sx, y)];
        sc = { x: pos(350, 420), y: haut ? pos(690, 750) : pos(290, 340) };
      } else {
        const a = pos(408, 425), b = pos(765, 785);
        this.sites = [site(sx - 15, a), site(L - sx + 15, b), site(L - sx + 15, a), site(sx - 15, b)].slice(0, n);
        sc = { x: pos(395, 450), y: pos(570, 595) };
      }
      this.scies = [sc, { x: L - sc.x, y: sc.y }];
      if (n > 4) { const y = sc.y + entre(176, 184); this.scies.push({ x: L - sc.x, y }, { x: sc.x, y }); }
      this.enclos = { x: ME, y: my(268 * E), l: n > 4 ? 290 : 250, h: 160 };
      this.cloturer();
      this.o = { x: ME, y: my(pos(768, 778)), rx: n > 4 ? 145 : pos(140, 175), ry: pos(38, 46) };
      const cy = n > 4 ? entre(686, 696) : n > 2 ? pos(574, 590) : my(pos(555, 565)) /* à égale distance des quatre coins */, dx = n > 2 ? entre(170, 200) : entre(185, 215), dy = n > 2 ? entre(103, 112) : entre(95, 102);
      this.parc = { x: ME, y: cy, r: 95 };
      const px = n > 4 ? 125 : pos(255, 290), py = n > 4 ? 520 : my(pos(238, 242)); this.plaques = [-1, 1].map(k => ({ x: ME + k * px, y: py, r: 40 }));
      const mats = DECORS[this.decor].materiaux.slice().sort(() => rnd() - 0.5);
      this.sources = (n > 4 ? [[-1, -1], [1, 1], [1, -1], [-1, 1], [2.05, 0.8], [-2.05, -0.8], [-2.05, 0.8], [2.05, -0.8]] : [[-1, -1], [1, 1], [1, -1], [-1, 1]]).map(([a, b], i) => ({ x: ME + a * dx, y: cy + b * dy, materiau: mats[i % 4], reste: 3, repousse: 0, secousse: 0 }));
      this.site = this.sites[0]; this.scie = this.scies[0]; this.plaque = this.plaques[0];
      // Arbres par paires, pour que chaque côté ait les mêmes obstacles.
      this.arbres = [];
      const gene = (x, y) => {
        if (x < 60 || x > ME - 30 || y < 215 * E || y > 822 * E || this.bordEau(x, y) < 50 || dansRect(x, y, this.enclos, 70) || Math.hypot(x - this.portail.x, y - this.portail.y) < 160) return true;
        if (this.sites.some(s => dansRect(x, y, s, 95) || Math.abs(x - s.x) < 190 && y > s.y - 260 && y < s.y + 215)) return true;
        if (n === 3 && x < 420 * E && y > 480 * E) return true; // le coin sans cabane reste dégagé, comme en face
        if ([...this.scies, this.parc].some(q => Math.hypot(x - q.x, y - q.y) < 150 || Math.abs(x - q.x) < 80 && y > q.y && y < q.y + 160)) return true;
        return [...this.sources, ...this.plaques].some(q => Math.hypot(x - q.x, y - q.y) < 105 || Math.abs(x - q.x) < 74 && y > q.y && y < q.y + 150) || this.arbres.some(q => Math.hypot(x - q.x, y - q.y) < 90);
      };
      for (let k = 0; k < 160 && this.arbres.length < (grand ? 14 : 10); k++) {
        const x = entre(60, ME - 40), y = pos(215, 822); if (gene(x, y)) continue;
        const t = entre(0.8, 1.1), v = rnd(); this.arbres.push({ x, y, v, t }, { x: L - x, y, v: 1 - v, t });
      }
      this.details = [];
      for (let k = 0; k < (grand ? 140 : 90); k++) { const x = entre(20, L - 20), y = entre(130 * E, this.H - 15); if (this.bordEau(x, y) > 14 && !dansRect(x, y, this.enclos, 6)) this.details.push({ x, y, v: rnd(), g: rnd() }); }
      this.solides = [...this.barrieres, ...this.sites, ...this.sources.map(s => ({ x: s.x, y: s.y, r: 24 })), ...this.arbres.map(a => ({ x: a.x, y: a.y, r: 18 })), ...this.scies.map(s => ({ x: s.x, y: s.y, l: 70, h: 34 }))];
      this.grille = [null, null, this.calculGrille(66, false)];
      const k = this.index(this.parc.x, this.parc.y);
      if (this.scies.some(s => this.champ(s, 100, 2)[k] > 1e6) || this.sites.some(s => this.champ(s, 185, 2)[k] > 1e6)) return false;
      this.grille[0] = this.calculGrille(20, false); this.grille[1] = this.calculGrille(20, true);
      this.relie = this.champ(this.site, 185, 0);
      return [...this.scies, ...this.plaques, ...this.sources].every(p => this.voisinAtteint(this.relie, p)) && this.sites.every(s => this.champ(s, 185, 0)[k] < 1e6) &&
        this.champ(this.enclos, 40, 1)[k] < 1e6 && this.relie[this.index(this.enclos.x, this.enclos.y)] >= 1e6;
    }

    voisinAtteint(champ, p) {
      for (let a = 0; a < 6.28; a += 0.4) if (champ[this.index(p.x + Math.cos(a) * 58, p.y + Math.sin(a) * 58)] < 1e6) return true;
      return false;
    }

    index(x, y) {
      return Math.max(0, Math.min(this.ny - 1, Math.floor(y / CASE))) * this.nx + Math.max(0, Math.min(this.nx - 1, Math.floor(x / CASE)));
    }

    // Vrai si un rond de rayon r tient à cet endroit.
    passe(x, y, r, ouvert) {
      if (x < this.bord.g + r - 20 || x > this.bord.d - r + 20 || y < this.bord.h + r - 20 || y > this.bord.b - r + 20) return false;
      const m = r > 40 ? r : r * 0.8;
      if (this.bordEau(x, y) < m && !this.surPont(x, y, m)) return false;
      for (const s of this.solides) {
        if (s.r) { if (Math.hypot(x - s.x, y - s.y) < s.r + r) return false; }
        else if (dansRect(x, y, s, r)) return false;
      }
      return ouvert || !dansRect(x, y, this.portail, r);
    }

    calculGrille(r, ouvert) {
      const g = new Uint8Array(this.nx * this.ny);
      for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) g[j * this.nx + i] = this.passe((i + 0.5) * CASE, (j + 0.5) * CASE, r, ouvert) ? 1 : 0;
      return g;
    }

    // Champ de distances vers une cible : chaque case connaît le chemin le plus court.
    champ(cible, rayon, mode) {
      const g = this.grille[mode], d = new Float32Array(this.nx * this.ny).fill(1e9);
      let file = [];
      for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) {
        const k = j * this.nx + i, e = Math.hypot((i + 0.5) * CASE - cible.x, (j + 0.5) * CASE - cible.y);
        if (g[k] && e <= rayon) { d[k] = e / CASE; file.push(k); }
      }
      while (file.length) {
        const suite = [];
        for (const k of file) {
          const i = k % this.nx, j = (k - i) / this.nx;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const a = i + di, b = j + dj, q = b * this.nx + a;
            if ((!di && !dj) || a < 0 || b < 0 || a >= this.nx || b >= this.ny || !g[q]) continue;
            if (di && dj && (!g[j * this.nx + a] || !g[b * this.nx + i])) continue;
            const v = d[k] + (di && dj ? 1.414 : 1);
            if (v < d[q] - 0.001) { d[q] = v; suite.push(q); }
          }
        }
        file = suite;
      }
      return d;
    }

    // Peut-on rejoindre le chantier à pied depuis ici ? L'intérieur de l'enclos compte comme relié.
    accessible(x, y) {
      if (dansRect(x, y, this.enclos, 0)) return true;
      const k = this.index(x, y);
      if (this.grille[0][k]) return this.relie[k] < 1e6;
      const i = k % this.nx, j = (k - i) / this.nx;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < this.nx && j + b >= 0 && j + b < this.ny && this.relie[(j + b) * this.nx + i + a] < 1e6) return true;
      return false;
    }

    // Où reposer ce qui est tombé en (x, y) : ce qui frôle l'arrière de l'enclos retombe dedans.
    refuge(x, y) { return this.rivage(x, y, dansRect(x, y, this.enclos, this.accessible(x, y) ? 0 : 30)); }

    // Endroit libre et relié au chantier le plus proche (pour ce qui tombe à l'eau, dans un obstacle ou dans un recoin fermé).
    rivage(x, y, dedans) {
      let m = null, dm = 1e9;
      for (let k = 0; k < this.nx * this.ny; k++) {
        const a = (k % this.nx + 0.5) * CASE, b = (Math.floor(k / this.nx) + 0.5) * CASE;
        if (dedans ? !this.grille[1][k] || !dansRect(a, b, this.enclos, -8) : this.relie[k] > 1e6) continue;
        const d = Math.hypot(a - x, b - y);
        if (d < dm) { dm = d; m = { x: a, y: b }; }
      }
      return m;
    }
  }

  racine.Carte = Carte;
  Object.assign(Carte, { L, H, BASE, CASE, DECORS, CABANES, RECETTES, DECOS, hasard, dansRect });
})(typeof JEU !== 'undefined' ? JEU : globalThis);
