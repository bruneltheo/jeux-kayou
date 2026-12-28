# Assemble le jeu en une seule page. À lancer depuis ce dossier : python3 build.py
import pathlib
C = next(p for p in (pathlib.Path('../plateforme/commun'), pathlib.Path('/mnt/project-files/plateforme/commun')) if p.exists())
lire = lambda p: pathlib.Path(p).read_text('utf-8')
polices = '\n'.join(l for l in lire(C / 'style.css').split('\n') if l.startswith('@font-face'))
J = lambda l: '\n'.join(l)
page = f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Speed Dino</title><meta name="claude:search" content="Speed Dino, jeu de course de dinosaures en 3D vu du dessus, de 1 à 8 joueurs, en solo ou en équipes, avec des ordis. On choisit son dino selon sa vitesse, son accélération, sa maniabilité et sa force, puis on se bouscule sur quatre circuits. Se joue à la manette, au Joy-Con ou au clavier. Jeu de kart, course, party game préhistorique.">
<style>
{polices}
html,body{{margin:0;height:100%;overflow:hidden;background:#2a1710}}canvas{{display:block;touch-action:none}}#scene{{position:fixed}}#jeu{{position:fixed;inset:0;width:100vw;height:100vh}}
</style></head><body><canvas id="scene" aria-hidden="true"></canvas><canvas id="jeu" aria-label="Speed Dino, course de dinosaures vue du dessus"></canvas>
<script>
{J(lire(C / f) for f in ['three.js', 'kayou3d.js'])}
</script>
<script>
{J(lire('src/' + f) for f in ['manettes.js', 'circuits.js', 'course.js', 'releve.js', 'dessin.js', 'dinos3d.js', 'modeles.js', 'habillage.js', 'scene.js', 'sons.js', 'son.js', 'main.js'])}
</script></body></html>'''
pathlib.Path('speed-dino.html').write_text(page, 'utf-8'); print(len(page) // 1024, 'Ko')

# La page du téléphone : le même jeu vu de derrière son dino, avec les commandes au pouce
tel = f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"><title>Speed Dino, téléphone</title><meta name="robots" content="noindex">
<style>
{polices}
{lire('src/telephone.css')}
</style></head><body>
{lire('src/telephone.html')}
<script>
{J(lire(C / f) for f in ['three.js', 'kayou3d.js'])}
</script>
<script>
{J(lire('src/' + f) for f in ['circuits.js', 'course.js', 'releve.js', 'dessin.js', 'dinos3d.js', 'modeles.js', 'habillage.js', 'scene.js', 'telephone.js'])}
</script></body></html>'''
pathlib.Path('telephone.html').write_text(tel, 'utf-8'); print(len(tel) // 1024, 'Ko pour le téléphone')
