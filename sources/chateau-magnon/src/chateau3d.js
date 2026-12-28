/* Le château en 3D : tours, muraille, courtine, catapulte et pieux. Il change de matière à chaque agrandissement :
   rondins, moellons, pierre grise, grès, pierre et os, pierre et or. Unités : 1 = 50 points du jeu. */
const U3 = 50, demiTour = cp => Math.min(cp.pas * 0.41, 46);
const STYLES3 = [['#a5622f', '#c98a4e'], ['#8d7f70', '#b0a090'], ['#9c9a94', '#c2c0b8'], ['#b5653a', '#e0a870'], ['#c9b48e', '#efe2bd'], ['#d9c7a0', '#fff3d6']];
function creerChateau3D(K, cp, couleurs) {
  const { T, M, G, pose, tube, boite, boule, pic, boyau, dalle, caillasse, BOIS, BOIS2, OS, LIEN, TRAIT, TRAIT_GROS } = K, g = new T.Group(), sens = cp.no ? -1 : 1, X = px => ((cp.no ? 1600 - px : px) - 800) / U3, h = hasard, s = Math.min(5, cp.stade), bois = s === 0, [f, d] = STYLES3[s], gris = K.nuance(f, 0.82);
  const abime = Math.min(3, Math.floor((1 - cp.pv / cp.pvMax) * 4)), w = demiTour(cp) / U3, corps = [], or = '#ffc93c', bloc = (l, ht, p, n, x, y, z, ry = 0) => corps.push(M(dalle(l, ht, p, n, 0.94, 0.09), n % 3 ? [f, d] : [gris, d], [x, y, z], [0, ry, 0], 1, 5));
  const rondin = (x, z, ht, r, n, pointe) => { corps.push(M(tube(r * 0.94, r, ht, 7), n % 3 ? BOIS : n % 2 ? BOIS2 : '#b9763d', [x, ht / 2, z], [0, n, 0], 1, 4)); if (pointe) corps.push(M(new T.ConeGeometry(r * 0.94, 0.34, 7), '#e0b070', [x, ht + 0.17, z], [0, n, 0], 1, 4)); };
  /* ---------- Tours ---------- */
  const hauts = cp.tours.map((t, i) => cp.hauteur(i) / U3);
  cp.tours.forEach((t, i) => {
    const x = X(t.x), H = hauts[i], r = w * 0.9;
    if (bois) { for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283; rondin(x + Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, H - 0.12 - h(k + i * 7) * 0.16, r * 0.24, k + i); } for (const q of [0.24, 0.58, 0.86]) corps.push(M(new T.TorusGeometry(r * 1.07, 0.055, 6, 20), LIEN, [x, H * q, 0], [Math.PI / 2, 0, 0])); }
    else { const n = 9, etages = Math.max(4, Math.round(H / 0.62)), eh = H / etages; corps.push(M(tube(r * 0.88, r, H, 10), gris, [x, H / 2, 0], [0, 0, 0], 1, 5));
      for (let e = 0; e < etages; e++) for (let k = 0; k < n; k++) { const a = (k + (e % 2) / 2) / n * 6.283; if (Math.sin(a) < -0.35) continue; if (abime > 1 && e > 1 && e < etages - 1 && h(e * 5 + k + i * 11) < 0.05 * abime) continue; const q = r * (1.06 - 0.12 * e / etages); bloc(q * 0.74, eh * 0.98, 0.34, e * 3 + k + i, x + Math.cos(a) * q, e * eh, Math.sin(a) * q, Math.PI / 2 - a); } }
    /* plateforme et créneaux : bas devant, pour voir les défenseurs */
    corps.push(M(tube(r * 1.2, r * 1.05, 0.26, 12), bois ? [BOIS2, '#c98a4e'] : [gris, d], [x, H - 0.13, 0], [0, 0.2, 0], 1, bois ? 4 : 5)); const m = 9; for (let k = 0; k < m; k++) { const a = (k + 0.5) / m * 6.283, dev = Math.sin(a) > 0.2; if (abime > 2 && h(k + i * 3) > 0.6) continue; const ht = dev ? 0.3 : 0.52; if (bois) corps.push(M(tube(0.1, 0.12, ht, 6), k % 2 ? BOIS : '#b9763d', [x + Math.cos(a) * r * 1.1, H + ht / 2, Math.sin(a) * r * 1.1], [0, 0, 0], 1, 4)); else corps.push(M(dalle(r * 0.46, ht, 0.24, k + i, 0.88, 0.08), s > 4 ? [f, or] : [f, d], [x + Math.cos(a) * r * 1.12, H, Math.sin(a) * r * 1.12], [0, Math.PI / 2 - a, 0], 1, 5)); }
    /* échelle, meurtrière éclairée et ornements */
    const zE = r * 1.24 + 0.05, xE = x + sens * w * 0.3; for (const q of [-0.17, 0.17]) corps.push(M(tube(0.045, 0.055, H + 0.1, 6), BOIS2, [xE + q, H / 2, zE], [-0.03, 0, 0], 1, 4)); for (let y = 0.3; y < H - 0.05; y += 0.36) corps.push(M(tube(0.035, 0.035, 0.44, 5), '#c98a4e', [xE, y, zE + 0.02], [0, 0, Math.PI / 2], 1, 4));
    if (s > 2) for (const q of [-1, 1]) corps.push(pic(OS, [x + q * r * 0.95, H - 0.3, r * 0.3], [q, 0.25, 0.25], 0.5, 0.11)); if (s > 3) corps.push(M(boule(0.2, 10, 8), OS, [x - sens * w * 0.42, H - 0.72, r * 1.05], [0, 0, 0], [1, 1.05, 0.8], 6), M(boule(0.06, 6, 5), '#2a1710', [x - sens * w * 0.42 - 0.08, H - 0.7, r * 1.05 + 0.15]), M(boule(0.06, 6, 5), '#2a1710', [x - sens * w * 0.42 + 0.08, H - 0.7, r * 1.05 + 0.15])); if (s > 4) corps.push(M(new T.TorusGeometry(r * 1.17, 0.07, 6, 24), or, [x, H - 0.3, 0], [Math.PI / 2, 0, 0]));
    const fen = new T.Mesh(new T.CircleGeometry(0.17, 12), K.lueur('#ffb347')); fen.scale.y = 1.5; fen.position.set(x - sens * w * 0.42, H * 0.52, r * 1.13 + 0.12); corps.push(M(new T.TorusGeometry(0.19, 0.06, 6, 14), bois ? BOIS2 : d, [fen.position.x, fen.position.y, fen.position.z - 0.02], [0, 0, 0], [1, 1.45, 1])); g.add(fen);
  });
  /* ---------- Courtine du fond ---------- */
  const x0 = cp.carte === 'plaine' ? -0.6 : (cp.xG + 20) / U3, x1 = (cp.xM - 20) / U3, hc = cp.large ? (62 + s * 5) / U3 : (140 + s * 14) / U3, zc = cp.large ? 0.3 - Z_MUR / U3 : -2.7, Xc = u => X(u * U3);
  if (bois) for (let u = x0, k = 0; u < x1; u += 0.42, k++) rondin(Xc(u), zc + h(k) * 0.12, hc + h(k + 3) * 0.35, 0.23, k, true); else { const et = Math.round(hc / 0.62), eh = hc / et; for (let e = 0; e < et; e++) for (let u = x0 + (e % 2) * 0.6, k = 0; u < x1; u += 1.3, k++) bloc(1.34, eh * 0.99, 0.6, e * 7 + k, Xc(u), e * eh, zc); for (let u = x0, k = 0; u < x1; u += 0.95, k++) if (!(abime > 1 && h(k + 40) > 0.7)) bloc(0.56, 0.42, 0.56, k + 5, Xc(u), hc, zc); }
  for (let k = 0; k < 2; k++) K.torche(g, cp.carte === 'plaine' ? Xc(1.2 + k * (x1 - 3.2)) : Xc(k ? x1 - 0.7 : x0 + 0.7), zc + 0.75, cp.large ? 1.7 : 2.1);
  /* ---------- Mur de devant : c'est lui que les bêtes attaquent ---------- */
  /* Sur les autres cartes, un mur de chaque côté ; vu d'en haut, ce sont de simples ailes basses */
  for (const cote of cp.carte === 'plaine' ? [1] : [1, -1]) { const sens = (cp.no ? -1 : 1) * cote, xm = X(cote > 0 ? cp.xM - 25 : cp.xG + 25), hm = cp.large ? (56 + s * 5) / U3 : (168 + s * 15) / U3, Z0 = -2.9, Z1 = cp.large ? 1.2 : 2.9;
  if (bois) for (let z = Z0, k = 0; z <= Z1; z += 0.44, k++) { if (abime && h(k * 3 + abime) < abime * 0.13) { rondin(xm, z, hm * 0.45, 0.25, k); continue; } rondin(xm + (k % 2) * 0.12, z, hm + h(k + 9) * 0.3, 0.26, k, true); }
  else { const et = Math.round(hm / 0.64), eh = hm / et; for (let e = 0; e < et; e++) for (let z = Z0 + (e % 2) * 0.45, k = 0; z < Z1; z += 0.98, k++) { if (abime && e > et - 1 - abime && h(k * 7 + e) < abime * 0.2) continue; bloc(0.98, eh * 0.99, 1, e * 5 + k + 2, xm, e * eh, z); } for (let z = Z0, k = 0; z < Z1; z += 0.95, k++) if (h(k + 21) > abime * 0.27) corps.push(M(dalle(0.9, 0.4, 0.5, k, 0.88, 0.08), s > 4 ? [f, or] : [f, d], [xm, hm, z], [0, 0, 0], 1, 5)); }
  if (s > 1) for (const [y, n] of [[0.35, 4], [0.65, 3]]) for (let k = 0; k < n; k++) corps.push(pic(OS, [xm + sens * 0.42, hm * y, -1.6 + k * 1.3], [sens, 0.12, 0.1], 0.75, 0.13)); if (bois) for (const y of [0.35, 0.75]) corps.push(M(boite(0.12, 0.14, Z1 - Z0), BOIS2, [xm + sens * 0.3, hm * y, 0], [0, 0, 0], 1, 4));
  for (let k = 0; k < abime * 5; k++) corps.push(M(caillasse(0.14 + h(k) * 0.2, k), bois ? BOIS : [f, d], [xm + sens * (0.5 + h(k + 2) * 0.9), 0.08, -2 + h(k + 5) * 4.6], [0, 0, 0], 1, bois ? 4 : 5));
  }
  /* la réserve de pieux et un peu de vie dans la cour */
  for (const xr of cp.carte === 'plaine' ? [X(cp.xM - 132)] : [X(cp.xM - 132 * cp.q), X(cp.xG + 132 * cp.q)]) for (let k = 0; k < 5; k++) corps.push(M(tube(0.07, 0.09, 1.7, 6), k % 2 ? BOIS : '#b9763d', [xr + (k - 2) * 0.13, 0.75, -0.95 - w], [0.25, 0, (k - 2) * 0.05], 1, 4));
  g.add(pose(corps, { trait: TRAIT }));
  /* ---------- Drapeaux ---------- */
  g.drapeaux = cp.tours.map((t, i) => { const p = new T.Group(); p.position.set(X(t.x) - sens * w * 0.98, hauts[i], -0.25); p.add(pose([M(tube(0.035, 0.045, 1.7, 6), BOIS2, [0, 0.85, 0], [0, 0, 0], 1, 4), M(boule(0.08, 8, 6), OS, [0, 1.74, 0])], { trait: K.TRAIT_FIN })); const v = pose([M(boite(0.32, 0.46, 0.04), couleurs[i], [-0.17, 0, 0]), M(boite(0.32, 0.4, 0.04), K.nuance(couleurs[i], 0.85), [-0.46, 0.02, 0.02], [0, 0.25, 0])], { trait: K.TRAIT_FIN }); v.position.y = 1.42; v.rotation.y = sens > 0 ? 0 : Math.PI; p.add(v); p.voile = v; g.add(p); return p; });
  return g;
}
/* La catapulte : un bâti à roues et un bras qui pivote. Le passager s'assoit dans la cuillère. */
function creerCatapulte3D(K, no) {
  const { T, M, pose, tube, boite, boule, caillasse, BOIS, BOIS2, LIEN, OS } = K, g = new T.Group(), l = []; for (const z of [-0.55, 0.55]) { l.push(M(boite(2.2, 0.2, 0.18), BOIS, [0, 0.42, z], [0, 0, 0], 1, 4), M(boite(0.16, 1.3, 0.16), BOIS2, [0.1, 0.95, z], [0, 0, 0.35], 1, 4), M(boite(0.16, 1.3, 0.16), BOIS2, [0.5, 0.95, z], [0, 0, -0.35], 1, 4)); for (const x of [-0.75, 0.75]) l.push(M(tube(0.36, 0.36, 0.16, 14), '#c98a4e', [x, 0.36, z * 1.25], [Math.PI / 2, 0, 0], 1, 4), M(tube(0.1, 0.1, 0.22, 8), OS, [x, 0.36, z * 1.25], [Math.PI / 2, 0, 0])); }
  l.push(M(tube(0.08, 0.08, 1.4, 8), BOIS2, [0.3, 1.45, 0], [Math.PI / 2, 0, 0], 1, 4), M(new T.TorusGeometry(0.14, 0.05, 6, 12), LIEN, [0.3, 1.45, 0.3])); g.add(pose(l)); const bras = new T.Group(); bras.position.set(0.3, 1.45, 0);
  bras.add(pose([M(tube(0.07, 0.1, 2.3, 7), '#b9763d', [-0.95, 0, 0], [0, 0, Math.PI / 2], 1, 4), M(new T.SphereGeometry(0.52, 14, 8, 0, 6.283, 1.57, 1.57), BOIS2, [-2.15, 0.28, 0], [0, 0, 0], 1, 4), M(new T.TorusGeometry(0.52, 0.06, 6, 18), LIEN, [-2.15, 0.28, 0], [Math.PI / 2, 0, 0])])); const roc = pose([M(caillasse(0.42, 5, 1, 0.12), ['#857d75', '#a59c90'], [0, 0, 0], [0, 0, 0], 1, 1)]); roc.position.set(-2.15, 0.4, 0); bras.add(roc); g.add(bras); g.bras = bras; g.roc = roc; if (no) g.rotation.y = Math.PI; return g;
}
/* Barrage de pieux taillés, penchés vers l'ennemi. reste : de 0 (cassé) à 4 (neuf). */
function creerPieux3D(K, niveau, reste, sens) {
  const { T, M, pose, tube, pic, boite, BOIS, BOIS2, OS, LIEN } = K, l = [], n = 8; for (let i = 0; i < n; i++) { const z = -2.7 + i * 0.76, casse = hasard(i * 3 + 1) > reste / 4 - 0.01 || !reste, L = casse ? 0.45 : 1.45 + niveau * 0.16 + (i % 2) * 0.2, c = niveau > 2 ? '#8d7f70' : i % 2 ? BOIS : '#b9763d', a = -0.62 * sens, dx = ((i % 3) - 1) * 0.42, x = -Math.sin(a) * L / 2, y = Math.cos(a) * L / 2; l.push(M(tube(0.13, 0.15, L, 7), c, [x + dx, y, z], [0, 0, a], 1, 4)); if (!casse) l.push(pic(niveau > 3 ? '#ffc93c' : niveau > 0 ? OS : '#e6bd80', [x * 2 + dx, y * 2, z], [-Math.sin(a), Math.cos(a), 0], 0.5, 0.14)); }
  if (reste) l.push(M(boite(0.14, 0.16, 5.8), BOIS2, [0.28 * sens, 0.5, 0], [0, 0, 0], 1, 4)); return pose(l);
}
/* Carte large : la même défense, plantée en arc devant tout le château. */
function creerPieuxArc3D(K, c, niveau, reste) {
  const { T, M, pose, tube, pic, BOIS, BOIS2, OS } = K, l = [], n = Math.round((c.xM - c.xG) / 32), haut = new T.Vector3(0, 1, 0), v = new T.Vector3(), e = new T.Euler(), q = new T.Quaternion(), g = c.partie.duel ? 545 : 1130, dc = c.partie.duel ? -185 : 0, C = c.no ? -1 : 1;
  for (let i = 0; i <= n; i++) { const o = i / n * 2 - 1, xA = c.C + o * (c.xM - c.xG) * 0.47, X = c.C + dc + o * g - xA, L0 = Math.hypot(X, c.L), dx = X / L0, dz = c.L / L0, u = c.dP - 62 + (i % 3 - 1) * 16, x = (xA + dx * u - 800) / U3 * C, z = -(Z_MUR + dz * u) / U3, casse = hasard(i * 3 + 1) > reste / 4 - 0.01 || !reste, L = casse ? 0.4 : 1.15 + niveau * 0.13 + (i % 2) * 0.2;
    v.set(dx * C * 0.62, 0.78, -dz * 0.62).normalize(); e.setFromQuaternion(q.setFromUnitVectors(haut, v)); l.push(M(tube(0.13, 0.15, L, 7), niveau > 2 ? '#8d7f70' : i % 2 ? BOIS : '#b9763d', [x + v.x * L / 2, v.y * L / 2, z + v.z * L / 2], [e.x, e.y, e.z], 1, 4)); if (!casse) l.push(pic(niveau > 3 ? '#ffc93c' : niveau > 0 ? OS : '#e6bd80', [x + v.x * L, v.y * L, z + v.z * L], [v.x, v.y, v.z], 0.5, 0.14)); }
  return pose(l);
}
