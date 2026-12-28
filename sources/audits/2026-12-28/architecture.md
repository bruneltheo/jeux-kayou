# Audit architecture et code, Jeux Kayou

Lecture seule de l'instantané `/home/user/instantane`. Essais lancés dans une copie sous `/tmp`, sans accès réseau pour le navigateur. **V** = vérifié (lecture ou exécution), **S** = suspecté. `principal.js` = `plateforme/src/js/principal.js`.

> **L'instantané n'est plus à jour.** Dans `/mnt/project-files`, Cro-Maçon est déjà à `MAX = 8` et Kayou passe à `MAXJ`. Leur catalogue y est encore à `max: 4`. Les limites ci-dessous décrivent l'instantané et le site publié.

## 1. Les huit jeux

Tous utilisent three.js **r188**. Sept jeux embarquent le fichier commun (767 586 o, md5 `572adb0f`) et `kayou3d.js` (101 277 o, `3830b067`). Kayou a sa version réduite (599 266 o, `b22757ae`) et ses propres modèles, dont `kayou3d.js` est extrait.

| Jeu | Modules propres | Simulation | Collisions | États | Max |
|---|---|---|---|---|---|
| Cache Kayou | jeu, moteur, rendu, decors(3d), modeles3d, looks, vignettes, signes | fixe 1/60 (`jeu.js:340`) | cercles + bords (`moteur.js:104`) | `etape` : accueil, salon, decor, arme, yeux, looks, manche, bilan, podium | 8 (`jeu.js:7`) |
| Dino-squive | main, monde (côté), haut (dessus), scene3d, dinos3d | fixe 1/120 (`main.js:134-136`) | écarts par axe (`monde.js:189-237`), distances en vue du haut | salon, course, fin | 8 (`main.js:3`) |
| Cro-Maçon | principal, partie, carte, robots, rendu, formes | fixe 1/60 (`principal.js:435`) | rectangles/ellipses + champs de distance (`carte.js:61,207-213`) | `ecran` : salon, jeu, fin | **4** (`principal.js:8`) |
| Château-Magnon | main, partie, scene3d, chateau3d, decor3d, dinos ×2, armes3d | fixe 1/60 (`main.js:132`) | distance point-segment et boîtes (`partie.js:107,238`) | salon, jeu, fin ; joueur : tour, sol, vol… | 8 (`main.js:3`) |
| Ptéro-Squad | main, monde, scene3, modeles, decors, outils | fixe 1/60 (`main.js:123`) | distances 2D | salon, jeu, fin ; `phase` décollage, vagues, tunnel… | 8 (`main.js:3`) |
| Kayou | 19 scripts globaux + plateforme.js | **variable, sous-pas ≤ 1/60 environ, dt lissé** (`menus.js:102-103`) | cercles, 4 passes (`jeu.js:118`) | `etat.mode` : menu, salon, essai, jeu, fin | **4** (`jeu.js:20`) |
| Speed Dino | main, course, circuits, releve, scene, modeles, dinos3d, telephone | fixe 1/60 (`main.js:110`) | cercles + piste (`course.js:93-99`) | salon, choix, course, fin | 8 (`main.js:3`) |
| Cro-Paumés | main, partie, carte, scene, modeles, dinos3d, telephone | fixe 1/60 (`main.js:72`) | distances + champ sur grille (`partie.js:58-60`) | salon, intro, jeu, fin | 8 (`main.js:3`) |

La simulation est séparée du rendu presque partout, d'où des essais sans navigateur. Le dt d'image est borné à 0,1 s ; sous 10 images/s, le jeu ralentit.

**Protocole (V).** Les huit traitent demarrer, pause, reprendre, arreter, son et remplacer, et vérifient `e.source`. Seuls Speed Dino et Cro-Paumés traitent `duTelephone`. `kayou:reprise` est documenté, mais la plateforme l'ignore (`principal.js:218-224`).

### Ce qui bloque 8 joueurs
- **Kayou** : 4 joueurs créés (`jeu.js:20`), 4 couleurs (`skins.js:45`), 4 grottes aux coins (`monde.js:77`), 4 salles d'essai (`essai.js:2`), et `plateforme.js:27,29,42`. C'est du contenu, pas une constante.
- **Cro-Maçon** : `MAX`, 4 symboles et têtes (`rendu.js:35-39,247,408`), quantités plafonnées à 4 (`partie.js:32`), 4 chantiers (`carte.js:179`).
- **Plateforme** : `max: 4` pour ces deux jeux (`catalogue.js`), 8 places partout ailleurs. Quatre équipes au plus ; Château-Magnon n'en a que deux (`main.js:301`, `equipe % 2`).
- **Téléphones** : 8 lus (`telephone-hote.js`, `MAX`), 12 admis (`telephone-liaison.js:61`).

## 2. Lanceur, iframe, assemblage

**Cycle de vie (V).** Ouvrir une fiche charge déjà l'iframe (`principal.js:151`), au ralenti (1 image sur 6, `hote.js`). `kayou:pret` autorise `demarrer`. La pause fige `requestAnimationFrame` et suspend les contextes audio. Rejouer garde la page ; quitter fait `iframe.remove()` (`:156`).

- **Mémoire (S)** : à la sortie, ni `kayou:arreter`, ni libération WebGL ; tout dépend du ramasse-miettes. Le lanceur garde son propre contexte 3D. `tests/memoire.js` existe pour le mesurer, mais ne couvre que 6 jeux.
- **Délai (V)** : 15 s sans `pret` ouvre « Le jeu ne répond pas » (`:429`). Après le départ, plus aucune surveillance.

**Chaîne** : `<jeu>/build.py` → HTML autonome → `plateforme/construire.py` → `site/` → `telephone/publier.py` → dépôt.

**Bonne nouvelle (V)** : j'ai tout réassemblé. Les 8 HTML de jeu produits par un script, `kayou3d.js` et le site sont identiques à l'existant, hors numéros `?v=` et une balise description.

**Points fragiles (V)**

| Endroit | Risque |
|---|---|
| `construire.py`, `SOURCES` | Prend les HTML déjà produits sans relancer les `build.py` : source modifiée et jeu périmé passent sans alerte |
| `couche_commune` | Remplace `manettes.js` en cherchant ses 60 premiers et derniers caractères : changer l'en-tête commun casse les copies non recopiées |
| `reunir` | Remplace `url(...)` par expression régulière dans toute la page, JS compris ; n'échappe pas `</script` |
| `assembler.py` | Une trentaine de découpes littérales dans le code de Kayou. `change` s'arrête proprement, mais `entre` peut découper au mauvais endroit |
| `esquive/build.py:2` | Chemin absolu `/mnt/project-files` |
| `publier.py` | Efface tout le dépôt sauf `.git` et `README.md` : **y mettre les sources ou une CI les détruirait** |
| Branche servie | `protocole.md` dit `gh-pages`, `publier.py` dit `main` ; la copie locale n'a aucune branche `gh-pages`. À confirmer |

## 3. Duplication et code mort

| Élément | Copies | Constat |
|---|---|---|
| three.js + kayou3d.js | lanceur, 7 jeux, page téléphone Speed Dino | 868 863 o par page (≈233 Ko gzip). **≈6,95 Mo sur 12,7 Mo de `jeux/`** |
| Copies de `commun/` | Château, Ptéro | Identiques aujourd'hui, à recopier à la main |
| `manettes.js` | 9 copies | 6 au contenu commun (`0214bc88`) ; **3 anciennes** (`096f6887` : Château, Cro-Maçon, Dino-squive), sans `autresPads` ni « Téléphone ». Corrigé à l'assemblage, donc effet limité au jeu ouvert seul |
| `dinos3d.js` de Dino-squive | 4 × 14 556 o, identiques (`06c36fae`) | Château l'appelle `dinos-esquive.js` ; son `dinos3d.js` est **un autre fichier** (`eb566ce2`) : nom trompeur |
| `sons.js` | 2 × 272 470 o (`0f017469`) | Speed Dino, Cro-Paumés |
| `dessin.js` | 4 variantes de jeu | 32 à 52 lignes communes avec Dino-squive : divergence par copie |
| `main.js` | 5 jeux | Jusqu'à 66 lignes longues identiques par paire : salon, réglage de manette, équipes, pause, `demarrer` |

**Inutilisé (V)** : polices `fredoka` et `lilita` publiées sans être citées (26 Ko), et les six fichiers de `esquive/polices` et `cro-macons/polices`. Archives `ancien*` : 13,2 Mo, dont 10,5 Mo dans `telephone/anciens`. Le commentaire de `catalogue.js` cite un `vignettes.js` absent de `src/js`.

**Textes périmés (V)** : « Sept petits jeux » (`publier.py`, README), « six jeux » (`index.html`).

## 4. Versions et essais

- **Dans git** : seulement le site assemblé, 5 commits du même jour. **Aucune source, aucun essai, aucun script.** Les sources vivent dans un dossier partagé où plusieurs fils écrivent ; l'historique se résume à des dossiers « archives ». C'est le premier risque du projet : pas de retour arrière ni de fusion, et l'écart constaté en tête le montre.
- `deposer.sh` détecte des changements concurrents, pour la plateforme seulement.
- **Essais** : environ 70 scripts Node/Playwright, sans `package.json`, sans lanceur commun ni CI. Beaucoup impriment des chiffres sans verdict ; Playwright est appelé par chemin absolu.

| Essai | Résultat ici |
|---|---|
| `plateforme/tests/manettes.js` | Passe |
| Simulations Dino-squive, Ptéro-Squad | Se terminent |
| Simulations Château, Cro-Paumés | Donnent des résultats, coupées à 25 s |
| Simulation Speed Dino | Rien en 25 s : non concluant |
| `plateforme/tests/robot.js`, `quitter.js` | Non concluant, délai atteint |
| `telephone/essai/*` | 5 sur 7 appellent `/home/user/essaisrv`, absent ; `peer`, `ws`, `aedes` non installés |

## 5. Bugs et risques

| # | Gravité | Constat | Statut |
|---|---|---|---|
| 1 | **Haute** | **Joueur inerte après « Recommencer ».** Manette perdue → « Un ordi remplace » → pause → Recommencer : `demarrer()` (`principal.js:172`) ne remet pas `j.remplace` à faux et ne renvoie pas `remplacer`. `reprendre()` (`:238`) saute ce joueur. Le jeu reçoit un humain sans manette, immobile toute la partie | **V, reproduit** avec Ptéro-Squad |
| 2 | **Haute** | **Panne silencieuse.** Dino-squive, Château, Ptéro, Speed Dino et Cro-Paumés avalent les erreurs de boucle et n'en écrivent qu'une (`enPanne`). Une erreur répétée fige la partie sans message. Seul Cache Kayou revient au salon après 30 erreurs (`jeu.js`, `secourir`) | V (lecture) |
| 3 | Moyenne | **Relais publics.** Le secours utilise trois serveurs MQTT publics, sans chiffrement applicatif ni authentification. Les sujets sont `jeux-kayou-<code>/…` : qui voit ou devine un code peut envoyer des appuis ou prendre des places. Noms choisis et boutons y passent en clair pour le relais. Le code est conservé d'une visite à l'autre | V pour la conception, S pour l'écoute par joker (non testée) |
| 4 | Moyenne | Trois connexions aux relais et une à PeerJS s'ouvrent à chaque visite, même sans téléphone (`principal.js:8`) | V |
| 5 | Moyenne | La page téléphone reçoit le `?v=` du **jeu** (`ecranJeu`, `:282`). Corriger seulement `telephone.html` laisse l'adresse inchangée : ancienne version possible en cache | V |
| 6 | Moyenne | Aucune gestion de `webglcontextlost` hors de three.js : un changement de carte graphique ou un manque de mémoire peut donner un écran noir | V pour l'absence, S pour l'effet |
| 7 | Faible | `postMessage(…, '*')` partout, et `e.source` vérifié sans `e.origin`. Risque réduit : iframes de même origine ; mais un site tiers peut encadrer un jeu et le piloter | V |
| 8 | Faible | Images non versionnées : vignette ancienne possible après mise à jour | V |

Points solides : pages de téléphone filtrées aux deux bouts, noms échappés, sauvegarde contrôlée (`lireGarde`).

## 6. Recommandations

**Pas de réécriture.** Simulation à pas fixe, isolation par iframe et protocole commun fonctionnent. Rien dans les constats ne justifie un moteur ou un bundler. Dans l'ordre :

| # | Changement | Bénéfice | Effort | Risque | Migration |
|---|---|---|---|---|---|
| 1 | **Mettre les sources sous git**, dans un dépôt ou une branche à part du site | Retour arrière, travail à plusieurs, comparaison | S | Très faible | Importer l'état actuel sans `ancien*`, étiqueter, puis une branche par fil. Ne pas viser le dépôt du site avant d'avoir changé l'effacement de `publier.py` |
| 2 | **Corriger les bugs 1 et 5** | Partie jouable après une déconnexion | S | Faible | Renvoyer `remplacer` après `demarrer` pour chaque `j.remplace` ; hacher la page téléphone à part. Ajouter l'essai de reproduction |
| 3 | **Message `kayou:erreur`** et signe de vie | Plus de partie figée sans explication | S | Faible | `hote.js` est déjà injecté partout : il écoute `error` et compte les images. Les boucles qui avalent l'erreur appellent une fonction commune après 30 échecs ; la plateforme montre l'écran existant |
| 4 | **Une commande unique** : assembler chaque jeu, le site, puis essais rapides | Fin des HTML périmés | S/M | Faible | `construire.py` lance les `build.py`, chemins relatifs. Référence disponible : la sortie doit rester identique à l'octet |
| 5 | **three.js et kayou3d.js partagés** en `<script src="../js/…?v=">` sur le site | ≈6,9 Mo de moins à servir, cache commun | S/M | Moyen : ordre de chargement, jeu ouvert seul | À l'assemblage seulement ; garder les HTML autonomes. Commencer par un jeu, exclure Kayou |
| 6 | **Extraire un module `salon.js`** : `demarrer`, équipes, pause, réglage | Une correction au lieu de cinq | M | Moyen | D'abord le branchement plateforme, un jeu à la fois. Ne pas toucher aux règles |
| 7 | `package.json`, lanceur d'essais, CI | Régressions vues avant publication | M | Faible | Commencer par `manettes.js`, les simulations avec seuils, puis un « démarre, pause, rejoue, quitte » pour les 8 jeux |
| 8 | Relais ouverts à la demande, code renouvelable et plus long, jeton par téléphone | Moins d'exposition | M | Moyen : reconnexion automatique | Ouvrir à la première demande de QR, ou au retour si un téléphone était relié |

À faire ensuite, si les mesures du lot performance le confirment : libération WebGL explicite à la sortie. Huit joueurs dans Kayou et Cro-Maçon : travail déjà en cours, à verser dans git avant fusion ; changer `catalogue.js` en dernier.

**Non vérifié** : site en ligne, branche réellement servie, vraies manettes et vrais téléphones, mémoire sur machine réelle.
