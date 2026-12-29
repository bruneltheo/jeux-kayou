/* LES ROBOTS : ils jouent quand il manque des copains. Ils ne voient pas ceux qui se cachent dans l'herbe. */
function pense(j,dt){const r=j.robot??={but:null,t:0,cote:1,detour:0,dx:0,dz:0,err:0,bx:0,bz:0,coince:0},o={...RIEN},a=armeDe(j),N=ORDIS[j.ordi||cfg.ordis]||ORDIS.normal;
  const voit=e=>e!==j&&e.etat==='vivant'&&(!e.cache||dist(e,j)<1.7);
  r.t-=dt;if(r.t<=0||!r.but||!voit(r.but)){r.t=hasard(.7,1.6);r.but=null;let m=1e9;for(const e of ennemis(j))if(voit(e)){const d=dist(e,j)+hasard(5)+(e.inv>0?8:0);if(d<m){m=d;r.but=e}}r.cote=Math.random()<.5?-1:1;r.cogne=Math.random()<.35;r.fuite=Math.random()<(j.pv<j.pvMax*.4?.6:.22);r.err=hasard(-N.err,N.err)}
  let dx=0,dz=0;const e=r.but;
  if(!a){let m=1e9,q=null;for(const i of objets){if(etat.mode==='essai'&&salleDe(i.x,i.z).i!==j.i)continue;const d=dist(i,j)*(i.type==='branche'?1.15:1);if(d<m&&prenable(j,i)){m=d;q=i}}
    if(q){dx=q.x-j.x;dz=q.z-j.z;if(m<.4)dx=dz=0}else if(e){dx=j.x-e.x;dz=j.z-e.z}
    /* un ennemi tout près : les poings valent un tir, on fonce */
    if(e&&!r.fuite&&dist(e,j)<(r.cogne?5:2.6)){dx=e.x-j.x;dz=e.z-j.z}
    if(e&&dist(e,j)<1.8&&j.cdm<=0&&Math.random()<dt*3*N.coup){tourneVers(j,e);o.coup=true}}
  else if(e){const d=dist(e,j),ex=e.x-j.x,ez=e.z-j.z,bon=seul()?8:Math.min(a.portee*.62,10.5),proche=r.cogne||a.lance&&a.allonge||a.balle==='flamme'?3:0;
    const libre=a.cloche||ligneLibre(j,e,a.perce);
    if(r.fuite&&d<9){dx=-ex;dz=-ez}else if(!libre||d>(r.cogne&&d<7?1.2:bon)){dx=ex;dz=ez}else if(d<bon*.55&&!proche){dx=-ex;dz=-ez}
    const l=Math.hypot(dx,dz)||1;dx=dx/l+(-ez/d)*r.cote*.7;dz=dz/l+(ex/d)*r.cote*.7;
    if(d<1.6+(a.allonge||0)&&j.cdm<=0&&Math.random()<dt*3.5*N.coup){tourneVers(j,e);o.coup=true}
    else if(libre&&d<(seul()?24:a.portee*.92)&&j.cd<=0&&e.inv<=.1&&Math.random()<dt*(a.balle==='flamme'?25:a.chargeur?5:1.6)*N.tir){const v=a.v*VIT_TIR,t=d/v;o.vise=Math.atan2(e.x+e.vx*t*N.vise-j.x,e.z+e.vz*t*N.vise-j.z)+r.err+hasard(-.05,.05);o.tir=true}}
  else{r.erre=(r.erre||0)-dt;if(r.erre<0){r.erre=hasard(1,2.5);const z=zone(j);r.ax=hasard(z.x0+2,z.x1-2);r.az=hasard(z.z0+2,z.z1-2)}dx=r.ax-j.x;dz=r.az-j.z;if(Math.hypot(dx,dz)<1)dx=dz=0}
  /* un pouvoir passe tout près : on y va */
  if(!j.pouv){let m=9,q=null;for(const p of pouvoirs){const d=dist(p,j);if(d<m&&(etat.mode!=='essai'||salleDe(p.x,p.z).i===j.i)){m=d;q=p}}if(q){dx=q.x+q.vx*.4-j.x;dz=q.z+q.vz*.4-j.z}}
  /* esquive */
  for(const p of tirs){if(p.de===j||p.vu===j)continue;const px=j.x-p.x,pz=j.z-p.z,l=Math.hypot(px,pz);if(l<4.2){const v=Math.hypot(p.vx,p.vz),c=(px*p.vx+pz*p.vz)/(l*v);if(c>.93){if(Math.random()<N.esq&&j.cdr<=0){o.roule=true;dx=-p.vz*r.cote;dz=p.vx*r.cote}else p.vu=j}}}
  for(const b of betes){if(b.vol)continue;const px=j.x-b.x,pz=j.z-b.z,l=Math.hypot(px,pz),c=(px*b.vx+pz*b.vz)/(l*b.v||1);if(l<6.5&&c>.5&&(r.attentif||l<3)){const s=px*-b.vz+pz*b.vx>0?1:-1;dx=-b.vz*s;dz=b.vx*s;if(l<3&&j.cdr<=0&&Math.random()<N.esq+.25)o.roule=true}}
  /* ce qui tombe, ce qui va exploser et la tornade : on s'écarte, sauf quand on ne l'a pas vu */
  const danger=(x,z,ra)=>{const px=j.x-x,pz=j.z-z,d=Math.hypot(px,pz)||.1;if(d<ra){dx=px/d;dz=pz/d;return true}};r.vu=(r.vu??0)-dt;if(r.vu<=0){r.vu=.8;r.attentif=Math.random()<.35+N.esq*.6}
  if(r.attentif){for(const c of chutes)danger(c.x,c.z,c.r+.9);for(const e of joueurs)if(e.etat==='mort')danger(e.x,e.z,3.7);for(const t of tornades)danger(t.x,t.z,4.2);for(const f of feux)if(f.de!==j)danger(f.x,f.z,f.r+.4)}
  let l=Math.hypot(dx,dz);if(l>.01){dx/=l;dz/=l;
    /* contourner le décor */
    for(const b of obstacles){const bx=b.x-j.x,bz=b.z-j.z,d=Math.hypot(bx,bz),c=(bx*dx+bz*dz)/d;if(d<b.r+1.5&&c>.25){const s=bx*dz-bz*dx>0?-1:1,f=1.3;dx+=bz/d*s*f;dz-=bx/d*s*f}}
    const Z=zone(j);if(j.x>Z.x1-1.2)dx-=.8;if(j.x<Z.x0+1.2)dx+=.8;if(j.z>Z.z1-1.2)dz-=.8;if(j.z<Z.z0+1.2)dz+=.8;
    r.coince=Math.hypot(j.vx,j.vz)<1.2?r.coince+dt:0;if(r.coince>.4){r.detour=.5;const b=hasard(6.28);r.dx=Math.cos(b);r.dz=Math.sin(b);r.coince=0}if(r.detour>0){r.detour-=dt;dx=r.dx;dz=r.dz}
    l=Math.hypot(dx,dz)||1;o.x=dx/l*N.vit;o.z=dz/l*N.vit}
  if(Math.random()<dt*.05)o.cri=true;if(Math.random()<dt*.02)o.emote=true;if(aPouv(j,'cri')&&joueurs.some(e=>e!==j&&e.etat==='vivant'&&dist(e,j)<4.6)&&Math.random()<dt*3)o.cri=true;return o}
function tourneVers(j,e){j.a=Math.atan2(e.x-j.x,e.z-j.z)}
function ligneLibre(a,b,perce=0){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return!obstacles.some(o=>{if(o.dur<=perce||o.mou)return false;const t=borne(((o.x-a.x)*dx+(o.z-a.z)*dz)/(l*l),0,1);return Math.hypot(a.x+dx*t-o.x,a.z+dz*t-o.z)<o.r+.1})}
