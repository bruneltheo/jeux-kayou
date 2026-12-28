// Tous les boutons arrivent au jeu, à leur place, sans fausser les autres jeux : node signes.js
const { ouvrir } = require('./base'), assert = require('assert');
(async () => { const k = await ouvrir(), { p, bouton } = k; await p.evaluate(() => { pad(0); pad(1, 'Joy-Con L+R (STANDARD GAMEPAD)', 'standard', [0, 0, 0, 0], 22); }); await bouton(0, 0); await bouton(1, 14); await bouton(1, 1); await p.waitForTimeout(900);
  await p.evaluate(() => { Kayou.FAIRE.fiche(0); }); await p.waitForTimeout(1500); await p.evaluate(() => Kayou.FAIRE.lancer()); await p.waitForTimeout(1500);
  const lu = (i, b) => p.evaluate(async ([a, c]) => { PADS[a].buttons[c] = { pressed: true, value: 1 }; await new Promise((r) => setTimeout(r, 120)); const l = KayouHote.manettes().map((m) => (m ? m.buttons.flatMap((x, n) => (x.pressed ? [n] : [])).join('+') : '')); PADS[a].buttons[c] = { pressed: false, value: 0 }; await new Promise((r) => setTimeout(r, 120)); return l.slice(0, 3).join('|'); }, [i, b]);
  for (const b of [0, 1, 2, 3, 4, 5, 6, 7, 10, 11]) console.log('Xbox', b, await lu(0, b)); for (const b of [14, 13, 12, 15, 18, 19, 1, 3, 0, 2, 20]) console.log('Joy-Con', b, await lu(1, b));
  assert.deepEqual(k.erreurs, []); await k.fin(); })();
