// ecrans/exercice.js — 8.90 (N22, Q81, Q82) : l'assistant « Nouvel exercice », pas à pas, pour tout le monde ; et l'enregistrement d'une fiche.
// Une fiche du coach va dans tous les carnets de ses grimpeurs (Q81) et part avec le fichier du coach (echange.js).
import { h, si, choix, liste, ico } from "../html.js";
import { nouvelId } from "../programme.js";
import { motsDe } from "../bibliotheque.js";
import { FAMILLES, NOMS_FAMILLES, sansAccent } from "./plus.js";

const NB = 6;
const TITRES = ["Comment s'appelle-t-il ?", "Pour qui, combien de temps ?", "À quoi ça sert, combien en faire ?", "Comment le faire ?", "Plus facile, plus difficile, prudence", "Récapitulatif"];
const etat = ctx => ctx.state.exercice || (ctx.state.exercice = { etape: 0, f: { nom: "", categorie: "", niveau: "Débutant", discipline: "Voie et bloc", duree: "", but: "", dose: "", reussite: "", comment: "", erreurs: "", facile: "", difficile: "", securite: "", ensuite: "" } });

// Fiches proches d'un nom (doublons) : mêmes mots significatifs, ou un nom contenu dans l'autre
export function fichesProches(nom, exercices) {
  const n = sansAccent(nom).trim(); if (n.length < 3) return [];
  const mots = s => new Set(sansAccent(s).split(/[^a-z0-9]+/).filter(m => m.length >= 4));
  const M = mots(n);
  return exercices.map(e => { const en = sansAccent(e.nom), E = mots(e.nom), communs = [...M].filter(m => E.has(m) || [...E].some(x => x.startsWith(m.slice(0, 5)) && m.length >= 5)).length;
    return { e, score: en === n ? 99 : en.includes(n) || n.includes(en) ? 10 : communs * 3 }; })
    .filter(x => x.score >= 3).sort((a, b) => b.score - a.score).slice(0, 3).map(x => x.e);
}

// Enregistrer une fiche (assistant ou fenêtre complète) ; en mode coach, dans tous les carnets
export async function sauverFiche(ctx, fiche, libelle) {
  const maj = d => { d.exos = (d.exos || []).filter(e => e.id !== fiche.id); d.exos.push(fiche); };
  ctx.modifier(libelle, maj);
  if (ctx.coach) for (const c of ctx.annuaire.carnets) if (c.id !== ctx.annuaire.actif) await ctx.modifierCarnet(c.id, libelle, maj);
}
export async function retirerFiche(ctx, id, libelle) {
  const maj = d => { d.exos = (d.exos || []).filter(e => e.id !== id); };
  ctx.modifier(libelle, maj);
  if (ctx.coach) for (const c of ctx.annuaire.carnets) if (c.id !== ctx.annuaire.actif) await ctx.modifierCarnet(c.id, libelle, maj);
}
export const ficheNettoyee = (m, id) => ({ id: id || nouvelId("x"), base: m.base || "", nom: (m.nom || "").trim(), categorie: m.categorie, niveau: m.niveau || "", discipline: m.discipline || "Voie et bloc",
  but: (m.but || "").trim(), dose: (m.dose || "").trim(), reussite: (m.reussite || "").trim(), comment: (m.comment || "").trim(), securite: (m.securite || "").trim(), erreurs: (m.erreurs || "").trim(),
  facile: (m.facile || "").trim(), difficile: (m.difficile || "").trim(), ensuite: m.ensuite || "", duree: +m.duree > 0 ? Math.min(180, Math.round(+m.duree)) : "" });

const champ = (F, k, label, ex, zone = false) => h`<label class="champ">${label}</label>${zone ? h`<textarea data-champ-ex="${k}" rows="${k === "comment" ? 5 : 3}" data-frappe="exChamp">${F[k] || ""}</textarea>` : h`<input type="text" data-champ-ex="${k}" data-frappe="exChamp" value="${F[k] || ""}">`}<p class="ax-ex">${ex}</p>`;
function categories(ctx) {
  const cats = [...new Set(ctx.data.exercices.map(e => e.categorie).filter(Boolean))], g = FAMILLES.map(([, l], i) => ({ groupe: NOMS_FAMILLES[i], options: l.filter(c => cats.includes(c)) })).filter(x => x.options.length);
  const autres = cats.filter(c => !FAMILLES.some(([, l]) => l.includes(c))); if (autres.length) g.push({ groupe: "Autres", options: autres }); return g;
}
export function rendre(ctx) {
  const A = etat(ctx), F = A.f, n = A.etape, ex = ctx.data.exercices;
  let corps;
  if (n === 0) { const proches = fichesProches(F.nom, ex);
    corps = h`${champ(F, "nom", "Nom", "Un nom court qui dit le geste, ex. « Pieds silencieux », « Bras tendus ».")}
      ${si(proches.length, () => h`<div class="ax-alerte"><b>${proches.length > 1 ? "Des fiches proches existent" : "Une fiche proche existe"} :</b>${proches.map(e => h` <button class="lien" data-act="exVoirFiche" data-nom="${e.nom}">${e.nom} ›</button>`)}<br><span class="petit">Ouvre-la pour voir si elle te suffit, ou continue.</span></div>`)}
      ${liste("categorie", categories(ctx), F.categorie, { act: "exListe", vide: "Catégorie…", label: "Catégorie" })}`; }
  else if (n === 1) corps = h`<label class="champ">Niveau</label>${choix("exChoix", ["Débutant", "Intermédiaire", "Avancé"], F.niveau, { data: { k: "niveau" } })}
      ${liste("discipline", [...new Set(["Voie et bloc", "Voie", "Bloc", ...ex.map(e => e.discipline)].filter(Boolean))], F.discipline, { act: "exListe", vide: null, label: "Discipline" })}
      <label class="champ">Durée de l'exercice entier (minutes)</label><input type="number" inputmode="numeric" min="0" max="180" data-champ-ex="duree" data-frappe="exChamp" value="${F.duree}"><p class="ax-ex">Sert à estimer la durée des séances, ex. 10.</p>`;
  else if (n === 2) corps = h`${champ(F, "but", "But", "Une phrase : ce que le grimpeur apprend ou renforce.", true)}${champ(F, "dose", "Dose", "Combien, quel repos, ex. « 3 × 2 voies faciles, 2 min de repos ».")}
      ${champ(F, "reussite", "Réussi quand", "À quoi on voit que c'est réussi : il aide à choisir « Réussi » puis « Maîtrisé ».")}`;
  else if (n === 3) corps = h`${champ(F, "comment", "Comment faire (une étape par ligne)", "La première ligne dit sur quoi : quel mur, quelle cotation (ex. « Sur une voie facile en dalle »).", true)}
      ${champ(F, "erreurs", "Erreurs fréquentes", "Deux ou trois, séparées par un point (ex. « Bras pliés. Regarder les mains. »).", true)}`;
  else if (n === 4) corps = h`${champ(F, "facile", "Plus facile", "Pour quelqu'un qui n'y arrive pas encore.")}${champ(F, "difficile", "Plus difficile", "Quand c'est maîtrisé.")}
      ${champ(F, "securite", "Sécurité", "Ce qui peut faire mal et comment l'éviter (facultatif).", true)}
      ${liste("ensuite", ex.map(e => e.nom).filter(x => x !== F.nom).sort((a, b) => a.localeCompare(b, "fr")), F.ensuite, { act: "exListe", vide: "Aucune", label: "Ensuite (fiche suivante)" })}`;
  else { const mots = motsDe(F, ex), manque = manquants(F);
    corps = h`<div class="ax-rec"><p><b>${F.nom || "Sans nom"}</b> · ${F.categorie || "sans catégorie"} · ${F.niveau} · ${F.discipline}${F.duree ? ` · ${F.duree} min` : ""}</p>
      ${[["But", F.but], ["Dose", F.dose], ["Réussi quand", F.reussite], ["Comment", F.comment], ["Erreurs", F.erreurs], ["Plus facile", F.facile], ["Plus difficile", F.difficile], ["Sécurité", F.securite], ["Ensuite", F.ensuite]]
        .filter(([, v]) => v).map(([k, v]) => h`<p><b>${k}.</b> ${String(v).split("\n")[0]}${String(v).includes("\n") ? " …" : ""}</p>`)}
      ${si(mots.length, () => h`<p class="petit">Mots du lexique trouvés : ${mots.map(([m]) => h`<span class="ax-mot">${m}</span>`)}</p>`)}
      ${si(ctx.coach, () => h`<p class="petit">Pour tous tes grimpeurs (${ctx.annuaire.carnets.map(c => c.prenom).filter(Boolean).join(", ")}) · part avec ton prochain envoi.</p>`)}
      ${si(manque.length, () => h`<p class="rouge-txt">À remplir : ${manque.join(", ")}.</p>`)}</div>`; }
  const bas = h`<div class="acc-bas">${n ? h`<button data-act="exPrec">‹ Retour</button>` : h`<button data-act="exQuitter">Annuler</button>`}${n < NB - 1 ? h`<button class="principal" data-act="exSuivant">Suivant</button>` : h`<button class="principal" data-act="exCreer">Créer la fiche</button>`}</div>`;
  return { titre: h`<b>Nouvel exercice</b>`, html: h`<div class="accueil exercice"><div class="acc-etapes" aria-label="Étape ${n + 1} sur ${NB}">${[...Array(NB)].map((_, i) => h`<i class="${i <= n ? "on" : ""}"></i>`)}</div>
    <p class="petit">${n + 1} sur ${NB} · ${TITRES[n]}</p>${corps}${bas}</div>` };
}
const manquants = F => [["nom", "le nom"], ["categorie", "la catégorie"], ["but", "le but"], ["dose", "la dose"], ["reussite", "« réussi quand »"]].filter(([k]) => !String(F[k] || "").trim()).map(([, l]) => l);
export const menuEcran = () => null;

export const actions = {
  exerciceOuvrir: ctx => { ctx.state.exercice = null; if (ctx.state.modal) ctx.state.modal = null; ctx.ouvrir("exercice"); },
  exChamp: (ctx, d, el) => { etat(ctx).f[el.dataset.champEx] = el.value; if (el.dataset.champEx === "nom") { const z = document.querySelector(".ax-alerte"), p = fichesProches(el.value, ctx.data.exercices);
      if (!!z !== !!p.length) { const pos = el.selectionStart; ctx.rendre(); const x = document.querySelector('[data-champ-ex="nom"]'); if (x) { x.focus(); try { x.setSelectionRange(pos, pos); } catch { /* rien */ } } } } },
  exListe: (ctx, d, el) => { etat(ctx).f[d.champ] = el.value; },
  exChoix: (ctx, d) => { etat(ctx).f[d.k] = d.valeur; ctx.rendre(); },
  exPrec: ctx => { const A = etat(ctx); A.etape = Math.max(0, A.etape - 1); ctx.rendre(true); },
  exSuivant: ctx => { const A = etat(ctx), F = A.f;
    if (A.etape === 0 && (!F.nom.trim() || !F.categorie)) { ctx.toast(!F.nom.trim() ? "Donne un nom à l'exercice" : "Choisis une catégorie"); return; }
    if (A.etape === 0 && ctx.data.exercices.some(e => e.nom.toLowerCase() === F.nom.trim().toLowerCase())) { ctx.toast(`« ${F.nom.trim()} » existe déjà dans la bibliothèque`); return; }
    A.etape = Math.min(NB - 1, A.etape + 1); ctx.rendre(true); },
  exQuitter: ctx => { ctx.state.exercice = null; ctx.agir("retour"); },
  exVoirFiche: (ctx, d) => { const k = ctx.data.exercices.findIndex(e => e.nom === d.nom); if (k >= 0) ctx.agir("ficheExo", { k }); },
  exCreer: async ctx => { const F = etat(ctx).f, manque = manquants(F); if (manque.length) { ctx.toast(`À remplir : ${manque.join(", ")}`); return; }
    const fiche = ficheNettoyee(F); await sauverFiche(ctx, fiche, `exercice « ${fiche.nom} » ajouté`);
    ctx.state.exercice = null; ctx.state.filtre.biblio = fiche.nom; ctx.ouvrir("biblio");
    ctx.toast(ctx.coach ? "Fiche ajoutée chez tous tes grimpeurs" : "Exercice ajouté à la bibliothèque", () => ctx.agir("annuler")); },
};
