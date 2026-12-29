/* La même course, vue du haut : on court dans toutes les directions sur une piste large.
   On évite surtout en passant à côté ; le saut dépanne et permet encore d'écraser un rival. */
const DEMI = 320;            // la piste va de -DEMI à DEMI en profondeur
const ALLURE = 410;          // vitesse de déplacement, plus lente qu'en vue de côté
const REPOS_SAUT = 1.8;      // secondes entre deux départs de saut
const EPAISSEUR = { compso: 30, ankylo: 62, ptero: 96, pachy: 44, tricera: 84, fouisseur: 58, raptor: 48, micro: 60 };

class AnimalHaut extends Animal {
  constructor(type, x, z) {
    super(type, x); this.z = this.z0 = z; this.e = EPAISSEUR[type]; this.vz = 0; this.base = 58; this.h = this.hauteur(0);
    if (type === 'pachy') this.vz = choix([-1, 1]) * alea(150, 230);
    if (type === 'ptero') this.vz = choix([-1, 1]) * alea(70, 150);
    if (type === 'compso') this.vz = alea(-35, 35);
  }
  hauteur(dans) { // les bêtes volantes rasent le sol : on les contourne, ou on saute par-dessus
    const t = this.t + dans; if (this.type === 'ptero') return 50 + Math.sin(t * 4 + this.phase) * 5; if (this.type === 'micro') return 45;
    return this.type === 'pachy' ? super.hauteur(dans) * 0.4 : 0;
  }
  zDans(dans) {
    const d = Math.max(0, dans - this.attente);
    if (this.type === 'micro') return this.z0 + Math.sin((this.t + dans) * 2.4 + this.phase) * 120;
    if (!this.vz) return this.z; let z = this.z + this.vz * d; const m = DEMI - 10; // rebond sur les bords
    for (let i = 0; i < 4 && Math.abs(z) > m; i++) z = Math.sign(z) * 2 * m - z; return z;
  }
  maj(dt, vit) {
    if (this.attente <= 0) { const z = this.zDans(dt); if (this.vz && Math.abs(this.z + this.vz * dt) > DEMI - 10) this.vz = -this.vz; this.z = z; }
    super.maj(dt, vit);
  }
}

class CourseHaut extends Course {
  constructor(joueurs) {
    super(joueurs); this.haut = true; this.rexZ = 0; const n = this.js.length;
    this.js.forEach((j, i) => { j.x = 250 + (i % 2) * 110; j.z = n > 1 ? (i / (n - 1) - 0.5) * 2 * Math.min(230, 55 * n) : 0; j.dx = 1; j.dz = 0; j.rSaut = 0; j.cerveau.butZ = alea(-200, 200); });
  }
  creer(type, dx, z) {
    if (z === undefined) { // une fois sur trois, la bête vise quelqu'un : rester immobile ne protège pas
      const v = this.vivants(); z = v.length && Math.random() < 0.35 ? choix(v).z + alea(-20, 20) : alea(-DEMI + 30, DEMI - 30); if (type === 'micro') z *= 0.55;
    }
    const a = new AnimalHaut(type, 0, borne(z, -DEMI + 20, DEMI - 20)); a.x = (a.alerte ? LARGEUR + 90 : LARGEUR + a.l / 2 + TEMPS_ANNONCE * (this.vit + a.v)) + (dx || 0); this.animaux.push(a); if (a.alerte) this.evt('alerte', a); return a;
  }
  apparitions(dt) {
    const n = this.niveau();
    if (this.troupeau > 0) { // le troupeau arrive en rangées, avec un passage qui se déplace
      this.troupeau -= dt;
      if (this.t >= this.proch) {
        const voies = 5, pas = 2 * (DEMI - 35) / (voies - 1); this.trou = borne((this.trou ?? 2) + choix([-1, 1, -2, 2]), 0, voies - 1);
        for (let i = 0; i < voies; i++) if (i !== this.trou && (n > 0.9 || i !== (this.trou + 2) % voies)) this.creer(choix(['ankylo', 'ankylo', 'tricera']), alea(-25, 25), -DEMI + 35 + i * pas);
        this.proch = this.t + 1.25 - 0.25 * Math.min(1, n);
      }
      if (this.troupeau <= 0) { this.proch = this.t + 1.8; this.prochTroupeau = this.t + 40; this.caisse(); } return;
    }
    if (this.t >= this.prochTroupeau && this.t > 30) { this.troupeau = 4.5 + n * 2; this.proch = this.t + 1.3; this.evt('troupeau'); return; }
    if (this.t < this.proch) return;
    const poids = a => a[2] * (a[0] === this.dernierType ? 0.45 : 1), l = ARRIVEES.filter(a => a[1] <= this.t); let s = l.reduce((q, a) => q + poids(a), 0) * Math.random(), type = l[0][0];
    for (const a of l) { s -= poids(a); if (s <= 0) { type = a[0]; break; } }
    this.dernierType = type; const a = this.creer(type);
    if (type === 'compso') { const k = 2 + Math.floor(Math.random() * (1 + 2.5 * n)); for (let i = 1; i < k; i++) this.creer('compso', i * 34, a.z + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 52).vz = a.vz; } // petite bande en flèche
    if (type === 'raptor' && Math.random() < n * 0.5) this.creer('raptor', 0);
    const base = 0.68 - 0.45 * Math.pow(Math.min(1, n), 0.6) - Math.max(0, n - 1) * 0.16; this.proch = this.t + Math.max(0.13, base) * alea(0.8, 1.25);
  }
  caisse() { super.caisse(); const c = this.caisses[this.caisses.length - 1]; c.h = 34; c.z = alea(-DEMI + 45, DEMI - 45); }

  /* cmd : { x, y, tient, sauter, pousser, aider, don } ; y déplace dans la profondeur */
  bouger(j, dt, c) {
    let x = c.x || 0, y = c.y || 0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const libre = j.sonne <= 0 && !j.chute && j.terre <= 0; j.rSaut = Math.max(0, j.rSaut - dt);
    const v = ALLURE * (j.enclume > 0 ? 0.6 : 1) * (j.lent > 0 ? 0.3 : 1), sens = j.vertige > 0 ? -1 : 1;
    j.vz += ((libre ? y * sens * v : 0) - j.vz) * Math.min(1, dt * (j.sol ? 16 : 10));
    if (libre && l > 0.3) { const n = Math.hypot(x, y); j.dx = x * sens / n; j.dz = y * sens / n; }
    const saut = c.sauter && j.rSaut <= 0, sol = j.sol;
    super.bouger(j, dt, { ...c, x: x * ALLURE / COURSE, y: 0, sauter: saut, aider: c.aider && !c.don }); if (sol && !j.sol && j.vh > 700) j.rSaut = REPOS_SAUT;
    if (libre && c.don && j.rAide <= 0) this.aider(j, true);
    j.z = borne(j.z + (j.vz + j.kz) * dt, -DEMI, DEMI); j.kz *= Math.exp(-dt * 4.5);
    if (j.appui && Math.abs(j.appui.z - j.z) > j.appui.e / 2 + 16) { j.appui = null; j.sol = false; }
  }
  aTerre(j) { super.aTerre(j); j.kz *= 0.3; }
  voisin(j, portee, devant) {
    let m = null, md = portee;
    for (const o of this.js) { if (o === j || !o.vivant || Math.abs(o.h - j.h) > 85 || (devant && o.equilibre > 0)) continue; const dx = o.x - j.x, dz = o.z - j.z, l = Math.hypot(dx, dz), d = l + (devant && dx * j.dx + dz * j.dz < -0.15 * l ? 45 : 0); if (d < md) { md = d; m = o; } }
    return m;
  }
  pousser(j) {
    const o = this.voisin(j, 115, true); super.pousser(j); if (!o) return;
    const dx = o.x - j.x, dz = o.z - j.z, l = Math.hypot(dx, dz) || 1; j.dx = dx / l; j.dz = dz / l; o.kx = j.dx * POUSSEE; o.kz = j.dz * POUSSEE; o.fx = j.dx; o.fz = j.dz; // on vole dans la direction de la poussée
  }
  entreJoueurs(dt) {
    const v = this.vivants();
    for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) {
      const a = v[i], b = v[k], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l > 58) continue;
      for (const [p, q] of [[a, b], [b, a]]) {
        const rival = p.equipe !== q.equipe; if (!(rival || p.tient) || p.chute || p.vh >= -150 || p.hAvant < q.h + 70 || p.h >= q.h + 86) continue;
        p.vh = rival && !p.tient ? 900 : 1150; p.coupe = false; p.h = q.h + 86; q.ecrase = 0.25;
        if (rival) { q.lent = TEMPS_RALENTI; this.viser(q, p); p.coups++; } this.evt('tete', p, { sur: q.no, rival });
      }
      if (l < 50 && Math.abs(a.h - b.h) < 50) { const ux = l ? dx / l : 0, uz = l ? dz / l : 1, f = (50 - l) * 4 * dt; a.x = borne(a.x - ux * f, BORD_G, BORD_D); b.x = borne(b.x + ux * f, BORD_G, BORD_D); a.z = borne(a.z - uz * f, -DEMI, DEMI); b.z = borne(b.z + uz * f, -DEMI, DEMI); }
    }
  }
  ecarte(j, a) { return Math.abs(j.z - a.z) > a.e / 2 + 14; }
  blesser(j, a) { super.blesser(j, a); const d = j.z - (a.z ?? j.z); j.kz = d ? Math.sign(d) * 160 : 0; j.fx = -1; j.fz = 0; }
  majEsprit(j, dt, c) { if (j.mort >= 1.6) { j.z = borne(j.z + (c.y || 0) * 480 * dt, -DEMI, DEMI); if (Math.hypot(c.x, c.y || 0) > 0.3) { j.dx = c.x; j.dz = c.y || 0; } } super.majEsprit(j, dt, c); }
  /* Le T-rex change de couloir pour viser le plus attardé */
  aPortee(j) { return j.x < GUEULE && Math.abs(j.z - this.rexZ) < 120; }
  majRex(dt) {
    const v = this.vivants().filter(j => j.inv <= 0).sort((a, b) => a.x - b.x)[0], but = v && v.x < 420 ? v.z : 0; if (this.t >= T_REX_ARRIVE) this.rexZ += borne(but - this.rexZ, -230 * dt, 230 * dt);
    super.majRex(dt);
  }

  /* ---------- Robots ---------- */
  /* Les bêtes qui peuvent atteindre ce robot dans la seconde, avec leurs positions à venir */
  menaces(j) {
    const c = j.cerveau, l = [];
    for (const a of this.animaux) {
      if (!c.retard.has(a)) c.retard.set(a, Math.random() > c.adresse ? alea(1.1, 2.4) : 0.15);
      if (a.t < c.retard.get(a) || a.x > 1650 || a.x < j.x - 420 || a.xDans(0.95, this.vit) - a.l / 2 > j.x + 460) continue;
      const pts = []; for (let i = 0; i < 20; i++) { const b = a.boite(i * 0.05, this.vit); pts.push(b && { ...b, z: a.zDans(i * 0.05) }); } l.push({ e: a.e / 2 + 24, pts });
    }
    return l;
  }
  dangerHaut(j, act, betes) {
    const pas = 0.05, vmax = ALLURE * (j.enclume > 0 ? 0.6 : 1); let x = j.x, z = j.z, vx = j.vx + j.kx, vz = j.vz + j.kz, h = j.h, vh = j.vh, sol = j.sol, r = j.x + act.x * 120 < 260 ? 0.5 : 0;
    if (act.saut && sol) { vh = SAUT * (j.enclume > 0 ? 0.78 : 1); sol = false; }
    for (let i = 1; i < 19; i++) {
      const k = sol ? 0.55 : 0.4; vx += (act.x * vmax - vx) * k; vz += (act.y * vmax - vz) * k; x = borne(x + vx * pas, BORD_G, BORD_D); z = borne(z + vz * pas, -DEMI, DEMI);
      if (!sol) { vh -= GRAVITE * pas; h += vh * pas; if (h <= 0) { h = 0; sol = true; } }
      for (const q of betes) {
        const b = q.pts[i], b0 = q.pts[i - 1]; if (!b || Math.abs(z - b.z) > q.e || x + 24 < b.g || x - 24 > (b0 || b).d || h > b.b + b.H + 6 || h + 90 < b.b) continue;
        return r + 1.4 - i * pas;
      }
    }
    return r;
  }
  penser(j, dt) {
    const c = j.cerveau, cmd = c.cmd; cmd.sauter = cmd.pousser = cmd.aider = cmd.don = false; c.t -= dt; if (c.t > 0) return cmd; c.t = 0.05;
    if (!j.vivant) { cmd.x = Math.sin(this.t * 0.7 + j.no * 2); cmd.y = Math.cos(this.t * 0.5 + j.no); cmd.sauter = Math.random() < 0.02; return cmd; }
    if (this.t > c.butT) { c.butT = this.t + alea(1.5, 4); c.but = alea(300, 950); c.butZ = alea(-DEMI + 40, DEMI - 40); const k = this.caisses.find(k => k.x < 1450 && k.x > j.x + 80); if (k && Math.random() < 0.55) { c.but = Math.min(1100, k.x - 160); c.butZ = k.z; } }
    let best = Infinity, m = null; const betes = this.menaces(j), dejaX = c.act ? c.act.x : 0, dejaY = c.act ? c.act.y : 0;
    for (const a of ACTIONS_HAUT) {
      if (a.saut && (!j.sol || j.rSaut > 0)) continue;
      const s = this.dangerHaut(j, a, betes) * 10 + (a.saut ? 0.9 : 0) + (a.x || a.y ? 0.04 : 0) + Math.hypot(borne(j.x + a.x * 80, 0, 1600) - c.but, borne(j.z + a.y * 80, -DEMI, DEMI) - c.butZ) / 700 + (a.x === dejaX && a.y === dejaY ? -0.03 : 0); if (s < best) { best = s; m = a; }
    }
    if (Math.hypot(j.x - c.but, j.z - c.butZ) < 50 && !m.saut && best < 1 && this.dangerHaut(j, ACTIONS_HAUT[0], betes) === 0) m = ACTIONS_HAUT[0];
    c.act = m; const s = j.vertige > 0 && Math.random() < 0.85 ? -1 : 1; cmd.x = m.x * s; cmd.y = m.y * s; cmd.sauter = !!m.saut; cmd.tient = !!m.saut;
    const cible = c.rancune && c.rancune.t > this.t && j.rPousse <= 0 && best < 5 && this.voisin(j, 110, true);
    if (cible && cible.equipe === c.rancune.equipe && Math.random() < 0.6) cmd.pousser = true;
    else if (best < 2 && Math.random() < 0.05) { const o = this.voisin(j, 110, true); if (o && o.equipe !== j.equipe) cmd.pousser = Math.random() < 0.2; else if (o && j.vies === VIES && o.vies === 1) cmd.don = true; }
    return cmd;
  }
}
const ACTIONS_HAUT = [{ x: 0, y: 0 }, ...[[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]].map(([x, y]) => ({ x, y })), { x: 0, y: 0, saut: 1 }, { x: 0.7, y: 0, saut: 1 }];
