# Audit direction artistique et graphismes, Jeux Kayou

Captures « avant » : `/home/user/audit/avant/*.jpg` (1600×900). Scripts : `/home/user/audit/tests-art/`. Mesuré = relevé dans le code ou à l'exécution ; estimé = à vérifier sur une vraie carte graphique.

## 0. Verdict
Le socle a une vraie personnalité (têtes à gros nez, palette chaude, trait brun, typographie), à garder. Quatre choses le tirent vers l'amateur :
1. **Aucune profondeur optique.** Même netteté, même contraste du premier plan à l'horizon. Pas d'occlusion ambiante.
2. **Une seule lumière pour presque tous les jeux** : soleil haut à gauche, midi, sol beige ou vert pâle qui occupe la moitié de l'image.
3. **Des personnages riches en poils et pauvres en squelette** : ni coude, ni genou, ni paupières ou bouche mobiles.
4. **Des personnages trop petits en jeu.** Dans Kayou ou Speed Dino, ils font 60 à 100 px de haut et leurs 40 000 triangles sont invisibles.

## 1. Ce qui limite le rendu (`plateforme/commun/kayou3d.js`)
| Sujet | État constaté | Limite |
|---|---|---|
| Matière | Un `MeshStandardMaterial` modifié, 8 genres calculés dans le shader, rebord chaud. Ce n'est pas du toon, malgré le nom `toon()` | `DETAIL=.42` atténue tout. Ni carte d'environnement ni diffusion sous la peau : la pâte à modeler ressemble à du plastique mat |
| Relief | Normale tirée de `dFdx/dFdy(hD)` | Calcul par blocs de 2×2 pixels : **trame crénelée visible sur cheveux et fourrure** (`perso-gros-plan.jpg`, Joe et Tronik). Scintille sans doute en mouvement |
| Trait | Coque inversée, seconde passe du même maillage | Épaisseur en unités monde, donc variable à l'écran. Double les triangles. Entoure chaque mèche : cheveux brouillons |
| Lumière | Hémisphère 1,35, soleil 3,6, contre-jour 0,9 sans ombre | Ombres propres plates, aucun rebond coloré |
| Ombres | PCF, une carte 2048, demi-largeur 23 à 58 | Speed Dino : 116 unités sur 2048, soit environ 18 texels par unité. Bord identique partout, pas de contact |
| Tons | ACES, exposition 0,93, valable pour tous | Désature les couleurs vives des joueurs. Pas d'étalonnage par jeu |
| Post-traitement | **Aucun** : `rendu.render` direct | Ni halo, ni occlusion, ni flou de profondeur, ni étalonnage |
| Ciel | Couleur unie, dégradé CSS ou texture selon le jeu ; nuages à plat au Château | Pas de système commun. Plusieurs jeux ont un canevas transparent, ce qui complique le post-traitement |
| Animation | Rotation de 7 groupes rigides | Membres d'un seul tenant (l'avertissement est dans `LISEZMOI.md`), couture visible à l'épaule |

**Budget mal placé (mesuré, trait compris).** Un bonhomme à `finesse` 1 pèse **70 000 à 102 000 triangles et 30 appels de dessin** ; à 0,6, encore 35 000 à 45 000. Le T-Rex n'en a que 9 900. Un bras : 2 580 ; le corps avec sa fourrure : 17 800 ; la tête : 16 600. Images complètes : Cache Kayou 547 000 triangles, Kayou 814 000, Speed Dino **1 124 000** (450 à 480 appels). Une chevelure en gros volumes sculptés libère de quoi payer coudes, genoux et visage.

**Le second visage du site.** Sous 40 images/s pendant 2 s, `mesure()` baisse d'abord résolution et ombres, puis retire **le grain et le trait d'un coup**, et ne remonte jamais. Comparer `ptero-squad.jpg` et `rapide-ptero-squad.jpg`, `cache-cache.jpg` et `rapide-cache-cache.jpg`. Il est possible que Théo voie souvent cette version. **Aucune amélioration ne comptera si elle est coupée la première** : la qualité rapide doit être dessinée, pas subie (occlusion cuite et ombres de contact gardées, poils et résolution réduits d'abord).

## 2. Jeu par jeu
### Cache Kayou : `cache-cache`, `cache-cache-desert`
- **Fort** : le plus abouti. Composition étagée, silhouettes variées, humour, décors identifiables.
- **Faible** : sol uni, bords durs entre décor et sable, tapis posés comme des autocollants. Tout a la même saturation.
- **Personnalité** : carte postale de vacances, lumière franche, couleurs bonbon.
- **Top 3** : 1. sols vivants (traces, vaguelettes, herbes au pied des objets) ; 2. ombres mouvantes de palmes et de nuages ; 3. arrière-plan animé et adouci. **Ne jamais éclairer différemment un joueur caché de la foule.**

### Dino-squive : `esquive`, `esquive-desert`
- **Fort** : le meilleur potentiel de parallaxe, biomes distincts, T-Rex menaçant au bord.
- **Faible** : piste blanche et vide, bande basse perdue, arbres coupés net, saut identique pour tous.
- **Personnalité** : fuite de film d'aventure, poussière, contre-jour, urgence (Jurassic Park).
- **Top 3** : 1. premier plan flou qui défile vite, et cinq plans teintés par la distance ; 2. T-Rex à épaules et pattes visibles, sol qui tremble, poussière ; 3. course avec genoux, foulées et dérapages.

### Cro-Maçon : `cro-macons`, `-grotte`, `-neige`, `-volcan`
- **Fort** : lecture claire, grotte aux champignons lumineux très réussie.
- **Faible** : **ses biomes sont presque le même plan recoloré** (même enclos, même mare, mêmes chemins), exactement ce que Théo refuse. Symétrie de terrain de sport, cabane fantôme en fil de fer.
- **Personnalité** : chantier artisanal, bois chaud, copeaux, orage qui monte.
- **Top 3** : 1. cabane spectaculaire (étais, cordes, toit, pose avec rebond) ; 2. temps qui passe du beau à l'orage sur 10 minutes ; 3. sol de chantier qui s'use, copeaux et boue.

### Château-Magnon : `chateau-magnon`, `chateau-magnon-desert`
- **Fort** : tours lisibles, bois puis pierre, progression visible.
- **Faible** : soleil et nuages en découpe plate, moitié haute vide, tours clonées et alignées, mesas du désert reteintées en vert pour la jungle. Fiches et aide mangent le bas.
- **Personnalité** : siège épique et ridicule, soir doré, fumée, bannières.
- **Top 3** : 1. château asymétrique avec cour, passerelles, dégâts et feux ; 2. armée visible au loin dans la brume, puis heure qui avance par vague ; 3. vraie prise d'arme à deux mains.

### Ptéro-Squad : `ptero-squad`, `ptero-squad-1`
- **Fort** : silhouettes colorées, volcan voilé, sens du voyage.
- **Faible** : ciel vide, nuages en boules, sol trop présent pour un jeu de vol, cailloux gris peu dangereux sur falaises beiges.
- **Personnalité** : grand voyage aérien, une couleur dominante par époque (Scavengers Reign).
- **Top 3** : 1. mer de nuages éclairée et rayons ; 2. ailes souples, rémanence en bout d'aile ; 3. entrée de chef mise en scène, projectiles à cœur clair et bord sombre.

### Kayou : `kayou`, `kayou-2`
- **Fort** : sol gravé, matières de roche, touffes d'herbe. C'est la référence.
- **Faible** : grande surface beige, objets semés au hasard, halos d'ombre ronds trop larges qui font sale, joueurs perdus. Le panneau « SHOP » jure avec le français et masque les grottes.
- **Personnalité** : arène de gladiateurs en terre cuite, soleil dur, foule.
- **Top 3** : 1. arène composée (gradins, quatre territoires, relief de bord) ; 2. impacts qui marquent le sol, poussière volumétrique ; 3. joueurs plus présents : ombre de contact, rebord coloré, 15 % plus grands **à l'image seulement**.

### Speed Dino : `speed-dino`, `speed-dino-2`
- **Fort** : tracé net, bordures lisibles, eau dessinée.
- **Faible** : vue plongeante qui aplatit tout, eau en vitrail sans profondeur ni écume, piste sans matière, buissons en boules, vitesse absente à l'image. Le plus lourd et l'un des moins riches.
- **Personnalité** : grand prix forain, fanions, tribunes, boue.
- **Top 3** : 1. relief (talus, ponts, tribunes, arbres plus hauts que la piste) ; 2. vitesse : traces, gerbes, inclinaison des dinos, traînées ; 3. eau avec rive, écume et reflets. Alléger d'abord les cavaliers vus de haut.

### Cro-Paumés : `cro-paumes`, `cro-paumes-b`
- **Fort** : **la meilleure ambiance du site**. La lumière raconte, les lucioles marchent.
- **Faible** : lumière en cercles à plat (voile multiplié, sans ombre portée par la lampe), chemins qui se croisent en bandes translucides, mêlées illisibles, chiffres empilés.
- **Personnalité** : nuit inquiétante et tendre, bleu profond contre braise (Hollow Knight).
- **Top 3** : 1. lampe conique avec ombres d'arbres ; 2. brume basse, yeux qui brillent, champignons lumineux ; 3. feu de camp comme refuge visuel, aube qui se lève à la fin.

## 3. Socle commun ou travail par jeu
Attention à la source : `commun/kayou3d.js` est **fabriqué** depuis `kayou/*.js` et `commun/atelier/suite.js`, puis recopié dans chaque page. On modifie la source, on relance l'assemblage et on reconstruit les 8 jeux. Le jeu Kayou n'utilise pas `K.monde()` : le nouveau rendu doit y être branché à part. Cache Kayou a ses propres modèles (`modeles3d.js`).

Coût GPU estimé en 1600×900 sur puce intégrée.

| Chantier commun | Effet | Effort | Coût GPU | Risque |
|---|---|---|---|---|
| A. Relief par gradient analytique du bruit, au lieu de `dFdx` | Supprime la trame, matière nette | M | + faible | Faible |
| B. Pâte v3 : lumière enveloppante, fausse diffusion rouge, rebord orienté vers le contre-jour, traces de doigts | Vraie pâte à modeler | M | + faible | Moyen : tout change de teinte |
| C. Occlusion cuite par sommet dans `pose()` | Volume, assise des formes, reste en qualité rapide | M | ~0 | Faible ; temps de chargement |
| D. Ombre de contact douce sous chaque pied et objet | Personne ne flotte | S | ~0 | Faible |
| E. `K.ciel()` : dégradé, soleil, nuages, étoiles, silhouettes lointaines | Profondeur immédiate | M | + faible | Moyen : canevas transparents |
| F. Brume de hauteur et de distance, teintée par le soleil | Plans séparés | S | ~0 | Moyen : lisibilité |
| G. **Squelette articulé** : coudes, genoux, poignets, doigts, bassin | Saut de qualité le plus visible | **L** | **− si un maillage par perso** | **Élevé** |
| H. Visage : paupières, sourcils, bouche, regard vers l'action | Humour, émotion | M | ~0 | Faible |
| I. Cheveux et peaux en gros volumes, 12 000 à 15 000 triangles, plus une version lointaine | Plus lisible et plus rapide | M | **−− fort** | Moyen : ressemblance |
| J. Compositeur : occlusion d'écran, halo, étalonnage, vignette | Finition cinéma | L | + 2 à 4 ms | Élevé |
| K. Rayons de lumière en cônes additifs, poussières | Ambiance | S | + faible | Faible ; surdessin |
| L. Eau commune : fond, écume, reflets | Speed Dino, Cro-Maçon, Cache | M | + faible | Faible |
| M. Vent unique : herbes, palmes, fourrures, fanions | Le monde vit | S | ~0 | Faible |
| N. Particules v2 : fumée, éclats, débris, traces au sol | Impacts | M | + moyen | Moyen |
| O. Trait à épaisseur d'écran, limité à la silhouette | Finesse, moins de bruit | M | − | Moyen |

**Squelette (G).** Utiliser `SkinnedMesh`, déjà présent dans `three.js`. Donner aux os les noms actuels (`corps tete bg bd jg jd main`) : un os est un `Object3D`, donc les rotations et objets attachés des jeux continuent de marcher. Ajouter `coudeG/D`, `genouG/D`, `poignetG/D`, avec une flexion automatique dans les poses existantes. À adapter : `K.cuit()`, `teinte()`, le trait. Garder la **hauteur totale de 2,5** et les collisions.

**Proportions à valider par Théo.** Les jambes font environ 15 % de la hauteur. Proposition : 24 à 26 %, torse un peu raccourci, bras à deux segments, mains et nez conservés. La charte v2 dit « jambes de poulet » : lui montrer une image avant/après.

**Compositeur (J), à faire en dernier.** `ptero-squad`, `cro-macons` et `cache-cache` ont un canevas transparent. Le voile de Cro-Paumés multiplie l'image déjà étalonnée : dans une cible intermédiaire, son résultat changera. A, B, C, D, E et F donnent l'essentiel sans lui.

**Ordre conseillé** : I + A + C + D, puis G + H, puis B + E + F + M, un jeu pilote complet (**Dino-squive** : il exerce personnages, profondeur et bêtes), les sept autres, enfin J. Refaire les captures à chaque étape avec les mêmes scripts.

## 4. Lanceur
**Bon** : feu de camp, joueurs présents en vrai, titre fort, cartes lisibles, commandes évidentes.

**Faible** (`lanceur-accueil`, `-fiche`, `-manettes`, `-pause`) :
- Les cartes masquent le plus beau du décor. Les 8 jeux ont le même poids, 7 vignettes sont rognées en bandes de 144 px.
- Les joueurs sont tassés en bas ; les étiquettes J3 et J1 se chevauchent.
- Le feu est plat, en plein midi : il n'éclaire rien.
- La fiche est un formulaire : règles en puces, cinq réglages, image fixe.
- Avec 5 manettes, le panneau dépasse l'écran en bas. « Séparer L et R » s'affiche aussi pour des manettes Xbox.

**Proposition : « La veillée ».**
1. **Crépuscule.** Le feu éclaire vraiment les visages, ombres longues, étoiles, braises, silhouettes de dinos.
2. **Le décor devient le jeu visé.** Falaise du fond changée en peinture rupestre animée et éclairée. En 400 ms, ciel, lumière, son et bête passent à l'univers du jeu : nuit pour Cro-Paumés, fanions pour Speed Dino.
3. **Une grande scène et une frise.** Le jeu visé occupe environ 60 % de la largeur ; les autres deviennent huit pierres gravées en bas, chacune avec une silhouette et une couleur.
4. **Les joueurs réagissent** : ils regardent le jeu choisi, prennent son accessoire, le dernier vainqueur porte une couronne d'os.
5. **Fiche en deux temps** : grande scène, une phrase, trois gestes illustrés, gros bouton. Réglages repliés derrière « Régler ».
6. **Transition** : la caméra plonge dans la peinture et le jeu apparaît derrière. Pause et fin reprennent la couleur du jeu.

Effort L au total ; 1 et 5 sont M et rentables seuls. Une seule scène à paramètres, pas huit mondes chargés.

## 5. Bible artistique v3 (squelette)
**Promesse** : « Un monde miniature en pâte à modeler, éclairé comme un film. » Trois tests par image : je trouve mon joueur en une seconde ; je reconnais le jeu sans son titre ; je vois au moins quatre plans.

1. **Palette.** Encre #2A1710, os #FFF3D6, terre #C4552B, soleil #FFC93C communs. 60 % dominante du jeu, 30 % secondaire, 10 % accent. Les huit couleurs de joueurs sont interdites au décor en grande surface.
2. **Lumière.** Une clé, un rebond coloré, un contre-jour. Direction et heure propres à chaque jeu. Ombres colorées, jamais grises.
3. **Contraste.** Zone de jeu : valeurs moyennes et calmes. Joueurs : contraste le plus fort. Lointain : contraste divisé par deux et teinté.
4. **Matières.** Peau, poil, roche, bois, os, eau, chacune avec sa rugosité, son relief et sa réaction au contre-jour. Traces de doigts discrètes.
5. **Personnages.** 2,5 de haut, silhouette reconnaissable en noir, articulations, huit expressions, huit démarches.
6. **Animation.** Anticipation, action, dépassement, retour. Impact : 60 à 90 ms d'arrêt. Au repos : respiration, regard, clignement.
7. **Effets.** Forme d'abord, particules ensuite. Trois tailles d'impact. Danger #E2401F toujours doublé d'une forme. Pas plus de deux mots à l'écran par joueur.
8. **Composition.** Un biome change les formes et le relief, jamais seulement les teintes. Premier plan sombre, zone de jeu, décor proche, lointain, ciel. Un point focal par décor. Pas plus d'un tiers de sol nu.
9. **Transitions.** Rideau de poussière, main peinte ou plongée, 300 à 500 ms. Version calme si mouvement réduit.
10. **Qualité rapide.** Garder dans l'ordre : silhouette, ombre de contact, occlusion cuite, palette, brume. Couper d'abord post-traitement, rayons, densité, résolution.

| Jeu | Dominante / accent | Heure et lumière | Atmosphère | Signature visuelle |
|---|---|---|---|---|
| Cache Kayou | Bonbon turquoise / corail | Plein jour | Vacances, foule | Diorama animé |
| Dino-squive | Vert mousse / ambre | Contre-jour bas | Fuite, poussière | Premier plan qui défile |
| Cro-Maçon | Bois miel / bleu orage | Matin vers tempête | Chantier | Cabane qui s'élève |
| Château-Magnon | Pierre / or et rouge | Soir doré | Siège, fumée | Horde dans la brume |
| Ptéro-Squad | Ciel changeant / corail | Une heure par époque | Voyage, altitude | Mer de nuages |
| Kayou | Terre cuite / crème | Midi dur | Arène | Sol qui garde les coups |
| Speed Dino | Vert vif / rouge et blanc | Après-midi | Fête foraine | Boue et fanions |
| Cro-Paumés | Bleu nuit / braise | Nuit vers aube | Peur, refuge | La lampe |

## 6. Limites de l'audit
Images obtenues en rendu logiciel, horloge accélérée, joueurs tenus par des robots, baisse de qualité neutralisée dans une copie servie en mémoire. Les captures ne disent rien de la fluidité réelle. Dino-squive et Ptéro-Squad vus du haut, les vues téléphone et la plupart des biomes et époques n'ont pas été capturés. Images `rapide-*` : qualité basse volontaire.
