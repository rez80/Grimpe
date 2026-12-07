// html.js — un gabarit HTML qui échappe tout par défaut.
//   h`<b>${texte}</b>`            texte échappé
//   h`${brut(html)}`               fragment déjà sûr, inséré tel quel
//   h`${liste}`                    un tableau de fragments est concaténé
export const esc = t => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
class Brut { constructor(s) { this.s = s; } toString() { return this.s; } }
export const brut = s => new Brut(String(s));
const rendu = v => v instanceof Brut ? v.s : Array.isArray(v) ? v.map(rendu).join("") : v === null || v === undefined || v === false ? "" : esc(v);
export const h = (parts, ...vals) => new Brut(parts.reduce((out, p, i) => out + p + (i < vals.length ? rendu(vals[i]) : ""), ""));
export const si = (cond, v) => cond ? (typeof v === "function" ? v() : v) : "";   // v peut être une fonction : évaluée seulement si cond
export const classes = (...l) => l.filter(Boolean).join(" ");
export const $ = id => document.getElementById(id);

// Choix exclusif : une rangée de boutons, « data-act » + « data-valeur »
export const choix = (act, valeurs, actuel, extra = {}) => h`<div class="choix ${extra.classe || ""}">${valeurs.map(v => {
  const [val, label] = Array.isArray(v) ? v : [v, v];
  return h`<button data-act="${act}" data-valeur="${val}" ${brut(Object.entries(extra.data || {}).map(([k, x]) => `data-${k}="${esc(x)}"`).join(" "))} class="${String(actuel) === String(val) ? "choisi" : ""}">${label}</button>`; })}</div>`;
// Échelle 0..n
// R8 (8.40) : chaque valeur a sa couleur, du vert (facile, aucune douleur) au rouge (maximal) ; la valeur choisie est pleine et entourée
const DEGRADE = [[0x2E, 0x9E, 0x6B], [0xE8, 0xB0, 0x4B], [0xC9, 0x48, 0x3B]];
export const couleurEchelle = (i, de, n) => { const t = n > de ? (i - de) / (n - de) : 0, [a, b, u] = t <= .5 ? [DEGRADE[0], DEGRADE[1], t / .5] : [DEGRADE[1], DEGRADE[2], (t - .5) / .5];
  return "#" + a.map((x, k) => Math.round(x + (b[k] - x) * u).toString(16).padStart(2, "0")).join(""); };
// (les échelles sur 10 sont l'effort et la douleur ; les autres, des nombres, restent neutres)
export const echelle = (act, n, actuel, { de = 1, data = {} } = {}) => n !== 10 ? choix(act, Array.from({ length: n - de + 1 }, (_, i) => String(i + de)), actuel, { classe: "echelle", data })
  : h`<div class="choix echelle echelle-c">${Array.from({ length: n - de + 1 }, (_, k) => k + de).map(v =>
  h`<button data-act="${act}" data-valeur="${v}" ${brut(Object.entries(data).map(([k, x]) => `data-${k}="${esc(x)}"`).join(" "))} class="${String(actuel) === String(v) ? "choisi" : ""}" style="--e:${couleurEchelle(v, de, n)}">${v}</button>`)}</div>`;
// Liens « Exercice » → boutons vers la fiche
export const lier = (texte, exercices) => brut(esc(texte).replace(/«\s*(.+?)\s*»/g, (tout, nom) => {
  const n = nom.toLowerCase(), k = exercices.findIndex(x => x.nom.toLowerCase() === n || (x.base && x.base.toLowerCase() === n));   // une fiche renommée garde son ancien nom
  return k === -1 ? tout : `<button class="exo" data-act="ficheExo" data-k="${k}">${esc(exercices[k].nom)} ⓘ</button>`; }));

// Icônes dessinées (SVG) : sur iPhone, ▶ ⏱ ⚠ s'affichent en émojis colorés ; ces icônes prennent la couleur du texte
const ICONES = {
  groupe: '<circle cx="9" cy="8.5" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 19c.5-3.3 2.6-5.2 5.5-5.2s5 1.9 5.5 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="7.5" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 12.6c2.6-.3 4.5 1.4 5 4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  personne: '<circle cx="12" cy="8" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 20c.6-3.8 3.4-6 7-6s6.4 2.2 7 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',      // 8.60 (Q69) : le profil
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
  repos: '<circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4.5l2.8 1.8M9.5 3h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  alerte: '<path d="M12 3.5 22 20.5H2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.3" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>',
  seance: '<path d="M4 20 10.5 7l3.5 6 2-3L21 20z" fill="currentColor"/><circle cx="17" cy="5" r="2" fill="currentColor"/>',
  programme: '<rect x="3.5" y="4.5" width="17" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 9.5h17M8 3v3M16 3v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 13h3v3H7z" fill="currentColor"/>',
  progres: '<path d="M3.5 19.5h17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 16l4.5-5 3.5 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 7h4v4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  plus: '<circle cx="5.5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="18.5" cy="12" r="2" fill="currentColor"/>',
  aide: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/>',
  livre: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  prise: '<path d="M5 15c-1.5-4 1-9 6-10 4-.8 8 1.5 8 5.5 0 3.5-2.5 4.5-4.5 6.5S11 21 8.5 19.5 5.6 16.6 5 15z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="11" r="1.8" fill="currentColor"/>',
  regle: '<rect x="2.5" y="8" width="19" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.5 8v3.5M10 8v2.2M13.5 8v3.5M17 8v2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  consignes: '<rect x="5" y="4.5" width="14" height="16.5" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9" y="2.5" width="6" height="4" rx="1" fill="currentColor"/><path d="M8.5 11h7M8.5 15h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  cible: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  bouclier: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  cloche: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2"/>',
  envoyer: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 14v4.5c0 .8.7 1.5 1.5 1.5h12c.8 0 1.5-.7 1.5-1.5V14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  recevoir: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 14v4.5c0 .8.7 1.5 1.5 1.5h12c.8 0 1.5-.7 1.5-1.5V14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  reglages: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="17" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1.3" fill="currentColor"/>',
  copier: '<rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 15.5H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9.5a1 1 0 0 1 1 1v.5" fill="none" stroke="currentColor" stroke-width="2"/>',
  annuler: '<path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  renouveler: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19.5 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  ampoule: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  crayon: '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  calendrier: '<rect x="3.5" y="4.5" width="17" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 9.5h17M8 3v3M16 3v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
export const ico = nom => brut(`<svg class="ico-svg ico-${esc(nom)}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nom] || ""}</svg>`);
// Inclinaison d'un profil (pour les tuiles et les choix)
const PROFIL_TRAIT = { "Dalle": "M8 18 L13 2", "Vertical": "M11 18 L11 2", "Léger dévers": "M13 18 L9 2", "Dévers": "M15 18 L6 2", "Surplomb": "M15 18 Q15 6 4 3", "Fort dévers": "M16 18 L3 5", "Toit": "M16 18 L16 8 L2 8" };
export const pictoProfil = (p, classe = "picto") => PROFIL_TRAIT[p] ? brut(`<svg viewBox="0 0 18 20" class="${classe}" aria-label="${esc(p)}"><path d="M1 19 H17" class="sol"/><path d="${PROFIL_TRAIT[p]}"/></svg>`) : "";

// =====================================================================
// Repliables mémorisés : une seule façon de replier/déplier, partout ; l'état est gardé d'une ouverture à l'autre
// =====================================================================
const CLE_REPLIS = "grimpe-replis";
let replis = null;
const lireReplis = () => { if (!replis) { try { replis = JSON.parse(localStorage.getItem(CLE_REPLIS) || "{}"); } catch { replis = {}; } } return replis; };
export const ouvert = (cle, defaut = false) => { const r = lireReplis(); return cle in r ? r[cle] : defaut; };
export function basculer(cle, defaut = false) { const r = lireReplis(); r[cle] = !ouvert(cle, defaut); try { localStorage.setItem(CLE_REPLIS, JSON.stringify(r)); } catch { /* ignore */ } }
export function forcerFerme(cle) { const r = lireReplis(); r[cle] = false; try { localStorage.setItem(CLE_REPLIS, JSON.stringify(r)); } catch { /* ignore */ } }
// R99 (8.52) : en repliant une section, ce qu'elle contient se replie aussi (on la retrouve fermée en la rouvrant).
// Le contenu d'un pli est l'élément qui suit son bouton ; renvoie les boutons de pli qui y sont ouverts.
export function plisInterieurs(bouton) { const c = bouton && bouton.nextElementSibling; return c ? [...c.querySelectorAll('[data-act="plier"], [data-act="replier"], [data-act="mPlier"]')] : []; }
export function forcerOuvert(cle) { const r = lireReplis(); r[cle] = true; try { localStorage.setItem(CLE_REPLIS, JSON.stringify(r)); } catch { /* ignore */ } }
// pli(clé, ouvert par défaut ?, titre, contenu (fonction), { resume, classe, toujours })  — « toujours » : ouvert de force (mode Ranger, recherche…)
// R5 (8.40) : les sections de Progrès ont une icône dans une pastille de leur couleur
const ICONES_PLI = { "pg-projets": "prise", "pg-feux": "cible", "pg-niveau": "progres", "pg-travailler": "ampoule", "pg-charge": "repos", "pg-meilleures": "calendrier", "pg-douleurs": "alerte", "pg-mesures": "regle",
  "hi-bilan": "calendrier", "hi-pyramide": "progres", "hi-jalons": "cible", "hi-exos": "livre", "hi-journal": "crayon",
  "hi-an-bilan": "calendrier", "hi-an-courbe": "progres", "hi-an-cal": "programme", "hi-an-incl": "prise", "hi-an-douleurs": "alerte", "hi-an-mesures": "regle" };      // 8.47 : Historique
export function pli(cle, defaut, titre, contenu, { resume = "", classe = "", toujours = false } = {}) {
  const o = toujours || ouvert(cle, defaut), ic = ICONES_PLI[cle];
  return h`<section class="pli-bloc ${classe} ${o ? "ouvert" : ""}"><button class="pli-tete ${String(resume).length > 18 ? "resume-dessous" : ""}" data-act="replier" data-cle="${cle}" data-defaut="${defaut ? "1" : ""}" aria-expanded="${o ? "true" : "false"}"><span class="pli-fleche">${o ? "▾" : "▸"}</span>${ic ? h`<span class="pli-ico">${ico(ic)}</span>` : ""}<span class="pli-titre">${titre}</span>${resume ? h`<span class="pli-resume">${resume}</span>` : ""}</button>${o ? h`<div class="pli-corps">${contenu()}</div>` : ""}</section>`;
}

// =====================================================================
// Ligne de choix (dans une fenêtre) : « Libellé : valeur › » ; un toucher ouvre les options, choisir referme
//   M.section porte la ligne ouverte ; les actions de choix (mChamp, mProfil, mSecteur, mCot…) referment
// =====================================================================
export const ligneChoix = (M, cle, label, valeur, contenu) => h`<button class="fiche-ligne" data-act="mSection" data-k="${cle}"><span>${label}</span><span class="val">${valeur || "—"} ${M.section === cle ? "▾" : "›"}</span></button>${M.section === cle ? h`<div class="fiche-contenu">${contenu()}</div>` : ""}`;

// Listes déroulantes : au-delà de 4 options (règle de l'app), un <select> — le sélecteur natif de l'iPhone.
// options : [valeur, libellé] ou valeur, ou { groupe, options } pour des sous-titres. data-champ met à jour la fenêtre ; data-act (au changement) redessine ou agit.
const optionsDe = (options, est) => options.map(o => o && o.groupe ? h`<optgroup label="${o.groupe}">${optionsDe(o.options, est)}</optgroup>`
  : (([v, l, off]) => h`<option value="${v}" ${est(v) ? "selected" : ""} ${off && !est(v) ? "disabled" : ""}>${l}</option>`)(Array.isArray(o) ? o : [o, o]));      // 8.56 : un 3e élément vrai = option grisée
export const liste = (champ, options, valeur, { act = "mListe", vide = "—", label = "", data = {} } = {}) =>
  h`${label ? h`<label class="champ">${label}</label>` : ""}<select class="liste" data-act="${act}" data-champ="${champ}" ${brut(Object.entries(data).map(([k, x]) => `data-${k}="${esc(x)}"`).join(" "))}>${vide !== null ? h`<option value="">${vide}</option>` : ""}${optionsDe(options, v => String(v) === String(valeur ?? ""))}</select>`;
// Choix multiples (caractéristiques) : <select multiple>, la sélection est lue au changement (action « mListeMulti »)
export const listeMulti = (champ, options, valeurs = [], { label = "" } = {}) =>
  h`${label ? h`<label class="champ">${label}</label>` : ""}<select class="liste" multiple data-act="mListeMulti" data-champ-multi="${champ}">${optionsDe(options, v => (valeurs || []).includes(v))}</select>`;

// ⓘ : un lien discret qui ouvre l'explication (textes dans infos.js, fenêtre « info »)
export const info = (cle, texte = "Pourquoi ?") => h`<button class="lien lien-info" data-act="infoOuvrir" data-k="${cle}">▸ ${texte}</button>`;

// Écran ou liste vide : toujours le même modèle (icône au trait, phrase courte, le bouton qui permet d'avancer)
export const ecranVide = (icone, texte, bouton = "") => h`<div class="vide-etat">${icone ? h`<span class="vide-ico">${ico(icone)}</span>` : ""}<p>${texte}</p>${bouton}</div>`;
