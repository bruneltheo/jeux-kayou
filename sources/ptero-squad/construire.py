#!/usr/bin/env python3
"""Assemble Ptéro-Squad en une seule page : python3 construire.py"""
import base64, pathlib
ici = pathlib.Path(__file__).resolve().parent
# three.js, kayou3d.js et les polices viennent des éléments communs de la plateforme (copie dans commun/)
commun = lambda n: (ici / 'commun' / n).read_text('utf-8').replace('</script', '<\\/script')
police = lambda n: base64.b64encode((ici / 'commun' / n).read_bytes()).decode()
js = '\n'.join((ici / 'src' / f).read_text('utf-8') for f in ['manettes.js', 'monde.js', 'battle.js', 'outils.js', 'modeles.js', 'decors.js', 'scene3.js', 'son.js', 'main.js'])
page = '''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ptéro-Squad</title>
<meta name="claude:search" content="Jeu de tir volant en 3D à plusieurs, dans le style de Kayou, sur un seul écran d'ordinateur. Des hommes et femmes des cavernes montent des ptérodactyles et traversent six époques, de la préhistoire à l'espace, avec un chef à battre à chaque fois. Entraide ou coups bas, jusqu'à huit joueurs, manettes ou clavier. Shoot them up, avion, party game.">
<style>
@font-face{font-family:Titre;src:url(data:font/woff2;base64,%s) format("woff2")}
@font-face{font-family:Texte;font-weight:800;src:url(data:font/woff2;base64,%s) format("woff2")}
html,body{margin:0;height:100%%;overflow:hidden;background:#2A1710}canvas{position:fixed;display:block;touch-action:none}#jeu{inset:0;width:100vw;height:100vh}
</style></head><body><canvas id="vue" aria-hidden="true"></canvas><canvas id="jeu" aria-label="Ptéro-Squad, jeu de tir volant à plusieurs"></canvas>
<script>
%s
</script><script>
%s
</script><script>
%s
</script></body></html>
''' % (police('titre.woff2'), police('texte.woff2'), commun('three.js'), commun('kayou3d.js'), js)
(ici / 'ptero-squad.html').write_text(page, 'utf-8'); print(len(page) // 1024, 'Ko')
