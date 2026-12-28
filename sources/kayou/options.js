/* LES OPTIONS : les touches, les manettes détectées et le son. */
let onglet='partie';const ONGLETS=['partie','armes','pouvoirs','evenements','touches','manettes','image'];
function ouvreOptions(o='partie'){$('options').hidden=false;montreOnglet(o)}
function fermeOptions(){capture=null;$('options').hidden=true;if(etat.mode==='salon')peintChoix();(etat.mode==='pause'?$('reglages2'):etat.mode==='salon'?$('bagarre'):$('reglages')).focus()}
function montreOnglet(o){capture=null;onglet=o;document.querySelectorAll('#onglets button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===o));for(const n of ONGLETS)$('p-'+n).hidden=n!==o;if(o==='touches')peintTouches();if(['partie','armes','pouvoirs','evenements','image'].includes(o))peintJeu();if(o==='manettes'){vuPads='';peintPads()}document.querySelector(`#onglets [data-o=${o}]`).focus({preventScroll:true})}
/* une même place de bouton porte un autre nom selon la manette : une colonne par sorte de manette branchée */
function peintTouches(){const f=[...new Set(pads.filter(Boolean).map(p=>p.famille))];if(!f.length)f.push('xbox');
  const manette=(q,a)=>cfg.m[a]?`<td><button data-c="m0" data-a="${a}">${cfg.m[a].map(b=>FAMILLES[q].b[b]).filter(Boolean).join(' ou ')||'–'}</button></td>`:'<td class="fixe">Stick</td>';
  $('table').innerHTML=`<tr><th></th><th>Clavier gauche</th><th>Clavier droit</th>${f.map(q=>`<th>${FAMILLES[q].nom}</th>`).join('')}</tr>`+ACTIONS.map(([a,n])=>`<tr><th>${n}</th>${['c0','c1'].map(c=>`<td><button data-c="${c}" data-a="${a}">${nomAction(c,a,true)}</button></td>`).join('')}${f.map(q=>manette(q,a)).join('')}</tr>`).join('')}
$('table').onclick=e=>{const b=e.target.closest('button');if(!b||capture)return;const{c,a}=b.dataset,manette=c[0]==='m';b.textContent=manette?'Appuie sur la manette…':'Appuie sur une touche…';b.classList.add('attend');
  const fin=()=>{capture=null;peintTouches();document.querySelector(`#table [data-c=${c}][data-a=${a}]`)?.focus();setTimeout(oublie,0)};
  capture=(quoi,code)=>{if(quoi==='k'&&code==='Escape')return fin();if((quoi==='m')!==manette)return;
    /* si la touche servait déjà ailleurs, les deux s'échangent */
    const moi=manette?cfg.m:cfg.k[+c[1]],ancien=moi[a][0];for(const t of manette?[cfg.m]:cfg.k)for(const k in t){if(t===moi&&k===a)continue;if(t[k].includes(code)){t[k]=t[k].filter(q=>q!==code);if(!t[k].length)t[k]=[ancien]}}
    moi[a]=[code];gardeCfg();BRUIT.menu();fin()}};
$('defaut').onclick=()=>{const d=DEFAUT();cfg.k=d.k;cfg.m=d.m;gardeCfg();peintTouches();BRUIT.menu()};

/* les manettes : elles s'allument en direct quand on appuie */
let vuPads='';
const propre=s=>s.replace(/\(.*?\)/g,'').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i,'').trim()||'Manette';
const nomPad=p=>p.moitie?'Joy-Con '+(p.moitie==='gauche'?'gauche':'droit'):p.paire?'Paire de Joy-Con':p.famille==='jcg'||p.famille==='jcd'?FAMILLES[p.famille].nom:p.famille==='switch'?'Switch : '+propre(p.nom):propre(p.nom);
function peintPads(){const cle=pads.map(p=>p?p.cle+p.nom:'').join('|')+cfg.separe+enAttente+joueurs.map(j=>j.ctrl).join()+manettesBloquees;if(cle!==vuPads){vuPads=cle;const n=pads.filter(Boolean).length;
    $('etat-pads').textContent=manettesBloquees?'Ce navigateur bloque les manettes sur cette page. Essaie avec Chrome ou Edge.':n?n+' manette'+(n>1?'s détectées':' détectée')+', numérotée'+(n>1?'s':'')+' dans l\'ordre où vous avez appuyé. Choisis qui joue avec.':(enAttente?'Une manette est branchée : appuie':'Aucune manette détectée. Branche-la en USB ou en Bluetooth, puis appuie')+' sur n\'importe quel bouton.';
    $('liste-pads').innerHTML=pads.map((p,k)=>{const j=joueurs.find(j=>j.ctrl==='m'+k);return`<article ${!p&&k>3?'hidden':''} class="${p?'':'absente'}" style="--c:${j?PERSOS[j.i].couleur:'#8a7565'}"><h3>Manette ${k+1}</h3><p></p><div class="pad ${p?.famille||''}"><i class="st" data-s="0"><u></u></i><span class="croix">${[12,14,15,13].map(b=>`<i data-b="${b}"></i>`).join('')}</span><span class="abxy">${[3,2,1,0].map(b=>`<i data-b="${b}">${p?.famille==='ps'?['✕','○','□','△'][b]:nomBouton(b,p)}</i>`).join('')}</span><i class="st" data-s="1"><u></u></i><i class="ga" data-b="4"></i><i class="ga h" data-b="6"></i><i class="ga d" data-b="5"></i><i class="ga d h" data-b="7"></i><i class="mi" data-b="8"></i><i class="mi" data-b="9"></i></div>${p?`<div class="qui4">${joueurs.filter(q=>q.i<4||q.ctrl!=='rien').map(q=>`<button data-k="${k}" data-i="${q.i}" aria-pressed="${q===j}" style="--c:${PERSOS[q.i].couleur}">${PERSOS[q.i].nom}</button>`).join('')}</div><button class="vib" data-v="${k}">Faire vibrer</button>`:''}</article>`}).join('');
    $('ligne-separe').hidden=!cfg.separe&&!pads.some(p=>p?.paire);
    [...$('liste-pads').children].forEach((a,k)=>a.querySelector('p').textContent=pads[k]?nomPad(pads[k]):'Pas branchée')}
  [...$('liste-pads').children].forEach((a,k)=>{const p=pads[k];if(!p)return;a.querySelectorAll('[data-b]').forEach(i=>i.classList.toggle('on',!!p.b[+i.dataset.b]));a.querySelectorAll('.st').forEach(s=>{const q=+s.dataset.s,x=p.ax[q*2]||0,y=p.ax[q*2+1]||0;s.firstChild.style.transform=`translate(${x*11}px,${y*11}px)`;s.classList.toggle('on',!!p.b[10+q])})})}
$('liste-pads').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v){vibre('m'+b.dataset.v,1,400);return}
  if(etat.mode!=='menu'&&etat.mode!=='salon'){$('etat-pads').textContent='Pour changer de personnage, reviens au menu des joueurs.';return}
  const c='m'+b.dataset.k,j=joueurs[+b.dataset.i],av=joueurs.find(q=>q.ctrl===c);if(av===j)j.ctrl='robot';else{if(av)av.ctrl=j.ctrl[0]==='m'?j.ctrl:'robot';j.ctrl=c}j.auto=false;if(!joueurs.some(humain))donneCtrl(j);peintChoix();vuPads='';peintPads();salue(j);$('liste-pads').querySelector(`[data-k="${b.dataset.k}"][data-i="${b.dataset.i}"]`)?.focus()};
function branchee(n){if(etat.mode==='salon'&&$('options').hidden&&!window.ROBOT&&!joueurs.some(j=>j.ctrl==='robot'||j.ctrl==='rien')){$('avis').textContent='Manette '+(n+1)+' détectée : appuie sur '+nomBouton(boutonOui(pads[n]),pads[n])+' pour rejoindre';clearTimeout(branchee.h);branchee.h=setTimeout(()=>$('avis').textContent='',6000)}}
function debranchee(n){const j=joueurs.find(j=>j.ctrl==='m'+n);if(etat.mode==='jeu'&&j){pause();$('info-pause').textContent='La manette de '+PERSOS[j.i].nom+' est débranchée.'}else if((etat.mode==='menu'||etat.mode==='salon')&&j){j.ctrl='libre';if(etat.mode==='menu')j.ctrl='robot';peintChoix()}}

/* le niveau des ordis et la qualité d'image */
const DIT_ORDIS={facile:'Ils visent mal, tapent peu et esquivent rarement.',normal:'Ils se défendent bien, mais font des erreurs.',difficile:'Ils visent juste, tirent plus vite et esquivent souvent.',enrage:'Ils ne ratent presque rien. Bon courage !'},IMAGES={auto:['Automatique','L\'image se simplifie toute seule si ton ordi rame.'],belle:['Belle','Tous les détails, pour un ordi avec une bonne carte graphique.'],rapide:['Rapide','Moins de détails, pour que ça reste fluide.']};
const VITESSES={tranquille:['Tranquille',.85],normal:['Normale',1],nerveux:['Nerveuse',1.2]};
const MANCHES={1:['1'],2:['2'],3:['3'],5:['5']};
const RANGS=[['manches',MANCHES],['ordis',ORDIS],['image',IMAGES],['vitesse',VITESSES],['freqP',FREQUENCES],['freqE',FREQUENCES]];
/* les listes à cocher : on garde dans cfg ce qui est décoché */
const LISTES={armes:{c:'sansA',l:()=>ARMES.map(a=>[a.nom,a.nom,a.dit]),nom:'arme'},pouvoirs:{c:'sansP',l:()=>Object.entries(POUVOIRS).map(([k,p])=>[k,p.nom,DIT_P[k]]),nom:'pouvoir'},evenements:{c:'sansE',l:()=>Object.entries(EVENEMENTS).map(([k,n])=>[k,n,'']),nom:'événement'}};
const vignettes={};
function peintJeu(){for(const[id,l]of RANGS)$('v-'+id).innerHTML=Object.entries(l).map(([k,v])=>`<button class="doux" data-v="${k}" aria-pressed="${cfg[id]===k}">${v.nom||v[0]}</button>`).join('');$('dit-ordis').textContent=DIT_ORDIS[cfg.ordis];$('dit-image').textContent=IMAGES[cfg.image][1];
  $('v-niveaux').value=cfg.niveaux;$('n-niveaux').textContent=cfg.niveaux;$('v-melange').checked=cfg.melange;
  const n=ARMES.length-cfg.sansA.length;$('dit-niveaux').textContent=`${cfg.niveaux} vies, une arme par niveau, de la plus faible à la plus forte.`+(n<cfg.niveaux?` Tu n'as gardé que ${n} arme${n>1?'s':''} : certaines serviront à plusieurs niveaux.`:'');
  for(const[id,L]of Object.entries(LISTES)){const l=L.l();$('l-'+id).innerHTML=l.map(([k,n,d],i)=>`<button data-k="${i}" aria-pressed="${!cfg[L.c].includes(k)}">${vignettes[id+k]?`<img alt="" src="${vignettes[id+k]}">`:''}<b>${n}</b>${d?`<small>${d}</small>`:''}</button>`).join('');const g=l.length-cfg[L.c].length;$('c-'+id).textContent=`${g} sur ${l.length}`}
  peintRegle()}
for(const id of Object.keys(LISTES)){const L=LISTES[id],fini=()=>{gardeCfg();BRUIT.menu();peintJeu()};
  $('l-'+id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const l=L.l(),k=l[+b.dataset.k][0],s=cfg[L.c],i=s.indexOf(k);if(i>=0)s.splice(i,1);else if(id==='armes'&&s.length>=l.length-1){$('c-'+id).textContent='Garde au moins une arme';return}else s.push(k);fini();$('l-'+id).children[b.dataset.k].focus()};
  $('t-'+id).onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg[L.c]=b.dataset.t==='tout'?[]:L.l().map(q=>q[0]).slice(id==='armes'?1:0);fini()}}
for(const[c]of RANGS)$('v-'+c).onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg[c]=b.dataset.v;gardeCfg();if(c==='image')regleQualite(cfg.image==='rapide'?2:0);BRUIT.menu();peintJeu();$('v-'+c).querySelector(`[data-v="${cfg[c]}"]`).focus()};
$('v-niveaux').max=ARMES.length;$('v-niveaux').oninput=e=>{cfg.niveaux=+e.target.value;gardeCfg();peintJeu()};
$('v-melange').onchange=e=>{cfg.melange=e.target.checked;gardeCfg();BRUIT.menu()};
function peintRegle(){$('regle').textContent=seul()?`Tout le monde au lance-pierre. Appui bref : tir court. Appui long : une flèche apparaît et tu tires très loin. Quatre touches et tu es mort, mais toucher quelqu'un te rend un cœur. Il faut ${cfg.manches} manche${cfg.manches>1?'s':''} pour gagner.`:`À chaque mort, tu ressors de ta grotte avec une meilleure arme. Au bout de ${cfg.niveaux} morts, c'est fini.`;$('r-niveaux').textContent=`Tu as ${cfg.niveaux} vies, donc ${cfg.niveaux} niveaux.`}
for(const[c,l]of RANGS)if(!l[cfg[c]])cfg[c]=DEFAUT()[c];
$('accueil').onclick=()=>{capture=null;$('options').hidden=true;versMenu()};

/* le son */
for(const n of['bruits']){$('v-'+n).value=cfg[n];$('v-'+n).oninput=e=>{cfg[n]=+e.target.value;regleVolumes();gardeCfg();if(n==='bruits')BRUIT.menu()}}
$('v-separe').checked=cfg.separe;$('v-separe').onchange=e=>{cfg.separe=e.target.checked;gardeCfg();lisPads();vuPads='';peintPads()};
$('v-vibre').checked=cfg.vibre;$('v-vibre').onchange=e=>{cfg.vibre=e.target.checked;gardeCfg()};
$('onglets').onclick=e=>{const b=e.target.closest('button');if(b)montreOnglet(b.dataset.o)};
