/* Les circuits, vus du dessus : x va vers la droite, z vers le bas de l'écran. Aucun dessin ici, seulement les tracés et ce qu'on y trouve.
   Les positions le long de la piste sont données en « numéro de point » : 2.5 veut dire à mi-chemin entre les points 2 et 3. côté : 1 à droite, -1 à gauche, 0 les deux. */
const PAS = 0.5, EPAULE = 1.3, TERRAIN = { x: 57, z: 34 }; // demi-tailles de tout le décor
const CIRCUITS = [
  { id: 'canyon', nom: 'Boucle du canyon', theme: 'canyon', demi: 4.9, info: 'Le raccourci est plein de boue',
    pts: [[-14, 19], [6, 19], [24, 18.5], [37, 14], [40.5, 1], [36, -12], [24, -18], [12, -12], [4, -1], [-7, 1], [-14, -8], [-23, -17.5], [-36, -15], [-40.5, -2], [-37, 12], [-28, 18.5]],
    branches: [{ demi: 2.9, de: 6.05, a: 10.95, pts: [[24, -18], [14, -21.5], [0, -20.5], [-12, -20], [-23, -17.5]], boue: true }],
    vide: [], sauts: [], fleches: [[1.6, 0], [4.4, -2], [8.5, 0], [13.4, 2]], oeufs: [2.6, 6.8, 9.6, 12.9], zones: [],
    obstacles: [['pilier', 3.55, 0, 1.5], ['cactus', 5.2, 2.4, 0.8], ['cactus', 12.4, -2.6, 0.8], ['rocher', 14.6, 0.4, 1.4]] },
  { id: 'marais', nom: 'Le huit du marais', theme: 'marais', lacs: [[27, 0, 10, 8.5], [-27, 0, 10, 8.5]], demi: 4.9, info: 'On se croise au milieu, gare au choc',
    pts: [[-24, 19], [-10, 10.5], [0, 0], [10, -10.5], [25, -19], [39, -13], [42, 0], [39, 13], [25, 19], [10, 10.5], [0, 0], [-10, -10.5], [-25, -19], [-39, -13], [-42, 0], [-37, 14]],
    branches: [], vide: [[4.6, 7.6, 1], [12.6, 15.2, -1]], sauts: [], fleches: [[0.7, 0], [6, -2.4], [8.7, 0], [14, 2.4]], oeufs: [1.1, 4.3, 7.4, 9.2, 12.5],
    zones: [['boue', 5.4, -2.4, 2.6], ['boue', 13.5, 2.2, 2.8], ['boue', 8.2, 2, 2.2]], obstacles: [['souche', 3.2, 0, 1.1], ['souche', 11.3, 1.4, 1.1]],
    troupeau: { de: [7.2, -30], a: [-7.2, 30], bete: 'compso', nb: 6, tous: 11, v: 11 } },
  { id: 'volcan', nom: 'La gueule du volcan', theme: 'volcan', lacs: [[15, -5, 19, 7.5], [-14, -4, 14, 7], [3, 21, 9, 7]], demi: 4.8, info: 'Pousse les autres dans la lave',
    pts: [[-22, -19], [-6, -19], [10, -19], [26, -19], [38, -13], [41, 1], [37, 14], [24, 19], [11, 16], [3, 7], [-6, 7], [-14, 16], [-27, 19], [-38, 14], [-41, 4], [-36, -4], [-39.5, -12], [-33, -18]],
    branches: [], vide: [[0.6, 5.6, 1], [8.3, 11.3, -1], [14.6, 15.6, 1]], sauts: [[1.85, 6]], fleches: [[3.4, -2], [6.6, 0], [11.9, 0]], oeufs: [1.1, 4.4, 7.4, 9.5, 12.6],
    zones: [], obstacles: [['rocher', 7.8, 0, 1.3], ['rocher', 13.4, -2.2, 1.2]], bombes: { tous: 2.1 } },
  { id: 'glacier', nom: 'Le glacier', theme: 'glacier', lacs: [[2, -14, 6.5, 9], [-19, 6, 8, 5], [23, 8, 9, 5]], demi: 4.9, info: 'Ça glisse, freine avant les virages',
    pts: [[8, 19], [-10, 18], [-27, 19], [-39, 13], [-41, -1], [-36, -14], [-24, -18.5], [-14, -11], [-8, 0], [2, 3], [11, -4], [17, -15], [29, -19], [39, -12], [41, 2], [36, 14], [24, 19]],
    branches: [], vide: [[7.4, 10.4, 0]], sauts: [], fleches: [[1.5, 0], [5.6, -2], [12.5, 0]], oeufs: [2.4, 5, 7.2, 10.6, 13.8],
    zones: [['glace', 3.4, 0, 6.5], ['glace', 9.1, 0, 5.5], ['glace', 13.4, 0, 6.5], ['glace', 0.4, 1.5, 4]], obstacles: [['glacon', 1, -1.8, 1.2], ['glacon', 6.4, 2, 1.1]],
    troupeau: { de: [-20, 31], a: [-14, 8], bete: 'mammouth', nb: 2, tous: 13, v: 5.5, retour: true } },
];

/* Une courbe lisse passant par les points, découpée tous les PAS */
function tracer(pts, ferme) {
  const n = pts.length, q = i => ferme ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], fin = ferme ? n : n - 1, fins = [];
  for (let i = 0; i < fin; i++) for (let k = 0; k < 60; k++) { const t = k / 60, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); fins.push([f(0), f(1), i + t]); }
  fins.push(ferme ? [...fins[0].slice(0, 2), n] : [...pts[n - 1], n - 1]);
  const cum = [0]; for (let i = 1; i < fins.length; i++) cum.push(cum[i - 1] + Math.hypot(fins[i][0] - fins[i - 1][0], fins[i][1] - fins[i - 1][1]));
  const L = cum[cum.length - 1], N = Math.round(L / PAS), l = []; let j = 0;
  for (let i = 0; i < (ferme ? N : N + 1); i++) { const s = i * L / N; while (j < cum.length - 2 && cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = fins[j], b = fins[j + 1]; l.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, u: a[2] + (b[2] - a[2]) * t, s }); }
  l.forEach((p, i) => { const a = ferme ? l[(i - 1 + l.length) % l.length] : l[Math.max(0, i - 1)], b = ferme ? l[(i + 1) % l.length] : l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; });
  return { l, L };
}

class Piste {
  constructor(def) {
    Object.assign(this, { def, id: def.id, nom: def.nom, theme: def.theme, lacs: def.lacs || [] });
    const { l, L } = tracer(def.pts, true); this.L = L; this.N = l.length; this.p = l;
    for (const p of l) { p.demi = def.demi; p.vd = p.vg = false; for (const [a, b, c] of def.vide) if (p.u >= a && p.u <= b) { if (c >= 0) p.vd = true; if (c <= 0) p.vg = true; } }
    /* un saut : le tremplin, puis le trou */
    this.sauts = def.sauts.map(([u, l]) => { const s = this.sDe(u); for (const p of this.p) { const d = p.s - s; if (d >= 0 && d <= l) p.trou = true; if (d >= -1 && d <= l + 1) p.vd = p.vg = true; } return { s, l }; });
    this.branches = def.branches.map(b => { const t = tracer(b.pts, false), s0 = this.sDe(b.de), s1 = this.sDe(b.a); for (const p of t.l) Object.assign(p, { s: s0 + (s1 - s0) * p.s / t.L, demi: b.demi, br: true, boue: !!b.boue && p.s > 9 && p.s < t.L - 9 }); this.p.push(...t.l); return t.l; });
    this.fleches = def.fleches.map(([u, o]) => ({ ...this.pos(this.sDe(u), o) }));
    this.zones = def.zones.map(([type, u, o, r]) => ({ type, r, ...this.pos(this.sDe(u), o) }));
    this.obstacles = def.obstacles.map(([type, u, o, r]) => ({ type, r, ...this.pos(this.sDe(u), o) }));
    this.oeufs = def.oeufs.flatMap(u => [-3, -1, 1, 3].map(o => this.pos(this.sDe(u), o * def.demi / 4.2)));
    for (const b of this.branches) { const m = b[b.length >> 1]; this.oeufs.push({ x: m.x, z: m.z, s: m.s, o: 0, a: Math.atan2(m.tx, m.tz) }); }
  }
  sDe(u) { let m = null, e = 1e9; for (let i = 0; i < this.N; i++) { const d = Math.abs(this.p[i].u - u); if (d < e) { e = d; m = this.p[i]; } } return m.s; }
  en(s) { return this.p[((Math.round(s / this.L * this.N) % this.N) + this.N) % this.N]; }
  pos(s, o = 0) { const p = this.en(s); return { x: p.x - p.tz * o, z: p.z + p.tx * o, s: p.s, o, a: Math.atan2(p.tx, p.tz) }; }
  tour(d) { const L = this.L; d %= L; return d > L / 2 ? d - L : d < -L / 2 ? d + L : d; }
  /* Où en est-on ? Cherche seulement près de s, pour ne pas sauter d'un bout de piste à un autre. */
  suivre(x, z, s, large = 13) {
    const i0 = Math.round(s / this.L * this.N), n = Math.round(large / PAS); let m = null, e = 1e9;
    for (let k = -n; k <= n; k++) { const p = this.p[((i0 + k) % this.N + this.N) % this.N], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < e) { e = d; m = p; } }
    for (let i = this.N; i < this.p.length; i++) { const p = this.p[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < e && Math.abs(this.tour(p.s - s)) < large) { e = d; m = p; } }
    return { p: m, d: Math.sqrt(e) };
  }
  /* Le morceau de piste le plus proche, où qu'il soit. hors > 0 : au-delà du bas-côté. o > 0 : à droite. */
  sol(x, z) {
    let m = null, e = 1e9; for (const p of this.p) { const d = Math.hypot(p.x - x, p.z - z) - p.demi; if (d < e) { e = d; m = p; } }
    return { p: m, hors: e - EPAULE, bord: e, o: (x - m.x) * -m.tz + (z - m.z) * m.tx, d: e + m.demi };
  }
}
if (typeof module !== 'undefined') module.exports = { CIRCUITS, Piste, PAS, EPAULE, TERRAIN };
