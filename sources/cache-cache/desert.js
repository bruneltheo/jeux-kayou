/* Mode désert : un seul décor, et tout le monde y est un caillou. Les formes sont dans modeles3d.js. */
const SABLE = '#d8ac74', OCRE = '#c07a48', ROUILLE = '#a85a40', ARDOISE = '#7c8590', CLAIRE = '#e6d3ae', SOMBRE = '#65606c', TERRE = '#94694a', ROSEE = '#cf988a';
LOOKS.desert = [
  ['Galet plat', 74, 34, SABLE, 9], ['Gros galet', 78, 56, CLAIRE, 9], ['Petit galet', 50, 34, ARDOISE, 9], ['Pavé', 58, 46, ARDOISE, 6, 'fente', '', 1], ['Menhir', 42, 82, SOMBRE, 7, '', '', 1],
  ['Grès rayé', 72, 48, OCRE, 8, 'bandes', '#e4b27a'], ['Caillou moussu', 66, 52, ARDOISE, 8, 'mousse', '#7f9a5a'], ['Géode', 64, 58, SOMBRE, 9, 'geode', '#a86fc0'], ['Pierre ponce', 62, 48, CLAIRE, 9, 'trous', '#a89470'], ['Silex', 60, 40, '#4f5764', 6, 'facettes', '', 1],
  ['Caillou fendu', 66, 54, OCRE, 8, 'fente'], ['Pierre pointue', 54, 72, ROUILLE, 5, '', '', 1], ['Œuf de roche', 48, 62, CLAIRE, 10, 'taches', '#b98a5a'], ['Ammonite', 62, 58, TERRE, 10, 'spirale', '#e6c795'], ['Météorite', 62, 52, '#494655', 9, 'trous', '#2c2a38'],
  ['Granit rose', 68, 50, ROSEE, 8, 'taches', '#7a5a62'], ['Granit gris', 70, 48, ARDOISE, 8, 'taches', '#4e5662'], ['Dalle', 84, 28, OCRE, 7, '', '', 1], ['Bosse', 76, 44, TERRE, 9], ['Rubis brut', 52, 54, '#b04a5a', 6, 'facettes', '', 1],
  ['Jade brut', 54, 50, '#5f9a7c', 6, 'facettes', '', 1], ['Pierre de lune', 56, 52, '#b9c8d2', 10, 'taches', '#8f9fb0'], ['Marbre', 64, 50, '#ece6dc', 8, 'bandes', '#b9b4b8'], ['Basalte', 48, 66, '#4c4a56', 6, '', '', 1], ['Craie', 58, 42, '#f2ead6', 7],
  ['Terre cuite', 66, 46, ROUILLE, 8, 'bandes', '#8a4433'], ['Pierre fourrée', 60, 46, SABLE, 8, 'mousse', '#c98f4a'], ['Lingot perdu', 60, 38, '#dba53c', 6, 'facettes', '', 1], ['Caillou bossu', 70, 58, ROSEE, 7], ['Rocher sage', 78, 62, SOMBRE, 9, 'bandes', '#8b8592'],
].map(([nom, l, h, corps, pts, motif, col2, angles], i) => ({ nom, g: 'd', k: 1, forme: 'caillou', l, h, corps, pts, motif, col2, angles, graine: i + 3, creux: angles ? 0.12 : 0.2 }));

const DESERT = { id: 'desert', nom: 'Désert de cailloux', cri: 'CAILLOU !', cailloux: 1, sol: ['#efd09a', '#f8e2b4'], motif: 'sable', poussiere: { col: '#fff0cc', n: 40, vent: 1 }, objets: ['oasis', 'carcasse', 'cactus', 'bivouac'], solides: ['cactus', 'rocouge', 'cactus'], coins: [] };
if (typeof module !== 'undefined') module.exports = { DESERT };
