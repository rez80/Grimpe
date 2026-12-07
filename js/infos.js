// infos.js — les explications « ⓘ » : ce que ça veut dire, comment c'est calculé. Un seul endroit pour les textes.
export const INFOS = {
  murAide: ["Le mur de la salle", [
    "Touche une voie ou un bloc pour sa fiche (historique, ajouter un passage, corriger).",
    "Pour la déplacer, garde le doigt dessus ½ seconde : elle se soulève ; lâche-la sur une autre voie, dans un secteur ouvert, ou sur le nom d'un secteur replié.",
    "Plusieurs voies d'un coup, voies démontées, modifier la salle : Options en haut."]],
  horsSeance: ["Grimpe libre", [
    "Ce que tu as grimpé un jour sans séance dans l'app (avant le programme, en extérieur, une sortie entre amis…).",
    "Un jour de séance de voie ou de bloc faite, le passage va dans la séance ; s'il y est déjà noté à la même cote sans voie précise, il y est relié (rien n'est compté deux fois).",
    "Pour une voie d'une salle : sa fiche › Historique › + Ajouter.",
    "Sans date, un passage compte dans les niveaux, les feux verts et les projets, pas dans la charge ni dans le bilan de la semaine."]],
  fichierJson: ["Le fichier de sauvegarde", [
    "Le même document en JSON : séances, réglages, salles, bilan calculé.",
    "C'est la sauvegarde, et l'entrée de l'outil PC (grimpe.py rapport fichier.json).",
    "Dans Mail, vérifie que la pièce jointe « Grimpe-sauvegarde-….json » est bien là avant d'envoyer."]],
  lignesCot: ["Noter vite pendant la séance", [
    "Une ligne par cotation prévue (et celles ajoutées avec « + Cote »). Les pastilles sont les voies ou blocs en place de cette cotation dans la salle : touche-en une pour Réussi ou Raté. Le passage va dans son historique et compte pour la cotation.",
    "Repères : ✓ déjà réussie, ✗ et le nombre d'essais pour un projet, ★ à essayer. Bord plus épais : déjà grimpée aujourd'hui.",
    "Les petits ✓ ✗ en bout de ligne : une voie ou un bloc qui n'est pas (encore) dans l'app. « + Nouvelle voie » l'ajoute pour de bon ; « Autre voie… » cherche dans toute la salle (couleur, état, niveau)."]],
  feux: ["Feux verts", [
    "Un feu vert dit qu'une étape suivante est raisonnable : l'objectif du bloc atteint, un cran de plus, du dévers, plus de volume.",
    "Chaque feu a ses critères (barres) ; il passe au vert quand tous sont atteints. Les feux marqués ⓘ (dévers) indiquent seulement quoi travailler.",
    "« Voies différentes » : une voie de salle compte une fois, quel que soit le nombre de passages. Un passage noté sur une ligne de cotation, sans voie, compte comme une voie déjà faite (sauf si tu l'as marqué « nouvelle voie »).",
    "Les essais et les voies ou blocs différents se comptent depuis le début du bloc ; la réussite (%), sur les 4 dernières semaines : les premiers échecs du bloc ne pèsent plus jusqu'au bout.",
    "Les taux tiennent compte des essais que tu indiques après une réussite (« réussie au 4ᵉ essai » = 3 échecs), sans compter deux fois ceux déjà notés.",
    "« À ce rythme » compare avec il y a quatre semaines ; il n'apparaît qu'après quatre semaines de programme."]],
  niveau: ["Niveau consolidé", [
    "Ton niveau acquis : la cotation la plus haute que tu réussis souvent, pas ta meilleure réussite d'un jour.",
    "Il faut assez d'essais sur cette cotation (voir le seuil) et un taux de réussite suffisant. Un passage « avec sec » ne compte pas comme réussi.",
    "Calculé séparément en voie et en bloc, en vertical (dalle, vertical) et en dévers (léger dévers à toit). 5b+ compte comme 5b.",
    "Les essais indiqués après une réussite comptent comme des échecs (sans doublon avec ceux déjà notés)."]],
  charge: ["Charge par semaine", [
    "Charge d'une séance = minutes × effort (de 1 à 10, noté au bilan ; 5 si non noté). Toutes les activités comptent : voie, bloc, maison, course.",
    "Le rapport compare les 4 dernières semaines complètes aux 4 précédentes. La semaine en cours n'entre pas : elle n'est pas finie.",
    "Au-dessus de 1,3, la charge monte vite : c'est là que les blessures arrivent. L'app le signale dans la vigilance."]],
  mesures: ["Mesures", [
    "Quelques tests simples, une fois par semaine, pour voir si ta force et ton endurance progressent pendant le bloc de 8 semaines. Fais-les reposé, en fin de semaine, toujours de la même façon.",
    "Planche : gainage sur les avant-bras, corps droit ; temps tenu en secondes.",
    "Course continue : minutes courues sans t'arrêter, à allure facile.",
    "Tractions : nombre de tractions complètes (bras tendus → menton au-dessus de la barre), sans élan.",
    "Genou contre le mur (souplesse de la cheville, utile pour monter les pieds haut et pour le talon-pointe) : face au mur, pieds nus, un pied devant, orteils vers le mur. Plie le genou vers le mur sans décoller le talon. Recule le pied par petits pas tant que le genou touche encore le mur. Note la distance gros orteil → mur au dernier essai réussi, en cm, pour chaque côté (le plus petit des deux). Repère : sous 8 cm, la cheville est raide ; 10 cm ou plus, c'est bien. Ce qui compte : ta progression et l'écart entre les deux côtés.",
    "Squat profond : temps tenu en bas, talons au sol, en secondes (mobilité de hanches et chevilles).",
    "Rien n'est obligatoire : remplis ce que tu as fait. Les valeurs vont dans Progrès › Mesures."]],
  pause: ["Faire une pause", [
    "Pour une interruption de 1 à 4 semaines (blessure, vacances, maladie) : le programme reprend là où tu t'étais arrêté, au lieu de sauter des semaines.",
    "Toutes les séances à partir de la semaine choisie sont repoussées du nombre de semaines choisi. Celles déjà commencées, faites ou sautées restent à leur date.",
    "Rien n'est effacé, et Options › Annuler défait la pause juste après. L'outil PC reporte la pause dans Programme.xlsx."]],
};
