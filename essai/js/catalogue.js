/* Les jeux de la plateforme. Pour en ajouter un : une page dans jeux/, une entrée ici, une vignette dans vignettes.js. */
const COULEURS = ['#f0382b', '#3f7bff', '#ffc91f', '#3be02c', '#a05aff', '#ff8a1f', '#1fd6d0', '#ff3fa8'];
const SYMBOLES = ['rond', 'triangle', 'carre', 'etoile', 'losange', 'croix', 'lune', 'goutte'];
const MAX_JOUEURS = 8;

// Solo ou équipes : valeurs communes du réglage « mode », voir protocole.md.
const MODES = { solo: 'Chacun pour soi', 'equipes:2': '2 équipes', 'equipes:3': '3 équipes', 'equipes:4': '4 équipes', ensemble: 'Tous ensemble' };
const modes = (defaut, ...l) => ({ id: 'mode', nom: 'Mode', valeurs: l.map((v) => [v, MODES[v]]), defaut });
const EQUIPES = [{ nom: 'Rouges', c: '#f0382b', f: '#a8231a' }, { nom: 'Bleus', c: '#3f7bff', f: '#2350b8' }, { nom: 'Jaunes', c: '#ffc91f', f: '#8f6400' }, { nom: 'Violets', c: '#a05aff', f: '#6a2fc0' }];

const JEUX = [
  {
    id: 'cache-cache', fichier: 'jeux/cache-cache.html?v=f4b8d861', nom: 'Cache Kayou', accroche: 'Fonds-toi dans la foule', centre: 252, signes: true,
    min: 2, max: 8, duree: '5 à 20 min', tiers: 5,
    reglesSi: ['partie', 'desert', ['Tout le monde est un caillou : au chasseur de trouver les vrais joueurs, 50 points chacun.', 'Un caillou qui roule se remarque : déplace-toi pendant les tempêtes de sable.', 'Fais des signes, colle le chasseur et survis pour marquer des points.']],
    regles: ['Chasse à ton tour, ou avec toute ton équipe : chaque joueur trouvé vaut 50 points.', 'Caché, tu gagnes en faisant des signes, en touchant le décor et surtout en collant le chasseur.', 'Tous les cachés crient à 1 minute, 30 et 10 secondes. Immobile 12 secondes, tu éternues !'],
    commandes: [['action', 'Tirer, imiter la foule'], ['second', 'Crier, viser'], ['signes:0', 'Saluer, rire'], ['signes:1', 'Chanter, sauter, péter, siffler'], ['signes:2', 'Courbette, pirouette']],
    robots: (n) => Math.max(0, 4 - n),
    options: [
      modes('solo', 'solo', 'equipes:2', 'equipes:3', 'equipes:4'),
      { id: 'partie', nom: 'Cachette', valeurs: [['foule', 'dans la foule'], ['desert', 'cailloux du désert']], defaut: 'foule' },
      { id: 'foule', nom: 'Difficulté', valeurs: [[1, 'peu de monde'], [2, 'normale'], [3, 'beaucoup de monde']], defaut: 2 },
    ],
  },
  {
    id: 'esquive', fichier: 'jeux/esquive.html?v=09f7633f', nom: 'Dino-squive', accroche: 'Fuis les dinos, bouscule', centre: 330,
    min: 1, max: 8, duree: '5 à 15 min', tiers: 5,
    regles: ['Les dinos chargent, le T-rex suit : saute ou baisse-toi !', 'Pousse tes rivaux, aide ton équipe, vole des vies.', 'La dernière équipe debout gagne la course. En solo, le dernier debout ; tous ensemble, c’est la distance qui compte.'],
    commandes: [['action', 'Sauter'], ['bas', 'Se baisser'], ['second', 'Pousser'], ['tiers', 'Propulser un équipier'], ['bastiers', 'Donner une vie']],
    touches: { 'clavier:1': { action: 'Z', second: 'Espace', tiers: 'A ou E' }, 'clavier:2': { action: '↑', second: 'Entrée', tiers: '!' }, 'clavier:3': { action: 'I', second: 'U', tiers: 'O' }, 'clavier:4': { action: '8', second: '0', tiers: '+' } },
    variante: { cle: 'vue', valeur: 'haut',
      regles: ['Cours dans tous les sens et évite les dinos en passant à côté : le T-rex vise le plus attardé.', 'Le saut dépanne, puis se recharge. Pousse tes rivaux, aide ton équipe, vole des vies.', 'La dernière équipe debout gagne la course. En solo, le dernier debout ; tous ensemble, c’est la distance qui compte.'],
      commandes: [['action', 'Sauter'], ['second', 'Pousser'], ['tiers', 'Propulser un équipier'], ['tiers', 'Garder : donner une vie']],
      touches: { 'clavier:1': { action: 'E', second: 'Espace', tiers: 'A' }, 'clavier:2': { action: ':', second: 'Entrée', tiers: '!' }, 'clavier:3': { action: 'P', second: 'U', tiers: 'O' }, 'clavier:4': { action: 'Entrée', second: '0', tiers: '+' } } },
    robots: (n) => Math.max(0, 4 - n),
    options: [
      modes('equipes:2', 'solo', 'equipes:2', 'equipes:3', 'equipes:4', 'ensemble'),
      { id: 'vue', nom: 'Vue', valeurs: [['cote', 'de côté'], ['haut', 'du haut']], defaut: 'cote' },
      { id: 'courses', nom: 'Durée', valeurs: [[1, '1 course'], [3, '3 courses']], defaut: 3 },
    ],
  },
  {
    id: 'cro-macons', fichier: 'jeux/cro-macons.html?v=bfd9ca2b', nom: 'Cro-Maçon', accroche: 'Bâtis avant l’orage', centre: 240,
    min: 2, max: 8, duree: '5 à 10 min', tiers: 5,
    regles: ['Une cabane par équipe : la première finie gagne. À 10 minutes, c’est la plus avancée.', 'Une seule réserve au milieu pour tout le monde : scier à deux donne 3 planches, seul 2.', 'Vole dans les mains, porte et lance un rival, ou démonte sa cabane en gardant le bouton principal.'],
    commandes: [['action', 'Prendre, poser, lancer'], ['second', 'Foncer'], ['tiers', 'Chiper, porter un copain']],
    robots: (n) => Math.max(0, 4 - n),
    options: [modes('equipes:2', 'solo', 'equipes:2', 'equipes:3', 'equipes:4', 'ensemble')],
  },
  {
    id: 'chateau-magnon', fichier: 'jeux/chateau-magnon.html?v=15765f84', nom: 'Château-Magnon', accroche: 'Repousse les dinos', centre: 240,
    min: 1, max: 8, duree: '7 à 12 min', tiers: 5,
    regles: ['Chacun sa tour : repousse les vagues de dinos, tes victoires améliorent ton arme.', 'Descends réparer le mur, planter des pieux ou catapulter un copain.', 'Entre deux vagues, améliore-toi, agrandis le château ou répare-le.'],
    commandes: [['action', 'Garder : tirer, réparer'], ['second', 'Descendre, bousculer'], ['monter', 'Au sol : remonter'], ['tiers', 'Gigot (garder : boue)']],
    robots: (n) => Math.max(0, 4 - n),
    options: [
      modes('ensemble', 'ensemble', 'equipes:2', 'solo'),
      { id: 'carte', nom: 'Map', valeurs: [['plaine', 'La Plaine'], ['deuxcotes', 'Deux fronts'], ['large', 'Grande invasion']], defaut: 'plaine' },
      { id: 'vagues', nom: 'Vagues', valeurs: [[8, '8 vagues'], [12, '12 vagues']], defaut: 12 },
      { id: 'difficulte', nom: 'Difficulté', valeurs: [[1, 'tranquille'], [2, 'normale'], [3, 'féroce']], defaut: 2 },
    ],
  },
  {
    id: 'ptero-squad', fichier: 'jeux/ptero-squad.html?v=5bc6e4f0', nom: 'Ptéro-Squad', accroche: 'En route ou en guerre', centre: 222,
    min: 1, max: 8, duree: '3 à 7 min', tiers: 5,
    regles: ['Choisis ton ptéro : chacun a son tir, sa vitesse, sa vie et son super.', 'Traversez les époques et battez leurs chefs. Entre deux époques, vole dans une porte pour gagner un pouvoir.', 'Tire sur un autre joueur pour le ralentir, et couve un ami tombé dans l’œuf.'],
    variante: { cle: 'jeu', valeur: 'battle', regles: ['Choisis ton ptéro : chacun a son tir, sa vitesse, sa vie et son super.', 'Chacun part de son coin et tire sur les autres.', 'Le dernier en vol gagne la manche. En deux minutes, c’est le nombre de rivaux abattus qui compte.'] },
    commandes: [['action', 'Garder : tirer'], ['second', 'Pousser, renvoyer les tirs'], ['tiers', 'Attraper, lancer, ou SUPER'], ['tierssecond', 'Nourrir l’ami porté']],
    robots: (n) => Math.max(0, 4 - n),
    options: [
      modes('ensemble', 'ensemble', 'equipes:2', 'equipes:3', 'equipes:4', 'solo'),
      { id: 'jeu', nom: 'Jeu', valeurs: [['parcours', 'Parcours'], ['battle', 'Battle']], defaut: 'parcours' },
      { id: 'voyage', nom: 'Voyage', valeurs: [['court', '4 époques'], ['normal', '6 époques']], defaut: 'normal', si: ['jeu', 'parcours'] },
      { id: 'battle', nom: 'Victoire', valeurs: [['3', '3 manches'], ['5', '5 manches'], ['chrono', '2 minutes']], defaut: '3', si: ['jeu', 'battle'] },
      { id: 'vue', nom: 'Vue', valeurs: [['auto', 'automatique'], ['cote', 'de côté'], ['haut', 'du haut']], defaut: 'auto' },
      { id: 'defi', nom: 'Difficulté', valeurs: [['tranquille', 'tranquille'], ['normal', 'normale'], ['costaud', 'costaude']], defaut: 'normal' },
    ],
  },
  {
    id: 'kayou', fichier: 'jeux/kayou.html?v=822a7761', nom: 'Kayou', accroche: 'Meurs, évolue, cogne', centre: 262, signes: true, stick2: true, gros: 2,
    min: 1, max: 8, duree: '5 à 15 min', tiers: 6,
    regles: ['Sois le dernier debout. À chaque mort, tu ressors de ta grotte avec une arme plus forte.', 'Un coup de près fait aussi mal qu’un tir, même à mains vides. La roulade esquive tout.', 'Attrape les pouvoirs qui flottent, cache-toi dans les hautes herbes, fuis les dinos.'],
    commandes: [['gauche', 'Lancer, tirer'], ['second', 'Taper'], ['action', 'Roulade'], ['haut', 'Crier'], ['signes:2', 'Emote']],
    touches: { 'clavier:1': { gauche: 'F', second: 'G', action: 'Espace', haut: 'R', 'signes:2': 'Y' }, 'clavier:2': { gauche: 'K', second: 'L', action: 'M', haut: 'P', 'signes:2': 'I' }, 'clavier:3': { gauche: 'U', second: 'O', action: 'N', haut: 'H', 'signes:2': 'P' }, 'clavier:4': { gauche: '7', second: '9', action: '0', haut: '1', 'signes:2': '.' } },
    robots: (n) => Math.max(0, 4 - n),
    options: [
      modes('solo', 'solo'),
      { id: 'partie', nom: 'Règle', valeurs: [['niveaux', 'une arme par vie'], ['seul', 'lance-pierre']], defaut: 'niveaux' },
      { id: 'niveaux', nom: 'Vies', valeurs: [[5, '5 vies'], [10, '10 vies'], [15, '15 vies'], [25, '25 vies']], defaut: 10 },
      { id: 'ordis', nom: 'Niveau des ordis', valeurs: [['facile', 'facile'], ['normal', 'normal'], ['difficile', 'difficile'], ['enrage', 'enragé']], defaut: 'normal' },
      { id: 'entrainement', nom: 'Entraînement', valeurs: [['oui', 'avant la partie'], ['non', 'sans']], defaut: 'oui' },
    ],
  },
  {
    id: 'speed-dino', fichier: 'jeux/speed-dino.html?v=76f57455', nom: 'Speed Dino', accroche: 'Fonce à dos de dino', centre: 262,
    min: 1, max: 8, duree: 'environ 5 min', tiers: 5,
    regles: ['Choisis ton dino : vitesse, accélération, maniabilité et force changent tout.', 'Croque les œufs pour avoir un objet, et sers-t’en contre les autres.', 'Un coup d’épaule vole l’objet d’un rival, ou donne de l’élan à un ami.'],
    commandes: [['action', 'Utiliser l’objet'], ['second', 'Coup d’épaule'], ['tiers', 'Garder en virage : déraper']],
    robots: (n) => Math.max(0, 4 - n),
    options: [
      modes('solo', 'solo', 'equipes:2', 'equipes:3', 'equipes:4'),
      { id: 'circuit', nom: 'Course', valeurs: [['coupe', 'la coupe'], ['canyon', 'canyon'], ['marais', 'marais'], ['volcan', 'volcan'], ['glacier', 'glacier']], defaut: 'coupe' },
      { id: 'tours', nom: 'Tours', valeurs: [[3, '3 tours'], [5, '5 tours'], [8, '8 tours']], defaut: 5 },
      { id: 'niveau', nom: 'Niveau des ordis', valeurs: [['facile', 'facile'], ['normal', 'normal'], ['costaud', 'costaud']], defaut: 'normal' },
      { id: 'objets', nom: 'Objets', valeurs: [['oui', 'avec'], ['non', 'sans']], defaut: 'oui' },
    ],
  },
  {
    id: 'cro-paumes', fichier: 'jeux/cro-paumes.html?v=2a4bb083', nom: 'Cro-Paumés', accroche: 'Perdus la nuit', centre: 262,
    min: 1, max: 8, duree: '10 à 20 min', tiers: 5,
    regles: ['Tous dans la même tribu : retrouvez le village avant l’aube. Une seule carte pour tous.', 'Les coffres jaunes cachent des armes. Bois, silex et os allument les feux et réparent les ponts.', 'Au téléphone, tu vois par les yeux de ton personnage. La lampe attire les dinos.'],
    commandes: [['action', 'Taper'], ['second', 'Prendre, ouvrir, rouler'], ['second', 'Garder : relever un ami'], ['tiers', 'Lampe (garder : lire la carte)']],
    robots: () => 0,
    options: [
      modes('ensemble', 'ensemble'),
      { id: 'taille', nom: 'Forêt', valeurs: [['courte', 'petite, 11 min'], ['normale', 'moyenne, 15 min'], ['longue', 'grande, 18 min'], ['immense', 'immense, 20 min']], defaut: 'normale' },
      { id: 'niveau', nom: 'Difficulté', valeurs: [['tranquille', 'tranquille'], ['normal', 'normale'], ['feroce', 'féroce'], ['cauchemar', 'cauchemar']], defaut: 'normal' },
    ],
  },
];

const SURNOMS = ['Mamou', 'Silex', 'Grok', 'Ouga', 'Bouga', 'Kayou', 'Fougère', 'Gourdin', 'Griotte', 'Rexou', 'Trico', 'Lianou', 'Tonnerre', 'Plume', 'Granit', 'Mousse', 'Braise', 'Volcan', 'Ptéro', 'Galet', 'Racine', 'Orage', 'Ambre', 'Zouga', 'Bidou', 'Croco', 'Tapir', 'Pépite', 'Gronk', 'Loulou'];
const PAGES_TELEPHONE = { 'cache-cache.html': 'f4b8d861', 'chateau-magnon.html': '15765f84', 'cro-macons.html': 'bfd9ca2b', 'cro-paumes-telephone.html': '25f7ea59', 'cro-paumes.html': '2a4bb083', 'esquive.html': '09f7633f', 'kayou.html': '822a7761', 'ptero-squad.html': '5bc6e4f0', 'speed-dino-telephone.html': 'd080104d', 'speed-dino.html': '76f57455' };
