# Intégrer Kayou

Page : `kayou/index.html`, avec ses fichiers voisins. Kayou est resté tel que Théo l'a fait. Seul ajout : `plateforme.js`, chargé en dernier, qui ne fait rien quand le jeu est ouvert seul.

- `construire.py` : ajouter `'kayou': ['kayou/index.html']` et ne pas passer par `couche_commune()`. Kayou n'utilise pas `creerEntrees` et lit les manettes « standard » de la plateforme.
- `signes: true` est nécessaire : Kayou utilise les boutons 0 à 7, 10 et 11. La pause reste à la plateforme.
- 1 à 8 joueurs, `solo` seulement (détails en bas). Avec un seul participant, Kayou ajoute lui-même un ordi.
- `tete` est le numéro du skin, dans l'ordre commun. `couleur` et `symbole` sont affichés.
- Vignette : `vignette.jpg`, 960 x 600.
- Durée mesurée entre quatre ordis : 5 vies 2 min, 10 vies 4 min, 15 vies 6 min, 25 vies 10 min.
- À la première partie, chacun s'entraîne dans sa salle puis se dit prêt en gardant le bouton du haut. Le bouton « Armes, pouvoirs, dinos… » y ouvre les options de Kayou. « Rejouer » relance directement la partie.

Entrée de catalogue essayée :
```js
{
  id: 'kayou', fichier: 'jeux/kayou.html', nom: 'Kayou', accroche: 'Meurs, évolue, cogne', centre: 240, signes: true,
  min: 1, max: 8, duree: '5 à 15 min', tiers: 6,
  regles: ['Sois le dernier debout. À chaque mort, tu ressors de ta grotte avec une arme plus forte.', 'Un coup de près fait aussi mal qu\'un tir, même à mains vides. La roulade esquive tout.', 'Attrape les pouvoirs qui flottent, cache-toi dans les hautes herbes, fuis les dinos.'],
  commandes: [['gauche', 'Lancer, tirer'], ['second', 'Taper'], ['action', 'Roulade'], ['haut', 'Crier'], ['signes:2', 'Emote']],
  robots: (n) => Math.max(0, 4 - n),
  options: [
    modes('solo', 'solo'),
    { id: 'partie', nom: 'Règle', valeurs: [['niveaux', 'une arme par vie'], ['seul', 'lance-pierre']], defaut: 'niveaux' },
    { id: 'niveaux', nom: 'Vies', valeurs: [[5, '5 vies'], [10, '10 vies'], [15, '15 vies'], [25, '25 vies']], defaut: 10 },
    { id: 'ordis', nom: 'Niveau des ordis', valeurs: [['facile', 'facile'], ['normal', 'normal'], ['difficile', 'difficile'], ['enrage', 'enragé']], defaut: 'normal' },
    { id: 'entrainement', nom: 'Entraînement', valeurs: [['oui', 'avant la partie'], ['non', 'sans']], defaut: 'oui' },
  ],
}
```
Deux détails d'affichage à régler côté plateforme : `haut` montre « stick ↑ » alors qu'ici c'est le bouton du haut, et la fiche déborde en bas à 960 x 540.
Touches : clavier 1 et 2 gardent celles de Kayou (F, G, Espace, R, T, Y ; K, L, M, P, O, I ou pavé), clavier 3 : U tirer, O taper, N roulade, H crier, B danser, P emote, clavier 4 : pavé 7, 9, 0, 1, 3, point.

Essais : `node essais/plateforme.js claviers`, `manches`, `seul` ou `durees 5,10`.

## Coups de près (demande de Théo, 26 décembre)

Part de vie enlevée à un adversaire du même niveau, partie en 25 vies. Avant : 14 à 18 % avec l'arme, 0 % à mains vides et 0 au lance-pierre.

| Niveau | Arme | Un tir | Un coup avec l’arme | À mains vides |
|---|---|---|---|---|
| 1 | Caillou | 29 % | 29 % | 23 % |
| 2 | Œuf pourri | 19 % | 27 % | 22 % |
| 3 | Rocher | 37 % | 41 % | 33 % |
| 4 | Boomerang | 24 % | 28 % | 22 % |
| 5 | Fronde | 21 % | 27 % | 22 % |
| 6 | Bolas | 28 % | 31 % | 25 % |
| 7 | Lance | 53 % | 45 % | 36 % |
| 8 | Hache | 52 % | 45 % | 36 % |
| 9 | Sarbacane | 66 % si tout touche | 42 % | 34 % |
| 10 | Fourche | 47 % | 45 % | 36 % |
| 11 | Harpon | 39 % | 42 % | 33 % |
| 12 | Noix de coco | 40 % | 42 % | 34 % |
| 13 | Arc | 34 % | 36 % | 29 % |
| 14 | Glaçon | 46 % | 45 % | 36 % |
| 15 | Ruche | 43 % | 45 % | 36 % |
| 16 | Arbalète | 43 % | 45 % | 36 % |
| 17 | Catapulte | 33 % | 35 % | 28 % |
| 18 | Triple arc | 99 % si tout touche | 45 % | 36 % |
| 19 | Crache-feu | 9 % | 45 % | 36 % |
| 20 | Tromblon | 100 % si tout touche | 45 % | 36 % |
| 21 | Pistolet | 25 % | 32 % | 26 % |
| 22 | Dynamite | 52 % | 45 % | 36 % |
| 23 | Canon | 62 % | 45 % | 36 % |
| 24 | Bazooka | 62 % | 45 % | 36 % |
| 25 | Gun | 18 % | 45 % | 36 % |
| 1 | Lance-pierre | 25 % | 25 % | 25 % |

Troisième coup (toupie) : un quart de plus. Champignon : moitié plus fort, au lieu de deux fois. Vérifier : `node essais/plateforme.js coups` ou `equilibre`.

## De cinq à huit joueurs (demande de Théo, 28 décembre)

- Jusqu'à quatre, rien ne change. À cinq et six l'arène grandit de 13 %, à sept et huit de 25 %, avec une grotte par joueur, plus de décor, d'objets et de pouvoirs (`regleArene` dans monde.js, `MAXJ` dans donnees.js).
- Entraînement : quatre cases, puis six, puis neuf. Fiches : quatre en haut et quatre en bas ; celle qui cache un joueur devient transparente.
- Claviers : quatre au plus, les autres joueurs avec une manette ou un téléphone.
- `robots: (n) => Math.max(0, 4 - n)` peut rester : on complète à quatre, et le choix des ordis monte jusqu'à huit.
- Vérifier : `node essais/plateforme.js foule 8` (ou 5, 6, 7), `salon`.
