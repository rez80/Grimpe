// carnets.js — 8.70 (Q70 à Q74) : plusieurs carnets sur un téléphone (un par grimpeur), le mode coach et la séance de groupe.
// Un carnet = le document d'un grimpeur (store.js). L'annuaire dit qui est sur ce téléphone. Fonctions pures, sauf les deux qui lisent un stockage.
import { migrer } from "./store.js";
import { nouvelId } from "./programme.js";
import { semaineDe, nomJour } from "./dates.js";

// Couleurs des grimpeurs : celles de l'app (jamais le rouge, réservé à ✗ et à la douleur) ; turquoise, bleu, orange et vert un ton plus foncés (9.0 : 4,5:1 pour l'initiale)
// pour que l'initiale blanche passe 3:1
export const COULEURS = ["#137575", "#2A73AD", "#7A5BB5", "#9A5518", "#4F7A26", "#C2457A", "#8A3E7A", "#7E5612"];
const ANCIENNES = { "#168A8A": "#137575", "#2F80C0": "#2A73AD", "#B5651D": "#9A5518", "#5E8F2E": "#4F7A26" };      // 8.70–8.90 → 9.0
export const initiale = p => ((p || "").trim()[0] || "?").toUpperCase();

export const annuaireVide = (doc = null) => ({ version: 1, role: "grimpeur", grimpeAussi: true, actif: "c1", groupe: null,
  carnets: [{ id: "c1", cle: "doc", prenom: (doc && doc.profil && doc.profil.prenom) || "", couleur: COULEURS[0] }] });
export function lireAnnuaire(brut, doc) {
  if (!brut || !Array.isArray(brut.carnets) || !brut.carnets.length) return annuaireVide(doc);
  const a = { ...annuaireVide(), ...brut, carnets: brut.carnets.map(c => ({ ...c, couleur: ANCIENNES[c.couleur] || c.couleur })) };
  if (!a.carnets.some(c => c.id === a.actif)) a.actif = a.carnets[0].id;
  return a;
}
export const carnetDe = (a, id) => a.carnets.find(c => c.id === id) || null;
export const carnetActif = a => carnetDe(a, a.actif) || a.carnets[0];
export const estCoach = a => !!a && a.role === "coach";
export const couleurLibre = a => COULEURS.find(c => !a.carnets.some(x => x.couleur === c)) || COULEURS[a.carnets.length % COULEURS.length];
// Le carnet propre du coach (Q72 : « Je grimpe aussi ») est marqué moi ; un coach qui ne grimpe pas n'en a pas
export const nomAffiche = (a, c) => `${c.prenom || "Sans prénom"}${a.role === "coach" && c.moi ? " (moi)" : ""}`;

// Un nouveau grimpeur : sa clé de stockage, sa couleur
export function ajouterCarnet(a, prenom) {
  const id = nouvelId("c"), c = { id, cle: `doc-${id}`, prenom: (prenom || "").trim(), couleur: couleurLibre(a) };
  return { annuaire: { ...a, carnets: [...a.carnets, c] }, carnet: c };
}
// Un carnet tout neuf (pas de prénom, rien de noté) peut servir au premier grimpeur d'un coach qui ne grimpe pas
export const carnetVierge = doc => !!doc && !(doc.profil && doc.profil.prenom) && !Object.keys(doc.seances || {}).length && !(doc.passagesAnciens || []).length;

// --- Sauvegarde (Q71) : le fichier contient tous les carnets ---
// base = l'export habituel du carnet ouvert (doc, programme, bilan : grimpe.py s'en sert toujours) ; autres = [{ id, doc }]
export function exportTous(base, a, autres) {
  if (!a || (a.carnets.length < 2 && !(a.modeles || []).length)) return base;          // 8.90 : les modèles de bloc voyagent avec la sauvegarde
  return { ...base, annuaire: { ...a, groupe: null }, carnetActif: a.actif, carnets: autres.map(({ id, doc }) => ({ id, doc })) };
}
// À la restauration : null pour une sauvegarde d'un seul carnet (on remplace le carnet ouvert, comme avant)
export function carnetsDuFichier(obj) {
  if (!obj || !obj.annuaire || !Array.isArray(obj.carnets)) return null;
  const a = lireAnnuaire(obj.annuaire), actif = obj.carnetActif || a.actif, docs = { [actif]: obj.doc };
  for (const c of obj.carnets) if (c && c.id && c.doc) docs[c.id] = c.doc;
  a.actif = actif;
  return { annuaire: { ...a, carnets: a.carnets.filter(c => docs[c.id]) }, docs };
}

// --- Lire et modifier un carnet qui n'est pas ouvert ---
export async function lireCarnet(st, c) { const d = await st.get(c.cle); return d ? migrer(d) : null; }
export async function ecrireCarnet(st, c, doc) { await st.put(c.cle, doc); }

// --- Séance de groupe (Q65, Q73) ---
// La séance du jour d'un grimpeur : sa séance prévue aujourd'hui pour cette activité (pas finie), sinon une séance créée « Séance de groupe ».
// La salle du coach est recopiée dans son carnet (même identifiant : pas de doublon quand les fichiers seront échangés, 8.8x).
// Modifie doc ; renvoie l'identifiant de la séance.
export function preparerSeanceGroupe(doc, programme, { date, activite, salle, debut, quand }) {
  if (salle && !(doc.salles || []).some(s => s.id === salle.id)) doc.salles = [...(doc.salles || []), JSON.parse(JSON.stringify(salle))];
  const prevue = programme.find(s => s.date === date && s.activite === activite && !s.archivee && !((doc.seances[s.id] || {}).fin));
  let id = prevue && prevue.id;
  if (!id) {
    id = nouvelId("l"); const sem = semaineDe(debut, date);
    doc.ops = [...(doc.ops || []), { id: nouvelId("o"), op: "set", cible: id, semaine: sem, jour: nomJour(date), activite, phase: "Séance de groupe", contenu: "" }];
    if (sem < 1) doc.ops.push({ id: nouvelId("o"), op: "date", cible: id, date });
  }
  const sa = doc.seances[id] = doc.seances[id] || {};
  if (!prevue) sa.creeGroupe = true;
  if (!sa.debut) sa.debut = quand;
  sa.mode = "noter"; sa.groupe = true; if (salle) sa.salle = salle.id;
  return id;
}
// Le nombre de passages notés dans une séance
export const nbPassages = (doc, id) => ((doc.seances[id] || {}).tentatives || []).length;

// --- Tableau de bord du coach (N26) : une ligne par grimpeur ---
export function resumeCarnet(doc, programme, aujourdhui) {
  const faites = programme.map(s => ({ s, sa: doc.seances[s.id] })).filter(x => x.sa && (x.sa.fin || x.sa.debut) && x.s.date <= aujourdhui).sort((a, b) => a.s.date < b.s.date ? 1 : -1);
  const d = faites[0], derniere = d ? { date: d.s.date, activite: d.s.activite, passages: (d.sa.tentatives || []).length } : null;
  let douleur = null;
  for (const { s, sa } of faites) { const n = sa.douleur && +sa.douleur.apres; if (n >= 4 && (!douleur || s.date > douleur.date) && ecart(s.date, aujourdhui) <= 14) douleur = { niveau: n, zone: sa.douleur.zone || "", date: s.date }; }
  return { derniere, douleur };
}
const ecart = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
// Fin du groupe pour un grimpeur qui n'est pas ouvert : sa séance est close ; sans passage, elle n'a pas eu lieu (la séance créée pour le groupe disparaît)
export function finirSeanceGroupe(doc, id, quand) {
  const sa = doc.seances[id]; if (!sa || sa.fin) return;
  if ((sa.tentatives || []).length) { sa.fin = quand; return; }
  delete doc.seances[id];
  if (sa.creeGroupe) doc.ops = [...(doc.ops || []), { id: nouvelId("o"), op: "del", cible: id }];
}
