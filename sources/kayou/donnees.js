/* LES RÉGLAGES DU JEU : tout ce qui s'équilibre est ici. */
let W=24,H=15;              // demi-largeur et demi-hauteur de l'arène ; elle grandit à partir de cinq joueurs (voir regleArene)
const MAXJ=8;               // joueurs au plus
const PV_BASE=14, PV_FIN=50;  // points de vie au premier et au dernier niveau
/* « ordre » dit quelle arme va avec quel niveau. Il est tiré avant chaque partie (voir tireArmes). */
let ordre=[0];
const pvPlus=()=>Math.min(9,(PV_FIN-PV_BASE)/Math.max(1,ordre.length-1));   // ce qu'on gagne à chaque mort, selon le nombre de niveaux
const seul=()=>cfg.mode==='seul';   // le mode « Arme seule » : tout le monde au lance-pierre, quatre cœurs
const COEURS=4;
const pvDe=n=>seul()?COEURS:PV_BASE+pvPlus()*(n-1), atqDe=n=>1+pvPlus()/2*(n-1);
const armeNiv=n=>seul()?LANCE_PIERRE:ARMES[ordre[borne(n,1,ordre.length)-1]];
/* Un coup de près vaut un tir de l'arme du niveau. Une gerbe ou une rafale compte pour les projectiles qui touchent d'habitude,
   un chargeur pour ce qu'il tire le temps d'un coup. Il faut toujours entre 2 et 4 coups pour mettre K.-O. quelqu'un du même niveau. */
const COUP_MIN=.27, COUP_MAX=.45, MAINS_VIDES=.8, COUP_CD=.45;   // part de vie enlevée au moins et au plus, force à mains vides, secondes entre deux coups
function degatsCoup(n,arme=true){const a=armeNiv(n),nb=a.gerbe||a.rafale?(a.gerbe||a.rafale)*.6:a.chargeur?COUP_CD/a.cd:1,pv=pvDe(n);return borne((a.k+a.m*atqDe(n))*Math.max(1,nb),pv*COUP_MIN,pv*COUP_MAX)*(arme?1:MAINS_VIDES)}
const VIT_PERSO=5.5, VIT_TIR=.82, ROULE_D=.5, ROULE_V=17;  // allure des bonshommes, des tirs, et la roulade (durée, vitesse)
const SAISON_DUREE=30;      // une saison dure trente secondes

/* degats = k + m x attaque, et l'attaque monte à chaque mort (voir atqDe).
   La liste va de l'arme la plus faible à la plus forte : c'est cet ordre qui range les armes dans les niveaux.
   perce : 0 rien, 1 cactus, 2 cactus et os géants, 3 même les rochers.
   lance : l'arme quitte la main ; elle reste par terre et revient après "retour" secondes. jete : elle ne reste pas par terre.
   cloche : passe par-dessus tout et explose en retombant. zone : rayon touché à l'arrivée. boum : ça explose vraiment.
   revient : boomerang. rebond : nombre de rebonds. poison, gele, lent : secondes. nuage : ce qui reste au sol.
   tenue : pointe (tenue devant, avec recul "rec") ou bras. son : [famille, volume, hauteur, durée max]. */
const ARMES=[
 {nom:'Caillou',   lance:1,k:3,  m:1,  v:16,portee:10.8,cd:.45,r:.22,perce:0,retour:99,pousse:6,rot:'x',dit:'Simple et honnête'},
 {nom:'Œuf pourri',lance:1,jete:1,k:2,m:.9,v:15,portee:10,cd:.5,r:.3,perce:0,retour:1.3,pousse:4,zone:1.2,poison:2,splotch:1,rot:'x',dit:'Il empoisonne'},
 {nom:'Rocher',    lance:1,k:4.5,m:1,  v:13,portee:9,cd:.7, r:.5, perce:0,retour:2.4,pousse:11,zone:1.5,rot:'x',son:[['fendG',.7,.7]],dit:'Lourd, il éclabousse'},
 {nom:'Boomerang', lance:1,jete:1,revient:1,k:2.2,m:.9,v:18,portee:9.5,cd:.4,r:.4,perce:0,retour:3,pousse:6,rot:'y',son:[['tour',.6,1.3]],dit:'Il touche à l\'aller et au retour'},
 {nom:'Fronde',    k:1.6,m:.8,  v:25,portee:15.6, cd:.75, r:.2, perce:0,balle:'caillou',pousse:5,bras:1,rot:'x',son:[['tour',.6,1.6]],dit:'Tire loin'},
 {nom:'Bolas',     lance:1,jete:1,k:2.2,m:.95,v:19,portee:12.5,cd:.5,r:.42,perce:0,retour:1.35,pousse:3,lent:1.5,rot:'y',son:[['tour',.6,1.1]],dit:'Elles ligotent les jambes'},
 {nom:'Lance',     lance:1,k:7.5,m:1,  v:24,portee:14.4, cd:.5, r:.25,perce:1,traverse:1,retour:1.4,pousse:7,allonge:.7,rot:'z',dit:'Traverse les joueurs'},
 {nom:'Hache',     lance:1,k:7,m:1.05,v:19,portee:11.5,cd:.5,r:.42,perce:1,retour:1.4,pousse:10,allonge:.5,rot:'x',son:[['fendG',.7,.9]],dit:'Elle tourne et cogne fort'},
 {nom:'Sarbacane', k:2.6, m:0.5,v:29,portee:15.6, cd:.85,r:.18,perce:1,balle:'flechette',rafale:3,ecart:.08,pousse:2,rec:.35,joues:1,son:[['pop',.7,1.3],['zip',.5,1.4]],dit:'Trois fléchettes à la suite'},
 {nom:'Fourche',   lance:1,k:6,m:1,  v:25,portee:13.2, cd:.5, r:.5, perce:1,retour:1.5,pousse:9,allonge:.8,rot:'z',dit:'Large et longue'},
 {nom:'Harpon',    lance:1,k:3.6,m:1,v:27,portee:14,cd:.5,r:.34,perce:1,retour:1.35,pousse:-15,allonge:.6,rot:'z',son:[['fend',.7,1.2],['ressort',.35,1.5]],dit:'Il tire la proie vers toi'},
 {nom:'Noix de coco',lance:1,jete:1,k:3.6,m:1,v:23,portee:26,cd:.4,r:.36,perce:0,retour:1.05,pousse:8,rebond:4,rot:'x',son:[['fend',.6,.9],['boing',.35,1.6,.4]],dit:'Elle rebondit partout'},
 {nom:'Arc',       k:1.6,m:1,  v:30,portee:21.6, cd:.85,r:.2, perce:2,balle:'fleche',pousse:5,rec:.6,son:[['ressort',.55,1.6],['fend',.55,1.6]],dit:'Loin et précis'},
 {nom:'Glaçon',    lance:1,jete:1,k:5,m:1.05,v:24,portee:15,cd:.5,r:.36,perce:0,retour:1.25,pousse:2,gele:.9,rot:'z',son:[['fend',.6,1.4],['glace',.5,1.2]],dit:'Il gèle sur place'},
 {nom:'Ruche',     lance:1,jete:1,cloche:1,k:6,m:0.85,v:17,portee:13,cd:.6,r:.4,perce:3,retour:1.5,pousse:4,zone:2.4,nuage:'abeilles',rot:'x',son:[['fendG',.6,1]],dit:'Un essaim reste sur place'},
 {nom:'Arbalète',  k:4.2,m:1,  v:36,portee:24, cd:1,  r:.22,perce:2,balle:'carreau',pousse:7,rec:.8,trace:'#ffffff',son:[['ressort',.6,1.2],['fend',.6,1.4]],dit:'Rapide et perçante'},
 {nom:'Catapulte', cloche:1,k:3.5,m:0.75,v:19,portee:19,cd:1.2,r:.5,perce:3,balle:'boulet',pousse:12,zone:2.3,rec:.9,rot:'x',son:[['ressort',.7,.8],['fendG',.6,.7]],dit:'Passe par-dessus le décor'},
 {nom:'Triple arc',k:2,m:0.85,v:31,portee:19,cd:.9,r:.2,perce:2,balle:'fleche',gerbe:3,ecart:.17,pousse:4,rec:.7,son:[['ressort',.6,1.4],['fend',.6,1.5]],dit:'Trois flèches en éventail'},
 {nom:'Crache-feu',k:1.3,m:0.17,v:18,portee:8.6,cd:.075,r:.42,perce:1,traverse:1,balle:'flamme',chargeur:16,recharge:1.1,ecart:.2,pousse:.7,rec:.25,feu:1,son:[['feu',.4,1.3,.25]],dit:'Un jet de feu, de près'},
 {nom:'Tromblon',  k:5, m:.33,v:33,portee:14.4,  cd:.95,r:.2,perce:2,balle:'plomb',gerbe:5,ecart:.12,pousse:4,rec:1.5,feu:1,flamme:2,crie:'BADABOUM !',son:[['explo',.9,1.1,.9],['roc',.5,.8]],dit:'Une gerbe de plombs'},
 {nom:'Pistolet',  k:1.4,m:0.62,v:38,portee:22,cd:.36,r:.18,perce:1,balle:'balle',chargeur:6,recharge:1.1,ecart:.02,pousse:4,rec:.6,feu:1,flamme:1,crie:'PAN !',son:[['boum',.7,1.5],['craq',.5,1.3]],dit:'Six coups, puis recharge'},
 {nom:'Dynamite',  lance:1,jete:1,cloche:1,k:7,m:1.05,v:18,portee:15,cd:.6,r:.4,perce:3,retour:1.25,pousse:16,zone:3,boum:1,trace:'#ffc93c',rot:'x',son:[['fendG',.7,1],['feu',.4,1.6,.5]],dit:'Grosse explosion'},
 {nom:'Canon',     k:8,m:1.25,v:27,portee:24,cd:1.05,r:.6,perce:3,balle:'boulet',pousse:17,rec:1.7,feu:1,flamme:2,crie:'BOUM !',rot:'x',son:[['explo',1,.85,1],['roc',.5,.7]],dit:'Le boulet traverse tout'},
 {nom:'Bazooka',   k:8,m:1.25,v:27,portee:27,cd:0.95,r:.34,perce:1,balle:'roquette',pousse:15,zone:2.8,boum:1,rec:1.2,feu:1,flamme:1,trace:'#ffb02e',crie:'FIOUUU !',son:[['siffle',.5,1.3,.5],['explo',.5,1.5,.4]],dit:'Une roquette qui explose'},
 {nom:'Gun',       k:1.6,m:0.4,v:42,portee:28.8, cd:.14,r:.16,perce:3,balle:'balle',chargeur:10,recharge:.95,ecart:.035,pousse:2,rec:.45,feu:1,flamme:1,crie:'PAN !',trace:'#ffe9a0',son:[['boum',.75,1.7],['craq',.6,1.5],['fer',.2,1.6]],dit:'L\'arme ultime'},
];
/* range les armes dans les niveaux : on coupe la liste des armes choisies en autant de tranches qu'il y a de niveaux,
   et chaque tranche donne une arme. La première est toujours la plus faible et la dernière la plus forte. */
function tireArmes(n=cfg.niveaux){if(seul())return ordre=[0];const l=ARMES.map((_,i)=>i).filter(i=>!cfg.sansA.includes(ARMES[i].nom));if(!l.length)l.push(0);const M=l.length;
  if(n>=M||!cfg.melange)ordre=Array.from({length:n},(_,k)=>l[Math.round(k*(M-1)/(n-1))]);
  else{const t=(M-2)/(n-2);ordre=Array.from({length:n},(_,k)=>k===0?l[0]:k===n-1?l[M-1]:l[1+Math.min(M-3,Math.floor((k-1)*t+Math.random()*t))]);ordre.sort((a,b)=>a-b);
    for(let k=1;k<n-1;k++)if(ordre[k]<=ordre[k-1])ordre[k]=l[Math.min(M-2,l.indexOf(ordre[k-1])+1)]}
  return ordre}
/* le lance-pierre du mode « Arme seule » : un petit coup sec, ou on maintient pour tirer très loin et très vite */
const LANCE_PIERRE={nom:'Lance-pierre',k:1,m:0,v:27,portee:8,cd:.34,r:.26,perce:0,balle:'caillou',pousse:9,bras:1,rot:'x',ecart:0};
const CHARGE_MIN=.2, CHARGE_MAX=.95;  // secondes d'appui : avant, tir court ; à la fin, tir au maximum
const tirCharge=f=>f<=0?LANCE_PIERRE:{...LANCE_PIERRE,v:38+f*30,portee:22+f*45,cd:.45,r:.3,perce:1,pousse:10+f*9,trace:'#ffffff'};
const RAMASSE={
 caillou:{nom:'Caillou',lance:1,k:3,m:.4,v:16,portee:10.8,cd:.45,r:.22,perce:0,pousse:6,rot:'x'},
 branche:{nom:'Branche',lance:1,k:2,m:.4,v:14,portee:8.4,cd:.45,r:.35,perce:0,pousse:8,coups:3,allonge:.5,rot:'x'},
};
/* qui est dans chaque place (1 à 4) : le skin choisi, avec la couleur de la place. Voir skins.js et habille(). */
const PERSOS=[];
const SAISONS=[
 {nom:'Printemps',effet:'on court un poil plus vite',vit:1.14,glisse:0, sol:'#f3dcae',herbe:'#6cc043',feuille:'#f4a6c4',ciel:'#fff3dc',meteo:'#ffc2da',neige:0},
 {nom:'Été',      effet:'il fait trop chaud, on est lents',vit:.82,glisse:0,sol:'#ffc877',herbe:'#b5b83c',feuille:'#4f9c3a',ciel:'#ffe7ae',meteo:null,neige:0},
 {nom:'Automne',  effet:'vitesse normale',vit:1,glisse:0,sol:'#e8a670',herbe:'#c98f35',feuille:'#e2622a',ciel:'#ffdcb8',meteo:'#e2702a',neige:0},
 {nom:'Hiver',    effet:'attention, ça glisse',vit:1,glisse:1,sol:'#e6edf5',herbe:'#a9c4bd',feuille:'#dfeaf3',ciel:'#dfeaff',meteo:'#ffffff',neige:1},
];
/* les ordinateurs : err = visée ratée, tir et coup = rapidité, esq = chance d'esquiver, vise = anticipation, vit = allure */
const ORDIS={facile:{nom:'Facile',err:.5,tir:.45,coup:.45,esq:.05,vise:0,vit:.82},normal:{nom:'Normal',err:.2,tir:1,coup:1,esq:.3,vise:.4,vit:1},difficile:{nom:'Difficile',err:.09,tir:1.8,coup:1.5,esq:.6,vise:.75,vit:1},enrage:{nom:'Enragé',err:.03,tir:3.2,coup:2.4,esq:.88,vise:1,vit:1}};
const CRIS=['OUGA !','BOUGA !','HOUBA !','GRRROU !','AOUUUH !','UNGA !','YABA !','ROAAAR !'];
const AIES=['AÏE !','BONK !','OUILLE !','PAF !','TCHAK !','BIM !'];
const hasard=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pioche=l=>l[Math.random()*l.length|0];
const borne=(v,a,b)=>v<a?a:v>b?b:v, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), $=i=>document.getElementById(i);
const ecartAngle=(a,b)=>{let d=(a-b)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
