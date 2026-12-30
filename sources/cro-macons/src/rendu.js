/* Le dessin du jeu, en 3D dans le style de Kayou. Le monde est en trois dimensions ; les bulles, les mots et le bandeau
   sont dessinés par-dessus, dans la toile à deux dimensions. L'écran fait 1600 x 900 ; à plus de quatre,
   le terrain est plus grand (LT x HT) et la caméra recule de EC. */
(function (racine) {
  'use strict';
  const K = Kayou3D, T = K.T, { Carte, Partie, Formes, Terrains } = racine, { L, H, DECORS, hasard } = Carte, { M, nuance, melange } = K, { MAT, ENCRE, OS } = Formes;
  const TAU = Math.PI * 2, P = 34, SIN = 0.76, COS = Math.sqrt(1 - SIN * SIN), D = 1500, TAILLE = 1.14;
  let LT = L, HT = H, EC = 1; // taille du terrain en cours, et recul de la caméra
  const X = x => (x - LT / 2) / P, Z = y => (y - HT / 2) / P / SIN, HAUT = px => px / P / COS; // du terrain vers le monde
  const TERRE = '#c4552b', SOLEIL = '#ffc93c', DANGER = '#e2401f', VERT = '#5f8f2f';
  const PALETTES = {
    foret: { sol: '#b7bd62', sol2: '#9fae4c', clair: '#d3d27e', chemin: '#e6c98d', eau: '#2f9fb8', fond: '#1f7d9c', ecume: '#d8f7f0', ciel: ['#8fd0d8', '#e6f0c8'], amb: { ciel: '#dff0ff', sol: '#8f9a4a', forceCiel: 1.35, soleil: '#fff1d6', force: 3.5, contre: '#9fc4ff' }, part: 'pollen' },
    plage: { sol: '#f0d090', sol2: '#e3b873', clair: '#fbe6b4', chemin: '#dba766', eau: '#25b4c8', fond: '#1684a8', ecume: '#f2fffa', ciel: ['#6fcbe6', '#ffe9b8'], amb: { ciel: '#dff2ff', sol: '#d09a5a', forceCiel: 1.4, soleil: '#fff0cc', force: 3.6, contre: '#a8d4ff' }, part: 'pollen' },
    banquise: { sol: '#dcecf4', sol2: '#c3dcea', clair: '#f8fdff', chemin: '#a9cbdd', eau: '#2b80b4', fond: '#1b5c8c', ecume: '#ffffff', ciel: ['#6fa8d0', '#e8f6fb'], amb: { ciel: '#e2f0ff', sol: '#9cc0d8', forceCiel: 1.3, soleil: '#fff4e2', force: 3, contre: '#9fc4ff' }, part: 'neige' },
    canyon: { sol: '#dc9a5c', sol2: '#c9824a', clair: '#efb87c', chemin: '#f0cb94', eau: '#ff7a1c', fond: '#ffb52e', ecume: '#ffe27a', ciel: ['#f0a058', '#ffe0a8'], amb: { ciel: '#ffe6cc', sol: '#b5653a', forceCiel: 1.3, soleil: '#ffe2b8', force: 3.6, contre: '#ff9a6a' }, part: 'braises', lave: true },
    grotte: { sol: '#9187b8', sol2: '#7b70a6', clair: '#ada3d0', chemin: '#c4b3cf', eau: '#24c4b4', fond: '#168a9c', ecume: '#d8fff6', ciel: ['#3a3160', '#7a6cb0'], amb: { ciel: '#cfc2ff', sol: '#5a4a90', forceCiel: 1.35, soleil: '#e6dcff', force: 2.5, contre: '#4fe0d0', forceContre: 1.6 }, part: 'spores', nuit: true }
  };
  const NOMS = { bois: 'bois', bambou: 'bambou', pierre: 'pierre', roche: 'roche rouge', corail: 'corail', mousse: 'mousse', palme: 'palmes', coquille: 'coquillages', glace: 'glace',
    neige: 'neige', argile: 'argile', paille: 'paille', os: 'os', peau: 'peaux de bête', cristal: 'cristal', champi: 'champignon', liane: 'lianes' };

  // ---------- le monde ----------
  const toile3 = document.querySelector('#monde');
  let w = null, fx = null, ombres = null, terreau = null, panne = false;
  try { w = K.monde({ canvas: toile3, transparent: true, ombres: 30, fov: 20 }); } catch (e) { panne = true; }
  const gCarte = new T.Group(), gJeu = new T.Group(), gVitrine = new T.Group();
  if (w) { w.scene.add(gCarte, gJeu, gVitrine); fx = K.effets(w.scene); terreau = fx.sol({ duree: 40 }); ombres = K.ombresNuages(w.scene, { l: 90, h: 70, echelle: 50 }); }
  const cam = w && w.cam; let vueCam = '';
  function camera(nom, decor) { if (ombres && nom !== 'jeu') ombres.m.visible = false;
    const cle = nom === 'jeu' ? nom + EC : nom; if (vueCam === cle) return; vueCam = cle;
    if (nom === 'jeu') { cam.clearViewOffset(); cam.fov = 2 * Math.atan(LT / P / (16 / 9) / 2 / D) * 180 / Math.PI; cam.near = D - 80; cam.far = D + 70; cam.position.set(0, SIN * D, COS * D); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); }
    else { cam.fov = 21; cam.near = 1; cam.far = 260; cam.position.set(0, 11, 38); cam.lookAt(0, 3.4, 0); if (nom === 'reduit') cam.setViewOffset(1600, 900, 800 - 1240 / 0.7, 450 - 335 / 0.7, 1600 / 0.7, 900 / 0.7); else cam.setViewOffset(1600, 900, -338, 0, 1600, 900); }
    cam.updateProjectionMatrix();
  }
  function taille(echelle) { if (!w) return; w.taille(Math.max(320, Math.round(L * echelle)), Math.max(180, Math.round(H * echelle))); }

  // ---------- joueurs : couleurs, symboles, personnages ----------
  const ORDRE = K.SYMBOLES.slice(0, 8), SYMBOLES = ORDRE.slice(), ORIGINE = K.JOUEURS.slice(0, 8).map(j => typeof j === 'string' ? j : j.couleur || j[0]), COULEURS = ORIGINE.slice(), TETES = [0, 1, 2, 3, 4, 5, 6, 7];
  function couleurs(liste, signes) { ORIGINE.forEach((k, i) => { COULEURS[i] = liste && /^#[0-9a-f]{6}$/i.test(liste[i] || '') ? liste[i] : k; SYMBOLES[i] = signes && signes[i] || ORDRE[i]; }); }
  function tetes(liste) { // les places sans choix (robots) prennent un personnage encore libre
    const pris = new Set(); for (let i = 0; i < 8; i++) { const v = liste[i]; TETES[i] = Number.isInteger(v) && v >= 0 && v < 20 ? v : -1; pris.add(TETES[i]); }
    for (let i = 0; i < 8; i++) if (TETES[i] < 0) { let k = i, n = 0; while (pris.has(k) && n++ < 8) k = (k + 1) % 8; TETES[i] = k; pris.add(k); }
  }
  const troupe = []; let foule = false; // à plus de quatre, des personnages plus légers à dessiner
  function perso(i) { // un personnage par place, refait seulement quand son visage ou sa couleur change
    const cle = [TETES[i], COULEURS[i], SYMBOLES[i], foule].join(); let q = troupe[i];
    if (!q || q.cle !== cle) {
      if (q) q.p.jette();
      const p = K.bonhomme(TETES[i], { couleur: COULEURS[i], symbole: SYMBOLES[i], finesse: foule ? 0.45 : 0.7 }); p.taille(TAILLE);
      const o = new T.Group(), rond = K.anneau(COULEURS[i], 1.05), signe = K.pastille(SYMBOLES[i], COULEURS[i], 0.95); o.add(p.racine, rond, signe); signe.position.y = 4;
      if (q) { q.o.removeFromParent(); }
      q = troupe[i] = { cle, p, o, rond, signe, neuf: 1.4, a: 0 };
    }
    return q;
  }

  // ---------- petites images tirées des formes 3D, pour le bandeau ----------
  const images = new Map(); let studio = null;
  function image(cle, faire, h, y, ry) {
    if (images.has(cle)) return images.get(cle);
    const c = document.createElement('canvas'); c.width = c.height = 128;
    if (!w) { images.set(cle, c); return c; }
    if (!studio) { studio = { s: new T.Scene(), c: new T.PerspectiveCamera(20, 1, 1, 60) }; const l = new T.DirectionalLight('#fff1d6', 3.4); l.position.set(-5, 9, 7); studio.s.add(new T.HemisphereLight('#dfe9ff', '#b9783f', 1.6), l); }
    const o = faire(); o.rotation.y = ry || 0; studio.s.add(o); studio.c.position.set(0, y + h * 1.1, h * 3); studio.c.lookAt(0, y, 0);
    const r = w.rendu, s = 128 / r.getPixelRatio(); r.setViewport(0, 0, s, s); r.setScissor(0, 0, s, s); r.setScissorTest(true); r.setClearColor(0, 0); r.clear(); r.render(studio.s, studio.c);
    c.getContext('2d').drawImage(toile3, 0, toile3.height - 128, 128, 128, 0, 0, 128, 128);
    r.setScissorTest(false); r.setViewport(0, 0, w.L, w.H); studio.s.remove(o); images.set(cle, c); return c;
  }
  const icone = (cat, nom) => image('o' + cat + (nom || ''), () => K.pose(Formes.objet(cat, nom)), { poteau: 3.6, planche: 1.9, porte: 1.6, toit: 1.9, hisse: 1.7 }[cat] || 1.6, { porte: 0.7, poteau: 0, planche: 0.1, hisse: 0.7 }[cat] === undefined ? 0.45 : { porte: 0.7, poteau: 0, planche: 0.1, hisse: 0.7 }[cat], cat === 'poteau' ? 0.6 : 0.35);
  const portrait = i => image('p' + [TETES[i], COULEURS[i], SYMBOLES[i]].join(), () => { const q = K.bonhomme(TETES[i], { couleur: COULEURS[i], symbole: SYMBOLES[i], finesse: 0.6 }); q.joue('repos', 0); return q.racine; }, 1.75, 1.95, 0.25);

  // ---------- outils de scène ----------
  const cache = new Map(), modele = (cle, faire, trait) => { if (!cache.has(cle)) { const g = K.soude(faire()); cache.set(cle, g); } return K.pose(cache.get(cle), { trait: trait === undefined ? K.TRAIT_GROS : trait }); };
  const FONDU = w && K.matiere({ vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false }, null);
  function fondre(o, oui) { if (!oui && !o.userData.fondu) return; o.userData.fondu = oui; o.traverse(m => { if (!m.isMesh) return; if (m.material === K.MAT && oui) m.material = FONDU; else if (m.material === FONDU && !oui) m.material = K.MAT; else if (m.material.side === T.BackSide && m.parent.isMesh) m.scale.setScalar(oui ? 0 : 1); }); }
  const tigeGeo = w && new T.CylinderGeometry(1, 1, 1, 8), corde3 = () => { const m = new T.Mesh(tigeGeo, K.toon({ color: '#d9a86a' })); m.castShadow = true; return m; };
  const haut3 = new T.Vector3(0, 1, 0), d3 = new T.Vector3();
  const relier = (m, a, b, r) => { d3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = d3.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(haut3, d3.divideScalar(l || 1)); m.scale.set(r, l, r); };
  const halo = (() => { const m = {}; return (coul, r, f) => { if (!m[coul]) { const t = K.toile(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.4, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); m[coul] = new T.MeshBasicMaterial({ map: t, color: coul, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); } const o = new T.Mesh(new T.PlaneGeometry(2, 2), m[coul]); o.rotation.x = -Math.PI / 2; o.position.y = 0.05; o.scale.setScalar(r); o.renderOrder = 2; return o; }; })();

  // ---------- le sol peint ----------
  const BL = 90, BH = 70, KT = 1.2; // marges du sol autour du terrain, et finesse de la peinture
  function peindre(decor, graine, suite, L = 1600, H = 900) {
    const p = PALETTES[decor], r = hasard(graine), R = (a, b) => a + r() * (b - a);
    return K.toile(Math.round((L + 2 * BL) * KT), Math.round((H + 2 * BH) * KT), g => {
      g.scale(KT, KT); g.translate(BL, BH); g.lineCap = g.lineJoin = 'round';
      const tache = (x, y, s, c, k = 0.6) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, q = s * R(0.72, 1.15); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * k); } g.closePath(); g.fill(); };
      const f = g.createRadialGradient(L * 0.475, H * 0.478, 60, L / 2, H / 2, L * 0.656); f.addColorStop(0, p.clair); f.addColorStop(0.45, p.sol); f.addColorStop(1, p.sol2); g.fillStyle = f; g.fillRect(-BL, -BH, L + 2 * BL, H + 2 * BH);
      g.globalAlpha = 0.09; for (let i = 0; i < 240; i++) tache(R(-60, L + 60), R(-40, H + 40), R(20, 130), i % 3 ? p.sol2 : p.clair);
      for (let i = 0; i < 150; i++) { const x = R(0, L), y = R(0, H), l = R(40, 190); g.globalAlpha = R(0.08, 0.24); g.strokeStyle = i % 2 ? p.clair : p.sol2; g.lineWidth = R(2, 7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + R(-15, 15), x + l, y + R(-9, 9)); g.stroke(); }
      g.globalAlpha = 1; suite(g, { p, r, R, tache });
      for (let i = 0; i < 700; i++) { g.globalAlpha = R(0.1, 0.3); g.fillStyle = '#5a3214'; g.fillRect(R(0, L), R(0, H), R(1, 3.5), R(1, 2.5)); }
      g.globalAlpha = 0.28; g.strokeStyle = '#6b3d1c'; g.lineWidth = 1.8; for (let i = 0; i < 26; i++) { let x = R(0, L), y = R(150, H); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += R(-26, 26), y += R(-15, 15)); g.stroke(); } g.globalAlpha = 1;
    });
  }
  const dallage = (g, o, x, y, a, b) => { // quelques dalles usées, comme sur le sol de Kayou
    const { r, R, p } = o; for (let j = -4; j <= 4; j++) for (let i = -6; i <= 6; i++) { const u = x + (i + (j & 1 ? 0.5 : 0)) * 44 + R(-6, 6), v = y + j * 29 + R(-4, 4), d = Math.hypot((u - x) / a, (v - y) / b); if (d > 0.93 || r() < 0.12 + d * 0.3) continue;
      const c = nuance(p.chemin, R(0.8, 1.04)), pts = Array.from({ length: 7 }, (_, k) => [u + Math.cos(k / 7 * TAU) * 21 * R(0.84, 1.06), v + Math.sin(k / 7 * TAU) * 14 * R(0.84, 1.06)]), tr = (dx, dy) => { g.beginPath(); pts.forEach(q => g.lineTo(q[0] + dx, q[1] + dy)); g.closePath(); };
      g.globalAlpha = 0.45; g.fillStyle = '#5a3214'; tr(1.5, 4); g.fill(); g.globalAlpha = 1; g.fillStyle = c; tr(0, 0); g.fill(); g.globalAlpha = 0.6; g.strokeStyle = '#fff3d0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...pts[4]); g.lineTo(...pts[5]); g.lineTo(...pts[6]); g.stroke(); g.globalAlpha = 1; } };

  // ---------- la carte ----------
  let decorActuel = null, scene = null;
  const jeter = []; // formes propres à la carte en cours
  function vider(g) { for (const o of g.children.slice()) g.remove(o); }
  const eauMat = {}, tEau = { value: 0 };
  function matEau(map, lave) { const m = new T.MeshBasicMaterial({ map, toneMapped: false }); m.onBeforeCompile = s => { s.uniforms.uT = tEau; s.fragmentShader = 'uniform float uT;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 q=vMapUv*vec2(62.,36.);float a=sin(q.x+uT*.8+sin(q.y*1.3+uT*.5)*1.3)+sin(q.y*1.7-uT*.6+sin(q.x*.8-uT*.3)*1.4);float f=1.-smoothstep(.03,.1,abs(abs(a)-.9));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(' + (lave ? '1.,.93,.5' : '.92,1.,1.') + '),f*' + (lave ? '.55' : '.3') + ');'); }; return m; }

  function fond(carte, equipes) {
    if (!w) return {};
    LT = carte.L; HT = carte.H; EC = carte.echelle; foule = EC > 1; const L = LT, H = HT, E = EC;
    { const o = w.soleil.shadow.camera, d = E > 1 ? 37 : 30; if (o.right !== d) { o.left = o.bottom = -d; o.right = o.top = d; o.updateProjectionMatrix(); } }
    const decor = carte.decor, p = PALETTES[decor], graine = Math.floor(carte.site.x * 97 + carte.site.y), r = hasard(graine), { parc, sites, scies, enclos } = carte, duel = sites.length > 1;
    for (const g of jeter.splice(0)) g.dispose(); if (scene) for (const c of scene.cabanes) c.jette();
    vider(gCarte); vider(gJeu); fx.vide(); decorActuel = decor;
    const geoK = g => { jeter.push(g); return g; };
    // chemins de terre battue : ils suivent les vrais trajets entre les lieux
    const chemin = (de, vers, ray) => {
      const ch = carte.champ(vers, ray, 0), { CASE } = Carte, NX = carte.nx; let k = carte.index(de.x, de.y + 40); const pts = [[de.x, de.y]]; if (ch[k] > 1e8) k = carte.index(de.x + 90, de.y + 50);
      for (let n = 0; n < 200 && ch[k] < 1e8; n++) { let m = ch[k], q = -1; for (const d of [-1, 1, -NX, NX, -NX - 1, -NX + 1, NX - 1, NX + 1]) if (ch[k + d] < m) { m = ch[k + d]; q = k + d; } if (q < 0) break; k = q; pts.push([(k % NX + 0.5) * CASE, (Math.floor(k / NX) + 0.5) * CASE]); }
      pts.push([vers.x, vers.y]); return pts.filter((q, i) => i % 3 === 0 || i === pts.length - 1);
    };
    const voisine = s => scies.reduce((a, b) => Math.hypot(a.x - s.x, a.y - s.y) <= Math.hypot(b.x - s.x, b.y - s.y) ? a : b);
    const voies = [...scies.map(s => chemin(parc, s, 90)), ...sites.map(s => chemin(voisine(s), s, 175)), ...sites.map(s => chemin(parc, s, 175))];
    const places = [duel ? [parc.x, parc.y, 235, 128] : [parc.x, parc.y, 105, 70], ...scies.map(s => [s.x, s.y + 6, 120, 60]), ...sites.map(s => [s.x, s.y + 10, 178, 68])];
    const contourEau = (g, m) => {
      g.beginPath(); const lin = (x, y) => g.lineTo(x, y);
      if (carte.eau === 'lac') for (let a = 0; a < TAU; a += 0.08) { const u = m + Math.sin(a * 5) * 3; lin(carte.o.x + Math.cos(a) * (carte.o.rx + u), carte.o.y + Math.sin(a) * (carte.o.ry + u)); }
      else if (carte.eau === 'riviere') { for (let y = -90; y <= H + 90; y += 14) lin(carte.axe(y) - 48 - m, y); for (let y = H + 90; y >= -90; y -= 14) lin(carte.axe(y) + 48 + m, y); }
      else { for (let x = -110; x <= L + 110; x += 14) lin(x, carte.axe(x) - 40 - m); for (let x = L + 110; x >= -110; x -= 14) lin(x, carte.axe(x) + 40 + m); }
      g.closePath();
    };
    const tex = peindre(decor, graine, (g, o) => {
      const terre = (e, a) => { const t = document.createElement('canvas'); t.width = L; t.height = H; const q = t.getContext('2d'); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = q.fillStyle = p.chemin; q.lineWidth = 44 + e; for (const v of voies) { q.beginPath(); q.moveTo(...v[0]); for (let i = 1; i < v.length - 1; i++) q.quadraticCurveTo(v[i][0], v[i][1], (v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2); q.lineTo(...v.at(-1)); q.stroke(); } for (const [x, y, u, k] of places) { q.beginPath(); q.ellipse(x, y, u + e / 2, k + e / 2, 0, 0, TAU); q.fill(); } g.globalAlpha = a; g.drawImage(t, 0, 0); g.globalAlpha = 1; };
      Terrains.peindre(g, o, decor, L, H); terre(30, 0.25); terre(12, 0.4); terre(-6, 0.8);
      g.globalAlpha = 0.1; for (let i = 0; i < 90; i++) { const q = places[i % places.length], a = o.r() * TAU, d = Math.sqrt(o.r()); o.tache(q[0] + Math.cos(a) * q[2] * d, q[1] + Math.sin(a) * q[3] * d, o.R(10, 40), i % 2 ? '#7c4522' : '#fff6da'); } g.globalAlpha = 1;
      dallage(g, o, ...places[0]);
      for (const s of scies) { g.globalAlpha = 0.75; for (let i = 0; i < 60; i++) { const a = o.r() * TAU, d = Math.sqrt(o.r()) * 80; g.fillStyle = i % 2 ? '#e8bd7c' : '#c98a4e'; g.fillRect(s.x + Math.cos(a) * d, s.y + 10 + Math.sin(a) * d * 0.5, 6, 2.5); } } g.globalAlpha = 1;
      g.fillStyle = nuance(p.chemin, 0.86); g.beginPath(); g.roundRect(enclos.x - enclos.l / 2, enclos.y - enclos.h / 2, enclos.l, enclos.h, 6); g.fill(); g.lineWidth = 2.4; for (let i = 0; i < 90; i++) { const x = enclos.x + (o.r() - 0.5) * (enclos.l - 20), y = enclos.y + (o.r() - 0.5) * 146; g.strokeStyle = i % 2 ? '#eec65a' : '#c79a3c'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 13, y + (o.r() - 0.5) * 9); g.stroke(); }
      // la berge, puis le fond
      for (const [m, c, a] of [[22, nuance(p.sol2, 0.8), 0.35], [10, nuance(p.sol2, 0.7), 0.6], [0, p.lave ? '#6b2a1a' : nuance(p.sol2, 0.55), 1]]) { g.globalAlpha = a; g.fillStyle = c; contourEau(g, m); g.fill(); } g.globalAlpha = 1;
    }, L, H);
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.anisotropy = 4; jeter.push(tex);
    const LX = (L + 2 * BL) / P, LZ = (H + 2 * BH) / P / SIN, gs = geoK(new T.PlaneGeometry(LX, LZ, 220, 130)); gs.rotateX(-Math.PI / 2); { const q = gs.attributes.position; for (let i = 0; i < q.count; i++) { const b = carte.bordEau(q.getX(i) * P + L / 2, q.getZ(i) * P * SIN + H / 2), k = Math.max(0, Math.min(1, (5 - b) / 20)); q.setY(i, -1 * k * k * (3 - 2 * k)); } gs.computeVertexNormals(); }
    const ms = K.toon({ map: tex }); jeter.push(ms); const sol = new T.Mesh(gs, ms); sol.receiveShadow = true; gCarte.add(sol);
    const te = K.toile(1024, 576, g => { g.scale(1024 / (L + 2 * BL), 576 / (H + 2 * BH)); g.translate(BL, BH); g.fillStyle = p.ecume; g.fillRect(-BL, -BH, L + 2 * BL, H + 2 * BH); for (const [m, c] of [[-9, melange(p.eau, p.ecume, 0.35)], [-14, p.eau], [-26, melange(p.eau, p.fond, 0.6)], [-36, p.fond]]) { g.fillStyle = c; contourEau(g, m); g.fill(); } });
    const me = matEau(te, p.lave), eau = new T.Mesh(geoK(new T.PlaneGeometry(LX, LZ)), me); jeter.push(te, me); eau.rotation.x = -Math.PI / 2; eau.position.y = -0.34; gCarte.add(eau);

    // relief fixe, réuni en une seule forme
    const fixe = [], ici = (l, x, y, e = 1, ry = 0, h = 0) => { const g = K.soude(l); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(X(x), h, Z(y)), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(e, e, e))); fixe.push(g); };
    const surEau = (x, y, m) => carte.bordEau(x, y) < m;
    (E > 1 ? [[-6, 2.4, 3.6], [58, 2.1, 2.8], [116, 1.8, 2], [170, 1.35, 1.15]] : [[-6, 2.4, 3.4], [62, 1.9, 2.4], [128, 1.35, 1.15]]).forEach(([y, ray, h], n) => { for (let x = -40 + n * 30; x < L + 60; x += 62 + r() * 34) { if (surEau(x, y, 60)) continue; ici(Formes.roc(decor, ray * (0.8 + r() * 0.4), h * (0.75 + r() * 0.6), Math.floor(r() * 90)), x, y + r() * 14, 1, r() * 0.8 - 0.4); } });
    for (const x of [-14, L + 14]) for (let y = 190; y < H - 40; y += 58 + r() * 30) if (!surEau(x, y, 40)) ici(Formes.roc(decor, 0.8 + r() * 0.35, 0.9 + r() * 0.8, Math.floor(r() * 90)), x, y, 1, r() * 6);
    for (let x = 0; x < L; x += 90 + r() * 90) if (!surEau(x, H, 40)) ici(Formes.roc(decor, 0.6 + r() * 0.4, 0.4 + r() * 0.35, Math.floor(r() * 90)), x, H - 4, 1, r() * 6);
    for (let i = 0, n = 0; i < 900 && n < 46; i++) { const x = r() * L, y = 170 * E + r() * 720 * E, b = carte.bordEau(x, y); if (b > 12 || b < 2 || carte.surPont(x, y, -26)) continue; n++; ici([M(K.caillasse(0.3 + r() * 0.28, i, 1), Formes.ROCS[decor][n % 2], [0, 0.03, 0], undefined, [1.2, 0.7, 1], 1)], x, y, 1, r() * 6); }
    Terrains.relief(decor, { ici, L, E, surEau });
    for (const q of carte.ponts) { // ponts de rondins et de cordes
      const v = carte.eau === 'riviere', l = v ? q.l - 60 : q.l, h = v ? q.h : q.h - 50, n = Math.floor((v ? l : h) / 20), pas = (v ? l : h) / n, tr = ((v ? h : l) + 6) / P / (v ? SIN : 1);
      for (let i = 0; i < n; i++) { const a = -(v ? l : h) / 2 + (i + 0.5) * pas; ici([M(Formes.rondin(0.27, tr + r() * 0.3, 8, 1), nuance('#a5622f', 0.85 + r() * 0.35), [0, 0, 0], v ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2], 1, 4)], q.x + (v ? a : 0), q.y + (v ? 0 : a), 1, 0, -0.08); }
      for (const s of [-1, 1]) { const co = [-1, 0, 1].map(k => v ? [q.x + k * l / 2, q.y + s * (h / 2 - 6)] : [q.x + s * (l / 2 - 6), q.y + k * h / 2]); co.forEach(([x, y]) => ici([M(Formes.rondin(0.17, 1.35, 8, 1), '#8f5228', [0, 0.6, 0]), ...Formes.ligature([0, 1, 0], 0.19)], x, y)); for (let k = 0; k < 2; k++) { const a = co[k], b = co[k + 1]; fixe.push(M(K.boyau([[X(a[0]), 1.05, Z(a[1])], [X((a[0] + b[0]) / 2), 0.72, Z((a[1] + b[1]) / 2)], [X(b[0]), 1.05, Z(b[1])]], [0.07, 0.07, 0.07], 6, 4), Formes.CORDE)); } }
    }
    const pieu = (x, y, h) => ici([M(Formes.rondin(0.2, h, 8, 1), nuance('#a5622f', 0.86 + r() * 0.3), [0, h / 2, 0], undefined, 1, 4), M(K.cone(0.2, 0.36, 8), Formes.COUPE, [0, h + 0.17, 0])], x, y);
    for (const b of carte.barrieres) { if (b.l > b.h) { for (let x = b.x - b.l / 2 + 7; x <= b.x + b.l / 2 - 5; x += 15) pieu(x, b.y, 1.15 + r() * 0.3); ici([M(Formes.rondin(0.07, b.l / P, 6, 1), Formes.CORDE, [0, 0.85, 0.22], [0, 0, Math.PI / 2])], b.x, b.y); } else for (let y = b.y - b.h / 2 + 10; y <= b.y + b.h / 2; y += 12) pieu(b.x, y, 1.15 + r() * 0.3); }
    { const f = K.soude(fixe); lisseJeter(f); const m = K.pose(f); m.receiveShadow = true; gCarte.add(m); }
    function lisseJeter(g) { geoK(g); }
    // touffes et galets de camp
    const semis = [...carte.details.filter(q => !places.some(([a, b, u, k]) => ((q.x - a) / u) ** 2 + ((q.y - b) / k) ** 2 < 0.9) && !voies.some(v => v.some(z => Math.hypot(z[0] - q.x, z[1] - q.y) < 34)))]; for (let i = 0; i < 70; i++) { const y = i < 40 ? 142 * E + r() * 26 : 852 * E + r() * 40, x = r() * L; if (!surEau(x, y, 20)) semis.push({ x, y, v: r(), g: r() }); }
    for (const v of [0, 1]) { const l = semis.filter(q => (q.v < 0.35) === !!v); if (!l.length) continue; const cle = 'touffe' + decor + v; if (!cache.has(cle)) cache.set(cle, K.soude(Formes.touffe(decor, v))); const m = K.instances(cache.get(cle), l.length, { trait: null }); l.forEach((q, i) => m.place(i, X(q.x), 0, Z(q.y), q.g * 6, 0.75 + q.g * 0.6)); m.maj(); gCarte.add(m); }
    if (equipes) { const n = 26, m = K.instances(cache.get('galet') || cache.set('galet', K.soude([M(K.caillasse(0.34, 3, 1), '#ffffff', [0, 0.06, 0], undefined, [1.1, 0.6, 1], 1)])).get('galet'), n * sites.length, { trait: K.TRAIT_FIN }); sites.forEach((s, k) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; m.place(k * n + i, X(s.x + Math.cos(a) * 180), 0, Z(s.y + 12 + Math.sin(a) * 74), i, 0.85 + (i % 3) * 0.15); m.teinte(k * n + i, i % 2 ? equipes[k].couleur : melange(equipes[k].couleur, '#ffffff', 0.45)); } }); m.maj(); gCarte.add(m); }

    // tout ce qui bouge ou change pendant la partie
    const S = scene = { carte, arbres: [], sources: [], cabanes: [], plaques: [], scies: [], cordes: [], objets: new Map(), troncs: [], jalons: [], halos: [], fanions: [], perdu: 0 };
    carte.arbres.forEach(a => { const g3 = decor === 'canyon' && a.v < 0.5 ? K.cactus(1.75 * a.t) : modele('arbre' + DECORS[decor].arbre + Math.floor(a.v * 3), () => Formes.arbre(DECORS[decor].arbre, (Math.floor(a.v * 3) + 0.5) / 3)); g3.position.set(X(a.x), 0, Z(a.y)); if (!(decor === 'canyon' && a.v < 0.5)) g3.scale.setScalar(a.t); g3.rotation.y = a.v * 6; gJeu.add(g3); S.arbres.push({ a, m: g3 }); if (decor === 'grotte') { const h = halo(a.v < 0.34 ? '#ff6fae' : a.v < 0.67 ? '#2fd0bd' : '#9a7bff', 3.2); h.position.set(X(a.x), 0.06, Z(a.y)); gCarte.add(h); } });
    carte.sources.forEach(s => { const g = new T.Group(); g.position.set(X(s.x), 0, Z(s.y)); gJeu.add(g); const l = [0, 1, 2, 3].map(k => { const m = modele('src' + s.materiau + k, () => Formes.source(s.materiau, k)); m.visible = false; g.add(m); return m; }); S.sources.push({ s, g, l }); });
    carte.plaques.forEach(d => { const g = new T.Group(); g.position.set(X(d.x), 0, Z(d.y)); const dalle = (c, m, k) => modele('dalle' + k, () => { const R = m, L3 = [M(K.dalle(2.1, 0.32, 2.1, 7, 0.93, 0.05), c, [0, 0, 0], undefined, 1, 1), M(new T.CylinderGeometry(0.5, 0.55, 0.05, 14), R, [0, 0.33, 0.15], undefined, 1, 0)]; for (const [x, a] of [[-0.42, 0.35], [-0.15, 0.12], [0.16, -0.12], [0.42, -0.35]]) L3.push(M(K.pilule(0.1, 0.5), R, [x * 1.1, 0.33, -0.52], [Math.PI / 2, 0, a], [1, 1, 0.3], 0)); L3.push(M(K.pilule(0.1, 0.4), R, [0.62, 0.33, 0.05], [Math.PI / 2, 0, -1], [1, 1, 0.3], 0)); return L3; }); const a = dalle('#b7ada2', TERRE, 'a'), b = dalle('#ffc93c', '#fff3d6', 'b'); g.add(a, b); gJeu.add(g); S.plaques.push({ g, a, b }); });
    { const q = carte.portail, g = new T.Group(); g.position.set(X(q.x), 0, Z(q.y)); const l = []; for (let i = 0; i < 6; i++) { const x = (-q.l / 2 + 10 + i * 15) / P; l.push(M(Formes.rondin(0.2, 1.5, 8, 1), i % 2 ? '#e8bd7c' : '#ffc93c', [x, 0.75, 0], undefined, 1, 4), M(K.cone(0.2, 0.36, 8), TERRE, [x, 1.67, 0])); } l.push(M(Formes.rondin(0.1, q.l / P, 6, 1), OS, [0, 0.95, 0.22], [0, 0, Math.PI / 2], 1, 6)); const m = K.pose(l, { trait: K.TRAIT_GROS }); jeter.push(m.geometry); g.add(m); gJeu.add(g); S.portail = m; }
    scies.forEach(s => { const g = new T.Group(); g.position.set(X(s.x), 0, Z(s.y)); g.add(modele('chevalet', () => [-0.95, 0.95].flatMap(x => [M(Formes.rondin(0.13, 1.6, 8, 1), '#8f5228', [x, 0.62, 0], [0.62, 0, 0]), M(Formes.rondin(0.13, 1.6, 8, 1), '#a5622f', [x, 0.62, 0], [-0.62, 0, 0]), ...Formes.ligature([x, 0.78, 0], 0.17)]).concat([M(Formes.rondin(0.09, 1.9, 6, 1), '#8f5228', [0, 0.35, 0], [0, 0, Math.PI / 2])])));
      const bille = modele('bille', () => [Formes.tronc(3.2, 0.36, [0, 1.25, 0], [0, 0, Math.PI / 2])]), lame = modele('lame', () => { const l = [M(K.boyau([[-1.85, 0.15, 0], [0, 0.52, 0], [1.85, 0.15, 0]], [0.13, 0.16, 0.13], 8, 5, 1, 6), OS)]; for (let i = 0; i < 12; i++) { const x = -1.38 + i * 0.25; l.push(M(K.cone(0.16, 0.42, 4), i % 2 ? '#8fa0ad' : '#c3d0d8', [x, 0.2 + 0.3 * (1 - (x / 1.8) ** 2) - 0.2, 0], [Math.PI, 0.7, 0], [1, 1, 0.5], 5)); } for (const x of [-1.8, 1.8]) l.push(...Formes.ligature([x, 0.17, 0], 0.17, [0, 0, Math.PI / 2])); return l; });
      g.add(bille, lame); gJeu.add(g); S.scies.push({ g, bille, lame }); });
    S.bande = new T.Mesh(geoK(new T.PlaneGeometry(LX, 84 / P / SIN)), new T.MeshBasicMaterial({ color: DANGER, transparent: true, opacity: 0.35, depthWrite: false })); S.bande.rotation.x = -Math.PI / 2; S.bande.visible = false; S.bande.renderOrder = 2; gJeu.add(S.bande);
    sites.forEach((s, k) => { if (equipes) { const g = new T.Group(); g.position.set(X(s.x + (s.x < L / 2 ? -1 : 1) * 158), 0, Z(s.y - 14)); const mat = modele('mat', () => [M(Formes.rondin(0.13, 5, 8, 1), '#8f5228', [0, 2.5, 0]), M(K.boule(0.24, 10, 8), OS, [0, 5.1, 0]), ...Formes.ligature([0, 4.7, 0], 0.16), ...Formes.ligature([0, 3.6, 0], 0.16)]); const f = K.pose([M(K.dalle(1.9, 1.15, 0.08, k + 2, 1, 0.14), equipes[k].couleur, [0.98, 0, 0], undefined, 1, 0)], { trait: K.TRAIT_GROS }); jeter.push(f.geometry); f.position.y = 3.58; f.rotation.y = s.x < L / 2 ? 0 : Math.PI; g.add(mat, f); gJeu.add(g); S.fanions.push(f); } });
    for (let i = 0; i < 24; i++) { const j = K.anneau(SOLEIL, 0.95); j.visible = false; gJeu.add(j); S.jalons.push(j); }
    // le mammouth et le chapardeur sont prêts d'avance : pas d'à-coup à leur arrivée
    S.mam = K.bete('mammouth', { finesse: 0.7 }); S.mam.scale.setScalar(1.25); S.bete = Formes.bete(DECORS[decor].voleur); S.bete.pos = { x: 0, y: 0 }; S.mam.position.z = S.bete.position.z = 60; gJeu.add(S.mam, S.bete);
    ambiance(decor, 0); return S;
  }

  let ambVue = '';
  function ambiance(decor, tard, eclair) {
    const k = Math.round(tard * 20) / 20, cle = decor + k + !!eclair; if (cle === ambVue) return; ambVue = cle;
    const a = PALETTES[decor].amb, n = k * 0.75;
    w.ambiance({ ciel: melange(a.ciel, '#7f9fd8', n), sol: melange(a.sol, '#3d4a70', n), forceCiel: a.forceCiel * (eclair ? 2.6 : 1 - n * 0.15), soleil: melange(a.soleil, '#a9bfe8', n), force: a.force * (eclair ? 1.3 : 1 - n * 0.6), contre: a.contre, forceContre: a.forceContre || 0.9 });
  }

  // ---------- effets ----------
  class Effets {
    constructor() { this.mots = []; this.tremble = 0; }
    jet(x, y, n, coul, v) { if (fx) fx.eclate(X(x), 1, Z(y + 20), coul, Math.min(24, n), v / 55, 0.16, 0.6); }
    poussiere(x, y, n) { if (fx) fx.poussiere(X(x), Z(y), Math.min(5, n)); }
    choc(x, y, coul, r) { if (fx) { fx.etoile(X(x), 1.8, Z(y + 34), coul, (r || 62) / 34); fx.onde(X(x), Z(y + 34), (r || 62) / 24, '#fff3d6'); terreau.marque(X(x), Z(y + 34), (r || 62) / 40, { force: 0.3 }); } }
    mot(t, x, y, coul, taille) {
      if (taille >= 46) while (this.mots.some(m => m.taille >= 46 && m.age < m.duree * 0.8 && Math.abs(m.y - y) < 60)) y += 72;
      this.mots.push({ t, x, y, coul, taille: taille || 26, age: 0, duree: t.length > 18 ? 2.6 : 1.1, a: (Math.random() - 0.5) * (t.length > 18 ? 0.03 : 0.16) }); if (this.mots.length > (EC > 1 ? 13 : 9)) this.mots.shift();
    }
    maj(dt) { this.tremble = Math.max(0, this.tremble - dt * 30); for (const m of this.mots) m.age += dt; this.mots = this.mots.filter(m => m.age < m.duree); if (fx) fx.vit(dt); }
    dessiner() { for (const m of this.mots) { const u = m.age / m.duree, e = Math.min(1, m.age * 7), s = 0.5 + 0.5 * e + 0.25 * Math.sin(Math.min(1, m.age * 5) * Math.PI); c.save(); c.globalAlpha = Math.min(1, (1 - u) * 4); c.font = police(m.taille, 1); const l = c.measureText(m.t).width / 2 + 14; c.translate(Math.max(l, Math.min(LT - l, m.x)), Math.max(120 * EC, m.y - 34 * Math.sqrt(u))); c.rotate(m.a); c.scale(s, s); texte(m.t, 0, 0, m.taille, m.coul, { titre: true, bord: Math.max(8, m.taille * 0.24) }); c.restore(); } }
  }

  // ---------- la partie : le monde ----------
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let dernier = 0;
  function monde(p, v) {
    const S = scene, t = v.t, dt = Math.max(0, Math.min(0.1, t - dernier)); dernier = t;
    const carte = p.carte, pal = PALETTES[carte.decor], tard = Math.max(0, 1 - p.temps / Partie.REGLES.orage), nuit = pal.nuit || tard > 0;
    gVitrine.visible = false; gCarte.visible = gJeu.visible = true; camera('jeu'); w.scene.background = null; w.scene.fog = null;
    v.eclair = tard > 0 && Math.sin(t * 1.7) > 0.985 && !v.calme; ambiance(carte.decor, tard, v.eclair); tEau.value = t; ombres.m.visible = !!Terrains.OMBRE[carte.decor]; ombres.va(t * (1 + tard), Terrains.OMBRE[carte.decor] * (1 + tard * 0.8));
    const tr = v.effets.tremble / P * 0.5; cam.position.x = (Math.random() - 0.5) * tr; cam.position.z = COS * D + (Math.random() - 0.5) * tr;

    for (const { a, m } of S.arbres) { fondre(m, p.joueurs.some(j => Math.abs(j.x - a.x) < 62 && j.y < a.y - 6 && j.y > a.y - 118 * a.t) || p.objets.some(o => Math.abs(o.x - a.x) < 44 && o.y < a.y && o.y > a.y - 100 * a.t)); }
    for (const { s, g, l } of S.sources) { l.forEach((m, k) => { m.visible = k === s.reste; }); const u = s.secousse > 0 ? Math.sin(s.secousse * 60) * 0.12 : 0; g.position.x = X(s.x) + u; g.scale.set(1 + u * 0.6, 1 - u * 0.6, 1); }
    S.plaques.forEach(q => { q.a.visible = !p.ouvert; q.b.visible = !!p.ouvert; q.b.position.y = -0.16; });
    S.portail.position.y += ((p.ouvert ? -1.75 : 0) - S.portail.position.y) * Math.min(1, dt * 12);
    let nj = 0; const jalon = q => { const m = S.jalons[nj++]; if (!m) return; m.visible = true; m.position.set(X(q.x), 0.06, Z(q.y)); m.scale.setScalar(1 + Math.sin(t * 6) * 0.1); };
    p.scies.forEach((s, i) => { const q = S.scies[i], dep = s.tronc ? (s.dernier === 0 ? -0.42 : s.dernier === 1 ? 0.42 : 0) : 0; q.bille.visible = !!s.tronc; q.lame.position.x += (dep - q.lame.position.x) * Math.min(1, dt * 14); q.lame.position.y = s.tronc ? 1.5 - 0.45 * s.traits / Partie.REGLES.traits : 0.95; if (s.tronc) [0, 1].forEach(k => { if (!p.occupant({ type: 'scie', scie: s }, k)) jalon(s.places[k]); }); });
    // les cabanes
    p.camps.forEach((m, i) => {
      let C = S.cabanes[i]; if (!C) { C = S.cabanes[i] = Formes.cabane(m.cabane); C.position.set(X(m.site.x), 0, Z(m.site.y)); gJeu.add(C);
        C.cordes = m.cordes.map((k, n) => { const g = new T.Group(), x = X(k.x + (n ? -26 : 26)), z = Z(k.y); const mat = modele('potence', () => [M(Formes.rondin(0.17, 5.2, 8, 1), '#8f5228', [0, 2.6, 0]), M(K.boule(0.26, 10, 8), OS, [0, 5.25, 0]), ...Formes.ligature([0, 4.9, 0], 0.2)]); mat.position.set(x, 0, z); const a = corde3(), b = corde3(); g.add(mat, a, b); gJeu.add(g); return { g, a, b, x, z, k, n }; }); }
      const e = etatCabane(m, v.hisses[i]); e.nuit = nuit; const cle = JSON.stringify([m.etape, m.fini, nuit, Object.values(m.fait).map(l => l.length)]);
      if (cle !== C.cle || Math.abs(e.hisse - (C.hisse || 0)) > 0.002) { if (C.cle && cle !== C.cle) C.rebond = 1; C.cle = cle; C.hisse = e.hisse; C.maj(e); if (C.userData.fondu) { C.userData.fondu = false; } }
      C.rebond = Math.max(0, (C.rebond || 0) - dt * 3); const s = m.secousse > 0 ? Math.sin(m.secousse * 30) * 0.05 : Math.sin(C.rebond * 14) * C.rebond * 0.05; C.scale.set(1 - s, 1 + s, 1 - s); C.anime(t);
      const cache_ = p.joueurs.some(j => Math.abs(j.x - m.site.x) < 135 && j.y < m.site.y - 30 && j.y > m.site.y - 205); if (cache_ !== !!C.userData.fondu) fondre(C, cache_);
      for (const q of C.cordes) { q.g.visible = m.reste('hisse') > 0; if (!q.g.visible) continue; const tire = Math.max(0, 1 - (p.t - m.appuis[q.n]) * 4) * 0.5, sx = X(m.site.x), f = Formes.CABANES[m.cabane]; relier(q.a, [q.x, 5, q.z], [sx + (q.n ? 1 : -1) * f.rx * 0.4, f.sol + f.haut + f.th * (0.25 + 0.7 * e.hisse), Z(m.site.y) - 0.4], 0.07); relier(q.b, [q.x, 5, q.z], [X(q.k.x), 1.7 - tire, q.z + 0.1], 0.08); if (!p.occupant({ type: 'corde', camp: m }, q.n)) jalon(q.k); }
    });
    for (; nj < S.jalons.length; nj++) S.jalons[nj].visible = false;
    S.fanions.forEach((f, i) => { f.rotation.x = Math.sin(t * 3 + i) * 0.12; });

    // objets, posés, lancés ou portés
    const vus = new Set();
    const montrerObjet = (o, x, y, z, ry, rx, e = 1) => { vus.add(o.id); let q = S.objets.get(o.id); const cle = o.cat + o.nom; if (!q || q.cle !== cle) { if (q) gJeu.remove(q.g); const g = new T.Group(); g.add(modele('obj' + cle, () => Formes.objet(o.cat, o.nom))); if (o.cat === 'deco' && (o.nom === 'torche' || o.nom === 'feu')) Formes.flamme(g, 0, o.nom === 'feu' ? 0.25 : 1.05, o.nom === 'feu' ? 0 : 0.14, 0.65); q = { g, cle, rond: o.cat !== 'materiau' && o.cat !== 'banane' ? K.anneau('#fff3d6', 1) : null }; if (q.rond) g.add(q.rond); gJeu.add(g); S.objets.set(o.id, q); } q.g.position.set(x, y, z); q.g.rotation.set(rx || 0, ry || 0, 0); q.g.scale.setScalar(e); if (q.rond) { q.rond.visible = y < 0.4; q.rond.material.opacity = 0.55 + Math.sin(t * 5) * 0.3; } };
    for (const o of p.objets) montrerObjet(o, X(o.x), HAUT(o.z || 0) + (o.vol ? 0.7 : o.cat === 'banane' ? 0.02 : 0.1 + Math.abs(Math.sin(t * 3 + o.id)) * 0.09), Z(o.y), o.vol ? o.rot : (o.id * 0.7) % 0.9 - 0.45, o.vol ? o.rot * 1.4 : 0, 1.08);
    for (const j of p.joueurs) if (j.porte) { const q = perso(j.i), s = Math.sin(j.pas * 0.09) * 0.06; montrerObjet(j.porte, X(j.x), 3.25 + s, Z(j.y), q.a * 0.35, 0, 1.12); }
    const vo = p.voleur; if (vo && vo.butin) montrerObjet(vo.butin.id ? vo.butin : { id: 'butin', cat: vo.butin.cat, nom: vo.butin.nom }, X(vo.x), S.bete ? S.bete.dos : 1.8, Z(vo.y), 0, 0, 0.95);
    for (const [id, q] of S.objets) if (!vus.has(id)) { gJeu.remove(q.g); S.objets.delete(id); }
    // troncs
    p.troncs.forEach((q, i) => { let m = S.troncs[i]; if (!m) { m = S.troncs[i] = new T.Group(); m.add(modele('objpoteau', () => Formes.objet('poteau'))); m.children[0].rotation.y = 0; gJeu.add(m); } m.visible = true; const a = q.porteurs[0], b = q.porteurs[1], h = a && b ? 3.3 : a || b ? 1.8 : 0.4; m.userData.h = (m.userData.h === undefined ? h : m.userData.h + (h - m.userData.h) * Math.min(1, dt * 14)); m.position.set(X(q.x), m.userData.h, Z(q.y)); m.rotation.order = 'YZX'; m.rotation.y = -Math.atan2(Math.sin(q.a) / SIN, Math.cos(q.a)); m.rotation.z = (a && !b ? -0.42 : b && !a ? 0.42 : 0) + (q.tension > 0 ? Math.sin(t * 50) * 0.05 : 0); });
    for (let i = p.troncs.length; i < S.troncs.length; i++) S.troncs[i].visible = false;
    // le chapardeur et le mammouth
    if (vo) { if (!S.bete) { S.bete = Formes.bete(DECORS[carte.decor].voleur); S.bete.pos = { x: vo.x, y: vo.y }; gJeu.add(S.bete); } const b = S.bete, dx = vo.x - b.pos.x, dy = vo.y - b.pos.y, va = Math.hypot(dx, dy); b.visible = true; if (va > 0.2) b.cap = Math.atan2(dx, dy / SIN); b.rotation.y = tourner(b.rotation.y, b.cap || 0, dt * 10); b.pos = { x: vo.x, y: vo.y }; b.position.set(X(vo.x), 0, Z(vo.y)); b.maj(dt, va > 0.05 ? 1 : 0); } else if (S.bete) S.bete.visible = false;
    const mm = p.mammouth; S.bande.visible = !!(mm && mm.alerte > 0);
    if (mm) { if (!S.mam) { S.mam = K.bete('mammouth', { finesse: 0.7 }); S.mam.scale.setScalar(1.25); gJeu.add(S.mam); } S.mam.visible = mm.alerte <= 0; S.mam.position.set(X(mm.x), 0, Z(mm.y)); S.mam.rotation.y = mm.sens * Math.PI / 2; S.mam.anime(dt, { v: 1.5 }); if (S.bande.visible) { S.bande.position.set(0, 0.05, Z(mm.y)); S.bande.material.opacity = 0.32 + Math.sin(t * 12) * 0.14; } } else if (S.mam) S.mam.visible = false;
    // joueurs
    for (const j of p.joueurs) personnage(p, j, t, dt, v);
    for (let i = p.joueurs.length; i < 8; i++) if (troupe[i]) troupe[i].o.visible = false;
    w.avance(dt); w.dessine();
  }
  const tourner = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * Math.min(1, k); };
  function personnage(p, j, t, dt, v) {
    const q = perso(j.i), o = q.o; if (o.parent !== gJeu) gJeu.add(o); o.visible = true;
    const vit = Math.hypot(j.vx, j.vy), corps = v.corps && v.corps[j.i], tenu = j.tenuPar !== null, R = Partie.REGLES;
    let cap = Math.atan2(j.dx || 0, (j.dy === undefined ? 1 : j.dy) / SIN); const site = j.camp.site;
    let nom = 'repos', opt = { v: 0 };
    if (p.finie && v.fini === undefined) v.fini = p.versus ? p.gagnant : p.gagne ? 0 : -1;
    const porteurDuo = j.tronc && j.tronc.porteurs[1 - j.bout], marche = vit > 30 || (porteurDuo && dist(j, q.avant || j) > 0.5);
    if (tenu) nom = 'transporte';
    else if (j.air) { nom = 'roule'; opt.q = t * 1.6 % 1; opt.tours = 1; }
    else if (j.etourdi > 0) { q.chute = q.chute === undefined ? 0 : q.chute + dt; nom = 'tombe'; opt.q = Math.min(1, 0.25 + q.chute * 5); }
    else if (p.finie) { nom = !p.versus && p.gagne || p.versus && j.camp.i === p.gagnant ? 'danse' : 'assomme'; opt.n = j.i * 2 % 8; cap = 0; }
    else if (j.elan > 0) { nom = 'pousse'; opt.v = 8; }
    else if (j.poste === 'scie' && j.scie) { nom = 'scie'; cap = j.scie.x > j.x ? Math.PI / 2 : -Math.PI / 2; }
    else if (j.poste === 'corde') { nom = 'corde'; cap = site.x > j.x ? Math.PI / 2 : -Math.PI / 2; }
    else if (j.porte || j.tronc || j.tient) { nom = 'porte'; opt.v = marche ? 5 : 0; }
    else if (j.recolte > 0) { nom = 'frappe'; opt.q = t * 3.2 % 1; opt.sens = Math.floor(t * 3.2) % 2 ? 1 : -1; const s = j.source && j.source.site || j.source; if (s && s.x !== undefined) cap = Math.atan2(s.x - j.x, (s.y - j.y) / SIN); }
    else if (marche) { nom = vit > 90 ? 'court' : 'marche'; opt.v = Math.min(9, vit / P * 1.05); }
    else if (q.neuf > 0) { q.neuf -= dt; nom = 'repos'; }
    if (j.etourdi <= 0) q.chute = undefined;
    q.avant = { x: j.x, y: j.y }; q.a = tourner(q.a, cap, dt * (nom === 'repos' ? 10 : 18)); q.p.joue(nom, dt, opt); q.p.racine.rotation.y = q.a;
    const base = tenu ? 3.1 : j.air ? HAUT(j.z) : 0, h = tenu ? p.joueurs[j.tenuPar] : j; o.position.set(X(h.x), 0, Z(h.y + (tenu ? 1 : 0))); q.p.racine.position.y = base;
    const e = corps ? corps.e : 0; q.p.taille(TAILLE); q.p.racine.scale.y *= 1 - e * 0.7; q.p.racine.scale.x *= 1 + e * 0.45; q.p.racine.scale.z *= 1 + e * 0.45;
    q.p.racine.visible = !(j.invul > 0 && j.etourdi <= 0 && !p.finie && Math.sin(t * 34) > 0.45);
    q.rond.visible = !tenu; q.rond.scale.setScalar(j.turbo > 0 ? 1.15 + Math.sin(t * 16) * 0.12 : 1); q.rond.material.color.set(j.turbo > 0 && Math.sin(t * 16) > 0 ? SOLEIL : COULEURS[j.i]);
    q.signe.visible = !j.porte && !j.tronc && !j.tient && !tenu && j.recolte <= 0; q.signe.position.y = 3.95 + base;
    if (j.elan > 0 && Math.random() < 0.6) fx.eclate(X(j.x), 1.1, Z(j.y), [COULEURS[j.i], '#fff3d6'], 1, 0.8, 0.22, 0.3); if (j.turbo > 0 && Math.random() < 0.4) fx.eclate(X(j.x), 0.6, Z(j.y), SOLEIL, 1, 1.4, 0.16, 0.5);
  }

  // ---------- par-dessus : textes et panneaux ----------
  let c = null;
  const police = (t, titre) => titre ? `400 ${t}px Titre, Impact, sans-serif` : `800 ${t}px Texte, system-ui, sans-serif`;
  const boite = (x, y, l, h, r, coul, bord, lb) => { c.beginPath(); c.roundRect(x, y, l, h, r); c.fillStyle = coul; c.fill(); if (bord) { c.strokeStyle = bord; c.lineWidth = lb || 4; c.stroke(); } };
  const rond = (x, y, r, coul, bord, lb) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = coul; c.fill(); if (bord) { c.strokeStyle = bord; c.lineWidth = lb || 3; c.stroke(); } };
  function texte(t, x, y, taille, coul, o = {}) { c.font = police(taille, o.titre); c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; const v = y + (o.titre ? taille * 0.09 : taille * 0.04); if (o.bord) { c.strokeStyle = ENCRE; c.lineWidth = o.bord; c.lineJoin = 'round'; c.strokeText(t, x, v); } c.fillStyle = coul; c.fillText(t, x, v); }
  const signe = (i, x, y, r) => { rond(x, y, r * 1.75, COULEURS[i], ENCRE, 3); K.traceSymbole(c, SYMBOLES[i], x, y, r); c.fillStyle = OS; c.fill(); };
  const dessin = (im, x, y, t) => c.drawImage(im, x - t / 2, y - t / 2, t, t);
  const plaque = (x, y, l, h, coul) => { boite(x, y + 5, l, h, 14, 'rgba(42,23,16,.55)'); boite(x, y, l, h, 14, coul || OS, ENCRE, 5); };
  let bulles = [];
  function bouton(quoi, x, y, info) { // place du bouton sur une manette, ou touche du clavier
    const touche = info && info.touches && info.touches[quoi];
    if (touche) { c.font = police(21); const l = Math.max(32, c.measureText(touche).width + 16); boite(x - l / 2, y - 16, l, 32, 7, ENCRE); texte(touche, x, y, 21, '#fff'); return; }
    if (quoi === 'tiers') { boite(x - 23, y - 14, 46, 28, 9, ENCRE); texte('L R', x, y, 20, SOLEIL); return; }
    rond(x, y, 19, ENCRE); for (const [k, a, b] of [['haut', 0, -10], ['second', 10, 0], ['action', 0, 10], ['gauche', -10, 0]]) rond(x + a, y + b, k === quoi ? 6.8 : 4.2, k === quoi ? SOLEIL : '#8a7565');
  }
  const largeurBouton = (quoi, info) => { const k = info && info.touches && info.touches[quoi]; if (!k) return 48; c.font = police(21); return Math.max(32, c.measureText(k).width + 16); };
  function bulle(t, x, y, coul, quoi, info) {
    x /= EC; y /= EC; // les bulles gardent leur taille quand la caméra recule
    const lb = quoi ? largeurBouton(quoi, info) + 8 : 0; c.font = police(25); const l = Math.ceil((c.measureText(t).width + 32 + lb) / 8) * 8;
    x = Math.max(l / 2 + 10, Math.min(L - l / 2 - 10, x)); y = Math.max(118, y);
    for (let k = 0; k < 4 && bulles.some(b => Math.abs(b.x - x) < (b.l + l) / 2 && Math.abs(b.y - y) < 50); k++) y = y - 52 > 106 ? y - 52 : y + 104;
    bulles.push({ x, y, l }); const i = info && info.signe; boite(x - l / 2, y - 21, l, 44, 15, 'rgba(42,23,16,.5)'); boite(x - l / 2, y - 24, l, 44, 15, coul || '#fff', i !== undefined ? COULEURS[i] : ENCRE, 4);
    texte(t, x + lb / 2, y - 2, 25, ENCRE); if (i !== undefined) signe(i, x - l / 2 + 2, y - 24, 7.5); if (quoi) bouton(quoi, x - l / 2 + 12 + (lb - 8) / 2, y - 2, info);
  }
  function fleche(p, j, t) { // vers l'endroit où apporter ce qu'on porte
    const o = j.porte, duo = j.tronc && (j.tronc.porteurs[1 - j.bout] || p.peutSolo(j)), but = [];
    if (o && j.camp.categorie(o) || duo && j.camp.reste('poteau') > 0) but.push(j.camp.site);
    if (duo && p.planchesManquantes(j.camp) > 0) { const s = p.scies.filter(q => !q.tronc).sort((a, b) => dist(a, j.camp.site) - dist(b, j.camp.site))[0]; if (s) but.push(s); }
    const forme = pts => { c.beginPath(); pts.forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = ENCRE; c.lineWidth = 9; c.stroke(); c.fillStyle = SOLEIL; c.fill(); };
    for (const b of but) { if (dist(b, j) < 190) continue; const a = Math.atan2(b.y - j.y, b.x - j.x), r = 88 + Math.sin(t * 7) * 6; c.save(); c.translate(j.x + Math.cos(a) * r, j.y - 24 + Math.sin(a) * r * 0.85); c.rotate(a); forme([[-18, -8], [0, -8], [0, -18], [23, 0], [0, 18], [0, 8], [-18, 8]]); c.restore(); if (b.l) { const y = b.y - 205 + Math.sin(t * 5) * 7; forme([[b.x - 20, y], [b.x + 20, y], [b.x, y + 24]]); } }
  }
  function aide(p, j, carte, info, farces) {
    const haut = j.y - 124, vert = '#dff0b4', jaune = '#ffe08a', dire = (t, y, k, quoi) => { if (!farces) bulle(t, j.x, y, k, quoi, info); };
    if (j.tenuPar !== null) return dire('Gigote pour te libérer !', j.y - 176, jaune);
    if (j.etourdi > 0 || j.recolte > 0 || j.air) return;
    if (j.tient) return dire('Lance-le !', j.y + 44, vert, 'action');
    const attend = (j.tronc && !j.tronc.porteurs[1 - j.bout]) || (j.poste && !p.voisin(j));
    if (attend && !p.peutSolo(j)) { const s = Math.ceil((p.versus ? 6 : Partie.REGLES.solo) - j.seul); return dire(s < 13 ? 'À deux ! Ou seul dans ' + s + ' s' : 'Il faut être deux !', haut, jaune); }
    if (attend && j.tronc) return p.versus ? undefined : dire('Tire-le tout seul, courage !', haut, vert);
    if (j.tronc && j.tronc.porteurs[1 - j.bout].camp !== j.camp) return dire('Tire de ton côté !', haut, jaune);
    if (j.poste === 'scie') { if (attend || j.scie.dernier !== j.cote) dire('Scie !', haut, vert, 'action'); return; }
    if (j.poste === 'corde') return dire(attend ? 'Tire !' : 'Tire en même temps !', haut, vert, 'action');
    if (carte.plaques.some(d => dist(j, d) < 34) && p.tresor(j.camp)) return dire(p.versus && j.camp.taille === 1 && !p.coince ? 'Reste 3 secondes pour bloquer l’enclos' : p.coince > 0 ? 'Bloqué ouvert, fonce !' : 'Reste ici, l’enclos est ouvert', haut, vert);
    const k = p.contexte(j);
    const m = k && ({ prendre: 'Prendre', tronc: p.versus ? 'Porter' : 'Porter à deux', poser: 'Poser' }[k.quoi] || (k.quoi === 'poste' ? (k.p.type === 'scie' ? (p.versus ? 'Scier (à deux : 3 planches)' : 'Scier à deux') : 'Prendre la corde') : k.quoi === 'recolter' ? 'Garder appuyé : ' + NOMS[k.s.materiau] : k.quoi === 'arracher' && k.pret ? 'Garder appuyé : démonter !' : ''));
    if (m) return dire(m, haut - (j.porte ? 34 : 0), null, 'action');
    if (j.porte || !farces || bulles.some(b => Math.abs(b.x - j.x / EC) < 260 && Math.abs(b.y - haut / EC) < 120)) return;
    const q = p.copainProche(j); // les farces possibles, quand on n'a rien de mieux à faire
    if (q && q.porte && q.garde <= 0) bulle('Chiper', j.x, haut, '#ffcfbd', 'tiers', info); else if (q && q.invul <= 0 && q.etourdi <= 0) bulle('Porter', j.x, haut, '#ffcfbd', 'tiers', info);
  }
  const AIDES = ['À deux, porte les troncs : au chantier, ou à la scie pour les planches.', 'Murs : matériaux au choix. Porte et fenêtres : dans l’enclos, qu’ouvre la dalle.', 'Couvre le toit avec les matériaux de ton choix.', 'Une corde chacun : tire exactement en même temps que l’autre !', 'Rapporte tes décorations préférées à la cabane.'];
  const jauge = (x, y, l, h, k, coul) => { boite(x, y, l, h, h / 2, ENCRE); if (k > 0.02) boite(x + 3, y + 3, Math.max(h - 6, (l - 6) * Math.min(1, k)), h - 6, (h - 6) / 2, coul); };
  const chrono = (p, v) => { const s = Math.ceil(p.temps), chaud = s <= Partie.REGLES.orage; boite(727, 12, 146, 62, 14, chaud ? DANGER : ENCRE, OS, 4); texte(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 800, 43, chaud ? 42 + Math.sin(v.t * 8) * 3 : 42, '#fff', { titre: true }); };
  function bandeau(a, vu) { c.save(); c.globalAlpha = vu; c.font = police(26); const l = Math.ceil(c.measureText(a).width) + 48; boite(800 - l / 2, 846, l, 44, 12, ENCRE); texte(a, 800, 868, 26, OS); c.restore(); }
  function enteteDuel(p, v) { // un panneau par camp, du côté où se trouve sa cabane
    const serre = p.camps.length > 4, large = p.camps.length === 2 ? 560 : serre ? 168 : 340;
    for (const gauche of [true, false]) p.camps.filter(m => m.site.x < LT / 2 === gauche).sort((a, b) => a.site.y - b.site.y).forEach((m, k) => {
      const x = gauche ? 16 + k * (large + 10) : L - 16 - large - k * (large + 10), q = v.equipes[m.i], a = m.avancement(), e = m.etapes[m.etape];
      boite(x, 17, large, 80, 14, 'rgba(42,23,16,.55)'); boite(x, 12, large, 80, 14, OS, ENCRE, 5); c.save(); c.beginPath(); c.roundRect(x + 2.5, 14.5, large - 5, 75, 12); c.clip(); c.fillStyle = q.couleur; c.fillRect(x, 12, 13, 80); c.fillStyle = ENCRE; c.fillRect(x + 13, 12, 3, 80); c.restore();
      if (serre) { // jusqu'à huit cabanes : le portrait, la jauge et la première chose qui manque
        const j = p.joueurs.find(j => j.camp === m), g = !m.fini && Object.keys(e.besoins).find(g => m.fait[g].length < e.besoins[g]);
        rond(x + 44, 52, 25, j.turbo > 0 ? SOLEIL : q.couleur, ENCRE, 3); c.save(); c.beginPath(); c.arc(x + 44, 52, 23.5, 0, TAU); c.clip(); dessin(portrait(j.i), x + 44, 55, 62); c.restore(); signe(j.i, x + 24, 74, 6.5); jauge(x + 76, 24, large - 88, 18, a, q.couleur);
        if (g) { dessin(icone(g, g === 'deco' ? 'crane' : ''), x + 93, 68, 38); texte(m.fait[g].length + '/' + e.besoins[g], x + 112, 70, 20, ENCRE, { titre: true, al: 'left' }); } else if (m.fini) texte('Finie !', x + 78, 70, 21, VERT, { titre: true, al: 'left' });
        return;
      }
      const nj = p.joueurs.filter(j => j.camp === m).length, pas = Math.min(41, (large - 190) / nj); let u = x + 42; for (const j of p.joueurs) if (j.camp === m) { rond(u, 34, 18, j.turbo > 0 ? SOLEIL : COULEURS[j.i], ENCRE, 3); c.save(); c.beginPath(); c.arc(u, 34, 16.5, 0, TAU); c.clip(); dessin(portrait(j.i), u, 36, 44); c.restore(); u += pas; }
      u += 41 - pas;
      const bx = x + large - 134; c.save(); c.beginPath(); c.rect(u - 14, 14, bx - u + 8, 42); c.clip(); c.font = police(25, 1); if (nj < 2 || c.measureText(q.nom).width < bx - u + 6) texte(q.nom, u - 10, 34, 25, ENCRE, { titre: true, al: 'left' }); c.restore(); jauge(bx, 25, 120, 18, a, q.couleur);
      const nb = large < 400 ? 98 : 124; let z = x + 42; if (large > 400) { texte(m.fini ? 'Finie !' : e.nom, z - 14, 71, 20, '#6b574b', { al: 'left' }); z += 165; }
      if (!m.fini) for (const g in e.besoins) { const n = m.fait[g].length, ok = n >= e.besoins[g]; dessin(icone(g, g === 'deco' ? 'crane' : ''), z, 68, 46); texte(ok ? 'Fini' : n + '/' + e.besoins[g], z + 24, 70, 21, ok ? VERT : ENCRE, { titre: true, al: 'left' }); z += nb; }
    });
    chrono(p, v);
    if (v.t < 24 && v.t > 4) bandeau(v.t < 14 ? 'À vous de finir votre cabane en premier ! Troncs et matériaux sont au milieu, pour tout le monde.' : 'Scier à deux donne 3 planches. À qui la troisième ? Chipez, bousculez, démontez chez les autres !', Math.min(1, v.t - 4, 24 - v.t));
  }
  function entete(p, v) {
    if (p.versus) return enteteDuel(p, v);
    const e = p.etapes[Math.min(p.etape, 4)], n = Object.keys(e.besoins).length; c.font = police(30, 1); const lt = Math.max(212, Math.ceil(c.measureText(e.nom).width) + 4);
    plaque(18, 14, lt + 48 + n * 120, 66); texte(e.nom, 36, 40, 30, ENCRE, { titre: true, al: 'left' });
    for (let i = 0; i < 5; i++) boite(37 + i * 42, 60, 36, 9, 4, i < p.etape || p.gagne ? '#7fae3a' : i === p.etape ? SOLEIL : '#e2cfa8', ENCRE, 2);
    let x = 38 + lt + 46; for (const k in e.besoins) { const q = p.fait[k].length, ok = q >= e.besoins[k]; dessin(icone(k, k === 'deco' ? 'crane' : ''), x, 46, 58); texte(ok ? 'Fini' : q + '/' + e.besoins[k], x + 30, 47, 25, ok ? VERT : ENCRE, { titre: true, al: 'left' }); x += 120; }
    chrono(p, v);
    const lj = Math.min(126, Math.floor(690 / p.joueurs.length)), petit = lj < 110;
    p.joueurs.forEach((j, i) => { const q = L - 22 - (p.joueurs.length - i) * lj, l = lj - 8, m = (q + (petit ? 46 : 51) + q + l) / 2; boite(q, 16, l, 56, 14, ENCRE, COULEURS[i], 4); c.save(); c.beginPath(); c.roundRect(q + 5, 21, petit ? 40 : 46, 46, 10); c.fillStyle = COULEURS[i]; c.fill(); c.clip(); dessin(portrait(i), q + (petit ? 25 : 28), 46, petit ? 54 : 62); c.restore(); texte(String(j.pieces), m, 38, petit ? 22 : 29, '#fff', { titre: true }); for (let k = 0; k < 3; k++) { const on = j.turbo > 0 ? k < j.turbo / 8 * 3 : k < j.plumes; rond(m + (k - 1) * (petit ? 9 : 17), 60, petit ? 3.6 : 5, on ? SOLEIL : '#6b574b'); } signe(i, q + 4, 20, 6.5); });
    if (v.etapeVue !== p.etape) { v.etapeVue = p.etape; v.debutEtape = v.t; }
    const age = v.t - v.debutEtape, cycle = age < 14 ? age : 5 + (age - 14) % 45, vu = age < 14 ? Math.min(1, 14 - age) : Math.max(0, Math.min(1, cycle - 40, 50 - cycle)); if (vu > 0) bandeau(AIDES[Math.min(p.etape, 4)], vu); // réapparaît de temps en temps
  }
  function particules(genre, t, x0, l, n) {
    const r = hasard(41); if (w && w.qualite) n = n >> 1;
    for (let i = 0; i < n; i++) { const a = r(), b = r(), d = r(), q = 0.4 + r(); let x, y;
      if (genre === 'neige') { x = x0 + (a * l + t * 26 * q + Math.sin(t * 0.8 + i) * 18) % l; y = (b * H + t * 46 * q) % H; c.globalAlpha = 0.9; rond(x, y, 2 + d * 3, '#ffffff'); }
      else if (genre === 'braises') { x = x0 + (a * l + Math.sin(t * q + i) * 34 + l) % l; y = H - (b * H + t * 44 * q) % H; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 * q + i); rond(x, y, 1.8 + d * 2.4, '#ff9a2c'); }
      else { x = x0 + (a * l + Math.sin(t * 0.35 * q + i * 2) * 46 + t * 6 + l) % l; y = (b * H + Math.cos(t * 0.3 * q + i) * 36 + H * 9 - t * 9 * q) % H; c.globalAlpha = Math.max(0, Math.sin(t * 0.9 * q + i * 1.7)) * 0.85; rond(x, y, 1.6 + d * 2.4, genre === 'spores' ? (i % 2 ? '#8ff5e6' : '#ffb0d8') : '#fff8d8'); } }
    c.globalAlpha = 1;
  }

  /* v : { equipes, mode, effets, hisses, t, corps, infos, calme } */
  function dessiner(ctx, p, v) {
    c = ctx; bulles = []; c.clearRect(0, 0, L, H); if (!w) return sansCarte();
    p.joueurs.forEach(j => portrait(j.i)); // les petites images se prennent avant le grand dessin
    if (p.versus) for (const m of p.camps) { if (!m.fini) for (const g in m.etapes[m.etape].besoins) icone(g, g === 'deco' ? 'crane' : ''); } else for (const g in p.etapes[Math.min(p.etape, 4)].besoins) icone(g, g === 'deco' ? 'crane' : '');
    monde(p, v);
    const t = v.t, carte = p.carte, mm = p.mammouth, tard = Math.max(0, 1 - p.temps / Partie.REGLES.orage);
    particules(PALETTES[carte.decor].part, t, 0, L, 40);
    if (tard > 0) { c.strokeStyle = 'rgba(225,240,250,.6)'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 40 + 130 * tard; i++) { const x = (i * 137.5 + t * 300) % (L + 100), y = (i * 71.3 + t * 1200) % H; c.moveTo(x, y); c.lineTo(x + 8, y + 26); } c.stroke(); if (v.eclair) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 0, L, H); } }
    c.save(); c.scale(1 / EC, 1 / EC); // ce qui suit est placé sur le terrain
    for (const s of p.scies) if (s.tronc) jauge(s.x - 55, s.y - 84, 110, 17, s.traits / Partie.REGLES.traits, SOLEIL);
    for (const j of p.joueurs) {
      if (j.recolte > 0) { const k = Math.min(1, j.recolte / (j.source instanceof Partie.Camp ? Partie.REGLES.arrache : Partie.REGLES.recolte)); c.lineCap = 'butt'; c.beginPath(); c.arc(j.x, j.y - 108, 17, 0, TAU); c.strokeStyle = ENCRE; c.lineWidth = 13; c.stroke(); c.beginPath(); c.arc(j.x, j.y - 108, 17, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.strokeStyle = SOLEIL; c.lineWidth = 7; c.stroke(); }
      if (j.tient && j.tient.debat > 0) jauge(j.x - 36, j.y - 158, 72, 14, j.tient.debat / Partie.REGLES.debat, DANGER);
    }
    for (const m of p.camps) if (m.alarme > 0) for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * 2.1; c.globalAlpha = Math.min(1, m.alarme); texte('!', m.site.x + Math.cos(a) * 118, m.site.y - 80 + Math.sin(a) * 26, 38, DANGER, { titre: true, bord: 9 }); c.globalAlpha = 1; }
    if (p.voleur && p.voleur.butin) texte('!', p.voleur.x, p.voleur.y - 104, 40, DANGER, { titre: true, bord: 9 });
    if (mm && mm.alerte > 0) { for (let i = 0; i < 9; i++) { const u = (i / 9 + t * 0.35) % 1, a = (mm.sens > 0 ? u : 1 - u) * LT; c.globalAlpha = 0.9 * (1 - u); c.beginPath(); c.moveTo(a - mm.sens * 16, mm.y - 22); c.lineTo(a + mm.sens * 8, mm.y); c.lineTo(a - mm.sens * 16, mm.y + 22); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff3d6'; c.lineWidth = 9; c.stroke(); } c.globalAlpha = 1; texte('Mammouth !', mm.sens > 0 ? 170 : LT - 170, mm.y, 46, SOLEIL, { titre: true, bord: 12 }); }
    const humains = p.joueurs.filter(j => !v.infos[j.i].robot);
    if (!p.finie) for (const j of humains) { v.infos[j.i].signe = humains.length > 1 ? j.i : undefined; fleche(p, j, t); }
    c.restore();
    if (!p.finie) { for (const farces of [false, true]) for (const j of humains) aide(p, j, carte, v.infos[j.i], farces); } // l'utile d'abord, les farces s'il reste de la place
    c.save(); c.scale(1 / EC, 1 / EC); v.effets.dessiner(); c.restore(); entete(p, v);
  }
  function sansCarte() { c.fillStyle = ENCRE; c.fillRect(0, 0, L, H); texte('Ce navigateur n’affiche pas la 3D (WebGL).', 800, 420, 40, OS, { titre: true }); texte('Active l’accélération matérielle dans ses réglages, puis recharge la page.', 800, 480, 26, OS); }

  // ---------- accueil et fin de partie ----------
  const vit = { decor: null, cabane: null, cle: '', type: '' }; let tVit = 0;
  function planter(decor) {
    vider(gVitrine); vit.cabane = null; const p = PALETTES[decor], r = hasard(77), l = [], ici = (f, x, z, e = 1, ry = 0) => { const g = K.soude(f); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, 0, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(e, e, e))); l.push(g); };
    const cle = 'solVitrine' + decor; if (!images.has(cle)) { const t = peindre(decor, 9, (g, o) => { g.save(); g.translate(800, 450); g.scale(1, 1.32); g.globalAlpha = 0.85; g.fillStyle = p.chemin; g.beginPath(); g.ellipse(0, 0, 330, 165, 0, 0, TAU); g.fill(); g.globalAlpha = 1; dallage(g, o, 0, 0, 320, 155); g.restore(); }); t.anisotropy = 8; images.set(cle, t); }
    const sol = new T.Mesh(new T.PlaneGeometry(74, 52), K.toon({ map: images.get(cle) })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; gVitrine.add(sol);
    for (let i = 0; i < 26; i++) ici(Formes.roc(decor, 2.6 + r() * 1.6, 2.4 + r() * 4.2, i), -46 + i * 3.7, -19 - r() * 5, 1, r() - 0.5); for (let i = 0; i < 14; i++) ici(Formes.roc(decor, 0.6 + r() * 0.5, 0.4 + r() * 0.8, i + 40), (i % 2 ? 1 : -1) * (8 + r() * 14), -12 + r() * 20, 1, r() * 6);
    const type = DECORS[decor].arbre; for (const [x, z, e, v] of [[-9.5, -6, 1.7, 0.2], [-14, -12, 2.1, 0.5], [9.2, -5, 1.6, 0.8], [13, -11, 2.2, 0.2], [5, -14, 1.9, 0.5], [-4.5, -15, 1.9, 0.8], [-20, -7, 2, 0.5], [16.5, -3, 1.8, 0.5]]) ici(Formes.arbre(type, v), x, z, e, v * 7);
    const m = K.pose(l); gVitrine.add(m); for (const v of [0, 1]) { const cle2 = 'touffe' + decor + v; if (!cache.has(cle2)) cache.set(cle2, K.soude(Formes.touffe(decor, v))); const n = v ? 26 : 60, q = K.instances(cache.get(cle2), n, { trait: null }); for (let i = 0; i < n; i++) { const a = r() * TAU, d = 8 + r() * 14; q.place(i, Math.cos(a) * d, 0, Math.sin(a) * d * 0.72, r() * 6, 0.8 + r() * 0.8); } q.maj(); gVitrine.add(q); }
    vit.ciel = K.toile(4, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, p.ciel[0]); q.addColorStop(0.6, p.ciel[1]); g.fillStyle = q; g.fillRect(0, 0, 4, 256); }); vit.brume = new T.Fog(p.ciel[1], 34, 95); vit.decor = decor;
  }
  /* o : { decor, cabane, etat, n, apparition, fete, heureux, t, reduit } */
  function vitrine(ctx, o) {
    c = ctx; c.clearRect(0, 0, L, H); if (!w) return sansCarte();
    const dt = Math.max(0, Math.min(0.1, o.t - tVit)); tVit = o.t;
    if (vit.decor !== o.decor) planter(o.decor);
    gVitrine.visible = true; gCarte.visible = gJeu.visible = false; camera(o.reduit ? 'reduit' : 'vitrine'); w.scene.background = vit.ciel; w.scene.fog = vit.brume; ambiance(o.decor, 0);
    if (!vit.cabane || vit.type !== o.cabane || vit.etat !== o.etat) { if (vit.cabane) vit.cabane.jette(); vit.cabane = Formes.cabane(o.cabane); vit.type = o.cabane; vit.etat = o.etat; vit.cabane.maj(o.etat); vit.cabane.position.set(0, 0, -2.4); gVitrine.add(vit.cabane); }
    const k = 1.32 * (0.86 + 0.14 * o.apparition), b = 1 + Math.sin(o.apparition * Math.PI) * 0.08; vit.cabane.scale.set(k / b, k * b, k / b); vit.cabane.anime(o.t);
    foule = o.n > 4; const devant = foule ? Math.ceil(o.n / 2) : o.n; // à plus de quatre, deux rangées en quinconce
    for (let i = 0; i < 8; i++) {
      if (i >= o.n) { if (troupe[i]) troupe[i].o.visible = false; continue; }
      const q = perso(i), fete = o.fete && (!o.heureux || o.heureux[i]); if (q.o.parent !== gVitrine) gVitrine.add(q.o); q.o.visible = true; { const r = i >= devant, k = r ? i - devant : i, n = r ? o.n - devant : devant; q.o.position.set((k - (n - 1) / 2) * (foule ? 2.9 : 3.05), 0, foule ? (r ? 2.6 : 7.4) : 5.6); } q.p.taille(foule ? 0.95 : 1.12); q.p.racine.visible = true; q.p.racine.position.y = 0; q.rond.visible = q.signe.visible = true; q.rond.scale.setScalar(1); q.rond.material.color.set(COULEURS[i]); q.signe.position.y = 4;
      q.a = tourner(q.a, Math.sin(o.t * 0.7 + i * 2) * 0.35, dt * 6); q.p.racine.rotation.y = q.a; if (q.neuf > 0) { q.neuf -= dt; q.p.joue('salut', dt); } else q.p.joue(fete ? 'danse' : o.fete === false || o.heureux && !fete ? 'assomme' : 'repos', dt, { n: i * 3 % 8 });
    }
    w.avance(dt); w.dessine(); particules(PALETTES[o.decor].part, o.t, 640, 960, 34);
    if (o.fete) for (let i = 0; i < 80; i++) { c.fillStyle = COULEURS[i % Math.max(1, o.n)]; c.save(); c.translate((i * 197.3) % 900 + 700, (i * 83 + o.t * (110 + i % 5 * 22)) % 940 - 20); c.rotate(o.t * 3 + i); c.fillRect(-7, -4, 14, 8); c.restore(); }
  }

  // ---------- état d'une cabane ----------
  const etatCabane = (camp, hisse) => { const total = {}; for (const e of camp.etapes) Object.assign(total, e.besoins); return { fait: camp.fait, total, grilles: camp.grilles, etape: camp.fini ? 5 : camp.etape, hisse }; };
  function cabaneFinie(graine, decor, decos) {
    const r = hasard(graine), m = DECORS[decor].materiaux, a = m[Math.floor(r() * 4)], b = m[Math.floor(r() * 4)], k = m[Math.floor(r() * 4)];
    const t = { poteau: 4, planche: 8, mur: 10, porte: 1, fenetre: 2, toit: 8, hisse: 5, deco: 5 }, f = {}; for (const q in t) f[q] = Array(t[q]).fill(q);
    f.mur = f.mur.map(() => r() < 0.8 ? a : b); f.toit = f.toit.map(() => r() < 0.85 ? k : b); f.deco = decos || Carte.DECOS.filter(() => r() < 0.7);
    return { fait: f, total: t, grilles: { mur: [5, 2], toit: [4, 2] }, etape: 5, hisse: 1 };
  }

  /* La vue d'un joueur pour son téléphone : par ses yeux, ou au-dessus de lui (voir KayouJeu.vue, plateforme/src/js/hote.js). */
  const oeil = new T.PerspectiveCamera(60, 2, 0.15, 220), cielOeil = new T.Color();
  function vueDe(v, p) {
    const j = p && p.joueurs[v.joueur], q = troupe[v.joueur]; if (!w || !j || !q || !gJeu.visible) return null; const o = q.o.position, r = q.p.racine, vu = r.visible, fond = w.scene.background;
    KayouJeu.placer(oeil, v, o.x, 2.6 + r.position.y, o.z, 19); const pal = PALETTES[p.carte.decor] || PALETTES.foret; w.scene.background = cielOeil.set(v.vue === 'fps' ? pal.ciel[0] : pal.eau); if (v.vue === 'fps') q.o.visible = false;
    return { rendu: w.rendu, scene: w.scene, camera: oeil, apres() { q.o.visible = true; r.visible = vu; w.scene.background = fond; } };
  }
  /* Sur le téléphone : la partie copiée depuis l'ordinateur, sans les dessins à plat. */
  let carteTel = null, apparence = ''; const effetsTel = () => ({ tremble: 0, mots: [], jet() {}, poussiere() {}, choc() {} });
  function copie(p, v, q) {
    const cle = JSON.stringify(q); if (cle !== apparence) { apparence = cle; COULEURS.splice(0, 8, ...q.couleurs); SYMBOLES.splice(0, 8, ...q.symboles); TETES.splice(0, 8, ...q.tetes); }
    if (carteTel !== p.carte) { carteTel = p.carte; dernier = v.t; fond(p.carte, v.equipes); } v.effets ||= effetsTel(); monde(p, v);
  }
  racine.Rendu = { vueDe, copie, tetes, TETES, couleurs, dessiner, fond, vitrine, cabaneFinie, etatCabane, Effets, COULEURS, SYMBOLES, MAT, taille, mesure: ms => { if (w) w.mesure(ms); }, monde: () => w, panne: () => panne };
})(typeof JEU !== 'undefined' ? JEU : window);
