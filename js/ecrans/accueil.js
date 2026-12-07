// ecrans/accueil.js — 8.60 : le premier lancement (N28, Q61) et l'écran Profil (N23, Q62, Q68, Q69).
// Un carnet = un grimpeur (Q64) : son profil sert à l'assistant (semaine, départ, prudence) et aux choix de l'app, au lieu de réglages écrits dans le code.
import { h, si, choix, liste, pli, ico } from "../html.js";
import { JOURS, lundiDe, court } from "../dates.js";
import { profilVide, PRUDENCES } from "../profil.js";
import { nouvelId } from "../programme.js";
import { cotationDe, salleDe } from "../salles.js";
import { cotCourte } from "../objectif.js";
import { carteMonCoach } from "./echanges.js";

const NB_ETAPES = 4;
const INITIALES = JOURS.map(j => j[0]);
const etat = ctx => ctx.state.accueil || (ctx.state.accueil = { etape: 0, prenom: "", salleNom: "", typeSalle: "Bloc", echelle: "officielle", nivBloc: "", nivVoie: "", jours: [], partenaireOui: false, partenaire: [], prudence: "debutant", suite: "bloc", role: "grimpeur", grimpeAussi: true });
// Les niveaux proposés : la partie utile de l'échelle de l'app (on ne demande pas « 9a » à quelqu'un qui commence)
const niveaux = (ctx, disc) => { const E = (ctx.data.echelles || {})[disc] || [], de = disc === "Voie" ? E.indexOf("4a") : E.indexOf("3"), a = disc === "Voie" ? E.indexOf("7a") : E.indexOf("7A");
  return [["", "je ne sais pas"], ...E.slice(Math.max(0, de), a < 0 ? E.length : a + 1).map(c => [c, c])]; };
const jours7 = (act, choisis, data = {}) => h`<div class="choix jours7">${JOURS.map((j, i) => h`<button data-act="${act}" data-j="${j}" ${data.k ? h`data-k="${data.k}"` : ""} class="${choisis.includes(j) ? "choisi" : ""}" aria-label="${j}">${INITIALES[i]}</button>`)}</div>`;
const etapes = n => h`<div class="acc-etapes" aria-label="Étape ${n + 1} sur ${NB_ETAPES}">${[...Array(NB_ETAPES)].map((_, i) => h`<i class="${i <= n ? "on" : ""}"></i>`)}</div>`;
const bas = (gauche, droite, actD = "accSuivant") => h`<div class="acc-bas">${gauche}<button class="principal" data-act="${actD}">${droite}</button></div>`;

function rendreAccueil(ctx) {
  const A = etat(ctx), n = A.etape;
  let corps;
  if (n === 0) corps = h`<h2 class="acc-h">Bienvenue dans Grimpe</h2><p class="acc-p">Ton journal d'escalade : tes séances, tes passages, tes progrès. Tout reste sur ce téléphone.</p>
    <label class="champ">Ton prénom</label><input type="text" data-champ-acc="prenom" data-act="accTexte" value="${A.prenom}" placeholder="Prénom" autocomplete="given-name">
    <div class="acc-choix">${[["grimpeur", "personne", "Je grimpe", "pour moi, seul ou avec un coach"], ["coach", "groupe", "Je suis coach", "je note pour plusieurs grimpeurs"]]
      .map(([k, i, t, st]) => h`<button data-act="accChoix" data-k="role" data-valeur="${k}" class="${A.role === k ? "choisi" : ""}" aria-pressed="${A.role === k}">${ico(i)}<span><b>${t}</b><br><span class="petit">${st}</span></span></button>`)}</div>
    ${si(A.role === "coach", () => h`<div class="ligne-reg acc-aussi"><span>Je grimpe aussi<br><span class="petit">mon propre carnet, à côté de ceux de mes grimpeurs</span></span><button class="bascule ${A.grimpeAussi ? "on" : ""}" data-act="accAussi" aria-label="Je grimpe aussi"></button></div>
      <p class="petit aide-1">Tes grimpeurs s'ajoutent ensuite (prénom ; le reste dans leur profil). Le mode coach se change dans Réglages.</p>`)}
    <button class="lien acc-restaurer" data-act="accRestaurer">${ico("recevoir")} Restaurer une sauvegarde</button>
    ${bas(h`<button data-act="accPasserTout">Passer</button>`, "Suivant")}`;
  else if (n === 1) corps = h`<h2 class="acc-h">Où grimpes-tu ?</h2><p class="acc-p">Ta salle habituelle ; tu pourras en ajouter d'autres dans Salles.</p>
    <label class="champ">Nom de la salle</label><input type="text" data-champ-acc="salleNom" data-act="accTexte" value="${A.salleNom}" placeholder="Nom de la salle">
    <label class="champ">On y fait</label>${choix("accChoix", [["Bloc", "Bloc"], ["Voie", "Voie"], ["Bloc et voie", "Les deux"]], A.typeSalle, { data: { k: "typeSalle" } })}
    ${si(A.typeSalle !== "Voie", () => h`<label class="champ">Ses cotations en bloc</label>${choix("accChoix", [["officielle", "Officielles (4, 5, 6A…)"], ["propre", "Propres à la salle"]], A.echelle, { data: { k: "echelle" } })}
      ${si(A.echelle === "propre", h`<p class="petit aide-1">Tu régleras son échelle (niveau de la salle ≈ cotation) juste après.</p>`)}`)}
    ${bas(h`<button data-act="accPasser">Passer</button>`, "Suivant")}`;
  else if (n === 2) corps = h`<h2 class="acc-h">Ton niveau et tes jours</h2><p class="acc-p">Pour proposer des séances à ta mesure. « Je ne sais pas » : l'app le trouvera avec tes passages.</p>
    <label class="champ">Bloc, réussi sans forcer</label>${liste("nivBloc", niveaux(ctx, "Bloc"), A.nivBloc, { act: "accListe", vide: null })}
    <label class="champ">Voie, réussie en moulinette</label>${liste("nivVoie", niveaux(ctx, "Voie"), A.nivVoie, { act: "accListe", vide: null })}
    <label class="champ">Les jours où tu peux grimper</label>${jours7("accJour", A.jours, { k: "jours" })}
    <label class="champ">Voie avec un partenaire</label>${choix("accChoix", [["non", "Non"], ["oui", "Oui, certains jours"]], A.partenaireOui ? "oui" : "non", { data: { k: "partenaireOui" } })}
    ${si(A.partenaireOui, () => h`<label class="champ">Quels jours ?</label>${jours7("accJour", A.partenaire, { k: "partenaire" })}`)}
    <label class="champ">Prudence</label>${choix("accChoix", PRUDENCES, A.prudence, { data: { k: "prudence" } })}
    ${bas(h`<button data-act="accPasser">Passer</button>`, "Suivant")}`;
  else corps = h`<h2 class="acc-h">Et maintenant ?</h2><p class="acc-p">Tu pourras changer d'avis à tout moment.</p>
    <div class="acc-choix">${[["bloc", "cible", "Construire mon premier bloc", "8 semaines de séances à ta mesure (assistant)"], ["noter", "crayon", "Juste noter mes séances", "un journal, sans programme"], ["importer", "recevoir", "Importer un programme", "reçu d'un coach (fichier)"]]
      .map(([k, i, t, s]) => h`<button data-act="accChoix" data-k="suite" data-valeur="${k}" class="${A.suite === k ? "choisi" : ""}">${ico(i)}<span><b>${t}</b><br><span class="petit">${s}</span></span></button>`)}</div>
    ${bas(h`<button data-act="accPrec">‹ Retour</button>`, "Commencer", "accFinir")}`;
  return { html: h`<div class="accueil">${etapes(n)}${corps}</div>`, titre: h`<b>${["Bienvenue", "Ta salle", "Ton niveau", "C'est parti"][n]}</b>` };
}

// --- Profil (6e tuile de Plus, aubergine) ---
const ligneF = (label, contenu) => h`<div class="pf-ligne"><span>${label}</span>${contenu}</div>`;
function rendreProfil(ctx) {
  const p = ctx.doc.profil || profilVide(), salles = ctx.doc.salles || [], E = ctx.data.echelles || {};
  const nivTxt = d => p.niveaux && p.niveaux[d] ? (d === "Bloc" ? cotCourte(ctx.doc, ctx.data, "Bloc", p.niveaux[d], { exact: true }) : p.niveaux[d]) : "—";
  const moi = pli("pf-moi", true, "Moi", () => h`<div class="pf-corps">
      ${ligneF("Prénom", h`<input type="text" class="pf-input" data-act="pfTexte" data-k="prenom" value="${p.prenom || ""}" placeholder="Prénom">`)}
      ${ligneF("Début de l'escalade", h`<input type="date" class="pf-input" data-act="pfTexte" data-k="debut" value="${p.debut || ""}">`)}</div>`, { resume: p.prenom || "", classe: "pf-sec" });
  const niv = pli("pf-niveau", true, "Niveau de départ", () => h`<div class="pf-corps">
      ${ligneF("Bloc", liste("Bloc", niveaux(ctx, "Bloc"), (p.niveaux || {}).Bloc || "", { act: "pfNiveau", vide: null }))}
      ${ligneF("Voie", liste("Voie", niveaux(ctx, "Voie"), (p.niveaux || {}).Voie || "", { act: "pfNiveau", vide: null }))}
      <p class="petit aide-1">${(() => { const c = (ctx.bilan && ctx.bilan.consolides) || {}, b = (c["Bloc-Vertical"] || {}).niveau, v = (c["Voie-Vertical"] || {}).niveau;      // 9.01 : le niveau que l'app connaît déjà
        return b || v ? `Aujourd'hui (Progrès) : ${[b ? `bloc ${cotCourte(ctx.doc, ctx.data, "Bloc", b, { exact: true })}` : "", v ? `voie ${v}` : ""].filter(Boolean).join(" · ")}. Le niveau de départ ne sert qu'à l'assistant tant qu'il n'y a pas de niveau consolidé.` : "Ensuite, ton niveau consolidé (Progrès) prend le relais."; })()}</p></div>`, { resume: `bloc ${nivTxt("Bloc")} · voie ${nivTxt("Voie")}`, classe: "pf-sec" });
  const sem = pli("pf-semaine", true, "Semaine", () => h`<div class="pf-corps">
      <p class="petit">Les jours où tu peux grimper</p>${jours7("pfJour", p.jours || [], { k: "jours" })}
      <p class="petit">Voie avec un partenaire, ces jours-là</p>${jours7("pfJour", p.partenaire || [], { k: "partenaire" })}
      ${ligneF("Séance de salle", liste("duree", [45, 60, 75, 90, 105, 120, 150, 180].map(m => [String(m), m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}`]), String(p.duree || 90), { act: "pfListe", vide: null }))}</div>`,
    { resume: (p.jours || []).map(j => j.slice(0, 3).toLowerCase() + ".").join(" · ") || "à choisir", classe: "pf-sec" });
  const sal = pli("pf-salles", false, "Salles habituelles", () => h`<div class="pf-corps">${salles.length ? h`<div class="choix pf-salles">${salles.map(s => h`<button data-act="pfSalle" data-id="${s.id}" class="${(p.salles || []).includes(s.id) ? "choisi" : ""}">${s.nom}</button>`)}</div>`
      : h`<p class="petit">Pas encore de salle.</p>`}<button class="lien" data-act="pfVersSalles">Gérer les salles ›</button></div>`,
    { resume: salles.filter(s => (p.salles || []).includes(s.id)).map(s => s.nom).join(", ") || "—", classe: "pf-sec" });
  const pru = pli("pf-prudence", false, "Prudence", () => h`<div class="pf-corps">${choix("pfChoix", PRUDENCES, p.prudence || "debutant", { data: { k: "prudence" } })}
      <p class="petit aide-1">« Débutant prudent » : l'assistant monte plus doucement, avec plus de décharge.</p></div>`, { resume: (PRUDENCES.find(([k]) => k === p.prudence) || PRUDENCES[0])[1].toLowerCase(), classe: "pf-sec" });
  const coachCarte = !ctx.coach ? carteMonCoach(ctx) : "";              // 8.80 : un grimpeur envoie son journal à son coach
  return { html: h`<div class="profil">${coachCarte}${moi}${niv}${sem}${sal}${pru}</div>`, titre: h`<b>Profil</b>` };
}

export function rendre(ctx) { return ctx.state.vue === "profil" ? rendreProfil(ctx) : rendreAccueil(ctx); }
export const menuEcran = () => null;

const majProfil = (ctx, libelle, fn) => ctx.modifier(libelle, d => { d.profil = d.profil || profilVide(); fn(d.profil, d); });
const basculer = (l, j) => l.includes(j) ? l.filter(x => x !== j) : [...l, j];

export const actions = {
  accTexte: (ctx, d, el) => { etat(ctx)[el.dataset.champAcc] = el.value; },
  accChoix: (ctx, d) => { const A = etat(ctx); A[d.k] = d.k === "partenaireOui" ? d.valeur === "oui" : d.valeur; ctx.rendre(); },
  accListe: (ctx, d, el) => { etat(ctx)[d.champ] = el.value; },
  accJour: (ctx, d) => { const A = etat(ctx); A[d.k] = basculer(A[d.k] || [], d.j); ctx.rendre(); },
  accRien: () => {},
  accAussi: ctx => { const A = etat(ctx); A.grimpeAussi = !A.grimpeAussi; ctx.rendre(); },
  // 8.70 : un coach qui ne grimpe pas s'arrête après sa salle (pas de niveau ni de jours à lui)
  accSuivant: ctx => { const A = etat(ctx); if (A.role === "coach" && !A.grimpeAussi && A.etape >= 1) { actions.accFinir(ctx); return; } A.etape = Math.min(NB_ETAPES - 1, A.etape + 1); ctx.rendre(true); },
  accPasser: ctx => actions.accSuivant(ctx),
  accPrec: ctx => { const A = etat(ctx); A.etape = Math.max(0, A.etape - 1); ctx.rendre(true); },
  accPasserTout: ctx => { const A = etat(ctx); A.suite = "noter"; actions.accFinir(ctx); },
  accRestaurer: ctx => { ctx.modifier("premier lancement", d => { d.accueilFait = true; }, { annulable: false }); ctx.state.accueil = null; ctx.agir("copierOuExporter"); },
  accFinir: async ctx => {
    const A = etat(ctx), auj = ctx.aujourdhui(), idSalle = A.salleNom.trim() ? nouvelId("s") : null, coachSeul = A.role === "coach" && !A.grimpeAussi;
    ctx.modifier("premier lancement", d => {
      d.profil = profilVide({ ...(d.profil && d.profil.id ? { id: d.profil.id } : {}), prenom: coachSeul ? "" : A.prenom.trim(), debut: auj, niveaux: { Voie: A.nivVoie, Bloc: A.nivBloc }, jours: A.jours,
        partenaire: A.partenaireOui ? A.partenaire : [], prudence: A.prudence, salles: idSalle ? [idSalle] : [] });
      if (idSalle) {
        d.salles = d.salles || [];
        d.salles.push({ id: idSalle, nom: A.salleNom.trim(), type: A.typeSalle, couleurs: [], secteurs: [], voies: [],
          cotation: { Voie: { mode: "standard", liste: [] }, Bloc: { mode: A.typeSalle !== "Voie" && A.echelle === "propre" ? "liste" : "standard", liste: [] } } });
        const discs = A.typeSalle === "Bloc et voie" ? ["Bloc", "Voie"] : [A.typeSalle];
        d.reglages.salleParDefaut = { ...(d.reglages.salleParDefaut || {}), ...Object.fromEntries(discs.map(x => [x, idSalle])) }; d.reglages.salleDuJour = idSalle;
      }
      d.debutJournal = d.debutJournal || lundiDe(auj); d.accueilFait = true;
    }, { annulable: false });
    const suite = A.suite, echelle = idSalle && A.typeSalle !== "Voie" && A.echelle === "propre";
    if (A.role === "coach") await ctx.majAnnuaire(a => { a.role = "coach"; a.coach = A.prenom.trim(); a.grimpeAussi = A.grimpeAussi;
      const c = a.carnets.find(x => x.id === a.actif); c.moi = A.grimpeAussi; c.prenom = A.grimpeAussi ? A.prenom.trim() : ""; });
    ctx.state.accueil = null;
    if (coachSeul) { ctx.ouvrir("grimpeurs"); ctx.agir("grimpeurAjouterOuvrir"); if (echelle) ctx.agir("salleEditer", { id: idSalle }); return; }
    ctx.ouvrir("programme");
    if (suite === "bloc") ctx.agir("assistantOuvrir", {});
    else if (suite === "importer") ctx.agir("programmeImporterOuvrir");
    if (echelle) ctx.agir("salleEditer", { id: idSalle });                       // l'échelle propre de la salle, tout de suite
  },
  // Profil
  pfTexte: (ctx, d, el) => { majProfil(ctx, "profil", p => { p[d.k] = el.value; }); ctx.rendre(); },
  pfNiveau: (ctx, d, el) => { majProfil(ctx, "profil · niveau", p => { p.niveaux = { ...(p.niveaux || {}), [d.champ]: el.value }; }); ctx.rendre(); },
  pfListe: (ctx, d, el) => { majProfil(ctx, "profil", p => { p[d.champ] = +el.value || el.value; }); ctx.rendre(); },
  pfJour: (ctx, d) => { majProfil(ctx, "profil · jours", p => { p[d.k] = basculer(p[d.k] || [], d.j); }); ctx.rendre(); },
  pfSalle: (ctx, d) => { majProfil(ctx, "profil · salles", p => { p.salles = basculer(p.salles || [], d.id); }); ctx.rendre(); },
  pfChoix: (ctx, d) => { majProfil(ctx, "profil", p => { p[d.k] = d.valeur; }); ctx.rendre(); },
  pfVersSalles: ctx => ctx.ouvrir("salles"),
};
