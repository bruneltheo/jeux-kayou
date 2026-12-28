/* LES MATIÈRES : une seule matière 3D, qui change selon le « genre » de chaque morceau.
   0 lisse, 1 roche, 2 peau, 3 poils et fourrure, 4 bois, 5 pierre taillée, 6 os, 7 sable. Le détail est calculé sur la carte graphique, sans image. */
const T=THREE;
const DETAIL=.42, detail={value:DETAIL}, BRUIT_GLSL=`
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.15;}
`;
function matiere(o={},fixe=null){const m=new T.MeshStandardMaterial({roughness:.86,metalness:0,...o});m.onBeforeCompile=s=>{s.uniforms.uDetail=detail;
    s.vertexShader=(fixe===null?'attribute float genre;attribute vec3 lisse;attribute vec2 fil;':'')+'varying float vG;varying vec3 vPo;varying vec3 vNo;varying vec3 vLi;varying vec2 vFi;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ${fixe===null?'vG=genre;vPo=position;vNo=normal;vLi=lisse;vFi=fil;':`vG=${fixe.toFixed(1)};vPo=(modelMatrix*vec4(position,1.)).xyz;vNo=normal;vLi=normal;vFi=vec2(0.);`}`);
    s.fragmentShader='uniform float uDetail;varying float vG;varying vec3 vPo;varying vec3 vNo;varying vec3 vLi;varying vec2 vFi;float hD=0.;float rD=0.;\n'+BRUIT_GLSL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(uDetail>.01){vec3 c=diffuseColor.rgb,p=vPo;float g=vG+.5;float haut=clamp(normalize(vNo).y,0.,1.);
        float arete=clamp((1.-dot(normalize(vNo),normalize(vLi+1e-5)))*1.6,0.,1.);
        if(g<1.){c*=.95+.1*n3(p*9.);}
        else if(g<2.){ /* roche : couches de grès, fissures, arêtes claires, base sombre et mousse */
          float b=fb(p*1.15),q=fb(p*3.7+11.),st=n3(vec3(p.x*.35,p.y*4.6+b*1.6,p.z*.35)),f=n3(p*vec3(1.25,.62,1.25)+b*1.5),fi=(1.-smoothstep(0.,.045,abs(f-.5)))*(1.-haut*.7);
          float gr=n3(p*17.);c*=mix(.74,1.2,b);c*=mix(1.,mix(.8,1.12,st),1.-haut);c*=.86+.28*q;c=mix(c,c*vec3(.38,.3,.3),fi*.75);c*=.93+.13*gr;
          c=mix(c,c*1.35+vec3(.07,.05,.02),arete*.6);c*=mix(.58,1.,smoothstep(-.05,1.,p.y+b*.35));c=mix(c,c*vec3(1.09,1.02,.88),haut);
          hD=q*.05+st*.03*(1.-haut)-fi*.06+gr*.008;rD=.04;}
        else if(g<3.){ /* peau */
          float a=fb(p*3.1),b=n3(p*30.),t=n3(p*7.);c=mix(c,c*vec3(1.1,.8,.72),smoothstep(.45,.8,a)*.55);c*=.94+.09*t;c*=.97+.05*b;hD=b*.0035+t*.004;rD=-.28;}
        else if(g<4.){ /* poils : des mèches dans le sens de la longueur, sombres à la racine */
          float a=n3(vec3(vFi.x*34.,vFi.y*2.4,vG*3.+p.x)),b=n3(vec3(vFi.x*78.,vFi.y*5.,p.z*2.));c*=.52+.62*a+.28*b;c*=mix(.72,1.22,vFi.y);hD=a*.02+b*.01;rD=-.2;}
        else if(g<5.){ /* bois */
          float a=n3(vec3(vFi.x*22.,vFi.y*2.6,3.)+n3(p*4.)*1.5),b=n3(vec3(vFi.x*60.,vFi.y*6.,p.x));c*=.68+.42*a+.18*b;hD=a*.014+b*.006;}
        else if(g<6.){ /* pierre taillée */
          float a=fb(p*6.),b=n3(p*26.);c*=.78+.4*a;c*=.94+.12*b;c=mix(c,c*1.4+.08,arete*.7);hD=a*.012+b*.004;rD=-.3;}
        else if(g<7.){ /* os */
          float a=fb(p*3.4),b=n3(p*vec3(24.,5.,24.));c=mix(c,c*vec3(.78,.66,.46),smoothstep(.48,.8,a)*.8);c*=.92+.13*b;hD=b*.005+a*.01;rD=-.25;}
        else{ /* sable */
          float a=fb(p*.55),b=n3(p*13.),d=n3(vec3(p.x*1.1+a*3.,0.,p.z*4.4+a*2.));c*=.88+.24*a;c*=.95+.09*b;c*=.96+.08*d;hD=d*.03+b*.007;}
        diffuseColor.rgb=mix(diffuseColor.rgb,c,uDetail);hD*=uDetail;}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rD,.3,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(uDetail>.01){vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);vec3 R1=cross(Y,normal),R2=cross(normal,X);float D=dot(X,R1);vec3 G=sign(D)*(dFdx(hD)*R1+dFdy(hD)*R2);vec3 nn=abs(D)*normal+G*(faceDirection);if(dot(nn,nn)>1e-12)normal=normalize(mix(normal,normalize(nn),.85));}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float bord=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);float gp=vG;vec3 lu=gp>1.5&&gp<2.5?vec3(.42,.13,.06):vec3(.1,.085,.06);totalEmissiveRadiance+=lu*bord*(.35+.65*diffuseColor.rgb);}`)};
  m.customProgramCacheKey=()=>'mat'+fixe;return m}
const toon=(o={})=>matiere(o,o.vertexColors?null:0);
