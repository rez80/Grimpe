// app.js — démarrage, état d'écran, rendu, routage des actions. Aucune règle métier ici.
import { DATA } from "../data.js";
import { ouvrirStore, adaptateurCarnet, stockageParDefaut } from "./store.js";
import { lireAnnuaire, carnetActif, carnetDe, estCoach, lireCarnet, ecrireCarnet, exportTous } from "./carnets.js";
import { completerJournal, instantane, noteeDans } from "./journal.js";
import { debutDe } from "./profil.js";
import { echellesSalle } from "./objectif.js";
import { programmeEffectif, clotureAutomatique, etapesSeance, activiteAffichee, nomSeance, definirRoutines, etatSeance } from "./programme.js";
import { bilanComplet as calculerBilan } from "./analyse.js";
import { faitsEnSeance } from "./suivi.js";
import { passages as passagesHist } from "./historique.js";
import { construireExport } from "./export.js";
import { creerSync, lireJeton, configValide } from "./sync.js";
import { aujourdhui as dateDuJour, semaineDe, hm } from "./dates.js";
import { $, h, brut, basculer, forcerOuvert, forcerFerme, plisInterieurs, ico } from "./html.js";
import { PALETTE } from "./salles.js";
import { exercicesEffectifs } from "./bibliotheque.js";
import * as minuteur from "./minuteur.js";
import * as seance from "./ecrans/seance.js";
import * as programme from "./ecrans/programme.js";
import * as progres from "./ecrans/progres.js";
import * as plus from "./ecrans/plus.js";
import * as mur from "./ecrans/mur.js";
import * as fenetres from "./ecrans/fenetres.js";
import * as accueil from "./ecrans/accueil.js";
import * as coach from "./ecrans/coach.js";
import * as echanges from "./ecrans/echanges.js";
import * as exercice from "./ecrans/exercice.js";
import * as modeles from "./ecrans/modeles.js";
import { ecran as editeurEcran } from "./ecrans/editeur.js";

export const APP_VERSION = "9.01";
const ECRANS = { seance, programme, progres, plus, salle: mur, editeur: editeurEcran, accueil, profil: accueil, grimpeurs: coach, exercice };
// Onglets : Programme · Salles · Progrès · Plus. La séance s'ouvre depuis le Programme (carte « Aujourd'hui ») ou la bande « En cours ».
const ONGLET_DE = { exercice: "plus", grimpeurs: "plus", profil: "plus", seance: "programme", programme: "programme", progres: "progres", plus: "plus", biblio: "plus", salles: "salles", salle: "salles", historique: "programme", assistant: "programme", editeur: "programme", calendrier: "plus", reglages: "plus", aide: "plus", sauvegarde: "plus" };
const SOUS_ECRANS = ["biblio", "salle", "historique", "assistant", "calendrier", "reglages", "aide", "sauvegarde", "editeur", "profil", "grimpeurs", "exercice"];

const state = { vue: "seance", arriveeProgramme: true, seanceId: null, semaineVue: null, ouverts: new Set(), modal: null, scroll: {}, pile: [], salleId: null, toast: null, filtre: {}, dernierSecteur: "",
  origine: null,          // « programme » : la séance a été ouverte depuis le programme → la flèche ‹ y ramène
  classer: null, ranger: false, ouvertsAvantAide: null };
definirRoutines(DATA.routines);                                                     // genre des routines (sécurité, récupération…) dans les étapes
let store, cache = { doc: null, programme: null, bilan: null }, cacheData = { doc: null, data: DATA };
// 8.70 (Q70) : plusieurs carnets sur le téléphone. Le carnet ouvert est « store » ; les autres sont gardés en mémoire (autres) et écrits à part.
let stockage = null, annuaire = null, surErreurStockage = null;
const autres = new Map(), cacheAutres = new WeakMap();
// Les données du programme d'un carnet : la bibliothèque complétée par ses fiches (doc.exos), son programme importé (8.60)
function dataDe(d) { const ex = d.exos, b = d.programmeBase;
  return { ...DATA, exercices: ex && ex.length ? exercicesEffectifs(DATA.exercices, ex) : DATA.exercices,
    seances: (b && b.seances) || [], modifsAppliquees: (b && b.modifsAppliquees) || [], programmeId: d.programmeId || "", dateDebut: debutDe(d, ctx.aujourdhui()) }; }

const ctx = {
  // Les données du programme, avec la bibliothèque complétée par tes fiches (doc.exos)
  // 8.60 (Q60) : le programme vient du carnet (programme importé), plus de data.js : seances, dateDebut, programmeId, modifsAppliquees
  get data() { const d = store && store.doc; if (!d) return DATA;
    if (cacheData.doc !== d) cacheData = { doc: d, data: dataDe(d) };
    return cacheData.data; },
  // --- 8.70 : carnets, mode coach ---
  get annuaire() { return annuaire; },
  get coach() { return estCoach(annuaire); },
  dataDe: d => d === (store && store.doc) ? ctx.data : dataDe(d),
  programmeDe: d => { if (d === store.doc) return ctx.programme; let c = cacheAutres.get(d); if (!c) { c = programmeEffectif(dataDe(d), d); cacheAutres.set(d, c); } return c; },
  docCarnet: id => id === annuaire.actif ? store.doc : autres.get(id) || null,
  async majAnnuaire(fn) { const a = JSON.parse(JSON.stringify(annuaire)), r = fn(a); annuaire = r || a; try { await stockage.put("carnets", annuaire); } catch (e) { console.error(e); if (surErreurStockage) surErreurStockage(e); } },
  // Modifier un carnet : le carnet ouvert passe par store (Annuler, copie) ; un autre est relu, modifié et réécrit
  async modifierCarnet(id, libelle, fn) {
    if (id === annuaire.actif) { store.modifier(libelle, fn, { annulable: false }); return store.doc; }
    const c = carnetDe(annuaire, id); if (!c) return null;
    const d = JSON.parse(JSON.stringify(autres.get(id) || await lireCarnet(stockage, c))); fn(d); autres.set(id, d);
    try { await ecrireCarnet(stockage, c, d); } catch (e) { console.error(e); if (surErreurStockage) surErreurStockage(e); }
    return d; },
  async creerCarnet(c, doc) { autres.set(c.id, doc); await ecrireCarnet(stockage, c, doc); },
  // Ouvrir un autre carnet : tout l'affichage suit (programme, Progrès, salles…)
  async changerCarnet(id, { vue = "programme", seanceId = null, garderDefilement = false } = {}) {
    const c = carnetDe(annuaire, id); if (!c) return;
    await store.attendre(); autres.set(annuaire.actif, store.doc);
    store = await ouvrirStore(adaptateurCarnet(stockage, c.cle), { surErreur: surErreurStockage });
    autres.delete(id); await ctx.majAnnuaire(a => { a.actif = id; });
    preparerCarnet();
    const y = window.scrollY; state.modal = null; state.seanceId = seanceId; state.pile = []; state.salleId = null; state.semaineVue = Math.max(1, semaineDe(ctx.data.dateDebut, ctx.aujourdhui()));
    ouvrir(vue, seanceId ? { seanceId, origine: "programme" } : {}); if (garderDefilement) window.scrollTo(0, y); },
  // 9.01 : « Tout effacer » efface tous les carnets du téléphone, la liste des grimpeurs et les modèles ; l'app repart du premier lancement
  async toutEffacer() {
    for (const c of annuaire.carnets) { try { await stockage.del(c.cle); await stockage.del(`${c.cle}-avant-restauration`); } catch (e) { console.error(e); } }
    try { await stockage.del("carnets"); await stockage.del("avant-restauration"); } catch (e) { console.error(e); }
    autres.clear(); store = await ouvrirStore(adaptateurCarnet(stockage, "doc"), { surErreur: surErreurStockage }); store.reinitialiser();
    annuaire = lireAnnuaire(null, store.doc); preparerCarnet(); },
  // Q71 : la sauvegarde contient tous les carnets du téléphone
  async exportComplet() { const base = construireExport({ data: ctx.data, doc: store.doc, programme: ctx.programme, bilan: ctx.bilan });
    const liste = annuaire.carnets.filter(c => c.id !== annuaire.actif).map(c => ({ id: c.id, doc: autres.get(c.id) })).filter(x => x.doc);
    return exportTous(base, annuaire, liste); },
  // À la restauration d'un fichier à plusieurs carnets : on réécrit chaque carnet et l'annuaire, puis on rouvre le carnet actif
  async restaurerCarnets({ annuaire: a, docs }) {
    for (const c of a.carnets) if (c.id !== a.actif || c.cle !== carnetActif(annuaire).cle) { autres.set(c.id, docs[c.id]); await ecrireCarnet(stockage, c, docs[c.id]); }
    const garde = carnetActif(annuaire).cle; annuaire = a; await stockage.put("carnets", annuaire);
    for (const k of [...autres.keys()]) if (!carnetDe(annuaire, k)) autres.delete(k);
    const act = carnetActif(annuaire);
    if (act.cle === garde) store.remplacer(docs[act.id]);
    else { store = await ouvrirStore(adaptateurCarnet(stockage, act.cle), { surErreur: surErreurStockage }); }
    autres.delete(act.id); preparerCarnet(); },
  state, APP_VERSION,
  get store() { return store; },
  get doc() { return store.doc; },
  aujourdhui: () => state.dateSimulee || dateDuJour(),
  get programme() { if (cache.doc !== store.doc) cache = { doc: store.doc, programme: programmeEffectif(ctx.data, store.doc), bilan: null }; return cache.programme; },
  get bilan() { ctx.programme; if (!cache.bilan) cache.bilan = calculerBilan({ data: ctx.data, doc: store.doc, programme: cache.programme, aujourdhui: ctx.aujourdhui() }); return cache.bilan; },
  // 8.47 : les exercices faits en séance guidée (N13) et les passages pour l'Historique, calculés une fois par version du document
  get faitsExos() { ctx.programme; if (!cache.faits) cache.faits = faitsEnSeance(cache.programme, store.doc, ctx.data, etapesSeance); return cache.faits; },
  get passages() { ctx.programme; if (!cache.passages) cache.passages = passagesHist({ data: ctx.data, doc: store.doc, programme: cache.programme, aujourdhui: ctx.aujourdhui() }); return cache.passages; },
  seance: id => ctx.programme.find(s => s.id === id),
  saisie: id => store.doc.seances[id] || {},
  // Modifier la saisie d'une séance (crée l'entrée au besoin)
  modifierSeance: (id, libelle, fn, opt) => store.modifier(libelle, d => { d.seances[id] = d.seances[id] || {}; fn(d.seances[id], d);
    try { const s0 = ctx.programme.find(s => s.id === id); if (s0 && !s0.archivee && noteeDans(d.seances[id])) d.seances[id].prevue = instantane(s0, d.programmeId || ""); } catch { /* la copie de la séance prévue ne doit jamais bloquer */ }
    try { seance.suivreEtape(ctx.programme.find(s => s.id === id), d.seances[id]); } catch { /* le suivi du temps d'étape ne doit jamais bloquer */ } }, opt),   // R3 : début de chaque étape
  modifier: (libelle, fn, opt) => store.modifier(libelle, fn, opt),
  rendre, ouvrir, ouvrirModal: m => { state.modal = m; rendre(false); }, fermerModal: () => { state.modal = null; rendre(false); },
  toast: (texte, annuler, bouton) => { state.toast = { texte, annuler, bouton, t: Date.now() }; rendreToast(); },    // bouton : { label, action } (ex. « Nouvelle voie »)
  fermerToast: () => { state.toast = null; rendreToast(); },      // B3 : retire aussi le message de l'écran, pas seulement de l'état
  minuteur,
  agir: (act, data = {}) => { const f = ACTIONS[act]; if (f) return f(ctx, data); console.warn("action inconnue", act); },
  // Sauvegarde GitHub : silencieuse en automatique, bavarde à la demande
  async synchroniser(motif, bavard = false) {
    const cfg = store.doc.reglages.sync || {}, jeton = lireJeton();
    if (!configValide(cfg) || !jeton || (!bavard && cfg.auto === false)) { if (bavard) ctx.toast("Synchronisation non configurée"); return false; }
    const noter = (ok, erreur) => store.modifier("sync", d => { d.derniereSync = { quand: new Date().toISOString(), ok, erreur: erreur || "" }; }, { annulable: false });
    try { const s = creerSync({ config: cfg, jeton }); await s.pousser(await ctx.exportComplet(), `Grimpe : ${motif} (${ctx.aujourdhui()})`); noter(true); if (bavard) ctx.toast("Sauvegardé sur GitHub ✓"); return true; }
    catch (e) { noter(false, e.message); ctx.toast(`GitHub : ${e.message}`); return false; }
  },
};

function ouvrir(vue, params = {}) {
  state.scroll[state.vue] = window.scrollY;
  if (vue !== "salle") { state.classer = null; state.ranger = false; }                                   // modes du mur : seulement sur le mur
  if (vue === "aide") state.ouvertsAvantAide = { vue: state.vue, ouverts: state.ouverts };              // le « ? » rend l'écran tel quel au retour
  if (vue !== "seance" && vue !== "aide") state.origine = null;
  if (vue === "programme" && state.vue !== "programme") state.arriveeProgramme = true;     // R29 (8.42) : le bloc en cours s'ouvre en arrivant
  if (SOUS_ECRANS.includes(vue) && vue !== state.vue) state.pile.push(state.vue); else if (!SOUS_ECRANS.includes(vue)) state.pile = [];
  Object.assign(state, params, { vue, modal: null }); state.ouverts = new Set();
  const avant = state.ouvertsAvantAide; if (avant && avant.vue === vue && vue !== "aide") { state.ouverts = avant.ouverts; state.ouvertsAvantAide = null; }
  rendre(true);
}
// Aide à la bonne section selon l'écran affiché
const SECTION_AIDE = { seance: "seance", programme: "programme", assistant: "bloc", progres: "progres", salle: "salles", salles: "salles", historique: "programme", sauvegarde: "donnees", reglages: "seance" };
function retour() { const pile = state.pile, v = pile.pop() || ONGLET_DE[state.vue] || "seance"; state.pile = []; state.parRetour = true; ouvrir(v); state.pile = pile; }

let suiviEtape = {};
function rendre(enHaut = false) {
  const y = window.scrollY;
  // Le champ en cours de saisie garde le clavier, le curseur et la sélection si l'écran est redessiné (copier-coller, fin d'un repos…)
  const actif = document.activeElement, cleChamp = actif && actif.matches && actif.matches("input, textarea") ? ["champ", "frappe", "cle", "act"].map(k => actif.dataset[k] ? `[data-${k}="${CSS.escape(actif.dataset[k])}"]` : "").join("") : "";
  const selection = cleChamp && actif.selectionStart != null ? [actif.selectionStart, actif.selectionEnd] : null, dansModal = actif && actif.closest && !!actif.closest("#modal");
  const ecran = ECRANS[state.vue] || plus;                       // les sous-écrans de Plus sont rendus par plus.js, le mur par mur.js
  const r = ecran.rendre(ctx);
  const avecCoach = annuaire && estCoach(annuaire) && !["accueil", "grimpeurs", "aide", "assistant", "editeur", "exercice"].includes(state.vue);   // 8.70 : « Grimpeur : Léa » ou « Tu notes pour Léa »
  const mot = state.vue === "seance" && state.seanceId ? String(echanges.motCoach(ctx.saisie(state.seanceId))) : "";     // 8.80 (N27) : le mot du coach en tête de la séance
  $("ecran").innerHTML = (avecCoach ? String(coach.enTete(ctx)) : "") + mot + String(r.html) + (avecCoach && coach.enGroupe(ctx) ? String(coach.passagesGroupe(ctx)) : "");
  { const c = annuaire && estCoach(annuaire) && state.vue !== "accueil" ? carnetActif(annuaire) : null; $("entete").style.borderBottom = c ? `5px solid ${c.couleur}` : ""; }
  if (ecran.apresRendu) ecran.apresRendu(ctx);
  $("titre").innerHTML = String(r.titre || "");
  $("infos").textContent = r.infos || "";
  const onglet = ONGLET_DE[state.vue];
  document.querySelectorAll("#onglets button").forEach(b => b.classList.toggle("actif", b.dataset.onglet === onglet));
  const sous = SOUS_ECRANS.includes(state.vue);
  const versProgramme = state.vue === "seance";                                                     // une séance se quitte toujours vers le Programme
  $("prec").style.visibility = sous || r.fleches ? "visible" : "hidden"; $("prec").dataset.act = sous ? "retour" : versProgramme ? "retourProgramme" : "prec";
  $("prec").innerHTML = "‹"; $("prec").classList.remove("large");                                     // la même flèche partout (en séance : vers le Programme)
  $("btn-aide").style.visibility = state.vue === "aide" ? "hidden" : "visible";
  document.body.classList.toggle("mode-ranger", state.vue === "salle" && !!state.ranger);
  glisserActif = !!r.glisser && !state.modal;
  $("suiv").style.visibility = r.fleches && !versProgramme ? "visible" : "hidden";                   // séance voisine : en glissant
  rendreBande();
  $("btn-menu").style.visibility = ["aide", "assistant", "editeur", "accueil", "exercice"].includes(state.vue) ? "hidden" : "visible";                       // « Options » partout : les actions de l'écran, et Annuler
  // Un écran sans action à lui (Plus, Réglages, Sauvegarde…) : le bouton devient « ↶ Annuler », grisé s'il n'y a rien à annuler
  { const ecr = ECRANS[state.vue] || plus, m = state.vue === "seance" ? { items: [1] } : (ecr.menuEcran ? ecr.menuEcran(ctx) : null), seul = !(m && m.items && m.items.length), b = $("btn-menu");
    b.dataset.act = seul ? "annuler" : "menuEcran"; b.classList.toggle("annuler-seul", seul); b.disabled = seul && !store.annulable;
    if (seul && !store.annulable) b.style.visibility = "hidden";          // H27 (8.45) : « ↶ Annuler » n'apparaît que s'il y a quelque chose à annuler
    b.setAttribute("aria-label", seul ? "Annuler le dernier geste" : "Options de l'écran");
    b.innerHTML = seul ? `${String(ico("annuler"))}<span class="options-txt">Annuler</span>` : `<span class="options-txt">Options</span> <span class="options-fl">▾</span>`; }
  document.body.dataset.activite = r.activite || "";
  document.body.classList.toggle("vue-accueil", state.vue === "accueil" || state.vue === "exercice");          // 8.60 (N28) : le premier lancement, sans barre d'onglets
  $("fond-modal").style.display = state.modal ? "flex" : "none";
  // B10 : si une fenêtre ne peut pas s'afficher, on le dit (au lieu d'un panneau vide qui bloque l'écran) et l'erreur est gardée (bas de Plus)
  let contenuModal = "";
  if (state.modal) { try { contenuModal = String(coach.FENETRES.includes(state.modal.type) ? coach.fenetre(ctx) : echanges.FENETRES.includes(state.modal.type) ? echanges.fenetre(ctx) : modeles.FENETRES.includes(state.modal.type) ? modeles.fenetre(ctx) : fenetres.rendre(ctx)); } catch (e) { contenuModal = fenetreEnErreur(e); } }
  $("modal").innerHTML = contenuModal;
  const pastille = $("pastille-plus"), sync = store.doc.derniereSync, refSauvegarde = Math.max(store.doc.dernierExport ? new Date(store.doc.dernierExport).getTime() : 0, sync && sync.ok ? new Date(sync.quand).getTime() : 0),
    joursExport = refSauvegarde ? (Date.now() - refSauvegarde) / 864e5 : 99;   // A5 : un envoi GitHub réussi compte comme une sauvegarde
  pastille.style.display = joursExport > 7 ? "" : "none";
  // Changer de page : en haut, pour ne rien rater ; le retour ‹ ramène où l'on était
  if (enHaut) { window.scrollTo(0, state.parRetour ? state.scroll[state.vue] || 0 : 0); state.parRetour = false; } else window.scrollTo(0, y);
  // R14 (8.41) : quand l'étape en cours change (✓ Fait, Suivante…), l'écran la place juste sous l'en-tête ; une nouvelle sous-étape reste visible
  if (state.vue !== "seance") suiviEtape = {};
  else if (!state.modal) { const c = document.querySelector(".ec-courante"), cle = c ? `${state.seanceId}|${c.dataset.k}` : null, sousK = c ? c.dataset.sous : "";
    if (c && !enHaut && suiviEtape.cle && suiviEtape.cle.split("|")[0] === String(state.seanceId)) {
      if (suiviEtape.cle !== cle) window.scrollTo({ top: Math.max(0, window.scrollY + c.getBoundingClientRect().top - $("entete").offsetHeight - 6), behavior: "smooth" });
      else if (suiviEtape.sous !== sousK) montrer(c.querySelector(".ss-ici"));
    }
    suiviEtape = { cle, sous: sousK }; }
  if (cleChamp) { const el = document.querySelector(`${dansModal ? "#modal" : "#ecran"} ${cleChamp}`); if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); if (selection) try { el.setSelectionRange(...selection); } catch { /* type sans sélection */ } } }
  minuteur.maj();
}
// Une section qu'on ouvre s'affiche en entier : la page défile juste assez (au plus, son titre vient sous la barre du haut)
function montrer(bloc) {
  if (!bloc) return; const barre = document.querySelector(".barre-seance"), haut = $("entete").offsetHeight + 6, bas = window.innerHeight - ($("onglets").offsetHeight || 0) - (barre ? barre.offsetHeight : 0) - 8, r = bloc.getBoundingClientRect();
  if (r.bottom <= bas && r.top >= haut) return;
  const dy = Math.min(r.bottom - bas, r.top - haut); if (dy > 0 || r.top < haut) window.scrollTo({ top: window.scrollY + (r.top < haut ? r.top - haut : dy), behavior: "smooth" });
}
ctx.montrer = montrer;
// --- Bande « En cours » : au-dessus des onglets, sur tous les écrans sauf la séance elle-même ; un appui y ramène ---
let bandeTick = null;
function seanceOuverte() { return ctx.programme.find(s => { const sa = store.doc.seances[s.id]; return sa && sa.debut && !sa.fin; }); }
// B10 : la fenêtre de secours, et la trace de l'erreur (type de fenêtre, message, écran, version)
function fenetreEnErreur(e) {
  const trace = `${new Date().toLocaleString("fr-BE")} · ${APP_VERSION} · fenêtre « ${(state.modal && state.modal.type) || "?"} » · écran ${state.vue} · ${e && e.message ? e.message : e}`;
  console.error("Fenêtre impossible à afficher", e);
  try { localStorage.setItem("grimpe-derniere-erreur", trace); } catch { /* stockage indisponible */ }
  return String(h`<h2>Cette fenêtre n'a pas pu s'ouvrir</h2><p class="petit">Tes données ne sont pas touchées. Ferme, puis réessaie ; si ça recommence, fais une capture de ce message.</p><p class="petit">${trace}</p><div class="actions"><button class="fermer" data-act="mFermer">Fermer</button></div>`);
}
function rendreBande() {
  const b = $("bande-encours"), s = seanceOuverte(); if (!b) return;
  document.documentElement.style.setProperty("--hauteur-onglets", ($("onglets").offsetHeight - (parseFloat(getComputedStyle($("onglets")).paddingBottom) || 0)) + "px");
  if (!s || state.vue === "seance") { b.style.display = "none"; document.body.classList.remove("avec-bande"); clearInterval(bandeTick); bandeTick = null; return; }
  const sa = store.doc.seances[s.id], act = seance.actives(etapesSeance(s, sa)), faites = act.filter(e => seance.etapeFinie(sa, e)).length, nom = activiteAffichee(s, sa);
  const min = Math.floor((Date.now() - sa.debut - (sa.pauseTotale || 0)) / 60000), T = minuteur.minuteurActif();
  const chrono = T ? `${T.type === "repos" ? "Repos" : (T.phases[T.phase] || {}).label || "Chrono"} ${minuteur.resteTexte()} · ` : "";
  b.dataset.activite = nom; b.style.display = "flex"; document.body.classList.add("avec-bande");
  // B6 : pas d'« étape 0/0 » sur une séance sans étapes. A6 : le bouton reste le même, seul son texte change (un appui n'est plus perdu)
  const nT = (sa.tentatives || []).length, etat = sa.mode === "noter" ? ` · noter seulement · ${nT} passage${nT > 1 ? "s" : ""}` : act.length ? ` · ${Math.min(faites + 1, act.length)}/${act.length}` : "";   // N1 ; H5 (8.41) : « Bloc · 3/7 · 42 min »
  const txt = String(h`<b>${chrono}${nomSeance(s, sa)}</b>${etat} · ${min} min`), btn = b.querySelector(`button[data-id="${s.id}"]`);
  if (btn) { const t = btn.querySelector(".bande-txt"); if (t.innerHTML !== txt) t.innerHTML = txt; }
  else b.innerHTML = String(h`<button data-act="bandeOuvrir" data-id="${s.id}"><span class="bande-pt">▶</span><span class="bande-txt">${brut(txt)}</span><span class="bande-go">›</span></button>`);
  if (!bandeTick) bandeTick = setInterval(rendreBande, 1000);
}
// A10 : le temps de la séance avance tout seul (seul ce texte change, toutes les 15 s)
// R3 (8.40) : aussi le temps de la séance et de l'étape, l'heure de fin, et le remplissage de la frise et de la barre d'étape
const ecrire = (el, t) => { if (el.textContent !== t) el.textContent = t; };
setInterval(() => { const now = Date.now();
  for (const el of document.querySelectorAll("[data-chrono-debut]")) ecrire(el, seance.texteChrono(+el.dataset.chronoDebut, +el.dataset.chronoPause, +el.dataset.chronoDuree));
  for (const el of document.querySelectorAll("[data-temps-depuis]")) ecrire(el, hm((now - +el.dataset.tempsDepuis - (+el.dataset.tempsPause || 0)) / 1000));
  for (const el of document.querySelectorAll("[data-fin-debut]")) ecrire(el, seance.texteFin(+el.dataset.finDebut, +el.dataset.finPause, +el.dataset.finDuree));
  for (const el of document.querySelectorAll("[data-remplir]")) el.style.width = `${Math.min(100, Math.round(100 * (now - +el.dataset.remplir) / 1000 / Math.max(60, +el.dataset.remplirDuree)))}%`;
  for (const el of document.querySelectorAll("[data-remplir-lab]")) ecrire(el, `${Math.floor((now - +el.dataset.remplirLab) / 60000)}/${Math.round(+el.dataset.remplirDuree / 60)}`);
}, 15000);
function rendreToast() {
  const t = $("toast"); if (!state.toast) { t.style.display = "none"; return; }
  t.innerHTML = String(h`<span>${state.toast.texte}</span>${state.toast.bouton ? h`<button data-act="toastBouton">${state.toast.bouton.label}</button>` : ""}${state.toast.annuler ? h`<button data-act="toastAnnuler">Annuler</button>` : ""}`); t.style.display = "flex"; t.classList.toggle("sur-modal", !!state.modal);   // au-dessus d'une fenêtre ouverte (ex. ✕ dans l'historique d'une voie)
  // R13 (8.41) : 3 s pour un message simple, 5 s avec un bouton (Annuler…) ; un appui ailleurs le ferme
  clearTimeout(rendreToast.timer); rendreToast.timer = setTimeout(() => { state.toast = null; rendreToast(); }, state.toast.bouton || state.toast.annuler ? 5000 : 3000);
}

document.addEventListener("pointerdown", e => { if (state.toast && !e.target.closest("#toast")) { state.toast = null; rendreToast(); } }, true);

// --- Actions : chaque écran exporte { rendre, actions } ; un seul écouteur pour tout ---
const ACTIONS = {
  // Onglet Salles : une seule salle (ou une séance en cours dans une salle connue) → directement son mur ; ‹ ramène à la liste.
  // Depuis un mur, l'onglet ramène à la liste.
  onglet: (c, d) => { if (state.vue === d.onglet) { state.scroll[d.onglet] = 0; state.ouverts = new Set(); }
    if (d.onglet === "salles" && state.vue !== "salle" && state.vue !== "salles") { const id = salleDeLOnglet(); if (id) { ouvrir("salles"); ouvrir("salle", { salleId: id }); return; } }
    ouvrir(d.onglet); },
  retour: () => retour(),
  bandeOuvrir: (c, d) => { state.seanceId = d.id; state.origine = "programme"; ouvrir("seance"); },
  retourProgramme: () => { const o = state.origine; state.origine = null; state.parRetour = true;
    if (o && o !== "programme" && o !== "seance" && o !== "aide" && ONGLET_DE[o]) { ouvrir(o); return; }     // R18 (8.41) : retour à l'écran d'origine (Progrès…)
    const s = ctx.seance(state.seanceId); if (s) state.semaineVue = s.semaine; ouvrir("programme"); },
  aideContexte: () => { state.filtre.aide = SECTION_AIDE[state.vue] || "principe"; state.filtre.aideRecherche = ""; forcerOuvert(`aide-${state.filtre.aide}`); ouvrir("aide"); },
  replier: (c, d, el) => { if (el && el.getAttribute("aria-expanded") === "true") fermerInterieurs(el); basculer(d.cle, d.defaut === "1"); rendre(false);                             // blocs repliables : l'état est retenu
    const t = document.querySelector(`#ecran [data-act=replier][data-cle="${CSS.escape(d.cle)}"]`);
    if (t && t.getAttribute("aria-expanded") === "true") montrer(t.closest(".pli-bloc, .secteur") || t); },
  menuEcran: () => { const ecran = ECRANS[state.vue] || plus;
    if (state.vue === "seance" && ctx.seance(state.seanceId)) return seance.actions.menu(ctx);
    const r = ecran.menuEcran ? ecran.menuEcran(ctx) : null;
    ctx.ouvrirModal({ type: "menuEcran", titre: (r && r.titre) || "Actions", items: (r && r.items) || [] }); },
  plier: (c, d, el) => { if (state.ouverts.has(d.k)) { fermerInterieurs(el); state.ouverts.delete(d.k); } else state.ouverts.add(d.k); rendre(false); },
  toastBouton: () => { const b = state.toast && state.toast.bouton; state.toast = null; rendreToast(); if (b) b.action(); rendre(false); },
  toastAnnuler: () => { if (state.toast && state.toast.annuler) state.toast.annuler(); state.toast = null; rendreToast(); rendre(false); },
  annuler: () => { const l = store.annulable; if (store.annuler()) ctx.toast(`Annulé : ${l}`); rendre(false); },
  // La nouvelle version attend (« waiting ») : c'est à ELLE qu'on demande de prendre la main ; le rechargement suit (controllerchange)
  // L'assistant « Construire un bloc » n'est chargé qu'à la demande (l'ouverture de l'app reste légère)
  assistantOuvrir: async (c, d) => { try { const m = await import("./ecrans/assistant.js"); ECRANS.assistant = m; Object.assign(ACTIONS, m.actions);
      state.assistant = m.initial(ctx, d); if (state.modal) ctx.fermerModal(); ouvrir("assistant"); } catch (e) { console.error(e); ctx.toast("L'assistant n'a pas pu s'ouvrir"); } },
  majApp: () => { if (enregistrement && enregistrement.waiting) enregistrement.waiting.postMessage("mettre-a-jour"); else location.reload(); },
  ...minuteur.actions, ...seance.actions, ...programme.actions, ...progres.actions, ...plus.actions, ...mur.actions, ...fenetres.actions, ...accueil.actions, ...coach.actions, ...echanges.actions, ...exercice.actions, ...modeles.actions,
};
// 8.70 (Q65) : « Fin de séance » pendant une séance de groupe clôt aussi celles des autres présents
{ const bilan = ACTIONS.bilanOuvrir; ACTIONS.bilanOuvrir = async (c, d, el) => { if (coach.enGroupe(ctx)) { const n = annuaire.groupe.presents.length;      // 9.01 : on demande avant de clore la séance de tous
    if (n > 1 && !confirm(`Finir la séance de groupe pour les ${n} grimpeurs ? Chacun aura son bilan à faire dans son carnet.`)) return; await coach.actions.groupeFinir(ctx); } return bilan(c, d, el); }; }
// R99 (8.52) : replier une section replie aussi tout ce qu'elle contient
function fermerInterieurs(el) { for (const b of plisInterieurs(el)) { if (b.dataset.act === "plier") state.ouverts.delete(b.dataset.k); else if (b.dataset.act === "replier") forcerFerme(b.dataset.cle); else if (state.modal) state.modal[b.dataset.k] = false; } }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) { if (e.target.id === "fond-modal" && state.modal && !state.modal.bloquant) ctx.fermerModal(); return; }
  if (b.tagName === "INPUT" || b.tagName === "SELECT" || b.tagName === "TEXTAREA") return;
  const f = ACTIONS[b.dataset.act]; if (!f) { console.warn("action inconnue", b.dataset.act); return; }
  minuteur.debloquerSon();
  e.preventDefault(); f(ctx, b.dataset, b);
});
// Champs de saisie : « data-champ » met à jour l'état de la fenêtre (ou appelle une action « data-act » au changement)
document.addEventListener("input", e => { const el = e.target, cible = state.modal || (state.vue === "editeur" ? state.editeur : null);   // B15 : l'éditeur (écran) garde aussi ses champs
  if (el.dataset.champ && cible) cible[el.dataset.champ] = el.type === "number" ? (el.value === "" ? "" : +el.value) : el.value;
  if (el.dataset.frappe && ACTIONS[el.dataset.frappe]) ACTIONS[el.dataset.frappe](ctx, el.dataset, el); });                       // « data-frappe » : enregistré à chaque frappe, sans redessiner
document.addEventListener("change", e => { const el = e.target; if (el.dataset.act && ACTIONS[el.dataset.act]) ACTIONS[el.dataset.act](ctx, el.dataset, el); });

// --- Nuancier : appui long sur une couleur de base → ses nuances, qui se comportent comme la pastille (même action, mêmes données) ---
let appui = null, ignorerClic = false;
const fermerNuancier = () => { const n = document.getElementById("nuancier"); if (n) n.remove(); };
document.addEventListener("pointerdown", e => { const p = e.target.closest(".pastille[data-base]"); if (!p) return;
  const base = PALETTE.find(b => b.nom === p.dataset.base); if (!base || base.nuances.length < 2) return;
  appui = setTimeout(() => { appui = null; ignorerClic = true; fermerNuancier(); if (navigator.vibrate) navigator.vibrate(15);
    const r = p.getBoundingClientRect(), n = document.createElement("div"); n.id = "nuancier"; n.setAttribute("role", "dialog");
    n.innerHTML = `<p class="petit">${base.nom} · nuances</p><div class="nuances">${base.nuances.map(([nom, hex]) => `<button class="pastille" style="background:${hex}" title="${nom}" aria-label="${nom}" data-nom="${nom}"></button>`).join("")}</div>`;
    n.querySelectorAll("button").forEach(b => { for (const [k, v] of Object.entries(p.dataset)) if (k !== "base" && k !== "valeur") b.dataset[k] = v; b.dataset.valeur = b.dataset.nom; });
    document.body.appendChild(n); const l = n.getBoundingClientRect();
    n.style.left = Math.max(8, Math.min(window.innerWidth - l.width - 8, r.left + r.width / 2 - l.width / 2)) + "px"; n.style.top = Math.max(8, r.top - l.height - 8) + "px"; }, 450); });
const annulerAppui = () => { if (appui) { clearTimeout(appui); appui = null; } };
document.addEventListener("pointerup", annulerAppui); document.addEventListener("pointercancel", annulerAppui); document.addEventListener("pointermove", e => { if (appui && (Math.abs(e.movementX) > 6 || Math.abs(e.movementY) > 6)) annulerAppui(); });
document.addEventListener("contextmenu", e => { if (e.target.closest(".pastille[data-base]")) e.preventDefault(); });
document.addEventListener("click", e => { if (ignorerClic) { ignorerClic = false; e.stopImmediatePropagation(); e.preventDefault(); return; }
  if (document.getElementById("nuancier") && !e.target.closest("#nuancier")) { fermerNuancier(); e.stopImmediatePropagation(); e.preventDefault(); }
  else if (e.target.closest("#nuancier [data-act]")) setTimeout(fermerNuancier, 0); }, true);

// --- Appui long (½ s), comme sur l'iPhone : « data-appui » = l'action à lancer (mêmes données que l'élément) ; le relâchement n'ouvre rien d'autre ---
let appuiLong = null;
document.addEventListener("pointerdown", () => { ignorerClic = false; }, true);                      // un nouveau geste : rien à ignorer
document.addEventListener("pointerdown", e => { const el = e.target.closest("[data-appui]"); if (!el || e.button > 0) return;
  const x = e.clientX, y = e.clientY; clearTimeout(appuiLong && appuiLong.t);
  appuiLong = { x, y, t: setTimeout(() => { appuiLong = null; const f = ACTIONS[el.dataset.appui]; if (!f) return; ignorerClic = true; if (navigator.vibrate) navigator.vibrate(15); f(ctx, el.dataset, el); }, 500) }; });
const finAppuiLong = () => { if (appuiLong) { clearTimeout(appuiLong.t); appuiLong = null; } };
document.addEventListener("pointerup", finAppuiLong); document.addEventListener("pointercancel", finAppuiLong);
// iOS 26, app sur l'écran d'accueil : après la fermeture du clavier, l'écran garde un décalage et les barres fixes (titre, onglets) se déplacent.
// Dès que plus aucun champ n'a le clavier (ou au retour dans l'app), on force le recalage avec un défilement d'un pixel aller-retour.
function recalerEcran() {
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  const vv = window.visualViewport; if (vv && vv.offsetTop === 0 && vv.height >= window.innerHeight - 1) return;
  const y = window.scrollY; window.scrollTo(0, y + 1); window.scrollTo(0, y);
}
const recalerBientot = () => setTimeout(recalerEcran, 150);
document.addEventListener("focusout", recalerBientot);
if (window.visualViewport) window.visualViewport.addEventListener("resize", recalerBientot);
document.addEventListener("visibilitychange", () => { if (!document.hidden) recalerBientot(); });
document.addEventListener("pointermove", e => { if (appuiLong && (Math.abs(e.clientX - appuiLong.x) > 8 || Math.abs(e.clientY - appuiLong.y) > 8)) finAppuiLong(); });
document.addEventListener("contextmenu", e => { if (e.target.closest("[data-appui]")) e.preventDefault(); });

// --- Glisser depuis le bord gauche = revenir, sur les écrans où l'on « entre » (pas sur une séance : là, glisser change de séance) ---
let bord = null;
document.addEventListener("touchstart", e => { bord = null; if (state.modal || !SOUS_ECRANS.includes(state.vue) || e.touches.length !== 1 || document.body.classList.contains("glisse-en-cours")) return;
  const t = e.touches[0]; if (t.clientX < 28) bord = { x: t.clientX, y: t.clientY, t: Date.now() }; }, { passive: true });
document.addEventListener("touchend", e => { if (!bord) return; const t = e.changedTouches[0], dx = t.clientX - bord.x, dy = Math.abs(t.clientY - bord.y), ok = dx > 70 && dx > 2 * dy && Date.now() - bord.t < 800; bord = null;
  if (ok && !document.body.classList.contains("glisse-en-cours")) retour(); }, { passive: true });

// --- Glisser d'une séance à l'autre (comme en 6.x) ; jamais pendant une séance en cours ---
let glisserActif = false, depart = null;
document.addEventListener("touchstart", e => { if (!glisserActif || e.touches.length !== 1 || e.target.closest("input, textarea, .tuiles, .choix, #minuteur, #fond-modal")) { depart = null; return; }
  depart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
document.addEventListener("touchend", e => { if (!depart || !glisserActif) return; const t = e.changedTouches[0], dx = t.clientX - depart.x, dy = t.clientY - depart.y, rapide = Date.now() - depart.t < 600; depart = null;
  if (rapide && Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) ACTIONS[dx < 0 ? "suiv" : "prec"](ctx, {}); }, { passive: true });

// R40 (8.42) : dans Progrès, glisser sur le panneau change d'onglet
let departOnglet = null;
document.addEventListener("touchstart", e => { departOnglet = e.touches.length === 1 && e.target.closest("[data-glisser-onglets]") && !e.target.closest("input, select, textarea, .choix, svg") ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
document.addEventListener("touchend", e => { if (!departOnglet) return; const t = e.changedTouches[0], dx = t.clientX - departOnglet.x, dy = t.clientY - departOnglet.y, rapide = Date.now() - departOnglet.t < 600; departOnglet = null;
  if (rapide && Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy) && ACTIONS.pgOngletGlisse) ACTIONS.pgOngletGlisse(ctx, { pas: dx < 0 ? 1 : -1 }); }, { passive: true });

// --- Retour dans l'app (téléphone déverrouillé, autre app quittée) ---
// Le temps passé téléphone verrouillé COMPTE dans la séance : en salle, le téléphone est dans le sac entre deux voies.
// Au retour : on recalcule tout (la date a pu changer), on ferme une séance oubliée depuis plus de 4 h, on cherche une mise à jour.
let enregistrement = null;
function auRetour() {
  cache.doc = null;
  const closes = clotureAutomatique(JSON.parse(JSON.stringify(store.doc)), ctx.programme);
  if (closes.length) store.modifier("clôture automatique", d => clotureAutomatique(d, ctx.programme), { annulable: false });
  majEcranAllume(); if (enregistrement) enregistrement.update().catch(() => {});
  if (!state.modal || !document.activeElement || document.activeElement.tagName !== "INPUT") rendre(false);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && store) auRetour(); });
// Écran allumé pendant une séance en cours (réglage) ; le système relâche le verrou quand l'app passe en arrière-plan : on le redemande au retour
let verrou = null;
async function ecranAllume(on) { try { if (on && !verrou && navigator.wakeLock && !document.hidden) { verrou = await navigator.wakeLock.request("screen"); verrou.addEventListener("release", () => verrou = null); } else if (!on && verrou) { await verrou.release(); verrou = null; } } catch { /* refusé */ } }
function salleDeLOnglet() {
  const salles = store.doc.salles || []; if (salles.length === 1) return salles[0].id;
  const s = ctx.programme.find(x => { const sa = store.doc.seances[x.id]; return sa && sa.debut && !sa.fin && sa.salle; });
  const id = s && store.doc.seances[s.id].salle; return id && salles.some(x => x.id === id) ? id : null;
}
const seanceEnCours = d => ctx.programme.some(s => { const sa = d.seances[s.id]; return sa && sa.debut && !sa.fin; });
const majEcranAllume = () => ecranAllume(!!store.doc.reglages.ecranAllume && seanceEnCours(store.doc));

// Blocs marqués par une migration : leurs séances sont réécrites par le générateur actuel (mêmes identifiants : les saisies restent)
let regenEnCours = false;
function regenererBlocs() {
  if (regenEnCours || !(store.doc.blocs || []).some(b => b.aRegenerer)) return; regenEnCours = true;
  import("./plan.js").then(({ genererBloc }) => {
    store.modifier("blocs régénérés", d => { d.blocs = d.blocs.map(b => { if (!b.aRegenerer) return b; const n = genererBloc({ ...b.plan, id: b.id }, echellesSalle(d, DATA.echelles, b.plan)); const { aRegenerer, ...reste } = b; return { ...reste, seances: n.seances }; }); }, { annulable: false });
    rendre(false); }).catch(() => { /* hors ligne au premier lancement : réessayé au prochain */ }).finally(() => { regenEnCours = false; });
}

// Ce que chaque carnet ouvert demande (au lancement et quand le coach change de grimpeur)
function preparerCarnet() {
  cache = { doc: null }; cacheData = { doc: null, data: DATA };
  // 8.56 (N15) : chaque séance notée garde une copie de la séance prévue ; le début des mesures est retenu (pour un futur changement de programme)
  // 8.60 (Q60) : le programme vient du carnet (importé), plus de data.js ; le changement de programme se fait à l'import (journal gardé)
  if (store.doc.programmeBase) {
    const copie = JSON.parse(JSON.stringify(store.doc)), n = completerJournal(copie, ctx.programme, store.doc.programmeId), debut = ctx.data.dateDebut;
    if (n || store.doc.debutMesures !== debut) store.modifier("journal", d => { completerJournal(d, ctx.programme, d.programmeId); d.debutMesures = debut; }, { annulable: false }); }
  // Une séance restée ouverte depuis plus de 4 h est close ; son bilan sera demandé par la carte « hier » (pas pendant une séance de groupe en cours)
  if (!(annuaire && annuaire.groupe)) { const closes = clotureAutomatique(JSON.parse(JSON.stringify(store.doc)), ctx.programme); if (closes.length) store.modifier("clôture automatique", d => clotureAutomatique(d, ctx.programme), { annulable: false }); }
  store.abonner(() => { cache.doc = null; majEcranAllume(); if ((store.doc.blocs || []).some(b => b.aRegenerer)) setTimeout(regenererBlocs, 0); synchroniserPrenom(); });   // ex. après une restauration
}
// Le prénom du profil suit dans l'annuaire (sélecteur, Mes grimpeurs)
function synchroniserPrenom() { const c = carnetActif(annuaire), p = (store.doc.profil && store.doc.profil.prenom) || "";
  if (c && p && c.prenom !== p) ctx.majAnnuaire(a => { carnetActif(a).prenom = p; }); }

// --- Démarrage ---
(async () => {
  // A3 : si le téléphone refuse d'enregistrer (stockage plein…), le dire tout de suite et proposer un export (au plus une fois par minute)
  let alerteStockage = 0;
  surErreurStockage = () => { if (Date.now() - alerteStockage < 60000) return; alerteStockage = Date.now();
    ctx.toast("⚠ Le téléphone n'a pas pu enregistrer (stockage plein ?). Exporte tes données maintenant.", null, { label: "Sauvegarde", action: () => ouvrir("sauvegarde") }); };
  // 8.70 (Q70) : l'annuaire des carnets ; sans annuaire, le téléphone n'a qu'un carnet, sous la clé d'avant (« doc »)
  stockage = await stockageParDefaut();
  let brut = null; try { brut = await stockage.get("carnets"); } catch { brut = null; }
  const cleActive = brut && Array.isArray(brut.carnets) ? ((brut.carnets.find(c => c.id === brut.actif) || brut.carnets[0] || {}).cle || "doc") : "doc";
  store = await ouvrirStore(adaptateurCarnet(stockage, cleActive), { surErreur: surErreurStockage });
  annuaire = lireAnnuaire(brut, store.doc);
  for (const c of annuaire.carnets) if (c.id !== annuaire.actif) { try { const d = await lireCarnet(stockage, c); if (d) autres.set(c.id, d); } catch (e) { console.error("Carnet illisible", c.id, e); } }
  preparerCarnet();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* demande facultative : l'iPhone n'efface alors plus le stockage de lui-même */ }
  document.documentElement.classList.toggle("grand", !!store.doc.reglages.grand);
  minuteur.configurer({ son: store.doc.reglages.son, quandFini: fini => { if (fini.type === "repos") ctx.toast("Repos terminé"); rendre(false); } });
  minuteur.restaurer();
  state.semaineVue = Math.max(1, semaineDe(ctx.data.dateDebut, ctx.aujourdhui()));
  // Ouverture : sur la séance en cours s'il y en a une, sinon sur le programme (sa carte « Aujourd'hui » mène à la séance du jour en un appui)
  { const enCours = ctx.programme.find(s => { const sa = store.doc.seances[s.id]; return sa && sa.debut && !sa.fin; });
    if (enCours) { state.vue = "seance"; state.seanceId = enCours.id; state.origine = "programme"; } else state.vue = "programme";
    // D1 : première ouverture du jour avec une séance prévue aujourd'hui (pas commencée, pas bonus) : on l'ouvre directement, une fois par jour
    const dejaUtilisee = Object.keys(store.doc.seances || {}).length > 0;               // une app neuve reste sur le Programme (sa carte « Restaurer… »)
    if (!enCours && dejaUtilisee) { const auj = ctx.aujourdhui(), duJour = ctx.programme.find(s => s.date === auj && !s.bonus && etatSeance(s, store.doc.seances[s.id] || {}, auj) === "aujourdhui");
      let deja = ""; try { deja = localStorage.getItem("grimpe-ouverture-auto") || ""; } catch { /* stockage indisponible : on n'ouvre pas */ deja = auj; }
      if (duJour && deja !== auj) { state.vue = "seance"; state.seanceId = duJour.id; state.origine = "programme"; try { localStorage.setItem("grimpe-ouverture-auto", auj); } catch { /* rien */ } } }
    if (estCoach(annuaire) && !enCours && state.vue !== "seance") state.vue = "grimpeurs";       // 8.70 : le coach arrive sur « Mes grimpeurs »
    if (estCoach(annuaire) && annuaire.groupe && annuaire.groupe.seances[annuaire.actif] && !enCours) { state.vue = "seance"; state.seanceId = annuaire.groupe.seances[annuaire.actif]; }
    if (!store.doc.accueilFait && !enCours && !estCoach(annuaire)) state.vue = "accueil"; }                // 8.60 (N28) : une app neuve s'ouvre sur le premier lancement
  rendre(true); majEcranAllume();
  regenererBlocs();
  verifierStyle();
  ctx.ouverture = Math.round(performance.now());                                   // temps jusqu'au premier écran (affiché dans Plus)
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const proposer = () => { if (navigator.serviceWorker.controller) $("bandeau").style.display = "block"; };
    navigator.serviceWorker.register("./sw.js").then(reg => { if (!reg) return; enregistrement = reg;
      if (reg.waiting) proposer();                                           // une version trouvée lors d'une ouverture précédente attend déjà
      reg.addEventListener("updatefound", () => { const w = reg.installing; w && w.addEventListener("statechange", () => { if (w.state === "installed") proposer(); }); }); })
      .catch(() => { /* navigation privée, ou hors ligne refusé : l'app marche quand même, sans mise à jour en arrière-plan */ });
    let avaitControleur = !!navigator.serviceWorker.controller;          // première installation : pas de rechargement
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (avaitControleur) location.reload(); avaitControleur = true; });
  }
})();
// La feuille de style doit être de la même version que les scripts (sinon : boutons blancs sur blanc, tuiles mal placées…).
// Si une ancienne copie est restée en cache : on vide le cache de l'app (jamais les données) et on recharge, une fois ; si ça ne suffit pas, on le dit.
function verifierStyle() {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--version-css").trim().replace(/["']/g, ""), cle = "grimpe-style-recharge";
    if (v === APP_VERSION) { sessionStorage.removeItem(cle); return; }
    if (sessionStorage.getItem(cle) === APP_VERSION || !navigator.onLine || !window.caches) {
      ctx.toast(`Mise à jour incomplète : la mise en page est d'une ancienne version (${v || "?"}). Vérifie que style.css a bien été envoyé avec la version ${APP_VERSION}, puis rouvre l'app.`); return; }
    sessionStorage.setItem(cle, APP_VERSION);
    caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).then(() => location.reload());
  } catch { /* au pire, la page reste comme elle est */ }
}
export { ctx };
