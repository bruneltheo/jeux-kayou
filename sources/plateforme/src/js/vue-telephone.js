/* La page d'un jeu, ouverte sur le téléphone pour y montrer la vue du joueur. Placé en tête de chaque jeu, avant hote.js, avec copie.js.
 * Le jeu ne tourne pas ici : ni règles, ni sons, ni commandes. Le téléphone reçoit une copie de la partie et la dessine avec le code du jeu, depuis les yeux du joueur.
 * Côté jeu : KayouJeu.miroir({...}), voir protocole.md. */
(() => {
  let ici = null; try { ici = window.parent !== window ? window.parent.KayouVueTel : null; } catch { /* page parente d'un autre site */ } if (!ici) return;
  const vraiRaf = window.requestAnimationFrame.bind(window), dire = (d) => window.parent.postMessage(d, '*');
  window.requestAnimationFrame = () => 0; Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] }); // la boucle du jeu ne démarre pas
  const muet = window.AudioContext || window.webkitAudioContext; if (muet) window.AudioContext = window.webkitAudioContext = class extends muet { constructor(...a) { super(...a); super.suspend().catch(() => {}); } resume() { return Promise.resolve(); } };
  document.head.append(Object.assign(document.createElement('style'), { textContent: 'html,body{background:#d8b06a!important;overflow:hidden!important}body *{visibility:hidden!important;pointer-events:none!important}body canvas.kv-scene{visibility:visible!important;position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;transform:none!important;opacity:1!important;z-index:9}body .kv-viseur{visibility:visible!important;position:fixed;left:50%;top:50%;width:8px;height:8px;margin:-6px;border:2px solid #fff3d6;border-radius:50%;box-shadow:0 0 0 1.5px #2a1710;z-index:10}body .kv-vie{visibility:visible!important;position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));width:22vw;height:9px;margin-left:-11vw;border:3px solid #2a1710;border-radius:9px;background:#2a1710;overflow:hidden;z-index:10}body .kv-vie i{visibility:visible!important;display:block;height:100%}body [hidden]{display:none!important}' }));
  let o = null, copie = null, w = null, vu = false, vue = 'fps', cap = 0, pente = 0, moi = -1, L = 0, H = 0, avant = 0, viseur, vie, taille = null, images = 0, lent = 0, nettete = Math.min(devicePixelRatio || 1, 1.5), prevu = false, attente = null;
  function mesurer() { L = innerWidth; H = innerHeight; if (!w) return; w.L = L; w.H = H; w.rendu.setPixelRatio(nettete); w.rendu.setSize(L, H, false); }
  function dessiner() { // appelé par le jeu quand sa scène est prête, à la place de son image
    const v = { joueur: moi, vue, cap, pente }, q = o.vueDe(v, ...copie.racines); if (!q) return; const { rendu, scene, camera } = q; camera.aspect = L / Math.max(1, H); camera.fov = 2 * Math.atan(Math.tan(0.72) * H / L) * 180 / Math.PI; camera.updateProjectionMatrix(); viseur.hidden = v.vue !== 'fps' || !!o.sansViseur; vie.hidden = !q.vie; if (q.vie) { vie.firstChild.style.width = `${Math.round(q.vie * 100)}%`; vie.firstChild.style.background = q.couleur; }
    try { rendu.render(scene, camera); images += 1; } finally { q.apres?.(); }
  }
  function brancher() {
    w = o.monde(); if (!w) return false; w.dessine = dessiner; w.taille = mesurer; w.mesure = () => {}; const c = w.rendu.domElement; c.classList.add('kv-scene'); document.body.append(c); w.regle(1); w.soleil.shadow.mapSize.set(1024, 1024); mesurer(); return true;
  }
  /* Un téléphone lent : l'image devient moins nette, puis perd son grain, ses contours et ses ombres. */
  let palier = 0; function alleger(ms) { if (ms > 400) return; lent = ms > 30 ? lent + ms : Math.max(0, lent - ms * 0.5); if (lent < 1500 || palier > 3) return; lent = 0; palier += 1; if (palier === 1) nettete = Math.min(nettete, 1.1); if (palier === 2) w.regle(2); if (palier === 3) { w.soleil.castShadow = false; w.rendu.shadowMap.enabled = false; } if (palier === 4) nettete = 0.75; mesurer(); }
  let panne = 0; function image(t) {
    vraiRaf(image); if (!vu || !copie || !copie.racines.length || !copie.racines[0]) { avant = t; return; } const dt = Math.min(0.1, (t - avant) / 1000 || 0); if (avant) alleger(t - avant); avant = t;
    if (!w && !brancher()) return; if (innerWidth !== L || innerHeight !== H) mesurer(); copie.lisser(t);
    try { o.dessiner(copie.racines, dt); panne = 0; if (!prevu) { prevu = true; dire({ type: 'kayou:image' }); } } catch (e) { if (!panne++) { console.error(e); setTimeout(() => { throw e; }); } }
  }
  function recu(d) { if (!copie) { attente = d; return; } moi = d.joueur; copie.recevoir(d.m); }
  window.KayouJeu = {
    ...CamerasKayou, telephone: true, regarder() {}, allure() {}, silence() {},
    miroir(options) { o = options; copie = Copie.recepteur({ classes: o.classes, lisse: o.lisse, saut: o.saut }); viseur = document.createElement('i'); viseur.className = 'kv-viseur'; viseur.hidden = true; vie = document.createElement('div'); vie.className = 'kv-vie'; vie.hidden = true; vie.append(document.createElement('i')); document.body.append(viseur, vie); if (attente) recu(attente); vraiRaf(image); dire({ type: 'kayou:ecranPret' }); },
    get etat() { return { images, palier, nettete, vu, moi, copie }; },
  };
  addEventListener('message', (e) => { if (e.source !== window.parent || !e.data) return; e.stopImmediatePropagation(); const d = e.data; // le jeu ne doit rien entendre de la plateforme
    if (d.type === 'kayou:copie') recu(d); else if (d.type === 'kayou:vu') { vu = d.vu !== false; avant = 0; } else if (d.type === 'kayou:vue') vue = d.vue; else if (d.type === 'kayou:cap') { cap = d.cap; pente = d.pente; } else if (d.type === 'kayou:message' && Number.isFinite(d.m?.regarde)) dire({ type: 'kayou:regarde', cap: d.m.regarde }); });
})();
