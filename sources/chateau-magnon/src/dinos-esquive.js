/* Les dinosaures de Dino-squive, à partager avec les autres jeux. Ne dépend que de Kayou3D.
   const b = Dinos3D.bete('compso'|'ankylo'|'pachy'|'fouisseur'|'micro', { finesse, couleurs: [corps, taches, ventre, parure] }) ;
   b.anime(dt, { v, gueule, attaque, saut }) : v vitesse des pattes, gueule 0 à 1, attaque 0 à 1 (avancée du geste),
   saut 0 à 1 pour le pachycéphalosaure (allongé en l'air). Même usage que K.bete : l'avant est vers +z, les pieds à y = 0.
   Tailles en unités (hauteur, longueur) : compso 1,3 × 1,9 ; ankylo 1,7 × 3,9 ; pachy 1,3 × 1,9 ; fouisseur 2,2 de haut ; micro 1,6 × 2,3. */
const Dinos3D = (() => {
  const K = Kayou3D, { T, M, G, pose, boule, boyau, pic, tour, tube, OS, borne } = K, TG = K.TRAIT_GROS;
  const COULEURS = { compso: ['#e9b832', '#b8651f', '#fff0b8', '#e2401f'], ankylo: ['#b0563a', '#7a3423', '#e8c08a', '#ecd9a6'], pachy: ['#2fa79a', '#1b6b68', '#d8efd0', '#ff8a2a'], fouisseur: ['#d85a92', '#962f63', '#ffd6e4', '#ffc23c'], micro: ['#39407a', '#22264f', '#c9d2f0', '#1fd6d0'] };
  const oeil = K.oeil, narine = (x, y, z, r = 0.06) => M(boule(r, 6, 5), '#2a1710', [x, y, z]);
  const patte = (g, x, y, z, l) => { const p = new T.Group(); p.position.set(x, y, z); p.add(pose(l, { trait: TG })); g.add(p); return p; };
  /* une petite boucle commune : t avance avec la vitesse, geste entre 0 et 1 sert aux attaques */
  const coup = a => a <= 0 || a >= 1 ? 0 : a < 0.35 ? -a / 0.35 * 0.45 : a < 0.55 ? -0.45 + (a - 0.35) / 0.2 * 1.45 : 1 - (a - 0.55) / 0.45;
  const fini = (g, dedans, e, anime) => { dedans.scale.setScalar(e); g.add(dedans); let t = 0; g.anime = (dt = 0, o = {}) => { const v = o.v ?? 1; t += dt * 10 * v; g.temps = (g.temps || 0) + dt; anime(t, v, o, g.temps, dt); return g; }; g.anime(0, { v: 0 }); return g; };

  /* Petits bipèdes : compso (cou fin, crête) et pachycéphalosaure (dôme, piquants) */
  function petit(c, c2, v, p, dome) {
    const g = new T.Group(), d = new T.Group(), corps = new T.Group(), tete = new T.Group(); d.add(corps);
    const l = dome
      ? [M(boyau([[0, 1.55, -2.7], [0, 1.6, -1.7], [0, 1.65, -0.7], [0, 1.75, 0.15], [0, 2.15, 0.75], [0, 2.5, 0.95]], [0.03, 0.26, 0.66, 0.78, 0.5, 0.36], 14, 4), c), M(boyau([[0, 1.3, -0.8], [0, 1.28, 0], [0, 1.75, 0.85]], [0.3, 0.5, 0.4], 12, 3), v)]
      : [M(boyau([[0, 1.95, -3.5], [0, 1.7, -2.3], [0, 1.6, -1.0], [0, 1.75, -0.1], [0, 2.2, 0.6], [0, 2.95, 0.95]], [0.02, 0.14, 0.4, 0.6, 0.36, 0.24], 14, 4), c), M(boyau([[0, 1.38, -0.8], [0, 1.4, -0.1], [0, 1.95, 0.62], [0, 2.7, 1.02]], [0.22, 0.42, 0.28, 0.17], 12, 3), v)];
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) l.push(M(boule(0.16, 8, 6), c2, [s * ((dome ? 0.62 : 0.42) - Math.abs(k - 2) * 0.07), (dome ? 2.1 : 2.0) - k * 0.05, 0.25 - k * 0.38], [0, 0, s * 0.5], [0.35, 0.9, 0.6]));
    if (!dome) for (let k = 0; k < 9; k++) l.push(pic(p, [0, 2.9 - k * 0.1 - (k < 4 ? k * 0.12 : 0.4), 0.72 - k * 0.24], [0, 1, -0.7], 0.42 - k * 0.025, 0.1, 0.45));
    for (const s of [-1, 1]) l.push(M(boyau([[s * 0.36, 2.0, 0.5], [s * 0.46, 1.72, 0.82], [s * 0.36, 1.6, 1.12]], [0.13, 0.09, 0.07], 7, 3), c), pic(OS, [s * 0.36, 1.6, 1.12], [0, -0.4, 1], 0.17, 0.045), pic(OS, [s * 0.28, 1.6, 1.1], [-s * 0.3, -0.5, 1], 0.17, 0.045));
    corps.add(pose(l, { trait: TG })); tete.position.set(0, dome ? 2.55 : 2.95, 0.95); corps.add(tete);
    const h = [M(boyau([[0, 0, -0.25], [0, 0.22, 0.15], [0, 0.18, 0.75], [0, 0.08, 1.3], [0, 0.06, 1.45]], dome ? [0.3, 0.52, 0.42, 0.28, 0.08] : [0.22, 0.44, 0.33, 0.2, 0.06], 14, 4, 0.92), c), narine(0.1, 0.24, 1.28, 0.05), narine(-0.1, 0.24, 1.28, 0.05)];
    for (const s of [-1, 1]) { h.push(...oeil(s, 0.36, 0.48, 0.42, 0.27)); if (!dome) for (let k = 0; k < 4; k++) h.push(pic('#fff8e6', [s * (0.26 - k * 0.045), -0.08, 0.6 + k * 0.2], [0, -1, 0.05], 0.16, 0.05)); }
    if (dome) { h.push(M(tour([[0, 0.6, 0.66], [0.16, 0.62, 0.68], [0.42, 0.5, 0.56], [0.62, 0.28, 0.32], [0.7, 0.02, 0.03]], 18), p, [0, 0.55, 0.05])); for (let k = 0; k < 11; k++) { const a = -0.5 - k / 10 * (Math.PI + 1) + Math.PI + 0.5 + Math.PI / 2 + 0.5; h.push(pic(OS, [Math.sin(a + Math.PI / 2) * 0.6, 0.6, 0.05 + Math.cos(a + Math.PI / 2) * 0.64], [Math.sin(a + Math.PI / 2), 0.25, Math.cos(a + Math.PI / 2)], 0.26, 0.09)); } }
    else for (let k = 0; k < 4; k++) h.push(pic(p, [0, 0.55 - k * 0.12, 0.1 - k * 0.16], [0, 1, -0.9 - k * 0.3], 0.75 - k * 0.1, 0.13, 0.4));
    tete.add(pose(h, { trait: TG })); const ma = new T.Group(); ma.position.set(0, -0.08, 0.1); ma.add(pose([M(boyau([[0, 0, 0], [0, -0.06, 0.55], [0, 0, 1.12]], dome ? [0.3, 0.26, 0.12] : [0.2, 0.19, 0.08], 12, 3, 0.6), c), M(boule(0.15, 9, 7), '#d2505a', [0, 0.05, 0.6], [0, 0, 0], [0.8, 0.35, 2.2])], { trait: TG })); tete.add(ma);
    const e = dome ? 1.12 : 0.86, pattes = [-1, 1].map(s => patte(d, s * 0.42, 1.6, -0.2, [M(boyau([[0, 0.1, 0], [s * 0.06, -0.42, 0.28], [0, -0.85, -0.12], [0, -1.2, -0.28], [0, -1.47, 0.04]], [0.34 * e, 0.38 * e, 0.19 * e, 0.12 * e, 0.13 * e], 12, 3), c), M(boyau([[0, -1.49, -0.1], [0, -1.49, 0.26], [0, -1.52, 0.52]], [0.13, 0.16, 0.1], 10, 2, 0.7), c), ...[-1, 0, 1].map(k => pic(OS, [k * 0.11, -1.51, 0.54], [k * 0.2, -0.1, 1], 0.22, 0.06))]));
    g.tete = tete; g.machoire = ma; g.pattes = pattes; g.corps = corps;
    return fini(g, d, dome ? 0.43 : 0.36, (t, v, o, tps) => { const a = coup(o.attaque || 0), s = o.saut || 0;
      pattes.forEach((q, k) => q.rotation.x = s ? 0.9 * s + k * 0.12 : v ? Math.sin(t + k * Math.PI) * 0.85 : 0); corps.position.y = s ? 0 : v ? Math.abs(Math.sin(t)) * 0.16 : Math.sin(tps * 3) * 0.03; corps.rotation.x = s * 0.5 + a * 0.28 + (v ? Math.sin(t * 2) * 0.04 : 0); corps.position.z = a * 0.7;
      tete.rotation.x = dome ? s * 0.55 + a * 0.5 : a * 0.35 + (v ? Math.sin(t * 2 + 0.6) * 0.12 : Math.sin(tps * 2.3) * 0.08); ma.rotation.x = 0.08 + (o.gueule ? o.gueule * 0.6 : Math.max(0, Math.sin(t * 0.5) * 0.12)) + (a < 0 ? -a * 1.1 : 0); });
  }

  /* Ankylosaure : carapace de plaques, piquants sur les flancs, massue au bout de la queue */
  function ankylo(c, c2, v, p) {
    const g = new T.Group(), d = new T.Group(), corps = new T.Group(), queue = new T.Group(), tete = new T.Group(); d.add(corps);
    const l = [M(boyau([[0, 1.1, -2.2], [0, 1.3, -1.4], [0, 1.45, -0.4], [0, 1.4, 0.6], [0, 1.25, 1.45]], [0.4, 0.95, 1.22, 1.08, 0.55], 18, 4, 0.8), c), M(boyau([[0, 0.85, -1.4], [0, 0.8, -0.3], [0, 0.9, 1.0]], [0.55, 0.85, 0.6], 14, 3, 0.5), v)];
    const haut = z => 1.42 + (0.9 - z * z * 0.13) * (z > 0 ? 0.94 : 0.98);
    for (let r = 0; r < 6; r++) { const z = 1.05 - r * 0.6, n = r === 0 || r === 5 ? 3 : 5; for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.44, R = haut(z) - 0.55; l.push(M(G(6, new T.ConeGeometry(0.25, 0.3, 6)), p, [Math.sin(a) * R * 1.16, 0.55 + Math.cos(a) * R + 0.02, z], [0, 0, -a], [1, 1, 1.15])); } }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const z = 1.15 - k * 0.62; l.push(pic(OS, [s * (1.0 - Math.abs(k - 2) * 0.1), 1.2, z], [s, 0.12, k ? -0.35 : 0.5], 0.72 - Math.abs(k - 1.5) * 0.08, 0.17)); }
    corps.add(pose(l, { trait: TG }));
    queue.position.set(0, 1.12, -2.0); const q = [M(boyau([[0, 0, 0.2], [0, 0.02, -0.7], [0, 0.12, -1.5], [0, 0.22, -2.0]], [0.44, 0.28, 0.17, 0.17], 12, 4), c), M(boule(0.5, 14, 10), p, [0, 0.24, -2.25], [0, 0, 0], [1.25, 0.8, 0.95]), M(boule(0.3, 10, 8), c2, [0.42, 0.24, -2.2]), M(boule(0.3, 10, 8), c2, [-0.42, 0.24, -2.2])]; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) q.push(pic(OS, [s * (0.3 - k * 0.05), 0.08 + k * 0.03, -0.2 - k * 0.36], [s, 0.45, -0.3], 0.34 - k * 0.04, 0.09)); queue.add(pose(q, { trait: TG })); corps.add(queue);
    tete.position.set(0, 1.25, 1.45); const h = [M(boyau([[0, 0, -0.2], [0, 0.08, 0.3], [0, -0.02, 0.85], [0, -0.12, 1.15]], [0.5, 0.62, 0.46, 0.2], 14, 4, 0.8), c), M(boyau([[0, -0.08, 0.95], [0, -0.18, 1.22], [0, -0.3, 1.28]], [0.32, 0.24, 0.05], 10, 3), c2), narine(0.13, 0.12, 1.14, 0.05), narine(-0.13, 0.12, 1.14, 0.05)];
    for (const s of [-1, 1]) h.push(...oeil(s, 0.42, 0.34, 0.55, 0.22), pic(OS, [s * 0.44, 0.38, 0.0], [s, 0.7, -0.7], 0.5, 0.16), pic(OS, [s * 0.48, -0.12, 0.05], [s, -0.5, -0.6], 0.42, 0.15)); h.push(M(G(6, new T.ConeGeometry(0.28, 0.22, 6)), p, [0, 0.56, 0.3])); tete.add(pose(h, { trait: TG })); corps.add(tete);
    const pattes = []; for (const x of [-0.72, 0.72]) for (const z of [-1.15, 0.8]) pattes.push(patte(d, x, 0.95, z, [M(boyau([[0, 0.25, 0], [x * 0.12, -0.35, 0.04], [0, -0.92, 0]], [0.36, 0.31, 0.32], 11, 3), c), ...[-1, 0, 1].map(k => M(boule(0.1, 7, 5), OS, [k * 0.16, -0.88, 0.27]))]));
    g.pattes = pattes; g.queue = queue; g.tete = tete;
    return fini(g, d, 0.6, (t, v, o, tps) => { const a = coup(o.attaque || 0); pattes.forEach((q, k) => q.rotation.x = v ? Math.sin(t + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.55 : 0); corps.position.y = v ? Math.abs(Math.sin(t)) * 0.07 : Math.sin(tps * 2) * 0.02; corps.rotation.z = v ? Math.sin(t) * 0.04 : 0; corps.rotation.y = a * 0.7; queue.rotation.y = a * 1.5 + Math.sin(v ? t * 0.5 : tps * 1.6) * 0.22; tete.rotation.x = Math.sin(v ? t : tps * 1.7) * 0.08; tete.rotation.y = -a * 0.6; });
  }

  /* Oryctodromeus, un vrai dinosaure fouisseur : debout, il jaillit du sol les griffes en l'air. À enfoncer sous le sol pour le cacher. */
  function fouisseur(c, c2, v, p) {
    const g = new T.Group(), d = new T.Group(), tete = new T.Group(); const l = [M(boyau([[0, -1.6, 0], [0, 0.2, -0.05], [0, 1.4, -0.1], [0, 2.4, 0.1], [0, 3.1, 0.3]], [0.8, 0.98, 0.85, 0.5, 0.36], 16, 4), c), M(boyau([[0, -1.2, 0.42], [0, 0.4, 0.45], [0, 1.6, 0.35], [0, 2.7, 0.5]], [0.55, 0.66, 0.55, 0.24], 12, 3), v)];
    for (let k = 0; k < 7; k++) l.push(pic(p, [0, 3.2 - k * 0.42, -0.02 - Math.min(k, 3) * 0.25], [0, 0.55, -1], 0.6 - k * 0.03, 0.16, 0.45)); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) l.push(M(boule(0.2, 8, 6), c2, [s * (0.72 - Math.max(0, k - 2) * 0.1), 0.2 + k * 0.38, -0.3], [0, 0, 0], [0.4, 0.6, 0.9])); d.add(pose(l, { trait: TG }));
    tete.position.set(0, 3.1, 0.3); const h = [M(boyau([[0, 0, -0.2], [0, 0.3, 0.2], [0, 0.26, 0.85], [0, 0.16, 1.35], [0, 0.12, 1.5]], [0.34, 0.58, 0.46, 0.34, 0.08], 14, 4, 0.9), c), M(boyau([[0, 0.3, 1.25], [0, 0.22, 1.55], [0, 0.05, 1.62]], [0.26, 0.2, 0.04], 10, 3), p), narine(0.14, 0.52, 1.2, 0.05), narine(-0.14, 0.52, 1.2, 0.05)]; for (const s of [-1, 1]) { h.push(...oeil(s, 0.42, 0.62, 0.5, 0.3)); for (let k = 0; k < 4; k++) h.push(pic('#fff8e6', [s * (0.34 - k * 0.05), -0.05, 0.6 + k * 0.2], [0, -1, 0.05], 0.22, 0.07)); } h.push(pic(p, [0, 0.8, 0.1], [0, 1, -0.6], 0.7, 0.16, 0.45), pic(p, [0, 0.62, -0.15], [0, 0.7, -1], 0.6, 0.15, 0.45)); tete.add(pose(h, { trait: TG }));
    const ma = new T.Group(); ma.position.set(0, -0.05, 0.1); ma.add(pose([M(boyau([[0, 0, 0], [0, -0.1, 0.6], [0, -0.02, 1.2]], [0.32, 0.28, 0.13], 12, 3, 0.6), c), M(boule(0.18, 9, 7), '#d2505a', [0, 0.06, 0.65], [0, 0, 0], [0.9, 0.35, 2.2])], { trait: TG })); tete.add(ma); d.add(tete);
    const bras = [-1, 1].map(s => { const b = patte(d, s * 0.66, 1.75, 0.25, [M(boyau([[0, 0, 0], [s * 0.42, 0.05, 0.35], [s * 0.4, 0.62, 0.62]], [0.26, 0.22, 0.2], 10, 3), c), M(boule(0.27, 10, 8), c, [s * 0.4, 0.72, 0.66], [0, 0, 0], [1, 1, 0.6]), ...[-1, 0, 1].map(k => pic(OS, [s * 0.4 + k * 0.17, 0.86, 0.72], [k * 0.4, 1, 0.45], 0.52, 0.1))]); return b; });
    g.tete = tete; g.machoire = ma; g.pattes = [];
    return fini(g, d, 0.56, (t, v, o, tps) => { const a = coup(o.attaque || 0), s = Math.sin(tps * 13); bras.forEach((b, k) => { b.rotation.x = (k ? s : -s) * 0.45 + a * 0.8; }); d.rotation.z = Math.sin(tps * 6.5) * 0.06; d.rotation.x = a * 0.4; tete.rotation.x = a * 0.4 + Math.sin(tps * 6) * 0.08; ma.rotation.x = 0.2 + (o.gueule ?? 0.7) * 0.6; });
  }

  /* Microraptor : quatre ailes à plumes et une queue en losange */
  function micro(c, c2, v, p) {
    const g = new T.Group(), d = new T.Group(), tete = new T.Group(); d.position.y = 0.7;
    const l = [M(boyau([[0, 0.25, -2.6], [0, 0.05, -1.6], [0, 0, -0.7], [0, 0.05, 0.1], [0, 0.35, 0.8], [0, 0.6, 1.1]], [0.05, 0.09, 0.28, 0.46, 0.32, 0.22], 13, 4), c), M(boyau([[0, -0.2, -0.6], [0, -0.2, 0.1], [0, 0.18, 0.8]], [0.16, 0.34, 0.24], 11, 3), v)];
    for (const [s, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]]) l.push(M(boule(0.5, 9, 6), k === 1 ? p : c2, [s * (0.22 + k * 0.05), 0.22, -2.35 - (s ? 0 : 0.35) - k * 0.1], [0, -s * 0.75, 0], [0.3, 0.09, 1.1])); d.add(pose(l, { trait: TG }));
    tete.position.set(0, 0.62, 1.05); const h = [M(boyau([[0, 0, -0.2], [0, 0.12, 0.15], [0, 0.05, 0.65], [0, -0.03, 1.1]], [0.2, 0.42, 0.26, 0.05], 13, 4), c), ...oeil(1, 0.32, 0.26, 0.25, 0.25), ...oeil(-1, 0.32, 0.26, 0.25, 0.25)]; for (let k = 0; k < 4; k++) h.push(pic(p, [0, 0.42 - k * 0.08, 0.05 - k * 0.12], [0, 1, -1 - k * 0.35], 0.62 - k * 0.07, 0.11, 0.4)); tete.add(pose(h, { trait: TG })); d.add(tete);
    const aile = (s, z, L, n) => { const a = new T.Group(); a.position.set(s * 0.25, 0.1, z); const f = [M(boyau([[0, 0, 0], [s * L * 0.35, 0.05, 0.18], [s * L * 0.72, 0.02, 0.05]], [0.15, 0.11, 0.05], 8, 3), c)]; for (let k = 0; k < n; k++) { const u = k / (n - 1), x = s * L * (0.12 + u * 0.62), lon = L * (0.34 + u * 0.16), r = -s * (0.12 + u * 1.05); f.push(M(boule(0.5, 8, 5), k % 2 ? p : c2, [x + Math.sin(r) * -lon * 0.5, -0.02 - k * 0.012, z * 0 + 0.05 - Math.cos(r) * lon * 0.5], [0, r, 0], [0.26 * L * 0.5, 0.05, lon * 1.15])); } a.add(pose(f, { trait: TG })); d.add(a); return a; };
    const ailes = [aile(-1, 0.35, 2.1, 7), aile(1, 0.35, 2.1, 7)], basses = [aile(-1, -0.65, 1.25, 5), aile(1, -0.65, 1.25, 5)]; basses.forEach(a => a.position.y = -0.12); g.ailes = ailes; g.pattes = []; g.tete = tete;
    return fini(g, d, 0.62, (t, v, o, tps) => { const w = Math.sin(tps * 15) * 0.7, a = coup(o.attaque || 0); ailes.forEach((q, k) => q.rotation.z = (k ? 1 : -1) * (w + 0.12)); basses.forEach((q, k) => q.rotation.z = (k ? 1 : -1) * (-w * 0.55 - 0.3)); d.position.y = (0.95 - w * 0.12) * 0.62 + 0.1; d.rotation.x = a * 0.5; tete.rotation.x = Math.sin(tps * 15 + 1) * 0.08; });
  }
  const FABRIQUES = { compso: C => petit(...C, false), pachy: C => petit(...C, true), ankylo: C => ankylo(...C), fouisseur: C => fouisseur(...C), micro: C => micro(...C) };
  function bete(type, { finesse = 1, couleurs } = {}) { const C = COULEURS[type].map((c, i) => (couleurs && couleurs[i]) || c); C.forEach((c, i) => K.GENRES.set(c, i === 3 && type === 'ankylo' ? 6 : 2)); return K.avecFinesse(finesse, () => FABRIQUES[type](C)); }
  return { bete, TYPES: Object.keys(FABRIQUES), COULEURS };
})();
