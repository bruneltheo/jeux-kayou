# Ptéro-Squad : brancher le jeu dans la plateforme

Page autonome : `ptero-squad/ptero-squad.html` (sources dans `src/`, assemblage par `python3 construire.py`). Identifiant : `ptero-squad`.

- **Joueurs** : 1 à 8. **Durée** : 3 à 7 minutes.
- **Modes** : `ensemble` (défaut), `equipes` de 2 à 4, `solo`. En Battle, `ensemble` est joué chacun pour soi.
- **Réglages** (une valeur inconnue retombe sur le défaut) :
  - `jeu` (nom « Jeu ») : `parcours` « Parcours » (défaut), `battle` « Battle ».
  - `battle` (nom « Battle ») : `3` « 3 manches gagnées » (défaut), `5` « 5 manches gagnées », `chrono` « 2 minutes ». Ne sert qu'en Battle.
  - `voyage` (nom « Voyage ») : `court` « 4 époques » (environ 4 min), `normal` « 6 époques » (défaut, environ 6 min). Ne sert qu'en Parcours.
  - `defi` (nom « Difficulté ») : `tranquille`, `normal` (défaut), `costaud`. En Battle, il règle les robots.
  - `vue` (nom « Vue ») : `auto` « automatique » (nouveau défaut : Parcours de côté, Battle du haut), `cote`, `haut`.
- **Ordis conseillés** : `max(0, 4 - n)`. En Battle sans ordi et à un seul joueur, le jeu ajoute un robot.
- **Accroche** : « Choisis ton ptéro : en route ou en guerre »
- **Écran de choix** : après `kayou:demarrer`, chacun choisit son ptéro (gauche et droite, `action` valide, `second` annule, 40 s au plus). `options.choix: 'non'` le saute, pour les essais.

Règles courtes :
1. Choisis ton ptéro : chacun a son tir, sa vitesse, sa vie et son super.
2. Parcours : traversez les époques et battez leurs chefs. Entre deux époques, vole dans une porte pour gagner un pouvoir.
3. Battle : chacun part de son coin et tire sur les autres. Le dernier en vol gagne la manche.

Commandes : `action` Tirer (garde appuyé) ; `second` Coup d'aile, pousse et renvoie les tirs ; `tiers` Attraper puis lancer, ou SUPER quand la jauge est pleine ; `tiers` puis `second` Donner un gigot à l'ami porté.
Clavier : touches communes, sans changement.

Version 2 (26 décembre) : tout le dessin est en 3D, avec `commun/three.js` et `commun/kayou3d.js` déjà inclus dans la page. Règles, modes, réglages, commandes et messages sont les mêmes qu'avant. La version 2D est gardée dans `ancien-v1-2d/`. Manettes : version commune du 26 décembre 17:48.

Version 3 (26 décembre) : difficulté relevée et bagarre entre pilotes. Identifiants, réglages, commandes et messages inchangés.
- `tranquille` reste abordable ; `normal` et `costaud` sont nettement plus durs (tirs plus nombreux, plus rapides et mieux visés, vagues doublées, chefs déchaînés sous la moitié de leur vie).
- Tirer sur un autre pilote le ralentit, dans tous les modes, sans jamais lui coûter de gigot. Rival : 1,6 s, repoussé, puis protégé 2,6 s. Ami : 0,7 s, puis protégé 3,5 s.
- Pousser : coup d'aile et lancer plus forts, choc en rentrant dedans, carambolages, rebond sur les bords, corne de mammouth (objet), +30 points si le rival poussé se fait toucher.
- `ensemble` : un œuf que personne ne couve à temps coûte un nid.

Version 4 (26 décembre) : choix de la vue. Réglage `vue` (nom « Vue ») : `cote` « de côté » (défaut), `haut` « du haut ». Une valeur inconnue retombe sur `cote`. On peut aussi en changer pendant la partie, dans le menu pause du jeu.
- Vue du haut : mêmes commandes, modes, boss et difficulté. Les engins au sol arrivent sur deux pistes, en haut et en bas de l'écran, les dangers viennent des deux bords, et plus rien ne tombe vers le bas.
- `test/haut.js` (captures), `test/voyage.js haut`, `test/sim.js 6 haut`, `test/vues.js 0,1 haut`.

Version 5 (28 décembre) : Parcours deux fois plus court, mode Battle, choix du ptéro. La version 4 est gardée dans `ancien-v4-voyage-long/`. Règles du Battle dans `src/battle.js`.
- En Battle, `score` vaut les manches gagnées (ou les KO en `chrono`), et `etoiles` vaut 0.

Fin : `kayou:fin` avec `classement`, `gagne` et `etoiles` (0 à 3). En équipes, le rang suit la moyenne des points par pilote. Les 270 px du bas restent libres.
Essais : `test/battle.js` (durée et équilibre du Battle), `test/equilibre.js` (réglage des forces), `test/ptero.js` (équilibre en Parcours), `test/ecrans.js` (captures des nouveautés), `node test/iframe.js` (protocole, manettes, clavier), `test/bagarre.js` (tirs et poussées entre pilotes), `test/coups.js` (captures), `test/sim.js` et `test/humain.js` (durée et équilibre), `test/vues.js` (captures), `test/perf.js` (poids d'une image), `test/voyage.js` (parties entières de 1 à 8), `test/galerie.js` (planches des modèles).
