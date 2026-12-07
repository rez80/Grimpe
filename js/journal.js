// journal.js — 8.56 (N15, étape 1 du chantier « Journal et entraîneur ») : le journal ne dépend plus du programme.
// Chaque séance notée garde une copie de la séance prévue qu'elle réalisait (`sa.prevue`). Quand le programme change,
// rien n'est effacé : les séances notées d'un ancien programme restent dans le journal (Progrès, Historique, export),
// et le programme effectif les reprend comme des séances « archivées » (bonus, hors des comptes du nouveau programme).
import { semaineDe, nomJour } from "./dates.js";

// Ce qu'on garde d'une séance prévue : de quoi la relire sans le programme
export const instantane = (s, programmeId) => ({ programmeId: programmeId || "", date: s.date, jour: s.jour, semaine: s.semaine, activite: s.activite,
  phase: s.phase || "", contenu: s.contenu || "", ...(s.bloc ? { bloc: s.bloc } : {}), ...(s.role ? { role: s.role } : {}) });

// Une saisie compte dans le journal dès qu'il s'y est passé quelque chose
export const noteeDans = sa => !!(sa && (sa.debut || sa.fin || sa.statut || (sa.tentatives || []).length));

// Met à jour la copie de chaque séance notée du programme en cours. Renvoie le nombre de copies changées.
export function completerJournal(doc, programme, programmeId) {
  if (!doc || !doc.seances || (doc.programmeId && programmeId && doc.programmeId !== programmeId)) return 0;
  const parId = new Map(programme.filter(s => !s.archivee).map(s => [s.id, s])); let n = 0;
  for (const [id, sa] of Object.entries(doc.seances)) {
    const s = parId.get(id); if (!s || !noteeDans(sa)) continue;
    const c = instantane(s, programmeId);
    if (JSON.stringify(sa.prevue || null) !== JSON.stringify(c)) { sa.prevue = c; n++; }
  }
  return n;
}

// Les séances notées qui ne sont plus dans le programme effectif, sous forme de séances (archivées)
export function seancesArchivees(doc, ids, debut) {
  const out = [];
  for (const [id, sa] of Object.entries(doc.seances || {})) {
    if (ids.has(id) || !noteeDans(sa) || !sa.prevue || !sa.prevue.date) continue;
    const p = sa.prevue, date = p.date;
    out.push({ id, semaine: semaineDe(debut, date), jour: nomJour(date), activite: p.activite || "Bloc", phase: p.phase || "Ancien programme", contenu: p.contenu || "",
      date, datePrevue: date, bonus: true, archivee: true, libre: false, modifie: false, programmeOrigine: p.programmeId || "" });
  }
  return out;
}

// Une saisie sans copie (ancienne version, programme déjà changé) : une copie minimale tirée de la saisie elle-même
export function copieMinimale(sa, programmeId) {
  const date = sa.dateReelle || (sa.debut ? new Date(sa.debut).toISOString().slice(0, 10) : sa.fin ? new Date(sa.fin).toISOString().slice(0, 10) : "");
  const t = (sa.tentatives || [])[0];
  return { programmeId: programmeId || "", date, jour: date ? nomJour(date) : "", semaine: 0, activite: (t && t.disc) || "Bloc", phase: "Ancien programme", contenu: "" };
}

// Les mesures sont rangées par semaine du programme : quand le début du programme change, on les range à la même date
export function reindexerMesures(mesures, ancienDebut, nouveauDebut) {
  if (!ancienDebut || !nouveauDebut || ancienDebut === nouveauDebut) return mesures || {};
  const out = {};
  for (const [w, m] of Object.entries(mesures || {})) {
    const lundi = ancienDebut ? new Date(Date.parse(ancienDebut) + (+w - 1) * 7 * 86400000).toISOString().slice(0, 10) : null;
    const nw = lundi ? semaineDe(nouveauDebut, lundi) : +w;
    out[nw] = { ...(out[nw] || {}), ...m };
  }
  return out;
}

// Démarrer un nouveau programme : seul le côté « entraîneur » repart de zéro (modifications du plan, bilans de bloc, feux vus).
// Le journal (séances notées, mesures) est gardé.
export function demarrerNouveauProgramme(doc, { programmeId, ancienProgramme, nouveauDebut }) {
  for (const s of ancienProgramme || []) { const sa = doc.seances[s.id]; if (noteeDans(sa) && !s.archivee && !sa.prevue) sa.prevue = instantane(s, doc.programmeId); }
  for (const sa of Object.values(doc.seances)) if (noteeDans(sa) && !sa.prevue) sa.prevue = copieMinimale(sa, doc.programmeId);
  // Les séances de l'ancien programme changent de clé : une séance du nouveau programme qui aurait le même identifiant ne les reprend pas
  const seances = {};
  for (const [id, sa] of Object.entries(doc.seances)) { if (!noteeDans(sa)) continue; seances[id.startsWith("a:") ? id : `a:${doc.programmeId || "?"}:${id}`] = sa; }
  doc.seances = seances;
  doc.mesures = reindexerMesures(doc.mesures, doc.debutMesures, nouveauDebut);
  doc.debutMesures = nouveauDebut || doc.debutMesures || null;
  doc.ops = []; doc.competences = {}; doc.feuxVus = {};
  doc.programmeId = programmeId;
}

// 8.60 (Q60) : importer un fichier programme. Même programme (même identifiant) : il reprend sa place, les séances notées s'y raccrochent.
// Un autre programme : comme un nouveau programme (le journal est gardé, seul le côté entraîneur repart de zéro).
export function importerProgramme(doc, prog, { ancienProgramme = [] } = {}) {
  const autre = doc.programmeId && doc.programmeId !== prog.id && Object.entries(doc.seances || {}).some(([id, sa]) => !id.startsWith("a:") && noteeDans(sa));
  if (autre) demarrerNouveauProgramme(doc, { programmeId: prog.id, ancienProgramme, nouveauDebut: prog.dateDebut });
  doc.programmeBase = { id: prog.id, titre: prog.titre, dateDebut: prog.dateDebut, modifsAppliquees: prog.modifsAppliquees || [], seances: prog.seances };
  doc.programmeId = prog.id; doc.programmeAImporter = null;
  return autre ? "nouveau" : "repris";
}
