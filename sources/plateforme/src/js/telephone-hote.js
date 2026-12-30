/* Téléphones servant de manettes, côté ordinateur. Va avec telephone-manette.js, côté téléphone.
 * Les deux pages se parlent par une « room », donnée par telephone-liaison.js.
 *
 *   const liaison = await liaisonHote(), telephones = creerTelephones({ room: liaison?.room });   // une promesse convient aussi
 *   telephones.pads()         // manettes « standard », à ajouter à celles de navigator.getGamepads(). Appeler à chaque image.
 *   telephones.dire({...})    // ce que les téléphones affichent : { mode: 'simple' | 'complet', titre, noms: { numéro de bouton: 'Sauter' }, consigne: 'pour qui n’a pas rejoint', places: { index: { nom, couleur, symbole } } }
 *   telephones.etat           // 'attente' | 'pret' | 'impossible'
 *   telephones.versTelephone(index, m), telephones.recevoir = (index, m) => {}   // messages de la page qu'un jeu affiche sur le téléphone
 *   telephones.pret(index)    // change quand cette page est prête, ou rechargée. 0 sinon
 *   telephones.regard(index)  // { vue, cap, pente, l, h } si ce téléphone attend l'image du jeu, sinon null
 *   telephones.montrer(index, canevas), telephones.direct(index)   // lui envoyer cette image, si la liaison directe marche
 *   telephones.nombre         // téléphones reliés
 * Options, pour les essais : room (déjà obtenue), maintenant (horloge en ms). */
function creerTelephones(options = {}) {
  const NB = 12, PREMIER = 100, MAX = 8; // boutons 0 à 11 d'une manette standard ; numéros loin de ceux du navigateur
  const APPUI_MIN = 40, RELACHE_MIN = 30, SILENCE = 700, PARTI = 8000;
  const maintenant = options.maintenant || (() => performance.now());
  const debut = Date.now(), liste = new Map(); // peer -> téléphone
  let room = null, etat = 'attente', message = {}, dernierLu = -1, dernierEnvoi = '', vus = null;

  const nombre = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
  const numeros = new Map(); // clé gardée par le téléphone -> son numéro, le même après une coupure ou un rechargement
  function numero(cle) {
    const pris = new Set([...liste.values()].map((t) => t.index)); let i = numeros.get(cle); if (i !== undefined && !pris.has(i)) return i;
    const connus = new Set(numeros.values()); i = PREMIER; while (pris.has(i) || connus.has(i)) i++;
    if (cle) numeros.set(cle, i); return i;
  }
  function neuf(peer, cle) {
    const index = numero(cle);
    const pad = { index, id: 'Téléphone', mapping: 'standard', connected: true, timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    pad.vibrationActuator = { playEffect: (_, o = {}) => { room.emit('vibre', { a: peer, ms: Math.min(400, o.duration || 100) }).catch(() => {}); return Promise.resolve('complete'); } };
    return { index, pad, compte: null, reste: Array(NB).fill(0), on: Array(NB).fill(false), depuis: Array(NB).fill(-1e9), recu: 0, objet: null, q: 0 };
  }
  // Un appui plus court qu'un envoi n'est vu que par son compteur : il est rejoué, avec son relâchement.
  function bouton(t, i, tenu, n) {
    if (t.on[i]) { if (n - t.depuis[i] >= APPUI_MIN && (!tenu || t.reste[i] > 0)) { t.on[i] = false; t.depuis[i] = n; } }
    else if (t.reste[i] > 0 && n - t.depuis[i] >= RELACHE_MIN) { t.on[i] = true; t.depuis[i] = n; t.reste[i] -= 1; }
    const b = t.pad.buttons[i]; b.pressed = b.touched = t.on[i]; b.value = t.on[i] ? 1 : 0;
  }
  function maj() {
    if (!room) return; const n = maintenant(); if (n - dernierLu < 5) return;
    const fige = n - dernierLu; if (fige > 300) for (const t of liste.values()) t.recu += fige; dernierLu = n; // page figée par un chargement : ce temps n'est pas le silence du téléphone
    const ici = new Set();
    for (const p of room.peers()) {
      const d = p.presence; if (p.sameTab || p.kind !== 'viewer' || !d || d.role !== 'manette') continue;
      let t = liste.get(p.peer); if (!t) { if (liste.size >= MAX) continue; liste.set(p.peer, t = neuf(p.peer, typeof d.k === 'string' ? d.k.slice(0, 24) : '')); }
      ici.add(p.peer);
      if (t.objet !== d) {
        t.objet = d; t.recu = n; t.pad.timestamp = n; t.q = Number.isFinite(d.q) ? d.q : 0; t.pret = Number.isFinite(d.e) ? d.e : 0; t.pad.delai = Number.isFinite(d.d) ? d.d : null;
        const c = Array.from({ length: NB }, (_, i) => (Array.isArray(d.c) && Number.isInteger(d.c[i]) ? d.c[i] : 0));
        // À l'arrivée, un bouton tenu, ou lâché à l'instant (d.r), compte comme un appui ; les anciens appuis sont oubliés.
        for (let i = 0; i < NB; i++) t.reste[i] = Math.min(3, t.reste[i] + (t.compte ? Math.max(0, c[i] - t.compte[i]) : ((d.b | d.r) >> i) & 1));
        t.compte = c;
      }
      const muet = n - t.recu > SILENCE; // réseau coupé en plein geste : tout relâcher
      t.pad.axes[0] = muet ? 0 : nombre(d.x); t.pad.axes[1] = muet ? 0 : nombre(d.y); t.pad.axes[2] = muet ? 0 : nombre(d.x2); t.pad.axes[3] = muet ? 0 : nombre(d.y2); t.pad.cap = Number.isFinite(d.a) ? d.a : undefined; // le regard, seulement en vue FPS
      for (let i = 0; i < NB; i++) bouton(t, i, !muet && !!((d.b >> i) & 1), n);
    }
    // Le téléphone écrit chaque seconde : un long silence vaut un départ, sans attendre que la liaison s'en aperçoive.
    for (const [k, t] of liste) if (!ici.has(k) || (t.pad.connected = n - t.recu < PARTI) === false) { if (!ici.has(k)) liste.delete(k); }
    envoyer();
  }
  function envoyer() {
    const places = {}, echo = {};
    for (const [peer, t] of liste) { echo[peer] = t.q; const p = message.places?.[t.index]; if (p) places[peer] = p; }
    const m = { role: document.visibilityState === 'hidden' ? 'cache' : 'jeux', debut, mode: message.mode || 'simple', titre: message.titre || '', noms: message.noms || {}, consigne: message.consigne || '', ecran: message.ecran || '', regle: message.regle || null, stick2: !!message.stick2, gros: message.gros || 0, places, echo }, s = JSON.stringify(m);
    if (s === dernierEnvoi) return; dernierEnvoi = s; room.presence(m).catch(() => { dernierEnvoi = ''; });
  }
  const api = {
    pads() { maj(); return [...liste.values()].filter((t) => t.pad.connected).map((t) => t.pad); },
    dire(m) { message = m || {}; }, recevoir: null,
    versTelephone(index, m) { for (const [peer, t] of liste) if (t.index === index) room?.vers?.(peer, m); },
    direct(index) { for (const [peer, t] of liste) if (t.index === index) return !!room?.direct?.(peer); return false; },
    regard(index) { for (const t of liste.values()) if (t.index === index) { const d = t.objet; return d && t.pad.connected && (d.v === 'fps' || d.v === 'haut') ? { vue: d.v, cap: nombre(d.a / 4) * 4, pente: nombre(d.u), l: Math.max(200, Math.min(3000, +d.s?.[0] || 844)), h: Math.max(150, Math.min(3000, +d.s?.[1] || 390)) } : null; } return null; },
    montrer(index, canevas, nombre) { for (const [peer, t] of liste) if (t.index === index) room?.montrer?.(peer, canevas, nombre); },
    pret(index) { for (const t of liste.values()) if (t.index === index && t.pad.connected) return t.pret || 0; return 0; },
    get etat() { return etat; }, get nombre() { return [...liste.values()].filter((t) => t.pad.connected).length; },
  };
  function perdue() { etat = 'impossible'; liste.clear(); room = null; }
  Promise.resolve(options.room).then((r) => {
    if (!r) { etat = 'impossible'; return; }
    room = r; etat = 'pret'; r.on?.('flux', (m) => { const t = liste.get(m.peer); if (t && m.data && typeof m.data === 'object') api.recevoir?.(t.index, m.data); }); r.onPeers(() => {}, perdue); envoyer();
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => room && envoyer());
  }).catch(() => { etat = 'impossible'; });
  return api;
}
if (typeof module !== 'undefined') module.exports = { creerTelephones };
