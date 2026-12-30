# Brancher un jeu dans la plateforme Jeux Kayou

Un jeu est une page HTML autonome, chargée dans une iframe de même origine. Il doit rester jouable seul.

## Ce que la plateforme fait à la place du jeu
- **Manettes.** Elle seule lit les vraies manettes. Le jeu appelle `navigator.getGamepads()` comme d'habitude, mais reçoit une manette « standard » propre par joueur, au numéro de sa place : J3 est toujours `pad:2`. Joy-Con recoupés, manettes réglées à la main et débranchements sont déjà traités. Boutons envoyés : 0 action, 1 second, 5 tiers, axes 0 et 1.
- **Clavier.** Les touches arrivent au jeu normalement, sources `clavier:1` à `clavier:4`. Échap est gardé par la plateforme.
- **Pause.** Le bouton pause n'arrive jamais au jeu. La plateforme envoie `kayou:pause`, affiche son propre écran, puis `kayou:reprendre`. Le jeu doit se figer, son compris.
- **Gel.** Quand la plateforme est en pause, `requestAnimationFrame` ne rappelle plus le jeu.
- **Boutons du jeu.** Sous la plateforme, masquer les boutons Son, Plein écran, Pause, Rejouer et Accueil du jeu, et laisser libres les 270 px du bas (base 900) sur l'écran de résultats.
- **Plein écran.** `requestFullscreen` est renvoyé vers la plateforme.
- **Fin.** Après `kayou:fin`, le jeu garde son écran de résultats, et la plateforme affiche par-dessus « Rejouer, Changer de jeu ». Le jeu ne reçoit plus de boutons.

## Messages (postMessage)
Reçus par le jeu :
- `kayou:demarrer` `{ mode, nbEquipes, joueurs, ordis, robots, options, son }`. Peut arriver plusieurs fois (rejouer). Voir « Solo ou équipes ».
  - `joueurs` : `[{ nom, couleur, symbole, tete, source, equipe }]`, dans l'ordre des places. `tete` (0 à 7) est le personnage choisi au feu de camp. Dans l'ordre : Zozo, Joe, Théo, Semos, Mamie Silex, Tronik, Banana, Rexy, dessinés par `commun/kayou3d.js`.
  - `ordis` : `[{ nom, couleur, symbole, tete, equipe }]`, un par ordi à ajouter. Même forme qu'un joueur, sans `source`.
  - `robots` : égal à `ordis.length`, gardé pour les versions d'avant.
  - `options` : les réglages propres au jeu, `{ id: valeur }`, choisis sur la fiche (voir « Réglages d'un jeu »). `courses` est aussi répété à la racine pour l'esquive.
- `kayou:pause`, `kayou:reprendre`, `kayou:arreter`
- `kayou:remplacer` `{ joueur, robot }` : le joueur n'a plus de manette, un robot prend sa place (`robot: true`), ou il revient (`robot: false`). `joueur` : numéro dans la liste reçue.
- `kayou:son` `{ coupe: true|false }` : couper ou remettre le son.

Envoyés par le jeu :
- `kayou:pret` `{ jeu }` au chargement
- `kayou:pause`, `kayou:reprise`, `kayou:quitte`
- `kayou:erreur` : une seconde et demie sans réussir une image. La plateforme met en pause et propose de recommencer. `hote.js` l’envoie pour toute erreur que le jeu laisse passer ; un jeu qui attrape ses erreurs doit l’envoyer lui-même.
- `kayou:fin` `{ classement: [{ rang, joueur, nom, score, robot, equipe? }], gagne?, etoiles? }`
  - `joueur` : numéro dans la liste `joueurs` reçue (0 pour le premier). Un ordi a `robot: true`.
  - En équipes : une ligne par personne, `equipe` rempli partout, et le même `rang` pour toute l'équipe (1 pour la gagnante, 2 pour la suivante). En solo : `equipe` absent ou `null`, et un rang par personne. Les ex æquo ont le même `rang`.

Vérifier `e.source === window.parent` avant de lire un message.

## Solo ou équipes
La plateforme fait choisir le mode et la répartition avant la partie. Le jeu applique, sans redemander ni rééquilibrer.

| `mode` | Sens | `nbEquipes` | `equipe` de chacun |
|---|---|---|---|
| `solo` | Chacun pour soi, ordis compris | nombre de participants | son numéro : joueurs d'abord, puis ordis (0, 1, 2…) |
| `equipes` | 2 à 4 équipes, chacune avec au moins une personne | nombre d'équipes | 0 à 3 |
| `ensemble` | Tous dans le même camp contre le jeu | 1 | 0 |

- Les équipes sont numérotées sans trou : si `nbEquipes` vaut 2, seuls 0 et 1 existent. Leurs tailles peuvent être inégales, par exemple 1 contre 3 : c'est un choix des joueurs.
- `equipe` est toujours un entier. En `solo` il peut dépasser 3 : ne pas s'en servir pour la couleur d'équipe, prendre `couleur` et `symbole` de la personne.
- Couleurs d'équipe : 0 Rouges `#f0382b`, 1 Bleus `#3f7bff`, 2 Jaunes `#ffc91f`, 3 Violets `#a05aff`.
- Le symbole du joueur reste visible en équipe, car sa couleur personnelle peut être celle d'une autre équipe.
- `kayou:remplacer` ne change jamais l'équipe.
- Sans `mode` dans le message, garder le comportement d'avant.
- Un jeu joué seul, hors plateforme, propose les mêmes choix dans son propre salon.

## Réglages d'un jeu
Chaque jeu déclare dans `src/js/catalogue.js` ses modes possibles et ses réglages ; la fiche les affiche. Le fil du jeu donne à la plateforme : les modes acceptés, celui par défaut, le nombre de joueurs maximum, les réglages (identifiant, nom, valeurs, défaut), et les règles ou commandes qui changent.

Déjà réservé : `foule` pour la densité du cache-cache, `1` peu de monde, `2` normal, `3` beaucoup de monde, défaut `2`. Une valeur inconnue doit retomber sur le défaut.

## Couleurs et symboles
J1 #f0382b rond, J2 #3f7bff triangle, J3 #ffc91f carre, J4 #3be02c etoile, J5 #a05aff losange, J6 #ff8a1f croix, J7 #1fd6d0 lune, J8 #ff3fa8 goutte.

## Polices communes
Celles de Kayou, `Titre` et `Texte`, déjà incluses dans `commun/style.css`. Mode d'emploi du style 3D commun : `commun/LISEZMOI.md`.

## Couche manettes commune
`commun/manettes.js`. Copier ce fichier tel quel dans le jeu, sans le modifier. Seul, le jeu met `entrees.fusion = false` pendant une partie et `true` au salon : une paire de Joy-Con sert à deux joueurs par défaut, L pour l'un et R pour l'autre. Le panneau Manettes a un bouton pour les réunir ou les séparer. L et R gardés une seconde séparent une paire réunie, jamais l'inverse. Essais : `node tests/manettes.js`.

### Sticks, gâchettes et vibrations
- **Courbe.** `manettes.js` règle déjà tout : zone morte de 15 %, départ à 0 juste après, pleine vitesse à 92 % (80 % sur Switch), puis la courbe choisie par les joueurs (sticks doux, normaux ou directs). Un jeu n'ajoute ni zone morte ni courbe.
- **Manette de la plateforme.** Elle porte `kayou: 1`, `axes: [x, y, x2, y2]` déjà réglés et `brut`, les valeurs du stick avant réglage. Une page qui lit elle-même `getGamepads()` prend `axes` tel quel quand `kayou` est présent.
- **Stick droit.** `s.x2`, `s.y2` dans la couche commune. Kayou s'en sert pour viser.
- **Gâchettes.** Tenues à partir de 35 %, relâchées sous 25 %, pour ne pas trembler entre les deux.
- **Boutons changés par le joueur.** Le jeu reçoit toujours les rôles standard : si « action » est réglé sur le bouton du haut, il arrive en 0, et le bouton du bas arrive en 3.
- **Vibrations.** `entrees.vibrer(id, force, ms, faible)` : moteur lourd, puis moteur léger. Le niveau choisi par les joueurs s'applique tout seul.
- **Recommencer.** Après `kayou:demarrer`, la plateforme renvoie `kayou:remplacer` pour chaque joueur dont un ordi tenait la place.

## Tous les boutons de la manette

Par défaut un jeu ne reçoit que le stick, action, second, tiers et pause. Un jeu déclaré `signes: true` dans `catalogue.js` (Cache Kayou) reçoit chaque bouton à sa place standard (0 à 7, 10, 11), y compris une moitié de Joy-Con remise dans le bon sens. Il les lit avec `signes.js`.

## Sa propre vue sur chaque téléphone
Un jeu peut remplacer la manette tactile par une page à lui, déposée en `<jeu>/telephone.html` et servie sous `jeux/<id du jeu>-telephone.html`.
- Jeu vers plateforme : `kayou:ecran` `{ page: 'speed-dino-telephone.html' }`, au chargement ou plus tard ; `null` pour revenir à la manette normale.
- La page s'ouvre dans un cadre sur le téléphone de chaque joueur. Elle envoie `kayou:ecranPret` à `parent`. Avant cela, et pendant une pause ou un menu, la manette normale est affichée. La page reçoit `kayou:vu` `{ vu }` à chaque changement.
- Jeu vers téléphone : `kayou:versTelephone` `{ joueur, m }`, `joueur` `null` pour tous. La page reçoit `kayou:message` `{ m }`.
- Page vers jeu : `kayou:versJeu` `{ m }`. Le jeu reçoit `kayou:duTelephone` `{ joueur, m }`. Quand la page est prête ou rechargée, et à chaque départ de partie, il reçoit `m: { pret: 1 }`.
- La page rend les commandes par `kayou:manette` `{ x, y, b: [numéros des boutons tenus] }`, pause 9. Tout est relâché si elle est cachée.
- Moins de 1 Ko par message, 20 par seconde au plus. Un message peut se perdre, jamais arriver dans le désordre : envoyer l'état complet. Par le relais de secours, seul le dernier message passe, 8 fois par seconde.
- `joueur` est le numéro dans la liste reçue par `kayou:demarrer`.

### La vue sous la manette (FPS ou d'en haut)
`kayou:ecran` `{ page, manette: true }` : la page ne dessine que la vue, et la manette du joueur est posée par-dessus, transparente. La page remplit son cadre, toujours couché, sans se tourner elle-même, et ne reçoit pas les doigts.
- Reçus par la page, une première fois dès `kayou:ecranPret` : `kayou:vue` `{ vue: 'fps' | 'haut' }` et `kayou:cap` `{ cap, pente }` en radians. `cap` 0 regarde vers le haut de la carte (y négatif) et augmente dans le sens des aiguilles d'une montre.
- En FPS, glisser à droite (même en gardant le gros bouton) ou le stick droit tourne la tête. Le stick part déjà tourné selon `cap` : le jeu reçoit un stick normal. La manette porte `cap` (`navigator.getGamepads()[n].cap`), absent hors FPS.
- `kayou:regarde` `{ cap }` : la page fixe le regard. `kayou:noms` `{ noms: { 0: 'Taper', 10: 'Carte' } }` : les boutons montrés et leur nom ; sans ce message, ceux du catalogue. Pour un bouton en plus dans un jeu à trois boutons, prendre 10 ou 11 : 2 à 7 valent aussi action, second ou tiers. `kayou:doigts` `{ page: true }` cache la manette et donne l'écran à la page ; `false` le reprend.
- Laissés libres : le quart haut gauche, le haut au milieu et le centre.
- Places calculées par `telephone-plan.js`. Essais : `node telephone/essai/plan.js`, puis `node telephone/essai/modeles.js plateforme/src [dossier de captures]`.

## Mettre en ligne
Le site est https://bruneltheo.github.io/jeux-kayou/, servi par la branche `gh-pages` du dépôt `bruneltheo/jeux-kayou`. `python3 telephone/publier.py plateforme/site <copie du dépôt>`, puis enregistrer et pousser sur `main` et `gh-pages`.

## Assembler
`python3 construire.py <dossier des jeux>` écrit `site/`. Un jeu de la liste `PROPRES` (Kayou) garde sa propre lecture des manettes. `FIGES=<dossier>` reprend tels quels les jeux déjà assemblés qui s'y trouvent.

## La vue du jeu dessinée par le téléphone

L'ordinateur n'envoie aucune image : à trois téléphones, une vidéo par joueur le faisait planter. Chaque téléphone ouvre la page du jeu elle-même (`jeux/<jeu>.html`), sans la faire tourner, reçoit une copie de la partie vingt fois par seconde (seulement ce qui a changé) et dessine la vue de son joueur, sous la manette.

```js
if (window.KayouJeu && KayouJeu.miroir) KayouJeu.miroir({
  classes: { Partie },          // classes à redonner aux objets copiés
  sans: ['evts'],               // champs jamais envoyés ; fige: ['carte'] : champs lus une seule fois ; lisse: ['x', 't'] : nombres qui glissent entre deux messages
  rail: true,                   // jeu qui avance tout seul : le stick ne tourne pas avec le regard, et la seconde vue est « Côté »
  prendre: () => partie ? [partie, extra] : null,   // sur l'ordinateur : ce qu'on copie ; null hors partie (le téléphone redevient une simple manette)
  monde: () => w,               // sur le téléphone : la scène ({ rendu, scene, soleil, regle }) ; son w.dessine() est remplacé
  dessiner([p, extra], dt) {},  // sur le téléphone : met la scène à jour, puis appelle w.dessine()
  vueDe: (v, p, extra) => ({ rendu, scene, camera, apres, vie, couleur }),   // v : { joueur, vue: 'fps' ou 'haut', cap, pente } ; vie (0 à 1) et couleur : jauge facultative
});
```

- `KayouJeu.placer` et `KayouJeu.suivre` posent la caméra ; `KayouJeu.regarder(joueur, cap)`, sur l'ordinateur, tourne le regard d'un joueur ; `KayouJeu.telephone` est vrai sur le téléphone.
- Fichiers : `copie.js` (la copie), `vue-telephone.js` (la page sur le téléphone), `hote.js` (l'envoi). Kayou a le sien : `kayou/telephone.js`.
- Il faut la liaison directe : par le relais de secours, le téléphone reste une manette et le dit.
- Un téléphone lent rend l'image moins nette, puis enlève contours et ombres.
- Essais : `telephone/essai/copie.js`, et `telephone/essai/vue-jeu.js <site> <jeu> <téléphones>`.
