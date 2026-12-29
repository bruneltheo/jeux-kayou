/* Tous les bruits sont fabriqués ici, sans fichier audio. */
function creerSon() {
  let ctx = null, sortie = null, maitre = null, muet = false, doux = false, bruit = null, pas = -1;
  const regler = () => { if (maitre) maitre.gain.value = doux ? 0.3 : 0.75; };
  const pret = () => ctx && ctx.state === 'running' && !muet;
  function ton(f0, f1, duree, { type = 'square', vol = 0.16, retard = 0, vibrato = 0 } = {}) {
    if (!pret()) return;
    const t = ctx.currentTime + retard, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + duree);
    if (vibrato) { const v = ctx.createOscillator(), a = ctx.createGain(); v.frequency.value = 9; a.gain.value = vibrato; v.connect(a).connect(o.frequency); v.start(t); v.stop(t + duree); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + duree + 0.02);
  }
  function souffle(duree, { vol = 0.25, f = 900, f1 = f, q = 0.8, retard = 0, type = 'bandpass' } = {}) {
    if (!pret()) return;
    const t = ctx.currentTime + retard, s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruit; s.loop = true; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f1, t + duree);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(k).connect(g).connect(sortie); s.start(t); s.stop(t + duree);
  }
  const notes = (l, pas, o) => l.forEach((f, i) => f && ton(f, f, pas * 1.5, { ...o, retard: (o.retard || 0) + i * pas }));
  let dernierSigne = 0;
  const BRUITS = {
    couic: () => { ton(900, 2100, 0.09, { type: 'sine', vol: 0.3 }); ton(2100, 700, 0.14, { type: 'sine', vol: 0.3, retard: 0.09 }); },
    prout: () => { for (let i = 0; i < 9; i++) ton(105 - i * 5 + Math.random() * 22, 62, 0.055, { type: 'sawtooth', vol: 0.3, retard: i * 0.042 }); },
    boing: () => { ton(130, 520, 0.42, { type: 'triangle', vol: 0.36, vibrato: 70 }); },
    sifflet: () => { ton(1500, 170, 0.62, { type: 'sine', vol: 0.26, vibrato: 24 }); souffle(0.16, { f: 260, vol: 0.4, retard: 0.6 }); },
    aie: () => { ton(420, 780, 0.12, { type: 'sawtooth', vol: 0.15 }); ton(780, 300, 0.24, { type: 'sawtooth', vol: 0.15, retard: 0.12 }); },
    splotch: () => { souffle(0.24, { f: 1300, f1: 200, vol: 0.5 }); ton(260, 70, 0.2, { type: 'sine', vol: 0.36 }); },
    coin: () => { for (const r of [0, 0.14]) { ton(560, 370, 0.11, { type: 'sawtooth', vol: 0.2, retard: r }); ton(1130, 740, 0.11, { type: 'square', vol: 0.06, retard: r }); } },
    ressort: () => { for (let i = 0; i < 6; i++) ton(260 + i * 95, 420 + i * 95, 0.07, { type: 'triangle', vol: 0.26, retard: i * 0.05 }); },
    // Un joueur est tué : grand coup, cuivres dramatiques, puis fanfare.
    elimine: () => { souffle(0.9, { f: 3200, f1: 400, vol: 0.55, type: 'lowpass' }); ton(90, 34, 0.7, { type: 'sine', vol: 0.6 }); notes([392, 370, 349, 330], 0.2, { type: 'sawtooth', vol: 0.15, retard: 0.25 }); ton(330, 246, 0.6, { type: 'sawtooth', vol: 0.17, vibrato: 13, retard: 1.05 }); notes([523, 659, 784, 1047], 0.085, { type: 'square', vol: 0.12, retard: 1.65 }); },
    tir: () => { ton(620, 150, 0.13, { type: 'square', vol: 0.45 }); souffle(0.1, { f: 1800, vol: 0.5 }); },
    poele: () => { ton(1250, 1180, 0.5, { type: 'triangle', vol: 0.3 }); ton(1880, 1800, 0.35, { type: 'sine', vol: 0.16 }); souffle(0.07, { f: 2600, vol: 0.4 }); },
    tromblon: () => { souffle(0.36, { f: 1000, f1: 120, vol: 0.7, type: 'lowpass' }); ton(150, 40, 0.26, { type: 'sine', vol: 0.5 }); },
    lance: () => { ton(240, 900, 0.24, { type: 'triangle', vol: 0.55 }); },
    chutePiano: () => ton(1700, 260, 1.05, { type: 'sine', vol: 0.14 }),
    impactPiano: () => { souffle(0.4, { f: 700, f1: 90, vol: 0.7, type: 'lowpass' }); for (const f of [131, 139, 196, 208, 277, 392, 415]) ton(f, f * 0.98, 1.1, { type: 'triangle', vol: 0.13 }); },
    rayon: () => { ton(1900, 300, 0.32, { type: 'sawtooth', vol: 0.32, vibrato: 190 }); },
    vide: () => { ton(300, 190, 0.16, { type: 'triangle', vol: 0.15 }); ton(200, 120, 0.2, { type: 'triangle', vol: 0.15, retard: 0.13 }); },
    objet: () => notes([880, 1175], 0.07, { type: 'sine', vol: 0.12 }),
    cri: () => { const f = 340 + Math.random() * 260; ton(f, f * 1.6, 0.13, { type: 'sawtooth', vol: 0.3 }); ton(f * 1.6, f, 0.16, { type: 'sawtooth', vol: 0.3, retard: 0.12 }); },
    coucou: () => { ton(520, 640, 0.09, { type: 'triangle', vol: 0.3 }); ton(660, 500, 0.14, { type: 'triangle', vol: 0.3, retard: 0.1 }); },
    rire: () => { for (let i = 0; i < 4; i++) ton(620 - i * 50, 430 - i * 40, 0.06, { type: 'sawtooth', vol: 0.18, retard: i * 0.075 }); },
    chante: () => { const f = [392, 440, 523][Math.floor(Math.random() * 3)]; ton(f, f * 1.25, 0.32, { type: 'triangle', vol: 0.3, vibrato: 14 }); },
    saute: () => ton(230, 760, 0.16, { type: 'square', vol: 0.12 }),
    petitProut: () => { for (let i = 0; i < 5; i++) ton(110 - i * 6 + Math.random() * 22, 64, 0.05, { type: 'sawtooth', vol: 0.24, retard: i * 0.04 }); },
    siffle: () => { ton(1100, 1900, 0.13, { type: 'sine', vol: 0.18 }); ton(1200, 2100, 0.16, { type: 'sine', vol: 0.18, retard: 0.15 }); },
    courbette: () => ton(480, 300, 0.2, { type: 'triangle', vol: 0.26 }),
    pirouette: () => { for (let i = 0; i < 4; i++) ton(500 + i * 130, 560 + i * 130, 0.05, { type: 'triangle', vol: 0.22, retard: i * 0.045 }); },
    imite: () => ton(330, 420, 0.07, { type: 'triangle', vol: 0.2 }),
    eternue: () => { ton(500, 950, 0.24, { type: 'sine', vol: 0.18 }); souffle(0.26, { f: 3000, f1: 900, vol: 0.7, retard: 0.25 }); },
    tempete: () => { souffle(4.6, { f: 260, f1: 900, vol: 0.3 }); souffle(3.4, { f: 900, f1: 300, vol: 0.16, retard: 1.2 }); },
    rafale: () => souffle(0.5, { f: 400, f1: 2200, vol: 0.35 }),
    tic: () => ton(880, 880, 0.1, { type: 'square', vol: 0.7 }),
    debut: () => notes([523, 523, 784, 1047], 0.12, { type: 'square', vol: 0.3 }),
    fin: () => notes([784, 659, 523, 659, 784, 1047], 0.11, { type: 'square', vol: 0.13 }),
    bouge: () => ton(520, 560, 0.04, { type: 'square', vol: 0.05 }),
    valide: () => notes([659, 988], 0.06, { type: 'square', vol: 0.1 }),
    annule: () => ton(440, 260, 0.12, { type: 'square', vol: 0.08 }),
    note: (i = 0) => ton([523, 587, 659, 784, 880, 1047][i % 6], [523, 587, 659, 784, 880, 1047][i % 6], 0.22, { type: 'triangle', vol: 0.045 }),
  };
  /* Une petite boucle par décor : mélodie (degrés de la gamme, null = silence), basse, tempo, timbre. */
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PENTA = [0, 3, 5, 7, 10], _ = null;
  const AIRS = {
    prehistoire: [PENTA, 110, 0.24, 'triangle', [0, _, 2, _, 3, 2, _, 0, 4, _, 3, _, 2, _, 0, _], 2], moyenage: [[0, 2, 3, 5, 7, 9, 10], 147, 0.21, 'triangle', [0, 2, 4, _, 3, 2, 1, _, 2, 3, 4, 6, 4, _, 0, _], 4],
    zoo: [MAJ, 131, 0.19, 'triangle', [0, _, 4, 4, _, 2, 4, _, 5, _, 4, 2, _, 1, 0, _], 2], ferme: [MAJ, 147, 0.17, 'sawtooth', [0, 1, 2, 4, 2, 1, 0, _, 3, 4, 5, 3, 4, 2, 0, _], 2],
    ville: [MIN, 110, 0.23, 'square', [0, _, _, 2, _, 4, _, 3, _, 6, _, 4, _, 2, _, _], 4], plage: [MAJ, 131, 0.22, 'triangle', [_, 4, _, 2, _, 4, 5, _, _, 3, _, 1, _, 3, 4, _], 4],
    mer: [MAJ, 98, 0.32, 'sine', [0, 2, 4, 6, 7, 6, 4, 2, 1, 3, 5, 7, 8, 7, 5, 3], 8], farwest: [PENTA, 98, 0.2, 'triangle', [0, _, 0, 2, 3, _, 4, _, 3, 2, 0, _, 0, _, _, _], 2],
    desert: [[0, 1, 4, 5, 7, 8, 10], 110, 0.25, 'triangle', [0, _, 1, 2, _, 1, 0, _, 4, _, 3, 2, 1, _, 0, _], 4],
    manoir: [[0, 2, 3, 5, 7, 8, 11], 110, 0.28, 'sine', [0, 2, 4, _, 5, 4, _, 2, 6, _, 5, _, 4, 2, 0, _], 4], espace: [[0, 2, 4, 6, 7, 9, 11], 110, 0.26, 'sine', [0, 4, 7, _, 6, _, 3, _, 1, 5, 8, _, 7, _, 4, _], 8],
  };
  return {
    /* À appeler à chaque image pendant une manche, avec le temps écoulé. */
    ambiance(id, temps) {
      const air = AIRS[id]; if (!air || !pret()) return;
      const [gamme, base, duree, type, melodie, basse] = air, n = Math.floor(temps / duree); if (n === pas) return; pas = n;
      const f = (d, o) => base * o * 2 ** ((gamme[d % gamme.length] + 12 * Math.floor(d / gamme.length)) / 12);
      const d = melodie[n % 16], tour = Math.floor(n / 16) % 4;
      if (d !== null && tour !== 3) { const k = f(d + (tour === 2 ? 1 : 0), 4); ton(k, k, duree * 1.6, { type, vol: type === 'sawtooth' || type === 'square' ? 0.025 : 0.055 }); }
      if (n % basse === 0) { const k = f([0, 0, 3, 4][Math.floor(n / 8) % 4] % gamme.length, 1); ton(k, k, duree * 2, { type: 'triangle', vol: 0.08 }); }
    },
    get dort() { return !muet && !!(window.AudioContext || window.webkitAudioContext) && (!ctx || ctx.state !== 'running'); },
    // À appeler depuis un clic ou une touche : les navigateurs l'exigent.
    reveiller() {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        ctx = new A(); sortie = ctx.createDynamicsCompressor(); maitre = ctx.createGain(); regler(); sortie.connect(maitre).connect(ctx.destination);
        bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    /* La foule est bavarde : au plus un signe sonore tous les dixièmes, et un passant sur trois se tait. */
    signe(nom, joueur) { const t = performance.now(); if (t - dernierSigne < (joueur ? 60 : 140) || (!joueur && Math.random() < 0.35)) return; dernierSigne = t; BRUITS[nom === 'prout' ? 'petitProut' : nom]?.(); },
    jouer: (nom, arg) => BRUITS[nom] && BRUITS[nom](arg),
    // Fort, doux, coupé.
    basculer: () => { if (muet) { muet = false; doux = false; } else if (!doux) doux = true; else muet = true; regler(); },
    get niveau() { return muet ? 'coupé' : doux ? 'doux' : 'fort'; },
    couper: (v) => { muet = v; },
    get muet() { return muet; },
  };
}
