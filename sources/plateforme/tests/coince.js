// Un jeu dont le dessin échoue à chaque image doit se signaler : la plateforme propose de recommencer, puis tout repart. node coince.js <jeu 0 à 7>
const { ouvrir } = require('./base'), assert = require('assert'), g = +process.argv[2] || 0;
(async () => { const k = await ouvrir({ viewport: { width: 640, height: 360 } }), { p, bouton } = k; await p.evaluate(() => pad(0)); await bouton(0, 0); await p.waitForTimeout(600);
  await p.evaluate((n) => { Kayou.FAIRE.fiche(n); Kayou.FAIRE.lancer(); }, g); await p.waitForFunction(() => Kayou.etat.partie?.lancee, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const f = p.frames().find((x) => x !== p.mainFrame() && /jeux\//.test(x.url())); assert.equal((await k.etat()).panneau, null);
  await f.evaluate(() => { const P = CanvasRenderingContext2D.prototype, W = WebGL2RenderingContext.prototype; window.remets = [[P, 'setTransform'], [P, 'clearRect'], [P, 'drawImage'], [W, 'drawElements'], [W, 'clear']].map(([o, n]) => { const v = o[n]; o[n] = () => { throw new Error('panne simulée'); }; return () => { o[n] = v; }; }); });
  await p.waitForFunction(() => Kayou.etat.panneau === 'pause', null, { timeout: 90000 }); const t = await p.evaluate(() => document.querySelector('#voile').textContent); assert(/coincé/.test(t), t);
  await f.evaluate(() => remets.forEach((r) => r())); await p.evaluate(() => Kayou.FAIRE.rejouer()); await p.waitForTimeout(4000); const e = await k.etat(); assert.equal(e.panneau, null, JSON.stringify(e)); assert(e.lancee);
  console.log(g, 'jeu coincé : passe'); await k.fin(); })().catch((e) => { console.log(g, 'ÉCHEC', String(e.message).slice(0, 400)); process.exit(1); });
