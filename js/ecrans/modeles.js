// ecrans/modeles.js — 8.90 (N24, Q83, Q84) : les modèles de bloc. Un bloc construit devient un modèle (fiche du bloc) ;
// l'assistant le propose à l'étape 0 ; son objectif peut être relatif au niveau du grimpeur (« + n crans »).
// Les modèles sont rangés avec l'annuaire du téléphone (carnets.js) : ils valent pour tous les grimpeurs d'un coach, et la sauvegarde les contient.
import { h, si, choix, pli, ico } from "../html.js";
import { court } from "../dates.js";
import { nouvelId } from "../programme.js";
import { normaliser } from "../plan.js";

export const FENETRES = ["modeleEnr", "modeleEdit"];
const M = ctx => ctx.state.modal;
export const modelesDe = ctx => (ctx.annuaire && ctx.annuaire.modeles) || [];

// L'écart (en crans de l'échelle de l'app) entre l'objectif principal et le niveau de départ du plan
export function ecartDe(echelles, plan) {
  const o = plan.objectif || {}, L = (echelles || {})[o.disc] || [], a = L.indexOf(String(o.cot)), d = L.indexOf(String((plan.depart || {})[o.disc] || ""));
  return a < 0 ? null : d < 0 ? 1 : Math.max(0, a - d);
}
// Appliquer un objectif relatif : niveau de départ + écart ; les secondaires de la même discipline suivent du même nombre de crans
export function adapterObjectif(echelles, plan, ecart) {
  if (ecart == null) return plan;
  const o = plan.objectif || {}, L = (echelles || {})[o.disc] || [], d = L.indexOf(String((plan.depart || {})[o.disc] || "")), ancien = L.indexOf(String(o.cot));
  if (d < 0 || ancien < 0) return plan;
  const nouveau = Math.min(L.length - 1, d + ecart), delta = nouveau - ancien;
  const p = { ...plan, objectif: { ...o, cot: L[nouveau] } };
  p.secondaires = (plan.secondaires || []).map(s => s.niveau && L.includes(String(s.niveau)) ? { ...s, niveau: L[Math.max(0, Math.min(L.length - 1, L.indexOf(String(s.niveau)) + delta))] } : s);
  if (delta) { p.feux = null; p.feuxModifies = false; }                // les feux verts suivent le nouvel objectif
  return p;
}
const resume = m => { const p = m.plan, o = p.objectif || {}, n = (p.semaines || []).length, j = Object.values(p.jours || {}).filter(x => !["repos", "course", "prevention", "autre"].includes(x)).length;
  return [m.ecart != null ? `objectif : son niveau + ${m.ecart} cran${m.ecart > 1 ? "s" : ""}` : `objectif : ${o.disc || ""} ${o.cot || ""} pour tous`.trim(), `${j} séance${j > 1 ? "s" : ""} de grimpe`, `${n} sem.`].join(" · "); };
export const resumeModele = resume;

// --- Bibliothèque : les modèles enregistrés ---
export function sectionBiblio(ctx) {
  const L = modelesDe(ctx); if (!L.length) return "";
  return pli("biblio-modeles", false, `Modèles de bloc`, () => h`${L.map(m => h`<div class="ech-ligne"><span><b>${m.nom}</b><br><span class="petit">${resume(m)}${m.cree ? ` · ${court(m.cree)}` : ""}</span></span>
      <button class="petit-btn" data-act="modeleEditOuvrir" data-id="${m.id}" aria-label="Modifier le modèle">✎</button></div>`)}
    <p class="petit">Un modèle se crée depuis la fiche d'un bloc construit ; l'assistant « Construire un bloc » les propose.</p>`, { resume: String(L.length), classe: "carte biblio-modeles" });
}

export function fenetre(ctx) {
  const m = M(ctx);
  if (m.type === "modeleEnr") return h`<h2>Enregistrer comme modèle</h2><p class="petit">${m.blocNom} : objectif, secondaires, fil rouge, phases, séances types et feux verts.</p>
    <label class="champ">Nom du modèle</label><input type="text" data-champ="nom" value="${m.nom || ""}">
    ${si(m.ecart != null, () => h`<label class="champ">Objectif pour un autre grimpeur</label>${choix("modeleRelatif", [["oui", `Son niveau + ${m.ecart} cran${m.ecart > 1 ? "s" : ""}`], ["non", `${m.objectif} pour tous`]], m.relatif ? "oui" : "non")}
      <p class="petit">« + ${m.ecart} » : l'objectif part du niveau du grimpeur (cotations de sa salle) ; ajustable dans l'assistant.</p>`)}
    <div class="actions"><button data-act="mFermer">Annuler</button><button class="principal" data-act="modeleEnrOk">Enregistrer</button></div>`;
  if (m.type === "modeleEdit") return h`<h2>Modèle de bloc</h2><label class="champ">Nom</label><input type="text" data-champ="nom" value="${m.nom || ""}">
    <p class="petit">${m.resume}</p>
    <div class="actions"><button class="danger" data-act="modeleRetirer">Retirer</button><button data-act="mFermer">Annuler</button><button class="principal" data-act="modeleEditOk">Enregistrer</button></div>`;
  return "";
}

export const actions = {
  modeleEnregistrerOuvrir: (ctx, d) => { const b = (ctx.doc.blocs || []).find(x => x.id === d.id); if (!b || !b.plan) return;
    const p = normaliser(b.plan), e = ecartDe(ctx.data.echelles, p), o = p.objectif || {};
    ctx.ouvrirModal({ type: "modeleEnr", bloc: b.id, blocNom: `${b.nom}${b.titre ? " · " + b.titre : ""}`, nom: b.titre || `${o.disc || ""} ${o.cot || ""}`.trim() || b.nom, ecart: e, relatif: e != null, objectif: `${o.disc || ""} ${o.cot || ""}`.trim() }); },
  modeleRelatif: (ctx, d) => { M(ctx).relatif = d.valeur === "oui"; ctx.rendre(); },
  modeleEnrOk: async ctx => { const m = M(ctx), b = (ctx.doc.blocs || []).find(x => x.id === m.bloc), nom = (m.nom || "").trim(); if (!b || !nom) { ctx.toast("Donne un nom au modèle."); return; }
    const plan = normaliser(b.plan); for (const k of ["id", "debut", "remplace", "premiere", "consignes", "consignesDevers"]) delete plan[k]; plan.nom = ""; plan.modele = "";
    const modele = { id: nouvelId("m"), nom, cree: ctx.aujourdhui(), ecart: m.relatif ? m.ecart : null, plan };
    await ctx.majAnnuaire(a => { a.modeles = [...(a.modeles || []), modele]; }); ctx.fermerModal(); ctx.toast(`Modèle « ${nom} » enregistré : l'assistant le propose`); },
  modeleEditOuvrir: (ctx, d) => { const x = modelesDe(ctx).find(m => m.id === d.id); if (x) ctx.ouvrirModal({ type: "modeleEdit", id: x.id, nom: x.nom, resume: resume(x) }); },
  modeleEditOk: async ctx => { const m = M(ctx), nom = (m.nom || "").trim(); if (!nom) return; await ctx.majAnnuaire(a => { a.modeles = (a.modeles || []).map(x => x.id === m.id ? { ...x, nom } : x); }); ctx.fermerModal(); },
  modeleRetirer: async ctx => { const m = M(ctx); if (!confirm(`Retirer le modèle « ${m.nom} » ? Les blocs déjà construits avec lui ne changent pas.`)) return;
    await ctx.majAnnuaire(a => { a.modeles = (a.modeles || []).filter(x => x.id !== m.id); }); ctx.fermerModal(); },
};
