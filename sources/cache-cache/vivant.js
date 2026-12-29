/* Ce qui vit dans le décor sans jamais toucher aux personnages : ombres de nuages, vagues, caustiques, pluie, brume.
 * Règle du jeu : tout est posé au ras du sol ou derrière la scène, et passe SOUS la foule. Un joueur caché est
 * donc toujours éclairé exactement comme ses voisins. */
const Vivant3D = (() => {
  const T = THREE;
  /* 0 nuages, 1 feuillage, 2 caustiques, 3 vagues, 4 vent de sable, 5 brume, 6 pluie, 7 lueurs de l'espace */
  const SOLS = { prehistoire: 1, moyenage: 0, zoo: 1, ferme: 0, ville: 6, plage: 3, mer: 2, farwest: 4, manoir: 5, espace: 7, desert: 4 };
  const NUAGES = { prehistoire: ['#fff4dc', 0.55, 5], moyenage: ['#ffffff', 0.9, 6], zoo: ['#fffdf2', 0.85, 6], ferme: ['#fff0d0', 0.85, 6], ville: ['#5a3f7c', 0.55, 6], plage: ['#ffffff', 0.9, 6], farwest: ['#fff0d6', 0.7, 4], manoir: ['#2c2c58', 0.75, 7], espace: ['#5a3f9a', 0.4, 5], desert: ['#fff6e4', 0.5, 4] };
  const BRUME = { prehistoire: '#ffe2ae', moyenage: '#d8eef2', zoo: '#e6f2d2', ferme: '#ffe0a8', ville: '#c07a8a', plage: '#dff4f2', mer: '#4fb8bc', farwest: '#ffd29a', manoir: '#7a78a8', espace: '#7a5ab0', desert: '#ffe0aa' };

  const U = { t: { value: 0 }, mode: { value: 0 } };
  const matSol = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
    vertexShader: 'varying vec2 p;void main(){vec4 m=modelMatrix*vec4(position,1.);p=m.xz;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: `precision highp float;varying vec2 p;uniform float t;uniform int mode;
    float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    float b(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float n3(vec2 q){return b(q)*.55+b(q*2.1+7.)*.3+b(q*4.3+3.)*.15;}
    float cau(vec2 q){float m=1.;for(int k=0;k<3;k++){vec2 a=q*(1.+float(k)*.35)+vec2(t*.22,-t*.17)*(float(k)-1.);vec2 i=floor(a),f=fract(a);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+31.));o=.5+.42*sin(t*.7+6.28*o);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}m=min(m,d2-d1);if(k==1)break;}return smoothstep(.16,0.,m);}
    void main(){vec3 c=vec3(0.);float a=0.;
      float nu=smoothstep(.50,.70,n3(p*vec2(.055,.085)+vec2(t*.022,t*.007)));
      if(mode==0||mode==3||mode==4)a=nu*.17;
      if(mode==1){vec2 q=p+vec2(sin(t*.8+p.y*.3),cos(t*.6+p.x*.2))*.35;float bord=smoothstep(9.,24.,abs(p.x))+smoothstep(-5.,-16.,p.y);a=nu*.10+smoothstep(.46,.62,n3(q*.62))*.24*clamp(bord,0.,1.);}
      if(mode==2){float l=cau(p*vec2(.42,.62));c=vec3(.62,1.,.92)*l*(.07+.12*b(p*.12+t*.08));a=smoothstep(.45,.75,n3(p*.09-t*.02))*.16;}
      if(mode==3){float r=-15.1+sin(t*.55)*.75+sin(p.x*.35+t*.4)*.28+b(vec2(p.x*.8,t*.25))*.45;float d=p.y-r;if(d<0.){float e=smoothstep(0.,-.35,d);vec3 eau=mix(vec3(.62,.92,.90),vec3(.25,.70,.80),smoothstep(0.,-2.6,d));float ec=smoothstep(-.34,-.05,d)+smoothstep(.72,.86,b(vec2(p.x*1.1+t*.2,p.y*3.-t*.5)))*.45;a=.72*max(e,.5);c=mix(eau,vec3(1.),clamp(ec,0.,1.))*a;}else{float s=smoothstep(1.5,.0,d);a=max(a,s*.24);c=vec3(.55,.36,.16)*s*.24*.35;}}
      if(mode==4){float v=smoothstep(.60,.85,b(vec2(p.x*.16-t*1.15,p.y*1.25+sin(p.x*.25+t*.3)*.5)))*(.4+.6*b(vec2(p.x*.05-t*.4,p.y*.2)));c=vec3(1.,.90,.70)*v*.34;a=max(a,v*.34);}
      if(mode==5){float m=smoothstep(.42,.78,n3(p*vec2(.12,.22)+vec2(t*.07,t*.015)));float l=smoothstep(.55,.72,n3(p*.075-vec2(t*.01,0.)));c=vec3(.66,.76,.90)*m*.34+vec3(.75,.85,1.)*l*.05;a=m*.36;}
      if(mode==6){for(int k=0;k<2;k++){vec2 q=p*vec2(.62,.95)*(1.+float(k)*.4)+float(k)*13.,i=floor(q);float o=h(i+float(k)),f=fract(t*(.55+o*.3)+o*7.);vec2 j=vec2(h(i+floor(t*(.55+o*.3)+o*7.)),h(i+9.+floor(t*(.55+o*.3)+o*7.)))*.4-.2;float d=length(fract(q)-.5-j);c+=vec3(.75,.85,1.)*smoothstep(.05,.0,abs(d-f*.28))*(1.-f)*.30;}
        float r=b(vec2(p.x*.9+sin(t*.9+p.y)*.12,p.y*.16));vec3 ne=mix(vec3(1.,.36,.68),mix(vec3(.25,.85,1.),vec3(1.,.72,.3),step(.5,h(vec2(floor(p.x/5.),3.)))),smoothstep(.3,.6,b(vec2(p.x*.2,1.))));c+=ne*smoothstep(.55,.85,r)*smoothstep(.45,.75,n3(p*.16+5.))*.24;a=smoothstep(.5,.7,n3(p*.16+5.))*.20;}
      if(mode==7){float l=smoothstep(.45,.8,n3(p*vec2(.06,.11)+vec2(t*.03,0.)));c=mix(vec3(.75,.35,1.),vec3(.25,.85,1.),b(p*.05+t*.05))*l*.16;a=nu*.16;}
      gl_FragColor=vec4(c,a);}` });
  const geoSol = new T.PlaneGeometry(50, 36); geoSol.rotateX(-Math.PI / 2);

  const dessin = (l, h, f) => { const k = document.createElement('canvas'); k.width = l; k.height = h; f(k.getContext('2d')); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; };
  /* des nuages ronds, ombrés dessous, qui se raccordent d'un bord à l'autre */
  const toileNuages = ([col, force, n]) => { const t = dessin(2048, 256, (c) => {
    const L = 2048, coul = new T.Color(col), hex = (k) => '#' + coul.clone().multiplyScalar(k).getHexString(); let g = 3; const h = () => Kayou3D.bruitR(++g * 3.1);
    for (let i = 0; i < n; i++) { const x = (i + 0.2 + h() * 0.6) * L / n, y = 70 + h() * 105, e = 0.6 + h() * 0.75, b = Array.from({ length: 9 }, (_, k) => [(k - 4) * 25 * e, -Math.sin((k + 0.5) / 9 * Math.PI) * 26 * e * (0.6 + h() * 0.6), (15 + Math.sin((k + 0.5) / 9 * Math.PI) * 24) * e]);
      for (const dx of [-L, 0, L]) for (const [q, dy, k] of [[0.8, 5, 1], [0.92, 0, 0.94], [1, -5, 0.8]]) { c.fillStyle = hex(q); c.globalAlpha = 1; c.beginPath(); for (const [p, s, r] of b) { c.moveTo(x + dx + p + r * k, y + s + dy); c.arc(x + dx + p, y + s + dy, r * k, 0, 7); } c.fill(); } }
    c.globalAlpha = 1; void force; }); t.wrapS = T.RepeatWrapping; return t; };

  /* rend l'objet à ajouter au plan et la fonction qui le fait vivre */
  function creer(id, camera, z0) {
    const g = new T.Group(), sol = new T.Mesh(geoSol.clone(), matSol); sol.position.set(0, 0.02, 0); sol.renderOrder = 1; U.mode.value = SOLS[id] ?? 0; g.add(sol);
    let ciel = null; const n = NUAGES[id];
    if (n) { ciel = new T.Mesh(new T.PlaneGeometry(48, 6), new T.MeshBasicMaterial({ map: toileNuages(n), transparent: true, opacity: n[1], depthWrite: false, toneMapped: false })); ciel.material.map.repeat.set(0.9375, 1); ciel.quaternion.copy(camera.quaternion); ciel.position.copy(camera.position).addScaledVector(new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 640).addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), 10.4); ciel.renderOrder = -5; g.add(ciel); }
    /* un voile d'air au pied des fonds : ils reculent, et la foule se détache */
    const voile = new T.Mesh(new T.PlaneGeometry(52, 9), new T.MeshBasicMaterial({ map: dessin(4, 128, (c) => { const d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, '#ffffff00'); d.addColorStop(0.75, '#ffffffb0'); d.addColorStop(1, '#ffffffd8'); c.fillStyle = d; c.fillRect(0, 0, 4, 128); }), color: BRUME[id], transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false })); voile.position.set(0, 4.5, z0); voile.renderOrder = 3; g.add(voile);
    return { objet: g, maj(t) { U.t.value = t; if (ciel) ciel.material.map.offset.x = t * 0.0035; } };
  }
  return { creer };
})();
