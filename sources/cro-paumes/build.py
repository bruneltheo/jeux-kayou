# Assemble le jeu en une seule page. À lancer depuis ce dossier : python3 build.py
import pathlib
C = next(p for p in (pathlib.Path('../plateforme/commun'), pathlib.Path('/mnt/project-files/plateforme/commun')) if p.exists())
lire = lambda p: pathlib.Path(p).read_text('utf-8')
polices = '\n'.join(l for l in lire(C / 'style.css').split('\n') if l.startswith('@font-face'))
page = f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Cro-Paumés</title><meta name="description" content="Survie de nuit en forêt pour 1 à 8 hommes des cavernes : une seule carte, des armes à trouver, des dinos à éviter, un village à rejoindre avant l’aube.">
<style>
{polices}
html,body{{margin:0;height:100%;overflow:hidden;background:#0b1020}}canvas{{display:block;touch-action:none}}#scene{{position:fixed}}#jeu{{position:fixed;inset:0;width:100vw;height:100vh}}
</style></head><body><canvas id="scene" aria-hidden="true"></canvas><canvas id="jeu" aria-label="Cro-Paumés, survie de nuit en forêt vue du dessus"></canvas>
<script>
{chr(10).join(lire(C / f) for f in ['three.js', 'kayou3d.js'])}
</script>
<script>
{chr(10).join(lire('src/' + f) for f in ['manettes.js', 'carte.js', 'partie.js', 'dessin.js', 'dinos3d.js', 'modeles.js', 'scene.js', 'sons.js', 'son.js', 'main.js'])}
</script></body></html>'''
pathlib.Path('cro-paumes.html').write_text(page, 'utf-8'); print(len(page) // 1024, 'Ko')

# La page du téléphone : la forêt vue par les yeux de son joueur, et la carte de celui qui la porte. La manette est à la plateforme
tel = f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"><title>Cro-Paumés, téléphone</title><meta name="robots" content="noindex">
<style>
{polices}
{lire('src/telephone.css')}
</style></head><body>
{lire('src/telephone.html')}
<script>
{chr(10).join(lire(C / f) for f in ['three.js', 'kayou3d.js'])}
</script>
<script>
{chr(10).join(lire('src/' + f) for f in ['carte.js', 'partie.js', 'dessin.js', 'dinos3d.js', 'modeles.js', 'scene.js', 'telephone.js'])}
</script></body></html>'''
pathlib.Path('telephone.html').write_text(tel, 'utf-8'); print(len(tel) // 1024, 'Ko pour le téléphone')
