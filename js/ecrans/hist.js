// ecrans/hist.js — 8.47 : l'onglet Historique de Progrès (puces Mois · Année) et la ligne « Mon objectif » (N10).
// Les calculs sont dans historique.js et suivi.js ; ici, seulement l'affichage.
import { h, si, pli, brut, ecranVide, choix, lier, ico } from "../html.js";
import { court, hm, jourMois, ecartJours } from "../dates.js";
import * as H from "../historique.js";
import { suiviTous } from "../suivi.js";

const pct = x => x == null ? "—" : `${Math.round(x * 100)} %`;
const signe = (n, u = "") => n > 0 ? h`<span class="hi-plus">▲ ${n}${u}</span>` : n < 0 ? h`<span class="hi-moins">▼ ${-n}${u}</span>` : h`<span class="petit">=</span>`;
const chiffre = (label, val, sous = "") => h`<div class="hi-chiffre"><span class="petit">${label}</span><b>${val}</b>${sous ? h`<span class="petit">${sous}</span>` : ""}</div>`;
const moisActuel = ctx => H.moisDe(ctx.aujourdhui());
// À l'ouverture : le mois en cours, sauf s'il est encore vide alors que le mois d'avant ne l'est pas (début de mois) ; la discipline la plus grimpée
const etatHist = ctx => { const s = ctx.state; if (s.hist) return s.hist;
  const auj = moisActuel(ctx), prec = H.decalerMois(auj, -1), { ts } = ctx.passages, e = E(ctx);
  const mois = H.vide(H.chiffresPeriode(e, ts, H.debutMois(auj), H.finMois(auj))) && !H.vide(H.chiffresPeriode(e, ts, H.debutMois(prec), H.finMois(prec))) ? prec : auj;
  const nb = d => ts.filter(t => t.disc === d).length;
  return (s.hist = { vue: "mois", mois, fin: auj, disc: nb("Voie") > nb("Bloc") ? "Voie" : "Bloc" }); };
const E = ctx => ({ data: ctx.data, doc: ctx.doc, programme: ctx.programme, aujourdhui: ctx.aujourdhui() });
const discs = (ctx, choisi) => choix("histDisc", ["Bloc", "Voie"], choisi, { classe: "compact hi-disc" });

// --- R79 (8.50) : « Mon objectif », une grande carte en tête de Progrès (ancienne ligne N10 sous les tuiles) ---
export function ligneObjectif(ctx) {
  const o = ctx.doc.objectif;
  if (!o || !(o.texte || o.cot)) return h`<div class="carte-objectif vide ligne-objectif"><span class="co-ico">${ico("cible")}</span><span class="co-txt"><b>Fixer un objectif de saison</b><span class="petit">Une cotation à consolider d'ici une date : sa jauge s'affichera ici.</span></span><button class="principal" data-act="objectifOuvrir">+ Fixer</button></div>`;
  const a = H.avancementObjectif(o, ctx.passages.ts, ctx.data, ctx.aujourdhui()), titre = o.texte || `${o.disc === "Bloc" ? "bloc" : "voie"} ${o.cot} consolidé`;
  const reste = o.date ? ecartJours(ctx.aujourdhui(), o.date) : null, nOk = a ? Math.round(a.taux * a.essais) : 0;
  const detail = !a ? "" : a.atteint ? "atteint ✓" : a.essais ? `${nOk} réussi${nOk > 1 ? "s" : ""} sur ${a.essais} essai${a.essais > 1 ? "s" : ""} en ${o.cot} · cible ${pct(a.cible)}` : `pas encore d'essai en ${o.cot}`;
  return h`<div class="carte-objectif ligne-objectif"><div class="co-tete"><span class="co-ico">${ico("cible")}</span><span class="co-txt"><span class="petit co-etiq">Mon objectif de saison</span><b class="co-titre">${titre}</b></span><button class="co-modif" data-act="objectifOuvrir" aria-label="Modifier l'objectif">✎</button></div>
    ${si(a, () => h`<span class="co-jauge"><i style="width:${Math.min(100, a.essais ? 100 * a.taux / a.cible : 0)}%"></i></span>`)}
    <p class="co-detail">${detail}${reste !== null ? (reste >= 0 ? ` · ${reste} jour${reste > 1 ? "s" : ""} (d'ici le ${jourMois(o.date)})` : ` · échéance passée (${jourMois(o.date)})`) : ""}</p></div>`;
}

export function rendreHistorique(ctx) {
  const st = etatHist(ctx), auj = moisActuel(ctx);
  const seg = h`<div class="segment hi-seg">${[["mois", "Mois"], ["annee", "Année"]].map(([v, l]) => h`<button data-act="histVue" data-valeur="${v}" class="${st.vue === v ? "choisi" : ""}">${l}</button>`)}</div>`;
  return st.vue === "annee" ? h`${seg}${vueAnnee(ctx, st, auj)}` : h`${seg}${vueMois(ctx, st, auj)}`;
}
const periode = (txt, peutAvancer) => h`<div class="hi-periode"><button class="hi-nav" data-act="histDecaler" data-n="-1" aria-label="Période précédente">‹</button><b>${txt}</b><button class="hi-nav" data-act="histDecaler" data-n="1" aria-label="Période suivante" ${peutAvancer ? "" : "disabled"}>›</button></div>`;

// =====================================================================
// Mois
// =====================================================================
function vueMois(ctx, st, auj) {
  const e = E(ctx), { ts, tsCalc } = ctx.passages, m = st.mois, du = H.debutMois(m), au = H.finMois(m);
  // Le mois en cours se compare aux mêmes premiers jours du mois d'avant (le 2 décembre contre le 1er et le 2 novembre)
  const prec = H.decalerMois(m, -1), nJours = m === auj ? +ctx.aujourdhui().slice(8, 10) : 0, pAu = nJours ? [H.finMois(prec), `${prec}-${String(nJours).padStart(2, "0")}`].sort()[0] : H.finMois(prec);
  const c = H.chiffresPeriode(e, ts, du, au), p = H.chiffresPeriode(e, ts, H.debutMois(prec), pAu);
  const tete = periode(H.libelleMois(m), m < auj);
  if (H.vide(c) && m === auj && H.vide(p)) return h`${tete}${ecranVide("calendrier", "Rien encore ce mois-ci. Le bilan se remplit à chaque séance.")}`;
  const act = Object.entries(c.parActivite).filter(([a]) => ["Voie", "Bloc", "Escalade extérieur"].includes(a) && c.parActivite[a]).map(([a, mn]) => `${a === "Escalade extérieur" ? "Ext." : a} ${hm(mn * 60)}`).join(" · ");
  const comparer = !H.vide(p);
  const bilan = pli("hi-bilan", true, "Bilan du mois", () => h`<div class="hi-chiffres">
      ${chiffre("Séances", h`${c.seances}${comparer ? h` ${signe(c.seances - p.seances)}` : ""}`, c.prevues ? `sur ${c.prevues} prévues` : "")}
      ${chiffre("Escalade", h`${hm(c.minutes * 60)}${comparer ? h` ${signe(Math.round((c.minutes - p.minutes) / 60), " h")}` : ""}`, act)}
      ${chiffre("Essais", h`${c.essais}${comparer ? h` ${signe(c.essais - p.essais)}` : ""}`)}
      ${chiffre("Réussite", h`${pct(c.taux)}${comparer && c.taux != null && p.taux != null ? h` ${signe(Math.round((c.taux - p.taux) * 100), " pts")}` : ""}`)}</div>
    <p class="petit">${comparer ? `▲ ▼ : par rapport ${nJours ? `aux ${nJours} premiers jours de` : "à"} ${H.NOMS_MOIS[+prec.slice(5, 7) - 1]}.` : "Premier mois suivi : la comparaison avec le mois d'avant viendra le mois prochain."}</p>`,
    { resume: `${c.seances} séance${c.seances > 1 ? "s" : ""}`, classe: "carte" });
  // N4 : 3 derniers mois jusqu'au mois choisi
  const disc = st.disc, py = H.pyramide(ts, ctx.data.echelles, disc, H.debutMois(H.decalerMois(m, -2)), au), maxE = Math.max(1, ...py.map(x => x.essais));
  const pyr = pli("hi-pyramide", true, "Pyramide", () => h`${discs(ctx, disc)}${py.length ? h`<div class="hi-pyr">${py.map(x => h`<div class="hi-pyr-l"><b>${x.cot}</b><span class="hi-pyr-b"><span class="hi-pyr-e hi-${disc.toLowerCase()}" style="width:${100 * x.essais / maxE}%"><span class="hi-pyr-r" style="width:${100 * x.reussis / x.essais}%"></span></span></span><span class="petit">${x.reussis}/${x.essais}</span></div>`)}</div>
      <p class="petit hi-leg"><span class="hi-carre hi-${disc.toLowerCase()} plein"></span> réussis <span class="hi-carre hi-${disc.toLowerCase()}"></span> essais</p>` : h`<p class="petit">Pas de ${disc === "Bloc" ? "bloc" : "voie"} noté sur ces 3 mois.</p>`}`, { resume: "3 derniers mois", classe: "carte" });
  // N5 : les jalons du mois ; « Tous les jalons » les montre tous
  const tous = H.jalons(e, ts, tsCalc), duMois = tous.filter(j => j.date >= du && j.date <= au), voirTout = ctx.state.ouverts.has("hi-jalons-tout"), l = voirTout ? tous : duMois;
  const jal = si(tous.length, () => pli("hi-jalons", true, "Jalons", () => h`${l.length ? h`<ul class="hi-jalons">${l.map(j => h`<li><span class="petit hi-j-date">${voirTout ? court(j.date) : jourMois(j.date)}</span><span class="hi-pt hi-${j.disc.toLowerCase()}"></span><span>${j.texte} <span class="petit">· ${j.disc}</span></span></li>`)}</ul>` : h`<p class="petit">Pas de nouveau jalon ce mois-ci.</p>`}
    <button class="lien" data-act="plier" data-k="hi-jalons-tout">${voirTout ? "Ce mois-ci seulement" : `Tous les jalons (${tous.length})`}</button>`, { resume: duMois.length ? `${duMois.length} ce mois-ci` : "", classe: "carte" }));
  // N13 : les exercices faits ce mois-ci (séances guidées et « + Fait aujourd'hui »)
  const ex = H.exercicesPeriode(suiviTous(ctx.data.exercices, ctx.doc, ctx.faitsExos), du, au);
  const exos = si(ex.faits.length, () => pli("hi-exos", false, "Exercices", () => h`<p class="petit">${ex.faits.length} fait${ex.faits.length > 1 ? "s" : ""}${ex.nouveaux.length ? ` · ${ex.nouveaux.length} pour la première fois` : ""}.</p>
    <p>${lier(ex.faits.map(n => `« ${n} »`).join(" · "), ctx.data.exercices)}</p>`, { resume: `${ex.faits.length} fait${ex.faits.length > 1 ? "s" : ""}`, classe: "carte" }));
  // N11 : le journal
  const jr = H.journal(e, du, au);
  const journal = pli("hi-journal", true, "Journal", () => jr.length ? h`<ul class="hi-journal">${jr.map(x => h`<li><span class="petit">${court(x.date)} · ${x.activite}</span><span>${x.texte}</span></li>`)}</ul>`
    : h`<p class="petit">Aucune note ce mois-ci. En fin de séance, une ligne facultative « Ce que j'ai appris » ; elle apparaît ici.</p>`, { resume: jr.length ? String(jr.length) : "", classe: "carte" });
  return h`${tete}${bilan}${pyr}${jal}${exos}${journal}<button class="hi-export" data-act="histExporterMois">${ico("envoyer")} Exporter le mois (CSV)</button>`;
}

// =====================================================================
// Année
// =====================================================================
function vueAnnee(ctx, st, auj) {
  const e = E(ctx), { ts, tsCalc } = ctx.passages, A = H.annee(e, ts, tsCalc, st.fin), disc = st.disc, ech = ctx.data.echelles;
  const tete = periode(`${H.libelleCourt(A.premier)} – ${H.libelleCourt(A.dernier)}`, st.fin < auj);
  if (H.vide(A.ici)) return h`${tete}${ecranVide("calendrier", "Rien sur ces 12 mois.")}`;
  const comparer = !H.vide(A.avant), niv = d => `${A.debutNiv[d] || "—"} → ${A.finNiv[d] || "—"}`;
  const bilan = pli("hi-an-bilan", true, "Bilan de l'année", () => h`<div class="hi-chiffres">
      ${chiffre("Séances", h`${A.ici.seances}${comparer ? h` ${signe(A.ici.seances - A.avant.seances)}` : ""}`)}
      ${chiffre("Escalade", h`${hm(A.ici.minutes * 60)}${comparer ? h` ${signe(Math.round((A.ici.minutes - A.avant.minutes) / 60), " h")}` : ""}`)}
      ${chiffre("Bloc", niv("Bloc"), "niveau consolidé")}${chiffre("Voie", niv("Voie"), "niveau consolidé")}</div>
    <p class="petit">${comparer ? "▲ ▼ : par rapport aux 12 mois d'avant." : "Première année suivie : la comparaison viendra l'an prochain."}</p>`, { resume: `${A.ici.seances} séances`, classe: "carte" });
  const courbe = pli("hi-an-courbe", true, "Niveau par mois", () => h`${discs(ctx, disc)}${courbeMois(A, disc, ech)}`, { resume: disc, classe: "carte" });
  const cal = pli("hi-an-cal", true, "Calendrier", () => calendrier(A), { resume: `${Object.keys(A.jours).length} jours`, classe: "carte" });
  const inc = A.inclinaison[disc] || [];
  const incl = pli("hi-an-incl", false, "Réussite par inclinaison", () => h`${discs(ctx, disc)}${inc.length ? h`<div class="hi-incl"><span></span>${A.trimestres.map(([a], i) => h`<b class="petit" title="${H.libelleCourt(H.moisDe(a))}">T${i + 1}</b>`)}
      ${inc.map(r => h`<span>${r.groupe}</span>${r.vals.map(v => v ? h`<span class="hi-cel n${Math.min(3, Math.floor(v.taux * 4))}" title="${v.essais} essais">${pct(v.taux)}</span>` : h`<span class="hi-cel">—</span>`)}`)}</div>
      <p class="petit">${disc === "Bloc" ? "En bloc" : "En voie"}, toutes cotations ; T1 = les 3 premiers mois de la période.</p>` : h`<p class="petit">Pas de passage en ${disc === "Bloc" ? "bloc" : "voie"} sur ces 12 mois.</p>`}`, { resume: "par trimestre", classe: "carte" });
  const zones = Object.entries(A.douleurs);
  const doul = pli("hi-an-douleurs", false, "Douleurs", () => zones.length ? h`<div class="hi-doul" style="--n:${A.mois.length}"><span></span>${A.mois.map(m => h`<span class="petit">${H.COURTS_MOIS[+m.slice(5, 7) - 1][0].toUpperCase()}</span>`)}
      ${zones.map(([z, par]) => h`<span>${z}</span>${A.mois.map(m => par[m] ? h`<span class="hi-dp ${par[m] >= 4 ? "fort" : ""}" style="--t:${6 + par[m] * 1.5}px" title="${par[m]}/10"></span>` : h`<span class="hi-dp vide"></span>`)}`)}</div>
      <p class="petit hi-leg"><span class="hi-dp"></span> 1 à 3 <span class="hi-dp fort"></span> 4 et plus · le plus fort du mois, sur 10</p>` : h`<p class="petit">Aucune douleur signalée sur ces 12 mois.</p>`, { resume: zones.length ? `${zones.length} zone${zones.length > 1 ? "s" : ""}` : "aucune", classe: "carte" });
  const mes = Object.entries(A.mesures).filter(([, l]) => l.length);
  const mesures = pli("hi-an-mesures", false, "Mesures", () => mes.length ? h`${mes.map(([k, l]) => h`<div class="hi-mes"><span>${k}</span>${sparkline(l.map(x => x.valeur))}<span class="petit">${l[0].valeur} → <b>${l[l.length - 1].valeur}</b></span></div>`)}`
    : h`<p class="petit">Pas de mesure sur ces 12 mois.</p>`, { resume: mes.length ? `${mes.length}` : "", classe: "carte" });
  return h`${tete}${bilan}${courbe}${cal}${incl}${doul}${mesures}`;
}

function courbeMois(A, disc, ech) {
  const l = ech[disc], pts = A.courbe.map((x, i) => ({ i, n: x[disc] ? l.indexOf(String(x[disc])) : null, b: x.meilleure[disc] ? l.indexOf(String(disc === "Bloc" ? x.meilleure[disc] : String(x.meilleure[disc]).replace(/\+$/, ""))) : null, lib: x[disc] }));
  const rangs = pts.flatMap(p => [p.n, p.b]).filter(r => r != null && r >= 0);
  if (!rangs.length) return h`<p class="petit">Pas encore de niveau consolidé ni de réussite en ${disc === "Bloc" ? "bloc" : "voie"} sur ces 12 mois.</p>`;
  const lo = Math.max(0, Math.min(...rangs) - 1), hi = Math.min(l.length - 1, Math.max(...rangs) + 1), W = 330, Hh = 170, g = 34, bas = 22, n = A.mois.length;
  const X = i => g + (i + .5) * (W - g - 4) / n, Y = r => 10 + (hi - r) * (Hh - bas - 14) / Math.max(1, hi - lo), largeur = (W - g - 4) / n;
  const iMois = iso => A.mois.indexOf(H.moisDe(iso));
  let s = "";
  A.blocs.forEach((b, k) => { const a = Math.max(0, iMois(b.du < H.debutMois(A.premier) ? H.debutMois(A.premier) : b.du)), z = iMois(b.au > H.finMois(A.dernier) ? H.finMois(A.dernier) : b.au);
    if (a < 0 || z < 0) return; s += `<rect x="${(g + a * largeur).toFixed(1)}" y="2" width="${((z - a + 1) * largeur).toFixed(1)}" height="${Hh - bas - 2}" class="hc-fond ${k % 2 ? "b2" : ""}"/><text x="${(g + (a + z + 1) / 2 * largeur).toFixed(1)}" y="11" class="hc-txt" text-anchor="middle">${b.nom}</text>`; });
  A.pauses.forEach(m => { const i = A.mois.indexOf(m); s += `<rect x="${(g + i * largeur).toFixed(1)}" y="2" width="${largeur.toFixed(1)}" height="${Hh - bas - 2}" class="hc-pause"/>`; });
  for (let r = lo; r <= hi; r++) s += `<line x1="${g}" y1="${Y(r).toFixed(1)}" x2="${W - 4}" y2="${Y(r).toFixed(1)}" class="hc-grille"/><text x="${g - 5}" y="${(Y(r) + 4).toFixed(1)}" class="hc-txt" text-anchor="end">${l[r]}</text>`;
  let d = "", ouvert = false; for (const p of pts) { if (p.n == null || p.n < 0) { ouvert = false; continue; } d += `${ouvert ? "L" : "M"}${X(p.i).toFixed(1)} ${Y(p.n).toFixed(1)}`; ouvert = true; }
  s += `<path d="${d}" class="hc-ligne hc-d-${disc.toLowerCase()}"/>`;
  pts.forEach(p => { if (p.b != null && p.b >= 0) s += `<circle cx="${X(p.i).toFixed(1)}" cy="${Y(p.b).toFixed(1)}" r="4" class="hc-meil hc-d-${disc.toLowerCase()}"/>`;
    if (p.n != null && p.n >= 0) s += `<circle cx="${X(p.i).toFixed(1)}" cy="${Y(p.n).toFixed(1)}" r="3.5" class="hc-pt hc-d-${disc.toLowerCase()}"/>`; });
  for (const [z, par] of Object.entries(A.douleurs)) for (const [m, v] of Object.entries(par)) if (v >= 4) { const x = X(A.mois.indexOf(m)); s += `<path d="M${(x - 5).toFixed(1)} ${Hh - bas - 3} L${(x + 5).toFixed(1)} ${Hh - bas - 3} L${x.toFixed(1)} ${Hh - bas - 12} Z" class="hc-doul"><title>${z} ${v}/10</title></path>`; }
  A.mois.forEach((m, i) => { s += `<text x="${X(i).toFixed(1)}" y="${Hh - 6}" class="hc-txt" text-anchor="middle">${H.COURTS_MOIS[+m.slice(5, 7) - 1][0].toUpperCase()}</text>`; });
  return h`<figure class="hi-courbe"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Niveau consolidé en ${disc.toLowerCase()} par mois">${brut(s)}</svg>
    <figcaption class="petit hi-leg"><span class="hi-pt hi-${disc.toLowerCase()}"></span> consolidé en fin de mois <span class="hi-rond hi-${disc.toLowerCase()}"></span> meilleure réussite du mois${A.blocs.length ? " · fond : blocs" : ""}${A.pauses.length ? " · gris : pause" : ""}${Object.keys(A.douleurs).length ? h` · <span class="hi-tri">▲</span> douleur ≥ 4` : ""}</figcaption></figure>`;
}

function calendrier(A) {
  const jours = m => { const n = +H.finMois(m).slice(8, 10); return Array.from({ length: 31 }, (_, j) => j < n ? `${m}-${String(j + 1).padStart(2, "0")}` : null); };
  const vus = [...new Set(Object.values(A.jours))], ordre = ["Voie", "Bloc", "Escalade extérieur", "Maison", "Course", "Autre sport"].filter(a => vus.includes(a));
  return h`<div class="hi-cal">${A.mois.map(m => h`<div class="hi-cal-l"><span class="petit">${H.COURTS_MOIS[+m.slice(5, 7) - 1]}</span><span class="hi-cal-j">${jours(m).map(d => d ? h`<i data-a="${A.jours[d] || ""}" title="${d}${A.jours[d] ? " · " + A.jours[d] : ""}"></i>` : h`<i class="hors"></i>`)}</span><span class="petit hi-cal-n">${A.parMois[m] || ""}</span></div>`)}</div>
    <p class="petit hi-leg">${ordre.map(a => h`<span class="hi-cal-cle"><i data-a="${a}"></i>${a === "Escalade extérieur" ? "Extérieur" : a}</span> `)}· à droite : jours actifs du mois</p>`;
}

function sparkline(v) {
  const W = 96, Hh = 28, mn = Math.min(...v), mx = Math.max(...v), pts = v.map((x, i) => `${(v.length > 1 ? i * W / (v.length - 1) : W / 2).toFixed(1)},${(Hh - 3 - (x - mn) / ((mx - mn) || 1) * (Hh - 6)).toFixed(1)}`).join(" ");
  return brut(`<svg class="hi-spark" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true"><polyline points="${pts}"/></svg>`);
}

export const actions = {
  histVue: (ctx, d) => { etatHist(ctx).vue = d.valeur; ctx.rendre(); },
  histDisc: (ctx, d) => { etatHist(ctx).disc = d.valeur; ctx.rendre(); },
  histDecaler: (ctx, d) => { const st = etatHist(ctx), auj = moisActuel(ctx), n = +d.n;
    if (st.vue === "annee") { const f = H.decalerMois(st.fin, 12 * n); st.fin = f > auj ? auj : f; } else { const f = H.decalerMois(st.mois, n); st.mois = f > auj ? auj : f; } ctx.rendre(); },
  // L'export CSV habituel (8 tableaux), limité au mois affiché
  histExporterMois: async ctx => { const st = etatHist(ctx);
    try { const m = await import("../csv.js"), fichiers = m.tables({ programme: ctx.programme, doc: ctx.doc, aujourdhui: ctx.aujourdhui(), dateDebut: ctx.doc.reglages.dateDebut || ctx.data.dateDebut, notes: !ctx.state.filtre.csvSansNotes,
        exercices: ctx.data.exercices, faits: ctx.faitsExos, du: H.debutMois(st.mois), au: H.finMois(st.mois) });
      if (await m.partagerZip(m.zip(fichiers), m.nomZip(ctx.aujourdhui()).replace("analyse-", `analyse-${st.mois}-`))) ctx.toast("Export du mois prêt"); } catch (e) { console.error(e); ctx.toast(`Export CSV impossible : ${e.message}`); } },
  objectifOuvrir: ctx => { const o = ctx.doc.objectif || {}; ctx.ouvrirModal({ type: "objectif", texte: o.texte || "", disc: o.disc || "Bloc", cot: o.cot || "", date: o.date || "", existe: !!ctx.doc.objectif }); },
};
