# Les Cro-Maçons : audit, tour 1 (4 experts)

Fait sur la version refaite, sources inchangées depuis. Manettes simulées. Les durées « humaines » sont des robots ralentis et hésitants : des estimations. Lignes de `src/`.

## Priorité 1

1. **Un joueur peut immobiliser l'autre sans fin.** [testé] Porter, jeter contre un bord, reprendre au sol : 60 s neutralisé sur 60, sur 10 cartes sur 10. `partie.js:333` laisse soulever un joueur à terre malgré sa protection. Exiger `q.invul <= 0` pour soulever ; garder le vol d'objet. Contre-essai : 2 s d'affilée au plus.
2. **Un joueur lancé peut finir dans une poche fermée derrière l'enclos.** [testé par deux experts] 18 cartes à torrent sur 60. Exemple : graine 1022, x = 40, y = 253, toujours coincé après 30 s. Foncer finit souvent par l'en sortir (7 fois sur 8, en 6 à 139 s), mais une partie entière y est restée bloquée. `partie.js:251` et `:354`, `carte.js:200` : calculer une fois les cases reliées au chantier, et y replacer tout joueur qui atterrit ailleurs.
3. **L et R servent à attraper et réunissent aussi la paire de Joy-Con** : les deux joueurs perdent leur place. [testé] La couche commune de 2 h 31 (UTC) le corrige : la recopier, puis `fusion = false` pendant la partie.

## Priorité 2 : durée et règles

4. **Durée à régler selon le nombre de joueurs.** Théo veut 5 à 10 minutes.

   | Joueurs | Moyen, actuel | Débutant, actuel | Valeurs proposées | Moyen | Débutant |
   |---|---|---|---|---|---|
   | 2 | 7,5 min | 10,5 (14 échecs sur 25) | 4 poteaux, 6 planches, murs [5,2], toit [5,2], 5 décos | 6,5 | 9,2 (4 échecs sur 12) |
   | 3 | 7,3 | 11,0 (5 sur 10) | 4 poteaux, 8 planches, murs [5,3], toit [5,3] | non testé | non testé |
   | 4 | 5,6 (8 sur 20 sous 5 min) | 7,9 | 6 poteaux, 12 planches, murs [7,3], toit [6,3], 7 décos | 6,7* | 8,3* |

   * mesuré avec 8 décos. `partie.js:20-28`. Vérifier l'affichage. Pour les débutants, alléger de 2 pièces si les murs ne sont pas finis à 6 min (non testé).
5. **À deux, un joueur inactif fait perdre** : 4 défaites sur 4 avec un robot ; et un joueur jeté dans l'enclos y reste. [testé] Après 20 s d'attente seul, permettre scie, corde et tronc en solo à un tiers de la vitesse. Ouvrir l'enclos de l'intérieur après 5 s.
6. **Un joueur immobile près des cordes fige les robots** : 3 défaites sur 5 à trois. [testé] `robots.js:57` : ne réserver la place que si l'humain a bougé depuis 1,5 s.
7. **Cabane et décor ne changent que l'apparence** : même durée au centième pour les 7 cabanes et les 5 décors. [testé] Théo veut que cela change à chaque partie. Une recette par cabane (tipi : 6 murs, 15 toits ; rondins : 6 poteaux, 10 murs) et une règle par décor.
8. **Se chamailler rapporte peu.** [déduit] Une plume par farce réussie, 3 plumes = 5 s de vitesse à +15 %, et un titre de fin.
9. **Tenir le stick à gauche libère tout seul un joueur porté** : 0,12 s, contre 4 s à droite. [testé] `partie.js:431` : `(Math.round(…) + 4) % 4`.

## Priorité 2 : comprendre et piloter

10. **Aucun bouton indiqué pendant la partie**, ni rappel en pause. Foncer et chiper ne sont jamais proposés. [testé] Icône du bouton dans la bulle, rappel des trois commandes en pause, bulle « Chiper » ou « Porter » près d'un copain (`rendu.js:857`).
11. **Le jeu propose des gestes inutiles** : « Récolter : bois » pendant les fondations, puis refus sans explication. [testé] Ne le proposer que si l'étape en a besoin, sinon « Pas encore : il faut des troncs ».
12. **Textes trop petits à 2 m** en 1280×720 : bulles 16 px, consigne 17, commandes du salon 13,6. [testé] Bulles et consigne à 28, commandes à 22 (base 1600).
13. **Le bandeau du bas cache les joueurs** et les bananes. [testé] `carte.js:6` : `BORD.b` vers 835, ou effacer la consigne après 8 s.
14. **L'orage arrive sans annonce** : ni message, ni tonnerre. [image testée, son déduit] Ajouter les deux, puis un bip sur les 10 dernières secondes.
15. **Pas de son si l'on joue à la manette seule**, et le bouton dit « activé ». [testé] Lancé par la plateforme, le son ne démarre même pas, et la musique reste muette après une touche. Appeler `Sons.reveiller()` dans `demarrer` et à tout appui neuf, lancer la musique dès que le contexte existe, et afficher « Son en attente : clique ou appuie sur une touche ».
16. **Marteler A saute le bilan** : 0,6 s, puis une nouvelle partie. [testé] Ignorer les appuis 1,5 s, puis exiger un relâchement.
17. **Reprendre avec A agit aussi en jeu** : l'objet porté tombe. [testé] Appeler `purger()` de la couche commune à la reprise.
18. **Un joueur remplacé par un robot ne récupère jamais sa place**, même sous la plateforme. [testé par deux experts] Au retour de sa source ou d'une manette libre qui appuie, la lui rendre (`principal.js:147`, `:306`).
19. **Au salon, une manette débranchée laisse un fantôme**, et devient un joueur de plus en revenant. [testé] La marquer « débranchée », rendre sa place au premier appui, la libérer après 5 s.
20. **L'écran « Manettes » ne se parcourt ni à la manette ni au clavier**, et le réglage n'a pas de sortie. [testé] Appeler `bouger(n)`, Échap pour annuler (`principal.js:252`).

## Priorité 2 : solidité

21. **La qualité d'image baisse en 3 à 6 s sous 30 images par seconde et ne remonte jamais.** [testé] Remonter après 10 s fluides, repartir de zéro à chaque partie (`principal.js:277`).
22. **Une erreur dans un événement fige l'image.** [testé en la provoquant ; aucune erreur naturelle vue] `const l = partie.evts.splice(0)`, puis `try/catch` par événement (`:329`). Même protection pour `new AudioContext()` (`sons.js:11`).
23. **Éclairs et secousses non réglables** ; le mammouth secoue l'image environ 5,7 s. [éclair testé, reste déduit] Option « Effets calmes » suivant le réglage du système, et 1 s de secousse au plus pour tous.

## Priorité 3
- Touches des claviers IJKL et pavé absentes de l'aide ; « Foncer : quitter sa place » non indiqué.
- Une manette sans joueur peut mettre en pause. « Réglage d'origine » efface tous les modèles réglés (déduit).
- Vol en boucle, 60 fois en 10 s : 1 s de protection après un vol (`partie.js:330`).
- Défaite : « Vous y étiez presque ! » à 0 pièce, et « Maître bâtisseur » pour tous à 0.
- Symboles des joueurs absents du bilan ; quatre lignes « Manette Xbox » identiques au réglage.
- Banane peu visible en forêt. Bulles qui se recouvrent quand les joueurs se regroupent.
- Génération de carte jusqu'à 0,6 s (lac) et 0,76 s (torrent) : la préparer au salon.
- `demarrer` avec `[null]` ou deux fois la même source : filtrer.

## Ce qui marche
310 parties simulées par l'expert robustesse (184 de robots, toutes gagnées, et 126 au hasard) sans erreur ni partie sans fin ; 180 cartes sans échec de génération ; vitesse identique de 10 à 144 images par seconde ; protocole kayou conforme, `fin` et `quitte` compris. La direction artistique est respectée, les cinq décors se distinguent et le mammouth est bien annoncé. Tronc, scie, cordes et plaque demandent bien deux joueurs.
