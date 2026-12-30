/* La scène en 3D, dans le style de Kayou : décor qui défile, bonshommes, dinosaures, caisses, particules.
   L'image 3D est sous le dessin 2D (textes, menus). Au plan z = 0, un point (x, h) du jeu tombe exactement au même endroit à l'écran :
   la caméra regarde droit devant, un peu en hauteur, et l'image est décalée vers le bas pour montrer le sol. */
const U = 42, RECUL = 40, HAUTEUR_CAM = 8.5, DUREE_BIOME = 32, FONDU = 3.5;
const BIOMES = [
  { nom: 'La jungle', relief: 'foret', horizon: '#2f6b45', ombre: '#12301f', nuages: 0.9, rayons: 0.2,
    sol: '#96a84a', piste: '#ecd6a4', ciel: '#a9dccf', haut: '#3f93a8', soleil: '#fff1d6', force: 3.6, forceCiel: 1.35, astre: ['#fff3c4', 0.62, 13.5], part: 'pollen',
    pres: ['fougere', 'rocher', 'fougere', 'fleurs', 'crosse', 'agave', 'fougere', 'oeufs'], moyen: ['arbre', 'palmier', 'arbre', 'palmier', 'mesa'], loin: ['mesa', 'arbreLoin'], avant: ['herbe', 'fleurs', 'herbe'], geants: true, vert: ['#4f8f3a', '#6fae3c', '#98c84a'] },
  { nom: 'La vallée des géants', relief: 'canyon', horizon: '#a8502f', ombre: '#4a2114', nuages: 0.75, rayons: 0.1, herbe: 0.6,
    sol: '#dca863', piste: '#f3dcae', ciel: '#ffd49a', haut: '#e58a55', soleil: '#ffe0b0', force: 3.7, forceCiel: 1.25, astre: ['#fff0b8', 0.3, 11], part: 'pollen',
    pres: ['cactus', 'rocher', 'cotes', 'agave', 'crane', 'buisson', 'herbe'], moyen: ['mesa', 'pilier', 'arche', 'mesa', 'cactus'], loin: ['mesa', 'mesa', 'arche'], avant: ['herbe', 'caillou', 'buisson'], geants: true, vert: ['#7d8f3a', '#a5a548', '#c9c063'] },
  { nom: 'Les terres de lave', relief: 'volcans', horizon: '#3c1c28', ombre: '#1c0d12', nuages: 0.4, herbe: 0.25,
    sol: '#7c4f45', piste: '#c39a80', ciel: '#f08a55', haut: '#6d2f42', soleil: '#ffc9a0', force: 3.3, forceCiel: 1.1, volcan: true, part: 'braise',
    pres: ['mort', 'basalte', 'lave', 'cotes', 'rocherNoir', 'crane'], moyen: ['basalte', 'mort', 'rocherNoir', 'basalte'], loin: ['basalte', 'mesaNoire'], avant: ['caillou', 'lave'], vert: ['#7a4a38', '#8f5a3e', '#a86e48'] },
  { nom: 'La grotte aux champignons', relief: 'grotte', horizon: '#173a48', ombre: '#0a1c26', rayons: 0.16, herbe: 0.7,
    sol: '#6d8f93', piste: '#b9cdc0', ciel: '#3d7480', haut: '#1b3b4c', soleil: '#d5f2ff', force: 2.9, forceCiel: 1.25, part: 'spore', grotte: true,
    pres: ['champi', 'crosse', 'cristal', 'champi', 'oeufs', 'champi'], moyen: ['stalagmite', 'champi', 'stalactite', 'champi', 'stalagmite'], loin: ['stalagmite', 'stalactite'], avant: ['cristal', 'caillou', 'petitChampi'], vert: ['#3f8f86', '#56b0a0', '#8ad8bf'] },
  { nom: 'La nuit d’orage', relief: 'foret', horizon: '#14283a', ombre: '#0a1620', nuages: 0.55,
    sol: '#66875f', piste: '#aeb193', ciel: '#4a6b7a', haut: '#1b2c3c', soleil: '#cfe0ff', force: 2.6, forceCiel: 1.2, part: 'pluie', orage: true,
    pres: ['torche', 'fougere', 'totem', 'rocher', 'torche', 'buisson', 'fougere'], moyen: ['palmier', 'arbre', 'totem', 'mort', 'arbre'], loin: ['mesa', 'arbreLoin'], avant: ['herbe', 'caillou'], geants: true, vert: ['#3c7348', '#518b4e', '#74a85c'] }
];
const biomes = t => { const n = BIOMES.length, i = Math.floor(t / DUREE_BIOME), r = t - i * DUREE_BIOME, k = borne((r - DUREE_BIOME + FONDU) / FONDU, 0, 1); return [i % n, (i + 1) % n, k]; };

const Vue = (() => {
  const K = Kayou3D, { T, M, G, pose, boule, boyau, pic, tour, tube, cone, dalle: pave, caillasse, bruitR, lueur, OS: OSK } = K;
  let w, fx, profond, sol, piste, astre, lueurCiel, volcan, geants = [], parts, partA, partB, eclairT = 0, actif = false, calme = false, cadre = -1, visee = 745, camX = 0, haut = false, profondeur = 0, formes = [], secoue = 0, tempsCam = 0, dernierBiome = -1;
  const c1 = new T.Color(), c2 = new T.Color(), couleur = (a, b, k) => c1.set(a).lerp(c2.set(b), k), h = (n, a = 0, b = 1) => a + bruitR(n) * (b - a);

  /* ---------- Les éléments du décor : v est le vert du lieu, g la graine ---------- */
  const feuille = (c, p, a, l, r, chute, monte = 0.35) => M(boyau([[p[0], p[1], p[2]], [p[0] + Math.cos(a) * l * 0.35, p[1] + l * monte, p[2] + Math.sin(a) * l * 0.35], [p[0] + Math.cos(a) * l * 0.75, p[1] + l * (monte - chute * 0.35), p[2] + Math.sin(a) * l * 0.75], [p[0] + Math.cos(a) * l, p[1] + l * (monte - chute), p[2] + Math.sin(a) * l]], [r * 0.4, r, r * 0.75, 0.01], 6, 3, 0.22), c);
  const champignon = (x, z, H, R, c, g) => [M(boyau([[x, 0, z], [x + h(g, -0.15, 0.15), H * 0.5, z], [x + h(g + 1, -0.2, 0.2), H, z]], [R * 0.34, R * 0.2, R * 0.26], 10, 3), '#f1e7d2', undefined, undefined, 1, 0), M(tour([[-0.12, 0.05, 0.05], [-0.1, 0.9, 0.9], [0.06, 1, 1], [0.32, 0.86, 0.86], [0.55, 0.52, 0.52], [0.64, 0.02, 0.02]], 18), c, [x + h(g + 1, -0.2, 0.2), H, z], [h(g + 2, -0.15, 0.15), 0, h(g + 3, -0.15, 0.15)], R), ...Array.from({ length: 6 }, (_, k) => { const a = k * 2.4 + g; return M(boule(0.15, 8, 6), '#fff3d6', [x + h(g + 1, -0.2, 0.2) + Math.cos(a) * R * 0.62, H + R * 0.36, z + Math.sin(a) * R * 0.62], [0, 0, 0], [R, R * 0.4, R]); })];
  const FABRIQUE = {
    fougere: (g, v) => Array.from({ length: 11 }, (_, k) => feuille(v[k % 3], [0, 0, 0], k * 2.4 + g, h(g + k, 1.2, 2.1), 0.2, h(g + k * 3, 0.3, 0.75), 0.62)),
    agave: (g) => K.agave(0, 0, 0, 1.7, g), buisson: g => K.buisson(0, 0, 0, 2, g), herbe: (g, v) => [...K.herbe(0, 0, 0, 12, 0.75, g), ...K.herbe(0.7, 0, 0.2, 8, 0.55, g + 4)],
    fleurs: (g, v) => [...K.herbe(0, 0, 0, 10, 0.6, g), ...[0, 1, 2, 3, 4].flatMap(k => { const a = k * 2.4 + g, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.4, y = h(g + k, 0.6, 1.1), c = ['#ff5a8a', '#ffc93c', '#a05aff'][(g + k) % 3 | 0]; return [M(tube(0.03, 0.04, y, 5), v[0], [x, y / 2, z]), ...Array.from({ length: 5 }, (_, q) => M(boule(0.13, 7, 5), c, [x + Math.cos(q * 1.257) * 0.14, y, z + Math.sin(q * 1.257) * 0.14 + 0.02], [0, 0, 0], [1, 0.6, 1])), M(boule(0.1, 7, 5), '#fff3d6', [x, y + 0.05, z])]; })],
    crosse: (g, v) => [0, 1, 2].map(k => { const H = h(g + k, 1.4, 2.8), x = (k - 1) * 0.6, s = k % 2 ? -1 : 1, pts = [[x, 0, 0], [x - s * 0.1, H * 0.6, 0]]; for (let t = 0; t <= 8; t++) { const a = Math.PI - t * 0.72, r = 0.5 - t * 0.052; pts.push([x + s * (0.42 + Math.cos(a) * r), H + Math.sin(a) * r, 0]); } return M(boyau(pts, pts.map((_, i) => 0.15 - i * 0.008), 8, 2), v[k]); }),
    oeufs: g => [M(tour([[0, 1.1, 0.9], [0.25, 1.2, 1], [0.35, 0.95, 0.78], [0.18, 0.7, 0.55]], 14), '#a5622f', [0, 0, 0], [0, 0, 0], 1, 3), ...[[-0.45, 0.1], [0.4, 0.15], [0, -0.3], [0.02, 0.4]].map(([x, z], k) => M(boule(0.4, 12, 9), ['#f1e7d2', '#d8efd0', '#ffd6e4'][(k + g | 0) % 3], [x, 0.55, z], [h(k + g, -0.3, 0.3), 0, h(k, -0.3, 0.3)], [0.85, 1.2, 0.85]))],
    cotes: () => [...[0, 1, 2, 3, 4].flatMap(k => [-1, 1].map(s => M(boyau([[k * 0.62 - 1.2, 0, s * 0.15], [k * 0.62 - 1.3, 1 - Math.abs(k - 2) * 0.12, s * 0.85], [k * 0.62 - 1.15, 1.9 - Math.abs(k - 2) * 0.22, s * 0.3]], [0.15, 0.12, 0.02], 7, 3), OSK))), ...[0, 1, 2, 3, 4, 5].map(k => M(boule(0.24, 9, 7), '#efe4c6', [k * 0.62 - 1.5, 0.12, 0], [0, 0, 0], [1.2, 0.8, 1]))],
    mort: g => { const l = [], b = (p, a, i, L, r, n) => { const q = [p[0] + Math.cos(a) * L, p[1] + L * i, p[2] + Math.sin(a * 1.7) * L * 0.4]; l.push(M(boyau([p, [(p[0] + q[0]) / 2 + 0.1, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2], q], [r, r * 0.78, n ? r * 0.6 : 0.015], 7, 3, 1, 4), '#6b4636')); if (n) for (const s of [-1, 1]) b(q, a + s * 1.1 + h(g + n + s, -0.3, 0.3), 0.7, L * 0.62, r * 0.58, n - 1); }; b([0, 0, 0], 1.4 + h(g), 2.2, 1.1, 0.34, 3); return l; },
    basalte: g => Array.from({ length: 8 }, (_, k) => { const H = h(g + k * 3, 0.9, 4.2); return M(G(1, K.plat(new T.CylinderGeometry(0.48, 0.52, H, 6))), ['#5a4148', '#8a6660'], [((k % 4) - 1.5) * 0.9 + (k > 3 ? 0.45 : 0), H / 2, k > 3 ? 0.8 : 0]); }),
    lave: g => [M(tour([[0, 1.7, 1], [0.16, 1.6, 0.95], [0.2, 1.25, 0.7], [0.1, 1.1, 0.6]], 16), ['#4a3038', '#6b4448'], [0, 0, 0], [0, g, 0], 1, 1)],
    rocherNoir: g => Array.from({ length: 5 }, (_, k) => M(pave(h(g + k, 0.7, 1.6), h(g + k * 2, 0.6, 2.4), 1.1, g * 3 + k, 0.62, 0.3), ['#5c3d42', '#855a55'], [Math.cos(k * 1.3 + g) * k * 0.32, 0, Math.sin(k * 1.3 + g) * 0.6], [0, k, 0])),
    champi: (g) => [...champignon(0, 0, h(g, 2, 3.6), h(g + 1, 1, 1.6), ['#e2401f', '#a05aff', '#ff8a1f', '#1fb8b0'][g % 4 | 0], g), ...champignon(1.4, 0.3, h(g + 2, 0.8, 1.5), 0.62, '#ff5a8a', g + 3), ...champignon(-1.2, 0.4, h(g + 4, 0.7, 1.3), 0.5, '#ffc93c', g + 5)], petitChampi: g => champignon(0, 0, 0.4, 0.4, '#ff5a8a', g),
    cristal: g => Array.from({ length: 6 }, (_, k) => M(G(5, K.plat(new T.ConeGeometry(0.26, h(g + k, 0.7, 1.9), 5))), ['#59d6cf', '#c8fff2'], [Math.cos(k * 2.4) * 0.35, h(g + k, 0.7, 1.9) / 2, Math.sin(k * 2.4) * 0.3], [Math.sin(k * 2.4) * 0.35, 0, -Math.cos(k * 2.4) * 0.35])),
    stalagmite: g => [0, 1, 2].map(k => { const H = h(g + k, 2.4, 7) * (k === 1 ? 1.2 : 0.7); return M(K.secoue(new T.ConeGeometry(h(g + k + 5, 0.7, 1.2), H, 9, 5), (x, y, z, n) => [x * h(n + g, 0.8, 1.2), y + H / 2, z * h(n + g + 2, 0.8, 1.2)]), ['#5f8a96', '#9cc4c0'], [(k - 1) * 1.7, 0, k === 1 ? -0.4 : 0.5]); }),
    stalactite: g => [0, 1, 2, 3].map(k => { const H = h(g + k, 3, 8); return M(K.secoue(new T.ConeGeometry(h(g + k + 5, 0.9, 1.7), H, 9, 5), (x, y, z, n) => [x * h(n + g, 0.8, 1.2), y, z * h(n + g + 2, 0.8, 1.2)]), ['#4a7480', '#7fa9ab'], [(k - 1.5) * 2.2, 18.5 - H / 2, 0], [Math.PI, 0, 0]); }),
    palmier: (g, v) => { const H = h(g, 4.5, 7.5), b = h(g + 1, -0.9, 0.9), l = [M(boyau([[0, 0, 0], [b * 0.2, H * 0.45, 0], [b, H, 0]], [0.44, 0.27, 0.24], 9, 5, 1, 4), '#8a5a36')]; for (let k = 1; k < 7; k++) l.push(M(new T.TorusGeometry(0.34 - k * 0.012, 0.055, 5, 10), '#6b4427', [b * (k / 7) ** 1.6, H * k / 7, 0], [1.57, 0, 0])); for (let k = 0; k < 12; k++) l.push(feuille(v[k % 3], [b, H, 0], k * 2.4 + g, h(g + k, 2.2, 3.2), 0.32, 0.72, k < 5 ? 0.6 : 0.38)); for (let k = 0; k < 3; k++) l.push(M(boule(0.24, 9, 7), '#6b4427', [b + Math.cos(k * 2.1) * 0.3, H - 0.2, Math.sin(k * 2.1) * 0.3])); return l; },
    arbre: (g, v) => { const H = h(g, 4.2, 7), b = h(g + 1, -0.8, 0.8), l = [M(boyau([[0, 0, 0], [0, H * 0.4, 0], [b, H, 0]], [0.62, 0.34, 0.26], 10, 4, 1, 4), '#7c4f33')]; for (const s of [-1, 1]) l.push(M(boyau([[s * 0.9, 0, 0.3], [s * 0.35, 0.35, 0.1], [0, 1.1, 0]], [0.12, 0.2, 0.22], 7, 3, 1, 4), '#7c4f33'), M(boyau([[b * 0.4, H * 0.55, 0], [b + s * 0.9, H * 0.82, 0.2], [b + s * 1.7, H * 0.95, 0.2]], [0.2, 0.15, 0.1], 7, 3, 1, 4), '#7c4f33')); for (const [x, y, z, r, q] of [[0, 0.35, 0, 2.1, 1], [-1.8, -0.15, 0.3, 1.35, 0], [1.8, 0, 0.2, 1.45, 0], [0.5, 1.05, -0.2, 1.3, 2]]) l.push(M(G(0, caillasse(r, g + q + x, 2, 0.12)), [v[q], K.melange(v[q], '#fff3b0', 0.25)], [b + x, H + y, z], [0, g, 0], [1.12, 0.52, 1])); return l; },
    arbreLoin: (g, v) => [0, 1, 2].flatMap(k => { const H = h(g + k, 6, 11), x = (k - 1) * 5; return [M(tube(0.35, 0.6, H, 7), '#7c4f33', [x, H / 2, 0]), ...[[0, 0, 0, 2.6], [-2.1, -0.7, 0.4, 1.7], [2.2, -0.5, 0.3, 1.8], [0.4, 1.1, -0.2, 1.8]].map(([a, y, z, r], q) => M(G(0, caillasse(r, g + k * 5 + q, 2, 0.13)), [v[(k + q) % 2], v[2]], [x + a, H + y, z], [0, k + q, 0], [1.15, 0.56, 1]))]; }),
    mesa: g => K.mesa(0, 0, h(g, 2, 3.2), h(g + 1, 3.4, 6.5), g), mesaNoire: g => K.mesa(0, 0, h(g, 2, 3.2), h(g + 1, 3.4, 6.5), g, ['#6b444a', '#553439', '#7c5250'], '#8f625c', '#7a5048'),
    arche: g => { const c = ['#b5653a', '#e0a870'], l = []; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, x = -Math.cos(a) * 3.2, y = Math.sin(a) * 4.6; l.push(M(caillasse(k === 5 ? 1.15 : 1.35 - Math.sin(a) * 0.25, g + k, 1, 0.22), c, [x, y, h(g + k, -0.2, 0.2)], [k, g, 0])); } l.push(M(pave(3, 0.9, 2, g, 0.8), c, [-3.2, 0, 0]), M(pave(2.8, 0.8, 2, g + 1, 0.8), c, [3.2, 0, 0])); return l; },
    totem: g => { const l = []; [[1.7, 1.7, 0], [1.45, 1.5, 1.6], [1.2, 1.2, 3]].forEach(([L, H, y], k) => { l.push(M(pave(L, H, L * 0.85, g + k, 0.88, 0.1), ['#8f8a7c', '#bdb6a0'], [0, y, 0])); for (const s of [-1, 1]) l.push(M(boule(0.17 * L, 9, 7), k === 1 ? '#ffc93c' : '#2a1710', [s * L * 0.23, y + H * 0.62, L * 0.38], [0, 0, 0], [1, 1, 0.5], 0)); l.push(M(new T.BoxGeometry(L * 0.5, 0.13, 0.2), '#2a1710', [0, y + H * 0.28, L * 0.38], [0, 0, 0], 1, 0), M(pave(0.26 * L, 0.36, 0.3, g, 0.7, 0.04), ['#8f8a7c', '#bdb6a0'], [0, y + H * 0.34, L * 0.42])); }); return l; },
    torche: () => [M(boyau([[0, 0, 0], [0.05, 1.3, 0], [0, 2.6, 0]], [0.13, 0.1, 0.13], 8, 3, 1, 4), '#7c4522'), M(tube(0.3, 0.16, 0.4, 9), '#4a2f22', [0, 2.65, 0]), ...[0, 0.12].map(k => M(new T.TorusGeometry(0.18, 0.04, 5, 10), '#d9812f', [0, 2.3 - k, 0], [1.57, 0, 0]))],
    caillou: g => [0, 1, 2].map(k => M(caillasse(h(g + k, 0.18, 0.42), g + k, 1), ['#a8815f', '#c9a27a'], [(k - 1) * 0.6, 0.12, h(k + g, -0.3, 0.3)]))
  };
  const PRETS = { rocher: g => K.rocher(h(g, 0.8, 1.5), g), pilier: g => K.pilier(g), cactus: g => K.cactus(h(g, 1.6, 2.6)), crane: g => K.crane(1.1) };
  const modeles = new Map(), VARIANTES = 3;
  function modele(nom, b, n) { // une forme par élément, par lieu si sa couleur en dépend, en trois variantes
    const teinte = ['fougere', 'fleurs', 'crosse', 'palmier', 'arbre', 'arbreLoin'].includes(nom), cle = nom + (teinte ? b : '') + '_' + n; let m = modeles.get(cle); if (m) return m; const g = n * 7 + nom.length + 1;
    m = PRETS[nom] ? PRETS[nom](g) : K.avecFinesse(0.7, () => pose(FABRIQUE[nom](g, BIOMES[b].vert), { trait: K.TRAIT_GROS }));
    if (nom === 'lave') { const q = new T.Mesh(new T.CircleGeometry(1.2, 20), lueur('#ff7a1c')); q.rotation.x = -Math.PI / 2; q.scale.set(1, 0.6, 1); q.position.y = 0.15; q.rotation.z = g; m.add(q); const r = new T.Mesh(new T.CircleGeometry(0.75, 18), lueur('#ffd24a')); r.position.z = 0.01; q.add(r); }
    if (nom === 'torche') for (const [c, r, H] of [['#ff7a1c', 0.3, 1.05], ['#ffd24a', 0.18, 0.66]]) { const f = new T.Mesh(cone(r, H, 8), lueur(c)); f.position.set(0, 2.8 + H * 0.42, r === 0.18 ? 0.16 : 0); f.name = 'flamme'; m.add(f); }
    modeles.set(cle, m); return m;
  }
  /* Rangées du décor : largeur d'un morceau, nombre d'éléments, profondeur mini et maxi, taille */
  const RANGEES = [{ nom: 'pres', l: 9, n: 3, z: [-7.5, -3.4], e: [0.8, 1.15], ombre: true }, { nom: 'moyen', l: 17, n: 3, z: [-27, -12], e: [0.95, 1.4], ombre: true }, { nom: 'loin', l: 34, n: 2, z: [-53, -44], e: [1.5, 2.5] }, { nom: 'avant', l: 12, n: 2, z: [3.6, 6.2], e: [0.6, 0.85], ombre: true }];
  /* Vu du haut : la piste occupe le milieu, le décor borde les deux côtés, rien de grand ne passe devant les joueurs */
  const RANGEES_HAUT = [{ nom: 'pres', l: 9, n: 3, z: [-10.6, -8.6], e: [0.75, 1], ombre: true }, { nom: 'moyen', l: 13, n: 2, z: [-17, -13], e: [0.7, 0.95], ombre: true }, { nom: 'pres', l: 8, n: 3, z: [9.2, 10.6], e: [0.6, 0.85], ombre: true }, { nom: 'sol', l: 7, n: 3, z: [-6.6, 6.6], e: [0.35, 0.55] }];
  const elements = (b, nom) => nom === 'sol' ? ['caillou'] : BIOMES[b][nom].filter(n => !haut || (n !== 'stalactite' && n !== 'arche'));
  const morceaux = new Map(); let graine = 0;
  const rangees = () => haut ? RANGEES_HAUT : RANGEES;
  function morceau(r, i, b) { const R = rangees()[r], g = new T.Group(), L = elements(b, R.nom); for (let k = 0; k < R.n; k++) { const s = i * 31.7 + k * 7.3 + r * 101 + graine, nom = L[Math.floor(h(s) * L.length)], m = modele(nom, b, Math.floor(h(s + 1) * VARIANTES)).clone(), e = h(s + 2, ...R.e); m.position.set((i + (k + h(s + 3, 0.15, 0.85)) / R.n) * R.l, 0, h(s + 4, ...R.z)); m.rotation.y = nom === 'totem' || nom === 'arche' || nom === 'cotes' ? h(s + 5, -0.4, 0.4) : h(s + 5, 0, 6.28); m.scale.setScalar(e); m.traverse(o => { if (o.isMesh && !R.ombre) o.castShadow = false; }); g.add(m); } g.userData = { r, i }; return g; }
  function defiler(b) {
    const l = rangees(); for (let r = 0; r < l.length; r++) { const R = l[r], demi = (haut ? 26 : 21 * (RECUL - R.z[0]) / RECUL) + R.l * 0.6, a = Math.floor((camX - demi) / R.l), z = Math.floor((camX + demi) / R.l);
      for (let i = a; i <= z; i++) { const cle = r + '_' + i; if (!morceaux.has(cle)) { const m = morceau(r, i, b); w.scene.add(m); morceaux.set(cle, m); if (r === 0 && w.qualite === 2) m.visible = true; } }
      for (const [cle, m] of morceaux) if (m.userData.r === r && (m.userData.i < a || m.userData.i > z)) { w.scene.remove(m); morceaux.delete(cle); } }
  }
  function vider() { for (const m of morceaux.values()) w.scene.remove(m); morceaux.clear(); graine = Math.floor(Math.random() * 1000); }

  function brachio() { const c = '#7f9a6a', cc = '#5f7a55'; K.GENRES.set(c, 2); const l = [M(boyau([[-7, 5.4, 0], [-4, 6.4, 0], [0, 7.2, 0], [3, 7.6, 0], [5, 9.5, 0], [6.2, 13.5, 0], [6.9, 16.8, 0]], [0.1, 1, 2.5, 2.1, 1.1, 0.75, 0.55], 14, 4), c), M(boyau([[6.4, 17.1, 0], [7.6, 17.4, 0], [9, 16.9, 0]], [0.6, 0.85, 0.42], 12, 3), c), ...K.oeil(1, 0, 0, 0, 0.01)]; for (const s of [-1, 1]) l.push(M(boule(0.34, 9, 7), '#fffdf2', [7.4, 18, s * 0.62]), M(boule(0.16, 7, 5), '#160c08', [7.6, 18.05, s * 0.9])); for (const [x, z] of [[-1.6, 1.1], [2.6, 1.1], [-0.9, -1.1], [3.2, -1.1]]) l.push(M(tube(0.72, 0.85, 6.4, 9), z > 0 ? c : cc, [x, 3.2, z])); return pose(l, { trait: K.TRAIT_GROS, ombre: false }); }
  /* Le sol n'est pas uni : grandes taches et bord de piste plus sombre pour l'herbe, ornières et bords tassés pour la piste */
  function terre(quoi) {
    const m = K.matiere({ color: BIOMES[0][quoi] }, 7), avant = m.onBeforeCompile;
    const code = quoi === 'sol' ? 'float t=fb(vec3(vPo.x*.11,2.,vPo.z*.2)),u=fb(vec3(vPo.x*.8,5.,vPo.z*1.3)),d=abs(vPo.z-.2)-2.4;diffuseColor.rgb*=mix(.7,1.14,smoothstep(.32,.68,t))*(.86+.26*u)*mix(.74,1.,smoothstep(0.,1.5,d+u*.8));'
      : 'float u=fb(vec3(vPo.x*.7,9.,vPo.z*2.2)),o=abs(abs(vPo.z-.2)-1.05),d=2.5-abs(vPo.z-.2);diffuseColor.rgb*=mix(.8,1.,smoothstep(.05,.5,o+u*.35))*mix(.72,1.,smoothstep(0.,.8,d+u*.4))*(.9+.18*u);';
    m.onBeforeCompile = (s, r) => { avant(s, r); s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\n{${code}}`); }; m.customProgramCacheKey = () => 'dino-squive-' + quoi; return m;
  }
  function construire(canvas) {
    w = K.monde({ canvas, qualite: 'auto', ombres: 27, fond: BIOMES[0].ciel }); fx = K.effets(w.scene); w.cam.near = 5; w.cam.far = 260;
    sol = new T.Mesh(new T.PlaneGeometry(340, 240), terre('sol')); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; w.scene.add(sol);
    piste = new T.Mesh(bandeDePiste(), terre('piste')); piste.receiveShadow = true; w.scene.add(piste); formes = [piste.geometry, bandeDePiste(-8.5, 8.4)];
    const ciel = K.toile(4, 128, (g, l, H) => { const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, l, H); });
    lueurCiel = new T.Mesh(new T.PlaneGeometry(300, 75), new T.MeshBasicMaterial({ map: ciel, transparent: true, depthWrite: false, fog: false })); lueurCiel.position.z = -200; w.scene.add(lueurCiel);
    astre = new T.Group(); for (const [r, o] of [[1, 1], [1.35, 0.35], [1.9, 0.18]]) { const m = new T.Mesh(new T.CircleGeometry(7.5 * r, 40), new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: o, depthWrite: false, fog: false, toneMapped: false })); m.position.z = -r * 0.1; astre.add(m); } w.scene.add(astre);
    volcan = new T.Group(); volcan.add(pose([M(K.secoue(new T.CylinderGeometry(9, 42, 44, 22, 8), (x, y, z, n) => { const k = h(n, 0.92, 1.1); return [x * k, y + 20 + (y > 21 ? h(n, -2, 2) : 0), z * k]; }), ['#6b3b42', '#8a4d48'])], { trait: K.TRAIT_GROS, ombre: false })); for (const [a, L, e] of [[-0.35, 34, 2.2], [0.2, 40, 3], [0.62, 26, 1.8]]) { const q = [0, 0.3, 0.65, 1].map((u, k) => { const y = 41 - L * u, r = 9 + 33 * (1 - (y + 2) / 44) + 0.8; return [Math.sin(a + Math.sin(k * 2) * 0.07) * r, y, Math.cos(a) * r]; }), m = new T.Mesh(boyau(q, [e * 0.7, e * 0.8, e * 0.6, 0.1], 8, 6), new T.MeshBasicMaterial({ color: '#ff8a2c', toneMapped: false, fog: false })); volcan.add(m); } volcan.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); w.scene.add(volcan);
    for (let i = 0; i < 2; i++) { const g = brachio(); g.scale.setScalar(i ? 1.25 : 0.95); w.scene.add(g); geants.push(g); }
    profond = creerProfondeur(w, BIOMES); parts = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.85 }), 90); parts.frustumCulled = false; w.scene.add(parts); actif = true;
  }
  /* La piste de course : une bande de terre claire aux bords irréguliers, qui boucle tous les 40 pas */
  function bandeDePiste(g0 = -2.3, g1 = 2.7) { const n = 480, pos = [], idx = [], q = (x, s) => Math.sin(x * 0.157 * 3 + s) * 0.28 + Math.sin(x * 0.157 * 7 + s * 2) * 0.16; for (let i = 0; i <= n; i++) { const x = i * 0.25 - 60; pos.push(x, 0.012, g0 + q(x, 1), x, 0.012, g1 + q(x, 4)); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

  /* ---------- Les personnages ---------- */
  const persos = new Map(); let image = 0;
  function perso(j, c) { const cle = `${j.look}|${c}|${j.signe ?? j.no}`; let p = persos.get(cle); if (!p) { p = K.bonhomme(j.look, { couleur: c, symbole: j.signe ?? j.no, finesse: 0.6 }); p.anneau = K.anneau(c, 1.05); p.ghost = new T.Mesh(boule(1.5, 16, 12), lueur('#d8f4ff', 0.28)); p.ghost.visible = false; p.bulle = new T.Group(); p.bulle.add(new T.Mesh(boule(1.55, 20, 14), lueur('#1fd6d0', 0.2))); for (let k = 0; k < 4; k++) { const m = pose([M(pave(0.3, 0.44, 0.24, k, 0.85, 0.03), ['#2fa79a', '#8fe0d2']), M(boule(0.045, 6, 5), '#2a1710', [-0.06, 0.28, 0.12]), M(boule(0.045, 6, 5), '#2a1710', [0.06, 0.28, 0.12])], { trait: K.TRAIT_FIN }); m.name = 'garde'; p.bulle.add(m); } w.scene.add(p.racine, p.anneau, p.ghost, p.bulle); persos.set(cle, p); } p.vu = image; return p; }
  function ranger() { for (const [cle, p] of persos) { const v = p.vu === image; p.racine.visible = v; if (!v) { p.anneau.visible = p.ghost.visible = p.bulle.visible = false; p.fait = null; if (persos.size > 24 && image - p.vu > 600) { w.scene.remove(p.anneau, p.ghost, p.bulle); p.jette(); persos.delete(cle); } } } }
  const X = x => camX + (x - 800) / U;
  let pasRendu = 1 / 60; // durée de l'image : la rotation va à la même vitesse sur tous les écrans
  const poserPerso = (p, x, y, z, ry, e, ex = 1, ey = 1) => { const r = p.racine; r.position.set(x, y, z); p.cap = p.cap === undefined || p.fait === null ? ry : p.cap + (ry - p.cap) * (1 - Math.exp(-26 * pasRendu)); r.rotation.set(0, p.cap, 0); p.taille(e); r.scale.x *= ex; r.scale.z *= ex; r.scale.y *= ey; p.fait = 1; };
  const PROFIL = Math.PI / 2 - 0.42;
  function joueur(j, f, i, dt, o) {
    const p = perso(f, EQUIPES[f.equipe].c), z = haut ? j.z / U : ((i % 4) - 1.5) * 0.32, cap = haut ? Math.atan2(j.vivant ? 430 + j.vx * 0.5 : j.dx, j.vivant ? j.vz : j.dz) : 0; p.ghost.visible = p.bulle.visible = p.anneau.visible = false; p.teinte('#000000', 0);
    if (!j.vivant) {
      if (j.mort < 1.6) { p.joue('tombe', dt, { q: 1 }); poserPerso(p, X(j.x - j.mort * 60), (j.h + j.mort * 420) / U, z + (haut ? 0 : 1), PROFIL, 0.92); p.racine.rotation.z = j.mort * 7; return; }
      const y = haut ? 3 + Math.sin(o.T * 2.4 + i) * 0.3 : (SOL_Y - 330 - Math.sin(o.T * 2.4 + i) * 14) / U, zE = haut ? z : -1.2; p.joue('nage', dt); poserPerso(p, X(j.x), y, zE, haut ? cap : j.dir < 0 ? -PROFIL : PROFIL, 0.62); p.teinte('#9fdcff', 0.62); p.ghost.visible = true; p.ghost.position.set(X(j.x), y + 0.75, zE); p.ghost.scale.setScalar(0.75 + Math.sin(o.T * 3 + i) * 0.04); return;
    }
    const au = haut ? (j.gesteT > 0 ? Math.atan2(j.dx, j.dz) : cap) : j.dir < 0 && (j.gesteT > 0) ? -PROFIL : PROFIL, tp = o.T - (o.poses[j.no] || -9), et = j.sol && tp < 0.16 ? -0.2 * Math.sin(tp / 0.16 * Math.PI) : 0, y = j.h / U, s = j.sens || -1; let ex = 1 - et * 0.6, ey = 1 + et;
    if (j.chute) p.joue('tombe', dt, { q: 0.9 }); else if (j.terre > 0) p.joue('tombe', dt, { q: 1 }); else if (j.sonne > 0) p.joue('assomme', dt); else if (j.gesteT > 0) p.joue(j.geste === 'pousse' ? 'pousse' : 'lance', dt, { v: 5, q: 1 - j.gesteT / 0.25, fondu: 0.04 }); else if (j.baisse) p.joue('accroupi', dt, { v: 5.5, fondu: 0.05 }); else if (j.sol) p.joue('court', dt, { v: 6 + o.vitesse }); else p.joue('saut', dt, { q: borne(0.5 - j.vh / 2200, 0, 1), fondu: 0.06 });
    if (j.sol && !j.chute && !j.baisse && dt) { const n = Math.floor(p.pas / Math.PI); if (n !== p.foulee) { p.foulee = n; if (p.pose === 'court' && w.qualite < 2) fx.poussiere(X(j.x) - 0.45, z + 0.15); } }
    if (j.geste === 'pousse' && j.gesteT > 0) { const q = Math.sin((1 - j.gesteT / 0.25) * Math.PI); p.corps.position.z += q * 0.75; ex *= 1 + q * 0.1; }
    if (j.ecrase > 0) { ey *= 0.5; ex *= 1.35; } if (j.enclume > 0) ey *= 0.9;
    poserPerso(p, X(j.x), y, z, j.chute || j.terre > 0 ? (haut ? Math.atan2(-(j.fx ?? -1), -(j.fz || 0)) : s < 0 ? PROFIL : -PROFIL) : au, 0.92, ex, ey);
    p.anneau.visible = true; p.anneau.position.set(X(j.x), 0.035, z); p.anneau.scale.setScalar(borne(1 - y / 14, 0.5, 1));
    if (j.inv > 0.35 && (calme || Math.floor(o.T * 9) % 2)) p.teinte('#ffffff', 0.55); else if (j.lent > 0 || j.enclume > 0) p.teinte('#6b574b', 0.35); else if (j.vertige > 0) p.teinte('#a05aff', 0.3);
    if (j.bulle) { p.bulle.visible = true; p.bulle.position.set(X(j.x), y + 1.25, z); let k = 0; for (const m of p.bulle.children) if (m.name === 'garde') { const a = o.T * 2.4 + k++ * Math.PI / 2; m.position.set(Math.cos(a) * 1.5, -0.2 + Math.sin(a * 2) * 0.15, Math.sin(a) * 1.1); m.rotation.y = 0.3 - Math.cos(a) * 0.5; } }
  }

  /* ---------- Les dinosaures ---------- */
  const TAILLES = { compso: 1, ankylo: 1, pachy: 1.05, fouisseur: 1, micro: 0.95, ptero: 0.62, raptor: 0.5, tricera: 0.86, rex: 2.05 }, libres = {}, enCours = new Map();
  const creerBete = t => { const b = Dinos3D.TYPES.includes(t) ? Dinos3D.bete(t, { finesse: 0.7 }) : K.bete(t === 'tricera' ? 'trice' : t, { finesse: t === 'rex' ? 1 : 0.75 }); b.scale.setScalar(TAILLES[t]); b.userData.t = t; w.scene.add(b); if (t === 'fouisseur') { b.motte = pose(Array.from({ length: 9 }, (_, k) => M(caillasse(0.3 + h(k, 0, 0.18), k, 1), ['#8a5a38', '#b98556'], [Math.cos(k * 0.7) * 0.85, 0.08, Math.sin(k * 0.7) * 0.6]))); w.scene.add(b.motte); } return b; };
  const prendre = t => { const b = (libres[t] = libres[t] || []).pop() || creerBete(t); b.visible = true; return b; };
  function dinos(c, dt, T0) {
    const vus = new Set(c.animaux);
    for (const [a, b] of enCours) if (!vus.has(a)) { b.visible = false; if (b.motte) b.motte.visible = false; libres[b.userData.t].push(b); enCours.delete(a); }
    for (const a of c.animaux) {
      if (a.attente > 0) continue; let b = enCours.get(a); if (!b) enCours.set(a, b = prendre(a.type));
      const e = TAILLES[a.type], x = X(a.x); a.ecrase = Math.max(0, (a.ecrase || 0) - dt); b.scale.set(e * (a.ecrase ? 1.15 : 1), e * (a.ecrase ? 0.72 : 1), e * (a.ecrase ? 1.15 : 1)); const z = a.z / U; if (haut) { const pz = a.zVu ?? z; a.zVu = z; const r = dt ? borne((z - pz) / dt / 12, -0.9, 0.9) : a.rVu || 0; a.rVu = (a.rVu || 0) + (r - (a.rVu || 0)) * 0.15; } b.rotation.set(0, haut ? -Math.PI / 2 - (a.rVu || 0) : -PROFIL - 0.12, 0); b.position.set(x, a.h / U, z);
      if (a.type === 'fouisseur') { const s = a.sortie || 0, tr = a.x - a.sortieX < 420 && s < 1; b.position.y = -(1 - s) * 2.6; b.visible = s > 0.02; b.motte.visible = true; b.motte.position.set(x + (tr && dt ? Math.sin(T0 * 60) * 0.06 : 0), 0, z); if (tr && dt && Math.random() < 0.3) fx.eclate(x, 0.2, z + 0.3, ['#8a5a38', '#b98556'], 2, 2.4, 0.13, 0.4); b.anime(dt, { gueule: 0.4 + Math.sin(T0 * 9) * 0.4 }); }
      else if (a.type === 'pachy') { b.anime(dt, { v: 1.3, saut: borne(a.h / 60, 0, 1) }); b.rotation.z = 0; }
      else if (a.type === 'ptero') { b.position.y += 0.15; b.anime(dt, { v: 1.2 }); }
      else if (a.type === 'raptor') { b.anime(dt, { v: 2.6, gueule: 0.8 }); if (dt && Math.random() < 0.5) fx.poussiere(x + 1, z + 0.2); }
      else b.anime(dt, { v: a.type === 'tricera' ? 0.9 : 1.5, gueule: a.type === 'compso' ? 0.35 : 0 });
    }
  }
  /* Chaque pas du T-Rex soulève la terre et secoue un peu l'image, d'autant plus qu'il est près */
  let rexPied = 0, tremble = 0;
  function pasDuRex(c, dt, T0) {
    const n = Math.floor(T0 * 6 / Math.PI), pres = c.rex * (0.45 + (c.faim || 0) * 0.55); if (n === rexPied || !dt) return; rexPied = n; if (pres < 0.3) return;
    const x = rex.position.x + (n % 2 ? 0.9 : -0.6), z = rex.position.z + (n % 2 ? 1.1 : -0.8); fx.eclate(x, 0.2, z, ['#D9CDB4', '#A79A86', '#EFE6D0'], 7, 4.5, 0.22, 0.55, 0.5); for (let k = 0; k < 3; k++) fx.poussiere(x + k * 0.7 - 0.7, z + 0.3); if (!calme) tremble = Math.max(tremble, 0.13 * pres);
  }
  let rex; function leRex(c, dt, T0) {
    if (c.rex < 0) { if (rex) rex.visible = false; return; } if (!rex) rex = creerBete('rex'); rex.visible = true; const mord = c.morsure > 0, faim = c.faim || 0;
    rex.position.set(X((haut ? -70 : -140) - (1 - c.rex) * 420 + faim * 46 + (mord ? 62 : 0)), Math.abs(Math.sin(T0 * 6)) * 0.12, haut ? c.rexZ / U : -1.6); rex.rotation.set(mord ? 0.16 : 0, haut ? Math.PI / 2 : PROFIL + 0.16, 0); pasDuRex(c, dt, T0); rex.anime(dt, { v: 1.1, gueule: mord ? 0 : faim > 0.45 ? 1 : 0.25 + Math.sin(T0 * 3) * 0.2 });
  }

  /* ---------- Caisses et os ---------- */
  const caisses = new Map(), texIcone = {}, osVus = [];
  function creerCaisse(t) { const bon = CAISSES[t].aide; texIcone[t] = texIcone[t] || K.toile(128, 128, (g) => { g.translate(64, 64); g.scale(2.6, 2.6); icone(g, t, 0, 0, 1); }); const c = bon ? ['#5f8f2f', '#7fae3a'] : ['#b03a22', '#e2602f'], g = new T.Group(), m = pose([M(tour([[0, 0.55, 0.42], [0.12, 0.82, 0.6], [0.9, 0.9, 0.66], [1.55, 0.78, 0.58], [1.72, 0.48, 0.36], [1.74, 0.02, 0.02]], 14, 0.75), c, [0, -0.86, 0], [0, 0, 0], 1, 1), M(new T.CylinderGeometry(0.62, 0.62, 0.12, 20), '#fff3d6', [0, 0, 0.62], [Math.PI / 2, 0, 0], 1, 6), ...[-0.62, 0.62].map(y => M(new T.TorusGeometry(0.82, 0.07, 6, 18), '#d9812f', [0, y, 0], [Math.PI / 2, 0, 0], [1, 0.74, 1], 4))], { trait: K.TRAIT }), i = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshBasicMaterial({ map: texIcone[t], transparent: true, toneMapped: false })); i.position.z = 0.72; g.add(m, i); return g; }
  function objets(c, T0) {
    const vus = new Set(c.caisses); for (const [q, m] of caisses) if (!vus.has(q)) { w.scene.remove(m); caisses.delete(q); }
    for (const q of c.caisses) { let m = caisses.get(q); if (!m) { m = creerCaisse(q.type); caisses.set(q, m); w.scene.add(m); } m.position.set(X(q.x), (q.h + 8 - Math.sin(q.t * 4) * 7) / U, q.z / U + (haut ? 0 : 0.2)); m.rotation.set(haut ? -1.05 : 0, haut ? 0 : Math.sin(q.t * 2) * 0.3, Math.sin(q.t * 2.6) * 0.08); m.scale.setScalar(0.92); }
    while (osVus.length < c.os.length) { const m = pose([M(boyau([[-0.4, 0, 0], [0, 0, 0], [0.4, 0, 0]], [0.12, 0.09, 0.12], 8, 3), OSK), ...[-1, 1].flatMap(s => [-1, 1].map(t => M(boule(0.14, 9, 7), OSK, [s * 0.46, t * 0.11, 0])))]); w.scene.add(m); osVus.push(m); } osVus.forEach((m, i) => { const o = c.os[i]; m.visible = !!o; if (o) { m.position.set(X(o.x), o.h / U, o.z / U + (haut ? 0 : 0.3)); m.rotation.z = -o.t * 9; } });
  }

  /* ---------- Lieu, lumière et particules ---------- */
  function ambiance(t, T0, dt, eruption) {
    const [a, b, k] = biomes(t), A = BIOMES[a], B = BIOMES[b], m = (x, y) => x + (y - x) * k; if (a !== dernierBiome) dernierBiome = a;
    let eclair = 0; if ((A.orage && k < 0.5) && !calme && !sansEclairs) { const u = (T0 % 7) / 7 * 7; eclair = u < 0.09 || (u > 0.17 && u < 0.24) ? 1 : 0; }
    w.scene.background.copy(couleur(A.ciel, B.ciel, k)); if (!w.scene.fog) w.scene.fog = new T.Fog('#fff', 46, 165); w.scene.fog.color.copy(c1); if (eruption) w.scene.background.lerp(c2.set('#ff9a5a'), 0.25);
    lueurCiel.material.color.copy(couleur(A.haut, B.haut, k)); lueurCiel.position.set(camX, HAUTEUR_CAM + 37 + 6, -200); sol.material.color.copy(couleur(A.sol, B.sol, k)); piste.material.color.copy(couleur(A.piste, B.piste, k));
    profond.place({ camX, a, b, k, T0, haut, rapide: w.qualite === 2 }); w.soleil.color.copy(couleur(A.soleil, B.soleil, k)); w.soleil.intensity = m(A.force, B.force) + eclair * 5; w.ciel.intensity = m(A.forceCiel, B.forceCiel) + eclair * 1.5;
    sol.position.set(Math.round(camX), 0, -90); piste.position.x = Math.round(camX / 40) * 40; const S = k < 0.5 ? A : B, q = Math.abs(1 - 2 * k);
    astre.visible = !!S.astre; if (S.astre) { astre.position.set(camX + (S.astre[1] - 0.5) * 210, HAUTEUR_CAM + S.astre[2] * 2 - (1 - q) * 45, -198); astre.children.forEach(o => o.material.color.set(S.astre[0])); }
    const v = (A.volcan ? 1 - k : 0) + (B.volcan ? k : 0); volcan.visible = v > 0 && !haut; volcan.position.set(camX + 46, -(1 - v) * 48, -165); if (volcan.visible && dt && Math.random() < (eruption ? 0.9 : 0.25)) fx.eclate(camX + 9, 15.5, -22, ['#ff7a1c', '#ffd24a', '#5a4148'], eruption ? 4 : 1, 5, 0.3, 1.1, 1.4);
    piste.geometry = formes[+haut]; geants.forEach((g, i) => { g.visible = !!S.geants && !haut; const L = 260, x = ((i * 135 + 60 - camX * 0.72 - T0 * (i ? 0.5 : 0.8)) % L + L) % L - L / 2; g.position.set(camX + x, -1 - (1 - q) * 22 + Math.sin(T0 * 0.9 + i) * 0.12, i ? -62 : -40); g.rotation.set(0, Math.PI, Math.sin(T0 * 0.7 + i) * 0.012); });
    const n = eruption && !S.orage ? 'braise' : S.part, C = { pollen: ['#fff6c8', '#ffe27a'], braise: ['#ff9a4a', '#ffe08a'], spore: ['#ff9ad0', '#9fffe8'], pluie: ['#cfe6f4', '#ffffff'] }[n], o = partA || (partA = new T.Object3D()), N = w.qualite === 2 ? 30 : 90; parts.count = N; parts.material.opacity = n === 'pluie' ? 0.45 : 0.85;
    for (let i = 0; i < N; i++) { const p = h(i + 3), r = h(i + 17), z = haut ? -13 + h(i + 31) * 25 : -9 + h(i + 31) * 14, f = haut ? 1.05 : (RECUL - z) / RECUL, l = 44 * f; let x = ((r * l * 3 - camX * 0.9 + Math.sin(T0 * 0.8 + i) * 0.6) % l + l) % l - l / 2, y; o.rotation.set(0, 0, 0);
      if (n === 'pluie') { y = 19 - (h(i) * 20 + T0 * (26 + p * 10)) % 20; x -= y * 0.12; o.rotation.z = -0.14; o.scale.set(0.022, 0.62, 0.022); } else if (n === 'pollen') { y = 0.6 + p * (haut ? 5 : 12) + Math.sin(T0 * 0.7 + i * 2) * 0.6; o.scale.setScalar(0.04 + r * 0.05); } else { y = (h(i) * 18 + T0 * (n === 'braise' ? 1.1 + p * 2.2 : 0.35 + p * 0.5)) % 18; o.scale.setScalar((n === 'braise' ? 0.05 : 0.07) + r * 0.07); }
      o.position.set(camX + x, y, z); o.updateMatrix(); parts.setMatrixAt(i, o.matrix); parts.setColorAt(i, c1.set(C[i % 3 ? 0 : 1])); }
    parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
    for (const g of morceaux.values()) if (g.userData.r === 0) g.traverse(q => { if (q.name === 'flamme') { q.scale.set(1 + Math.sin(T0 * 13 + g.userData.i) * 0.12, 1 + Math.sin(T0 * 9 + g.userData.i * 2) * 0.2, 1); } });
    return a;
  }
  function viser(solY, dt) { visee = dt ? visee + (solY - visee) * Math.min(1, dt * 9) : solY; const y = 450 - (visee - HAUTEUR_CAM * U); w.cam.fov = 2 * Math.atan(450 / U / RECUL) * 180 / Math.PI; w.cam.aspect = 16 / 9; w.cam.setViewOffset(1600, 900, 0, y, 1600, 900); }

  /* Vue du haut : la caméra survole la piste, à peine penchée pour qu'on reconnaisse les têtes */
  const PENTE = 0.5, LOIN = 62, CENTRE = -0.25;
  function survoler(o, s) {
    w.cam.clearViewOffset(); w.cam.fov = 2 * Math.atan(450 / U / LOIN) * 180 / Math.PI; w.cam.aspect = 16 / 9; w.cam.updateProjectionMatrix();
    w.cam.position.set(camX + Math.sin(o.T * 90) * s * 0.35, Math.cos(PENTE) * LOIN, CENTRE + Math.sin(PENTE) * LOIN + Math.cos(o.T * 77) * s * 0.3); w.cam.rotation.set(PENTE - Math.PI / 2, 0, 0);
  }
  /* Où tombe à l'écran (1600 x 900) un point du jeu ; en vue de côté, c'est direct */
  function ecran(x, h, z = 0) {
    if (!haut) return { x, y: SOL_Y - h };
    const X0 = (x - 800) / U, Y0 = h / U - Math.cos(PENTE) * LOIN, Z0 = z / U - CENTRE - Math.sin(PENTE) * LOIN, c = Math.cos(PENTE), q = Math.sin(PENTE), d = -(Y0 * c + Z0 * q), v = Y0 * q - Z0 * c;
    return { x: 800 + X0 / d * LOIN * U, y: 450 - v / d * LOIN * U };
  }

  /* La vue d'un joueur pour son téléphone : par ses yeux, vers les dinos qui arrivent, ou de côté (voir KayouJeu.vue, plateforme/src/js/hote.js). */
  const oeil = new T.PerspectiveCamera(60, 2, 0.15, 200);
  function vueDe(v, j, equipe) {
    const p = actif && j && persos.get(`${j.look}|${EQUIPES[equipe].c}|${j.signe ?? j.no}`); if (!p || p.vu !== image) return null; const r = p.racine, q = r.position, brume = w.scene.fog && [w.scene.fog.near, w.scene.fog.far], bulle = p.bulle.visible, ghost = p.ghost.visible;
    if (v.vue === 'fps') { r.visible = p.bulle.visible = p.ghost.visible = p.anneau.visible = false; if (brume) { w.scene.fog.near = 40; w.scene.fog.far = 150; } }
    KayouJeu.suivre(oeil, v, [q.x + (v.vue === 'fps' ? 0.3 : 0), q.y + (v.vue === 'fps' ? (p.pose === 'accroupi' ? 1.1 : 2.1) : 0), q.z], [1, 0, 0]);
    return { rendu: w.rendu, scene: w.scene, camera: oeil, apres() { r.visible = p.anneau.visible = true; p.bulle.visible = bulle; p.ghost.visible = ghost; if (brume) [w.scene.fog.near, w.scene.fog.far] = brume; } };
  }

  /* ---------- Une image ----------
     o : { px, T, dt, t (temps de course), course, partie, etat, poses, eruption, secousse, rang: [{ j, c, x, e, pose, n }], solY } */
  function dessine(o) {
    if (!actif) return; image++; const dt = pasRendu = Math.min(0.05, o.dt); camX = o.px / U; const s = calme ? 0 : Math.max(o.secousse, fx.secousse * 0.5); const h0 = !!(o.course && o.course.haut && o.etat === 'course'); if (h0 !== haut) { haut = h0; vider(); } if (haut) { survoler(o, s); if (w.scene.fog) { w.scene.fog.near = 200; w.scene.fog.far = 400; } } else { viser(o.solY, o.dt); w.cam.position.set(camX + Math.sin(o.T * 90) * s * 0.35, HAUTEUR_CAM + Math.cos(o.T * 77) * s * 0.22 + Math.sin(o.T * 60) * tremble, RECUL); tremble *= Math.exp(-dt * 9); w.cam.rotation.set(0, 0, 0); if (w.scene.fog) { w.scene.fog.near = 46; w.scene.fog.far = 165; } } w.suit(camX, 0, 0);
    defiler(ambiance(o.t, o.T, dt, o.eruption)); const C = o.course;
    if (C && o.etat === 'course') { dinos(C, dt, o.T); objets(C, o.T); leRex(C, dt, o.T); C.js.forEach((j, i) => joueur(j, o.partie.joueurs.find(f => f.no === j.no), i, dt, { T: o.T, poses: o.poses, vitesse: borne((C.vit - 430) / 200, 0, 3) })); }
    else { for (const [a, b] of enCours) { b.visible = false; if (b.motte) b.motte.visible = false; libres[b.userData.t].push(b); enCours.delete(a); } for (const [q, m] of caisses) { w.scene.remove(m); caisses.delete(q); } osVus.forEach(m => m.visible = false); if (rex) rex.visible = false;
      for (const q of o.rang || []) { const p = perso(q.j, q.c); p.ghost.visible = p.bulle.visible = false; p.teinte('#000000', 0); p.joue(q.pose || 'repos', dt, { n: q.n }); poserPerso(p, X(q.x), 0, 0, q.ry ?? 0.12, q.e, 1, 1); p.anneau.visible = true; p.anneau.position.set(X(q.x), 0.035, 0); p.anneau.scale.setScalar(q.e * 0.95); if (q.teinte) p.teinte(...q.teinte); } }
    ranger(); w.avance(dt); fx.vit(dt); w.dessine();
  }
  const eclat = (x, y, n, cs, force, terre) => { if (actif) fx.eclate(X(x), Math.max(0.1, (SOL_Y - y) / U), profondeur / U + (haut ? 0.2 : 0.6), cs, n, force / 75, terre ? 0.16 : 0.2, terre ? 0.4 : 0.6, terre ? 0.5 : 1); };
  const etoile = (x, y, c, e) => { if (actif) fx.etoile(X(x), Math.max(0.3, (SOL_Y - y) / U), profondeur / U + (haut ? 0.3 : 1.2), c, e); };
  const onde = (x, r, c) => { if (actif) fx.onde(X(x), profondeur / U + 0.2, r, c); };

  /* ---------- Portraits pour les fiches : une seconde petite image 3D, rangée une fois peinte ---------- */
  const portraits = new Map(); let studio;
  function portrait(j, c) {
    if (!actif) return null; const cle = `${j.look}|${c}`; let t = portraits.get(cle); if (t) return t;
    if (!studio) { const e = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: e, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(160, 160, false); r.toneMapping = T.ACESFilmicToneMapping; const s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 50), d = new T.DirectionalLight('#fff', 2.6); d.position.set(-2, 4, 5); s.add(new T.HemisphereLight('#fff', '#d9a878', 2.1), d); cam.position.set(0, 2.75, 5.6); cam.lookAt(0, 2.22, 0); studio = { e, r, s, cam }; }
    const p = K.bonhomme(j.look, { couleur: c, symbole: j.signe ?? j.no, finesse: 0.6 }); p.joue('repos', 0); p.tete.rotation.y = -0.25; studio.s.add(p.racine); studio.r.render(studio.s, studio.cam); t = document.createElement('canvas'); t.width = t.height = 160; t.getContext('2d').drawImage(studio.e, 0, 0); p.jette(); portraits.set(cle, t); return t;
  }
  return {
    ouvrir(canvas, immobile) { calme = immobile; try { construire(canvas); } catch (e) { console.warn('3D indisponible', e); actif = false; } return actif; },
    get actif() { return actif; }, get monde() { return w; }, get qualite() { return w ? w.qualite : 0; }, regle(q) { if (w) w.regle(q); }, taille(l, H) { if (actif) w.taille(l, H); }, mesure(ms) { if (actif) w.mesure(ms); },
    dessine, vueDe, ecran, eclat, etoile, onde, set profondeur(z) { profondeur = z || 0; }, vider() { if (actif) vider(); }, portrait,
    /* tout ce qui sert en course est fabriqué avant le départ, un élément par appel ; renvoie faux quand c'est fini */
    file: [], preparer() { const f = this.file.shift(); if (!f) return false; try { f(); } catch (e) { console.error(e); } return true; },
    prevoir(js) { if (!actif) return; for (const j of js) this.file.push(() => perso(j, EQUIPES[j.equipe].c), () => portrait(j, EQUIPES[j.equipe].c)); if (this.pretes) return; this.pretes = true; for (const t of ['compso', 'ankylo', 'ptero', 'pachy', 'tricera', 'fouisseur', 'raptor', 'micro', 'compso', 'ankylo', 'tricera', 'rex']) this.file.push(() => { if (t === 'rex') { rex = rex || creerBete('rex'); return; } const b = creerBete(t); b.visible = false; if (b.motte) b.motte.visible = false; (libres[t] = libres[t] || []).push(b); }); BIOMES.forEach((B, b) => { for (const R of RANGEES) for (const n of new Set(B[R.nom])) for (let v = 0; v < VARIANTES; v++) this.file.push(() => modele(n, b, v)); }); }
  };
})();
