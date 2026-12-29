/* Les dix décors du mode foule : leurs règles et leurs éléments. Leur dessin en 3D est dans decors3d.js. */
/* Rayon au sol de chaque élément. */
const RAYONS = { hutte: 76, tente: 76, dome: 76, camion: 66, voiture: 62, taxi: 62, barque: 66, arbre: 20, pommier: 20, palmier: 18, arbremort: 18, lampadaire: 16, fougere: 26, algues: 28, corail: 34, corail2: 34, cactus: 24, tonneau: 30, chandelier: 20, tombe: 34, rocher: 48, rocouge: 52, lune: 48, banc: 42, serviette: 0, barriere: 52, citrouilles: 44, lanterneCitrouille: 36 };
RAYONS.oasis = 60; RAYONS.carcasse = 56; RAYONS.bivouac = 76;

/* sol : [base, clair] ; poussiere : particules lentes. */
const DECORS = [
  { id: 'prehistoire', nom: 'Préhistoire', cri: 'OUGAH !', sol: ['#c9b27a', '#e2cf96'], motif: 'jungle', poussiere: { col: '#F2A93B', n: 34, monte: 1 }, objets: ['feu', 'totem', 'oeuf', 'fresque'], solides: ['hutte', 'rocher', 'fougere', 'fougere', 'rocher', 'hutte'], coins: ['musique', 'bagarre', 'repas', 'danse', 'bagarre', 'discute', 'dort'] },
  { id: 'moyenage', nom: 'Moyen Âge', cri: 'OYEZ !', sol: ['#9dbb62', '#c4d68a'], motif: 'herbe', poussiere: { col: '#ffe9b0', n: 30 }, objets: ['puits', 'trone', 'catapulte', 'etal'], solides: ['tente', 'tonneau', 'arbre', 'tonneau', 'tente', 'arbre'], coins: ['bagarre', 'musique', 'repas', 'danse', 'bagarre', 'discute', 'musique'] },
  { id: 'zoo', nom: 'Zoo', cri: 'HI HI HI !', sol: ['#d9c79a', '#efe0b8'], motif: 'dalles', poussiere: { col: '#d8ee9a', n: 30 }, objets: ['kiosque', 'fontaine', 'panneau', 'mangeoire'], solides: ['arbre', 'banc', 'rocher', 'arbre', 'banc', 'barriere'], coins: ['danse', 'bagarre', 'repas', 'discute', 'dort', 'musique', 'bagarre'] },
  { id: 'ferme', nom: 'Ferme', cri: 'MEUUUH !', sol: ['#b9c069', '#dcd68c'], motif: 'herbe', poussiere: { col: '#ffe2a0', n: 40 }, objets: ['tracteur', 'abreuvoir', 'foin', 'niche'], solides: ['pommier', 'barriere', 'citrouilles', 'pommier', 'barriere', 'tonneau'], coins: ['repas', 'bagarre', 'musique', 'dort', 'danse', 'discute', 'repas'] },
  { id: 'ville', nom: 'Grande ville', cri: 'TAXI !', nuit: 1, sol: ['#8d95a3', '#b4bac4'], motif: 'rue', poussiere: { col: '#bfe0e6', n: 90, pluie: 1 }, objets: ['tricolore', 'journaux', 'camion', 'fontaine'], solides: ['voiture', 'lampadaire', 'taxi', 'banc', 'arbre', 'lampadaire'], coins: ['discute', 'musique', 'danse', 'repas', 'bagarre', 'discute', 'musique'] },
  { id: 'plage', nom: 'Plage', cri: 'YOUHOU !', sol: ['#efd49a', '#f8e6ba'], motif: 'sable', poussiere: { col: '#fff2cc', n: 26 }, objets: ['chateau', 'parasol', 'chaise', 'barque'], solides: ['palmier', 'serviette', 'rocher', 'palmier', 'parasol', 'serviette'], coins: ['musique', 'dort', 'danse', 'repas', 'bagarre', 'dort', 'discute'] },
  { id: 'mer', nom: 'Fond marin', cri: 'BLOUP !', nage: 1, nuit: 1, sol: ['#7fc0b4', '#b4e0cc'], motif: 'sable', poussiere: { col: '#c8f4ea', n: 60, monte: 1, bulle: 1 }, objets: ['coffre', 'ancre', 'coquille', 'canon'], solides: ['corail', 'algues', 'rocher', 'corail2', 'algues', 'corail'], coins: ['danse', 'musique', 'bagarre', 'discute', 'repas', 'danse', 'dort'] },
  { id: 'farwest', nom: 'Far West', cri: 'YIHAA !', sol: ['#e0a96e', '#f0c794'], motif: 'cailloux', poussiere: { col: '#ffd8a0', n: 46, vent: 1 }, objets: ['piano', 'chariot', 'avis', 'abreuvoir'], solides: ['cactus', 'tonneau', 'rocouge', 'cactus', 'tonneau', 'barriere'], coins: ['bagarre', 'musique', 'danse', 'repas', 'bagarre', 'discute', 'dort'] },
  { id: 'manoir', nom: 'Manoir hanté', cri: 'BOUUUH !', nuit: 1, sol: ['#7a8f86', '#9db3a4'], motif: 'herbe', poussiere: { col: '#b8f0a0', n: 40 }, objets: ['cercueil', 'orgue', 'chaudron', 'horloge'], solides: ['tombe', 'arbremort', 'lanterneCitrouille', 'tombe', 'chandelier', 'arbremort', 'tombe'], coins: ['musique', 'danse', 'repas', 'bagarre', 'dort', 'discute', 'danse'] },
  { id: 'espace', nom: 'Base spatiale', cri: 'BIP BOUP !', nuit: 1, sol: ['#a9a3cc', '#cbc6e4'], motif: 'crateres', poussiere: { col: '#C77DBA', n: 46, monte: 1 }, objets: ['fusee', 'parabole', 'cristal', 'console'], solides: ['lune', 'dome', 'lune', 'lune', 'dome', 'lune'], coins: ['danse', 'discute', 'musique', 'bagarre', 'repas', 'dort', 'danse'] },
];

function installerDecor(decor, h) {
  const entre = (a, b) => a + (b - a) * h(), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.15);
  const bases = [[330, 510], [1590, 510], [330, 900], [1590, 900]].sort(() => h() - 0.5);
  const objets = decor.objets.map((type, i) => ({ type, x: bases[i][0] + entre(-90, 90), y: bases[i][1] + entre(-40, 50), r: 46 }));
  const solides = [], coins = [], pris = () => [...objets, ...solides, ...coins];
  const placer = (ecart) => { for (let n = 0; n < 400; n++) { const p = { x: entre(130, 1790), y: entre(430, 1010) }, e = n < 250 ? ecart : ecart * 0.75; if (!pris().some((o) => dist(o, p) < e + (o.r || 40) * 0.5)) return p; } return null; };
  for (const type of decor.coins) { const p = placer(215); if (p) coins.push({ type, ...p }); }
  for (const type of decor.solides) { const p = placer(150); if (p) solides.push({ type, ...p, r: RAYONS[type] ?? 44 }); }
  return { objets, coins, solides };
}

if (typeof module !== 'undefined') module.exports = { DECORS, installerDecor };
