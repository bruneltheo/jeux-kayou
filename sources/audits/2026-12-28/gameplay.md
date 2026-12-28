# Audit gameplay et sensations : Jeux Kayou

**Preuves** : **[L]** lu dans le code · **[M]** mesuré (simulation headless ou calcul sur les constantes) · **[J]** jugement. Aucun jeu n'a été vu ni joué en rendu réel : notes et ressenti visuel sont [J]. Les valeurs cibles sont des points de départ à régler en jouant. Chemins relatifs à `/home/user/instantane`.

## 1. Constats transversaux

1. **Zone morte 0,35 sans remise à l'échelle** [L] `plateforme/commun/manettes.js:24,169`. La vitesse saute de 0 à 35 %. Sept jeux touchés ; Kayou a son propre stick (0,22, remis à l'échelle). Cible : `n' = (n−0,20)/(0,95−0,20)`, borné, exposant par jeu.
2. **Appuis perdus pendant les recharges** [L]. Vrai tampon seulement pour le saut de Dino-squive (0,12 s) et, en solo, la charge de Kayou (0,3 s). Cro-Paumés à 4 appuis/s : 50 à 79 % des appuis ignorés selon l'arme [M]. Cible : 0,12 à 0,15 s.
3. **Corps rigide à 7 groupes** [L] (§2). Pas de genou ni de coude ; le pied ne compense que 38 à 68 % du sol parcouru [M].
4. **Dégât à l'instant de l'appui, animation d'élan ensuite** [L] : Kayou, Cro-Paumés, maillet de Château-Magnon. L'ennemi réagit avant que l'arme arrive. Cible : 50 à 80 ms de préparation, ou pose démarrant à l'impact.
5. **Hit-stop et vibration inégaux** [L] : Ptero-Squad ne fige rien quand on est touché ; Cro-Paumés ne vibre que pour 4 événements.
6. **Deux jeux plafonnent à 4 joueurs** [L] : Cro-Maçon (`principal.js:8`) et Kayou.

## 2. Animation partagée (`plateforme/commun/kayou3d.js`)

| Point | État [L] |
|---|---|
| Articulations | corps, tête, 2 bras, 2 jambes, main (l.510). Main fondue dans le bras (l.235), pied dans la jambe (l.239). Ni genou, ni coude, ni cheville, ni bassin |
| Corps | il porte les jambes : pencher le torse fait pivoter les pieds |
| Transition | instantané de la pose puis fondu lerp/slerp, 0,1 s par défaut (l.511). Correct, même interrompu |
| Non lissé | la vitesse au sein d'une pose : l'amplitude saute quand `v` saute |
| Couches | aucune : frapper ou lancer remplace aussi les jambes |
| Locomotion | `marche`, `court`, `repos` = un seul cycle (l.483), amplitude `min(1, v/4,5)`, cadence `3 + 2,3 v` |
| Attaques | bonnes : anticipation, dépassement, écrasement-étirement (l.453, 496) |
| Manques | atterrissage, freinage, demi-tour, départ, repos varié |

**Adhérence du pied** [M] (100 % = sans glisse) : Kayou 68, Cro-Paumés discret 64, Château 59, Cro-Paumés lampe 55, Kayou ralenti 54, Dino-squive 38.

**Une seule mise à niveau** : genoux et coudes (4 groupes ajoutés, API `joue()` inchangée), masque haut/bas du corps, `v` lissée, cadence calée sur la foulée `π·v/(2·L·sin A)`, poses atterrit/freine/demi-tour/repos.

| Jeu | Bénéfice |
|---|---|
| Dino-squive, Cro-Maçon, Château-Magnon, Cro-Paumés | direct et complet |
| Speed Dino | cavaliers assis seulement |
| Cache Kayou | chasseur seulement ; la foule a sa figure instanciée (`rendu.js:53`) |
| Ptero-Squad | aucun : pilotes figés dans le modèle (`modeles.js:75`) |
| Kayou | **aucun sans portage** : copie à part (`kayou/modeles.js`, `anime` dans `jeu.js:186`), poses les plus riches mais **sans fondu** |

Coût à vérifier [J] : à 8 personnages, plus de groupes signifie plus d'appels de rendu. Voir l'audit performance.

## 3. Mouvement [L, sauf mention]

| Jeu | Vitesse max | Accélération / arrêt | Rotation | Pas de temps |
|---|---|---|---|---|
| Cache Kayou | caché 122 px/s, chasseur 215, fantôme 300 (`moteur.js:7`) | instantané | chasseur 18/s, foule immédiate | fixe 1/60 |
| Dino-squive | 540 px/s, accroupi 230 (`monde.js:12`) | 16/s sol, 10/s air ; 90 % en 0,14 s, arrêt 0,22 s [M] | **par image** (`scene3d.js`) | fixe 1/120 |
| Cro-Maçon | 235, chargé 205, duo 175 (`partie.js:8`) | ≈12,4/s, glace 3,9/s | 18/s | fixe |
| Château-Magnon | viseur 300→1080 px/s ; à pied 340 (`partie.js:174,183`) | viseur ≈0,3 s ; à pied instantané | 14/s | fixe |
| Ptero-Squad | 455 px/s (`monde.js:295`) | 13/s, 90 % ≈0,18 s | inclinaison selon vy | fixe 1/60 |
| Kayou | 5,5 u/s | 9,5/s départ, 12,5/s arrêt, glace 2,8 (`jeu.js:106`) | 13/s, visée 24/s | sous-pas ≤1/60, exponentiel |
| Speed Dino | 16,1 à 18,2 u/s (`course.js:33`) | 90 % en 1,05–1,75 s [M] | 2,65 + 0,25·mania rad/s | fixe |
| Cro-Paumés | 6,4 u/s, discret 3,7 (`partie.js:27`) | ≈12/s | 14/s | fixe |

Analogique partout sauf la foule de Cache Kayou, à vitesse unique **par choix de conception**. Diagonales normalisées partout. Seuls défauts liés à la fréquence d'écran : rotation de Dino-squive ; mineurs, poussière de Cro-Maçon et mâchoires de Ptero-Squad.

**Collisions** : cercles poussés hors des obstacles, bon glissement aux angles, aucune traversée trouvée (sous-pas 22 px Château, 0,35 u Kayou, 0,4 u Cro-Paumés ; tir de Cache Kayou 19 px/pas pour un rayon de 30). Entre joueurs : aucune (Cache Kayou, cour du Château), douce (Dino-squive, Ptero-Squad, Cro-Paumés), ferme (Cro-Maçon 32 px, Kayou 0,95 u), choc avec masse (Speed Dino).

## 4. Jeu par jeu

### Kayou : 4,5/5 (la référence)
- **Indulgence** [L] : aide à la visée, combo de 3 (fenêtre 0,95 s), gel 0,02 s / 0,04 s à la mort. Roulade 0,5 s invulnérable, recharge 1 s, soit **≈50 % du temps invulnérable**.
- **Retours** [L] : les plus complets (son spatialisé, onomatopées, éclairs). Roulade et ramassage ne vibrent pas.
- **Nombre** : 4 max, arène 48×30 à caméra fixe, lisible [J].

| Priorité | Cible |
|---|---|
| 1. Fondu entre poses | 0,06–0,08 s, sauf impacts reçus |
| 2. Tampon coup et roulade | 0,12–0,15 s |
| 3. Roulade | invulnérable 0,32 s sur 0,5 ; vibration 0,2 / 40 ms |

### Dino-squive : 4/5
- **Indulgence** [L] : tampon 0,12 s, coyote 0,08 s, saut variable, invulnérable 1,9 s. Saut long 0,74 s / 208 px, court 0,30 s / 38 px [M].
- **Poussée** : 62 px nets après freinage, recharge 1,5 s [M]. Faible sur un écran de 1600 px.
- **Sans vibration** : saut, atterrissage, rebond sur une tête. **Sans son** : atterrissage, bosse.
- **8 joueurs** : départs tous les 91 px, étagement en profondeur de 0,32, donc silhouettes superposées [J]. Un éliminé attend **46 s en moyenne** (partie médiane 139 s) [M].

| Priorité | Cible |
|---|---|
| 1. Rotation indépendante des images | `1−exp(−26·dt)` au lieu de `×0,35` |
| 2. Poussée | kx 750 → 1050, tampon 0,12 s |
| 3. Atterrissage et foule | son + vibration 0,15 / 40 ms ; profondeur 0,32 → 0,55 |

### Ptero-Squad : 4/5
- **Indulgence** [L] : rayon touchable balle+17 pour un sprite d'environ 75 px, invulnérable 1,35 s, 4 cœurs. Élan 1080 px/s × 0,2 s = 216 px, recharge 0,85 s, renvoie les balles.
- **Retours** [L] : gel seulement sur choc (0,04) et mort du boss (0,18). Pas de vibration pour élan, tir ou renvoi.
- **8 joueurs** : départs à 75 px alors que la répulsion agit sous 78 px (`monde.js:348`). Écran dense [J].

| Priorité | Cible |
|---|---|
| 1. Être touché | gel 0,05 s, plafonné si plusieurs touchés |
| 2. Élan | tampon 0,12 s, vibration 0,25 / 60 ms, signal de recharge |
| 3. Renvoi de balle | gel 0,03 s, éclat et vibration ; départs ≥ 85 px |

### Cro-Maçon : 4/5
- **Indulgence** [L] : aide à la passe 0,5 rad, prise 62 px, 2,5 s de répit après chute. Élan 640 px/s × 0,22 s, non dirigeable. Récolte immobile 1,1 s.
- **Retours** : meilleur « jus » du lot, ressort d'écrasement et gel 0,05–0,11 s. Rien pour « trop lourd seul » (`seul`) ni `surScie` ; élan refusé en silence.
- **Nombre** : 4 max. Caméra et carte à revoir avant d'envisager 8.

| Priorité | Cible |
|---|---|
| 1. Élan | tampon 0,15 s, 25 % de contrôle, vibration 0,2 / 50 ms |
| 2. Chute | 1,15 → 0,85 s |
| 3. Refus lisibles | secousse de l'objet + son pour `seul`, `surScie`, recharge |

### Speed Dino : 3,5/5
- **Dérapage exploitable** [M] : niveau 1 en 0,15–0,20 s, niveau 2 en 0,30–0,40 s. **Zigzaguer en ligne droite donne +30 à +38 % de vitesse**, dans une bande de 2,4 à 4,1 u alors que la piste fait ≈9,6 u. Mesure sans adversaires ni obstacles.
- **Virage** : 90° en 0,38–0,52 s, un tiers de la vitesse perdu [M]. Chute ≈1,75 s.
- **Retours** [L] : gel seulement sur percussion (0,045). Pas de vibration pour turbo, charge ou atterrissage.
- **8 joueurs** : ≈3 dinos de front, mêlée au départ ; caméra de groupe qui rapetisse les coureurs [J].

| Priorité | Cible |
|---|---|
| 1. Dérapage | seuils 0,75/1,6 → 1,6/3,2, durée minimale 0,5/1,1 s, remise à zéro si le sens change |
| 2. Sensation de vitesse | vibration 0,2 / 40 ms par niveau, 0,4 / 120 ms au turbo ; cavalier penché 0,2–0,3 rad |
| 3. Impacts et cadrage | gel 0,05 s sur assommé/écrasé ; plafond de recul de caméra à tester (28,5 → 24) |

### Château-Magnon : 3/5
- **Visée** [L] : aimant à 80 px au relâchement, aide au tir 62 px. La zone morte impose ≈105 px/s minimum, donc pas de visée fine.
- **À pied** : départ et arrêt secs ; maillet instantané ; aucune collision entre joueurs.
- **Entraide** : appui court décidé au relâchement (<0,38 s), latence sentie [J].
- **Sans vibration** : château endommagé, catapulte, explosion.
- **8 joueurs** : tours à 75 px, 8 viseurs dans la même zone [J].

| Priorité | Cible |
|---|---|
| 1. Viseur | stick remis à l'échelle, exposant 1,6, minimum ≈40 px/s, ×0,6 près d'une cible |
| 2. À pied | 14/s départ, 18/s arrêt ; maillet 60 ms de préparation |
| 3. Retours | vibration 0,5 / 150 ms si le château encaisse ; jauge d'entraide |

### Cro-Paumés : 3/5
- **Combat** [L] : visée auto généreuse, dégât immédiat. Un coup reçu **téléporte de 0,96 u** puis pousse, 1,49 u au total [M]. Gel seulement au-delà de 20 dégâts.
- **Second bouton** : interaction ou roulade ; près d'une offre, impossible de rouler (`partie.js:89`).
- **Retours** : vibration pour blessé, arme, KO, repère uniquement. Ni frappe, ni roulade, ni récolte, ni tir.
- **8 joueurs** : laisse de 42×23 u, un joueur immobile peut bloquer le groupe. Simulation 1/4/8 joueurs : 5 parties gagnées sur 6 [M, trop peu pour juger l'équilibrage].

| Priorité | Cible |
|---|---|
| 1. Tampon d'attaque | 0,15–0,20 s, préparation 0,06–0,08 s |
| 2. Recul | supprimer le saut ; impulsion ≈13 u/s amortie à 9/s |
| 3. Impact et roulade | gel 0,03–0,05 s, vibration 0,25 / 60 ms ; stick poussé en danger = roulade |

### Cache Kayou : 3/5 (chasseur 2,5)
- **Caché** [L] : vitesse unique et arrêt sec servent le camouflage, **à conserver**.
- **Chasseur** : instantané, animation à `v:5` même à demi-vitesse (`rendu.js:168`), action ignorée pendant 0,5–1,4 s sans signal (`moteur.js:379`). Gel 0,08 s.
- **Sans retour** : pas, refus de tir.
- **8 joueurs** : « lequel suis-je ? » est le jeu même ; repère seulement au décompte. Chasseurs à 80 px au départ.

| Priorité | Cible |
|---|---|
| 1. Chasseur | 14/s départ, 18/s arrêt, animation à `5 × stick` |
| 2. Tir | tampon 0,15 s, jauge de reprise, « clic » de refus |
| 3. Poids | recul 0,1 s, poussière de pas du chasseur **seulement** (jamais des cachés) |

## 5. Aides à centraliser sans uniformiser

Le commun fournit la mécanique ; **chaque jeu garde ses constantes**.

| Aide | Paramètres par jeu | Source |
|---|---|---|
| `stick(brut)` | zone morte, exposant | Kayou `entrees.js:35` |
| `tampon(durée)`, `sursis(durée)` | durée, actions concernées | Dino-squive |
| `vers(v, cible, k, dt)`, version angulaire | k départ/arrêt/rotation | Kayou |
| `gel(durée)` | durée, plafond cumulé (≈0,1 s) | Cro-Maçon |
| `secousse(trauma)` | force, décroissance, mode calme | `K.effets` |
| `vibre('léger','coup','gros','mort')` | table événement → niveau | nouveau |
| `ressort(raideur, amorti)` | 420/16 chez Cro-Maçon | Cro-Maçon |
| `foulée(v, longueur)` | échelle, amplitude | nouveau |
| `refus(joueur)` | son, signe visuel | nouveau |

**À ne pas partager** : vitesses, gravité, inertie, armes, caméra, onomatopées. L'inertie de Speed Dino et l'arrêt sec de Cache Kayou font leur identité.

## 6. Ordre conseillé [J]

1. Stick remis à l'échelle : un fichier, sept jeux. Attention : deux versions de `manettes.js` coexistent.
2. Dérapage de Speed Dino.
3. Tampon d'action, d'abord Cro-Paumés.
4. Gel, vibration et refus.
5. Genoux, coudes et couches d'animation, puis portage vers Kayou.
