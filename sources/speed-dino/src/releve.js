/* Un relevé : tout ce qu'il faut pour redessiner la course à un instant, en peu de place. Sert aux téléphones et au ralenti de l'arrivée. */
const Releve = (() => {
  const A = n => Math.round(n * 100) / 100, NOMS = Object.keys(OBJETS), BITS = ['derape', 'fini', 'surBoue', 'surGlace', 'protege', 'perdu', 'tire', 'tourneFort'], SUITE = ['chute', 'geant', 'bouclier', 'charge', 'sonne', 'ecrase', 'coupA', 'coupDir', 'abeilles', 'porte', 'boost', 'geste', 'coupT'];
  function prendre(C) {
    return { t: Math.round(C.t * 1000) / 1000, f: C.finT === null ? -1 : Math.max(0, Math.ceil(C.finT)),
      J: C.js.map(j => { const v = { ...j, protege: j.inv > 0, perdu: j.envers > 0.8, tire: j.tirage > 0, tourneFort: !!j.tourne, geste: (j.gesteT || 0) - C.t }; const plus = {}; SUITE.forEach((n, i) => { if (n === 'coupDir' ? j.coupA > 0 && v[n] : v[n] > 0) plus[i] = A(v[n]); }); if (j.corde && !j.corde.traine) plus.c = j.corde.cible.no; if (j.corde && j.corde.traine) plus.l = 1;
        return [j.no, A(j.x), A(j.z), A(j.a), A(j.h), A(j.vx), A(j.vz), A(j.virage || 0), j.rang, j.tour, j.objet ? NOMS.indexOf(j.objet) : -1, BITS.reduce((s, n, i) => s | (v[n] ? 1 << i : 0), 0), A(j.r), plus]; }),
      T: C.tirs.map(q => [q.ruche ? 1 : 0, A(q.x), A(q.z), A(q.h || 0)]), P: C.pieges.map(q => [A(q.x), A(q.z), A(q.t)]), M: C.meteores.map(q => [A(q.x), A(q.z), A(q.t), q.r, q.lave ? 1 : 0]), B: C.betes.map(q => [A(q.x), A(q.z), A(q.a), q.sens, q.pause > 0 ? 0 : q.v]), O: C.oeufs.map(e => e.t > 0.3 ? 0 : 1).join('') };
  }
  /* Une fausse course, que la vue dessine comme une vraie. fiches : [{ no, dino }] */
  class Miroir {
    constructor(piste, fiches, tours, objets) { Object.assign(this, { piste, tours, objets, t: 0, finT: -1, tirs: [], pieges: [], meteores: [], betes: [], oeufs: piste.oeufs.map(p => ({ ...p, t: 0 })), js: fiches.map(f => ({ no: f.no, D: DINOS[f.dino], r: DINOS[f.dino].r, x: 0, z: 0, a: 0, h: 0, vx: 0, vz: 0, rang: 1, tour: 0, objet: null, gesteT: 0, inv: 0, envers: 0, tirage: 0, corde: null })) }); }
    /* entre les relevés a et b ; k peut dépasser un peu 1 pour prolonger le mouvement */
    poser(a, b, k) {
      const m = (x, y) => x + (y - x) * k, borne = Math.min(1, k); this.t = m(a.t, b.t); this.finT = b.f;
      for (const q of b.J) {
        const j = this.js.find(o => o.no === q[0]); if (!j) continue; const p = a.J.find(o => o[0] === q[0]) || q, loin = Math.hypot(q[1] - p[1], q[2] - p[2]) > 6, e = loin ? q : p;
        j.x = m(e[1], q[1]); j.z = m(e[2], q[2]); j.a = e[3] + ecart(q[3], e[3]) * k; j.h = Math.max(-9, m(e[4], q[4])); j.vx = m(e[5], q[5]); j.vz = m(e[6], q[6]); j.virage = m(e[7], q[7]); j.rang = q[8]; j.tour = q[9]; j.objet = q[10] < 0 ? null : NOMS[q[10]]; j.r = q[12];
        BITS.forEach((n, i) => j[n] = !!(q[11] >> i & 1)); j.inv = j.protege ? 1 : 0; j.envers = j.perdu ? 1 : 0; j.tirage = j.tire ? 1 : 0; j.tourne = j.tourneFort ? 1 : 0; SUITE.forEach((n, i) => { const u = p[13][i] ?? q[13][i] ?? 0, w = q[13][i] ?? 0; j[n] = u + (w - u) * borne; }); j.gesteT = this.t + j.geste; j.traine = !!q[13].l; const c = q[13].c !== undefined && this.js.find(o => o.no === q[13].c); j.corde = c ? { cible: c } : null;
      }
      const L = (x, y, f) => y.map((q, i) => f(x.length === y.length && Math.hypot(x[i][f.x] - q[f.x], x[i][f.x + 1] - q[f.x + 1]) < 5 ? x[i] : q, q)), F = (x, f) => (f.x = x, f);
      this.tirs = L(a.T, b.T, F(1, (p, q) => ({ ruche: q[0], x: m(p[1], q[1]), z: m(p[2], q[2]), h: m(p[3], q[3]) }))); this.pieges = b.P.map(q => ({ x: q[0], z: q[1], t: q[2] })); this.meteores = L(a.M, b.M, F(0, (p, q) => ({ x: m(p[0], q[0]), z: m(p[1], q[1]), t: Math.max(0, m(p[2], q[2])), r: q[3], lave: !!q[4] }))); this.betes = L(a.B, b.B, F(0, (p, q) => ({ x: m(p[0], q[0]), z: m(p[1], q[1]), a: q[2], sens: q[3], v: q[4], pause: q[4] ? 0 : 1 }))); this.oeufs.forEach((e, i) => e.t = b.O[i] === '1' ? 0 : 1); return this;
    }
  }
  /* L'instant h dans une suite de relevés rangés par heure */
  function aHeure(l, h) { let i = l.length - 1; while (i > 0 && l[i - 1].t > h) i--; const b = l[i], a = l[Math.max(0, i - 1)], d = b.t - a.t; return [a, b, d > 0 ? Math.max(0, Math.min(1.8, (h - a.t) / d)) : 1]; }
  return { prendre, Miroir, aHeure, NOMS };
})();
if (typeof module !== 'undefined') module.exports = { Releve };
