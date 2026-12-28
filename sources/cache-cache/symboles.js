/* Un symbole par joueur, en plus de la couleur. */
const TRAIT = '#2a1710';
const SYMBOLES = ['rond', 'triangle', 'carre', 'etoile', 'losange', 'croix', 'lune', 'goutte'];
const TRACES = {
  rond: 'M50 10a40 40 0 1 0 .1 0z', triangle: 'M50 8L94 86H6z', carre: 'M14 14h72v72H14z', etoile: 'M50 4l14 30 32 4-24 22 7 33-29-16-29 16 7-33L4 38l32-4z',
  losange: 'M50 4l38 46-38 46-38-46z', croix: 'M34 8h32v26h26v32H66v26H34V66H8V34h26z', lune: 'M66 8a44 44 0 1 0 24 62A36 36 0 0 1 66 8z', goutte: 'M50 4c22 30 32 42 32 58a32 32 0 0 1-64 0c0-16 10-28 32-58z',
};
const symboleSVG = (n) => `<svg class="symbole" viewBox="0 0 100 100" aria-hidden="true"><path d="${TRACES[n] || TRACES.rond}"/></svg>`;
function symbole(c, n, x, y, t, col = TRAIT, bord = 0) { c.save(); c.translate(x - t / 2, y - t / 2); c.scale(t / 100, t / 100); const p = new Path2D(TRACES[n] || TRACES.rond); if (bord) { c.lineJoin = 'round'; c.lineWidth = bord * 200 / t; c.strokeStyle = TRAIT; c.stroke(p); } c.fillStyle = col; c.fill(p); c.restore(); }
