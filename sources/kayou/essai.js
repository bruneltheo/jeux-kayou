/* L'ENTRAÎNEMENT : avant la partie, l'écran est coupé en quatre, en six ou en neuf. Chacun a la même salle pour tout tester, puis se dit prêt. */
const SX=10,SZ=5.7,SALLES=[[-1,-1],[1,-1],[-1,1],[1,1],[-3,-1],[3,-1],[-3,1],[3,1]].map(([a,b],i)=>{const cx=a*12,cz=b*7.5;return{i,cx,cz,x0:cx-SX,x1:cx+SX,z0:cz-SZ,z1:cz+SZ,socles:[],pantins:[],bete:6+i}});
const TERRAIN={get x0(){return-W},get x1(){return W},get z0(){return-H},get z1(){return H}};
/* le découpage de l'écran : quatre cases jusqu'à quatre joueurs, puis six, puis neuf (la dernière dit qui est prêt) */
function grille(){let n=0;for(const j of joueurs)if(j.etat!=='absent')n=j.i+1;return n>6?{c:3,l:3}:n>4?{c:3,l:2}:{c:2,l:2}}
const zone=o=>etat.mode==='essai'?SALLES[o.salle??o.i]:TERRAIN;
const camEssai=new T.PerspectiveCamera(26,16/9,1,120);let groupeEssai=null,obstEssai=[],herbeEssai=[],glace=[];
const TESTS_SEUL=[['tir','Tir court'],['charge','Maintiens pour viser loin'],['roule','Roulade prout'],['danse','Danse'],['emote','Emote'],['cri','Crie'],['cache','Cache-toi dans l\'herbe'],['pouvoir','Attrape un pouvoir']];
const TESTS=[['tir','Lance'],['coup','Tape'],['roule','Roulade'],['cri','Crie'],['danse','Danse'],['emote','Emote'],['cache','Cache-toi dans l\'herbe'],['armes','Essaie 3 armes'],['pouvoir','Attrape un pouvoir']];
function etiquette(t,c='#fff3c4',l=1.5){const x=toile(256,80,(g)=>{g.font='54px Titre,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=11;g.lineJoin='round';g.strokeStyle='#2a1710';g.strokeText(t,128,44);g.fillStyle=c;g.fillText(t,128,44)}),m=new T.Mesh(new T.PlaneGeometry(l,l*.31),new T.MeshBasicMaterial({map:x,transparent:true}));m.rotation.x=-1.05;return m}
let murEssai=null;
function bati(n){if(!groupeEssai){groupeEssai=new T.Group();scene.add(groupeEssai);const murs=[];murDalles(murs,-SX,SX,-SZ,SZ,.8);murEssai=soude(murs)}const mur=murEssai;
  for(const s of SALLES.slice(0,n)){if(s.g)continue;const g=s.g=new T.Group();g.position.set(s.cx,0,s.cz);groupeEssai.add(g);const ici=(x,z)=>({x:s.cx+x,z:s.cz+z});
    const q=new T.Mesh(new T.PlaneGeometry(SX*2+1,SZ*2+1),toon({map:texSol,color:'#efcf98'}));q.rotation.x=-Math.PI/2;q.position.y=.012;q.receiveShadow=true;g.add(q);g.add(pose(mur));
    const met=(m,x,z,r,dur,a=0)=>{m.position.set(x,0,z);m.rotation.y=a;g.add(m);if(r)obstEssai.push({...ici(x,z),r,dur})};
    met(cactus(1.1),4,-1.9,.42,1);met(crane(.62),4,1,.72,2,-.4);met(rocher(.8,4),4,3.9,.78,3);
    /* les pantins */
    s.pantins=[[8.2,-1.9],[8.2,1],[8.2,3.9],[.3,2.6]].map(([x,z])=>{const m=creePantin();m.position.set(x,0,z);m.rotation.y=-1.2;g.add(m);return{pantin:true,...ici(x,z),y:0,vx:0,vz:0,etat:'vivant',inv:0,roule:0,cache:false,pv:60,pvMax:60,salle:s.i,m,choc:0,ang:0}});
    for(const p of s.pantins)obstEssai.push({x:p.x,z:p.z,r:.28,dur:0,mou:true});
    /* l'herbe et la glace */
    const h=touffeHerbe(-7.4,3,1.75);g.add(h);herbeEssai.push({...ici(-7.4,3),r:1.75});const gl=new T.Mesh(new T.CircleGeometry(1.7,26),toon({color:'#bfe6ff',transparent:true,opacity:.9}));gl.rotation.x=-Math.PI/2;gl.position.set(-3.3,.03,3.2);gl.receiveShadow=true;g.add(gl);glace.push({...ici(-3.3,3.2),r:1.7});
    const e1=etiquette('Glace','#dff4ff',1.5);e1.position.set(-3.3,.1,3.3);g.add(e1);const e2=etiquette('Cachette','#e2f7b8',1.7);e2.position.set(-7.4,.2,5.2);g.add(e2)}}
/* une arme par niveau, chacune sur son socle, dans l'ordre de la partie. Au-delà de douze, elles se mettent sur deux rangs. */
let cleSocles='';
function poseSocles(){const faites=SALLES.filter(s=>s.g),cle=(seul()?'seul':ordre.join())+'/'+faites.length;if(cle===cleSocles)return;cleSocles=cle;const N=ordre.length,parRang=N>12?Math.ceil(N/2):N,e=Math.min(1.8,16.8/Math.max(1,parRang-1));
  for(const s of faites){if(s.gs){s.g.remove(s.gs);s.gs.traverse(o=>{if(o.material?.map){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}})}const g=s.gs=new T.Group();s.g.add(g);
    s.socles=(seul()?[]:ordre).map((q,k)=>{const rang=k/parRang|0,x=-e*(parRang-1)/2+(k%parRang)*e+(rang?e*.0:0),z=N>12?-4.95+rang*1.75:-4.5,l=Math.min(1.25,e*.86),so=objet('socle');so.scale.set(l/1.25,1,l/1.25);so.position.set(x,0,z);g.add(so);
      const o=objet(ARMES[q].nom),t=mesure(ARMES[q].nom);o.scale.setScalar(Math.min(.95,Math.max(.55,e*.8)/t));o.position.set(x,.75,z);g.add(o);const n=etiquette(String(k+1),'#ffc93c',1.1);n.position.set(x-e*.24,.4,z+.62);g.add(n);return{x:s.cx+x,z:s.cz+z,k,o}})}}
/* longueur d'un objet, pour que tous tiennent dans leur case */
const tailles={};function mesure(n){if(!tailles[n]){const v=new T.Box3().setFromObject(objet(n)).getSize(new T.Vector3());tailles[n]=Math.max(v.x,v.y,v.z)}return tailles[n]}
const surGlace=j=>etat.mode==='essai'&&glace.some(g=>Math.hypot(g.x-j.x,g.z-j.z)<g.r);
const ennemis=j=>etat.mode==='essai'?SALLES[j.i].pantins:joueurs;
const cibles=j=>etat.mode==='essai'?SALLES[j.i].pantins:joueurs;
function fait(j,k){if(etat.mode!=='essai'||j.fait.has(k))return;j.fait.add(k);peintEssai(j)}
function tapePantin(p,d,par,ang){p.pv-=seul()?15:d;p.choc=.35;p.ang=ang;BRUIT.touche(p.x,d);eclate(p.x,1.2,p.z,['#e3bd5c','#fff3c4'],9,5);onomatopee(seul()?'TOUCHÉ !':'-'+Math.round(d),p.x+hasard(-.3,.3),2.4,p.z,'#fff',24,.7);if(p.pv<=0){onomatopee('K.-O. !',p.x,3,p.z,'#ffc93c',32,1);p.pv=p.pvMax;eclate(p.x,1.2,p.z,['#e3bd5c','#c79a3c'],22,7)}return true}
function lanceEssai(){tireArmes();bati(Math.max(4,...joueurs.filter(j=>j.ctrl!=='rien').map(j=>j.i+1)));poseSocles();vide();etat.mode='essai';etat.depart=0;etat.t=0;obstacles=obstEssai;herbes=herbeEssai;saison.i=0;saison.t=0;arene.visible=false;decor.visible=false;groupeEssai.visible=true;
  for(const j of joueurs){j.fete=false;if(j.ctrl==='rien'){j.etat='absent';j.m.racine.visible=false;continue}const s=SALLES[j.i];Object.assign(j,{etat:'vivant',niv:1,pv:pvDe(1),pvMax:pvDe(1),x:s.cx-4.5,z:s.cz-.5,y:0,vx:0,vz:0,a:1.57,inv:0,morts:0,victoires:0,touches:0,robot:null,fait:new Set(),essayees:new Set(),pret:j.ctrl==='robot'});equipe(j);j.m.racine.visible=true;if(!seul())for(let k=0;k<3;k++)poseObjet(k<2?'caillou':'branche',s.cx-6+k*2,s.cz+hasard(-1.5,1))}
  const G=grille();$('essai').style.gridTemplate=`repeat(${G.l},1fr)/repeat(${G.c},1fr)`;$('essai').classList.toggle('serre',G.c>2);$('essai').innerHTML=Array.from({length:G.c*G.l},(_,i)=>`<div class="case${joueurs[i]?'':' vide'}" style="--c:${PERSOS[i]?.couleur||'#0000'}"></div>`).join('');joueurs.forEach(peintEssai);ecrans();oublie()}
function finEssai(){groupeEssai&&(groupeEssai.visible=false);arene.visible=true}
function peintEssai(j){const L=$('essai').children,c=L[j.i];if(L[MAXJ]){const l=joueurs.filter(j=>j.etat!=='absent');L[MAXJ].innerHTML=`<p><b>${l.filter(j=>j.pret).length} sur ${l.length}</b>sont prêts</p>`}if(!c)return;if(j.ctrl==='rien'){c.className='case vide';c.innerHTML='<p>Personne ici</p>';return}
  const robot=j.ctrl==='robot',k=ACTIONS_ESSAI(j.ctrl);c.className='case'+(j.pret?' pret':'');
  c.innerHTML=`<div class="qui"><img alt="" src="${portraits[j.i]}"><b>${PERSOS[j.i].nom}</b><span>${robot?'Ordinateur':courtCtrl(j.ctrl)+' · '+armeNiv(j.niv).nom}</span></div>`+(robot?'<div class="tests"><span>Prêt, s\'échauffe tout seul</span></div>':`<div class="tests">${aTester(j).map(([a,t])=>`<span class="${j.fait.has(a)?'ok':''}">${k[a]?`<kbd>${k[a]}</kbd> `:''}${t}</span>`).join('')}</div>`)+
   (j.pret&&!robot?'<div class="tampon">Prêt !</div>':'')+(robot?'':`<button tabindex="-1" data-i="${j.i}">${j.pret?'Annuler':'Prêt ?'} <kbd>${nomAction(j.ctrl,'pret')}</kbd></button>`)}
/* dans une petite case, on ne montre que les quatre prochaines choses à essayer */
const aTester=j=>{const l=seul()?TESTS_SEUL:TESTS;return grille().c<3?l:l.filter(([a])=>!j.fait.has(a)).slice(0,4)};
const ACTIONS_ESSAI=c=>c==='robot'?{}:{tir:nomAction(c,'tir'),coup:nomAction(c,'coup'),roule:nomAction(c,'saut'),charge:nomAction(c,'tir'),danse:nomAction(c,'danse'),emote:nomAction(c,'emote'),cri:nomAction(c,'cri')};
function basculePret(j){if(etat.mode!=='essai'||j.ctrl==='robot'||j.etat==='absent')return;j.pret=!j.pret;peintEssai(j);BRUIT.menu();if(j.pret)BRUIT.cri(j.i,j.x);j.cri=j.pret?.6:0}
function avanceEssai(dt){etat.t+=dt;const actifs=joueurs.filter(j=>j.etat!=='absent');
  for(const j of actifs)if(j.ctrl!=='robot'&&lisJoueur(j.ctrl).pret)basculePret(j);
  if(actifs.every(j=>j.pret)){etat.depart+=dt;if(etat.depart>.9){lancePartie(true);return}}else etat.depart=0;
  for(const j of actifs){vitJoueur(j,dt);j.pv=Math.min(j.pvMax,j.pv+dt*2);const s=SALLES[j.i];
    for(const o of s.socles){o.o.rotation.y=1.57+Math.sin(etat.t*1.4+o.k)*.5;o.o.position.y=.75+Math.sin(etat.t*2+o.k)*.06;if(Math.hypot(o.x-j.x,o.z-j.z)<(ordre.length>12?.62:.85)&&j.niv!==o.k+1){j.niv=o.k+1;j.pvMax=j.pv=pvDe(o.k+1);equipe(j);BRUIT.grotte(j.x);onomatopee(armeNiv(o.k+1).nom+' !',j.x,3,j.z,PERSOS[j.i].couleur,32,1);j.essayees.add(o.k);if(j.essayees.size>=Math.min(3,ordre.length-1))fait(j,'armes');peintEssai(j)}}
    if((s.bete-=dt)<=0){s.bete=hasard(13,18);beteEssai(s)}
    if(!seul()&&objets.filter(o=>typeof o.type==='string'&&o.x>s.x0&&o.x<s.x1&&o.z>s.z0&&o.z<s.z1).length<3&&Math.random()<dt)poseObjet(Math.random()<.7?'caillou':'branche',s.cx+hasard(-8,2),s.cz+hasard(-1.5,1.5))}
  for(const s of SALLES)for(const p of s.pantins){p.choc=Math.max(0,p.choc-dt);const k=p.choc>0?Math.sin(p.choc*34)*p.choc:0;p.m.rotation.set(Math.cos(p.ang)*k,-1.2,-Math.sin(p.ang)*k)}
  vitTirs(dt);for(let i=objets.length-1;i>=0;i--){const o=objets[i];o.t+=dt;if(typeof o.type==='number'&&o.t>7){scene.remove(o.m);objets.splice(i,1)}}vitBetes(dt);vitPouvoirs(dt);
  for(const s of SALLES){s.pouv=(s.pouv??3)-dt;if(s.pouv<=0&&joueurs[s.i].etat!=='absent'){s.pouv=7;if(!pouvoirs.some(p=>salleDe(p.x,p.z)===s)){const l=TYPES_P.filter(t=>!cfg.sansP.includes(t)&&POUVOIRS[t].d);if(l.length){s.tp=((s.tp??s.i*3)+1)%l.length;semePouvoir(s.cx+hasard(-5.5,1.5),s.cz+4.4,0,0,l[s.tp])}}}}oublie()}
function beteEssai(s){const m=creeBete('sanglier'),z=s.cz-(ordre.length>12?1.95:2.9),x=s.cx-11.4;m.rotation.y=Math.PI/2;scene.add(m);const piste=new T.Mesh(new T.PlaneGeometry(SX*2,1.1),new T.MeshBasicMaterial({color:'#e2401f',transparent:true,opacity:0,depthWrite:false}));piste.rotation.x=-Math.PI/2;piste.position.set(s.cx,.03,z);scene.add(piste);betes.push({type:'sanglier',b:BETES.sanglier,pct:.18,m,x,z,vx:7,vz:0,v:7,r:.55,reste:22.6,p:0,vus:new Map(),piste,age:0,deg:2.5,salle:s.i});onomatopee('SANGLIER !',s.cx-7.5,1.6,z,'#ff5a2a',28,1.2);BRUIT.cochon(x)}
/* une vue par joueur : on ne montre à chaque fois que sa salle */
function vueEssai(s){const G=grille(),w=innerWidth/G.c,h=innerHeight/G.l,a=58*Math.PI/180;if(vueEssai.w!==w||vueEssai.h!==h){vueEssai.w=w;vueEssai.h=h;camEssai.aspect=w/h;camEssai.updateProjectionMatrix();const v=new T.Vector3();for(let d=14;d<90;d+=.4){camEssai.position.set(0,Math.sin(a)*d,Math.cos(a)*d);camEssai.lookAt(0,0,0);camEssai.updateMatrixWorld();if([[SX+.6,0,SZ+.9],[SX+.6,1,-SZ-.6]].every(q=>{v.set(...q).project(camEssai);return Math.abs(v.x)<.985&&Math.abs(v.y)<.95})){vueEssai.d=d;break}}}
  camEssai.position.set(s.cx,Math.sin(a)*vueEssai.d,s.cz+Math.cos(a)*vueEssai.d);camEssai.lookAt(s.cx,0,s.cz);camEssai.updateMatrixWorld();return camEssai}
const salleDe=(x,z)=>SALLES[(x>0?1:0)+(z>0?2:0)+(Math.abs(x)>24?4:0)];
function montreSalle(s){const j=joueurs[s.i];for(const q of SALLES)if(q.g)q.g.visible=q===s;
    /* le soleil suit les salles du bout, sinon elles n'ont pas d'ombres */const sx=s.i>3?s.cx:0;soleil.position.x=-18+sx;soleil.target.position.x=sx;soleil.target.updateMatrixWorld();
    for(const q of joueurs){q.m.racine.visible=q===j&&q.etat!=='absent';if(q.pouv){q.pouv.m.visible=q===j;if(q.pouv.t3)q.pouv.t3.visible=q===j}}for(const l of[tirs,objets,betes,pouvoirs,feux])for(const o of l){const v=(o.salle??salleDe(o.x,o.z).i)===s.i;o.m.visible=v;if(o.piste)o.piste.visible=v}}
function dessineEssai(){const G=grille(),w=innerWidth/G.c,h=innerHeight/G.l;rendu.setScissorTest(true);
  for(const s of SALLES){const j=joueurs[s.i];if(!s.g||j.etat==='absent')continue;const c=vueEssai(s);montreSalle(s);
    const x=s.i%G.c*w,y=innerHeight-((s.i/G.c|0)+1)*h;rendu.setViewport(x,y,w,h);rendu.setScissor(x,y,w,h);rendu.render(scene,c)}
  soleil.position.x=-18;soleil.target.position.x=0;soleil.target.updateMatrixWorld();rendu.setScissorTest(false);rendu.setViewport(0,0,innerWidth,innerHeight)}
$('essai').onclick=e=>{const b=e.target.closest('button');if(b)basculePret(joueurs[+b.dataset.i])};
