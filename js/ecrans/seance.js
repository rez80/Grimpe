// ecrans/seance.js — l'écran Séance, vu du mur : rien n'est demandé pendant la séance.
// Le plan se lit, un curseur dit où on en est, les voies se touchent, la douleur et la fin ont un bouton. C'est tout.
import { texteCot, texteEnSalle } from "../objectif.js";
import { h, si, classes, lier, ico, pictoProfil, pli, ouvert, liste as listeDeroulante } from "../html.js";
import { etapesSeance, dureeEtape, dureeSeance, etatSeance, discipline, reposDefaut, seanceARegler, activiteAffichee, nomSeance } from "../programme.js";
import { versionsDe, titreAction } from "../parseur.js";
import { sousFaitesListe } from "../suivi.js";
import { tentativeDe } from "../salles.js";
import { ouvrir as ouvrirEditeur } from "./editeur.js";
import { avertissements, reussi, marqueVoie, forme, parVoie, projets, causePrincipale, anonyme, tentatives as toutesTentatives } from "../analyse.js";
import { court, hm, hhmm, mmss, duree as dureeTexte, semaineDe, ajouterJours } from "../dates.js";
// Le passage lui-même, daté comme dans les calculs : il ne doit compter ni comme « avant lui » ni comme une réussite précédente
export const refPassage = (ctx, seanceId, t) => { const s = ctx.seance(seanceId), sa = ctx.saisie(seanceId); return t && { ...t, date: sa.dateReelle || (s && s.date) }; };
import { salleDe, profilHabituel, salleParDefautPour, retenirSalle, sallesPour, voiesEnPlace, hexDe, texteSur, libelleVoie, secteurDe, cotationDe, trierNiveaux, cotSalleDe, deuxCot, cotLibelle, cotesSalleProches } from "../salles.js";

export const GENRES = { echauffement: "Échauffement", securite: "Sécurité", facile: "Facile", effort: "Effort", recup: "Récupération" };
export const RES_LABEL = { ok: "Réussi", sec: "Avec sec", ko: "Échec" };
// Les mêmes mots partout : voie « Enchaînée · Avec sec · Échec », bloc « Réussi · Échec »
export const resLabel = t => t.res === "ok" ? (t.disc === "Bloc" ? "Réussi" : "Enchaînée") : RES_LABEL[t.res] || "";
export const choixResultat = disc => disc === "Bloc" ? [["ok", "✓ Réussi"], ["ko", "✗ Échec"]] : [["ok", "✓ Enchaînée"], ["sec", "Avec sec"], ["ko", "✗ Échec"]];
const FORMES = { bien: { doigts: 5, coudes: 5, epaules: 5, energie: 5, motivation: 5 }, moyen: { doigts: 3, coudes: 3, epaules: 3, energie: 4, motivation: 4 } };

// --- Sélection de la séance affichée ---
export function courant(ctx) {
  const P = ctx.programme, { state } = ctx;
  if (state.seanceId && P.some(s => s.id === state.seanceId)) return P.find(s => s.id === state.seanceId);
  const auj = ctx.aujourdhui();
  const s = P.find(s => { const sa = ctx.saisie(s.id); return sa.debut && !sa.fin; }) || P.find(s => s.date === auj && !ctx.saisie(s.id).fin) || P.find(s => s.date >= auj) || P[P.length - 1];
  if (s) state.seanceId = s.id;
  return s;
}
// A10 : le temps de la séance (« 42 min · fin ≈ 20:10 »), recalculé chaque minute par app.js sans redessiner l'écran
export const texteChrono = (debut, pause, duree) => { const ecoule = (Date.now() - debut - pause) / 1000; return `${hm(ecoule)} · fin ≈ ${hhmm(Date.now() + Math.max(0, duree - ecoule) * 1000)}`; };
export const texteFin = (debut, pause, duree) => { const ecoule = (Date.now() - debut - pause) / 1000; return `fin ≈ ${hhmm(Date.now() + Math.max(0, duree - ecoule) * 1000)}`; };
// R3 : le début de l'étape en cours (retenu à chaque changement d'étape, voir suivreEtape) ; sinon le début de la séance
export const debutEtape = (sa, e) => sa.etapeDepuis && sa.etapeDepuis.k === e.k ? sa.etapeDepuis.t : sa.debut;
// Appelé après chaque modification d'une séance (app.js) : si l'étape en cours a changé, on note l'heure
export function suivreEtape(s, sa) {
  if (!s || !sa || !sa.debut || sa.fin || sa.mode === "noter") return;
  const c = etapeCourante(sa, etapesSeance(s, sa));
  if (c && (!sa.etapeDepuis || sa.etapeDepuis.k !== c.k)) sa.etapeDepuis = { k: c.k, t: Date.now() };
}
// R1 : la consigne qui parle d'une étape : sa cote, un de ses exercices, ou un mot du titre (6 lettres ou plus)
export const actives = etapes => etapes.filter(e => e.type !== "info");
// Une étape se coche (case ✓) ; une action répétée hors grimpe se compte en ronds (2/3) ; une étape de grimpe est faite quand on la coche
// ou quand tous ses passages sont notés. Rien n'est obligatoire : c'est un repère, les analyses n'en dépendent pas.
// Les sous-étapes d'une routine (échauffement…) : on les fait une par une
export const sousEtapes = (ctx, e) => e.type === "routine" ? ctx.data.routines.filter(r => r.routine === e.nom) : [];
export const avecRonds = e => e.type === "action" && !e.grimpe && e.n > 1;
export const nbNotes = (sa, e) => (sa.tentatives || []).filter(t => t.k === e.k).length;
export const nbFait = (sa, e) => Math.max(0, (sa.faites || {})[e.k] || 0);
// faites[k] = -1 : décochée à la main, même si tous ses passages sont notés
export const etapeFinie = (sa, e) => { const f = (sa.faites || {})[e.k]; if (f === -1) return false;
  return avecRonds(e) ? nbFait(sa, e) >= e.n : nbFait(sa, e) >= 1 || (!!e.grimpe && nbNotes(sa, e) >= e.n * Math.max(1, e.serie || 1)); };
// Étape passée avec « Suivante » sans être faite : « sautée » (ou « arrêtée » si son compteur était entamé)
export const etapeSautee = (sa, e) => !etapeFinie(sa, e) && !!(sa.sautees || {})[e.k];
const entamee = (sa, e) => nbFait(sa, e) > 0 || nbNotes(sa, e) > 0 || ((sa.sous || {})[e.k] || 0) > 0;
// R61 (8.48) : pendant la séance, une étape passée avec « Plus tard » reste à faire (« plus tard ») ; après la séance, elle est « sautée »
const libSautee = (sa, e) => { const mot = sa.debut && !sa.fin ? "plus tard" : entamee(sa, e) ? "arrêtée" : "sautée";
  return entamee(sa, e) ? `${avecRonds(e) ? `${nbFait(sa, e)}/${e.n}` : e.grimpe ? `${nbNotes(sa, e)}/${e.n * Math.max(1, e.serie || 1)}` : `${(sa.sous || {})[e.k] || 0} sous-étape${((sa.sous || {})[e.k] || 0) > 1 ? "s" : ""}`} · ${mot}` : mot; };
// L'étape en cours : celle désignée (« J'en suis là », « Suivant »), sinon la première pas encore faite
export function etapeCourante(sa, etapes) { const a = actives(etapes); if (!a.length) return null; return a.find(e => e.k === sa.curseur) || a.find(e => !etapeFinie(sa, e)) || a[a.length - 1]; }
// La prochaine étape pas encore faite après « k » ; R61 (8.48) : après la dernière, on revient aux étapes laissées « plus tard »
function prochaineApres(sa, etapes, k) { const a = actives(etapes), i = a.findIndex(e => e.k === k); return a.slice(i + 1).find(e => !etapeFinie(sa, e)) || a.slice(0, Math.max(0, i)).find(e => !etapeFinie(sa, e)) || null; }
// Avancer le curseur après « k » (ou vers une étape laissée) ; s'il ne reste rien à faire, il reste sur « k »
const avancer = (x, etapes, k) => { const p = prochaineApres(x, etapes, k); x.curseur = p ? p.k : k; };
const etapeSuivante = (sa, etapes) => { const c = etapeCourante(sa, etapes); return c ? prochaineApres(sa, etapes, c.k) : null; };
// La salle de la séance : celle choisie (« » = salle inconnue, voulu), sinon la salle par défaut — même règle en voie et en bloc
export const salleCourante = (ctx, s, sa, disc) => salleDe(ctx.doc, sa.salle !== undefined ? sa.salle : salleParDefautPour(ctx.doc, disc));
const dureeReelle = sa => sa.duree != null ? sa.duree * 60 : (sa.fin - sa.debut - (sa.pauseTotale || 0)) / 1000;

export function rendre(ctx) {
  const s = courant(ctx);
  if (!s) return { html: h`<p class="carte">Aucune séance dans le programme.</p>`, titre: "Séance" };
  const sa = ctx.saisie(s.id), { data, doc, state } = ctx, auj = ctx.aujourdhui();
  salleTexte = { Bloc: salleCourante(ctx, s, sa, "Bloc"), Voie: salleCourante(ctx, s, sa, "Voie") }; echTexte = data.echelles || {};
  const etapes = etapesSeance(s, sa), versions = versionsDe(s.contenu), etat = etatSeance(s, sa, auj), disc = discipline(s, sa);
  const enCours = etat === "encours", avant = !sa.debut && !sa.fin && etat !== "sautee", estGrimpe = ["Voie", "Bloc"].includes(disc);
  const duree = dureeSeance(s, etapes, data, doc.reglages), courante = etapeCourante(sa, etapes);
  let out = h``;

  // Feux verts tout juste atteints : une carte, une fois
  for (const f of ctx.bilan.nouveauxFeux) out = h`${out}<div class="carte feu-carte"><div><b><span class="feu-pt ok"></span> Feu vert : ${texteCot(ctx, f.titre)}</b><br><span class="petit">${f.criteres.map(c => `${texteCot(ctx, c.t)} : ${c.val}${c.pct ? " %" : ""}`).join(" · ")}</span></div><button data-act="feuVu" data-id="${f.id}">Vu !</button></div>`;
  // Bandeau
  const sousTitre = sa.fin ? `✓ Faite en ${hm(dureeReelle(sa))} · prévu ≈ ${hm(duree)}` : etat === "sautee" ? `Sautée${sa.raison ? " · " + sa.raison : ""}` : `≈ ${hm(duree)} · ${actives(etapes).length} étapes${s.date === auj || etat === "aujourdhui" ? ` · fin vers ${hhmm(Date.now() + duree * 1000)}` : ""}`;   // R7 : l'heure de fin estimée
  const theme = etapes.find(e => e.type === "info" && /^thème/i.test(e.texte));
  const nom = activiteAffichee(s, sa);
  // Consignes : toujours tout en haut (au-dessus du bandeau ou de « En cours ») ; ouvertes avant la séance, repliées en une ligne pendant
  const inf = etapes.filter(e => e.type === "info" && !/^thème/i.test(e.texte));
  const apercu = inf.length ? inf[0].texte.replace(/[{}«»]/g, "").slice(0, 48) + (inf[0].texte.length > 48 || inf.length > 1 ? "…" : "") : "aucune";
  // R55 (8.44) : les consignes en une ligne compacte (« ⓘ Consigne : début du texte… ») ; un appui déplie le texte complet
  const cleCons = `cons-${s.id}`, consOuv = ctx.state.ouverts.has(cleCons);
  const consignes = () => !inf.length ? "" : h`<div class="consigne-ligne ${consOuv ? "ouverte" : ""}"><button class="consigne-tete" data-act="plier" data-k="${cleCons}" aria-expanded="${String(consOuv)}">${ico("consignes")}<span class="consigne-txt"><b>Consigne${inf.length > 1 ? `s · ${inf.length}` : ""}</b>${consOuv ? "" : ` : ${apercu}`}</span><span class="consigne-fleche" aria-hidden="true">${consOuv ? "▾" : "▸"}</span></button>${si(consOuv, () => h`<div class="consignes">${inf.map(e => h`<div class="info">${lier(e.texte, data.exercices)}</div>`)}</div>`)}</div>`;
  const averts = avertissements(s, ctx.programme, doc), fj = forme(sa, data.params);
  const blocAverts = () => { let o = h``; for (const a of averts) o = h`${o}<div class="avert">${ico("alerte")} ${a}</div>`;
    const allegee = versions.findIndex(v => /allég|léger|legere|court|récup/i.test(v));
    if (avant && allegee >= 0 && allegee !== (sa.version || 0) && (averts.length || fj === "rouge")) o = h`${o}<div class="avert">Il existe une version « ${versions[allegee]} » : <button class="petit-btn" data-act="version" data-n="${allegee}">la prendre aujourd'hui</button></div>`;
    return o; };

  // Plan de séance : dans la carte colorée, repliable comme le détail (ouvert avant la séance, replié pendant)
  const faites = actives(etapes).filter(e => etapeFinie(sa, e)).length;
  const planInt = (cle, def) => h`<div class="plan-int plan-panneau">${pliPlan(cle, def)}</div>`;   // A26 (8.49) : « ✎ Plan » retiré, l'éditeur s'ouvre par Options › Modifier le plan
  const pliPlan = (cle, def) => pli(cle, def, "Plan de séance", () => h`<div class="detail-cadre plan-cadre"><div class="etapes">
    ${actives(etapes).map((e, n) => ligneEtape(ctx, s, sa, e, n + 1, enCours && courante && courante.k === e.k, enCours))}
    ${si(s.libre && !etapes.length, h`<p class="petit">Séance libre : note simplement ce que tu fais.</p>`)}</div></div>`,
    { resume: sa.debut ? `${faites}/${actives(etapes).length} faites${(n => n ? ` · ${n} sautée${n > 1 ? "s" : ""}` : "")(actives(etapes).filter(e => etapeSautee(sa, e)).length)}` : `${actives(etapes).length} étapes`, classe: "pli-maintenant pli-plan-int" });
  // La salle du jour : une liste déroulante en tête de la carte colorée (séances de grimpe)
  const choixSalleListe = () => { if (!estGrimpe) return ""; const sc = salleCourante(ctx, s, sa, disc);
    // A14 (8.45) : la salle n'est plus une liste pleine largeur, mais un mot dans la ligne (« Verviers ▾ ») qui ouvre la fenêtre de choix
    return h`<button class="salle-lien" data-act="choixSalleOuvrir" aria-label="Changer de salle">${sc ? sc.nom : "Salle inconnue"} ▾</button>`; };

  if (!enCours) {
    // Avant ou après : la bannière dans la couleur de l'activité (salle, plan dedans), les consignes au-dessus
    out = h`${out}${consignes()}<div class="bandeau-seance"><div class="titre-seance"><h1>${s.phase || nomSeance(s, sa)}${s.libre ? " · séance créée" : ""}</h1></div><div class="phase">${s.modifie ? "modifiée" : ""}${s.dateFixee ? ` · déplacée (prévue ${court(s.datePrevue)})` : ""}${sa.dateReelle && sa.dateReelle !== s.date ? ` · faite ${court(sa.dateReelle)} (prévue ${court(s.date)})` : ""}</div>
      ${frise(ctx, s, sa, etapes, null)}<div class="sous-titre">${sousTitre}${si(estGrimpe, () => h` · ${choixSalleListe()}`)}</div>
      ${theme ? h`<div class="theme">${ico("cible")} ${lier(theme.texte.replace(/^thème[^:]*:\s*/i, ""), data.exercices)}</div>` : ""}
      ${si(avant && versions.length > 1, h`<div class="segment blanc">${versions.map((v, n) => h`<button data-act="version" data-n="${n}" class="${(sa.version || 0) === n ? "choisi" : ""}">${v.replace(/\s*\(.*\)\s*$/, "")}</button>`)}</div>`)}
      ${si(sa.fin && etat === "faite", () => resumeFaite(sa, disc, actives(etapes)))}
      ${si(etat === "abilan", h`<button class="gros blanc" data-act="bilanOuvrir">Donner le bilan</button>`)}
      ${si(actives(etapes).length || s.libre, () => planInt("plan-seance", avant || !!sa.fin))}
      ${si(avant, h`<div class="liens-bandeau"><button class="petit-blanc" data-act="sauterOuvrir">Sautée</button><button class="petit-blanc" data-act="bilanOuvrir">Déjà faite</button></div>`)}
    </div>${blocAverts()}
    ${si(avant, h`<div class="barre-seance barre-depart" data-activite="${nom}"><div class="bs-ligne bs-etape${estGrimpe ? "" : " seul"}"><button class="btn-fait btn-commencer" data-act="demarrer">${ico("play")} Commencer</button>${si(estGrimpe, h`<button class="btn-suivante" data-act="demarrerNoter"><span>${ico("play")} Noter seulement</span><span class="suiv-titre">passages, bilan plus tard</span></button>`)}</div></div>`)}`;
  } else if (sa.mode === "noter") {
    // N1 (8.38) : « Noter seulement » — séance accompagnée : pas de plan, de frise ni de minuteur. Les cotes de la salle autour
    // de ton niveau, ✓ · sec · ✗ en un appui (sans fenêtre de précisions), et « Aujourd'hui » pour ne rien oublier.
    const dS = discSaisie(ctx, s, sa), salle0 = salleCourante(ctx, s, sa, disc), salleS = salleCourante(ctx, s, sa, dS);
    const T = sa.tentatives || [], nOk = T.filter(reussi).length, vueAF = state.ouverts.has(cleAFaire(s)), nAF = nbAFaire(ctx, s, sa);
    // R59 (8.48) : « À faire · 2/7 › » montre la liste du jour à la place des cotes, sans quitter « Noter seulement » ; « ‹ Noter » revient
    const btnAF = vueAF ? h`<button class="btn-voile" data-act="afaireFermer">‹ Noter</button>` : h`<button class="btn-voile" data-act="afaireOuvrir">${nAF.n ? `À faire · ${nAF.faits}/${nAF.n} ›` : "À faire ›"}</button>`;
    // R67 (8.48) : la cote d'un exercice déplié dans « À faire » passe en tête
    const cotAF = (state.cotAFaire || {})[s.id], cotesN = cotesNoter(ctx, s, sa, dS), enTete = cotAF && cotAF.disc === dS ? cotAF.cot : null;
    out = h`${out}${consignes()}<div class="carte encours noter-seul" data-activite="${nom}">
      <div class="encours-tete"><span class="encours-nom"><b>${vueAF ? "À faire aujourd'hui" : "Noter seulement"}</b> <span class="petit">· ${dS}</span></span>${btnAF}</div>
      <div class="encours-temps">${choixSalleListe()}</div>
      <div class="ec-chrono"><span class="ec-ch-g"><span class="petit">Séance</span><b data-temps-depuis="${sa.debut}" data-temps-pause="${sa.pauseTotale || 0}">${hm((Date.now() - sa.debut - (sa.pauseTotale || 0)) / 1000)}</b></span>
        ${boutonRepos(ctx, s, dS)}
        <span class="ec-ch-d"><span class="petit">Passages</span><b>${T.length}${T.length ? h` <small>· ${nOk} ✓</small>` : ""}</b></span></div>
      ${si(!vueAF, () => choixDisc(ctx, s, sa, salle0))}
    </div>
    ${vueAF ? listeAFaire(ctx, s, sa) : estGrimpe ? h`${blocSecteur(ctx, s, sa, salleS, dS)}<p class="petit noter-aide">Sans bloc précis · un appui = un passage</p>
    <div class="noter-seul-cotes">${enTete ? lignesCotes(ctx, s, sa, dS, [enTete]) : ""}${lignesCotes(ctx, s, sa, dS, cotesN.filter(c => c !== enTete))}</div>
    <div class="voies-outils noter-seul-outils"><button class="petit-btn btn-ajout" data-act="rapideAutre">+ Cote</button>${si(salleS, h`<button class="petit-btn btn-ajout" data-act="nouvelleVoieOuvrir">+ ${dS === "Bloc" ? "Bloc" : "Voie"}</button>`)}<button class="petit-btn" data-act="noterOuvrir">Autres…</button></div>
    ${mesBlocsDuJour(ctx, s, sa)}` : ""}
    <div class="barre-seance" data-activite="${nom}"><div class="bs-ligne"><button class="contour-orange" data-act="douleurOuvrir">${ico("alerte")} Douleur</button><button class="fin-seance" data-act="bilanOuvrir">${ico("stop")} Fin de séance</button></div></div>`;
  } else {
    // Pendant (8.38, S1) : le plan EST l'écran. En haut, la séance (salle, temps, forme, frise) ; puis les étapes faites, regroupées
    // en une ligne ; l'étape en cours dépliée à sa place (détail, repos, sous-étapes, cotes) ; la suite, une ligne par étape
    // (un appui : aperçu avec « Y aller ») ; en bas, toujours à la même place, ✓ Fait | Suivante puis Douleur | Fin de séance.
    const suivante = etapeSuivante(sa, etapes), act = actives(etapes);
    const toutFait = act.every(e => etapeFinie(sa, e));
    const emoji = fj && ["vert", "orange", "rouge"].includes(fj) ? h`<i class="pt-forme ${fj}" aria-hidden="true"></i>` : "";          // H31 (8.45) : le point de couleur de la forme, comme dans Progrès
    const cour = toutFait ? null : courante;
    const t0 = cour ? debutEtape(sa, cour) : 0, dEtape = cour ? dureeEtape(cour, s, data, doc.reglages) : 0;      // R3 : début et durée prévue de l'étape en cours
    const passees = act.filter(e => (etapeFinie(sa, e) || etapeSautee(sa, e)) && !(cour && cour.k === e.k)), nSaut = passees.filter(e => etapeSautee(sa, e)).length;
    const aVenir = act.filter(e => !(cour && cour.k === e.k) && !passees.includes(e));
    const numDe = e => act.indexOf(e) + 1, genreDe = e => e.type === "routine" ? e.genre || "echauffement" : e.genre;
    let barreHaut = "", coeur = "";
    if (!cour) {
      coeur = h`<div class="carte ec-toutfait"><b>✓ Toutes les étapes sont faites</b><span class="petit">Bravo ! Il reste le bilan : effort, douleur, et ce que tu as grimpé.</span>
        <button class="gros principal" data-act="bilanOuvrir">${ico("stop")} Terminer la séance</button></div>`;
    } else {
      const sous = sousEtapes(ctx, cour), fSous = sousFaitesListe(sa, cour.k, sous.length), nSous = fSous.length, ssc = sousEnCours(ctx, sa, cour), iSous = ssc ? ssc.i : 0, finie = etapeFinie(sa, cour);
      const cible = cour.grimpe ? cour.n * Math.max(1, cour.serie || 1) : 0, notes = cour.grimpe ? nbNotes(sa, cour) : 0;
      const liste = estListe(ctx, cour), notesK = nbNotes(sa, cour);
      const compteur = avecRonds(cour) ? `${nbFait(sa, cour)}/${cour.n}` : cour.grimpe ? `${notes}/${cible} notés` : liste ? "" : sous.length > 1 ? `${Math.min(nSous, sous.length)}/${sous.length}` : cour.type === "action" && cour.n > 1 ? `× ${cour.n}` : notesK ? `${notesK} noté${notesK > 1 ? "s" : ""}` : "";
      const enSous = sous.length > 1 && nSous < sous.length && !liste;
      const cibSs = enSous && etapeGrimpe(ctx, sa, cour) ? cibleSous(sous[iSous], discipline(s, sa)) : null, notesSs = enSous ? (sa.tentatives || []).filter(x => x.k === cour.k && x.sous === iSous).length : 0;
      const duree1 = dureeEtape(cour, s, data, doc.reglages);
      // S6 : une routine montre ses sous-étapes en liste, la sous-étape en cours encadrée (avec ses passages notés)
      // R23 (8.41) : le nom d'une sous-étape ouvre sa fiche (ⓘ) s'il y en a une ; un appui sur la ligne montre ce qu'il faut faire
      // Q12 (8.48) : le numéro d'une sous-étape est une case (✓) : on coche dans l'ordre qu'on veut
      const listeSous = enSous ? h`<ol class="ss-liste">${sous.map((x, i) => { const fait = fSous.includes(i), ici = i === iSous; return h`<li class="${classes(fait && "ss-fait", ici && "ss-ici")}"><span class="ss-ligne" data-act="plier" data-k="ss${cour.k}-${i}"><button class="ss-num ss-case" data-act="sousCocher" data-k="${cour.k}" data-i="${i}" data-m="${sous.length}" aria-label="${fait ? "Décocher" : "Marquer faite"} : ${x.etape}">${fait ? "✓" : i + 1}</button>${nomFiche(x.etape, data.exercices)}${x.duree ? h` <span class="petit">${hm(x.duree)}</span>` : ""}${ici && (cibSs || notesSs) ? h` <span class="ss-notes">${cibSs ? `${notesSs}/${cibSs} notés` : `${notesSs} noté${notesSs > 1 ? "s" : ""}`}</span>` : ""}</span>${si((ici || state.ouverts.has(`ss${cour.k}-${i}`)) && x.quoi, () => h`<span class="petit ss-quoi">${lier(x.quoi, data.exercices)}</span>`)}</li>`; })}</ol>` : "";
      coeur = h`<section class="carte encours ec-courante genre-${genreDe(cour)}" data-activite="${nom}" data-k="${cour.k}" data-sous="${enSous ? nSous : ""}" aria-label="Étape en cours">
        <div class="ec-tete"><span class="genre genre-${genreDe(cour)}"></span><b class="ec-titre">${titreDe(cour)}</b><span class="ec-compteur">${[compteur, hm(duree1)].filter(Boolean).join(" · ")}</span></div>
        ${(() => { // R10 (8.40) : l'avancement de l'étape — passages notés, ronds, sous-étapes, sinon le temps passé sur le temps prévu
          const r = cour.grimpe && cible ? notes / cible : avecRonds(cour) ? nbFait(sa, cour) / cour.n : enSous ? nSous / sous.length : null;
          return r !== null ? h`<div class="ec-prog" aria-hidden="true"><i style="width:${Math.round(100 * Math.min(1, r))}%"></i></div>`
            : h`<div class="ec-prog temps" aria-hidden="true"><i data-remplir="${t0}" data-remplir-duree="${duree1}" style="width:${Math.min(100, Math.round(100 * (Date.now() - t0) / 1000 / Math.max(60, duree1)))}%"></i></div>`; })()}
        ${liste ? h`<ul class="liste-verif">${sous.map(x => h`<li>${nomFiche(x.etape, data.exercices)}${x.quoi ? h` <span class="petit">${x.quoi}</span>` : ""}</li>`)}</ul>` : enSous ? listeSous : cour.type === "action" ? h`<div class="ec-detail">${detailEtape(ctx, cour)}</div>` : ""}
        ${(o => String(o).trim() ? h`<div class="boutons-maintenant ec-outils">${o}</div>` : "")(boutonsEtape(ctx, s, sa, cour, true))}
        ${si(estGrimpe, () => zoneNoter(ctx, s, sa, cour))}
      </section>`;
      // En bas, toujours à la même place : « ✓ Fait » à gauche (compte une fois : ronds, sous-étapes), « Suivante » à droite
      const gauche = avecRonds(cour) && nbFait(sa, cour) < cour.n ? h`<button class="btn-fait" data-act="rond" data-k="${cour.k}" data-i="${nbFait(sa, cour)}">✓ Fait · ${nbFait(sa, cour) + 1}/${cour.n}</button>`
        : enSous ? h`<button class="btn-fait" data-act="sousFait" data-k="${cour.k}" data-m="${sous.length}">✓ Fait · ${nSous + 1}/${sous.length}</button>`
        : cour.grimpe && cour.grimpe.cot && notes < cible && !finie ? h`<button class="btn-fait" data-act="noterRapide" data-disc="${cour.grimpe.disc}" data-cot="${cour.grimpe.cot}" data-res="ok">✓ Fait · ${notes + 1}/${cible}</button>`
        : finie ? h`<button class="btn-fait" disabled>✓ Faite</button>`
        : h`<button class="btn-fait" data-act="${suivante ? "suivant" : "suivantFin"}">✓ Fait</button>`;
      // R61 (8.48) : « Plus tard › » garde l'étape à faire ; quand la suite est une étape laissée, le bouton le dit (« Laissée : 3 › »)
      const droite = suivante ? h`<button class="btn-suivante" data-act="passer"><span>${numDe(suivante) < numDe(cour) ? `Laissée : ${numDe(suivante)} ›` : "Plus tard ›"}</span><span class="suiv-titre">${titreDe(suivante)}</span></button>`
        : h`<button class="btn-suivante" data-act="bilanOuvrir"><span>Terminer ›</span><span class="suiv-titre">bilan de la séance</span></button>`;
      barreHaut = h`<div class="bs-ligne bs-etape">${gauche}${droite}</div>`;
    }
    // S4 : la suite, une ligne par étape ; un appui l'ouvre en aperçu (détail) avec « Y aller › » et « Fermer »
    const ligneAVenir = e => state.apercu === `${s.id}|${e.k}` ? h`<section class="carte ec-apercu genre-${genreDe(e)}" aria-label="Aperçu d'une étape à venir">
        <div class="ec-avenir-ligne"><span class="num">${numDe(e)}</span><b class="titre">${titreDe(e)}${e.type === "action" && e.n > 1 ? h` <span class="petit">× ${e.n}</span>` : ""}</b><span class="petit duree">${hm(dureeEtape(e, s, data, doc.reglages))}</span></div>
        <div class="ec-detail">${detailEtape(ctx, e)}</div>
        <div class="ec-apercu-actions"><button class="petit-btn" data-act="apercuFermer">Fermer</button><button class="petit-btn btn-aller" data-act="allerA" data-k="${e.k}">Y aller ›</button></div></section>`
      : h`<button class="carte ec-avenir genre-${genreDe(e)}" data-act="apercu" data-k="${e.k}"><span class="num">${numDe(e)}</span><span class="titre">${titreDe(e)}</span>${e.type === "action" && e.n > 1 ? h`<span class="petit fois">× ${e.n}</span>` : ""}<span class="petit duree">${hm(dureeEtape(e, s, data, doc.reglages))}</span></button>`;
    // R41 + R42 (8.42) : le plan reste dans la carte de la séance, sur un panneau blanc, dans son ordre : les étapes passées à leur
    // place (✓ ou ⤼ ; au-delà de 3, les plus anciennes repliées en une ligne), l'étape en cours dépliée, la suite en lignes.
    const posCour = cour ? numDe(cour) : Infinity, anciennes = passees.filter(e => numDe(e) < posCour), replier = anciennes.length > 3 ? anciennes.slice(0, anciennes.length - 3) : [];
    const cleF = `faites-${s.id}`, voirF = state.ouverts.has(cleF);
    let lignes = replier.length ? h`<button class="pp-faites" data-act="plier" data-k="${cleF}" aria-expanded="${voirF ? "true" : "false"}"><span class="ok-coche">✓</span> Étapes ${numDe(replier[0])} à ${numDe(replier[replier.length - 1])} passées <span class="pli-fleche">${voirF ? "▾" : "▸"}</span></button>` : h``;
    for (const e of act) {
      if (!voirF && replier.includes(e)) continue;
      lignes = h`${lignes}${cour && e.k === cour.k ? coeur : passees.includes(e) ? ligneEtape(ctx, s, sa, e, numDe(e), false, true) : ligneAVenir(e)}`;
    }
    if (!cour) lignes = h`${lignes}${coeur}`;
    const planEnCours = h`<div class="plan-panneau plan-encours"><div class="plan-cadre etapes">${lignes}</div>
      ${si(s.libre && !act.length, h`<p class="petit">Séance libre : note simplement ce que tu fais.</p>`)}
      </div>`;
    // R3 (8.40) : le temps de la séance en grand, l'étape (numéro et temps passé) à droite ; la frise se remplit sur l'étape en cours
    out = h`${out}${consignes()}<div class="carte encours ec-tete-seance" data-activite="${nom}">
      <div class="encours-tete"><span class="encours-nom">${sa.recup && emoji ? h`<span class="forme-choisie" aria-label="Forme du jour">${emoji}</span> ` : ""}<b>${s.phase || nomSeance(s, sa)}</b></span>${choixSalleListe()}</div>
      <div class="ec-chrono"><span class="ec-ch-g"><span class="petit">Séance</span><b data-temps-depuis="${sa.debut}" data-temps-pause="${sa.pauseTotale || 0}">${hm((Date.now() - sa.debut - (sa.pauseTotale || 0)) / 1000)}</b></span>
        ${cour ? h`<span class="ec-ch-d"><span class="petit">Étape ${numDe(cour)}/${act.length}</span><b><span data-temps-depuis="${t0}">${hm((Date.now() - t0) / 1000)}</span>${dEtape ? h` <small>/ ${Math.max(1, Math.round(dEtape / 60))}</small>` : ""}</b></span>` : h`<span class="ec-ch-d"><span class="petit">Étapes</span><b>✓ ${act.length}/${act.length}</b></span>`}</div>
      ${frise(ctx, s, sa, etapes, cour, cour ? { t0, duree: dEtape } : null)}
      <div class="encours-temps"><span class="petit" data-fin-debut="${sa.debut}" data-fin-pause="${sa.pauseTotale || 0}" data-fin-duree="${duree}">${texteFin(sa.debut, sa.pauseTotale || 0, duree)}</span>${si(!sa.recup, h`<span class="forme-mini"><span class="petit">Forme ?</span><button data-act="forme" data-f="bien" aria-label="Bien"><i class="pt-forme vert" aria-hidden="true"></i></button><button data-act="forme" data-f="moyen" aria-label="Moyen"><i class="pt-forme orange" aria-hidden="true"></i></button><button data-act="forme" data-f="pastop" aria-label="Pas top"><i class="pt-forme rouge" aria-hidden="true"></i></button></span>`)}</div>
    ${planEnCours}</div>${blocAverts()}
    <div class="barre-seance" data-activite="${nom}">${barreHaut}<div class="bs-ligne"><button class="contour-orange" data-act="douleurOuvrir">${ico("alerte")} Douleur</button><button class="fin-seance" data-act="bilanOuvrir">${ico("stop")} Fin de séance</button></div></div>`;
  }

  // Résumé après la séance
  // R46 (8.42) : le résumé d'une séance faite est en tête de sa carte (resumeFaite)
  if (etat === "sautee") out = h`${out}<p class="petit centre">Séance sautée · <button class="petit-btn" data-act="desauter">annuler</button></p>`;

  // Les passages du jour (repliés) : pour les revoir et les corriger
  if (((sa.tentatives || []).length || (sa.fin && estGrimpe)) && !(enCours && sa.mode === "noter")) out = h`${out}${carteJour(ctx, s, sa, disc)}`;

  if (s.libre || s.copie) out = h`${out}<button class="gros contour danger" data-act="supprimerLibre">Supprimer cette séance</button>`;
  return { html: out, titre: h`<b>${court(sa.dateReelle || s.date)}</b> · ${nomSeance(s, sa)}`, fleches: true, menu: true, activite: disc === "Bloc" ? "Bloc" : s.activite, infos: "", glisser: !enCours };
}

// R46 (8.42) : après la séance, le résumé est en tête de la carte : durée, étapes faites, effort, douleur, réussites
function resumeFaite(sa, disc, act) {
  const t = sa.tentatives || [], ok = t.filter(reussi).length, nF = act.filter(e => etapeFinie(sa, e)).length;
  const case_ = (v, l) => h`<div class="rf-case"><b>${v}</b><span>${l}</span></div>`;
  return h`<div class="resume-faite"><div class="rf-cases">${act.length ? case_(`${nF}/${act.length}`, "étapes") : ""}${case_(sa.effort ?? "—", "effort")}${case_(sa.douleur && sa.douleur.apres ? `${sa.douleur.apres}` : "0", "douleur")}${t.length ? case_(`${ok}/${t.length}`, disc === "Bloc" ? "blocs réussis" : "voies réussies") : ""}</div>
    ${sa.notes ? h`<p class="rf-notes">« ${sa.notes} »</p>` : ""}
    <div class="liens-bandeau"><button class="petit-blanc" data-act="bilanOuvrir">✎ Bilan</button></div></div>`;
}

// Boutons d'une étape : repos, chrono, fractions, guidée (jamais de case à cocher)
function boutonsEtape(ctx, s, sa, e, grands) {
  const { data, doc } = ctx, repos = e.repos ?? reposDefaut(doc.reglages, s.activite);
  return h`${si(e.type === "routine" && data.routines.some(r => r.routine === e.nom && r.duree), h`<button data-act="guide" data-k="${e.k}">${ico("play")} Chrono</button>`)}
    ${si(e.chrono, h`<button data-act="chrono" data-k="${e.k}">${ico("play")} ${dureeTexte(e.chrono || 0)}</button>`)}
    ${si(e.fractions, h`<button data-act="fractions" data-k="${e.k}">${ico("play")} Fractions</button>`)}
    ${si(e.type === "action" && (e.repos || e.grimpe) && repos > 0, h`<button data-act="repos" data-k="${e.k}">${ico("repos")} Repos ${dureeTexte(repos)}</button>`)}
    ${si(grands && doc.reglages.raccourciRepos && e.type === "action" && (e.repos || e.grimpe) && repos > 0, h`<a class="bouton" href="shortcuts://run-shortcut?name=${encodeURIComponent(doc.reglages.raccourciRepos)}&input=text&text=${repos}">${ico("cloche")} iPhone</a>`)}`;
}

// Une cible « bloc 5 » affiche aussi son équivalent dans la salle du jour : « 3 · ≈ 5 »
function badgeCot(ctx, g) { const s = courant(ctx), sa = s ? ctx.saisie(s.id) : {}, salle = s ? salleCourante(ctx, s, sa, g.disc) : null; echTexte = ctx.data.echelles || {}; return cotProche(salle, g.disc, g.cot); }
// N19 (8.56) : « Bloc niveau 6A » s'écrit dans la cotation de la salle du jour (« Bloc 5 · ≈ 6A+ ») ; une cotation que la salle n'a pas prend la plus proche au-dessus
let salleTexte = { Bloc: null, Voie: null }, echTexte = {};
const NIVEAU_TXT = /\b(Blocs?|blocs?|Voies?|voies?) (niveau )?[0-9]/;      // le texte dit déjà la cotation : pas de badge en double
const cotProche = (salle, disc, cot) => { const p = cotesSalleProches(salle, disc, cot, echTexte[disc] || []); return deuxCot(salle, disc, "", p.length > 1 ? p[1] : p[0]); };
// 8.57 (« harmonise tout ») : aussi « bloc 6A+ », « Dévers en 5+ », « voie 5c » (texteEnSalle, objectif.js), dans la salle du jour
export const avecCot = t => texteEnSalle(null, null, t, { salles: (d, c) => cotProche(salleTexte[d], d, c) });
const titreDe = e => e.type === "routine" ? e.nom : avecCot(titreAction(e));
// R23 (8.41) : le nom d'une sous-étape de routine, avec ⓘ s'il existe une fiche du même nom dans la Bibliothèque
export function nomFiche(nom, exercices) { const n = String(nom || "").toLowerCase(), k = exercices.findIndex(x => x.nom.toLowerCase() === n || (x.base && x.base.toLowerCase() === n));
  return k === -1 ? h`<b>${nom}</b>` : h`<button class="exo exo-titre" data-act="ficheExo" data-k="${k}">${exercices[k].nom} ⓘ</button>`; }
function detailEtape(ctx, e) { const { data } = ctx;
  return e.type === "routine" ? h`<ol class="routine">${data.routines.filter(r => r.routine === e.nom).map(r => h`<li>${nomFiche(r.etape, data.exercices)}${r.duree ? h` <span class="petit">${hm(r.duree)}</span>` : ""}<div class="petit">${lier(r.quoi, data.exercices)}</div></li>`)}</ol>`
    : h`<div class="texte">${e.n > 1 ? h`<b>${e.n}×</b> ` : ""}${lier(avecCot(e.texte), data.exercices)}${e.grimpe && e.grimpe.cot && !NIVEAU_TXT.test(e.texte || "") ? h` <span class="badge">${badgeCot(ctx, e.grimpe)}</span>` : ""}</div>`; }
function ligneEtape(ctx, s, sa, e, num, actuelle, enCours) {
  const { data, state } = ctx, ouverte = state.ouverts.has("e" + e.k), finie = etapeFinie(sa, e);
  const genre = e.type === "routine" ? e.genre || "echauffement" : e.genre, titre = titreDe(e), duree = dureeEtape(e, s, data, ctx.doc.reglages);
  const notees = e.grimpe ? (sa.tentatives || []).filter(t => t.k === e.k).length : 0;
  const mesure = e.mesure ? h`<span class="mesure-champ"><input type="number" inputmode="decimal" step="any" data-act="mesureSaisie" data-k="${e.k}" data-cle="${e.mesure}" value="${(sa.mesures || {})[e.mesure] ?? ""}" placeholder="—"></span>` : "";
  const ronds = avecRonds(e) && sa.debut ? h`<span class="ronds">${Array.from({ length: e.n }, (_, i) => h`<button class="rond ${i < nbFait(sa, e) ? "ok" : ""}" data-act="rond" data-k="${e.k}" data-i="${i}" aria-label="Passage ${i + 1}"></button>`)}</span>` : "";
  const sautee = etapeSautee(sa, e);
  return h`<div class="etape genre-${genre} ${classes(actuelle && "actuelle", finie && "finie", sautee && "sautee")}" data-k="${e.k}">
    <div class="etape-ligne">
      <button class="etape-txt" data-act="plier" data-k="e${e.k}"><span class="num">${actuelle ? ico("play") : finie ? "✓" : num}</span><span class="titre">${titre}${e.type === "action" && e.n > 1 ? h` <span class="petit">× ${e.n}</span>` : ""}${sautee && !actuelle ? h` <span class="tag-sautee">${libSautee(sa, e)}</span>` : ""}${notees ? h` <span class="badge">${notees}/${e.n * Math.max(1, e.serie || 1)} noté${notees > 1 ? "s" : ""}</span>` : ""}</span><span class="petit duree">${hm(duree)}</span></button>
      ${mesure}${ronds}${si(enCours && sautee && !actuelle && sa.debut && !sa.fin, h`<button class="btn-reprendre" data-act="allerA" data-k="${e.k}">Reprendre</button>`)}
      <button class="case ${finie ? "ok" : ""}" data-act="cocher" data-k="${e.k}" aria-label="${finie ? "Étape faite (décocher)" : "Marquer l'étape faite"}">✓</button>
    </div>
    ${si(ouverte, h`<div class="etape-detail">
      ${e.type === "routine" ? h`<ol class="routine">${data.routines.filter(r => r.routine === e.nom).map(r => h`<li>${nomFiche(r.etape, data.exercices)}${r.duree ? h` <span class="petit">${hm(r.duree)}</span>` : ""}<div class="petit">${lier(r.quoi, data.exercices)}</div></li>`)}</ol>`
        : h`<div class="texte">${e.n > 1 ? h`<b>${e.n}×</b> ` : ""}${lier(avecCot(e.texte), data.exercices)}${e.grimpe && e.grimpe.cot && !NIVEAU_TXT.test(e.texte || "") ? h` <span class="badge">${badgeCot(ctx, e.grimpe)}</span>` : ""}</div>`}
      <div class="actions-etape">${boutonsEtape(ctx, s, sa, e, false)}${si(enCours && !actuelle, h`<button data-act="allerA" data-k="${e.k}">J'en suis là</button>`)}</div></div>`)}
  </div>`;
}

// --- Frise : le déroulé prévu, une case par étape, largeur = durée, couleur = type ; faites atténuées, en cours entourée ---
function frise(ctx, s, sa, etapes, courante, rempl = null) {
  const a = actives(etapes); if (a.length < 2) return "";
  const d = a.map(e => Math.max(60, dureeEtape(e, s, ctx.data, ctx.doc.reglages)));
  const tot = d.reduce((x, y) => x + y, 0);       // la durée de chaque phase, en minutes, quand le segment est assez large pour l'écrire
  // R3 (8.40) : le segment de l'étape en cours se remplit selon le temps passé (« 12/16 » s'il y a la place) ; app.js le fait avancer
  const ici = e => courante && courante.k === e.k, plein = rempl ? Math.min(100, Math.round(100 * (Date.now() - rempl.t0) / 1000 / Math.max(60, rempl.duree))) : 0;
  // 8.48 (frise, choix a) : une étape faite montre ✓ à la place de sa durée (elle est atténuée, sur le rail clair)
  const lib = (e, i) => etapeFinie(sa, e) && !ici(e) ? (d[i] / tot >= 0.035 ? "✓" : "") : ici(e) && rempl && d[i] / tot >= 0.12 ? h`<span class="frise-lab" data-remplir-lab="${rempl.t0}" data-remplir-duree="${d[i]}">${Math.floor((Date.now() - rempl.t0) / 60000)}/${Math.round(d[i] / 60)}</span>` : d[i] / tot >= 0.055 ? Math.max(1, Math.round(d[i] / 60)) : "";
  return h`<div class="frise" aria-hidden="true">${a.map((e, i) => h`<span class="frise-seg genre-${e.type === "routine" ? e.genre || "echauffement" : e.genre} ${classes(etapeFinie(sa, e) && "fait", etapeSautee(sa, e) && !ici(e) && "saute", ici(e) && "ici", ici(e) && rempl && "remplie")}" style="flex-grow:${d[i]}" title="${Math.round(d[i] / 60)} min">${ici(e) && rempl ? h`<i class="frise-rempli" data-remplir="${rempl.t0}" data-remplir-duree="${d[i]}" style="width:${plein}%"></i>` : ""}${lib(e, i)}</span>`)}</div>`;
}
const CLE_PLUS_TARD = "grimpe-hier-plus-tard";
const plusTard = () => { try { return localStorage.getItem(CLE_PLUS_TARD) || ""; } catch { return ""; } };

// Toutes les étapes cochées pendant une séance en cours : l'app propose d'elle-même de terminer
function proposerFin(ctx, s) { const sa = ctx.saisie(s.id); if (!sa.debut || sa.fin) return;
  if (actives(etapesSeance(s, sa)).every(e => etapeFinie(sa, e))) ctx.toast("✓ Toutes les étapes sont faites", null, { label: "Terminer la séance", action: () => ctx.agir("bilanOuvrir") }); }
// --- La carte des voies ---
// Cotations proposées en passage rapide : celles prévues par la séance, sinon autour du niveau consolidé (cotations sans « + »)
// Ce qu'on note : la discipline de la séance, ou l'autre si la salle a des voies et des blocs et qu'on l'a choisie (« Voie | Bloc »)
export const discSaisie = (ctx, s, sa) => { const d = ctx.state.discSaisie; return d && d.id === s.id ? d.disc : discipline(s, sa); };
const mixte = salle => !!salle && salle.type === "Bloc et voie";
const choixDisc = (ctx, s, sa, salle) => mixte(salle) ? h`<div class="segment disc-saisie">${["Voie", "Bloc"].map(x => h`<button data-act="discSaisie" data-valeur="${x}" class="${discSaisie(ctx, s, sa) === x ? "choisi" : ""}">${x}</button>`)}</div>` : "";
function cotationsRapides(ctx, etapes, disc, sa = {}, salle = null) {
  const ech = ctx.data.echelles[disc] || [], plus = ((sa.rapides || {})[disc] || []);
  const base = cotationsBase(ctx, etapes, disc, salle);
  return [...new Set([...base, ...plus])].sort((a, b) => ech.indexOf(a) - ech.indexOf(b));
}
function cotationsBase(ctx, etapes, disc, salle = null) {
  const cibles = [...new Set(etapes.filter(e => e.grimpe && e.grimpe.disc === disc && e.grimpe.cot).map(e => e.grimpe.cot))];
  if (cibles.length) return cibles;
  // Pas de cible de cette discipline dans la séance (ex. des blocs dans une séance voie) : 4 cotations autour de ton niveau
  const { l, i } = niveauDans(ctx, disc, salle);
  return l.slice(Math.max(0, i - 1), Math.max(0, i - 1) + 4);
}
// N1 : « Noter seulement » : 4 cotes de la salle autour de ton niveau (une en dessous, trois au-dessus), plus celles ajoutées
function cotesNoter(ctx, s, sa, disc) {
  const { l, i } = niveauDans(ctx, disc, salleCourante(ctx, s, sa, disc)), ech = ctx.data.echelles[disc] || [];
  return [...new Set([...l.slice(Math.max(0, i - 1), Math.max(0, i - 1) + 4), ...((sa.rapides || {})[disc] || [])])].sort((a, b) => ech.indexOf(a) - ech.indexOf(b));
}
// Ton niveau et sa place dans la liste des cotes (celles de la salle, sinon l'échelle de l'app)
function niveauDans(ctx, disc, salle) {
  const ech = ctx.data.echelles[disc] || [], bloc = (ctx.doc.blocs || []).filter(b => b.plan && b.plan.depart).pop();
  const niv = (ctx.bilan.consolides[`${disc}-Vertical`] || {}).niveau || (bloc && bloc.plan.depart[disc]) || (disc === "Bloc" ? "4" : "5a");
  const c = salle ? cotationDe(salle, disc) : null;
  const l = c && c.mode === "liste" && c.liste.length ? [...new Set(c.liste.filter(x => x.app).map(x => String(x.app)))].sort((a, b) => ech.indexOf(a) - ech.indexOf(b))   // celles de la salle
    : ech.filter(x => !x.endsWith("+") || x === niv);
  return { l, i: Math.max(0, l.findIndex(x => ech.indexOf(x) >= ech.indexOf(niv))) };
}
// --- La carte des voies, courte : la salle · « + Noter un passage » · tes cibles · voie déjà faite (cotations, un appui) · aujourd'hui, par voie · le mur ---
// R75 (8.49) : sansSecteur — dans « Je suis à : », le secteur est déjà choisi : la ligne 2 dit le nom ou la couleur de la voie
// R104 (8.55) : exportée pour « Relier à un bloc » (data-i = le passage à relier)
export const tuileVoie = (ctx, salle, v, auj, voies, disc = "", court = false, act = "voieRapide", sansSecteur = false, i = "") => { const hv = voies.find(x => x.voieId === v.id), t = auj.filter(x => x.voieId === v.id), hex = hexDe(ctx.doc, v.couleur, salle), sec = secteurDe(salle, v);
  const choisie = act === "tuileChoisir" && ctx.state.tuileOuverte === v.id;
  return h`<button class="tuile-voie ${hex === "transparent" ? "sans-couleur" : ""} ${hex !== "transparent" && texteSur(hex) !== "#fff" ? "tuile-claire" : ""} ${t.length ? (t.some(reussi) ? "ok-auj" : "ko-auj") : ""} ${choisie ? "tuile-choisie" : ""}" data-act="${act}" data-appui="projetOuvrir" data-salle="${salle.id}" data-id="${v.id}" data-disc="${disc}" data-i="${i}" style="background:${hex};color:${texteSur(hex)}"><b>${v.etoile ? "★ " : ""}${v.cotSalle || v.cot || "?"}</b>${v.cotSalle && v.cot && String(v.cotSalle) !== String(v.cot) ? h`<small class="tuile-eq">≈ ${v.cot}</small>` : ""}${pictoProfil(v.profil, "picto-tuile")}<span class="tuile-lieu">${sansSecteur ? (v.nom || String(v.couleur || "").toLowerCase()) : [v.nom, sec ? (/^\d+$/.test(sec.nom) ? `${court ? "S" : "secteur "}${sec.nom}` : sec.nom) : ""].filter(Boolean).join(" · ") || (v.profil || "").toLowerCase()}</span>
    ${(m => m ? h`<span class="marque ${m.cls}" aria-label="${m.label}">${m.txt}</span>` : "")(marqueVoie(hv))}<span class="tuile-histo">${hv ? reperes(hv) : "jamais"}${t.length ? ` · auj. ${t.map(x => x.res === "ok" ? "✓" : x.res === "sec" ? "s" : "✗").join("")}` : ""}</span></button>`; };
// Cibles : ★ à essayer puis projets, encore en place
function ciblesDe(ctx, salle, disc) {
  const enPlace = voiesEnPlace(salle, disc), voies = parVoie(toutesTentatives(ctx.programme, ctx.doc));
  const proj = projets(voies, disc, salle).map(p => enPlace.find(x => x.id === p.voieId)).filter(Boolean);
  return { enPlace, voies, cibles: [...enPlace.filter(v => v.etoile), ...proj.filter(v => !v.etoile)] };
}
// Passages d'aujourd'hui regroupés par voie : « 5b bleu  ✗ ✗ ✓ facile  + encore »
function groupesDuJour(sa) {
  const G = new Map();
  (sa.tentatives || []).forEach((t, i) => { const k = t.voieId || (t.couleur || t.nom ? `${t.disc}|${t.cot}|${t.couleur}|${t.nom}` : `${t.disc}|${t.cot}|${t.nouvelle ? "n" + t.t : "anc"}`);
    const g = G.get(k) || { t, l: [] }; g.l.push([t, i]); G.set(k, g); });
  return [...G.values()];
}
// Des lignes de cotes : la cote, ✓ · sec · ✗ (voie pas dans l'app), et dessous les tuiles des voies en place de cette cote
// (de cette inclinaison si l'étape en demande une : sinon seulement ✓ ✗). Servent dans l'étape en cours et dans « Voies et blocs ».
function lignesCotes(ctx, s, sa, disc, cots, profil = "", projets = false) {
  const salle = salleCourante(ctx, s, sa, disc), auj = sa.tentatives || [], C = salle ? ciblesDe(ctx, salle, disc) : null;
  const memeProfil = v => !profil || new RegExp(profil, "i").test(v.profil || "");
  const deCot = c => C ? C.enPlace.filter(v => (disc === "Bloc" ? String(v.cot) === String(c) : String(v.cot || "").replace(/\+$/, "") === String(c).replace(/\+$/, "")) && memeProfil(v)) : [];
  const rangV = v => { const hv = C.voies.find(x => x.voieId === v.id); return auj.some(t => t.voieId === v.id) ? 0 : (hv && hv.essais && !hv.reussies) || v.etoile ? 1 : 2; };
  const ordreSect = v => { const k = salle.secteurs.findIndex(x => x.id === v.secteurId); return k < 0 ? 999 : k; };
  // Les tuiles d'une cote sont repliées : un appui sur la cote les déplie (et elles restent ouvertes pendant qu'on note)
  const triees = c => deCot(c).sort((a, b) => rangV(a) - rangV(b) || ordreSect(a) - ordreSect(b) || (a.ordre || 0) - (b.ordre || 0)), cleDe = c => `${s.id}|${disc}|${c}|${profil}`;
  const deplie = c => (ctx.state.cotsDepliees || new Set()).has(cleDe(c));
  const tuilesDe = (c, l) => { const cle = cleDe(c), tout = (ctx.state.cotsOuvertes || new Set()).has(cle), max = 10;      // 2 rangées de 5
    if (!l.length) return "";
    if (!deplie(c)) { const p = projets ? l.filter(v => rangV(v) <= 1) : [];          // étape « Essai sur Projet » : tes projets et ★ restent visibles
      return p.length ? h`<div class="tuiles tuiles-cot">${p.slice(0, 5).map(v => tuileVoie(ctx, salle, v, auj, C.voies, disc, false, "tuileChoisir"))}</div>${rangeeTuile(ctx, s, sa, salle, p.slice(0, 5), disc)}` : ""; }
    const vus = tout ? l : l.slice(0, max);
    return h`<div class="tuiles tuiles-cot">${vus.map(v => tuileVoie(ctx, salle, v, auj, C.voies, disc, false, "tuileChoisir"))}</div>${rangeeTuile(ctx, s, sa, salle, vus, disc)}${si(l.length > max, h`<button class="petit-btn lien-autres" data-act="cotTout" data-k="${cle}">${tout ? "Moins" : `+ ${l.length - max} autre${l.length - max > 1 ? "s" : ""}`}</button>`)}`; };
  // La cote, puis un vrai bouton « 15 blocs ▾ » pour voir les tuiles de la salle à cette cote (« Masquer ▴ » une fois ouvert)
  const etiquette = (c, l) => h`<span class="cot-lib"><b class="cot-seule">${deuxCot(salle, disc, "", c)}</b>${l.length ? h`<button class="cot-voir ${deplie(c) ? "ouvert" : ""}" data-act="cotDeplier" data-k="${cleDe(c)}" aria-expanded="${deplie(c) ? "true" : "false"}">${deplie(c) ? "Masquer ▴" : `${l.length} ${disc === "Bloc" ? (l.length > 1 ? "blocs" : "bloc") : (l.length > 1 ? "voies" : "voie")} ▾`}</button>` : ""}</span>`;
  const anonymes = c => h`<span class="anon n${disc === "Voie" ? 3 : 2}"><button class="ok" data-act="noterRapide" data-disc="${disc}" data-cot="${c}" data-res="ok" aria-label="Réussi en ${c}">✓</button>${si(disc === "Voie", h`<button class="sec" data-act="rapideSec" data-disc="${disc}" data-cot="${c}" aria-label="En haut avec sec en ${c}">sec</button>`)}<button class="ko" data-act="noterRapide" data-disc="${disc}" data-cot="${c}" data-res="ko" aria-label="Pas réussi en ${c}">✗</button></span>`;
  const large = cots.some(c => deuxCot(salle, disc, "", c).includes("≈"));
  return h`<div class="lignes-cot ${large ? "large" : ""}">${cots.map(c => { const l = C ? triees(c) : []; return h`<div class="bloc-cot"><div class="ligne-cot">${etiquette(c, l)}${anonymes(c)}</div>${tuilesDe(c, l)}</div>`; })}</div>`;
}
// R64 (8.48) : la tuile choisie, sur place : ✓ · sec · ✗ en un appui (« ⋯ » ouvre la fenêtre de la voie : ★, modifier)
function rangeeTuile(ctx, s, sa, salle, liste, disc) {
  const v = liste.find(x => x.id === ctx.state.tuileOuverte); if (!v) return "";
  const vd = v.disc || disc, auj = (sa.tentatives || []).filter(x => x.voieId === v.id);
  return h`<div class="tuile-res" data-voie="${v.id}"><div class="tr-tete"><span class="pastille" style="background:${hexDe(ctx.doc, v.couleur, salle)}"></span><b>${libelleVoie(v)}</b>${auj.length ? h`<span class="petit"> · auj. ${auj.map(x => x.res === "ok" ? "✓" : x.res === "sec" ? "s" : "✗").join(" ")}</span>` : ""}<button class="tr-plus" data-act="voieRapide" data-id="${v.id}" data-salle="${salle.id}" data-disc="${vd}" aria-label="Plus de choix pour cette voie">⋯</button></div>
    <div class="tr-btns ${vd === "Voie" ? "n3" : "n2"}"><button class="ok" data-act="tuileNoter" data-id="${v.id}" data-salle="${salle.id}" data-disc="${vd}" data-res="ok">✓ ${vd === "Bloc" ? "Réussi" : "Enchaînée"}</button>${si(vd === "Voie", h`<button class="sec" data-act="tuileNoter" data-id="${v.id}" data-salle="${salle.id}" data-disc="${vd}" data-res="sec">sec</button>`)}<button class="ko" data-act="tuileNoter" data-id="${v.id}" data-salle="${salle.id}" data-disc="${vd}" data-res="ko" aria-label="Échec">✗</button></div>
    ${puces(ctx, s, "tuile-" + v.id)}</div>`;
}
// R64+ (8.48) : juste après un passage, des puces pour le détail encore frais (cause, aisance, nombre de sec) ; elles s'effacent seules
const CAUSES_PUCES = ["Lecture", "Pieds", "Placement ou gainage", "Force", "Endurance", "Peur"], COURT_CAUSE = { "Placement ou gainage": "Placement" };
const AISANCES_PUCES = [["facile", "Facile"], ["correct", "Correct"], ["arrache", "Arraché"]];
function puces(ctx, s, lieu) {
  const P = ctx.state.puces; if (!P || P.sid !== s.id || P.lieu !== lieu) return "";
  const t = (ctx.saisie(s.id).tentatives || []).find(x => x.t === P.t); if (!t) return "";
  const l = t.res === "ko" ? CAUSES_PUCES.map(c => [c, COURT_CAUSE[c] || c, "cause"]) : t.res === "sec" ? [1, 2, 3, 4, 5].map(n => [String(n), `${n} sec`, "sec"]) : AISANCES_PUCES.map(([k, x]) => [k, x, "aisance"]);
  const choisi = x => (x[2] === "cause" && t.cause === x[0]) || (x[2] === "aisance" && t.aisance === x[0]) || (x[2] === "sec" && String(t.sec) === x[0]);
  return h`<div class="puces-frais" role="group" aria-label="${t.res === "ko" ? "Pourquoi ?" : t.res === "sec" ? "Combien de sec ?" : "Aisance"}">${l.map(x => h`<button class="${choisi(x) ? "choisi" : ""}" data-act="pucePrecise" data-t="${t.t}" data-champ="${x[2]}" data-valeur="${x[0]}">${x[1]}</button>`)}</div>`;
}
function montrerPuces(ctx, s, t, lieu) {
  ctx.state.puces = { sid: s.id, t: t.t, lieu };
  clearTimeout(ctx.state.pucesMinuteur); ctx.state.pucesMinuteur = setTimeout(() => { if (ctx.state.puces && ctx.state.puces.t === t.t) { ctx.state.puces = null; ctx.rendre(); } }, 5000);
}
// R65 (8.48) puis R81 (8.50) : « Passages de la séance », la liste repliée de la séance (✎ corrige ou supprime)
function mesBlocsDuJour(ctx, s, sa) {
  // R81 (8.50) : les tuiles et les lignes de cote se notent déjà en un ou deux appuis : plus de lignes « essai de plus » ici.
  // Reste la liste de la séance, repliée, pour corriger ou supprimer un passage (✎).
  const T = sa.tentatives || []; if (!T.length) return "";
  const cle = `mbj-${s.id}`, ouv = ctx.state.ouverts.has(cle), nOk = T.filter(reussi).length;
  const toute = ouv ? h`<div class="mb-tout">${T.map((t, i) => [t, i]).reverse().map(([t, i]) => h`<div class="mb-ligne-tout"><span class="petit mb-heure">${t.t ? hhmm(t.t) : ""}</span><span class="pastille" style="background:${hexDe(ctx.doc, t.couleur, salleDe(ctx.doc, t.salle))}"></span><span class="mb-txt">${t.voieId ? libelleVoie(t) : h`${libelleVoie(t)} <span class="petit">sans bloc précis</span>`}</span><b class="mb-res mb-res-${t.res}">${t.res === "ok" ? "✓" : t.res === "sec" ? "s" : "✗"}</b><button class="petit-btn" data-act="resultatEditer" data-i="${i}" aria-label="Corriger ou supprimer">✎</button></div>`)}</div>` : "";
  return h`<section class="carte mes-blocs" aria-label="Passages de la séance"><button class="mb-tete" data-act="plier" data-k="${cle}" aria-expanded="${String(ouv)}"><span class="pli-fleche" aria-hidden="true">${ouv ? "▾" : "▸"}</span><b class="mb-titre">Passages de la séance</b><span class="petit">${T.length} · ${nOk} ✓</span></button>${toute}</section>`;
}
// R68 (8.48) : le secteur où tu es (retenu par salle sur ce téléphone) ; ses tuiles s'affichent directement
const CLE_SECTEUR = id => `grimpe-secteur-${id}`;
const secteurIci = salle => { try { const v = localStorage.getItem(CLE_SECTEUR(salle.id)) || ""; return salle.secteurs.some(x => x.id === v) ? v : ""; } catch { return ""; } };
const nomSecteur = x => /^\d+$/.test(x.nom) ? `Secteur ${x.nom}` : x.nom;
function blocSecteur(ctx, s, sa, salle, disc) {
  if (!salle || !(salle.secteurs || []).length) return "";
  const id = secteurIci(salle), ech = ctx.data.echelles[disc] || [], auj = sa.tentatives || [], C = ciblesDe(ctx, salle, disc);
  const l = id ? C.enPlace.filter(v => v.secteurId === id).sort((a, b) => ech.indexOf(String(a.cot)) - ech.indexOf(String(b.cot)) || (a.ordre || 0) - (b.ordre || 0)) : [];
  const cle = `sect-tout-${s.id}`, tout = ctx.state.ouverts.has(cle), max = 12, vus = tout ? l : l.slice(0, max);
  return h`<section class="carte secteur-ici" aria-label="Secteur"><label class="si-ligne"><span>Je suis à :</span><select class="liste si-choix" data-act="secteurIci" data-salle="${salle.id}"><option value="">aucun secteur</option>${salle.secteurs.map(x => h`<option value="${x.id}" ${x.id === id ? "selected" : ""}>${nomSecteur(x)}${x.profil ? ` · ${x.profil.toLowerCase()}` : ""}</option>`)}</select></label>
    ${si(id, () => l.length ? h`<div class="tuiles tuiles-cot">${vus.map(v => tuileVoie(ctx, salle, v, auj, C.voies, disc, false, "tuileChoisir", true))}</div>${rangeeTuile(ctx, s, sa, salle, vus, disc)}${si(l.length > max, h`<button class="petit-btn lien-autres" data-act="plier" data-k="${cle}">${tout ? "Moins" : `+ ${l.length - max} autre${l.length - max > 1 ? "s" : ""}`}</button>`)}`
      : h`<p class="petit">Rien en ${disc === "Bloc" ? "bloc" : "voie"} dans ce secteur.</p>`)}</section>`;
}
// R59 · R60 (8.48) : « À faire aujourd'hui » — la liste du jour, sans étape en cours, sans chrono ni compteur. Un appui déplie (comment faire,
// fiche ⓘ), la case coche. Une routine se déplie pour cocher ses exercices (8c). Faits en bas. « + Autre exercice » (9).
const cleAFaire = s => `afaire-${s.id}`;
export function nbAFaire(ctx, s, sa) { const a = actives(etapesSeance(s, sa)), x = sa.extras || []; return { faits: a.filter(e => etapeFinie(sa, e)).length + x.filter(e => e.fait).length, n: a.length + x.length }; }
function listeAFaire(ctx, s, sa) {
  const { data, state } = ctx, act = actives(etapesSeance(s, sa)), X = sa.extras || [];
  const caseBtn = (fait, attrs, label) => h`<button class="case af-case ${fait ? "ok" : ""}" ${attrs} aria-label="${fait ? "Fait (décocher)" : "Marquer fait"} : ${label}">✓</button>`;
  const ligne = e => { const fait = etapeFinie(sa, e), ouv = state.ouverts.has(`af-${e.k}`), sous = sousEtapes(ctx, e), fS = sousFaitesListe(sa, e.k, sous.length);
    const genre = e.type === "routine" ? e.genre || "echauffement" : e.genre || "facile";
    const det = e.type === "routine" && sous.length ? `${fait ? sous.length : fS.length}/${sous.length}` : e.type === "action" && e.n > 1 ? `× ${e.n}` : hm(dureeEtape(e, s, data, ctx.doc.reglages));
    return h`<div class="af-ligne genre-${genre} ${fait ? "fait" : ""}"><div class="af-tete"><span class="genre genre-${genre}" aria-hidden="true"></span><button class="af-nom" data-act="afPlier" data-k="${e.k}" aria-expanded="${String(ouv)}"><b>${titreDe(e)}</b> <span class="petit">${det}</span> <span class="pli-fleche" aria-hidden="true">${ouv ? "▾" : "▸"}</span></button>${caseBtn(fait, h`data-act="cocher" data-k="${e.k}"`, titreDe(e))}</div>
      ${si(ouv, () => e.type === "routine" && sous.length ? h`<ol class="af-sous">${sous.map((r0, i) => { const f = fait || fS.includes(i); return h`<li class="${f ? "fait" : ""}"><span class="af-sous-txt">${nomFiche(r0.etape, data.exercices)}${r0.quoi ? h`<span class="petit af-quoi">${r0.quoi}</span>` : ""}</span><button class="case af-case ${f ? "ok" : ""}" data-act="sousCocher" data-k="${e.k}" data-i="${i}" data-m="${sous.length}" aria-label="${f ? "Décocher" : "Marquer fait"} : ${r0.etape}">✓</button></li>`; })}</ol>`
        : h`<div class="af-detail">${e.type === "action" && e.n > 1 ? h`<b>${e.n}×</b> ` : ""}${lier(avecCot(e.texte || ""), data.exercices)}${e.grimpe && e.grimpe.cot && !NIVEAU_TXT.test(e.texte || "") ? h` <span class="badge">${badgeCot(ctx, e.grimpe)}</span>` : ""}</div>`)}</div>`; };
  const ligneX = (x, i) => { const ouv = state.ouverts.has(`afx-${i}`);
    return h`<div class="af-ligne genre-facile ${x.fait ? "fait" : ""}"><div class="af-tete"><span class="genre genre-facile" aria-hidden="true"></span><button class="af-nom" data-act="plier" data-k="afx-${i}" aria-expanded="${String(ouv)}"><b>${x.nom}</b> <span class="petit">ajouté</span> <span class="pli-fleche" aria-hidden="true">${ouv ? "▾" : "▸"}</span></button>${caseBtn(x.fait, h`data-act="extraCocher" data-i="${i}"`, x.nom)}</div>
      ${si(ouv, () => h`<div class="af-detail">${nomFiche(x.nom, data.exercices)} <button class="lien rouge-txt" data-act="extraRetirer" data-i="${i}">Retirer de la liste</button></div>`)}</div>`; };
  const items = [...act.map(e => ({ fait: etapeFinie(sa, e), html: () => ligne(e) })), ...X.map((x, i) => ({ fait: !!x.fait, html: () => ligneX(x, i) }))];
  const tri = [...items.filter(x => !x.fait), ...items.filter(x => x.fait)];
  return h`<p class="petit aide-1 centre">Dans l'ordre que tu veux · rien n'est obligatoire</p>
    <section class="carte af-liste" aria-label="À faire aujourd'hui">${tri.map(x => x.html())}${si(!items.length, h`<p class="petit">Rien de prévu : ajoute ce que tu fais.</p>`)}
    <div class="af-ajout"><button class="petit-btn btn-ajout" data-act="extraOuvrir">+ Autre exercice</button></div></section>`;
}
// Ce que l'étape en cours propose de noter : sa cote (et son inclinaison), ou à l'échauffement les deux cotes sous ton niveau
// --- Étapes de grimpe : lesquelles, quelles cotes, combien de passages ---
// Une routine sans aucune durée (Contrôle des doigts, Vérifications croisées) est une liste de vérifications : une seule étape
export const estListe = (ctx, e) => { const l = sousEtapes(ctx, e); return l.length > 1 && l.every(x => !x.duree); };
const MOT_GRIMPE = /\b(blocs?|voies?|grimp\w*|travers\w*)\b/i;
// La sous-étape en cours d'une routine (null si la routine n'en a pas ou est une liste)
// Q12 (8.48) : la sous-étape en cours = la première pas encore faite (on peut les cocher dans n'importe quel ordre)
const sousEnCours = (ctx, sa, e) => { const l = sousEtapes(ctx, e); if (!l.length || estListe(ctx, e)) return null; const f = sousFaitesListe(sa, e.k, l.length), j = l.findIndex((_, i) => !f.includes(i)), i = j < 0 ? l.length - 1 : j; return { ss: l[i], i, n: l.length }; };
// Coche (ou décoche) la sous-étape i d'une routine ; la routine est faite quand toutes le sont. Renvoie true si elle est finie.
function cocherSous(x, k, i, n, faire = true) { const S = new Set(sousFaitesListe(x, k, n)); if (faire) S.add(i); else S.delete(i);
  x.sousFaites = x.sousFaites || {}; x.sousFaites[k] = [...S].sort((a, b) => a - b); x.sous = x.sous || {}; x.sous[k] = S.size; x.faites = x.faites || {};
  if (S.size >= n) x.faites[k] = Math.max(1, x.faites[k] || 0); else if (x.faites[k] > 0) delete x.faites[k]; return S.size >= n; }
// Un exercice de grimpe : sa fiche est en Voie, Bloc ou « Voie et bloc »
const exoGrimpe = (ctx, nom) => { const x = ctx.data.exercices.find(z => z.nom === nom); return !!x && /^(voie|bloc|voie et bloc)$/i.test(x.discipline || ""); };
// L'étape (ou sa sous-étape en cours) fait-elle grimper ?
export function etapeGrimpe(ctx, sa, e) {
  if (!e) return false; if (e.grimpe) return true;
  if (e.type === "routine") { const c = sousEnCours(ctx, sa, e); return !!c && MOT_GRIMPE.test(`${c.ss.etape || ""} ${c.ss.quoi || ""}`); }
  return e.type === "action" && (e.exos || []).some(n => exoGrimpe(ctx, n));
}
// Combien de passages demande la sous-étape : « Deux blocs » = 2, « 1 voie ou 2 blocs » = 2 en bloc / 1 en voie, « 3 à 4 blocs » = 3, « Voie en 4 » = 1 ; sinon null
const MOTS_NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };
export function cibleSous(ss, disc) {
  const txt = `${ss.etape || ""} · ${ss.quoi || ""}`, re = /(\d+|une?|deux|trois|quatre|cinq|six)(?:\s*(?:à|-)\s*\d+)?\s+(blocs?|voies?)\b/gi, mot = disc === "Bloc" ? "bloc" : "voie";
  for (const m of txt.matchAll(re)) if (m[2].toLowerCase().startsWith(mot)) return MOTS_NB[m[1].toLowerCase()] || +m[1];
  return disc === "Voie" && /^voie en\b/i.test(ss.etape || "") ? 1 : null;
}
// Ton niveau et celui juste en dessous (ou les deux en dessous pour l'échauffement), dans l'échelle de la salle
function cotesAutourNiveau(ctx, s, sa, disc, sous = 1) {
  // B5 : le niveau est cherché dans la liste (avant : la 2ᵉ case des cotes de base, fausse quand ton niveau est le plus bas de la salle)
  const salle = salleCourante(ctx, s, sa, disc), { l, i } = niveauDans(ctx, disc, salle);
  if (!l.length) return [];
  return sous === 2 ? (i > 0 ? l.slice(Math.max(0, i - 2), i) : l.slice(0, 1)) : l.slice(Math.max(0, i - 1), i + 1);
}
function aNoterEtape(ctx, s, sa, e) {
  if (!e) return null;
  if (e.grimpe && e.grimpe.cot) { const txt = (e.texte || "").toLowerCase(), d = e.grimpe.disc;
    return { disc: d, cots: cotesSalleProches(salleCourante(ctx, s, sa, d), d, e.grimpe.cot, ctx.data.echelles[d] || []), cible: e.grimpe.cot, profil: /dévers|devers/.test(txt) ? "dévers" : /dalle/.test(txt) ? "dalle" : /vertical/.test(txt) ? "vertical" : "", projets: /projet/i.test(e.texte || "") }; }
  const disc = discipline(s, sa);
  if (!["Voie", "Bloc"].includes(disc) || !etapeGrimpe(ctx, sa, e)) return null;
  if (e.type === "routine") {
    // La sous-étape en cours décide : « Deux blocs niveau 3 », « Voie en 5a » → cette cote-là (dans l'échelle de la salle) ; sinon un peu sous ton niveau
    const { ss } = sousEnCours(ctx, sa, e), ech = ctx.data.echelles[disc] || [], salle = salleCourante(ctx, s, sa, disc);
    const m = (ss.etape || "").match(/(?:niveau|en)\s+(\d[a-c]?\+?)/i), c = m && (ech.find(x => x.toLowerCase() === m[1].toLowerCase()) || ech.find(x => x.toLowerCase().startsWith(m[1].toLowerCase())));
    if (c) return { disc, cots: cotesSalleProches(salle, disc, c, ech), cible: c, profil: "" };
    return { disc, cots: cotesAutourNiveau(ctx, s, sa, disc, 2), profil: "" };
  }
  return { disc, cots: cotesAutourNiveau(ctx, s, sa, disc, 1), profil: "" };       // exercice de grimpe sans cote (Point mort, Traversée basse…)
}
// Ce qu'on note pendant la séance, dans la carte « Maintenant », sous les boutons : les cotes de l'étape, celles ajoutées
// (« + une autre cotation »), puis nouvelle voie / autre voie de la salle
function zoneNoter(ctx, s, sa, courante) {
  const aN = aNoterEtape(ctx, s, sa, courante), dS = discSaisie(ctx, s, sa), salle0 = salleCourante(ctx, s, sa, discipline(s, sa)), salle = salleCourante(ctx, s, sa, dS);
  const lignes = cotesAffichees(ctx, s, sa, aN);
  const outils = h`<div class="voies-outils"><button class="btn-voile" data-act="rapideAutre">+ Cote</button>${si(salle, h`<button class="btn-voile" data-act="nouvelleVoieOuvrir">+ ${dS === "Bloc" ? "Bloc" : "Voie"}</button>`)}<button class="btn-voile" data-act="noterOuvrir">Autres…</button>${choixDisc(ctx, s, sa, salle0)}</div>`;   // R2 : noms courts
  // Étape sans cote (routine de sécurité, retour au calme…) : une seule ligne discrète, qui déplie les outils
  if (!lignes.length && ctx.state.noterDeplie !== `${s.id}|${courante.k}`) return h`<div class="noter-etape noter-vide"><button class="btn-voile" data-act="noterDeplier" data-k="${s.id}|${courante.k}">+ Noter un passage</button></div>`;
  return h`<div class="noter-etape">${si(aN && aN.cible && !aN.cots.includes(aN.cible), () => h`<p class="petit cote-absente">Pas de ${aN.cible} dans ta salle : les deux niveaux les plus proches.</p>`)}
    ${lignes.map(l => lignesCotes(ctx, s, sa, l.disc, [l.cot], l.profil, l.projets))}${outils}</div>`;
}
// Les lignes de cotes de la séance en ce moment : celles de l'étape + celles ajoutées (« + une autre cotation »),
// sans doublon, de la plus facile à la plus dure (par discipline)
function cotesAffichees(ctx, s, sa, aN = aNoterEtape(ctx, s, sa, etapeCourante(sa, etapesSeance(s, sa)) || {})) {
  const l = [];
  if (aN) aN.cots.forEach(c => l.push({ disc: aN.disc, cot: c, profil: aN.profil, projets: aN.projets }));
  ["Voie", "Bloc"].forEach(d => ((sa.rapides || {})[d] || []).forEach(c => { if (!l.some(x => x.disc === d && x.cot === c)) l.push({ disc: d, cot: c, profil: "", projets: false }); }));
  const ordreD = d => (aN && aN.disc === d ? 0 : 1), rang = x => (ctx.data.echelles[x.disc] || []).indexOf(x.cot);
  return l.sort((a, b) => ordreD(a.disc) - ordreD(b.disc) || rang(a) - rang(b));
}
// Les passages du jour, regroupés par voie (repliés) : « 5b bleu  ✗ ✗ ✓  + encore » ; un appui sur un résultat le corrige
function carteJour(ctx, s, sa, disc, ouvertDef = false, noter = sa.mode === "noter") {
  const { doc } = ctx, groupes = groupesDuJour(sa), n = (sa.tentatives || []).length, ok = (sa.tentatives || []).filter(reussi).length;
  return pli(ouvertDef || noter ? "jour-passages-noter" : "jour-passages", ouvertDef, "Aujourd'hui", () => h`<div class="jour-passages">${groupes.map(g => h`<div class="groupe-passages"><span class="gp-voie"><span class="pastille" style="background:${hexDe(doc, g.t.couleur, salleDe(doc, g.t.salle))}"></span> ${libelleVoie(g.t)}${anonyme(g.t) ? h` <span class="petit">${g.t.disc === "Bloc" ? (g.t.nouvelle ? "nouveau" : "déjà fait") : (g.t.nouvelle ? "nouvelle" : "déjà faite")}</span>` : ""}</span>
        <span class="gp-res">${g.l.map(([t, i]) => h`<button class="tentative res res-${t.res}" data-act="resultatEditer" data-appui="resultatEditer" data-i="${i}" aria-label="Corriger ce passage">${t.res === "sec" ? `${t.sec} sec` : resLabel(t)}${t.aisance === "facile" ? " facile" : ""}${t.approx ? " ~" : ""}</button>`)}<button class="encore btn-ajout" data-act="encore" data-i="${g.l[g.l.length - 1][1]}" aria-label="Encore un passage sur cette voie">+ encore</button></span></div>`)}</div>${si(n, h`<p class="petit">Touche un résultat pour le corriger.</p>`)}
    ${si(sa.fin, h`<div class="voies-outils"><button class="petit-btn btn-ajout" data-act="noterOuvrir">+ Un passage oublié…</button></div>`)}`,
    { resume: n ? `${ok} réussi${ok > 1 ? "s" : ""} sur ${n}` : "aucun passage", classe: `carte voies carte-jour disc-${disc === "Bloc" ? "bloc" : "voie"}` });
}
// « + une autre cotation » : une ligne de plus dans « déjà faite, sans la chercher » (pour cette séance)
function fenetreRapideAutre(ctx, M = ctx.state.modal) {
  const s = ctx.seance(M.seanceId), sa = ctx.saisie(s.id), salle = salleCourante(ctx, s, sa, M.disc), c = cotationDe(salle, M.disc), ech = ctx.data.echelles[M.disc] || [];
  const l = (salle && c.mode === "liste" && c.liste.length ? [...new Set(c.liste.filter(x => x.app).map(x => String(x.app)))] : ech).slice().sort((a, b) => ech.indexOf(a) - ech.indexOf(b));
  const affichees = cotesAffichees(ctx, s, sa).filter(x => x.disc === M.disc), ajoutees = (sa.rapides || {})[M.disc] || [];
  const etape = x => affichees.some(a => a.cot === x) && !ajoutees.includes(x);          // cote de l'étape : déjà là, on ne la retire pas ici
  return h`<h2>+ Cote · ${M.disc === "Bloc" ? "bloc" : "voie"}</h2><p class="petit">Ajoute ou retire une ligne de cotation pour cette séance.</p>
    <div class="grille-cot">${l.map(x => h`<button data-act="rapideAjouter" data-valeur="${x}" class="${affichees.some(a => a.cot === x) ? "choisi" : ""}" ${etape(x) ? "disabled" : ""}>${deuxCot(salle, M.disc, "", x)}</button>`)}</div>
    <div class="actions"><button data-act="mFermer">Fermer</button></div>`;
}
// La fenêtre « Noter un passage » : en haut nouvelle voie / sans voie précise ; puis filtres couleur et cotation → 1 à 3 voies ; cibles et voies d'aujourd'hui d'abord
export function fenetreNoter(ctx, M) {
  const s = ctx.seance(M.seanceId), sa = ctx.saisie(s.id), disc = M.disc, salle = salleCourante(ctx, s, sa, disc), auj = sa.tentatives || [];
  const haut = h`<div class="noter-haut">${si(salle, h`<button class="btn-ajout" data-act="nouvelleVoieOuvrir">+ ${disc === "Bloc" ? "Bloc" : "Voie"}</button>`)}<button data-act="resultat">Sans ${disc === "Bloc" ? "bloc" : "voie"} précis${disc === "Bloc" ? "" : "e"} <span class="petit">(cotation seule)</span></button></div>`;
  if (!salle) return h`<h2>Noter un passage</h2>${haut}<p class="petit">Salle inconnue : note par cotation, ou choisis la salle du jour pour retrouver ses voies.</p><div class="actions"><button data-act="mFermer">Fermer</button></div>`;
  const { enPlace, voies, cibles } = ciblesDe(ctx, salle, disc), rangCot = c => (ctx.data.echelles[disc] || []).indexOf(c);
  const couleurs = [...new Set(enPlace.map(v => v.couleur).filter(Boolean))], cotes = trierNiveaux(ctx.data.echelles, salle, disc, [...new Set(enPlace.map(v => String(v.cotSalle || v.cot || "")).filter(Boolean))]);           // dans l'ordre de la salle, comme « En bref »
  const etatDe = v => { const hv = voies.find(x => x.voieId === v.id); return !hv || !hv.essais ? "jamais" : hv.reussies ? "reussie" : "projet"; }, nE = e => enPlace.filter(v => etatDe(v) === e).length;
  const filtrees = enPlace.filter(v => (!M.fCouleur || v.couleur === M.fCouleur) && (!M.fCot || (v.cotSalle || v.cot) === M.fCot) && (!M.fEtat || etatDe(v) === M.fEtat));
  const poids = v => cibles.includes(v) ? 0 : auj.some(t => t.voieId === v.id) ? 1 : 2, l = [...filtrees].sort((a, b) => poids(a) - poids(b)), filtre = M.fCouleur || M.fCot || M.fEtat, max = filtre ? 60 : 9;
  return h`<h2>Noter un passage · ${salle.nom}</h2>${choixDisc(ctx, s, sa, salle)}${haut}
    ${enPlace.length ? h`<label class="champ">${disc === "Bloc" ? "Quel bloc" : "Quelle voie"} ? <span class="petit">filtre par couleur, état, niveau</span></label>
      <div class="pastilles filtre-couleurs">${couleurs.map(c => h`<button class="pastille ${M.fCouleur === c ? "choisi" : ""}" style="background:${hexDe(ctx.doc, c, salle)}" data-act="noterFiltre" data-k="fCouleur" data-valeur="${c}" aria-label="${c}" title="${c}"></button>`)}</div>
      <div class="barre-filtres">${listeDeroulante("noter-etat", [["projet", `✗ Projets (${nE("projet")})`], ["jamais", `Jamais essayé${disc === "Bloc" ? "s" : "es"} (${nE("jamais")})`], ["reussie", `✓ Réussi${disc === "Bloc" ? "s" : "es"} (${nE("reussie")})`]], M.fEtat || "", { act: "noterFiltreListe", vide: "Tous les états", data: { k: "fEtat" } })}
        ${listeDeroulante("noter-niveau", cotes.map(c => [c, `${deuxCot(salle, disc, c, "")} (${enPlace.filter(v => String(v.cotSalle || v.cot) === c).length})`]), M.fCot || "", { act: "noterFiltreListe", vide: "Tous les niveaux", data: { k: "fCot" } })}</div>
      ${si(filtre, h`<button class="lien" data-act="noterFiltre" data-k="tout">✕ enlever les filtres</button>`)}
      <div class="tuiles">${l.slice(0, max).map(v => tuileVoie(ctx, salle, v, auj, voies))}</div>
      ${si(l.length > max, h`<p class="petit">${l.length - max} autres : filtre par couleur ou cotation.</p>`)}${si(!l.length, h`<p class="petit">Aucune voie ne correspond : « + ${disc === "Bloc" ? "Bloc" : "Voie"} ».</p>`)}`
      : h`<p class="petit">Aucune voie connue dans ${salle.nom} : ajoute-la avec « + ${disc === "Bloc" ? "Bloc" : "Voie"} », elle restera.</p>`}
    <div class="actions"><button data-act="mFermer">Fermer</button></div>`;
}
// Repère de réussite d'une voie : ✓ (✓ facile), ✗ n
export function reperes(hv) { const ko = hv.essais - hv.reussies - (hv.sec || 0); return [hv.reussies ? (hv.aisance === "facile" ? "✓ facile" : "✓") : "", hv.sec ? `↑ ${hv.sec} sec` : "", ko > 0 ? `✗${ko}` : ""].filter(Boolean).join(" "); }

// --- Rappel de la séance précédente à régler (affiché en haut du Programme) ---
export function carteHier(ctx) {
  const doc = ctx.doc, auj = ctx.aujourdhui(), hier = seanceARegler(ctx.programme, doc, auj); if (!hier) return "";
  if (plusTard() === `${hier.id}|${auj}`) return h`<button class="hier-mini" data-act="hierRouvrir"><span>${court(hier.date)} · ${nomSeance(hier, ctx.saisie(hier.id))} : bilan ?</span><span>›</span></button>`;
  const eh = etatSeance(hier, ctx.saisie(hier.id), auj);
  return h`<div class="carte hier" data-activite="${activiteAffichee(hier, ctx.saisie(hier.id))}"><div><b>${court(hier.date)} · ${nomSeance(hier, ctx.saisie(hier.id))}</b><br><span class="petit">${eh === "abilan" ? "Séance terminée, il manque le bilan (effort, douleur)." : eh === "encours" ? "Séance restée ouverte." : "Passée sans nouvelles."}</span></div>
    <div class="hier-btns"><button class="principal" data-act="hierBilan" data-id="${hier.id}">${eh === "passee" ? "Faite" : "Bilan"}</button>${si(eh === "passee", h`<button data-act="hierSautee" data-id="${hier.id}">Sautée</button>`)}<button data-act="hierPlusTard" data-id="${hier.id}">Plus tard</button></div></div>`;
}

// --- Actions ---
const demarrerSiBesoin = sa => { if (!sa.debut && !sa.fin) { sa.debut = Date.now(); delete sa.statut; } };
const DUREES_REPOS_NOTER = [...Array.from({ length: 20 }, (_, i) => (i + 1) * 60), 1500, 1800, 2700, 3600];
function fenetreRepos(ctx) { const M = ctx.state.modal || {}, d = M.d || reposDefaut(ctx.doc.reglages, discSaisie(ctx, courant(ctx), ctx.saisie(courant(ctx).id))) || 180;
  return h`<h2>Durée du repos</h2><div class="ligne-reg"><span>Repos</span>${listeDeroulante("d", DUREES_REPOS_NOTER.map(x => [x, dureeTexte(x)]), String(d), { vide: null })}</div>
    <div class="actions"><button data-act="mFermer">Annuler</button><button class="principal" data-act="noterRepos" data-d="${d}" data-choix="1">${ico("play")} Lancer</button></div>`; }
// R88 (8.51) : en Noter seulement, un chrono de repos à la demande (durée de Réglages › Repos ; appui long : 1 à 5 min)
function boutonRepos(ctx, s, disc) {
  const T = ctx.minuteur.minuteurActif(), actif = T && T.type === "repos" && T.seanceId === s.id, d = reposDefaut(ctx.doc.reglages, disc);
  return h`<button class="ec-repos ${actif ? "actif" : ""}" data-act="noterRepos" data-appui="noterReposChoix" data-d="${d}" aria-label="${actif ? "Arrêter le repos" : "Lancer un repos (appui long : choisir la durée)"}">${ico("repos")} ${actif ? "Arrêter" : d ? `Repos ${dureeTexte(d)}` : "Repos"}</button>`;
}
function lancerRepos(ctx, s, sa, e) { const d = e.repos ?? reposDefaut(ctx.doc.reglages, s.activite); if (d > 0) ctx.minuteur.lancer({ type: "repos", phases: [{ label: "Repos", duree: d }], seanceId: s.id, k: e.k }); }
const etapeDe = (ctx, s, sa, k) => etapesSeance(s, sa).find(e => e.k === k);
// Clé de l'étape à laquelle rattacher un passage : l'étape courante si c'est une étape de grimpe de la discipline,
// sinon la première étape de grimpe de la discipline qui n'a pas encore son compte de passages (le curseur n'est jamais obligatoire)
export function cleRattachement(ctx, s, sa, disc) {
  // Un passage ne va que dans l'étape en cours, si elle fait grimper dans cette discipline ; sinon il compte dans la séance, dans aucune étape
  if (sa.mode === "noter") return null;                 // N1 : en « Noter seulement », les passages ne remplissent aucune étape
  const e = etapeCourante(sa, etapesSeance(s, sa));
  if (!e || !etapeGrimpe(ctx, sa, e)) return null;
  const d = e.grimpe ? e.grimpe.disc : discipline(s, sa);
  return d === disc ? e.k : null;
}
export function ajouterTentative(ctx, s, t) {
  { const sa0 = ctx.saisie(s.id), e0 = t.k ? etapeDe(ctx, s, sa0, t.k) : null, c0 = e0 && e0.type === "routine" ? sousEnCours(ctx, sa0, e0) : null; if (c0) t.sous = c0.i; }
  ctx.modifierSeance(s.id, "passage noté", (sa, d) => { sa.tentatives = sa.tentatives || []; demarrerSiBesoin(sa); sa.tentatives.push(t);
    if (t.voieId && t.res === "ok") { const sl = d.salles.find(x => x.id === t.salle), v = sl && sl.voies.find(x => x.id === t.voieId); if (v && v.etoile) delete v.etoile; } });   // ★ réussie : elle n'est plus « à essayer »
  if (ctx.saisie(s.id).fin) ctx.toast(`${resLabel(t)} · ${libelleVoie(t)}`, () => ctx.store.annuler());   // R69 (8.48) : pendant la séance, l'écran montre le passage (tuile, compteur, « Mes blocs du jour »)
  const e = t.k ? etapeDe(ctx, s, ctx.saisie(s.id), t.k) : null;
  if (e && e.grimpe && nbNotes(ctx.saisie(s.id), e) >= e.n * Math.max(1, e.serie || 1)) { const x0 = ctx.saisie(s.id), etapes = etapesSeance(s, x0), c = etapeCourante(x0, etapes);
    if (c && c.k === e.k) { ctx.modifierSeance(s.id, "étape suivante", x => { avancer(x, etapes, e.k); }, { annulable: false }); return; } }   // série finie : étape suivante
  // Sous-étape de routine (« Deux blocs niveau 3 ») : le nombre demandé atteint → sous-étape faite
  if (e && e.type === "routine") { const sa1 = ctx.saisie(s.id), c = sousEnCours(ctx, sa1, e), cib = c && cibleSous(c.ss, t.disc);
    if (c && cib && (sa1.tentatives || []).filter(x => x.k === e.k && x.sous === c.i).length >= cib && !sousFaitesListe(sa1, e.k, c.n).includes(c.i)) {
      const etapes = etapesSeance(s, sa1);
      ctx.modifierSeance(s.id, "sous-étape faite", x => { if (cocherSous(x, e.k, c.i, c.n) && (x.curseur === e.k || etapeCourante(x, etapes)?.k === e.k)) avancer(x, etapes, e.k); }, { annulable: false });
      return; } }
  // Étape à ronds (« Point mort × 3 ») : chaque passage remplit un rond
  if (e && avecRonds(e) && nbFait(ctx.saisie(s.id), e) < e.n) { const sa1 = ctx.saisie(s.id), etapes = etapesSeance(s, sa1), cour = etapeCourante(sa1, etapes);
    ctx.modifierSeance(s.id, "rond", x => { x.faites = x.faites || {}; x.faites[e.k] = nbFait(x, e) + 1; if (x.faites[e.k] >= e.n && cour && cour.k === e.k) avancer(x, etapes, e.k); }, { annulable: false });
    if (nbFait(ctx.saisie(s.id), e) < e.n && ctx.doc.reglages.reposAuto) lancerRepos(ctx, s, ctx.saisie(s.id), e);
    return; }
  // B13 : exercice de grimpe fait une seule fois (« Point mort » sans « × 3 ») : le passage noté coche l'étape
  if (e && e.type === "action" && !e.grimpe && (e.n || 1) <= 1 && !etapeFinie(ctx.saisie(s.id), e)) { const sa1 = ctx.saisie(s.id), etapes = etapesSeance(s, sa1), cour = etapeCourante(sa1, etapes);
    ctx.modifierSeance(s.id, "étape faite", x => { x.faites = x.faites || {}; x.faites[e.k] = 1; if (cour && cour.k === e.k) avancer(x, etapes, e.k); }, { annulable: false });
    return; }
  if (e && ctx.doc.reglages.reposAuto && (e.repos || e.grimpe)) lancerRepos(ctx, s, ctx.saisie(s.id), e);
}

export const actions = {
  version: (ctx, d) => { const s = courant(ctx); ctx.modifierSeance(s.id, "version", sa => { sa.version = +d.n; }); ctx.rendre(); },
  demarrer: ctx => { const s = courant(ctx), disc = discipline(s, ctx.saisie(s.id)), candidates = sallesPour(ctx.doc, disc);
    ctx.modifierSeance(s.id, "début de séance", x => { x.debut = Date.now(); delete x.fin; delete x.statut;
      if (s.date !== ctx.aujourdhui()) x.dateReelle = ctx.aujourdhui(); else delete x.dateReelle;           // faite un autre jour que prévu : datée du jour réel
      if (x.salle === undefined) x.salle = salleParDefautPour(ctx.doc, disc) || (candidates.length === 1 ? candidates[0].id : ""); }); ctx.rendre(true); },
  // N1 : « Noter seulement » dès le départ, ou en pleine séance (Options) ; la séance guidée : Options › Séance guidée
  // R59 (8.48) : la liste « À faire » dans « Noter seulement »
  afaireOuvrir: ctx => { const s = courant(ctx); ctx.state.ouverts.add(cleAFaire(s)); ctx.state.tuileOuverte = null; ctx.rendre(true); },
  afaireFermer: ctx => { const s = courant(ctx); ctx.state.ouverts.delete(cleAFaire(s)); ctx.rendre(true); },
  afPlier: (ctx, d) => { const s = courant(ctx), k = `af-${d.k}`, O = ctx.state.ouverts, e = etapeDe(ctx, s, ctx.saisie(s.id), d.k);
    if (O.has(k)) O.delete(k); else { O.add(k); if (e && e.grimpe && e.grimpe.cot) ctx.state.cotAFaire = { ...(ctx.state.cotAFaire || {}), [s.id]: { disc: e.grimpe.disc, cot: e.grimpe.cot } }; }
    ctx.rendre(); },
  extraOuvrir: ctx => { const s = courant(ctx); ctx.ouvrirModal({ type: "choixExo", seanceId: s.id, nom: "" }); },
  extraCocher: (ctx, d) => { const s = courant(ctx); ctx.modifierSeance(s.id, "exercice ajouté fait", x => { const e = (x.extras || [])[+d.i]; if (e) e.fait = !e.fait; demarrerSiBesoin(x); }); ctx.rendre(); },
  extraRetirer: (ctx, d) => { const s = courant(ctx); ctx.modifierSeance(s.id, "exercice retiré de la liste", x => { (x.extras || []).splice(+d.i, 1); }); ctx.state.ouverts.delete(`afx-${d.i}`); ctx.rendre(); },
  // R64 (8.48) : un appui sur une tuile l'ouvre sur place (un second la referme)
  tuileChoisir: (ctx, d) => { ctx.state.tuileOuverte = ctx.state.tuileOuverte === d.id ? null : d.id; ctx.state.puces = null; ctx.rendre(); },
  tuileNoter: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), salle = salleDe(ctx.doc, d.salle), v = salle && salle.voies.find(x => x.id === d.id); if (!v) return;
    const deja = toutesTentatives(ctx.programme, ctx.doc).some(x => x.voieId === v.id);
    const t = tentativeDe(v, salle, Object.fromEntries(Object.entries({ k: cleRattachement(ctx, s, sa, d.disc || v.disc), res: d.res, sec: d.res === "sec" ? 1 : undefined, style: d.res === "ok" ? (deja ? "Après travail" : "À vue") : undefined }).filter(([, x]) => x !== undefined)));
    ajouterTentative(ctx, s, t); montrerPuces(ctx, s, t, "tuile-" + v.id); ctx.rendre(); },
  // R65 (8.48) : un essai de plus sur un bloc du jour
  jourRes: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), t0 = (sa.tentatives || [])[+d.i]; if (!t0) return;
    const t = { t: Date.now(), k: cleRattachement(ctx, s, sa, t0.disc), res: d.res };
    for (const c of ["disc", "cot", "cotSalle", "profil", "couleur", "nom", "salle", "voieId", "carac"]) if (t0[c] !== undefined && t0[c] !== "") t[c] = t0[c];
    if (!t.voieId) t.profil = t0.profil || ""; if (d.res === "sec") t.sec = 1;
    ajouterTentative(ctx, s, t); montrerPuces(ctx, s, t, "jour"); ctx.rendre(); },
  pucePrecise: (ctx, d) => { const s = courant(ctx);
    ctx.modifierSeance(s.id, "précision", x => { const t = (x.tentatives || []).find(y => String(y.t) === String(d.t)); if (!t) return;
      if (d.champ === "sec") t.sec = +d.valeur; else if (t[d.champ] === d.valeur) delete t[d.champ]; else t[d.champ] = d.valeur; }, { annulable: false });
    clearTimeout(ctx.state.pucesMinuteur); ctx.state.puces = null; ctx.rendre(); },
  secteurIci: (ctx, d, el) => { try { localStorage.setItem(CLE_SECTEUR(d.salle), el.value || ""); } catch { /* rien */ } ctx.state.tuileOuverte = null; ctx.rendre(); },
  demarrerNoter: ctx => { actions.demarrer(ctx); const s = courant(ctx); ctx.modifierSeance(s.id, "noter seulement", x => { x.mode = "noter"; }, { annulable: false }); ctx.rendre(true); },
  noterRepos: (ctx, d) => { const s = courant(ctx), T = ctx.minuteur.minuteurActif();
    if (T && T.type === "repos" && T.seanceId === s.id && !d.choix) { ctx.minuteur.arreter(); ctx.rendre(); return; }
    const duree = +d.d; if (!(duree > 0)) return actions.noterReposChoix(ctx);
    if (ctx.state.modal) ctx.fermerModal(); ctx.minuteur.lancer({ type: "repos", phases: [{ label: "Repos", duree }], seanceId: s.id }); ctx.rendre(); },
  // R96 (8.52) : une liste (la roue de l'iPhone) de 1 à 20 min, puis 25, 30, 45, 60
  noterReposChoix: ctx => ctx.ouvrirModal({ type: "externe", rendu: fenetreRepos }),
  modeNoter: ctx => { const s = courant(ctx); if (ctx.state.modal) ctx.fermerModal(); ctx.modifierSeance(s.id, "noter seulement", x => { demarrerSiBesoin(x); x.mode = "noter"; }); ctx.rendre(true); },
  modeGuide: ctx => { const s = courant(ctx); if (ctx.state.modal) ctx.fermerModal(); ctx.modifierSeance(s.id, "séance guidée", x => { delete x.mode; }); ctx.rendre(true); },
  // S4 : un appui sur une étape à venir l'ouvre en aperçu ; « Y aller › » (allerA) ou « Fermer »
  apercu: (ctx, d) => { const s = courant(ctx); ctx.state.apercu = `${s.id}|${d.k}`; ctx.rendre(); },
  apercuFermer: ctx => { ctx.state.apercu = null; ctx.rendre(); },
  // « ✓ Fait · suivant » : coche l'étape en cours et passe à la prochaine pas encore faite
  suivant: ctx => { const s = courant(ctx), sa = ctx.saisie(s.id), etapes = etapesSeance(s, sa), c = etapeCourante(sa, etapes); if (!c) return;
    ctx.modifierSeance(s.id, "étape faite", x => { demarrerSiBesoin(x); x.faites = x.faites || {}; if (!avecRonds(c)) x.faites[c.k] = Math.max(1, x.faites[c.k] || 0);
      avancer(x, etapes, c.k); }); ctx.rendre(); proposerFin(ctx, s); },
  // Dernière étape : « ✓ Fait » et on passe au bilan
  suivantFin: ctx => { actions.suivant(ctx); ctx.fermerToast(); ctx.agir("bilanOuvrir"); },
  // Case ✓ : coche ou décoche ; cocher l'étape en cours fait avancer
  cocher: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), etapes = etapesSeance(s, sa), e = etapes.find(x => x.k === d.k), finie = etapeFinie(sa, e), cour = etapeCourante(sa, etapes);
    ctx.modifierSeance(s.id, finie ? "étape décochée" : "étape faite", x => { x.faites = x.faites || {};
      if (finie) { if (e.grimpe && nbNotes(x, e) >= e.n * Math.max(1, e.serie || 1)) x.faites[e.k] = -1; else delete x.faites[e.k]; } else { demarrerSiBesoin(x); x.faites[e.k] = avecRonds(e) ? e.n : 1; if (cour && cour.k === e.k) { avancer(x, etapes, e.k); } } }); ctx.rendre();
    proposerFin(ctx, s); },
  // Rond i : un passage de plus (ou de moins si on retouche le dernier rond plein) ; la dernière fait avancer
  rond: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), etapes = etapesSeance(s, sa), e = etapes.find(x => x.k === d.k), i = +d.i, n = nbFait(sa, e), cour = etapeCourante(sa, etapes);
    const nouveau = i < n ? i : i + 1;
    ctx.modifierSeance(s.id, "passage", x => { demarrerSiBesoin(x); x.faites = x.faites || {}; if (nouveau) x.faites[e.k] = nouveau; else delete x.faites[e.k];
      if (nouveau >= e.n && cour && cour.k === e.k) { avancer(x, etapes, e.k); } });
    if (nouveau > n && nouveau < e.n && ctx.doc.reglages.reposAuto) lancerRepos(ctx, s, ctx.saisie(s.id), e);
    ctx.rendre(); proposerFin(ctx, s); },
  sousFait: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), etapes = etapesSeance(s, sa), m = +d.m, e = etapes.find(x => x.k === d.k), c = e && sousEnCours(ctx, sa, e); if (!c) return;
    ctx.modifierSeance(s.id, "sous-étape faite", x => { demarrerSiBesoin(x); if (cocherSous(x, d.k, c.i, m)) avancer(x, etapes, d.k); }); ctx.rendre(); proposerFin(ctx, s); },
  // Q12 (8.48) : une sous-étape se coche ou se décoche dans n'importe quel ordre (séance guidée et liste « À faire »)
  sousCocher: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), etapes = etapesSeance(s, sa), m = +d.m, i = +d.i, faire = !sousFaitesListe(sa, d.k, m).includes(i), cour = etapeCourante(sa, etapes);
    ctx.modifierSeance(s.id, faire ? "sous-étape faite" : "sous-étape décochée", x => { demarrerSiBesoin(x); if (cocherSous(x, d.k, i, m, faire) && cour && cour.k === d.k && x.mode !== "noter") avancer(x, etapes, d.k); }); ctx.rendre(); proposerFin(ctx, s); },
  // « Suivante › » : on passe à l'étape d'après sans cocher celle-ci (elle reste à faire dans le plan)
  planModifier: ctx => { const s = courant(ctx); ouvrirEditeur(ctx, { cible: s.id, contenu: s.contenu }); },
  passer: ctx => { const s = courant(ctx), sa = ctx.saisie(s.id), etapes = etapesSeance(s, sa), c = etapeCourante(sa, etapes); if (!c) return;
    ctx.modifierSeance(s.id, "étape sautée", x => { demarrerSiBesoin(x); if (!etapeFinie(x, c)) { x.sautees = x.sautees || {}; x.sautees[c.k] = 1; } avancer(x, etapes, c.k); }); ctx.rendre(); },
  allerA: (ctx, d) => { const s = courant(ctx); ctx.modifierSeance(s.id, "j'en suis là", x => { x.curseur = d.k; }, { annulable: false }); ctx.state.ouverts.delete("e" + d.k); ctx.state.apercu = null; ctx.rendre(); },
  forme: (ctx, d) => { const s = courant(ctx);
    if (d.f === "pastop") return ctx.ouvrirModal({ type: "pasTop", seanceId: s.id, quoi: [], zone: "", niveau: 0 });
    ctx.modifierSeance(s.id, "forme du jour", sa => { sa.recup = { ...FORMES[d.f] }; sa.douleur = { ...(sa.douleur || {}), avant: 0, zoneAvant: "" }; }); ctx.rendre(); },
  reprendre: ctx => { const s = courant(ctx); ctx.modifierSeance(s.id, "reprise", sa => { delete sa.fin; }); ctx.rendre(); },
  desauter: ctx => { const s = courant(ctx); ctx.modifierSeance(s.id, "séance non sautée", sa => { delete sa.statut; delete sa.raison; }); ctx.rendre(); },
  repos: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id); lancerRepos(ctx, s, sa, etapeDe(ctx, s, sa, d.k)); ctx.rendre(); },
  chrono: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), e = etapeDe(ctx, s, sa, d.k);
    const phases = e.cote ? [{ label: titreAction(e) + " · côté 1", duree: e.chrono }, { label: "Changement", duree: 5 }, { label: titreAction(e) + " · côté 2", duree: e.chrono }] : [{ label: titreAction(e), duree: e.chrono }];
    ctx.minuteur.lancer({ type: "chrono", phases, seanceId: s.id, k: e.k }); ctx.rendre(); },
  fractions: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), e = etapeDe(ctx, s, sa, d.k);
    ctx.minuteur.lancer({ type: "fractions", phases: [{ label: "Course", duree: e.fractions.course }, { label: "Marche", duree: e.fractions.marche }], boucles: e.n, seanceId: s.id, k: e.k }); ctx.rendre(); },
  guide: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), e = etapeDe(ctx, s, sa, d.k);
    ctx.minuteur.lancer({ type: "guide", phases: ctx.data.routines.filter(r => r.routine === e.nom).map(r => ({ label: r.etape, duree: r.duree || 30 })), seanceId: s.id, k: e.k }); ctx.rendre(); },
  mesureSaisie: (ctx, d, el) => { const s = courant(ctx), v = el.value === "" ? null : +el.value, sem = semaineDe(ctx.doc.reglages.dateDebut || ctx.data.dateDebut, s.date);
    ctx.modifier("mesure", doc => { const sa = doc.seances[s.id] = doc.seances[s.id] || {}; sa.mesures = sa.mesures || {}; doc.mesures[sem] = doc.mesures[sem] || {};
      if (v === null) { delete sa.mesures[d.cle]; delete doc.mesures[sem][d.cle]; } else { sa.mesures[d.cle] = v; doc.mesures[sem][d.cle] = v; } }); },
  // Liste déroulante de la salle du jour (en tête de la séance)
  salleListe: (ctx, d, el) => { const s = courant(ctx), disc = discipline(s, ctx.saisie(s.id));
    if (el.value === "__nouvelle") { ctx.ouvrirModal({ type: "salle", nom: "", typeSalle: disc, cotation: { Voie: { mode: "standard", liste: [] }, Bloc: { mode: "standard", liste: [] } }, noms: [], pourSeance: s.id, pourDisc: disc }); return; }
    actions.choisirSalle(ctx, { id: el.value }); },
  choixSalleOuvrir: ctx => { const s = courant(ctx); ctx.ouvrirModal({ type: "choixSalle", seanceId: s.id, disc: discipline(s, ctx.saisie(s.id)) }); },
  choisirSalle: (ctx, d) => { const s = courant(ctx), disc = discipline(s, ctx.saisie(s.id));
    ctx.modifier("salle", doc => { const sa = doc.seances[s.id] = doc.seances[s.id] || {}; sa.salle = d.id; retenirSalle(doc, disc, d.id); }, { annulable: false }); ctx.rendre(); },
  noterOuvrir: ctx => { const s = courant(ctx), sa = ctx.saisie(s.id); ctx.ouvrirModal({ type: "noter", seanceId: s.id, disc: discSaisie(ctx, s, sa), fCouleur: "", fCot: "" }); },
  discSaisie: (ctx, d) => { const s = courant(ctx); ctx.state.discSaisie = { id: s.id, disc: d.valeur }; const m = ctx.state.modal; if (m && m.type === "noter") { m.disc = d.valeur; m.fCouleur = ""; m.fCot = ""; m.fEtat = ""; } ctx.rendre(); },
  cotDeplier: (ctx, d) => { const S = ctx.state.cotsDepliees = ctx.state.cotsDepliees || new Set(); S.has(d.k) ? S.delete(d.k) : S.add(d.k); ctx.rendre(); },
  cotTout: (ctx, d) => { const S = ctx.state.cotsOuvertes = ctx.state.cotsOuvertes || new Set(); S.has(d.k) ? S.delete(d.k) : S.add(d.k); ctx.rendre(); },
  rapideSec: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), disc = d.disc || discSaisie(ctx, s, sa), salle = salleCourante(ctx, s, sa, disc);
    ctx.ouvrirModal({ type: "externe", rendu: () => h`<h2>En haut avec sec · ${deuxCot(salle, disc, "", d.cot)}</h2><p class="petit">Un seul passage : combien de repos sur la corde ?</p>
      <div class="choix echelle">${[1, 2, 3, 4, 5, 6].map(n => h`<button data-act="noterRapide" data-disc="${disc}" data-cot="${d.cot}" data-res="sec" data-sec="${n}">${n}</button>`)}</div><div class="actions"><button data-act="mFermer">Annuler</button></div>` }); },
  rapideAutre: (ctx, d = {}) => { const s = courant(ctx), sa = ctx.saisie(s.id), disc = d.disc || discSaisie(ctx, s, sa); ctx.ouvrirModal({ type: "externe", rendu: fenetreRapideAutre, seanceId: s.id, disc }); },
  // Un appui ajoute la ligne ; un appui sur une ligne déjà ajoutée la retire
  rapideAjouter: (ctx, d) => { const m = ctx.state.modal; ctx.modifierSeance(m.seanceId, "cotation", x => { x.rapides = x.rapides || {}; const l = x.rapides[m.disc] || [];
      x.rapides[m.disc] = l.includes(d.valeur) ? l.filter(c => c !== d.valeur) : [...l, d.valeur]; }, { annulable: false }); ctx.fermerModal(); ctx.rendre(); },
  noterDeplier: (ctx, d) => { ctx.state.noterDeplie = d.k; ctx.rendre(); },
  noterFiltreListe: (ctx, d, el) => { ctx.state.modal[d.k] = el.value; ctx.rendre(); },
  noterFiltre: (ctx, d) => { const m = ctx.state.modal; if (d.k === "tout") { m.fCouleur = ""; m.fCot = ""; m.fEtat = ""; } else m[d.k] = m[d.k] === d.valeur ? "" : d.valeur; ctx.rendre(); },
  murOuvrir: (ctx, d) => ctx.ouvrir("salle", { salleId: d.id }),
  // « + encore » : même voie (de la salle : sa fenêtre rapide ; sans voie : la fenêtre du passage, pré-remplie)
  encore: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), t = sa.tentatives[+d.i]; if (!t) return;
    if (t.voieId && salleDe(ctx.doc, t.salle) && salleDe(ctx.doc, t.salle).voies.some(v => v.id === t.voieId)) return actions.voieRapide(ctx, { id: t.voieId, salle: t.salle });
    ctx.ouvrirModal({ type: "resultat", seanceId: s.id, k: cleRattachement(ctx, s, sa, t.disc), disc: t.disc, cot: t.cot, cotSalle: t.cotSalle, profil: t.profil || "Vertical", res: "", sec: 1, style: "", couleur: t.couleur || "", nom: t.nom || "", cause: "", salle: t.salle || "", nouvelle: false }); },
  voieRapide: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), disc = d.disc || discSaisie(ctx, s, sa), salle = (d.salle && salleDe(ctx.doc, d.salle)) || salleCourante(ctx, s, sa, disc), v = salle && salle.voies.find(x => x.id === d.id); if (!v) return;
    ctx.ouvrirModal({ type: "voieRapide", seanceId: s.id, salleId: salle.id, voieId: v.id, disc, res: "", sec: 1, cause: "" }); },
  noterRapide: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), disc = d.disc || discSaisie(ctx, s, sa);
    const salle = salleCourante(ctx, s, sa, disc);
    const t = { t: Date.now(), k: cleRattachement(ctx, s, sa, disc), disc, cot: d.cot, cotSalle: salle ? cotSalleDe(salle, disc, d.cot).split(" / ")[0] || "" : "", profil: "", res: d.res, ...(d.res === "sec" ? { sec: Math.max(1, +d.sec || 1) } : {}), ...(salle ? { salle: salle.id } : {}) };
    ajouterTentative(ctx, s, t);
    if (ctx.state.modal) ctx.fermerModal();
    if (ctx.saisie(s.id).fin) ctx.toast(`${t.res === "sec" ? `En haut avec ${t.sec} sec` : resLabel(t)} · ${cotLibelle(t)} · ${disc === "Bloc" ? "bloc déjà fait" : "voie déjà faite"}`, () => ctx.store.annuler(), { label: disc === "Bloc" ? "Nouveau bloc" : "Nouvelle voie", action: () => ctx.modifierSeance(s.id, "nouvelle voie", x => { const y = (x.tentatives || []).find(z => z.t === t.t); if (y) y.nouvelle = true; }) });
    ctx.rendre(); },
  nouvelleVoieOuvrir: ctx => { const s = courant(ctx), sa = ctx.saisie(s.id), disc = discSaisie(ctx, s, sa), salle = salleCourante(ctx, s, sa, disc), c = cotationDe(salle, disc);
    ctx.ouvrirModal({ type: "nouvelleVoie", seanceId: s.id, salleId: salle.id, disc, couleur: "", cotSalle: "", chiffre: "", nom: "", profil: profilHabituel(salle, ctx.state.dernierSecteur || null), secteurId: ctx.state.dernierSecteur || "", mode: c.mode }); },
  resultat: ctx => { const s = courant(ctx), sa = ctx.saisie(s.id), disc = discSaisie(ctx, s, sa), dernier = (sa.tentatives || []).slice(-1)[0];
    ctx.ouvrirModal({ type: "resultat", seanceId: s.id, k: cleRattachement(ctx, s, sa, disc), disc, cot: dernier ? dernier.cot : "", profil: "Vertical", res: "", sec: 1, style: "", couleur: "", nom: "", cause: "", salle: sa.salle || "", salleEch: (salleCourante(ctx, s, sa, disc) || {}).id || "" }); },
  resultatEditer: (ctx, d) => { const s = courant(ctx), sa = ctx.saisie(s.id), t = sa.tentatives[+d.i]; ctx.ouvrirModal({ type: "resultat", seanceId: s.id, edit: +d.i, ...t, refTentative: refPassage(ctx, s.id, t), comment: undefined, sec: t.sec || 1, profil: t.profil || "Vertical", style: t.style || "" }); },
  douleurOuvrir: ctx => ctx.ouvrirModal({ type: "douleur", seanceId: courant(ctx).id, zone: "", niveau: 3 }),
  sauterOuvrir: ctx => ctx.ouvrirModal({ type: "sauter", seanceId: courant(ctx).id, raison: "" }),
  bilanOuvrir: (ctx, d) => { const s = d && d.id ? ctx.seance(d.id) : courant(ctx), sa = ctx.saisie(s.id), disc = discipline(s, sa);
    // R77 (8.49) : une seule fenêtre de bilan pour toutes les séances (l'ancienne « À préciser » y est intégrée : relier, réussites)
    // Heures proposées : celles de la séance si elle a été suivie, sinon la durée prévue finissant maintenant (aujourd'hui) ou à partir de 18 h (un autre jour)
    // B9 : une séance prévue plus tard mais faite aujourd'hui (« Déjà faite → bilan ») est datée d'aujourd'hui, jamais dans le futur
    const prevue = dureeSeance(s, etapesSeance(s, sa), ctx.data, ctx.doc.reglages) * 1000, auj = ctx.aujourdhui(), jour = (sa.dateReelle || s.date) > auj ? auj : sa.dateReelle || s.date;
    let debut = sa.debut, fin = sa.fin || (sa.debut ? Date.now() : null);
    if (!debut) { if (jour === auj) { fin = Date.now(); debut = fin - prevue; } else { debut = new Date(`${jour}T18:00:00`).getTime(); fin = debut + prevue; } }
    if (sa.duree != null && sa.debut) fin = sa.debut + sa.duree * 60000;
    ctx.ouvrirModal({ type: "bilan", seanceId: s.id, disc, effort: sa.effort ?? "", apres: (sa.douleur || {}).apres ?? 0, zone: (sa.douleur || {}).zone || "", notes: sa.notes || "", hDebut: hhmm(debut), hFin: hhmm(fin), jour, dateReelle: jour !== s.date ? jour : "",
      choix: {}, noterEnCours: sa.mode === "noter" && !sa.fin, grilleOuv: !(sa.tentatives || []).some(t => !t.approx),
      grille: Object.fromEntries([...new Set((sa.tentatives || []).filter(t => t.approx).map(t => `${t.cot}|${t.res}|${t.disc || disc}`))].map(k => [k, (sa.tentatives || []).filter(t => t.approx && `${t.cot}|${t.res}|${t.disc || disc}` === k).length])), details: false,
      ...(f => ({ forme: f, formeAvant: f }))(sa.recup ? ({ vert: "bien", orange: "moyen", rouge: "pastop" })[forme(sa, ctx.data.params)] || "" : "") }); },
  hierBilan: (ctx, d) => actions.bilanOuvrir(ctx, { id: d.id }),                                   // on reste sur la séance du jour
  hierSautee: (ctx, d) => ctx.ouvrirModal({ type: "sauter", seanceId: d.id, raison: "" }),
  hierPlusTard: (ctx, d) => { try { localStorage.setItem(CLE_PLUS_TARD, `${d.id}|${ctx.aujourdhui()}`); } catch { /* ignore */ } ctx.rendre(); },   // replié jusqu'à demain
  hierRouvrir: ctx => { try { localStorage.removeItem(CLE_PLUS_TARD); } catch { /* ignore */ } ctx.rendre(); },
  etoileVoie: (ctx, d) => { ctx.modifier("voie à essayer", doc => { const v = salleDe(doc, d.salle).voies.find(x => x.id === d.id); if (v.etoile) delete v.etoile; else v.etoile = ctx.aujourdhui(); }); ctx.rendre(); },
  feuVu: (ctx, d) => { ctx.modifier("feu vert vu", doc => { doc.feuxVus[d.id] = ctx.aujourdhui(); }, { annulable: false }); ctx.rendre(); },
  menu: ctx => { const s = courant(ctx), sa = ctx.saisie(s.id); ctx.ouvrirModal({ type: "menu", seanceId: s.id, surPage: true, avant: !sa.debut && !sa.fin }); },  // depuis la séance : pas ce que la page montre déjà
  supprimerLibre: ctx => { const s = courant(ctx); if (!confirm("Supprimer cette séance et ses saisies ?")) return;
    ctx.modifier("suppression de séance", d => { d.ops = d.ops.filter(o => o.cible !== s.id); delete d.seances[s.id]; }); ctx.state.seanceId = null; ctx.ouvrir("programme"); },
  prec: ctx => naviguer(ctx, -1), suiv: ctx => naviguer(ctx, 1),
};
function naviguer(ctx, pas) { const P = ctx.programme, i = P.findIndex(s => s.id === courant(ctx).id); const n = P[i + pas]; if (n) { ctx.state.seanceId = n.id; ctx.state.ouverts = new Set(); ctx.rendre(true); } }
