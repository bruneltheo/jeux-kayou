/* La vue du dessus : le sol peint, le décor, les coureurs et les effets. En « poursuite », sur le téléphone, la même scène est vue de derrière un dino. */
const Vue = (() => {
  const K = Kayou3D, { T } = K, INCL = 0.33, FOV = 20; // inclinaison de la caméra en radians, points peints par unité
  const COS = Math.cos(INCL), SIN = Math.sin(INCL), HMAX = 28.5;
  let PX = 36, poursuite = false, large = 62, reg = { x: 0, z: 0, a: 0, h: 0, neuf: true }, w, fx, actif = false, calme = false, decor = null, piste = null, eau = null, t = 0, coureurs = new Map(), objets = null, cam = { x: 0, z: 0, h: HMAX }, fini = false;
  const THEMES = {
    canyon: { fond: '#dfae70', taches: ['#cf9656', '#ecc68e', '#c98d50'], piste: '#efd29a', bord: '#b9804a', grain: ['#ddb878', '#f9e4ba'], mur: [['#b5653a', '#e0a870'], ['#9c4f2d', '#cb8650'], ['#c47a48', '#e6b885']], amb: { fond: '#d8b06a', ciel: '#dfe9ff', sol: '#b9783f', soleil: '#fff1d6', force: 3.6, forceCiel: 1.35 }, trait: '#8a5230' },
    marais: { fond: '#7ea342', taches: ['#6c9236', '#93b852', '#5f8330'], piste: '#e2c990', bord: '#6f7a35', grain: ['#cbae72', '#f2e0b0'], mur: [['#7c4522', '#a5622f'], ['#5f8f2f', '#a4cc4e'], ['#8a6844', '#b98a58']], liquide: ['#2f8f86', '#1f6a6c', '#8fe0c8'], amb: { fond: '#7ea342', ciel: '#e8ffe0', sol: '#6f7a35', soleil: '#fff6d0', force: 3.3, forceCiel: 1.5 }, trait: '#4c5a22' },
    volcan: { fond: '#6e4c42', taches: ['#5d3f38', '#80594c', '#543630'], piste: '#d9b697', bord: '#46302b', grain: ['#c29a7a', '#ecd0b2'], mur: [['#5a4038', '#8a665a'], ['#4a332e', '#74564c'], ['#6b4a42', '#9a7466']], liquide: ['#ff6a14', '#c4260a', '#ffd24a'], amb: { fond: '#5a3a34', ciel: '#ffd9c0', sol: '#c4401f', soleil: '#ffe0b8', force: 3.2, forceCiel: 1.4 }, trait: '#3a221d' },
    glacier: { fond: '#eaf3fa', taches: ['#d5e4f0', '#ffffff', '#c6d9e8'], piste: '#dcc6a4', bord: '#a9bccb', grain: ['#c9b08c', '#f3e6cf'], mur: [['#8fa9c0', '#ffffff'], ['#a8c0d4', '#ffffff'], ['#7d98b0', '#f2faff']], liquide: ['#2f7fc4', '#1c5a9c', '#bfe9ff'], amb: { fond: '#dfeaf3', ciel: '#e8f2ff', sol: '#9fb4c8', soleil: '#fff6ea', force: 2.7, forceCiel: 1.35 }, trait: '#6f8aa0' },
  };
  const CIELS = { canyon: '#a9dcf0', marais: '#bfe6d2', volcan: '#e8946a', glacier: '#cfe9f8' };
  const alea = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- Le sol, peint d'un seul tenant. Là où il est percé, on voit la lave ou l'eau dessous. ---------- */
  function peindre(P) {
    const H = THEMES[P.theme], c = document.createElement('canvas'), L = TERRAIN.x * 2 * PX, h = TERRAIN.z * 2 * PX; c.width = L; c.height = h; const g = c.getContext('2d'), X = x => (x + TERRAIN.x) * PX, Y = z => (z + TERRAIN.z) * PX; let n = 1; const R = (a, b) => a + alea(n++) * (b - a);
    const tache = (x, y, r, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); for (let k = 0; k < 9; k++) { const q = k / 9 * 6.283, d = r * R(0.7, 1.15); k ? g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.8) : g.moveTo(x + d, y); } g.closePath(); g.fill(); g.globalAlpha = 1; };
    g.fillStyle = H.fond; g.fillRect(0, 0, L, h); for (let k = 0; k < 420; k++) tache(R(0, L), R(0, h), R(20, 150), H.taches[k % 3], 0.24);
    const axe = P.p.slice(0, P.N), ruban = (l, ferme, o = 0) => { g.beginPath(); l.forEach((p, i) => { const x = X(p.x - p.tz * o), y = Y(p.z + p.tx * o); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (ferme) g.closePath(); }; g.lineJoin = 'round';
    /* les trous : lacs et bords à pic */
    const trous = plus => { for (const [x, z, rx, rz] of P.lacs) { g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283, d = 1 + Math.sin(a * 3 + x) * 0.07 + Math.sin(a * 5 + z) * 0.05; g.lineTo(X(x + Math.cos(a) * (rx * d + plus)), Y(z + Math.sin(a) * (rz * d + plus))); } g.fill(); }
      for (const s of [1, -1]) { let l = []; const pose = () => { if (l.length > 2) { g.lineWidth = (6.5 + plus * 2) * PX; g.lineCap = 'round'; ruban(l, false, s * (P.def.demi + EPAULE + 2.6)); g.stroke(); } l = []; }; for (const p of axe) (s > 0 ? p.vd : p.vg) ? l.push(p) : pose(); pose(); } };
    if (H.liquide) { g.fillStyle = g.strokeStyle = H.bord; trous(0.9); g.fillStyle = g.strokeStyle = H.trait; trous(0.35); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; trous(0); g.globalCompositeOperation = 'source-over'; }
    /* la piste */
    const tout = f => { for (const b of P.branches) f(b, false, b[0].demi); f(axe, true, P.def.demi); }; g.lineCap = 'round';
    tout((l, f, d) => { ruban(l, f); g.strokeStyle = H.trait; g.lineWidth = (d + EPAULE + 0.18) * 2 * PX; g.stroke(); }); tout((l, f, d) => { ruban(l, f); g.strokeStyle = H.bord; g.lineWidth = (d + EPAULE) * 2 * PX; g.stroke(); });
    tout((l, f, d) => { ruban(l, f); g.strokeStyle = 'rgba(42,23,16,.28)'; g.lineWidth = (d + 0.12) * 2 * PX; g.stroke(); }); tout((l, f, d) => { ruban(l, f); g.strokeStyle = H.piste; g.lineWidth = d * 2 * PX; g.stroke(); });
    g.save(); g.beginPath(); /* grain de la piste, usure au milieu, empreintes */
    for (let k = 0; k < 900; k++) { const p = P.p[R(0, P.p.length) | 0], o = R(-1, 1) * (p.demi - 0.7); tache(X(p.x - p.tz * o), Y(p.z + p.tx * o), R(6, 34), H.grain[k % 2], 0.3); }
    for (const o of [-1.7, 1.5]) { ruban(axe, true, o); g.strokeStyle = H.grain[0]; g.globalAlpha = 0.45; g.lineWidth = 0.9 * PX; g.stroke(); g.globalAlpha = 1; }
    for (let k = 0; k < 150; k++) { const p = axe[R(0, P.N) | 0], o = R(-1, 1) * (p.demi - 1); g.save(); g.translate(X(p.x - p.tz * o), Y(p.z + p.tx * o)); g.rotate(Math.atan2(p.tz, p.tx) + R(-0.3, 0.3)); g.fillStyle = H.bord; g.globalAlpha = 0.45; for (const a of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(Math.cos(a) * 11, Math.sin(a) * 13, 9, 3.4, a, 0, 7); g.fill(); } g.restore(); } g.restore();
    /* boue du raccourci et flaques, glace */
    for (const b of P.branches) { const l = b.filter(p => p.boue); if (l.length) { for (const [e, col] of [[0.5, '#5f3b20'], [0, '#8a5a34']]) { ruban(l, false); g.strokeStyle = col; g.lineWidth = (l[0].demi - 0.5 + e) * 2 * PX; g.stroke(); } for (let k = 0; k < 40; k++) { const p = l[R(0, l.length) | 0], o = R(-1, 1) * (p.demi - 1); tache(X(p.x - p.tz * o), Y(p.z + p.tx * o), R(10, 30), k % 2 ? '#a5703f' : '#6e4526', 0.6); } } }
    for (const z of P.zones) { g.save(); g.beginPath(); for (const p of [0]) void p; const dans = () => { g.beginPath(); for (let k = 0; k <= 36; k++) { const a = k / 36 * 6.283, d = z.r * (0.95 + Math.sin(a * 4 + z.x) * 0.05); g.lineTo(X(z.x + Math.cos(a) * d), Y(z.z + Math.sin(a) * d)); } g.closePath(); }; const m = document.createElement('canvas'); void m; dans();
      if (z.type === 'boue') { g.fillStyle = '#8a5a34'; g.fill(); g.strokeStyle = '#5f3b20'; g.lineWidth = 9; g.stroke(); g.clip(); for (let k = 0; k < 14; k++) tache(X(z.x + R(-1, 1) * z.r), Y(z.z + R(-1, 1) * z.r), R(10, 34), k % 2 ? '#a5703f' : '#6e4526', 0.6); }
      else { g.fillStyle = '#a9dcf2'; g.globalAlpha = 0.92; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.stroke(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 9; k++) { const x = X(z.x + R(-1, 1) * z.r), y = Y(z.z + R(-1, 1) * z.r); g.lineWidth = R(3, 9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(30, 90), y - R(30, 70)); g.stroke(); } } g.restore(); }
    /* bords dangereux : pointillé rouge */
    for (const s of [1, -1]) for (let i = 0; i < P.N; i += 1) { const p = axe[i]; if (!(s > 0 ? p.vd : p.vg) || p.trou || (i >> 2) % 2) continue; const q = axe[(i + 1) % P.N], o = s * (p.demi + 0.55); g.strokeStyle = '#e2401f'; g.lineCap = 'butt'; g.lineWidth = 0.42 * PX; g.beginPath(); g.moveTo(X(p.x - p.tz * o), Y(p.z + p.tx * o)); g.lineTo(X(q.x - q.tz * o), Y(q.z + q.tx * o)); g.stroke(); }
    /* le trou du saut et son tremplin */
    for (const q of P.sauts) { const l = axe.filter(p => p.trou && Math.abs(P.tour(p.s - q.s)) < q.l + 2); for (const [op, col, e] of [['source-over', H.trait, 0.5], ['destination-out', '#000', 0]]) { g.globalCompositeOperation = op; g.strokeStyle = col; g.lineCap = 'butt'; ruban(l, false); g.lineWidth = (P.def.demi + EPAULE + 1 + e) * 2 * PX; if (e) { g.save(); const a = l[0], b = l[l.length - 1]; g.beginPath(); g.moveTo(X(a.x - a.tx * e), Y(a.z - a.tz * e)); g.lineTo(X(b.x + b.tx * e), Y(b.z + b.tz * e)); g.stroke(); g.restore(); } else g.stroke(); } g.globalCompositeOperation = 'source-over'; }
    /* flèches d'élan */
    for (const e of P.fleches) { g.save(); g.translate(X(e.x), Y(e.z)); g.rotate(Math.PI / 2 - e.a); g.fillStyle = '#c4552b'; g.beginPath(); g.roundRect(-1.9 * PX, -1.45 * PX, 3.8 * PX, 2.9 * PX, 14); g.fill(); for (let k = 0; k < 3; k++) { g.strokeStyle = '#ffc93c'; g.lineWidth = 0.36 * PX; g.lineCap = 'round'; g.beginPath(); const x = (-1.2 + k * 1.05) * PX; g.moveTo(x, -0.95 * PX); g.lineTo(x + 0.7 * PX, 0); g.lineTo(x, 0.95 * PX); g.stroke(); } g.restore(); }
    /* départ : damier d'os et d'encre, places marquées */
    const d = P.pos(0); g.save(); g.translate(X(d.x), Y(d.z)); g.rotate(Math.PI / 2 - d.a); const q = P.def.demi * 2 * PX / 12; for (let a = 0; a < 2; a++) for (let b = 0; b < 12; b++) { g.fillStyle = (a + b) % 2 ? '#2a1710' : '#fff3d6'; g.fillRect((a - 1) * q, (b - 6) * q, q + 1, q + 1); } g.restore();
    for (let i = 0; i < 8; i++) { const s = P.pos(-(3.4 + i * 1.9), [-2.7, 0.9, -0.9, 2.7][i % 4]); g.save(); g.translate(X(s.x), Y(s.z)); g.rotate(Math.PI / 2 - s.a); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0.4 * PX, -0.8 * PX); g.lineTo(1.5 * PX, -0.8 * PX); g.lineTo(1.5 * PX, 0.8 * PX); g.lineTo(0.4 * PX, 0.8 * PX); g.stroke(); g.restore(); }
    return c;
  }
  const liquide = ([a, b, c]) => new T.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, c: { value: new T.Color(c) } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float t;uniform vec3 a,b,c;vec2 h(vec2 q){q=vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3)));return fract(sin(q)*43758.5453);}
    float v(vec2 q){vec2 i=floor(q),f=fract(q);float m=8.,n=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=h(i+g);o=.5+.4*sin(t*.7+6.28*o);float d=length(g+o-f);if(d<m){n=m;m=d;}else if(d<n)n=d;}return n-m;}
    void main(){float e=v(p*.42+vec2(t*.05,0.));float k=smoothstep(.0,.55,e);vec3 q=mix(a,b,k);q=mix(c,q,smoothstep(.02,.13,e));gl_FragColor=vec4(q,1.);
    #include <colorspace_fragment>
    }` });

  /* ---------- Chargement d'un circuit ---------- */
  function vider() { for (const m of coureurs.values()) Modeles.jette(m); coureurs.clear(); if (decor) { decor.traverse(o => { o.geometry?.dispose(); if (o.material?.map && o.userData.sol) { o.material.map.dispose(); o.material.dispose(); } }); w.scene.remove(decor); } decor = null; if (objets) { for (const l of [objets.tirs, objets.pieges, objets.meteores, objets.betes]) for (const m of l) w.scene.remove(m); objets = null; } fx?.vide(); }
  /* Vu de derrière, on voit l'horizon : une plaine et des montagnes au loin */
  function lointain(P, H) {
    const plaine = new T.Mesh(new T.CircleGeometry(230, 40), new T.MeshLambertMaterial({ color: H.fond })); plaine.rotation.x = -Math.PI / 2; plaine.position.y = -1.6; decor.add(plaine);
    const l = []; for (let k = 0; k < 34; k++) { const a = k / 34 * 6.283 + alea(k) * 0.12, d = 1 + alea(k * 7) * 0.35, h = 7 + alea(k * 3) * 13; l.push(K.M(K.cone(9 + alea(k * 5) * 11, h, 7), H.mur[k % 3][k % 2], [Math.cos(a) * 105 * d, h / 2 - 2, Math.sin(a) * 82 * d], [0, k, 0])); } decor.add(K.pose(l));
  }
  function charger(P) {
    if (!actif || (piste === P && decor)) return; if (decor) vider(); piste = P; decor = new T.Group(); w.scene.add(decor); const H = THEMES[P.theme]; w.ambiance(poursuite ? { ...H.amb, fond: CIELS[P.theme], brume: [CIELS[P.theme], 55, 190] } : H.amb); if (poursuite) lointain(P, H); reg.neuf = true;
    const tex = new T.CanvasTexture(peindre(P)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const sol = new T.Mesh(new T.PlaneGeometry(TERRAIN.x * 2, TERRAIN.z * 2), K.matiere({ map: tex, alphaTest: 0.5 }, 7)); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sol.userData.sol = true; decor.add(sol);
    eau = null; if (H.liquide) { eau = liquide(H.liquide); const m = new T.Mesh(new T.PlaneGeometry(TERRAIN.x * 2 - 1, TERRAIN.z * 2 - 1), eau); m.rotation.x = -Math.PI / 2; m.position.y = -1.1; decor.add(m); }
    /* la muraille au bord de la piste */
    const formes = H.mur.map((c, k) => K.lisse(K.M(K.dalle(1.75, 1.15, 1.25, k * 7 + 3, 0.72, 0.2), c))), places = [[], [], []]; let n = 0, der = {};
    const borde = (l, demi) => { for (const s of [1, -1]) { let av = null; for (const p of l) { if ((s > 0 ? p.vd : p.vg) || p.trou) { av = null; continue; } const o = s * (demi + EPAULE + 0.75), x = p.x - p.tz * o, z = p.z + p.tx * o; if (av && Math.hypot(x - av.x, z - av.z) < 1.62) continue; if (P.sol(x, z).hors < 0.45) continue; av = { x, z }; n++; places[n % 3].push([x, z, Math.atan2(p.tx, p.tz) + Math.PI / 2 + (alea(n) - 0.5) * 0.5, 0.8 + alea(n * 3) * 0.5]); } } }; void der;
    borde(P.p.slice(0, P.N), P.def.demi); for (const b of P.branches) borde(b, b[0].demi); places.forEach((l, k) => { if (!l.length) return; const g = K.instances(formes[k], l.length); l.forEach(([x, z, a, e], i) => g.place(i, x, 0, z, a, [1, e, 1])); g.maj(); decor.add(g); });
    /* décor semé hors de la piste */
    const petit = document.createElement('canvas'); petit.width = TERRAIN.x * 4; petit.height = TERRAIN.z * 4; const pg = petit.getContext('2d', { willReadFrequently: true }); pg.drawImage(tex.image, 0, 0, petit.width, petit.height); const px = pg.getImageData(0, 0, petit.width, petit.height).data;
    const dansLac = (x, z, m) => { for (let a = -m; a <= m + 0.01; a += 0.5) for (let b = -m; b <= m + 0.01; b += 0.5) { const i = Math.round((x + a + TERRAIN.x) * 2), k = Math.round((z + b + TERRAIN.z) * 2); if (i < 0 || k < 0 || i >= petit.width || k >= petit.height) continue; if (px[(k * petit.width + i) * 4 + 3] < 250) return true; } return false; };
    const libres = []; for (let k = 1; k < 900 && libres.length < 74; k++) { const x = (alea(k * 3) - 0.5) * 108, z = (alea(k * 3 + 1) - 0.5) * 61, S = P.sol(x, z); if (S.hors < 2.5 || dansLac(x, z, 1.5) || libres.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4)) continue; libres.push([x, z, S.hors, k]); }
    const cuits = Modeles.DECOR[P.theme].map(f => K.cuit(K.avecFinesse(poursuite ? 0.25 : 0.35, f))), par = cuits.map(() => []); libres.forEach(q => { let k = q[3] % cuits.length; par[k].push(q); }); par.forEach((l, k) => { if (!l.length) return; const g = K.instances(cuits[k], l.length, { trait: K.TRAIT }); l.forEach(([x, z, d, r], i) => g.place(i, x, 0, z, r, Math.min(1.25, 0.62 + d * 0.1) * (0.85 + alea(r) * 0.3))); g.maj(); decor.add(g); });
    for (const o of P.obstacles) { const g = Modeles.OBSTACLES[o.type](o.r); g.position.set(o.x, 0, o.z); decor.add(g); }
    /* tremplins : rondins et planches */
    for (const q of P.sauts) { const p = P.pos(q.s - 1.1), l = []; for (let k = 0; k < 9; k++) l.push(K.M(K.boite(0.98, 0.16, 2.6), k % 2 ? '#a5622f' : '#c98a4a', [(k - 4) * 1.06, 0.42, 0], [-0.3, 0, 0])); l.push(K.M(K.tube(0.3, 0.3, 9.8, 9), '#7c4522', [0, 0.32, 0.95], [0, 0, Math.PI / 2])); const g = K.pose(l); g.position.set(p.x, 0, p.z); g.rotation.y = p.a; decor.add(g); }
    /* le public, au bord du départ */
    const pub = [], d0 = P.pos(0); for (let k = 0; k < 46; k++) { const s = (k % 23 - 11) * 1.35, c = k < 23 ? 1 : -1, p = P.pos(s, c * (P.def.demi + EPAULE + 2.5 + alea(k) * 1.1)); if (P.sol(p.x, p.z).hors < 2 || dansLac(p.x, p.z, 1) || Math.abs(p.z) > 29) continue; pub.push([p.x, p.z, p.a + (c > 0 ? 1 : -1) * Math.PI / 2 + Math.PI + (c > 0 ? 0 : 0), k]); } void d0;
    decor.userData.public = [2, 9, 12].map((tete, m) => { const p = K.bonhomme(tete, { finesse: 0.35 }), f = [0.02, 0.19].map(q => { p.joue('repos', 0); p.joue('fete', q); return K.cuit(p.racine); }); p.jette(); const l = pub.filter(q => q[3] % 3 === m), g = f.map(q => { const i = K.instances(q, Math.max(1, l.length), { ombre: false }); l.forEach(([x, z, a], j) => i.place(j, x, 0, z, a, 0.8)); i.combien(l.length); i.maj(); decor.add(i); return i; }); return g; });
    /* les œufs surprise */
    const go = K.cuit(Modeles.objet('oeuf')), io = K.instances(go, P.oeufs.length); decor.add(io); decor.userData.oeufs = io; cam = { x: 0, z: 0, h: HMAX }; objets = { tirs: [], pieges: [], meteores: [], betes: [] };
  }
  /* ---------- Les coureurs ---------- */
  function coureur(j, f, c) {
    const cle = `${j.no}`; let m = coureurs.get(cle); if (m) return m; m = Modeles.monture(j.D.id, f.look, c, f.signe ?? f.no, poursuite ? 0.42 : 0.55); w.scene.add(m); coureurs.set(cle, m);
    m.anneau = K.anneau(c, 1.95); m.anneau.position.y = 0.05; w.scene.add(m.anneau); const a0 = m.removeFromParent.bind(m), reste = [m.anneau]; void a0;
    m.bulle = new T.Mesh(new T.SphereGeometry(2.3, 18, 12), K.lueur('#4fd8c8', 0.38)); m.bulle.position.y = 1.4; m.bulle.visible = false; m.add(m.bulle);
    m.corde = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1, 6), new T.MeshBasicMaterial({ color: '#b8692a' })); m.corde.visible = false; w.scene.add(m.corde); reste.push(m.corde);
    m.ptero = null; m.abeilles = [0, 1, 2, 3, 4].map(k => { const a = K.objet('abeille'); a.scale.setScalar(2.2); a.visible = false; m.add(a); return a; }); m.pas = 0; m.ec = 1; m.inc = 0; m.reste = reste; m.addEventListener('removed', () => { for (const r of reste) w.scene.remove(r); if (m.ptero) w.scene.remove(m.ptero); }); return m;
  }
  const garnir = (liste, n, fab) => { while (liste.length < n) { const m = fab(liste.length); w.scene.add(m); liste.push(m); } liste.forEach((m, i) => m.visible = i < n); };
  function animer(C, partie, dt, etat) {
    for (const j of C.js) {
      const f = partie.fiche(j.no), m = coureur(j, f, partie.couleur(j)), v = Math.hypot(j.vx, j.vz), G = j.geant > 0 ? Math.min(1.55, 1 + (5.5 - j.geant) * 3, 1 + j.geant * 1.2) : 1;
      m.position.set(j.x, j.h, j.z); m.rotation.y = j.a; const cible = j.derape ? Math.max(-0.45, Math.min(0.45, (j.virage || 0) * 0.13)) : (j.virage || 0) * 0.05; m.inc += (cible - m.inc) * Math.min(1, dt * 9);
      m.corps.rotation.set(0, j.derape ? m.inc * 1.1 : 0, -m.inc * 0.7); const e = j.ecrase > 0 ? 0.22 : 1; m.ec += (e - m.ec) * Math.min(1, dt * 14); m.scale.set(G * (1 + (1 - m.ec) * 0.5), G * m.ec, G * (1 + (1 - m.ec) * 0.5)); if (j.coupA > 0) m.corps.rotation.z += Math.sin(j.coupDir || 0) * 0.5 * -1; if (j.chute > 0) m.scale.multiplyScalar(Math.max(0.15, j.chute / 0.6));
      m.bete.anime(dt, { v: j.sonne > 0 || j.porte > 0 ? 0.4 : Math.min(2.1, v / 9.5), gueule: j.boost > 0 ? 1 : 0, attaque: 0 });
      const p = m.perso; if (etat === 'pose') p.joue('fete', dt); else if (j.fini) p.joue('fete', dt); else if (j.sonne > 0 || j.abeilles > 0) p.joue('crie', dt); else if (j.gesteT > C.t) p.joue('lance', dt, { q: 1 - (j.gesteT - C.t) / 0.35 }); else if (j.porte > 0) p.joue('transporte', dt); else if (j.h > 0.5) p.joue('crie', dt); else { p.joue('assis', dt); if (j.boost > 0) { p.corps.rotation.x = 0.55; } p.corps.position.y = Math.abs(Math.sin(C.t * 11 + j.no)) * 0.1 * Math.min(1, v / 8); }
      m.visible = !(j.inv > 0 && j.sonne <= 0 && j.ecrase <= 0 && !j.fini && Math.sin(C.t * 34) > 0.55); m.anneau.visible = j.chute <= 0; m.anneau.position.set(j.x, 0.05, j.z); m.anneau.scale.setScalar(j.r / 1.4 * (j.geant > 0 ? 0.95 : 1));
      m.bulle.visible = j.bouclier > 0 && (j.bouclier > 1.5 || Math.sin(C.t * 20) > 0); m.abeilles.forEach((a, k) => { a.visible = j.abeilles > 0; if (a.visible) { const q = C.t * 6 + k * 1.256; a.position.set(Math.cos(q) * 1.7, 2 + Math.sin(q * 1.7 + k) * 0.6, Math.sin(q) * 1.7); a.rotation.y = -q; } });
      const l = j.corde && !j.corde.traine ? j.corde.cible : null; m.corde.visible = !!l; if (l) { const dx = l.x - j.x, dz = l.z - j.z, d = Math.hypot(dx, dz); m.corde.position.set((l.x + j.x) / 2, 2.2, (l.z + j.z) / 2); m.corde.scale.set(1, d, 1); m.corde.rotation.set(Math.PI / 2, 0, -Math.atan2(dx, dz), 'YXZ'); m.corde.rotation.set(Math.PI / 2, Math.atan2(dx, dz), 0, 'YXZ'); }
      /* le ptérodactyle qui ramène ceux qui sont tombés */
      if (j.porte > 0) { if (!m.ptero) { m.ptero = K.bete('ptero', { finesse: 0.6 }); m.ptero.scale.setScalar(1.15); w.scene.add(m.ptero); } m.ptero.visible = true; m.ptero.position.set(j.x, j.h + m.haut + 0.4, j.z); m.ptero.rotation.y = j.a; m.ptero.anime(dt, { v: 2.4 }); } else if (m.ptero && m.ptero.visible) { m.ptero.position.y += dt * 14; m.ptero.position.z -= dt * 10; m.ptero.anime(dt, { v: 2.4 }); if (m.ptero.position.y > 30) m.ptero.visible = false; }
      /* poussière, traces de dérapage, flammes d'élan */
      if (dt > 0 && j.chute <= 0 && j.porte <= 0 && j.h < 0.1) { m.pas += dt * (v > 6 ? 1 : 0); const ax = j.x - Math.sin(j.a) * j.r, az = j.z - Math.cos(j.a) * j.r; if (j.boost > 0 && m.pas > 0.045) { m.pas = 0; fx.eclate(ax, 0.5, az, ['#ffc93c', '#ff7a1c', '#fff3c4'], 3, 2.6, 0.26, 0.4, 0.5); } else if (j.derape && m.pas > 0.05) { m.pas = 0; fx.eclate(ax, 0.2, az, j.charge > 1.6 ? ['#a05aff', '#ff3fa8'] : j.charge > 0.75 ? ['#ffc93c', '#ff8a1f'] : ['#f3d9a8', '#e6c48c'], 3, 2.6, 0.2, 0.45, 0.4); } else if (m.pas > 0.16) { m.pas = 0; j.surBoue ? fx.eclate(ax, 0.2, az, ['#6e4526', '#8a5a34'], 4, 2.6, 0.2, 0.4) : j.surGlace ? fx.eclate(ax, 0.1, az, ['#ffffff', '#cdf1ff'], 2, 1.6, 0.14, 0.4, 0.4) : fx.poussiere(ax, az, 2); } }
    }
    /* objets lancés, pièges, météorites, bêtes qui traversent */
    const O = objets, ti = C.tirs; garnir(O.tirs, ti.length, () => { const g = new T.Group(); g.a = Modeles.objet('caillou'); g.a.scale.setScalar(1.05); g.b = Modeles.objet('ruche'); g.b.scale.setScalar(0.9); g.add(g.a, g.b); return g; }); ti.forEach((q, i) => { const m = O.tirs[i]; m.a.visible = !q.ruche; m.b.visible = !!q.ruche; m.position.set(q.x, q.ruche ? 1 + (q.h || 0) : 0.55, q.z); m.rotation.set(q.ruche ? 0 : C.t * 14, C.t * (q.ruche ? 9 : 3), 0); });
    garnir(O.pieges, C.pieges.length, () => Modeles.objet('bouse')); C.pieges.forEach((q, i) => { const m = O.pieges[i]; m.position.set(q.x, 0, q.z); m.scale.setScalar(1.25 * Math.min(1, q.t * 2, (30.2 - q.t) * 5) * (1 + Math.sin(C.t * 5 + i) * 0.05)); });
    garnir(O.meteores, C.meteores.length, () => { const g = new T.Group(); g.m = Modeles.objet('meteore'); g.o = new T.Mesh(new T.CircleGeometry(1, 30), new T.MeshBasicMaterial({ color: '#e2401f', transparent: true, opacity: 0.4, depthWrite: false })); g.o.rotation.x = -Math.PI / 2; g.c = new T.Mesh(new T.RingGeometry(0.88, 1, 36), new T.MeshBasicMaterial({ color: '#e2401f', transparent: true, opacity: 0.95, depthWrite: false })); g.c.rotation.x = -Math.PI / 2; g.o.position.y = 0.08; g.c.position.y = 0.09; g.add(g.m, g.o, g.c); return g; });
    C.meteores.forEach((q, i) => { const m = O.meteores[i]; m.position.set(q.x, 0, q.z); m.o.scale.setScalar(Math.max(0.05, q.r * (1 - Math.min(1, q.t / 1.9)))); m.c.scale.setScalar(q.r * (1 + 0.05 * Math.sin(C.t * 18))); const h = q.t * 26; m.m.position.set(-h * 0.25, h, -h * 0.35); m.m.scale.setScalar(q.lave ? 1.5 : 2.1); m.m.rotation.set(0, C.t * 5, 0); if (dt > 0 && q.t < 1) fx.eclate(q.x - h * 0.25, h, q.z - h * 0.35, ['#ffc93c', '#ff7a1c'], 2, 2, 0.35, 0.4); });
    garnir(O.betes, C.betes.length, () => { const g = new T.Group(); const ty = piste.def.troupeau.bete, b = ty === 'mammouth' ? K.bete('mammouth', { finesse: 0.6 }) : Dinos3D.bete('compso', { finesse: 0.45, couleurs: ['#5fb0d8', '#2f6f9c', '#e8f4d8', '#ffc91f'] }); if (ty === 'mammouth') b.scale.setScalar(1.15); else b.scale.multiplyScalar(0.95); g.b = b; g.add(b); return g; }); C.betes.forEach((q, i) => { const m = O.betes[i]; m.position.set(q.x, 0, q.z); m.rotation.y = q.a + (q.sens < 0 ? Math.PI : 0); m.b.anime(dt, { v: q.pause > 0 ? 0 : q.v / 7 }); });
    const io = decor.userData.oeufs; C.oeufs.forEach((e, i) => { const k = !C.objets || e.t > 0.3 ? 0 : e.t > 0 ? 1 - e.t / 0.3 : 1; io.place(i, e.x, 0.12 + Math.abs(Math.sin(t * 3 + i)) * 0.3, e.z, t * 1.6 + i, k * 1.05 + 0.0001); }); io.maj();
  }
  /* ---------- La caméra : tout le monde reste à l'écran. Elle s'approche quand la course est serrée. ---------- */
  function cadrer(pts, dt, serre) {
    let H = HMAX, x = 0, z = 0; if (pts.length) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.z); d = Math.max(d, p.z); } x = (a + b) / 2; z = (c + d) / 2; H = Math.max(serre, ((b - a) / 2 + 13) / (16 / 9), (d - c) / 2 * COS + 11); H = Math.min(HMAX, H); }
    const k = dt <= 0 ? 1 : 1 - Math.exp(-dt * 2.6); cam.h += (H - cam.h) * k * 0.7; cam.x += (x - cam.x) * k; cam.z += (z - cam.z) * k; const h = cam.h, lx = Math.max(0, 50.5 - h * 16 / 9), lz = Math.max(0, 28 - h * 0.93); cam.vx = Math.max(-lx, Math.min(lx, cam.x)); cam.vz = Math.max(-lz, Math.min(lz, cam.z)) - h * 0.055;
  }
  function placer() { const d = cam.h / Math.tan(FOV / 2 * Math.PI / 180), s = calme ? 0 : fx.secousse, a = Math.sin(t * 71) * s * 0.7, b = Math.cos(t * 63) * s * 0.7; w.cam.position.set(cam.vx + a, d * COS, cam.vz + d * SIN + b); w.cam.lookAt(cam.vx + a, 0, cam.vz + b); }
  /* La caméra du téléphone : derrière le dino, un peu au-dessus du cavalier. penche : le pouce, pour répondre tout de suite */
  function derriere(j, dt, penche) {
    const k = reg.neuf ? 1 : 1 - Math.exp(-dt * 9), tombe = j.chute > 0, da = ecart(j.a, reg.a); if (reg.neuf) { reg.a = j.a; reg.x = j.x; reg.z = j.z; reg.h = j.h; reg.neuf = false; }
    if (!(j.sonne > 0 && j.tourne)) reg.a += da * (1 - Math.exp(-dt * 6.5)); reg.x += (j.x - reg.x) * (1 - Math.exp(-dt * 22)); reg.z += (j.z - reg.z) * (1 - Math.exp(-dt * 22)); if (!tombe) reg.h += (j.h - reg.h) * k;
    const G = j.geant > 0 ? 1.35 : 1, a = reg.a - penche * 0.05, s = Math.sin(a), c = Math.cos(a), d = 8.8 * G, y = 5.9 * G + Math.max(0, reg.h) * 0.8, q = calme ? 0 : fx.secousse, ex = Math.sin(t * 71) * q * 0.5, ey = Math.cos(t * 63) * q * 0.5;
    large += ((j.boost > 0 ? 72 : 62) - large) * Math.min(1, dt * 5); if (Math.abs(w.cam.fov - large) > 0.05) { w.cam.fov = large; w.cam.updateProjectionMatrix(); }
    w.cam.position.set(reg.x - s * d + ex, y + ey, reg.z - c * d); w.cam.up.set(calme ? 0 : -c * penche * 0.03, 1, calme ? 0 : s * penche * 0.03); w.cam.lookAt(reg.x + s * 7 + ex, 1.7 + Math.max(0, reg.h) * 0.7, reg.z + c * 7); w.suit(reg.x + s * 9, 0, reg.z + c * 9);
  }
  function dessine({ dt = 0, course, partie, etat, suivis = [], serre = 17, moi, penche = 0 }) {
    if (!actif || !decor) return; t += dt; if (eau) eau.uniforms.t.value = t; if (course) animer(course, partie, dt, etat); const pas = Math.floor(t * 4.4) % 2; for (const g of decor.userData.public) { g[0].visible = !pas; g[1].visible = !!pas; }
    if (poursuite && moi) { derriere(moi, dt, penche); const m = coureurs.get(`${moi.no}`); if (m) m.anneau.visible = false; } else { cadrer(suivis, dt, serre); placer(); } fx.vit(dt); w.avance(dt); w.dessine();
  }

  /* ---------- Portraits : montures, têtes et objets pour les menus ---------- */
  const images = new Map(); let studio;
  function photo(cle, L, H, fab, cadre) {
    if (!actif) return null; let c = images.get(cle); if (c) return c;
    if (!studio) { const e = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: e, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = T.ACESFilmicToneMapping; const s = new T.Scene(), cm = new T.PerspectiveCamera(22, 1, 0.1, 90), d = new T.DirectionalLight('#fff4e0', 2.9); d.position.set(-3, 5, 5); s.add(new T.HemisphereLight('#ffffff', '#d9a878', 1.9), d); studio = { e, r, s, cm }; }
    const { e, r, s, cm } = studio; r.setSize(L, H, false); cm.aspect = L / H; cm.position.set(...cadre[0]); cm.lookAt(...cadre[1]); cm.updateProjectionMatrix(); const o = fab(); s.add(o.objet || o); r.render(s, cm); c = document.createElement('canvas'); c.width = L; c.height = H; c.getContext('2d').drawImage(e, 0, 0); s.remove(o.objet || o); if (o.fin) o.fin(); images.set(cle, c); return c;
  }
  const portraitMonture = (dino, look, c, signe) => photo(`m${dino}|${look}|${c}|${signe}`, 440, 380, () => { const m = Modeles.monture(DINOS[dino].id, look, c, signe, 0.7); m.rotation.y = 0.75; m.bete.anime(0.06, { v: 1 }); m.perso.joue('assis', 0.05); return { objet: m, fin: () => Modeles.jette(m) }; }, [[0, 5.2, 14.2], [0, 1.95, 0]]);
  const portrait = (look, c, signe) => photo(`p${look}|${c}|${signe}`, 128, 128, () => { const p = K.bonhomme(look, { couleur: c, symbole: signe, finesse: 0.6 }); p.joue('repos', 0); p.tete.rotation.y = -0.25; return { objet: p.racine, fin: () => p.jette() }; }, [[0, 2.75, 6.1], [0, 2.22, 0]]);
  const image = n => photo('o' + n, 128, 128, () => { const m = Modeles.objet(n); m.rotation.y = 0.6; return m; }, [[0, 3.6, 7.2], [0, n === 'meteore' ? 1.05 : n === 'gigot' || n === 'lasso' ? 0.3 : 0.75, 0]]);

  return {
    ouvrir(canvas, immobile, tel = false) { calme = immobile; poursuite = tel; if (tel) PX = 26; try { w = K.monde({ canvas, fov: tel ? 62 : FOV, ombres: tel ? 24 : 58 }); w.cam.near = tel ? 0.4 : 20; w.cam.far = 320; fx = K.effets(w.scene); actif = true; } catch (e) { console.warn('3D indisponible', e); actif = false; } return actif; },
    get actif() { return actif; }, get monde() { return w; }, get fx() { return fx; }, regle(q) { if (w) w.regle(q); }, taille(l, h) { if (actif) w.taille(l, h); }, mesure(ms) { if (actif) w.mesure(ms); },
    charger, dessine, sansCoureurs() { for (const m of coureurs.values()) Modeles.jette(m); coureurs.clear(); fx?.vide(); reg.neuf = true; }, vider() { if (actif) { vider(); piste = null; } }, portraitMonture, portrait, image, recadrer(x = 0, z = 0, h = HMAX) { cam.x = x; cam.z = z; cam.h = h; },
    devant: (x, z) => (x - w.cam.position.x) * Math.sin(reg.a) + (z - w.cam.position.z) * Math.cos(reg.a), ecran: (x, y, z) => { if (!actif) return [0, 0]; const [a, b] = w.ecran(x, y, z); return [a / w.L * 1600, b / w.H * 900]; }, get zoom() { return HMAX / cam.h; },
  };
})();
