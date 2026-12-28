/* Lecture des manettes et du clavier. Ne connaît rien du jeu : réutilisable tel quel.
 * VERSION COMMUNE des jeux Kayou, tenue dans /mnt/project-files/plateforme/commun/manettes.js.
 * Trois boutons : action (bas), second (droite), tiers (gâchettes), plus pause.
 * Options : lirePads (source des manettes, pour les essais), autresPads (manettes en plus, comme les téléphones), claviers (remplace les quatre claviers).
 *
 *   const entrees = creerEntrees();
 *   entrees.lire();                       // une fois par image
 *   for (const s of entrees.sources) ...  // s.id, s.nom, s.x, s.y (-1..1), s.action, s.second, s.tiers, s.pause
 *                                         // s.x2, s.y2 : stick droit. s.bx, s.by : stick gauche avant la courbe, pour les menus
 *                                         // s.appui.action / .second / .tiers / .pause / .gauche / .droite / .haut / .bas : vrai une seule image
 *   entrees.vibrer(id, force, ms, faible); // faible : force du petit moteur, celle du gros si elle manque
 *
 * Le stick : rien sous ZONE, plein régime à PLEIN, et entre les deux une courbe douce, sans saut. Une manette marquée « kayou: 1 »
 * vient de la plateforme, déjà traitée : elle n'est ni recentrée ni adoucie une seconde fois.
 *   entrees.confort                 // { sensibilite: 'douce' | 'normale' | 'directe', vibration: 'aucune' | 'douce' | 'normale' }
 *   entrees.reglerConfort(cle, v)   // change et mémorise
 *   entrees.recentrer()             // la position actuelle des sticks, lâchés, devient leur repos
 *
 * Une paire de Joy-Con est fusionnée par Chrome en une seule manette « Joy-Con L+R ».
 * Ici elle est recoupée d'office en deux joueurs : L et R, tenus à l'horizontale.
 *   entrees.separable(pad)       // cette manette peut-elle être coupée en deux ?
 *   entrees.separee(pad)         // l'est-elle ?
 *   entrees.separer(pad, oui)    // change et mémorise. Vaut aussi pour une paire que Steam ou un pilote montre comme une manette Xbox.
 * Si une paire a été réunie, L et R gardés ensemble une seconde la séparent. Aucun geste ne la réunit.
 * Mettre entrees.fusion = false pendant une partie pour que ce geste ne fasse rien.
 *
 *   entrees.purger();     // ignore les boutons déjà enfoncés jusqu'à leur relâchement
 *   entrees.detruire();   // retire les écouteurs
 */
function creerEntrees(options = {}) {
  const ZONE = 0.15, PLEIN = 0.92, PLEIN_SWITCH = 0.8; // les sticks de la Switch n'atteignent pas toujours le bout en Bluetooth
  const COURBES = { douce: 1.7, normale: 1.3, directe: 1 }, VIBRATIONS = { aucune: 0, douce: 0.45, normale: 1 };
  const CLE_CONFORT = 'jeux-manettes-confort-v1', confort = { sensibilite: 'normale', vibration: 'normale' };
  try { const c = JSON.parse(localStorage.getItem(CLE_CONFORT)); if (c && COURBES[c.sensibilite]) confort.sensibilite = c.sensibilite; if (c && c.vibration in VIBRATIONS) confort.vibration = c.vibration; } catch { /* valeurs d'office */ }
  const CLE = 'jeux-manettes-v1';
  const touches = new Set();
  const frappes = new Set(); // appuis plus courts qu'une image
  const etats = new Map();
  const genres = new Map(); // axes 6 et 7 de chaque manette : croix ou gâchettes
  const centres = new Map(); // repos réel d'un stick usé
  const tenues = new Map(); // durée du geste L + R
  const purges = new Set();
  let reglages = {};
  try { reglages = JSON.parse(localStorage.getItem(CLE)) || {}; } catch { reglages = {}; }
  const CLE_MOITIES = 'jeux-manettes-moities-v1';
  let moities = {}; // choix « séparée » ou « réunie », par manette
  try { const m = JSON.parse(localStorage.getItem(CLE_MOITIES)); if (m && typeof m === 'object') moities = m; } catch { /* choix d'office */ }

  // Codes physiques : KeyW est la touche Z d'un clavier AZERTY.
  const CLAVIERS = options.claviers || [
    { id: 'clavier:1', nom: 'Clavier ZQSD', haut: ['KeyW'], bas: ['KeyS'], gauche: ['KeyA'], droite: ['KeyD'], action: ['Space'], second: ['KeyE'], tiers: ['KeyQ'], pause: ['Escape'] },
    { id: 'clavier:2', nom: 'Clavier flèches', haut: ['ArrowUp'], bas: ['ArrowDown'], gauche: ['ArrowLeft'], droite: ['ArrowRight'], action: ['Enter'], second: ['Period', 'ShiftRight'], tiers: ['Slash'], pause: [] },
    { id: 'clavier:3', nom: 'Clavier IJKL', haut: ['KeyI'], bas: ['KeyK'], gauche: ['KeyJ'], droite: ['KeyL'], action: ['KeyU'], second: ['KeyO'], tiers: ['KeyP'], pause: [] },
    { id: 'clavier:4', nom: 'Pavé numérique', haut: ['Numpad8'], bas: ['Numpad5', 'Numpad2'], gauche: ['Numpad4'], droite: ['Numpad6'], action: ['Numpad0'], second: ['NumpadDecimal', 'NumpadEnter'], tiers: ['NumpadAdd'], pause: [] },
  ];
  const utiles = new Set(CLAVIERS.flatMap((c) => [c.haut, c.bas, c.gauche, c.droite, c.action, c.second, c.tiers, c.pause].flat()));

  const dansUnChamp = (e) => { const c = e.target; return !!c && (/^(INPUT|TEXTAREA|SELECT)$/.test(c.tagName || '') || !!c.isContentEditable); };
  const ecouteurs = {
    keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || dansUnChamp(e)) return;
      // Un bouton de la page a le focus : Entrée et Espace lui appartiennent.
      if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      if (utiles.has(e.code)) { touches.add(e.code); if (!e.repeat) frappes.add(e.code); e.preventDefault(); }
    },
    keyup(e) { touches.delete(e.code); },
    blur() { touches.clear(); frappes.clear(); },
  };
  if (typeof addEventListener === 'function') for (const t in ecouteurs) addEventListener(t, ecouteurs[t]);

  let bloque = false;
  // Dans une page intégrée, le site hôte peut interdire les manettes : l'appel lève alors une erreur.
  const lirePads = options.lirePads || (() => {
    try { const l = navigator.getGamepads ? [...navigator.getGamepads()] : []; bloque = !navigator.getGamepads; return l; } catch { bloque = true; return []; }
  });
  // Manettes venues d'ailleurs que du navigateur, comme les téléphones : mêmes objets, numéros à partir de 100.
  const pads = () => (options.autresPads ? [...lirePads(), ...options.autresPads()] : lirePads());
  const enfonce = (b) => !!b && (b.pressed || b.value > 0.5);
  // Chrome dit une gâchette « enfoncée » dès 12 % de sa course : ici il faut un vrai appui, et elle se relâche un peu plus bas.
  const tirees = new Set();
  function gachette(pad, i) {
    const b = pad.buttons[i], k = `${pad.index}:${i}`; if (!b) return false;
    const v = b.value === 0 && b.pressed ? 1 : b.value, oui = v > (tirees.has(k) ? 0.25 : 0.35); if (oui) tirees.add(k); else tirees.delete(k); return oui;
  }
  const bouton = (pad, i) => (i === 6 || i === 7 ? gachette(pad, i) : enfonce(pad.buttons[i]));

  // Croix directionnelle codée sur un seul axe (fréquent hors « standard ») : 8 positions de -1 à 1.
  function chapeau(v) {
    if (v === undefined || v < -1.05 || v > 1.05) return [0, 0];
    const a = Math.round(((v + 1) / 2) * 7) * (Math.PI / 4);
    return [Math.round(Math.sin(a) * 10) / 10, -Math.round(Math.cos(a) * 10) / 10];
  }

  function lireLien(pad, lien) {
    if (!lien) return 0;
    if (lien.bouton !== undefined) return bouton(pad, lien.bouton) ? 1 : 0;
    return Math.max(0, ((pad.axes[lien.axe] || 0) - (lien.repos || 0)) * lien.signe);
  }

  /* Un stick usé ne repose pas tout à fait à zéro. Son repos est mesuré juste après la connexion ; ensuite, seule une
   * position immobile plus proche de zéro le remplace. Au-delà de REPOS_MAX c'est peut-être un stick tenu : on ne devine pas,
   * le joueur a « Recentrer les sticks ». */
  const REPOS_MAX = 0.25;
  const maintenant = options.maintenant || (() => (typeof performance === 'object' ? performance.now() : Date.now()));
  function centrer(cle, pad, x, y) {
    const t = maintenant();
    let c = centres.get(cle); if (!c) centres.set(cle, c = { x: 0, y: 0, vx: x, vy: y, debut: t, vu: t });
    if (Math.abs(x - c.vx) >= 0.02 || Math.abs(y - c.vy) >= 0.02 || Math.hypot(x, y) >= REPOS_MAX || pad.buttons.some(enfonce)) { c.vx = x; c.vy = y; c.debut = t; }
    else if (t - c.debut > 700 && (t - c.vu < 2500 || Math.hypot(x, y) < Math.hypot(c.x, c.y))) { c.x = x; c.y = y; }
    c.lx = x; c.ly = y;
    return [x - c.x, y - c.y];
  }
  const switchDe = (pad) => /057e|joy-?con|switch|^pro controller/i.test(pad.id);
  function courbe(x, y, pad) {
    const n = Math.hypot(x, y); if (n <= ZONE) return [0, 0];
    const v = Math.min(1, (n - ZONE) / ((pad && switchDe(pad) ? PLEIN_SWITCH : PLEIN) - ZONE)) ** COURBES[confort.sensibilite]; return [(x / n) * v, (y / n) * v];
  }

  /* Hors « standard », les axes 6 et 7 sont une croix (0 au repos, puis -1 ou 1) ou deux gâchettes (-1 au repos). */
  function croixSur67(pad) {
    if (pad.axes.length < 8) return [0, 0];
    const v = [pad.axes[6], pad.axes[7]], nul = v.map((k) => Math.abs(k) < 0.1), plein = v.map((k) => Math.abs(k) > 0.88 && Math.abs(k) <= 1.05);
    let g = genres.get(pad.index); if (!g) genres.set(pad.index, g = { calme: false, genre: '', ensemble: 0 });
    if (v.some((k, i) => !nul[i] && !plein[i])) g.genre = 'gachettes'; // une croix n'a pas de position intermédiaire
    else if (nul[0] && nul[1]) { g.calme = true; g.ensemble = 0; }
    else if (g.calme && !g.genre && (nul[0] || nul[1])) g.genre = 'croix'; // un axe seul a bougé
    if (!g.calme || g.genre === 'gachettes') return [0, 0];
    // Les deux axes passés ensemble à -1 : gâchettes qui viennent de se déclarer, tant qu'aucune direction seule n'a été vue.
    if (!g.genre && v[0] < 0 && v[1] < 0) { g.ensemble = g.ensemble || maintenant(); if (maintenant() - g.ensemble > 700) return [0, 0]; }
    return v.map((k, i) => (plein[i] ? Math.sign(k) : 0));
  }

  function lirePad(pad) {
    const b = (i) => bouton(pad, i);
    const r = reglages[pad.id];
    if (r) {
      // La croix reste utilisable même si le réglage a été fait au stick.
      const pris = new Set(Object.values(r).filter((l) => l && l.bouton !== undefined).map((l) => l.bouton)), libre = (i) => !pris.has(i) && b(i), v = pad.axes[r.chapeau !== undefined ? r.chapeau : 9], h = r.repos !== undefined && Math.abs(v - r.repos) < 0.05 ? [0, 0] : chapeau(v);
      const croix = r.chapeau !== undefined || (pad.axes.length > 9 && pad.axes[9] !== 0) ? h : [0, 0], c12 = [12, 13, 14, 15].every((i) => !pris.has(i)), t = (l) => lireLien(pad, l) > 0.5;
      let sx = lireLien(pad, r.droite) - lireLien(pad, r.gauche), sy = lireLien(pad, r.bas) - lireLien(pad, r.haut);
      if (r.stick) { sx += pad.axes[0] || 0; sy += pad.axes[1] || 0; }
      if (r.stick || [r.gauche, r.droite, r.haut, r.bas].some((l) => l && l.axe !== undefined)) [sx, sy] = centrer(`${pad.index}`, pad, sx, sy);
      return {
        x: sx + croix[0] + (c12 ? b(15) - b(14) : 0),
        y: sy + croix[1] + (c12 ? b(13) - b(12) : 0),
        action: t(r.action), second: t(r.second), tiers: r.tiers ? t(r.tiers) : [4, 5, 6, 7].some(libre), pause: r.pause ? t(r.pause) : [8, 9].some(libre),
      };
    }
    let [x, y] = pad.kayou ? [pad.axes[0], pad.axes[1]] : centrer(`${pad.index}`, pad, pad.axes[0] || 0, pad.axes[1] || 0);
    if (pad.mapping === 'standard') {
      if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
    } else {
      // Hors « standard », la croix arrive par les boutons 12 à 15, les axes 6 et 7, ou un seul axe (9).
      const [a6, a7] = croixSur67(pad); if (a6) x = a6; if (a7) y = a7;
      if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
      const h = chapeau(pad.axes[9]);
      // Certaines manettes laissent cet axe à 0 au repos : 0 n'est pas une position valable.
      if (pad.axes.length > 9 && pad.axes[9] !== 0 && (h[0] || h[1])) { x = h[0]; y = h[1]; }
    }
    // Manettes PlayStation sans disposition standard : 0 carré, 1 croix, 2 rond, 3 triangle.
    if (pad.mapping !== 'standard' && /054c/i.test(pad.id)) return { x, y, action: b(0) || b(1), second: b(2) || b(3), tiers: b(4) || b(5) || b(6) || b(7), pause: b(8) || b(9) };
    return { x, y, action: b(0) || b(2), second: b(1) || b(3), tiers: b(4) || b(5) || b(6) || b(7), pause: b(8) || b(9) };
  }

  const estPaire = (pad) => /joy-?con\s*l\s*\+\s*r|product:\s*200e|057e-200e/i.test(pad.id) && separable(pad);
  const seule = (id) => /joy-?con\s*\([lr]\)|product:\s*200[67]|057e-200[67]/i.test(id);
  function separable(pad) { return !!pad && pad.id !== 'Téléphone' && pad.mapping === 'standard' && pad.axes.length >= 4 && pad.buttons.length >= 16 && !seule(pad.id); }
  const cleMoities = (pad) => `${pad.id}#${pad.index}`;
  const separee = (pad) => separable(pad) && !reglages[pad.id] && (moities[cleMoities(pad)] ?? estPaire(pad));
  function lireMoities(pad) {
    const b = (i) => bouton(pad, i), g = centrer(`${pad.index}:G`, pad, pad.axes[0] || 0, pad.axes[1] || 0), d = centrer(`${pad.index}:D`, pad, pad.axes[2] || 0, pad.axes[3] || 0);
    return [
      ['G', 'Joy-Con gauche', { x: g[1], y: -g[0], action: b(14) || b(12), second: b(13), tiers: b(15) || b(4) || b(6) || b(18) || b(19), pause: b(8) }],
      ['D', 'Joy-Con droit', { x: -d[1], y: d[0], action: b(1) || b(0), second: b(3), tiers: b(2) || b(5) || b(7) || b(20) || b(21), pause: b(9) }],
    ];
  }

  function nomPad(pad) {
    const n = pad.id;
    if (n === 'Téléphone') return n;
    if (estPaire(pad)) return 'Paire de Joy-Con';
    if (/joy-?con/i.test(n) || seule(n)) return /\(l\)|2006/i.test(n) ? 'Joy-Con gauche' : 'Joy-Con droit';
    if (/057e.*2009|pro controller/i.test(n)) return 'Manette Switch Pro';
    if (/dualsense|0ce6/i.test(n)) return 'Manette PS5';
    if (/054c|dualshock|playstation/i.test(n)) return 'Manette PlayStation';
    if (/xbox|xinput|045e/i.test(n)) return 'Manette Xbox';
    return 'Manette';
  }

  function publier(id, nom, type, brut, extra) {
    if (purges.has(id)) { if (brut.action || brut.second || brut.tiers || brut.pause) brut = { ...brut, action: false, second: false, tiers: false, pause: false }; else purges.delete(id); }
    const pad = extra && extra.pad, propre = pad && pad.kayou, [bx, by] = propre && pad.brut ? pad.brut : [brut.x, brut.y];
    const [x, y] = propre ? [brut.x, brut.y] : courbe(brut.x, brut.y, pad);
    let x2 = 0, y2 = 0; // stick droit : seulement sur une manette entière à la disposition connue
    if (pad && pad.mapping === 'standard' && pad.axes.length >= 4 && !/:[GD]$/.test(id) && !seule(pad.id)) [x2, y2] = propre ? [pad.axes[2], pad.axes[3]] : courbe(...centrer(`${pad.index}:2`, pad, pad.axes[2] || 0, pad.axes[3] || 0), pad);
    const avant = etats.get(id), seuil = (k) => (avant && avant[k] ? 0.4 : 0.6);
    const s = { id, nom, type, x, y, x2, y2, bx, by, action: brut.action, second: brut.second, tiers: brut.tiers, pause: brut.pause, gauche: bx < -seuil('gauche'), droite: bx > seuil('droite'), haut: by < -seuil('haut'), bas: by > seuil('bas'), ...extra };
    s.appui = {};
    // Une manette qui vient d'apparaître (réveillée par un appui) compte comme un appui neuf.
    for (const k of ['action', 'second', 'tiers', 'pause', 'gauche', 'droite', 'haut', 'bas']) s.appui[k] = s[k] && !(avant && avant[k]);
    etats.set(id, s);
    return s;
  }

  // Une autre manette peut reprendre ce numéro : ne rien garder de l'ancienne.
  function oublierPad(id) {
    const n = +id.split(':')[1];
    if (!id.startsWith('pad:') || [...etats.keys()].some((k) => k.startsWith(`pad:${n}`))) return;
    genres.delete(n); for (const k of ['', ':G', ':D', ':2']) centres.delete(n + k); for (const k of [6, 7]) tirees.delete(`${n}:${k}`);
  }

  const api = {
    sources: [],
    fusion: true,
    purger() { for (const s of api.sources) purges.add(s.id); frappes.clear(); },
    detruire() { if (typeof removeEventListener === 'function') for (const t in ecouteurs) removeEventListener(t, ecouteurs[t]); etats.clear(); api.sources = []; },
    get bloque() { return bloque; },
    lire() {
      const liste = [];
      for (const pad of pads()) {
        if (!pad || pad.connected === false) continue;
        const base = `pad:${pad.index}`;
        if (estPaire(pad) && !separee(pad)) {
          const n = api.fusion && enfonce(pad.buttons[4]) && enfonce(pad.buttons[5]) ? (tenues.get(pad.index) || Date.now()) : 0;
          if (!n) tenues.delete(pad.index); else if (n > 0) { tenues.set(pad.index, n); if (Date.now() - n > 900) { tenues.set(pad.index, -1); api.separer(pad, true); } }
        }
        if (separee(pad)) {
          for (const [cote, nom, brut] of lireMoities(pad)) liste.push(publier(`${base}:${cote}`, nom, 'manette', brut, { pad }));
          continue;
        }
        liste.push(publier(base, nomPad(pad), 'manette', lirePad(pad), { pad }));
      }
      for (const c of CLAVIERS) {
        const t = (k) => c[k].some((code) => touches.has(code) || frappes.has(code));
        liste.push(publier(c.id, c.nom, 'clavier', {
          x: (t('droite') ? 1 : 0) - (t('gauche') ? 1 : 0), y: (t('bas') ? 1 : 0) - (t('haut') ? 1 : 0),
          action: t('action'), second: t('second'), tiers: t('tiers'), pause: t('pause'),
        }));
      }
      frappes.clear();
      const presents = new Set(liste.map((s) => s.id));
      for (const id of etats.keys()) if (!presents.has(id)) { etats.delete(id); oublierPad(id); }
      api.sources = liste;
      return liste;
    },
    trouver: (id) => api.sources.find((s) => s.id === id),
    confort,
    reglerConfort(cle, v) {
      if (cle === 'sensibilite' ? !COURBES[v] : cle !== 'vibration' || !(v in VIBRATIONS)) return;
      confort[cle] = v; try { localStorage.setItem(CLE_CONFORT, JSON.stringify(confort)); } catch { /* gardé pour cette session */ }
    },
    recentrer() { for (const c of centres.values()) if (Math.hypot(c.lx || 0, c.ly || 0) < 0.65) { c.x = c.lx || 0; c.y = c.ly || 0; } },
    vibrer(id, force = 0.5, ms = 120, faible = force) {
      const s = api.trouver(id), k = VIBRATIONS[confort.vibration]; if (!k) return; force = Math.min(1, force * k); faible = Math.min(1, faible * k);
      const v = s && s.pad && s.pad.vibrationActuator;
      if (!v || !v.playEffect) return;
      // Sur une paire de Joy-Con partagée, chaque moteur est dans une moitié.
      const g = id.endsWith(':D') ? 0 : id.endsWith(':G') ? Math.max(force, faible) : force, d = id.endsWith(':G') ? 0 : id.endsWith(':D') ? Math.max(force, faible) : faible;
      try { const p = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: g, weakMagnitude: d }); if (p && p.catch) p.catch(() => {}); } catch { /* sans vibration */ }
    },

    /* Réglage d'une manette mal reconnue. Appeler avancer() à chaque image, passer() pour sauter « tiers » ou « pause ».
     * etat() : choisi, etape, numero, total, fini, facultatif, et refus : 'pris' (bouton déjà utilisé), 'paire' (Joy-Con), 'perdue'. */
    creerReglage() {
      const etapes = ['gauche', 'droite', 'haut', 'bas', 'action', 'second', 'tiers', 'pause'], CRANS = { haut: -1, droite: -3 / 7, bas: 1 / 7, gauche: 5 / 7 };
      const reposDe = new Map(), r = {};
      const photo = (p) => ({ axes: [...p.axes], vus: [...p.axes], stable: 0, boutons: p.buttons.map(enfonce) });
      for (const p of lirePads()) if (p) reposDe.set(p.index, photo(p));
      let choisi = null, i = 0, attente = true, dernier = -1, refus = '', modele = '';
      const cle = (l) => (l.bouton !== undefined ? `b${l.bouton}` : `a${l.axe}${l.signe}`), pris = (l) => Object.values(r).some((k) => typeof k === 'object' && cle(k) === cle(l));
      function noter(nom, lien, saut = 1) {
        if (typeof lien === 'object' && pris(lien)) { refus = 'pris'; attente = true; return; }
        if (typeof lien === 'number') { r.chapeau = lien; r.repos = reposDe.get(choisi).axes[lien]; } else r[nom] = lien;
        dernier = typeof lien === 'number' ? lien : lien.axe ?? -1; refus = ''; attente = true; i += saut; if (i >= etapes.length) finir();
      }
      function finir() {
        const z = reposDe.get(choisi).axes, axes = Object.values(r).filter((l) => l && l.axe !== undefined).map((l) => l.axe);
        r.stick = r.chapeau !== 0 && r.chapeau !== 1 && [0, 1].every((k) => !axes.includes(k) && Math.abs(z[k]) < 0.6); // stick laissé libre : il marche aussi
        reglages[modele] = r; try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch { /* réglage gardé pour cette session */ } }
      return {
        etat: () => ({ choisi, etape: etapes[i], numero: i, total: etapes.length, fini: i >= etapes.length, facultatif: i >= 6 && i < etapes.length, refus }),
        passer() { if (choisi !== null && i >= 6 && i < etapes.length) { i += 1; attente = true; dernier = -1; refus = ''; if (i >= etapes.length) finir(); } },
        avancer() {
          if (i >= etapes.length) return;
          const pads = lirePads().filter(Boolean);
          if (choisi !== null && !pads.some((p) => p.index === choisi)) { refus = 'perdue'; return; }
          for (const p of pads) {
            if (choisi !== null && p.index !== choisi) continue;
            if (!reposDe.has(p.index)) { const z = photo(p); z.boutons.fill(false); reposDe.set(p.index, z); }
            const z = reposDe.get(p.index), bouton = p.buttons.findIndex((x, k) => enfonce(x) && !z.boutons[k]);
            if (choisi === null) {
              if (bouton < 0) { p.buttons.forEach((x, k) => { if (!enfonce(x)) z.boutons[k] = false; }); continue; }
              if (estPaire(p) || separee(p)) { refus = 'paire'; continue; }
              choisi = p.index; modele = p.id; attente = true; dernier = -1; refus = ''; continue;
            }
            if (attente) { // tout relâché, puis immobile : c'est le nouveau repos (certains axes ne se déclarent qu'au premier appui)
              const calme = p.axes.every((v, k) => Math.abs(v - z.vus[k]) < 0.03); z.vus = [...p.axes]; z.stable = calme && bouton < 0 ? z.stable + 1 : 0;
              if (bouton < 0 && (dernier < 0 || Math.abs(p.axes[dernier] - z.axes[dernier]) < 0.3) && z.stable >= 10) { z.axes = [...p.axes]; attente = false; z.stable = 0; }
              continue;
            }
            const nom = etapes[i];
            if (bouton >= 0) { noter(nom, { bouton }); continue; }
            if (i < 4) { // croix codée sur un seul axe : elle donne les quatre directions d'un coup
              const hat = p.axes.findIndex((v, k) => (Math.abs(z.axes[k]) > 1.05 || k === 9) && Math.abs(v - z.axes[k]) > 0.05 && Math.abs(v - CRANS[nom]) < 0.1);
              if (hat >= 0 && Math.abs(z.axes[hat] + 1) < 0.05) { refus = 'croix'; attente = true; dernier = hat; continue; } // au repos, elle dit « haut »
              if (hat >= 0) { noter(nom, hat, 4 - i); continue; }
            }
            const axe = p.axes.findIndex((v, k) => Math.abs(z.axes[k]) <= 1.05 && k !== 9 && Math.abs(v - z.axes[k]) > 0.6);
            if (axe >= 0) noter(nom, i < 4 ? { axe, signe: Math.sign(p.axes[axe] - z.axes[axe]) } : { axe, signe: Math.sign(p.axes[axe] - z.axes[axe]), repos: z.axes[axe] });
          }
        },
      };
    },
    separable, separee,
    separer(pad, oui) {
      if (!separable(pad)) return;
      if (oui) delete reglages[pad.id];
      moities[cleMoities(pad)] = !!oui;
      try { localStorage.setItem(CLE_MOITIES, JSON.stringify(moities)); localStorage.setItem(CLE, JSON.stringify(reglages)); } catch { /* gardé pour cette session */ }
      const base = `pad:${pad.index}`; for (const id of [base, `${base}:G`, `${base}:D`]) purges.add(id);
    },
    regle: (pad) => !!(pad && reglages[pad.id]),
    liens: (pad) => (pad && reglages[pad.id]) || null, // { action: { bouton: 3 }, … } : ce que le joueur a choisi
    bouton, // ce bouton de la manette est-il tenu ? Gâchettes comprises
    oublierReglages() { reglages = {}; moities = {}; try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_MOITIES); } catch { /* rien */ } },
  };
  return api;
}
if (typeof module !== 'undefined') module.exports = { creerEntrees };
