// objectif.js — 8.56 (N20, reprend Q29) : le grand objectif et ses jalons, un par bloc d'entraînement.
// Le document garde : doc.grandObjectif = { texte, date, bloc: { cot, nb, taux, devers } | null, voie: { cot, mode, consolider } | null, jalons: { "<n>": jalon } }
//   jalon = { bloc: { cot, profil, nb, taux } | null, voie: { cot, mode } | null } (ce que Red a réglé à la main pour le jalon n)
// Les cotations sont gardées dans l'échelle de l'app (pour compter, toutes salles confondues) ; elles s'affichent dans l'échelle
// de la salle de référence (N19 : « 7 » à Verviers, « 6b » en voie).
// Les jalons des blocs construits viennent de leurs feux verts (objectif principal, et le premier feu en voie), sauf réglage à la main ;
// après le dernier bloc construit, un bloc de 8 semaines par jalon, jusqu'à la date du grand objectif ; le dernier reprend le grand objectif.
import { dateSeance, ajouterJours, ecartJours, semaineDe, jourMois } from "./dates.js";
import { feuxBloc, finBloc } from "./blocs.js";
import { salleReference, cotSalleDe, cotesSalleProches, cotationDe, deuxCot } from "./salles.js";

export const MODES_VOIE = [["moulinette", "une fois en moulinette"], ["tete", "une fois en tête"], ["consolide", "consolidé"]];
export const NB_SEMAINES_BLOC = 8;

// Cotation affichée : celle de la salle de référence (la plus proche au-dessus si la salle ne l'a pas), sinon celle de l'app
export function cotAffichee(doc, disc, cot, echelle = []) {
  if (!cot) return "";
  const salle = salleReference(doc, disc), c = cotationDe(salle, disc);
  if (!salle || c.mode !== "liste") return String(cot);
  const proches = cotesSalleProches(salle, disc, cot, echelle), app = proches.length > 1 ? proches[1] : proches[0];
  return cotSalleDe(salle, disc, app).split(" / ")[0] || String(cot);
}
// Les cotations à proposer en puces (au plus 4) : [valeur app, libellé salle]
export function cotesProposees(doc, disc, echelle, depuis, choisie) {
  const salle = salleReference(doc, disc), c = cotationDe(salle, disc);
  let l = c.mode === "liste" && salle ? [...new Set(c.liste.filter(x => x.app).sort((a, b) => echelle.indexOf(String(a.app)) - echelle.indexOf(String(b.app))).map(x => String(x.app)))].filter(x => echelle.includes(x))
    : echelle.filter(x => !(disc === "Voie" && /^[3-4]/.test(x)));
  const i0 = choisie && l.includes(String(choisie)) ? l.indexOf(String(choisie)) - 2 : (depuis ? l.findIndex(x => echelle.indexOf(x) > echelle.indexOf(String(depuis))) : 0);
  const debut = Math.max(0, Math.min(l.length - 4, i0)), out = l.slice(debut, debut + 4);
  return { cotes: out.map(x => [x, cotAffichee(doc, disc, x, echelle)]), toutes: l.map(x => [x, cotAffichee(doc, disc, x, echelle)]), salle: salle && c.mode === "liste" ? salle.nom : (salle ? salle.nom : "") };
}

const PROFIL_TXT = { vertical: "vertical", devers: "dévers", dalle: "dalle" };
const PROFIL_COURT = { vertical: "vert.", devers: "dévers", dalle: "dalle" };

// Le jalon d'un bloc construit, tiré de ses feux verts
export function jalonDesFeux(b) {
  const feux = b.feux || [], o = feux.find(f => f.role === "objectif"), j = { bloc: null, voie: null };
  const lire = f => { const cr = f.criteres || [], t = cr.find(c => c.type === "taux"), d = cr.find(c => c.type === "differents"), any = t || d || cr.find(c => c.cot);
    return any ? { disc: any.disc, cot: String(any.cot || ""), profil: any.profil || "", nb: d ? d.min ?? 5 : 0, taux: t ? t.min ?? 70 : 0 } : null; };
  const lo = o && lire(o);
  if (lo && lo.disc === "Bloc") j.bloc = { cot: lo.cot, profil: lo.profil, nb: lo.nb, taux: lo.taux };
  if (lo && lo.disc === "Voie") j.voie = { cot: lo.cot, mode: "consolide" };
  if (!j.voie) { const fv = feux.find(f => f.role !== "garde" && (f.criteres || []).some(c => c.disc === "Voie" && c.cot)); const lv = fv && lire(fv); if (lv) j.voie = { cot: lv.cot, mode: lv.taux ? "consolide" : "moulinette" }; }
  if (!j.bloc && !j.voie && b.plan && b.plan.objectif && b.plan.objectif.cot) j[b.plan.objectif.disc === "Voie" ? "voie" : "bloc"] = b.plan.objectif.disc === "Voie" ? { cot: b.plan.objectif.cot, mode: "consolide" } : { cot: b.plan.objectif.cot, profil: "", nb: 5, taux: 70 };
  return j;
}
// Le jalon final : le grand objectif lui-même
export const jalonDuGrand = g => ({ bloc: g.bloc && g.bloc.cot ? { cot: g.bloc.cot, profil: "", nb: g.bloc.nb || 0, taux: g.bloc.taux || 0, devers: g.bloc.devers || 0 } : null,
  voie: g.voie && g.voie.cot ? { cot: g.voie.cot, mode: g.voie.mode || "moulinette" } : null });

// La liste des jalons : [{ n, nom, titre, construit, blocId, debut, fin, jalon, auto }]
export function jalonsGrand(doc, dateDebut, aujourdhui) {
  const g = doc.grandObjectif; if (!g) return [];
  const fixe = g.jalons || {}, l = [];
  const blocs = (doc.blocs || []).filter(b => b.nb > 0).slice().sort((a, b) => a.debut - b.debut);
  for (const b of blocs) {
    const debut = dateSeance(dateDebut, b.debut, "Lundi"), fin = dateSeance(dateDebut, finBloc(b), "Dimanche");
    if (g.date && debut > g.date) continue;
    l.push({ nom: b.nom, titre: b.titre || "", construit: true, blocId: b.id, b, debut, fin });
  }
  let suivant = l.length ? ajouterJours(l[l.length - 1].fin, 1) : (aujourdhui > dateDebut ? ajouterJours(aujourdhui, -((ecartJours(dateDebut, aujourdhui) % 7 + 7) % 7)) : dateDebut);
  let k = (blocs.length ? Math.max(...blocs.map(b => +(String(b.nom).match(/\d+/) || [0])[0])) : 0) + 1;
  for (let garde = 0; g.date && garde < 20; garde++) {
    const fin = ajouterJours(suivant, NB_SEMAINES_BLOC * 7 - 1); if (fin > g.date) break;
    l.push({ nom: `B${k++}`, titre: "", construit: false, debut: suivant, fin }); suivant = ajouterJours(fin, 1);
  }
  return l.map((x, i) => { const n = i + 1, dernier = i === l.length - 1, f = fixe[n];
    const jalon = f && (f.bloc || f.voie) ? f : x.construit ? jalonDesFeux(x.b) : dernier ? jalonDuGrand(g) : { bloc: null, voie: null };
    return { ...x, n, jalon, auto: !f }; });
}
export const jalonEnCours = (liste, aujourdhui) => liste.find(j => j.debut <= aujourdhui && aujourdhui <= j.fin) || liste.find(j => j.debut > aujourdhui) || null;

// Texte court d'un jalon : « Bloc 5 vertical, 5 blocs, 70 % · voie 5b »
export function texteJalon(doc, data, x, { long = false } = {}) {
  const e = d => (data.echelles || {})[d] || [], p = [], j = x.jalon || x;
  if (j.bloc && j.bloc.cot) { const b = j.bloc, c = cotAffichee(doc, "Bloc", b.cot, e("Bloc"));
    const d = [b.nb ? `${b.nb} blocs${long ? " différents" : ""}` : "", b.taux ? `${b.taux} %` : "", b.devers ? `dont ${b.devers} en dévers` : ""].filter(Boolean).join(", ");
    p.push(long ? `Bloc : ${c}${b.profil ? ` en ${PROFIL_TXT[b.profil]}` : ""}${d ? `, ${d}` : ""}` : `Bloc ${c}${b.profil ? ` ${PROFIL_TXT[b.profil]}` : ""}${d ? `${b.profil ? "," : " :"} ${d}` : ""}`); }
  if (j.voie && j.voie.cot) { const v = j.voie, c = cotAffichee(doc, "Voie", v.cot, e("Voie")), m = v.mode === "consolide" ? `${c} consolidé` : v.mode === "tete" ? `${c} en tête` : `${c} en moulinette`;
    p.push(long ? `Voie : ${v.mode === "consolide" ? `${c} consolidé` : m}` : `voie ${v.mode === "consolide" ? c : m}`); }
  return long ? p : p.join(" · ") || "à définir";
}
// Le titre du grand objectif : « bloc 7 · voie 6b »
export function titreGrand(doc, data) {
  const g = doc.grandObjectif || {}, e = d => (data.echelles || {})[d] || [];
  return [g.bloc && g.bloc.cot ? `bloc ${cotAffichee(doc, "Bloc", g.bloc.cot, e("Bloc"))}` : "", g.voie && g.voie.cot ? `voie ${cotAffichee(doc, "Voie", g.voie.cot, e("Voie"))}` : ""].filter(Boolean).join(" · ");
}
// La ligne de détail : « 5 blocs de 7 différents à 50 % · 6b en moulinette · le 15/09/2027 »
export function detailGrand(doc, data) {
  const g = doc.grandObjectif || {}, e = d => (data.echelles || {})[d] || [], p = [];
  if (g.bloc && g.bloc.cot) { const c = cotAffichee(doc, "Bloc", g.bloc.cot, e("Bloc"));
    p.push(g.bloc.nb ? `${g.bloc.nb} blocs de ${c} différents${g.bloc.taux ? ` à ${g.bloc.taux} %` : ""}` : `bloc ${c}${g.bloc.taux ? ` à ${g.bloc.taux} %` : ""}`); }
  if (g.voie && g.voie.cot) { const c = cotAffichee(doc, "Voie", g.voie.cot, e("Voie")); p.push(g.voie.mode === "consolide" ? `${c} consolidé` : g.voie.mode === "tete" ? `${c} en tête` : `${c} en moulinette`); }
  if (g.date) p.push(`le ${g.date.slice(8, 10)}/${g.date.slice(5, 7)}/${g.date.slice(0, 4)}`);
  return p.join(" · ");
}

// Où en est un jalon : critères mesurés sur les passages depuis le début de son bloc (même calcul que les feux verts)
export function avancementJalon(j, { programme, doc, aujourdhui, dateDebut }) {
  const J = j.jalon || {}, crit = [];
  if (J.bloc && J.bloc.cot) {
    const base = { disc: "Bloc", cot: J.bloc.cot, profil: J.bloc.profil || "" };
    if (J.bloc.taux) crit.push({ cle: "bloc-taux", type: "taux", ...base, min: J.bloc.taux });
    if (J.bloc.nb) crit.push({ cle: "bloc-nb", type: "differents", ...base, min: J.bloc.nb });
    if (J.bloc.devers) crit.push({ cle: "bloc-devers", type: "differents", disc: "Bloc", cot: J.bloc.cot, profil: "devers", min: J.bloc.devers });
    if (!J.bloc.taux && !J.bloc.nb) crit.push({ cle: "bloc-nb", type: "differents", ...base, min: 1 });
  }
  if (J.voie && J.voie.cot) crit.push(J.voie.mode === "consolide" ? { cle: "voie-taux", type: "taux", disc: "Voie", cot: J.voie.cot, min: 70 } : { cle: "voie-une", type: "differents", disc: "Voie", cot: J.voie.cot, min: 1 });
  if (!crit.length) return null;
  const semaine = Math.max(1, semaineDe(dateDebut, j.debut));
  const [f] = feuxBloc({ id: "jalon", debut: semaine, feux: [{ id: "j", criteres: crit.map(({ cle, ...c }) => c) }] }, { programme, doc, aujourdhui, dateDebut });
  const res = crit.map((c, i) => ({ ...c, val: f.criteres[i].val, cible: f.criteres[i].cible, ok: f.criteres[i].ok }));
  const atteint = res.every(c => c.ok), fait = res.reduce((t, c) => t + Math.min(1, c.cible ? c.val / c.cible : 0), 0) / res.length;
  const total = Math.max(1, ecartJours(j.debut, j.fin) + 1), passe = Math.max(0, Math.min(total, ecartJours(j.debut, aujourdhui) + 1)) / total;
  const etat = atteint ? "atteint" : aujourdhui < j.debut ? "à venir" : fait + 0.2 >= passe ? "dans les temps" : "en retard";
  return { criteres: res, atteint, etat, restants: Math.max(0, ecartJours(aujourdhui, j.fin)) };
}
export const PROFIL_COURT_DE = p => PROFIL_COURT[p] || "";
export const finCourte = j => jourMois(j.fin);

// Migration 8 → 9 : l'objectif de saison (une cotation, une discipline) devient le grand objectif
export function grandDepuisAncien(o) {
  if (!o || !(o.texte || o.cot)) return null;
  return { texte: o.texte || "", date: o.date || "", bloc: o.disc === "Bloc" && o.cot ? { cot: String(o.cot), nb: 0, taux: 70, devers: 0 } : null,
    voie: o.disc === "Voie" && o.cot ? { cot: String(o.cot), mode: "consolide", consolider: "" } : null, jalons: {} };
}

// N19 (8.56) : un texte de feu vert ou de jalon dans les cotations de la salle de référence (« Bloc 6A+ consolidé » → « Bloc 5 consolidé » à Verviers)
export function texteCotSalle(doc, data, t) { return texteEnSalle(doc, data, t, { court: true }); }
export const texteCot = (ctx, t) => texteCotSalle(ctx.doc, ctx.data, t);
// 9.01 : le titre d'un bloc (« Le 6A+ en bloc », « Bloc 6B ») dans l'échelle de la salle de référence, comme le reste de l'écran
export function titreEnSalle(doc, data, t) {
  const s = String(t ?? "").replace(/\b([2-9](?:[ABC]\+?|\+)?) en bloc\b/g, (m, cot) => `${cotCourte(doc, data, "Bloc", cot)} en bloc`)
    .replace(/\b([3-9][abc]\+?) en voie\b/g, (m, cot) => `${cotCourte(doc, data, "Voie", cot)} en voie`);
  return texteCotSalle(doc, data, s);
}
export const titreBloc = (ctx, t) => titreEnSalle(ctx.doc, ctx.data, t);
// N19 (8.56) : « Bloc niveau 6A » d'un plan, écrit dans la salle de référence (« Bloc 5 · ≈ 6A+ ») — pour la fiche du bloc
export const niveauEnSalle = (doc, data, t) => texteEnSalle(doc, data, t);
// 8.57 (H55, « harmonise tout ») : une cotation de l'app, partout dans l'échelle de la salle de référence de sa discipline.
//   cotRef  : « 4 · ≈ 5+ » (salle d'abord, l'app pour comparer) ; cotCourte : « 4 » (titres, tuiles, graphiques)
// Une cotation que la salle n'a pas prend la plus proche au-dessus ; une salle sans échelle propre (voie officielle) : la cotation telle quelle.
// exact : pour des comptes (Progrès, Historique), une cotation que la salle n'a pas reste celle de l'app (elle vient d'une autre salle)
export function cotRef(doc, data, disc, cot, { exact = false } = {}) {
  if (!cot) return "";
  const salle = salleReference(doc, disc), c = cotationDe(salle, disc); if (!salle || c.mode !== "liste") return String(cot);
  if (exact) return deuxCot(salle, disc, "", cot);
  const p = cotesSalleProches(salle, disc, cot, (data.echelles || {})[disc] || []); return deuxCot(salle, disc, "", p.length > 1 ? p[1] : p[0]);
}
export const cotCourte = (doc, data, disc, cot, { exact = false } = {}) => { if (!exact) return cotAffichee(doc, disc, cot, (data.echelles || {})[disc] || []);
  const salle = salleReference(doc, disc); return (salle && cotSalleDe(salle, disc, cot).split(" / ")[0]) || String(cot ?? ""); };
// Un texte libre (plan, feux verts, secondaires, consignes) : « Bloc niveau 6A », « bloc 6A+ », « Dévers en 5+ », « Dalle en 5 » → cotations de la salle.
// Seulement après un mot de bloc (jamais « en 5 min ») ; une cotation déjà suivie de « · ≈ » n'est pas reprise.
export const MOTIF_BLOC = /\b((?:[Bb]locs?(?: niveau)?)|(?:[Dd]évers|[Dd]alle|[Tt]oit) en) ([2-9](?:[ABC]\+?|\+)?)(?![\w+]| · ≈)/g;
export const MOTIF_VOIE = /\b([Vv]oies?(?: niveau)?|[Ee]ndurance en|[ÀàAa] vue en) ([3-9][abc]\+?)(?![\w+]| · ≈)/g;
export function texteEnSalle(doc, data, t, { court = false, salles = null, exact = false } = {}) {
  const conv = (disc, cot) => salles ? salles(disc, cot) : court ? cotCourte(doc, data, disc, cot, { exact }) : cotRef(doc, data, disc, cot, { exact });
  return String(t ?? "").replace(MOTIF_BLOC, (m, mot, cot) => `${mot.replace(/ niveau$/, "")} ${conv("Bloc", cot)}`)
    .replace(MOTIF_VOIE, (m, mot, cot) => `${mot.replace(/ niveau$/, "")} ${conv("Voie", cot)}`);
}

// A29 (8.58) : les échelles que le générateur de séances (plan.js) utilise — seulement les cotations que la salle de référence
// a vraiment (pas de « 6A » à Verviers), plus le départ et l'objectif du plan (pour garder leurs rangs). Sans salle à échelle propre : l'échelle de l'app.
export function echellesSalle(doc, E, plan = null) {
  const out = { ...E };
  for (const disc of ["Bloc", "Voie"]) {
    const salle = salleReference(doc, disc), c = cotationDe(salle, disc); if (!salle || c.mode !== "liste" || !(E[disc] || []).length) continue;
    const apps = new Set(c.liste.map(x => String(x.app)).filter(Boolean)), garder = new Set();
    if (plan) { if (plan.depart && plan.depart[disc]) garder.add(String(plan.depart[disc])); if (plan.objectif && plan.objectif.disc === disc && plan.objectif.cot) garder.add(String(plan.objectif.cot));
      for (const x of plan.secondaires || []) if (x.niveau) garder.add(String(x.niveau)); }
    const l = E[disc].filter(x => apps.has(x) || garder.has(x));
    if (l.filter(x => apps.has(x)).length >= 3) out[disc] = l;
  }
  return out;
}
