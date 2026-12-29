/* Une joueuse au clavier, seule : lancer, tirer, descendre, choisir une amélioration, pause. node test/clavier.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  p.on('pageerror', e => console.log('ERREUR', e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../chateau-magnon.html')); await p.waitForTimeout(500);
  const av = s => p.evaluate(s => ChateauMagnon.avancer(s), s), K = async (k, s = 0.05) => { await p.keyboard.down(k); await av(s); await p.keyboard.up(k); await av(0.05); };
  const J = () => p.evaluate(() => { const e = ChateauMagnon.etat, q = e.partie, j = q?.js.find(x => !x.robot); return { ecran: e.etat, phase: q?.phase, vague: q?.vague, etat: j?.etat, x: j && Math.round(j.x), pts: j?.points, choix: j?.choix, pret: j?.pret, pv: q && Math.round(q.camps[0].pv), stade: q?.camps[0].stade, niv: j?.niveau }; });
  await p.evaluate(() => ChateauMagnon.regler({ fixe: true })); await av(0.1);
  await K('Space'); console.log('rejoint', JSON.stringify(await J())); await K('Space', 1.2); console.log('lancé', JSON.stringify(await J())); await av(4);
  await K('KeyD', 0.3); await K('Space', 1); console.log('tir', JSON.stringify(await J())); await K('KeyE'); await av(0.7); console.log('descente', JSON.stringify(await J())); await K('KeyW', 0.1); await av(1.2); console.log('remonte', JSON.stringify(await J()));
  await K('Escape'); console.log('pause', JSON.stringify(await J())); await K('Escape'); console.log('reprise', JSON.stringify(await J()));
  await p.keyboard.down('Space'); for (let i = 0; i < 150; i++) { await av(1); if ((await J()).phase === 'choix') break; } await p.keyboard.up('Space');
  await p.evaluate(() => { ChateauMagnon.etat.partie.js.find(x => !x.robot).points += 2; }); await av(1.2); console.log('choix', JSON.stringify(await J()));
  await K('KeyS'); await p.waitForTimeout(60); await p.screenshot({ timeout: 90000, path: '/tmp/choix.png' }); console.log('bas', JSON.stringify(await J())); await K('Space'); console.log('achat', JSON.stringify(await J())); await K('KeyS'); await K('Space'); console.log('achat 2', JSON.stringify(await J()));
  for (let i = 0; i < 12 && (await J()).phase === 'choix'; i++) { await K('Space'); await av(2.5); } console.log('suite', JSON.stringify(await J())); await b.close();
})();
