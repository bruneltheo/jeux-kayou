/* Sons de l'interface et ambiance du feu, fabriqués à la volée. */
function creerSon() {
  let ac, sortie, fond, bruit, coupe = false, minuteur = 0, pas = 0;
  try { coupe = localStorage.getItem('kayou.muet') === '1'; } catch { /* stockage indisponible */ }
  const appliquer = () => { if (sortie) sortie.gain.value = coupe ? 0 : 0.55; };
  function reveiller() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } sortie = ac.createGain(); sortie.connect(ac.destination); fond = ac.createGain(); fond.gain.value = 0; fond.connect(sortie); appliquer(); bruit = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function lame(f, { v = 0.2, d = 0.5, quand = 0, vers = sortie } = {}) { // une lame de bois frappée
    if (!ac || ac.state !== 'running') return; const t = ac.currentTime + quand;
    for (const [k, a, l] of [[1, 1, d], [3.93, 0.28, d * 0.25]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + l); o.connect(g); g.connect(vers); o.start(t); o.stop(t + l); }
  }
  function souffle(f, d, v, vers = sortie, quand = 0) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime + quand, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bruit; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(q); q.connect(g); g.connect(vers); s.start(t, Math.random() * 0.5); s.stop(t + d); }
  const J = {
    bouge: () => lame(520, { v: 0.1, d: 0.16 }), valide: () => { lame(523, { v: 0.2 }); lame(784, { v: 0.2, quand: 0.07 }); }, annule: () => { lame(392, { v: 0.16, d: 0.25 }); lame(294, { v: 0.16, d: 0.3, quand: 0.07 }); },
    rejoint: (n = 0) => { const b = [262, 294, 330, 392, 440, 523, 587, 659][n % 8]; souffle(300, 0.18, 0.5); [1, 1.25, 1.5, 2].forEach((k, i) => lame(b * k, { v: 0.2, quand: i * 0.065 })); }, tete: () => { lame(659, { v: 0.14, d: 0.2 }); souffle(1800, 0.06, 0.15); },
    lancer: () => { [0, 0.12, 0.24, 0.32, 0.4].forEach((q, i) => { lame(110 + i * 12, { v: 0.4, d: 0.3, quand: q }); souffle(240, 0.12, 0.6, sortie, q); }); lame(784, { v: 0.2, quand: 0.5, d: 0.8 }); }, pause: () => { lame(440, { v: 0.2 }); lame(330, { v: 0.2, quand: 0.1 }); }, fin: () => [523, 659, 784, 1047].forEach((f, i) => lame(f, { v: 0.2, quand: i * 0.11, d: 0.7 })),
  };
  return {
    reveiller, jouer: (n, x) => J[n] && J[n](x), get muet() { return coupe; },
    basculer() { coupe = !coupe; appliquer(); try { localStorage.setItem('kayou.muet', coupe ? '1' : '0'); } catch { /* idem */ } return coupe; },
    /* Crépitement et quelques notes lentes, à l'accueil seulement. */
    ambiance(oui, dt) {
      if (!ac || ac.state !== 'running') return; fond.gain.setTargetAtTime(oui ? 1 : 0, ac.currentTime, 0.4); if (!oui) return;
      if (Math.random() < dt * 9) souffle(1800 + Math.random() * 3500, 0.03 + Math.random() * 0.04, 0.05 + Math.random() * 0.09, fond);
      if ((minuteur -= dt) <= 0) { minuteur = 0.42; const g = [196, 220, 262, 294, 330, 392, 440, 523], b = pas % 32; if (b % 16 === 0) lame(b ? 87 : 98, { v: 0.16, d: 2.4, vers: fond }); if ([0, 3, 6, 10, 12, 19, 22, 24, 27].includes(b) || Math.random() < 0.08) lame(g[(b * 5 + (pas >> 5) * 3) % 8], { v: 0.055, d: 1.3, vers: fond }); pas++; }
    },
  };
}
