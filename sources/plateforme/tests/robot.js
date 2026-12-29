// Manette perdue, robot, puis retour, dans chaque jeu : node robot.js
const { ouvrir } = require('./base'), NB = +process.env.NB || 6;
(async () => { for (let g = 0; g < NB; g++) { const k = await ouvrir({ viewport: { width: 1280, height: 720 } }), { p, bouton } = k;
  for (let i = 0; i < 2; i++) await p.evaluate((n) => pad(n), i); await bouton(0, 0); await bouton(1, 0); await p.waitForTimeout(900);
  await p.evaluate((n) => { Kayou.FAIRE.fiche(n); Kayou.FAIRE.lancer(); }, g); await p.waitForTimeout(4500);
  await p.evaluate(() => { window.__sauve = PADS[1]; PADS[1] = null; }); await p.waitForTimeout(500); const un = await p.evaluate(() => document.querySelector("#panneau")?.innerText.slice(0, 80));
  await p.evaluate(() => Kayou.reprendre ? Kayou.reprendre() : Kayou.FAIRE.reprendre()); await p.waitForTimeout(1200); const deux = await p.evaluate(() => KayouHote.manettes().map((x) => !!x).slice(0, 2).join()); await p.screenshot({ path: `/tmp/robot${g}.png` });
  await p.evaluate(() => { PADS[1] = window.__sauve; }); await bouton(1, 0); await p.waitForTimeout(700); console.log(g, JSON.stringify(un), deux, await p.evaluate(() => KayouHote.manettes().map((x) => !!x).slice(0, 2).join()), k.erreurs); await k.fin(); } })();
