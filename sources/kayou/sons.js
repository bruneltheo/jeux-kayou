/* LE SON : que des bruitages enregistrés, rigolos mais collés à l'action. Pas de musique. */
let ac=null,sortie,busB,muet=false;const SONS={};
async function allumeSon(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
  try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
  sortie=ac.createDynamicsCompressor();sortie.threshold.value=-14;sortie.ratio.value=5;const g=ac.createGain();g.gain.value=muet?0:.9;sortie.connect(g).connect(ac.destination);sortie.vol=g;
  busB=ac.createGain();busB.gain.value=cfg.bruits;busB.connect(sortie);
  const lire=async(k,v)=>{const s=atob(v),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const b=await ac.decodeAudioData(u.buffer);(SONS[k.replace(/\d+$/,'')]??=[]).push(b)};
  await Promise.all(Object.entries(ENREGISTREMENTS).map(([k,v])=>lire(k,v).catch(()=>{})))}
function regleVolumes(){if(ac)busB.gain.value=cfg.bruits}
function coupeSon(){muet=!muet;if(sortie)sortie.vol.gain.setTargetAtTime(muet?0:.9,ac.currentTime,.03);return muet}
const dernier={},repete={};
/* n : la famille de sons, v : volume, h : hauteur, x : place à l'écran, dec : retard. On ne joue jamais deux fois de suite la même prise. */
function bruit(n,v=.6,h=1,{x=0,dec=0,var_=.1,max=0}={}){if(!ac||!SONS[n])return;const t=ac.currentTime+dec;if(dernier[n]&&t-dernier[n]<.035&&!dec)return;dernier[n]=t;
  const l=SONS[n];let k=Math.random()*l.length|0;if(l.length>1&&k===repete[n])k=(k+1)%l.length;repete[n]=k;
  const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();s.buffer=l[k];s.playbackRate.value=h*(1+hasard(-var_,var_));g.gain.value=v;if(max){g.gain.setValueAtTime(v,t+max*.7);g.gain.linearRampToValueAtTime(0,t+max)}p.pan.value=borne(x/W*.7,-.8,.8);s.connect(g).connect(p).connect(busB);s.start(t);if(max)s.stop(t+max)}
/* chacun a sa voix : Zozo aigu, Joe moyen, Théo grave, Semos éraillé */
const VOIX=new Proxy([],{get:(_,i)=>PERSOS[i]?.voix??1});
const BRUIT={
 proutRoule:(i,x)=>bruit(Math.random()<.7?'prout':'protte',.6,1.35+(VOIX[i]-1)*.4,{x,var_:.18,max:.75}),
 lancePierre:(f,x)=>{bruit('ressort',.45+f*.25,1.7-f*.5,{x,max:.6});bruit('fend',.5+f*.3,1.2+f*.3,{x})},
 danse:(n,x)=>bruit(['boing','poule','zip','cling','hop','hop','pouet','cuir'][n],.55,1,{x,max:1}),
 emote:(s,i,x)=>{const v=VOIX[i],o={x,max:1.5};({salut:()=>bruit('hop',.7,v,o),rire:()=>bruit('ricane',.8,v,o),bravo:()=>bruit('bravo',.5,1.1,o),honte:()=>bruit('gemit',.6,v,o),nargue:()=>bruit('protte',.7,1.3,o),pleure:()=>bruit('gemit',.8,v*1.4,o),muscle:()=>bruit('grogne',.8,v,o),dodo:()=>bruit('grogne',.5,v*.6,o)})[s]()},
 lancer:(a,x,i)=>{if(i!==undefined&&a.lance&&Math.random()<.5)bruit('ouf',.45,VOIX[i],{x});for(const[n,v,h,max]of a.son||[['fend',.7,1]])bruit(n,v,h,{x,max:max||0})},
 coup:x=>bruit('fendG',.6,1.1,{x}), touche:(x,f)=>{bruit('claque',.55,f>7?.8:1.05,{x});bruit('chair',.6,1,{x});if(f>7)bruit('roc',.55,1,{x})}, pousse:x=>{bruit('boing',.45,1.5,{x,max:.55});bruit('claque',.4,.9,{x})},
 mur:x=>bruit('cail',.35,1.3,{x}), perce:x=>bruit('craq',.6,1.1,{x}), ramasse:x=>bruit('pop',.5,1.1,{x}), roule:x=>{bruit('zip',.35,.8,{x});bruit('cuir',.35,1.4,{x})},
 herbe:x=>bruit('herbe',.4,1,{x}), cri:(i,x)=>bruit(pioche(['grogne','cri','hou','singe']),.8,VOIX[i],{x,max:1.2}),
 prout:(i,x)=>{bruit('prout',1,[1.15,1,.8,1.3][i%4],{x,var_:.06});bruit('ouf',.4,VOIX[i],{x})}, elimine:(i,x)=>{bruit('protte',.9,1,{x});bruit('oooh',.8,VOIX[i],{x,dec:.3})},
 tic:(x,k)=>bruit('tic',.75,1+k*.15,{x,var_:0}), explose:x=>{bruit('explo',1,.95,{x,max:1.3});bruit('splotch',.6,.9,{x})},
 grotte:x=>{bruit('roc',.5,.7,{x});bruit('hop',.5,1.1,{x})}, bete:x=>{bruit('trompe',.8,.8,{x,var_:.05,max:1.5});bruit('grave',.6,.6,{x})}, sabot:x=>bruit('pas',.35,.9,{x}),
 cochon:x=>bruit('grogne',.8,1.2,{x}), rex:x=>bruit('rex',1,.95,{x,var_:.05}), pasRex:x=>bruit('pas',.8,.6,{x}), raptor:x=>bruit('raptor',.8,1,{x}), ptero:x=>{bruit('ptero',.7,.75,{x});bruit('ailes',.6,.7,{x})}, trice:x=>bruit('rugit',.9,.7,{x}),
 siffle:x=>bruit('siffle',.35,.7,{x}), vent:x=>bruit('vent',.7,1,{x}), tonnerre:x=>{bruit('elec',.55,1,{x,max:.6});bruit('tonnerre',.9,1.1,{x})},
 passe:x=>bruit('magie',.4,1.1,{x}), croc:x=>bruit('croc',.7,1,{x}), cling:x=>bruit('cling',.55,1.3,{x}), feu:x=>bruit('feu',.4,1.1,{x,max:.8}),
 onde:(i,x)=>{bruit('rugit',.9,VOIX[i],{x,max:1.2});bruit('boing',.4,.7,{x,max:.8})},
 pouvoir:{cafe:x=>{bruit('glou',.8,1.1,{x});bruit('glou',.7,1.25,{x,dec:.3});bruit('rot',.6,1.1,{x,dec:.65})},eclair:()=>{},cri:x=>bruit('hop',.8,.8,{x}),viande:x=>{bruit('miam',.9,1,{x});bruit('rot',.6,.9,{x,dec:.45})},os:x=>bruit('cling',.6,1,{x}),piment:x=>{bruit('croc',.8,1,{x});bruit('gemit',.45,1.5,{x,dec:.25,max:.8})},glace:x=>bruit('glace',.8,.9,{x}),fantome:x=>bruit('hou',.8,1.4,{x}),ostour:x=>{bruit('cling',.5,.9,{x});bruit('tour',.5,1,{x})},boule:x=>bruit('ressort',.6,.9,{x}),haricot:x=>{bruit('miam',.7,1,{x});bruit('protte',.8,1.1,{x,dec:.35})},vampire:x=>bruit('ricane',.8,.8,{x,max:1.4}),triple:x=>{for(let k=0;k<3;k++)bruit('pop',.7,1+k*.2,{x,dec:k*.12})},escargot:x=>bruit('gemit',.6,.8,{x,max:1}),bazar:x=>{bruit('zip',.7,.8,{x});bruit('oooh',.6,1.1,{x,dec:.2})},pluie:x=>bruit('siffle',.5,.8,{x}),rikiki:x=>bruit('ricane',.8,1.6,{x,max:1.2}),
  champi:x=>{bruit('miam',.7,1,{x});bruit('boing',.6,.7,{x,dec:.2})}},
 saison:i=>bruit(['oiseau','grillon','feuilles','vent'][i],.7,1),
 fin:i=>{bruit('bravo',.8);bruit('ricane',.8,VOIX[i]||1,{dec:.5});bruit('pouet',.7,1,{dec:1.2})}, compte:n=>bruit('bois',.6,1.6-n*.15,{var_:0}), depart:()=>bruit('pouet',.7,.9), menu:()=>bruit('bois',.5,1.5)};
