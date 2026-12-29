# Cro-Paumés : à brancher

- **id** `cro-paumes`, **nom** « Cro-Paumés », page `cro-paumes.html`, page du téléphone `telephone.html` (à servir en `jeux/cro-paumes-telephone.html`, déjà en un seul fichier).
- **Joueurs** 1 à 8. **Mode** `ensemble` seulement : tous dans la même tribu contre la forêt. Ordis possibles, 0 par défaut.
- **Accroche** « Perdus la nuit en forêt, avec une seule carte pour tous. »
- **Vignette** `apercu.png` (2560 × 1440), capture du jeu.
- `oblige` n'est pas nécessaire : le jeu se joue sans sa page de téléphone. Pas de second stick.

## Réglages
| id | nom | valeurs | défaut |
|---|---|---|---|
| `taille` | Forêt | `courte` Petite (11 min au plus), `normale` Moyenne (15 min), `longue` Grande (18 min), `immense` Immense (20 min) | `normale` |
| `niveau` | Difficulté | `tranquille` Tranquille, `normal` Normale, `feroce` Féroce, `cauchemar` Cauchemar | `normal` |

## Règles
1. Tout le monde voit la carte entière au départ, 26 secondes au plus. Maintenir action pour partir avant.
2. Dans la grotte, la carte est par terre. Un seul la ramasse, et guide les autres. Il peut la poser pour la passer.
3. Personne n'a d'arme. Les coffres jaunes en cachent, un par un.
4. Bois, silex et os sont à toute la tribu. Ils servent à allumer les feux de camp, réparer les ponts et s'améliorer près d'un feu.
5. La lampe éclaire, mais les dinos la voient. Éteinte, ou dans les hautes herbes, on passe discrètement.
6. Un joueur à terre se fait relever. Tous à terre : une braise de moins, et retour au dernier feu allumé.
7. Gagné quand tous ceux qui sont debout sont au village, avant l'aube.

## Monde ouvert
Pas de chemins : une forêt où l'on va partout, avec des fourrés, des rochers, des rivières et des repères visibles de loin (arbre géant, menhirs, squelette, totem, crâne, champignons).
En tranquille et en normal, la carte montre où l'on est. En féroce et en cauchemar, non. En cauchemar, elle ne montre plus les bêtes après le départ.
Avec son téléphone, chacun va où il veut : le grand écran suit ceux qui n'ont que lui, sinon le plus gros groupe, et des flèches indiquent les autres.

## Vue du téléphone
`kayou:ecran { page, manette: true }` : la page ne dessine que la vue, FPS ou d'en haut, et la plateforme pose sa manette dessus (voir `protocole.md`). Elle recrée la forêt avec la graine et reçoit 16 petits messages par seconde.
Le bouton 10, « Carte », n'apparaît que chez celui qui la porte.

## Commandes
| Bouton | Effet |
|---|---|
| stick | marcher |
| 0 action | taper |
| 1 second | prendre, ouvrir, réparer ; garder pour relever ; sinon rouler |
| 5 tiers | lampe |

Celui qui a la carte la lit sur son téléphone, bouton 10. Sans la page du téléphone, il garde le bouton 5 et la carte s'affiche sur le grand écran, visible de tous ; bouton 1 pour la poser.

## Fin
`kayou:fin` avec `gagne`, `etoiles` (0 à 3) et tous les joueurs au même rang.

## Refaire et vérifier
`python3 build.py`, puis `node test/plateforme.js`, `node test/carte.js`, `node test/sim.js 6 normal 1,2,4`, `node test/vues.js 4 7 /tmp/vues`.
