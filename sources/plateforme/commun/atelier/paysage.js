
/* ---------- LES GRANDS PAYSAGES : horizons en plans découpés, nuages peints, astre et rayons, pour les vues de côté ---------- */
const paysage=(()=>{
  const PERIODE=80,PI2=Math.PI*2,alea=(n,a=0,b=1)=>a+bruitR(n)*(b-a),mod=(x,n)=>((x%n)+n)%n;
  const repete=(l,f)=>x=>{let m=0;for(const e of l)for(const d of[-PERIODE,0,PERIODE])m=Math.max(m,f(x-e[0]-d,e[1],e[2]));return m};
  const seme=(g,n,r0,r1,h0,h1)=>Array.from({length:n},(_,i)=>[(i+alea(g+i,.1,.9))*PERIODE/n,alea(g+i+40,r0,r1),alea(g+i+80,h0,h1)]);
  const bosses=(g,n,r0,r1,y)=>repete(seme(g,n,r0,r1,0,y),(x,r,h)=>Math.abs(x)<r?h+Math.sqrt(1-(x/r)**2)*r*.62:0);
  const plateaux=(g,n,r0,r1)=>repete(seme(g,n,r0,r1,.45,1),(x,r,h)=>{const u=Math.abs(x)/r;return u<.72?h:u<.8?h*.8:u<1?h*.42*(1-(u-.8)*2):u<1.6?h*.25*(1.6-u)/.6:0});
  const pointes=(g,n,r0,r1,creux=1)=>repete(seme(g,n,r0,r1,.4,1),(x,r,h)=>Math.abs(x)<r?h*(1-Math.abs(x)/r)**creux:0);
  const tours=(g,n,r0,r1)=>repete(seme(g,n,r0,r1,.35,1),(x,r,h)=>Math.abs(x)<r?h:0);
  /* chaque relief rend une hauteur selon x ; i vaut 0 pour le plan le plus proche */
  const RELIEFS={
    foret:(g,H,i)=>{const a=bosses(g,15,3,6.5,2.2),b=bosses(g+9,40,1,2.2,.5);return x=>H*(i?.42:.66)+a(x)*H/9+b(x)*H/16},
    canyon:(g,H,i)=>{const a=plateaux(g,5,5,10);return x=>H*(i?.12:.3)+a(x)*H*(i?1:.6)},
    volcans:(g,H)=>{const a=pointes(g,6,8,16,1.25),b=pointes(g+5,18,2,4);return x=>H*.12+Math.max(a(x),b(x)*.35)*H*1.05},
    sommets:(g,H)=>{const a=pointes(g,7,8,15,.9),b=pointes(g+5,16,3,6,.9);return x=>H*.14+Math.max(a(x),b(x)*.6)*H},
    collines:(g,H)=>{const a=bosses(g,6,8,15,1);return x=>H*.2+a(x)*H/11},
    sapins:(g,H)=>{const a=bosses(g,5,9,15,1),b=pointes(g+7,46,1,1.9,.85);return x=>H*.2+a(x)*H/15+b(x)*H*.34},
    ville:(g,H)=>{const a=tours(g,24,1.2,2.4),b=tours(g+9,9,.35,.6);return x=>H*.12+Math.max(a(x)*.72,b(x))*H},
    cheminees:(g,H)=>{const a=tours(g,14,2,4),b=tours(g+9,13,.4,.7);return x=>H*.12+Math.max(a(x)*.42,b(x))*H}
  };
  function ruban(type,H,i,pied=1,tours_=4){const f=RELIEFS[type](i*17+3,H,i),pas=.32,n=Math.round(PERIODE*tours_/pas),pos=[],part=[],idx=[];
    for(let q=0;q<=n;q++){const x=q*pas-PERIODE*tours_/2,y=f(mod(x,PERIODE));pos.push(x,-pied,0,x,y,0);part.push(0,y/H);if(q<n){const a=q*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('part',new T.BufferAttribute(new Float32Array(part),1));g.setIndex(idx);return g}
  const encre=()=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{bas:{value:new T.Color('#fff')},haut:{value:new T.Color('#000')}},vertexShader:'attribute float part;varying float v;void main(){v=part;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 bas;uniform vec3 haut;varying float v;void main(){gl_FragColor=vec4(mix(bas,haut,smoothstep(.0,.85,v)),1.);\n#include <colorspace_fragment>\n}'});
  /* plans : [{z,H,d}], d de 0 (couleur du relief) à 1 (couleur du ciel). Les horizons se posent avec va(x) quand la caméra ou le monde avance */
  function horizons(parent,plans){const formes=new Map(),l=plans.map((p,i)=>{const m=new T.Mesh(new T.BufferGeometry(),encre());m.position.set(0,p.y||0,p.z);m.frustumCulled=false;m.renderOrder=-5;parent.add(m);return m}),a=new T.Color(),b=new T.Color();
    return{meshes:l,relief(type){l.forEach((m,i)=>{const c=type+i;if(!formes.has(c))formes.set(c,ruban(type,plans[i].H,i,plans[i].pied));m.geometry=formes.get(c)})},
      teinte(relief,brume,ciel){l.forEach((m,i)=>{const d=plans[i].d,u=m.material.uniforms;a.set(ciel);b.set(brume);u.haut.value.set(relief).lerp(a.lerp(b,.55),d);u.bas.value.set(relief).lerp(b,Math.min(.97,d+.34))})},
      va(dist){l.forEach((m,i)=>{m.position.x=-mod(dist*(plans[i].v??1),PERIODE)})},montre(v){for(const m of l)m.visible=v},jette(){for(const m of l){m.removeFromParent();m.material.dispose()}for(const f of formes.values())f.dispose()}}}

  /* Un nuage peint : des boules éclairées d'en haut. Le rouge de l'image dit la part de lumière, l'alpha la forme. */
  const nuees=[];function nuee(i){i%=4;if(nuees[i])return nuees[i];const L=384,H=176,t=toile(L,H,g=>{const n=30,l=Array.from({length:n},(_,k)=>{const u=alea(i*90+k,.1,.9),e=Math.sin(u*Math.PI);return{x:u*L,r:12+e*alea(i*90+k+31,.4,1)*42,e}});for(const q of l)q.y=H-26-q.r*.55-q.e*alea(i*90+q.x,0,1)*46;l.sort((a,b)=>a.y-b.y);
      for(const{x,y,r}of l){const d=g.createRadialGradient(x,y,r*.8,x,y,r);d.addColorStop(0,'rgba(120,0,0,1)');d.addColorStop(1,'rgba(120,0,0,0)');g.fillStyle=d;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
      g.globalCompositeOperation='source-atop';for(const{x,y,r}of l){const d=g.createRadialGradient(x-r*.28,y-r*.42,0,x-r*.12,y-r*.2,r*.86);d.addColorStop(0,'rgba(255,0,0,.95)');d.addColorStop(.45,'rgba(240,0,0,.6)');d.addColorStop(1,'rgba(200,0,0,0)');g.fillStyle=d;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
      const o=g.createLinearGradient(0,H*.42,0,H-24);o.addColorStop(0,'rgba(70,0,0,0)');o.addColorStop(1,'rgba(70,0,0,.8)');g.fillStyle=o;g.fillRect(0,0,L,H);
      g.globalCompositeOperation='destination-out';const b=g.createLinearGradient(0,H-46,0,H-8);b.addColorStop(0,'rgba(0,0,0,0)');b.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=b;g.fillRect(0,H-46,L,46)});t.colorSpace=T.NoColorSpace;return nuees[i]=t}
  const plan=new T.PlaneGeometry(1,1),matNuee=(i,U)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{carte:{value:nuee(i)},...U},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D carte;uniform vec3 clair;uniform vec3 sombre;uniform float force;varying vec2 u;void main(){vec4 c=texture2D(carte,u);float l=c.r/max(c.a,.01);gl_FragColor=vec4(mix(sombre,clair,smoothstep(.3,.95,l)),c.a*force);\n#include <colorspace_fragment>\n}'});
  /* n nuages entre les profondeurs z0 et z1 ; ils dérivent seuls et suivent dist (parallaxe selon la profondeur) */
  function nuages(parent,n,{z=[-60,-120],y=[16,34],large=170,taille=[14,30],graine=0,vent=.4,suivi=1}={}){const U={clair:{value:new T.Color('#fff')},sombre:{value:new T.Color('#aac')},force:{value:1}},mats=[0,1,2,3].map(i=>matNuee(i,U)),l=Array.from({length:n},(_,i)=>{const m=new T.Mesh(plan,mats[i%4]),e=alea(graine+i,...taille),u=(i+.5)/n;m.scale.set(e*(i%3?1:-1),e*alea(graine+i+20,.36,.5),1);m.position.set(0,alea(graine+i+40,...y),z[0]+(z[1]-z[0])*u);m.renderOrder=-4+(1-u);m.x0=alea(graine+i+60)*large;m.v=alea(graine+i+70,.6,1.3)*vent;parent.add(m);return m});
    return{meshes:l,U,teinte(clair,sombre,force=1){U.clair.value.set(clair);U.sombre.value.set(sombre);U.force.value=force},va(t,dist=0){for(const m of l)m.position.x=mod(m.x0+t*m.v-dist*suivi,large)-large/2},montre(v){for(const m of l)m.visible=v},jette(){for(const m of l)m.removeFromParent();for(const m of mats)m.dispose()}}}

  /* Le soleil ou la lune : un disque net dans un halo qui se fond dans le ciel */
  function astre(parent,z=-125){const U={coeur:{value:new T.Color('#fff')},halo:{value:new T.Color('#fff')},force:{value:1},lune:{value:0}},m=new T.Mesh(plan,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:U,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 coeur;uniform vec3 halo;uniform float force;uniform float lune;varying vec2 u;void main(){float r=length(u)*8.;float d=smoothstep(1.03,.97,r);float h=(exp(-r*.75)*.95+exp(-r*2.6)*.5)*(1.-smoothstep(6.,8.,r))*force;vec3 c=coeur;float t=smoothstep(.34,.28,length(u*8.-vec2(-.3,.2)))+smoothstep(.22,.17,length(u*8.-vec2(.38,-.3)))+smoothstep(.15,.1,length(u*8.-vec2(.3,.5)));c*=1.-lune*.13*t;gl_FragColor=vec4(mix(halo,c,d),1.);\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*max(d,h*.8),max(d,h*.55));}'}));m.position.z=z;m.renderOrder=-6;parent.add(m);
    return{m,U,teinte(coeur,halo,force=1,lune=0){U.coeur.value.set(coeur);U.halo.value.set(halo);U.force.value=force;U.lune.value=lune},pose(x,y,r){m.position.x=x;m.position.y=y;m.scale.setScalar(r*16)}}}

  /* Des rayons obliques, additionnés à l'image */
  let texR;function rayons(parent,n,{z=[-6,-24],y=9,haut=24,large=60,angle=-.42,graine=0}={}){texR??=toile(64,128,(g,l,H)=>{const d=g.createLinearGradient(0,0,l,0);d.addColorStop(0,'rgba(255,255,255,0)');d.addColorStop(.45,'rgba(255,255,255,.9)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,l,H);g.globalCompositeOperation='destination-in';const e=g.createLinearGradient(0,0,0,H);e.addColorStop(0,'rgba(0,0,0,1)');e.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=e;g.fillRect(0,0,l,H)});
    const mat=new T.MeshBasicMaterial({map:texR,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T.AdditiveBlending}),l=Array.from({length:n},(_,i)=>{const m=new T.Mesh(plan,mat);m.scale.set(alea(graine+i,3,8),haut,1);m.rotation.z=angle;m.position.set(((i+alea(graine+i+9))/n-.5)*large,y,z[0]+(z[1]-z[0])*i/Math.max(1,n-1));m.x0=m.position.x;parent.add(m);return m});
    return{mat,meshes:l,teinte(c,force){mat.color.set(c);mat.opacity=force;for(const m of l)m.visible=force>.01},va(dist=0){for(const m of l)m.position.x=mod(m.x0-dist+large/2,large)-large/2},jette(){for(const m of l)m.removeFromParent();mat.dispose()}}}
  return{RELIEFS,PERIODE,alea,mod,ruban,encre,horizons,nuee,nuages,astre,rayons}})();
