// Jeux Kayou en entier, avec de vrais échanges WebRTC. Usage : node plateforme.js <dossier dézippé> [jeu ...]
const { chromium } = require('/opt/node-tools/node_modules/playwright'), { spawn } = require('child_process');
const LIGNE = /^https/.test(process.argv[2]), S = process.argv[2], JEUX = process.argv.slice(3), PORT = 8000 + Math.floor(Math.random() * 1500), U = LIGNE ? S : `http://localhost:${PORT}/jeux-kayou/`, SRV = process.env.SRV || '/home/user/essaisrv/srv.js', SANS_DIRECT = !!process.env.SANS_DIRECT;
(async () => {
  const php = spawn('node', LIGNE ? ['-e', 'setInterval(()=>{},1e5)'] : [SRV, S, PORT], { detached: true, stdio: 'ignore' }), nav = [], erreurs = [];
  const ok = (n, v) => { console.log(v ? 'ok  ' : 'RATÉ', n); if (!v) process.exitCode = 1; };
  try {
    await new Promise((r) => setTimeout(r, 1500));
    const ouvrir = async (nom, o, url) => { const b = await chromium.launch({ ...(LIGNE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); nav.push(b); const p = await (await b.newContext(o)).newPage(); if (!LIGNE) await p.addInitScript(([port, sans]) => { window.PEER_OPTS = { host: '127.0.0.1', port: port + 1, path: '/', secure: false, config: { iceServers: [], iceTransportPolicy: sans ? 'relay' : 'all' } }; window.RELAIS = [`ws://localhost:${port + 2}`]; }, [PORT, SANS_DIRECT]); p.on('pageerror', (e) => erreurs.push(nom + ' ' + e.stack.slice(0, 400))); if (process.env.MODELE) await p.addInitScript((m) => { try { localStorage.setItem('kayou.manette', JSON.stringify({ modele: m })); } catch { } }, process.env.MODELE); await p.goto(url); return p; };
    const pc = await ouvrir('pc', { viewport: { width: 960, height: 540 } }, U); const bout = pc.locator('[data-faire=telephone]'); await bout.waitFor({ timeout: 15000 });
    const tag = JEUX[0] || 'x'; if (tag === 'cache-cache') await pc.screenshot({ path: '/tmp/p-feu.png' });
    await bout.click(); await pc.waitForSelector('.qr svg'); const code = await pc.evaluate(() => localStorage.getItem('kayou.code'));
    const M = { hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } }, tel = await ouvrir('tel', M, U + 'manette.html#' + code);
    await tel.waitForFunction(() => document.querySelector('.seul').hidden, null, { timeout: 30000 }); ok('téléphone relié', true);
    const cdp = await tel.context().newCDPSession(tel), d = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l });
    const pos = (i) => tel.evaluate((k) => { const r = document.querySelector(`[data-i="${k}"]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 }; }, i), appui = async (i, ms = 60) => { await d('touchStart', [await pos(i)]); await tel.waitForTimeout(ms); await d('touchEnd', []); await tel.waitForTimeout(500); };
    const jusqua = async (f, bon, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (bon(v)) return v; await pc.waitForTimeout(60); } while (Date.now() - t < ms); return v; }; // l'affichage 3D est très lent ici
    await appui(0); let e = await jusqua(() => pc.evaluate(() => Kayou.etat.joueurs.map((j) => [j.source, j.appareil])), (v) => v.length); ok('A fait rejoindre depuis le QR code : ' + JSON.stringify(e), e.length === 1 && e[0][0] === 'pad:100');
    if (tag === 'cache-cache') await pc.screenshot({ path: '/tmp/p-qr.png' });
    await pc.evaluate(() => Kayou.FAIRE.fermer());
    for (const id of JEUX) {
      await pc.evaluate((k) => { const i = [...document.querySelectorAll('.tablette')].findIndex((_, n) => n === k); Kayou.FAIRE.fiche(i); }, ['cache-cache', 'esquive', 'cro-macons', 'chateau-magnon', 'ptero-squad', 'kayou', 'speed-dino'].indexOf(id)); await pc.waitForTimeout(300); await pc.evaluate(() => Kayou.FAIRE.lancer());
      await pc.waitForFunction(() => Kayou.etat.partie?.lancee, null, { timeout: 40000 }); await pc.waitForTimeout(1500);
      const jeu = () => pc.evaluate(() => { const g = Kayou.etat.page.f.contentWindow.navigator.getGamepads()[0]; return g && { x: g.axes[0], b: g.buttons.map((v, i) => (v.pressed ? i : -1)).filter((i) => i >= 0) }; });
      if (['cache-cache', 'kayou'].includes(id)) await tel.waitForSelector('.mt:not(.peu)', { timeout: 15000 }); if (await pc.evaluate(() => Kayou.etat.page.copie)) await tel.waitForSelector('.mt.dessus', { timeout: 40000 }); /* la vue du jeu passe sous la manette, qui se range autrement */ const vus = []; for (const i of await tel.evaluate(() => [...document.querySelectorAll('.b')].filter((x) => x.offsetWidth && x.dataset.i !== '9').map((x) => +x.dataset.i))) { await d('touchStart', [await pos(i)]); vus.push([i, ...(await jusqua(jeu, (g) => g?.b.length)).b]); await d('touchEnd', []); await jusqua(jeu, (g) => !g.b.length); }
      ok(`${id} : boutons du téléphone -> du jeu ${JSON.stringify(vus)}`, vus.length >= 3 && vus.every((v) => v.length === 2 && v[1] === (['cache-cache', 'kayou'].includes(id) ? v[0] : [0, 1, 0, 1, 5, 5, 5, 5][v[0]])));
      await d('touchStart', [{ x: 150, y: 250, id: 1 }]); await d('touchMove', [{ x: 230, y: 250, id: 1 }]); const s = await jusqua(jeu, (g) => g.x > 0.95); await d('touchEnd', []); ok(`${id} : stick ${s.x}`, s.x > 0.95);
      await tel.screenshot({ path: `/tmp/t-${id}.png` });
      await appui(9); ok(`${id} : le bouton Pause met en pause`, await jusqua(() => pc.evaluate(() => Kayou.etat.panneau), (v) => v === 'pause') === 'pause'); await pc.evaluate(() => Kayou.FAIRE.feu());
    }
    ok('aucune erreur ' + erreurs.join('\n'), !erreurs.length);
  } finally { for (const b of nav) await b.close().catch(() => {}); process.kill(-php.pid); }
})().catch((e) => { console.log('RATÉ', e.message.slice(0, 500)); process.exit(1); });
