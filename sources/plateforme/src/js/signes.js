/* Tous les boutons d'une manette, à leur place, en plus de ce que lit manettes.js (qui n'est pas modifié).
 *   const signes = creerSignes();
 *   signes.lire(source)  // source : un élément de entrees.sources. Rend 10 vrai/faux dans l'ordre de PLACES.
 * PLACES donne l'indice de chacun dans une manette « standard » : bas, droite, gauche, haut, L1, R1, L2, R2, clic gauche, clic droit. */
function creerSignes(enfonceDe) { // enfonceDe(manette, numéro) : facultatif, la lecture des boutons de manettes.js
  const PLACES = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11];
  // Codes physiques, dans le même ordre. Les deux premiers sont les touches d'action et de cri de manettes.js.
  const CLAVIERS = {
    'clavier:1': ['Space', 'KeyE', 'KeyQ', 'KeyR', 'KeyF', 'KeyC', 'KeyX', 'Digit1', 'Digit2', 'Digit3'],
    'clavier:2': ['Enter', 'Period', 'Slash', 'Comma', 'Semicolon', 'Quote', 'BracketLeft', 'BracketRight', 'Minus', 'Equal'],
    'clavier:3': ['KeyU', 'KeyO', 'KeyP', 'KeyY', 'KeyH', 'KeyN', 'KeyB', 'Digit7', 'Digit8', 'Digit9'],
    'clavier:4': ['Numpad0', 'NumpadDecimal', 'NumpadAdd', 'Numpad7', 'Numpad9', 'Numpad1', 'Numpad3', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract'],
  };
  // Joy-Con tenus à l'horizontale : SL, SR puis les gâchettes et le clic du stick.
  const MOITIES = { G: [14, 13, 12, 15, 18, 19, 4, 6, 10], D: [1, 3, 0, 2, 20, 21, 5, 7, 11] };
  const utiles = new Set(Object.values(CLAVIERS).flat()), touches = new Set(), frappes = new Set();
  const enfonce = (b) => !!b && (b.pressed || b.value > 0.5);
  const champ = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || !!e.target?.isContentEditable;
  const ecouteurs = {
    keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || champ(e) || !utiles.has(e.code)) return;
      if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement?.tagName === 'BUTTON') return;
      touches.add(e.code); if (!e.repeat) frappes.add(e.code); e.preventDefault();
    },
    keyup(e) { touches.delete(e.code); },
    blur() { touches.clear(); frappes.clear(); },
  };
  for (const t in ecouteurs) addEventListener(t, ecouteurs[t]);
  return {
    PLACES, CLAVIERS,
    lire(s) {
      const c = CLAVIERS[s.id];
      if (c) return c.map((k, i) => { const v = touches.has(k) || frappes.has(k); frappes.delete(k); return v || (i === 1 && s.second); });
      if (!s.pad) return PLACES.map((_, i) => (i ? i === 1 && s.second : s.action));
      const b = (i) => (enfonceDe ? enfonceDe(s.pad, i) : enfonce(s.pad.buttons[i])), m = MOITIES[s.id.split(':')[2]];
      if (m) return PLACES.map((_, i) => m[i] !== undefined && b(m[i]));
      if (s.pad.mapping === 'standard') return PLACES.map(b);
      // Hors « standard », une manette réglée à la main garde ses boutons d'action et de cri ; les autres suivent leur numéro.
      const l = (/054c/i.test(s.pad.id) ? [1, 2, 0, 3, 4, 5, 6, 7, 10, 11] : PLACES).map((i) => b(i));
      if (s.action || s.second || s.pause) return l.map((v, i) => (i === 0 ? s.action && !(l[2] && !l[0]) : i === 1 ? s.second && !(l[3] && !l[1]) : i < 4 && v));
      return l;
    },
    detruire() { for (const t in ecouteurs) removeEventListener(t, ecouteurs[t]); },
  };
}
