/* LE MONDE : la scène, l'arène, les grottes, les saisons et la météo. */
const rendu=new T.WebGLRenderer({canvas:$('vue'),antialias:true,powerPreference:'high-performance'});
rendu.shadowMap.enabled=true;rendu.toneMapping=T.ACESFilmicToneMapping;rendu.toneMappingExposure=.93;rendu.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,16/9,1,260),arene=new T.Group();scene.add(arene);
const ciel=new T.HemisphereLight('#dfe9ff','#b9783f',1.35),soleil=new T.DirectionalLight('#fff1d6',3.6),contre=new T.DirectionalLight('#9fc4ff',.9);contre.position.set(16,14,-22);scene.add(contre);soleil.position.set(-18,36,13);soleil.castShadow=true;soleil.shadow.mapSize.set(2048,2048);soleil.shadow.bias=-.0012;soleil.shadow.normalBias=.12;
Object.assign(soleil.shadow.camera,{left:-33,right:33,top:24,bottom:-24,near:1,far:90});scene.add(ciel,soleil);

/* sol : une texture de sable presque blanche, teintée par la saison */
const texSol=toile(1024,1024,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.fillStyle=`rgba(${i%2?'120,70,30':'255,255,255'},.05)`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,hasard(40,170),hasard(20,80),Math.random()*3,0,7);g.fill()}
  for(let i=0;i<1300;i++){g.fillStyle=`rgba(90,50,20,${hasard(.05,.2)})`;g.fillRect(Math.random()*w,Math.random()*h,hasard(1,4),hasard(1,3))}
  g.strokeStyle='rgba(110,60,25,.17)';g.lineWidth=2;for(let i=0;i<34;i++){let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++)g.lineTo(x+=hasard(-34,34),y+=hasard(-26,26));g.stroke()}});
texSol.wrapT=T.RepeatWrapping;texSol.repeat.set(5,5);texSol.anisotropy=4;
const matSol=matiere({map:texSol},7),matHerbe=toon({vertexColors:true}),matFeuille=toon({vertexColors:true}),matNeige=toon({color:'#ffffff'});
const sol=new T.Mesh(new T.PlaneGeometry(220,220),matSol);sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;scene.add(sol);
const temps={value:0},base_=matHerbe.onBeforeCompile;matHerbe.customProgramCacheKey=()=>'herbe';matHerbe.onBeforeCompile=s=>{base_(s);s.uniforms.t=temps;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat q=instanceMatrix[3][0]*1.3+instanceMatrix[3][2];transformed.x+=position.y*position.y*.16*sin(t*2.+q);')};
const caps=[]; // les bonnets de neige
function neigeSur(p,geo,pos,ech){const m=new T.Mesh(geo,matNeige);m.position.set(...pos);m.userData.e=ech;m.scale.setScalar(.001);m.visible=false;p.add(m);caps.push(m)}

/* le sol de l'arène est peint : sable clair au milieu, dalles sur les bords, grand cercle gravé au centre */
const PS=58,texArene=toile((2*W+8)*PS|0,(2*H+8)*PS|0,(g,w,h)=>{const cx=w/2,cy=h/2,R=(a,b)=>hasard(a,b),blob=(x,y,r,c,k=.6)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<11;i++){const a=i/11*6.283,q=r*R(.72,1.15);g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q*k)}g.closePath();g.fill()};
  g.fillStyle='#e2c193';g.fillRect(0,0,w,h);const d=g.createRadialGradient(cx,cy,0,cx,cy,w*.52);d.addColorStop(0,'#fbe3b8');d.addColorStop(.45,'#efc88d');d.addColorStop(1,'#b0713f');g.fillStyle=d;g.fillRect(0,0,w,h);
  for(let i=0;i<260;i++)blob(R(0,w),R(0,h),R(30,200),['rgba(150,85,40,.05)','rgba(255,250,225,.09)','rgba(205,130,65,.06)'][i%3]);
  /* des coups de pinceau, comme du sable balayé par le vent */
  for(let i=0;i<130;i++){const x=R(0,w),y=R(0,h),l=R(60,260);g.strokeStyle=i%2?`rgba(255,248,220,${R(.05,.16)})`:`rgba(140,80,38,${R(.04,.11)})`;g.lineWidth=R(2,9);g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y+R(-22,22),x+l,y+R(-14,14));g.stroke()}
  /* les dalles : chacune a son ombre, son arête claire, son grain et ses fêlures */
  const pas=104,cc=new Map(),centre=(x,y)=>{const k=x+','+y;let c=cc.get(k);if(!c)cc.set(k,c=[(x+(y&1?.5:0))*pas+R(-36,36),y*pas*.8+R(-31,31)]);return c};for(let y=-1;y<h/pas/.8+2;y++)for(let x=-1;x<w/pas+2;x++){const[px,py]=centre(x,y),u=Math.hypot((px-cx)/(w*.5),(py-cy)/(h*.5));if(R(0,1)>(u-.56)*3)continue;
    const o=y&1?1:0,v=[[x+1,y],[x+o,y+1],[x+o-1,y+1],[x-1,y],[x+o-1,y-1],[x+o,y-1]].map(q=>centre(...q)),p=v.map((q,i)=>{const z=v[(i+1)%6],mx=(px+q[0]+z[0])/3,my=(py+q[1]+z[1])/3;return[px+(mx-px)*.93,py+(my-py)*.93]}).flatMap((q,i,l)=>{const z=l[(i+1)%6];return[q,[(q[0]*2+z[0])/3+R(-3,3),(q[1]*2+z[1])/3+R(-3,3)],[(q[0]+z[0]*2)/3+R(-3,3),(q[1]+z[1]*2)/3+R(-3,3)]]}),n=p.length;
    const tr=(ox,oy,e=1)=>{g.beginPath();p.forEach(([a,b],i)=>{const[c_,d_]=p[(i+1)%n],mx=(a+c_)/2,my=(b+d_)/2,f=(q,m)=>m+(q-m)*e;i?0:g.moveTo(f((p[n-1][0]+a)/2,px)+ox,f((p[n-1][1]+b)/2,py)+oy);g.quadraticCurveTo(f(a,px)+ox,f(b,py)+oy,f(mx,px)+ox,f(my,py)+oy)});g.closePath()};
    g.fillStyle='rgba(85,44,18,.5)';tr(3,7,1.03);g.fill();tr(0,0);const t=pioche(['#e3bd85','#d6ab72','#eccb96','#c99c66','#d9b48a']);g.fillStyle=t;g.fill();g.save();g.clip();for(let k=0;k<7;k++)blob(px+R(-45,45),py+R(-40,40),R(8,34),k%2?'rgba(255,245,215,.16)':'rgba(120,66,30,.12)');
    if(R(0,1)<.45){g.strokeStyle='rgba(90,48,20,.5)';g.lineWidth=2.5;let a=px+R(-40,0),b=py-40;g.beginPath();g.moveTo(a,b);for(let k=0;k<6;k++)g.lineTo(a+=R(-8,18),b+=R(8,20));g.stroke()}if(R(0,1)<.3)for(let k=0;k<4;k++)blob(px+R(-40,40),py+R(-34,34),R(6,16),'rgba(118,142,52,.4)');g.restore();
    g.strokeStyle='rgba(255,243,208,.6)';g.lineWidth=3;tr(0,-1.5,.95);g.stroke()}
  /* cercle gravé */
  const K=PS/46,anneau=(r1,r2,n,trou,c)=>{r1*=K;r2*=K;for(let i=0;i<n;i++){if(trou&&i%trou===0)continue;const a=i/n*6.283+.02,b=(i+1)/n*6.283-.035,j=R(-4,4),che=()=>{g.closePath()};for(const[o,f]of[[7,'rgba(82,42,16,.55)'],[0,pioche(c)]]){g.beginPath();g.ellipse(cx,cy+o,r2+j,(r2+j)*.98,0,a,b);g.ellipse(cx,cy+o,r1,r1*.98,0,b,a,true);che();g.fillStyle=f;g.fill()}
      g.save();g.clip();for(let k=0;k<6;k++){const q=R(a,b),e=R(r1,r2);blob(cx+Math.cos(q)*e,cy+Math.sin(q)*e,R(6,22),k%2?'rgba(255,240,205,.17)':'rgba(90,48,20,.16)')}g.restore();g.strokeStyle='rgba(255,236,195,.55)';g.lineWidth=3;g.beginPath();g.ellipse(cx,cy,r2+j-3,(r2+j)*.98-3,0,a+.01,b-.01);g.stroke();
      if(r2-r1>30*K&&i%2){g.strokeStyle='rgba(80,42,18,.55)';g.lineWidth=4;const m=(a+b)/2,q=(r1+r2)/2;g.beginPath();for(let k=0;k<14;k++){const u=k/13*8;g.lineTo(cx+Math.cos(m)*q+Math.cos(u)*(2+k)*.9,cy+Math.sin(m)*q+Math.sin(u)*(2+k)*.9)}g.stroke()}}};
  g.fillStyle='rgba(120,66,28,.22)';g.beginPath();g.arc(cx,cy+4,246*K,0,7);g.fill();anneau(195,238,18,3,['#c08f58','#ad7c49','#c99a63']);anneau(135,183,14,0,['#d0a269','#bf8f58']);anneau(98,122,30,0,['#a8743f','#b98650']);g.fillStyle='#e0bb82';g.beginPath();g.arc(cx,cy,92*K,0,7);g.fill();g.strokeStyle='#8f5c30';g.lineWidth=8;g.stroke();
  /* au milieu : une main de caverne dans un soleil */
  g.save();g.translate(cx,cy);g.scale(K,K);g.translate(-cx,-cy);g.fillStyle='#a34a22';for(let i=0;i<12;i++){const a=i/12*6.283;g.beginPath();g.moveTo(cx+Math.cos(a-.1)*82,cy+Math.sin(a-.1)*82);g.lineTo(cx+Math.cos(a)*56,cy+Math.sin(a)*56);g.lineTo(cx+Math.cos(a+.1)*82,cy+Math.sin(a+.1)*82);g.fill()}
  g.beginPath();g.ellipse(cx,cy+12,20,23,0,0,7);g.fill();[-1.05,-.5,-.05,.4].forEach((a,i)=>{g.save();g.translate(cx+Math.sin(a)*22,cy-Math.cos(a)*18+6);g.rotate(a*.8);g.beginPath();g.roundRect(-5,-24-(i===2?6:0),10,30+(i===2?6:0),5);g.fill();g.restore()});g.save();g.translate(cx+20,cy+12);g.rotate(1.1);g.beginPath();g.roundRect(-5,-22,10,26,5);g.fill();g.restore();g.restore();
  /* fissures à deux tons, qui se ramifient */
  const fente=(x,y,a,e,n)=>{const pts=[[x,y]];for(let k=0;k<n;k++){a+=R(-.6,.6);x+=Math.cos(a)*R(14,36);y+=Math.sin(a)*R(10,28);pts.push([x,y]);if(e>2.5&&R(0,1)<.3)fente(x,y,a+R(-1.2,1.2),e*.55,4)}for(const[o,c,q]of[[2.5,'rgba(255,240,205,.5)',e],[0,'rgba(95,50,20,.55)',e]]){g.strokeStyle=c;for(let k=1;k<pts.length;k++){g.lineWidth=q*(1-k/pts.length*.75);g.beginPath();g.moveTo(pts[k-1][0],pts[k-1][1]+o);g.lineTo(pts[k][0],pts[k][1]+o);g.stroke()}}};
  for(let i=0;i<9;i++)fente(R(0,w),R(0,h),R(0,6.28),R(2.5,5.5),7);
  for(let i=0;i<34;i++){const a=R(0,6.28),q=R(.62,1);for(let k=0;k<9;k++)blob(cx+Math.cos(a)*w*.47*q+R(-60,60),cy+Math.sin(a)*h*.45*q+R(-40,40),R(10,42),'rgba(116,138,48,.12)')}
  for(let i=0;i<400;i++){g.fillStyle=i%4?`rgba(100,55,22,${R(.1,.32)})`:'rgba(255,246,220,.4)';g.fillRect(R(0,w),R(0,h),R(2,6),R(2,4))}
  /* on voile le tout : le sol reste calme et les bonshommes ressortent */
  g.globalAlpha=.3;g.fillStyle='#f0d2a0';g.fillRect(0,0,w,h);g.globalAlpha=1});
texArene.anisotropy=8;const matArene=matiere({map:texArene},7),solArene=new T.Mesh(new T.PlaneGeometry(2*W+8,2*H+8),matArene);solArene.rotation.x=-Math.PI/2;solArene.position.y=.012;solArene.receiveShadow=true;arene.add(solArene);

/* tout ce qui est hors de l'arène : on le voit dans les menus, plus pendant la partie, où la map s'arrête au bord de l'écran */
const bordures=new T.Group();arene.add(bordures);
/* le bord : une rangée de dalles dont la face intérieure est pile sur la limite, puis des mesas derrière.
   En bas, rien ne monte assez haut pour cacher les joueurs. */
const GRES=['#b5653a','#9c4f2d','#c47a48'],DESSUS='#bd7743',TOITS=['#cb8650','#bd7743','#d6955f','#b36d3c'];
function murDalles(l,x0,x1,z0,z1,haut=.75){let g=1;const L=x1-x0,P=z1-z0;for(const s of[-1,1]){for(let x=x0,k=0;x<x1-.3;k++){const w=Math.min(hasard(1,3.4),x1-x),h=(s>0?haut*.62:haut)*hasard(.6,1.45);l.push(M(dalle(w*1.04,h,1.5,g++,.93,.09),[GRES[k%3],TOITS[g%4]],[x+w/2,0,(s>0?z1:z0)+s*.75]));if(k%2)l.push(M(dalle(w*.62,h*.45,.8,g+50,.85,.08),[GRES[(k+1)%3],TOITS[k%4]],[x+w*.45,h*.92,(s>0?z1:z0)+s*.95],[0,.12,0]));if(k%4===1)l.push(...herbe_(x+w*.8,h*.9,(s>0?z1:z0)+s*.5,8,.4,k));x+=w}
    for(let z=z0-1,k=1;z<z1+1;k++){const w=hasard(1,3.2),h=haut*hasard(.6,1.5);l.push(M(dalle(1.5,h,w*1.04,g++,.93,.09),[GRES[k%3],TOITS[g%4]],[(s>0?x1:x0)+s*.75,0,z+w/2]));if(k%2)l.push(M(dalle(.8,h*.5,w*.6,g+90,.85,.08),[GRES[(k+1)%3],TOITS[k%4]],[(s>0?x1:x0)+s*.95,h*.92,z+w*.5],[0,.12,0]));z+=w}}}
(()=>{const l=[];murDalles(l,-W,W,-H,H);let g=3;
  for(let x=-W-3;x<=W+3;x+=hasard(2.6,3.8)){if(Math.abs(x)<5.5)continue;l.push(...mesa(x,-H-3.1-hasard(.8),hasard(1.3,2),hasard(1.6,3.6),g++,GRES,DESSUS))}
  for(let x=-W-8;x<=W+8;x+=hasard(4,6))l.push(...mesa(x,-H-8-hasard(3),hasard(2.4,3.6),hasard(4,8),g++,GRES,DESSUS));for(let x=-W-14;x<=W+14;x+=hasard(6,9))l.push(...mesa(x,-H-17-hasard(5),hasard(3.5,5.5),hasard(7,13),g++,['#b87653','#a86646','#c48860'],'#c08455'));
  for(const s of[-1,1]){for(let z=-H;z<=H+1;z+=hasard(2.6,3.6))l.push(...mesa(s*(W+3.1+hasard(.8)),z,hasard(1.2,1.9),hasard(1.5,3.2),g++,GRES,DESSUS));for(let z=-H-2;z<=H;z+=hasard(4,5))l.push(...mesa(s*(W+8+hasard(2)),z,hasard(2,3),hasard(3,6),g++,GRES,DESSUS))}
  for(let x=-W;x<=W;x+=hasard(2.4,3.6))l.push(...mesa(x,H+3+hasard(.6),hasard(1.1,1.6),hasard(.7,1.2),g++,GRES,DESSUS));
  for(let k=0;k<30;k++){const cote=k%4,x=cote<2?hasard(-W,W):(cote===2?-1:1)*(W+hasard(1.6,2.6)),z=cote<2?(cote?H+hasard(1.7,2.4):-H-hasard(1.6,2.3)):hasard(-H,H),y=cote===1?.45:.72;if(cote===0&&Math.abs(x)<5.5)continue;l.push(...(k%3===0?agave(x,y,z,hasard(.7,1.1),k):k%3===1?buisson(x,y,z,hasard(.7,1.1),k):[...herbe_(x,y,z,12,.6,k),...fleurs(x+.2,y,z+.2,pioche(['#e8563a','#f4a12b','#c96bd0']))]))}
  const m=pose(l,{trait:TRAIT_GROS});bordures.add(m)})();
/* le squelette de dinosaure, les tentes, les arbres morts et les fanions, tous hors de l'arène */
(()=>{const l=[],o='#efe4c6',z=-H-2.6;for(let k=0;k<15;k++){const x=-4.3+k*.56,r=.95*Math.sin((k+1.5)/16*3.1)+.12;l.push(M(boule(.2,7,5),o,[x,1.15+Math.sin(k*.2)*.25,z]));if(k>2&&k<12)l.push(M(new T.TorusGeometry(r,.075,5,12,4.3),o,[x,.75,z],[0,Math.PI/2-.15,-.55+0]))}
  l.push(M(dalle(1.5,.75,1,5,.7,.2),o,[4.9,.85,z+.1],[0,.2,.1]),M(dalle(1.3,.3,.7,8,.8,.2),o,[5,.45,z+.2],[0,.2,-.1]),M(boule(.16),'#2a1710',[4.9,1.35,z+.6]));for(let k=0;k<6;k++)l.push(pic('#fff8e2',[4.5+k*.2,.95,z+.62-k*.02],[0,-1,.1],.28,.06));for(const s of[1,1.7])l.push(pic(o,[4.4,1.5,z],[-.5,s,-.3],.9,.13));for(let k=0;k<7;k++)l.push(M(boule(.13-k*.012,6,5),o,[-4.8-k*.32,1-k*.12,z+k*.05]));
  for(const[x,zz,e]of[[-10,H+2.4,1],[8.5,H+2.7,1.1],[12.5,H+2.4,.85]]){l.push(M(new T.ConeGeometry(1.25*e,1.7*e,9),'#e9d5a8',[x,.85*e,zz]));for(let k=0;k<5;k++){const a=k*1.25;l.push(M(tube(.04,.04,.8,5),BOIS2,[x+Math.cos(a)*.13,1.85*e,zz+Math.sin(a)*.13],[Math.sin(a)*.35,0,-Math.cos(a)*.35]))}for(let k=0;k<9;k++){const a=k*.7;l.push(pic('#b83a2a',[x+Math.cos(a)*.95*e,.5*e,zz+Math.sin(a)*.95*e],[Math.cos(a)*.3,-1,Math.sin(a)*.3],.4*e,.13,.35))}}
  for(const[x,zz,q]of[[-14,-H-1.7,1],[7.2,-H-1.6,-1],[15,-H-1.7,1],[-W-1.6,2,1],[W+1.6,-3,-1],[-4,H+1.8,1],[4,H+1.8,-1]]){l.push(M(boyau([[x,.3,zz],[x+.08*q,1.6,zz],[x,3,zz]],[.1,.075,.05],7,3,1,4),BOIS2));for(let k=0;k<5;k++){const y=2.8-k*.02;l.push(M(boyau([[x+q*(.05+k*.24),y-k*.05,zz],[x+q*(.09+k*.24),y-.45-k*.02,zz+.12],[x+q*(.12+k*.24),y-.95+k*.12+(k%2)*.15,zz+.05]],[.15,.15,.02],6,3,.25,3),k%2?'#b3301f':'#cf4229'))}l.push(M(boyau([[x-.1*q,2.85,zz],[x+.7*q,2.8,zz],[x+1.3*q,2.6,zz]],[.05,.045,.03],6,3,1,4),BOIS))}
  bordures.add(pose(l))})();
/* les torches : une flamme vivante de chaque côté des grottes */
const flammes=[],matFlamme=['#ff7a1c','#ffd24a'].map(c=>new T.MeshBasicMaterial({color:c,toneMapped:false}));
function torche(p,x,z,h=1.5){const m=pose([M(boyau([[0,0,0],[.04,h*.5,0],[0,h,0]],[.09,.07,.1],7,3,1,4),BOIS2),M(tube(.16,.09,.22,8),'#4a2f22',[0,h,0]),...[0,.07].map(k=>M(new T.TorusGeometry(.12,.025,5,10),LIEN,[0,h-.2-k,0],[1.57,0,0]))]),f=new T.Group();f.position.y=h+.12;matFlamme.forEach((q,k)=>{const c=new T.Mesh(new T.ConeGeometry(.17-k*.07,.62-k*.24,7),q);c.position.y=.26-k*.08;c.position.z=k*.05;f.add(c)});m.add(f);m.position.set(x,0,z);flammes.push(f);p.add(m)}
/* une ombre douce posée au sol sous chaque chose, pour qu'elle ait du poids */
const texOmbre=toile(128,128,(g)=>{const d=g.createRadialGradient(64,64,8,64,64,64);d.addColorStop(0,'rgba(74,30,12,.72)');d.addColorStop(.6,'rgba(74,30,12,.3)');d.addColorStop(1,'rgba(60,26,10,0)');g.fillStyle=d;g.fillRect(0,0,128,128)}),geoOmbre=new T.PlaneGeometry(2,2),matOmbre=new T.MeshBasicMaterial({map:texOmbre,transparent:true,depthWrite:false});
function ombreSol(p,x,z,r,k=1){const m=new T.Mesh(geoOmbre,matOmbre);m.rotation.x=-Math.PI/2;m.position.set(x,.022,z);m.scale.set(r,r*k,1);m.renderOrder=1;p.add(m)}

/* les grottes « SHOP » : une par coin, puis quatre de plus en haut et en bas quand on est plus de quatre. Chacune à l'image de son propriétaire */
const COINS=[[-1,-1],[1,-1],[-1,1],[1,1],[-1/3,-1],[1/3,1],[1/3,-1],[-1/3,1]].map(([a,b])=>({a,b}));let nbCoins=4;
function poseCoins(){for(const c of COINS){const{a,b}=c,s=Math.sign(a),coin=Math.abs(a)===1,x=coin?a*(W-1.5):a*W,z=b*(H-1.8),d=b>0?[-s*.97,.24]:coin?[-a*.62,.78]:[-s*.3,.95];Object.assign(c,{x,z,coin,dx:d[0],dz:d[1],sx:x+d[0]*3.5,sz:z+d[1]*3.5})}}
poseCoins();const coinsActifs=()=>COINS.slice(0,nbCoins);
const texShop=toile(256,110,(g,w,h)=>{g.fillStyle='#d79a55';g.fillRect(0,0,w,h);g.strokeStyle='#8a5530';g.lineWidth=5;for(const y of[36,74]){g.beginPath();g.moveTo(0,y);g.bezierCurveTo(80,y-8,160,y+8,w,y);g.stroke()}});
const panneaux=[];function peintShop(){const g=texShop.image.getContext('2d');g.font='82px Titre,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=14;g.lineJoin='round';g.strokeStyle='#2a1710';g.strokeText('SHOP',128,62);g.fillStyle='#fff3c4';g.fillText('SHOP',128,62);texShop.needsUpdate=true}
/* le territoire de chacun : une peinture usée au sol devant sa grotte, à sa couleur */
const texTerritoire=toile(512,512,g=>{g.translate(256,256);g.strokeStyle=g.fillStyle='#fff';g.lineCap='round';
  for(const[r,e,n,plein]of[[236,15,30,.62],[204,30,17,.8],[166,9,34,.55]])for(let i=0;i<n;i++){const a=i/n*6.283;g.lineWidth=e*hasard(.75,1.1);g.beginPath();g.arc(0,0,r+hasard(-3,3),a,a+6.283/n*plein-e/r*.5);g.stroke()}
  for(let i=0;i<12;i++){const a=i/12*6.283+.13,q=128;g.save();g.translate(Math.cos(a)*q,Math.sin(a)*q);g.rotate(a+Math.PI/2);g.scale(.5,.5);g.beginPath();g.ellipse(0,12,20,23,0,0,7);g.fill();for(const[b,h]of[[-.55,26],[-.18,33],[.18,31],[.52,24]]){g.save();g.rotate(b);g.beginPath();g.roundRect(-5,-h-8,10,h,5);g.fill();g.restore()}g.save();g.translate(18,10);g.rotate(1.1);g.beginPath();g.roundRect(-5,-24,10,26,5);g.fill();g.restore();g.restore()}
  g.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){g.globalAlpha=hasard(.2,.8);const a=hasard(6.28),q=hasard(90,256);g.beginPath();g.arc(Math.cos(a)*q,Math.sin(a)*q,hasard(1,7),0,7);g.fill()}});
const NOIR_G=new T.MeshBasicMaterial({color:'#1a0e0a'});
function roches(n){const i=n%4,l=[],[c,c2,m]=[['#b99b66','#a2834f','#d9bf86'],['#93916f','#7f7d5c','#86b33e'],['#a89a8c','#8f8275','#8dba45'],['#8d837c','#746a66','#b7aaa0'],['#b5735a','#99583f','#dba184'],['#6f8f96','#587780','#9fc4b0'],['#c7a24e','#a88438','#e6cd7d'],['#8a7396','#705b7d','#b9a2c4']][n],b=(w,h,d,p,r=[0,0,0],s=.75,cc)=>l.push(M(dalle(w,h,d,l.length*1.7+i*9,s,.2),cc||[l.length%2?c:c2,m],p,r));
  for(let k=0;k<9;k++){const a=-.25+k/8*3.64,h=1.9+Math.sin(k*2.1+i)*.45+(k>2&&k<6?.6:0);b(1.35,h,1.1,[Math.cos(a)*1.95,0,-Math.sin(a)*1.55-.1],[0,a+Math.PI/2,0])}
  b(2.9,.95,2.7,[0,1.95,-.45],[-.05,.1*i,0],.72);b(1.7,.7,1.6,[.2,2.75,-.8],[0,.6,0],.65);
  for(const s of[-1,1]){b(.85,1.75,1.05,[s*1.4,0,.75],[0,s*-.25,s*.1],.8);b(.8,.6,.8,[s*1.95,0,1.25],[0,s,0],.6);b(.5,.4,.5,[s*2.35,0,1.75],[0,s*2,0],.6)}
  if(i!==2)for(let k=0;k<5;k++){const a=.35+k/4*2.44;b(.85,.62,.85,[Math.cos(a)*1.25,1.2+Math.sin(a)*.62,.95],[0,0,(a-1.57)*.7],.85)}
  const h=(x,y,z,q=6)=>{for(let k=0;k<q;k++)l.push(pic(k%2?'#7fae3a':'#a4cc4e',[x+(k-q/2)*.09,y,z],[(k-q/2)*.25,1,.35],.38,.07,.4))};
  if(i===0){for(let k=0;k<7;k++)l.push(pic('#fff3d2',[(k-3)*.3,1.78-Math.abs(k-3)*.1,1.32],[0,-1,.12],.52-Math.abs(k%2)*.14,.13));for(const s of[-1,1]){l.push(pic('#fff3d2',[s*.85,0,1.4],[-s*.15,1,0],.55,.13),pic('#fff3d2',[s*.5,0,1.45],[0,1,.1],.34,.1),M(boule(.27,12,9),'#fff',[s*.62,2.42,1.0]),M(boule(.11,8,6),'#1a0e0a',[s*.6,2.44,1.24]),M(dalle(.85,.25,.5,s+4,.8),[c2,m],[s*.68,2.6,1.02],[0,0,s*.35]))}h(-1.5,2.1,.2);h(1.7,1.7,.5)}
  if(i===1){for(let k=0;k<9;k++){const x=(k-4)*.3;for(let q=0;q<2+k%3;q++)l.push(pic(q%2?'#6f9c33':'#8dbb42',[x,1.98-q*.24-Math.abs(x)*.12,1.42],[Math.sin(k+q)*.3,-1,.15],.36,.09,.4))}for(let k=0;k<11;k++){const a=k*2.4,r=.4+k*.13;l.push(M(boule(.12,7,5),k%2?'#ff5fb4':'#ffb3dc',[Math.cos(a)*r,2.95-r*.45,Math.sin(a)*r*.6-.2]))}for(const x of[-1.9,-1.2,1.3,2])h(x,.5+Math.abs(x)*.3,1.2,7)}
  if(i===2){const o='#f1e7d2',o2='#dccdb2';l.push(M(boule(1.05,14,10),o,[0,2.0,.55],[.25,0,0],[1.28,.72,1.05]),M(dalle(1.35,.75,1.2,3,.8,.1),o,[0,1.5,1.35],[.3,0,0]));for(const s of[-1,1]){l.push(M(boule(.27,10,8),'#1a0e0a',[s*.62,2.05,1.45],[0,0,s*.5],[1.1,.75,.5]),M(boule(.1,8,6),'#1a0e0a',[s*.22,1.85,1.98],[0,0,0],[.8,1.2,.5]));let p=[s*1.2,2.35,.35],d=[s*1,.25,.1];for(let k=0;k<6;k++){l.push(M(tube(.25-k*.04,.29-k*.04,.5,8),k%2?o:o2,p,new T.Quaternion().setFromUnitVectors(Y_,new T.Vector3(...d).normalize())));const n=Math.hypot(...d);p=p.map((v,q)=>v+d[q]/n*.42);d=[d[0]-s*.16,d[1]+.28,d[2]+.06]}for(let k=0;k<3;k++)l.push(pic('#fff8e6',[s*(.25+k*.2),1.42,1.85-k*.14],[0,-1,.1],.36,.1))}h(-.6,2.75,.1,9);h(.7,2.75,0,9);h(-1.8,1.7,.6)}
  if(i===3){for(const[x,z,hh,r]of[[-1.9,-.6,4,.12],[1.8,-.9,4.5,-.1],[-.7,-1.5,4.9,.04],[.9,-1.6,3.9,-.06],[-2.5,.5,2.7,.2],[2.5,.4,2.9,-.2]]){b(.95,hh,.75,[x,0,z],[0,x,r],.42);l.push(M(dalle(.93,.22,.76,x+3,.95,.05),'#d3301f',[x-r*hh*.55,hh*.55,z+.02],[0,x,r],[.8,1,.86]))}for(let k=0;k<7;k++){const a=k/6*Math.PI;l.push(pic('#efe4c6',[Math.cos(a)*1.35,1.15+Math.sin(a)*.9,1.25],[Math.cos(a),Math.sin(a),.5],.5,.1))}}
  /* un éboulis au pied, des éclats entre les blocs, de la mousse et des herbes */
  for(let k=0;k<26;k++){const a=-.35+bruitR(k+i*7)*3.84,q=2.15+bruitR(k*3+i)*.55;l.push(M(caillasse(.1+bruitR(k*5+i)*.24,k+i,1),[k%2?c:c2,m],[Math.cos(a)*q,.08,-Math.sin(a)*q*.82]))}
  for(let k=0;k<12;k++){const a=.1+k/11*2.94,h=1.15+bruitR(k+i)*1.1;b(.5,.55+bruitR(k)*.5,.42,[Math.cos(a)*(2.05-h*.12),h,-Math.sin(a)*1.6-.05],[0,a+1.57,(bruitR(k*2)-.5)*.5],.7)}
  for(let k=0;k<7;k++){const a=-.4+k/6*3.94;l.push(...herbe_(Math.cos(a)*2.45,0,-Math.sin(a)*2.05+.2,8,.55,k+i))}
  if(i!==3)for(let k=0;k<5;k++)l.push(...herbe_((k-2)*.5,2.55+Math.cos(k-2)*.25,-.2-(k%2)*.4,6,.4,k+i));l.push(...agave(i%2?2.7:-2.7,0,.7,.8,i));
  return l}
const grottes=COINS.map((c,n)=>{const i=n%4,g=new T.Group();g.position.set(c.x,0,c.z);g.visible=n<nbCoins;const a=Math.atan2(c.dx,c.dz),in_=new T.Group();in_.rotation.y=a;g.add(in_);in_.add(pose(roches(n)));
  const trou=new T.Mesh(new T.BoxGeometry(2.1,1.75,.2),NOIR_G);trou.position.set(0,.87,.72);in_.add(trou);
  const lueur=new T.Mesh(new T.CircleGeometry(.95,20,0,Math.PI),new T.MeshBasicMaterial({color:COULEURS[n],transparent:true,opacity:0}));lueur.scale.y=1.5;lueur.position.set(0,.02,.86);in_.add(lueur);g.lueur=lueur;
  const pan=new T.Group();pan.position.set(0,i===3?4.3:i<2?2.7:3.3,i===3?1.5:i<2?1.5:.3);pan.rotation.x=-.8;const pl=new T.Mesh(lisse(new T.BoxGeometry(2.7,1.1,.16)),[0,0,0,0,1,0].map(k=>k?new T.MeshBasicMaterial({map:texShop}):toon({color:BOIS})));pl.castShadow=true;pan.add(pl,pose([...[-1,1].map(s=>M(tube(.06,.06,1.5,6),BOIS2,[s*1.15,-.1,-.1])),...[-1,1].map(s=>M(boule(.1,7,5),LIEN,[s*1.15,.35,.08]))]));g.add(pan);panneaux.push(pan);
  /* le slip du propriétaire sèche à côté, comme un drapeau */
  const cote=c.a>0?-1:1,mat_=pose([M(tube(.05,.07,3,6),BOIS,[0,1.5,0]),pic(OS,[0,2.9,0],[0,1,0],.35,.09)]);mat_.position.set(cote*3.1,0,c.b<0?-.6:-1.9);const f=new T.Mesh(new T.PlaneGeometry(1.2,.65),new T.MeshBasicMaterial({map:texSlip(n).clone(),side:T.DoubleSide}));f.material.map.repeat.set(.5,1);f.position.set(cote*.63,2.6,0);f.rotation.x=-.5;mat_.add(f);g.add(mat_);g.drapeau=f;
  for(const s of[-1,1])torche(in_,s*2.05,1.75,1.25);ombreSol(g,0,0,3.3);
  const ter=new T.Mesh(new T.PlaneGeometry(11,11),new T.MeshLambertMaterial({map:texTerritoire,color:melange(COULEURS[n],'#9a5a30',.35),transparent:true,opacity:.62,depthWrite:false}));ter.rotation.x=-Math.PI/2;ter.position.set(0,.018,0);ter.receiveShadow=true;g.add(ter);g.territoire=c=>ter.material.color.set(c?melange(c,'#9a5a30',.35):'#b07a48');
  neigeSur(g,new T.SphereGeometry(1.2,14,8,0,7,0,1.1),[0,2.3,-.7],[1.1,.7,.9]);arene.add(g);return g});

/* l'arène suit le nombre de joueurs : la même jusqu'à quatre, un peu plus grande à cinq et six, encore plus à sept et huit */
let tailleArene=1;
function regleArene(n){const e=n>6?1.25:n>4?1.13:1,nb=Math.max(4,n);if(e===tailleArene&&nb===nbCoins)return;const q=e/tailleArene;tailleArene=e;nbCoins=nb;W=24*e;H=15*e;poseCoins();
  solArene.scale.set(e,e,1);bordures.scale.setScalar(e);grottes.forEach((g,i)=>{g.visible=i<nb;g.position.set(COINS[i].x,0,COINS[i].z)});for(const f of fl){f.x*=q;f.z*=q}
  Object.assign(soleil.shadow.camera,{left:-33*e,right:33*e,top:24*e,bottom:-24*e});soleil.shadow.camera.updateProjectionMatrix();cadre()}
/* combien de choses mettre dans l'arène, par rapport à une partie à quatre */
const foule=()=>nbCoins/4;

/* le décor change à chaque partie. dur : 1 cactus, 2 arbre, 3 rocher, 4 grotte */
let obstacles=[],herbes=[],decor=null;
const cotele=(r,h,c)=>{const g=new T.CapsuleGeometry(r,h,6,24,8),p=g.attributes.position;for(let q=0;q<p.count;q++){const k=1+.1*Math.cos(Math.atan2(p.getZ(q),p.getX(q))*8);p.setX(q,p.getX(q)*k);p.setZ(q,p.getZ(q)*k)}g.computeVertexNormals();return g};
function cactus(e){const c='#4d8f4a',c2='#5da356',l=[M(cotele(.29,1.15),c,[0,.72,0]),M(cotele(.165,.5),c2,[.52,1.02,0]),M(boyau([[.15,.62,0],[.42,.62,0],[.52,.85,0]],[.14,.15,.16],10,3),c2),M(cotele(.15,.4),c2,[-.48,.86,.02]),M(boyau([[-.12,.48,0],[-.4,.48,.01],[-.48,.7,.02]],[.12,.135,.15],10,3),c2)];
  for(let k=0;k<64;k++){const a=(k%8)/8*6.283,y=.2+(k/8|0)*.16;l.push(M(cone(.014,.13,3),'#fff3c4',[Math.cos(a)*.34,y,Math.sin(a)*.34],[Math.sin(a)*1.4,0,-Math.cos(a)*1.4]))}for(let k=0;k<5;k++){const a=k*1.256;l.push(M(boule(.085,8,6),'#ff5fa0',[Math.cos(a)*.09,1.62,Math.sin(a)*.09],[0,0,0],[1,.6,1]))}l.push(M(boule(.05,6,5),'#ffd84a',[0,1.68,0]),...herbe_(.3,0,.25,7,.35,e));
  const g=pose(l);neigeSur(g,boule(.27),[0,1.45,0],[1,.55,1]);g.scale.setScalar(e);return g}
/* un crâne de dinosaure géant, à moitié enterré */
function crane(e){const o='#efe4c6',o2='#d9c9a2';GENRES.set(o2,6);const l=[M(boyau([[0,.3,-1.1],[0,.95,-.6],[0,1.15,.1],[0,.85,.8],[0,.55,1.45]],[.35,.85,.8,.6,.3],16,5,.85),o),M(boyau([[0,.05,.1],[0,.1,.8],[0,.08,1.4]],[.6,.52,.25],12,3,.45),o2)];
  for(const s of[-1,1]){l.push(M(boule(.3,12,9),'#2a1710',[s*.62,1.25,.2],[0,s*.6,0],[.6,1,.9]),M(boule(.11,8,6),'#2a1710',[s*.16,.85,1.42]),M(boyau([[s*.5,1.55,-.5],[s*.95,2.0,-.8],[s*1.05,2.6,-.7]],[.24,.17,.01],9,4),o2),M(boyau([[s*.45,1.7,.0],[s*.7,1.62,.3],[s*.68,1.4,.62]],[.14,.17,.08],8,3),o));for(let k=0;k<6;k++)l.push(pic('#fff8e6',[s*(.5-k*.06),.5,.55+k*.17],[s*.1,-1,.1],.36,.09))}
  l.push(...herbe_(.9,0,.6,9,.5,e),...herbe_(-1,0,-.4,9,.5,e+2));const g=pose(l,{trait:TRAIT_GROS});neigeSur(g,boule(.7),[0,1.4,-.1],[1.05,.6,1.1]);g.scale.setScalar(e);return g}
const TONS=[['#a8815f','#c9a27a'],['#9c8d80','#bdb09f'],['#b0744d','#d79a68']];
function rocher(r,n){const c=TONS[n%3],l=[];for(let k=0;k<9;k++){const a=k*1.26+n+(k>4?.6:0),q=k>4?r*.82:k?r*.5:0,h=r*(k>4?hasard(.25,.5):k?hasard(.7,1.15):1.45),t_=k>4?.42:k?.85:1.15;l.push(M(dalle(r*t_,h,r*t_*.93,n*3+k,.66,.24),c,[Math.cos(a)*q,0,Math.sin(a)*q],[0,a,0]))}for(let k=0;k<4;k++)l.push(...herbe_(Math.cos(k*1.6+n)*r*.95,0,Math.sin(k*1.6+n)*r*.95,7,.42,k+n));l.push(...herbe_(0,r*1.4,0,7,.3,n));const g=pose(l);neigeSur(g,new T.SphereGeometry(r*.55,12,6,0,7,0,1.15),[0,r*1.05,0],[1.05,.7,1.05]);return g}
function pilier(n){const l=mesa(0,0,.82,3.1,n+1,GRES,DESSUS,null);let y=3.05;for(let k=0;k<3;k++)l.push(M(dalle(.5,.45,.5,k+n,.6),[GRES[k],DESSUS],[Math.cos(k*2.1+n)*.8,0,Math.sin(k*2.1+n)*.8],[0,k,0]));l.push(...herbe_(.8,0,.3,8,.45,n),...herbe_(-.7,0,.5,8,.4,n+3));const g=pose(l);neigeSur(g,new T.SphereGeometry(.75,12,6,0,7,0,1.15),[0,y-.35,0],[1,.7,1]);return g}
let brin_;const brinHerbe=()=>brin_??=lisse(soude([-1,0,1,2].map(s=>M(boyau([[s*.07,0,s*.04],[s*.1,.55,s*.07],[s*.16+.1,1.05,s*.12],[s*.22+.3,1.32,s*.2]],[.05,.062,.045,.003],3,2,.45,3),['#e4f0c4','#ffffff','#c9dba4','#f2ead0'][s+1]))));
function touffeHerbe(x,z,r){const n=Math.round(r*r*30),im=new T.InstancedMesh(brinHerbe(),matHerbe,n),o=new T.Object3D();for(let i=0;i<n;i++){const a=i*2.4,d=Math.sqrt(i/n)*r;o.position.set(x+Math.cos(a)*d+hasard(-.1,.1),0,z+Math.sin(a)*d+hasard(-.1,.1));o.rotation.y=hasard(6);o.scale.setScalar(hasard(.8,1.25)*(1-d/r*.3));o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=true;im.receiveShadow=true;return im}
function planteDecor(){if(decor){arene.remove(decor);caps.splice(grottes.length);decor.traverse(o=>{if(o.geometry&&o.geometry!==brin_&&o.geometry!==geoOmbre)o.geometry.dispose()})}
  decor=new T.Group();arene.add(decor);obstacles=coinsActifs().map(c=>({x:c.x,z:c.z,r:2.45,dur:4,coin:c.coin}));herbes=[];
  const libre=(r,marge,bord=1.4)=>{for(let n=0;n<200;n++){const x=hasard(-W+r+bord,W-r-bord),z=hasard(-H+r+bord,H-r-bord);if(coinsActifs().some(c=>Math.hypot(c.sx-x,c.sz-z)<r+2.6))continue;if(Math.hypot(x,z)<r+1.6||obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r+marge)||herbes.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r+.3))continue;return{x,z}}return null};
  const met=(m,p,r,dur,a=hasard(6))=>{if(!p)return;m.position.set(p.x,0,p.z);m.rotation.y=a;decor.add(m);ombreSol(decor,p.x,p.z,r*(dur<3?1.7:1.22));obstacles.push({x:p.x,z:p.z,r,dur})};
  /* peu de choses, mais grosses : on les lit d'un coup d'œil */
  const plus=nbCoins>6?2:nbCoins>4?1:0;for(let k=0;k<3+plus;k++){const r=[2.35,2,1.75,2.1,1.8][k];met(rocher(r,k+hasard(9)|0),libre(r,3),r*.98,3)}
  for(let k=0;k<2+(plus>1);k++){const m=pilier(k+(hasard(9)|0));m.scale.set(1.75,1.35,1.75);const g=new T.Group();g.add(m);met(g,libre(1.5,3),1.5,3)}
  met(crane(1.35),libre(1.6,2.6),1.45,2,hasard(-.7,.7));
  for(let k=0;k<3+plus;k++)met(cactus(hasard(1.7,1.95)),libre(.8,2.4),.72,1);
  /* hautes herbes : on s'y cache sans bouger */
  for(let k=0;k<3+plus;k++){const r=2.35,p=libre(r,.8);if(!p)continue;decor.add(touffeHerbe(p.x,p.z,r));herbes.push({...p,r})}
  /* petites touffes et cailloutis, juste pour l'œil */
  const n=16,im=new T.InstancedMesh(brinHerbe(),matHerbe,n),o=new T.Object3D();for(let i=0;i<n;i++){o.position.set(hasard(-W-3,W+3),0,hasard(-H-1,H+1));o.rotation.y=hasard(6);o.scale.setScalar(hasard(.22,.42));o.updateMatrix();im.setMatrixAt(i,o.matrix)}decor.add(im);
}

/* saisons */
const saison={i:0,t:0,neige:0};const teintes={sol:new T.Color(SAISONS[0].sol),herbe:new T.Color(SAISONS[0].herbe),feuille:new T.Color(SAISONS[0].feuille),ciel:new T.Color(SAISONS[0].ciel)},c_=new T.Color();
const NM=260,flocons=new T.InstancedMesh(new T.PlaneGeometry(.16,.16),new T.MeshBasicMaterial({side:T.DoubleSide}),NM),fl=Array.from({length:NM},()=>({x:hasard(-W-4,W+4),y:hasard(12),z:hasard(-H-4,H+4),p:hasard(6)}));flocons.frustumCulled=false;scene.add(flocons);const obj=new T.Object3D();
function vitSaison(dt){const s=SAISONS[saison.i],k=1-Math.exp(-dt*1.3);for(const n in teintes)teintes[n].lerp(c_.set(s[n]),k);matSol.color.copy(teintes.sol).multiplyScalar(.66);matArene.color.copy(teintes.sol);matHerbe.color.copy(teintes.herbe);matFeuille.color.copy(teintes.feuille);soleil.color.copy(teintes.ciel);scene.background=c_.copy(teintes.sol).multiplyScalar(.82).clone();
  saison.neige+=(s.neige-saison.neige)*k;const q=Math.max(.001,saison.neige);for(const m of caps){m.visible=q>.04;if(m.visible){const e=m.userData.e;m.scale.set(e[0]*q,e[1]*q,e[2]*q)}}
  flocons.visible=!!s.meteo&&(etat.mode==='jeu'||etat.mode==='pause');if(s.meteo){flocons.material.color.set(s.meteo);fl.forEach((f,i)=>{f.y-=dt*(s.neige?2.2:1.3);f.x+=dt*(.8+Math.sin(temps.value*1.4+f.p)*1.2);if(f.y<0){f.y=12;f.x=hasard(-W-5,W+3)}const vu=s.neige||i%3===0;obj.position.set(f.x,f.y,f.z);obj.rotation.set(f.p+temps.value*(s.neige?0:2),f.p,temps.value);obj.scale.setScalar(vu?(s.neige?.9:1.6):0);obj.updateMatrix();flocons.setMatrixAt(i,obj.matrix)});flocons.instanceMatrix.needsUpdate=true}}

/* particules */
const NP=420,grains=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),NP),gr=Array.from({length:NP},()=>({v:0}));grains.frustumCulled=false;for(let i=0;i<NP;i++)grains.setColorAt(i,c_.set('#fff'));scene.add(grains);let ig=0;
function eclate(x,y,z,c,n=8,f=4,t=.13,vie=.5,haut=1){if(n>5)n=Math.ceil(n*.65);for(let k=0;k<n;k++){const g=gr[ig],a=hasard(6.28),v=hasard(.3,1)*f;Object.assign(g,{x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:hasard(.4,1.2)*f*haut,v:vie*hasard(.6,1),m:vie,t:t*hasard(.6,1.3)});grains.setColorAt(ig,c_.set(Array.isArray(c)?pioche(c):c));ig=(ig+1)%NP}grains.instanceColor.needsUpdate=true}
const poussiere=(x,z,n=4,f=1.5)=>eclate(x,.12,z,SAISONS[saison.i].neige?'#ffffff':['#f3d9a8','#e6c48c'],n,f,.17,.45,.35);
function vitGrains(dt){flammes.forEach((f,i)=>{const t=temps.value*9+i*2.3;f.scale.set(1+Math.sin(t*1.3)*.12,1+Math.sin(t)*.22+Math.sin(t*2.7)*.1,1);f.rotation.z=Math.sin(t*.7)*.14});gr.forEach((g,i)=>{if(g.v>0){g.v-=dt;g.vy-=11*dt;g.x+=g.vx*dt;g.y=Math.max(.05,g.y+g.vy*dt);g.z+=g.vz*dt;obj.position.set(g.x,g.y,g.z);obj.rotation.set(g.x*3,g.z*3,0);obj.scale.setScalar(Math.max(0,g.t*Math.min(1,g.v/g.m*2)))}else{obj.scale.setScalar(0);obj.position.set(0,-9,0)}obj.updateMatrix();grains.setMatrixAt(i,obj.matrix)});grains.instanceMatrix.needsUpdate=true}

/* caméra : très en plongée, elle montre toute l'arène quel que soit l'écran */
const vueJeu={p:new T.Vector3(),c:new T.Vector3(0,0,.1)};let secousse=0;
/* la qualité d'image : 0 belle, 1 moyenne, 2 rapide. En automatique, elle baisse toute seule si l'ordi rame. */
let qualite=0;function regleQualite(q){qualite=q;detail.value=q<2?DETAIL:0;for(const m of[TRAIT,TRAIT_FIN,TRAIT_GROS])m.visible=q<2;const o=q?1024:2048;if(soleil.shadow.mapSize.x!==o){soleil.shadow.mapSize.set(o,o);soleil.shadow.map?.dispose();soleil.shadow.map=null}cadre()}

function cadre(){const w=innerWidth,h=innerHeight;rendu.setPixelRatio(Math.min(devicePixelRatio||1,[1.75,1,.8][qualite]));rendu.setSize(w,h,false);if(typeof vueEssai==='function')vueEssai.w=0;
  /* pendant la partie, la caméra est très loin avec un gros zoom : le rectangle de l'arène tombe pile sur le rectangle de l'écran.
     L'inclinaison s'adapte à la forme de l'écran. En haut, on garde juste la place d'une tête. */
  const L=2*W+.8,hautT=1.15,P=2*H+.4+hautT,cz=(.4-hautT)/2,D=400,ecr=w/h,sin=borne(L/(P*ecr),.74,.955),a=Math.asin(sin),juste=L/(P*sin);
  /* si l'écran a une forme trop différente, on étire de 10 % au plus, puis on laisse voir les falaises autour */
  const etire=borne(ecr/juste,.9,1.1),asp=ecr/etire;vueJeu.libre=Math.abs(asp/juste-1)>.01;vueJeu.aspect=asp;vueJeu.fov=2*Math.atan(Math.max(P*sin/2,L/2/asp)/D)*180/Math.PI;
  vueJeu.c.set(0,0,cz);vueJeu.p.set(0,sin*D,Math.cos(a)*D+cz);objectif(etat.mode==='jeu'||etat.mode==='pause')}
/* deux objectifs : le zoom lointain de la partie, et celui des menus */
function objectif(jeu){if(jeu){cam.fov=vueJeu.fov||4;cam.aspect=vueJeu.aspect||cam.aspect;cam.near=300;cam.far=520}else{cam.fov=20;cam.aspect=innerWidth/innerHeight;cam.near=1;cam.far=260}bordures.visible=!jeu||!!vueJeu.libre;cam.updateProjectionMatrix()}
