#!/bin/sh
# Copie les sources de travail dans le dossier du projet. S'arrête si un autre fil y a modifié un fichier depuis la dernière fois.
cd "$(dirname "$0")/.." && D=/mnt/project-files/plateforme && T=.depot || exit 1
[ -d $T ] && { diff -rq -x images $T/src "$D/src" || { echo "modifié ailleurs : reprendre ces changements, puis effacer $T"; exit 1; }; }
cp -r src tests outils construire.py protocole.md "$D"/ && cp src/js/manettes.js "$D"/commun/ && mkdir -p $T/src && cp -r src $T/ && echo dépose
