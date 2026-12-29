/* Les dinosaures propres à Château-Magnon, faits avec les outils de Kayou3D. Ne dépend que de Kayou3D : un autre jeu peut recopier ce fichier.
   Le compso et l'ankylosaure viennent de Dino-squive (dinos-esquive.js), les autres de Kayou.
   const D = creerDinosChateau(Kayou3D, Dinos3D); D.cree('cracheur' | 'brachio' | 'roi', { finesse }) rend un objet 3D tourné vers +z avec anime(dt, { v, gueule }), comme K.bete. */
function creerDinosChateau(K, autres) {
  const { T, M, G, pose, boule, tube, pic, boyau, oeil, patteDe, OS, TRAIT_GROS, GENRES, bipede } = K, gros = { trait: TRAIT_GROS };
  const peau = (...l) => l.forEach(c => GENRES.set(c, 2));
  /* Pattes en opposition, mâchoire qui s'ouvre : le même mouvement que les bêtes de Kayou */
  function animer(g, plus) {
    let p = 0; g.anime = (dt = 0, { v = 1, gueule = 0 } = {}) => {
      p += dt * 10 * v; const deux = g.pattes.length < 3; g.pattes.forEach((q, k) => { q.rotation.x = v ? Math.sin(p + ((deux ? k === 0 : k === 0 || k === 3) ? 0 : Math.PI)) * (deux ? 0.75 : 0.5) : 0; });
      if (g.machoire) g.machoire.rotation.x += ((gueule ? 0.18 + gueule * 0.6 : 0.18 + Math.sin(p) * 0.1) - g.machoire.rotation.x) * Math.min(1, dt * 16 || 1); if (plus) plus(p, gueule, dt, v);
    }; g.anime(0, { v: 0 }); return g;
  }
  const modeles = {
    /* Dilophosaure : une collerette qui se déploie quand il crache, deux crêtes sur le crâne */
    cracheur() {
      const c = '#2fa58c', c2 = '#1c6b66', v = '#e6f0b0', r = '#ff7a3c', j = '#ffd23c'; peau(c, c2, v, r, j); const g = bipede(c, c2, v, r), col = new T.Group(); col.position.set(0, 3.15, 1.2);
      const l = []; for (let k = 0; k < 11; k++) { const a = -0.55 + k / 10 * 4.24, x = Math.cos(a), y = Math.sin(a); l.push(M(boyau([[x * 0.25, y * 0.25, 0], [x * 0.85, y * 0.85, -0.12], [x * 1.35, y * 1.35, -0.42]], [0.12, 0.3, 0.05], 7, 3, 0.35), k % 2 ? r : j), pic(c2, [x * 1.3, y * 1.3, -0.4], [x, y, -0.4], 0.34, 0.07)); }
      col.add(pose(l, gros)); g.add(col); const cr = []; for (const s of [-1, 1]) cr.push(M(boyau([[s * 0.2, 3.72, 2.35], [s * 0.26, 4.25, 1.85], [s * 0.26, 4.3, 1.25], [s * 0.22, 3.85, 0.95]], [0.05, 0.15, 0.17, 0.04], 8, 4, 0.45), r)); g.add(pose(cr, gros));
      return animer(g, (p, gu) => { const k = gu ? 1.15 : 0.5; col.scale.set(k, k, 1); });
    },
    /* Brachiosaure : une colline à long cou, l'air ahuri */
    brachio() {
      const c = '#5f86c9', c2 = '#3d5a99', v = '#dfe6f2', g = new T.Group(), pattes = []; peau(c, c2, v);
      const l = [M(boyau([[0, 1.6, -6], [0, 1.9, -4.2], [0, 2.9, -2.6], [0, 3.6, -1], [0, 3.8, 0.6], [0, 4.1, 1.7]], [0.05, 0.42, 1.0, 1.6, 1.55, 1.0], 16, 4), c), M(boyau([[0, 4.0, 1.2], [0, 5.0, 2.3], [0, 6.8, 2.8], [0, 8.4, 3.1]], [1.05, 0.7, 0.48, 0.42], 14, 4), c), M(boyau([[0, 2.7, -2], [0, 2.75, -0.4], [0, 3.1, 1.1]], [0.7, 1.15, 0.7], 12, 3), v)];
      for (let k = 0; k < 16; k++) l.push(M(boule(0.3, 8, 6), c2, [(k % 2 ? 1 : -1) * (0.35 + (k % 4) * 0.22), 4.95 - (k % 4) * 0.13 - Math.abs(k - 9) * 0.06, 1.1 - k * 0.24], [0, 0, 0], [1, 0.4, 1]));
      for (let k = 0; k < 7; k++) l.push(pic('#f2b632', [0, 5.6 + k * 0.42, 2.02 + k * 0.11], [0, 0.35, -1], 0.36, 0.12, 0.45));
      g.add(pose(l, gros)); const t = new T.Group(); t.position.set(0, 8.5, 3.1); const h = [M(boule(0.62, 16, 12), c, [0, 0.15, 0], [0, 0, 0], [1, 0.95, 1.1]), M(boyau([[0, 0.05, 0.2], [0, -0.02, 0.9], [0, -0.02, 1.4]], [0.5, 0.5, 0.3], 12, 3, 0.8), c), M(boule(0.08, 6, 5), '#2a1710', [0.17, 0.32, 1.4]), M(boule(0.08, 6, 5), '#2a1710', [-0.17, 0.32, 1.4]), M(boyau([[0, 0.55, 0.3], [0, 0.95, 0], [0, 0.6, -0.45]], [0.18, 0.26, 0.08], 8, 3, 0.6), c2)];
      for (const s of [-1, 1]) { h.push(...oeil(s, 0.36, 0.55, 0.35, 0.3)); for (let k = 0; k < 4; k++) h.push(M(K.boite(0.13, 0.17, 0.08), '#fff8e6', [s * (0.1 + k * 0.09), -0.28, 1.35 - k * k * 0.05])); } t.add(pose(h, gros));
      const m = new T.Group(); m.position.set(0, -0.18, 0.15); m.add(pose([M(boyau([[0, -0.05, 0], [0, -0.15, 0.6], [0, -0.12, 1.1]], [0.38, 0.36, 0.2], 12, 3, 0.5), c), M(boule(0.22, 10, 8), '#d2505a', [0, 0, 0.7], [0, 0, 0], [0.9, 0.35, 1.8])], gros)); t.add(m); g.add(t); g.machoire = m;
      const pied = patteDe(g, 0, pattes); for (const x of [-0.95, 0.95]) for (const z of [-1.7, 1.3]) pied(x, 2.6, z, [M(boyau([[0, 0.5, 0], [0, -1.1, 0.04], [0, -2.5, 0]], [0.62, 0.48, 0.55], 12, 3), c), ...[-1, 0, 1].map(k => M(boule(0.16, 7, 5), OS, [k * 0.26, -2.45, 0.46]))]);
      g.pattes = pattes; return animer(g, (p, gu, dt, v2) => { t.rotation.x = gu * 0.5 + Math.sin(p * 0.5) * 0.06; g.children[0].rotation.z = v2 ? Math.sin(p) * 0.015 : 0; });
    },
    /* Le Roi Rex : un tyrannosaure rouge couronné, balafré et ceinturé */
    roi() {
      const c = '#b3302a', c2 = '#6d1a22', v = '#f0b56a', or = '#ffcb2e'; peau(c, c2, v); const g = bipede(c, c2, v, '#2a1710'), l = [M(new T.CylinderGeometry(0.44, 0.38, 0.3, 14, 1), or, [0, 4.14, 1.45], [-0.12, 0, 0]), M(new T.TorusGeometry(0.42, 0.06, 7, 18), '#d98a1c', [0, 4.02, 1.46], [Math.PI / 2 - 0.12, 0, 0])];
      for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; l.push(M(new T.ConeGeometry(0.14, 0.42, 4), or, [Math.cos(a) * 0.38, 4.44 - Math.sin(a) * 0.05, 1.42 + Math.sin(a) * 0.38]), M(boule(0.08, 7, 5), k % 2 ? '#3f7bff' : '#3be02c', [Math.cos(a) * 0.43, 4.15 - Math.sin(a) * 0.05, 1.45 + Math.sin(a) * 0.43])); }
      for (const [x, y, z, q] of [[0.55, 3.25, 1.9, 0.5], [0.52, 3.12, 2.1, 0.5], [0.8, 2.3, -0.2, 0.3], [0.82, 2.1, 0, 0.3]]) l.push(M(boyau([[0, 0.2, 0], [0.02, 0, 0.04], [0, -0.2, 0]], [0.01, 0.05, 0.01], 6, 3, 0.4), '#ffb09a', [x, y, z], [q, 0, 0]));
      l.push(M(new T.TorusGeometry(0.74, 0.1, 7, 22), '#5a3320', [0, 2.2, 0.62], [1.05, 0, 0], [0.92, 1, 1]), M(K.dalle(0.5, 0.5, 0.12, 3), OS, [0, 1.55, 1.1], [0.5, 0, 0], 1, 6)); g.add(pose(l, gros)); return animer(g);
    },
  };
  return { noms: Object.keys(modeles), cree: (n, { finesse = 1 } = {}) => modeles[n] ? K.avecFinesse(finesse, modeles[n]) : n === 'compso' || n === 'ankylo' ? autres.bete(n, { finesse }) : K.bete({ tricera: 'trice' }[n] || n, { finesse }) };
}
