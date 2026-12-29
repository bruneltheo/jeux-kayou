// Les réglages de sensations, mesurés sur les règles sans dessin : node sensations.js
const assert = require('assert'), R = __dirname + '/../..', DT = 1 / 60;
{ // Speed Dino : zigzaguer en dérapant sur une ligne droite ne doit pas battre la course droite
  const { CIRCUITS, Piste } = require(R + '/speed-dino/src/circuits.js'), { DINOS, Course } = require(R + '/speed-dino/src/course.js'), P = new Piste(CIRCUITS[0]);
  P.sol = () => ({ p: { boue: false }, bord: -9 }); P.zones = []; P.sauts = []; P.fleches = []; P.theme = 'plaine'; const q0 = P.suivre(0, 0, 0); P.suivre = () => ({ p: q0.p, d: 0 });
  const depart = (dino, vz) => { const C = new Course(P, [{ no: 0, dino, equipe: 0 }], { tours: 99, objets: false }), j = C.js[0]; C.bords = C.avancer = () => {}; Object.assign(j, { x: 0, z: 0, a: 0, vx: 0, vz, h: 0, porte: 0, chute: 0 }); return [C, j]; };
  const allure = (dino, per, amp) => { const [C, j] = depart(dino, 0); let z0; for (let i = 0; i < 840; i++) { const t = i * DT, s = per ? (Math.floor(t / per) % 2 ? amp : -amp) : 0; C.conduire(j, { x: Math.sin(s), z: Math.cos(s), tiers: !!per && (t % per) / per < 0.9 }, DT); j.boost = Math.max(0, j.boost - DT); if (i === 240) z0 = j.z; } return j.z - z0; };
  for (let d = 0; d < DINOS.length; d++) { const droit = allure(d, 0, 0); for (const per of [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.3]) for (const amp of [0.4, 0.6, 0.8, 1, 1.2, 1.5]) assert(allure(d, per, amp) < droit, `${DINOS[d].nom} : zigzag plus rapide`); }
  for (let d = 0; d < DINOS.length; d++) { const [C, j] = depart(d, 16); let t = 0; while (j.charge <= 0.75 && t < 2) { C.conduire(j, { x: Math.sin(j.a + 1.2), z: Math.cos(j.a + 1.2), tiers: true }, DT); t += DT; } assert(t > 0.3 && t < 0.6, `${DINOS[d].nom} : premier cran en ${t.toFixed(2)} s`); }
}
{ // Cro-Paumés : un appui pendant la recharge n'est pas perdu, un coup reçu repousse sans bond
  const { Partie, ARMES } = require(R + '/cro-paumes/src/partie.js'), neuf = () => { const P = new Partie([{ no: 0 }], { graine: 7 }); P.recoltes = []; P.betes = []; return [P, P.js[0]]; };
  for (const arme of ['Branche', 'Lance', 'Hache']) { const [P, j] = neuf(); j.arme = arme; let n = 0; const tot = Math.round(ARMES[arme].cd * 60) - 8; for (let i = 0; i < 90; i++) { P.betes = []; P.maj(DT, { 0: { action: i === 0 || i === tot } }); n += P.evts.filter((e) => e.n === 'coup').length; P.evts = []; } assert.equal(n, 2, arme); }
  const [P, j] = neuf(); for (let i = 0; i < 30; i++) P.maj(DT, {}); const x0 = j.x, z0 = j.z; P.mal(j, 5, 0, 8); let bond = Math.hypot(j.x - x0, j.z - z0); for (let i = 0; i < 60; i++) { const { x, z } = j; P.betes = []; P.maj(DT, {}); bond = Math.max(bond, Math.hypot(j.x - x, j.z - z)); } assert(bond < 0.3, 'bond ' + bond); assert(Math.hypot(j.x - x0, j.z - z0) > 1);
}
{ // Cache Kayou : le chasseur accélère et freine, suit un stick à moitié poussé, et son tir est gardé
  const { creerManche, creerHasard, ARMES } = require(R + '/cache-cache/moteur.js'), arme = ARMES.find((a) => a.type === 'tir');
  const m = creerManche({ joueurs: [{}, {}], chasseurs: [0], arme, looks: Array.from({ length: 30 }, (_, i) => i), decor: { objets: [300, 700, 1100, 1500].map((x) => ({ x, y: 420, r: 40 })), solides: [], coins: [], tailles: Array(30).fill(20) }, graine: 3, compte: 0.1 }), c = m.chasseurs[0], pas = (k, n = 1) => { let tirs = 0; for (let i = 0; i < n; i++) { m.avancer(DT, [k, {}]); tirs += m.evenements.filter((e) => e.type === 'tir').length; m.evenements.length = 0; } return tirs; };
  pas({}, 20); pas({ x: 1, y: 0 }); const v1 = c.vx; pas({ x: 1, y: 0 }, 30); const plein = c.vx; assert(v1 < plein * 0.35 && plein > 200, `${v1} ${plein}`); pas({ x: 0.5, y: 0 }, 40); assert(Math.abs(c.vx - plein / 2) < 5); pas({}, 1); assert(c.vx > 20); pas({}, 20); assert(Math.abs(c.vx) < 2);
  assert.equal(pas({ action: true }), 1); pas({}, Math.round(arme.reprise * 60) - 6); assert.equal(pas({ action: true }), 0); assert.equal(pas({}, 12), 1);
}
console.log('sensations : tout passe');
