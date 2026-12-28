// Paire de Joy-Con séparée, réunie, puis paire vue comme une Xbox (Steam) : node joycon.js
const { ouvrir } = require('./base'), assert = require('assert');
(async () => { const k = await ouvrir(), { p, bouton, etat, vue } = k, src = async () => (await etat()).joueurs.map((j) => j[1]).join();
  await p.evaluate(() => { pad(0, 'Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)', 'standard', [0, 0, 0, 0], 22); pad(1, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)'); });
  await bouton(0, 14); assert.equal(await src(), 'pad:0:G'); await p.waitForTimeout(700); await vue('jc-une'); await bouton(0, 1); assert.equal(await src(), 'pad:0:G,pad:0:D');
  await p.evaluate(() => { for (const b of [4, 5]) PADS[0].buttons[b].pressed = true; }); await p.waitForTimeout(2500); await p.evaluate(() => { for (const b of [4, 5]) PADS[0].buttons[b].pressed = false; }); assert.equal(await src(), 'pad:0:G,pad:0:D');
  await bouton(1, 0); assert.equal(await src(), 'pad:0:G,pad:0:D,pad:1');
  await p.evaluate(() => Kayou.FAIRE.manettes()); await p.waitForTimeout(500); await vue('jc-pan');
  // à la manette : monter jusqu'au bouton de la Xbox et la séparer
  for (let i = 0; i < 6 && !(await etat()).vise.startsWith('Séparer'); i++) await bouton(1, 12); assert.match((await etat()).vise, /^Séparer/); await bouton(1, 0); await p.waitForTimeout(300); assert.equal(await src(), 'pad:0:G,pad:0:D,pad:1:G'); assert.match((await etat()).vise, /^Réunir/); await vue('jc-pan2');
  await p.evaluate(() => Kayou.FAIRE.separer(0)); await p.waitForTimeout(300); assert.equal(await src(), 'pad:0,pad:1:G'); await p.evaluate(() => Kayou.FAIRE.separer(0)); await p.waitForTimeout(300); await p.evaluate(() => Kayou.FAIRE.fermer()); await p.waitForTimeout(500); console.log(await src()); 
  await bouton(1, 0); await bouton(0, 14); await bouton(0, 1); console.log(await src()); assert.equal((await etat()).joueurs.length, 4);
  for (let g = 0; g < 8; g++) { await p.evaluate((n) => { Kayou.FAIRE.fiche(n); Kayou.FAIRE.lancer(); }, g); await p.waitForTimeout(4500); await p.evaluate(() => { PADS[0].axes = [0, 1, 0, 0]; }); await p.waitForTimeout(150); const x = await p.evaluate(() => { const l = KayouHote.manettes(); PADS[0].axes = [0, 0, 0, -1]; return l.slice(0, 4).map((m) => m && m.axes[0].toFixed(1)).join(); }); await p.waitForTimeout(150); const y = await p.evaluate(() => { const l = KayouHote.manettes(); PADS[0].axes = [0, 0, 0, 0]; return l.slice(0, 4).map((m) => m && m.axes[0].toFixed(1)).join(); }); console.log(g, 'stick L :', x, ' stick R :', y); await p.evaluate(() => Kayou.FAIRE.feu()); await p.waitForTimeout(300); }
  assert.deepEqual(k.erreurs, []); console.log('Joy-Con : tout passe'); await k.fin(); })().catch((e) => { console.error(e); process.exit(1); });
