/* Où va chaque bouton de la manette du téléphone. Aucun affichage ici : des nombres, faciles à vérifier (telephone/essai/plan.js).
 *   planManette({ L, H, marges: { g, d, h, b }, modele, boutons: [numéros montrés], outils: 3, debout: false })
 * gros : le bouton le plus utile, mis en grand sous le pouce quand la manette est sur la vue (lancer, dans Kayou).
 * dessus : la manette est posée sur la vue du jeu, comme dans les FPS de téléphone. Le gros bouton est sous le pouce droit, les autres en arc autour,
 * les réglages et la pause en haut à droite. Le haut à gauche, le haut au milieu et le centre restent libres pour le jeu.
 * Rend { b: { numéro: { x, y, l, h, rond } }, base, base2, entete, outils, zone } en pixels ; x et y sont des centres, base et base2 ont un rayon r.
 * Tout est calculé depuis la place libre : rien ne se touche, rien ne sort, encoche et barre du téléphone comprises. */
function planManette({ L, H, marges = {}, modele = 'kayou', boutons, outils = 3, debout = false, dessus = false, gros = 0 }) {
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), a = (i) => boutons.includes(i), b = {}, E = 8;
  const x0 = (marges.g || 0) + 10, x1 = L - (marges.d || 0) - 10, y0 = (marges.h || 0) + 8, y1 = H - (marges.b || 0) - 14, l = x1 - x0;
  const pave = (i, x, y, w, h) => { b[i] = { x: x + w / 2, y: y + h / 2, l: w, h, rond: false }; }, rond = (i, x, y, t) => { b[i] = { x, y, l: t, h: t, rond: true }; };
  const losange = a(2) && a(3), deux = modele === 'ps4', grand = modele === 'grand' && !losange;
  const quatre = (cx, cy, t) => { const d = t * 0.8; rond(0, cx, cy + d, t); rond(1, cx + d, cy, t); rond(2, cx - d, cy, t); rond(3, cx, cy - d, t); };
  /* Deux boutons ronds en arc, comme le pouce : le second en haut à droite, l'action plus grande en bas à gauche. */
  const arc = (droite, haut, t) => { const s = t * 0.84, D = (t + s) / 2 + 10, dx = t * 0.72, dy = Math.sqrt(D * D - dx * dx); rond(1, droite - s / 2, haut + s / 2, s); rond(0, droite - s / 2 - dx, haut + s / 2 + dy, t); return s / 2 + dy + t / 2; };
  const plan = { b, base: null, base2: null, entete: null, outils: null, zone: null };

  if (dessus) {
    const n = outils + 1, w = Math.min(50, l * 0.075), hr = 40, haut = y0 + hr + 10, A = y1 - haut; plan.outils = { x: x1 - n * w, y: y0, l: outils * w - 6, h: hr }; pave(9, x1 - w, y0, w, hr);
    const beaucoup = boutons.length > 5, emotes = beaucoup ? [10, 11].filter(a) : [], autour = (beaucoup ? [1, 2, 5, 3, 4, 6, 7] : [1, 10, 5, 2, 3]).map((i) => (i === gros ? 0 : i)).filter(a), t = borne(Math.min(H * 0.26, l * 0.12, (A - (beaucoup ? 24 : 12)) / (beaucoup ? 2.46 : 1.72)), 52, 104), s = Math.max(40, t * 0.72);
    const r1 = (t + s) / 2 + 9, r2 = r1 + s + 8, fx = x1 - Math.max(t / 2, r1 * 0.34 + s / 2) - 2, fy = y1 - t / 2; rond(gros, fx, fy, t);
    const place = (i, r, angle) => rond(i, fx + r * Math.cos(angle * Math.PI / 180), fy - r * Math.sin(angle * Math.PI / 180), s);
    autour.slice(0, 3).forEach((i, k) => place(i, r1, (autour.length === 2 ? [180, 105] : [180, 125, 70])[k])); autour.slice(3).forEach((i, k) => place(i, r2, [180, 150, 120, 90][k]));
    const R = borne(Math.min(H * 0.17, l * 0.1), 42, 76); plan.base = { x: x0 + R + 14, y: y1 - R - 6, r: R }; emotes.forEach((i, k) => pave(i, x0 + 2 * R + 32 + k * 54, y1 - 42, 48, 42));
    plan.zone = { x: 0, y: H * 0.22, l: L * 0.42, h: H * 0.78 }; plan.entete = null; return plan;
  }
  if (debout) { // tenu droit : la vue ou le vide en haut, les commandes sous les pouces
    plan.entete = { x: x0, y: y0, l, h: 46 }; const plancher = y0 + 46 + E + 42 + 14; pave(9, x0, y0 + 46 + E, 84, 42); plan.outils = { x: x1 - outils * 58, y: y0 + 46 + E, l: outils * 58, h: 42 };
    const R = borne(l * 0.17, 46, 74), place = l - 2 * R - 18, R2 = deux ? borne(l * 0.14, 38, 56) : 0; let bas = y1, haut;
    if (grand) {
      const t = borne(H * 0.3, 120, 300), w = l * 0.6; pave(0, x0, bas - t, w, t); pave(1, x0 + w + 10, bas - t, l - w - 10, t); haut = bas - t - 14; const h = borne(H * 0.1, 50, 90); const s = [5, 10].filter(a); s.forEach((i, k) => pave(i, x0 + k * (l + 10) / s.length, haut - h, (l + 10) / s.length - 10, h)); if (s.length) haut -= h + 14;
      const r = Math.min(R, (haut - (y0 + 96 + E)) / 2 - 6); plan.base = { x: L / 2, y: haut - r - 6, r }; plan.zone = { x: 0, y: y0 + 96 + E, l: L, h: haut - (y0 + 96 + E) }; return plan;
    }
    if (losange) { const t = Math.min(82, place / 2.6, (bas - plancher - 52 - 16 - (deux ? 2 * R2 + 14 : 0)) / 2.6), d = t * 0.8, cy = bas - (deux ? 2 * R2 + 14 : 0) - d - t / 2; quatre(x1 - d - t / 2, cy, t); if (deux) plan.base2 = { x: x1 - d - t / 2, y: bas - R2, r: R2 }; haut = cy - d - t / 2; plan.base = { x: x0 + R, y: borne(cy + (deux ? R2 : 0), haut + R, bas - R), r: R }; }
    else { const t = Math.min(118, place / 1.64), h = t * 0.42 + Math.sqrt((0.92 * t + 10) ** 2 - (0.72 * t) ** 2) + t / 2; arc(x1, bas - h, t); haut = bas - h; plan.base = { x: x0 + R, y: bas - Math.max(R, h * 0.42), r: R }; }
    const rang = [6, 4, 10, 11, 5, 7].filter(a), hr = 52, y = haut - 16 - hr;
    if (rang.length > 1) { const w = (l - 6 * (rang.length - 1)) / rang.length; rang.forEach((i, k) => pave(i, x0 + k * (w + 6), y, w, hr)); } else if (rang.length) pave(rang[0], x1 - l * 0.46, y, l * 0.46, hr);
    plan.zone = { x: 0, y: y + hr + 6, l: x0 + 2 * R + 6, h: H - y - hr - 6 }; return plan;
  }

  const hg = borne(H * 0.15, 38, 62), wg = borne(l * 0.145, 58, 120), yc = y0 + hg + 14, A = y1 - yc; // gâchettes, puis la place qui reste dessous
  const R = borne(Math.min(A * 0.36, l * 0.11), 42, 78), bg = x0 + 2 * R + 6; let bd, sommet = y0; // bords du milieu
  if (grand) {
    const g = Math.max(L * 0.5, bg + outils * 50 + 24), w = x1 - g, h = Math.max(48, (y1 - y0) * 0.27), t = y1 - y0 - h - 14, p = w * 0.62;
    const s = [5, 10].filter(a); s.forEach((i, k) => pave(i, g + k * (w + 10) / s.length, y0, (w + 10) / s.length - 10, h)); pave(0, g, y0 + h + 14, p, t); pave(1, g + p + 10, y0 + h + 14, w - p - 10, t); bd = g - E; plan.entete = { x: x0, y: y0, l: bd - x0, h: hg };
  } else {
    const gauche = [6, 4].filter(a), droite = [5, 7, ...(losange ? [] : [10])].filter(a); gauche.forEach((i, k) => pave(i, x0 + k * (wg + E), y0, wg, hg));
    if (droite.length === 1) pave(droite[0], x1 - 2 * wg - E, y0, 2 * wg + E, hg); else droite.forEach((i, k) => pave(i, x1 - (droite.length - k) * (wg + E) + E, y0, wg, hg));
    const eg = gauche.length ? x0 + gauche.length * (wg + E) : x0, ed = droite.length ? x1 - Math.max(2, droite.length) * (wg + E) - E : x1, e = Math.min(L / 2 - eg, ed - L / 2, 150); plan.entete = { x: L / 2 - e, y: y0, l: 2 * e, h: hg };
    if (losange) { const t = Math.min(88, A / 2.6, l * (deux ? 0.1 : 0.12)), d = t * 0.8, cx = x1 - d - t / 2, cy = yc + A * (deux ? 0.44 : 0.5); quatre(cx, borne(cy, yc + d + t / 2, y1 - d - t / 2), t); bd = cx - d - t / 2 - E;
      if (deux) { const r = borne(Math.min(A * 0.27, l * 0.075), 32, 62); plan.base2 = { x: bd - r, y: y1 - r, r }; bd -= 2 * r + E; } }
    else { const t = Math.min(128, (A - 13) / 1.5, l * 0.17), h = t * 0.42 + Math.sqrt((0.92 * t + 10) ** 2 - (0.72 * t) ** 2) + t / 2; arc(x1 - 2, yc + (A - h) * 0.5, t); bd = b[0].x - t / 2 - E; }
  }
  /* Le milieu : pause, L3 et R3, puis les réglages tout en bas, loin des pouces. */
  const wo = Math.min(58, (bd - bg - 2 * E) / outils), l3 = losange && (a(10) || a(11)), w3 = l3 ? Math.min(76, (bd - bg - 3 * E) / 2) : 0, wm = wo * outils, demi = Math.max(wm, 2 * w3 + E) / 2, cx = borne(L / 2, bg + E + demi, bd - E - demi), ho = 42; plan.outils = { x: cx - wm / 2, y: y1 - ho + 4, l: wm, h: ho };
  const hp = borne(A * 0.22, 38, 48); pave(9, cx - 42, yc, 84, hp);
  if (l3) { const w = w3, y = (yc + hp + y1 - ho + 4) / 2, h = Math.min(44, y1 - ho - yc - hp - 2 * E); if (a(10)) pave(10, cx - w - 4, y - h / 2, w, h); if (a(11)) pave(11, cx + 4, y - h / 2, w, h); }
  plan.base = { x: x0 + R + 2, y: borne(yc + A * 0.54, yc + R, y1 - R), r: R }; plan.zone = { x: 0, y: (a(4) || a(6)) ? yc - 6 : 0, l: bg + 2, h: H };
  return plan;
}
if (typeof module !== 'undefined') module.exports = { planManette };
