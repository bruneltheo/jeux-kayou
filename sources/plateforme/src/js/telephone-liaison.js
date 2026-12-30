/* Relie des téléphones à l'ordinateur, sans compte ni serveur à nous : tout marche depuis un hébergement de simples fichiers.
 * Même principe que Petit Bateau, avec deux chemins ouverts en même temps :
 *   1. direct : PeerJS présente les deux appareils, puis ils se parlent entre eux (WebRTC). Le plus rapide, surtout sur le même Wi-Fi ;
 *   2. secours : des relais publics (telephone-secours.js), seulement tant que le direct ne répond pas.
 * Il n'y circule qu'un code au hasard, les noms choisis au feu et les boutons appuyés.
 * Les deux fonctions rendent la « room » qu'attendent creerTelephones() et creerManetteTactile() : peers, onPeers, on, emit, presence.
 * Elle a aussi vers(qui, message), pour un flux rapide vers un seul appareil ('hote' ou un téléphone), reçu par on('flux').
 * Un message du flux peut se perdre, jamais arriver dans le désordre. Par le secours, seul le plus récent part, 8 fois par seconde au plus.
 *   const liaison = await liaisonHote();                  // null dans une page qui l'interdit (page Claude)
 *   liaison.code                                          // à mettre dans l'adresse du téléphone : manette.html#code
 *   const room = liaisonTelephone(code, dire);            // dire(texte) : où en est la connexion
 * Par le direct seulement, une grosse donnée part sans perte vers un téléphone : room.copier(qui, objet) rend faux si elle n'est pas partie, reçue par room.onCopie(f). room.direct(qui) dit si c'est possible.
 * window.PEER_OPTS et window.RELAIS : d'autres serveurs, pour les essais. */
const LIAISON = (() => {
  const PREFIXE = 'jeux-kayou-', maintenant = () => performance.now();
  const hasard = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join('');
  const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, garder = (k, v) => { try { localStorage.setItem(k, v); } catch { /* le temps de la page */ } };
  const bonCode = (c) => /^[a-z2-9]{6}$/.test(c || '');
  const sujet = (code, a) => `${PREFIXE}${code}/${a}`, peer = (id) => { const o = { debug: 0, ...window.PEER_OPTS }; return id ? new Peer(id, o) : new Peer(o); };

  /* Le flux : par le direct tout de suite, sinon le dernier message seulement, sans dépasser le rythme des relais. */
  function flux(direct, relayer) {
    let attend = null, minuteur = 0, dernier = -1e9; const partir = () => { minuteur = 0; if (attend) { dernier = maintenant(); relayer(attend); attend = null; } };
    return (m) => { const o = { t: 'flux', d: m, s: Date.now() + (maintenant() % 1) }, x = direct(); if (x) { attend = null; x.send(o); return; } attend = o; if (!minuteur) minuteur = setTimeout(partir, Math.max(0, 125 - (maintenant() - dernier))); };
  }

  /* L'état de chacun et les messages, quel que soit le chemin. envoyer(message) est appelé à chaque changement. */
  function commun(moi, envoyer) {
    const pairs = new Map([[moi, { peer: moi, sameTab: true, isMe: true, kind: 'viewer', presence: {} }]]), vus = new Set(), ecoute = {};
    let mien = {}, prevu = 0, dernier = 0, redits = []; const vuFlux = new Map();
    const change = () => { for (const f of vus) f({ peers: [...pairs.values()] }); };
    const dire = () => { dernier = maintenant(); envoyer({ p: mien }); };
    return {
      dire,
      recu(id, d) { if (d.p && typeof d.p === 'object') { pairs.set(id, { peer: id, sameTab: false, isMe: false, kind: 'viewer', presence: d.p }); change(); } if (d.t === 'flux') { if (!(d.s > (vuFlux.get(id) || 0))) return; vuFlux.set(id, d.s); } if (typeof d.t === 'string') for (const f of ecoute[d.t] || []) f({ peer: id, topic: d.t, data: d.d }); },
      oublier(id) { vuFlux.delete(id); if (pairs.delete(id)) change(); },
      room: {
        peers: () => [...pairs.values()], onPeers(f) { vus.add(f); return () => vus.delete(f); }, on(t, f) { (ecoute[t] ||= []).push(f); },
        async emit(t, d) { envoyer({ t, d }); },
        async presence(d) { // le chemin direct peut perdre un message : le dernier état est redit deux fois
          mien = { ...mien, ...d }; if (prevu) return; prevu = setTimeout(() => { prevu = 0; dire(); redits.forEach(clearTimeout); redits = [setTimeout(dire, 60), setTimeout(dire, 180)]; }, Math.max(0, 15 - (maintenant() - dernier)));
        },
      },
    };
  }

  async function hote() {
    if (window.top !== window || typeof Peer === 'undefined') return null; // une page Claude est dans un cadre, et rien n'en sort
    /* Le même code d'une visite à l'autre : un téléphone déjà relié revient tout seul. Un second onglet prend un code à lui. */
    let code = lire('kayou.code'), seul = true; if (!bonCode(code)) code = hasard(6);
    if (navigator.locks) seul = await new Promise((ok) => { navigator.locks.request('kayou.code', { ifAvailable: true }, (v) => { ok(!!v); return v ? new Promise(() => {}) : null; }).catch(() => ok(true)); });
    if (seul) garder('kayou.code', code); else code = hasard(6);
    const tels = new Map(); let p = null, relais = null, refus = 0;
    function envoyer(m, a = tels) { // chaque téléphone par son meilleur chemin
      const n = maintenant(); for (const [id, t] of a) if (t.canal?.open && n - t.direct < 2500) t.canal.send(m); else if (m.t || n - t.dit > 130) { t.dit = n; relais?.envoie(sujet(code, id), m); }
    }
    const c = commun('hote', (m) => envoyer(m));
    c.room.vers = (id, m) => { const t = tels.get(id); if (t) (t.flux ||= flux(() => (t.canal?.open && maintenant() - t.direct < 2500 ? t.canal : null), (o) => relais?.envoie(sujet(code, id), o)))(m); };
    c.room.direct = (id) => { const t = tels.get(id); return !!t?.canal?.open && maintenant() - t.direct < 4000; };
    /* La copie de la partie passe par une seconde liaison, dans l'ordre et sans perte, en morceaux. Si le téléphone ne suit pas, elle attend. */
    c.room.cleCopie = (id) => { const k = tels.get(id)?.copie; return k?.open ? k.connectionId : ''; };
    c.room.copier = (id, m) => { const k = tels.get(id)?.copie; if (!k?.open || k.dataChannel.bufferedAmount > 150000) return false; const s = JSON.stringify(m); for (let i = 0; i < s.length; i += 12000) k.send((i + 12000 < s.length ? '+' : '.') + s.slice(i, i + 12000)); return true; };
    function recoit(d, canal) {
      if (!d || typeof d.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(d.id)) return; const id = d.id; let t = tels.get(id);
      if (d.fin) { if (t) { tels.delete(id); c.oublier(id); } return; }
      if (!t) { if (tels.size >= 12) return; tels.set(id, t = { canal: null, direct: -1e9, dit: -1e9, vu: 0, n: 0 }); setTimeout(c.dire, 0); }
      t.vu = maintenant(); if (canal) { t.direct = t.vu; t.canal = canal; } if (d.t === 'flux') { c.recu(id, d); return; } if (!Number.isFinite(d.n) || d.n <= t.n) return; t.n = d.n; c.recu(id, d);
    }
    setInterval(() => { const n = maintenant(); c.dire(); for (const [id, t] of tels) if (n - t.vu > 26000) { tels.delete(id); c.oublier(id); } }, 1000);
    return new Promise((pret) => {
      const api = { room: c.room, get code() { return code; } };
      relais = ouvreRelais(sujet(code, 'ecran'), (d) => recoit(d, null), () => pret(api));
      (function brancher() {
        const q = p = peer(PREFIXE + code); q.on('open', () => { refus = 0; pret(api); }); q.on('connection', (x) => { if (x.label === 'copie') { const id = x.metadata?.id; x.on('open', () => { const t = tels.get(id); if (t) t.copie = x; }); return; } x.on('data', (d) => recoit(d, x)); });
        q.on('disconnected', () => setTimeout(() => { if (!q.destroyed && q.disconnected) q.reconnect(); }, 1500));
        // Juste après un rechargement, l'ancien nom met quelques secondes à se libérer. En attendant, le secours répond.
        q.on('error', (e) => { const pris = e.type === 'unavailable-id'; if ((q.destroyed || pris) && q === p) { q.destroy(); p = null; refus += 1; setTimeout(brancher, Math.min(2500 * refus, 15000)); } });
      })();
    });
  }

  function telephone(code, dire = () => {}) {
    let id = lire('kayou.liaison'); if (!/^[a-z0-9]{12}$/.test(id || '')) garder('kayou.liaison', id = hasard(12)); garder('kayou.dernier', code);
    let p = null, x = null, direct = -1e9, secours = -1e9, essai = 0, dD = 0, dR = 0; const debut = maintenant();
    function envoyer(m) {
      const n = maintenant(), o = { ...m, id, n: Date.now() + (n % 1) }; if (x?.open) { dD = n; x.send(o); }
      if (n - direct > 2500 && n - dR > 110) { dR = n; relais.envoie(sujet(code, 'ecran'), o); }
    }
    let copie = null, voirCopie = () => {};
    const c = commun(id, envoyer), relais = ouvreRelais(sujet(code, id), (d) => { secours = maintenant(); if (secours - direct > 2500 || d.t) c.recu('hote', d); }, () => c.dire());
    const versHote = flux(() => (x?.open && maintenant() - direct < 2500 ? { send: (o) => x.send({ ...o, id }) } : null), (o) => relais.envoie(sujet(code, 'ecran'), { ...o, id })); c.room.vers = (_, m) => versHote(m); c.room.onCopie = (f) => { voirCopie = f; };
    function ouvrirCopie() { copie?.close(); let tas = ''; const k = copie = p.connect(PREFIXE + code, { reliable: true, label: 'copie', serialization: 'raw', metadata: { id } }); k.on('data', (s) => { if (k !== copie || typeof s !== 'string') return; tas += s.slice(1); if (s[0] === '.') { const m = tas; tas = ''; try { voirCopie(JSON.parse(m)); } catch { /* morceau perdu : tout revient à la prochaine liaison */ } } }); }
    function appeler() { essai = maintenant(); x?.close(); const k = x = p.connect(PREFIXE + code, { reliable: false, serialization: 'json' }); k.on('data', (d) => { if (k !== x || !d) return; direct = maintenant(); c.recu('hote', d); }); k.on('open', () => { if (k !== x) return; c.dire(); setTimeout(ouvrirCopie, 150); }); }
    function brancher() { essai = maintenant(); const q = p = peer(); q.on('open', () => { if (q === p) appeler(); }); q.on('error', () => {}); }
    brancher();
    let tour = maintenant();
    setInterval(() => {
      const n = maintenant(), fige = n - tour; tour = n; if (fige > 1200) { direct += fige; secours += fige; } if (n - direct < 3500) return; // téléphone figé par un chargement : on lui laisse le temps de lire
      if (n - secours > 5000) { c.oublier('hote'); dire(n - debut < 9000 ? 'Connexion…' : relais.marche() || p?.open ? 'Je ne trouve pas l’ordinateur. Garde Jeux Kayou ouvert dessus, ou scanne à nouveau son QR code.' : 'Ce réseau bloque la connexion. Essaie un autre Wi-Fi, ou la 4G.'); }
      if (n - essai > 9000) { if (!p.open || p.destroyed) { p.destroy(); brancher(); } else appeler(); }
    }, 300);
    addEventListener('pagehide', () => { const o = { id, fin: 1 }; if (x?.open) x.send(o); relais.envoie(sujet(code, 'ecran'), o); });
    return c.room;
  }
  return { hote, telephone, bonCode, dernier: () => lire('kayou.dernier') };
})();
const liaisonHote = LIAISON.hote, liaisonTelephone = LIAISON.telephone;
