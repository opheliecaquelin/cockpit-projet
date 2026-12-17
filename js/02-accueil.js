// Cockpit Projet · 02-accueil.js : Quoi de neuf, visite guidée, bienvenue, portefeuille, vue d'ensemble, fiche d'identité, annuaire.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════ Quoi de neuf (journal des versions) et visite guidée
  const VERSIONS = [
    { v: "1.23", date: "2026-12-17", titre: "Ma mission te guide pas à pas", items: [
      ["🧭", "Guidée sur chaque tâche", "Chaque tâche de Ma mission ouvre sa page avec un encadré : ce qui est attendu, comment faire, et les étapes à suivre, cochées d'après ton projet. Déjà fait en dehors de l'appli ? « C'est déjà fait autrement » coche la tâche. Pour les documents, le bouton « Modèle » devient « Ouvrir », et le modèle se trouve dans l'encadré.", "guidage"],
      ["⚠️", "Risques sans action signalés", "Ma mission affiche une alerte rouge quand un risque élevé ou critique n'a aucune action en cours, et un simple rappel pour les risques moins graves.", "mission"],
      ["🔁", "Revue des risques plus juste", "« Revoir les risques chaque semaine » ne se coche plus tant qu'un risque ouvert n'a pas de date de prochaine revue. L'encadré les passe un par un : « Revu, inchangé » reprogramme la revue dans 2 semaines.", "guidage"],
    ] },
    { v: "1.22", date: "2026-12-15", titre: "Modèles plus souples, menu réorganisé", items: [
      ["▦", "Tableaux et mise en forme dans tes modèles", "Modifier un modèle de document ouvre maintenant un vrai éditeur : gras, titres, listes, consignes, et des tableaux dont tu ajoutes ou retires les lignes et les colonnes. Tu peux coller un tableau depuis Word ou Excel, insérer une valeur du projet, et « Modifier ce contenu » reprend la trame proposée pour la changer librement. En anglais, la trame copiée, le Word et le PDF tirés d'un modèle sont aussi en anglais.", "modifier-template"],
      ["🗂️", "Fiche, RACI et charge rangés autrement", "Le menu « Équipe & fiche » disparaît : la fiche du projet et le RACI sont en tête de Réglages du projet, la charge est un onglet de Ma mission, à côté du journal de bord. Au cadrage, le parcours mène toujours directement à la fiche et au RACI.", "identite"],
      ["📈", "Retards du backlog signalés", "Un élément du backlog dont l'échéance est dépassée apparaît maintenant dans Écarts à traiter, et le point Backlog du menu passe en ocre dès qu'un élément est en retard ou bloqué (en rouge si la fin estimée sort de la tolérance).", "ensemble"],
    ] },
    { v: "1.21", date: "2026-12-14", titre: "Cockpit en anglais", items: [
      ["🌐", "Anglais plus complet", "Les libellés du kick-off, les dates de bascule, les messages assemblés à partir de tes données et les textes coupés trop courts s'affichent maintenant en anglais, avec des guillemets anglais.", "langue"],
      ["🧹", "Pages vérifiées une à une", "Toutes les pages ont été parcourues sur les projets de démonstration : plus de page qui déborde sur la droite (fiche du projet, retex, plan de mise en production, types de réunions sur un petit écran).", "mission"],
      ["🧭", "Guidée sur chaque critère", "Quand tu ouvres une page depuis un critère de sortie, un encadré dit ce qui est attendu et comment le remplir, avec l'action directe quand elle existe : marquer un jalon atteint, valider ou ajouter un livrable.", "mission"],
      ["⚠️", "À rattraper, étape après étape", "Passer à l'étape suivante sans avoir rempli ses points de sortie reste possible, mais ils sont rappelés dans Ma mission et dans la tuile Étape du projet (« À rattraper des étapes précédentes »), avec un lien vers chaque page. Un RACI vide après le cadrage est une alerte rouge.", "mission"],
      ["🔴", "Rien n'est oublié", "La tuile « À faire aujourd'hui » montre aussi les alertes hors limites (sponsor manquant…). Sur un petit projet, le RACI fait partie du cadrage, et ce qui manque aux étapes passées est signalé dans Écarts à traiter.", "aujourdhui"],
      ["🧭", "Ajouter les étapes du projet", "L'assistant de création a une nouvelle étape « Étapes » : la définition de chaque étape, ce qu'il faut pour en sortir, la case pour l'inclure ou non, et ses dates, avec un bouton pour les répartir entre le début et la fin du projet.", "creer"],
      ["🗑️", "Supprimer un projet", "Réglages du projet › Exporter ou supprimer : télécharge une copie, puis supprime le projet en tapant son nom pour confirmer. Son fichier part dans la corbeille de ton dossier de données.", "reglages-projet"],
      ["🚦", "Guidée tout au long du projet", "Passer à l'étape suivante (ou clore) ouvre une fenêtre qui liste ce qui manque, avec un lien vers chaque page à compléter. Ce qui n'a pas été rempli aux étapes passées reste signalé dans Écarts à traiter. Le Cadrage demande aussi les bénéfices attendus et le budget initial, la Clôture la planification des mesures de bénéfices.", "mission"],
      ["🧭", "Menu plus léger", "Le parcours du projet affiche la date de début de chaque étape. Les pages ne gardent que leur titre. La visite guidée se relance depuis Aide ; la langue se règle dans Réglages.", "langue"],
      ["🇬🇧", "Toute l'appli en anglais", "Réglages › Langue › English traduit désormais toutes les pages, fenêtres, infobulles et messages. Tes saisies (projets, risques, actions, comptes rendus…) restent telles que tu les as écrites.", "langue"],
    ] },
    { v: "1.20", date: "2026-12-14", titre: "Chercher, annuler, présenter", items: [
      ["↩️", "Annuler une modification", "⌘ Z (Ctrl Z sous Windows) revient sur la dernière modification : un statut, une date, une criticité… jusqu'aux 20 dernières. ⌘ Maj Z la rétablit.", "annuler"],
      ["🔎", "Chercher dans le contenu", "Aller à… (⌘ K) trouve aussi un mot dans tes comptes rendus, décisions, journal de bord et demandes de changement, dans tous tes projets, avec l'extrait où il apparaît.", "aller-a"],
      ["🏖️", "Les absences de l'équipe", "Congés, formation… : saisis-les dans la fiche de la personne (bouton absences de la page Charge). Sa disponibilité du mois baisse d'autant, et la surcharge est signalée.", "absences"],
      ["📊", "Le copil en PowerPoint", "Bouton PowerPoint dans la préparation du copil : les diapos retenues dans un fichier .pptx modifiable, prêt à recevoir le modèle de ton entreprise.", "copil"],
    ] },
    { v: "1.19", date: "2026-12-14", titre: "Repartir et rattraper", items: [
      ["↩️", "Annuler une suppression", "Tu as supprimé un risque, une action, une réunion ou une personne par erreur ? Le message en bas de l'écran propose Annuler pendant 10 secondes : tout revient comme avant.", "annuler"],
      ["🧬", "Un projet à partir d'un autre", "Dans l'assistant Nouveau projet, « Partir d'un projet existant » reprend ce qui sert encore : l'équipe, les risques remis à zéro, le planning et les réunions recalés sur les nouvelles dates, les tolérances et le RACI. Aussi dans Aller à… : « Nouveau projet à partir de celui-ci ».", "creer-depuis"],
      ["📚", "Le catalogue, à côté du registre", "Risques & problèmes a un onglet Catalogue : les 93 risques types, à ajouter au projet d'un clic sans passer par la Bibliothèque.", "catalogue-onglet"],
      ["🪟", "Vitrine réparée", "La vitrine en ligne s'ouvre de nouveau avec ses trois projets fictifs, et resterait ouverte même s'il en manquait un.", ""],
    ] },
    { v: "1.18", date: "2026-12-14", titre: "Écrire, chiffrer, prioriser", items: [
      ["✍️", "Aide à la formulation", "Un risque écrit comme un constat (« Manque de… ») ? La fiche te propose de le reformuler en « Si… alors… ». Une action sans verbe, sans responsable ou sans échéance est signalée au moment où tu la saisis.", "formulation"],
      ["✉️", "Messages difficiles", "Préparer & informer › Messages difficiles : annoncer un retard, refuser une demande, relancer une personne, demander un arbitrage. Le modèle est prérempli avec les données du projet, avec des conseils pour que le message passe bien.", "messages"],
      ["🧮", "Aide à l'estimation", "Dans Charge et dans Jalons & phases : une estimation en trois chiffres (si tout va bien, probable, si tout va mal), la marge conseillée, des ordres de grandeur par type de tâche. La page Charge signale les personnes au-delà de 100 %.", "estimation"],
      ["📈", "Quoi traiter en premier", "Dans Écarts à traiter, chaque écart affiche les points qu'il rapporte sur l'indice de tenue, et si le traiter change le verdict du projet.", "gain"],
    ] },
    { v: "1.17", date: "2026-12-14", titre: "Guidé au quotidien", items: [
      ["📖", "Un lexique, partout", "Les mots du métier (copil, jalon, tolérance, MEP…) sont soulignés en pointillés : survole-les pour lire leur définition. Le lexique complet, avec une recherche, est dans Bibliothèque › Lexique.", "lexique"],
      ["🗓️", "La revue de la semaine", "Préparer & informer › Revue de la semaine : en 10 minutes et 4 étapes, la météo, les risques à revoir, les actions à relancer, puis le flash report prêt à envoyer. Proposée le lundi et le vendredi dans Aujourd'hui.", "revue"],
      ["✍️", "Voir un exemple", "Fiche du projet, risque, décision, demande de changement et bénéfice : un exemple rempli, avec ce qu'il faut faire et ce qu'il faut éviter, se déplie en haut du formulaire.", "exemples"],
    ] },
    { v: "1.16", date: "2026-12-14", titre: "Plus clair pour démarrer", items: [
      ["🩺", "Un seul verdict de santé", "Le titre de « Santé du projet », la pastille du menu, la carte de santé et le portefeuille disent la même chose : À traiter (avec le nombre de points), À surveiller ou Dans les clous. Le score sur 100 devient l'« indice de tenue », pour suivre la tendance.", "verdict"],
      ["🎯", "Ma mission, des chiffres qui concordent", "« 7 tâches et 2 critères avant de passer en Recette », puis « 7 tâches restantes · 1 déjà faite » : les mêmes nombres partout.", "coach"],
      ["📝", "Comptes rendus facultatifs pour les rituels", "Les rituels de sprint et les entretiens utilisateurs ne réclament plus de compte rendu dans Aujourd'hui. Copil, lancement, cadrage, point d'avancement et clôture, si.", "cr-facultatif"],
      ["🗂️", "Les pages « Pour plus tard »", "Recette & mise en service et Utilisateurs : conduite & formation sont rangées à part tant que le projet n'est pas à leur étape. Elles restent ouvrables, avec un rappel de l'étape où elles serviront.", "plus-tard"],
      ["🧭", "La visite guidée d'abord", "À la toute première ouverture, l'appli lance la visite guidée au lieu de la fenêtre des nouveautés.", "visite"],
    ] },
    { v: "1.15", date: "2026-12-14", titre: "Un manuel refait pour le nouveau menu", items: [
      ["📗", "Le manuel suit le menu de gauche", "Un chapitre par entrée du menu (Aujourd'hui, Santé du projet, Ma mission, Préparer & informer…), un nouveau chapitre « Se repérer dans l'appli » et 50 captures refaites. Les boutons y portent leur nom exact.", "se-reperer"],
      ["🔧", "Choix de l'emoji du projet", "Dans l'assistant « Nouveau projet », la liste des emojis s'affiche de nouveau.", "creer"],
    ] },
    { v: "1.14", date: "2026-12-11", titre: "Deux nouveaux thèmes : Chill et Fun", items: [
      ["🎨", "Chill, doux et reposant", "Menu clair vert sauge, fond sauge, sable et lavande, titres en serif douce, transitions lentes et boussole qui tourne doucement. Les écarts restent en couleur, en plus doux.", "essentiel"],
      ["🎉", "Fun, coloré et dynamique", "Menu indigo, accents corail, soleil et turquoise, boutons en relief qui rebondissent et confettis quand une action est faite.", "essentiel"],
      ["🧭", "Un seul menu pour tous", "Les trois thèmes (À l'essentiel, Chill, Fun) gardent le même menu et les mêmes pages. Les anciens thèmes Intermédiaire et Sobre sont retirés : si tu les utilisais, l'appli passe sur « À l'essentiel ». Réglages › Apparence pour choisir.", "essentiel"],
    ] },
    { v: "1.13", date: "2026-12-11", titre: "Du journal de bord au compte rendu", items: [
      ["🧭", "« À l'essentiel » complété", "La visite guidée fonctionne dans ce thème (elle suit le menu de gauche), la matrice des risques a sa légende des couleurs, et la planche des diapos copil retrouve son mode capture.", "essentiel"],
      ["📋", "Copier le CR pour ClickUp", "Nouveau bouton à côté de « Copier pour mail » : le compte rendu avec titres, gras et actions en cases à cocher, prêt à coller dans ClickUp. Date et lieu sont repris dans les deux textes.", "journal-cr"],
      ["🖨️", "Un compte rendu imprimé plus lisible", "Imprimer / PDF met le CR en page : date, lieu et présents, points abordés avec leurs captures, puis les décisions (décideur, statut) et les actions (qui, échéance, état) en tableaux.", "journal-cr"],
      ["🧭", "Une boussole pour Cockpit Projet", "Nouvelle icône dans l'onglet du navigateur. Dans le thème « À l'essentiel », la boussole est aussi en haut du menu, et une rose des vents très pâle est rappelée en filigrane en bas à droite des pages (absente en mode capture et à l'impression).", "essentiel"],
      ["✏️", "Modifier les templates de livrables", "Bibliothèque › Modèles de documents : renommer, déplacer, retirer ou ajouter des sections, garder ou non le contenu rempli avec le projet, ajouter votre texte avec des balises {{…}}. Valable pour tous les projets ; retour à l'original possible.", "modifier-template"],
      ["📈", "Tendances cliquables", "Un clic sur une carte des tendances ouvre la page où agir (écarts, flash report, jalons, risques, actions, budget…).", "tendances"],
      ["📝", "Formater pour un CR", "Dans le journal de bord, un modèle prérempli s'ajoute sous la note : réunion, jour, lieu, présents, points abordés, décisions, actions. Un clic sur un nom de l'équipe l'ajoute aux présents.", "journal-cr"],
      ["☑️", "Générer les actions", "Une ligne « action · qui · échéance » devient une action : responsable et échéance reconnus, vérifiés dans une fenêtre avant création, sans doublon.", "journal-cr"],
      ["📄", "Transformer en CR de réunion", "Crée la réunion ou complète celle prévue ce jour-là : présents, points, décisions et actions rangés dans le compte rendu, prêt à diffuser.", "journal-cr"],
      ["📍", "Un lieu pour les réunions", "Nouveau champ Lieu dans les comptes rendus et à la création d'une réunion, repris dans le mail et le PDF.", "journal-cr"],
    ] },
    { v: "1.12", date: "2026-12-11", titre: "« À l'essentiel » : des pages plus courtes", items: [
      ["🧭", "Un menu plus court", "19 entrées deviennent 16. Nouvelles entrées « Recette & mise en service » (tests, anomalies, Go / No-Go, plan de mise en production, MCO), « Utilisateurs : conduite & formation » et « Réglages du projet » (seuils, paramètres du planning, tâches de préparation, types de réunions).", "essentiel"],
      ["📋", "Écarts à traiter en une page", "Une tuile par thème touché, une ligne par écart, le détail à droite. Conseils, écarts acceptés et score en bas.", "essentiel"],
      ["✅", "Mes actions en une seule liste", "Compteurs en tête, sections calmes repliées, bascule « Afficher les terminées » à la place du registre.", "essentiel"],
      ["🎯", "Ma mission plus directe", "Ce qui reste pour passer l'étape, un anneau d'avancement, les 3 prochaines tâches. Le mode d'emploi complet se déplie en bas.", "essentiel"],
      ["🏛️", "Le copil en 4 étapes", "Météo et faits, Décisions et étapes, Risques et diapos, Invités et ordre du jour, avec l'aperçu des diapos en vignettes. Les diapos s'affichent en planche : un clic pour présenter.", "essentiel"],
      ["🚦", "Go / No-Go, risques, planning", "Verdict et jauges par famille, seuls les critères à lever ; matrice des risques avec les risques à surveiller ; bascules « Essentiel / Complet » et « Frise / Liste ».", "essentiel"],
      ["💶", "Lecture d'abord", "Budget en barres par poste ; Sprints, Jalons, Charge et Seuils s'ouvrent en lecture, « Modifier » pour saisir.", "essentiel"],
    ] },
    { v: "1.11", date: "2026-12-11", titre: "Nouveau thème « À l'essentiel »", items: [
      ["🧭", "Un menu qui suit le parcours du projet", "Réglages › Apparence › À l'essentiel : une barre latérale remplace les bandeaux d'onglets. Aujourd'hui, Santé du projet, puis les étapes du projet : l'étape en cours s'ouvre sur ses outils (Ma mission, pages utiles, actions). Tout le reste est dans « Toutes les pages ».", "essentiel"],
      ["🔴", "Des pastilles pour savoir où regarder", "Dans le menu, une pastille rouge ou ocre devant une page signale un écart à traiter ou à surveiller.", "essentiel"],
      ["🎯", "Où porter son attention", "Cinq indicateurs avec leur repère ; pour chaque écart : le constat, pourquoi c'est important et comment rectifier.", "essentiel"],
      ["⌨️", "Aller à… (⌘ K)", "Dans ce thème, ⌘ K (Ctrl K) ouvre une recherche pour aller à une page, une action, un risque, une réunion ou un projet.", "essentiel"],
      ["🗓️", "Une diapo « Frise du projet » au copil", "Nouvelle diapo, cochée d'office : la frise de tout le projet avec les dates initiales en pointillés et les écarts. Le rapport à partager reprend cette frise, avec sa légende et le tableau des écarts. Toutes les frises s'ajustent maintenant à la largeur de l'écran, sans barre de défilement horizontale.", "copil"],
      ["📰", "Flash report : frise et risques", "Le flash report montre la frise de tout le projet, avec les dates initiales en pointillés. La section « Risques et problèmes » donne les problèmes ouverts en tête, le propriétaire et la prochaine action de chaque risque, les risques sans action et l'évolution de la semaine (aussi dans le texte copié pour le mail).", "flash"],
      ["🎯", "Les risques dans « Préparer le copil »", "La préparation du copil montre les risques à présenter : problèmes ouverts et risques les plus critiques, ceux qui sont nouveaux ou ont empiré depuis le copil précédent, ceux qui n'ont aucune action. Un clic ouvre le risque ; une case ajoute la diapo « Top risques ».", "copil"],
      ["🗂️", "Des pages mieux rangées", "Thème « À l'essentiel » : une Bibliothèque pour ce qui sert à tous les projets ; Bénéfices et Tolérances dans Santé du projet ; toutes les actions dans Mes actions, filtrables par origine ; Go / No-Go et mise en production dans leurs étapes ; la frise des jalons sur la Synthèse ; une pastille quand l'équipe est surchargée.", "essentiel"],
      ["🎓", "Pourquoi c'est important, partout", "Chaque pas du coach et chaque rappel d'« À faire aujourd'hui » (compte rendu, flash report, Go / No-Go, livrable, revue de risque…) a maintenant un dépliant « Pourquoi c'est important » qui explique l'enjeu en deux phrases. Dans tous les thèmes.", "aujourdhui"] ] },
    { v: "1.10", date: "2026-12-07", titre: "Centré sur le projet ouvert", items: [
      ["📌", "À faire aujourd'hui du projet", "Dans un projet, la liste ne montre que ce projet ; le lien « voir tous mes projets » rouvre la liste complète. Le badge compte ce projet seulement.", "aujourdhui"],
      ["🧭", "Bouton Coach", "À côté de « À faire aujourd'hui », toujours visible : dans un projet, il ouvre son coach (la page Coach a quitté les sous-onglets de la vue d'ensemble) ; depuis le portefeuille, la prochaine chose à faire sur chaque projet.", "aujourdhui"] ] },
    { v: "1.9", date: "2026-12-07", titre: "Moins de saisie", items: [
      ["🧭", "Tuile Coach", "Une nouvelle tuile de la vue d'ensemble : les prochaines choses à faire de l'étape, à cocher sans changer de page.", "tuile-coach"],
      ["📌", "À faire aujourd'hui, recentré", "La tuile ne garde que ce qui arrive à échéance aujourd'hui ou qui est en retard.", "tuile-coach"],
      ["📥", "Import des tests", "Tests & anomalies › Tests : importez les cas de test et leurs résultats depuis un export Squash ou un fichier Excel / CSV.", "import-qualite"],
      ["📥", "Import Jira ou ClickUp", "Les anomalies et le backlog du prochain lot (MCO) se remplissent depuis un export Jira ou ClickUp ; un nouvel import met à jour sans doublon.", "import-qualite"],
      ["📗", "Manuels et tutos dans la formation", "Les ressources de la formation rangent les manuels utilisateur et les tutoriels des livrables, même sans lien encore.", "formation"] ] },
    { v: "1.8", date: "2026-12-07", titre: "De la recette au run", items: [
      ["🚀", "Plan de mise en production", "Planification › Mise en production : fenêtre de bascule, intervenants et astreintes, déroulé heure par heure à partir d'un modèle, retour arrière et communication.", "mep"],
      ["🧪", "Tests & anomalies", "Cas de test par campagne, anomalies et leur gravité ; le compteur du Go / No-Go se remplit tout seul. Facultatif : gardez seulement le lien si vous utilisez Squash ou Jira.", "qualite"],
      ["🧑‍🏫", "Formation", "Sessions, inscrits, présences, évaluations, convocations et feuille d'émargement, avec les liens vers les tutos, le manuel et le ticketing.", "formation"],
      ["🔧", "MCO", "Organisation du support, liens vers le ticketing et les statistiques de l'appli, backlog du prochain lot.", "mco"],
      ["📓", "Journal de bord", "Vue d'ensemble › Journal de bord : une note par jour, datée et enregistrée au fil de la frappe, avec recherche.", "journal"],
      ["🧑‍💼", "Nouveau risque type", "« Arrivée d'un nouveau membre dans l'équipe », avec ses actions : accès, formation, kit d'accueil, binôme.", "risques"] ] },
    { v: "1.7", date: "2026-12-07", titre: "Le coach dans ta liste du matin", items: [
      ["🧭", "Pour avancer", "« À faire aujourd'hui » te propose, pour chaque projet, la prochaine chose à faire d'après le coach : c'est fait, pas maintenant, ou ouvrir la bonne page.", "pour-avancer"],
      ["🏁", "Fin d'étape", "Un rappel 5 jours avant la fin d'une étape s'il manque des critères, et un bouton pour passer à l'étape suivante quand tout est rempli.", "pour-avancer"] ] },
    { v: "1.6", date: "2026-12-07", titre: "Petit ou grand, make ou buy", items: [
      ["🧬", "Profil du projet", "Petit ou grand projet, make, buy ou mixte : étapes, gouvernance, livrables, Go / No-Go et bilan de santé s'adaptent.", "profil"],
      ["🧮", "Grille de choix de la solution", "Comparez éditeurs ou prestataires sur des critères pondérés, puis actez le choix : Décisions & actions.", "choix"],
      ["🔁", "Contrats et licences à renouveler", "Dans le Budget : un rappel dans « À faire aujourd'hui » un mois avant l'échéance.", "renouvellements"] ] },
    { v: "1.5", date: "2026-12-07", titre: "Après la mise en production", items: [
      ["🎯", "Bénéfices après la mise en production", "Mesurez vos objectifs à M+1, M+3 et M+6 : Identité › Bénéfices.", "benefices"],
      ["🌱", "Conduite du changement", "Nouvel onglet : populations impactées, adhésion et plan de communication et de formation.", "conduite"],
      ["🧭", "Visite guidée", "Un tour de l'appli en 8 étapes, à relancer depuis le menu ❓.", "visite"],
      ["✨", "Quoi de neuf", "Cette fenêtre : les nouveautés s'affichent une fois après chaque mise à jour.", "reglages"] ] },
    { v: "1.4", date: "2026-12-07", titre: "Tolérances et escalade", items: [
      ["🚨", "Seuils de tolérance", "Délai, budget, périmètre, risques, backlog, qualité : convenus avec le sponsor dans la fiche d'identité.", "tolerances"],
      ["📣", "Escalade préparée", "Au-delà d'un seuil, un bandeau rouge et un message prérempli pour le sponsor.", "tolerances"] ] },
    { v: "1.3", date: "2026-12-07", titre: "Des pages plus lisibles", items: [
      ["🩺", "Bilan de santé", "Contrôles de bonne pratique, score sur 100 et alertes à corriger.", "ensemble"],
      ["🧭", "Coach par étape", "Que faire à cette étape, les pièges et les questions à se poser.", "coach"],
      ["🧹", "Pages épurées", "Aides derrière l'icône ⓘ, blocs secondaires repliés, 6 tuiles par défaut.", "ensemble"],
      ["🎓", "Risques suggérés par les RETEX", "Les enseignements de vos autres projets proposés dans le catalogue.", "risques"] ] },
    { v: "1.2", date: "2026-12-07", titre: "Lancer le projet", items: [
      ["🚀", "Kick-off", "Préparer la réunion de lancement : liste de contrôle et diapos.", "instances"],
      ["🧱", "Backlog de démarrage", "42 tâches types à importer dans ClickUp ou Jira.", "backlog"] ] },
    { v: "1.1", date: "2026-11-19", titre: "Suivi renforcé", items: [
      ["⚠️", "Problèmes", "Un risque avéré devient un problème à résoudre.", "risques"],
      ["📈", "Tendances", "Une photo par semaine des indicateurs du projet.", "ensemble"],
      ["📊", "Avancement réel", "Le réalisé par phase comparé au prévu.", "planif"] ] },
  ];
  const VERSION = VERSIONS[0].v;
  const lsGet = k => { try { return localStorage.getItem(KEY + "-" + k); } catch (_) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(KEY + "-" + k, v); } catch (_) {} };
  const vNum = v => (v || "0").split(".").map(Number).reduce((n, x) => n * 1000 + x, 0);

  function carteVersion(x) {
    return `<section class="nv-version"><div class="row" style="gap:8px"><span class="pill soft">v${x.v}</span><b>${esc(x.titre)}</b><span class="muted" style="font-size:.82rem">${fmtDate(x.date)}</span></div>
      <ul class="nv-liste">${x.items.map(([e, t, d, a]) => `<li><span class="nv-ic">${e}</span><div><b>${esc(t)}</b><div class="muted">${esc(d)}</div></div>${a ? `<a class="link" href="manuel/#${a}" target="_blank" rel="noopener" title="Ouvrir le manuel à cet endroit">Manuel ↗</a>` : ""}</li>`).join("")}</ul></section>`;
  }
  function ouvrirNouveautes(depuis) {
    const L = depuis ? VERSIONS.filter(x => vNum(x.v) > vNum(depuis)) : VERSIONS.slice(0, 1);
    lsSet("nouveautes", VERSION);
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">✨ Quoi de neuf ?</h2><span class="muted">version ${VERSION}</span><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">${(L.length ? L : VERSIONS.slice(0, 1)).map(carteVersion).join("")}
        <p class="muted" style="font-size:.84rem;margin:6px 0 0">L'historique complet est dans <span class="link" data-act="nv-historique">⚙️ Réglages › Quoi de neuf</span>.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-act="visite">🧭 Lancer la visite guidée</button><button class="btn" data-act="close-modal">C'est noté</button></div>`);
  }
  function blocNouveautesReglages() {
    return `<section class="panel" style="margin-bottom:16px" data-pli="rg-nouveautes"><div class="row"><h3 style="margin:0">✨ Quoi de neuf</h3><span class="pill soft">version ${VERSION}</span></div>
      <div class="row" style="margin:6px 0 10px"><button class="btn ghost small" data-act="visite">🧭 Lancer la visite guidée</button></div>
      ${VERSIONS.map(carteVersion).join("")}</section>`;
  }

  // ─── Visite guidée : des bulles qui pointent les éléments de l'écran
  const VISITE = [
    { sel: "#projectBar [data-act=portefeuille]", t: "🗂️ Le portefeuille", d: "Tous tes projets d'un coup d'œil : en cartes, en frise ou en rapport pour la direction." },
    { sel: "#projSel", t: "📁 Le projet affiché", d: "Choisis ici le projet à piloter. Chaque projet a sa fiche, son planning, ses risques, ses réunions…" },
    { sel: "#etapes", t: "🧭 Les étapes du projet", d: "Du recueil des besoins à la clôture. L'étape en cours est mise en avant ; clique sur une étape pour voir ses critères de sortie." },
    { sel: "#tabs", t: "📑 Les onglets", d: "En mode timeline, seuls les onglets utiles à l'étape s'affichent. « Toutes les pages » les montre tous." },
    { sel: "#subtabs", t: "🩺 Vue d'ensemble", d: "La synthèse en tuiles, le bilan de santé (ce qui cloche et comment le corriger), le flash report, le journal de bord et les tendances." },
    { sel: "#main .dash-cols .tuile", t: "🧩 Les tuiles", d: "L'essentiel du projet : santé, risques, échéances, météo, budget. Menu ⋯ › Personnaliser pour choisir tes tuiles." },
    { sel: "#projectBar [data-act=aujourdhui]", t: "📌 À faire aujourd'hui", d: "Ce qui t'attend aujourd'hui : actions en retard, réunions, comptes rendus, alertes. Dans un projet, seulement ce projet ; depuis le portefeuille, tous tes projets." },
    { sel: "#projectBar [data-act=coach-barre]", t: "🧭 Le coach", d: "Le mode d'emploi de l'étape en cours : que faire, dans quel ordre, quels pièges éviter. Depuis le portefeuille : la prochaine chose à faire sur chaque projet." },
    { sel: "#projectBar .menu-aide", t: "❓ L'aide", d: "Le manuel pas à pas, cette visite et les nouveautés. Les ⓘ à côté des titres donnent l'aide de chaque bloc." },
  ];
  // même visite pour le thème « À l'essentiel » : le menu de gauche remplace la barre du haut et les onglets
  const VISITE_ESS = [
    { sel: "#esNav [data-act=es-nav][data-id=projets]", t: "Tous tes projets", d: "Clique sur « Cockpit Projet » pour revenir au portefeuille : tous tes projets en cartes, en frise ou en rapport pour la direction." },
    { sel: "#esNav [data-act=es-palette]", t: "Aller à…", d: "Tape le nom d'une page pour y aller directement (raccourci ⌘K ou Ctrl K). Les pages rangées hors du menu, comme le registre complet des actions ou le bilan de santé détaillé, s'y trouvent aussi." },
    { sel: "#esNav [data-act=es-nav][data-id=aujourdhui]", t: "Aujourd'hui", d: "Ce qui t'attend aujourd'hui sur tous tes projets : actions en retard, réunions, comptes rendus à envoyer, alertes, conseils du coach." },
    { sel: "#esNav [data-act=es-nav][data-id=biblio]", t: "Bibliothèque", d: "Ce qui sert à tous les projets : le lexique (les mots soulignés en pointillés dans les pages y sont expliqués), les modèles de documents, le catalogue de risques et les retex de tous les projets." },
    { sel: "#esProjSel", t: "Le projet affiché", d: "Choisis ici le projet à piloter. Tout le menu en dessous concerne ce projet." },
    { sel: "#esNav [data-act=es-nav][data-id=sante]", t: "Santé du projet", d: "Le verdict du projet (dans les clous, à surveiller ou à traiter), les écarts avec comment les corriger, et les tendances. Le chiffre rouge = le nombre de points à traiter." },
    { sel: "#esNav [data-act=es-go]", t: "Le parcours et Ma mission", d: "Les étapes du projet, du recueil des besoins à la clôture. Sous l'étape en cours : Ma mission (le mode d'emploi de l'étape, avec le journal de bord et la charge) et les pages utiles à cette étape." },
    { sel: "#esNav [data-act=es-nav][data-id=informer]", t: "Préparer & informer", d: "La revue de la semaine (10 minutes pour faire le point), les messages difficiles prêts à relire, le copil en 4 étapes, le flash report et le kick-off, avec leurs diapos prêtes à présenter ou à capturer." },
    { sel: "#esNav [data-act=es-nav][data-id=actions]", t: "Mes actions", d: "Toutes les actions du projet à faire, d'où qu'elles viennent : réunions, risques, décisions, journal de bord." },
    { sel: "#esNav [data-act=es-plus]", t: "Toutes les pages", d: "Les autres pages du projet : planning, risques, budget, décisions, livrables, bénéfices, backlog… Celles qui serviront plus tard (recette, formation…) sont rangées sous « Pour plus tard » avec le nom de leur étape. La fiche du projet et le RACI sont dans Réglages du projet." },
    { sel: "#main", get t() { return /Mac|iPhone|iPad/.test(navigator.platform) ? "Une erreur ? ⌘ Z" : "Une erreur ? Ctrl Z"; }, get d() { const mac = /Mac|iPhone|iPad/.test(navigator.platform); const k = (...t) => t.map(x => `<kbd>${x}</kbd>`).join(" + ");
      return `Tout s'enregistre tout seul, et tout se rattrape : ${mac ? k("⌘", "Z") : k("Ctrl", "Z")} annule ta dernière action (un statut changé, une date, une suppression…), puis la précédente, jusqu'aux 20 dernières. ${mac ? k("⌘", "Maj", "Z") : k("Ctrl", "Maj", "Z")} rétablit ce que tu viens d'annuler. Dans un champ en cours de saisie, ce raccourci défait seulement ta frappe.`; } },
    { sel: "#esNav a[href^='manuel']", t: "L'aide", d: "Le manuel pas à pas, cette visite guidée à relancer quand tu veux, et « Quoi de neuf ? » pour les nouveautés. La langue se change dans les Réglages. Les ⓘ à côté des titres donnent l'aide de chaque bloc." },
  ];
  const etapesVisite = () => estEss() ? VISITE_ESS : VISITE;
  let visite = null;
  function lancerVisite() {
    closeModal(); lsSet("visite", "faite");
    if (S.projets.length) { if (!proj()) S.actif = S.projets[0].id; ui.toutesPages = false; allerA("projet", "cockpit"); }
    visite = { i: 0 }; etapeVisite(0);
  }
  function finirVisite() { visite = null; $("#visite")?.remove(); }
  function etapeVisite(i) {
    const V = etapesVisite(); const n = V.length;
    while (i < n && !document.querySelector(V[i].sel)?.getClientRects().length) i++;
    if (i >= n || i < 0) { finirVisite(); toast("🧭 Bonne route ! La visite se relance depuis le menu ❓"); return; }
    visite.i = i; const s = V[i]; const cible = document.querySelector(s.sel);
    // les éléments du haut de page : on remonte en haut ; les autres : juste ce qu'il faut pour les voir
    if (cible.closest(".topbar, #etapes, #tabs, #subtabs")) window.scrollTo(0, 0); else cible.scrollIntoView({ block: "nearest" });
    const R = cible.getBoundingClientRect(); const m = 6;
    let o = $("#visite"); if (!o) { o = document.createElement("div"); o.id = "visite"; document.body.appendChild(o); }
    // le halo reste dans l'écran, même pour un élément plus grand que la fenêtre
    const sx = Math.max(4, R.left - m), sy = Math.max(4, R.top - m);
    const sw = Math.min(innerWidth - 4, R.right + m) - sx, sh = Math.min(innerHeight - 4, R.bottom + m) - sy;
    const L = Math.min(Math.max(12, R.left), innerWidth - 372);
    o.innerHTML = `<div class="vis-spot" style="top:${sy}px;left:${sx}px;width:${sw}px;height:${sh}px"></div>
      <div class="vis-bulle" role="dialog" aria-label="Visite guidée" style="left:${L}px;top:0;visibility:hidden">
        <div class="row"><b>${s.t}</b><span class="spacer"></span><span class="muted" style="font-size:.8rem">${i + 1} / ${n}</span></div>
        <p>${s.d}</p>
        <div class="row"><button class="btn ghost small" data-act="vis-fin">Passer</button><span class="spacer"></span>${i ? `<button class="btn ghost small" data-act="vis-prec">← Précédent</button>` : ""}<button class="btn small" data-act="vis-suiv">${i === n - 1 ? "Terminer" : "Suivant →"}</button></div></div>`;
    // la bulle : sous l'élément, sinon au-dessus, sinon en bas de l'écran ; toujours entièrement visible
    const b = o.querySelector(".vis-bulle"); const h = b.offsetHeight;
    let top = R.bottom + 14 + h < innerHeight - 12 ? R.bottom + 14 : R.top - 14 - h > 12 ? R.top - 14 - h : innerHeight - h - 24;
    // élément du menu de gauche : la bulle se place à sa droite, pour ne pas cacher le menu
    if (cible.closest("#esNav")) { top = R.top; b.style.left = Math.min(R.right + 16, innerWidth - 372) + "px"; }
    top = Math.min(Math.max(12, top), innerHeight - h - 12);
    b.style.top = top + "px"; b.style.visibility = "";
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const a = el.dataset.act;
    if (a === "visite") { e.preventDefault(); lancerVisite(); }
    else if (a === "nouveautes") { e.preventDefault(); ouvrirNouveautes(); }
    else if (a === "nv-historique") { closeModal(); ui.plis["rg-nouveautes"] = true; allerA("reglages"); }
    else if (a === "vis-suiv" && visite) etapeVisite(visite.i + 1);
    else if (a === "vis-prec" && visite) { let i = visite.i - 1; while (i > 0 && !document.querySelector(etapesVisite()[i].sel)?.getClientRects().length) i--; etapeVisite(i); }
    else if (a === "vis-fin") finirVisite();
  });
  document.addEventListener("keydown", e => { if (visite && e.key === "Escape") finirVisite(); });
  addEventListener("resize", () => { if (visite) etapeVisite(visite.i); });

  // Au premier affichage de la session : nouveautés après une mise à jour, visite guidée pour un nouvel utilisateur
  let accueilFait = false;
  function accueilSession() {
    if (accueilFait || !connecte() || navigator.webdriver || !$("#modalBack").hidden) return;
    const vu = lsGet("nouveautes");
    // Première fois dans ce navigateur (ou vitrine) : la visite guidée, pas les nouveautés, qui ne parlent qu'à ceux qui connaissent déjà l'appli
    if (!vu || DEMO_MODE) lsSet("nouveautes", VERSION);
    else if (vNum(vu) < vNum(VERSION)) { accueilFait = true; ouvrirNouveautes(vu); return; }
    if ((!lsGet("visite") || (DEMO_MODE && !sessionStorage.getItem("cockpit-visite-vitrine"))) && S.projets.length) {
      accueilFait = true; try { sessionStorage.setItem("cockpit-visite-vitrine", "1"); } catch (_) {} setTimeout(lancerVisite, 400); }
  }

  // Épuration : les textes d'aide de la page deviennent une icône ⓘ dans le titre de leur bloc (survol ou clic pour lire)
  let compteurAides = 0;
  function plierAides() {
    document.querySelectorAll("#main .aide, #main .aide-i").forEach(el => {
      if (el.closest(".field, .modal, .info-pop, .tuile-edit") || !el.textContent.trim()) return;
      const bloc = el.closest(".panel, section, .coach-tete") || el.parentElement;
      const titre = bloc && [...bloc.querySelectorAll("h2, h3, .toolbar")].find(h => !h.closest(".info-pop") && (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
      const i = document.createElement("span"); i.className = "info-i"; i.tabIndex = 0; i.setAttribute("role", "button"); i.setAttribute("aria-label", "Aide");
      // la bulle elle-même décrit le bouton : son texte complet (et traduit) est lu par les lecteurs d'écran
      const idPop = "aide-" + (++compteurAides); i.setAttribute("aria-describedby", idPop);
      i.innerHTML = `ⓘ<span class="info-pop" id="${idPop}"></span>`; const pop = i.querySelector(".info-pop");
      el.classList.remove("aide", "aide-i", "muted", "cp-tools"); el.removeAttribute("style"); pop.appendChild(el);
      if (titre) { const h = titre.matches(".toolbar") ? titre.querySelector("h2, h3") || titre : titre; h.appendChild(i); } else bloc.insertBefore(i, bloc.firstChild);
    });
  }
  // Épuration : blocs repliables. Un élément [data-pli="clé"] devient un <details> dont le titre (h3) reste visible.
  // Fermé par défaut, ouvert par défaut avec [data-pli-ouvert] ; le choix de l'utilisateur est retenu pendant la session.
  Object.assign(ui, { plis: {} });
  function plierSections() {
    document.querySelectorAll("#main [data-pli]").forEach(el => {
      const cle = el.dataset.pli; const tete = [...el.children].find(c => c.matches("h3, .row")) || el.querySelector("h3");
      if (!tete) return;
      const d = document.createElement("details");
      d.className = el.className + " pli"; d.dataset.pliCle = cle;
      const st = el.getAttribute("style"); if (st) d.setAttribute("style", st);
      d.open = ui.plis[cle] ?? el.hasAttribute("data-pli-ouvert");
      const sum = document.createElement("summary"); sum.appendChild(tete); d.appendChild(sum);
      while (el.firstChild) d.appendChild(el.firstChild);
      el.replaceWith(d);
    });
  }
  document.addEventListener("toggle", e => { const d = e.target; if (d.matches?.("details[data-pli-cle]")) ui.plis[d.dataset.pliCle] = d.open; }, true);

  // un lien ou un bouton placé dans le titre d'un bloc repliable ne le replie pas
  document.addEventListener("click", e => { const s = e.target.closest("details[data-pli-cle] > summary"); if (s && e.target !== s && e.target.closest("[data-act], button, a, .info-i") && !e.target.matches("input, select, textarea")) e.preventDefault(); }, true);

  document.addEventListener("click", e => {
    const i = e.target.closest(".info-i");
    document.querySelectorAll(".info-i.ouvert").forEach(x => { if (x !== i) x.classList.remove("ouvert"); });
    if (i && !e.target.closest(".info-pop")) i.classList.toggle("ouvert");
  });

  // Liste de noms proposée dans les champs « responsable » / « propriétaire »
  function remplirListePersonnes() {
    const p = proj();
    const ids = p ? p.interlocuteurs.map(i => i.personneId) : [];
    const noms = [...new Set([...ids.map(id => personne(id)?.nom), ...S.annuaire.map(x => x.nom)].filter(Boolean))];
    $("#dlPersonnes").innerHTML = noms.map(n => `<option value="${esc(n)}">`).join("");
  }

  function allerA(ecran, module) {
    document.body.classList.remove("capture"); ui.essMine = false;
    if (module === "cr") { module = "instances"; ui.vueInst = "reunions"; ui.crSel = null; } // ancien onglet Réunions & CR
    ui.ecran = ecran; if (module) ui.module = module; ui.surligne = null;
    if (module === "planif") { ui.allerAujourdhui = true; ui.choixOuvert = false; }
    if (module === "identite") { ui.vuePP = "fiche"; ui.ficheMode = "lecture"; }
    if (module === "livrables") ui.livVue = "liste";
    if (module === "cockpit") ui.vueCk = "synthese";
    if (module === "instances" && ui.vueInst === "gonogo") ui.vueInst = "reunions";
    try { localStorage.setItem(KEY + "-module", ui.module); } catch (_) {}
    render(); window.scrollTo(0, 0);
  }

  function renderProjectBar() {
    const bar = $("#projectBar");
    if (!connecte()) { bar.innerHTML = ""; return; }
    const enProjet = ui.ecran === "projet" && proj();
    const opts = (enProjet ? "" : `<option value="" selected>Choisir un projet…</option>`) + S.projets.map(p => `<option value="${p.id}" ${enProjet && p.id === S.actif ? "selected" : ""}>${esc(p.emoji)} ${esc(p.nom)}</option>`).join("");
    bar.innerHTML = `
      ${S.projets.length ? `<button class="btn light ${ui.ecran === "portefeuille" ? "on" : ""}" data-act="portefeuille" title="Tous mes projets">🗂️ Portefeuille</button>
        <select class="project-select" id="projSel" aria-label="Projet affiché">${opts}</select>` : ""}
      ${S.projets.length ? (() => { const po = projetOuvert(); const n = nbAFaire(po?.id); return `<button class="btn light ${n ? "aj-on" : ""}" data-act="aujourdhui" title="${po ? `Ce qui t'attend aujourd'hui sur « ${esc(po.nom)} »` : "Ce qui t'attend aujourd'hui, sur tous tes projets"}">📌 À faire aujourd'hui${n ? `<span class="aj-badge">${n}</span>` : ""}</button>
        <button class="btn light ${po && ui.module === "cockpit" && ui.vueCk === "coach" ? "on" : ""}" data-act="coach-barre" title="${po ? `Le coach de « ${esc(po.nom)} » : que faire à cette étape ?` : "Le coach : la prochaine chose à faire sur chaque projet"}">🧭 Coach</button>`; })() : ""}
      <details class="menu-pts menu-aide"><summary class="btn light icon" title="Aide : manuel, visite guidée, nouveautés" aria-label="Aide">❓</summary><div class="menu-pts-liste">
        <a href="manuel/" target="_blank" rel="noopener">📖 Manuel utilisateur ↗</a>
        <button data-act="visite">🧭 Visite guidée</button>
        <button data-act="nouveautes">✨ Quoi de neuf ?</button>
      </div></details>
      <button class="btn light icon ${ui.ecran === "reglages" || ui.ecran === "annuaire" ? "on" : ""}" data-act="reglages" title="Réglages : mes données, annuaire, jours fériés et fermetures">⚙️</button>
      <button class="btn light" data-act="new-projet">➕ Projet</button>
      `;
  }

  function indicateurStockage() {
    const nom = nomSupport();
    const [ic, txt, cls] = {
      ok: [fichier.dir ? "📁" : "📄", nom + " ✓", ""],
      ecriture: ["⏳", nom, ""],
      attente: ["🔒", "Reconnecter " + nom, "warn"],
      erreur: ["⚠️", "Erreur fichier", "warn"],
      aucun: ["📁", "Choisir un dossier", "warn"],
    }[fichier.etat];
    return `<button class="btn light store-btn ${cls}" data-act="stockage" title="Où sont mes données ?">${ic} <span class="store-txt">${txt}</span></button>`;
  }

  const sousOnglet = (on, act, id, emoji, nom, extra = "") => `<button class="subtab ${on ? "active" : ""}" data-act="${act}" data-id="${id}"><span>${emoji}</span>${nom}${extra}</button>`;
  function renderTabs() {
    const p = proj();
    if (connecte() && ui.ecran === "annuaire") {
      $("#tabs").innerHTML = "";
      $("#subtabs").innerHTML = sousOnglet(ui.annuVue !== "charge", "pp-annu", "liste", "👥", "Liste des personnes") + sousOnglet(ui.annuVue === "charge", "pp-annu", "charge", "📊", "Charge tous projets");
      return;
    }
    if (connecte() && S.projets.length && ui.ecran !== "reglages" && (ui.ecran === "portefeuille" || !p)) {
      $("#tabs").innerHTML = "";
      $("#subtabs").innerHTML = [["cartes", "▦", "Cartes"], ["frise", "▬", "Frise"], ["rapport", "📊", "Rapport"]].map(([id, e, n]) => sousOnglet(ui.pfVue === id || (id === "cartes" && !["frise", "rapport"].includes(ui.pfVue)), "pf-vue", id, e, n)).join("");
      return;
    }
    if (!p || ui.ecran !== "projet" || !connecte()) { $("#tabs").innerHTML = ""; $("#subtabs").innerHTML = ""; return; }
    const st = statsRisques(p);
    const tl = enTimeline(p); const ev = tl ? etapeVue(p) : null; const permis = tl && !ui.toutesPages ? modulesEtape(p, ev) : null;
    if (permis) permis.add(ui.module);
    $("#tabs").innerHTML = (ev ? `<span class="tabs-etape" title="Pages de l'étape « ${esc(ev.nom)} »">${ev.emoji} ${esc(ev.court)}</span>` : "") + MODULES.filter(m => moduleActif(p, m.id) && (!permis || permis.has(m.id))).map(m => `
      <button class="tab ${ui.module === m.id ? "active" : ""}" data-act="module" data-id="${m.id}">
        <span>${m.emoji}</span>${m.nom}${m.id === "risques" && st.ouverts.length ? `<span class="count">${st.ouverts.length}</span>` : ""}${m.bientot ? `<span class="soon">bientôt</span>` : ""}
      </button>`).join("") + (ev ? `<button class="tab tab-toutes" data-act="et-toutes">${ui.toutesPages ? "▴ Pages de l'étape" : "Toutes les pages ▾"}</button>` : "");
    if (ui.module === "retex") {
      $("#subtabs").innerHTML = sousOnglet(ui.retexVue !== "biblio", "rx-vue", "atelier", "🎓", "Ce projet") + sousOnglet(ui.retexVue === "biblio", "rx-vue", "biblio", "📚", "Bibliothèque tous projets");
      return;
    }
    if (ui.module === "cockpit") {
      const nbRouge = (() => { try { return bilanSante(p).r; } catch (_) { return 0; } })();
      $("#subtabs").innerHTML = VUES_CK.filter(v => v.id !== "tendances" || !masque(p, "tendances")).map(v => `
        <button class="subtab ${ui.vueCk === v.id ? "active" : ""}" data-act="ck-vue" data-id="${v.id}"><span>${v.emoji}</span>${v.nom}${v.id === "sante" && nbRouge ? `<span class="count">${nbRouge}</span>` : ""}</button>`).join("");
      return;
    }
    if (ui.module === "identite") {
      $("#subtabs").innerHTML = VUES_PP.filter(v => !v.opt || opt(p, v.opt)).map(v => `
        <button class="subtab ${ui.vuePP === v.id ? "active" : ""}" data-act="pp-vue" data-id="${v.id}"><span>${v.emoji}</span>${v.nom}</button>`).join("");
      return;
    }
    if (ui.module === "decisions") {
      const nbAtt = p.decisions.filter(d => d.statut === "attente").length + copilsAStatuer(p).length;
      $("#subtabs").innerHTML = VUES_DEC.filter(v => v.id !== "choix" || choixVisible(p)).map(v => `
        <button class="subtab ${ui.vueDec === v.id ? "active" : ""}" data-act="dc-vue" data-id="${v.id}"><span>${v.emoji}</span>${v.nom}${v.id === "decisions" && nbAtt ? `<span class="count">${nbAtt}</span>` : ""}${v.id === "changements" && chgOuverts(p).length ? `<span class="count">${chgOuverts(p).length}</span>` : ""}</button>`).join("");
      return;
    }
    if (ui.module === "livrables") {
      $("#subtabs").innerHTML = VUES_LIV.map(v => sousOnglet(ui.livVue === v.id, "lv-vue", v.id, v.emoji, v.nom, v.id === "templates" ? `<span class="count">${TEMPLATES.length + modelesDe().length}</span>` : "")).join("");
      return;
    }
    if (ui.module === "instances") {
      $("#subtabs").innerHTML = VUES_INST.filter(v => v.id === "reunions" || v.libre || p.planning?.methode).map(v => `
        <button class="subtab ${ui.vueInst === v.id ? "active" : ""}" data-act="in-vue" data-id="${v.id}"><span>${v.emoji}</span>${v.nom}</button>`).join("");
      return;
    }
    if (ui.module === "qualite") {
      const Q = qualiteDe(p); const nb = Q.anomalies.mode === "ici" ? Q.anos.filter(anoOuverte).length : 0;
      $("#subtabs").innerHTML = sousOnglet(ui.vueQa !== "anomalies", "qa-vue", "tests", "🧪", "Tests") + sousOnglet(ui.vueQa === "anomalies", "qa-vue", "anomalies", "🐞", "Anomalies", nb ? `<span class="count">${nb}</span>` : "");
      return;
    }
    if (ui.module === "planif" && p.planning?.methode && !ui.choixOuvert) {
      $("#subtabs").innerHTML = VUES_PLANIF.filter(v => !v.sprints || p.planning.sprints.length).map(v => `
        <button class="subtab ${ui.vuePlanif === v.id ? "active" : ""}" data-act="pl-vue" data-id="${v.id}"><span>${v.emoji}</span>${v.nom}</button>`).join("");
      return;
    }
    if (ui.module !== "risques") { $("#subtabs").innerHTML = ""; return; }
    const nbActions = p.risques.reduce((n, r) => n + r.actions.filter(a => !a.fait).length, 0);
    const counts = { registre: st.ouverts.length, actions: nbActions, problemes: problemesOuverts(p).length || null };
    $("#subtabs").innerHTML = VUES.map(v => `
      <button class="subtab ${ui.vue === v.id ? "active" : ""}" data-act="vue" data-id="${v.id}">
        <span>${v.emoji}</span>${v.nom}${counts[v.id] != null ? `<span class="count">${counts[v.id]}</span>` : ""}
      </button>`).join("");
  }

  // ═══════════════ Vue : Bienvenue
  function vueBienvenue() {
    return `<div class="welcome">
      <span class="hero">🧭</span>
      <h1>Bienvenue dans ton Cockpit Projet</h1>
      <p class="muted">La fiche d'identité, le planning, les risques, les copils, les livrables et le suivi après la mise en production de tes projets, au même endroit.</p>
      <div class="steps">
        <div class="step"><div class="n">1️⃣</div><b>Crée un projet</b><p class="muted">Nom, dates, budget, enjeu.</p></div>
        <div class="step"><div class="n">2️⃣</div><b>Ajoute les interlocuteurs</b><p class="muted">Depuis l'annuaire commun à tous tes projets.</p></div>
        <div class="step"><div class="n">3️⃣</div><b>Identifie les risques</b><p class="muted">Avec le catalogue de ${window.CATALOGUE.length} risques et la matrice 3×3.</p></div>
        <div class="step"><div class="n">4️⃣</div><b>Pilote depuis le cockpit</b><p class="muted">Tout ton projet en un coup d'œil.</p></div>
      </div>
      <button class="btn" style="font-size:1.2rem;padding:14px 26px" data-act="new-projet">🚀 Créer mon premier projet</button>
      <p class="muted" style="margin-top:14px">ou <span class="link" data-act="fs-ajout-projet">ajouter un projet (fichier .json)</span> · <span class="link" data-act="import">importer une copie de sauvegarde</span></p>
    </div>`;
  }

  // ═══════════════ Vue : Portefeuille (tous les projets)
  function vuePortefeuille() {
    const carte = p => {
      const st = statsRisques(p); const av = avancementTemps(p); const sponsor = nomRole(p, "Sponsor");
      return `<div class="pf-card" style="--c:${p.couleur}" data-act="ouvrir-projet" data-id="${p.id}" role="button" tabindex="0">
        <div class="row" style="flex-wrap:nowrap">
          <div class="project-emoji pf-emoji" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
          <div style="flex:1;min-width:0"><div class="pf-nom">${esc(p.nom)}</div>
            <div class="muted pf-sub">${p.code ? `<span class="code-pill">${esc(p.code)}</span>` : ""}${p.dateDebut ? `${fmtDate(p.dateDebut)} → ${p.dateFin ? fmtDate(p.dateFin) : "fin non fixée"}` : "Dates à préciser"}</div></div>
        </div>
        ${p.enjeu ? `<div class="pf-enjeu">${esc(p.enjeu)}</div>` : ""}
        <div class="row pr-badges">${badgesProfil(p)}</div>
        ${enTimeline(p) ? (() => { const A = etapesActives(p); const e = etapeCourante(p); const r = rangCourant(p, A); const ret = r < A.length ? retardEtape(p, e) : 0; return `<div><div class="row pf-mini"><span>${r >= A.length ? "🏁 Projet clos" : `${e.emoji} Étape : <b>${esc(e.nom)}</b> (${r + 1}/${A.length})`}</span><span class="spacer"></span>${ret ? `<span class="txt-danger">⏰ +${ret} j</span>` : ""}</div>
          <div class="pf-etapes">${A.map((x, k) => `<span class="${k < r ? "fini" : k === r ? "cours" : ""}" title="${esc(x.nom)}"></span>`).join("")}</div></div>`; })() : ""}
        ${av ? `<div><div class="row pf-mini"><span>⏳ Temps écoulé</span><span class="spacer"></span><span>${Math.round(av.pct * 100)} %</span></div><div class="progress time"><div style="width:${av.pct * 100}%"></div></div></div>` : ""}
        <div class="row pf-mini">
          ${sponsor ? `<span>👤 Sponsor : ${esc(sponsor)}</span>` : ""}
          ${opt(p, "budget") && fmtMontant(p.budget) ? `<span>💶 ${fmtMontant(p.budget)}</span>` : ""}
          ${opt(p, "budget") && budgetDe(p).lignes.length ? (() => { const T = totauxBudget(p); return `<span class="${T.ecart > 0.005 ? "txt-danger" : ""}">💸 ${Math.round(T.conso * 100)} % consommé${T.ecart > 0.005 ? ` · dépassement ${fmtB(p, T.ecart)}` : ""}</span>`; })() : ""}
        </div>
        ${p.planning?.methode ? (() => { const spr = sprintEnCours(p.planning); const cop = prochainsPlanning(p).find(x => x.type === "copil"); return `<div class="row pf-mini">
          <span>${METHODES[p.planning.methode].emoji} ${METHODES[p.planning.methode].nom}${spr ? ` · sprint ${spr.num} en cours` : ""}</span>
          ${cop ? `<span>🏛️ Prochain copil : ${fmtJM(cop.d)}</span>` : ""}</div>`; })() : ""}
        <div class="row">
          ${pastilleSante(bilanSante(p))}
          ${(() => { const H = horsTolerance(p); return H.length ? `<span class="pill danger" title="Hors tolérance : ${esc(H.map(x => AXES_TOL[x.axe].nom).join(", "))}${H.every(x => x.silence) ? " (escaladé)" : ""}">🚨 Hors tolérance</span>` : ""; })()}
          <span class="pill soft">🎯 ${st.ouverts.length} risque(s) ouvert(s)</span>
          ${st.critiques.length ? `<span class="pill warn">${st.critiques.length} élevé(s) ou critique(s)</span>` : ""}
          ${st.retard.length ? `<span class="pill danger">⏰ ${st.retard.length} action(s) en retard</span>` : ""}
        </div>
      </div>`;
    };
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🗂️ Portefeuille de projets</h2><span class="muted">${S.projets.length} projet(s)</span>
        ${filtresPortefeuille()}
        <span class="spacer"></span>
        <button class="btn ghost" data-act="fs-ajout-projet" title="Ouvrir le fichier .json d'un projet envoyé par un collègue">📥 Ajouter un projet</button>
        <button class="btn" data-act="new-projet">🚀 Nouveau projet</button></div>
      ${ui.pfVue === "rapport" ? vueRapportPortefeuille() : ui.pfVue === "frise" ? vueFrisePortefeuille() : `<div class="pf-grid">${S.projets.filter(filtrePf).map(carte).join("")}
        <button class="pf-card pf-new" data-act="new-projet"><span style="font-size:1.6rem">➕</span>Nouveau projet</button>
      </div>`}`;
  }

  // ═══════════════ Vue : Cockpit (vue d'ensemble d'un projet)
  function enteteProjet(p) {
    const av = avancementTemps(p);
    return `<div class="project-header">
      <div class="project-emoji" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
      <div style="flex:1;min-width:240px">
        <div class="row" style="gap:8px"><h2 style="margin:0">${esc(p.nom)}</h2>${p.code ? `<span class="code-pill">${esc(p.code)}</span>` : ""}</div>
        <div class="muted">${p.dateDebut ? `📅 ${fmtDate(p.dateDebut)} → ${p.dateFin ? `${fmtDate(p.dateFin)} <span class="pill soft">${p.finFerme ? "date ferme" : "date estimée"}</span>` : "fin non fixée"}` : "📅 Dates à préciser"}
          ${opt(p, "budget") && fmtMontant(p.budget) ? ` · 💶 ${fmtMontant(p.budget)}` : ""}
          ${av ? ` · ⏳ ${av.restants >= 0 ? `J-${av.restants}` : `échéance dépassée de ${-av.restants} j`}` : ""}</div>
      </div>
      <details class="menu-pts"><summary class="btn ghost small" title="Plus d'actions" aria-label="Plus d'actions">⋯</summary><div class="menu-pts-liste">
        <button data-act="fiche-saisie">✏️ Modifier la fiche</button>
        <button data-act="tu-rapport">📤 Rapport à partager</button>
        ${ui.module === "cockpit" && (ui.vueCk || "synthese") === "synthese" ? `<button data-act="tu-perso">⚙️ Personnaliser les tuiles</button>` : ""}
      </div></details>
    </div>`;
  }

  function vueCockpit() {
    const p = proj(); const st = statsRisques(p); const av = avancementTemps(p);
    const t = today();
    const echeances = [
      ...p.risques.flatMap(r => r.actions.filter(a => !a.fait && a.echeance && a.echeance >= t).map(a => ({ d: a.echeance, ic: "🛠️", txt: a.texte || "Action sans libellé", sous: `R${numero(r)} · ${r.titre}`, id: r.id }))),
      ...p.risques.filter(r => !CLOS.has(r.statut) && r.revue && r.revue >= t).map(r => ({ d: r.revue, ic: "🔁", txt: `Revue du risque R${numero(r)}`, sous: r.titre, id: r.id })),
      ...prochainsPlanning(p),
      ...actionsToutes(p).filter(x => !x.r && !x.a.fait && x.a.echeance && x.a.echeance >= t).map(x => ({ d: x.a.echeance, ic: "✅", txt: x.a.texte, sous: x.lib, action: x.a.id })),
    ].sort((a, b) => a.d.localeCompare(b.d)).slice(0, 7);
    const pl = p.planning; const spr = sprintEnCours(pl);
    const jalonSuivant = pl?.methode ? pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
    const cles = ["Sponsor", "Directeur de projet", "Chef de projet", "Product Owner", "Scrum Master"].map(role => ({ role, n: nomRole(p, role) })).filter(x => x.n);
    const tuile = m => `<button class="brick ${m.bientot ? "soon-brick" : ""}" data-act="module" data-id="${m.id}"><span class="brick-ic">${m.emoji}</span><b>${m.nom}</b><span class="muted">${m.bientot ? "Bientôt disponible" : "Ouvrir"}</span></button>`;
    return `
      ${enteteProjet(p)}
      ${bandeauTolerance(p)}
      ${grilleTuiles(p, {
        avancement: `<div class="panel">
          <h3>⏳ Avancement calendaire</h3>
          ${av ? `<div class="av-tete"><b>${Math.round(av.pct * 100)} %</b><span>du temps écoulé</span><span class="spacer"></span><span class="av-reste ${av.restants < 0 ? "txt-danger" : ""}" title="${av.restants >= 0 ? `${av.restants} jours restants sur ${av.total}` : `date de fin dépassée de ${-av.restants} jours`}">${av.restants >= 0 ? `J-${av.restants}` : `+${-av.restants} j`}</span></div>
            <div class="progress time big"><div style="width:${av.pct * 100}%"></div></div>
            <div class="av-bornes"><span>${fmtDate(p.dateDebut)}</span><span>${fmtDate(p.dateFin)}</span></div>`
            : `<p class="muted">${p.dateFin ? "Vérifie les dates : la fin doit être après le début." : "Renseigne une date de fin pour suivre l'avancement calendaire."}</p>`}
          ${pl?.methode ? (() => {
            const L = [];
            const ligne = (lib, val, sous, attrs = "") => L.push(`<div class="av-ligne ${attrs ? "clic" : ""}" ${attrs}><span class="av-lib">${lib}</span><span class="av-val"><b>${val}</b>${sous ? `<small>${sous}</small>` : ""}</span></div>`);
            { const AR = avancementReel(p); if (AR) ligne("Avancement réel", `${Math.round(AR.reel * 100)} %`, `prévu ${Math.round(AR.prevu * 100)} % · ${libEcartAv(AR)}`, `data-act="pl-vue" data-id="jalons" data-module="planif"`); }
            if (spr) { const ouvres = d => diffJ(spr.debut, d) - Math.floor(diffJ(spr.debut, d) / 7) * 2 + 1; ligne("Sprint en cours", `Sprint ${spr.num}`, `jour ${ouvres(t)} sur ${ouvres(spr.fin)}`); }
            if (jalonSuivant) { const g = glissement(jalonSuivant); ligne("Prochain jalon", esc(jalonSuivant.nom), `${fmtDate(jalonSuivant.date)}${g ? ` · <span class="${g > 0 ? "txt-danger" : "txt-ok"}">${g > 0 ? "+" : ""}${g} j</span>` : ""}`, `data-act="module" data-id="planif"`); }
            const A = analyseBacklog(p);
            if (A) ligne("Backlog", `${Math.round(A.pct * 100)} % terminé`, A.dateFinEstimee ? `fin estimée le ${fmtDate(A.dateFinEstimee)}` : "", `data-act="module" data-id="backlog"`);
            const j = jalonMEP(p);
            if (j && !j.atteint && (p.gonogo || (j.date >= t && j.date <= addJ(t, 45)))) { const E = evalGoNoGo(p); const V = p.gonogo.verdict ? VERDICTS_GNG[p.gonogo.verdict.v] : null; ligne("Go / No-Go", V ? `${V.emoji} ${V.nom}` : E.reco.lib, V ? `décidé le ${fmtDate(p.gonogo.verdict.date)}` : `${E.ok.length} critères remplis sur ${E.C.length}`, `data-act="pl-vue" data-id="gonogo" data-module="planif"`); }
            return `<div class="av-liste">${L.join("")}</div><span class="link" data-act="module" data-id="planif">Voir la frise →</span>`;
          })()
          : `<p class="muted" style="font-size:.85rem;margin:10px 0 0">🗓️ <span class="link" data-act="module" data-id="planif">Mettre en place la planification</span> (méthode, sprints, jalons, copils).</p>`}
        </div>`,
        risques: `<div class="panel">
          <div class="row" style="margin-bottom:8px"><h3 style="margin:0">🎯 Risques</h3><span class="spacer"></span><span class="link" data-act="module" data-id="risques">Ouvrir le radar →</span></div>
          <div class="mini-kpis">
            <div><b>${st.ouverts.length}</b><span>ouverts</span></div>
            <div class="${st.critiques.length ? "warn" : ""}"><b>${st.critiques.length}</b><span>élevés ou critiques</span></div>
            <div class="${st.retard.length ? "danger" : ""}"><b>${st.retard.length}</b><span>actions en retard</span></div>
          </div>
          ${st.ouverts.length ? miniMatrice(st.ouverts) : `<p class="muted">Aucun risque ouvert. <span class="link" data-act="vue-risques" data-id="catalogue">Ouvrir le catalogue</span></p>`}
        </div>`,
        echeances: `<div class="panel">
          <h3>📅 ${window.I18N?.t("dashboard.upcomingDeadlines") || "Prochaines échéances"}</h3>
          ${echeances.length ? echeances.map(e => `<div class="top-item" ${e.action ? `data-act="dc-edit" data-id="${e.action}"` : e.planif ? `data-act="pl-open" data-k="${e.planif}" data-id="${e.id}"` : `data-act="open" data-id="${e.id}"`}><span class="date-chip">${fmtDate(e.d).replace(/ \d{4}$/, "")}</span><div style="flex:1"><b>${e.ic} ${esc(e.txt)}</b><div class="muted" style="font-size:.82rem">${esc(e.sous)}</div></div></div>`).join("")
            : `<p class="muted">Aucune échéance à venir.</p>`}
        </div>`,
        meteo: `<div class="panel">${panneauMeteo(p)}</div>`,
        decisions: `<div class="panel">
          ${(() => { const A = actionsToutes(p); const ouv = A.filter(x => !x.a.fait); const ret = ouv.filter(x => x.a.echeance && x.a.echeance < t); const att = p.decisions.filter(d => d.statut === "attente").length + copilsAStatuer(p).length;
            const der = p.decisions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
            return `<div class="row" style="margin-bottom:8px"><h3 style="margin:0">📒 Décisions & actions</h3><span class="spacer"></span><span class="link" data-act="module" data-id="decisions">Ouvrir →</span></div>
            <div class="mini-kpis"><div><b>${ouv.length}</b><span>actions ouvertes</span></div><div class="${ret.length ? "danger" : ""}"><b>${ret.length}</b><span>en retard</span></div><div class="${att ? "warn" : ""}"><b>${att}</b><span>décision(s) à statuer</span></div></div>
            ${chgOuverts(p).length ? `<div class="kv clic" data-act="dc-vue" data-id="changements" data-module="decisions"><span>🔄 ${chgOuverts(p).length} demande(s) de changement à traiter</span><span class="link">Voir →</span></div>` : ""}
            ${der.length ? der.map(d => `<div class="kv clic" data-act="dc-edit-dec" data-id="${d.id}"><span>${STATUTS_DEC[d.statut].emoji} ${esc(tronque(d.titre, 44))}</span><span class="muted">${fmtJM(d.date)}</span></div>`).join("") : `<p class="muted" style="margin:0">Aucune décision enregistrée.</p>`}`; })()}
        </div>`,
        interlocuteurs: `<div class="panel">
          <div class="row" style="margin-bottom:8px"><h3 style="margin:0">👥 Interlocuteurs clés</h3><span class="spacer"></span><span class="link" data-act="module" data-id="identite">Gérer →</span></div>
          ${cles.length ? cles.map(c => `<div class="kv"><span class="muted">${c.role}</span><b>${esc(c.n)}</b></div>`).join("") : `<p class="muted">Aucun interlocuteur clé. <span class="link" data-act="module" data-id="identite">En ajouter</span></p>`}
          ${p.interlocuteurs.length ? `<p class="muted" style="font-size:.82rem;margin:8px 0 0">${p.interlocuteurs.length} interlocuteur(s) au total · ${p.interlocuteurs.filter(i => i.copil).length} invité(s) au copil</p>` : ""}
        </div>`
      })}`;
  }

  function vueAVenir() {
    const m = MODULES.find(x => x.id === ui.module);
    return `${enteteProjet(proj())}<div class="empty" style="text-align:left;max-width:720px;margin:0 auto">
      <span class="big" style="text-align:center">${m.emoji}</span>
      <h3 style="text-align:center">${m.nom} : brique en préparation</h3>
      <p class="muted" style="text-align:center">Voici ce qu'elle contiendra :</p>
      <ul>${(A_VENIR[m.id] || []).map(x => `<li>${x}</li>`).join("")}</ul>
    </div>`;
  }

  // ═══════════════ Vue : Fiche d'identité (saisie directe, enregistrement automatique)
  const champ = (p, k, label, opts = {}) => {
    const v = esc(p[k]);
    const input = opts.area ? `<textarea data-f="${k}" placeholder="${opts.ph || ""}" ${opts.rows ? `rows="${opts.rows}"` : ""}>${v}</textarea>`
      : `<input type="${opts.type || "text"}" data-f="${k}" value="${v}" placeholder="${opts.ph || ""}">`;
    return `<div class="field ${opts.cls || ""}"><label>${label}</label>${input}${opts.aide ? `<div class="aide">${opts.aide}</div>` : ""}</div>`;
  };

  function blocInterlocuteurs(p) {
    const dispo = S.annuaire.filter(x => !p.interlocuteurs.some(i => i.personneId === x.id)).sort((a, b) => a.nom.localeCompare(b.nom));
    const optsRoles = sel => ROLES.map(r => `<option ${r === sel ? "selected" : ""}>${r}</option>`).join("");
    return `
      ${p.interlocuteurs.length ? `<div class="int-table">
        <div class="int-row int-headrow"><span>Nom</span><span>Rôle sur le projet</span><span title="Invité au copil">Copil</span><span></span></div>
        ${p.interlocuteurs.map(i => { const x = personne(i.personneId) || { nom: "(personne supprimée)" }; return `
          <div class="int-row">
            <div><span class="link" style="font-size:.95rem" data-act="edit-personne" data-id="${i.personneId}">${esc(x.nom)}</span><div class="muted" style="font-size:.8rem">${[x.fonction, x.entite].filter(Boolean).map(esc).join(" · ")}</div></div>
            <select data-int-role="${i.id}">${optsRoles(i.role)}</select>
            <label class="copil-check" title="Invité au copil"><input type="checkbox" data-int-copil="${i.id}" ${i.copil ? "checked" : ""}></label>
            <button class="x-btn" data-act="retirer-int" data-id="${i.id}" title="Retirer du projet (reste dans l'annuaire)">✕</button>
          </div>`; }).join("")}
      </div>` : `<p class="muted">Aucun interlocuteur pour l'instant.</p>`}
      <div class="row int-add">
        ${dispo.length ? `<select id="intPers"><option value="">Choisir dans l'annuaire…</option>${dispo.map(x => `<option value="${x.id}">${esc(x.nom)}${x.entite ? " · " + esc(x.entite) : ""}</option>`).join("")}</select>
          <select id="intRole">${optsRoles("Équipe projet")}</select>
          <button class="btn small" data-act="ajout-int">＋ Ajouter</button><span class="muted">ou</span>` : ""}
        <button class="btn small ghost" data-act="nouvelle-personne-int">👤 Nouvelle personne</button>
      </div>`;
  }

  function vueIdentite() {
    const p = proj();
    if (ui.ficheMode !== "saisie") return vueIdentiteLecture(p);
    const dateKo = p.dateDebut && p.dateFin && p.dateFin < p.dateDebut;
    return `
      <div class="toolbar"><h2 style="margin:0">🪪 Fiche d'identité</h2>${basculeFiche()}<span class="muted">Chaque modification est enregistrée automatiquement</span><span class="spacer"></span><button class="btn small" data-act="fiche-mode" data-id="lecture">✓ Terminé</button></div>
      ${bandeauProfil(p)}
      <div class="id-grid">
        <section class="panel">
          <h3>📌 L'essentiel</h3>
          ${exemple("fiche")}
          <div class="two">${champ(p, "nom", "Nom du projet *", { ph: "Ex : Refonte du portail client" })}${champ(p, "code", "Code projet", { ph: "Ex : PRJ-2026-014" })}</div>
          <div class="field"><label>Emoji et couleur</label>
            <div class="row"><div class="emoji-pick es-garde-emoji">${EMOJIS.map(e => `<button data-act="set-emoji" data-id="${e}" class="${e === p.emoji ? "on" : ""}">${e}</button>`).join("")}</div></div>
            <div class="color-pick" style="margin-top:8px">${COLORS.map(c => `<button data-act="set-couleur" data-id="${c}" class="${c === p.couleur ? "on" : ""}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join("")}</div>
          </div>
          ${champ(p, "description", "Description / contexte", { area: true, ph: "De quoi s'agit-il ? Pour qui ?" })}
          ${champ(p, "enjeu", "Enjeu", { area: true, ph: "Pourquoi ce projet existe : gain attendu, risque si on ne le fait pas…" })}
          ${champ(p, "objectifs", "Objectifs mesurables", { area: true, ph: "Un objectif par ligne. Ex : réduire de 30 % le délai de traitement" })}
          <div class="two">${champ(p, "perimetreIn", "Dans le périmètre", { area: true, ph: "Ce qui est inclus" })}${champ(p, "perimetreOut", "Hors périmètre", { area: true, ph: "Ce qui est exclu" })}</div>
        </section>
        <div class="id-side">
          <section class="panel">
            <h3>📅 Calendrier</h3>
            <div class="two">${champ(p, "dateDebut", "Date de début *", { type: "date" })}${champ(p, "dateFin", "Date de fin", { type: "date", aide: "Facultative" })}</div>
            ${dateKo ? `<div class="alert">⚠️ La date de fin est avant la date de début.</div>` : ""}
            <div class="seg2" role="group" aria-label="Nature de la date de fin">
              <button class="${!p.finFerme ? "on" : ""}" data-act="fin-ferme" data-id="0">Date estimée</button>
              <button class="${p.finFerme ? "on" : ""}" data-act="fin-ferme" data-id="1">Date ferme (engagement)</button>
            </div>
          </section>
          ${blocProfilFiche(p)}
          ${opt(p, "budget") ? `          <section class="panel">
            <h3>💶 Budget</h3>
            <div class="row" style="flex-wrap:nowrap">
              <input class="inp" type="number" min="0" step="any" data-budget="montant" value="${esc(p.budget.montant)}" placeholder="Montant" style="flex:1">
              <select class="inp" data-budget="unite">${Object.entries(UNITES).map(([k, v]) => `<option value="${k}" ${k === p.budget.unite ? "selected" : ""}>${v}</option>`).join("")}</select>
            </div>
            <div class="aide">Enveloppe accordée au projet. <span class="link" data-act="module" data-id="budget">Suivi détaillé (prévu, engagé, consommé) →</span></div>
          </section>` : ""}
          <section class="panel">
            <h3>📋 Outil de backlog</h3>
            <div class="row" style="flex-wrap:nowrap">
              <select class="inp" data-blf="outil" style="width:auto"><option value="">Outil…</option>${Object.entries(OUTILS_BL).map(([k, v]) => `<option value="${k}" ${backlogDe(p).outil === k ? "selected" : ""}>${v}</option>`).join("")}</select>
              <input class="inp" data-blf="url" value="${esc(backlogDe(p).url)}" placeholder="https://… (tableau ou backlog du projet)" style="flex:1">
              ${backlogDe(p).url ? `<a class="btn ghost icon small" href="${esc(backlogDe(p).url)}" target="_blank" rel="noopener" title="Ouvrir">↗</a>` : ""}
            </div>
            <div class="aide">Le backlog reste dans ${OUTILS_BL[backlogDe(p).outil] || "ton outil"}. <span class="link" data-act="module" data-id="backlog">Analyse du backlog (import CSV) →</span></div>
          </section>
          <section class="panel">
            <h3>🔗 Liens utiles</h3>
            ${p.liens.map(l => `<div class="lien-row"><input class="inp" data-lien="${l.id}" data-k="libelle" value="${esc(l.libelle)}" placeholder="Libellé (Jira, Confluence…)"><input class="inp" data-lien="${l.id}" data-k="url" value="${esc(l.url)}" placeholder="https://…">${l.url ? `<a class="btn ghost icon small" href="${esc(l.url)}" target="_blank" rel="noopener" title="Ouvrir">↗</a>` : ""}<button class="x-btn" data-act="suppr-lien" data-id="${l.id}" title="Supprimer">✕</button></div>`).join("")}
            <button class="btn small ghost" data-act="ajout-lien">＋ Ajouter un lien</button>
          </section>
        </div>
        ${blocEtapesFiche(p)}
        ${blocToleranceFiche(p)}
        <section class="panel id-wide">
          <h3>👥 Interlocuteurs</h3>
          <p class="muted" style="margin-top:-4px;font-size:.88rem">Les personnes viennent de l'annuaire commun : saisies une fois, réutilisables dans tous tes projets.</p>
          ${blocInterlocuteurs(p)}
        </section>
        <section class="panel id-wide">
          <h3>🗒️ Notes</h3>
          <textarea class="inp" data-f="notes" data-capt="${p.id}" rows="5" placeholder="Contexte, historique, points d'attention… (tu peux y coller une capture d'écran)">${esc(p.notes)}</textarea>
          ${zoneCaptures(p)}
        </section>
      </div>`;
  }

  // ═══════════════ Vue : Annuaire commun
  function vueAnnuaire() { return ui.annuVue === "charge" ? vueChargeGlobale() : vueAnnuaireListe(); }
  function vueAnnuaireListe() {
    const q = ui.qAnnuaire.trim().toLowerCase();
    const liste = S.annuaire.filter(x => !q || [x.nom, x.fonction, x.entite, x.email].join(" ").toLowerCase().includes(q)).sort((a, b) => a.nom.localeCompare(b.nom));
    const projetsDe = id => S.projets.filter(p => p.interlocuteurs.some(i => i.personneId === id));
    return `
      <div class="toolbar"><button class="btn ghost small" data-act="reglages">← Réglages</button><h2 style="margin:0">👥 Annuaire</h2>${segAnnuaire()}<span class="muted">${S.annuaire.length} personne(s), communes à tous tes projets</span><span class="spacer"></span>
        <input class="search" id="searchAnnuaire" type="search" placeholder="🔎 Rechercher" value="${esc(ui.qAnnuaire)}" style="max-width:260px">
        <button class="btn" data-act="nouvelle-personne">👤 Ajouter une personne</button></div>
      ${S.annuaire.length === 0 ? `<div class="empty"><span class="big">👥</span>L'annuaire est vide. Ajoute les personnes avec qui tu travailles : tu les retrouveras dans tous tes projets.</div>`
        : `<div class="panel" style="padding:6px 0"><table class="annu">
          <thead><tr><th>Nom</th><th>Fonction</th><th>Entité</th><th>Contact</th><th>Projets</th><th></th></tr></thead>
          <tbody>${liste.map(x => `<tr>
            <td><span class="link" style="font-size:.95rem" data-act="edit-personne" data-id="${x.id}">${esc(x.nom)}</span></td>
            <td>${esc(x.fonction)}</td><td>${esc(x.entite)}</td>
            <td class="muted">${x.email ? `<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : ""}${x.email && x.tel ? "<br>" : ""}${esc(x.tel)}</td>
            <td>${projetsDe(x.id).map(p => `<span class="pill soft" title="${esc(p.nom)}">${esc(p.emoji)} ${esc(p.nom)}</span>`).join(" ")}</td>
            <td style="text-align:right"><button class="x-btn" data-act="suppr-personne" data-id="${x.id}" title="Supprimer de l'annuaire">✕</button></td>
          </tr>`).join("") || `<tr><td colspan="6" class="muted">Aucun résultat.</td></tr>`}</tbody></table></div>`}`;
  }
