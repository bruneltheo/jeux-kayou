/* Les règles de la survie. Aucun affichage ici : le reste du jeu lit cet état et la liste evts. */
if (typeof module !== 'undefined') { globalThis.Carte = require('./carte.js').Carte; }
const TAU_ = Math.PI * 2, borne_ = (v, a, b) => v < a ? a : v > b ? b : v, loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ecart = (a, b) => { let d = (a - b) % TAU_; if (d > Math.PI) d -= TAU_; if (d < -Math.PI) d += TAU_; return d; };
/* mêlée : degats, portee, arc (demi-angle), cd ; tir : v, vie */
const ARMES = {
  '': { nom: 'Mains nues', degats: 4, portee: 1.9, arc: 1.1, cd: 0.4, recul: 4 },
  Branche: { nom: 'Gourdin', degats: 9, portee: 2.6, arc: 1.2, cd: 0.46, recul: 7 },
  Lance: { nom: 'Lance', degats: 13, portee: 3.7, arc: 0.45, cd: 0.5, recul: 5 },
  'Lance-pierre': { nom: 'Lance-pierre', degats: 9, tir: 'caillou', v: 25, vie: 0.7, cd: 0.42, recul: 3 },
  Hache: { nom: 'Hache', degats: 23, portee: 2.7, arc: 1.25, cd: 0.74, recul: 8 },
  Boomerang: { nom: 'Boomerang', degats: 13, tir: 'Boomerang', v: 19, vie: 1.25, cd: 0.85, recul: 4, revient: true },
  Arc: { nom: 'Arc', degats: 19, tir: 'fleche', v: 32, vie: 0.65, cd: 0.62, recul: 4 },
  'Arbalète': { nom: 'Arbalète', degats: 40, tir: 'carreau', v: 38, vie: 0.6, cd: 1.15, recul: 9 },
  'Crache-feu': { nom: 'Crache-feu', degats: 5, portee: 6.2, arc: 0.42, cd: 0.1, recul: 1.2, feu: true },
};
const BETES = {
  compso: { nom: 'Compso', pv: 10, v: 6.3, marche: 2.2, degats: 5, r: 0.5, vue: 10, os: 0.45 },
  micro: { nom: 'Vole-lampe', pv: 14, v: 6.8, marche: 2.6, degats: 6, r: 0.5, vue: 17, os: 0.45, lumiere: true, vole: true },
  sanglier: { nom: 'Sanglier', pv: 46, v: 4.6, marche: 1.8, degats: 15, r: 0.9, vue: 11, os: 2, charge: 14 },
  raptor: { nom: 'Raptor', pv: 34, v: 7.5, marche: 2.8, degats: 10, r: 0.85, vue: 14, os: 1.5 },
  trice: { nom: 'Tricératops', pv: 150, v: 4.4, marche: 1.6, degats: 25, r: 1.7, vue: 12, os: 5, charge: 13 },
  rex: { nom: 'T-Rex', pv: 360, v: 6.5, marche: 3, degats: 32, r: 2, vue: 17, os: 14 },
};
const PRIX = { feu: 5, pont: 7, armure: 5, lame: 5, torche: 5 }, MAX_NIV = { armure: 3, lame: 3, torche: 2 };
/* huile : durée d'une lampe pleine, en secondes ; rode : pause entre deux meutes qui suivent la trace du groupe */
const NIVEAUX = {
  tranquille: { mal: 0.55, pv: 0.75, vue: 0.75, braises: 6, huile: 260, rode: 1.8 },
  normal: { mal: 1, pv: 1, vue: 1, braises: 3, huile: 180, rode: 1 },
  feroce: { mal: 1.35, pv: 1.3, vue: 1.2, braises: 2, huile: 140, rode: 0.7 },
  cauchemar: { mal: 1.6, pv: 1.45, vue: 1.35, braises: 1, huile: 110, rode: 0.55 },
};
const VITESSE = 6.4, DISCRET = 3.7, RAYON_LAMPE = 10.5, RAYON_NOIR = 2.6, ECART_X = 42, ECART_Z = 23, RELEVER = 1.8;
const TAMPON = 0.18; // un appui trop tôt est gardé ce temps-là, puis part dès que possible

/* de quel côté contourner un tronc ou un rocher : celui où il y a de la place */
const C_cote = (C, r, u, w) => { r.pente ??= C.pente(r.x, r.z); return -w * r.pente[0] + u * r.pente[1] >= 0 ? 1 : -1; };
class Partie {
  /* js : [{ no, robot }] ; o : { graine, niveau, taille, nuit (minutes) } */
  constructor(js, o = {}) {
    this.o = { niveau: 'normal', taille: 'normale', nuit: 18, ...o }; this.N = NIVEAUX[this.o.niveau] || NIVEAUX.normal; const nb = js.length, C = this.C = Carte.creer(o.graine || 1, { nb, taille: this.o.taille, niveau: this.o.niveau });
    this.t = 0; this.duree = this.o.nuit * 60; this.evts = []; this.fini = null; this.mortT = 0; this.braises = this.N.braises; this.perdues = 0; this.stock = { bois: 0, silex: 0, os: 0 }; this.gain = 0.75 + nb * 0.25; this.champs = new Map(); this.tours = 0;
    this.js = js.map((j, k) => ({ no: j.no, robot: !!j.robot, ...this.place(C.grotte, k), a: Math.PI / 2 - C.grotte.porte, vx: 0, vz: 0, r: 0.75, pv: 100, pvMax: 100, arme: '', lampe: true, huile: 1, niv: { armure: 0, lame: 0, torche: 0 }, ko: false, releve: 0, inv: 0, cd: 0, coup: 0, coupSens: 1, roule: 0, rouleCd: 0, touche: 0, cache: false, immobile: 0, brule: 0, gain: 0, stats: { bat: 0, degats: 0, releve: 0, matos: 0, ko: 0 } }));
    this.carte = { x: C.grotte.x + Math.cos(C.grotte.porte) * 3.4, z: C.grotte.z + Math.sin(C.grotte.porte) * 3.4, porteur: null }; this.coffres = C.coffres.map(c => ({ ...c, ouvert: false })); this.camps = C.camps.map(c => ({ ...c, allume: false })); this.ponts = C.ponts.map(p => ({ ...p, ok: !p.casse }));
    this.recoltes = C.recoltes.map(r => ({ ...r, reste: { bois: 3, silex: 3, baies: 2, resine: 1 }[r.type], t: 0 })); this.sols = []; this.tirs = []; this.betes = []; this.dernierCamp = null; this.sauf = 0; this.fait = { village: 0 };
    let n = 0; for (const m of C.meutes) for (let k = 0; k < m.nb; k++) { const T = BETES[m.type], a = k * 2.4 + m.i, d = k ? 1.3 + k * 0.5 : 0, q = this.degage(m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, T.r + 0.3), pv = T.pv * this.N.pv * (m.type === 'rex' ? 0.5 + nb * 0.5 : 1 + (nb - 1) * 0.14); this.betes.push({ id: n++, type: m.type, T, meute: m.i, x: q.x, z: q.z, maison: { ...q }, a: a * 3, pv, pvMax: pv, etat: m.dort ? 'dort' : 'ronde', dort: m.dort, alerte: 0, cd: 0, prep: 0, charge: 0, sonne: 0, oubli: 0, cible: null, v: 0, route: m.route, pas: k * 3, sens: 1, touche: 0, cri: 3, attaque: 0, mort: 0 }); }
    this.maille();
  }
  place(n, k) { const a = k * 2.399, r = k ? 1.3 + Math.sqrt(k) * 0.85 : 0, p = this.C.grotte.porte; return { x: n.x - Math.cos(p) * 1.5 + Math.cos(a) * r, z: n.z - Math.sin(p) * 1.5 + Math.sin(a) * r }; }
  evt(n, d) { this.evts.push({ n, ...d }); }

  /* ---------- Le terrain ---------- */
  barre(x, z) { for (const p of this.ponts) if (!p.ok) { const u = (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a), w = -(x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a); if (Math.abs(u) < 3 && Math.abs(w) < 7) return { p, u }; } return null; }
  degage(x, z, r) { const C = this.C; for (let k = 0; k < 5; k++) { const d = C.sol(x, z); if (d >= r) break; const [gx, gz] = C.pente(x, z); x += gx * (r - d); z += gz * (r - d); } const t = C.tronc(x, z, Math.min(r, 0.75)); if (t) { const u = x - t[1], w = z - t[2], l = Math.hypot(u, w) || 1, m = t[5] + Math.min(r, 0.75); x = t[1] + (l > 0.01 ? u / l : 1) * m; z = t[2] + (l > 0.01 ? w / l : 0) * m; } const b = this.barre(x, z); if (b) { const s = b.u < 0 ? -1 : 1; x += Math.cos(b.p.a) * (s * 3 - b.u); z += Math.sin(b.p.a) * (s * 3 - b.u); } return { x, z }; }
  libre(x, z, r = 0.4) { return this.C.sol(x, z) > r && !this.barre(x, z); }
  voit(a, b, marge = -0.4) { const d = loin(a, b), n = Math.ceil(d / 1.6); for (let k = 1; k < n; k++) if (this.C.masse(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n) < marge) return false; return true; }
  droit(a, b, r) { const d = loin(a, b), n = Math.ceil(d / 1.2); for (let k = 1; k < n; k++) if (!this.libre(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, r)) return false; return true; }
  /* une grille de deux unités pour trouver son chemin */
  maille() { const C = this.C, L = this.gL = Math.ceil(C.L / 2), H = this.gH = Math.ceil(C.H / 2); this.pris = new Uint8Array(L * H); for (let k = 0; k < H; k++) for (let i = 0; i < L; i++) { const x = C.minX + i * 2 + 1, z = C.minZ + k * 2 + 1; this.pris[k * L + i] = this.libre(x, z, 0.75) ? 1 : 0; } this.champs.clear(); }
  case_(x, z) { const i = borne_((x - this.C.minX) / 2 | 0, 0, this.gL - 1), k = borne_((z - this.C.minZ) / 2 | 0, 0, this.gH - 1); return k * this.gL + i; }
  /* distances jusqu'à un point ; cle garde le résultat un moment */
  champ(cle, x, z, portee = 900, age = 0.5) {
    const v = this.champs.get(cle); if (!v && this.champs.size > 40) { let k = null, m = 1e9; for (const [c, o] of this.champs) if (o.t < m) { m = o.t; k = c; } this.champs.delete(k); } if (v && this.t - v.t < age) return v.d; const L = this.gL, P = this.pris, d = v ? v.d : new Int16Array(L * this.gH); d.fill(9999); let f = [], o = this.case_(x, z); if (!P[o]) for (const q of [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1]) if (P[o + q]) { o += q; break; } d[o] = 0; f.push(o);
    for (let t = 0; f.length && t < portee; t++) { const g = []; for (const c of f) for (const q of [1, -1, L, -L]) { const e = c + q; if (P[e] && d[e] === 9999) { d[e] = d[c] + 1; g.push(e); } } f = g; } this.champs.set(cle, { t: this.t, d }); return d;
  }
  /* la direction à prendre, en descendant le champ */
  suit(o, d) { const L = this.gL, c = this.case_(o.x, o.z); let m = d[c], e = c; if (m === 9999) { for (let q = -2; q <= 2; q++) for (let i = -2; i <= 2; i++) if (d[c + q * L + i] < m) { m = d[c + q * L + i]; e = c + q * L + i; } } else for (const q of [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1]) { const v = d[c + q]; if (v === undefined) continue; if ((Math.abs(q) !== 1 && Math.abs(q) !== L) && (!this.pris[c + (q > 0 ? L : -L)] || !this.pris[c + (q === L + 1 || q === -L + 1 ? 1 : -1)])) continue; const w = v + (Math.abs(q) !== 1 && Math.abs(q) !== L ? 0.3 : 0); if (w < m) { m = w; e = c + q; } } if (e === c) return null; let i = e % L, k = e / L | 0; const x = this.C.minX + i * 2 + 1 - o.x, z = this.C.minZ + k * 2 + 1 - o.z, l = Math.hypot(x, z) || 1; return [x / l, z / l, m]; }
  /* aller vers un but : tout droit si c'est dégagé, sinon par les chemins */
  /* entre les troncs : on dévie avant de s'y cogner */
  contourne(o, [x, z]) { const l = Math.hypot(x, z); if (l < 0.1) return [x, z]; const u = x / l, w = z / l, t = this.C.tronc(o.x + u * 1.5, o.z + w * 1.5, 1); if (!t) return [x, z]; const c = (t[1] - o.x) * -w + (t[2] - o.z) * u, s = c > 0 ? -1 : 1, X = u * 0.55 - w * s, Z = w * 0.55 + u * s, m = Math.hypot(X, Z); return [X / m * l, Z / m * l]; }
  vers(o, b, cle, r, portee) { return this.contourne(o, this.cap(o, b, cle, r, portee)); }
  cap(o, b, cle, r = 0.6, portee) { const d = loin(o, b); if (d < 0.05) return [0, 0]; if ((o.detour || 0) < this.t && d < 26 && this.droit(o, b, r)) return [(b.x - o.x) / d, (b.z - o.z) / d]; if ((o.detour || 0) < this.t) o.detour = this.t + 0.9; const s = this.suit(o, this.champ(cle, b.x, b.z, portee)); return s || [(b.x - o.x) / d, (b.z - o.z) / d]; }

  /* ---------- Une image ---------- */
  maj(dt, cmds = {}) {
    if (this.fini) return; this.t += dt; const vifs = this.js.filter(j => !j.ko);
    for (const j of this.js) this.joueur(j, dt, j.robot || j.remplace ? this.decoince(j, this.robot(j, dt), dt) : cmds[j.no] || {});
    this.laisse(dt); this.pres_ = this.betes.filter(b => this.js.some(j => Math.abs(j.x - b.x) < 60 && Math.abs(j.z - b.z) < 60)); for (const b of this.pres_) this.bete(b, dt); this.betes = this.betes.filter(b => b.pv > 0 || (b.mort += dt) < 0.9); this.voleTirs(dt); this.auSol(dt); this.feux(dt);
    for (const r of this.recoltes) if (r.t > 0) r.t -= dt;
    if ((this.rodeurT = (this.rodeurT ?? 95 * this.N.rode) - dt) <= 0) this.rodeurs();
    if (!vifs.length || this.js.every(j => j.ko)) { this.mortT += dt; if (this.mortT > 2.6) this.reveil(); } else this.mortT = 0;
    if (this.t > this.duree) { this.fini = { gagne: false, cause: 'aube' }; this.evt('fin'); return; }
    if (this.t > this.duree - 60 && !this.fait.presse) { this.fait.presse = 1; this.evt('presse'); }
    const V = this.C.village, la = this.js.filter(j => !j.ko && loin(j, V) < V.rayon + 0.5); this.fait.village = la.length; const debout = this.js.filter(j => !j.ko); if (la.length && la.length === debout.length) { this.sauf += dt; if (this.sauf > 0.8) { this.fini = { gagne: true, laisses: this.js.length - debout.length }; this.fini.etoiles = 1 + (this.perdues === 0 ? 1 : 0) + (this.fini.laisses === 0 && this.t < this.duree * 0.7 ? 1 : 0); this.evt('fin'); } } else this.sauf = 0;
  }
  rayon(j) { return j.ko ? 3 : !j.lampe ? RAYON_NOIR : (RAYON_LAMPE * (0.55 + 0.45 * Math.min(1, j.huile * 1.6)) + j.niv.torche * 1.7); }

  /* ---------- Les joueurs ---------- */
  joueur(j, dt, c) {
    j.inv = Math.max(0, j.inv - dt); j.cd = Math.max(0, j.cd - dt); j.coup = Math.max(0, j.coup - dt); j.rouleCd = Math.max(0, j.rouleCd - dt); j.touche = Math.max(0, j.touche - dt); j.feuT = Math.max(0, (j.feuT || 0) - dt); j.offre = null;
    let x = c.x || 0, z = c.z || 0, l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; l = 1; } if (l < 0.15) x = z = l = 0; j.immobile = l ? 0 : j.immobile + dt; j.lit = !!(c.lit && this.carte.porteur === j.no && !j.ko);
    if (j.ko) { const v = 1.1; j.vx = x * v; j.vz = z * v; this.bouge(j, dt); if (c.a !== undefined) j.a = c.a; else if (l) j.a = Math.atan2(x, z); return; }
    if (c.tiers && !(this.carte.porteur === j.no && c.garde)) { j.lampe = !j.lampe; this.evt('lampe', { no: j.no, x: j.x, z: j.z, on: j.lampe }); }
    if (j.lampe) j.huile = Math.max(0, j.huile - dt / this.N.huile);
    if (j.roule > 0) { j.roule -= dt; j.vx = j.rx * 14.5; j.vz = j.rz * 14.5; } else { const v = (j.lampe ? VITESSE : DISCRET) * (j.lit ? 0.35 : 1) * (j.coup > 0 && !ARMES[j.arme].feu ? 0.6 : 1), k = Math.min(1, dt * 12); j.vx += (x * v - j.vx) * k; j.vz += (z * v - j.vz) * k; if (c.a === undefined && l) j.a += ecart(Math.atan2(x, z), j.a) * Math.min(1, dt * 14); } if (c.a !== undefined && !(j.coup > 0 && j.vise)) j.a = c.a; if (j.coup <= 0) j.vise = false; j.fps = c.a !== undefined;
    if (j.kx || j.kz) { const x0 = j.vx, z0 = j.vz, f = Math.exp(-dt * 9); j.vx += j.kx; j.vz += j.kz; this.bouge(j, dt); j.vx = x0; j.vz = z0; j.kx *= f; j.kz *= f; if (Math.hypot(j.kx, j.kz) < 0.1) j.kx = j.kz = 0; } else this.bouge(j, dt); // un coup reçu repousse, sans jamais déplacer d'un bond
    for (const r of this.recoltes) if (r.reste > 0 && r.type !== 'baies') { const d = loin(r, j); if (d < 1.35) { const u = d ? (j.x - r.x) / d : 1, w = d ? (j.z - r.z) / d : 0, g = l && u * x + w * z < -0.3 ? dt * 4 * (C_cote(this.C, r, u, w)) : 0, q = this.degage(r.x + u * 1.35 - w * g, r.z + w * 1.35 + u * g, j.r); j.x = q.x; j.z = q.z; } } const H = this.C.herbes.some(h => Math.hypot(h.x - j.x, h.z - j.z) < h.r); j.herbe = H; j.cache = H && !j.lampe && j.coup <= 0;
    /* ce qu'on peut faire ici */
    const o = this.offre(j); j.offre = o; if (o && o.tenir) { if (c.secondTenu && o.ok) { o.f(dt); } else if (c.second && !o.ok) this.evt('refus', { no: j.no, x: j.x, z: j.z }); }
    else if (c.second && o) { if (o.ok) o.f(); else this.evt('refus', { no: j.no, x: j.x, z: j.z }); } else { j.veutRoule = c.second ? TAMPON : Math.max(0, (j.veutRoule || 0) - dt); if (j.veutRoule > 0 && j.rouleCd <= 0) { j.veutRoule = 0; const a = l ? Math.atan2(x, z) : j.a; j.rx = Math.sin(a); j.rz = Math.cos(a); if (!j.fps) j.a = a; j.roule = 0.32; j.rouleCd = 0.75; j.inv = Math.max(j.inv, 0.36); this.evt('roule', { no: j.no, x: j.x, z: j.z }); } }
    j.veutCoup = c.action ? TAMPON : Math.max(0, (j.veutCoup || 0) - dt); if ((j.veutCoup > 0 || (c.actionTenu && ARMES[j.arme].feu)) && j.cd <= 0 && j.roule <= 0 && !j.lit) { j.veutCoup = 0; this.frappe(j); }
  }
  bouge(o, dt) { const n = Math.max(1, Math.ceil(Math.hypot(o.vx, o.vz) * dt / 0.4)); for (let k = 0; k < n; k++) { const q = this.degage(o.x + o.vx * dt / n, o.z + o.vz * dt / n, o.r); o.x = q.x; o.z = q.z; } }
  /* personne ne sort de l'écran ; un joueur immobile resté derrière est ramené au groupe */
  laisse(dt) { if (this.js.length < 2) return; this.espace(dt); this.suivre(dt); const J = this.js.filter(j => !j.vue && !j.robot && !j.remplace); if (J.length < 2) return; for (const [k, m] of [['x', ECART_X], ['z', ECART_Z]]) { let a = 1e9, b = -1e9; for (const j of J) { a = Math.min(a, j[k]); b = Math.max(b, j[k]); } const t = b - a - m; if (t <= 0) continue; const V = k === 'x' ? 'vx' : 'vz'; for (const j of J) { if (j[k] < a + t + 0.01 && j[V] < 0 && j[k] <= a + 0.01) j[k] += Math.min(t, -j[V] * dt); if (j[k] > b - 0.01 && j[V] > 0) j[k] -= Math.min(t, j[V] * dt); } for (const j of J) { const q = this.degage(j.x, j.z, j.r); j.x = q.x; j.z = q.z; } const c = (a + b) / 2, reste = J.filter(j => !j.ko && j.immobile > 3 && Math.abs(j[k] - c) > m * 0.42); for (const j of reste) { const p = J.filter(i => i !== j && !i.ko && i.immobile < 1).sort((u, v) => loin(u, j) - loin(v, j))[0]; if (p && loin(p, j) > 12) this.ramene(j, p); } } }
  /* un joueur qui a sa vue sur son téléphone va où il veut ; les ordis, eux, ne perdent jamais le leur */
  suivre(dt) { const H = this.js.filter(j => !j.robot && !j.remplace), D = H.filter(j => !j.ko), libres = D.length ? D : H; for (const j of this.js) { if (!(j.robot || j.remplace) || j.ko) continue; const p = (libres.length ? libres : this.js.filter(k => k !== j && !k.ko).slice(0, 1)).slice().sort((a, b) => loin(a, j) - loin(b, j))[0]; j.perduT = p && loin(p, j) > 30 ? (j.perduT || 0) + dt : 0; if (j.perduT > 5) { j.perduT = 0; this.ramene(j, p); } } }
  ramene(j, p) { this.evt('ramene', { no: j.no, x: j.x, z: j.z }); const q = this.degage(p.x - Math.sin(p.a) * 1.8, p.z - Math.cos(p.a) * 1.8, j.r); j.x = q.x; j.z = q.z; j.immobile = 0; j.inv = 1; this.evt('ramene', { no: j.no, x: j.x, z: j.z }); }
  /* la chose la plus utile à portée de main */
  offre(j) {
    const pres = (l, d, f) => { let m = null, n = d; for (const o of l) { if (f && !f(o)) continue; const q = loin(o, j); if (q < n) { n = q; m = o; } } return m; }, S = this.stock;
    const ami = pres(this.js, 2.6, i => i.ko && i !== j); if (ami) return { t: 'Relever', tenir: true, ok: true, q: ami.releve / RELEVER, f: dt => { ami.releve += dt; ami.releveT = this.t; if (ami.releve >= RELEVER) { ami.ko = false; ami.releve = 0; ami.pv = 45; ami.inv = 2; j.stats.releve++; this.evt('releve', { no: ami.no, par: j.no, x: ami.x, z: ami.z }); } } };
    if (this.carte.porteur === null && loin(this.carte, j) < 2.3) return { t: 'Prendre la carte', ok: true, f: () => { this.carte.porteur = j.no; this.evt('carte', { no: j.no, x: j.x, z: j.z }); } };
    const co = pres(this.coffres, 2.5, o => !o.ouvert); if (co) return { t: 'Ouvrir', ok: true, f: () => { co.ouvert = true; this.evt('coffre', { no: j.no, x: co.x, z: co.z, arme: co.arme }); this.sols.push({ type: 'arme', arme: co.arme, x: co.x + Math.sin(co.a) * 1.6, z: co.z + Math.cos(co.a) * 1.6, t: 0 }); Object.assign(this.sols[this.sols.length - 1], this.degage(co.x + Math.sin(co.a) * 1.6, co.z + Math.cos(co.a) * 1.6, 0.8)); } };
    const ar = pres(this.sols, 2.1, o => o.type === 'arme'); if (ar) return { t: `${j.arme ? 'Échanger : ' : 'Prendre : '}${ARMES[ar.arme].nom}`, ok: true, arme: ar.arme, f: () => { const v = j.arme; j.arme = ar.arme; j.cd = 0.3; if (v) { ar.arme = v; ar.t = 0; } else this.sols.splice(this.sols.indexOf(ar), 1); this.evt('arme', { no: j.no, x: j.x, z: j.z, arme: j.arme }); } };
    for (const c of this.camps) { const d = loin(c, j); if (d > 7) continue; if (!c.allume) { if (d < 3) return { t: 'Allumer le feu', prix: ['bois', PRIX.feu], ok: S.bois >= PRIX.feu, f: () => { S.bois -= PRIX.feu; c.allume = true; this.dernierCamp = c; this.evt('feu', { no: j.no, x: c.x, z: c.z }); } }; continue; } for (const e of this.etals(c)) if (loin(e, j) < 1.7) { const n = j.niv[e.k], P = this.prix(e.k, n), max = n >= MAX_NIV[e.k]; return { t: max ? `${e.nom} au maximum` : e.nom, prix: max ? null : [e.m, P], ok: !max && S[e.m] >= P, f: () => { S[e.m] -= P; j.niv[e.k]++; if (e.k === 'armure') { j.pvMax += 30; j.pv += 30; } if (e.k === 'torche') j.huile = 1; this.evt('mieux', { no: j.no, x: j.x, z: j.z, k: e.k, niv: j.niv[e.k] }); } }; } }
    for (const p of this.ponts) if (!p.ok && Math.hypot(p.x - j.x, p.z - j.z) < 5.6) return { t: 'Réparer le pont', prix: ['bois', PRIX.pont], ok: S.bois >= PRIX.pont, f: () => { S.bois -= PRIX.pont; p.ok = true; this.maille(); this.evt('pont', { no: j.no, x: p.x, z: p.z }); } };
    const ba = pres(this.recoltes, 2.2, o => o.reste > 0 && o.t <= 0 && (o.type === 'baies' ? j.pv < j.pvMax - 4 : o.type === 'resine' && j.huile < 0.85)); if (ba) return { t: ba.type === 'baies' ? 'Manger des baies' : 'Prendre la résine', ok: true, f: () => { ba.reste--; if (ba.type === 'baies') { j.pv = Math.min(j.pvMax, j.pv + 35); this.evt('mange', { no: j.no, x: ba.x, z: ba.z }); } else { for (const i of this.js) if (loin(i, j) < 14) i.huile = 1; this.evt('resine', { no: j.no, x: ba.x, z: ba.z }); } } };
    return null;
  }
  prix(k, n) { return PRIX[k] + n * 3; }
  etals(c) { return [['lame', 'Affûter son arme', 'silex', 0], ['armure', 'Armure d’os', 'os', 1], ['torche', 'Plus grosse lampe', 'bois', 2]].map(([k, nom, m, i]) => { const a = -Math.PI / 2 + (i - 1) * 0.95; return { k, nom, m, x: c.x + Math.cos(a) * 4.6, z: c.z + Math.sin(a) * 4.6 }; }); }
  force(j) { return 1 + j.niv.lame * 0.3; }
  frappe(j) {
    const A = ARMES[j.arme], vus = this.betes.filter(b => b.pv > 0); j.cd = A.cd; j.coup = Math.min(0.32, A.cd); j.coupSens = -j.coupSens; j.bruit = this.t;
    /* le coup part vers la bête la plus proche devant soi */
    const P = A.tir ? A.v * A.vie : A.portee + 1; let m = null, n = 1e9; for (const b of vus) { const d = loin(b, j) - b.T.r, e = Math.abs(ecart(Math.atan2(b.x - j.x, b.z - j.z), j.a)); if (d < P && e < (j.fps ? (d < 2.5 ? 0.9 : 0.22 + b.T.r / d) : d < 2.5 ? 1.5 : 0.7) && d + e * 4 < n && this.voit(j, b)) { n = d + e * 4; m = b; } } if (m) { j.a = Math.atan2(m.x - j.x, m.z - j.z); j.vise = true; } const f = this.force(j);
    if ((A.tir || A.feu) && (!m || (m.etat !== 'chasse' && loin(m, j) > 7))) { const r = this.recoltes.find(o => o.reste > 0 && o.t <= 0 && (o.type === 'bois' || o.type === 'silex') && loin(o, j) < 2.3 && Math.abs(ecart(Math.atan2(o.x - j.x, o.z - j.z), j.a)) < 1.3); if (r) { j.cd = 0.4; this.evt('coup', { no: j.no, x: j.x, z: j.z, arme: '' }); this.recolte(r, j); return; } }
    if (A.tir) { this.tirs.push({ type: A.tir, x: j.x + Math.sin(j.a), z: j.z + Math.cos(j.a), a: j.a, v: A.v, vie: A.vie, vieMax: A.vie, degats: A.degats * f, recul: A.recul, no: j.no, revient: A.revient, deja: new Set() }); this.evt('tir', { no: j.no, x: j.x, z: j.z, arme: j.arme }); return; }
    if (A.feu) { j.feuT = 0.16; j.brule += A.cd; if (j.brule > 0.25) { j.brule = 0; this.evt('flamme', { no: j.no, x: j.x, z: j.z }); } } else this.evt('coup', { no: j.no, x: j.x, z: j.z, arme: j.arme });
    let touche = false; for (const b of vus) { const d = loin(b, j) - b.T.r; if (d < A.portee && (Math.abs(ecart(Math.atan2(b.x - j.x, b.z - j.z), j.a)) < A.arc + b.T.r / Math.max(1, d + 1) * 0.5 || d < 0.35)) { this.blesse(b, A.degats * f, j.a, A.recul, j); touche = true; } }
    if (A.feu) return; let r = null, q = A.portee + 0.7; for (const o of this.recoltes) { if (o.reste <= 0 || o.t > 0 || (o.type !== 'bois' && o.type !== 'silex')) continue; const d = loin(o, j); if (d < q && (d < 1.4 || Math.abs(ecart(Math.atan2(o.x - j.x, o.z - j.z), j.a)) < 1.2)) { q = d; r = o; } }
    if (r && !touche) this.recolte(r, j);
  }
  recolte(r, j) { r.reste--; r.t = 0.05; const n = Math.max(1, Math.round((r.type === 'bois' ? 1 : 0.8) * this.gain)); this.stock[r.type] += n; j.stats.matos += n; this.evt('recolte', { no: j.no, x: r.x, z: r.z, type: r.type, nb: n, i: r.i, reste: r.reste }); }
  mal(j, d, a, force = 8) { if (j.ko || j.inv > 0 || this.fini) return false; d *= this.N.mal; j.pv -= d; j.inv = 0.55; j.touche = 0.3; j.stats.ko += 0; j.kx = Math.sin(a) * force * 1.65; j.kz = Math.cos(a) * force * 1.65; this.evt('aie', { no: j.no, x: j.x, z: j.z, d }); if (j.pv <= 0) this.tombe(j); return true; }
  tombe(j) { j.pv = 0; j.ko = true; j.kx = j.kz = 0; j.releve = 0; j.roule = 0; j.stats.ko++; this.evt('ko', { no: j.no, x: j.x, z: j.z }); if (this.carte.porteur === j.no) this.pose(j); }
  pose(j) { if (this.carte.porteur !== j.no) return; const q = this.degage(j.x + Math.sin(j.a) * 1.6, j.z + Math.cos(j.a) * 1.6, 0.8); Object.assign(this.carte, q, { porteur: null }); this.evt('posee', { no: j.no, ...q }); }
  reveil() {
    this.mortT = 0; this.perdues++; this.braises--; if (this.braises < 0) { this.fini = { gagne: false, cause: 'braises' }; this.evt('fin'); return; }
    const o = this.dernierCamp || this.C.grotte; for (const k in this.stock) this.stock[k] = Math.floor(this.stock[k] / 2); this.js.forEach((j, k) => { const a = 0.6 + k * 0.8, q = this.dernierCamp ? this.degage(o.x + Math.cos(a) * 3, o.z + Math.sin(a) * 3, 0.8) : this.place(o, k); Object.assign(j, q, { ko: false, kx: 0, kz: 0, pv: j.pvMax, huile: 1, inv: 2.5, vx: 0, vz: 0, lampe: true, releve: 0, immobile: 0 }); });
    if (this.carte.porteur === null) Object.assign(this.carte, this.degage(o.x, o.z + 3.6, 0.8)); for (const b of this.betes) if (b.rodeur) b.pv = 0, b.mort = 1; else if (b.pv > 0) Object.assign(b, { x: b.maison.x, z: b.maison.z, etat: b.dort ? 'dort' : 'ronde', alerte: 0, cible: null, charge: 0, prep: 0, pv: Math.min(b.pvMax, b.pv + b.pvMax * 0.5) }); this.tirs = []; this.evt('reveil', { x: o.x, z: o.z });
  }

  /* ---------- Les bêtes ---------- */
  blesse(b, d, a, recul, j) {
    if (b.pv <= 0) return; if (b.etat === 'dort' || (b.etat === 'ronde' && b.alerte < 0.5)) { d *= 2; this.evt('surprise', { x: b.x, z: b.z, id: b.id }); } b.pv -= d; b.touche = 0.18; if (j) { j.stats.degats += d; if (b.pv > 0) { b.cible = j.no; this.chasse(b, j); } } const m = b.type === 'rex' || b.type === 'trice' ? 0.12 : 1; b.kx = Math.sin(a) * recul * m; b.kz = Math.cos(a) * recul * m; if (m === 1 && b.prep > 0 && !b.T.charge) b.prep = 0;
    this.evt('blesse', { no: j && !ARMES[j.arme].feu ? j.no : undefined, x: b.x, z: b.z, id: b.id, d, type: b.type }); if (b.pv <= 0) { b.mort = 0.001; if (j) j.stats.bat++; const n = b.T.os * this.gain, k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < Math.min(6, k); i++) { const an = i * 2.4 + b.id, q = this.degage(b.x + Math.cos(an) * (0.6 + i * 0.25), b.z + Math.sin(an) * (0.6 + i * 0.25), 0.6); this.sols.push({ type: 'os', nb: Math.ceil((k - i) / Math.min(6, k)), ...q, t: 0 }); } if (Math.random() < 0.2 && b.type !== 'compso' && b.type !== 'micro') this.sols.push({ type: 'gigot', ...this.degage(b.x, b.z + 1, 0.6), t: 0 }); this.evt('mort', { x: b.x, z: b.z, id: b.id, type: b.type, no: j ? j.no : null }); }
  }
  /* de 0 à 1 par seconde environ : à quel point cette bête remarque ce joueur */
  remarque(b, j) {
    if (j.ko || j.inv > 1.2) return 0; const d = loin(b, j); if (d > 24) return 0; let R = b.T.vue * this.N.vue; const bruit = this.t - (j.bruit ?? -9) < 0.6;
    if (b.T.lumiere) { if (!j.lampe) return d < 1.6 && bruit ? 3 : 0; } else { if (j.cache) R *= 0.12; else if (!j.lampe) R *= 0.34; else if (j.herbe) R *= 0.75; if (Math.abs(ecart(Math.atan2(j.x - b.x, j.z - b.z), b.a)) > 1.7) R *= 0.55; } if (b.etat === 'dort') R *= j.lampe ? 0.42 : 0.3; if (bruit) R = Math.max(R, 11); if (j.roule > 0) R *= 1.15; if (d > R || !this.voit(b, j)) return 0; return 0.75 + 2.6 * (1 - d / R);
  }
  chasse(b, j, seul) { if (b.etat === 'chasse') return; b.etat = 'chasse'; b.alerte = 1; b.oubli = 0; b.cible = j.no; b.cd = Math.max(b.cd, 0.35); this.evt('repere', { x: b.x, z: b.z, type: b.type, id: b.id, no: j.no }); if (!seul) for (const c of this.betes) if (c !== b && c.pv > 0 && c.meute === b.meute && loin(b, c) < 12 && c.etat !== 'chasse') this.chasse(c, j, true); }
  bete(b, dt) {
    if (b.pv <= 0) return; let pres = null, d = 1e9; for (const j of this.js) { const q = loin(b, j); if (!j.ko && q < d) { d = q; pres = j; } } b.touche = Math.max(0, b.touche - dt); b.v = 0; if (b.kx || b.kz) { const q = this.degage(b.x + b.kx * dt, b.z + b.kz * dt, b.T.r); b.x = q.x; b.z = q.z; const f = Math.exp(-dt * 7); b.kx *= f; b.kz *= f; if (Math.hypot(b.kx, b.kz) < 0.1) b.kx = b.kz = 0; }
    if (d > 46 && b.etat !== 'chasse' && b.etat !== 'piste') return; b.cd = Math.max(0, b.cd - dt); b.attaque = Math.max(0, b.attaque - dt); if (b.sonne > 0) { b.sonne -= dt; return; }
    if (b.etat !== 'chasse') { let v = 0, q = null; for (const j of this.js) { const r = this.remarque(b, j); if (r > v) { v = r; q = j; } } const avant = b.alerte; b.alerte = borne_(b.alerte + (v ? v * dt * 0.95 : -dt * 0.45), 0, 1); if (avant < 0.3 && b.alerte >= 0.3) this.evt('quoi', { x: b.x, z: b.z, id: b.id, type: b.type }); if (b.alerte >= 1) { this.chasse(b, q); return; } if (b.alerte > 0.3 && q && b.etat !== 'dort') { b.a += ecart(Math.atan2(q.x - b.x, q.z - b.z), b.a) * Math.min(1, dt * 4); return; } }
    if (b.etat === 'dort') return; if (b.etat === 'piste') { b.pisteT -= dt; if (loin(b, b.piste) < 2.5 || b.pisteT < 0) { b.etat = 'retour'; return; } this.avance(b, ...this.vers(b, b.piste, 'p' + b.meute, 0.7, 60), b.T.marche * 1.25, dt); return; } if (b.etat === 'ronde') return this.ronde(b, dt); if (b.etat === 'retour') { const l = loin(b, b.maison); if (b.rodeur && (d > 27 || l < 1.5)) { b.pv = 0; b.mort = 1; return; } if (l < 1.5) { b.etat = b.dort ? 'dort' : 'ronde'; return; } b.pv = Math.min(b.pvMax, b.pv + b.pvMax * dt * 0.06); this.avance(b, ...this.vers(b, b.maison, 'm' + b.meute, b.T.r * 0.8, 60), b.T.marche * 1.6, dt); return; }
    /* en chasse */
    let j = this.js.find(k => k.no === b.cible); if (!j || j.ko || (pres && pres !== j && d < loin(b, j) * 0.6)) { j = pres; b.cible = j ? j.no : null; } if (!j) { b.etat = 'retour'; b.alerte = 0; return; } const D = loin(b, j), perdu = D > 27 || (!this.voit(b, j) && D > 7) || (j.cache && D > 2.6) || (b.T.lumiere && !j.lampe && D > 2.5); b.oubli = perdu ? b.oubli + dt : Math.max(0, b.oubli - dt * 2);
    if (b.oubli > (b.type === 'rex' ? 6 : 3.6)) { b.etat = 'retour'; b.alerte = 0; this.evt('perdu', { x: b.x, z: b.z, id: b.id, type: b.type }); return; } if (this.camps.some(c => c.allume && loin(c, j) < 7.5) && b.charge <= 0) { const c = this.camps.find(c => c.allume && loin(c, j) < 7.5); b.oubli += dt * 1.1; if (loin(b, c) < 9.5) { this.avance(b, (b.x - c.x) / loin(b, c), (b.z - c.z) / loin(b, c), b.T.v * 0.8, dt); return; } if (loin(b, c) < 11) { b.a = Math.atan2(j.x - b.x, j.z - b.z); return; } }
    const va = Math.atan2(j.x - b.x, j.z - b.z), contact = b.T.r + j.r;
    if (b.charge > 0) { b.charge -= dt; const x = b.x, z = b.z; b.vx = Math.sin(b.ca) * b.T.charge; b.vz = Math.cos(b.ca) * b.T.charge; const q = this.degage(b.x + b.vx * dt, b.z + b.vz * dt, b.T.r); b.x = q.x; b.z = q.z; b.v = b.T.charge; const fait = Math.hypot(b.x - x, b.z - z); for (const k of this.js) if (!b.deja.has(k.no) && loin(b, k) < contact + 0.45) { b.deja.add(k.no); this.mal(k, b.T.degats, b.ca, 13); } if (fait < b.T.charge * dt * 0.4) { b.charge = 0; b.sonne = 1.5; this.evt('mur', { x: b.x, z: b.z, id: b.id }); } if (b.charge <= 0) b.cd = 1.3; return; }
    if (b.prep > 0) { b.prep -= dt; b.a += ecart(va, b.a) * Math.min(1, dt * (b.T.charge ? 3.2 : 5)); if (b.prep <= 0) { if (b.T.charge) { b.charge = 0.95; b.ca = b.a; b.deja = new Set(); this.evt('charge', { x: b.x, z: b.z, id: b.id, type: b.type }); } else if (b.saut === 'cri') { b.cri = 9; b.cd = 1; this.evt('cri', { x: b.x, z: b.z, id: b.id }); for (const k of this.js) if (loin(b, k) < 6.8) this.mal(k, 14, Math.atan2(k.x - b.x, k.z - b.z), 16); } else { b.attaque = 0.3; b.cd = b.type === 'rex' ? 1.25 : b.type === 'raptor' ? 0.95 : 1.05; this.evt('mord', { x: b.x, z: b.z, id: b.id, type: b.type }); for (const k of this.js) { const e = loin(b, k); if (e < contact + (b.type === 'rex' ? 2.2 : 0.95) && Math.abs(ecart(Math.atan2(k.x - b.x, k.z - b.z), b.a)) < 0.9) this.mal(k, b.T.degats, b.a, b.type === 'rex' ? 14 : 6); } } } return; }
    if (b.type === 'rex') { b.cri -= dt; if (b.cri <= 0 && D < 9 && b.cd <= 0) { b.prep = 0.85; b.saut = 'cri'; this.evt('prepare', { x: b.x, z: b.z, id: b.id, type: 'cri' }); return; } }
    if (b.T.charge ? D < 11 && b.cd <= 0 && this.droit(b, j, 0.5) : D < contact + (b.type === 'rex' ? 1.7 : 0.6) && b.cd <= 0) { b.prep = b.T.charge ? 0.75 : b.type === 'rex' ? 0.5 : 0.3; b.saut = null; if (b.T.charge || b.type === 'rex') this.evt('prepare', { x: b.x, z: b.z, id: b.id, type: b.type }); return; }
    if (D < contact + 0.25) { b.a += ecart(va, b.a) * Math.min(1, dt * 6); return; } let [x, z] = this.vers(b, j, 'j' + j.no, b.T.r * 0.75, 45); if (b.type === 'raptor' && D < 9 && b.cd > 0.3) { const s = b.id % 2 ? 1 : -1; [x, z] = [x * 0.35 - z * s, z * 0.35 + x * s]; } this.avance(b, x, z, b.T.v * (b.cd > 0 && !b.T.charge ? 0.75 : 1), dt);
  }
  /* de temps en temps, une meute suit la trace du groupe. Lampe éteinte ou dans les herbes, elle passe sans rien voir. */
  rodeurs() {
    this.rodeurT = (62 + Math.random() * 40) * this.N.rode; const V = this.js.filter(k => !k.ko), j = V[Math.random() * V.length | 0]; if (!j || this.camps.some(c => c.allume && loin(c, j) < 9) || loin(j, this.C.grotte) < 12 || this.betes.some(b => b.etat === 'chasse' && loin(b, j) < 25)) return; const d = this.champ('rode', j.x, j.z, 30, 0), l = []; for (let i = 0; i < d.length; i++) if (d[i] > 17 && d[i] < 25) l.push(i); if (!l.length) return;
    const c = l[Math.random() * l.length | 0], x = this.C.minX + (c % this.gL) * 2 + 1, z = this.C.minZ + (c / this.gL | 0) * 2 + 1; if (this.js.some(k => Math.hypot(k.x - x, k.z - z) < 24) || this.camps.some(f => Math.hypot(f.x - x, f.z - z) < 13)) return; const av = borne_((j.x - this.C.grotte.x) / (this.C.village.x - this.C.grotte.x), 0, 1), type = av < 0.3 ? 'compso' : av < 0.55 && Math.random() < 0.5 ? 'sanglier' : 'raptor', n = Math.max(1, Math.round((type === 'compso' ? 2.5 : type === 'raptor' ? 1.4 : 1) * (0.75 + this.js.length * 0.16))), nb = this.js.length;
    for (let k = 0; k < n; k++) { const q = this.degage(x + Math.cos(k * 2.4) * k * 0.7, z + Math.sin(k * 2.4) * k * 0.7, 1), T = BETES[type], pv = T.pv * this.N.pv * (1 + (nb - 1) * 0.1); this.betes.push({ id: this.numero = (this.numero || 5000) + 1, type, T, meute: 'r' + (this.t | 0), x: q.x, z: q.z, maison: { ...q }, a: 0, pv, pvMax: pv, etat: 'piste', piste: { x: j.x, z: j.z }, pisteT: 40, alerte: 0, cd: 0, prep: 0, charge: 0, sonne: 0, oubli: 0, cible: null, v: 0, pas: 0, sens: 1, touche: 0, cri: 3, attaque: 0, mort: 0, rodeur: true }); } this.evt('rode', { x, z, type });
  }
  avance(b, x, z, v, dt) { let l = Math.hypot(x, z) || 1; for (const c of this.pres_ || this.betes) if (c !== b && c.pv > 0) { const d = loin(b, c), m = b.T.r + c.T.r; if (d < m && d > 0.01) { x += (b.x - c.x) / d * 0.9; z += (b.z - c.z) / d * 0.9; } } l = Math.hypot(x, z) || 1; x /= l; z /= l; b.a += ecart(Math.atan2(x, z), b.a) * Math.min(1, dt * 7); const q = this.degage(b.x + x * v * dt, b.z + z * v * dt, b.T.r * 0.85); b.x = q.x; b.z = q.z; b.v = v; }
  ronde(b, dt) {
    b.pas -= dt; if (b.pas > 0 && !b.but) return; if (!b.but) { const m = b.route ? b.route[b.rang = ((b.rang ?? 0) + 1) % b.route.length] : b.maison, z = b.route ? 2.5 : this.C.meutes[b.meute]?.r ?? 7, a = Math.random() * TAU_, r = Math.random() * z; b.but = this.degage(m.x + Math.cos(a) * r, m.z + Math.sin(a) * r, 1.2); b.fin = b.route ? 26 : 7; }
    b.fin -= dt; const d = loin(b, b.but); if (d < 1.2 || b.fin <= 0) { b.but = null; b.pas = 1.2 + Math.random() * 3; return; } this.avance(b, ...this.contourne(b, [(b.but.x - b.x) / d, (b.but.z - b.z) / d]), b.T.marche, dt);
  }

  /* ---------- Tirs, objets au sol et feux ---------- */
  voleTirs(dt) {
    for (const t of this.tirs) { t.vie -= dt; const j = this.js.find(k => k.no === t.no); if (t.revient && t.vie < t.vieMax * 0.55) { if (!t.demi) { t.demi = true; t.deja.clear(); } t.a = Math.atan2(j.x - t.x, j.z - t.z); if (loin(t, j) < 1.2) t.vie = 0; else t.vie = Math.max(t.vie, 0.05); } t.x += Math.sin(t.a) * t.v * dt; t.z += Math.cos(t.a) * t.v * dt; if ((this.C.masse(t.x, t.z) < -0.8 || this.C.tronc(t.x, t.z, 0)) && !t.demi) { if (t.revient) t.vie = Math.min(t.vie, t.vieMax * 0.5); else { t.vie = 0; this.evt('bois', { x: t.x, z: t.z }); } }
      for (const b of this.betes) if (b.pv > 0 && !t.deja.has(b.id) && loin(b, t) < b.T.r + 0.45) { t.deja.add(b.id); this.blesse(b, t.degats, t.a, t.recul, j); if (!t.revient) { t.vie = 0; break; } }
      if (t.vie > 0 && !t.revient) for (const r of this.recoltes) if (r.reste > 0 && r.t <= 0 && (r.type === 'bois' || r.type === 'silex') && loin(r, t) < 1.1) { t.vie = 0; this.recolte(r, j); break; } } this.tirs = this.tirs.filter(t => t.vie > 0);
  }
  auSol(dt) { this.sols = this.sols.filter(o => { o.t += dt; if (o.type === 'arme' || o.t < 0.35) return true; const j = this.js.find(k => !k.ko && loin(k, o) < 1.9 && (o.type === 'os' || k.pv < k.pvMax - 8)); if (!j) return true; if (o.type === 'os') { this.stock.os += o.nb; j.stats.matos += o.nb; this.evt('os', { no: j.no, x: o.x, z: o.z, nb: o.nb }); } else { j.pv = Math.min(j.pvMax, j.pv + 45); this.evt('mange', { no: j.no, x: o.x, z: o.z }); } return false; }); }
  feux(dt) { for (const c of this.camps) if (c.allume) for (const j of this.js) if (!j.ko && loin(c, j) < 7.5) { j.pv = Math.min(j.pvMax, j.pv + dt * 9); j.huile = Math.min(1, j.huile + dt * 0.5); this.dernierCamp = c; } for (const j of this.js) if (j.ko && this.t - (j.releveT || 0) > 0.4) j.releve = Math.max(0, j.releve - dt); }

  /* ---------- Les ordis ---------- */
/* un ordi qui pousse sans avancer (un rocher, une souche) fait un pas de côté */
  decoince(j, c, dt) {
    const l = Math.hypot(c.x, c.z); if (j.coteT > 0) { j.coteT -= dt; const s = j.cote * 1.75, x = c.x * Math.cos(s) - c.z * Math.sin(s), z = c.x * Math.sin(s) + c.z * Math.cos(s); c.x = x; c.z = z; return c; }
    if (l < 0.5) { j.pousse = 0; return c; } if (!j.pousse) j.repere = { x: j.x, z: j.z }; j.pousse = (j.pousse || 0) + dt; if (j.pousse > 0.8) { if (loin(j, j.repere) < 0.8) { j.cote = Math.random() < 0.5 ? 1 : -1; j.coteT = 0.35 + Math.random() * 0.5; } j.pousse = 0; } return c;
  }
  /* on ne se marche pas dessus : les ordis s'écartent des joueurs, et tout le monde un peu */
  espace(dt) { const J = this.js.filter(j => !j.ko), bot = j => j.robot || j.remplace; for (let a = 0; a < J.length; a++) for (let b = a + 1; b < J.length; b++) { const p = J[a], q = J[b], d = loin(p, q), e = 2.4 - d; if (e <= 0) continue; const an = d > 0.05 ? Math.atan2(p.x - q.x, p.z - q.z) : a * 2.4 + b, f = Math.min(e, e * dt * 5), kp = bot(p) === bot(q) ? 0.5 : bot(p) ? 1 : 0; for (const [j, k] of [[p, kp], [q, kp - 1]]) if (k) { const g = this.degage(j.x + Math.sin(an) * f * k, j.z + Math.cos(an) * f * k, j.r); j.x = g.x; j.z = g.z; } } }
  robot(j, dt) {
    const c = { x: 0, z: 0 }, va = (b, cle, r) => { const [x, z] = this.vers(j, b, cle, 0.7, r); c.x = x; c.z = z; }, H = this.js.filter(k => !k.robot && !k.remplace), chef = H.filter(k => !k.ko).sort((a, b) => loin(a, j) - loin(b, j))[0] || (H.length ? H[0] : null), meneur = !chef && this.js.find(k => !k.ko) === j, guide = chef || this.js.find(k => !k.ko); if (j.ko) return c; j.pense = (j.pense || 0) - dt;
    const A = ARMES[j.arme], o = this.offre(j), presse = (tenu) => { c.secondTenu = true; if (j.pense <= 0) { c.second = true; j.pense = tenu ? 0.1 : 0.7; } };
    let m = null, d = 1e9; for (const b of this.betes) { if (b.pv <= 0) continue; const q = loin(b, j) - b.T.r; if (q < d && q < 13 && (b.etat === 'chasse' && (b.type !== 'rex' || q < 7) || (meneur && q < 7 && b.type !== 'rex')) && this.voit(j, b)) { d = q; m = b; } }
    const ko = this.js.filter(k => k.ko).sort((a, b) => loin(a, j) - loin(b, j))[0]; if (ko && (!m || d > 4 || loin(ko, j) < 2.6)) { if (loin(ko, j) < 2) presse(true); else va(ko, 'j' + ko.no); return c; }
    if (chef && chef.lampe !== j.lampe && !m && j.pense <= 0) { c.tiers = true; j.pense = 0.5; } if (!chef && !j.lampe) c.tiers = true;
    if (m) { const faible = j.pv < j.pvMax * 0.3, P = A.tir ? 9 : A.portee * 0.8, e = Math.atan2(m.x - j.x, m.z - j.z); if ((m.prep > 0 && d < 3.4 || m.charge > 0 && d < 5) && j.rouleCd <= 0 && !o && Math.random() < 0.08) { const s = Math.random() < 0.5 ? 1 : -1; c.x = Math.cos(e) * s; c.z = -Math.sin(e) * s; c.second = true; return c; } if (faible && d < 6 && j.cd > 0) { c.x = -Math.sin(e); c.z = -Math.cos(e); } else if (d > P) va(m, 'b' + m.id, 30); else if (A.tir && d < 4) { c.x = -Math.sin(e) * 0.8; c.z = -Math.cos(e) * 0.8; } if (d < (A.tir ? 14 : A.portee + 0.3) && j.cd <= 0 && Math.random() < 0.35) { j.a = e; c.x = Math.sin(e) * 0.3; c.z = Math.cos(e) * 0.3; c.action = true; } c.actionTenu = d < 6; return c; }
    if (o && o.ok) { const n = SUITE_ARMES.indexOf(o.arme), mieux = !o.arme || (n > SUITE_ARMES.indexOf(j.arme) && (!H.length || !H.some(k => !k.arme))); if (mieux && (meneur || o.t !== 'Prendre la carte' && !(H.length && (o.t === 'Ouvrir' || o.prix)))) { presse(); return c; } }
    const F = j.pv < j.pvMax * 0.7 && this.camps.find(f => f.allume && loin(f, j) < 13); if (F) { if (loin(F, j) > 3.4) va(F, 'f' + F.i, 60); return c; }
    const R = this.recoltes.filter(r => r.reste > 0 && (r.type === 'bois' || r.type === 'silex') && loin(r, guide) < 9 && loin(r, j) < 12).sort((a, b) => loin(a, j) - loin(b, j))[0];
    if (R && this.stock[R.type] < 14 + this.js.length * 3) { if (loin(R, j) < 2.1) { if (j.cd <= 0) { j.a = Math.atan2(R.x - j.x, R.z - j.z); c.x = Math.sin(j.a) * 0.2; c.z = Math.cos(j.a) * 0.2; c.action = true; } } else va(R, 'r' + R.i, 20); return c; }
    if (meneur) { if (!((j.capT || 0) > this.t) || (j.cap && loin(j, j.cap) < 1.5)) { j.cap = this.but(j); j.capT = this.t + 7; } const b = j.cap; if (b) va(b, b.cle, 900); } else if (loin(guide, j) > 3.2 + (j.no % 4) * 0.7) va(guide, 'j' + guide.no); return c;
  }
  /* sans humain, un ordi mène : les coffres proches, les feux, puis le village */
  but(j) { const l = []; for (const c of this.coffres) if (!c.ouvert) { const d = this.champ('c' + c.i, c.x, c.z, 60, 60)[this.case_(j.x, j.z)]; if (d < 42) l.push({ d, x: c.x, z: c.z, cle: 'c' + c.i }); } for (const c of this.camps) if (!c.allume && this.stock.bois >= PRIX.feu) { const d = this.champ('f' + c.i, c.x, c.z, 60, 60)[this.case_(j.x, j.z)]; if (d < 42) l.push({ d: d - 8, x: c.x, z: c.z, cle: 'f' + c.i }); } const faible = this.js.some(k => !k.ko && k.pv < k.pvMax * 0.45), feu = faible && this.camps.filter(c => c.allume).sort((a, b) => loin(a, j) - loin(b, j))[0]; if (feu && loin(feu, j) < 40) { if (loin(feu, j) < 4) return null; return { ...feu, cle: 'f' + feu.i }; } l.sort((a, b) => a.d - b.d); return l[0] || { x: this.C.village.x, z: this.C.village.z, cle: 'v' }; }
}
const SUITE_ARMES = ['', 'Branche', 'Lance', 'Lance-pierre', 'Boomerang', 'Hache', 'Arc', 'Crache-feu', 'Arbalète'];
if (typeof module !== 'undefined') module.exports = { Partie, ARMES, BETES };
