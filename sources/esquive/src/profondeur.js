/* La profondeur du décor de Dino-squive : horizons en plusieurs plans, nuages, rayons de soleil, tapis d'herbe et premier plan flou.
   Tout est répété par morceaux autour de la caméra ; rien ici ne touche aux règles du jeu.
   creerProfondeur(w, BIOMES).place({ camX, a, b, k, T0, haut, rapide }) à chaque image. */
function creerProfondeur(w, BIOMES) {
  const K = Kayou3D, { T, M, bruitR } = K, PI2 = Math.PI * 2, alea = (n, a = 0, b = 1) => a + bruitR(n) * (b - a), mod = (x, n) => ((x % n) + n) % n;
  const col = c => new T.Color(c), mele = (a, b, k) => col(a).lerp(col(b), k), racine = new T.Group(); w.scene.add(racine);

  /* ---------- Les horizons : des bandes découpées, de plus en plus proches de la couleur du ciel ---------- */
  const PERIODE = 80, bosses = (g, n, r0, r1, y) => { const l = Array.from({ length: n }, (_, i) => [(i + alea(g + i, 0.1, 0.9)) * PERIODE / n, alea(g + i + 40, r0, r1), alea(g + i + 80, 0, y)]); return x => { let m = 0; for (const [c, r, h] of l) for (const d of [-PERIODE, 0, PERIODE]) { const u = (x - c - d) / r; if (Math.abs(u) < 1) m = Math.max(m, h + Math.sqrt(1 - u * u) * r * 0.62); } return m; }; };
  const plateaux = (g, n, r0, r1) => { const l = Array.from({ length: n }, (_, i) => [(i + alea(g + i, 0.2, 0.8)) * PERIODE / n, alea(g + i + 40, r0, r1), alea(g + i + 80, 0.45, 1)]); return x => { let m = 0; for (const [c, r, h] of l) for (const d of [-PERIODE, 0, PERIODE]) { const u = Math.abs(x - c - d) / r; m = Math.max(m, u < 0.72 ? h : u < 0.8 ? h * 0.8 : u < 1 ? h * 0.42 * (1 - (u - 0.8) * 2) : u < 1.6 ? h * 0.25 * (1.6 - u) / 0.6 : 0); } return m; }; };
  const pointes = (g, n, r0, r1, creux = 1) => { const l = Array.from({ length: n }, (_, i) => [(i + alea(g + i, 0.1, 0.9)) * PERIODE / n, alea(g + i + 40, r0, r1), alea(g + i + 80, 0.4, 1)]); return x => { let m = 0; for (const [c, r, h] of l) for (const d of [-PERIODE, 0, PERIODE]) { const u = Math.abs(x - c - d) / r; if (u < 1) m = Math.max(m, h * (1 - u) ** creux); } return m; }; };
  const RELIEFS = {
    foret: (g, H, i) => { const a = bosses(g, 15, 3, 6.5, 2.2), b = bosses(g + 9, 40, 1, 2.2, 0.5); return x => H * (i ? 0.42 : 0.66) + a(x) * H / 9 + b(x) * H / 16; },
    canyon: (g, H, i) => { const a = plateaux(g, 5, 5, 10); return x => H * (i ? 0.12 : 0.6) + a(x) * H * (i ? 1 : 0.45); },
    volcans: (g, H, i) => { const a = pointes(g, 6, 8, 16, 1.25), b = pointes(g + 5, 18, 2, 4); return x => H * 0.12 + Math.max(a(x), b(x) * 0.35) * H * 1.05; },
    grotte: (g, H, i) => { const a = pointes(g, 13, 2, 4.5, 1.7), b = bosses(g + 4, 9, 6, 9, 0); return x => H * 0.1 + a(x) * H + b(x) * H / 22; }
  };
  const PLANS = [{ z: -34, H: 7, d: 0.26 }, { z: -56, H: 9.5, d: 0.52 }, { z: -92, H: 16, d: 0.7 }, { z: -140, H: 25, d: 0.84 }], formes = new Map();
  function ruban(type, i) {
    const cle = type + i; if (formes.has(cle)) return formes.get(cle); const f = RELIEFS[type](i * 17 + 3, PLANS[i].H, i), pas = 0.4, n = PERIODE * 4 / pas, pos = [], part = [], idx = [];
    for (let q = 0; q <= n; q++) { const x = q * pas - PERIODE * 2, y = f(mod(x, PERIODE)); pos.push(x, -1, 0, x, y, 0); part.push(0, y / PLANS[i].H); if (q < n) { const a = q * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('part', new T.BufferAttribute(new Float32Array(part), 1)); g.setIndex(idx); formes.set(cle, g); return g;
  }
  const encre = () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { bas: { value: col('#fff') }, haut: { value: col('#000') } }, vertexShader: 'attribute float part;varying float v;void main(){v=part;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 bas;uniform vec3 haut;varying float v;void main(){gl_FragColor=vec4(mix(bas,haut,smoothstep(.0,.85,v)),1.);\n#include <colorspace_fragment>\n}' });
  const horizons = PLANS.map((p, i) => { const m = new T.Mesh(ruban('foret', i), encre()), t = new T.Mesh(ruban('grotte', i), m.material); for (const q of [m, t]) { q.frustumCulled = false; q.renderOrder = -5; racine.add(q); } t.visible = false; return { p, i, m, t }; });
  const teintes = BIOMES.map(B => PLANS.map(p => { const fond = mele(B.ciel, B.haut, B.grotte ? 0.45 : 0.12); return { haut: col(B.horizon).lerp(fond, p.d), bas: col(B.horizon).lerp(col(B.ciel), Math.min(0.96, p.d + 0.32)) }; }));

  /* ---------- Les nuages et les rayons de soleil ---------- */
  const texNuage = K.toile(256, 96, g => { for (let i = 0; i < 46; i++) { const u = alea(i, 0.14, 0.86), r = 10 + 24 * Math.sin(u * Math.PI) * alea(i + 60, 0.55, 1), x = u * 256, y = 72 - r * alea(i + 90, 0.35, 1), d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(255,255,255,.5)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); } });
  const matNuage = new T.MeshBasicMaterial({ map: texNuage, transparent: true, depthWrite: false, fog: false, toneMapped: false }), nuages = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 0.36), matNuage); m.scale.setScalar(alea(i + 7, 42, 78)); m.renderOrder = -6; racine.add(m); return m; });
  const texRayon = K.toile(64, 128, (g, l, H) => { const d = g.createLinearGradient(0, 0, l, 0); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.45, 'rgba(255,255,255,.9)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, l, H); g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, l, H); });
  const matRayon = new T.MeshBasicMaterial({ map: texRayon, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending }), rayons = [0, 1, 2, 3].map(i => { const m = new T.Mesh(new T.PlaneGeometry(alea(i, 3, 7), 26), matRayon); m.rotation.z = -0.42; racine.add(m); return m; });

  /* ---------- Le tapis : touffes et cailloux au bord de la piste, en deux dessins ---------- */
  const LONG = 60, brins = (() => { const l = []; for (let k = 0; k < 6; k++) { const a = k * 2.4, c = Math.cos(a), s = Math.sin(a), H = alea(k + 5, 0.5, 0.95), g = new T.ConeGeometry(0.075, H, 3, 1); g.translate(0, H / 2, 0); l.push(M(K.G(3, g), '#ffffff', [c * 0.12, 0, s * 0.1], [s * 0.42, a, -c * 0.42])); } return K.soude(l); })();
  const semis = (geo, n, zones, taille, graine) => { const mat = K.matiere({ vertexColors: true }, null), o = new T.Object3D(); K.lisse(geo); return { mat, dalles: [0, 1].map(() => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.receiveShadow = true; for (let i = 0; i < n; i++) { const q = graine + i * 3.1, Z = zones[i % zones.length], u = alea(q + 1); o.position.set(alea(q) * LONG, 0, Z[0] + (Z[1] - Z[0]) * u * u); o.rotation.set(0, alea(q + 2) * PI2, 0); o.scale.setScalar(alea(q + 0.5, ...taille)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } racine.add(m); return m; }) }; };
  const herbes = semis(brins, 260, [[-2.75, -9], [3.15, 7]], [0.55, 1.15], 1), cailloux = semis(K.soude([M(K.caillasse(0.13, 3, 0), '#ffffff')]), 60, [[-2.2, 2.6], [-2.5, -7], [2.8, 6]], [0.4, 1.3], 500);

  /* ---------- Le premier plan : des ombres floues qui passent vite, en bas et en haut de l'image ---------- */
  // Dessinées en tout petit puis agrandies : le flou est gratuit, sur tous les navigateurs.
  const feuille = (g, x, y, a, l, e) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -e, l, 0); g.quadraticCurveTo(l * 0.45, e, 0, 0); g.fill(); g.restore(); };
  const flou = (f) => { const t = K.toile(96, 48, (g, l, H) => { g.fillStyle = '#fff'; f(g, l, H); }); t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; return t; };
  const OMBRES = {
    plante: [n => flou((g, l, H) => { for (let k = 0; k < 13; k++) feuille(g, l / 2 + (k - 6) * 1.6, H + 2, -Math.PI / 2 + (k - 6) * 0.2 + alea(n + k, -0.1, 0.1), alea(n + k + 20, 24, 42), 3.4); }), n => flou(g => { for (let k = 0; k < 12; k++) feuille(g, 8 + k * 7.2, -2, Math.PI / 2 + alea(n + k, -0.5, 0.5), alea(n + k + 9, 14, 40), 4); })],
    roche: [n => flou((g, l, H) => { g.beginPath(); g.moveTo(4, H); for (let k = 0; k <= 7; k++) g.lineTo(10 + k * 11, H - Math.sin((k + 0.5) / 8 * Math.PI) * 30 * alea(n + k, 0.6, 1.1)); g.lineTo(l - 4, H); g.fill(); }), n => flou(g => { for (let k = 0; k < 7; k++) { const x = 6 + k * 13, r = alea(n + k, 4, 8), L = alea(n + k + 5, 12, 42); g.beginPath(); g.moveTo(x - r, 0); g.lineTo(x + alea(n + k, -2, 2), L); g.lineTo(x + r, 0); g.fill(); } })]
  };
  const texOmbres = {}; for (const t in OMBRES) texOmbres[t] = OMBRES[t].map(f => [1, 2, 3].map(f));
  const devant = Array.from({ length: 12 }, (_, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 0.5), new T.MeshBasicMaterial({ map: texOmbres.plante[i % 2][i % 3], transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false, opacity: 0.93 })); m.renderOrder = 20; racine.add(m); return m; });

  const A_ = new T.Color(), B_ = new T.Color(); let lieu = -1;
  return {
    racine,
    place({ camX, a, b, k, T0, haut, rapide }) {
      const S = k < 0.5 ? a : b, B = BIOMES[S], q = Math.abs(1 - 2 * k), monte = q * q * (3 - 2 * q), type = B.relief;
      if (S !== lieu) { lieu = S; for (const h of horizons) { h.m.geometry = ruban(type, h.i); h.t.visible = !!B.grotte && h.i < 3; } devant.forEach((m, i) => { m.material.map = texOmbres[B.grotte || B.volcan ? 'roche' : 'plante'][i % 2][i % 3]; }); }
      for (const h of horizons) { const x = Math.round(camX / PERIODE) * PERIODE, u = h.m.material.uniforms; h.m.visible = !haut; h.m.position.set(x, 0, h.p.z); h.m.scale.y = Math.max(0.02, monte); if (haut) h.t.visible = false; else if (B.grotte && h.i < 3) { h.t.visible = true; h.t.position.set(x + 23, 8.5 + (40 - h.p.z) * 0.232 + h.p.H * 0.35, h.p.z); h.t.scale.y = -Math.max(0.02, monte); } u.haut.value.copy(teintes[a][h.i].haut).lerp(teintes[b][h.i].haut, k); u.bas.value.copy(teintes[a][h.i].bas).lerp(teintes[b][h.i].bas, k); }
      matNuage.opacity = monte * (B.nuages || 0); matNuage.color.copy(A_.set(B.astre ? '#ffffff' : B.ciel)).lerp(B_.set(B.ciel), 0.35); nuages.forEach((m, i) => { m.visible = !haut && matNuage.opacity > 0.01; const L = 330; m.position.set(camX + mod(i * 47.1 + alea(i) * 30 - camX * 0.06 - T0 * 0.5, L) - L / 2, 30 + alea(i + 3) * 27, -186 - i * 0.5); });
      matRayon.opacity = monte * (B.rayons || 0) * (0.85 + Math.sin(T0 * 0.7) * 0.15); matRayon.color.set(B.soleil); rayons.forEach((m, i) => { m.visible = !haut && !rapide && matRayon.opacity > 0.01; const L = 70; m.position.set(camX + mod(i * 17.5 + alea(i + 11) * 9 - camX * 1, L) - L / 2, 12.5, -14 - i * 3); });
      const x0 = Math.floor((camX - LONG / 2) / LONG) * LONG; for (const s of [herbes, cailloux]) s.dalles.forEach((m, i) => { m.position.x = x0 + i * LONG; m.visible = !haut; }); herbes.dalles.forEach(m => { m.count = rapide ? 90 : Math.round(260 * (B.herbe ?? 1)); });
      herbes.mat.color.copy(A_.set(BIOMES[a].vert[1])).lerp(B_.set(BIOMES[b].vert[1]), k); cailloux.mat.color.copy(A_.set(BIOMES[a].piste)).lerp(B_.set(BIOMES[b].piste), k).multiplyScalar(0.62);
      devant.forEach((m, i) => { const enHaut = i % 2 === 1, z = enHaut ? 15 : 17.5, L = 76, x = mod(i * 6.33 + alea(i * 5 + 2) * 6 - camX, L) - L / 2; m.visible = !haut && !rapide && Math.abs(x) < 24; if (!m.visible) return; const e = enHaut ? 8.5 : 7; m.scale.set(e * (i % 4 < 2 ? 1 : -1), enHaut ? 10 : 11, 1); m.position.set(camX + x, enHaut ? 14.55 - 1.25 : 0.95 + 0.5 * alea(i), z); m.material.color.copy(A_.set(BIOMES[a].ombre)).lerp(B_.set(BIOMES[b].ombre), k); });
    }
  };
}
