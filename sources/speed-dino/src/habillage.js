/* L'habillage des circuits : matière du sol et de la piste, rives et écume, fanions, totems et tribunes.
   Purement visuel : tout ce qui est posé reste hors de la piste et de ses accotements. */
const Habillage = (() => {
  const K = Kayou3D, { T, M } = K, PI2 = Math.PI * 2, al = K.bruitR;

  /* ---------- Hors piste : chaque thème a son motif ---------- */
  const SOLS = {
    canyon(g, R, L, h) { g.lineCap = 'round'; for (let k = 0; k < 150; k++) { const x = R(0, L), y = R(0, h), l = R(90, 420), f = R(0, 6); for (const [d, c, a] of [[0, '#b97e44', 0.22], [5, '#fbe3b4', 0.26]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = R(4, 9); g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(x + l * i / 8, y + d + Math.sin(i * 0.9 + f) * 11); g.stroke(); } } fissures(g, R, L, h, 46, '#7c4a26', '#ffe6b8'); },
    marais(g, R, L, h) { for (let k = 0; k < 1500; k++) { const x = R(0, L), y = R(0, h), s = R(9, 22); g.globalAlpha = R(0.25, 0.6); g.strokeStyle = ['#567a26', '#a9cc5e', '#456a22'][k % 3]; g.lineWidth = R(2, 4); g.beginPath(); for (const a of [-0.5, 0, 0.5]) { g.moveTo(x, y); g.lineTo(x + a * s, y - s); } g.stroke(); } for (let k = 0; k < 220; k++) { const x = R(0, L), y = R(0, h); g.globalAlpha = 0.9; g.fillStyle = ['#fff3d6', '#ffc93c', '#ff8ac0'][k % 3]; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.257) * 5, y + Math.sin(i * 1.257) * 5, 3.6, 0, 7); g.fill(); } } },
    volcan(g, R, L, h) { fissures(g, R, L, h, 70, '#2c1712', '#9a6a58'); for (let k = 0; k < 34; k++) { let x = R(0, L), y = R(0, h), a = R(0, 6); for (let i = 0; i < 6; i++) { const nx = x + Math.cos(a) * R(16, 42), ny = y + Math.sin(a) * R(16, 42); for (const [w, c, q] of [[17, '#ff5a14', 0.16], [6, '#ff7a1c', 0.8], [2, '#ffe07a', 0.9]]) { g.globalAlpha = q; g.strokeStyle = c; g.lineWidth = w * (1 - i / 8); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); } x = nx; y = ny; a += R(-0.8, 0.8); } } },
    glacier(g, R, L, h) { for (let k = 0; k < 130; k++) { const x = R(0, L), y = R(0, h), s = R(40, 170); g.globalAlpha = 0.24; g.fillStyle = '#8fb4d0'; g.beginPath(); g.ellipse(x + 5, y + s * 0.16, s, s * 0.34, 0.2, 0, 7); g.fill(); g.globalAlpha = 0.85; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, s, s * 0.3, 0.2, 0, 7); g.fill(); } fissures(g, R, L, h, 40, '#6a9cc4', '#ffffff'); }
  };
  function fissures(g, R, L, h, n, noir, clair) { g.lineCap = 'round'; for (let k = 0; k < n; k++) { let x = R(0, L), y = R(0, h), a = R(0, 6); for (let i = 0; i < 6; i++) { const nx = x + Math.cos(a) * R(14, 40), ny = y + Math.sin(a) * R(14, 40), w = R(3, 7) * (1 - i / 7); for (const [d, c, q] of [[3, clair, 0.45], [0, noir, 0.45]]) { g.globalAlpha = q; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y + d); g.lineTo(nx, ny + d); g.stroke(); } x = nx; y = ny; a += R(-0.7, 0.7); } } }
  const horsPiste = (g, theme, R, L, h) => { g.save(); SOLS[theme]?.(g, R, L, h); g.restore(); g.globalAlpha = 1; };

  /* ---------- La piste : bords creusés, ornières, gravillons, vibreurs dans les virages ---------- */
  function surPiste(g, P, H, X, Y, PX, R, ruban, axe) {
    g.save(); g.lineCap = 'butt';
    for (const s of [1, -1]) for (const [o, w, c, a] of [[P.def.demi - 0.35, 0.8, H.trait, 0.2], [P.def.demi - 0.9, 0.7, H.trait, 0.1], [P.def.demi + 1.16, 0.16, '#fff3d6', 0.4]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w * PX; ruban(axe, true, s * o); g.stroke(); }
    /* ornières : beaucoup de traits fins qui suivent la course, jamais d'un seul tenant */
    g.lineCap = 'round'; for (let k = 0; k < 260; k++) { const i0 = R(0, P.N) | 0, n = 8 + R(0, 26) | 0, o = R(-0.86, 0.86) * P.def.demi, l = []; for (let i = 0; i < n; i++) { const p = axe[(i0 + i) % P.N]; if (p.trou) break; l.push(p); } if (l.length < 4) continue; g.globalAlpha = R(0.12, 0.34); g.strokeStyle = k % 3 ? H.bord : '#fff6e0'; g.lineWidth = R(1.5, 5); ruban(l, false, o); g.stroke(); }
    for (let k = 0; k < 1500; k++) { const p = P.p[R(0, P.p.length) | 0], o = (k % 3 ? Math.sign(R(-1, 1)) * R(0.72, 1.1) : R(-1, 1)) * p.demi, x = X(p.x - p.tz * o), y = Y(p.z + p.tx * o), r = R(1.5, 4.5); g.globalAlpha = 0.5; g.fillStyle = H.trait; g.beginPath(); g.arc(x + 1.5, y + 2, r, 0, 7); g.fill(); g.globalAlpha = 0.9; g.fillStyle = H.grain[1]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    /* vibreurs rouges et os : seulement au bord intérieur des vrais virages */
    for (let i = 0; i < P.N; i += 2) { const p = axe[i], q = axe[(i + 2) % P.N], b = axe[(i + 10) % P.N], v = p.tx * b.tz - p.tz * b.tx; if (Math.abs(v) < 0.42 || p.trou || q.trou) continue; const s = Math.sign(v), o = s * (P.def.demi + 0.42); if (s > 0 ? p.vd : p.vg) continue; g.globalAlpha = 0.95; g.lineCap = 'butt'; g.strokeStyle = (i >> 1) % 2 ? '#d8432a' : '#fff3d6'; g.lineWidth = 0.62 * PX; g.beginPath(); g.moveTo(X(p.x - p.tz * o), Y(p.z + p.tx * o)); g.lineTo(X(q.x - q.tz * o), Y(q.z + q.tx * o)); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  }

  /* ---------- L'eau et la lave : profondeur, reflets et écume le long des rives ---------- */
  function rive(sol) { // la forme des trous, en tout petit et floutée : 1 loin du bord, 0 sous la terre
    const L = 342, h = 204, c = document.createElement('canvas'), d = document.createElement('canvas'); c.width = d.width = L; c.height = d.height = h; const g = c.getContext('2d'), q = d.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, L, h); g.globalCompositeOperation = 'destination-out'; g.drawImage(sol, 0, 0, L, h);
    q.fillStyle = '#000'; q.fillRect(0, 0, L, h); const n = 40; for (let k = 0; k < n; k++) { const a = k * 2.4, r = Math.sqrt(k / n) * 6.5; q.globalAlpha = 1 / (k + 1); q.fillStyle = '#000'; q.fillRect(0, 0, L, h); q.drawImage(c, Math.cos(a) * r, Math.sin(a) * r); }
    const t = new T.CanvasTexture(d); t.colorSpace = T.NoColorSpace; return t;
  }
  function liquide([a, b, c], sol, dim, lave) {
    return new T.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, c: { value: new T.Color(c) }, rive: { value: rive(sol) }, dim: { value: new T.Vector2(dim.x * 2, dim.z * 2) } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float t;uniform vec3 a,b,c;uniform sampler2D rive;uniform vec2 dim;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      float f2(vec2 q){return n(q)*.6+n(q*2.1+7.)*.3+n(q*4.3+3.)*.1;}
      void main(){vec2 o=vec2(f2(p*.22+t*.05),f2(p*.22-t*.04+9.));float r=texture2D(rive,p/dim+.5).r+(o.x-.5)*.12;
      vec3 q=mix(a,b,smoothstep(.35,.95,r));float v=f2(p*.5+o*2.6+vec2(t*.12,t*.05));q=mix(q,${lave ? 'c' : 'mix(a,c,.35)'},smoothstep(.5,.74,v)*${lave ? '.75' : '.38'});${lave ? 'q=mix(q,vec3(.16,.04,.03),smoothstep(.56,.68,f2(p*.32+o*3.-t*.03))*.72);' : ''}
      float k=1.-smoothstep(.0,.05,abs(f2(p*.95+o*3.2+vec2(-t*.16,t*.1))-.5));q=mix(q,c,k*${lave ? '.3' : '.42'});
      float e=1.-smoothstep(.30,.44,r+sin(t*1.1+p.x*.35+p.y*.3)*.05);float e2=1.-smoothstep(.0,.045,abs(r-.60-sin(t*.7+p.x*.2-p.y*.25)*.06));q=mix(q,mix(c,vec3(1.),${lave ? '.25' : '.7'}),max(e*.9,e2*.5));gl_FragColor=vec4(q,1.);
      #include <colorspace_fragment>
      }` });
  }

  /* ---------- Le bord de piste : fanions, totems du départ, tribunes ---------- */
  const TEINTES = ['#e2401f', '#ffc93c', '#1fb8b0', '#fff3d6'];
  function poser(decor, P, dansLac, epaule, leger) {
    const libre = (x, z, m) => P.sol(x, z).hors >= m && !dansLac(x, z, 0.5) && Math.abs(x) < 55 && Math.abs(z) < 32, mats = [], fils = [], fanions = TEINTES.map(() => []);
    for (const s of [1, -1]) { let av = null; for (let i = 0; i < P.N; i += 11) { const p = P.p[i], o = s * (P.def.demi + epaule + 2.3), x = p.x - p.tz * o, z = p.z + p.tx * o; if ((s > 0 ? p.vd : p.vg) || p.trou || !libre(x, z, 2)) { av = null; continue; } if (av && Math.hypot(av[0] - x, av[1] - z) < 3.6) continue; const b = [x, z]; mats.push(b); if (av && Math.hypot(av[0] - x, av[1] - z) < 7.5 && libre((av[0] + x) / 2, (av[1] + z) / 2, 1.2)) { const d = Math.hypot(av[0] - x, av[1] - z), pt = u => [av[0] + (x - av[0]) * u, 3.15 - Math.sin(u * Math.PI) * 0.6, av[1] + (z - av[1]) * u]; fils.push(M(K.boyau([pt(0), pt(0.33), pt(0.66), pt(1)], [0.035, 0.035, 0.035], 5, 3), K.LIEN)); const n = Math.max(3, Math.round(d / 0.85)); for (let k = 0; k < n; k++) fanions[(k + mats.length) % 4].push([...pt((k + 0.5) / n), -Math.atan2(z - av[1], x - av[0])]); } av = b; } }
    if (mats.length) { const m = K.instances(K.soude([M(K.tube(0.09, 0.13, 3.3, 7), K.BOIS, [0, 1.65, 0], [0, 0, 0], 1, 4), M(K.boule(0.17, 8, 6), K.OS, [0, 3.36, 0]), M(new T.TorusGeometry(0.13, 0.035, 5, 10), K.LIEN, [0, 3, 0], [Math.PI / 2, 0, 0])]), mats.length, { trait: null }); mats.forEach(([x, z], i) => m.place(i, x, 0, z, i, 1)); m.maj(); decor.add(m); }
    if (fils.length) decor.add(K.pose(fils, { trait: null }));
    /* le triangle est couché vers le ciel : vu d'en haut, un fanion pendu serait invisible */
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, -0.42, 0.66], 3)); tri.setIndex([0, 2, 1]); tri.computeVertexNormals();
    fanions.forEach((l, c) => { if (!l.length) return; const im = new T.InstancedMesh(tri, new T.MeshLambertMaterial({ color: TEINTES[c], side: T.DoubleSide }), l.length), o = new T.Object3D(); im.castShadow = true; im.frustumCulled = false; l.forEach(([x, y, z, a], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); decor.add(im); });
    /* deux totems encadrent le départ */
    const d = P.pos(0); for (const s of [1, -1]) { const q = P.pos(0, s * (P.def.demi + epaule + 2.1)); if (P.sol(q.x, q.z).hors < 1.5 || dansLac(q.x, q.z, 0.6)) continue; const l = [M(K.tube(0.62, 0.74, 1.5, 11), '#a5622f', [0, 0.75, 0], [0, 0, 0], 1, 4), M(K.tube(0.7, 0.62, 1.5, 11), '#c4552b', [0, 2.25, 0], [0, 0, 0], 1, 4), M(K.tube(0.56, 0.7, 1.2, 11), '#1fb8b0', [0, 3.6, 0], [0, 0, 0], 1, 4), ...[-1, 1].flatMap(e => [M(K.boule(0.19, 10, 8), '#fff', [e * 0.28, 2.6, 0.62]), M(K.boule(0.09, 8, 6), '#1a0e0a', [e * 0.28, 2.6, 0.79]), M(K.boule(0.17, 10, 8), '#fff', [e * 0.25, 3.8, 0.52]), M(K.boule(0.08, 8, 6), '#1a0e0a', [e * 0.25, 3.8, 0.67]), M(K.dalle(1.5, 0.16, 0.7, 3, 0.7, 0.1), ['#ffc93c', '#fff3d6'], [e * 1.05, 3.5, 0], [0, 0, e * 0.35]), K.pic(K.OS, [e * 0.4, 4.15, 0], [e * 0.8, 1, 0], 1, 0.16)]), ...[-0.3, -0.1, 0.1, 0.3].map(x => K.pic('#fff8e6', [x, 2.05, 0.68], [0, -1, 0.1], 0.24, 0.08))], g = K.pose(l, { trait: K.TRAIT }); g.position.set(q.x, 0, q.z); g.rotation.y = 0; g.scale.setScalar(1.15); decor.add(g); }
    if (leger) return;
    /* les tribunes : gradins de rondins sous un auvent rayé, là où il y a la place */
    let n = 0; for (let i = 0; i < P.N && n < 3; i += 14) for (const s of [1, -1]) { const p = P.p[i], o = s * (P.def.demi + epaule + 5), x = p.x - p.tz * o, z = p.z + p.tx * o, dx = p.tx, dz = p.tz; if (P.tour(p.s) > -9 && Math.abs(P.tour(p.s)) < 18) continue; if (![-4, -2, 0, 2, 4].every(k => libre(x + dx * k, z + dz * k, 2.6) && libre(x + dx * k - dz * s * 2, z + dz * k + dx * s * 2, 2.4))) continue; if (P.tribunes?.some(q => Math.hypot(q[0] - x, q[1] - z) < 24)) continue; (P.tribunes ??= []).push([x, z]); n++;
      const l = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) l.push(M(K.tube(0.2, 0.2, 8.4, 8), k ? K.BOIS : K.BOIS2, [0, 0.35 + r * 0.55, -0.4 - r * 0.95 - k * 0.38], [0, 0, Math.PI / 2], 1, 4)); for (let k = 0; k < 9; k++) l.push(M(K.boite(0.95, 0.08, 2.2), TEINTES[k % 2 ? 0 : 3], [-3.8 + k * 0.95, 4 + (k % 2) * 0.01, -2.5], [0.22, 0, 0])); for (const a of [-4.1, 4.1]) l.push(M(K.tube(0.11, 0.14, 4.1, 7), K.BOIS2, [a, 2, -3.4], [0, 0, 0], 1, 4), M(K.tube(0.11, 0.14, 3.7, 7), K.BOIS2, [a, 1.85, -1.5], [0, 0, 0], 1, 4)); const g = K.pose(l, { trait: K.TRAIT }); g.position.set(x, 0, z); g.rotation.y = Math.atan2(p.tz * s, -p.tx * s); decor.add(g); g.userData.sieges = true;
      (decor.userData.gradins ??= []).push(...Array.from({ length: 14 }, (_, k) => { const r = k % 2, u = (k / 2 - 3.25) * 1.12, v = -0.55 - r * 0.95, c = Math.cos(g.rotation.y), e = Math.sin(g.rotation.y); return [x + u * c + v * e, z - u * e + v * c, g.rotation.y, k + n * 5, 0.4 + r * 0.55]; })); break; }
  }
  /* Un spectateur tout simple : quelques centaines de triangles, il y en a près de cent. Deux poses, bras baissés puis levés. */
  function badaud(m, q) {
    const peau = ['#e8b088', '#c98a5e', '#f0c49c'][m], poil = ['#4a2a1a', '#e2622a', '#efe6d6'][m], slip = ['#e2401f', '#1fb8b0', '#ffc93c'][m], y = q * 0.22, l = K.avecFinesse(0.5, () => [
      M(K.boule(0.44, 10, 8), peau, [0, 1.15 + y, 0], [0, 0, 0], [1, 1.25, 0.85]), M(K.boule(0.46, 10, 7), slip, [0, 0.78 + y, 0], [0, 0, 0], [1, 0.6, 0.92]), M(K.boule(0.4, 10, 8), peau, [0, 1.98 + y, 0.04]), M(K.boule(0.17, 8, 6), '#e8745a', [0, 1.94 + y, 0.5], [0, 0, 0], [0.9, 0.9, 1.4]),
      ...[-1, 1].flatMap(s => [M(K.boule(0.11, 7, 5), '#ffffff', [s * 0.15, 2.12 + y, 0.36]), M(K.boule(0.05, 5, 4), '#1a0e0a', [s * 0.15, 2.12 + y, 0.46]), M(K.boyau(q ? [[s * 0.4, 1.5 + y, 0], [s * 0.72, 1.95 + y, 0.05], [s * 0.66, 2.6 + y, 0.1]] : [[s * 0.4, 1.5, 0], [s * 0.8, 1.45, 0.2], [s * 0.7, 1.95, 0.42]], [0.12, 0.11, 0.13], 6, 3), peau), M(K.tube(0.12, 0.14, 0.6, 6), peau, [s * 0.2, 0.3 + y, 0])]),
      ...[0, 1, 2, 3, 4, 5].map(k => M(K.boule(0.24, 7, 5), poil, [Math.cos(k * 1.05 + 3.4) * 0.26, 2.24 + y + (k % 2) * 0.09, Math.sin(k * 1.05 + 3.4) * 0.24 - 0.08])), ...(m === 2 ? [M(K.boule(0.28, 8, 6), poil, [0, 1.66 + y, 0.3], [0, 0, 0], [1, 1.2, 0.6])] : [])]);
    return K.lisse(K.soude(l));
  }
  return { horsPiste, badaud, surPiste, liquide, poser };
})();
