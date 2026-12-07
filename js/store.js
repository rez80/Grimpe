// store.js — un seul document, versionné, avec migrations numérotées et annulation.
//
// Le document est la seule chose stockée. La sauvegarde, l'export, l'import, l'annulation
// et les migrations portent tous sur cet objet unique. Stockage : IndexedDB ; localStorage
// en secours si IndexedDB est indisponible (navigation privée, vieux navigateur).
//
//   const store = await ouvrirStore();                 charge (ou crée) le document
//   store.doc                                          lecture
//   store.modifier("libellé", doc => { ... })          modification + sauvegarde + instantané pour « Annuler »
//   store.modifier("libellé", fn, { annulable: false })  idem sans instantané (gestes techniques : pause, export…)
//   store.annuler()                                    revient à l'instantané précédent (vrai si fait)
//   store.remplacer(doc)                               import d'une sauvegarde (migrée au passage) ; garde une copie de l'ancien document
//   store.restaurationAnnulable / annulerRestauration()  revenir au document d'avant la dernière restauration (A2)
//   store.abonner(fn)                                  fn(doc, libellé) après chaque changement

import { grandDepuisAncien } from "./objectif.js";
import { profilVide } from "./profil.js";
export const VERSION_DOC = 10;

export const documentVide = () => ({
  version: VERSION_DOC,
  programmeId: null,                 // identifiant du programme (data.js) auquel les saisies appartiennent
  reglages: { dateDebut: "", repos: { Voie: 300, Bloc: 180, Maison: 90, Course: 0 }, son: true, reposAuto: false, salleParDefaut: {}, ecranAllume: true, grand: false,
              raccourciRepos: "",            // nom d'un Raccourci iOS qui lance le minuteur natif (facultatif)
              sync: { owner: "", repo: "", chemin: "grimpe/grimpe.json", auto: true },   // dépôt GitHub privé ; le jeton n'est PAS dans le document
              params: {} },
  seances: {},                       // id → saisie (voir LISEZMOI « Le document »)
  ops: [],                           // modifications du programme faites dans l'app
  blocs: [], exos: [],                         // blocs construits dans l'app (assistant) : leurs séances, leur objectif, leurs feux verts
  mesures: {},                       // semaine → mesures
  competences: {},                   // bloc → bilan
  salles: [],                        // { id, nom, type, couleurs: [], cotation: { Voie: { mode, liste }, Bloc: {...} }, secteurs: [ { id, nom, profil } ],
                                     //   voies: [ { id, disc, cot, cotSalle, couleur, nom, profil, secteurId, ordre, statut, ouverte, demontee } ] }
  passagesAnciens: [],               // tentatives faites sans l'app : { id, date, disc, cot, profil, res, couleur, nom, salle }
  feuxVus: {},                       // feu vert → date à laquelle la carte « feu vert ! » a été vue
  favoris: [],
  grandObjectif: null,               // 8.56 (N20) : { texte, date, bloc: { cot, nb, taux, devers }, voie: { cot, mode, consolider }, jalons: { n: { bloc, voie } } } (objectif.js)
  debutMesures: null,                // 8.56 (N15) : la date de début à laquelle se rapportent les semaines de doc.mesures
  // 8.60 (N16, N23, N28, Q60, Q64) : le carnet d'un grimpeur — son profil, son programme importé (plus rien dans data.js), le premier lancement
  profil: null,                      // { id, prenom, debut, niveaux: { Voie, Bloc }, jours: [], partenaire: [], duree, salles: [], prudence }
  programmeBase: null,               // { id, titre, dateDebut, modifsAppliquees, seances } : un fichier programme importé (grimpe.py, un coach)
  programmeAImporter: null,          // l'identifiant du programme d'avant la 8.60, tant que son fichier n'est pas importé
  debutJournal: null,                // la date de départ des semaines quand il n'y a pas de programme
  accueilFait: false,                // le premier lancement est fait (ou passé)
  exosSuivi: {},                     // 8.47 (N13) : nom d'exercice → { etat, dates: [] } (ce que Red règle dans la fiche)
  dernierExport: null, derniereSync: null,
});

// Migrations : de la version n à n+1. Ajouter une entrée à chaque changement de schéma, ne jamais en retirer.
export const MIGRATIONS = {
  // 1 → 2 : plus de comptabilité d'étapes ni de modes de suivi ; salles avec façon de coter et secteurs
  1: doc => {
    for (const sa of Object.values(doc.seances)) { if (sa.focus) sa.curseur = sa.focus; delete sa.focus; delete sa.etapes; delete sa.mode; }
    delete doc.reglages.modes;
    for (const s of doc.salles || []) { s.cotation = s.cotation || { Voie: { mode: "standard", liste: [] }, Bloc: { mode: "standard", liste: [] } }; s.secteurs = s.secteurs || [];
      (s.voies || []).forEach((v, i) => { v.secteurId = v.secteurId || null; v.ordre = v.ordre ?? i; if (v.secteur && !v.secteurId) { let sec = s.secteurs.find(x => x.nom === v.secteur); if (!sec) { sec = { id: "sec-" + i, nom: v.secteur, profil: "" }; s.secteurs.push(sec); } v.secteurId = sec.id; } delete v.secteur; }); }
    doc.feuxVus = doc.feuxVus || {};
  },
  // 2 → 3 : les niveaux d'une salle sont du texte (« 6 », pas 6) ; on retrouve l'équivalent perdu dans la cotation de l'app
  // 3 → 4 : les blocs construits dans l'app (assistant « Construire un bloc »)
  3: doc => { doc.blocs = doc.blocs || []; },
  4: doc => { doc.exos = doc.exos || []; },
  // 7 → 8 (8.47) : objectif de saison et suivi des exercices
  7: doc => { if (doc.objectif === undefined) doc.objectif = null; doc.exosSuivi = doc.exosSuivi || {}; },
  // 8 → 9 (8.56) : l'objectif de saison devient le grand objectif (N20) ; le journal garde une copie des séances prévues (N15, complétée au démarrage)
  // 9 → 10 (8.60) : le programme n'est plus dans data.js (Q60) ; un profil (Q64 : le carnet d'un grimpeur) ; un document déjà utilisé saute le premier lancement
  9: doc => { const utilise = Object.keys(doc.seances || {}).length || (doc.salles || []).length || (doc.passagesAnciens || []).length;
    const debut = doc.reglages.dateDebut || (/^\d{4}-\d{2}-\d{2}$/.test(doc.programmeId || "") ? doc.programmeId : "") || doc.debutMesures || "";
    if (!doc.profil) doc.profil = profilVide();          // 9.0 (V3) : « Début de l'escalade » reste au grimpeur ; la date du programme va dans debutJournal
    if (doc.programmeId && !doc.programmeBase && Object.keys(doc.seances || {}).some(k => !k.startsWith("a:"))) doc.programmeAImporter = doc.programmeId;
    if (!doc.debutJournal) doc.debutJournal = debut || null;
    if (utilise) doc.accueilFait = true; },
  8: doc => { if (!doc.grandObjectif) doc.grandObjectif = grandDepuisAncien(doc.objectif); delete doc.objectif; if (doc.debutMesures === undefined) doc.debutMesures = null; },
  // 8.20 : un exercice ajouté aux séances voie était aussi recopié avant « ## Voie » ; ces blocs sont régénérés au démarrage (app.js)
  6: doc => { for (const b of doc.blocs || []) if (b.plan) b.aRegenerer = true; },       // 8.22 : plan B avec équivalents bloc, séances bonus au choix : tous les blocs construits sont réécrits
  5: doc => { for (const b of doc.blocs || []) if (b.plan && b.plan.exos && Object.values(b.plan.exos.ajouts || {}).some(l => l && l.length)) b.aRegenerer = true; },
  2: doc => {
    const txt = x => x === null || x === undefined ? "" : String(x), parId = {};
    for (const s of doc.salles || []) {
      for (const disc of ["Voie", "Bloc"]) { const c = (s.cotation || {})[disc]; if (c && c.liste) c.liste.forEach(x => { x.salle = txt(x.salle); x.app = txt(x.app); }); }
      for (const v of s.voies || []) { v.cotSalle = txt(v.cotSalle);
        const c = (s.cotation || {})[v.disc] || { mode: "standard", liste: [] };
        if (!v.cot) v.cot = c.mode === "standard" ? v.cotSalle : c.mode === "liste" ? ((c.liste.find(x => x.salle === v.cotSalle) || {}).app || "") : c.mode === "couleurs" ? ((c.liste.find(x => x.salle === v.couleur) || {}).app || "") : "";
        parId[v.id] = v; } }
    const reparer = t => { if (t.cotSalle !== undefined) t.cotSalle = txt(t.cotSalle); const v = t.voieId && parId[t.voieId]; if (v && !t.cot && v.cot) t.cot = v.cot; };
    for (const sa of Object.values(doc.seances || {})) (sa.tentatives || []).forEach(reparer);
    (doc.passagesAnciens || []).forEach(reparer);
  },
};
export function migrer(doc) {
  const d = { ...documentVide(), ...doc };
  d.reglages = { ...documentVide().reglages, ...(doc.reglages || {}) };
  for (let v = d.version || 0; v < VERSION_DOC; v++) { if (MIGRATIONS[v]) MIGRATIONS[v](d); d.version = v + 1; }
  if (d.version > VERSION_DOC) throw new Error(`Document version ${d.version} : cette version de l'app (document ${VERSION_DOC}) est trop ancienne.`);
  return d;
}

// --- Adaptateurs de stockage ---
// Chaque adaptateur garde aussi, à part, la copie faite juste avant une restauration (A2, 8.39) : lireCopie / ecrireCopie (null l'efface)
// 8.70 (Q70) : le stockage range plusieurs carnets (un par grimpeur) et l'annuaire des carnets, chacun sous sa clé.
// Le premier carnet garde la clé d'avant (« doc ») : rien ne déménage. Un stockage = get / put / del par clé.
const stMemoire = () => { const m = new Map(); return { type: "memoire", async get(k) { return m.has(k) ? m.get(k) : null; }, async put(k, v) { m.set(k, v); }, async del(k) { m.delete(k); } }; };
const stLocal = () => ({ type: "local", async get(k) { const t = localStorage.getItem("grimpe-" + k); return t ? JSON.parse(t) : null; },
  async put(k, v) { localStorage.setItem("grimpe-" + k, JSON.stringify(v)); }, async del(k) { localStorage.removeItem("grimpe-" + k); } });
function stIdb(nom = "grimpe") {
  const ouvrir = () => new Promise((ok, ko) => { const r = indexedDB.open(nom, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("docs"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const req = (mode, f) => ouvrir().then(db => new Promise((ok, ko) => { const tx = db.transaction("docs", mode), q = f(tx.objectStore("docs"));
    q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); tx.oncomplete = () => db.close();
    tx.onabort = () => { ko(tx.error || new Error("écriture annulée")); try { db.close(); } catch { /* déjà fermée */ } }; }));   // A3 : stockage plein → la transaction est annulée
  return { type: "idb", async get(k) { return (await req("readonly", s => s.get(k))) || null; }, async put(k, v) { await req("readwrite", s => s.put(v, k)); }, async del(k) { await req("readwrite", s => s.delete(k)); } };
}
// L'adaptateur d'un carnet : son document et la copie faite juste avant une restauration (A2, 8.39) : lireCopie / ecrireCopie (null l'efface)
export function adaptateurCarnet(st, cle = "doc") {
  const kc = st.type === "idb" && cle === "doc" ? "avant-restauration" : `${cle}-avant-restauration`;      // les noms d'avant la 8.70, gardés
  return { cle, stockage: st, lire: () => st.get(cle), ecrire: d => st.put(cle, d), lireCopie: () => st.get(kc), ecrireCopie: d => d ? st.put(kc, d) : st.del(kc) };
}
export const memoire = () => adaptateurCarnet(stMemoire());
export const stockageMemoire = stMemoire;
export async function stockageParDefaut() {
  if (typeof indexedDB !== "undefined") { try { const a = stIdb(); await a.get("doc"); return a; } catch { /* secours */ } }
  if (typeof localStorage !== "undefined") return stLocal();
  return stMemoire();
}
export async function adaptateurParDefaut(cle = "doc") { return adaptateurCarnet(await stockageParDefaut(), cle); }

export async function ouvrirStore(adaptateur, { instantanes = 30, surErreur = null } = {}) {
  const ad = adaptateur || await adaptateurParDefaut();
  let doc = migrer((await ad.lire()) || documentVide());
  let copie = null; try { copie = ad.lireCopie ? await ad.lireCopie() : null; } catch { copie = null; }   // A2 : { quand, doc } ou null
  const pile = [], abonnes = [];
  let chaine = Promise.resolve();
  // A3 : un échec d'écriture sur le téléphone est signalé (surErreur), plus seulement écrit dans la console
  const sauver = () => { chaine = chaine.then(() => ad.ecrire(doc)).catch(e => { console.error("Enregistrement impossible", e); if (surErreur) try { surErreur(e); } catch { /* ignore */ } }); return chaine; };
  const prevenir = l => abonnes.forEach(f => f(doc, l));
  const store = {
    get doc() { return doc; },
    modifier(libelle, fn, { annulable = true } = {}) {
      // A9 (8.39) : une seule mise en texte du document par geste (avant : deux), qui sert à la fois à « Annuler » et à la copie
      const texte = JSON.stringify(doc);
      if (annulable) { pile.push({ libelle, avant: texte }); if (pile.length > instantanes) pile.shift(); }
      const copie = JSON.parse(texte); fn(copie); doc = copie;
      sauver(); prevenir(libelle); return doc;
    },
    get annulable() { return pile.length ? pile[pile.length - 1].libelle : null; },
    annuler() { const p = pile.pop(); if (!p) return false; doc = JSON.parse(p.avant); sauver(); prevenir("annulation"); return true; },
    // A2 (8.39) : avant de remplacer, l'app garde une copie de ce qu'elle avait (sur le téléphone, à part) : « Annuler la restauration »
    remplacer(nouveau) { copie = { quand: new Date().toISOString(), doc }; const c = copie;
      if (ad.ecrireCopie) chaine = chaine.then(() => ad.ecrireCopie(c)).catch(e => { console.error("Copie avant restauration impossible", e); if (surErreur) try { surErreur(e); } catch { /* ignore */ } });
      pile.length = 0; doc = migrer(nouveau); sauver(); prevenir("import"); return doc; },
    get restaurationAnnulable() { return copie ? { quand: copie.quand } : null; },
    annulerRestauration() { if (!copie) return false; const c = copie; copie = null; pile.length = 0; doc = migrer(c.doc);
      if (ad.ecrireCopie) chaine = chaine.then(() => ad.ecrireCopie(null)).catch(e => console.error(e));
      sauver(); prevenir("restauration annulée"); return true; },
    reinitialiser() { pile.length = 0; doc = documentVide(); sauver(); prevenir("réinitialisation"); },
    abonner(f) { abonnes.push(f); return () => abonnes.splice(abonnes.indexOf(f), 1); },
    attendre: () => chaine,
  };
  return store;
}
