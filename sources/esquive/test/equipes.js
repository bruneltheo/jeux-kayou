/* Solo, équipes, ensemble : au salon et par la plateforme. */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs');const h=fs.readFileSync('gare-au-troupeau.html');
http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(q.url==='/jeu'?h:'<script>window.m=[];addEventListener("message",e=>m.push(e.data))</script><iframe allow="gamepad;fullscreen" src="/jeu" width=1600 height=900></iframe>')}).listen(8107);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1620,height:920}});const err=[];p.on('pageerror',e=>err.push(e.stack));const ok=(n,c)=>console.log(c===true?'OK ':'KO ',n,c===true?'':JSON.stringify(c));
await p.goto('http://127.0.0.1:8107/jeu');await p.waitForTimeout(1200);await p.evaluate(()=>{esquive.regler({combler:8,fixe:true,courses:1})});
const t=async k=>{await p.keyboard.down(k);await p.evaluate(()=>esquive.avancer(.05));await p.keyboard.up(k);await p.evaluate(()=>esquive.avancer(.05))};const E=f=>p.evaluate(f);const vue=async n=>{await p.waitForTimeout(300);await p.screenshot({path:`test/q-${n}.png`})};
await t('Space');ok('joueur entre',await E(()=>esquive.etat.joueurs.length===1));await vue('salon');
await t('KeyS');ok('le joueur change d equipe',await E(()=>esquive.etat.joueurs[0].equipe===1));
await t('Escape');ok('options',await E(()=>!!esquive.etat.options));await t('KeyS');await t('KeyS');await t('Space');ok('repartition',await E(()=>!!esquive.etat.repartition));await t('KeyS');const lignes=()=>E(()=>esquive.participants.map(j=>j.equipe));const x=await lignes();await t('KeyD');await t('KeyD');const y=await lignes();ok('un seul ordi change',x.filter((e,i)=>e!==y[i]).length===1&&y[1]!==x[1]);console.log('  ',x.join(),'->',y.join());await vue('repartition');
await t('Escape');await vue('options');await t('Escape');ok('menu ferme',await E(()=>!esquive.etat.options));
const lance=async()=>{await p.keyboard.down('Space');await p.evaluate(()=>esquive.avancer(1.5));await p.keyboard.up('Space')};
const eq=()=>E(()=>esquive.etat.partie.joueurs.map(j=>j.equipe));
await lance();const a=await eq();ok('8 au depart',a.length===8);console.log('  equipes',a.join());ok('equipes du salon gardees',a.join()===y.join());
await p.evaluate(()=>esquive.arreter());
for(const mode of ['solo','ensemble']){await p.evaluate(m=>{esquive.regler({mode:m})},mode);if(!(await E(()=>esquive.etat.joueurs.length)))await t('Space');await vue('salon-'+mode);await lance();const c=await eq();ok(mode+' : camps',new Set(c).size===(mode==='solo'?8:1));await E(()=>esquive.avancer(8));await vue('course-'+mode);
await E(()=>{for(let i=0;i<900&&esquive.etat.etat!=='fin';i++)esquive.avancer(1)});ok(mode+' : fin',await E(()=>esquive.etat.etat==='fin'));await E(()=>esquive.avancer(.5));await vue('fin-'+mode);await p.evaluate(()=>esquive.arreter())}
// plateforme
await p.goto('http://127.0.0.1:8107/');await p.waitForTimeout(1200);const f=p.frames()[1];const P=(n,s,e,x)=>({nom:n,symbole:s,tete:3,equipe:e,...x});
const env=async d=>{await p.evaluate(d=>document.querySelector('iframe').contentWindow.postMessage({type:'kayou:demarrer',options:{courses:1},...d},'*'),d);await p.waitForTimeout(200)};
const fin=async()=>{await f.evaluate(()=>{for(let i=0;i<900&&esquive.etat.etat!=='fin';i++)esquive.avancer(1)});await p.waitForTimeout(200);return (await p.evaluate(()=>m.splice(0))).filter(x=>x.type==='kayou:fin').pop().classement};
await env({mode:'equipes',nbEquipes:2,joueurs:[P('Ana','etoile',0,{source:'clavier:1',tete:1})],ordis:[P('Oz','rond',1,{tete:2}),P('Ulk','lune',1,{tete:4}),P('Gro','croix',1,{tete:6})],robots:3});
ok('1 contre 3 tel quel',await f.evaluate(()=>esquive.etat.partie.joueurs.map(j=>j.equipe).join()==='0,1,1,1'));ok('noms et tetes des ordis',await f.evaluate(()=>esquive.etat.partie.joueurs.map(j=>j.nom+j.look).join()==='Ana1,Oz2,Ulk4,Gro6'));ok('courses par options',await f.evaluate(()=>esquive.etat.partie.courses===1));let c=await fin();ok('fin equipes',c.every(x=>x.equipe===0||x.equipe===1)&&c.filter(x=>x.robot).length===3);
await env({mode:'solo',nbEquipes:4,joueurs:[P('Ana','etoile',0,{source:'clavier:1'})],ordis:[P('Oz','rond',1),P('Ulk','lune',2),P('Gro','croix',3)],robots:3});ok('solo : couleur de la personne',await f.evaluate(()=>esquive.etat.partie.joueurs.map(j=>j.equipe).join()==='7,4,10,9'));c=await fin();ok('solo : rangs sans equipe',c.every(x=>x.equipe==null)&&c[0].rang===1);console.log(JSON.stringify(c));
await env({mode:'ensemble',nbEquipes:1,joueurs:[P('Ana','etoile',0,{source:'clavier:1'}),P('Bob','rond',0,{source:'clavier:2'})],ordis:[],robots:0});ok('ensemble',await f.evaluate(()=>esquive.etat.partie.coop&&esquive.etat.partie.joueurs.length===2));
await env({joueurs:[P('Ana','etoile',0,{source:'clavier:1'}),P('Bob','rond',1,{source:'clavier:2'})],robots:2,courses:3});ok('ancien message',await f.evaluate(()=>{const q=esquive.etat.partie;return q.joueurs.length===4&&q.courses===3&&!q.solo}));
console.log('erreurs',JSON.stringify(err));await b.close();process.exit()})()
