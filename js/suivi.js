// suivi.js — N13 (8.47) : ce que Red a fait de chaque exercice. Fonctions pures (aucun DOM, aucun stockage).
//
// Deux sources :
//   - doc.exosSuivi[nom] = { etat, dates: [] } : ce que Red règle dans la fiche (état choisi, « + Fait aujourd'hui ») ;
//   - les séances guidées : une étape cochée « ✓ Fait » (ou une sous-étape de routine faite) qui cite la fiche compte « fait » ce jour-là (Q1, choix de Red).
//     8.48 (Q5) : en « Noter seulement », seules les étapes cochées à la main comptent (les passages n'y remplissent aucune étape) ;
//     les exercices ajoutés à la liste du jour (« + Autre exercice », sa.extras) comptent une fois cochés.
// L'état affiché : celui choisi par Red ; sans choix (ou « À découvrir ») et au moins une fois fait → « Essayé ». Jamais plus haut tout seul :
// « Réussi » et « Maîtrisé », c'est Red qui décide (l'app propose « Maîtrisé ? » après 5 fois, sans rien changer).

export const ETATS = [["decouvrir", "À découvrir"], ["essaye", "Essayé"], ["reussi", "Réussi"], ["maitrise", "Maîtrisé"]];
export const LIBELLE_ETAT = Object.fromEntries(ETATS);
export const PROPOSER_MAITRISE = 5;

const cle = nom => String(nom || "").trim().toLowerCase();
const avecRonds = e => e.type === "action" && !e.grimpe && e.n > 1;
const nbFait = (sa, e) => Math.max(0, (sa.faites || {})[e.k] || 0);
const nbNotes = (sa, e) => (sa.tentatives || []).filter(t => t.k === e.k).length;
// Q12 (8.48) : les sous-étapes faites d'une routine, dans n'importe quel ordre : sa.sousFaites[k] = [indices] ;
// sans cette liste (séances d'avant la 8.48), les n premières (sa.sous[k] compte dans l'ordre)
export function sousFaitesListe(sa, k, n) { const l = ((sa || {}).sousFaites || {})[k];
  if (Array.isArray(l)) return [...new Set(l)].filter(i => i >= 0 && i < n).sort((a, b) => a - b);
  return Array.from({ length: Math.min(n, ((sa || {}).sous || {})[k] || 0) }, (_, i) => i); }
// Même règle que l'écran de séance (etapeFinie de seance.js)
export const etapeFinie = (sa, e) => { const f = (sa.faites || {})[e.k]; if (f === -1) return false;
  return avecRonds(e) ? nbFait(sa, e) >= e.n : nbFait(sa, e) >= 1 || (!!e.grimpe && nbNotes(sa, e) >= e.n * Math.max(1, e.serie || 1)); };

// Le nom de fiche qu'une ligne cite : son nom (ou l'ancien nom d'une fiche renommée), sinon les « » de son texte
export function fichesCitees(texte, nom, exercices) {
  const par = {}; for (const x of exercices) { par[cle(x.nom)] = x.nom; if (x.base) par[cle(x.base)] = x.nom; }
  const out = new Set(); if (nom && par[cle(nom)]) out.add(par[cle(nom)]);
  for (const m of String(texte || "").matchAll(/«\s*(.+?)\s*»/g)) if (par[cle(m[1])]) out.add(par[cle(m[1])]);
  return [...out];
}

// Les jours où chaque fiche a été faite en séance guidée : { nom: [dates triées] }
// etapesDe(s, sa) : les étapes de la séance (etapesSeance de programme.js, passé en paramètre pour garder ce module pur)
export function faitsEnSeance(programme, doc, data, etapesDe) {
  const out = {}, ajouter = (nom, date) => { const l = out[nom] = out[nom] || []; if (!l.includes(date)) l.push(date); };
  for (const s of programme) {
    const sa = (doc.seances || {})[s.id]; if (!sa || !sa.debut) continue;
    const date = sa.dateReelle || s.date; let etapes; try { etapes = etapesDe(s, sa); } catch { continue; }
    for (const e of etapes) {
      if (e.type === "routine") {
        const sous = data.routines.filter(r => r.routine === e.nom), faites = etapeFinie(sa, e) ? sous.map((_, i) => i) : sousFaitesListe(sa, e.k, sous.length);
        faites.map(i => sous[i]).forEach(r => fichesCitees(r.quoi, r.etape, data.exercices).forEach(nom => ajouter(nom, date)));
      } else if (e.type === "action" && etapeFinie(sa, e)) (e.exos || []).forEach(x => fichesCitees("", x, data.exercices).forEach(nom => ajouter(nom, date)));
    }
    for (const x of sa.extras || []) if (x.fait) fichesCitees("", x.nom, data.exercices).forEach(nom => ajouter(nom, date));
  }
  for (const l of Object.values(out)) l.sort();
  return out;
}

// Le suivi d'une fiche : { etat, libelle, fois, derniere, dates, choisi }
export function suiviExo(nom, doc, faits) {
  const m = (doc.exosSuivi || {})[nom] || {}, dates = [...new Set([...(m.dates || []), ...((faits || {})[nom] || [])])].sort();
  const choisi = m.etat && m.etat !== "decouvrir" ? m.etat : "", etat = choisi || (dates.length ? "essaye" : "decouvrir");
  return { etat, libelle: LIBELLE_ETAT[etat], fois: dates.length, derniere: dates[dates.length - 1] || "", dates, choisi: m.etat || "",
           proposerMaitrise: dates.length >= PROPOSER_MAITRISE && etat !== "maitrise" };
}
// Toutes les fiches d'un coup (Bibliothèque : filtre et compteurs)
export function suiviTous(exercices, doc, faits) { const out = {}; for (const x of exercices) out[x.nom] = suiviExo(x.nom, doc, faits); return out; }
export const compterEtats = suivis => { const n = Object.fromEntries(ETATS.map(([k]) => [k, 0])); for (const s of Object.values(suivis)) n[s.etat]++; return n; };

// Écritures dans le document (appelées dans store.modifier)
export function choisirEtat(doc, nom, etat) { doc.exosSuivi = doc.exosSuivi || {}; const m = doc.exosSuivi[nom] = doc.exosSuivi[nom] || { etat: "", dates: [] }; m.etat = etat; }
export function faitAujourdhui(doc, nom, date) { doc.exosSuivi = doc.exosSuivi || {}; const m = doc.exosSuivi[nom] = doc.exosSuivi[nom] || { etat: "", dates: [] };
  m.dates = m.dates || []; if (!m.dates.includes(date)) m.dates.push(date); m.dates.sort(); }
export function retirerJour(doc, nom, date) { const m = (doc.exosSuivi || {})[nom]; if (m && m.dates) m.dates = m.dates.filter(d => d !== date); }
