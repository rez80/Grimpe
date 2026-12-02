// bibliotheque.js — la bibliothèque telle que l'app l'affiche : celle du programme (data.js), plus tes fiches.
//   doc.exos = [{ id, base, nom, categorie, niveau, discipline, but, comment, securite, erreurs, facile, difficile, ensuite }]
//   base = le nom de la fiche d'origine qu'elle modifie ; vide = une fiche à toi.
// Les liens « Nom » des séances trouvent une fiche par son nom, ou par son nom d'origine si tu l'as renommée.
// grimpe.py rapport reporte ces fiches dans Programme.xlsx (feuille Exercices) ; une fois data.js régénéré, la fiche modifiée redevient identique à l'origine.
export const CHAMPS_EXO = ["nom", "categorie", "niveau", "discipline", "duree", "but", "comment", "securite", "erreurs", "facile", "difficile", "ensuite"];      // duree : minutes, facultative ; difficile, ensuite (nom d'une autre fiche) : 8.44
const champs = p => Object.fromEntries(CHAMPS_EXO.filter(k => p[k] != null).map(k => [k, p[k]]));
const identique = (e, p) => CHAMPS_EXO.every(k => String(e[k] ?? "") === String(p[k] ?? ""));
export function exercicesEffectifs(base, perso = []) {
  if (!perso || !perso.length) return base;
  // Chaque fiche perso vise une fiche du programme : par son nom d'origine, sinon par son nom (après « grimpe.py rapport » et régénération, data.js la contient déjà)
  const noms = new Set(base.map(e => e.nom)), cible = new Map();
  for (const p of perso) { const n = p.base && noms.has(p.base) ? p.base : noms.has(p.nom) ? p.nom : null; if (n) cible.set(n, p); }
  const out = base.map(e => { const p = cible.get(e.nom); return p && !identique(e, p) ? { ...e, ...champs(p), base: e.nom, perso: p.base ? "modifie" : "mien", persoId: p.id } : e; });
  for (const p of perso) if (![...cible.values()].includes(p) && !p.base) out.push({ categorie: "", niveau: "", discipline: "", but: "", comment: "", securite: "", erreurs: "", facile: "", difficile: "", ensuite: "", ...champs(p), perso: "mien", persoId: p.id });
  return out;
}
// Une fiche vide (nouvel exercice) ou la copie modifiable d'une fiche existante
export const ficheDe = (e = {}) => ({ ...Object.fromEntries(CHAMPS_EXO.map(k => [k, e[k] ?? ""])), base: e.perso === "mien" ? "" : e.base || e.nom || "", id: e.persoId || "" });

// E8 (8.44) : le filtre par discipline de la Bibliothèque. « Voie et bloc » est dans Bloc et dans Voie ; le reste (Muscu, Mobilité, Course, Méthodes, Soins) est « Hors mur »
export const FILTRES_DISCIPLINE = ["Bloc", "Voie", "Hors mur"];
export const dansDiscipline = (x, f) => !f || (f === "Hors mur" ? !["Bloc", "Voie", "Voie et bloc"].includes(x.discipline || "Voie et bloc") : [f, "Voie et bloc"].includes(x.discipline || "Voie et bloc"));
// E10 (8.44) : ce que fouille la recherche
export const texteRecherche = x => [x.nom, x.categorie, x.but, x.comment, x.securite, x.erreurs, x.facile, x.difficile].join(" ");
