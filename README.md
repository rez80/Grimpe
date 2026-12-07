# Grimpe 9.01 — l'app d'escalade

Grimpe est une app pour iPhone (elle marche aussi sur Android et sur ordinateur) qui accompagne l'escalade en salle :
- **un grimpeur seul** y note ses séances et ses passages, suit sa progression (niveau consolidé, objectifs, historique) et peut se construire des blocs d'entraînement de 8 semaines avec un assistant ;
- **un grimpeur et son coach** s'échangent des fichiers : le journal d'un côté, le programme et les mots du coach de l'autre ;
- **un coach** suit plusieurs grimpeurs sur son téléphone, note pour eux pendant une séance de groupe et prépare leurs programmes.

Pas de compte, pas de serveur : l'app est une page web installée sur l'écran d'accueil (PWA), en HTML, CSS et JavaScript, sans dépendance. Elle fonctionne hors ligne, et toutes les données restent sur le téléphone (sauvegarde par fichier, ou dans un dépôt GitHub si tu l'actives). Sur le PC, un outil Python (facultatif) lit **Programme.xlsx** pour fabriquer un programme et produit le rapport **Suivi.xlsx**.

---

## 1. Ce que fait l'app

L'historique des versions est dans **CHANGEMENTS.md**. Ce guide décrit l'app telle qu'elle est aujourd'hui.

### Démarrer

- **Premier lancement** : quatre petits écrans — ton prénom (ou « Restaurer une sauvegarde » si tu changes de téléphone), ta salle (nom, bloc ou voie, échelle officielle ou propre à la salle), ton niveau en bloc et en voie (« je ne sais pas » est permis) et les jours où tu peux grimper (avec partenaire ou non), puis ce que tu veux faire : **construire un bloc**, **noter seulement** tes séances, ou **importer un programme**. « Passer » est possible à chaque étape ; tout se change ensuite dans le profil.
- **Profil** (Plus › première tuile, aubergine) : moi, mon niveau, ma semaine, mes salles, prudence. L'assistant « Construire un bloc » part de ces réponses (jours, partenaire, durée, niveau de départ).
- **Sans programme**, l'onglet Programme propose : Noter une séance, Construire un bloc, Importer un programme, et montre tes dernières séances.
- **Importer un programme** (Programme › Options › Importer un programme…) : un fichier `programme-AAAA-MM-JJ.json` fabriqué par `grimpe.py app` (ou envoyé par un coach). Si c'est le programme que tu suivais déjà, tes séances notées reprennent leur place ; sinon, c'est un nouveau programme et ton journal est gardé. Une ancienne sauvegarde dont le programme n'est pas encore importé le rappelle dans « À régler ».

### Les onglets

En bas : **Programme · Salles · Progrès · Plus**.
- Une séance s'ouvre depuis la carte « Aujourd'hui » du Programme. Le premier jour où elle est prévue, elle s'ouvre toute seule à la première ouverture ; une séance en cours s'ouvre toujours directement.
- Pendant une séance, une **bande « En cours »** de la couleur de l'activité reste au-dessus des onglets sur tous les écrans (« ▶ Bloc · 3/7 · 42 min », avec le repos ou le chrono qui tourne). Un appui ramène à la séance.
- **Plus** regroupe le reste en tuiles, deux par ligne : (coach : Mes grimpeurs), Profil, Bibliothèque, Sauvegarde · calendrier, Recevoir un fichier, Grimpe libre, Réglages, Aide. Le numéro de version est tout en bas ; le détail (date du programme, version du document) est dans Aide › Données.

### Programme

- **En haut, « Aujourd'hui · date »** :
  - **« ⚠ N à régler »**, une ligne qui réunit tout ce qui attend une réponse : la séance d'hier, les séances sans nouvelles, « À préciser » (séance « Noter seulement » à compléter), la sauvegarde, le programme à importer, le bilan de fin de bloc, les mesures du week-end. Un appui ouvre une fenêtre : une ligne par élément, qui se déplie sur sa carte et ses boutons. Si tu n'as jamais sauvegardé, ou plus depuis 7 jours, la sauvegarde reste sur la page, en une ligne avec son bouton « Sauvegarder » (✕ pour plus tard) ;
  - **la carte du jour** : la ou les séances du jour, teintées de la couleur de leur activité, avec « Commencer » et « Noter seulement » tant qu'elles ne sont pas commencées ; dessous, « Ensuite : » la prochaine séance.
- **« Ton programme »**, sous un titre et sur un panneau beige : les blocs d'entraînement (B1, B2…). Le bloc en cours est une carte ocre (« en cours », une jauge « 6 / 24 séances » en violet foncé), toujours ouverte en arrivant. Un bloc terminé (✓, ses feux verts) ou à venir (« dès le… », pointillés) tient sur une ligne.
- **Dans un bloc, une ligne de temps** : ✓ semaine passée (atténuée, avec son résultat, et « ? 2 » s'il reste des séances sans nouvelles), ● semaine en cours (dépliée), ○ semaine à venir (sa date). L'étiquette de chaque semaine prend la couleur de sa phase (Base bleu, Construction ocre, Respiration vert, Réalisation rouge, Décharge gris). Dans le bloc en cours, dès deux semaines passées, elles se replient en une ligne « ✓ Semaines 1 à 5 · 10/12 » (avec « ? 2 » s'il le faut) ; un appui les déplie.
- **Une semaine dépliée** : son bilan et la bande des jours. Sous chaque séance : sa durée (réelle si faite), le résultat (réussis/total), « bonus » ou « déplacée ». Un appui ouvre la séance, un appui long son menu. La semaine en cours est teintée, le jour du jour encadré.
- **Le menu d'une séance** (appui long sur sa pastille) : bilan, modifier le plan, déplacer, copier vers une autre date, marquer sautée, effacer les saisies, supprimer une séance que tu as créée ou copiée.
- **Options du Programme** : « + Séance », « Importer un programme… » et « + Nouveau bloc (assistant) ».
- **Options › Modifier une semaine…** : Mesures, Faire une pause de 1 à 4 semaines, Copier · répéter (on peut y choisir une autre semaine). **Options › Modifier un bloc…** : la fiche du bloc, l'assistant, retirer le bloc.
- **Options, le lieu central des modifications** : chaque écran y rassemble ce qui s'ajoute ou se modifie (Programme, Mur, Salles, Bibliothèque, Grimpe libre, Progrès) ; les ✎ restent sur chaque élément comme raccourcis.
- **Fiche du bloc** (un bouton sous la jauge, en tête d'un bloc construit) : tout ce qui a été saisi dans l'assistant (objectif, disponibilités, phases, séances types de la semaine, feux verts et leur avancement) ; « ✎ » sur chaque section rouvre l'assistant à la bonne étape ; « Retirer ce bloc » en bas.
- **Repères d'état**, les mêmes partout : ✓ faite, ✗ sautée, ● en cours ou aujourd'hui, ? passée sans nouvelles.

### Construire un bloc (assistant)

Programme › Options › « + Nouveau bloc (assistant) », en 7 étapes : Départ, Objectif, Disponibilités, Phases, Séances, Feux verts, Récapitulatif.
- **Objectif** : toutes les cotations, « + » compris ; jusqu'à 2 objectifs secondaires (dévers, dalle, endurance, à vue, niveau en voie, gainage, ou « Autre (à définir)… ») ; des fils rouges (hauteur, réceptions, dynamique, découvrir la tête avec un moniteur…).
- **Disponibilités** : par jour, avec « Autre sport… » (nom, durée, intensité) et les séances bonus.
- **Séances** : les chiffres de chaque semaine, les exercices par type de séance (retirer, remplacer, ajouter depuis la bibliothèque), la consigne technique de chaque semaine, et le plan B sans partenaire de chaque séance voie.
- **Feux verts** : ceux proposés pour l'objectif, ou les tiens (« + Ajouter un feu vert »).
- **Partir de B1 · …** prépare le bloc suivant à partir d'un bloc existant (« B1 réussi ? »).
- Les alertes (objectif à plus d'un cran, séance dure trop proche, charge qui monte trop vite, pas de décharge…) sont des **conseils** : « Suivant » et « Créer » restent toujours possibles. Le profil Débutant / Intermédiaire / Avancé ne change que les valeurs proposées.

Le bloc remplace les semaines choisies (les séances commencées ou faites restent) ou s'ajoute après le programme. Le guide complet est dans Aide › Construire un bloc.

- **Modèles de bloc** : fiche d'un bloc construit › « Enregistrer comme modèle… » (objectif fixe, ou relatif au niveau du grimpeur : « son niveau + n crans », les secondaires suivent). L'assistant « Construire un bloc » les propose au point de départ ; les jours, le départ et les cotations viennent du profil et de la salle du grimpeur. Bibliothèque › « Modèles de bloc » : renommer, retirer. Les modèles valent pour tous les grimpeurs du téléphone et sont dans la sauvegarde. « Premier bloc (débutant) » est l'exemple de l'app (son niveau + 2 crans en bloc).

### La séance

**Avant**
- La carte de la séance, de la couleur de l'activité : sa phase (« B1 · S3-4 Construction », le type est dans l'en-tête de l'écran), la salle du jour (un mot souligné dans la ligne sous la frise, « Verviers ▾ » : un appui ouvre le choix de tes salles, « Salle inconnue », « + Nouvelle salle… » ; par défaut la dernière choisie), la frise (le déroulé prévu, une couleur par type d'étape, la durée de chaque phase) et le plan de séance sur un panneau blanc, chaque étape avec sa pastille de couleur (Options › « Modifier le plan » : l'éditeur s'ouvre dans un écran à part, ‹ pour revenir). Sous la frise : la durée, le nombre d'étapes et l'heure de fin estimée.
- **En bas de l'écran, sous le pouce** : **▶ Commencer** lance la séance guidée, sans questionnaire ; pour une séance de grimpe, **Noter seulement** (à côté) lance une séance où tu notes juste tes passages.
- « Sautée » et « Déjà faite » (→ bilan) en petits boutons sous le plan. Une séance faite un autre jour que prévu est datée du jour réel, jamais dans le futur.
- **Consignes** : tout en haut, avant, pendant et après la séance, en une ligne ocre « Consigne : début du texte… » (avec leur nombre s'il y en a plusieurs) ; un appui déplie le texte complet. Elles ne sont pas répétées dans les étapes. Pas de carte quand la séance n'a aucune consigne.

**Pendant : le plan reste dans la carte de la séance**
- Rien ne se détache quand tu commences : en haut de la même carte, salle, **temps total en grand**, « Étape 2/7 · 6 min / 16 » à droite, la frise (le segment de l'étape en cours se remplit, avec son temps quand il y a la place), la fin estimée et « Forme ? » en un appui (🙂 😐 😣). Tout avance tout seul.
- **Le plan, dans son ordre**, sur le panneau blanc : les étapes passées restent à leur place (✓ faite, ⤼ sautée), chacune avec sa case ✓, ses ronds et « J'en suis là » ; au-delà de 3, les plus anciennes se replient en une ligne « ✓ Étapes 1 à 4 passées ▸ ».
- **L'étape en cours** est dépliée à sa place dans le plan, dans la couleur de la séance : son titre, son compteur (« 2/4 notés », « 1/3 ») et une barre de progression (ou de temps, pour une étape chronométrée), son détail, ses boutons (Repos, Chrono, Fractions), et les cotes à noter. Une routine (échauffement, routine maison) montre ses sous-étapes en liste, celle en cours encadrée ; le nom d'une sous-étape qui a une fiche s'ouvre avec ⓘ, et un appui sur une ligne montre ce qu'il faut faire. Une routine sans durée (Contrôle des doigts) est une seule étape, avec sa liste de points.
- **La suite** : une ligne par étape. Un appui l'ouvre en aperçu, avec « Y aller › » ou « Fermer ».
- Après ✓ Fait ou Plus tard, l'écran place l'étape en cours juste sous l'en-tête.
- **En bas, toujours à la même place** : **✓ Fait** (coche et passe à la suivante ; « ✓ Fait · 2/3 » pour une étape répétée ou une routine) et **Plus tard ›** (passe sans cocher : l'étape reste à faire, notée « plus tard », avec **Reprendre** sur sa ligne ; après la dernière, le bouton propose les étapes laissées, « Laissée : 3 › »), puis **Douleur** et **Fin de séance**. Quand il ne reste rien, « Terminer › » mène au bilan ; ce qui n'est pas fait à la fin compte comme sauté.
- **Une routine se coche dans l'ordre qu'on veut** : le numéro de chaque sous-étape est une case.
- **La frise** est posée sur un rail clair (blanc, ou la couleur des cartes en sombre) : ses couleurs se voient sur toutes les activités ; une étape faite est atténuée, avec ✓.
- **Les passages font avancer l'étape** : sur une étape de grimpe, chaque passage noté compte (« Deux blocs niveau 3 » : 2 passages, échecs compris ; « Point mort × 3 » : un rond par passage ; un exercice de grimpe fait une fois : coché au premier passage). Un passage ne va que dans l'étape en cours ; sinon il compte dans la séance, dans aucune étape.

**Noter seulement**
- Pour une séance accompagnée : **noter vite pendant, compléter après**. Pas de frise ni de minuteur ; le temps de la séance et le nombre de passages en grand.
- **▶ Noter seulement** lance le temps de la séance, comme Commencer (même symbole, couleur plus proche). **Repos**, entre le temps et les passages : un appui lance le repos réglé dans Réglages › Repos (Bloc 3 min, Voie 5 min par défaut), un second l'arrête, un appui long choisit la durée dans une liste (1 à 20 min, puis 25, 30, 45, 60).
- **Je suis à :** (une ligne basse le secteur où tu es (retenu par salle sur ce téléphone) : ses tuiles s'affichent directement, de la plus facile à la plus dure.
- **Une tuile se note sur place** : un appui l'ouvre, ✓ · sec · ✗ dessous enregistre, sans fenêtre ; « ⋯ » ouvre la fenêtre de la voie (★ à essayer, modifier). Juste après, des puces restent 5 secondes : la cause d'un échec, l'aisance d'une réussite, le nombre de sec. Un appui si tu veux, sinon elles s'effacent.
- **Sans bloc précis** : les cotes autour de ton niveau, ✓ · sec · ✗ en un appui, les voies de chaque cote dépliables ; « + Cote », « + Nouvelle », « Autres… ».
- **Passages de la séance** (ancien « Mes blocs du jour » ; tout en bas, pour que rien ne bouge en notant) : une section repliée ; dépliée, toute la séance, du plus récent au plus ancien, avec l'heure et ✎ pour corriger ou supprimer. Elle remplace « Aujourd'hui » dans Noter seulement.
- **Aucun message après un passage** : la tuile, le compteur et « Passages de la séance » le montrent. « Nouvelle voie » se coche dans la correction du passage.
- **À faire · 2/7 ›** : la liste du jour à la place des cotes, sans quitter « Noter seulement » ; « ‹ Noter » revient. Pas d'étape en cours, pas de chrono ni de compteur : un appui déplie (comment faire, fiche ⓘ), la case coche, dans l'ordre que tu veux ; une routine se déplie pour cocher ses exercices un par un ; ce qui est fait descend en bas ; **+ Autre exercice** ajoute une fiche de la Bibliothèque à la liste du jour. Ce que tu coches compte dans le suivi des exercices. Quand tu déplies un exercice de grimpe, sa cote passe en tête de l'écran Noter.
- Options › « Séance guidée » passe au plan ; Options › « Noter seulement » y revient.
- **Le bilan** (une seule fenêtre pour toutes les séances) :, une seule section repliée « À compléter » (« 2 à relier · 3 aisances ») réunit « Relier N passages à un bloc » (replié ; dans l'ordre de la séance, avec l'heure ; d'abord même cote, essayés ce jour-là, projets) ; les **réussites** (repliées : « Réussites : 3 à préciser › »), une ligne chacune avec Facile · Correct · Arraché (celles dont l'aisance a été notée pendant la séance sont repliées : « ✓ 5 déjà précisées ») ; une première réussite sur une voie a « 1re fois ▸ » qui ouvre « Comment ? » ; puis effort (obligatoire), douleur, forme, « Ce que j'ai appris », et repliés « En gros, ce que tu n'as pas noté » (la grille, ouverte d'office quand rien n'a été noté) et « Heures ». En Noter seulement, « Plus tard » termine la séance et laisse une carte « À préciser » dans le Programme. Ce que tu ne précises pas reste compté.

**Après**
- La même carte : la durée, puis le résumé (étapes, effort, douleur, réussites), ✎ Bilan, puis le plan avec ✓ et ⤼ ; « Reprendre la séance » est dans Options.

**Noter un passage**
- **Les lignes de cote** : une ligne par cote, au format de la salle (« 4 · ≈ 5+ »). ✓ · sec · ✗ notent un passage sur une **voie déjà faite** (il ne gonfle pas le nombre de voies différentes) ; pour une nouvelle voie, « Nouvelle voie » dans le message.
- **Les tuiles** : « 7 blocs ▾ » déplie les voies de la salle à cette cote (grimpées aujourd'hui, projets et ★ d'abord). Une tuile grimpée aujourd'hui a un contour vert (rouge pour un échec). Un appui : ✓, sec ou ✗ ; après un échec, la cause.
- **« Sec »** : un seul passage, avec son nombre de repos. Une voie arrivée en haut avec des sec, pas encore enchaînée, s'affiche ↑.
- **Après une réussite** (séance guidée) : « Comment ? » (À vue = 1er essai sans rien savoir ; Flash = 1er essai avec des infos ; 2ᵉ et plus = après travail ; présélectionné si tes échecs sont notés), la date du premier essai et l'aisance (Facile · Correct · Arraché). « Fermer » suffit.
- **Aujourd'hui** : les passages du jour par voie ; touche un résultat pour le corriger, « + encore » pour la même voie ; après la séance, « + Un passage oublié… ».

**Après**
- **Fin de séance** ouvre le bilan : forme, effort, douleur après, « en gros ce que tu as grimpé » (une grille au format de la salle), « Ce que j'ai appris » (une phrase facultative, relue dans Progrès › Historique) et les heures.
- L'écran de fin résume la séance : durée, passages, meilleure réussite, feux verts.
- Une séance restée ouverte se ferme toute seule après quatre heures. Le lendemain, une séance oubliée revient en haut du Programme.

### Salles

- **La liste** est en cartes : couleurs présentes, nombre de voies et de blocs, secteurs, dernière séance. Avec une seule salle (ou pendant une séance dans une salle connue), l'onglet ouvre directement son mur. La carte turquoise de la salle du jour est en premier.
- **En bref**, en haut d'une salle : un bâton par niveau (réussis, projets, jamais essayés). Toucher un bâton filtre le mur.
- **La façon de coter** d'une salle se règle en trois questions : comment elle note ses niveaux, combien il y en a, et l'équivalent de chacun dans la cotation de l'app. L'app affiche ensuite partout « cote de la salle · ≈ cote de l'app ».
- **Dans une salle** : « En bref » en tête ; une barre collée en haut, **+ Voie · + Secteur · Échelle** (les équivalences, dans une fenêtre) ; des filtres (type, Voies · Blocs et état en puces ✓ · ✗ · ○ avec leur nombre — rien d'allumé = tout, un second appui éteint, caractéristique) ; sur chaque tuile, un petit badge au coin (✓ réussie, ✗ projet, ↑ avec sec) ; les secteurs encadrés, avec leur nom, le symbole de leur inclinaison et, dessous, leur résumé (« 24 blocs · 1 → 9 »), ✎ et + (une tuile montre la cote et le symbole de l'inclinaison, sans le mot). Options : plusieurs voies d'un coup, inventaire rapide, voies démontées, modifier la salle.
- **Une voie** : couleur (12 de base, appui long pour 42 nuances), cotation de la salle (« Niveau inconnu » possible), inclinaison, caractéristiques, secteur, nom. Sa fiche montre son historique (✕ pour supprimer un passage, « + Ajouter » pour un passage d'un autre jour).
- **Déplacer une voie** : appui long ½ s, puis glisser.
- Supprimer une voie, un secteur ou une salle se fait tout de suite, avec « Annuler ».

- **Salle partagée** : Options d'une salle › « Envoyer cette salle… ». Une salle de même nom est complétée (secteurs et voies qui manquent).

### Grimpe libre (passages ajoutés après coup)

Pour une voie d'une salle : sa fiche, onglet Historique. Pour un passage sans voie connue (avant le programme, en extérieur…) : Plus › « Grimpe libre » (ancien « Hors séance »).

Règle : un passage daté d'un jour où une séance de voie ou de bloc a été faite va **dans cette séance** ; s'il y est déjà noté à la même cote et au même résultat sans bloc précis, il y est relié (rien n'est compté deux fois). Une séance prévue mais pas faite ce jour-là : l'app demande s'il faut la marquer faite avec ce passage ou le garder en grimpe libre. Sans séance ce jour-là : Grimpe libre. Les anciens passages d'un jour de séance se rangent d'un appui (« Ranger dans la séance de ce jour », « Tout ranger »). Un passage sans date compte dans les niveaux, les projets et les feux verts, mais pas dans la charge ni dans le bilan de la semaine.

### Progrès

- **Mes objectifs** (Progrès) : grand objectif, frise des jalons, puis le bloc en cours avec ses feux verts rangés en objectif principal, secondaires, fil rouge, garde-fou. Un jalon touché montre son objectif. Les feux verts ne sont plus dans l'onglet Niveau ; dans la fiche du bloc, le jalon est une ligne « Mes objectifs › ».
- **Le conseil** en une ligne, tout en haut : un appui le déplie sur place, avec « Voir dans … › » vers la section dont il parle.
- **Quatre tuiles qui sont les onglets** (2 par ligne : Niveau bleu, Semaine violet, Corps rouge, Historique ocre ; chacune montre son chiffre clé (niveau consolidé, heures de la semaine, douleur, séances du mois), la choisie est pleine et son détail suit. La dernière choisie est retenue, et on glisse sur le panneau pour changer :
  - **Niveau** : niveau consolidé et sa courbe, projets, meilleure cotation par semaine (les feux verts sont sous Mes objectifs) ;
  - **Semaine** : la forme (et la vigilance), la charge, à travailler, la prochaine séance dure ;
  - **Corps** : douleurs (et signalements), mesures ;
  - **Historique**, avec les puces Mois · Année et ‹ › pour changer de période :
    - **Mois** : bilan du mois (séances, temps d'escalade, essais, réussite ; ▲ ▼ par rapport au mois d'avant, aux mêmes premiers jours pour le mois en cours), pyramide des réussites des 3 derniers mois (bloc ou voie), jalons (nouvelle meilleure cotation, premier dévers, niveau consolidé qui monte ; « Tous les jalons »), exercices faits, journal (les phrases « Ce que j'ai appris » des bilans), et « Exporter le mois (CSV) » ;
    - **Année** (12 mois) : bilan comparé aux 12 mois d'avant et niveau consolidé du début à la fin, niveau par mois (consolidé et meilleure réussite, sur fond de blocs, mois de pause en gris, ▲ douleur ≥ 4), calendrier (une case par jour à la couleur de l'activité, jours actifs du mois à droite), réussite par inclinaison et par trimestre, douleurs mois par mois, mesures en courbes.
- Une tuile ouvre le bon onglet et sa section. ⓘ explique chaque calcul.
- Une séance ouverte depuis Progrès ramène à Progrès avec ‹.
- Progrès reste sur l'échelle de l'app, avec l'équivalent de ta salle habituelle entre parenthèses.

### Bibliothèque

- **123 exercices et les routines**, en familles repliables (Technique, Méthode, Endurance, Renfort, Soin). Dans une famille, chaque catégorie se replie aussi (dès deux catégories, routines par genre) ; dans une catégorie, les fiches vont de Débutant à Avancé ; les routines sont rangées par genre. Filtres : Niveau, Discipline (Bloc · Voie · Hors mur), Afficher (Tout, Cette semaine, ★ Favoris), Mon suivi (un état, avec le nombre de fiches ; un second appui l'éteint ; l'état s'écrit en petit sur chaque ligne avec le nombre de fois) ; « Retirer les filtres » les remet à zéro. La recherche fouille nom, catégorie, but, comment faire, sécurité, erreurs, plus facile et plus difficile.
- **Une fiche** : en tête, **Mon suivi** : quatre états À découvrir · Essayé · Réussi · Maîtrisé (c'est toi qui choisis ; un second appui revient au calcul automatique), « + Fait aujourd'hui », combien de fois et quand. Une étape cochée « ✓ Fait » en séance guidée qui cite la fiche (ou une sous-étape de routine faite) compte aussi, comme une étape cochée à la main dans « Noter seulement » (liste « À faire ») ou un exercice ajouté puis coché ; les voies notées ne comptent pas. Sans choix, une fiche faite au moins une fois est « Essayé » ; après 5 fois, l'app propose « Maîtrisé ? » sans rien changer. Puis durée habituelle, « À partir de : Mois 3 » (badge gris « pas encore » si ce moment n'est pas arrivé, sans rien bloquer), but, comment faire, erreurs, « Plus facile », « Plus difficile », sécurité, et « Ensuite : » vers la fiche qui suit naturellement.
- **Dose et Réussi quand**, sous le but de chaque fiche : combien en faire (blocs, passages, répétitions, repos) et à quoi tu vois que c'est réussi — ce qui aide à choisir « Réussi » ou « Maîtrisé » dans Mon suivi. Le « Comment faire » commence par « sur quoi » (mur, niveau) quand c'est utile, et les erreurs fréquentes en citent deux ou trois.
- **En bas d'une fiche** : « Voir aussi » (les fiches qu'elle cite) et « Mots » (les mots techniques qu'elle emploie : un appui donne la définition ; tout le lexique est dans Aide › Mots de la grimpe).
- **Nouvel exercice** : le « + » de la Bibliothèque ouvre un assistant en 6 étapes, une question à la fois avec un exemple : nom et catégorie (les fiches proches sont signalées), niveau, discipline, durée, but, dose, « réussi quand » (obligatoires), comment faire, erreurs, plus facile, plus difficile, sécurité, fiche suivante, puis le récapitulatif avec les mots du lexique trouvés. « Modifier » une fiche garde la fenêtre complète. En mode coach, une fiche va dans les carnets de tous les grimpeurs et part avec le fichier du coach.
- **Modifiable** : « Modifier » sur chaque fiche (tous les champs d'un coup). Programme.xlsx garde les colonnes Dose et Réussi quand de la feuille Exercices.

### Coach : plusieurs grimpeurs, séance de groupe, échange de fichiers

- **Coach** : « Je suis coach » au premier lancement (avec ou sans « Je grimpe aussi »), ou Réglages › Mode coach (réversible). Un grimpeur seul ne voit rien de tout ça.
- **Un carnet par grimpeur** sur le téléphone. « Mes grimpeurs » (Plus, et l'écran d'ouverture du coach) : une ligne par grimpeur (dernière séance, jalon en cours, douleur récente) ; « + Grimpeur » (le prénom suffit ; ses salles sont recopiées de celles du carnet ouvert). En haut des écrans, « Grimpeur : Léa · changer ▾ » et un trait de sa couleur sous l'en-tête.
- **Séance de groupe** : cocher les présents, l'activité, la salle ; chaque passage va dans le carnet du grimpeur choisi (sa séance prévue du jour, sinon une « Séance de groupe »). Bandeau « Tu notes pour Léa », puces des présents avec leur nombre de passages, « Passages du groupe » avec l'initiale ; ✎ donne un passage à un autre. « Fin de séance » clôt le groupe : bilan du grimpeur ouvert, les autres l'ont dans « À régler » ; un présent sans passage n'a pas de séance.
- **Sauvegarde** : le fichier contient tous les carnets du téléphone ; un ancien fichier (un seul carnet) remplace seulement le carnet ouvert.
- **Envoyer** : un grimpeur envoie son journal (séances, passages, bilans, mesures, salles utilisées) et son plan depuis Profil › « Envoyer à mon coach » ; le coach envoie à un grimpeur ce qu'il a fait pour lui (programme, blocs, grand objectif, séances de groupe, mots du coach) depuis Mes grimpeurs › « Envoyer à Léa ». Feuille de partage (AirDrop, mail, messagerie) ; seul le prénom voyage.
- **Recevoir** : Plus › « Recevoir un fichier » reconnaît le fichier (journal, fichier du coach, salle, programme, sauvegarde). Le premier journal d'un grimpeur demande « C'est… » (ou « Nouveau grimpeur ») une seule fois. Avant de recevoir, l'app montre ce qui va changer. Rien n'est effacé ; un même passage n'est jamais compté deux fois (pour les passages notés des deux côtés, le plus grand nombre est gardé) ; les changements du plan des deux côtés sont réunis, un bloc construit suit la version du coach ; un bilan rempli des deux côtés : chacun garde le sien. Une réception s'annule comme une restauration.
- **Mot du coach** : Options d'une séance (mode coach) ; il s'affiche en tête de la séance chez le grimpeur.

### Partout

- **Options ▾** en haut de chaque écran : les actions de l'écran et **Annuler** (les 30 derniers gestes). Le « ? » ouvre l'aide de l'écran.
- **Choix** : 4 options ou moins = des boutons ; au-delà, une liste déroulante. Les échelles d'effort et de douleur (0 à 10) vont du vert au rouge.
- **Boutons** : trois tailles (principal, secondaire, petit) ; un seul bouton principal par fenêtre, réservé à ce qui enregistre (Fermer et OK sont neutres) ; un bouton désactivé est gris ; les ajouts (« + ») en ocre ; supprimer et effacer en rouge ; les liens soulignés servent seulement à naviguer.
- **Sections et cartes** : une section ordinaire est blanche avec un trait gris ; la couleur a toujours un sens (l'ocre pour les consignes et les rappels, la catégorie dans la Bibliothèque, l'onglet dans Progrès, le rouge pour effacer). Les cartes ont un contour complet. Chaque ligne de menu a son icône. Un écran vide montre une icône, une phrase et le bouton pour commencer.
- **Gestes de l'iPhone** : appui long (½ s) sur une séance du Programme (son menu), une voie pendant une séance (sa fiche), un passage d'aujourd'hui (le corriger), une voie du mur (la déplacer), un secteur (le modifier). Glisser depuis le bord gauche : revenir en arrière, sauf sur une séance (séance voisine).
- **Thème** : Réglages › Affichage › Automatique, Clair ou Sombre. « Grand affichage » agrandit tout.
- **Repos par défaut** et raccourci iPhone pour le repos : dans Réglages.
- **Si une fenêtre ne peut pas s'ouvrir**, l'app l'affiche avec « Fermer », et l'erreur est notée en bas de Plus (« Dernière erreur »).

---

## 2. Installation

### 2.1 Mettre l'app en ligne (GitHub Pages)
1. Crée un compte sur github.com, puis un dépôt, par exemple `grimpe`. Il peut être public : il ne contient que l'app, pas tes données.
2. Dépose le contenu du dossier `grimpe` à la racine du dépôt (Add file › Upload files). Les dossiers `outil/` et `tests/`, ainsi que `Programme.xlsx`, peuvent rester sur le PC.
3. Dans le dépôt, va dans **Settings › Pages**. Choisis Source : *Deploy from a branch*, Branch : *main*, dossier */ (root)*, puis Save.
4. Après une ou deux minutes, l'adresse de l'app s'affiche : `https://ton-pseudo.github.io/grimpe/`.

### 2.2 Installer sur l'iPhone
1. Ouvre l'adresse **https://ton-pseudo.github.io/grimpe/** dans **Safari**. N'ouvre pas la page du dépôt github.com/… : c'est la liste des fichiers, pas l'app.
2. Touche **Partager › Sur l'écran d'accueil**.
3. Lance l'app depuis son icône. Elle fonctionne ensuite hors ligne.

⚠️ **Sur iPhone, les données de l'app sont liées à son icône.** Supprimer l'icône de l'écran d'accueil efface toutes les données de l'app. Avant de supprimer et de rajouter l'icône (par exemple pour corriger son image), fais une sauvegarde et vérifie-la (voir 3). Pour vérifier que Safari a bien la dernière version avant d'ajouter l'icône, regarde le numéro de version en bas de l'onglet Plus.

### 2.3 Mettre à jour
Remplace **tous** les fichiers dans le dépôt (scripts *et* `style.css`). À la prochaine ouverture, ou au retour dans l'app, un bandeau « Nouvelle version disponible — mettre à jour » apparaît ; un appui suffit. Tes données ne sont pas touchées.

---

## 3. Sauvegarde

Les données sont dans le téléphone (IndexedDB). Plus › Sauvegarde commence par une ligne d'état, puis trois sections.

**Automatique · GitHub** (recommandé). Après chaque séance, l'app pousse son document dans un dépôt **privé** à toi.
1. Crée un dépôt **privé**, par exemple `grimpe-donnees`.
2. Crée un jeton : photo de profil › **Settings** › tout en bas du menu de gauche, **Developer settings** › **Personal access tokens** › **Fine-grained tokens** › *Generate new token*.
   - *Repository access* : *Only select repositories*, puis ce seul dépôt.
   - *Permissions* › *Repository permissions* › *Contents* : **Read and write**.
3. Dans l'app, remplis le propriétaire, le dépôt, le chemin (par défaut `grimpe/grimpe.json`) et le jeton, puis touche « Enregistrer et tester ».

Le jeton reste sur ce téléphone : il n'est jamais dans le document ni dans les exports. Si tu perds le téléphone, révoque le jeton sur GitHub.

**Fichier.** Pour sauvegarder :
- « Exporter le fichier » partage le document complet (`Grimpe-sauvegarde-AAAA-MM-JJ-HHhMM.json`, le fichier seul). Dans Mail, vérifie que la pièce jointe est bien là avant d'envoyer : la taille de la sauvegarde est affichée à côté du bouton.
- « Copier les données » met tout le document dans le presse-papiers, à coller dans Notes ou dans un mail. C'est le plus sûr sur iPhone.

Pour restaurer : « Restaurer depuis un fichier » ou « Restaurer en collant le texte » (ou « Récupérer » dans la partie GitHub). Avant de remplacer tes données, l'app en garde une copie sur le téléphone : « Annuler la restauration » est proposé juste après, et reste dans cette section tant que tu ne t'en sers pas.

Quand l'app est vide (nouvelle installation), le Programme propose tout de suite de restaurer. Après 3 séances sans sauvegarde (fichier ou GitHub), une carte le rappelle dans le Programme, et un point apparaît sur l'onglet Plus après 7 jours. Si GitHub ne trouve pas le dépôt (nom mal écrit, jeton sans accès), l'app l'affiche comme une erreur. Si le téléphone refuse d'enregistrer (stockage plein), l'app le dit et propose d'aller à la Sauvegarde. L'app demande aussi à l'iPhone de ne pas effacer son stockage de lui-même.

**Pour analyse · CSV.** Un zip de 9 fichiers CSV (passages, séances, voies, mesures, douleurs, blocs et leurs feux verts, jalons du grand objectif, suivi des exercices, tes fiches d'exercice) à ouvrir dans Excel ou LibreOffice, ou à passer à `grimpe.py csv`. Séparateur « ; », accents lisibles dans Excel. Fabriqué sur le téléphone, notes incluses ou non, jamais le jeton GitHub. Ce n'est pas une sauvegarde : pour restaurer, garde le JSON.

**Tout effacer.** Efface toutes les données de ce téléphone.

---

## 4. Calendrier

Plus › Calendrier donne un lien `webcal://…/programme.ics` : abonne-toi une fois, et les séances apparaissent dans le calendrier de l'iPhone.

Les alarmes d'un calendrier abonné sont désactivées par défaut : dans le compte de l'abonnement, décoche « Supprimer les alarmes ». Les heures et durées par défaut se règlent dans la feuille Paramètres de Programme.xlsx (`heure_voie`, `duree_voie`, `heure_bloc`…).

---

## 5. L'outil PC et Programme.xlsx

Installe d'abord la bibliothèque : `pip install openpyxl`. Ensuite, trois commandes :

```
python outil/grimpe.py app
    Programme.xlsx → data.js (exercices, échelles) + programme-AAAA-MM-JJ.json + programme.ics (+ version de sw.js).
    Depuis la 8.60, les séances du programme ne sont plus dans data.js : le fichier programme-….json
    s'importe dans l'app (Programme › Options › Importer un programme…). Il n'a pas besoin d'aller sur GitHub.

python outil/grimpe.py rapport export.json
python outil/grimpe.py rapport --github proprietaire/depot/chemin/grimpe.json
    export de l'app → Suivi.xlsx ; reporte dans Programme.xlsx les séances modifiées ou créées dans l'app ;
    régénère data.js, sw.js et programme.ics aux dates réelles.
    Avec --github : GRIMPE_TOKEN=github_pat_… dans l'environnement (ou GRIMPE_GITHUB=… pour le chemin).

python outil/grimpe.py csv Grimpe-analyse-2026-11-17-14h30.zip
    export « pour analyse » de l'app → Analyse.xlsx : une synthèse (passages, réussis, taux par cotation) et un onglet par tableau.
```

**Blocs construits dans l'app.** Un bloc créé avec l'assistant vit dans le document de l'app (sauvegardé avec lui), pas dans Programme.xlsx : `rapport` ne reporte pas ses séances dans Programme.xlsx. Programme.xlsx reste la voie avancée pour écrire un programme à la main.

**Fiches d'exercice créées ou modifiées dans l'app.** La feuille Exercices a, depuis la 8.44, les colonnes Durée (min), Plus difficile et Ensuite (nom d'une autre fiche). `rapport` les reporte dans la feuille Exercices (mise à jour de la ligne d'origine, ou nouvelle ligne) ; une fiche renommée l'est aussi dans le contenu des séances de la feuille Programme. data.js est alors régénéré.

**Suivi.xlsx** met en page le bilan calculé par l'app, sans rien recalculer. Il contient :
- les séances et les tentatives (avec aisance, essais avant réussite, premier essai ; « inconnue » pour un passage sans date) ;
- les voies ;
- les niveaux, les feux verts, les douleurs, la charge et les mesures ;
- le programme.

**Nouveau programme** : change `date_debut` dans Paramètres, régénère, puis pousse. L'app propose d'exporter, puis de repartir. Depuis la 8.56, **le journal est gardé** : tes séances notées (avec une copie de la séance prévue), tes mesures, réglages, salles et passages restent ; seules les modifications de l'ancien plan, les bilans de bloc et les feux vus repartent de zéro. Les séances de l'ancien programme restent visibles dans Progrès, Historique et l'export (séances « archivées »).

### La grammaire d'une séance
Une ligne par étape. Tout ce qui n'est pas entre accolades est du texte. Dans l'app, l'éditeur (⋯ d'une séance › Modifier le plan, ou + Séance) écrit ces lignes pour toi.

```
## Voie (avec partenaire)                      variante (les lignes avant le premier ## sont communes)
> Échauffement voie                            routine (étapes dans l'onglet Routines)
! Thème de la semaine : pieds silencieux.      consigne (affichée dans « Consignes ›»)
3× Voie en 5b · « Travail au point » {voie 5b} {repos 4min} {effort}
2× « Gainage » {chrono 30s} {côté}
6× course lente {fractions 2min/2min}
Planche sur les coudes (s) {mesure planche}    un champ de mesure directement dans le plan
```

| Marqueur | Effet |
|---|---|
| `{voie 5b}` `{bloc 5}` `{voie}` | étape de grimpe et cotation visée ; les passages notés s'y rattachent, et ses cotations sont les « rangées rapides » de la carte Voies |
| `{repos 4min}` | repos entre passages (sinon le repos par défaut de l'activité, dans Réglages) |
| `{chrono 30s}` | bouton chrono |
| `{fractions 2min/2min}` | course / marche, répétée N fois |
| `{durée 15min}` | durée prévue (sinon estimée) |
| `{série 4}` | circuit : 4 blocs ou voies par passage |
| `{effort}` `{facile}` `{récup}` `{échauffement}` `{sécurité}` | couleur de l'étape (par défaut : facile) |
| `{feu 5c}` | ancien marqueur, lu mais sans effet depuis la 8.37 (les feux verts sont ceux du bloc) |
| `{côté}` | chrono de chaque côté |
| `{mesure planche}` | champ de mesure dans le plan, enregistré dans les mesures de la semaine |

Un `« Nom d'exercice »` entre guillemets français devient un lien vers sa fiche dans la Bibliothèque. Un marqueur inconnu est signalé par l'outil et affiché tel quel.

---

## 6. Ce que calcule Progrès

Tous les calculs sont dans `js/analyse.js`, en fonctions pures et testées. Le téléphone calcule ; l'outil PC ne fait que mettre en page.

- **Voies différentes.**
  - Une voie de salle compte une fois, quel que soit le nombre de passages.
  - Sans voie de salle, la cotation, la couleur et le nom identifient la voie.
  - Un passage noté sur une ligne de cotation, sans voie, est une **voie déjà faite** : il ne gonfle pas le nombre de voies différentes, sauf s'il est marqué « nouvelle voie ».
- **Taux de réussite.**
  - « Avec sec » n'est pas une réussite.
  - Les essais indiqués après une réussite (« 4ᵉ essai » = 3 échecs) comptent dans les taux, sans doublon avec les échecs déjà notés.
  - Une deuxième réussite est une répétition : seuls les échecs depuis la dernière réussite comptent.
- **Niveau consolidé** : la cotation la plus haute réussie à au moins `consolide_taux` (70 %) sur au moins `consolide_essais` essais (5).
  - Il est calculé séparément en voie et en bloc, en vertical et en dévers (léger dévers, dévers, surplomb, fort dévers, toit).
  - En voie, 5b+ compte comme 5b ; en bloc, 5+ est un niveau à part entière (cotation Fontainebleau).
- **Feux verts** : ceux du **bloc en cours** (construit avec l'assistant) : essais et blocs différents comptés depuis le début du bloc, réussite sur les 4 dernières semaines (8.58), plus deux repères (dévers en voie et en bloc) et le volume. Chaque feu a ses critères et passe au vert quand tous sont atteints. La projection « à ce rythme » compare avec il y a quatre semaines, et n'apparaît qu'après quatre semaines de programme.
- **À travailler** (sur les `faible_semaines` dernières semaines) : l'inclinaison, la caractéristique et la cause d'échec les moins réussies, avec des exercices conseillés.
- **Charge** : minutes × effort (5 si l'effort n'est pas noté). Le rapport compare les 4 dernières semaines complètes aux 4 précédentes ; au-dessus de 1,3, un signal de vigilance s'affiche.
- **Forme, douleurs, vigilance** : elles utilisent le jour où la séance a vraiment été faite. Les épisodes de douleur se regroupent par zone et se closent après `episode_ecart` jours sans signalement.
- **Aisance** : sur tes 10 dernières réussites notées, l'app dit si une cotation passe facilement (« le 5c est à portée ») ou encore à l'arraché.

Les seuils se règlent dans la feuille Paramètres de Programme.xlsx.

---

## 7. Pour développer

```
index.html  style.css  sw.js  manifest.webmanifest  icone*.{svg,png}  apple-touch-icon.png
data.js  programme.ics          générés par l'outil, ne pas modifier à la main
js/
  app.js        démarrage, état d'écran, rendu, routage des actions, menu Options, appui long, glisser pour revenir, nuancier, mise à jour
  store.js      document (carnet) versionné, migrations, stockage par clé (IndexedDB), annulation (30 gestes), copie avant restauration
  echange.js    fichiers échangés entre grimpeur et coach : construire, reconnaître, réunir sans doublon (8.80)
  carnets.js    plusieurs carnets (un par grimpeur), annuaire, sauvegarde de tous les carnets, séance de groupe (8.70)
  journal.js  objectif.js  profil.js   journal gardé (8.56), grand objectif et cotations (8.56–8.57), profil et programme importé (8.60)
  dates.js      dates « AAAA-MM-JJ », semaines du programme
  parseur.js    grammaire d'une séance ↔ étapes structurées
  programme.js  programme effectif (data.js + blocs construits + opérations), durées, états, clôture automatique
  bibliotheque.js  la bibliothèque affichée : celle du programme + tes fiches (doc.exos)
  blocs.js      blocs construits dans l'app (doc.blocs) : séances remplacées ou ajoutées, feux verts du bloc
  plan.js       générateur de blocs, modèles, alertes (chargé avec l'assistant seulement)
  csv.js        export « pour analyse » : 8 CSV dans un zip, ou ceux d'un mois (chargé à la demande)
  analyse.js    tous les calculs de Progrès (les plus lourds à la demande)
  historique.js Progrès › Historique : chiffres d'un mois, pyramide, jalons, journal, l'année (8.47)
  suivi.js      exercices faits (séances guidées + fiche) et leur état (8.47)
  salles.js     salles, secteurs, voies, palette, caractéristiques, façon de coter
  infos.js      textes des explications ⓘ
  sync.js       sauvegarde GitHub ; export.js : export / import JSON
  minuteur.js   repos, chrono, fractions, routine guidée
  html.js       gabarit qui échappe tout ; blocs repliables mémorisés ; listes déroulantes ; ligne de choix
  ecrans/       seance  programme  progres  hist (onglet Historique)  plus  mur  editeur  fenetres  accueil (premier lancement, profil)  coach (Mes grimpeurs, groupe)  echanges (envoyer, recevoir, mot du coach)  exercice (assistant Nouvel exercice)  modeles (modèles de bloc)  assistant (chargé à la demande)
outil/grimpe.py
tests/          *.test.js (node --test) ; navigateur/smoke.py, seance.py, mise_a_jour.py, coach.py, echange.py, exercice.py ; navigateur/audit/ (contrôle des écrans, année fictive, boutons.py : appuie sur chaque bouton)
```

**Le document** (un « carnet » par grimpeur, stocké sur le téléphone, et exporté tel quel) :

```js
{ version: 10, programmeId, programmeBase: { id, titre, dateDebut, modifsAppliquees, seances }, programmeAImporter, debutJournal, accueilFait,
  profil: { id, prenom, debut, niveaux: { Voie, Bloc }, jours, partenaire, duree, salles, prudence },   // 8.60
  coach: { id, prenom }, echanges: { envoye, recu },                 // 8.80 : le coach de ce grimpeur, dates des derniers fichiers
  reglages: { dateDebut, repos, son, reposAuto, ecranAllume, grand, raccourciRepos, salleDuJour, salleParDefaut, sync: { owner, repo, chemin, auto }, params },
  seances: { "<id>": { version, debut, fin, pauseTotale, duree, dateReelle, statut, raison, salle, approx,
      curseur, faites: { "<étape>": n }, sautees: { "<étape>": 1 }, sous: { "<étape>": n }, sousFaites: { "<étape>": [indices] } (8.48), extras: [ { nom, fait } ] (8.48), rapides: { Voie: [], Bloc: [] },
      mode,                                   // "noter" : séance « Noter seulement » (8.38) ; precise : « À préciser » fait
      precise,
      tentatives: [ { t, k, sous, disc, cot, cotSalle, profil, res: "ok"|"sec"|"ko", sec, style, cause, couleur, nom, salle, voieId,
                      aisance, essaisAvant, premierEssai, nouvelle, approx } ],     // k : l'étape ; sous : la sous-étape d'une routine
      effort, notes, mesures, douleur: { avant, zoneAvant, pendant: [ { zone, niveau } ], apres, zone }, recup,
      prevue: { programmeId, date, jour, semaine, activite, phase, contenu, bloc, role },   // 8.56 : copie de la séance prévue (le journal se relit sans le programme)
      motCoach: { texte, date, de }, groupe, creeGroupe } },          // 8.70–8.80 : séance de groupe, mot du coach
  ops: [ { id, op: "set"|"del"|"pause"|"date", cible, … } ],
  blocs: [ { id, nom, titre, debut, nb, plan, feux, … } ],          // blocs construits avec l'assistant
  exos: [ … ],                                                       // tes fiches d'exercice (créées ou modifiées)
  mesures: { "<semaine>": { planche, course, tractions, genou, squat, notes } },
  salles: [ { id, nom, type, couleurs, cotation, secteurs: [ { id, nom, profil } ],
              voies: [ { id, disc, cot, cotSalle, couleur, nom, profil, carac: [], secteurId, ordre, statut, etoile, ouverte, demontee } ] } ],
  passagesAnciens: [ { id, t, date, dateInconnue, disc, cot, cotSalle, profil, res, couleur, nom, salle, voieId, aisance, essaisAvant, premierEssai, nouvelle } ],
  grandObjectif: { texte, date, bloc: { cot, nb, taux, devers }, voie: { cot, mode, consolider }, jalons: { "<n>": { bloc, voie } } },   // 8.56, ou null (ex-objectif de saison)
  debutMesures,                                                      // 8.56 : la date de début à laquelle se rapportent les semaines de « mesures »
  exosSuivi: { "<exercice>": { etat: ""|"decouvrir"|"essaye"|"reussi"|"maitrise", dates: [] } },   // réglé dans la fiche (8.47)
  competences, feuxVus, favoris, dernierExport, derniereSync }
```

**L'annuaire** (clé `carnets`, 8.70) dit qui est sur le téléphone : `{ role: "grimpeur"|"coach", grimpeAussi, actif, coach, coachId, carnets: [ { id, cle, prenom, couleur, moi, lien } ], groupe, modeles: [ { id, nom, cree, ecart, plan } ] }`. Le premier carnet garde la clé `doc` ; les autres `doc-<id>`. La sauvegarde contient tous les carnets et l'annuaire (dès qu'il y a plus d'un carnet ou un modèle). Les fichiers échangés (`grimpe-echange`, `grimpe-salle`, `grimpe-programme`) sont décrits dans `js/echange.js` et `js/profil.js`.

Le jeton GitHub et l'état des blocs repliés sont dans le stockage local du navigateur, pas dans le document. La copie faite avant une restauration est gardée à part, dans IndexedDB (clé `avant-restauration`). Pour changer le schéma, ajoute une entrée dans `MIGRATIONS` de `store.js` et incrémente `VERSION_DOC`.

**Tests**

```
npm test                                  # 88 tests : parseur, dates, programme, analyse, store, sync, salles, et les corrections de chaque version (v837, v839)
python tests/navigateur/smoke.py          # parcours complet dans Chrome (CHROME=/chemin/vers/chrome si besoin), captures dans tests/navigateur/captures
python tests/navigateur/seance.py         # la séance : le plan est l'écran, « Noter seulement », « À préciser »
python tests/navigateur/mise_a_jour.py    # nouvelle version publiée → bandeau → mise à jour
python tests/navigateur/coach.py         # 8.70 : mode coach, séance de groupe, sauvegarde de tous les carnets
python tests/navigateur/echange.py       # 8.80 : journal envoyé au coach, fichier du coach, mot du coach, salle partagée
python tests/navigateur/exercice.py      # 8.90 : assistant « Nouvel exercice », modèles de bloc
```

**Numéro de version** : à changer à trois endroits, `APP_VERSION` dans `js/app.js` et dans `sw.js`, et `--version-css` dans `style.css` (un test vérifie qu'ils concordent). L'historique va dans `CHANGEMENTS.md`.

Pour simuler un jour donné, tape dans la console : `(await import('./js/app.js')).ctx.state.dateSimulee = '2026-11-11'`.

---

## 8. Limites connues

- Une app web ne sonne pas quand l'écran est verrouillé. Le repos est fait pour être regardé : plein écran, heure de fin affichée, écran maintenu allumé. Pour une vraie sonnerie, crée dans Raccourcis un raccourci « Repos » (*Obtenir les nombres dans l'entrée* → *Démarrer le minuteur*) et indique son nom dans Réglages : un bouton 🔔 iPhone apparaît alors à côté du repos.
- Le glisser-déposer du mur démarre après un appui long immobile (½ s) : un doigt qui bouge plus tôt fait défiler la page normalement.
- Suivi.xlsx contient les chiffres ; les graphiques au-delà de la charge sont à faire dans le tableur.
- Les tests tournent dans Chrome ; vérifie sur l'iPhone le partage de fichier, l'abonnement au calendrier et les listes déroulantes multiples.
- Supprimer un passage ne fait pas reculer le compteur d'une étape (sous-étape passée, rond rempli) : reprends l'étape avec « J'en suis là ».
- La sauvegarde GitHub passe par l'API, limitée à 1 Mo par fichier : au-delà, « Récupérer » et `grimpe.py rapport --github` ne marcheront plus (233 Ko en décembre 2026).
