// Banc d'essai : serveur local, manettes simulées. Sert de base aux autres essais.
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '../site'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', jpg: 'image/jpeg' };
exports.ouvrir = async (o = {}) => {
  const srv = http.createServer((q, r) => { const f = path.join(SITE, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.setHeader('content-type', TYPES[f.split('.').pop()] || 'text/plain'); r.end(d); } }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 }, ...o }), erreurs = [];
  p.on('pageerror', (e) => erreurs.push(String(e.stack).slice(0, 500))); p.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text()) && erreurs.push(m.text().slice(0, 300)));
  await p.addInitScript(() => { if (window !== window.top) return; window.PADS = []; navigator.getGamepads = () => window.PADS; window.pad = (i, id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', mapping = 'standard', axes = [0, 0, 0, 0], n = 17) => { window.PADS[i] = { index: i, id, mapping, connected: true, axes, buttons: Array.from({ length: n }, () => ({ pressed: false, value: 0 })) }; }; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(900);
  const bouton = async (i, k, ms = 90) => { await p.evaluate(([a, c]) => { PADS[a].buttons[c] = { pressed: true, value: 1 }; }, [i, k]); await p.waitForTimeout(ms); await p.evaluate(([a, c]) => { PADS[a].buttons[c] = { pressed: false, value: 0 }; }, [i, k]); await p.waitForTimeout(90); };
  const etat = () => p.evaluate(() => { const e = Kayou.etat; return { ecran: e.ecran, panneau: e.panneau, jeu: e.jeu, joueurs: e.joueurs.map((j) => [j.place, j.source, j.appareil]), lancee: e.partie?.lancee, finie: e.partie?.finie, vise: e.vise?.textContent.slice(0, 30), os: e.garde.os.join() }; });
  return { p, b, erreurs, bouton, etat, vue: (n) => p.screenshot({ path: `/tmp/${n}.png` }), fin: async () => { await b.close(); srv.close(); } };
};
