const { ouvrir } = require('./base'), NB = +process.env.NB || 6; (async () => {
  const k = await ouvrir(); const { p, bouton, etat, vue } = k; await vue('a0');
  for (let i = 0; i < 4; i++) { await p.evaluate((n) => pad(n), i); await bouton(i, 0); } console.log(JSON.stringify(await etat())); await p.waitForTimeout(900); await vue('a1');
  for (let g = 0; g < NB; g++) {
    await p.evaluate(() => Kayou.FAIRE.feu()); for (let i = 0; i < 3; i++) await bouton(0, 14); for (let i = 0; i < g; i++) await bouton(0, 15); await p.waitForTimeout(200); await bouton(0, 0); await p.waitForTimeout(1200); await vue(`f${g}`); console.log(JSON.stringify(await etat()));
    await bouton(0, 0); await p.waitForTimeout(3500); await vue(`j${g}`); console.log(JSON.stringify(await etat()));
    await bouton(1, 9); await p.waitForTimeout(400); await vue(`p${g}`); console.log(JSON.stringify(await etat()));
    await bouton(1, 9); await p.waitForTimeout(300); console.log('reprise', JSON.stringify(await etat()));
    await p.evaluate(() => { PADS[2] = null; }); await p.waitForTimeout(300); console.log('perdue', JSON.stringify(await etat())); if (!g) await vue('perdu'); await p.evaluate(() => pad(2)); await bouton(2, 0); console.log('revenue', JSON.stringify(await etat())); await bouton(0, 9);
  }
  console.log('ERREURS', k.erreurs); await k.fin();
})();
