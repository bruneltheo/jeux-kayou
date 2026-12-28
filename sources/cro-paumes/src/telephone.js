/* Le téléphone : la manette, l'état de mon homme des cavernes, et la carte quand c'est moi qui la porte.
   La partie se passe sur l'ordinateur, qui envoie son état complet huit fois par seconde.
   Reçoit { type: 'kayou:message', m }. Envoie 'kayou:ecranPret', 'kayou:versJeu' et 'kayou:manette'. */
(() => {
  const $ = s => document.querySelector(s), tel = $('#tel'), borne = (v, a, b) => v < a ? a : v > b ? b : v, maintenant = () => performance.now(), ecrit = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const hote = window.parent !== window ? window.parent : null, poster = d => hote && hote.postMessage(d, '*'), versJeu = m => poster({ type: 'kayou:versJeu', m });
  let M = null, C = null, cle = '', ouverte = false, montre = null, montreT = 0, poserT = 0, regardeT = 0, regardeDit = false, sale = true;

  /* ---------- L'écran, toujours en largeur : tenu droit, tout est tourné ---------- */
  let debout = false, L = 1, H = 1; function taille() { const l = innerWidth, h = innerHeight; debout = h > l; L = debout ? h : l; H = debout ? l : h; tel.style.width = L + 'px'; tel.style.height = H + 'px'; tel.style.transform = debout ? `translate(${l}px,0) rotate(90deg)` : ''; sale = true; }
  addEventListener('resize', taille); taille(); const point = e => debout ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
  const vibre = q => { try { navigator.vibrate?.(q); } catch { /* sans */ } }, veille = async () => { try { await navigator.wakeLock?.request('screen'); } catch { /* sans */ } };

  /* ---------- Les doigts ---------- */
  const manche = $('#manche'), bouton = $('#manche i'), touches = [...document.querySelectorAll('.b')].map(e => ({ e, n: +e.dataset.b })), doigts = new Map(), clavier = new Set(); let pouce = null, x = 0, y = 0, dit = '', ditT = 0, pauseT = 0, depart = false;
  const surCarte = () => !$('#carte').hidden, tenu = n => [...doigts.values()].some(t => t && t.n === n) || (n === 0 && depart) || clavier.has(n);
  function proche(px, py) { let m = null, e = 60; for (const t of touches) { const l = t.e.offsetWidth / 2, d = Math.hypot(px - t.e.offsetLeft - l, py - t.e.offsetTop - l) - l; if (d < e) { e = d; m = t; } } return m; }
  function centrer() { manche.style.left = manche.style.top = ''; bouton.style.transform = ''; x = y = 0; }
  function lever() { pouce = null; depart = false; doigts.clear(); clavier.clear(); $('#partir').classList.remove('on'); centrer(); manette(); }
  function pousser(px, py) { const R = 52; let dx = px - pouce.x, dy = py - pouce.y; const d = Math.hypot(dx, dy); if (d > R * 1.25) { const k = 1 - R * 1.25 / d; pouce.x += dx * k; pouce.y += dy * k; dx = px - pouce.x; dy = py - pouce.y; manche.style.left = pouce.x + 'px'; manche.style.top = pouce.y + 'px'; } const q = Math.min(1, d / R); if (q < 0.14) { x = y = 0; } else { x = dx / (d || 1) * q; y = dy / (d || 1) * q; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } } bouton.style.transform = `translate(${x * 42}px,${y * 42}px)`; manette(); }
  /* manette : moitié gauche pour marcher, moitié droite pour les boutons */
  $('#zone').addEventListener('pointerdown', e => { e.preventDefault(); const [px, py] = point(e); try { e.target.setPointerCapture(e.pointerId); } catch { /* déjà levé */ } if (px < L * 0.46) { if (!pouce) { pouce = { id: e.pointerId, x: px, y: py }; manche.style.left = px + 'px'; manche.style.top = py + 'px'; } } else { doigts.set(e.pointerId, proche(px, py)); vibre(8); manette(); } });
  /* carte ouverte : glisser fait marcher doucement, toucher montre un endroit aux autres */
  $('#carte').addEventListener('pointerdown', e => { if (e.target.closest('button') || pouce) return; e.preventDefault(); const [px, py] = point(e); try { $('#carte').setPointerCapture(e.pointerId); } catch { /* déjà levé */ } pouce = { id: e.pointerId, x: px, y: py, x0: px, y0: py, t: maintenant(), carte: true }; });
  addEventListener('pointermove', e => { const [px, py] = point(e); if (pouce && pouce.id === e.pointerId) { if (pouce.carte && !pouce.glisse) { if (Math.hypot(px - pouce.x0, py - pouce.y0) < 14) return; pouce.glisse = true; } if (!pouce.carte || M?.e === 'jeu') pousser(px, py); } else if (doigts.has(e.pointerId)) { const t = proche(px, py); if (t !== doigts.get(e.pointerId)) { doigts.set(e.pointerId, t); manette(); } } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (pouce && pouce.id === e.pointerId) { const p = pouce; pouce = null; centrer(); manette(); if (n === 'pointerup' && p.carte && !p.glisse && maintenant() - p.t < 500) montrer(p.x0, p.y0); } else if (doigts.delete(e.pointerId)) manette(); });
  const CLES = { Space: 0, KeyE: 1, KeyA: 5 }, fleches = new Set(), auClavier = () => { x = (fleches.has('ArrowRight') ? 1 : 0) - (fleches.has('ArrowLeft') ? 1 : 0); y = (fleches.has('ArrowDown') ? 1 : 0) - (fleches.has('ArrowUp') ? 1 : 0); manette(); }; addEventListener('keydown', e => { if (e.code in CLES) clavier.add(CLES[e.code]); fleches.add(e.code); auClavier(); }); addEventListener('keyup', e => { if (e.code in CLES) clavier.delete(CLES[e.code]); fleches.delete(e.code); auClavier(); });
  function manette(force) { const b = [0, 1, 5].filter(tenu); if (pauseT > maintenant()) b.push(9); for (const t of touches) t.e.classList.toggle('on', tenu(t.n)); const X = Math.round(x * 50) / 50, Y = Math.round(y * 50) / 50, s = `${b}/${X}/${Y}`, t = maintenant(); if (s === dit && !force) return; const memes = dit.split('/')[0] === String(b); if (!force && memes && (X || Y) && t - ditT < 30) return; dit = s; ditT = t; poster({ type: 'kayou:manette', x: X, y: Y, b }); }
  $('#pause').addEventListener('click', () => { pauseT = maintenant() + 120; manette(); setTimeout(manette, 140); });
  const partir = $('#partir'); partir.addEventListener('pointerdown', e => { e.preventDefault(); try { partir.setPointerCapture(e.pointerId); } catch { /* déjà levé */ } depart = true; partir.classList.add('on'); vibre(15); manette(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) partir.addEventListener(n, () => { depart = false; partir.classList.remove('on'); manette(); });
  addEventListener('blur', lever); document.addEventListener('visibilitychange', () => { lever(); if (!document.hidden) veille(); }); for (const n of ['contextmenu', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });

  /* ---------- La carte ---------- */
  const toile = $('#carte canvas'), g = toile.getContext('2d'); let fond = null, v = null;
  const porte = () => M && M.g && M.e === 'jeu';
  function ouvrir(o) { if (ouverte === o) return; ouverte = o; lever(); vibre(12); regardeT = 0; afficher(); } $('#ouvrir').addEventListener('click', () => ouvrir(true)); $('#fermer').addEventListener('click', () => ouvrir(false)); $('#poser').addEventListener('click', () => { poserT = maintenant() + 1500; ouvrir(false); });
  function montrer(px, py) { if (!porte() || !v) return; const X = (px - v.x(0)) / v.e, Z = (py - v.y(0)) / v.e; if (X < C.minX || X > C.maxX || Z < C.minZ || Z > C.maxZ) return; montre = [Math.round(X), Math.round(Z)]; montreT = maintenant(); vibre(20); versJeu({ montre }); }
  function dessinerCarte() {
    if (!C || !surCarte()) return; const d = Math.min(3, devicePixelRatio || 1), W = Math.round(L * d), K = Math.round(H * d), etat = { ouverts: M.u, camps: M.f, ponts: M.r }, k = JSON.stringify([cle, etat, W, K, M.e]);
    if (toile.width !== W || toile.height !== K) { toile.width = W; toile.height = K; } if (!fond || fond.cle !== k) { fond = document.createElement('canvas'); fond.width = W; fond.height = K; fond.cle = k; const f = fond.getContext('2d'); f.scale(d, d); const bas = 72; v = Carte.cadre(C, 34, 20, L - 68, H - bas - 34); Carte.peau(f, 14, 8, L - 28, H - bas - 8, C.graine); Carte.dessiner(f, C, v, etat); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, K); g.drawImage(fond, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); const t = maintenant() / 1000; Carte.dessus(g, v, { t, montre: montre && maintenant() - montreT < 6000 ? montre : null, joueurs: M.p.map(([X, Z, a, , moi, c]) => ({ x: X, z: Z, a, c, moi })) });
  }

  /* ---------- Ce que dit l'ordinateur ---------- */
  function recevoir(m) {
    if (!m || typeof m !== 'object' || !m.e) return; const A = M; M = m; if (!A) veille();
    if (m.g) { const k = m.g.join(); if (k !== cle) { cle = k; C = Carte.creer(m.g[0], { nb: m.g[1], taille: m.g[2] }); montre = null; } }
    if (A && A.e === 'jeu' && m.e === 'jeu') { if (m.pv < A.pv && !m.ko) vibre(m.ko ? 0 : 90); if (m.ko && !A.ko) { vibre([200, 80, 200]); ouverte = false; lever(); } if (!m.ko && A.ko) vibre([40, 40, 40]); if (m.d > A.d) vibre(m.d === 2 ? [50, 40, 50] : 30); if (m.a !== A.a) vibre(60); if (m.g && !A.g) vibre([60, 40, 120]); }
    if (A && A.e === 'intro' && m.e === 'jeu') lever(); if (!porte()) { ouverte = false; poserT = 0; } afficher();
  }
  function afficher() {
    if (!M) return; const m = M, intro = m.e === 'intro', carte = intro || ouverte; tel.style.setProperty('--c', m.c); tel.classList.toggle('danger1', m.d === 1 && !intro); tel.classList.toggle('danger2', m.d === 2 && !intro);
    if ($('#carte').hidden === carte) { $('#carte').hidden = !carte; } $('#partir').hidden = !intro; $('#poser').hidden = $('#fermer').hidden = intro; ecrit($('#carte p'), intro ? 'Regarde bien : ensuite, un seul aura la carte.' : m.d === 2 ? 'Un dino vous a repérés !' : 'Touche pour montrer un endroit, glisse pour marcher.');
    $('#ouvrir').hidden = !porte(); ecrit($('#nom b'), m.n); ecrit($('#nom span'), m.a); const p = borne(m.pv / m.pm, 0, 1); $('#vie i').style.transform = `scaleX(${p})`; $('#vie').classList.toggle('bas', p < 0.35); $('#huile i').style.transform = `scaleX(${borne(m.h, 0, 1)})`; ecrit($('#matos'), `Bois ${m.m[0]}   Silex ${m.m[1]}   Os ${m.m[2]}`);
    ecrit($('#quoi'), m.d === 2 ? 'Repérés !' : m.d === 1 ? 'Chut… on vous cherche' : m.x ? 'Bien caché' : porte() ? 'Tu as la carte' : m.qui ? `Suis ${m.qui}` : 'La carte est par terre !');
    const o = m.o; ecrit($('#prendre b'), o ? o[0] : 'Rouler'); ecrit($('#prendre small'), o ? o[2] : ''); $('#prendre').classList.toggle('offre', !!o && !!o[1]); $('#prendre').classList.toggle('non', !!o && !o[1]); $('#lampe').classList.toggle('allumee', !!m.l);
    $('#mot').hidden = !m.ko; $('#mot').classList.toggle('ko', !!m.ko); if (m.ko) { ecrit($('#mot h1'), 'À terre !'); ecrit($('#mot p'), m.j > 1 ? 'Appelle un copain : il doit rester à côté de toi pour te relever.' : 'Tu te réveilles au dernier feu allumé.'); } dessinerCarte();
  }

  /* ---------- Un battement régulier : un message perdu est redit ---------- */
  function battre() { const t = maintenant(); if (dit && t - ditT > (dit === '/0/0' ? 900 : 150)) manette(true); else manette(); if (M && M.e === 'jeu') { if (regardeDit !== ouverte || t - regardeT > (ouverte ? 500 : 2000)) { regardeDit = ouverte; regardeT = t; versJeu({ regarde: ouverte ? 1 : 0 }); } if (poserT > t && t - (battre.p || 0) > 250) { battre.p = t; versJeu({ poser: 1 }); } } }
  setInterval(battre, 40); (function image() { requestAnimationFrame(image); if (sale) { sale = false; fond = null; } if (M) dessinerCarte(); })();
  addEventListener('message', e => { if (!hote || e.source !== hote || !e.data) return; if (e.data.type === 'kayou:message') recevoir(e.data.m); else if (e.data.type === 'kayou:vu') { lever(); if (e.data.vu) veille(); } });
  window.crotel = { recevoir, get etat() { return { M, C, ouverte, v, x, y, dit, montre }; } };
  Promise.race([Promise.all([document.fonts.load('40px Titre'), document.fonts.load('800 20px Texte')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { poster({ type: 'kayou:ecranPret' }); versJeu({ pret: 1 }); });
})();
