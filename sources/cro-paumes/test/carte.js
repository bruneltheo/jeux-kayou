/* Mille forêts : tout est accessible, rien ne tombe dans les arbres. */
const { Carte } = require('../src/carte.js'); let ko = 0, tr = {};
for (let g = 1; g <= 1000; g++) for (const taille of g % 5 ? ['normale'] : ['courte', 'normale', 'longue']) { const nb = g % 8 + 1, C = Carte.creer(g * 7919, { nb, taille }), dit = m => { ko++; if (ko < 12) console.log(g, taille, m); };
  const rive = C.noeuds.map(() => 0), f = [C.grotte.i]; rive[f[0]] = 1; while (f.length) for (const [j, e] of C.noeuds[f.shift()].v) if (!rive[j] && !C.ponts.some(p => p.e === e && p.casse)) { rive[j] = 1; f.push(j); } if (rive.some(v => !v)) dit('clairière coupée');
  for (const l of ['camps', 'coffres', 'recoltes', 'meutes', 'herbes']) for (const o of C[l]) if (!(C.sol(o.x, o.z) > 0.5)) dit(l + ' hors du chemin ' + C.sol(o.x, o.z)); if (C.camps.length !== (taille === 'courte' ? 2 : 3)) dit('camps ' + C.camps.length); if (C.coffres.length !== Math.min(12, 4 + nb)) dit('coffres'); if (C.coffres[0].n !== C.entree.i) dit('premier coffre loin');
  if (JSON.stringify(Carte.creer(g * 7919, { nb, taille }).meutes) !== JSON.stringify(C.meutes)) dit('pas la même deux fois'); (tr[taille] ??= []).push(C.total); }
for (const k in tr) console.log(k, 'chemins jusqu’au village', Math.min(...tr[k]), 'à', Math.max(...tr[k])); console.log(ko ? ko + ' KO' : 'tout est bon'); process.exit(ko ? 1 : 0);
