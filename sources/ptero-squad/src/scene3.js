/* La partie en 3D : lit les règles (monde.js) et place les modèles. Ne décide de rien.
   Le plan de jeu est z = 0 : un point (x, y) du jeu tombe toujours au même endroit de l'écran, quelle que soit la profondeur. */
const Scene3 = (() => {
  const K = Kayou3D, T = THREE, U = 40, FOV = 24, D = 11.25 / Math.tan(FOV * Math.PI / 360), PI = Math.PI, O = new T.Object3D(), AVANT = new T.Vector3(0, 0, 1), V = new T.Vector3(), couleurs = new Map(), col = c => { let q = couleurs.get(c); if (!q) couleurs.set(c, q = new T.Color(c)); return q; };
  let w, vue, scene2, jeu, montures = new Map(), oeufs = new Map(), chef = null, chefType = null, betes = new Map(), libres = {}, tirs = {}, lum = {}, objs = {}, boules, eclats, anneaux = [], rayons = [], halos = [], falaise, tunnel, bulles = [], attaches = [], haut = false, calques = new Map(), files = [], portraits = new Map(), texHalo;
  /* Vue du haut : chaque modèle bascule pour montrer son dos à la caméra, puis tourne à plat sur l'écran */
  const pose = o => { const r = o.racine.rotation; r.order = haut ? 'ZXY' : 'XYZ'; r.x = haut ? Decors.PENCHE : 0; };
  const pt = (o, x, y, z = 0) => { const k = (D - z) / D; o.position.set((x - 800) / U * k, (450 - y) / U * k, z); return o; };
  const lumieres = s => { s.add(new T.HemisphereLight('#eef4ff', '#b98a5a', 1.5)); const a = new T.DirectionalLight('#fff1d6', 3.3), b = new T.DirectionalLight('#9fc4ff', 1); a.position.set(-18, 30, 30); b.position.set(16, 14, -22); s.add(a, b); };
  const lot = (f, n, trait = K.TRAIT_FIN) => { const g = K.instances(f, n, { trait, ombre: false }); g.combien(0); g.max = n; g.n = 0; jeu.add(g); return g; };
  const lotLum = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.max = n; m.n = 0; jeu.add(m); return m; };
  function pose1(g) { if (g.n >= g.max) return; O.updateMatrix(); (g.corps || g).setMatrixAt(g.n++, O.matrix); }
  const finLot = g => { const c = g.corps || g; if (g.combien) g.combien(g.n); else g.count = g.n; c.instanceMatrix.needsUpdate = true; g.n = 0; };
  function creer(canvas) {
    vue = canvas; w = K.monde({ canvas, fov: FOV, ombres: 25, transparent: true }); w.cam.position.set(0, 0, D); w.cam.lookAt(0, 0, 0); w.suit(0, -4, -4); jeu = new T.Group(); w.scene.add(jeu); scene2 = new T.Scene(); lumieres(scene2);
    texHalo = K.toile(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    boules = lot(Mod.forme([K.M(K.boule(1, 10, 7), '#ffffff')]), 340, null); eclats = lot(Mod.forme([K.M(K.caillasse(1, 4, 0), '#ffffff')]), 340, null);
    for (let i = 0; i < 22; i++) { const m = new T.Mesh(new T.TorusGeometry(1, 0.055, 6, 36), K.lueur('#ffffff', 0.9)); m.visible = false; jeu.add(m); anneaux.push(m); }
    for (let i = 0; i < 14; i++) { const g = new T.Group(); [[1.7, 0.3], [1, 0.95], [0.5, 1]].forEach(([r, o], k) => { const c = new T.CylinderGeometry(r / 2, r / 2, 58, 12, 1, true); c.rotateZ(PI / 2); c.translate(29, 0, 0); const m = new T.Mesh(c, K.lueur('#ffffff', Math.min(0.99, o))); m.renderOrder = 5 + k; m.position.z = k * 0.3; g.add(m); }); g.visible = false; jeu.add(g); rayons.push(g); }
    for (let i = 0; i < 26; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: texHalo, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; jeu.add(s); halos.push(s); }
    lum.lien = lotLum(K.boule(0.075, 8, 6), K.lueur('#ffc93c', 0.8), 200); lum.danger = lotLum(new T.CircleGeometry(1, 22), new T.MeshBasicMaterial({ map: texHalo, color: '#ff2a10', transparent: true, depthWrite: false, toneMapped: false }), 300); lum.frein = lotLum(new T.DodecahedronGeometry(0.17), K.toon({ color: '#5fb8ff', emissive: '#1f6fd0', emissiveIntensity: 0.7 }), 60); lum.etoile = lotLum(new T.OctahedronGeometry(0.17), K.lueur('#ffe08a'), 60);
    Decors.batir(w, 0); return w;
  }
  const halo = (x, y, r, c, a, z = 1.6) => { const s = halos.find(q => !q.pris); if (!s) return; s.pris = true; s.visible = true; pt(s, x, y, z); s.scale.setScalar(r * 2 / U); s.material.color.set(c); s.material.opacity = a; };
  const taille = (l, h) => w.taille(l, h);

  /* ---------- Préparation étalée : modèles des pilotes et des bêtes ---------- */
  const cle = (f, e) => `${e}|${f.look}|${f.esp ?? f.look}|${f.coul}|${f.sig}`;
  function monture(f, e) { const k = cle(f, e); let m = montures.get(k); if (!m) { m = Mod.monture(f.look, f.coul, f.sig, e, f.esp ?? f.look); m.e = e; m.racine.visible = false; jeu.add(m.racine); montures.set(k, m); } return m; }
  function chauffer(e, fiches, seuls) { files = []; for (const f of fiches) files.push(() => monture(f, e)); if (seuls) { files.push(() => { const m = Mod.neuf('missile'); m.racine.visible = false; jeu.add(m.racine); (libres.missile = libres.missile || []).push(m); }); return; } const t = new Set(ERES[e].vagues.map(v => v[1]).filter(q => BETES[q])); if (e === 5) t.add('fragment'); t.add('missile'); t.add(ERES[e].boss); for (const q of t) files.push(() => { const m = Mod.neuf(q); m.racine.visible = false; jeu.add(m.racine); (libres[q] = libres[q] || []).push(m); }); }
  const vider = o => { o.removeFromParent(); };
  /* rend à la carte graphique les formes propres à une monture ; celles du pilote sont partagées */
  const liberer = m => m.corps.traverse(o => { if (o.isMesh && !['pilote', 'teteP'].includes(o.parent.name) && !['pilote', 'teteP'].includes(o.parent.parent?.name)) o.geometry.dispose(); });
  function nettoyer(e, tout) { for (const [k, m] of montures) if (tout ? m.e !== e : m.e < e) { vider(m.racine); liberer(m); montures.delete(k); } if (!tout) for (const q in libres) if (!ERES[e].vagues.some(v => v[1] === q) && !['missile', 'fragment', ERES[e].boss].includes(q)) { libres[q].forEach(m => vider(m.racine)); delete libres[q]; } }
  function oublier() { files = []; for (const m of montures.values()) { vider(m.racine); liberer(m); } montures.clear(); for (const o of oeufs.values()) vider(o.racine); oeufs.clear(); for (const m of betes.values()) vider(m.racine); betes.clear(); for (const q in libres) libres[q].forEach(m => vider(m.racine)); libres = {}; if (chef) vider(chef.racine); chef = chefType = null; if (falaise) falaise.visible = false; }
  function preparer(budget) { const d = performance.now(); while (files.length && performance.now() - d < budget) files.shift()(); }

  /* Départ : les ptérodactyles attendent sur la falaise, puis décollent */
  function place(m, j, i) { const l = m.phase === 'decollage' ? borne((m.phaseT - 0.7) / 1.6, 0, 1) : 1, d = 1 - l * l * (3 - 2 * l); return [j.x + (110 + i * (430 / Math.max(1, m.n)) - j.x) * d, j.y + (608 + (i % 2) * 14 - j.y) * d, d]; }
  function faireFalaise() {
    const l = [], V3 = K.VERTS; for (let i = 0; i < 4; i++) l.push(K.M(K.dalle(6.4, 14, 11, 3 + i, 0.9, 0.12), [i % 2 ? '#b5653a' : '#c47a48', '#dca872'], [-22.4 + i * 4.7, -19.1 - (i % 2) * 0.35 - (i === 3 ? 0.3 : 0), -1.4], [0, 0.05 * i, 0], 1, 1)); for (let i = 0; i < 9; i++) l.push(...K.herbe(-24 + i * 2.05, -5.15, 1.6 + (i % 3) * 0.8, 8, 0.8, i)); l.push(K.M(K.caillasse(1.1, 5, 1), ['#b5653a', '#dca872'], [-19.5, -4.9, -4]), ...K.agave(-15, -5.2, -4.4, 1.6, 2), ...K.fleurs(-11.5, -5.15, 2.8, '#e2401f', 7), ...K.fleurs(-21, -5.15, 2.6, '#a05aff', 7));
    falaise = K.pose(l, { trait: K.TRAIT }); jeu.add(falaise); return V3;
  }
  function faireTunnel() {
    tunnel = new T.Group(); const t = K.toile(512, 512, (g, l, h) => { const c = ['#2a1558', '#5c2a9c', '#c0408c', '#ff8a3c', '#ffd25a', '#ff8a3c', '#c0408c', '#5c2a9c']; c.forEach((q, i) => { g.fillStyle = q; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo((i / 8 + s) * l, 0); g.bezierCurveTo((i / 8 + s + 0.3) * l, h * 0.35, (i / 8 + s + 0.7) * l, h * 0.65, (i / 8 + s + 1) * l, h); g.lineTo(((i + 1.05) / 8 + s + 1) * l, h); g.bezierCurveTo(((i + 1.05) / 8 + s + 0.7) * l, h * 0.65, ((i + 1.05) / 8 + s + 0.3) * l, h * 0.35, ((i + 1.05) / 8 + s) * l, 0); g.fill(); } }); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,243,214,${0.3 + hasard(i) * 0.6})`; g.fillRect(hasard(i + 3) * l, hasard(i + 7) * h, 2.5, 10 + hasard(i) * 38); } });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); const m = new T.Mesh(new T.CylinderGeometry(26, 9, 230, 40, 1, true), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, toneMapped: false })); m.rotation.x = PI / 2; m.position.z = -70; tunnel.add(m); tunnel.tex = t; const fond = new T.Mesh(new T.CircleGeometry(12, 30), K.lueur('#fff6d0')); fond.material.fog = false; fond.position.z = -184; tunnel.add(fond);
    tunnel.choses = ['Boomerang', 'Hache', 'Arc', 'Canon', 'Tromblon', 'Gun', 'os rond', 'Bazooka', 'Lance', 'Arbalète', 'Noix de coco', 'Dynamite', 'Harpon'].map((n, i) => { const g = new T.Group(); g.add(K.objet(n)); g.scale.setScalar(2.6); g.a = i * 2.4; g.r = 9 + hasard(i) * 5; g.z0 = hasard(i + 5) * 150; tunnel.add(g); return g; }); w.scene.add(tunnel);
  }

  const GROS = { libellule: 1.4, corbeau: 1.35, pigeon: 1.4, drone: 1.25, bille: 1.2, missile: 1.15, crecelle: 1.1 }, VITE = { crecelle: 13, corbeau: 13, gargouille: 11, dragonnet: 8, pigeon: 19, quetzal: 4.6, dragon: 3.8 };
  function animerBete(m, b, t) {
    const P = m.P, f = VITE[m.nom]; if (f) Mod.battre(P, t * f + (b.ph || 0), 0.62, 0.05); if (P.machoire) P.machoire.rotation.x += ((b.gueule > 0 ? 0.62 : 0.06) - P.machoire.rotation.x) * 0.3;
    for (const n of ['helice', 'h0', 'h1', 'h2', 'h3']) if (P[n]) { if (n === 'helice' && m.nom !== 'helico') P[n].rotation.z = t * 31; else P[n].rotation.y = t * 29; } if (P.helice2) { P.helice2.rotation.set(0, PI / 2, 0); P.helice2.children[0].rotation.z = t * 35; }
    for (const n of ['fG', 'fD', 'f1', 'f2']) if (P[n]) P[n].scale.set(1, 1, (b.etat === 2 ? 1.5 : 0.85) + 0.3 * Math.sin(t * 41 + n.charCodeAt(1)));
    if (m.nom === 'libellule') { const s = Math.sin(t * 70); P.aD.rotation.z = s * 0.7; P.aG.rotation.z = -s * 0.7; P.bD2.rotation.z = -s * 0.7; P.bG2.rotation.z = s * 0.7; } if (m.nom === 'meduse') { const s = Math.sin(b.t * 3); P.c.scale.set(1 + s * 0.06, 1 - s * 0.08, 1 + s * 0.06); for (let i = 0; i < 7; i++) P['tent' + i].rotation.z = Math.sin(b.t * 2.6 + i) * 0.22; }
    if (m.nom === 'catapulte') P.bras.rotation.x = b.gueule > 0 ? 1.15 : -0.25; if (m.nom === 'canon') P.bras.position.z = b.gueule > 0.15 ? -0.25 : 0.1; if (m.nom === 'pigeon') P.cle.rotation.y = t * 5; if (P.anneau && m.nom === 'bille') P.anneau.rotation.z = t * 3; if (m.nom === 'bille') P.anneau.rotation.y = Math.sin(t * 2) * 0.6;
    if (m.nom === 'soucoupe') m.corps.rotation.y = Math.sin(t * 2) * 0.3 - 0.8; if (m.nom === 'longcou') m.corps.rotation.z = Math.sin(b.t * 2) * 0.03;
  }
  function lesBetes(m, t) {
    const vus = new Set(m.betes); for (const [b, o] of betes) if (!vus.has(b)) { o.racine.visible = false; Mod.eclair(o, false); (libres[o.nom] = libres[o.nom] || []).push(o); betes.delete(b); }
    for (const b of m.betes) {
      let o = betes.get(b); if (!o) { o = (libres[b.type] || []).pop(); if (!o) { o = Mod.neuf(b.type); jeu.add(o.racine); } o.racine.visible = true; betes.set(b, o); }
      pt(o.racine, b.x, b.type === 'longcou' ? b.y + Math.sin(b.t * 2) * 8 : b.y, haut && b.va === 'sol' && b.type !== 'longcou' ? (b.y < 450 ? -15.5 : -11) : -0.6); pose(o); const roule = haut && b.va === 'sol' && b.type !== 'longcou', g = (GROS[b.type] || 1) * (roule ? 1.25 : 1), charge = b.va === 'fonce' && b.etat === 1; o.racine.scale.set(g * (charge ? 0.85 : b.va === 'fonce' && b.etat === 2 ? 1.12 : 1), g * (charge ? 1.12 : 1), g);
      o.racine.rotation.z = b.va === 'missile' ? PI - b.angle : charge ? Math.sin(t * 60) * 0.06 : b.va === 'vol' ? -0.06 * Math.sin(b.t * 4) : 0; o.pente.rotation.x = haut ? 0 : 0.16; if (haut && b.va !== 'bloc') o.corps.rotation.y = -PI / 2 + 0.08; if (b.va === 'bloc') o.corps.rotation.set(b.rot, b.rot * 0.7, b.rot * 0.4); if (b.va === 'missile' && !haut) o.corps.rotation.y = -PI / 2 + 0.2; animerBete(o, b, t); Mod.eclair(o, b.flash > 0);
      if (b.dore) { halo(b.x, b.y, b.r * 2.6, '#ffc93c', 0.7 + 0.2 * Math.sin(t * 9), -1.5); for (let q = 0; q < 5; q++) { const a = t * 3 + q * 1.257; pt(O, b.x + Math.cos(a) * b.r * 1.5, b.y + Math.sin(a) * b.r * 1.5, 1.4); O.rotation.set(0, t * 4 + q, 0); O.scale.setScalar(1.1); pose1(objs.ambre || (objs.ambre = lot(Mod.forme(Mod.OBJETS3.ambre()), 160))); } }
      if (b.objet) halo(b.x, b.y, b.r * 2.1, '#ffd23c', 0.35 + 0.15 * Math.sin(t * 6), -2);
    }
  }
  function leChef(m, t) {
    const b = m.boss; if (!b) { if (chef) { chef.racine.visible = false; (libres[chefType] = libres[chefType] || []).push(chef); chef = null; } return; }
    if (!chef) { chefType = b.type; chef = (libres[b.type] || []).pop(); if (!chef) { chef = Mod.neuf(b.type); jeu.add(chef.racine); } chef.racine.visible = true; } const o = chef, bouche = b.gueule > 0 || b.charge === 1;
    pt(o.racine, b.x + (b.menace > 0 ? Math.sin(t * 60) * 5 : 0), b.y, -1.5); const k = (1 + 1.5 / D) * (haut ? Math.max(0.3, 1 - b.mort * 0.22) : 1); pose(o); o.pente.rotation.x = haut ? 0 : 0.16; o.racine.rotation.z = b.mort ? -b.mort * 0.16 : b.charge === 1 ? 0.06 : -Math.sin(b.t * 1.2) * 0.03; o.racine.scale.set(k * (b.menace > 0 ? 0.92 : b.charge === 1 ? 1.1 : 1), k * (b.menace > 0 ? 1.05 : 1), k);
    animerBete(o, { gueule: bouche ? 1 : 0, ph: 0, t: b.t, etat: b.charge === 1 ? 2 : 0 }, t); o.corps.rotation.y = -PI / 2 + (b.type === 'meteorite' ? 0.62 : haut ? 0.1 : 0.45) + Math.sin(b.t * 0.8) * 0.09; if (o.P.tete) o.P.tete.rotation.x = (bouche ? -0.12 : 0) + Math.sin(b.t * 2) * 0.05; if (b.type === 'mecarex') { const s = Math.sin(t * 34) * 0.2 + 1; o.P.coeur.scale.setScalar(s); } if (b.type === 'meteorite') for (let i = 0; i < 9; i++) o.P['lave' + i].scale.set(1, 1, 1 + 0.22 * Math.sin(t * 13 + i * 2)); Mod.eclair(o, b.flash > 0);
  }
  const attache = (i, nom) => { const k = i + nom; let o = attaches[k]; if (!o) { o = attaches[k] = new T.Group(); o.add(Mod.maille(Mod.forme(Mod.OBJETS3[nom]()))); if (nom === 'enclume') { const c = new T.Mesh(K.tube(0.05, 0.05, 1.4, 6), K.toon({ color: '#8a4a22' })); c.position.y = 1.1; o.add(c); } jeu.add(o); } o.visible = true; o.vu = true; return o; };
  function lesPilotes(m, fiches, t) {
    for (const o of montures.values()) o.racine.visible = false; for (const o of oeufs.values()) o.racine.visible = false; for (const o of bulles) if (o) o.visible = false; for (const k in attaches) attaches[k].visible = false; const js = m.js;
    js.forEach((j, i) => {
      const f = fiches.find(q => q.no === j.no), [x, y, sol] = place(m, j, i);
      if (j.oeuf) { let o = oeufs.get(j.no); if (!o) { o = Mod.oeuf(f.coul, f.sig); oeufs.set(j.no, o); jeu.add(o.racine); } o.racine.visible = true; pt(o.racine, x, y, 0.4); pose(o); o.racine.rotation.z = j.couve > 0 ? Math.sin(t * 40) * 0.16 * j.couve : Math.sin(t * 3 + i) * 0.14; o.corps.rotation.y = 0.3 + Math.sin(t * 1.4 + i) * 0.35; o.pente.rotation.x = 0.12; return; }
      const o = monture(f, m.ere), ko = j.sonne > 0, r = o.racine, k = m.n > 5 ? 0.92 : m.n > 3 ? 1 : 1.08; r.visible = !(j.inv > 0.3 && j.boulet <= 0 && Math.sin(t * 34) > 0.45 && m.phase !== 'decollage'); pt(r, x, y, j.tenu ? 0.5 : 0); pose(o); const vise = m.battle ? j.vise : 0, gauche = !haut && Math.cos(vise) < 0; o.sens = (o.sens ?? (gauche ? -1 : 1)) + ((gauche ? -1 : 1) - (o.sens ?? 0)) * 0.3; o.corps.rotation.y = haut ? PI / 2 - 0.08 : (PI / 2 - 0.5 * Math.abs(o.sens)) * (o.sens || 0.01); r.scale.set(k * (j.aile > 0 ? 1.18 : 1), k * (j.aile > 0 ? 0.86 : 1), k);
      r.rotation.z = j.boulet > 0 ? -t * 16 : ko ? Math.sin(t * 26) * 0.35 - (haut ? vise : 0) : m.battle ? (haut ? -vise : gauche ? borne(Math.sin(vise), -1, 1) * 0.9 : -borne(Math.sin(vise), -1, 1) * 0.9) : -borne(j.vy / 455, -1, 1) * 0.24 - borne(j.vx / 455, -1, 1) * 0.06; o.pente.rotation.x = haut ? (m.battle ? borne((j.vy * Math.cos(vise) - j.vx * Math.sin(vise)) / 455, -1, 1) * 0.5 : borne(j.vy / 455, -1, 1) * 0.5) : 0.24 + borne(j.vy / 455, -1, 1) * 0.28; const ph = o.ph = (o.ph ?? i * 1.7) + (t - (o.t ?? t)) * (j.aile > 0 ? 24 : j.tient ? 15 : j.lent > 0 ? 4 : sol > 0.98 ? 2.5 : 9.5 + Math.max(0, -j.vy) * 0.013); o.t = t;
      Mod.animerMonture(o, ph, { ko, recul: Math.max(0, 1 - j.tirT / 0.12), bec: j.tient || j.aile > 0 ? 0.8 : j.tirT < 0.1 ? 0.35 : 0, penche: borne(j.vx / 455, -1, 1), vol: sol > 0.98 ? 0.35 : 1, gaz: 0.7 + Math.max(0, j.vx / 455) * 0.7 + (j.aile > 0 ? 1.3 : 0) });
      if (m.battle) halo(x, y, 118, f.coul, 0.75, -1.2);
      if (j.flash > 0) halo(x, y, 110, '#ffffff', 0.8); if (j.boulet > 0) halo(x, y, 120, '#ffb52a', 0.8); if (j.elan > 0) halo(x - 50, y, 80, '#a4ff5a', 0.5); if (j.sup >= 1 && !j.oeuf) halo(x, y, 96 + Math.sin(t * 7) * 10, '#ffc93c', 0.55, -0.6); if (j.rage > 0) halo(x, y, 120, '#ff5a1f', 0.7, -0.5); if (j.brule > 0) halo(x, y, 80, '#ff3a1a', 0.7); if (j.tornade > 0) { halo(x, y, 180, '#2fd3d0', 0.4, -0.7); for (let q = 0; q < 9; q++) { const a = t * 11 + q * PI * 2 / 9, d = q % 3 ? 150 : 95; tir('boomerang', x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 0, t, 1.35); } } for (let q = 0; q < (j.bebes || 0); q++) { const [bx, by] = m.placeBebe(j, q); pt(O, bx, by, 0.8); if (haut) { O.rotation.set(0.5, PI / 2, 0); O.rotation.order = 'XYZ'; } else O.rotation.set(0.1, PI / 2 - 0.4, 0); O.scale.setScalar(1.05); pose1(petits[(t * 9 + q) % 2 < 1 ? 0 : 1]); O.rotation.order = 'XYZ'; }
      if (j.tirT < 0.05) halo(x + Math.cos(vise) * 84, y + Math.sin(vise) * 84 - 6, 44, ['#ffe08a', '#ffe08a', '#ffb52a', '#ffe08a', '#5ff6ff', '#7dff6a'][m.ere], 1);
      if (ko) for (let q = 0; q < 4; q++) { const a = t * 8 + q * PI / 2; pt(O, x - 6 + Math.cos(a) * 36, y - (haut ? 20 - Math.sin(a) * 36 : 88), haut ? 3 : 1 + Math.sin(a) * 0.9); O.rotation.set(0, t * 6, 0); O.scale.setScalar(1); pose1(lum.etoile); }
      /* Ralenti par un tir : halo bleu et cailloux qui tournent, un anneau se vide avec le temps restant (dessiné par la couche 2D) */
      if (j.lent > 0) { halo(x, y, 105, '#4aa8ff', 0.6, -0.4); for (let q = 0; q < 6; q++) { const a = -t * 3.2 + q * PI / 3; pt(O, x + Math.cos(a) * 78, y + 4 + Math.sin(a) * (haut ? 72 : 26), haut ? 0.8 : Math.sin(a) * 1.9); O.rotation.set(t * 2 + q, t + q, 0); O.scale.setScalar(0.9 + (q % 3) * 0.25); pose1(lum.frein); } }
      if (j.glisse > 0.1 || (j.pousse > 0 && ko)) halo(x - j.vx * 0.06, y - j.vy * 0.06, 74, '#ffffff', 0.45, -0.5);
      if (j.bulle) { let q = bulles[i]; if (!q) { q = bulles[i] = new T.Mesh(K.boule(2.25, 26, 18), new T.MeshStandardMaterial({ color: '#8ff5e8', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false, emissive: '#2fb6a8', emissiveIntensity: 0.25 })); const c = new T.Mesh(new T.TorusGeometry(2.25, 0.045, 6, 48), K.lueur('#b8fff4', 0.85)); q.add(c); jeu.add(q); } q.visible = true; pt(q, x, y - 8, 0); q.scale.set(1 + Math.sin(t * 5) * 0.03, 0.92 - Math.sin(t * 5) * 0.03, 1); }
      if (j.enclume > 0) { const q = attache(i, 'enclume'); if (haut) pt(q, x - Math.cos(vise) * 88, y - Math.sin(vise) * 88 + 6, -0.6); else pt(q, x - 8, y + 92, 0.6); q.rotation.z = Math.sin(t * 5 + i) * 0.12 - (haut ? PI / 2 : 0); } if (j.aimant > 0) { const q = attache(i, 'aimant'); pt(q, x + 48, y - 92, 0.8); q.rotation.z = Math.sin(t * 9) * 0.25; q.scale.setScalar(0.85); }
    });
    for (let i = 0; i < js.length; i++) for (let k = i + 1; k < js.length; k++) { const a = js[i], b = js[k]; if (a.oeuf || b.oeuf || a.tenu === b || b.tenu === a || !m.allies(a, b) || !(a.duo > 0 && b.duo > 0) || Math.hypot(a.x - b.x, a.y - b.y) > 175) continue; const n = 5; for (let q = 0; q < n; q++) { const u = (q + t * 1.6 % 1) / n; pt(O, a.x + (b.x - a.x) * u - Math.sin(u * PI) * 14, a.y + (b.y - a.y) * u, 1.3); O.rotation.set(0, 0, 0); O.scale.setScalar(1); pose1(lum.lien); } }
  }
  const RONDS = new Set(['roche', 'braise', 'caillou', 'renvoi', 'eclat', 'plomb', 'spore', 'boulet']);
  function tir(p, x, y, vx, vy, t, k = 1) {
    const L3 = Mod.LUMINEUX[p]; pt(O, x, y, 1.9); V.set(vx, -vy, 0).normalize(); if (p === 'boomerang') O.rotation.set(0.3, 0, -t * 17); else if (p === 'bulle') O.rotation.set(0, 0, 0); else if (RONDS.has(p)) O.rotation.set(t * 7, t * 5, 0); else O.quaternion.setFromUnitVectors(AVANT, V);
    if (!L3) { let g = tirs[p]; if (!g) g = tirs[p] = lot(Mod.forme((Mod.TIRS[p] || Mod.TIRS.caillou)()), 130); O.scale.setScalar(k * 1.2); return pose1(g); }
    let g = lum[p]; if (!g) { const [c, r, l] = L3, q = new T.CapsuleGeometry(r, l, 5, 12); q.rotateX(PI / 2); g = lum[p] = [lotLum(q, K.lueur(c), 260), lotLum(q, K.lueur('#ffffff'), 260)]; } O.scale.setScalar(k * (1 + 0.1 * Math.sin(t * 40))); pose1(g[0]); O.position.z += L3[1] * 1.1 * k; O.scale.multiplyScalar(0.55); pose1(g[1]);
  }
  let ombre = null;
  /* Colonnes et arènes : des blocs de l'époque, empilés pour remplir chaque mur */
  let blocs = [], petits = [], portes = [];
  function lesMurs(m, t) {
    if (m.battle && !ombre) { ombre = new T.Mesh(new T.PlaneGeometry(90, 60), new T.MeshBasicMaterial({ color: '#1a0f14', transparent: true, depthWrite: false })); ombre.position.z = -3; ombre.renderOrder = -1; jeu.add(ombre); } if (ombre) { ombre.visible = !!m.battle; ombre.material.opacity = haut ? (m.ere === 5 ? 0.25 : 0.4) : 0.16; }
    let g = blocs[m.ere]; for (const [i, q] of blocs.entries()) if (q) q.visible = i === m.ere; if (m.murs.length && !g) g = blocs[m.ere] = lot(Mod.forme(Mod.BLOCS[m.ere]()), 170, K.TRAIT);
    if (g) { for (const w of m.murs) { const nx = Math.max(1, Math.round(w.l / 45)), ny = Math.max(1, Math.round(w.h / 45)), l = 2 * w.l / nx, h = 2 * w.h / ny; for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) { pt(O, w.x - w.l + (i + 0.5) * l, w.y - w.h + (k + 0.5) * h, -0.4 + ((i + k) % 2) * 0.12); O.rotation.set(0, 0, m.ere === 5 ? i + k * 2 : 0); O.scale.set(l / U, h / U, 1.7); pose1(g); } } finLot(g); }
    if (!petits.length) petits = [true, false].map(h => lot(Mod.forme(Mod.bebe(h)), 24));
    const P = m.phase === 'tunnel' ? m.portes : null; for (let i = 0; i < 3; i++) { let q = portes[i]; if (!P) { if (q) q.visible = false; continue; } if (!q) { q = portes[i] = new T.Group(); q.add(new T.Mesh(new T.TorusGeometry(2.35, 0.24, 10, 40), K.toon({ color: '#ffc93c', emissive: '#c06a10', emissiveIntensity: 0.5 })), new T.Mesh(new T.CircleGeometry(2.3, 32), K.lueur('#2fd3d0', 0.35))); jeu.add(q); } const o = P.l[i]; q.visible = P.x > -150; pt(q, P.x, o.y, 0.2); q.scale.setScalar(1 + 0.03 * Math.sin(t * 6 + i) + (o.flash || 0) * 0.8); q.children[1].material.color.set(['#ff8a1f', '#2fd3d0', '#b35cff'][i]); }
  }
  function lesTirs(m, t) {
    for (const s of m.tirs) tir(s.p, s.x, s.y, s.vx, s.vy, s.t, s.taille || 1); for (const b of m.balles) if (!(b.attente > 0)) { pt(O, b.x, b.y, 1.2); O.rotation.set(0, 0, 0); O.scale.setScalar((b.r + 19) / U); pose1(lum.danger); tir(b.p, b.x, b.y, b.vx, b.vy, b.t, b.r > 20 ? 1.05 : 0.95); if (b.p === 'braise') halo(b.x, b.y, 62, '#ff8a2a', 0.6, 1); }
    for (const o of m.objets) { let g = objs[o.type]; if (!g) g = objs[o.type] = lot(Mod.forme(Mod.OBJETS3[o.type]()), o.type === 'ambre' ? 160 : 12); if (o.type === 'ambre' && o.t > 28 && Math.sin(t * 20) < 0) continue; pt(O, o.x, o.y, 1.2); O.rotation.set(o.type === 'ambre' ? 0.2 : 0, o.type === 'ambre' ? t * 4 + o.y : Math.sin(t * 2 + (o.ph || 0)) * 0.6, Math.sin(t * 2.4 + (o.ph || 0)) * 0.12); O.scale.setScalar(o.type === 'ambre' ? 1.05 : 1 + 0.07 * Math.sin(t * 5)); pose1(g); if (o.type !== 'ambre') halo(o.x, o.y, 78, ['enclume', 'aimant'].includes(o.type) ? '#ff7a5a' : '#ffe9a0', 0.75, 0.2); }
    rayons.forEach((g, i) => { const r = m.rayons[i]; g.visible = !!r; if (!r) return; pt(g, r.x, r.y, 1.5); g.rotation.z = -r.a; const c = r.feu ? ['#ff5a1f', '#ff8a2a', '#fff0b0'] : m.ere === 5 ? ['#ff3fa8', '#ff5ab8', '#ffffff'] : ['#ff2f5a', '#ff4f7b', '#ffffff'], charge = r.t < r.charge, q = charge ? r.t / r.charge : r.t > r.charge + r.duree ? 1 - (r.t - r.charge - r.duree) / 0.18 : Math.min(1, (r.t - r.charge) / 0.06), l = r.large / U * Math.max(0.001, q) * (1 + 0.08 * Math.sin(t * 70));
      g.children.forEach((k, n) => { k.material.color.set(c[n]); k.visible = !charge || n < 2; k.material.opacity = charge ? (n ? 0.9 : 0.16 + 0.26 * q * (0.6 + 0.4 * Math.sin(t * 40))) : [0.32, 0.96, 0.99][n]; const e = charge && n ? 0.08 : l; k.scale.set(1, e, e); }); halo(r.x, r.y, charge ? 36 + 60 * q : r.large * 2.2, c[1], 0.9, 2.4); });
  }
  function lesEffets(parts, ondes) {
    for (const p of parts) { const g = p.rond ? boules : eclats, k = borne((p.d - p.t) * 6, 0, 1), r = p.rond ? p.r * (0.6 + p.t * 1.6) * (0.35 + 0.65 * k) : p.r * 0.75 * k; if (g.n >= g.max) continue; pt(O, p.x, p.y, 1 + (p.r % 1.3)); O.rotation.set(p.a, p.a * 0.7, 0); O.scale.setScalar(Math.max(0.01, r / U)); g.corps.setColorAt(g.n, col(p.c)); pose1(g); } for (const g of [boules, eclats]) if (g.corps.instanceColor) g.corps.instanceColor.needsUpdate = true;
    anneaux.forEach((a, i) => { const o = ondes[i]; a.visible = !!o; if (!o) return; const k = o.t / 0.4; pt(a, o.x, o.y, 1.4); a.scale.setScalar(o.r / U * (0.3 + 0.7 * Math.sqrt(k))); a.material.color.set(o.c); a.material.opacity = (1 - k) * 0.85; });
  }

  /* ---------- Une image du jeu ---------- */
  function dessiner({ partie: m, ere = 0, fiches, dist, t, dt, parts, ondes, secousse, u, vueHaut }) {
    haut = !!(m ? m.haut : vueHaut); const e = m ? m.ere : ere, apres = m && m.suivante != null ? m.suivante : Math.min(5, e + 1), dans = u > 0.5 && u < 4.6, epoque = u >= 4.6 ? apres : e; if (!dans) Decors.batir(w, epoque, haut); else if (u > 1.8) Decors.batir(w, apres, haut);
    for (const h of halos) h.pris = h.visible = false; jeu.visible = !!m; Decors.montrer(!dans); if (dans && !tunnel) faireTunnel(); if (tunnel) tunnel.visible = dans;
    if (dans) { w.scene.background = null; tunnel.rotation.z = t * 0.5; tunnel.tex.offset.y = -t * 1.3; tunnel.choses.forEach(g => { const z = (g.z0 + t * 62) % 160; g.position.set(Math.cos(g.a) * g.r, Math.sin(g.a) * g.r, z - 135); g.rotation.set(t * 2 + g.a, t * 1.4, 0); }); } else { w.scene.background = Decors.ciel; Decors.avancer(dist, t); }
    if (m) {
      const dec = m.phase === 'decollage' && m.phaseT < 2.6; if (dec && !falaise) faireFalaise(); if (falaise) { falaise.visible = dec; falaise.rotation.x = haut ? Decors.PENCHE : 0; falaise.position.y = haut ? -4 : 0; falaise.position.z = haut ? 3.4 : 0; if (dec) falaise.position.x = -(Math.max(0, m.phaseT - 0.5) ** 2) * 9.5; }
      lesMurs(m, t); lesBetes(m, t); leChef(m, t); lesPilotes(m, fiches, t); lesTirs(m, t); lesEffets(parts, ondes);
      for (const k in tirs) finLot(tirs[k]); for (const k in objs) finLot(objs[k]); for (const k in lum) Array.isArray(lum[k]) ? lum[k].forEach(finLot) : finLot(lum[k]); petits.forEach(finLot); finLot(boules); finLot(eclats);
    }
    w.cam.position.x = -secousse[0] / U; w.cam.position.y = secousse[1] / U; w.avance(dt); w.dessine();
  }
  /* ---------- Images pour les menus : dessinées sur fond vide, puis reprises par la couche 2D ---------- */
  const couche = document.createElement('canvas');
  function calque(liste) {
    for (const o of calques.values()) o.racine.visible = false;
    for (const q of liste) { const k = cle(q, q.ere || 0); let m = calques.get(k); if (!m) { if (calques.size > 14) { for (const o of calques.values()) { vider(o.racine); liberer(o); } calques.clear(); } m = Mod.monture(q.look, q.coul, q.sig, q.ere || 0, q.esp ?? q.look); scene2.add(m.racine); calques.set(k, m); } m.racine.visible = true; pt(m.racine, q.x, q.y, 0); m.racine.scale.setScalar(q.k); m.regard = 0.5; Mod.animerMonture(m, q.t, { ko: q.ko }); }
    w.cam.position.x = w.cam.position.y = 0; w.rendu.shadowMap.autoUpdate = false; w.rendu.render(scene2, w.cam); w.rendu.shadowMap.autoUpdate = true; couche.width = vue.width; couche.height = vue.height; couche.getContext('2d').drawImage(vue, 0, 0); return couche;
  }
  function portrait(look, coul, sig) {
    const k = look + coul + sig; if (portraits.has(k)) return portraits.get(k); const F = Mod.formesDe(look, coul, sig), g = new T.Group(); g.add(Mod.maille(F.tete)); g.rotation.set(0.05, 0.45, 0); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), s = 9 / Math.max(b.max.y - b.min.y, b.max.x - b.min.x); g.scale.setScalar(s); g.position.copy(c).multiplyScalar(-s); for (const o of calques.values()) o.racine.visible = false; scene2.add(g); w.cam.position.x = w.cam.position.y = 0; w.rendu.render(scene2, w.cam); scene2.remove(g);
    const i = document.createElement('canvas'); i.width = i.height = 160; const e = vue.height / 900, r = 210 * e; i.getContext('2d').drawImage(vue, vue.width / 2 - r, vue.height / 2 - r, 2 * r, 2 * r, 0, 0, 160, 160); portraits.set(k, i); return i;
  }
  /* La vue d'un joueur pour son téléphone : sur le dos de son ptéro, ou de face avec le jeu entier autour de lui (voir KayouJeu.vue, plateforme/src/js/hote.js). */
  let oeil = null;
  function vueDe(v, m, j, f) {
    if (!w || !jeu.visible || !m || !j) return null; oeil = oeil || new T.PerspectiveCamera(60, 2, 0.15, 260); const o = j.oeuf ? oeufs.get(j.no) : montures.get(cle(f, m.ere)); if (!o) return null; const q = o.racine.position, a = m.battle ? j.vise : 0, d = [Math.cos(a), -Math.sin(a), 0], up = haut ? [0, 0, 1] : [0, 1, 0];
    if (!haut && m.battle) { d[0] = d[0] < 0 ? -1 : 1; d[1] = 0; }
    const e = v.vue === 'fps' ? [q.x - d[0] * 4.2 + up[0] * 2, q.y - d[1] * 4.2 + up[1] * 2, q.z + up[2] * 2] : [q.x, q.y - 2, q.z]; KayouJeu.suivre(oeil, v, e, d, up, 17); return { rendu: w.rendu, scene: w.scene, camera: oeil };
  }
  return { vueDe, creer, taille, dessiner, calque, portrait, chauffer, nettoyer, oublier, preparer, place, get w() { return w; }, get reste() { return files.length; } };
})();
