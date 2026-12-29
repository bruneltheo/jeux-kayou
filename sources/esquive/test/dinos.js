/* Planche des dinosaures, agrandie ×2, avec leur zone de contact en rouge. */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log(e.message));await p.setContent('<body style="margin:0"><canvas id=c width=1600 height=900></canvas>');
for(const f of ['monde','dessin','tetes'])await p.addScriptTag({content:fs.readFileSync(`src/${f}.js`,'utf8')});
await p.evaluate(()=>{ctx=document.getElementById('c').getContext('2d');ctx.fillStyle='#6FA392';ctx.fillRect(0,0,1600,900);ctx.scale(2,2);
const P=(t,i,x,y)=>{const a=ANIMAUX[t];coller(imgAnimal(t,i),x,y);ctx.strokeStyle='rgba(255,0,0,.45)';ctx.lineWidth=1;ctx.strokeRect(x-a.l/2,y-a.H,a.l,a.H)};
P('compso',2,60,120);P('raptor',2,200,120);P('ankylo',2,390,120);P('ankylo',6,600,120);P('tricera',2,170,300);P('tricera',6,480,300);P('ptero',1,700,250);
P('pachy',0,60,420);P('pachy',1,170,420);P('fouisseur',0,280,420);P('fouisseur',1,390,420);P('micro',0,500,420);P('micro',2,610,420);P('micro',6,720,420)});
await p.screenshot({path:'test/dinos.png'});await b.close()})()
