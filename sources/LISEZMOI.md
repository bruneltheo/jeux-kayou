# Sources de Jeux Kayou

Le site publié est à la racine du dépôt. Il est fabriqué à partir de ce dossier.

- `python3 sources/assembler.py` assemble les 8 jeux et la plateforme dans `sources/plateforme/site/`.
- `python3 sources/assembler.py --publier` met en plus le résultat à la racine, prêt à enregistrer.

Ne pas modifier à la main les fichiers de la racine : la prochaine publication les remplace.

| Dossier | Contenu |
|---|---|
| `plateforme/` | Le lanceur, la couche manettes, le socle 3D (`commun/`), les essais. Lire `protocole.md` d'abord |
| `cache-cache/` `chateau-magnon/` `cro-macons/` `cro-paumes/` `esquive/` `kayou/` `ptero-squad/` `speed-dino/` | Un jeu par dossier. `esquive` est Dino-squive |
| `telephone/` | Publication du site, essais des téléphones |
| `audits/` | Les audits, dont celui du 28 décembre 2026 |
