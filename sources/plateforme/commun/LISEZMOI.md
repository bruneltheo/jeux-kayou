# Kayou3D : les éléments communs, tirés du jeu de Théo

Dossier `plateforme/commun/`. Pour les voir : ouvrir `demo.html` (têtes, poses, bêtes, décor, foule). Son code sert d'exemple.

```html
<link rel="stylesheet" href="../plateforme/commun/style.css">
<script src="../plateforme/commun/three.js"></script>   <!-- THREE 0.188 complet, avec THREE.mergeGeometries -->
<script src="../plateforme/commun/kayou3d.js"></script> <!-- un seul nom global : Kayou3D -->
```
`plateforme/construire.py` met ces fichiers dans la page du jeu : garder les balises exactement sous cette forme. Rien n'est chargé d'internet, les polices sont dans `style.css`.
Ne pas modifier `kayou3d.js` ni `style.css` : ils sont fabriqués par `atelier/assembler.py`. Chaque jeu garde ses propres modèles dans son dossier.

Unités : un bonhomme fait environ 2,5 de haut et regarde vers +z. y est la hauteur. De profil vers la droite : `racine.rotation.y = Math.PI/2`.

## Le monde
`const K = Kayou3D, w = K.monde({ canvas, qualite:'auto', fov:20, ombres:30, fond:'#d8b06a', transparent:false })`
- `w.scene`, `w.cam` (à placer librement), `w.ciel`, `w.soleil`, `w.contre`, `w.rendu`.
- À chaque image : `w.mesure(ms)` (baisse la qualité si ça rame), `w.avance(dt)`, `w.dessine()`. À la taille : `w.taille(l, h)`.
- `w.suit(x, y, z)` : lumières et ombres suivent ce point, pour un décor qui défile. `ombres` est la demi-largeur couverte.
- `w.ambiance({ ciel, sol, forceCiel, soleil, force, contre, forceContre, direction:[x,y,z], fond, brume:[couleur, début, fin], exposition })`.
- `w.regle(0|1|2)` : belle, moyenne, rapide. `w.ecran(x,y,z)` : position en pixels, pour les textes.

## Le bonhomme
`const p = K.bonhomme(tete, { couleur, symbole, finesse })`
- `tete` : 0 Zozo, 1 Joe, 2 Théo, 3 Semos, 4 Mamie Silex, 5 Tronik, 6 Banana, 7 Rexy. De 8 à 19 : Zombinet, Cosmo, Barbe-Os, Paillette, Yéti, Piquito, Roi Kayou, Disco Dédé, Cocotte, Ninjaune, Champi, Zglorb.
- `couleur` : la peau de bête et le slip (joueur ou équipe). `symbole` : 0 à 7 ou son nom, dessiné sur le slip. Sans couleur, la tenue d'origine.
- `finesse` : 1 comme dans Kayou, 0.6 à huit joueurs, 0.35 pour une foule.
- `w.scene.add(p.racine)`, puis à chaque image `p.joue(nom, dt, { v, q, tenu, sens, n, force, fondu })`. `v` vitesse, `q` avancée 0 à 1 d'un geste bref, `tenu` arme en main, `n` numéro de danse ou d'emote.
- Poses : `repos marche court saut accroupi pousse porte porteDevant assis vise bande lance frappe toupie roule crie touche assomme tombe transporte scie corde nage fete salut danse emote`.
- Groupes à bouger soi-même après `joue` : `p.corps p.tete p.bg p.bd` (bras gauche, droit) `p.jg p.jd` (jambes) `p.main` (y ajouter un objet). Coudes `p.cg p.cd` et genoux `p.gg p.gd` se plient tout seuls selon la pose (table `COUDES` de `atelier/suite.js`) ; les changer après `joue` si besoin. `p.main` suit l'avant-bras droit ; un objet tenu à gauche s'ajoute à `p.cg`. `K.jambes(0.28)`, avant de créer les personnages, allonge les jambes ; il faut alors réduire l'échelle d'autant.
- `p.tient('Hache')`, `p.teinte('#ff0000', .5)` (éclair de couleur, `0` pour l'enlever), `p.taille(1.5)`, `p.evolue(niveau, sur)` (bijoux et muscles), `p.jette()`.
- `K.anneau(couleur)` au sol, `K.pastille(symbole, couleur)` au-dessus de la tête, `K.JOUEURS`, `K.SYMBOLES`, `K.traceSymbole(ctx, nom, x, y, r)`.
- `K.objet(nom)` : une arme ou un outil, voir `K.FORMES`. `K.pantin()`.

## Les bêtes
`const b = K.bete('rex'|'raptor'|'ptero'|'trice'|'mammouth'|'sanglier', { finesse, couleurs })`, puis `b.anime(dt, { v, gueule })`. Dans Kayou le raptor est à l'échelle 0.46. `K.bipede(corps, taches, ventre, plumes)` pour d'autres dinos à deux pattes, `K.patteDe` et `K.oeil` pour en fabriquer.

## Fabriquer ses modèles
Une forme : `K.M(geometrie, couleur | [côtés, dessus], [x,y,z], [rx,ry,rz], échelle, genre)`. Un modèle : `K.pose([formes], { trait: K.TRAIT })`, tout soudé en un seul maillage avec son trait.
- Géométries : `boule tube cone boite pilule tour boyau dalle caillasse`. `K.G(genre, geo)` fixe la matière.
- Renvoient déjà une forme finie, à mettre telle quelle dans la liste : `pic` et `meche`. Renvoient une liste, à étaler avec `...` : `mesa herbe agave buisson fleurs`.
- Genres : 0 lisse, 1 roche, 2 peau, 3 poils, 4 bois, 5 pierre taillée, 6 os, 7 sable. `K.GENRES.set('#couleur', 2)` donne une matière à une couleur.
- `K.avecFinesse(.5, () => monModele())` allège les géométries ci-dessus.
- `K.matiere({ ... }, genre)` pour un sol ou une texture, `K.toon({ color })` uni, `K.lueur(couleur, opacité, additif)` pour ce qui brille, sans trait.
- Traits : `TRAIT_FIN` petits objets, `TRAIT` personnages, `TRAIT_GROS` grandes bêtes et falaises.

## Le décor
Objets prêts : `K.rocher(rayon, n)`, `K.pilier(n)`, `K.cactus(échelle)`, `K.crane(échelle)`, `K.touffeHerbe(x, z, r)`, `K.solPeint(l, h, { cercle, couleur })`. Ajoutent dans un parent : `K.torche(parent, x, z, h)`, `K.ombreSol(parent, x, z, r)`. Ajoute à une liste : `K.murDalles(liste, x0, x1, z0, z1, haut)`. Neige : `K.neige(0 à 1)`.

## Beaucoup de monde
`const f = K.cuit(p.racine)` fige la pose en une seule forme. `const g = K.instances(f, n, { ombre:false })` en dessine n avec leur trait : `g.place(i, x, y, z, ry, échelle)`, `g.teinte(i, couleur)`, `g.combien(k)`, `g.maj()`. Pour faire marcher une foule, cuire 6 poses et répartir les gens entre elles, voir la vue « foule » de `demo.html`. Marche aussi pour les tirs et les ennemis.

## Les effets
`const fx = K.effets(w.scene)`, `fx.vit(dt)` à chaque image, `fx.secousse` pour trembler la caméra. `fx.boum(x,z,r)`, `fx.etoile(x,y,z,couleur,taille)`, `fx.onde(x,z,r,couleur)`, `fx.eclate(x,y,z,couleurs,n,force,taille,durée)`, `fx.poussiere(x,z)`, `fx.arcCoup({x,z,a}, portée, sens)`, `fx.eclairCiel(x,z)`. Ils sont pensés dans le plan du sol ; `etoile` et `eclate` marchent aussi de profil.

## L'interface
Classes de `style.css`, toutes en `k-` : `k-page k-titre k-sous k-gros k-doux k-tablette k-carte k-bandeau k-voile k-fiche k-info k-barre k-touche k-cri k-annonce k-bulle`. `--c` est la couleur du joueur. Polices : `Titre` et `Texte`.

## Les bruitages
Kayou a 1,2 Mo de vrais sons libres de droits dans `kayou/enregistrements.js`, joués par `kayou/sons.js`. Un jeu peut recopier ceux qui lui servent.

## Visages

Paupières, regard, sourcils et bouche bougent tout seuls : `p.joue(pose, dt)` choisit l'humeur de la pose, fait cligner les yeux et promène le regard au repos.
Pour forcer : `p.joue(pose, dt, { humeur: 'peur', regard: [x, y] })`, x et y de -1 à 1.
Humeurs : neutre, content, rire, colere, effort, concentre, peur, surpris, mal, sonne, triste, cri, dort, honte, nargue. Elles sont décrites dans `HUMEURS` (kayou/modeles.js).

La longueur des jambes est `JAMBES` dans kayou/modeles.js (0.28 ; 0 rend les anciennes jambes). La taille totale ne change pas.
Tests : `node plateforme/tests/visages.js`.

## Paysages et sols vivants
- `K.paysage.horizons(parent, plans)` : des reliefs en profondeur derrière la scène (forêt, canyon, volcans, sommets, sapins, ville...). Appeler `va` à chaque image, `jette` en partant. Le même module fournit `nuages`, `astre`, `rayons`, `nuee` et `ruban`.
- `K.creeSol(scene, { n, duree, y })` : marques au sol réutilisées, sans rien créer en pleine partie. `marque(x, z, rayon, { type, a, couleur, force })`, type 0 pour un cratère, 1 pour une traînée.
- `K.effets(scene).sol(options)` : active ces marques pour un jeu ; chaque choc marque alors le sol tout seul.
- `K.ombresNuages(parent, options)` : ombres de nuages au ras du sol, avec `va(t, force)`.

Propres à un jeu : la lumière de Cro-Paumés (`cro-paumes/src/scene.js`, calculée à demi-résolution), le sol de Cache Kayou (`cache-cache/vivant.js`), les terrains de Cro-Maçon (`cro-macons/src/terrains.js`) et l'habillage de Speed Dino (`speed-dino/src/habillage.js`).

Règle de Cache Kayou : aucun effet ne passe devant la foule ni n'éclaire un personnage différemment d'un autre.
