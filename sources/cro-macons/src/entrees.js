/* Relie la couche commune (manettes.js, copiée telle quelle) aux mots du jeu :
   action = prendre et lancer, second = foncer, tiers = chiper ou porter un copain. */
(function (racine) {
  'use strict';
  const entrees = creerEntrees();
  const CONSIGNES = { gauche: 'Direction : GAUCHE', droite: 'Direction : DROITE', haut: 'Direction : HAUT', bas: 'Direction : BAS',
    action: 'Bouton pour PRENDRE et LANCER', second: 'Bouton pour FONCER', tiers: 'Bouton pour CHIPER ou PORTER un copain', pause: 'Bouton PAUSE' };

  const REFUS = { pris: 'Déjà utilisé. ', paire: 'Les Joy-Con n’ont pas besoin de réglage. ', croix: 'Cette croix ne peut pas servir, utilise le stick. ' };

  function lire() {
    return entrees.lire().map(s => {
      const a = s.appui, pad = s.pad;
      return { id: s.id, nom: s.nom, type: s.type, pad, x: s.x, y: s.y, action: s.action, charger: s.second, attraper: s.tiers, pause: s.pause,
        modele: pad ? pad.id : '', regle: entrees.regle(pad), standard: !pad || pad.mapping === 'standard',
        neuf: { action: a.action, charger: a.second, attraper: a.tiers, pause: a.pause, haut: a.haut, bas: a.bas, versGauche: a.gauche, versDroite: a.droite } };
    });
  }

  /* Réglage pas à pas. progres(texte, numero, total) affiche la consigne ; la promesse rend true s'il va au bout. */
  function regler(progres) {
    const r = entrees.creerReglage();
    let stop = false, vu = '', depuis = performance.now();
    const promesse = new Promise(fin => (function boucle() {
      if (stop) return fin(false);
      r.avancer();
      const e = r.etat(), cle = [e.choisi, e.numero, e.refus].join();
      if (e.fini) return fin(true);
      if (cle !== vu) depuis = performance.now();
      const inactif = performance.now() - depuis;
      if (e.refus === 'perdue' || inactif > 20000) return fin(false); // jamais coincé ici si la manette est perdue ou muette
      if (e.facultatif && inactif > 6000) r.passer();
      if (cle !== vu) { vu = cle; progres((REFUS[e.refus] || '') + (e.choisi === null ? 'Appuie sur un bouton de la manette à régler' : CONSIGNES[e.etape]), e.numero, e.total, e.facultatif); }
      requestAnimationFrame(boucle);
    })());
    return { promesse, annuler() { stop = true; }, passer: () => r.passer() };
  }

  function bloquees() { // vrai si la page qui nous contient interdit les manettes
    if (!navigator.getGamepads) return true;
    try { navigator.getGamepads(); return false; } catch (e) { return true; }
  }

  // séparer deux Joy-Con réunis en gardant L et R une seconde n'est permis qu'au salon
  racine.Manettes = { fusion: v => { entrees.fusion = v; }, lire, regler, bloquees, purger: () => entrees.purger(), vibrer: (id, duree, force) => entrees.vibrer(id, force, duree), oublier: () => entrees.oublierReglages(),
    separable: pad => entrees.separable(pad), separee: pad => entrees.separee(pad), separer: (pad, oui) => entrees.separer(pad, oui) };
})(typeof JEU !== 'undefined' ? JEU : window);
