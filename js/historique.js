// historique.js — 8.47 : le suivi sur des mois et une année (onglet Historique de Progrès). Fonctions pures.
//
// Entrée commune : { data, doc, programme, aujourdhui }. Les passages viennent de analyse.tentatives (mêmes règles que le reste de Progrès).
// Tout est rangé par MOIS CIVIL (« 2026-11 ») ; l'année est une fenêtre de 12 mois qui finit sur un mois donné.

import { tentatives, avecEssaisDeclares, niveauxConsolides, reussi, rang, baseCot, dureeMinutes, signalements, DEVERS } from "./analyse.js";
import { ajouterJours, semaineDe, dateSeance } from "./dates.js";
import { finBloc } from "./blocs.js";

export const NOMS_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const COURTS_MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const moisDe = iso => String(iso || "").slice(0, 7);
export const decalerMois = (m, n) => { const t = +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1) + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, "0")}`; };
export const debutMois = m => `${m}-01`;
export const finMois = m => ajouterJours(debutMois(decalerMois(m, 1)), -1);
export const libelleMois = m => { const n = NOMS_MOIS[+m.slice(5, 7) - 1]; return `${n.charAt(0).toUpperCase()}${n.slice(1)} ${m.slice(0, 4)}`; };
export const libelleCourt = m => `${COURTS_MOIS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
export const moisEntre = (a, b) => { const out = []; for (let m = a; m <= b; m = decalerMois(m, 1)) out.push(m); return out; };
const dans = (d, du, au) => !!d && d >= du && d <= au;
const ESCALADE = ["Voie", "Bloc", "Escalade extérieur"];

// Groupes d'inclinaison (N12) : la dalle et le vertical ensemble ; les dévers marqués et le surplomb ensemble
export const GROUPES_INCLINAISON = ["Vertical", "Léger dévers", "Dévers", "Toit"];
export const groupeInclinaison = p => p === "Toit" ? "Toit" : p === "Léger dévers" ? "Léger dévers" : DEVERS.includes(p) ? "Dévers" : "Vertical";

// La date d'une séance faite, et les séances faites dans une période
const dateSa = (s, sa) => sa.dateReelle || s.date;
const faites = (programme, doc, du, au) => programme.map(s => [s, (doc.seances || {})[s.id]]).filter(([s, sa]) => sa && sa.fin && dans(dateSa(s, sa), du, au));

// --- Les chiffres d'une période (N7) ---
export function chiffresPeriode({ doc, programme, aujourdhui }, ts, du, au) {
  const f = faites(programme, doc, du, au), parActivite = {};
  let minutes = 0; for (const [s, sa] of f) { const m = dureeMinutes(sa) || 0; if (ESCALADE.includes(s.activite)) minutes += m; parActivite[s.activite] = (parActivite[s.activite] || 0) + m; }
  const borne = au < aujourdhui ? au : aujourdhui, prevues = programme.filter(s => !s.bonus && dans(s.date, du, borne)).length;
  const l = ts.filter(t => dans(t.date, du, au)), ok = l.filter(reussi).length;
  return { seances: f.length, prevues, minutes, parActivite, essais: l.length, reussis: ok, taux: l.length ? ok / l.length : null };
}
export const vide = c => !c.seances && !c.essais;

// --- La pyramide (N4) : réussis / essais par cotation, la plus haute en haut ---
export function pyramide(ts, echelles, disc, du, au) {
  const par = {};
  for (const t of ts) { if (t.disc !== disc || !t.cot || !dans(t.date, du, au)) continue;
    const c = disc === "Bloc" ? String(t.cot) : baseCot(t.cot); if (rang(echelles, disc, c) < 0) continue;
    const x = par[c] = par[c] || { cot: c, essais: 0, reussis: 0 }; x.essais++; if (reussi(t)) x.reussis++; }
  return Object.values(par).sort((a, b) => rang(echelles, disc, b.cot) - rang(echelles, disc, a.cot));
}

// --- Le niveau consolidé (vertical) à une date, par discipline ---
export function niveauA(tsCalc, echelles, params, date) {
  const c = niveauxConsolides(tsCalc.filter(t => !t.date || t.date <= date), echelles, params);
  return { Voie: c["Voie-Vertical"].niveau, Bloc: c["Bloc-Vertical"].niveau, "Voie-Dévers": c["Voie-Dévers"].niveau, "Bloc-Dévers": c["Bloc-Dévers"].niveau };
}

// --- Les jalons (N5) : calculés tout seuls, du plus récent au plus ancien ---
//   meilleure cotation réussie (une par jour et par discipline), premier dévers réussi, niveau consolidé qui monte (fin de semaine)
export function jalons({ data, doc, aujourdhui }, ts, tsCalc) {
  const ech = data.echelles, params = { ...data.params, ...((doc.reglages || {}).params || {}) }, dateDebut = (doc.reglages || {}).dateDebut || data.dateDebut, out = [];
  const meilleur = { Voie: -1, Bloc: -1 }, devers = { Voie: false, Bloc: false };
  // Les passages sans date (hors séance) servent de point de départ : ils ne font pas de jalon
  for (const t of ts.filter(t => !t.date && reussi(t) && t.cot)) meilleur[t.disc] = Math.max(meilleur[t.disc] ?? -1, rang(ech, t.disc, t.cot));
  const dates = ts.filter(t => t.date && reussi(t) && t.cot).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.t || 0) - (b.t || 0));
  const parJour = {}; for (const t of dates) (parJour[t.date] = parJour[t.date] || []).push(t);
  for (const [date, l] of Object.entries(parJour)) for (const disc of ["Voie", "Bloc"]) {
    const d = l.filter(t => t.disc === disc); if (!d.length) continue;
    const haut = d.reduce((a, t) => rang(ech, disc, t.cot) > rang(ech, disc, a.cot) ? t : a, d[0]);
    if (rang(ech, disc, haut.cot) > (meilleur[disc] ?? -1)) { meilleur[disc] = rang(ech, disc, haut.cot);
      out.push({ date, disc, type: "cote", texte: disc === "Bloc" ? `Premier bloc ${haut.cot} réussi` : `Première voie en ${haut.cot}` }); }
    const dv = d.filter(t => DEVERS.includes(t.profil));
    if (dv.length && !devers[disc]) { devers[disc] = true; const x = dv.reduce((a, t) => rang(ech, disc, t.cot) > rang(ech, disc, a.cot) ? t : a, dv[0]);
      out.push({ date, disc, type: "devers", texte: `Premier${disc === "Bloc" ? " bloc réussi" : "e voie réussie"} en dévers (${disc === "Bloc" ? "bloc" : "voie"} ${x.cot})` }); }
  }
  // Niveau consolidé : semaine par semaine depuis la première semaine avec des passages datés
  const td = tsCalc.filter(t => t.date).map(t => t.date).sort();
  if (td.length && dateDebut) {
    const w0 = semaineDe(dateDebut, td[0]), w1 = semaineDe(dateDebut, aujourdhui), avant = {};
    for (let w = w0; w <= w1; w++) {
      const fin = ajouterJours(dateSeance(dateDebut, w, "Lundi"), 6), quand = fin > aujourdhui ? aujourdhui : fin, n = niveauA(tsCalc, ech, params, quand);
      for (const [k, cot] of Object.entries(n)) { if (!cot) continue; const disc = k.startsWith("Voie") ? "Voie" : "Bloc";
        if (!avant[k] || rang(ech, disc, cot) > rang(ech, disc, avant[k])) { avant[k] = cot;
          out.push({ date: quand, disc, type: "niveau", texte: `${disc === "Bloc" ? "Bloc" : "Voie"} ${cot} consolidé ${k.endsWith("Dévers") ? "en dévers" : "en vertical"}` }); } }
    }
  }
  return out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
}

// --- Le journal (N11) : les notes des séances de la période ---
export const journal = ({ doc, programme }, du, au) => programme.map(s => [s, (doc.seances || {})[s.id]]).filter(([s, sa]) => sa && String(sa.notes || "").trim() && dans(dateSa(s, sa), du, au))
  .map(([s, sa]) => ({ date: dateSa(s, sa), activite: s.activite, texte: String(sa.notes).trim(), seanceId: s.id })).sort((a, b) => a.date < b.date ? 1 : -1);

// --- Les exercices de la période (N13) : faits, et faits pour la première fois ---
export function exercicesPeriode(suivis, du, au) {
  const faits = [], nouveaux = [];
  for (const [nom, s] of Object.entries(suivis)) { const l = s.dates.filter(d => dans(d, du, au)); if (!l.length) continue; faits.push(nom); if (s.dates[0] >= du) nouveaux.push(nom); }
  return { faits: faits.sort(), nouveaux: nouveaux.sort() };
}

// =====================================================================
// L'année : 12 mois qui finissent sur « dernier »
// =====================================================================
export function annee(E, ts, tsCalc, dernier) {
  const { data, doc, programme, aujourdhui } = E, ech = data.echelles, params = { ...data.params, ...((doc.reglages || {}).params || {}) };
  const premier = decalerMois(dernier, -11), du = debutMois(premier), au = finMois(dernier), mois = moisEntre(premier, dernier);
  const ici = chiffresPeriode(E, ts, du, au), avant = chiffresPeriode(E, ts, debutMois(decalerMois(premier, -12)), ajouterJours(du, -1));
  const debutNiv = niveauA(tsCalc, ech, params, ajouterJours(du, -1)), finNiv = niveauA(tsCalc, ech, params, au < aujourdhui ? au : aujourdhui);
  // N3 : niveau consolidé en fin de mois, et la meilleure réussite du mois ; pas de point avant les premiers passages ni dans le futur
  const premiers = tsCalc.filter(t => t.date).map(t => t.date).sort()[0] || "9999";
  const courbe = mois.map(m => { const f = finMois(m), fin = f < aujourdhui ? f : aujourdhui, futur = debutMois(m) > aujourdhui, tot = fin < premiers;
    const n = futur || tot ? null : niveauA(tsCalc, ech, params, fin), meil = {};
    for (const disc of ["Voie", "Bloc"]) { const l = ts.filter(t => t.disc === disc && reussi(t) && t.cot && dans(t.date, debutMois(m), f)); meil[disc] = l.length ? l.reduce((a, t) => rang(ech, disc, t.cot) > rang(ech, disc, a) ? t.cot : a, l[0].cot) : ""; }
    return { mois: m, Voie: n && n.Voie, Bloc: n && n.Bloc, meilleure: meil }; });
  // Fonds : les blocs construits, les mois sans rien (pause), les douleurs ≥ 4
  const dateDebut = (doc.reglages || {}).dateDebut || data.dateDebut;
  const blocs = dateDebut ? (doc.blocs || []).map(b => ({ nom: b.nom, du: dateSeance(dateDebut, b.debut, "Lundi"), au: ajouterJours(dateSeance(dateDebut, finBloc(b), "Lundi"), 6) })).filter(b => b.au >= du && b.du <= au) : [];
  const actifs = new Set(); for (const [s, sa] of faites(programme, doc, du, au)) actifs.add(moisDe(dateSa(s, sa))); for (const t of ts) if (dans(t.date, du, au)) actifs.add(moisDe(t.date));
  const premierActif = [...actifs].sort()[0], pauses = mois.filter(m => premierActif && m > premierActif && finMois(m) <= aujourdhui && !actifs.has(m));
  const sig = signalements(programme, doc).filter(x => dans(x.date, du, au)), zones = {};
  for (const x of sig) { const z = zones[x.zone] = zones[x.zone] || {}; const m = moisDe(x.date); z[m] = Math.max(z[m] || 0, x.niveau); }
  // N6 : le calendrier, l'activité de chaque jour (séance faite ; sinon des passages hors séance : leur discipline)
  const jours = {};
  for (const [s, sa] of faites(programme, doc, du, au)) { const d = dateSa(s, sa); if (!jours[d] || ESCALADE.includes(s.activite)) jours[d] = s.activite; }
  for (const t of ts) if (dans(t.date, du, au) && !jours[t.date]) jours[t.date] = t.disc;
  const parMois = {}; for (const d of Object.keys(jours)) parMois[moisDe(d)] = (parMois[moisDe(d)] || 0) + 1;
  // N12 : réussite par inclinaison et par trimestre (3 mois chacun), par discipline
  const trimestres = [0, 1, 2, 3].map(i => [debutMois(mois[i * 3]), finMois(mois[i * 3 + 2])]), inclinaison = {};
  for (const disc of ["Bloc", "Voie"]) inclinaison[disc] = GROUPES_INCLINAISON.map(g => ({ groupe: g, vals: trimestres.map(([a, b]) => {
    const l = ts.filter(t => t.disc === disc && groupeInclinaison(t.profil) === g && dans(t.date, a, b)); return l.length ? { essais: l.length, taux: l.filter(reussi).length / l.length } : null; }) }))
    .filter(r => r.vals.some(Boolean));
  // N8 : les mesures de la fenêtre, dans l'ordre des semaines
  const mesures = {};
  if (dateDebut) for (const [w, m] of Object.entries(doc.mesures || {}).sort((a, b) => +a[0] - +b[0])) { const d = dateSeance(dateDebut, +w, "Lundi"); if (!dans(d, du, au)) continue;
    for (const [k, v] of Object.entries(m || {})) if (k !== "notes" && v !== "" && v != null && !isNaN(+v)) (mesures[k] = mesures[k] || []).push({ semaine: +w, valeur: +v }); }
  return { premier, dernier, mois, ici, avant, debutNiv, finNiv, courbe, blocs, pauses, douleurs: zones, jours, parMois, trimestres, inclinaison, mesures };
}

// Les passages, une fois, pour tout l'onglet
export function passages(E) { const ts = tentatives(E.programme, E.doc); return { ts, tsCalc: avecEssaisDeclares(ts) }; }

// --- N10 : l'objectif de saison et où il en est (réussite sur la cotation visée, 8 dernières semaines) ---
export function avancementObjectif(objectif, ts, data, aujourdhui) {
  if (!objectif || !objectif.disc || !objectif.cot) return null;
  const depuis = ajouterJours(aujourdhui, -7 * ((data.params || {}).faible_semaines ?? 8)), disc = objectif.disc, cot = String(objectif.cot);
  const l = ts.filter(t => t.disc === disc && t.cot && (disc === "Bloc" ? String(t.cot) === cot : baseCot(t.cot) === baseCot(cot)) && (!t.date || t.date >= depuis));
  const cible = (data.params || {}).consolide_taux ?? 0.7, essaisMin = (data.params || {}).consolide_essais ?? 5, taux = l.length ? l.filter(reussi).length / l.length : 0;
  return { essais: l.length, taux, cible, atteint: l.length >= essaisMin && taux >= cible };
}
