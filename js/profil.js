// profil.js — 8.60 (N23, Q64) : le profil du grimpeur d'un carnet, et ce que l'assistant en tire. Fonctions pures.
// Un document = le carnet d'un grimpeur (son profil, son journal, ses programmes) ; le coach en aura plusieurs (étape 3).
import { JOURS, lundiDe } from "./dates.js";

export const PRUDENCES = [["debutant", "Débutant prudent"], ["intermediaire", "Habitué"]];
export const profilVide = (x = {}) => ({ id: `g-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`, prenom: "", debut: "", niveaux: { Voie: "", Bloc: "" },
  jours: [], partenaire: [], duree: 90, salles: [], prudence: "debutant", ...x });

// La date de départ des semaines : le programme importé, sinon le début du carnet, sinon le lundi d'aujourd'hui
export const debutDe = (doc, aujourdhui) => (doc.reglages && doc.reglages.dateDebut) || (doc.programmeBase && doc.programmeBase.dateDebut) || doc.debutJournal || (doc.profil && doc.profil.debut) || lundiDe(aujourdhui);

// La semaine proposée par l'assistant, à partir des jours où le grimpeur peut grimper (profil) :
// jours avec partenaire → voie ; parmi les autres, une seule séance dure (le premier, s'il y en a au moins deux), les autres en volume ; le reste repos
export function semaineDuProfil(p) {
  const dispo = JOURS.filter(j => (p.jours || []).includes(j)); if (!dispo.length) return null;
  const out = Object.fromEntries(JOURS.map(j => [j, "repos"])), voie = dispo.filter(j => (p.partenaire || []).includes(j));
  for (const j of voie) out[j] = "voie";
  const reste = dispo.filter(j => !voie.includes(j));
  reste.forEach((j, i) => { out[j] = i === 0 && reste.length + voie.length >= 2 ? "dure" : "volume"; });
  return out;
}
// Le niveau de départ : le niveau consolidé s'il existe, sinon celui du profil, sinon le bas de l'échelle utile
export const departDe = (p, consolides, echelles) => ({
  Voie: consolides.Voie || (p && p.niveaux && p.niveaux.Voie) || (echelles.Voie || []).find(c => c === "5a") || (echelles.Voie || [])[0] || "",
  Bloc: consolides.Bloc || (p && p.niveaux && p.niveaux.Bloc) || (echelles.Bloc || []).find(c => c === "4") || (echelles.Bloc || [])[0] || "" });

// --- Importer un fichier programme (grimpe.py, un coach) ---
export function verifierProgramme(obj) {
  if (!obj || obj.format !== "grimpe-programme" || !Array.isArray(obj.seances) || !obj.id || !obj.dateDebut) throw new Error("Ce fichier n'est pas un programme de Grimpe.");
  if ((obj.formatVersion || 1) > 1) throw new Error("Ce programme vient d'une version plus récente de Grimpe : mets l'app à jour.");
  return { id: String(obj.id), titre: obj.titre || `Programme du ${obj.dateDebut}`, dateDebut: obj.dateDebut, modifsAppliquees: obj.modifsAppliquees || [], seances: obj.seances, genereLe: obj.genereLe || "" };
}
