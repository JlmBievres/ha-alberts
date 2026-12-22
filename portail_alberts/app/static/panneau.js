/* Panneau mural du portail (http://<adresse>/panneau) : page autonome, pensée pour rester affichée des mois.
   ?piece=<id> change la pièce d'accueil (séjour par défaut). Aucun appareil n'est nommé ici :
   tout vient de /api/etat et les commandes passent par /api/action, comme pour le portail. */
'use strict';
const RETOUR_S = 120, VEILLE_S = 300, LECTURE_MS = 3000;
const ACCUEIL = new URLSearchParams(location.search).get('piece') || 'sejour';
const X = { etat: null, ko: 0, ecran: ['accueil'], touche: Date.now(), decal: 0, vis: null, version: null, attend: null, html: '' };

const I = {
  ampoule: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  flamme: 'M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8zM5 21h14',
  feu: 'M12 3c.8 3.2 5 5.4 5 10.2A5 5 0 0 1 7 13.2c0-2 1-3.2 2-4.2.2 1.5 1 2.3 1.8 2.5C11.4 8.8 10.8 6 12 3z',
  radiateur: 'M12 3v10.5a3.5 3.5 0 1 1-4 0V5a2 2 0 0 1 4 0M16 7h4M16 11h4',
  soleil: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.400-1.400M17.700 6.300l1.400-1.400',
  lune: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  thermoMoins: 'M9 14.5V5a2.5 2.5 0 0 1 5 0v9.5a4.5 4.5 0 1 1-5 0zM17.5 8h4.5',
  feuille: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l8-8',
  flocon: 'M12 2v20M4 6l16 12M20 6L4 18M9 3l3 3 3-3M9 21l3-3 3 3',
  marche: 'M12 3v8M7 6.5a7.5 7.5 0 1 0 10 0',
  porte: 'M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12h.01',
  goutte: 'M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z',
  vent: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8',
  maison: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  retour: 'M15 6l-6 6 6 6',
  grille: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z',
  canape: 'M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 3 1.700V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3.300A2 2 0 0 1 3 11zM5 19v2M19 19v2',
  lit: 'M3 5v15M3 17h18M21 20v-6a3 3 0 0 0-3-3h-8v6M6.500 10.500a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z',
  douche: 'M4 21V7a4 4 0 0 1 8 0M8 11a4 4 0 0 1 8 0zM9 14.500v1.500M12 14.500v1.500M15 14.500v1.500M9 19v1.500M12 19v1.500M15 19v1.500',
  outil: 'M14.700 6.300a4.500 4.500 0 0 0-5.900 5.700L3.500 17.300a2.200 2.200 0 0 0 3.200 3.200l5.300-5.300a4.500 4.500 0 0 0 5.700-5.900l-2.900 2.900-2.900-.700-.700-2.900z',
};
const MODES = {
  Comfort: ['soleil', '#C8691C', '#FDEBDD'], ComfortMinus1: ['lune', '#5B5BA8', '#ECECF7'], ComfortMinus2: ['thermoMoins', '#B4561A', '#FBEDE4'],
  Eco: ['feuille', '#2F6B4F', '#E3EFE6'], FrostProtection: ['flocon', '#1E7FAE', '#DCEBF5'], Off: ['marche', '#56656F', '#E6EAED'],
};
const NATURES = [
  ['vivre', 'Pièces à vivre', 'canape', '#1F6F68', '#DFEDEA', '#B5D3CD'], ['chambre', 'Chambres', 'lit', '#55559E', '#E6E6F4', '#C5C5E2'],
  ['bain', 'Salles de bain', 'douche', '#1A6A93', '#DAECF6', '#AED2E6'], ['entree', 'Entrée, escalier, atelier', 'outil', '#6F5238', '#EEE7DF', '#D6C7B7'],
  ['autre', 'Autres pièces', 'maison', '#56656F', '#EEF1F3', '#D3DCE3'],
];

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ic = (n, t, c, w) => `<svg width="${t || 22}" height="${t || 22}" viewBox="0 0 24 24" fill="none" stroke="${c || 'currentColor'}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const act = a => `data-a="${esc(JSON.stringify(a))}"`;
const va = (...e) => `data-va="${esc(e.join('/'))}"`;
const deg = t => t == null ? '—' : esc(t) + '°';
const court = n => n.replace(/^Chambre /, '').replace(/^Salle de bain /, 'Bain ');
// Heure de Paris, calée sur le serveur : l'horloge du panneau peut être fausse ou réglée sur la Chine.
const date = o => new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: 'Europe/Paris' }, o)).format(new Date(Date.now() + X.decal));
const heure = () => date({ hour: '2-digit', minute: '2-digit' });
const jour = () => { const j = date({ weekday: 'long', day: 'numeric', month: 'long' }); return j.charAt(0).toUpperCase() + j.slice(1); };
const piece = id => X.etat.pieces.find(p => p.id === id);

// ------------------------------------------------------------------ blocs
function lumieres(p) {
  const L = p.lumiere, on = L.etat === 'on', ko = L.nb_indispo === L.nb;
  if (L.etat === 'none') return `<section class="carte"><div class="ligne">${ic('ampoule', 24, '#56656F')}<div class="pousse"><h2>Pas de lumière pilotée</h2><span class="doux">Utilisez les interrupteurs de la pièce.</span></div></div></section>`;
  const txt = ko ? (X.etat.veille ? 'Indisponibles : maison en veille' : 'Indisponibles pour le moment')
    : on ? `${L.nb_on} allumée${L.nb_on > 1 ? 's' : ''} sur ${L.nb}` : L.nb > 1 ? 'Toutes éteintes' : 'Éteinte';
  const plusieurs = p.scenes.length > 1;
  return `<section class="carte lum${on ? ' on' : ''}"><div class="ligne">${ic('ampoule', 24, '#8A6A00')}<div class="pousse"><h2>Lumières</h2><span class="doux">${txt}</span></div>
    ${ko ? '' : `<button class="inter" aria-label="Lumières ${esc(p.nom)}" aria-pressed="${on}" ${act({ type: 'piece_lumiere', piece: p.id, valeur: on ? 'off' : 'on' })}><i></i></button>`}</div>
    ${ko ? '' : p.scenes.map(g => (plusieurs ? `<span class="doux">${esc(g.titre)}</span>` : '') + `<div class="scenes${g.liste.length === 3 ? ' trois' : ''}">${g.liste.map(s =>
      `<button ${act({ type: 'scene', piece: p.id, scene: s.id })}>${esc(s.nom)}</button>`).join('')}</div>`).join('')}</section>`;
}
function modes(liste, actif, action, hauts) {
  return `<div class="modes${hauts ? ' hauts' : ''}">${liste.map(m => {
    const s = MODES[m.valeur] || ['radiateur', '#56656F', '#EEF1F3'], on = m.valeur === actif;
    return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" style="--c:${s[1]};--f:${s[2]}" ${act(action(m))}>${ic(s[0], 22, s[1])}${esc(m.libelle)}</button>`;
  }).join('')}</div>`;
}
const poele = (c, p) => `<div class="ligne">${ic('flamme', 22, '#7A4E24')}<b class="pousse" style="font-size:15px">Poêle · ${esc(p.nom)}</b><span class="pastille${c.etat === 'on' ? ' chaud' : ''}">${esc(c.libelle)}</span></div>`;
const bas = l => `<div class="bas">${l.map((b, i) => `<button class="${i ? '' : 'p'}" ${b[2]}>${ic(b[0], 24, '', 1.9)}${b[1]}</button>`).join('')}</div>`;
const titre = (t, s) => `<header class="titre"><button class="retour" aria-label="Retour" data-retour>${ic('retour', 22, '', 2.6)}</button><div><h1>${t}</h1><div class="doux" style="font-size:14px">${s}</div></div></header>`;
const horsLigne = () => X.ko > 2 ? '<div class="hors">La maison ne répond pas. Nouvel essai en cours…</div>' : '';

// ------------------------------------------------------------------ écrans
const ECRANS = {
  accueil() {
    const E = X.etat, p = piece(ACCUEIL) || E.pieces[0], M = E.maison_chauffage, c = p.chauffage || {};
    const portes = E.portes || [], ouvertes = portes.filter(x => x.etat === 'ouverte'), inconnues = portes.filter(x => x.etat === 'inconnu'), w = E.eau_chaude;
    const infos = [];
    if (portes.length) {
      const t = ouvertes.length === 1 ? court(ouvertes[0].nom.replace(/^Porte d.entrée (.)/, (m, l) => l.toUpperCase())) + ' ouverte' : ouvertes.length ? ouvertes.length + ' ouvertes' : inconnues.length ? 'État inconnu' : 'Fermées';
      infos.push(['porte', 'Portes d’entrée', t, ouvertes.length || inconnues.length]);
    }
    if (w) infos.push(['goutte', 'Eau chaude', w.texte.replace(/^Eau chaude (.)/, (m, l) => l.toUpperCase()), w.etat === 'coupe']);
    return `<header class="tete"><div><div class="gros">${heure()}</div><div>${jour()}</div></div><div style="text-align:right"><h1>${deg(p.t)}</h1><div>${esc(p.nom)} · dehors ${deg(E.exterieur.t)}</div></div></header>${horsLigne()}
      ${lumieres(p)}
      <section class="carte">${c.type === 'poele' ? poele(c, p) : ''}${M ? `<div class="doux${c.type === 'poele' ? ' sep' : ''}">Radiateurs de toute la maison${M.mixte ? ' : <b>réglages différents</b>' : ''}</div>
        ${modes(M.options.map((o, k) => ({ option: o, valeur: M.valeurs[k], libelle: M.libelles[k] })), M.mode && M.valeurs[M.options.indexOf(M.mode)], m => ({ type: 'maison_mode', valeur: m.option }))}` : ''}</section>
      <div class="etats">${infos.map(i => `<div class="carte${i[3] ? ' alerte' : ''}">${ic(i[0])}<span><small>${i[1]}</small><b>${esc(i[2])}</b></span></div>`).join('')}</div>
      ${bas([['grille', 'Autres pièces', va('pieces')], ['qr', 'WiFi et appli', va('wifi')], ['marche', 'Tout éteindre', 'data-eteindre']])}`;
  },
  pieces() {
    const connues = NATURES.map(n => n[0]);
    return titre('Les pièces', 'Touchez une pièce pour l’ouvrir') + horsLigne() + `<div class="groupes">${NATURES.map(n => {
      const l = X.etat.pieces.filter(p => (connues.includes(p.nature) ? p.nature : 'autre') === n[0]);
      return l.length ? `<section class="groupe" style="--c:${n[3]};--f:${n[4]};--t:${n[5]}"><h2>${ic(n[2], 18)}${n[1]}</h2><div class="tuiles" style="grid-template-columns:repeat(${Math.min(3, l.length)},1fr)">${l.map(p => {
        const on = p.lumiere.etat === 'on', ch = p.chauffage && (p.chauffage.diag === 'chauffe' || p.chauffage.etat === 'on' && p.chauffage.type === 'poele');
        return `<button class="${on ? 'on' : ''}" ${va('piece', p.id)}>${esc(court(p.nom))}<span><span class="pousse">${p.t ? deg(p.t) : ''}</span>${on ? ic('ampoule', 17, '#8A6A00', 2.2) : ''}${ch ? ic('feu', 17, '#B4561A') : ''}</span></button>`;
      }).join('')}</div></section>` : '';
    }).join('')}</div><div class="legende doux"><span>${ic('ampoule', 16, '#8A6A00', 2.2)}allumée</span><span>${ic('feu', 16, '#B4561A')}en chauffe</span></div>`;
  },
  piece(id) {
    const p = piece(id);
    if (!p) return ECRANS.accueil();
    const c = p.chauffage, w = p.chauffage_conso && p.chauffage_conso.w, v = p.ventilation;
    let ch = '';
    if (c && c.type === 'radiateur') {
      const e = !c.dispo ? 'Ne répond pas' : (c.diag === 'chauffe' ? 'Chauffe' : c.diag === 'arret' ? 'Éteint' : 'Au repos') + (w == null ? '' : ` · ${esc(w)} W`);
      ch = `<section class="carte"><div class="ligne">${ic('radiateur', 22, '#1E5A8A')}<h2 class="pousse">Radiateur</h2><span class="pastille ${!c.dispo ? 'ko' : c.diag === 'chauffe' ? 'chaud' : ''}">${e}</span></div>
        ${c.dispo ? modes(c.modes, c.mode, m => ({ type: 'mode', piece: p.id, valeur: m.valeur }), true) + '<div class="doux">La température se règle sur le radiateur, avec ▲ et ▼.</div>' : '<div class="doux">Vérifiez qu’il est sous tension.</div>'}</section>`;
    } else if (c && c.type === 'poele') ch = `<section class="carte">${poele(c, p)}<div class="doux">Il se règle sur son écran.</div></section>`;
    const vt = v ? `<section class="carte"><div class="ligne">${ic('vent', 22, '#1E7FAE')}<div class="pousse"><h2>Ventilation</h2><span class="doux">${v.ko ? 'Ne répond pas' : v.on ? 'En marche' : 'Arrêtée'}</span></div>
      ${v.ko ? '' : `<button class="inter" aria-label="Ventilation" aria-pressed="${v.on}" ${act({ type: 'ventilation', piece: p.id, valeur: v.on ? 'off' : 'on' })}><i></i></button>`}</div></section>` : '';
    return titre(esc(p.nom), p.t ? `${deg(p.t)}${p.h ? ' · ' + esc(p.h) + ' d’humidité' : ''}` : 'Pas de capteur') + horsLigne() + lumieres(p) + ch + vt +
      bas([['maison', esc((piece(ACCUEIL) || p).nom), va('accueil')], ['grille', 'Autres pièces', va('pieces')]]);
  },
  wifi() {
    const v = X.vis;
    if (!v) return titre('Bienvenue !', 'Lecture en cours…');
    const q = s => String(s).replace(/([\\;,:"])/g, '\\$1');
    return titre('Bienvenue !', 'Scannez avec l’appareil photo du téléphone') +
      `<section class="carte qr"><h2><i>1</i>Se connecter au WiFi</h2>${v.wifi_nom && v.wifi_cle ? qr(`WIFI:T:WPA;S:${q(v.wifi_nom)};P:${q(v.wifi_cle)};;`, 'QR code du WiFi') + `<div>Réseau : <b>${esc(v.wifi_nom)}</b></div>` : '<p>Le nom et la clé du WiFi sont sur l’étiquette de la box.</p>'}</section>
      <section class="carte qr"><h2><i>2</i>Ouvrir l’appli de la maison</h2>${qr(location.origin, 'QR code de l’appli')}<div>ou tapez <b>${esc(v.adresse || location.origin)}</b></div></section>`;
  },
};
function qr(txt, nom) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M'); q.addData(txt); q.make();
  const n = q.getModuleCount(), m = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  return `<svg width="178" height="178" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="${nom}" shape-rendering="crispEdges"><path d="${d}" fill="#0E2F3E"/></svg>`;
}

// ------------------------------------------------------------------ affichage
function rendre() {
  if (!X.etat) { if (X.ko > 2) $('#vue').innerHTML = '<p class="attente">La maison ne répond pas.<br>Nouvel essai en cours…</p>'; return; }
  const h = ECRANS[X.ecran[0]](X.ecran[1]);
  // On ne touche à la page que si quelque chose a changé : pas de clignotement, pas d'appui perdu.
  if (h !== X.html) { X.html = h; $('#vue').innerHTML = h; }
  if (!$('#veille').hidden) veille();
}
function veille() {
  const p = piece(ACCUEIL) || X.etat.pieces[0], h = heure(), m = +h.slice(-2);
  // Le bloc se décale chaque minute : évite de marquer l'écran.
  $('#veille').innerHTML = `<div style="transform:translate(${m % 5 - 2}vw,${(m % 7 - 3) * 2.500}vh)"><div class="h">${h}</div><div class="j">${jour()}</div><div class="t"><span><b>${deg(p.t)}</b>${esc(p.nom)}</span><span><b>${deg(X.etat.exterieur.t)}</b>Dehors</span></div></div>`;
}
function aller(...e) { X.ecran = e; X.html = ''; rendre(); $('#vue').scrollTop = 0; if (e[0] === 'wifi') visiteurs(); }
function echelle() {
  const l = innerWidth, h = innerHeight, k = Math.min(l / 375, h / 667), c = $('#cadre').style;
  c.width = l / k + 'px'; c.height = h / k + 'px'; c.transform = `scale(${k})`;
}
let tMsg;
function message(t) { const m = $('#message'); m.textContent = t; m.className = 'vu'; clearTimeout(tMsg); tMsg = setTimeout(() => { m.className = ''; }, 7000); }

// ------------------------------------------------------------------ réseau
async function lire(url, corps) {
  const a = new AbortController(), t = setTimeout(() => a.abort(), corps ? 20000 : 8000);
  try {
    const r = await fetch(url, Object.assign({ signal: a.signal }, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {}));
    const d = Date.parse(r.headers.get('Date'));
    if (d && Math.abs(d - Date.now() - X.decal) > 2000) X.decal = d - Date.now();
    const j = await r.json();
    if (!r.ok && !corps) throw new Error(r.status);
    return j;
  } finally { clearTimeout(t); }
}
let enCours = false;
async function rafraichir() {
  if (enCours) return;
  enCours = true;
  try {
    const e = await lire('/api/etat');
    if (X.version && e.version !== X.version) return location.reload();
    X.version = e.version; X.etat = e; X.ko = 0;
  } catch (e) { X.ko++; }
  enCours = false;
  if (!X.attend) rendre();
}
async function visiteurs() { try { X.vis = await lire('/api/visiteurs'); } catch (e) { X.vis = X.vis || {}; } rendre(); }
async function agir(a, b) {
  if (X.attend) return;
  X.attend = a; if (b) b.classList.add('attend');
  try { const r = await lire('/api/action', a); if (!r.ok) message(r.message || 'La commande n’a pas abouti.'); }
  catch (e) { message('La maison ne répond pas. Réessayez dans un instant.'); }
  X.attend = null; X.html = '';
  await rafraichir(); rendre();
}
function eteindre(ouvrir) {
  const d = $('#dialogue');
  d.className = ouvrir ? 'vu' : '';
  d.innerHTML = ouvrir ? `<div class="dlg" role="dialog" aria-label="Tout éteindre"><h2>Éteindre toutes les lumières ?</h2><p>Dans toute la maison, chambres comprises. Le chauffage ne change pas.</p><div class="bas"><button data-non>Annuler</button><button class="p" data-oui>Tout éteindre</button></div></div>` : '';
}

document.addEventListener('click', e => {
  X.touche = Date.now();
  // En veille, le premier toucher réveille seulement l'écran : il ne commande rien.
  if (!$('#veille').hidden) { $('#veille').hidden = true; e.preventDefault(); return; }
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.a) agir(JSON.parse(d.a), b);
  else if (d.va) aller(...d.va.split('/'));
  else if ('retour' in d) aller(X.ecran[0] === 'piece' ? 'pieces' : 'accueil');
  else if ('eteindre' in d) eteindre(true);
  else if ('non' in d) eteindre(false);
  else if ('oui' in d) { eteindre(false); agir({ type: 'maison_lumiere', valeur: 'off' }); }
});
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', echelle);
echelle(); rafraichir();
setInterval(rafraichir, LECTURE_MS);
setInterval(() => {
  const s = (Date.now() - X.touche) / 1000;
  if (s > RETOUR_S && X.ecran[0] !== 'accueil' && !X.attend) aller('accueil');
  if (s > RETOUR_S) eteindre(false);
  if (s > VEILLE_S && X.etat && $('#veille').hidden) { $('#veille').hidden = false; veille(); }
}, 1000);
