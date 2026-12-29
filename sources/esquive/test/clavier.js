/* Vraies touches envoyées au navigateur : Z, Q, S, D, Espace. */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:480,height:270}});const err=[];p.on('pageerror',e=>err.push(e.stack));await p.goto('file://'+process.cwd()+'/gare-au-troupeau.html');await p.waitForTimeout(1500);
const ok=(n,c)=>console.log(c===true?'OK ':'KO ',n,c===true?'':JSON.stringify(c));const E=f=>p.evaluate(f);const K=p.keyboard;const tap=async k=>{await K.down(k);await p.waitForTimeout(120);await K.up(k);await p.waitForTimeout(120)};
await tap('Space');ok('Espace entre',await E(()=>esquive.etat.joueurs.length===1));const e0=await E(()=>esquive.etat.joueurs[0].equipe);await tap('KeyW');ok('Z change d equipe au salon',await E(`esquive.etat.joueurs[0].equipe!==${e0}`));
await K.down('Space');await p.waitForFunction(()=>esquive.etat.etat==="course",null,{timeout:9000}).catch(()=>{});await K.up('Space');ok('Espace maintenu lance',await E(()=>esquive.etat.etat==='course'));await E(()=>{esquive.avancer(5.2);const c=esquive.etat.course;c.proch=c.prochTroupeau=c.prochCaisse=999;c.js[1].vies=3});
const J='esquive.etat.course.js[0]';await E(`${J}.x=300;esquive.etat.course.js.slice(1).forEach((j,i)=>{j.x=1000+i*60})`);
await K.down('KeyD');const t0=await E('esquive.etat.course.t');for(let i=0;i<60&&await E(`${J}.x<1535`);i++)await p.waitForTimeout(100);await K.up('KeyD');ok('D va au bord droit, en (s de jeu) '+(await E('esquive.etat.course.t')-t0).toFixed(1),await E(`${J}.x>=1535||${J}.x`));
await K.down('KeyA');await p.waitForTimeout(1200);await K.up('KeyA');ok('Q recule',await E(`${J}.x<1400||${J}.x`));
await p.waitForTimeout(400);await K.down('KeyW');await p.waitForTimeout(150);ok('Z saute',await E(`${J}.h>20||${J}.h`));await K.up('KeyW');await p.waitForTimeout(900);
await K.down('KeyS');await p.waitForTimeout(150);ok('S baisse',await E(`${J}.baisse`));await K.up('KeyS');
await E(`(()=>{const c=esquive.etat.course,a=c.js[0],o=c.js[1];a.x=600;a.dir=1;a.rPousse=0;o.x=660;o.h=0;o.sol=true;o.equilibre=0;c.js.slice(2).forEach(j=>j.x=1400);window.c0=a.coups})()`);await tap('Space');ok('Espace pousse',await E(`${J}.coups>c0`));
console.log('erreurs',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
