/* Une course : conduite, chocs, objets, dangers, ordis. Aucun dessin ici, tout se passe en unités du monde et en secondes.
   Les étoiles (sur 6) sont ce que le joueur voit ; le reste s'en déduit. */
const DINOS = [
  { id: 'raptor', nom: 'Raptor', vitesse: 4, accel: 4, mania: 4, poids: 3, r: 1.3, mot: 'Bon partout' },
  { id: 'rex', nom: 'T-Rex', vitesse: 6, accel: 2, mania: 2, poids: 5, r: 1.65, mot: 'Fonce en ligne droite' },
  { id: 'trice', nom: 'Tricératops', vitesse: 5, accel: 2, mania: 2, poids: 6, r: 1.65, mot: 'Dégage tout le monde' },
  { id: 'compso', nom: 'Compso', vitesse: 2, accel: 6, mania: 6, poids: 1, r: 1.1, mot: 'Vif, mais tout léger' },
  { id: 'ankylo', nom: 'Ankylo', vitesse: 3, accel: 3, mania: 4, poids: 5, r: 1.6, mot: 'Solide dans la mêlée' },
  { id: 'pachy', nom: 'Pachy', vitesse: 3, accel: 6, mania: 3, poids: 3, r: 1.3, mot: 'Repart comme une fusée' },
  { id: 'stego', nom: 'Stégosaure', vitesse: 5, accel: 3, mania: 3, poids: 4, r: 1.6, mot: 'Rapide et costaud' },
  { id: 'micro', nom: 'Microraptor', vitesse: 4, accel: 3, mania: 6, poids: 2, r: 1.15, mot: 'Colle aux virages' },
];
const OBJETS = {
  gigot: { nom: 'Gigot', aide: true, mot: 'Un coup de fouet' }, caillou: { nom: 'Caillou', mot: 'Assomme celui de devant' }, bouse: { nom: 'Bouse', mot: 'Fait déraper derrière toi' },
  lasso: { nom: 'Lasso', mot: 'Accroche celui de devant' }, ruche: { nom: 'Ruche', mot: 'Pique, et se refile en se touchant' }, cri: { nom: 'Cri de T-Rex', mot: 'Repousse tout le monde' },
  totem: { nom: 'Totem', aide: true, mot: 'Protège d’un coup' }, geant: { nom: 'Potion géante', aide: true, mot: 'Écrase les autres' }, meteore: { nom: 'Météorite', mot: 'Tombe sur la tête du premier' },
};
/* chances de tirer chaque objet : en tête, au milieu, en queue de course */
const CHANCES = { gigot: [2, 3, 3], caillou: [3, 3, 2], bouse: [4, 2, 0.5], lasso: [0, 2.6, 2.4], ruche: [0, 2, 2], cri: [1.5, 2, 1.5], totem: [3, 1.5, 1], geant: [0, 0.8, 2.2], meteore: [0, 0.8, 1.8] };
const POINTS = [10, 8, 6, 5, 4, 3, 2, 1], NIVEAUX = { facile: 0.9, normal: 0.965, costaud: 1.02 };
const TAU_ = Math.PI * 2, ecart = (a, b) => { let d = (a - b) % TAU_; if (d > Math.PI) d -= TAU_; if (d < -Math.PI) d += TAU_; return d; }, entre = (v, a, b) => v < a ? a : v > b ? b : v;
const VMAX = 15.4, PIQURE = 5, FIN_ATTENTE = 25;

class Course {
  /* joueurs : [{ no, dino, equipe, robot }]. options : { tours, objets, niveau, hasard } */
  constructor(piste, joueurs, o = {}) {
    this.piste = piste; this.tours = o.tours || 4; this.objets = o.objets !== false; this.niveau = NIVEAUX[o.niveau] || NIVEAUX.normal; this.alea = o.hasard || Math.random;
    this.t = 0; this.evts = []; this.tirs = []; this.pieges = []; this.meteores = []; this.betes = []; this.finie = false; this.finT = null; this.prochBombe = 4; this.prochTroupeau = 5; this.sensT = 1;
    this.oeufs = piste.oeufs.map(p => ({ ...p, t: 0 }));
    this.js = joueurs.map((j, i) => {
      const D = DINOS[j.dino] || DINOS[0], s = -(3.4 + i * 1.9), q = piste.pos(s, [-2.7, 0.9, -0.9, 2.7][i % 4]);
      return { no: j.no, dino: j.dino, D, equipe: j.equipe, robot: !!j.robot, x: q.x, z: q.z, a: q.a, vx: 0, vz: 0, h: 0, vh: 0, s: ((s % piste.L) + piste.L) % piste.L, dist: s, tour: 0, rang: i + 1, r0: D.r, r: D.r, masse: 0.65 + D.poids * 0.27,
        vmax: VMAX - 0.35 + D.vitesse * 0.52, acc: 8.2 + D.accel * 1.3, giro: 2.65 + D.mania * 0.25, adh: 5 + D.mania * 0.72,
        objet: null, tirage: 0, boost: 0, charge: 0, derape: false, asp: 0, sonne: 0, tourne: 0, ecrase: 0, inv: 0, coupT: 0, coupA: 0, cible: null, bouclier: 0, geant: 0, abeilles: 0, corde: null, chute: 0, porte: 0, perdu: 0, envers: 0, tope: 0, aideT: 0, fini: false, tempsFin: null, surSol: 1,
        ia: { o: (this.alea() - 0.5) * 5, t: this.alea() * 3, obj: 0, coup: 0, der: 0 }, stats: { coups: 0, touches: 0, chutes: 0, aides: 0, vols: 0, boosts: 0 }, meilleurTour: null, debutTour: 0 };
    });
    this.classer();
  }
  ev(nom, x, z, d) { this.evts.push({ nom, x, z, ...d }); }
  allies(a, b) { return a !== b && a.equipe === b.equipe; }
  libre(j) { return !(j.chute > 0 || j.porte > 0 || j.fini); }
  /* peut-on lui faire du mal ? un totem absorbe le coup */
  touchable(j, par, silencieux) {
    if (!this.libre(j) || j.inv > 0 || (par && this.allies(par, j))) return false;
    if (j.geant > 0) { if (!silencieux) this.ev('rate', j.x, j.z, { no: j.no }); return false; }
    if (j.bouclier > 0) { j.bouclier = 0; j.inv = 0.5; this.ev('bouclier', j.x, j.z, { no: j.no }); return false; }
    return true;
  }
  assommer(j, d, par, force = 1) { if (!this.touchable(j, par)) return false; j.sonne = Math.max(j.sonne, d); j.tourne = force; j.vx *= 0.35; j.vz *= 0.35; j.boost = 0; j.charge = 0; j.derape = false; j.corde = null; j.inv = d + 0.9; j.stats.touches++; if (par) par.stats.coups++; return true; }

  maj(dt, cmds) {
    if (this.finie) return; this.t += dt; const P = this.piste;
    for (const j of this.js) {
      for (const k of ['boost', 'inv', 'coupT', 'coupA', 'bouclier', 'geant', 'tope', 'aideT', 'ecrase', 'sonne']) if (j[k] > 0) j[k] = Math.max(0, j[k] - dt);
      if (j.tirage > 0 && (j.tirage -= dt) <= 0) { j.tirage = 0; j.objet = this.tirer(j); this.ev('objet', j.x, j.z, { no: j.no, objet: j.objet }); }
      j.r = j.r0 * (j.geant > 0 ? 1.55 : 1);
      const c = j.robot || j.fini || !cmds[j.no] ? this.penser(j, dt) : cmds[j.no]; this.conduire(j, c, dt);
    }
    this.chocs(dt); this.liens(dt); this.lancers(dt); this.dangers(dt); this.classer(); this.arrivees();
  }

  /* Un élan se gagne en tenant un vrai virage : tourner dans l'autre sens vide la charge, et il faut un temps minimum.
     Sans cela, zigzaguer en ligne droite allait plus vite que courir droit. Crans : 0,75 (0,4 s au moins) et 1,6 (0,95 s). */
  chargeDerape(j, d, dt) {
    j.derapeT += dt; const s = Math.sign(d); if (!s) return; if (!j.derapeS) j.derapeS = s;
    if (s === j.derapeS) j.charge += Math.abs(d) * 0.62; else if ((j.charge -= Math.abs(d) * 1.7) <= 0) { j.charge = 0; j.derapeS = s; j.derapeT = 0; }
    const t = j.derapeT; j.charge = Math.min(2.2, j.charge, t < 0.4 ? t / 0.4 * 0.74 : t < 0.95 ? 0.76 + (t - 0.4) / 0.55 * 0.83 : 2.2);
  }

  /* ---------- Conduite : le dino va où on pointe, plus ou moins vite selon sa maniabilité ---------- */
  conduire(j, c, dt) {
    const P = this.piste;
    if (j.chute > 0) { j.chute -= dt; j.h -= dt * 9; j.vx *= 0.96; j.vz *= 0.96; j.x += j.vx * dt; j.z += j.vz * dt; if (j.chute <= 0) { j.chute = 0; j.porte = 1.15; j.deX = j.x; j.deZ = j.z; const q = this.retour(j); Object.assign(j, { versX: q.x, versZ: q.z, versA: q.a, vx: 0, vz: 0 }); this.ev('porte', j.x, j.z, { no: j.no }); } return; }
    if (j.porte > 0) { j.porte -= dt; const k = 1 - Math.max(0, j.porte) / 1.15, e = k * k * (3 - 2 * k); j.x = j.deX + (j.versX - j.deX) * e; j.z = j.deZ + (j.versZ - j.deZ) * e; j.h = 3.2 * Math.sin(Math.min(1, k * 1.4 + 0.12) * Math.PI / 2) * (k > 0.85 ? (1 - k) / 0.15 : 1); j.a = j.versA; if (j.porte <= 0) { j.porte = 0; j.h = 0; j.inv = 1.4; j.vx = Math.sin(j.a) * 9; j.vz = Math.cos(j.a) * 9; const q = P.suivre(j.x, j.z, j.s); this.avancer(j, q.p); this.ev('pose', j.x, j.z, { no: j.no }); } return; }
    const V = c.volant; /* au téléphone, le dino court tout seul : le pouce le fait tourner, et déraper sans tourner le freine */ let m = V !== undefined ? (c.tiers && Math.abs(V) < 0.22 && !j.derape ? 0.3 : 1) : Math.min(1, Math.hypot(c.x || 0, c.z || 0)); const air = j.h > 0.05, sonne = j.sonne > 0 || j.ecrase > 0;
    let fx = Math.sin(j.a), fz = Math.cos(j.a), f = j.vx * fx + j.vz * fz; const vit = Math.hypot(j.vx, j.vz);
    if (sonne) m = 0;
    /* le terrain */
    const S = P.sol(j.x, j.z); let glace = 0, boue = S.p.boue && S.bord < 0; for (const z of P.zones) if ((z.x - j.x) ** 2 + (z.z - j.z) ** 2 < z.r * z.r) { if (z.type === 'boue') boue = true; else glace = 1; }
    if (P.theme === 'glacier') glace = Math.max(glace, 0.35); if (air) glace = boue = 0; j.surGlace = glace > 0.5; j.surBoue = !!boue;
    let max = j.vmax * (j.robot && !j.fini ? this.niveau : 1); const tete = this.premier; if (tete && tete !== j) max *= 1 + entre((tete.dist - j.dist) / P.L * 0.16, 0, 0.07);
    if (boue && j.boost <= 0 && j.geant <= 0) max *= 0.7 - j.D.poids * 0.025; else if (S.bord > 0 && !air && j.boost <= 0) max *= 0.66; if (j.abeilles > 0) max *= 0.8; if (j.asp >= 1) max *= 1.12; if (j.fini) max *= 0.72; if (j.geant > 0) max *= 1.06; if (j.corde) max *= j.corde.traine ? 0.76 : 1.3;
    if (j.boost > 0) max *= 1.42;
    /* tourner */
    let diff = 0; if (m > 0.05) { diff = V === undefined ? ecart(Math.atan2(c.x, c.z), j.a) : 0; const lent = 1.35 - 0.45 * Math.min(1, vit / 18), g = j.giro * lent * (j.derape ? 1.5 : 1) * (glace > 0.5 ? 0.85 : 1) * (air ? 0.3 : 1); let d = entre(diff, -g * dt, g * dt); if (V !== undefined) { let tr = -V * g * (j.derape ? 1 : 0.82); if (Math.abs(V) < 0.1 && j.p) { const e = ecart(Math.atan2(j.p.tx, j.p.tz), j.a); if (Math.abs(e) < 0.6) tr = entre(e * 2.4, -0.9, 0.9); } d = tr * dt; diff = Math.abs(V) * 0.3; } j.a += d; j.virage = d / dt; if (j.derape) this.chargeDerape(j, d, dt); } else j.virage = 0;
    /* déraper : garder la gâchette dans un virage, relâcher pour bondir */
    const veut = !!c.tiers && m > 0.4 && vit > 6 && !air && !sonne; if (veut && !j.derape) { j.derape = true; j.charge = j.derapeT = j.derapeS = 0; } else if (!veut && j.derape) { j.derape = false; if (j.charge > 0.75 && !sonne) { const fort = j.charge > 1.6; j.boost = Math.max(j.boost, fort ? 1.05 : 0.55); j.stats.boosts++; this.ev('elan', j.x, j.z, { no: j.no, fort }); } j.charge = 0; }
    /* avancer, puis laisser l'adhérence manger ce qui part de travers */
    fx = Math.sin(j.a); fz = Math.cos(j.a); f = j.vx * fx + j.vz * fz; let lx = j.vx - fx * f, lz = j.vz - fz * f; const but = max * m * (1 - 0.55 * Math.min(1, Math.abs(diff) / 2.2)) * (j.derape ? 0.95 : 1);
    if (!air) {
      if (f < but) f = Math.min(but, f + j.acc * (j.boost > 0 ? 3.2 : 1) * (glace > 0.5 ? 0.7 : 1) * (1.25 - 0.75 * entre(f / max, 0, 1)) * dt); else f = Math.max(but, f - (sonne ? 16 : m < 0.05 ? 13 * (glace > 0.5 ? 0.4 : 1) : 11) * dt);
      const adh = (j.derape ? 2.6 : j.adh) * (glace > 0.5 ? 0.3 : glace ? 0.62 : 1) * (sonne || j.pousse > 0 ? 0.45 : 1), g = Math.exp(-adh * dt); lx *= g; lz *= g;
    }
    if (j.pousse > 0) j.pousse -= dt;
    if (j.tourne && sonne) j.a += j.tourne * 11 * dt; else j.tourne = 0;
    j.vx = fx * f + lx; j.vz = fz * f + lz; j.x += j.vx * dt; j.z += j.vz * dt;
    /* en l'air */
    if (air || j.vh > 0) { j.vh -= 30 * dt; j.h += j.vh * dt; if (j.h <= 0) { j.h = 0; j.vh = 0; this.ev('terre', j.x, j.z, { no: j.no }); } }
    this.bords(j); if (!this.libre(j)) { if (!j.fini) return; }
    /* où en est-on sur le circuit ? */
    const q = P.suivre(j.x, j.z, j.s); this.avancer(j, q.p); if (q.d > q.p.demi + 4.5) { j.perdu += dt; if (j.perdu > 1.3) { j.perdu = 0; this.tomber(j, true); return; } } else j.perdu = 0;
    const sens = Math.sin(j.a) * q.p.tx + Math.cos(j.a) * q.p.tz; j.envers = sens < -0.35 && vit > 3 && !sonne ? j.envers + dt : 0;
    /* tremplins, flèches, œufs, obstacles */
    if (!air) for (const t of P.sauts) { const d = P.tour(q.p.s - t.s); if (d > -2.2 && d < 0.6 && sens > 0.3 && !(j.vh > 0)) { const v = Math.max(16, vit); j.vx = Math.sin(j.a) * v; j.vz = Math.cos(j.a) * v; j.vh = 30 * (t.l + 5.5) / v / 2; j.h = 0.06; this.ev('saut', j.x, j.z, { no: j.no }); } }
    if (!air) for (const e of P.fleches) if ((e.x - j.x) ** 2 + (e.z - j.z) ** 2 < (j.r + 1.1) ** 2 && j.boost < 0.55 && sens > 0) { j.boost = 0.75; this.ev('fleche', j.x, j.z, { no: j.no }); }
    if (!j.fini) for (const e of this.oeufs) { if (e.t > 0 || (e.x - j.x) ** 2 + (e.z - j.z) ** 2 > (j.r + 0.95) ** 2 || !this.objets) continue; e.t = 4.5; if (!j.objet && !j.tirage) j.tirage = 0.75; this.ev('oeuf', e.x, e.z, { no: j.no }); }
    if (!air) for (const o of P.obstacles) { const dx = j.x - o.x, dz = j.z - o.z, d = Math.hypot(dx, dz) || 0.01, R = j.r * 0.85 + o.r; if (d < R) { const nx = dx / d, nz = dz / d, v = j.vx * nx + j.vz * nz; j.x = o.x + nx * R; j.z = o.z + nz * R; if (v < 0) { j.vx -= nx * v * 1.5; j.vz -= nz * v * 1.5; if (v < -7) { this.ev('mur', j.x - nx * j.r, j.z - nz * j.r, { no: j.no, v: -v }); j.boost = 0; } } } }
    if (!sonne && !j.fini) { if (c.second) this.coup(j); if (c.action) this.utiliser(j); }
  }
  avancer(j, p) { const d = this.piste.tour(p.s - j.s); j.s = p.s; j.dist += d; j.p = p; const t = Math.floor(j.dist / this.piste.L); if (t > j.tour) { j.tour = t; if (t > 0) { const d_ = this.t - j.debutTour; if (!j.meilleurTour || d_ < j.meilleurTour) j.meilleurTour = d_; j.debutTour = this.t; if (t < this.tours) this.ev('tour', j.x, j.z, { no: j.no, tour: t + 1 }); } } }
  bords(j) {
    const S = this.piste.sol(j.x, j.z); if (j.h < 0.1 && !j.fini && S.p.trou && S.bord < 0) return this.tomber(j);
    if (S.hors + j.r * 0.35 <= 0) return; const s = Math.sign(S.o) || 1, vide = s > 0 ? S.p.vd : S.p.vg;
    if (vide && !j.fini) { if (S.hors > 0.1 && j.h < 0.1) this.tomber(j); return; }
    /* la muraille : on glisse le long, en y laissant un peu de vitesse */
    const nx = (S.p.x - j.x) / S.d, nz = (S.p.z - j.z) / S.d, e = S.hors + j.r * 0.35; j.x += nx * e; j.z += nz * e; const v = j.vx * nx + j.vz * nz; if (v < 0) { j.vx -= nx * v * 1.25; j.vz -= nz * v * 1.25; if (v < -6) { this.ev('mur', j.x - nx * j.r, j.z - nz * j.r, { no: j.no, v: -v }); j.vx *= 0.8; j.vz *= 0.8; } }
  }
  tomber(j, perdu) { if (j.chute > 0 || j.porte > 0) return; Object.assign(j, { chute: perdu ? 0.05 : 0.6, boost: 0, derape: false, charge: 0, corde: null, abeilles: 0, sonne: 0, tirage: 0, vh: 0, ecrase: 0 }); if (perdu) return; j.stats.chutes++; const par = j.pousseur && this.t - j.pousseurT < 2.2 ? j.pousseur : null; if (par) par.stats.coups++; this.ev('chute', j.x, j.z, { no: j.no, par: par && par.no }); }
  retour(j) { const P = this.piste; let s = j.s - 2.5; for (const t of P.sauts) { const d = P.tour(s - t.s); if (d > -9 && d < t.l + 3) s = t.s - 9; } for (let k = 0; k < 24 && P.obstacles.some(o => Math.hypot(o.x - P.pos(s).x, o.z - P.pos(s).z) < 4); k++) s -= 1; return P.pos(s); }

  /* ---------- Contacts ---------- */
  chocs() {
    const js = this.js.filter(j => this.libre(j));
    for (let i = 0; i < js.length; i++) for (let k = i + 1; k < js.length; k++) {
      const a = js[i], b = js[k], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, R = (a.r + b.r) * 0.92; if (d > R || Math.abs(a.h - b.h) > 1.2) continue;
      const nx = dx / d, nz = dz / d, ma = a.masse * (a.geant > 0 ? 4 : 1), mb = b.masse * (b.geant > 0 ? 4 : 1), T = ma + mb, e = R - d; a.x -= nx * e * mb / T; a.z -= nz * e * mb / T; b.x += nx * e * ma / T; b.z += nz * e * ma / T;
      if (this.allies(a, b)) { if (!a.tope && !b.tope) { a.tope = b.tope = 5; for (const j of [a, b]) { j.boost = Math.max(j.boost, 0.6); j.stats.aides++; } this.ev('tope', (a.x + b.x) / 2, (a.z + b.z) / 2, { no: a.no, autre: b.no }); } }
      else for (const [p, q, s] of [[a, b, 1], [b, a, -1]]) {
        if (p.abeilles > 0 && !(q.abeilles > 0) && !(q.immPiqure > this.t) && this.touchable(q, p)) { q.abeilles = Math.max(2.5, p.abeilles); p.abeilles = 0; p.immPiqure = this.t + 1.5; this.ev('refile', q.x, q.z, { no: q.no, par: p.no }); }
        if (p.geant > 0 && !(q.geant > 0) && q.ecrase <= 0 && this.touchable(q, p)) { q.ecrase = 1.1; q.inv = 2; q.vx *= 0.1; q.vz *= 0.1; q.stats.touches++; p.stats.coups++; this.ev('ecrase', q.x, q.z, { no: q.no, par: p.no }); }
        if (p.coupA > 0) this.porterCoup(p, q, nx * s, nz * s);
      }
      const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v > 0) { const J = v * 1.55 / (1 / ma + 1 / mb); a.vx -= nx * J / ma; a.vz -= nz * J / ma; b.vx += nx * J / mb; b.vz += nz * J / mb; if (v > 5.5) { this.ev('choc', (a.x + b.x) / 2, (a.z + b.z) / 2, { no: a.no, autre: b.no, v }); this.noterPousse(a, b); this.noterPousse(b, a); } }
    }
  }
  noterPousse(a, b) { b.pousseur = a; b.pousseurT = this.t; b.pousse = 0.25; }
  /* Coup d'épaule : vers le voisin le plus proche. Sur un rival, il l'envoie valser et lui chipe son objet. Sur un ami, il le propulse. */
  coup(j) {
    if (j.coupT > 0 || j.h > 0.3) return; j.coupT = 1.25; j.coupA = 0.24;
    if (j.corde && j.corde.traine) { const m = j.corde.par; m.corde = null; j.corde = null; this.ev('coupe', j.x, j.z, { no: j.no }); }
    let m = null, e = 1e9; for (const o of this.js) { if (o === j || !this.libre(o)) continue; const d = Math.hypot(o.x - j.x, o.z - j.z), b = Math.abs(ecart(Math.atan2(o.x - j.x, o.z - j.z), j.a)); if (d < j.r + o.r + 2.6 && b < 2.4 && d + b < e) { e = d + b; m = o; } }
    const a = m ? Math.atan2(m.x - j.x, m.z - j.z) : j.a, f = m ? 9 : 5; j.vx += Math.sin(a) * f; j.vz += Math.cos(a) * f; j.coupDir = ecart(a, j.a); this.ev('coup', j.x, j.z, { no: j.no });
  }
  porterCoup(p, q, nx, nz) {
    p.coupA = 0; if (!this.touchable(q, p)) return; const f = 13.5 * entre(Math.sqrt(p.masse * (p.geant > 0 ? 3 : 1) / q.masse), 0.7, 1.6); q.vx += nx * f; q.vz += nz * f; q.pousse = 0.5; q.boost = 0; q.derape = false; q.charge = 0; q.stats.touches++; p.stats.coups++; q.pousseur = p; q.pousseurT = this.t;
    let vol = null; if (q.objet && !p.objet && !p.tirage) { vol = p.objet = q.objet; q.objet = null; p.stats.vols++; } this.ev('percute', (p.x + q.x) / 2, (p.z + q.z) / 2, { no: q.no, par: p.no, vol });
  }
  liens(dt) {
    for (const j of this.js) {
      /* pousser un ami : le coup d'épaule marche aussi sans contact exact */
      if (j.coupA > 0) for (const o of this.js) if (this.allies(j, o) && this.libre(o) && !o.aideT && Math.hypot(o.x - j.x, o.z - j.z) < j.r + o.r + 0.7) { o.boost = Math.max(o.boost, 1.1); o.sonne = 0; o.aideT = 3; j.coupA = 0; j.stats.aides++; this.ev('propulse', o.x, o.z, { no: o.no, par: j.no }); break; }
      /* aspiration : rester dans le sillage d'un autre */
      let sil = false; const v = Math.hypot(j.vx, j.vz); if (v > 9 && this.libre(j) && j.sonne <= 0) for (const o of this.js) { if (o === j || !this.libre(o)) continue; const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz); if (d < 8.5 && d > 1.5 && Math.abs(ecart(Math.atan2(dx, dz), j.a)) < 0.32 && Math.abs(ecart(o.a, j.a)) < 0.6) { sil = true; break; } }
      const avant = j.asp; j.asp = entre(j.asp + (sil ? dt * 1.3 : -dt * 1.5), 0, 1.3); if (avant < 1 && j.asp >= 1) this.ev('sillage', j.x, j.z, { no: j.no });
      if (j.abeilles > 0) { j.abeilles -= dt; if (j.abeilles <= 0) { j.abeilles = 0; j.immPiqure = this.t + 1; } }
      /* la corde du lasso */
      const c = j.corde; if (!c || c.traine) continue; const o = c.cible; c.t -= dt; const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz) || 1;
      if (c.t <= 0 || !this.libre(o) || !this.libre(j) || d > 42 || this.piste.tour(o.s - j.s) < -1) { j.corde = null; if (o.corde && o.corde.par === j) o.corde = null; if (c.t <= 0 && this.libre(j)) j.boost = Math.max(j.boost, 0.5); }
    }
    for (const j of this.js) if (j.corde && j.corde.traine && (!j.corde.par.corde || j.corde.par.corde.cible !== j)) j.corde = null;
  }

  /* ---------- Objets ---------- */
  tirer(j) { const n = this.js.length, k = n < 2 ? 0.5 : (j.rang - 1) / (n - 1), l = Object.entries(CHANCES).map(([o, c]) => [o, n < 2 && !['gigot', 'totem', 'geant'].includes(o) ? 0 : k < 0.5 ? c[0] + (c[1] - c[0]) * k * 2 : c[1] + (c[2] - c[1]) * (k - 0.5) * 2]); let t = this.alea() * l.reduce((a, b) => a + b[1], 0); for (const [o, c] of l) if ((t -= c) <= 0) return o; return 'gigot'; }
  devant(j, max) { let m = null, e = 1e9; for (const o of this.js) { if (o === j || !this.libre(o)) continue; const d = o.dist - j.dist; if (d > 0.5 && d < max && d < e) { e = d; m = o; } } return m; }
  utiliser(j) {
    const o = j.objet; if (!o || j.abeilles > 0 && o !== 'cri') { if (o && !j.robot) this.ev('refus', j.x, j.z, { no: j.no }); return; }
    const fx = Math.sin(j.a), fz = Math.cos(j.a), P = this.piste, d = { no: j.no, objet: o };
    if (o === 'gigot') { j.boost = Math.max(j.boost, 1.5); }
    if (o === 'caillou') { let a = j.a, e = 0.62; for (const q of this.js) { if (q === j || !this.libre(q) || this.allies(q, j)) continue; const D = Math.hypot(q.x - j.x, q.z - j.z), b = ecart(Math.atan2(q.x + q.vx * D / 34 - j.x, q.z + q.vz * D / 34 - j.z), j.a); if (D < 26 && Math.abs(b) < e) { e = Math.abs(b); a = j.a + b; } } this.tirs.push({ par: j, x: j.x + Math.sin(a) * (j.r + 0.7), z: j.z + Math.cos(a) * (j.r + 0.7), vx: Math.sin(a) * 34, vz: Math.cos(a) * 34, t: 1.7, reb: 2 }); }
    if (o === 'bouse') { const q = { par: j, x: j.x - fx * (j.r + 1.5), z: j.z - fz * (j.r + 1.5), t: 30, neuf: 0.6 }; this.pieges.push(q); if (this.pieges.length > 14) this.pieges.shift(); }
    if (o === 'lasso') { const c = this.devant(j, 34); if (!c) { if (!j.robot) this.ev('refus', j.x, j.z, { no: j.no, mot: 'Personne devant' }); return; } const ami = this.allies(c, j); if (!ami && !this.touchable(c, j)) { j.objet = null; return; } j.corde = { cible: c, t: 2.3, ami }; if (!ami) { if (c.corde && !c.corde.traine) c.corde = null; c.corde = { traine: true, par: j }; } else c.boost = Math.max(c.boost, 0.8); d.autre = c.no; }
    if (o === 'ruche') { const c = this.premierRival(j, true); if (!c) { if (!j.robot) this.ev('refus', j.x, j.z, { no: j.no, mot: 'Personne devant' }); return; } this.tirs.push({ ruche: true, par: j, cible: c, x: j.x, z: j.z, t: 4, x0: j.x, z0: j.z, k: 0 }); }
    if (o === 'cri') { j.abeilles = 0; for (const q of this.js) { const dx = q.x - j.x, dz = q.z - j.z, D = Math.hypot(dx, dz); if (q === j || D > 9.5 || !this.touchable(q, j)) continue; const f = 15 * (1.3 - D / 12) / Math.sqrt(q.masse); q.vx += dx / (D || 1) * f; q.vz += dz / (D || 1) * f; q.pousse = 0.6; q.sonne = Math.max(q.sonne, 0.45); q.inv = 0.8; q.objet = null; q.boost = 0; q.pousseur = j; q.pousseurT = this.t; q.stats.touches++; j.stats.coups++; this.ev('effraye', q.x, q.z, { no: q.no }); } this.pieges = this.pieges.filter(p => Math.hypot(p.x - j.x, p.z - j.z) > 9.5); }
    if (o === 'totem') for (const q of this.js) if (q === j || (this.allies(q, j) && Math.hypot(q.x - j.x, q.z - j.z) < 9)) { q.bouclier = 9; q.abeilles = 0; if (q !== j) j.stats.aides++; }
    if (o === 'geant') { j.geant = 5.5; j.abeilles = 0; j.corde = null; }
    if (o === 'meteore') { const c = this.premierRival(j, false); if (!c) { if (!j.robot) this.ev('refus', j.x, j.z, { no: j.no, mot: 'Personne à viser' }); return; } this.meteores.push({ par: j, cible: c, x: c.x, z: c.z, t: 1.9, r: 3.6 }); d.autre = c.no; }
    j.objet = null; this.ev('utilise', j.x, j.z, d);
  }
  /* proche : le rival juste devant ; sinon celui qui mène */
  premierRival(j, proche) { const l = this.js.filter(o => o !== j && this.libre(o) && !this.allies(o, j)).sort((a, b) => b.dist - a.dist), dev = l.filter(o => o.dist > j.dist); return proche ? dev[dev.length - 1] || null : l[0] || null; }
  lancers(dt) {
    for (const t of this.tirs) {
      t.t -= dt;
      if (t.ruche) { const c = t.cible, dx = c.x - t.x, dz = c.z - t.z, d = Math.hypot(dx, dz) || 1, v = 30; t.x += dx / d * v * dt; t.z += dz / d * v * dt; t.h = Math.min(4, d * 0.35); if (!this.libre(c)) t.t = 0; else if (d < 1.6) { t.t = 0; if (this.touchable(c, t.par)) { c.abeilles = PIQURE; c.stats.touches++; t.par.stats.coups++; this.ev('abeilles', c.x, c.z, { no: c.no, par: t.par.no }); } } continue; }
      t.x += t.vx * dt; t.z += t.vz * dt; for (const j of this.js) if (j !== t.par && !this.allies(j, t.par) && this.libre(j) && j.h < 1.5 && Math.hypot(j.x - t.x, j.z - t.z) < j.r + 0.55) { t.t = 0; if (this.assommer(j, 0.95, t.par, this.alea() < 0.5 ? 1 : -1)) this.ev('assomme', j.x, j.z, { no: j.no, par: t.par.no }); break; }
      for (const o of this.piste.obstacles) if (Math.hypot(o.x - t.x, o.z - t.z) < o.r + 0.4) { t.t = 0; this.ev('mur', t.x, t.z, { v: 9 }); }
      const S = this.piste.sol(t.x, t.z), vide = S.o > 0 ? S.p.vd : S.p.vg; if (t.t > 0 && S.hors > 0 && !vide) { if (t.reb-- <= 0) { t.t = 0; } else { const nx = (S.p.x - t.x) / S.d, nz = (S.p.z - t.z) / S.d, v = t.vx * nx + t.vz * nz; if (v < 0) { t.vx -= 2 * v * nx; t.vz -= 2 * v * nz; } t.x += nx * S.hors; t.z += nz * S.hors; } this.ev('rebond', t.x, t.z); }
    }
    this.tirs = this.tirs.filter(t => t.t > 0);
    for (const p of this.pieges) { p.t -= dt; if (p.neuf > 0) p.neuf -= dt; for (const j of this.js) { if (!this.libre(j) || j.h > 0.4 || (j === p.par && p.neuf > 0) || this.allies(j, p.par) || Math.hypot(j.x - p.x, j.z - p.z) > j.r * 0.8 + 0.8) continue; if (j.inv > 0) continue; p.t = 0; const geant = j.geant > 0; if (this.assommer(j, 0.8, j === p.par ? null : p.par, this.alea() < 0.5 ? 1 : -1)) this.ev('glisse', p.x, p.z, { no: j.no }); else if (geant) this.ev('rate', p.x, p.z, {}); break; } }
    this.pieges = this.pieges.filter(p => p.t > 0); for (const e of this.oeufs) if (e.t > 0) e.t -= dt;
  }

  /* ---------- Dangers du décor ---------- */
  dangers(dt) {
    const D = this.piste.def; if (D.bombes && !this.finie && (this.prochBombe -= dt) <= 0) { this.prochBombe = D.bombes.tous * (0.7 + this.alea() * 0.6); const q = this.piste.pos(this.alea() * this.piste.L, (this.alea() - 0.5) * 7); if (!this.piste.en(q.s).trou) this.meteores.push({ x: q.x, z: q.z, t: 1.7, r: 2.7, lave: true }); }
    for (const m of this.meteores) { m.t -= dt; if (m.cible && m.t > 0.75 && this.libre(m.cible)) { m.x += (m.cible.x + m.cible.vx * 0.35 - m.x) * Math.min(1, dt * 9); m.z += (m.cible.z + m.cible.vz * 0.35 - m.z) * Math.min(1, dt * 9); } if (m.t > 0) continue;
      this.ev('boum', m.x, m.z, { r: m.r }); for (const j of this.js) if (j.h < 1.5 && Math.hypot(j.x - m.x, j.z - m.z) < m.r + j.r * 0.4 && j !== m.par && this.assommer(j, 1.05, m.par || null, 1)) { const a = Math.atan2(j.x - m.x, j.z - m.z); j.vx += Math.sin(a) * 7; j.vz += Math.cos(a) * 7; this.ev('assomme', j.x, j.z, { no: j.no }); } }
    this.meteores = this.meteores.filter(m => m.t > 0);
    const T = D.troupeau; if (T && (this.prochTroupeau -= dt) <= 0) { this.prochTroupeau = T.tous; const dx = T.a[0] - T.de[0], dz = T.a[1] - T.de[1], L = Math.hypot(dx, dz), a = Math.atan2(dx, dz); for (let i = 0; i < T.nb; i++) { const l = T.bete === 'mammouth' ? 5.5 : 1.7, o = T.bete === 'mammouth' ? 0 : (i % 2 ? 1 : -1) * (0.7 + this.alea()); this.betes.push({ type: T.bete, x0: T.de[0] - dx / L * i * l + dz / L * o, z0: T.de[1] - dz / L * i * l - dx / L * o, dx: dx / L, dz: dz / L, a, v: T.v, d: 0, L: L + i * l, r: T.bete === 'mammouth' ? 1.9 : 0.75, sens: 1, retour: !!T.retour, pause: 0 }); } this.ev('troupeau', T.de[0], T.de[1], { bete: T.bete }); }
    for (const b of this.betes) { if (b.pause > 0) { b.pause -= dt; if (b.pause <= 0) b.sens = -1; } else b.d += b.v * b.sens * dt; if (b.d >= b.L) { if (b.retour && b.sens > 0) { b.d = b.L; b.pause = b.pause > 0 ? b.pause : 0.8; } else b.mort = true; } if (b.sens < 0 && b.d < 0) b.mort = true; b.x = b.x0 + b.dx * b.d; b.z = b.z0 + b.dz * b.d;
      for (const j of this.js) { if (!this.libre(j) || j.h > 1) continue; const dx = j.x - b.x, dz = j.z - b.z, d = Math.hypot(dx, dz) || 1; if (d > j.r * 0.85 + b.r) continue; if (b.r > 1) { j.x = b.x + dx / d * (j.r * 0.85 + b.r); j.z = b.z + dz / d * (j.r * 0.85 + b.r); if (this.assommer(j, 0.7, null, 1)) { j.vx = dx / d * 13; j.vz = dz / d * 13; this.ev('assomme', j.x, j.z, { no: j.no }); } } else if (!b.vole) { b.vole = true; b.mort = true; j.vx *= 0.55; j.vz *= 0.55; this.ev('compso', b.x, b.z, { no: j.no }); } } }
    this.betes = this.betes.filter(b => !b.mort);
  }

  /* ---------- Classement et arrivée ---------- */
  classer() { const l = this.js.slice().sort((a, b) => (a.tempsFin ?? 1e9) - (b.tempsFin ?? 1e9) || b.dist - a.dist); l.forEach((j, i) => j.rang = i + 1); this.ordre = l; this.premier = l.find(j => !j.fini) || l[0]; }
  arrivees() {
    for (const j of this.js) if (!j.fini && j.dist >= this.tours * this.piste.L) { j.fini = true; j.tempsFin = this.t; Object.assign(j, { objet: null, tirage: 0, corde: null, abeilles: 0, geant: 0, derape: false }); this.classer(); this.ev('arrivee', j.x, j.z, { no: j.no, rang: j.rang }); if (this.finT === null) this.finT = FIN_ATTENTE; }
    if (this.finT !== null) { this.finT -= 1 / 60; const reste = this.js.filter(j => !j.fini); if (this.finT <= 0 || !reste.length || (!reste.some(j => !j.robot) && this.js.some(j => !j.robot))) { this.finie = true; this.classer(); } }
  }

  /* ---------- Les ordis ---------- */
  penser(j, dt) {
    const P = this.piste, I = j.ia, v = Math.hypot(j.vx, j.vz), al = this.alea; if ((I.t -= dt) <= 0) { I.t = 1.2 + al() * 2.5; I.o = (al() - 0.5) * 5.6; I.court = al() < (j.boost > 0 || j.objet === 'gigot' || j.D.poids < 3 ? 0.5 : 0.12); }
    const loin = 4.5 + v * 0.42; let q = P.pos(j.s + loin, 0), o = I.o; const p2 = P.en(j.s + loin * 2.1), p1 = P.en(j.s + 1), virage = ecart(Math.atan2(p2.tx, p2.tz), Math.atan2(p1.tx, p1.tz)); o -= entre(virage * 2.6, -2.7, 2.7); // coupe à la corde
    if (this.objets && !j.objet && !j.tirage && !j.fini) { let e = 13; for (const w of this.oeufs) { const d = P.tour(w.s - j.s); if (w.t <= 0 && d > 2 && d < e) { e = d; I.oeuf = w; } } if (e < 13 && I.oeuf && Math.abs(P.tour(I.oeuf.s - j.s)) < 13) { o = I.oeuf.o ?? 0; q = P.pos(Math.max(0, I.oeuf.s), 0); if (e < 5) q = P.pos(j.s + Math.max(5, e), 0); } }
    for (const B of P.branches) { const s0 = B[0].s, s1 = B[B.length - 1].s, d = P.tour(j.s - s0); if (I.court && d > -9 && j.s < s1 - 3 && (d < 3 || j.p && j.p.br)) { let k = 0; while (k < B.length - 1 && P.tour(B[k].s - j.s) < loin * 1.2) k++; q = { ...B[k] }; o = 0; } }
    const px = P.en(q.s), dir = (O) => ({ x: q.x - px.tz * O, z: q.z + px.tx * O }); let c = dir(entre(o, -3.4, 3.4));
    /* contourner ce qui gêne */
    const gene = [...P.obstacles.map(b => [b.x, b.z, b.r + 0.6]), ...this.pieges.filter(b => !this.allies(b.par, j)).map(b => [b.x, b.z, 1]), ...this.betes.filter(b => b.r > 1).map(b => [b.x, b.z, 2.4])];
    const dx = c.x - j.x, dz = c.z - j.z, D = Math.hypot(dx, dz) || 1; for (const [x, z, r] of gene) { const ux = x - j.x, uz = z - j.z, k = (ux * dx + uz * dz) / D; if (k < 0 || k > D + 3) continue; const l = (ux * -dz + uz * dx) / D, R = r + j.r; if (Math.abs(l) < R) { const s = l > 0 ? -1 : 1, m = (R - Math.abs(l) + 0.4) * s; c = { x: c.x + -dz / D * m * 1.6, z: c.z + dx / D * m * 1.6 }; } }
    let ax = c.x - j.x, az = c.z - j.z; const n = Math.hypot(ax, az) || 1; ax /= n; az /= n; const diff = Math.abs(ecart(Math.atan2(ax, az), j.a)), cmd = { x: ax, z: az, tiers: false, second: false, action: false };
    /* lever le pied avant un virage au bord du vide, ou sur la glace */
    const pr = Math.abs(virage) * v / (j.giro * 11) * (j.surGlace ? 1.5 : 1); if (pr > 1.1 && v > 11 && !j.fini) { const k = 0.72; cmd.x *= k; cmd.z *= k; }
    if (j.fini) return cmd;
    if (j.derape) cmd.tiers = diff > 0.12 || (j.charge < 0.8 && Math.abs(virage) > 0.5); else cmd.tiers = Math.abs(virage) > 0.85 && diff > 0.3 && v > 10 && !j.surGlace && I.der < this.t; if (!cmd.tiers && j.derape) I.der = this.t + 0.8;
    if (j.coupT <= 0 && I.coup < this.t) for (const b of this.js) { if (b === j || !this.libre(b)) continue; const d = Math.hypot(b.x - j.x, b.z - j.z) - j.r - b.r; if (d < 1.1) { I.coup = this.t + 0.5 + al() * 1.6 / this.niveau; if (al() < 0.55 * this.niveau) cmd.second = true; break; } }
    if (j.corde && j.corde.traine && al() < dt * 0.8) cmd.second = true;
    if (j.objet) { I.obj += dt; const O = j.objet, dev = this.js.some(b => b !== j && !this.allies(b, j) && this.libre(b) && Math.hypot(b.x - j.x, b.z - j.z) < 18 && Math.abs(ecart(Math.atan2(b.x - j.x, b.z - j.z), j.a)) < 0.45), pres = this.js.some(b => b !== j && !this.allies(b, j) && Math.hypot(b.x - j.x, b.z - j.z) < 7), dos = this.js.some(b => b !== j && !this.allies(b, j) && j.dist - b.dist > 2 && j.dist - b.dist < 14);
      if (I.obj > 0.7 + (1 - this.niveau) * 5) { const ok = O === 'gigot' ? Math.abs(virage) < 0.35 : O === 'caillou' ? dev : O === 'cri' ? pres : O === 'bouse' ? dos : O === 'totem' ? pres || I.obj > 3 : O === 'geant' ? pres || I.obj > 3 : true; if (ok || I.obj > 9) { cmd.action = true; I.obj = 0; } } } else I.obj = 0;
    return cmd;
  }
}
if (typeof module !== 'undefined') module.exports = { DINOS, OBJETS, CHANCES, POINTS, Course, NIVEAUX };
