// echange.js — 8.80 : les fichiers échangés entre un grimpeur et son coach (N18, N25, N27, N29 ; Q67, Q75 à Q78).
// Un seul format, « grimpe-echange » : type « journal » (le grimpeur → son coach) ou « coach » (le coach → un grimpeur) ; « grimpe-salle » pour une salle.
// Rien n'est jamais effacé par une réception. Fonctions pures : la fusion travaille sur une copie et rend aussi ce qu'elle a changé.
import { migrer } from "./store.js";
import { noteeDans, reindexerMesures } from "./journal.js";
import { nouvelId } from "./programme.js";
import { semaineDe, nomJour } from "./dates.js";

export const FORMAT_ECHANGE = 1;
const copie = x => JSON.parse(JSON.stringify(x));

// --- Construire un fichier ---
// doc = le carnet ; programme = son programme effectif (pour décrire les séances notées) ; de = { role, id, prenom } ; pour = { id, prenom }
export function construireEchange(doc, programme, { type, de, pour }) {
  const parId = new Map(programme.map(s => [s.id, s]));
  const seances = Object.entries(doc.seances || {}).filter(([, sa]) => noteeDans(sa) || (sa && sa.motCoach)).map(([id, sa]) => {
    const s = parId.get(id) || sa.prevue || {};
    return { id, date: s.date || (sa.prevue && sa.prevue.date) || "", activite: s.activite || "", phase: s.phase || "", contenu: s.contenu || "", sa: copie(sa) };
  });
  const p = doc.profil || {};
  return { format: "grimpe-echange", formatVersion: FORMAT_ECHANGE, type, envoyeLe: new Date().toISOString(), de, pour,
    carnet: { profil: copie(p), seances, passagesAnciens: copie(doc.passagesAnciens || []), mesures: copie(doc.mesures || {}), debutMesures: doc.debutMesures || null,
      salles: copie(doc.salles || []), exosSuivi: copie(doc.exosSuivi || {}), programmeBase: doc.programmeBase ? copie(doc.programmeBase) : null, programmeId: doc.programmeId || "",
      blocs: copie(doc.blocs || []), ops: copie(doc.ops || []), grandObjectif: doc.grandObjectif ? copie(doc.grandObjectif) : null, exos: copie(doc.exos || []) } };
}
export const construireSalle = (salle, de) => ({ format: "grimpe-salle", formatVersion: FORMAT_ECHANGE, envoyeLe: new Date().toISOString(), de, salle: copie(salle) });
export const nomEchange = (type, prenom, auj) => `Grimpe-${type === "coach" ? "pour" : "journal"}-${(prenom || "grimpeur").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-")}-${auj}.json`;

// --- Lire un fichier reçu : son genre, refus clair s'il n'est pas lisible (N29) ---
export function genreFichier(obj) {
  if (!obj || typeof obj !== "object") throw new Error("Ce fichier n'est pas un fichier de Grimpe.");
  const trop = () => { throw new Error("Ce fichier vient d'une version plus récente de Grimpe : mets l'app à jour."); };
  if (obj.format === "grimpe-echange") { if ((obj.formatVersion || 1) > FORMAT_ECHANGE) trop(); if (!obj.carnet || !["journal", "coach"].includes(obj.type)) throw new Error("Fichier d'échange incomplet."); return obj.type; }
  if (obj.format === "grimpe-salle") { if ((obj.formatVersion || 1) > FORMAT_ECHANGE) trop(); if (!obj.salle || !obj.salle.id) throw new Error("Fichier de salle incomplet."); return "salle"; }
  if (obj.format === "grimpe-programme") return "programme";
  if (obj.format === "grimpe-export") return "sauvegarde";
  throw new Error("Ce fichier n'est pas un fichier de Grimpe.");
}

// --- Passages (Q76) : même identifiant = le même ; sinon, par clé (discipline, cotation, résultat, voie), on garde le plus grand nombre des deux côtés ---
const cleP = t => [t.disc || "", t.cot || "", t.res || "", t.voieId || "", t.date || ""].join("|");
export function fusionnerPassages(locaux = [], entrants = []) {
  const out = [...locaux], ids = new Set(locaux.map(t => t.id).filter(Boolean)), compte = new Map();
  for (const t of locaux) compte.set(cleP(t), (compte.get(cleP(t)) || 0) + 1);
  const vus = new Map(); let ajoutes = 0, deja = 0;
  for (const t of entrants) {
    if (t.id && ids.has(t.id)) { deja++; continue; }
    const k = cleP(t), n = (vus.get(k) || 0) + 1; vus.set(k, n);
    if (n <= (compte.get(k) || 0)) { deja++; continue; }
    out.push(copie(t)); ajoutes++;
  }
  out.sort((a, b) => (a.t || 0) - (b.t || 0));
  return { liste: out, ajoutes, deja };
}

// --- Salles (N25) : par identifiant ; les secteurs et voies qui manquent sont ajoutés, rien n'est remplacé ---
export function fusionnerSalle(locale, entrante) {
  const s = copie(locale); let ajouts = 0;
  for (const k of ["secteurs", "voies", "couleurs"]) { s[k] = s[k] || [];
    for (const x of entrante[k] || []) { const id = x && typeof x === "object" ? x.id : x; if (!s[k].some(y => (y && typeof y === "object" ? y.id : y) === id)) { s[k].push(copie(x)); ajouts++; } } }
  if (!s.cotation && entrante.cotation) s.cotation = copie(entrante.cotation);
  return { salle: s, ajouts };
}
// Une salle de même nom mais d'un autre identifiant : à demander (« même salle ? »)
export const salleDeMemeNom = (salles, salle) => (salles || []).find(s => s.id !== salle.id && (s.nom || "").trim().toLowerCase() === (salle.nom || "").trim().toLowerCase()) || null;
export function recevoirSalle(doc, salle, { dans = null } = {}) {
  const d = copie(doc); d.salles = d.salles || [];
  const cible = dans ? d.salles.find(s => s.id === dans) : d.salles.find(s => s.id === salle.id);
  if (cible) { const r = fusionnerSalle(cible, salle); d.salles = d.salles.map(s => s === cible ? r.salle : s); return { doc: d, nouvelle: false, ajouts: r.ajouts }; }
  d.salles.push(copie(salle)); return { doc: d, nouvelle: true, ajouts: (salle.voies || []).length };
}

// --- Réunir un carnet reçu avec le carnet local ---
// coach = vrai quand le fichier vient du coach (Q77 : ses blocs, son grand objectif et son programme de base l'emportent ; les modifications du plan sont réunies)
// programmeDe(doc) donne le programme effectif d'un carnet (pour retrouver une séance par date et activité) ; debutDe(doc) le début de ses semaines
export function fusionnerCarnet(local, fichier, { programmeDe, debutDe, coach = false, aujourdhui }) {
  const d = migrer(copie(local)), C = copie(fichier.carnet), st = { seances: 0, passages: 0, deja: 0, bilans: 0, mesures: 0, plan: 0, blocs: 0, mots: 0, salles: 0, exos: 0, objectif: false, programme: false };
  // 1. Le plan : programme de base, blocs, grand objectif, modifications
  if (C.programmeBase && (coach || !d.programmeBase) && JSON.stringify(C.programmeBase) !== JSON.stringify(d.programmeBase)) { d.programmeBase = copie(C.programmeBase); d.programmeId = C.programmeId || C.programmeBase.id; d.programmeAImporter = null; st.programme = true; }
  for (const b of C.blocs || []) { const i = (d.blocs || []).findIndex(x => x.id === b.id);
    if (i < 0) { d.blocs = [...(d.blocs || []), copie(b)]; st.blocs++; } else if (coach && JSON.stringify(d.blocs[i]) !== JSON.stringify(b)) { d.blocs[i] = copie(b); st.blocs++; } }
  if (C.grandObjectif && (coach || !d.grandObjectif) && JSON.stringify(C.grandObjectif) !== JSON.stringify(d.grandObjectif)) { d.grandObjectif = copie(C.grandObjectif); st.objectif = true; }
  { const ids = new Set((d.ops || []).map(o => o.id)), nouv = (C.ops || []).filter(o => o.id && !ids.has(o.id));
    if (nouv.length) { d.ops = [...(d.ops || []), ...copie(nouv)].sort((a, b) => tempsId(a.id) - tempsId(b.id)); st.plan = nouv.length; } }
  // 2. Les salles utilisées ; une salle de même nom (autre identifiant) est la même salle : on la complète et les passages suivent
  const salleMap = {};
  for (const s of C.salles || []) { const meme = (d.salles || []).some(x => x.id === s.id) ? null : salleDeMemeNom(d.salles, s); if (meme) salleMap[s.id] = meme.id;
    const r = recevoirSalle(d, s, { dans: meme ? meme.id : null }); if (r.nouvelle || r.ajouts) st.salles++; d.salles = r.doc.salles; }
  const remap = x => { if (x && x.salle && salleMap[x.salle]) x.salle = salleMap[x.salle]; return x; };
  for (const x of C.seances || []) { remap(x.sa || {}); (x.sa && x.sa.tentatives || []).forEach(remap); }
  (C.passagesAnciens || []).forEach(remap);
  // 3. Les séances notées
  const prog = programmeDe(d), parId = new Set(prog.map(s => s.id));
  for (const x of C.seances || []) {
    let id = x.id;
    if (!d.seances[id] && !parId.has(id) && !id.startsWith("a:")) {
      const meme = prog.find(s => s.date === x.date && s.activite === x.activite && !s.archivee && !noteeDans(d.seances[s.id]));
      if (meme) id = meme.id;
      else if (x.date) { const debut = debutDe ? debutDe(d) : x.date, sem = semaineDe(debut, x.date);
        d.ops = [...(d.ops || []), { id: nouvelId("o"), op: "set", cible: id, semaine: sem, jour: nomJour(x.date), activite: x.activite || "Bloc", phase: x.phase || "Séance reçue", contenu: x.contenu || "" }];
        if (sem < 1) d.ops.push({ id: nouvelId("o"), op: "date", cible: id, date: x.date }); }
    }
    const loc = d.seances[id], ent = x.sa || {};
    if (!loc || !noteeDans(loc)) { if (!loc) st.seances++; d.seances[id] = { ...(loc || {}), ...copie(ent) }; st.passages += (ent.tentatives || []).length; if (ent.motCoach && coach) st.mots++; continue; }
    const r = fusionnerPassages(loc.tentatives || [], ent.tentatives || []); loc.tentatives = r.liste; st.passages += r.ajoutes; st.deja += r.deja;
    let complete = false;
    for (const [k, v] of Object.entries(ent)) { if (k === "tentatives" || k === "motCoach") continue;
      if ((loc[k] === undefined || loc[k] === null || loc[k] === "") && v !== undefined && v !== null && v !== "") { loc[k] = copie(v); complete = true; } }
    if (complete) st.bilans++;
    if (ent.motCoach && (coach || !loc.motCoach) && JSON.stringify(ent.motCoach) !== JSON.stringify(loc.motCoach)) { loc.motCoach = copie(ent.motCoach); if (coach) st.mots++; }
  }
  // 8.90 (Q81) : les fiches d'exercice ; celles du coach remplacent leur version
  for (const x of C.exos || []) { const i = (d.exos || []).findIndex(e => e.id === x.id);
    if (i < 0) { d.exos = [...(d.exos || []), copie(x)]; st.exos++; } else if (coach && JSON.stringify(d.exos[i]) !== JSON.stringify(x)) { d.exos[i] = copie(x); st.exos++; } }
  // 4. Grimpe libre, mesures, suivi des exercices
  { const r = fusionnerPassages(d.passagesAnciens || [], C.passagesAnciens || []); d.passagesAnciens = r.liste; st.passages += r.ajoutes; st.deja += r.deja; }
  { const M = reindexerMesures(C.mesures || {}, C.debutMesures, d.debutMesures || C.debutMesures); if (!d.debutMesures && C.debutMesures) d.debutMesures = C.debutMesures;
    for (const [w, m] of Object.entries(M)) { const a = d.mesures[w] || {}, n = { ...m, ...a }; if (JSON.stringify(n) !== JSON.stringify(a)) { d.mesures[w] = n; st.mesures++; } } }
  for (const [nom, s] of Object.entries(C.exosSuivi || {})) { const a = d.exosSuivi[nom]; d.exosSuivi[nom] = { ...(s || {}), ...(a || {}), dates: [...new Set([...((a && a.dates) || []), ...((s && s.dates) || [])])].sort() }; }
  // 5. Côté grimpeur : un profil vide reprend ce que le fichier en dit (jamais l'inverse : le profil appartient au grimpeur)
  if (!coach && C.profil) { d.profil = d.profil || {}; for (const k of ["prenom", "debut", "niveaux", "jours", "partenaire", "duree", "prudence"]) if (!vide(C.profil[k]) && vide(d.profil[k])) d.profil[k] = copie(C.profil[k]); }
  d.echanges = { ...(d.echanges || {}), recu: aujourdhui || new Date().toISOString().slice(0, 10) };
  return { doc: d, stats: st };
}
const vide = v => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.values(v).some(x => !vide(x)));
// Les identifiants « o-<temps en base 36><hasard> » : l'ordre des modifications du plan
export const tempsId = id => { const m = /^[a-z]+-([0-9a-z]{8})/.exec(id || ""); return m ? parseInt(m[1], 36) : 0; };
