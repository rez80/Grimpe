// ecrans/coach.js — 8.70 : mode coach (N17, Q63, Q72, Q74), « Mes grimpeurs » (N26), changer de grimpeur, séance de groupe (Q65, Q73, N30).
// Chaque grimpeur a son carnet (carnets.js) ; ctx.docCarnet(id) donne son document, ctx.modifierCarnet(id, …) l'enregistre.
import { h, si, choix, liste, ico, ecranVide } from "../html.js";
import { court, lundiDe } from "../dates.js";
import { documentVide } from "../store.js";
import { profilVide } from "../profil.js";
import { initiale, nomAffiche, carnetDe, carnetActif, ajouterCarnet, carnetVierge, preparerSeanceGroupe, finirSeanceGroupe, nbPassages, resumeCarnet } from "../carnets.js";
import { jalonsGrand, jalonEnCours, avancementJalon, cotCourte } from "../objectif.js";

const heure = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
export const pastille = (c, taille = 30) => h`<span class="gr-pt" style="background:${c.couleur};--t:${taille}px" aria-hidden="true">${initiale(c.prenom)}</span>`;
const groupeDe = ctx => ctx.annuaire.groupe;
// La séance ouverte est-elle celle du groupe pour le grimpeur ouvert ?
export const enGroupe = ctx => { const g = groupeDe(ctx); return !!(g && ctx.state.vue === "seance" && g.seances[ctx.annuaire.actif] && g.seances[ctx.annuaire.actif] === ctx.state.seanceId); };

// --- En tête des écrans du coach : « Grimpeur : Léa · changer ▾ » ; en groupe, le bandeau « Tu notes pour Léa » et les puces des présents ---
export function enTete(ctx) {
  const A = ctx.annuaire, c = carnetActif(A);
  if (enGroupe(ctx)) {
    const g = groupeDe(ctx), pres = g.presents.map(id => carnetDe(A, id)).filter(Boolean);
    const n = id => { const d = ctx.docCarnet(id); return d ? nbPassages(d, g.seances[id]) : 0; }, total = pres.reduce((t, x) => t + n(x.id), 0);
    return h`<div class="gr-bandeau" style="--gc:${c.couleur}">${pastille(c, 46)}<div class="gr-pour"><span>Tu notes pour</span><b>${c.prenom || "?"}</b></div>
        <span class="gr-compte">${n(c.id)} passage${n(c.id) > 1 ? "s" : ""}<br><span class="petit">sur ${total}</span></span></div>
      <div class="gr-puces" role="group" aria-label="Grimpeurs présents">${pres.map(x => h`<button class="gr-puce ${x.id === c.id ? "on" : ""}" style="--gc:${x.couleur}" data-act="groupePuce" data-id="${x.id}" aria-pressed="${x.id === c.id}">${pastille(x, 26)}${x.prenom || "?"} <span class="petit">· ${n(x.id)}</span></button>`)}</div>`;
  }
  return h`<button class="gr-sel" style="--gc:${c.couleur}" data-act="choixCarnetOuvrir">${pastille(c, 30)}<span>Grimpeur : <b>${nomAffiche(A, c)}</b></span><span class="gr-changer">changer ▾</span></button>`;
}

// --- En groupe, sous la séance : tous les passages du groupe, avec le grimpeur ; ✎ les donne à un autre ---
export function passagesGroupe(ctx) {
  const A = ctx.annuaire, g = groupeDe(ctx), lignes = [];
  for (const id of g.presents) { const c = carnetDe(A, id), d = ctx.docCarnet(id); if (!c || !d) continue;
    ((d.seances[g.seances[id]] || {}).tentatives || []).forEach((t, i) => lignes.push({ c, t, i })); }
  lignes.sort((a, b) => (b.t.t || 0) - (a.t.t || 0));
  const res = t => t.res === "ok" ? h`<span class="gr-ok">✓</span>` : t.res === "sec" ? h`<span class="gr-sec">sec</span>` : h`<span class="gr-ko">✗</span>`;
  const cot = (d, t) => t.cotSalle ? `${t.cotSalle}` : cotCourte(d, ctx.data, t.disc || g.activite, t.cot || "", { exact: true }) || t.cot || "?";
  return h`<section class="carte gr-passages"><h3>Passages du groupe · ${lignes.length}</h3>
    ${lignes.length ? lignes.slice(0, 40).map(({ c, t, i }) => h`<div class="gr-ligne">${pastille(c, 28)}<span class="gr-l-txt"><b>${cot(ctx.docCarnet(c.id), t)}</b> ${res(t)} <span class="petit">· ${c.prenom}</span></span><span class="petit">${t.t ? heure(t.t) : ""}</span>
        <button class="gr-donner" data-act="passageDonnerOuvrir" data-id="${c.id}" data-i="${i}" aria-label="Donner ce passage à un autre grimpeur">✎</button></div>`)
      : h`<p class="petit">Aucun passage pour l'instant.</p>`}
    <p class="petit aide-1">✎ : donner le passage à un autre grimpeur (pour le corriger, ouvre le grimpeur).</p></section>`;
}

// --- Mes grimpeurs (N26) ---
function etatJalon(ctx, doc) {
  const auj = ctx.aujourdhui(), data = ctx.dataDe(doc), L = jalonsGrand(doc, data.dateDebut, auj), j = jalonEnCours(L, auj);
  if (!j) return null;
  const a = avancementJalon(j, { programme: ctx.programmeDe(doc), doc, aujourdhui: auj, dateDebut: data.dateDebut });
  return { n: j.n, etat: a ? a.etat : "" };
}
export function rendre(ctx) {
  const A = ctx.annuaire, auj = ctx.aujourdhui(), g = A.groupe;
  const cartes = A.carnets.map(c => { const d = ctx.docCarnet(c.id); if (!d) return "";
    const r = resumeCarnet(d, ctx.programmeDe(d), auj), j = etatJalon(ctx, d);
    const der = r.derniere ? `${court(r.derniere.date)} · ${r.derniere.activite} · ${r.derniere.passages} passage${r.derniere.passages > 1 ? "s" : ""}` : "pas encore de séance";
    const cl = !j ? "" : j.etat === "en retard" ? "retard" : j.etat === "atteint" || j.etat === "dans les temps" ? "ok" : "";
    return h`<div class="gr-bloc" style="--gc:${c.couleur}"><button class="gr-carte ${c.id === A.actif ? "actif" : ""}" style="--gc:${c.couleur}" data-act="grimpeurOuvrir" data-id="${c.id}">${pastille(c, 40)}
      <span class="gr-c-txt"><b>${nomAffiche(A, c)}</b><span class="petit">Dernière séance : ${der}</span>
      ${j ? (j.etat ? h`<span class="gr-etat ${cl}">Jalon ${j.n} : ${j.etat}</span>` : h`<span class="petit">Jalon ${j.n}</span>`) : h`<span class="petit">Pas de grand objectif</span>`}
      ${si(r.douleur, () => h`<span class="gr-dou">▲ Douleur ${r.douleur.niveau}${r.douleur.zone ? ` · ${r.douleur.zone.toLowerCase()}` : ""}, ${court(r.douleur.date)}</span>`)}
      <span class="petit">Fichiers : reçu ${(d.echanges || {}).recu ? court(d.echanges.recu) : "—"} · envoyé ${(d.echanges || {}).envoye ? court(d.echanges.envoye) : "—"}</span></span><span class="gr-fl" aria-hidden="true">›</span></button>
      ${si(!c.moi, () => h`<button class="contour gr-envoyer" style="--gc:${c.couleur}" data-act="envoyerGrimpeur" data-id="${c.id}">${ico("envoyer")} Envoyer à ${c.prenom || "ce grimpeur"}</button>`)}</div>`; });
  const enCours = g ? h`<button class="carte gr-reprendre" data-act="groupeReprendre">${ico("play")} Séance de groupe en cours · ${g.presents.length} grimpeurs › </button>` : "";
  const vide = A.carnets.length === 1 && carnetVierge(ctx.doc);
  return { titre: h`<b>Mes grimpeurs</b>`, html: h`<div class="grimpeurs">${enCours}
    ${vide ? ecranVide("personne", "Ajoute ton premier grimpeur : son prénom suffit, le reste se règle dans son profil.", h`<button class="principal" data-act="grimpeurAjouterOuvrir">+ Grimpeur</button>`)
      : h`<p class="petit">${A.carnets.length} grimpeur${A.carnets.length > 1 ? "s" : ""} · un appui ouvre son carnet</p>${cartes}
      <div class="gr-btns"><button class="contour" data-act="grimpeurAjouterOuvrir">+ Grimpeur</button><button class="principal" data-act="groupeOuvrir" ${A.carnets.length < 2 || g ? "disabled" : ""}>${ico("play")} Séance de groupe</button></div>`}
    <p class="petit centre">Tout reste sur ce téléphone. Les fichiers de tes grimpeurs : Plus › Recevoir un fichier.</p></div>` };
}
export const menuEcran = ctx => ({ titre: "Mes grimpeurs", items: [{ label: "+ Grimpeur", act: "grimpeurAjouterOuvrir" }, ...(ctx.annuaire.carnets.length > 1 && !ctx.annuaire.groupe ? [{ label: "Séance de groupe…", act: "groupeOuvrir" }] : [])] });

// --- Fenêtres ---
export function fenetre(ctx) {
  const M = ctx.state.modal, A = ctx.annuaire;
  if (M.type === "coachChoix") return h`<h2>Noter pour…</h2><div class="gr-liste">${A.carnets.map(c => h`<button class="gr-case" data-act="carnetChoisir" data-id="${c.id}">${pastille(c, 32)}<b>${nomAffiche(A, c)}</b>${si(c.id === A.actif, h`<span class="gr-coche">✓</span>`)}</button>`)}</div>
    <button class="lien" data-act="grimpeursVoir">Mes grimpeurs › (tableau de bord)</button><div class="actions"><button data-act="mFermer">Fermer</button></div>`;
  if (M.type === "coachAjout") return h`<h2>Nouveau grimpeur</h2><label class="champ">Prénom</label><input type="text" data-champ="prenom" value="${M.prenom || ""}" placeholder="Prénom" autocomplete="off">
    <p class="petit">Ses salles : celles de ce carnet, recopiées. Son niveau, ses jours et son programme se règlent ensuite dans son profil.</p>
    <div class="actions"><button data-act="mFermer">Annuler</button><button class="principal" data-act="grimpeurAjouterOk">Ajouter</button></div>`;
  if (M.type === "coachGroupe") {
    const salles = sallesConnues(ctx), salle = M.salle || (salles[0] && salles[0].id) || "";
    return h`<h2>Séance de groupe</h2><p class="petit">Coche les grimpeurs présents. Chaque passage ira dans le carnet du grimpeur choisi.</p>
      <div class="gr-liste">${A.carnets.map(c => { const on = M.presents.includes(c.id); return h`<button class="gr-case" data-act="groupePresent" data-id="${c.id}" aria-pressed="${on}"><span class="gr-cc ${on ? "on" : ""}">${on ? "✓" : ""}</span>${pastille(c, 30)}<b>${nomAffiche(A, c)}</b></button>`; })}</div>
      <label class="champ">Activité</label>${choix("groupeChoix", [["Bloc", "Bloc"], ["Voie", "Voie"]], M.activite, { data: { k: "activite" } })}
      ${salles.length ? liste("salle", salles.map(s => [s.id, s.nom]), salle, { act: "groupeSalle", vide: null, label: "Salle" }) : h`<p class="petit">Pas encore de salle : la séance se notera sans salle.</p>`}
      <div class="actions"><button data-act="mFermer">Annuler</button><button class="principal" data-act="groupeCommencer" ${M.presents.length < 1 ? "disabled" : ""}>${ico("play")} Commencer (${M.presents.length})</button></div>`;
  }
  if (M.type === "coachDonner") { const g = A.groupe, de = carnetDe(A, M.de);
    return h`<h2>Donner ce passage à…</h2><p class="petit">Noté pour ${de ? de.prenom : "?"} ; il ira dans la séance du groupe de l'autre grimpeur.</p>
      <div class="gr-liste">${g.presents.filter(id => id !== M.de).map(id => carnetDe(A, id)).filter(Boolean).map(c => h`<button class="gr-case" data-act="passageDonnerOk" data-id="${c.id}">${pastille(c, 30)}<b>${c.prenom}</b></button>`)}</div>
      <div class="actions"><button data-act="mFermer">Annuler</button></div>`; }
  return "";
}
export const FENETRES = ["coachChoix", "coachAjout", "coachGroupe", "coachDonner"];

// Les salles de tous les carnets (par identifiant), celles du carnet ouvert d'abord
function sallesConnues(ctx) {
  const vu = new Map(), ids = [ctx.annuaire.actif, ...ctx.annuaire.carnets.map(c => c.id).filter(id => id !== ctx.annuaire.actif)];
  for (const id of ids) for (const s of (ctx.docCarnet(id) || {}).salles || []) if (!vu.has(s.id)) vu.set(s.id, s);
  return [...vu.values()];
}

const M = ctx => ctx.state.modal;
export const actions = {
  grimpeursVoir: ctx => ctx.ouvrir("grimpeurs"),
  choixCarnetOuvrir: ctx => ctx.ouvrirModal({ type: "coachChoix" }),
  carnetChoisir: async (ctx, d) => { const vue = ["seance", "editeur", "assistant"].includes(ctx.state.vue) ? "programme" : ctx.state.vue;
    if (d.id === ctx.annuaire.actif) { ctx.fermerModal(); return; } await ctx.changerCarnet(d.id, { vue }); },
  grimpeurOuvrir: async (ctx, d) => { if (d.id === ctx.annuaire.actif) ctx.ouvrir("programme"); else await ctx.changerCarnet(d.id, { vue: "programme" }); },
  grimpeurAjouterOuvrir: ctx => ctx.ouvrirModal({ type: "coachAjout", prenom: "" }),
  grimpeurAjouterOk: async ctx => {
    const prenom = (M(ctx).prenom || "").trim(); if (!prenom) { ctx.toast("Écris son prénom."); return; }
    const A = ctx.annuaire;
    // Un coach qui ne grimpe pas : son premier grimpeur prend le carnet vierge du premier lancement (avec la salle déjà saisie)
    if (A.carnets.length === 1 && !A.carnets[0].moi && carnetVierge(ctx.doc)) {
      ctx.modifier("grimpeur", d => { d.profil = d.profil || profilVide({ debut: ctx.aujourdhui() }); d.profil.prenom = prenom; d.accueilFait = true; }, { annulable: false });
      await ctx.majAnnuaire(a => { a.carnets[0].prenom = prenom; });
    } else {
      const { annuaire, carnet } = ajouterCarnet(A, prenom), auj = ctx.aujourdhui(), src = ctx.doc;
      const doc = { ...documentVide(), profil: profilVide({ prenom, debut: auj, salles: (src.salles || []).map(s => s.id) }), salles: JSON.parse(JSON.stringify(src.salles || [])),
        accueilFait: true, debutJournal: lundiDe(auj) };
      doc.reglages = { ...doc.reglages, salleParDefaut: { ...(src.reglages.salleParDefaut || {}) } };
      await ctx.creerCarnet(carnet, doc); await ctx.majAnnuaire(() => annuaire);
    }
    ctx.state.modal = null; ctx.toast(`${prenom} ajouté`); ctx.ouvrir("grimpeurs");
  },
  groupeOuvrir: ctx => ctx.ouvrirModal({ type: "coachGroupe", presents: ctx.annuaire.carnets.filter(c => !c.moi).map(c => c.id), activite: "Bloc", salle: "" }),
  groupePresent: (ctx, d) => { const m = M(ctx); m.presents = m.presents.includes(d.id) ? m.presents.filter(x => x !== d.id) : [...m.presents, d.id]; ctx.rendre(); },
  groupeChoix: (ctx, d) => { M(ctx)[d.k] = d.valeur; ctx.rendre(); },
  groupeSalle: (ctx, d, el) => { M(ctx).salle = el.value; },
  groupeCommencer: async ctx => {
    const m = M(ctx), A = ctx.annuaire, salles = sallesConnues(ctx), salle = salles.find(s => s.id === (m.salle || (salles[0] && salles[0].id))) || null;
    const presents = A.carnets.map(c => c.id).filter(id => m.presents.includes(id)), date = ctx.aujourdhui(), quand = Date.now(), seances = {};
    for (const id of presents) await ctx.modifierCarnet(id, "séance de groupe", doc => {
      const data = ctx.dataDe(doc); seances[id] = preparerSeanceGroupe(doc, ctx.programmeDe(doc), { date, activite: m.activite, salle, debut: data.dateDebut, quand }); });
    await ctx.majAnnuaire(a => { a.groupe = { date, activite: m.activite, salle: salle ? salle.id : "", presents, seances }; });
    ctx.state.modal = null;
    const premier = presents.includes(A.actif) ? A.actif : presents[0];
    if (premier === ctx.annuaire.actif) ctx.ouvrir("seance", { seanceId: seances[premier], origine: "programme" });
    else await ctx.changerCarnet(premier, { vue: "seance", seanceId: seances[premier] });
  },
  groupeReprendre: async ctx => { const g = ctx.annuaire.groupe; if (!g) return; const id = g.presents.includes(ctx.annuaire.actif) ? ctx.annuaire.actif : g.presents[0];
    if (id === ctx.annuaire.actif) ctx.ouvrir("seance", { seanceId: g.seances[id] }); else await ctx.changerCarnet(id, { vue: "seance", seanceId: g.seances[id] }); },
  groupePuce: async (ctx, d) => { const g = ctx.annuaire.groupe; if (!g || d.id === ctx.annuaire.actif) return; await ctx.changerCarnet(d.id, { vue: "seance", seanceId: g.seances[d.id], garderDefilement: true }); },
  passageDonnerOuvrir: (ctx, d) => ctx.ouvrirModal({ type: "coachDonner", de: d.id, i: +d.i }),
  passageDonnerOk: async (ctx, d) => {
    const m = M(ctx), g = ctx.annuaire.groupe; let t = null;
    await ctx.modifierCarnet(m.de, "passage donné", doc => { const sa = doc.seances[g.seances[m.de]]; if (sa && sa.tentatives) t = sa.tentatives.splice(m.i, 1)[0] || null; });
    if (t) await ctx.modifierCarnet(d.id, "passage reçu", doc => { const sa = doc.seances[g.seances[d.id]] = doc.seances[g.seances[d.id]] || {}; sa.tentatives = [...(sa.tentatives || []), t].sort((a, b) => (a.t || 0) - (b.t || 0)); });
    ctx.state.modal = null; ctx.toast(t ? `Passage donné à ${(carnetDe(ctx.annuaire, d.id) || {}).prenom}` : "Passage introuvable"); ctx.rendre();
  },
  // Fin de séance en groupe : les séances des autres présents sont closes (leur bilan les attend dans « À régler » de leur carnet), puis le bilan du grimpeur ouvert
  groupeFinir: async ctx => {
    const g = ctx.annuaire.groupe; if (!g) return; const quand = Date.now();
    for (const id of g.presents) if (id !== ctx.annuaire.actif) await ctx.modifierCarnet(id, "fin de la séance de groupe", doc => finirSeanceGroupe(doc, g.seances[id], quand));
    await ctx.majAnnuaire(a => { a.groupe = null; });
    if (g.presents.length > 1) ctx.toast("Séance de groupe finie : le bilan de chacun l'attend dans son carnet (À régler).");
  },
  // Q74 : le mode coach, libre et réversible
  modeCoach: async ctx => { const coach = ctx.annuaire.role === "coach";
    if (!confirm(coach ? "Quitter le mode coach ? Les carnets restent sur ce téléphone ; seul le carnet ouvert sera affiché." : "Passer en mode coach ? Tu pourras ajouter des grimpeurs et noter pour eux (tout reste sur ce téléphone).")) return;
    await ctx.majAnnuaire(a => { a.role = coach ? "grimpeur" : "coach"; if (!coach && a.carnets.length === 1 && !carnetVierge(ctx.doc)) a.carnets[0].moi = true; a.grimpeAussi = a.carnets.some(c => c.moi) || coach; });
    ctx.ouvrir(coach ? "reglages" : "grimpeurs"); },
};

