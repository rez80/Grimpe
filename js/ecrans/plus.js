// ecrans/plus.js — l'onglet Plus et ses sous-écrans : sauvegarde (fichier et GitHub), salles, passages hors séance, calendrier, bibliothèque, réglages, aide.
import { h, si, lier, pli, brut, forcerOuvert, liste, ico, ecranVide, info } from "../html.js";
const DUREES_REPOS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 600];
const themeActuel = () => { try { return localStorage.getItem("grimpe-theme") || "auto"; } catch { return "auto"; } };
import { sectionBiblio } from "./modeles.js";
import { construireExport, nomFichier, partager, lireFichier, verifierImport, copierTexte, lireTexte, tailleKo } from "../export.js";
import { reussi, tentatives as toutesTentatives, seanceDuJour, dateDe } from "../analyse.js";
import { lireJeton, ecrireJeton, configValide, creerSync } from "../sync.js";
import { fondSalle, hexDe, rattacherPassage } from "../salles.js";
import { court, mmss, duree as dureeTexte, semaineDe } from "../dates.js";
import { RES_LABEL, resLabel } from "./seance.js";
import { FILTRES_DISCIPLINE, dansDiscipline, texteRecherche, LEXIQUE } from "../bibliotheque.js";
import { ETATS, suiviTous, compterEtats } from "../suivi.js";

export function rendre(ctx) {
  switch (ctx.state.vue) {
    case "sauvegarde": return sauvegarde(ctx);
    case "biblio": return biblio(ctx);
    case "salles": return salles(ctx);
    case "historique": return historique(ctx);
    case "calendrier": return calendrier(ctx);
    case "reglages": return reglages(ctx);
    case "aide": return aide(ctx);
    default: return menu(ctx);
  }
}

function menu(ctx) {
  const { doc, data } = ctx, sync = doc.derniereSync, dernier = doc.dernierExport, jours = dernier ? Math.floor((Date.now() - new Date(dernier)) / 864e5) : null;
  const etatSauvegarde = sync && sync.ok && configValide(doc.reglages.sync) ? `GitHub · ${court(sync.quand.slice(0, 10))}` : sync && !sync.ok ? "GitHub en erreur" : dernier ? `export il y a ${jours} j` : "jamais sauvegardé";
  const alerte = !(sync && sync.ok && (Date.now() - new Date(sync.quand)) < 8 * 864e5) && (jours === null || jours > 7);
  const pf = ctx.doc.profil || {}, pfSous = [pf.prenom, "niveau, jours, salles"].filter(Boolean).join(" · ");      // 8.60 (Q62, Q68, Q69) : le profil en tête, aubergine, silhouette
  return { titre: h`<b>Plus</b>`, html: h`<div class="menu-plus">
    ${si(ctx.coach, () => h`<button class="tuile tuile-profil" data-act="ouvrirVue" data-vue="grimpeurs"><span class="ico">${ico("groupe")}</span><span><b>Mes grimpeurs</b><br><span class="petit">${ctx.annuaire.carnets.length} grimpeur${ctx.annuaire.carnets.length > 1 ? "s" : ""} · groupe</span></span></button>`)}
    <button class="tuile tuile-profil" data-act="ouvrirVue" data-vue="profil"><span class="ico">${ico("personne")}</span><span><b>${ctx.coach && pf.prenom ? `Profil de ${pf.prenom}` : "Profil"}</b><br><span class="petit">${ctx.coach ? "niveau, jours, salles" : pfSous}</span></span></button>
    <button class="tuile" data-act="ouvrirVue" data-vue="biblio"><span class="ico">${ico("livre")}</span><span><b>Bibliothèque</b><br><span class="petit">${data.exercices.length} exercices · ${new Set(data.routines.map(r => r.routine)).size} routines</span></span></button>
    <button class="tuile ${alerte ? "attention" : ""}" data-act="ouvrirVue" data-vue="sauvegarde"><span class="ico">${ico("envoyer")}</span><span><b>Sauvegarde · calendrier</b><br><span class="petit">${etatSauvegarde}</span></span></button>

    <button class="tuile tuile-recevoir" data-act="recevoirOuvrir"><span class="ico">${ico("recevoir")}</span><span><b>Recevoir un fichier</b><br><span class="petit">de ton coach, d'un grimpeur, une salle, un programme</span></span></button>
    <button class="tuile" data-act="ouvrirVue" data-vue="historique"><span class="ico">${ico("prise")}</span><span><b>Grimpe libre</b><br><span class="petit">${(n => n ? `${n} passage${n > 1 ? "s" : ""} sans séance` : "ce que tu grimpes sans séance")((doc.passagesAnciens || []).length)}</span></span></button>
    <button class="tuile" data-act="ouvrirVue" data-vue="reglages"><span class="ico">${ico("reglages")}</span><span><b>Réglages</b><br><span class="petit">repos, affichage, minuteur</span></span></button>
    <button class="tuile" data-act="ouvrirVue" data-vue="aide"><span class="ico">${ico("aide")}</span><span><b>Aide</b><br><span class="petit">principe, syntaxe, données</span></span></button>
    </div><p class="petit centre">Annuler : en haut à droite, ou dans « Options ».</p><p class="petit centre version-courte">Grimpe ${ctx.APP_VERSION}</p>${(() => { let e = ""; try { e = localStorage.getItem("grimpe-derniere-erreur") || ""; } catch { /* ignore */ } return e && e.includes(` · ${ctx.APP_VERSION} · `) ? h`<p class="petit centre">Dernière erreur : ${e}</p>` : ""; })()}` };
}

function sauvegarde(ctx) {
  const { doc } = ctx, n = Object.values(doc.seances).filter(s => s.fin).length, cfg = doc.reglages.sync || {}, jeton = lireJeton(), sync = doc.derniereSync;
  return { titre: h`<b>Sauvegarde</b>`, html: h`<div class="carte compacte"><p><b>État</b> · ${n} séance${n > 1 ? "s" : ""} faite${n > 1 ? "s" : ""} sur ce téléphone</p><p class="petit">GitHub : ${sync ? (sync.ok ? `dernier envoi ${new Date(sync.quand).toLocaleString("fr-BE")} ✓` : `échec le ${new Date(sync.quand).toLocaleString("fr-BE")}`) : "jamais envoyé"} · Fichier : ${doc.dernierExport ? `exporté le ${new Date(doc.dernierExport).toLocaleString("fr-BE")}` : "jamais exporté"}</p></div>
    ${pli("sv-github", false, "Automatique · GitHub", () => h`<p class="petit">Remplis les quatre champs puis « Enregistrer et tester ». Après chaque séance, l'app pousse son document dans un dépôt <b>privé</b> à toi : rien à installer, l'historique git garde chaque version, et l'outil PC le lit directement (<code>grimpe.py rapport --github</code>). Le jeton reste sur ce téléphone, jamais dans le document ni dans les exports.</p>
      <label class="champ">Dépôt (propriétaire / nom)</label><div class="ed-rangee"><input type="text" value="${cfg.owner || ""}" placeholder="ton-pseudo" data-frappe="syncChamp" data-cle="owner" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"><input type="text" value="${cfg.repo || ""}" placeholder="grimpe-donnees" data-frappe="syncChamp" data-cle="repo" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"></div>
      <label class="champ">Chemin du fichier</label><input type="text" value="${cfg.chemin || "grimpe/grimpe.json"}" data-frappe="syncChamp" data-cle="chemin" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off">
      <label class="champ">Jeton (fine-grained, « Contents : Read and write » sur ce seul dépôt)</label><input type="text" class="secret" value="${jeton}" placeholder="github_pat_…" data-frappe="syncJeton" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off">
      <div class="ligne-reg"><span>Pousser après chaque séance</span><button class="bascule ${cfg.auto !== false ? "on" : ""}" data-act="syncAuto" aria-label="Automatique"></button></div>
      <p class="petit">${sync ? (sync.ok ? `Dernier envoi : ${new Date(sync.quand).toLocaleString("fr-BE")} ✓` : `Échec le ${new Date(sync.quand).toLocaleString("fr-BE")} : ${sync.erreur}`) : "Jamais envoyé."}</p>
      <div class="actions"><button data-act="syncRecuperer">${ico("recevoir")} Récupérer</button><button class="principal" data-act="syncPousser">${ico("envoyer")} Enregistrer et tester</button></div>`, { classe: "carte", resume: sync ? (sync.ok ? "✓ " + new Date(sync.quand).toLocaleDateString("fr-BE") : "échec") : "non configurée" })}
    ${pli("sv-fichier", false, "Fichier", () => h`<p class="petit">Toutes tes données (${n} séance${n > 1 ? "s" : ""}, salles, réglages) dans un fichier. ${info("fichierJson")}</p>
      <button class="gros principal" data-act="exporter">${ico("envoyer")} Exporter le fichier</button>
      <button class="gros contour" data-act="copierDonnees">${ico("copier")} Copier les données <span class="petit">(à coller dans Notes ou un mail)</span></button>
      <p class="petit">Taille : ${tailleKo(construireExport({ data: ctx.data, doc, programme: ctx.programme, bilan: ctx.bilan }))} ko.</p>
      <p class="petit">${doc.dernierExport ? `Dernier export : ${new Date(doc.dernierExport).toLocaleString("fr-BE")}` : "Jamais exporté."}</p>
      <label class="gros contour fichier">Restaurer depuis un fichier…<input type="file" accept=".json,.txt,application/json,text/plain" data-act="importFichier"></label>
      <button class="gros contour" data-act="collerOuvrir">Restaurer en collant le texte…</button>
      ${(r => r ? h`<p class="petit">Dernière restauration le ${new Date(r.quand).toLocaleString("fr-BE")} : tes données d'avant sont gardées sur ce téléphone.</p><button class="gros contour" data-act="annulerRestauration">${ico("annuler")} Annuler la restauration</button>` : "")(ctx.store.restaurationAnnulable)}`, { classe: "carte", resume: doc.dernierExport ? "export " + new Date(doc.dernierExport).toLocaleDateString("fr-BE") : "" })}
    ${pli("sv-analyse", false, "Pour analyse · CSV", () => h`<p class="petit">Un zip de 9 tableaux (passages, séances, voies, mesures, douleurs, blocs et leurs feux verts, jalons, suivi des exercices, tes fiches d'exercice), à ouvrir dans Excel ou LibreOffice, ou avec <code>grimpe.py csv</code> sur PC. Il est fabriqué sur ce téléphone : rien ne passe par Internet, et le jeton GitHub n'y est jamais. Pour restaurer l'app, garde le fichier JSON ci-dessus.</p>
      <div class="ligne-reg"><span>Inclure les notes<br><span class="petit">textes libres des séances et des passages</span></span><button class="bascule ${ctx.state.filtre.csvSansNotes ? "" : "on"}" data-act="csvNotes" aria-label="Inclure les notes"></button></div>
      <button class="gros principal" data-act="exporterCSV">${ico("envoyer")} Exporter pour analyse (CSV)</button>
      <p class="petit">Sur iPhone : « Enregistrer dans Fichiers ».</p>`, { classe: "carte" })}
    ${pli("sv-calendrier", false, "Calendrier · le programme dans l'iPhone", () => calendrier(ctx).html, { classe: "carte" })}
    ${pli("sv-effacer", false, "Tout effacer", () => h`<p class="petit">Efface toutes les saisies, salles et réglages de ce téléphone.</p><button class="gros contour danger" data-act="reinitTout">Effacer toutes les données</button>`, { classe: "carte" })}` };
}

function biblio(ctx) {
  const { data, state } = ctx, r = state.filtre.biblio || "", niv = state.filtre.niveauExo || "", aff = state.filtre.afficherExo || "", disc = state.filtre.disciplineExo || "";
  const compte = n => data.exercices.filter(x => (!n || x.niveau === n) && dansDiscipline(x, disc)).length, compteD = f => data.exercices.filter(x => (!niv || x.niveau === niv) && dansDiscipline(x, f)).length;
  return { titre: h`<b>Bibliothèque</b>`, html: h`<div class="barre-fixe"><div class="recherche-ligne"><input type="search" class="recherche" placeholder="Rechercher un exercice, une routine…" value="${r}" data-frappe="biblioRecherche" aria-label="Rechercher"><button class="btn-plus" data-act="exoNouveau" aria-label="Nouvel exercice" title="Nouvel exercice">+</button></div>
    <div class="barre-filtres filtres-biblio">${liste("niveau-exo", ["Débutant", "Intermédiaire", "Avancé"].map(n => [n, `${n} (${compte(n)})`]), niv, { act: "niveauExoListe", vide: `Tous niveaux (${compte("")})` })}
      ${liste("discipline-exo", FILTRES_DISCIPLINE.map(f => [f, `${f} (${compteD(f)})`]), disc, { act: "disciplineExoListe", vide: `Disciplines (${compteD("")})` })}
      <div class="segment segment-filtre">${[["semaine", "Semaine"], ["favoris", "★"]].map(([v, l]) => h`<button data-act="afficherExoSeg" data-valeur="${v}" class="${aff === v ? "choisi" : ""}">${l}</button>`)}</div></div>
    ${filtreSuivi(ctx)}</div>${sectionBiblio(ctx)}
    <div id="biblio-liste">${listeBiblio(ctx, r)}</div>` };
}
// N13 (8.47) : « Mon suivi » — filtrer par état (rien d'allumé = tout ; un second appui éteint), avec le nombre de fiches de chaque état
function filtreSuivi(ctx) {
  const f = ctx.state.filtre.suiviExo || "", n = compterEtats(suiviTous(ctx.data.exercices, ctx.doc, ctx.faitsExos));
  return h`<div class="suivi-filtre"><span class="petit">Mon suivi</span><div class="choix compact">${ETATS.map(([k, l]) => h`<button data-act="suiviExoSeg" data-valeur="${k}" class="${f === k ? "choisi" : ""}" aria-pressed="${f === k ? "true" : "false"}">${l} ${n[k]}</button>`)}</div></div>`;
}
// Routines : leurs étapes, leur durée, leur genre
export const GENRES_ROUTINE = { echauffement: "Échauffement", recup: "Récupération", securite: "Sécurité", facile: "Facile" };
export const COULEUR_ROUTINES = "#1AA3A3";
const routinesDe = data => [...new Set(data.routines.map(x => x.routine))].map(nom => { const e = data.routines.filter(x => x.routine === nom);
  return { nom, etapes: e, duree: e.reduce((t, x) => t + (x.duree || 0), 0), genre: (e[0] || {}).genre || "" }; });
// Ce que le programme utilise cette semaine : exercices « cités » dans les plans, routines appelées (« > Nom »), et les exercices cités dans ces routines
function semaineEnCours(ctx) {
  const { data } = ctx, w = semaineDe(ctx.doc.reglages.dateDebut || data.dateDebut, ctx.aujourdhui()), textes = ctx.programme.filter(s => s.semaine === w).map(s => s.contenu || "");
  const routines = new Set(); textes.forEach(t => t.split("\n").forEach(l => { const m = l.match(/^>\s*(.+?)\s*$/); if (m) routines.add(m[1].toLowerCase()); }));
  const tout = [...textes, ...data.routines.filter(x => routines.has(x.routine.toLowerCase())).map(x => x.quoi)].join("\n");
  const cites = new Set([...tout.matchAll(/«\s*(.+?)\s*»/g)].map(m => m[1].toLowerCase()));
  return { w, exercices: cites, routines };
}
export const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Couleurs de la Bibliothèque, par famille : technique (bleu), méthode et apprentissage (violet), endurance et course (orange),
// renfort et mobilité (vert), soin et prévention (rose) ; une catégorie inconnue prend une teinte stable selon son nom
export const FAMILLES = [["#2F80C0", ["Pieds", "Corps et équilibre", "Prises et positions", "Dévers", "Dynamique"]], ["#7A5BB5", ["Apprendre", "Méthode", "Méthodes de séance", "Tests", "En tête et falaise"]],
  ["#E08A2E", ["Endurance", "Jeux et endurance", "Allure et technique"]], ["#5E8F2E", ["Gainage", "Haut du corps", "Hanches", "Épaules et dos"]], ["#C2457A", ["Prévention", "Récupération", "Peau"]]];
// Les 5 familles de la Bibliothèque (et « Autres » pour une catégorie inconnue), dans cet ordre
export const NOMS_FAMILLES = ["Technique", "Méthode", "Endurance", "Renfort", "Soin"];
// E18 (8.54) : les fiches d'une catégorie rangées par niveau (dans l'ordre de la liste d'origine à niveau égal)
const NIVEAUX_ORDRE = ["Débutant", "Intermédiaire", "Avancé"];
const parNiveau = l => { const g = NIVEAUX_ORDRE.map(nv => [nv, l.filter(x => x.niveau === nv)]), autres = l.filter(x => !NIVEAUX_ORDRE.includes(x.niveau));
  return [...g, ["Autres", autres]].filter(([, x]) => x.length); };
// E19 (8.54) : les routines rangées par genre
const parGenre = l => { const ordre = ["echauffement", "facile", "securite", "recup"], g = ordre.map(k => [GENRES_ROUTINE[k], l.filter(r => r.genre === k)]);
  return [...g, ["Autres", l.filter(r => !ordre.includes(r.genre))]].filter(([, x]) => x.length); };
const familles = tous => { const cats = [...new Set(tous.map(x => x.categorie))], out = FAMILLES.map(([coul, l], i) => [NOMS_FAMILLES[i], coul, l.filter(c => cats.includes(c))]);
  const autres = cats.filter(c => !FAMILLES.some(([, l]) => l.includes(c))); if (autres.length) out.push(["Autres", "#6B7A8A", autres]); return out.filter(f => f[2].length); };
const TEINTES = ["#2F80C0", "#7A5BB5", "#E08A2E", "#5E8F2E", "#C2457A", "#1AA3A3"];
export const couleurCategorie = c => (FAMILLES.find(([, l]) => l.includes(c)) || [TEINTES[[...String(c)].reduce((a, x) => a + x.charCodeAt(0), 0) % TEINTES.length]])[0];
function listeBiblio(ctx, recherche) {
  const { data, doc, state } = ctx, q = sansAccent(recherche).trim(), niv = state.filtre.niveauExo || "", S = state.filtre.afficherExo === "semaine" ? semaineEnCours(ctx) : null, fav = state.filtre.afficherExo === "favoris";
  let tous = data.exercices.map((x, k) => ({ ...x, k })), routines = routinesDe(data);
  if (niv) { tous = tous.filter(x => x.niveau === niv); routines = []; }                                     // les routines n'ont pas de niveau
  const disc = state.filtre.disciplineExo || ""; if (disc) { tous = tous.filter(x => dansDiscipline(x, disc)); routines = []; }      // E8 (8.44)
  if (S) { tous = tous.filter(x => S.exercices.has(x.nom.toLowerCase())); routines = routines.filter(r => S.routines.has(r.nom.toLowerCase())); }
  if (fav) { tous = tous.filter(x => doc.favoris.includes(x.nom)); routines = routines.filter(r => doc.favoris.includes(r.nom)); }
  const suivis = suiviTous(data.exercices, doc, ctx.faitsExos), fs = state.filtre.suiviExo || "";
  if (fs) { tous = tous.filter(x => (suivis[x.nom] || {}).etat === fs); routines = []; }
  const etatGris = x => { const s = suivis[x.nom]; return s && s.etat !== "decouvrir" ? h` <span class="suivi-gris ${s.etat}">· ${s.etat === "maitrise" ? "✓✓ " : s.etat === "reussi" ? "✓ " : ""}${s.libelle.toLowerCase()}${s.fois ? ` · ${s.fois}×` : ""}</span>` : ""; };
  const item = x => h`<button class="item item-cat" style="--cat:${couleurCategorie(x.categorie)}" data-act="ficheExo" data-k="${x.k}"><span>${doc.favoris.includes(x.nom) ? h`<span class="etoile-fav">★</span> ` : ""}${x.nom}</span><span class="petit">${x.perso ? h`<span class="tag-bonus">${x.perso === "mien" ? "à toi" : "modifiée"}</span> ` : ""}${q || S ? h`<span class="cat-chip">${x.categorie}</span> ` : ""}<span class="niv-gris">${[x.niveau, +x.duree > 0 ? `${x.duree} min` : ""].filter(Boolean).join(" · ")}</span>${etatGris(x)}</span></button>`;          // H32 (8.45) : un seul badge ; le niveau en petit texte gris
  const itemR = r => h`<button class="item item-cat" style="--cat:${COULEUR_ROUTINES}" data-act="ficheRoutine" data-nom="${r.nom}"><span>${doc.favoris.includes(r.nom) ? h`<span class="etoile-fav">★</span> ` : ""}${r.nom}</span><span class="petit">${q || S ? h`<span class="cat-chip">Routine</span> ` : ""}${GENRES_ROUTINE[r.genre] || ""}${r.duree ? " · " + dureeTexte(r.duree) : ""}</span></button>`;
  const raz = h`<button class="petit-btn" data-act="biblioFiltresRaz">Retirer les filtres</button>`;
  const vide = ecranVide("livre", S ? `Rien de la bibliothèque n'est cité dans les séances de la semaine ${S.w}${niv ? " à ce niveau" : ""}.` : fav ? "Pas encore de favori ici. Ouvre un exercice et touche ☆ Favori." : "Aucun exercice avec ces filtres.", raz);
  if (q) { const l = tous.filter(x => sansAccent(texteRecherche(x)).includes(q)), lr = routines.filter(r => sansAccent([r.nom, ...r.etapes.map(e => e.etape + " " + e.quoi)].join(" ")).includes(q));
    return l.length || lr.length ? h`<div class="liste">${lr.map(itemR)}${l.map(item)}</div>` : ecranVide("livre", `Rien pour « ${recherche} »${niv || disc || S || fav ? " avec ces filtres" : ""}.`, niv || disc || S || fav ? raz : ""); }
  if (!tous.length && !routines.length) return vide;
  const favs = [...routines.filter(r => doc.favoris.includes(r.nom)).map(itemR), ...tous.filter(x => doc.favoris.includes(x.nom)).map(item)], cats = [...new Set(tous.map(x => x.categorie))];
  return h`${si(S, () => h`<p class="petit">Semaine ${S.w} : ${tous.length} exercice${tous.length > 1 ? "s" : ""}${routines.length ? ` et ${routines.length} routine${routines.length > 1 ? "s" : ""}` : ""} cités dans tes séances.</p>`)}
    ${si(favs.length, () => h`<div class="cat-bloc" style="--cat:var(--ocre)">${pli("biblio-favoris", true, "★ Favoris", () => h`<div class="liste">${favs}</div>`, { resume: String(favs.length), classe: "carte" })}</div>`)}
    ${si(routines.length, () => h`<div class="cat-bloc" style="--cat:${COULEUR_ROUTINES}">${pli("biblio-routines", false, "Routines", () => parGenre(routines).map(([g, l]) => pli(`biblio-rout-${g}`, false, g, () => h`<div class="liste">${l.map(itemR)}</div>`, { resume: String(l.length), classe: "sous-pli", toujours: !!(S || fav) })), { resume: String(routines.length), classe: "carte" })}</div>`)}
    ${familles(tous).map(([nomF, coul, cs]) => { const de = c => tous.filter(x => x.categorie === c), n = cs.reduce((t, c) => t + de(c).length, 0);
      // E17 (8.54) : dans une grande famille (plus de 10 fiches), chaque catégorie se replie ; E18 : les fiches rangées par niveau
      const corps = c => h`<div class="liste">${parNiveau(de(c)).map(([nv, l], i, T) => h`${T.length > 1 ? h`<p class="niv-sep">${nv}</p>` : ""}${l.map(item)}`)}</div>`;
      return h`<div class="cat-bloc" style="--cat:${coul}">${pli(`biblio-fam-${nomF}`, false, nomF, () => cs.length > 1      // E20 (8.55) : dès 2 catégories (Endurance comprise)
        ? cs.map(c => pli(`biblio-cat-${c}`, false, c, () => corps(c), { resume: String(de(c).length), classe: "sous-pli", toujours: !!fs }))
        : cs.map(c => h`<h4 class="sous-cat">${c} <span class="petit">${de(c).length}</span></h4>${corps(c)}`), { resume: String(n), classe: "carte", toujours: !!fs })}</div>`; })}`;
}
// Étiquette de niveau : même forme partout (exercices, fiches)
export const etiquetteNiveau = n => n ? h`<span class="niv-tag niv-${sansAccent(n).slice(0, 3)}">${n}</span>` : "";

function salles(ctx) {
  const { doc } = ctx, ts = toutesTentatives(ctx.programme, doc), jour = doc.reglages.salleDuJour, ordre = [...doc.salles].sort((a, b) => (b.id === jour) - (a.id === jour));
  // État de chaque voie en place : réussie, projet (essayée sans réussite), jamais essayée
  const etats = v => { const t = ts.filter(x => x.voieId === v.id); return !t.length ? "jamais" : t.some(x => x.res === "ok") ? "reussie" : "projet"; };
  return { titre: h`<b>Salles</b>`, html: h`${si(!doc.salles.length, () => ecranVide("prise", "Une salle, c'est ta mémoire des voies : couleur, niveau, secteur, et ton historique sur chacune. Pendant une séance, tu touches la voie au lieu de remplir une fiche.", ""))}
    <div class="cartes-salles">${ordre.map(s => { const v = s.voies.filter(x => x.statut !== "demontee"), cs = [...new Set(v.map(x => x.couleur).filter(Boolean))], e = v.map(etats), nOk = e.filter(x => x === "reussie").length, nP = e.filter(x => x === "projet").length;
      const derniere = ts.filter(t => t.salle === s.id && t.date).map(t => t.date).sort().pop(), nv = v.filter(x => x.disc === "Voie").length, nb = v.filter(x => x.disc === "Bloc").length;
      return h`<div class="carte-salle" style="background:${fondSalle(doc, s)}"><button class="cs-corps" data-act="salleOuvrir" data-appui="salleMenu" data-id="${s.id}"><b>${s.nom}</b>
        <span class="cs-infos">${[s.type !== "Bloc" ? `${nv} voie${nv > 1 ? "s" : ""}` : "", s.type !== "Voie" ? `${nb} bloc${nb > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}</span></button>
        <button class="item-edit" data-act="salleEditer" data-id="${s.id}" aria-label="Modifier la salle">✎</button></div>`; })}</div>
    <button class="gros btn-ajout" data-act="salleNouvelle">+ Nouvelle salle</button>` };
}

function historique(ctx) {
  // B22 (8.49) : tous les passages hors séance, y compris ceux notés sur une voie de salle (la semaine du Programme les compte tous)
  const { doc } = ctx, l = doc.passagesAnciens.slice().sort((a, b) => (a.date || "0") < (b.date || "0") ? 1 : -1), dates = [...new Set(l.map(p => p.date || ""))];
  // R83 (8.50) : « Grimpe libre » (ancien « Hors séance ») ; un passage daté d'un jour de séance de grimpe faite peut y être rangé
  const aRanger = l.filter(p => { const sd = seanceDuJour(ctx.programme, doc, p.date); return sd && sd.faite; });
  return { titre: h`<b>Grimpe libre</b>`, html: h`<p class="petit">Ce que tu as grimpé un jour sans séance de l'app. ${info("horsSeance")}</p>
    <div class="barre-fixe"><button class="gros btn-ajout" data-act="passageAncienOuvrir">+ Passage de grimpe libre</button></div>
    ${si(aRanger.length, () => h`<div class="carte ligne-ranger"><span>${aRanger.length} passage${aRanger.length > 1 ? "s" : ""} d'un jour de séance</span><button class="principal" data-act="grimpeRangerTout">Tout ranger dans les séances</button></div>`)}
    ${si(!l.length, () => ecranVide("consignes", "Aucun passage de grimpe libre pour l'instant."))}
    ${dates.map(d => { const sd = seanceDuJour(ctx.programme, doc, d), dansSeance = sd && sd.faite;
      return h`<div class="carte compacte"><b>${d ? court(d) : "Date inconnue"}</b>${si(dansSeance, () => h`<button class="petit-btn btn-ranger" data-act="grimpeRanger" data-date="${d}">Ranger dans la séance de ce jour</button>`)}${l.filter(p => (p.date || "") === d).map(p => h`<div class="ligne-res"><span><span class="pastille" style="background:${hexDe(doc, p.couleur)}"></span> ${p.disc} ${p.cot || "?"}${p.nom ? " · " + p.nom : ""} <span class="petit">${p.voieId ? ((doc.salles.find(x => x.id === p.salle) || {}).nom || "voie de salle") + " · " : ""}${(p.profil || "").toLowerCase()}</span></span><span><span class="res res-${p.res}">${resLabel(p)}</span> <button class="petit-btn danger" data-act="passageAncienSuppr" aria-label="Supprimer" data-id="${p.id}">✕</button></span></div>`)}</div>`; })}` };
}

function calendrier(ctx) {
  const base = location.href.replace(/[#?].*$/, "").replace(/[^/]*$/, ""), http = base.startsWith("http") ? base : "", webcal = http ? http.replace(/^https?:/, "webcal:") + "programme.ics" : "";
  return { titre: h`<b>Calendrier</b>`, html: h`<div class="carte carte-liseree" style="--lis:var(--voie)"><h2>Le programme dans ton calendrier</h2>
    <p>L'outil PC écrit <code>programme.ics</code> à côté de <code>data.js</code> à chaque génération : une séance = un événement, avec le plan en description. Abonne-toi une fois : pauses, déplacements et nouvelles séances suivent à la régénération suivante, et les rappels viennent du calendrier de l'iPhone, ce qu'une app web ne sait pas faire seule.</p>
    ${webcal ? h`<p><a class="bouton" href="${webcal}">${ico("calendrier")} S'abonner (webcal)</a></p><p class="petit">Si le lien ne s'ouvre pas : Réglages iOS › Calendrier › Comptes › Ajouter › Autre › Abonnement, avec l'adresse <code>${http}programme.ics</code>.</p>` : h`<p class="petit">L'adresse d'abonnement apparaîtra ici quand l'app sera servie depuis GitHub Pages.</p>`}
    <p class="petit">Heures et durées par défaut : 18 h, 90 min en salle, 30 min à la maison, 45 min de course ; modifiables dans Paramètres de Programme.xlsx (<code>heure_voie</code>, <code>duree_voie</code>…). Les alarmes d'un calendrier abonné sont désactivées par défaut sur iPhone : dans le compte de l'abonnement, décoche « Supprimer les alarmes ».</p></div>` };
}

function reglages(ctx) {
  const { doc, data } = ctx, r = doc.reglages, acts = data.listes.Activités || ["Voie", "Bloc", "Maison", "Course"];
  const bascule = (cle, label, aide) => h`<div class="ligne-reg"><span>${label}${aide ? h`<br><span class="petit">${aide}</span>` : ""}</span><button class="bascule ${r[cle] ? "on" : ""}" data-act="reglageBool" data-cle="${cle}" aria-label="${label}"></button></div>`;
  return { titre: h`<b>Réglages</b>`, html: h`${pli("reg-affichage", false, "Affichage", () => h`${liste("theme", [["auto", "Automatique (comme l'iPhone)"], ["clair", "Clair"], ["sombre", "Sombre"]], themeActuel(), { act: "reglageTheme", vide: null, label: "Thème" })}${bascule("grand", "Grand affichage", "texte et boutons plus grands")}${bascule("ecranAllume", "Écran allumé pendant la séance", "le minuteur le garde allumé de toute façon")}`, { classe: "carte", resume: r.grand ? "grand affichage" : "" })}
    ${(() => { const L = acts.filter(a => a !== "Repos"), a = L.includes(ctx.state.filtre.reposAct) ? ctx.state.filtre.reposAct : L[0], val = a2 => (r.repos || {})[a2] ?? 0;
      return pli("reg-repos", false, "Repos par défaut", () => h`<p class="petit aide-1">Quand le plan n'indique pas de repos.</p>
      <div class="ligne-reg"><span>Activité</span>${liste("repos-activite", L, a, { act: "reglageReposActivite", vide: null })}</div>
      <div class="ligne-reg"><span>Repos</span>${liste(`repos-${a}`, DUREES_REPOS.map(x => [x, x ? dureeTexte(x) : "Pas de repos"]), String(val(a)), { act: "reglageReposListe", vide: null, data: { a } })}</div>
      ${bascule("reposAuto", "Repos automatique", "lance le repos dès qu'un passage est noté")}`, { classe: "carte", resume: L.filter(x => val(x)).map(x => `${x} ${dureeTexte(val(x))}`).slice(0, 2).join(" · ") }); })()}
    ${pli("reg-minuteur", false, "Minuteur", () => h`${bascule("son", "Sons", "quand l'app est à l'écran ; écran verrouillé, une app web ne sonne pas")}
      <label class="champ">Minuteur natif de l'iPhone via un Raccourci <span class="petit">(facultatif)</span></label><input type="text" value="${r.raccourciRepos || ""}" placeholder="Nom du raccourci, ex. Repos" data-act="reglageRaccourci">
      <p class="petit">Crée dans Raccourcis un raccourci nommé ainsi : « Obtenir les nombres dans l'entrée » → « Démarrer le minuteur » (secondes). Un bouton « iPhone » (cloche) apparaît à côté du repos ; il sonne même écran verrouillé, mais quitte l'app une seconde.</p>`, { classe: "carte", resume: r.son ? "sons" : "sans son" })}
    ${pli("reg-coach", false, "Mode coach", () => h`<div class="ligne-reg"><span>Mode coach<br><span class="petit">plusieurs grimpeurs, séance de groupe ; tout reste sur ce téléphone</span></span><button class="bascule ${ctx.coach ? "on" : ""}" data-act="modeCoach" aria-label="Mode coach"></button></div>`, { classe: "carte", resume: ctx.coach ? `activé · ${ctx.annuaire.carnets.length} grimpeur${ctx.annuaire.carnets.length > 1 ? "s" : ""}` : "" })}
    ${pli("reg-programme", false, "Programme", () => h`<div class="ligne-reg"><span>Date de début<br><span class="petit">un lundi · celle du programme importé ; à changer seulement si tu le commences plus tard</span></span><input type="date" value="${r.dateDebut || data.dateDebut}" data-act="reglageDate"></div>`, { classe: "carte", resume: court(r.dateDebut || data.dateDebut) })}` };
}

function textesAide(ctx) {
  const S = {
    seance: h`<p><b>Commencer.</b> En bas de l'écran, ▸ Commencer lance la séance guidée : pas de questionnaire. Choisis d'abord la variante si la séance en a (Voie / Remplacement bloc…). Pour une séance de grimpe, <b>Noter seulement</b> (à côté, en bas) lance une séance où tu notes juste tes passages : pratique quand tu grimpes avec quelqu'un sans suivre le plan.</p>
      <p><b>Avant.</b> La salle du jour se change en touchant son nom (« Ma salle ▾ ») sous la frise : tes salles, « Salle inconnue » ou « + Nouvelle salle… » ; par défaut, la dernière choisie. Le plan de séance est dans la bannière, dépliable.</p>
      <p><b>Pendant.</b> Le plan reste dans la carte de la séance, sur un panneau blanc, dans son ordre : en haut de la carte, le temps, l'étape, la frise et la forme ; dans le plan, chaque étape a sa pastille de couleur. Les étapes passées restent à leur place (✓ faite, ⤼ sautée) ; au-delà de 3, les plus anciennes se replient en une ligne « ✓ Étapes 1 à 4 passées ▸ ». Après ✓ Fait ou Plus tard, l'écran place l'étape en cours juste sous l'en-tête. L'étape en cours est dépliée à sa place, dans la couleur de la séance : son détail, Repos ou Chrono, et pour une routine (échauffement, routine maison) la liste de ses sous-étapes, celle en cours encadrée ; le numéro d'une sous-étape est une case : on la coche dans l'ordre qu'on veut ; un nom souligné ⓘ ouvre la fiche de l'exercice, et un appui sur une ligne montre ce qu'il faut faire. Dessous, la suite : une ligne par étape ; un appui l'ouvre en aperçu, avec « Y aller › » ou « Fermer ». En bas de l'écran, toujours à la même place : <b>✓ Fait</b> à gauche (compte une fois : « ✓ Fait · 2/3 », coche et passe à la suivante), <b>Plus tard ›</b> à droite (passe sans cocher : l'étape reste à faire, notée « plus tard », avec « Reprendre » sur sa ligne ; après la dernière étape, le bouton propose les étapes laissées : « Laissée : 3 › »), puis Douleur et Fin de séance. Ce qui n'est pas fait à la fin compte comme sauté. Sur une étape de grimpe, « ✓ Fait · 1/2 » note un passage réussi à la cote de l'étape. Si la salle n'a pas la cote de l'étape (6A dans une salle 1–9), les deux niveaux les plus proches sont proposés ; à la dernière étape, « Terminer › » mène au bilan. Options › « Modifier le plan » ouvre l'éditeur du plan, un écran à part (‹ pour revenir). En haut, le temps de la séance en grand, et à droite l'étape (3/7) avec le temps passé dessus ; la frise est posée sur un rail clair (les étapes faites atténuées, avec ✓) ; l'étape en cours s'y remplit au fil des minutes, et une fine barre sous son titre montre son avancement.</p>
      <p><b>Noter seulement.</b> Pour une séance accompagnée : noter vite, compléter après. « ▶ Noter seulement » lance aussi le temps de la séance. Le temps de la séance et le nombre de passages en grand, et entre les deux « Repos » : un appui lance le repos de Réglages › Repos, un second l'arrête, un appui long choisit 1 à 5 min ; « Passages de la séance » (replié : toute la séance avec l'heure, ✎ pour corriger ou supprimer) ; « Je suis à : » le secteur où tu es, dont les tuiles s'affichent directement ; puis les cotes autour de ton niveau, pour noter sans bloc précis. Un appui sur une tuile l'ouvre sur place : ✓ · sec · ✗ enregistre, sans fenêtre ; juste après, des puces (cause d'un échec, aisance, nombre de sec) restent 5 secondes : un appui si tu veux, sinon elles s'effacent. « ⋯ » ouvre la fenêtre de la voie (★, modifier). Aucun message après un passage. « À faire · 2/7 › » montre la liste du jour à la place des cotes : pas d'étape en cours, un appui déplie (comment faire, fiche ⓘ), la case coche, une routine se déplie pour cocher ses exercices, les faits descendent en bas, « + Autre exercice » ajoute une fiche de la Bibliothèque ; « ‹ Noter » revient. Ce que tu coches compte dans le suivi des exercices. Options › « Séance guidée » passe au plan, Options › « Noter seulement » revient. À la fin, le bilan (une seule fenêtre pour toutes les séances) : une seule section repliée « À compléter » (« 2 à relier · 3 aisances ») : les passages notés sans bloc précis à relier (tuiles, 5 par ligne), puis les réussites, une ligne chacune avec Facile · Correct · Arraché (ce que tu as noté pendant la séance est replié), « 1re fois ▸ » pour Comment ?, puis l'effort, la douleur, la forme, « Ce que j'ai appris », et repliés « En gros » et « Heures ». « Plus tard » termine la séance et laisse une carte « À préciser » dans le Programme ; ce que tu ne précises pas reste compté.</p>
      <p><b>Voies et blocs.</b> Sous les boutons, les cotes de l'étape : une ligne par cote avec ✓ · sec · ✗ (voie pas dans l'app). Les voies de la salle de cette cote sont repliées : touche la cote pour les voir, elles restent ouvertes pendant que tu notes. Touche une voie : ✓, sec ou ✗ ; après ✓, « Comment ? » (À vue · Flash · 2ᵉ…) et l'aisance, ou ferme simplement (en « Noter seulement » : rien, tu préciseras à la fin). Dessous : « + Cote », « + Nouvelle » (voie ou bloc), « Autres… » (toutes les voies de la salle, filtrées par couleur, état et cotation). « Aujourd'hui » (sous la carte, replié) : tes passages par voie ; touche un résultat pour le corriger, « + encore » pour la même voie ; après la séance, « + Un passage oublié… ».</p>
      <p><b>Consignes.</b> Tout en haut, avant, pendant et après la séance, dans une carte ocre avec leur nombre : ouvertes avant la séance, repliées pendant. Pas de carte quand la séance n'en a pas.</p>
      <p><b>Voie déjà faite, sans la chercher.</b> Les rangées ✓ / sec / ✗ par cotation : un appui = un passage sur une <b>voie déjà faite</b> (il ne gonfle pas le nombre de voies différentes). Pour une nouvelle voie : « Nouvelle voie » dans le message, ou la case tout en haut de la fenêtre du passage.</p>
      <p><b>Après.</b> La carte de la séance montre le résumé (étapes, effort, douleur, réussites), ✎ Bilan, puis le plan ; « Reprendre la séance » est dans Options.</p>
      <p><b>Fin.</b> ■ Fin de séance : effort, douleur après, et, si tu n'as rien noté, « en gros » ce que tu as grimpé. Les heures se corrigent sous « Heures, notes ».</p>
      <p><b>Naviguer.</b> Glisse vers la gauche ou la droite pour passer à la séance suivante ou précédente (pas pendant une séance en cours). La flèche ‹ te ramène à l'écran d'où tu as ouvert la séance (Programme, Progrès…).</p>`,
    demarrer: h`<p><b>1. Ton profil.</b> Plus › Profil : ton prénom, ton niveau (ou « je ne sais pas »), les jours où tu grimpes, tes salles. L'assistant s'en sert.</p>
      <p><b>2. Ta salle.</b> Onglet Salles : sa façon de coter (officielle ou propre à la salle), ses secteurs et ses blocs ou voies ; tu peux aussi les ajouter au fil des séances.</p>
      <p><b>3. Une séance.</b> Programme › « Noter une séance » (ou la carte du jour) : ▶ Noter seulement, puis un appui par passage (✓ réussi, ✗ échec) ; « Fin de séance » pour le bilan.</p>
      <p><b>4. Un programme, si tu veux.</b> « Construire un bloc » (8 semaines, avec un objectif et ses feux verts), un modèle, ou « Importer un programme » reçu d'un coach.</p>
      <p><b>5. Ta progression.</b> Progrès : Mes objectifs (grand objectif, jalons, feux verts du bloc), ton niveau consolidé, la semaine, le corps, l'historique.</p>
      <p><b>6. Ta sauvegarde.</b> Plus › Sauvegarde : un fichier à garder (l'app te le rappelle chaque semaine). Il sert aussi à changer de téléphone.</p>
      <p><b>Avec un coach.</b> Profil › « Envoyer à mon coach » ; ce qu'il t'envoie : Plus › « Recevoir un fichier ». <b>Tu es coach ?</b> Réglages › Mode coach : plusieurs grimpeurs sur ton téléphone, séance de groupe, « Envoyer à Léa ».</p>`,
    programme: h`<p><b>Aujourd'hui.</b> L'app s'ouvre ici ; la carte du haut ouvre la séance du jour en un appui (ou la prochaine). Une séance en cours s'ouvre directement.</p>
      <p><b>Sans programme.</b> Tu peux noter tes séances sans programme (« Noter une séance »), construire un bloc avec l'assistant, ou importer un programme.</p>
      <p><b>Importer un programme</b> (Options › « Importer un programme… ») : un fichier programme-….json fabriqué par l'outil PC (grimpe.py app) ou envoyé par ton coach. Le même programme qu'avant : tes séances notées reprennent leur place. Un autre : c'est un nouveau programme, ton journal est gardé.</p>
      <p><b>Mode coach</b> (accueil « Je suis coach », ou Réglages › Mode coach) : plusieurs grimpeurs sur ce téléphone, chacun avec son carnet. « Mes grimpeurs » (Plus) : une ligne par grimpeur (dernière séance, jalon, douleur récente), « + Grimpeur ». En haut des écrans, « Grimpeur : Léa · changer ▾ » dit pour qui tu notes.</p>
      <p><b>Séance de groupe</b> (Mes grimpeurs) : coche les présents, l'activité et la salle. Le bandeau « Tu notes pour … » et sa couleur disent à qui va chaque passage ; un appui sur un prénom change de grimpeur. « Passages du groupe » : ✎ donne un passage à un autre grimpeur. Fin de séance : le bilan du grimpeur ouvert, les autres l'ont dans « À régler » de leur carnet.</p>
      <p><b>Échanger avec ton coach</b> : Profil › « Envoyer à mon coach » (ton journal et ton plan, par AirDrop, mail ou messagerie). Ce qu'il t'envoie : Plus › « Recevoir un fichier » ; l'app montre ce qui va changer avant de recevoir. Rien n'est effacé, rien n'est compté deux fois ; une réception s'annule (Sauvegarde). Coach : « Envoyer à Léa » dans Mes grimpeurs ; le premier fichier d'un grimpeur demande « C'est… » une seule fois. Mot du coach : Options d'une séance.</p>
      <p><b>Salle partagée</b> : Options d'une salle › « Envoyer cette salle… ». À la réception, une salle de même nom peut être complétée (secteurs et voies qui manquent), tes ✓ restent.</p>
      <p><b>Profil</b> (Plus › Profil) : ton prénom, ton niveau, les jours où tu grimpes (avec ou sans partenaire), tes salles et ta prudence. L'assistant « Construire un bloc » part de ces réponses.</p>
      <p>Les semaines par bloc ; touche une semaine pour ses jours et ses séances. La semaine en cours montre un encadré <b>À faire</b> (séances à régler, mesures du week-end) et, dès qu'une séance est faite, son bilan.</p>
      <p><b>Outils d'une semaine</b> (Options › « Modifier une semaine… » ; on peut y choisir une autre semaine ; Options › « Modifier un bloc… » pour la fiche du bloc, l'assistant ou le retirer). Mesures (ⓘ pour les tests) · Faire une pause : repousse la semaine et les suivantes de 1 à 4 semaines, la fenêtre montre les nouvelles dates · Copier · répéter (une semaine commencée n'est jamais écrasée).</p>
      <p><b>Une séance.</b> Un appui long sur sa pastille dans la bande des jours, ou Options dans une séance ouverte : bilan, modifier le plan (les saisies suivent leur ligne), déplacer, copier vers une autre date, sautée ; une séance que tu as créée ou copiée peut être supprimée.</p>
      <p><b>Grimpe libre</b> (tuile de Plus) : les passages d'un jour sans séance de l'app, et « + Passage de grimpe libre ». Un passage daté d'un jour où tu as fait une séance de voie ou de bloc va dans cette séance (s'il y est déjà noté à la même cote sans voie précise, il est relié, pas compté deux fois). Si la séance du jour était prévue mais pas faite, l'app te demande : la marquer faite avec ce passage, ou le garder en grimpe libre. Les anciens passages d'un jour de séance se rangent d'un appui (« Ranger dans la séance de ce jour », « Tout ranger »).</p>
      <p><b>Fiche du bloc</b> (en tête d'un bloc construit) : ce que tu as saisi dans l'assistant ; « ✎ » rouvre l'assistant à la bonne étape.</p>`,
    bloc: h`<p><b>L'assistant.</b> la carte « Construire un bloc » du Programme (ou Options › « + Nouveau bloc (assistant) » si tu l'as écartée) : 7 étapes (départ, objectif, disponibilités, phases, séances, feux verts, récapitulatif), toujours visibles en haut, Précédent et Suivant en bas. Chaque réglage est une ligne « libellé ……… valeur › » : un appui ouvre ses choix dans un cadre. Chaque étape a son « Pourquoi ? ». Les alertes sont des conseils : tu peux toujours continuer, c'est toi qui décides. Le bloc créé remplace les semaines choisies (les séances déjà commencées ou faites restent) ou s'ajoute après le programme. Sur sa carte dans le Programme : Modifier (l'assistant rouvre tes choix) ou Retirer ; « Annuler » défait aussitôt.</p>
      <p><b>Objectifs.</b> Un objectif principal (n'importe quelle cotation, 5+ compris), jusqu'à deux secondaires (dévers, dalle, endurance en voie, à vue, niveau en voie, gainage) et un fil rouge (hauteur, réceptions en bloc, dynamique, découvrir la tête — avec un moniteur). Chacun ajoute son contenu dans les bonnes séances et son feu vert ; « + Ajouter un feu vert » en crée un à toi (un seuil sur tes passages, ou une case à cocher).</p>
      <p><b>À toi.</b> « Autre (à définir)… » pour un objectif secondaire (titre, séance, case à cocher ou seuil) ou un fil rouge (titre, séances). Disponibilités : « Autre sport… » (nom, durée, facile ou soutenue ; soutenue compte dans les alertes de fatigue) ; chaque jour a sa case « Séance bonus » (jamais « manquée », hors avancement du bloc). Sans partenaire, la voie devient du bloc avec les équivalents : consigne de la semaine, traversée « repos bras tendu », circuit pour l'endurance, désescalade pour la hauteur.</p>
      <p><b>Séances.</b> Les chiffres de chaque semaine se règlent avec − / + ; chacun dit où il s'applique, la valeur proposée et la fourchette conseillée pour la phase. Exercices, par type de séance : retirer, remplacer, ajouter (une fenêtre avec recherche et filtres, comme la Bibliothèque). Consignes : une par semaine (et une pour le dévers) ; « Proposer des thèmes nouveaux » choisit des exercices de technique pas encore utilisés.</p>
      <p><b>1. Point de départ.</b> Le niveau consolidé (≥ 5 essais à ≥ 70 % sur une cotation), pas le meilleur jour.</p>
      <p><b>2. Technique avant force.</b> Au début, on progresse surtout par les pieds, le placement et la lecture. La force des doigts vient après, lentement.</p>
      <p><b>3. Les doigts et les 48 h.</b> Tendons et poulies s'adaptent plus lentement que les muscles : 48 h entre deux séances dures, pas de séance en salle la veille d'une séance dure. Pas de poutre pour un débutant.</p>
      <p><b>4. Trois réglages de charge.</b> Le nombre d'essais, le volume, la difficulté. Un seul à la fois, et pas plus de 10 points d'une semaine à l'autre.</p>
      <p><b>5. Des phases.</b> Base, Construction, Respiration (une semaine légère au milieu), Construction, Réalisation, Décharge. On progresse pendant la récupération : la décharge n'est pas facultative.</p>
      <p><b>6. Une semaine type, une seule séance dure.</b> Pour un débutant : une séance dure, une séance volume / plaisir, une séance voie (ou son plan B en bloc si pas de partenaire). Course et prévention sont des bonus : jamais « manquées ».</p>
      <p><b>7. Le squelette d'une séance.</b> Échauffement, contrôle des doigts, pyramide (2 faciles, 2 moyens, puis l'objectif), partie principale avec règles d'arrêt et plan B, retour au calme.</p>
      <p><b>8. Un objectif, mesurable.</b> Un feu vert dit quand c'est atteint (essais, taux, cotations différentes), plus un garde-fou douleur.</p>
      <p><b>9. Noter et ajuster.</b> Effort au-dessus de la cible deux fois de suite : alléger. Doigt à 2/10 : ni objectif ni dévers ; à 3/10 : voir un professionnel. Forme « pas top » : volume facile. Une séance manquée ne se rattrape pas.</p>
      <p><b>Profils.</b> Débutant, Intermédiaire, Avancé ne changent que les valeurs proposées (essais, volume, suspensions) : tout reste modifiable. À l'étape Séances, tu peux retirer, remplacer ou ajouter des exercices par type de séance, et choisir la consigne de chaque semaine.</p>`,
    progres: h`<p><b>Mes objectifs</b> (en tête de Progrès) : le grand objectif, la frise des jalons (un par bloc d'entraînement), puis le bloc en cours avec son objectif principal, ses secondaires, son fil rouge et son garde-fou : ce sont ses feux verts. Touche un jalon de la frise pour voir son objectif (« Construire ce bloc » s'il n'existe pas encore) ; un second appui revient au bloc en cours.</p>
      <p>Tout en haut, le conseil du moment (un appui le déplie). Puis « Grand objectif » : le titre (« bloc 7 · voie 6b », en cotations de ta salle) et ✎, le détail et les jours restants, la frise des jalons (un par bloc d'entraînement : ✓ atteint, ● en cours, ○ à venir ; un appui ouvre la fiche du bloc), puis le jalon en cours avec ses jauges (réussite sur la cotation, blocs différents, voie). Les jalons des blocs construits viennent de leurs feux verts ; les suivants se règlent dans la fenêtre Grand objectif (✎ ou Options). Puis quatre tuiles, deux par ligne, qui sont les onglets (Niveau, Semaine, Corps, Historique) : chacune montre son chiffre clé, la choisie est pleine et son détail suit. « À ce rythme… » n'apparaît qu'après 4 semaines de programme, quand il y a de quoi estimer.</p>
      <p>Dessous, quatre onglets reliés à leur panneau, chacun avec sa couleur (l'app retient le dernier ; glisse à gauche ou à droite sur le panneau pour passer de l'un à l'autre) : <b>Niveau</b> (niveau consolidé et sa courbe, feux verts, projets, meilleures cotations), <b>Semaine</b> (la forme, la charge, à travailler, la prochaine séance dure), <b>Corps</b> (douleurs et signalements, mesures), <b>Historique</b> (Mois : bilan comparé au mois d'avant, pyramide, jalons, exercices faits, journal, export CSV du mois ; Année : bilan sur 12 mois, niveau par mois, calendrier, réussite par inclinaison, douleurs, mesures). Toucher une tuile ouvre le bon onglet. ⓘ explique chaque calcul. Toucher un projet ouvre la fiche de la voie.</p>`,
    salles: h`<p><b>Une salle</b> garde ses voies par secteur, leur couleur, leur niveau et ton historique sur chacune. Sur le mur, « Échelle de la salle » montre les équivalences ; partout, une cotation s'écrit « salle · ≈ app » (en séance, les cibles « bloc 5 » deviennent « 3 · ≈ 5 » dans une salle qui a sa propre échelle). Façon de coter : comme l'app, ses propres niveaux, par couleurs, ou aucune.</p>
      <p><b>Le mur.</b> En haut, une barre collée : + Voie (ou + Bloc), + Secteur, Échelle (les équivalences, dans une fenêtre) ; puis les filtres : Voies | Blocs (salle mixte) et ✓ | ✗ | ○ (réussis, projets, jamais essayés, avec leur nombre) — rien d'allumé = tout, un second appui éteint —, Caractéristique. Les filtres actifs s'affichent en étiquettes ✕. « En bref » compte réussis, projets et jamais essayés ; chaque bâton est en trois parties (plein, hachuré, clair : voir la légende) et se touche pour ne voir que ce niveau. Sur les tuiles : ✓ réussie, ✗ projet. Déplacer : appui long ½ s sur une tuile. Sélectionner plusieurs voies, ajouter plusieurs voies (par niveau ou une par une), démontées : Options (Options ne reprend jamais un bouton déjà sur la page).</p>
      <p><b>Couleurs.</b> 12 couleurs de base ; appui long sur une couleur pour ses nuances.</p>
      <p><b>Niveau inconnu.</b> Une voie peut toujours être enregistrée sans son niveau : elle s'affiche « ? » (et dans « En bref » sous un bâton « ? »). Complète-la depuis sa fiche.</p>
      <p><b>Inclinaison et caractéristiques.</b> L'inclinaison (dalle, vertical, léger dévers, dévers, surplomb, fort dévers, toit) est un seul choix ; les caractéristiques (arête, traversée, dièdre, fissure, volumes, réglettes, bacs, pinces, plats, dynamique, compression) se cumulent, dans la fiche de la voie. Le mur se filtre par caractéristique ; Progrès › À travailler dit laquelle tu réussis le moins.</p>
      <p><b>Historique d'une voie.</b> Ouvert dans sa fiche : chaque passage avec ✕ pour le supprimer tout de suite. « + Ajouter » : une réussite (date, aisance, essais), ou des échecs sur plusieurs dates d'un coup (une date par essai, « Date inconnue » possible). Sans date, un passage compte dans les niveaux, les projets et les feux verts, pas dans la charge.</p>`,
    principe: h`<p><b>L'idée.</b> Tu notes ce que tu grimpes, vite, pendant la séance ; l'app calcule tout après (niveau consolidé, feux verts, forme, projets) et ne demande rien qui bloque. Tout reste sur ton téléphone : pas de compte, pas de serveur.</p>
      <p><b>Le programme</b> est facultatif : tu peux seulement noter tes séances, te construire un bloc de 8 semaines avec l'assistant (Programme › Options), ou importer un programme reçu d'un coach. Sur PC, l'outil <code>grimpe.py</code> peut fabriquer un programme depuis <b>Programme.xlsx</b> et mettre ton bilan en page dans <b>Suivi.xlsx</b>.</p>
      <p><b>Une séance.</b> Voir l'onglet « Séance » de cette aide.</p>
      <p><b>Couleurs.</b> <span class="genre-txt echauffement">échauffement</span> · <span class="genre-txt securite">sécurité</span> · <span class="genre-txt facile">facile</span> · <span class="genre-txt effort">effort</span> · <span class="genre-txt recup">récupération</span>.</p>
      <p><b>Le lendemain.</b> Une séance oubliée ou laissée ouverte revient en une carte en haut du Programme : faite → bilan, sautée, plus tard. Jamais de point d'exclamation.</p>`,
    syntaxe: h`<p>Une ligne par étape. Tout ce qui n'est pas entre accolades est de la prose : rien n'est deviné. Dans l'app, l'éditeur de plan écrit ces lignes pour toi.</p>
      <pre class="code">## Nom de version
> Échauffement voie
! Consigne, sans case à cocher
3× Voie en 5b · « Travail au point » {voie 5b} {repos 4min} {effort}
2× « Gainage » {chrono 30s} {côté}
6× course lente {fractions 2min/2min}
Planche (s) {mesure planche}</pre>
      <table class="tableau"><tr><td>{voie 5b} {bloc 5} {voie}</td><td>étape de grimpe, cotation visée</td></tr><tr><td>{repos 4min}</td><td>repos entre passages</td></tr><tr><td>{chrono 30s}</td><td>bouton chrono</td></tr><tr><td>{fractions 2min/2min}</td><td>course / marche, répété N fois</td></tr><tr><td>{durée 15min}</td><td>durée prévue (sinon estimée)</td></tr><tr><td>{série 4}</td><td>circuit : 4 blocs par passage</td></tr><tr><td>{effort} {facile} {récup} {échauffement}</td><td>couleur de l'étape</td></tr><tr><td>{feu 5c}</td><td>rappel du feu vert</td></tr><tr><td>{côté}</td><td>chrono pour chaque côté</td></tr><tr><td>{mesure planche}</td><td>champ de mesure dans le plan</td></tr></table>
      <p>« Nom d'exercice » entre guillemets français → lien vers sa fiche.</p>`,
    donnees: h`<p><b>Version.</b> Grimpe ${ctx.APP_VERSION} · programme du ${ctx.data.dateDebut} généré le ${ctx.data.genereLe} · document v${ctx.doc.version}${ctx.ouverture ? ` · ouverture : ${(ctx.ouverture / 1000).toFixed(1).replace(".", ",")} s` : ""}</p>
      <p><b>Ton journal.</b> Tes séances notées, tes passages et tes mesures t'appartiennent : chaque séance garde une copie de ce qui était prévu, et un nouveau programme ne les efface plus (8.56). Ses séances restent dans Progrès, Historique et l'export.</p>
      <p><b>Où sont mes données ?</b> Sur ce téléphone, dans un seul document. Avec la sauvegarde GitHub activée, une copie part dans ton dépôt privé après chaque séance ; sinon, exporte de temps en temps. Si tu supprimes l'app sans copie, tout est perdu.</p>
      <p><b>Salles.</b> Une salle garde ses voies par secteur, leur couleur, leur niveau (dans son système à elle : comme l'app, ses propres niveaux, par couleurs, ou aucun) et ton historique dessus. Quand la salle rouvre un secteur, « Renouveler » passe ses voies en démontées sans rien effacer.</p>
      <p><b>Modifier le programme.</b> ⋯ ou Options › Modifier le plan, Déplacer, ou « + Séance » en haut du Programme. Chaque modification est une opération datée ; l'outil PC la reporte dans Programme.xlsx au prochain rapport.</p>
      <p><b>Onglets.</b> Programme · Salles · Progrès · Plus. Une séance s'ouvre depuis la carte « Aujourd'hui » du Programme, ou toute seule à la première ouverture du jour où elle est prévue. Salles : avec une seule salle (ou pendant une séance dans une salle connue), l'onglet ouvre directement son mur ; ‹ ou un nouvel appui sur l'onglet montre la liste. En haut à droite : « Options » (les actions de l'écran et Annuler), ou seulement « ↶ Annuler » sur un écran sans action à lui. Pendant une séance, une bande « En cours » (couleur de l'activité) reste au-dessus des onglets sur tous les écrans, avec le repos ou le chrono qui tourne : un appui y ramène.</p>
      <p><b>Pendant une séance.</b> Le plan est l'écran : l'étape en cours dépliée, la suite en dessous, ✓ Fait | Plus tard puis Douleur | Fin de séance en bas de l'écran. Sur la dernière étape, « ✓ Fait » ouvre le bilan ; si tout est coché autrement, l'app te propose de terminer. Ou « Noter seulement » : tes passages vite notés, la liste « À faire » à un appui, le bilan plus tard.</p>
      <p><b>Gestes.</b> Appui long (½ s), comme sur l'iPhone : sur une séance du Programme, son menu ; sur une salle, ses actions ; sur une voie pendant une séance, sa fiche ; sur un passage d'aujourd'hui, le corriger ; sur une voie du mur, la déplacer ; sur un secteur, le modifier. Glisser depuis le bord gauche : revenir en arrière (sauf sur une séance, où glisser passe à la séance voisine). Une section qu'on ouvre s'affiche en entier.</p>
      <p><b>Nouvel exercice</b> (« + » de la Bibliothèque) : un assistant en 6 étapes (nom et catégorie, avec les fiches proches signalées ; niveau, discipline, durée ; but, dose, réussi quand ; comment faire, erreurs ; plus facile, plus difficile, sécurité, ensuite ; récapitulatif). « Modifier » une fiche garde la fenêtre complète. En mode coach, la fiche va chez tous tes grimpeurs et part avec ton prochain envoi.</p>
      <p><b>Modèles de bloc</b> : fiche d'un bloc construit › « Enregistrer comme modèle… » ; l'assistant « Construire un bloc » les propose au départ, avec un objectif fixe ou relatif au niveau du grimpeur (« + 2 crans »). Bibliothèque › Modèles de bloc : renommer, retirer.</p>
      <p><b>Fiches.</b> Sous le but : <b>Dose</b> (combien, quel repos) et <b>Réussi quand</b> (à quoi tu vois que c'est réussi). En bas : « Voir aussi » et les « Mots » techniques de la fiche, avec leur définition (tout le lexique : Aide › Mots de la grimpe).</p>
      <p><b>Bibliothèque modifiable.</b> « + Nouvel exercice » en haut de la Bibliothèque, et « Modifier » sur chaque fiche. Une fiche modifiée est marquée « modifiée » (« Rétablir la fiche d'origine » la remet), une fiche créée « à toi » (elle peut être supprimée). Les séances qui citent une fiche renommée suivent. Tes fiches sont dans tes données (sauvegarde, GitHub) et « grimpe.py rapport » les reporte dans Programme.xlsx.</p>
      <p><b>Bibliothèque.</b> Six familles repliables : Routines, Technique, Méthode, Endurance, Renfort, Soin ; dedans, les catégories en sous-titres. Deux listes, Niveau et Discipline (Bloc, Voie, Hors mur ; « Voie et bloc » compte dans les deux), avec le nombre d'exercices, et Afficher (Tout, Cette semaine, ★ Favoris). La recherche fouille aussi la sécurité, les erreurs, « Plus facile » et « Plus difficile ». Les routines sont des fiches comme les exercices.</p>
      <p><b>Une fiche.</b> Catégorie, niveau, discipline, durée ; « À partir de : … » (le moment où l'exercice devient raisonnable, compté depuis le début du programme), avec « pas encore » si ce moment n'est pas arrivé : c'est un conseil, rien n'est bloqué. Puis le but, comment faire, les erreurs, « Plus facile », « Plus difficile », la sécurité, et « Ensuite : » qui ouvre la fiche suivante (Fermer revient à la précédente).</p>
      <p><b>Programme.</b> Chaque bloc (Bloc 1, Bloc 2…) est une carte repliable avec son avancement (sans les séances bonus) : le bloc en cours est mis en évidence (en-tête ocre, « en cours », une jauge « 6 / 24 séances », toujours ouvert en arrivant) ; « Avant » et « Après » encadrent les blocs terminés (✓, fond gris) et à venir (« dès le… », pointillés). Dans le bloc, une ligne de temps : ✓ semaine passée (« ? 2 » s'il reste des séances sans nouvelles), ● en cours, ○ à venir ; l'étiquette de chaque semaine a la couleur de sa phase. Dans le bloc en cours, dès deux semaines passées, elles se replient en une ligne « ✓ Semaines 1 à 5 » ; un appui les déplie. Une ligne par semaine, avec sa phase en pastille de couleur (Base bleu, Construction ocre, Respiration vert, Réalisation rouge, Décharge gris). À la fin d'un bloc construit, une carte en fait le bilan et propose « Construire le bloc suivant ». Ce que tu grimpes un jour sans séance (tuile Grimpe libre de Plus) apparaît dans sa semaine (« Grimpe libre · 2 passages »). Repères : ✓ faite, ✗ sautée, ● en cours ou aujourd'hui, ? passée sans nouvelles.</p>
      <p><b>Progrès.</b> En haut, le grand objectif et ses jalons ; puis quatre tuiles qui sont les onglets : Niveau (niveau consolidé, feux verts, projets), Semaine (temps grimpé sur le temps prévu), Corps (douleurs, mesures), Historique (mois, année). Une douleur récente s'affiche au-dessus en rouge. Dessous, le conseil, qui se déplie sur place.</p>
      <p><b>Annuler.</b> Options en haut, sur chaque écran : les 30 derniers gestes. Une suppression propose aussi « Annuler » quelques secondes.</p>`,
  };
  return S;
}
const SECTIONS_AIDE = [["demarrer", "Pour commencer"], ["seance", "Séance"], ["programme", "Programme"], ["bloc", "Construire un bloc"], ["progres", "Progrès"], ["salles", "Salles"], ["principe", "Principe"], ["mots", "Mots de la grimpe"], ["syntaxe", "Syntaxe"], ["donnees", "Données"]];
// Aide : comme la Bibliothèque — une recherche, puis des sections repliables ; le « ? » d'un écran met sa section en tête, ouverte
function aide(ctx) {
  const r = ctx.state.filtre.aideRecherche || "";
  return { titre: h`<b>Aide</b>`, html: h`<input type="search" class="recherche" placeholder="Rechercher dans l'aide…" value="${r}" data-frappe="aideRecherche" aria-label="Rechercher"><div id="aide-liste">${listeAide(ctx, r)}</div>` };
}
function listeAide(ctx, recherche) {
  const S = textesAide(ctx), q = sansAccent(recherche).trim(), k = ctx.state.filtre.aide;
  // E16 (8.53) : le lexique, une ligne par mot (la recherche les trouve aussi)
  S.mots = h`<p class="petit">Les mots employés dans les fiches de la Bibliothèque ; une fiche montre les siens en bas (« Mots : … ⓘ »).</p>${LEXIQUE.map(([m, d]) => h`<p><b>${m}.</b> ${d}</p>`)}`;
  if (q) { const res = SECTIONS_AIDE.map(([c, l]) => [l, (String(S[c]).match(/<(p|li)>[\s\S]*?<\/\1>/g) || []).filter(x => sansAccent(x.replace(/<[^>]+>/g, "")).includes(q))]).filter(([, l]) => l.length);
    return res.length ? res.map(([l, ps]) => h`<div class="carte aide"><h2>${l}</h2>${brut(ps.join(""))}</div>`) : ecranVide("aide", `Rien pour « ${recherche} ».`); }
  const ordre = k ? [...SECTIONS_AIDE.filter(x => x[0] === k), ...SECTIONS_AIDE.filter(x => x[0] !== k)] : SECTIONS_AIDE;
  return ordre.map(([c, l]) => pli(`aide-${c}`, false, l, () => h`<div class="aide">${S[c]}</div>`, { classe: "carte" }));
}

// Relit les champs tels qu'affichés (au cas où une frappe n'aurait pas encore été enregistrée) et les enregistre
function relireChamps(ctx) {
  const champs = [...document.querySelectorAll("[data-frappe=syncChamp]")].reduce((o, el) => ({ ...o, [el.dataset.cle]: el.value.trim() }), {});
  if (Object.keys(champs).length) ctx.modifier("réglage sync", x => { x.reglages.sync = { ...(x.reglages.sync || {}), ...champs }; }, { annulable: false });
  const j = document.querySelector("[data-frappe=syncJeton]"); if (j) ecrireJeton(j.value.replace(/\s+/g, ""));
}
const manqueSync = ctx => { const c = ctx.doc.reglages.sync || {}; return !c.owner ? "Indique ton pseudo GitHub (propriétaire)." : !c.repo ? "Indique le nom du dépôt." : !c.chemin ? "Indique le chemin du fichier." : !lireJeton() ? "Colle le jeton (github_pat_…)." : ""; };
const cotationVide = () => ({ Voie: { mode: "standard", liste: [] }, Bloc: { mode: "standard", liste: [] } });
export const actions = {
  ouvrirVue: (ctx, d) => ctx.ouvrir(d.vue),
  csvNotes: ctx => { ctx.state.filtre.csvSansNotes = !ctx.state.filtre.csvSansNotes; ctx.rendre(); },
  exporterCSV: async ctx => { try { const m = await import("../csv.js"), fichiers = m.tables({ programme: ctx.programme, doc: ctx.doc, aujourdhui: ctx.aujourdhui(), dateDebut: ctx.doc.reglages.dateDebut || ctx.data.dateDebut, notes: !ctx.state.filtre.csvSansNotes, exercices: ctx.data.exercices, faits: ctx.faitsExos });
      if (await m.partagerZip(m.zip(fichiers), m.nomZip(ctx.aujourdhui()))) ctx.toast("Export pour analyse prêt"); } catch (e) { console.error(e); ctx.toast(`Export CSV impossible : ${e.message}`); } },
  ouvrirAide: (ctx, d) => { ctx.state.filtre.aide = d.k; forcerOuvert(`aide-${d.k}`); if (ctx.state.vue !== "aide") ctx.ouvrir("aide"); else ctx.rendre(); },
  aideRecherche: (ctx, d, el) => { ctx.state.filtre.aideRecherche = el.value; const z = document.getElementById("aide-liste"); if (z) z.innerHTML = String(listeAide(ctx, el.value)); },
  exporter: async ctx => { const ex = await ctx.exportComplet();                 // 8.70 (Q71) : tous les carnets du téléphone
    if (await partager(ex, nomFichier(ctx.aujourdhui()))) { ctx.modifier("export", d => { d.dernierExport = new Date().toISOString(); }, { annulable: false }); ctx.toast("Export partagé"); } ctx.rendre(); },
  copierDonnees: async ctx => { const ex = await ctx.exportComplet();
    if (await copierTexte(ex)) { ctx.modifier("export", d => { d.dernierExport = new Date().toISOString(); }, { annulable: false }); ctx.toast(`Données copiées (${tailleKo(ex)} ko) : colle-les dans Notes ou un mail`); }
    else ctx.toast("La copie n'a pas marché : utilise « Exporter le fichier »"); ctx.rendre(); },
  reglageReposActivite: (ctx, d, el) => { ctx.state.filtre.reposAct = el.value; ctx.rendre(); },
  reglageReposListe: (ctx, d, el) => { ctx.modifier("repos par défaut", x => { x.reglages.repos = { ...(x.reglages.repos || {}), [d.a]: +el.value }; }); ctx.rendre(); },
  reglageTheme: (ctx, d, el) => { try { localStorage.setItem("grimpe-theme", el.value); } catch { /* ignore */ } if (window.appliquerTheme) window.appliquerTheme(); ctx.rendre(); },
  copierOuExporter: ctx => { forcerOuvert("sv-fichier"); ctx.ouvrir("sauvegarde"); },
  collerOuvrir: ctx => ctx.ouvrirModal({ type: "coller", texte: "" }),
  importFichier: async (ctx, d, el) => { const f = el.files && el.files[0]; if (!f) return;
    try { const obj = await lireFichier(f), v = verifierImport(obj, ctx.data); ctx.ouvrirModal({ type: "import", ...v, source: "fichier" }); } catch (e) { alert(e.message); } el.value = ""; },
  reinitTout: async ctx => { if (!confirm("Effacer TOUTES les données de l'app sur ce téléphone ?") || !confirm("Vraiment ? As-tu une sauvegarde ?")) return; await ctx.toutEffacer(); ctx.state.seanceId = null; ctx.state.accueil = null; ctx.ouvrir("accueil"); },      // 8.60 : une app vidée repart du premier lancement
  // Ces champs s'enregistrent à chaque frappe et ne redessinent jamais l'écran (sinon le champ suivant disparaît sous le doigt)
  syncChamp: (ctx, d, el) => { ctx.modifier("réglage sync", x => { x.reglages.sync = { ...(x.reglages.sync || {}), [d.cle]: el.value.trim() }; }, { annulable: false }); },
  syncJeton: (ctx, d, el) => { ecrireJeton(el.value.replace(/\s+/g, "")); },
  syncAuto: ctx => { ctx.modifier("réglage sync", x => { x.reglages.sync = { ...(x.reglages.sync || {}), auto: x.reglages.sync.auto === false }; }, { annulable: false }); ctx.rendre(); },
  syncPousser: async ctx => { relireChamps(ctx); const manque = manqueSync(ctx); if (manque) { ctx.toast(manque); return; } ctx.toast("Envoi vers GitHub…"); await ctx.synchroniser("manuel", true); ctx.rendre(); },
  syncRecuperer: async ctx => { relireChamps(ctx); const manque = manqueSync(ctx); if (manque) { ctx.toast(manque); return; } try { const s = creerSync({ config: ctx.doc.reglages.sync, jeton: lireJeton() }), lu = await s.lire(); if (!lu) return ctx.toast("Rien sur GitHub pour l'instant.");
      const v = verifierImport(lu.contenu, ctx.data); ctx.ouvrirModal({ type: "import", ...v, source: "GitHub" }); } catch (e) { alert(e.message); } },
  filtreCat: (ctx, d) => { ctx.state.filtre.cat = d.valeur; ctx.rendre(); },
  // Recherche : seule la liste est redessinée, le champ garde le clavier
  niveauExo: (ctx, d) => { ctx.state.filtre.niveauExo = d.valeur; ctx.rendre(); },
  niveauExoListe: (ctx, d, el) => { ctx.state.filtre.niveauExo = el.value; ctx.rendre(); },
  disciplineExoListe: (ctx, d, el) => { ctx.state.filtre.disciplineExo = el.value; ctx.rendre(); },
  suiviExoSeg: (ctx, d) => { ctx.state.filtre.suiviExo = ctx.state.filtre.suiviExo === d.valeur ? "" : d.valeur; ctx.rendre(); },
  afficherExoSeg: (ctx, d) => { ctx.state.filtre.afficherExo = ctx.state.filtre.afficherExo === d.valeur ? "" : d.valeur || ""; ctx.rendre(); },      // 9.01 : pas de « Tout » ; un second appui éteint
  afficherExo: (ctx, d, el) => { ctx.state.filtre.afficherExo = el ? el.value : ""; ctx.rendre(); },
  ficheRoutine: (ctx, d) => ctx.ouvrirModal({ type: "ficheRoutine", nom: d.nom, precedent: ctx.state.modal }),
  biblioRecherche: (ctx, d, el) => { ctx.state.filtre.biblio = el.value; const z = document.getElementById("biblio-liste"); if (z) z.innerHTML = String(listeBiblio(ctx, el.value)); },
  filtreDemontees: ctx => { ctx.state.filtre.demontees = !ctx.state.filtre.demontees; ctx.rendre(); },
  salleOuvrir: (ctx, d) => ctx.ouvrir("salle", { salleId: d.id }),
  // Appui long sur une salle : ses actions
  salleMenu: (ctx, d) => { const sl = ctx.doc.salles.find(x => x.id === d.id); if (!sl) return; const mot = sl.type === "Bloc" ? "blocs" : "voies";
    ctx.ouvrirModal({ type: "menuEcran", titre: sl.nom, items: [{ label: "Ouvrir le mur", act: "salleOuvrir", data: { id: sl.id } }, { label: "✎ Modifier la salle", act: "salleEditer", data: { id: sl.id } },
      { label: `+ Ajouter plusieurs ${mot}…`, act: "salleOutil", data: { id: sl.id, outil: "ajoutPlusieursOuvrir" } }] }); },
  salleOutil: (ctx, d) => { ctx.ouvrir("salle", { salleId: d.id }); ctx.agir(d.outil); },
  biblioFiltresRaz: ctx => { Object.assign(ctx.state.filtre, { niveauExo: "", disciplineExo: "", afficherExo: "", biblio: "", suiviExo: "" }); ctx.rendre(); },
  salleNouvelle: ctx => ctx.ouvrirModal({ type: "salle", nom: "", typeSalle: "Bloc et voie", cotation: cotationVide(), noms: [] }),
  salleEditer: (ctx, d) => { const s = ctx.doc.salles.find(x => x.id === ((d && d.id) || ctx.state.salleId)); ctx.ouvrirModal({ type: "salle", id: s.id, nom: s.nom, typeSalle: s.type, cotation: JSON.parse(JSON.stringify(s.cotation || cotationVide())) }); },
  passageAncienOuvrir: ctx => ctx.ouvrirModal({ type: "passageAncien", date: ctx.aujourdhui(), dateInconnue: false, disc: "Voie", cot: "", chiffre: "", profil: "Vertical", res: "", n: 1, couleur: "", nom: "", salle: "" }),
  // R83 (8.50) : ranger dans la séance du même jour les passages de grimpe libre (jamais automatiquement)
  grimpeRanger: (ctx, d) => rangerGrimpe(ctx, p => (p.date || "") === d.date),
  grimpeRangerTout: ctx => rangerGrimpe(ctx, () => true),
  passageAncienSuppr: (ctx, d) => { ctx.modifier("passage hors séance supprimé", x => { x.passagesAnciens = x.passagesAnciens.filter(p => p.id !== d.id); }); ctx.toast("Passage supprimé", () => ctx.store.annuler()); ctx.rendre(); },
  reglageBool: (ctx, d) => { ctx.modifier("réglage", x => { x.reglages[d.cle] = !x.reglages[d.cle]; }, { annulable: false }); if (d.cle === "son") ctx.minuteur.configurer({ son: ctx.doc.reglages.son }); if (d.cle === "grand") document.documentElement.classList.toggle("grand", ctx.doc.reglages.grand); ctx.rendre(); },
  reglageRepos: (ctx, d) => { ctx.modifier("réglage", x => { x.reglages.repos = x.reglages.repos || {}; x.reglages.repos[d.a] = Math.max(0, (x.reglages.repos[d.a] ?? 0) + +d.pas); }, { annulable: false }); ctx.rendre(); },
  reglageRaccourci: (ctx, d, el) => { ctx.modifier("réglage", x => { x.reglages.raccourciRepos = el.value.trim(); }, { annulable: false }); },
  reglageDate: (ctx, d, el) => { if (!el.value) return; ctx.modifier("date de début", x => { x.reglages.dateDebut = el.value === ctx.data.dateDebut ? "" : el.value; }); ctx.toast("Date de début modifiée"); ctx.rendre(); },
};

function rangerGrimpe(ctx, filtre) {
  const r = { seance: 0, deja: 0 };
  ctx.modifier("grimpe libre rangée", d => {
    const garder = [];
    for (const p of d.passagesAnciens) {
      const sd = filtre(p) ? seanceDuJour(ctx.programme, d, p.date) : null;
      if (!sd || !sd.faite) { garder.push(p); continue; }
      const x = d.seances[sd.s.id] = d.seances[sd.s.id] || {};
      const quand = x.debut ? x.debut + 60000 * (r.seance + r.deja + 1) : new Date(`${p.date}T18:00:00`).getTime();
      if (rattacherPassage(x, p, quand) === "deja") r.deja++; else r.seance++;
    }
    d.passagesAnciens = garder;
  });
  ctx.toast([r.seance && `${r.seance} rangé${r.seance > 1 ? "s" : ""} dans la séance`, r.deja && `${r.deja} déjà compté${r.deja > 1 ? "s" : ""}`].filter(Boolean).join(" · ") || "Rien à ranger", () => ctx.store.annuler());
  ctx.rendre();
}

// H50 (8.50) : Options sur les sous-écrans de Plus (le reste garde le seul « Annuler »)
export function menuEcran(ctx) {
  switch (ctx.state.vue) {
    case "salles": return { titre: "Salles", items: [{ label: "+ Nouvelle salle", act: "salleNouvelle" }] };
    case "biblio": return { titre: "Bibliothèque", items: [{ label: "+ Exercice", act: "exoNouveau" }] };
    case "historique": { const n = (ctx.doc.passagesAnciens || []).filter(p => { const sd = seanceDuJour(ctx.programme, ctx.doc, p.date); return sd && sd.faite; }).length;
      return { titre: "Grimpe libre", items: [{ label: "+ Passage de grimpe libre", act: "passageAncienOuvrir" }, ...(n ? [{ label: `Tout ranger dans les séances (${n})`, act: "grimpeRangerTout" }] : [])] }; }
    default: return null;
  }
}
