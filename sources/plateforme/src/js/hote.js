/* Placé en tête de chaque jeu par construire.py. Sans plateforme autour, il ne fait rien.
 * Il remplace, dans la page du jeu seulement, ce que la plateforme gère : manettes, plein écran, son, touche Échap. */
(() => {
  let hote = null;
  try { hote = window.parent !== window ? window.parent.KayouHote : null; } catch { /* page parente d'un autre site */ }
  if (!hote) return;

  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => hote.manettes() });

  // Le plein écran doit porter sur toute la plateforme, sinon ses menus disparaissent.
  Element.prototype.requestFullscreen = () => { hote.pleinEcran(); return Promise.resolve(); };
  Document.prototype.exitFullscreen = () => { hote.pleinEcran(); return Promise.resolve(); };
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => (hote.enPleinEcran() ? document.documentElement : null) });

  // Le son s'arrête avec la pause ou le bouton Son, même si le jeu essaie de le relancer.
  const contextes = new Set();
  let muet = true;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) {
    window.AudioContext = window.webkitAudioContext = class extends Audio {
      constructor(...a) { super(...a); contextes.add(this); if (muet) super.suspend().catch(() => {}); }
      resume() { return muet ? Promise.resolve() : super.resume(); }
    };
  }
  // Un jeu caché ou en pause ne calcule plus rien. Pendant la fiche, il tourne au ralenti pour finir de se préparer.
  const vraiRaf = window.requestAnimationFrame.bind(window), file = new Map();
  /* La vue de chaque joueur, pour son téléphone. Le jeu donne une fonction : KayouJeu.vue((v) => ({ rendu, scene, camera, apres })), avec v = { joueur, vue: 'fps' ou 'haut', cap, pente }.
   * Elle place la caméra (voir KayouJeu.placer), cache ce qui gêne, et apres() remet tout. L'image est dessinée dans un coin du canevas du jeu, copiée, puis recouverte par l'image normale.
   * Elle est plus large que l'écran du téléphone (MARGE) et porte en bas, sur un vingt-cinquième, l'angle de la caméra en noir et blanc : le téléphone la décale tout de suite quand la tête tourne. */
  const MARGE = 1.25, CHAMP = 1.5, toiles = new Map(); let vueJeu = null;
  function coder(g, l, y, haut, fps, cap, pente) { const a = Math.round((cap / (2 * Math.PI) + 1) % 1 * 1023), b = Math.round((pente + 1) / 2 * 255), n = 20; let v = (fps ? '10' : '01') + a.toString(2).padStart(10, '0') + b.toString(2).padStart(8, '0'); for (let i = 0; i < n; i++) { g.fillStyle = v[i] === '1' ? '#fff' : '#000'; g.fillRect(Math.round(i * l / n), y, Math.ceil(l / n), haut); } }
  /* Dessiner une vue coûte presque autant que l'image du jeu. Pour rester fluide à plusieurs : une seule vue par image, sans contours ni calculs refaits,
   * plus petite quand il y a plus de téléphones, et encore plus petite tant que le jeu ralentit. */
  const TAILLES = [800, 640, 512, 416], ATTENTES = [30, 34, 40, 50]; let niveau = 0, rythme = 16.7, lent = 0, calme = 0, avantVue = 0, combien = 0, mesure = { vues: 0, ms: 0 };
  function regler(t, n) {
    const dt = t - avantVue; avantVue = t; if (n !== combien) { combien = n; niveau = Math.min(2, n - 1); lent = calme = 0; } if (dt <= 0 || dt > 400) return;
    rythme += (dt - rythme) * 0.05; lent = rythme > 21 ? lent + dt : 0; calme = rythme < 18 ? calme + dt : 0;
    if (lent > 1200 && niveau < 3) { niveau += 1; lent = calme = 0; } else if (calme > 15000 && niveau > Math.min(1, n - 1)) { niveau -= 1; calme = 0; }
  }
  /* Les contours noirs, dessinés deux fois chacun, ne se voient presque pas sur un petit écran. */
  const contours = new WeakMap();
  function sansContours(scene, t) {
    let k = contours.get(scene); if (!k || t - k.t > 1000) { const l = new Set(); scene.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && o.material.side === 1 && o.material.isMeshBasicMaterial) l.add(o.material); }); contours.set(scene, k = { t, l }); }
    const vus = [...k.l].filter((m) => m.visible); for (const m of vus) m.visible = false; return () => { for (const m of vus) m.visible = true; };
  }
  function peindreVues(t) {
    if (!vueJeu || allure !== 1) return; const l = hote.vues?.() || []; if (!l.length) { avantVue = t; return; } regler(t, l.length);
    const v = l.sort((a, b) => (toiles.get(a.joueur)?.t || 0) - (toiles.get(b.joueur)?.t || 0))[0]; let o = toiles.get(v.joueur); // celle qui attend depuis le plus longtemps
    if (!o) { const c = document.createElement('canvas'); toiles.set(v.joueur, o = { c, g: c.getContext('2d', { alpha: false }), t: 0 }); }
    if (t - o.t < ATTENTES[niveau] - 4 || t - derniere < rythme * (niveau === 3 && rythme > 24 ? 1.5 : 0.5)) return;
    const debut = performance.now(), q = vueJeu(v); if (!q) { o.t = t; return; } derniere = t;
    const { rendu, scene, camera } = q, d = rendu.domElement, L = Math.min(TAILLES[niveau], d.width) & ~3, H = Math.min(d.height, Math.round(L * v.h / v.l)) & ~3, x = 1 / rendu.getPixelRatio(), ombres = rendu.shadowMap.autoUpdate, bande = Math.round(H / 48) * 2, places = scene.matrixWorldAutoUpdate;
    camera.aspect = L / H; camera.fov = 2 * Math.atan(Math.tan((q.champ || CHAMP) / 2) * MARGE * H / L) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const remettre = sansContours(scene, t); rendu.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false; rendu.setScissorTest(true); rendu.setViewport(0, 0, L * x, H * x); rendu.setScissor(0, 0, L * x, H * x);
    try { rendu.render(scene, camera); if (o.c.width !== L || o.c.height !== H + bande) { o.c.width = L; o.c.height = H + bande; } o.g.drawImage(d, 0, d.height - H, L, H, 0, 0, L, H); q.dessus?.(o.g, L, H); coder(o.g, L, H, bande, v.vue === 'fps', v.cap, v.pente); }
    finally { remettre(); q.apres?.(); scene.matrixWorldAutoUpdate = places; rendu.setScissorTest(false); rendu.setViewport(0, 0, d.width * x, d.height * x); rendu.setScissor(0, 0, d.width * x, d.height * x); rendu.shadowMap.autoUpdate = ombres; }
    o.t = t; hote.montrer(v.joueur, o.c, l.length); mesure.vues += 1; mesure.ms += performance.now() - debut;
  }
  let derniere = 0;
  const VIDEO = false; // coupé : à trois téléphones, l'ordinateur de Théo ne suivait pas et la page se fermait
  let allure = 6, image = 0, numero = 0, pannes = 0; // 1 : toutes les images, 6 : une sur six, 0 : aucune
  window.requestAnimationFrame = (f) => { file.set(++numero, f); return numero; };
  window.cancelAnimationFrame = (n) => { file.delete(n); };
  (function battre() {
    vraiRaf(battre); image += 1;
    if (!allure || image % allure) return;
    const l = [...file.values()], t = performance.now(); file.clear();
    try { peindreVues(t); } catch (e) { vueJeu = null; hote.sansVues?.(); setTimeout(() => { throw e; }); } // une vue en panne ne doit jamais arrêter le jeu
    let rate = false; for (const f of l) { try { f(t); } catch (e) { rate = true; if (!pannes) setTimeout(() => { throw e; }); } }
    pannes = rate ? pannes + 1 : 0; if (pannes === 90) parent.postMessage({ type: 'kayou:erreur' }, '*'); // une seconde et demie sans une image : la plateforme propose de recommencer
  })();
  window.KayouJeu = {
    vue(f, o = {}) { if (!VIDEO) return; vueJeu = f; hote.avecVues?.(o); }, // o.rail : le jeu va tout droit ; tourner la tête ne change pas la direction du stick, et v.cap vaut 0 devant soi
    /* Pour un jeu en rail : les yeux en (x, y, z), qui regardent vers l'avant (dx, dy, dz) ; sinon la vue de côté, centrée sur le joueur. */
    suivre(camera, v, [x, y, z], [dx, dy, dz], haut = [0, 1, 0], recul = 20) {
      camera.up.set(...haut); if (v.vue !== 'fps') { camera.up.set(0, 1, 0); camera.position.set(x + 2, y + 2, z + recul); camera.lookAt(x + 2, y + 1, z); return; }
      const c = Math.cos(v.cap), s = Math.sin(v.cap), k = Math.cos(v.pente), p = Math.sin(v.pente), g = [dy * haut[2] - dz * haut[1], dz * haut[0] - dx * haut[2], dx * haut[1] - dy * haut[0]]; // g : la droite
      camera.position.set(x, y, z); camera.lookAt(x + (dx * c + g[0] * s) * k + haut[0] * p, y + (dy * c + g[1] * s) * k + haut[1] * p, z + (dz * c + g[2] * s) * k + haut[2] * p);
    },
    /* Les yeux en (x, y, z), ou la caméra au-dessus du joueur à cette hauteur. Le haut de la carte est vers z négatif. */
    placer(camera, v, x, y, z, haut = 15) { if (v.vue === 'fps') { const c = Math.cos(v.pente); camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(x + Math.sin(v.cap) * c, y + Math.sin(v.pente), z - Math.cos(v.cap) * c); } else { camera.position.set(x, haut, z + haut * 0.42); camera.up.set(0, 1, 0); camera.lookAt(x, 0, z); } },
    get mesureVues() { return { niveau, rythme, ...mesure }; }, // pour les essais
    regarder(joueur, cap) { hote.regarder?.(joueur, cap); }, // tourne la tête de ce joueur, par exemple quand il revient en jeu
    allure(n) { allure = n; },
    silence(oui) { muet = oui; for (const c of contextes) (oui ? c.suspend() : c.resume()).catch(() => {}); },
  };

  // La plateforme voit chaque touche d'abord et dit si le jeu peut la recevoir.
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (e) => {
      if (e.kayou) return;
      if (!hote.touche(e)) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
  }
})();
