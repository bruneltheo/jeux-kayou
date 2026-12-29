/* Les montures, les objets et le décor, en 3D. L'avant est vers +z, les pieds à y = 0. */
const Modeles = (() => {
  const K = Kayou3D, { T, M, G, pose, boule, boyau, pic, tour, tube, cone, OS, TRAIT, TRAIT_FIN } = K, TG = K.TRAIT_GROS;
  /* Stégosaure : dos rond, deux rangées de grandes plaques, queue à piquants */
  function stego(c = '#3f8f6b', c2 = '#24604a', v = '#dfe8b8', p = '#f08a3c') {
    for (const q of [c, c2, v, p]) K.GENRES.set(q, 2);
    const g = new T.Group(), queue = new T.Group(), tete = new T.Group(), l = [M(boyau([[0, 1.5, -2.1], [0, 1.85, -1.3], [0, 2.05, -0.3], [0, 1.7, 0.8], [0, 1.25, 1.6]], [0.42, 0.92, 1.1, 0.82, 0.4], 16, 4), c), M(boyau([[0, 1.15, -1.3], [0, 1.1, -0.3], [0, 1.05, 0.9]], [0.5, 0.75, 0.5], 13, 3), v)];
    const plaque = (s, y, z, h, i) => M(G(2, new T.ConeGeometry(0.5 * h, 1.1 * h, 4)), i % 2 ? p : '#ffb25e', [s * 0.42, y + h * 0.36, z], [0, s * 0.35, -s * 0.5], [0.28, 1, 1]);
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const z = 1.3 - k * 0.68 + (s > 0 ? 0.3 : 0); if (Math.abs(z + 0.25) < 0.62) continue; l.push(plaque(s, 2.95 - (z + 0.3) ** 2 * 0.26, z, 1.25 - Math.abs(k - 2.5) * 0.12, k)); }
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) l.push(M(boule(0.2, 8, 6), c2, [s * (0.98 - Math.abs(k - 3) * 0.07), 1.9 - (k % 2) * 0.35, 0.9 - k * 0.36], [0, 0, 0], [0.4, 0.8, 0.9]));
    g.add(pose(l, { trait: TG }));
    queue.position.set(0, 1.55, -2); const q = [M(boyau([[0, 0, 0.3], [0, -0.05, -0.7], [0, 0.05, -1.5], [0, 0.25, -2.2]], [0.46, 0.3, 0.17, 0.05], 12, 4), c)]; for (const z of [-1.45, -1.85]) for (const s of [-1, 1]) q.push(pic(OS, [s * 0.1, 0.12, z], [s, 0.45, -0.5], 0.8, 0.11)); for (let k = 0; k < 3; k++) q.push(M(G(2, new T.ConeGeometry(0.3 - k * 0.06, 0.6 - k * 0.1, 4)), p, [0, 0.42 - k * 0.06, -0.1 - k * 0.42], [0, 0, 0], [0.3, 1, 1])); queue.add(pose(q, { trait: TG })); g.add(queue);
    tete.position.set(0, 1.3, 1.6); const h = [M(boyau([[0, 0, -0.3], [0, 0.12, 0.3], [0, 0.08, 0.9], [0, -0.02, 1.25]], [0.4, 0.46, 0.34, 0.1], 14, 4, 0.92), c), M(boyau([[0, 0, 1.0], [0, -0.08, 1.3], [0, -0.2, 1.34]], [0.24, 0.18, 0.04], 10, 3), '#e0b060')]; for (const s of [-1, 1]) h.push(...K.oeil(s, 0.27, 0.42, 0.5, 0.21)); tete.add(pose(h, { trait: TG })); g.add(tete);
    g.pattes = []; for (const x of [-0.62, 0.62]) for (const z of [-1.2, 0.75]) { const a = new T.Group(), n = z < 0 ? 1.35 : 1.0; a.position.set(x, n, z); a.add(pose([M(boyau([[0, 0.3, 0], [x * 0.12, -0.4 * n, 0.05], [0, -n + 0.08, 0]], [0.42, 0.31, 0.32], 11, 3), c), ...[-1, 0, 1].map(k => M(boule(0.1, 7, 5), OS, [k * 0.16, -n + 0.12, 0.28]))], { trait: TG })); g.add(a); g.pattes.push(a); }
    let t = 0; g.anime = (dt = 0, { v = 1 } = {}) => { t += dt * 10 * v; g.pattes.forEach((a, k) => a.rotation.x = v ? Math.sin(t + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.6 : 0); queue.rotation.y = Math.sin(t * 0.5) * 0.3; tete.rotation.x = Math.sin(t) * 0.07; return g; }; return g;
  }
  /* fabrique, échelle, assise du cavalier dans le repère du dino [hauteur, profondeur] */
  const BETES = {
    raptor: [f => K.bete('raptor', { finesse: f }), 0.72, [2.55, -0.6]], rex: [f => K.bete('rex', { finesse: f, couleurs: ['#7da33a', '#4a6f22', '#e4d08c', '#d8452e'] }), 0.82, [2.55, -0.6]], trice: [f => K.bete('trice', { finesse: f }), 0.82, [2.55, -0.55]],
    compso: [f => Dinos3D.bete('compso', { finesse: f }), 1.6, [0.78, -0.22]], ankylo: [f => Dinos3D.bete('ankylo', { finesse: f }), 1.12, [1.42, -0.3]], pachy: [f => Dinos3D.bete('pachy', { finesse: f }), 1.6, [1.0, -0.32]],
    stego: [f => K.avecFinesse(f, () => stego()), 0.82, [2.98, -0.28]], micro: [f => Dinos3D.bete('micro', { finesse: f }), 1.4, [1.05, -0.2]],
  };
  /* Une monture et son cavalier. joue(dt, etat) anime les deux. */
  function monture(id, look, couleur, symbole, finesse = 0.6) {
    let [fab, ech, [ay, az]] = BETES[id], g = new T.Group(), b = fab(finesse), corps = new T.Group(), p = K.bonhomme(look, { couleur, symbole, finesse }); ech *= 1.1; b.scale.multiplyScalar(ech); corps.add(b); g.add(corps);
    const selle = pose([M(boule(0.62, 14, 8), couleur, [0, 0, 0], [0, 0, 0], [1.15, 0.28, 1.1]), M(new T.TorusGeometry(0.66, 0.07, 6, 18), '#fff3d6', [0, -0.03, 0], [Math.PI / 2, 0, 0], [1.1, 1.06, 1])], { trait: TRAIT_FIN }); selle.position.set(0, ay * ech + 0.02, az * ech); corps.add(selle);
    p.racine.position.set(0, ay * ech - 0.34, az * ech); p.taille(0.84); corps.add(p.racine);
    Object.assign(g, { bete: b, perso: p, corps, haut: ay * ech + 1.7 }); return g;
  }
  const jette = g => { for (const r of g.reste || []) { r.removeFromParent(); r.geometry?.dispose(); } if (g.ptero) g.ptero.removeFromParent(); g.perso.jette(); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); g.removeFromParent(); };

  /* ---------- Objets ---------- */
  const m5 = (r, g) => G(5, K.caillasse(r, g, 1, 0.18));
  const OBJ = {
    gigot: () => [M(boyau([[0, 0.05, -0.75], [0, 0.12, -0.1], [0, 0, 0.75]], [0.3, 0.52, 0.16], 14, 4), '#c4552b'), M(boule(0.3, 10, 8), '#e88a5a', [0, 0.36, -0.25], [0, 0, 0], [0.8, 0.4, 1.2]), M(tube(0.1, 0.1, 0.7, 8), OS, [0, 0, 1], [Math.PI / 2, 0, 0]), M(boule(0.17, 8, 6), OS, [0.13, 0, 1.35]), M(boule(0.17, 8, 6), OS, [-0.13, 0, 1.35])],
    caillou: () => [M(m5(0.62, 3), [K.SILEX, K.SILEX2], [0, 0.45, 0])],
    bouse: () => [0, 1, 2, 3].map(k => M(boule(0.72 - k * 0.17, 14, 9), k % 2 ? '#7a4a26' : '#8a5630', [Math.sin(k * 2) * 0.07, 0.2 + k * 0.3, Math.cos(k * 2) * 0.07], [0, 0, 0], [1, 0.52, 1])).concat([-1, 1].flatMap(s => K.oeil(s, 0.17, 0.72, 0.42, 0.15))),
    lasso: () => [0, 1, 2].map(k => M(new T.TorusGeometry(0.62 - k * 0.05, 0.09, 8, 24), k % 2 ? '#d9812f' : '#b8692a', [k * 0.05, 0.12 + k * 0.17, 0], [Math.PI / 2, 0, 0])).concat([M(boyau([[0.55, 0.3, 0.2], [0.9, 0.15, 0.6], [0.6, 0.1, 1.05]], [0.09, 0.09, 0.08], 7, 4), '#b8692a')]),
    ruche: () => K.FORMES.Ruche().map(g => g.scale(2.1, 2.1, 2.1).translate(0, 0.65, 0)),
    cri: () => [M(boyau([[0, 0.1, -0.7], [0, 0.5, 0], [0, 0.55, 0.9], [0, 0.5, 1.2]], [0.45, 0.6, 0.42, 0.15], 14, 4, 0.8), '#7da33a'), M(boyau([[0, 0, -0.5], [0, -0.25, 0.3], [0, -0.45, 1.0]], [0.42, 0.36, 0.18], 12, 3, 0.6), '#7da33a'), M(boule(0.25, 10, 8), '#d2505a', [0, -0.12, 0.55], [0.35, 0, 0], [0.9, 0.4, 1.9]), ...[-1, 1].flatMap(s => [...K.oeil(s, 0.32, 0.92, 0.1, 0.24), ...[0, 1, 2, 3].map(k => pic('#fff8e6', [s * (0.36 - k * 0.05), 0.28, 0.45 + k * 0.2], [0, -1, 0], 0.32, 0.09))])],
    totem: () => [M(tube(0.42, 0.46, 1.9, 10), '#4fb3a2', [0, 0.95, 0]), M(tube(0.5, 0.5, 0.16, 10), '#ffc93c', [0, 0.62, 0]), M(tube(0.5, 0.5, 0.16, 10), '#ffc93c', [0, 1.3, 0]), ...[-1, 1].flatMap(s => [...K.oeil(s, 0.18, 1.6, 0.34, 0.16), M(K.boite(0.75, 0.3, 0.1), '#e2401f', [s * 0.66, 1.62, 0], [0, 0, s * 0.45])]), M(K.boite(0.42, 0.13, 0.12), OS, [0, 0.98, 0.42])],
    geant: () => [M(tour([[0, 0.5, 0.5], [0.25, 0.72, 0.72], [0.6, 0.72, 0.72], [0.95, 0.35, 0.35], [1.3, 0.24, 0.24], [1.36, 0.3, 0.3]], 18), '#a05aff'), M(tube(0.2, 0.23, 0.26, 10), '#a5622f', [0, 1.46, 0]), M(boule(0.15, 8, 6), '#e6ccff', [0.36, 0.62, 0.55]), M(boule(0.1, 8, 6), '#e6ccff', [0.1, 0.38, 0.67]), M(boule(0.12, 8, 6), '#e6ccff', [-0.3, 0.72, 0.6])],
    meteore: () => [M(G(1, K.caillasse(0.72, 6, 1, 0.24)), ['#5a3a34', '#8a5a48'], [0, 0.7, 0]), ...[[-0.5, 1.3, -0.4], [0.1, 1.55, -0.55], [0.45, 1.25, -0.6], [-0.1, 1.25, -0.8]].map((q, k) => pic(k % 2 ? '#ffc93c' : '#ff7a1c', q, [q[0] * 0.4, 1, -0.7], 0.95, 0.25))],
    oeuf: () => [M(boule(0.72, 18, 14), '#fff3d6', [0, 0.82, 0], [0, 0, 0], [0.92, 1.2, 0.92]), ...Array.from({ length: 9 }, (_, k) => { const a = k * 2.4, y = 0.25 + k * 0.14, r = Math.sqrt(Math.max(0, 1 - ((y - 0.82) / 0.86) ** 2)) * 0.62; return M(boule(0.19, 8, 6), ['#f0382b', '#3f7bff', '#ffc91f'][k % 3], [Math.cos(a) * r, y, Math.sin(a) * r], [0, 0, 0], 1); })],
  };
  const objet = n => pose(OBJ[n]().filter(Boolean), { trait: TRAIT });

  /* ---------- Décor ---------- */
  const palmier = g => { const l = [M(boyau([[0, 0, 0], [0.12, 1.2, 0.05], [0.05, 2.5, 0]], [0.26, 0.18, 0.15], 8, 4, 1, 4), '#8a5a34')]; for (let k = 0; k < 9; k++) { const a = k * 0.698 + g, c = Math.cos(a), s = Math.sin(a), L = 1.9 + K.bruitR(k + g) * 0.6; l.push(M(boyau([[0.05, 2.5, 0], [0.05 + c * L * 0.5, 2.95, s * L * 0.5], [0.05 + c * L, 2.1, s * L]], [0.14, 0.42, 0.02], 6, 4, 0.22), ['#5f8f2f', '#7fae3a', '#a4cc4e'][k % 3])); } for (let k = 0; k < 3; k++) l.push(M(boule(0.2, 8, 6), '#6b4226', [Math.cos(k * 2.1) * 0.25, 2.35, Math.sin(k * 2.1) * 0.25])); return pose(l); };
  const sapin = g => pose([M(tube(0.16, 0.22, 0.8, 7), '#6b4226', [0, 0.4, 0]), ...[0, 1, 2].flatMap(k => [M(cone(1.25 - k * 0.32, 1.25, 9), ['#3f7a5a', '#4f8f68', '#5fa076'][k], [0, 1.15 + k * 0.72, 0], [0, g + k, 0]), M(cone(0.85 - k * 0.23, 0.62, 9), '#ffffff', [0, 1.5 + k * 0.72, 0], [0, g + k, 0])])]);
  const champi = g => pose([M(tour([[0, 0.34, 0.34], [0.8, 0.22, 0.22], [1.2, 0.3, 0.3]], 12), '#fff3d6'), M(tour([[1.05, 1.0, 1.0], [1.2, 1.08, 1.08], [1.55, 0.8, 0.8], [1.8, 0.4, 0.4], [1.86, 0.02, 0.02]], 18), g % 2 ? '#e2602f' : '#c4478a'), ...Array.from({ length: 7 }, (_, k) => M(boule(0.17, 8, 6), '#fff3d6', [Math.cos(k * 2.4) * (0.25 + k * 0.09), 1.74 - k * 0.07, Math.sin(k * 2.4) * (0.25 + k * 0.09)], [0, 0, 0], [1, 0.4, 1]))]);
  const fougere = g => pose(Array.from({ length: 11 }, (_, k) => { const a = k * 2.4 + g, L = 0.9 + (k % 3) * 0.25; return M(boyau([[0, 0, 0], [Math.cos(a) * L * 0.55, 0.75, Math.sin(a) * L * 0.55], [Math.cos(a) * L, 0.35, Math.sin(a) * L]], [0.05, 0.2, 0.01], 5, 3, 0.25), K.VERTS[k % 3]); }));
  const souche = () => pose([M(tour([[0, 1.25, 1.25], [0.25, 1.0, 1.0], [1.0, 0.92, 0.92], [1.02, 0.01, 0.01]], 14), '#7c4522', undefined, undefined, 1, 4), M(tube(0.78, 0.78, 0.06, 16), '#d9a86a', [0, 1.03, 0]), M(new T.TorusGeometry(0.48, 0.04, 5, 18), '#a5622f', [0, 1.06, 0], [Math.PI / 2, 0, 0]), M(new T.TorusGeometry(0.22, 0.04, 5, 14), '#a5622f', [0, 1.06, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4].map(k => M(boyau([[Math.cos(k * 1.26) * 0.8, 0.35, Math.sin(k * 1.26) * 0.8], [Math.cos(k * 1.26) * 1.5, 0.02, Math.sin(k * 1.26) * 1.5]], [0.25, 0.08], 7, 3, 1, 4), '#7c4522'))]);
  const glacon = g => pose(Array.from({ length: 6 }, (_, k) => M(plat_(new T.ConeGeometry(k ? 0.42 : 0.7, k ? 1.3 : 2.4, 6)), ['#a8e4ff', '#d8f4ff'][k % 2], [k ? Math.cos(k * 1.26 + g) * 0.65 : 0, k ? 0.6 : 1.15, k ? Math.sin(k * 1.26 + g) * 0.65 : 0], [k ? Math.sin(k * 1.26 + g) * 0.4 : 0, k, k ? -Math.cos(k * 1.26 + g) * 0.4 : 0])));
  const plat_ = g => K.plat(g);
  const volcanet = g => pose([M(G(1, new T.CylinderGeometry(0.55, 1.7, 1.7, 9)), ['#5a4038', '#6b4a42'], [0, 0.85, 0], [0, g, 0]), M(tube(0.45, 0.45, 0.1, 12), '#ff7a1c', [0, 1.71, 0]), ...[0, 1, 2].map(k => M(boyau([[Math.cos(k * 2.1) * 0.45, 1.72, Math.sin(k * 2.1) * 0.45], [Math.cos(k * 2.1) * 0.95, 1.12, Math.sin(k * 2.1) * 0.95], [Math.cos(k * 2.1) * 1.4, 0.55, Math.sin(k * 2.1) * 1.4]], [0.14, 0.16, 0.08], 7, 3), '#ff9a2c'))]);
  const roche = (r, g, c) => pose([0, 1, 2, 3].map(k => M(K.dalle(r * (k ? 0.95 : 1.5), r * (k ? 0.75 : 1.35), r * (k ? 0.9 : 1.4), g * 5 + k, 0.7, 0.2), c, [k ? Math.cos(k * 2.1 + g) * r * 0.85 : 0, 0, k ? Math.sin(k * 2.1 + g) * r * 0.85 : 0], [0, k + g, 0])));
  const DECOR = {
    canyon: [() => K.cactus(1.25), () => K.rocher(1.1, 2), () => pose([...K.mesa(0, 0, 1.7, 2.6, 3)], { trait: TG }), () => pose(K.agave(0, 0, 0, 1.4, 1)), () => K.crane(0.75)],
    marais: [() => palmier(1), () => palmier(4), () => fougere(1), () => champi(1), () => champi(2)],
    volcan: [() => volcanet(1), () => roche(1.1, 2, ['#5a4540', '#7a5f56']), () => roche(0.8, 5, ['#6b4a42', '#8a665a']), () => K.crane(0.7), () => pose(K.buisson(0, 0, 0, 1.6, 2))],
    glacier: [() => sapin(1), () => sapin(3), () => glacon(1), () => roche(1, 3, ['#8fa3b5', '#ffffff']), () => sapin(5)],
  };
  const OBSTACLES = { pilier: r => { const g = K.pilier(2); g.scale.setScalar(r / 1.05); return g; }, cactus: () => K.cactus(1.5), rocher: r => K.rocher(r * 0.95, 3), souche: r => { const g = souche(); g.scale.setScalar(r * 1.05); return g; }, glacon: r => { const g = glacon(2); g.scale.setScalar(r * 1.15); return g; } };
  return { BETES, monture, jette, objet, OBJ, DECOR, OBSTACLES };
})();
