/* LE JEU : les joueurs, les coups, les tirs, les morts qui font évoluer. */
const etat={mode:'menu',t:0,compte:0,prochaineBete:10,fini:0,vitesse:1};
const joueurs=[],tirs=[],objets=[],betes=[],textes=[];
solVif=creeSol(scene);const nuagesSol=creeOmbresNuages(scene,{l:90,h:64});
const enJeu=()=>etat.mode==='jeu'||etat.mode==='essai';
const armeDe=j=>j.tmp?(RAMASSE[j.tmp]||ARMES[j.tmp.vol]):j.arme?armeNiv(j.niv):null;
const cleArme=j=>j.tmp?(typeof j.tmp==='string'?j.tmp:ARMES[j.tmp.vol].nom):j.arme?armeNiv(j.niv).nom:'';
const degats=(a,j)=>a.k+a.m*atqDe(j.niv);

function creeJoueur(i){const anneau=new T.Mesh(new T.RingGeometry(.66,.9,28),new T.MeshBasicMaterial({color:COULEURS[i],transparent:true,opacity:.95,depthWrite:false}));anneau.rotation.x=-Math.PI/2;anneau.position.y=.03;
  /* la flèche du tir chargé : elle s'allonge et rougit tant qu'on maintient */
  const fleche=new T.Group(),mf=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.92,depthWrite:false,depthTest:false,side:T.DoubleSide}),tige=new T.Mesh(new T.PlaneGeometry(.34,1).rotateX(-Math.PI/2).translate(0,0,.5),mf),pointe=new T.Mesh(new T.CircleGeometry(.55,3).rotateZ(-Math.PI/2).rotateX(-Math.PI/2),mf);fleche.add(tige,pointe);fleche.position.set(0,.07,.8);fleche.visible=false;tige.renderOrder=pointe.renderOrder=4;Object.assign(fleche,{tige,pointe,mf});
  const b=document.createElement('div');b.className='barre';b.style.setProperty('--c',COULEURS[i]);b.innerHTML='<i></i>';b.hidden=true;$('bulles').append(b);
  const j={i,anneau,fleche,barre:b,ctrl:!i?'c0':i<4?'robot':'rien',etat:'absent',skin:-1};habille(j,i);return j}
/* change le skin d'un joueur : on jette l'ancien modèle et on fabrique le nouveau */
function habille(j,k){if(j.skin===k)return;const vu=j.m?.racine.visible;if(j.m){j.m.racine.remove(j.anneau,j.fleche);scene.remove(j.m.racine);jette(j.m)}
  j.skin=k;j.m=creePerso(k);j.m.racine.add(j.anneau,j.fleche);scene.add(j.m.racine);if(vu!==undefined)j.m.racine.visible=vu;j.m.evolue(1);PERSOS[j.i]={...SKINS[k],couleur:COULEURS[j.i]};portraits[j.i]=portraitsSkin[k]||'';
  const d=grottes[j.i].drapeau.material;d.map=texSlip(k).clone();d.map.repeat.set(.5,1);d.needsUpdate=true}
function jette(m){m.main.clear();m.racine.traverse(o=>o.geometry?.dispose());m.mat.dispose();m.ms.dispose()}
let portraits=[];const portraitsSkin=[];
for(let i=0;i<MAXJ;i++)joueurs.push(creeJoueur(i));

/* ---------- textes qui sautent à l'écran ---------- */
const v3=new T.Vector3();
function ecran(x,y,z){if(etat.mode==='essai'){const s=salleDe(x,z),G=grille(),w=innerWidth/G.c,h=innerHeight/G.l;v3.set(x,y,z).project(vueEssai(s));return[(v3.x+1)/2*w+(s.i%G.c)*w,(1-v3.y)/2*h+(s.i/G.c|0)*h]}v3.set(x,y,z).project(cam);return[(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight]}
function onomatopee(t,x,y,z,c='#fff',s=26,d=.8){const e=document.createElement('div');e.className='cri';const q=document.createElement('span');q.textContent=t;e.append(q);e.style.setProperty('--c',c);e.style.setProperty('--s',Math.max(16,s*innerHeight/760));e.style.setProperty('--d',d+'s');$('bulles').append(e);const o={e,x,y,z,v:d};textes.push(o);const[a,b]=ecran(x,y,z);e.style.transform=`translate(${a}px,${b}px)`}
function annonce(t,sous='',d=1.2,petit=false){const a=$('annonce');a.className=petit?'petit':'';a.textContent='';const s=document.createElement('span');s.textContent=t;if(sous){const q=document.createElement('small');q.textContent=sous;s.append(q)}a.append(s);clearTimeout(annonce.h);annonce.h=setTimeout(()=>a.textContent='',d*1000)}

/* ---------- partie ---------- */
function lancePartie(garde){const manche=garde==='manche';if(garde!==true&&!manche)tireArmes();finEssai();vide();regleArene(joueurs.filter(j=>j.ctrl!=='rien').length);planteDecor();etat.mode='jeu';etat.compte=3.2;etat.t=0;etat.prochaineBete=hasard(12,16);etat.prochainP=3.5;etat.fini=0;saison.i=0;saison.t=0;etat.mort=0;
  for(const j of joueurs){j.tenue=null;j.m.racine.visible=true;if(j.ctrl==='rien'){j.etat='absent';j.m.racine.visible=false;continue}
    const c=COINS[j.i];Object.assign(j,{etat:'vivant',niv:1,pv:pvDe(1),pvMax:pvDe(1),x:c.sx,z:c.sz,y:0,vx:0,vz:0,a:Math.atan2(-c.sx,-c.sz),inv:1.5,victoires:manche?j.victoires:0,touches:manche?j.touches:0,morts:manche?j.morts:0,manches:manche?j.manches:0,robot:null,rang:0,dernier:false,taille:1});equipe(j)}
  if(!seul())for(let k=Math.round(14*foule());k-->0;)semeObjet();objectif(true);cam.position.copy(vueJeu.p);ecrans();majHud(true);for(const j of joueurs)if(j.etat!=='absent'&&j.ctrl!=='robot')onomatopee(courtCtrl(j.ctrl),j.x,3.9,j.z,PERSOS[j.i].couleur,24,5)}
function vide(){videEvenements();videPouvoirs();videEffets();for(const l of[tirs,objets,betes]){for(const o of l){scene.remove(o.m);if(o.piste)scene.remove(o.piste)}l.length=0}for(const t of textes)t.e.remove();textes.length=0}
const DUREE_A=.32,DUREE_F=.3,MECHE0=.45,MECHE=1.65; // durées des gestes, et de la mèche quand quelqu'un meurt
function equipe(j){otePouvoir(j);Object.assign(j,{arme:true,tmp:null,coups:0,gele:0,lent:0,petit:0,poison:null,charge:0,envie:0,appui:false,danse:null,emote:0,gelable:0,mun:armeNiv(j.niv).chargeur||0,retour:0,cd:.2,cdm:0,cdr:0,roule:0,combo:0,toupie:false,tourbillon:0,cache:false,calme:0,attaque:0,frappe:0,flash:0,file:[],etourdi:0});j.m.evolue(j.niv,ordre.length)}
function semeObjet(type=Math.random()<.72?'caillou':'branche'){for(let n=0;n<40;n++){const x=hasard(-W+1.5,W-1.5),z=hasard(-H+1.5,H-1.5);if(obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.6))continue;poseObjet(type,x,z);return}}
function poseObjet(type,x,z,ex={}){const m=objet(typeof type==='number'?ARMES[type].nom:type);m.scale.setScalar(1.25);m.position.set(x,typeof type==='number'?.18:.16,z);m.rotation.y=ex.a??hasard(6);if(ARMES[type]?.rot==='z')m.rotation.x=.45;scene.add(m);const o={type,x,z,m,t:0,...ex};objets.push(o);return o}
const prenable=(j,o)=>o.t>.25&&(typeof o.type==='string'?!armeDe(j):o.de===j?!j.arme:!armeDe(j));
function ramasse(j,o){objets.splice(objets.indexOf(o),1);scene.remove(o.m);if(typeof o.type==='number'&&o.de===j){j.arme=true;j.tmp=null}else if(typeof o.type==='number'){j.tmp={vol:o.type};onomatopee('PIQUÉ !',j.x,2.4,j.z,PERSOS[j.i].couleur,22)}else if(o.type==='caillou'&&armeNiv(j.niv)===ARMES[0])j.arme=true;else{j.tmp=o.type;j.coups=RAMASSE[o.type].coups||0}j.cd=Math.max(j.cd,.12);BRUIT.ramasse(j.x)}

/* ---------- attaques ---------- */
function vise(j,a){let m=j.ctrl==='robot'?0:j.ctrl[0]==='m'?.2:.4,ang=j.a;const base=j.a;for(const e of cibles(j)){if(e===j||e.etat!=='vivant'||e.cache)continue;const d=dist(e,j);if(d>a.portee+1)continue;const b=Math.atan2(e.x-j.x,e.z-j.z),q=Math.abs(ecartAngle(b,base));if(q<m){m=q;ang=b}}return ang}
function attaque(j,ang){const a=armeDe(j);if(!a||j.cd>0||j.roule>0)return;if(a.chargeur&&!j.tmp&&j.mun<=0)return;
  j.a=ang??vise(j,a);j.cd=a.cd*(j.ctrl==='robot'&&!a.chargeur?1.15:1);j.attaque=DUREE_A;j.calme=0;fait(j,'tir');const n=a.gerbe||1,triple=aPouv(j,'triple');BRUIT.lancer(a,j.x,j.i);
  if(a.rafale)for(let k=1;k<a.rafale;k++)j.file.push([k*.09,a]);
  for(let k=0;k<n;k++){const g=n>1?(k-(n-1)/2)*a.ecart+hasard(-.02,.02):a.chargeur?hasard(-a.ecart,a.ecart):0;tire(j,a,j.a+g);if(triple)for(const s of[-1,1])tire(j,a,j.a+g+s*.3,true)}
  const fx=Math.sin(j.a),fz=Math.cos(j.a);if(a.lance)arcCoup(j,1.1,1,false,PERSOS[j.i].couleur);else if(!a.bras&&a.balle!=='flamme')etoile(j.x+fx*1.5,1.15,j.z+fz*1.5,a.feu?'#ffb02e':'#ffe9b0',a.flamme===2?1.5:.6);
  if(a.flamme){const f=a.flamme===2;eclate(j.x+fx*1.3,1,j.z+fz*1.3,['#fff3c4','#ffc93c','#ff7a2a'],f?16:5,f?6:4,f?.2:.12,.25);if(f)eclate(j.x+fx*1.6,1,j.z+fz*1.6,'#f3ece2',9,2.5,.34,.7);j.vx-=fx*(f?5:1);j.vz-=fz*(f?5:1);secousse=Math.max(secousse,f?.2:.05);onomatopee(a.crie,j.x+fx*1.7,2,j.z+fz*1.7,'#ffc93c',f?30:19,.45)}
  if(a.balle!=='flamme')vibre(j.ctrl,a.feu?.5:.2,90);
  if(a.lance){if(j.tmp)j.tmp=null;else{j.arme=false;j.retour=etat.mode==='essai'?Math.min(1.5,a.retour):a.retour}}if(a.chargeur&&!j.tmp){j.mun--;if(j.mun<=0)j.retour=a.recharge}}
const geoSillage=new T.BufferGeometry();geoSillage.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,0,0,-1]),3));const matSil=['#fff6dc','#ffb02e'].map(c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false}));
/* une arme en cloche retombe sur celui qu'on vise, sinon au bout de sa portée */
function chutePortee(j,a,ang){let d=a.portee,m=.35;for(const e of cibles(j)){if(e===j||e.etat!=='vivant'||e.cache)continue;const q=Math.abs(ecartAngle(Math.atan2(e.x-j.x,e.z-j.z),ang)),l=dist(e,j);if(q<m&&l<a.portee+1){m=q;d=l-.7}}return borne(d,2.2,a.portee)}
function tire(j,a,ang,bis){const nom=a.balle||a.nom,corps=nom==='flamme'?flammeche():objet(nom),m=new T.Group(),fx=Math.sin(ang),fz=Math.cos(ang),v=a.v*VIT_TIR,portee=a.cloche?chutePortee(j,a,ang):a.portee;corps.scale.setScalar(a.balle?1.4:1.25);m.add(corps);
  if(!a.cloche&&a.balle!=='flamme'){const sil=new T.Mesh(geoSillage,a.feu?matSil[1]:matSil[0]);sil.scale.set(a.r*1.5,1,Math.max(1.1,v*.1));m.add(sil)}
  if(a.cloche){const Z=zone(j),cx=borne(j.x+fx*(portee+.7),Z.x0,Z.x1),cz=borne(j.z+fz*(portee+.7),Z.z0,Z.z1);const c=new T.Mesh(new T.RingGeometry(.88,1,34),matEffet(PERSOS[j.i].couleur,.9));c.rotation.x=-Math.PI/2;c.position.set(cx,.05,cz);effet(c,portee/v,(q,t)=>{q.scale.setScalar(a.zone*(1.25-t*.25));q.material.opacity=.45+.45*t})}
  const type=a===RAMASSE.caillou||a===RAMASSE.branche?a.nom.toLowerCase():ARMES.indexOf(a);
  const p={x:j.x+fx*.7,y:1.05,z:j.z+fz*.7,vx:fx*v,vz:fz*v,v,ang,reste:portee,tout:portee,a,type,de:j,niv:j.niv,bis,rebonds:a.rebond||0,deg:degats(a,j)*(aPouv(j,'champi')?1.25:1),m,o:corps,vus:new Set(),perces:new Set()};
  m.position.set(p.x,p.y,p.z);m.rotation.y=ang;scene.add(m);tirs.push(p)}
const flammeche=()=>{const g=new T.Group();matFlamme.forEach((q,k)=>{const c=new T.Mesh(geoGaz,q);c.scale.setScalar(k?.15:.25);c.position.y=k*.16;g.add(c)});return g};
/* ce qu'une arme fait en plus des dégâts */
function malus(e,a,par){if(e.pantin||e.etat!=='vivant'||etat.fini)return;const dit=(t,c)=>onomatopee(t,e.x,3,e.z,c,24,.8);
  if(a.gele)gele(e,a.gele);if(a.lent&&!(e.lent>0)){e.lent=a.lent;dit('LIGOTÉ !','#e6c48c')}if(a.poison)empoisonne(e,a.poison,par)}
function gele(e,d){if(e.gelable>etat.t||e.etat!=='vivant'||e.pantin)return;e.gele=d;e.gelable=etat.t+d+1.4;e.vx*=.2;e.vz*=.2;onomatopee('GELÉ !',e.x,3,e.z,'#a8e4ff',28,.8);bruit('glace',.7,1.1,{x:e.x});eclate(e.x,1,e.z,['#e3f8ff','#79c8f2'],10,3,.2,.5)}
function empoisonne(e,d,par){if(e.pantin||e.etat!=='vivant')return;if(!e.poison)onomatopee('BEURK !',e.x,3,e.z,'#a8d44a',24,.8);if(seul())d=.6;e.poison={t:Math.max(d,e.poison?.t||0),k:.5,par}}
function frappe(j){if(j.cdm>0||j.roule>0)return;const a=armeDe(j);j.combo=etat.t-(j.dernierCoup??-9)<.95?(j.combo+1)%3:0;j.dernierCoup=etat.t;j.toupie=j.combo===2;j.sens2=j.combo===1?-1:1;const geant=aPouv(j,'champi')?1.45:1,al=(1.6+(a?.allonge||0)+(j.toupie?.35:0))*geant,ouv=j.toupie?3.2:1.1;j.cdm=j.toupie?.65:COUP_CD;j.frappe=j.toupie?.4:DUREE_F;j.calme=0;if(j.ctrl!=='robot'){let m=1,g=j.a;for(const e of cibles(j))if(e!==j&&e.etat==='vivant'&&!e.cache&&dist(e,j)<al+.7){const b=Math.atan2(e.x-j.x,e.z-j.z),q=Math.abs(ecartAngle(b,j.a));if(q<m){m=q;g=b}}j.a=g}
  j.vx+=Math.sin(j.a)*5;j.vz+=Math.cos(j.a)*5;BRUIT.coup(j.x);arcCoup(j,al,j.sens2,j.toupie,a?'#fff6d8':'#cfe6ff');if(j.toupie)poussiere(j.x,j.z,8,3);let eu=false;fait(j,'coup');
  for(const e of cibles(j)){if(e===j||e.etat!=='vivant')continue;const d=dist(e,j);if(d>al+.45||Math.abs(ecartAngle(Math.atan2(e.x-j.x,e.z-j.z),j.a))>ouv)continue;
    const g=Math.atan2(e.x-j.x,e.z-j.z);eu=true;/* à mains vides on frappe un peu moins fort, mais on pousse plus loin */if(blesse(e,degatsCoup(j.niv,!!a)*(geant>1?1.5:1)*(j.toupie?1.25:1),j,g,(j.toupie||!a?13:8)*geant)&&!a&&!e.pantin){e.etourdi=Math.max(e.etourdi,.18);BRUIT.pousse(e.x);poussiere(e.x,e.z,6)}}
  if(eu&&j.tmp==='branche'&&--j.coups<=0){j.tmp=null;eclate(j.x,1,j.z,'#7a4a26',8);BRUIT.perce(j.x)}}
function blesse(e,d,par,ang,pousse){if(e.pantin)return tapePantin(e,d,par,ang);if(par?.petit>0)d*=.55;if(seul())d=1;if(etat.mode==='essai')d=Math.max(0,Math.min(d,e.pv-1));if(e.etat!=='vivant'||e.inv>0||e.roule>0||etat.fini)return false;
  if(aPouv(e,'os')){BRUIT.cling(e.x);onomatopee('CLONG !',e.x,2.4,e.z,'#fff3d2',26,.7);etoile(e.x,1.3,e.z,'#fff3d2',1);eclate(e.x,1.2,e.z,'#efe4c6',8,5);e.vx+=Math.sin(ang)*pousse*.5;e.vz+=Math.cos(ang)*pousse*.5;e.inv=.25;if(--e.pouv.n<=0)otePouvoir(e);return true}
  e.pv-=d;if(e.gele>0)e.gele=Math.min(e.gele,.25);if(par&&par.etat==='vivant'&&aPouv(par,'vampire')){par.pv=Math.min(par.pvMax,par.pv+(seul()?1:d*.6));eclate(par.x,1.6,par.z,'#ff5a7a',5,2,.16,.6)}etoile(e.x-Math.sin(ang)*.3,1.35,e.z-Math.cos(ang)*.3,PERSOS[e.i].couleur,.7+Math.min(.9,d/e.pvMax*1.6));if(pousse>7&&!e.y)solVif?.marque(e.x+Math.sin(ang)*1.1,e.z+Math.cos(ang)*1.1,1.25,{type:1,a:ang-Math.PI/2,force:.42});if(d>e.pvMax*.18)etat.gel=Math.max(etat.gel||0,.02);e.vx+=Math.sin(ang)*pousse;e.vz+=Math.cos(ang)*pousse;e.flash=.14;e.calme=0;e.danse=null;e.charge=0;if(seul()){e.inv=.8;/* toucher quelqu'un rend un cœur */if(par&&par!==e&&par.etat==='vivant'&&par.pv<par.pvMax){par.pv=Math.min(par.pvMax,par.pv+1);onomatopee('+1 ♥',par.x,3.2,par.z,'#ff5a7a',28,1);bruit('pop',.6,1.5,{x:par.x})}}e.cache=false;e.etourdi=Math.max(e.etourdi,.08);secousse=Math.max(secousse,.05+d*.018);BRUIT.touche(e.x,d);vibre(e.ctrl,.3+d*.06);
  eclate(e.x,1.1,e.z,['#ffffff','#ffc93c',PERSOS[e.i].couleur],7+d|0,5);onomatopee(seul()||d>e.pvMax*.22?pioche(AIES):'-'+Math.max(1,Math.round(d/e.pvMax*100)),e.x+hasard(-.4,.4),2.2,e.z,d>5?'#ffc93c':'#fff',d>5?28:20,.65);if(par)par.touches++;
  const f=$('hud').children[e.i];if(f){f.classList.remove('aie');void f.offsetWidth;f.classList.add('aie')}
  if(e.pv<=.01)meurt(e,par,ang);return true}
function meurt(e,par,ang){e.pv=0;e.morts++;if(par)par.victoires++;e.etat='mort';e.t=0;e.chute=ang;e.sens=Math.random()<.5?-1:1;e.tic=0;otePouvoir(e);BRUIT.prout(e.i,e.x);for(let k=0;k<10;k++)eclate(e.x,.6,e.z,['#a8c44a','#c9d87a','#8aa83a'],1,2.2,.32,.9,.3);secousse=Math.max(secousse,.35);etat.gel=.04;eclate(e.x,1,e.z,['#fff',PERSOS[e.i].couleur,'#ffc93c'],22,7,.18,.7);onomatopee(pioche(['PROUUUT !','PROUT !','PRRRRT !']),e.x,2.6,e.z,PERSOS[e.i].couleur,38,1);
  if(e.niv>=ordre.length){e.dernier=true}if(e.tmp)e.tmp=null;vibre(e.ctrl,1,350)}
function apresMort(e){if(e.niv>=ordre.length){e.etat='elimine';e.m.racine.visible=false;eclate(e.x,.5,e.z,'#f3ece2',16,3,.3,.9);const r=joueurs.filter(j=>j.etat!=='absent'&&j.etat!=='elimine');e.rang=r.length+1;BRUIT.elimine(e.i,e.x);if(r.length>1)annonce(PERSOS[e.i].nom+' est éliminé !','Il en reste '+r.length,1.8);verifieFin();return}
  e.etat='grotte';e.t=0;e.niv++;e.pvMax=pvDe(e.niv);e.pv=e.pvMax;const c=COINS[e.i];eclate(e.x,.6,e.z,'#f3ece2',10,2.5,.3,.6);e.x=c.x+c.dx*.9;e.z=c.z+c.dz*.9;e.y=0;e.vx=e.vz=0;e.a=Math.atan2(c.dx,c.dz);equipe(e);e.m.racine.visible=false}
function verifieFin(){const r=joueurs.filter(j=>j.etat!=='absent'&&j.etat!=='elimine');if(r.length<=1&&!etat.fini){etat.fini=2.4;etat.roi=r[0];if(r[0]){const g=r[0];g.rang=1;g.manches=(g.manches||0)+1;g.danse={n:Math.random()*DANSES.length|0,t:0};const encore=seul()&&g.manches<+cfg.manches;annonce(PERSOS[g.i].nom+(encore?' gagne la manche !':' a gagné !'),encore?g.manches+' sur '+cfg.manches:'',2.3)}BRUIT.fin(r[0]?.i)}}

/* ---------- un pas de jeu ---------- */
function avance(dt){if(etat.mode==='essai')return avanceEssai(dt);
  if(etat.gel>0){etat.gel-=dt;return}
  if(etat.compte>0){const n=Math.ceil(etat.compte-.2);etat.compte-=dt;if(n!==etat.dit){etat.dit=n;if(n>0){annonce(String(n),n===3?'Chacun sa grotte, chacun son slip':'',.95);BRUIT.compte(n)}else{annonce('OUGA !','',.7);BRUIT.depart()}}if(etat.compte>.2){neuf.clear();for(const p of pads)if(p)p.neufs=[];for(const j of joueurs)anime(j,dt,0);return}}
  etat.t+=dt;saison.t+=dt;if(saison.t>=SAISON_DUREE){saison.t=0;saison.i=(saison.i+1)%4;const s=SAISONS[saison.i];annonce(s.nom,s.effet,1.8,true);BRUIT.saison(saison.i)}
  if(etat.fini>0){etat.fini-=dt;if(etat.fini<=0){etat.fini=0;if(seul()&&!(etat.roi?.manches>=+cfg.manches))lancePartie('manche');else finPartie();return}}
  for(const j of joueurs)vitJoueur(j,dt);vitTirs(dt);vitObjets(dt);vitBetes(dt);vitPouvoirs(dt);neuf.clear();for(const p of pads)if(p)p.neufs=[]}
function vitJoueur(j,dt){if(j.etat==='absent'||j.etat==='elimine')return;j.t=(j.t||0)+dt;
  if(j.etat==='mort'){j.x+=Math.sin(j.chute)*5*dt*Math.max(0,1-j.t*1.4);j.z+=Math.cos(j.chute)*5*dt*Math.max(0,1-j.t*1.4);borneJ(j);const n=j.t<MECHE0?0:1+((j.t-MECHE0)/(MECHE-MECHE0)*3|0);if(n!==j.tic&&n<4){j.tic=n;onomatopee(String(4-n),j.x,3.2,j.z,n===3?'#ff4a2a':'#ffc93c',40+n*8,.42);BRUIT.tic(j.x,n)}
    if(j.t>=MECHE){const rayon=2.9;boum(j.x,j.z,rayon,['#fff3c4',PERSOS[j.i].couleur,'#ff7a2a']);BRUIT.explose(j.x);onomatopee('BOUM !',j.x,2.4,j.z,'#ff7a2a',38,.7);if(!j.dernier)for(const e of joueurs)if(e!==j&&e.etat==='vivant'&&dist(e,j)<rayon+.3)blesse(e,e.pvMax*.28,j,Math.atan2(e.x-j.x,e.z-j.z),15);apresMort(j);return}anime(j,dt,0);return}
  if(j.etat==='grotte'){const g=grottes[j.i];g.lueur.material.opacity=Math.min(1,j.t)*(.55+.45*Math.sin(j.t*18));if(j.t>.95){g.lueur.material.opacity=0;j.etat='vivant';j.m.racine.visible=true;j.inv=1.8;const c=COINS[j.i];j.vx=c.dx*13;j.vz=c.dz*13;j.sort=.3;BRUIT.grotte(j.x);poussiere(j.x,j.z,14,4);const a=armeNiv(j.niv);onomatopee(a.nom+' !',c.sx,3.1,c.sz,PERSOS[j.i].couleur,34,1.5);onomatopee('Niveau '+j.niv+' sur '+ordre.length,c.sx,1.7,c.sz,'#fff',19,1.7)}return}
  let o=j.ctrl==='robot'?pense(j,dt):lisJoueur(j.ctrl);if(j.gele>0)o={...RIEN};
  for(const k of['cd','cdm','cdr','inv','attaque','frappe','flash','etourdi','sort','gele','lent','petit'])if(j[k]>0)j[k]-=dt;vitPouvoir(j,dt);if(aPouv(j,'cafe')){j.cd-=dt*.4;j.cdm-=dt*.4}
  if(j.poison){const p=j.poison;p.t-=dt;p.k-=dt;if(Math.random()<dt*9)eclate(j.x+hasard(-.4,.4),1.6,j.z,['#a8d44a','#6f8a3a'],1,1,.14,.6,.8);if(p.k<=0){p.k=.5;blesse(j,j.pvMax*.035,p.par,0,0);if(j.etat!=='vivant')return}if(p.t<=0)j.poison=null}
  if(!j.arme){j.retour-=dt;if(j.retour<=0){j.arme=true;const v=objets.find(q=>q.de===j);if(v){objets.splice(objets.indexOf(v),1);scene.remove(v.m)}if(!j.tmp)j.cd=Math.max(j.cd,.1)}}
  else if(armeNiv(j.niv).chargeur&&j.mun<=0){j.retour-=dt;if(j.retour<=0){j.mun=armeNiv(j.niv).chargeur;BRUIT.ramasse(j.x)}}
  for(let k=j.file.length-1;k>=0;k--){j.file[k][0]-=dt;if(j.file[k][0]<=0){const a=j.file[k][1];j.file.splice(k,1);tire(j,a,j.a+hasard(-a.ecart,a.ecart));BRUIT.lancer(a,j.x)}}
  /* la roulade : un seul appui, et on esquive tout pendant qu'on roule */
  const l=Math.hypot(o.x,o.z);
  /* un appui un peu trop tôt n'est pas perdu : il part dès que possible */
  j.veutRoule=o.saut||o.roule?.14:Math.max(0,(j.veutRoule||0)-dt);j.veutCoup=o.coup?.14:Math.max(0,(j.veutCoup||0)-dt);
  if(j.veutRoule>0&&j.cdr<=0&&j.roule<=0){j.veutRoule=0;vibre(j.ctrl,.2,40);const n=l>.2?Math.atan2(o.x,o.z):j.a;j.roule=ROULE_D;j.cdr=aPouv(j,'boule')?.55:1;j.choque=null;j.a=n;j.frappe=0;j.charge=0;j.danse=null;BRUIT.roule(j.x);BRUIT.proutRoule(j.i,j.x);eclate(j.x-Math.sin(n)*.5,.7,j.z-Math.cos(n)*.5,['#a8c44a','#c9d87a','#8aa83a'],9,2.4,.3,.6,.3);fait(j,'roule');j.calme=0}
  const s=SAISONS[saison.i];const gl=s.glisse||surGlace(j);const vm=VIT_PERSO*s.vit*(aPouv(j,'cafe')?1.45:1)*(j.lent>0?.42:1)*(j.charge>CHARGE_MIN?.5:1);
  if(j.roule>0){j.roule-=dt;const q=ROULE_V*(aPouv(j,'boule')?1.35:1)*(.62+.38*Math.min(1,j.roule/ROULE_D*2.2));j.vx=Math.sin(j.a)*q;j.vz=Math.cos(j.a)*q;vitRoule(j)}
  else{/* on démarre en douceur, on s'arrête net mais sans à-coup, et une poussée s'amortit vite */
    const vite=Math.hypot(j.vx,j.vz),acc=(gl?2.8:vite>vm*1.2?13:l>.1?9.5:12.5)*(j.etourdi>0||j.sort>0?.15:1),k=1-Math.exp(-acc*dt);j.vx+=(o.x*vm-j.vx)*k;j.vz+=(o.z*vm-j.vz)*k;
    if(o.vx||o.vz)j.a+=ecartAngle(Math.atan2(o.vx,o.vz),j.a)*(1-Math.exp(-24*dt));else if(l>.2&&j.attaque<=0&&j.frappe<=0)j.a+=ecartAngle(Math.atan2(o.x,o.z),j.a)*(1-Math.exp(-(j.charge>CHARGE_MIN?7:13)*dt))}
  j.x+=j.vx*dt;j.z+=j.vz*dt;if(!(j.sort>0))borneJ(j);
  if(etat.mode==='jeu')for(const e of joueurs)if(e.i>j.i&&e.etat==='vivant'){const dx=e.x-j.x,dz=e.z-j.z,d=Math.hypot(dx,dz)||.01;if(d<.95){const q=(.95-d)/2/d;j.x-=dx*q;j.z-=dz*q;e.x+=dx*q;e.z+=dz*q;if(!(j.sort>0))borneJ(j);if(!(e.sort>0))borneJ(e)}}
  /* cachette */
  const h=herbes.some(h=>Math.hypot(h.x-j.x,h.z-j.z)<h.r-.15);if(h&&!j.herbe)BRUIT.herbe(j.x);j.herbe=h;j.calme=l<.1&&Math.hypot(j.vx,j.vz)<.9?j.calme+dt:0;const fant=aPouv(j,'fantome')&&j.attaque<=0&&j.frappe<=0&&!(j.flash>0),c=fant||h&&j.calme>.35;if(c&&!fant)fait(j,'cache');if(c&&!j.cache&&!fant)onomatopee('chut…',j.x,1.9,j.z,'#dff5b8',17,.7);j.cache=c;
  if(o.cri&&!(j.cdc>etat.t)){j.cdc=etat.t+.7;j.calme=0;j.cri=.45;onomatopee(pioche(CRIS),j.x,2.9,j.z,PERSOS[j.i].couleur,aPouv(j,'cri')?56:40,1.1);if(aPouv(j,'cri'))superCri(j);else BRUIT.cri(j.i,j.x);fait(j,'cri')}if(j.cri>0)j.cri-=dt;
  if(j.veutCoup>0&&j.cdm<=0&&j.roule<=0){j.veutCoup=0;j.danse=null;frappe(j)}vitGestes(j,o,l,dt);if(seul())vitCharge(j,o,dt);else if(o.tir){j.danse=null;attaque(j,o.vise)}
  for(const q of objets)if(Math.hypot(q.x-j.x,q.z-j.z)<.95&&prenable(j,q)){ramasse(j,q);break}
  anime(j,dt,Math.hypot(j.vx,j.vz))}
/* on sort du décor puis on reste dans l'arène, plusieurs fois de suite : ainsi un coin entre un rocher et un mur ne coince personne */
const RJ=.46;
function borneJ(j){const Z=zone(j);for(let n=0;n<4;n++){let bouge=false;for(const o of obstacles){let dx=j.x-o.x,dz=j.z-o.z,d=Math.hypot(dx,dz)||.01;const r=o.r+RJ;if(d<r-.0005){if(o.dur===4&&o.coin){const ex=-Math.sign(o.x),ez=-Math.sign(o.z);if(dx*ex+dz*ez<=0){dx=ex;dz=ez;d=Math.SQRT2}}j.x=o.x+dx/d*r;j.z=o.z+dz/d*r;bouge=true;const v=(j.vx*dx+j.vz*dz)/d;if(v<0){j.vx-=dx/d*v;j.vz-=dz/d*v}}}
    if(j.x<Z.x0+RJ){j.x=Z.x0+RJ;if(j.vx<0)j.vx=0;bouge=true}if(j.x>Z.x1-RJ){j.x=Z.x1-RJ;if(j.vx>0)j.vx=0;bouge=true}if(j.z<Z.z0+RJ){j.z=Z.z0+RJ;if(j.vz<0)j.vz=0;bouge=true}if(j.z>Z.z1-RJ){j.z=Z.z1-RJ;if(j.vz>0)j.vz=0;bouge=true}if(!bouge)break}}
function tourneTir(p,ang){p.ang=ang;p.vx=Math.sin(ang)*p.v;p.vz=Math.cos(ang)*p.v;p.m.rotation.y=ang}
/* un rebond : on repart en miroir. nx, nz : la direction du mur vers nous */
function rebondit(p,nx,nz){if(p.rebonds<=0)return false;const q=p.vx*nx+p.vz*nz;if(q>=0)return true;p.rebonds--;p.vus.clear();tourneTir(p,Math.atan2(p.vx-2*q*nx,p.vz-2*q*nz));bruit('boing',.4,1.7,{x:p.x,max:.4});eclate(p.x,p.y,p.z,'#e6c48c',4,3,.1,.3);return true}
function demiTour(p){p.retourne=true;p.vus.clear();p.perces.clear();p.reste=60}
function vitTirs(dt){for(let i=tirs.length-1;i>=0;i--){const p=tirs[i],a=p.a,v=p.v,n=Math.max(1,Math.ceil(v*dt/.35));let fin=false,choc=false,rendu_=false;const Z=zone(p.de);p.age=(p.age||0)+dt;
    if(p.retourne){if(p.de.etat!=='vivant'||p.age>4)fin=true;else tourneTir(p,Math.atan2(p.de.x-p.x,p.de.z-p.z))}
    for(let k=0;k<n&&!fin;k++){p.x+=p.vx*dt/n;p.z+=p.vz*dt/n;p.reste-=v*dt/n;
      if(p.retourne&&dist(p,p.de)<.9){fin=rendu_=true;break}
      if(!a.cloche&&!p.retourne)for(const o of obstacles){if(o.mou||Math.hypot(o.x-p.x,o.z-p.z)>o.r+a.r*.5)continue;if(o.dur<=a.perce){if(!p.perces.has(o)){p.perces.add(o);eclate(p.x,1,p.z,['#6fae3c','#8a5a38','#9d8f84'].slice(o.dur-1,o.dur),9,4);BRUIT.perce(p.x)}}else{const d=dist(p,o)||.01;if(rebondit(p,(p.x-o.x)/d,(p.z-o.z)/d))break;if(a.revient){demiTour(p);BRUIT.mur(p.x);break}fin=choc=true;break}}
      if(!fin&&!a.cloche)for(const e of cibles(p.de)){if(e===p.de||e.etat!=='vivant'||p.vus.has(e)||Math.hypot(e.x-p.x,e.z-p.z)>a.r+.52)continue;if(blesse(e,p.deg,p.de,p.ang,a.pousse)){p.vus.add(e);malus(e,a,p.de);if(!(a.perce>=2||a.traverse||a.revient))fin=true}}
      if(!fin&&!a.cloche)for(const b of betes)if(!b.vol&&Math.hypot(b.x-p.x,b.z-p.z)<b.r){if(a.revient&&!p.retourne)demiTour(p);else if(!p.retourne)fin=choc=true}
      if(!p.retourne){const nx=p.x<Z.x0+.05?1:p.x>Z.x1-.05?-1:0,nz=p.z<Z.z0+.05?1:p.z>Z.z1-.05?-1:0;if((nx||nz)&&!fin){if(p.rebonds>0){if(nx)rebondit(p,nx,0);if(nz&&p.rebonds>0)rebondit(p,0,nz);p.x=borne(p.x,Z.x0+.06,Z.x1-.06);p.z=borne(p.z,Z.z0+.06,Z.z1-.06)}else if(a.revient)demiTour(p);else fin=choc=true}
        if(p.reste<=0&&!fin){if(a.revient)demiTour(p);else fin=true}}}
    const q=borne(1-p.reste/p.tout,0,1);p.y=a.cloche?1.05-q*.8+Math.sin(q*Math.PI)*(1.6+p.tout*.17):a.revient||a.rebond?1.05:a.lance?1.05+Math.sin(q*Math.PI)*.5-q*.7:1.05-q*.25;p.m.position.set(p.x,p.y,p.z);if(a.rot==='x')p.o.rotation.x+=dt*13;else if(a.rot==='y')p.o.rotation.y+=dt*17;else if(a.rot==='z')p.o.rotation.z+=dt*8;
    if(a.balle==='flamme'){p.m.scale.setScalar(.5+q*1.3);p.o.rotation.z+=dt*9}
    if(a.trace&&Math.random()<dt*60)eclate(p.x,p.y,p.z,a.trace,1,.3,a.boum?.16:.07,a.boum?.3:.12,0);
    if(fin){if(a.zone){const r=a.zone;if(a.boum){boum(p.x,p.z,r);BRUIT.explose(p.x);onomatopee('BOUM !',p.x,2.4,p.z,'#ff7a2a',34,.6)}else if(a.splotch){eclate(p.x,.4,p.z,['#c9d68a','#8fbf3a'],14,4,.18,.6);bruit('splotch',.7,1.1,{x:p.x});onde(p.x,p.z,r+.4,'#a8d44a')}else{eclate(p.x,.4,p.z,['#857d75','#a0948a','#e6c48c'],18,6,.2,.6);secousse=Math.max(secousse,.18);BRUIT.touche(p.x,9);onde(p.x,p.z,r+.6,'#e6c48c')}
        for(const e of cibles(p.de))if(e!==p.de&&!p.vus.has(e)&&e.etat==='vivant'&&dist(e,p)<r+.4&&blesse(e,p.deg*(a.cloche?1:.65),p.de,Math.atan2(e.x-p.x,e.z-p.z),a.cloche||a.boum?a.pousse:7))malus(e,a,p.de);
        if(a.nuage)poseNuage(p.x,p.z,a.nuage,p.de,2.6,1.7)}
      else if(choc&&a.balle!=='flamme'){eclate(p.x,p.y,p.z,a.gele?['#e3f8ff','#79c8f2']:['#e6d6bf','#a0948a'],6,3,.1,.35);etoile(p.x,p.y,p.z,'#e6c48c',.45);BRUIT.mur(p.x)}else if(a.lance&&!rendu_)poussiere(p.x,p.z,3);
      if(rendu_&&!p.bis){const j=p.de;if(!j.arme&&armeNiv(j.niv)===a){j.arme=true;BRUIT.ramasse(j.x)}}
      if(a.lance&&!a.jete&&!p.bis&&!(p.type!==0&&typeof p.type==='number'&&p.de.arme)){const o={x:p.x-p.vx/v*.4,z:p.z-p.vz/v*.4};for(let q=0;q<4;q++){for(const b of obstacles){const d=dist(o,b)||.01;if(d<b.r+.6){o.x=b.x+(o.x-b.x)/d*(b.r+.6);o.z=b.z+(o.z-b.z)/d*(b.r+.6)}}o.x=borne(o.x,Z.x0+.55,Z.x1-.55);o.z=borne(o.z,Z.z0+.55,Z.z1-.55)}poseObjet(p.type===0?'caillou':p.type,o.x,o.z,{a:p.ang,de:p.type?p.de:null,vieux:true})}
      scene.remove(p.m);tirs.splice(i,1)}}}
/* le lance-pierre : un appui bref tire court ; si on maintient, la flèche grandit et on tire loin en relâchant */
function vitCharge(j,o,dt){if(j.roule>0||j.gele>0){j.charge=0;return}let ang=null,lache=false;
  if(j.ctrl==='robot'){const e=j.robot?.but;if(!(j.charge>0)){if(!o.tir||j.cd>0)return;j.charge=.001;j.vise_=e&&dist(e,j)<6.2?.04:hasard(.45,.95);return}
    j.charge+=dt;if(e){const N=ORDIS[cfg.ordis],v=tirCharge(force(j.vise_)).v*VIT_TIR,t=dist(e,j)/v;ang=Math.atan2(e.x+e.vx*t*N.vise-j.x,e.z+e.vz*t*N.vise-j.z)+(j.robot.err||0)*.7;j.a+=ecartAngle(ang,j.a)*(1-Math.exp(-9*dt))}lache=j.charge>=j.vise_}
  /* un appui bref pendant que l'arme se recharge n'est pas perdu : il part dès que possible */
  else if(o.tir){j.appui=true;if(j.charge>0||j.cd<=0){const a=j.charge||0;j.charge=a+dt;if(a<CHARGE_MIN&&j.charge>=CHARGE_MIN){j.danse=null;bruit('ressort',.35,.8,{x:j.x,max:.5})}if(a<CHARGE_MAX&&j.charge>=CHARGE_MAX){bruit('tic',.6,1.6,{x:j.x});vibre(j.ctrl,.5,120)}}return}
  else{if(j.appui&&!(j.charge>0))j.envie=.3;j.appui=false;if(j.envie>0){j.envie-=dt;if(j.cd<=0){j.charge=.01;j.envie=0}}lache=j.charge>0}
  if(!lache)return;const f=force(j.charge),a=tirCharge(f);j.charge=0;j.danse=null;j.a=ang??(f>0?viseFin(j,a,.09):vise(j,a));j.cd=a.cd;j.attaque=DUREE_A;j.calme=0;fait(j,f>0?'charge':'tir');BRUIT.lancePierre(f,j.x);
  tire(j,a,j.a);if(aPouv(j,'triple'))for(const s of[-1,1])tire(j,a,j.a+s*.25,true);
  if(f>0){const fx=Math.sin(j.a),fz=Math.cos(j.a);etoile(j.x+fx*1.3,1.1,j.z+fz*1.3,'#ffe9b0',.6+f*.5);j.vx-=fx*f*4;j.vz-=fz*f*4;secousse=Math.max(secousse,f*.12)}vibre(j.ctrl,.2+f*.5,90)}
const force=c=>borne((c-CHARGE_MIN)/(CHARGE_MAX-CHARGE_MIN),0,1);
/* au tir chargé, la visée n'aide presque pas : ça part là où montre la flèche */
function viseFin(j,a,m){let ang=j.a;for(const e of cibles(j)){if(e===j||e.etat!=='vivant'||e.cache)continue;const b=Math.atan2(e.x-j.x,e.z-j.z),q=Math.abs(ecartAngle(b,j.a));if(q<m){m=q;ang=b}}return ang}
function peintFleche(j){const F=j.fleche,v=enJeu()&&j.etat==='vivant'&&j.charge>CHARGE_MIN&&!j.cache;F.visible=v;if(!v)return;const f=force(j.charge),l=1.6+f*4.6;F.tige.scale.set(1+f*.5,1,l);F.pointe.position.z=l+.2;F.pointe.scale.setScalar(1+f*.5);F.mf.color.set('#fff3c4').lerp(cF.set('#ff3a1c'),f);F.mf.opacity=f>=1?.75+.25*Math.sin(temps.value*30):.9}
const cF=new T.Color();

/* ---------- danses et emotes ---------- */
const DANSES=['Le slip qui bouge','Le poulet','La toupie','Le robot','Le balancier','Le cosaque','Le disco','La chenille'];
const EMOTES=[['👋','Coucou !','salut'],['😂','HA HA HA !','rire'],['👏','Bravo !','bravo'],['🤦','Pfff…','honte'],['😜','Même pas mal !','nargue'],['😭','Bouhouhou !','pleure'],['💪','Viens là !','muscle'],['😴','Ronpiche…','dodo']];
function danse(j){j.danse={n:j.danse?(j.danse.n+1)%DANSES.length:Math.random()*DANSES.length|0,t:0};j.emote=0;j.attaque=j.frappe=0;onomatopee(DANSES[j.danse.n]+' !',j.x,3.5,j.z,PERSOS[j.i].couleur,24,1.2);BRUIT.danse(j.danse.n,j.x);fait(j,'danse')}
function emote(j){j.ne=j.ne===undefined?Math.random()*EMOTES.length|0:(j.ne+1)%EMOTES.length;j.emote=1.7;j.danse=null;const[e,t,s]=EMOTES[j.ne];bulleEmote(j,e,t);BRUIT.emote(s,j.i,j.x);fait(j,'emote')}
function bulleEmote(j,e,t){const d=document.createElement('div');d.className='bulle';const q=document.createElement('span'),b=document.createElement('b');b.textContent=e;q.append(b,t);d.style.setProperty('--c',PERSOS[j.i].couleur);d.append(q);$('bulles').append(d);const o={e:d,suit:j,v:1.7,x:j.x,y:3.4,z:j.z};textes.push(o);const[x,y]=ecran(j.x,3.4,j.z);d.style.transform=`translate(${x}px,${y}px)`}
function vitGestes(j,o,l,dt){if(o.danse&&!(j.charge>CHARGE_MIN)&&j.roule<=0&&!(j.gele>0))danse(j);if(o.emote&&!(j.gele>0))emote(j);if(j.danse&&(l>.25||j.gele>0)){j.danse=null}if(j.danse){j.calme=0;const b=j.danse.t*2|0;j.danse.t+=dt;if((j.danse.t*2|0)!==b)bruit('bois',.16,b%2?1.5:1.1,{x:j.x,var_:0})}if(j.emote>0)j.emote-=dt}
/* chaque danse déplace le corps et les membres ; t est le temps en secondes, au rythme de deux battements par seconde */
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
function vitObjets(dt){if(seul())return;for(let i=objets.length-1;i>=0;i--){const o=objets[i];o.t+=dt;if(typeof o.type==='number'&&o.t>7){scene.remove(o.m);objets.splice(i,1)}}
  etat.semer=(etat.semer||0)-dt;if(etat.semer<=0){etat.semer=1.5;if(objets.filter(o=>o.type==='caillou').length<12*foule())semeObjet('caillou');else if(objets.filter(o=>o.type==='branche').length<5*foule())semeObjet('branche');else if(objets.length>34*foule()){const o=objets.shift();scene.remove(o.m)}}}

/* ---------- animation des bonshommes ---------- */
const elan=q=>1-(1-q)**3, sur=q=>1+2.7*(q-1)**3+1.7*(q-1)**2; // départ vif ; et dépassement avant de se poser
/* D'un geste à l'autre, le corps glisse en 0,07 s au lieu de sauter. Un choc reçu et le recul d'une arme restent secs. */
const FONDU=.07,MEMBRES=['corps','tete','bg','bd','jg','jd','main','cg','cd','gg','gd'];
function fondPose(j,dt,v){const m=j.m,ar=armeDe(j),vu=j.vuPose||(j.vuPose=new Float32Array(39)),de=j.dePose||(j.dePose=new Float32Array(39));
  const geste=j.etat==='mort'?1:j.flash>0?2:j.tourbillon>0?3:j.roule>0?4:j.frappe>0?10+j.dernierCoup:j.cri>0?5:j.danse?6:j.emote>0?7:j.charge>CHARGE_MIN?8:j.attaque>0&&ar&&(ar.lance||ar.bras)?9:0;
  /* coudes et genoux selon le geste */
  {const c=Math.min(1,v/4.5),s=Math.sin(j.pas)*c,tend=(d,D)=>Math.sin(Math.min(1,(1-d/D)*1.15)*3.14159);if(geste===0||geste===9||geste===8){const arme=geste===8||geste===0&&j.m.armeNom;plie(m,c,j.pas,geste===8?0:geste===9?-.6:-.22-c*.75+s*.2,geste===8?0:geste===9?-1.4*(1-Math.min(1,(1-j.attaque/DUREE_A)*2.4)):arme?-.08:-.22-c*.75-s*.2)}
    else if(geste>=10)plie(m,c,null,j.toupie?0:-.9,j.toupie?0:-.9*(1-tend(j.frappe,DUREE_F)));else plie(m,c,null,geste===4?-1.3:-.45,geste===4?-1.3:-.45)}
  m.visage.vit(dt,geste===1?(j.t>MECHE0?'peur':'sonne'):geste===2?'mal':geste===3?'peur':geste===4?'effort':geste>=10||geste===9?'colere':geste===5?'cri':geste===6?'content':geste===7?['content','rire','content','honte','nargue','triste','colere','dort'][j.ne]:j.fete?'rire':j.etourdi>.25?'sonne':j.gele>0?'peur':geste===8?'concentre':v>4.5?'concentre':'neutre',v>1||geste?[0,0]:undefined);if(geste===0&&v<.5&&!j.fete)m.tete.rotation.y+=m.visage.rx*.28;
  if(geste!==j.geste){j.fondu=j.geste===undefined||geste===1||geste===2?0:FONDU;j.geste=geste;de.set(vu)}
  let k=0;if(j.fondu>0){j.fondu-=dt;k=Math.max(0,j.fondu/FONDU);k=k*k*(3-2*k)}
  let i=0;for(const n of MEMBRES){const r=m[n].rotation;if(k>0)r.set(r.x+ecartAngle(de[i],r.x)*k,r.y+ecartAngle(de[i+1],r.y)*k,r.z+ecartAngle(de[i+2],r.z)*k);vu[i++]=r.x;vu[i++]=r.y;vu[i++]=r.z}
  for(const q of [m.corps.position,m.corps.scale]){if(k>0)q.set(q.x+(de[i]-q.x)*k,q.y+(de[i+1]-q.y)*k,q.z+(de[i+2]-q.z)*k);vu[i++]=q.x;vu[i++]=q.y;vu[i++]=q.z}}
function anime(j,dt,v){const m=j.m,r=m.racine;j.pas=(j.pas||0)+dt*(3+v*2.3);const p=j.pas,c=Math.min(1,v/4.5),t=j.pas*.35;r.position.set(j.x,0,j.z);r.rotation.y=j.a;
  const gros=aPouv(j,'champi')?1.55:j.petit>0?.6:1;j.taille=(j.taille||1)+(gros-(j.taille||1))*Math.min(1,dt*9);{const f=PERSOS[j.i].forme||[1,1,1],k=1.12*j.taille;r.scale.set(f[0]*k,f[1]*k,f[2]*k)}peintFleche(j);
  m.corps.position.set(0,Math.abs(Math.sin(p))*.09*c+Math.sin(t*2)*.012,0);m.corps.rotation.set(m.courbe+c*.16,Math.sin(p)*.12*c,Math.sin(p)*.07*c);m.corps.scale.set(1,1,1);m.main.scale.setScalar(1);
  m.jg.rotation.x=Math.sin(p)*.95*c;m.jd.rotation.x=-Math.sin(p)*.95*c;m.tete.rotation.set(-m.courbe*.75-c*.06,0,-Math.sin(p)*.05*c);
  m.bg.rotation.set(-Math.sin(p)*.8*c,0,-.22);const tenu=cleArme(j);m.tient(tenu);const ar=armeDe(j),feu=tenu&&ar&&!ar.lance&&!ar.bras;m.main.rotation.set(0,0,0);
  if(feu){/* armes qu'on pointe : le recul part d'un coup et se rattrape doucement */
    const k=j.attaque>0?(j.attaque/DUREE_A)**2:0,fort=ar.rec||.4;m.bd.rotation.set(-1.35-k*fort*.7,-.25,.1);m.main.rotation.x=1.45-m.courbe;m.bg.rotation.set(-1.15-k*fort*.5,.75-k*.5,0);m.corps.rotation.x-=k*fort*.38;m.corps.position.z=-k*fort*.3;m.tete.rotation.x-=k*fort*.2;m.main.scale.set(1+k*.25,1+k*.25,1-k*fort*.2);
    if(ar.joues&&k>0){m.tete.scale.set(1+k*.22,1-k*.08,1+k*.12)}else m.tete.scale.setScalar(1)}
  else{m.tete.scale.setScalar(1);m.bd.rotation.set(Math.sin(p)*.8*c-(tenu?.45:0),0,.22);m.main.rotation.x=tenu?.5:0;
    if(j.attaque>0){/* lancer : le bras fouette, le corps se tord et tout le poids part vers l'avant */
      const q=1-j.attaque/DUREE_A,e=sur(Math.min(1,q*1.5)),f=Math.sin(q*3.14159);m.bd.rotation.set(-3.3+e*3.5,0,.15-f*.5);m.bg.rotation.set(-1.9+e*2.2,0,-.5-f*.4);m.corps.rotation.set(m.courbe-.35+e*.75-(q>.6?(q-.6)*.9:0),-.95+e*1.5-q*.55,-f*.12);m.corps.position.z=f*.42;m.corps.scale.set(1-f*.07,1-f*.1,1+f*.22);m.jg.rotation.x=-.9*f;m.jd.rotation.x=.9*f;m.tete.rotation.x-=f*.25}}
  if(j.charge>CHARGE_MIN){/* on bande l'élastique : bras devant, l'autre tire en arrière et tremble */
    const f=force(j.charge),z=Math.sin(temps.value*50)*.03*f;m.bd.rotation.set(-1.5,-.15,.1);m.main.rotation.x=1.45;m.bg.rotation.set(-1.35,.5+f*.2,-.2-f*.7+z);m.corps.rotation.set(m.courbe-.1-f*.15,-.35*f+z,0)}
  if(j.danse)animeDanse(m,j.danse.n,j.danse.t);else if(j.emote>0&&!(v>1.5))animeEmote(m,j.ne,1.7-j.emote);
  if(j.frappe>0){/* coup : armé très court, grand balayage, puis le poids suit. Le troisième est une toupie. */
    const D=j.toupie?.4:DUREE_F,q=1-j.frappe/D,e=sur(Math.min(1,q*1.35)),f=Math.sin(Math.min(1,q*1.15)*3.14159),s=j.sens2||1;
    if(j.toupie){m.corps.rotation.set(.12,elan(q)*6.283,0);m.bd.rotation.set(-1.5,-.3,1.1);m.bg.rotation.set(-1.4,0,-1.35);m.corps.position.y=f*.42;m.corps.scale.set(1+f*.12,1-f*.08,1+f*.12)}
    else{m.bd.rotation.set(-1.5-f*.25,s*(1.55-e*2.9),s*.2);m.corps.rotation.set(m.courbe+f*.32,s*(1.05-e*1.95),-s*f*.14);m.bg.rotation.set(-.6,0,-1.0-f*.5);m.corps.position.z=f*.5;m.corps.scale.set(1+f*.05,1-f*.1,1+f*.16);m.jg.rotation.x=-s*.8*f;m.jd.rotation.x=s*.8*f}
    m.main.rotation.x=1.5;m.main.scale.setScalar(1+f*.4)}
  if(j.cri>0){const k=aPouv(j,'cri')?1.12:1;m.bg.rotation.set(-2.6,0,-.5);m.bd.rotation.set(-2.6,0,.5);m.tete.rotation.x-=.45;m.corps.scale.set(1.06*k,1.1*k+Math.sin(j.cri*60)*.02,1.06*k)}
  if(j.roule>0){const q=1-j.roule/ROULE_D,a=q*12.566;m.corps.rotation.set(a,0,0);m.corps.position.set(0,.75-Math.cos(a)*.75,-Math.sin(a)*.75);m.corps.scale.set(1.08,.8,1.08);m.jg.rotation.x=m.jd.rotation.x=-1.4;m.bg.rotation.x=m.bd.rotation.x=-1.6}
  if(j.flash>0){const k=j.flash/.14;m.corps.scale.set(1+k*.2,1-k*.2,1+k*.2);m.tete.rotation.x-=k*.4}
  if(j.tourbillon>0){j.tourbillon-=dt;m.corps.rotation.y+=j.tourbillon*26;m.corps.position.y+=Math.sin(Math.min(1,j.tourbillon/.6)*3.14)*1.6;m.bg.rotation.z=-1.5;m.bd.rotation.z=1.5}
  if(j.etourdi>.25){m.tete.rotation.z+=Math.sin(j.etourdi*22)*.3}
  if(j.etat==='mort'){/* il tombe, il gonfle au rythme du décompte, et boum */
    const q=Math.min(1,j.t*3.2),g=borne((j.t-MECHE0)/(MECHE-MECHE0),0,1),b=Math.abs(Math.sin(j.t*7.85))*g;r.rotation.y=j.chute+Math.PI;m.corps.rotation.set(-q*1.5,j.t<.35?j.t*7*j.sens:j.sens*.4,0);m.corps.position.y=.25*q+Math.sin(Math.min(1,j.t*2.6)*3.14)*1.1+g*.25;m.bg.rotation.set(-2.6*q,0,-.7-g*.5);m.bd.rotation.set(-2.6*q,0,.7+g*.5);m.jg.rotation.x=-.5*q;m.jd.rotation.x=.3*q;m.tient('');m.corps.scale.set(1+g*.4+b*.16,1+g*.22+b*.1,1+g*.65+b*.2)}
  if(j.fete&&j.danse)j.danse.t+=dt;else if(j.fete){m.corps.position.y=Math.abs(Math.sin(p*1.4))*.35;m.bg.rotation.set(-2.8,0,-.4+Math.sin(p*2)*.2);m.bd.rotation.set(-2.8,0,.4-Math.sin(p*2)*.2)}
  if(j.etat==='mort'&&j.t>MECHE0)m.teinte('#ff2a10',.55*Math.max(0,Math.sin(j.t*16)));else if(j.flash>0)m.teinte('#ffffff',.8);else if(j.inv>0&&enJeu()&&j.etat==='vivant')m.teinte(PERSOS[j.i].couleur,.2+.2*Math.sin(j.inv*22));else if(j.gele>0)m.teinte('#5ac8ff',.75);else if(j.poison)m.teinte('#7ad02a',.3+.12*Math.sin(p));else if(aPouv(j,'vampire'))m.teinte('#c01040',.25);else if(aPouv(j,'piment'))m.teinte('#ff3a10',.22+.1*Math.sin(p));else if(aPouv(j,'os'))m.teinte('#ffe9b0',.16);else m.teinte('#000000',0);
  fondPose(j,dt,v);
  m.corps.visible=!j.cache;j.anneau.visible=!j.cache&&j.etat==='vivant'&&enJeu()}

/* ---------- affichage ---------- */
function majHud(tout){const h=$('hud');if(tout){const n=joueurs.filter(j=>j.etat!=='absent').length;for(const e of[h,$('saison')])e.classList.toggle('foule',n>4);h.innerHTML=joueurs.map(j=>`<div class="fiche" style="--c:${PERSOS[j.i].couleur}" ${j.etat==='absent'?'hidden':''}><img alt="" src="${portraits[j.i]||''}"><div class="nom">${PERSOS[j.i].nom}<em>${j.ctrl==='robot'?'':courtCtrl(j.ctrl)}</em><b></b><div class="vies${seul()?' tours':''}${ordre.length>12?' fin':''}">${(seul()?Array(+cfg.manches).fill(0):ordre).map(()=>'<i></i>').join('')}</div></div><div class="pv"></div></div>`).join('')}
  joueurs.forEach((j,i)=>{if(j.etat==='absent')return;const f=h.children[i],pc=Math.max(j.pv>0?1:0,Math.round(j.pv/j.pvMax*100)),cle=pc+'|'+j.niv+'|'+j.etat+'|'+j.manches;if(f.cle===cle)return;f.cle=cle;const out=j.etat==='elimine';f.classList.toggle('out',out);if(seul())f.querySelector('.pv').innerHTML=Array.from({length:COEURS},(_,k)=>`<u class="${k<j.pv-.01&&!out?'on':''}"></u>`).join('');else f.querySelector('.pv').textContent=out?'K.-O.':pc+'%';f.querySelector('b').textContent=seul()?'':armeNiv(j.niv).nom;f.querySelectorAll('i').forEach((q,k)=>q.className=(seul()?k<(j.manches||0):!out&&k<j.niv)?'on':'')});
  const s=SAISONS[saison.i],r=Math.ceil(SAISON_DUREE-saison.t),t=(r/60|0)+':'+String(r%60).padStart(2,'0');if($('saison').cle!==t+s.nom){$('saison').cle=t+s.nom;$('saison').firstElementChild.textContent=s.nom;$('saison').lastElementChild.textContent=t}}
/* à plus de quatre, les fiches couvrent presque tout le bord : celle qui cache un joueur devient transparente */
function degageFiches(){const l=joueurs.filter(j=>j.etat==='vivant'&&!j.cache).map(j=>[ecran(j.x,0,j.z),ecran(j.x,2.6,j.z)]);for(const f of $('hud').children){if(f.hidden)continue;const{left:x,top:y,width:w,height:h}=f.getBoundingClientRect();f.classList.toggle('claire',l.some(([p,t])=>p[0]>x-14&&p[0]<x+w+14&&p[1]>y&&t[1]<y+h))}}
function dessine(dt=0){temps.value+=dt;if(etat.mode!=='pause')vitEffets(dt);nuagesSol.va(temps.value,.3-.14*saison.neige);vitSaison(dt||.001);vitGrains(dt);
  if(etat.mode==='jeu'||etat.mode==='pause'){secousse=Math.max(0,secousse-dt*1.3);const s=Math.min(.28,secousse*.6);{const dx=hasard(-s,s),dz=hasard(-s,s);cam.position.set(vueJeu.p.x+dx,vueJeu.p.y,vueJeu.p.z+dz);cam.lookAt(vueJeu.c.x+dx,0,vueJeu.c.z+dz)}cam.updateMatrixWorld()}
  for(const g of grottes){g.drapeau.rotation.y=Math.sin(temps.value*2.4+g.position.x)*.25}
  for(const j of joueurs){const v=enJeu()&&j.etat==='vivant'&&!j.cache;j.barre.hidden=!v;if(v){const[a,b]=ecran(j.x,j.y+3.1,j.z);j.barre.firstChild.style.background='';j.barre.style.transform=`translate(${a|0}px,${b|0}px)`;j.barre.firstChild.style.transform=`scaleX(${Math.max(0,j.pv/j.pvMax)})`}}
  if(etat.mode==='jeu'&&nbCoins>4)degageFiches();
  for(let i=textes.length-1;i>=0;i--){const t=textes[i];t.v-=dt;if(t.suit&&t.v>0){const j=t.suit,[a,b]=ecran(j.x,3.4,j.z);t.e.style.transform=`translate(${a|0}px,${b|0}px)`}if(t.v<=0){t.e.remove();textes.splice(i,1)}}
  if(etat.mode==='jeu')majHud();if(etat.mode==='essai')dessineEssai();else rendu.render(scene,cam)}
