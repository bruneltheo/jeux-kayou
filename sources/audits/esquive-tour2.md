# Gare au troupeau ! : audit, tour 2 (version de 2 h 41 UTC)

Quatre experts. **Aucun point bloquant.** 396 courses de moteur, 12 parties enchaînées et près de 2 000 actions au hasard sans erreur. Robots et manettes simulées, pas de carte graphique, aucun humain.

## À corriger, par ordre d'utilité

1. **Un appui en fin de course part au début de la suivante** : le joueur saute et pousse tout seul au « go ». [testé] Dans `nouvelleCourse()` (`main.js:57`) : `for (const j of joueurs) j.garde = {};`
2. **La qualité d'image ne remonte jamais**, et un ordinateur lent peut être remis pour de bon en pleine qualité. [testé sur le vrai code, durées simulées] `adapter()`, `main.js:79` : comparer deux fenêtres voisines du même décor, ignorer la première seconde, remonter d'un palier après 10 s sous 18 ms avec un seul essai par palier, tout remettre à zéro dans `lancer()`.
3. **Bêtes cachées dans la grotte aux spores** : les champignons du premier plan couvrent jusqu'à 85 % du compso. [testé] `decor.js:69` : les baisser d'environ 45 px, ou échelle 0,75.
4. **Compso et glyptodon verts sur fond vert** dans la jungle, le premier décor. [testé] `dessin.js:139` et `:141` : corps ocre ou orangé, ou liseré clair autour des dangers.
5. **Deux manettes perdues ensemble : les places peuvent s'échanger**, avec l'équipe et les vies. [testé] `main.js:108` : rendre d'abord la place dont `j.app === s.id`.
6. **Un joueur rebranché au salon est joué par un robot** à la partie suivante. [testé] Au salon, si `par(j.app)` existe : `j.perdu = j.laisse = false`.
7. **« Le bouton vert » n'existe pas sur Switch**, et sur PS4 c'est le triangle. [texte testé] Écrire « le bouton du bas », avec l'icône (`main.js:189`, `:53`, `:196`).
8. **Réglage de manette sans issue à la manette.** [testé] Annuler après 3 s de manette perdue, passer une étape facultative en tenant un bouton 1 s.
9. **La difficulté ne monte nettement qu'après 80 s.** [testé] Piste non essayée : `base = 2.9 - 2.3 * Math.min(1, n)` (`monde.js:104`).
10. **2 contre 1 : 84 % pour la paire**, le totem se vole dès la première poussée. [testé] Totem de départ involable (74 %, écart non concluant), rendu 20 s après avoir éclaté (non testé).
11. **Rappel des commandes trop petit** : 18 px en 1280×720. 28 px en base 1600, « gâchette » en toutes lettres.
12. **« BONK ! » et « SCROUNCH ! » cachent les étiquettes** des joueurs. [testé] Dessiner les étiquettes après (`main.js:227`).

## Ne pas toucher
La poussée : une équipe qui pousse sans arrêt gagne 70 % en 2 contre 2 (170 courses), 62 % en duel. C'est payant sans être imbattable, comme Théo le demande.

## Finition
- Fondu entre décors, le moment le plus lourd (environ 2 fois le décor seul) : ne fondre que ciel et lointains.
- À 4 chacun pour soi, le premier éliminé attend 75 s : un os toutes les 2,5 s au lieu de 4. [non testé]
- Totem : 3 s de protection après un vol. [non testé]
- Son endormi : signalé au salon seulement, en petit. Mouvement réduit : couper aussi éclairs et halo clignotant.
- Focus perdu entre deux courses : la suivante part seule.
- Podium : « Personne » laisse un trou à gauche.

## Points du tour 1
Corrigés : robots, poussée, ralenti, préparation des images, bord droit (0,64 s pour réagir), L + R, retour en course, erreurs dans la boucle, focus sans réponse, démarrages malformés, mémoire stable à 467 Mo sur 6 parties. Rendu nettement plus léger en 1920×1080 (premier décor : 134 à 224 ms avant, 85 à 90 après). Partiels : entraide (le cœur ramène 0,6 joueur par course en 2 contre 2, effet sur la victoire non démontré), difficulté, équipes inégales, son signalé.
Durées médianes : duel 87 s, 2 contre 2 105 s, 4 contre 4 122 s, 4 ensemble 198 s. Trois courses : 5 à 10 minutes.
