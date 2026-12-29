/* LES MENUS : choisir qui joue, la pause, la fin, et la boucle du jeu. */
const NOMS={robot:'Ordinateur',rien:'Personne',libre:'En attente…',c0:'Clavier gauche',c1:'Clavier droit',m0:'Manette 1',m1:'Manette 2',m2:'Manette 3',m3:'Manette 4',m4:'Manette 5',m5:'Manette 6',m6:'Manette 7',m7:'Manette 8'};
const humain=j=>j.ctrl!=='robot'&&j.ctrl!=='rien';
function ecrans(){for(const[i,m]of[['menu','menu'],['salon','salon'],['pause','pause'],['fin','fin'],['essai','essai']])$(i).hidden=etat.mode!==m;$('hud').hidden=$('saison').hidden=!(etat.mode==='jeu'||etat.mode==='pause');if(etat.mode!=='jeu')$('annonce').textContent='';if(enJeu())document.activeElement?.blur();const b=[...document.querySelectorAll('.ecran:not([hidden]) .gros')].pop();b?.focus({preventScroll:true})}
function aideDe(c){if(c==='robot')return'Niveau '+ORDIS[cfg.ordis].nom.toLowerCase();if(c==='libre')return'Appuie sur un bouton de ta manette';if(c[0]==='m')return(pads[+c[1]]?.famille[0]==='j'?'SL et SR':[4,5].map(b=>nomBouton(b,pads[+c[1]])).join(' et '))+' pour changer de skin';return[nomBouger(c)+' bouger',...[['tir','tirer'],['coup','taper'],['saut','rouler'],['danse','danser'],['emote','emote']].map(([a,b])=>nomAction(c,a)+' '+b)].join(', ')}

/* ---------- le salon : le mode, le nombre de joueurs, et le skin de chacun ---------- */
function peintChoix(){const l=joueurs.filter(j=>j.ctrl!=='rien'),h=l.filter(humain).length,o=l.length-h;$('choix').style.setProperty('--n',l.length);$('choix').classList.toggle('foule',l.length>5);
  $('choix').innerHTML=joueurs.map(j=>j.ctrl==='rien'?'':`<div class="carte${j.ctrl==='libre'?' libre':''}" data-i="${j.i}" style="--c:${COULEURS[j.i]}"><div class="nom"><button data-q="moins" aria-label="Skin précédent">◀</button><button data-q="skins" class="t">${PERSOS[j.i].nom}</button><button data-q="plus" aria-label="Skin suivant">▶</button></div><button data-q="ctrl" class="qui">${longCtrl(j.ctrl)}</button><small>${aideDe(j.ctrl)}</small></div>`).join('');
  const nb=(id,a,b,v)=>$(id).innerHTML=Array.from({length:b-a+1},(_,k)=>`<button class="doux" data-n="${a+k}" aria-pressed="${a+k===v}">${a+k}</button>`).join('');nb('n-joueurs',1,MAXJ,h);nb('n-ordis',Math.max(0,2-h),MAXJ-h,o);$('ligne-ordis').hidden=h===MAXJ;
  $('v-mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cfg.mode));
  const att=l.some(j=>j.ctrl==='libre');$('bagarre').disabled=att||l.length<2;$('bagarre').textContent=att?'On attend une manette':'Bagarre !';peintRegle();
  try{localStorage.setItem('kayou-salon',JSON.stringify({c:joueurs.map(j=>j.ctrl),s:joueurs.map(j=>j.skin)}))}catch{}if(etat.mode==='salon')cadreMenu()}
/* le clavier est donné d'office (auto) : la première manette qui appuie prend sa place */
function donneCtrl(j){const pris=joueurs.map(q=>q.ctrl),k=pads.findIndex((p,k)=>p&&!pris.includes('m'+k));j.ctrl=k>=0?'m'+k:!pris.includes('c0')?'c0':!pris.includes('c1')?'c1':'libre';j.auto=j.ctrl[0]==='c'}
function regleNombre(h,o){const l=joueurs.filter(humain);for(const j of l.slice(h))j.ctrl='rien';for(const j of joueurs)if(!humain(j))j.ctrl='rien';for(const j of joueurs)if(joueurs.filter(humain).length<h&&!humain(j))donneCtrl(j);
  let n=borne(o,Math.max(0,2-h),MAXJ-h);for(const j of joueurs)if(j.ctrl==='rien'&&n-->0)j.ctrl='robot';serreRangs();peintChoix()}
/* ceux qui jouent prennent les premières places : les grottes et les cases de l'entraînement n'ont pas de trou */
function serreRangs(){for(const a of joueurs){if(a.ctrl!=='rien')continue;const b=joueurs.find(j=>j.i>a.i&&j.ctrl!=='rien');if(!b||b.i<4)continue;const s=a.skin;a.ctrl=b.ctrl;a.auto=b.auto;b.ctrl='rien';b.auto=false;habille(a,b.skin);habille(b,s)}}
const nbHumains=()=>joueurs.filter(humain).length,nbOrdis=()=>joueurs.filter(j=>j.ctrl==='robot').length;
function change(i,s=1){const l=['c0','c1',...pads.map((p,k)=>p?'m'+k:0).filter(Boolean),'robot'],pris=joueurs.filter(j=>j.i!==i).map(j=>j.ctrl);let k=l.indexOf(joueurs[i].ctrl);do k=(k+s+l.length)%l.length;while(l[k].length===2&&pris.includes(l[k]));joueurs[i].ctrl=l[k];joueurs[i].auto=false;peintChoix();BRUIT.menu();$('choix').querySelector(`[data-i="${i}"] .qui`)?.focus()}
/* on ne peut pas prendre le skin d'un autre joueur présent ; s'il est à quelqu'un d'absent, on échange */
function prendSkin(j,k){const q=joueurs.find(q=>q!==j&&q.skin===k);if(q){if(q.ctrl!=='rien')return false;const a=j.skin;habille(j,k);habille(q,a)}else habille(j,k);j.m.racine.visible=true;peintChoix();salue(j);return true}
function tourneSkin(j,s){let k=j.skin;do k=(k+s+SKINS.length)%SKINS.length;while(joueurs.some(q=>q!==j&&q.skin===k&&q.ctrl!=='rien'));prendSkin(j,k)}
/* la garde-robe : toutes les têtes d'un coup */
let pourQui=0;
function ouvreSkins(i){pourQui=i;$('skins').hidden=false;peintSkins();$('grille-skins').querySelector('[aria-pressed=true]')?.focus()}
function peintSkins(){const j=joueurs[pourQui];$('skins').style.setProperty('--c',COULEURS[pourQui]);$('titre-skins').textContent='Joueur '+(joueurs.filter(q=>q.ctrl!=='rien').indexOf(j)+1)+', choisis ton skin';$('grille-skins').innerHTML=SKINS.map((s,k)=>{const q=joueurs.find(q=>q!==j&&q.skin===k&&q.ctrl!=='rien');return`<button data-k="${k}" aria-pressed="${j.skin===k}" ${q?'disabled':''}><img alt="" src="${portraitsSkin[k]||''}"><b>${s.nom}</b></button>`}).join('')}
function fermeSkins(){$('skins').hidden=true;$('bagarre').focus()}
$('grille-skins').onclick=e=>{const b=e.target.closest('button');if(b&&prendSkin(joueurs[pourQui],+b.dataset.k))fermeSkins()};
$('hasard-skin').onclick=()=>{const l=SKINS.map((_,k)=>k).filter(k=>!joueurs.some(q=>q.skin===k));prendSkin(joueurs[pourQui],pioche(l));fermeSkins()};$('ferme-skins').onclick=fermeSkins;
/* un joueur arrive : une place en attente, sinon un clavier donné d'office, sinon il remplace un ordi */
function rejoint(c){const q=joueurs.find(j=>j.ctrl==='libre')||c[0]==='m'&&joueurs.find(j=>j.auto&&j.ctrl[0]==='c')||joueurs.find(j=>j.ctrl==='robot')||joueurs.find(j=>j.ctrl==='rien');if(!q)return null;q.ctrl=c;q.auto=false;q.m.racine.visible=true;salue(q);return q}
/* le bonhomme saute et crie : on voit tout de suite qui on joue */
function salue(j){BRUIT.cri(j.i,j.x);j.cri=.6;j.bond=.45;vibre(j.ctrl,.6,180)}
function range(){finEssai();regleArene(4);decor.visible=false;vide();$('info-pause').textContent='';$('skins').hidden=true;saison.i=0;for(const j of joueurs){Object.assign(j,{etat:'vivant',niv:1,pv:1,pvMax:1,cache:false,y:0,fete:false});equipe(j);j.inv=0;j.arme=false}}
/* l'accueil : le titre et le décor, sans les bonshommes */
function versMenu(){range();etat.mode='menu';for(const j of joueurs)j.m.racine.visible=false;ecrans();cadreMenu()}
function versSalon(){range();etat.mode='salon';if(!joueurs.some(humain))regleNombre(1,3);peintChoix();ecrans();cadreMenu()}
/* les bonshommes en rang, chacun au-dessus de sa carte */
function cadreMenu(){objectif(false);const f=etat.mode==='fin',v=new T.Vector3(),l=joueurs.filter(j=>f?j.etat!=='absent':j.ctrl!=='rien'),n=f?Math.max(4,l.length):l.length,larg=Math.min(f?n>4?1240:1000:n*300,innerWidth-40),z0=f?-1:2,recul=1+Math.max(0,n-(f?4:5))*(f?.09:.12);cam.position.set(0,(f?4:3.6)*recul,z0+(f?15.6:19.5)*recul);cam.lookAt(0,(f?1.15:.55)*recul,z0);cam.updateMatrixWorld();
  joueurs.forEach(j=>{j.m.racine.visible=etat.mode!=='menu'&&l.includes(j);const i=f?j.i:l.indexOf(j);if(i<0)return;const px=innerWidth/2+((i+.5)/n-.5)*larg;v.set(px/innerWidth*2-1,0,.5).unproject(cam).sub(cam.position);const k=(z0-cam.position.z)/v.z;j.x=cam.position.x+v.x*k;j.z=z0;j.a=-j.x*.05;j.y=0;j.vx=j.vz=0;if(!f)j.niv=1})}
function pause(){if(etat.mode!=='jeu')return;etat.mode='pause';ecrans()}
function reprend(){if(etat.mode!=='pause')return;etat.mode='jeu';ecrans();oublie()}
function finPartie(){vide();etat.mode='fin';const r=etat.roi;$('gagnant').textContent=r?PERSOS[r.i].nom+' gagne !':'Égalité !';
  const nb=Math.max(4,...joueurs.filter(j=>j.etat!=='absent').map(j=>j.i+1));$('scores').style.setProperty('--n',nb);$('scores').classList.toggle('foule',nb>4);$('scores').innerHTML=joueurs.slice(0,nb).map(j=>j.etat==='absent'?'<div style="visibility:hidden"></div>':`<div style="--c:${PERSOS[j.i].couleur}"><span class="t">${j.rang===1?'Vainqueur':j.rang+'e'}</span>${j.victoires} K.-O. donné${j.victoires>1?'s':''}<br>Mort ${j.morts} fois<br>${seul()?`${j.manches||0} manche${j.manches>1?'s':''} gagnée${j.manches>1?'s':''}`:'Arme : '+armeNiv(j.niv).nom}</div>`).join('');
  for(const j of joueurs){if(j.etat==='absent')continue;const n=j.niv;j.etat='vivant';j.cache=false;equipe(j);j.niv=n;j.inv=0;j.fete=j===r;if(j===r)j.danse={n:Math.random()*DANSES.length|0,t:0};j.m.racine.visible=true}decor.visible=false;ecrans();cadreMenu()}
function toucheMenu(e){const c=e.code;if(c==='Escape'){if(!$('skins').hidden)fermeSkins();else if(!$('regles').hidden)fermeRegles();else if(!$('options').hidden)fermeOptions();else etat.mode==='jeu'?pause():etat.mode==='essai'?versSalon():etat.mode==='salon'?versMenu():reprend();return}
  if(enJeu()||document.activeElement?.type==='range')return;if(etat.mode==='salon'&&$('options').hidden&&$('skins').hidden)for(const q of[0,1]){const j=joueurs.find(j=>j.ctrl==='c'+q),t=a=>cfg.k[q][a].includes(c);
    if(t('tir')){if(j){j.auto=false;salue(j)}else if(rejoint('c'+q))peintChoix();return}if(j&&t('coup')){tourneSkin(j,1);return}if(j&&t('danse')){danse(j);return}if(j&&t('emote')){emote(j);return}}
  if(c==='Enter'||c==='Space')return;const s={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[c];if(s){e.preventDefault();promene(s)}}
const visibles=()=>[...[...document.querySelectorAll('#options:not([hidden]),#regles:not([hidden]),#skins:not([hidden])')],...document.querySelectorAll('.ecran:not([hidden])')][0]?.querySelectorAll('button:not([disabled]),input')||[];
function promene(s){const l=[...visibles()].filter(e=>e.offsetParent);if(!l.length)return;const i=l.indexOf(document.activeElement);l[(i+s+l.length)%l.length].focus()}
/* une manette rejoint la partie avec A, s'en va avec B, et lance avec Start */
function padsMenu(){if(capture)return;pads.forEach((p,k)=>{if(!p)return;const c='m'+k,j=joueurs.find(j=>j.ctrl===c),n=p.neufs,oui=n[boutonOui(p)],non=n[boutonNon(p)],appui=n.some((q,i)=>q&&(i<12||i>15));
  if(etat.mode==='essai'){if(n[8]&&j)versSalon();else if(!j&&appui){const q=joueurs.find(j=>j.ctrl==='robot');if(q){q.ctrl=c;q.pret=false;p.neufs=[];salue(q);peintEssai(q)}}return}
  if(etat.mode==='jeu'){if(n[9])pause();return}
  if(etat.mode==='pause'){if($('options').hidden&&(n[9]||non)){reprend();return}}
  const vers=s=>Math.abs(p[s])>.6&&Math.abs(p['av'+s.toUpperCase()])<=.6?Math.sign(p[s]):0,d=vers('x')||vers('y');
  if(!$('regles').hidden){if(oui||non)fermeRegles();return}
  if(!$('options').hidden){const e=document.activeElement;if(non&&onglet!=='manettes'){fermeOptions();return}if(d&&e?.type==='range'&&Math.abs(p.x)>.6){e.value=+e.value+d*(e.max>1?1:.1);e.dispatchEvent(new Event('input'))}else if(d)promene(d);if(oui&&!(e===document.body))e?.click();return}
  if(!$('skins').hidden){if(joueurs[pourQui]!==j)return;const col=getComputedStyle($('grille-skins')).gridTemplateColumns.split(' ').length;if(non)fermeSkins();else if(vers('x'))promene(vers('x'));else if(vers('y')){const l=[...visibles()].filter(e=>e.offsetParent),i=l.indexOf(document.activeElement);l[borne(i+vers('y')*col,0,l.length-1)].focus()}else if(oui)document.activeElement?.click();return}
  if(etat.mode==='salon'){if(!j){if(appui&&rejoint(c)){peintChoix();$('bagarre').focus()}return}
    if(n[8]){versMenu();return}
    if(non){j.ctrl=nbHumains()>1?'libre':'robot';if(nbHumains()<1)regleNombre(1,3);regleNombre(Math.max(1,joueurs.filter(q=>humain(q)&&q.ctrl!=='libre').length),nbOrdis());$('bagarre').focus();return}
    const g=n[4]?-1:n[5]?1:0;if(g){tourneSkin(j,g);$('bagarre').focus();return}
    if(n[6]){danse(j);return}if(n[10]||n[11]){emote(j);return}
    const nav=[...document.querySelectorAll('#salon .nav button:not([disabled])')].filter(e=>e.offsetParent);if(d){const i=nav.indexOf(document.activeElement);nav[(i+d+nav.length)%nav.length].focus();return}
    if(n[9]){$('bagarre').click();return}
    if(oui){const e=document.activeElement;(nav.includes(e)?e:$('bagarre')).click();return}
    if(appui)salue(j);return}
  if(etat.mode==='menu'&&n[9]){$('jouer').click();return}
  if(d)promene(d);if(oui||n[9]&&etat.mode==='fin'){const l=[...visibles()];(l.includes(document.activeElement)?document.activeElement:l[0])?.click()}})}
function fermeRegles(){$('regles').hidden=true;$('aide').focus()}
$('choix').onclick=e=>{const b=e.target.closest('button'),i=+b?.closest('.carte').dataset.i;if(!b)return;const q=b.dataset.q;if(q==='ctrl')change(i);else if(q==='skins')ouvreSkins(i);else{tourneSkin(joueurs[i],q==='plus'?1:-1);$('choix').querySelector(`[data-i="${i}"] [data-q=${q}]`)?.focus()}};
$('n-joueurs').onclick=e=>{const b=e.target.closest('button');if(b){regleNombre(+b.dataset.n,nbOrdis());BRUIT.menu();$('n-joueurs').querySelector('[aria-pressed=true]').focus()}};
$('n-ordis').onclick=e=>{const b=e.target.closest('button');if(b){regleNombre(nbHumains(),+b.dataset.n);BRUIT.menu();$('n-ordis').querySelector('[aria-pressed=true]').focus()}};
$('v-mode').onclick=e=>{const b=e.target.closest('button');if(b){cfg.mode=b.dataset.v;gardeCfg();BRUIT.menu();peintChoix()}};
$('jouer').onclick=versSalon;$('accueil2').onclick=versMenu;$('changer').onclick=versSalon;$('bagarre').onclick=lanceEssai;$('reglages').onclick=()=>ouvreOptions();$('reglages2').onclick=()=>ouvreOptions();$('manettes').onclick=()=>ouvreOptions('manettes');$('ferme-options').onclick=fermeOptions;
$('revanche').onclick=$('refaire').onclick=()=>{for(const j of joueurs){j.fete=false;if(j.ctrl!=='rien')j.m.racine.visible=true}lancePartie()};
$('retour').onclick=$('quitter').onclick=versMenu;$('reprendre').onclick=reprend;$('aide').onclick=()=>{$('regles').hidden=false;$('regles').scrollTop=0;document.querySelector('.ferme').focus({preventScroll:true})};document.querySelector('.ferme').onclick=fermeRegles;
const peintSon=()=>document.querySelectorAll('.son').forEach(b=>b.textContent=muet?'Remettre le son':'Couper le son');document.querySelectorAll('.son').forEach(b=>b.onclick=()=>{coupeSon();peintSon()});peintSon();

/* photos des têtes et des armes, faites avec les vrais modèles */
function photos(){const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),s=new T.Scene(),c=new T.PerspectiveCamera(24,1,.1,50);s.add(new T.HemisphereLight('#fff','#d9a878',1.7));const d=new T.DirectionalLight('#fff',2);d.position.set(-2,4,5);s.add(d);
  r.setSize(110,110);c.position.set(0,2.75,5);c.lookAt(0,2.12,0);const tete=k=>{const p=creePerso(k);p.tete.rotation.y=-.25;s.add(p.racine);c.position.set(0,2.75,5.4);c.lookAt(0,2.2,0);r.render(s,c);portraitsSkin[k]=r.domElement.toDataURL();s.remove(p.racine);jette(p)};for(const j of joueurs)tete(j.skin);
  r.setSize(168,112);c.aspect=1.5;c.updateProjectionMatrix();c.position.set(0,0,5);c.lookAt(0,0,0);
  const photo=(m,t,ax,ay)=>{const g=new T.Group(),b=new T.Box3().setFromObject(m).getCenter(new T.Vector3());m.position.sub(b);g.add(m);g.rotation.set(ax,ay,0);g.scale.setScalar(t);s.add(g);r.render(s,c);const u=r.domElement.toDataURL();s.remove(g);return u};
  for(const a of ARMES)vignettes['armes'+a.nom]=photo(objet(a.nom),2.25/mesure(a.nom),.4,1.0);
  for(const k of TYPES_P){const m=objetP(k),v=new T.Box3().setFromObject(m).getSize(new T.Vector3());vignettes['pouvoirs'+k]=photo(m,1.65/Math.max(v.x*.75,v.y),.2,-.3)}
  $('armes').innerHTML=ARMES.map((a,i)=>`<li><img alt="" src="${vignettes['armes'+a.nom]}"><b>${i+1}. ${a.nom}</b><small>${a.dit}</small></li>`).join('');
  $('liste-pouvoirs').innerHTML=TYPES_P.map(k=>`<li><img alt="" src="${vignettes['pouvoirs'+k]}"><b>${POUVOIRS[k].nom}</b><small>${DIT_P[k]}</small></li>`).join('');
  /* les autres têtes se dessinent petit à petit, sans bloquer l'accueil */
  const manque=()=>{const j=joueurs.find(j=>!portraitsSkin[j.skin]);return j?j.skin:SKINS.findIndex((_,k)=>!portraitsSkin[k])};const suite=()=>{const k=manque();if(k<0){r.dispose();r.forceContextLoss();window.TETES=true;return}if(!enJeu()){r.setSize(110,110);c.aspect=1;c.updateProjectionMatrix();tete(k);for(const j of joueurs)portraits[j.i]=portraitsSkin[j.skin]||'';if(!$('skins').hidden)peintSkins()}setTimeout(suite,enJeu()?1500:60)};setTimeout(suite,300);for(const j of joueurs)portraits[j.i]=portraitsSkin[j.skin]||''}

/* boucle à pas fixe */
let avant=0,lisse_=1/60,moy=16,lent=0,repit=4000;
/* en automatique : si l'image rame pendant deux secondes, on enlève un peu de détail */
function surveille(ms){if(cfg.image!=='auto'||qualite>1||document.hidden||!(ms>0&&ms<1500))return;if((repit-=ms)>0)return;moy+=(ms-moy)*.06;lent=moy>24?lent+ms:0;if(lent>2000){lent=0;moy=16;repit=2500;regleQualite(qualite+1);if(['menu','salon','fin'].includes(etat.mode))cadreMenu()}}
function image(t){requestAnimationFrame(image);if(window.ROBOT)return;const dt=Math.min(.1,(t-avant)/1000||0);surveille(t-avant);avant=t;lisPads();padsMenu();
  if(!$('options').hidden&&onglet==='manettes')peintPads();
  if(enJeu()){const humain=joueurs.some(j=>j.ctrl!=='robot'&&j.ctrl!=='rien'&&j.etat!=='elimine');/* on avance exactement du temps écoulé, en petits pas : l'image et le jeu restent collés, quel que soit l'écran */
    lisse_+=(dt-lisse_)*(Math.abs(dt-lisse_)>.012?1:.2);const d=lisse_*VITESSES[cfg.vitesse][1]*(humain||!joueurs.some(j=>j.ctrl!=='robot'&&j.ctrl!=='rien')?1:2.5),n=Math.max(1,Math.ceil(d*60-.05));for(let k=0;k<n&&enJeu();k++)avance(d/n)}
  else{neuf.clear();if(etat.mode==='salon'||etat.mode==='fin')for(const j of joueurs)if(j.m.racine.visible){if(etat.mode==='salon'&&j.danse)j.danse.t+=dt;if(j.emote>0)j.emote-=dt;j.cri=Math.max(0,(j.cri||0)-dt);anime(j,dt,0);if(j.bond>0){j.bond-=dt;j.m.corps.position.y+=Math.sin(Math.max(0,j.bond)/.45*3.14)*.9}}}
  dessine(dt)}
function taille(){cadre();if(['menu','salon','fin'].includes(etat.mode))cadreMenu()}
addEventListener('resize',taille);document.fonts.load('82px Titre').then(peintShop,peintShop);peintShop();
try{const l=JSON.parse(localStorage.getItem('kayou-salon'));if(l?.c?.length>=4){l.c.slice(0,MAXJ).forEach((c,i)=>{if(NOMS[c])joueurs[i].ctrl=c[0]==='m'||c==='libre'?'robot':c});if(l.s.every(k=>SKINS[k])&&new Set(l.s).size===l.s.length)l.s.slice(0,MAXJ).forEach((k,i)=>{const j=joueurs[i],q=joueurs.find(q=>q!==j&&q.skin===k),a=j.skin;habille(j,k);if(q)habille(q,a)})}}catch{}
if(!joueurs.some(humain))joueurs[0].ctrl='c0';for(const j of joueurs)j.auto=j.ctrl[0]==='c';
if(cfg.image==='rapide')regleQualite(2);planteDecor();photos();peintJeu();vitSaison(5);versMenu();taille();decor.visible=false;
/* en dehors d'une partie, le décor laisse la place aux bonshommes */
const lp=lancePartie;lancePartie=function(g){lp(g);decor.visible=true;oublie()};
requestAnimationFrame(image);window.PRET=true;
