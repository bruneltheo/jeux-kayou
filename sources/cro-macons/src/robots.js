/* Équipier robot : aide le joueur, surtout pour les tâches à deux.
   Il rend les mêmes entrées qu'une manette. */
(function (racine) {
  'use strict';
  const { CASE, dansRect } = racine.Carte;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  class Robot {
    constructor(i, rnd, tempo) {
      this.i = i; this.rnd = rnd; this.tempo = tempo || 0.45;
      this.champs = new Map(); this.reflexion = 0; this.plan = null; this.appui = 0; this.coince = 0; this.detour = 0;
    }

    champ(p, cible, rayon, mode) {
      const cle = [Math.round(cible.x / 10), Math.round(cible.y / 10), rayon, mode].join();
      if (!this.champs.has(cle)) {
        if (this.champs.size > 40) this.champs.clear();
        this.champs.set(cle, p.carte.champ(cible, rayon, mode));
      }
      return this.champs.get(cle);
    }

    // Direction à suivre depuis (x, y) pour rejoindre la cible.
    vers(p, de, cible, rayon, mode) {
      const c = this.champ(p, cible, rayon, mode), { nx, ny } = p.carte;
      let i = Math.floor(de.x / CASE), j = Math.floor(de.y / CASE);
      const val = (a, b) => a < 0 || b < 0 || a >= nx || b >= ny ? 1e9 : c[b * nx + a];
      if (val(i, j) > 1e8) { // sur une case bloquée : viser la meilleure voisine
        let m = 1e9, r = null;
        for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
          const v = val(i + a, j + b) + Math.hypot(a, b) * 2;
          if (v < m) { m = v; r = [i + a, j + b]; }
        }
        if (!r || m > 1e8) return null;
        return this.unite(de, { x: (r[0] + 0.5) * CASE, y: (r[1] + 0.5) * CASE });
      }
      let proche = null;
      for (let pas = 0; pas < 2; pas++) {
        let m = val(i, j), r = null;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          if (a && b && (val(i + a, j) > 1e8 || val(i, j + b) > 1e8)) continue;
          if (val(i + a, j + b) < m) { m = val(i + a, j + b); r = [i + a, j + b]; }
        }
        if (!r) break;
        [i, j] = r;
        if (!proche) proche = r;
      }
      // ne pas couper un angle : viser la case voisine si le raccourci est bouché
      if (proche && !p.passe((de.x + (i + 0.5) * CASE) / 2, (de.y + (j + 0.5) * CASE) / 2, 19)) [i, j] = proche;
      const q = { x: (i + 0.5) * CASE, y: (j + 0.5) * CASE };
      return dist(q, de) < 8 ? this.unite(de, cible) : this.unite(de, q);
    }
    unite(a, b) { const d = dist(a, b) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; }

    decider(p, j) {
      const camp = j.camp, autres = p.joueurs.filter(q => q !== j && q.camp === camp), carte = p.carte, site = camp.site;
      const surDalle = q => carte.plaques.some(d => dist(q, d) < 34), dalle = carte.plaques.slice().sort((a, b) => dist(a, j) - dist(b, j))[0];
      const pris = o => autres.some(q => q.but === o && !q.poste && !q.tronc || (!q.robot && q.immobile < 1.5 && !q.poste && !q.tronc && !surDalle(q) && dist(q, o) < dist(j, o) && dist(q, o) < 160));
      const utile = o => camp.categorie(o), postes = p.postes(camp);
      if (j.porte) return utile(j.porte) ? { quoi: 'livrer' } : { quoi: 'jeter' };
      // 1. Quelqu'un attend de l'aide pour une tâche à deux. On scie aussi avec un rival : chacun aura des planches à prendre.
      for (const poste of postes) for (const k of [0, 1]) {
        const q = p.occupant(poste, k);
        if (q && !p.occupant(poste, 1 - k) && !pris(poste.places[1 - k]) && (q.camp === camp || camp.reste('planche') > 0 && dist(j, poste.scie) < 450 * carte.echelle)) return { quoi: 'poste', o: poste.places[1 - k] };
      }
      for (const t of p.troncs) for (const k of [0, 1]) {
        const q = t.porteurs[k];
        if (q && q.camp === camp && !t.porteurs[1 - k] && !autres.some(q => q.robot && !q.tronc && q.but === t)) return { quoi: 'tronc', o: t, k: 1 - k };
      }
      const e = carte.enclos, dedans = q => dansRect(q.x, q.y, e, 0) && !(q.immobile > 5 && !q.robot);
      const tresors = p.objets.filter(o => utile(o) && dedans(o) && !o.vol);
      const surPlaque = p.joueurs.find(q => q !== j && surDalle(q));
      if (autres.some(dedans) || (tresors.length && autres.some(q => !q.robot && dist(q, carte.portail) < 130)))
        if (!surPlaque && !dedans(j)) return { quoi: 'plaque', o: dalle };
      if (tresors.length && (surPlaque || p.coince > 3 || dedans(j) && p.ouvert)) { const o = tresors.find(t => !pris(t)); if (o) return { quoi: 'prendre', o, mode: 1 }; }
      // 2. Un objet utile traîne par terre, même devant chez les autres.
      const cout = o => dist(o, j) + (p.versus ? dist(o, site) * 0.6 : 0);
      const sol = p.objets.filter(o => utile(o) && !dedans(o) && !o.vol && !pris(o)).sort((a, b) => cout(a) - cout(b));
      if (sol.length) return { quoi: 'prendre', o: sol[0], mode: 0 };
      // Une pièce à démonter chez un rival mieux avancé.
      if (p.versus && p.t > (this.sabotage || 60)) {
        const c = p.camps.filter(c => c !== camp && c.arrachable() && c.alarme <= 0 && c.avancement() >= camp.avancement() - 0.05).sort((a, b) => b.avancement() - a.avancement())[0];
        this.sabotage = p.t + 25 + this.rnd() * 40;
        if (c && this.rnd() < 0.5) return { quoi: 'arracher', o: { x: c.site.x + (site.x > c.site.x ? 1 : -1) * (c.site.l / 2 + 28), y: c.site.y }, c };
      }
      // 3. Lancer une tâche à deux.
      for (const poste of postes) for (const k of !p.versus || dist(poste.places[0], j) < dist(poste.places[1], j) ? [0, 1] : [1, 0]) // le bout le plus proche
        if (!p.occupant(poste, k) && !pris(poste.places[k]) && (!p.versus || !poste.scie || camp.reste('planche') > 0 && dist(poste.scie, site) < 520 * carte.echelle)) return { quoi: 'poste', o: poste.places[k] };
      const manque = p.planchesManquantes(camp);
      if (camp.reste('poteau') > 0 || manque > 0 && this.scieLibre(p, camp)) {
        const libres = p.troncs.filter(q => !q.porteurs[0] && !q.porteurs[1]), t = p.versus ? libres.sort((a, b) => dist(a, j) - dist(b, j))[0] : libres[0];
        if (t) return { quoi: 'tronc', o: t, k: dist(p.bouts(t)[0], j) < dist(p.bouts(t)[1], j) ? 0 : 1 };
      }
      const cat = camp.etape === 1 ? 'mur' : camp.etape === 2 ? 'toit' : null;
      const enRoute = autres.filter(q => q.porte && q.porte.cat === 'materiau').length;
      if (tresors.length && !surPlaque && p.coince <= 3 && (camp.reste(cat) - enRoute <= 0 || camp.fait.mur.length >= camp.etapes[1].besoins.mur / 2 && this.i === p.joueurs.findIndex(q => q.robot && q.camp === camp)))
        return { quoi: 'plaque', o: dalle };
      // 4. Récolter.
      if (cat && camp.reste(cat) - enRoute > 0) {
        const s = carte.sources.filter(q => q.reste > 0 && !pris(q))
          .sort((a, b) => dist(a, j) + dist(a, site) - dist(b, j) - dist(b, site));
        if (s.length) return { quoi: 'recolter', o: s[Math.floor(this.rnd() * Math.min(3, s.length))] };
      }
      return { quoi: 'attendre' };
    }
    scieLibre(p, camp) { return p.scies.filter(s => !s.tronc && (!p.versus || dist(s, camp.site) < 520 * p.carte.echelle)).sort((a, b) => dist(a, camp.site) - dist(b, camp.site))[0]; }

    // Face à un rival qui passe tout près : lui chiper ce qu'il porte, ou lui rentrer dedans.
    provoquer(p, j, dt) {
      if (!p.versus || this.cible || (this.malice = (this.malice === undefined ? 14 + this.rnd() * 10 : this.malice) - dt) > 0) return;
      const l = p.joueurs.filter(q => q.camp !== j.camp && dist(q, j) < 230 && q.etourdi <= 0 && !q.air && q.tenuPar === null && !dansRect(q.x, q.y, p.carte.enclos, 0));
      const q = l.find(q => q.porte && j.camp.categorie(q.porte)) || l.find(q => q.porte || q.tronc || q.poste);
      if (!q) { this.malice = 1; return; }
      this.malice = 11 + this.rnd() * 15;
      if (dansRect(j.x, j.y, p.carte.enclos, 0) || j.recolte > 0) return;
      this.cible = { q, t: 3.5, vol: !!q.porte && !!j.camp.categorie(q.porte) };
    }

    // Cabane contre cabane, un robot marche un peu moins vite et hésite entre deux tâches.
    // Il ralentit quand son camp devance les joueurs et se presse un peu dans le cas contraire, pour que la partie reste serrée.
    entree(p, dt) {
      if (!p.versus) return this.penser(p, dt);
      const j = p.joueurs[this.i];
      if ((this.pause = (this.pause || 0) - dt) > 0) return { x: 0, y: 0, action: j.recolte > 0, charger: false, attraper: false };
      const e = this.penser(p, dt), cle = (this.plan && this.plan.quoi) + (j.porte ? '+' : '');
      if (cle !== this.cle) { this.cle = cle; if (!j.tronc && !j.poste && !this.cible) this.pause = this.rnd() * (1.5 + 14 * (this.avance || 0)); }
      if ((this.bilan = (this.bilan || 0) - dt) <= 0) {
        this.bilan = 2;
        const l = p.camps.filter(c => c !== j.camp && p.joueurs.some(q => q.camp === c && !q.robot));
        this.avance = l.length && !p.joueurs.some(q => q.camp === j.camp && !q.robot) ? Math.max(-0.06, Math.min(0.2, 0.03 + j.camp.avancement() - Math.max(...l.map(c => c.avancement())))) : 0;
      }
      const k = 0.88 - 1.4 * (this.avance || 0);
      e.x *= k; e.y *= k;
      return e;
    }

    penser(p, dt) {
      const j = p.joueurs[this.i], s = { x: 0, y: 0, action: false, charger: false, attraper: false };
      j.robot = true;
      this.appui -= dt; this.reflexion -= dt;
      const taper = () => { if (this.appui <= 0) { s.action = !j.avant.action; if (s.action) this.appui = this.tempo; } };
      if (j.etourdi > 0 || j.air) return s;
      if (j.tenuPar !== null) { this.gigote = (this.gigote || 0) + dt; if (this.gigote > 0.4) { s.charger = !j.avant.charger; if (s.charger) this.gigote = 0; } return s; }
      // Rancunier : après une farce, il rend parfois la pareille.
      if (j.rancune !== undefined) {
        const q = p.joueurs[j.rancune]; j.rancune = undefined;
        if (q.camp !== j.camp ? this.rnd() < 0.35 : !q.robot && this.rnd() < 0.5) this.cible = { q, t: 5 };
      }
      if (!j.tronc && !j.poste && !j.porte) this.provoquer(p, j, dt);
      if (this.cible) {
        const { q } = this.cible, d = dist(q, j);
        if ((this.cible.t -= dt) < 0 || q.etourdi > 0 || q.air || q.tenuPar !== null || j.tronc || j.poste || j.porte) this.cible = null;
        else {
          const v = d < 120 ? this.unite(j, q) : this.vers(p, j, q, 40, 0);
          if (v) { s.x = v.x; s.y = v.y; }
          if (this.cible.vol) { // il faut le toucher pour lui prendre l'objet des mains
            if (!q.porte) this.cible = null; else if (p.copainProche(j) === q) { s.attraper = !j.avant.attraper; if (s.attraper) { this.cible = null; this.plan = null; } }
          } else if (d < 105 && j.recharge <= 0) { s.charger = !j.avant.charger; this.cible = null; }
          return s;
        }
      }

      if (j.poste) {
        const autre = p.voisin(j), sc = j.scie;
        if (!autre) { this.ensemble = 0; if (p.peutSolo(j)) taper(); return s; }
        this.ensemble = (this.ensemble || 0) + dt;
        if (j.poste === 'scie') {
          if (sc.dernier !== j.cote && (sc.dernier >= 0 || this.ensemble > 1.2 || autre.robot && j.cote === 0)) taper();
          // un rival tient l'autre bout sans scier : on le chasse
          this.bloque = sc.traits === this.vu ? (this.bloque || 0) + dt : 0; this.vu = sc.traits;
          if (this.bloque > 4 && autre.camp !== j.camp) { this.bloque = 0; s.action = false; s.charger = true; this.cible = { q: autre, t: 3 }; }
        }
        else { // attend que l'autre tire, puis suit aussitôt
          const a = j.camp.appuis[autre.cote];
          if (p.t - a < 0.3 && p.t - a > 0.1) s.action = !j.avant.action;
          else if (autre.robot && j.cote === 0) { if (this.appui <= 0) { s.action = true; this.appui = 1.2; } }
        }
        return s;
      }
      if (j.tronc) {
        const t = j.tronc, autre = t.porteurs[1 - j.bout];
        if (!autre && !p.peutSolo(j)) { // quelqu'un attend sur un autre tronc : on le rejoint
          if (p.joueurs.some(q => q.camp === j.camp && q.tronc && q.tronc !== t && !q.tronc.porteurs[1 - q.bout] && (!q.robot || q.i < j.i)) || p.joueurs.some(q => q.camp === j.camp && q.poste && !p.voisin(q))) { taper(); this.plan = null; }
          return s;
        }
        if (autre && !autre.robot && autre.camp === j.camp) { // suit le joueur
          const e = autre.derniere || { x: 0, y: 0 };
          s.x = e.x; s.y = e.y;
          return s;
        }
        // Priorité à la scie pour que l'autre binôme ne s'arrête pas.
        const camp = j.camp, scie = p.planchesManquantes(camp) > 0 && this.scieLibre(p, camp);
        const v = scie ? this.vers(p, t, scie, 100, 2) : camp.reste('poteau') > 0 ? this.vers(p, t, camp.site, 185, 2) : null;
        const d = camp.dist(t);
        if (v && !scie && d < 125) Object.assign(v, this.unite(t, camp.site));
        // tronc coincé dans un recoin : on le secoue dans une autre direction
        if ((this.ronde = (this.ronde || 0) + dt) > 2) {
          if (this.repere && dist(this.repere, t) < 24) { this.ecart = 0.8; this.angle = this.rnd() * 6.283; }
          this.ronde = 0; this.repere = { x: t.x, y: t.y };
        }
        if (v && this.ecart > 0) { this.ecart -= dt; v.x = Math.cos(this.angle); v.y = Math.sin(this.angle); }
        if (v) { s.x = v.x; s.y = v.y; } else if (j.bout === 0 || !autre || autre.camp !== j.camp) taper();
        return s;
      }

      const pl = this.plan;
      if (!pl || !(j.recolte > 0) && (this.reflexion <= 0 || (pl.quoi === 'prendre' && (!p.objets.includes(pl.o) || !j.camp.categorie(pl.o))))) {
        this.plan = this.decider(p, j);
        // Une fois sur la plaque, on y reste tant que ça sert.
        this.reflexion = (this.plan.quoi === 'plaque' ? 1.5 : this.plan.mode === 1 ? 2.5 : 0.7) * (0.7 + this.rnd() * 0.6);
      }
      const q = this.plan, c = p.contexte(j);
      const sol = p.ouvert && dansRect(j.x, j.y, p.carte.enclos, 30) ? 1 : q.quoi === 'livrer' && p.ouvert ? 1 : 0; // de l'intérieur de l'enclos, on passe par le portail
      j.but = q.o || null;
      let v = null;
      switch (q.quoi) {
        case 'livrer':
          if (c && c.quoi === 'poser') taper(); else v = this.vers(p, j, j.camp.site, 185, sol);
          if (j.camp.dist(j) < 90 && c && c.quoi !== 'poser') v = this.unite(j, j.camp.site);
          break;
        case 'jeter': taper(); break;
        case 'prendre':
          if (c && c.quoi === 'prendre' && c.o === q.o) taper();
          else v = dist(j, q.o) < 45 ? this.unite(j, q.o) : this.vers(p, j, q.o, 30, q.mode || sol);
          break;
        case 'tronc': {
          const b = p.bouts(q.o)[q.k];
          if (c && c.quoi === 'tronc' && c.t === q.o && c.k === q.k) taper();
          else v = dist(j, b) < 60 ? this.unite(j, b) : this.vers(p, j, b, 40, sol);
          break;
        }
        case 'poste':
          if (c && c.quoi === 'poste') taper(); else v = dist(j, q.o) < 50 ? this.unite(j, q.o) : this.vers(p, j, q.o, 40, sol);
          break;
        case 'plaque':
          if (dist(j, q.o) > 12) v = dist(j, q.o) < 40 ? this.unite(j, q.o) : this.vers(p, j, q.o, 30, sol);
          break;
        case 'arracher':
          if (q.c.alarme > 0 || !q.c.arrachable()) { this.plan = null; break; }
          this.reflexion = Math.max(this.reflexion, 0.5); if ((q.t = (q.t || 0) + dt) > 9) { this.plan = null; break; }
          if (j.recolte > 0) s.action = true;
          else if (c && c.quoi === 'arracher') taper();
          else v = dist(j, q.o) < 60 ? this.unite(j, q.c.site) : this.vers(p, j, q.o, 40, sol);
          break;
        case 'recolter':
          if (j.recolte > 0) s.action = true;
          else if (c && c.quoi === 'recolter') taper();
          else v = dist(j, q.o) < 70 ? this.unite(j, q.o) : this.vers(p, j, q.o, 62, sol);
          break;
      }
      if (v && !s.action) {
        const k = 0.92;
        s.x = v.x * k; s.y = v.y * k;
        this.coince = Math.hypot(j.x - (this.ax || 0), j.y - (this.ay || 0)) < 0.4 ? this.coince + dt : 0;
        if (this.coince > 0.6) { this.detour = 0.4; this.sens = this.rnd() < 0.5 ? 1 : -1; this.coince = 0; }
        // il peut aussi tourner en rond dans un recoin : il s'en écarte alors au hasard
        if ((this.ronde = (this.ronde || 0) + dt) > 1.5) {
          if (this.repere && dist(this.repere, j) < 24) { this.ecart = 0.45; this.angle = this.rnd() * 6.283; }
          this.ronde = 0; this.repere = { x: j.x, y: j.y };
        }
        if (this.ecart > 0) { this.ecart -= dt; s.x = Math.cos(this.angle); s.y = Math.sin(this.angle); }
        else if (this.detour > 0) { this.detour -= dt; [s.x, s.y] = [-s.y * this.sens, s.x * this.sens]; }
      }
      this.ax = j.x; this.ay = j.y;
      return s;
    }
  }
  racine.Robot = Robot;
})(typeof JEU !== 'undefined' ? JEU : globalThis);
