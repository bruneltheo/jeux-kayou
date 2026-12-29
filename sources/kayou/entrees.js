/* LES COMMANDES : deux joueurs sur un clavier, huit manettes, et toutes les touches se changent dans les options.
   Les codes clavier sont la place des touches (KeyW = Z sur un clavier français). */
const ACTIONS=[['h','Haut'],['b','Bas'],['g','Gauche'],['d','Droite'],['tir','Lancer / tirer'],['coup','Taper'],['saut','Roulade'],['cri','Crier'],['danse','Danser'],['emote','Emote'],['pret','Je suis prêt']];
const DEFAUT=()=>({k:[{h:['KeyW'],b:['KeyS'],g:['KeyA'],d:['KeyD'],tir:['KeyF'],coup:['KeyG'],saut:['Space'],cri:['KeyR'],danse:['KeyT'],emote:['KeyY'],pret:['KeyE']},{h:['ArrowUp'],b:['ArrowDown'],g:['ArrowLeft'],d:['ArrowRight'],tir:['KeyK','Numpad1'],coup:['KeyL','Numpad2'],saut:['Semicolon','Numpad0'],cri:['KeyP','Numpad3'],danse:['KeyO','Numpad4'],emote:['KeyI','Numpad5'],pret:['Enter','NumpadEnter']}],
  m:{tir:[2,7],coup:[1,5],saut:[0,4],cri:[3],danse:[6,8],emote:[10,11],pret:[9]},bruits:1,vibre:true,ordis:'normal',image:'auto',separe:false,niveaux:10,melange:true,sansA:[],sansP:[],sansE:[],freqE:'normal',freqP:'normal',vitesse:'normal',mode:'niveaux',manches:'2'});
let cfg=DEFAUT();try{const s=JSON.parse(localStorage.getItem('caillou-touches'));if(s?.k?.length===2){const d=DEFAUT();cfg={...d,...s,k:d.k.map((q,i)=>({...q,...s.k[i]})),m:{...d.m,...s.m}}}}catch{}
for(const k of['sansA','sansP','sansE'])if(!Array.isArray(cfg[k]))cfg[k]=[];cfg.niveaux=borne(Math.round(+cfg.niveaux)||10,2,ARMES.length);
const gardeCfg=()=>{try{localStorage.setItem('caillou-touches',JSON.stringify(cfg))}catch{}};
/* noms lisibles */
let clavierReel=null;try{navigator.keyboard?.getLayoutMap?.().then(m=>{clavierReel=m;if(typeof peintChoix==='function'&&etat.mode==='salon')peintChoix()}).catch(()=>{})}catch{}
const NOMS_T={Space:'Espace',Enter:'Entrée',NumpadEnter:'Entrée (pavé)',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Maj gauche',ShiftRight:'Maj droite',ControlLeft:'Ctrl gauche',ControlRight:'Ctrl droite',AltLeft:'Alt',AltRight:'Alt Gr',Tab:'Tab',Backspace:'Retour',CapsLock:'Verr. maj',Delete:'Suppr'},AZERTY={KeyQ:'A',KeyA:'Q',KeyW:'Z',KeyZ:'W',Semicolon:'M',KeyM:',',Comma:';',Period:':',Slash:'!'};
const nomTouche=c=>NOMS_T[c]||(clavierReel?.get(c)||'').toUpperCase()||AZERTY[c]||c.replace(/^Key|^Digit/,'').replace('Numpad','Pavé ');
/* chaque famille de manette a ses noms de boutons ; les numéros, eux, disent la place du bouton (0 en bas, 1 à droite, 2 à gauche, 3 en haut) */
const FAMILLES={
 xbox:{nom:'Xbox',b:['A','B','X','Y','LB','RB','LT','RT','Select','Start','Stick G','Stick D','Croix haut','Croix bas','Croix gauche','Croix droite','Logo']},
 ps:{nom:'PlayStation',b:['Croix','Rond','Carré','Triangle','L1','R1','L2','R2','Share','Options','L3','R3','Haut','Bas','Gauche','Droite','PS']},
 switch:{nom:'Switch',b:['B','A','Y','X','L','R','ZL','ZR','−','+','Stick G','Stick D','Croix haut','Croix bas','Croix gauche','Croix droite','Home','Capture']},
 jcg:{nom:'Joy-Con gauche',b:['◀','▼','▲','▶','SL','SR','ZL','','L','−','Stick','','','','','','Capture']},
 jcd:{nom:'Joy-Con droit',b:['A','X','B','Y','SL','SR','','ZR','R','+','Stick','','','','','','Home']}};
const familleDe=id=>/054c|sony|dualsense|dualshock|playstation/i.test(id)?'ps':/product:\s*2006|057e-2006|joy-?con \(l\)/i.test(id)?'jcg':/product:\s*2007|057e-2007|joy-?con \(r\)/i.test(id)?'jcd':/057e|nintendo|switch|joy-?con|^pro controller/i.test(id)?'switch':'xbox';
const nomBouton=(b,p)=>FAMILLES[p?.famille||'xbox'].b[b]||'Bouton '+(b+1);
/* pour dire oui dans les menus : A chez Nintendo est à droite, chez les autres il est en bas */
const boutonOui=p=>p?.famille==='switch'?1:0, boutonNon=p=>p?.famille==='switch'?0:1;
function nomAction(c,a,tout){if(c[0]==='m'){const p=pads[+c[1]],l=(cfg.m[a]||[]).filter(b=>FAMILLES[p?.famille||'xbox'].b[b]!=='');return(tout?l:l.slice(0,1)).map(b=>nomBouton(b,p)).join(' ou ')}const l=cfg.k[+c[1]][a];return(tout?l:l.slice(0,1)).map(nomTouche).join(' ou ')}
const nomBouger=c=>c[0]==='m'?'Stick':['h','g','b','d'].map(a=>nomAction(c,a)).join(' ').replace('↑ ← ↓ →','Flèches').replace('Z Q S D','ZQSD');

const bas=new Set(),neuf=new Set();let capture=null; // capture : une fonction qui attend la prochaine touche
addEventListener('keydown',e=>{if(capture){e.preventDefault();e.stopPropagation();if(!e.repeat)capture('k',e.code);return}
  if(e.ctrlKey&&!/^Control/.test(e.code)||e.metaKey)return;allumeSon();if(!e.repeat){bas.add(e.code);neuf.add(e.code)}if(enJeu()&&/^(Arrow|Space|Tab|Enter|Alt|Slash|Quote)/.test(e.code))e.preventDefault();if(!e.repeat)toucheMenu(e)});
addEventListener('keyup',e=>bas.delete(e.code));addEventListener('blur',()=>{bas.clear();if(etat.mode==='jeu'&&!window.ROBOT)pause()});addEventListener('pointerdown',()=>allumeSon());
/* chaque manette garde sa place tant qu'elle est branchée */
const pads=Array(MAXJ).fill(null),places=new Map();let manettesBloquees=false;
const presse=q=>!!q&&(q.pressed||q.value>.4);
/* le stick : zone morte au centre, et plein régime avant le bout, car ceux de la Switch en Bluetooth n'atteignent pas toujours 1 */
function stick(x=0,y=0,mort=.22){const n=Math.hypot(x,y);if(n<mort)return[0,0];const k=Math.min(1,(n-mort)/(.82-mort))/n;return[x*k,y*k]}
/* certaines manettes non reconnues par le navigateur rangent la croix (ou le stick du Joy-Con seul) dans un axe à huit positions */
function chapeau(v){if(v===undefined||v<-1.05||v>1.05)return null;const a=Math.round((v+1)*3.5)*Math.PI/4;return[Math.sin(a),-Math.cos(a)]}
/* une manette réelle donne une manette de jeu, ou deux quand on sépare une paire de Joy-Con */
function lecture(p){const id=p.id||'',f=familleDe(id),b=p.buttons.map(presse),x=p.axes,base={brut:p,nom:id,famille:f,paire:/joy-?con l\+r|product:\s*200e/i.test(id)};
  if(base.paire&&cfg.separe){const plein=(q)=>Array.from({length:17},(_,k)=>!!q[k]);
    /* tenus à l'horizontale : on tourne les sticks et les boutons d'un quart de tour */
    return[{...base,cle:p.index+'g',famille:'jcg',moitie:'gauche',ax:[x[1]||0,-(x[0]||0),0,0],b:plein({0:b[14],1:b[13],2:b[12],3:b[15],4:b[18],5:b[19],6:b[6],8:b[4],9:b[8],10:b[10],16:b[17]})},
           {...base,cle:p.index+'d',famille:'jcd',moitie:'droite',ax:[-(x[3]||0),x[2]||0,0,0],b:plein({0:b[1],1:b[3],2:b[0],3:b[2],4:b[20],5:b[21],7:b[7],8:b[5],9:b[9],10:b[11],16:b[16]})}]}
  const seul=f==='jcg'||f==='jcd',norme=p.mapping==='standard'||p.mapping===undefined;let ax=[x[0]||0,x[1]||0,seul||!norme?0:x[2]||0,seul||!norme?0:x[3]||0];
  if(!norme){const h=x.length>9?chapeau(x[9]):null;if(h)ax=[h[0],h[1],0,0];if(f==='switch'||seul)for(let k=12;k<16;k++)b[k]=false}
  return[{...base,cle:String(p.index),ax,b}]}
/* Une manette n'a une place (1 à 8) qu'à partir du premier bouton pressé : les appareils fantômes que Windows déclare
   comme des manettes ne prennent donc plus la place des vraies. Steam et certains pilotes montrent aussi la même manette
   deux fois : deux appuis au même instant, c'est un doublon, on n'en garde qu'un. */
const vues=new Map(),memoire=Array(MAXJ).fill(null),appuis=new Map();let doublon=70,enAttente=0;
function lisPads(){let l=[];try{l=[...navigator.getGamepads()].filter(p=>p&&p.connected&&p.buttons.length>=4).flatMap(lecture);manettesBloquees=false}catch{manettesBloquees=true}
  for(const[i,n]of places)if(!l.some(p=>p.cle===i)){places.delete(i);pads[n]=null;if(!window.ROBOT||window.F)debranchee(n)}
  for(const k of vues.keys())if(!l.some(p=>p.cle===k))vues.delete(k);
  const t=performance.now();enAttente=0;
  for(const p of l){let n=places.get(p.cle);const av0=vues.get(p.cle),appui=!!av0&&p.b.some((q,i)=>q&&!av0[i]);vues.set(p.cle,p.b);let nouvelle=false;
    if(n===undefined){if(!appui){enAttente++;continue}
      if([...appuis].some(([c,q])=>c!==p.cle&&places.has(c)&&t-q<doublon))continue;
      const libre=[...pads.keys()].filter(k=>![...places.values()].includes(k));if(!libre.length)continue;
      n=libre.find(k=>memoire[k]===p.nom&&joueurs.some(j=>j.ctrl==='m'+k))??libre[0];places.set(p.cle,n);memoire[n]=p.nom;nouvelle=true}
    if(appui)appuis.set(p.cle,t);
    const a=pads[n],av=nouvelle?av0:a?.b||[],garde=enJeu()&&a?.neufs||[],b=p.b;p.neufs=b.map((q,i)=>q&&!av[i]||!!garde[i]);[p.x,p.y]=stick(p.ax[0],p.ax[1]);p.croixX=(b[15]?1:0)-(b[14]?1:0);if(b[14])p.x=-1;if(b[15])p.x=1;if(b[12])p.y=-1;if(b[13])p.y=1;
    [p.vx,p.vy]=stick(p.ax[2],p.ax[3],.4);p.avX=a?.x||0;p.avY=a?.y||0;pads[n]=p;if(nouvelle)branchee(n)}
  if(capture)pads.forEach((p,n)=>{const b=p?p.neufs.indexOf(true):-1;if(b>=0&&capture){p.neufs=[];capture('m',b)}})}
/* le vrai nom de ce qui commande un personnage : « Manette 2 (Switch) » */
const typePad=k=>pads[k]?FAMILLES[pads[k].famille].nom:'';
const courtCtrl=c=>c[0]==='m'?'Manette '+(+c[1]+1):NOMS[c];
const longCtrl=c=>c[0]==='m'&&pads[+c[1]]?courtCtrl(c)+' ('+typePad(+c[1])+')':NOMS[c];
const RIEN={x:0,z:0,tir:false,coup:false,saut:false,cri:false,danse:false,emote:false,pret:false};
function lisJoueur(c){const o={...RIEN};
  if(c==='c0'||c==='c1'){const k=cfg.k[+c[1]],t=a=>k[a].some(q=>bas.has(q)),n=a=>k[a].some(q=>neuf.has(q));o.x=t('d')-t('g');o.z=t('b')-t('h');o.tir=t('tir')||n('tir');for(const a of['coup','saut','cri','danse','emote','pret'])o[a]=n(a)}
  else if(c[0]==='m'){const p=pads[+c[1]];if(p){o.x=p.x;o.z=p.y;o.vx=p.vx;o.vz=p.vy;o.tir=cfg.m.tir.some(b=>p.b[b]||p.neufs[b]);for(const a of['coup','saut','cri','danse','emote','pret'])o[a]=cfg.m[a].some(b=>p.neufs[b])}}
  const n=Math.hypot(o.x,o.z);if(n>1){o.x/=n;o.z/=n}return o}
function vibre(c,f,ms=130){if(c?.[0]!=='m'||!cfg.vibre)return;try{pads[+c[1]]?.brut.vibrationActuator?.playEffect('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,f),weakMagnitude:Math.min(1,f*.7)})?.catch?.(()=>{})}catch{}}
const oublie=()=>{neuf.clear();for(const p of pads)if(p)p.neufs=[]};
