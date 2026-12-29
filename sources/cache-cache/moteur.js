/* Règles du jeu, sans dessin ni manette : on lui donne des commandes, il rend un état et des événements. */
/* Les coins du bas sont coupés : le premier plan s'y dresse, personne ne doit pouvoir se glisser derrière. */
const retrait = (y) => Math.max(0, (y - 800) * 0.85);
const MONDE = { l: 1920, h: 1080, x0: 40, y0: 378, x1: 1880, y1: 1050 };
const REGLES = {
  compte: 9, revelation: 4.5, foule: 42, looks: 12, exemplaires: 3.75,
  vitesse: 122, vitesseChasseur: 215, vitesseFantome: 300,
  zoneObjet: 105, tempsObjet: 0.9, pauseObjet: 8, dore: 25, doreVu: 8, eternue: 12, eternueCaillou: 20, tempete: 24, tempeteDuree: 5, leurre: 3,
  signePause: 0.2, crisForces: [60, 30, 10], suiviRayon: 130, suiviTemps: 0.5, rafalePause: 4, rafaleRayon: 210,
  points: { objet: 3, tour: 5, dore: 5, survie: 15, leurre: 3, signe: 1, criForce: 5, suivi: 1, capture: 50, toutPris: 25 },
};
// Trois joueurs cachés : 10 essais. Au-delà, un essai de plus par caché, dans une foule plus dense.
const essaisPour = (caches, arme) => (caches <= 3 ? 4 + 2 * caches : 7 + caches) + ((arme && arme.bonus) || 0);
// Difficulté : 1 peu de monde, 2 normal, 3 beaucoup de monde.
const DENSITES = { 1: 0.5, 2: 1, 3: 1.6 };
const foulePour = (caches, foule = 2) => Math.round((REGLES.foule + 3 * Math.max(0, caches - 3)) * (DENSITES[foule] || 1));
// Deux minutes de chasse. À sept ou huit manches, elles raccourcissent pour qu'une partie tienne en 20 minutes.
const dureePour = (manches) => ({ 7: 90, 8: 70 }[manches] || 120);
const ARMES = [
  { id: 'ventouse', nom: 'Arbalète à ventouses', texte: 'Tir droit très long. Touche une cible. Deux essais de plus.', type: 'tir', portee: 820, vitesse: 1150, large: 30, max: 1, reprise: 0.5, bonus: 2 },
  { id: 'poele', nom: 'Poêle à frire', texte: 'Coup large, juste devant. Touche deux cibles.', type: 'cone', portee: 145, angle: 1.0, max: 2, reprise: 0.55 },
  { id: 'tromblon', nom: 'Tromblon à tomates', texte: 'Gerbe à moyenne distance. Touche deux cibles.', type: 'cone', portee: 300, angle: 0.38, max: 2, reprise: 1 },
  { id: 'tarte', nom: 'Catapulte à tartes', texte: 'Tombe loin devant. Éclabousse deux cibles.', type: 'chute', distance: 340, rayon: 88, delai: 0.6, max: 2, reprise: 0.9 },
  { id: 'piano', nom: 'Piano volant', texte: 'Lent mais énorme. Écrase deux cibles.', type: 'chute', distance: 220, rayon: 125, delai: 1.15, max: 2, reprise: 1.4 },
  { id: 'canard', nom: 'Rayon à canards', texte: 'Traverse deux cibles et les change en canards.', type: 'rayon', portee: 700, large: 27, max: 2, reprise: 1.1 },
];

/* Un comportement par bouton, dans l'ordre de signes.js : bas, droite, gauche, haut, L1, R1, L2, R2, clics des sticks. */
const SIGNES = [
  { id: 'imite', nom: 'Imiter' }, { id: 'cri', nom: 'Crier' }, { id: 'coucou', nom: 'Saluer', texte: 'COUCOU !' }, { id: 'rire', nom: 'Rire', texte: 'HA HA HA !' }, { id: 'chante', nom: 'Chanter', texte: 'LA LA LA !' },
  { id: 'saute', nom: 'Sauter', texte: 'HOP LÀ !' }, { id: 'prout', nom: 'Péter', texte: 'PROUT !' }, { id: 'siffle', nom: 'Siffler', texte: 'FUIIIT !' }, { id: 'courbette', nom: 'Courbette', texte: 'MERCI !' }, { id: 'pirouette', nom: 'Pirouette', texte: 'YOUPI !' },
];

function creerHasard(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function melanger(l, h) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }

/* Chaque camp (un joueur en solo, une équipe sinon) chasse une fois, ou deux fois à deux ou trois camps. */
function ordreDesChasseurs(nb, h) {
  const ordre = [];
  for (let c = 0; c < (nb <= 3 ? 2 : 1); c++) {
    const l = melanger([...Array(nb).keys()], h);
    if (c && l[0] === ordre[ordre.length - 1]) l.push(l.shift());
    ordre.push(...l);
  }
  return ordre;
}

/* joueurs : [{ robot }], chasseurs : indices de ceux qui chassent ensemble et partagent les essais, foule : 1 à 3, decor.cailloux : mode désert, où tout le monde est un caillou, arme : une entrée d'ARMES, looks[i] : look du joueur i,
 * decor : { objets: [4 × { r }], solides: [{ x, y, r }], coins: [{ type, x, y }], tailles: [30 rayons] } */
function creerManche({ joueurs, chasseurs, foule: densite = 2, duree = 120, arme, looks, decor, graine, compte = REGLES.compte }) {
  const h = creerHasard(graine);
  const entre = (a, b) => a + (b - a) * h();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angleEntre = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const { objets, solides, coins, cailloux } = decor, eternue = cailloux ? REGLES.eternueCaillou : REGLES.eternue;

  const m = {
    phase: 'compte', t: compte, temps: 0, evenements: [], persos: [], fantomes: [], tirs: [], chutes: [], leurres: [], dore: null,
    duree, criForce: null, tempete: 0,
    points: joueurs.map(() => 0), detail: joueurs.map(() => ({})), fin: null, objets, arme,
    chasseurs: chasseurs.map((joueur, i) => ({ joueur, x: 960 + (i - (chasseurs.length - 1) / 2) * 80, y: 690, dx: 1, dy: 0, vx: 0, vy: 0, allure: 0, veut: 0, marche: false, pas: 0, reprise: 0, coup: 0, robot: { cible: null, attente: 0, impatience: 14, soupcon: new Map() } })),
  };
  const caches = joueurs.map((_, i) => i).filter((i) => !chasseurs.includes(i));
  const plusProche = (o) => m.chasseurs.reduce((a, b) => (dist(b, o) < dist(a, o) ? b : a));
  m.essais = m.essaisMax = essaisPour(caches.length, arme);
  const obstacles = [...objets, ...solides];

  function placeLibre() {
    for (let n = 0; n < 200; n++) {
      const p = { x: entre(MONDE.x0 + 50, MONDE.x1 - 50), y: entre(MONDE.y0 + 30, MONDE.y1 - 20) };
      if (!obstacles.some((o) => dist(o, p) < o.r + 45)) return p;
    }
    return { x: 960, y: 700 };
  }

  // Une douzaine de looks par manche, ceux des joueurs compris, tous au même nombre d'exemplaires : compter ne dénonce personne.
  const total = foulePour(caches.length, densite) + caches.length, combien = new Map(caches.map((i) => [looks[i], 0]));
  for (const l of melanger([...Array(decor.tailles.length).keys()], h)) { if (combien.size >= Math.max(Math.round(REGLES.looks * Math.min(1, DENSITES[densite] || 1)), Math.ceil(total / REGLES.exemplaires))) break; if (!combien.has(l)) combien.set(l, 0); }
  for (const i of caches) combien.set(looks[i], combien.get(looks[i]) + 1);
  const foule = [];
  // Un look pris par beaucoup de joueurs se verrait : trois looks de passants montent au même nombre.
  const pic = Math.max(...combien.values());
  if (pic > 4) for (const l of melanger([...combien.keys()].filter((k) => !combien.get(k)), h).slice(0, 3)) while (combien.get(l) < pic) { foule.push(l); combien.set(l, combien.get(l) + 1); }
  while (foule.length + caches.length < total) {
    const min = Math.min(...combien.values()), l = melanger([...combien.keys()].filter((k) => combien.get(k) === min), h)[0];
    foule.push(l); combien.set(l, min + 1);
  }
  [...caches.map((i) => [i, looks[i]]), ...foule.map((l) => [-1, l])].forEach(([joueur, look], id) => {
    m.persos.push({
      ...placeLibre(), id, joueur, look, r: decor.tailles[look], dx: h() < 0.5 ? -1 : 1, dy: 0, marche: false, pas: h() * 6, mort: false, geste: null, gesteT: 0,
      visites: [false, false, false, false], charge: 0, objet: -1, roule: 0, roulis: 0, signe: null, signeT: 0, signePause: 0, dernierSigne: -1, serie: 0, suivi: 0, culot: joueur >= 0 ? entre(0.05, 0.4) : 0.05, bulle: 0, bulleType: '', fuite: 0, retard: 0, immobile: 0, bloque: 0, dernierObjet: -99, dore: -1,
      // La moitié de la foule marche en 8 directions, comme un joueur au clavier ou à la croix.
      ia: { attente: h() * 1.5, cible: null, huit: h() < 0.5, revise: 0, cap: [1, 0], delai: 0 },
    });
  });
  melanger(m.persos, h);

  const evt = (type, d) => m.evenements.push({ type, ...d });
  const marquer = (j, quoi, n) => { m.points[j] += n; m.detail[j][quoi] = (m.detail[j][quoi] || 0) + n; evt('points', { joueur: j, n, quoi }); };

  function collisions(o, r) {
    for (const b of obstacles) {
      const d = dist(o, b), min = b.r + r;
      if (d < min) { const k = d ? min / d : 1; o.x = b.x + (d ? (o.x - b.x) * k : min); o.y = b.y + (o.y - b.y) * k; }
    }
    const c = retrait(o.y); o.x = Math.max(MONDE.x0 + r + c, Math.min(MONDE.x1 - r - c, o.x));
    o.y = Math.max(MONDE.y0, Math.min(MONDE.y1, o.y));
  }

  const autour = (o, a, b) => { const g = h() * Math.PI * 2, d = entre(a, b); return { x: o.x + Math.cos(g) * d, y: o.y + Math.sin(g) * d }; };
  function choisirCible(p) {
    const v = h();
    // Suivre le chasseur rapporte : les robots cachés s'y risquent, et quelques passants curieux le font aussi.
    if (m.phase === 'jeu' && h() < p.culot) { const c = plusProche(p); if (p.joueur >= 0 || dist(c, p) < 480) return { ...autour(c, 60, 115), pause: entre(0.6, 2.4) }; }
    if (p.joueur >= 0 && m.doreVisible && v < 0.6 && p.visites.every(Boolean) && p.dore !== m.dore.n) { const o = objets[m.dore.objet]; return { ...autour(o, o.r + 24, 96), pause: entre(1.2, 3) }; }
    if (p.joueur >= 0 && v < 0.55) {
      const reste = [0, 1, 2, 3].filter((i) => !p.visites[i]).sort((a, b) => dist(objets[a], p) - dist(objets[b], p));
      if (reste.length) { const o = objets[h() < 0.7 ? reste[0] : reste[Math.floor(h() * reste.length)]]; return { ...autour(o, o.r + 24, 96), pause: entre(1, 2) }; }
    }
    if (v < 0.26) { const o = objets[Math.floor(h() * 4)]; return { ...autour(o, o.r + 24, 98), pause: entre(0.7, 2.4) }; }
    if (v < 0.68 && coins.length) { const c = coins[Math.floor(h() * coins.length)]; return { ...autour(c, 42, 82), pause: entre(3, 8.5), geste: c.type, centre: c }; }
    if (v < 0.74) return { ...autour(p, 80, 300), pause: entre(2, 4), geste: 'danse' };
    return { ...autour(p, 90, 520), pause: entre(0.2, 2.6) };
  }

  function viser(p, cible) {
    const ia = p.ia; ia.cible = cible;
    cible.x = Math.max(MONDE.x0 + 35 + retrait(cible.y), Math.min(MONDE.x1 - 35 - retrait(cible.y), cible.x));
    cible.y = Math.max(MONDE.y0 + 5, Math.min(MONDE.y1 - 5, cible.y));
    ia.delai = dist(p, cible) / REGLES.vitesse * 1.5 + 1; ia.revise = 0;
  }

  /* Un caillou de décor ne bouge presque jamais : un petit roulé de temps en temps, et beaucoup pendant les tempêtes. */
  function rouler(p, dt) {
    if (p.roule > 0) { p.roule -= dt; return p.ia.cap; }
    if (h() < dt / (m.tempete > 0 ? 2.2 : 26)) { p.roule = entre(0.5, m.tempete > 0 ? 2.6 : 1.7); const g = m.tempete > 0 && h() < 0.6 ? entre(-0.6, 0.6) : h() * Math.PI * 2; p.ia.cap = [Math.cos(g), Math.sin(g)]; }
    return [0, 0];
  }
  function piloter(p, dt) {
    if (cailloux && p.joueur < 0) return rouler(p, dt);
    if (cailloux && m.tempete > 0 && p.ia.attente > 1.5) p.ia.attente = h(); // un robot caché profite du sable
    const ia = p.ia;
    if (ia.attente > 0) { ia.attente -= dt; if (ia.attente <= 0) p.geste = null; return [0, 0]; }
    if (!ia.cible) viser(p, choisirCible(p));
    ia.delai -= dt; ia.revise -= dt;
    if (dist(p, ia.cible) < 14 || ia.delai < 0) {
      const c = ia.cible; ia.attente = c.pause + (cailloux ? entre(12, 26) : 0); ia.cible = null;
      if (c.geste && dist(p, c) < 40) { p.geste = c.geste; p.gesteT = 0; if (c.centre) p.dx = c.centre.x >= p.x ? 1 : -1; }
      return [0, 0];
    }
    if (ia.revise <= 0) {
      let a = Math.atan2(ia.cible.y - p.y, ia.cible.x - p.x);
      const loin = dist(p, ia.cible) > 120;
      if (ia.huit) a = Math.round(a / (Math.PI / 4)) * (Math.PI / 4); else if (loin) a += entre(-0.3, 0.3);
      ia.cap = [Math.cos(a), Math.sin(a)]; ia.revise = loin ? entre(0.3, 0.8) : 0.1;
      if (loin && h() < 0.05) ia.attente = entre(0.15, 0.9);
    }
    return ia.cap;
  }

  /* Un signe : visible, sonore, et un point pour un joueur caché. Refaire le même deux fois de suite ne rapporte rien. */
  function signer(p, n) {
    p.signePause = REGLES.signePause; p.signe = SIGNES[n].id; p.signeT = 0;
    if (n) { p.bulle = 0.75; p.bulleType = p.signe; }
    evt('signe', { signe: p.signe, x: p.x, y: p.y, perso: p.id, joueur: p.joueur });
    if (p.joueur >= 0 && m.phase === 'jeu' && p.dernierSigne !== n) marquer(p.joueur, 'signes', REGLES.points.signe);
    p.dernierSigne = n;
    soupconner({ x: p.x, y: p.y, r: 30, poids: 0.08 });
  }
  function crier(p, type) { p.bulle = 1.1; p.bulleType = type; evt(type, { x: p.x, y: p.y, perso: p.id }); soupconner({ x: p.x, y: p.y, r: 30, poids: { eternue: 1.4, force: 0.7 }[type] || 0.3 }); }

  function soupconner(s) {
    if (m.phase !== 'jeu') return;
    for (const c of m.chasseurs) {
      if (!joueurs[c.joueur].robot) continue;
      const r = c.robot;
      // Un robot ne remarque pas tout, surtout loin de lui.
      const discret = s.immobile && arme.type !== 'tir' && caches.length <= 3 ? 0.4 : 1;
      if (h() > (dist(s, c) < 700 ? 0.55 : 0.25) * discret) continue;
      for (const p of m.persos) if (!p.mort && dist(p, s) < s.r && (!s.immobile || !p.marche)) r.soupcon.set(p.id, (r.soupcon.get(p.id) || 0) + s.poids);
      if (s.poids > 0.5) r.attente = Math.max(r.attente, 0.5 + h() * 0.9);
    }
  }
  /* Comme un humain, un robot voit que quelqu'un gagne des points près de lui, sans savoir qui : tous ses voisins deviennent un peu louches. */
  function flairer(c) {
    if (!joueurs[c.joueur].robot) return;
    for (const p of m.persos) if (!p.mort && dist(p, c) < REGLES.suiviRayon) c.robot.soupcon.set(p.id, (c.robot.soupcon.get(p.id) || 0) + 0.06);
  }

  /* La foule sursaute, mais pas d'un bloc : certains se figent, d'autres partent en retard. Un joueur immobile n'est donc pas trahi. */
  function effrayer(o, rayon, duree) {
    for (const q of m.persos) {
      const d = dist(q, o);
      if (q.mort || d > rayon || (q.joueur >= 0 && !joueurs[q.joueur].robot)) continue;
      q.ia.cible = null; q.geste = null;
      if (h() < (cailloux ? 0.7 : 0.35)) { q.fuite = 0; q.ia.attente = entre(0.5, 1); continue; }
      q.ia.attente = 0; q.retard = entre(0, 0.5); q.fuite = duree * entre(0.7, 1.4); q.fuiteCap = d ? [(q.x - o.x) / d, (q.y - o.y) / d] : [1, 0];
    }
  }
  /* Un tir gaspillé là où un fantôme vient de souffler rapporte un point au fantôme. */
  function gaspille(x, y) {
    const l = m.leurres.find((k) => k.t > 0 && dist(k, { x, y }) < REGLES.rafaleRayon + 40);
    if (l) { l.t = 0; marquer(l.joueur, 'leurre', REGLES.points.leurre); evt('leurre', { x: l.x, y: l.y, joueur: l.joueur }); }
  }

  function tuer(p, cap, auteur) {
    if (p.mort) return;
    p.mort = true;
    evt('mort', { x: p.x, y: p.y, look: p.look, joueur: p.joueur, arme: arme.id, sens: Math.cos(cap) < 0 ? -1 : 1, flip: p.dx < 0 ? -1 : 1 });
    if (p.joueur >= 0) { marquer(auteur, 'captures', REGLES.points.capture); m.fantomes.push({ joueur: p.joueur, x: p.x, y: p.y - 40, pas: 0, pause: 1.5, cap: 0 }); }
    effrayer(p, 230, 1);
  }

  function frapper(x, y, rayon, cap, auteur) {
    const l = m.persos.filter((p) => !p.mort && dist(p, { x, y }) < rayon + p.r * 0.5).sort((a, b) => dist(a, { x, y }) - dist(b, { x, y })).slice(0, arme.max);
    l.forEach((p) => tuer(p, cap, auteur));
    if (l.length && !l.some((p) => p.joueur >= 0)) gaspille(x, y);
    return l.length;
  }

  function tirer(c) {
    const cap = Math.atan2(c.dy, c.dx);
    m.essais -= 1; c.reprise = arme.reprise; c.coup = 0.25;
    evt('tir', { joueur: c.joueur, x: c.x, y: c.y, cap, arme: arme.id });
    if (arme.type === 'tir') m.tirs.push({ x: c.x + c.dx * 30, y: c.y + c.dy * 30, dx: c.dx, dy: c.dy, reste: arme.portee, joueur: c.joueur });
    else if (arme.type === 'chute') {
      const x = Math.max(MONDE.x0, Math.min(MONDE.x1, c.x + c.dx * arme.distance)), y = Math.max(MONDE.y0, Math.min(MONDE.y1, c.y + c.dy * arme.distance));
      m.chutes.push({ x, y, x0: c.x, y0: c.y, t: arme.delai, delai: arme.delai, cap, joueur: c.joueur });
    } else {
      let nb = 0;
      const l = m.persos.filter((p) => {
        if (p.mort) return false;
        const d = dist(p, c), a = angleEntre(Math.atan2(p.y - c.y, p.x - c.x), cap);
        if (arme.type === 'cone') return d < arme.portee + p.r * 0.5 && a < arme.angle + p.r * 0.5 / Math.max(d, 30);
        return d < arme.portee && a < Math.PI / 2 && Math.sin(a) * d < arme.large + p.r * 0.4;
      }).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, arme.max);
      l.forEach((p) => { tuer(p, cap, c.joueur); nb++; });
      if (!l.some((p) => p.joueur >= 0)) { const d = nb ? l[0] : { x: c.x + c.dx * arme.portee * 0.5, y: c.y + c.dy * arme.portee * 0.5 }; gaspille(d.x, d.y); }
      if (!nb) evt('vide', { x: c.x, y: c.y });
    }
  }

  function piloterChasseur(c, dt) {
    const r = c.robot;
    r.impatience -= dt; r.attente -= dt;
    for (const [id, s] of r.soupcon) r.soupcon.set(id, s * (1 - dt / 30)); // il oublie peu à peu
    let suspect = null, max = 0;
    for (const p of m.persos) { if (p.mort) continue; const s = r.soupcon.get(p.id) || 0; if (s > max) { max = s; suspect = p; } }
    if (suspect && r.attente <= 0 && m.essais > 0 && (max >= (cailloux ? 3 : 2.3) || (r.impatience <= 0 && max > 0.8))) {
      const d = dist(suspect, c) || 1, v = { x: (suspect.x - c.x) / d, y: (suspect.y - c.y) / d };
      const chute = arme.type === 'chute';
      const bon = chute ? Math.abs(d - arme.distance) < 40 : d < Math.min(arme.portee * 0.8, 380);
      if (bon && c.reprise <= 0) {
        r.impatience = 9 + h() * 7; r.attente = 0.6 + (chute ? arme.delai : 0); r.soupcon.set(suspect.id, max * 0.45);
        const g = Math.atan2(v.y, v.x) + entre(-0.07, 0.07);
        return { x: Math.cos(g), y: Math.sin(g), action: true };
      }
      if (chute && d < arme.distance) {
        // Trop près : prendre du recul, en longeant vers le centre si un bord gêne.
        const g = Math.atan2(-v.y, -v.x), bord = c.x < 160 || c.x > 1760 || c.y < 390 || c.y > 1000;
        return bord ? { x: (960 - c.x) / 900, y: (690 - c.y) / 400 } : { x: Math.cos(g), y: Math.sin(g) };
      }
      return v;
    }
    r.delai = (r.delai || 0) - dt;
    if (!r.cible || dist(r.cible, c) < 60 || r.delai < 0) { r.cible = placeLibre(); r.delai = 6; }
    const d = dist(r.cible, c) || 1;
    return { x: (r.cible.x - c.x) / d * 0.6, y: (r.cible.y - c.y) / d * 0.6 };
  }

  function terminer(raison) {
    m.phase = 'fin'; m.t = REGLES.revelation; m.fin = raison;
    for (const p of m.persos) if (p.joueur >= 0 && !p.mort) marquer(p.joueur, 'survie', REGLES.points.survie);
    if (raison === 'pris') for (const c of m.chasseurs) marquer(c.joueur, 'toutPris', Math.round(REGLES.points.toutPris / m.chasseurs.length));
    evt('fin', { raison });
  }

  /* commandes[i] = { x, y, action, vise, signe } ; signe : rang dans SIGNES ou -1 ; action et signe valent l'image de l'appui, vise tant que le bouton est tenu. */
  m.avancer = (dt, commandes) => {
    m.temps += dt; m.t -= dt;
    if (m.phase === 'fin') { for (const p of m.persos) p.marche = false; for (const c of m.chasseurs) c.marche = false; return m; }
    if (m.phase === 'compte' && m.t <= 0) { m.phase = 'jeu'; m.t = m.duree; m.debut = m.temps; evt('debut', {}); }
    const enJeu = m.phase === 'jeu';
    // À 1 minute, 30 et 10 secondes de la fin, chaque joueur caché crie, qu'il le veuille ou non.
    if (enJeu) for (const s of REGLES.crisForces) if (m.t <= s && m.t + dt > s) { m.criForce = m.temps; evt('criForce', { reste: s }); for (const p of m.persos) if (p.joueur >= 0 && !p.mort) p.force = entre(0.05, 0.9); }

    // Un élément se dore toutes les 25 secondes, pour ceux qui ont fini leur tour.
    if (enJeu) {
      const n = Math.floor((m.temps - m.debut) / REGLES.dore);
      if (n > 0 && (!m.dore || m.dore.n !== n)) m.dore = { n, objet: Math.floor(h() * 4) };
      // Il brille 8 secondes et attire aussi des passants : s'y arrêter n'est pas un aveu.
      const avant = m.doreVisible;
      m.doreVisible = !!m.dore && (m.temps - m.debut) % REGLES.dore < REGLES.doreVu && m.persos.some((p) => !p.mort && p.joueur >= 0 && p.visites.every(Boolean));
      if (m.doreVisible && !avant) { const o = objets[m.dore.objet]; for (const p of m.persos) if (p.joueur < 0 && !p.mort && dist(p, o) < 620 && h() < 0.35) { p.ia.attente = 0; p.geste = null; viser(p, { ...autour(o, o.r + 24, 96), pause: entre(1.5, 4) }); } }
      for (const l of m.leurres) l.t -= dt;
      if (cailloux) {
        const f = m.temps - m.debut, n = Math.floor((f + REGLES.tempete / 2) / REGLES.tempete);
        m.tempete = Math.max(0, m.tempete - dt);
        if (n > (m.vents || 0)) { m.vents = n; m.tempete = REGLES.tempeteDuree; evt('tempete', {}); }
        // Un robot chasseur remarque ce qui roule, sauf dans le sable.
        if (!m.tempete && (m.guet = (m.guet || 0) - dt) <= 0) { m.guet = 0.5; for (const c of m.chasseurs) if (joueurs[c.joueur].robot) for (const p of m.persos) if (!p.mort && p.marche && dist(p, c) < 560) c.robot.soupcon.set(p.id, (c.robot.soupcon.get(p.id) || 0) + 0.05); }
      }
      // Un passant éternue aussi de temps en temps : un éternuement n'est plus un aveu.
      if (h() < dt / 25) { const l = m.persos.filter((p) => p.joueur < 0 && !p.mort && !p.marche && p.bulle <= 0); if (l.length) crier(l[Math.floor(h() * l.length)], 'eternue'); }
    }
    for (const p of m.persos) {
      if (p.mort) continue;
      const humain = p.joueur >= 0 && !joueurs[p.joueur].robot;
      const c = humain ? commandes[p.joueur] || {} : null;
      let [vx, vy] = humain ? [c.x || 0, c.y || 0] : piloter(p, dt);
      if (p.retard > 0) p.retard -= dt; else if (p.fuite > 0) { p.fuite -= dt; if (!humain) [vx, vy] = p.fuiteCap; }
      // Même vitesse pour tous : un stick à moitié poussé ne doit pas trahir un joueur.
      const v = Math.hypot(vx, vy);
      p.marche = v > 0.3;
      if (p.marche) {
        p.dx = vx / v; p.dy = vy / v; p.geste = null;
        p.x += p.dx * REGLES.vitesse * dt; p.y += p.dy * REGLES.vitesse * dt;
        p.pas += dt * 10; p.roulis += dt * 5 * (p.dx < 0 ? -1 : 1); p.immobile = Math.max(0, p.immobile - dt * 30);
      } else p.immobile += dt;
      p.gesteT += dt;
      const ax = p.x, ay = p.y; collisions(p, Math.min(26, p.r * 0.75));
      // Un passant qui pousse contre un obstacle finit par aller ailleurs.
      if (!humain) { p.bloque = p.marche && Math.hypot(p.x - ax, p.y - ay) > REGLES.vitesse * dt * 0.6 ? p.bloque + dt : 0; if (p.bloque > 0.5) { p.bloque = 0; p.ia.cible = null; p.fuite = 0; } }
      p.bulle = Math.max(0, p.bulle - dt); p.signePause -= dt; p.signeT += dt; if (p.signeT > 0.6) p.signe = null;
      if (humain && c.signe >= 0 && p.signePause <= 0) {
        signer(p, c.signe);
        if (c.signe === 0 && !p.marche && !cailloux) {
          const coin = coins.filter((k) => dist(k, p) < 150).sort((a, b) => dist(a, p) - dist(b, p))[0];
          p.geste = coin ? coin.type : 'danse'; p.gesteT = 0;
          if (coin) p.dx = coin.x >= p.x ? 1 : -1;
        }
      }
      if (!enJeu) { p.immobile = 0; continue; }
      // Passants et robots enchaînent aussi quelques signes : en faire un n'est pas un aveu, en faire vingt oui.
      if (!humain && p.signePause <= 0) {
        if (p.serie <= 0 && h() < dt / (p.joueur < 0 ? (cailloux ? 34 : 24) : dist(p, plusProche(p)) > 420 ? (cailloux ? 20 : 10) : 24)) p.serie = Math.floor(p.joueur < 0 ? entre(1, 4) : entre(3, 8));
        if (p.serie > 0) { p.serie -= 1; signer(p, 1 + Math.floor(h() * 9)); p.signePause = entre(0.25, 0.6); }
      }
      if (p.joueur < 0) continue;
      if (humain && p.immobile > eternue - 2 && p.immobile - dt <= eternue - 2) evt('chatouille', { joueur: p.joueur });
      if (p.immobile > eternue) { p.immobile = 0; crier(p, 'eternue'); }
      if (p.force > 0 && (p.force -= dt) <= 0) { crier(p, 'force'); marquer(p.joueur, 'cris', REGLES.points.criForce); }
      const proche = plusProche(p);
      if (dist(p, proche) < REGLES.suiviRayon) { p.suivi += dt; if (p.suivi >= REGLES.suiviTemps) { p.suivi -= REGLES.suiviTemps; marquer(p.joueur, 'suivi', REGLES.points.suivi); flairer(proche); } } else p.suivi = 0;
      const i = objets.findIndex((o) => dist(o, p) < REGLES.zoneObjet);
      if (i !== p.objet) { p.objet = i; p.charge = 0; }
      if (p.marche) p.charge = 0;
      else if (i >= 0 && m.temps - p.dernierObjet >= REGLES.pauseObjet && p.visites.every(Boolean)) {
        if (m.doreVisible && i === m.dore.objet && p.dore !== m.dore.n && (p.charge += dt) >= REGLES.tempsObjet) { p.dore = m.dore.n; p.charge = 0; p.dernierObjet = m.temps; marquer(p.joueur, 'dores', REGLES.points.dore); evt('objet', { joueur: p.joueur, objet: i, dore: true }); }
      } else if (i >= 0 && !p.visites[i] && m.temps - p.dernierObjet >= REGLES.pauseObjet && (p.charge += dt) >= REGLES.tempsObjet) {
        p.visites[i] = true; p.charge = 0; p.dernierObjet = m.temps;
        marquer(p.joueur, 'objets', REGLES.points.objet);
        const tour = p.visites.every(Boolean);
        if (tour) marquer(p.joueur, 'tour', REGLES.points.tour);
        evt('objet', { joueur: p.joueur, objet: i, tour });
        soupconner({ x: objets[i].x, y: objets[i].y, r: REGLES.zoneObjet + 8, poids: 1, immobile: true });
      }
    }

    for (const c of m.chasseurs) {
      c.reprise -= dt; c.coup = Math.max(0, c.coup - dt);
      if (!enJeu) continue;
      const k = joueurs[c.joueur].robot ? piloterChasseur(c, dt) : commandes[c.joueur] || {};
      const v = Math.hypot(k.x || 0, k.y || 0);
      c.marche = false; let vx = 0, vy = 0;
      if (v > 0.08) {
        c.dx = k.x / v; c.dy = k.y / v;
        if (!k.vise && !k.action) {
          const a = Math.min(1, v); c.marche = true;
          vx = c.dx * REGLES.vitesseChasseur * a; vy = c.dy * REGLES.vitesseChasseur * a;
        }
      }
      // Le chasseur a du poids : il démarre et s'arrête en douceur. Les cachés, eux, gardent leur arrêt net.
      const f = 1 - Math.exp(-(c.marche ? 14 : 18) * dt); c.vx += (vx - c.vx) * f; c.vy += (vy - c.vy) * f; c.x += c.vx * dt; c.y += c.vy * dt;
      c.allure = Math.hypot(c.vx, c.vy) / REGLES.vitesseChasseur; c.pas += dt * 12 * c.allure;
      collisions(c, 26);
      c.signePause = (c.signePause || 0) - dt;
      if (k.signe > 1 && c.signePause <= 0) { c.signePause = 0.3; evt('signe', { signe: SIGNES[k.signe].id, x: c.x, y: c.y, joueur: c.joueur, chasseur: true }); }
      c.veut = k.action ? 0.15 : Math.max(0, c.veut - dt); // appui un peu trop tôt : gardé
      if (k.action && c.reprise > 0.15 && m.essais > 0) evt('refus', { joueur: c.joueur, x: c.x, y: c.y });
      if (c.veut > 0 && c.reprise <= 0 && m.essais > 0 && m.t > 0) { c.veut = 0; tirer(c); }
    }

    for (const t of m.tirs) {
      t.x += t.dx * arme.vitesse * dt; t.y += t.dy * arme.vitesse * dt; t.reste -= arme.vitesse * dt;
      if (frapper(t.x, t.y, arme.large, Math.atan2(t.dy, t.dx), t.joueur)) t.reste = -1;
      else if (t.reste <= 0) { evt('vide', { x: t.x, y: t.y }); gaspille(t.x, t.y); }
    }
    m.tirs = m.tirs.filter((t) => t.reste > 0);
    for (const t of m.chutes) { t.t -= dt; if (t.t <= 0) { evt('impact', { x: t.x, y: t.y, arme: arme.id }); if (!frapper(t.x, t.y, arme.rayon, t.cap, t.joueur)) { evt('vide', { x: t.x, y: t.y }); gaspille(t.x, t.y); } } }
    m.chutes = m.chutes.filter((t) => t.t > 0);

    for (const f of m.fantomes) {
      f.pas += dt; f.pause -= dt;
      const robot = joueurs[f.joueur].robot, k = robot ? { x: Math.cos(f.cap) * 0.6, y: Math.sin(f.cap) * 0.6 } : commandes[f.joueur] || {};
      if (robot) { f.cap += (h() - 0.5) * dt * 7; if (f.x < 200 || f.x > 1720 || f.y < 380 || f.y > 950) f.cap = Math.atan2(690 - f.y, 960 - f.x); }
      f.x = Math.max(60, Math.min(1860, f.x + (k.x || 0) * REGLES.vitesseFantome * dt));
      f.y = Math.max(300, Math.min(1030, f.y + (k.y || 0) * REGLES.vitesseFantome * dt));
      if (enJeu && f.pause <= 0 && (robot ? h() < dt / 6 : k.action || k.signe >= 0)) {
        f.pause = REGLES.rafalePause; evt('rafale', { x: f.x, y: f.y });
        m.leurres = m.leurres.filter((l) => l.t > 0); m.leurres.push({ x: f.x, y: f.y, joueur: f.joueur, t: REGLES.leurre }); effrayer(f, REGLES.rafaleRayon, 0.9);
      }
    }

    if (enJeu) {
      if (!m.persos.some((p) => p.joueur >= 0 && !p.mort)) terminer('pris');
      else if (m.essais <= 0 && !m.tirs.length && !m.chutes.length) terminer('essais');
      else if (m.t <= 0 && !m.tirs.length && !m.chutes.length) terminer('temps');
    }
    return m;
  };
  return m;
}
if (typeof module !== 'undefined') module.exports = { creerManche, ordreDesChasseurs, creerHasard, REGLES, MONDE, ARMES, SIGNES, essaisPour, dureePour };
