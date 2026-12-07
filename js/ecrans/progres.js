// ecrans/progres.js — d'abord un tableau de bord (4 tuiles, et la douleur récente), une ligne de conseil, ensuite le détail. Rien n'est calculé ici.
import { texteCot, cotRef, cotCourte } from "../objectif.js";
import { h, si, lier, pli, info, ico, forcerOuvert, brut, ecranVide } from "../html.js";
import { court, semaineDe, ecartJours, hm } from "../dates.js";
import { etapesSeance, dureeSeance, etatSeance } from "../programme.js";
import { dureeMinutes, dateDe } from "../analyse.js";
import { hexDe, salleDe, salleReference, cotSalleDe } from "../salles.js";
import { rendreHistorique, ligneObjectif, jalonsDe, jalonVu, carteJalon, actions as ACTIONS_HIST } from "./hist.js";
import * as O from "../objectif.js";

const FORME = { vert: "Bonne forme", orange: "Forme moyenne", rouge: "Forme basse" };
const barre = (val, max, classe = "") => h`<span class="barre ${classe}"><span style="width:${max ? Math.min(100, val / max * 100) : 0}%"></span></span>`;

// D3 : la courbe du niveau consolidé (vertical), semaine après semaine, voie et bloc
function courbeNiveaux(B, ech, lab = (d, c) => c) {
  const E = (B.evolution || []).filter(x => x.Voie || x.Bloc);
  if (E.length < 2) return h`<p class="petit">La courbe de ton niveau apparaît dès 2 semaines avec un niveau consolidé.</p>`;
  const W = 320, H = 150, g = 34, d = 12, rang = (disc, c) => ech[disc].indexOf(String(c));
  // L'axe vertical : un rang commun (voie et bloc ont leurs propres cotes, chacune sur sa propre échelle normalisée)
  const series = ["Voie", "Bloc"].map(disc => ({ disc, pts: E.map((x, i) => x[disc] ? [i, rang(disc, x[disc]), x[disc]] : null).filter(Boolean) })).filter(s => s.pts.length);
  const tous = series.flatMap(s => s.pts.map(p => p[1])), lo = Math.min(...tous) - 1, hi = Math.max(...tous) + 1;
  const X = i => g + (i * (W - g - d)) / Math.max(1, E.length - 1), Y = r => H - 22 - ((r - lo) * (H - 34)) / Math.max(1, hi - lo);
  const chemin = pts => pts.map((p, k) => (k ? `H${X(p[0]).toFixed(1)}V${Y(p[1]).toFixed(1)}` : `M${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`)).join("");
  return h`<figure class="courbe-niveau"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du niveau consolidé">
    ${E.map((x, i) => (i % Math.ceil(E.length / 8) === 0 || i === E.length - 1) ? brut(`<text x="${X(i).toFixed(1)}" y="${H - 6}" class="cn-axe" text-anchor="middle">S${x.semaine}</text>`) : "")}
    ${series.map(s => brut(`<path d="${chemin(s.pts)}" class="cn-ligne cn-${s.disc.toLowerCase()}"/>` + s.pts.filter((p, k) => k === 0 || p[2] !== s.pts[k - 1][2]).map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.5" class="cn-pt cn-${s.disc.toLowerCase()}"/><text x="${(X(p[0]) + 5).toFixed(1)}" y="${(Y(p[1]) - 6).toFixed(1)}" class="cn-val cn-${s.disc.toLowerCase()}">${lab(s.disc, p[2])}</text>`).join("")))}
  </svg><figcaption class="petit">${series.map(s => h`<span class="cn-leg cn-${s.disc.toLowerCase()}">● ${s.disc}</span> `)}· niveau consolidé en fin de semaine</figcaption></figure>`;
}
export function rendre(ctx) {
  const B = ctx.bilan, { data, doc, state } = ctx;
  let out = h``;
  for (const f of B.nouveauxFeux) out = h`${out}<div class="carte feu-carte"><div><b><span class="feu-pt ok"></span> Feu vert : ${texteCot(ctx, f.titre)}</b><br><span class="petit">${f.criteres.map(c => `${texteCot(ctx, c.t)} : ${c.val}${c.pct ? " %" : ""}`).join(" · ")}</span></div><button data-act="feuVu" data-id="${f.id}">Vu !</button></div>`;

  // Douleur récente (épisode en cours, ou moins de 14 jours) : un bandeau rouge au-dessus de tout ; sinon rien
  const recente = B.episodes.filter(e => !e.fin || ecartJours(e.dernier, B.aujourdhui) <= 14).sort((a, b) => b.dernier < a.dernier ? -1 : 1)[0];
  if (recente) { const j = ecartJours(recente.dernier, B.aujourdhui);
    out = h`${out}<button class="bandeau-douleur ${recente.max <= 3 ? "legere" : ""}" data-act="pgOuvrir" data-cle="pg-douleurs">${ico("alerte")} <span><b>Douleur : ${recente.zone} ${recente.max}/10</b> · ${j === 0 ? "aujourd'hui" : j === 1 ? "hier" : `il y a ${j} jours`}${recente.fin ? "" : " · en cours"}</span><span class="bande-go">›</span></button>`; }

  // Le tableau de bord : 4 tuiles (un appui ouvre la section détaillée)
  const ech = data.echelles, wNow = semaineDe(B.dateDebut, B.aujourdhui);
  const fleche = disc => { const m = B.meilleures.filter(x => x[`${disc}-Vertical`]); if (m.length < 2) return ""; const r = x => ech[disc].indexOf(String(x[`${disc}-Vertical`]).replace(/\+$/, ""));
    const d = r(m[m.length - 1]) - Math.max(...m.slice(0, -1).map(r)); return d > 0 ? "↑" : ""; };
  // Progrès compte sur l'échelle de l'app (toutes salles confondues) ; depuis la 8.57 il affiche la salle de référence d'abord (cr / cc)
  const enSalle = (disc, cot) => { const s = cot && salleReference(ctx.doc, disc), x = s ? cotSalleDe(s, disc, cot).split(" / ")[0] : ""; return x && String(x) !== String(cot) ? x : ""; };
  const parSalle = (disc, cot) => { const x = enSalle(disc, cot); return x ? h` <span class="petit eq-salle">(salle : ${x})</span>` : ""; };
  // 8.57 (« harmonise tout ») : les cotations dans l'échelle de la salle de référence, l'app à côté (« 4 · ≈ 5+ ») ; courtes dans les tuiles et les résumés
  const cr = (disc, cot) => cot ? cotRef(ctx.doc, ctx.data, disc, cot, { exact: true }) : "", cc = (disc, cot) => cot ? cotCourte(ctx.doc, ctx.data, disc, cot, { exact: true }) : "";
  const niv = ["Voie", "Bloc"].map(disc => { const c = Object.values(B.consolides).find(x => x.disc === disc && x.groupe === "Vertical"); return [disc, c && c.niveau]; });
  const feuxP = B.feux.filter(f => !f.info), feuxOk = feuxP.filter(f => f.ok).length;
  const chS = B.charge.semaines, cur = (chS.find(x => x.semaine === wNow) || {}).charge || 0, prev = chS.filter(x => x.semaine < wNow).slice(-4), moy = prev.length ? prev.reduce((t, x) => t + x.charge, 0) / prev.length : 0;
  // Escalade cette semaine : les heures de grimpe (voie, bloc, extérieur) faites et prévues ; course, maison et autres sports à part
  const grimpe = x => ["Voie", "Bloc", "Escalade extérieur"].includes(x.activite);
  const semPrevues = ctx.programme.filter(x => x.semaine === wNow && !x.bonus && grimpe(x)), faitesSem = semPrevues.filter(x => ctx.saisie(x.id).fin).length;
  const minPrevues = Math.round(semPrevues.reduce((t, x) => t + dureeSeance(x, etapesSeance(x, ctx.saisie(x.id)), data, doc.reglages), 0) / 60);
  const minFaites = Math.round(ctx.programme.filter(x => x.semaine === wNow && grimpe(x) && ctx.saisie(x.id).fin).reduce((t, x) => t + (dureeMinutes(ctx.saisie(x.id)) || 0), 0));
  const rapport = moy ? cur / moy : null, nbProj = B.voies.filter(v => v.essais > 0 && v.reussies === 0 && (v.voieId || v.couleur || v.nom)).length;
  // H51 (8.52) : les tuiles sont posées plus bas, comme onglets (voir « tuilesOnglets »)

  // Le conseil : une carte, avec l'avancement vers le prochain cap et un accès direct ; la forme et la vigilance sur leur propre ligne
  const conseil = B.phrases.find(p => /^(cap|faible|aisance)/.test(p.cle)) || B.phrases[0], SECTION = { cap: "pg-feux", faible: "pg-travailler", aisance: "pg-niveau", niveau: "pg-niveau", semaine: "pg-charge" };
  // Un bouton seulement s'il mène ailleurs : la prochaine séance dure (celle des essais sur l'objectif)
  const auj = ctx.aujourdhui(), prochaineDure = ctx.programme.find(x => x.date >= auj && /« Projet »/.test(x.contenu) && !["faite", "abilan", "sautee"].includes(etatSeance(x, ctx.saisie(x.id), auj)));
  // Forme basse ou moyenne et un autre sport soutenu au programme cette semaine : le conseil le dit
  const soutenu = ctx.programme.find(x => x.semaine === wNow && x.date >= auj && x.activite === "Autre sport" && /intensité soutenue/.test(x.contenu) && !ctx.saisie(x.id).fin);
  const alerteForme = B.formeJour && B.formeJour.forme !== "vert" && soutenu ? `Forme ${B.formeJour.forme === "rouge" ? "basse" : "moyenne"} : passe l'autre sport soutenu de ${soutenu.jour.toLowerCase()} en facile, ou reporte-le.` : "";
  // R19 (8.41) : le conseil en une ligne, qui ouvre la section dont il parle ; la forme, la vigilance et la prochaine séance dure vont dans l'onglet Semaine
  const S = {};
  // R98 (8.52) : le conseil se déplie sur place (texte entier + « Voir dans … › ») au lieu d'ouvrir une section où il n'est pas écrit
  const cleConseil = (conseil && SECTION[String(conseil.cle).replace(/-.*/, "")]) || "pg-travailler", conseilOuv = ctx.state.ouverts.has("pg-conseil");
  const NOM_SECTION = { "pg-feux": "Mes objectifs", "pg-travailler": "À travailler", "pg-niveau": "Niveau consolidé", "pg-charge": "Charge par semaine" };
  const ligneConseil = h`<div class="ligne-conseil-bloc ${conseilOuv ? "ouvert" : ""}"><button class="ligne-conseil" data-act="plier" data-k="pg-conseil" aria-expanded="${String(conseilOuv)}"><span class="lc-ico">${ico("ampoule")}</span><span class="lc-txt">${conseil ? conseil.texte : "Pas encore de conseil : grimpe, note deux ou trois voies, et reviens."}</span><span class="lc-fl" aria-hidden="true">${conseilOuv ? "▾" : "▸"}</span></button>
    ${si(conseilOuv && conseil, () => h`<button class="lien lc-voir" data-act="pgOuvrir" data-cle="${cleConseil}">Voir dans ${NOM_SECTION[cleConseil] || "Progrès"} ›</button>`)}</div>`;
  S.forme = h`<div class="carte compacte ligne-forme forme-${B.formeJour ? B.formeJour.forme : "aucune"}"><div class="ligne-res"><span>Forme</span><b>${B.formeJour ? h`<span class="point ${B.formeJour.forme}"></span>${FORME[B.formeJour.forme]} <span class="petit">(${court(B.formeJour.date)})</span>` : h`<span class="petit">pas encore notée</span>`}</b></div>
    ${B.vigilance.filter(v => v.niveau !== "vert").map(v => h`<div class="vig ${v.niveau}">${v.texte}</div>`)}
    ${si(alerteForme, () => h`<p class="cc-forme">${alerteForme}</p>`)}
    ${si(prochaineDure, () => h`<button class="petit-btn" data-act="ouvrirSeance" data-id="${prochaineDure.id}">Prochaine séance dure : ${court(prochaineDure.date)} ›</button>`)}</div>`;

  // Projets en cours (toutes salles)
  const proj = B.voies.filter(v => v.essais > 0 && v.reussies === 0 && (v.voieId || v.couleur || v.nom)).sort((a, b) => b.derniere < a.derniere ? -1 : 1).slice(0, 8);
  if (proj.length) S.projets = h`${pli("pg-projets", true, "Projets", () => h`<p class="petit">Essayés, pas encore réussis (✗ sur le mur). Touche un projet pour sa fiche (ajouter un passage, corriger).</p>${proj.map(v => h`<button class="ligne-res ligne-bouton" data-act="${v.voieId ? "projetOuvrir" : ""}" data-id="${v.voieId}" data-salle="${v.salle}"><span><span class="pastille" style="background:${hexDe(doc, v.couleur)}"></span> ${v.disc === "Bloc" ? "Bloc" : "Voie"} ${v.cotSalle || v.cot || "?"}${v.nom ? " · " + v.nom : ""} <span class="petit">${(v.profil || "").toLowerCase()}${(sl => sl ? ` · ${sl.nom}` : "")(ctx.doc.salles.find(x => x.id === v.salle || x.voies.some(y => y.id === v.voieId)))}</span></span><span class="petit"><span class="ce ko">✗</span> ${v.essais} essai${v.essais > 1 ? "s" : ""}${v.premiere && v.premiere !== v.derniere ? ` depuis ${court(v.premiere)}` : v.derniere ? ` · ${court(v.derniere)}` : ""}</span></button>`)}`, { resume: String(proj.length), classe: "carte" })}`;

  // Feux verts avec projection
  // 8.80 (Q79) : « Mes objectifs » — les feux verts du bloc en cours, rangés par rôle, juste sous le grand objectif (plus dans Niveau)
  const unFeu = f => { const p = B.projection[f.id]; return h`<div class="feu ${f.ok ? "ok" : ""}"><div class="feu-titre">${f.info && !f.ok ? h`<span class="feu-info">${ico("info")}</span>` : h`<span class="feu-pt ${f.ok ? "ok" : ""}"></span>`} ${texteCot(ctx, f.titre)}</div>
    ${f.criteres.map(c => c.coche ? h`<div class="crit crit-coche"><span>${texteCot(ctx, c.t)}</span><button class="case-feu ${c.ok ? "ok" : ""}" data-act="feuCoche" data-bloc="${f.bloc}" data-cle="${c.coche}" aria-pressed="${c.ok ? "true" : "false"}">${c.ok ? "✓ Fait" : "À cocher"}</button></div>`
      : c.detail ? h`<div class="crit"><span>${texteCot(ctx, c.t)}</span>${barre(c.val, c.cible, c.ok ? "ok" : "")}<b>${c.detail}</b></div>`
      : h`<div class="crit"><span>${texteCot(ctx, c.t)}</span>${barre(c.val, c.cible, c.ok ? "ok" : "")}<b>${c.val}${c.pct ? " %" : ""} / ${c.cible}${c.pct ? " %" : ""}</b></div>`)}
    ${si(p && B.recul, () => h`<p class="petit">${p.semaines ? `À ce rythme : ${p.semaines > 26 ? "plus de six mois" : p.semaines === 1 ? "une semaine" : p.semaines + " semaines"}.` : p.val > 0 ? "Pas d'avancée sur quatre semaines." : ""}</p>`)}</div>`; };
  const ROLES = [["objectif", "Objectif principal"], ["secondaire", "Secondaires"], ["fil", "Fil rouge"], ["garde", "Garde-fou"]];
  const parRole = () => { const avecRole = B.feux.some(f => f.role), rangs = ROLES.map(([r, t]) => [t, B.feux.filter(f => f.role === r)]).filter(([, l]) => l.length);
    return avecRole ? h`${rangs.map(([t, l]) => h`<p class="mo-cat">${t}</p>${l.map(unFeu)}`)}${B.feux.filter(f => !f.role).map(unFeu)}` : B.feux.map(unFeu); };
  const blocC = B.bloc && (doc.blocs || []).find(x => x.id === B.bloc.id), J = jalonsDe(ctx), vu = jalonVu(ctx, J.L, J.cour);
  const aJ = J.cour && J.E2 ? (() => { try { return O.avancementJalon(J.cour, J.E2); } catch { return null; } })() : null;
  if (vu && J.cour && vu.n !== J.cour.n) S.objectifs = carteJalon(ctx, vu, J.L, J.E2);
  else if (B.feux.length) S.objectifs = h`${pli("pg-feux", true, B.bloc ? `${B.bloc.nom}${B.bloc.titre ? " · " + O.titreBloc(ctx, B.bloc.titre) : ""}` : "Feux verts", () => h`
      ${si(J.cour, () => h`<p class="petit mo-sous">${J.cour ? `Jalon ${J.cour.n} sur ${J.L.length}` : ""}${aJ ? ` · ${aJ.etat}` : ""}${J.cour ? ` · fin le ${court(J.cour.fin)}` : ""}</p>`)}
      ${info("feux")}${parRole()}
      ${si(blocC, () => h`<div class="mo-btns"><button class="contour" data-act="ficheBlocOuvrir" data-id="${blocC.id}">Fiche du bloc ›</button><button class="contour" data-act="assistantOuvrir" data-bloc="${blocC.id}" data-etape="1">✎ Modifier l'objectif</button></div>`)}`,
    { resume: `${B.feux.filter(f => f.ok && !f.info).length} / ${B.feux.filter(f => !f.info).length} feux verts`, classe: "carte mo-bloc" })}`;
  S.niveau = h`${pli("pg-niveau", true, "Niveau consolidé", () => h`${courbeNiveaux(B, ech, cc)}${info("niveau")}<p class="petit">≥ ${Math.round(B.params.consolide_taux * 100)} % de réussite sur ≥ ${B.params.consolide_essais} essais.</p>
    <div class="grille-niv">${Object.values(B.consolides).map(c => h`<div class="niv"><span class="petit">${c.disc} · ${c.groupe}</span>${c.niveau ? h`<span class="niv-tag niv-cot niv-${c.disc === "Bloc" ? "bloc" : "voie"}">${cr(c.disc, c.niveau)}</span>` : h`<b>—</b>`}</div>`)}</div>
    ${pli("pg-niveau-detail", false, "Détail par cotation", () => Object.values(B.consolides).filter(c => c.detail.length).map(c => h`<p class="petit"><b>${c.disc} · ${c.groupe}</b></p>${c.detail.map(d => h`<div class="crit"><span>${cr(c.disc, d.cot)}</span>${barre(d.taux, 1, d.taux >= B.params.consolide_taux ? "ok" : "")}<b>${Math.round(d.taux * 100)} % · ${d.essais}</b></div>`)}`))}`, { resume: Object.values(B.consolides).filter(c => c.niveau).map(c => `${c.disc}${c.groupe === "Dévers" ? " dévers" : ""} ${cc(c.disc, c.niveau)}`).join(" · "), classe: "carte" })}`;

  const pf = B.pointsFaibles;
  if (pf.profil || pf.cause || pf.carac) S.travailler = h`${pli("pg-travailler", false, "À travailler", () => h`<p class="petit">${B.params.faible_semaines ?? 8} dernières semaines.</p>
    ${si(pf.profil, h`<p><b>${pf.profil && pf.profil.profil}</b> : ${pf.profil && Math.round(pf.profil.taux * 100)} % de réussite sur ${pf.profil && pf.profil.essais} essais.${pf.profil && pf.profil.conseil ? h` <span class="petit">${pf.profil.conseil.pourquoi}</span><br>${lier(pf.profil.conseil.exercices, data.exercices)}` : ""}</p>`)}
    ${si(pf.carac, () => h`<p><b>${pf.carac.carac}</b> : ${Math.round(pf.carac.taux * 100)} % de réussite sur ${pf.carac.essais} essais — la caractéristique la moins réussie.${pf.carac.conseil ? h` <span class="petit">${pf.carac.conseil.pourquoi}</span><br>${lier(pf.carac.conseil.exercices, data.exercices)}` : ""}</p>
      ${si((pf.caracs || []).length > 1, () => h`<p class="petit">Par caractéristique : ${pf.caracs.map(c => `${c.carac} ${Math.round(c.taux * 100)} % (${c.essais})`).join(" · ")}</p>`)}`)}
    ${si(pf.cause, h`<p>Cause d'échec la plus fréquente : <b>${pf.cause && pf.cause.cause}</b> (${pf.cause && pf.cause.n} fois)${pf.cause && pf.cause.n === 1 ? h` <span class="petit">· un seul échec expliqué : à confirmer</span>` : ""}.${pf.cause && pf.cause.conseil ? h` <span class="petit">${pf.cause.conseil.pourquoi}</span><br>${lier(pf.cause.conseil.exercices, data.exercices)}` : ""}</p>`)}`, { resume: [pf.profil && pf.profil.profil, pf.cause && pf.cause.cause].filter(Boolean).join(" · "), classe: "carte" })}`;

  const ch = B.charge, max = Math.max(1, ...ch.semaines.map(w => w.charge));
  S.charge = h`${pli("pg-charge", false, "Charge par semaine", () => h`${info("charge")}<p class="petit">Minutes × effort.</p>
    ${ch.semaines.length ? h`<div class="histo">${ch.semaines.slice(-12).map(w => h`<div class="col" title="S${w.semaine}"><span class="col-barre" style="height:${w.charge / max * 100}%"></span><span class="petit">S${w.semaine}</span></div>`)}</div>
      ${si(ch.semaines.length > 12, h`<p class="petit">Les 12 dernières semaines.</p>`)}<p class="petit">4 dernières semaines : ${ch.recentes} · 4 précédentes : ${ch.precedentes}${ch.precedentes ? ` · rapport ${(ch.recentes / ch.precedentes).toFixed(2)}` : ""}</p>` : h`<p class="petit">Aucune séance terminée.</p>`}`, { resume: ch.precedentes ? `rapport ${(ch.recentes / ch.precedentes).toFixed(2)}` : ch.semaines.length ? `${ch.semaines.length} sem.` : "", classe: "carte" })}`;

  if (B.meilleures.length) S.meilleures = h`${pli("pg-meilleures", false, "Meilleure cotation réussie", () => h`<table class="tableau"><tr><th>Sem.</th><th>Voie vert.</th><th>Voie dév.</th><th>Bloc vert.</th><th>Bloc dév.</th></tr>
    ${(ctx.state.ouverts.has("pg-meill-tout") ? B.meilleures : B.meilleures.slice(-8)).slice().reverse().map(w => h`<tr><td>${w.semaine}</td><td>${cr("Voie", w["Voie-Vertical"])}</td><td>${cr("Voie", w["Voie-Dévers"])}</td><td>${cr("Bloc", w["Bloc-Vertical"])}</td><td>${cr("Bloc", w["Bloc-Dévers"])}</td></tr>`)}</table>${si(B.meilleures.length > 8, () => h`<button class="lien" data-act="plier" data-k="pg-meill-tout">${ctx.state.ouverts.has("pg-meill-tout") ? "Les 8 dernières" : `Tout voir (${B.meilleures.length} semaines)`}</button>`)}`, { classe: "carte", resume: (() => { const d = B.meilleures[B.meilleures.length - 1] || {}; return [d["Voie-Vertical"] && `voie ${d["Voie-Vertical"]}`, d["Bloc-Vertical"] && `bloc ${d["Bloc-Vertical"]}`].filter(Boolean).join(" · "); })() })}`;

  const enCours = B.episodes.filter(e => !e.fin).length;
  S.douleurs = h`${pli("pg-douleurs", false, "Douleurs", () => h`${B.episodes.length ? B.episodes.slice().reverse().map(e => h`<div class="ligne-res"><span>${e.zone} <span class="petit">${court(e.debut)}${e.fin ? " → " + court(e.fin) : ""}</span></span><b class="${e.fin ? "" : "rouge-txt"}">${e.fin ? "terminé" : "en cours"} · max ${e.max}/10</b></div>`) : h`<p class="petit">Aucune douleur signalée.</p>`}
    ${si(B.signalements.length, () => pli("pg-signalements", false, "Signalements (corriger une erreur)", () => B.signalements.slice().reverse().map(x => h`<div class="ligne-res"><span>${court(x.date)} · ${x.zone} <span class="petit">${x.quand}</span></span><span><b>${x.niveau}/10</b> <button class="hv-suppr" data-act="signalementSupprimer" data-s="${x.seanceId}" data-quand="${x.quand}" data-i="${x.i ?? ""}" aria-label="Supprimer ce signalement">✕</button></span></div>`), { resume: String(B.signalements.length) }))}`, { resume: enCours ? `${enCours} en cours` : B.episodes.length ? "aucune en cours" : "", classe: "carte" })}`;

  const mes = Object.entries(doc.mesures).filter(([, m]) => Object.keys(m).length).sort((a, b) => +a[0] - +b[0]);
  if (mes.length) { const cles = [...new Set(mes.flatMap(([, m]) => Object.keys(m)))].filter(k => k !== "notes");
    S.mesures = h`${pli("pg-mesures", false, "Mesures", () => h`${info("mesures", "Ce que mesurent ces tests")}<table class="tableau"><tr><th>Sem.</th>${cles.map(k => h`<th>${k}</th>`)}</tr>${mes.map(([w, m]) => h`<tr><td>${w}</td>${cles.map(k => h`<td>${m[k] ?? ""}</td>`)}</tr>`)}</table>`, { classe: "carte", resume: `${mes.length} semaine${mes.length > 1 ? "s" : ""}` })}`; }
  // R19 (8.41) : trois onglets sous le tableau de bord ; le dernier utilisé est retenu
  const o = ongletActif(), corps = o === "semaine" ? h`${S.forme || ""}${S.charge || ""}${S.travailler || ""}`
    : o === "corps" ? h`${S.douleurs || ""}${S.mesures || ecranVide("regle", "Pas encore de mesures.", h`<button class="petit-btn" data-act="mesuresOuvrir" data-w="${semaineDe(ctx.doc.reglages.dateDebut || ctx.data.dateDebut, ctx.aujourdhui())}">+ Mesures de cette semaine</button>`)}`
    : o === "historique" ? rendreHistorique(ctx)
    : h`${S.niveau || ""}${S.projets || ""}${S.meilleures || ""}`;
  // R40 (8.42) : de vrais onglets — une barre commune, l'onglet choisi s'ouvre sur un panneau encadré de sa couleur (Niveau bleu,
  // Semaine violet, Corps rouge), une icône chacun, un compteur quand il y a quelque chose à voir ; on glisse pour changer d'onglet
  // H51 (8.52, piste A) : les 4 tuiles sont les onglets ; chacune montre son chiffre clé, la choisie est pleine et son détail suit
  const moisH = new Date(ctx.aujourdhui() + "T12:00:00").toLocaleDateString("fr-BE", { month: "long" });
  const faitesMois = ctx.programme.filter(x => (ctx.saisie(x.id).fin) && String(dateDe(x, doc)).slice(0, 7) === ctx.aujourdhui().slice(0, 7)).length;
  const nivTxt = niv.filter(([, n]) => n).map(([d, n]) => `${d === "Bloc" ? "B" : "V"} ${cc(d, n)}`).join(" · ");
  // R100 (8.54) : avec 2 tuiles par ligne, des valeurs et des lignes de détail complètes
  const T = { niveau: [nivTxt || "pas encore", nivTxt ? `feux verts ${feuxOk}/${feuxP.length} · projets ${nbProj}` : "il faut 5 essais d'une cote"],
    semaine: [hm(minFaites * 60), `sur ≈ ${hm(minPrevues * 60)} · ${faitesSem}/${semPrevues.length} séance${semPrevues.length > 1 ? "s" : ""}`],
    corps: [recente ? `${recente.zone} ${recente.max}/10` : "rien à signaler", recente ? "douleur récente" : "pas de douleur récente"],
    historique: [`${faitesMois} séance${faitesMois > 1 ? "s" : ""}`, `en ${moisH}`] };
  // R101 (8.54) : le conseil tout en haut, puis l'objectif
  out = h`${ligneConseil}${ligneObjectif(ctx)}${S.objectifs || ""}${out}<div class="pg-tuiles-onglets" role="tablist">${ONGLETS.map(([k, t, ic]) => h`<button role="tab" class="pg-to pg-o-${k} ${o === k ? "actif" : ""}" aria-selected="${o === k ? "true" : "false"}" data-act="pgOnglet" data-o="${k}"><span class="pg-to-titre">${ico(ic)} ${t}</span><b class="pg-to-val">${T[k][0]}</b><span class="pg-to-sous">${T[k][1]}</span></button>`)}</div>
    <div class="pg-panneau pg-o-${o}" role="tabpanel" data-glisser-onglets="1">${corps}</div>`;
  return { html: out, titre: h`<b>Progrès</b>` };
}
const ONGLETS = [["niveau", "Niveau", "progres"], ["semaine", "Semaine", "repos"], ["corps", "Corps", "alerte"], ["historique", "Historique", "calendrier"]];      // 8.47 : 4e onglet
const ONGLET_DE_SECTION = { "pg-niveau": "niveau", "pg-niveau-detail": "niveau", "pg-projets": "niveau", "pg-meilleures": "niveau", "pg-charge": "semaine", "pg-travailler": "semaine", "pg-douleurs": "corps", "pg-signalements": "corps", "pg-mesures": "corps" };
const CLE_ONGLET = "grimpe-progres-onglet";
let ongletMemoire = null;
function ongletActif() { if (ongletMemoire) return ongletMemoire; let o = null; try { o = localStorage.getItem(CLE_ONGLET); } catch { /* ignore */ } return (ongletMemoire = ONGLETS.some(([k]) => k === o) ? o : "niveau"); }
function choisirOnglet(o) { ongletMemoire = o; try { localStorage.setItem(CLE_ONGLET, o); } catch { /* ignore */ } }
export const actions = {
  ...ACTIONS_HIST,
  feuCoche: (ctx, d) => ctx.modifier("feu coché", x => { const b = (x.blocs || []).find(y => y.id === d.bloc); if (!b) return; b.coches = b.coches || {}; if (b.coches[d.cle]) delete b.coches[d.cle]; else b.coches[d.cle] = true; }),
  // Un projet → sa fiche de voie (historique, ajouter, corriger)
  projetOuvrir: (ctx, d) => { const sl = salleDe(ctx.doc, d.salle) || ctx.doc.salles.find(x => x.voies.some(v => v.id === d.id)); const v = sl && sl.voies.find(x => x.id === d.id);
    if (!v) return ctx.toast("Cette voie n'est plus dans tes salles."); ctx.ouvrirModal({ type: "voie", salleId: sl.id, ...v, chiffre: (v.cotSalle || "")[0] || "" }); },
  // Une tuile du tableau de bord : ouvre sa section et s'y place
  pgOnglet: (ctx, d) => { choisirOnglet(d.o); ctx.rendre(); },
  pgOngletGlisse: (ctx, d) => { const i = ONGLETS.findIndex(([k]) => k === ongletActif()), j = i + (+d.pas); if (j >= 0 && j < ONGLETS.length) { choisirOnglet(ONGLETS[j][0]); ctx.rendre(); } },
  pgOuvrir: (ctx, d) => { if (ONGLET_DE_SECTION[d.cle]) choisirOnglet(ONGLET_DE_SECTION[d.cle]); forcerOuvert(d.cle); ctx.rendre(); const t = document.querySelector(`#ecran [data-act=replier][data-cle="${d.cle}"]`); if (t) ctx.montrer(t.closest(".pli-bloc") || t); },
  signalementSupprimer: (ctx, d) => { ctx.modifierSeance(d.s, "douleur supprimée", sa => { const x = sa.douleur; if (!x) return;
      if (d.quand === "avant") { delete x.avant; delete x.zoneAvant; } else if (d.quand === "après") { delete x.apres; delete x.zone; } else (x.pendant || []).splice(+d.i, 1); });
    ctx.toast("Signalement supprimé", () => ctx.store.annuler()); ctx.rendre(); },
};

// H50 (8.50) : Options, lieu central de ce qui se modifie dans Progrès
export function menuEcran(ctx) {
  const w = semaineDe(ctx.doc.reglages.dateDebut || ctx.data.dateDebut, ctx.aujourdhui()), o = ctx.doc.grandObjectif;
  return { titre: "Progrès", items: [{ label: o ? "✎ Grand objectif…" : "+ Grand objectif…", act: "objectifOuvrir" }, { label: "Mesures de la semaine…", act: "mesuresOuvrir", data: { w: String(w) } }] };
}
