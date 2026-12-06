// bibliotheque.js — la bibliothèque telle que l'app l'affiche : celle du programme (data.js), plus tes fiches.
//   doc.exos = [{ id, base, nom, categorie, niveau, discipline, but, comment, securite, erreurs, facile, difficile, ensuite }]
//   base = le nom de la fiche d'origine qu'elle modifie ; vide = une fiche à toi.
// Les liens « Nom » des séances trouvent une fiche par son nom, ou par son nom d'origine si tu l'as renommée.
// grimpe.py rapport reporte ces fiches dans Programme.xlsx (feuille Exercices) ; une fois data.js régénéré, la fiche modifiée redevient identique à l'origine.
export const CHAMPS_EXO = ["nom", "categorie", "niveau", "discipline", "duree", "but", "dose", "reussite", "comment", "securite", "erreurs", "facile", "difficile", "ensuite"];      // 8.53 : dose, reussite (E12, E13)      // duree : minutes, facultative ; difficile, ensuite (nom d'une autre fiche) : 8.44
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
export const texteRecherche = x => [x.nom, x.categorie, x.but, x.dose, x.reussite, x.comment, x.securite, x.erreurs, x.facile, x.difficile].join(" ");

// E16 (8.53) : « Mots de la grimpe » — le lexique de l'Aide ; une fiche montre les mots qu'elle emploie (lien vers leur définition)
export const LEXIQUE = [
  ["Adhérence", "Pied posé à plat sur le mur, sans prise : il tient par le frottement du chausson. Talon bas, poids sur le pied."],
  ["Aplat", "Prise ronde et lisse, sans bord : elle tient avec la paume et le frottement, bras tendu."],
  ["Bras tendus", "Rester suspendu sur le squelette plutôt que sur les biceps ; on ne plie les bras que pour attraper la prise suivante."],
  ["Carre", "Le bord du chausson : carre intérieure (côté gros orteil) ou extérieure (côté petit orteil)."],
  ["Crochet", "Accrocher une prise avec le talon (crochet de talon) ou le dessus des orteils (crochet de pointe) pour tirer avec la jambe."],
  ["Dalle", "Mur moins raide que la verticale : les pieds et l'équilibre font presque tout."],
  ["Dévers", "Mur plus raide que la verticale, qui penche vers toi : il faut garder le bassin et les pieds près du mur."],
  ["Dièdre", "Angle rentrant entre deux pans de mur, comme un livre ouvert."],
  ["Drop knee", "Genou tourné vers le bas et vers l'intérieur, pied en carre extérieure : la hanche se colle au mur."],
  ["Enchaîner", "Grimper une voie ou un bloc du début à la fin, sans chute ni « sec »."],
  ["Gainage", "Serrer le ventre et le dos pour que le corps reste rigide, comme une planche : c'est ce qui garde les pieds au mur en dévers."],
  ["Gaston", "Prise tenue devant soi, pouce vers le bas, en poussant vers l'extérieur."],
  ["Inversée", "Prise tournée vers le bas : on la tient paume vers le haut, pieds hauts."],
  ["Pince", "Prise serrée entre le pouce et les autres doigts."],
  ["Profil", "Tourner la hanche contre le mur, du côté de la main qui monte, pour gagner de l'allonge."],
  ["Projet", "Voie ou bloc au-dessus de ton niveau, travaillé sur plusieurs séances."],
  ["Réglette", "Petite prise à bord net, tenue du bout des doigts."],
  ["Repos", "Position où tu peux lâcher une main et secouer le bras, bras tendu, pieds bien posés."],
  ["Sec", "En voie, demander à l'assureur de tendre la corde pour se reposer. Ce n'est pas une réussite."],
  ["Travail au point", "Monter une voie dure en se reposant sur la corde (« sec ») pour comprendre chaque mouvement."],
  ["Volume", "Grosse prise en relief vissée au mur ; en séance, « volume » veut aussi dire beaucoup de voies faciles."]
];
const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Un mot du lexique est reconnu au singulier ou au pluriel, sans tenir compte des accents ni des majuscules ; « Bras tendus », « Projet »,
// « Volume » et « Travail au point » sont aussi des fiches : ils passent dans « Voir aussi » plutôt que dans les mots
const motifMot = m => new RegExp(`(^|[^a-z])${sansAccent(m).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?([^a-z]|$)`);
const TEXTE_FICHE = x => sansAccent([x.but, x.dose, x.reussite, x.comment, x.erreurs, x.facile, x.difficile, x.securite].join(" "));
export function motsDe(x, exercices = []) {
  const t = TEXTE_FICHE(x), fiches = new Set(exercices.map(e => sansAccent(e.nom)));
  return LEXIQUE.filter(([m]) => m !== "Repos" && !fiches.has(sansAccent(m)) && sansAccent(m) !== sansAccent(x.nom) && motifMot(m).test(t));      // « repos » est surtout une durée dans les fiches
}
// « Voir aussi » : les autres fiches dont le nom est cité dans celle-ci (noms de plus d'un mot ou de plus de 6 lettres, pour éviter les faux amis)
export function voirAussi(x, exercices = []) {
  const t = TEXTE_FICHE(x);
  return exercices.map((e, k) => [e, k]).filter(([e]) => e.nom !== x.nom && e.nom !== x.ensuite && (e.nom.includes(" ") || e.nom.length > 6) && motifMot(e.nom).test(t)).map(([e, k]) => ({ nom: e.nom, k }));
}
