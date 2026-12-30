// Fluidité de la vue envoyée à plusieurs téléphones. node trois.js <site assemblé> <jeu> [téléphones]. Les chiffres se comparent entre deux versions, sur la même machine.
const { chromium } = require('/opt/node-tools/node_modules/playwright'), { spawn } = require('child_process');
const [S, JEU, NB = '3'] = process.argv.slice(2), PORT = 8000 + Math.floor(Math.random() * 1500), U = `http://localhost:${PORT}/jeux-kayou/`;
(async () => {
  const srv = spawn('node', [process.env.SRV || '/home/user/essaisrv/srv.js', S, PORT], { stdio: 'ignore' }), nav = [], err = [];
  try {
    await new Promise((r) => setTimeout(r, 1200)); const args = ['--disable-features=WebRtcHideLocalIpsWithMdns', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
    const page = async (b, o, url) => { const p = await (await b.newContext(o)).newPage(); p.on('pageerror', (e) => err.push(e.message)); await p.addInitScript(`window.PEER_OPTS={host:'127.0.0.1',port:${PORT + 1},path:'/',secure:false,config:{iceServers:[]}};window.RELAIS=['ws://localhost:${PORT + 2}'];`); await p.goto(url); return p; };
    const b1 = await chromium.launch({ args }), b2 = await chromium.launch({ args }); nav.push(b1, b2);
    const [l, h] = (process.env.PC || '640x360').split('x').map(Number), pc = await page(b1, { viewport: { width: l, height: h } }, U); await pc.waitForFunction(() => !document.querySelector('[data-faire=telephone]').hidden); const code = await pc.evaluate(() => localStorage.getItem('kayou.code')), T = [];
    for (let i = 0; i < +NB; i++) { const t = await page(b2, { hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } }, U + 'manette.html#' + code); await t.waitForFunction(() => document.querySelector('.seul').hidden, null, { timeout: 30000 }); const r = await t.locator('[data-i="0"]').boundingBox(); await t.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await pc.waitForFunction((n) => Kayou.etat.joueurs.length === n, i + 1, { timeout: 9000 }); T.push(t); }
    await pc.evaluate((j) => Kayou.FAIRE.fiche(JEUX.findIndex((x) => x.id === j)), JEU); await pc.waitForTimeout(400); await pc.evaluate(() => Kayou.FAIRE.lancer()); await pc.waitForFunction(() => Kayou.etat.partie?.lancee, null, { timeout: 40000 });
    if (JEU === 'kayou') await pc.evaluate("Kayou.etat.page.f.contentWindow.eval('lancePartie()')");
    for (const t of T) await t.waitForFunction(() => document.querySelector('.mt.dessus .film'), null, { timeout: 40000 }); await pc.waitForTimeout(6000);
    const compte = () => pc.evaluate(async () => { let n = 0, vie = true; const f = () => { n++; if (vie) requestAnimationFrame(f); }; f(); await new Promise((r) => setTimeout(r, 8000)); vie = false; return +(n / 8).toFixed(1); });
    const tel = (t) => t.evaluate(async () => { const v = document.querySelector('.film video'); if (!v) return null; let n = 0, der = performance.now(), pire = 0, vie = true; const f = () => { if (!vie) return; const m = performance.now(); pire = Math.max(pire, m - der); der = m; n++; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); await new Promise((r) => setTimeout(r, 8000)); vie = false; return { images: +(n / 8).toFixed(1), pire: Math.round(pire), taille: `${v.videoWidth}x${v.videoHeight}`, delai: document.querySelector('.delai').textContent }; });
    const [p, ...q] = await Promise.all([compte(), ...T.map(tel)]); console.log(JEU, 'ordinateur', p, 'images/s'); q.forEach((x, i) => console.log('  téléphone', i + 1, JSON.stringify(x)));
    console.log('  ', JSON.stringify(await pc.evaluate(() => Kayou.etat.page.f.contentWindow.KayouJeu.mesureVues || null)));
    if (err.length) { console.log('RATÉ', err.join('\n').slice(0, 500)); process.exitCode = 1; }
  } finally { for (const b of nav) await b.close().catch(() => {}); srv.kill(); }
})().catch((e) => { console.log('RATÉ', e.message.slice(0, 500)); process.exit(1); });
