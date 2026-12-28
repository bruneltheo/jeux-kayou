/* Bruitages et musique fabriqués par le navigateur : aucun fichier audio. */
(function (racine) {
  'use strict';
  let ctx = null, sortie = null, bus = null, bruit = null, coupe = false, minuteur = null, pas = 0, prochain = 0;
  try { coupe = localStorage.getItem('taupe.muet') === '1'; } catch (e) { /* stockage indisponible */ }

  function reveiller() { // les navigateurs exigent un geste du joueur avant tout son
    if (!ctx) try {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A(); ctx.onstatechange = () => changement();
      sortie = ctx.createGain(); sortie.gain.value = coupe ? 0 : 0.5; const limite = ctx.createDynamicsCompressor(); sortie.connect(limite).connect(ctx.destination);
      bus = ctx.createGain(); bus.connect(sortie); // la musique a son propre volume : elle s'efface devant les alertes
      bruit = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; return; }
    if (ctx.state !== 'running') { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); }
  }
  let changement = () => {};
  const pret = () => !!ctx && !!sortie && ctx.state === 'running'; // sinon les notes s'empileraient et partiraient toutes ensemble
  function note(f, duree, o) {
    if (!pret() || coupe) return;
    o = o || {};
    const t = (o.t || ctx.currentTime) + (o.delai || 0), g = ctx.createGain(), s = ctx.createOscillator();
    s.type = o.type || 'triangle'; s.frequency.setValueAtTime(f, t);
    if (o.vers) s.frequency.exponentialRampToValueAtTime(o.vers, t + duree);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.25, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(g).connect(o.m ? bus : sortie); s.start(t); s.stop(t + duree + 0.03);
  }
  function souffle(duree, freq, vol, o) {
    if (!pret() || coupe) return;
    const t = (o && o.t) || ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruit; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g).connect(o && o.m ? bus : sortie); s.start(t, Math.random() * 0.2); s.stop(t + duree);
  }
  const accord = (l, d, e, o) => l.forEach((f, i) => note(f, d, Object.assign({ delai: i * e }, o)));
  const effacer = duree => { if (!pret()) return; const g = bus.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.3, t, 0.03); g.setTargetAtTime(1, t + duree, 0.25); };
  const SONS = {
    prend: () => note(330, 0.1, { vers: 520 }), lance: () => { note(420, 0.16, { vers: 200 }); souffle(0.14, 1400, 0.2); },
    passe: () => accord([660, 880], 0.12, 0.06), pose: () => { note(170, 0.12, { type: 'square', vol: 0.12 }); accord([523, 784], 0.16, 0.06); },
    panier: () => accord([784, 988, 1175], 0.18, 0.06), tape: () => { souffle(0.08, 900, 0.5); note(150, 0.07, { type: 'square', vol: 0.1 }); },
    recolte: () => accord([440, 660], 0.12, 0.05), elan: () => souffle(0.18, 700, 0.35), choc: () => note(200, 0.2, { vers: 80, type: 'square', vol: 0.15 }),
    vol: () => accord([700, 600, 800], 0.1, 0.05, { type: 'square', vol: 0.1 }), tombe: () => { note(260, 0.22, { vers: 70, type: 'square', vol: 0.14 }); souffle(0.16, 280, 0.8); }, souleve: () => note(180, 0.2, { vers: 420, type: 'sawtooth', vol: 0.09 }),
    jete: () => { note(300, 0.45, { vers: 900 }); souffle(0.2, 900, 0.25); }, libre: () => accord([500, 400, 650], 0.1, 0.05, { type: 'square', vol: 0.1 }),
    banane: () => note(900, 0.3, { vers: 160 }), alerte: () => { effacer(1.8); accord([110, 98, 110], 0.4, 0.3, { type: 'sawtooth', vol: 0.4 }); accord([220, 196, 220], 0.35, 0.3, { type: 'square', vol: 0.12 }); }, pietine: () => { effacer(0.5); note(130, 0.3, { vers: 45, type: 'square', vol: 0.42 }); },
    grogne: () => note(150, 0.14, { vers: 110, type: 'sawtooth', vol: 0.06 }), glisse: () => note(500, 0.35, { vers: 120 }), depose: () => souffle(0.1, 250, 0.7),
    atterrit: () => souffle(0.07, 300, 0.5), plouf: () => { souffle(0.3, 1100, 0.4); note(300, 0.2, { vers: 90 }); },
    scie: () => souffle(0.16, 2600, 0.3), rate: () => note(140, 0.1, { type: 'square', vol: 0.08 }), hisse: () => accord([262, 392, 523], 0.22, 0.04),
    portail: () => note(180, 0.18, { vers: 280, type: 'sawtooth', vol: 0.07 }), duo: () => accord([523, 659, 784], 0.2, 0.06),
    voleur: () => accord([392, 370, 349], 0.13, 0.11, { type: 'square', vol: 0.09 }), larcin: () => note(900, 0.25, { vers: 1500 }), attrape: () => accord([600, 900], 0.12, 0.06),
    etape: () => accord([523, 659, 784, 1047], 0.35, 0.1), gagne: () => accord([523, 523, 659, 784, 1047, 1319], 0.5, 0.14), perdu: () => accord([392, 330, 262, 196], 0.5, 0.2),
    tonnerre: () => { effacer(1.8); souffle(0.5, 240, 2.4); souffle(0.5, 110, 2.4); note(95, 1.4, { vers: 40, type: 'sawtooth', vol: 0.5 }); note(140, 0.5, { vers: 55, type: 'square', vol: 0.22, delai: 0.25 }); }, tic: () => { effacer(0.3); note(880, 0.11, { type: 'square', vol: 0.28 }); }, plume: () => accord([660, 990], 0.12, 0.05), turbo: () => accord([523, 659, 784, 1047], 0.12, 0.045), tire: () => note(150, 0.12, { vers: 210, type: 'sawtooth', vol: 0.07 }),
    pasEncore: () => note(210, 0.12, { vers: 160, vol: 0.12 }), coince: () => { note(180, 0.25, { vers: 90, type: 'square', vol: 0.12 }); }, allege: () => accord([392, 523, 659], 0.2, 0.08),
    troisieme: () => accord([523, 659, 784, 988], 0.2, 0.06), demonte: () => { souffle(0.1, 700, 0.4); note(130, 0.08, { type: 'square', vol: 0.1 }); }, arrache: () => { note(420, 0.3, { vers: 110, type: 'square', vol: 0.14 }); accord([600, 500, 600, 500], 0.12, 0.1, { type: 'square', vol: 0.1 }); }, alarme: () => note(210, 0.12, { vers: 160, vol: 0.12 }),
    menu: () => note(560, 0.06, { vol: 0.12 }), ok: () => accord([520, 780], 0.1, 0.05)
  };
  // Petite boucle : basse, mélodie pentatonique et percussion ; plus vive pendant l'orage.
  const GAMME = [262, 294, 330, 392, 440, 523, 587, 659];
  const MELODIE = [0, null, 2, 3, null, 4, 3, null, 2, null, 0, 1, 2, null, null, null, 4, null, 5, 4, null, 3, 2, null, 3, null, 1, 2, 0, null, null, null];
  const BASSE = [131, 131, 110, 110, 175, 175, 98, 98];
  let transpose = 1, vite = false;
  function musique(marche, decor) {
    clearInterval(minuteur); minuteur = null;
    transpose = { foret: 1, plage: 1.122, banquise: 1.26, canyon: 0.891, grotte: 0.794 }[decor] || 1;
    vite = false;
    if (!marche) return;
    pas = 0; prochain = 0;
    minuteur = setInterval(() => {
      if (!pret()) return;
      if (prochain < ctx.currentTime - 0.5) prochain = ctx.currentTime;
      while (prochain < ctx.currentTime + 0.25) {
        const i = pas % 32, m = MELODIE[i];
        if (m !== null) note(GAMME[m] * transpose * (Math.floor(pas / 32) % 2 ? 1.5 : 1), 0.22, { m: 1, t: prochain, vol: 0.05, type: 'sine' });
        if (i % 2 === 0) note(BASSE[i >> 2] * transpose, 0.2, { m: 1, t: prochain, vol: 0.09, type: 'sine' });
        if ([0, 3, 6, 8, 11, 14].includes(i % 16)) note(i % 8 ? 120 : 82, 0.16, { m: 1, t: prochain, vers: 50, vol: 0.22, type: 'sine' });
        if (i % 4 === 2) souffle(0.05, 2400, 0.09, { m: 1, t: prochain });
        pas++; prochain += vite ? 0.135 : 0.185;
      }
    }, 80);
  }
  racine.Sons = {
    reveiller, musique, attente: () => !coupe && !pret(), surChangement: f => { changement = f; }, presser: v => { vite = v; }, jouer: n => { if (SONS[n]) SONS[n](); }, muet: () => coupe,
    basculer() { coupe = !coupe; if (sortie) sortie.gain.value = coupe ? 0 : 0.5; try { localStorage.setItem('taupe.muet', coupe ? '1' : '0'); } catch (e) { /* idem */ } return coupe; }
  };
})(typeof JEU !== 'undefined' ? JEU : window);
