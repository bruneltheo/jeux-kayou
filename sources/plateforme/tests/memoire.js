// Une soirée : on enchaîne les jeux dans la même page et on relève la mémoire du navigateur. node memoire.js [tours]
const { ouvrir } = require('./base'), { execSync } = require('child_process');
const rss = () => Math.round(execSync('ps -eo rss,args').toString().split('\n').filter((l) => /headless|chrome/.test(l) && /--type=(renderer|gpu)/.test(l)).reduce((s, l) => s + parseInt(l), 0) / 1024);
(async () => { const k = await ouvrir({ viewport: { width: 1280, height: 720 } }), { p, bouton } = k; for (let i = 0; i < 2; i++) { await p.evaluate((n) => pad(n), i); await bouton(i, 0, 300); }
  console.log('accueil', rss(), 'Mo');
  for (let t = 0; t < (+process.argv[2] || 2); t++) for (let g = 0; g < 6; g++) { await p.evaluate((n) => Kayou.FAIRE.fiche(n), g); await p.waitForTimeout(3000); await p.evaluate(() => Kayou.FAIRE.lancer()); await p.waitForTimeout(9000); const haut = rss(); await p.evaluate(() => Kayou.FAIRE.feu()); await p.waitForTimeout(2500); console.log('tour', t + 1, 'jeu', g, 'en jeu', haut, 'Mo, au retour', rss(), 'Mo', (await k.etat()).ecran); }
  console.log(k.erreurs); await k.fin(); })();
