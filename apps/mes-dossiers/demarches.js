/* Interface de l'appli « Démarches ». Les données passent toujours en texte, jamais en HTML. */
{
const $ = s => document.querySelector(s);
const NB = '\u00a0';

/* ---------- Création d'éléments : les données passent toujours en texte, jamais en HTML ---------- */
const h = (nom, attrs, ...enfants) => {
  const e = document.createElement(nom);
  let valeur;
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (k === 'value') valeur = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat(9).filter(x => x !== undefined && x !== null && x !== false));
  if (valeur !== undefined) e.value = valeur;
  return e;
};
const TRACES = {
  plus:'M12 5v14M5 12h14', chevron:'M6 9l6 6 6-6', crayon:'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3', dossier:'M3 6h6l2 2.500h10V19H3z',
  cadenas:'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', envoi:'M12 4v11M8 11l4 4 4-4M5 20h14', carnet:'M6 3h13v18H6zM4 8h3M4 12h3M4 16h3M10.500 8h5M10.500 12h5', imprimante:'M7 8V3h10v5M7 17H4V8h16v9h-3M7 13h10v8H7z', copie:'M9 9h11v11H9zM5 15H4V4h11v1',
  loupe:'M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13M16 16l4.500 4.500', retour:'M15 5l-7 7 7 7', reporter:'M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4M9 15.300h6M12.800 13l2.300 2.300-2.300 2.300', coche:'M5 12.500l4.500 4.500L19 7', croix:'M6 6l12 12M18 6L6 18', piece:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  telephone:'M6.500 3.500l3 .800 1 4-2 1.700a11.500 11.500 0 0 0 5.500 5.500l1.700-2 4 1 .800 3c0 1.600-1.200 3-3 3C10.600 20.500 3.500 13.400 3.500 6.500c0-1.800 1.400-3 3-3z',
};
const icone = nom => {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', TRACES[nom]); s.append(p);
  return s;
};
/* Espaces insécables à la française, et passages en arabe isolés de droite à gauche */
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const COLLES = new RegExp(`(\\d|1er) (?=\\d{3}(?!\\d)|MAD|ans|jours?|mois|${MOIS.join('|')})|(art\\.|réf\\.|n°|≈) `, 'g');
const fr = s => String(s ?? '').replace(/ ([:;?!»%])/g, NB + '$1').replace(/« /g, '«' + NB).replace(COLLES, (m, a, b) => (a || b) + NB);
const AR = '\\u0600-\\u06ff\\u0750-\\u077f\\u08a0-\\u08ff\\ufb50-\\ufdff\\ufe70-\\ufeff';
const ARABE = new RegExp(`([${AR}](?:[${AR}\\s]*[${AR}])?)`, 'g');
const REFERENCE = /(\d+(?:-\d+)+)/; // « 12-3-45 » ne se coupe pas en fin de ligne
const texte = s => fr(s).split(ARABE).map((m, i) => i % 2 ? h('span', { class:'arabe', lang:'ar', dir:'rtl' }, m) : m.split(REFERENCE).map((x, j) => j % 2 ? h('span', { class:'nb' }, x) : x));
/* « Libellé : texte » par ligne */
const points = s => String(s ?? '').split('\n').filter(l => l.trim()).map(l => {
  const i = l.indexOf(':');
  return i > 0 && i < 42 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ['', l.trim()];
});
const infos = s => h('div', { class:'infos' }, points(s).map(([nom, t]) => h('p', {}, nom && [h('b', {}, texte(nom), NB + ':'), ' '], texte(t))));

/* ---------- Dates ---------- */
const deux = n => String(n).padStart(2, '0');
const lire = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) : null;
const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`; };
const jours = (a, b) => Math.round((lire(b) - lire(a)) / 864e5);
const finDeMois = s => { const d = lire(s); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() === d.getDate(); };
const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
const mois = s => MOIS[lire(s).getMonth()];
const an = s => lire(s).getFullYear();
const jour = s => { const n = lire(s).getDate(); return n === 1 ? '1er' : String(n); };
const dateLongue = s => lire(s) ? `${jour(s)} ${mois(s)} ${an(s)}` : '';
const de = m => (/^[ao]/.test(m) ? "d'" : 'de ') + m;
const auPlusTard = s => finDeMois(s) ? `fin ${mois(s)} ${an(s)}` : `le ${dateLongue(s)}`;
const s = n => n > 1 ? 's' : '';

/* Titre de groupe, au mois près : « Octobre – décembre 2026 » */
const periode = t => {
  if (!lire(t.fin)) return 'En continu';
  if (!lire(t.debut)) return `D'ici ${auPlusTard(t.fin)}`;
  const f = `${mois(t.fin)} ${an(t.fin)}`;
  if (t.debut.slice(0, 7) === t.fin.slice(0, 7)) return maj(f);
  return `${maj(mois(t.debut))}${an(t.debut) === an(t.fin) ? '' : ' ' + an(t.debut)} – ${f}`;
};
const moisEntiers = t => !lire(t.fin) || !lire(t.debut) || (t.debut.endsWith('-01') && finDeMois(t.fin));
/* Fenêtre exacte : « Du 9 mars au 9 septembre 2030 » */
const fenetre = t => {
  if (!lire(t.fin)) return lire(t.debut) ? `En continu, à partir du ${dateLongue(t.debut)}` : 'En continu';
  if (!lire(t.debut)) return `D'ici ${auPlusTard(t.fin)}`;
  if (t.debut === t.fin) return `Le ${dateLongue(t.fin)}`;
  if (moisEntiers(t)) return t.debut.slice(0, 7) === t.fin.slice(0, 7) ? `En ${mois(t.fin)} ${an(t.fin)}`
    : `${maj(de(mois(t.debut)))}${an(t.debut) === an(t.fin) ? '' : ' ' + an(t.debut)} à ${mois(t.fin)} ${an(t.fin)}`;
  const meme = an(t.debut) === an(t.fin);
  return `Du ${jour(t.debut)}${t.debut.slice(0, 7) === t.fin.slice(0, 7) ? '' : ' ' + mois(t.debut) + (meme ? '' : ' ' + an(t.debut))} au ${dateLongue(t.fin)}`;
};
const urgence = t => {
  if (!t || t.fait || !lire(t.fin)) return '';
  const auj = aujourdhui(), n = jours(auj, t.fin);
  if (n < 0) return `en retard de ${-n} jour${s(-n)}`;
  if (lire(t.debut) && t.debut > auj) return '';
  return n === 0 ? "dernier jour aujourd'hui" : n <= 45 ? `encore ${n} jour${s(n)}` : '';
};
const dansCombien = date => {
  const a = lire(aujourdhui()), b = lire(date);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) m--;
  if (m < 1) { const n = jours(aujourdhui(), date); return n <= 0 ? "aujourd'hui" : `dans ${n} jour${s(n)}`; }
  const ans = Math.floor(m / 12), reste = m % 12;
  return 'dans ' + [ans && `${ans} an${s(ans)}`, reste && `${reste} mois`].filter(Boolean).join(' et ');
};

/* ---------- État ---------- */
const COLLECTIONS = Stockage.COLLECTIONS;
const NOM = 'Démarches';
const PRIORITES = ['haute', 'moyenne', 'basse'];
/* Les parties (filtres des dossiers et du calendrier) et le titre des versions à imprimer viennent des données : reglages/appli = { titre, volets:[{ id, nom, commun }] } */
const reglages = () => etat.reglages.get('appli') || {};
const volets = () => (Array.isArray(reglages().volets) ? reglages().volets : []).filter(v => v?.id && v?.nom);
const filtres = () => volets().filter(v => !v.commun);
const choixVolets = v => v.map(x => [x.id, x.nom]);
const etat = Object.fromEntries(COLLECTIONS.map(c => [c, new Map()]));
const ouverts = new Set();
const hauteurs = {}; // défilement de chaque page, rendu au retour en arrière
let db = null, charge = false, page = { nom:'maintenant', id:'' }, volet = '', requete = '', reprise = null;

const liste = c => [...etat[c]].map(([id, d]) => ({ ...d, id }));
const rang = t => Math.max(0, PRIORITES.indexOf(t.priorite));
const prio = t => PRIORITES[rang(t)];
const debut = t => lire(t.fin) ? (lire(t.debut) ? t.debut : t.fin) : '9999';
const parDate = (a, b) => debut(a).localeCompare(debut(b)) || (a.fin || '9').localeCompare(b.fin || '9') || parPriorite(a, b);
const parPriorite = (a, b) => rang(a) - rang(b) || (a.ordre || 0) - (b.ordre || 0);
const parOrdre = (a, b) => (a.ordre || 0) - (b.ordre || 0);
const plusRecent = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.majLe || '').localeCompare(a.majLe || '');
const nomOrganisme = d => etat.organismes.get(d.organisme)?.nom || 'Sans dossier';
const suivant = c => Math.max(0, ...liste(c).map(d => +d.ordre || 0)) + 1;
const cibles = p => String(p.pour || '').split(',').filter(o => etat.organismes.has(o));
/* Filtre : un dossier sans volet, ou commun aux deux, reste toujours visible */
const duVolet = o => !volet || !filtres().some(v => v.id === o?.volet) || o.volet === volet;
const visible = d => duVolet(etat.organismes.get(d.organisme));

/* ---------- Écritures : gardées sur l'appareil tout de suite, envoyées ensuite (voir stockage.js) ---------- */
const ecrire = (chemin, action) => db ? action(db.doc(chemin)) : Promise.reject({ code:'ferme' });
const expliquer = e => e?.code === 'absent' ? 'Cette ligne a été supprimée sur un autre appareil.' : "Rien n'a été enregistré : ferme puis rouvre l'application.";

let minuterie;
function dire(message, action, nom = 'Annuler') {
  clearTimeout(minuterie);
  const boite = $('#message');
  boite.replaceChildren(h('span', {}, fr(message)), action ? h('button', { type:'button', onclick:() => { boite.replaceChildren(); action(); } }, nom) : '');
  minuterie = setTimeout(() => boite.replaceChildren(), action ? 9000 : 5000);
}
const COCHES = { taches:['Action faite', 'Action remise à faire'], pieces:['Pièce obtenue', 'Pièce remise à obtenir'] };
async function cocher(c, id, fait) {
  try {
    await ecrire(`${c}/${id}`, d => d.update({ fait, faitLe: fait ? aujourdhui() : '', majLe: new Date().toISOString() }));
    dire(COCHES[c][fait ? 0 : 1], fait ? () => cocher(c, id, false) : null);
  } catch (e) { dire(expliquer(e)); rendre(); }
}

/* ---------- Affichage : ce qui presse, les délais, les numéros à appeler ---------- */
const enc = encodeURIComponent;
const SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const iso = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const ouverte = t => !lire(t.debut) || t.debut <= aujourdhui();
const enRetard = t => !t.fait && !!lire(t.fin) && t.fin < aujourdhui();
const presse = t => enRetard(t) || (!t.fait && !!lire(t.fin) && ouverte(t) && jours(aujourdhui(), t.fin) <= 6);
/* « d'ici jeudi », « d'ici le 15 janvier » */
const dIci = fin => {
  const n = jours(aujourdhui(), fin);
  return n === 0 ? "aujourd'hui" : n === 1 ? "d'ici demain" : n <= 6 ? `d'ici ${SEMAINE[lire(fin).getDay()]}`
    : `d'ici ${finDeMois(fin) ? 'fin' : `le ${jour(fin)}`} ${mois(fin)}${n > 300 ? ` ${an(fin)}` : ''}`;
};
function echeance(t) {
  if (enRetard(t)) { const n = jours(t.fin, aujourdhui()); return n > 45 ? `En retard depuis ${mois(t.fin)} ${an(t.fin)}` : `En retard de ${n} jour${s(n)}`; }
  return !lire(t.fin) || !ouverte(t) ? fenetre(t) : maj(dIci(t.fin));
}
/* « Appeler le service : date du rendez-vous » : un titre court, puis sa précision */
const decouper = titre => { const i = String(titre).indexOf(' : '); return i > 3 && i <= 44 ? [titre.slice(0, i), maj(titre.slice(i + 3))] : [titre, '']; };
/* L'enjeu : la première phrase du résumé qui cite un montant. Le reste se lit à la suite. */
const phrases = o => String(o?.resume || '').split(/(?<=[.!?])\s+/);
const phraseEnjeu = o => phrases(o).find(p => /\bMAD\b/.test(p)) || '';
const enjeu = o => phraseEnjeu(o).replace(/\.$/, '');
/* Numéros écrits dans une fiche : « Centre d'appel : 1234 », « 05 00 00 00 00 » */
function numeros(...sources) {
  const vus = new Map();
  for (const ligne of sources.flatMap(x => String(x || '').split('\n'))) {
    for (const [m] of ligne.matchAll(/(?:\+212|\b00212|\b0)[ .-]?[5-8](?:[ .-]?\d){8}\b/g)) vus.set(m.replace(/[^\d+]/g, ''), m.trim());
    if (/appel|t[ée]l(?:[ée]phone)?\b|standard/i.test(ligne)) for (const [m] of ligne.matchAll(/(?<![\d/.-])\b\d{4}\b(?![\d/.-]|\s*MAD)/g)) if (!/^(?:19|20)\d\d$/.test(m)) vus.set(m, m);
  }
  return [...vus].map(([numero, affiche]) => ({ numero, affiche }));
}
const boutonAppel = (n, cle, nom = '') => h('a', { class:`bouton appel${nom ? '' : ' court'}`, href:`tel:${n.numero}`, 'data-cle':cle, 'aria-label':`Appeler le ${n.affiche}` }, icone('telephone'), nom ? `${nom} ${n.affiche}` : h('span', {}, n.affiche));
const estAppel = t => /^(?:r?appeler|téléphoner)/i.test(t.titre);
const aAppeler = t => estAppel(t) ? numeros(t.infos, etat.organismes.get(t.organisme)?.contact)[0] : null;

/* Les actions à montrer d'abord, en trois temps : en retard, dans la semaine, dans les deux semaines. Puis la suite, par mois. */
function partager() {
  const aFaire = liste('taches').filter(t => t.titre && !t.fait), auj = aujourdhui();
  const urgentes = aFaire.filter(t => enRetard(t) || (lire(t.fin) && ouverte(t) && jours(auj, t.fin) <= 14));
  const temps = [t => enRetard(t), t => !enRetard(t) && jours(auj, t.fin) <= 6, t => jours(auj, t.fin) > 6].map(dans => urgentes.filter(dans)).filter(ts => ts.length)
    .map(ts => ({ retard:enRetard(ts[0]), fin:ts.map(t => t.fin).sort().at(-1), taches:ts.sort((a, b) => rang(a) - rang(b) || a.fin.localeCompare(b.fin) || parOrdre(a, b)) }));
  return { urgentes:temps.flatMap(g => g.taches), temps, suite:grouper(aFaire.filter(t => !urgentes.includes(t))) };
}
const annonce = g => g ? `${compte(g.taches.length, 'action')} ${g.retard ? 'en retard' : dIci(g.fin)}` : "Rien d'urgent";

/* ---------- Morceaux de page ---------- */
const outil = (nom, dessin, cle, action, classe = '') => h('button', { class:`bouton ${classe}`, type:'button', 'data-cle':cle, onclick:action }, icone(dessin), nom);
const noter = defauts => editer('journal', null, { defauts:{ date:aujourdhui(), ...defauts }, viser:'texte' });
const loupe = () => h('a', { class:'loupe', href:'#chercher', 'aria-label':'Chercher', 'data-cle':'loupe' }, icone('loupe'));
const tetePage = (titre, sur = '') => h('header', { class:'tete-page' }, h('div', {}, sur && h('p', {}, sur), h('h1', {}, fr(titre))), loupe());
const retour = (nom, parent) => h('button', { class:'retour', type:'button', 'data-cle':'retour', onclick:() => trace.length ? history.back() : aller(parent) }, icone('retour'), nom);
const repli = (cle, titre, ...contenu) => h('details', { class:'repli', open:ouverts.has(cle), ontoggle:e => { ouverts[e.currentTarget.open ? 'add' : 'delete'](cle); } },
  h('summary', { 'data-cle':cle }, h('span', {}, texte(titre)), icone('chevron')), contenu);
const compte = (n, mot) => `${n} ${mot}${s(n)}`;
const carte = (...lignes) => h('ul', { class:'lignes' }, lignes);
const groupe = (titre, lignes, { u = '', meta = '', vide = 'Aucune action.', cle = '' } = {}) => h('section', { class:'groupe', 'data-mois':cle },
  h('header', {}, h('h2', {}, texte(titre)), (meta || u) && h('p', { class:'meta' }, meta && h('span', {}, texte(meta)), u && h('span', { class:'urgent' }, fr(u)))),
  lignes.length ? carte(lignes) : h('p', { class:'vide' }, vide));

/* Une action : le rond pour la cocher, le texte pour l'ouvrir, le numéro s'il faut appeler */
function ligneAction(t, contexte, datee) {
  const [titre, precision] = decouper(t.titre), tel = !t.fait && aAppeler(t), sous = [];
  if (t.fait) sous.push(t.faitLe ? `Faite le ${dateLongue(t.faitLe)}` : 'Faite');
  else {
    if (contexte === 'dossier' || datee || enRetard(t)) sous.push(presse(t) ? h('span', { class:'urgent' }, fr(echeance(t))) : echeance(t));
    if (t.priorite === 'haute') sous.push(h('b', {}, 'Priorité haute'));
    if (contexte !== 'dossier') sous.push(precision || nomOrganisme(t));
    if (contexte === 'calendrier' && !ouverte(t) && (t.decale || !moisEntiers(t))) sous.push(fenetre(t));
  }
  return h('li', { class:`ligne${t.fait ? ' faite' : ''}${t.priorite === 'haute' ? ' haute' : ''}` },
    h('button', { class:'rond', type:'button', 'data-cle':`c-${t.id}`, 'aria-label':`${t.fait ? 'Remettre à faire' : "C'est fait"} : ${t.titre}`, onclick:() => t.fait ? cocher('taches', t.id, false) : repondre(t.id) }, h('span', {}, t.fait && icone('coche'))),
    h('a', { class:'vers', href:`#action/${enc(t.id)}`, 'data-cle':`l-${t.id}` }, h('span', { class:'titre' }, texte(contexte === 'dossier' ? t.titre : titre)),
      h('span', { class:'sous' }, sous.map((x, i) => [i > 0 && ' · ', typeof x === 'string' ? texte(x) : x]))),
    tel && boutonAppel(tel, `a-${t.id}`));
}
function lignePiece(p, dansDossier) {
  const cle = `pieces-${p.id}`, n = +p.nombre, noms = cibles(p).map(o => etat.organismes.get(o).nom);
  const sous = [n > 1 ? `${n} exemplaires` : n === 1 ? '' : p.nombre, p.fait ? (p.faitLe ? `obtenue le ${dateLongue(p.faitLe)}` : 'obtenue') : p.quand && `à demander : ${p.quand}`].filter(Boolean);
  const li = h('li', { class:`ligne piece${p.fait ? ' faite' : ''}${ouverts.has(cle) ? ' ouvert' : ''}` });
  const bouton = h('button', { class:'vers', type:'button', 'aria-expanded':String(ouverts.has(cle)), 'data-cle':`r-${cle}`, onclick:() => {
    const o = !ouverts.has(cle);
    ouverts[o ? 'add' : 'delete'](cle); li.classList.toggle('ouvert', o); bouton.setAttribute('aria-expanded', String(o));
  } }, h('span', { class:'titre' }, texte(p.nom)), p.ar && h('span', { class:'nom-ar arabe', lang:'ar', dir:'rtl' }, p.ar), sous.length > 0 && h('span', { class:'sous' }, texte(maj(sous.join(' · ')))));
  li.append(h('label', { class:'case' }, h('input', { type:'checkbox', checked:p.fait, 'data-cle':`c-${cle}`, 'aria-label':`Obtenue : ${p.nom}`, onchange:e => cocher('pieces', p.id, e.target.checked) })), bouton,
    h('div', { class:'detail' }, p.detail && h('p', {}, texte(p.detail)),
      infos([etat.organismes.has(p.organisme) && !(dansDossier && !noms.length) && `Où l'obtenir : ${nomOrganisme(p)}`, noms.length > 0 && `À remettre à : ${noms.join(', ')}`].filter(Boolean).join('\n')),
      h('div', { class:'outils' }, outil('Modifier', 'crayon', `m-p-${p.id}`, () => editer('pieces', p.id)))));
  return li;
}
const crayon = (c, id, nom) => h('button', { class:'crayon', type:'button', 'data-cle':`e-${c}-${id}`, 'aria-label':`Modifier ${nom}`, onclick:() => editer(c, id) }, icone('crayon'));
const entree = (j, dansDossier) => h('li', { class:'entree' },
  h('p', { class:'sous' }, h('b', {}, dateLongue(j.date)), [!dansDossier && nomOrganisme(j), j.source].filter(Boolean).map(x => [' · ', texte(x)])),
  crayon('journal', j.id, 'cette note du journal'), h('p', { class:'recit' }, texte(j.texte)),
  j.reference && h('p', { class:'sous recit' }, 'Récépissé' + NB + ': ', texte(j.reference)));

const filtre = () => filtres().length > 1 && h('div', { class:'segments', role:'group', 'aria-label':'Partie affichée' },
  [['', 'Tout'], ...choixVolets(filtres())].map(([v, nom]) => h('button', { type:'button', 'data-cle':`v-${v}`, 'aria-pressed':String(volet === v), onclick:() => {
    volet = v;
    try { localStorage.setItem('dossiers:volet', v); } catch (e) {}
    dessiner();
  } }, nom)));

/* Actions à faire, groupées par mois d'échéance */
function grouper(aFaire) {
  const auj = aujourdhui(), groupes = new Map();
  for (const t of aFaire) {
    const k = !lire(t.fin) ? '9999' : t.fin < auj ? '0000' : t.fin.slice(0, 7);
    groupes.set(k, [...(groupes.get(k) || []), t]);
  }
  return [...groupes].sort(([a], [b]) => a.localeCompare(b)).map(([k, ts]) => {
    const fin = ts.map(t => t.fin || '').sort().pop(), premier = ts.map(t => lire(t.debut) ? t.debut : auj).sort()[0];
    const titre = k === '9999' ? 'En continu' : k === '0000' ? 'En retard' : premier <= auj ? `D'ici ${auPlusTard(fin)}` : periode({ debut:premier, fin });
    return { k, titre, u: k > '0000' && k < '9999' ? urgence(ts.reduce((a, b) => a.fin <= b.fin ? a : b)) : '',
      taches: ts.map(t => ({ ...t, decale: lire(t.debut) && t.debut > auj && t.debut.slice(0, 7) !== premier.slice(0, 7) })).sort(parPriorite) };
  });
}

/* La frise des années à venir, en tête du calendrier */
function frise(aFaire, total) {
  const auj = aujourdhui(), futurs = liste('jalons').filter(j => lire(j.date) && j.date >= auj).sort((a, b) => a.date.localeCompare(b.date)), faites = total - aFaire.length;
  const fenetres = new Map();
  for (const t of aFaire) if (lire(t.fin) && t.fin >= auj) {
    const d = lire(t.debut) ? t.debut : t.fin, k = `${d}/${t.fin}`, f = fenetres.get(k) || { d, f:t.fin, p:2 };
    f.p = Math.min(f.p, rang(t)); fenetres.set(k, f);
  }
  const barres = [...fenetres.values()].sort((a, b) => a.d.localeCompare(b.d) || a.f.localeCompare(b.f)), dernier = [...barres.map(b => b.f), ...futurs.map(j => j.date)].sort().pop();
  if (!dernier) return null;
  const t0 = lire(auj).getTime(), etendue = lire(dernier).getTime() + 20 * 864e5 - t0, rangs = [], annees = [];
  const x = d => Math.max(0, Math.min(100, (lire(d) - t0) / etendue * 100)), pc = v => v.toFixed(2) + '%';
  const traits = barres.map(b => {
    const g = x(b.d), l = Math.max(x(b.f) - g, 2);
    let r = rangs.findIndex(fin => fin <= g - .8);
    if (r < 0) r = rangs.push(0) - 1;
    rangs[r] = g + l;
    return h('i', { class:b.p ? '' : 'haute', vars:{ '--x':pc(g), '--l':pc(l), '--r':r } });
  });
  for (let a = an(auj) + 1; a <= an(dernier); a++) annees.push(h('span', { vars:{ '--x':pc(x(`${a}-01-01`)) } }, String(a)));
  return h('section', { class:'frise' }, futurs[0] && h('p', {}, h('b', {}, texte(`${futurs[0].nom} ${dansCombien(futurs[0].date)}`)), texte(`, le ${dateLongue(futurs[0].date)}`)),
    h('div', { class:'axe', role:'img', 'aria-label':`Frise des périodes d'action, d'aujourd'hui à ${mois(dernier)} ${an(dernier)}` },
      h('div', { class:'rangs', vars:{ '--rangs':Math.max(1, rangs.length) } }, traits),
      futurs.map(j => h('div', { class:`jalon${x(j.date) > 75 ? ' fin' : ''}`, vars:{ '--x':pc(x(j.date)) } }, h('b', {}, fr(j.nom)))), h('div', { class:'ans' }, annees)),
    h('p', { class:'sous' }, `${compte(faites, 'action')} faite${s(faites)} sur ${total}`));
}

/* ---------- Dossiers ---------- */
function contenuDossier(o) {
  const du = c => liste(c).filter(d => d.organisme === o.id), pieces = liste('pieces').filter(p => p.nom).sort(parOrdre);
  return {
    taches: du('taches').filter(t => t.titre).sort((a, b) => !!a.fait - !!b.fait || parDate(a, b)),
    apporter: pieces.filter(p => cibles(p).includes(o.id)),
    demander: pieces.filter(p => p.organisme === o.id && !cibles(p).includes(o.id)),
    lettres: du('lettres').sort(parOrdre), notes: du('journal').filter(j => j.texte).sort(plusRecent),
  };
}
const prochaine = taches => taches.filter(t => !t.fait && lire(t.fin)).sort((a, b) => a.fin.localeCompare(b.fin) || parPriorite(a, b))[0];
function tuile(o, grande) {
  const { taches, demander } = contenuDossier(o), n = taches.filter(t => !t.fait).length, manque = demander.filter(p => !p.fait && !p.quand).length, t = prochaine(taches), somme = grande && enjeu(o);
  return h('a', { class:`tuile${grande ? ' grande' : ''}`, href:`#dossier/${enc(o.id)}`, 'data-cle':`t-${o.id}` },
    h('span', { class:'titre' }, texte(o.nom)), somme && h('span', { class:'enjeu' }, texte(somme)),
    h('span', { class:'sous' }, fr([n && compte(n, 'action'), manque && `${compte(manque, 'pièce')} à obtenir`].filter(Boolean).join(' · ') || 'Rien à faire')),
    t && !presse(t) && h('span', { class:'sous quand' }, fr(echeance(t))));
}
const manquantes = o => contenuDossier(o).demander.filter(p => !p.fait && !p.quand && p.ar);
const listePieces = (titre, ps, dansDossier, apres) => ps.length > 0 && h('section', { class:'groupe' },
  h('header', {}, h('h2', {}, titre), h('p', { class:'meta' }, fr(`${ps.filter(p => p.fait).length} sur ${ps.length}`))), carte(ps.map(p => lignePiece(p, dansDossier))), apres);

function pageDossier(id) {
  const brut = etat.organismes.get(id);
  if (!brut) return [retour('Dossiers', 'dossiers'), h('p', { class:'vide' }, "Ce dossier n'existe plus.")];
  const o = { ...brut, id }, cle = `o-${id}`, { taches, apporter, demander, lettres, notes } = contenuDossier(o);
  const aFaire = taches.filter(t => !t.fait), faites = taches.filter(t => t.fait), tels = numeros(o.contact), somme = enjeu(o), suite = phrases(o).filter(p => p !== phraseEnjeu(o)).join(' ');
  const gauche = [
    h('section', { class:'groupe' }, h('header', {}, h('h2', {}, 'À faire')), aFaire.length ? carte(aFaire.map(t => ligneAction(t, 'dossier'))) : h('p', { class:'vide' }, 'Rien à faire ici.'),
      h('button', { class:'bouton nu ajout', type:'button', 'data-cle':`a-${cle}`, onclick:() => editer('taches', null, { defauts:{ organisme:id } }) }, icone('plus'), 'Ajouter une action')),
  ];
  const droite = [
    listePieces('Pièces à obtenir ici', demander, true, manquantes(o).length > 0 && h('a', { class:'bouton large contour', href:`#guichet/${enc(id)}`, 'data-cle':`g-${cle}` }, 'Montrer la liste en arabe au guichet')),
    listePieces('Pièces à apporter', apporter, false),
  ];
  const fin = [
    lettres.length > 0 && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, lettres.length > 1 ? 'Lettres' : 'Lettre')), h('div', { class:'replis' }, lettres.map(l => {
      const corps = h('div', { class:'lettre' }, texte(l.texte));
      return repli(`${cle}-lettre-${l.id}`, l.titre, h('div', { class:'bloc' }, l.quand && h('p', {}, texte(l.quand)), corps,
        h('div', { class:'outils' }, outil('Copier le texte', 'copie', `k-${l.id}`, e => copier(e.currentTarget, l.texte, corps)), outil('Modifier', 'crayon', `m-l-${l.id}`, () => editer('lettres', l.id)))));
    }))),
    h('section', { class:'groupe' }, h('header', {}, h('h2', {}, 'Journal')), notes.length ? carte(notes.slice(0, ouverts.has(`${cle}-journal`) ? undefined : 2).map(j => entree(j, true))) : h('p', { class:'vide' }, "Rien de noté pour l'instant."),
      notes.length > 2 && !ouverts.has(`${cle}-journal`) && h('button', { class:'bouton nu ajout', type:'button', 'data-cle':`${cle}-journal`, onclick:() => { ouverts.add(`${cle}-journal`); rendre(); } }, `Voir les ${notes.length} notes`)),
    (o.savoir || faites.length > 0) && h('div', { class:'replis seul' }, o.savoir && repli(`${cle}-savoir`, 'À savoir', infos(o.savoir)),
      faites.length > 0 && repli(`${cle}-faites`, `${maj(compte(faites.length, 'action'))} faite${s(faites.length)}`, carte(faites.map(t => ligneAction(t, 'dossier'))))),
  ];
  return [retour('Dossiers', 'dossiers'),
    h('header', { class:'tete-dossier' }, h('h1', {}, texte(o.nom)), o.ar && h('p', { class:'enseigne arabe', lang:'ar', dir:'rtl' }, o.ar),
      somme && h('p', { class:'enjeu' }, texte(somme)), (suite || o.role) && h('p', { class:'resume-dossier' }, texte(suite || o.role)), o.contact && infos(o.contact),
      h('div', { class:'outils' }, outil('Noter une réponse', 'carnet', `n-${cle}`, () => noter({ organisme:id }), 'plein'), tels.map((n, i) => boutonAppel(n, `tel-${i}`, 'Appeler')))),
    large.matches ? h('div', { class:'colonnes' }, h('div', {}, gauche, fin), h('div', {}, droite.some(Boolean) ? droite : h('p', { class:'vide' }, 'Aucune pièce dans ce dossier.'))) : [gauche, droite, fin],
    h('div', { class:'outils bas-de-page' }, outil('Imprimer', 'imprimante', `i-${cle}`, () => imprimer(id)), outil('Modifier le dossier', 'crayon', `m-${cle}`, () => editer('organismes', id)))];
}

/* ---------- Une action ---------- */
function pageAction(id) {
  const t = etat.taches.get(id);
  if (!t) return [retour('Retour', 'maintenant'), h('p', { class:'vide' }, "Cette action n'existe plus.")];
  const o = etat.organismes.get(t.organisme), tels = numeros(t.infos, o?.contact), notes = liste('journal').filter(j => j.tache === id && j.texte).sort(plusRecent);
  const lettres = /lettre/i.test(t.titre) ? liste('lettres').filter(l => l.organisme === t.organisme).sort(parOrdre) : [];
  return [retour('Retour', 'maintenant'),
    h('header', { class:'tete-dossier' }, h('h1', {}, texte(t.titre)),
      h('p', { class:'sous' }, t.fait ? (t.faitLe ? `Faite le ${dateLongue(t.faitLe)}` : 'Faite') : h('span', { class:presse(t) ? 'urgent' : '' }, fr(echeance(t))), !t.fait && t.priorite === 'haute' && [' · ', h('b', {}, 'Priorité haute')]),
      h('div', { class:'outils' }, t.fait ? outil('Remettre à faire', 'retour', `f-${id}`, () => cocher('taches', id, false)) : outil("C'est fait", 'coche', `f-${id}`, () => repondre(id), 'plein'),
        !t.fait && tels.map((n, i) => boutonAppel(n, `tel-${i}`, 'Appeler')), !t.fait && outil('Reporter', 'reporter', `r-${id}`, () => reporter(id)), outil('Noter', 'carnet', `n-${id}`, () => noter({ organisme:t.organisme || '', tache:id })))),
    t.infos && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, 'Comment faire')), h('div', { class:'bloc-texte' }, infos(t.infos))),
    t.pourquoi && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, 'Pourquoi')), h('div', { class:'bloc-texte' }, h('p', {}, texte(t.pourquoi)))),
    t.notes && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, 'Notes de suivi')), h('div', { class:'bloc-texte' }, h('p', { class:'suivi' }, texte(t.notes)))),
    notes.length > 0 && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, 'Journal')), carte(notes.map(j => entree(j, true)))),
    h('div', { class:'outils bas-de-page' }, o && h('a', { class:'bouton', href:`#dossier/${enc(t.organisme)}`, 'data-cle':`d-${id}`, onclick:() => lettres.forEach(l => ouverts.add(`o-${t.organisme}-lettre-${l.id}`)) }, icone('dossier'), texte(lettres.length ? 'Voir la lettre et le dossier' : `Dossier ${o.nom}`)),
      outil('Modifier', 'crayon', `m-${id}`, () => editer('taches', id)))];
}

/* ---------- Au guichet : la liste des pièces à obtenir, en arabe et en grand ---------- */
function pageGuichet(id) {
  const o = { ...etat.organismes.get(id), id }, ps = contenuDossier(o).demander.filter(p => !p.fait && !p.quand);
  const fermer = h('div', { class:'barre-guichet' }, h('button', { class:'bouton', type:'button', 'data-cle':'fermer-guichet', onclick:() => trace.length ? history.back() : aller('dossier', id) }, 'Fermer'));
  if (!ps.length) return [fermer, h('p', { class:'attente' }, "Aucune pièce à demander ici pour l'instant.")];
  return [fermer,
    h('section', { class:'demande', lang:'ar', dir:'rtl' }, h('h1', { class:'arabe' }, 'المرجو تسليمي الوثائق التالية'),
      h('ol', {}, ps.map(p => h('li', {}, p.ar && h('span', { class:'arabe' }, p.ar), h('span', { class:'francais', lang:'fr', dir:'ltr' }, texte(p.nom)))))),
    h('p', { class:'sous' }, fr('En français : « Merci de me remettre les documents suivants. »'))];
}

/* ---------- Recherche ---------- */
/* Sans accents ni voyelles arabes ; la carte rend la position dans le texte d'origine */
const PLAT = { 'œ':'oe', 'æ':'ae', '’':"'", 'ى':'ي', 'ة':'ه', '\u00a0':' ', '\u202f':' ' };
function aplatir(v) {
  let t = ''; const carte = [];
  [...String(v ?? '')].reduce((i, c) => {
    const p = (PLAT[c.toLowerCase()] ?? c.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/ٱ/g, 'ا').toLowerCase());
    for (const x of p) { t += x; carte.push(i); }
    return i + c.length;
  }, 0);
  return { t, carte };
}
/* « releve » trouve « relevé », pas « prélevé » ; en arabe, l'article collé au mot ne gêne pas */
const ECRIT_ARABE = new RegExp(`[${AR}]`); // sans « g » : test() ne garde pas de position
function trouverMot(t, m, depuis = 0) {
  for (let i = t.indexOf(m, depuis); i >= 0; i = t.indexOf(m, i + 1)) if (!i || !/[\p{L}\p{N}]/u.test(t[i - 1]) || ECRIT_ARABE.test(m)) return i;
  return -1;
}
function surligner(v, mots, longueur = 0) {
  const { t, carte } = aplatir(v), zones = [];
  for (const m of mots) for (let i = trouverMot(t, m); i >= 0; i = trouverMot(t, m, i + m.length)) zones.push([carte[i], (carte[i + m.length] ?? v.length)]);
  zones.sort((a, b) => a[0] - b[0]);
  let de = 0, a = v.length;
  if (longueur && v.length > longueur) { de = Math.max(0, (zones[0]?.[0] || 0) - 40); if (de) de = v.indexOf(' ', de) + 1 || de; a = Math.min(v.length, de + longueur); if (a < v.length) a = v.lastIndexOf(' ', a) > de ? v.lastIndexOf(' ', a) : a; }
  const sortie = [de > 0 && '… ']; let ici = de;
  for (const [d, f] of zones) { if (d < ici || f > a) continue; sortie.push(texte(v.slice(ici, d)), h('mark', {}, texte(v.slice(d, f)))); ici = f; }
  return [...sortie, texte(v.slice(ici, a)), a < v.length && '…'];
}
const versPiece = p => { const o = etat.organismes.has(p.organisme) ? p.organisme : cibles(p)[0]; return o ? `#dossier/${enc(o)}` : '#pieces'; };
const versDossier = d => etat.organismes.has(d.organisme) ? `#dossier/${enc(d.organisme)}` : '#journal';
const CHERCHER = [
  ['Dossiers', 'organismes', o => o.nom, o => [o.ar, o.resume, o.role, o.contact, o.savoir], o => `#dossier/${enc(o.id)}`],
  ['Actions', 'taches', t => t.titre, t => [t.infos, t.pourquoi, t.notes, nomOrganisme(t)], t => `#action/${enc(t.id)}`],
  ['Pièces', 'pieces', p => p.nom, p => [p.ar, p.detail, etat.organismes.has(p.organisme) ? nomOrganisme(p) : ''], versPiece, p => ouverts.add(`pieces-${p.id}`)],
  ['Journal', 'journal', j => `${dateLongue(j.date)} · ${nomOrganisme(j)}`, j => [j.texte, j.reference && `Récépissé : ${j.reference}`, j.source], versDossier, j => ouverts.add(`o-${j.organisme}-journal`)],
  ['Lettres', 'lettres', l => l.titre, l => [l.quand, l.texte], versDossier, l => ouverts.add(`o-${l.organisme}-lettre-${l.id}`)],
  ['Montants', 'chiffres', c => c.libelle, c => [c.valeur, c.detail], () => '#montants'],
  ['Dates clés', 'jalons', j => j.nom, j => [dateLongue(j.date), j.detail], () => '#montants'],
  ['Notes générales', 'textes', t => t.titre, t => [t.texte], () => '#montants'],
];
function trouver() {
  const mots = [...new Set(aplatir(requete).t.split(/\s+/).filter(Boolean))];
  if (!mots.length) return raccourcis();
  const groupes = CHERCHER.map(([nom, c, titre, champs, vers, avant]) => [nom, liste(c).map(d => {
    const tete = String(titre(d) || ''), corps = champs(d).filter(Boolean).map(String), plats = [tete, ...corps].map(x => aplatir(x).t);
    if (!tete || !mots.every(m => plats.some(p => trouverMot(p, m) >= 0))) return null;
    const dansTitre = mots.every(m => trouverMot(plats[0], m) >= 0), ou = corps.find((x, i) => mots.some(m => trouverMot(plats[i + 1], m) >= 0 && trouverMot(plats[0], m) < 0)) || (c === 'journal' ? corps[0] : '');
    return { poids:(dansTitre ? 0 : 2) + (d.fait ? 1 : 0), ligne:h('li', { class:`trouve${d.fait ? ' faite' : ''}` }, h('a', { class:'vers', href:vers(d), 'data-cle':`x-${c}-${d.id}`, onclick:() => avant?.(d) }, h('span', { class:'titre' }, surligner(tete, mots)), ou && h('span', { class:'sous' }, surligner(ou.replace(/\s*\n\s*/g, ' · '), mots, 130)))) };
  }).filter(Boolean).sort((a, b) => a.poids - b.poids)]).filter(([, r]) => r.length);
  if (!groupes.length) return [h('p', { class:'vide' }, fr(`Rien trouvé pour « ${requete.trim()} ».`))];
  return groupes.map(([nom, r]) => groupe(nom, r.map(x => x.ligne), { meta:String(r.length) }));
}
const raccourcis = () => {
  const ps = liste('pieces').filter(p => p.nom && !p.fait).length, js = liste('journal').filter(j => j.texte).length;
  const l = (nom, sous, attrs) => h('li', { class:'trouve' }, h(attrs.href ? 'a' : 'button', { class:'vers', type:attrs.href ? null : 'button', ...attrs }, h('span', { class:'titre' }, nom), h('span', { class:'sous' }, sous)));
  return [groupe('Tout voir', [l('Toutes les pièces', `${ps} à obtenir`, { href:'#pieces', 'data-cle':'h-pieces' }), l('Journal complet', compte(js, 'note'), { href:'#journal', 'data-cle':'h-journal' }),
    l('Montants et dates clés', 'Revenus attendus, montants, notes générales', { href:'#montants', 'data-cle':'h-montants' }),
    l('Version à imprimer', 'Un fichier à ouvrir, puis à imprimer', { onclick:() => imprimer(), 'data-cle':'h-imprimer' }), l('Réglages', 'Code, installation, synchronisation', { onclick:ouvrirReglages, 'data-cle':'h-reglages' })])];
};

/* ---------- Montants et dates clés ---------- */
const fiche = (c, d, titre, valeur, precision) => h('article', { class:`fiche${c === 'textes' ? ' texte' : ''}` },
  h('h3', {}, texte(titre)), crayon(c, d.id, titre), valeur && h('p', { class:'valeur' }, texte(valeur)), precision && (c === 'textes' ? h('div', { class:'precision' }, infos(precision)) : h('p', { class:'precision' }, texte(precision))));
const section = (titre, c, fiches, ajout) => h('section', { class:'groupe' }, h('header', {}, h('h2', {}, titre)), fiches.length > 0 && h('div', { class:'fiches' }, fiches),
  ajout && h('button', { class:'bouton nu ajout', type:'button', 'data-cle':`a-${c}`, onclick:() => editer(c) }, icone('plus'), ajout));
const nombres = v => (String(v ?? '').match(/\d[\d \u00a0\u202f]*(?:,\d+)?/g) || []).map(x => parseFloat(x.replace(/[ \u00a0\u202f]/g, '').replace(',', '.'))).filter(x => x > 0);
const centaines = n => (Math.round(n / 100) * 100).toLocaleString('fr-FR').replace(/\u202f/g, NB);
/* Revenus mensuels attendus : somme des montants « /mois » qui ont une date de début */
function paliers() {
  const revenus = liste('chiffres').filter(c => lire(c.des) && /\/\s*mois/.test(c.valeur || '') && nombres(c.valeur).length).sort((a, b) => a.des.localeCompare(b.des) || parOrdre(a, b));
  const dates = [...new Set(revenus.map(r => r.des))];
  if (!dates.length) return null;
  const somme = (d, f) => revenus.filter(r => r.des <= d).reduce((t, r) => t + f(...nombres(r.valeur)), 0), haut = somme(dates.at(-1), Math.max);
  return h('section', { class:'frise' }, h('h2', {}, 'Revenus mensuels attendus'), h('p', { class:'sous' }, 'Total des montants mensuels ci-dessous, avec les réserves notées sur chacun.'),
    dates.map((d, i) => {
      const min = somme(d, Math.min), max = somme(d, Math.max);
      return h('div', { class:'palier' }, h('span', {}, `Dès ${mois(d)} ${an(d)}`), h('b', {}, min === max ? `≈ ${centaines(min)} MAD` : `${centaines(min)} à ${centaines(max)} MAD`),
        h('span', { class:'jauge', 'aria-hidden':'true' }, h('i', { vars:{ '--l':`${(min / haut * 100).toFixed(1)}%` } }), h('i', { vars:{ '--l':`${((max - min) / haut * 100).toFixed(1)}%` } })),
        h('small', {}, texte((i ? '+ ' : '') + revenus.filter(r => r.des === d).map(r => r.libelle.replace(/\s*\(.*?\)/g, '')).join(', '))));
    }));
}

/* ---------- Pages ---------- */
const PAGES = {
  maintenant() {
    const { temps, suite } = partager(), d = new Date(), calme = !temps.length;
    const [tete, ...apres] = calme ? suite.slice(0, 1) : temps, [t, ...autres] = tete?.taches || [], reste = calme ? suite[1] : suite[0];
    const o = t && etat.organismes.get(t.organisme), [titre, precision] = t ? decouper(t.titre) : [], somme = enjeu(o), tel = t && aAppeler(t);
    const lignes = (ts, fin) => ts.map(x => ligneAction(x, 'maintenant', !calme && x.fin !== fin));
    return [tetePage(annonce(temps[0]), maj(`${SEMAINE[d.getDay()]} ${jour(aujourdhui())} ${MOIS[d.getMonth()]}`)),
      !t && h('p', { class:'vide' }, 'Aucune action en attente.'),
      t && h('div', { class:'accueil' },
        h('section', { class:`premiere${calme ? ' calme' : ''}` }, h('p', { class:'repere' }, calme ? (lire(t.fin) ? `Prochaine échéance : ${echeance(t).toLowerCase()}` : 'À suivre en continu') : enRetard(t) || t.fin !== tete.fin ? `À faire en premier · ${echeance(t).toLowerCase()}` : 'À faire en premier'),
          h('h2', {}, texte(titre)), h('p', { class:precision ? 'precision' : 'precision organisme' }, texte(precision || nomOrganisme(t))), somme && h('p', { class:'enjeu' }, texte(somme)),
          h('div', { class:'gestes' }, h('button', { class:'bouton clair', type:'button', 'data-cle':`c-${t.id}`, onclick:() => repondre(t.id) }, "C'est fait"),
            tel && boutonAppel(tel, `a-${t.id}`, 'Appeler'), h('button', { class:'bouton trait tablette', type:'button', 'data-cle':`r-${t.id}`, onclick:() => reporter(t.id) }, 'Reporter'), h('a', { class:'bouton trait', href:`#action/${enc(t.id)}`, 'data-cle':`l-${t.id}` }, 'Comment faire'))),
        h('div', {}, autres.length > 0 && groupe(calme ? tete.titre : tete.retard ? 'Ensuite' : `Ensuite, ${dIci(tete.fin)}`, lignes(autres, tete.fin)),
          apres.map(g => groupe(maj(dIci(g.fin)), lignes(g.taches, g.fin))),
          reste && h('a', { class:'suite', href:`#calendrier/${reste.k}`, 'data-cle':'suite' }, h('span', {}, fr(reste.titre)), h('span', { class:'sous' }, compte(reste.taches.length, 'action')), icone('chevron'))))];
  },
  dossiers() {
    const { urgentes } = partager(), orgs = liste('organismes').filter(duVolet), pressees = urgentes.filter(t => etat.organismes.has(t.organisme) && visible(t)), ordre = [...new Set(pressees.map(t => t.organisme))];
    const cleTri = o => { const t = prochaine(contenuDossier(o).taches); return (t ? t.fin : contenuDossier(o).demander.some(p => !p.fait) ? '9998' : '9999') + deux(o.ordre || 0); };
    const premiers = ordre.map(id => orgs.find(o => o.id === id)).filter(Boolean), autres = orgs.filter(o => !ordre.includes(o.id)).sort((a, b) => cleTri(a).localeCompare(cleTri(b)));
    const orphelines = liste('taches').filter(t => t.titre && !t.fait && !etat.organismes.has(t.organisme)), dates = pressees.filter(t => !enRetard(t)).map(t => t.fin).sort();
    return [tetePage('Dossiers'), filtre(),
      premiers.length > 0 && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, fr(dates.length ? `À traiter ${dIci(dates.at(-1))}` : 'En retard'))), h('div', { class:'tuiles' }, premiers.map((o, i) => tuile(o, !i)))),
      h('section', { class:'groupe' }, premiers.length > 0 && h('header', {}, h('h2', {}, 'Plus tard')), h('div', { class:'tuiles calmes' }, autres.map(o => tuile(o)))),
      orphelines.length > 0 && groupe('Actions sans dossier', orphelines.sort(parDate).map(t => ligneAction(t, 'calendrier'))),
      h('button', { class:'bouton nu ajout', type:'button', 'data-cle':'a-organismes', onclick:() => editer('organismes') }, icone('plus'), 'Ajouter un dossier')];
  },
  calendrier() {
    const taches = liste('taches').filter(t => t.titre && visible(t)), aFaire = taches.filter(t => !t.fait), faites = taches.filter(t => t.fait).sort((a, b) => (b.faitLe || '').localeCompare(a.faitLe || ''));
    return [tetePage('Calendrier'), filtre(), frise(aFaire, taches.length),
      grouper(aFaire).map(g => groupe(g.titre, g.taches.map(t => ligneAction(t, 'calendrier')), { u:g.u, meta:compte(g.taches.length, 'action'), cle:g.k })),
      faites.length > 0 && h('div', { class:'replis seul' }, repli('faites', `${compte(faites.length, 'action')} faite${s(faites.length)}`, carte(faites.map(t => ligneAction(t, 'calendrier')))))];
  },
  dossier: pageDossier,
  action: pageAction,
  guichet: pageGuichet,
  chercher() {
    const resultats = h('div', { 'aria-live':'polite' }, trouver());
    return [h('header', { class:'tete-page' }, h('div', {}, h('h1', {}, 'Chercher'))),
      h('div', { class:'recherche' }, icone('loupe'), h('input', { type:'search', 'data-cle':'recherche', value:requete, placeholder:'Un organisme, une pièce, un mot', 'aria-label':'Chercher dans toutes les fiches', autocomplete:'off', enterkeyhint:'search',
        oninput:e => { requete = e.target.value; resultats.replaceChildren(...trouver().flat(9).filter(Boolean)); }, onkeydown:e => { if (e.key === 'Enter') e.target.blur(); } })), resultats];
  },
  pieces() {
    const ps = liste('pieces').filter(p => p.nom && visible(p)).sort(parOrdre), reste = ps.filter(p => !p.fait), faites = ps.filter(p => p.fait), orphelines = reste.filter(p => !etat.organismes.has(p.organisme));
    return [retour('Retour', 'chercher'), tetePage('Toutes les pièces'), filtre(), !ps.length && h('p', { class:'vide' }, 'Aucune pièce.'),
      liste('organismes').sort(parOrdre).map(o => { const les = reste.filter(p => p.organisme === o.id); return les.length > 0 && groupe(o.nom, les.map(p => lignePiece(p)), { meta:`${les.length} à obtenir` }); }),
      orphelines.length > 0 && groupe('À trouver toi-même', orphelines.map(p => lignePiece(p))), faites.length > 0 && groupe('Obtenues', faites.map(p => lignePiece(p)))];
  },
  journal() {
    const js = liste('journal').filter(j => j.texte && visible(j)).sort(plusRecent), parMois = new Map();
    for (const j of js) { const k = (j.date || '').slice(0, 7); parMois.set(k, [...(parMois.get(k) || []), j]); }
    return [retour('Retour', 'chercher'), tetePage('Journal'), filtre(), !js.length && h('p', { class:'vide' }, "Rien de noté ici pour l'instant."),
      [...parMois].map(([, les]) => groupe(lire(les[0].date) ? maj(`${mois(les[0].date)} ${an(les[0].date)}`) : 'Sans date', les.map(j => entree(j))))];
  },
  montants() {
    const montants = liste('chiffres').sort(parOrdre), parties = filtres().reverse(), autres = c => !parties.some(v => v.id === c.volet);
    const groupes = (parties.length ? parties : [{ id:'', nom:'' }]).map((v, i) => [v.nom, montants.filter(c => c.volet === v.id || (!i && autres(c)))]).filter(([, cs]) => cs.length);
    if (!groupes.length) groupes.push(['', []]);
    return [retour('Retour', 'chercher'), tetePage('Montants et dates clés'), paliers(),
      groupes.map(([nom, cs], i) => section(groupes.length > 1 ? `Montants : ${nom.toLowerCase()}` : 'Montants', 'chiffres', cs.map(c => fiche('chiffres', c, c.libelle, c.valeur, c.detail)), i === groupes.length - 1 && 'Ajouter un montant')),
      section('Dates clés', 'jalons', liste('jalons').sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(j => fiche('jalons', j, j.nom, dateLongue(j.date), j.detail)), 'Ajouter une date clé'),
      section('Notes générales', 'textes', liste('textes').sort(parOrdre).map(t => fiche('textes', t, t.titre, '', t.texte)), 'Ajouter une note générale')];
  },
};
/* L'onglet allumé pour chaque page */
const ONGLET = { maintenant:'maintenant', dossiers:'dossiers', dossier:'dossiers', calendrier:'calendrier', chercher:'chercher', pieces:'chercher', journal:'chercher', montants:'chercher' };

/* ---------- Navigation : l'adresse dit la page (« #calendrier »), le bouton retour du téléphone marche ---------- */
const adresse = p => p.nom + (p.id ? `/${p.id}` : '');
const lirePage = () => {
  let nom = '', id = '';
  try { [, nom, id = ''] = /^([a-z]*)(?:\/(.*))?$/.exec(decodeURIComponent(location.hash.slice(1))) || ['', '']; } catch (e) {}
  return Object.hasOwn(PAGES, nom) ? { nom, id } : { nom:'maintenant', id:'' };
};
const trace = [], large = matchMedia('(min-width:1080px)');
function aller(nom, id = '') { delete hauteurs[adresse({ nom, id })]; location.hash = nom + (id ? `/${enc(id)}` : ''); }
history.scrollRestoration = 'manual';
addEventListener('hashchange', () => {
  const avant = adresse(page);
  hauteurs[avant] = scrollY; page = lirePage();
  const ici = adresse(page);
  if (trace.at(-1) === ici) trace.pop(); else if (avant !== ici) trace.push(avant);
  dessiner();
  const mois1 = page.nom === 'calendrier' && page.id && $(`[data-mois="${CSS.escape(page.id)}"]`);
  if (mois1 && !(ici in hauteurs)) mois1.scrollIntoView(); else scrollTo(0, hauteurs[ici] || 0);
  if (page.nom === 'chercher' && !requete) $('.recherche input')?.focus({ preventScroll:true });
  veiller();
});
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a) return;
  if (a.hash === location.hash || (a.hash === '#maintenant' && !location.hash)) { e.preventDefault(); return scrollTo(0, 0); }
  try { delete hauteurs[decodeURIComponent(a.hash.slice(1))]; } catch (x) {}
});
large.addEventListener('change', () => rendre());
/* L'écran reste allumé pendant qu'on montre la liste au guichet */
let veille = null;
async function veiller() {
  try { if (page.nom === 'guichet') veille = await navigator.wakeLock?.request('screen'); else { await veille?.release(); veille = null; } } catch (e) {}
}

let prevu = false;
function rendre() {
  if (prevu) return;
  prevu = true;
  requestAnimationFrame(() => { prevu = false; dessiner(); });
}
function dessiner() {
  if (!db) return; // l'écran de connexion ou de code est affiché
  const zone = $('#contenu'), actif = document.activeElement, cle = zone.contains(actif) ? actif.dataset.cle : '', curseur = cle === 'recherche' ? actif.selectionStart : null;
  document.body.classList.toggle('au-guichet', page.nom === 'guichet');
  document.querySelectorAll('.rail a[data-onglet]').forEach(a => a.dataset.onglet === (ONGLET[page.nom] || ONGLET[trace.findLast(p => ONGLET[p.split('/')[0]])?.split('/')[0]] || 'maintenant') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#ajouter').disabled = !charge;
  if (!charge) return;
  zone.replaceChildren(...PAGES[page.nom](page.id).flat(9).filter(Boolean));
  zone.dataset.page = page.nom; zone.removeAttribute('aria-busy');
  if (cle) { const e = zone.querySelector(`[data-cle="${CSS.escape(cle)}"]`); e?.focus({ preventScroll:true }); if (curseur !== null) e?.setSelectionRange(curseur, curseur); }
  if (reprise) { const r = reprise; reprise = null; r.reponse ? repondre(r.reponse.id, r.reponse) : editer(r.c, r.id, { valeurs:r.valeurs, defauts:r.defauts }); }
}

/* ---------- Reporter ---------- */
/* Dans n jours, ou le lundi qui suit : les guichets sont fermés le samedi et le dimanche */
const dansJours = n => { const d = new Date(); d.setDate(d.getDate() + n); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); return iso(d); };
const nomJour = d => `${SEMAINE[lire(d).getDay()]} ${jour(d)} ${mois(d)}`;
/* L'action reportée se fait ce jour-là : elle quitte l'accueil d'ici là. Une échéance plus lointaine reste écrite dans ses notes. */
const reportee = (t, date) => ({ debut:date, fin:date,
  ...(lire(t.fin) && t.fin > date && !(t.notes || '').includes("Échéance d'origine") ? { notes:[t.notes, `Échéance d'origine${NB}: ${dateLongue(t.fin)}.`].filter(Boolean).join('\n') } : {}) });
const valeursAvant = (t, change) => Object.fromEntries(Object.keys(change).map(k => [k, t[k] ?? (k === 'fait' ? false : '')]));
async function deplacer(id, date) {
  const t = etat.taches.get(id);
  try {
    const change = reportee(t || {}, date), avant = valeursAvant(t || {}, change), poser = v => ecrire(`taches/${id}`, d => d.update({ ...v, majLe:new Date().toISOString() }));
    await poser(change);
    dire(`Reportée au ${nomJour(date)}`, () => poser(avant).then(() => dire('Annulé'), e => dire(expliquer(e))));
  } catch (e) { dire(expliquer(e)); }
}
function reporter(id) {
  const t = etat.taches.get(id);
  if (!db || !charge || !t) return;
  const d = new Date(), lundi = dansJours((8 - d.getDay()) % 7 || 7), demain = dansJours(1), choisir = date => { menu.close(); deplacer(id, date); };
  const jours4 = [[jours(aujourdhui(), demain) === 1 ? 'Demain' : 'Lundi', demain], ['Lundi', lundi], ['Dans une semaine', dansJours(7)], ['Dans un mois', dansJours(30)]].filter(([, x], i, tous) => tous.findIndex(y => y[1] === x) === i);
  const autre = h('input', { type:'date', id:'autre-date', min:iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)), max:'2099-12-31', onchange:() => peindre() });
  const valider = h('button', { class:'bouton plein', type:'button', onclick:() => choisir(autre.value) }), bonne = () => lire(autre.value) && autre.value > aujourdhui() && autre.value < '2100';
  const peindre = () => { valider.disabled = !bonne(); valider.textContent = bonne() ? `Reporter au ${jour(autre.value)} ${mois(autre.value)}` : 'Reporter'; };
  peindre(); menu.setAttribute('aria-label', 'Reporter');
  menu.replaceChildren(h('div', { class:'feuille-menu' }, h('h2', { tabindex:'-1' }, fr('Reporter à quand ?')), h('p', { class:'sous' }, texte(t.titre)),
    jours4.map(([nom, date]) => h('button', { class:'jour', type:'button', onclick:() => choisir(date) }, nom, h('span', {}, fr(nom === 'Lundi' ? `${jour(date)} ${mois(date)}` : nomJour(date))))),
    h('div', { class:'champ autre-date' }, h('label', { for:'autre-date' }, 'Une autre date'), h('div', { class:'ligne-date' }, autre, valider)), h('button', { class:'annuler', type:'button', onclick:() => menu.close() }, 'Annuler')));
  menu.showModal(); menu.querySelector('h2').focus({ preventScroll:true });
}

/* ---------- Cocher et noter la réponse ---------- */
const SORTS = [['regle', "C'est réglé"], ['relance', 'À relancer'], ['piece', 'Pièce demandée'], ['refus', 'Refus']];
const volante = $('#reponse');
let rep = null; // réponse en cours : { id, sort, occupe }
const saisieReponse = () => ({ id:rep.id, sort:rep.sort, note:$('#rep-note').value, date:$('#rep-date').value, piece:$('#rep-piece').value });
const fermerReponse = () => { rep = null; if (volante.open) volante.close(); volante.replaceChildren(); };
volante.addEventListener('close', () => { if (rep && !volante.open) { rep = null; volante.replaceChildren(); } });
/* Geste « retour » ou Échap : une note déjà écrite n'est pas jetée sans prévenir */
const entamee = () => !!rep && !!$('#rep-note') && (rep.sort !== 'regle' || !!$('#rep-note').value.trim());
volante.addEventListener('cancel', e => { if (rep?.occupe || entamee()) { e.preventDefault(); volante.querySelector('.erreur').textContent = "Rien n'est encore enregistré. La croix ferme sans garder."; } });
volante.addEventListener('click', e => { if (e.target === volante && rep && !rep.occupe && !entamee()) fermerReponse(); });
function repondre(id, depuis = {}) {
  const t = etat.taches.get(id);
  if (!db || !charge || !t) return;
  rep = { id, sort:depuis.sort || 'regle', occupe:false };
  const relancer = estAppel(t) ? 'Rappeler' : 'Relancer';
  const question = /^(?:r?appeler|téléphoner|demander|poser|interroger|vérifier|voir|contrôler)/i.test(t.titre), valider = h('button', { class:'bouton plein large', type:'submit' });
  const champDate = h('div', { class:'champ' }, h('label', { for:'rep-date' }, `${relancer} le`), h('input', { type:'date', id:'rep-date', min:aujourdhui(), max:'2099-12-31', value:depuis.date || dansJours(7), onchange:() => peindre() }), h('small', {}, "D'ici là, l'action quitte l'accueil."));
  const champPiece = h('div', { class:'champ' }, h('label', { for:'rep-piece' }, 'Quelle pièce ?'), h('input', { type:'text', id:'rep-piece', autocomplete:'off', value:depuis.piece || '' }), h('small', {}, "Elle s'ajoute aux pièces à apporter. L'action reste à faire."));
  const choix = h('div', { class:'sorts', role:'group', 'aria-label':'Résultat' }, SORTS.map(([v, nom]) => h('button', { type:'button', 'data-sort':v, onclick:() => { rep.sort = v; peindre(); if (v === 'piece') $('#rep-piece').focus(); } }, v === 'relance' ? `À ${relancer.toLowerCase()}` : nom)));
  const peindre = () => {
    choix.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sort === rep.sort)));
    champDate.hidden = rep.sort !== 'relance'; champPiece.hidden = rep.sort !== 'piece';
    const d = champDate.querySelector('input').value;
    valider.textContent = rep.sort === 'relance' ? (lire(d) ? `${relancer} le ${jour(d)} ${mois(d)}` : relancer) : rep.sort === 'piece' ? 'Ajouter la pièce' : 'Enregistrer et cocher';
  };
  volante.replaceChildren(h('form', { class:'feuille-reponse', novalidate:true, onsubmit:e => { e.preventDefault(); enregistrerReponse(); } },
    h('div', { class:'haut-reponse' }, h('h2', { id:'titre-reponse', tabindex:'-1' }, fr(question ? 'Quelle est la réponse ?' : "Comment ça s'est passé ?")), h('button', { class:'croix', type:'button', 'aria-label':'Fermer sans enregistrer', onclick:() => { const perdue = entamee(); fermerReponse(); if (perdue) dire("Fermé, rien n'a été enregistré"); } }, icone('croix'))),
    h('p', { class:'sous' }, texte(t.titre)), choix, champDate, champPiece,
    h('div', { class:'champ' }, h('label', { for:'rep-note' }, 'Ta note'), h('textarea', { id:'rep-note', rows:3, dir:'auto', placeholder:'Écris ou dicte la réponse', value:depuis.note || '' }), h('small', {}, "La date et le dossier s'ajoutent tout seuls.")),
    h('p', { class:'erreur', role:'alert' }), valider,
    h('button', { class:'bouton nu large', type:'button', id:'sans-noter', onclick:() => { fermerReponse(); cocher('taches', id, true); } }, 'Cocher sans noter')));
  peindre();
  if (!volante.open) volante.showModal();
  $('#titre-reponse').focus({ preventScroll:true });
}
async function enregistrerReponse() {
  if (!rep || rep.occupe) return;
  const { id, sort, note, date, piece } = saisieReponse(), t = etat.taches.get(id), nomPiece = piece.trim(), erreur = volante.querySelector('.erreur');
  erreur.textContent = '';
  if (!t) return erreur.textContent = 'Cette action a été supprimée sur un autre appareil.';
  if (sort === 'relance' && !lire(date)) return erreur.textContent = 'Choisis une date.', $('#rep-date').focus();
  if (sort === 'piece' && !nomPiece) return erreur.textContent = 'Écris le nom de la pièce.', $('#rep-piece').focus();
  rep.occupe = true; volante.querySelectorAll('button').forEach(b => { b.disabled = true; });
  const majLe = new Date().toISOString(), defaire = [], relance = lire(date) ? `${estAppel(t) ? 'rappeler' : 'relancer'} le ${jour(date)} ${mois(date)}` : '';
  const debutNote = { regle:'', relance:`À ${relance} ${lire(date) ? an(date) : ''}.`, piece:`Pièce demandée : ${nomPiece}.`, refus:'Refus.' }[sort], contenu = [debutNote, note.trim()].filter(Boolean).join(' ');
  try {
    if (contenu) {
      const j = db.collection('journal').doc().id;
      await ecrire(`journal/${j}`, d => d.set({ date:aujourdhui(), texte:contenu, reference:'', source:'', organisme:t.organisme || '', tache:id, majLe }));
      defaire.push(() => ecrire(`journal/${j}`, d => d.delete()));
    }
    if (sort === 'piece') {
      const p = db.collection('pieces').doc().id;
      await ecrire(`pieces/${p}`, d => d.set({ nom:nomPiece, ar:'', nombre:'1', organisme:'', pour:t.organisme || '', quand:'', detail:`Demandée le ${dateLongue(aujourdhui())}.`, fait:false, faitLe:'', ordre:suivant('pieces'), majLe }));
      defaire.push(() => ecrire(`pieces/${p}`, d => d.delete()));
    } else {
      const change = sort === 'relance' ? reportee(t, date) : { fait:true, faitLe:aujourdhui() }, avant = valeursAvant(t, change);
      await ecrire(`taches/${id}`, d => d.update({ ...change, majLe }));
      defaire.push(() => ecrire(`taches/${id}`, d => d.update({ ...avant, majLe:new Date().toISOString() })));
    }
    fermerReponse();
    dire({ regle:contenu ? 'Noté et coché' : 'Action faite', relance:`Noté, à ${relance}`, piece:'Pièce ajoutée à la liste', refus:'Refus noté' }[sort],
      async () => { try { for (const f of defaire.reverse()) await f(); dire('Annulé'); } catch (e) { dire(expliquer(e)); } });
  } catch (e) { if (rep) rep.occupe = false; volante.querySelectorAll('button').forEach(b => { b.disabled = false; }); erreur.textContent = fr(expliquer(e)); }
}

/* ---------- Le bouton + ---------- */
const menu = $('#menu-ajout');
menu.addEventListener('click', e => { if (e.target === menu) menu.close(); });
$('#ajouter').onclick = () => {
  const org = page.nom === 'dossier' ? page.id : page.nom === 'action' ? etat.taches.get(page.id)?.organisme || '' : '', defauts = org ? { organisme:org } : undefined;
  const choix = [['Une action', 'coche', () => editer('taches', null, { defauts })], ['Une note au journal', 'carnet', () => noter(defauts)], ['Une pièce', 'piece', () => editer('pieces', null, { defauts })], ['Un dossier', 'dossier', () => editer('organismes')], ['Une lettre', 'crayon', () => editer('lettres', null, { defauts })]];
  menu.setAttribute('aria-label', 'Ajouter');
  menu.replaceChildren(h('div', { class:'feuille-menu' }, h('h2', { tabindex:'-1' }, 'Ajouter'), choix.map(([nom, dessin, action]) => h('button', { type:'button', onclick:() => { menu.close(); action(); } }, icone(dessin), nom)), h('button', { class:'annuler', type:'button', onclick:() => menu.close() }, 'Annuler')));
  menu.showModal(); menu.querySelector('h2').focus({ preventScroll:true });
};

/* ---------- Saisie ---------- */
const FORMES = {
  taches: { neuf:'Nouvelle action', modif:"Modifier l'action", suppr:'Action supprimée', ceci:'cette action', champs:[
    { n:'titre', l:'Action', t:'court', requis:"Écris d'abord ce qu'il y a à faire." },
    { n:'priorite', l:'Priorité', t:'priorite' },
    { n:'organisme', l:'Dossier', t:'organisme' },
    { n:'debut', l:'À partir du', t:'date' }, { n:'fin', l:'Au plus tard le', t:'date' },
    { n:'pourquoi', l:'Explications', t:'long' },
    { n:'infos', l:'Infos pratiques', t:'long', aide:'Une par ligne, par exemple « Où : au guichet ».' },
    { n:'notes', l:'Notes de suivi', t:'long', aide:'Pour un dépôt ou une réponse datée, préfère « Noter au journal ».' }] },
  organismes: { neuf:'Nouveau dossier', modif:'Modifier le dossier', suppr:'Dossier supprimé', ceci:'ce dossier', champs:[
    { n:'nom', l:'Organisme', t:'ligne', requis:"Écris le nom de l'organisme." }, { n:'ar', l:'Nom en arabe', t:'arabe' }, { n:'role', l:'Rôle', t:'ligne' },
    { n:'volet', l:'Partie', t:'liste', choix:() => choixVolets(volets()) },
    { n:'resume', l:'Où en est le dossier', t:'court' },
    { n:'contact', l:'Contact', t:'long', aide:'Une information par ligne, par exemple « Horaires : 9 h à 15 h ».' },
    { n:'savoir', l:'À savoir', t:'long', aide:'Un point par ligne, par exemple « Délai : six mois ».' }] },
  pieces: { neuf:'Nouvelle pièce', modif:'Modifier la pièce', suppr:'Pièce supprimée', ceci:'cette pièce', champs:[
    { n:'nom', l:'Document', t:'court', requis:'Écris le nom du document.' }, { n:'ar', l:'Nom en arabe', t:'arabe' },
    { n:'organisme', l:"Où l'obtenir", t:'organisme' }, { n:'pour', l:'À remettre à', t:'organismes' },
    { n:'nombre', l:"Nombre d'exemplaires", t:'ligne' },
    { n:'quand', l:'Quand la demander', t:'ligne', aide:"À remplir seulement si ce n'est pas tout de suite, par exemple « Début 2030 »." },
    { n:'detail', l:'Précisions', t:'long' }] },
  journal: { neuf:'Noter au journal', modif:'Modifier la note', suppr:'Note supprimée', ceci:'cette note', champs:[
    { n:'date', l:'Date', t:'date', requis:'Choisis une date.' },
    { n:'texte', l:"Ce qui s'est passé", t:'long', requis:"Écris ce qui s'est passé." },
    { n:'reference', l:'N° de récépissé', t:'ligne', aide:'Récépissé (وصل الإيداع) daté, numéroté et cacheté : ta seule preuve de dépôt.' },
    { n:'source', l:'Interlocuteur ou document', t:'ligne' }, { n:'organisme', l:'Dossier', t:'organisme' }] },
  lettres: { neuf:'Nouvelle lettre', modif:'Modifier la lettre', suppr:'Lettre supprimée', ceci:'cette lettre', champs:[
    { n:'titre', l:'Titre', t:'ligne', requis:'Donne un titre à cette lettre.' }, { n:'organisme', l:'Dossier', t:'organisme' },
    { n:'quand', l:"Quand et comment l'envoyer", t:'long' }, { n:'texte', l:'Texte', t:'long' }] },
  jalons: { neuf:'Nouvelle date clé', modif:'Modifier la date clé', suppr:'Date supprimée', ceci:'cette date', champs:[
    { n:'nom', l:'Nom court', t:'ligne', requis:'Donne un nom à cette date.', aide:'Il apparaît sur la frise, par exemple « Échéance ».' },
    { n:'date', l:'Date', t:'date', requis:'Choisis une date.' }, { n:'detail', l:'Précision', t:'long' }] },
  chiffres: { neuf:'Nouveau montant', modif:'Modifier le montant', suppr:'Montant supprimé', ceci:'ce montant', champs:[
    { n:'libelle', l:'Nom', t:'ligne', requis:'Donne un nom à ce montant.' },
    { n:'valeur', l:'Montant', t:'ligne', requis:'Indique le montant.', aide:'Pour un revenu mensuel, écris par exemple « 1 000 MAD/mois ».' },
    { n:'des', l:'Versé à partir du', t:'date', aide:'Pour un revenu mensuel : il compte alors dans le total des revenus attendus.' },
    { n:'volet', l:'Partie', t:'liste', choix:() => choixVolets(filtres()) }, { n:'detail', l:'Précision', t:'long' }] },
  textes: { neuf:'Nouvelle note générale', modif:'Modifier la note', suppr:'Note supprimée', ceci:'cette note', champs:[
    { n:'titre', l:'Titre', t:'ligne', requis:'Donne un titre à cette note.' }, { n:'texte', l:'Texte', t:'long' }] },
};
const boite = $('#editeur');
let ed = null; // saisie en cours : { c, id, origine, defauts, vu, neufId, occupe }

const lireChamp = e => e.dataset.genre ? [...e.querySelectorAll(':checked')].map(x => x.value).join(',') : e.value.trim();
const lireChamps = () => Object.fromEntries([...boite.querySelectorAll('[data-champ]')].map(e => [e.dataset.champ, lireChamp(e)]));
const modifie = () => { const v = lireChamps(); return Object.keys(v).some(k => v[k] !== ed.vu[k]); };

function champ(c, valeur) {
  const id = `f-${c.n}`, aide = c.aide && h('small', { id:`${id}-aide` }, texte(c.aide)), commun = { id, 'data-champ':c.n, value:valeur, 'aria-describedby':aide ? `${id}-aide` : null };
  if (c.t === 'priorite') return h('fieldset', { class:'champ' }, h('legend', {}, c.l), h('div', { class:'choix', 'data-champ':c.n, 'data-genre':'choix' },
    PRIORITES.map(p => h('label', { class:p }, h('input', { type:'radio', name:'priorite', id:`f-priorite-${p}`, value:p, checked:(valeur || 'moyenne') === p }), maj(p)))));
  if (c.t === 'organismes') return h('fieldset', { class:'champ' }, h('legend', {}, c.l), h('div', { class:'cases', 'data-champ':c.n, 'data-genre':'cases' },
    liste('organismes').sort(parOrdre).map(o => h('label', {}, h('input', { type:'checkbox', id:`${id}-${o.id}`, value:o.id, checked:valeur.split(',').includes(o.id) }), o.nom))), aide);
  if (c.t === 'organisme') {
    const nouveau = h('input', { id:'f-nouvelOrganisme', 'data-champ':'nouvelOrganisme', type:'text', placeholder:"Nom de l'organisme", 'aria-label':"Nom du nouvel organisme", hidden:true, autocomplete:'off' });
    const choix = h('select', { ...commun, onchange:() => { nouveau.hidden = choix.value !== '+'; if (!nouveau.hidden) nouveau.focus(); } },
      !etat.organismes.has(valeur) && h('option', { value:valeur || '' }, valeur ? 'Sans dossier' : 'Choisir…'),
      liste('organismes').sort(parOrdre).map(o => h('option', { value:o.id }, o.nom)), h('option', { value:'+' }, 'Autre…'));
    return h('div', { class:'champ' }, h('label', { for:id }, c.l), choix, nouveau, aide);
  }
  const saisie = c.t === 'date' ? h('input', { type:'date', min:'2000-01-01', max:'2099-12-31', ...commun })
    : c.t === 'liste' ? h('select', commun, h('option', { value:'' }, 'Choisir…'), c.choix().map(([v, nom]) => h('option', { value:v }, nom)))
    : c.t === 'ligne' ? h('input', { type:'text', autocomplete:'off', ...commun })
    : c.t === 'arabe' ? h('input', { type:'text', class:'arabe', lang:'ar', dir:'rtl', autocomplete:'off', ...commun })
    : h('textarea', { rows:c.t === 'court' ? 2 : 4, dir:'auto', ...commun });
  return h('div', { class:'champ' }, h('label', { for:id }, c.l), saisie, aide);
}

function pied(mode = 'normal') {
  const f = FORMES[ed.c], zone = boite.querySelector('.bas');
  const utilise = ed.c === 'organismes' && ['taches', 'pieces', 'journal', 'lettres'].some(c => liste(c).some(d => d.organisme === ed.id));
  zone.replaceChildren(...(mode === 'supprimer' ? [h('p', {}, fr(`Supprimer ${f.ceci} ?`)),
      h('button', { class:'bouton', type:'button', id:'garder', onclick:() => pied() }, 'Garder'), h('button', { class:'bouton danger plein', type:'button', onclick:supprimer }, 'Supprimer')]
    : mode === 'abandonner' ? [h('p', {}, fr('Abandonner tes modifications ?')),
      h('button', { class:'bouton', type:'button', id:'garder', onclick:() => pied() }, 'Continuer'), h('button', { class:'bouton danger plein', type:'button', onclick:fermer }, 'Abandonner')]
    : [ed.id && !utilise && h('button', { class:'bouton danger', type:'button', onclick:() => pied('supprimer') }, 'Supprimer'), h('span', { class:'espace' }),
      h('button', { class:'bouton', type:'button', onclick:quitter }, 'Annuler'), h('button', { class:'bouton plein', type:'button', 'data-enregistrer':true, onclick:enregistrer }, 'Enregistrer')]).filter(Boolean));
  zone.querySelector('#garder')?.focus();
}

function editer(c, id, { viser, valeurs, defauts } = {}) {
  if (!db || !charge) return;
  const f = FORMES[c], origine = (id && etat[c].get(id)) || defauts || {};
  ed = { c, id, origine, defauts, occupe:false };
  const champs = [];
  for (let i = 0; i < f.champs.length; i++) {
    const un = f.champs[i], val = k => String(origine[k] ?? '');
    if (un.n === 'debut') { champs.push(h('div', { class:'champ' }, h('div', { class:'duo' }, champ(un, val('debut')), champ(f.champs[++i], val('fin'))), h('small', {}, fr('« Maintenant » la montre dans les 14 jours avant la fin, jamais avant le début. Sans fin, elle est en continu.')))); }
    else if (un.t !== 'liste' || un.choix().length) champs.push(champ(un, val(un.n)));
  }
  boite.replaceChildren(h('form', { class:'feuille', novalidate:true, onsubmit:e => { e.preventDefault(); enregistrer(); } },
    h('div', { class:'haut' }, h('h2', { id:'titre-editeur', tabindex:'-1' }, id ? f.modif : f.neuf), h('button', { class:'bouton plein', type:'button', 'data-enregistrer':true, onclick:enregistrer }, 'Enregistrer')),
    h('div', { class:'corps' }, h('p', { class:'erreur', role:'alert' }), champs,
      origine.majLe && h('small', {}, `Dernière modification le ${new Date(origine.majLe).toLocaleString('fr-FR', { dateStyle:'long', timeStyle:'short' })}`)),
    h('div', { class:'bas' })));
  ed.vu = lireChamps();
  for (const [k, v] of Object.entries(valeurs || {})) { // saisie reprise après un verrouillage
    const e = boite.querySelector(`[data-champ="${CSS.escape(k)}"]`);
    if (!e) continue;
    if (e.dataset.genre) e.querySelectorAll('input').forEach(i => { i.checked = String(v).split(',').includes(i.value); });
    else { e.value = v; if (k === 'nouvelOrganisme') e.hidden = !v; }
  }
  /* Les deux dates restent dans l'ordre : celle qu'on change entraîne l'autre, qui reprend sa valeur dès qu'elle redevient possible */
  const dates = ['debut', 'fin'].map(n => boite.querySelector(`#f-${n}`)), voulu = dates.map(e => e?.value);
  dates.forEach((e, i) => e && e.addEventListener('change', () => {
    const autre = 1 - i;
    voulu[i] = e.value;
    if (voulu[autre] && (!e.value || e.value >= '2000')) dates[autre].value = e.value && (i ? e.value < voulu[autre] : e.value > voulu[autre]) ? e.value : voulu[autre];
  }));
  pied();
  if (!boite.open) boite.showModal();
  $('#titre-editeur').focus({ preventScroll:true });
  const cible = viser ? `#f-${viser}` : id ? '' : `#f-${f.champs[0].n}`;
  if (cible && !valeurs) { const e = boite.querySelector(cible); e.focus(); e.scrollIntoView({ block:'center' }); }
}
const fermer = () => { ed = null; if (boite.open) boite.close(); boite.replaceChildren(); };
const quitter = () => { if (ed?.occupe) return; modifie() ? pied('abandonner') : fermer(); };
boite.addEventListener('cancel', e => { e.preventDefault(); if (ed) quitter(); });
boite.addEventListener('close', () => { if (ed && !boite.open) { ed = null; boite.replaceChildren(); } });

function signaler(message, cible) {
  const e = boite.querySelector('.erreur');
  if (!e) return;
  e.textContent = fr(message);
  (cible && boite.querySelector(`#f-${cible}`) || e).focus?.();
  e.scrollIntoView({ block:'nearest' });
}
function occuper(oui, attente = '') {
  if (ed) ed.occupe = oui;
  boite.querySelectorAll('button').forEach(b => { b.disabled = oui; if (b.dataset.enregistrer !== undefined) b.textContent = attente || 'Enregistrer'; });
}
async function organismeNomme(nom) {
  const deja = liste('organismes').find(o => o.nom.localeCompare(nom, 'fr', { sensitivity:'base' }) === 0);
  if (deja) return deja.id;
  const id = db.collection('organismes').doc().id;
  await ecrire(`organismes/${id}`, d => d.set({ nom, role:'', volet:volet || volets().find(v => v.commun)?.id || '', ordre:suivant('organismes') }));
  return id;
}
async function enregistrer() {
  if (!ed || ed.occupe) return;
  const { c, id } = ed, f = FORMES[c], v = lireChamps();
  signaler('');
  const manque = f.champs.find(x => x.requis && !v[x.n]);
  if (manque) return signaler(manque.requis, manque.n);
  if (v.debut && v.fin && v.fin < v.debut) return signaler('La date de fin est avant la date de début.', 'fin');
  if (v.organisme === '+' && !v.nouvelOrganisme) return signaler("Écris le nom de l'organisme.", 'nouvelOrganisme');
  for (const x of f.champs) if (x.t === 'court') v[x.n] = v[x.n].replace(/\s*\n\s*/g, ' ');
  if (id && !modifie()) return fermer();
  occuper(true, 'Enregistrement…');
  try {
    const nouvelOrganisme = v.nouvelOrganisme; delete v.nouvelOrganisme;
    if (v.organisme === '+') v.organisme = await organismeNomme(nouvelOrganisme);
    const majLe = new Date().toISOString();
    if (id && etat[c].has(id)) {
      const change = Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== ed.vu[k])); // seuls les champs touchés sont écrits
      await ecrire(`${c}/${id}`, d => d.update({ ...change, majLe }));
    } else {
      ed.neufId = id || ed.neufId || db.collection(c).doc().id; // même document si l'on réessaie
      const base = id ? ed.origine : { ...(c === 'journal' ? {} : { ordre:suivant(c) }), ...(COCHES[c] ? { fait:false, faitLe:'' } : {}), ...ed.defauts };
      await ecrire(`${c}/${ed.neufId}`, d => d.set({ ...base, ...v, majLe }));
    }
    const neuf = !id && c === 'taches' && page.nom !== 'dossier' && ed.neufId;
    fermer(); neuf ? dire('Action ajoutée', () => aller('action', neuf), 'Voir') : dire('Enregistré');
  } catch (e) { occuper(false); signaler(expliquer(e)); }
}
async function supprimer() {
  if (!ed || ed.occupe) return;
  const { c, id } = ed, avant = etat[c].get(id);
  occuper(true);
  try {
    await ecrire(`${c}/${id}`, d => d.delete());
    fermer();
    if (page.id === id && ({ taches:'action', organismes:'dossier' })[c] === page.nom) trace.length ? history.back() : aller(c === 'taches' ? 'maintenant' : 'dossiers'); // la page n'a plus d'objet
    dire(FORMES[c].suppr, avant && (() => ecrire(`${c}/${id}`, d => d.set({ ...avant })).then(() => dire('Remis en place')).catch(e => dire(expliquer(e)))));
  } catch (e) { occuper(false); pied(); signaler(expliquer(e)); }
}

/* ---------- Copier un texte ---------- */
async function copier(bouton, contenu, zone) {
  const nom = [...bouton.childNodes].pop(), avant = nom.textContent;
  try { await navigator.clipboard.writeText(contenu); nom.textContent = 'Copié'; }
  catch (e) { getSelection().selectAllChildren(zone); nom.textContent = 'Sélectionné'; }
  setTimeout(() => { nom.textContent = avant; }, 2500);
}

/* ---------- Version à imprimer : un fichier autonome, à annoter au stylo ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const T = v => fr(v).split(ARABE).map((m, i) => i % 2 ? `<span class="ar" lang="ar" dir="rtl">${esc(m)}</span>` : esc(m)).join('').replace(/\n/g, '<br>');
const P = v => { const l = points(v); return l.length ? `<ul>${l.map(([nom, t]) => `<li>${nom && `<b>${T(nom)}${NB}:</b> `}${T(t)}</li>`).join('')}</ul>` : ''; };
const tableau = (classe, tetes, lignes) => lignes.length ? `<table class="${classe}"><thead><tr>${tetes.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${lignes.map(l => `<tr>${l.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
const CASE = '<span class="case"></span>';
function aImprimer(id) {
  const un = id && { ...etat.organismes.get(id), id }, titre = un ? un.nom : reglages().titre || NOM, ici = d => !un || d.organisme === id;
  const actions = ts => tableau('actions', ['', 'Action', 'Fait le, récépissé, remarque'], ts.map(t => [CASE,
    `<b>${T(t.titre)}</b><br><small>${T([!un && nomOrganisme(t), fenetre(t), t.priorite === 'haute' && 'priorité haute'].filter(Boolean).join(' · '))}</small>${P(t.infos)}`, '']));
  const tablePieces = ps => tableau('pieces', ['', 'Nb', 'Document', '', 'À remettre à'], ps.map(p => [p.fait ? '<span class="case">✓</span>' : CASE, T(p.nombre),
    `<b>${T(p.nom)}</b>${p.quand && !p.fait ? `<br><small><b>${T(p.quand)}</b></small>` : ''}${p.detail ? `<br><small>${T(p.detail)}</small>` : ''}`,
    p.ar ? `<span class="ar grand" lang="ar" dir="rtl">${esc(p.ar)}</span>` : '', `<small>${T(cibles(p).map(o => etat.organismes.get(o).nom).join(', '))}</small>`]));
  const lettres = ls => ls.map(l => `<section class="page"><h2>${T(l.titre)}</h2><p class="aide">${T(l.quand)}</p><div class="lettre">${T(l.texte)}</div></section>`).join('');
  const journal = js => tableau('journal', ['Date', 'Source', "Ce qui s'est passé"], js.map(j => [T(dateLongue(j.date)), T([!un && nomOrganisme(j), j.source].filter(Boolean).join(' · ')),
    T(j.texte) + (j.reference ? `<br><b>Récépissé${NB}:</b> ${T(j.reference)}` : '')]));
  const suivi = n => `<section class="bloc"><h2>Suivi à remplir au stylo</h2>${tableau('suivi', un ? ['Date', 'Interlocuteur', 'N° de récépissé', 'Suite'] : ['Dossier', 'Déposé le', 'N° de récépissé', 'Suite'], Array.from({ length:n }, () => ['', '', '', '']))}</section>`;
  const aFaire = ts => grouper(ts.filter(t => t.titre && !t.fait)).map(g => `<h3>${T(g.titre)}</h3>${actions(g.taches)}`).join('');
  const orgs = liste('organismes').sort(parOrdre), pieces = liste('pieces').filter(p => p.nom).sort(parOrdre);
  const bloc = (nom, html) => html ? `<h2>${nom}</h2>${html}` : '';
  let corps;
  if (un) {
    const { taches, apporter, demander, lettres:ls, notes } = contenuDossier(un);
    corps = `${un.ar ? `<p class="ar grand" lang="ar" dir="rtl">${esc(un.ar)}</p>` : ''}<p class="chapo">${T(un.resume || un.role)}</p>${P(un.contact)}
      ${bloc('À faire', aFaire(taches))}${bloc('Pièces à obtenir ici', tablePieces(demander))}${bloc('Pièces à apporter', tablePieces(apporter))}${suivi(5)}
      ${bloc('À savoir', P(un.savoir))}${bloc('Journal', journal(notes))}${lettres(ls)}`;
  } else {
    corps = `${bloc('À faire', aFaire(liste('taches')))}${suivi(8)}
      <section class="page"><h2>Pièces à réunir</h2>${orgs.map(o => { const t = tablePieces(pieces.filter(p => p.organisme === o.id)); return t && `<h3>${T(o.nom)}${o.ar ? ` <span class="ar" lang="ar" dir="rtl">${esc(o.ar)}</span>` : ''}</h3>${t}`; }).join('')}</section>
      <section class="page"><h2>Dossiers</h2>${orgs.map(o => `<h3>${T(o.nom)}</h3><p>${T(o.resume || o.role)}</p>${P(o.contact)}${P(o.savoir)}`).join('')}</section>
      <section class="page"><h2>Repères</h2>${tableau('montants', ['Montant', '', 'Précision'], liste('chiffres').sort(parOrdre).map(c => [T(c.libelle), `<b>${T(c.valeur)}</b>`, `<small>${T(c.detail)}</small>`]))}
      ${tableau('montants', ['Date clé', '', 'Précision'], liste('jalons').sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(j => [T(j.nom), `<b>${T(dateLongue(j.date))}</b>`, `<small>${T(j.detail)}</small>`]))}
      ${liste('textes').sort(parOrdre).map(t => `<h3>${T(t.titre)}</h3>${P(t.texte)}`).join('')}</section>
      <section class="page"><h2>Journal</h2>${journal(liste('journal').filter(j => j.texte).sort(plusRecent))}</section>${lettres(liste('lettres').sort(parOrdre))}`;
  }
  return { nom:`${titre} ${aujourdhui()}`.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() + '.html', data:`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(titre)}</title><style>
*{box-sizing:border-box}body{margin:0 auto;max-width:820px;padding:20px 16px 40px;background:#fff;color:#111;font:15px/1.45 system-ui,"Segoe UI",Roboto,Arial,sans-serif}
h1{font:700 26px/1.15 Georgia,serif;margin:0}h2{font:700 20px/1.2 Georgia,serif;margin:28px 0 8px;padding-bottom:4px;border-bottom:2px solid #111}h3{font:700 16px/1.3 Georgia,serif;margin:18px 0 6px}
p{margin:6px 0}ul{margin:6px 0;padding-left:18px}li{margin:3px 0}small{font-size:.88em;color:#333}.date,.aide{color:#444}.chapo{font-size:1.08em}
.ar{font-family:"Noto Naskh Arabic","Traditional Arabic","Geeza Pro",Arial,sans-serif;font-size:1.12em;unicode-bidi:isolate}.grand{font-size:1.3em;line-height:1.4}p.grand{text-align:left}
table{width:100%;border-collapse:collapse;margin:6px 0 10px;table-layout:fixed}th{text-align:left;font-size:.82em;color:#444;border-bottom:1px solid #111;padding:4px 6px}td{vertical-align:top;border-bottom:1px solid #bbb;padding:7px 6px;overflow-wrap:break-word}
td ul{margin:3px 0 0;font-size:.92em}.case{display:inline-grid;place-items:center;width:15px;height:15px;border:1.5px solid #111;font-size:12px;line-height:1}
.actions th:first-child,.pieces th:first-child{width:30px}.actions th:last-child{width:31%}.actions td:last-child{border-left:1px dotted #888}
.pieces th:nth-child(2){width:32px}.pieces th:nth-child(4){width:27%}.pieces th:nth-child(5){width:19%}.journal th:first-child{width:18%}.journal th:nth-child(2){width:24%}.montants th:first-child{width:30%}.montants th:nth-child(2){width:28%}
.suivi td{height:38px;border:1px solid #888}.suivi th{border:1px solid #888}.lettre{font:15px/1.55 Georgia,serif}
@media print{@page{size:A4;margin:14mm 13mm}body{max-width:none;padding:0;font-size:10.5pt}h2,h3{break-after:avoid}tr,li,.bloc{break-inside:avoid}.page{break-before:page}.lettre{font-size:11.5pt}}
</style></head><body><h1>${T(titre)}</h1><p class="date">État au ${T(dateLongue(aujourdhui()))}. Version à jour : dans l'application.</p>${corps}</body></html>` };
}
function telecharger(nom, contenu, type) {
  const a = h('a', { href:URL.createObjectURL(new Blob([contenu], { type })), download:nom });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function imprimer(id) {
  const { nom, data } = aImprimer(id);
  telecharger(nom, data, 'text/html');
  dire('Fichier enregistré dans tes téléchargements : ouvre-le, puis imprime-le.');
}

/* ---------- Connecter l'appareil, code d'ouverture, premier import ---------- */
const POURQUOI = {
  jeton:'GitHub refuse ce jeton : il est faux, supprimé ou expiré.',
  introuvable:"Dépôt introuvable avec ce jeton. Vérifie le nom, et que le jeton a bien été créé pour ce dépôt.",
  droits:'Ce jeton ne permet pas d\'écrire. Il lui faut « Contents » en « Read and write ».',
  public:"Ce dépôt est public : tout le monde lirait tes données. Rends-le privé sur GitHub, puis recommence.",
  ancien:"Ce jeton ouvrirait tous tes dépôts. Crée plutôt un jeton limité avec le bouton ci-dessus (il commence par « github_pat_ »).",
  'sans-jeton':'Colle le jeton créé sur GitHub.', nom:'Écris le dépôt sous la forme « compte/dépôt ».',
  reseau:'Pas de connexion. Vérifie ton réseau, puis recommence.', quota:'GitHub demande une pause. Réessaie dans quelques minutes.',
  format:"Ce fichier ne contient pas de dossiers lisibles.", conflit:'Le dépôt vient de changer. Recommence.',
};
const motif = e => POURQUOI[e?.code] || "Ça n'a pas marché. Réessaie dans un instant.";
const DEPOT = 'RevisionsDescartes/mes-dossiers';
const lien = (adresse, nom) => h('a', { class:'bouton', href:adresse, target:'_blank', rel:'noopener noreferrer' }, nom);
const saisir = (id, nom, attrs, aide) => h('div', { class:'champ' }, h('label', { for:id }, nom), h('input', { id, autocomplete:'off', autocapitalize:'off', spellcheck:'false', ...attrs }), aide && h('small', {}, aide));

function porte(...contenu) {
  db = null; charge = false;
  document.body.classList.add('sans-acces'); document.body.classList.remove('au-guichet');
  $('#alerte').replaceChildren();
  $('#contenu').removeAttribute('aria-busy');
  $('#contenu').replaceChildren(h('div', { class:'porte' }, contenu));
  scrollTo(0, 0);
}
/* Un bouton d'action : bloqué pendant le travail, l'erreur s'affiche au-dessus */
function agir(bouton, erreur, travail) {
  return async () => {
    const avant = bouton.textContent;
    erreur.textContent = ''; bouton.disabled = true; bouton.textContent = 'Un instant…';
    try { await travail(); }
    catch (e) { erreur.textContent = fr(motif(e)); erreur.scrollIntoView({ block:'center' }); }
    bouton.disabled = false; bouton.textContent = avant;
  };
}

function porteConnexion() {
  const infos = Stockage.infos(), erreur = h('p', { class:'erreur', role:'alert' }), maintenant = new Date();
  const depot = saisir('c-depot', 'Dépôt', { type:'text', value:infos.depot || DEPOT });
  const jeton = saisir('c-jeton', 'Jeton de cet appareil', { type:'password', placeholder:'github_pat_…' });
  const code = saisir('c-code', "Code d'ouverture (facultatif)", { type:'password', inputmode:'numeric' }, "Demandé à chaque ouverture. À mettre sur un appareil partagé : sans lui, qui ouvre l'appli lit tout.");
  const nomDepot = () => depot.querySelector('input').value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/(\.git)?\/*$/, '') || DEPOT;
  const nomme = h('b', {}), choix = h('li', {});
  const creerJeton = lien('#', 'Créer le jeton sur GitHub'), bouton = h('button', { class:'bouton plein large', type:'button' }, 'Connecter cet appareil');
  const viser = () => {
    const [compte, nom = ''] = nomDepot().split('/');
    nomme.textContent = nomDepot(); choix.textContent = fr(`Dans « Repository access », choisis « Only select repositories », puis « ${nom} ».`);
    creerJeton.href = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name:`Mes dossiers ${maintenant.getDate()}-${maintenant.getMonth() + 1} ${maintenant.getHours()}h${deux(maintenant.getMinutes())}`,
      description:`Lecture et écriture de ${nom} depuis un appareil`, target_name:compte, expires_in:'366', contents:'write' });
  };
  viser(); depot.addEventListener('input', viser);
  bouton.onclick = agir(bouton, erreur, async () => {
    const v = id => $(`#${id}`).value, c = v('c-code').trim();
    const situation = await Stockage.connecter({ depot:v('c-depot'), jeton:v('c-jeton'), code:c }).catch(e => { autre.open ||= ['nom', 'introuvable', 'public'].includes(e?.code); throw e; });
    situation === 'vide' ? porteVide() : entrer();
  });
  /* Le dépôt existe déjà : son nom est rangé en bas, pour ne laisser qu'un seul bouton vers GitHub */
  const autre = h('details', { class:'depot' }, h('summary', {}, fr('Dépôt : '), nomme), depot, h('small', {}, "Tes données y sont rangées, visibles par toi seul. Ne change ce nom que si tu utilises un autre dépôt privé."));
  porte(h('h2', {}, 'Connecte cet appareil'), h('p', { class:'chapo' }, 'À faire une seule fois par appareil.'), installerIci(),
    h('section', { class:'etape' }, h('h3', {}, 'Le jeton'), h('ol', {}, h('li', {}, 'Appuie sur le bouton : la page GitHub est préremplie.'), choix,
      h('li', {}, fr('Appuie sur « Generate token », copie le jeton, reviens le coller ici.'))), creerJeton, jeton,
      h('small', {}, 'Il reste sur cet appareil. Ne le colle nulle part ailleurs, pas même dans une conversation.')),
    h('section', { class:'etape' }, code), erreur, bouton, autre);
}

function porteCode() {
  const erreur = h('p', { class:'erreur', role:'alert' }), code = saisir('o-code', "Code d'ouverture", { type:'password', inputmode:'numeric' }), bouton = h('button', { class:'bouton plein large', type:'submit' }, 'Ouvrir');
  const essayer = agir(bouton, erreur, async () => {
    if (await Stockage.ouvrir($('#o-code').value.trim())) return entrer();
    erreur.textContent = "Ce n'est pas le bon code."; $('#o-code').select();
  });
  porte(h('form', { class:'etape', novalidate:true, onsubmit:e => { e.preventDefault(); essayer(); } }, h('h2', {}, 'Dossiers verrouillés'), code, erreur, bouton),
    h('button', { class:'bouton nu', type:'button', onclick:() => porte(h('h2', {}, fr('Oublier cet appareil ?')),
      h('p', {}, "Sans le code, la copie gardée ici est illisible. Tes données restent dans ton dépôt privé : il faudra un nouveau jeton pour reconnecter l'appareil."),
      h('button', { class:'bouton', type:'button', onclick:porteCode }, 'Revenir au code'), h('button', { class:'bouton danger plein', type:'button', onclick:() => { Stockage.oublier(); porteConnexion(); } }, 'Oublier cet appareil')) }, "J'ai oublié le code"));
  $('#o-code').focus();
}

const choisirFichier = (nom, travail) => {
  const champ = h('input', { type:'file', 'aria-label':nom, onchange:async e => { const f = e.target.files[0]; if (f) await travail(await f.text()); e.target.value = ''; } });
  return h('label', { class:'bouton plein large fichier' }, icone('envoi'), nom, champ);
};
function porteVide() {
  const erreur = h('p', { class:'erreur', role:'alert' });
  const importer = brut => Stockage.importer(brut).then(n => { entrer(); dire(`${n} fiches importées`); }).catch(e => { erreur.textContent = fr(motif(e)); });
  porte(h('h2', {}, 'Connecté. Il reste à remplir le dépôt'), h('p', { class:'chapo' }, 'À faire une seule fois, sur un seul appareil.'),
    h('section', { class:'etape' }, h('p', {}, 'Choisis le fichier de tes dossiers (il finit par « .json »), dans ton Drive ou dans tes téléchargements.'), erreur, choisirFichier('Importer mes dossiers', importer)),
    h('details', { class:'depot' }, h('summary', {}, "Je n'ai pas de fichier"), h('button', { class:'bouton', type:'button', onclick:() => importer('{}') }, 'Commencer avec des dossiers vides')));
}

/* ---------- Installation ---------- */
let invitation = null;
const installee = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches;
const zonesInstaller = new Set();
function installerIci(texteSinon) {
  const zone = h('div', { class:'zone-installer' });
  const dessinerZone = () => zone.replaceChildren(...[invitation && !installee() ? h('button', { class:'bouton large', type:'button', onclick:async () => { const i = invitation; invitation = null; await i.prompt(); await i.userChoice.catch(() => {}); zonesInstaller.forEach(z => z()); } }, icone('envoi'), "Installer l'application")
    : texteSinon ? h('p', {}, installee() ? 'Elle est installée sur cet appareil.' : fr(texteSinon)) : ''].filter(Boolean));
  zonesInstaller.add(dessinerZone); dessinerZone();
  return zone;
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e; zonesInstaller.forEach(z => z()); });
addEventListener('appinstalled', () => { invitation = null; zonesInstaller.forEach(z => z()); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- Réglages ---------- */
const panneau = $('#reglages');
const etatSynchro = i => ({ ok:'Synchronisé', envoi:'Envoi en cours', connexion:'Connexion…', 'hors-ligne':'Hors connexion', attente:'Nouvel essai bientôt', bloque:motif(i) })[i.mode] || '';
function ouvrirReglages() {
  const i = Stockage.infos(), erreur = h('p', { class:'erreur', role:'alert' }), refus = h('p', { class:'erreur', role:'alert' });
  /* Rien encore dans l'appli : l'import reste possible d'ici */
  const vide = charge && COLLECTIONS.every(c => c === 'reglages' || !etat[c].size);
  const importer = brut => Stockage.importer(brut).then(n => { panneau.close(); dire(`${n} fiches importées`); }).catch(e => { refus.textContent = fr(motif(e)); });
  const heure = i.quand ? new Date(i.quand).toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' }) : '';
  const code = saisir('r-code', i.protege ? "Nouveau code (vide pour l'enlever)" : 'Nouveau code', { type:'password', inputmode:'numeric' });
  const garder = h('button', { class:'bouton', type:'button' }, i.protege ? 'Changer le code' : 'Protéger par ce code');
  garder.onclick = agir(garder, erreur, async () => {
    const c = $('#r-code').value.trim();
    if (!c && !i.protege) return;
    await Stockage.changerCode(c); panneau.close(); dire(c ? 'Code enregistré sur cet appareil' : 'Code enlevé');
  });
  const quitterAppareil = h('div', { class:'outils' }), demander = () => quitterAppareil.replaceChildren(
    h('p', {}, fr(i.attente ? `${i.attente} changement${s(i.attente)} pas encore envoyé${s(i.attente)} ${i.attente > 1 ? 'seront perdus' : 'sera perdu'}. Déconnecter quand même ?` : 'Le jeton et la copie gardés ici seront effacés. Tes données restent dans ton dépôt.')),
    h('button', { class:'bouton', type:'button', onclick:() => ouvrirReglages() }, 'Garder'), h('button', { class:'bouton danger plein', type:'button', onclick:() => { panneau.close(); Stockage.oublier(); porteConnexion(); } }, 'Déconnecter'));
  quitterAppareil.append(h('button', { class:'bouton danger', type:'button', onclick:demander }, 'Déconnecter cet appareil'));
  panneau.replaceChildren(h('div', { class:'feuille' },
    h('div', { class:'haut' }, h('h2', { id:'titre-reglages', tabindex:'-1' }, 'Réglages'), h('button', { class:'bouton', type:'button', onclick:() => panneau.close() }, 'Fermer')),
    h('div', { class:'corps' },
      h('section', { class:'reglage' }, h('h3', {}, 'Application'), installerIci('Pour l\'installer : menu du navigateur, puis « Ajouter à l\'écran d\'accueil » ou « Installer ».')),
      h('section', { class:'reglage' }, h('h3', {}, 'Synchronisation'), h('p', {}, fr([etatSynchro(i), heure && `dernière fois à ${heure}`, i.attente && `${i.attente} changement${s(i.attente)} à envoyer`].filter(Boolean).join(' · '))),
        h('p', {}, `Dépôt privé${NB}: ${i.depot}`), h('div', { class:'outils' }, h('button', { class:'bouton', type:'button', onclick:() => { panneau.close(); porteConnexion(); } }, 'Changer le jeton'),
          h('button', { class:'bouton', type:'button', onclick:() => { telecharger(`${NOM} ${aujourdhui()}.json`, Stockage.exporter(), 'application/json'); panneau.close(); dire('Copie enregistrée dans tes téléchargements'); } }, 'Exporter une copie')), vide && choisirFichier('Importer mes dossiers', importer), refus),
      h('section', { class:'reglage' }, h('h3', {}, "Code d'ouverture"), h('p', {}, i.protege ? "Un code protège cet appareil. L'appli se verrouille aussi après cinq minutes sans l'utiliser." : "Aucun code ici : toute personne qui ouvre l'appli sur cet appareil lit tes dossiers."), code, erreur,
        h('div', { class:'outils' }, garder, i.protege && h('button', { class:'bouton', type:'button', onclick:() => { panneau.close(); verrouiller(); } }, icone('cadenas'), 'Verrouiller'))),
      h('section', { class:'reglage' }, h('h3', {}, 'Ancienne présentation'), h('p', {}, 'Mêmes fiches, même synchronisation. Elle reste disponible le temps de t\'habituer.'), h('div', { class:'outils' }, h('a', { class:'bouton', href:'../mes-dossiers-ancienne/' }, 'Ouvrir l\'ancienne'))),
      h('section', { class:'reglage' }, h('h3', {}, 'Cet appareil'), quitterAppareil))));
  if (!panneau.open) panneau.showModal();
  $('#titre-reglages').focus({ preventScroll:true });
}
$('#ouvrir-reglages').onclick = $('#reglages-bas').onclick = ouvrirReglages;

/* ---------- Verrouillage : bouton, ou cinq minutes en arrière-plan ---------- */
async function verrouiller() {
  if (!db || !Stockage.infos().protege) return;
  reprise = ed && boite.open && modifie() ? { c:ed.c, id:ed.id, valeurs:lireChamps(), defauts:ed.defauts } : rep && volante.open ? { reponse:saisieReponse() } : null; // la saisie en cours revient après le code
  fermer(); fermerReponse(); if (menu.open) menu.close(); if (panneau.open) panneau.close();
  porte(); await Stockage.verrouiller();
  for (const c of COLLECTIONS) etat[c] = new Map();
  porteCode();
}
let depart = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') depart = Date.now();
  else if (depart && Date.now() - depart > 300000) verrouiller();
});

/* ---------- Démarrage ---------- */
function surEtat(i) {
  const n = i.attente, reste = n ? `${n} changement${s(n)} à envoyer` : '';
  $('#synchro').textContent = fr({ ok:'Synchronisé avec tes autres appareils', envoi:'Envoi…', connexion:'Connexion…', 'hors-ligne':`Hors connexion${reste ? ` : ${reste} au retour du réseau` : ' : tu peux lire et modifier'}`,
    attente:reste || 'GitHub ne répond pas : nouvel essai bientôt', bloque:reste || 'Synchronisation arrêtée' }[i.mode] || '');
  $('#alerte').replaceChildren(...(i.mode === 'bloque' ? [h('span', {}, fr(`${motif(i)}${n ? ` ${n > 1 ? 'Tes changements restent' : 'Ton changement reste'} sur cet appareil en attendant.` : ''}`)),
    h('button', { class:'bouton', type:'button', onclick:porteConnexion }, 'Mettre un nouveau jeton')] : []));
  if (!charge && i.mode === 'hors-ligne') $('#contenu').replaceChildren(h('p', { class:'attente' }, h('b', {}, 'Pas de connexion'), "Tes dossiers s'afficheront dès le retour du réseau."));
}
function entrer() {
  db = Stockage.db; charge = false; page = lirePage();
  document.body.classList.remove('sans-acces');
  $('#contenu').setAttribute('aria-busy', 'true');
  $('#contenu').replaceChildren(h('p', { class:'attente' }, 'Chargement de tes dossiers…'));
  dessiner(); scrollTo(0, 0);
  Stockage.lancer(donnees => {
    if (!db) return;
    for (const c of COLLECTIONS) etat[c] = new Map(Object.entries(donnees[c]));
    if (volet && !filtres().some(v => v.id === volet)) volet = '';
    charge = true; rendre();
  }, i => { if (db) surEtat(i); });
}
/* L'appli s'ouvre toujours sur « Maintenant », sauf si l'adresse demande une page */
const memoire = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
volet = memoire('dossiers:volet');
/* Au changement de jour, ou au retour dans l'appli, les délais se recalculent */
let jourAffiche = aujourdhui();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && jourAffiche !== aujourdhui()) { jourAffiche = aujourdhui(); if (charge) rendre(); } });
const situation = Stockage.situation();
if (situation === 'pret') Stockage.ouvrir().then(ok => ok ? entrer() : porteConnexion());
else situation === 'verrouille' ? porteCode() : porteConnexion();
}
