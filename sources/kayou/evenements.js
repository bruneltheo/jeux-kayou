/* LES ÉVÉNEMENTS : toutes les quelques secondes, quelque chose traverse ou tombe sur l'arène.
   pct = part de la vie enlevée, pour que ça fasse aussi peur au niveau 1 qu'au niveau 10. */
const BETES={
 mammouth:{r:1.35,v:8.5,pct:.36,n:1,cri:'MAMMOUTH !',son:'bete',pas:7,saut:.12,secoue:.07},
 sanglier:{r:.55,v:12.5,pct:.18,n:3,cri:'SANGLIERS !',son:'cochon',pas:16,saut:.2,ecart:1.9},
 rex:{r:1.5,v:6.6,pct:.45,n:1,cri:'T-REX !',son:'rex',pas:6,saut:.1,secoue:.16,suit:.35,taille:1.15,duree:2.6},
 raptor:{r:.6,v:9,pct:.2,n:2,cri:'RAPTORS !',son:'raptor',pas:15,saut:.18,suit:.45,taille:.46,ecart:1.9,duree:2},
 trice:{r:1.4,v:13.5,pct:.34,n:1,cri:'TRICÉRATOPS !',son:'trice',pas:11,saut:.14,secoue:.12,taille:.95},
 ptero:{r:1.2,v:9,pct:0,n:1,cri:'PTÉRODACTYLE !',son:'ptero',vol:4.2,taille:1.1}};
const chutes=[],tornades=[],EVENEMENTS={mammouth:'Mammouth',sanglier:'Sangliers',rex:'T-Rex',raptor:'Raptors',trice:'Tricératops',ptero:'Ptérodactyle',meteores:'Météorites',tornade:'Tornade'};
const FREQUENCES={jamais:['Jamais',0],rare:['Rarement',1.7],normal:['Normal',1],souvent:['Souvent',.5]};
/* un événement choisi parmi ceux qui sont cochés dans les options, jamais deux fois le même de suite s'il y a le choix */
function evenement(t){if(!t){let l=Object.keys(EVENEMENTS).filter(k=>!cfg.sansE.includes(k));if(l.length>1)l=l.filter(k=>k!==etat.dernierEv);if(!l.length)return;t=pioche(l)}etat.dernierEv=t;if(t==='meteores')meteores();else if(t==='tornade')tornade();else lacheBete(t)}
function lacheBete(type='mammouth'){const B_=BETES[type];let mieux=null,note_=1e9;const r=B_.r;
  for(let n=0;n<30;n++){const s=Math.random()<.5?-1:1,z0=hasard(-H+3,H-3),z1=borne(z0+hasard(-5,5),-H+3,H-3),vert=!['mammouth','rex','ptero'].includes(type)&&Math.random()<.4,A=vert?{x:hasard(-W+6,W-6),z:-s*(H+7)}:{x:-s*(W+7),z:z0},B=vert?{x:borne(A.x+hasard(-4,4),-W+6,W-6),z:s*(H+7)}:{x:s*(W+7),z:z1};let c=0;const dx=B.x-A.x,dz=B.z-A.z,l=Math.hypot(dx,dz);if(!B_.vol)for(const o of obstacles){const t=((o.x-A.x)*dx+(o.z-A.z)*dz)/(l*l),d=Math.hypot(A.x+dx*t-o.x,A.z+dz*t-o.z);if(d<o.r+r)c+=o.r+r-d}if(c<note_){note_=c;mieux={A,l,ux:dx/l,uz:dz/l}}}
  const{A,l,ux,uz}=mieux,v=B_.v,ex=borne(A.x,-W+2.5,W-2.5),ez=borne(A.z,-H+1.5,H-1.5);
  let piste=null;if(!B_.suit&&!B_.vol){piste=new T.Mesh(new T.PlaneGeometry(r*2,l),new T.MeshBasicMaterial({color:'#e2401f',transparent:true,opacity:0,depthWrite:false}));piste.rotation.set(-Math.PI/2,0,Math.atan2(ux,uz));piste.position.set(A.x+ux*l/2,.025,A.z+uz*l/2);scene.add(piste)}
  onomatopee(B_.cri,ex*.86,2,ez*.86,'#ff5a2a',36,1.6);BRUIT[B_.son](ex);
  for(let k=0;k<B_.n;k++){const m=creeDino(type),rec=(type==='mammouth'?3:8)+k*(B_.ecart||0),cote=B_.suit&&k?(k%2?1:-1)*k*.8:0;m.scale.setScalar(B_.taille||1);m.rotation.y=Math.atan2(ux,uz);scene.add(m);betes.push({type,b:B_,m,x:A.x-ux*rec+uz*cote,z:A.z-uz*rec-ux*cote,vx:ux*v,vz:uz*v,v,r,reste:l+rec+9,p:k,vus:new Map(),piste:k?null:piste,age:0,pct:B_.pct,vol:B_.vol,oeuf:1.2,ux,uz})}}
function touchePar(e,pct,ang,pousse=13,par=null){return blesse(e,e.pvMax*pct,par,ang,pousse)}
function vitBetes(dt){const fq=FREQUENCES[cfg.freqE][1];if(etat.mode==='jeu'&&fq&&!etat.fini&&(etat.prochaineBete-=dt/fq)<=0){etat.prochaineBete=hasard(17,25);evenement()}
  for(let i=betes.length-1;i>=0;i--){const b=betes[i],B_=b.b||BETES[b.type];b.age+=dt;
    /* les chasseurs tournent vers leur proie, puis se lassent et filent tout droit */
    const dedans=Math.abs(b.x)<W-.5&&Math.abs(b.z)<H-.5;
    if(B_.suit&&b.age<B_.duree&&dedans){let c=null,m=13;for(const e of joueurs)if(e.etat==='vivant'&&!e.cache){const d=dist(e,b);if(d<m){m=d;c=e}}
      let a=Math.atan2(b.vx,b.vz);if(c)a+=borne(ecartAngle(Math.atan2(c.x-b.x,c.z-b.z),a),-B_.suit*dt,B_.suit*dt);
      for(const o of obstacles){const ox=o.x-b.x,oz=o.z-b.z,d=Math.hypot(ox,oz);if(d<o.r+b.r+1.2){const q=ecartAngle(Math.atan2(ox,oz),a);if(Math.abs(q)<1.2)a-=Math.sign(q||1)*dt*4.5}}
      b.vx=Math.sin(a)*b.v;b.vz=Math.cos(a)*b.v;b.m.rotation.y=a;b.reste=60;if(c&&b.type==='rex'&&!b.cri&&m<6){b.cri=true;BRUIT.rex(b.x);onomatopee('ROAAAR !',b.x,5,b.z,'#ffc93c',40,1);onde(b.x,b.z,4,'#ffc93c')}}
    else if(B_.suit&&b.reste>45&&(b.age>=B_.duree||!dedans)&&b.age>3)b.reste=45;
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.reste-=b.v*dt;if(B_.suit&&b.age>3&&(Math.abs(b.x)>W+8||Math.abs(b.z)>H+8))b.reste=0;
    const pas=B_.pas||10,av=b.p;b.p+=dt*pas;
    if(b.vol){b.m.position.set(b.x,b.vol+Math.sin(b.p*.5)*.35,b.z);b.m.ailes.forEach((q,k)=>q.rotation.z=(k?1:-1)*(Math.sin(b.p*1.1)*.55+.1));if((b.oeuf-=dt)<=0&&Math.abs(b.x)<W-2){b.oeuf=.62;chute(b.x+hasard(-1.5,1.5),borne(b.z+hasard(-2,2),-H+1.5,H-1.5),'oeuf')}}
    else{b.m.position.set(b.x,Math.abs(Math.sin(b.p))*B_.saut,b.z);b.m.rotation.z=Math.sin(b.p)*.04;const deux=b.m.pattes.length<3;b.m.pattes.forEach((q,k)=>q.rotation.x=Math.sin(b.p+((deux?k===0:k===0||k===3)?0:Math.PI))*(deux?.75:.6));if(b.m.machoire){const f=b.cri&&b.age%1.6<.5||b.croque>0;b.croque=(b.croque||0)-dt;b.m.machoire.rotation.x+=((f?.75:.18+Math.sin(b.p)*.1)-b.m.machoire.rotation.x)*Math.min(1,dt*16)}
      if(Math.random()<dt*14)poussiere(b.x,b.z,2);if(B_.secoue&&Math.sin(b.p)*Math.sin(av)<0&&Math.abs(b.x)<W){b.type==='rex'?BRUIT.pasRex(b.x):BRUIT.sabot(b.x);secousse=Math.max(secousse,B_.secoue)}}
    if(b.piste)b.piste.material.opacity=b.reste<14?0:(.16+.1*Math.sin(b.age*12))*Math.min(1,b.age*4);
    if(!b.vol)for(const e of joueurs){if(e.etat!=='vivant'||b.salle!==undefined&&b.salle!==e.i||(b.vus.get(e)||0)>b.age||Math.hypot(e.x-b.x,e.z-b.z)>b.r+.5)continue;if(touchePar(e,b.pct,Math.atan2(e.x-b.x,e.z-b.z))){b.vus.set(e,b.age+1.5);b.croque=.35;if(b.m.machoire){BRUIT.croc(b.x);onomatopee('CROC !',e.x,3,e.z,'#fff',30,.7)}}}
    if(b.reste<=0){oteBete(b);betes.splice(i,1)}}
  vitChutes(dt);vitTornades(dt)}
function oteBete(b){scene.remove(b.m);if(b.piste){scene.remove(b.piste);b.piste.geometry.dispose()}b.m.traverse(o=>o.geometry?.dispose())}
/* ce qui tombe du ciel : un rond rouge se remplit au sol, puis ça explose */
const CHUTES={meteore:{r:2.3,d:1.25,pct:.42},oeuf:{r:1.6,d:1.05,pct:.26}};
const geoRond=new T.CircleGeometry(1,30),geoCercle=new T.RingGeometry(.9,1,34);
function chute(x,z,type,de=null){const C=CHUTES[type],m=type==='oeuf'?pose([M(boule(.42,14,10),'#fff3d8',[0,0,0],[0,0,0],[.8,1.1,.8]),...[0,1,2,3,4].map(k=>M(boule(.09,6,5),'#5fa0c0',[Math.cos(k*2.4)*.3,.2-k*.1,Math.sin(k*2.4)*.3]))]):pose([M(caillasse(.75,x*7|0,1,.25),['#4a3630','#6a4c40']),...Array.from({length:9},(_,k)=>pic(k%2?'#ff7a1c':'#ffc93c',[Math.cos(k*.7)*.45,.4,Math.sin(k*.7)*.45],[Math.cos(k*.7)*.4,1,Math.sin(k*.7)*.4],1.3,.24))]);
  const s=new T.Group(),f=new T.Mesh(geoRond,new T.MeshBasicMaterial({color:'#e2401f',transparent:true,opacity:.35,depthWrite:false})),c=new T.Mesh(geoCercle,new T.MeshBasicMaterial({color:'#e2401f',transparent:true,opacity:.85,depthWrite:false}));c.scale.setScalar(C.r);s.add(f,c);s.rotation.x=-Math.PI/2;s.position.set(x,.03,z);scene.add(m,s);chutes.push({x,z,type,de,C,m,s,f,t:0,r:C.r});if(type==='meteore')BRUIT.siffle(x)}
function oteChute(c){scene.remove(c.m,c.s);c.m.traverse(o=>o.geometry?.dispose())}
function vitChutes(dt){for(let i=chutes.length-1;i>=0;i--){const c=chutes[i];c.t+=dt;const q=c.t/c.C.d;c.f.scale.setScalar(Math.max(.01,c.r*Math.min(1,q)));c.m.position.set(c.x+(1-q)*(c.type==='oeuf'?0:5),.4+(1-q)*(c.type==='oeuf'?4.5:17),c.z-(1-q)*(c.type==='oeuf'?0:3));c.m.rotation.x+=dt*(c.type==='oeuf'?6:1);if(c.type==='meteore'&&Math.random()<dt*40)eclate(c.m.position.x,c.m.position.y+.8,c.m.position.z,['#ff7a1c','#ffc93c'],1,1,.22,.35,.2);
    if(q>=1){if(c.type==='oeuf'){boum(c.x,c.z,1.7,['#fffbe8','#ffe08a','#f7b733']);bruit('splotch',.8,.9,{x:c.x});if(Math.random()<.4)bruit('poule',.6,1.2,{x:c.x})}else boum(c.x,c.z,c.r);BRUIT.explose(c.x);for(const e of joueurs)if(e!==c.de&&e.etat==='vivant'&&dist(e,c)<c.r+.35)touchePar(e,c.C.pct,Math.atan2(e.x-c.x,e.z-c.z),12,c.de);oteChute(c);chutes.splice(i,1)}}
  for(const p of etat.pluie||[])p.t-=dt;if(etat.pluie){const l=etat.pluie.filter(p=>p.t<=0);etat.pluie=etat.pluie.filter(p=>p.t>0);for(const p of l){const v=joueurs.filter(j=>j.etat==='vivant'),c=v.length&&Math.random()<.15?pioche(v):null;chute(borne(c?c.x+hasard(-2,2):hasard(-W+2,W-2),-W+1.5,W-1.5),borne(c?c.z+hasard(-2,2):hasard(-H+2,H-2),-H+1.5,H-1.5),'meteore')}}}
function meteores(){annonce('Météorites !','évite les ronds rouges',1.6,true);etat.pluie=Array.from({length:Math.round(7*foule())},(_,k)=>({t:.5+k*.5/foule()}))}
/* la tornade aspire, fait tourner et recrache */
function tornade(){const m=new T.Group(),mt=new T.MeshBasicMaterial({color:'#e8cf9e',transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});for(let k=0;k<9;k++){const r=.45+k*.24,a=new T.Mesh(new T.CylinderGeometry(r+.22,r,.62,16,1,true,k,4.6),mt);a.position.y=.3+k*.5;m.add(a)}const s=Math.random()<.5?-1:1;scene.add(m);const t={m,x:-s*(W+1),z:hasard(-H*.6,H*.6),a:s*Math.PI/2,t:0,s};tornades.push(t);onomatopee('TORNADE !',-s*(W-4),2,t.z,'#ffe2a8',36,1.6);BRUIT.vent(t.x)}
function vitTornades(dt){for(let i=tornades.length-1;i>=0;i--){const t=tornades[i];t.t+=dt;t.a=t.s*Math.PI/2+Math.sin(t.t*1.1)*1.1;t.x+=Math.sin(t.a)*6.2*dt;t.z=borne(t.z+Math.cos(t.a)*6.2*dt,-H+1.5,H-1.5);if((t.son=(t.son||0)-dt)<=0){t.son=1.7;BRUIT.vent(t.x)}
    t.m.position.set(t.x,0,t.z);t.m.children.forEach((c,k)=>{c.rotation.y-=dt*(13-k);c.position.x=Math.sin(t.t*5+k*.6)*.09*k;c.position.z=Math.cos(t.t*4+k*.6)*.09*k});if(Math.random()<dt*30)eclate(t.x+hasard(-1,1),hasard(.2,2),t.z+hasard(-1,1),['#f3d9a8','#c79a5c'],1,5,.16,.5);
    for(const e of joueurs){if(e.etat!=='vivant'||e.roule>0)continue;const dx=t.x-e.x,dz=t.z-e.z,d=Math.hypot(dx,dz)||.1;if(d<4.2){e.vx+=dx/d*34*dt*(1.3-d/4.2);e.vz+=dz/d*34*dt*(1.3-d/4.2)}if(d<1.3&&!(e.vole>etat.t)){e.vole=etat.t+1.4;const a=hasard(6.28);if(touchePar(e,.16,a,22)){e.etourdi=.55;e.tourbillon=.6;onomatopee('WOUUUUH !',e.x,3,e.z,'#fff',28,.8)}}}
    for(const p of tirs)if(!p.dev&&Math.hypot(p.x-t.x,p.z-t.z)<1.6){p.dev=true;const a=hasard(6.28),v=Math.hypot(p.vx,p.vz);p.vx=Math.sin(a)*v;p.vz=Math.cos(a)*v;p.ang=a;p.m.rotation.y=a}
    if(Math.abs(t.x)>W+3){scene.remove(t.m);t.m.children.forEach(c=>c.geometry.dispose());tornades.splice(i,1)}}}
function videEvenements(){for(const c of chutes)oteChute(c);chutes.length=0;for(const t of tornades)scene.remove(t.m);tornades.length=0;etat.pluie=null}
