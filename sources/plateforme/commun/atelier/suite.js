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
