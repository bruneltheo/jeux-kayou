// Perte de focus signalée par le jeu, puis reprise : node focus.js [jeu]
const { ouvrir } = require('./base'), NB = +process.env.NB || 6;
(async () => { await Promise.all((process.argv[2] ? [+process.argv[2]] : [...Array(NB).keys()]).map(async (g) => { const k = await ouvrir({ viewport: { width: 1280, height: 720 } }), { p, bouton, etat } = k;
  for (let i = 0; i < 2; i++) { await p.evaluate((n) => pad(n), i); await bouton(i, 0); } await p.waitForTimeout(900);
  await p.evaluate((n) => { Kayou.FAIRE.fiche(n); Kayou.FAIRE.lancer(); }, g); await p.waitForFunction(() => Kayou.etat.partie?.lancee, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.recus = []; const f = document.querySelector('iframe').contentWindow; f.addEventListener('message', (e) => recus.push(e.data.type)); f.dispatchEvent(new Event('blur')); f.parent.postMessage({ type: 'kayou:pause' }, '*'); });
  await p.waitForTimeout(2000); const a = await etat(); await bouton(0, 9); await p.waitForTimeout(1500); const b = await etat(); await p.screenshot({ path: `/tmp/focus${g}.png` }); console.log(g, a.panneau, b.panneau, await p.evaluate(() => recus.join()), k.erreurs); await k.fin(); })); })();
