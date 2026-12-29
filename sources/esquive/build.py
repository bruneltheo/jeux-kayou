# éléments communs aux jeux : rendu 3D et polices de Kayou
import os
COMMUN=next(p for p in ('../plateforme/commun/','/mnt/project-files/plateforme/commun/') if os.path.isdir(p))
c=lambda p:open(COMMUN+p,encoding='utf8').read()
polices='\n'.join(l for l in c('style.css').split('\n') if l.startswith('@font-face'))
r=lambda p:open('src/'+p,encoding='utf8').read()
h='''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dino-squive</title>
<meta name="claude:search" content="Jeu d'esquive en 3D à plusieurs, sur un seul écran d'ordinateur. Des hommes et femmes des cavernes courent en équipes, sautent par-dessus des dinosaures, se baissent, s'aident ou se poussent. Trois vies chacun, jusqu'à huit joueurs, manettes ou clavier. Course sans fin, runner, party game.">
<style>
%s
html,body{margin:0;height:100%%;overflow:hidden;background:#2a1710}canvas{display:block;touch-action:none}#scene{position:fixed}#jeu{position:fixed;inset:0;width:100vw;height:100vh}
</style></head><body><canvas id="scene" aria-hidden="true"></canvas><canvas id="jeu" aria-label="Dino-squive, jeu d'esquive à plusieurs"></canvas>
<script>
%s
</script>
<script>
%s
</script></body></html>'''%(polices,'\n'.join(c(f) for f in ['three.js','kayou3d.js']),'\n'.join(r(f) for f in ['manettes.js','monde.js','haut.js','dessin.js','dinos3d.js','profondeur.js','scene3d.js','son.js','main.js']))
open('gare-au-troupeau.html','w',encoding='utf8').write(h);print(len(h))
