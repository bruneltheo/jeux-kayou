/* Planche des dinosaures en 3D : profil de course et trois quarts. */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');const C='/mnt/project-files/plateforme/commun/';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log(e.stack.slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,400)));await p.setContent('<body style="margin:0"><canvas id=c style="width:1600px;height:900px"></canvas>');
for(const f of [C+'three.js',C+'kayou3d.js','src/dinos3d.js'])await p.addScriptTag({content:fs.readFileSync(f,'utf8')});
await p.evaluate(()=>{const K=Kayou3D,w=K.monde({canvas:document.getElementById('c'),qualite:0});w.scene.add(K.solPeint(60,40));w.cam.position.set(0,8,44);w.cam.lookAt(0,2.6,0);
const met=(b,x,y,z,r,o,n=5)=>{b.position.set(x,y,z);b.rotation.y=r;for(let i=0;i<n;i++)b.anime(.05,o);w.scene.add(b)};
const T=['compso','ankylo','pachy','fouisseur','micro'];T.forEach((t,i)=>{met(Dinos3D.bete(t),-5.6+i*2.8+(i>1?.6:0),0,2,-Math.PI/2,{v:1});met(Dinos3D.bete(t,{finesse:.6}),-5.6+i*2.8+(i>1?.6:0),0,-3,-.6,t==='pachy'?{v:1,saut:1}:{v:1,attaque:.5},7)});
[['raptor',.46],['trice',.8]].forEach(([t,s],i)=>{const q=K.bete(t);q.scale.setScalar(s);met(q,-5+i*4,4.4,0,-Math.PI/2,{v:1})});const h=K.bonhomme(2,{couleur:'#F0382B',symbole:2,finesse:.6});h.racine.position.set(3,4.4,0);h.racine.rotation.y=Math.PI/2;h.joue('court',.1);w.scene.add(h.racine);const pt=K.bete('ptero');pt.scale.setScalar(.6);met(pt,6.5,5.4,0,-Math.PI/2,{v:1});
w.avance(.1);w.dessine()});
await p.screenshot({path:'test/dinos3d.png'});await b.close()})()
