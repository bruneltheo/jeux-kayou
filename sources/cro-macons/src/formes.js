/* Formes 3D du jeu, bâties avec les briques communes Kayou3D : matériaux, objets, arbres, bêtes et cabanes. */
(function (racine) {
  'use strict';
  const K = Kayou3D, { hasard } = racine.Carte;
  const { M, G, boule, tube, cone, boite, boyau, dalle, caillasse, pic, tour, nuance, melange } = K, T = K.T, PI = Math.PI, TAU = PI * 2;
  const MAT = { // clair, foncé, motif du mur, forme de l'objet
    bois: ['#a5622f', '#7c4522', 'rondins', 'rondins'], bambou: ['#a4b94e', '#6d8a34', 'tiges', 'tiges'], pierre: ['#a59c92', '#7d7268', 'pierres', 'rocher'],
    roche: ['#b5653a', '#8a4526', 'pierres', 'rocher'], corail: ['#ff7f6e', '#d04f5a', 'pois', 'corail'], mousse: ['#7fae3a', '#5f8f2f', 'touffes', 'boules'],
    palme: ['#4f9f4a', '#2f7a3c', 'feuilles', 'feuilles'], coquille: ['#ffd9bd', '#e39a7c', 'ecailles', 'coquille'], glace: ['#a5e2f7', '#5fb4de', 'briques', 'cubes'],
    neige: ['#ffffff', '#cfe6f2', 'touffes', 'boules'], argile: ['#cf7a45', '#9c4f2d', 'briques', 'cubes'], paille: ['#eec65a', '#c79a3c', 'brins', 'gerbe'],
    os: ['#ece3c8', '#c9b78c', 'os', 'os'], peau: ['#a8683c', '#6f3f22', 'fourrure', 'peau'], cristal: ['#b48cff', '#7a55d8', 'facettes', 'cristaux'],
    champi: ['#e25a8c', '#a83a68', 'pois', 'champi'], liane: ['#5fae4a', '#37803a', 'brins', 'liane']
  };
  const BOIS = K.BOIS, BOIS2 = K.BOIS2, COUPE = '#e8bd7c', ENCRE = '#2a1710', OS = K.OS, CORDE = '#d9a86a';
  for (const n of ['bois', 'bambou']) for (const c of MAT[n].slice(0, 2)) K.GENRES.set(c, 4);
  for (const c of ['#a5622f', '#8f5228', '#b8733a']) K.GENRES.set(c, 4);
  for (const c of MAT.peau.slice(0, 2)) K.GENRES.set(c, 3);
  K.GENRES.set('#c9b78c', 6);
  const v3 = (...a) => new T.Vector3(...a);
  // cylindre assez découpé dans la longueur pour pouvoir être courbé
  const rondin = (r, l, n = 9, m = 5) => new T.CylinderGeometry(r, r, l, n, m);
  const plaque = (l, h, e, a = 5, b = 3) => new T.BoxGeometry(l, h, e, a, b, 1);
  const tronc = (l, r, p, rot, c = BOIS) => { // rondin couché, avec ses bouts clairs et ses anneaux
    const g = K.soude([M(rondin(r, l), c, [0, 0, 0]), ...[-1, 1].flatMap(s => [M(tube(r * 0.82, r * 0.82, 0.03, 12), COUPE, [0, s * l / 2, 0]), M(new T.TorusGeometry(r * 0.45, 0.02, 4, 12), '#b57a3e', [0, s * (l / 2 + 0.015), 0], [PI / 2, 0, 0])]), M(tube(r * 0.3, r * 0.4, r * 0.9, 6), BOIS2, [r * 0.9, l * 0.18, 0], [0, 0, -1.1])]);
    const o = new T.Matrix4().compose(v3(...p), new T.Quaternion().setFromEuler(new T.Euler(...rot)), v3(1, 1, 1)); g.applyMatrix4(o); return g;
  };
  const ligature = (p, r, rot = [0, 0, 0], c = CORDE) => [-0.09, 0, 0.09].map(y => { const q = new T.Quaternion().setFromEuler(new T.Euler(...rot)), d = v3(0, y, 0).applyQuaternion(q); return M(new T.TorusGeometry(r, 0.045, 5, 12), c, [p[0] + d.x, p[1] + d.y, p[2] + d.z], q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(PI / 2, 0, 0)))); });

  // ---------- un pan de mur ou de toit : l x h, posé sur y = 0, épaisseur vers +z ----------
  function pan(nom, l, h, g) {
    const [clair, fonce, motif] = MAT[nom], r = hasard(g * 7919 + 13), L = [], ton = () => nuance(clair, 0.88 + r() * 0.24), n = (a, f) => { for (let i = 0; i < a; i++) f(i); };
    const genre = K.GENRES.get(clair) || 0, m = (geo, c, p, q, s, ge) => L.push(M(geo, c, p, q, s, ge === undefined ? genre : ge));
    m(plaque(l, h, 0.12), fonce, [0, h / 2, 0], undefined, 1);
    if (motif === 'rondins') { const k = Math.max(2, Math.round(h / 0.42)), e = h / k; n(k, i => { m(rondin(e * 0.54, l * 1.02), ton(), [0, (i + 0.5) * e, 0.1], [0, 0, PI / 2]); }); }
    else if (motif === 'tiges') { const k = Math.max(3, Math.round(l / 0.27)), e = l / k; n(k, i => { const x = -l / 2 + (i + 0.5) * e; m(rondin(e * 0.52, h, 8, 4), ton(), [x, h / 2, 0.1]); m(tube(e * 0.6, e * 0.6, 0.07, 8), fonce, [x, h * (0.25 + r() * 0.5), 0.1]); }); }
    else if (motif === 'briques') { const k = Math.max(2, Math.round(h / 0.46)), e = h / k, q = Math.max(1, Math.round(l / 0.75)), w = l / q; n(k, i => n(q, j => m(dalle(w * 0.94, e * 0.9, 0.3, g + i * 9 + j, 0.95, 0.05), ton(), [-l / 2 + (j + 0.5) * w + (i % 2 ? 0.08 : -0.08), i * e + 0.02, 0.08], undefined, 1, nom === 'glace' ? 0 : 1))); }
    else if (motif === 'pierres') { const k = Math.max(2, Math.round(h / 0.6)), e = h / k, q = Math.max(1, Math.round(l / 0.75)), w = l / q; n(k, i => n(q, j => m(caillasse(1, g + i * 7 + j * 3, 1, 0.22), ton(), [-l / 2 + (j + 0.5 + (i % 2 ? 0.16 : -0.16)) * w, (i + 0.5) * e, 0.06], [0, r() * 6, 0], [w * 0.6, e * 0.6, 0.26], 1))); }
    else if (motif === 'ecailles' || motif === 'feuilles') { const k = Math.max(2, Math.round(h / 0.5)), e = h / k, q = Math.max(2, Math.round(l / 0.55)), w = l / q; n(k, i => n(q, j => { const x = -l / 2 + (j + 0.5 + (i % 2 ? 0.22 : -0.22)) * w, y = (i + 0.45) * e, z = 0.1 + (i % 2) * 0.03; if (motif === 'ecailles') { m(boule(1, 10, 6), ton(), [x, y, z], [-0.35, 0, 0], [w * 0.62, e * 0.78, 0.11]); m(tube(0.03, 0.03, e * 0.8, 4), fonce, [x, y, z + 0.1], [-0.35, 0, 0]); } else { m(cone(1, 2, 4), ton(), [x, y - e * 0.1, z + 0.02], [PI - 0.25, 0, 0], [w * 0.5, e * 0.72, 0.09]); m(tube(0.025, 0.012, e * 1.2, 4), fonce, [x, y - e * 0.12, z + 0.12], [-0.25, 0, 0]); } })); }
    else if (motif === 'brins') { const k = Math.round(l / 0.13); for (const [y, z, f] of [[0, 0.06, 1], [h * 0.42, 0.13, 0.66]]) n(k, i => m(cone(0.095, h * f * (0.95 + r() * 0.3), 4), r() < 0.3 ? fonce : ton(), [-l / 2 + (i + r()) * l / k, y + h * f * 0.42, z + r() * 0.05], [PI + (r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.25])); m(rondin(0.06, l, 6), CORDE, [0, h * 0.62, 0.2], [0, 0, PI / 2]); }
    else if (motif === 'touffes') { const k = Math.max(4, Math.round(l * h / 0.2)); n(k, i => { const a = (i * 0.618 + 0.1) % 1, b = (i + 0.5) / k, q = 0.24 + r() * 0.1; m(nom === 'neige' ? boule(1, 9, 6) : caillasse(1, i + g, 1, 0.3), ton(), [(a - 0.5) * (l - 0.2), b * (h - 0.1) + 0.05, 0.08], [0, 0, r() * 6], [q, q, 0.17], 0); }); }
    else if (motif === 'fourrure') { m(plaque(l * 0.98, h * 0.98, 0.14), clair, [0, h / 2, 0.07]); const k = Math.round(l * h * 9); n(k, i => L.push(pic(r() < 0.3 ? fonce : ton(), [((i * 0.618) % 1 - 0.5) * l * 0.94, h * (0.12 + 0.86 * (i + 0.5) / k), 0.12], [(r() - 0.5) * 0.4, -1, 0.35], 0.34, 0.075, 0.5, 4))); n(3, i => m(tube(0.03, 0.03, 0.26, 4), OS, [-l / 2 + 0.06, h * (0.2 + i * 0.3), 0.2], [0, 0, PI / 2 + 0.3], 1, 6)); }
    else if (motif === 'os') { const k = Math.max(2, Math.round(l / 0.42)), e = l / k; n(k, i => { const x = -l / 2 + (i + 0.5) * e, c = ton(); m(rondin(e * 0.28, h * 0.78, 8, 3), c, [x, h / 2, 0.12]); for (const y of [0.09, h - 0.09]) for (const s of [-1, 1]) m(boule(e * 0.29, 8, 6), c, [x + s * e * 0.2, y, 0.13]); }); }
    else if (motif === 'pois') { m(plaque(l * 0.98, h * 0.98, 0.2), clair, [0, h / 2, 0.06]); const k = Math.max(3, Math.round(l * h / 0.28)); n(k, i => { const q = 0.09 + r() * 0.1; m(boule(1, 9, 6), i % 4 ? '#fff3d6' : fonce, [((i * 0.618) % 1 - 0.5) * (l - 0.3), 0.15 + (h - 0.3) * (i + 0.5) / k, 0.16], undefined, [q, q, 0.08]); }); }
    else if (motif === 'facettes') { const k = Math.max(3, Math.round(l / 0.34)), e = l / k; n(k, i => { const q = h * (0.8 + r() * 0.25), x = -l / 2 + (i + 0.5) * e; m(tube(e * 0.5, e * 0.6, q * 0.8, 5), i % 3 ? ton() : '#d9c2ff', [x, q * 0.4, 0.12], [0, r() * 6, (r() - 0.5) * 0.12]); m(cone(e * 0.5, q * 0.25, 5), '#e6d6ff', [x, q * 0.9, 0.12], [0, r() * 6, 0]); }); }
    return K.soude(L);
  }
  // Courbe un pan droit pour l'appliquer sur une surface(u, v) -> [x, y, z].
  function courber(geo, surface, u0, u1, v0, v1, l, h) {
    const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal, a = v3(), b = v3(), c = v3(), N = v3(), e = 0.004, q = v3();
    for (let i = 0; i < p.count; i++) {
      const u = u0 + (p.getX(i) / l + 0.5) * (u1 - u0), v = v0 + p.getY(i) / h * (v1 - v0);
      a.set(...surface(u, v)); b.set(...surface(u + e, v)).sub(a).normalize(); if (v > 0.99) c.set(...surface(u, v - e)).sub(a).negate().normalize(); else c.set(...surface(u, v + e)).sub(a).normalize(); N.crossVectors(b, c).normalize();
      q.copy(a).addScaledVector(N, p.getZ(i)); p.setXYZ(i, q.x, q.y, q.z);
      q.set(0, 0, 0).addScaledVector(b, n.getX(i)).addScaledVector(c, n.getY(i)).addScaledVector(N, n.getZ(i)).normalize(); n.setXYZ(i, q.x, q.y, q.z);
    }
    return g;
  }

  // ---------- cabanes ----------
  // sol : hauteur du plancher ; rx, rz : demi-tailles ; angle : 1 = rond, plus petit = carré ; haut : murs ; bord(v) : galbe ; toit(v) : [largeur, profondeur, hauteur]
  const quart = Math.sin, CABANES = {
    rondins: { sol: 0.35, rx: 3, rz: 1.5, angle: 0.28, haut: 2.3, bord: () => 1, th: 2.3, toit: v => [1.24 - 0.5 * v, 1.32 * (1 - v) + 0.03, v] },
    ronde: { sol: 0.3, rx: 2.9, rz: 1.75, angle: 1, haut: 2.2, bord: v => 1 + 0.08 * quart(v * PI), th: 2.9, toit: v => { const k = 1.34 * (1 - v) ** 1.12 + 0.05; return [k, k, v]; } },
    tipi: { sol: 0.25, rx: 3.3, rz: 1.8, angle: 1, haut: 2.1, bord: v => 1 - 0.38 * v, th: 2.5, toit: v => { const k = 0.68 - 0.6 * v; return [k, k, v]; } },
    dome: { sol: 0.25, rx: 3.3, rz: 1.75, angle: 1, haut: 1.9, bord: v => 1 - 0.13 * v * v, th: 1.7, toit: v => { const k = 0.96 * Math.cos(v * PI / 2 * 0.94) + 0.02; return [k, k, quart(v * PI / 2)]; } },
    perchee: { sol: 1.9, rx: 2.6, rz: 1.4, angle: 0.28, haut: 1.9, bord: v => 1 - 0.06 * v, th: 2, toit: v => [1.3 * (1 - v) + 0.04, 1.4 * (1 - v) + 0.04, v] },
    pilotis: { sol: 1.45, rx: 3.05, rz: 1.45, angle: 0.28, haut: 1.9, bord: () => 1, th: 1.7, toit: v => [1.26 - 0.4 * v, 1.36 * (1 - v) + 0.03, v] },
    champignon: { sol: 0.3, rx: 2.3, rz: 1.55, angle: 1, haut: 2.3, bord: v => 1 + 0.16 * (1 - v) ** 2 - 0.1 * quart(v * PI), th: 2.5, toit: v => { const k = 1.62 * Math.cos(v * PI / 2 * 0.95) ** 0.8 + 0.03; return [k, k * 1.12, quart(v * PI / 2)]; } }
  };
  const CENTRE = -0.45; // la maison recule un peu : son devant tombe sur le bord du terrain
  // Contour du plan, parcouru à vitesse régulière : t = 0 à l'arrière gauche, 0,5 devant, 1 à l'arrière droite.
  const contours = {};
  function contour(type) {
    if (contours[type]) return contours[type];
    const f = CABANES[type], A = 1.45 * PI, pts = [], e = f.angle, pw = v => Math.sign(v) * Math.abs(v) ** e; let s = 0;
    for (let i = 0; i <= 240; i++) { const a = -A / 1 + i / 240 * 2 * A, x = pw(Math.sin(a)) * f.rx, z = pw(Math.cos(a)) * f.rz; if (i) s += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]); pts.push([x, z, s, a]); }
    // on garde le tour visible : 120 degrés de chaque côté du devant
    const lim = 0.66 * PI, d = pts.findIndex(p => p[3] >= -lim), q = pts.slice(d, pts.length - d), s0 = q[0][2], S = q.at(-1)[2] - s0;
    const at = t => { const w = s0 + t * S; let i = 1; while (i < pts.length - 1 && pts[i][2] < w) i++; const a = pts[i - 1], b = pts[i], k = (w - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    return contours[type] = { at, S, fin: pts.at(-1)[2] };
  }
  const surfMur = type => { const f = CABANES[type], c = contour(type); return (t, v) => { const [x, z] = c.at(t), k = f.bord(Math.max(0, v)); return [x * k, v * f.haut, z * k + CENTRE]; }; };
  const surfToit = type => { const f = CABANES[type], c = contour(type); return (t, v) => { const [x, z] = c.at(t), [a, b, y] = f.toit(Math.max(-0.05, Math.min(1, v))); return [x * a, y * f.th, z * b + CENTRE]; }; };
  const paves = new Map();
  function pave(genre, type, nom, i, nc, nl) { // une pièce posée, gardée en mémoire
    const cle = [genre, type, nom, i, nc, nl].join();
    if (!paves.has(cle)) {
      const a = i % nc, b = Math.floor(i / nc), f = CABANES[type], S = contour(type).S, h = genre === 'mur' ? f.haut / nl : f.th * 1.25 / nl, k = genre === 'mur' ? 1 : 1 - 0.5 * b / nl, l = S / nc * k;
      const p = nom === 'fantome' ? M(plaque(l * 0.96, h * 0.94, 0.05), '#fff3d6', [0, h / 2, 0]) : pan(nom, l, h, i % 6 + 3);
      paves.set(cle, courber(p, genre === 'mur' ? surfMur(type) : surfToit(type), a / nc, (a + 1) / nc, b / nl, (b + 1) / nl, l, h));
    }
    return paves.get(cle);
  }
  function arriere(genre, type, nom) { // le fond, qu'on devine derrière
    const cle = 'dos' + genre + type + nom;
    if (!paves.has(cle)) { const f = CABANES[type], s = genre === 'mur' ? surfMur(type) : surfToit(type), h = genre === 'mur' ? f.haut : f.th * 1.2, l = contour(type).S * 0.4; if (genre === 'toit') paves.set(cle, K.soude([0, 1, 2, 3].map(i => courber(pan(nom, l / 4, h, i + 5), s, 1 + i * 0.13, 1 + (i + 1) * 0.13, 0, 1, l / 4, h)))); else paves.set(cle, courber(M(plaque(l, h, 0.1, 10, 6), MAT[nom][1], [0, h / 2, 0], undefined, 1, K.GENRES.get(MAT[nom][0]) || 0), s, 0.99, 1.56, 0, 1, l, h)); }
    return paves.get(cle);
  }
  const deplacer = (g, x, y, z, e, ry) => { const q = g.clone(); q.applyMatrix4(new T.Matrix4().compose(v3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), v3(e || 1, e || 1, e || 1))); return q; };

  // Porte en peau, avec une main peinte.
  const porte = () => { const L = []; for (const s of [-1, 1]) L.push(M(boyau([[s * 0.72, 0, 0], [s * 0.8, 0.9, 0.05], [s * 0.6, 1.75, 0]], [0.13, 0.12, 0.1], 8, 3, 1, 4), BOIS)); L.push(M(rondin(0.12, 1.7), BOIS, [0, 1.8, 0.02], [0, 0, PI / 2]));
    L.push(M(dalle(1.2, 1.72, 0.14, 4, 0.92, 0.05), '#c98a4e', [0, 0.02, 0.05], undefined, 1, 0)); for (let i = 0; i < 7; i++) L.push(pic('#8a5226', [-0.5 + i * 0.165, 0.12, 0.12], [0, -1, 0.15], 0.24, 0.08, 0.5, 4));
    const R = '#c4552b'; L.push(M(boule(1, 10, 6), R, [0, 0.9, 0.14], undefined, [0.17, 0.19, 0.04])); for (const [x, a] of [[-0.14, 0.3], [-0.05, 0.1], [0.06, -0.1], [0.15, -0.35]]) L.push(M(K.pilule(0.035, 0.2), R, [x * 1.25, 1.16, 0.15], [0, 0, a])); L.push(M(K.pilule(0.035, 0.16), R, [0.24, 0.92, 0.15], [0, 0, -1])); L.push(...ligature([-0.66, 1.78, 0.02], 0.17), ...ligature([0.66, 1.78, 0.02], 0.17)); return L; };
  const fenetre = lum => { const L = [M(new T.TorusGeometry(0.42, 0.13, 8, 16), OS, [0, 0, 0.06], undefined, 1, 6), M(tube(0.38, 0.38, 0.06, 16), lum ? '#ffd45c' : '#4a3226', [0, 0, 0.03], [PI / 2, 0, 0])]; for (const a of [0, PI / 2]) L.push(M(rondin(0.055, 0.8, 6, 1), BOIS2, [0, 0, 0.1], [0, 0, a])); return L; };
  const DECO = {
    etendard: () => [M(rondin(0.08, 2.3, 7, 1), BOIS, [0, 1.1, 0]), M(dalle(1.25, 0.8, 0.06, 5, 1, 0.12), '#c4552b', [0.68, 1.35, 0]), M(boule(1, 10, 6), '#fff3d6', [0.62, 1.75, 0.05], undefined, [0.18, 0.18, 0.04]), M(boule(0.14, 8, 6), OS, [0, 2.3, 0])],
    crane: () => { const o = '#efe4c6', L = [M(boule(0.36, 12, 9), o, [0, 0.35, 0], undefined, [1, 0.95, 0.8]), M(dalle(0.44, 0.34, 0.34, 3, 0.9, 0.05), o, [0, -0.08, 0.08], undefined, 1, 6)]; for (const s of [-1, 1]) L.push(M(boyau([[s * 0.26, 0.5, 0], [s * 0.7, 0.55, 0], [s * 0.85, 1, 0.05]], [0.13, 0.1, 0.01], 8, 4), '#d9c9a2'), M(boule(0.1, 8, 6), ENCRE, [s * 0.15, 0.32, 0.25])); return L; },
    torche: () => [M(rondin(0.09, 1.1, 7, 1), BOIS2, [0, 0.1, 0], [0.25, 0, 0]), M(tube(0.17, 0.1, 0.25, 8), '#4a2f22', [0, 0.68, 0.14], [0.25, 0, 0]), ...ligature([0, 0.5, 0.1], 0.11)],
    fleurs: () => [M(dalle(1.15, 0.3, 0.34, 2, 1.05, 0.06), BOIS, [0, 0, 0]), ...K.herbe(-0.3, 0.25, 0, 7, 0.35, 1), ...K.herbe(0.3, 0.25, 0, 7, 0.35, 3), ...[['#ff5fa0', -0.36], ['#fff3d6', 0], ['#ffc93c', 0.36]].flatMap(([c, x]) => [...Array.from({ length: 5 }, (_, i) => M(boule(0.1, 7, 5), c, [x + Math.cos(i * 1.257) * 0.13, 0.55, 0.1 + Math.sin(i * 1.257) * 0.13])), M(boule(0.08, 7, 5), '#ffe27a', [x, 0.6, 0.1])])],
    dents: () => { const L = [M(boyau([[-1.5, 0.35, 0], [0, 0, 0.12], [1.5, 0.35, 0]], [0.05, 0.05, 0.05], 5, 6), CORDE)]; for (let i = 0; i < 11; i++) { const x = -1.35 + i * 0.27; L.push(M(cone(0.11, 0.36, 6), i % 3 === 1 ? '#e2401f' : OS, [x, 0.35 * (x / 1.5) ** 2 - 0.18, 0.12], [PI, 0, 0])); } return L; },
    totem: () => { const L = []; [[0, '#c4552b', 0.42], [0.85, '#ffc93c', 0.4], [1.65, '#3f7bff', 0.36]].forEach(([y, c, r], i) => { L.push(M(tube(r * 0.94, r, 0.82, 10), '#b8733a', [0, y + 0.41, 0], undefined, 1, 4), M(tube(r * 1.04, r * 1.04, 0.13, 10), c, [0, y + 0.78, 0])); for (const s of [-1, 1]) L.push(...K.oeil(s, 0.17, y + 0.5, r * 0.86, 0.11)); L.push(M(boyau([[-0.18, y + 0.2, r * 0.95], [0, y + 0.14, r * 1.04], [0.18, y + 0.2, r * 0.95]], [0.035, 0.05, 0.035], 5, 3), ENCRE), M(cone(0.09, 0.22, 6), c, [0, y + 0.37, r * 1.05], [1.4, 0, 0])); if (i === 2) for (const s of [-1, 1]) L.push(M(boyau([[s * 0.3, 2.2, 0], [s * 0.85, 2.35, 0], [s * 1, 2.05, 0]], [0.12, 0.16, 0.02], 6, 3, 0.4), c)); }); return L; },
    feu: () => { const L = []; for (let i = 0; i < 8; i++) L.push(M(caillasse(0.2, i + 2), i % 2 ? '#9c8d80' : '#7d7268', [Math.cos(i * 0.785) * 0.55, 0.1, Math.sin(i * 0.785) * 0.55])); for (const a of [0.3, 1.9, 3.4]) L.push(M(rondin(0.09, 0.95, 7, 1), BOIS2, [Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.12], [Math.cos(a) * 1, a, Math.sin(a) * 1])); return L; },
    hamac: () => [M(rondin(0.1, 1.7, 7, 1), BOIS, [-0.95, 0.8, 0], [0, 0, 0.12]), M(rondin(0.1, 1.7, 7, 1), BOIS, [0.95, 0.8, 0], [0, 0, -0.12]), M(boyau([[-0.95, 1.4, 0], [-0.5, 0.85, 0.06], [0, 0.65, 0.1], [0.5, 0.85, 0.06], [0.95, 1.4, 0]], [0.05, 0.36, 0.44, 0.36, 0.05], 10, 4, 0.35), '#ffc93c'), M(boyau([[-0.45, 0.93, 0.22], [0, 0.78, 0.3], [0.45, 0.93, 0.22]], [0.05, 0.06, 0.05], 5, 4), '#c4552b')]
  };
  const DECO_LIEU = f => ({ etendard: [0.25, f.haut + f.th * 0.95, CENTRE], crane: [0, f.haut + 0.12, f.rz + CENTRE + 0.4, 1.05], torche: [-1.12, 1.2, f.rz + CENTRE + 0.15], fleurs: [f.rx * 0.58, 0.35, f.rz + CENTRE + 0.18, 0.95], dents: [0, f.haut - 0.08, f.rz + CENTRE + 0.3], totem: [-f.rx - 0.75, -f.sol, 0.5], feu: [f.rx + 0.85, -f.sol, 1.15], hamac: [f.rx + 0.75, -f.sol, -0.6, 0.95] });

  const FLAMMES = [K.lueur('#ff7a1c'), K.lueur('#ffc93c')], FANTOME = new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.42, depthWrite: false }), TRACE = new T.LineBasicMaterial({ color: '#7c4522', transparent: true, opacity: 0.6 });
  function flamme(p, x, y, z, e) { const g = new T.Group(); FLAMMES.forEach((m, k) => { const q = new T.Mesh(new T.ConeGeometry(0.3 - k * 0.11, 1 - k * 0.36, 7), m); q.position.set(0, 0.4 - k * 0.1, k * 0.09); g.add(q); }); g.position.set(x, y, z); g.scale.setScalar(e); g.flamme = e; p.add(g); return g; }

  /* Une cabane à n'importe quel stade. maj(etat) ne refait que ce qui a changé ; anime(t) fait vivre le feu et le toit. */
  function cabane(type) {
    const f = CABANES[type], R = new T.Group(), haut = new T.Group(), toit = new T.Group(), flammes = [], cles = {}; let monte = 1;
    R.add(haut); haut.add(toit); haut.position.y = f.sol;
    const bloc = (dans, nom, cle, faire) => {
      if (cles[nom] && cles[nom].cle === cle) return; const o = cles[nom];
      if (o && o.m) { dans.remove(o.m); o.m.traverse(q => q.geometry && q.geometry.dispose()); }
      const l = faire(), m = l && l.length ? (l.isObject3D ? l : K.pose(l)) : null; if (m) dans.add(m); cles[nom] = { cle, m };
    };
    const ombre = (dans, nom, cle, faire) => { if (cles[nom] && cles[nom].cle === cle) return; const o = cles[nom]; if (o && o.m) { dans.remove(o.m); o.m.children[0].geometry.dispose(); o.m.geometry.dispose(); } const l = faire(); let m = null; if (l.length) { m = new T.Mesh(K.soude(l), FANTOME); m.renderOrder = 3; m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry, 35), TRACE)); dans.add(m); } cles[nom] = { cle, m }; };
    const lieuPoteau = (i, n) => { // devant d'abord, puis derrière
      const dev = Math.ceil(n / 2), av = i < dev, k = av ? i : i - dev, q = av ? dev : n - dev, x = q === 1 ? 0 : -1 + 2 * k / (q - 1), w = f.angle > 0.5 ? 0.8 : 0.93; return [x * f.rx * w, (av ? 1 : -1) * f.rz * (f.angle > 0.5 ? Math.sqrt(Math.max(0.12, 1 - (x * w) ** 2)) : 0.92) + CENTRE]; };
    const planche = (i, n) => { const l = 2 * f.rx * 1.06 / n, x = -f.rx * 1.06 + (i + 0.5) * l, k = f.angle > 0.5 ? Math.sqrt(Math.max(0.12, 1 - (x / (f.rx * 1.1)) ** 2)) : 1; return [x, l, 2 * f.rz * 1.1 * k]; };
    R.maj = e => {
      const F = e.fait, N = e.total, joue = e.etape < 5;
      bloc(R, 'poteaux', F.poteau.length + ',' + (e.etape > 0), () => F.poteau.flatMap((_, i) => { const [x, z] = lieuPoteau(i, N.poteau), h = f.sol + (e.etape > 0 ? 0.05 : 1.5); return [M(rondin(0.21, h, 9, 2), BOIS, [x, h / 2, z]), M(tube(0.17, 0.17, 0.04, 10), COUPE, [x, h + 0.01, z]), ...(h > 1 ? ligature([x, Math.min(f.sol, h) - 0.12, z], 0.24) : [])]; })
        .concat(e.etape > 0 && f.sol > 1 ? [...[-0.32, 0.32].map(s => M(rondin(0.07, f.sol + 0.75, 6, 1), BOIS2, [-1.6 + s, f.sol / 2, f.rz + CENTRE + 0.62], [-0.32, 0, 0])), ...Array.from({ length: Math.round(f.sol / 0.36) }, (_, i) => M(rondin(0.05, 0.72, 6, 1), CORDE, [-1.6, 0.24 + i * 0.36, f.rz + CENTRE + 0.9 - i * 0.12], [0, 0, PI / 2]))] : [])
        .concat(type === 'perchee' ? [M(boyau([[0.2, 0, CENTRE - 0.5], [-0.1, 2, CENTRE - 0.6], [0.3, 4.6, CENTRE - 1.7]], [0.95, 0.6, 0.5], 10, 4, 1, 4), BOIS2), ...[-1, 1].map(s => M(boyau([[s * 0.3, 0.6, CENTRE], [s * 0.9, 0.2, CENTRE + 0.5], [s * 1.5, 0, CENTRE + 0.9]], [0.4, 0.28, 0.05], 8, 3, 1, 4), BOIS2)), ...[[-2.4, 4.6, -2.6, 1.15], [2.5, 4.8, -2.6, 1.2], [0.2, 5.5, -3, 1.45], [-1.2, 5.3, -2.9, 1.15], [1.5, 5.6, -3, 1.1]].map(([x, y, z, r], i) => M(caillasse(r, i + 4, 2, 0.22), i % 2 ? '#7fae3a' : '#5f8f2f', [x, y, z], undefined, [1, 0.8, 1], 0))] : []));
      bloc(haut, 'plancher', F.planche.length + '', () => F.planche.map((_, i) => { const [x, l, p] = planche(i, N.planche); return M(dalle(l * 0.95, 0.17, p, i + 3, 0.98, 0.04), i % 2 ? '#c98a4e' : '#b8733a', [x, -0.17, CENTRE], undefined, 1, 4); }));
      ombre(R, 'poteauxF', joue && e.etape < 1 ? F.poteau.length + '' : '-', () => joue && e.etape < 1 ? Array.from({ length: N.poteau - F.poteau.length }, (_, k) => { const [x, z] = lieuPoteau(F.poteau.length + k, N.poteau), h = f.sol + 1.5; return M(rondin(0.22, h, 8, 1), '#fff', [x, h / 2, z]); }) : []);
      ombre(haut, 'plancherF', joue ? F.planche.length + '' : '-', () => joue ? Array.from({ length: N.planche - F.planche.length }, (_, k) => { const [x, l, p] = planche(F.planche.length + k, N.planche); return M(boite(l * 0.88, 0.08, p), '#fff', [x, -0.06, CENTRE]); }) : []);
      const mc = e.grilles.mur, tc = e.grilles.toit;
      bloc(haut, 'murs', F.mur.join(), () => F.mur.length ? [...F.mur.map((n, i) => pave('mur', type, n, i, ...mc)), arriere('mur', type, F.mur[0])] : []);
      ombre(haut, 'mursF', e.etape >= 1 && F.mur.length < N.mur ? F.mur.length + '' : '-', () => e.etape >= 1 ? Array.from({ length: N.mur - F.mur.length }, (_, k) => pave('mur', type, 'fantome', F.mur.length + k, ...mc)) : []);
      const z0 = f.rz * f.bord(0.4) + CENTRE + 0.14;
      bloc(haut, 'ouvertures', [F.porte.length, F.fenetre.length, e.etape >= 1, e.nuit || e.etape >= 5].join(), () => {
        const L = []; if (F.porte.length) L.push(deplacer(K.soude(porte()), 0, 0, z0 + 0.03, 1.02)); else if (e.etape >= 1) L.push(M(dalle(1.25, 1.75, 0.08, 4, 0.85, 0.05), '#3a2216', [0, 0, z0 + 0.08]));
        const s = surfMur(type); [-1, 1].forEach((d, i) => { const t = 0.5 + d * (f.angle > 0.5 ? 0.19 : 0.215), a = s(t, 0.56), b = s(t + 0.01, 0.56), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]), g = K.soude(i < F.fenetre.length ? fenetre(e.nuit || e.etape >= 5) : e.etape >= 1 ? [M(tube(0.4, 0.4, 0.08, 14), '#3a2216', [0, 0, 0.05], [PI / 2, 0, 0])] : [M(boite(0.001, 0.001, 0.001), ENCRE)]); if (e.etape >= 1 || i < F.fenetre.length) L.push(deplacer(g, a[0] + Math.sin(ry) * 0.24, a[1], a[2] + Math.cos(ry) * 0.24, 1, ry)); });
        return L; });
      bloc(toit, 'toit', F.toit.join(), () => { if (!F.toit.length) return [];
        const L = F.toit.map((n, i) => pave('toit', type, n, i, ...tc)); const fini = F.toit.length >= N.toit, y = f.th; if (fini) L.push(arriere('toit', type, F.toit.at(-1)));
        if (fini && f.angle < 0.5 && type !== 'perchee') L.push(M(rondin(0.17, 2 * f.rx * f.toit(1)[0] + 0.5), BOIS, [0, y + 0.02, CENTRE], [0, 0, PI / 2]), ...[-1, 1].flatMap(s => [M(boyau([[s * (f.rx * f.toit(1)[0] - 0.2), y - 0.4, CENTRE + 0.3], [s * f.rx * f.toit(1)[0], y + 0.7, CENTRE - 0.2]], [0.1, 0.07], 6, 2, 1, 4), BOIS2), ...ligature([s * (f.rx * f.toit(1)[0] - 0.05), y, CENTRE], 0.2, [0, 0, PI / 2])]));
        if (fini && (type === 'tipi' || type === 'ronde' || type === 'perchee')) for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; L.push(M(rondin(0.075, 1.5, 6, 1), BOIS2, [Math.cos(a) * 0.28, y + 0.35, CENTRE + Math.sin(a) * 0.28], [Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42])); }
        if (fini && type === 'tipi') L.push(...ligature([0, y - 0.05, CENTRE], 0.36));
        if (fini && type === 'dome') for (const s of [-1, 1]) L.push(M(boyau([[s * 3.45, -f.haut * 0.9, CENTRE + 1.3], [s * 3.5, 0.4, CENTRE + 1.2], [s * 2.1, 1.9, CENTRE + 0.9], [s * 0.35, 2.35, CENTRE + 0.6]], [0.27, 0.27, 0.2, 0.03], 9, 4, 1, 6), OS));
        if (fini && type === 'champignon') { const q = surfToit(type); L.push(M(boule(1, 16, 8), MAT[F.toit.at(-1)][0], [0, y - 0.12, CENTRE], undefined, [0.75, 0.3, 0.6])); for (const [t, v, r] of [[0.5, 0.35, 0.42], [0.3, 0.3, 0.34], [0.72, 0.28, 0.4], [0.4, 0.68, 0.34], [0.63, 0.64, 0.38], [0.15, 0.4, 0.3], [0.88, 0.45, 0.3]]) { const p = q(t, v); L.push(M(boule(1, 12, 8), '#fff3d6', p, undefined, [r, r * 0.55, r])); } }
        return L; });
      ombre(toit, 'toitF', e.etape >= 2 && F.toit.length < N.toit ? F.toit.length + '' : '-', () => e.etape >= 2 ? Array.from({ length: N.toit - F.toit.length }, (_, k) => pave('toit', type, 'fantome', F.toit.length + k, ...tc)) : []);
      if (!cles.deco || cles.deco.cle !== F.deco.join()) {
        for (const q of flammes) q.parent.remove(q); flammes.length = 0; const lieux = DECO_LIEU(f);
        bloc(haut, 'deco', F.deco.join(), () => F.deco.map(d => { const [x, y, z, s] = lieux[d]; return deplacer(K.soude(DECO[d]()), x, y, z, s); }));
        for (const d of F.deco) if (d === 'feu') flammes.push(flamme(haut, lieux.feu[0], lieux.feu[1] + 0.25, lieux.feu[2], 1.15)); else if (d === 'torche') flammes.push(flamme(haut, lieux.torche[0], lieux.torche[1] + 0.8, lieux.torche[2] + 0.17, 0.7));
      }
      monte = Math.min(1, e.hisse); toit.position.y = f.haut; toit.scale.y = 0.2 + 0.8 * monte; /* la charpente est à plat, les cordes la redressent */ toit.visible = e.etape >= 2;
    };
    R.anime = t => { flammes.forEach((q, i) => { q.scale.set(q.flamme * (1 + Math.sin(t * 9 + i) * 0.1), q.flamme * (1 + Math.sin(t * 13 + i * 2) * 0.2), q.flamme); }); };
    R.jette = () => { R.removeFromParent(); R.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
    R.faite = f.sol + f.haut + f.th; return R;
  }

  // ---------- objets à porter ----------
  function matiere(nom, g = 1) { // un paquet de matériau, environ 1 x 0,8
    const [c, f, , forme] = MAT[nom], L = [], ge = K.GENRES.get(c) || 0, m = (geo, k, p, r, s, q) => L.push(M(geo, k, p, r, s, q === undefined ? ge : q));
    if (forme === 'rondins') for (const [y, z] of [[0.2, -0.2], [0.2, 0.2], [0.53, 0]]) L.push(tronc(1.15, 0.2, [0, y, z], [0, 0.1 * z, PI / 2]));
    else if (forme === 'tiges') { for (const [y, z] of [[0.15, -0.28], [0.15, 0], [0.15, 0.28], [0.4, -0.14], [0.4, 0.14]]) { m(rondin(0.14, 1.25, 8, 1), y > 0.3 ? c : nuance(c, 0.9), [0, y, z], [0, 0, PI / 2]); for (const x of [-0.28, 0.3]) m(tube(0.16, 0.16, 0.07, 8), f, [x, y, z], [0, 0, PI / 2]); } L.push(M(new T.TorusGeometry(0.36, 0.05, 5, 12), CORDE, [0.02, 0.27, 0], [0, PI / 2, 0], [1.15, 0.9, 1])); }
    else if (forme === 'rocher') { m(dalle(0.95, 0.75, 0.8, g + 3, 0.7, 0.24), c, [0, 0, 0], undefined, 1, 1); m(dalle(0.4, 0.3, 0.4, g + 9, 0.8), f, [0.45, 0, 0.3], undefined, 1, 1); }
    else if (forme === 'corail') { for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.cos(a), z = Math.sin(a); m(boyau([[0, 0, 0], [x * 0.26, 0.4, z * 0.2], [x * 0.5, 0.85 + (i % 2) * 0.2, z * 0.36]], [0.17, 0.13, 0.12], 7, 3), i % 2 ? c : nuance(c, 1.12)); m(boule(0.15, 8, 6), '#ffd0c4', [x * 0.5, 0.9 + (i % 2) * 0.2, z * 0.36]); } }
    else if (forme === 'boules') { for (const [x, y, z, r] of [[-0.25, 0.3, 0, 0.36], [0.28, 0.27, 0.08, 0.32], [0, 0.6, -0.05, 0.32]]) m(nom === 'neige' ? boule(r, 12, 9) : caillasse(r, x * 9 + g, 2, 0.24), y > 0.5 ? c : nuance(c, 0.93), [x, y, z], undefined, 1, 0); if (nom === 'mousse') L.push(...K.fleurs(0, 0.75, 0, '#fff3d6', 4)); }
    else if (forme === 'feuilles') { for (let i = 0; i < 5; i++) { const z = -0.3 + i * 0.15; m(boyau([[-0.75, 0.12 + i * 0.09, z], [0, 0.25 + i * 0.1, z * 0.7], [0.8, 0.1 + i * 0.09, z * 1.4]], [0.05, 0.3, 0.02], 7, 4, 0.22), i % 2 ? c : f); } L.push(...ligature([-0.45, 0.32, 0], 0.26, [0, 0, PI / 2])); }
    else if (forme === 'coquille') { for (const [x, z, r, e] of [[-0.2, 0, 0.3, 0.8], [0.36, 0.2, -0.4, 0.55]]) { for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35; m(K.pilule(0.12 * e, 0.6 * e), i % 2 ? c : f, [x + Math.sin(a + r) * 0.34 * e, 0.12 + Math.cos(a + r) * 0.4 * e, z + 0.1], [0, 0, -a - r]); } m(boule(0.16 * e, 8, 6), f, [x, 0.1, z + 0.1]); } }
    else if (forme === 'cubes') { m(dalle(0.72, 0.42, 0.5, g, 0.95, 0.05), c, [-0.3, 0, 0.05], undefined, 1, nom === 'glace' ? 0 : 1); m(dalle(0.72, 0.42, 0.5, g + 4, 0.95, 0.05), nuance(c, 0.92), [0.46, 0, 0], [0, 0.2, 0], 1, nom === 'glace' ? 0 : 1); m(dalle(0.72, 0.42, 0.5, g + 8, 0.95, 0.05), nuance(c, 1.08), [0.06, 0.42, 0], [0, -0.15, 0], 1, nom === 'glace' ? 0 : 1); }
    else if (forme === 'gerbe') { for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.05 + (i / 26) * 0.24; m(cone(0.06, 1.35, 4), i % 3 ? c : f, [0, 0.35 + Math.cos(a) * q, Math.sin(a) * q], [Math.sin(a) * 0.2, 0, (i % 2 ? 1 : -1) * PI / 2 + Math.cos(a) * 0.2]); } L.push(...ligature([0, 0.35, 0], 0.3, [0, 0, PI / 2], '#c4552b')); }
    else if (forme === 'os') for (const [y, z, a] of [[0.16, -0.2, 0.2], [0.16, 0.2, -0.15], [0.42, 0, 0.5]]) { const x = Math.cos(a) * 0.48, w = Math.sin(a) * 0.48; m(rondin(0.12, 0.95, 8, 1), c, [0, y, z], [0, -a, PI / 2], 1, 6); for (const s of [-1, 1]) for (const u of [-1, 1]) m(boule(0.15, 8, 6), c, [s * x - Math.sin(a) * u * 0.1, y, z + s * w + Math.cos(a) * u * 0.1], undefined, 1, 6); }
    else if (forme === 'peau') { m(rondin(0.3, 1.1, 12, 2), c, [0, 0.32, 0], [0, 0, PI / 2]); for (const s of [-1, 1]) m(new T.TorusGeometry(0.16, 0.06, 5, 12), '#e8c79a', [s * 0.56, 0.32, 0], [0, PI / 2, 0], 1, 0); for (let i = 0; i < 26; i++) { const a = i * 0.9; L.push(pic(i % 3 ? c : f, [-0.48 + (i / 26) * 0.96, 0.32 + Math.cos(a) * 0.28, Math.sin(a) * 0.28], [0.3, Math.cos(a) * 0.6 - 0.4, Math.sin(a) * 0.8], 0.24, 0.08, 0.5, 4)); } for (const x of [-0.28, 0.28]) L.push(...ligature([x, 0.32, 0], 0.34, [0, 0, PI / 2])); }
    else if (forme === 'cristaux') for (const [x, z, h, a] of [[0, 0, 1.15, 0], [-0.3, 0.12, 0.75, 0.4], [0.32, 0.06, 0.85, -0.38], [0.08, 0.32, 0.55, -0.05]]) { const s = Math.sin(a), q = Math.cos(a); m(tube(0.17, 0.2, h * 0.75, 5), h > 1 ? '#c9abff' : c, [x - s * h * 0.37, h * 0.37 * q, z], [0, 0, a]); m(cone(0.17, h * 0.28, 5), '#eadcff', [x - s * h * 0.88, h * 0.88 * q, z], [0, 0, a]); }
    else if (forme === 'champi') for (const [x, z, e] of [[-0.18, 0, 1], [0.38, 0.18, 0.62]]) { m(tube(0.12 * e, 0.18 * e, 0.55 * e, 9), '#fff3d6', [x, 0.27 * e, z]); m(new T.SphereGeometry(0.46 * e, 14, 8, 0, 7, 0, 1.6), c, [x, 0.48 * e, z], undefined, [1, 0.85, 1]); for (let i = 0; i < 6; i++) { const a = i * 1.1; m(boule(0.09 * e, 7, 5), '#fff3d6', [x + Math.cos(a) * 0.32 * e, (i ? 0.72 : 0.86) * e, z + Math.sin(a) * 0.32 * e], undefined, [1, 0.6, 1]); } }
    else if (forme === 'liane') { for (let i = 0; i < 4; i++) m(new T.TorusGeometry(0.42 - (i % 2) * 0.06, 0.1, 6, 18), i % 2 ? c : f, [0, 0.12 + i * 0.14, 0], [PI / 2 + (i - 1.5) * 0.08, 0, 0]); for (const a of [0.5, 2.4, 4.4]) m(boyau([[Math.cos(a) * 0.42, 0.45, Math.sin(a) * 0.42], [Math.cos(a) * 0.62, 0.65, Math.sin(a) * 0.62], [Math.cos(a) * 0.85, 0.5, Math.sin(a) * 0.85]], [0.03, 0.14, 0.01], 5, 3, 0.35), '#a4cc4e'); }
    return L;
  }
  function objet(cat, nom) {
    if (cat === 'materiau') return matiere(nom);
    if (cat === 'planche') return [M(dalle(1.9, 0.13, 0.42, 2, 0.98, 0.05), '#c98a4e', [0, 0, 0], undefined, 1, 4), M(dalle(1.9, 0.13, 0.42, 6, 0.98, 0.05), '#b8733a', [0.1, 0.15, 0.06], [0, 0.12, 0], 1, 4)];
    if (cat === 'poteau' || cat === 'tronc') return [tronc(3.75, 0.36, [0, 0, 0], [0, 0, PI / 2]), M(caillasse(0.3, 4, 1), '#7fae3a', [-0.7, 0.3, 0.1], undefined, [1.5, 0.35, 0.8], 0)];
    if (cat === 'porte') return [deplacer(K.soude(porte()), 0, 0, 0, 0.72)];
    if (cat === 'fenetre') return [deplacer(K.soude(fenetre(false)), 0, 0.5, 0, 1)];
    if (cat === 'deco') return [deplacer(K.soude(DECO[nom]()), nom === 'dents' ? 0 : 0, nom === 'dents' ? 0.4 : nom === 'torche' ? 0.4 : 0.05, 0, { etendard: 0.6, dents: 0.6, totem: 0.55, hamac: 0.75, feu: 0.95 }[nom] || 0.95)];
    if (cat === 'banane') { const L = [M(tube(0.05, 0.07, 0.25, 6), '#7a5a1a', [0, 0.36, 0])]; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; L.push(M(boyau([[0, 0.28, 0], [Math.cos(a) * 0.3, 0.18, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62]], [0.1, 0.14, 0.02], 6, 3, 0.4), i % 2 ? '#ffd93c' : '#f7c92a')); } return L; }
    if (cat === 'mur') return [deplacer(pan('pierre', 1.5, 1.1, 4), 0, 0, 0)];
    if (cat === 'toit') return [M(cone(0.95, 0.9, 10), '#eec65a', [0, 0.6, 0]), ...Array.from({ length: 18 }, (_, i) => pic(i % 2 ? '#c79a3c' : '#eec65a', [Math.cos(i * 0.35) * 0.72, 0.4, Math.sin(i * 0.35) * 0.72], [Math.cos(i * 0.35), -0.9, Math.sin(i * 0.35)], 0.5, 0.12, 0.6, 4))];
    if (cat === 'hisse') return [M(boyau([[0, 0, 0], [0.12, 0.45, 0], [-0.1, 0.9, 0], [0, 1.4, 0]], [0.13, 0.13, 0.13, 0.13], 8, 4), CORDE), ...[0.3, 0.6, 0.9, 1.2].map(y => M(new T.TorusGeometry(0.14, 0.03, 4, 10), '#8a4a22', [0, y, 0], [1.2, 0, 0])), M(boule(0.22, 9, 7), CORDE, [0, 0, 0])];
    return [M(boite(0.5, 0.5, 0.5), '#fff')];
  }
  // Réserve de matériau : le même paquet qu'on portera, en plus gros, sur un socle.
  function source(nom, reste) {
    const L = [], r = hasard(nom.length * 7 + 3), c = MAT[nom];
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + r(), q = 0.85 + r() * 0.2; L.push(M(dalle(0.45, 0.2 + r() * 0.18, 0.4, i + 2, 0.75), i % 3 ? '#a08c78' : c[1], [Math.cos(a) * q, 0, Math.sin(a) * q], [0, a, 0], 1, 1)); }
    L.push(M(tube(0.85, 0.95, 0.12, 12), nuance(c[1], 0.8), [0, 0.05, 0]));
    const p = [[-0.42, 0.1, 0.12, 0.95, 0.2], [0.46, 0.1, 0.22, 0.92, -0.35], [0.02, 0.55, -0.22, 1.12, 0.1]]; if (reste) { const g = [1, 2, 3].map(k => K.soude(matiere(nom, k))); for (let i = 0; i < reste; i++) L.push(deplacer(g[i], ...p[i])); }
    return L;
  }

  // ---------- végétation ----------
  function arbre(type, v) {
    const L = [], r = hasard(Math.floor(v * 999) + 1);
    if (type === 'fougere' || type === 'palmier') {
      const palmier = type === 'palmier', h = palmier ? 3.3 : 2.7, cx = palmier ? (v - 0.5) * 1.3 : 0.1; if (!palmier) K.GENRES.set('#5a3a22', 4);
      L.push(M(boyau([[0, 0, 0], [cx * 0.2, h * 0.45, 0], [cx, h, 0]], [0.38, 0.23, 0.2], 9, 4, 1, 4), palmier ? '#b07a48' : '#6b4427')); for (let k = 1; k < 8; k++) { const t = k / 8; L.push(M(new T.TorusGeometry(0.3 - t * 0.07, 0.045, 5, 10), palmier ? '#8a5a30' : '#4c2f1a', [cx * (t * t * 0.9 + t * 0.1), t * h, 0], [PI / 2, 0.15, 0])); }
      const n = palmier ? 9 : 11; for (let i = 0; i < n; i++) { const a = i / n * TAU + v * 5, l = (palmier ? 1.9 : 1.7) * (0.9 + r() * 0.25), x = Math.cos(a), z = Math.sin(a), c = K.VERTS[(i + (v > 0.5)) % 3]; L.push(M(boyau([[cx, h, 0], [cx + x * l * 0.45, h + 0.5, z * l * 0.45], [cx + x * l * 0.85, h + 0.18, z * l * 0.85], [cx + x * l * 1.05, h - 0.5, z * l * 1.05]], [0.07, 0.34, 0.3, 0.02], 6, 3, 0.2), c)); L.push(M(boyau([[cx, h + 0.04, 0], [cx + x * l * 0.45, h + 0.58, z * l * 0.45], [cx + x * l * 0.85, h + 0.26, z * l * 0.85]], [0.05, 0.035, 0.01], 4, 3), '#c6dd76')); }
      if (palmier) for (let i = 0; i < 3; i++) L.push(M(boule(0.2, 9, 7), '#7c4522', [cx + Math.cos(i * 2.1) * 0.24, h - 0.18, Math.sin(i * 2.1) * 0.24 + 0.1])); else for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; L.push(M(new T.TorusGeometry(0.2, 0.05, 5, 10, 4.6), '#a4cc4e', [Math.cos(a) * 0.3 + 0.1, h + 0.42, Math.sin(a) * 0.3], [0, -a, 0])); }
      L.push(...K.herbe(0.4, 0, 0.3, 7, 0.5, v * 9), ...K.herbe(-0.4, 0, 0.2, 7, 0.45, v * 5 + 2));
    } else if (type === 'sapin') { L.push(M(tube(0.2, 0.28, 0.9, 8), BOIS2, [0, 0.4, 0])); [[0.55, 1.35, 1.5], [1.35, 1.1, 1.3], [2.1, 0.78, 1.25]].forEach(([y, w, h], i) => { L.push(M(cone(w, h, 9), i % 2 ? '#3f8a5c' : '#357a52', [0, y + h / 2, 0], [0, i * 0.4, 0], 1, 1), M(cone(w * 0.66, h * 0.62, 9), '#ffffff', [0, y + h * 0.71, 0], [0, i * 0.4, 0])); for (let k = 0; k < 9; k++) { const a = (k + 0.5) / 9 * TAU + i * 0.4; L.push(M(cone(0.16, 0.42, 5), '#ffffff', [Math.cos(a) * w * 0.5, y + h * 0.42, Math.sin(a) * w * 0.5], [PI + 0.3 * Math.sin(a), 0, -0.3 * Math.cos(a)])); } }); }
    else if (type === 'champignon') { const c = v < 0.34 ? ['#ff6fae', '#ffd0e4'] : v < 0.67 ? ['#2fd0bd', '#c8fff4'] : ['#9a7bff', '#e0d6ff'], h = 2.1; L.push(M(tour([[0, 0.5, 0.5], [0.4, 0.34, 0.34], [1.2, 0.27, 0.27, 0.06], [h, 0.34, 0.34, 0.1]], 12), '#f4e6d2'), M(tour([[h - 0.28, 1.28, 1.28], [h - 0.12, 1.42, 1.42], [h + 0.25, 1.3, 1.3], [h + 0.62, 0.95, 0.95], [h + 0.86, 0.5, 0.5], [h + 0.92, 0.02, 0.02]], 20), c[0]), M(tour([[h - 0.02, 0.3, 0.3], [h - 0.26, 1.27, 1.27]], 20), c[1])); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.25 + (i / 9) * 0.92; L.push(M(boule(1, 10, 6), c[1], [Math.cos(a) * q, h + 0.95 - q * q * 0.52, Math.sin(a) * q], undefined, [0.2, 0.09, 0.2])); } for (const [x, z, e] of [[0.55, 0.35, 0.36], [-0.5, 0.4, 0.28]]) L.push(M(tube(0.12 * e * 2, 0.16 * e * 2, e * 1.6, 7), '#f4e6d2', [x, e * 0.8, z]), M(new T.SphereGeometry(e, 12, 7, 0, 7, 0, 1.6), c[0], [x, e * 1.4, z], undefined, [1, 0.8, 1])); }
    else { K.GENRES.set('#7a5136', 4); const c = '#7a5136'; L.push(M(boyau([[0, 0, 0], [0.15, 1, 0], [-0.1, 2, 0.05], [0.25, 3, 0]], [0.42, 0.27, 0.2, 0.05], 9, 4, 1, 4), c)); for (const [y, x, z, e] of [[1.2, 1.15, 0.3, 0.13], [1.7, -1.1, 0.2, 0.12], [2.2, 0.85, -0.3, 0.09]]) { L.push(M(boyau([[0.02, y, 0], [x * 0.6, y + 0.4, z], [x, y + 1, z]], [e, e * 0.8, 0.02], 7, 3, 1, 4), c), M(boyau([[x * 0.6, y + 0.4, z], [x * 1.1, y + 0.5, z * 1.4]], [e * 0.6, 0.01], 5, 2, 1, 4), c)); } for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.3; L.push(M(boyau([[0, 0.35, 0], [Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5], [Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95]], [0.2, 0.13, 0.02], 6, 3, 1, 4), c)); } }
    return L;
  }
  // Petites touffes sans collision, propres à chaque décor.
  function touffe(decor, v) {
    if (decor === 'foret') return v ? [...K.herbe(0, 0, 0, 9, 0.55, 2), ...K.fleurs(0.15, 0.05, 0.1, '#fff3d6', 5)] : K.herbe(0, 0, 0, 11, 0.6, 1);
    if (decor === 'plage') return v ? K.agave(0, 0, 0, 0.75, 1) : [...K.herbe(0, 0, 0, 8, 0.5, 1), M(boule(0.13, 8, 6), '#ffb09a', [0.35, 0.06, 0.25], undefined, [1, 0.6, 1])];
    if (decor === 'banquise') return v ? [0, 1, 2].map(i => M(cone(0.16 - i * 0.03, 0.75 - i * 0.18, 5), i ? '#a5e2f7' : '#d2f2fd', [i * 0.22 - 0.2, 0.3 - i * 0.07, (i % 2) * 0.15], [0, i, (i - 1) * -0.25], 1, 1)) : [M(boule(0.34, 10, 7), '#ffffff', [0, 0.05, 0], undefined, [1.4, 0.55, 1]), M(boule(0.2, 8, 6), '#ffffff', [0.4, 0.04, 0.1], undefined, [1.2, 0.5, 1])];
    if (decor === 'canyon') return v ? K.buisson(0, 0, 0, 0.85, 1) : K.agave(0, 0, 0, 0.7, 3);
    return v ? [0, 1, 2].flatMap(i => [M(tube(0.05, 0.07, 0.3 + i * 0.12, 6), '#f4e6d2', [i * 0.24 - 0.24, 0.15 + i * 0.05, (i % 2) * 0.16]), M(new T.SphereGeometry(0.17, 9, 6, 0, 7, 0, 1.6), i % 2 ? '#2fd0bd' : '#ff6fae', [i * 0.24 - 0.24, 0.28 + i * 0.11, (i % 2) * 0.16])]) : [0, 1, 2].map(i => M(cone(0.13, 0.6 - i * 0.12, 5), i % 2 ? '#c9abff' : '#8fd8ff', [i * 0.2 - 0.2, 0.22, (i % 2) * 0.14], [0, i, (1 - i) * 0.3]));
  }
  const ROCS = { foret: ['#a59c92', '#8d9a5a'], plage: ['#c9a27a', '#e6c894'], banquise: ['#b9dcec', '#ffffff'], canyon: ['#a9532e', '#cb8650'], grotte: ['#7d72a0', '#a598c8'] };
  const roc = (decor, r, h, g) => [M(dalle(r * 1.5, h, r * 1.3, g, 0.72, 0.22), ROCS[decor], [0, 0, 0], undefined, 1, 1), M(dalle(r * 0.8, h * 0.55, r * 0.8, g + 5, 0.75, 0.2), [nuance(ROCS[decor][0], 0.9), ROCS[decor][1]], [r * 0.75, 0, r * 0.4], [0, 0.6, 0], 1, 1)];

  // ---------- bêtes chapardeuses ----------
  function bete(type) {
    if (type === 'raptor') { const g = K.bete('raptor', { finesse: 0.6 }); g.scale.setScalar(0.75); const a = g.anime; return Object.assign(g, { maj: (dt, v) => a(dt, { v: v ? 1.4 : 0, gueule: v ? 0.4 : 0 }), dos: 1.5 }); }
    const R = new T.Group(), corps = new T.Group(), pattes = []; R.add(corps); let p = 0, L = [];
    const patte = (x, z, h, r, c, pied) => { const q = new T.Group(); q.position.set(x, h, z); q.add(K.pose([M(tube(r, r, h, 7), c, [0, -h / 2, 0]), M(boule(1, 8, 6), pied || c, [0, -h + 0.05, 0.1], undefined, [r * 1.9, 0.07, r * 2.6])], { trait: K.TRAIT_FIN })); R.add(q); pattes.push(q); };
    if (type === 'dodo') { L = [M(boule(0.62, 14, 10), '#7f9db0', [0, 0.95, -0.1], undefined, [0.95, 0.9, 1.15]), M(boule(0.42, 12, 8), '#dfe8ea', [0, 0.82, 0.28], undefined, [0.95, 1, 0.8]), M(boyau([[0, 1.1, 0.35], [0, 1.5, 0.6], [0, 1.8, 0.55]], [0.3, 0.2, 0.26], 10, 3), '#7f9db0'), M(boule(0.33, 12, 9), '#7f9db0', [0, 1.88, 0.6]), M(boyau([[0, 1.86, 0.8], [0, 1.84, 1.15], [0, 1.62, 1.34]], [0.2, 0.17, 0.04], 9, 3), '#ffb63c'), ...K.oeil(-1, 0.18, 2, 0.8, 0.14), ...K.oeil(1, 0.18, 2, 0.8, 0.14)]; for (let i = 0; i < 6; i++) L.push(pic(i % 2 ? '#fff3d6' : '#c9d8de', [(i - 2.5) * 0.09, 1.25, -0.7], [(i - 2.5) * 0.2, 0.8, -0.8], 0.5, 0.12)); for (const s of [-1, 1]) { L.push(M(boule(1, 10, 7), '#64839a', [s * 0.6, 1, -0.1], [0.3, 0, s * 0.3], [0.13, 0.32, 0.42])); patte(s * 0.24, 0, 0.45, 0.07, '#ffa42c'); } }
    else if (type === 'crabe') { const c = '#f0553a'; L = [M(boule(0.6, 14, 9), c, [0, 0.5, 0], undefined, [1.2, 0.62, 0.95]), M(boule(0.5, 12, 8), '#ffc9a0', [0, 0.36, 0.2], undefined, [1.1, 0.5, 0.9])]; for (const s of [-1, 1]) { L.push(M(tube(0.05, 0.05, 0.4, 6), c, [s * 0.22, 0.95, 0.3]), ...K.oeil(s, 0.22, 1.18, 0.32, 0.17), M(boyau([[s * 0.65, 0.5, 0.2], [s * 1, 0.6, 0.5], [s * 0.85, 0.95, 0.75]], [0.12, 0.12, 0.12], 7, 3), c), M(boule(0.3, 10, 8), c, [s * 0.82, 1.15, 0.8], undefined, [0.85, 1.05, 0.6]), M(cone(0.13, 0.4, 6), '#ffe2c4', [s * 0.72, 1.5, 0.82], [0, 0, s * 0.3]), M(cone(0.11, 0.32, 6), '#ffe2c4', [s * 1, 1.45, 0.82], [0, 0, -s * 0.35])); for (const z of [-0.3, 0, 0.3]) patte(s * 0.72, z, 0.4, 0.06, '#c93c28'); } }
    else if (type === 'pingouin') { L = [M(tour([[0.08, 0.3, 0.3], [0.3, 0.52, 0.48], [0.8, 0.5, 0.46], [1.25, 0.36, 0.34], [1.55, 0.36, 0.35], [1.8, 0.22, 0.22], [1.88, 0.02, 0.02]], 16), '#2f4a68'), M(boule(1, 12, 9), '#ffffff', [0, 0.72, 0.18], undefined, [0.4, 0.58, 0.36]), M(cone(0.14, 0.4, 7), '#ffa42c', [0, 1.4, 0.5], [PI / 2, 0, 0]), ...K.oeil(-1, 0.16, 1.58, 0.27, 0.13), ...K.oeil(1, 0.16, 1.58, 0.27, 0.13)]; for (const s of [-1, 1]) { L.push(M(boyau([[s * 0.42, 1.15, 0], [s * 0.68, 0.8, 0], [s * 0.78, 0.45, 0.05]], [0.12, 0.17, 0.03], 7, 3, 0.4), '#243a54')); patte(s * 0.22, 0.12, 0.2, 0.09, '#ffa42c'); } }
    else { const c = '#57b85a'; L = [M(boule(0.62, 14, 10), c, [0, 0.55, 0], [0.15, 0, 0], [1.05, 0.75, 1.05]), M(boule(0.5, 12, 8), '#d8f0a0', [0, 0.42, 0.2], undefined, [1, 0.62, 0.95]), M(boyau([[-0.36, 0.62, 0.55], [0, 0.5, 0.72], [0.36, 0.62, 0.55]], [0.03, 0.04, 0.03], 5, 4), ENCRE)]; for (const s of [-1, 1]) L.push(M(boule(0.24, 10, 8), c, [s * 0.3, 1, 0.3]), ...K.oeil(s, 0.3, 1.05, 0.4, 0.18), M(boule(0.3, 10, 7), '#3f9a48', [s * 0.6, 0.35, -0.25], undefined, [0.6, 0.9, 1.2]), M(boule(1, 8, 5), '#ffa42c', [s * 0.72, 0.05, 0.25], undefined, [0.26, 0.06, 0.32])); for (const [x, z] of [[0.2, -0.3], [-0.25, -0.2], [0, -0.05]]) L.push(M(boule(0.11, 7, 5), '#3f9a48', [x, 0.98, z], undefined, [1, 0.5, 1])); }
    corps.add(K.pose(L));
    R.maj = (dt, v) => { p += dt * (v ? 15 : 0); const s = v ? Math.abs(Math.sin(p)) : 0; corps.position.y = s * (type === 'grenouille' ? 0.55 : 0.1); corps.rotation.z = type === 'pingouin' && v ? Math.sin(p) * 0.16 : 0; pattes.forEach((q, i) => { q.rotation.x = v ? Math.sin(p + (i % 2 ^ (i > 2) ? 0 : PI)) * 0.7 : 0; }); }; R.dos = type === 'crabe' ? 1.3 : 2.2; return R;
  }

  racine.Formes = { MAT, pan, cabane, CABANES, objet, source, arbre, touffe, roc, ROCS, bete, tronc, ligature, rondin, flamme, FLAMMES, DECO, BOIS, BOIS2, COUPE, CORDE, ENCRE, OS };
})(typeof JEU !== 'undefined' ? JEU : window);
