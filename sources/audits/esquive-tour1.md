# Gare au troupeau ! : audit, tour 1 (gameplay et robustesse)

Fait sur la version refaite (déplacements libres, nouveaux graphismes), sources inchangées depuis. Manettes simulées et robots : aucun humain, aucune vraie manette, pas de carte graphique. Lignes de `src/`.

## Priorité 1

1. **Les robots se relèvent sous le ptérodactyle : première cause des courses trop courtes.** [testé] `danger()` ne voit pas un animal déjà au contact.
   - `monde.js:276` : `const b = a.boite(t, this.vit), b0 = a.boite(t - pas, this.vit); if (!b || x + 24 < b.g || x - 24 > (b0 || b).d) continue;`
   - `monde.js:81` : `adresse: alea(0.96, 0.995)`
   - Durée médiane entre robots : 4 joueurs en 2 équipes 36 → 71 s ; 4 en 4 : 43 → 86 s ; 8 en 2 : 54 → 108 s ; à 2 : 28 → 36 à 54 s.
2. **Pousser dès que possible gagne presque toujours.** [testé] Une équipe qui ne fait que pousser gagne 100 % à 4 en 2 équipes, en 22 s. 31 % des poussés sont blessés dans les 1,6 s, contre 7 % sans poussée. C'est un maximum : des humains ripostent plus que ces robots.
   - `monde.js:166` : `rPousse = 1.5` (0.8) ; `:156` : `equilibre = 2` (0.7) ; `:168` : `o.kx = s * 750` (1050), et `o.inv = Math.max(o.inv, 0.6)`.
   - Résultat : 2 contre 2 agressif 22 → 61 s ; victoires en duel 100 → 70 %, mais encore 93 % à 4 en 2. Faire aussi riposter les robots (`:298`).
   - La poussée doit rester payante, Théo le demande : elle fait toujours tomber et perdre du temps.

## Priorité 2

3. **Rendu lourd.** [testé, machine sans carte graphique et chargée : valeurs relatives] 43 à 137 ms par image en 1280×720, 111 à 173 en 1920×1080, presque tout dans le dessin (simulation : moins de 1 ms). Le fondu entre décors coûte environ 1,7 fois plus. Baisser `ech` si la moyenne dépasse 20 ms, fusionner les plans lointains, retirer brumes et rayons en mode léger (`decor.js:86`, `main.js:25`).
4. **Ralenti sous 20 images par seconde.** [testé] 2,45 s de jeu en 5 s réelles à 10 images par seconde. `main.js:72` : plafond de 0,05 à 0,1 s.
5. **Au bord droit, l'animal est inesquivable à vue** : visible 0,08 à 0,10 s avant le contact à x = 1540. [testé] Annoncer chaque animal au bord droit 0,6 s avant son entrée, à sa hauteur, en plus petit que le raptor. Garder la liberté de déplacement. [correction non testée]
6. **S'aider ne change pas l'issue.** [testé] 45 % de victoires sans aide, 43 % avec. Le cœur ramène un coéquipier éliminé avec 1 vie et `inv = 2.5` (`monde.js:257`), à hauteur 235 au lieu de 335, 35 % de cœurs en équipe (`:108`). Avec les points 1 et 2 : 90 s à 4 en 2, attente des éliminés 12 → 7 s.
7. **Départ brutal.** [testé] Première blessure vers 4,5 s à 4 joueurs, et la difficulté monte peu ensuite, alors que Théo la veut croissante. Essayer `proch = 3.5` et `base = 2.6 - 2 * Math.min(1, n)` (`:103`), à mesurer après le point 1.
8. **L et R ensemble réunissent une paire de Joy-Con en pleine course** : un des deux joueurs est éjecté, alors que ces boutons servent à aider. [testé] La couche commune de 2 h 31 (UTC) le corrige : la recopier, puis `entrees.fusion = false` pendant la partie.
9. **Un joueur débranché puis remplacé par un robot ne revient que si quelqu'un remet en pause.** [testé] En course, accepter l'appui d'action d'une manette libre pour un joueur perdu (`main.js:93`).
10. **Décors et personnages pas tous préparés** quand la plateforme lance aussitôt : une image à 496 ms, puis préparation en pleine course. [testé] Préparer d'abord le premier décor, les joueurs et les premières bêtes ; continuer en course par tranches de 2 ms (`decor.js:83`, `main.js:56`).
11. **Une erreur fige le jeu définitivement.** [testé en la provoquant ; aucune erreur naturelle vue] Demander l'image suivante en premier, `try/catch` autour d'`etape` et de `peindre` (`main.js:72`).
12. **Perte de focus sous la plateforme** : si elle ne répond pas à `kayou:pause`, image figée sans menu. [testé] Sans réponse sous 1 s, afficher le menu du jeu (`main.js:97`).
13. **Son bloqué non signalé** quand personne n'a cliqué ni touché au clavier. [déduit] Afficher « Clique une fois pour le son » si le contexte est suspendu.

## Priorité 3
- `demarrer` avec `joueurs: null` ou `[null]` lève une erreur : filtrer (`main.js:276`). Remettre `reglage = null` au démarrage.
- Mémoire : environ 530 Mo d'images à 8 joueurs, jamais libérées. Vider les personnages inutilisés à chaque partie (`dessin.js:46`).
- Équipes inégales : 2 contre 1 gagne 73 %. Piste : un totem au départ pour le joueur seul.

## Ce qui marche
Vraies touches Z, Q, S, D et Espace ; déplacement d'un bord à l'autre ; 0,16 s à terre et 0,26 s de ralenti mesurés ; aucun obstacle impossible trouvé ; 822 courses sans blocage, plus de 5 000 images d'actions au hasard sans erreur ; protocole kayou conforme, `fin` compris, sauf `quitte` non essayé.
