/* LA VUE SUR LE TÉLÉPHONE : chaque téléphone dessine l'arène lui-même, par les yeux de son joueur, à partir d'une copie de la partie.
   Le même fichier sert des deux côtés : l'ordinateur prépare la copie (prendre), le téléphone la dessine (dessiner, vueDe). Voir plateforme/protocole.md. */
(()=>{const K=window.KayouJeu;if(!K?.miroir)return;const tel=!!K.telephone;
/* le décor est tiré au hasard : avec la même graine, le téléphone plante le même */
const des=g=>()=>{g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const plante_=planteDecor;let graine=0;planteDecor=function(g){const v=Math.random;graine=typeof g==='number'?g:1+(v()*1e9|0);Math.random=des(graine);try{plante_()}finally{Math.random=v}};

/* ---------- sur l'ordinateur : ce que les téléphones doivent savoir ---------- */
const JOUEUR=['i','etat','niv','pv','pvMax','x','z','vx','vz','a','t','inv','attaque','frappe','flash','gele','lent','petit','etourdi','charge','roule','danse','emote','ne','cri','cache','toupie','sens2','chute','sens','tourbillon','arme','tmp','skin'];
const copies=new WeakMap(),copie=(o,champs)=>{let v=copies.get(o);if(!v)copies.set(o,v={});for(const k of champs)v[k]=o[k];return v};
const E={},revenu=[],suite=[];let numero=0,dans=0;
/* les explosions, les coups et les étoiles : le téléphone les rejoue. Un effet contenu dans un autre n'est pas envoyé deux fois. */
const note=(q,f)=>function(...a){if(!dans&&(q!=='eclate'||(a[4]??8)>=8)){suite.push({n:++numero,q,a:a.map(v=>v&&typeof v==='object'&&!Array.isArray(v)?{j:v.i}:v===undefined?null:v)});if(suite.length>24)suite.shift()}dans++;try{return f.apply(this,a)}finally{dans--}};
if(!tel){boum=note('boum',boum);onde=note('onde',onde);etoile=note('etoile',etoile);eclate=note('eclate',eclate);arcCoup=note('arcCoup',arcCoup);eclairCiel=note('eclairCiel',eclairCiel)}
function prendre(){if(!enJeu())return null;
  joueurs.forEach((j,i)=>{const vit=j.etat==='vivant';if(vit&&!revenu[i])K.regarder(i,Math.PI-j.a);revenu[i]=vit}); // on sort de sa grotte en regardant devant soi
  return[Object.assign(E,{mode:etat.mode,graine,ordre,regle:cfg.mode,saison:saison.i,fige:etat.compte>.2,nb:joueurs.filter(j=>j.ctrl!=='rien').length,couleurs:COULEURS,suite:suite.slice(),
    js:joueurs.map(j=>{const v=copie(j,JOUEUR);v.ctrl=j.ctrl;v.poison=!!j.poison;v.pouv=j.pouv?copie(j.pouv,['type','t','n']):null;return v}),
    tirs:tirs.map(p=>{const v=copie(p,['x','y','z','ang','reste','tout','v']),a=p.a;if(!v.nom)Object.assign(v,{nom:a.balle||a.nom,balle:!!a.balle,cloche:!!a.cloche,feu:!!a.feu,r:a.r,rot:a.rot||''});return v}),
    objets:objets.map(o=>{const v=copie(o,['type','x','z']);v.tourne??=o.m.rotation.y;return v}),
    pouvoirs:pouvoirs.map(p=>copie(p,['type','x','z','t'])),feux:feux.map(f=>copie(f,['x','z','t','d','r','gaz'])),
    betes:betes.map(b=>{const v=copie(b,['type','x','z','p','vol','reste','age','salle']);v.cap=b.m.rotation.y;return v}),
    chutes:chutes.map(c=>copie(c,['x','z','type','t'])),tornades:tornades.map(t=>copie(t,['x','z','t']))})]}

/* ---------- sur le téléphone ---------- */
const monde=tel&&{rendu,scene,soleil,regle:q=>regleQualite(q),L:0,H:0};let posee='',dernier=-1,moi=0;const PI=Math.PI;
if(tel){cadre=function(){};tireArmes=function(){};bruit=function(){};for(const k in BRUIT)if(typeof BRUIT[k]==='function')BRUIT[k]=()=>{};for(const k in BRUIT.pouvoir||{})BRUIT.pouvoir[k]=()=>{};onomatopee=annonce=function(){}}
/* met en place l'arène ou la salle d'entraînement, avec les mêmes armes, les mêmes têtes et le même décor que l'ordinateur */
function pose_(e){const cle=JSON.stringify([e.mode,e.graine,e.ordre,e.regle,e.nb,e.couleurs,e.js.map(j=>[j.skin,j.ctrl])]);if(cle===posee)return;posee=cle;cfg.mode=e.regle;ordre=[...e.ordre];
  joueurs.forEach((j,i)=>{const v=e.js[i];COULEURS[i]=e.couleurs[i];j.ctrl=v.ctrl==='rien'?'rien':'robot';if(v.ctrl!=='rien')habille(j,v.skin);PERSOS[i]={...SKINS[j.skin],couleur:COULEURS[i]};j.anneau.material.color.set(COULEURS[i]);grottes[i].lueur.material.color.set(COULEURS[i]);grottes[i].territoire(v.ctrl==='rien'?null:COULEURS[i]);j.vuNiv=0});
  if(e.mode==='essai')lanceEssai();else{finEssai();vide();regleArene(e.nb);planteDecor(e.graine);decor.visible=true;for(const s of SALLES)if(s.g)s.g.visible=false;soleil.position.x=-18;soleil.target.position.x=0;soleil.target.updateMatrixWorld()}
  for(const o of objets.splice(0))scene.remove(o.m);etat.mode=e.mode;etat.compte=0;bordures.visible=true}
const vus={};function suis(nom,liste,cree,bouge,ote=m=>scene.remove(m.m)){const l=vus[nom]??=new Map(),ici=new Set(liste);for(const[v,m]of l)if(!ici.has(v)){ote(m);l.delete(v)}for(const v of liste){let m=l.get(v);if(!m)l.set(v,m=cree(v));bouge(m,v)}}
const visible=v=>etat.mode!=='essai'||(v.salle??salleDe(v.x,v.z).i)===moi;
function dessiner([e],dt){pose_(e);temps.value+=dt;saison.i=e.saison;
  joueurs.forEach((j,i)=>{const v=e.js[i],p=j.pouv;for(const k of JOUEUR)if(k!=='i'&&k!=='skin')j[k]=v[k];j.poison=v.poison;const r=j.m.racine;r.visible=(j.etat==='vivant'||j.etat==='mort')&&(etat.mode!=='essai'||i===moi);
    if(!v.pouv&&p||p&&p.type!==v.pouv.type)otePouvoir(j);if(v.pouv){if(!j.pouv){const m=objetP(v.pouv.type);m.scale.setScalar(.62);scene.add(m);j.pouv={type:v.pouv.type,m}}const q=j.pouv;q.t=v.pouv.t;q.n=v.pouv.n;q.m.visible=r.visible&&!j.cache;q.m.position.set(j.x,3.55*(q.type==='champi'?1.4:1)+Math.sin(q.t*5)*.1,j.z);q.m.rotation.set(-.6,Math.sin(q.t*3)*.5,0);
      if(q.type==='ostour'){if(!q.t3){q.t3=new T.Group();for(let k=0;k<3;k++){const o=objet('os rond');o.position.set(Math.cos(k*2.094)*1.75,.95,Math.sin(k*2.094)*1.75);q.t3.add(o)}scene.add(q.t3)}q.t3.position.set(j.x,0,j.z);q.t3.rotation.y+=dt*5.2}}
    if(j.etat==='absent')return;if(j.vuNiv!==j.niv){j.vuNiv=j.niv;j.m.evolue(j.niv,ordre.length)}if(r.visible)anime(j,dt,e.fige?0:Math.hypot(j.vx,j.vz))});
  suis('tirs',e.tirs,v=>{const o=v.nom==='flamme'?flammeche():objet(v.nom),m=new T.Group();o.scale.setScalar(v.balle?1.4:1.25);m.add(o);if(!v.cloche&&v.nom!=='flamme'){const s=new T.Mesh(geoSillage,v.feu?matSil[1]:matSil[0]);s.scale.set(v.r*1.5,1,Math.max(1.1,v.v*.1));m.add(s)}scene.add(m);return{m,o}},
    (q,v)=>{q.m.visible=visible(v);q.m.position.set(v.x,v.y,v.z);q.m.rotation.y=v.ang;if(v.rot)q.o.rotation[v.rot]+=dt*(v.rot==='x'?13:v.rot==='y'?17:8);if(v.nom==='flamme')q.m.scale.setScalar(.5+borne(1-v.reste/v.tout,0,1)*1.3)});
  suis('objets',e.objets,v=>{const o=poseObjet(v.type,v.x,v.z,{a:v.tourne});objets.pop();return o},(q,v)=>{q.m.visible=visible(v)});
  suis('pouvoirs',e.pouvoirs,v=>{const p=semePouvoir(v.x,v.z,0,0,v.type);pouvoirs.pop();return p},(q,v)=>{q.m.visible=visible(v);q.m.position.set(v.x,0,v.z);q.o.position.y=.55+Math.sin(v.t*3.4)*.2;q.o.rotation.set(-.75,Math.sin(v.t*1.8)*.7,0);q.h.scale.setScalar(1+Math.sin(v.t*6)*.12)});
  suis('feux',e.feux,v=>{if(v.gaz){poseNuage(v.x,v.z,v.gaz,null,v.d,v.r);return feux.pop()}const m=new T.Group();matFlamme.forEach((q,k)=>{const c=new T.Mesh(geoFlamme,q);c.scale.setScalar(1-k*.4);c.position.z=k*.12;m.add(c)});m.position.set(v.x,0,v.z);scene.add(m);return{m}},
    (q,v)=>{q.m.visible=visible(v);const k=Math.max(.01,Math.min(1,v.t*2,v.gaz?(v.d-v.t)*4+.2:9));if(v.gaz){q.m.scale.setScalar(k);q.m.rotation.y+=dt*(v.gaz==='abeilles'?5:.8)}else q.m.scale.set(k,k*(1+Math.sin(v.t*17)*.25),k)});
  suis('betes',e.betes,v=>{const m=v.salle===undefined?creeDino(v.type):creeBete(v.type);m.scale.setScalar(v.salle===undefined&&BETES[v.type].taille||1);scene.add(m);return{m}},(q,v)=>{const m=q.m;m.visible=visible(v);m.rotation.y=v.cap;
    if(v.vol){m.position.set(v.x,v.vol+Math.sin(v.p*.5)*.35,v.z);m.ailes.forEach((a,k)=>a.rotation.z=(k?1:-1)*(Math.sin(v.p*1.1)*.55+.1))}else{const deux=m.pattes.length<3;m.position.set(v.x,Math.abs(Math.sin(v.p))*(BETES[v.type].saut||.2),v.z);m.rotation.z=Math.sin(v.p)*.04;m.pattes.forEach((a,k)=>a.rotation.x=Math.sin(v.p+((deux?k===0:k===0||k===3)?0:PI))*(deux?.75:.6));if(m.machoire)m.machoire.rotation.x=.25+Math.sin(v.p)*.2}},oteBete);
  suis('chutes',e.chutes,v=>{chute(v.x,v.z,v.type);return chutes.pop()},(q,v)=>{const k=v.t/q.C.d,o=v.type==='oeuf';q.f.scale.setScalar(Math.max(.01,q.r*Math.min(1,k)));q.m.position.set(v.x+(1-k)*(o?0:5),.4+(1-k)*(o?4.5:17),v.z-(1-k)*(o?0:3));q.m.rotation.x+=dt*(o?6:1)},oteChute);
  suis('tornades',e.tornades,()=>{tornade();return tornades.pop()},(q,v)=>{q.m.position.set(v.x,0,v.z);q.m.children.forEach((c,k)=>{c.rotation.y-=dt*(13-k);c.position.x=Math.sin(v.t*5+k*.6)*.09*k;c.position.z=Math.cos(v.t*4+k*.6)*.09*k})});
  const l=e.suite,fin=l.length?l[l.length-1].n:0;if(dernier>=0)for(const f of l)if(f.n>dernier){const a=f.a.map(v=>v===null?undefined:v&&typeof v==='object'&&!Array.isArray(v)?joueurs[v.j]:v);({boum,onde,etoile,eclate,arcCoup,eclairCiel})[f.q](...a)}dernier=fin;
  if(etat.mode==='essai')montreSalle_();vitEffets(dt);nuagesSol.va(temps.value,.3-.14*saison.neige);vitSaison(dt||.001);vitGrains(dt);monde.dessine()}
function montreSalle_(){const s=SALLES[moi];for(const q of SALLES)if(q.g)q.g.visible=q===s;const x=moi>3?s.cx:0;soleil.position.x=-18+x;soleil.target.position.x=x;soleil.target.updateMatrixWorld()}
const oeil=new T.PerspectiveCamera(60,2,.12,260),cielFps=new T.Color('#a9d8ee');
/* par les yeux du joueur, son arme au bord de l'image, ou au-dessus de lui ; tombé ou dans sa grotte, il voit l'arène d'en haut */
function vueDe(v){moi=v.joueur;const j=joueurs[moi];if(!j||j.etat==='absent')return null;const vit=j.etat==='vivant';if(!vit)v.vue='haut';const fps=v.vue==='fps',vu=j.m.racine.visible,hors=j.etat==='elimine',fond=scene.background;
  K.placer(oeil,v,hors?0:j.x,2.15,hors?0:j.z,hors?34:17);let range=null;
  if(fps){scene.background=cielFps;const a=j.m.main,p=a.parent,q=[a.position.clone(),a.rotation.clone(),a.scale.clone()],e=Math.min(1,Math.max(j.attaque||0,j.frappe||0)*4);j.m.racine.visible=false;scene.add(oeil);oeil.add(a);a.position.set(.42-e*.3,-.62+e*.2,-1.5-e*.4);a.rotation.set(-.5-e*.9,-.35,0);
    range=()=>{p.add(a);a.position.copy(q[0]);a.rotation.copy(q[1]);a.scale.copy(q[2]);scene.remove(oeil)}}
  return{rendu,scene,camera:oeil,vie:vit?j.pv/j.pvMax:0,couleur:COULEURS[moi],apres(){scene.background=fond;range?.();j.m.racine.visible=vu}}}
K.miroir({prendre,monde:()=>monde,dessiner,vueDe,lisse:['x','y','z','a','ang','t','p','cap','vx','vz','reste','age','inv','attaque','frappe','flash','cri','roule','emote','charge','tourbillon']})})();
