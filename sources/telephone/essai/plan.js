// La disposition de la manette, sur beaucoup de tailles d'écran : rien ne se touche, rien ne sort, tout reste assez grand. node plan.js
const { planManette } = require('../../plateforme/src/js/telephone-plan.js'), TOUS = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11];
const PEU = { kayou: [0, 1, 5], switch: [0, 1, 2, 3, 5], ps4: [0, 1, 2, 3, 4, 5, 6, 7], grand: [0, 1, 5] }, fautes = new Map(); let n = 0, petit = 1e9;
const ecart = (p, q) => { // distance entre deux formes, rondes ou carrées
  if (p.rond && q.rond) return Math.hypot(p.x - q.x, p.y - q.y) - (p.l + q.l) / 2;
  if (p.rond !== q.rond) { const [c, r] = p.rond ? [p, q] : [q, p]; return Math.hypot(Math.max(0, Math.abs(c.x - r.x) - r.l / 2), Math.max(0, Math.abs(c.y - r.y) - r.h / 2)) - c.l / 2; }
  const dx = Math.abs(p.x - q.x) - (p.l + q.l) / 2, dy = Math.abs(p.y - q.y) - (p.h + q.h) / 2; return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy); };
const noter = (k, t) => { if (!fautes.has(k)) fautes.set(k, []); fautes.get(k).push(t); };
const TAILLES = []; for (let L = 560; L <= 1370; L += 27) for (const r of [0.38, 0.42, 0.46, 0.5, 0.56, 0.62, 0.75]) if (L * r >= 256) TAILLES.push([L, Math.round(L * r), false]); for (let L = 320; L <= 820; L += 25) for (const r of [1.5, 1.7, 1.9, 2.1]) if (L * r <= 1200) TAILLES.push([L, Math.round(L * r), true]);
for (const [L, H, debout] of TAILLES) for (const marges of [{}, debout ? { h: 47, b: 34 } : { g: 47, d: 47, b: 21 }]) for (const modele of Object.keys(PEU)) for (const boutons of [PEU[modele], TOUS, [...PEU[modele], 10], [0, 1], [0, 1, 5, 2]]) for (const outils of [2, 3]) for (const dessus of [false, true]) {
  const libre = L - (marges.g || 0) - (marges.d || 0); if (!debout && (libre < 540 || H - (marges.b || 0) < 250)) continue; if (debout && (H - (marges.b ? 81 : 0) < 500 || dessus) || !dessus && boutons.length === 4 && boutons.includes(2) && !boutons.includes(3)) continue; n++;
  const p = planManette({ L, H, marges, modele, boutons, outils, debout, dessus }), nom = `${modele} ${boutons.length} ${debout ? 'debout' : 'couché'}${dessus ? ' dessus' : ''}`, ou = `${L}x${H}${marges.b ? ' encoche' : ''}`;
  const f = Object.entries(p.b).map(([i, v]) => [i, v]); for (const k of ['base', 'base2']) if (p[k]) f.push([k, { x: p[k].x, y: p[k].y, l: 2 * p[k].r, h: 2 * p[k].r, rond: true }]); for (const k of ['entete', 'outils']) if (p[k]) f.push([k, { x: p[k].x + p[k].l / 2, y: p[k].y + p[k].h / 2, l: p[k].l, h: p[k].h, rond: false }]);
  for (const i of [...boutons, 9]) if (!p.b[i]) noter(nom, `${ou} manque ${i}`);
  for (const [k, v] of f) { if (!(v.l > 0) || !(v.h > 0) || v.x - v.l / 2 < (marges.g || 0) || v.x + v.l / 2 > L - (marges.d || 0) || v.y - v.h / 2 < (marges.h || 0) || v.y + v.h / 2 > H - (marges.b || 0) - 5) noter(nom, `${ou} ${k} dehors`); if (k in p.b) { petit = Math.min(petit, v.l, v.h); if (Math.min(v.l, v.h) < 38) noter(nom, `${ou} ${k} petit ${Math.min(v.l, v.h).toFixed(0)}`); } }
  if (dessus) for (const [k, v] of f) if ((v.x - v.l / 2 < L * 0.6 && v.y - v.h / 2 < H * 0.2)) noter(nom, `${ou} ${k} couvre le haut`);
  for (let i = 0; i < f.length; i++) for (let j = 0; j < i; j++) { const e = ecart(f[i][1], f[j][1]); if (e < 5.5) noter(nom, `${ou} ${f[i][0]}/${f[j][0]} ${e.toFixed(1)}`); }
}
for (const [k, l] of fautes) console.log('RATÉ', k, l.length, l.slice(0, 5).join(' | ')); if (!fautes.size) console.log(`ok   ${n} dispositions : rien ne se touche, rien ne sort ; plus petit bouton ${petit.toFixed(0)} px`); process.exitCode = fautes.size ? 1 : 0;
