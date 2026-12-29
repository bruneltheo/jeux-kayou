/* LE BRANCHEMENT à la plateforme Jeux Kayou (voir plateforme/protocole.md). Seul fichier ajouté au jeu de Théo.
   Kayou ouvert tout seul : ce fichier ne fait rien. Dans la plateforme : elle choisit les joueurs, lit les manettes et gère la pause. */
(()=>{const hote=(()=>{try{return parent!==window&&parent.KayouHote}catch{return null}})();if(!hote)return;
const dire=(type,d={})=>parent.postMessage({type:'kayou:'+type,...d},'*');
document.head.append(Object.assign(document.createElement('style'),{textContent:`#menu .bas,#pause,#fin .bas,#accueil,#onglets [data-o=touches],#onglets [data-o=manettes]{display:none!important}
#fin{padding-bottom:31vh}#fin h1{font-size:clamp(40px,8vh,90px)}#scores{margin-bottom:0}
#options-essai{position:fixed;right:14px;top:12px;z-index:4;font-size:14px;min-height:36px;padding:3px 12px}#options-essai.libre{top:auto;bottom:18px;right:calc(100vw/6);transform:translateX(50%)}`}));
const SYMB={rond:'●',triangle:'▲',carre:'■',etoile:'★',losange:'◆',croix:'✖',lune:'☾',goutte:'💧'},net=t=>String(t??'').replace(/[<>&"']/g,'').slice(0,14);

/* ---------- les réglages gardés sur l'ordi restent ceux de Théo : ce que la plateforme impose n'est pas enregistré ---------- */
const avant_=JSON.parse(JSON.stringify({k:cfg.k,m:cfg.m,mode:cfg.mode,niveaux:cfg.niveaux,ordis:cfg.ordis}));
Object.defineProperty(cfg,'toJSON',{value(){return{...this,...avant_}}});
cfg.separe=false;cfg.m=DEFAUT().m;

/* ---------- les touches : quatre claviers possibles, sans touche en double ---------- */
const T3={h:['KeyI'],b:['KeyK'],g:['KeyJ'],d:['KeyL'],tir:['KeyU'],coup:['KeyO'],saut:['KeyN'],cri:['KeyH'],danse:['KeyB'],emote:['KeyP'],pret:['Digit8']},
  T4={h:['Numpad8'],b:['Numpad5'],g:['Numpad4'],d:['Numpad6'],tir:['Numpad7'],coup:['Numpad9'],saut:['Numpad0'],cri:['Numpad1'],danse:['Numpad3'],emote:['NumpadDecimal'],pret:['NumpadEnter']},
  T2={tir:['Comma'],coup:['Period'],saut:['Slash'],cri:['Semicolon'],danse:['Quote'],emote:['BracketRight'],pret:['Enter']};
Object.assign(NOMS_T,{NumpadDecimal:'Pavé .',Quote:'Ù',BracketRight:'$'});
function regleClaviers(sources){const a=JSON.parse(JSON.stringify(avant_.k)),trois=sources.includes('clavier:3'),quatre=sources.includes('clavier:4');
  if(trois&&quatre)Object.assign(a[1],T2);else for(const q in a[1]){const l=a[1][q].filter(c=>trois?!Object.values(T3).flat().includes(c):quatre?!c.startsWith('Numpad'):true);a[1][q]=l.length?l:T2[q]||a[1][q]}
  if(trois)for(const q in a[0]){const l=a[0][q].filter(c=>!Object.values(T3).flat().includes(c));if(l.length)a[0][q]=l}
  cfg.k=[a[0],a[1],T3,T4]}

/* ---------- les manettes : une par joueur, déjà propre, au numéro de sa place ---------- */
FAMILLES.jcg.b[6]='L';FAMILLES.jcg.b[7]='ZL';FAMILLES.jcd.b[6]='R';FAMILLES.jcd.b[7]='ZR';
const place=Array(MAXJ).fill(null),tenu=Array(MAXJ).fill(0);
lisPads=function(){let l=[];try{l=navigator.getGamepads()}catch{}
  for(let k=0;k<MAXJ;k++){const g=place[k]===null?null:l[place[k]];if(!g){pads[k]=null;continue}
    const p=lecture(g)[0],a=pads[k],garde=enJeu()&&a?.neufs||[];p.famille=/Joy-Con gauche/.test(p.nom)?'jcg':/Joy-Con droit/.test(p.nom)?'jcd':p.famille;if(/PS5|PS4/.test(p.nom))p.famille='ps';
    p.neufs=p.b.map((q,i)=>!!a&&q&&!a.b[i]||!!garde[i]);if(g.kayou){[p.x,p.y]=g.axes;const v=Math.hypot(g.axes[2],g.axes[3])>.25;p.vx=v?g.axes[2]:0;p.vy=v?g.axes[3]:0}else{[p.x,p.y]=stick(g.axes[0],g.axes[1]);p.vx=p.vy=0}p.avX=a?.x||0;p.avY=a?.y||0;pads[k]=p}};
/* le bouton + ou Start appartient à la plateforme : pour se dire prêt, on garde le bouton du haut appuyé */
const lis_=lisJoueur,nom_=nomAction;let horloge=0;
lisJoueur=function(c){let o;if(c==='c2'||c==='c3'){const a=cfg.k[0];cfg.k[0]=cfg.k[+c[1]];o=lis_('c0');cfg.k[0]=a}else o=lis_(c);
  if(c[0]==='m'){const k=+c[1];if(!pads[k]?.b[3])tenu[k]=0;else if(!tenu[k])tenu[k]=performance.now();else if(tenu[k]>0&&performance.now()-tenu[k]>650&&etat.mode==='essai'){tenu[k]=-1;o.pret=true}}return o};
nomAction=function(c,a,tout){return a==='pret'&&c[0]==='m'?'Garde '+nomBouton(3,pads[+c[1]]):nom_(c,a,tout)};

/* ---------- la partie ---------- */
let liste=[],participants=[],gele=false,envoye=false,derniere='',numero=0;
const muetSi=oui=>{if(muet!==!!oui)coupeSon()};
const vraiCtrl=s=>/^clavier:[1-4]$/.test(s||'')?'c'+(s[8]-1):null;
function installe(d){liste=(d.joueurs||[]).slice(0,MAXJ);const ordis=(d.ordis||[]).slice(0,MAXJ-liste.length);participants=[...liste.map((q,i)=>({...q,n:i})),...ordis.map((q,i)=>({...q,n:i,robot:true}))];
  if(participants.length<2)participants.push({nom:'Ordi',couleur:'#f0382b',tete:liste[0]?.tete===3?1:3,robot:true,n:0});
  regleClaviers(liste.map(q=>q.source));
  joueurs.forEach((j,i)=>{const q=participants[i];place[i]=null;pads[i]=null;j.auto=false;if(!q){j.ctrl='rien';return}
    const c=vraiCtrl(q.source);if(!q.robot&&!c)place[i]=+(String(q.source).split(':')[1]||i);j.vrai=q.robot?'robot':c||'m'+i;j.ctrl=j.vrai;
    COULEURS[i]=q.couleur||COULEURS[i];habille(j,(q.tete||0)%SKINS.length);PERSOS[i]={...SKINS[j.skin],couleur:COULEURS[i],nom:((SYMB[q.symbole]||'')+' '+net(q.nom||SKINS[j.skin].nom)).trim()};
    j.anneau.material.color.set(COULEURS[i]);j.barre.style.setProperty('--c',COULEURS[i]);grottes[i].lueur.material.color.set(COULEURS[i])});grottes.forEach((g,i)=>g.territoire(joueurs[i]&&COULEURS[i]));
  const o=d.options||{};cfg.mode=o.partie==='seul'?'seul':'niveaux';cfg.niveaux=borne(Math.round(+o.niveaux)||10,2,ARMES.length);cfg.ordis=ORDIS[o.ordis]?o.ordis:'normal'}
function demarre(d,n){/* les photos des têtes choisies doivent être prêtes : sinon on attend un peu, trois secondes au plus */
  if(n!==numero)return;if((d.essais=(d.essais||0)+1)<30&&joueurs.some(j=>j.ctrl!=='rien'&&!portraitsSkin[j.skin])){setTimeout(()=>demarre(d,n),100);return}
  for(const j of joueurs){portraits[j.i]=portraitsSkin[j.skin]||'';j.fete=false;j.m.racine.visible=j.ctrl!=='rien'}
  moy=16;lent=0;repit=4000;gele=false;envoye=false;cam.clearViewOffset();$('options').hidden=true;oublie();bas.clear();
  /* l'entraînement avant la première partie, pas à chaque revanche */
  const cle=JSON.stringify([participants.map(q=>[q.source,q.tete]),d.options]);if((d.options?.entrainement??'oui')==='oui'&&cle!==derniere)lanceEssai();else lancePartie();derniere=cle}
const lance_=lancePartie;lancePartie=function(g){lance_(g);moy=16;lent=0;repit=4000;for(const t of textes){const s=t.e.firstChild,i=joueurs.findIndex(j=>j.ctrl!=='robot'&&j.ctrl!=='rien'&&courtCtrl(j.ctrl)===s?.textContent);if(i>=0)s.textContent=PERSOS[i].nom}};
Object.assign(NOMS,{c2:'Clavier I J K L',c3:'Pavé numérique'});
/* le classement : au dernier debout, ou au nombre de manches en mode arme seule */
const fin_=finPartie;finPartie=function(){const l=joueurs.filter(j=>j.etat!=='absent').map(j=>({j,s:seul()?j.manches||0:j.victoires||0,r:j.rang||9}));
  l.sort((a,b)=>seul()?b.s-a.s||a.r-b.r:a.r-b.r);const pareil=(a,b)=>a.r===b.r&&(!seul()||a.s===b.s);l.forEach((q,i)=>q.rang=i&&pareil(q,l[i-1])?l[i-1].rang:i+1);l.forEach(q=>{q.j.rang=q.rang});
  fin_();cadreMenu();if(!envoye){envoye=true;dire('fin',{classement:l.map(q=>{const p=participants[q.j.i];return{rang:q.rang,joueur:p.n,nom:p.nom,score:q.s,robot:!!p.robot,equipe:null}})})}};
/* les bonshommes de la fin montent un peu, pour laisser la place aux boutons de la plateforme */
const cadre_=cadreMenu;cadreMenu=function(){cam.clearViewOffset();cadre_();if(etat.mode==='fin')cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.1,innerWidth,innerHeight)};

/* ---------- la pause : la plateforme montre son propre écran ---------- */
pause=function(){setTimeout(()=>{try{if(!gele&&etat.mode==='jeu'&&!parent.document.hasFocus())dire('pause')}catch{}},60)};
reprend=function(){};
const image_=avance;avance=function(dt){if(gele||!$('options').hidden)return;image_(dt)};
const surveille_=surveille;surveille=function(ms){if(enJeu()&&!gele)surveille_(ms)};
addEventListener('message',e=>{if(e.source!==parent||typeof e.data?.type!=='string'||!e.data.type.startsWith('kayou:'))return;const d=e.data,t=d.type.slice(6);
  if(t==='demarrer'){numero++;allumeSon();if(d.son!==undefined)muetSi(!d.son);installe(d);demarre({...d},numero)}
  else if(t==='pause'){gele=true;bas.clear()}else if(t==='reprendre'){gele=false;bas.clear();oublie()}
  else if(t==='arreter'){numero++;versMenu()}
  else if(t==='son')muetSi(d.coupe)
  else if(t==='remplacer'){const j=joueurs[d.joueur];if(!j||!liste[d.joueur])return;j.ctrl=d.robot?'robot':j.vrai;j.robot=null;j.charge=0;if(etat.mode==='essai'){j.pret=!!d.robot;peintEssai(j)}}});

/* ---------- les menus : seules les options de Kayou restent, depuis l'entraînement ---------- */
toucheMenu=function(e){if($('options').hidden||document.activeElement?.type==='range')return;const s={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.code];if(s){e.preventDefault();promene(s)}};
const menuPads=padsMenu;padsMenu=function(){if($('options').hidden)return;const m=etat.mode;etat.mode='menu';try{menuPads()}finally{if(etat.mode==='menu')etat.mode=m;oublie()}};
const bo=Object.assign(document.createElement('button'),{id:'options-essai',className:'doux',textContent:'Armes, pouvoirs, dinos…',hidden:true,tabIndex:-1});document.body.append(bo);let reglesAvant='';
const etatRegles=()=>JSON.stringify([cfg.mode,cfg.niveaux,cfg.melange,cfg.sansA]);
bo.onclick=()=>{reglesAvant=etatRegles();ouvreOptions('armes')};
fermeOptions=function(){capture=null;$('options').hidden=true;document.activeElement?.blur();oublie();bas.clear();if(etat.mode==='essai'&&etatRegles()!==reglesAvant)lanceEssai()};$('ferme-options').onclick=()=>fermeOptions();
const ecrans_=ecrans;ecrans=function(){ecrans_();bo.hidden=etat.mode!=='essai';if(!bo.hidden){const G=grille(),libre=G.c*G.l>participants.length&&G.c>2;bo.className='doux'+(libre?' libre':'');bo.textContent=G.c>2&&!libre?'Options':'Armes, pouvoirs, dinos…'}};
/* ---------- la vue de chaque joueur sur son téléphone : par ses yeux, ou au-dessus de lui ---------- */
const lisse_=lisJoueur;lisJoueur=function(c){const o=lisse_(c),a=c[0]==='m'?pads[+c[1]]?.brut.cap:undefined;if(a!==undefined&&enJeu()){o.vx=Math.sin(a);o.vz=-Math.cos(a)}return o};
const oeil=new T.PerspectiveCamera(60,2,.12,260);let revenu=[];const cielFps=new T.Color('#a9d8ee');
window.KayouJeu?.vue?.(v=>{const j=joueurs[v.joueur];const salle=etat.mode==='essai';if(!salle&&etat.mode!=='jeu'||!j||j.etat==='absent')return null;if(salle)montreSalle(SALLES[j.i]);
  const vit=j.etat==='vivant';if(vit&&!revenu[j.i])KayouJeu.regarder(v.joueur,Math.PI-j.a);revenu[j.i]=vit;
  if(!vit)v.vue='haut'; // tombé ou dans sa grotte : on voit l'arène d'en haut en attendant
  const fps=v.vue==='fps',vu=j.m.racine.visible;KayouJeu.placer(oeil,v,j.etat==='elimine'?0:j.x,2.15,j.etat==='elimine'?0:j.z,j.etat==='elimine'?34:17);
  let range=null;const fond=scene.background;if(fps){scene.background=cielFps;/* l'arme dans la main, au bord de l'image ; elle s'avance quand on frappe */const a=j.m.main,p=a.parent,q=[a.position.clone(),a.rotation.clone(),a.scale.clone()],e=Math.min(1,Math.max(j.attaque||0,j.frappe||0)*4);
    j.m.racine.visible=false;scene.add(oeil);oeil.add(a);a.position.set(.42-e*.3,-.62+e*.2,-1.5-e*.4);a.rotation.set(-.5-e*.9,-.35,0);range=()=>{p.add(a);a.position.copy(q[0]);a.rotation.copy(q[1]);a.scale.copy(q[2]);scene.remove(oeil)}}
  return{rendu,scene,camera:oeil,dessus:(g,l,h)=>{if(!vit)return;const w=l*.2,x=(l-w)/2,y=h*.14,e=h*.022;g.fillStyle='#2a1710';g.fillRect(x-3,y-3,w+6,e+6);g.fillStyle=PERSOS[j.i].couleur;g.fillRect(x,y,w*Math.max(0,j.pv/j.pvMax),e)},apres:()=>{scene.background=fond;range?.();j.m.racine.visible=vu}}});
dire('pret',{jeu:'kayou'})})();
