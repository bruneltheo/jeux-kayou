/* La forêt : tirée d'une graine, la même sur l'ordinateur et sur le téléphone. Sert aussi à dessiner la carte.
   Ne dépend de rien. Unités : celles du jeu, x vers la droite, z vers le bas de l'écran. */
const Carte = (() => {
  const TAU = Math.PI * 2, DX = 31, DZ = 29, borne = (v, a, b) => v < a ? a : v > b ? b : v;
  const TAILLES = { courte: [5, 3], normale: [7, 4], longue: [9, 4] };
  function hasardDe(g) { let a = (g >>> 0) || 1; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.entre = (x, y) => x + f() * (y - x); f.un = l => l[f() * l.length | 0]; f.melange = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = f() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }; return f; }

  function creer(graine, { nb = 1, taille = 'normale' } = {}) {
    const R = hasardDe(graine), [COLS, RANGS] = TAILLES[taille] || TAILLES.normale, noeuds = [], aretes = [];
    const X = c => (c - (COLS - 1) / 2) * DX, Z = r => (r - (RANGS - 1) / 2) * DZ, id = (c, r) => c * RANGS + r;
    for (let c = 0; c < COLS; c++) for (let r = 0; r < RANGS; r++) noeuds.push({ i: noeuds.length, c, r, x: X(c) + R.entre(-5, 5), z: Z(r) + R.entre(-4.5, 4.5), rayon: R.entre(7, 9.5), f1: R() * TAU, f2: R() * TAU, v: [] });
    const relie = (a, b, o) => { const e = { a, b, larg: R.entre(3.1, 4.1), ...o }; aretes.push(e); noeuds[a].v.push([b, e]); noeuds[b].v.push([a, e]); return e; };
    /* deux rives : un arbre de chemins sur chacune, puis des ponts entre les deux */
    const kR = Math.floor((COLS - 1) / 2);
    for (const [c0, c1] of [[0, kR], [kR + 1, COLS - 1]]) {
      const parent = {}, tete = i => parent[i] === undefined ? i : tete(parent[i]), poss = [];
      for (let c = c0; c <= c1; c++) for (let r = 0; r < RANGS; r++) { if (c < c1) poss.push([id(c, r), id(c + 1, r)]); if (r < RANGS - 1) poss.push([id(c, r), id(c, r + 1)]); }
      for (const [a, b] of R.melange(poss)) { const x = tete(a), y = tete(b); if (x !== y) { parent[x] = y; relie(a, b); } else if (R() < 0.22) relie(a, b); }
    }
    const rangsPonts = R.melange(Array.from({ length: RANGS }, (_, r) => r)).slice(0, RANGS > 3 ? 3 : 2), ponts = [];
    rangsPonts.forEach((r, k) => { const e = relie(id(kR, r), id(kR + 1, r), { pont: true, larg: 3.2 }); ponts.push({ i: k, e, casse: k > 0 }); });
    /* la grotte à gauche, le village à droite */
    const g0 = noeuds[id(0, R() * RANGS | 0)], v0 = noeuds[id(COLS - 1, R() * RANGS | 0)];
    const ajoute = (o) => { const n = { i: noeuds.length, f1: R() * TAU, f2: R() * TAU, v: [], ...o }; noeuds.push(n); return n; };
    const grotte = ajoute({ c: -1, r: g0.r, x: g0.x - 24, z: g0.z + R.entre(-3, 3), rayon: 6.4, role: 'grotte' }), village = ajoute({ c: COLS, r: v0.r, x: v0.x + 28, z: v0.z + R.entre(-3, 3), rayon: 10.5, role: 'village' });
    relie(grotte.i, g0.i, { larg: 2.9 }); relie(v0.i, village.i, { larg: 4 }); g0.role = 'entree'; v0.role = 'antre'; v0.rayon = 11.5;
    /* le tracé de chaque chemin */
    for (const e of aretes) { const a = noeuds[e.a], b = noeuds[e.b], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), o = e.pont ? 0 : R.entre(-6.5, 6.5), mx = (a.x + b.x) / 2 - dz / l * o, mz = (a.z + b.z) / 2 + dx / l * o; e.p = Array.from({ length: 15 }, (_, k) => { const t = k / 14, u = 1 - t; return { x: u * u * a.x + 2 * u * t * mx + t * t * b.x, z: u * u * a.z + 2 * u * t * mz + t * t * b.z }; }); }
    /* la rivière passe au milieu, entre les deux rives */
    const xR = (X(kR) + X(kR + 1)) / 2, dR = R() * TAU, riviere = z => xR + Math.sin(z * 0.055 + dR) * 3.4 + Math.sin(z * 0.13 + dR * 2) * 1.1;
    for (const p of ponts) { const m = p.e.p.reduce((s, q) => Math.abs(q.x - riviere(q.z)) < Math.abs(s.x - riviere(s.z)) ? q : s); p.x = riviere(m.z); p.z = m.z; const k = p.e.p.indexOf(m), q = p.e.p[Math.min(14, k + 1)], s = p.e.p[Math.max(0, k - 1)]; p.a = Math.atan2(q.z - s.z, q.x - s.x); }
    /* le champ : au-dessus de 0 on marche, en dessous c'est la forêt. Une case par unité. */
    const minX = grotte.x - 22, maxX = village.x + 24, minZ = Z(0) - 24, maxZ = Z(RANGS - 1) + 24, L = Math.ceil(maxX - minX), H = Math.ceil(maxZ - minZ), champ = new Float32Array(L * H).fill(-9);
    const pose = (x0, x1, z0, z1, f) => { for (let k = Math.max(0, Math.floor(z0 - minZ)); k <= Math.min(H - 1, Math.ceil(z1 - minZ)); k++) for (let i = Math.max(0, Math.floor(x0 - minX)); i <= Math.min(L - 1, Math.ceil(x1 - minX)); i++) { const v = f(i + minX, k + minZ); if (v > champ[k * L + i]) champ[k * L + i] = v; } };
    for (const n of noeuds) pose(n.x - n.rayon - 11, n.x + n.rayon + 11, n.z - n.rayon - 11, n.z + n.rayon + 11, (x, z) => { const a = Math.atan2(z - n.z, x - n.x); return n.rayon * (1 + Math.sin(a * 3 + n.f1) * 0.09 + Math.sin(a * 5 + n.f2) * 0.05) - Math.hypot(x - n.x, z - n.z); });
    for (const e of aretes) for (let k = 0; k < 14; k++) { const a = e.p[k], b = e.p[k + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; pose(Math.min(a.x, b.x) - 13, Math.max(a.x, b.x) + 13, Math.min(a.z, b.z) - 13, Math.max(a.z, b.z) + 13, (x, z) => { const t = borne(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1); return e.larg - Math.hypot(x - a.x - dx * t, z - a.z - dz * t); }); }
    const C = { graine, nb, taille, noeuds, aretes, ponts, grotte, village, antre: v0, entree: g0, riviere, minX, maxX, minZ, maxZ, L, H, champ };
    C.sol = (x, z) => { const u = borne(x - minX, 0, L - 1.001), v = borne(z - minZ, 0, H - 1.001), i = u | 0, k = v | 0, a = u - i, b = v - k, o = k * L + i; return (champ[o] * (1 - a) + champ[o + 1] * a) * (1 - b) + (champ[o + L] * (1 - a) + champ[o + L + 1] * a) * b; };
    C.pente = (x, z) => { const gx = C.sol(x + 0.6, z) - C.sol(x - 0.6, z), gz = C.sol(x, z + 0.6) - C.sol(x, z - 0.6), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; };
    /* distances en nombre de chemins depuis la grotte, et trajet le plus court */
    const largeur = d0 => { const d = noeuds.map(() => 99), f = [d0]; d[d0] = 0; while (f.length) { const i = f.shift(); for (const [j] of noeuds[i].v) if (d[j] > 90) { d[j] = d[i] + 1; f.push(j); } } return d; }, dG = largeur(grotte.i), dV = largeur(village.i), total = dG[village.i];
    noeuds.forEach(n => { n.dG = dG[n.i]; n.dV = dV[n.i]; n.ecart = dG[n.i] + dV[n.i] - total; n.avance = borne((n.x - grotte.x) / (village.x - grotte.x), 0, 1); });
    /* les camps : trois feux à allumer, jamais loin du trajet */
    const libres = new Set(noeuds.filter(n => !n.role)), camps = []; for (const t of COLS > 5 ? [0.27, 0.52, 0.76] : [0.32, 0.68]) { const l = [...libres].sort((a, b) => (Math.abs(a.avance - t) * 9 + Math.max(0, a.ecart) * 0.5 + a.f1 * 0.06) - (Math.abs(b.avance - t) * 9 + Math.max(0, b.ecart) * 0.5 + b.f1 * 0.06)), n = l[0]; if (!n) break; n.role = 'camp'; libres.delete(n); camps.push({ i: camps.length, n: n.i, x: n.x, z: n.z }); }
    /* les armes : de la plus simple à la plus forte en s'éloignant ; les culs-de-sac d'abord */
    const pres = (n, r0, r1) => { for (let k = 0; k < 30; k++) { const a = R() * TAU, r = R.entre(r0, r1), x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; if (C.sol(x, z) > 1.3) return { x, z }; } return { x: n.x, z: n.z }; };
    const SUITE = ['Branche', 'Lance', 'Lance-pierre', 'Hache', 'Boomerang', 'Arc', 'Arbalète', 'Crache-feu'], nbC = Math.min(12, 4 + nb), coffres = [], candidats = [...libres].filter(n => n.dG > 1).sort((a, b) => (a.v.length - b.v.length) + (a.f2 - b.f2) * 0.2);
    let choisis = candidats.slice(0, nbC - 1); while (choisis.length < nbC - 1) choisis.push(R.un(candidats)); choisis = [g0, ...choisis].sort((a, b) => a.dG - b.dG || a.i - b.i);
    choisis.forEach((n, k) => { n.coffre = true; const p = pres(n, 1.5, n.rayon - 2.6), rang = Math.min(7, Math.round(k * 7.4 / Math.max(1, nbC - 1))); coffres.push({ i: k, n: n.i, ...p, a: R() * TAU, arme: SUITE[rang] }); });
    /* les bêtes : gardiennes des clairières et rondes sur les chemins */
    const meutes = [], F = 0.72 + nb * 0.2, q = (a, b) => Math.max(1, Math.round(R.entre(a, b) * F));
    for (const n of noeuds) { if (n.role && n.role !== 'antre') continue; if (n === v0) { meutes.push({ type: 'rex', nb: 1, n: n.i, x: n.x, z: n.z, dort: false, ronde: [n.i] }); continue; } const v = n.avance + R.entre(-0.1, 0.1), t = v < 0.24 ? R.un(['compso', 'compso', 'sanglier']) : v < 0.45 ? R.un(['compso', 'raptor', 'sanglier', 'micro']) : v < 0.7 ? R.un(['raptor', 'raptor', 'sanglier', 'micro', 'trice']) : R.un(['raptor', 'raptor', 'trice', 'micro', 'sanglier']); if (!n.coffre && R() < 0.12) continue; const nbB = { compso: q(2.5, 4), raptor: q(1.5 + v, 2.6 + v), sanglier: q(1, 2), micro: q(2.5, 4), trice: Math.max(1, Math.round(F * 0.8)) }[t]; const p = pres(n, 0, n.rayon * 0.45); meutes.push({ type: t, nb: nbB, n: n.i, ...p, dort: t !== 'micro' && R() < 0.45 }); }
    const longs = aretes.map((e, i) => i).filter(i => { const e = aretes[i]; return !e.pont && !noeuds[e.a].role && !noeuds[e.b].role && noeuds[e.a].avance > 0.22; }); for (const i of R.melange(longs).slice(0, Math.round(longs.length * 0.22))) { const e = aretes[i], m = e.p[7]; meutes.push({ type: noeuds[e.a].avance > 0.5 ? 'raptor' : 'compso', nb: q(1, 2), x: m.x, z: m.z, dort: false, arete: i }); }
    meutes.forEach((m, i) => m.i = i);
    /* le matos à récolter, au bord des clairières et des chemins */
    const recoltes = [], bord = (x, z) => { for (let k = 0; k < 40 && C.sol(x, z) > 1.5; k++) { const [gx, gz] = C.pente(x, z); x -= gx * 0.35; z -= gz * 0.35; } return { x, z }; }, dis = (x, z, d) => recoltes.some(o => Math.hypot(o.x - x, o.z - z) < d) || coffres.some(o => Math.hypot(o.x - x, o.z - z) < 2.6);
    const seme = (n, types) => { for (const t of types) for (let k = 0; k < 8; k++) { const a = R() * TAU, p = bord(n.x + Math.cos(a) * n.rayon * 0.72, n.z + Math.sin(a) * n.rayon * 0.72); if (C.sol(p.x, p.z) < 0.8 || dis(p.x, p.z, 3)) continue; recoltes.push({ i: recoltes.length, type: t, ...p, a: R() * TAU }); break; } };
    for (const n of noeuds) { if (n.role === 'grotte' || n.role === 'village') continue; if (n.role === 'entree') { seme(n, ['bois', 'bois', 'silex', 'baies']); continue; } if (n.role === 'camp') { seme(n, ['bois', 'bois', 'silex', 'baies']); continue; } seme(n, R.melange(['bois', 'bois', 'silex', 'silex', 'baies', 'resine', 'bois', 'silex']).slice(0, 3 + (R() < 0.5 ? 1 : 0))); }
    for (const e of aretes) if (!e.pont && R() < 0.45) { const m = e.p[4 + (R() * 7 | 0)], s = R() < 0.5 ? 1 : -1, p = bord(m.x + s * 1.2, m.z + s * 1.2); if (C.sol(p.x, p.z) > 0.8 && !dis(p.x, p.z, 3)) recoltes.push({ i: recoltes.length, type: R.un(['bois', 'silex', 'baies', 'resine']), ...p, a: R() * TAU }); }
    /* les hautes herbes, pour se cacher */
    const herbes = []; for (const n of noeuds) { if (n.role === 'grotte' || n.role === 'village' || n.role === 'camp') continue; for (let k = 0; k < 2; k++) if (R() < 0.72) { const p = pres(n, n.rayon * 0.4, n.rayon * 0.85); if (!coffres.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 3.2)) herbes.push({ x: p.x, z: p.z, r: R.entre(2, 2.9) }); } }
    for (const e of aretes) if (!e.pont && R() < 0.3) { const m = e.p[7]; herbes.push({ x: m.x, z: m.z, r: R.entre(1.8, 2.4) }); }
    return Object.assign(C, { camps, coffres, meutes, recoltes, herbes, total });
  }

  /* ---------- La carte dessinée sur une peau ---------- */
  const ENCRE = '#2a1710', TERRE = '#c4552b';
  /* place la carte dans un cadre : renvoie { e, x(x), y(z) } */
  const cadre = (C, x, y, l, h) => { const w = C.maxX - C.minX - 26, k = C.maxZ - C.minZ - 26, e = Math.min(l / w, h / k), ox = x + (l - w * e) / 2 - (C.minX + 13) * e, oy = y + (h - k * e) / 2 - (C.minZ + 13) * e; return { e, x: v => ox + v * e, y: v => oy + v * e }; };
  function empreinte(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + r * 0.35, r * 0.5, r * 0.42, 0, 0, TAU); g.fill(); for (const [a, l] of [[-0.62, 0.95], [0, 1.15], [0.62, 0.95]]) { g.beginPath(); g.ellipse(x + Math.sin(a) * r * 0.72, y - Math.cos(a) * r * 0.45 * l, r * 0.17, r * 0.42, a, 0, TAU); g.fill(); } }
  /* etat : { ouverts, camps, ponts : listes de numéros ; joueurs : [{x, z, a, c, moi}] ; t : secondes, texte : police } */
  function dessiner(g, C, v, etat = {}) {
    const T = v.e, ouverts = etat.ouverts || [], allumes = etat.camps || [], repares = etat.ponts || [], P = Math.max(1, T / 5); g.save(); g.lineCap = g.lineJoin = 'round';
    const trace = (pts, l, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(v.x(p.x), v.y(p.z)) : g.moveTo(v.x(p.x), v.y(p.z))); g.strokeStyle = c; g.lineWidth = l; g.stroke(); }, rond = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    /* petits arbres dans la forêt */
    const R = hasardDe(C.graine + 5); g.strokeStyle = 'rgba(74,92,40,.55)'; g.lineWidth = Math.max(1, T * 0.3); for (let k = 0; k < 520; k++) { const x = R.entre(C.minX + 14, C.maxX - 14), z = R.entre(C.minZ + 14, C.maxZ - 14); if (C.sol(x, z) > -2.4 || Math.abs(x - C.riviere(z)) < 4) continue; const X = v.x(x), Y = v.y(z), h = T * 1.5; g.beginPath(); g.moveTo(X - h * 0.6, Y); g.lineTo(X, Y - h * 1.5); g.lineTo(X + h * 0.6, Y); g.moveTo(X, Y); g.lineTo(X, Y + h * 0.4); g.stroke(); }
    const eau = []; for (let z = C.minZ + 13; z <= C.maxZ - 13; z += 3) eau.push({ x: C.riviere(z), z }); trace(eau, T * 5.2, '#3f6f80'); trace(eau, T * 3.9, '#78b3bd');
    for (const [d, c] of [[2.2, '#7a5230'], [0, '#e9cf98']]) { for (const e of C.aretes) trace(e.p, (e.larg * 1.25 + d * 0.8) * T, c); for (const n of C.noeuds) rond(v.x(n.x), v.y(n.z), (n.rayon * 0.82 + d * 0.45) * T, c); }
    for (const p of C.ponts) { const ok = !p.casse || repares.includes(p.i), X = v.x(p.x), Y = v.y(p.z); g.save(); g.translate(X, Y); g.rotate(p.a); g.fillStyle = ENCRE; g.fillRect(-4.2 * T, -2.7 * T, 8.4 * T, 5.4 * T); g.fillStyle = ok ? '#b8763c' : '#8d6a4c'; for (let k = 0; k < 6; k++) { if (!ok && (k === 2 || k === 3)) { g.fillStyle = '#78b3bd'; g.fillRect((-4.2 + k * 1.4) * T, -2.7 * T, 1.4 * T, 5.4 * T); g.fillStyle = '#8d6a4c'; continue; } g.fillRect((-4 + k * 1.4) * T, -2.4 * T, 1.1 * T, 4.8 * T); } g.restore(); if (!ok) { g.strokeStyle = '#e2401f'; g.lineWidth = T * 0.9; g.beginPath(); g.moveTo(X - T * 2, Y - T * 2); g.lineTo(X + T * 2, Y + T * 2); g.moveTo(X + T * 2, Y - T * 2); g.lineTo(X - T * 2, Y + T * 2); g.stroke(); } }
    if (!etat.leger) for (const o of C.recoltes) { const X = v.x(o.x), Y = v.y(o.z), r = T * 1.05; rond(X, Y, r + T * 0.35, ENCRE); rond(X, Y, r, { bois: '#a5622f', silex: '#9aa3a8', baies: '#d8436b', resine: '#ffb02e' }[o.type]); }
    /* les bêtes : une empreinte rouge, plus grosse si c'est plus dangereux */
    for (const m of C.meutes) empreinte(g, v.x(m.x), v.y(m.z), T * ({ rex: 7, trice: 4.4, raptor: 3.6, sanglier: 3.2, micro: 2.8, compso: 2.5 }[m.type]), m.type === 'rex' ? '#b3140f' : '#c8341f');
    /* les camps */
    for (const c of C.camps) { const X = v.x(c.x), Y = v.y(c.z), r = T * 3.3, on = allumes.includes(c.i); rond(X, Y, r * 1.12, ENCRE); rond(X, Y, r * 0.94, on ? '#ffc93c' : '#fff3d6'); g.fillStyle = on ? '#e2401f' : '#7a5230'; g.beginPath(); g.moveTo(X, Y - r * 0.75); g.quadraticCurveTo(X + r * 0.75, Y, X + r * 0.42, Y + r * 0.45); g.quadraticCurveTo(X, Y + r * 0.8, X - r * 0.42, Y + r * 0.45); g.quadraticCurveTo(X - r * 0.7, Y, X, Y - r * 0.75); g.fill(); }
    /* les coffres : ouverts, ils sont barrés */
    for (const c of C.coffres) { const X = v.x(c.x), Y = v.y(c.z), r = T * 2.7, o = ouverts.includes(c.i); g.globalAlpha = o ? 0.45 : 1; g.fillStyle = ENCRE; g.fillRect(X - r * 1.15, Y - r * 0.95, r * 2.3, r * 1.9); g.fillStyle = o ? '#8d6a4c' : '#ffc93c'; g.fillRect(X - r * 0.92, Y - r * 0.72, r * 1.84, r * 0.6); g.fillRect(X - r * 0.92, Y + r * 0.04, r * 1.84, r * 0.68); rond(X, Y, r * 0.26, ENCRE); g.globalAlpha = 1; }
    /* la grotte et le village */
    { const X = v.x(C.grotte.x), Y = v.y(C.grotte.z), r = T * 6; g.fillStyle = ENCRE; g.beginPath(); g.arc(X, Y, r * 1.1, Math.PI, 0); g.lineTo(X + r * 1.1, Y + r * 0.75); g.lineTo(X - r * 1.1, Y + r * 0.75); g.fill(); g.fillStyle = '#8f7a68'; g.beginPath(); g.arc(X, Y, r * 0.94, Math.PI, 0); g.lineTo(X + r * 0.94, Y + r * 0.6); g.lineTo(X - r * 0.94, Y + r * 0.6); g.fill(); g.fillStyle = ENCRE; g.beginPath(); g.arc(X, Y + r * 0.1, r * 0.48, Math.PI, 0); g.lineTo(X + r * 0.48, Y + r * 0.6); g.lineTo(X - r * 0.48, Y + r * 0.6); g.fill(); }
    for (const [dx, dz, k] of [[-3.6, 1.6, 0.8], [3.6, 1.6, 0.8], [0, -0.6, 1.15]]) { const X = v.x(C.village.x + dx), Y = v.y(C.village.z + dz), r = T * 4.8 * k; g.fillStyle = ENCRE; g.beginPath(); g.moveTo(X, Y - r * 1.25); g.lineTo(X + r * 1.05, Y + r * 0.85); g.lineTo(X - r * 1.05, Y + r * 0.85); g.fill(); g.fillStyle = TERRE; g.beginPath(); g.moveTo(X, Y - r * 0.95); g.lineTo(X + r * 0.8, Y + r * 0.68); g.lineTo(X - r * 0.8, Y + r * 0.68); g.fill(); g.fillStyle = '#ffc93c'; g.beginPath(); g.moveTo(X, Y - r * 0.05); g.lineTo(X + r * 0.27, Y + r * 0.68); g.lineTo(X - r * 0.27, Y + r * 0.68); g.fill(); }
    g.restore(); dessus(g, v, etat);
  }
  /* ce qui bouge : les joueurs et l'endroit montré */
  function dessus(g, v, etat) {
    const T = v.e, P = Math.max(1, T / 5), rond = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }; g.save(); g.lineCap = g.lineJoin = 'round';
    if (etat.montre) { const X = v.x(etat.montre[0]), Y = v.y(etat.montre[1]), r = T * (4 + Math.sin((etat.t || 0) * 7) * 1.2); g.strokeStyle = '#3f7bff'; g.lineWidth = T; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.stroke(); }
    for (const j of (etat.joueurs || []).slice().sort((a, b) => (a.moi ? 1 : 0) - (b.moi ? 1 : 0))) { const X = v.x(j.x), Y = v.y(j.z), r = Math.max(5 * Math.min(P, 1.6), T * 2.3) * (j.moi ? 1.25 : 1); if (j.moi) { g.globalAlpha = 0.4; rond(X, Y, r * (1.8 + Math.sin((etat.t || 0) * 4) * 0.35), j.c); g.globalAlpha = 1; } if (j.a !== undefined) { g.save(); g.translate(X, Y); g.rotate(-j.a + Math.PI); g.fillStyle = ENCRE; g.beginPath(); g.moveTo(0, -r * 2.1); g.lineTo(r * 0.95, -r * 0.6); g.lineTo(-r * 0.95, -r * 0.6); g.fill(); g.restore(); } rond(X, Y, r * 1.2, ENCRE); rond(X, Y, r * 0.9, j.c); }
    g.restore();
  }
  /* la peau tendue derrière la carte */
  function peau(g, x, y, l, h, graine = 1) { const R = hasardDe(graine), pts = [], n = 44; for (let k = 0; k < n; k++) { const t = k / n * 4, c = t | 0, u = t - c, j = () => R.entre(-1, 1) * Math.min(l, h) * 0.018, p = [[u, 0], [1, u], [1 - u, 1], [0, 1 - u]][c]; pts.push([x + p[0] * l + j(), y + p[1] * h + j()]); } const p = d => { g.beginPath(); pts.forEach(([a, b], i) => { const [e, f] = pts[(i + 1) % n], m = [(a + e) / 2, (b + f) / 2 + d]; i ? g.quadraticCurveTo(a, b + d, m[0], m[1]) : g.moveTo(m[0], m[1]); }); g.closePath(); }; g.save(); p(8); g.fillStyle = 'rgba(20,10,6,.6)'; g.fill(); p(0); g.fillStyle = '#c9ad72'; g.fill(); g.lineWidth = 5; g.strokeStyle = ENCRE; g.stroke(); g.clip(); for (let k = 0; k < 26; k++) { g.globalAlpha = 0.1; g.fillStyle = k % 2 ? '#8a6a34' : '#f0dca6'; g.beginPath(); g.ellipse(x + R() * l, y + R() * h, l * R.entre(0.04, 0.16), h * R.entre(0.04, 0.16), R() * 3, 0, TAU); g.fill(); } g.restore(); }
  return { creer, dessiner, dessus, cadre, peau, hasardDe, empreinte, TAILLES };
})();
if (typeof module !== 'undefined') module.exports = { Carte };
