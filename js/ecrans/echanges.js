// ecrans/echanges.js — 8.80 : envoyer et recevoir des fichiers entre grimpeur et coach (N18, N25, N27, N29 ; Q75 à Q78).
// « Recevoir un fichier » (Plus) reconnaît le type tout seul. « Envoyer à mon coach » (Profil), « Envoyer à Léa » (Mes grimpeurs),
// « Envoyer cette salle » (Options d'une salle), « Mot du coach… » (Options d'une séance, en mode coach).
import { h, si, ico } from "../html.js";
import { court } from "../dates.js";
import { documentVide } from "../store.js";
import { profilVide, verifierProgramme, debutDe } from "../profil.js";
import { nouvelId } from "../programme.js";
import { partager, lireFichier, verifierImport } from "../export.js";
import { construireEchange, construireSalle, genreFichier, fusionnerCarnet, recevoirSalle, salleDeMemeNom, nomEchange } from "../echange.js";
import { carnetDe, ajouterCarnet, nomAffiche } from "../carnets.js";
import { pastille } from "./coach.js";

export const FENETRES = ["echRecevoir", "echQui", "echApercu", "echSalle", "echMot", "echRefus"];
const M = ctx => ctx.state.modal;

// --- Qui envoie ---
async function moiCoach(ctx) { if (!ctx.annuaire.coachId) await ctx.majAnnuaire(a => { a.coachId = nouvelId("k"); }); return { role: "coach", id: ctx.annuaire.coachId, prenom: ctx.annuaire.coach || "" }; }
function assurerProfil(ctx, id) { const d = ctx.docCarnet(id); if (d.profil && d.profil.id) return Promise.resolve(d.profil);
  return ctx.modifierCarnet(id, "profil", x => { x.profil = profilVide({ ...(x.profil || {}) }); }).then(x => x.profil); }

// --- Fenêtres ---
const ligne = (a, b) => h`<div class="ech-ligne"><span>${a}</span><b>${b}</b></div>`;
function lignesStats(s, coach) {
  const L = [];
  if (s.programme) L.push(["Programme", "nouveau ou mis à jour"]);
  if (s.blocs) L.push(["Blocs construits", s.blocs]);
  if (s.objectif) L.push(["Grand objectif", "mis à jour"]);
  if (s.seances) L.push(["Séances ajoutées", s.seances]);
  L.push(["Passages ajoutés", s.passages]);
  if (s.deja) L.push(["Passages déjà là (pas comptés deux fois)", s.deja]);
  if (s.bilans) L.push(["Bilans complétés", s.bilans]);
  if (s.mesures) L.push(["Mesures", `${s.mesures} semaine${s.mesures > 1 ? "s" : ""}`]);
  if (s.plan) L.push([coach ? "Changements du plan faits par le coach" : "Changements du plan faits par le grimpeur", s.plan]);
  if (s.salles) L.push(["Salles", s.salles]);
  if (s.mots) L.push(["Mots du coach", s.mots]);
  if (s.exos) L.push(["Fiches d'exercice", s.exos]);
  return L;
}
export function fenetre(ctx) {
  const m = M(ctx), A = ctx.annuaire;
  if (m.type === "echRecevoir") return h`<h2>Recevoir un fichier</h2><p class="petit">De ton coach, d'un grimpeur, une salle, un programme ou une sauvegarde : l'app reconnaît le fichier.</p>
    <label class="gros contour fichier">${ico("recevoir")} Choisir le fichier…<input type="file" accept=".json,.txt,application/json,text/plain" data-act="echFichier"></label>
    ${si(m.erreur, h`<p class="rouge-txt">${m.erreur}</p>`)}<div class="actions"><button data-act="mFermer">Fermer</button></div>`;
  if (m.type === "echRefus") return h`<h2>${m.titre}</h2><p>${m.texte}</p><div class="actions"><button data-act="mFermer">OK</button></div>`;
  if (m.type === "echQui") { const f = m.fichier, journal = f.type === "journal";
    return h`<h2>${journal ? `Fichier de ${f.de.prenom || "?"}` : `Fichier de ton coach${f.de.prenom ? ` · ${f.de.prenom}` : ""}`}</h2>
      <p class="petit">${journal ? "Journal" : `Pour ${f.pour && f.pour.prenom || "?"}`} · envoyé le ${court(f.envoyeLe.slice(0, 10))} à ${f.envoyeLe.slice(11, 16)}</p>
      <p class="ech-q">${journal ? "C'est…" : "C'est pour…"}</p><div class="gr-liste">${A.carnets.map(c => h`<button class="gr-case" data-act="echQuiChoisir" data-id="${c.id}">${pastille(c, 30)}<b>${nomAffiche(A, c)}</b>${si(m.suggere === c.id, h`<span class="gr-coche">✓</span>`)}</button>`)}
      ${si(journal, h`<button class="gr-case" data-act="echQuiNouveau"><span class="gr-pt ech-plus" style="--t:30px">+</span><b>Nouveau grimpeur</b></button>`)}</div>
      <p class="petit">Demandé une seule fois : ensuite, ces fichiers vont directement dans le bon carnet.</p><div class="actions"><button data-act="mFermer">Annuler</button></div>`; }
  if (m.type === "echApercu") { const f = m.fichier, c = carnetDe(A, m.cible), journal = f.type === "journal";
    return h`<h2>${journal ? `Recevoir le journal de ${f.de.prenom || "?"}` : `Fichier de ton coach${f.de.prenom ? ` · ${f.de.prenom}` : ""}`}</h2>
      <p class="petit">Dans le carnet de ${c ? c.prenom || "ce grimpeur" : "?"} · rien n'est effacé</p><div class="ech-lignes">${lignesStats(m.stats, !journal).map(([a, b]) => ligne(a, b))}</div>
      <p class="petit">${journal ? "Un bilan rempli des deux côtés : chacun garde le sien." : "Ton journal est gardé ; tes changements du plan aussi. Un bloc construit par ton coach remplace ta version de ce bloc."} Tu pourras annuler la réception.</p>
      <div class="actions"><button data-act="mFermer">Annuler</button><button class="principal" data-act="echRecevoirOk">Recevoir</button></div>`; }
  if (m.type === "echSalle") { const s = m.salle, meme = m.meme;
    return h`<h2>Salle reçue · ${s.nom}</h2><p class="petit">${(s.voies || []).length} ${s.type === "Voie" ? "voies" : "blocs"} · ${(s.secteurs || []).length} secteurs${m.de && m.de.prenom ? ` · envoyée par ${m.de.prenom}` : ""}</p>
      ${meme ? h`<p class="ech-q">Tu as déjà « ${meme.nom} ». C'est la même salle ?</p><div class="choix"><button class="${m.dans ? "choisi" : ""}" data-act="echSalleMeme" data-v="oui">Oui, la compléter</button><button class="${m.dans ? "" : "choisi"}" data-act="echSalleMeme" data-v="non">Non, une autre salle</button></div>
        <p class="petit">« Oui » : les secteurs et les ${s.type === "Voie" ? "voies" : "blocs"} qui manquent sont ajoutés ; les tiens (et tes ✓) restent.</p>`
      : h`<p class="petit">${(ctx.doc.salles || []).some(x => x.id === s.id) ? "Tu l'as déjà : ce qui manque est ajouté, le reste ne bouge pas." : "Nouvelle salle pour ce carnet."}</p>`}
      <div class="actions"><button data-act="mFermer">Annuler</button><button class="principal" data-act="echSalleOk">Recevoir</button></div>`; }
  if (m.type === "echMot") return h`<h2>Mot du coach</h2><p class="petit">Sur la séance de ${(ctx.doc.profil && ctx.doc.profil.prenom) || "ce grimpeur"} du ${court(m.date)} · il le lira dans cette séance après ton prochain envoi.</p>
    <textarea data-champ="texte" rows="5" class="ech-mot" placeholder="Ce qui a bien marché, ce qu'il faut viser la prochaine fois…">${m.texte || ""}</textarea>
    <div class="actions">${si(m.existe, h`<button class="danger" data-act="echMotRetirer">Retirer</button>`)}<button data-act="mFermer">Annuler</button><button class="principal" data-act="echMotOk">Enregistrer</button></div>`;
  return "";
}

// --- Le mot du coach en tête d'une séance (N27) ---
export const motCoach = sa => sa && sa.motCoach && sa.motCoach.texte ? h`<div class="mot-coach"><p class="mc-tete"><b>Mot du coach${sa.motCoach.de ? ` · ${sa.motCoach.de}` : ""}</b>${sa.motCoach.date ? h` <span class="petit">· ${court(sa.motCoach.date)}</span>` : ""}</p><p class="mc-txt">${sa.motCoach.texte}</p></div>` : "";

// --- Le profil : « Mon coach » (grimpeur) ---
export function carteMonCoach(ctx) {
  const d = ctx.doc, c = d.coach, e = d.echanges || {};
  return h`<section class="carte mon-coach"><p class="mc-titre"><b>Mon coach${c && c.prenom ? ` · ${c.prenom}` : ""}</b></p>
    <p class="petit">${[e.envoye ? `Dernier envoi : ${court(e.envoye)}` : "Pas encore d'envoi", e.recu ? `reçu${c && c.prenom ? ` de ${c.prenom}` : ""} : ${court(e.recu)}` : ""].filter(Boolean).join(" · ")}</p>
    <div class="mc-btns"><button class="principal" data-act="envoyerCoach">${ico("envoyer")} Envoyer à mon coach</button><button class="contour" data-act="recevoirOuvrir">${ico("recevoir")} Recevoir</button></div>
    <p class="petit">Ton journal (séances, passages, bilans, mesures) et ton plan. Pas de date de naissance, pas de mail : seulement ton prénom.</p></section>`;
}

// Préparer l'aperçu d'une réception dans un carnet
function apercu(ctx, fichier, cible) {
  const doc = ctx.docCarnet(cible), opts = { programmeDe: d => ctx.programmeDe(d), debutDe: d => debutDe(d, ctx.aujourdhui()), coach: fichier.type === "coach", aujourdhui: ctx.aujourdhui() };
  const r = fusionnerCarnet(doc, fichier, opts);
  ctx.ouvrirModal({ type: "echApercu", fichier, cible, stats: r.stats });
}

export const actions = {
  recevoirOuvrir: ctx => ctx.ouvrirModal({ type: "echRecevoir", erreur: "" }),
  echFichier: async (ctx, d, el) => {
    const f = el.files && el.files[0]; if (!f) return; let obj = null, genre = "";
    try { obj = await lireFichier(f); genre = genreFichier(obj); } catch (e) { M(ctx).erreur = e.message; el.value = ""; ctx.rendre(); return; }
    el.value = ""; const A = ctx.annuaire;
    if (genre === "sauvegarde") { try { ctx.ouvrirModal({ type: "import", ...verifierImport(obj, ctx.data), source: "fichier" }); } catch (e) { M(ctx).erreur = e.message; ctx.rendre(); } return; }
    if (genre === "programme") { try { ctx.ouvrirModal({ type: "importProgramme", prog: verifierProgramme(obj), erreur: "" }); } catch (e) { M(ctx).erreur = e.message; ctx.rendre(); } return; }
    if (genre === "salle") { const meme = (ctx.doc.salles || []).some(s => s.id === obj.salle.id) ? null : salleDeMemeNom(ctx.doc.salles, obj.salle);
      ctx.ouvrirModal({ type: "echSalle", salle: obj.salle, de: obj.de, meme, dans: meme ? meme.id : null }); return; }
    if (genre === "journal") {
      if (!ctx.coach) { ctx.ouvrirModal({ type: "echRefus", titre: `Journal de ${obj.de.prenom || "?"}`, texte: "C'est un journal envoyé à son coach. Pour le recevoir, passe en mode coach (Réglages › Mode coach)." }); return; }
      const c = A.carnets.find(x => x.lien === obj.de.id) || A.carnets.find(x => ((ctx.docCarnet(x.id) || {}).profil || {}).id === obj.de.id);
      if (c) { apercu(ctx, obj, c.id); return; }
      const parNom = A.carnets.find(x => (x.prenom || "").toLowerCase() === (obj.de.prenom || "").toLowerCase());
      ctx.ouvrirModal({ type: "echQui", fichier: obj, suggere: parNom ? parNom.id : "" }); return; }
    // Fichier du coach : pour le carnet dont le profil est celui du destinataire ; sinon, on demande
    const c = A.carnets.find(x => ((ctx.docCarnet(x.id) || {}).profil || {}).id === (obj.pour || {}).id);
    if (c) { apercu(ctx, obj, c.id); return; }
    ctx.ouvrirModal({ type: "echQui", fichier: obj, suggere: A.carnets.length === 1 ? A.carnets[0].id : "" });
  },
  echQuiChoisir: (ctx, d) => apercu(ctx, M(ctx).fichier, d.id),
  echQuiNouveau: async ctx => { const f = M(ctx).fichier, { annuaire, carnet } = ajouterCarnet(ctx.annuaire, f.de.prenom || "");
    const doc = { ...documentVide(), profil: profilVide({ ...(f.carnet.profil || {}), id: f.de.id }), accueilFait: true };
    await ctx.creerCarnet(carnet, doc); await ctx.majAnnuaire(() => annuaire); apercu(ctx, f, carnet.id); },
  echRecevoirOk: async ctx => {
    const m = M(ctx), f = m.fichier;
    if (m.cible !== ctx.annuaire.actif) await ctx.changerCarnet(m.cible, { vue: ctx.state.vue === "seance" ? "programme" : ctx.state.vue });
    const opts = { programmeDe: d => ctx.programmeDe(d), debutDe: d => debutDe(d, ctx.aujourdhui()), coach: f.type === "coach", aujourdhui: ctx.aujourdhui() };
    const r = fusionnerCarnet(ctx.doc, f, opts);
    if (f.type === "coach") r.doc.coach = { id: f.de.id, prenom: f.de.prenom || "" };
    ctx.store.remplacer(r.doc);                                                   // garde une copie : « Annuler la réception »
    if (f.type === "journal") await ctx.majAnnuaire(a => { const c = a.carnets.find(x => x.id === m.cible); if (c) c.lien = f.de.id; });
    ctx.state.modal = null; ctx.rendre();
    ctx.toast(`Reçu : ${r.stats.passages} passage${r.stats.passages > 1 ? "s" : ""} ajouté${r.stats.passages > 1 ? "s" : ""}`, null, { label: "Annuler la réception", action: () => ctx.agir("annulerRestauration", { sansQuestion: true }) });
  },
  echSalleMeme: (ctx, d) => { const m = M(ctx); m.dans = d.v === "oui" ? m.meme.id : null; ctx.rendre(); },
  echSalleOk: ctx => { const m = M(ctx), r = recevoirSalle(ctx.doc, m.salle, { dans: m.dans });
    ctx.modifier("salle reçue", d => { d.salles = r.doc.salles; }); ctx.state.modal = null;
    ctx.toast(r.nouvelle ? `Salle « ${m.salle.nom} » ajoutée` : `Salle complétée : ${r.ajouts} ajout${r.ajouts > 1 ? "s" : ""}`, () => ctx.store.annuler()); ctx.ouvrir("salles"); },
  // Envoyer
  envoyerCoach: async ctx => { const p = await assurerProfil(ctx, ctx.annuaire.actif), auj = ctx.aujourdhui();
    const f = construireEchange(ctx.doc, ctx.programme, { type: "journal", de: { role: "grimpeur", id: p.id, prenom: p.prenom || "" }, pour: { id: (ctx.doc.coach || {}).id || "", prenom: (ctx.doc.coach || {}).prenom || "" } });
    if (await partager(f, nomEchange("journal", p.prenom, auj))) { ctx.modifier("envoi au coach", d => { d.echanges = { ...(d.echanges || {}), envoye: auj }; }, { annulable: false }); ctx.toast("Journal envoyé"); } ctx.rendre(); },
  envoyerGrimpeur: async (ctx, d) => { const de = await moiCoach(ctx), p = await assurerProfil(ctx, d.id), doc = ctx.docCarnet(d.id), auj = ctx.aujourdhui();
    const f = construireEchange(doc, ctx.programmeDe(doc), { type: "coach", de, pour: { id: p.id, prenom: p.prenom || "" } });
    if (await partager(f, nomEchange("coach", p.prenom, auj))) { await ctx.modifierCarnet(d.id, "envoi au grimpeur", x => { x.echanges = { ...(x.echanges || {}), envoye: auj }; }); ctx.toast(`Envoyé à ${p.prenom || "ton grimpeur"}`); } ctx.rendre(); },
  salleEnvoyer: async ctx => { const s = (ctx.doc.salles || []).find(x => x.id === ctx.state.salleId); if (!s) return; ctx.fermerModal();
    const de = ctx.coach ? await moiCoach(ctx) : { role: "grimpeur", id: (ctx.doc.profil || {}).id || "", prenom: (ctx.doc.profil || {}).prenom || "" };
    const salle = JSON.parse(JSON.stringify(s)); (salle.voies || []).forEach(v => { delete v.etoile; });          // les ★ sont à toi
    if (await partager(construireSalle(salle, de), `Grimpe-salle-${(s.nom || "salle").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-")}.json`)) ctx.toast("Salle envoyée"); },
  // Mot du coach (N27)
  motCoachOuvrir: ctx => { const id = ctx.state.modal && ctx.state.modal.seanceId || ctx.state.seanceId, s = ctx.seance(id), sa = ctx.saisie(id);
    ctx.ouvrirModal({ type: "echMot", seanceId: id, date: (sa.dateReelle || (s && s.date) || ctx.aujourdhui()), texte: (sa.motCoach && sa.motCoach.texte) || "", existe: !!(sa.motCoach && sa.motCoach.texte) }); },
  echMotOk: ctx => { const m = M(ctx), t = (m.texte || "").trim(); if (!t) { ctx.toast("Écris ton mot."); return; }
    ctx.modifierSeance(m.seanceId, "mot du coach", sa => { sa.motCoach = { texte: t, date: ctx.aujourdhui(), de: ctx.annuaire.coach || "" }; }); ctx.fermerModal(); ctx.toast("Mot enregistré : il partira au prochain envoi"); },
  echMotRetirer: ctx => { const m = M(ctx); ctx.modifierSeance(m.seanceId, "mot retiré", sa => { delete sa.motCoach; }); ctx.fermerModal(); },
};
