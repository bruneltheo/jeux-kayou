# Les Cro-Maçons : audit, tour 2 (version de 2 h 44 UTC)

Quatre experts. 260 parties simulées et 42 200 images d'actions au hasard. **Un point bloquant.** Robots et manettes simulées, pas de carte graphique ; durées estimées.

## Bloquant

1. **La partie se fige quand un robot remplace un joueur en train de récolter.** [testé : 20 fois sur 20, « Cannot read properties of null (reading 'quoi') »] `robots.js:156` ne choisit aucun plan si `recolte > 0`. Correction essayée, 0 gel sur 20 : `if (!pl || !(j.recolte > 0))`.

## À corriger, par ordre d'utilité

2. **Un joueur inactif à la scie, à la corde ou au tronc bloque encore l'équipe** : 0 ou 1 victoire sur 4 à deux. [testé] Avant `this.rythme()` dans `pas()` (`partie.js:643`), après 20 s d'`immobile`, lâcher le tronc, ou quitter le poste si l'autre place est prise. Essayé : 24 victoires sur 24. Faire aussi lâcher l'objet porté.
3. **L'annonce de départ recouvre la pause** et l'écran de manette perdue pendant les 4 premières secondes. [testé] La cacher dans `pause()`, la remettre dans `reprendre()` si `attente > 0`.
4. **Durée : un débutant sur trois dépasse 10 minutes, un joueur vif sur deux finit avant 5.** [testé] Adapter la suite au rythme, dans `verifier` :
   - fin des fondations : r = t / ((poteaux + planches/2) × 18 s à 2, 16 à 3, 10,7 à 4). Si r < 0,95 : murs +1 colonne, toit +2. Si r > 1,2 : −1 et −1. Si r > 1,4 : −2 et −2. Jamais moins de 3 colonnes ;
   - fin des murs : avant 240 s, toit +1 ; après 360 s, toit −2 et l'allègement actuel s'il n'a pas eu lieu.
   - Contre-essai : débutants 8,7 min (4 sur 47 hors temps), vifs 5,8 à 6,0 (5 sur 54 trop courts), moyens 7,5. À 3 : non testé.
5. **Porter un copain sans le jeter l'immobilise 71 % du temps** s'il ne se débat pas, 52 % sinon. [testé] `invul = 2.5`, `repit 2.5`, `tenue 2`, `debat 5` (`partie.js:10`, `:461`) : 43 % et 25 %.
6. **Rendre sa place à un joueur remplacé** : exclu de la partie suivante s'il revient au bilan ; pas de retour possible au clavier ; et l'appui qui rend la place fait tomber l'objet porté. [testé] `principal.js:118`, `:355-360`.
7. **Tonnerre, bips et mammouth couverts par la musique.** [testé] Musique −6 dB pendant ces sons, tonnerre et mammouth +8 dB, bip +10.
8. **Plumes inexpliquées et trop faibles** : 0,75 s gagnée pour trois farces. [compteur testé, gain déduit] « Plume 1/3 » à chaque farce, jauge, +30 % pendant 8 s, pas de plume répétée sur la même victime avant 5 s. [valeurs non essayées]
9. **Où aller une fois chargé ?** Ajouter une flèche vers le chantier ou la scie. C'est le manque principal pour un nouveau joueur.
10. **Bulles anonymes en groupe** : symbole du joueur dans la bulle, pas de « Porter » si un autre a une bulle utile (`rendu.js:731`, `:855`).
11. **Le réglage piège qui n'a qu'une manette** : annuler si elle est perdue ou après 20 s sans geste, passer l'étape facultative après 6 s (`principal.js:267`).
12. **En solo, marteler va trop vite** : 0,5 s entre deux appuis (`partie.js:285`), et droit remis à zéro après 3 s hors du poste.

## Finition
- « Reste ici, l'enclos est ouvert » s'affiche au toit et à la hisse. « Oh hisse ! : terminé ! ».
- Deux grands messages rapprochés se superposent.
- Rappel de pause : jamais les touches du clavier. « Maj » au lieu de « Maj droite ».
- Effets calmes : une image secouée subsiste par choc.
- Qualité d'image : ne plus remonter après deux échecs.
- Étoiles : adapter les seuils à la recette (perchée 8,35 min, champignon 6,4).
- Dalle coincée ouverte : l'étendre à la décoration.

## Points du tour 1
Corrigés : poches fermées (0 sur plus de 14 000 lancers), immobilisation en jetant (2,9 s au plus), L + R, robots figés près des cordes, recettes et règles par décor (effet réel et équitable), geste inutile expliqué, textes, bandeau du bas, son après un clic, bilan non sauté, reprise sans action parasite, fantôme au salon, qualité d'image, erreurs, génération des cartes. Partiels : durée, joueur inactif, orage, place rendue, écran Manettes.
Fluidité : pas de régression. Sous la plateforme : lancement, pause, robot, retour, fin, rejouer et changement de jeu passent.

## Gains visuels possibles
Personnages 20 à 25 % plus grands ; orage plus spectaculaire ; chantier plus lumineux, surtout sur la banquise.
