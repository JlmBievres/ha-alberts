/* Panneau mural du portail (http://<adresse>/panneau) : page autonome, pensée pour rester affichée des mois.
   ?piece=<id> change la pièce d'accueil (séjour par défaut). Aucun appareil n'est nommé ici :
   tout vient de /api/etat et les commandes passent par /api/action, comme pour le portail. */
'use strict';
const RETOUR_S = 120, VEILLE_S = 300, LECTURE_MS = 3000;
const ACCUEIL = new URLSearchParams(location.search).get('piece') || 'sejour';
const X = { etat: null, ko: 0, ecran: ['accueil'], touche: Date.now(), decal: 0, vis: null, version: null, attend: null, html: '', amb: {}, glisse: false, force: {} };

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
  vent: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8',
  maison: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  retour: 'M15 6l-6 6 6 6',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  suite: 'M9 6l6 6-6 6',
  nuage: 'M7 18a4.500 4.500 0 0 1 .4-9 6.300 6.300 0 0 1 12 2.300A3.500 3.500 0 0 1 18.500 18z',
  eclaircie: 'M8 6.500a3.500 3.500 0 0 1 6-1M9.500 1.500v1M3.500 4.500l.8.800M2 10h1M9 20a3.800 3.800 0 0 1 .3-7.600 5.400 5.400 0 0 1 10.300 2A3 3 0 0 1 19 20z',
  nuitnuage: 'M21 8.800A5.200 5.200 0 0 1 14.200 2a5.200 5.200 0 0 0-1.700 3.800M9 20a3.800 3.800 0 0 1 .3-7.600 5.400 5.400 0 0 1 10.300 2A3 3 0 0 1 19 20z',
  pluie: 'M7 14a4.200 4.200 0 0 1 .4-8.400 6 6 0 0 1 11.500 2.200A3.200 3.200 0 0 1 18 14zM8 17l-1 3.500M12.500 17l-1 3.500M17 17l-1 3.500',
  neige: 'M7 14a4.200 4.200 0 0 1 .4-8.400 6 6 0 0 1 11.500 2.200A3.200 3.200 0 0 1 18 14zM8 17.500h.01M12 19h.01M16 17.500h.01M9.500 21.500h.01M14.500 21.500h.01',
  brume: 'M4 8h16M6 12h14M4 16h12M8 20h12',
  orage: 'M7 14a4.200 4.200 0 0 1 .4-8.400 6 6 0 0 1 11.500 2.200A3.200 3.200 0 0 1 18 14M13 11.500l-3 5h4l-2.500 5',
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

const CIEL = { sunny: 'soleil', 'clear-night': 'lune', partlycloudy: 'eclaircie', cloudy: 'nuage', rainy: 'pluie', pouring: 'pluie', snowy: 'neige', 'snowy-rainy': 'neige', hail: 'neige', fog: 'brume', lightning: 'orage', 'lightning-rainy': 'orage', windy: 'vent', 'windy-variant': 'vent' };
const VENTS = ['du nord', 'du nord-est', 'd’est', 'du sud-est', 'du sud', 'du sud-ouest', 'd’ouest', 'du nord-ouest'];
const rond = t => { const v = parseFloat(String(t).replace(',', '.')); return isNaN(v) ? '—' : (Math.round(v) || 0) + '°'; };
const ciel = (c, t, w, nuit) => CIEL[c] ? ic(nuit && c === 'partlycloudy' ? 'nuitnuage' : nuit && c === 'sunny' ? 'lune' : CIEL[c], t, '', w || 1.8) : '';
const DIRS = ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ouest', 'Ouest', 'Nord-ouest'];
const duree = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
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

// ------------------------------------------------------------------ paysage
// Le dessin montre la maison : fenêtres jaunes = une lumière est allumée, fumée = un poêle est en marche,
// ciel selon l'heure du soleil, neige au sol de novembre à avril, flocons s'il neige.
const LAT = 44.95, LON = 6.7;
function soleil() {        // minutes du jour (UTC) : lever et coucher, à quelques minutes près
  const t = new Date(Date.now() + X.decal), j = (Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5;
  const r = Math.PI / 180, g = 2 * Math.PI * (j - 81) / 365, dec = 23.45 * r * Math.sin(g), eq = 9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g);
  const h = Math.acos((Math.sin(-0.833 * r) - Math.sin(LAT * r) * Math.sin(dec)) / (Math.cos(LAT * r) * Math.cos(dec))) / r * 4, midi = 720 - 4 * LON - eq;
  return { lever: midi - h, coucher: midi + h, m: t.getUTCHours() * 60 + t.getUTCMinutes(), mois: t.getUTCMonth() };
}
function moment() {
  const s = soleil();
  if (s.m < s.lever - 30 || s.m > s.coucher + 30) return 'nuit';
  return s.m < s.lever + 45 ? 'aube' : s.m > s.coucher - 60 ? 'soir' : 'jour';
}
const PALETTES = {      // ciel (3 teintes), sommets, neige des sommets, crêtes, pente, sapins
  jour: ['#1D5C8F', '#7FB2CF', '#F6D3B8', '#6F9DBC', '#F4F8FA', '#33698F', '#C9DCE6', '#173F4F'],
  aube: ['#35588A', '#B79BB8', '#FBC9A0', '#7C8FB4', '#FCE3DA', '#46628C', '#C4CFE0', '#1D3A50'],
  soir: ['#2B3F78', '#B8708C', '#FFB074', '#7A6F9E', '#FFD3BF', '#46497F', '#B9BBD6', '#1E2C4C'],
  nuit: ['#081624', '#12304A', '#25506C', '#23455F', '#8FB0C4', '#183850', '#1C3B51', '#0A1E2D'],
};
function paysage(h, o) {
  o = o || {};
  const m = o.moment || moment(), c = PALETTES[m], y = h - 330, E = X.etat, mois = soleil().mois, neige = mois >= 10 || mois <= 3, nuit = m === 'nuit';
  const lum = E.pieces.some(p => p.lumiere.etat === 'on'), fume = !o.titre && E.pieces.some(p => p.chauffage && p.chauffage.type === 'poele' && p.chauffage.etat === 'on');
  const pente = neige ? c[6] : { jour: '#8DB07C', aube: '#8FA583', soir: '#77856F', nuit: '#1D3B35' }[m], toit = neige ? (nuit ? '#C5D5DF' : '#FFFFFF') : '#5B3A26';
  const flocons = /neige/i.test(E.exterieur.condition || '') ? [30, 88, 131, 176, 214, 262, 301, 347, 60, 155, 235, 325, 15, 110, 285].map((x, i) => `<circle cx="${x}" cy="${20 + i * 67 % 250}" r="${2 + i % 2}"/>`).join('') : '';
  const etoiles = nuit && !flocons ? [[34, 112], [92, 96], [148, 74], [205, 108], [246, 62], [289, 118], [335, 92], [352, 40], [180, 30], [120, 44]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.2"/>`).join('') : '';
  const id = 'c' + m + h;
  return `<svg class="p" width="375" height="${h}" viewBox="0 ${-y} 375 ${h}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>
    <rect y="${-y - 1}" width="375" height="${h + 1}" fill="url(#${id})"/><g fill="#fff" opacity=".7">${etoiles}</g>
    <g transform="translate(66 14)"><path d="M-70 206L-36 168L0 200L38 176L66 192L112 128L139 158L170 104L206 146L231 132L268 178L300 156L340 196L375 176V330H-70Z" fill="${c[3]}"/><path d="M170 104L206 146L195 150L184 138L174 152L160 134L148 144ZM112 128L139 158L126 160L114 148L102 160L94 153Z" fill="${o.titre ? c[3] : c[4]}"/></g>
    <path d="M0 240L46 214L92 236L150 196L204 232L252 206L312 238L375 212V330H0Z" fill="${c[5]}"/><path d="M0 272C60 240 130 262 190 252S310 232 375 250V330H0Z" fill="${pente}"/>
    <path d="M22 284l11-34 11 34zM40 290l9-28 9 28zM4 292l9-26 9 26z${o.titre ? '' : 'M330 276l12-38 12 38zM350 284l10-30 10 30zM312 284l9-26 9 26z'}" fill="${c[7]}"/>
    <path d="M0 296C80 272 160 290 230 282S330 276 375 286V331H0Z" fill="${o.sol || (o.veille && !neige ? { jour: '#A9C795', aube: '#A5B596', soir: '#8C9882' }[m] : 'var(--sol)')}"/>
    <g${o.titre ? ' transform="translate(92 2)"' : ''}><path d="M205 254h62v36h-62z" fill="${nuit ? '#4A2E1C' : '#7A4A2B'}"/><path d="M205 276h62v14h-62z" fill="${nuit ? '#5B6670' : '#D8D3CB'}"/><path d="M250 228h8v17l-8-6z" fill="#5C5A58"/><path d="M196 257l40-27 40 27-4 5-36-24-36 24z" fill="${toit}"/>
    <path d="M214 260h13v11h-13zM245 260h13v11h-13z" fill="${lum ? '#FFCB4D' : nuit ? '#1B2B38' : '#33505F'}"/><path d="M231 274h11v16h-11z" fill="#3E2616"/>
    ${fume ? `<path d="M254 222c-7-9 8-12 1-23s9-14 3-27" fill="none" stroke="${nuit ? '#A9BFCC' : '#fff'}" stroke-width="6" stroke-linecap="round" opacity=".8"/>` : ''}</g><g fill="#fff" opacity=".9">${flocons}</g></svg>`;
}

// ------------------------------------------------------------------ blocs
const horsLigne = () => X.ko > 2 ? '<div class="hors">La maison ne répond pas. Nouvel essai en cours…</div>' : '';
const tete = (t, h) => `<header class="scene" style="height:${h}px">${paysage(h, { titre: true })}<div class="tt"><button class="retour" aria-label="Retour" data-retour>${ic('retour', 26, '', 2.6)}</button><h1>${t}</h1></div></header>${horsLigne()}`;
// Curseur d'intensité. La valeur choisie reste affichée quelques secondes, le temps que la lampe la confirme.
function curseur(cle, on, pct, nom, a) {
  const f = X.force[cle], v = f && Date.now() - f.t < 5000 ? f.v : on ? pct || 100 : 0;
  return `<div class="curseur"><input type="range" min="0" max="100" value="${v}" style="--v:${v}%" aria-label="Intensité ${esc(nom)}" data-cle="${esc(cle)}" data-glisse="${esc(JSON.stringify(a))}"><output>${v ? v + ' %' : ''}</output></div>`;
}
const intensite = p => curseur(p.id, p.lumiere.etat === 'on', p.lumiere.luminosite, p.nom, { type: 'piece_lumiere', piece: p.id });
const interrupteur = (on, nom, a) => `<button class="inter" aria-label="${esc(nom)}" aria-pressed="${on}" ${act(Object.assign({ valeur: on ? 'off' : 'on' }, a))}><i></i></button>`;
// Pièce qui n'a que de la lumière (escalier) : tout se commande depuis la liste des pièces.
const lumiereSeule = p => !p.t && !p.chauffage && !p.ventilation && !p.porte && !p.infos.length && !p.scenes.length && p.lumiere.etat !== 'none' && p.lumiere.nb_indispo < p.lumiere.nb;
function ligneDirecte(nom, on, variable, pct, cle, a, ko) {
  return `<div class="directe"><b>${esc(nom)}</b>${ko ? `<span class="pousse al" style="text-align:right">${ko}</span>` : (variable ? curseur(cle, on, pct, nom, a) : '<span class="pousse"></span>') + interrupteur(on, 'Lumière ' + nom, a)}</div>`;
}
function lumieres(p, nom) {
  const L = p.lumiere, on = L.etat === 'on', ko = L.nb_indispo === L.nb;
  if (L.etat === 'none') return `<section class="bloc"><h2>${nom}</h2><span class="doux">Pas de lumière pilotée : utilisez les interrupteurs.</span></section>`;
  if (!on) delete X.amb[p.id];
  if (ko) return `<section class="bloc"><h2>${nom}</h2><span class="doux">${X.etat.veille ? 'Maison en veille : les lumières reviendront à la mise en route.' : 'Les lumières ne répondent pas pour le moment.'}</span></section>`;
  return `<section class="bloc"><div class="ligne"><h2 class="pousse">${nom}</h2><button class="inter" aria-label="${nom}" aria-pressed="${on}" ${act({ type: 'piece_lumiere', piece: p.id, valeur: on ? 'off' : 'on' })}><i></i></button></div>
    ${!p.scenes.length && L.variable ? intensite(p) + (L.nb > 1 ? `<button class="lien" ${va('lampes', p.id)}>Régler lampe par lampe ${ic('suite', 16, '', 2.6)}</button>` : '') : ''}${p.scenes.map(g => (p.scenes.length > 1 ? `<span class="doux">${esc(g.titre === 'Scènes' ? 'Pièce' : g.titre)}</span>` : '') + `<div class="scenes${g.liste.length === 3 ? ' trois' : ''}">${g.liste.map(s =>
      `<button class="${X.amb[p.id] === s.id ? 'on' : ''}" ${act({ type: 'scene', piece: p.id, scene: s.id })}>${esc(s.nom)}</button>`).join('')}</div>`).join('')}${p.scenes.length ? p.lampes.filter(l => l.a_part).map(l => ligneDirecte(l.nom.replace(/^Lumière de l’(.)/, (m, c) => c.toUpperCase()), l.on, l.variable, l.luminosite, p.id + '/' + l.id, { type: 'lampe', piece: p.id, lampe: l.id }, l.sans_courant ? 'Prise coupée' : l.ko ? 'Ne répond pas' : '')).join('') : ''}</section>`;
}
function modes(liste, actif, action) {
  return `<div class="modes">${liste.map(m => {
    const s = MODES[m.valeur] || ['radiateur', '#56656F'], on = m.valeur === actif;
    return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" style="--c:${s[1]}" ${act(action(m))}>${ic(s[0], 24)}${esc(m.libelle)}</button>`;
  }).join('')}</div>`;
}
const chauffe = p => p.chauffage && (p.chauffage.diag === 'chauffe' || p.chauffage.type === 'poele' && p.chauffage.etat === 'on');
const etatRad = c => !c.dispo ? 'Ne répond pas' : c.diag === 'chauffe' ? 'Chauffe' : c.diag === 'arret' ? 'Éteint' : 'Au repos';

// ------------------------------------------------------------------ écrans
const ECRANS = {
  accueil() {
    const E = X.etat, p = piece(ACCUEIL) || E.pieces[0], c = p.chauffage || {}, infos = [];
    if (c.type === 'poele') infos.push(c.etat === 'on' ? 'Le poêle est en marche' : 'Poêle : ' + esc(c.libelle.toLowerCase()));
    else if (c.type === 'radiateur') infos.push('Radiateur : ' + etatRad(c).toLowerCase());
    const portes = E.portes || [], o = portes.filter(x => x.etat === 'ouverte'), i = portes.filter(x => x.etat === 'inconnu');
    if (portes.length) infos.push(o.length ? `<span class="al">${o.length > 1 ? 'Portes d’entrée ouvertes' : esc(o[0].nom) + ' ouverte'}</span>` : i.length ? '<span class="al">Porte : état inconnu</span>' : 'Portes fermées');
    if (E.eau_chaude && E.eau_chaude.etat === 'coupe') infos.push('<span class="al">Eau chaude coupée</span>');
    const h = (infos.length > 2 ? 298 : 318) - (p.lampes.some(l => l.a_part) ? 34 : 0);
    return `<header class="scene" style="height:${h}px">${paysage(h)}<div class="heure">${heure()}</div><div class="jour">${jour()}</div><button class="dehors" aria-label="Dehors ${deg(E.exterieur.t)}. Voir la météo" ${va('meteo')}><b>${ciel(E.exterieur.cond, 26)}${deg(E.exterieur.t)}</b><span>Météo ${ic('suite', 14, '', 2.6)}</span></button></header>${horsLigne()}
      <div class="mesure"><h1 aria-label="${esc(p.nom)}">${deg(p.t)}</h1><div>${infos.join('<br>')}</div></div>
      ${lumieres(p, 'Lumières du ' + esc(p.nom.toLowerCase()))}
      <nav class="barre">${[['grille', 'Pièces', va('pieces')], ['radiateur', 'Chauffage', va('chauffage')], ['wifi', 'WiFi et appli', va('wifi')], ['marche', 'Tout éteindre', 'data-eteindre']].map(b => `<button ${b[2]}>${ic(b[0], 25, '', 1.8)}${b[1]}</button>`).join('')}</nav>`;
  },
  pieces() {
    const connues = NATURES.map(n => n[0]);
    return tete('Les pièces', 134) + `<div class="groupes">${NATURES.map(n => {
      const l = X.etat.pieces.filter(p => (connues.includes(p.nature) ? p.nature : 'autre') === n[0]), t = l.filter(p => !lumiereSeule(p));
      return l.length ? `<section><h2>${n[1]}</h2><div class="tuiles" style="grid-template-columns:repeat(${Math.min(3, t.length) || 1},1fr)">${t.map(p =>
        `<button class="${p.lumiere.etat === 'on' ? 'on' : ''}" ${va('piece', p.id)}>${esc(court(p.nom))}<span>${p.t ? deg(p.t) : ''}${chauffe(p) ? `<i class="feu">${ic('feu', 20, '', 2.2)}</i>` : ''}</span></button>`).join('')}</div>${l.filter(lumiereSeule).map(p =>
        ligneDirecte(p.nom, p.lumiere.etat === 'on', p.lumiere.variable, p.lumiere.luminosite, p.id, { type: 'piece_lumiere', piece: p.id })).join('')}</section>` : '';
    }).join('')}<div class="doux" style="text-align:center;font-size:14px">En jaune : lumière allumée</div></div>`;
  },
  lampes(id) {
    const p = piece(id);
    if (!p) return ECRANS.accueil();
    return tete(esc(p.nom), p.lampes.length > 4 ? 126 : 150) + `<section class="bloc lampes${p.lampes.length > 4 ? ' serre' : ''}">${p.lampes.map(l => {
      const a = { type: 'lampe', piece: p.id, lampe: l.id }, ko = l.ko || l.sans_courant;
      return `<div><div class="ligne"><h2 class="pousse">${esc(l.nom)}</h2>${ko ? `<span class="doux">${l.sans_courant ? 'Prise coupée' : 'Ne répond pas'}</span>` : interrupteur(l.on, l.nom, a)}</div>
        ${!ko && l.variable ? curseur(p.id + '/' + l.id, l.on, l.luminosite, l.nom, a) : ''}</div>`;
    }).join('')}</section>`;
  },
  piece(id) {
    const p = piece(id);
    if (!p) return ECRANS.accueil();
    const c = p.chauffage, v = p.ventilation, serre = p.scenes.length > 1 || v;
    let ch = '';
    if (c && c.type === 'radiateur') ch = `<section class="bloc"><div class="ligne"><h2 class="pousse">Radiateur</h2><span class="${c.dispo ? 'doux' : 'al'}">${etatRad(c)}</span></div>
      ${c.dispo ? modes(c.modes, c.mode, m => ({ type: 'mode', piece: p.id, valeur: m.valeur })) : '<span class="doux">Vérifiez qu’il est sous tension.</span>'}</section>`;
    else if (c && c.type === 'poele') ch = `<section class="bloc"><div class="ligne"><h2 class="pousse">Poêle</h2><span class="doux">${esc(c.libelle)}</span></div><span class="doux">Il se règle sur son écran.</span></section>`;
    const vt = v ? `<section class="bloc"><div class="ligne"><h2 class="pousse">Ventilation</h2>${v.ko ? '<span class="al">Ne répond pas</span>' : `<button class="inter" aria-label="Ventilation" aria-pressed="${v.on}" ${act({ type: 'ventilation', piece: p.id, valeur: v.on ? 'off' : 'on' })}><i></i></button>`}</div></section>` : '';
    return tete(esc(p.nom), serre ? 150 : 190) + `<div class="mesure petite"><b>${p.t ? deg(p.t) : ''}</b><div>${p.t ? (p.h ? esc(p.h) + ' d’humidité' : '') : 'Pas de capteur de température'}</div></div>${lumieres(p, 'Lumières')}${ch}${vt}`;
  },
  chauffage() {
    const E = X.etat, M = E.maison_chauffage, r = E.pieces.filter(p => p.chauffage && p.chauffage.type === 'radiateur');
    return tete('Chauffage', 138) + (M ? `<section class="bloc" style="padding-top:4px"><h2>Tous les radiateurs</h2>${M.mixte ? '<span class="doux">Les réglages diffèrent selon les pièces. Un mode choisi ici s’applique partout.</span>' : ''}
      ${modes(M.options.map((o, k) => ({ option: o, valeur: M.valeurs[k], libelle: M.libelles[k] })), M.mode && M.valeurs[M.options.indexOf(M.mode)], m => ({ type: 'maison_mode', valeur: m.option }))}</section>` : '') +
      `<section class="bloc"><div class="rads">${r.map(p => `<button ${va('piece', p.id)}><span class="pousse">${esc(p.nom)}</span>${chauffe(p) ? `<i class="feu">${ic('feu', 19, '', 2.2)}</i>` : ''}<span class="m${p.chauffage.dispo ? '' : ' al'}">${p.chauffage.dispo ? esc(p.chauffage.libelle) : 'Ne répond pas'}</span>${ic('suite', 16, '', 2.4)}</button>`).join('')}</div></section>`;
  },
  meteo(onglet) {
    const M = X.met;
    if (!M || !M.jours) return tete('Météo', 138) + `<p class="attente">${M ? 'Météo indisponible pour le moment.' : 'Lecture de la météo…'}</p>`;
    const n = +date({ day: 'numeric' }), S = M.soleil || {}, vig = M.vigilance && !/vert|green|unknown|unavailable/i.test(M.vigilance);
    const vent = M.vent ? `Vent ${M.vent_dir == null ? '' : VENTS[Math.round(M.vent_dir / 45) % 8] + ', '}${esc(M.vent)} km/h` : '';
    const h = S.h || {}, nuit = t => h.lever != null && h.coucher != null && (t < h.lever || t > h.coucher), solaire = onglet === 'soleil' && h.lever != null && h.coucher != null && h.midi != null;
    const haut = tete('Météo', 126) + `<div class="onglets"><button class="${solaire ? '' : 'on'}" aria-pressed="${!solaire}" ${va('meteo')}>Prévisions</button><button class="${solaire ? 'on' : ''}" aria-pressed="${solaire}" ${va('meteo', 'soleil')}>Soleil</button></div>`;
    if (solaire) return haut + soleilJour(S, h);
    return haut + `<div class="mesure petite met"><b>${ciel(M.cond, 46, 1.6, nuit(h.maintenant))}${deg(M.t)}</b><div><b>${esc(M.cond_txt || '')}</b><br>${vent}${vig ? `<br><span class="al">Vigilance ${esc(M.vigilance.toLowerCase())}</span>` : ''}</div></div>
      <section class="bloc"><div class="heures">${M.heures.map(x => `<div><span class="doux">${esc(x.h)}</span>${ciel(x.cond, 26, 0, nuit(parseInt(x.h, 10)))}<b>${rond(x.t)}</b><span class="mm">${parseFloat(String(x.mm).replace(',', '.')) > 0 ? esc(x.mm) + ' mm' : ''}</span></div>`).join('')}</div></section>
      <section class="bloc"><div class="rads jours">${M.jours.map(j => `<div><b class="pousse">${+j.j.split(' ')[1] === n ? 'Aujourd’hui' : esc(j.j)}</b><span class="mm">${parseFloat(String(j.mm).replace(',', '.')) > 0 ? esc(j.mm) + ' mm' : ''}</span>${ciel(j.cond, 24)}<span class="mi">${deg(j.min)}</span><b class="ma">${deg(j.max)}</b></div>`).join('')}</div></section>`;
  },
  wifi() {
    const v = X.vis, q = s => String(s).replace(/([\\;,:"])/g, '\\$1');
    // Même écriture que le partage WiFi d'Android (S, T, P, H) : c'est celle que tous les téléphones lisent.
    return tete('Bienvenue !', 126) + (!v ? '' : `<div class="qrs"><section class="w"><h2>1. Se connecter au WiFi</h2>${v.wifi_nom && v.wifi_cle ? qr(`WIFI:S:${q(v.wifi_nom)};T:WPA;P:${q(v.wifi_cle)};H:false;;`, 'QR code du WiFi', 180) +
      `<div>Réseau <b>${esc(v.wifi_nom)}</b></div><div class="cle"><span>Clé</span> <b>${esc(v.wifi_cle)}</b></div><div class="doux">Le code ne marche pas ? Tapez la clé.</div>` : '<p>Le nom et la clé sont sur l’étiquette de la box.</p>'}</section>
      <section><h2>2. Ouvrir l’appli de la maison</h2>${qr(location.origin, 'QR code de l’appli', 132)}<div>ou tapez <b>${esc((v.adresse || location.origin).replace(/^http:\/\//, ''))}</b></div></section></div>`);
  },
};
// Course du soleil : même calcul que la carte « Soleil aujourd'hui » du portail, dessinée pour le petit écran.
function soleilJour(S, h) {
  const d = new Date(Date.now() + X.decal), n = +date({ hour: '2-digit', hourCycle: 'h23' }).replace(/\D/g, '') + d.getUTCMinutes() / 60;
  const W = 335, hor = 108, w = 2 * Math.PI / 24, c0 = Math.cos(w * (h.midi - h.lever)), K = 88 / (1 - c0);
  const y = t => { const e = Math.cos(w * (t - h.midi)) - c0; return hor - (e > 0 ? K * e : 42 * e / (1 + c0)); }, x = t => t / 24 * W;
  const arc = (a, b) => { let p = `M${x(a)} ${hor}`; for (let i = 0; i <= 48; i++) { const t = a + (b - a) * i / 48; p += `L${x(t).toFixed(1)} ${y(t).toFixed(1)}`; } return p + `L${x(b)} ${hor}Z`; };
  const jour = n > h.lever && n < h.coucher, sx = x(n), sy = y(n), lab = Math.max(20, Math.min(W - 20, jour ? sx + (n > h.midi ? 34 : -34) : sx));
  const cote = (t, v) => `<div><span class="doux">${t}</span><b>${esc(v || '—')}</b></div>`;
  return `<div class="cotes deux">${cote('Lever du soleil', S.lever)}${cote('Coucher du soleil', S.coucher)}</div>
    <svg class="course" width="335" height="156" viewBox="0 0 335 156" role="img" aria-label="Lever à ${esc(S.lever)}, coucher à ${esc(S.coucher)}">
      <path d="${arc(0, h.lever)}${arc(h.coucher, 24)}" class="n"/><path d="${arc(h.lever, h.coucher)}" class="a"/>${jour ? `<path d="${arc(h.lever, n)}" class="j"/>` : ''}
      <path d="M0 ${hor}H${W}" class="l"/>${jour ? `<circle cx="${sx}" cy="${sy}" r="17" fill="#FFCB4D" opacity=".35"/><circle cx="${sx}" cy="${sy}" r="10.500" fill="#FFCB4D" stroke="#D99A00" stroke-width="1.500"/>` : `<circle cx="${sx}" cy="${sy}" r="8" class="m"/>`}
      <text x="${lab}" y="${jour ? Math.max(12, sy - 14) : sy - 14}" text-anchor="middle">${heure()}</text></svg>
    <div class="cotes trois">${cote('Aube', S.aube)}${cote('Midi solaire', S.midi)}${cote('Crépuscule', S.crepuscule)}</div>
    <div class="faits">${cote('Durée du jour', duree(h.coucher - h.lever))}${jour ? cote('Coucher dans', duree(h.coucher - n)) : cote('Lever dans', duree((h.lever - n + 24) % 24))}
      ${cote('Hauteur', S.hauteur == null ? '' : String(Math.round(S.hauteur * 10) / 10).replace('.', ',') + '°')}${cote('Direction', S.azimut == null ? '' : DIRS[Math.round(S.azimut / 45) % 8])}</div>`;
}
function qr(txt, nom, t) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M'); q.addData(txt); q.make();
  const n = q.getModuleCount(), m = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  return `<svg width="${t}" height="${t}" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="${nom}" shape-rendering="crispEdges"><path d="${d}" fill="#0E2F3E"/></svg>`;
}

// ------------------------------------------------------------------ affichage
function rendre() {
  if (!X.etat) { if (X.ko > 2) $('#vue').innerHTML = '<p class="attente">La maison ne répond pas.<br>Nouvel essai en cours…</p>'; return; }
  $('#cadre').className = moment() === 'nuit' ? 'nuit' : '';
  const h = ECRANS[X.ecran[0]](X.ecran[1]);
  // On ne touche à la page que si quelque chose a changé : pas de clignotement, pas d'appui perdu.
  if (h !== X.html && !X.glisse) { X.html = h; $('#vue').innerHTML = h; }
  if (!$('#veille').hidden) veille();
}
function veille() {
  const p = piece(ACCUEIL) || X.etat.pieces[0], h = heure(), m = +h.slice(-2), q = moment(), nuit = q === 'nuit';
  // La nuit, écran sombre ; le jour, le ciel du moment (aube, jour, soir), dans la teinte du haut du paysage.
  $('#veille').style.background = nuit ? '' : PALETTES[q][0];
  // Le bloc se décale chaque minute : évite de marquer l'écran.
  $('#veille').innerHTML = `${paysage(nuit ? 330 : 400, nuit ? { moment: q, sol: '#0D2233' } : { moment: q, veille: true })}<div${nuit ? '' : ' class="clair"'} style="transform:translate(${m % 5 - 2}vw,${m % 7 - 3}vh)"><b class="h">${h}</b>${jour()}<span class="t">${esc(p.nom)} <b>${deg(p.t)}</b>, dehors <b>${deg(X.etat.exterieur.t)}</b></span></div>`;
}
function aller(...e) { X.ecran = e; X.html = ''; rendre(); $('#vue').scrollTop = 0; if (e[0] === 'wifi') visiteurs(); if (e[0] === 'meteo') meteo(); }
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
async function meteo() {
  if (X.met && X.met.jours && Date.now() - X.met._t < 600000) return;
  try { X.met = await lire('/api/meteo'); X.met._t = Date.now(); } catch (e) { X.met = X.met || {}; }
  rendre();
}
async function visiteurs() { try { X.vis = await lire('/api/visiteurs'); } catch (e) { X.vis = X.vis || {}; } rendre(); }
// Curseurs : la commande part quand on lève le doigt.
document.addEventListener('input', e => {
  const g = e.target;
  if (!g.dataset || !g.dataset.glisse) return;
  X.glisse = true; X.touche = Date.now();
  g.style.setProperty('--v', g.value + '%'); g.parentElement.querySelector('output').textContent = +g.value ? g.value + ' %' : 'Éteint';
});
document.addEventListener('change', e => {
  const g = e.target;
  if (!g.dataset || !g.dataset.glisse) return;
  X.glisse = false;
  const a = JSON.parse(g.dataset.glisse), v = +g.value;
  X.force[g.dataset.cle] = { v, t: Date.now() + 15000 };
  if (!v) a.valeur = 'off'; else if (a.type === 'lampe') Object.assign(a, { valeur: 'on', luminosite: v }); else Object.assign(a, { valeur: 'luminosite', pct: v });
  agir(a, null, g.dataset.cle);
});
async function agir(a, b, cle) {
  if (X.attend) return;
  X.attend = a; if (b) b.classList.add('attend');
  try { const r = await lire('/api/action', a); if (r.ok && a.type === 'scene') X.amb[a.piece] = a.scene; else if (a.type === 'piece_lumiere') delete X.amb[a.piece];
    if (!r.ok) message(r.message || 'La commande n’a pas abouti.'); }
  catch (e) { message('La maison ne répond pas. Réessayez dans un instant.'); }
  X.attend = null; X.html = '';
  if (cle) X.force[cle].t = Date.now() - 2000; else X.force = {};
  await rafraichir(); rendre();
}
function eteindre(ouvrir) {
  const d = $('#dialogue');
  d.className = ouvrir ? 'vu' : '';
  d.innerHTML = ouvrir ? `<div class="dlg" role="dialog" aria-label="Tout éteindre"><h2>Éteindre toutes les lumières ?</h2><p>Dans toute la maison, chambres comprises. Le chauffage ne change pas.</p><div class="scenes"><button data-non>Annuler</button><button class="p" data-oui>Tout éteindre</button></div></div>` : '';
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
  else if ('retour' in d) X.ecran[0] === 'lampes' ? aller('piece', X.ecran[1]) : aller(X.ecran[0] === 'piece' ? 'pieces' : 'accueil');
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
