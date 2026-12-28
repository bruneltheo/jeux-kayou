/* Points corrigés après le deuxième tour d'audit. */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const err=[];const ok=(n,c)=>console.log(c===true?'OK ':'KO ',n,c===true?'':JSON.stringify(c));
const page=async(l,h,raf)=>{const p=await b.newPage({viewport:{width:l,height:h}});p.on('pageerror',e=>err.push(e.stack));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.addInitScript(raf=>{if(raf)window.requestAnimationFrame=f=>{window.raf=f;return 1};window.__p=[];navigator.getGamepads=()=>window.__p;window.mk=(i,id)=>window.__p[i]={index:i,id,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.bt=(i,k,v)=>window.__p[i].buttons[k]={pressed:v,value:+v};window.tap=(i,k,s=.1)=>{bt(i,k,true);esquive.avancer(s);bt(i,k,false);esquive.avancer(.05)}},raf);
await p.goto('file://'+process.cwd()+'/gare-au-troupeau.html');await p.waitForTimeout(1600);return p};
/* Qualité : durées d'image simulées, sur la vraie scène 3D */
const q=await page(160,90,true);const suite=(ms,n)=>q.evaluate(([ms,n])=>{for(let i=0;i<n;i++)Vue.mesure(ms);return Vue.qualite},[ms,n]);
ok('scene 3D ouverte',await q.evaluate(()=>Vue.actif));const q0=await suite(16.7,600);ok('60 images par seconde : rien ne change',q0===0||q0);
const q1=await suite(60,900);ok('ordinateur lent : allege',q1>0||q1);await q.close();
/* Une paire de Joy-Con se sépare et se réunit depuis le menu */
const jc=await page(640,360);await jc.evaluate(()=>{esquive.regler({fixe:true,combler:0,sans3d:true});mk(0,'Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)');esquive.avancer(.05)});
ok('Joy-Con : entiere, puis separee',await jc.evaluate(()=>{const axe=(x,s)=>{__p[0].axes[x]=s;esquive.avancer(.1);__p[0].axes[x]=0;esquive.avancer(.1)},e=esquive.entrees,v=[e.separee(__p[0])];tap(0,9);for(let i=0;i<3;i++)axe(0,1);tap(0,12);v.push(e.separee(__p[0]));if(esquive.etat.options.i!==7)tap(0,13);tap(0,0);v.push(e.separee(__p[0]));return v.join()==='true,false,true'||v}));await jc.close();
/* Manettes */
const p=await page(960,540);const E=f=>p.evaluate(f);
await E(()=>{esquive.regler({fixe:true,combler:4,courses:3});mk(0,'Pro Controller');mk(1,'Pro Controller');esquive.avancer(.05);tap(0,0);tap(1,0);bt(0,0,true);esquive.avancer(1);bt(0,0,false);esquive.avancer(5.2)});
ok('deux manettes perdues : chacun retrouve sa place',await E(()=>{const g=__p.slice();__p[0]=__p[1]=null;esquive.avancer(.1);__p[1]=g[1];__p[0]=g[0];esquive.avancer(.1);tap(1,0);tap(0,0);return esquive.etat.joueurs.map(j=>j.app+!!j.perdu).join()==='pad:0false,pad:1false'||esquive.etat.joueurs.map(j=>j.app+j.perdu)}));
await E(()=>{if(esquive.etat.pause)tap(0,9)});
ok('un appui de fin de course ne part pas ensuite',await E(()=>{const c=esquive.etat.course;c.js.forEach((j,i)=>{if(j.equipe){j.vivant=false;j.vies=0}});esquive.avancer(.1);const f=c.finie;tap(0,1);tap(0,0);for(let i=0;i<300&&!(esquive.etat.etat==='course'&&esquive.etat.course!==c);i++)esquive.avancer(.1);const n=esquive.etat.course;esquive.avancer(3.2);return f&&n!==c&&n.js[0].coups===0&&n.js[0].sol&&n.js[0].rPousse===0||[f,n!==c,n.js[0].coups,n.js[0].h]}));
await E(()=>{const c=esquive.etat.course;c.t=37.2;c.proch=c.prochTroupeau=c.prochCaisse=999;esquive.avancer(.01)});await p.screenshot({path:'test/brume.png'});
await E(()=>{const c=esquive.etat.course;c.t=130;c.animaux=[];for(let i=0;i<4;i++){const a=c.creer(i%2?'compso':'ankylo');a.x=700+i*200;a.v=0}c.js.forEach(j=>j.inv=9);esquive.avancer(.05)});await p.screenshot({path:'test/grotte.png'});
await E(()=>{esquive.arreter();__p[1]=null;esquive.avancer(1);mk(1,'Pro Controller');esquive.avancer(.1)});ok('rebranche au salon : pas de robot',await E(()=>esquive.etat.joueurs.length===2&&esquive.etat.joueurs.every(j=>!j.perdu)));
ok('reglage abandonne si la manette part',await E(()=>{tap(0,9);for(let i=0;i<2;i++)tap(0,12);tap(0,0);esquive.avancer(.3);tap(1,0);const c=esquive.etat.reglage.etat().choisi;__p[1]=null;esquive.avancer(3.4);return c===1&&!esquive.etat.reglage||c}));
ok('etape facultative passee en tenant un bouton',await E(()=>{mk(1,'Autre manette');esquive.avancer(.1);tap(0,9);for(let i=0;i<2;i++)tap(0,12);tap(0,0);esquive.avancer(.3);tap(1,0);esquive.avancer(.4);for(const k of [14,15,12,13,0,1]){tap(1,k);esquive.avancer(.4)}for(let n=0;n<2;n++){bt(1,0,true);esquive.avancer(1.3);bt(1,0,false);esquive.avancer(.4)}return !esquive.etat.reglage||esquive.etat.reglage.etat()}));
console.log('erreurs',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
