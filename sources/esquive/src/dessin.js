/* Dessin 2D posé sur la scène 3D : textes, fiches, menus, icônes. Couleurs et polices de Kayou. */
const ENCRE = '#2a1710', OS = '#fff3d6', AMBRE = '#ffc93c', TERRE = '#c4552b', LAVE = '#e2401f', NUIT = '#3d251b', MOUSSE = '#7fae3a', BRUME = '#efd9a4', SPORE = '#ff5a8a', ETEINT = '#6b574b';
const SOL_Y = 745; // hauteur du sol à l'écran pendant la course
const EQUIPES = [{ nom: 'Rouges', c: '#F0382B', f: '#A81F16' }, { nom: 'Bleus', c: '#3F7BFF', f: '#1F4BB0' }, { nom: 'Jaunes', c: '#FFC91F', f: '#8A5A00' }, { nom: 'Violets', c: '#A05AFF', f: '#6A2FC0' }];
const SOLO = 4; // au-delà des quatre équipes : une « équipe » par joueur, à sa couleur, pour le chacun pour soi
const SYMBOLES = ['rond', 'triangle', 'carre', 'etoile', 'losange', 'croix', 'lune', 'goutte'];
const TETES = Kayou3D.SKINS.slice(0, 8).map(s => s.nom);
let sansEclairs = false;
const TITRE = 'Titre, Impact, sans-serif', TEXTE = 'Texte, "Trebuchet MS", sans-serif';
const TAU = Math.PI * 2;
let ctx;
const hexa = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = hexa(a), q = hexa(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const voileC = (h, a) => `rgba(${hexa(h)},${a})`;
['#F0382B', '#3F7BFF', '#FFC91F', '#3BE02C', '#A05AFF', '#FF8A1F', '#1FD6D0', '#FF3FA8'].forEach(c => EQUIPES.push({ c, f: mix(c, ENCRE, 0.48) }));
const hasard = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const toileNeuve = (l, h) => { const a = document.createElement('canvas'); a.width = Math.ceil(l); a.height = Math.ceil(h); return a; };

/* ---------- Tracés ---------- */
const lisse = (pts, ferme = true) => { const p = new Path2D(), n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (ferme) { const d = m(pts[n - 1], pts[0]); p.moveTo(d[0], d[1]); for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } p.closePath(); } else { p.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) { const e = i === n - 2 ? pts[n - 1] : m(pts[i], pts[i + 1]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } } return p; };
const ovale = (x, y, r, ry, rot) => { const p = new Path2D(); p.ellipse(x, y, r, ry === undefined ? r : ry, rot || 0, 0, TAU); return p; };
const poly = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
/* Ruban : courbe passant par des points, d'épaisseur variable (cous, queues, troncs, lianes) */
function points(pts, n) { const o = [], m = pts.length - 1; for (let i = 0; i < m; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(m, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; o.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v))); } } o.push(pts[m]); return o; }
function ruban(pts) { const q = points(pts, 8), g = [], d = []; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = Math.max(0.2, p[2]); g.push([p[0] + nx * r, p[1] + ny * r]); d.unshift([p[0] - nx * r, p[1] - ny * r]); }); const bout = (p, v, s) => { if (p[2] < 1.5) return []; const a = Math.atan2(p[1] - v[1], p[0] - v[0]); return Array.from({ length: 9 }, (_, i) => { const t = a + s * (Math.PI / 2 - (i + 1) * Math.PI / 10); return [p[0] + Math.cos(t) * p[2], p[1] + Math.sin(t) * p[2]]; }); }; const n = q.length; const p = poly([...g, ...bout(q[n - 1], q[n - 2], 1), ...d, ...bout(q[0], q[1], 1)]); return p; }
/* Bord déchiqueté en grandes mèches nettes entre deux points */
const meches = (x1, y1, x2, y2, n, h, g = 0) => { const o = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = (i + 1) / n, q = h * (0.75 + hasard(i + g) * 0.5); o.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + q]); if (i < n - 1) o.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]); } return o; };
const rond = (c, x, y, r, f, ry, rot) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0, r), Math.max(0, ry === undefined ? r : ry), rot || 0, 0, TAU); c.fill(); };
const bloc = (c, x, y, l, h, r, f) => { c.beginPath(); c.roundRect(x, y, l, h, r); c.fillStyle = f; c.fill(); };
const trait = (c, pts, e, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = f; c.lineWidth = e; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const courbe = (c, p, e, f) => { c.strokeStyle = f; c.lineWidth = e; c.lineCap = c.lineJoin = 'round'; c.stroke(p); };
/* Une pièce : aplat + ombre franche en bas à droite + fin liseré chaud en haut à gauche + trait */
const OMBRE = 'rgba(70,30,14,.34)', LISERE = 'rgba(255,226,166,.62)';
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
  if (o.pierre) { ctx.strokeText(t, x, y + taille * 0.07); f = f || OS; ctx.strokeText(t, x, y); }
  ctx.fillStyle = f; ctx.fillText(t, x, y);
}
/* Os : fût et têtes d'un seul tenant */
function os(c, x, y, l, rot, e = 5) { c.save(); c.translate(x, y); c.rotate(rot); const p = new Path2D(); p.roundRect(-l / 2, -e / 2, l, e, e / 2); for (const s of [-1, 1]) for (const t of [-1, 1]) p.addPath(ovale(s * l / 2, t * e * 0.55, e * 0.74)); courbe(c, p, 5, ENCRE); c.fillStyle = OS; c.fill(p); trait(c, [[-l / 2, e * 0.32], [l / 2, e * 0.32]], e * 0.3, 'rgba(70,30,14,.25)'); c.restore(); }
/* ---------- Objets et interface ---------- */
function gigot(c, x, y, k, plein) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.6); if (plein) { os(c, 13, 0, 22, 0, 5.6); piece(c, lisse([[8, -4], [-2, -14], [-17, -12], [-22, 2], [-13, 14], [2, 11], [9, 4]]), LAVE, { vol: 5, trait: 3 }); rond(c, -10, -5, 5, 'rgba(255,226,166,.75)', 3, -0.5); } else { c.globalAlpha *= 0.32; os(c, 0, 0, 34, 0, 5.6); } c.restore(); }
function icone(c, type, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k);
  if (type === 'coeur') gigot(c, 0, 0, 1, true);
  if (type === 'bulle') { piece(c, lisse([[-13, 17], [-15, -8], [-10, -19], [10, -19], [15, -8], [13, 17]]), '#4FB3A2', { vol: 5 }); for (const s of [-5.5, 5.5]) rond(c, s, -5, 3.6, ENCRE, 5); bloc(c, -8, 6, 16, 5, 2.4, ENCRE); trait(c, [[-7, -14], [7, -14]], 3, OS); }
  if (type === 'enclume') piece(c, poly([[-18, 7], [-15, -9], [-3, -18], [13, -13], [19, 3], [12, 14], [-10, 15]]), '#8D9A9C', { vol: 7, dans: c => trait(c, [[-6, -16], [-1, -3], [-8, 9]], 2.2, voileC(ENCRE, 0.5)) });
  if (type === 'vertige') { piece(c, lisse([[-6, 16], [-4, 0], [5, 0], [7, 16]]), OS, { vol: 3 }); piece(c, lisse([[-20, 4], [-15, -13], [0, -21], [15, -13], [20, 4], [0, 6]]), SPORE, { vol: 6, dans: c => { for (const [a, b, r] of [[-8, -8, 4], [5, -13, 3], [10, -2, 3.6]]) rond(c, a, b, r, '#F9E4F4'); } }); }
  c.restore();
}
const medaille = (t, x, y, r) => { const bon = CAISSES[t].aide; rond(ctx, x, y + 4, r + 5, ENCRE); rond(ctx, x, y, r + 5, ENCRE); rond(ctx, x, y, r, bon ? '#7fae3a' : '#e2602f'); rond(ctx, x, y, r * 0.78, OS); icone(ctx, t, x, y, r / 34); };
/* Symbole propre à chaque joueur */
function cheminSymbole(k, x, y, r) { const e = (n, f) => poly(Array.from({ length: n }, (_, i) => { const a = i * TAU / n - Math.PI / 2, q = f(i) * r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  return k === 'rond' ? ovale(x, y, r * 0.9) : k === 'triangle' ? poly([[x, y - r], [x + r, y + r * 0.8], [x - r, y + r * 0.8]]) : k === 'carre' ? poly([[x - r * 0.85, y - r * 0.85], [x + r * 0.85, y - r * 0.85], [x + r * 0.85, y + r * 0.85], [x - r * 0.85, y + r * 0.85]]) : k === 'etoile' ? e(10, i => i % 2 ? 0.5 : 1.15) : k === 'losange' ? e(4, () => 1.15) : k === 'croix' ? poly([[-1, -0.35], [-0.35, -0.35], [-0.35, -1], [0.35, -1], [0.35, -0.35], [1, -0.35], [1, 0.35], [0.35, 0.35], [0.35, 1], [-0.35, 1], [-0.35, 0.35], [-1, 0.35]].map(q => [x + q[0] * r, y + q[1] * r])) : k === 'lune' ? (() => { const p = new Path2D(); p.arc(x, y, r, 0.7, TAU - 0.7); p.quadraticCurveTo(x - r * 0.35, y, x + Math.cos(0.7) * r, y + Math.sin(0.7) * r); p.closePath(); return p; })() : (() => { const p = new Path2D(); p.moveTo(x, y - r * 1.2); p.bezierCurveTo(x + r * 1.5, y + r * 0.4, x + r * 0.6, y + r, x, y + r); p.bezierCurveTo(x - r * 0.6, y + r, x - r * 1.5, y + r * 0.4, x, y - r * 1.2); p.closePath(); return p; })(); }
function symbole(no, x, y, r, f = OS) { const p = cheminSymbole(SYMBOLES[no % 8], x, y, r); ctx.fillStyle = f; ctx.fill(p); ctx.strokeStyle = ENCRE; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke(p); }

/* Panneaux : fond uni, bord d'encre épais, coins ronds, ombre pleine dessous. haut : barre de couleur ; bord : couleur du bord */
function dalle(x, y, l, h, col, o = {}) {
  const r = Math.min(o.r ?? 16, h / 3), e = o.e ?? 4; bloc(ctx, x, y + (o.pied ?? 5), l, h, r, ENCRE); bloc(ctx, x, y, l, h, r, o.bord || ENCRE); ctx.save(); ctx.beginPath(); ctx.roundRect(x + e, y + e, l - e * 2, h - e * 2, Math.max(2, r - e)); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(x, y, l, h); if (o.haut) { ctx.fillStyle = ENCRE; ctx.fillRect(x, y, l, 17); ctx.fillStyle = o.haut; ctx.fillRect(x, y, l, 14); } ctx.restore();
}
