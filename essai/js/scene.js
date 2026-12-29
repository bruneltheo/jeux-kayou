/* La veillée : le ciel et la lumière prennent la couleur du jeu visé.
   haut et bas : le ciel ; soleil : [couleur, force, direction] ; ciel : [d'en haut, du sol, force] ; loin : les silhouettes, de la plus proche à la plus lointaine ;
   astre : [x, y, rayon, couleur] ; etoiles : de 0 à 1 ; lucioles : la couleur des points qui flottent */
const VEILLEES = {
  'cache-cache': { haut: '#3a2f6b', bas: '#e88a7a', soleil: ['#ffb08a', 1.9, [-22, 20, 16]], ciel: ['#b9a8f0', '#8a5a50', 0.95], loin: ['#7a4468', '#a8607a'], astre: [15, 13, 3.4, '#ffe2c0'], etoiles: 0.35, lucioles: '#ffd9a0' },
  esquive: { haut: '#14545e', bas: '#e6c06a', soleil: ['#ffd08a', 2, [-26, 18, 12]], ciel: ['#9fe0c8', '#6a6a35', 0.95], loin: ['#2c6652', '#6a9668'], astre: [17, 9.5, 4, '#fff0b0'], etoiles: 0.12, lucioles: '#d8ff9a' },
  'cro-macons': { haut: '#2d3f66', bas: '#f2ad5a', soleil: ['#ffc070', 2, [-24, 17, 14]], ciel: ['#a8bfe8', '#8a6038', 0.95], loin: ['#6a4a50', '#a87858'], astre: [-3, 8.5, 3.6, '#ffe9a8'], etoiles: 0.15, lucioles: '#ffe0a0' },
  'chateau-magnon': { haut: '#4a1f3c', bas: '#f08038', soleil: ['#ff9a58', 2.1, [-24, 15, 14]], ciel: ['#d8a0b0', '#8a4028', 0.9], loin: ['#6a2832', '#b04c38'], astre: [16, 8, 4.6, '#ffd890'], etoiles: 0.18, lucioles: '#ffb060' },
  'ptero-squad': { haut: '#2f5fa8', bas: '#ffb0a0', soleil: ['#ffd8b8', 2.3, [-20, 24, 16]], ciel: ['#b8d8ff', '#a87060', 1.05], loin: ['#8a6a98', '#d09aa8'], astre: [17, 14, 3.4, '#fff4dc'], etoiles: 0.08, lucioles: '#ffffff' },
  kayou: { haut: '#3b2a5a', bas: '#f0793a', soleil: ['#ffa860', 2.1, [-24, 18, 14]], ciel: ['#c8a8e0', '#a05028', 0.92], loin: ['#7a3636', '#b85a3a'], astre: [15.5, 9.5, 4.2, '#ffe0a0'], etoiles: 0.25, lucioles: '#ffc070' },
  'speed-dino': { haut: '#2a78a0', bas: '#ffd070', soleil: ['#ffe0a0', 2.5, [-20, 22, 16]], ciel: ['#c0e4f0', '#a08040', 1.05], loin: ['#8a6a3c', '#c89c58'], astre: [16, 12, 3.8, '#fff6c8'], etoiles: 0, lucioles: '#fff0b0' },
  'cro-paumes': { haut: '#070d22', bas: '#24466a', soleil: ['#8fb4f0', 1.15, [18, 26, 10]], ciel: ['#6a8ad0', '#2a2c40', 0.62], loin: ['#101c34', '#1c3450'], astre: [16, 14.5, 2.6, '#eaf2ff'], etoiles: 1, lucioles: '#9fffd0' },
};
/* Le décor vivant : un canyon de Kayou, un feu de camp, les joueurs debout autour. Même repère que la page, 1600 x 900. */
function creerScene(toile) {
  const K = Kayou3D, w = K.monde({ canvas: toile, fov: 20, ombres: 17, fond: '#8fc4d8' }), S = w.scene;
  const PLACES = [140, 306, 472, 638, 962, 1128, 1294, 1460], SOL = 800;
  const CAM = [0, 7.2, 38], VISEE = [0, 5.15, 0]; // le pied des joueurs tombe à 800 dans la page
  const nuit = document.createElement('div'); nuit.id = 'nuit'; toile.after(nuit);
  let t = 0, parUnite = 68, zPieds = 0;

  /* ----- le canyon ----- */
  const sol = K.solPeint(96, 60, { cercle: true }); sol.position.z = -6; S.add(sol);
  const loin = [], mi = [], proche = [];
  for (const [x, z, r, haut] of [[-31, -30, 7, 13], [-20, -33, 6, 9], [-41, -27, 7, 16], [20, -33, 6.5, 10], [31, -30, 7, 14], [42, -27, 7, 16], [-9, -40, 5, 6], [9, -41, 5, 6.5]]) loin.push(...K.mesa(x, z, r, haut, Math.max(4, Math.round(haut / 1.6))));
  K.murDalles(mi, -34, 34, -17, 46, 1.5);
  for (const [x, z, r, haut] of [[-17, -14, 2.4, 3.4], [17.5, -14, 2.6, 4], [-24, -11, 2.6, 5.5], [24.5, -11, 2.6, 5]]) mi.push(...K.mesa(x, z, r, haut, 4));
  proche.push(...K.agave(-13.6, -5, 0), ...K.agave(14, -6, 0), ...K.buisson(-10.2, -8, 0), ...K.buisson(9.4, -9, 0), ...K.fleurs(11.8, -4.4, 0, '#e8563a'), ...K.fleurs(-8.4, -5.4, 0, '#ffc93c'));
  for (const [x, z] of [[-15.6, -3], [-6.8, -8], [7, -7.6], [15.8, -2.6], [2.4, -10], [-2.6, -10.6]]) proche.push(...K.herbe(x, z, 0, 9, 0.6));
  for (const [l, tr] of [[loin, K.TRAIT_GROS], [mi, K.TRAIT_GROS], [proche, K.TRAIT_FIN]]) S.add(K.pose(l, { trait: tr }));
  const met = (o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; S.add(o); return o; };
  met(K.crane(1.15), 7.4, -10.5, -0.5); met(K.cactus(1.7), -12, -10, 0.3); met(K.cactus(1.3), 13.4, -10.4, 1.2); met(K.pilier(2), -19.5, -8, 0.4); met(K.pilier(3), 20, -8, 1);
  const raptor = K.bete('raptor', { finesse: 0.6 }); raptor.scale.setScalar(0.46); raptor.position.z = -12.6; S.add(raptor);
  const ptero = K.bete('ptero', { finesse: 0.6 }); ptero.scale.setScalar(0.8); S.add(ptero);

  /* ----- le ciel de la veillée ----- */
  const uCiel = { haut: { value: new THREE.Color() }, bas: { value: new THREE.Color() }, astre: { value: new THREE.Color() }, place: { value: new THREE.Vector3() }, etoiles: { value: 0 }, t: { value: 0 } };
  const voute = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), new THREE.ShaderMaterial({ depthWrite: false, uniforms: uCiel, vertexShader: 'varying vec2 p;void main(){p=position.xy+vec2(0.,30.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 haut,bas,astre;uniform vec3 place;uniform float etoiles,t;varying vec2 p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){vec3 c=mix(bas,haut,smoothstep(2.,34.,p.y));vec2 g=floor(p*.9),f=fract(p*.9)-.5;float k=h(g);vec2 d=f-(vec2(h(g+3.),h(g+7.))-.5)*.7;
        float e=step(.86,k)*smoothstep(.1*(.5+h(g+9.)),0.,length(d))*(.65+.35*sin(t*(1.+k*3.)+k*90.));c+=e*etoiles*smoothstep(6.,24.,p.y);
        float r=length(p-place.xy);c=mix(c,astre,smoothstep(place.z,place.z-.12,r));c+=astre*(.34*exp(-max(0.,r-place.z)*.32));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  voute.position.set(0, 30, -78); voute.renderOrder = -10; S.add(voute); S.background = null; S.fog = new THREE.Fog('#fff', 46, 104);
  const silhouettes = [[-52, 9, 3], [-66, 14, 11]].map(([z, H, g]) => { // deux lignes de mesas découpées
    const f = new THREE.Shape(); f.moveTo(-90, -2); let x = -90, k = g; while (x < 90) { const l = 5 + K.bruitR(k) * 11, y = H * (0.35 + K.bruitR(k + 1) * 0.65), c = 2 + K.bruitR(k + 2) * 6; f.lineTo(x, H * 0.16); f.lineTo(x + 1.6, H * 0.24); f.lineTo(x + 2.1, y); f.lineTo(x + 2.1 + l, y); f.lineTo(x + 2.6 + l, H * 0.24); x += 4.2 + l; f.lineTo(x, H * 0.16); x += c; k += 3; }
    f.lineTo(90, -2); const m = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ fog: false, toneMapped: false })); m.position.z = z; m.renderOrder = -9; S.add(m); return m; });
  const lucioles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), K.lueur('#ffffff', 0.9), 46), pose_ = new THREE.Object3D(); lucioles.frustumCulled = false; S.add(lucioles);
  /* l'ambiance glisse vers celle du jeu visé en une demi-seconde */
  const vers = {}, ici = { haut: uCiel.haut.value, bas: uCiel.bas.value, astre: uCiel.astre.value, soleil: w.soleil.color, ciel: w.ciel.color, sol: w.ciel.groundColor, loin0: silhouettes[0].material.color, loin1: silhouettes[1].material.color, lucioles: lucioles.material.color, brume: S.fog.color }, nombres = {}; let lieu = null;
  function veiller(id, dt) {
    const V = VEILLEES[id] || VEILLEES.kayou, premier = lieu === null;
    if (id !== lieu) { lieu = id; Object.entries({ haut: V.haut, bas: V.bas, astre: V.astre[3], soleil: V.soleil[0], ciel: V.ciel[0], sol: V.ciel[1], loin0: V.loin[0], loin1: V.loin[1], lucioles: V.lucioles, brume: V.loin[1] }).forEach(([n, c]) => { vers[n] = new THREE.Color(c); }); vers.n = [V.soleil[1], V.ciel[2], V.etoiles, ...V.astre.slice(0, 3), ...V.soleil[2]]; }
    const k = premier ? 1 : 1 - Math.exp(-dt * 7); for (const n in ici) ici[n].lerp(vers[n], k); vers.n.forEach((v, i) => { nombres[i] = premier ? v : nombres[i] + (v - nombres[i]) * k; });
    w.soleil.intensity = nombres[0]; w.ciel.intensity = nombres[1]; uCiel.etoiles.value = nombres[2]; uCiel.place.value.set(nombres[3] * 1.62, nombres[4] * 1.3, nombres[5] * 1.5); w.ambiance({ direction: [nombres[6], nombres[7], nombres[8]] }); uCiel.t.value = t;
    for (let i = 0; i < 46; i++) { const a = K.bruitR(i + 1), b = K.bruitR(i + 50), c = K.bruitR(i + 99); pose_.position.set((a - 0.5) * 34 + Math.sin(t * (0.3 + b * 0.4) + i) * 1.2, 0.5 + b * 7 + Math.sin(t * (0.5 + a * 0.5) + i * 2) * 0.6, -12 + c * 13); pose_.scale.setScalar((0.025 + c * 0.035) * (0.55 + 0.45 * Math.sin(t * (1.5 + a * 2) + i * 5))); pose_.updateMatrix(); lucioles.setMatrixAt(i, pose_.matrix); } lucioles.instanceMatrix.needsUpdate = true;
  }

  /* ----- le feu ----- */
  const foyer = new THREE.Group(); foyer.position.set(0, 0, -0.5); S.add(foyer);
  const pierres = []; for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, r = 0.24 + (i % 3) * 0.05; pierres.push(K.M(K.caillasse(r, i + 3), K.GRES[i % 3], [Math.cos(a) * 1.18, 0.12, Math.sin(a) * 0.95], [i, i * 2, 0])); }
  for (const [ry, x] of [[0.5, -0.1], [-0.6, 0.1], [1.6, 0]]) pierres.push(K.M(K.tube(0.13, 0.15, 1.5, 8), K.BOIS[0] || K.BOIS2, [x, 0.24, 0], [0, ry, 1.45]));
  foyer.add(K.pose(pierres, { trait: K.TRAIT_FIN }));
  const flammes = [];
  for (const [x, z, r, h, c, p] of [[0, 0, 0.62, 2.1, '#e4501f', 0], [-0.34, 0.12, 0.36, 1.25, '#e4501f', 1.7], [0.36, 0.1, 0.34, 1.1, '#e4501f', 3.1], [0, 0.3, 0.42, 1.5, '#ff9a2e', 0.5], [-0.26, 0.4, 0.22, 0.85, '#ff9a2e', 2.2], [0.27, 0.4, 0.22, 0.8, '#ff9a2e', 4], [0, 0.55, 0.24, 0.95, '#ffe08a', 1.2]]) {
    const g = new THREE.SphereGeometry(r, 9, 12), q = g.attributes.position; // une goutte : ronde en bas, pointue en haut
    for (let i = 0; i < q.count; i++) { const y = (q.getY(i) + r) / (2 * r), k = y < 0.35 ? 1 : 1 - ((y - 0.35) / 0.65) ** 0.8; q.setX(i, q.getX(i) * (y < 0.35 ? 1 : 0.35 + k * 0.65) * (y > 0.97 ? 0 : 1)); q.setZ(i, q.getZ(i) * (y < 0.35 ? 1 : 0.35 + k * 0.65)); q.setY(i, y * h); }
    const m = new THREE.Mesh(g, K.lueur(c)); m.position.set(x, 0.18, z); m.userData.p = p; foyer.add(m); flammes.push(m);
  }
  const lumiere = new THREE.PointLight('#ff8a34', 150, 30, 1.55); lumiere.position.set(0, 2.1, 3); foyer.add(lumiere);
  const fx = K.effets(S); let braise = 0;

  /* ----- les joueurs ----- */
  const gens = new Map(); // place -> { tete, p, anneau, vie }
  const xMonde = (px) => (px - 800) / parUnite;
  function personne(j) {
    let g = gens.get(j.place);
    if (g && g.tete !== j.tete) { g.p.jette(); g.p = null; }
    if (!g) { g = { vie: 9 }; gens.set(j.place, g); g.anneau = K.anneau(COULEURS[j.place], 1); S.add(g.anneau); }
    if (!g.p) { g.p = K.bonhomme(j.tete, { couleur: COULEURS[j.place], symbole: j.place, finesse: 0.75 }); g.p.taille(0.98); g.tete = j.tete; S.add(g.p.racine); }
    return g;
  }
  function oublier(place) { const g = gens.get(place); g.p.jette(); g.anneau.removeFromParent(); gens.delete(place); }

  /* ----- portraits pour les écrans de fin : dessinés une fois, puis gardés ----- */
  const portraits = new Map(); let studio = null;
  function portrait(tete, place, gagne) {
    const cle = `${tete}|${place}|${gagne}`; if (portraits.has(cle)) return portraits.get(cle);
    if (!studio) { studio = new THREE.Scene(); studio.add(new THREE.HemisphereLight('#fff1d8', '#b98a5a', 2.2)); const l = new THREE.DirectionalLight('#ffe2b0', 3); l.position.set(-4, 6, 7); studio.add(l); }
    const p = K.bonhomme(tete, { couleur: COULEURS[place], symbole: place, finesse: 0.75 }), cam = new THREE.PerspectiveCamera(20, 320 / 420, 0.1, 60), L = w.L, H = w.H, r = w.rendu.getPixelRatio(), c = document.createElement('canvas');
    for (let i = 0; i < 12; i++) p.joue(gagne ? 'crie' : 'repos', 0.05); p.racine.rotation.y = 0.12; studio.add(p.racine); cam.position.set(0, 2, 12.2); cam.lookAt(0, 1.55, 0);
    w.rendu.setPixelRatio(1); w.rendu.setSize(320, 420, false); w.rendu.setClearColor(0, 0); w.rendu.clear(); w.rendu.render(studio, cam); c.width = 320; c.height = 420; c.getContext('2d').drawImage(toile, 0, 0);
    p.jette(); w.rendu.setPixelRatio(r); w.rendu.setSize(L, H, false); portraits.set(cle, c); return c;
  }

  return {
    PLACES, SOL, portrait, monde: w,
    taille(l, h) {
      // Le cadre 1600 x 900 tient toujours en entier ; le reste de la fenêtre montre plus de décor.
      const vu = h / Math.min(l / 1600, h / 900) / 900; w.cam.fov = (2 * Math.atan(Math.tan(Math.PI / 18) * vu) * 180) / Math.PI;
      w.cam.position.set(...CAM); w.cam.lookAt(...VISEE); w.taille(l, h); w.cam.updateMatrixWorld();
      const k = Math.min(l / 1600, h / 900), [a] = w.ecran(0, 0, 0), [b] = w.ecran(1, 0, 0); parUnite = (b - a) / k;
    },
    /* joueurs : [{ place, x (rang autour du feu), tete, geste, absent }] ; seuls ceux de l'accueil sont montrés. */
    dessiner(dt, { joueurs = [], feuVisible = true, sombre = 0, ms = 0, jeu = 'kayou' } = {}) {
      t += dt; if (ms) w.mesure(ms);
      nuit.style.opacity = sombre;
      foyer.visible = feuVisible; const vif = joueurs.length ? 1 : 0.8;
      for (const m of flammes) { const p = m.userData.p; m.scale.set(1 + Math.sin(t * 9 + p) * 0.08, vif * (1 + Math.sin(t * 11 + p * 2) * 0.14), 1); m.rotation.z = Math.sin(t * 6 + p) * 0.12; }
      lumiere.intensity = (feuVisible ? 92 : 0) + (Math.sin(t * 13) + Math.sin(t * 7.3) * 0.7) * 8; veiller(jeu, dt);
      if (feuVisible && (braise -= dt) < 0) { braise = 0.35 + Math.random() * 0.5; fx.eclate((Math.random() - 0.5) * 0.6, 1.6, -0.3, ['#ffc93c', '#ff9a2e'], 2, 1.4, 0.07, 1.1); }
      for (const place of [...gens.keys()]) if (!joueurs.some((j) => j.place === place)) { const g = gens.get(place); if (feuVisible) fx.eclate(g.p.racine.position.x, 1, 0.3, [COULEURS[place], '#fff3d6'], 10, 4, 0.14, 0.6); oublier(place); }
      for (const j of joueurs) {
        const g = personne(j), p = g.p, a = j.geste > 0 ? 0.75 - j.geste : -1, x = xMonde(PLACES[j.x]), r = p.racine; if (g.a > a && a >= 0 && a < 0.2) g.fait = false; g.a = a; g.vie += dt;
        const tour = -Math.sign(x) * Math.min(0.5, 0.18 + Math.abs(x) * 0.03); r.position.set(x, 0, Math.abs(x) > 5 ? -0.5 : 0); g.anneau.position.set(x, 0.03, r.position.z);
        if (j.absent) { p.joue('assis', dt); r.position.y = -0.55; r.rotation.y = tour; continue; }
        if (a >= 0 && a < 0.5) { const q = a / 0.5; r.position.y = Math.sin(q * Math.PI) * 1.25; r.rotation.y = tour + q * 6.283; p.joue('saut', dt, { q }); g.vie = 0; continue; }
        if (g.vie < dt * 1.5 && !g.fait) { g.fait = true; fx.poussiere(x, r.position.z); fx.onde(x, r.position.z, 1.6, COULEURS[j.place]); }
        r.rotation.y = tour; const u = (t + j.x * 7.3) % 34; // de temps en temps, quelqu'un s'ennuie
        if (g.vie < 1.5) p.joue('salut', dt); else if (u < 2.4 && g.vie > 6) p.joue('danse', dt, { n: j.place }); else p.joue('repos', dt);
      }
      const rx = ((t * 2.6 + 8) % 62) - 31; raptor.position.x = rx; raptor.rotation.y = Math.PI / 2; raptor.anime?.(dt, { v: 2.6 });
      const px = 30 - ((t * 3.4 + 14) % 70); ptero.position.set(px, 10.4 + Math.sin(t * 0.9) * 0.5, -15); ptero.rotation.y = -Math.PI / 2; ptero.anime?.(dt, { v: 3.4 });
      fx.vit(dt); w.avance(dt); w.dessine();
    },
  };
}

/* Sans carte 3D disponible, l'accueil reste utilisable : un fond uni, et les étiquettes des joueurs. */
function sceneSimple() {
  const vide = toileDe(320, 420); document.body.classList.add('sans3d');
  return { PLACES: [140, 306, 472, 638, 962, 1128, 1294, 1460], SOL: 800, portrait: () => vide, taille() {}, dessiner() {} };
}
