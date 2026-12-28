# Speed Dino : brancher le jeu dans la plateforme

Page autonome : `speed-dino/speed-dino.html` (sources dans `src/`, assemblage par `python3 build.py`). Identifiant : `speed-dino`.

- **Joueurs** : 1 à 8. **Durée** : environ 5 minutes pour la coupe complète (mesuré : 5 min 13 en 5 tours, 3 min 30 en 3 tours), plus le choix des dinos. Une seule course dure environ 1 min 15.
- **Modes** : `solo` (défaut), `equipes` de 2 à 4.
- **Réglages** (une valeur inconnue retombe sur le défaut) :
  - `circuit` (nom « Course ») : `coupe` « La coupe, 4 circuits » (défaut), `canyon`, `marais`, `volcan`, `glacier`.
  - `tours` (nom « Tours ») : `3`, `5` (défaut), `8`.
  - `niveau` (nom « Niveau des ordis ») : `facile`, `normal` (défaut), `costaud`.
  - `objets` (nom « Objets ») : `oui` (défaut), `non`.
- **Ordis conseillés** : `max(0, 4 - n)`.
- **Accroche** : « Une course de dinos vue du ciel »
- **Choix du dino** : dans le jeu, tous en même temps, après `kayou:demarrer`. Stick gauche/droite pour changer, `action` pour valider, `second` pour annuler.

Règles courtes :
1. Choisis ton dino : vitesse, accélération, maniabilité et force changent tout.
2. Croque les œufs pour avoir un objet, et sers-t'en contre les autres.
3. Un coup d'épaule vole l'objet d'un rival, ou donne de l'élan à un ami.

Commandes : stick Courir (le dino va où tu pointes) ; `action` Objet ; `second` Coup d'épaule ; `tiers` Déraper (garder en virage, lâcher pour l'élan). Un demi Joy-Con suffit. Clavier : touches communes.

Fin : `kayou:fin` avec `classement`. En équipes, le rang suit la moyenne des points par pilote. Les 270 px du bas restent libres.
Manettes : copie sans changement de `commun/manettes.js` du 26 décembre.
Essais : `node test/iframe.js` (protocole, fausses manettes, clavier), `test/sim.js 5` (équilibre), `test/equipes-fin.js` (coupe entière), `test/vues.js` et `test/decor.js` (captures), `test/galerie.js` (modèles), `test/perf.js` (poids d'une image, environ 430 000 triangles à huit).

Version 2 (28 décembre) : le téléphone montre son dino de derrière, en 3D.
- `telephone.html` : page autonome, à servir sous `jeux/speed-dino-telephone.html` (voir « Sa propre vue sur chaque téléphone » dans `plateforme/protocole.md`). Le jeu envoie `kayou:ecran` à chaque `kayou:demarrer`.
- Au téléphone : choix du dino au doigt, pouce gauche pour tourner (le dino court tout seul), boutons Objet, Épaule et Déraper, petite carte, rang, vibrations, leçons à la première course. Boutons rendus par `kayou:manette` ; le volant passe par `kayou:versJeu` `{ v }`.
- Un message perdu est rattrapé : chaque relevé est complet, la situation est redemandée si elle manque.
- Si le téléphone ne donne plus de nouvelles pendant 5 secondes, la manette normale (stick libre) reprend.
- Quand tous les joueurs ont leur téléphone, l'ordinateur montre le circuit entier. À la fin de chaque course, l'arrivée du premier est revue au ralenti (action pour passer).
- Identifiants, modes, réglages et commandes inchangés. Essais : `test/telephone.js [perte] [messages par seconde]`, `test/releve.js`, `test/perf-tel.js`.
