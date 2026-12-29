/* Affichage 2D posé sur la 3D : textes, jauges, panneaux et menus, dans l'habillage de Kayou (encre brune, os, terre cuite, soleil). */
const ENCRE = '#2A1710', OS = '#FFF3D6', AMBRE = '#FFC93C', LAVE = '#E2401F', TERRE = '#C4552B', NUIT = '#3B2217', BRUME = '#E8CFA0', GRIS = '#6B4A35', BOIS = '#A5622F', FER = '#8D8378';
const SOLO = 4; // au-delà des quatre équipes : une « équipe » par joueur, à sa couleur, pour le chacun pour soi
const SYMBOLES = Kayou3D.SYMBOLES, NOMS = ['Zozo', 'Joe', 'Théo', 'Semos', 'Mamie Silex', 'Tronik', 'Banana', 'Rexy'];
const TITRE = 'Titre, "Arial Black", sans-serif', TEXTE = 'Texte, "Trebuchet MS", sans-serif', TAU = Math.PI * 2;
let ctx;
const hexa = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = hexa(a), q = hexa(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const voileC = (h, a) => `rgba(${hexa(h)},${a})`;
/* c : la couleur vive ; f : la même en plus sombre, pour les fonds qui portent du texte clair */
const EQUIPES = ['#F0382B', '#3F7BFF', '#FFC91F', '#A05AFF', ...Kayou3D.JOUEURS].map(c => ({ c, f: mix(c, ENCRE, 0.42) }));
const hasard = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const lisse = (pts, ferme = true) => { const p = new Path2D(), n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (ferme) { const d = m(pts[n - 1], pts[0]); p.moveTo(d[0], d[1]); for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } p.closePath(); } else { p.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) { const e = i === n - 2 ? pts[n - 1] : m(pts[i], pts[i + 1]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } } return p; };
const ovale = (x, y, r, ry, rot) => { const p = new Path2D(); p.ellipse(x, y, r, ry === undefined ? r : ry, rot || 0, 0, TAU); return p; };
const poly = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
const rond = (c, x, y, r, f, ry, rot) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0, r), Math.max(0, ry === undefined ? r : ry), rot || 0, 0, TAU); c.fill(); };
const bloc = (c, x, y, l, h, r, f) => { c.beginPath(); c.roundRect(x, y, l, h, r); c.fillStyle = f; c.fill(); };
const trait = (c, pts, e, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = f; c.lineWidth = e; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const courbe = (c, p, e, f) => { c.strokeStyle = f; c.lineWidth = e; c.lineCap = c.lineJoin = 'round'; c.stroke(p); };
/* Une pièce : aplat + ombre franche en bas à droite + fin liseré chaud en haut à gauche + trait */
const OMBRE = 'rgba(80,30,10,.3)', LISERE = 'rgba(255,226,166,.62)';
function piece(c, p, col, o = {}) {
  const v = o.vol === undefined ? 7 : o.vol; c.fillStyle = col; c.fill(p, 'nonzero'); c.save(); c.clip(p);
  if (o.dans) o.dans(c);
  if (v) { const hors = (dx, dy, f) => { const q = new Path2D(); q.rect(-4000, -4000, 8000, 8000); const s = new Path2D(); s.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); const t = toileMasque(c, q, s, f); return t; }; hors(-v, -v * 0.9, o.ombre || OMBRE); if (o.bord !== 0) hors(o.bord || 2, o.bord || 2, o.lum || LISERE); }
  c.restore(); if (o.trait !== 0) courbe(c, p, o.trait || 2.6, o.encre || ENCRE);
}
function toileMasque(c, q, s, f) { q.addPath(s); c.fillStyle = f; c.fill(q, 'evenodd'); }
function texte(t, x, y, taille, f, o = {}) {
  ctx.font = `${o.corps ? '800 ' : ''}${taille}px ${o.corps ? TEXTE : TITRE}`; ctx.textAlign = o.al || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.max) { const l = ctx.measureText(t).width; if (l > o.max) ctx.font = ctx.font.replace(/[\d.]+px/, `${taille * o.max / l}px`); }
  if (o.bord) { ctx.lineJoin = 'round'; ctx.lineWidth = o.bord; ctx.strokeStyle = o.cb || ENCRE; ctx.strokeText(t, x, y); }
  if (o.pierre) { ctx.fillStyle = TERRE; ctx.fillText(t, x, y + taille * 0.05); f = OS; }
  ctx.fillStyle = f; ctx.fillText(t, x, y);
}
/* Symbole propre à chaque joueur */
function cheminSymbole(k, x, y, r) { const e = (n, f) => poly(Array.from({ length: n }, (_, i) => { const a = i * TAU / n - Math.PI / 2, q = f(i) * r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  return k === 'rond' ? ovale(x, y, r * 0.9) : k === 'triangle' ? poly([[x, y - r], [x + r, y + r * 0.8], [x - r, y + r * 0.8]]) : k === 'carre' ? poly([[x - r * 0.85, y - r * 0.85], [x + r * 0.85, y - r * 0.85], [x + r * 0.85, y + r * 0.85], [x - r * 0.85, y + r * 0.85]]) : k === 'etoile' ? e(10, i => i % 2 ? 0.5 : 1.15) : k === 'losange' ? e(4, () => 1.15) : k === 'croix' ? poly([[-1, -0.35], [-0.35, -0.35], [-0.35, -1], [0.35, -1], [0.35, -0.35], [1, -0.35], [1, 0.35], [0.35, 0.35], [0.35, 1], [-0.35, 1], [-0.35, 0.35], [-1, 0.35]].map(q => [x + q[0] * r, y + q[1] * r])) : k === 'lune' ? (() => { const p = new Path2D(); p.arc(x, y, r, 0.7, TAU - 0.7); p.quadraticCurveTo(x - r * 0.35, y, x + Math.cos(0.7) * r, y + Math.sin(0.7) * r); p.closePath(); return p; })() : (() => { const p = new Path2D(); p.moveTo(x, y - r * 1.2); p.bezierCurveTo(x + r * 1.5, y + r * 0.4, x + r * 0.6, y + r, x, y + r); p.bezierCurveTo(x - r * 0.6, y + r, x - r * 1.5, y + r * 0.4, x, y - r * 1.2); p.closePath(); return p; })(); }
function symbole(no, x, y, r, f = OS) { const p = cheminSymbole(SYMBOLES[no % 8], x, y, r); ctx.fillStyle = f; ctx.fill(p); ctx.strokeStyle = ENCRE; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke(p); }
/* Panneau à la Kayou : fond uni, bord d'encre épais, coins ronds, ombre pleine dessous. main : bande de couleur en haut. */
function dalle(x, y, l, h, col, o = {}) {
  const r = Math.min(20, h * 0.3), e = Math.min(5, 2.5 + h / 60); bloc(ctx, x - e, y - e + 6, l + e * 2, h + e * 2, r + e, voileC(ENCRE, 0.5)); bloc(ctx, x - e, y - e, l + e * 2, h + e * 2, r + e, ENCRE); bloc(ctx, x, y, l, h, r, col);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, l, h, r); ctx.clip(); if (o.main) { ctx.fillStyle = o.main; ctx.fillRect(x, y, l, o.haut || 14); ctx.fillStyle = ENCRE; ctx.fillRect(x, y + (o.haut || 14), l, 4); } ctx.fillStyle = 'rgba(42,23,16,.14)'; ctx.fillRect(x, y + h - 6, l, 6); ctx.restore();
}
/* Os : fût et têtes d'un seul tenant */
function os(c, x, y, l, rot, e = 5) { c.save(); c.translate(x, y); c.rotate(rot); const p = new Path2D(); p.roundRect(-l / 2, -e / 2, l, e, e / 2); for (const s of [-1, 1]) for (const t of [-1, 1]) p.addPath(ovale(s * l / 2, t * e * 0.55, e * 0.74)); courbe(c, p, 5, ENCRE); c.fillStyle = OS; c.fill(p); trait(c, [[-l / 2, e * 0.32], [l / 2, e * 0.32]], e * 0.3, 'rgba(80,30,10,.22)'); c.restore(); }
function creneaux(c, x0, x1, y, h, f, lum) { const n = Math.max(2, Math.round((x1 - x0) / 30)), l = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n; i++) piece(c, poly([[x0 + i * 2 * l, y + 6], [x0 + i * 2 * l + 1, y - h], [x0 + (i * 2 + 1) * l - 1, y - h - 1], [x0 + (i * 2 + 1) * l, y + 6]]), f, { vol: 4, trait: 3, lum }); }
function gourdin(c, x, y, rot) { c.save(); c.translate(x, y); c.rotate(rot); piece(c, lisse([[-4, 7], [-5, -14], [-13, -34], [-10, -54], [4, -59], [14, -48], [12, -32], [5, -14], [4, 7]]), '#8A6248', { vol: 6 }); for (const [a, b, s] of [[-12, -44, -1], [13, -41, 1], [-10, -30, -1]]) piece(c, poly([[a, b - 5], [a + s * 11, b], [a, b + 5]]), OS, { vol: 0, trait: 2.2 }); trait(c, [[-5, -4], [5, -2]], 3.4, AMBRE); c.restore(); }
