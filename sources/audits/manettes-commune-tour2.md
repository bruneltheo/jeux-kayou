# Couche commune manettes.js : tour 2 (version de 2 h 31 UTC, copiée dans les trois jeux)

1. **GRAVE, nouveau : un stick tenu à mi-course devient le nouveau centre.** [testé par l'expert, puis par moi] Stick à 0,5 : après 50 images, il est lu 0. Relâché, il est lu −0,5 : le personnage part seul en arrière. Avec un tremblement simulé, cela arrive dans 81 à 100 % des tenues de 2 s. `centrer`, ligne 81.
   Correction essayée sur copie : `c.k = (c.k || 0) + 1; if (c.n === 50 && (c.k < 90 || Math.hypot(x, y) < Math.hypot(c.x, c.y)))`. Après la connexion, n'accepter qu'un centre plus proche de zéro. Compter plutôt en millisecondes : 50 images font 0,35 s à 144 Hz.
   Essai court : `/mnt/project-files/audits/essai-stick.js`.
2. **Croix sur les axes 6/7 perdue** après haut-gauche tenu 0,7 s, sans retour. [testé] Ne pas classer en gâchettes des axes d'abord vus au repos à 0, ou annuler dès qu'ils y reviennent (ligne 106).
3. **Réglage avec chapeau au repos à 0** : le joueur descend sans arrêt ; à −1, il monte. [testé] Enregistrer le repos et renvoyer [0,0] quand l'axe y est ; à −1, refuser et demander le stick (lignes 91 et 245).
4. **Dérive non corrigée** pour une paire de Joy-Con partagée et pour une manette réglée au stick. [testé] Appliquer `centrer`, une fois corrigé, à chaque moitié.
5. Stick inactif après un réglage fait à la croix. [testé] Le garder s'il n'est pas attribué.

Corrigés depuis le tour 1 : champs de texte, L + R réversible et coupé en partie, `purger`, doublons refusés, débranchement pendant le réglage, manettes identiques.
Après correction, les trois jeux doivent recopier le fichier. Sous la plateforme, seule sa propre copie lit les vraies manettes, donc c'est elle qui compte le plus.
