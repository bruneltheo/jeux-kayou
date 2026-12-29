# Couche commune manettes.js : défauts restants, tour 1

Testés avec des manettes simulées sur la première version. Le code en cause est inchangé dans la version commune. Déjà corrigés : croix hors « standard », hystérésis du stick, reprise de place par une autre manette.

1. **Réglage guidé bloqué ou décalé** (`creerReglage`), dans trois cas :
   - chapeau au repos à 1,2857 : « gauche » ne bouge que de 0,571, sous le seuil de 0,6, et les réponses suivantes se décalent ;
   - gâchettes à 0 puis à −1 au premier rapport : bloqué à l'étape 1 ;
   - chapeau au repos à 0 : « bas » n'est pas vu.
   Correction : reprendre le repos après le premier relâchement, reconnaître les 8 crans avec une tolérance de 0,1, ajouter « Passer ».
2. **Le réglage accepte l'inutilisable** : même bouton pour toutes les étapes, croix perdue si on règle au stick, écran figé si la manette est débranchée, paire de Joy-Con fusionnée en un joueur. Correction : refuser les doublons, garder la croix, annuler au débranchement, régler chaque moitié à part.
3. **Le clavier empêche d'écrire dans un champ** : « Theo de Sousa wzqsd » donne « Thzq ». Gênant si la plateforme demande des prénoms. Correction : ignorer `INPUT`, `TEXTAREA`, `SELECT` et `contentEditable`.
4. **Pas de fin de vie** : écouteurs jamais retirés, et une nouvelle instance prend un bouton tenu pour un appui neuf. Correction : une seule instance, plus `detruire()` et `purger()` (exige un relâchement).
5. **L+R sur une paire de Joy-Con** la réunit en pleine partie, et rien ne la sépare sauf un débranchement. Correction : choix 1 ou 2 joueurs, réversible, au salon seulement.
6. **Deux manettes identiques** : l'API ne les distingue pas. Si les deux ont disparu, demander à J1 puis J2 d'appuyer.
7. **Maj droite** : 5 appuis ouvrent les touches rémanentes de Windows (déduit). La touche « . » existe maintenant : la présenter en premier.
8. **Dérive** : un stick au repos à 0,40 fait marcher en continu. Mesurer le repos à la connexion.
9. **Nombre de manettes** : 4 au plus dans Chromium jusqu'à la version 154, 8 dès la 155. Sous Windows, les manettes Xbox restent à 4 (lu dans le code). Le dire au salon et proposer le clavier.

Marche : 8 manettes standard, 4 manettes et 4 claviers, chapeau sur l'axe 9, Joy-Con tenus à l'horizontale, vibration de la bonne moitié, manettes lisibles dans une iframe d'une autre origine sous Chrome.
