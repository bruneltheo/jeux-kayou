#!/usr/bin/env python3
"""Fabrique commun/kayou3d.js à partir des fichiers de Kayou (../../kayou) et de suite.js. À relancer si Kayou change."""
import base64, pathlib, re
ici = pathlib.Path(__file__).resolve().parent; commun = ici.parent; kayou = commun.parent.parent / 'kayou'
lire = lambda n: (kayou / n).read_text('utf-8')
def entre(t, a, b):
    i = t.index(a); return t[i:t.index(b, i)]
def change(t, a, b):
    assert t.count(a) == 1, (t.count(a), a); return t.replace(a, b)
d, m, s, w, e, j = map(lire, ['donnees.js', 'modeles.js', 'skins.js', 'monde.js', 'effets.js', 'jeu.js'])
p = [lire('matieres.js').replace('const T=THREE;', '')]
p.append(entre(d, 'const hasard=', '\n') + '\n' + entre(d, 'const borne=', ', $=') + ';\n' + entre(d + '\n', 'const ecartAngle=', '\n'))
# la finesse : moins de côtés aux formes quand il y a beaucoup de monde
m = change(m, 'boule=(r=1,a=14,b=10)=>new T.SphereGeometry(r,a,b)', 'boule=(r=1,a=14,b=10)=>new T.SphereGeometry(r,cotes(a,6),cotes(b,4))')
m = change(m, 'tube=(h,b,l,n=12)=>new T.CylinderGeometry(h,b,l,n)', 'tube=(h,b,l,n=12)=>new T.CylinderGeometry(h,b,l,cotes(n,4))')
m = change(m, 'function tour(profil,n=22,e=1){', 'function tour(profil,n=22,e=1){n=cotes(n,10);')
m = change(m, 'function boyau(pts,ray,n=9,fin=3,aplat=1,gen=0){', 'function boyau(pts,ray,n=9,fin=3,aplat=1,gen=0){n=cotes(n,3);fin=cotes(fin,1);')
m = change(m, 'soude=l=>T.mergeGeometries(l)', 'soude=l=>T.mergeGeometries(l.filter(Boolean))')
m = change(m, 'function meche(c,p,d,l,r,chute=.5,aplat=.45,n=5){', 'let nMeche=0;function meche(c,p,d,l,r,chute=.5,aplat=.45,n=5){if(FIN<.5){if(++nMeche%2)return null;r*=1.5}')
m = change(m, 'function creePerso(ks){\n  const P=SKINS[ks],', "function creePerso(ks,opt={}){\n  const P=opt.couleur?{...SKINS[ks],nu:0,F:[opt.couleur,nuance(opt.couleur,.62),melange(opt.couleur,'#ffffff',.22)],bord:'#fff3d6'}:SKINS[ks],")
m = change(m, 'map:texSlip(ks)', 'map:opt.couleur?slipCouleur(opt.couleur,opt.symbole):texSlip(ks)')
p += ['let FIN=1;const cotes=(n,min)=>FIN===1?n:Math.max(min,Math.round(n*FIN));', m, re.sub(r'const COULEURS=\[[^\]]*\];', '', s, count=1), lire('betes.js')]
# le décor
p.append("const texSol=()=>texSol.t??=" + entre(w, 'toile(1024,1024,', '\ntexSol.wrapT').rstrip(';') + ';')
p.append("const matHerbe=toon({vertexColors:true,color:'#6cc043'}),matNeige=toon({color:'#ffffff'});")
p.append(entre(w, 'const temps=', '\n')); p.append(entre(w, 'const caps=', '\n/* le sol de'))
sol = entre(w, 'const PS=58,texArene=', '\ntexArene.anisotropy')
sol = change(sol, 'const PS=58,texArene=toile((2*W+8)*PS|0,(2*H+8)*PS|0,', "/* le sol peint de Kayou : dalles au bord, cercle gravé si on veut. l et h : taille en unités */\nfunction solPeint(l=48,h_=30,{cercle=true,couleur='#f3dcae',PS=Math.min(58,4096/l)}={}){const tex=toile(l*PS|0,h_*PS|0,")
sol = change(sol, '/* cercle gravé */', 'if(cercle){'); sol = change(sol, '/* fissures à deux tons', '}/* fissures à deux tons')
p.append(sol.rstrip(';') + ";tex.anisotropy=8;const q=new T.Mesh(new T.PlaneGeometry(l,h_),matiere({map:tex,color:couleur},7));q.rotation.x=-Math.PI/2;q.receiveShadow=true;return q}")
p.append(entre(w, "const GRES=", '\n(()=>{const l=[];murDalles'))
p.append(entre(w, 'const flammes=', '\n/* les grottes'))
p.append("function vitFlammes(){" + entre(w, 'flammes.forEach((f,i)', 'gr.forEach') + '}')
p.append(entre(w, 'const cotele=', '\nfunction planteDecor'))
p.append(entre(d, 'const SAISONS=', '\n/* les ordi'))
# les effets, à créer pour une scène
fx = e + '\n' + entre(w, 'const NP=420', '\nfunction vitGrains') + '\n'
fx = change(fx, "SAISONS[saison.i].neige?'#ffffff':", '')
p.append(lire('terrain.js'))
p.append("/* les effets, liés à une scène : const fx=K.effets(scene); fx.boum(x,z,2); fx.vit(dt) à chaque image. fx.secousse : tremblement de caméra à lire et à appliquer */\nfunction creeEffets(scene){let secousse=0;const c_=new T.Color(),obj=new T.Object3D();\n" + fx +
  "function vit(dt){vitEffets(dt);secousse=Math.max(0,secousse-dt*1.3);" + entre(w, 'gr.forEach((g,i)', '}\n\n/* caméra') + "}\nreturn{effet,arcCoup,etoile,onde,eclairCiel,boum,sillage,eclate,poussiere,vit,vide:videEffets,sol(o){solVif=creeSol(scene,o);return solVif},get secousse(){return secousse},set secousse(v){secousse=v}}}")
p.append(entre(j, 'function animeDanse', 'function vitObjets')); p.append(entre(j, 'const elan=', '; //') + ';')
p.append((ici / 'suite.js').read_text('utf-8')); p.append((ici / 'paysage.js').read_text('utf-8'))
sorties = """T,matiere,toon,detail,MAT,TRAIT,TRAIT_FIN,TRAIT_GROS,contour,lueur,GENRES,G,M,soude,pose,lisse,plat,secoue,boule,tube,cone,boite,pilule,pic,tour,boyau,meche,dalle,caillasse,mesa,toile,bruitR,nuance,melange,hasard,pioche,borne,ecartAngle,
jambes:v=>{JAMBES=v},objet,FORMES,SKINS,PEAUX_BETE,texSlip,bonhomme,joue,POSES,pantin:creePantin,bete,bipede,patteDe,oeil,cuit,instances,avecFinesse:(f,g)=>{const a=FIN;FIN=f;try{return g()}finally{FIN=a}},
herbe:herbe_,agave,buisson,fleurs,cactus,crane,rocher,pilier,touffeHerbe,torche,ombreSol,murDalles,solPeint,texSol,neigeSur,neige:q=>{q=Math.max(.001,q);for(const m of caps){const e=m.userData.e;m.visible=q>.04;m.scale.set(e[0]*q,e[1]*q,e[2]*q)}},matHerbe,matNeige,GRES,DESSUS,TOITS,TONS,VERTS,BOIS,BOIS2,OS,LIEN,SILEX,SILEX2,CORDE,FER,FER2,SAISONS,
SYMBOLES,JOUEURS,traceSymbole,pastille,anneau,effets:creeEffets,monde,temps,paysage,creeSol,ombresNuages:creeOmbresNuages"""
js = "/* KAYOU3D : les matières, les personnages, les bêtes, le décor et la lumière de Kayou, pour les autres jeux.\n   Fabriqué par atelier/assembler.py : ne pas modifier ici. Se charge après three.js et ne crée qu'un seul nom global, Kayou3D. Mode d'emploi : LISEZMOI.md */\nconst Kayou3D=(()=>{'use strict';\nconst T=THREE;\n" + '\n'.join(p) + "\nreturn{" + sorties + "}})();\n"
(commun / 'kayou3d.js').write_text(js, 'utf-8')
# three.js : version 0.188 complète, faite avec esbuild (celle de Kayou est réduite à ce que Kayou utilise)
pol = commun / 'polices'; pol.mkdir(exist_ok=True)
css = (ici / 'style.css').read_text('utf-8')
for n in ('titre', 'texte'):
    b = (kayou / f'{n}.woff2').read_bytes(); (pol / f'{n}.woff2').write_bytes(b)
    css = css.replace(f'@@{n}@@', 'data:font/woff2;base64,' + base64.b64encode(b).decode())
(commun / 'style.css').write_text(css, 'utf-8')
print(len(js) // 1024, 'Ko')
