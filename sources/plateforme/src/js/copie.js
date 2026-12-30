/* La copie d'une partie, de l'ordinateur vers les téléphones qui la dessinent. Aucun affichage ici (essai : telephone/essai/copie.js).
 *   const e = Copie.emetteur({ sans: ['evts'], fige: ['decor'] });   e.prendre([partie, vue]) -> ce qui a changé, en texte ; e.complet() -> tout, pour un téléphone qui arrive
 *   const r = Copie.recepteur({ classes: { Partie } });              r.recevoir(texte) ; r.lisser(maintenant) à chaque image ; r.racines -> [partie, vue]
 * Les objets gardent leur identité et leur classe : le dessin du jeu lit la copie comme l'original. sans : champs jamais envoyés ; fige : champs lus une seule fois. */
const Copie = (() => {
  const etranger = (v) => v.isObject3D || v.isMaterial || v.isBufferGeometry || v.isTexture || v.nodeType || v === window || v instanceof Promise || ArrayBuffer.isView(v) && v.length > 4096;
  const nomClasse = (o) => (Array.isArray(o) ? '[]' : o instanceof Map ? '{M}' : o instanceof Set ? '{S}' : ArrayBuffer.isView(o) ? '[]' : o.constructor && o.constructor !== Object ? o.constructor.name : '');
  function emetteur({ sans = [], fige = [] } = {}) {
    const nos = new WeakMap(), memo = new Map(), figes = new Map(); let suivant = 1, racines = [], temps = 0; sans = new Set(sans); fige = new Set(fige);
    function prendre(l, t = performance.now()) {
      const vus = new Set(), neufs = [], change = [], pile = []; temps = Math.round(t);
      const no = (o) => { let n = nos.get(o); if (!n) nos.set(o, n = suivant++); if (!vus.has(n)) { vus.add(n); pile.push([o, n]); } return [n]; };
      const val = (v) => { if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : ['n', String(v)]; if (v === undefined) return []; if (v === null || typeof v === 'string' || typeof v === 'boolean') return v; return no(v); };
      const garder = (v) => typeof v !== 'function' && typeof v !== 'symbol' && typeof v !== 'bigint' && !(v && typeof v === 'object' && etranger(v));
      racines = l.map(val);
      while (pile.length) {
        const [o, n] = pile.pop(); let m = memo.get(n); if (!m) { memo.set(n, m = { c: nomClasse(o), f: {} }); neufs.push([n, m.c]); }
        const f = {}, d = [], actuels = new Set(); let des = false;
        const poser = (k, v) => { actuels.add(k); const a = m.f[k]; if (a === v && a !== undefined || a && v && typeof v === 'object' && JSON.stringify(a) === JSON.stringify(v)) return; m.f[k] = f[k] = v; des = true; };
        if (m.c === '{M}' || m.c === '{S}') { const e = []; o.forEach((v, k) => { if (!garder(v) || !garder(k)) return; if (m.c === '{M}') e.push(val(k)); e.push(val(v)); }); poser('e', e); }
        else {
          for (const k in o) { if (sans.has(k)) continue; let v; try { v = o[k]; } catch { continue; } if (!garder(v)) continue;
            if (fige.has(k) && v && typeof v === 'object') { let q = figes.get(v); if (!q) { const avant = new Set(vus), attente = pile.splice(0), r = no(v); vider(); q = { r, l: [...vus].filter((x) => !avant.has(x)) }; figes.set(v, q); pile.push(...attente); } else for (const x of q.l) vus.add(x); poser(k, q.r); }
            else poser(k, val(v)); }
          if (m.c === '[]') poser('length', o.length);
        }
        for (const k in m.f) if (!actuels.has(k)) { delete m.f[k]; if (m.c !== '[]') { d.push(k); des = true; } }
        if (des) change.push(d.length ? [n, f, d] : [n, f]);
        if (prendre.fin) return null;
      }
      function vider() { while (pile.length) { const [o, n] = pile.pop(); if (memo.has(n)) continue; const m = { c: nomClasse(o), f: {} }; memo.set(n, m); neufs.push([n, m.c]); if (m.c === '{M}' || m.c === '{S}') { const e = []; o.forEach((v, k) => { if (!garder(v) || !garder(k)) return; if (m.c === '{M}') e.push(val(k)); e.push(val(v)); }); m.f.e = e; } else { for (const k in o) { if (sans.has(k)) continue; const v = o[k]; if (garder(v)) m.f[k] = val(v); } if (m.c === '[]') m.f.length = o.length; } change.push([n, m.f]); } }
      const partis = []; for (const n of memo.keys()) if (!vus.has(n)) { memo.delete(n); partis.push(n); }
      return JSON.stringify({ t: temps, r: racines, c: neufs, f: change, p: partis });
    }
    return { prendre, complet: () => JSON.stringify({ t: temps, r: racines, c: [...memo].map(([n, m]) => [n, m.c]), f: [...memo].map(([n, m]) => [n, m.f]), tout: 1 }) };
  }
  const LISSE = ['x', 'y', 'z', 'h', 'px', 't', 'a', 'angle', 'cap', 'vise', 'rot', 'pas'], TOURNE = new Set(['a', 'ang', 'angle', 'cap', 'vise']);
  function recepteur({ classes = {}, lisse = LISSE, saut = 150 } = {}) {
    let objets = new Map(), racines = [], glisse = [], pas = 50, recu = 0, heure = 0; const doux = new Set(lisse);
    const lire = (v) => (Array.isArray(v) ? (v.length ? v[0] === 'n' ? Number(v[1]) : objets.get(v[0]) : undefined) : v);
    const mettre = (o, k, v) => { try { o[k] = v; if (o[k] === v || v !== v) return; } catch { /* lecture seule dans la classe */ } Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: true }); };
    function recevoir(texte, ici = performance.now()) {
      const m = typeof texte === 'string' ? JSON.parse(texte) : texte, neufs = new Set(); for (const [o, k, , b] of glisse) o[k] = b; glisse = []; if (m.tout) objets = new Map();
      if (heure && m.t > heure && m.t - heure < 500) pas += (Math.min(200, m.t - heure) - pas) * 0.1; heure = m.t; recu = ici;
      for (const [n, c] of m.c) { objets.set(n, c === '[]' ? [] : c === '{M}' ? new Map() : c === '{S}' ? new Set() : classes[c] ? Object.create(classes[c].prototype) : {}); neufs.add(n); }
      for (const [n, f, d] of m.f) {
        const o = objets.get(n); if (!o) continue;
        if (o instanceof Map) { o.clear(); for (let i = 0; i < f.e.length; i += 2) o.set(lire(f.e[i]), lire(f.e[i + 1])); continue; } if (o instanceof Set) { o.clear(); for (const v of f.e) o.add(lire(v)); continue; }
        for (const k in f) { let v = lire(f[k]); const a = o[k];
          if (doux.has(k) && !neufs.has(n) && typeof v === 'number' && typeof a === 'number') { if (TOURNE.has(k)) while (Math.abs(v - a) > Math.PI) v -= Math.sign(v - a) * 2 * Math.PI; if (Math.abs(v - a) < saut) { glisse.push([o, k, a, v]); continue; } }
          mettre(o, k, v); }
        if (d) for (const k of d) delete o[k];
      }
      for (const n of m.p || []) objets.delete(n); racines = m.r.map(lire);
    }
    /* Entre deux messages, les nombres qui bougent glissent vers leur nouvelle valeur. */
    function lisser(ici = performance.now()) { const u = Math.max(0, Math.min(1.25, (ici - recu) / Math.max(20, pas))); for (const [o, k, a, b] of glisse) o[k] = a + (b - a) * u; }
    return { recevoir, lisser, get racines() { return racines; }, get age() { return performance.now() - recu; } };
  }
  return { emetteur, recepteur };
})();
/* Les caméras de la vue d'un joueur, pour vue-telephone.js et les jeux. */
const CamerasKayou = {
  /* Pour un jeu en rail : les yeux en (x, y, z), qui regardent vers l'avant (dx, dy, dz) ; sinon la vue de côté, centrée sur le joueur. */
  suivre(camera, v, [x, y, z], [dx, dy, dz], haut = [0, 1, 0], recul = 20) {
    camera.up.set(...haut); if (v.vue !== 'fps') { camera.up.set(0, 1, 0); camera.position.set(x + 2, y + 2, z + recul); camera.lookAt(x + 2, y + 1, z); return; }
    const c = Math.cos(v.cap), s = Math.sin(v.cap), k = Math.cos(v.pente), p = Math.sin(v.pente), g = [dy * haut[2] - dz * haut[1], dz * haut[0] - dx * haut[2], dx * haut[1] - dy * haut[0]]; // g : la droite
    camera.position.set(x, y, z); camera.lookAt(x + (dx * c + g[0] * s) * k + haut[0] * p, y + (dy * c + g[1] * s) * k + haut[1] * p, z + (dz * c + g[2] * s) * k + haut[2] * p);
  },
  /* Les yeux en (x, y, z), ou la caméra au-dessus du joueur à cette hauteur. Le haut de la carte est vers z négatif. */
  placer(camera, v, x, y, z, haut = 15) { if (v.vue === 'fps') { const c = Math.cos(v.pente); camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(x + Math.sin(v.cap) * c, y + Math.sin(v.pente), z - Math.cos(v.cap) * c); } else { camera.position.set(x, haut, z + haut * 0.42); camera.up.set(0, 1, 0); camera.lookAt(x, 0, z); } },
};
if (typeof module !== 'undefined') module.exports = Copie;
