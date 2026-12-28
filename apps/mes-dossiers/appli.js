/* Interface de l'appli « Mes dossiers ». Les données passent toujours en texte, jamais en HTML. */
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
const texte = s => fr(s).split(ARABE).map((m, i) => i % 2 ? h('span', { class:'arabe', lang:'ar', dir:'rtl' }, m) : m);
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
const VUES = ['echeances', 'organismes', 'pieces', 'journal', 'chiffres'];
const PRIORITES = ['haute', 'moyenne', 'basse'];
/* Les parties (filtres du haut) et le titre viennent des données : reglages/appli = { titre, volets:[{ id, nom, commun }] } */
const reglages = () => etat.reglages.get('appli') || {};
const volets = () => (Array.isArray(reglages().volets) ? reglages().volets : []).filter(v => v?.id && v?.nom);
const filtres = () => volets().filter(v => !v.commun);
const choixVolets = v => v.map(x => [x.id, x.nom]);
const etat = Object.fromEntries(COLLECTIONS.map(c => [c, new Map()]));
const ouverts = new Set();
const hauteurs = {}; // défilement de chaque vue, rendu au retour en arrière
let db = null, charge = false, vue = 'echeances', volet = '', reprise = null;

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
function dire(message, annuler) {
  clearTimeout(minuterie);
  const boite = $('#message');
  boite.replaceChildren(h('span', {}, fr(message)), annuler ? h('button', { type:'button', onclick:() => { boite.replaceChildren(); annuler(); } }, 'Annuler') : '');
  minuterie = setTimeout(() => boite.replaceChildren(), annuler ? 9000 : 5000);
}
const COCHES = { taches:['Action faite', 'Action remise à faire'], pieces:['Pièce obtenue', 'Pièce remise à obtenir'] };
async function cocher(c, id, fait) {
  try {
    await ecrire(`${c}/${id}`, d => d.update({ fait, faitLe: fait ? aujourdhui() : '', majLe: new Date().toISOString() }));
    dire(COCHES[c][fait ? 0 : 1], fait ? () => cocher(c, id, false) : null);
  } catch (e) { dire(expliquer(e)); rendre(); }
}

/* ---------- Affichage : actions et pièces ---------- */
function ligneACocher(c, d, classe, etiquette, tete, detail) {
  const cle = `${c}-${d.id}`, li = h('li', { class:`ligne ${classe}${d.fait ? ' faite' : ''}${ouverts.has(cle) ? ' ouvert' : ''}` });
  const bouton = h('button', { class:'resume', type:'button', 'aria-expanded':String(ouverts.has(cle)), 'data-cle':`r-${cle}`, onclick:() => {
    const o = !ouverts.has(cle);
    ouverts[o ? 'add' : 'delete'](cle);
    li.classList.toggle('ouvert', o); bouton.setAttribute('aria-expanded', String(o));
  } }, tete, icone('chevron'));
  li.append(
    h('label', { class:'coche' }, h('input', { type:'checkbox', checked:d.fait, 'data-cle':`c-${cle}`, 'aria-label':etiquette, onchange:e => cocher(c, d.id, e.target.checked) })),
    bouton, h('div', { class:'detail' }, detail));
  return li;
}
const outil = (nom, dessin, cle, action) => h('button', { class:'bouton', type:'button', 'data-cle':cle, onclick:action }, icone(dessin), nom);
const noter = defauts => editer('journal', null, { defauts:{ date:aujourdhui(), ...defauts }, viser:'texte' });

function ligne(t, contexte) {
  const u = urgence(t), sous = [], notes = liste('journal').filter(j => j.tache === t.id).sort(plusRecent);
  if (contexte === 'echeances') sous.push(nomOrganisme(t));
  if (t.fait) sous.push(t.faitLe ? `faite le ${dateLongue(t.faitLe)}` : 'faite');
  else if (contexte === 'organismes' || !moisEntiers(t) || t.decale) sous.push(fenetre(t));
  if (contexte === 'organismes') sous[0] = maj(sous[0]);
  return ligneACocher('taches', t, prio(t), `Faite : ${t.titre}`, [
    h('span', { class:'titre' }, texte(t.titre)),
    h('span', { class:'sous' }, !t.fait && t.priorite === 'haute' && h('span', { class:'badge' }, 'Haute'), h('span', {}, texte(sous.join(' · '))),
      u && (contexte === 'organismes' || u.startsWith('en retard')) && [' · ', h('span', { class:'urgent' }, fr(u))])], [
    t.pourquoi && h('p', { class:'pourquoi' }, texte(t.pourquoi)),
    t.infos && infos(t.infos),
    t.notes && h('div', { class:'note' }, h('b', {}, 'Notes de suivi'), texte(t.notes)),
    notes.length > 0 && h('div', { class:'note' }, h('b', {}, 'Au journal'),
      notes.map(j => h('p', {}, texte(`${dateLongue(j.date)} : ${j.texte}${j.reference ? ` (récépissé : ${j.reference})` : ''}`)))),
    h('div', { class:'outils' },
      contexte === 'echeances' && etat.organismes.has(t.organisme) && outil('Ouvrir le dossier', 'dossier', `d-${t.id}`, () => voirDossier(t.organisme)),
      outil('Noter au journal', 'carnet', `n-${t.id}`, () => noter({ organisme:t.organisme || '', tache:t.id })),
      outil('Modifier', 'crayon', `m-${t.id}`, () => editer('taches', t.id)))]);
}
function lignePiece(p, dansDossier) {
  const n = +p.nombre, noms = cibles(p).map(o => etat.organismes.get(o).nom);
  const sous = [n > 1 ? `${n} exemplaires` : n === 1 ? '' : p.nombre, p.fait && (p.faitLe ? `obtenue le ${dateLongue(p.faitLe)}` : 'obtenue'), !dansDossier && noms.length > 0 && `pour ${noms.join(', ')}`].filter(Boolean);
  return ligneACocher('pieces', p, 'piece', `Obtenue : ${p.nom}`, [
    h('span', { class:'titre' }, texte(p.nom)),
    p.ar && h('span', { class:'nom-ar arabe', lang:'ar', dir:'rtl' }, p.ar),
    h('span', { class:'sous' }, !p.fait && p.quand && h('span', { class:'badge plus-tard' }, texte(p.quand)), h('span', {}, texte(sous.join(' · '))))], [
    p.detail && h('p', { class:'pourquoi' }, texte(p.detail)),
    infos([etat.organismes.has(p.organisme) && `Où l'obtenir : ${nomOrganisme(p)}`, noms.length > 0 && `À remettre à : ${noms.join(', ')}`].filter(Boolean).join('\n')),
    h('div', { class:'outils' }, outil('Modifier', 'crayon', `m-p-${p.id}`, () => editer('pieces', p.id)))]);
}
const crayon = (c, id, nom) => h('button', { class:'crayon', type:'button', 'data-cle':`e-${c}-${id}`, 'aria-label':`Modifier ${nom}`, onclick:() => editer(c, id) }, icone('crayon'));
const entree = (j, dansDossier) => h('li', { class:'entree' },
  h('p', { class:'sous' }, h('b', {}, dateLongue(j.date)), h('span', {}, texte([!dansDossier && nomOrganisme(j), j.source].filter(Boolean).join(' · ')))),
  crayon('journal', j.id, 'cette note du journal'),
  h('p', { class:'recit' }, texte(j.texte)),
  j.reference && h('p', { class:'recepisse' }, 'Récépissé' + NB + ': ', texte(j.reference)));

const groupe = (titre, lignes, { u = '', meta = '', vide = 'Aucune action.' } = {}) => h('section', { class:'groupe' },
  h('header', {}, h('h2', {}, texte(titre)), (meta || u) && h('p', { class:'meta' }, meta && h('span', {}, texte(meta)), u && h('span', { class:'urgent' }, fr(u)))),
  h('ul', { class:'lignes' }, lignes.length ? lignes : h('li', { class:'vide' }, vide)));
const compte = (n, mot) => `${n} ${mot}${s(n)}`;

const filtre = () => filtres().length > 1 && h('div', { class:'barre' }, h('div', { class:'segments', role:'group', 'aria-label':'Partie affichée' },
  [['', 'Tout'], ...choixVolets(filtres())].map(([v, nom]) =>
    h('button', { type:'button', 'data-cle':`v-${v}`, 'aria-pressed':String(volet === v), onclick:() => {
      volet = v;
      try { localStorage.setItem('dossiers:volet', v); } catch (e) {}
      dessiner();
    } }, nom))));
const deplier = ids => {
  const cles = ids.map(i => `taches-${i}`), tous = cles.length > 0 && cles.every(i => ouverts.has(i));
  return cles.length > 0 && h('div', { class:'barre fin' }, h('button', { class:'bouton nu', type:'button', 'data-cle':'deplier', onclick:() => {
    cles.forEach(i => ouverts[tous ? 'delete' : 'add'](i)); rendre();
  } }, tous ? 'Tout replier' : 'Tout déplier'));
};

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
    return { titre, u: k > '0000' && k < '9999' ? urgence(ts.reduce((a, b) => a.fin <= b.fin ? a : b)) : '',
      taches: ts.map(t => ({ ...t, decale: lire(t.debut) && t.debut > auj && t.debut.slice(0, 7) !== premier.slice(0, 7) })).sort(parPriorite) };
  });
}

function frise(aFaire, total) {
  const auj = aujourdhui(), datees = aFaire.filter(t => lire(t.fin)).sort((a, b) => a.fin.localeCompare(b.fin));
  const retard = datees.filter(t => t.fin < auj).length, prochaine = datees[0]?.fin, n = datees.filter(t => t.fin === prochaine).length;
  const jalons = liste('jalons').filter(j => lire(j.date)).sort((a, b) => a.date.localeCompare(b.date));
  const jalon = jalons.find(j => j.date >= auj), faites = total - aFaire.length;
  const titre = !total ? 'Aucune action ici' : retard ? `${retard} action${s(retard)} en retard`
    : !prochaine ? 'Plus aucune échéance en attente'
    : jours(auj, prochaine) <= 90 ? `${n} action${s(n)} à boucler d'ici ${auPlusTard(prochaine)}` : `Prochaine échéance : ${auPlusTard(prochaine)}`;
  const suite = [jalon && `${jalon.nom} le ${dateLongue(jalon.date)}, ${dansCombien(jalon.date)}`, total && `${faites} action${s(faites)} faite${s(faites)} sur ${total}`].filter(Boolean);

  /* Fenêtres d'action sur l'axe du temps, rangées sans chevauchement */
  const fenetres = new Map();
  for (const t of datees) if (t.fin >= auj) {
    const d = lire(t.debut) ? t.debut : t.fin, k = `${d}/${t.fin}`, f = fenetres.get(k) || { d, f:t.fin, p:2 };
    f.p = Math.min(f.p, rang(t)); fenetres.set(k, f);
  }
  const futurs = jalons.filter(j => j.date >= auj), barres = [...fenetres.values()].sort((a, b) => a.d.localeCompare(b.d) || a.f.localeCompare(b.f));
  const dernier = [...barres.map(b => b.f), ...futurs.map(j => j.date)].sort().pop();
  let axe = null;
  if (dernier) {
    const t0 = lire(auj).getTime(), etendue = lire(dernier).getTime() + 20 * 864e5 - t0;
    const x = d => Math.max(0, Math.min(100, (lire(d) - t0) / etendue * 100)), pc = v => v.toFixed(2) + '%';
    const rangs = [];
    const traits = barres.map(b => {
      const g = x(b.d), l = Math.max(x(b.f) - g, 2);
      let r = rangs.findIndex(fin => fin <= g - .8);
      if (r < 0) r = rangs.push(0) - 1;
      rangs[r] = g + l;
      return h('i', { class:PRIORITES[b.p], vars:{ '--x':pc(g), '--l':pc(l), '--r':r } });
    });
    const annees = [];
    for (let a = an(auj) + 1; a <= an(dernier); a++) annees.push(h('span', { vars:{ '--x':pc(x(`${a}-01-01`)) } }, String(a)));
    axe = h('div', { class:'axe', role:'img', 'aria-label':`Frise des périodes d'action, d'aujourd'hui à ${mois(dernier)} ${an(dernier)}` },
      h('div', { class:'rangs', vars:{ '--rangs':Math.max(1, rangs.length) } }, traits),
      futurs.map(j => h('div', { class:`jalon${x(j.date) > 75 ? ' fin' : ''}`, vars:{ '--x':pc(x(j.date)) } }, h('b', {}, fr(j.nom)))),
      h('div', { class:'ans' }, annees));
  }
  return h('section', { class:'frise' }, h('h2', {}, fr(titre)), suite.length > 0 && h('p', {}, suite.map(x => h('span', {}, fr(x)))), axe);
}

/* ---------- Affichage : un dossier par organisme ---------- */
const repli = (cle, titre, ...contenu) => h('details', { class:'repli', open:ouverts.has(cle), ontoggle:e => { ouverts[e.currentTarget.open ? 'add' : 'delete'](cle); } },
  h('summary', { 'data-cle':cle }, h('span', {}, texte(titre)), icone('chevron')), contenu);
const pret = ps => `(${ps.filter(p => p.fait).length}/${ps.length})`;

function contenuDossier(o) {
  const du = c => liste(c).filter(d => d.organisme === o.id), pieces = liste('pieces').filter(p => p.nom).sort(parOrdre);
  return {
    taches: du('taches').filter(t => t.titre).sort((a, b) => !!a.fait - !!b.fait || parDate(a, b)),
    apporter: pieces.filter(p => cibles(p).includes(o.id)),
    demander: pieces.filter(p => p.organisme === o.id && !cibles(p).includes(o.id)),
    lettres: du('lettres').sort(parOrdre), notes: du('journal').filter(j => j.texte).sort(plusRecent),
  };
}
function dossier(o) {
  const cle = `o-${o.id}`, { taches, apporter, demander, lettres, notes } = contenuDossier(o);
  const aFaire = taches.filter(t => !t.fait), manque = demander.filter(p => !p.fait && !p.quand).length;
  const u = urgence(aFaire.filter(t => lire(t.fin)).sort((a, b) => a.fin.localeCompare(b.fin))[0]);
  const reste = [aFaire.length > 0 && compte(aFaire.length, 'action'), manque > 0 && `${compte(manque, 'pièce')} à obtenir`].filter(Boolean).join(' · ');
  const boite = h('section', { class:`dossier${ouverts.has(cle) ? ' deplie' : ''}`, id:`d-${o.id}` });
  const bouton = h('button', { class:'entete', type:'button', 'aria-expanded':String(ouverts.has(cle)), 'data-cle':cle, onclick:() => {
    const oui = !ouverts.has(cle);
    ouverts[oui ? 'add' : 'delete'](cle);
    boite.classList.toggle('deplie', oui); bouton.setAttribute('aria-expanded', String(oui));
  } },
    h('span', { class:'titre' }, texte(o.nom)),
    (o.resume || o.role) && h('span', { class:'sous' }, h('span', {}, texte(o.resume || o.role))),
    h('span', { class:'sous' }, reste ? h('strong', {}, fr(reste)) : 'Rien à faire', u && [' · ', h('span', { class:'urgent' }, fr(u))]),
    icone('chevron'));
  boite.append(h('h3', {}, bouton), h('div', { class:'contenu' },
    o.ar && h('p', { class:'enseigne arabe', lang:'ar', dir:'rtl' }, o.ar),
    o.resume && o.role && h('p', { class:'role' }, texte(o.role)),
    o.contact && infos(o.contact),
    taches.length > 0 && h('ul', { class:'lignes' }, taches.map(t => ligne(t, 'organismes'))),
    demander.length > 0 && repli(`${cle}-demander`, `Pièces à obtenir ici ${pret(demander)}`, h('ul', { class:'lignes' }, demander.map(p => lignePiece(p)))),
    apporter.length > 0 && repli(`${cle}-apporter`, `Pièces à apporter ${pret(apporter)}`, h('ul', { class:'lignes' }, apporter.map(p => lignePiece(p, true)))),
    lettres.map(l => {
      const corps = h('div', { class:'lettre' }, texte(l.texte));
      return repli(`${cle}-lettre-${l.id}`, l.titre, h('div', { class:'bloc' }, l.quand && h('p', {}, texte(l.quand)), corps,
        h('div', { class:'outils' }, outil('Copier le texte', 'copie', `k-${l.id}`, e => copier(e.currentTarget, l.texte, corps)), outil('Modifier', 'crayon', `m-l-${l.id}`, () => editer('lettres', l.id)))));
    }),
    o.savoir && repli(`${cle}-savoir`, 'À savoir', infos(o.savoir)),
    notes.length > 0 && repli(`${cle}-journal`, `Journal (${notes.length})`, h('ul', { class:'lignes' }, notes.map(j => entree(j, true)))),
    h('div', { class:'outils' },
      outil('Noter au journal', 'carnet', `n-${cle}`, () => noter({ organisme:o.id })),
      outil('Ajouter une action', 'plus', `a-${cle}`, () => editer('taches', null, { defauts:{ organisme:o.id } })),
      outil('Imprimer', 'imprimante', `i-${cle}`, () => imprimer(o.id)),
      outil('Modifier', 'crayon', `m-${cle}`, () => editer('organismes', o.id)))));
  return boite;
}
function voirDossier(id) {
  ouverts.add(`o-${id}`);
  try { location.hash = 'organismes'; } catch (e) {}
  aller('organismes');
  const boite = document.getElementById(`d-${id}`);
  boite?.scrollIntoView({ block:'start' });
  boite?.querySelector('.entete').focus({ preventScroll:true });
}

/* ---------- Affichage : repères ---------- */
const fiche = (c, d, titre, valeur, precision) => h('article', { class:`fiche${c === 'textes' ? ' texte' : ''}` },
  h('h3', {}, texte(titre)), crayon(c, d.id, titre), valeur && h('p', { class:'valeur' }, texte(valeur)), precision && (c === 'textes' ? h('div', { class:'precision' }, infos(precision)) : h('p', { class:'precision' }, texte(precision))));
const section = (titre, c, fiches, ajout) => h('section', { class:'groupe' }, h('header', {}, h('h2', {}, titre)), fiches.length > 0 && h('div', { class:'fiches' }, fiches),
  ajout && h('button', { class:'bouton nu ajout', type:'button', 'data-cle':`a-${c}`, onclick:() => editer(c) }, icone('plus'), ajout));
const nombres = v => (String(v ?? '').match(/\d[\d \u00a0\u202f]*(?:,\d+)?/g) || []).map(x => parseFloat(x.replace(/[ \u00a0\u202f]/g, '').replace(',', '.'))).filter(x => x > 0);
const centaines = n => (Math.round(n / 100) * 100).toLocaleString('fr-FR');

/* Revenus mensuels attendus : somme des montants « /mois » qui ont une date de début */
function paliers() {
  const revenus = liste('chiffres').filter(c => lire(c.des) && /\/\s*mois/.test(c.valeur || '') && nombres(c.valeur).length).sort((a, b) => a.des.localeCompare(b.des) || parOrdre(a, b));
  const dates = [...new Set(revenus.map(r => r.des))];
  if (!dates.length) return null;
  const somme = (d, f) => revenus.filter(r => r.des <= d).reduce((t, r) => t + f(...nombres(r.valeur)), 0), haut = somme(dates.at(-1), Math.max);
  return h('section', { class:'frise' }, h('h2', {}, 'Revenus mensuels attendus'), h('p', {}, 'Total des montants mensuels ci-dessous, avec les réserves notées sur chacun.'),
    dates.map((d, i) => {
      const min = somme(d, Math.min), max = somme(d, Math.max);
      return h('div', { class:'palier' }, h('span', {}, `Dès ${mois(d)} ${an(d)}`), h('b', {}, min === max ? `≈ ${centaines(min)} MAD` : `${centaines(min)} à ${centaines(max)} MAD`),
        h('span', { class:'jauge', 'aria-hidden':'true' }, h('i', { vars:{ '--l':`${(min / haut * 100).toFixed(1)}%` } }), h('i', { vars:{ '--l':`${((max - min) / haut * 100).toFixed(1)}%` } })),
        h('small', {}, texte((i ? '+ ' : '') + revenus.filter(r => r.des === d).map(r => r.libelle.replace(/\s*\(.*?\)/g, '')).join(', '))));
    }));
}

/* ---------- Vues ---------- */
const PAGES = {
  echeances() {
    const taches = liste('taches').filter(t => t.titre && visible(t)), aFaire = taches.filter(t => !t.fait), faites = taches.filter(t => t.fait);
    return [filtre(), frise(aFaire, taches.length), deplier(taches.map(t => t.id)),
      grouper(aFaire).map(g => groupe(g.titre, g.taches.map(t => ligne(t, 'echeances')), { u:g.u, meta:compte(g.taches.length, 'action') })),
      faites.length > 0 && groupe('Faites', faites.sort((a, b) => (b.faitLe || '').localeCompare(a.faitLe || '')).map(t => ligne(t, 'echeances')), { meta:compte(faites.length, 'action') })];
  },
  organismes() {
    const orgs = liste('organismes').filter(duVolet).sort(parOrdre), connus = volets().map(v => v.id);
    const orphelines = liste('taches').filter(t => t.titre && !etat.organismes.has(t.organisme));
    return [filtre(), [...choixVolets(volets()), ['', connus.length ? 'Autres dossiers' : 'Dossiers']].map(([v, nom]) => {
      const os = orgs.filter(o => v ? o.volet === v : !connus.includes(o.volet));
      return os.length > 0 && h('section', { class:'groupe' }, h('header', {}, h('h2', {}, nom)), h('div', { class:'dossiers' }, os.map(dossier)));
    }), orphelines.length > 0 && groupe('Sans dossier', orphelines.sort(parDate).map(t => ligne(t, 'organismes')))];
  },
  pieces() {
    const ps = liste('pieces').filter(p => p.nom && visible(p)).sort(parOrdre), reste = ps.filter(p => !p.fait), faites = ps.filter(p => p.fait);
    const orphelines = reste.filter(p => !etat.organismes.has(p.organisme));
    return [filtre(), !ps.length && groupe('Pièces', [], { vide:'Aucune pièce.' }),
      liste('organismes').sort(parOrdre).map(o => {
        const les = reste.filter(p => p.organisme === o.id);
        return les.length > 0 && groupe(o.nom, les.map(p => lignePiece(p)), { meta:[`${compte(les.length, 'pièce')} à obtenir`, o.ar].filter(Boolean).join(' · ') });
      }),
      orphelines.length > 0 && groupe('Autres pièces', orphelines.map(p => lignePiece(p))),
      faites.length > 0 && groupe('Obtenues', faites.map(p => lignePiece(p)), { meta:compte(faites.length, 'pièce') })];
  },
  journal() {
    const js = liste('journal').filter(j => j.texte && visible(j)).sort(plusRecent), parMois = new Map();
    for (const j of js) { const k = (j.date || '').slice(0, 7); parMois.set(k, [...(parMois.get(k) || []), j]); }
    return [filtre(), !js.length && groupe('Journal', [], { vide:"Rien de noté ici pour l'instant." }),
      [...parMois].map(([, les]) => groupe(lire(les[0].date) ? maj(`${mois(les[0].date)} ${an(les[0].date)}`) : 'Sans date', les.map(j => entree(j))))];
  },
  chiffres() {
    const montants = liste('chiffres').sort(parOrdre), parties = filtres().reverse(), autres = c => !parties.some(v => v.id === c.volet);
    const groupes = (parties.length ? parties : [{ id:'', nom:'' }]).map((v, i) => [v.nom, montants.filter(c => c.volet === v.id || (!i && autres(c)))]).filter(([, cs]) => cs.length);
    if (!groupes.length) groupes.push(['', []]);
    return [paliers(),
      groupes.map(([nom, cs], i) => section(groupes.length > 1 ? `Montants : ${nom.toLowerCase()}` : 'Montants', 'chiffres', cs.map(c => fiche('chiffres', c, c.libelle, c.valeur, c.detail)), i === groupes.length - 1 && 'Ajouter un montant')),
      section('Dates clés', 'jalons', liste('jalons').sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(j => fiche('jalons', j, j.nom, dateLongue(j.date), j.detail)), 'Ajouter une date clé'),
      section('Notes générales', 'textes', liste('textes').sort(parOrdre).map(t => fiche('textes', t, t.titre, '', t.texte)), 'Ajouter une note générale')];
  },
};
/* Le bouton du haut ajoute ce que la vue montre */
const ajout = () => ({ pieces:['pieces', 'Pièce', 'Ajouter une pièce'], journal:['journal', 'Noter', 'Noter au journal'] })[vue] || ['taches', 'Action', 'Ajouter une action'];

let prevu = false;
function rendre() {
  if (prevu) return;
  prevu = true;
  requestAnimationFrame(() => { prevu = false; dessiner(); });
}
function dessiner() {
  if (!db) return; // l'écran de connexion ou de code est affiché
  const zone = $('#contenu'), cle = zone.contains(document.activeElement) ? document.activeElement.dataset.cle : '', bouton = $('#ajouter');
  $('h1').textContent = reglages().titre || 'Mes dossiers';
  document.querySelectorAll('.onglets a').forEach(a => a.dataset.vue === vue ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  bouton.disabled = !charge; bouton.lastElementChild.textContent = ajout()[1]; bouton.setAttribute('aria-label', ajout()[2]);
  if (!charge) return;
  zone.replaceChildren(...PAGES[vue]().flat(9).filter(Boolean));
  zone.removeAttribute('aria-busy');
  if (cle) zone.querySelector(`[data-cle="${CSS.escape(cle)}"]`)?.focus({ preventScroll:true });
  if (reprise) { const r = reprise; reprise = null; editer(r.c, r.id, { valeurs:r.valeurs, defauts:r.defauts }); }
}
function aller(v, y = 0) {
  if (!VUES.includes(v)) return;
  hauteurs[vue] = scrollY;
  vue = v;
  try { localStorage.setItem('dossiers:vue', v); } catch (e) {}
  dessiner();
  scrollTo(0, y);
}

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
    if (un.n === 'debut') { champs.push(h('div', { class:'champ' }, h('div', { class:'duo' }, champ(un, val('debut')), champ(f.champs[++i], val('fin'))), h('small', {}, 'Laisse la date de fin vide pour une action en continu.'))); }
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
      if (!id && COCHES[c]) ouverts.add(`${c}-${ed.neufId}`); // la nouvelle ligne s'affiche dépliée
      await ecrire(`${c}/${ed.neufId}`, d => d.set({ ...base, ...v, majLe }));
    }
    fermer(); dire('Enregistré');
  } catch (e) { occuper(false); signaler(expliquer(e)); }
}
async function supprimer() {
  if (!ed || ed.occupe) return;
  const { c, id } = ed, avant = etat[c].get(id);
  occuper(true);
  try {
    await ecrire(`${c}/${id}`, d => d.delete());
    fermer();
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
  const un = id && { ...etat.organismes.get(id), id }, titre = un ? un.nom : reglages().titre || 'Mes dossiers', ici = d => !un || d.organisme === id;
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
$('#tout-imprimer').onclick = () => imprimer();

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
  document.body.classList.add('sans-acces');
  $('h1').textContent = 'Mes dossiers'; $('#alerte').replaceChildren();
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
          h('button', { class:'bouton', type:'button', onclick:() => { telecharger(`Mes dossiers ${aujourdhui()}.json`, Stockage.exporter(), 'application/json'); panneau.close(); dire('Copie enregistrée dans tes téléchargements'); } }, 'Exporter une copie')), vide && choisirFichier('Importer mes dossiers', importer), refus),
      h('section', { class:'reglage' }, h('h3', {}, "Code d'ouverture"), h('p', {}, i.protege ? "Un code protège cet appareil. L'appli se verrouille aussi après cinq minutes sans l'utiliser." : "Aucun code ici : toute personne qui ouvre l'appli sur cet appareil lit tes dossiers."), code, erreur,
        h('div', { class:'outils' }, garder, i.protege && h('button', { class:'bouton', type:'button', onclick:() => { panneau.close(); verrouiller(); } }, icone('cadenas'), 'Verrouiller'))),
      h('section', { class:'reglage' }, h('h3', {}, 'Cet appareil'), quitterAppareil))));
  if (!panneau.open) panneau.showModal();
  $('#titre-reglages').focus({ preventScroll:true });
}
$('#ouvrir-reglages').onclick = ouvrirReglages;

/* ---------- Verrouillage : bouton, ou cinq minutes en arrière-plan ---------- */
async function verrouiller() {
  if (!db || !Stockage.infos().protege) return;
  reprise = ed && boite.open && modifie() ? { c:ed.c, id:ed.id, valeurs:lireChamps(), defauts:ed.defauts } : null; // la saisie en cours revient après le code
  fermer(); if (panneau.open) panneau.close();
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
  db = Stockage.db; charge = false;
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
addEventListener('hashchange', () => { const v = location.hash.slice(1) || 'echeances'; if (v !== vue) aller(v, hauteurs[v]); });
document.querySelectorAll('.onglets a').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  if (a.dataset.vue === vue) return scrollTo(0, 0);
  aller(a.dataset.vue);
  location.hash = a.dataset.vue;
}));
$('#ajouter').onclick = () => { const [c] = ajout(); c === 'journal' ? noter() : editer(c); };

const memoire = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
vue = [location.hash.slice(1), memoire('dossiers:vue')].find(v => VUES.includes(v)) || 'echeances';
volet = memoire('dossiers:volet');
const situation = Stockage.situation();
if (situation === 'pret') Stockage.ouvrir().then(ok => ok ? entrer() : porteConnexion());
else situation === 'verrouille' ? porteCode() : porteConnexion();
}
