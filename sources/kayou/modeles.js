/* TOUS LES MODÈLES 3D, faits de formes simples soudées ensemble. L'avant est vers +z. */
const MAT=matiere({vertexColors:true},null);
/* le trait : fin, et de la couleur de l'objet en plus sombre, comme une peinture */
const contour=ep=>{const m=new T.MeshBasicMaterial({side:T.BackSide});m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 lisse;attribute vec3 color;attribute float genre;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','vC=color;vec3 transformed=position+lisse*'+ep.toFixed(3)+'*(genre>3.2&&genre<3.4?0.:1.);');s.fragmentShader='varying vec3 vC;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC*vec3(.2,.13,.11);')};m.customProgramCacheKey=()=>'c'+ep;return m};
const TRAIT=contour(.016), TRAIT_FIN=contour(.011), TRAIT_GROS=contour(.022);
function lisse(g){if(g.attributes.lisse)return g;const p=g.attributes.position,q=g.attributes.normal,m=new Map(),n=p.count,cles=new Array(n);
  for(let i=0;i<n;i++){const k=cles[i]=Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);let s=m.get(k);if(!s)m.set(k,s=[0,0,0]);s[0]+=q.getX(i);s[1]+=q.getY(i);s[2]+=q.getZ(i)}
  const a=new Float32Array(n*3);for(let i=0;i<n;i++){const s=m.get(cles[i]),l=Math.hypot(...s)||1;a[i*3]=s[0]/l;a[i*3+1]=s[1]/l;a[i*3+2]=s[2]/l}g.setAttribute('lisse',new T.BufferAttribute(a,3));return g}
/* un morceau : forme, couleur (ou [côtés, dessus]), position, rotation, échelle */
const Y_=new T.Vector3(0,1,0);
const GENRES=new Map(); // couleur -> genre, pour la peau, le bois et l'os
function M(geo,coul,p=[0,0,0],r=[0,0,0],s=1,gen){
  const ud=geo.userData.genre,g=geo.index?geo.toNonIndexed():geo.clone();g.userData={};
  const e=typeof s==='number'?[s,s,s]:s,q=new T.Quaternion();r.isQuaternion?q.copy(r):q.setFromEuler(new T.Euler(...r));
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),q,new T.Vector3(...e)));
  const n=g.attributes.position.count,deux=Array.isArray(coul),c=new T.Color(deux?coul[0]:coul),h=new T.Color(deux?coul[1]:coul),a=new Float32Array(n*3),nn=g.attributes.normal,uv=g.attributes.uv,f=new Float32Array(n*2),k_=gen??(deux?undefined:GENRES.get(coul))??ud??0;
  for(let i=0;i<n;i++){const k=deux&&nn.getY(i)>.62?h:c;a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b;if(uv){f[i*2]=uv.getX(i);f[i*2+1]=uv.getY(i)}}
  g.deleteAttribute('uv');g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('fil',new T.BufferAttribute(f,2));g.setAttribute('genre',new T.BufferAttribute(new Float32Array(n).fill(k_),1));return g}
const G=(n,g)=>{g.userData.genre=n;return g};
const soude=l=>T.mergeGeometries(l);
function pose(l,{mat=MAT,trait=TRAIT,ombre=true}={}){const m=new T.Mesh(Array.isArray(l)?soude(l):l,mat);m.castShadow=ombre;m.receiveShadow=true;lisse(m.geometry);if(trait){m.add(new T.Mesh(m.geometry,trait))}return m}
/* un bras ou une jambe en une seule peau, qui plie en y : deux os, et un fondu de largeur l autour du pli. Rend le groupe ; .pli est l'os du bas */
/* de combien les jambes sont allongées ; le reste du corps rapetisse d'autant, la taille totale ne change pas */
let JAMBES=.28;
function membre(l,o,y,z,larg){const g=lisse(soude(l)),p=g.attributes.position,n=p.count,ix=new Uint16Array(n*4),w=new Float32Array(n*4);
  for(let i=0;i<n;i++){const t=Math.min(1,Math.max(0,(y+larg-p.getY(i))/(2*larg))),k=t*t*(3-2*t);ix[i*4+1]=1;w[i*4]=1-k;w[i*4+1]=k}
  g.setAttribute('skinIndex',new T.BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4));
  const b=new T.Group(),haut=new T.Bone(),bas=new T.Bone(),I=new T.Matrix4();bas.position.set(0,y,z);b.add(haut,bas);b.updateMatrixWorld(true);const sq=new T.Skeleton([haut,bas]);
  const fait=mat=>{const m=new T.SkinnedMesh(g,mat);m.boundingSphere=new T.Sphere(new T.Vector3(0,-.5,0),1.7);m.bind(sq,I);return m},m=fait(o.mat);m.castShadow=true;m.receiveShadow=true;if(o.trait)m.add(fait(o.trait));b.add(m);b.pli=bas;return b}
/* Coudes et genoux, une fois la pose choisie. c : allure de 0 à 1, p : phase du pas (null hors de la marche), cg et cd : coudes */
function plie(m,c,p,cg=-.3,cd=-.3){const G=x=>Math.min(1.5,Math.max(.05,-x*.95));
  m.gg.rotation.x=p===null?G(m.jg.rotation.x):c*(.12+1.15*Math.max(0,-Math.cos(p)));m.gd.rotation.x=p===null?G(m.jd.rotation.x):c*(.12+1.15*Math.max(0,Math.cos(p)));m.cg.rotation.x=cg;m.cd.rotation.x=cd}
const boule=(r=1,a=14,b=10)=>new T.SphereGeometry(r,a,b), tube=(h,b,l,n=12)=>new T.CylinderGeometry(h,b,l,n), cone=(r,h,n=8)=>new T.ConeGeometry(r,h,n), boite=(x,y,z)=>new T.BoxGeometry(x,y,z), pilule=(r,l)=>new T.CapsuleGeometry(r,l,4,10);
/* une pointe qui part de p dans la direction d : mèches, touffes de fourrure, piquants */
function pic(c,p,d,l,r,aplat=1,n=5){const v=new T.Vector3(...d).normalize();return M(G(3,cone(r,l,n)),c,[p[0]+v.x*l*.42,p[1]+v.y*l*.42,p[2]+v.z*l*.42],new T.Quaternion().setFromUnitVectors(Y_,v),[1,1,aplat])}
/* un volume tourné : [hauteur, demi-largeur, demi-profondeur, décalage z] */
function tour(profil,n=22,e=1){const pos=[],idx=[],pw=v=>Math.sign(v)*Math.abs(v)**e;for(const[y,w,d,z=0]of profil)for(let k=0;k<n;k++){const a=k/n*Math.PI*2;pos.push(pw(Math.cos(a))*w,y,pw(Math.sin(a))*d+z)}
  for(let j=0;j<profil.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setIndex(idx);g.computeVertexNormals();return g}
/* un boyau souple qui suit des points, avec un rayon à chacun : bras, doigts, mèches */
function boyau(pts,ray,n=9,fin=3,aplat=1,gen=0){const P=[],V=pts.map(p=>new T.Vector3(...p)),m=(pts.length-1)*fin,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  for(let k=0;k<=m;k++){const u=k/fin,i=Math.min(pts.length-2,u|0),t=u-i,q=j=>V[Math.max(0,Math.min(V.length-1,j))],w=j=>ray[Math.max(0,Math.min(ray.length-1,j))];P.push({p:new T.Vector3(...['x','y','z'].map(c=>cr(q(i-1)[c],q(i)[c],q(i+1)[c],q(i+2)[c],t))),r:Math.max(.0015,w(i)+(w(i+1)-w(i))*(t*t*(3-2*t)))})}
  const pos=[],uv=[],idx=[];let N=null;P.forEach((o,k)=>{const d=P[Math.min(m,k+1)].p.clone().sub(P[Math.max(0,k-1)].p).normalize();if(!N)N=Math.abs(d.y)<.9?new T.Vector3(0,1,0):new T.Vector3(0,0,1);N.addScaledVector(d,-N.dot(d)).normalize();const B=new T.Vector3().crossVectors(d,N);
    for(let j=0;j<=n;j++){const a=j/n*6.28318,c=Math.cos(a)*o.r,s=Math.sin(a)*o.r*aplat;pos.push(o.p.x+B.x*c+N.x*s,o.p.y+B.y*c+N.y*s,o.p.z+B.z*c+N.z*s);uv.push(j/n,k/m)}});
  for(let k=0;k<m;k++)for(let j=0;j<n;j++){const a=k*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();
  /* la couture entre le premier et le dernier côté doit rester invisible */
  const q=g.attributes.normal;for(let k=0;k<=m;k++){const a=k*(n+1),b=a+n,x=q.getX(a)+q.getX(b),y=q.getY(a)+q.getY(b),z=q.getZ(a)+q.getZ(b),l=Math.hypot(x,y,z)||1;q.setXYZ(a,x/l,y/l,z/l);q.setXYZ(b,x/l,y/l,z/l)}return G(gen,g)}
/* une mèche courbée : part de p, dans la direction d, et retombe (chute) */
function meche(c,p,d,l,r,chute=.5,aplat=.45,n=5){const v=new T.Vector3(...d).normalize().multiplyScalar(l),q=t=>[p[0]+v.x*t,p[1]+v.y*t-chute*l*t*t,p[2]+v.z*t];return M(boyau([q(0),q(.33),q(.68),q(1)],[r*.8,r,r*.62,.002],n,1,aplat,3),c,undefined,undefined,1,n===3?3.3:undefined)}
/* les roches taillées à facettes */
const bruitR=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const plat=g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('normal');q.computeVertexNormals();return q};
function secoue(g,f){const p=g.attributes.position,m=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();let d=m.get(k);if(!d)m.set(k,d=f(p.getX(i),p.getY(i),p.getZ(i),m.size));p.setXYZ(i,...d)}return G(1,plat(g))}
/* dalle : un pavé aux coins irréguliers, resserré en haut, posé sur y=0 */
const dalle=(w,h,d,g=1,ser=.75,j=.16)=>secoue(new T.BoxGeometry(w,h,d,3,3,3),(x,y,z,n)=>{const t=y/h+.5,s=1+(ser-1)*t,b=k=>(bruitR(g*13.7+n*3.1+k)-.5)*j,bx=Math.abs(x)>w*.4,bz=Math.abs(z)>d*.4,by=t>.9,coin=(bx&&bz?.86:1)*(by&&(bx||bz)?.9:1);return[x*s*coin+b(1)*w,y+h/2+(t>.9?b(2)*h*.7:0),z*s*coin+b(3)*d]});
function caillasse(r,graine=1,detail=1,creux=.2){return secoue(new T.IcosahedronGeometry(r,detail),(x,y,z,n)=>{const k=1-creux+bruitR(graine*7.3+n)*creux*1.7;return[x*k,y*k,z*k]})}
/* mesa : une butte de grès cannelée, avec des strates en gradins, une corniche et un talus de sable au pied */
function mesa(x,z,r,h,g,c=['#c27a4c','#a9603a','#d08e5c'],dessus='#e0a870',talus='#dcae78'){const l=[],n=15,m=Math.max(4,Math.round(h*1.9)),cx=.8+bruitR(g*5.1)*.45,cz=.8+bruitR(g*9.7)*.4,sill=Array.from({length:n},(_,k)=>1-(bruitR(g*3+k*17)>.55?.17:0)-bruitR(g+k*5)*.09),
    marche=Array.from({length:m+1},(_,k)=>1.12-.2*(k/m)+(bruitR(g*2+k*7)-.5)*.13+(k>=m-1?.07:0)),pos=[],idx=[];
  for(let k=0;k<=m;k++)for(let e=0;e<2;e++){if((k===0&&e===0)||(k===m&&e===1))continue;const y=h*k/m+(e?0:-.05),q=marche[Math.min(m-1,e?k:k-1)];for(let j=0;j<n;j++){const a=j/n*6.28318,s_=r*q*sill[j]*(1+(bruitR(g+k*13+j*3)-.5)*.06);pos.push(Math.cos(a)*s_*cx,y+(k===m?(bruitR(j*3+g)-.5)*.16*h/m:0),Math.sin(a)*s_*cz)}}
  const R=pos.length/3/n;for(let k=0;k<R-1;k++)for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}const t=pos.length/3;pos.push(0,h+.06,0);for(let j=0;j<n;j++)idx.push((R-1)*n+j,t,(R-1)*n+(j+1)%n);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));geo.setIndex(idx);const f=G(1,plat(geo));
  l.push(M(f,[c[(g|0)%c.length],dessus],[x,0,z],[0,g*1.7,0]));
  if(talus){l.push(M(secoue(new T.CylinderGeometry(r*.98,r*1.5,h*.2+.12,12,1),(a,b,d,q)=>{const s=.88+bruitR(g*3+q)*.26;return[a*s*cx,b,d*s*cz]}),[talus,talus],[x,h*.1,z],[0,g*1.7,0]));for(let k=0;k<3;k++){const a=bruitR(g+k)*6.28;l.push(M(caillasse(.16+bruitR(g*k+2)*.3,g+k,1),[c[k%c.length],dessus],[x+Math.cos(a)*r*1.35,.12,z+Math.sin(a)*r*1.3]))}}
  return l}

/* les plantes et les petits accessoires du décor */
const VERTS=['#5f8f2f','#7fae3a','#a4cc4e'];
const herbe_=(x,y,z,n=9,h=.5,g=1)=>Array.from({length:n},(_,k)=>{const a=k*2.4+g;return M(boyau([[x+Math.cos(a)*.05,y,z+Math.sin(a)*.05],[x+Math.cos(a)*.1,y+h*.55,z+Math.sin(a)*.1],[x+Math.cos(a)*(.16+h*.35*bruitR(k+g)),y+h*(.7+bruitR(k*3+g)*.4),z+Math.sin(a)*(.16+h*.35*bruitR(k+g))]],[.035,.03,.002],3,2,.5,0),VERTS[k%3])});
const agave=(x,y,z,e=1,g=1)=>Array.from({length:13},(_,k)=>{const a=k*2.4+g,i=k/13,c=Math.cos(a),d=Math.sin(a),o=(1-i)*.75*e;return M(boyau([[x+c*.05,y,z+d*.05],[x+c*o*.55,y+.28*e+i*.35*e,z+d*o*.55],[x+c*o,y+(.3+i*.75)*e,z+d*o]],[.07*e,.095*e,.003],5,3,.4,0),k%3?'#5e8c5a':'#7fa66a')});
const buisson=(x,y,z,e=1,g=1)=>Array.from({length:12},(_,k)=>{const a=k*2.4+g,i=k/12;return M(boyau([[x,y,z],[x+Math.cos(a)*.3*e,y+(.3+i*.3)*e,z+Math.sin(a)*.3*e],[x+Math.cos(a+.4)*.6*e,y+(.35+i*.7)*e,z+Math.sin(a+.4)*.6*e]],[.03*e,.022*e,.003],4,2,1,4),'#8a6844')});
const fleurs=(x,y,z,c,n=5)=>Array.from({length:n},(_,k)=>{const a=k*2.4,r=.1+k*.05;return M(boule(.055,7,5),k%4?c:'#ffe27a',[x+Math.cos(a)*r,y+.12+bruitR(k)*.1,z+Math.sin(a)*r],[0,0,0],[1,.7,1])});

/* ---------- les slips ---------- */
function toile(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t}
const eclair=(g,x,y,s)=>{g.beginPath();[[.1,-1],[-.5,.15],[-.05,.15],[-.3,1],[.5,-.2],[.05,-.2],[.4,-1]].forEach(([a,b])=>g.lineTo(x+a*s,y+b*s));g.closePath();g.fill()};
const SLIPS=[
 toile(512,128,(g,w,h)=>{g.fillStyle='#46ff22';g.fillRect(0,0,w,h);for(let i=0;i<46;i++){const x=(i*83)%w,y=(i*47)%h,r=8+(i*13)%7;g.fillStyle='#b8e800';g.beginPath();g.ellipse(x,y,r*.7,r*.55,i,0,7);g.fill();g.strokeStyle='#123c0a';g.lineWidth=6;for(const a of[0,2.2,4.2]){g.beginPath();g.ellipse(x,y,r,r*.8,i,a,a+1.4);g.stroke()}}}),
 toile(512,128,(g,w,h)=>{g.fillStyle='#ff2fa0';g.fillRect(0,0,w,h);g.fillStyle='#ff86cb';g.fillRect(0,0,w,18);g.fillRect(0,h-12,w,12)}),
 toile(512,128,(g,w,h)=>{g.fillStyle='#1f55e8';g.fillRect(0,0,w,h);g.fillStyle='#ffe11f';for(let i=0;i<8;i++)eclair(g,i*64+32,h/2+(i%2?8:-6),46)}),
 toile(512,128,(g,w,h)=>{g.fillStyle='#17141a';g.fillRect(0,0,w,h);g.strokeStyle='#ff2a1c';g.lineWidth=9;g.lineCap='round';for(let i=0;i<4;i++){const x=i*128+64,y=66;g.beginPath();g.arc(x,y,40,0,7);g.stroke();g.beginPath();g.moveTo(x-34,y+46);g.lineTo(x+2,y-56);g.lineTo(x+32,y+48);g.moveTo(x-46,y+14);g.lineTo(x+50,y+6);g.stroke()}}),
];

/* ---------- les armes, tenues dans la main ---------- */
const BOIS='#a5622f',BOIS2='#7c4522',SILEX='#8fa0ad',SILEX2='#c3d0d8',PIERRE='#9aa3a8',FER='#4c5058',FER2='#7d838d',NOIR='#2b2d33',OS='#ece3c8',LIEN='#d9812f',POILS='#f4e6c3',CORDE='#8a4a22';
const long=(h,b,l,c,z=0,x=0,y=0,n=8)=>M(tube(h,b,l,n),c,[x,y,z],[Math.PI/2,0,0]);
const lien=(z,r=.075,n=3)=>Array.from({length:n},(_,k)=>M(new T.TorusGeometry(r,.022,5,10),LIEN,[0,0,z+k*.045]));
const touffe=(z,n=8,l=.24,r=.05)=>Array.from({length:n},(_,k)=>{const a=k/n*6.28;return pic(k%2?POILS:'#dcc794',[Math.cos(a)*r,Math.sin(a)*r,z],[Math.cos(a)*.6,Math.sin(a)*.6,-1],l,.06)});
const silex=(z,l=.42,w=.15)=>M(G(5,secoue(new T.CylinderGeometry(.01,w,l,6,3),(x,y,q,n)=>{const k=.85+bruitR(n+3)*.35;return[x*k,y,q*k*.45]})),[SILEX,SILEX2],[0,0,z],[Math.PI/2,0,0]);
const dents=(c,n,f)=>Array.from({length:n},(_,k)=>pic(c,...f(k)));
const G5=(...a)=>G(5,caillasse(...a));
for(const c of[BOIS,BOIS2])GENRES.set(c,4);for(const c of[OS,'#fff3d2','#fff8e2','#efe4c6','#f1e7d2','#dccdb2','#fff8e6'])GENRES.set(c,6);GENRES.set('#d9a86a',4);
const FORMES={
 caillou:()=>[M(G5(.25,2,1,.25),[SILEX,SILEX2],[0,0,0],[0,0,0],[1,.85,1.1])],
 branche:()=>[long(.1,.055,1.1,BOIS2,.4),M(tube(.03,.05,.35,6),BOIS2,[.12,.05,.6],[.9,0,-.8]),pic('#7fae3a',[.2,.12,.7],[1,.6,.6],.3,.1,.4),pic('#96c24a',[.22,.1,.66],[.2,1,.3],.26,.09,.4)],
 Rocher:()=>[M(G5(.56,5,1,.22),['#857d75','#a59c90'],[0,.12,.2]),pic('#7fae3a',[.1,.55,.2],[.3,1,0],.2,.1),pic('#7fae3a',[-.08,.55,.25],[-.3,1,.2],.18,.1)],
 Fronde:()=>[long(.05,.06,.5,BOIS,.08),...lien(.18),M(tube(.04,.05,.42,6),BOIS,[.14,0,.45],[Math.PI/2,0,-.6]),M(tube(.04,.05,.42,6),BOIS,[-.14,0,.45],[Math.PI/2,0,.6]),M(boite(.52,.05,.05),CORDE,[0,0,.62]),M(G5(.13,3),[SILEX,SILEX2],[0,.04,.64]),...touffe(-.12,6,.2)],
 Lance:()=>[long(.045,.05,2,BOIS,.35),...lien(1.16,.07,5),silex(1.58,.55,.17),...touffe(1.12,10,.34,.06)],
 Sarbacane:()=>[long(.075,.075,1.4,'#cda94f',.6,0,0,10),...[0,.45,.9].map(z=>long(.092,.092,.06,'#8a6a24',z)),...lien(.12,.1,4),long(.12,.085,.14,'#b83a2a',1.3),...touffe(1.15,7,.24,.07),M(new T.CircleGeometry(.07,10),'#1c100a',[0,0,1.372])],
 Fourche:()=>[long(.05,.05,1.6,BOIS,.2),...lien(.88,.08,4),M(boite(.62,.09,.11),OS,[0,0,1.04]),...[-.27,0,.27].map(x=>pic(OS,[x,0,1.05],[x*.4,0,1],.66,.075)),...touffe(.86,8,.28,.06)],
 Arc:()=>[M(new T.TorusGeometry(.72,.055,7,18,Math.PI*.92),OS,[0,0,-.1],[Math.PI/2,0,.12]),pic(OS,[.68,0,.1],[1,.2,.5],.3,.05),pic(OS,[-.68,0,.1],[-1,.2,.5],.3,.05),M(boite(1.4,.018,.018),'#c98a4a',[0,0,-.04]),...[-.12,-.04,.04,.12].map(x=>M(new T.TorusGeometry(.075,.025,5,10),LIEN,[x,0,.61],[0,Math.PI/2,0])),...dents(POILS,7,k=>[[-.25-k*.02,0,.55],[-.5+k*.15,-.6,-.3+k*.1],.26,.06]),long(.022,.022,1,'#d9a86a',.35),silex(.95,.24,.08),...[1,-1].map(s=>M(boite(.12,.02,.24),'#a8382c',[s*.06,0,-.1],[0,s*-.3,0]))],
 'Arbalète':()=>[M(boite(.14,.15,1.2),BOIS2,[0,0,.35]),M(new T.TorusGeometry(.56,.065,7,14,Math.PI),OS,[0,.04,.45],[Math.PI/2,0,0]),...dents(OS,6,k=>{const a=(k+.7)/6.4*Math.PI;return[[Math.cos(a)*.56,.04,.45+Math.sin(a)*.56],[Math.cos(a),.35,Math.sin(a)],.22,.055]}),M(boite(1.1,.02,.02),'#c98a4a',[0,.08,.45]),...lien(.88,.12,4),long(.03,.03,.7,'#d9a86a',.65,0,.11),silex(1.1,.22,.08).translate(0,.11,0),M(boite(.06,.2,.08),FER,[0,-.12,.05])],
 Tromblon:()=>[M(boite(.13,.2,.55),BOIS2,[0,-.09,-.12],[-.25,0,0]),M(boite(.16,.2,.42),[FER,FER2],[0,.02,.28]),long(.07,.07,.95,FER,.85,0,.07,10),long(.06,.06,.75,NOIR,.75,0,-.05,10),M(boite(.17,.13,.34),NOIR,[0,-.05,.75]),long(.13,.075,.16,FER2,1.36,0,.07,10),M(boite(.04,.1,.05),NOIR,[0,.19,1.25]),...lien(.02,.14,3)],
 Gun:()=>[M(boite(.17,.2,.78),[NOIR,FER2],[0,.06,.35]),M(boite(.175,.05,.4),'#17181c',[0,.08,.36]),long(.055,.055,.36,FER,.88,0,.08,8),long(.085,.085,.12,NOIR,1.06,0,.08,8),M(boite(.12,.34,.16),NOIR,[0,-.16,.08],[.3,0,0]),M(boite(.11,.46,.15),[FER,FER2],[0,-.25,.5],[-.2,0,0]),M(boite(.05,.1,.06),NOIR,[0,.2,.66]),M(boite(.06,.07,.1),NOIR,[0,.19,.08]),M(boite(.05,.05,.36),FER,[0,.1,-.2]),M(boite(.07,.22,.06),FER,[0,.02,-.38])],
 flechette:()=>[long(.03,.03,.42,'#d9a86a'),pic('#b83a2a',[0,0,-.12],[0,0,-1],.24,.1)],
 fleche:()=>[long(.035,.035,1,'#d9a86a'),silex(.6,.28,.11),M(boite(.24,.03,.26),'#a8382c',[0,0,-.42]),M(boite(.03,.2,.26),'#a8382c',[0,0,-.42])],
 carreau:()=>[long(.05,.05,.75,BOIS),silex(.5,.32,.13),M(boite(.2,.03,.16),OS,[0,0,-.32])],
 plomb:()=>[M(boule(.13,8,6),'#33343a')],
 balle:()=>[M(pilule(.08,.34),'#ffd23c',[0,0,0],[Math.PI/2,0,0])],
};
Object.assign(FORMES,{
 'Lance-pierre':()=>[long(.075,.085,.6,BOIS,-.02),...lien(.02,.1,4),...[-1,1].map(s=>M(boyau([[0,0,.25],[s*.2,0,.4],[s*.3,0,.72]],[.085,.08,.065],8,3),BOIS)),...[-1,1].map(s=>M(boyau([[s*.3,0,.68],[s*.18,.06,.35],[0,.1,.08]],[.035,.03,.03],6,3),'#e0402b')),M(G5(.17,3),[SILEX,SILEX2],[0,.13,.05])],
 'Œuf pourri':()=>[M(boule(.27,16,12),'#c9d68a',[0,0,.05],[0,0,0],[.85,1.12,.85]),...[0,1,2,3,4,5].map(k=>M(boule(.06,7,5),'#6f8a3a',[Math.cos(k*2.4)*.2,.17-k*.07,.05+Math.sin(k*2.4)*.2])),M(boyau([[0,.3,.05],[.09,.42,.05],[-.05,.52,.05],[.06,.66,.05]],[.03,.04,.03,.004],6,3),'#8fbf3a')],
 Boomerang:()=>[M(boyau([[-.5,0,-.18],[-.27,.02,.14],[0,.03,.3],[.27,.02,.14],[.5,0,-.18]],[.07,.1,.12,.1,.07],14,4,.5,6),OS),...[-.24,.24].map(x=>M(new T.TorusGeometry(.1,.03,6,12),LIEN,[x,.02,.17],[0,x<0?.9:-.9,0],[1,.7,1])),M(boule(.09,8,6),'#c4552b',[0,.06,.3],[0,0,0],[1,.5,1])],
 Bolas:()=>[...[[.36,.05,.42],[-.36,.02,.42],[0,.04,-.25]].flatMap(([x,y,z],k)=>[M(G5(.17,k+3),[SILEX,SILEX2],[x,y,z]),M(boyau([[0,.02,.18],[x*.5,-.05,.18+(z-.18)*.5],[x,y,z]],[.028,.028,.028],6,3),CORDE)]),M(boule(.07,8,6),LIEN,[0,.02,.18])],
 Hache:()=>[long(.05,.06,1.15,BOIS,.25),...lien(.66,.09,4),M(G5(.3,7,1,.12),[SILEX,SILEX2],[0,-.2,.74],[0,0,0],[.28,1.25,.85]),M(G5(.17,4,1,.12),[SILEX,SILEX2],[0,.18,.74],[0,0,0],[.4,.9,.8]),...touffe(.5,7,.24,.05)],
 Harpon:()=>[long(.045,.05,1.7,BOIS2,.3),...lien(1.0,.075,5),silex(1.42,.5,.13),...[[.09,1.2],[-.09,1.2],[.08,1.0],[-.08,1.0]].map(([x,z])=>pic(OS,[x*.5,0,z],[x*9,0,-.7],.27,.05)),M(boyau([[0,-.05,-.5],[.16,-.2,-.2],[-.1,-.22,.15],[.04,-.06,.45]],[.028,.028,.028,.028],10,3),CORDE)],
 'Noix de coco':()=>[M(boule(.32,16,12),'#6b4226',[0,0,.08],[0,0,0],[1,1.05,1.05]),...[[0,.07],[-.09,-.06],[.09,-.06]].map(([x,y])=>M(boule(.05,7,5),'#24140c',[x,y,.385])),...Array.from({length:12},(_,k)=>pic('#a07443',[Math.cos(k*2.4)*.24,.2-(k%3)*.13,.08+Math.sin(k*2.4)*.24],[Math.cos(k*2.4),.8,Math.sin(k*2.4)],.2,.03))],
 'Glaçon':()=>[M(new T.ConeGeometry(.2,.95,6).rotateX(Math.PI/2),'#a8e4ff',[0,0,.42]),M(new T.ConeGeometry(.13,.55,6).rotateX(Math.PI/2),'#e3f8ff',[.13,.05,.22],[0,.25,0]),M(new T.ConeGeometry(.12,.5,6).rotateX(Math.PI/2),'#79c8f2',[-.13,-.02,.2],[0,-.25,0]),M(G5(.2,3),['#cdf1ff','#ffffff'],[0,0,-.05])],
 Ruche:()=>[...[[.17,-.24],[.27,-.12],[.31,.02],[.28,.16],[.19,.28]].map(([q,y],k)=>M(new T.TorusGeometry(q*.72,.1,8,18),k%2?'#e0a52e':'#f3c24a',[0,y,.05],[Math.PI/2,0,0])),M(boule(.25,12,10),'#c98a24',[0,0,.05]),M(boule(.08,8,6),'#2a1710',[0,-.05,.38],[0,0,0],[1,1,.5]),M(tube(.03,.05,.3,6),BOIS2,[0,.42,.05])],
 Catapulte:()=>[M(boite(.12,.14,1.25),BOIS,[-.26,-.08,.3]),M(boite(.12,.14,1.25),BOIS,[.26,-.08,.3]),...[-.2,.8].map(z=>M(boite(.62,.1,.12),BOIS2,[0,-.08,z])),...[-1,1].map(s=>M(boite(.1,.62,.12),BOIS2,[s*.26,.22,.45],[.25,0,0])),M(boite(.6,.1,.1),OS,[0,.5,.52]),M(tube(.045,.05,1,7),BOIS,[0,.2,.12],[-.95,0,0]),M(new T.SphereGeometry(.24,12,6,0,6.283,1.57,1.57),BOIS2,[0,.46,-.3]),M(G5(.2,5),[SILEX,SILEX2],[0,.52,-.3])],
 'Triple arc':()=>[...FORMES.Arc(),...[-1,1].flatMap(s=>[M(tube(.022,.022,1,6),'#d9a86a',[s*.17,0,.35],[Math.PI/2,0,-s*.25]),M(new T.ConeGeometry(.08,.26,5),SILEX2,[s*.31,0,.93],[Math.PI/2,0,-s*.25])]),M(new T.TorusGeometry(.5,.035,7,16,Math.PI*.9),'#c4552b',[0,.04,-.02],[Math.PI/2,0,.16])],
 'Crache-feu':()=>[M(boyau([[0,-.05,-.35],[0,.02,0],[0,.05,.45],[0,.12,.95],[0,.2,1.25]],[.1,.13,.15,.19,.27],14,4,1,6),OS),M(boule(.2,12,8),'#2a1710',[0,.21,1.24],[-.3,0,0],[1,1,.35]),M(boule(.3,14,10),'#a5562c',[0,-.28,.12],[0,0,0],[.9,1,1.25]),...touffe(.3,9,.26,.06),...[.1,.6].map(z=>M(new T.TorusGeometry(.17,.035,6,14),LIEN,[0,.05,z])),pic('#ff7a1c',[0,.2,1.3],[0,.4,1],.4,.13),pic('#ffd23c',[0,.2,1.3],[0,.4,1],.27,.08)],
 Pistolet:()=>[M(boite(.13,.17,.55),[FER,FER2],[0,.1,.3]),long(.05,.05,.34,NOIR,.7,0,.12,8),M(tube(.13,.13,.2,10),FER2,[0,.08,.2],[Math.PI/2,0,0]),M(boite(.12,.36,.17),BOIS2,[0,-.12,.02],[.35,0,0]),M(new T.TorusGeometry(.075,.018,6,12),NOIR,[0,-.06,.2],[0,Math.PI/2,0]),M(boite(.04,.09,.05),NOIR,[0,.22,.8]),M(boite(.05,.1,.06),NOIR,[0,.2,-.02],[-.4,0,0])],
 Dynamite:()=>[...[[-.1,-.05],[.1,-.05],[0,.12]].map(([x,y])=>long(.1,.1,.72,'#d8291c',.1,x,y,10)),...[[-.1,-.05],[.1,-.05],[0,.12]].map(([x,y])=>long(.085,.085,.04,'#f3d9a8',.47,x,y,10)),M(new T.TorusGeometry(.2,.04,6,16),CORDE,[0,0,.1]),M(boyau([[0,.02,.46],[.05,.14,.6],[-.03,.24,.7]],[.024,.024,.018],7,3),CORDE),pic('#ffd23c',[-.03,.24,.7],[0,1,.6],.22,.08)],
 Canon:()=>[long(.2,.27,1.25,NOIR,.45,0,.02,14),long(.25,.25,.12,FER2,1.05,0,.02,14),long(.28,.28,.1,FER,.45,0,.02,14),long(.3,.3,.12,FER2,-.1,0,.02,14),M(boule(.26,12,8),NOIR,[0,.02,-.2]),M(boule(.1,8,6),FER2,[0,.02,-.48]),M(new T.CircleGeometry(.16,14),'#0b0a0a',[0,.02,1.115]),M(boite(.12,.34,.18),BOIS2,[0,-.32,.05],[.3,0,0]),M(boyau([[0,.28,-.05],[.04,.4,-.08],[-.02,.48,-.12]],[.02,.02,.016],6,3),CORDE)],
 Bazooka:()=>[long(.16,.16,1.7,'#5f7038',.3,0,.1,12),long(.24,.16,.24,'#48562a',-.6,0,.1,12),long(.19,.19,.1,'#3a4522',1.1,0,.1,12),M(new T.ConeGeometry(.13,.36,10).rotateX(Math.PI/2),'#e0402b',[0,.1,1.28]),M(boite(.1,.3,.13),NOIR,[0,-.17,.1],[.25,0,0]),M(boite(.1,.24,.1),NOIR,[0,-.13,.55]),M(boite(.07,.16,.16),FER2,[.18,.2,.35]),...lien(-.25,.17,3)],
 boulet:()=>[M(G5(.36,5,1,.1),['#4a4642','#77706a'])],
 roquette:()=>[long(.1,.1,.5,'#5f7038',0,0,0,9),M(new T.ConeGeometry(.12,.3,9).rotateX(Math.PI/2),'#e0402b',[0,0,.38]),...[0,1].map(k=>M(boite(.4,.03,.18),'#3a4522',[0,0,-.24],[0,0,k*Math.PI/2])),pic('#ffc93c',[0,0,-.28],[0,0,-1],.42,.1)],
 'os rond':()=>[M(boyau([[0,0,-.32],[0,0,.32]],[.08,.08],6,2,1,6),OS),...[-1,1].flatMap(s=>[M(boule(.12,8,6),OS,[.08,0,s*.36]),M(boule(.12,8,6),OS,[-.08,0,s*.36])])],
 socle:()=>[M(dalle(1.25,.28,1.1,3,.85,.12),['#a8754a','#e6b885'])],
 abeille:()=>[M(boule(.11,8,6),'#ffc93c',[0,0,0],[0,0,0],[1,1,1.35]),M(new T.TorusGeometry(.095,.028,5,10),'#24140c',[0,0,.0]),M(boule(.07,7,5),'#24140c',[0,.01,.14]),...[-1,1].map(s=>M(boule(.1,7,5),'#ffffff',[s*.1,.11,-.02],[0,0,s*.5],[1,.18,.6]))],
});
FORMES.Caillou=FORMES.caillou;FORMES.Branche=FORMES.branche;
const cacheGeo={};function objet(n){const g=cacheGeo[n]||(cacheGeo[n]=soude(FORMES[n]()));return pose(g,{trait:TRAIT_FIN})}

/* ---------- les bonshommes : torse en triangle, bras fins, grosses mains, jambes de poulet, grand nez, peau de bête ---------- */
const TORSE=[[.58,.2,.17],[.66,.25,.2],[.78,.295,.225],[.9,.37,.25],[1.02,.48,.28],[1.14,.6,.31],[1.26,.73,.335],[1.36,.84,.335],[1.45,.91,.31],[1.52,.9,.27],[1.58,.76,.24],[1.62,.5,.22],[1.65,.26,.19],[1.66,.01,.01]];
const nuance=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString(), melange=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString();
const largeur=y=>{for(let q=1;q<TORSE.length;q++)if(TORSE[q][0]>=y){const a=TORSE[q-1],b=TORSE[q],u=(y-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}return[.3,.2]};
const PEAUX_BETE=[['#c98a24','#93601a','#e3ab45'],['#a5562c','#74371a','#c97d48'],['#a89272','#75634a','#cdb995'],['#5d4a40','#3b2d27','#836a5a']];
const touffePeau=(l,F,s,n=26,h=1.5)=>{for(let q=0;q<n;q++){const a=q/n*12.56,e=q<n/2?0:1;l.push(meche(F[q%3],[s*(.8+Math.cos(a)*(.12-e*.06)),h+e*.045,Math.sin(a)*(.24-e*.08)],[s*.75+Math.cos(a)*.65,.05-e*.05,Math.sin(a)*.95],.36-e*.07,.085,.62,.4,4))}};
/* ---------- le visage ----------
   Paupières, regard, sourcils et bouche bougent à part ; tout le reste de la tête est d'un seul tenant.
   HUMEURS : [paupière du haut (0 ouverte, 1 fermée, négatif : écarquillé), paupière du bas, sourcils levés, sourcils froncés, bouche ouverte, sourire] */
const HUMEURS={neutre:[0,0,0,0,0,0],content:[.02,.45,.35,-.1,.25,1],rire:[.75,.9,.6,-.2,1,1],colere:[.3,.35,-.55,1,.35,-.7],effort:[.42,.6,-.45,.75,.12,-.5],concentre:[.3,.45,-.35,.45,-.35,0],
  peur:[-.45,-.3,1,-.8,.7,-.8],surpris:[-.45,-.3,1.1,-.15,.9,0],mal:[1,.9,-.3,.6,.7,-.9],sonne:[.55,.1,.4,-.5,.3,-.3],triste:[.4,.3,.25,-1,.2,-1],cri:[.25,.5,-.4,1,1.5,-.2],dort:[1,.5,.1,-.2,.2,0],honte:[1,.6,.2,-.5,-.4,-.6],nargue:[.3,.6,.7,.35,.6,1]};
function creeVisage(tete,L,o){const nu={mat:o.mat,trait:null,ombre:false},vif={mat:o.mat,trait:o.trait,ombre:false};
  const haut=pose(L.haut,nu),bas=pose(L.bas,nu),yeux=L.pupille.map((l,k)=>{const m=pose(l,nu);m.position.set((k*2-1)*.138,.45,.25);return m}),sourcils=L.sourcil.map((l,k)=>{const m=pose(l,vif);m.position.set((k*2-1)*.16,.6,.27);return m}),bouche=pose(L.bouche,nu);
  haut.position.set(0,.45,.243);bas.position.copy(haut.position);bouche.position.set(0,-.035,.2);
  {const g=bouche.geometry,p=g.attributes.position,d=new Float32Array(p.count*3);for(let q=0;q<p.count;q++){const x=p.getX(q)/.2;d[q*3+1]=(x*x-.25)*.12}g.morphAttributes.position=[new T.BufferAttribute(d,3)];g.morphTargetsRelative=true;bouche.morphTargetInfluences=[0];bouche.morphTargetDictionary={sourire:0}}
  tete.add(haut,bas,...yeux,...sourcils,bouche);
  let graine=tete.id*7919%2147483647||1;const des=()=>(graine=graine*48271%2147483647)/2147483647;
  const V={humeur:'neutre',e:null,clin:des()*3+.6,rx:0,ry:0,vx:0,vy:0,change:des()*2,
    /* h : une humeur ; regard : [x, y] de -1 à 1, sinon les yeux se promènent tout seuls */
    vit(dt,h='neutre',regard){const c=HUMEURS[h]||HUMEURS.neutre;if(!V.e)V.e=c.slice();const k=dt>0?1-Math.exp(-dt*(h==="mal"||h==="surpris"?40:16)):1;for(let q=0;q<6;q++)V.e[q]+=(c[q]-V.e[q])*k;V.humeur=h;
      V.clin-=dt;if(V.clin<-.16)V.clin=des()<.18?.12:1.4+des()*3.4;const f=V.clin<0?Math.sin(Math.min(1,-V.clin/.16)*Math.PI):0;
      if(regard){V.vx=regard[0];V.vy=regard[1]}else if((V.change-=dt)<0){V.change=.7+des()*2.4;const r=des()<.45;V.vx=r?0:des()*1.8-.9;V.vy=r?0:des()*1-.5}
      const g=1-Math.exp(-dt*26);V.rx+=(V.vx-V.rx)*g;V.ry+=(V.vy-V.ry)*g;V.place(f)},
    place(f=0){const[a,b,l,z,m,s]=V.e;haut.rotation.x=Math.max(a,f)*1.66;bas.rotation.x=-Math.max(b,f*.9)*.85;yeux.forEach(y=>{y.rotation.set(-V.ry*.38,V.rx*.5,0);y.visible=Math.max(a,f)<.72});
      sourcils.forEach((q,k)=>{const c=k*2-1;q.position.y=.6+l*.1-Math.max(0,z)*.02;q.position.x=c*(.16-Math.max(0,z)*.018);q.rotation.z=c*z*.55});
      bouche.scale.set(1+s*.1-Math.max(0,m)*.1,1+m*.75,1);bouche.position.y=-.035-Math.max(0,m)*.05;bouche.morphTargetInfluences[0]=s}};
  V.e=HUMEURS.neutre.slice();V.place();return V}
function creePerso(ks){
  const P=SKINS[ks],i=P.coupe??9,peau=P.peau,poil=P.poil,poil2=melange(poil,'#d9a066',.22),mat=matiere({vertexColors:true},null),o={mat,trait:TRAIT},fonce=nuance(peau,.72),rose=melange(peau,'#d8452e',.32),noir=P.noir||poil,F=P.F||[nuance(peau,.95),nuance(peau,.75),peau];
  const nez=P.nez||melange(peau,'#e2492a',.5);for(const c of[peau,fonce,rose,nez,nuance(peau,.68)])GENRES.set(c,2);
  const racine=new T.Group(),corps=new T.Group(),echelle=new T.Group();racine.add(echelle);echelle.add(corps);echelle.scale.setScalar(2.5/(2.5+JAMBES)); // plus de jambes, même taille totale
  const t0=[M(tour(TORSE,34),peau),M(boyau([[0,1.6,.02],[0,1.72,.05],[0,1.86,.08]],[.2,.15,.16],12,2),peau),M(boule(.032,8,6),rose,[-.36,1.27,.3],[0,0,0],[1,1,.5]),M(boule(.032,8,6),rose,[.36,1.27,.3],[0,0,0],[1,1,.5]),M(boule(.03,8,6),fonce,[0,.86,.24],[0,0,0],[1,1.2,.4])];
  corps.add(pose(t0,o));
  /* le slip, avec son élastique */
  const ms=matiere({map:texSlip(ks),roughness:.75},0),gs=new T.CylinderGeometry(.285,.305,.33,26,4);gs.rotateY(Math.PI);{const p=gs.attributes.position;for(let q=0;q<p.count;q++){const y=p.getY(q),k=1+.05*Math.cos(y*9);p.setX(q,p.getX(q)*k);p.setZ(q,p.getZ(q)*k)}gs.computeVertexNormals()}
  const slip=new T.Mesh(gs,ms);slip.scale.z=.86;slip.position.y=.54;slip.castShadow=true;corps.add(slip);
  const bordS=P.bord;corps.add(pose([M(new T.TorusGeometry(.288,.024,7,26),bordS,[0,.7,0],[Math.PI/2,0,0],[1,.86,1]),...[-1,1].map(s=>M(new T.TorusGeometry(.115,.022,6,16),bordS,[s*.145,.385,0],[Math.PI/2,0,0]))],o));
  /* la peau de bête, nouée sur une épaule */
  const coupe=x=>1.13+x*.6, peauBete=()=>{const g=tour(TORSE.slice(1,12).map(([y,w,d])=>[y,w*1.035+.014,d*1.08+.014]),44).toNonIndexed(),p=g.attributes.position,k=[];for(let q=0;q<p.count;q+=3){const x=(p.getX(q)+p.getX(q+1)+p.getX(q+2))/3,y=(p.getY(q)+p.getY(q+1)+p.getY(q+2))/3;if(y<coupe(x)-.02)for(let r=0;r<3;r++)k.push(p.getX(q+r),p.getY(q+r),p.getZ(q+r))}
    const n=new T.BufferGeometry(),f=new Float32Array(k.length/3*2);n.setAttribute('position',new T.BufferAttribute(new Float32Array(k),3));for(let q=0;q<k.length/3;q++){f[q*2]=k[q*3]*1.2;f[q*2+1]=.55-k[q*3+1]*.3}n.setAttribute('uv',new T.BufferAttribute(f,2));n.computeVertexNormals();const l=[M(G(3,n),F[1])];
    const sur=(x,y,f,dir,long,ray,c,ch=.12)=>{const[w,d]=largeur(y);if(Math.abs(x)>w*.99)return;const z=f*Math.sqrt(Math.max(0,1-(x/w)**2))*d*1.08;l.push(meche(c,[x*1.04,y,z],[dir[0],dir[1],f*dir[2]],long,ray,ch,.32,4))};
    for(const f of[1,-1]){for(let r=0;r<4;r++)for(let q=0;q<17;q++){const x=-.44+(q+(r%2)*.5)/16*1.3,y=Math.min(1.5,coupe(x))-.0-r*.115;if(y<.8)continue;sur(x,y,f,[-.08-x*.32,-1,.12],.27,.062,F[(q+r*2)%3])}
      for(let q=0;q<13;q++){const x=(q/12-.5)*.52;sur(x,.8,f,[x*.5,-1,.22],.2+(q%3)*.035,.05,F[q%3],.05)}}
    for(let q=0;q<9;q++)l.push(meche(F[q%3],[.5+q*.04,1.53-q*.004,(q-4)*.05],[-.7,.15,(q-4)*.12],.26,.06,.35,.4,4));touffePeau(l,F,1);return l};
  if(!P.nu)corps.add(pose(peauBete(),o));
  /* tête : yeux exorbités collés, nez énorme, dents en vrac */
  const tete=new T.Group();tete.position.set(0,1.62,.1);corps.add(tete);
  const t=[M(boule(.33,22,16),peau,[0,.3,0],[0,0,0],[1,1.14,.98]),M(boule(.25,16,11),peau,[0,.1,.06],[0,0,0],[1.1,.88,1.02]),
    ...(P.sansNez?[]:[M(boyau([[.01,.37,.24],[.025,.32,.42],[.05,.23,.62],[.07,.14,.8],[.075,.11,.86]],[.095,.125,.165,.12,.01],16,3),nez)]),M(boule(.12,12,8),rose,[-.21,.17,.2],[0,0,0],[1,.8,.7]),M(boule(.12,12,8),rose,[.23,.17,.2],[0,0,0],[1,.8,.7])];
  for(const s of[-1,1])t.push(M(boule(.125,16,12),peau,[s*.355,.26,-.02],[0,s*.55,0],[.42,1.15,.95]),M(new T.TorusGeometry(.082,.026,6,12),peau,[s*.392,.27,.01],[0,s*(Math.PI/2+.5),0],[1,1.2,1]),M(boule(.065,10,8),rose,[s*.375,.25,.015],[0,s*.5,0],[.5,1.1,.9]));
  const v=[],bouche=[M(boule(.165,18,11),'#4a1512',[-.01,0,0],[.12,0,0],[1.2,.58,.85]),M(boule(.09,12,8),'#c2473f',[0,-.055,.065],[.1,0,0],[1.1,.4,.8])],haut=[],bas=[],pupille=[],sourcil=[[],[]];
  for(const s of[-1,1]){v.push(M(boule(.158,20,14),'#fffdf6',[s*.138,.45,.25]));pupille.push([M(boule(.047,12,8),'#120b09',[-s*.033,.005,.147],[0,0,0],[1,1,.45]),M(boule(.013,6,5),'#ffffff',[-s*.033+.017,.024,.169])]);
    haut.push(M(new T.SphereGeometry(.17,18,7,0,6.2832,0,1.25),peau,[s*.138,0,0],[-.65,0,s*-.1]));bas.push(M(new T.SphereGeometry(.17,18,5,0,6.2832,2.35,.79),rose,[s*.138,0,0],[.16,0,0]))}
  const dent=(x,y,z,w,h,a,b,c='#f6e9c4',l=v)=>l.push(M(boyau([[0,h/2,0],[0,0,0],[0,-h/2,0]],[w*.46,w*.52,w*.42],7,2,.55,6),c,[x,y,z],[0,a,b]),M(boule(w*.42,8,6),c,[x,y-h/2,z],[0,a,b],[1,.4,.55]));dent(-.12,-.0,.31,.09,.11,-.3,.12);dent(-.02,.01,.345,.095,.085,0,-.06);dent(.09,-.0,.325,.075,.12,.25,.05,'#ecdba6');dent(.03,-.085,.12,.07,.07,0,.1,'#ecdba6',bouche);
  for(const s of[-1,1])for(let k=0;k<13;k++)sourcil[(s+1)/2].push(meche(k%3?noir:nuance(noir,1.5),[s*(-.125+k*.021),Math.sin(k*.35)*.03-(k%2)*.02,-k*.008],[s*.95,.42-k*.03,.25],.15,.026,.25,.7,4));
  const crane=(r,ouvre,p=[0,.33,-.04],inc=-.3)=>M(G(3,new T.SphereGeometry(r,22,12,0,7,0,ouvre)),nuance(poil,.75),p,[inc,0,0]);
  /* les longs poils fous qui partent dans tous les sens */
  const folles=(n,l=.5)=>{n=0;for(let k=0;k<n;k++){const a=k/n*6.28+.4,x=Math.cos(a),z=Math.sin(a);t.push(meche(noir,[x*.07,.68,z*.07-.05],[x*.75,1.15,z*.75],l*(.8+bruitR(k+i)*.5),.0125,.62,1,4))}};
  /* des mèches plantées sur tout le crâne, couchées vers l'arrière et le bas */
  const tignasse=(n,l,r,ch,devant=.12,bas_=.25,fz=1)=>{for(let k=0;k<n;k++){const h=1-(k+.5)/n*(1-bas_),a=k*2.39996,q=Math.sqrt(1-h*h*.98),x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>devant&&h<.86)continue;t.push(meche([poil,poil2,nuance(poil,.8)][k%3],[x*.33,.33+h*.36,z*.33-.04],[x*1.1,h*.9*fz+.15,z*1.1-.35],l*(.75+bruitR(k)*.5),r,ch,.45,4))}};
  if(i===0){ // Zozo : cheveux courts en épis, lunettes
    t.push(crane(.35,1.35));tignasse(110,.24,.052,.22,.14,.2,1.25);folles(8,.42);
    for(let k=0;k<40;k++){const a=(k/39-.5)*3.6;t.push(meche(noir,[Math.sin(a)*.28,-.04-(k%4)*.035+Math.abs(a)*.05,Math.cos(a)*.25+.04],[Math.sin(a)*.6,-.5,Math.cos(a)*.6],.05,.006,.2,1,3))}}
  if(P.lunettes){for(const s of[-1,1])v.push(M(new T.TorusGeometry(.18,.021,9,30),'#1b1b22',[s*.183,.45,.415],[0,s*.12,0]),M(boyau([[s*.35,.47,.4],[s*.385,.45,.2],[s*.37,.38,-.04]],[.016,.016,.014],7,3),'#1b1b22'));v.push(M(boyau([[-.03,.47,.425],[0,.49,.43],[.03,.47,.425]],[.017,.017,.017],7,2),'#1b1b22'))}
  if(i===1){ // Joe : longs cheveux frisés, bouc
    t.push(crane(.36,1.45));for(let k=0;k<64;k++){const n=k%16,l=k/16|0,a=n/15*4.1-.48,q=.34+bruitR(k)*.05,x=Math.cos(a),z=-Math.sin(a),y0=.66-l*.13,H=.62-l*.06,W2=.045,pts=[];for(let u=0;u<=9;u++){const w=u*1.55+k;pts.push([x*(q+u*.016)+Math.cos(w)*W2,y0-u/9*H+(u<2?.03*u:0),z*(q+u*.012)*.95-.02+Math.sin(w)*W2])}t.push(M(boyau(pts,[.055,.06,.062,.06,.058,.055,.05,.045,.036,.004],5,1,1,3),[poil,poil2,nuance(poil,.82)][k%3],undefined,undefined,1,3))}
    for(let k=0;k<34;k++){const a=k*2.4,r=Math.sqrt(k/34)*.29,x=Math.cos(a)*r,z=Math.sin(a)*r-.05,p=[];for(let u=0;u<6;u++)p.push([x*(1+u*.14)+Math.cos(u*1.9+k)*.05,.72-r*.35+Math.sin(u*.75)*.07,z*(1+u*.14)+Math.sin(u*1.9+k)*.05]);t.push(M(boyau(p,[.05,.055,.055,.05,.04,.004],5,1,1,3),k%2?poil:poil2,undefined,undefined,1,3))}
    for(let k=0;k<17;k++){const a=(k-8)*.018;t.push(meche(k%2?noir:poil2,[a*1.3,-.13+(k%3)*.02,.235-Math.abs(a)*.3],[a*3,-1,.32],.34-Math.abs(a)*1.1,.028,.02,.7,4))}for(const s of[-1,1])for(let k=0;k<5;k++)t.push(meche(noir,[s*.03,.065,.34-k*.006],[s,-.12-k*.12,.05],.16,.017,.3,.7,4))}
  const barbe=()=>{t.push(M(G(3,boule(.27,18,12)),nuance(poil,.7),[0,-.05,.04],[0,0,0],[1.08,.82,.95]));for(let r=0;r<5;r++)for(let k=0;k<19;k++){const a=((k+(r%2)*.5)/18-.5)*3.7,q=.285-r*.012,x=Math.sin(a)*q,z=Math.cos(a)*q*.9+.03;if(r===0&&Math.abs(a)<.75)continue;t.push(meche([poil,poil2,nuance(poil,.78)][(k+r)%3],[x*1.08,.13-r*.075-Math.cos(a)*.05,z],[x*1.3,-1,z*.95],(.3+r*.055)*(1-Math.abs(a)*.13),.052,.06,.42,4))}
    for(const s of[-1,1])for(let k=0;k<9;k++)t.push(meche(k%2?poil:poil2,[s*(.02+k*.008),.085-k*.006,.33-k*.006],[s,-.15-k*.13,.12],.27,.028,.32,.6,4))};
  if(i===2){ // Théo : chignon, grosse barbe
    t.push(crane(.36,1.35));for(let k=0;k<44;k++){const a=k/43*4.2-.53,x=Math.cos(a),z=-Math.sin(a);t.push(M(boyau([[x*.335,.36-(k%2)*.08,z*.33-.02],[x*.31,.58,z*.31-.05],[x*.13,.74,z*.13-.11]],[.034,.04,.02],5,2,.6,3),[poil,poil2,nuance(poil,.82)][k%3],undefined,undefined,1,3))}for(let k=0;k<13;k++){const x=(k/12-.5)*.5;t.push(M(boyau([[x,.61-x*x*.6,.2],[x*.8,.71-x*x*.5,.06],[x*.25,.75,-.1]],[.03,.036,.018],5,2,.6,3),k%2?poil:poil2,undefined,undefined,1,3))}
    for(let k=0;k<13;k++){const a=k/13*6.28,p=[];for(let u=0;u<=6;u++){const w=u/6*3.0;p.push([Math.cos(a+u*.16)*Math.sin(w)*.17,.86-Math.cos(w)*.12,Math.sin(a+u*.16)*Math.sin(w)*.17-.12])}t.push(M(boyau(p,[.02,.045,.055,.058,.055,.04,.01],5,1,1,3),k%2?poil:poil2,undefined,undefined,1,3))}t.push(M(new T.TorusGeometry(.1,.035,8,20),'#ffe11f',[0,.735,-.115],[Math.PI/2-.15,0,0]));folles(7,.4)}
  if(P.barbe)barbe();
  if(i===3){ // Semos : iroquoise, anneau dans le nez
    t.push(M(new T.SphereGeometry(.337,22,12,0,7,0,1.25),nuance(peau,.68),[0,.32,-.03],[-.28,0,0]));for(let k=0;k<70;k++){const u=k%14,a=-.8+u*.235,s=(k/14|0)-2;t.push(meche(['#e0261b','#ff5a24','#b3140f','#ff8a2c'][k%4],[s*.022,.32+Math.cos(a)*.34,-Math.sin(a)*.33-.02],[s*.11,Math.cos(a),-Math.sin(a)-.14],.5+bruitR(k)*.12-Math.abs(u-6)*.012,.05,-.02,.5,4))}
    v.push(M(new T.TorusGeometry(.075,.016,8,20),'#ffd23c',[.075,.02,.72],[.35,0,0]),...[0,1,2].map(k=>M(new T.TorusGeometry(.04,.012,6,14),'#ffd23c',[.41,.15+k*.09,.03],[0,1.3,0])));
    for(let k=0;k<30;k++)t.push(meche('#2b1c18',[(bruitR(k)-.5)*.42,-.1-(k%3)*.025,.25-Math.abs(bruitR(k)-.5)*.22],[(bruitR(k)-.5)*.6,-1,.5],.09,.009,.1,1,3))}
  const cp=[];P.acc?.(t,v,cp);if(cp.length)corps.add(pose(cp,o));
  tete.add(pose(t,o),pose(v,{mat,trait:null}));const visage=creeVisage(tete,{haut,bas,pupille,sourcil,bouche},o);
  /* membres d'un seul tenant : bras, mains en pince, jambes maigres, grands pieds */
  const bras=s=>{const l=[M(boyau([[-s*.08,.03,0],[s*.02,-.02,0],[s*.045,-.26,-.01],[s*.03,-.5,-.01],[s*.035,-.72,.04],[s*.02,-.95,.1],[s*.015,-1.03,.11]],[.11,.135,.088,.07,.088,.07,.085],11,3),peau),M(boule(.135,12,9),peau,[s*.015,-1.1,.12],[.1,0,0],[.74,1.05,1.12])];
    for(let k=0;k<4;k++){const z=.12+(k-1.5)*.074,e=k===0||k===3?.9:1;l.push(M(boyau([[s*.03,-1.12,z],[s*.055,-1.24*1,z+.005],[s*.03,-1.33*(e*.02+.98),z+.012],[-s*.045,-1.375*(e*.02+.98),z+.018],[-s*.1,-1.345,z+.02],[-s*.115,-1.325,z+.02]],[.056,.056,.053,.05,.042,.006],7,2),peau))}
    l.push(M(boyau([[-s*.01,-1.02,.19],[-s*.075,-1.05,.27],[-s*.125,-1.14,.29],[-s*.14,-1.22,.265],[-s*.14,-1.245,.26]],[.055,.055,.052,.044,.006],7,2),peau));
const b=membre(l,o,-.5,-.01,.13);b.position.set(s*.82,1.43,0);corps.add(b);return b};
  const jambe=s=>{const l=[M(boyau([[0,.02,0],[s*.01,-.14,.01],[0,-.2,.015],[s*.005,-.33,-.005],[0,-.4,.0]],[.095,.072,.077,.056,.075],10,3),peau),M(boyau([[0,-.385,-.09],[s*.005,-.375,-.0],[s*.02,-.39,.13],[s*.035,-.405,.25],[s*.035,-.41,.3]],[.03,.078,.082,.075,.02],10,2,.8),peau)];for(let k=0;k<4;k++)l.push(M(boule(.06-k*.007,8,6),peau,[s*(-.025+k*.055)+s*.0,-.415,.315-k*k*.007],[0,0,0],[.85,.78,1.15]),M(boule(.028-k*.003,6,4),rose,[s*(-.025+k*.055),-.392,.352-k*k*.007],[.5,0,0],[.9,.35,.9]));
if(JAMBES)for(const g of l){const p=g.attributes.position;for(let q=0;q<p.count;q++){const y=p.getY(q);p.setY(q,y-JAMBES*Math.min(1,Math.max(0,-y/.36)))}g.computeVertexNormals()}const b=membre(l,o,-.2-JAMBES*.55,.012,.075+JAMBES*.12);b.position.set(s*.14,.46+JAMBES,0);corps.add(b);return b};
  const bg=bras(-1),bd=bras(1),jg=jambe(-1),jd=jambe(1);
  const main=new T.Group();main.position.set(-.03,-.73,.14);bd.pli.add(main);
  /* ce qu'on gagne avec l'évolution : dents, deuxième épaule de fourrure, ceinture, plastron d'os, puis la grosse chaîne */
  const epaule=[];touffePeau(epaule,F,-1);
  const tenues=[
    [1,[M(new T.TorusGeometry(.3,.013,6,30),'#6a3a1c',[0,1.6,.05],[Math.PI/2+.25,0,0],[1.15,.95,1]),...Array.from({length:11},(_,k)=>{const a=(k-5)*.27;return meche(OS,[Math.sin(a)*.35,1.6-Math.cos(a)*.08,Math.cos(a)*.3+.04],[Math.sin(a)*.3,-1,.45],k%2?.2:.14,.038,0,.8,6)})]],
    [3,epaule],
    [5,[M(new T.TorusGeometry(.29,.052,9,30),'#6a3a1c',[0,.79,0],[Math.PI/2,0,0],[1,.85,1.1],4),...[[-.085,0,.03,.15],[.085,0,.03,.15],[0,.065,.2,.03],[0,-.065,.2,.03]].map(([x,y,w,h])=>M(boite(w,h,.035),'#d9a24a',[x,.79+y,.29])),M(boite(.1,.022,.03),'#f0c469',[-.03,.79,.305])]],
    [7,[...Array.from({length:5},(_,k)=>[-1,1].map(s=>M(boyau([[s*.02,1.42-k*.095,.34],[s*(.16-k*.012),1.4-k*.095,.345],[s*(.3-k*.035),1.45-k*.09,.3]],[.028,.034,.02],8,3,.8,6),OS))).flat(),M(boyau([[0,1.46,.335],[0,1.24,.345],[0,1.0,.31]],[.022,.024,.018],7,3),'#6a3a1c')]],
    [9,[...Array.from({length:22},(_,k)=>{const a=k/22*6.28;return M(new T.TorusGeometry(.045,.017,6,12),'#ffcb2e',[Math.cos(a)*.33,1.44+Math.sin(a)*.0-Math.max(0,Math.sin(a))*.18,Math.sin(a)*.3+.06],[k%2?1.57:0,a,0])}),M(tube(.15,.15,.05,26),'#ffcb2e',[0,1.13,.43],[Math.PI/2-.2,0,0]),M(caillasse(.07,2),'#e9eef2',[0,1.13,.47])]]];
  const pieces=tenues.map(([n,l])=>{const m=pose(l,o);m.visible=false;corps.add(m);return[n,m]});
  const lunettes=pose([M(boite(.31,.2,.05),'#0d0d12',[-.175,.45,.43]),M(boite(.31,.2,.05),'#0d0d12',[.175,.45,.43]),M(boite(.1,.04,.05),'#0d0d12',[0,.51,.43]),...[-1,1].map(s=>M(boite(.02,.05,.42),'#0d0d12',[s*.345,.49,.23]))],o);lunettes.visible=false;tete.add(lunettes);pieces.push([9,lunettes]);
  if(JAMBES){const buste=new T.Group();buste.position.y=JAMBES;for(const q of corps.children.slice())if(q!==jg&&q!==jd)buste.add(q);corps.add(buste)}
  racine.traverse(q=>q.receiveShadow=true);racine.scale.setScalar(1.12);
  return{racine,corps,tete,visage,bg,bd,jg,jd,main,cg:bg.pli,cd:bd.pli,gg:jg.pli,gd:jd.pli,mat,ms,armeNom:'',
    tient(n){if(this.armeNom===n)return;this.armeNom=n;main.clear();if(n)main.add(objet(n))},
    evolue(niv,sur=10){const q=(niv-1)/Math.max(1,sur-1)*9+1;for(const[n,m]of pieces)m.visible=q>n;this.courbe=.28*(1-(q-1)/9)}, courbe:.28,
    teinte(c,f){mat.emissive.set(c);mat.emissiveIntensity=f;ms.emissive.set(c);ms.emissiveIntensity=f}}}

/* le pantin d'entraînement, en paille */
function creePantin(){const P='#e3bd5c',P2='#c79a3c',l=[M(tube(.07,.09,1,8),BOIS2,[0,.4,0]),M(tour([[.6,.18,.16],[.8,.3,.24],[1.2,.46,.3],[1.45,.4,.27],[1.56,.12,.1],[1.58,.01,.01]],14),P),M(boule(.27,12,9),P,[0,1.8,0]),M(tube(.05,.05,1.7,6),BOIS2,[0,1.32,0],[0,0,Math.PI/2])];
  for(let k=0;k<14;k++){const a=k/14*6.28;l.push(pic(k%2?P:P2,[Math.cos(a)*.22,.66,Math.sin(a)*.18],[Math.cos(a)*.5,-1,Math.sin(a)*.5],.3,.06))}for(const s of[-1,1])for(let k=0;k<6;k++)l.push(pic(k%2?P:P2,[s*.78,1.32,0],[s,Math.cos(k)*.5,Math.sin(k)*.5],.26,.05));
  for(let k=0;k<4;k++)l.push(M(new T.TorusGeometry([.35,.4,.3,.16][k],.022,5,14),LIEN,[0,[.95,1.1,.82,1.58][k],0],[Math.PI/2,0,0],[1,.72,1]));
  for(const s of[-1,1])for(const q of[-1,1])l.push(M(boite(.14,.03,.02),'#2a1710',[s*.1,1.85,.265],[0,0,q*.78]));l.push(M(boite(.22,.03,.02),'#2a1710',[0,1.69,.25]));const m=pose(l,{trait:TRAIT_FIN});m.scale.setScalar(1.1);return m}

/* ---------- les bêtes qui traversent ---------- */
function creeBete(type){const g=new T.Group(),pattes=[];const patte=(x,z,h,r,c)=>{const p=new T.Group();p.position.set(x,h,z);p.add(pose([M(tube(r,r*1.1,h,8),c,[0,-h/2,0])]));g.add(p);pattes.push(p)};
  if(type==='mammouth'){const c='#7a4526',c2='#5f341c';GENRES.set(c,3);GENRES.set(c2,3);const l=[M(boule(1.15,16,12),c,[0,1.75,-.3],[0,0,0],[.95,.9,1.3]),M(boule(.75),c,[0,2.45,.9]),M(boule(.45),c2,[0,2.98,.75]),M(tube(.24,.2,.8,8),c,[0,1.75,1.6],[.35,0,0]),M(tube(.2,.13,.8,8),c,[0,1.1,1.65],[-.25,0,0])];
    for(let k=0;k<170;k++){const h=1-(k+.5)/170*1.5,a=k*2.4,q=Math.sqrt(Math.max(0,1-h*h)),x=Math.cos(a)*q,z=Math.sin(a)*q;l.push(meche([c,c2,'#96582f'][k%3],[x*1.08,1.75+h*1.02,z*1.46-.3],[x,-.35,z-.35],.5,.1,.5,.4,4))}for(let k=0;k<46;k++){const a=k*2.4,h=1-k/46,q=Math.sqrt(1-h*h);l.push(meche(k%2?c2:'#96582f',[Math.cos(a)*q*.4,2.98+h*.42,.75+Math.sin(a)*q*.4],[Math.cos(a)*q,.35,Math.sin(a)*q+.2],.5,.08,.6,.45,4))}
    for(let k=0;k<16;k++){const a=k/16*6.28;l.push(M(cone(.2,.7,5),c2,[Math.cos(a)*1,1.1,Math.sin(a)*1.35-.3],[Math.PI,0,0]))}
    for(const s of[-1,1])l.push(M(new T.TorusGeometry(.75,.11,7,12,2.3),OS,[s*.42,1.75,1.45],[0,s*Math.PI/2-s*.25+(s>0?Math.PI:Math.PI)*0,s>0?2.9:2.9]),M(boule(.35),c2,[s*.75,2.4,.75],[0,0,0],[.35,1,.8]),M(boule(.08,8,6),'#160c08',[s*.38,2.6,1.5]));
    g.add(pose(l));for(const x of[-.55,.55])for(const z of[-1.1,.5])patte(x,z,.95,.27,c2)}
  else{const c='#4d3a33';GENRES.set(c,3);const l=[M(boule(.5),c,[0,.62,0],[0,0,0],[.8,.85,1.3]),M(boule(.34),c,[0,.62,.65]),M(tube(.14,.18,.25,8),'#c98a7a',[0,.55,.98],[Math.PI/2,0,0])];
    for(let k=0;k<80;k++){const h=1-(k+.5)/80*1.3,a=k*2.4,q=Math.sqrt(Math.max(0,1-h*h)),x=Math.cos(a)*q,z=Math.sin(a)*q;l.push(meche([c,'#33251f','#6a5145'][k%3],[x*.39,.62+h*.42,z*.63],[x,.15,z-.7],.24,.045,.4,.45,4))}for(let k=0;k<6;k++)l.push(M(cone(.1,.32,4),'#241a17',[0,1.08-Math.abs(k-2.5)*.04,.45-k*.2],[-.4,0,0]));for(const s of[-1,1])l.push(M(cone(.06,.24,5),OS,[s*.17,.62,.95],[-.3,0,0]),M(cone(.1,.2,4),c,[s*.2,.95,.55]),M(boule(.05,6,5),'#ff4a2a',[s*.16,.74,.9]));
    g.add(pose(l));for(const x of[-.22,.22])for(const z of[-.35,.35])patte(x,z,.35,.08,'#2c201c')}
  g.pattes=pattes;return g}
