// ecrans/programme.js — le programme semaine par semaine, la semaine dépliée, les outils de semaine.
import { texteCot, cotCourte } from "../objectif.js";
import { h, si, classes, ico, pli, forcerOuvert, liste } from "../html.js";
import { etatSeance, etapesSeance, dureeSeance, activiteAffichee, nomSeance, discipline, seanceARegler } from "../programme.js";
import { semaineDe, dateSeance, ajouterJours, jourMois, court, hm, JOURS, nomJour, jourSemaine } from "../dates.js";
import { reussi, dateDe } from "../analyse.js";
import { feuxBloc, finBloc } from "../blocs.js";
import * as editeur from "./editeur.js";
import { carteHier } from "./seance.js";

// Repères d'état, les mêmes partout : ✓ faite, ✗ sautée, ● en cours (ou aujourd'hui), ○ à venir, ? passée sans nouvelles
const ICONE = { faite: "✓", abilan: "✓", sautee: "✗", encours: "●", aujourdhui: "●", passee: "?", avenir: "" };

export function rendre(ctx) {
  const P = ctx.programme, { state, doc, data } = ctx, auj = ctx.aujourdhui(), debut = doc.reglages.dateDebut || data.dateDebut;
  const semaines = [...new Set(P.map(s => s.semaine))].sort((a, b) => a - b), wNow = semaineDe(debut, auj);
  if (state.semaineVue !== null && !semaines.includes(state.semaineVue)) state.semaineVue = semaines.includes(wNow) ? wNow : semaines[0];   // null = tout replié
  const phases = []; for (const w of semaines) { const s0 = P.find(s => s.semaine === w && s.bloc) || P.find(s => s.semaine === w) || {}; const bloc = (s0.phase || "").split(" · ")[0], id = s0.bloc || "";
    if (!phases.length || phases[phases.length - 1].bloc !== bloc || phases[phases.length - 1].id !== id) phases.push({ bloc, id, semaines: [] }); phases[phases.length - 1].semaines.push(w); }
  // Un bout du programme de départ qui porte le même nom qu'un bloc construit (ex. semaine 1 avant B1) : à part, « Avant le bloc »
  for (const ph of phases) ph.avant = !ph.id && phases.some(x => x.id && x.bloc === ph.bloc);
  const proch = prochaineSeance(ctx, auj);
  // R48 + R49 (8.43) : en haut « Aujourd'hui » — les rappels réunis en une ligne « À régler » (la sauvegarde en retard reste en entier),
  // puis la carte du jour (Commencer, Noter seulement, « Ensuite… ») ; R50 : « Ton programme » à part, sur un panneau
  const R = elementsARegler(ctx, auj, wNow);
  // 8.60 (N16) : sans programme (ni importé, ni bloc construit) : un journal, et de quoi commencer
  if (!doc.programmeBase && !(doc.blocs || []).length) return programmeVide(ctx, auj, R, proch);
  let out = h`${carteRestaurer(ctx)}<section class="zone-auj"><p class="zone-titre">Aujourd'hui · ${court(auj)}</p>${R.urgent}${ligneARegler(R.items)}${carteAujourdhui(ctx, auj, proch)}</section><div class="prog-section"><h2>Ton programme</h2></div><div class="prog-panneau">`;
  // Les blocs (B1, B2…) : une carte par bloc, son état se voit (en cours : ouvert, bord ocre ; terminé : atténué ; à venir : pointillés).
  // Dedans, une ligne par semaine, avec la phase en pastille de couleur (mêmes couleurs que l'assistant).
  // R29 : le bloc en cours est toujours ouvert en arrivant ; R50 (8.43) : plus de titres « Avant » / « Après », le panneau suffit
  for (const ph of phases) {
    const construit = ph.id ? (doc.blocs || []).find(x => x.id === ph.id) : ph.avant ? null : (doc.blocs || []).filter(x => x.nom === ph.bloc).pop(), semB = P.filter(s => ph.semaines.includes(s.semaine) && !s.bonus), faitesB = semB.filter(s => ctx.saisie(s.id).fin).length;
    const fin = ph.semaines[ph.semaines.length - 1], etat = ph.semaines.includes(wNow) ? "en-cours" : fin < wNow ? "termine" : "avenir";
    const nomB = ph.avant ? "Avant le bloc" : (ph.bloc || "Programme").replace(/^B(\d+)$/, "Bloc $1"), pct = semB.length ? Math.round(100 * faitesB / semB.length) : 0;
    let resume = "";
    if (etat === "termine") { const F = construit ? feuxBloc(construit, { programme: P, doc, aujourdhui: dateSeance(debut, fin, "Dimanche"), dateDebut: debut }).filter(f => !f.info) : [];
      resume = h`<span class="petit">terminé · ${F.length ? `feux ${F.filter(f => f.ok).length}/${F.length}` : `${faitesB}/${semB.length}`}</span>`; }
    if (etat === "avenir") resume = h`<span class="petit">dès le ${jourMois(dateSeance(debut, ph.semaines[0], "Lundi"))}</span>`;
    const sous = h`${ph.semaines[0] === fin ? `semaine ${fin}` : `semaines ${ph.semaines[0]} → ${fin}`}${construit && construit.plan && construit.plan.objectif ? ` · objectif ${construit.plan.objectif.disc.toLowerCase()} ${cotCourte(ctx.doc, ctx.data, construit.plan.objectif.disc, construit.plan.objectif.cot)}` : ""}`;
    const cleB = `prog-bloc-${ph.id || (ph.avant ? "avant-" : "") + (ph.bloc || "p")}${etat === "termine" ? "-fini" : ""}`;
    if (etat === "en-cours" && state.arriveeProgramme) forcerOuvert(cleB);
    // R29 + R32 (8.42) : le titre sur une ligne ; dessous les semaines et l'objectif ; puis une jauge lisible « 6 / 24 séances »
    const titreB = etat === "en-cours"
      ? h`<span class="bloc-l1"><span class="bloc-nom">${nomB}${construit ? ` · ${construit.titre}` : ""}</span><span class="tag-encours">en cours</span></span><span class="bloc-sous petit">${sous}</span><span class="bloc-jauge"><span class="jauge-bloc"><i style="width:${pct}%"></i></span><b>${faitesB} / ${semB.length} séances</b></span>`
      : h`<span class="bloc-l1">${etat === "termine" ? h`<span class="bloc-point fait" aria-hidden="true">✓</span>` : h`<span class="bloc-point" aria-hidden="true"></span>`}<span class="bloc-nom">${nomB}${construit ? ` · ${construit.titre}` : ""}</span></span><span class="bloc-sous petit">${sous}</span>`;
    out = h`${out}${pli(cleB, etat === "en-cours", titreB, () => contenuBloc(ph, construit), { resume, classe: `carte bloc-prog bloc-${etat}` })}`;
  }
  out = h`${out}</div>`;
  state.arriveeProgramme = false;
  function contenuBloc(ph, construit) { let o = h``;
    // N14 (8.49) : la fiche du bloc (ce qui a été saisi dans l'assistant), en tête du bloc
    // R85a (8.50) : un vrai bouton, juste sous la jauge
    // R102 (8.55) : pleine largeur, le détail dans le bouton
    if (construit) o = h`<button class="contour btn-fiche-bloc" data-act="ficheBlocOuvrir" data-id="${construit.id}"><span class="fb-l1">${ico("cible")} Fiche du bloc</span><span class="fb-l2">objectif, jours, phases, séances, feux verts</span></button>`;
    // 8.48 : dans le bloc en cours, les semaines passées (2 ou plus) se replient en une ligne « ✓ Semaines 1 à 5 » ; un appui les déplie.
    // Les séances sans nouvelles (« ? 2 ») restent comptées sur cette ligne.
    const passees = ph.semaines.filter(w => w < wNow), cleP = `sem-passees-${ph.id || ph.bloc || "p"}`, enCours = ph.semaines.includes(wNow);
    const replier = enCours && passees.length >= 2 && !state.ouverts.has(cleP);
    if (enCours && passees.length >= 2) {
      const sP = P.filter(s => passees.includes(s.semaine) && !s.bonus), fP = sP.filter(s => ctx.saisie(s.id).fin).length, tP = sP.filter(s => etatSeance(s, ctx.saisie(s.id), auj) === "passee").length;
      o = h`${o}<div class="semaine sem-passee sem-groupe"><span class="sem-point" aria-hidden="true">✓</span><button class="semaine-tete" data-act="plier" data-k="${cleP}" aria-expanded="${String(!replier)}"><span class="sem-nom"><b>Semaines ${passees[0]} à ${passees[passees.length - 1]}</b> <span class="petit">· ${fP}/${sP.length}</span></span><span class="sem-droite">${tP ? h`<span class="sem-trous" title="Séances sans nouvelles">? ${tP}</span>` : ""}<span class="pli-fleche" aria-hidden="true">${replier ? "▸" : "▾"}</span></span></button></div>`;
    }
    for (const w of ph.semaines) {
      if (enCours && passees.length >= 2 && replier && w < wNow) continue;
      const sem = P.filter(s => s.semaine === w), principales = sem.filter(s => !s.bonus), faites = principales.filter(s => ctx.saisie(s.id).fin).length, phase = (sem[0] || {}).phase || "", ph2 = phaseDe(phase);
      const ouverte = state.semaineVue === w, temps = w < wNow ? "passee" : w === wNow ? "encours" : "avenir";
      const trous = temps === "passee" ? principales.filter(s => etatSeance(s, ctx.saisie(s.id), auj) === "passee").length : 0;
      // R33 (8.42) : une ligne de temps à gauche — ✓ passée, ● en cours, ○ à venir ; R34 : l'étiquette prend la couleur de la phase ;
      // R36 : une semaine passée avec des séances sans nouvelles le dit (« ? 2 »)
      o = h`${o}<div class="semaine sem-${temps} ${classes(ouverte && "ouverte", w === wNow && "courante")}"><span class="sem-point" aria-hidden="true">${temps === "passee" ? "✓" : ""}</span>
        <button class="semaine-tete" data-act="semaine" data-w="${w}"><span class="sem-nom"><b>Semaine ${w}</b> ${si(w !== wNow, () => h`<span class="petit">· ${jourMois(dateSeance(debut, w, "Lundi"))}</span>`)}</span><span class="sem-droite">${ph2.nom ? h`<span class="chip-phase ph-${ph2.type}">${ph2.nom}</span>` : ""}${trous ? h`<span class="sem-trous" title="Séances sans nouvelles">? ${trous}</span>` : ""}<span class="sem-compte">${faites}/${principales.length}</span></span></button>
        ${si(ouverte, () => semaineDetail(ctx, w, sem, auj))}</div>`;
    }
    return o; }
  return { html: out, titre: h`<b>Programme</b>` };
}

// La phase d'une semaine : son nom court (« Construction », « Consolider le 5b ») et son type (pour la couleur de la pastille)
const TYPES_PHASE = [["decharge", /décharge/i], ["realisation", /réalisation/i], ["respiration", /respiration/i], ["construction", /construction/i], ["base", /\bbase\b/i]];
export function phaseDe(label) { const nom = String(label || "").replace(/^[^·]*·\s*/, "").replace(/^S\d+(-\d+)?\s+/, "").trim(); return { nom, type: (TYPES_PHASE.find(([, re]) => re.test(nom)) || ["autre"])[0] }; }

// Fin d'un bloc construit : son bilan (feux, séances, niveau avant / après) et « Construire le bloc suivant », pendant 2 semaines
function carteBilanBloc(ctx, wNow) {
  const { doc, data } = ctx, debut = doc.reglages.dateDebut || data.dateDebut, B = ctx.bilan;
  const vu = id => { try { return !!localStorage.getItem(`grimpe-bilan-bloc-${id}`); } catch { return false; } };
  return (doc.blocs || []).filter(b => finBloc(b) < wNow && wNow <= finBloc(b) + 2 && !vu(b.id)).map(b => {
    const fin = dateSeance(debut, finBloc(b), "Dimanche"), F = feuxBloc(b, { programme: ctx.programme, doc, aujourdhui: fin, dateDebut: debut }).filter(f => !f.info);
    const S = ctx.programme.filter(s => s.bloc === b.id && !s.bonus), faites = S.filter(s => ctx.saisie(s.id).fin).length, disc = (b.plan && b.plan.objectif && b.plan.objectif.disc) || "Bloc";
    const avant = b.plan && b.plan.depart ? b.plan.depart[disc] : "", apres = (B.consolides[`${disc}-Vertical`] || {}).niveau || "—";
    return h`<div class="carte carte-bilan-bloc"><div class="cc-tete">${ico("cible")}<b>${b.nom} · ${b.titre} : terminé</b></div>
      <div class="ligne-res"><span>Séances faites</span><b>${faites}/${S.length}</b></div>
      <div class="ligne-res"><span>Niveau consolidé en ${disc.toLowerCase()}</span><b>${avant || "—"} → ${apres}</b></div>
      ${F.map(f => h`<div class="ligne-res"><span>${texteCot(ctx, f.titre)}</span><b class="${f.ok ? "ok" : ""}">${f.ok ? "✓ atteint" : "pas encore"}</b></div>`)}
      <div class="ed-rangee"><button class="principal" data-act="assistantOuvrir" data-suite="${b.id}">Construire le bloc suivant</button><button data-act="bilanBlocVu" data-id="${b.id}">Plus tard</button></div></div>`; });
}

// App vide (nouvelle installation, téléphone changé…) : proposer tout de suite de restaurer une sauvegarde
const CLE_VIDE = "grimpe-depart-vide-vu";
// D2 : rappel de sauvegarde : 3 séances faites ou plus depuis le dernier export (ou le dernier envoi GitHub réussi).
// Ne fait que rappeler : le bouton ouvre la page Sauvegarde, rien n'est changé à la sauvegarde elle-même.
function carteSauvegarde(ctx) {
  if (ctx.state.sauvegardePlusTard) return "";
  const d = ctx.doc, sync = d.derniereSync, ref = Math.max(d.dernierExport ? new Date(d.dernierExport).getTime() : 0, sync && sync.ok ? new Date(sync.quand).getTime() : 0);
  const n = Object.values(d.seances || {}).filter(s => s.fin && s.fin > ref).length;
  if (n < 3) return "";
  return h`<div class="carte carte-sauvegarde"><b>${n} séances depuis ta dernière sauvegarde</b><p class="petit">${ref ? `Dernière : ${new Date(ref).toLocaleDateString("fr-BE")}.` : "Aucune sauvegarde pour l'instant."}</p>
    <div class="ed-rangee"><button class="principal" data-act="ouvrirVue" data-vue="sauvegarde">Sauvegarder</button><button data-act="sauvegardePlusTard">Plus tard</button></div></div>`;
}
function carteRestaurer(ctx) {
  const d = ctx.doc, vide = !Object.keys(d.seances || {}).length && !(d.salles || []).length && !(d.passagesAnciens || []).length;
  let vu = false; try { vu = !!localStorage.getItem(CLE_VIDE); } catch { /* ignore */ }
  if (!vide || vu) return "";
  return h`<div class="carte carte-restaurer"><b>Tu avais déjà des données ?</b><p class="petit">Restaure-les depuis une sauvegarde (fichier, texte copié, ou GitHub).</p>
    <div class="ed-rangee"><button class="principal" data-act="copierOuExporter">Restaurer…</button><button data-act="departVide">Non, je commence</button></div></div>`;
}

// N1 : les séances « Noter seulement » terminées mais pas encore précisées : une carte chacune, qui ouvre « À préciser »
function cartesAPreciser(ctx) {
  return ctx.programme.filter(s => { const sa = ctx.saisie(s.id); return sa.mode === "noter" && sa.fin && !sa.precise; }).map(s => { const sa = ctx.saisie(s.id), n = (sa.tentatives || []).filter(t => t.res === "ok" && !t.approx).length;
    return h`<div class="carte carte-preciser"><span><b>À préciser</b><br><span class="petit">${nomSeance(s, sa)} · ${court(sa.dateReelle || s.date)} · ${n} réussite${n > 1 ? "s" : ""}</span></span><button class="principal" data-act="preciserOuvrir" data-id="${s.id}">Préciser</button></div>`; });
}
// 8.60 (N16) : le Programme d'un carnet sans programme — « Noter une séance », « Construire un bloc », « Importer un programme », puis les dernières séances
function programmeVide(ctx, auj, R, proch) {
  const faites = ctx.programme.filter(s => ctx.saisie(s.id).fin).sort((a, b) => (dateDe(b, ctx.doc) > dateDe(a, ctx.doc) ? 1 : -1)).slice(0, 5);
  const ligne = s => { const sa = ctx.saisie(s.id), n = (sa.tentatives || []).length;
    return h`<button class="mini-seance" data-act="bandeOuvrir" data-id="${s.id}"><span><b>${court(dateDe(s, ctx.doc))}</b> · ${nomSeance(s, sa)}</span><span class="petit">${n} passage${n > 1 ? "s" : ""}${sa.duree || (sa.fin && sa.debut) ? ` · ${hm(sa.duree || Math.round((sa.fin - sa.debut) / 1000))}` : ""}</span></button>`; };
  const html = h`<section class="zone-auj"><p class="zone-titre">Aujourd'hui · ${court(auj)}</p>${R.urgent}${ligneARegler(R.items)}${proch ? carteAujourdhui(ctx, auj, proch) : ""}
    <div class="carte carte-sans-prog"><b>Pas de programme</b><p class="petit">Note tes séances librement ; un programme peut venir plus tard.</p>
      <div class="prog-vide-btns"><button class="principal" data-act="creationOuvrir">${ico("play")} Noter une séance</button>
        <button class="contour" data-act="assistantOuvrir">${ico("cible")} Construire un bloc</button>
        <button class="contour" data-act="programmeImporterOuvrir">${ico("recevoir")} Importer un programme</button></div></div></section>
    ${si(faites.length, () => h`<p class="zone-titre">Tes dernières séances</p><div class="carte liste-mini">${faites.map(ligne)}</div>`)}`;
  return { html, titre: h`<b>Programme</b>` };
}

// Le bloc 1 refait ensemble (modèle « Le 5 en bloc ») : proposé une fois, jusqu'à ce qu'il soit créé ou écarté
const CLE_MODELE = "grimpe-modele-cinq-bloc-vu";
function carteModele(ctx, wNow) {
  let vu = false; try { vu = !!localStorage.getItem(CLE_MODELE); } catch { /* ignore */ }
  if (true || vu || wNow > 8 || (ctx.doc.blocs || []).some(b => b.plan && b.plan.modele === "cinq-bloc")) return "";      // 8.60 (A31) : carte propre au programme de départ de Red, retirée ; le modèle reste dans l'assistant (Modèle ›)
  return h`<div class="carte carte-modele"><b>Ton bloc 1 refait est prêt</b><p class="petit">« Le 5 en bloc » remplace les semaines 2 à 8. Les séances déjà faites restent.</p>
    <div class="ed-rangee"><button data-act="assistantOuvrir" data-modele="cinq-bloc" data-recap="1">Voir</button><button data-act="modeleEcarter">Plus tard</button></div></div>`;
}

// La prochaine séance à faire : après aujourd'hui, pas encore commencée ni faite ni sautée (une séance faite en avance n'y est plus)
export function prochaineSeance(ctx, auj) {
  return ctx.programme.find(s => { const sa = ctx.saisie(s.id); return s.date > auj && !s.bonus && !sa.debut && !sa.fin && etatSeance(s, sa, auj) !== "sautee" && !(sa.dateReelle && sa.dateReelle <= auj); }) || null;
}
// R49 (8.43) : la carte du jour — les séances du jour (prévues aujourd'hui, ou faites aujourd'hui en avance), « Commencer » et « Noter seulement »
// tant qu'elles ne sont pas commencées ; dessous, « Ensuite : » la prochaine séance (remplace le bouton « Prochaine » de la barre du haut)
function carteAujourdhui(ctx, auj, proch) {
  const P = ctx.programme, ok = s => etatSeance(s, ctx.saisie(s.id), auj) !== "sautee";
  const du = P.filter(s => ((ctx.saisie(s.id).dateReelle || s.date) === auj) && ok(s));
  return h`<div class="carte carte-auj">${du.length ? du.map(s => { const sa = ctx.saisie(s.id), e = etatSeance(s, sa, auj), et = etapesSeance(s, sa);
    const fait = e === "faite" || e === "abilan", reel = sa.debut && sa.fin ? Math.round(((sa.duree != null ? sa.duree * 60 : (sa.fin - sa.debut - (sa.pauseTotale || 0)) / 1000))) : null;
    const avant = !sa.debut && !sa.fin, grimpe = ["Voie", "Bloc"].includes(discipline(s, sa));
    return h`<button class="auj-seance" data-act="ouvrirSeance" data-id="${s.id}" data-activite="${activiteAffichee(s, sa)}"><span><b>${nomSeance(s, sa)}</b>${s.bonus ? h` <span class="tag-bonus">bonus</span>` : ""} <span class="petit">· ${s.date === auj ? "" : `prévue ${court(s.date)} · `}${fait && reel != null ? `✓ faite en ${hm(reel)}` : `≈ ${hm(dureeSeance(s, et, ctx.data, ctx.doc.reglages))}${fait ? " · ✓ faite" : e === "encours" ? " · en cours" : ""}`}</span></span><span class="auj-go" aria-hidden="true">›</span></button>
      ${si(avant, h`<div class="auj-btns" data-activite="${activiteAffichee(s, sa)}"><button class="principal" data-act="aujDemarrer" data-id="${s.id}">${ico("play")} Commencer</button>${si(grimpe, h`<button data-act="aujNoter" data-id="${s.id}">${ico("play")} Noter seulement</button>`)}</div>`)}`; })
    : h`<p class="auj-repos">Pas de séance prévue aujourd'hui.</p>`}
    ${si(proch, () => h`<button class="auj-ensuite" data-act="ouvrirSeance" data-id="${proch.id}"><span>Ensuite : <b>${court(proch.date)} · ${nomSeance(proch, ctx.saisie(proch.id))}</b></span><span aria-hidden="true">›</span></button>`)}</div>`;
}

// R48 (8.43) : tout ce qui attend une réponse, réuni : sauvegarde, bloc refait, bilan de bloc, séance d'hier, « à préciser »,
// séances sans nouvelles, mesures. Une ligne « ⚠ N à régler » sur la page ; le détail (les mêmes cartes) dans une fenêtre.
// La sauvegarde reste en entier sur la page si la dernière date de plus de 7 jours (ou s'il n'y en a jamais eu).
function elementsARegler(ctx, auj, wNow) {
  const { doc, data } = ctx, debut = doc.reglages.dateDebut || data.dateDebut, lundi = dateSeance(debut, wNow, "Lundi"), items = [];
  let urgent = "";
  const sv = carteSauvegarde(ctx);
  if (sv) { const sync = doc.derniereSync, ref = Math.max(doc.dernierExport ? new Date(doc.dernierExport).getTime() : 0, sync && sync.ok ? new Date(sync.quand).getTime() : 0);
    const n = Object.values(doc.seances || {}).filter(x => x.fin && x.fin > ref).length;
    // R53 (8.44) : même urgente, la sauvegarde tient sur une ligne, avec son bouton au bout
    if (!ref || Date.now() - ref > 7 * 864e5) urgent = h`<div class="ligne-sauvegarde"><span><b>${n} séance${n > 1 ? "s" : ""}</b>&nbsp;${ref ? `depuis le ${new Date(ref).toLocaleDateString("fr-BE").slice(0, 5)}` : "à sauver"}</span><button class="principal" data-act="ouvrirVue" data-vue="sauvegarde">Sauvegarder</button><button class="ls-fermer" data-act="sauvegardePlusTard" aria-label="Plus tard">✕</button></div>`;
    else items.push({ court: "sauvegarde", html: sv }); }
  // 8.60 (Q60) : le programme d'avant n'est plus dans l'app ; tant que son fichier n'est pas importé, on le rappelle
  if (doc.programmeAImporter && !doc.programmeBase) items.push({ court: "programme à importer", html: h`<div class="carte carte-importer"><b>Ton programme de base est à importer</b><p class="petit">Il n'est plus dans l'app : sur ton PC, <code>grimpe.py app</code> fabrique <code>programme-${doc.programmeAImporter}.json</code>. Tes séances notées restent dans ton journal ; elles retrouvent leur place à l'import.</p>
    <div class="ed-rangee"><button class="principal" data-act="programmeImporterOuvrir">${ico("recevoir")} Importer</button><button data-act="programmeAImporterOublier">Je n'en ai plus besoin</button></div></div>` });
  const mo = carteModele(ctx, wNow); if (mo) items.push({ court: "bloc refait", html: mo });
  carteBilanBloc(ctx, wNow).forEach(b => items.push({ court: "bilan du bloc", html: b }));
  const hier = seanceARegler(ctx.programme, doc, auj), hc = carteHier(ctx);
  if (hier && hc && String(hc).includes("carte hier")) items.push({ court: `${court(hier.date).slice(0, 3).toLowerCase()}. ${nomSeance(hier, ctx.saisie(hier.id)).toLowerCase()}`, html: hc });
  const ap = cartesAPreciser(ctx); if (ap.length) items.push({ court: `${ap.length} à préciser`, html: h`${ap}` });
  const sr = seancesARegler(ctx, auj, lundi).filter(s => !hier || s.id !== hier.id);
  if (sr.length) items.push({ court: `${sr.length} séance${sr.length > 1 ? "s" : ""} sans nouvelles`, html: h`<div class="carte"><b>Sans nouvelles</b><p class="petit">Pour chacune : faite (tu donnes le bilan) ou sautée.</p><div class="a-regler">${sr.map(s => h`<div class="a-regler-ligne" data-activite="${activiteAffichee(s, ctx.saisie(s.id))}"><span><b>${nomSeance(s, ctx.saisie(s.id))}</b><br><span class="petit">${court(s.date)}</span></span>
      <button class="petit-btn" data-act="aReglerSautee" data-id="${s.id}">Sautée</button><button class="petit-btn" data-act="ouvrirSeance" data-id="${s.id}">Faite ›</button></div>`)}</div></div>` });
  const j = jourSemaine(auj), sansMesures = x => !(doc.mesures[x] && Object.keys(doc.mesures[x]).length), mes = [];
  if (j >= 5 && sansMesures(wNow)) mes.push(h`<button class="item" data-act="mesuresOuvrir" data-w="${wNow}"><span>Mesures de la semaine</span><span class="petit">week-end ›</span></button>`);
  if (j === 0 && wNow > 1 && sansMesures(wNow - 1)) mes.push(h`<button class="item" data-act="mesuresOuvrir" data-w="${wNow - 1}"><span>Mesures de la semaine ${wNow - 1}</span><span class="petit">si tu les as ›</span></button>`);
  if (mes.length) items.push({ court: "mesures", html: h`<div class="carte"><b>Mesures</b><div class="liste">${mes}</div></div>` });
  return { items, urgent };
}
function ligneARegler(items) {
  if (!items.length) return "";
  return h`<button class="ligne-regler" data-act="aReglerOuvrir"><span>⚠ <b>${items.length} à régler</b> <span class="petit">· ${items.map(x => x.court).join(", ")}</span></span><span aria-hidden="true">›</span></button>`;
}

// Les séances passées (7 jours avant la semaine compris) sans bilan ni « sautée »
function seancesARegler(ctx, auj, lundi) {
  return ctx.programme.filter(s => s.date < auj && s.date >= ajouterJours(lundi, -7) && (s.bonus ? ["abilan", "encours"] : ["abilan", "encours", "passee"]).includes(etatSeance(s, ctx.saisie(s.id), auj)));
}
// La fenêtre « À régler » : les cartes elles-mêmes, une sous l'autre (elle se met à jour à chaque réponse)
function fenetreARegler(ctx) {
  const auj = ctx.aujourdhui(), { doc, data } = ctx, debut = doc.reglages.dateDebut || data.dateDebut, R = elementsARegler(ctx, auj, semaineDe(debut, auj));
  // A16 (8.45) : une ligne par élément (nom court + ›) ; un appui déplie sa carte. Un seul élément : déplié d'office.
  const ouvert = (x, i) => R.items.length === 1 || ctx.state.ouverts.has(`ar-${x.court}`);
  return h`<h2>À régler</h2>${R.items.length ? h`<div class="regler-liste">${R.items.map((x, i) => h`<div class="ar-item"><button class="ar-ligne" data-act="plier" data-k="ar-${x.court}"><span>${x.court.charAt(0).toUpperCase() + x.court.slice(1)}</span><span aria-hidden="true">${ouvert(x, i) ? "▾" : "›"}</span></button>${si(ouvert(x, i), () => h`<div class="ar-detail">${x.html}</div>`)}</div>`)}</div>` : h`<p>Tout est réglé ✓</p>`}
    <div class="actions"><button class="fermer" data-act="mFermer">Fermer</button></div>`;
}
function semaineDetail(ctx, w, sem, auj) {
  const { doc, data } = ctx, debut = doc.reglages.dateDebut || data.dateDebut, lundi = dateSeance(debut, w, "Lundi");
  const jours = JOURS.map((j, i) => { const d = ajouterJours(lundi, i); return { j, d, seances: ctx.programme.filter(s => s.date === d) }; });
  const mesures = doc.mesures[w] && Object.keys(doc.mesures[w]).length, wNow = semaineDe(debut, auj);
  // R51 (8.43) : ce qui était « À faire » ici (séances sans nouvelles, mesures) est dans « À régler », en haut de la page
  // Bilan de la semaine (dès qu'une séance est faite)
  const faites = sem.filter(s => ctx.saisie(s.id).fin), ts = faites.flatMap(s => ctx.saisie(s.id).tentatives || []), efforts = faites.map(s => ctx.saisie(s.id).effort).filter(x => x != null);
  const bilanSem = faites.length ? `${faites.length} séance${faites.length > 1 ? "s" : ""} faite${faites.length > 1 ? "s" : ""}${ts.length ? ` · ${ts.length} passage${ts.length > 1 ? "s" : ""}, ${ts.filter(reussi).length} réussi${ts.filter(reussi).length > 1 ? "s" : ""}` : ""}${efforts.length ? ` · effort moyen ${(efforts.reduce((a, b) => a + b, 0) / efforts.length).toFixed(1).replace(".", ",")}` : ""}` : "";
  // Passages hors séance de la semaine : une ligne, qu'on touche pour les voir
  const dim = ajouterJours(lundi, 6), hors = (doc.passagesAnciens || []).filter(p => p.date && p.date >= lundi && p.date <= dim);
  const ligneHors = hors.length ? h`<button class="item ligne-hors" data-act="ouvrirVue" data-vue="historique"><span>Grimpe libre · ${hors.length} passage${hors.length > 1 ? "s" : ""}${(n => n ? ` · ${n} réussi${n > 1 ? "s" : ""}` : "")(hors.filter(p => p.res === "ok").length)}</span><span class="petit">voir ›</span></button>` : "";
  return h`${si(bilanSem, h`<p class="bilan-sem">${bilanSem}</p>`)}${ligneHors}<div class="jours">${jours.map(x => h`<div class="jour ${x.d === auj ? "auj" : ""}">${x.seances.length === 1 ? h`<button class="jour-nom jour-btn" data-act="ouvrirSeance" data-id="${x.seances[0].id}">${x.j.slice(0, 3)}<br><span class="petit">${x.d.slice(8, 10)}</span></button>` : h`<div class="jour-nom">${x.j.slice(0, 3)}<br><span class="petit">${x.d.slice(8, 10)}</span></div>`}
      ${x.seances.map(s => { const sa = ctx.saisie(s.id), e = etatSeance(s, sa, auj), a = activiteAffichee(s, sa), t = sa.tentatives || [];
        // R4 (8.40) : la bande dit tout — durée (prévue, ou réelle si faite), résultat, bonus, déplacée ; appui long : le menu de la séance
        const dur = (e === "faite" || e === "abilan") && sa.debut && sa.fin ? Math.round(sa.duree != null ? sa.duree * 60 : (sa.fin - sa.debut - (sa.pauseTotale || 0)) / 1000) : dureeSeance(s, etapesSeance(s, sa), data, doc.reglages);
        return h`<div class="jour-seance"><button class="pastille-seance etat-${e} ${s.bonus ? "bonus" : ""}" data-act="ouvrirSeance" data-appui="seanceMenu" data-id="${s.id}" data-activite="${a}" aria-label="${nomSeance(s, sa)}">${ICONE[e] || a[0]}</button>
          <span class="jour-duree">${hmCourt(dur)}</span>${si(e === "faite" && t.length, h`<span class="jour-res">${t.filter(reussi).length}/${t.length}</span>`)}${si(s.bonus, h`<span class="jour-mot">bonus</span>`)}${si(s.dateFixee, h`<span class="jour-mot">déplacée</span>`)}</div>`; })}</div>`)}</div>
    <p class="petit jours-aide">Appui long : options · Options › Modifier une semaine</p>
`;
}
// « 1 h 22 » → « 1h22 », « 37 min » → « 37 min » : tient sous une pastille
const hmCourt = sec => hm(sec).replace(" h ", "h");

export function menuEcran(ctx) { const carte = !!document.querySelector("#ecran .carte-modele [data-act=assistantOuvrir], #ecran .carte-bilan-bloc [data-act=assistantOuvrir]");   // pas de doublon avec la page
  // H50 (8.50) : Options rassemble ce qui se modifie (R84 : semaine, bloc) ; les ✎ et la Fiche du bloc restent des raccourcis
  return { titre: "Programme", items: [{ label: "+ Séance", act: "creationOuvrir" }, { label: "Importer un programme…", act: "programmeImporterOuvrir" }, ...(carte ? [] : [{ label: "+ Nouveau bloc (assistant)", act: "assistantOuvrir" }]),
    { label: "Modifier une semaine…", act: "semaineModifOuvrir" }, ...((ctx.doc.blocs || []).length ? [{ label: "Modifier un bloc…", act: "blocModifOuvrir" }] : [])] }; }

// Options › « Modifier une semaine… » / « Modifier un bloc… » : choisir dans des listes, puis l'action
const groupeDe = (ctx, w) => { const s = ctx.programme.find(x => x.semaine === w && x.bloc); return s ? s.bloc : ""; };
const semainesDe = (ctx, g) => [...new Set(ctx.programme.map(s => s.semaine))].sort((a, b) => a - b).filter(w => groupeDe(ctx, w) === g);
const nomGroupe = (ctx, g) => { const b = (ctx.doc.blocs || []).find(x => x.id === g); return b ? `${b.nom.replace(/^B(\d+)$/, "Bloc $1")}${b.titre ? ` · ${b.titre}` : ""}` : "Programme de départ"; };
function fenetreSemaine(ctx, M = ctx.state.modal) {
  const debut = ctx.doc.reglages.dateDebut || ctx.data.dateDebut, wNow = semaineDe(debut, ctx.aujourdhui()), ouverte = ctx.state.semaineVue;
  const groupes = [...new Set([...ctx.programme].sort((a, b) => a.semaine - b.semaine).map(s => groupeDe(ctx, s.semaine)))];
  const libW = w => { const s = ctx.programme.find(x => x.semaine === w), ph = phaseDe((s || {}).phase || "").nom; return `Semaine ${w} · dès le ${jourMois(dateSeance(debut, w, "Lundi"))}${ph ? ` · ${ph}` : ""}${w === wNow ? " · cette semaine" : ""}`; };
  const mes = ctx.doc.mesures[M.w] && Object.keys(ctx.doc.mesures[M.w]).length;
  return h`<h2>Modifier une semaine</h2>
    <div class="choix compact">${h`<button data-act="semModifAller" data-w="${wNow}" class="${M.w === wNow ? "choisi" : ""}">Cette semaine</button>`}${si(ouverte && ouverte !== wNow, h`<button data-act="semModifAller" data-w="${ouverte}" class="${M.w === ouverte ? "choisi" : ""}">Semaine ouverte (${ouverte})</button>`)}</div>
    ${liste("g", groupes.map(g => [g, nomGroupe(ctx, g)]), M.g, { act: "semModifChoix", vide: null, label: "Bloc" })}
    ${liste("w", semainesDe(ctx, M.g).map(w => [String(w), libW(w)]), String(M.w), { act: "semModifChoix", vide: null, label: "Semaine" })}
    <div class="actions-colonne"><button class="gros contour" data-act="mesuresOuvrir" data-w="${M.w}">${ico("regle")} Mesures${mes ? " ✓" : ""}</button><button class="gros contour" data-act="pauseOuvrir" data-w="${M.w}">${ico("pause")} Faire une pause</button><button class="gros contour" data-act="copieSemaineOuvrir" data-w="${M.w}">Copier · répéter</button></div>
    <div class="actions"><button data-act="mFermer">Fermer</button></div>`;
}
function fenetreBloc(ctx, M = ctx.state.modal) {
  const B = ctx.doc.blocs || [];
  return h`<h2>Modifier un bloc</h2>${liste("id", B.map(b => [b.id, `${nomGroupe(ctx, b.id)} · semaines ${b.debut} → ${b.debut + (b.nb || 8) - 1}`]), M.id, { act: "blocModifChoix", vide: null, label: "Bloc" })}
    <div class="actions-colonne"><button class="gros contour" data-act="ficheBlocOuvrir" data-id="${M.id}">${ico("cible")} Fiche du bloc</button><button class="gros contour" data-act="assistantOuvrir" data-bloc="${M.id}">${ico("crayon")} Modifier (assistant)</button><button class="gros contour danger" data-act="blocRetirer" data-id="${M.id}">Retirer ce bloc</button></div>
    <div class="actions"><button data-act="mFermer">Fermer</button></div>`;
}
export const actions = {
  // N14 (8.49) : la fiche du bloc vit avec l'assistant (chargé à la demande)
  ficheBlocOuvrir: async (ctx, d) => { try { const m = await import("./assistant.js"); ctx.ouvrirModal({ type: "externe", rendu: m.ficheBloc, id: d.id }); } catch (e) { console.error(e); ctx.toast("La fiche du bloc n'a pas pu s'ouvrir"); } },
  sauvegardePlusTard: ctx => { ctx.state.sauvegardePlusTard = true; ctx.rendre(); },
  aReglerOuvrir: ctx => ctx.ouvrirModal({ type: "externe", rendu: fenetreARegler }),
  // R49 (8.43) : Commencer / Noter seulement depuis la carte du jour : ouvre la séance, puis lance comme son propre bouton
  aujDemarrer: (ctx, d) => { ctx.agir("ouvrirSeance", { id: d.id }); ctx.agir("demarrer"); },
  aujNoter: (ctx, d) => { ctx.agir("ouvrirSeance", { id: d.id }); ctx.agir("demarrerNoter"); },
  aReglerSautee: (ctx, d) => { ctx.modifierSeance(d.id, "séance sautée", sa => { sa.statut = "sautee"; delete sa.debut; delete sa.fin; }); ctx.rendre(); },
  semaineModifOuvrir: (ctx, d) => { const debut = ctx.doc.reglages.dateDebut || ctx.data.dateDebut, w = (d && +d.w) || ctx.state.semaineVue || semaineDe(debut, ctx.aujourdhui()), ws = [...new Set(ctx.programme.map(s => s.semaine))];
    const w2 = ws.includes(w) ? w : Math.min(...ws); ctx.ouvrirModal({ type: "externe", rendu: fenetreSemaine, w: w2, g: groupeDe(ctx, w2) }); },
  semModifAller: (ctx, d) => { const m = ctx.state.modal; m.w = +d.w; m.g = groupeDe(ctx, m.w); ctx.rendre(); },
  semModifChoix: (ctx, d, el) => { const m = ctx.state.modal; if (d.champ === "g") { m.g = el.value; m.w = semainesDe(ctx, m.g)[0]; } else m.w = +el.value; ctx.rendre(); },
  blocModifOuvrir: ctx => { const debut = ctx.doc.reglages.dateDebut || ctx.data.dateDebut, wNow = semaineDe(debut, ctx.aujourdhui()), B = ctx.doc.blocs || [];
    const b = B.find(x => wNow >= x.debut && wNow < x.debut + (x.nb || 8)) || B[B.length - 1]; if (!b) return; ctx.ouvrirModal({ type: "externe", rendu: fenetreBloc, id: b.id }); },
  blocModifChoix: (ctx, d, el) => { ctx.state.modal.id = el.value; ctx.rendre(); },
  semaine: (ctx, d) => { ctx.state.semaineVue = ctx.state.semaineVue === +d.w ? null : +d.w; ctx.rendre();
    if (ctx.state.semaineVue === +d.w) { const t = document.querySelector(`#ecran [data-act=semaine][data-w="${d.w}"]`); if (t) ctx.montrer(t.parentElement); } },
  // « Cette semaine » : ouvre le bloc qui la contient (même si un autre bloc est déplié), déplie la semaine et l'amène à l'écran
  semaineAujourdhui: ctx => { const w = semaineDe(ctx.doc.reglages.dateDebut || ctx.data.dateDebut, ctx.aujourdhui()), s = ctx.programme.find(x => x.semaine === w && x.bloc) || ctx.programme.find(x => x.semaine === w);
    const nb = s ? (s.phase || "").split(" · ")[0] : "", avant = s && !s.bloc && (ctx.doc.blocs || []).some(x => x.nom === nb);
    ctx.state.semaineVue = w; if (s) forcerOuvert(`prog-bloc-${s.bloc || (avant ? "avant-" : "") + (nb || "p")}`); ctx.rendre();
    const t = document.querySelector(`#ecran [data-act=semaine][data-w="${w}"]`); if (t) { const haut = (document.getElementById("entete").offsetHeight || 52) + 12;
      window.scrollTo({ top: Math.max(0, window.scrollY + t.getBoundingClientRect().top - haut), behavior: "smooth" }); } },
  preciserOuvrir: (ctx, d) => ctx.agir("bilanOuvrir", { id: d.id }),
  // R18 (8.41) : la séance retient l'écran d'où on l'ouvre (Programme, Progrès…) ; la flèche ‹ y ramène
  ouvrirSeance: (ctx, d) => ctx.ouvrir("seance", { seanceId: d.id, origine: ctx.state.vue === "seance" ? ctx.state.origine || "programme" : ctx.state.vue }),
  copieSemaineOuvrir: (ctx, d) => ctx.ouvrirModal({ type: "copieSemaine", w: +d.w, mode: "repeter", dest: +d.w + 1, n: 1 }),
  progres: ctx => ctx.ouvrir("progres"),
  modeleEcarter: ctx => { try { localStorage.setItem(CLE_MODELE, "1"); } catch { /* ignore */ } ctx.rendre(); ctx.toast("Retrouve-le dans Options › + Nouveau bloc"); },
  blocRetirer: (ctx, d) => { const b = (ctx.doc.blocs || []).find(x => x.id === d.id); if (!b) return;
    ctx.modifier(`bloc ${b.nom} retiré`, x => { x.blocs = x.blocs.filter(y => y.id !== d.id); }); ctx.toast(`${b.nom} · ${b.titre} retiré : le programme d'avant revient`, () => ctx.agir("annuler")); },
  bilanBlocVu: (ctx, d) => { try { localStorage.setItem(`grimpe-bilan-bloc-${d.id}`, "1"); } catch { /* ignore */ } ctx.rendre(); },
  // 8.60 (Q60) : importer un fichier programme (grimpe.py, un coach)
  programmeImporterOuvrir: ctx => ctx.ouvrirModal({ type: "importProgramme", prog: null, erreur: "" }),
  programmeAImporterOublier: ctx => { if (!confirm("Ne plus rappeler l'import du programme de base ? Tes séances notées restent dans ton journal.")) return; ctx.modifier("programme à importer oublié", d => { d.programmeAImporter = null; }); ctx.rendre(); },
  departVide: ctx => { try { localStorage.setItem(CLE_VIDE, "1"); } catch { /* ignore */ } ctx.rendre(); },
  seanceMenu: (ctx, d) => { ctx.state.seanceId = d.id; ctx.ouvrirModal({ type: "menu", seanceId: d.id }); },
  passageHorsSeance: ctx => ctx.ouvrirModal({ type: "passageAncien", date: ctx.aujourdhui(), dateInconnue: false, disc: "Voie", cot: "", chiffre: "", profil: "Vertical", res: "", n: 1, couleur: "", nom: "", salle: "" }),
  creationOuvrir: ctx => editeur.ouvrir(ctx, { date: ctx.aujourdhui(), activite: "Voie", contenu: "" }),
  mesuresOuvrir: (ctx, d) => ctx.ouvrirModal({ type: "mesures", semaine: +d.w, ...(ctx.doc.mesures[+d.w] || {}) }),
  pauseOuvrir: (ctx, d) => ctx.ouvrirModal({ type: "pause", depuis: +d.w, n: 1 }),
};
