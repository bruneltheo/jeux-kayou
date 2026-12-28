/* Mode Battle : une arène fermée, chacun part d'un endroit différent et tire sur les autres.
   Reprend les pilotes, les poussées et les tirs du Parcours ; seuls changent la vie (en points), la visée et la fin. */
/* Force de chaque ptéro en Battle, réglée sur des centaines de parties entre ordis */
const DUEL = [1.3, 1.92, 0.75, 1.5, 0.58, 0.62, 1.85, 0.57];
const PAS_DUEL = [1, 1, 1.7, 1, 1, 1.5, 1, 1]; // les gros tirs sont plus rares, et font plus mal
const FOIS = 6; // un tir enlève 6 fois ses dégâts du Parcours
/* Arènes : blocs [x, y, demi-largeur, demi-hauteur] */
const ARENES = [
  [[800, 460, 70, 70], [480, 300, 45, 45], [1120, 300, 45, 45], [480, 620, 45, 45], [1120, 620, 45, 45]],
  [[560, 460, 35, 150], [1040, 460, 35, 150], [800, 250, 110, 35], [800, 670, 110, 35]],
  [[800, 330, 35, 105], [800, 640, 35, 75], [440, 460, 105, 35], [1160, 460, 105, 35]],
  [[620, 330, 70, 35], [980, 590, 70, 35], [420, 590, 35, 70], [1180, 330, 35, 70], [800, 460, 35, 35]],
  [[800, 460, 180, 35], [400, 280, 35, 70], [1200, 640, 35, 70], [400, 640, 70, 35], [1200, 280, 70, 35]],
];
class Battle extends Partie {
  /* regle : nombre de manches à gagner, ou 'chrono' (2 minutes, on revient après chaque chute) */
  constructor(joueurs, { mode = 'solo', regle = 3, defi = 'normal', vue = 'haut' } = {}) {
    super(joueurs, { mode: mode === 'equipes' ? 'equipes' : 'solo', defi, vue }); this.battle = true; this.chrono = regle === 'chrono'; this.but = this.chrono ? 0 : Math.max(1, +regle || 3); this.reste = 120; this.manche = 0; this.nids = this.nidsMax = 0;
    this.ordre = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5); this.plans = ARENES.map((_, i) => i).sort(() => Math.random() - 0.5);
    for (const j of this.js) Object.assign(j, { pvMax: 85 + PTEROS[j.esp].vie * 23, kos: 0, victoires: 0, oeufT: 0, dash: 0, verrou: null }); this.nouvelleManche();
  }
  get allure() { return 0.92; }
  get portee() { return 1; }
  get combat() { return this.phase === 'combat'; }
  camp(j) { return this.mode === 'equipes' ? j.equipe : j.no; }
  get camps() { return [...new Set(this.js.filter(j => !j.oeuf).map(j => this.camp(j)))]; }
  semer() { return 0; }

  nouvelleManche() {
    this.commencerEre(this.ordre[this.manche % 6]); this.evts = this.evts.filter(e => e.nom !== 'ere'); this.objets = []; this.apres = []; this.zone = 1.35; this.zoneT = 0; this.objetT = 4; this.dangerT = 14; this.vainqueur = null; const P = ARENES[this.plans[this.manche % 5]]; this.murs = P.map(([x, y, l, h]) => ({ x, y, l, h }));
    /* Départs répartis sur un grand ovale, les équipiers côte à côte ; tout tourne d'un cran à chaque manche */
    const l = this.js.slice().sort((a, b) => this.camp(a) - this.camp(b)), n = l.length; l.forEach((j, i) => { const a = Math.PI + (i + this.manche + (this.mode === 'equipes' ? 0 : 0)) * Math.PI * 2 / n; this.poser(j, 800 + Math.cos(a) * 640, 470 + Math.sin(a) * 235); j.sup = Math.min(j.sup, 0.5); }); this.manche++; this.changer('pret'); this.dire('manche', 800, 400, { manche: this.manche });
  }
  poser(j, x, y) {
    if (j.tient) this.lacher(j); if (j.tenu) this.lacher(j.tenu); Object.assign(j, { x, y, vx: 0, vy: 0, pv: j.pvMax, oeuf: false, sonne: 0, aile: 0, repos: 0, inv: 0, lent: 0, abri: 0, glisse: 0, pousse: 0, boulet: 0, enclume: 0, aimant: 0, rage: 0, tornade: 0, bulle: false, bulleP: 0, elan: 0, arme: 1, verrou: null, vise: Math.atan2(460 - y, 800 - x), couve: 0 });
    const w = this.dansMur(x, y, 40); if (w) j.y = w.y + (y < w.y ? -1 : 1) * (w.h + 60);
  }

  maj(dt, cmds) {
    if (this.finie) return; this.t += dt; this.phaseT += dt; const p = this.phaseT; if (this.phase === 'pret') { this.tenirPlace(dt, cmds); if (p > 2.4) { this.changer('combat'); this.dire('go', 800, 400); } return; }
    this.piloter(dt, cmds); for (const f of this.file) f.t -= dt; const prets = this.file.filter(f => f.t <= 0); this.file = this.file.filter(f => f.t > 0); for (const f of prets) f.f();
    for (const j of this.js) j.coeurs = j.oeuf ? 0 : Math.max(1, Math.ceil(j.pv / j.pvMax * j.max));
    if (this.phase === 'combat') {
      this.zoneMaj(dt); if ((this.objetT -= dt) < 0) { this.objetT = Math.max(2.6, 5.5 - 0.35 * this.n); this.semerObjet(); }
      if ((this.dangerT -= dt) < 0) { this.dangerT = 11; const d = this.E.danger; this.danger(d, d === 'missiles' || d === 'fleches' ? 2 : d === 'grille' ? 1 : 5); this.dire('danger', 800, 300); }
      if (this.chrono) { this.reste -= dt; if (this.reste <= 0) { this.changer('bilan'); this.vainqueur = null; } } else if (this.camps.length < 2) { this.vainqueur = this.camps[0] ?? null; for (const j of this.js) if (this.camp(j) === this.vainqueur) j.victoires++; this.changer('bilan'); this.dire('mancheFinie', 800, 400, { camp: this.vainqueur }); }
    } else if (this.phase === 'bilan') { this.balles = []; this.rayons = []; if (p > 2.8) { if (this.chrono || this.js.some(j => j.victoires >= this.but)) return this.terminer(true); this.nouvelleManche(); return; } }
    this.betesMaj(dt); this.tirsMaj(dt); this.rayonsMaj(dt); this.objetsMaj(dt);
  }
  /* Avant le départ, on peut déjà viser, pas bouger */
  tenirPlace(dt, cmds) { for (const j of this.js) { const c = !j.robot && cmds && cmds[j.no]; if (c && Math.hypot(c.x, c.y) > 0.4) this.tournerVers(j, Math.atan2(c.y, c.x), 12 * dt); } }
  terminer(g) { super.terminer(g); }

  /* ---------- Zone qui se resserre, objets, coups ---------- */
  rayonZone() { return [1010 * this.zone, 520 * this.zone]; }
  horsZone(x, y) { const [a, b] = this.rayonZone(); return ((x - 800) / a) ** 2 + ((y - 460) / b) ** 2 > 1; }
  zoneMaj(dt) {
    this.zoneT += dt; if (!this.chrono) this.zone = this.zoneT < 20 ? 1.35 : Math.max(0.24, 1.35 - (this.zoneT - 20) / 24); else this.zone = 1.35;
    for (const j of this.js) if (!j.oeuf && this.zone < 1.3 && this.horsZone(j.x, j.y)) { j.pv -= (9 + this.zoneT * 0.25) * dt; j.brule = 0.3; if (j.pv <= 0) this.tomber(j); } else j.brule = Math.max(0, (j.brule || 0) - dt);
    this.murs = this.murs.filter(w => { const dehors = this.zone < 1 && this.horsZone(w.x, w.y); if (dehors) this.dire('boum', w.x, w.y, { r: 70 }); return !dehors; });
  }
  semerObjet() { let x, y, n = 0; do { x = alea(180, 1420); y = alea(200, 740); } while (n++ < 40 && (this.dansMur(x, y, 60) || (this.zone < 1.3 && this.horsZone(x, y)) || this.js.some(j => !j.oeuf && Math.hypot(j.x - x, j.y - y) < 170))); this.offrir(choix(['coeur', 'coeur', 'plume', 'plume', 'totem', 'corne', 'enclume']), x, y); this.objets.at(-1).vx = 0; }
  prendre(j, o) { if (o.type === 'coeur') { j.pv = Math.min(j.pvMax, j.pv + 45); this.dire('objet', j.x, j.y, { no: j.no, type: 'coeur' }); return; } super.prendre(j, o); if (o.type === 'totem') for (const k of this.js) if (k.bulle) k.bulleP = 45; }
  touchable(j) { return !j.oeuf && j.inv <= 0 && this.phase === 'combat'; }
  /* Tout passe par ici : tirs, dangers, chocs */
  degats(j, d, de) {
    if (j.oeuf || this.phase !== 'combat') return false; if (j.bulle) { j.bulleP = (j.bulleP || 45) - d; if (j.bulleP <= 0) { j.bulle = false; this.dire('bulle', j.x, j.y, { no: j.no }); } return false; }
    j.pv -= d; j.flash = Math.max(j.flash, 0.07); j.blesseT = this.t; if (de && de !== j) { this.charger(de, d / 190); j.par = de.no; j.pousse = Math.max(j.pousse, 1.8); de.stats.touches = (de.stats.touches || 0) + 1; } this.charger(j, d / 320); if (j.pv <= 0) this.tomber(j); return true;
  }
  aie(j, source) { if (!this.touchable(j)) return; const de = j.pousse > 0 && this.js.find(k => k.no === j.par); j.inv = 0.7; if (this.degats(j, source && source.large ? 28 : 20, de)) { this.dire('touche', j.x, j.y, { no: j.no, fort: true }); if (de && !j.oeuf) this.dire('envoye', j.x, j.y, { no: j.no, de: de.no }); } }
  bousculer(j, k, ux, uy, v, sonne, n) { super.bousculer(j, k, ux, uy, v, sonne, n); k.inv = 0; this.degats(k, 11, j); }
  tomber(j) {
    if (j.oeuf) return; const de = this.js.find(k => k.no === j.par && k !== j); if (de && j.pousse > 0) { if (!this.allies(de, j)) { de.kos++; de.stats.tues++; de.sup = Math.min(1, de.sup + 0.3); } this.dire('ko', j.x, j.y, { no: j.no, de: de.no }); } else this.dire('ko', j.x, j.y, { no: j.no });
    super.tomber(j); this.evts = this.evts.filter(e => e.nom !== 'oeuf'); j.vx = j.vy = 0; j.oeufT = 0; j.dash = 0; j.sup = Math.min(j.sup, 0.6);
  }
  finDesOeufs() { /* les manches décident de la fin */ }
  /* Tombé, on devient un œuf volant : on ne tire plus, mais on peut encore foncer dans les autres */
  oeufMaj(j, dt, c) {
    if (j.tenu) { const p = j.tenu; j.x = p.x; j.y = p.y + 66; return; } c = c || {}; j.oeufT += dt; j.dash = Math.max(0, j.dash - dt); const k = 1 - Math.exp(-(j.dash > 2.6 ? 1 : 5) * dt); j.vx = approche(j.vx, (c.x || 0) * 330, k); j.vy = approche(j.vy, (c.y || 0) * 330, k); if ((c.aile || c.tir) && j.dash <= 0 && this.phase === 'combat') { const n = Math.hypot(c.x || 0, c.y || 0) || 1; j.vx = (c.x || (n === 1 && !c.y ? 1 : 0)) / n * 1000; j.vy = (c.y || 0) / n * 1000; j.dash = 3; this.dire('aile', j.x, j.y, { no: j.no }); }
    j.x = borne(j.x + j.vx * dt, 60, 1540); j.y = borne(j.y + j.vy * dt, HAUT + 20, BAS); j.couve = 1 - j.dash / 3;
    if (Math.hypot(j.vx, j.vy) > 520) for (const q of this.js) { const X = q.x - j.x, Y = q.y - j.y, d = Math.hypot(X, Y) || 1; if (q === j || q.oeuf || d > 74 || q.sonne > 0 || this.allies(j, q)) continue; q.sonne = 0.5; q.vx = X / d * 850; q.vy = Y / d * 850; q.par = j.no; q.pousse = 1.5; j.vx *= -0.4; j.vy *= -0.4; j.stats.coups++; this.dire('bonk', q.x, q.y, { no: q.no, de: j.no }); }
    if (this.chrono && j.oeufT > 2.5) { let m = [800, 460], dm = -1; for (const [x, y] of [[180, 220], [1420, 220], [180, 700], [1420, 700], [800, 180], [800, 740]]) { const d = Math.min(...this.js.filter(k => k !== j && !k.oeuf && !this.allies(j, k)).map(k => Math.hypot(k.x - x, k.y - y)), 2000); if (d > dm) { dm = d; m = [x, y]; } } this.poser(j, ...m); j.inv = 1.6; this.dire('eclos', j.x, j.y, { no: j.no }); }
  }

  /* ---------- Visée : le stick oriente ; garder le tir appuyé accroche le rival le plus proche de l'axe ---------- */
  tournerVers(j, a, max) { let d = a - j.vise; d = Math.atan2(Math.sin(d), Math.cos(d)); j.vise += borne(d, -max, max); j.vise = Math.atan2(Math.sin(j.vise), Math.cos(j.vise)); return Math.abs(d); }
  rivauxDe(j) { return this.js.filter(k => k !== j && !k.oeuf && !this.allies(j, k)); }
  viser(j, c, x, y, dt) {
    if (j.robot) return; const st = Math.hypot(x, y) > 0.35, a0 = Math.atan2(y, x); if (!c.tir) j.verrou = null;
    if (c.tir) { if (j.verrou && (j.verrou.oeuf || Math.hypot(j.verrou.x - j.x, j.verrou.y - j.y) > 900)) j.verrou = null; if (!j.verrou) { let m = null, dm = 1e9; for (const k of this.rivauxDe(j)) { const d = Math.hypot(k.x - j.x, k.y - j.y), q = Math.atan2(k.y - j.y, k.x - j.x) - j.vise, e = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); if (d < 760 && e < 0.75 && d * (0.4 + e) < dm) { dm = d * (0.4 + e); m = k; } } j.verrou = m; } }
    if (j.verrou) { const P = PTEROS[j.esp], k = j.verrou, t = Math.min(0.7, Math.hypot(k.x - j.x, k.y - j.y) / P.v) * 0.55; this.tournerVers(j, Math.atan2(k.y + k.vy * t - j.y, k.x + k.vx * t - j.x), 6.5 * dt); } else if (st) this.tournerVers(j, a0, 13 * dt);
  }
  /* ---------- Tirs ---------- */
  feu(j) { super.feu(j); j.tir *= PAS_DUEL[j.esp]; }
  proie(s) { const de = this.js[s.j]; let m = null, dm = 620; for (const k of this.rivauxDe(de)) { const d = Math.hypot(k.x - s.x, k.y - s.y); if (d < dm) { dm = d; m = k; } } return m; }
  exploser(s) { if (!s.boum) return; this.dire('boum', s.x, s.y, { r: s.boum * 0.7, petit: true }); const de = this.js[s.j]; for (const k of this.rivauxDe(de)) { const X = k.x - s.x, Y = k.y - s.y, d = Math.hypot(X, Y) || 1; if ((s.vus && s.vus.has(k)) || d > s.boum + 20) continue; this.degats(k, s.d * FOIS * 0.45 * DUEL[de.esp], de); k.vx += X / d * 420; k.vy += Y / d * 420; k.glisse = 0.25; this.dire('touche', k.x, k.y, { no: k.no }); } }
  tirSurPilote(s) {
    const de = this.js[s.j]; if (!de) return; const r = (s.r || 12) + 25;
    for (const j of this.js) {
      if (j === de || j.oeuf || j.tenu === de || de.tenu === j || j.boulet > 0 || j.inv > 0.4 || (s.vus && s.vus.has(j))) continue; const d = Math.hypot(j.x - s.x, j.y - s.y), ami = this.allies(de, j);
      if (!ami && j.aile > 0 && d < 84 && !s.retour) { const q = this.vers(s.x, s.y, de, 1100); s.vx = q[0]; s.vy = q[1]; s.j = this.js.indexOf(j); s.retour = true; s.guide = s.portee = s.boomerang = s.rebond = 0; s.vus = null; j.stats.renvois++; this.dire('renvoi', s.x, s.y); return; }
      if (d > r) continue; if (ami) continue;
      const v = Math.hypot(s.vx, s.vy) || 1, lourd = s.d > 3; (s.vus = s.vus || new Set()).add(j); this.degats(j, s.d * FOIS * DUEL[de.esp], de); this.dire('touche', s.x, s.y, { no: j.no, fort: lourd }); const po = Math.min(620, 40 + s.d * 85) / PTEROS[j.esp].poids; j.vx += s.vx / v * po; j.vy += s.vy / v * po; if (lourd) j.glisse = 0.25;
      if (j.lent <= 0 && j.abri <= 0) { j.lent = lourd ? 0.9 : 0.45; j.lentK = lourd ? 0.5 : 0.7; j.abri = j.lent + 1; }
      if (s.rebond > 0) { s.rebond--; const X = s.x - j.x, Y = s.y - j.y, q = Math.hypot(X, Y) || 1; s.vx = X / q * v; s.vy = Y / q * v; } else if (s.perce-- > 0) { /* continue */ } else { s.fini = true; this.exploser(s); } return;
    }
  }
  tornadeRivaux(j) { for (const k of this.rivauxDe(j)) { const X = k.x - j.x, Y = k.y - j.y, d = Math.hypot(X, Y) || 1; if (d < 165) { this.degats(k, 5 * DUEL[j.esp], j); k.vx += X / d * 160 - Y / d * 160; k.vy += Y / d * 160 + X / d * 160; k.glisse = 0.2; this.dire('touche', k.x, k.y, { no: k.no }); } } }

  /* Les blocs de l'arène sont solides ; y être projeté fait mal */
  contacts(dt) {
    super.contacts(dt); const r = 34; for (const j of this.js) { if (j.y < 176) { j.y = 176; j.vy = Math.max(j.vy, 0); } if (j.y > 790) { j.y = 790; j.vy = Math.min(j.vy, 0); } }
    for (const j of this.js) for (const w of this.murs) { const X = j.x - w.x, Y = j.y - w.y, px = w.l + r - Math.abs(X), py = w.h + r - Math.abs(Y); if (px <= 0 || py <= 0) continue; const v = Math.hypot(j.vx, j.vy); if (!j.oeuf && j.sonne > 0 && j.pousse > 0 && !j.mur && v > 420) { j.mur = true; j.sonne += 0.3; this.degats(j, 14, this.js.find(k => k.no === j.par)); this.dire('mur', j.x, j.y, { no: j.no }); } const q = j.sonne > 0 ? -0.6 : 0; if (px < py) { j.x += Math.sign(X || 1) * px; j.vx = Math.sign(j.vx) === -Math.sign(X) ? j.vx * q : j.vx; } else { j.y += Math.sign(Y || 1) * py; j.vy = Math.sign(j.vy) === -Math.sign(Y) ? j.vy * q : j.vy; } }
  }

  /* ---------- Résultats ---------- */
  points(j) { return this.chrono ? j.kos : j.victoires; }
  totalEquipe(e) { const l = this.js.filter(j => j.equipe === e); return !l.length ? 0 : this.chrono ? l.reduce((s, j) => s + j.kos, 0) : l[0].victoires; }
  classement() {
    const eq = this.mode === 'equipes', cle = j => this.camp(j), pts = j => { const l = eq ? this.js.filter(k => k.equipe === j.equipe) : [j]; return (this.chrono ? 0 : j.victoires * 1000) + l.reduce((s, k) => s + k.kos, 0) / (this.chrono ? 1 : l.length); };
    return this.js.slice().sort((a, b) => pts(b) - pts(a) || b.kos - a.kos).map(j => ({ j, rang: 1 + new Set(this.js.filter(k => pts(k) > pts(j)).map(cle)).size }));
  }
  etoiles() { return 0; }
}
/* Ordis en Battle : tournent autour de leur cible à la distance de leur arme, esquivent, visent avec un peu d'erreur */
const NIVEAUX = { 5: { err: 0.3, vif: 0.3, feu: 0.55 }, 3: { err: 0.17, vif: 0.55, feu: 0.8 }, 1: { err: 0.08, vif: 0.85, feu: 1 } };
function penserBattle(m, j, dt) {
  const ia = j.ia, N = NIVEAUX[m.D0.nids] || NIVEAUX[3], P = PTEROS[j.esp], c = { x: ia.x, y: ia.y, tir: false, aile: false, serre: false }; ia.t -= dt; ia.sens = ia.sens || choix([-1, 1]); if ((ia.sensT = (ia.sensT || 2) - dt) < 0) { ia.sensT = alea(0.8, 2.6); ia.sens *= -1; ia.e = alea(-N.err, N.err); ia.pause = Math.random() > N.feu ? alea(0.3, 0.9) : 0; } ia.pause = Math.max(0, (ia.pause || 0) - dt);
  if (j.tenu) { c.aile = Math.random() < dt * 5; return c; } if (j.tient) { ia.port = (ia.port || 0) + dt; if (ia.port > 0.4) { ia.port = 0; c.serre = true; const w = m.murs.reduce((a, b) => !a || Math.hypot(b.x - j.x, b.y - j.y) < Math.hypot(a.x - j.x, a.y - j.y) ? b : a, null); if (w) { const d = Math.hypot(w.x - j.x, w.y - j.y) || 1; c.x = (w.x - j.x) / d; c.y = (w.y - j.y) / d; } } return c; }
  const l = m.rivauxDe(j); if (!l.length) { c.x = c.y = 0; return c; } if (!ia.cible || ia.cible.oeuf || ia.t <= 0 && Math.random() < 0.06 || !l.includes(ia.cible)) ia.cible = l.reduce((a, k) => { const n = q => Math.hypot(q.x - j.x, q.y - j.y) + q.pv * 1.5 + (q === j.verrou ? -150 : 0) + (q.inv > 0 ? 400 : 0); return n(k) < n(a) ? k : a; });
  const k = ia.cible, D = Math.hypot(k.x - j.x, k.y - j.y) || 1;
  if (j.oeuf) { c.x = (k.x - j.x) / D; c.y = (k.y - j.y) / D; c.aile = D < 260 && Math.random() < dt * 1.5; return c; }
  /* Viser : avec un temps de retard et une erreur qui change */
  const t = Math.min(0.8, D / P.v) * N.vif, a = Math.atan2(k.y + k.vy * t - j.y, k.x + k.vx * t - j.x) + (ia.e || 0), ec = m.tournerVers(j, a, 7 * dt), loin = P.portee ? P.v * P.portee + 60 : P.boomerang ? 520 : 950;
  const cache = m.murs.some(w => { for (let q = 0.1; q < 1; q += 0.1) if (Math.abs(j.x + (k.x - j.x) * q - w.x) < w.l && Math.abs(j.y + (k.y - j.y) * q - w.y) < w.h) return true; return false; }); c.tir = ec < 0.5 && D < loin && !ia.pause && (!cache || !!P.rebond || !!P.boomerang || !!P.guide);
  if (j.sup >= 1 && !cache && D < (P.sup === 'tornade' || P.sup === 'epines' ? 330 : 620) && ec < 0.35 && Math.random() < dt * 2.5) { c.serre = true; return c; }
  if (ia.t > 0) return c; ia.t = 0.08 + Math.random() * 0.05; const v = P.vit * 0.92 * (j.lent > 0 ? j.lentK : 1); let mieux = 1e9, urgence = 0; let o = null, od = 380; for (const q of m.objets) { const d = Math.hypot(q.x - j.x, q.y - j.y); if (d < od && !(m.zone < 1.2 && m.horsZone(q.x, q.y))) { od = d; o = q; } }
  for (const [ax, ay] of DIRS) {
    let cout = 0; for (const q of [0.12, 0.3]) {
      const X = j.x + ax * v * q, Y = j.y + ay * v * q; if (X < 90 || X > 1510 || Y < 205 || Y > 765) cout += 120; for (const w of m.murs) { const p = Math.min(w.l + 62 - Math.abs(X - w.x), w.h + 62 - Math.abs(Y - w.y)); if (p > 0) cout += 60 + p * 5; }
      for (const s of m.tirs) { const de = m.js[s.j]; if (de === j || m.allies(de, j) || Math.abs(s.x - j.x) > 420) continue; const d = Math.hypot(s.x + s.vx * q - X, s.y + s.vy * q - Y); if (d < 85) cout += (85 - d) * 2.4 * N.vif * Math.min(2.5, 0.6 + s.d * 0.4); } for (const b of m.balles) { if (b.attente > 0.35) continue; const d = Math.hypot(b.x + b.vx * q - X, b.y + b.vy * q - Y); if (d < 80) cout += (80 - d) * 5; }
      for (const r of m.rayons) { const X3 = X - r.x, Y3 = Y - r.y, p = Math.abs(-X3 * Math.sin(r.a) + Y3 * Math.cos(r.a)); if (X3 * Math.cos(r.a) + Y3 * Math.sin(r.a) > 0 && p < 60) cout += (60 - p) * 6; } if (m.zone < 1.3 && ((X - 800) / (1010 * m.zone)) ** 2 + ((Y - 460) / (520 * m.zone)) ** 2 > 0.75) cout += 160 + Math.hypot(X - 800, Y - 460) * 0.4;
    }
    if (!ax && !ay) urgence = cout; const X = j.x + ax * 110, Y = j.y + ay * 110, d2 = Math.hypot(k.x - X, k.y - Y), veut = cache ? 160 : P.dist; cout += Math.abs(d2 - veut) * 0.5; const tx = -(k.y - j.y) / D * ia.sens, ty = (k.x - j.x) / D * ia.sens; cout -= (ax * tx + ay * ty) * 45; if (o) cout += Math.hypot(o.x - X, o.y - Y) * 0.55; if (cout < mieux) { mieux = cout; ia.x = c.x = ax; ia.y = c.y = ay; }
  }
  if (urgence > 260 && j.repos <= 0 && Math.random() < 0.12) c.aile = true; ia.coup = (ia.coup ?? 2) - 0.1; if (ia.coup < 0 && D < 170) { ia.coup = alea(2.5, 6); if (Math.random() < 0.7) { c.aile = true; ia.x = c.x = (k.x - j.x) / D; ia.y = c.y = (k.y - j.y) / D; } else if (D < 130) c.serre = true; }
  return c;
}
if (typeof module !== 'undefined') module.exports = { ...module.exports, Battle, ARENES, DUEL };
