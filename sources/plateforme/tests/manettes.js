// Essais de la couche commune, sans navigateur.
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
const { creerEntrees } = require('../src/js/manettes.js'), assert = require('assert');
const B = (n) => Array.from({ length: n }, () => ({ pressed: false, value: 0 })), pads = [];
const pad = (i, id, mapping, axes, n = 17) => (pads[i] = { index: i, id, mapping, connected: true, axes, buttons: B(n) });
let T = 0; const E = creerEntrees({ lirePads: () => pads, maintenant: () => T }), S = (id) => { E.lire(); return E.trouver(id); }, n = (k) => { for (let i = 0; i < k; i++) { T += 16; E.lire(); } };
let p = pad(0, 'Joy-Con L+R (STANDARD GAMEPAD)', 'standard', [0, 0, 0, 0], 22);
p.buttons[19].pressed = true; assert(S('pad:0:G').tiers); p.buttons[19].pressed = false; p.buttons[0].pressed = true; assert(S('pad:0:D').action); p.buttons[0].pressed = false;
const vrai = Date.now; let h = 1000; Date.now = () => h; const LR = (v) => { p.buttons[4].pressed = p.buttons[5].pressed = v; };
LR(true); n(2); h += 5000; n(3); assert(S('pad:0:G')); LR(false); n(1); // aucun geste ne réunit
E.separer(p, false); assert(S('pad:0') && !S('pad:0:G')); E.fusion = false; LR(true); n(2); h += 2000; n(2); assert(S('pad:0')); LR(false); n(1); E.fusion = true; LR(true); n(2); h += 1000; n(2); assert(S('pad:0:G') && S('pad:0:D') && !S('pad:0')); LR(false); Date.now = vrai; pads.length = 0; n(1);
p = pad(0, 'usée', 'standard', [0.41, 0]); n(60); assert.equal(S('pad:0').x, 0); p.axes = [1, 0]; assert(S('pad:0').x > 0.5); pads.length = 0; n(1);
p = pad(0, 'Clone 054c-05c4', '', [0, 0, 0, 0], 14); p.buttons[1].pressed = true; assert(S('pad:0').action); pads.length = 0; n(1);
p = pad(0, 'gachettes 6 7', '', [0, 0, 0, 0, 0, 0, 0, 0]); n(2); p.axes[6] = p.axes[7] = -1; n(50); assert.equal(S('pad:0').x, 0); pads.length = 0; n(1);
p = pad(0, 'croix 6 7', '', [0, 0, 0, 0, 0, 0, 0, 0]); n(2); p.axes[6] = 1; assert.equal(S('pad:0').x, 1); pads.length = 0; n(1);
// réglage : croix sur l'axe 9, gâchette en axe qui passe de 0 à -1, pas de bouton pause, doublon refusé
p = pad(0, 'bizarre', '', [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.2857], 6); const R = E.creerReglage(), A = (k) => { for (let i = 0; i < k; i++) R.avancer(); };
const presse = (k) => { p.buttons[k].pressed = true; A(3); p.buttons[k].pressed = false; p.axes[5] = -1; A(14); };
presse(3); assert.equal(R.etat().choisi, 0); p.axes[9] = 5 / 7; A(3); p.axes[9] = 1.2857; A(14); assert.equal(R.etat().numero, 4);
presse(2); presse(2); assert.equal(R.etat().refus, 'pris'); presse(1); assert.equal(R.etat().numero, 6); p.axes[5] = 1; A(3); p.axes[5] = -1; A(14); assert.equal(R.etat().numero, 7); R.passer(); assert(R.etat().fini);
p.axes[5] = 1; let s = S('pad:0'); assert(s.tiers && !s.action); p.axes[5] = -1; p.axes[9] = -1; s = S('pad:0'); assert.equal(s.y, -1); assert(!s.tiers); p.axes[9] = 1.2857; p.buttons[2].pressed = true; assert(S('pad:0').action); E.purger(); assert(!S('pad:0').action); p.buttons[2].pressed = false; n(1); p.buttons[2].pressed = true; assert(S('pad:0').appui.action);
pads.length = 0; n(1);
// stick tenu à mi-course : jamais pris pour le repos, avec ou sans tremblement ; repos usé corrigé, aussi pour une moitié de Joy-Con
for (const id of ['pad:0', 'pad:0:G']) { p = pad(0, id === 'pad:0' ? 'Xbox 045e' : 'Joy-Con L+R', 'standard', [0, 0, 0, 0], 22); const k = id === 'pad:0' ? 0 : 1; n(200); p.axes[k] = 0.5; assert(S(id).x > 0.4); n(300); assert(S(id).x > 0.4, id); for (let i = 0; i < 300; i++) { p.axes[k] = 0.5 + Math.sin(i) * 0.008; n(1); } assert(S(id).x > 0.4); p.axes[k] = 0; assert.equal(S(id).x, 0); pads.length = 0; n(1); }
p = pad(0, 'Joy-Con L+R', 'standard', [0, 0.41, 0, 0], 22); n(80); assert.equal(S('pad:0:G').x, 0); pads.length = 0; n(1);
p = pad(0, 'reveil', 'standard', [0.5, 0]); n(80); p.axes[0] = 0; n(80); assert.equal(S('pad:0').x, 0); p.axes[0] = 0.5; assert(S('pad:0').x > 0.4); pads.length = 0; n(1);
// croix sur 6 et 7 : la diagonale haut-gauche tenue reste lue, et revient
p = pad(0, 'croix 6 7', '', [0, 0, 0, 0, 0, 0, 0, 0]); n(2); p.axes[6] = -1; n(1); p.axes[7] = -1; n(120); s = S('pad:0'); assert(s.x < -0.5 && s.y < -0.5); p.axes[6] = p.axes[7] = 0; assert.equal(S('pad:0').x, 0); pads.length = 0; n(1);
p = pad(0, 'croix 6 7', '', [0, 0, 0, 0, 0, 0, 0, 0]); n(2); p.axes[6] = p.axes[7] = -1; n(120); p.axes[6] = p.axes[7] = 0; n(2); p.axes[7] = -1; assert.equal(S('pad:0').y, -1); pads.length = 0; n(1);
// réglage : croix au repos à 0 acceptée, au repos à -1 refusée ; le stick libre reste actif
for (const z of [0, -1]) { p = pad(0, 'chapeau ' + z, '', [0, 0, 0, 0, 0, 0, 0, 0, 0, z], 6); const Q = E.creerReglage(), F = (k) => { for (let i = 0; i < k; i++) Q.avancer(); }, tape = (k) => { p.buttons[k].pressed = true; F(3); p.buttons[k].pressed = false; F(14); };
  tape(3); p.axes[9] = 5 / 7; F(3); p.axes[9] = z; F(14); if (z) { assert.equal(Q.etat().refus, 'croix'); assert.equal(Q.etat().numero, 0); } else { assert.equal(Q.etat().numero, 4); tape(2); tape(1); Q.passer(); Q.passer(); assert(Q.etat().fini); s = S('pad:0'); assert(!s.x && !s.y); p.axes[9] = 1 / 7; assert.equal(S('pad:0').y, 1); p.axes[9] = 0; p.axes[0] = 1; assert(S('pad:0').x > 0.9); } pads.length = 0; n(1); }
// une paire que Steam montre comme une manette Xbox : séparée à la main, mémorisée, sans toucher à sa voisine
p = pad(0, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard', [0, 0, 0, 0]); pad(1, p.id, 'standard', [0, 0, 0, 0]); assert(S('pad:0') && S('pad:1')); E.separer(p, true); n(2); assert(S('pad:0:G') && S('pad:1') && !S('pad:0')); p.axes[1] = 1; assert(S('pad:0:G').x > 0.9); p.axes[3] = -1; assert(S('pad:0:D').x > 0.9); p.buttons[0].pressed = true; assert(S('pad:0:D').action && !S('pad:0:G').action); assert(creerEntrees({ lirePads: () => pads }).separee(p)); E.oublierReglages(); assert(S('pad:0')); pads.length = 0; n(1);
p = pad(0, 'Joy-Con (L) (STANDARD GAMEPAD Vendor: 057e Product: 2006)', 'standard', [0, 0, 0, 0], 22); assert(!E.separable(p) && S('pad:0').nom === 'Joy-Con gauche'); pads.length = 0; n(1);
console.log('couche manettes : tout passe');
