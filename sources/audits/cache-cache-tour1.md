# Cache-cache : audit, tour 1

Quatre experts (manettes, gameplay, interface et son, robustesse) ont audité la première version publiée. Les points marqués **[revérifié]** ont été rejoués sur la version refaite de 2 h 04 (UTC). **[code inchangé]** : testé sur la première version, et le code en cause est identique dans la version refaite. **[à revoir]** : testé sur la première version, la refonte a pu changer les choses.
Manettes simulées et chasseurs scriptés : aucun humain, aucune vraie manette.

## Priorité 1

1. **Les looks des joueurs se repèrent au nombre.** [code inchangé] Le look d'un joueur existe 4,3 fois en moyenne, les autres 1,2 fois (`moteur.js`, « Chaque look choisi »). Un chasseur scripté qui vise les looks en triple trouve 53 à 91 % des cachés selon l'arme, contre 17 à 40 % au hasard.
   Correction : par manche, tirer 12 looks, ceux des joueurs compris, à 3 ou 4 exemplaires chacun, joueurs compris. Contre-essai à 4 joueurs : arbalète 56 → 19 %, tromblon 83 → 36 %, piano 67 → 43 %, canard 91 → 49 %.
2. **Plusieurs joueurs tués du même coup : un seul est annoncé.** [revérifié : J1 et J4 morts, seul J4 annoncé] `revelation` est écrasée (`rendu.js`, `recevoir`). Théo veut que chaque mort de joueur soit mentionnée. Cela arrive dans 6 manches sur 40 à 4 robots et 19 sur 40 à 8, avec le piano.
   Correction : file d'attente (2,7 s puis 1,8 s) ou annonce groupée « J1 ET J4 SONT MORTS ! ».
3. **« J3, ouvre les yeux ! » recouvre « J4 EST MORT ! ».** [revérifié] Pour une mort dans les 2 premières secondes, le nom du mort est illisible pendant toute l'annonce. Correction : vider `#annonce` quand `rendu.occupe`.
4. **Pas de son si personne ne clique ni ne touche au clavier, et rien ne le dit.** [code inchangé] Le contexte audio reste suspendu après un appui de manette. Correction : bandeau « Clique une fois ou appuie sur une touche pour activer le son » tant qu'il est suspendu.

## Priorité 2 : règles et équilibre

5. **Le bandeau dénonce qui vient de visiter un élément.** [code inchangé] L'icône s'allume aussitôt, avec un son commun ; il ne reste alors que 1,65 suspect en moyenne dans le cercle. Correction : pendant la chasse, afficher seulement « 2/4 », avec 4 à 7 s de retard aléatoire, sans son commun. Garder la vibration. Détail au bilan.
6. **Tout faire en courant rapporte plus que se cacher.** [code inchangé] 4 éléments en 18,6 s, 7,2 à 7,7 points même trouvé presque à chaque fois, contre 2,6 à 2,8 pour un caché prudent. Correction : survie à 5, 8 s entre deux éléments, puis un élément doré (+2) toutes les 25 s après le tour complet.
7. **Armes inégales.** [code inchangé] Le chasseur robot trouve 51 % des cachés à l'arbalète, 80 à 87 % avec les autres. Correction : arbalète à +2 essais et reprise de 0,5 s ; piano à 2 cibles.
8. **À 8, le chasseur peut raser la foule.** [code inchangé] 18 essais × 3 cibles pour 49 personnages : 73 % des cachés trouvés à l'aveugle au piano. Correction : garder 10 essais à 3 cachés, puis +1 par caché ; 3 passants de plus par caché au-delà de 3.
9. **Une mort trahit les joueurs voisins.** [code inchangé] Tous les passants à moins de 230 fuient : 0,4 s après, aucun n'est immobile sur 198 morts. Celui qui reste planté est un joueur. Correction : 35 % des passants se figent 0,5 à 1 s, départ décalé de 0 à 0,5 s.
10. **Look de départ prévisible.** [code inchangé] J1 commence toujours sur la case 4, J2 sur la 11. Correction : départ au hasard à chaque manche.
11. **Partie trop longue à 8.** [déduit des minuteurs] Environ 21 min, 29 au pire, alors que le salon annonce 17 « au maximum ». Correction : décor 15 s, arme 12 s, looks 15 s, bilan 7 s, chasse de 75 s dès 6 joueurs.

## Priorité 2 : interface et robustesse

12. **Le chasseur ne sait pas quand rouvrir les yeux.** [code inchangé] La consigne est écrite, donc invisible pour lui, et les tics sont très faibles (−31 dB contre −16 pour la fanfare). Correction : « Rouvre-les quand tu entends la fanfare », tics montés d'environ 12 dB, vibration de sa manette au départ.
13. **Double-clic sur un décor : l'arme est validée aussi.** [revérifié] Correction : ignorer les clics 300 ms après chaque changement d'écran.
14. **Boutons à presser non indiqués** sur décor, arme, bilan et podium. [code inchangé] Au podium, « Rejouer » est mis en avant mais le bouton d'action mène au salon. Correction : aide commune et action identique au bouton mis en avant. Dans la plateforme, son propre écran prend le relais.
15. **L+R pressés ensemble en pleine manche sur une paire de Joy-Con** met la partie en pause et retire leur place aux deux joueurs. [revérifié] On peut maintenant réattribuer, mais J2 doit trouver une autre manette ou céder à un robot. Correction : n'autoriser la fusion qu'au salon. Traité par la plateforme quand elle lit les manettes.
16. **Tir en vol annulé quand le temps s'arrête**, et piano figé en l'air pendant l'annonce. [code inchangé] Correction : attendre la fin de `tirs` et `chutes` avant `terminer('temps')`, sans accepter de nouveau tir.
17. **Une exception fige tout, sans message.** [code inchangé] `requestAnimationFrame` est demandé après `image()`. Correction : le demander avant, et entourer `reveiller` et la boucle d'un `try/catch`.
18. **Plusieurs curseurs sur un même look** masquent l'animal et son nom ; à 7, J7 est invisible. [à revoir] Correction : pastilles compactes, `z-index` sur la case active.
19. **Textes petits à 2 m** : noms des looks et détail des scores vers 14 à 16 px en 1280×720. [à revoir]
20. **Éléments à visiter** : cercles jaunes presque invisibles sur plage et zoo (contraste 1,06 et 1,19). [à revoir]
21. **Presque pas d'ambiance sonore** : notes au hasard à −38 dB. [code inchangé] Théo demandait de la musique dans la foule. Correction : courte boucle par décor vers −28 dB et volume à trois niveaux.

## Priorité 3

- Égalité au podium : marches de hauteurs différentes à score égal. Afficher « Égalité ! ».
- Éternuement : il faut 1,5 s de marche pour l'éviter, et aucun passant n'éternue, donc c'est un aveu. Remise à zéro après 0,4 s, et un passant qui éternue toutes les 25 s environ.
- Passants qui marchent sur place contre un obstacle, environ 4 fois par manche : changer de cible après 0,5 s sans avancer.
- Pause et réglage : `inert` sur `#ecran`, et `if (reglage) return;` au début de `ouvrirReglage`.
- Images des personnages : vider le cache à chaque nouveau décor (environ 200 Mo possibles, déduit).
- `prefers-reduced-motion` : réduire secousses et rayons.
- Dresseuse de faucons sans faucon, Médecin de la peste sans masque à bec. [à revoir]

## Une idée à fort effet
Donner un rôle au joueur mort : +1 si le chasseur gaspille un tir dans les 3 s sur la zone que le fantôme vient de souffler.

## Protocole de la plateforme, essayé en iframe isolée
`pret`, `demarrer`, `pause`, `reprise`, `arreter`, `quitte` : conformes. Un second `pause` ne renvoie rien, sans gêne. `demarrer` sans joueurs lance deux robots. `fin` non essayé ici.

## Ce qui marche
32 parties complètes et 3 240 manches simulées sans erreur ni blocage, scores cohérents ; près de 12 000 actions au hasard sans plantage ; vitesse identique de 10 à 240 images par seconde ; 8 manettes, ou 4 manettes et 4 claviers. La refonte graphique n'a pas encore été mesurée en fluidité : ce sera au tour 2.

## Non testé
Vraies manettes, vraie page Claude, Firefox et Safari, écoute humaine.
