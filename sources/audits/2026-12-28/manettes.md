# Audit manettes et commandes, Jeux Kayou

**Aucun matériel réel n'a été testé.** Mesures faites avec des manettes simulées (Node, et Chromium 159 sur une copie du site), lecture du code et des sources de Chromium. Essais : `/home/user/audit/tests-manettes/` (`couche.js`, `chaine.js`, `telephone.js`, `claviers.js`). Les essais existants `manettes.js` et `joycon.js` passent. « M » = `plateforme/src/js/manettes.js`, « P » = `plateforme/src/js/principal.js`.

## 1. Le chemin complet
1. `navigator.getGamepads()` et téléphones : M:62-67, lu une fois par image par P:360-361 et P:427.
2. `lirePad` / `lireMoities` (M:112-151) puis `publier` : zone morte, seuils, appuis (M:165-177).
3. P:187-198 fabrique une manette « standard » par joueur : `axes: [x, y, 0, 0]`, boutons 0, 1 et « tiers ». Jeux `signes: true` (Cache Kayou, Kayou) : 10 boutons.
4. `hote.js:8` remplace `getGamepads` dans le cadre du jeu.
5. Le jeu relit cette manette avec **la même couche** : centrage et zone morte sont appliqués deux fois. Kayou a sa propre lecture (`kayou/plateforme.js`, `lisPads`).
6. Le jeu garde l'appui jusqu'au pas de simulation suivant (`j.garde`, `latence`, `tampon`) : bien fait dans les 8 jeux.

## 2. Ce qui marche, à garder
- **Retard ajouté : 0 image** (18 mesures sur 18, esquive). La plateforme lit avant le jeu dans la même image ; les jeux font lecture, calcul, dessin dans cet ordre.
- **8 manettes identiques** : 8 joueurs, 8 places, manettes distinctes jusque dans le jeu.
- Débranchement : pause, nom du joueur affiché, reprise ou remplacement par un ordi (P:233-238, 354-359).
- Diagonales : norme plafonnée à 1,00 au stick (même carré) et à la croix.
- Joy-Con : paire coupée en deux joueurs, SL/SR compris. Avec 4 emplacements, 4 paires font 8 joueurs.
- Vibration : présente dans les 8 jeux, relayée jusqu'à la vraie manette et au téléphone.
- Téléphones : un appui plus court qu'un envoi n'est jamais perdu (300/300 à 60 et 20 i/s, tenu 50 ms) ; stick relâché après 0,7 s de silence ; même place au retour.
- Quatre claviers sans touche en double (60 touches).

## 3. Problèmes, du plus grave au moins grave

### A. Zone morte de 35 %, sans remise à l'échelle (M:24, 168-169)
Radiale, ce qui est bien, mais énorme et avec un saut :

| Stick | 0,34 | 0,36 | 0,50 | 0,70 | 0,82 | 1,00 |
|---|---|---|---|---|---|---|
| Reçu par les jeux | 0 | **0,36** | 0,50 | 0,70 | 0,82 | 1,00 |
| Kayou (0,22 → 0,82 par-dessus) | 0 | 0,23 | 0,47 | 0,80 | 1,00 | 1,00 |

- Toute valeur entre 0 et 0,35 est impossible. À Château-Magnon, le viseur lancé ne descend pas sous environ 378 px/s (`partie.js:174`, 1080 × 0,35) : la visée fine est impossible au stick.
- Pas de zone morte extérieure : un stick qui plafonne à 0,82 donne 82 % de la vitesse à Speed Dino (`course.js:67`, `max * m`). Le commentaire de `kayou/entrees.js:34` signale justement ce cas sur Switch en Bluetooth.
- Ni courbe, ni sensibilité, ni réglage de zone morte, nulle part.

### B. Le centrage automatique prend un stick tenu pour le repos (M:86-92)
Dans les 2,5 s après l'apparition d'une manette, un stick immobile 0,7 s sous 0,6 devient le « zéro ». Mesuré : tenu à 0,55, la sortie tombe à **0,00** ; lâché, elle vaut **−0,55 pendant 0,7 s** (le personnage part à l'envers). Le jeu recommence cette mesure au départ de chaque chargement, même si la plateforme connaît la manette depuis longtemps. Le téléphone, dont les valeurs sont parfaitement stables, y est le plus exposé.
À l'inverse, une dérive de 0,40 apparue en cours de partie n'est jamais corrigée, ni un repos à 0,65.

### C. Deux manettes identiques peuvent s'échanger (P:65)
J1 et J2 débranchées, celle de J2 revient la première : le navigateur lui donne le numéro 0, et **elle prend la place de J1** (reproduit). Même `id`, aucun numéro de série dans l'API : impossible à deviner. Il faut demander.
Et la reprise n'est pas automatique : il faut un appui, puis « Reprendre ». C'est voulu et prudent, mais long pour une simple coupure Bluetooth.

### D. Stick droit et gâchettes jetés (P:195, M:68)
- Axes 2 et 3 toujours à 0 : **aucun jeu** ne reçoit le stick droit. Kayou sait pourtant viser avec (`kayou/entrees.js:62`, `jeu.js:107`), mais `kayou/plateforme.js` force `vx = vy = 0`.
- Gâchettes réduites à oui/non. Chromium déclare « enfoncé » dès 30/255, soit 12 % : effleurer une gâchette déclenche « tiers ». Le seuil 0,5 de M:68 ne sert donc pas.

### E. Réglage des boutons incomplet
- M:237-280 : 4 directions, 3 actions, pause ; gardé par modèle (`localStorage`), donc partagé par deux manettes identiques. Pas de profil par joueur ni par jeu.
- **Double action** dans les jeux `signes` (P:192-193) : action réglée sur le bouton 3, le jeu reçoit **0 + 3** (reproduit à Cache Kayou). L'ancien bouton 0 agit toujours.
- `oublierReglages` efface tout, pour toutes les manettes.

### F. Appuis très courts perdus quand l'image ralentit
Lecture par image, sans mémoire entre deux. Part des appuis perdus :

| Appui | 60 i/s | 30 i/s | 20 i/s | 10 i/s |
|---|---|---|---|---|
| 15 ms | 9 % | 54 % | 70 % | 85 % |
| 30 ms | 0 | 11 % | 40 % | 70 % |
| 50 ms | 0 | 0 | 0 | 51 % |

À 60 i/s ce n'est pas un problème pour un appui humain. Le remède principal est la fluidité. `rawgamepadinputchange` réglerait le cas, mais reste expérimental dans Chromium 159.

### G. Une manette vue deux fois crée deux joueurs
Steam ou un pilote peut montrer la même manette sous deux formes : **2 joueurs pour un appui** (reproduit). Kayou seul a un filtre de 70 ms (`kayou/entrees.js:50-57`) ; la plateforme non.

### H. Retours au joueur
- Essai des boutons (P:300-303) : texte « gauche + action », sans position du stick, sans numéro de bouton, sans stick droit, sans test de vibration.
- Manettes identiques non numérotées ; pas de « fais vibrer la mienne ».
- `Math.max(strong, weak)` (P:195) puis même force aux deux moteurs : 0,8/0,1 devient 0,8/0,8. Le téléphone ne reçoit que la durée.
- Aucun interrupteur de vibration sur la plateforme.

## 4. Identification
Reconnus par nom : Xbox, PS4, PS5 (Edge compris), Switch Pro, Joy-Con seuls et en paire. **8BitDo et Logitech affichent « Manette »** (M:153-163). Hors disposition « standard », une 8BitDo (`2dc8`) dépend du réglage manuel ; les tables de Chromium n'en traduisent aucune sous Windows ni Linux, et une seule sous Mac (Ultimate 2C Bluetooth). Conseil probable, à vérifier sur matériel : la mettre en mode Xbox ou Switch.
Les boutons sont lus par position (0 = bas). Sur Switch, « bas » est B : les dessins de losange évitent la confusion, à garder.

## 5. Limites du navigateur
- **Chrome jusqu'à 154 : 4 manettes. Chrome 155 (7 octobre 2026) et suivants : 8** (`kItemsLengthCap`, lu version par version ; 8 confirmé dans Chromium 159). Le texte « 4 ou 8 selon l'ordinateur » (P, `montrerReglages`) devrait dire « mets Chrome à jour ».
- Windows : l'idée « XInput, donc 4 manettes Xbox » ne correspond plus au code actuel, qui passe par Windows.Gaming.Input. **Je n'ai pas pu confirmer que 8 manettes Xbox marchent** : à tester sur le PC de jeu.
- Chrome lit le matériel toutes les 4 ms. Firefox et Safari non vérifiés.

## 6. Par jeu
Sauf mention : stick gauche analogique, 3 actions, 8 joueurs, aucune option de commande.

| Jeu | Actions | Analogique |
|---|---|---|
| Cache Kayou | 10 boutons | Cachés : vitesse fixe, **voulu** (ne pas trahir). Chasseur : oui |
| Dino-squive | sauter, pousser, aider ; bas > 0,55 = se baisser | Oui ; en diagonale basse, on se baisse |
| Cro-Maçon | prendre, foncer, chiper | Oui. **4 joueurs** |
| Château-Magnon | tirer, descendre, gigot/boue | Oui, mais viseur gêné par A |
| Ptéro-Squad | tirer, pousser, attraper | Oui |
| Kayou | tirer, taper, roulade, cri, emote | Oui, visée au stick droit coupée. **4 joueurs** |
| Speed Dino | objet, épaule, déraper | Oui ; dérapage en oui/non |
| Cro-Paumés | taper, prendre, lampe | Oui |

**Ce qui bloque 8 joueurs :** Chrome avant 155 ; Cro-Maçon et Kayou limités à 4 ; clavier limité à 4 places, dont une sur le pavé numérique, absent de beaucoup de portables. À 4 sur un clavier, beaucoup de claviers ordinaires ignorent des touches pressées ensemble (non testé) : à présenter comme dépannage, pas comme solution.

**Téléphones :** envoi à chaque mouvement, 15 ms minimum entre deux ; répété 2 fois ; aucun lissage, ce qui est bon pour le retard. Relais de secours : environ 8 envois par seconde, injouable pour l'action, à signaler à l'écran. Un seul stick transmis. `navigator.vibrate` n'existe pas sur tous les téléphones, iPhone notamment. Retard Wi-Fi réel non mesuré.

## 7. Conception visée
**Principe : une seule lecture, dans la plateforme ; les jeux reçoivent des valeurs finies.** Garder `hote.js`, les numéros de place, les Joy-Con et la pause.

**Stick, valeurs de départ :**
- zone morte radiale intérieure **0,15**, réglable 0,08 à 0,35 ;
- plein régime à **0,92** (0,80 pour Joy-Con et Switch Pro) ;
- `t = (n − 0,15) / (0,92 − 0,15)`, borné à 0-1, puis **t^1,3** ; direction gardée ;
- sensibilité = exposant : Douce 1,7, Normale 1,3, Directe 1,0 ;
- menus sur la valeur brute : entrée 0,60, sortie 0,40 (inchangé).

**Centrage :** seulement si le repos est sous **0,25**, stable 0,7 s, et une seule fois par manette. Au-delà, proposer « Recentrer ». Jamais dans la couche du jeu.

**Gâchettes :** valeur 0-1 transmise ; appui à **0,35**, relâche à **0,25**, sur `value` et non `pressed`.

**Manette transmise :** `axes [x, y, x2, y2]`, stick droit avec la même formule, marque `kayou: 1` pour que la couche du jeu ne retraite rien.

### Ordre des travaux
| # | Travail | Effort | Risque |
|---|---|---|---|
| 1 | Corriger B : seuil 0,25, pas de centrage dans le jeu | S | Faible |
| 2 | Courbe A et marque « déjà traité » ; mettre à 0 la zone morte de Kayou sous plateforme | M | Moyen : tous les jeux changent de toucher, revoir les seuils 0,2 / 0,3 / 0,55 |
| 3 | Corriger la double action (E) et le seuil des gâchettes (D) | S | Faible |
| 4 | Manettes identiques perdues ensemble : « Qui es-tu ? », chacun choisit sa couleur au stick | M | Faible |
| 5 | Reprise en un appui, avec décompte de 2 s | S | Faible |
| 6 | Filtre de doublon 70 ms à l'arrivée, avec message | S | Moyen : deux vrais amis peuvent appuyer ensemble ; ne filtrer que si les appuis coïncident encore ensuite |
| 7 | Stick droit transmis, visée de Kayou rendue ; ensuite viseur de Château-Magnon | M | Moyen |
| 8 | Écran d'essai : cercle du stick, boutons numérotés, « Vibrer », zone morte et sensibilité | M | Faible |
| 9 | Vibration à deux moteurs, choix Aucune / Douce / Forte | S | Faible |
| 10 | Profils par joueur et par jeu | L | Moyen : à faire seulement si demandé |
| 11 | Cro-Maçon et Kayou à 8 | L | Élevé : équilibre, cartes et caméra |

**Attendu après 1 et 2 :** sortie 0 à 0,15 ; 0,08 à 0,26 ; 0,36 à 0,50 ; 1 à 0,92. Retard toujours 0 image.

## 8. À vérifier sur du vrai matériel
1. 5 à 8 manettes Xbox sous Windows, Chrome 155 ou plus.
2. Joy-Con et Switch Pro en Bluetooth : valeur maximale et repos du stick.
3. 8BitDo dans chacun de ses modes.
4. Deux manettes identiques coupées puis rallumées.
5. Retard du téléphone sur le Wi-Fi de la maison.
6. Vibration des Joy-Con, séparés et réunis.

Sources : [gamepads.h](https://raw.githubusercontent.com/chromium/chromium/main/device/gamepad/public/cpp/gamepads.h), [sources manettes de Chromium](https://github.com/chromium/chromium/tree/main/device/gamepad), [norme Gamepad](https://w3.org/TR/gamepad), [sortie de Chrome 155](https://www.ghacks.net/2026/10/07/google-releases-chrome-155-with-247-security-fixes-four-of-them-rated-critical/).
