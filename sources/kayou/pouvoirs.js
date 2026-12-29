/* LES POUVOIRS : ils traversent l'arène en flottant et s'en vont si personne ne les attrape. */
const POUVOIRS={
 cafe:{nom:'Café',dit:'CAFÉ !',c:'#c98a4a',d:8},           // court et tire plus vite
 eclair:{nom:'Éclair',dit:'ÉCLAIR !',c:'#ffe14a',d:0},     // la foudre tombe sur les autres
 cri:{nom:'Super cri',dit:'SUPER CRI !',c:'#ff7ad0',d:12,n:3}, // le cri devient une attaque, trois fois
 viande:{nom:'Gigot',dit:'MIAM !',c:'#ff9a7a',d:0},        // rend de la vie
 os:{nom:'Armure d\'os',dit:'ARMURE !',c:'#fff3d2',d:12,n:2},  // bloque deux coups
 piment:{nom:'Piment',dit:'ÇA PIIIQUE !',c:'#ff4a2a',d:6},   // laisse du feu derrière soi
 champi:{nom:'Champignon',dit:'GÉANT !',c:'#ff5a5a',d:8},    // grandit et tape moitié plus fort
 glace:{nom:'Souffle glacé',dit:'GLAGLA !',c:'#8fdcff',d:0},   // gèle tous les autres un instant
 fantome:{nom:'Fantôme',dit:'BOUUUH !',c:'#dfe6ff',d:7},       // invisible tant qu'on n'attaque pas
 ostour:{nom:'Os tournants',dit:'TOURNICOTI !',c:'#ffe9b0',d:8}, // trois os tournent autour et blessent
 boule:{nom:'Boule de bowling',dit:'STRIKE !',c:'#7a6aff',d:10}, // la roulade percute les autres
 haricot:{nom:'Haricots',dit:'PROUT TOXIQUE !',c:'#a8d44a',d:10}, // chaque roulade laisse un nuage qui empoisonne
 vampire:{nom:'Dents de vampire',dit:'SLURP !',c:'#ff3a5a',d:10}, // blesser rend de la vie
 triple:{nom:'Triple tir',dit:'FOIS TROIS !',c:'#ffb02e',d:7},   // chaque tir part en trois
 escargot:{nom:'Escargot',dit:'TROP LENTS !',c:'#d9a86a',d:0},   // ralentit tous les autres
 bazar:{nom:'Bazar',dit:'BAZAR !',c:'#ff9adf',d:0},             // tout le monde échange sa place
 pluie:{nom:'Pluie de feu',dit:'SUR VOS TÊTES !',c:'#ff7a2a',d:0}, // une météorite pour chaque adversaire
 rikiki:{nom:'Potion rikiki',dit:'RIKIKI !',c:'#c98aff',d:0}};     // les autres rapetissent et tapent moins fort
const DIT_P={cafe:'tu cours et tu attaques plus vite',eclair:'la foudre tombe sur tous les autres',cri:'tes trois prochains cris repoussent et blessent',viande:'tu récupères de la vie',os:'elle bloque deux coups',piment:'tu laisses du feu derrière toi',champi:'tu deviens géant et tu tapes moitié plus fort',glace:'tous les autres gèlent un instant',fantome:'tu es invisible tant que tu n\'attaques pas',ostour:'trois os tournent autour de toi et blessent',boule:'ta roulade renverse ceux qu\'elle touche',haricot:'chaque roulade lâche un nuage qui empoisonne',vampire:'tu reprends de la vie en blessant les autres',triple:'chaque tir part en trois',escargot:'tous les autres marchent au ralenti',bazar:'tout le monde échange sa place',pluie:'une météorite tombe sur chaque adversaire',rikiki:'les autres rapetissent et tapent moins fort'};
const TYPES_P=Object.keys(POUVOIRS),pouvoirs=[],feux=[];
const FORMES_P={
 cafe:()=>[M(tour([[0,.3,.3],[.1,.36,.36],[.55,.42,.42],[.6,.44,.44],[.6,.34,.34],[.5,.01,.01]],18),'#8d837c',undefined,undefined,1,5),M(tube(.35,.35,.05,18),'#4a2412',[0,.54,0]),M(new T.TorusGeometry(.19,.06,8,16),'#8d837c',[.46,.33,0],[0,0,0],1,5),...[0,1,2].map(k=>M(boyau([[(k-1)*.16,.65,0],[(k-1)*.16+.08,.85,0],[(k-1)*.16-.05,1.05,0],[(k-1)*.16+.05,1.25,0]],[.04,.055,.04,.004],6,3),'#ffffff'))],
 eclair:()=>{const s=new T.Shape();[[.1,1.3],[-.5,.5],[-.08,.5],[-.3,-.15],[.5,.75],[.08,.75],[.42,1.3]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return[M(new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}).translate(0,0,-.1),'#ffd91f')]},
 cri:()=>[M(boyau([[-.55,.3,0],[-.15,.4,0],[.25,.6,0],[.6,.85,0]],[.08,.14,.26,.48],14,4),'#e9d9b0',undefined,undefined,1,6),M(boule(.36,12,8),'#d2407a',[.6,.85,0],[0,0,.6],[.5,1,1]),...[0,1].map(k=>M(new T.TorusGeometry(.17+k*.1,.035,6,16),'#d9812f',[-.1+k*.33,.43+k*.17,0],[0,1.57,.4]))],
 viande:()=>[M(boule(.48,16,12),'#b8502f',[0,.65,0],[0,0,.3],[1.1,.85,.85]),M(boule(.3,12,8),'#e88a6a',[.33,.76,.1],[0,0,.3],[.7,.8,.8]),M(boyau([[-.4,.5,0],[-.8,.32,0]],[.1,.1],8,2,1,6),OS),M(boule(.14),OS,[-.86,.4,0]),M(boule(.14),OS,[-.9,.22,0])],
 os:()=>[M(new T.SphereGeometry(.62,18,8,0,6.283,0,1.1),'#efe4c6',[0,.2,-.2],[1.2,0,0],[1,1,1]),...[-1,1].map(s=>M(boyau([[-.4*s,.2,.28],[0,.6,.42],[.4*s,1.0,.28]],[.08,.075,.08],8,3,1,6),'#fff8e6')),M(boule(.16),'#d9812f',[0,.6,.46])],
 piment:()=>[M(boyau([[.1,1.05,0],[-.08,.8,0],[-.05,.45,0],[.2,.15,0],[.45,.05,0]],[.2,.27,.23,.13,.01],12,4),'#e0261b'),M(boule(.2,10,6),'#4d9a2f',[.11,1.1,0],[0,0,0],[1,.45,1]),M(boyau([[.11,1.1,0],[.16,1.3,0],[.28,1.38,0]],[.06,.05,.03],7,2),'#4d9a2f')],
 champi:()=>[M(boyau([[0,.05,0],[0,.35,0],[0,.6,0]],[.27,.2,.22],12,3),'#fff3dc'),M(new T.SphereGeometry(.6,20,10,0,6.283,0,1.65),'#e02f26',[0,.55,0],[0,0,0],[1,.95,1]),...[[0,1.12,0],[.38,.88,.25],[-.36,.9,.26],[.05,.85,-.5],[0,.75,.56]].map(p=>M(boule(.13,9,7),'#fffdf4',p,[0,0,0],[1,.7,1]))],
 glace:()=>[0,1,2].map(k=>M(boite(1.15,.16,.16),k?'#8fdcff':'#e3f8ff',[0,.65,0],[0,0,k*1.047])).concat([0,1,2,3,4,5].map(k=>M(boule(.14,8,6),'#ffffff',[Math.cos(k*1.047)*.58,.65+Math.sin(k*1.047)*.58,0]))),
 fantome:()=>[M(boule(.45,16,12),'#f4f7ff',[0,.75,0]),M(tour([[0,.42,.42],[.1,.47,.47],[.4,.46,.46],[.75,.44,.44]],14),'#f4f7ff'),...[-.16,.16].map(x=>M(boule(.09,8,6),'#1b1b22',[x,.82,.4],[0,0,0],[1,1.4,.6])),M(boule(.09,8,6),'#1b1b22',[0,.58,.44],[0,0,0],[1.2,1,.5])],
 ostour:()=>[0,1,2].flatMap(k=>{const a=k*2.094,x=Math.cos(a)*.42,y=.65+Math.sin(a)*.42,u=-Math.sin(a)*.27,v=Math.cos(a)*.27;return[M(boyau([[x-u,y-v,0],[x+u,y+v,0]],[.08,.08],6,2,1,6),OS),M(boule(.13,8,6),OS,[x-u,y-v,0]),M(boule(.13,8,6),OS,[x+u,y+v,0])]}),
 boule:()=>[M(boule(.52,20,14),'#4a3fc0',[0,.6,0]),...[[-.12,.82],[.12,.82],[0,.62]].map(([x,y])=>M(boule(.08,8,6),'#120b2a',[x,y,.47],[0,0,0],[1,1,.5]))],
 haricot:()=>[M(tour([[0,.36,.36],[.08,.4,.4],[.75,.4,.4],[.82,.37,.37]],18),'#9aa3a8'),M(tube(.41,.41,.42,18),'#5fae3c',[0,.42,0]),M(tube(.33,.33,.05,18),'#8a3a1c',[0,.83,0]),...[0,1,2,3].map(k=>M(boule(.12,8,6),'#c4552b',[Math.cos(k*1.7)*.18,.9,Math.sin(k*1.7)*.18],[0,k,0],[1.4,.8,.9]))],
 vampire:()=>[M(boyau([[-.55,.85,0],[-.25,.68,.2],[0,.64,.26],[.25,.68,.2],[.55,.85,0]],[.1,.14,.15,.14,.1],14,4),'#d2304a'),...[-.27,.27].map(x=>pic('#fffdf4',[x,.62,.22],[0,-1,.1],.55,.13)),...[-.09,.09].map(x=>M(boite(.15,.16,.1),'#fffdf4',[x,.52,.28]))],
 triple:()=>[-1,0,1].flatMap(k=>[M(tube(.05,.05,.8,7),'#c98a4a',[k*.3,.5,0],[0,0,-k*.35]),M(new T.ConeGeometry(.16,.36,6),'#ffb02e',[k*.46,1.02,0],[0,0,-k*.35])]),
 escargot:()=>[M(boyau([[-.6,.12,0],[-.1,.13,0],[.35,.16,0],[.52,.4,0],[.56,.66,0]],[.06,.17,.17,.14,.12],14,4),'#e8c48a'),...[.42,.28,.14].map((q,k)=>M(new T.TorusGeometry(q,.12,8,18),k%2?'#c4703a':'#a5502a',[-.1,.6,0])),...[-.08,.1].map(x=>M(tube(.025,.025,.28,5),'#e8c48a',[.58+x,.88,0])),...[-.08,.1].map(x=>M(boule(.06,7,5),'#1b1b22',[.58+x,1.03,0]))],
 bazar:()=>[0,1].flatMap(k=>{const s=k?-1:1;return[M(new T.TorusGeometry(.46,.1,8,16,2.3),k?'#ff9adf':'#8f6aff',[0,.65,0],[0,0,k*3.14159+.3]),M(new T.ConeGeometry(.23,.4,8),k?'#ff9adf':'#8f6aff',[s*Math.cos(2.6)*.5,.65+s*Math.sin(2.6)*.46-s*.14,0],[0,0,k?0.35:3.14159+.35])]}),
 pluie:()=>[M(G5(.42,3,1,.2),['#4a3630','#6a4c40'],[-.1,.42,0]),...[0,1,2,3,4].map(k=>pic(k%2?'#ff7a1c':'#ffc93c',[-.1+(k-2)*.1,.6+(k%2)*.1,(k%3-1)*.14],[.55,1,0],.95-k*.08,.2))],
 rikiki:()=>[M(tour([[0,.32,.32],[.08,.42,.42],[.35,.42,.42],[.55,.2,.2],[.85,.17,.17],[.9,.22,.22]],18),'#b07aff'),M(tube(.15,.15,.2,10),'#a87443',[0,.98,0]),M(boite(.4,.24,.04),'#fff3dc',[0,.26,.42]),M(new T.ConeGeometry(.1,.17,3),'#c4306a',[0,.26,.46],[0,0,3.14159])]};
const formesP_={};function objetP(t){const g=formesP_[t]??=lisse(soude(FORMES_P[t]()));const m=new T.Mesh(g,MAT);m.castShadow=true;m.add(new T.Mesh(g,TRAIT));return m}
const geoHalo=new T.RingGeometry(.75,1,30),halos={};
function semePouvoir(x,z,vx=0,vz=0,type=pioche(cfg.sansP.length<TYPES_P.length?TYPES_P.filter(t=>!cfg.sansP.includes(t)):TYPES_P)){const m=new T.Group(),o=objetP(type),h=new T.Mesh(geoHalo,halos[type]??=new T.MeshBasicMaterial({color:POUVOIRS[type].c,transparent:true,opacity:.8,depthWrite:false}));o.scale.setScalar(1.35);h.rotation.x=-Math.PI/2;h.position.y=.04;m.add(o,h);m.position.set(x,0,z);scene.add(m);const p={type,x,z,vx,vz,m,o,h,t:0};pouvoirs.push(p);return p}
function passePouvoir(){const s=Math.random()<.5?-1:1,vert=Math.random()<.3;if(vert){const x=hasard(-W*.6,W*.6);semePouvoir(x,-s*(H+1.5),hasard(-.7,.7),s*2.5)}else{const z=hasard(-H*.7,H*.7);semePouvoir(-s*(W+1.5),z,s*3,hasard(-.5,.5))}BRUIT.passe(pouvoirs.at(-1).x)}
function vitPouvoirs(dt){const fq=cfg.sansP.length<TYPES_P.length?FREQUENCES[cfg.freqP][1]:0;if(etat.mode==='jeu'&&fq&&!etat.fini&&(etat.prochainP-=dt/fq)<=0){etat.prochainP=hasard(5,8)/Math.sqrt(foule());if(pouvoirs.length<3*foule())passePouvoir()}
  for(let i=pouvoirs.length-1;i>=0;i--){const p=pouvoirs[i];p.t+=dt;p.x+=p.vx*dt;p.z+=p.vz*dt+Math.sin(p.t*2)*dt*.8*(p.vx?1:0);p.m.position.set(p.x,0,p.z);p.o.position.y=.55+Math.sin(p.t*3.4)*.2;p.o.rotation.y=Math.sin(p.t*1.8)*.7;p.o.rotation.x=-.75;p.h.scale.setScalar(1+Math.sin(p.t*6)*.12);if(Math.random()<dt*7)eclate(p.x+hasard(-.5,.5),1,p.z,POUVOIRS[p.type].c,1,1,.09,.5,.8);
    let pris=null;for(const j of joueurs)if(j.etat==='vivant'&&dist(j,p)<1.25){pris=j;break}
    if(pris||etat.mode==='jeu'&&(Math.abs(p.x)>W+2||Math.abs(p.z)>H+2)||p.t>30){scene.remove(p.m);pouvoirs.splice(i,1);if(pris)prendPouvoir(pris,p.type)}}
  for(let i=feux.length-1;i>=0;i--){const f=feux[i];f.t-=dt;const q=Math.min(1,f.t*2,f.gaz?(f.d-f.t)*4+.2:9);f.gaz?(f.m.scale.setScalar(q),f.m.rotation.y+=dt*(f.gaz==='abeilles'?5:.8),f.gaz==='abeilles'&&(f.m.position.y=Math.sin(f.t*9)*.12)):f.m.scale.set(q,q*(1+Math.sin(f.t*17+i)*.25),q);if(f.t<=0){scene.remove(f.m);feux.splice(i,1);continue}for(const e of cibles(f.de))if(e!==f.de&&e.etat==='vivant'&&dist(e,f)<f.r&&!((e.brule||0)>etat.t)){e.brule=etat.t+.45;if(f.gaz==='prout')empoisonne(e,1.6,f.de);else blesse(e,e.pvMax*(f.gaz?.055:.09),f.de,hasard(6.28),f.gaz?.5:2)}}}
function prendPouvoir(j,type){const P=POUVOIRS[type];fait(j,'pouvoir');onomatopee(P.dit,j.x,3.3,j.z,P.c,36,1.1);etoile(j.x,1.4,j.z,P.c,1.6);onde(j.x,j.z,2.2,P.c);BRUIT.pouvoir[type](j.x);vibre(j.ctrl,.4,160);
  if(type==='viande'){j.pv=Math.min(j.pvMax,j.pv+(seul()?2:j.pvMax*.6));return}
  if(type==='eclair'){for(const e of cibles(j))if(e!==j&&e.etat==='vivant'){eclairCiel(e.x,e.z);const a=hasard(6.28);if(blesse(e,e.pvMax*.22,j,a,3)&&!e.pantin)e.etourdi=.8}BRUIT.tonnerre(j.x);secousse=Math.max(secousse,.3);return}
  const autres=()=>etat.mode==='essai'?[]:joueurs.filter(e=>e!==j&&e.etat==='vivant');
  if(type==='glace'){onde(j.x,j.z,13,'#bfeaff',.7);for(const e of autres())gele(e,1.3);return}
  if(type==='escargot'){for(const e of autres()){e.lent=4;onomatopee('LENT…',e.x,3,e.z,'#d9a86a',22,1)}return}
  if(type==='rikiki'){for(const e of autres()){e.petit=6;onomatopee('RIKIKI',e.x,2.6,e.z,'#c98aff',20,1);poussiere(e.x,e.z,6)}return}
  if(type==='pluie'){for(const e of autres())chute(borne(e.x+e.vx*.35,-W+1.5,W-1.5),borne(e.z+e.vz*.35,-H+1.5,H-1.5),'meteore',j);return}
  if(type==='bazar'){const l=[j,...autres()],q=l.map(e=>[e.x,e.z]);if(l.length>1)l.forEach((e,k)=>{const[x,z]=q[(k+1)%l.length];eclate(e.x,1,e.z,['#ff9adf','#8f6aff'],12,4,.18,.6);e.x=x;e.z=z;e.vx=e.vz=0;e.inv=Math.max(e.inv,.8);onde(x,z,2,PERSOS[e.i].couleur)});return}
  otePouvoir(j);const m=objetP(type);m.scale.setScalar(.62);scene.add(m);j.pouv={type,t:P.d,n:P.n||0,m}}
function otePouvoir(j){if(j.pouv){scene.remove(j.pouv.m);if(j.pouv.t3)scene.remove(j.pouv.t3);j.pouv=null}}
const aPouv=(j,t)=>j.pouv?.type===t;
const geoFlamme=new T.ConeGeometry(.3,.95,7).translate(0,.45,0);
function vitPouvoir(j,dt){const p=j.pouv;if(!p)return;p.t-=dt;if(p.t<=0||j.etat!=='vivant'){otePouvoir(j);return}p.m.visible=!j.cache&&(p.t>2||p.t%.3>.12);p.m.position.set(j.x,3.55*(p.type==='champi'?1.4:1)+Math.sin(p.t*5)*.1,j.z);p.m.rotation.set(-.6,Math.sin(p.t*3)*.5,0);
  if(p.type==='piment'&&(p.f=(p.f||0)-dt)<=0&&Math.hypot(j.vx,j.vz)>1.5){p.f=.13;const m=new T.Group();matFlamme.forEach((q,k)=>{const c=new T.Mesh(geoFlamme,q);c.scale.setScalar(1-k*.4);c.position.z=k*.12;m.add(c)});m.position.set(j.x+hasard(-.2,.2),0,j.z+hasard(-.2,.2));scene.add(m);feux.push({x:j.x,z:j.z,t:2.2,m,de:j,r:.85});if(Math.random()<.2)BRUIT.feu(j.x)}
  if(p.type==='cafe'&&Math.random()<dt*22)poussiere(j.x,j.z,1,1);
  if(p.type==='fantome'&&Math.hypot(j.vx,j.vz)>1&&Math.random()<dt*5)poussiere(j.x,j.z,1,.6); // on devine ses pas
  if(p.type==='ostour'){if(!p.t3){p.t3=new T.Group();for(let k=0;k<3;k++){const o=objet('os rond');o.position.set(Math.cos(k*2.094)*1.75,.95,Math.sin(k*2.094)*1.75);p.t3.add(o)}scene.add(p.t3);p.vus=new Map()}p.t3.position.set(j.x,0,j.z);p.t3.rotation.y+=dt*5.2;for(const o of p.t3.children)o.rotation.y+=dt*11;
    for(const e of cibles(j))if(e!==j&&e.etat==='vivant'&&Math.abs(dist(e,j)-1.75)<.75&&!((p.vus.get(e)||0)>etat.t)){p.vus.set(e,etat.t+.55);blesse(e,e.pantin?6:e.pvMax*.12,j,Math.atan2(e.x-j.x,e.z-j.z),7)}}}
/* pendant la roulade : la boule de bowling percute, les haricots laissent un nuage */
function vitRoule(j){if(!j.choque){j.choque=new Set();if(aPouv(j,'haricot')){poseNuage(j.x,j.z,'prout',j,3,1.7);BRUIT.prout(j.i,j.x)}}
  if(aPouv(j,'boule'))for(const e of cibles(j))if(e!==j&&e.etat==='vivant'&&!j.choque.has(e)&&dist(e,j)<1.45){j.choque.add(e);if(blesse(e,e.pantin?9:e.pvMax*.2,j,j.a,17)){bruit('cling',.6,.7,{x:e.x});onomatopee('STRIKE !',e.x,3,e.z,'#c3baff',28,.8)}}}
/* ce qui reste au sol : un essaim d'abeilles ou un nuage de prout */
const geoGaz=new T.IcosahedronGeometry(1,1),matGaz=new T.MeshBasicMaterial({color:'#a8d44a',transparent:true,opacity:.34,depthWrite:false});
function poseNuage(x,z,gaz,de,d,r){const m=new T.Group();if(gaz==='abeilles')for(let k=0;k<9;k++){const a=objet('abeille'),q=.4+bruitR(k+3)*r*.75;a.scale.setScalar(1.5);a.position.set(Math.cos(k*2.4)*q,.6+bruitR(k)*1.1,Math.sin(k*2.4)*q);a.rotation.y=-k*2.4;m.add(a)}else for(let k=0;k<7;k++){const c=new T.Mesh(geoGaz,matGaz);c.scale.setScalar(.5+bruitR(k)*.45);c.position.set(Math.cos(k*2.4)*r*(k?.6:0),.5+bruitR(k+5)*.6,Math.sin(k*2.4)*r*(k?.6:0));m.add(c)}
  m.position.set(x,0,z);scene.add(m);feux.push({x,z,t:d,d,m,de,r,gaz});if(gaz==='abeilles')bruit('grillon',.6,1.5,{x,max:1.5})}
/* le super cri : une onde qui repousse et qui blesse tout autour */
function superCri(j){const p=j.pouv,r=5.4;BRUIT.onde(j.i,j.x);for(let k=0;k<3;k++)setOnde(j,r,k);secousse=Math.max(secousse,.3);for(const e of cibles(j))if(e!==j&&e.etat==='vivant'&&dist(e,j)<r+.4)blesse(e,e.pvMax*.26,j,Math.atan2(e.x-j.x,e.z-j.z),19);for(let i=tirs.length-1;i>=0;i--){const t=tirs[i];if(t.de!==j&&Math.hypot(t.x-j.x,t.z-j.z)<r){t.vx*=-1;t.vz*=-1;t.ang+=Math.PI;t.m.rotation.y=t.ang;t.de=j;t.vus.clear()}}if(--p.n<=0)otePouvoir(j)}
const setOnde=(j,r,k)=>onde(j.x,j.z,r*(1-k*.22),k%2?'#ffffff':POUVOIRS.cri.c,.45+k*.12,.3+k*.5);
function videPouvoirs(){for(const p of pouvoirs)scene.remove(p.m);pouvoirs.length=0;for(const f of feux)scene.remove(f.m);feux.length=0;for(const j of joueurs)otePouvoir(j)}
