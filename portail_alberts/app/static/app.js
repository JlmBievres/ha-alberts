/* Portail Les Alberts, version simple : interface voyageurs (aucune bibliothèque externe).
   Routage par l'adresse (#/...) : le bouton « retour » du navigateur fonctionne. */
'use strict';

// ------------------------------------------------------------------ état
const S = {
  etat: null, prises: null, meteo: null, guide: null,
  horsLigne: false, derniere: 0, essai: 0, glisse: false,
  recherche: '', dep: null, pile: 0,
};
try { S.guide = JSON.parse(localStorage.getItem('alberts.guide') || 'null'); } catch (e) { /* stockage indisponible */ }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attrJ = o => esc(JSON.stringify(o));
const $ = s => document.querySelector(s);
const local = {
  get(k) { try { return JSON.parse(localStorage.getItem('alberts.' + k) || '[]'); } catch (e) { return []; } },
  set(k, v) { try { localStorage.setItem('alberts.' + k, JSON.stringify(v)); } catch (e) { /* ignoré */ } },
};

// ------------------------------------------------------------------ icônes (traits)
const P = {
  maison: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  chauffage: 'M12 3v10.5a3.5 3.5 0 1 1-4 0V5a2 2 0 0 1 4 0M16 7h4M16 11h4',
  lumieres: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  meteo: 'M7 18a5 5 0 0 1 .5-10 7 7 0 0 1 13 2.5A4 4 0 0 1 19 18z',
  arrivee: 'M10 17l5-5-5-5M15 12H3M14 3h6v18h-6',
  depart: 'M15 17l5-5-5-5M20 12H8M10 3H4v18h6',
  guide: 'M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z',
  retour: 'M15 18l-6-6 6-6',
  goutte: 'M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  porte: 'M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12h.01',
  flamme: 'M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8zM5 21h14',
  lune: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  ok: 'M7 12.5l3.2 3L17 9',
  alerte: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  horloge: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  ampoule: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  loupe: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5',
  tel: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  vent: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8',
  prise: 'M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4',
  soleil: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  feuille: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l8-8',
  flocon: 'M12 2v20M4 6l16 12M20 6L4 18M9 3l3 3 3-3M9 21l3-3 3 3',
  eclair: 'M13 3 5 14h6l-1 7 8-11h-6z',
  valide: 'M5 12.5l4.5 4.5L19 7.5',
  thermoMoins: 'M9 14.5V5a2.5 2.5 0 0 1 5 0v9.5a4.5 4.5 0 1 1-5 0zM17.5 8h4.5',
  marche: 'M12 3v8M7 6.5a7.5 7.5 0 1 0 10 0',
  suite: 'M9 6l6 6-6 6',
  canape: 'M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 3 1.700V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3.300A2 2 0 0 1 3 11zM5 19v2M19 19v2',
  lit: 'M3 5v15M3 17h18M21 20v-6a3 3 0 0 0-3-3h-8v6M6.500 10.500a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z',
  douche: 'M4 21V7a4 4 0 0 1 8 0M8 11a4 4 0 0 1 8 0zM9 14.500v1.500M12 14.500v1.500M15 14.500v1.500M9 19v1.500M12 19v1.500M15 19v1.500',
  outil: 'M14.700 6.300a4.500 4.500 0 0 0-5.900 5.700L3.500 17.300a2.200 2.200 0 0 0 3.200 3.200l5.300-5.300a4.500 4.500 0 0 0 5.700-5.900l-2.900 2.900-2.900-.700-.700-2.900z',
  pause: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 9v6M14 9v6',
  feu: 'M12 3c.8 3.2 5 5.4 5 10.2A5 5 0 0 1 7 13.2c0-2 1-3.2 2-4.2.2 1.5 1 2.3 1.8 2.5C11.4 8.8 10.8 6 12 3z',
  envoyer: 'M12 19V5M6 11l6-6 6 6',
  bulle: 'M4 5h16v11h-9l-5 4v-4H4zM8.500 9h7M8.500 12h4.500',
  croix: 'M6 6l12 12M18 6L6 18',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
};
const ic = (n, t = 22, c = 'currentColor', w = 2) =>
  `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || ''}"></path></svg>`;
const LOGO = `<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0E2F3E"/><stop offset=".55" stop-color="#17506A"/><stop offset="1" stop-color="#2FA6DA"/></linearGradient><clipPath id="lcA"><rect width="40" height="40" rx="10"/></clipPath></defs><g clip-path="url(#lcA)"><rect width="40" height="40" fill="url(#lgA)"/><circle cx="29" cy="11" r="4" fill="#F8C81E"/><path d="M-2 32L9 20L13 24L19 17L27 26L32 22L42 31V42H-2Z" fill="#7FCBEA" opacity=".55"/><path d="M-2 40V34L10 25L14 28L21 15L28 24L31 22L42 33V40Z" fill="#fff"/><path d="M21 15L19.4 22L21.6 20.6L20.6 26.5L23.6 20.2Z" fill="#17506A" opacity=".28"/></g></svg>`;
const FLECHE = `<svg class="fleche" width="64" height="64" viewBox="0 0 60 60" fill="none" stroke="#fff" stroke-width="2.2" aria-hidden="true"><path d="M14 6a6 6 0 0 0-6 6v36a4 4 0 0 0 4 4h36a6 6 0 0 0 0-12H28l24-24a6 6 0 0 0-8.5-8.5L20 31.5V12a6 6 0 0 0-6-6z"/></svg>`;

// ------------------------------------------------------------------ réseau
async function api(chemin, corps) {
  const r = await fetch(chemin, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok && !corps) throw new Error(d.erreur || r.status);
  return d;
}

async function rafraichir() {
  try {
    S.etat = await api('/api/etat');
    S.derniere = Date.now(); S.horsLigne = false;
    // Nouvelle version installée : la page se recharge seule (évite les anciens onglets qui tournent en boucle)
    if (S.etat.version) { S.version = S.version || S.etat.version; if (S.etat.version !== S.version) return location.reload(); }
  } catch (e) {
    S.horsLigne = true; S.essai = 20;
  }
  if (!S.glisse && !document.querySelector('.dialogue')) rendre(false);
}

async function charger(cle, url, duree) {
  const v = S[cle];
  if (v && Date.now() - v._t < duree) return v;
  try { const d = await api(url); d._t = Date.now(); S[cle] = d; return d; } catch (e) { return v; }
}

/* Chargement en arrière-plan : renvoie tout de suite la valeur connue (ou rien),
   lance la lecture si besoin et réaffiche la vue à l'arrivée des données. */
function enFond(cle, url, duree) {
  const v = S[cle];
  if ((v && Date.now() - v._t < duree) || S['_' + cle]) return v;
  S['_' + cle] = true;
  api(url).then(d => { d._t = Date.now(); S[cle] = d; }, () => { if (!S[cle]) S[cle] = { _t: Date.now(), _ko: true }; })
    .finally(() => { delete S['_' + cle]; const r = route().r; if (['radiateur', 'appareil', 'piece'].includes(r)) rendre(false); else if (['temperatures', 'temperature'].includes(r)) rendre(false, true); });
  return v;
}
const urlRad = (id, mois, app) => `/api/radiateur?piece=${encodeURIComponent(id)}${mois ? '&mois=' + mois : ''}${app ? '&appareil=' + encodeURIComponent(app) : ''}`;
const euro = (kwh, prix) => kwh == null ? '' : (kwh * prix).toFixed(2).replace('.', ',') + ' €';

async function chargerGuide() {
  try {
    S.guide = await api('/api/guide');
    try { localStorage.setItem('alberts.guide', JSON.stringify(S.guide)); } catch (e) { /* stockage plein ou interdit */ }
  } catch (e) { /* on garde la copie locale */ }
  return S.guide;
}

// ------------------------------------------------------------------ actions
async function agir(a, bouton) {
  S.occupe = true;
  try {
    const r = await api('/api/action', a);
    if (!r.ok) toast(r.message || 'La commande n’a pas abouti.', a);
  } catch (e) {
    toast('La maison ne répond pas. Réessayez dans un instant.', a);
  }
  S.occupe = false;
  await rafraichir();
}

function toast(msg, a) {
  const c = $('#calque');
  c.querySelector('.toast')?.remove();
  const d = document.createElement('div');
  d.className = 'toast'; d.setAttribute('role', 'alert');
  d.innerHTML = `${ic('alerte', 28, '#F08A5D', 2.2)}<div style="flex:1"><b>Ça n’a pas marché</b><p style="opacity:.85;margin:2px 0 10px">${esc(msg)}</p>
    <div class="boutons">${a ? `<button class="bouton" data-reessayer>Réessayer</button>` : ''}<a class="bouton" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.5)" href="#/guide">Que faire ?</a></div></div>
    <button class="fermer" aria-label="Fermer">×</button>`;
  d.querySelector('.fermer').onclick = () => d.remove();
  const re = d.querySelector('[data-reessayer]');
  if (re) re.onclick = () => { d.remove(); agir(a); };
  c.appendChild(d);
  setTimeout(() => d.remove(), 15000);
}

document.addEventListener('click', e => {
  const r = e.target.closest('a.retour');
  if (r && S.pile > 1) { e.preventDefault(); history.back(); return; }
  const b = e.target.closest('[data-a]');
  if (b) {
    e.preventDefault(); e.stopPropagation();
    // Réponse visuelle immédiate, sans attendre Home Assistant
    if (b.classList.contains('inter')) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    else if (b.parentElement.matches('.modes4,.modes6,.segment')) { b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }
    agir(JSON.parse(b.dataset.a), b); return;
  }
  const dp = e.target.closest('[data-dep]');
  if (dp) { e.preventDefault(); depannageChoix(JSON.parse(dp.dataset.dep)); }
});
// Curseurs d'intensité : l'ordre part quand on relâche le curseur
document.addEventListener('change', e => {
  const g = e.target.closest('[data-glisse]');
  if (g) { S.glisse = false; const a = JSON.parse(g.dataset.glisse); a[a.type === 'lampe' ? 'luminosite' : 'pct'] = +g.value; agir(a); }
});
document.addEventListener('input', e => {
  const g = e.target.closest('[data-glisse]');
  if (g) { S.glisse = true; const o = g.parentElement.querySelector('output'); if (o) o.textContent = g.value + ' %'; }
  if (e.target.id === 'recherche') { S.recherche = e.target.value; rendreListeGuide(); }
});

// ------------------------------------------------------------------ routage
const route = () => { const [r = '', a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/'); return { r, a: decodeURIComponent(a), b }; };
window.addEventListener('hashchange', () => { S.pile++; rendre(true); });
const MENU = [['', 'maison', 'Maison', 'bleu'], ['lumieres', 'lumieres', 'Lumières', 'bleu'], ['energie', 'eclair', 'Énergie', 'violet'], ['temperatures', 'chauffage', 'Températures', 'bleu', 'Temp.'], ['meteo', 'meteo', 'Météo', 'violet'],
  ['guide', 'guide', 'Guide', 'jaune'], ['prises', 'prise', 'Prises', 'ardoise']];
const ACTIF = { '': '', piece: '', radiateur: '', appareil: '', lumieres: 'lumieres', energie: 'energie', temperatures: 'temperatures', temperature: 'temperatures', meteo: 'meteo', guide: 'guide', depannage: 'guide', prises: 'prises' };
function menu(r) {
  const actif = ACTIF[r] ?? '';
  $('#menu').innerHTML = `<a class="marque" href="#/">${LOGO}<span><b>Les Alberts</b><small>MONTGENÈVRE</small></span></a>` +
    MENU.map(([h, i, l, c]) => `<a class="it s-${c}${h === actif ? ' on' : ''}" href="#/${h}"${h === actif ? ' aria-current="page"' : ''}>${ic(i, 24)}${l}</a>`).join('');
  $('#onglets').innerHTML = MENU.map(([h, i, l, c, court]) => `<a class="s-${c}${h === actif ? ' on' : ''}" href="#/${h}"${court ? ` aria-label="${l}"` : ''}>${ic(i)}${court || l}</a>`).join('');
}
const VUES = { '': accueil, piece: vuePiece, radiateur: vueRadiateur, appareil: vueAppareil, lumieres: vueLumieres, energie: vueEnergie, temperatures: vueTemperatures, temperature: vueTemperature, meteo: vueMeteo, guide: vueGuide, depannage: vueDepannage, prises: vuePrises };
const STATIQUES = new Set(['energie', 'guide', 'depannage', 'meteo', 'temperatures', 'temperature']);

async function rendre(nouvelle = true, force = false) {
  const { r, a, b } = route();
  if (!nouvelle && !force && STATIQUES.has(r)) return;
  menu(r);
  const v = VUES[r] || accueil;
  if (!S.etat && !STATIQUES.has(r)) {
    $('#vue').innerHTML = S.horsLigne ? horsLigneComplet() : '<div class="chargement">Lecture de la maison…</div>';
    return;
  }
  const html = await v(a, b);
  const y = window.scrollY;
  $('#vue').innerHTML = (S.horsLigne && !STATIQUES.has(r) ? bandeHorsLigne() : '') + html;
  if (nouvelle) { window.scrollTo(0, 0); $('#vue').focus({ preventScroll: true }); } else window.scrollTo(0, y);
  if (S.horsLigne && !STATIQUES.has(r)) $('#vue').querySelectorAll('button,[data-a],input').forEach(x => x.closest('.horsligne') || x.setAttribute('disabled', ''));
}

// ------------------------------------------------------------------ morceaux communs
// ------------------------------------------------------------------ morceaux communs
function bandeau(sec, sur, titre, { retour, droite = '', grand = false } = {}) {
  return `<header class="bandeau ${sec}${grand ? ' grand' : ''}">
    ${retour ? `<a class="retour" href="${retour}" aria-label="Retour">${ic('retour', 20, 'currentColor', 2.4)}</a>` : ''}
    <h1><span class="sur">${esc(sur)}</span>${titre}</h1>${droite}</header>`;
}
const heure = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
function bandeHorsLigne() {
  return `<div class="horsligne">${ic('alerte', 24, '#F8C81E')}<div style="flex:1"><b>La maison ne répond pas.</b>
    Valeurs de ${S.derniere ? heure(S.derniere) : '—'}, commandes en pause. Nouvel essai automatique.</div>
    <button class="bouton" onclick="rafraichir()">Réessayer</button><a class="bouton" href="#/guide">Ouvrir le guide</a></div>`;
}
function horsLigneComplet() {
  return bandeau('gris', 'Connexion à la maison', 'La maison ne répond pas') + `<div class="carte">
    <h2>Les commandes sont en pause</h2><p class="doux" style="margin-bottom:12px">Le portail n’arrive pas à joindre Home Assistant. Le chauffage et les automatismes continuent de fonctionner seuls.</p>
    <ol style="line-height:1.7;padding-left:22px;margin:0"><li><b>Attendez 5 minutes</b> : la box redémarre peut-être.</li><li><b>Les lumières marchent-elles ?</b> Sinon, c’est une coupure de courant.</li>
    <li><b>Votre téléphone est-il sur le WiFi de la maison ?</b></li><li>Toujours rien : appelez le propriétaire.</li></ol>
    <div class="boutons" style="margin-top:14px"><button class="bouton sombre" onclick="rafraichir()">Réessayer</button><a class="bouton" href="#/depannage/courant">Plus de courant ?</a><a class="bouton" href="#/guide">Ouvrir le guide</a></div></div>`;
}
function inter(on, label, a, taille = '') {
  return `<button class="inter${taille}" aria-label="${esc(label)}" aria-pressed="${on}" data-a='${attrJ(a)}'></button>`;
}

// ------------------------------------------------------------------ une question sur la maison ?
// Sur l'accueil, un bouton ; il ouvre une fenêtre avec le fil des questions et la zone de saisie.
// La dictée se fait avec le micro du clavier. La fenêtre vit hors de #vue : l'actualisation de la page ne la touche pas.
S.dem = { suite: null, attente: false, fermee: 0 };
const EXEMPLES = [['depart', 'Je pars, je dois faire quoi ?'], ['flamme', 'Le poêle est arrêté et j’ai froid'], ['wifi', 'Quel est le code WiFi ?'], ['goutte', 'Je n’ai pas d’eau chaude']];
function zoneQuestion() {
  if (!S.etat.demander) return '';
  return `<button class="q-ouvrir" data-dem="ouvrir" aria-haspopup="dialog"><span class="q-rond">${ic('bulle', 28, '#0F3B2C', 2.2)}</span>
    <span class="q-txt"><b>Une question sur la maison&nbsp;?</b><small>Écrivez ou dictez votre demande</small></span>${ic('suite', 24, 'currentColor', 2.6)}</button>`;
}
function fenetreQuestion() {
  let d = $('#q-fenetre');
  if (d) return d;
  d = document.createElement('dialog');
  d.id = 'q-fenetre'; d.setAttribute('aria-labelledby', 'q-titre');
  d.innerHTML = `<header><span class="q-rond">${ic('bulle', 22, '#0F3B2C', 2.2)}</span><h2 id="q-titre">Une question sur la maison&nbsp;?</h2>
      <button class="q-fermer" data-dem="fermer" aria-label="Fermer">${ic('croix', 22, 'currentColor', 2.6)}</button></header>
    <div class="q-fil" role="log" aria-live="polite" tabindex="-1"></div>
    <form id="f-question"><div class="q-saisie"><input id="question" type="text" maxlength="400" autocomplete="off" enterkeyhint="send" aria-label="Votre question" placeholder="Écrivez ou dictez…">
      <button class="envoyer" aria-label="Envoyer la question">${ic('envoyer', 24, 'currentColor', 2.6)}</button></div>
      <p class="mention">Pour dicter, touchez le micro de votre clavier. Réponses d’une IA en ligne (Mistral), qui peut se tromper : n’écrivez rien de personnel.</p></form>`;
  document.body.appendChild(d);
  d.addEventListener('cancel', e => { e.preventDefault(); fermerQuestion(); });
  d.addEventListener('close', () => { S.dem.fermee = Date.now(); });
  d.addEventListener('mousedown', e => { if (e.target === d) fermerQuestion(); });
  // Le clavier du téléphone réduit la partie visible : la fenêtre s'y ajuste, la saisie reste au-dessus
  const vv = window.visualViewport, ajuster = () => { d.style.setProperty('--vh', vv.height + 'px'); d.style.setProperty('--vt', vv.offsetTop + 'px'); };
  if (vv) { vv.addEventListener('resize', ajuster); vv.addEventListener('scroll', ajuster); ajuster(); }
  viderFil();
  return d;
}
function viderFil() {
  Object.assign(S.dem, { suite: null });
  $('.q-fil').innerHTML = `<div class="q-accueil"><p>Par exemple :</p>${EXEMPLES.map(([i, t]) => `<button data-exemple="${esc(t)}">${ic(i, 22, '#2F6B4F', 2.2)}<span>${esc(t)}</span></button>`).join('')}</div>`;
}
function ouvrirQuestion() {
  const d = fenetreQuestion();
  if (d.open) return;
  if (S.dem.fermee && Date.now() - S.dem.fermee > 600000 && !S.dem.attente) viderFil();   // tablette partagée : on repart de zéro
  d.showModal();
  history.pushState({ question: true }, '');       // le bouton « retour » du téléphone ferme la fenêtre
  $('#question').focus();
}
function fermerQuestion() {
  if (history.state?.question) history.back(); else $('#q-fenetre')?.close();
}
window.addEventListener('popstate', () => { const d = $('#q-fenetre'); if (d?.open) d.close(); });

function htmlReponse(R) {
  const urgent = R.genre === 'urgence';
  const liens = (R.liens || []).map(l => `<a class="bouton" href="#/${l.genre === 'depannage' ? 'depannage' : 'guide'}/${encodeURIComponent(l.id)}">${ic('guide', 18, '#8A6A00', 2.2)}${esc(l.titre)}</a>`).join('');
  const appels = urgent ? `<a class="bouton rouge" href="tel:112">${ic('tel', 20)}Appeler le 112</a>` : '';
  return `<p>${esc(R.texte)}</p>
    ${(R.faits || []).length ? `<ul class="faits">${R.faits.map(f => `<li>${ic('valide', 18, '#2F6B4F', 3)}<span>${esc(f)}</span></li>`).join('')}</ul>` : ''}
    ${(R.confirmer || []).length ? `<div class="a-confirmer"><b>${R.confirmer.map(esc).join('<br>')}</b><div class="boutons"><button class="bouton" data-dem="annuler">Annuler</button><button class="bouton ok" data-dem="confirmer">Confirmer</button></div></div>` : ''}
    ${appels || liens ? `<div class="boutons">${appels}${liens}</div>` : ''}
    ${urgent ? '<button class="lien" data-dem="pas-urgent">Ce n’est pas une urgence : poser la question</button>' : ''}`;
}
async function poser(question, options = {}) {
  const D = S.dem, fil = $('.q-fil');
  question = question.trim();
  if ((!question && !options.confirmer && !options.annuler) || D.attente) return;
  D.attente = true;
  if (question) D.question = question;
  fil.querySelector('.q-accueil')?.remove();
  // Seule la dernière réponse garde ses boutons de confirmation
  fil.querySelectorAll('.a-confirmer .boutons, .lien').forEach(x => x.remove());
  if (question && !options.pas_urgent) fil.insertAdjacentHTML('beforeend', `<p class="q-moi">${esc(question)}</p>`);
  const bulle = document.createElement('div');
  bulle.className = 'reponse attente'; bulle.innerHTML = '<span class="points" aria-label="Je cherche la réponse"><i></i><i></i><i></i></span>';
  fil.appendChild(bulle);
  $('#question').value = ''; $('#question').blur(); $('.envoyer').disabled = true;
  fil.scrollTop = fil.scrollHeight;
  let R;
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    const r = await fetch('/api/demander', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, suite: D.suite, ...options }) }).finally(() => clearTimeout(t));
    const d = await r.json();
    R = d.ok ? d : { genre: 'repli', texte: d.message || 'La question n’a pas pu être traitée.' };
    D.suite = d.suite || D.suite;
  } catch (e) {
    R = { genre: 'repli', texte: 'Le portail ne répond pas. Vérifiez que votre téléphone est sur le WiFi de la maison, puis réessayez.' };
  }
  D.attente = false; $('.envoyer').disabled = false;
  bulle.className = 'reponse' + (R.genre === 'urgence' ? ' urgente' : ''); bulle.innerHTML = htmlReponse(R);
  // On montre le début de la réponse, avec la question juste au-dessus
  const debut = bulle.previousElementSibling?.classList.contains('q-moi') ? bulle.previousElementSibling : bulle;
  fil.scrollTop = debut.offsetTop - fil.offsetTop - 12;
  if (R.faits?.length) rafraichir();
}
document.addEventListener('submit', e => { if (e.target.id === 'f-question') { e.preventDefault(); poser($('#question').value); } });
document.addEventListener('click', e => {
  const ex = e.target.closest('[data-exemple]');
  if (ex) return poser(ex.dataset.exemple);
  if (e.target.closest('#q-fenetre a[href^="#/"]')) return $('#q-fenetre').close();     // fiche du guide : la page change derrière
  const b = e.target.closest('[data-dem]');
  if (!b) return;
  const f = b.dataset.dem;
  if (f === 'ouvrir') ouvrirQuestion();
  else if (f === 'fermer') fermerQuestion();
  else if (f === 'pas-urgent') poser(S.dem.question, { pas_urgent: true });
  else poser('', { [f]: true });
});

// ------------------------------------------------------------------ accueil
function bandeVeille() {
  return `<div class="veille-info" role="status">${ic('info', 28, '#8A5A00', 2.4)}<span><b>Maison en veille</b>Prises coupées : les lampes Hue et les bandeaux sont indisponibles. Radiateurs à l’arrêt, hors-gel automatique sous 5 °C.</span></div>`;
}
function chauffageMaison() {
  const M = S.etat.maison_chauffage;
  if (!M) return '';
  const nr = S.etat.pieces.filter(p => p.chauffage?.type === 'radiateur').length;
  return `<section class="chauffage-maison"><div class="titre"><b>Chauffage de toute la maison</b><span>${nr > 1 ? `Les ${nr} radiateurs` : 'Le radiateur'}${M.mixte ? ' : <strong>réglages différents selon les pièces</strong>' : ''}. Touchez un mode pour l’appliquer${M.mixte ? ' partout' : ''}</span></div>${aide('radiateurs-portail')}
    <div class="segment bmodes">${M.options.map((o, k) => boutonMode((M.valeurs || [])[k], o === M.mode, (M.libelles || [])[k] || o, (S.etat.modes_sous || {})[(M.valeurs || [])[k]], { type: 'maison_mode', valeur: o })).join('')}</div></section>`;
}
function accueil() {
  const E = S.etat, x = E.exterieur;
  const dehors = `Dehors ${x.t ? esc(x.t) + ' °C' : '—'}${x.h ? ' · ' + esc(x.h) : ''}<br>${x.gel ? `risque de gel ${x.gel} %` : esc((x.condition || '').toLowerCase())}`;
  return `<header class="bandeau grand"><div><span class="sur">Montgenèvre · Hautes-Alpes</span><h1>Bienvenue aux Alberts</h1></div>
    <span class="droite" style="text-shadow:0 1px 2px rgba(0,0,0,.25)">${dehors}</span></header>
    ${zoneQuestion()}${chauffageMaison()}${etatMaison()}${E.veille ? bandeVeille() : ''}
    ${piecesParNature(E.pieces)}`;
}
// Accueil : pièces regroupées par nature (champ « nature » d'entities.yaml), un pictogramme et une nuance par groupe
const NATURES = [
  ['vivre', 'Pièces à vivre', 'canape', '#1F6F68', '#DFEDEA', '#B5D3CD'],
  ['chambre', 'Chambres', 'lit', '#55559E', '#E6E6F4', '#C5C5E2'],
  ['bain', 'Salles de bain', 'douche', '#1A6A93', '#DAECF6', '#AED2E6'],
  ['entree', 'Entrée, escalier et atelier', 'outil', '#6F5238', '#EEE7DF', '#D6C7B7'],
  ['autre', 'Autres pièces', 'maison', '#56656F', '#EEF1F3', '#D3DCE3'],
];
function piecesParNature(pieces) {
  const connues = NATURES.map(n => n[0]), nat = p => connues.includes(p.nature) ? p.nature : 'autre';
  return `<div class="natures">${NATURES.map(([id, nom, icone, c, fond, trait]) => {
    const l = pieces.filter(p => nat(p) === id);
    return l.length ? `<section class="nature" aria-labelledby="nat-${id}" style="--n:${Math.min(5, l.length)};--nc:${c};--nf:${fond};--nt:${trait}"><h2 id="nat-${id}"><span class="nat-ic">${ic(icone, 20, '#fff', 2)}</span>${nom}</h2><div class="nat-cartes">${l.map(cartePiece).join('')}</div></section>` : '';
  }).join('')}</div>`;
}
const EAU_COUL = { nuit: ['#E4F1EA', '#2F6B4F'], arret: ['#EEF1F3', '#56656F'], coupe: ['#FDF3D7', '#6B5A1E'] };
const lienGuide = (id, repli) => id && toutesFiches(S.guide).some(f => f.id === id) ? '#/guide/' + encodeURIComponent(id) : repli ? lienGuide(repli) : null;
const lienDep = id => id && (S.guide?.depannages || []).some(d => d.id === id) ? '#/depannage/' + encodeURIComponent(id) : null;
// État de la maison (lecture seule) : WiFi, portes d'entrée, eau chaude, énergie
function etatMaison() {
  const E = S.etat, t = [];
  const tuile = (href, icone, coul, titre, etat, detail, alerte) =>
    `<${href ? 'a' : 'div'} class="etat-tuile${alerte ? ' alerte' : ''}${href ? '' : ' fixe'}"${href ? ` href="${href}"` : ''}>${ic(icone, 24, coul, 2.2)}<span><small>${esc(titre)}</small><b style="color:${coul}">${esc(etat)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</span></${href ? 'a' : 'div'}>`;
  if (E.wifi) {
    const w = E.wifi, c = w.etat === 'on' ? '#2F6B4F' : w.etat === 'off' ? '#B4561A' : '#56656F';
    t.push(tuile(toutesFiches(S.guide).some(f => f.id === 'wifi') ? '#/guide/wifi' : '#/prises', 'wifi', c, 'WiFi', w.texte, w.detail, w.etat === 'off'));
  }
  (E.portes || []).forEach(p => {
    const o = p.etat === 'ouverte', c = o ? '#B4561A' : p.etat === 'inconnu' ? '#56656F' : '#2F6B4F';
    t.push(tuile('', 'porte', c, p.nom, o ? 'Ouverte' : p.etat === 'inconnu' ? 'État inconnu' : 'Fermée', '', o));
  });
  if (E.eau_chaude) {
    const e = E.eau_chaude, c = EAU_COUL[e.etat] || EAU_COUL.coupe;
    t.push(tuile(lienGuide(e.guide, 'eau') || '#/energie', 'goutte', '#1E7FAE', e.etat === 'coupe' ? 'Ballon d’eau chaude' : 'Eau chaude', e.texte, 'Réglage : voir le guide', false).replace(`color:#1E7FAE">${esc(e.texte)}`, `color:${c[1]}">${esc(e.texte)}`));
  }
  const H = E.energie_hier;
  t.push(tuile('#/energie', 'eclair', '#A3376F', H ? 'Énergie ' + (H.date || 'hier') : 'Énergie', H && H.tot ? H.tot + ' kWh' : H && H.ch ? H.ch + ' kWh' : '—',
    H ? (H.tot ? `dont chauffage ${H.ch || '0'} kWh` : 'radiateurs seuls') : 'Calcul en cours', false).replace(`color:#A3376F">`, `color:#6A2950">`));
  return t.length ? `<section class="etat-maison" aria-label="État de la maison">${t.join('')}</section>` : '';
}
const DIAG = { chauffe: ['#FDE8D7', '#8A3E0E'], ok: ['#E4F1EA', '#2F6B4F'], eco: ['#EEF1F3', '#3E4C56'],
  horsgel: ['#F1F5FA', '#234A75'], arret: ['#EEF1F3', '#56656F'], ko: ['#B4561A', '#FFFFFF'] };
const pastille = (t, [f, c]) => `<span class="pastille" style="background:${f};color:${c}">${esc(t)}</span>`;
function ligneChauffage(p) {
  const c = p.chauffage;
  if (!c) return p.t ? `<span class="ligne-ch" style="color:#8A97A1">${ic('chauffage', 16, '#8A97A1')}Pas de chauffage</span>` : '';
  if (c.type === 'poele') return `<span class="ligne-ch">${ic('flamme', 16, '#7A4E24')}<b>Poêle</b>${pastille(c.libelle, c.etat === 'on' ? DIAG.chauffe : DIAG.arret)}</span>`;
  if (c.type === 'non_pilote') return `<span class="ligne-ch">${ic('chauffage', 16, '#3A6EA5')}<b>Radiateur</b>${pastille('Non piloté', DIAG.horsgel)}</span>`;
  return blocChauffage(p) + ligneConso(p);
}
// Carte de l'accueil : consigne (mode choisi) puis état réel du radiateur, avec pictogrammes.
// La température visée n'est pas affichée : le fil pilote ne transmet pas la consigne réglée sur le radiateur.
const ETAT_CHAUF = { chauffe: ['feu', 'Chauffe'], arret: ['marche', 'Éteint'], ko: ['alerte', 'Ne répond pas'], repos: ['pause', 'Au repos'] };
function blocChauffage(p) {
  const c = p.chauffage, w = p.chauffage_conso?.w;
  const e = ['chauffe', 'arret', 'ko'].includes(c.diag) ? c.diag : 'repos', [ie, txt] = ETAT_CHAUF[e];
  const [im, cm] = STYLE_MODE[c.mode] || ['info', '#56656F'];
  return `<span class="bloc-ch"><span class="consigne">${ic(im, 22, cm, 2.2)}<span><small>Consigne</small><b>${c.dispo ? esc(c.libelle) : 'Inconnue'}</b></span></span>
    <span class="etat-ch ${e}">${ic(ie, 18)}<b>${txt}</b>${e === 'ko' || w == null ? '' : `<span>${esc(w)} W</span>`}</span></span>`;
}
function ligneConso(p) {
  const k = p.chauffage_conso;
  return k && k.kwh24 !== null ? `<span class="ligne-ch conso">${ic('eclair', 16, '#8A6A00', 2.2)}<span><b>${esc(k.kwh24)} kWh</b> <span class="doux">sur 24 h</span></span></span>` : '';
}
const ICONE_INFO = { goutte: 'goutte', vent: 'vent', thermo: 'chauffage' };
function lignesInfos(p) {
  const l = p.infos.filter(i => i.etat !== 'mesure').map(i => `<span class="ligne-ch">${ic(ICONE_INFO[i.icone] || 'info', 16, '#56656F')}${esc(i.nom)} : ${esc(i.texte.toLowerCase())}</span>` +
    (i.conso ? `<span class="ligne-ch conso">${ic('eclair', 16, '#8A6A00', 2.2)}<span><b>${i.conso.w == null ? '—' : esc(i.conso.w) + ' W'}</b> · ${i.conso.kwh24 == null ? '— kWh' : esc(i.conso.kwh24) + ' kWh'} <span class="doux">sur 24 h</span></span></span>` : ''));
  if (p.ventilation) l.push(`<span class="ligne-ch">${ic('vent', 16, '#56656F')}Ventilation : ${p.ventilation.on ? 'en marche' : 'arrêtée'}</span>`);
  if (p.porte) {
    const o = p.porte.etat === 'ouverte', k = p.porte.etat === 'inconnu';
    l.push(`<span class="ligne-ch" style="color:${o ? 'var(--warn)' : k ? '#8A97A1' : 'var(--ok)'}">${ic('porte', 16, o ? '#B4561A' : k ? '#8A97A1' : '#2F6B4F')}Porte : ${k ? 'état inconnu' : o ? 'ouverte' : 'fermée'}</span>`);
  }
  return l.join('');
}
function resumeLampes(L) {
  const n = `${L.nb} lampe${L.nb > 1 ? 's' : ''}`;
  return L.nb_indispo ? `${n} · ${L.nb_indispo === L.nb ? 'indisponibles' : L.nb_indispo + ' indisponible' + (L.nb_indispo > 1 ? 's' : '')}` : n;
}
function cartePiece(p) {
  const L = p.lumiere, on = L.etat === 'on';
  const froid = p.t && parseFloat(p.t.replace(',', '.')) < 12;
  const pied = L.etat === 'none'
    ? `<div class="pied-lum aucun">${ic('ampoule', 18, '#8A97A1', 2.2)}Pas de lumière pilotée</div>`
    : `<div class="pied-lum">${ic('ampoule', 18, on ? '#8A6A00' : '#56656F', 2.2)}<span style="flex:1;min-width:0;font-size:13px;color:var(--doux)"><b style="color:${on ? 'var(--lum-ink)' : 'var(--encre)'}">${on ? (L.nb > 1 ? L.nb_on + ' allumée' + (L.nb_on > 1 ? 's' : '') : 'Allumée') : 'Éteintes'}</b><br>${esc(resumeLampes(L))}</span>
       ${L.nb_indispo === L.nb ? '' : inter(on, 'Lumières ' + p.nom, { type: 'piece_lumiere', piece: p.id, valeur: on ? 'off' : 'on' })}</div>`;
  return `<div class="piece${on ? ' allumee' : ''}"><a class="nom" href="#/piece/${esc(p.id)}">${esc(p.nom)} ›</a>
    ${p.t ? `<span style="display:flex;align-items:baseline;gap:8px"><span class="temp" style="${froid ? 'color:#1E5A8A' : ''}">${esc(p.t)}°</span><span class="${p.humide ? 'etat-ko' : 'doux'}">${esc(p.h || '')}</span></span>` : '<span class="doux petit">Pas de capteur</span>'}
    ${ligneChauffage(p)}${lignesInfos(p)}${pied}</div>`;
}

// ------------------------------------------------------------------ pièce
function vuePiece(id) {
  const p = S.etat.pieces.find(x => x.id === id);
  if (!p) return bandeau('bleu', 'Pièce', 'Pièce inconnue', { retour: '#/' });
  const lienT = `#/temperature/${encodeURIComponent(p.id)}/7j`;
  const droite = !p.t ? '' : p.historique_t
    ? `<a class="droite lien-t" href="${lienT}" aria-label="${esc(p.t)} °C${p.h ? ', ' + esc(p.h) + ' d’humidité' : ''} : historique des températures"><b>${esc(p.t)} °C</b>${p.h ? esc(p.h) + ' d’humidité' : ''}<small>Historique ${ic('suite', 12, 'currentColor', 3)}</small></a>`
    : `<span class="droite"><b>${esc(p.t)} °C</b>${p.h ? esc(p.h) + ' d’humidité' : ''}</span>`;
  const col = [];
  if (p.humide && p.ventilation) col.push(`<div class="important" style="border-left:6px solid var(--warn)"><b>Pièce humide (${esc(p.h)}).</b> Lancez la ventilation et laissez la porte ouverte.</div>`);
  if (p.chauffage?.type === 'poele') col.push(cartePoele(p));
  if (p.chauffage?.type === 'radiateur') col.push(carteRadiateur(p));
  if (p.chauffage?.type === 'non_pilote') col.push(carteInfo('chauffage', '#3A6EA5', 'Radiateur pas encore piloté', 'Réglez-le directement sur son boîtier.', p.guide.chauffage));
  if (p.historique_t) col.push(carteTemperatures(p, lienT));
  if (p.ventilation) col.push(carteVentilation(p));
  if (p.porte) col.push(cartePorte(p));
  p.infos.filter(i => i.conso).forEach(i => col.push(carteAppareil(p, i)));
  p.infos.filter(i => !i.conso).forEach(i => col.push(carteInfo(ICONE_INFO[i.icone] || 'info', i.etat === 'on' ? '#2F6B4F' : '#56656F', i.nom, i.texte + (i.aide ? ' — ' + i.aide : ''), i.guide)));
  if (p.conseils.length) col.push(`<div class="carte"><h2>Bon à savoir</h2><ul style="margin:0;padding-left:20px;line-height:1.6">${p.conseils.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>`);
  let gauche = panneauLumieres(p);
  if (p.lumiere.etat === 'none' && col.length) { gauche = col.shift(); col.push(panneauLumieres(p)); }
  return bandeau('bleu', SUR[p.type] || 'Pièce', esc(p.nom), { retour: '#/', droite }) +
    `<div class="grille" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:start" id="g-piece">
     <div class="col">${gauche}</div><div class="col">${col.join('')}</div></div>
     <style>@media (max-width:899px){#g-piece{grid-template-columns:minmax(0,1fr)!important}}</style>`;
}
// Températures de la pièce : en ce moment, 7 derniers jours (moyenne, min, max, courbe), lien vers le détail
function carteTemperatures(p, lien) {
  const R0 = enFond(`tres_${p.id}`, `/api/temperature_resume?piece=${encodeURIComponent(p.id)}`, 600000), R = R0 && !R0._ko ? R0 : null;
  const lu = x => x == null ? null : parseFloat(String(x).replace(',', '.'));
  const tNow = R?.t_now ?? lu(p.t), hNow = R?.h_now ?? lu(p.h), hs = humT(hNow);
  const attente = !R0 ? 'Lecture…' : 'Indisponible';
  const bloc = (titre, val, s1, s2) => `<div class="kpi"><span>${titre}</span><b>${val}</b>${s1 ? `<em class="kpi-t">${s1}</em>` : ''}${s2 ? `<small>${s2}</small>` : ''}</div>`;
  const blocs = [bloc('En ce moment', degT(tNow), hNow != null ? `${pcT(hNow)}${hs ? ` ${pointT(hs[1])}${hs[0].toLowerCase()}` : ''}` : '', R?.ext_now != null ? 'Dehors : ' + degT(R.ext_now) : ''),
    bloc('T° sur 7 jours', R?.rt ? degT(R.rt.moy) : attente, R?.rt ? 'en moyenne' : '', R?.rt ? `${v1(R.rt.min)} à ${v1(R.rt.max)} °C` : '')];
  if (hNow != null || R?.rh) blocs.push(bloc('Humidité 7 jours', R?.rh ? pcT(R.rh.moy) : attente, R?.rh ? 'en moyenne' : '', R?.rh ? `${Math.round(R.rh.min)} à ${Math.round(R.rh.max)} %` : ''));
  return `<section class="carte carte-t"><div class="ligne">${ic('chauffage', 24, 'var(--bleu)', 2.2)}<h2 style="flex:1;margin:0">Températures</h2></div>
    <div class="kpis kpis-t">${blocs.join('')}</div>
    ${R && R.t.length > 1 ? courbe7j(R) : !R0 ? '<p class="doux petit" style="margin:10px 0 0">Lecture de l’historique…</p>' : ''}
    <a class="bouton bleu bouton-t" href="${lien}">Historique des températures ${ic('suite', 18, 'currentColor', 2.6)}</a></section>`;
}
function courbe7j(R) {
  const W = 460, H = 80, v = R.t.map(x => x[1]), lo = Math.min(...v), hi = Math.max(...v), sp = (hi - lo) || 1;
  const pt = x => [(6 + x[0] * (W - 12)).toFixed(1), (8 + (hi - x[1]) / sp * (H - 16)).toFixed(1)];
  const d = R.t.map((x, i) => (i ? 'L' : 'M') + pt(x).join(' ')).join(' '), [xf, yf] = pt(R.t[R.t.length - 1]);
  const lab = `Température sur 7 jours, de ${degT(lo)} à ${degT(hi)}`;
  return `<figure class="courbe-7j"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${lab}" preserveAspectRatio="none">
      <path d="${d} L${xf} ${H} L${pt(R.t[0])[0]} ${H} Z" fill="var(--bleu-tint)"/><path d="${d}" fill="none" stroke="var(--bleu)" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
    <span class="dernier-t" style="left:${(xf / W * 100).toFixed(1)}%;top:${(yf / H * 100).toFixed(1)}%"></span>
    <div class="axe-7j" aria-hidden="true">${(R.axe || []).map(a => `<span style="left:${(a.x * 100).toFixed(1)}%">${esc(String(a.lab).split(' ')[0])}</span>`).join('')}</div></figure>`;
}
const SUR = { convecteur: 'Pièce', poele: 'Pièce · avec poêle', sans_chauffage: 'Pièce · sans chauffage', non_pilote: 'Chambre', passage: 'Passage · éclairage automatique' };
// Appareil mesuré (déshumidificateur) : état, puissance, 24 h, lien vers le détail
function carteAppareil(p, i) {
  const k = i.conso, on = i.etat === 'on';
  enFond(`app_${p.id}_${i.id}_`, urlRad(p.id, '', i.id), 120000);
  return `<section class="carte"><div class="ligne">${ic(ICONE_INFO[i.icone] || 'info', 24, '#1E7FAE', 2.2)}<h2 style="flex:1;margin:0">${esc(i.nom)}</h2>${pastille(i.texte, on ? ['#E4F1EA', '#2F6B4F'] : ['#EEF1F3', '#56656F'])}${aide(i.guide)}</div>
    ${i.aide ? `<p class="explic">${esc(i.aide)}</p>` : ''}
    <a class="conso-radiateur lien-detail" href="#/appareil/${encodeURIComponent(p.id + ':' + i.id)}" aria-label="Détail : puissance et consommation"><div>${ic('eclair', 20, '#8A6A00', 2.2)}<span><small>En ce moment</small><b>${k.w == null ? '—' : esc(k.w) + ' W'}</b></span></div>
    <div>${ic('horloge', 20, '#3A6EA5', 2.2)}<span><small>Sur les dernières 24 h</small><b>${k.kwh24 == null ? 'Indisponible' : esc(k.kwh24) + ' kWh'}</b>${k.e24 ? `<small>≈ ${esc(k.e24)}</small>` : ''}</span></div>
    <span class="detail">Détail ${ic('suite', 18, '#3A6EA5', 2.6)}</span></a></section>`;
}
function carteInfo(icone, coul, titre, texte, guide) {
  return `<div class="carte ligne" style="align-items:flex-start">${ic(icone, 22, coul)}<div style="flex:1"><b>${esc(titre)}</b><div class="doux petit">${esc(texte)}</div></div>${aide(guide)}</div>`;
}
function panneauLumieres(p) {
  const L = p.lumiere;
  if (L.etat === 'none') return carteInfo('ampoule', '#8A97A1', 'Pas de lumière pilotée', 'Utilisez les interrupteurs de la pièce.', p.guide.lumieres);
  const on = L.etat === 'on', tous_ko = L.nb_indispo === L.nb;
  const scenes = p.scenes.map(g => `<div class="sous-titre">${esc(g.titre)}</div><div class="scenes">${g.liste.map(s =>
    `<button ${tous_ko ? 'disabled' : ''} data-a='${attrJ({ type: 'scene', piece: p.id, scene: s.id })}'>${esc(s.nom)}</button>`).join('')}</div>`).join('');
  let groupe = null, lignes = '';
  p.lampes.forEach(l => {
    if ((l.groupe || '') !== groupe) { groupe = l.groupe || ''; lignes += `<div class="sous-titre">${esc(groupe || (p.lampes.length > 1 ? 'Lampes' : 'Réglage'))}</div>`; }
    lignes += ligneLampe(p, l);
  });
  const sous = tous_ko ? 'Indisponibles pour le moment' : (on ? `${L.nb_on} allumée${L.nb_on > 1 ? 's' : ''} sur ${L.nb}` : (L.nb > 1 ? 'Toutes éteintes' : 'Éteinte'));
  return `<section class="panneau-lum"><div class="ligne"><div style="flex:1"><h2 class="avec-aide">Lumières${aide(p.guide.lumieres)}</h2><div class="sous">${sous}${L.nb_indispo && !tous_ko ? ` · ${L.nb_indispo} indisponible${L.nb_indispo > 1 ? 's' : ''}` : ''}</div></div>
    ${tous_ko ? '' : inter(on, 'Toute la pièce', { type: 'piece_lumiere', piece: p.id, valeur: on ? 'off' : 'on' }, ' grand')}</div>
    ${tous_ko && S.etat.veille ? '<p class="petit" style="color:#6B5A1E;margin:0">La maison est en veille : l’éclairage revient à la mise en route.</p>' : ''}
    ${scenes}${lignes}</section>`;
}
function ligneLampe(p, l) {
  const a = { type: 'lampe', piece: p.id, lampe: l.id };
  const note = l.note ? `<br><span class="petit doux">${esc(l.note)}</span>` : '';
  if (l.sans_courant) return `<div class="lampe-c grise-l"><div class="ligne">${ic('ampoule', 20, '#8A97A1')}<span style="flex:1"><b>${esc(l.nom)}</b><br><span class="petit doux">Indisponible : sa prise est coupée (maison en veille)</span></span></div></div>`;
  if (l.ko) return `<div class="lampe-c grise-l"><div class="ligne">${ic('ampoule', 20, '#8A97A1')}<span style="flex:1"><b>${esc(l.nom)}</b><br><span class="petit doux">Indisponible : vérifiez son interrupteur mural</span></span>
    <button class="bouton" data-a='${attrJ(Object.assign({ valeur: 'on' }, a))}'>Réessayer</button></div></div>`;
  const glis = l.variable && l.on ? `<label class="curseur"><output>${l.luminosite || 100} %</output><input type="range" min="1" max="100" value="${l.luminosite || 100}" aria-label="Intensité ${esc(l.nom)}" data-glisse='${attrJ(Object.assign({ valeur: 'on' }, a))}'></label>` : '';
  const minu = l.minuterie_min && !l.on ? `<button class="bouton" data-a='${attrJ(Object.assign({ valeur: 'on', minutes: true }, a))}'>Allumer ${l.minuterie_min} min</button>` : '';
  const reste = l.reste ? `<br><span class="petit" style="color:#6B5A1E">S’éteint dans ${Math.ceil(l.reste / 60)} min</span>` : '';
  return `<div class="lampe-c"><div class="ligne">${ic('ampoule', 20, l.on ? '#8A6A00' : '#8A97A1')}<span style="flex:1"><b>${esc(l.nom)}</b>${note}${reste}</span>${minu}
    ${inter(l.on, l.nom, Object.assign({ valeur: l.on ? 'off' : 'on' }, a))}</div>${glis}</div>`;
}
function cartePoele(p) {
  const c = p.chauffage;
  return `<section class="poele"><div class="ligne">${ic('flamme', 26, '#7A4E24')}<h2 style="flex:1">Poêle</h2><span class="pil${c.etat === 'on' ? '' : ' gris'}">${esc(c.libelle)}</span>${aide(p.guide.chauffage)}</div>
    <div>${c.etat === 'off' ? 'Sa prise est coupée quand la maison est vide. ' : ''}Il se règle sur son écran. Remplissez-le et nettoyez-le tous les deux jours, poêle froid.</div>
    <div class="boutons"><a class="bouton poele" href="#/guide/poele-nettoyage">Nettoyage pas à pas</a><a class="bouton" href="#/depannage/poele">Le poêle ne chauffe pas</a></div></section>`;
}
// La consigne n'est pas la température de la pièce : deux sondes différentes (radiateur / capteur posé dans la pièce)
function noteConsigne(c) {
  if (!c.dispo || c.mode === 'Off') return '';
  const f = lienGuide('consigne-temperature');
  return `<p class="note-consigne">${ic('info', 16, '#56656F')}<span><b>La consigne est une indication.</b> Le radiateur se règle sur sa propre sonde. La température affichée ici vient d’un autre capteur, posé dans la pièce : un écart d’environ 1 °C est normal.${f ? ` <a href="${f}">En savoir plus</a>` : ''}</span></p>`;
}
function carteRadiateur(p) {
  const c = p.chauffage;
  if (!c.dispo) return `<section class="carte radiateur"><h2 class="avec-aide">Chauffage${aide(p.guide.chauffage)}</h2><p class="etat-ko">Le radiateur ne répond pas. Vérifiez qu’il est sous tension.</p></section>`;
  return `<section class="carte radiateur"><div class="ligne" style="flex-wrap:wrap"><h2 style="flex:1;margin:0">Chauffage</h2>${pastille(c.etat, DIAG[c.diag] || DIAG.arret).replace('class="pastille"', 'class="pastille grande"')}${aide(p.guide.chauffage)}</div>
    ${modesRadiateur(p)}
    ${c.aide ? `<p class="explic">${esc(c.aide)}</p>` : ''}${noteConsigne(c)}${blocConso(p)}</section>`;
}
// Boutons de mode « pastilles » (proposition B) : un pictogramme et une couleur par mode
const STYLE_MODE = {
  Comfort: ['soleil', '#C8691C', '#FDEBDD', '#7A3410'],
  ComfortMinus1: ['lune', '#5B5BA8', '#ECECF7', '#2E2E6B'],
  ComfortMinus2: ['thermoMoins', '#B4561A', '#FBEDE4', '#6E2F0B'],
  Eco: ['feuille', '#2F6B4F', '#E3EFE6', '#1F4A35'],
  FrostProtection: ['flocon', '#1E7FAE', '#DCEBF5', '#0E3A4D'],
  Off: ['marche', '#56656F', '#E6EAED', '#22303A'],
};
function boutonMode(valeur, actif, libelle, sous, action) {
  const [i, c, bg, t] = STYLE_MODE[valeur] || ['info', '#56656F', '#EEF1F3', '#22303A'];
  return `<button class="bmode${actif ? ' on' : ''}" aria-pressed="${actif}" style="--c:${c};--bg:${bg};--t:${t}" data-a='${attrJ(action)}'>
    ${ic(i, 24, c, 2)}<b>${esc(libelle)}</b><span>${actif ? ic('valide', 12, t, 3.2) + 'actif' : esc(sous || '')}</span></button>`;
}
function modesRadiateur(p) {
  const c = p.chauffage;
  return `<div class="modes6 bmodes">${c.modes.map(m => boutonMode(m.valeur, m.valeur === c.mode, m.libelle, m.sous, { type: 'mode', piece: p.id, valeur: m.valeur })).join('')}</div>`;
}
function blocConso(p) {
  const k = p.chauffage_conso;
  if (!k) return '';
  if (route().r === 'piece') enFond(`rad_${p.id}_`, urlRad(p.id), 120000);   // prêt avant le toucher sur « Détail »
  return `<a class="conso-radiateur lien-detail" href="#/radiateur/${encodeURIComponent(p.id)}" aria-label="Détail du radiateur : puissance et consommation"><div>${ic('eclair', 20, '#8A6A00', 2.2)}<span><small>En ce moment</small><b>${k.w === null ? '—' : esc(k.w) + ' W'}</b></span></div>
    <div>${ic('horloge', 20, '#3A6EA5', 2.2)}<span><small>Sur les dernières 24 h</small><b>${k.kwh24 === null ? 'Indisponible' : esc(k.kwh24) + ' kWh'}</b></span></div>
    <span class="detail">Détail ${ic('suite', 18, '#3A6EA5', 2.6)}</span></a>`;
}
function cartePorte(p) {
  const o = p.porte.etat === 'ouverte', k = p.porte.etat === 'inconnu';
  return carteInfo('porte', o ? '#B4561A' : '#2F6B4F', p.porte.nom, k ? 'État inconnu' : o ? 'Ouverte' : 'Fermée', p.guide.porte);
}
function carteVentilation(p) {
  const v = p.ventilation;
  const etat = v.ko ? '<span class="etat-ko">Ne répond pas</span>' : v.on ? `<span class="etat-on">En marche${v.reste ? ', maintenue encore ' + Math.ceil(v.reste / 60) + ' min' : ''}</span>` : '<span class="etat-off">Arrêtée</span>';
  return `<div class="carte"><div class="ligne"><div style="flex:1"><h2 style="margin:0">Ventilation</h2>${etat}</div>${aide(p.guide.ventilation)}
    ${inter(v.on, 'Ventilation', { type: 'ventilation', piece: p.id, valeur: v.on ? 'off' : 'on' }, ' vert')}</div>
    <div class="doux petit" style="margin:6px 0 10px">${esc(v.arret_auto)}</div>
    <button class="bouton" data-a='${attrJ({ type: 'ventilation', piece: p.id, valeur: 'maintien' })}'>Maintenir ${v.maintien_min} min</button></div>`;
}

// ------------------------------------------------------------------ lumières
function vueLumieres() {
  const E = S.etat, avec = E.pieces.filter(p => p.lampes.length);
  const n = avec.filter(p => p.lumiere.etat === 'on').length;
  return bandeau('bleu', 'Piloter la maison', 'Lumières', {
    droite: `<span class="droite"><span class="pilule-b">${n ? `Allumées dans ${n} pièce${n > 1 ? 's' : ''}` : 'Tout est éteint'}</span></span>` }) +
    (n ? `<div class="boutons"><button class="bouton sombre" data-a='${attrJ({ type: 'maison_lumiere', valeur: 'off' })}'>Tout éteindre</button>
      <button class="bouton" data-a='${attrJ({ type: 'maison_lumiere', valeur: 'veilleuse' })}'>Veilleuse partout</button></div>` : '') +
    `<div class="grille g4">${avec.map(p => {
      const L = p.lumiere, on = L.etat === 'on';
      const glis = on && L.variable ? `<label class="curseur"><output>${L.luminosite || 100} %</output><input type="range" min="1" max="100" value="${L.luminosite || 100}" aria-label="Intensité ${esc(p.nom)}" data-glisse='${attrJ({ type: 'piece_lumiere', piece: p.id, valeur: 'luminosite' })}'></label>` : '';
      return `<div class="piece${on ? ' allumee' : ''}" style="min-height:0"><div class="ligne"><a class="nom" href="#/piece/${esc(p.id)}" style="flex:1">${esc(p.nom)} ›<br><span class="petit" style="font-weight:600;color:${on ? 'var(--lum-ink)' : 'var(--doux)'}">${esc(L.texte)}${on && L.luminosite ? ', ' + L.luminosite + ' %' : ''}</span></a>
        ${inter(on, 'Lumière ' + p.nom, { type: 'piece_lumiere', piece: p.id, valeur: on ? 'off' : 'on' })}</div>${glis}
        <div class="boutons">${p.lampes.map(l => `<span class="chip${l.on ? ' chip-on' : ''}">${esc(l.nom)}${l.ko ? ' : ne répond pas' : ''}</span>`).join('')}</div></div>`;
    }).join('')}</div>`;
}

// ------------------------------------------------------------------ prises (lecture seule)
async function vuePrises() {
  try { S.prises = await api('/api/prises'); } catch (e) { /* on garde la dernière lecture */ }
  const P = S.prises;
  if (!P) return bandeau('ardoise', 'État de la maison', 'Prises') + '<div class="carte doux">État indisponible pour le moment.</div>';
  const n = P.compte;
  return bandeau('ardoise', 'État de la maison', 'Prises', { droite: `<span class="droite">${n.on} allumée${n.on > 1 ? 's' : ''} · ${n.off} coupée${n.off > 1 ? 's' : ''}${n.ko ? `<br><span style="color:#FFD0B5">${n.ko} ne répond pas</span>` : ''}</span>` }) +
    `<div class="grille g2" style="align-items:start">${P.groupes.map(g => `<section class="carte"><h2 style="margin-bottom:2px">${esc(g.groupe)}</h2>${g.prises.map(x =>
      `<div class="prise"><span class="point ${x.etat}"></span><span style="flex:1;font-weight:700">${esc(x.nom)}</span><span class="pil-${x.etat}">${esc(x.texte)}</span></div>`).join('')}</section>`).join('')}</div>
    <p class="doux petit">Lecture seule : les prises se commandent depuis Home Assistant. Mis à jour à ${heure(Date.now())}.</p>`;
}

// ------------------------------------------------------------------ détail d'un radiateur
async function vueRadiateur(id, mois) {
  const p = S.etat.pieces.find(x => x.id === id);
  if (!p || p.chauffage?.type !== 'radiateur') return bandeau('bleu', 'Chauffage', 'Radiateur inconnu', { retour: '#/' });
  const c = p.chauffage, k = p.chauffage_conso || {};
  const R0 = enFond(`rad_${id}_${mois || ''}`, urlRad(id, mois), 120000), R = R0 && !R0._ko ? R0 : null;
  const etatTxt = c.etat || '—';
  const h = bandeau('bleu', 'Chauffage', `Radiateur · ${esc(p.nom)}`, { retour: '#/piece/' + encodeURIComponent(id), droite: p.t ? `<span class="droite"><b>${esc(p.t)} °C</b>${p.h ? esc(p.h) + ' d’humidité' : ''}</span>` : '' });
  const modeLib = (c.modes.find(m => m.valeur === c.mode) || {}).libelle || '—';
  const cst = [['Température de la pièce', p.t ? p.t + ' °C' : '—'], ['Humidité', p.h || '—'], ['Mode', modeLib], ['État', etatTxt],
    ['Puissance en ce moment', k.w != null ? k.w + ' W' : '—'], ['Consommation sur 24 h', k.kwh24 != null ? k.kwh24 + ' kWh' : '—'], ['Modèle', R?.modele || '—']];
  const gauche = `<section class="carte"><h2>Constantes</h2>${cst.map(([l, v]) => `<div class="ligne-cst"><span class="doux">${l}</span><b>${esc(v)}</b></div>`).join('')}</section>
    <section class="carte radiateur"><div class="ligne"><h2 style="flex:1;margin:0">Mode de fonctionnement</h2>${aide(p.guide.chauffage)}</div>${modesRadiateur(p)}
      ${c.aide ? `<p class="explic">${esc(c.aide)}</p>` : ''}${noteConsigne(c)}
      <div class="rappel-pilote"><b>Mode piloté :</b> sur le radiateur, le petit carré noir doit être sous le pictogramme maison, sinon le portail ne commande rien. Touchez ⓘ pour la marche à suivre.</div></section>`;
  let droite = '';
  if (!R0) droite = `<section class="carte"><h2>Puissance instantanée</h2><p class="doux">${k.w != null ? '<b style="font-size:28px;color:var(--texte)">' + esc(k.w) + ' W</b> maintenant<br>' : ''}Lecture de l’historique…</p></section><section class="carte doux">Lecture de la consommation du mois…</section>`;
  else if (!R) droite = '<section class="carte doux">Historique indisponible pour le moment. Réessayez dans un instant.</section>';
  else {
    const W = 480, Hh = 110, pts = R.puissance || [], mx = Math.max(100, ...pts.map(x => x[1]));
    let d = '';
    pts.forEach(([t, v], i) => { const x = (t / 24 * W).toFixed(1), y = (Hh - 6 - v / mx * (Hh - 16)).toFixed(1); d += (i ? ' L' : 'M') + x + ' ' + y; });
    const courbe = pts.length ? `<svg viewBox="0 0 ${W} ${Hh}" width="100%" preserveAspectRatio="none" role="img" aria-label="Puissance sur les dernières 24 heures, jusqu’à ${Math.round(mx)} W" style="display:block;height:110px"><line x1="0" y1="${Hh - 6}" x2="${W}" y2="${Hh - 6}" stroke="#DCE3E8"/><path d="${d}" fill="none" stroke="#C8691C" stroke-width="2"/></svg>
      <div class="ligne doux petit" style="justify-content:space-between"><span>il y a 24 h</span><span>max ${Math.round(mx)} W</span><span>maintenant</span></div>` : '<p class="doux">Pas d’historique de puissance.</p>';
    const vmax = Math.max(0.1, ...R.jours.filter(v => v != null));
    const cases = Array.from({ length: R.premier }, () => '<span></span>').concat(R.jours.map((v, i) => {
      const bg = v == null ? 'var(--fond)' : `rgba(200,105,28,${(0.1 + v / vmax * 0.6).toFixed(2)})`;
      return `<span class="jour-cal${R.aujourdhui === i + 1 ? ' auj' : ''}" style="background:${bg}"><small>${i + 1}</small><b>${v == null ? '' : String(v).replace('.', ',')}</b></span>`;
    })).join('');
    droite = `<section class="carte"><div class="ligne"><h2 style="flex:1;margin:0">Puissance instantanée</h2><span><b style="font-size:28px">${k.w != null ? esc(k.w) + ' W' : '—'}</b> <span class="doux">maintenant</span></span></div>${courbe}</section>
      <section class="carte"><div class="ligne cal-nav"><a class="bouton" href="#/radiateur/${encodeURIComponent(id)}/${R.prec}" aria-label="Mois précédent">‹</a>
        <div style="flex:1;text-align:center"><b>${esc(R.mois_lib)}</b><br><span class="doux petit">${R.total ? esc(R.total) + ' kWh sur le mois' : 'Pas de mesure ce mois-ci'}</span></div>
        ${R.suiv ? `<a class="bouton" href="#/radiateur/${encodeURIComponent(id)}/${R.suiv}" aria-label="Mois suivant">›</a>` : '<span class="bouton" aria-hidden="true" style="visibility:hidden">›</span>'}</div>
        <div class="cal"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${cases}</div>
        ${R.max_jour ? `<p class="petit" style="margin:8px 0 0">Jour le plus élevé : le ${R.max_jour}, ${String(R.max).replace('.', ',')} kWh.</p>` : ''}</section>`;
  }
  return h + `<div class="grille g2" style="align-items:start"><div class="col">${gauche}</div><div class="col">${droite}</div></div>`;
}

// ------------------------------------------------------------------ détail d'un appareil mesuré
async function vueAppareil(cle, mois) {
  const [pid, aid] = (cle || '').split(':');
  const p = S.etat.pieces.find(x => x.id === pid), i = p && p.infos.find(x => x.id === aid);
  if (!i || !i.conso) return bandeau('bleu', 'Appareil', 'Appareil inconnu', { retour: '#/' });
  const k = i.conso, base = '#/appareil/' + encodeURIComponent(cle);
  const R0 = enFond(`app_${pid}_${aid}_${mois || ''}`, urlRad(pid, mois, aid), 120000), R = R0 && !R0._ko ? R0 : null;
  const h = bandeau('bleu', esc(p.nom), esc(i.nom), { retour: '#/piece/' + encodeURIComponent(pid), droite: p.h ? `<span class="droite"><b>${esc(p.h)}</b>d’humidité</span>` : '' });
  const cst = [['Humidité de la pièce', p.h || '—'], ['Seuil de démarrage', i.seuil ? i.seuil + ' %' : '—'], ['Plage automatique', i.plage || '—'], ['État', i.texte],
    ['Puissance en ce moment', k.w != null ? k.w + ' W' : '—'], ['Sur les dernières 24 h', k.kwh24 != null ? `${k.kwh24} kWh${k.e24 ? ' ≈ ' + k.e24 : ''}` : '—']];
  const gauche = `<section class="carte"><h2>Constantes</h2>${cst.map(([l, v]) => `<div class="ligne-cst"><span class="doux">${l}</span><b>${esc(v)}</b></div>`).join('')}</section>
    <section class="carte"><h2>Fonctionnement</h2><div class="rappel-pilote" style="display:flex;gap:10px;align-items:flex-start">${ic('goutte', 22, '#1E7FAE', 2.2)}<span>${esc(i.aide || '')} Rien à faire de votre côté.</span></div>
      <p class="doux petit" style="margin:10px 0 0">Le portail affiche la consommation sans commander l’appareil. Montants estimés au prix moyen de ${R ? String(R.prix_kwh).replace('.', ',') : '0,237'} € le kWh.</p></section>`;
  let droite = '';
  if (!R0) droite = `<section class="carte"><h2>Sur 24 heures</h2><p class="doux">Lecture de l’historique…</p></section><section class="carte doux">Lecture de la consommation du mois…</section>`;
  else if (!R) droite = '<section class="carte doux">Historique indisponible pour le moment. Réessayez dans un instant.</section>';
  else droite = histoDetail(R, k, base, '#1E7FAE', '30,127,174', i.seuil);
  return h + `<div class="grille g2" style="align-items:start"><div class="col">${gauche}</div><div class="col">${droite}</div></div>`;
}
// Courbe 24 h (puissance, humidité en option) et calendrier du mois, en kWh et en €
function histoDetail(R, k, base, coul, rgb, seuil) {
  const W = 480, Hh = 120, pts = R.puissance || [], mx = Math.max(100, ...pts.map(x => x[1])), hu = R.humidite || [];
  const ligne = (arr, f) => arr.map(([t, v], i) => (i ? ' L' : 'M') + (t / 24 * W).toFixed(1) + ' ' + f(v).toFixed(1)).join('');
  const yW = v => Hh - 6 - v / mx * (Hh - 16);
  const hmin = Math.min(50, ...hu.map(x => x[1])), hmax = Math.max(70, ...hu.map(x => x[1])), yH = v => Hh - 6 - (v - hmin) / (hmax - hmin) * (Hh - 16);
  const kwh24 = pts.length > 1 ? pts.reduce((s, [, v]) => s + v, 0) / 12 / 1000 : null;
  const courbe = pts.length ? `<svg viewBox="0 0 ${W} ${Hh}" width="100%" preserveAspectRatio="none" role="img" aria-label="Puissance sur les dernières 24 heures, jusqu’à ${Math.round(mx)} W" style="display:block;height:120px">
      <line x1="0" y1="${Hh - 6}" x2="${W}" y2="${Hh - 6}" stroke="#DCE3E8"/><path d="${ligne(pts, yW)} L${W} ${Hh - 6} L0 ${Hh - 6}Z" fill="rgba(${rgb},.12)"/><path d="${ligne(pts, yW)}" fill="none" stroke="${coul}" stroke-width="2"/>
      ${hu.length ? `<path d="${ligne(hu, yH)}" fill="none" stroke="#7A4E24" stroke-width="1.6" stroke-dasharray="4 3"/>${seuil ? `<line x1="0" x2="${W}" y1="${yH(seuil).toFixed(1)}" y2="${yH(seuil).toFixed(1)}" stroke="#7A4E24" opacity=".35"/>` : ''}` : ''}</svg>
      <div class="ligne doux petit" style="justify-content:space-between"><span>il y a 24 h</span><span>maintenant</span></div>
      <div class="ligne doux petit" style="gap:16px;flex-wrap:wrap"><span><b style="color:${coul}">━</b> Puissance (W, max ${Math.round(mx)} W)</span>${hu.length ? `<span><b style="color:#7A4E24">┄</b> Humidité${seuil ? ` (seuil ${seuil} %)` : ''}</span>` : ''}</div>` : '<p class="doux">Pas d’historique de puissance.</p>';
  const connus = R.jours.filter(v => v != null), vmax = Math.max(0.1, ...connus), tot = connus.reduce((a, b) => a + b, 0);
  const cases = Array.from({ length: R.premier }, () => '<span></span>').concat(R.jours.map((v, i) => {
    const bg = v == null ? 'var(--fond)' : `rgba(${rgb},${(0.08 + v / vmax * 0.55).toFixed(2)})`;
    return `<span class="jour-cal euros${R.aujourdhui === i + 1 ? ' auj' : ''}" style="background:${bg}"><small>${i + 1}</small><b>${v == null ? '' : v.toFixed(1).replace('.', ',')}</b><small class="e">${v == null ? '' : euro(v, R.prix_kwh)}</small></span>`;
  })).join('');
  return `<section class="carte"><div class="ligne"><h2 style="flex:1;margin:0">Sur 24 heures</h2></div>
      <div class="ligne" style="gap:22px;margin:4px 0 6px"><span><b style="font-size:26px">${k.w != null ? esc(k.w) + ' W' : '—'}</b> <span class="doux">maintenant</span></span>
        ${kwh24 != null ? `<span><b style="font-size:26px">${kwh24.toFixed(1).replace('.', ',')} kWh</b> <span class="doux">≈ ${euro(kwh24, R.prix_kwh)}</span></span>` : ''}</div>${courbe}</section>
    <section class="carte"><div class="ligne cal-nav"><a class="bouton" href="${base}/${R.prec}" aria-label="Mois précédent">‹</a>
      <div style="flex:1;text-align:center"><b>${esc(R.mois_lib)}</b><br><span class="doux petit">${connus.length ? `${esc(R.total)} kWh ≈ ${euro(tot, R.prix_kwh)} sur le mois` : 'Pas de mesure ce mois-ci'}</span></div>
      ${R.suiv ? `<a class="bouton" href="${base}/${R.suiv}" aria-label="Mois suivant">›</a>` : '<span class="bouton" aria-hidden="true" style="visibility:hidden">›</span>'}</div>
      <div class="cal"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${cases}</div>
      ${R.max_jour ? `<p class="petit" style="margin:8px 0 0">Jour le plus élevé : le ${R.max_jour}, ${String(R.max).replace('.', ',')} kWh ≈ ${euro(R.max, R.prix_kwh)}.</p>` : ''}</section>`;
}

// ------------------------------------------------------------------ énergie
function carteEauChaude() {
  const e = S.etat?.eau_chaude;
  if (!e) return '';
  const c = EAU_COUL[e.etat] || EAU_COUL.coupe, g = lienGuide(e.guide, 'eau'), d = lienDep(e.depannage);
  return `<section class="carte"><div class="ligne">${ic('goutte', 24, '#1E7FAE', 2.2)}<h2 style="flex:1;margin:0">Eau chaude</h2>${pastille(e.texte, c)}</div>
    <p class="doux petit" style="margin:8px 0 4px">${esc(e.aide)}</p><p class="petit" style="margin:0 0 10px">Le ballon se règle à la main, sur place. Le portail affiche seulement son état.</p>
    <div class="boutons">${g ? `<a class="bouton jaune" href="${g}">${ic('guide', 18, '#22303A')}Le régler à la main</a>` : ''}${d ? `<a class="bouton" href="${d}">Pas d’eau chaude ?</a>` : ''}</div></section>`;
}
function graphe(jours) {
  const W = 620, H = 190, n = jours.length, gap = n > 12 ? 2 : 8, bw = Math.min(60, (W - 40 - gap * (n - 1)) / n), x0 = 40 + (W - 40 - (n * bw + gap * (n - 1))) / 2;
  const max = Math.max(1, ...jours.map(j => Math.max(j.tot ?? 0, j.ch))), step = max > 300 ? 100 : max > 60 ? 20 : max > 30 ? 10 : 5, top = Math.ceil(max / step) * step;
  const y = v => 8 + (H - 8) * (1 - v / top);
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="40" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#DCE3E8"/><text x="34" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#56656F">${v}</text>`;
  jours.forEach((j, i) => {
    const x = x0 + i * (bw + gap), t = j.tot ?? j.ch, lab = n <= 12 || i % 5 === 0 || i === n - 1;
    g += `<g><title>${esc(j.lab)} : ${j.tot == null ? 'Linky pas encore transmis' : String(j.tot).replace('.', ',') + ' kWh'}, chauffage ${String(j.ch).replace('.', ',')} kWh${j.ap ? ', déshumidificateur ' + String(j.ap).replace('.', ',') + ' kWh' : ''}</title>
      ${t > j.ch + (j.ap || 0) ? `<rect x="${x}" y="${y(t)}" width="${bw}" height="${y(j.ch + (j.ap || 0)) - y(t)}" fill="#A9CBE6"/>` : ''}<rect x="${x}" y="${y(j.ch)}" width="${bw}" height="${H - y(j.ch)}" fill="#1E5A8A"/>
      ${j.ap ? `<rect x="${x}" y="${y(j.ch + j.ap)}" width="${bw}" height="${y(j.ch) - y(j.ch + j.ap)}" fill="#2FA0C8"/>` : ''}
      ${j.tot == null ? `<rect x="${x}" y="${y(Math.max(j.ch, top * .04))}" width="${bw}" height="1" fill="#A9CBE6"/>` : ''}</g>
      ${lab ? `<text x="${x + bw / 2}" y="${H + 18}" text-anchor="middle" font-size="11" fill="#56656F">${esc(j.lab)}</text>` : ''}`;
  });
  return `<svg viewBox="0 0 ${W} ${H + 26}" width="100%" role="img" aria-label="Consommation par jour : chauffage électrique et autres usages" style="display:block;overflow:visible;font-family:Nunito,sans-serif">${g}</svg>`;
}
async function vueEnergie(fin, nTxt) {
  const n = Math.max(1, Math.min(30, parseInt(nTxt, 10) || 7));
  const f = /^\d{4}-\d{2}-\d{2}$/.test(fin || '') ? fin : '';
  const droite = '<span class="droite">Compteur Linky : jusqu’à hier<br>Radiateurs : en direct</span>';
  const N = await charger(`energie_${f}_${n}`, `/api/energie?n=${n}${f ? '&fin=' + f : ''}`, 600000);
  const h = bandeau('violet', 'S’informer', 'Énergie', { droite });
  if (!N) return h + '<div class="carte doux">Consommation indisponible pour le moment.</div>' + carteEauChaude();
  const lien = (d, k) => `#/energie/${d}/${k}`;
  const ctrl = `<div class="ctrl-energie"><label class="champ">Jour<input type="date" value="${N.fin}" max="${N.hier}" data-energie-n="${n}" aria-label="Dernier jour affiché"></label>
    <div class="champ"><span>Nombre de jours</span><div class="pas"><a class="bouton" href="${lien(N.fin, Math.max(1, n - 1))}" aria-label="Un jour de moins"${n <= 1 ? ' aria-disabled="true"' : ''}>−</a><b>${n} jour${n > 1 ? 's' : ''}</b><a class="bouton" href="${lien(N.fin, Math.min(30, n + 1))}" aria-label="Un jour de plus"${n >= 30 ? ' aria-disabled="true"' : ''}>+</a></div></div>
    <div class="legende"><span><i style="background:#1E5A8A"></i>Chauffage électrique</span>${(N.app || []).length ? '<span><i style="background:#2FA0C8"></i>Déshumidificateur</span>' : ''}${N.linky ? '<span><i style="background:#A9CBE6"></i>Autres usages</span>' : ''}</div></div>`;
  const J = N.jour, rmax = Math.max(0.01, ...N.rad.map(r => r.kwh));
  const kpi = (t, v, e, s, c) => `<div class="kpi"><span>${t}</span><b${c ? ` style="color:${c}"` : ''}>${v}</b>${e ? `<em>${esc(e)}</em>` : ''}<small>${s}</small></div>`;
  const tuiles = `<div class="kpis">${N.linky ? kpi(`${esc(N.jour_lib)}, toute la maison`, J.tot ? esc(J.tot) + ' kWh' : '—', J.tot_e, J.tot ? 'Relevé du compteur Linky' : 'Pas encore transmis par Enedis') : ''}
    ${kpi(`${esc(N.jour_lib)}, chauffage électrique`, esc(J.ch || '0') + ' kWh', J.ch_e, J.pct ? esc(J.pct) + ' de la consommation' : 'Radiateurs pilotés', '#5A1D40')}
    ${n > 1 ? kpi(`Sur ${n} jours`, N.linky && N.total ? esc(N.total) + ' kWh' : esc(N.chauffage) + ' kWh', N.linky && N.total ? N.total_e : N.chauffage_e, N.linky && N.total ? `dont chauffage ${esc(N.chauffage)} kWh (${esc(N.pct || '—')})` : 'Chauffage électrique') : ''}</div>`;
  const gauche = `${tuiles}<section class="carte"><h2>Consommation par jour, en kWh</h2><div class="doux petit" style="margin:-6px 0 8px">${esc(N.lib.charAt(0).toUpperCase() + N.lib.slice(1))}</div>${graphe(N.jours)}</section>
    <p class="doux petit">${N.linky ? 'Toute la maison : compteur Linky, données de la veille transmises chaque matin par Enedis. ' : 'Compteur Linky pas encore relié : seuls les radiateurs sont affichés. '}Chauffage : mesuré par les radiateurs pilotés. Les poêles à granulés ne figurent pas dans ces chiffres, à part leur allumage électrique. Montants en euros estimés au prix moyen de ${esc(N.prix)} € le kWh.</p>`;
  const droiteCol = `<section class="carte"><h2 style="margin-bottom:0">Chauffage par radiateur</h2><div class="doux petit" style="margin-bottom:10px">Sur ${n > 1 ? n + ' jours' : esc(N.lib)}</div>
      ${N.rad.map(r => `<a class="barre-rad lien-rad" href="#/radiateur/${encodeURIComponent(r.piece || '')}" aria-label="Détail du radiateur ${esc(r.nom)}"><div class="ligne"><span style="flex:1">${esc(r.nom)}</span><b>${esc(r.texte)} kWh</b>${ic('suite', 16, '#3A6EA5', 2.6)}</div><div class="jauge"><div style="width:${Math.round(100 * r.kwh / rmax)}%"></div></div></a>`).join('')}
      ${(S.etat?.pieces || []).filter(p => p.chauffage?.type === 'non_pilote').map(p => `<div class="doux petit ligne" style="align-items:flex-start;margin-top:8px">${ic('info', 16, '#56656F')}<span>${esc(p.nom)} : radiateur pas encore piloté, sa consommation est comprise dans « autres usages ».</span></div>`).join('')}</section>
    ${(N.app || []).length ? `<section class="carte"><h2 style="margin-bottom:0">Autres appareils mesurés</h2><div class="doux petit" style="margin-bottom:10px">Sur ${n > 1 ? n + ' jours' : esc(N.lib)} · ${esc(N.jour_lib.toLowerCase())} : ${N.app.map(a => `${esc(a.nom.toLowerCase())} ${esc(a.hier)} kWh ${esc(a.hier_e || '')}`).join(', ')}</div>
      ${N.app.map(a => `<a class="barre-rad lien-rad" href="#/appareil/${encodeURIComponent(a.piece + ':' + a.id)}" aria-label="Détail : ${esc(a.nom)}"><div class="ligne"><span style="flex:1">${esc(a.nom)}</span><b>${esc(a.texte)} kWh</b><span class="doux petit">${esc(a.e || '')}</span>${ic('suite', 16, '#3A6EA5', 2.6)}</div><div class="jauge"><div style="width:100%;background:#2FA0C8"></div></div></a>`).join('')}</section>` : ''}
    <section class="carte ligne">${ic('horloge', 24, '#3A6EA5')}<div style="flex:1"><b>Aujourd’hui, radiateurs</b><div class="doux petit">Mesuré en direct depuis minuit · ${esc(N.aujourdhui_e || '')}</div></div><span class="gros">${esc(N.aujourdhui)} kWh</span></section>
    ${carteEauChaude()}`;
  return h + ctrl + `<div class="grille" style="grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);align-items:start" id="g-energie"><div class="col">${gauche}</div><div class="col">${droiteCol}</div></div>`;
}
// Choix du jour : le calendrier change l'adresse, l'écran se recharge
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches && t.matches('input[data-energie-n]') && t.value) location.hash = `#/energie/${t.value}/${t.dataset.energieN}`;
});

// ------------------------------------------------------------------ températures (0.10)
// Vue d'ensemble (#/temperatures/<période>/<jour>) et détail d'une pièce (#/temperature/<pièce>/<période>~<mois>).
// Historique : statistiques de Home Assistant (moyenne, min, max), calculées par le serveur.
const PAL_T = ['#1E5A8A', '#C27012', '#1F8A7E', '#B5542A', '#8E44AD', '#8A6A10', '#C8335F', '#3B6FD6', '#4D8A12', '#0E6E8C', '#9C3D8F'];
const EXT_T = '#6B7480';
const PER_T = [['24h', '24 h'], ['7j', '7 jours'], ['30j', '30 jours'], ['12m', '12 mois']];
const perT = p => PER_T.some(x => x[0] === p) ? p : '7j';
const humT = h => h == null ? null : h < 40 ? ['Sec', '#3B82C4'] : h <= 60 ? ['Confort', '#2F9E5B'] : h <= 70 ? ['Élevée', '#E08A1E'] : ['Très humide', '#D64545'];
const v1 = v => v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
const degT = v => v == null ? '—' : v1(v) + ' °C';
const pcT = v => v == null ? '—' : Math.round(v) + ' %';
const pointT = c => `<i class="point-t" style="background:${c}"></i>`;
const couleursT = T => { const c = {}; let i = 0; T.series.forEach(s => { c[s.id] = s.id === 'exterieur' ? EXT_T : PAL_T[i++ % PAL_T.length]; }); return c; };
function visiblesT(T) {
  if (!S.tVis) { S.tVis = {}; let n = 0; T.series.forEach(s => { S.tVis[s.id] = s.id === 'exterieur' || n++ < 4; }); }
  return S.tVis;
}
function miniT(serie, coul) {
  if (!serie || serie.length < 2) return '<div class="mini-t"></div>';
  const m = 60, pts = Array.from({ length: m }, (_, i) => serie[Math.round(i * (serie.length - 1) / (m - 1))]);
  const lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])), sp = (hi - lo) || 1;
  const d = pts.map((p, i) => (i ? 'L' : 'M') + (p[0] * 160).toFixed(1) + ' ' + (33 - (p[1] - lo) / sp * 30).toFixed(1)).join(' ');
  return `<svg class="mini-t" viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${coul}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
// Courbes : lignes [{serie, coul, pointille, k (1 = moyenne)}], échelle commune ; axe : [{x, lab}]
function courbesT(lignes, axe, { hum = false, droite = null, hauteur = 240 } = {}) {
  const W = 940, H = hauteur, X0 = 46, X1 = droite ? W - 46 : W - 8, Y0 = 10, Y1 = H - 26;
  const vals = lignes.filter(l => !l.axeDroit).flatMap(l => l.serie.map(p => p[1]));
  if (!vals.length) return '<p class="doux">Pas encore d’historique pour ces capteurs.</p>';
  const pas = hum ? 10 : 5;
  let lo = Math.floor(Math.min(...vals) / pas) * pas, hi = Math.ceil(Math.max(...vals) / pas) * pas;
  if (hi === lo) hi = lo + pas;
  const y = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0), x = f => X0 + f * (X1 - X0);
  const nb = Math.round((hi - lo) / pas);
  const yD = droite ? (v => Y1 - (v - droite.lo) / (droite.hi - droite.lo) * (Y1 - Y0)) : null;
  let g = '';
  if (hum) g += `<rect x="${X0}" y="${y(Math.min(60, hi)).toFixed(1)}" width="${X1 - X0}" height="${Math.max(0, y(Math.max(40, lo)) - y(Math.min(60, hi))).toFixed(1)}" fill="#2F9E5B" fill-opacity=".08"/>`;
  if (droite) g += `<rect x="${X0}" y="${yD(60).toFixed(1)}" width="${X1 - X0}" height="${(yD(40) - yD(60)).toFixed(1)}" fill="#2F9E5B" fill-opacity=".07"/>`;
  for (let i = 0; i <= nb; i++) {
    const v = lo + i * pas, yy = y(v).toFixed(1);
    g += `<line x1="${X0}" x2="${X1}" y1="${yy}" y2="${yy}" stroke="#E6EAF0"/><text x="${X0 - 6}" y="${+yy + 4}" text-anchor="end" font-size="12" fill="${droite ? '#9B2A4C' : '#56656F'}">${v}${hum ? ' %' : ' °'}</text>`;
    if (droite) g += `<text x="${X1 + 6}" y="${+yy + 4}" font-size="12" fill="#1E5A8A">${Math.round(droite.lo + i * (droite.hi - droite.lo) / nb)} %</text>`;
  }
  if (!hum && lo <= 5 && hi >= 5) g += `<line x1="${X0}" x2="${X1}" y1="${y(5).toFixed(1)}" y2="${y(5).toFixed(1)}" stroke="#D64545" stroke-width="1.2" stroke-dasharray="5 4"/><text x="${X0 + 4}" y="${(y(5) - 5).toFixed(1)}" font-size="12" fill="#B3261E">Hors-gel 5 °C</text>`;
  axe.forEach(a => { g += `<text x="${x(a.x).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="12" fill="#56656F">${esc(a.lab)}</text>`; });
  lignes.forEach(l => {
    const f = l.axeDroit ? yD : y;
    if (!l.serie.length || !f) return;
    const d = l.serie.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + f(p[1]).toFixed(1)).join(' ');
    g += `<path d="${d}" fill="none" stroke="${l.coul}" stroke-width="${l.epais || 2.2}"${l.pointille ? ' stroke-dasharray="6 4"' : ''} stroke-linejoin="round"/>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(lignes.map(l => l.nom).join(', '))}" style="display:block;font-family:Nunito,sans-serif">${g}</svg>`;
}
const segT = (liste, actif, lien) => `<div class="segment segment-t" role="group" aria-label="Période">${liste.map(([k, l]) => `<a class="${k === actif ? 'on' : ''}" href="${lien(k)}"${k === actif ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</div>`;
const legendeHum = `<div class="legende"><span>${pointT('#3B82C4')}Sec &lt; 40 %</span><span>${pointT('#2F9E5B')}Confort 40–60 %</span><span>${pointT('#E08A1E')}Élevée 60–70 %</span><span>${pointT('#D64545')}Très humide &gt; 70 %</span></div>`;

function vueTemperatures(perTxt, fin) {
  const per = perT(perTxt), f = /^\d{4}-\d{2}-\d{2}$/.test(fin || '') ? fin : '';
  const T0 = enFond(`temp_${per}_${f}`, `/api/temperatures?periode=${per}${f ? '&fin=' + f : ''}`, 300000), T = T0 && !T0._ko ? T0 : null;
  const h = bandeau('bleu', 'S’informer', 'Températures', { droite: '<span class="droite">Capteurs : en direct<br>Historique : Home Assistant</span>' });
  const lien = (p, d) => `#/temperatures/${p}${d ? '/' + d : ''}`;
  const mes = S.tMes === 'h' ? 'h' : 't';
  const ctrl = `<div class="ctrl-energie"><label class="champ">Jour<input type="date" value="${T ? T.fin : f}" max="${T ? T.aujourdhui : ''}" data-temp-fin="${per}" aria-label="Dernier jour affiché"></label>
    <div class="champ"><span>Période</span>${segT(PER_T, per, p => lien(p, f))}</div>
    <div class="champ"><span>Courbes</span><div class="segment segment-t" role="group" aria-label="Mesure affichée">
      <button type="button" class="${mes === 't' ? 'on' : ''}" aria-pressed="${mes === 't'}" data-temp-mes="t">Température</button><button type="button" class="${mes === 'h' ? 'on' : ''}" aria-pressed="${mes === 'h'}" data-temp-mes="h">Humidité</button></div></div>
    ${legendeHum}</div>`;
  if (!T0) return h + ctrl + '<section class="carte doux">Lecture de l’historique des températures…</section>';
  if (!T) return h + ctrl + '<section class="carte doux">Historique indisponible pour le moment. Réessayez dans un instant.</section>';
  const C = couleursT(T), V = visiblesT(T), ext = T.series.find(s => s.id === 'exterieur'), int = T.series.filter(s => s.id !== 'exterieur');
  const avecT = int.filter(s => s.t_now != null), avecH = int.filter(s => s.h_now != null);
  const froid = avecT.length ? avecT.reduce((a, b) => b.t_now < a.t_now ? b : a) : null, humide = avecH.length ? avecH.reduce((a, b) => b.h_now > a.h_now ? b : a) : null;
  const moy = (L, k) => L.length ? L.reduce((s, x) => s + x[k], 0) / L.length : null;
  const perLib = (PER_T.find(x => x[0] === per) || [])[1];
  const kpi = (t, v, s1, s2) => `<div class="kpi"><span>${t}</span><b>${v}</b><em class="kpi-t">${s1}</em><small>${s2}</small></div>`;
  const kpis = `<div class="kpis">${ext ? kpi('Dehors, en ce moment', degT(ext.t_now), 'Humidité ' + pcT(ext.h_now), ext.rt ? `min ${degT(ext.rt.min)} · max ${degT(ext.rt.max)} sur ${perLib}` : '') : ''}
    ${froid ? kpi('Pièce la plus froide', degT(froid.t_now), esc(froid.nom), 'Hors-gel automatique sous 5 °C') : ''}
    ${humide ? kpi('Pièce la plus humide', pcT(humide.h_now), esc(humide.nom), 'Déshumidificateur du salon au-dessus de 64 %') : ''}
    ${avecT.length ? kpi('Maison, en moyenne', degT(moy(avecT, 't_now')), 'Humidité ' + pcT(moy(avecH, 'h_now')), `${int.length} pièces mesurées`) : ''}</div>`;
  const tuile = s => {
    const hs = humT(s.h_now), r = mes === 'h' ? s.rh : s.rt, fm = mes === 'h' ? pcT : degT;
    return `<a class="tuile-t" href="#/temperature/${encodeURIComponent(s.id)}/${per}" aria-label="${esc(s.nom)} : détail">
      <span class="ligne" style="justify-content:space-between;gap:6px"><b>${esc(s.nom)}</b>${ic('suite', 16, 'var(--bleu)', 2.6)}</span>
      <span class="val-t">${degT(s.t_now)}</span>
      <span class="ligne hum-t">${ic('goutte', 15, 'var(--bleu)', 2.2)}${pcT(s.h_now)}${hs ? `${pointT(hs[1])}<span>${hs[0]}</span>` : ''}</span>
      ${miniT(mes === 'h' ? s.h : s.t, C[s.id])}<small class="doux">${r ? `min ${fm(r.min)} · max ${fm(r.max)}` : 'Pas d’historique'}</small></a>`;
  };
  const niveaux = T.niveaux.filter(n => int.some(s => s.niveau === n)).map(n => `<h2 class="titre-niveau">${esc(n)}</h2><div class="grille g5">${int.filter(s => s.niveau === n).map(tuile).join('')}</div>`).join('');
  const lignes = T.series.filter(s => V[s.id]).map(s => ({ serie: mes === 'h' ? s.h : s.t, coul: C[s.id], pointille: s.id === 'exterieur', nom: s.nom }));
  const puces = T.series.map(s => `<button type="button" class="puce-t" data-temp-vis="${esc(s.id)}" aria-pressed="${!!V[s.id]}" style="--c:${C[s.id]}">${pointT(V[s.id] ? C[s.id] : '#C3CAD3')}${esc(s.nom)}</button>`).join('');
  const courbe = `<section class="carte"><div class="ligne" style="justify-content:space-between;flex-wrap:wrap;align-items:flex-start"><div><h2 style="margin:0">${mes === 'h' ? 'Évolution de l’humidité, en %' : 'Évolution des températures, en °C'}</h2><div class="doux petit">${esc(T.lib)}</div></div>
      <div class="boutons"><button type="button" class="bouton" data-temp-tout="1">Tout afficher</button><button type="button" class="bouton" data-temp-tout="0">Dehors seul</button></div></div>
      <div class="puces-t" role="group" aria-label="Pièces affichées sur la courbe">${puces}</div>${courbesT(lignes, T.axe, { hum: mes === 'h' })}</section>`;
  const tableau = `<section class="carte"><h2 style="margin-bottom:0">Sur la période, pièce par pièce</h2><div class="doux petit" style="margin-bottom:6px">${esc(T.lib)}</div><div style="overflow-x:auto">
    <table class="tableau-t"><thead><tr><th>Pièce</th><th>Niveau</th><th class="n">T° min</th><th class="n">T° moyenne</th><th class="n">T° max</th><th class="n">Humidité min – max</th><th class="n">Humidité moy.</th></tr></thead><tbody>
    ${T.series.map(s => `<tr><td><span class="ligne" style="gap:8px">${pointT(C[s.id])}<b>${esc(s.nom)}</b></span></td><td class="doux">${esc(s.niveau)}</td><td class="n">${degT(s.rt?.min)}</td><td class="n"><b>${degT(s.rt?.moy)}</b></td><td class="n">${degT(s.rt?.max)}</td><td class="n">${s.rh ? pcT(s.rh.min) + ' – ' + pcT(s.rh.max) : '—'}</td><td class="n"><b>${pcT(s.rh?.moy)}</b></td></tr>`).join('')}
    </tbody></table></div></section>`;
  return h + ctrl + kpis + niveaux + courbe + tableau +
    `<p class="doux petit">Capteurs Zigbee de chaque pièce, relevés par Home Assistant. Historique : moyennes, minimums et maximums ${T.pas === '5minute' ? 'par 5 minutes' : T.pas === 'hour' ? 'par heure' : T.pas === 'day' ? 'par jour' : 'par semaine'}. Touchez une pièce pour voir sa courbe et son calendrier. Calculé à ${esc(T.calcule)}.</p>`;
}

function vueTemperature(id, b) {
  const [perTxt, mois] = (b || '').split('~'), per = perT(perTxt), m = /^\d{4}-\d{2}$/.test(mois || '') ? mois : '';
  const R0 = enFond(`tpiece_${id}_${per}_${m}`, `/api/temperature?piece=${encodeURIComponent(id)}&periode=${per}${m ? '&mois=' + m : ''}`, 300000), R = R0 && !R0._ko ? R0 : null;
  const p = S.etat?.pieces?.find(x => x.id === id);
  const nom = R?.nom || p?.nom || 'Pièce';
  const h = bandeau('bleu', 'Températures' + (R?.niveau ? ' · ' + R.niveau : ''), esc(nom), { retour: '#/temperatures/' + per,
    droite: R && R.t_now != null ? `<span class="droite"><b>${degT(R.t_now)}</b>${R.h_now != null ? pcT(R.h_now) + ' d’humidité' : ''}</span>` : '' });
  const base = k => `#/temperature/${encodeURIComponent(id)}/${k}${m ? '~' + m : ''}`;
  const ext = S.tExt !== false;
  const ctrl = `<div class="ctrl-energie"><div class="champ"><span>Période</span>${segT(PER_T, per, base)}</div>
    <button type="button" class="bouton case-t" data-temp-ext aria-pressed="${ext}"><i></i>Comparer avec dehors</button></div>`;
  if (!R0) return h + ctrl + '<section class="carte doux">Lecture de l’historique de la pièce…</section>';
  if (!R) return h + ctrl + '<section class="carte doux">Historique indisponible pour le moment. Réessayez dans un instant.</section>';
  const hs = humT(R.h_now), perLib = (PER_T.find(x => x[0] === per) || [])[1];
  const kpi = (t, v, s1, s2) => `<div class="kpi"><span>${t}</span><b>${v}</b><em class="kpi-t">${s1}</em><small>${s2}</small></div>`;
  const ch = p?.chauffage;
  const radiateur = ch?.type === 'radiateur' ? `<a class="kpi lien-kpi" href="#/radiateur/${encodeURIComponent(id)}"><span>Radiateur de la pièce</span><b>${esc((ch.modes.find(x => x.valeur === ch.mode) || {}).libelle || '—')}</b><em class="kpi-t">${p.chauffage_conso?.w != null ? esc(p.chauffage_conso.w) + ' W en ce moment' : esc(ch.etat || '')}</em><small class="ligne" style="gap:2px;color:var(--bleu);font-weight:800">Détail du radiateur${ic('suite', 14, 'var(--bleu)', 2.6)}</small></a>`
    : `<a class="kpi lien-kpi" href="#/piece/${encodeURIComponent(id)}"><span>Pièce</span><b style="font-size:22px">${esc(nom)}</b><em class="kpi-t">Lumières et chauffage</em><small class="ligne" style="gap:2px;color:var(--bleu);font-weight:800">Ouvrir la pièce${ic('suite', 14, 'var(--bleu)', 2.6)}</small></a>`;
  const kpis = `<div class="kpis">${kpi('En ce moment', degT(R.t_now), `Humidité ${pcT(R.h_now)}${hs ? ' · ' + hs[0] : ''}`, R.ext_now != null ? 'Dehors : ' + degT(R.ext_now) : '')}
    ${kpi('Température sur ' + perLib, degT(R.rt?.moy), 'en moyenne', R.rt ? `min ${degT(R.rt.min)} · max ${degT(R.rt.max)}` : '')}
    ${kpi('Humidité sur ' + perLib, pcT(R.rh?.moy), 'en moyenne', R.rh ? `min ${pcT(R.rh.min)} · max ${pcT(R.rh.max)}` : '')}${radiateur}</div>`;
  const hv = R.h.map(x => x[1]), hlo = Math.min(20, ...hv), hhi = Math.max(80, ...hv);
  const lignes = [ext && R.ext.length ? { serie: R.ext, coul: EXT_T, nom: 'Dehors', epais: 1.8 } : null, R.h.length ? { serie: R.h, coul: '#1E5A8A', pointille: true, axeDroit: true, nom: 'Humidité' } : null,
    { serie: R.t, coul: '#C8335F', epais: 2.6, nom: 'Température' }].filter(Boolean);
  const courbe = `<section class="carte"><div class="ligne" style="justify-content:space-between;flex-wrap:wrap;align-items:flex-start"><div><h2 style="margin:0">Température et humidité</h2><div class="doux petit">${esc(R.lib)} · bande verte : humidité de confort 40–60 %</div></div>
      <div class="legende"><span><i style="background:#C8335F;height:4px"></i>Température (°C, à gauche)</span>${R.h.length ? '<span><i style="background:repeating-linear-gradient(90deg,#1E5A8A 0 5px,transparent 5px 8px);height:3px"></i>Humidité (%, à droite)</span>' : ''}${ext && R.ext.length ? `<span><i style="background:${EXT_T};height:3px"></i>Dehors (°C)</span>` : ''}</div></div>
      ${courbesT(lignes, R.axe, { droite: R.h.length ? { lo: Math.floor(hlo / 10) * 10, hi: Math.ceil(hhi / 10) * 10 } : null, hauteur: 260 })}</section>`;
  const C = R.cal, lienM = k => `#/temperature/${encodeURIComponent(id)}/${per}~${k}`;
  const cases = Array.from({ length: C.premier }, () => '<span></span>').concat(C.jours.map((j, i) => {
    if (!j || j.tmin == null) return `<span class="jour-cal jour-t vide${C.aujourdhui === i + 1 ? ' auj' : ''}"><small>${i + 1}</small></span>`;
    const g = Math.max(0, (j.tmin - 0) / 25 * 100), w = Math.max(4, (j.tmax - j.tmin) / 25 * 100);
    return `<span class="jour-cal jour-t${C.aujourdhui === i + 1 ? ' auj' : ''}"><small>${i + 1}</small><b>${v1(j.tmin)} – ${v1(j.tmax)}°</b><span class="barre-j"><i style="left:${Math.min(96, g).toFixed(0)}%;width:${w.toFixed(0)}%"></i></span><small>${j.hmoy != null ? j.hmoy + ' %' : ''}</small></span>`;
  })).join('');
  const ex = (t, e, f) => e ? `<span>${t} : <b>le ${e.jour}, ${f(e.v)}</b></span>` : '';
  const cal = `<section class="carte"><div class="ligne cal-nav"><a class="bouton" href="${lienM(C.prec)}" aria-label="Mois précédent">‹</a>
      <div style="flex:1;text-align:center"><b>${esc(C.mois_lib)}</b><br><span class="doux petit">Température la plus basse et la plus haute du jour, humidité moyenne</span></div>
      ${C.suiv ? `<a class="bouton" href="${lienM(C.suiv)}" aria-label="Mois suivant">›</a>` : '<span class="bouton" aria-hidden="true" style="visibility:hidden">›</span>'}</div>
      <div class="cal"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${cases}</div>
      <div class="ligne petit" style="flex-wrap:wrap;gap:6px 18px;margin-top:10px">${ex('Le plus froid', C.froid, degT)}${ex('Le plus chaud', C.chaud, degT)}${ex('Humidité la plus haute', C.humide, pcT)}</div>
      <p class="doux petit" style="margin:6px 0 0">Barre : écart entre le minimum et le maximum du jour, sur une échelle de 0 à 25 °C.</p></section>`;
  return h + ctrl + kpis + courbe + cal;
}
// Commandes de l'écran Températures (sans aller-retour avec la maison)
document.addEventListener('click', e => {
  const t = e.target.closest('[data-temp-mes],[data-temp-vis],[data-temp-tout],[data-temp-ext]');
  if (!t) return;
  if (t.dataset.tempMes) S.tMes = t.dataset.tempMes;
  else if (t.dataset.tempVis) { S.tVis = S.tVis || {}; S.tVis[t.dataset.tempVis] = !S.tVis[t.dataset.tempVis]; }
  else if (t.dataset.tempTout) Object.keys(S.tVis || {}).forEach(k => { S.tVis[k] = t.dataset.tempTout === '1' || k === 'exterieur'; });
  else if (t.hasAttribute('data-temp-ext')) S.tExt = S.tExt === false;
  rendre(false, true);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches && t.matches('input[data-temp-fin]') && t.value) location.hash = `#/temperatures/${t.dataset.tempFin}/${t.value}`;
});

// ------------------------------------------------------------------ météo
// Course du soleil sur 24 h (entité sun.sun), dessinée en SVG
const DIRECTIONS = ['Nord', 'Nord-nord-est', 'Nord-est', 'Est-nord-est', 'Est', 'Est-sud-est', 'Sud-est', 'Sud-sud-est', 'Sud', 'Sud-sud-ouest', 'Sud-ouest', 'Ouest-sud-ouest', 'Ouest', 'Ouest-nord-ouest', 'Nord-ouest', 'Nord-nord-ouest'];
function duree(h) { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; }
function carteSoleil(S0) {
  const h = S0 && S0.h;
  if (!h || h.lever == null || h.coucher == null || h.midi == null) return `<div class="carte"><h2>Soleil</h2><p class="doux">Données du soleil indisponibles.</p></div>`;
  const W = 600, Hh = 140, hor = 80, K = 95, n = h.maintenant;
  const w = 2 * Math.PI / 24, c0 = Math.cos(w * (h.midi - h.lever));
  const y = t => { const e = Math.cos(w * (t - h.midi)) - c0; return hor - K * e * (e > 0 ? 1 : 0.4); };
  const X = t => t / 24 * W, P = L => 'M' + L.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(' L') + ' Z';
  const pts = []; for (let i = 0; i <= 192; i++) { const t = i / 8; pts.push([X(t), y(t)]); }
  const avant = pts.filter(p => p[0] <= X(h.lever)).concat([[X(h.lever), hor]]);
  const apres = [[X(h.coucher), hor]].concat(pts.filter(p => p[0] >= X(h.coucher)));
  const leve = n > h.lever && n < h.coucher;
  const jour = leve ? [[X(h.lever), hor]].concat(pts.filter(p => p[0] > X(h.lever) && p[0] < X(n)), [[X(n), y(n)], [X(n), hor]]) : [];
  const nx = X(n), ny = y(n), astre = leve
    ? `<circle cx="${nx}" cy="${ny}" r="16" fill="#F8C81E" opacity=".28"/><circle cx="${nx}" cy="${ny}" r="11" fill="#F8C81E" stroke="#E0A800" stroke-width="1.5"/>`
    : `<circle cx="${nx}" cy="${ny}" r="10" fill="#E8EDF2" stroke="#8A97A1" stroke-width="1.5"/><circle cx="${nx + 4}" cy="${ny - 3}" r="8" fill="#22214F"/>`;
  const svg = `<svg viewBox="0 0 ${W} ${Hh}" width="100%" role="img" aria-label="Course du soleil : lever ${S0.lever}, coucher ${S0.coucher}. Il est ${S0.maintenant}." style="display:block">
    <defs><linearGradient id="g-nuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3E3A8C"/><stop offset="1" stop-color="#22214F"/></linearGradient>
    <linearGradient id="g-jour" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE0F7"/><stop offset="1" stop-color="#7DBBE8"/></linearGradient></defs>
    <path d="${P(avant)}" fill="url(#g-nuit)"/><path d="${P(apres)}" fill="url(#g-nuit)" opacity=".55"/>${jour.length ? `<path d="${P(jour)}" fill="url(#g-jour)"/>` : ''}
    <path d="${'M' + pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(' L')}" fill="none" stroke="#8A97A1" stroke-width="1.5"/>
    <line x1="0" y1="${hor}" x2="${W}" y2="${hor}" stroke="#8A97A1" stroke-width="1.2"/>
    <line x1="${X(h.lever)}" y1="4" x2="${X(h.lever)}" y2="${hor}" stroke="#C5CED5"/><line x1="${X(h.coucher)}" y1="4" x2="${X(h.coucher)}" y2="${hor}" stroke="#C5CED5"/>
    ${astre}<text x="${nx}" y="${ny - 20}" text-anchor="middle" font-size="13" font-weight="800" fill="#22303A">${esc(S0.maintenant)}</text></svg>`;
  const lab = (t, v, c) => `<div><span class="lab" style="color:${c || '#B86A00'}">${t}</span><b>${esc(v || '–')}</b></div>`;
  const reste = leve ? ['Coucher dans', duree(h.coucher - n)] : ['Lever dans', duree((h.lever - n + 24) % 24)];
  const dir = S0.azimut != null ? DIRECTIONS[Math.round(S0.azimut / 22.5) % 16] : '–';
  const pil = (t, v) => `<div><span>${t}</span><b>${esc(v)}</b></div>`;
  return `<div class="carte soleil-carte"><h2 class="ligne" style="gap:8px">${ic('soleil', 20, '#E0A800', 2.2)}Soleil aujourd’hui</h2>
    <div class="soleil-haut"><div style="left:${(h.lever / 24 * 100).toFixed(1)}%">${lab('Lever du soleil', S0.lever)}</div><div style="left:${(h.coucher / 24 * 100).toFixed(1)}%">${lab('Coucher du soleil', S0.coucher)}</div></div>${svg}
    <div class="soleil-bas">${lab('Aube', S0.aube, '#6B5FB5')}${lab('Midi solaire', S0.midi)}${lab('Crépuscule', S0.crepuscule, '#6B5FB5')}</div>
    <div class="soleil-infos">${pil('Durée du jour', duree(h.coucher - h.lever))}${pil(reste[0], reste[1])}${pil('Hauteur', S0.hauteur != null ? String(Math.round(S0.hauteur * 10) / 10).replace('.', ',') + '°' : '–')}${pil('Direction', dir)}</div></div>`;
}
const VENTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const CIEL = { 'clear-night': '☾', sunny: '☀', partlycloudy: '⛅', cloudy: '☁', rainy: '🌧', pouring: '🌧', snowy: '❄', 'snowy-rainy': '🌨', fog: '🌫', lightning: '⚡', 'lightning-rainy': '⛈', windy: '💨', hail: '🌨' };
async function vueMeteo() {
  const M = await charger('meteo', '/api/meteo', 600000);
  if (!M) return bandeau('violet', 'S’informer', 'Météo') + '<div class="carte doux">Météo indisponible pour le moment.</div>';
  const vig = M.vigilance && !/vert|green/i.test(M.vigilance) ? `<span class="droite"><span class="pilule-b" style="background:#FFE58A;color:#4A3A00">Vigilance ${esc(M.vigilance.toLowerCase())}</span></span>` : '';
  const conseils = [];
  const gel = M.jours.filter(j => j.min && parseFloat(j.min.replace(',', '.')) < 0);
  if (gel.length) conseils.push(`Gel prévu ${gel.length > 1 ? 'plusieurs nuits' : 'cette nuit'} : routes glissantes le matin.`);
  const neige = M.jours.find(j => /snow/.test(j.cond || ''));
  if (neige) conseils.push(`Neige possible ${esc(neige.j)} (${esc(neige.mm)} mm) : pneus neige ou chaînes.`);
  if (M.vigilance && !/vert|green/i.test(M.vigilance)) conseils.push('Vigilance en cours : consultez Météo-France avant de prendre la route.');
  const vd = M.vent_dir != null ? VENTS[Math.round(M.vent_dir / 22.5) % 16] + ', ' : '';
  return bandeau('violet', 'S’informer', 'Météo', { droite: vig }) + `<div class="grille g2" style="align-items:start"><div class="col">
    <div class="carte"><div class="ligne"><span style="font-size:54px;line-height:1" aria-hidden="true">${CIEL[M.cond] || ''}</span><div style="flex:1"><b style="font-size:24px">${esc(M.cond_txt || '')}</b><div class="doux">${esc(M.lieu)}</div></div><b style="font-size:56px;line-height:1">${esc(M.t || '–')}°</b></div>
      <div class="g2f" style="margin-top:12px"><div><span class="doux">Vent</span><br><b>${vd}${esc(M.vent || '–')} km/h</b></div><div><span class="doux">Humidité</span><br><b>${M.humidite ?? '–'} %</b></div>
      <div><span class="doux">Pression</span><br><b>${esc(M.pression || '–')} hPa</b></div><div><span class="doux">Nuages</span><br><b>${M.nuages ?? '–'} %</b></div></div></div>
    <div class="carte"><h2>Prochaines heures</h2><div class="heures">${M.heures.map(x => `<div><b>${esc(x.h)}</b><div style="font-size:22px" aria-hidden="true">${CIEL[x.cond] || ''}</div><b>${esc(x.t)}°</b><div class="petit" style="color:#3A6EA5">${esc(x.mm)} mm</div></div>`).join('')}</div></div>
    ${carteSoleil(M.soleil)}</div>
    <div class="col"><div class="carte jours"><h2>Prochains jours</h2>${M.jours.map(j => `<div class="j"><b>${esc(j.j)}</b><span><span aria-hidden="true">${CIEL[j.cond] || ''}</span> <span class="doux">${esc(j.mm)} mm</span></span><b>${esc(j.max)}°</b><span style="color:#3A6EA5;font-weight:700">${esc(j.min)}°</span></div>`).join('')}</div>
    <div class="conseils-sejour"><h2 style="font-size:19px;margin-bottom:6px">Conseils pour votre séjour</h2><ul style="margin:0;padding-left:20px;line-height:1.6">${conseils.map(c => `<li>${c}</li>`).join('')}</ul></div></div></div>`;
}

// ------------------------------------------------------------------ guide
function aide(id) {
  const f = id && toutesFiches(S.guide).find(x => x.id === id);
  return f ? `<a class="aide-guide" href="#/guide/${esc(id)}" aria-label="Guide : ${esc(f.titre)}" title="Guide : ${esc(f.titre)}">${ic('info', 22, 'currentColor', 2.2)}</a>` : '';
}
function toutesFiches(G) { return (G?.themes || []).flatMap(t => (t.fiches || []).map(f => Object.assign({ theme: t.titre, couleur: t.couleur, themeId: t.id }, f))); }
// Icônes des grands thèmes du guide (trait, couleur du thème)
const ICONES_THEME = {
  arriver: '<circle cx="15" cy="9" r="4"/><path d="M12 12 4 20M6.5 17.5l2 2M9 15l2 2"/>',
  poeles: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 0-2 0-5 1-7z"/>',
  radiateurs: '<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M8 8v6M12 8v6M16 8v6M7 17v3M17 17v3"/>',
  energie: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  vivre: '<path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  autour: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  partir: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  probleme: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  livre: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'
};
const icTheme = (id, c = 'currentColor', t = 24) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES_THEME[id] || ICONES_THEME.livre}</svg>`;
const nbFiches = n => `${n} fiche${n > 1 ? 's' : ''}`;
const chevron = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A97A1" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const ligneFiche = f => `<a href="#/guide/${esc(f.id)}"><span>${esc(f.titre)}</span>${f.duree ? `<span class="chip">${esc(f.duree)}</span>` : ''}${chevron}</a>`;

// Guide : accueil en tuiles (un bouton par grand thème), puis liste des fiches du thème, puis la fiche.
async function vueGuide(id) {
  const G = await chargerGuide();
  if (!G) return bandeau('jaune', 'Guide', 'Guide de la maison') + '<div class="carte doux">Guide indisponible.</div>';
  const fiches = toutesFiches(G);
  const theme = (G.themes || []).find(t => t.id === id);
  if (theme) {
    return bandeau('jaune', 'Guide', esc(theme.titre), { retour: '#/guide' }) +
      `<nav class="fiches-theme" aria-label="Fiches : ${esc(theme.titre)}" style="--c:${esc(theme.couleur || 'var(--jaune)')}">${(theme.fiches || []).map(ligneFiche).join('')}</nav>`;
  }
  if (id === 'depannages') {
    return bandeau('jaune', 'Guide', 'Un problème ?', { retour: '#/guide' }) +
      `<nav class="fiches-theme" aria-label="Dépannages" style="--c:var(--warn)">${(G.depannages || []).map(d => `<a href="#/depannage/${esc(d.id)}"><span>${esc(d.titre)}</span>${chevron}</a>`).join('')}</nav>`;
  }
  const f = fiches.find(x => x.id === id);
  if (f) return bandeau('jaune', 'Guide', esc(f.theme), { retour: '#/guide/' + encodeURIComponent(f.themeId) }) + fiche(f, fiches);
  return bandeau('jaune', 'Guide', esc(G.titre || 'Guide de la maison')) +
    `<label class="recherche">${ic('loupe', 20, '#56656F')}<span class="cache">Chercher dans le guide</span><input id="recherche" type="search" placeholder="Chercher : granulés, Linky, draps…" value="${esc(S.recherche)}"></label>
    <div id="liste-fiches" style="margin-top:12px">${listeFiches(G)}</div>`;
}
function listeFiches(G) {
  const q = S.recherche.trim().toLowerCase();
  if (!q) {
    const nbDep = (G.depannages || []).length;
    return `<div class="tuiles-guide">${(G.themes || []).map(t => `<a class="tuile-theme" href="#/guide/${esc(t.id)}" style="--c:${esc(t.couleur || 'var(--jaune)')}">
      <span class="pastille">${icTheme(t.id)}</span><span><b>${esc(t.titre)}</b><small>${nbFiches((t.fiches || []).length)}</small></span></a>`).join('')}
      ${nbDep ? `<a class="tuile-theme probleme" href="#/guide/depannages"><span class="pastille">${icTheme('probleme', '#fff')}</span><span><b>Un problème ?</b><small>${nbDep} dépannage${nbDep > 1 ? 's' : ''}</small></span></a>` : ''}</div>`;
  }
  const r = toutesFiches(G).filter(f => (f.titre + ' ' + (f.etapes || []).join(' ') + ' ' + (f.important || '')).toLowerCase().includes(q));
  return r.length ? `<nav class="fiches-theme" aria-label="Résultats">${r.map(f => `<a href="#/guide/${esc(f.id)}" style="--c:${esc(f.couleur || 'var(--jaune)')}"><span>${esc(f.titre)}<small>${esc(f.theme)}</small></span>${chevron}</a>`).join('')}</nav>`
    : '<div class="carte doux">Aucune fiche ne correspond.</div>';
}
function rendreListeGuide() {
  const l = $('#liste-fiches');
  if (l && S.guide) l.innerHTML = listeFiches(S.guide);
}
function fiche(f, fiches) {
  const voir = (f.voir_aussi || []).map(id => fiches.find(x => x.id === id)).filter(Boolean);
  const img = f.image || f.photo;
  return `<article class="carte"><span class="doux petit gras" style="color:${esc(f.couleur || '')}">${esc(f.theme)}</span><h2 style="font-size:26px;margin:2px 0 8px">${esc(f.titre)}</h2>
    ${f.duree ? `<span class="chip">${esc(f.duree)}</span>` : ''}
    ${img ? `<figure class="fig-fiche"><img class="photo" src="/guide/photos/${encodeURIComponent(img)}" alt="${esc(f.legende || f.titre)}" onerror="this.parentNode.remove()">${f.legende ? `<figcaption class="doux petit">${esc(f.legende)}</figcaption>` : ''}</figure>` : ''}
    <ol class="etapes" style="margin-top:10px">${(f.etapes || []).map(e => `<li>${esc(String(e).replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>
    ${f.important ? `<div class="important" style="margin-top:10px"><b>Important :</b> ${esc(f.important)}</div>` : ''}
    ${voir.length ? `<h3 style="margin:16px 0 6px">Voir aussi</h3><div class="boutons">${voir.map(v => `<a class="bouton" href="#/guide/${esc(v.id)}">${esc(v.titre)}</a>`).join('')}</div>` : ''}</article>`;
}

// ------------------------------------------------------------------ dépannage
async function vueDepannage(id) {
  const G = await chargerGuide();
  const d = (G?.depannages || []).find(x => x.id === id);
  if (!d) return bandeau('jaune', 'Un problème ?', 'Dépannage introuvable', { retour: '#/guide' });
  if (!S.dep || S.dep.id !== id) S.dep = { id, q: d.debut || d.questions[0].id, n: 1, fin: null };
  const fiches = toutesFiches(G);
  let corps;
  if (S.dep.fiche) {
    const f = fiches.find(x => x.id === S.dep.fiche);
    corps = `<span class="doux petit gras">Solution</span>${f ? fiche(f, fiches) : ''}`;
  } else if (S.dep.fin) {
    corps = `<div class="carte"><span class="doux petit gras">Solution</span><p style="font-size:18px;margin-top:6px">${esc(S.dep.fin)}</p></div>`;
  } else {
    const q = d.questions.find(x => x.id === S.dep.q);
    corps = `<div class="carte"><span class="doux petit gras">Question ${S.dep.n}</span><h2 style="font-size:22px;margin:4px 0">${esc(q.texte)}</h2>${q.aide ? `<p class="doux" style="margin-bottom:10px">${esc(q.aide)}</p>` : ''}
      <div class="reponses">${q.reponses.map(r => `<button class="bouton" data-dep='${attrJ(r)}'>${esc(r.texte)}</button>`).join('')}</div></div>`;
  }
  const contact = (G.contacts || [])[0];
  return bandeau('jaune', 'Un problème ?', esc(d.titre), { retour: '#/guide' }) + `<p class="doux">Répondez aux questions, le guide vous mène à la bonne solution.</p>${corps}
    <div class="boutons">${S.dep.n > 1 || S.dep.fin || S.dep.fiche ? `<button class="bouton" data-dep='${attrJ({ recommencer: true })}'>Recommencer</button>` : ''}
    ${contact && /[0-9]/.test(contact.tel) ? `<a class="bouton sombre" href="tel:${esc(String(contact.tel).replace(/[^0-9+]/g, ''))}">Toujours bloqué ? Appeler : ${esc(contact.nom)}</a>` : ''}</div>`;
}
function depannageChoix(r) {
  if (r.recommencer) { S.dep = null; return rendre(); }
  if (r.depannage) { S.dep = null; location.hash = '#/depannage/' + r.depannage; return; }
  if (r.suite) Object.assign(S.dep, { q: r.suite, n: S.dep.n + 1 });
  else if (r.fiche) S.dep.fiche = r.fiche;
  else if (r.fin) S.dep.fin = r.fin;
  rendre();
}

// ------------------------------------------------------------------ démarrage
window.rafraichir = rafraichir;
(async () => {
  S.pile = 1;
  chargerGuide().then(() => { if (!STATIQUES.has(route().r)) rendre(false); });
  setInterval(chargerGuide, 600000);
  await rafraichir();
  rendre(true);
  setInterval(() => { if (!document.hidden && !S.occupe) rafraichir(); }, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rafraichir(); });
})();
