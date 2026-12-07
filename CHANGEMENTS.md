# Grimpe — historique des versions

Les nouveautés de chaque version, de la plus récente à la plus ancienne. Le guide de l'app est dans **LISEZMOI.md**.

## 9.01 — audit complet : bugs, consignes, harmonie
Audit : chaque bouton de chaque écran (698 appuis, fenêtres comprises), tous les écrans avec une vraie sauvegarde en clair et en sombre, relecture du code et des règles de style.
- **Importer un programme** : un fichier qui n'en est pas un est nommé, avec ce qu'il est (« c'est une sauvegarde de l'app… »).
- **Tout effacer**, en mode coach : efface tous les carnets, la liste des grimpeurs et les modèles ; l'app repart du premier lancement.
- **Séance de groupe** : « Fin de séance » demande d'abord « Finir la séance de groupe pour les n grimpeurs ? ».
- **Titres des blocs dans l'échelle de la salle** (« Le 6A+ en bloc » → « Le 5 en bloc » à Verviers, « Bloc 6B » → « Bloc 6 ») : Programme, Mes objectifs, fiche du bloc, assistant.
- **Mes objectifs** : l'en-tête du bloc en cours en ocre, comme sa carte.
- **Bibliothèque** : plus de puce « Tout » (Semaine · ★ ; un second appui éteint).
- **À régler › Mesures** : plus de titre en double. **Réglages › Programme** : aide sans Programme.xlsx. **Profil** : le niveau consolidé connu est rappelé sous le niveau de départ.
- Code mort retiré (carte « bloc refait »). Nouvel outil d'audit : `tests/navigateur/audit/boutons.py` (`--profond` : aussi les boutons des fenêtres).

## 9.0 — l'app pour tous : grimpeur seul, grimpeur et coach, coach
La 9.0 termine le chantier « Journal et entraîneur » (8.56 à 8.90) : le journal appartient au grimpeur, le programme est facultatif, un coach suit plusieurs grimpeurs, et tout s'échange par fichiers, sans compte ni serveur.
- **Vérifiée avec une vraie sauvegarde** (document 8, 21 séances, 217 passages) : conversion, programme réimporté, niveaux et feux verts identiques à l'ancienne version.
- **Corrections** : la restauration ne dit plus « d'un autre programme » à tort (V1) ; après « Importer un programme », la copie des séances prévues dans le journal est faite tout de suite (V2) ; la conversion laisse vide « Début de l'escalade » dans le Profil (V3).
- **Contrastes** (A32) : pastilles de phase Base et Respiration (clair) et Construction (sombre), « Retirer ce bloc », « ✗ n projets », « + » et « + Nouvelle salle », « Sautée » / « Déjà faite », légende de la courbe, niveau d'une tuile, « ? n » des semaines, garde-fou (sombre) ; couleurs des grimpeurs un ton plus foncées. Des teintes plus foncées des mêmes couleurs, aucune couleur nouvelle. Restent voulus : la flèche inactive d'Historique, le sous-titre de « ▶ Noter seulement » (choix de la 8.52).
- **Aide** : nouvelle section « Pour commencer » (profil, salle, première séance, programme, progrès, sauvegarde, coach) ; « Principe » réécrit pour un nouvel utilisateur.
- **LISEZMOI** réécrit pour quelqu'un qui découvre l'app : à qui elle sert, démarrer, puis chaque écran ; coach et échanges en une section ; le document et l'annuaire décrits.

## 8.90 — assistant « Nouvel exercice », modèles de bloc
- **Nouvel exercice** (N22, Q82) : le « + » de la Bibliothèque ouvre un assistant en 6 étapes avec un exemple sous chaque champ ; les fiches proches sont signalées (doublons) ; but, dose et « réussi quand » obligatoires ; mots du lexique repérés au récapitulatif. « Modifier » garde la fenêtre complète.
- **Fiches du coach** (Q81) : en mode coach, une fiche créée, modifiée ou retirée l'est chez tous les grimpeurs ; elle part avec le fichier du coach.
- **Modèles de bloc** (N24, Q83) : « Enregistrer comme modèle… » dans la fiche d'un bloc ; proposés par l'assistant ; objectif fixe ou relatif au niveau du grimpeur (les secondaires suivent) ; Bibliothèque › Modèles de bloc. Dans la sauvegarde.
- **Premier bloc (débutant)** (Q84) : l'ancien « Le 5 en bloc » devient un exemple neutre, placé après le programme, objectif = son niveau + 2 crans.
- Correction : la fenêtre « Modifier l'exercice » n'enregistrait pas la dose ni « réussi quand ».

## 8.80 — échange coach ↔ grimpeur, Mes objectifs
- **Envoyer** (N18, Q75, Q78) : Profil › « Envoyer à mon coach » (le journal et le plan) ; Mes grimpeurs › « Envoyer à Léa » (programme, blocs, grand objectif, séances de groupe, mots du coach). Feuille de partage ; seul le prénom voyage (N29).
- **Recevoir un fichier** (Plus) : reconnaît le journal, le fichier du coach, une salle, un programme ou une sauvegarde ; « C'est… » une seule fois pour un nouveau grimpeur ; ce qui va changer, avant de recevoir ; réception annulable.
- **Réunir sans doublon** (Q67, Q76, Q77) : rien n'est effacé ; même passage jamais compté deux fois (le plus grand nombre des deux côtés) ; changements du plan réunis, bloc construit suivant le coach ; bilan complété là où il était vide ; une salle de même nom est la même salle.
- **Mot du coach** (N27) : Options d'une séance en mode coach ; en tête de la séance chez le grimpeur.
- **Salle partagée** (N25) : Options d'une salle › « Envoyer cette salle… » ; à la réception, « même salle ? » et ajout de ce qui manque.
- **Mes objectifs** (Q79) : en tête de Progrès, le grand objectif, les jalons et le bloc en cours avec ses feux verts rangés par rôle ; un jalon touché montre son objectif (« Construire ce bloc »). Les feux verts quittent l'onglet Niveau ; dans la fiche du bloc, une ligne « Mes objectifs › ».

## 8.70 — mode coach, Mes grimpeurs, séance de groupe
- **Plusieurs carnets sur un téléphone** (Q70) : un par grimpeur ; ton carnet reste où il était (rien ne déménage).
- **Mode coach** (N17, Q63, Q72, Q74) : « Je suis coach » au premier lancement, avec « Je grimpe aussi » ; ou Réglages › Mode coach, réversible. « Grimpeur : Léa · changer ▾ » en haut des écrans, un trait de sa couleur sous l'en-tête.
- **Mes grimpeurs** (N26) : une ligne par grimpeur (dernière séance, jalon en cours, douleur récente), « + Grimpeur », « Séance de groupe ». Tuile de Plus et écran d'ouverture du coach.
- **Séance de groupe** (Q65, Q73, N30) : présents, activité, salle ; « Tu notes pour Léa » en grand à sa couleur, puces des présents ; chaque passage dans le carnet du grimpeur ; « Passages du groupe » avec l'initiale, ✎ pour donner un passage à un autre ; fin du groupe : bilan de chacun dans son carnet.
- **Sauvegarde** (Q71) : le fichier contient tous les carnets ; une ancienne sauvegarde se restaure toujours.
- Couleurs des grimpeurs prises dans celles de l'app (jamais le rouge), turquoise et orange un ton plus foncés pour l'initiale blanche.

## 8.60 — premier lancement, profil, programme importé depuis un fichier
- **Premier lancement** (étape 2 du chantier « Journal et entraîneur ») : 4 écrans — prénom (ou Restaurer une sauvegarde), salle et son échelle, niveau et jours de grimpe, puis Construire un bloc / Noter seulement / Importer un programme. Tout est facultatif.
- **Profil** (N23) : nouvelle tuile aubergine en tête de Plus (les tuiles passent à deux par ligne) ; moi, niveau, semaine, salles, prudence. L'assistant « Construire un bloc » part du profil (jours, partenaire, durée, niveau de départ).
- **Programme sans programme** : Noter une séance, Construire un bloc, Importer un programme, tes dernières séances.
- **Le programme de base sort de l'app** (Q60) : `grimpe.py app` fabrique `programme-AAAA-MM-JJ.json`, à importer via Programme › Options › Importer un programme…. Même programme : les séances notées reprennent leur place ; autre programme : journal gardé. Un rappel dans « À régler » tant que ton programme n'est pas réimporté.
- Plus rien de propre à un grimpeur dans l'app : textes d'aide neutres, carte « bloc refait » retirée (le modèle reste dans l'assistant).
- « Tout effacer » ramène au premier lancement.
- Document version 10 (profil, programme de base, début du journal). Un carnet déjà utilisé ne revoit pas l'accueil.

## 8.58 — feux verts plus justes, séances aux cotations de ta salle, outils d'audit
- **Feux verts** (A28) : la réussite (%) se mesure sur les **4 dernières semaines** ; les essais et les blocs différents comptent toujours depuis le début du bloc. Les échecs des premières semaines ne pèsent plus jusqu'au bout. Le critère l'indique (« · 4 dern. sem. ») ; aussi pour l'avancement des jalons du grand objectif.
- **Séances générées aux cotations de ta salle** (A29) : l'assistant ne propose plus de cotation que ta salle n'a pas (plus de « 6A » à Verviers : la pyramide passe par 5+ puis 6A+). Vaut pour les nouveaux blocs et les blocs que tu modifies dans l'assistant ; « Partir du bloc précédent » choisit aussi le cran suivant parmi les cotations de la salle. Les blocs déjà créés ne sont pas réécrits (leurs séances faites gardent leurs étapes).
- **Thème sombre** : la carte du grand objectif prend l'ocre foncé du thème clair, pour un texte blanc lisible (relevé par le nouvel outil d'audit).
- **Outils d'audit** (A30, sur le PC seulement) : `tests/navigateur/audit/` — `controle.py` (captures clair et sombre de tous les écrans, contrastes, formes) et `annee.py` (une année de séances fictives : temps de rendu, taille de la sauvegarde).

## 8.57 — toutes les cotations dans l'échelle de ta salle
- **Harmonisation des cotations** (H55, « harmonise tout ») : partout où l'app affiche une cotation, c'est d'abord celle de ta salle de référence (Verviers en bloc), l'échelle de l'app à côté quand il y a la place (« 4 · ≈ 5+ »), seule dans les titres, tuiles et graphiques (« B 4 »).
  - Plan de séance : « Essai sur Projet : bloc 5 · ≈ 6A+ », « Bloc 4 · ≈ 5+ », aussi « voie » et « Dévers en … » ; une cotation que la salle n'a pas prend la plus proche au-dessus (plan, objectifs).
  - Feux verts, objectifs secondaires (« Dévers en 4 »), critères (« Réussite en bloc 5 en vertical ») : Progrès, fiche du bloc, assistant, Programme.
  - Progrès : niveau consolidé, tuile Niveau, courbe, détail par cotation, meilleures cotations ; Historique : pyramide, jalons, courbe par mois. Pour ces comptes, une cotation venue d'une autre salle reste dans l'échelle de l'app (elle n'est pas arrondie).
- Les comptes restent faits dans l'échelle de l'app, toutes salles confondues : rien ne change dans tes données.

## 8.56 — journal gardé, grand objectif et jalons, cotations de la salle
- **Le journal ne dépend plus du programme** (N15, étape 1 du chantier « Journal et entraîneur ») : chaque séance notée garde une copie de la séance prévue ; un nouveau programme n'efface plus tes séances ni tes mesures (seules les modifications de l'ancien plan repartent de zéro). Rien ne change à l'écran. Document 9 : la conversion se fait toute seule au premier lancement.
- **Grand objectif** (N20, maquette validée) : en tête de Progrès, « Grand objectif · bloc 7 · voie 6b », le détail et les jours restants, la frise des jalons B1 → B5 (un par bloc d'entraînement) et le jalon en cours avec ses jauges. Fenêtre : cartes Bloc et Voie en cotations de ta salle, puis la liste des jalons, modifiables. Encadré « Jalon n sur N du grand objectif » en tête de la fiche du bloc et à l'étape 2 de l'assistant. L'ancien objectif de saison devient le grand objectif. Export CSV : `jalons.csv` (une ligne par jalon).
- **Cotations de la salle** (N19) : le plan écrit « Bloc 5 · ≈ 6A+ » au lieu de « Bloc niveau 6A » (qui n'existe pas à Verviers : la plus proche au-dessus) ; feux verts et jalons en cotations de la salle (« Bloc 5 consolidé ») ; à l'étape 2 de l'assistant, une cotation que la salle n'a pas est grisée (« 6A · pas à Verviers »).

## 8.55 — retours du 7 décembre
- **Bilan** : « Relier à un bloc » et « Réussites : aisance » réunis en une seule section repliée, « À compléter » (« 2 à relier · 3 aisances ») (R106) ; les blocs proposés pour relier sont les tuiles habituelles, 5 par ligne (R104).
- **Programme** : le bouton « Fiche du bloc » prend toute la largeur, avec son détail dedans (R102).
- **Noter seulement** : le bouton Repos est plus petit (R103) ; la fenêtre « Autres… » montre les blocs 5 par ligne.
- **Progrès et partout** : un résumé long passe sous le titre de sa section, à droite (« À travailler », « Repos par défaut »…) (R105).
- **Bibliothèque** : catégories repliables dès qu'une famille en a deux (Endurance comprise), routines repliées par genre (E20).
- **Corrections** : filtres Tout / Semaine / ★ et ✓ / ✗ / ○ du mur remplis jusqu'en bas (B24) ; en séance guidée, le titre d'une étape à venir n'est plus coupé (R107).

## 8.54 — Progrès plus lisible, Bibliothèque rangée
- **Progrès** : les tuiles-onglets reviennent à 2 par ligne, plus grandes, avec leur valeur et une ligne de détail complètes (R100) ; le conseil est tout en haut, au-dessus de l'objectif (R101).
- **Bibliothèque** : dans une grande famille (Technique, Méthode, Renfort, Soin), chaque catégorie se replie (« Pieds 11 › ») (E17) ; dans une catégorie, les fiches sont rangées par niveau, Débutant puis Intermédiaire puis Avancé (E18) ; les routines sont rangées par genre (E19). La recherche et les filtres montrent toujours tout, déplié.

## 8.53 — fiches de la Bibliothèque éclaircies
- **Dose** et **Réussi quand** dans les 123 fiches, en tête, sous le but : combien en faire (blocs, passages, répétitions, repos) et à quoi tu vois que c'est réussi (E12, E13). Deux nouvelles colonnes dans Programme.xlsx (feuille Exercices) ; grimpe.py les lit et les reporte ; l'éditeur d'une fiche les propose.
- **Sur quoi** (mur, niveau) en tête du « Comment faire » quand il manquait (E14) ; **erreurs fréquentes** complétées à deux ou trois (E15).
- **Mots de la grimpe** : un lexique de 21 mots dans l'Aide ; en bas d'une fiche, « Mots : Carre ⓘ, Profil ⓘ… » donne la définition, et « Voir aussi » ouvre les fiches citées (E16).

## 8.52 — lisibilité sur la moutarde, Progrès en tuiles-onglets
- **Programme** : « Aujourd'hui » dans une carte claire cernée, « Ton programme » sur un panneau plus soutenu (R90, choix 1a).
- **« ▶ Noter seulement »** en blanc sur la couleur de l'activité, un ton plus clair que Commencer (R92).
- **Noter seulement** : « Je suis à : » sur une ligne basse (R93) ; « Passages de la séance » tout en bas, rien ne bouge en notant (R94) ; « + Bloc » / « + Voie » comme dans la salle (au lieu de « + Nouveau ») ; repos à l'appui long dans une liste, de 1 à 20 min puis 25, 30, 45, 60 (R96).
- **Correction** : le bouton « Arrêter » redevient « Repos » quand on arrête ou passe le chrono avant la fin (B23).
- **Progrès** : l'objectif sur trois lignes courtes (R97) ; les 4 tuiles sont les onglets — Niveau, Semaine, Corps, Historique — avec leur chiffre clé (H51) ; le conseil se déplie sur place avec « Voir dans … › » (R98).
- **Replier une section replie ce qu'elle contient** : on la retrouve fermée en la rouvrant, partout (R99).
- **Couleurs** (thème clair) : cartes détachées du fond par un trait plus marqué et une ombre légère ; salles plus soutenues (une couleur déjà choisie suit) ; familles de la Bibliothèque et sections de Réglages, Sauvegarde et Aide de nouveau en couleur ; listes déroulantes de nouveau avec leur › (perdu en 8.50) (H52, H53, H54).
- **Contrastes** : durées et « × n » de la suite du plan (presque invisibles), « 0/20 » de la frise, ✗ d'une séance sautée, › de la carte du jour, cases vides, tuiles de Progrès en sombre.

## 8.51 — Noter seulement : couleur, symbole, repos
- **« ▶ Noter seulement »** : le symbole de Commencer (ça lance aussi le temps de la séance) et une couleur plus proche de Commencer (fond plus soutenu de la couleur de l'activité, texte foncé), sur la carte du jour et en bas de la séance (R86).
- **Repos en Noter seulement** : un bouton « Repos 3 min » entre le temps et les passages ; un appui lance le repos de Réglages › Repos (le temps restant s'affiche comme en séance guidée), un second l'arrête, un appui long choisit 1 à 5 min (R88).

## 8.50 — Grimpe libre, Options au centre, moutarde, objectif en tête
- **Grimpe libre** (ancien « Hors séance ») : un passage ajouté avec une date (fiche d'une voie › Historique, ou « + Passage ») va **dans la séance de voie ou de bloc faite ce jour-là**. S'il y est déjà noté à la même cote et au même résultat sans bloc précis, il y est **relié**, pas ajouté : rien n'est compté deux fois dans le bilan ni dans Progrès. Si la séance du jour était prévue mais pas faite, l'app demande : la marquer faite avec ce passage (par défaut), ou le garder à part. Sans séance ce jour-là, il reste en Grimpe libre (R83, Q17, Q18).
- **Grimpe libre** : « Ranger dans la séance de ce jour » et « Tout ranger » pour les anciens passages d'un jour de séance ; jamais automatiquement.
- **Passages de la séance** remplace « Mes blocs du jour » : une liste repliée pour corriger ou supprimer un passage ; les tuiles et les lignes de cote suffisent pour noter (R81).
- **Bilan** : les réussites (aisance) se replient comme « Relier » : « Réussites : 3 à préciser › » (R82).
- **Options, le lieu central des modifications** (H50) : Programme (Modifier une semaine…, Modifier un bloc…, R84), Mur (+ Secteur, Modifier un secteur…), Salles (+ Nouvelle salle), Bibliothèque (+ Exercice), Grimpe libre (+ Passage, Tout ranger), Progrès (Objectif de saison…, Mesures de la semaine…). Les ✎ restent sur chaque élément comme raccourcis.
- **Fiche du bloc** : un vrai bouton sous la jauge du bloc (R85a) ; aussi dans Options › Modifier un bloc.
- **Moutarde ajustée** (thème clair) : fond et cartes moutarde clair, en-têtes de section et rail de la frise un ton plus soutenu, ocre plus foncé et plus lisible, texte un peu plus épais ; rappels et consignes en blanc cerné d'ocre ; phases Base et Respiration plus soutenues ; tuiles jaunes et blanches avec un contour marqué (H45, H47, H48). Le thème sombre ne change pas.
- **Pastilles de couleur cernées**, la choisie avec un double anneau (H49).
- **Objectif de saison** : une grande carte en tête de Progrès, avec sa jauge, « X réussis sur Y essais » et les jours qui restent ; sans objectif, une invitation « + Fixer » (R79).

## 8.49 — retours du 5 décembre : tuiles, bilan unique, menus rangés
- **Tuiles des blocs et voies, une seule forme partout** (mur, Noter seulement, séance, bilan) : 5 par ligne ; ligne 1, la cote à gauche et l'inclinaison à droite ; la marque ✓ / ✗ au milieu du bord du haut, à cheval, loin des noms longs ; dans « Je suis à : », la tuile ne répète plus le secteur (R73, R75).
- **« Noter seulement »** a la couleur de l'activité, en clair, à côté de « Commencer » (carte du jour et séance) (R74).
- **Mes blocs du jour** se déplie : toute la séance avec l'heure et ✎ pour corriger ; la carte « Aujourd'hui » disparaît de Noter seulement (R76).
- **Un seul bilan** pour toutes les séances (« À préciser » et « Bilan complet » réunis) : relier (replié), une ligne par réussite avec Facile · Correct · Arraché (ce qui a été noté pendant la séance est replié), « 1re fois ▸ » pour Comment ?, effort, douleur, forme, « Ce que j'ai appris », « En gros » et « Heures » repliés (R77, R78).
- **Menus rangés** : Options du Programme réduit à « + Séance » et « + Nouveau bloc » ; « ✎ Semaine » en bas d'une semaine ouverte ; « Hors séance » devient une tuile de Plus ; l'éditeur du plan s'ouvre par Options › Modifier le plan (A26).
- **Fiche du bloc** : en tête d'un bloc construit, tout ce que tu as saisi dans l'assistant, avec « ✎ » pour revenir à la bonne étape (N14).
- **Icônes des menus en couleur**, selon ce qu'elles touchent (H46).
- **Mesures** : une ligne d'aide sous chaque test ; « Genou contre le mur » expliqué pas à pas (E11).
- **Corrigé** : « Hors séance · 1 passage › voir » ouvrait une liste vide quand le passage avait été noté sur une voie de salle (B22).

## 8.48 — séance légère : noter vite, compléter après
- **Noter seulement** (séance accompagnée) :
  - **Mes blocs du jour** : tes 3 derniers blocs ou voies, ✓ · ✗ pour un essai de plus en un appui (R65) ;
  - **Je suis à :** le secteur où tu es ; ses tuiles s'affichent directement (R68) ;
  - **une tuile se note sur place** : ✓ · sec · ✗ dessous, sans fenêtre ; juste après, 5 secondes de puces pour la cause, l'aisance ou le nombre de sec, à ignorer si tu veux (R64) ;
  - plus aucun message après un passage (R69) ; boutons ✓ · ✗ d'au moins 40 px (R70) ;
  - **« À faire · 2/7 › »** remplace « Plan › » : la liste du jour, sans quitter Noter seulement, sans étape en cours ni chrono ; un appui déplie, la case coche, dans l'ordre que tu veux ; une routine se déplie pour cocher ses exercices ; « + Autre exercice » ajoute une fiche de la Bibliothèque (R59, R60) ; la cote d'un exercice déplié passe en tête de l'écran Noter (R67).
- **Suivi des exercices** : une étape cochée à la main en Noter seulement compte « faite », comme un exercice ajouté puis coché (Q5).
- **À préciser** : un passage noté sans bloc précis se relie à un bloc de la salle, dans l'ordre de la séance avec l'heure, les blocs probables d'abord (R66).
- **Séance guidée** :
  - « Suivante › » devient **« Plus tard › »** : l'étape reste à faire ; après la dernière, le bouton propose les étapes laissées (« Laissée : 3 › ») ; **« Reprendre »** sur leur ligne (R61, R62) ;
  - une routine se coche **dans l'ordre que tu veux** : le numéro de chaque sous-étape est une case (Q12) ;
  - comme en Noter seulement : tuile notée sur place avec les puces, pas de message, boutons de 40 px.
- **La frise** se lit sur toutes les activités : elle est posée sur un rail clair (le rouge « effort » disparaissait sur le bandeau Bloc) ; une étape faite est atténuée, avec ✓.
- **« plus tard » / « sautée »** se lit à nouveau sur le panneau blanc du plan (il était blanc sur blanc).
- **Programme** : dans le bloc en cours, les semaines passées se replient en une ligne « ✓ Semaines 1 à 5 » ; un appui les déplie.
- **Réglages, Sauvegarde et Aide en couleurs**, comme la Bibliothèque : chaque section a sa teinte (prises parmi les couleurs de l'app), en clair et en sombre.
- **Progrès › À travailler** : quand la cause d'échec la plus fréquente ne repose que sur un seul échec expliqué, l'app le dit.

## 8.47 — suivi sur des mois et une année, suivi des exercices
- **Progrès › Historique** (nouvel onglet, ocre), puces Mois · Année et ‹ › pour changer de période :
  - **Mois** : bilan (séances faites sur prévues, temps d'escalade par discipline, essais, réussite) avec ▲ ▼ par rapport au mois d'avant (N7) ; pyramide des réussites des 3 derniers mois, bloc ou voie (N4) ; jalons calculés tout seuls (N5) ; exercices faits ; journal (N11) ; « Exporter le mois (CSV) » ;
  - **Année** : bilan comparé aux 12 mois d'avant, niveau consolidé du début à la fin (N7) ; niveau par mois avec la meilleure réussite, sur fond de blocs, pauses et douleurs (N3) ; calendrier d'une case par jour (N6) ; réussite par inclinaison et par trimestre (N12) ; douleurs mois par mois (N9) ; mesures en courbes (N8).
- **Mon objectif** (N10) : une ligne sous les tuiles ; texte, discipline, cotation visée et date ; jauge = réussite sur la cotation ces 8 dernières semaines, jusqu'au seuil d'un niveau consolidé.
- **Exercices faits et maîtrisés** (N13) : dans chaque fiche, « Mon suivi » (À découvrir · Essayé · Réussi · Maîtrisé, « + Fait aujourd'hui », nombre de fois et dernière date). Une étape « ✓ Fait » en séance guidée qui cite la fiche compte aussi, pas « Noter seulement » ni les voies. Bibliothèque : l'état sur chaque ligne et un filtre « Mon suivi ».
- **Bilan de séance** : « Notes » devient « Ce que j'ai appris » (une phrase facultative), visible sans déplier ; elle remplit le journal.
- **Export CSV** : 8 tableaux (nouveau : `suivi_exercices.csv`).
- **Bandeau Bloc plus foncé** (#C9483B) : son petit texte blanc se lit mieux (A22b, contraste 4,7:1 au lieu de 3,4:1).
- Document version 8 (objectif de saison, suivi des exercices), migration automatique.

## 8.46 — feuille de style rangée, tuiles du mur de même hauteur
- **Salles** : toutes les tuiles du mur ont la même hauteur ; celles dont la cote de la salle est celle de l'app (Malmedy) étaient plus basses que celles de Verviers (R58).
- **Ménage de `style.css`, sans changement visible** : 154 sélecteurs visant des classes qui n'existent plus et 326 déclarations recouvertes plus loin par le même sélecteur ont été retirés (180 → 158 Ko). Vérifié en comparant pixel par pixel 104 captures (26 écrans et fenêtres, clair et sombre, données de test et données réelles) avant / après : seules restent les petites variations de lissage déjà présentes entre deux captures identiques.

## 8.45 — harmonie et simplicité (audit du 2 décembre 2026)
- **Couleurs et boutons plus cohérents** :
  - « Commencer » de la carte du jour a la couleur de l'activité, comme dans la séance ;
  - « ↶ Annuler » en haut à droite est neutre (contour) et n'apparaît que s'il y a quelque chose à annuler ;
  - un seul bouton plein par fenêtre (Nouvelle voie, À régler, fenêtre après une réussite : « Fermer » neutre) ;
  - plus de bord épais à gauche (À régler, rappels, conseils) : contour complet ;
  - la forme se montre en points vert / orange / rouge (plus d'émojis) ;
  - les listes déroulantes ont toutes la même forme de ligne, avec ›.
- **Séance** :
  - la salle est un mot dans la ligne sous la frise (« Verviers ▾ »), plus une liste pleine largeur ;
  - l'aperçu d'une étape à venir se lit (il était blanc sur gris) ;
  - les ronds de passages n'apparaissent qu'une fois la séance commencée ;
  - « Reprendre la séance » passe dans Options ;
  - plus de message « Aucune sauvegarde » par-dessus l'écran de fin (la ligne du Programme suffit) ;
  - **durée d'une étape reliée à une fiche** : la durée de la fiche vaut pour l'exercice entier (« 3× Déplacement dynamique contrôlé » : 14 min au lieu de 34).
- **Fenêtres** :
  - après une réussite : l'aisance d'abord, « Comment ? » sur une ligne qui se déplie ;
  - nouvelle voie : le résultat en puces (Pas encore · ✓ Réussi · ✗ Échec), puis un seul bouton « Créer » ;
  - « À régler » : une ligne par élément, qui se déplie ;
  - inventaire rapide : titres des colonnes Niveau · Couleur · Nombre ;
  - éditeur de séance : Clé et Genre sous « Avancé ▸ » ; le nom d'une routine n'est plus coupé.
- **Programme** : dans la semaine en cours, l'étiquette de la phase s'écrit en entier (plus de « Constr… »).
- **Salles** : filtres Voies · Blocs et ✓ · ✗ · ○ sans « Tout » / « Tous » (rien d'allumé = tout) ; un secteur vide dit « vide » ; un peu plus d'air entre les tuiles ; l'aide d'« En bref » sur une ligne.
- **Progrès** : la douleur et le conseil tiennent chacun sur une ligne ; « Charge par semaine » montre les 12 dernières semaines (les récentes étaient cachées hors de l'écran) ; « Meilleure cotation » montre les 8 dernières semaines, la plus récente en haut (« Tout voir »).
- **Bibliothèque** : un seul badge par ligne ; le niveau et la durée en petit texte gris.
- **Lisibilité** : contrastes renforcés avec des teintes plus foncées des couleurs existantes (✓ des étapes, pastilles et frise d'échauffement et « facile », carte du bloc en cours, ↑ de Progrès, « + Voie »).
- **Plus** : la « dernière erreur » d'une ancienne version n'est plus affichée.
- Aides raccourcies (Nouvelle salle, secteurs, inventaire, pause, Réglages › Repos).

## 8.44 — plus compact, et une bibliothèque plus complète
- **Programme, « Aujourd'hui » deux fois moins haut** : la sauvegarde tient sur une ligne avec son bouton « Sauvegarder » (✕ pour plus tard) ; « À régler » sur une ligne ; la séance du jour en une ligne, avec Commencer et Noter seulement plus petits et « Ensuite : » dessous.
- **La jauge du bloc** est plus fine (8 px), toujours violet foncé.
- **Séance : les consignes en une ligne** (« Consigne : début du texte… ») ; un appui déplie le texte complet. Le nom de l'activité n'est plus répété sous le choix de la salle.
- **Salles** :
  - le ✓ / ✗ / ↑ d'une voie est un petit badge sur le coin de la tuile : il ne cache plus le symbole vertical / dévers (salles en cotation officielle comme Malmedy) ;
  - boutons plus petits (+ Voie · + Secteur · Échelle, ✎ et + des secteurs) ;
  - les états en puces : Tous · ✓ · ✗ · ○ avec leur nombre ; l'aide sur une ligne.
- **Bibliothèque** (123 exercices au lieu de 109) :
  - **14 nouvelles fiches** : « Tomber en bloc (réception) » ; 9 fiches Intermédiaire pour le bloc (Talon-pointe, Pieds sur volumes, Gainage au mur, Compression, Genou coincé, Lire le bloc en mimant, Bloc par morceaux, Flash, S'habituer à la hauteur) ; 2 dynamiques douces (Élan des hanches, Petit dynamique pieds au mur) ; 2 tests (Bloc de référence, Planche chronométrée) ;
  - chaque fiche a sa **durée**, un **« Plus difficile »**, et souvent un **« Ensuite : »** vers la fiche qui suit ;
  - **« À partir de : … »** est affiché, avec « pas encore » si ce moment n'est pas arrivé (sans rien bloquer) ;
  - **filtre Discipline** (Bloc · Voie · Hors mur) à côté du niveau ; la recherche fouille aussi sécurité, erreurs, plus facile et plus difficile ;
  - l'éditeur propose toutes les disciplines, « Plus difficile » et « Ensuite ».
- **Programme.xlsx** : la feuille Exercices a trois colonnes de plus (Durée (min), Plus difficile, Ensuite) et 14 lignes. **Remplace celui de ton PC.**

## 8.43 — Programme plus clair
- **Correction (B16)** : la fenêtre rapide d'une voie plantait (« iso.slice ») quand la voie n'avait que des passages « date inconnue ». Elle affiche maintenant « date inconnue ».
- **Programme, en haut « Aujourd'hui »** :
  - les rappels (séance d'hier, séances sans nouvelles, À préciser, sauvegarde, bloc refait, bilan de bloc, mesures) sont réunis en une ligne **« ⚠ N à régler »** ; un appui ouvre les cartes dans une fenêtre. La sauvegarde reste en entier si elle date de plus de 7 jours (ou s'il n'y en a jamais eu) ;
  - **la carte du jour** a ses boutons **Commencer** et **Noter seulement**, et dessous **« Ensuite : »** la prochaine séance.
  - la barre « Cette semaine · Prochaine · + Séance » disparaît : « + Séance » et « Cette semaine » sont dans Options.
- **« Ton programme »** : un titre et un panneau beige séparent les blocs de ce qui précède ; plus de titres « Avant » / « Après ». Le bloc en cours garde sa carte ocre et la ligne de temps des semaines ; plus d'« À faire » dans la semaine (il est dans « À régler »).
- **La jauge du bloc** est remplie du violet foncé de l'en-tête au lieu du vert : on la voit sur l'ocre.

## 8.42 — clarté
- **Séance : le plan reste dans la carte.** Quand tu commences, rien ne se détache : le temps, l'étape et la frise remplacent les boutons de départ, et le plan reste en dessous, dans son ordre. Les étapes passées restent à leur place (✓ faite, ⤼ sautée) ; au-delà de 3, les plus anciennes se replient en une ligne. L'étape en cours se déplie à sa place.
- **Les couleurs des étapes se voient** : le plan est sur un panneau blanc, chaque étape a une pastille pleine de sa couleur (plus de bleu sur bleu ni de rouge sur rouge).
- **Commencer et Noter seulement en bas de l'écran**, sous le pouce, comme ✓ Fait et Suivante pendant la séance. Sautée et Déjà faite en petits boutons. (Corrige aussi le décalage de « Commencer ».)
- **Pas de carte Consignes** quand la séance n'en a pas. La carte affiche la phase (« B1 · S3-4 Construction ») au lieu de répéter le type.
- **Après la séance**, la même carte : la durée, le résumé (étapes, effort, douleur, réussites), ✎ Bilan, puis le plan.
- **Noter seulement** : le temps et le nombre de passages en grand ; « Aujourd'hui » replié tant qu'il n'y a aucun passage.
- **Programme** :
  - le bloc en cours : titre sur une ligne, semaines et objectif dessous, une jauge lisible « 6 / 24 séances » ; toujours ouvert en arrivant ;
  - une ligne de temps dans le bloc : ✓ semaines passées (avec « ? 2 » s'il reste des séances sans nouvelles), ● en cours, ○ à venir ;
  - l'étiquette de chaque semaine prend la couleur de sa phase (les couleurs de l'assistant) ;
  - « Avant » et « Après » encadrent le bloc en cours : bloc terminé en gris avec ✓, bloc à venir « dès le… » en pointillés.
- **Salle** : les secteurs encadrés, avec un en-tête teinté ; le nom et le symbole d'inclinaison, le résumé dessous (plus de nom coupé) ; une barre collée en haut, **+ Voie · + Secteur · Échelle** (les équivalences dans une fenêtre).
- **Progrès** : de vrais onglets reliés à leur panneau, chacun avec sa couleur et son icône, un compteur sur Corps s'il y a une douleur récente ; on glisse sur le panneau pour changer d'onglet.
- **Harmonisation partout** :
  - les sections ordinaires (Réglages, Sauvegarde, Aide, En bref…) sont blanches avec un trait gris : l'ocre est réservé aux consignes et aux rappels ;
  - un seul style de carte, le contour complet (plus de bord épais à gauche) ;
  - le bouton principal est réservé à ce qui enregistre (Fermer et OK sont neutres) ; un bouton désactivé est gris ;
  - chaque ligne de menu a son icône ; les écrans vides ont tous la même présentation ;
  - « Forme (facultatif) » dans le bilan ; la tuile de la fiche d'une voie s'agrandit selon la cote ;
  - une même taille de pastille de couleur pour les étapes et les icônes de section.
- Correction : un message posé sur une fenêtre ne s'étire plus sur tout l'écran quand la barre du bas est affichée.

## 8.41 — harmonisation, Progrès en onglets
- **Séance** :
  - « Commencer » et « Noter seulement » ont la même taille ;
  - après ✓ Fait ou Suivante, l'écran place l'étape en cours juste sous l'en-tête ;
  - les étapes passées tiennent sur une ligne fine (« ✓ 1 · ⤼ 3 sautées ▸ ») ;
  - la consigne n'est plus répétée dans l'étape : les consignes sont seulement en haut ;
  - la suite tient sur une ligne par étape ; « ✎ Plan » est un petit bouton ;
  - les messages restent 3 s (5 s avec un bouton) et disparaissent dès qu'on touche ailleurs ; avec le chrono en plein écran, ils ne cachent plus le ✕ ;
  - la bande « En cours » est plus courte : « Bloc · 3/7 · 42 min ».
- **Le plan se modifie dans un écran à part** (‹ pour revenir), avec son titre dans l'en-tête : il défile normalement sur l'iPhone.
- **Fiches d'exercice** : dans une routine (échauffement, routine maison), le nom d'une sous-étape qui a une fiche s'ouvre avec ⓘ, et un appui sur une ligne montre ce qu'il faut faire. 8 nouvelles fiches (Mobilité articulaire, Élévations en Y, Fente basse, Étirement des pectoraux au mur, Étirement des avant-bras, Étirement des ischio-jambiers, Position de l'enfant, Mobilisation des orteils) ; les routines citent leurs fiches (Rotations externes, poignets, mollets…).
- **Progrès en onglets** : en haut, les 4 tuiles et le conseil en une ligne ; dessous, **Niveau** (niveau, feux verts, projets, meilleures cotations), **Semaine** (forme, charge, à travailler, prochaine séance dure), **Corps** (douleurs, mesures). Le dernier onglet est retenu ; une tuile ouvre le bon.
- **Retour au bon écran** : une séance ouverte depuis Progrès (« Prochaine séance dure ») ramène à Progrès avec ‹.
- **Programme** :
  - les trois boutons du haut ont la même forme ;
  - le bloc en cours est mis en évidence (en-tête ocre lisible, « en cours ») ; les blocs passés et à venir tiennent sur une ligne ;
  - « Semaine 2 · en cours », « Semaine 3 · 23/11 » ; « Appui long : options » sous la bande des jours ;
  - cartes du haut : un seul style de bouton principal, « Plus tard » partout pareil, phrases plus courtes (« Faite » au lieu de « Faite → bilan »).
- **Salles** : en-tête de secteur sur une ligne, ✎ et + plus petits, moins de blanc ; le mot du profil a quitté les tuiles (le symbole le dit).
- **Bilan** : « Effort » et « Douleur après » avec leurs bouts écrits sous l'échelle ; « + Cote » ; plus de phrase « Choisis l'effort ».
- **Plus** : sans petits titres en majuscules, symboles blancs lisibles dans les pastilles, version courte (le détail est dans Aide › Données).
- **Partout** : le bouton en haut à droite (Options ou Annuler) a toujours la même forme ; en-têtes de section de même hauteur.

## 8.40 — lisibilité
- **Consignes en évidence** : tout en haut de la séance, avant, pendant et après, dans une carte ocre avec leur nombre ; ouvertes avant la séance, repliées pendant. Repliées, l'étape en cours rappelle la consigne qui la concerne.
- **Chrono visible** : en haut de la séance, le temps total en grand, et « Étape 2/7 · 6 min / 16 » à droite. Le segment de l'étape en cours se remplit dans la frise, avec son temps quand il y a la place ; la bande « En cours » affiche aussi le temps de l'étape. La fin estimée est donnée avant de commencer (« fin vers 19:40 »).
- **Barre de progression de l'étape** : sous son titre, ce qui est noté sur ce qui est prévu, ou le temps écoulé pour une étape chronométrée.
- **Boutons harmonisés** : trois tailles (principal, secondaire, petit) et noms plus courts : « Noter seulement », « Déjà faite », « ✎ Plan », « + Cote », « + Nouveau », « Autres… », « Bilan complet ».
- **Semaine** : la bande des jours remplace la liste détaillée des séances. Sous chaque séance : sa durée (réelle si faite), le résultat (réussis/total), « bonus » ou « déplacée ». Appui : ouvrir ; appui long : le menu (bilan, déplacer, copier…). La semaine en cours est teintée, le jour du jour encadré.
- **Couleurs** : Progrès en tuiles teintées avec icônes, sections repliables avec en-tête de couleur ; même traitement pour Plus, la Bibliothèque et l'Aide.
- **Effort et douleur** : les échelles de 0 à 10 vont du vert au rouge.

## 8.39 — documentation, restauration annulable, app plus légère
- **LISEZMOI réécrit** : il décrit l'app telle qu'elle est ; l'historique des versions est dans ce fichier.
- **Annuler une restauration** : avant de remplacer tes données par une sauvegarde (fichier, texte collé ou GitHub), l'app garde une copie de ce qu'elle avait, à part, sur le téléphone. Juste après, le message « Sauvegarde restaurée » propose « Annuler la restauration » ; plus tard, le bouton est dans Plus › Sauvegarde › Fichier. Une seule fois : la copie est effacée quand on s'en sert.
- **Plus léger à chaque appui** : le document n'est plus mis en texte qu'une fois par geste (au lieu de deux), et l'évolution semaine par semaine, les feux d'il y a 28 jours et les phrases de Progrès ne sont calculés que quand Progrès (ou l'export) les lit, plus à chaque appui pendant la séance.

## 8.38 — la séance : le plan devient l'écran, et « Noter seulement »
- **Pendant la séance, le plan est l'écran** :
  - en haut, la séance (salle, temps, forme, frise) ;
  - les étapes faites ou sautées sont regroupées en une ligne (« ✓ 2 étapes faites ▸ »), un appui pour les revoir ou les corriger ;
  - l'étape en cours est dépliée à sa place, avec son détail affiché directement (plus de ⓘ), Repos ou Chrono, et les cotes à noter ; son titre prend toute la largeur ;
  - un échauffement (routine) montre ses sous-étapes en liste, celle en cours encadrée ;
  - la suite : une ligne par étape ; un appui l'ouvre en aperçu, avec « Y aller › » et « Fermer » ;
  - en bas, fixe : **✓ Fait | Suivante**, puis **Douleur | Fin de séance** (Fin de séance en contour rouge).
- **Noter seulement** (séance accompagnée) :
  - un bouton à côté de « Commencer », ou Options › « Noter seulement » en pleine séance ; « Plan › » revient à la séance guidée ;
  - pas de plan, de frise ni de minuteur : les cotes de la salle autour de ton niveau (✓ · sec · ✗ en un appui, voies dépliables), « + une autre cotation », et « Aujourd'hui » ouvert ;
  - ✓ sur une voie ne demande rien de plus ; les passages ne remplissent aucune étape.
- **À préciser** : à « Fin de séance », pour chaque réussite, Comment ? et l'aisance (seulement l'aisance pour une voie déjà faite), puis l'effort et la douleur. « Plus tard » termine la séance et laisse une carte « À préciser » dans le Programme ; « Bilan complet » ouvre le bilan habituel. Rien n'est perdu sans précision.
- Aide intégrée mise à jour ; nouveau parcours de test `tests/navigateur/seance.py`.

## 8.37 — corrections, après la revue du code et tes captures
- **Séance** :
  - corriger un passage ne le retire plus du compteur de la sous-étape (« 1/2 notés ») ;
  - modifier le plan d'une séance commencée garde « sautée » et l'avancement des routines sur la bonne étape ;
  - un exercice de grimpe fait une seule fois (« Point mort » sans « × 3 ») se coche dès le passage noté ;
  - à la dernière étape, « ✓ Fait » ouvre le bilan sans laisser de message par-dessus ;
  - l'échauffement ne propose plus une cote trop haute quand ton niveau est le plus bas de la salle ;
  - « Séance sautée » n'est plus proposé pendant une séance en cours ;
  - « Déjà faite → bilan » sur une séance prévue plus tard la date d'aujourd'hui (plus jamais dans le futur).
- **Temps de séance** : « 42 min · fin ≈ » avance tout seul. Les boutons du minuteur (−30, Pause, +30, Passer) et la bande « En cours » ne perdent plus d'appui.
- **Tuiles des lignes de cote** : grimpée aujourd'hui = un contour vert (rouge si échec), qui ne cache plus la cote ni le secteur.
- **« Comment ? »** : « À vue » est bien présélectionné après une réussite notée d'un appui.
- **Mode sombre** : dans « En bref », le bâton des prises noires et le rond « jamais essayés » se voient.
- **Feux verts** : ceux de l'ancien programme (projet en 5c, premier essai en 6a, projet de bloc 6A) sont retirés ; ce sont ceux de ton bloc qui comptent.
- **Bande « En cours »** : plus d'« étape 0/0 » sur une séance libre.
- **Fenêtre qui ne s'ouvre pas** : au lieu d'un panneau vide, un message avec « Fermer » ; l'erreur est notée en bas de Plus.
- **Données** :
  - la sauvegarde GitHub n'affiche plus « Sauvegardé » quand le dépôt est introuvable (nom mal écrit, jeton sans accès) : c'est signalé comme une erreur ;
  - si le téléphone refuse d'enregistrer (stockage plein), l'app le dit et propose d'aller à la Sauvegarde ;
  - le point rouge de l'onglet Plus tient compte de la sauvegarde GitHub.
- **Mise à jour** : le numéro de version de l'app fait partie de `sw.js` ; l'iPhone voit une nouvelle version même si `grimpe.py app` n'a pas été relancé.

## 8.36 — passages et compteurs d'étape
- **Étapes de grimpe reconnues** : un exercice dont la fiche est en Voie, Bloc ou « Voie et bloc » (Point mort, Traversée basse…) ; une sous-étape de routine qui parle de blocs, voies, grimpe ou traversée (échauffement comme retour au calme : « Grimpe douce »). Sans cote : ton niveau et celui juste en dessous.
- **Les passages font avancer le compteur** : « Deux blocs niveau 3 » → 2 passages (réussis ou non) font passer à la sous-étape suivante (« 1/2 notés » sous le titre) ; « 1 voie ou 2 blocs » = 2 en bloc, 1 en voie ; sur une étape à ronds (« Point mort × 3 »), chaque passage remplit un rond.
- **Un passage ne va que dans l'étape en cours** (si elle fait grimper dans cette discipline) ; sinon il compte dans la séance, sans remplir une étape à venir.
- **Contrôle des doigts, Vérifications croisées** : une seule étape (plus de « 1/3 ») ; les points s'affichent en liste sous le titre, un « ✓ Fait ».

## 8.35 — - **Échauffement** : chaque sous-étape décide. Sans grimpe (Mobilité articulaire…) : pas de lignes de cotes, seulement « + Noter un passage ». « Deux blocs niveau 3 », « Voie en 5a » : cette cote-là, dans l'échelle de la salle (ou les deux niveaux qui l'encadrent
- **Salle** : toujours à côté du titre de la séance, avant comme pendant.
- **Plan de séance** : « ✎ Modifier » à droite du titre, tout le temps.
- **Cohérence** : pas de bouton « Annuler » en haut de l'assistant (la flèche ‹ suffit) ; page « Hors séance » (même nom que l'entrée d'Options) ; « En bref » du mur avec son liseré ; Progrès › Niveau : « pas encore » en grand.

## 8.34 — séance plus lisible et plus compacte
- **Ordre de la carte** : en-tête (séance, chrono, forme), frise, **✓ Fait | Suivante** toujours à la même place, puis ce qui change d'une étape à l'autre (titre, Chrono/Repos et ⓘ à droite du titre, détail, rappel de consigne), puis la **salle** juste au-dessus des cotes, puis le **plan**. « Étape x sur 9 » est retiré (la frise le montre).
- **Plus compact** : boutons Fait/Suivante 48 px, Chrono et Repos en petit à côté du titre, lignes de cotes 40 px avec ✓ ✗ plus petits, outils sur une ligne, forme en simples emojis ; la durée reste collée au dernier mot du titre.
- **Cotes** : un vrai bouton « 15 blocs ▾ » (« Masquer ▴ ») pour voir les tuiles de la salle.
- **Couleurs** : plan de séance dans un panneau plus foncé, étapes en bandes plus claires ; plus de fond blanc dans la séance (détail ⓘ et détail d'étape en voile foncé) ; Consignes en ocre léger ; fenêtres (Options, bilan, noter…) et résumé en ocre très transparent.
- **Corrections** : message « Nouveau bloc » (et non « Nouvelle voie ») dans une séance bloc ; tuiles : « secteur 3 » en entier ; filtres du mur de même hauteur ; « Aujourd'hui » plus compact ; bande « En cours » moins haute.

## 8.33 — fin de l'audit
- **Boutons** : tous les « + … » ont le style Ajout (ocre clair) ; un seul bouton principal par écran ou fenêtre (« Faite › » des séances à régler et « Sauvegarder › » passent en secondaire/ajout).
- **Plus** : les entrées ont le même modèle que les autres cartes (pleine largeur, liseré, titre + résumé, icône sans carré). La carte de salle turquoise de « Salles » ne change pas.
- **Assistant** : une seule sortie, la flèche ‹ en haut (plus de « Fermer » en bas à la 1re étape).
- **Programme** : sous la bande des jours, le détail des séances de la semaine est replié (« ▸ Détail des 5 séances »).
- **Progrès** : la courbe du niveau consolidé vérifiée à l'écran (clair et sombre).
- Arrondis et hauteurs : unifiés partout, sauf, volontairement, la frise et les éléments ronds ou carrés de taille fixe (ronds, cases ✓, pastilles), qui seraient déformés.

## 8.32 — audit : style, organisation, séance allégée
- **Séance** : un seul élément blanc dans la carte colorée (« Suivante ›») ; lignes de cotes, outils et plan en voile translucide ; ✓ ✗ plus compacts ; cotes triées de la plus facile à la plus dure ; « Une autre cotation » en grille, un appui ajoute ou retire ; étape sans cote : une seule ligne « + Noter un passage ».
- **Corrections** : le message sur une fenêtre ouverte ne remplit plus l'écran ; bouton « mettre à jour » lisible en sombre ; titre du menu de séance au jour réel.
- **Style** : une seule échelle (7 tailles de texte, 3 arrondis, 2 hauteurs de bouton, 3 couleurs de résultat) ; « Grand affichage » agrandit tout ; rôles des boutons (principal, secondaire, + ajout ocre clair, danger, lien) ; filtres à 2–3 choix en segments ; « Aujourd'hui » sans double cadre ; textes explicatifs courts + « ▸ Pourquoi ? » ; contrastes du mode sombre.
- **Organisation** : « + Séance » à côté de « Cette semaine · Prochaine séance » ; Options du mur : « + Ajouter plusieurs voies… » (par niveau, ou une par une) ; écran sans action à lui : « ↶ Annuler » à la place d'« Options » ; onglet Salles : une seule salle → son mur ; « N séances passées sans nouvelles · régler › » ; éditeur de séance plein écran ; Calendrier dans Sauvegarde ; bilan : « Effort : à choisir ».
- **Progrès** : courbe du niveau consolidé (voie, bloc) dans « Niveau consolidé » ; douleur légère (≤ 3/10) en orange ; « Prochaine séance dure : Ven. 20/11 ».
- **Expérience** : la séance du jour s'ouvre toute seule à la première ouverture du jour ; rappel de sauvegarde après 3 séances (ouvre la page Sauvegarde, la sauvegarde elle-même ne change pas) ; jours de la bande de la semaine à toucher ; écran de fin de séance (durée, passages, meilleure réussite, feux verts). Le thème « Automatique (comme l'iPhone) » existe déjà dans Réglages › Affichage.
- La carte de salle turquoise de « Salles » ne change pas.

## 8.31 — retours de la première séance en 8.30
- **Programme** : « Prochaine séance » est un bouton à côté de « Cette semaine » (la vraie prochaine à faire) ; la carte « Aujourd'hui » ne montre que les séances du jour, y compris une séance faite en avance (« prévue ven. 20/11 · ✓ faite en 1 h 12 ») ; « semaine 1 » au lieu de « semaines 1 → 1 » ; l'en-tête ocre du bloc en cours remplit la carte.
- **Séance faite un autre jour** : datée du jour réel partout (titre, bilan), avec « prévue … ».
- **Routines** : leur genre vient de la bibliothèque (Contrôle des doigts = sécurité, Coudes après la séance = récupération) : bonnes couleurs, et plus de lignes de cotes pendant ces routines.
- **Étapes** : « Suivante » marque l'étape **sautée** (ou « 1/3 · arrêtée ») dans le plan et la frise ; « ✓ Fait » sur une étape de grimpe note un passage réussi (« ✓ Fait · 1/2 »).
- **Cote absente de la salle** (6A dans une salle 1–9) : les deux niveaux de la salle qui l'encadrent, avec leurs tuiles ; idem dans le bilan.
- Tête de la carte : nom, puis chrono et forme, puis la salle sur toute la largeur ; ⓘ fixé à droite du titre ; rappel de consigne seulement s'il n'est pas déjà visible ; étape « Essai sur Projet » : tes projets et ★ visibles d'office ; plan plus compact (ronds sur une ligne).

## 8.30 — séance plus lisible
- **Avant** : plus de cartes « Blocs » et « Plan de séance » : la **salle** se choisit dans une liste en tête de la bannière, le **plan** est dans la bannière (dépliable).
- **Pendant** : ce qu'il faut faire **maintenant** en grand ; ⓘ à côté du titre pour le détail ; « Guidée » devient **Chrono** ; **✓ Fait** (vert, à gauche) et **Suivante ›** (blanc, à droite) toujours à la même place ; les **cotes à noter sous les boutons**, leurs voies **repliées** (un appui sur la cote) ; le plan de séance d'origine en bas de la carte, replié ; une consigne qui parle de la cote de l'étape est rappelée sous le titre.
- **Correction** : à la dernière étape, l'app ne revient plus au début (« Terminer › » mène au bilan).
- « Aujourd'hui » : une carte repliée sous la séance (corriger, « + encore », après la séance « + Un passage oublié… »).
- **Options du Programme** : « Hors séance… » (la liste et « + Passage hors séance ») remplace les deux entrées.
- Mise à jour : si la feuille de style est restée d'une ancienne version (boutons blancs sur blanc), l'app vide son cache et se recharge une fois — jamais les données ; sinon elle le dit.

## 8.29 — Programme allégé, séance tout-en-un
- **Programme** : l'en-tête du bloc en cours en couleur de l'app ; un seul bouton « Cette semaine » ; **Options** : + Séance, + Hors séance, Passages hors séance, **Modifier une semaine…** (bloc et semaine en listes, raccourcis « Cette semaine » / « Semaine ouverte » : Mesures, Faire une pause, Copier · répéter) et **Modifier un bloc…** (Modifier, Retirer).
- **Nouvelle séance** : comme l'assistant, une ligne « libellé · réglage » de même largeur, listes déroulantes.
- **Séance – Maintenant** : le plan est dans la carte (étapes faites au-dessus, à venir dessous, un appui pour y aller) ; une étape répétée ou une routine se fait une fois après l'autre (« ✓ Fait · 2/3 », sous-étape affichée) avec « Étape suivante » toujours à part ; une étape de grimpe propose sa cote avec ✓ (sec) ✗ et les tuiles de cette cote (et de cette inclinaison), chaque passage compte (1/5 → 2/5), étape suivante d'elle-même quand tout est noté ; l'échauffement propose les cotes sous ton niveau.
- **Voies et blocs** (pendant la séance) : salle, Voie | Bloc, les cotes ajoutées, « Aujourd'hui ».
- Tuiles : le repère ✓ ↑ ✗ en haut, le secteur reste lisible.

## 8.28 — séance : une cote, ses voies dessous
- Chaque cote : une ligne (cote, puis ✓ · sec · ✗ toujours de même taille, pour une voie pas dans l'app), et dessous les **tuiles** de ses voies ou blocs en place, 5 par ligne : couleur, cote, ≈, **secteur** (et nom), repère ✓ ↑ ✗ ★, contour si grimpée aujourd'hui.
- Ordre : grimpées aujourd'hui, projets et « à essayer », puis par secteur ; au-delà de 10, « + N autres ».

## 8.27 — les « sec »
- Un « sec » est toujours **un seul passage** avec son nombre de repos : dans les lignes rapides, « sec » demande « Combien de sec ? 1 à 6 » (comme sur une pastille).
- Une voie arrivée en haut avec des sec, pas encore enchaînée, affiche **↑** (pastille, mur, fiche) au lieu de ✗ ; repères : « ✓ », « ↑ 3 sec », « ✗2 ».
- Taux de réussite inchangé : un sec compte comme un essai non enchaîné.
- Les petits boutons en bout de ligne ont aussi « sec » en voie.

## 8.26 — noter plus vite en séance
- **Voies et blocs** : en-tête sur une ligne (salle › et Voie | Bloc) ; une ligne par cotation avec les **pastilles des voies en place** (✓ réussie, ✗n projet, ★ à essayer) : un appui → Réussi / Échec, rangé dans l'historique de la voie ; petits ✓ ✗ en bout de ligne pour une voie pas encore dans l'app ; « + une autre cotation » · « + Nouvelle voie » · « Autre voie… » en petits boutons ; plus de lien « Voir tout le mur ».
- **Ligne de temps** en haut du bandeau dès avant le départ ; **consignes** repliées en une ligne (aperçu) ; **Forme ?** en émojis sur la ligne du chrono.
- **Couleurs** : Consignes en ocre, Voies et blocs à la couleur de la discipline, Plan de séance à la couleur de l'activité.

## 8.25 — équivalences partout
- **Consignes** toujours tout en haut de la séance, avant comme pendant.
- **Bilan** : la grille et « Une autre cotation » retrouvent la salle comme la séance (salle du jour ou habituelle) et montrent « 4 · ≈ 5+ ».
- **Passage hors séance** : la cotation se choisit sur l'échelle de la salle choisie (ou l'officielle).
- **Listes** (Aujourd'hui, Projets, hors séance, fiches) : « 7 · ≈ 6B+ » ; message des lignes rapides : « Réussi · 4 · ≈ 5+ · bloc déjà fait ».
- **Progrès** reste sur l'échelle de l'app, avec l'équivalent de ta salle habituelle entre parenthèses (« 5+ (salle : 4) »).

## 8.24 — harmonie
- **Séance commencée** : la carte « En cours » garde la couleur de l'activité ; ordre : Consignes (repliées) tout en haut, puis l'étape en cours, puis Voies et blocs, puis le plan.
- **Avant la séance** : « Sautée » et « Déjà faite → bilan » en petits boutons blancs sur le bandeau.
- **Lignes rapides** : colonne de cotation de largeur fixe, boutons tous de la même taille ; « 5 · ≈ 6A+ » sur une ligne (aussi dans le bilan).
- **Couleurs** : Réglages et Sauvegarde prennent la couleur de l'app (seul « Tout effacer » reste rouge) ; Progrès garde ses couleurs (chaque tuile a la couleur de sa section).
- Textes : « Bilan · Ven. 20/11 · Bloc » ; « Avant le bloc · passé » ; la forme se note « au début ou au bilan ».

## 8.23 — après le test complet « de zéro »
- **Écran** : correctif pour iOS 26 (titre et onglets qui se décalaient après le clavier) ; la barre « Cette semaine · + Séance · + Hors séance » est tout en haut du Programme.
- **Programme** : la semaine du programme de départ avant un bloc est à part (« Avant le bloc ») ; « Autre sport » s'affiche avec son nom (Vélo…) et le même gris partout.
- **Options** : n'y figure plus ce qui est déjà sur la page.
- **Assistant** : niveaux au format de la salle (« 4 · ≈ 5+ ») ; « B1 réussi ? » pour préparer la suite d'un bloc pas encore fini ; durée d'un exercice ajouté.
- **Thèmes** : pas deux fois le même thème dans un bloc, les moins utilisés d'abord.
- **Exercices** : « Durée habituelle » sur la fiche, utilisée pour estimer les séances, reportée dans Programme.xlsx (colonne « Durée (min) »).
- **Séance** : dans une salle avec voies et blocs, choix **Voie | Bloc** pour noter ; « + une autre cotation » ajoute une ligne aux passages rapides ; lignes rapides en bloc au format de la salle.
- **Bilan** : « Forme du jour » (si oubliée au début) ; grille au format de la salle, avec Voie | Bloc.
- Textes : « 1 voie », « Options › Modifier la salle », « bloc 6A+ » (et non 6a+).

## 8.22 — assistant plus souple, équivalences de cotation partout
- **Assistant de bloc** : objectif secondaire et fil rouge « Autre (à définir)… » (titre, séance, validation par case à cocher ou seuil) ; disponibilités par jour en liste déroulante avec « Autre sport… » (nom, durée, intensité facile/soutenue) ; case « séance bonus » par jour ; durée de séance et phase de chaque semaine en liste déroulante.
- **Fatigue** : un autre sport « soutenu » déclenche des alertes (veille ou lendemain de la séance dure, deux jours chargés d'affilée, trop de jours chargés pour le profil) et un conseil dans Progrès si la forme est basse.
- **Étape 5** : chaque chiffre explique d'où il vient (profil et phase), avec la valeur proposée, la fourchette conseillée et un avertissement hors fourchette. **Étape 6** : chaque feu vert a un conseil, et des alertes (non bloquantes) sur les seuils incohérents.
- **Plan B** (voie → bloc) : consignes équivalentes en bloc, plus les consignes de la voie.
- **Équivalences salle ↔ app** partout : tableau « Échelle de la salle » sur le mur, cibles de séance « 3 · ≈ 5 », Nouvelle voie, saisie des passages (lignes rapides, filtres, résultat « sans voie précise » sur l'échelle de la salle).
- **Progrès** : tuile « Escalade cette semaine » (heures de grimpe, hors course et autres sports) ; le conseil n'a un bouton que s'il mène ailleurs (prochaine séance dure) ; la ligne Forme est colorée.
- **Options allégé** : plus rien n'y double un bouton de la page (Programme : « + Séance » et « Aller à cette semaine » retirés, l'assistant seulement si sa carte est écartée ; séance : « Bilan » et « Séance sautée » retirés quand ils sont déjà sur l'écran ; mur : « + Secteur » retiré).
- **Cohérence** : barre fixe en haut de la Bibliothèque (recherche + « + ») et des Passages hors séance ; liens « ▸ Pourquoi ? ».
- Les blocs construits sont réécrits automatiquement à l'ouverture ; les séances déjà notées gardent leurs saisies.

## 8.21 — après la vérification de ta sauvegarde
- **Correction** : un exercice ajouté aux séances voie (ex. « Mousquetonnage efficace (tête) » dans B2 et B3) était aussi recopié avant « ## Voie », donc en double dans la voie et présent dans le plan B. Les blocs concernés sont réécrits automatiquement à l'ouverture (ou après une restauration) ; les séances déjà notées gardent leurs saisies.

## 8.20 — après le test du bloc 3
- **Niveau consolidé en bloc avec « + »** : en bloc, 5+ est un niveau à part entière (cotation Fontainebleau) ; en voie, 5b+ compte toujours comme 5b. Le bilan de fin de bloc et Progrès affichent donc « 5 → 5+ ».
- **Blocs terminés** : ils se replient d'eux-mêmes (ta mémoire d'ouverture repart de zéro à la fin du bloc).
- **Consignes dévers nouvelles** : « Proposer des thèmes nouveaux » (et « Partir de B… ») choisit aussi les consignes dévers parmi les exercices de la catégorie Dévers pas encore utilisés.
- **Exercices en double** : un exercice ajouté (ou mis en remplacement) qui apparaît déjà dans la même séance est signalé à l'étape Séances et au récapitulatif (un conseil, rien n'est bloqué).

## 8.19 — après l'audit
- **Programme en trois niveaux** : le bloc est une carte dont l'état se voit (en cours : bord ocre ; terminé : atténué, avec « feux 3/4 » ; à venir : pointillés), avec son titre et son objectif. Une ligne par semaine, la phase en pastille de couleur (Base bleu, Construction ocre, Respiration vert, Réalisation rouge, Décharge gris). « Modifier le bloc · Retirer » en bas de la carte.
- **Bilan de fin de bloc** : pendant 2 semaines après la fin d'un bloc construit, une carte montre les séances faites, le niveau avant → après et les feux atteints, avec « Construire le bloc suivant ».
- **Assistant : « Partir de B1 · … »** : mêmes jours, réglages et exercices ; niveaux mis à jour ; objectif suivant s'il est atteint, sinon le même ; consignes nouvelles.
- **Progrès** : la carte Conseil (icône, phrase, barre vers le prochain cap, « Voir le feu vert ») ; la forme sur sa ligne ; la tuile « Cette semaine » donne le temps grimpé sur le temps prévu (fini le « 0 ↓ moyenne 1363 »).
- **Corrections** : feux verts « 1/3 » dans la section alors que la tuile disait « 0/3 » (le garde-fou était compté) ; jauge des blocs sans les séances bonus ; la carte « Aujourd'hui » marque les séances bonus et montre aussi la prochaine vraie séance ; noms de secteur longs sur deux lignes ; les messages ne cachent plus les boutons du bas.
- **Export CSV** : 7 tableaux (en plus : blocs et leurs feux verts, tes fiches d'exercice).
- **Harmonie** : les actions sont des boutons (ajouter en ocre, retirer en rouge), les liens servent à naviguer ; petits titres en minuscules (sauf les groupes de Plus).

## 8.18 — - **Assistant au style de l'app** : les 7 étapes restent en haut, Précédent / Suivant en bas. Chaque réglage est une ligne « libellé ……… valeur › » ; un appui ouvre ses choix (puces, − / +) dans un cadre ocre, choisir referme. Les chiffres de chaque semaine se règlent en touchant la semaine
- **Objectif** : toutes les cotations, « + » compris (5+, 6A+, 5c+…). La pyramide et le volume restent sous l'objectif (objectif 5+ : pyramide 4+ puis 5, volume en 4+ et 5).
- **Jusqu'à 2 objectifs secondaires** : dévers, dalle / adhérence, endurance en voie, à vue, niveau en voie, gainage. Chacun ajoute son contenu dans la bonne séance et son feu vert (titre au bon niveau : « Dévers en 5 »).
- **Fils rouges** : hauteur, réceptions en bloc, mouvements dynamiques, **découvrir la tête** (cours avec un moniteur, tête simulée en moulinette en attendant, deux cases à cocher).
- **Exercices** : une fenêtre avec recherche et filtres (famille, niveau) pour ajouter (fois, quand, facile / effort, précision), remplacer ou choisir une consigne. Les consignes dévers ne sont plus mélangées aux exercices : elles ont leur propre liste, une par semaine.
- **Consignes de la semaine** sur toutes les semaines du bloc, et « Proposer des thèmes nouveaux » (exercices de technique pas encore utilisés dans tes blocs).
- **Feu vert libre** : « + Ajouter un feu vert » (un seuil sur tes passages — réussis différents, essais, réussite %, à vue — ou une case à cocher).
- **Programme** : Options n'a plus que 4 lignes ; Modifier et Retirer sont sur la carte du bloc construit. Le récapitulatif d'un bloc ajouté n'affiche plus « 0 → … ».
- **Programme** : la barre « Cette semaine · + Séance · + Hors séance » reste visible en faisant défiler ; « Cette semaine » ouvre le bon bloc même si un autre est déplié.
- **Bibliothèque modifiable** : « + Nouvel exercice », « Modifier » sur chaque fiche, « Rétablir la fiche d'origine », « Supprimer » pour tes fiches. `grimpe.py rapport` les reporte dans la feuille Exercices de Programme.xlsx (et renomme la fiche dans les séances qui la citent).

## 8.17 — - **Construire un bloc** (Programme › Options › « + Nouveau bloc (assistant) ») : 7 étapes — Départ, Objectif, Disponibilités, Phases, Séances, Feux verts, Récapitulatif. Chaque étape a son « Pourquoi ? » ; le guide complet est dans Aide › Construire un bloc. Les alertes (objectif à plus d'un cran, moins de 48 h après la séance dure, charge qui monte de plus de 10 points, pas de décharge, pas de garde-fou…) sont des **conseils** : « Suivant » et « Créer » restent toujours possibles, c'est toi qui décides
  - Profil **Débutant / Intermédiaire / Avancé** : il ne change que les valeurs proposées (essais, volume, suspensions courtes à partir d'Intermédiaire) ; tout reste modifiable.
  - Étape Séances : un tableau par semaine (essais à la séance dure, volume, dévers, voies, course), l'aperçu des séances, et les **exercices** par type de séance (dure, volume, voie, plan B) : retirer, remplacer par un exercice de la bibliothèque, ajouter (nombre de fois, précision, toutes les semaines ou une seule phase). La consigne technique de chaque semaine se choisit aussi.
  - Chaque séance voie contient son **plan B sans partenaire** (« Remplacement bloc ») : une séance bloc modérée, sans maximum.
  - Le bloc **remplace** les semaines choisies (les séances déjà commencées ou faites restent) ou s'ajoute **après** le programme. Options › Modifier (assistant) ou Retirer ; « Annuler » défait la création. Les séances du bloc se modifient ensuite comme les autres (⋯ › Modifier le plan).
  - Le récapitulatif compare, semaine par semaine, ce qui était prévu et le nouveau bloc (séances, temps estimé, essais sur l'objectif).
- **Ton bloc 1 refait** (« Le 5 en bloc ») est prêt : une carte en haut du Programme propose de le créer. Il remplace les semaines 2 à 8 ; la semaine 1 reste. Mar. course (bonus) · Mer. voie (plan B bloc) · Jeu. prévention (bonus) · Ven. séance dure · Dim. volume et dévers.
- **Feux verts du bloc** : Progrès suit les feux du bloc en cours (« Feux verts · B1 Le 5 en bloc ») : bloc 5 consolidé (≥ 10 essais, ≥ 70 %, ≥ 5 blocs différents), dévers facile (5 blocs 4 différents en dévers), hauteur (une case à cocher dans Progrès), garde-fou douleur ≤ 2/10 sur 4 semaines. Comptés depuis le début du bloc.
- **Séances bonus** : marquées « bonus », jamais dans « À faire » quand elles sont passées.
- **Export pour analyse (CSV)** : Plus › Sauvegarde › « Pour analyse · CSV ». Un zip de 5 tableaux (passages, séances, voies, mesures, douleurs), séparateur « ; », accents lisibles dans Excel. Fabriqué sur le téléphone (rien ne passe par Internet), notes incluses ou non, jamais le jeton GitHub. Sur PC : `python outil/grimpe.py csv Grimpe-analyse-….zip` → **Analyse.xlsx** (une synthèse par cotation + un onglet par tableau). La sauvegarde à restaurer reste le JSON.
- **Ouverture plus rapide** : la page vient tout de suite du cache, sans attendre le réseau (avant : jusqu'à 3 s). Le temps d'ouverture s'affiche en bas de Plus (« ouverture : 0,4 s »). L'assistant et l'export CSV ne sont chargés qu'à la demande.

## 8.16 — - **Programme** : chaque bloc (Bloc 1, Bloc 2…) est une carte repliable avec une jauge d'avancement (« 3/48 ») ; le bloc en cours est ouvert, ses phases (« S1-2 Consolider le 5b »…) en sous-titres. **« + Hors séance »** est dans la barre du Programme ; ces passages apparaissent dans leur semaine (« Hors séance · 2 passages ») et la liste complète est dans Options du Programme. Repères d'état partout : ✓ faite, ✗ sautée, ● en cours ou aujourd'hui, ? passée sans nouvelles
- **Progrès** : un tableau de bord de 4 tuiles (Niveau avec ↑, Feux verts, Charge de la semaine comparée à la moyenne, Projets) ; un appui ouvre la section. Une douleur récente (en cours ou de moins de 14 jours) s'affiche au-dessus en bandeau rouge. Dessous, une seule ligne « Conseil ».
- **Bibliothèque** : 6 familles repliables (Routines, Technique, Méthode, Endurance, Renfort, Soin) au lieu de 23 catégories ; les catégories deviennent des sous-titres.
- **Salles** : cartes compactes (nom, et « 8 voies · 2 blocs ») ; secteurs sur une seule ligne (« Mur 2 vertical ……… 7 blocs · 1 → 9 »), sans pastilles de couleur.
- **Inventaire rapide** : un rond de couleur par niveau ; les voies créées prennent cette couleur.
- **Voie sans couleur** : fond gris clair, bord en pointillés, lisible en clair comme en sombre.
- **Fenêtres** : chaque titre repliable est en gras sur sa ligne, son contenu ouvert dans un cadre à liseré ocre (Nouvelle voie, fiche, bilan). Pied de fenêtre : Annuler à gauche, le bouton principal à droite ; Supprimer à part, dessous.
- **Listes de niveaux** dans l'ordre de la salle, avec le nombre de voies (« 5a (3) »).
- **Barre du haut** : Options collé au bord droit ; dans une séance, la flèche « ‹ » seule ramène au Programme. Listes et champs à 44 px de haut.
