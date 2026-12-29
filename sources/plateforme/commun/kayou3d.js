/* KAYOU3D : les matières, les personnages, les bêtes, le décor et la lumière de Kayou, pour les autres jeux.
   Fabriqué par atelier/assembler.py : ne pas modifier ici. Se charge après three.js et ne crée qu'un seul nom global, Kayou3D. Mode d'emploi : LISEZMOI.md */
const Kayou3D=(()=>{'use strict';
const T=THREE;
/* LES MATIÈRES : une seule matière 3D, qui change selon le « genre » de chaque morceau.
   0 lisse, 1 roche, 2 peau, 3 poils et fourrure, 4 bois, 5 pierre taillée, 6 os, 7 sable. Le détail est calculé sur la carte graphique, sans image. */

const DETAIL=.42, detail={value:DETAIL}, BRUIT_GLSL=`
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.15;}
`;
function matiere(o={},fixe=null){const m=new T.MeshStandardMaterial({roughness:.86,metalness:0,...o});m.onBeforeCompile=s=>{s.uniforms.uDetail=detail;
    s.vertexShader=(fixe===null?'attribute float genre;attribute vec3 lisse;attribute vec2 fil;':'')+'varying float vG;varying vec3 vPo;varying vec3 vNo;varying vec3 vLi;varying vec2 vFi;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ${fixe===null?'vG=genre;vPo=position;vNo=normal;vLi=lisse;vFi=fil;':`vG=${fixe.toFixed(1)};vPo=(modelMatrix*vec4(position,1.)).xyz;vNo=normal;vLi=normal;vFi=vec2(0.);`}`);
    s.fragmentShader='uniform float uDetail;varying float vG;varying vec3 vPo;varying vec3 vNo;varying vec3 vLi;varying vec2 vFi;float hD=0.;float rD=0.;\n'+BRUIT_GLSL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(uDetail>.01){vec3 c=diffuseColor.rgb,p=vPo;float g=vG+.5;float haut=clamp(normalize(vNo).y,0.,1.);
        float arete=clamp((1.-dot(normalize(vNo),normalize(vLi+1e-5)))*1.6,0.,1.);
        if(g<1.){c*=.95+.1*n3(p*9.);}
        else if(g<2.){ /* roche : couches de grès, fissures, arêtes claires, base sombre et mousse */
          float b=fb(p*1.15),q=fb(p*3.7+11.),st=n3(vec3(p.x*.35,p.y*4.6+b*1.6,p.z*.35)),f=n3(p*vec3(1.25,.62,1.25)+b*1.5),fi=(1.-smoothstep(0.,.045,abs(f-.5)))*(1.-haut*.7);
          float gr=n3(p*17.);c*=mix(.74,1.2,b);c*=mix(1.,mix(.8,1.12,st),1.-haut);c*=.86+.28*q;c=mix(c,c*vec3(.38,.3,.3),fi*.75);c*=.93+.13*gr;
          c=mix(c,c*1.35+vec3(.07,.05,.02),arete*.6);c*=mix(.58,1.,smoothstep(-.05,1.,p.y+b*.35));c=mix(c,c*vec3(1.09,1.02,.88),haut);
          hD=q*.05+st*.03*(1.-haut)-fi*.06+gr*.008;rD=.04;}
        else if(g<3.){ /* peau */
          float a=fb(p*3.1),b=n3(p*30.),t=n3(p*7.);c=mix(c,c*vec3(1.1,.8,.72),smoothstep(.45,.8,a)*.55);c*=.94+.09*t;c*=.97+.05*b;hD=b*.0035+t*.004;rD=-.28;}
        else if(g<4.){ /* poils : des mèches dans le sens de la longueur, sombres à la racine */
          float a=n3(vec3(vFi.x*34.,vFi.y*2.4,vG*3.+p.x)),b=n3(vec3(vFi.x*78.,vFi.y*5.,p.z*2.));c*=.52+.62*a+.28*b;c*=mix(.72,1.22,vFi.y);hD=a*.02+b*.01;rD=-.2;}
        else if(g<5.){ /* bois */
          float a=n3(vec3(vFi.x*22.,vFi.y*2.6,3.)+n3(p*4.)*1.5),b=n3(vec3(vFi.x*60.,vFi.y*6.,p.x));c*=.68+.42*a+.18*b;hD=a*.014+b*.006;}
        else if(g<6.){ /* pierre taillée */
          float a=fb(p*6.),b=n3(p*26.);c*=.78+.4*a;c*=.94+.12*b;c=mix(c,c*1.4+.08,arete*.7);hD=a*.012+b*.004;rD=-.3;}
        else if(g<7.){ /* os */
          float a=fb(p*3.4),b=n3(p*vec3(24.,5.,24.));c=mix(c,c*vec3(.78,.66,.46),smoothstep(.48,.8,a)*.8);c*=.92+.13*b;hD=b*.005+a*.01;rD=-.25;}
        else{ /* sable */
          float a=fb(p*.55),b=n3(p*13.),d=n3(vec3(p.x*1.1+a*3.,0.,p.z*4.4+a*2.));c*=.88+.24*a;c*=.95+.09*b;c*=.96+.08*d;hD=d*.03+b*.007;}
        diffuseColor.rgb=mix(diffuseColor.rgb,c,uDetail);hD*=uDetail;}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rD,.3,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(uDetail>.01){vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);vec3 R1=cross(Y,normal),R2=cross(normal,X);float D=dot(X,R1);vec3 G=sign(D)*(dFdx(hD)*R1+dFdy(hD)*R2);vec3 nn=abs(D)*normal+G*(faceDirection);if(dot(nn,nn)>1e-12)normal=normalize(mix(normal,normalize(nn),.85));}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float bord=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);float gp=vG;vec3 lu=gp>1.5&&gp<2.5?vec3(.42,.13,.06):vec3(.1,.085,.06);totalEmissiveRadiance+=lu*bord*(.35+.65*diffuseColor.rgb);}`)};
  m.customProgramCacheKey=()=>'mat'+fixe;return m}
const toon=(o={})=>matiere(o,o.vertexColors?null:0);

const hasard=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pioche=l=>l[Math.random()*l.length|0];
const borne=(v,a,b)=>v<a?a:v>b?b:v, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ecartAngle=(a,b)=>{let d=(a-b)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
let FIN=1;const cotes=(n,min)=>FIN===1?n:Math.max(min,Math.round(n*FIN));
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
const soude=l=>T.mergeGeometries(l.filter(Boolean));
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
const boule=(r=1,a=14,b=10)=>new T.SphereGeometry(r,cotes(a,6),cotes(b,4)), tube=(h,b,l,n=12)=>new T.CylinderGeometry(h,b,l,cotes(n,4)), cone=(r,h,n=8)=>new T.ConeGeometry(r,h,n), boite=(x,y,z)=>new T.BoxGeometry(x,y,z), pilule=(r,l)=>new T.CapsuleGeometry(r,l,4,10);
/* une pointe qui part de p dans la direction d : mèches, touffes de fourrure, piquants */
function pic(c,p,d,l,r,aplat=1,n=5){const v=new T.Vector3(...d).normalize();return M(G(3,cone(r,l,n)),c,[p[0]+v.x*l*.42,p[1]+v.y*l*.42,p[2]+v.z*l*.42],new T.Quaternion().setFromUnitVectors(Y_,v),[1,1,aplat])}
/* un volume tourné : [hauteur, demi-largeur, demi-profondeur, décalage z] */
function tour(profil,n=22,e=1){n=cotes(n,10);const pos=[],idx=[],pw=v=>Math.sign(v)*Math.abs(v)**e;for(const[y,w,d,z=0]of profil)for(let k=0;k<n;k++){const a=k/n*Math.PI*2;pos.push(pw(Math.cos(a))*w,y,pw(Math.sin(a))*d+z)}
  for(let j=0;j<profil.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setIndex(idx);g.computeVertexNormals();return g}
/* un boyau souple qui suit des points, avec un rayon à chacun : bras, doigts, mèches */
function boyau(pts,ray,n=9,fin=3,aplat=1,gen=0){n=cotes(n,3);fin=cotes(fin,1);const P=[],V=pts.map(p=>new T.Vector3(...p)),m=(pts.length-1)*fin,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  for(let k=0;k<=m;k++){const u=k/fin,i=Math.min(pts.length-2,u|0),t=u-i,q=j=>V[Math.max(0,Math.min(V.length-1,j))],w=j=>ray[Math.max(0,Math.min(ray.length-1,j))];P.push({p:new T.Vector3(...['x','y','z'].map(c=>cr(q(i-1)[c],q(i)[c],q(i+1)[c],q(i+2)[c],t))),r:Math.max(.0015,w(i)+(w(i+1)-w(i))*(t*t*(3-2*t)))})}
  const pos=[],uv=[],idx=[];let N=null;P.forEach((o,k)=>{const d=P[Math.min(m,k+1)].p.clone().sub(P[Math.max(0,k-1)].p).normalize();if(!N)N=Math.abs(d.y)<.9?new T.Vector3(0,1,0):new T.Vector3(0,0,1);N.addScaledVector(d,-N.dot(d)).normalize();const B=new T.Vector3().crossVectors(d,N);
    for(let j=0;j<=n;j++){const a=j/n*6.28318,c=Math.cos(a)*o.r,s=Math.sin(a)*o.r*aplat;pos.push(o.p.x+B.x*c+N.x*s,o.p.y+B.y*c+N.y*s,o.p.z+B.z*c+N.z*s);uv.push(j/n,k/m)}});
  for(let k=0;k<m;k++)for(let j=0;j<n;j++){const a=k*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();
  /* la couture entre le premier et le dernier côté doit rester invisible */
  const q=g.attributes.normal;for(let k=0;k<=m;k++){const a=k*(n+1),b=a+n,x=q.getX(a)+q.getX(b),y=q.getY(a)+q.getY(b),z=q.getZ(a)+q.getZ(b),l=Math.hypot(x,y,z)||1;q.setXYZ(a,x/l,y/l,z/l);q.setXYZ(b,x/l,y/l,z/l)}return G(gen,g)}
/* une mèche courbée : part de p, dans la direction d, et retombe (chute) */
let nMeche=0;function meche(c,p,d,l,r,chute=.5,aplat=.45,n=5){if(FIN<.5){if(++nMeche%2)return null;r*=1.5}const v=new T.Vector3(...d).normalize().multiplyScalar(l),q=t=>[p[0]+v.x*t,p[1]+v.y*t-chute*l*t*t,p[2]+v.z*t];return M(boyau([q(0),q(.33),q(.68),q(1)],[r*.8,r,r*.62,.002],n,1,aplat,3),c,undefined,undefined,1,n===3?3.3:undefined)}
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
function creePerso(ks,opt={}){
  const P=opt.couleur?{...SKINS[ks],nu:0,F:[opt.couleur,nuance(opt.couleur,.62),melange(opt.couleur,'#ffffff',.22)],bord:'#fff3d6'}:SKINS[ks],i=P.coupe??9,peau=P.peau,poil=P.poil,poil2=melange(poil,'#d9a066',.22),mat=matiere({vertexColors:true},null),o={mat,trait:TRAIT},fonce=nuance(peau,.72),rose=melange(peau,'#d8452e',.32),noir=P.noir||poil,F=P.F||[nuance(peau,.95),nuance(peau,.75),peau];
  const nez=P.nez||melange(peau,'#e2492a',.5);for(const c of[peau,fonce,rose,nez,nuance(peau,.68)])GENRES.set(c,2);
  const racine=new T.Group(),corps=new T.Group(),echelle=new T.Group();racine.add(echelle);echelle.add(corps);echelle.scale.setScalar(2.5/(2.5+JAMBES)); // plus de jambes, même taille totale
  const t0=[M(tour(TORSE,34),peau),M(boyau([[0,1.6,.02],[0,1.72,.05],[0,1.86,.08]],[.2,.15,.16],12,2),peau),M(boule(.032,8,6),rose,[-.36,1.27,.3],[0,0,0],[1,1,.5]),M(boule(.032,8,6),rose,[.36,1.27,.3],[0,0,0],[1,1,.5]),M(boule(.03,8,6),fonce,[0,.86,.24],[0,0,0],[1,1.2,.4])];
  corps.add(pose(t0,o));
  /* le slip, avec son élastique */
  const ms=matiere({map:opt.couleur?slipCouleur(opt.couleur,opt.symbole):texSlip(ks),roughness:.75},0),gs=new T.CylinderGeometry(.285,.305,.33,26,4);gs.rotateY(Math.PI);{const p=gs.attributes.position;for(let q=0;q<p.count;q++){const y=p.getY(q),k=1+.05*Math.cos(y*9);p.setX(q,p.getX(q)*k);p.setZ(q,p.getZ(q)*k)}gs.computeVertexNormals()}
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

/* LES SKINS : les quatre copains d'abord, puis tous les autres. Chacun a sa peau, ses poils, son slip et sa drôle de tête.
   coupe : 0 épis, 1 frisé, 2 chignon, 3 iroquoise, rien = chauve. acc ajoute ce qu'on veut sur la tête (t avec trait, v sans trait) et le corps (c). */
const uni=(c,d)=>(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);d?.(g,w,h)};
const pois=(c,n=16,r=13)=>(g,w,h)=>{g.fillStyle=c;for(let i=0;i<n;i++){g.beginPath();g.arc(i*w/n+w/n/2,h*(i%2?.3:.7),r,0,7);g.fill()}};
const raies=(c,n=16)=>(g,w,h)=>{g.fillStyle=c;for(let i=0;i<n;i+=2)g.fillRect(i*w/n,0,w/n,h)};
const rond=(c,x,y,z,r,s=[1,1,1])=>M(boule(r,14,10),c,[x,y,z],[0,0,0],s);
const SKINS=[
 {nom:'Zozo',peau:'#e8ab7c',poil:'#4a2c18',coupe:0,lunettes:1,F:PEAUX_BETE[0],bord:'#2ca821',voix:1.3,tex:SLIPS[0]},
 {nom:'Joe',peau:'#d99a6c',poil:'#6b3a1c',coupe:1,F:PEAUX_BETE[1],bord:'#bf2f7e',voix:1.08,tex:SLIPS[1]},
 {nom:'Théo',peau:'#efb98d',poil:'#a5602a',coupe:2,barbe:1,F:PEAUX_BETE[2],bord:'#2f5cbf',voix:.82,tex:SLIPS[2]},
 {nom:'Semos',peau:'#c98a5e',poil:'#e0261b',noir:'#2b1c18',coupe:3,F:PEAUX_BETE[3],bord:'#e0261b',voix:1.5,tex:SLIPS[3]},
 {nom:'Mamie Silex',peau:'#f0c4a4',poil:'#d9d9e2',coupe:2,lunettes:1,F:['#b98ad0','#8a5ca5','#d9b4ea'],bord:'#ffffff',voix:1.7,forme:[1.08,.86,1.08],slip:uni('#ffd0e4',pois('#e0528f')),
  acc:(t,v,c)=>{for(const s of[-1,1])t.push(rond('#ff8fa8',s*.24,.2,.22,.09));for(let k=0;k<13;k++){const a=(k-6)*.27;c.push(rond('#ffffff',Math.sin(a)*.36,1.58-Math.cos(a)*.09,Math.cos(a)*.31+.05,.05))}}},
 {nom:'Tronik',peau:'#9fb0bd',poil:'#5c6b78',nez:'#ff4a2a',nu:1,bord:'#ffc93c',voix:.6,forme:[1.05,1,1.05],slip:uni('#ffc93c',raies('#24262c')),
  acc:(t,v,c)=>{t.push(M(boite(.74,.36,.62),'#7f919f',[0,.68,-.03]),M(tube(.022,.022,.36,6),'#4c5058',[0,1.02,0]),rond('#ff4a2a',0,1.24,0,.085),M(boite(.5,.1,.12),'#4c5058',[0,-.06,.3]));for(const s of[-1,1])t.push(M(tube(.12,.12,.16,10),'#4c5058',[s*.43,.35,0],[0,0,1.57]));for(let k=0;k<5;k++)v.push(M(boite(.05,.11,.03),'#dfeaf2',[(k-2)*.09,-.06,.37]));c.push(M(boite(.5,.34,.1),'#5c6b78',[0,1.3,.33]));['#ff4a2a','#ffc93c','#3be02c'].forEach((q,k)=>c.push(rond(q,(k-1)*.15,1.3,.4,.05)))}},
 {nom:'Banana',peau:'#ffd93b',poil:'#7a5a1c',nez:'#f0b41c',nu:1,bord:'#7a5a1c',voix:1.4,forme:[.9,1.14,.9],slip:uni('#6fbf3a',pois('#ffffff',10,9)),
  acc:(t,v,c)=>{t.push(M(boyau([[0,.3,-.06],[0,.72,-.08],[.03,1.02,-.03],[.12,1.25,.08]],[.38,.33,.17,.07],14,4),'#ffd93b'),M(tube(.05,.07,.16,7),'#7a5a1c',[.15,1.33,.12],[.4,0,-.4]));for(let k=0;k<5;k++){const a=k*1.257+.6;c.push(M(boyau([[Math.cos(a)*.3,1.62,Math.sin(a)*.2],[Math.cos(a)*.72,1.62,Math.sin(a)*.5],[Math.cos(a)*.92,1.22,Math.sin(a)*.66]],[.13,.16,.02],7,3,.4),k%2?'#ffe873':'#f2c21d'))}}},
 {nom:'Rexy',peau:'#6cc24a',poil:'#e8622a',nez:'#54a336',nu:1,bord:'#ffffff',voix:.7,slip:uni('#ffffff',pois('#ff5fa0',12,15)),
  acc:(t,v,c)=>{for(let k=0;k<5;k++){const a=-.5+k*.5;t.push(pic('#e8622a',[0,.3+Math.cos(a)*.36,-Math.sin(a)*.34],[0,Math.cos(a),-Math.sin(a)],.34,.12,.5))}for(let k=0;k<3;k++)c.push(pic('#e8622a',[0,1.5-k*.25,-.27],[0,.3,-1],.32,.12,.5));c.push(M(boyau([[0,.72,-.2],[0,.55,-.6],[0,.35,-1.0],[0,.5,-1.45]],[.22,.17,.11,.01],10,4),'#6cc24a'));for(const s of[-1,1])t.push(rond('#54a336',s*.1,.17,.84,.03))}},
 {nom:'Zombinet',peau:'#9dbf8a',poil:'#3a4a34',nez:'#7fa56c',F:['#6a6a72','#47474f','#8c8c96'],bord:'#5a2a6a',voix:.75,forme:[.92,1.04,.92],slip:uni('#8a5aa5',raies('#6d4488',10)),
  acc:(t,v)=>{for(let k=0;k<9;k++){const a=k*2.4,r=k?.17:0;t.push(rond(k%2?'#ff9db4':'#f07f9c',Math.cos(a)*r,.68+(k?0:.07),Math.sin(a)*r-.03,.13))}t.push(M(new T.TorusGeometry(.3,.035,6,20),'#7fa56c',[0,.6,-.03],[1.57,0,0]));for(let k=0;k<4;k++)v.push(M(boite(.02,.1,.02),'#24301f',[-.28+k*.055,.17,.24+k*.012],[0,0,.2]));v.push(M(boite(.2,.02,.02),'#24301f',[-.2,.17,.265]))}},
 {nom:'Cosmo',peau:'#f0b890',poil:'#d9742a',coupe:0,nu:1,bord:'#3f7bff',voix:1.2,slip:uni('#1a2352',(g,w,h)=>{g.fillStyle='#ffe11f';for(let i=0;i<22;i++)g.fillRect((i*97)%w,(i*41)%h,9,9)}),
  acc:(t,v,c)=>{t.push(M(new T.TorusGeometry(.5,.085,10,28),'#f4f7ff',[0,-.06,.08],[1.57,0,0]),M(tube(.05,.05,.5,7),'#ff4a2a',[.42,.75,-.1],[0,0,-.4]),rond('#ffe11f',.52,1.0,-.1,.09));c.push(M(boite(.75,.8,.3),'#f4f7ff',[0,1.2,-.42]),M(boite(.5,.28,.08),'#c3cde0',[0,1.25,.36]),rond('#ff4a2a',-.14,1.25,.42,.05),rond('#3be02c',.02,1.25,.42,.05),rond('#ffe11f',.16,1.25,.42,.05));for(const s of[-1,1])c.push(M(tube(.13,.13,.7,10),'#ffb02e',[s*.25,1.1,-.62]),pic('#ff7a1c',[s*.25,.72,-.62],[0,-1,0],.4,.12))}},
 {nom:'Barbe-Os',peau:'#d98f66',poil:'#c4401c',coupe:null,barbe:1,F:['#3f2d5c','#2b1f40','#5f4a80'],bord:'#17141a',voix:.7,slip:uni('#ffffff',raies('#e0261b',14)),
  acc:(t,v)=>{t.push(M(tour([[.6,.42,.38],[.68,.44,.4],[.95,.34,.26],[1.02,.02,.02]],22),'#24202c'),M(tour([[.58,.66,.42],[.62,.7,.46],[.7,.46,.4]],22),'#24202c'),rond('#f6efdc',0,.84,.33,.11),M(boite(.3,.05,.04),'#f6efdc',[0,.72,.41],[0,0,.4]),M(boite(.3,.05,.04),'#f6efdc',[0,.72,.41],[0,0,-.4]));for(const s of[-1,1])v.push(rond('#24202c',s*.045,.85,.43,.028));v.push(rond('#17141a',.14,.45,.37,.13,[1,1,.5]),M(new T.TorusGeometry(.35,.02,6,24),'#17141a',[0,.5,.03],[1.45,.25,0]));t.push(M(new T.TorusGeometry(.07,.018,7,16),'#ffcb2e',[-.42,.12,0]))}},
 {nom:'Paillette',peau:'#ffc2e2',poil:'#ff6ab8',nez:'#ff9ccf',nu:1,bord:'#ffffff',voix:1.8,slip:(g,w,h)=>['#ff4a5a','#ff9a2e','#ffe11f','#3be02c','#3f9bff','#a05aff'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*h/6,w,h/6+1)}),
  acc:(t,v,c)=>{t.push(M(new T.ConeGeometry(.1,.62,9),'#ffd84a',[0,.92,.2],[.35,0,0]));for(let k=0;k<3;k++)t.push(M(new T.TorusGeometry(.085-k*.022,.016,6,14),'#ff9a2e',[0,.76+k*.14,.145+k*.05],[1.9,0,0]));const R=['#ff4a5a','#ff9a2e','#ffe11f','#3be02c','#3f9bff','#a05aff'];for(let k=0;k<18;k++){const a=-.3+(k/18)*2.6,s=(k%3-1)*.07;t.push(meche(R[k%6],[s,.32+Math.cos(a)*.34,-Math.sin(a)*.33],[s*3,Math.cos(a),-Math.sin(a)-.4],.55,.085,.45,.6,5))}for(const s of[-1,1])t.push(pic('#ffc2e2',[s*.24,.6,0],[s*.5,1,0],.32,.09));for(let k=0;k<6;k++)c.push(meche(R[k],[(k-2.5)*.03,.72,-.24],[(k-2.5)*.14,-.1,-1],.95,.07,.6,.7,5))}},
 {nom:'Yéti',peau:'#8fc4e8',poil:'#f4f9ff',nez:'#5f9fd0',coupe:null,barbe:1,F:['#ffffff','#dbe8f4','#f4f9ff'],bord:'#1f55e8',voix:.55,forme:[1.18,1.06,1.12],slip:uni('#2f6fd8',pois('#ffffff',14,8)),
  acc:(t,v,c)=>{for(let k=0;k<60;k++){const h=1-(k+.5)/60*.9,a=k*2.4,q=Math.sqrt(1-h*h),x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.1&&h<.8)continue;t.push(meche(k%2?'#ffffff':'#dbe8f4',[x*.33,.33+h*.36,z*.33-.04],[x,h*.6+.2,z-.2],.34,.08,.5,.5,4))}for(const s of[-1,1])t.push(M(boyau([[s*.26,.6,0],[s*.48,.78,0],[s*.5,1.02,.05]],[.1,.08,.01],8,3),'#d9c9a2'));for(const s of[-1,1])for(let k=0;k<14;k++)c.push(meche(k%2?'#ffffff':'#dbe8f4',[s*(.7+bruitR(k)*.2),1.5-(k%3)*.05,(bruitR(k+9)-.5)*.4],[s*.6,-.6,(bruitR(k+9)-.5)],.4,.08,.5,.5,4))}},
 {nom:'Piquito',peau:'#5da356',poil:'#3f7d3c',nez:'#7cc274',nu:1,bord:'#ff5fa0',voix:1.25,forme:[1,1.08,1],slip:uni('#ff5fa0',raies('#ffb3d4',12)),
  acc:(t,v,c)=>{for(let k=0;k<40;k++){const h=1-(k+.5)/40*1.1,a=k*2.4,q=Math.sqrt(Math.max(0,1-h*h)),x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.2&&h<.75)continue;t.push(pic('#fff3c4',[x*.34,.32+h*.37,z*.33],[x,h,z],.16,.02,1,4))}for(let k=0;k<34;k++){const x=(bruitR(k)-.5)*1.3,y=.95+bruitR(k+50)*.55,f=k%2?1:-1,[w,d]=largeur(y);if(Math.abs(x)>w*.9)continue;c.push(pic('#fff3c4',[x,y,f*d*Math.sqrt(1-(x/w)**2)],[x*.4,.1,f],.17,.02,1,4))}for(let k=0;k<7;k++){const a=k*.9;t.push(rond('#ff5fa0',Math.cos(a)*.15,.76,Math.sin(a)*.15,.11,[1,.6,1]))}t.push(rond('#ffd84a',0,.8,0,.1))}},
 {nom:'Roi Kayou',peau:'#9aa3a8',poil:'#6b7378',nez:'#7c868c',F:['#d02a3a','#9c1a2a','#f0505c'],bord:'#ffcb2e',voix:.65,forme:[1.12,.98,1.1],slip:uni('#ffcb2e',pois('#d02a3a',10,14)),
  acc:(t,v,c)=>{t.push(M(tube(.33,.3,.2,18),'#ffcb2e',[0,.72,-.02]));for(let k=0;k<8;k++){const a=k*.785;t.push(pic('#ffcb2e',[Math.cos(a)*.3,.8,Math.sin(a)*.3-.02],[Math.cos(a)*.2,1,Math.sin(a)*.2],.28,.09),rond(k%2?'#e0261b':'#3f9bff',Math.cos(a)*.33,.72,Math.sin(a)*.33-.02,.045))}for(let k=0;k<6;k++)t.push(M(G5(.13,k+2),['#7c868c','#b9c2c7'],[Math.cos(k*1.1+2.2)*.33,.2+(k%3)*.13,Math.sin(k*1.1+2.6)*.26-.1]))}},
 {nom:'Disco Dédé',peau:'#9c6240',poil:'#24140c',coupe:null,F:['#ff9a2e','#e0701c','#ffc06a'],bord:'#ffffff',voix:.95,slip:uni('#c8ccd8',(g,w,h)=>{const C=['#ffffff','#8f96a8','#ff9ae0','#9ae0ff'];for(let y=0;y<4;y++)for(let x=0;x<16;x++){g.fillStyle=C[(x*3+y*5)%4];g.fillRect(x*32+2,y*32+2,28,28)}}),
  acc:(t,v,c)=>{for(let k=0;k<44;k++){const h=1-(k+.5)/44*1.25,a=k*2.4,q=Math.sqrt(Math.max(0,1-h*h)),x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.35&&h<.55)continue;t.push(M(G(3,boule(.2,8,6)),k%2?'#24140c':'#3a2214',[x*.5,.5+h*.46,z*.46-.1]))}for(const s of[-1,1])v.push(M(new T.TorusGeometry(.17,.035,8,24),'#ff3fa8',[s*.18,.45,.4]),M(new T.CircleGeometry(.16,20),'#ff9ae0',[s*.18,.45,.415]));v.push(M(boite(.08,.04,.04),'#ff3fa8',[0,.47,.41]));for(let k=0;k<12;k++){const a=k/12*3.14;c.push(rond('#ffcb2e',Math.cos(a)*.3,1.5-Math.sin(a)*.3,.33,.04))}}},
 {nom:'Cocotte',peau:'#fff6e4',poil:'#ffffff',sansNez:1,nu:1,bord:'#ffb02e',voix:1.9,forme:[1.06,.94,1.06],slip:uni('#ffb02e',pois('#ffffff',12,14)),
  acc:(t,v,c)=>{for(let k=0;k<4;k++)t.push(rond('#e0261b',0,.74+Math.sin(k)*.05,.2-k*.13,.13,[.6,1.25,1]));t.push(M(new T.ConeGeometry(.15,.44,8),'#ffb02e',[0,.22,.5],[1.65,0,0],[1.1,1,.75]));for(const s of[-1,1])t.push(rond('#e0261b',s*.07,.04,.38,.08,[.8,1.5,.7]));for(const s of[-1,1])for(let k=0;k<7;k++)c.push(meche(k%2?'#ffffff':'#ecdcc0',[s*.75,1.5-k*.06,(k-3)*.07],[s*.8,-.5,(k-3)*.1],.45,.09,.4,.4,5));for(let k=0;k<7;k++)c.push(meche(k%2?'#ffffff':'#ecdcc0',[(k-3)*.05,.78,-.22],[(k-3)*.2,.9,-1],.65,.1,.1,.4,5))}},
 {nom:'Ninjaune',peau:'#f0c08f',poil:'#17141a',F:['#2c2c38','#1c1c26','#44445a'],bord:'#e0261b',voix:1.1,forme:[.92,1,.92],slip:uni('#17141a',(g)=>{g.fillStyle='#ffe11f';for(let i=0;i<8;i++){g.save();g.translate(i*64+32,64);for(let k=0;k<4;k++){g.rotate(1.571);g.beginPath();g.moveTo(-8,0);g.lineTo(0,-28);g.lineTo(8,0);g.fill()}g.restore()}}),
  acc:(t,v)=>{t.push(M(new T.SphereGeometry(.365,24,14),'#ffd21f',[0,.3,-.045],[0,0,0],[1,1.13,.97]),M(new T.TorusGeometry(.345,.05,8,26),'#e0261b',[0,.6,-.03],[1.45,0,0]),M(boite(.14,.13,.12),'#e0261b',[0,.6,-.4]));for(const s of[-1,1])t.push(meche('#e0261b',[s*.03,.58,-.42],[s*.35,.1,-1],.75,.09,.35,.25,5));t.push(M(boite(.4,.13,.05),'#c3d0d8',[0,.65,.3],[-.35,0,0]))}},
 {nom:'Champi',peau:'#fff0d8',poil:'#c98a5e',nez:'#f0c4a0',nu:1,bord:'#ffffff',voix:1.45,forme:[1.04,.88,1.04],slip:uni('#e02f26',pois('#ffffff',9,20)),
  acc:(t)=>{t.push(M(new T.SphereGeometry(.68,26,12,0,6.283,0,1.6),'#e02f26',[0,.5,-.06],[-.12,0,0],[1,.85,1]),M(new T.CircleGeometry(.66,26),'#ffe9cf',[0,.52,-.06],[1.45,0,0]));for(const[x,y,z,r]of[[0,1.06,-.02,.15],[.36,.88,.2,.12],[-.38,.86,.22,.13],[.1,.86,-.52,.14],[-.42,.82,-.32,.1],[.45,.8,-.26,.1],[0,.86,.46,.11]])t.push(rond('#ffffff',x,y,z,r,[1,.7,1]))}},
 {nom:'Zglorb',peau:'#b48aff',poil:'#7a4ad0',nez:'#9a6af0',nu:1,bord:'#3be0c0',voix:2,forme:[.88,1.1,.88],slip:uni('#3be0c0',(g)=>{g.fillStyle='#17141a';for(let i=0;i<6;i++){g.beginPath();g.ellipse(i*85+42,64,24,34,0,0,7);g.fill();g.fillStyle='#ffffff';g.fillRect(i*85+34,44,10,14);g.fillStyle='#17141a'}}),
  acc:(t,v,c)=>{for(const s of[-1,1]){t.push(M(boyau([[s*.15,.6,0],[s*.24,.88,0],[s*.42,1.1,.06]],[.045,.035,.03],7,3),'#9a6af0'),rond('#ffffff',s*.45,1.18,.08,.13));v.push(rond('#120b09',s*.44,1.19,.2,.05))}v.push(rond('#ffffff',0,.7,.23,.12),rond('#120b09',0,.72,.335,.045));for(let k=0;k<9;k++)c.push(rond('#3be0c0',(bruitR(k)-.5)*1,1.0+bruitR(k+20)*.5,.31,.055,[1,1,.5]))}},
];

const texSlip=k=>SKINS[k].tex??=toile(512,128,SKINS[k].slip);

/* LES BÊTES : mammouth, sangliers et dinosaures. L'avant est vers +z, « pattes » liste ce qui marche. */
for(const c of['#6f9440','#4d6f2c','#d8c98a','#c8702f','#8e4520','#f0cf92','#4f83a6','#2f5a78','#d5e2d2','#8a6bb0','#5f4684','#dccbe8'])GENRES.set(c,2);
const patteDe=(g,l,pattes)=>(x,y,z,parts)=>{const p=new T.Group();p.position.set(x,y,z);p.add(pose(parts));g.add(p);pattes.push(p)};
const oeil=(s,x,y,z,r=.2)=>[M(boule(r,14,10),'#fffdf2',[s*x,y,z]),M(boule(r*.42,8,6),'#160c08',[s*(x+r*.45),y+.01,z+r*.75])];
/* tyrannosaure et raptors : même charpente, d'autres couleurs */
function bipede(c,c2,v,plumes){const g=new T.Group(),pattes=[],ajoute=patteDe(g,0,pattes);
  const l=[M(boyau([[0,1.7,-3.5],[0,1.75,-2.2],[0,1.9,-.9],[0,2.05,.1],[0,2.45,.85],[0,3.05,1.25]],[.03,.24,.56,.82,.6,.42],14,4,1.05),c),M(boyau([[0,1.45,-.9],[0,1.45,0],[0,1.95,.95],[0,2.7,1.45]],[.3,.56,.45,.28],12,3),v),
    M(boyau([[0,3.2,1.0],[0,3.4,1.45],[0,3.32,2.1],[0,3.2,2.75],[0,3.15,2.95]],[.3,.56,.46,.36,.1],14,4,.86),c),M(boule(.06,6,5),'#2a1710',[.14,3.45,2.82]),M(boule(.06,6,5),'#2a1710',[-.14,3.45,2.82])];
  for(const s of[-1,1]){l.push(...oeil(s,.42,3.72,1.75,.25),M(boyau([[s*.2,3.92,1.45],[s*.4,3.92,1.65],[s*.44,3.78,1.9]],[.09,.11,.05],7,3),c2));for(let k=0;k<6;k++)l.push(pic('#fff8e6',[s*(.36-k*.045),3.0,1.75+k*.2],[0,-1,.05],.3,.075));
    l.push(M(boyau([[s*.5,2.35,.95],[s*.62,2.05,1.25],[s*.5,1.95,1.6]],[.14,.1,.07],7,3),c),pic(OS,[s*.5,1.95,1.6],[0,-.4,1],.2,.05),pic(OS,[s*.42,1.95,1.58],[-s*.3,-.5,1],.2,.05))}
  for(let k=0;k<15;k++){const u=k/14,z=1.1-u*4.1,y=u<.2?3.25-u*4.2:2.7-(u-.2)*1.15;l.push(pic(plumes||c2,[0,y,z],[0,1,-.55],.55-u*.25,.13,.45))}
  for(let k=0;k<7;k++)for(const s of[-1,1])l.push(M(boule(.2,8,6),c2,[s*(.7-Math.abs(k-2)*.09),2.35-k*.05,.4-k*.42],[0,0,s*.5],[.35,.8,.55]));
  g.add(pose(l,{trait:TRAIT_GROS}));
  const ma=new T.Group();ma.position.set(0,3.05,1.35);const lm=[M(boyau([[0,0,0],[0,-.1,.7],[0,-.03,1.4]],[.3,.27,.12],12,3,.6),c),M(boule(.2,10,8),'#d2505a',[0,.04,.75],[0,0,0],[.9,.4,2.4])];for(const s of[-1,1])for(let k=0;k<5;k++)lm.push(pic('#fff8e6',[s*(.24-k*.03),.05,.5+k*.19],[0,1,0],.24,.065));ma.add(pose(lm,{trait:TRAIT_GROS}));g.add(ma);g.machoire=ma;
  for(const s of[-1,1])ajoute(s*.55,1.85,-.15,[M(boyau([[0,.1,0],[s*.08,-.45,.25],[0,-.95,-.05],[0,-1.4,-.3],[0,-1.72,.05]],[.42,.46,.25,.17,.18],12,3),c),M(boyau([[0,-1.74,-.1],[0,-1.74,.3],[0,-1.78,.6]],[.17,.2,.12],10,2,.7),c),...[-1,0,1].map(k=>pic(OS,[k*.13,-1.76,.62],[k*.2,-.1,1],.26,.075))]);
  g.pattes=pattes;return g}
function creePtero(){const g=new T.Group(),c='#4f83a6',c2='#2f5a78',v='#d5e2d2';g.pattes=[];const l=[M(boyau([[0,0,-1.3],[0,.05,-.5],[0,.1,.3],[0,.4,.95],[0,.6,1.2]],[.04,.34,.42,.2,.2],12,4),c),M(boyau([[0,.6,1.0],[0,.68,1.35],[0,.55,2.0],[0,.48,2.8]],[.18,.3,.16,.01],10,4),'#e0a040'),M(boyau([[0,.75,1.25],[0,1.05,.7],[0,1.3,.1]],[.16,.13,.01],8,3,.5),'#d8483a'),...oeil(1,.2,.82,1.38,.13),...oeil(-1,.2,.82,1.38,.13)];g.add(pose(l,{trait:TRAIT_GROS}));
  g.ailes=[-1,1].map(s=>{const a=new T.Group();a.position.set(s*.25,.2,.25);const w=new T.Shape();w.moveTo(0,.45);w.quadraticCurveTo(1.6,1.0,3.3,.1);w.quadraticCurveTo(2.5,-.1,2.1,-.75);w.quadraticCurveTo(1.5,-.4,1.0,-1.0);w.quadraticCurveTo(.6,-.6,0,-.9);const geo=new T.ExtrudeGeometry(w,{depth:.05,bevelEnabled:false,curveSegments:8});geo.rotateX(Math.PI/2);if(s<0){geo.scale(-1,1,1);const p=geo.index?geo.toNonIndexed():geo,q=p.attributes.position;for(let i=0;i<q.count;i+=3)for(const n of['position','normal','uv']){const t=p.attributes[n],z=t.itemSize;for(let k=0;k<z;k++){const u=t.array[(i+1)*z+k];t.array[(i+1)*z+k]=t.array[(i+2)*z+k];t.array[(i+2)*z+k]=u}}p.computeVertexNormals();a.add(pose([M(p,c),M(boyau([[0,.05,.35],[s*1.6,.08,.75],[s*3.3,.02,.1]],[.13,.09,.02],7,4),c2)],{trait:TRAIT_GROS}))}else a.add(pose([M(geo,c),M(boyau([[0,.05,.35],[s*1.6,.08,.75],[s*3.3,.02,.1]],[.13,.09,.02],7,4),c2)],{trait:TRAIT_GROS}));g.add(a);return a});return g}
function creeTrice(){const g=new T.Group(),pattes=[],ajoute=patteDe(g,0,pattes),c='#8a6bb0',c2='#5f4684',v='#dccbe8';const l=[M(boyau([[0,1.0,-3.1],[0,1.25,-2.1],[0,1.65,-1.1],[0,1.75,0],[0,1.6,1.0]],[.03,.36,.86,1.0,.7],16,4),c),M(boyau([[0,1.6,.9],[0,1.65,1.6],[0,1.4,2.2],[0,1.2,2.6]],[.6,.62,.42,.1],14,4),c),M(boyau([[0,1.3,2.35],[0,1.15,2.65],[0,.95,2.75]],[.3,.22,.03],10,3),'#e0b060')];
  l.push(M(new T.CylinderGeometry(1.25,1.35,.16,22),c2,[0,2.25,1.0],[1.25,0,0],[1.1,1,1]),M(new T.CylinderGeometry(1.0,1.1,.2,20),v,[0,2.22,1.06],[1.25,0,0],[1.1,1,1]));for(let k=0;k<13;k++){const a=-.45+k/12*4.04;l.push(pic(OS,[Math.cos(a)*1.42,2.25+Math.sin(a)*1.2,1.0-Math.sin(a)*.4],[Math.cos(a),Math.sin(a),-.2],.38,.13))}
  for(const s of[-1,1])l.push(M(boyau([[s*.36,2.1,1.7],[s*.45,2.55,2.4],[s*.4,2.6,3.2]],[.19,.13,.01],9,4),OS),...oeil(s,.42,1.95,2.0,.16));l.push(M(boyau([[0,1.6,2.45],[0,1.95,2.75],[0,2.15,2.85]],[.15,.1,.01],8,3),OS));for(let k=0;k<12;k++)l.push(M(boule(.17,8,6),c2,[(k%2?1:-1)*(.35+(k%3)*.18),2.55-(k%3)*.13,.3-k*.17],[0,0,0],[1,.4,1]));
  g.add(pose(l,{trait:TRAIT_GROS}));for(const x of[-.6,.6])for(const z of[-1.1,.7])ajoute(x,1.1,z,[M(boyau([[0,.3,0],[0,-.4,.03],[0,-1.05,0]],[.36,.28,.3],11,3),c),...[-1,0,1].map(k=>M(boule(.09,7,5),OS,[k*.15,-1.02,.26]))]);g.pattes=pattes;return g}
const creeDino=t=>t==='rex'?bipede('#6f9440','#4d6f2c','#d8c98a'):t==='raptor'?bipede('#c8702f','#8e4520','#f0cf92','#3a6fb0'):t==='ptero'?creePtero():t==='trice'?creeTrice():creeBete(t);

const texSol=()=>texSol.t??=toile(1024,1024,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.fillStyle=`rgba(${i%2?'120,70,30':'255,255,255'},.05)`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,hasard(40,170),hasard(20,80),Math.random()*3,0,7);g.fill()}
  for(let i=0;i<1300;i++){g.fillStyle=`rgba(90,50,20,${hasard(.05,.2)})`;g.fillRect(Math.random()*w,Math.random()*h,hasard(1,4),hasard(1,3))}
  g.strokeStyle='rgba(110,60,25,.17)';g.lineWidth=2;for(let i=0;i<34;i++){let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++)g.lineTo(x+=hasard(-34,34),y+=hasard(-26,26));g.stroke()}});
const matHerbe=toon({vertexColors:true,color:'#6cc043'}),matNeige=toon({color:'#ffffff'});
const temps={value:0},base_=matHerbe.onBeforeCompile;matHerbe.customProgramCacheKey=()=>'herbe';matHerbe.onBeforeCompile=s=>{base_(s);s.uniforms.t=temps;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat q=instanceMatrix[3][0]*1.3+instanceMatrix[3][2];transformed.x+=position.y*position.y*.16*sin(t*2.+q);')};
const caps=[]; // les bonnets de neige
function neigeSur(p,geo,pos,ech){const m=new T.Mesh(geo,matNeige);m.position.set(...pos);m.userData.e=ech;m.scale.setScalar(.001);m.visible=false;p.add(m);caps.push(m)}

/* le sol peint de Kayou : dalles au bord, cercle gravé si on veut. l et h : taille en unités */
function solPeint(l=48,h_=30,{cercle=true,couleur='#f3dcae',PS=Math.min(58,4096/l)}={}){const tex=toile(l*PS|0,h_*PS|0,(g,w,h)=>{const cx=w/2,cy=h/2,R=(a,b)=>hasard(a,b),blob=(x,y,r,c,k=.6)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<11;i++){const a=i/11*6.283,q=r*R(.72,1.15);g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q*k)}g.closePath();g.fill()};
  g.fillStyle='#e2c193';g.fillRect(0,0,w,h);const d=g.createRadialGradient(cx,cy,0,cx,cy,w*.52);d.addColorStop(0,'#fbe3b8');d.addColorStop(.45,'#efc88d');d.addColorStop(1,'#b0713f');g.fillStyle=d;g.fillRect(0,0,w,h);
  for(let i=0;i<260;i++)blob(R(0,w),R(0,h),R(30,200),['rgba(150,85,40,.05)','rgba(255,250,225,.09)','rgba(205,130,65,.06)'][i%3]);
  /* des coups de pinceau, comme du sable balayé par le vent */
  for(let i=0;i<130;i++){const x=R(0,w),y=R(0,h),l=R(60,260);g.strokeStyle=i%2?`rgba(255,248,220,${R(.05,.16)})`:`rgba(140,80,38,${R(.04,.11)})`;g.lineWidth=R(2,9);g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y+R(-22,22),x+l,y+R(-14,14));g.stroke()}
  /* les dalles : chacune a son ombre, son arête claire, son grain et ses fêlures */
  const pas=104,cc=new Map(),centre=(x,y)=>{const k=x+','+y;let c=cc.get(k);if(!c)cc.set(k,c=[(x+(y&1?.5:0))*pas+R(-36,36),y*pas*.8+R(-31,31)]);return c};for(let y=-1;y<h/pas/.8+2;y++)for(let x=-1;x<w/pas+2;x++){const[px,py]=centre(x,y),u=Math.hypot((px-cx)/(w*.5),(py-cy)/(h*.5));if(R(0,1)>(u-.56)*3)continue;
    const o=y&1?1:0,v=[[x+1,y],[x+o,y+1],[x+o-1,y+1],[x-1,y],[x+o-1,y-1],[x+o,y-1]].map(q=>centre(...q)),p=v.map((q,i)=>{const z=v[(i+1)%6],mx=(px+q[0]+z[0])/3,my=(py+q[1]+z[1])/3;return[px+(mx-px)*.93,py+(my-py)*.93]}).flatMap((q,i,l)=>{const z=l[(i+1)%6];return[q,[(q[0]*2+z[0])/3+R(-3,3),(q[1]*2+z[1])/3+R(-3,3)],[(q[0]+z[0]*2)/3+R(-3,3),(q[1]+z[1]*2)/3+R(-3,3)]]}),n=p.length;
    const tr=(ox,oy,e=1)=>{g.beginPath();p.forEach(([a,b],i)=>{const[c_,d_]=p[(i+1)%n],mx=(a+c_)/2,my=(b+d_)/2,f=(q,m)=>m+(q-m)*e;i?0:g.moveTo(f((p[n-1][0]+a)/2,px)+ox,f((p[n-1][1]+b)/2,py)+oy);g.quadraticCurveTo(f(a,px)+ox,f(b,py)+oy,f(mx,px)+ox,f(my,py)+oy)});g.closePath()};
    g.fillStyle='rgba(85,44,18,.5)';tr(3,7,1.03);g.fill();tr(0,0);const t=pioche(['#e3bd85','#d6ab72','#eccb96','#c99c66','#d9b48a']);g.fillStyle=t;g.fill();g.save();g.clip();for(let k=0;k<7;k++)blob(px+R(-45,45),py+R(-40,40),R(8,34),k%2?'rgba(255,245,215,.16)':'rgba(120,66,30,.12)');
    if(R(0,1)<.45){g.strokeStyle='rgba(90,48,20,.5)';g.lineWidth=2.5;let a=px+R(-40,0),b=py-40;g.beginPath();g.moveTo(a,b);for(let k=0;k<6;k++)g.lineTo(a+=R(-8,18),b+=R(8,20));g.stroke()}if(R(0,1)<.3)for(let k=0;k<4;k++)blob(px+R(-40,40),py+R(-34,34),R(6,16),'rgba(118,142,52,.4)');g.restore();
    g.strokeStyle='rgba(255,243,208,.6)';g.lineWidth=3;tr(0,-1.5,.95);g.stroke()}
  if(cercle){
  const K=PS/46,anneau=(r1,r2,n,trou,c)=>{r1*=K;r2*=K;for(let i=0;i<n;i++){if(trou&&i%trou===0)continue;const a=i/n*6.283+.02,b=(i+1)/n*6.283-.035,j=R(-4,4),che=()=>{g.closePath()};for(const[o,f]of[[7,'rgba(82,42,16,.55)'],[0,pioche(c)]]){g.beginPath();g.ellipse(cx,cy+o,r2+j,(r2+j)*.98,0,a,b);g.ellipse(cx,cy+o,r1,r1*.98,0,b,a,true);che();g.fillStyle=f;g.fill()}
      g.save();g.clip();for(let k=0;k<6;k++){const q=R(a,b),e=R(r1,r2);blob(cx+Math.cos(q)*e,cy+Math.sin(q)*e,R(6,22),k%2?'rgba(255,240,205,.17)':'rgba(90,48,20,.16)')}g.restore();g.strokeStyle='rgba(255,236,195,.55)';g.lineWidth=3;g.beginPath();g.ellipse(cx,cy,r2+j-3,(r2+j)*.98-3,0,a+.01,b-.01);g.stroke();
      if(r2-r1>30*K&&i%2){g.strokeStyle='rgba(80,42,18,.55)';g.lineWidth=4;const m=(a+b)/2,q=(r1+r2)/2;g.beginPath();for(let k=0;k<14;k++){const u=k/13*8;g.lineTo(cx+Math.cos(m)*q+Math.cos(u)*(2+k)*.9,cy+Math.sin(m)*q+Math.sin(u)*(2+k)*.9)}g.stroke()}}};
  g.fillStyle='rgba(120,66,28,.22)';g.beginPath();g.arc(cx,cy+4,246*K,0,7);g.fill();anneau(195,238,18,3,['#c08f58','#ad7c49','#c99a63']);anneau(135,183,14,0,['#d0a269','#bf8f58']);anneau(98,122,30,0,['#a8743f','#b98650']);g.fillStyle='#e0bb82';g.beginPath();g.arc(cx,cy,92*K,0,7);g.fill();g.strokeStyle='#8f5c30';g.lineWidth=8;g.stroke();
  /* au milieu : une main de caverne dans un soleil */
  g.save();g.translate(cx,cy);g.scale(K,K);g.translate(-cx,-cy);g.fillStyle='#a34a22';for(let i=0;i<12;i++){const a=i/12*6.283;g.beginPath();g.moveTo(cx+Math.cos(a-.1)*82,cy+Math.sin(a-.1)*82);g.lineTo(cx+Math.cos(a)*56,cy+Math.sin(a)*56);g.lineTo(cx+Math.cos(a+.1)*82,cy+Math.sin(a+.1)*82);g.fill()}
  g.beginPath();g.ellipse(cx,cy+12,20,23,0,0,7);g.fill();[-1.05,-.5,-.05,.4].forEach((a,i)=>{g.save();g.translate(cx+Math.sin(a)*22,cy-Math.cos(a)*18+6);g.rotate(a*.8);g.beginPath();g.roundRect(-5,-24-(i===2?6:0),10,30+(i===2?6:0),5);g.fill();g.restore()});g.save();g.translate(cx+20,cy+12);g.rotate(1.1);g.beginPath();g.roundRect(-5,-22,10,26,5);g.fill();g.restore();g.restore();
  }/* fissures à deux tons, qui se ramifient */
  const fente=(x,y,a,e,n)=>{const pts=[[x,y]];for(let k=0;k<n;k++){a+=R(-.6,.6);x+=Math.cos(a)*R(14,36);y+=Math.sin(a)*R(10,28);pts.push([x,y]);if(e>2.5&&R(0,1)<.3)fente(x,y,a+R(-1.2,1.2),e*.55,4)}for(const[o,c,q]of[[2.5,'rgba(255,240,205,.5)',e],[0,'rgba(95,50,20,.55)',e]]){g.strokeStyle=c;for(let k=1;k<pts.length;k++){g.lineWidth=q*(1-k/pts.length*.75);g.beginPath();g.moveTo(pts[k-1][0],pts[k-1][1]+o);g.lineTo(pts[k][0],pts[k][1]+o);g.stroke()}}};
  for(let i=0;i<9;i++)fente(R(0,w),R(0,h),R(0,6.28),R(2.5,5.5),7);
  for(let i=0;i<34;i++){const a=R(0,6.28),q=R(.62,1);for(let k=0;k<9;k++)blob(cx+Math.cos(a)*w*.47*q+R(-60,60),cy+Math.sin(a)*h*.45*q+R(-40,40),R(10,42),'rgba(116,138,48,.12)')}
  for(let i=0;i<400;i++){g.fillStyle=i%4?`rgba(100,55,22,${R(.1,.32)})`:'rgba(255,246,220,.4)';g.fillRect(R(0,w),R(0,h),R(2,6),R(2,4))}
  /* on voile le tout : le sol reste calme et les bonshommes ressortent */
  g.globalAlpha=.3;g.fillStyle='#f0d2a0';g.fillRect(0,0,w,h);g.globalAlpha=1});tex.anisotropy=8;const q=new T.Mesh(new T.PlaneGeometry(l,h_),matiere({map:tex,color:couleur},7));q.rotation.x=-Math.PI/2;q.receiveShadow=true;return q}
const GRES=['#b5653a','#9c4f2d','#c47a48'],DESSUS='#bd7743',TOITS=['#cb8650','#bd7743','#d6955f','#b36d3c'];
function murDalles(l,x0,x1,z0,z1,haut=.75){let g=1;const L=x1-x0,P=z1-z0;for(const s of[-1,1]){for(let x=x0,k=0;x<x1-.3;k++){const w=Math.min(hasard(1,3.4),x1-x),h=(s>0?haut*.62:haut)*hasard(.6,1.45);l.push(M(dalle(w*1.04,h,1.5,g++,.93,.09),[GRES[k%3],TOITS[g%4]],[x+w/2,0,(s>0?z1:z0)+s*.75]));if(k%2)l.push(M(dalle(w*.62,h*.45,.8,g+50,.85,.08),[GRES[(k+1)%3],TOITS[k%4]],[x+w*.45,h*.92,(s>0?z1:z0)+s*.95],[0,.12,0]));if(k%4===1)l.push(...herbe_(x+w*.8,h*.9,(s>0?z1:z0)+s*.5,8,.4,k));x+=w}
    for(let z=z0-1,k=1;z<z1+1;k++){const w=hasard(1,3.2),h=haut*hasard(.6,1.5);l.push(M(dalle(1.5,h,w*1.04,g++,.93,.09),[GRES[k%3],TOITS[g%4]],[(s>0?x1:x0)+s*.75,0,z+w/2]));if(k%2)l.push(M(dalle(.8,h*.5,w*.6,g+90,.85,.08),[GRES[(k+1)%3],TOITS[k%4]],[(s>0?x1:x0)+s*.95,h*.92,z+w*.5],[0,.12,0]));z+=w}}}
const flammes=[],matFlamme=['#ff7a1c','#ffd24a'].map(c=>new T.MeshBasicMaterial({color:c,toneMapped:false}));
function torche(p,x,z,h=1.5){const m=pose([M(boyau([[0,0,0],[.04,h*.5,0],[0,h,0]],[.09,.07,.1],7,3,1,4),BOIS2),M(tube(.16,.09,.22,8),'#4a2f22',[0,h,0]),...[0,.07].map(k=>M(new T.TorusGeometry(.12,.025,5,10),LIEN,[0,h-.2-k,0],[1.57,0,0]))]),f=new T.Group();f.position.y=h+.12;matFlamme.forEach((q,k)=>{const c=new T.Mesh(new T.ConeGeometry(.17-k*.07,.62-k*.24,7),q);c.position.y=.26-k*.08;c.position.z=k*.05;f.add(c)});m.add(f);m.position.set(x,0,z);flammes.push(f);p.add(m)}
/* une ombre douce posée au sol sous chaque chose, pour qu'elle ait du poids */
const texOmbre=toile(128,128,(g)=>{const d=g.createRadialGradient(64,64,8,64,64,64);d.addColorStop(0,'rgba(74,30,12,.72)');d.addColorStop(.6,'rgba(74,30,12,.3)');d.addColorStop(1,'rgba(60,26,10,0)');g.fillStyle=d;g.fillRect(0,0,128,128)}),geoOmbre=new T.PlaneGeometry(2,2),matOmbre=new T.MeshBasicMaterial({map:texOmbre,transparent:true,depthWrite:false});
function ombreSol(p,x,z,r,k=1){const m=new T.Mesh(geoOmbre,matOmbre);m.rotation.x=-Math.PI/2;m.position.set(x,.022,z);m.scale.set(r,r*k,1);m.renderOrder=1;p.add(m)}

function vitFlammes(){flammes.forEach((f,i)=>{const t=temps.value*9+i*2.3;f.scale.set(1+Math.sin(t*1.3)*.12,1+Math.sin(t)*.22+Math.sin(t*2.7)*.1,1);f.rotation.z=Math.sin(t*.7)*.14});}
const cotele=(r,h,c)=>{const g=new T.CapsuleGeometry(r,h,6,24,8),p=g.attributes.position;for(let q=0;q<p.count;q++){const k=1+.1*Math.cos(Math.atan2(p.getZ(q),p.getX(q))*8);p.setX(q,p.getX(q)*k);p.setZ(q,p.getZ(q)*k)}g.computeVertexNormals();return g};
function cactus(e){const c='#4d8f4a',c2='#5da356',l=[M(cotele(.29,1.15),c,[0,.72,0]),M(cotele(.165,.5),c2,[.52,1.02,0]),M(boyau([[.15,.62,0],[.42,.62,0],[.52,.85,0]],[.14,.15,.16],10,3),c2),M(cotele(.15,.4),c2,[-.48,.86,.02]),M(boyau([[-.12,.48,0],[-.4,.48,.01],[-.48,.7,.02]],[.12,.135,.15],10,3),c2)];
  for(let k=0;k<64;k++){const a=(k%8)/8*6.283,y=.2+(k/8|0)*.16;l.push(M(cone(.014,.13,3),'#fff3c4',[Math.cos(a)*.34,y,Math.sin(a)*.34],[Math.sin(a)*1.4,0,-Math.cos(a)*1.4]))}for(let k=0;k<5;k++){const a=k*1.256;l.push(M(boule(.085,8,6),'#ff5fa0',[Math.cos(a)*.09,1.62,Math.sin(a)*.09],[0,0,0],[1,.6,1]))}l.push(M(boule(.05,6,5),'#ffd84a',[0,1.68,0]),...herbe_(.3,0,.25,7,.35,e));
  const g=pose(l);neigeSur(g,boule(.27),[0,1.45,0],[1,.55,1]);g.scale.setScalar(e);return g}
/* un crâne de dinosaure géant, à moitié enterré */
function crane(e){const o='#efe4c6',o2='#d9c9a2';GENRES.set(o2,6);const l=[M(boyau([[0,.3,-1.1],[0,.95,-.6],[0,1.15,.1],[0,.85,.8],[0,.55,1.45]],[.35,.85,.8,.6,.3],16,5,.85),o),M(boyau([[0,.05,.1],[0,.1,.8],[0,.08,1.4]],[.6,.52,.25],12,3,.45),o2)];
  for(const s of[-1,1]){l.push(M(boule(.3,12,9),'#2a1710',[s*.62,1.25,.2],[0,s*.6,0],[.6,1,.9]),M(boule(.11,8,6),'#2a1710',[s*.16,.85,1.42]),M(boyau([[s*.5,1.55,-.5],[s*.95,2.0,-.8],[s*1.05,2.6,-.7]],[.24,.17,.01],9,4),o2),M(boyau([[s*.45,1.7,.0],[s*.7,1.62,.3],[s*.68,1.4,.62]],[.14,.17,.08],8,3),o));for(let k=0;k<6;k++)l.push(pic('#fff8e6',[s*(.5-k*.06),.5,.55+k*.17],[s*.1,-1,.1],.36,.09))}
  l.push(...herbe_(.9,0,.6,9,.5,e),...herbe_(-1,0,-.4,9,.5,e+2));const g=pose(l,{trait:TRAIT_GROS});neigeSur(g,boule(.7),[0,1.4,-.1],[1.05,.6,1.1]);g.scale.setScalar(e);return g}
const TONS=[['#a8815f','#c9a27a'],['#9c8d80','#bdb09f'],['#b0744d','#d79a68']];
function rocher(r,n){const c=TONS[n%3],l=[];for(let k=0;k<9;k++){const a=k*1.26+n+(k>4?.6:0),q=k>4?r*.82:k?r*.5:0,h=r*(k>4?hasard(.25,.5):k?hasard(.7,1.15):1.45),t_=k>4?.42:k?.85:1.15;l.push(M(dalle(r*t_,h,r*t_*.93,n*3+k,.66,.24),c,[Math.cos(a)*q,0,Math.sin(a)*q],[0,a,0]))}for(let k=0;k<4;k++)l.push(...herbe_(Math.cos(k*1.6+n)*r*.95,0,Math.sin(k*1.6+n)*r*.95,7,.42,k+n));l.push(...herbe_(0,r*1.4,0,7,.3,n));const g=pose(l);neigeSur(g,new T.SphereGeometry(r*.55,12,6,0,7,0,1.15),[0,r*1.05,0],[1.05,.7,1.05]);return g}
function pilier(n){const l=mesa(0,0,.82,3.1,n+1,GRES,DESSUS,null);let y=3.05;for(let k=0;k<3;k++)l.push(M(dalle(.5,.45,.5,k+n,.6),[GRES[k],DESSUS],[Math.cos(k*2.1+n)*.8,0,Math.sin(k*2.1+n)*.8],[0,k,0]));l.push(...herbe_(.8,0,.3,8,.45,n),...herbe_(-.7,0,.5,8,.4,n+3));const g=pose(l);neigeSur(g,new T.SphereGeometry(.75,12,6,0,7,0,1.15),[0,y-.35,0],[1,.7,1]);return g}
let brin_;const brinHerbe=()=>brin_??=lisse(soude([-1,0,1,2].map(s=>M(boyau([[s*.07,0,s*.04],[s*.1,.55,s*.07],[s*.16+.1,1.05,s*.12],[s*.22+.3,1.32,s*.2]],[.05,.062,.045,.003],3,2,.45,3),['#e4f0c4','#ffffff','#c9dba4','#f2ead0'][s+1]))));
function touffeHerbe(x,z,r){const n=Math.round(r*r*30),im=new T.InstancedMesh(brinHerbe(),matHerbe,n),o=new T.Object3D();for(let i=0;i<n;i++){const a=i*2.4,d=Math.sqrt(i/n)*r;o.position.set(x+Math.cos(a)*d+hasard(-.1,.1),0,z+Math.sin(a)*d+hasard(-.1,.1));o.rotation.y=hasard(6);o.scale.setScalar(hasard(.8,1.25)*(1-d/r*.3));o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=true;im.receiveShadow=true;return im}
const SAISONS=[
 {nom:'Printemps',effet:'on court un poil plus vite',vit:1.14,glisse:0, sol:'#f3dcae',herbe:'#6cc043',feuille:'#f4a6c4',ciel:'#fff3dc',meteo:'#ffc2da',neige:0},
 {nom:'Été',      effet:'il fait trop chaud, on est lents',vit:.82,glisse:0,sol:'#ffc877',herbe:'#b5b83c',feuille:'#4f9c3a',ciel:'#ffe7ae',meteo:null,neige:0},
 {nom:'Automne',  effet:'vitesse normale',vit:1,glisse:0,sol:'#e8a670',herbe:'#c98f35',feuille:'#e2622a',ciel:'#ffdcb8',meteo:'#e2702a',neige:0},
 {nom:'Hiver',    effet:'attention, ça glisse',vit:1,glisse:1,sol:'#e6edf5',herbe:'#a9c4bd',feuille:'#dfeaf3',ciel:'#dfeaff',meteo:'#ffffff',neige:1},
];
/* LE SOL QUI VIT : les marques laissées par les coups, et l'ombre des nuages qui passe. Sert aux jeux vus d'en haut. */
/* quatre dessins côte à côte : trois cratères fendus et une traînée. L'alpha seul compte. */
let texMarques_;const texMarques=()=>texMarques_??=toile(1024,256,g=>{const R=(a,b)=>hasard(a,b);g.lineCap=g.lineJoin='round';
  for(let c=0;c<3;c++){g.save();g.translate(c*256+128,128);const d=g.createRadialGradient(0,0,6,0,0,100);d.addColorStop(0,'rgba(0,0,0,.7)');d.addColorStop(.4,'rgba(0,0,0,.34)');d.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=d;g.fillRect(-128,-128,256,256);
    /* le bord soulevé, en éclats inégaux */
    for(let k=0;k<9;k++){const a=k/9*6.283+R(-.25,.25),q=R(40,60),l=R(.25,.5);g.strokeStyle=`rgba(0,0,0,${R(.35,.75)})`;g.lineWidth=R(4,10);g.beginPath();g.moveTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(a+l*.5)*q*R(1,1.16),Math.sin(a+l*.5)*q*R(1,1.16));g.lineTo(Math.cos(a+l)*q,Math.sin(a+l)*q);g.stroke()}
    /* deux ou trois vraies fissures, pas une étoile */
    for(let k=0;k<3+c%2;k++){let a=k*2.1+c+R(-.5,.5),x=Math.cos(a)*50,y=Math.sin(a)*50;for(let i=0;i<4;i++){const l=R(9,20),nx=x+Math.cos(a)*l,ny=y+Math.sin(a)*l;if(Math.hypot(nx,ny)>120)break;g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=6-i*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;a+=R(-.7,.7)}}
    for(let k=0;k<30;k++){const a=R(0,6.28),q=R(20,112);g.fillStyle=`rgba(0,0,0,${R(.15,.6)})`;g.beginPath();g.ellipse(Math.cos(a)*q,Math.sin(a)*q,R(1.5,6),R(1.5,4),a,0,7);g.fill()}g.restore()}
  for(let k=0;k<30;k++){const y=128+R(-46,46),x=784+R(0,60),l=R(60,165);const t=g.createLinearGradient(x,0,Math.min(1016,x+l),0);t.addColorStop(0,'rgba(0,0,0,0)');t.addColorStop(.25,`rgba(0,0,0,${R(.2,.55)})`);t.addColorStop(1,'rgba(0,0,0,0)');g.strokeStyle=t;g.lineWidth=R(3,13);g.beginPath();g.moveTo(x,y);g.lineTo(Math.min(1016,x+l),y+R(-6,6));g.stroke()}});
/* marque(x,z,taille,{type,a,couleur,force}) : type 0 cratère, 1 traînée tournée de a. La plus ancienne laisse sa place. */
function creeSol(scene,{n=56,duree=26,y=.034}={}){const geo=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2);q.rotateX(-Math.PI/2);geo.setIndex(q.index);geo.setAttribute('position',q.attributes.position);geo.setAttribute('uv',q.attributes.uv);
  const pose_=new T.InstancedBufferAttribute(new Float32Array(n*4),4),encre=new T.InstancedBufferAttribute(new Float32Array(n*4),4),genre=new T.InstancedBufferAttribute(new Float32Array(n),1);geo.setAttribute('pose_',pose_);geo.setAttribute('encre',encre);geo.setAttribute('sorte',genre);geo.instanceCount=n;
  const m=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{carte:{value:texMarques()}},vertexShader:'attribute vec4 pose_;attribute vec4 encre;attribute float sorte;varying vec2 u;varying vec4 c;void main(){u=vec2((uv.x+sorte)*.25,uv.y);c=encre;float s=sin(pose_.w),k=cos(pose_.w);vec3 p=position*pose_.z;gl_Position=c.a<.004?vec4(9.,9.,9.,1.):projectionMatrix*modelViewMatrix*vec4(p.x*k+p.z*s+pose_.x,p.y,-p.x*s+p.z*k+pose_.y,1.);}',fragmentShader:'uniform sampler2D carte;varying vec2 u;varying vec4 c;void main(){float a=texture2D(carte,u).a*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);\n#include <colorspace_fragment>\n}'}));
  m.position.y=y;m.frustumCulled=false;m.renderOrder=2;scene.add(m);const l=Array.from({length:n},()=>({v:0,f:0})),k_=new T.Color();let i=0;
  return{m,marque(x,z,r,{type=0,a=hasard(6.28),couleur='#4a2412',force=.46}={}){const o=l[i];o.v=duree;o.f=force;k_.set(couleur);pose_.setXYZW(i,x,z,r,a);encre.setXYZW(i,k_.r,k_.g,k_.b,force);genre.setX(i,type?3:Math.random()*3|0);pose_.needsUpdate=genre.needsUpdate=true;i=(i+1)%n},
    vit(dt){l.forEach((o,k)=>{if(o.v>0){o.v-=dt;encre.setW(k,o.f*borne(o.v/duree*1.6,0,1))}});encre.needsUpdate=true},vide(){l.forEach((o,k)=>{o.v=0;encre.setW(k,0)});encre.needsUpdate=true}}}
/* L'ombre des nuages : elle ne touche que le sol, jamais les joueurs ni les bêtes. va(temps, force) à chaque image. */
let texBrume_;const texBrume=()=>texBrume_??=toile(256,256,g=>{g.fillStyle='#000';g.fillRect(0,0,256,256);g.globalCompositeOperation='lighter';for(let k=0;k<46;k++){const x=hasard(256),y=hasard(256),r=hasard(18,58);for(const a of[-256,0,256])for(const b of[-256,0,256]){const d=g.createRadialGradient(x+a,y+b,0,x+a,y+b,r);d.addColorStop(0,'rgba(90,90,90,.75)');d.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=d;g.fillRect(x+a-r,y+b-r,r*2,r*2)}}});
function creeOmbresNuages(parent,{l=60,h=40,y=.028,echelle=44,couleur='#3a1c3c',force=.2,vent=[1.1,.32]}={}){const t=texBrume();t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;const m=new T.Mesh(new T.PlaneGeometry(l,h),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{carte:{value:t},d:{value:new T.Vector2()},teinte:{value:new T.Color(couleur)},force:{value:force},ech:{value:1/echelle}},vertexShader:'varying vec2 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'uniform sampler2D carte;uniform vec2 d;uniform vec3 teinte;uniform float force;uniform float ech;varying vec2 p;void main(){float a=texture2D(carte,(p-d)*ech).r*.62+texture2D(carte,(p.yx-d*1.35)*ech*1.7+.37).r*.38;gl_FragColor=vec4(teinte,smoothstep(.34,.62,a)*force);\n#include <colorspace_fragment>\n}'}));
  m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=1;m.frustumCulled=false;parent.add(m);return{m,va(t,f){m.material.uniforms.d.value.set(t*vent[0],t*vent[1]);if(f!==undefined)m.material.uniforms.force.value=f}}}

/* les effets, liés à une scène : const fx=K.effets(scene); fx.boum(x,z,2); fx.vit(dt) à chaque image. fx.secousse : tremblement de caméra à lire et à appliquer */
function creeEffets(scene){let secousse=0;const c_=new T.Color(),obj=new T.Object3D();
/* LES EFFETS : traînées de coups, étoiles d'impact, ondes de choc et sillages des tirs. Ils vivent un instant puis disparaissent. */
const effets=[];let solVif=null; // le sol qui garde les coups, s'il y en a un (voir terrain.js)
const matEffet=(c,o=.9)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false,vertexColors:false});
function effet(m,d,f){scene.add(m);effets.push({m,t:0,d,f});f(m,0);return m}
function vitEffets(dt){for(let i=effets.length-1;i>=0;i--){const e=effets[i];e.t+=dt;if(e.t>=e.d){scene.remove(e.m);e.m.geometry.dispose();e.m.material.dispose();effets.splice(i,1)}else e.f(e.m,e.t/e.d)}solVif?.vit(dt)}
function videEffets(){for(const e of effets){scene.remove(e.m);e.m.geometry.dispose();e.m.material.dispose()}effets.length=0;solVif?.vide()}
/* le croissant laissé par un coup : épais au bout, il se balaie de gauche à droite */
function croissant(r1,r2,ouv){const n=18,p=[],id=[];for(let k=0;k<=n;k++){const u=k/n,a=(u-.5)*ouv,e=Math.sin(u*3.14)*.8+.05;const m=(r1+r2)/2+(r2-r1)*.3,w=(r2-r1)/2*e;for(const r of[m-w,m+w*.8])p.push(Math.sin(a)*r,0,Math.cos(a)*r);if(k<n)id.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setIndex(id);return g}
function arcCoup(j,portee,sens,tour_=false,c='#fff6d8'){const m=new T.Mesh(croissant(.7,portee+.35,tour_?5.6:2.3),matEffet(c));effet(m,tour_?.32:.22,(m,q)=>{m.position.set(j.x,1+(j.y||0),j.z);m.rotation.set(0,j.a+sens*(.9-q*1.8)*(tour_?2:1),0);m.scale.setScalar(.75+q*.35);m.material.opacity=.95*(1-q*q)})}
/* une étoile de bande dessinée à l'endroit du choc */
function etoile(x,y,z,c='#ffc93c',s=1){for(const[k,coul]of[[1,c],[.6,'#ffffff']]){const f=new T.Shape(),n=9;for(let i=0;i<n*2;i++){const a=i/n*3.14159,r=(i%2?.42:hasard(.85,1.2))*k;i?f.lineTo(Math.cos(a)*r,Math.sin(a)*r):f.moveTo(Math.cos(a)*r,Math.sin(a)*r)}const m=new T.Mesh(new T.ShapeGeometry(f),matEffet(coul,1));m.position.set(x,y+(k<1?.05:0),z);m.renderOrder=k<1?6:5;m.material.depthTest=false;const r0=hasard(6);effet(m,.2,(m,q)=>{m.rotation.set(-1.1,0,r0);m.scale.setScalar(s*(.35+1.1*Math.sqrt(q)));m.material.opacity=q<.5?1:2-q*2})}}
function onde(x,z,r,c='#fff',d=.45,y=.12){const m=new T.Mesh(new T.RingGeometry(.78,1,40),matEffet(c));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);effet(m,d,(m,q)=>{m.scale.setScalar(Math.max(.01,r*(1-(1-q)**3)));m.material.opacity=.9*(1-q)})}
function eclairCiel(x,z,c='#fff27a'){const p=[],id=[];let px=x+hasard(-2,2),y=14;for(let k=0;k<=8;k++){const u=k/8,xx=k===8?x:px+(x-px)*u+hasard(-.9,.9),w=.32*(1-u*.5);p.push(xx-w,y*(1-u),z,xx+w,y*(1-u),z);if(k<8)id.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setIndex(id);effet(new T.Mesh(g,matEffet(c,1)),.35,(m,q)=>m.material.opacity=q<.2||q>.35?1-q:.2);etoile(x,.8,z,c,1.5);onde(x,z,2,c)}
/* une vraie petite explosion : boule de feu, onde et fumée */
function boum(x,z,r=2.4,c=['#fff3c4','#ffc93c','#ff7a2a']){for(const[k,coul,d]of[[1,c[2],.38],[.72,c[1],.32],[.42,c[0],.25]])effet(new T.Mesh(new T.IcosahedronGeometry(1,2),matEffet(coul,.95)),d,(m,q)=>{m.position.set(x,.7+q*.7,z);m.scale.setScalar(Math.max(.01,r*.62*k*(1-(1-q)**3)));m.material.opacity=1-q*q});onde(x,z,r*1.15,'#fff3c4',.4);solVif?.marque(x,z,r*.95);eclate(x,.8,z,c,22,8,.2,.6);eclate(x,.6,z,['#8a7565','#b7a694'],12,3,.4,.9);secousse=Math.max(secousse,.32)}
/* le sillage d'un tir */
function sillage(p,l,w,c){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-w,0,0,w,0,0,0,0,-l]),3));const m=new T.Mesh(g,matEffet(c,.6));m.rotation.y=p.ang;m.position.set(p.x,p.y,p.z);scene.add(m);return m}

const NP=420,grains=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),NP),gr=Array.from({length:NP},()=>({v:0}));grains.frustumCulled=false;for(let i=0;i<NP;i++)grains.setColorAt(i,c_.set('#fff'));scene.add(grains);let ig=0;
function eclate(x,y,z,c,n=8,f=4,t=.13,vie=.5,haut=1){if(n>5)n=Math.ceil(n*.65);for(let k=0;k<n;k++){const g=gr[ig],a=hasard(6.28),v=hasard(.3,1)*f;Object.assign(g,{x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:hasard(.4,1.2)*f*haut,v:vie*hasard(.6,1),m:vie,t:t*hasard(.6,1.3)});grains.setColorAt(ig,c_.set(Array.isArray(c)?pioche(c):c));ig=(ig+1)%NP}grains.instanceColor.needsUpdate=true}
const poussiere=(x,z,n=4,f=1.5)=>eclate(x,.12,z,['#f3d9a8','#e6c48c'],n,f,.17,.45,.35);
function vit(dt){vitEffets(dt);secousse=Math.max(0,secousse-dt*1.3);gr.forEach((g,i)=>{if(g.v>0){g.v-=dt;g.vy-=11*dt;g.x+=g.vx*dt;g.y=Math.max(.05,g.y+g.vy*dt);g.z+=g.vz*dt;obj.position.set(g.x,g.y,g.z);obj.rotation.set(g.x*3,g.z*3,0);obj.scale.setScalar(Math.max(0,g.t*Math.min(1,g.v/g.m*2)))}else{obj.scale.setScalar(0);obj.position.set(0,-9,0)}obj.updateMatrix();grains.setMatrixAt(i,obj.matrix)});grains.instanceMatrix.needsUpdate=true}
return{effet,arcCoup,etoile,onde,eclairCiel,boum,sillage,eclate,poussiere,vit,vide:videEffets,sol(o){solVif=creeSol(scene,o);return solVif},get secousse(){return secousse},set secousse(v){secousse=v}}}
function animeDanse(m,n,t){const w=t*6.2832,s=Math.sin(w),c=Math.cos(w),s2=Math.sin(w*2),a=Math.abs(s),R=(o,x,y,z)=>o.rotation.set(x,y,z),C=m.corps;m.tete.rotation.set(0,0,0);C.position.set(0,0,0);C.rotation.set(0,0,0);
  if(n===0){R(C,.55,s*.25,s2*.28);C.position.set(s2*.16,-.02+Math.abs(s2)*.06,-.25);R(m.bg,-.9,0,-.5);R(m.bd,-.9,0,.5);R(m.jg,-.5-s2*.25,0,-.2);R(m.jd,-.5+s2*.25,0,.2);m.tete.rotation.x=-.6}
  else if(n===1){const k=Math.abs(Math.sin(w*2));R(m.bg,-.6,0,-1.5-k*.7);R(m.bd,-.6,0,1.5+k*.7);C.position.y=k*.18;R(C,.15,Math.sin(w*.5)*.7,0);m.tete.rotation.x=s2*.45;R(m.jg,Math.max(0,s)*-.9,0,-.15);R(m.jd,Math.max(0,-s)*-.9,0,.15)}
  else if(n===2){R(C,0,t*11,0);C.position.y=a*.25;R(m.bg,0,0,-1.6);R(m.bd,-2.9,0,.2);R(m.jg,-.9*a,0,0);R(m.jd,0,0,.1)}
  else if(n===3){const q=v=>Math.round(v*2)/2,p=Math.floor(t*4)%4;R(C,0,q(Math.sin(p*1.57))*.9,0);R(m.bg,p%2?-1.57:0,0,p>1?-1.5:-.1);R(m.bd,p%2?0:-1.57,0,p>1?.1:1.5);R(m.jg,p===1?-.6:0,0,0);R(m.jd,p===3?-.6:0,0,0);m.tete.rotation.y=q(Math.cos(p*1.57))*.9}
  else if(n===4){C.position.x=s2*.2;R(C,0,s2*.2,-s2*.18);R(m.bg,-.3*s2,0,-.15+s2*1.0);R(m.bd,.3*s2,0,.15+s2*1.0);R(m.jg,0,0,s2*.2);R(m.jd,0,0,s2*.2);m.tete.rotation.z=s2*.2}
  else if(n===5){C.position.y=-.16+a*.22;R(C,-.12,0,0);R(m.bg,-1.45,-.9,0);R(m.bd,-1.45,.9,0);R(m.jg,s>0?-1.45:.25,0,0);R(m.jd,s>0?.25:-1.45,0,0)}
  else if(n===6){const h=Math.sin(w)>0;R(m.bd,h?-2.7:-.5,0,h?.6:-.35);R(m.bg,0,0,-.7);m.bg.rotation.x=.4;C.position.x=s*.14;R(C,0,h?.35:-.25,s*.12);R(m.jg,0,0,-.25);R(m.jd,-.35*a,0,.1);m.tete.rotation.y=h?.6:-.4}
  else{R(C,.95+s*.35,0,0);C.position.y=.1+a*.12;C.position.z=s*.25;R(m.bg,-1.6+s*.8,0,-.3);R(m.bd,-1.6+s*.8,0,.3);R(m.jg,-.6-s*.6,0,0);R(m.jd,-.6-s*.6,0,0);m.tete.rotation.x=-.9-s*.3}}
function animeEmote(m,k,t){const s=Math.sin(t*14),q=Math.sin(t*5),R=(o,x,y,z)=>o.rotation.set(x,y,z);m.tete.rotation.set(0,0,0);
  if(k===0){R(m.bd,-2.8,0,.35+s*.35);m.tete.rotation.z=.2}else if(k===1){R(m.bg,-.7,.6,0);R(m.bd,-.7,-.6,0);m.corps.rotation.x=.1+s*.12;m.tete.rotation.x=-.45+s*.1}
  else if(k===2){R(m.bg,-1.5,.35+s*.35,0);R(m.bd,-1.5,-.35-s*.35,0)}else if(k===3){R(m.bd,-2.3,-.75,0);m.tete.rotation.set(.45,q*.35,0)}
  else if(k===4){R(m.bg,-1.9,0,-.9);R(m.bd,-1.9,0,.9);m.corps.rotation.z=s*.1;m.tete.rotation.z=q*.4}else if(k===5){R(m.bg,-2.1,.6,0);R(m.bd,-2.1,-.6,0);m.corps.rotation.x=.4+s*.05;m.tete.rotation.x=.3}
  else if(k===6){R(m.bg,-.3,0,-1.9+s*.12);R(m.bd,-.3,0,1.9-s*.12);m.corps.scale.set(1.12+q*.04,1.04,1.12)}else{R(m.bg,-1.9,.8,0);R(m.bd,-1.9,-.8,0);m.corps.rotation.z=.25;m.tete.rotation.set(.35,0,.5+q*.06)}}

const elan=q=>1-(1-q)**3, sur=q=>1+2.7*(q-1)**3+1.7*(q-1)**2;
/* ===== CE QUI SUIT EST AJOUTÉ POUR LES AUTRES JEUX. Tout ce qui précède vient de Kayou, le jeu de Théo. ===== */

/* ---------- les huit symboles des joueurs ---------- */
const SYMBOLES=['rond','triangle','carre','etoile','losange','croix','lune','goutte'];
const JOUEURS=['#f0382b','#3f7bff','#ffc91f','#3be02c','#a05aff','#ff8a1f','#1fd6d0','#ff3fa8'];
function traceSymbole(g,nom,x,y,r){if(typeof nom==='number')nom=SYMBOLES[nom%8];const P=l=>{g.beginPath();l.forEach(([a,b],i)=>i?g.lineTo(x+a*r,y+b*r):g.moveTo(x+a*r,y+b*r));g.closePath()};
  if(nom==='rond'){g.beginPath();g.arc(x,y,r*.92,0,7)}else if(nom==='triangle')P([[0,-1.05],[1.05,.8],[-1.05,.8]]);else if(nom==='carre')P([[-.85,-.85],[.85,-.85],[.85,.85],[-.85,.85]]);
  else if(nom==='etoile')P(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?.52:1.15;return[Math.cos(a)*q,Math.sin(a)*q]}));else if(nom==='losange')P([[0,-1.15],[.9,0],[0,1.15],[-.9,0]]);
  else if(nom==='croix')P([[-.36,-1],[.36,-1],[.36,-.36],[1,-.36],[1,.36],[.36,.36],[.36,1],[-.36,1],[-.36,.36],[-1,.36],[-1,-.36],[-.36,-.36]].map(([i,j])=>[(i+j)*.8,(j-i)*.8]));
  else if(nom==='lune'){g.beginPath();g.arc(x-r*.1,y,r,.75,Math.PI*2-.75);g.quadraticCurveTo(x-r*.35,y,x-r*.1+Math.cos(.75)*r,y+Math.sin(.75)*r);g.closePath()}
  else{g.beginPath();g.moveTo(x,y-r*1.15);g.bezierCurveTo(x+r*.5,y-r*.3,x+r*.85,y,x+r*.8,y+r*.35);g.arc(x,y+r*.3,r*.8,.06,Math.PI-.06);g.bezierCurveTo(x-r*.85,y,x-r*.5,y-r*.3,x,y-r*1.15);g.closePath()}}
const slips_=new Map();
function slipCouleur(c,s){const k=c+'|'+s;if(!slips_.has(k))slips_.set(k,toile(512,128,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);if(s===undefined||s===null)return;for(let i=0;i<6;i++){traceSymbole(g,s,(i+.5)*w/6,h*.52,25);g.lineWidth=12;g.lineJoin='round';g.strokeStyle='#2a1710';g.stroke();g.fillStyle='#fff3d6';g.fill()}}));return slips_.get(k)}
/* la pastille du joueur, toujours tournée vers la caméra : à mettre au-dessus de la tête */
function pastille(symbole,couleur,taille=.7){const t=toile(128,128,g=>{g.beginPath();g.arc(64,64,56,0,7);g.fillStyle='#2a1710';g.fill();g.beginPath();g.arc(64,64,47,0,7);g.fillStyle=couleur;g.fill();traceSymbole(g,symbole,64,64,25);g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#2a1710';g.stroke();g.fillStyle='#fff3d6';g.fill()}),m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));m.scale.setScalar(taille);return m}
/* l'anneau de couleur au sol, comme dans Kayou */
function anneau(couleur,r=.9){const m=new T.Mesh(new T.RingGeometry(r*.73,r,28),new T.MeshBasicMaterial({color:couleur,transparent:true,opacity:.95,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.03;return m}

/* ---------- le bonhomme ----------
   tete : 0 à 19, voir SKINS (0 à 7 sont les huit têtes de la plateforme).
   couleur : colore le slip et la peau de bête. symbole : dessiné sur le slip. finesse : 1 comme dans Kayou, .6 pour beaucoup de monde, .4 pour une foule. */
function bonhomme(tete=0,{couleur=null,symbole=null,finesse=1}={}){const av=FIN;FIN=finesse;let p;try{p=creePerso(tete,{couleur,symbole})}finally{FIN=av}
  const f=SKINS[tete].forme||[1,1,1];p.nom=SKINS[tete].nom;p.ms.userData.couleur=couleur||SKINS[tete].bord;p.taille=k=>{p.racine.scale.set(f[0]*1.12*k,f[1]*1.12*k,f[2]*1.12*k);return p};p.taille(1);p.evolue(1);p.pas=0;p.tps=0;
  p.joue=(nom,dt=0,o)=>joue(p,nom,dt,o);p.jette=()=>{p.main.clear();p.racine.removeFromParent();p.racine.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose()});p.mat.dispose();p.ms.dispose()};return p}

/* ---------- les poses ----------
   p.joue(nom, dt, { v, q, tenu, sens, n, force }) à chaque image. Le passage d'une pose à l'autre est adouci tout seul.
   v : vitesse en unités par seconde (marche). q : avancée de 0 à 1 pour un geste bref. tenu : nom d'une arme de FORMES. */
const R_=(o,x,y,z)=>o.rotation.set(x,y,z);
function base(p,v){const m=p,c=Math.min(1,v/4.5),s=Math.sin(p.pas);m.corps.position.set(0,Math.abs(s)*.09*c+Math.sin(p.tps*2.4)*.012,0);R_(m.corps,m.courbe+c*.16,s*.12*c,s*.07*c);m.corps.scale.set(1,1,1);m.main.scale.setScalar(1);R_(m.main,0,0,0);m.tete.scale.setScalar(1);
  R_(m.jg,s*.95*c,0,0);R_(m.jd,-s*.95*c,0,0);R_(m.tete,-m.courbe*.75-c*.06,0,-s*.05*c);R_(m.bg,-s*.8*c,0,-.22);R_(m.bd,s*.8*c-(m.armeNom?.45:0),0,.22);if(m.armeNom)m.main.rotation.x=.5}
const POSES={
  repos:()=>{}, marche:()=>{}, court:()=>{},
  saut:(m,o)=>{const k=o.q??.5;R_(m.corps,-.1+k*.25,0,0);R_(m.bg,-2.3,0,-.7);R_(m.bd,-2.3,0,.7);R_(m.jg,-1.1,0,-.1);R_(m.jd,.5,0,.1);m.corps.scale.set(.95,1.08,.95)},
  accroupi:(m)=>{const s=Math.sin(m.pas)*Math.min(1,m.v_/4.5);R_(m.corps,.95,0,0);m.corps.position.set(0,-.02,-.42);m.corps.scale.set(1.08,.78,1.08);R_(m.jg,-1+s*.5,0,-.25);R_(m.jd,-1-s*.5,0,.25);R_(m.tete,-.85,0,0);R_(m.bg,-1.25+s*.4,0,-.35);R_(m.bd,-1.25-s*.4,0,.35)},
  pousse:(m)=>{const s=Math.sin(m.pas),c=Math.min(1,m.v_/4.5);R_(m.corps,.5+Math.sin(m.tps*9)*.03,0,0);m.corps.position.z=.1;R_(m.bg,-2,.1,-.05);R_(m.bd,-2,-.1,.05);R_(m.tete,-.35,0,0);R_(m.jg,.35+s*.7*c,0,0);R_(m.jd,-.6-s*.7*c,0,0)},
  porte:(m)=>{R_(m.corps,.02,m.corps.rotation.y*.4,Math.sin(m.pas)*.05*Math.min(1,m.v_/4.5));R_(m.bg,-2.95,0,-.12);R_(m.bd,-2.95,0,.12);R_(m.tete,.05,0,0);m.corps.scale.set(1.04,.95,1.04)},
  porteDevant:(m)=>{R_(m.corps,-.05,0,0);R_(m.bg,-1.35,.25,0);R_(m.bd,-1.35,-.25,0);R_(m.tete,.1,0,0)},
  assis:(m)=>{R_(m.corps,.1+Math.sin(m.tps*3)*.04,0,0);R_(m.jg,-1.1,0,-.75);R_(m.jd,-1.1,0,.75);R_(m.bg,-1.05,.35,0);R_(m.bd,-1.05,-.35,0);R_(m.tete,-.05,0,0)},
  vise:(m,o)=>{const k=(1-Math.min(1,o.q??1))**2,f=o.force??.5;R_(m.bd,-1.35-k*f*.7,-.25,.1);m.main.rotation.x=1.45-m.courbe;R_(m.bg,-1.15-k*f*.5,.75-k*.5,0);m.corps.rotation.x-=k*f*.38;m.corps.position.z=-k*f*.3;m.tete.rotation.x-=k*f*.2;m.main.scale.set(1+k*.25,1+k*.25,1-k*f*.2)},
  bande:(m,o)=>{const f=o.force??.5,z=Math.sin(m.tps*50)*.03*f;R_(m.bd,-1.5,-.15,.1);m.main.rotation.x=1.45;R_(m.bg,-1.35,.5+f*.2,-.2-f*.7+z);R_(m.corps,m.courbe-.1-f*.15,-.35*f+z,0)},
  lance:(m,o)=>{const q=Math.min(1,o.q??1),e=sur(Math.min(1,q*1.5)),f=Math.sin(q*Math.PI);R_(m.bd,-3.3+e*3.5,0,.15-f*.5);R_(m.bg,-1.9+e*2.2,0,-.5-f*.4);R_(m.corps,m.courbe-.35+e*.75-(q>.6?(q-.6)*.9:0),-.95+e*1.5-q*.55,-f*.12);m.corps.position.z=f*.42;m.corps.scale.set(1-f*.07,1-f*.1,1+f*.22);m.jg.rotation.x=-.9*f;m.jd.rotation.x=.9*f;m.tete.rotation.x-=f*.25},
  frappe:(m,o)=>{const q=Math.min(1,o.q??1),e=sur(Math.min(1,q*1.35)),f=Math.sin(Math.min(1,q*1.15)*Math.PI),s=o.sens||1;R_(m.bd,-1.5-f*.25,s*(1.55-e*2.9),s*.2);R_(m.corps,m.courbe+f*.32,s*(1.05-e*1.95),-s*f*.14);R_(m.bg,-.6,0,-1-f*.5);m.corps.position.z=f*.5;m.corps.scale.set(1+f*.05,1-f*.1,1+f*.16);m.jg.rotation.x=-s*.8*f;m.jd.rotation.x=s*.8*f;m.main.rotation.x=1.5;m.main.scale.setScalar(1+f*.4)},
  toupie:(m,o)=>{const q=Math.min(1,o.q??1),f=Math.sin(Math.min(1,q*1.15)*Math.PI);R_(m.corps,.12,elan(q)*6.283,0);R_(m.bd,-1.5,-.3,1.1);R_(m.bg,-1.4,0,-1.35);m.corps.position.y=f*.42;m.corps.scale.set(1+f*.12,1-f*.08,1+f*.12);m.main.rotation.x=1.5},
  roule:(m,o)=>{const a=(o.q??0)*(o.tours||2)*6.283;R_(m.corps,a,0,0);m.corps.position.set(0,.75-Math.cos(a)*.75,-Math.sin(a)*.75);m.corps.scale.set(1.08,.8,1.08);m.jg.rotation.x=m.jd.rotation.x=-1.4;m.bg.rotation.x=m.bd.rotation.x=-1.6},
  crie:(m)=>{R_(m.bg,-2.6,0,-.5);R_(m.bd,-2.6,0,.5);m.tete.rotation.x-=.45;m.corps.scale.set(1.06,1.1+Math.sin(m.tps*60)*.02,1.06)},
  touche:(m,o)=>{const k=1-Math.min(1,o.q??0);m.corps.scale.set(1+k*.2,1-k*.2,1+k*.2);m.tete.rotation.x-=k*.4;m.corps.rotation.x-=k*.35;R_(m.bg,-.6*k,0,-.22-k);R_(m.bd,-.6*k,0,.22+k)},
  assomme:(m)=>{const s=Math.sin(m.tps*6);R_(m.corps,.35+s*.05,0,s*.09);R_(m.tete,.15,0,s*.35);R_(m.bg,-.35,0,-.1);R_(m.bd,-.35,0,.1)},
  tombe:(m,o)=>{const q=Math.min(1,o.q??1),h=Math.sin(Math.min(1,q)*Math.PI);R_(m.corps,-q*1.5,0,.12*q);m.corps.position.set(0,.3*q+h*.8,0);R_(m.bg,-2.6*q,0,-.7);R_(m.bd,-2.6*q,0,.7);R_(m.jg,-.5*q,0,-.15);R_(m.jd,.3*q,0,.15)},
  transporte:(m)=>{const s=Math.sin(m.tps*14);R_(m.corps,1.45,0,s*.06);m.corps.position.set(0,.3,-.95);R_(m.bg,-1.3+s*.5,0,-.7);R_(m.bd,-1.3-s*.5,0,.7);R_(m.jg,s*.7,0,-.1);R_(m.jd,-s*.7,0,.1);R_(m.tete,-.9,0,0)},
  scie:(m)=>{const s=Math.sin(m.tps*8);R_(m.corps,.42+s*.12,s*.12,0);m.corps.position.z=s*.12;R_(m.bg,-1.45-s*.35,.35,0);R_(m.bd,-1.45-s*.35,-.35,0);R_(m.jg,-.45,0,0);R_(m.jd,.35,0,0);R_(m.tete,-.3,0,0)},
  corde:(m)=>{const s=Math.sin(m.tps*4);R_(m.corps,-.42-s*.12,0,0);m.corps.position.z=-.12-s*.1;R_(m.bg,-1.15+s*.25,.35,0);R_(m.bd,-1.35+s*.25,-.2,0);R_(m.jg,-.55,0,-.1);R_(m.jd,-.2,0,.1);R_(m.tete,.25,0,0)},
  nage:(m)=>{const s=Math.sin(m.tps*7);R_(m.corps,1.35,0,s*.15);m.corps.position.set(0,.3,-.9);R_(m.bg,-3+s*1.4,0,-.3);R_(m.bd,-3-s*1.4,0,.3);R_(m.jg,s*.5,0,0);R_(m.jd,-s*.5,0,0);R_(m.tete,-1,0,0)},
  fete:(m)=>{const p=m.tps*9;m.corps.position.y=Math.abs(Math.sin(p))*.35;R_(m.bg,-2.8,0,-.4+Math.sin(p*2)*.2);R_(m.bd,-2.8,0,.4-Math.sin(p*2)*.2);R_(m.tete,-.2,0,0)},
  danse:(m,o)=>animeDanse(m,(o.n??0)%8,m.tps), emote:(m,o)=>animeEmote(m,(o.n??0)%8,m.tps)};
POSES.salut=(m)=>animeEmote(m,0,m.tps);
/* les coudes de chaque pose, [gauche, droit] : bras tendus quand la main tient ou pousse quelque chose. Sans entrée : pose de marche */
const COUDES={saut:[-.6,-.6],accroupi:[-.15,-.15],pousse:[-.15,-.15],porte:[-.08,-.08],porteDevant:[0,0],assis:[-.45,-.45],vise:[-.1,0],bande:[0,0],toupie:[0,0],roule:[-1.3,-1.3],crie:[-.5,-.5],touche:[-.6,-.6],assomme:[-.25,-.25],tombe:[-.45,-.45],transporte:[-.5,-.5],scie:[-.1,-.1],nage:[-.25,-.25],fete:[-.55,-.55],danse:[-.4,-.4],emote:[-.4,-.4],salut:[-.4,-.4],
  corde:m=>{const s=Math.sin(m.tps*4);return[-.35-s*.25,-.35-s*.25]},lance:(m,o)=>{const q=Math.min(1,o.q??1);return[-.6,-1.4*(1-Math.min(1,q*2.4))]},frappe:(m,o)=>{const q=Math.min(1,o.q??1);return[-.9,-.9*(1-Math.sin(Math.min(1,q*1.15)*Math.PI))]}};
function plieVers(p,nom,o,v){const l=COUDES[nom],c=Math.min(1,v/4.5),s=Math.sin(p.pas)*c;if(!l){plie(p,c,p.pas,-.22-c*.75+s*.2,p.armeNom?-.12:-.22-c*.75-s*.2);return}
  const[g,d]=typeof l==='function'?l(p,o):l;plie(p,c,nom==='porte'||nom==='porteDevant'||nom==='vise'?p.pas:null,g,d)}
/* la tête que fait le bonhomme dans chaque pose, sauf si le jeu donne humeur : voir HUMEURS dans modeles.js */
const HUMEUR_DE={saut:'surpris',pousse:'effort',porte:'effort',porteDevant:'concentre',vise:'concentre',bande:'effort',lance:'colere',frappe:'colere',toupie:'cri',roule:'mal',crie:'cri',touche:'mal',assomme:'sonne',tombe:'peur',transporte:'peur',scie:'effort',corde:'effort',nage:'effort',fete:'rire',danse:'content',salut:'content'},H_EMOTES=['content','rire','content','honte','nargue','triste','colere','dort'];
const os_=p=>[p.corps,p.tete,p.bg,p.bd,p.jg,p.jd,p.main,p.cg,p.cd,p.gg,p.gd],qa=new T.Quaternion();
function joue(p,nom='repos',dt=0,o={}){const v=o.v??(nom==='marche'?2.6:nom==='court'?6:0);if(o.tenu!==undefined)p.tient(o.tenu||'');p.v_=v;const nouvelle=p.pose!==nom||(nom==='danse'||nom==='emote')&&p.n_!==o.n;
  if(nouvelle){if(p.pose!==undefined&&dt>0){p.de_=os_(p).map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);p.k_=0}p.pose=nom;p.n_=o.n;p.tps=0}
  p.tps+=dt;p.pas+=dt*(3+v*2.3);base(p,v);(POSES[nom]||POSES.repos)(p,o);plieVers(p,nom,o,v);
  p.visage.vit(dt,o.humeur||(nom==='emote'?H_EMOTES[(o.n??0)%8]:HUMEUR_DE[nom])||(v>4.5?'concentre':'neutre'),o.regard||(v>1?[0,0]:undefined));if(v<.5&&(nom==='repos'||nom==='marche'))p.tete.rotation.y+=p.visage.rx*.28;
  if(p.de_){p.k_+=dt/(o.fondu??.1);if(p.k_>=1)p.de_=null;else{const k=p.k_*p.k_*(3-2*p.k_);os_(p).forEach((b,i)=>{const[x,q,s]=p.de_[i];b.position.lerpVectors(x,b.position.clone(),k);qa.copy(b.quaternion);b.quaternion.copy(q).slerp(qa,k);b.scale.lerpVectors(s,b.scale.clone(),k)})}}
  return p}

/* ---------- les bêtes ----------
   type : 'rex', 'raptor', 'ptero', 'trice', 'mammouth', 'sanglier'. couleurs : [corps, taches, ventre, plumes] pour rex et raptor.
   b.anime(dt, { v, gueule }) : les pattes, la mâchoire et les ailes. */
function bete(type,{finesse=1,couleurs=null}={}){const av=FIN;FIN=finesse;let g;try{for(const c of couleurs||[])if(c)GENRES.set(c,2);g=couleurs&&(type==='rex'||type==='raptor')?bipede(...couleurs):creeDino(type)}finally{FIN=av}
  let p=0;g.anime=(dt=0,{v=1,gueule=0}={})=>{p+=dt*10*v;if(g.ailes)g.ailes.forEach((q,k)=>q.rotation.z=(k?1:-1)*(Math.sin(p*.75)*.55+.1));const deux=g.pattes.length<3;g.pattes.forEach((q,k)=>q.rotation.x=v?Math.sin(p+((deux?k===0:k===0||k===3)?0:Math.PI))*(deux?.75:.6):0);if(g.machoire)g.machoire.rotation.x+=((gueule?.18+gueule*.6:.18+Math.sin(p)*.1)-g.machoire.rotation.x)*Math.min(1,dt*16||1)};g.anime(0,{v:0});return g}

/* ---------- beaucoup de monde à la fois ----------
   cuit(objet) : fige un personnage ou une bête dans sa pose du moment, en une seule forme.
   instances(forme, n) : n copies en deux dessins (la forme et son trait). Pour animer une foule : cuire 4 à 8 poses de marche et passer d'une forme à l'autre. */
/* un membre plié devient une forme ordinaire, dans sa pose du moment */
function deforme(q){const g=q.geometry.clone(),p=g.attributes.position,d=g.morphAttributes.position[0],k=q.morphTargetInfluences[0];for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+d.getY(i)*k);g.morphAttributes={};g.morphTargetsRelative=false;g.deleteAttribute('lisse');return g}
function defige(q){const g=q.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,li=g.attributes.lisse,W=g.attributes.skinWeight,v=new T.Vector3(),M_=[0,1].map(i=>q.bindMatrixInverse.clone().multiply(q.skeleton.bones[i].matrixWorld).multiply(q.skeleton.boneInverses[i]).multiply(q.bindMatrix)),N_=M_.map(m=>new T.Matrix3().getNormalMatrix(m)),a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<p.count;i++){const k=W.getY(i);a.fromBufferAttribute(p,i).applyMatrix4(M_[0]);b.fromBufferAttribute(p,i).applyMatrix4(M_[1]);v.lerpVectors(a,b,k);p.setXYZ(i,v.x,v.y,v.z);a.fromBufferAttribute(n,i).applyMatrix3(N_[0]);b.fromBufferAttribute(n,i).applyMatrix3(N_[1]);v.lerpVectors(a,b,k).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  if(li)g.deleteAttribute('lisse');g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');return g}
function cuit(o){const vu=[];o.updateMatrixWorld(true);const inv=o.matrixWorld.clone().invert();const va=(q)=>{if(!q.visible)return;if(q.isMesh&&!q.isInstancedMesh&&q.material.side!==T.BackSide){let g=q.geometry;if(q.isSkinnedMesh)g=defige(q);else if(q.morphTargetInfluences)g=deforme(q);else if(g.attributes.genre){g=g.clone();g.deleteAttribute('lisse')}else g=M(g,q.material.userData.couleur||'#'+q.material.color.getHexString());if(g.index)g=g.toNonIndexed();const m=inv.clone().multiply(q.matrixWorld);g.applyMatrix4(m);vu.push(g)}q.children.forEach(va)};va(o);const g=lisse(soude(vu));vu.forEach(q=>q.dispose());return g}
function instances(g,n,{mat=MAT,trait=TRAIT_FIN,ombre=true}={}){lisse(g);const G_=new T.Group(),a=new T.InstancedMesh(g,mat,n);a.castShadow=ombre;a.receiveShadow=true;a.frustumCulled=false;G_.add(a);G_.corps=a;if(trait){const b=new T.InstancedMesh(g,trait,n);b.instanceMatrix=a.instanceMatrix;b.frustumCulled=false;G_.add(b);G_.trait=b}
  const o=new T.Object3D();G_.place=(i,x,y,z,ry=0,e=1)=>{o.position.set(x,y,z);o.rotation.set(0,ry,0);typeof e==='number'?o.scale.setScalar(e):o.scale.set(...e);o.updateMatrix();a.setMatrixAt(i,o.matrix)};G_.matrice=(i,m)=>a.setMatrixAt(i,m);G_.cache=i=>{o.position.set(0,-999,0);o.scale.setScalar(0);o.updateMatrix();a.setMatrixAt(i,o.matrix)};G_.teinte=(i,c)=>{a.setColorAt(i,new T.Color(c));a.instanceColor.needsUpdate=true};G_.combien=k=>{a.count=k;if(G_.trait)G_.trait.count=k};G_.maj=()=>{a.instanceMatrix.needsUpdate=true};return G_}
/* ce qui brille : lasers, flammes, réacteurs. Sans ombre et sans trait. */
const lueur=(couleur,opacite=1,ajoute=false)=>new T.MeshBasicMaterial({color:couleur,toneMapped:false,transparent:opacite<1||ajoute,opacity:opacite,depthWrite:opacite>=1&&!ajoute,blending:ajoute?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide});

/* ---------- le monde : rendu, lumières, ombres, qualité ----------
   const w = K.monde({ canvas }); w.scene.add(...); w.cam.position.set(...); à chaque image : w.mesure(ms); w.avance(dt); w.dessine(); */
function monde({canvas,qualite='auto',fov=20,ombres=30,fond='#d8b06a',transparent=false}={}){const rendu=new T.WebGLRenderer({canvas,antialias:true,alpha:transparent,powerPreference:'high-performance'});rendu.shadowMap.enabled=true;rendu.shadowMap.type=T.PCFShadowMap;rendu.toneMapping=T.ACESFilmicToneMapping;rendu.toneMappingExposure=.93;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(fov,16/9,1,400),ciel=new T.HemisphereLight('#dfe9ff','#b9783f',1.35),soleil=new T.DirectionalLight('#fff1d6',3.6),contre=new T.DirectionalLight('#9fc4ff',.9),D=new T.Vector3(-18,36,13),C=new T.Vector3(16,14,-22);
  soleil.castShadow=true;soleil.shadow.mapSize.set(2048,2048);soleil.shadow.bias=-.0012;soleil.shadow.normalBias=.12;Object.assign(soleil.shadow.camera,{left:-ombres,right:ombres,top:ombres,bottom:-ombres,near:1,far:140});scene.add(ciel,soleil,contre,soleil.target,contre.target);if(!transparent)scene.background=new T.Color(fond);
  const w={rendu,scene,cam,ciel,soleil,contre,qualite:0,L:0,H:0,
    /* les lumières et les ombres suivent ce point : à appeler quand le décor défile */
    suit(x=0,y=0,z=0){const pas=ombres*2/soleil.shadow.mapSize.x;x=Math.round(x/pas)*pas;z=Math.round(z/pas)*pas;soleil.target.position.set(x,y,z);soleil.position.set(x,y,z).add(D);contre.target.position.set(x,y,z);contre.position.set(x,y,z).add(C)},
    /* change l'heure et le lieu. brume : [couleur, début, fin] */
    ambiance(a={}){if(a.ciel)ciel.color.set(a.ciel);if(a.sol)ciel.groundColor.set(a.sol);if(a.forceCiel!==undefined)ciel.intensity=a.forceCiel;if(a.soleil)soleil.color.set(a.soleil);if(a.force!==undefined)soleil.intensity=a.force;if(a.contre)contre.color.set(a.contre);if(a.forceContre!==undefined)contre.intensity=a.forceContre;if(a.direction){D.set(...a.direction).setLength(42);w.suit(...soleil.target.position)}if(a.fond&&scene.background)scene.background.set(a.fond);if(a.brume!==undefined)scene.fog=a.brume?new T.Fog(...a.brume):null;if(a.exposition)rendu.toneMappingExposure=a.exposition},
    /* 0 belle, 1 moyenne, 2 rapide : sans grain ni trait */
    regle(q){w.qualite=q;detail.value=q<2?DETAIL:0;for(const m of[TRAIT,TRAIT_FIN,TRAIT_GROS])m.visible=q<2;const o=q?1024:2048;if(soleil.shadow.mapSize.x!==o){soleil.shadow.mapSize.set(o,o);soleil.shadow.map?.dispose();soleil.shadow.map=null}w.taille(w.L,w.H)},
    taille(l=innerWidth,h=innerHeight){w.L=l||innerWidth;w.H=h||innerHeight;rendu.setPixelRatio(Math.min(devicePixelRatio||1,[1.75,1,.8][w.qualite]));rendu.setSize(w.L,w.H,false);cam.aspect=w.L/w.H;cam.updateProjectionMatrix()},
    /* en automatique : deux secondes sous 40 images par seconde, et on enlève un peu de détail. Après vingt secondes fluides on le remet, deux fois au plus :
       un ralentissement passager n'abîme plus l'image pour toute la soirée. */
    mesure(ms){if(qualite!=='auto'||document.hidden||!(ms>0&&ms<1500))return;if((repit-=ms)>0)return;moy+=(ms-moy)*.06;lent=moy>25?lent+ms:0;calme_=moy<19?calme_+ms:0;
      if(lent>2000&&w.qualite<2){lent=calme_=0;moy=16;repit=2500;w.regle(w.qualite+1)}else if(calme_>20000&&w.qualite>0&&remises<2){remises++;lent=calme_=0;moy=16;repit=2500;w.regle(w.qualite-1)}},
    avance(dt){temps.value+=dt;vitFlammes()}, dessine(){rendu.render(scene,cam)},
    ecran(x,y,z){v_.set(x,y,z).project(cam);return[(v_.x+1)/2*w.L,(1-v_.y)/2*w.H]}};
  const v_=new T.Vector3();let moy=16,lent=0,repit=4000,calme_=0,remises=0;w.taille();w.suit();if(qualite!=='auto')w.regle(+qualite||0);return w}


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

return{T,matiere,toon,detail,MAT,TRAIT,TRAIT_FIN,TRAIT_GROS,contour,lueur,GENRES,G,M,soude,pose,lisse,plat,secoue,boule,tube,cone,boite,pilule,pic,tour,boyau,meche,dalle,caillasse,mesa,toile,bruitR,nuance,melange,hasard,pioche,borne,ecartAngle,
jambes:v=>{JAMBES=v},objet,FORMES,SKINS,PEAUX_BETE,texSlip,bonhomme,joue,POSES,pantin:creePantin,bete,bipede,patteDe,oeil,cuit,instances,avecFinesse:(f,g)=>{const a=FIN;FIN=f;try{return g()}finally{FIN=a}},
herbe:herbe_,agave,buisson,fleurs,cactus,crane,rocher,pilier,touffeHerbe,torche,ombreSol,murDalles,solPeint,texSol,neigeSur,neige:q=>{q=Math.max(.001,q);for(const m of caps){const e=m.userData.e;m.visible=q>.04;m.scale.set(e[0]*q,e[1]*q,e[2]*q)}},matHerbe,matNeige,GRES,DESSUS,TOITS,TONS,VERTS,BOIS,BOIS2,OS,LIEN,SILEX,SILEX2,CORDE,FER,FER2,SAISONS,
SYMBOLES,JOUEURS,traceSymbole,pastille,anneau,effets:creeEffets,monde,temps,paysage,creeSol,ombresNuages:creeOmbresNuages}})();
