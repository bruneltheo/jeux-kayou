#!/usr/bin/env python3
"""Assemble src/ et les éléments communs de la plateforme (three.js, kayou3d.js, style.css) en un seul fichier cro-macons.html."""
import pathlib
ici = pathlib.Path(__file__).resolve().parent
commun = next(p for p in (ici.parent / 'plateforme/commun', pathlib.Path('/mnt/project-files/plateforme/commun')) if p.exists())
lire = lambda p: p.read_text('utf-8')
FICHIERS = ['manettes', 'entrees', 'carte', 'partie', 'robots', 'formes', 'terrains', 'rendu', 'sons', 'principal']
# Tout le jeu vit dans une seule fonction : la page n'expose que window.CroMacons, plus THREE et Kayou3D.
balise = lambda t: '<script>\n' + t.replace('</script', '<\\/script') + '\n</script>'
scripts = '\n'.join([balise(lire(commun / 'three.js')), balise(lire(commun / 'kayou3d.js')),
                     balise('(function () {\nconst JEU = {};\n' + '\n'.join(lire(ici / 'src' / (n + '.js')) for n in FICHIERS) + '})();')])
page = lire(ici / 'src' / 'modele.html').replace('@@STYLE@@', lire(commun / 'style.css')).replace('@@SCRIPTS@@', scripts)
(ici / 'cro-macons.html').write_text(page, 'utf-8')
print(len(page) // 1024, 'Ko')
