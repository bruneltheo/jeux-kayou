/* Sons et musique fabriqués à la volée : aucun fichier audio. */
const Son = (() => {
  let ac, sortie, bruit, muet = false, gele = false, proch = 0, pas = 0, tempo = 0;
  try { muet = localStorage.getItem('chateau.muet') === '1'; } catch (e) { /* stockage indisponible */ }
  function reveiller() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); sortie = ac.createGain(); sortie.gain.value = muet ? 0 : 0.5; const c = ac.createDynamicsCompressor(); sortie.connect(c); c.connect(ac.destination);
      bruit = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (!gele && ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function note(f, d, o) { if (!ac || ac.state !== 'running') return; o = o || {}; const t = o.t || ac.currentTime, s = ac.createOscillator(), g = ac.createGain(); s.type = o.type || 'triangle'; s.frequency.setValueAtTime(f, t); if (o.vers) s.frequency.exponentialRampToValueAtTime(o.vers, t + d); g.gain.setValueAtTime(o.v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(g); g.connect(sortie); s.start(t); s.stop(t + d); }
  function souffle(d, f, v, t) { if (!ac || ac.state !== 'running') return; t = t || ac.currentTime; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bruit; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(q); q.connect(g); g.connect(sortie); s.start(t); s.stop(t + d); }
  const dernier = {}; // évite d'empiler vingt fois le même bruit
  const J = {
    tir_caillou: () => { souffle(0.08, 1500, 0.16); note(300, 0.08, { vers: 180, v: 0.07 }); }, tir_lance: () => souffle(0.14, 1900, 0.2), tir_fourche: () => souffle(0.14, 2300, 0.22), tir_fronde: () => { note(520, 0.07, { vers: 260, v: 0.09, type: 'square' }); }, tir_arc: () => { note(230, 0.12, { vers: 120, v: 0.13 }); souffle(0.08, 3200, 0.14); }, tir_arbalete: () => { note(170, 0.12, { vers: 70, v: 0.2, type: 'square' }); souffle(0.07, 2600, 0.2); },
    tir_tromblon: () => { souffle(0.22, 600, 0.55); note(130, 0.16, { vers: 45, v: 0.32 }); }, tir_fusil: () => { souffle(0.12, 1300, 0.42); note(210, 0.08, { vers: 60, v: 0.2, type: 'square' }); }, tir_bazooka: () => { souffle(0.35, 500, 0.4); note(260, 0.3, { vers: 90, v: 0.14, type: 'sawtooth' }); }, tir_minigun: () => { souffle(0.045, 1500, 0.22); note(150, 0.04, { vers: 80, v: 0.1, type: 'square' }); },
    touche: () => note(210, 0.05, { vers: 120, v: 0.08, type: 'square' }), boum: () => { note(100, 0.4, { vers: 34, v: 0.5 }); souffle(0.32, 320, 0.7); }, mortP: () => note(620, 0.16, { vers: 190, v: 0.13, type: 'sawtooth' }), mortG: () => { note(170, 0.8, { vers: 42, v: 0.42, type: 'sawtooth' }); souffle(0.6, 260, 0.6); },
    mur: () => { note(110, 0.12, { vers: 60, v: 0.26 }); souffle(0.08, 500, 0.3); }, pieux: () => souffle(0.09, 900, 0.32), perce: () => { souffle(0.3, 700, 0.6); note(200, 0.3, { vers: 60, v: 0.25, type: 'square' }); }, marteau: () => { note(880, 0.05, { v: 0.09, type: 'square' }); souffle(0.05, 2400, 0.2); },
    niveau: () => [523, 784, 1047].forEach((f, i) => note(f, 0.18, { v: 0.15, type: 'square', t: ac && ac.currentTime + i * 0.06 })), gigot: () => [523, 659, 784].forEach((f, i) => note(f, 0.2, { v: 0.18, t: ac && ac.currentTime + i * 0.07 })), boue: () => { souffle(0.25, 380, 0.7); note(240, 0.3, { vers: 80, v: 0.2 }); }, ko: () => note(520, 0.32, { vers: 130, v: 0.24, type: 'sawtooth' }), leve: () => note(330, 0.14, { vers: 620, v: 0.12 }),
    glisse: () => note(600, 0.22, { vers: 240, v: 0.1 }), grimpe: () => note(260, 0.25, { vers: 520, v: 0.1 }), catapulte: () => { note(140, 0.4, { vers: 700, v: 0.24 }); souffle(0.2, 800, 0.4); }, rugit: () => { note(130, 1.1, { vers: 48, v: 0.5, type: 'sawtooth' }); note(138, 1, { vers: 60, v: 0.35, type: 'square' }); souffle(1, 420, 0.8); }, gros: () => { for (let i = 0; i < 4; i++) note(70, 0.2, { v: 0.5, vers: 40, t: ac && ac.currentTime + i * 0.42 }); },
    crache: () => note(300, 0.16, { vers: 700, v: 0.1, type: 'sawtooth' }), englue: () => { souffle(0.2, 500, 0.5); note(400, 0.2, { vers: 160, v: 0.14 }); }, achat: () => [659, 988].forEach((f, i) => note(f, 0.14, { v: 0.16, t: ac && ac.currentTime + i * 0.07 })), bati: () => { for (let i = 0; i < 5; i++) { note(300 + i * 90, 0.09, { v: 0.13, type: 'square', t: ac && ac.currentTime + i * 0.09 }); } }, corne: () => { note(196, 0.9, { v: 0.2, type: 'sawtooth', vers: 208 }); note(294, 0.9, { v: 0.12, type: 'sawtooth', vers: 300 }); }, defaite: () => [440, 349, 262, 175].forEach((f, i) => note(f, 0.4, { v: 0.25, t: ac && ac.currentTime + i * 0.2 })),
    pousse: () => { note(170, 0.16, { vers: 70, v: 0.4 }); souffle(0.12, 900, 0.4); }, vide: () => note(160, 0.1, { v: 0.1, type: 'square' }), swing: () => souffle(0.1, 1600, 0.12),
    bip: () => note(440, 0.12, { v: 0.2 }), go: () => note(880, 0.4, { v: 0.25 }), menu: () => note(600, 0.07, { v: 0.12 }), rejoint: () => { note(523, 0.1, { v: 0.2 }); note(784, 0.18, { v: 0.2, t: ac && ac.currentTime + 0.09 }); }, victoire: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, 0.3, { v: 0.22, t: ac && ac.currentTime + i * 0.13 }))
  };
  /* Tambours de tribu, claquements d'os et flûte */
  const FLUTE = [0, 3, 5, 7, 10, 12, 15], MEL = [[0, 6], [2, 5], [3, 4], [4, 3], [6, 4], [8, 2], [11, 3], [12, 1], [14, 0]], TOMS = [1, 0, 0, 0.6, 0, 0.7, 0, 0, 1, 0, 0.6, 0, 0, 0.7, 0.5, 0.6];
  function musique(actif, vitesse) {
    if (!ac || ac.state !== 'running') return; if (!actif) { proch = 0; return; } tempo = vitesse; if (!proch || proch < ac.currentTime - 0.3) proch = ac.currentTime + 0.05;
    while (proch < ac.currentTime + 0.15) { const b = pas % 16, m = Math.floor(pas / 16), hz = n => 440 * Math.pow(2, (n - 69) / 12), v = TOMS[b];
      if (v) { const f = b % 8 === 0 ? 92 : b % 5 === 0 ? 165 : 128; note(f, 0.22, { vers: f * 0.5, v: 0.34 * v, t: proch, type: 'sine' }); souffle(0.05, 700, 0.18 * v, proch); }
      if (b % 4 === 2) { note(1250, 0.035, { v: 0.07, type: 'square', t: proch }); } if (b % 2) souffle(0.03, 6000, 0.05, proch);
      if (b % 8 === 0) note(hz(38 + (m % 4 === 2 ? 3 : m % 4 === 3 ? -2 : 0)), 0.5, { v: 0.16, t: proch });
      const k = MEL.find(q => q[0] === b); if (k && m % 4 !== 3) note(hz(62 + FLUTE[(k[1] + (m % 2 ? 1 : 0)) % 7]), 0.26, { v: 0.075, type: 'sine', t: proch });
      proch += tempo; pas++; }
  }
  return { reveiller, jouer(n, ecart = 0.045) { if (!J[n] || !ac) return; const t = ac.currentTime; if (t - (dernier[n] ?? -9) < ecart) return; dernier[n] = t; J[n](); }, musique, basculer() { muet = !muet; if (sortie) sortie.gain.value = muet ? 0 : 0.5; try { localStorage.setItem('chateau.muet', muet ? '1' : '0'); } catch (e) { /* stockage indisponible */ } }, couper(b) { if (!!b !== muet) this.basculer(); }, geler(b) { gele = b; if (ac) (b ? ac.suspend() : ac.resume()).catch(() => {}); }, get endormi() { return !gele && !muet && (!ac || ac.state !== 'running'); }, get muet() { return muet; } };
})();
