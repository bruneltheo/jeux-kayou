/* Tous les vivants de Cache Kayou en 3D, fabriqués avec les outils de Kayou3D à partir des mêmes réglages que looks.js.
 * On modèle en « pixels » (un humain fait environ 100 de haut), l'avant est vers +z, puis tout est réduit par UNITE. */
const Modeles = (() => {
  const K = Kayou3D, UNITE = 1 / 34, OEIL = '#1c120e', PI = Math.PI;
  let P = []; // la liste en cours de fabrication
  const ajoute = (g) => { if (g) P.push(g); return g; };
  /* Les briques : boule, tube souple, cylindre, cône, boîte, anneau, volume tourné. */
  const B = (x, y, z, rx, ry, rz, c, g = 0, rot = [0, 0, 0], n = 10) => ajoute(K.M(K.boule(1, n, Math.max(5, n - 3)), c, [x, y, z], rot, [rx, ry, rz], g));
  const T = (pts, r, c, g = 0, n = 6) => ajoute(K.M(K.boyau(pts, Array.isArray(r) ? r : pts.map(() => r), n, 2, 1, g), c, undefined, undefined, 1, g));
  const C = (x, y, z, haut, bas, h, c, g = 0, rot = [0, 0, 0], n = 12) => ajoute(K.M(K.tube(haut, bas, h, n), c, [x, y, z], rot, 1, g));
  const N = (x, y, z, r, h, c, g = 0, rot = [0, 0, 0], n = 7) => ajoute(K.M(K.cone(r, h, n), c, [x, y, z], rot, 1, g));
  const X = (x, y, z, l, h, p, c, g = 0, rot = [0, 0, 0]) => ajoute(K.M(K.boite(l, h, p), c, [x, y, z], rot, 1, g));
  const A = (x, y, z, R, r, c, g = 0, rot = [0, 0, 0], n = 14) => ajoute(K.M(new THREE.TorusGeometry(R, r, 5, n), c, [x, y, z], rot, 1, g));
  const V = (profil, c, g = 0, n = 14, pos, rot) => ajoute(K.M(K.tour(profil, n), c, pos, rot, 1, g));
  /* Une pointe qui part d'un point dans une direction : corne, dent, mèche. */
  const D = (x, y, z, d, l, r, c, g = 6, n = 6, aplat = 1) => { const v = new THREE.Vector3(...d).normalize(); ajoute(K.M(K.cone(r, l, n), c, [x + v.x * l * 0.45, y + v.y * l * 0.45, z + v.z * l * 0.45], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), [1, 1, aplat], g)); };
  const E = (x, y, z, r, c, e = 3, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, q = i % 2 ? r * 0.45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } ajoute(K.M(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }), c, [x, y, z], [0, 0, 0], 1, 0)); };
  const dans = (f, [x = 0, y = 0, z = 0] = [], rot = [0, 0, 0], e = 1) => { const av = P; P = []; f(); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...(Array.isArray(e) ? e : [e, e, e]))); for (const g of P) { g.applyMatrix4(m); av.push(g); } P = av; };
  const capture = (f) => { const av = P; P = []; f(); const l = P; P = av; return l; };
  const fonce = (c, f = 0.72) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();

  /* Les gros yeux ronds et collés, signature de Kayou. */
  function yeux(x, y, z, r = 7, ecart = r * 0.98, regard = 0, blanc = '#fffdf5') { for (const s of [-1, 1]) { B(x + s * ecart, y, z, r, r * 1.08, r * 0.92, blanc, 0, [0, 0, 0], 9); B(x + s * (ecart - r * 0.22), y + regard, z + r * 0.8, r * 0.36, r * 0.42, r * 0.24, OEIL, 0, [0, 0, 0], 6); } }
  const sourcils = (y, z, c, l = 8, uni = 0) => { if (uni) T([[-l * 1.7, y - 1, z - 3], [0, y - 2, z + 2], [l * 1.7, y - 1, z - 3]], [1.6, 2.8, 1.6], c, 3); else for (const s of [-1, 1]) T([[s * 2, y - 1, z + 1], [s * l * 1.7, y + 2, z - 4]], [2.3, 1.2], c, 3, 5); };

  const CHAPEAUX = {
    os() { T([[-17, 104, 2], [17, 106, 2]], 2.6, '#fff3d2', 6); for (const s of [-1, 1]) for (const d of [-2.4, 2.4]) B(s * 18, 105 + s + d, 2, 3.4, 3.4, 3.4, '#fff3d2', 6, undefined, 7); },
    couronne(k) { C(0, 103, 0, 19, 17, 9, k || '#ffc83d', 0, undefined, 14); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; N(Math.sin(a) * 18, 111, Math.cos(a) * 18, 4.5, 11, k || '#ffc83d', 0); B(Math.sin(a) * 18.5, 117, Math.cos(a) * 18.5, 2.2, 2.2, 2.2, i % 2 ? '#e8384f' : '#3f7bff', 0, undefined, 6); } },
    casque(k) { V([[86, 25, 25], [97, 24, 24], [107, 15, 15], [110, 0, 0]], k || '#b9c4d0', 5); A(0, 88, 0, 25, 2.6, '#8794a3', 0, [PI / 2, 0, 0]); D(0, 108, 0, [0, 1, -0.3], 18, 4, '#e8384f', 3); },
    heaume(k) { k = k || '#9fb0c0'; V([[58, 21, 21], [62, 25, 25], [94, 25, 25], [106, 16, 16], [109, 0, 0]], k, 5); X(0, 86, 24, 34, 5, 6, OEIL); for (const s of [-1, 0, 1]) X(s * 7, 71, 25, 2.4, 12, 2, OEIL); T([[0, 108, 4], [0, 122, -8], [0, 112, -26]], [4, 6, 2], '#e8384f', 3); },
    viking() { V([[90, 24, 24], [100, 22, 22], [110, 11, 11], [113, 0, 0]], '#b98a4b', 5); A(0, 91, 0, 24, 2.8, '#7a5a30', 0, [PI / 2, 0, 0]); for (const s of [-1, 1]) T([[s * 20, 98, 0], [s * 35, 102, 0], [s * 36, 120, 2]], [6, 4.5, 0.8], '#fff3d2', 6); },
    capuche(k) { k = k || '#6b4a2f'; V([[52, 25, 23, -4], [64, 27, 24, -6], [84, 26.5, 23, -6], [100, 21, 20, -6], [111, 7, 9, -9], [114, 0, 0, -12]], k, 0); },
    bouffon(k) { V([[90, 23, 23], [102, 20, 20], [108, 0, 0]], k || '#e8384f'); for (const [s, c] of [[-1, k || '#e8384f'], [1, '#ffc83d']]) { T([[s * 8, 100, 0], [s * 26, 118, 0], [s * 42, 100, 2]], [13, 9, 3], c); B(s * 43, 97, 2, 4.6, 4.6, 4.6, s < 0 ? '#ffc83d' : '#e8384f', 0, undefined, 7); } },
    paille(k) { k = k || '#f2c661'; C(0, 97, 0, 36, 38, 3, k, 4, undefined, 18); V([[97, 22, 22], [110, 19, 19], [116, 14, 14], [117, 0, 0]], k, 4); A(0, 100, 0, 22, 2.4, '#c94f3d', 0, [PI / 2, 0, 0]); },
    cowboy(k) { k = k || '#8a5a34'; V([[97, 34, 24], [95, 38, 28], [98, 24, 20]], k); for (const s of [-1, 1]) B(s * 34, 101, 0, 7, 2.6, 22, k, 0, [0, 0, s * 0.6]); V([[96, 22, 19], [112, 19, 16], [118, 14, 12], [114, 0, 0]], k); A(0, 100, 0, 20.5, 2.2, fonce(k, 0.5), 0, [PI / 2, 0, 0]); },
    casquette(k) { k = k || '#e8384f'; V([[90, 23.5, 23.5], [101, 21, 21], [109, 11, 11], [111, 0, 0]], k); B(0, 92, 27, 17, 2.4, 14, k); B(0, 111, 0, 2.5, 2, 2.5, k, 0, undefined, 6); },
    hautdeforme(k) { k = k || '#39304f'; C(0, 97, 0, 31, 31, 3.4, k, 0, undefined, 16); C(0, 114, 0, 20, 18, 33, k); A(0, 101, 0, 18.5, 2.6, '#e8384f', 0, [PI / 2, 0, 0]); },
    sorcier(k) { k = k || '#5b3fa0'; C(0, 96, 0, 38, 40, 3, k, 0, undefined, 18); T([[0, 96, 0], [0, 116, 0], [-6, 132, -4], [-16, 140, -8]], [23, 13, 6, 1], k, 0, 10); A(0, 99, 0, 21, 2.6, '#ffc83d', 0, [PI / 2, 0, 0]); },
    bonnet(k) { V([[92, 24, 24], [103, 20, 20], [111, 0, 0]], k || '#2f9e8f', 3); A(0, 93, 0, 22, 5, '#fff3dc', 3, [PI / 2, 0, 0]); B(0, 114, 0, 7, 7, 7, '#fff3dc', 3); },
    toque() { C(0, 102, 0, 19, 19, 16, '#fff'); for (let i = 0; i < 6; i++) B(Math.sin(i * 1.047) * 12, 115, Math.cos(i * 1.047) * 12, 11, 9, 11, '#fff', 0, undefined, 8); B(0, 119, 0, 12, 8, 12, '#fff'); },
    plume(k) { A(0, 95, 0, 22, 3.4, '#c94f3d', 0, [PI / 2, 0, 0]); for (const s of [-1, 1]) B(s * 6, 114, -18, 5, 18, 2, k || '#fff3dc', 3, [-0.3, 0, s * -0.25]); },
    coiffe(k) { A(0, 95, 0, 22, 3.6, '#ffc83d', 0, [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = -PI / 2 + i * PI / 8; B(Math.sin(a) * 25, 96 + Math.cos(a) * 24, -8, 5, 15, 2, i % 2 ? '#fff3dc' : k || '#e8384f', 3, [0, 0, -a]); } },
    police(k) { k = k || '#2b4a86'; V([[92, 23, 23], [98, 24, 24], [106, 29, 28], [111, 22, 22], [112, 0, 0]], k); B(0, 93, 24, 16, 2, 10, OEIL); E(0, 103, 26, 5, '#ffc83d'); },
    bandana(k) { k = k || '#e8384f'; V([[90, 24, 24], [101, 20.5, 20.5], [108, 0, 0]], k); for (const s of [-1, 1]) D(s * 3, 91, -22, [s * 0.7, -0.6, -0.7], 16, 5, k, 0, 5, 0.5); for (const a of [-0.7, 0, 0.7]) B(Math.sin(a) * 23, 96, Math.cos(a) * 23, 2.4, 2.4, 2.4, '#fff', 0, undefined, 6); },
    tricorne(k) { k = k || '#39304f'; V([[95, 25, 25], [108, 17, 17], [112, 0, 0]], k); for (let i = 0; i < 3; i++) { const a = PI + i * 2.094; B(Math.sin(a) * 23, 102, Math.cos(a) * 23, 27, 9, 3, k, 0, [0.25 * Math.cos(a), a, 0]); } B(0, 105, 27, 5, 5, 2, '#fff', 0, undefined, 7); },
    bulle() { A(0, 60, 0, 24, 3.4, '#dfe6ee', 0, [PI / 2, 0, 0]); A(0, 84, 0, 33, 1.6, '#dff6ff', 0, [0, 0.3, 0], 20); T([[0, 116, 0], [0, 126, 0]], 1.8, '#8d99a6'); B(0, 128, 0, 4, 4, 4, '#e8384f', 0, undefined, 7); },
    chantier(k) { k = k || '#ffb01f'; V([[92, 25, 25], [104, 20, 20], [111, 0, 0]], k); C(0, 92, 4, 30, 30, 3, k, 0, undefined, 16); B(0, 104, 0, 4, 9, 24, k); },
    beret(k) { B(-5, 103, 0, 28, 8, 26, k || '#c2334b', 0, [0, 0, 0.14], 12); T([[-5, 110, 0], [-3, 115, 0]], 1.6, k || '#c2334b'); },
    melon(k) { k = k || '#39304f'; C(0, 96, 0, 29, 29, 3, k, 0, undefined, 16); V([[97, 20.5, 20.5], [108, 18, 18], [115, 0, 0]], k); A(0, 99, 0, 20.5, 2, '#8a1f3a', 0, [PI / 2, 0, 0]); },
    sombrero(k) { k = k || '#ffb01f'; V([[104, 50, 50], [98, 42, 42], [96, 20, 20], [120, 9, 9], [123, 0, 0]], k, 4, 18); A(0, 104, 0, 49, 2.6, '#e8384f', 0, [PI / 2, 0, 0], 20); A(0, 100, 0, 19, 2.4, '#e8384f', 0, [PI / 2, 0, 0]); },
    fleurs(k) { for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, x = Math.sin(a) * 20, z = Math.cos(a) * 20; B(x, 99, z, 6.5, 5, 6.5, ['#ff7fa8', '#fff', k || '#ffc83d'][i % 3], 0, undefined, 7); B(x * 1.1, 101, z * 1.1, 2.6, 2.6, 2.6, '#d9822b', 0, undefined, 6); } },
    bandeau(k) { A(0, 94, 0, 22.5, 3.2, k || '#e8384f', 0, [PI / 2, 0, 0]); },
    hennin(k) { T([[0, 98, -2], [0, 118, -10], [0, 142, -20]], [19, 10, 1], k || '#ff7fa8', 0, 10); T([[0, 142, -20], [4, 124, -38], [0, 92, -36]], [1, 4, 6], '#fff', 0, 5); },
    marin(k) { C(0, 103, 0, 20, 19, 11, '#fff'); A(0, 98, 0, 20, 3.2, k || '#3a7bd5', 0, [PI / 2, 0, 0]); B(0, 110, 0, 4.5, 4.5, 4.5, '#e8384f', 0, undefined, 7); },
    masque(k) { k = k || '#ffb01f'; X(0, 89, 20, 36, 20, 12, k); X(0, 89, 26, 29, 13, 3, '#8fdcff'); T([[-27, 74, 6], [-30, 96, 0], [-28, 116, -4]], 2.6, k); yeux(0, 89, 25, 5.5); },
    antenne(k) { for (const s of [-1, 1]) { T([[s * 7, 102, 0], [s * 10, 112, 1], [s * 15, 120, 0]], 1.6, '#8d7bd6'); B(s * 15, 122, 0, 5, 5, 5, k || '#ffc83d', 0, undefined, 8); } },
    corne() { for (const s of [-1, 1]) T([[s * 12, 99, 4], [s * 19, 109, 5], [s * 15, 119, 7]], [5, 3.6, 0.6], '#e8384f', 6); },
  };
  const touffes = (c, l, r = 6, lon = 16) => { for (const [x, y, z, d] of l) D(x, y, z, d, lon, r, c, 3, 5, 0.7); };
  const calotte = (c, y0 = 88) => V([[y0, 23, 21, -3], [y0 + 7, 22.5, 21, -2], [101, 18, 18, -1], [107, 0, 0, 0]], c, 3);
  const CHEVEUX = {
    court(k) { calotte(k, 87); touffes(k, [[-10, 100, 13, [-0.4, 0.5, 1]], [0, 102, 14, [0.2, 0.5, 1]], [10, 100, 13, [0.6, 0.4, 0.9]]], 6, 12); B(0, 84, -10, 23.5, 16, 15, k, 3); },
    tas(k) { calotte(k, 85); B(0, 82, -11, 24, 20, 15, k, 3); const l = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt(i / 13); l.push([Math.sin(a) * q * 20, 96 + (1 - q) * 9, Math.cos(a) * q * 17 - 3, [Math.sin(a) * q, 1.1 - q * 0.9, Math.cos(a) * q * 0.8 - 0.1]]); } touffes(k, l, 7, 19); },
    long(k) { calotte(k, 86); B(0, 74, -12, 25, 30, 14, k, 3); for (const s of [-1, 1]) T([[s * 18, 98, 6], [s * 26, 78, 4], [s * 24, 50, 2]], [6, 7.5, 3], k, 3); },
    afro(k) { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / 12); B(Math.sin(a) * q * 25, 101 - q * 10, Math.cos(a) * q * 20 - 8, 12, 12, 12, k, 3, undefined, 7); } B(0, 92, -9, 27, 22, 20, k, 3); },
    chignon(k) { CHEVEUX.court(k); B(0, 114, -6, 11, 10, 11, k, 3); },
    crete(k) { for (let i = 0; i < 6; i++) D(0, 98 - Math.abs(i - 2) * 2, 15 - i * 7, [0, 1, 0.5 - i * 0.28], 25, 8, k, 3, 5, 1.2); },
    couettes(k) { CHEVEUX.court(k); for (const s of [-1, 1]) { B(s * 30, 84, -4, 9, 14, 9, k, 3, [0, 0, s * 0.3]); B(s * 25, 93, -4, 4, 4, 4, '#e8384f', 0, undefined, 6); } },
    carre(k) { calotte(k, 86); B(0, 78, -10, 25, 22, 16, k, 3); for (const s of [-1, 1]) B(s * 23, 78, 3, 5.5, 18, 10, k, 3); touffes(k, [[-8, 101, 14, [0, -0.1, 1]], [0, 102, 14, [0, 0, 1]], [8, 101, 14, [0, -0.1, 1]]], 6, 11); },
    couronne(k) { for (let i = 0; i < 9; i++) { const a = PI * 0.4 + i * PI * 1.2 / 8; B(Math.sin(a) * 22, 82, Math.cos(a) * 20, 6, 8, 6, k, 3, undefined, 6); } },
  };
  /* Objets tenus : dessinés autour de la main, à l'origine. */
  const OBJETS = {
    massue() { T([[0, -8, 0], [0, 16, 4], [0, 40, 9]], [3.4, 6, 11], '#a5622f', 4); for (let i = 0; i < 6; i++) D(Math.sin(i * 1.05) * 8, 30 + (i % 2) * 8, 7 + Math.cos(i * 1.05) * 8, [Math.sin(i * 1.05), 0.1, Math.cos(i * 1.05)], 7, 2.6, '#fff3d2'); },
    lance() { T([[0, -24, 0], [0, 62, 0]], 2.4, '#a5622f', 4); D(0, 60, 0, [0, 1, 0], 22, 6, '#c3d0d8', 5, 5, 0.4); A(0, 58, 0, 3, 1.5, '#d9812f', 0, [PI / 2, 0, 0], 8); },
    epee() { X(0, 32, 0, 7, 46, 2.4, '#dfe8f0', 5); D(0, 54, 0, [0, 1, 0], 10, 4.6, '#dfe8f0', 5, 4, 0.4); X(0, 9, 0, 22, 4, 5, '#ffc83d'); },
    balai() { T([[0, 46, 0], [0, -16, 0]], 2.2, '#a5622f', 4); N(0, -20, 0, 11, 24, '#f2c661', 3); },
    fourche() { T([[0, -24, 0], [0, 40, 0]], 2.2, '#a5622f', 4); T([[-9, 60, 0], [-9, 42, 0], [9, 42, 0], [9, 60, 0]], 1.5, '#8d99a6'); T([[0, 40, 0], [0, 62, 0]], 1.5, '#8d99a6'); },
    trident() { T([[0, -24, 0], [0, 42, 0]], 2.4, '#ffc83d'); for (const s of [-1, 0, 1]) { T([[0, 40, 0], [s * 11, 46, 0], [s * 11, 60, 0]], 2, '#ffc83d'); D(s * 11, 58, 0, [0, 1, 0], 9, 3.6, '#ffc83d', 0); } },
    luth() { B(8, 6, 10, 13, 16, 6, '#d98b45', 4, [0, 0, 0.8]); B(8, 6, 15, 4, 4, 2, OEIL, 0, undefined, 7); T([[-2, 14, 11], [-26, 34, 11]], 2.4, '#7c4522', 4); },
    tambour() { C(8, 2, 14, 14, 13, 18, '#c94f3d'); C(8, 11.5, 14, 14, 14, 2.4, '#fff3dc', 2); C(8, -6, 14, 14, 14, 2.4, '#fff3dc'); },
    flute() { T([[10, 34, 16], [0, 2, 8]], 2.2, '#e0a75b', 4); },
    parapluie(k) { T([[0, -4, 0], [0, 62, 0]], 1.6, '#6b4a2f', 4); V([[58, 37, 37], [66, 32, 32], [76, 16, 16], [80, 0, 0]], k || '#e8384f', 0, 12); },
    seau(k) { C(0, -12, 0, 11, 8, 20, k || '#8d99a6'); T([[-10, -2, 0], [0, 8, 0], [10, -2, 0]], 1.2, '#dfe8f0'); },
    sac(k) { B(0, -14, 0, 12, 13, 8, k || '#d98b45'); T([[-6, -4, 0], [0, 8, 0], [6, -4, 0]], 1.6, fonce(k || '#d98b45')); },
    livre(k) { X(0, 6, 6, 22, 26, 6, k || '#7a4bb5'); X(1, 6, 6, 21, 23, 3.4, '#fff3dc'); },
    glace(k) { N(0, 4, 0, 7, 20, '#f2c661', 4, [PI, 0, 0]); B(0, 17, 0, 9, 9, 9, k || '#ff9fc0'); },
    ballon(k) { T([[0, 0, 0], [3, 30, 0], [4, 56, 0]], 0.7, '#fff', 0, 4); B(4, 74, 0, 16, 19, 16, k || '#e8384f'); },
    canne() { T([[0, -26, 0], [0, 22, 0], [4, 30, 4]], 2.4, '#8a5a34', 4); B(5, 32, 5, 4.4, 4.4, 4.4, '#ffc83d', 0, undefined, 7); },
    faucon() { B(0, 18, 0, 8, 13, 8, '#8a5a3a', 3); B(0, 32, 2, 7.5, 7.5, 7.5, '#8a5a3a', 3); D(0, 31, 8, [0, -0.3, 1], 8, 3, '#F2A93B', 6); yeux(0, 34, 7, 3); },
    peche() { T([[0, -10, 0], [0, 30, 20], [0, 58, 46]], [2.4, 1.8, 0.8], '#a5622f', 4); T([[0, 58, 46], [0, 20, 48]], 0.5, '#fff', 0, 4); B(0, 18, 48, 3, 4, 3, '#e8384f', 0, undefined, 6); },
    appareil() { X(4, 6, 10, 24, 16, 9, '#4b4660'); C(4, 6, 17, 6, 6, 8, '#8fdcff', 0, [PI / 2, 0, 0]); X(-2, 16, 10, 7, 5, 6, '#e8384f'); },
    torche() { T([[0, -8, 0], [0, 16, 0]], [2.4, 4], '#8a5a34', 4); for (const [x, h, c] of [[0, 30, '#ff7a1f'], [2, 20, '#ffd34a']]) N(x, 14 + h / 2, x * 2, h * 0.3, h, c); },
    bouclier(k) { B(-6, 2, 8, 17, 21, 4.5, k || '#3a7bd5', 0, undefined, 12); B(-6, 2, 12, 5, 5, 3, '#ffc83d', 0, undefined, 8); X(-6, 2, 11, 4, 34, 3, '#ffc83d'); },
    pelle(k) { T([[0, 34, 0], [0, -12, 0]], 2.2, '#a5622f', 4); B(0, -20, 0, 9, 13, 3, k || '#8d99a6', 5); },
    mallette(k) { X(0, -16, 0, 9, 20, 30, k || '#6b3f22'); T([[0, -7, -5], [0, 0, 0], [0, -7, 5]], 1.6, OEIL); },
    telephone() { X(2, 8, 8, 11, 20, 3, '#39304f'); X(2, 9, 6, 8, 14, 2, '#8fdcff'); },
    lasso() { A(6, 46, 4, 18, 1.8, '#e0b878', 4, [PI / 2.4, 0, 0], 16); T([[0, 0, 0], [-4, 26, 2], [-8, 44, 4]], 1.6, '#e0b878', 4); },
    arc() { T([[0, 36, -6], [0, 22, 12], [0, -10, 12], [0, -28, -6]], [1.2, 2.6, 2.6, 1.2], '#a5622f', 4); T([[0, 36, -6], [0, -28, -6]], 0.6, '#fff', 0, 4); },
    baguette() { B(0, 12, 0, 6, 28, 6, '#e0a04c', 4, [0, 0, 0.2]); },
    clef() { T([[0, -6, 0], [0, 24, 0]], 2.8, '#8d99a6'); A(0, 31, 0, 7, 3, '#8d99a6', 0, [0, 0, 0], 10); },
    cafe() { C(0, 8, 8, 8, 6, 19, '#fff'); C(0, 8, 8, 8.2, 7.4, 8, '#8a5a34'); },
    bouee(k) { A(-10, 0, 4, 17, 6.5, k || '#e8384f', 0, [0, PI / 2 - 0.4, 0], 16); },
    bolide(k) { X(0, 6, 12, 7, 8, 24, k || '#6be0ff'); X(0, -1, 4, 5, 13, 6, '#8d99a6'); B(0, 6, 26, 4.6, 4.6, 4.6, '#ff4f8b', 0, undefined, 7); },
    lanterne() { C(0, -14, 0, 8, 9, 17, '#ffe46b'); C(0, -4, 0, 5, 10, 5, '#4b4660'); C(0, -24, 0, 10, 10, 3, '#4b4660'); },
    marteau() { T([[0, -8, 0], [0, 32, 0]], 2.6, '#a5622f', 4); X(0, 36, 0, 13, 14, 28, '#8d99a6', 5); },
    poulet() { T([[0, 0, 0], [0, 12, 2]], 2.4, '#fff3d2', 6); B(0, 24, 4, 11, 14, 11, '#c9762f', 2); },
    assiette() { C(0, 16, 6, 21, 15, 3, '#fff', 0, undefined, 16); V([[17, 14, 14], [26, 9, 9], [30, 0, 0]], '#dfe8f0', 5, 12, [0, 0, 6]); T([[0, 0, 0], [0, 14, 4]], 2, '#fff'); },
    pancarte(k) { T([[0, -14, 0], [0, 42, 0]], 2.4, '#a5622f', 4); X(0, 56, 0, 44, 30, 4, k || '#fff'); X(0, 61, 2.6, 28, 4, 1, '#e8384f'); X(-3, 52, 2.6, 20, 4, 1, '#e8384f'); },
    planche(k) { B(-12, 22, -4, 13, 54, 4, k || '#38c6d9', 0, [0, 0.5, 0.06], 12); B(-12, 22, -4, 3, 50, 5, '#fff', 0, [0, 0.5, 0.06]); },
    fanion(k) { T([[0, -24, 0], [0, 58, 0]], 1.8, '#a5622f', 4); D(2, 46, 0, [1, -0.05, 0], 36, 12, k || '#e8384f', 0, 4, 0.25); },
  };

  /* ---------- Humains : torse en triangle, bras fins, grosses mains, jambes de poulet, tête énorme ---------- */
  const TETES = {
    crane() { B(0, 84, 0, 22, 20, 21, '#fff3d2', 6, undefined, 12); X(0, 65, 9, 22, 12, 18, '#fff3d2', 6); for (const s of [-1, 1]) { B(s * 8.5, 84, 17, 7, 8, 5, OEIL); B(s * 8, 85, 21, 2.2, 2.2, 2, '#fff', 0, undefined, 6); } N(0, 75, 20, 3, 6, OEIL); for (const x of [-7, -2.4, 2.4, 7]) X(x, 65, 18.5, 3.4, 8, 2, '#fff'); },
    citrouille() { for (let i = 0; i < 8; i++) { const a = i * PI / 4; B(Math.sin(a) * 11, 82, Math.cos(a) * 11, 13, 21, 13, i % 2 ? '#f07f1f' : '#ff9a2e', 0, undefined, 8); } T([[0, 101, 0], [2, 108, 0], [7, 113, 0]], [4, 3, 2], '#4d8b3a', 4); for (const s of [-1, 1]) N(s * 9, 87, 22, 5.5, 9, OEIL, 0, [0, 0, 0], 3); X(0, 73, 22, 24, 5, 4, OEIL); for (const x of [-7, 1, 8]) X(x, 75, 23, 3.6, 4, 4, '#ffd34a'); },
    robot(o) { const k = o.peau || '#c5d0dc'; X(0, 82, 0, 46, 40, 40, k, 5); X(0, 87, 20, 38, 19, 4, '#2d2450'); for (const s of [-1, 1]) { B(s * 9, 87, 22, 6, 6, 4, o.led || '#e8f8ff', 0, undefined, 8); B(s * 8, 87, 25.5, 2.2, 2.6, 2, OEIL, 0, undefined, 6); C(s * 25, 84, 0, 5, 5, 6, '#8d99a6', 0, [0, 0, PI / 2]); } for (const x of [-9, -3, 3, 9]) X(x, 69, 20.5, 4.4, 6, 2, '#fff'); T([[0, 102, 0], [0, 114, 0]], 1.6, '#8d99a6'); B(0, 117, 0, 5, 5, 5, o.led || '#e8384f', 0, undefined, 8); },
    alien(o) { V([[60, 0, 0], [64, 11, 11], [78, 20, 18], [94, 26, 23], [106, 18, 16], [111, 0, 0]], o.peau, 2); if (o.oeil1) { B(0, 88, 17, 13, 14, 11, '#fffdf5'); B(0, 88, 27, 5, 6, 3, OEIL, 0, undefined, 8); } else for (const s of [-1, 1]) { B(s * 11, 88, 17, 8, 11, 6, OEIL, 0, [0, 0, s * -0.4]); B(s * 9, 92, 22, 2.2, 2.8, 1.6, '#fff', 0, undefined, 6); } B(0, 70, 14, 6, 2, 3, OEIL, 0, undefined, 7); },
    loup(o) { const k = o.peau; B(0, 84, 0, 23, 21, 21, k, 3, undefined, 12); B(0, 76, 24, 11, 8.5, 15, o.museau || k, 3); B(0, 80, 38, 5, 4.4, 4, OEIL, 0, undefined, 7); for (const s of [-1, 1]) { D(s * 13, 98, -2, [s * 0.4, 1, 0], 20, 8, k, 3, 5, 0.6); D(s * 6, 72, 31, [0, -1, 0], 8, 2.4, '#fff', 0, 5); D(s * 20, 76, 0, [s, -0.6, 0], 14, 7, k, 3); } yeux(0, 90, 15, 7); },
    singe(o) { const m = o.museau || '#e8b98c'; B(0, 84, 0, 22, 21, 20, o.peau, 3, undefined, 12); for (const s of [-1, 1]) { B(s * 24, 84, 0, 7, 9, 4, m, 2); B(s * 7, 88, 13, 9, 9, 7, m, 2); } B(0, 74, 15, 15, 11, 10, m, 2); B(0, 80, 25, 3.4, 2.4, 2, OEIL, 0, undefined, 6); T([[-9, 72, 22], [0, 69, 25], [9, 72, 22]], 1.2, OEIL); yeux(0, 89, 16, 6.4); },
    momie() { B(0, 83, 0, 23, 22, 21, '#f0e6cc', 0, undefined, 12); for (const [y, r, q] of [[100, 13, 0.1], [94, 19, -0.12], [76, 22.5, 0.12], [69, 19.5, -0.08], [64, 14, 0.1]]) A(0, y, 0, r, 2.4, '#d8ccac', 0, [PI / 2 + q, q, 0]); X(0, 85, 17, 34, 13, 8, OEIL); yeux(0, 85, 18, 6, 7, 0, '#ffe46b'); T([[-20, 78, -8], [-32, 70, -10], [-34, 56, -8]], 2.4, '#f0e6cc'); },
    epouvantail() { B(0, 82, 0, 22, 21, 20, '#e8c987', 4, undefined, 12); yeux(0, 88, 15, 6.6); N(0, 80, 24, 4, 14, '#f07f1f', 0, [PI / 2, 0, 0]); T([[-11, 71, 16], [0, 67, 20], [11, 71, 16]], 1.4, OEIL); for (const x of [-8, -3, 3, 8]) X(x, 69, 19, 1.4, 7, 2, OEIL); for (let i = 0; i < 8; i++) D(Math.sin(i * 0.785) * 12, 61, Math.cos(i * 0.785) * 12, [Math.sin(i * 0.785), -0.5, Math.cos(i * 0.785)], 13, 3, '#f2c661', 3, 4); },
    scaphandre(o) { const k = o.peau || '#d9903d'; B(0, 84, 0, 27, 27, 27, k, 5, undefined, 14); A(0, 84, 20, 15, 3.6, fonce(k), 0); B(0, 84, 17, 14, 14, 9, '#bfeaff', 0); yeux(0, 85, 21, 6.4); for (const s of [-1, 1]) A(s * 25, 84, 0, 7, 2.6, fonce(k), 0, [0, PI / 2, 0], 10); T([[0, 109, 0], [0, 118, -6], [0, 112, -26]], 3.6, '#e8384f'); A(0, 62, 0, 20, 4, fonce(k), 0, [PI / 2, 0, 0]); },
    astro(o) { B(0, 84, 0, 27, 27, 26, o.casque || '#fff', 0, undefined, 14); B(0, 85, 11, 21, 18, 17, o.visiere || '#ffb01f', 0, undefined, 12); yeux(0, 87, 25, 6); B(-9, 96, 22, 5, 2.4, 3, '#fff', 0, [0, 0, 0.4], 7); A(0, 62, 0, 18, 3.6, '#c5d0dc', 0, [PI / 2, 0, 0]); },
    boite() { X(0, 82, 0, 44, 42, 40, '#d3a062', 4); X(0, 98, 0, 45, 4, 41, '#b07f43'); yeux(0, 86, 19, 7); X(0, 71, 20, 15, 3, 2, OEIL); },
  };
  const large_ = new Set(['paille', 'cowboy', 'casquette', 'sorcier', 'police', 'chantier', 'melon', 'sombrero', 'hautdeforme', 'casque', 'bonnet', 'tricorne', 'viking']); // portés en arrière, pour laisser voir les yeux
  function humain(o) {
    const g = o.gros ? 6 : 0, peau = o.peau || '#f3bd94', haut = o.haut || '#3a7bd5', bas = o.bas || '#4b4660', manche = o.manche || haut, jambe = o.jambe || bas, pied = o.pied || '#5a3a30', nez = o.nezCol || '#' + new THREE.Color(peau).lerp(new THREE.Color('#e0553a'), new THREE.Color(peau).r < 0.3 ? 0.14 : 0.38).getHexString();
    const bete = o.manche || o.haut === peau ? 2 : 0, poilu = ['Grand singe', 'Chimpanzé', 'Orang-outan', 'Costaud velu', 'Loup-garou'].includes(o.nom) ? 3 : 0, prehisto = o.sauvage;
    // Demi-largeur et demi-profondeur du torse selon la hauteur : sert aussi à poser les motifs dessus.
    const prof = o.robe ? [[7, 25 + g, 20 + g], [30, 19 + g, 15 + g], [50, 21 + g, 13 + g * 0.7], [59, 17 + g, 10], [64, 5, 5]] : [[20, 6, 6], [25, 14 + g, 11 + g], [36, 16 + g * 1.4, 12.5 + g * 1.4], [50, 21 + g, 13 + g * 0.8], [59, 17 + g, 10], [64, 5, 5]];
    const rayon = (y) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < y) i++; const [a, b] = [prof[i], prof[i + 1]], t = K.borne((y - a[0]) / (b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    const sur = (y, a, d = 0) => { const [w, p] = rayon(y); return [Math.sin(a) * (w + d), y, Math.cos(a) * (p + d)]; };
    const tranche = (y0, y1, c, d = 0.5, genre = 0) => { const l = []; for (const y of [...new Set([y0, ...prof.map((q) => q[0]).filter((q) => q > y0 && q < y1), y1])]) { const [w, p] = rayon(y); l.push([y, w + d, p + d]); } V(l, c, genre); };
    const tache = (y, a, r, c, e = 0.8) => { const [x, , z] = sur(y, a, 0); B(x, y, z, r, r * e, 2.2, c, 0, [0, Math.atan2(x, z), 0], 7); };
    const corps = capture(() => {
      const genre = poilu || bete || (prehisto ? 3 : 0);
      if (o.robe || o.combi || o.flotte) V([[prof[0][0] - 1, 0, 0], ...prof, [66, 0, 0]], haut, genre);
      else { V([[19, 0, 0], ...prof.filter((q) => q[0] <= 25), [33, ...rayon(33)]], bas); V([[31, ...rayon(33).map((v) => v + 0.8)], ...prof.filter((q) => q[0] > 33), [66, 0, 0]], haut, genre); }
      if (prehisto) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, [x, , z] = sur(9, a); D(x, 12, z, [Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3], 13, 7, haut, 3, 4, 0.4); }
      const m = o.motifCol || '#fff', y0 = o.robe ? 8 : 34;
      if (o.motif === 'raies') for (let y = y0 + 2; y < 58; y += 10) tranche(y, y + 4.6, m, 0.8);
      if (o.motif === 'pois') for (let i = 0; i < 16; i++) tache(y0 + 4 + (i * 7) % (54 - y0), i * 2.4, 3.2, m, 1);
      if (o.motif === 'taches') for (let i = 0; i < 11; i++) tache(y0 + 6 + (i * 11) % (50 - y0), i * 2.4 + 0.4, 5.4, m, 0.7);
      if (o.motif === 'bretelles') { for (const s of [-1, 1]) { T([sur(33, s * 0.55, 1), sur(48, s * 0.5, 1.4), sur(60, s * 0.55, 1.6), [s * 9, 63, 0], sur(50, PI - s * 0.5, 1.4), sur(33, PI - s * 0.5, 1)], 2.2, bas); tache(39, s * 0.5, 2.4, '#ffc83d', 1); } B(0, 40, rayon(40)[1] - 1, 11, 8, 3, bas); }
      if (o.motif === 'tablier') { const [, p] = rayon(30), [, q] = rayon(48); B(0, 50, q - 1.5, 10, 8, 3.4, m); B(0, 28, p - 3.5, 15 + g, 20, 6, m); }
      if (o.motif === 'cravate') { B(0, 52, rayon(52)[1] - 2, 8, 9, 3.4, '#fff'); D(0, 56, rayon(50)[1] + 1.6, [0, -1, 0.05], 20, 3.6, m, 0, 5, 0.5); }
      if (o.motif === 'croix') { X(0, 46, rayon(46)[1] + 0.4, 6, 22, 3, m); X(0, 49, rayon(49)[1] + 0.4, 20, 6, 3, m); }
      if (o.motif === 'ventre') B(0, 40, rayon(40)[1] - 5, 13 + g, 18, 8, m, 2);
      if (o.motif === 'os') { for (const y of [40, 47, 54]) T([sur(y, -0.9, 0.6), sur(y - 2, 0, 1), sur(y, 0.9, 0.6)], 2, m, 6); T([[0, 34, rayon(34)[1] + 1], [0, 58, rayon(58)[1] + 1.5]], 2, m, 6); }
      if (o.motif === 'boutons') for (const y of [36, 44, 52]) B(0, y, rayon(y)[1] + 0.4, 2.6, 2.6, 1.8, m, 0, undefined, 7);
      if (o.motif === 'ecran') { X(0, 47, rayon(47)[1], 20, 13, 5, m); for (const s of [-1, 1]) B(s * 5, 36, rayon(36)[1] + 0.6, 2.4, 2.4, 1.8, s < 0 ? '#e8384f' : '#ffc83d', 0, undefined, 6); }
      if (o.motif === 'bandes') for (let y = y0 - 8; y < 60; y += 7) { if (y < 22 && !o.robe) continue; const [w, p] = rayon(y); ajoute(K.M(new THREE.TorusGeometry(1, 0.09, 4, 14), '#d8ccac', [0, y, 0], [PI / 2 + (y % 2 ? 0.12 : -0.1), 0, 0], [w, p, 18], 0)); }
      if (o.motif === 'plastron') { B(0, 50, rayon(50)[1] - 3, 9, 11, 5, '#f4f6fa'); for (const s of [-1, 1]) D(0, 58, rayon(58)[1] + 2, [s, 0, 0], 8, 3.6, OEIL, 0, 4, 0.5); }
      if (o.motif === 'ceinture') { tranche(31, 37, m === '#fff' ? '#5a3422' : m, 1.6); X(0, 34, rayon(34)[1] + 2, 9, 8, 2.4, '#ffc83d'); }
      if (o.cape) { V([[8, 30 + g, 9, -13], [36, 25 + g, 8, -11], [59, 19 + g, 9, -4], [65, 9, 9, -2]], o.cape); T([[-15, 59, 9], [0, 56, 13], [15, 59, 9]], 1.8, '#ffc83d'); }
      if (o.dos === 'bouteille') for (const s of [-1, 1]) B(s * 8, 42, -19, 7, 18, 7, '#ffc83d', 5);
      if (o.dos === 'sac') { X(0, 44, -19 - g, 28, 32, 14, o.dosCol || '#2f9e8f'); for (const s of [-1, 1]) T([sur(58, PI - s * 0.6, 1), [s * 12, 63, 0], sur(48, s * 0.8, 1.2), sur(34, s * 1.1, 1.2)], 1.8, fonce(o.dosCol || '#2f9e8f')); }
      if (o.queue) T([[0, 24, -11], [0, 20, -28], [0, 38, -38]], [4.5, 5, 2], o.queue, 3);
      if (o.sirene) { T([[0, 30, 0], [0, 12, -2], [0, 7, -22], [0, 14, -42]], [16, 12, 9, 4], o.sirene, 2, 9); for (const s of [-1, 1]) B(s * 11, 20, -50, 12, 3, 14, o.sirene, 2, [0.5, s * 0.6, 0]); }
      // Tête énorme, nez géant, dents en vrac.
      if (o.tete) TETES[o.tete](o); else {
        B(0, 83, 0, 22, 21.5, 20.5, peau, 2, undefined, 13); for (const s of [-1, 1]) B(s * 21.5, 81, -1, 4, 6.4, 4.6, peau, 2, [0, s * 0.4, 0], 7);
        if (!o.becPeste) { const r = 5.4 + (o.nez || 5) * 0.62; B(0, 78, 23, r, r * 1.08, r * 1.25, nez, 2, undefined, 9); }
        if (!o.cacheoeil) { if (o.chapeau !== 'masque') yeux(0, 90, 16.5, 7.2); } else { yeux(0, 90, 16.5, 7.2); B(7, 90, 21, 7.8, 8, 5, OEIL); T([[-20, 97, 6], [0, 99, 20], [21, 94, 4]], 1.4, OEIL); }
        if (o.barbe) { V([[58 - (o.longue ? 20 : 2), 3, 3, 15], [62 - (o.longue ? 10 : 0), 11, 7, 13], [70, 18, 10, 9], [78, 21, 9, 6]], o.barbe, 3); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.33; D(Math.sin(a) * 19, 69, Math.cos(a) * 11 + 9, [Math.sin(a) * 0.5, -1, 0.25], (o.longue ? 28 : 15) - Math.abs(i - 3) * 2.4, 6, o.barbe, 3, 5, 0.7); } }
        if (o.becPeste) { T([[0, 80, 16], [0, 79, 36], [0, 66, 54]], [11, 7, 1], '#e8d8b0', 2, 8); }
        else if (o.moustache) for (const s of [-1, 1]) T([[0, 71, 24], [s * 9, 70, 24], [s * 19, 74, 17]], [3.4, 4, 0.8], o.moustache, 3);
        if (!o.barbe || !o.longue) { B(0, 67, 16, 9, 3.6, 4.4, '#5a1f1c'); for (const [x, h] of o.crocs ? [[-5, 8], [5, 8]] : [[-4, 5], [1.4, 4], [5.4, 5.6]]) X(x, 69 - h / 2, 20.4, 3.6, h, 2, '#fff8e2'); }
        if (o.cheveux) CHEVEUX[o.cheveux](o.poil || '#4a2f22');
        if (!o.lunettes && !o.becPeste && !['heaume', 'casque', 'bandana', 'casquette', 'bandeau', 'bonnet', 'bouffon', 'masque', 'police', 'chantier', 'toque', 'coiffe', 'plume', 'fleurs', 'marin'].includes(o.chapeau)) sourcils(100, 18, o.poil || '#4a2f22', 8, o.monosourcil);
        if (o.lunettes) { const noir = /^#1/.test(o.lunettes) || o.lunettes === TRAIT, k = noir ? OEIL : o.lunettes.startsWith('#') ? o.lunettes : OEIL; for (const s of [-1, 1]) { if (noir) B(s * 8, 90, 22, 8, 7, 4, OEIL); else A(s * 7.6, 90, 23, 8, 1.6, k, 0, undefined, 12); T([[s * 15, 91, 20], [s * 22, 90, 0]], 1.3, k, 0, 4); } }
      }
      if (o.echarpe) { A(0, 63, 1, 15, 5.4, o.echarpe, 3, [PI / 2, 0, 0]); T([[-9, 62, 12], [-13, 50, 17], [-12, 40, 17]], [5, 5, 4], o.echarpe, 3); }
      if (o.chapeau) dans(() => CHAPEAUX[o.chapeau](o.chapeauCol), [0, (o.tete === 'robot' || o.tete === 'boite' ? 2 : 0) + (large_.has(o.chapeau) ? 4 : 0), large_.has(o.chapeau) ? 17 : 0], [large_.has(o.chapeau) ? -0.2 : 0, 0, 0]);
    });
    const jambes = [-1, 1].map((s) => (o.sirene ? [] : capture(() => { T([[s * 8, 27, 0], [s * 9, 15, 0], [s * 8.5, 5, 0]], [5.4 + g * 0.3, 3.8, 4], jambe, poilu || (jambe === peau ? 2 : 0)); B(s * 9, 4, 5, 6.6, 4.4, 10.5, pied, pied === peau ? 2 : 0, undefined, 8); if (prehisto || pied === peau) for (const d of [-3.6, 0, 3.6]) B(s * 9 + d, 3, 14, 2, 2, 2.4, pied === peau ? peau : '#8a5a40', 2, undefined, 5); })));
    if (prehisto) for (let i = 0; i < 2; i++) jambes[i] = capture(() => { const s = i ? 1 : -1; T([[s * 8, 22, 0], [s * 9, 14, 0], [s * 8.5, 5, 0]], [5, 3.6, 4], peau, 2); B(s * 9, 4, 5, 6.6, 4.2, 10, peau, 2, undefined, 8); for (const d of [-3.6, 0, 3.6]) B(s * 9 + d, 3, 14.5, 2.2, 2.2, 2.6, peau, 2, undefined, 5); });
    const e = 17 + g, bras = [-1, 1].map((s) => capture(() => {
      const nu = prehisto || manche === peau, main = o.gant || peau; B(s * e, 56, 0, 6.4, 6, 6.4, nu ? peau : manche, nu ? 2 : poilu, undefined, 8);
      T([[s * e, 56, 0], [s * (e + 11), 42, -3], [s * (e + 10), 29, 5]], [5, 3.6, 3.4], nu ? peau : manche, nu ? 2 : poilu);
      B(s * (e + 10), 25, 7, 6.6, 6.8, 6, main, o.gant ? 0 : 2, undefined, 8); for (const d of [-3, 0.6, 4]) B(s * (e + 10) + d, 20, 9, 2.1, 4, 2.3, main, o.gant ? 0 : 2, undefined, 5);
      if (s < 0 && o.objet) dans(() => OBJETS[o.objet](o.objetCol), [-(e + 10), 25, 9]);
    }));
    return { corps, ja: jambes[0], jb: jambes[1], ba: bras[0], bb: bras[1], hanche: 26, epaule: 56, haut: 106 };
  }

  /* ---------- Quatre pattes ---------- */
  function bete(o) {
    const { L = 62, H = 36, P: pt = 22, cou = 8, T: t = 18, M: m = 12, corps: k = '#b98a5a' } = o, G = o.motif === 'laine' || o.crin || o.criniere ? 3 : o.carapace || o.plaques || o.collerette || o.croco || o.pics || o.cornes === 'rhino' || o.trompe ? 2 : 3, ventre = o.ventre, ep = (o.ep || 11) * 0.52, yc = pt + H * 0.52, w = H * 0.5, demi = L * 0.52, zt = L / 2 + 7 + cou * 0.32, yt = pt + H - 2 + cou, qc = o.queueCol || k, pc = o.patte || k, sabot = o.sabot || fonce(pc, 0.45);
    // Point sur la peau du corps : u en longueur (-1 à 1), a autour (0 en haut).
    const sur = (u, a, d = 0) => { const r = Math.sqrt(Math.max(0, 1 - u * u * 0.86)); return [Math.sin(a) * (w * r + d), yc + Math.cos(a) * (H * 0.52 * r + d), u * demi]; };
    const tache = (u, a, r, c, e = 0.8) => { const [x, y, z] = sur(u, a, -0.6); ajoute(K.M(K.boule(1, 8, 5), c, [x, y, z], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - yc, z * 0.25).normalize()), [r, 2.2, r * e], 0)); };
    const corps = capture(() => {
      B(0, yc, 0, w, H * 0.52, demi, k, G, undefined, 14); B(0, yc + H * 0.06, L * 0.24, w * 0.96, H * 0.5, L * 0.3, k, G, undefined, 10);
      if (ventre && ventre !== k) B(0, yc - H * 0.17, 0, w * 0.88, H * 0.4, demi * 0.92, ventre, G, undefined, 11);
      if (o.motif === 'laine') for (let i = 0; i < 26; i++) { const u = -0.86 + (i * 0.37) % 1.72, a = i * 2.4; if (Math.cos(a) < -0.75) continue; const [x, y, z] = sur(u, a, -3); B(x, y, z, 9.5, 9, 9.5, i % 4 ? k : o.motifCol || k, 3, undefined, 6); }
      if (o.motif === 'taches') for (const [u, a, r] of [[-0.6, 0.9, 10], [0, 1.3, 11], [0.5, 0.8, 9], [-0.4, -1.1, 11], [0.25, -0.9, 10], [0.7, -1.5, 8], [-0.1, 0.1, 9]]) tache(u, a, r, o.motifCol || '#fff');
      if (o.motif === 'pois') for (let i = 0; i < 18; i++) tache(-0.8 + (i * 0.29) % 1.6, (i % 2 ? 1 : -1) * (0.3 + (i * 0.37) % 1.3), 3.8, o.motifCol || '#fff', 1);
      if (o.motif === 'raies') for (let i = 0; i < 6; i++) { const u = -0.75 + i * 0.3; for (const s of [-1, 1]) T([sur(u, 0, 0.2), sur(u + 0.03, s * 0.9, 0.3), sur(u, s * 1.75, -1)], [2.9, 2.5, 0.4], o.motifCol || OEIL, 0, 5); }
      if (o.selle) { B(0, yc + H * 0.4, -3, w * 0.8, H * 0.2, 14, o.selle); for (const s of [-1, 1]) B(s * w * 0.92, yc + 2, -3, 3, H * 0.34, 11, o.selle); T([[-6, yc + H * 0.62, 9], [6, yc + H * 0.62, 9]], 2.6, '#6b3f22', 4); }
      if (o.bosse) for (const z of o.bosse === 2 ? [-13, 13] : [0]) B(0, pt + H + 2, z, w * 0.62, 15, 11, k, G);
      if (o.pics) for (let i = 0; i < 7; i++) D(0, sur(-0.85 + i * 0.28, 0, -3)[1], (-0.85 + i * 0.28) * demi, [0, 1, -0.35], 15, 5, o.pics, 0, 5);
      if (o.plaques) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) D(s * 5, sur(-0.7 + i * 0.32, 0, -4)[1], (-0.7 + i * 0.32) * demi + s * 3, [s * 0.25, 1, 0], 25 - Math.abs(i - 2) * 4, 9, o.plaques, 5, 4, 0.35);
      if (o.carapace) { V([[pt + H * 0.36, w + 7, demi + 6], [pt + H * 0.7, w + 5, demi + 3], [pt + H * 1.05, w * 0.82, demi * 0.76], [pt + H * 1.3, w * 0.3, demi * 0.3], [pt + H * 1.33, 0, 0]], o.carapace, 5, 12); for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i === 8 ? 0 : 1; B(Math.sin(a) * w * 0.8 * q, pt + H * (q ? 0.98 : 1.3), Math.cos(a) * demi * 0.74 * q, 6.4, 4, 6.4, o.carapace2 || '#8ab85a', 5, [q * Math.cos(a) * 0.6, 0, -q * Math.sin(a) * 0.6], 7); } }
      const zq = -demi + 3, yq = yc + H * 0.18, Q = o.queue || 'fine';
      if (Q === 'fine') { T([[0, yq, zq], [3, yq + 2, zq - 16], [5, yq - 20, zq - 18]], [2.4, 1.8, 1.6], qc, G); B(5, yq - 23, zq - 18, 4, 7, 4, o.houppe || fonce(k, 0.5), 3, undefined, 6); }
      if (Q === 'touffe') T([[0, yq, zq + 3], [2, yq + 4, zq - 14], [4, yq + 14, zq - 28]], [5, 9, 1.4], qc, 3, 7);
      if (Q === 'boule') B(0, yq + 2, zq - 3, 8.5, 8.5, 8.5, qc, 3, undefined, 7);
      if (Q === 'longue') T([[0, yq, zq + 3], [3, yq - 4, zq - 18], [6, yq + 6, zq - 30], [3, yq + 24, zq - 32]], [4, 3.6, 3.4, 2.6], qc, G);
      if (Q === 'tire') T([[0, yq, zq + 2], [5, yq + 8, zq - 6], [-3, yq + 12, zq - 8], [2, yq + 17, zq - 12]], 2, qc, 2, 5);
      if (Q === 'grosse') T([[0, yc, zq + 14], [2, yc - H * 0.1, zq - 10], [6, 10, zq - 30], [10, 9, zq - 48]], [w * 0.8, w * 0.5, w * 0.26, 1], qc, G, 9);
      if (Q === 'crin') T([[0, yq + 5, zq + 3], [0, yq + 2, zq - 12], [2, yq - 30, zq - 15]], [4, 7, 2], qc, 3, 7);
      if (cou > 5) T([[0, yc + H * 0.12, L * 0.3], [0, (yc + yt) / 2 + 5, (L * 0.3 + zt) / 2 + 3], [0, yt, zt - 4]], [w * 0.7, (o.epCou || 17) * 0.62, (o.epCou || 17) * 0.52], k, G, 9);
      if (cou > 12 && o.motif) for (const f of [0.35, 0.6, 0.85]) for (const s of [-1, 1]) B(s * (o.epCou || 17) * 0.5, yc + (yt - yc) * f, L * 0.36 + (zt - L * 0.36) * f, 2.6, 5, 5, o.motifCol || '#fff', 0, undefined, 6);
      if (o.crin) for (let i = 0; i < 6; i++) { const f = i / 5; D(0, yc + H * 0.35 + (yt + t * 0.8 - yc - H * 0.35) * f, L * 0.24 + (zt - 6 - L * 0.24) * f, [0, 0.9, -0.8], 15, 7, o.crin, 3, 5); }
      if (o.criniere) for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2; B(Math.sin(a) * (t + 3), yt + Math.cos(a) * (t + 3), zt - 7, 9.5, 9.5, 8, i % 2 ? o.criniere : fonce(o.criniere, 0.85), 3, undefined, 7); }
      tete();
    });
    function tete() { dans(() => {
      const tc = o.teteCol || k, mus = o.museau || (ventre && ventre !== k ? ventre : o.teteCol ? tc : '#' + new THREE.Color(k).lerp(new THREE.Color('#fff0d8'), 0.35).getHexString()), O = o.oreilles || (o.plaques || o.collerette || cou > 40 ? 'non' : 'rondes'), oc = o.oreilleCol || k, r = t * 0.36 + 1.4;
      B(0, 0, 0, t, t * 0.98, t * 0.96, tc, G, undefined, 12);
      if (o.masque) for (const s of [-1, 1]) B(s * r * 1.05, 3, t * 0.66, r * 1.5, r * 1.6, r * 0.9, o.masque, 3);
      if (o.collerette) for (let i = 0; i < 9; i++) { const a = -PI * 0.68 + i * PI * 1.36 / 8; B(Math.sin(a) * (t + 5), Math.cos(a) * (t + 5), -7, 8.5, 10, 4, o.collerette, 2, [0, 0, -a], 7); }
      for (const s of [-1, 1]) {
        if (O === 'rondes') { B(s * t * 0.72, t * 0.78, -3, t * 0.38, t * 0.4, t * 0.2, oc, G, undefined, 8); B(s * t * 0.72, t * 0.78, 0, t * 0.22, t * 0.24, t * 0.12, mus, 0, undefined, 6); }
        if (O === 'pointues') D(s * t * 0.58, t * 0.66, -2, [s * 0.35, 1, 0], t * 0.95, t * 0.4, oc, G, 6, 0.5);
        if (O === 'longues') B(s * t * 0.42, t + 14, -4, 5.4, 18, 4, oc, G, [0.1, 0, s * -0.14], 8);
        if (O === 'cotes') B(s * (t + 5), t * 0.32, -4, 10.5, 5, 3.6, oc, G, [0, s * 0.3, s * 0.12], 8);
        if (O === 'elephant') B(s * (t + 9), 1, -7, 16, 22, 4, oc, 2, [0, s * 0.35, 0], 10);
        if (O === 'tombantes') B(s * (t * 0.92), -3, 0, 5, t * 0.85, t * 0.42, oc, 3, [0, 0, s * 0.2], 8);
        if (o.cornes === 'vache') T([[s * t * 0.55, t * 0.7, -2], [s * (t + 4), t + 1, -1], [s * (t + 3), t + 15, 1]], [4.2, 3.4, 0.6], '#fff3d2', 6);
        if (o.cornes === 'belier') T([[s * t * 0.5, t * 0.7, -2], [s * (t + 6), t * 0.7, -10], [s * (t + 10), -6, -6], [s * (t + 8), -5, 9]], [6, 6, 4.6, 1], '#e0c08a', 6, 7);
        if (o.cornes === 'chevre') T([[s * t * 0.36, t * 0.8, 0], [s * t * 0.5, t + 12, -4], [s * t * 0.8, t + 20, -14]], [3.6, 2.8, 0.6], '#d8b98a', 6);
        if (o.cornes === 'cerf') { T([[s * t * 0.4, t * 0.8, -2], [s * (t + 2), t + 13, -5], [s * (t + 4), t + 30, 0]], [2.6, 2.2, 0.8], '#a5622f', 4); T([[s * (t - 2), t + 9, -4], [s * (t + 12), t + 19, 2]], [2, 0.7], '#a5622f', 4); }
        if (o.cornes === 'girafe') { T([[s * 5, t * 0.8, -2], [s * 6, t + 10, -3]], 2, k, 2); B(s * 6, t + 12, -3, 3.6, 3.6, 3.6, '#7a4a2a', 3, undefined, 6); }
        if (o.cornes === 'trois') D(s * t * 0.45, t * 0.66, t * 0.3, [s * 0.15, 0.9, 0.7], 27, 4.4, '#fff3d2');
        if (o.crocs) D(s * 6, -7, t + m * 0.3, [0, -1, 0.1], 15, 3, '#fff8e2', 6);
        if (o.moustaches) for (const d of [0, 4]) T([[s * 5, -4 - d, t + m * 0.4], [s * (t + 9), -2 - d * 1.6, t * 0.7]], 0.6, OEIL, 0, 4);
      }
      if (o.cornes === 'rhino') { D(0, 4, t + m * 0.75, [0, 1, 0.5], 25, 6.4, '#fff3d2'); D(0, 8, t * 0.95, [0, 1, 0.3], 13, 4.6, '#fff3d2'); }
      if (o.cornes === 'trois') D(0, 0, t + m * 0.6, [0, 1, 0.6], 14, 4.4, '#fff3d2');
      if (o.groin) { B(0, -3, t * 0.86, 9.5, 8.5, 8, mus, 2, undefined, 10); for (const s of [-1, 1]) B(s * 3.4, -2.6, t * 0.86 + 7.4, 1.9, 2.5, 1.2, OEIL, 0, undefined, 6); }
      else if (o.trompe) { T([[0, -1, t * 0.7], [0, -7, t + 13], [0, -26, t + 15], [0, -34, t + 25]], [8.5, 7, 5.6, 4.6], tc, 2, 8); if (o.defense) for (const s of [-1, 1]) T([[s * 9, -8, t * 0.7], [s * 12, -19, t + 10], [s * 10, -11, t + 24]], [3.6, 3.2, 0.6], '#fff3d2', 6); }
      else if (o.croco) { X(0, 0, t * 0.5 + m * 0.55, t * 1.05, 8, t + m, mus, 2); X(0, -9, t * 0.45 + m * 0.5, t * 0.95, 6, t + m - 5, ventre || mus, 2, [0.07, 0, 0]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) D(s * t * 0.46, -3, t * 0.4 + i * (m / 5 + 1.4), [0, -1, 0], 6, 1.8, '#fff', 0, 4); for (const s of [-1, 1]) B(s * 4, 5, t + m - 4, 2.6, 2.4, 3, fonce(k), 0, undefined, 6); }
      else if (m) { B(0, -t * 0.26, t * 0.62 + m * 0.42, t * 0.56 + 1, t * 0.46 + 1, t * 0.34 + m * 0.62, mus, G, undefined, 10); B(0, -t * 0.02, t * 0.92 + m * 0.98, (o.nez || 4) * 1.15, (o.nez || 4) * 0.95, (o.nez || 4) * 0.8, o.nezCol || OEIL, 0, undefined, 7); T([[-5, -t * 0.42, t * 0.8 + m * 0.8], [0, -t * 0.56, t * 0.84 + m * 0.92], [5, -t * 0.42, t * 0.8 + m * 0.8]], 0.9, OEIL, 0, 4); }
      yeux(0, t * 0.42, t * 0.74, r);
      if (o.barbiche) D(0, -t * 0.6, t * 0.9, [0, -1, 0.1], 17, 5, o.barbiche, 3);
      if (o.collier) { A(0, -t * 0.72, -t * 0.42, t * 0.68, 2.8, o.collier, 0, [PI / 2 - 0.5, 0, 0]); B(0, -t * 1.0, t * 0.3, 3.4, 3.4, 3.4, '#ffc83d', 0, undefined, 6); }
      if (o.chapeau) { const q = t / 21; dans(() => CHAPEAUX[o.chapeau](o.chapeauCol), [0, -82 * q + (o.chapeau === 'bulle' ? 0 : 1), 0], [0, 0, 0], q); }
    }, [0, yt, zt]); }
    const patte = (s, z) => { T([[s * w * 0.58, pt + H * 0.3, z], [s * w * 0.6, pt * 0.5, z + 1], [s * w * 0.6, 4, z]], [ep * 1.35, ep, ep], pc, G, 7); B(s * w * 0.6, 3, z + 2.4, ep * 1.25, 3.6, ep * 1.5, sabot, 0, undefined, 7); };
    return { corps, ja: capture(() => { patte(-1, L * 0.3); patte(1, -L * 0.32); }), jb: capture(() => { patte(1, L * 0.3); patte(-1, -L * 0.32); }), hanche: pt + 6, haut: yt + t };
  }

  /* ---------- Oiseaux et dinosaures à deux pattes ---------- */
  function oiseau(o) {
    const { B: r = 24, P: pt = 14, cou = 10, T: t = 14, corps: k = '#fff' } = o, dino = o.queue === 'dino', G = dino ? 2 : 3, y = pt + r, h = r * (o.haut || 0.96), l = o.large || r, pc = o.patte || '#ff9a2e', ep = (o.ep || 4) * 0.62, zt = (o.droit ? 3 : r * 0.62 + cou * 0.16), yt = y + r * 0.5 + cou, tc = o.teteCol || o.couCol || k;
    const corps = capture(() => {
      B(0, y, 0, l * 0.86, h, r * (o.droit ? 0.88 : 1.06), k, G, [o.droit ? 0 : -0.16, 0, 0], 13);
      if (o.ventre) B(0, y - r * 0.08, r * 0.24, l * 0.7, h * 0.88, r * 0.86, o.ventre, G, undefined, 11);
      if (o.motif) for (let i = 0; i < 9; i++) { const a = 1 + i * 0.55; B(Math.sin(a) * l * 0.74, y + r * 0.4 + (i % 3) * 5 - 5, Math.cos(a) * r * 0.86, 4, 4, 4, o.motifCol, 0, undefined, 6); }
      if (o.queue === 'paon') for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.27, x = Math.sin(a) * 54, q = y + 4 + Math.cos(a) * 54; T([[0, y, -r * 0.7], [x, q, -r - 8]], [3, 5], k === '#7a4a3a' ? '#a0683a' : '#2f9e6f', 3, 5); B(x, q, -r - 6, 9, 10, 2.6, k === '#7a4a3a' ? '#d9a45a' : '#38b58a', 3, undefined, 7); B(x, q, -r - 3.6, 4.4, 5, 2, '#2b4a9e', 0, undefined, 6); }
      if (o.queue === 'coq') for (const [x, c] of [[-5, '#2f7a5f'], [0, '#c94f3d'], [5, '#2b4a86'], [2, '#2f7a5f']]) T([[x, y + 5, -r + 3], [x * 1.6, y + 28, -r - 10], [x * 2.2, y + 12 + x, -r - 27]], [4, 5, 1], c, 3);
      if (o.queue === 'pointe') for (const s of [-1, 0, 1]) D(s * 4, y + 4, -r + 5, [s * 0.35, 0.35, -1], 25, 6, o.aile || k, 3, 5, 0.5);
      if (o.queue === 'plumeau') for (let i = 0; i < 6; i++) D(0, y + 5, -r + 4, [Math.sin(i) * 0.8, 0.8, -0.7 + Math.cos(i) * 0.4], 24, 8, o.queueCol || '#fff', 3, 5);
      if (dino) T([[0, y, -r * 0.3], [0, y - 3, -r - 14], [0, y + 4, -r - 40]], [r * 0.72, r * 0.38, 1], k, 2, 9);
      T([[0, y + r * 0.2, r * 0.3], [0, y + r * 0.5 + cou * 0.35, zt * 0.9 + (cou > 25 ? 3 : 0)], [0, yt, zt]], [r * 0.5, (o.epCou || 8) * 0.68, (o.epCou || 8) * 0.6], o.couCol || k, G, 8);
      if (o.bras) for (const s of [-1, 1]) T([[s * l * 0.6, y + 6, r * 0.7], [s * l * 0.66, y, r + 7], [s * l * 0.5, y + 4, r + 12]], [3, 2.4, 1.6], k, 2);
      else for (const s of [-1, 1]) { B(s * l * 0.84, y + 1, -2, 4.6, h * 0.62, r * 0.74, o.aile || k, 3, [0.35, 0, s * 0.16], 9); D(s * l * 0.86, y - 3, -r * 0.5, [s * 0.1, -0.4, -1], 16, 5, o.aile || fonce(k, 0.86), 3, 5, 0.6); }
      dans(() => {
        B(0, 0, 0, t, t, t, tc, G, undefined, 12);
        if (o.crete === 'coq') { for (const [z, q] of [[7, 0], [0, 3], [-7, 0]]) B(0, t + 2 + q, z, 3, 6, 5, '#e8384f', 2, undefined, 7); for (const s of [-1, 1]) B(s * 3, -t + 1, t * 0.7, 3, 6.4, 3, '#e8384f', 2, undefined, 6); }
        if (o.crete === 'huppe') for (const a of [-0.5, 0, 0.5]) D(a * 6, t * 0.7, -4, [a * 0.6, 1, -0.7], 20, 3.4, o.creteCol || '#ffc83d', 3, 5);
        if (o.crete === 'pic') D(0, t * 0.5, -t * 0.4, [0, 0.7, -1], 38, 6, o.creteCol || k, 2, 6, 0.6);
        if (o.crete === 'hibou') for (const s of [-1, 1]) D(s * t * 0.58, t * 0.66, 0, [s * 0.3, 1, 0], 15, 5.6, tc, 3, 5);
        const b = o.bec || 'court', bc = o.becCol || '#ff9a2e', z = t * 0.82;
        if (b === 'court') D(0, -2, z, [0, -0.12, 1], 15, 5.4, bc, 0, 7);
        if (b === 'plat') { B(0, -2, z + 7, 7.6, 2.8, 10, bc); B(0, -5.4, z + 5, 6, 2, 7.4, fonce(bc, 0.8)); }
        if (b === 'long') { D(0, -2, z - 2, [0, -0.14, 1], 34, 5.4, bc, 0, 7); }
        if (b === 'gros') T([[0, 1, z - 5], [0, 3, z + 10], [0, -8, z + 25]], [9, 8, 1.6], bc, 0, 9);
        if (b === 'crochu') T([[0, 1, z - 4], [0, 1, z + 8], [0, -10, z + 11]], [7, 5.6, 0.8], bc, 0, 8);
        if (b === 'flamant') T([[0, 0, z - 4], [0, 0, z + 9], [0, -13, z + 12]], [5.6, 5.4, 1.6], bc, 0, 8);
        if (b === 'gueule') { B(0, 0, z + 5, t * 0.62, 6.4, t * 0.92, tc, 2); B(0, -9, z + 2, t * 0.54, 3.8, t * 0.84, o.ventre || tc, 2); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) D(s * t * 0.44, -4.5, z - 1 + i * 3.6, [0, -1, 0], 5.6, 1.7, '#fff', 0, 4); }
        const q = o.grosyeux ? 9 : Math.max(5.2, t * 0.44); if (o.tour) for (const s of [-1, 1]) B(s * q, t * 0.34, t * 0.56, q * 1.45, q * 1.5, q * 0.8, o.tour, 0, undefined, 8); yeux(0, t * 0.36, t * 0.72, q);
        if (o.chapeau) { const e = t / 21; dans(() => CHAPEAUX[o.chapeau](o.chapeauCol), [0, -82 * e, 0], [0, 0, 0], e); }
      }, [0, yt, zt]);
    });
    const patte = (s) => capture(() => { T([[s * 7, pt + 8, 0], [s * 8, pt * 0.55, dino ? -3 : -1], [s * 8, 3, 0]], [ep * (dino ? 1.9 : 1.2), ep, ep], pc, 2); for (const a of [-0.5, 0, 0.5]) T([[s * 8, 2.4, 0], [s * 8 + Math.sin(a) * 11, 1.8, Math.cos(a) * 11]], [ep, ep * 0.6], pc, 2, 5); });
    return { corps, ja: patte(-1), jb: patte(1), hanche: pt + 4, haut: yt + t };
  }

  /* ---------- Poissons ---------- */
  function poisson(o) {
    const { L = 34, H = 22, corps: k = '#ff9a2e' } = o, n = o.nageoire || fonce(k, 0.86), y = 46, w = H * 0.62;
    const zone = (z) => Math.sqrt(Math.max(0.02, 1 - (z / L) ** 2)), corps = capture(() => {
      if (o.pointu) T([[0, y, -L], [0, y, -L * 0.45], [0, y + 1, L * 0.3], [0, y - 1, L + 8]], [4, H * 0.62, H * 0.86, 2], k, 2, 11); else B(0, y, 0, w, H, L, k, 2, undefined, 14);
      if (o.ventre) B(0, y - H * 0.24, L * 0.1, w * (o.pointu ? 1.06 : 0.86), H * (o.pointu ? 0.62 : 0.76), L * 0.78, o.ventre, 2, undefined, 11);
      const m = o.motifCol || '#fff';
      if (o.motif === 'raies') for (const z of [-L * 0.55, 0, L * 0.45]) ajoute(K.M(new THREE.TorusGeometry(1, 0.16, 5, 16), m, [0, y, z], [0, 0, 0], [w * zone(z) * 0.95, H * zone(z) * 0.95, 22], 0));
      if (o.motif === 'lignes') for (const s of [-1, 1]) for (const d of [-4, 2]) T([[s * w * 0.3, y + d, -L * 0.86], [s * w * 0.96, y + d, 0], [s * w * 0.4, y + d, L * 0.82]], 1.6, m, 0, 5);
      if (o.motif === 'pois') for (let i = 0; i < 12; i++) { const z = -L * 0.7 + (i * 0.31 % 1) * L * 1.3, a = (i % 2 ? 1 : -1) * (0.5 + (i * 0.43) % 1.4); B(Math.sin(a) * w * zone(z), y + Math.cos(a) * H * zone(z), z, 3.4, 3.4, 3.8, m, 0, undefined, 6); }
      if (o.motif === 'moitie') B(0, y, -L * 0.42, w * 0.96, H * 0.95, L * 0.62, m, 2, undefined, 12);
      if (o.pics) for (let i = 0; i < 30; i++) { const b = Math.acos(1 - 2 * (i + 0.5) / 30), a = i * 2.4, v = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; if (v[2] > 0.72) continue; D(v[0] * w * 0.95, y + v[1] * H * 0.95, v[2] * L * 0.95, v, 11, 2.6, fonce(k, 0.8), 0, 5); }
      if (o.queue === 'long') T([[0, y, -L + 6], [6, y + 3, -L - 14], [-6, y + 7, -L - 34]], [H * 0.8, H * 0.5, 1], k, 2, 8); else for (const s of [-1, 1]) B(0, y + s * H * 0.44, -L - 9, 2.6, H * 0.56, 9, n, 2, [s * 0.65, 0, 0], 8);
      if (o.dorsale === 'requin') D(0, y + H * 0.6, -2, [0, 1, -0.45], 31, 9, n, 2, 5, 1); else B(0, y + H * 0.94, -2, 2.4, H * 0.42, L * 0.6, n, 2, undefined, 9);
      for (const s of [-1, 1]) B(s * (w + 6), y - 4, 2, 9, 2.4, 7, n, 2, [0, s * -0.5, s * -0.4], 8);
      const r = Math.max(6.5, H * 0.3);
      if (o.epee) D(0, y, L + 3, [0, 0.04, 1], 38, 3, '#c3d0d8', 5);
      if (o.lampe) { T([[0, y + H * 0.8, 6], [0, y + H + 24, 18], [0, y + H + 8, L + 11]], 1.6, n); B(0, y + H + 4, L + 12, 6.4, 6.4, 6.4, '#fff08a', 0, undefined, 8); }
      if (o.marteau) { B(0, y + 1, L - 1, 30, 6.4, 8.5, k, 2); for (const s of [-1, 1]) { B(s * 28, y + 4, L + 3, 6.4, 6.8, 6, '#fffdf5', 0, undefined, 8); B(s * 27, y + 4, L + 8.4, 2.4, 2.8, 1.6, OEIL, 0, undefined, 6); } } else yeux(0, y + H * 0.42, L * (o.pointu ? 0.62 : 0.7), r);
      const zb = L * (o.pointu ? 0.86 : 0.88); B(0, y - H * 0.24, zb, 6.5, 3, 5, '#5a1f1c'); if (o.dents) for (const x of [-5, -1.8, 1.8, 5]) D(x, y - H * 0.16, zb + 4 - Math.abs(x) * 0.3, [0, -1, 0.1], 7, 1.9, '#fff', 0, 4);
      if (o.chapeau) dans(() => CHAPEAUX[o.chapeau](o.chapeauCol), [0, y + H - 82 * 0.8 - 16, 6], [0, 0, 0], 0.8);
    });
    return { corps, haut: y + H + 14 };
  }

  /* ---------- Créatures à part ---------- */
  const DIVERS3 = {
    pieuvre(o) { for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.2, s = Math.sin(a), c = Math.cos(a); T([[s * 14, 32, c * 14], [s * 25, 12, c * 25], [s * 37, 5, c * 37], [s * 40, 12, c * 40]], [8, 6, 4, 1.4], o.corps, 2, 7); } B(0, 54, -2, 26, 29, 25, o.corps, 2, undefined, 13); for (let i = 0; i < 9; i++) B(Math.sin(i * 2.4 + 2) * 21, 60 + (i % 4) * 5, Math.cos(i * 2.4 + 2) * 18 - 4, 4, 4, 4, o.col2, 0, undefined, 6); yeux(0, 52, 20, 9.5); B(0, 36, 22, 6, 3, 4, '#5a1f1c'); return 84; },
    meduse(o) { V([[42, 31, 31], [54, 32, 32], [72, 24, 24], [84, 10, 10], [87, 0, 0]], o.corps, 2, 16); V([[43, 30, 30], [48, 0, 0]], o.col2, 2, 14); for (let i = 0; i < 8; i++) { const a = i * PI / 4, s = Math.sin(a) * 21, c = Math.cos(a) * 21; T([[s, 44, c], [s * 1.2, 28, c * 1.1], [s * 0.9, 8, c]], [3.6, 3, 1], o.col2, 2, 5); } yeux(0, 60, 27, 8); return 88; },
    crabe(o) { B(0, 29, 0, 30, 17, 21, o.corps, 5, undefined, 13); for (let i = 0; i < 4; i++) B((i - 1.5) * 11, 43 - Math.abs(i - 1.5) * 3, -4, 4.4, 3, 4.4, o.col2, 0, undefined, 6); for (const s of [-1, 1]) { for (const j of [0, 1, 2]) T([[s * 24, 25, -10 + j * 9], [s * 39, 26, -14 + j * 13], [s * 43, 3, -16 + j * 15]], [4, 3.2, 1.2], o.corps, 5, 5); T([[s * 24, 32, 13], [s * 38, 38, 22], [s * 33, 48, 28]], 4.4, o.corps, 5); B(s * 31, 56, 30, 9, 12, 7.5, o.corps, 5, undefined, 9); D(s * 38, 58, 31, [s * 0.4, 1, 0.1], 16, 4.6, o.corps, 5); T([[s * 8, 42, 9], [s * 8, 54, 12]], 2.4, o.corps, 2); } yeux(0, 58, 13, 7.6); B(0, 29, 20, 8, 3, 3, '#5a1f1c'); return 70; },
    etoilemer(o) { for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; T([[0, 38, 0], [Math.sin(a) * 20, 38 + Math.cos(a) * 20, 0], [Math.sin(a) * 38, 38 + Math.cos(a) * 38, 0]], [14, 10, 4], o.corps, 2, 8); for (const q of [17, 27]) B(Math.sin(a) * q, 38 + Math.cos(a) * q, 9 - q * 0.12, 2.6, 2.6, 2.6, o.col2, 0, undefined, 6); } yeux(0, 44, 11, 7.6); B(0, 30, 13, 6.4, 3, 3, '#5a1f1c'); return 80; },
    hippocampe(o) { T([[0, 66, 0], [0, 44, 5], [0, 24, -4], [0, 8, 6], [0, 15, 15], [0, 21, 9]], [11, 14, 10, 6, 4, 2], o.corps, 2, 9); B(0, 80, 4, 14, 14, 14, o.corps, 2, undefined, 11); T([[0, 77, 14], [0, 74, 34]], [6, 4.4], o.corps, 2, 8); for (let i = 0; i < 5; i++) D(0, 94 - i * 12, -5 - i * 1.4, [0, 0.8 - i * 0.2, -1], 14, 5, o.col2, 2, 5); for (const y of [56, 46, 36]) A(0, y, 4, 12, 1.8, o.col2, 0, [PI / 2, 0, 0], 12); yeux(0, 86, 14, 7); return 98; },
    raie(o) { V([[36, 0, 0], [40, 40, 28], [44, 42, 30], [51, 14, 20], [54, 0, 0]], o.corps, 2, 12); T([[0, 44, -26], [2, 44, -48], [0, 50, -70]], [4, 2.4, 0.8], o.corps, 2, 5); for (let i = 0; i < 7; i++) B(Math.sin(i * 0.9 + 2) * 24, 48, Math.cos(i * 0.9 + 2) * 15 - 3, 4, 2.4, 4, o.col2, 0, undefined, 6); yeux(0, 54, 21, 6.6); return 60; },
    fantome(o) { V([[13, 27, 25], [30, 26, 24], [58, 26, 24], [78, 22, 21], [92, 10, 10], [95, 0, 0]], o.corps, 0, 16); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; N(Math.sin(a) * 21, 8, Math.cos(a) * 19, 9, 16, o.corps, 0, [PI, 0, 0], 6); } for (const s of [-1, 1]) B(s * 27, 50, 8, 8, 6, 6, o.corps, 0, [0, 0, s * 0.6], 8); yeux(0, 70, 18, 7.4); B(0, 53, 23, 5, 7.4, 3, '#3a2a4a'); if (o.chaine) for (let i = 0; i < 6; i++) A(27 + i * 4, 40 - i * 6, 10, 4.6, 1.7, '#8d99a6', 5, [0, i % 2 ? 1.4 : 0, 0.6], 8); if (o.chapeau) dans(() => CHAPEAUX[o.chapeau](o.chapeauCol), [0, -10, 0]); return 98; },
    chauvesouris(o) { B(0, 52, 0, 18, 20, 16, o.corps, 3, undefined, 12); for (const s of [-1, 1]) { D(s * 9, 66, 0, [s * 0.35, 1, 0], 22, 7, o.corps, 3, 5, 0.6); T([[s * 12, 56, -2], [s * 32, 76, -4], [s * 50, 66, -5]], [3, 2.4, 1], o.col2, 2, 5); for (const [x, y, l] of [[21, 60, 25], [32, 64, 28], [43, 62, 20]]) D(s * x, y, -4, [s * 0.1, -1, 0], l, 8, o.col2, 2, 4, 0.22); D(s * 5, 43, 14, [0, -1, 0.1], 8, 2.2, '#fff', 0, 4); } yeux(0, 57, 13, 7.4); return 84; },
    araignee(o) { B(0, 36, -14, 22, 20, 23, o.corps, 3, undefined, 12); B(0, 33, 14, 15, 14, 14, o.corps, 3); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) T([[s * 10, 30, 10 - j * 6], [s * (28 + j), 52, 20 - j * 14], [s * 41, 2, 28 - j * 19]], [3.4, 2.8, 1], o.corps, 3, 5); E(0, 50, -14, 8, o.col2); yeux(0, 38, 24, 7); for (const s of [-1, 1]) D(s * 4, 26, 25, [0, -1, 0.1], 9, 2.2, '#fff', 0, 4); return 58; },
    serpent(o) { const l = []; for (let i = 0; i < 9; i++) l.push([Math.sin(i * 1.15) * (27 - i), 8 + i * 1.9, Math.cos(i * 1.15) * (27 - i)]); T([...l, [0, 34, 4], [0, 52, 8]], [2, 6, 8, 8.5, 8.5, 8.5, 8.5, 8, 7.5, 7.5, 7], o.corps, 2, 8); for (let i = 1; i < 9; i++) B(l[i][0], l[i][1] + 6, l[i][2], 5, 3.6, 5, o.col2, 0, undefined, 6); B(0, 62, 12, 14, 11, 16, o.corps, 2, undefined, 11); yeux(0, 69, 21, 7); T([[0, 58, 26], [0, 56, 38]], 1.2, '#e8384f', 0, 4); return 78; },
    slime(o) { V([[0, 36, 34], [8, 38, 36], [26, 33, 31], [48, 24, 22], [62, 10, 10], [65, 0, 0]], o.corps, 2, 16); if (o.oeil1) { B(0, 42, 21, 13, 14, 11, '#fffdf5'); B(0, 42, 31, 5, 6, 3, OEIL, 0, undefined, 8); } else { yeux(0, 40, 24, 7.4); if (o.trois) { B(0, 53, 17, 7, 7.4, 6.4, '#fffdf5'); B(0, 53, 22.6, 2.6, 3, 2, OEIL, 0, undefined, 6); } } B(0, 23, 31, 10, 3.6, 4, '#2a4a2a'); X(-3, 24, 34.4, 4, 5, 2, '#fff'); if (o.col2) for (const s of [-1, 1]) { T([[s * 8, 58, 0], [s * 14, 76, 0]], 2, o.corps); B(s * 14, 79, 0, 6, 6, 6, o.col2, 0, undefined, 8); } return 72; },
    roue(o) { C(0, 15, 0, 15, 15, 9, '#4b4660', 0, [0, 0, PI / 2], 16); C(0, 15, 0, 6, 6, 12, '#c5d0dc', 0, [0, 0, PI / 2]); T([[0, 18, 0], [0, 36, 0]], 4, '#8d99a6'); X(0, 54, 0, 46, 40, 36, o.corps, 5); X(0, 60, 18, 38, 18, 4, '#2d2450'); yeux(0, 60, 19, 7); for (const x of [-8, 0, 8]) X(x, 42, 18.6, 5, 5, 2, '#fff'); for (const s of [-1, 1]) T([[s * 23, 54, 0], [s * 35, 44, 4], [s * 33, 34, 10]], 3, '#8d99a6'); T([[0, 74, 0], [0, 88, 0]], 1.8, '#8d99a6'); B(0, 91, 0, 5, 5, 5, o.col2, 0, undefined, 8); return 94; },
    drone(o) { B(0, 56, 0, 24, 18, 22, o.corps, 0, undefined, 13); B(0, 56, 17, 15, 12, 8, '#2d2450'); yeux(0, 57, 22, 6.6); for (const s of [-1, 1]) for (const z of [-1, 1]) { T([[s * 16, 62, z * 10], [s * 33, 72, z * 21]], 2.6, '#8d99a6'); C(s * 33, 77, z * 21, 16, 16, 1.8, '#c4ecff', 0, undefined, 12); B(s * 33, 79, z * 21, 3, 3, 3, o.col2, 0, undefined, 6); } T([[0, 40, 0], [0, 27, 0]], [5, 3], '#8d99a6'); return 84; },
    cactus(o) { V([[4, 14, 14], [30, 17, 17], [66, 16, 16], [82, 9, 9], [86, 0, 0]], o.corps, 2, 12); for (const [s, y] of [[-1, 34], [1, 26]]) T([[s * 12, y, 0], [s * 31, y + 3, 0], [s * 31, y + 28, 0]], [6.4, 7, 5], o.corps, 2, 8); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 14 + i * 3; D(Math.sin(a) * 15.5, y, Math.cos(a) * 15.5, [Math.sin(a), 0.2, Math.cos(a)], 6, 1, '#fff3dc', 0, 3); } for (let i = 0; i < 5; i++) B(Math.sin(i * 1.26) * 5, 88, Math.cos(i * 1.26) * 5, 4.6, 3.4, 4.6, '#ff7fa8', 0, undefined, 6); yeux(0, 64, 13, 7.4); B(0, 49, 16, 7, 3, 3, '#5a1f1c'); for (const s of [-1, 1]) B(s * 8, 4, 5, 7, 4.4, 10, '#5a3a30', 0, undefined, 7); return 94; },
    tortue(o) { V([[34, 28, 32], [42, 30, 34], [58, 20, 23], [66, 0, 0]], o.col2, 5, 12); B(0, 36, 0, 25, 6, 29, o.corps, 2); for (let i = 0; i < 7; i++) B(i ? Math.sin(i * 1.047) * 17 : 0, i ? 57 : 65, i ? Math.cos(i * 1.047) * 19 : 0, 6.4, 3.4, 6.4, o.corps, 5, undefined, 6); for (const s of [-1, 1]) { B(s * 34, 36, 15, 18, 3.6, 8, o.corps, 2, [0, s * 0.5, s * -0.3], 8); B(s * 25, 34, -24, 11, 3, 6, o.corps, 2, [0, s * -0.6, s * -0.2], 7); } B(0, 47, 39, 12, 12, 13, o.corps, 2); yeux(0, 53, 47, 6.6); return 72; },
    escargot(o) { T([[0, 5, -36], [0, 7, 0], [0, 10, 22], [0, 34, 30]], [3, 11, 11, 9], o.corps, 2, 9); B(0, 38, 31, 11, 11, 11, o.corps, 2); for (const s of [-1, 1]) T([[s * 5, 44, 32], [s * 8, 58, 35]], 2.2, o.corps, 2); yeux(0, 61, 36, 7.2); ajoute(K.M(new THREE.TorusGeometry(15, 11, 8, 16), o.col2, [0, 33, -8], [0, PI / 2, 0], 1, 5)); B(0, 33, -8, 13, 11, 11, fonce(o.col2, 0.8), 5); B(0, 31, 41, 5, 2.4, 2.4, '#5a1f1c'); return 70; },
  };
  function caillou(o) {
    const { l, h, corps: k, motif, col2, graine: g } = o, p = l * 0.86, n = (i) => K.bruitR(g * 3.7 + i), angul = o.angles;
    const surf = (a, y, d = 0) => { const r = Math.sqrt(Math.max(0.05, 1 - ((y - h / 2) / (h / 2)) ** 2)); return [Math.sin(a) * (l / 2 * r + d), y, Math.cos(a) * (p / 2 * r + d)]; };
    const corps = capture(() => {
      const clair = '#' + new THREE.Color(k).lerp(new THREE.Color('#fff0d0'), 0.28).getHexString();
      if (o.pts >= 9 && !angul) ajoute(K.M(K.secoue(new THREE.IcosahedronGeometry(1, 2), (x, y, z, i) => { const q = 0.94 + K.bruitR(g + i) * 0.09; return [x * q, y * q, z * q]; }), [k, clair], [0, h / 2, 0], [0, g, 0], [l / 2, h / 2, p / 2], 1));
      else ajoute(K.M(K.caillasse(1, g, 1, angul ? 0.24 : 0.17), [k, clair], [0, h / 2, 0], [0, g, 0], [l / 1.86, h / 1.86, p / 1.86], angul && motif === 'facettes' ? 5 : 1));
      const pastille = (a, y, r, c, e = 2.4, gen = 0) => { const [x, , z] = surf(a, y, -0.8); ajoute(K.M(K.boule(1, 8, 5), c, [x, y, z], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x / l, (y - h / 2) / h, z / p).normalize()), [r, r * 0.82, e], gen)); };
      if (motif === 'taches') for (let i = 0; i < 16; i++) pastille(i * 2.4, h * (0.2 + n(i) * 0.7), 3 + n(i + 9) * 3.4, col2);
      if (motif === 'trous') for (let i = 0; i < 11; i++) pastille(i * 2.4, h * (0.22 + n(i) * 0.64), 4 + n(i + 5) * 2.6, col2, 1.6);
      if (motif === 'bandes') for (const y of [0.28, 0.5, 0.72]) { const r = Math.sqrt(1 - (y * 2 - 1) ** 2); ajoute(K.M(K.tube(1, 1, h * 0.09, 14), col2, [0, h * y, 0], [0.06, 0, 0.05], [l / 2 * r * 0.99, 1, p / 2 * r * 0.99], 1)); }
      if (motif === 'mousse') for (let i = 0; i < 15; i++) { const q = Math.sqrt(i / 15) * 0.8, a = i * 2.4; B(Math.sin(a) * q * l / 2, h * (0.5 + 0.46 * Math.sqrt(1 - q * q)), Math.cos(a) * q * p / 2, 9, 5, 9, i % 3 ? col2 : fonce(col2, 1.15), 3, undefined, 6); }
      if (motif === 'fente') for (const s of [0, 1]) T([surf(s * PI, h * 0.94, 0), surf(s * PI + 0.25, h * 0.68, 0.4), surf(s * PI - 0.15, h * 0.42, 0.4), surf(s * PI + 0.1, h * 0.16, 0.2)], [1, 2.4, 1.8, 0.6], '#3a2620', 0, 5);
      if (motif === 'geode') for (const s of [0, 1]) { const a = 0.3 + s * PI; pastille(a, h * 0.55, h * 0.31, '#efe3f4', 3); for (let i = 0; i < 6; i++) { const [x, y, z] = surf(a + Math.sin(i * 1.05) * 0.24, h * (0.55 + Math.cos(i * 1.05) * 0.13), 0); D(x, y, z, [Math.sin(a) + Math.sin(i) * 0.3, 0.2, Math.cos(a)], 10, 4, i % 2 ? col2 : '#c79ae0', 5, 5); } }
      if (motif === 'spirale') for (const s of [1, -1]) { const q = []; for (let i = 0; i < 16; i++) { const a = i * 0.62, r = h * (0.05 + i * 0.022); q.push([Math.cos(a) * r, h * 0.5 + Math.sin(a) * r, s * (p / 2) * Math.sqrt(Math.max(0.1, 1 - (r / (h * 0.52)) ** 2)) * 0.98]); } T(q, 2.6, col2, 0, 5); }
    });
    return { corps, haut: h };
  }
  const RACES = { h: humain, q: bete, o: oiseau, p: poisson, d: (o) => { if (o.forme === 'caillou') return caillou(o); if (o.forme === 'armure') return humain({ peau: '#39304f', haut: o.corps, bas: o.corps, jambe: o.corps, pied: o.corps, gant: o.corps, motif: 'plastron', chapeau: 'heaume', chapeauCol: o.corps, objet: 'epee' }); let haut; const corps = capture(() => { haut = DIVERS3[o.forme](o); }); return { corps, haut }; } };

  /* Un look prêt à dessiner : une forme par morceau qui bouge, déjà à l'échelle. */
  const faits = new WeakMap();
  function look(l) {
    let r = faits.get(l); if (r) return r;
    const m = RACES[l.g](l), e = (l.k || 1) * UNITE, morceaux = {};
    for (const n of ['corps', 'ja', 'jb', 'ba', 'bb']) if (m[n]?.length) { const g = K.soude(m[n]); g.scale(e, e, e); m[n].forEach((q) => q.dispose()); morceaux[n] = K.lisse(g); }
    r = { morceaux, hanche: (m.hanche || 0) * e, epaule: (m.epaule || 0) * e, haut: m.haut * e }; faits.set(l, r); return r;
  }
  /* Fabrique un objet du décor : f appelle les briques. */
  const objet = (f, e = UNITE) => { const g = K.soude(capture(f)); g.scale(e, e, e); return K.lisse(g); };

  /* Les armes, tenues dans la main de Kayou : manche le long de +z, environ une unité de long. */
  const enMain = (f) => () => { const l = capture(f); for (const g of l) g.scale(1 / 46, 1 / 46, 1 / 46); return l; };
  Object.assign(K.FORMES, {
    ventouse: enMain(() => { X(0, 0, 14, 7, 8, 62, '#7c4522', 4); T([[-30, 2, 26], [-14, 2, 40], [14, 2, 40], [30, 2, 26]], [2, 4, 4, 2], '#fff3d2', 6); T([[-30, 2, 26], [0, 5, -4], [30, 2, 26]], 0.9, '#c98a4a', 0, 4); T([[0, 6, 0], [0, 6, 62]], 2.2, '#d9a86a', 4); C(0, 6, 66, 12, 5, 11, '#e8384f', 0, [PI / 2, 0, 0]); }),
    poele: enMain(() => { T([[0, 0, -8], [0, 0, 32]], 3.6, '#7c4522', 4); C(0, 0, 56, 26, 23, 7, '#4c5058', 5, [0, 0, 0], 16); C(0, 3, 56, 22, 22, 3, '#7d838d', 5, [0, 0, 0], 16); B(-3, 5, 54, 14, 2.6, 12, '#fffdf5'); B(-1, 7, 56, 5.6, 4, 5.6, '#ffb01f'); }),
    tromblon: enMain(() => { X(0, -5, -6, 9, 13, 26, '#7c4522', 4, [0.25, 0, 0]); T([[0, 2, 4], [0, 2, 34], [0, 2, 52], [0, 2, 60]], [7, 7, 13, 21], '#ffc83d', 0, 12); A(0, 2, 60, 20, 3.4, '#e8384f', 0); for (const z of [12, 26]) A(0, 2, z, 7.4, 2, '#d9812f', 0, undefined, 10); for (const [x, y] of [[-7, 4], [6, -2], [0, 10]]) B(x, y, 60, 6.4, 6.4, 6.4, '#e4402b', 0, undefined, 8); }),
    tarte: enMain(() => { T([[0, 0, -6], [0, 0, 26]], 3.4, '#a5622f', 4); C(0, 2, 46, 25, 19, 10, '#d98b45', 4, undefined, 16); for (let i = 0; i < 9; i++) B(Math.sin(i * 0.7) * 18, 9, 46 + Math.cos(i * 0.7) * 18, 7, 6, 7, '#fff3dc', 0, undefined, 7); B(0, 12, 46, 14, 9, 14, '#ff9fc0'); B(0, 23, 46, 5.6, 5.6, 5.6, '#e8384f', 0, undefined, 8); }),
    piano: enMain(() => { X(0, 14, 34, 58, 34, 22, '#4a2f4a', 4); X(0, 4, 50, 56, 5, 14, '#4a2f4a', 4); X(0, 8, 51, 50, 3, 11, '#fff8e8'); for (const x of [-18, -11, 0, 7, 18]) X(x, 10.4, 48, 4, 3, 7, OEIL); for (const s of [-1, 1]) T([[s * 24, 2, 54], [s * 24, -14, 54]], 2.6, '#4a2f4a', 4); }),
    canard: enMain(() => { X(0, -8, 4, 8, 16, 9, '#8d5bd6'); B(0, 4, 20, 11, 11, 24, '#ffd84a', 0, undefined, 12); B(0, 16, 40, 13, 13, 13, '#ffd84a', 0, undefined, 11); B(0, 13, 56, 9, 3, 10, '#ff9a2e'); yeux(0, 22, 49, 5); A(0, 4, 4, 11, 2.6, '#8d5bd6', 0); D(0, 10, 0, [0, 1, -0.8], 16, 6, '#ffd84a', 0); }),
  });
  return { K, UNITE, ajoute, look, objet, capture, B, T, C, N, X, A, V, D, E, dans, yeux, fonce, OEIL, CHAPEAUX, OBJETS };
})();
