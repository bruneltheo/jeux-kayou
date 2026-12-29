# Cache-cache : audit, tour 2 (version de 2 h 32 UTC)

Quatre experts. **Aucun blocage dans le jeu** : 630 manches de moteur, parties complètes à 2, 4 et 8, plus de 2 200 actions au hasard sans erreur. Robots et manettes simulées, pas de carte graphique, aucun humain. La régression grave du stick est dans la couche commune : voir `manettes-commune-tour2.md`.

## À corriger, par ordre d'utilité

1. **Fluidité en 1920×1080** : 36 images par seconde contre 53 avant la refonte (ville, 4 robots, sans carte graphique) ; 59 contre 60 en 1280×720. [testé] La foule coûte environ 19 ms sur 30. Dans `boucle`, si la moyenne dépasse 22 ms pendant 2 s, plafonner la toile à 1280 px dans `cadrer`, et remonter si tout redevient fluide. Mettre en cache le dessin du chasseur (`modeler`, 2,4 ms par image).
2. **Le chasseur robot est prévenu à l'instant où un élément est validé**, alors que les humains attendent 4 à 7 s. [testé] Dans `soupconner`, multiplier la probabilité par 0,4 si `s.immobile`, si l'arme n'est pas de type `tir` et s'il y a 3 cachés ou moins. À 4 joueurs, il trouve alors 53 à 66 % des cachés selon l'arme, au lieu de 78 à 88 ; l'arbalète reste à 52. Ne rien changer à 8.
3. **L'avertissement de son recouvre l'aide des boutons** sur décor et arme. [testé] Le mettre en haut au centre sur les menus, et au-dessus des boutons Son et Pause en manche (`style.css:122`).
4. **Les premiers plans cachent des joueurs** : plus de la moitié du corps sur 3 à 5 % du terrain (espace, ferme, mer, Far West, zoo). [testé] Silhouettes des coins sous y = 960, ou à 35 % d'opacité quand un personnage est derrière (`rendu.js:121`).
5. **La musique couvre les sons utiles** : −22 à −26 dB au maximum, contre −32 à −36 pour cri, tir, élément et tic. [testé] Musique −6 dB, cri, tir et tic +8 dB.
6. **Une erreur qui se répète fige l'image sans message.** [testé en la provoquant ; une erreur isolée est bien absorbée] Après 30 erreurs de suite, message et retour au salon.
7. **L'élément doré est presque un aveu** pour un chasseur qui le surveille : 1,5 personnage immobile dans le cercle à la validation, joueur compris. [testé] Essayer 8 s d'affichage par cycle de 25 s, et 35 % des passants proches attirés. [non testé]
8. **À-coup de 0,3 à 0,45 s au lancement d'une manche.** [testé] Peindre le fond pendant le choix des looks (`peindreFond`).
9. **Podium avec 6 ex æquo ou plus** : le titre recouvre un nom. [testé] Au-delà de 3, « Égalité à 6 ! ».

## Finition
- `m.doreVisible` : ajouter `!p.mort`. Durée du salon : compter les 3,4 s « yeux fermés ».
- Look choisi par 5 cachés ou plus : 5 à 7 exemplaires contre 3 ou 4. Monter 2 ou 3 looks de passants au même nombre.
- Page masquée puis `kayou:pause` : la boîte du jeu reste visible. La cacher si la pause devient muette.
- Filtre de double-clic : ajouter `salon`.
- Noms des looks et règles encore à 16 px en 1280×720 : viser 20.
- « garde les yeux fermés : 9 » passe à la ligne et cache la foule du haut.
- Aide du clavier 2 : citer « . » avant « Maj droite ». Salon : dire que L et R gardés une seconde réunissent deux Joy-Con.
- Bords des panneaux en escalier, nets dans les deux autres jeux. La Sirène n'a pas de queue.

## Trois gains visuels
1. Morts des passants 1,5 fois plus grandes, texte à 50 px, anneau d'impact. C'est une demande directe de Théo.
2. Décors qui bougent : feu, fontaine, herbes, volcan.
3. Têtes un peu plus grosses et yeux plus francs, comme dans l'esquive.

## Points du tour 1
- **Corrigés** : looks repérables (91 → 33 % au plus à 4 joueurs, le niveau du hasard), morts multiples annoncées, « ouvre les yeux », bandeau pour les humains, foule rasée à 8 (73 → 23 %), fuite qui trahit, durée à 8 (19 min au pire), double-clic, tir en vol, L + R, curseurs, cercles des éléments, aide des boutons, vibration au départ.
- **Partiels** : courir contre se cacher, arbalète contre les autres armes, avertissement de son, musique, tics, textes de loin, égalité au podium.
- **Look de départ au hasard** : non revérifié.

## Non testé
Vraies manettes, écoute humaine, carte graphique, Firefox, Safari, vraie page Claude.
