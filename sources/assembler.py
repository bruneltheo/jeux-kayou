#!/usr/bin/env python3
"""Fabrique tout le site depuis les sources, en une commande.
Usage : python3 sources/assembler.py            assemble les 8 jeux puis plateforme/site/
        python3 sources/assembler.py --publier  et met le résultat à la racine de ce dépôt (reste à enregistrer et pousser)"""
import pathlib, subprocess, sys
ici = pathlib.Path(__file__).resolve().parent
JEUX = {'esquive': 'build.py', 'cro-macons': 'construire.py', 'chateau-magnon': 'build.py', 'ptero-squad': 'construire.py', 'speed-dino': 'build.py', 'cro-paumes': 'build.py'}  # Cache Kayou et Kayou sont réunis par la plateforme
lance = lambda dossier, *c: subprocess.run([sys.executable, *map(str, c)], cwd=dossier, check=True)
for jeu, script in JEUX.items(): print(jeu, end=' : ', flush=True); lance(ici / jeu, script)
lance(ici / 'plateforme', 'construire.py', ici)
if '--publier' in sys.argv: lance(ici, 'telephone/publier.py', ici / 'plateforme/site', ici.parent)
