// Une manette perdue, un ordi la remplace, puis « Recommencer » : l'ordi doit garder la place, pas un joueur immobile. node recommencer.js <jeu 0 à 7> [menu]
const { ouvrir } = require('./base'), assert = require('assert'), g = +process.argv[2] || 0;
(async () => { const k = await ouvrir({ viewport: { width: 640, height: 360 } }), { p, bouton } = k;
  for (let i = 0; i < 2; i++) { await p.evaluate((n) => pad(n), i); await bouton(i, 0); } await p.waitForTimeout(900);
  await p.evaluate((n) => { Kayou.FAIRE.fiche(n); Kayou.FAIRE.lancer(); }, g); await p.waitForFunction(() => Kayou.etat.partie?.lancee, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.garde_ = PADS[1]; PADS[1] = null; }); await p.waitForFunction(() => Kayou.etat.panneau === 'pause', null, { timeout: 20000 });
  await p.evaluate(() => Kayou.FAIRE.reprendre()); await p.waitForTimeout(600);
  await p.evaluate(() => { const w = document.querySelector('#cadre iframe').contentWindow; window.recus = []; w.addEventListener('message', (e) => recus.push([e.data.type, e.data.joueur, e.data.robot])); });
  if (process.argv[3]) { await bouton(0, 9); await p.waitForFunction(() => Kayou.etat.panneau === 'pause'); } // par le menu pause, comme un joueur
  await p.evaluate(() => { recus.length = 0; Kayou.FAIRE.rejouer(); }); await p.waitForTimeout(1200);
  const l = await p.evaluate(() => recus), i = l.findIndex((x) => x[0] === 'kayou:demarrer'), e = await k.etat(); assert(i >= 0); assert(l.slice(i).some((x) => x[0] === 'kayou:remplacer' && x[1] === 1 && x[2] === true), JSON.stringify(l)); assert.equal(e.panneau, null);
  await p.evaluate(() => { PADS[1] = garde_; }); await p.waitForTimeout(300); await bouton(1, 0, 200); await p.waitForTimeout(500); assert((await p.evaluate(() => recus)).some((x) => x[0] === 'kayou:remplacer' && x[2] === false), 'le joueur ne reprend pas sa place');
  assert.deepEqual(k.erreurs.filter((x) => !/WebSocket/.test(x)), []); console.log(g, 'recommencer : passe'); await k.fin(); })().catch((e) => { console.log(g, 'ÉCHEC', String(e.message).slice(0, 500)); process.exit(1); });
