/* Couleurs et symboles des joueurs. */
const ENCRE = '#2a1710', OS = '#fff3d6', TAU = Math.PI * 2;
const toileDe = (l, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(l); c.height = Math.ceil(h); return c; };
function symbole(c, nom, x, y, r, couleur, bord = 3) {
  c.save(); c.lineJoin = 'round'; Kayou3D.traceSymbole(c, nom, x, y, r); if (bord) { c.lineWidth = bord; c.strokeStyle = ENCRE; c.stroke(); } c.fillStyle = couleur; c.fill(); c.restore();
}
const symboles = {};
function imageSymbole(i, couleur = COULEURS[i]) { const cle = i + couleur; if (!symboles[cle]) { const t = toileDe(64, 64), c = t.getContext('2d'); symbole(c, SYMBOLES[i], 32, 32, 22, couleur, 8); symboles[cle] = t.toDataURL(); } return symboles[cle]; }

