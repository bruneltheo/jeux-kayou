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
  /* La partie, copiée vers les téléphones qui la dessinent eux-mêmes (vue-telephone.js). Vingt fois par seconde, seulement ce qui a changé. */
  const page = location.pathname.split('/').pop(), arrives = new Map(); let miroir = null, emetteur = null, dernier = 0;
  let ouvert = null; const ouvrir = (o) => { if (o !== ouvert) { ouvert = o; window.parent.postMessage({ type: 'kayou:copie', ouvert: o }, '*'); } };
  function copier(t) {
    if (!miroir || t - dernier < 48) return; dernier = t; const r = miroir.prendre(), l = hote.miroirs?.() || []; ouvrir(!!r); if (!r || !l.length) { emetteur = null; arrives.clear(); return; } if (!emetteur) { emetteur = Copie.emetteur(miroir); arrives.clear(); }
    const suite = emetteur.prendre(r, t); let tout = null;
    for (const { joueur, cle } of l) { const neuf = arrives.get(joueur) !== cle; if (neuf) tout ||= emetteur.complet(); if (hote.copier(joueur, neuf ? tout : suite)) arrives.set(joueur, cle); else arrives.delete(joueur); } // un téléphone en retard reçoit tout la fois suivante
  }
  let allure = 6, image = 0, numero = 0, pannes = 0; // 1 : toutes les images, 6 : une sur six, 0 : aucune
  window.requestAnimationFrame = (f) => { file.set(++numero, f); return numero; };
  window.cancelAnimationFrame = (n) => { file.delete(n); };
  (function battre() {
    vraiRaf(battre); image += 1;
    if (!allure || image % allure) return;
    const l = [...file.values()], t = performance.now(); file.clear();
    let rate = false; for (const f of l) { try { f(t); } catch (e) { rate = true; if (!pannes) setTimeout(() => { throw e; }); } }
    if (allure === 1) try { copier(t); } catch (e) { miroir = null; setTimeout(() => { throw e; }); } // une copie en panne ne doit jamais arrêter le jeu
    pannes = rate ? pannes + 1 : 0; if (pannes === 90) parent.postMessage({ type: 'kayou:erreur' }, '*'); // une seconde et demie sans une image : la plateforme propose de recommencer
  })();
  window.KayouJeu = {
    miroir(o) { miroir = o; window.parent.postMessage({ type: 'kayou:ecran', page, manette: true, rail: !!o.rail, copie: true }, '*'); },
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
