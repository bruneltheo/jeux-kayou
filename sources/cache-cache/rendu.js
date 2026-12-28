/* Dessin de la manche en cours, en 3D dans le style de Kayou.
 * Deux toiles superposées : la scène (WebGL) et, par-dessus, les textes et les effets (2D).
 * La caméra est réglée pour qu'un point (x, y) du terrain tombe exactement au pixel (x, y) d'une image de 1920 par 1080. */
const MORTS = {
  toupie: { texte: ['BOING !', 'YOUPLA !'], son: 'boing' },
  crepe: { texte: ['SPLOTCH !', 'CRÊPE !'], son: 'splotch' },
  ballon: { texte: ['PROUT !', 'PFFFF !'], son: 'prout' },
  ange: { texte: ['COUIC !', 'ADIEU !'], son: 'couic' },
  fusee: { texte: ['AAAAAH !', 'MAMAN !'], son: 'sifflet' },
  raide: { texte: ['AÏE !', 'OUILLE !'], son: 'aie' },
  canard: { texte: ['COIN COIN !'], son: 'coin' },
};
const COULEURS_SIGNES = { coucou: '#a8dcf4', rire: '#ffd95c', chante: '#f0b4e4', saute: '#b4ec8c', prout: '#cbe070', siffle: '#fff3d6', courbette: '#ffbfa0', pirouette: '#c4ccff' };
const BULLES = ['...', '!', '?', 'HA !', 'BLA', 'OK'];
const OS = '#fff3d6', SOLEIL = '#ffc93c', POLICE = 'Titre, Impact, sans-serif';

function creerRendu(canvas, son) {
  const K = Kayou3D, { UNITE } = Modeles, PI = Math.PI, M4 = THREE.Matrix4;
  const w = K.monde({ canvas, qualite: '0', ombres: 29, transparent: true });
  w.rendu.setPixelRatio(1);
  const cam = new THREE.OrthographicCamera(-24, 24, 13.5, -13.5, 1, 700), VERS = new THREE.Vector3(0, 0.6, 0.8);
  cam.position.set(0, 0.8 * 4, -0.6 * 4).addScaledVector(VERS, 300); cam.lookAt(0, 3.2, -2.4);
  const X = (x) => (x - 960) / 40, Z = (y) => (y - 700) / 24, H = (px) => px / 32;
  const TRAIT_P = K.contour(0.028);

  const dessus = document.createElement('canvas'), c = dessus.getContext('2d'); dessus.id = 'dessus'; canvas.after(dessus);
  let menu = null, decor = null, plan = null, looks = null, cailloux = false;
  let effets = [], morts = [], secousse = 0, temps = 0, revelation = null, noteT = 0, file = [], gains = new Map();
  const calme = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Petits dessins 2D ---------- */
  const ell = (x, y, a, b, col, bord = 0, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, 7); if (col) { c.fillStyle = col; c.fill(); } if (bord) { c.lineWidth = bord; c.strokeStyle = TRAIT; c.stroke(); } };
  const halo = (x, y, r, col, f) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, `${col}00`); c.save(); c.globalAlpha *= f; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const etoile = (x, y, r, col, n = 5, creux = 0.45, bord = 0, rot = 0) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot - PI / 2 + i * PI / n, q = i % 2 ? r * creux : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); if (bord) { c.lineJoin = 'round'; c.lineWidth = bord * 2; c.strokeStyle = TRAIT; c.stroke(); } c.fillStyle = col; c.fill(); };
  const mot = (t, x, y, taille, col, bord) => { c.font = `${taille}px ${POLICE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; y += taille * 0.05; if (bord) { c.lineJoin = 'round'; c.lineWidth = bord * 1.5; c.strokeStyle = TRAIT; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); };

  /* ---------- Modèles du décor en cours ---------- */
  let modeles = { id: '', liste: [], planche: null };
  function preparerModeles(d) {
    if (modeles.id === d.id) return;
    viderFoule(); for (const m of modeles.liste) if (m) for (const g of Object.values(m.morceaux)) g?.dispose();
    modeles = { id: d.id, liste: [], planche: null };
  }
  function modele(d, i) { preparerModeles(d); return (modeles.liste[i] ||= Modeles.look(LOOKS[d.id][i])); }
  /* Une seule figure, pour les morts et les portraits : les mêmes formes que la foule, avec leurs propres matrices. */
  function figure(m, mat = K.MAT, trait = TRAIT_P) {
    const racine = new THREE.Group(), bouts = {};
    for (const n in m.morceaux) { const g = m.morceaux[n]; if (!g) continue; const q = new THREE.Group(); q.add(new THREE.Mesh(g, mat)); if (trait) q.add(new THREE.Mesh(g, trait)); q.matrixAutoUpdate = false; racine.add(q); bouts[n] = q; }
    return { racine, poser(pas, bras = 0) { membres(m, pas, bras, bras); for (const n in bouts) bouts[n].matrix.copy(MORCEAU[n]); } };
  }
  const MORCEAU = { corps: new M4(), ja: new M4(), jb: new M4(), ba: new M4(), bb: new M4() }, tmp = new M4();
  /* Jambes : un cisaillement autour de la hanche. Bras : une rotation autour de l'épaule. */
  function membres(m, pas, a, b, ecart = 0) {
    MORCEAU.corps.identity();
    const u = m.hanche, s = pas === null ? 0 : Math.sin(pas) * 0.62;
    MORCEAU.ja.set(1, 0, 0, 0, 0, 1, 0, 0, 0, -s, 1, s * u, 0, 0, 0, 1); MORCEAU.jb.set(1, 0, 0, 0, 0, 1, 0, 0, 0, s, 1, -s * u, 0, 0, 0, 1);
    const e = m.epaule, bal = pas === null ? 0 : s * 0.9;
    MORCEAU.ba.makeTranslation(0, e, 0).multiply(tmp.makeRotationX(a + bal)); if (ecart) MORCEAU.ba.multiply(tmp.makeRotationZ(-ecart)); MORCEAU.ba.multiply(tmp.makeTranslation(0, -e, 0));
    MORCEAU.bb.makeTranslation(0, e, 0).multiply(tmp.makeRotationX(b - bal)); if (ecart) MORCEAU.bb.multiply(tmp.makeRotationZ(ecart)); MORCEAU.bb.multiply(tmp.makeTranslation(0, -e, 0));
  }

  /* ---------- Décor ---------- */
  const scenePlan = new THREE.Group(); w.scene.add(scenePlan);
  let animes = [];
  function peindre(d, p, graine) {
    for (const o of [...scenePlan.children]) { scenePlan.remove(o); Decors3D.jeter(o); } animes = [];
    w.scene.background?.dispose?.(); w.scene.background = Decors3D.ciel(d.id);
    w.ambiance({ ciel: '#dfe9ff', sol: '#b9783f', forceCiel: 1.5, soleil: '#fff1d6', force: 3.2, contre: '#9fc4ff', forceContre: 0.9, ...Decors3D.AMB[d.id].a });
    const t = Decors3D.sol(d, p, graine, canvas.width < 1400 ? 0.75 : 1), sol = new THREE.Mesh(new THREE.PlaneGeometry(2000 / 40, (Decors3D.FIN - Decors3D.BASE) / 24), K.matiere({ map: t }, 7));
    sol.rotation.x = -PI / 2; sol.position.z = Z((Decors3D.BASE + Decors3D.FIN) / 2); sol.receiveShadow = true; scenePlan.add(sol, Decors3D.fond(d.id));
    const poser = (o, i) => { const e = Decors3D.element(o.type); e.position.set(X(o.x), 0, Z(o.y)); scenePlan.add(e); const v = Decors3D.vie[o.type]?.(); if (v) { v.objet.position.copy(e.position); scenePlan.add(v.objet); animes.push({ maj: v.maj, i }); } };
    [...p.objets, ...p.solides].forEach(poser);
    for (const s of [-1, 1]) poser({ type: Decors3D.COINS[d.id][s < 0 ? 0 : 1], x: 960 + s * 905, y: 1052 }, 9);
    const vif = Vivant3D.creer(d.id, cam, Z(322)); scenePlan.add(vif.objet); animes.push({ maj: calme ? () => vif.maj(12) : vif.maj, i: 0 });
    const v = Decors3D.vie[d.id]?.(); if (v) { scenePlan.add(v.objet); animes.push({ maj: v.maj, i: 0 }); }
  }

  /* ---------- Foule : une forme par look présent, dessinée d'un coup pour tous ses exemplaires ---------- */
  const sceneFoule = new THREE.Group(); w.scene.add(sceneFoule);
  let foule = null; const YEUX_MAX = 40;
  function viderFoule() { if (!foule) return; for (const g of foule.groupes) for (const n in g.inst) { sceneFoule.remove(g.inst[n]); g.inst[n].corps.dispose(); g.inst[n].trait?.dispose(); } if (foule.yeux) { sceneFoule.remove(foule.yeux); foule.yeux.corps.geometry.dispose(); } foule = null; }
  function monterFoule(m) {
    viderFoule(); const par = new Map(); for (const p of m.persos) { if (!par.has(p.look)) par.set(p.look, []); par.get(p.look).push(p); }
    foule = { m, groupes: [], yeux: null };
    for (const [look, l] of par) { const mo = modele(decor, look), inst = {}; for (const n in mo.morceaux) if (mo.morceaux[n]) { inst[n] = K.instances(mo.morceaux[n], l.length, { trait: TRAIT_P }); sceneFoule.add(inst[n]); } foule.groupes.push({ look, l: l.map((p) => ({ p, cap: capDe(p) })), mo, inst }); }
    if (cailloux) { foule.yeux = K.instances(Modeles.objet(() => { for (const s of [-1, 1]) { Modeles.B(s * 9, 0, 0, 8, 9, 5, '#ffffff'); Modeles.B(s * 9 + 1, 0, 4.4, 3.6, 4.6, 2.4, '#241c24'); } }), YEUX_MAX, { trait: TRAIT_P, ombre: false }); sceneFoule.add(foule.yeux); }
  }
  /* Tout le monde se tourne un peu vers nous, joueurs et passants pareil : on voit les visages. */
  const capDe = (p) => { const v = p.marche ? 0.5 : 1.15; return Math.atan2(p.dx || 0.01, (p.dy || 0) * 1.3 + v); };
  const base = new M4(), pos = new THREE.Vector3(), rz = new M4(), ry = new M4(), ech = new M4(), cul = new M4();

  function placer(q, dt) {
    const p = q.p, but = capDe(p); let d = but - q.cap; d = Math.atan2(Math.sin(d), Math.cos(d)); q.cap += d * Math.min(1, dt * 9);
    let x = p.x, haut = 0, sx = 1, sy = 1, rot = 0, cap = q.cap, a = 0, b = 0, ecart = 0; const t = p.gesteT, s = p.dx < 0 ? -1 : 1;
    if (decor.nage) haut += 8 + Math.sin(temps * 2.4 + p.id) * 7; else if (p.marche) haut += Math.abs(Math.cos(p.pas)) * 4; else if (!p.geste) sy = 1 + Math.sin(temps * 3 + p.id) * 0.015;
    if (p.geste === 'danse') { haut += Math.abs(Math.sin(t * 7)) * 17; cap = Math.sin(t * 3.4) * 0.8; rot = Math.sin(t * 7) * 0.12; a = -2.2 + Math.sin(t * 7) * 0.7; b = -2.2 - Math.sin(t * 7) * 0.7; }
    if (p.geste === 'musique') { rot = Math.sin(t * 6) * 0.1; haut += Math.abs(Math.sin(t * 6)) * 6; a = -1.2; b = -1.1 + Math.sin(t * 14) * 0.35; }
    if (p.geste === 'bagarre') { const k = Math.max(0, Math.sin(t * 8 + p.id)); x += s * k * 24; rot = s * k * 0.26; cap = s * 1.1; a = -0.9 - k * 0.9; b = -1.7 + k * 1.1; }
    if (p.geste === 'repas') { const k = Math.max(0, Math.sin(t * 5)); rot = s * (0.05 + k * 0.1); b = -1.1 - k * 1.1; }
    if (p.geste === 'discute') b = -0.7 + Math.sin(t * 5 + p.id) * 0.4;
    if (p.geste === 'dort') { rot = s * -1.4; x += s * 34; haut += 14; sy = 1 + Math.sin(t * 2) * 0.03; }
    if (p.signe) {
      const f = Math.min(1, p.signeT / 0.55), k = Math.sin(f * PI), v = Math.sin(p.signeT * 34) * (1 - f);
      if (p.signe === 'imite') haut += k * 14;
      if (p.signe === 'cri') { sy *= 1 + k * 0.2; sx *= 1 - k * 0.08; a = b = -2.7 * k; ecart = k * 0.4; }
      if (p.signe === 'coucou') { rot += v * 0.18; haut += k * 10; b = -2.8 * k; ecart = v * 0.5; }
      if (p.signe === 'rire') { haut += Math.abs(v) * 14; sy *= 1 - Math.abs(v) * 0.13; a = b = -0.9 * k; }
      if (p.signe === 'chante') { rot += Math.sin(f * PI * 2) * 0.26; sy *= 1 + k * 0.08; a = b = -1.5 * k; ecart = k * 0.7; }
      if (p.signe === 'saute') { haut += k * 74; sy *= 1 + k * 0.1; a = b = -2.6 * k; }
      if (p.signe === 'prout') { sy *= 1 - k * 0.26; sx *= 1 + k * 0.16; x += v * 5; }
      if (p.signe === 'siffle') { rot -= s * k * 0.2; x += s * k * 7; b = -2.1 * k; }
      if (p.signe === 'courbette') { rot += s * k * 0.62; a = 0.7 * k; b = -1.2 * k; }
      if (p.signe === 'pirouette') { cap += f * PI * 4; haut += k * 26; a = b = -1.5 * k; ecart = k; }
    }
    base.makeTranslation(X(x), H(haut), Z(p.y)).multiply(rz.makeRotationZ(-rot)).multiply(ry.makeRotationY(cap)).multiply(ech.makeScale(sx, sy, sx));
    return [a, b, ecart];
  }
  /* Un caillou roule sur lui-même, et n'ouvre les yeux que le temps d'un signe. */
  function placerCaillou(q, l) {
    const p = q.p, f = p.signe ? Math.min(1, p.signeT / 0.55) : 1, k = Math.sin(f * PI), v = p.signe ? Math.sin(p.signeT * 34) * (1 - f) : 0, d = p.dx < 0 ? -1 : 1;
    let x = p.x, haut = 0, sx = 1, sy = 1, rot = p.roulis;
    if (p.marche) haut += Math.abs(Math.sin(p.roulis * 2)) * 5;
    if (p.signe === 'imite') x += v * 6;
    if (p.signe === 'cri') { sy += k * 0.22; sx -= k * 0.08; }
    if (p.signe === 'coucou') { rot += v * 0.3; haut += k * 10; }
    if (p.signe === 'rire') { haut += Math.abs(v) * 14; sy -= Math.abs(v) * 0.14; }
    if (p.signe === 'chante') rot += Math.sin(f * PI * 2) * 0.3;
    if (p.signe === 'saute') haut += k * 66;
    if (p.signe === 'prout') { sy -= k * 0.26; sx += k * 0.16; }
    if (p.signe === 'siffle') x += d * k * 9;
    if (p.signe === 'courbette') rot += d * k * 0.5;
    if (p.signe === 'pirouette') { rot += f * PI * 2; haut += k * 34; }
    if (p.bulle > 0 && p.bulleType === 'eternue') sy += Math.sin(p.bulle * 20) * 0.1;
    const m = l.h * UNITE / 2;
    base.makeTranslation(X(x), H(haut) + m * 0.94, Z(p.y)).multiply(ech.makeScale(sx, sy, sx)).multiply(rz.makeRotationZ(-rot)).multiply(cul.makeTranslation(0, -m, 0));
    if (((p.signe && p.signe !== 'imite' && p.signeT < 0.5) || p.bulle > 0) && foule.n < YEUX_MAX) foule.yeux.matrice(foule.n++, tmp.makeTranslation(X(x) + d * 0.1, H(haut) + m * 1.25 * sy, Z(p.y) + l.l * UNITE * 0.36).multiply(ech.makeRotationX(-0.35)));
  }
  const nul = new M4().makeScale(0, 0, 0), res = new M4();
  function bougerFoule(m, dt) {
    if (!foule || foule.m !== m) monterFoule(m);
    foule.n = 0;
    for (const g of foule.groupes) {
      g.l.forEach((q, i) => {
        if (q.p.mort) { for (const n in g.inst) g.inst[n].matrice(i, nul); return; }
        if (cailloux) { placerCaillou(q, looks[g.look]); MORCEAU.corps.identity(); } else { const [a, b, e] = placer(q, dt); membres(g.mo, q.p.marche ? q.p.pas : null, a, b, e); }
        for (const n in g.inst) g.inst[n].matrice(i, res.multiplyMatrices(base, MORCEAU[n]));
      });
      for (const n in g.inst) g.inst[n].maj();
    }
    if (foule.yeux) { foule.yeux.combien(foule.n); foule.yeux.maj(); }
  }

  /* ---------- Chasseurs, projectiles, fantômes ---------- */
  const hommes = new Map(), acteurs = new THREE.Group(); w.scene.add(acteurs);
  const rangDe = (j) => Math.max(0, SYMBOLES.indexOf(j.symbole));
  function homme(j) {
    const cle = `${rangDe(j)}${j.couleur}`; let p = hommes.get(cle);
    if (!p) { p = K.bonhomme(rangDe(j), { couleur: j.couleur, symbole: rangDe(j), finesse: 0.6 }); p.racine.scale.setScalar(1.28); hommes.set(cle, p); }
    return p;
  }
  const GESTES = { ventouse: 'vise', tromblon: 'vise', canard: 'vise', poele: 'frappe', tarte: 'lance', piano: 'lance' };
  const anneaux = new Map(); // un rond à sa couleur sous chaque chasseur
  function anneau(j) { let a = anneaux.get(j.couleur); if (!a) anneaux.set(j.couleur, a = K.anneau(j.couleur)); return a; }
  function bougerChasseurs(m, joueurs, dt, cache) {
    const vus = new Set();
    if (!cache && m.phase !== 'compte') for (const k of m.chasseurs) {
      const p = homme(joueurs[k.joueur]), a = anneau(joueurs[k.joueur]); vus.add(p); vus.add(a); if (a.parent !== acteurs) acteurs.add(a); a.position.set(X(k.x), 0.04, Z(k.y)); if (p.racine.parent !== acteurs) acteurs.add(p.racine);
      p.racine.position.set(X(k.x), 0, Z(k.y)); let d = Math.atan2(k.dx / 40, k.dy / 24) - p.racine.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.racine.rotation.y += d * Math.min(1, dt * 18);
      const tenu = m.arme.id; if (k.coup > 0) p.joue(GESTES[tenu], dt, { q: 1 - k.coup / 0.25, tenu, v: 5 * (k.allure || 0), force: 1 }); else p.joue(k.allure > 0.06 ? 'marche' : 'repos', dt, { v: 5 * (k.allure || 0), tenu });
    }
    for (const a of anneaux.values()) if (!vus.has(a)) a.parent?.remove(a);
    for (const p of hommes.values()) if (!vus.has(p) && p.racine.parent === acteurs) acteurs.remove(p.racine);
  }
  /* Petite réserve d'objets, pour ne rien créer en pleine partie. */
  function reserve(creer) { const l = []; let n = 0; return { debut() { n = 0; }, suivant(...a) { const o = l[n] || (l[n] = creer(...a)); if (!o.parent) acteurs.add(o); o.visible = true; n++; return o; }, fin() { for (let i = n; i < l.length; i++) l[i].visible = false; } }; }
  const { B, C, V, T, D } = Modeles;
  const fleches = reserve(() => K.pose(Modeles.objet(() => { T([[0, 0, -36], [0, 0, 8]], 3.4, '#d9a86a', 4); C(0, 0, 16, 15, 5, 14, '#e8384f', 0, [PI / 2, 0, 0]); D(0, 0, -30, [0, 1, -0.6], 14, 7, '#fff3d6', 0, 4, 0.2); }), { trait: TRAIT_P }));
  const engin = (id) => reserve(() => { const g = new THREE.Group(), o = K.objet(id); o.scale.setScalar(id === 'piano' ? 3.6 : 1.7); g.add(o); return g; });
  const pianos = engin('piano'), tartes = engin('tarte');
  const spectres = new Map();
  function spectre(j) { let g = spectres.get(j.couleur); if (!g) { g = K.pose(Modeles.objet(() => { V([[0, 22, 20], [8, 27, 25], [40, 26, 24], [62, 19, 18], [74, 8, 8], [76, 0, 0]], '#ffffff', 0, 14); for (let i = 0; i < 7; i++) B(Math.sin(i * 0.9) * 21, 2, Math.cos(i * 0.9) * 19, 8, 9, 8, '#ffffff', 0, undefined, 7); V([[36, 27.5, 25.5], [46, 26, 24.4], [47, 22, 20]], j.couleur, 0, 14); for (const s of [-1, 1]) { B(s * 9, 56, 17, 6, 8, 4, '#2a1710'); T([[s * 22, 36, 4], [s * 36, 44, 12]], [7, 4], '#ffffff', 0); } B(0, 46, 22, 5, 5, 4, '#2a1710'); }), { trait: TRAIT_P }); spectres.set(j.couleur, g); } return g; }
  function bougerObjets(m, joueurs) {
    for (const r of [fleches, pianos, tartes]) r.debut();
    for (const t of m.tirs) { const o = fleches.suivant(); o.position.set(X(t.x), 1.3, Z(t.y)); o.rotation.set(0, Math.atan2(t.dx / 40, t.dy / 24), 0); }
    for (const t of m.chutes) { const f = 1 - t.t / t.delai, o = (m.arme.id === 'piano' ? pianos : tartes).suivant();
      if (m.arme.id === 'piano') { o.position.set(X(t.x), H(900 * (1 - f * f)), Z(t.y)); o.rotation.set(0, 0.3, Math.sin(f * 12) * 0.12); } else { o.position.set(X(t.x0 + (t.x - t.x0) * f), H(50 + Math.sin(f * PI) * 190), Z(t.y0 + (t.y - t.y0) * f)); o.rotation.set(f * 8, 0, f * 2); } }
    for (const e of effets) if (e.genre === 'impact' && e.arme === 'piano' && e.t < e.d * 0.8) { const o = pianos.suivant(); o.position.set(X(e.x), 0.4, Z(e.y)); o.rotation.set(0.1, 0.3, -0.16); }
    for (const r of [fleches, pianos, tartes]) r.fin();
    const la = new Set(); for (const f of m.fantomes) { const g = spectre(joueurs[f.joueur]); la.add(g); if (g.parent !== acteurs) acteurs.add(g); g.position.set(X(f.x), H(16 + Math.sin(f.pas * 3) * 8), Z(f.y)); g.rotation.y = Math.sin(f.pas) * 0.3; g.scale.setScalar(0.85); }
    for (const g of spectres.values()) if (!la.has(g)) g.parent?.remove(g);
  }

  /* ---------- Morts des passants ---------- */
  let canard = null, matAnge = null;
  function creerMort(d) {
    const m = modele(decor, d.look); d.g = new THREE.Group(); d.haut = cailloux ? looks[d.look].h * UNITE : Math.min(3.4, m.haut);
    d.fig = figure(m); d.fig.poser(0.8, -2.2); d.g.add(d.fig.racine); w.scene.add(d.g);
    if (d.type === 'canard') { canard ||= Modeles.look({ g: 'o', B: 23, P: 9, cou: 8, T: 17, corps: '#ffd84a', bec: 'plat', queue: 'pointe' }); d.duck = figure(canard); d.duck.poser(null); d.duck.racine.visible = false; d.g.add(d.duck.racine); }
    if (d.type === 'ange') { matAnge ||= K.matiere({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false }, 0); d.ame = figure(m, matAnge, null); d.ame.poser(null, -1.4); d.ame.racine.visible = false; d.g.add(d.ame.racine); }
  }
  /* pose autour du milieu du corps ; avancer vers la caméra ne change rien à l'image, sauf que la mort passe devant la foule. */
  function poseMort(o, d, dx, haut, rotz, cap, sx, sy, pivot = 0.5) { const p = d.haut * pivot; o.matrixAutoUpdate = false; o.matrix.makeTranslation(X(d.x + dx), H(haut) + p, Z(d.y)).premultiply(tmp.makeTranslation(0, VERS.y * 22, VERS.z * 22)).multiply(rz.makeRotationZ(-rotz)).multiply(ry.makeRotationY(cap)).multiply(ech.makeScale(sx, sy, sx)).multiply(cul.makeTranslation(0, -p, 0)); }
  function mort3D(d) {
    if (!d.g) creerMort(d);
    const f = d.t / d.d, gros = 1 + 0.55 * Math.min(1, d.t * 9), o = d.fig.racine, fin = f > 0.85 ? (1 - f) / 0.15 : 1, cap = d.sens * 0.35; o.visible = true;
    if (d.type === 'toupie') { const r = gros * (1 - f * 0.55); poseMort(o, d, d.sens * f * 330, Math.sin(f * PI * 0.9) * 300, d.sens * f * 22, f * 14, r, r); }
    if (d.type === 'crepe') { const k = Math.min(1, f * 9), reb = f < 0.3 ? 0 : Math.max(0, Math.sin((f - 0.3) * 20)) * 0.06; d.fig.poser(null, -1.5); poseMort(o, d, 0, 0, 0, cap, gros * (1 + k * 0.6) * fin, gros * (1 - k * 0.86 + reb) * fin, 0); }
    if (d.type === 'ballon') { if (f < 0.55) { const k = gros * (1 + f * 1.5); poseMort(o, d, Math.sin(d.t * 40) * 3, f * 90, 0, cap, k * 1.15, k * 0.92, 0.3); } else o.visible = false; }
    if (d.type === 'ange' || d.type === 'raide') { const k = Math.min(1, f * 5); d.fig.poser(null, 0); poseMort(o, d, d.sens * k * 30, k * 10, d.sens * k * 1.5, cap, gros * fin, gros * fin, 0.12);
      if (d.ame) { const g = Math.max(0, f - 0.18) / 0.82; d.ame.racine.visible = f > 0.18; poseMort(d.ame.racine, d, Math.sin(g * 9) * 16, g * 270 + 20, 0, Math.sin(g * 6) * 0.5, gros * 0.95, gros * 0.95, 0); } }
    if (d.type === 'fusee') { const g = Math.max(0, f - 0.14) / 0.86; if (f < 0.14) poseMort(o, d, 0, 0, 0, cap, gros * (1 + f * 2), gros * (1 - f * 3.6), 0); else if (g < 0.86) { d.fig.poser(null, -3); poseMort(o, d, Math.sin(d.t * 50) * 4, g * g * 1500, 0, g * 9, gros * 0.92, gros * 1.16, 0); } else o.visible = false; }
    if (d.type === 'canard') { const k = d.duck.racine; if (f < 0.12) poseMort(o, d, 0, 0, 0, cap, gros, gros * (1 - f * 6), 0); else { o.visible = false; k.visible = true; d.duck.poser(d.t * 24); poseMort(k, d, d.sens * (f - 0.12) * 760, Math.abs(Math.sin(d.t * 12)) * 10, Math.sin(d.t * 24) * 0.12, d.sens * 1.1, 1.5 * fin, 1.5 * fin, 0); } }
  }
  const finMort = (d) => { if (d.g) w.scene.remove(d.g); };
  /* Ce que la 3D ne dit pas : étoiles, éclats, ailes, flammes. */
  function mort2D(d) {
    const f = d.t / d.d; c.save(); c.translate(d.x, d.y); c.scale(1.5, 1.5);
    if (d.type === 'ballon' && f >= 0.55) { const g = (f - 0.55) / 0.45; for (let i = 0; i < 14; i++) { const a = i * 0.45, r = 40 + g * 130; ell(Math.cos(a) * r, -90 + Math.sin(a) * r * 0.8 + g * g * 80, 12 * (1 - g), 8 * (1 - g), ['#fff', '#ff8fc0', SOLEIL][i % 3], 3, a); } }
    if (d.type === 'ange' && f > 0.18) { const g = (f - 0.18) / 0.82; c.globalAlpha = 1 - g * g; c.translate(Math.sin(g * 9) * 11, -g * 180 - 14); c.strokeStyle = TRAIT; c.lineWidth = 11; c.beginPath(); c.ellipse(0, -118, 26, 8, 0, 0, 7); c.stroke(); c.strokeStyle = SOLEIL; c.lineWidth = 6; c.stroke(); for (const s of [-1, 1]) for (const q of [0, 1]) ell(s * (44 + q * 8), -66 + q * 14, 25 - q * 7, 11, '#fff', 3, s * (-0.5 + Math.sin(g * 40) * 0.25)); }
    if (d.type === 'raide') for (let i = 0; i < 4; i++) { const a = d.t * 6 + i * 1.57; etoile(d.sens * 66 + Math.cos(a) * 42, -52 + Math.sin(a) * 13, 12, SOLEIL, 5, 0.45, 3); }
    if (d.type === 'fusee') { const g = Math.max(0, f - 0.14) / 0.86; if (g > 0 && g < 0.86) for (let i = 1; i < 6; i++) ell(Math.sin(i * 4 + d.t * 30) * 8, -g * g * 1000 + i * 30, 20 - i * 3, 20 - i * 3, i % 2 ? '#ff7a1f' : SOLEIL, 0); if (g >= 0.86) etoile(0, (70 - d.y) / 1.5, 66 * (1 - (g - 0.86) / 0.14), '#fff', 4, 0.2, 0, g * 6); }
    if (d.type === 'canard' && f > 0.08 && f < 0.28) for (let i = 0; i < 8; i++) { const r = 30 * (1 - (f - 0.08) * 5); ell(Math.cos(i) * 46, -44 + Math.sin(i * 2) * 34, r, r, '#fff', 2); }
    c.restore();
  }

  /* ---------- Studio : portraits, armes et mort d'un joueur ---------- */
  const studio = new THREE.Scene(), camS = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200), sujet = new THREE.Group();
  studio.add(sujet, new THREE.HemisphereLight('#eef2ff', '#c98a55', 1.6)); { const s = new THREE.DirectionalLight('#fff1d6', 3.4), q = new THREE.DirectionalLight('#9fc4ff', 1.2); s.position.set(-10, 20, 18); q.position.set(12, 10, -14); studio.add(s, q); }
  function photo(l, h, demi, y, objets, inclinaison = 0.16) {
    const p = Math.min(1, canvas.width / l, canvas.height / h), pl = Math.floor(l * p), ph = Math.floor(h * p), g = w.rendu;
    sujet.clear(); sujet.add(...objets); camS.left = -demi * l / h; camS.right = demi * l / h; camS.top = demi; camS.bottom = -demi; camS.position.set(0, y + Math.sin(inclinaison) * 60, Math.cos(inclinaison) * 60); camS.lookAt(0, y, 0); camS.updateProjectionMatrix();
    g.setRenderTarget(null); g.setClearColor(0, 0); g.setScissorTest(true); g.setScissor(0, 0, pl, ph); g.setViewport(0, 0, pl, ph); g.clear(); g.render(studio, camS); g.setScissorTest(false); g.setViewport(0, 0, canvas.width, canvas.height);
    const k = document.createElement('canvas'); k.width = l; k.height = h; k.getContext('2d').drawImage(canvas, 0, canvas.height - ph, pl, ph, 0, 0, l, h); sujet.clear(); return k;
  }
  /* Les trente looks sur une seule planche : une seule photo à prendre. */
  function planche(d) {
    preparerModeles(d); if (modeles.planche) return modeles.planche;
    const cote = 150, pas = 4.2, l = LOOKS[d.id].map((_, i) => { const m = modele(d, i), f = figure(m), e = d.cailloux ? 1.75 : Math.min(1.12, 3.55 / (m.haut)); f.poser(null); f.racine.scale.setScalar(e); f.racine.position.set((i % 10 - 4.5) * pas, (1 - Math.floor(i / 10)) * pas - 1.8 + (d.cailloux ? 0.7 : 0), 0); f.racine.rotation.y = LOOKS[d.id][i].g === 'h' ? 0.35 : 0.75; return f.racine; });
    return (modeles.planche = { image: photo(cote * 10, cote * 3, pas * 1.5, 0, l, 0), cote });
  }

  /* L'annonce d'un joueur trouvé : rayons à ses couleurs et son look qui s'écroule, en grand. */
  const sceneMort = new THREE.Scene(), camMort = new THREE.OrthographicCamera(-24, 24, 13.5, -13.5, 1, 200); camMort.position.set(0, 12, 60); camMort.lookAt(0, 0, 0);
  sceneMort.add(new THREE.HemisphereLight('#eef2ff', '#c98a55', 1.6)); { const s = new THREE.DirectionalLight('#fff1d6', 3.4), q = new THREE.DirectionalLight('#9fc4ff', 1.2); s.position.set(-10, 20, 18); q.position.set(12, 10, -14); sceneMort.add(s, q); }
  const uni = (col) => new THREE.MeshBasicMaterial({ color: col, toneMapped: false, depthWrite: false });
  const matJoueur = uni('#fff'), rayons = new THREE.Group(), acteurMort = new THREE.Group(), fondMort = new THREE.Group(); camMort.add(fondMort); sceneMort.add(camMort, acteurMort); sceneMort.background = new THREE.Color('#2a1710');
  for (let i = 0; i < 8; i++) rayons.add(new THREE.Mesh(new THREE.CircleGeometry(34, 4, i * PI / 4, PI / 8), matJoueur));
  const disques = [[6.95, '#2a1710'], [6.65, null], [6.0, '#2a1710'], [5.8, OS]].map(([r, col], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), col ? uni(col) : matJoueur); m.renderOrder = i + 2; return m; });
  const clair = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), uni('#4a2f22')); clair.renderOrder = 0; rayons.children.forEach((r) => { r.renderOrder = 1; }); fondMort.add(clair, rayons, ...disques); fondMort.position.z = -120;
  function grandeMort(r) {
    const e = Math.min(1, r.t / 0.28), chute = Math.max(0, Math.min(1, (r.t - 1) / 0.3)), m = modele(decor, r.look);
    if (!r.fig) { r.fig = figure(m); acteurMort.clear(); acteurMort.add(r.fig.racine); }
    matJoueur.color.set(r.joueur.couleur); rayons.rotation.z = calme ? 0 : -r.t * 0.5; for (const d of disques) d.scale.setScalar(e);
    const taille = cailloux ? looks[r.look].h * UNITE : m.haut, k = Math.min(3.6, 9 / taille) * e * (1 + Math.max(0, 0.5 - r.t) * 0.6);
    r.fig.poser(r.t < 1 && !cailloux ? r.t * 22 : null, r.t < 1 ? -2.6 + Math.sin(r.t * 30) * 0.4 : -0.3);
    acteurMort.position.set(chute * (taille * k * 0.42), -4.4 + chute * 1.2, 0); acteurMort.scale.setScalar(k); acteurMort.rotation.set(0, 0, -(Math.sin(r.t * 26) * Math.max(0, 1 - r.t) * 0.2 + chute * 1.45)); r.fig.racine.rotation.y = 0.3;
    w.rendu.render(sceneMort, camMort);
    const s = r.duree - r.t < 0.12 ? (r.duree - r.t) / 0.12 : 1; c.save(); c.globalAlpha = s; c.translate(960, 540);
    if (chute > 0.5) for (let i = 0; i < 5; i++) { const a = r.t * 5 + i * 1.257; etoile(150 + Math.cos(a) * 110, -20 + Math.sin(a) * 30, 27, SOLEIL, 5, 0.45, 5); }
    c.save(); c.translate(0, -345); c.rotate(-0.035); const z = e * (1 + Math.sin(r.t * 9) * 0.02), t = `${r.joueur.nom} EST MORT !`; c.font = `150px ${POLICE}`; const q = Math.min(1, 1640 / c.measureText(t).width); c.scale(z * q, z * q); mot(t, 0, 0, 150, OS, 22); c.restore();
    c.save(); c.translate(0, 370); c.scale(e, e); mot(`Caché en : ${r.nom}`, 0, 0, 66, SOLEIL, 13); c.restore(); c.restore();
  }

  function jeterEffets() { gains.clear(); for (const d of morts) finMort(d); effets = []; morts = []; file = []; revelation = null; secousse = 0; }
  const api = {
    /* Largeurs en pixels de la scène et des textes ; tout est en 16:9. */
    taille(l, textes = l) { w.rendu.setPixelRatio(1); w.rendu.setSize(Math.round(l), Math.round(l * 9 / 16), false); if (dessus.width !== Math.round(textes)) { dessus.width = Math.round(textes); dessus.height = Math.round(textes * 9 / 16); } if (menu) api.affiche(menu); },
    /* Moins de détail sur un ordinateur lent : 0 tout, 1 ombres plus légères, 2 sans grain ni trait. */
    qualite(q) { const l = canvas.width, h = canvas.height; w.regle(q); TRAIT_P.visible = Decors3D.TRAIT.visible = q < 2; w.rendu.setPixelRatio(1); w.rendu.setSize(l, h, false); },
    installer(d, p, g) { preparerModeles(d); viderFoule(); jeterEffets(); decor = d; plan = p; looks = LOOKS[d.id]; cailloux = !!d.cailloux; peindre(d, p, g); },
    get occupe() { return !!revelation || file.length > 0; },

    /* Traduit les événements du moteur en effets et en bruits. */
    recevoir(e, joueurs) {
      const texte = (t, x, y, col = '#fff', taille = 34) => effets.push({ genre: 'texte', t: 0, d: 1.1, x, y, texte: t, col, taille });
      if (e.type === 'mort') {
        const look = looks[e.look];
        if (e.joueur >= 0) {
          const r = { t: 0, duree: 2.7, look: e.look, joueur: joueurs[e.joueur], x: e.x, y: e.y, nom: look.nom };
          // Plusieurs joueurs d'un coup : chacun a droit à son annonce, les suivantes plus courtes.
          if (revelation) file.push({ ...r, duree: 1.8 }); else revelation = r;
          secousse = 1; son.jouer('elimine');
          for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, v = 200 + Math.random() * 620; effets.push({ genre: 'confetti', t: 0, d: 1.4 + Math.random(), x: e.x, y: e.y - 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, col: i % 2 ? joueurs[e.joueur].couleur : [SOLEIL, OS, '#e2401f'][i % 3], r: 6 + Math.random() * 9, rot: a }); }
        } else {
          const l = Object.keys(MORTS).filter((k) => k !== 'canard');
          const type = e.arme === 'canard' ? 'canard' : e.arme === 'piano' || e.arme === 'poele' ? (Math.random() < 0.65 ? 'crepe' : 'toupie') : l[Math.floor(Math.random() * l.length)];
          const m = MORTS[type]; son.jouer(m.son); secousse = Math.max(secousse, 0.25);
          morts.push({ type, t: 0, x: e.x, y: e.y, look: e.look, sens: e.sens, d: type === 'canard' ? 2.6 : type === 'raide' ? 1.8 : 1.3 });
          texte(m.texte[Math.floor(Math.random() * m.texte.length)], e.x, e.y - 180, SOLEIL, 56);
          effets.push({ genre: 'anneau', t: 0, d: 0.4, x: e.x, y: e.y - 50 });
          for (let i = 0; i < 9; i++) { const a = Math.random() * 6.3; effets.push({ genre: 'etoile', t: 0, d: 0.6, x: e.x, y: e.y - 40, vx: Math.cos(a) * 240, vy: Math.sin(a) * 200, r: 9 + Math.random() * 7 }); }
        }
      }
      if (e.type === 'tir') {
        son.jouer({ ventouse: 'tir', poele: 'poele', tromblon: 'tromblon', tarte: 'lance', piano: 'chutePiano', canard: 'rayon' }[e.arme]);
        effets.push({ genre: 'coup', arme: e.arme, t: 0, d: e.arme === 'tromblon' ? 0.4 : 0.25, x: e.x, y: e.y, cap: e.cap });
      }
      if (e.type === 'impact') { son.jouer(e.arme === 'piano' ? 'impactPiano' : 'splotch'); secousse = Math.max(secousse, e.arme === 'piano' ? 0.7 : 0.3); effets.push({ genre: 'impact', arme: e.arme, t: 0, d: 1.3, x: e.x, y: e.y }); }
      if (e.type === 'vide') { son.jouer('vide'); texte('RATÉ !', e.x, e.y - 90, OS, 32); }
      if (e.type === 'leurre') { son.jouer('ressort'); texte(`LEURRÉ ! +${REGLES.points.leurre}`, e.x, e.y - 60, joueurs[e.joueur].couleur, 36); }
      if (e.type === 'force') son.jouer('cri');
      if (e.type === 'signe') { son.signe(e.signe, e.joueur >= 0); if (e.chasseur) texte(SIGNES.find((k) => k.id === e.signe).texte, e.x, e.y - 150, OS, 34); }
      // Parler, crier ou coller le chasseur : le gain se voit aussi au-dessus de lui, et grossit tant que ça continue.
      if (e.type === 'points' && ['signes', 'cris', 'suivi'].includes(e.quoi)) { const g = gains.get(e.joueur) || { n: 0 }; g.n += e.n; g.t = 0; g.j = joueurs[e.joueur]; gains.set(e.joueur, g); }
      if (e.type === 'eternue') son.jouer('eternue');
      if (e.type === 'tempete') son.jouer('tempete');
      if (e.type === 'rafale') { son.jouer('rafale'); effets.push({ genre: 'rafale', t: 0, d: 0.5, x: e.x, y: e.y }); }
    },

    dessiner(m, joueurs, dt, { marqueurs = false, demo = false } = {}) {
      temps += dt; noteT -= dt; menu = null; w.avance(dt); secousse = Math.max(0, secousse - dt * 2.2);
      const k = dessus.width / 1920, revele = m.phase === 'fin'; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, dessus.width, dessus.height); c.setTransform(k, 0, 0, k, 0, 0);
      if (revelation) {
        revelation.t += dt;
        if (revelation.t >= revelation.duree) { revelation = file.shift() || null; if (revelation) { son.jouer('elimine'); secousse = 1; } }
        if (revelation) return grandeMort(revelation);
      }
      const q = calme ? 0 : secousse * secousse * 22, qx = (Math.random() - 0.5) * q, qy = (Math.random() - 0.5) * q; c.translate(qx, qy);
      cam.left = -24 - qx / 40; cam.right = 24 - qx / 40; cam.top = 13.5 + qy / 40; cam.bottom = -13.5 + qy / 40; cam.updateProjectionMatrix();
      bougerFoule(m, dt); bougerChasseurs(m, joueurs, dt, demo); bougerObjets(m, joueurs);
      for (const a of animes) a.maj(temps + a.i);
      for (const d of morts) mort3D(d);
      w.rendu.render(w.scene, cam);

      if (m.doreVisible && m.phase === 'jeu') { const o = plan.objets[m.dore.objet]; halo(o.x, o.y - 40, 190, '#ffd84a', 0.55 + Math.sin(temps * 4) * 0.2); c.strokeStyle = '#fff6c8'; c.lineWidth = 8; c.beginPath(); c.ellipse(o.x, o.y, REGLES.zoneObjet - 6, (REGLES.zoneObjet - 6) * 0.6, 0, 0, 7); c.stroke(); }
      if (!demo && m.phase === 'jeu') for (const h of m.chasseurs) { if (decor.nuit) halo(h.x + h.dx * 120, h.y + h.dy * 120 - 20, 230, '#ffe2a0', 0.3); viseur(m, h); }
      for (const t of m.chutes) { const f = 1 - t.t / t.delai, r = m.arme.rayon * (0.3 + f * 0.7); ell(t.x, t.y, r, r * 0.6, 'rgba(42,23,16,.35)'); }
      poussieres(); if (m.tempete > 0) tempete(m.tempete);
      for (const p of m.persos) if (!p.mort) auDessus(p);
      if (!demo && m.phase === 'jeu') for (const h of m.chasseurs) { const y = h.y - 128 - Math.abs(Math.sin(temps * 4)) * 6; c.beginPath(); c.moveTo(h.x - 15, y - 12); c.lineTo(h.x + 15, y - 12); c.lineTo(h.x, y + 12); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = TRAIT; c.stroke(); c.fillStyle = joueurs[h.joueur].couleur; c.fill(); }
      for (const f of m.fantomes) mot(joueurs[f.joueur].nom, f.x, f.y - 100, 24, '#fff', 5);
      for (const p of m.persos) if (p.joueur >= 0 && !p.mort && (revele || (marqueurs && !joueurs[p.joueur].robot))) marque(p, joueurs[p.joueur], revele);
      for (const d of morts) mort2D(d);
      effetsDessiner(dt); if (!demo) gainsDessiner(m, dt);
      for (const d of morts) { d.t += dt; if (d.t >= d.d) finMort(d); } morts = morts.filter((d) => d.t < d.d);
      if (noteT <= 0 && m.persos.some((p) => p.geste === 'musique' && !p.mort)) { noteT = 0.28; son.jouer('note', Math.floor(Math.random() * 6)); }
    },
    /* Une image en grand derrière les menus. */
    affiche(im) { menu = im; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, dessus.width, dessus.height); },
    portrait(d, i) { const { image, cote } = planche(d), x = document.createElement('canvas'); x.width = x.height = cote; x.getContext('2d').drawImage(image, (i % 10) * cote, Math.floor(i / 10) * cote, cote, cote, 0, 0, cote, cote); return x; },
    arme(id, l = 240) { const g = new THREE.Group(), o = K.objet(id); g.add(o); g.rotation.set(0.35, id === 'piano' ? -0.45 : 0.95, id === 'poele' ? 0.55 : 0.1); const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()); g.position.sub(m); return photo(l, l, Math.max(s.x, s.y) * 0.56, 0, [g], 0.1); },
    portraitChasseur(j) { const p = K.bonhomme(rangDe(j), { couleur: j.couleur, symbole: rangDe(j) }); p.joue('fete', 0); p.joue('fete', 0.12); p.racine.rotation.y = 0.2; const k = photo(300, 340, 1.9, 1.45, [p.racine]); p.jette(); return k; },
  };

  function auDessus(p) {
    const l = looks[p.look], t = p.gesteT, s = p.dx < 0 ? -1 : 1, haut = p.y - (cailloux ? l.h + 26 : l.g === 'q' ? 96 : 116) * Math.min(1, p.r / 24);
    const bulle = (x, y, tx, col = '#fff', taille = 24) => { c.font = `${taille}px ${POLICE}`; const q = c.measureText(tx).width + 24, h = taille + 16; c.beginPath(); c.roundRect(x - q / 2, y - h / 2, q, h, 14); c.moveTo(x - 7, y + h / 2 - 1); c.lineTo(x - 3, y + h / 2 + 12); c.lineTo(x + 9, y + h / 2 - 1); c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = TRAIT; c.stroke(); c.fillStyle = col; c.fill(); mot(tx, x, y, taille, TRAIT, 0); };
    if (p.signe === 'prout') { const f = Math.min(1, p.signeT / 0.55); for (let i = 0; i < 3; i++) ell(p.x - s * (34 + f * 34 + i * 12), p.y - 24 - f * 16 - i * 7, 9 + f * 13 - i * 2, 8 + f * 11 - i * 2, `rgba(159,196,70,${(1 - f) * 0.75})`); }
    if (p.bulle > 0) { const e = p.bulleType === 'eternue', f = p.bulleType === 'force', g = SIGNES.find((k) => k.id === p.bulleType); bulle(p.x, haut - 14, e ? 'ATCHOUM !' : g?.texte || decor.cri, e ? '#a4f070' : f ? '#ff8a5c' : COULEURS_SIGNES[p.bulleType] || SOLEIL, e || f ? 34 : 25); return; }
    if (p.geste === 'musique') { const f = (t * 0.8 + p.id * 0.3) % 1; c.globalAlpha = 1 - f; mot(p.id % 2 ? '♪' : '♫', p.x + 26 + Math.sin(f * 7) * 9, haut + 6 - f * 46, 36, '#fff', 6); c.globalAlpha = 1; }
    if (p.geste === 'bagarre' && Math.sin(t * 8 + p.id) > 0.55) etoile(p.x + s * 52, p.y - 52, 21, p.id % 2 ? SOLEIL : '#ff7f4a', 7, 0.5, 3, t * 9);
    if (p.geste === 'dort') { const f = (t * 0.55) % 1; c.globalAlpha = 1 - f; mot('z', p.x + 10 + f * 20, p.y - 62 - f * 44, 24 + f * 15, '#fff', 5); c.globalAlpha = 1; }
    if (p.geste === 'discute' && (t + p.id * 0.7) % 2.6 < 1.2) bulle(p.x, haut - 8, BULLES[(p.id + Math.floor((t + p.id * 0.7) / 2.6)) % BULLES.length], '#fff', 22);
    if (p.geste === 'repas') { const f = (t * 2.2) % 1; for (const q of [-1, 1]) ell(p.x + s * 24 + q * f * 13, p.y - 56 + f * 24, 3, 3, '#c9762f'); }
  }
  /* Un compteur par joueur caché qui gagne des points, à sa couleur et avec son symbole, au-dessus du chasseur. En équipe de chasse : au-dessus du plus proche. */
  const DUREE_GAIN = 1.3;
  function gainsDessiner(m, dt) {
    for (const [i, g] of gains) if ((g.t += dt) > DUREE_GAIN) gains.delete(i);
    if (!gains.size || m.phase !== 'jeu') return;
    for (const [i, g] of gains) if (!g.h) { const p = m.persos.find((q) => q.joueur === i) || m.chasseurs[0], d = (h) => Math.hypot(h.x - p.x, h.y - p.y); g.h = m.chasseurs.reduce((a, b) => (d(b) < d(a) ? b : a)); }
    for (const h of m.chasseurs) {
      const l = [...gains.values()].filter((g) => g.h === h), par = Math.min(4, l.length), rangs = Math.ceil(l.length / 4), pas = l.some((g) => g.n >= 10) ? 178 : 142; if (!par) continue;
      const x0 = Math.max(pas * par / 2 + 10, Math.min(1910 - pas * par / 2, h.x)), sens = h.y - 182 - (rangs - 1) * 62 < 238 ? 1 : -1, y0 = sens > 0 ? h.y + 62 : h.y - 182; // tout en haut, sous le chasseur : le bandeau cacherait les gains
      l.forEach((g, i) => {
        const r = Math.floor(i / par), n = Math.min(par, l.length - r * par), x = x0 + (i % par - (n - 1) / 2) * pas, y = y0 + sens * r * 62, k = 1 + 0.25 * Math.max(0, 1 - g.t / 0.16);
        c.save(); c.globalAlpha = Math.min(1, (DUREE_GAIN - g.t) / 0.3); c.translate(x, y); c.scale(k, k); c.font = `56px ${POLICE}`; const t = `+${g.n}`, q = c.measureText(t).width, d = q / 2 + 20;
        c.beginPath(); c.arc(-d + 2, 0, 17, 0, 7); c.lineWidth = 8; c.strokeStyle = TRAIT; c.stroke(); c.fillStyle = OS; c.fill(); symbole(c, g.j.symbole, -d + 2, 0, 21, g.j.couleur, 1.5);
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = '#fff'; c.strokeText(t, 20, 3); mot(t, 20, 0, 56, g.j.couleur, 10); c.restore();
      });
    }
  }
  function viseur(m, k) {
    const a = m.arme, cap = Math.atan2(k.dy, k.dx), trace = () => { c.strokeStyle = 'rgba(42,23,16,.55)'; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); };
    c.save(); c.globalAlpha = k.reprise > 0 ? 0.25 : 0.7; c.setLineDash([18, 16]); c.lineDashOffset = -temps * 40; c.beginPath();
    if (a.type === 'tir' || a.type === 'rayon') { c.moveTo(k.x + k.dx * 60, k.y + k.dy * 60 - 20); c.lineTo(k.x + k.dx * a.portee, k.y + k.dy * a.portee - 20); trace(); }
    if (a.type === 'cone') { c.moveTo(k.x, k.y); c.arc(k.x, k.y, a.portee, cap - a.angle, cap + a.angle); c.closePath(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); trace(); }
    if (a.type === 'chute') { const x = Math.max(MONDE.x0, Math.min(MONDE.x1, k.x + k.dx * a.distance)), y = Math.max(MONDE.y0, Math.min(MONDE.y1, k.y + k.dy * a.distance)); c.arc(x, y, a.rayon, 0, 7); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); trace(); c.setLineDash([]); c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); trace(); }
    c.restore();
  }
  function marque(p, j, revele) {
    const y = p.y - 132 - Math.abs(Math.sin(temps * 5)) * 10;
    if (revele) { c.lineWidth = 15; c.strokeStyle = TRAIT; c.beginPath(); c.arc(p.x, p.y - 46, 76 + Math.sin(temps * 8) * 5, 0, 7); c.stroke(); c.lineWidth = 9; c.strokeStyle = j.couleur; c.stroke(); }
    c.font = `32px ${POLICE}`; const l = c.measureText(j.nom).width + 62; c.beginPath(); c.roundRect(p.x - l / 2, y - 24, l, 46, 12); c.moveTo(p.x - 14, y + 20); c.lineTo(p.x, y + 40); c.lineTo(p.x + 14, y + 20); c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = TRAIT; c.stroke(); c.fillStyle = j.couleur; c.fill();
    symbole(c, j.symbole, p.x - l / 2 + 25, y - 1, 25); mot(j.nom, p.x + 15, y, 32, TRAIT, 0);
  }
  /* Le sable cache un peu, jamais tout : le chasseur attentif voit encore des ombres. */
  function tempete(reste) {
    const f = Math.min(1, reste / 0.8, (REGLES.tempeteDuree - reste) / 0.8); if (f <= 0) return;
    c.fillStyle = `rgba(226,176,112,${0.55 * f})`; c.fillRect(-40, 330, 2000, 790); c.fillStyle = `rgba(226,176,112,${0.28 * f})`; c.fillRect(-40, -40, 2000, 370);
    for (let i = 0; i < 46; i++) { const v = 700 + (i * 137) % 600, x = (temps * v + i * 389) % 2500 - 400, y = 300 + (i * 211) % 780 + Math.sin(temps * 2 + i) * 14; ell(x, y, 150 + (i % 5) * 50, 5 + (i % 4) * 5, `rgba(255,232,184,${(0.16 + (i % 4) * 0.07) * f})`, 0, -0.04); }
  }
  /* Poussières, braises, bulles ou pluie : lentes, calculées sans mémoire. */
  function poussieres() {
    const p = decor.poussiere, f = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }, tour = (a, m) => ((a % m) + m) % m;
    c.save(); c.fillStyle = p.col; c.strokeStyle = p.col;
    for (let i = 0; i < p.n; i++) {
      const v = 0.5 + f(i, 3), r = 1.5 + f(i, 4) * 3.5;
      if (p.pluie) { const x = tour(f(i, 1) * 2100 - temps * 260 * v, 2100) - 60, y = tour(f(i, 2) * 1200 + temps * 1150 * v, 1200) - 60; c.globalAlpha = 0.2; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9, y + 38); c.stroke(); continue; }
      const x = tour(f(i, 1) * 1980 + (p.vent ? temps * 130 * v : Math.sin(temps * 0.35 * v + i) * 60), 1980) - 30, y = tour(f(i, 2) * 1140 + (p.monte ? -1 : 0.4) * temps * 26 * v, 1140) - 30, a = (0.3 + 0.35 * Math.sin(temps * 1.3 * v + i * 2)) * 0.9 + 0.1;
      if (a < 0.05) continue; c.globalAlpha = a; c.beginPath(); c.arc(x, y, p.bulle ? r * 1.6 : r, 0, 7); if (p.bulle) { c.lineWidth = 2; c.stroke(); } else c.fill();
    }
    c.restore();
  }
  function effetsDessiner(dt) {
    for (const e of effets) {
      e.t += dt; const f = Math.min(1, e.t / e.d);
      if (e.vx !== undefined) { e.x += e.vx * dt; e.y += e.vy * dt; if (e.genre === 'confetti') { e.vy += 900 * dt; e.vx *= 0.985; } }
      c.save();
      if (e.genre === 'texte') { const k = Math.min(1, f * 7); c.globalAlpha = f > 0.75 ? (1 - f) * 4 : 1; c.translate(Math.max(130, Math.min(1790, e.x)), Math.max(190, e.y) - f * 38); c.rotate(-0.07); c.scale(k * (1.25 - k * 0.25), k); mot(e.texte, 0, 0, e.taille, e.col, 9); }
      if (e.genre === 'etoile') { c.globalAlpha = 1 - f; etoile(e.x, e.y, e.r, SOLEIL, 5, 0.45, 3, f * 5); }
      if (e.genre === 'confetti') { c.globalAlpha = f > 0.7 ? (1 - f) / 0.3 : 1; c.translate(e.x, e.y); c.rotate(e.rot + e.t * 8); c.fillStyle = e.col; c.fillRect(-e.r, -e.r * 0.5, e.r * 2, e.r); }
      if (e.genre === 'anneau') { c.globalAlpha = 1 - f; c.strokeStyle = TRAIT; c.lineWidth = 26 * (1 - f); c.beginPath(); c.arc(e.x, e.y, 40 + 130 * Math.sqrt(f), 0, 7); c.stroke(); c.strokeStyle = '#fff2c0'; c.lineWidth = 15 * (1 - f); c.stroke(); }
      if (e.genre === 'rafale') { c.globalAlpha = 1 - f; c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(e.x, e.y, REGLES.rafaleRayon * f, 0, 7); c.stroke(); }
      if (e.genre === 'coup') {
        const a = ARMES.find((z) => z.id === e.arme); c.translate(e.x, e.y - 36); c.rotate(e.cap); c.globalAlpha = 1 - f;
        if (a.id === 'poele') { c.beginPath(); c.arc(0, 0, a.portee * 0.8, -a.angle, -a.angle + a.angle * 2 * Math.min(1, f * 2)); c.strokeStyle = TRAIT; c.lineWidth = 38 * (1 - f); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 26 * (1 - f); c.stroke(); }
        if (a.id === 'tromblon') for (let i = 0; i < 9; i++) { const g = (i / 8 - 0.5) * 2 * a.angle, r = 50 + (a.portee - 50) * f * (0.75 + (i % 3) * 0.12); ell(Math.cos(g) * r, Math.sin(g) * r, 12, 12, '#e2401f', 4); }
        if (a.id === 'canard') for (const [l, k] of [[42, TRAIT], [30, '#ffd84a'], [15, '#fff']]) { c.strokeStyle = k; c.lineWidth = l * (1 - f); c.lineCap = 'round'; c.beginPath(); c.moveTo(48, 0); for (let i = 1; i <= 20; i++) c.lineTo(48 + i * (a.portee - 48) / 20, Math.sin(i * 1.3 + e.t * 50) * 9); c.stroke(); }
      }
      if (e.genre === 'impact') {
        c.globalAlpha = f > 0.6 ? (1 - f) / 0.4 : 1; c.translate(e.x, e.y);
        if (e.arme === 'piano') for (let i = 0; i < 6; i++) mot(i % 2 ? '♪' : '♫', Math.cos(i) * 150 * f, -70 - f * 110 - i * 9, 40, '#fff', 7); else for (let i = 0; i < 11; i++) { const a = i * 0.571, r = 78 * Math.min(1, f * 6) * (0.6 + (i % 3) * 0.25); ell(Math.cos(a) * r, Math.sin(a) * r * 0.6, 19, 12, i % 3 ? OS : '#ff9fc0'); }
      }
      c.restore();
    }
    effets = effets.filter((e) => e.t < e.d);
  }
  return api;
}
