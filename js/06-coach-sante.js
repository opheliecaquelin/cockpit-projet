// Cockpit Projet · 06-coach-sante.js : Coach par étape, santé du projet, tolérances et escalade, bénéfices, conduite du changement, profil, contrats, grille de choix.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Coach par étape : le mode d'emploi de chaque étape du projet
  // ═══════════════════════════════════════════════════════════════
  // pas = [clé, libellé, détection (p → vrai/faux, ou null = à cocher à la main), lien]
  // lien = ["page", module, sous-onglet] ou ["tpl", id du template]
  const nbLiv = (p, test) => (p.livrables || []).filter(test).length;
  const reuFaites = (p, type) => (p.planning?.reunions || []).filter(r => r.type === type && !r.annulee && (realisee(r) || r.date < today() || (r.tenueLe && r.date <= today())));
  const decValidee = (p, re) => p.decisions.some(d => d.statut === "validee" && re.test(`${d.titre} ${d.description || ""}`));
  const budgetPrevu = p => { try { return totauxBudget(p).prevu > 0; } catch (_) { return false; } };
  // Risques ouverts sans action : eleves (note 6 ou plus, sauf si l'alerte a été acceptée dans Santé du projet) et autres (note 3 à 5)
  function risquesSansAction(p) {
    const O = statsRisques(p).ouverts.slice().sort((a, b) => crit(b) - crit(a)); const acc = santeDe(p).acceptees.risqueSansAction;
    return { eleves: acc && (!acc.revoirLe || acc.revoirLe > today()) ? [] : O.filter(r => crit(r) >= 6 && !r.actions.some(a => !a.fait)), autres: O.filter(r => crit(r) >= 3 && crit(r) < 6 && !r.actions.length) };
  }
  // à revoir : jamais revu (pas de date de revue), revue dépassée, ou élevé sans action en cours
  const risquesARevoir = p => { const E = risquesSansAction(p).eleves; const O = statsRisques(p).ouverts.filter(r => !r.revue || r.revue < today() || E.includes(r)); return O.sort((a, b) => crit(b) - crit(a)); };
  const COACH = {
    opportunite: {
      objectif: "Décider, avec un sponsor, si le sujet mérite d'être étudié : quel problème, pour qui, et quel gain on en attend.",
      pas: [
        ["enjeu", "Écrire l'enjeu : le problème à résoudre et ce qu'on y gagne", p => !!(p.enjeu || "").trim(), ["page", "identite", "fiche"]],
        ["sponsor", "Trouver un sponsor prêt à porter le sujet", p => aRole(p, /sponsor/i), ["page", "identite", "fiche"]],
        ["interloc", "Identifier les bénéficiaires et les premiers interlocuteurs", p => p.interlocuteurs.length >= 2, ["page", "identite", "fiche"]],
        ["freins", "Repérer les premiers risques et freins", p => p.risques.length > 0, ["page", "risques", "catalogue"]],
        ["ordre", "Donner un ordre de grandeur de durée et de coût", p => !!p.dateFin || num(p.budget?.montant) > 0, ["page", "identite", "fiche"]],
        ["decision", "Obtenir la décision d'étudier le projet", p => p.decisions.some(d => d.statut === "validee"), ["page", "decisions", "decisions"]],
      ],
      pieges: ["Partir sur une solution avant d'avoir compris le problème", "Lancer l'étude sans sponsor identifié", "Promettre une date avant d'avoir cadré"],
      questions: ["Quel problème résout-on, et pour qui ?", "Que se passe-t-il si on ne fait rien ?", "Qui paiera, et qui décidera ?"],
      livrables: [["Note d'opportunité ou d'enjeu", p => nbLiv(p, d => /opportunit|enjeu/i.test(d.titre))]],
    },
    besoins: {
      objectif: "Comprendre ce dont les utilisateurs ont vraiment besoin, avant de parler de solution.",
      pas: [
        ["interloc", "Identifier les utilisateurs clés et les référents métier", p => p.interlocuteurs.length >= 3, ["page", "identite", "fiche"]],
        ["guide", "Préparer le guide d'entretien", p => livEnCours(p, d => /entretien/i.test(d.titre)), ["tpl", "entretien"]],
        ["entretiens", "Mener au moins 3 entretiens utilisateurs", p => reuFaites(p, "entretien").length >= 3, ["page", "instances", "reunions"]],
        ["synthese", "Rédiger la synthèse des entretiens", p => livEnCours(p, d => /synth/i.test(d.titre)), ["page", "livrables", "liste"]],
        ["expression", "Rédiger l'expression de besoin", p => livEnCours(p, d => /besoin/i.test(d.titre)), ["tpl", "besoin"]],
        ["prio", "Prioriser les besoins avec le métier : indispensable, souhaitable, plus tard", null, ["page", "livrables", "liste"]],
        ["valide", "Faire valider l'expression de besoin", p => livOk(p, d => /besoin/i.test(d.titre)), ["page", "livrables", "liste"]],
      ],
      pieges: ["N'écouter que les managers, pas les utilisateurs du quotidien", "Noter des solutions au lieu de besoins (« il faut un bouton… »)", "Vouloir tout couvrir dès la première version", "Oublier les besoins de sécurité, de données et de support"],
      questions: ["Qui utilisera l'outil au quotidien, et l'a-t-on interrogé ?", "Quels besoins sont indispensables pour la première version ?", "Comment saura-t-on que le besoin est satisfait ?"],
      livrables: [["Expression de besoin", p => nbLiv(p, d => /besoin/i.test(d.titre))], ["Synthèse des entretiens", p => nbLiv(p, d => /synth|entretien/i.test(d.titre))]],
    },
    cadrage: {
      objectif: "Se mettre d'accord avec le sponsor sur le pourquoi, le quoi, le qui, le quand et le combien, et obtenir son feu vert pour lancer la réalisation.",
      pas: [
        ["objectifs", "Clarifier l'enjeu et des objectifs mesurables avec le sponsor", p => !!((p.enjeu || "").trim() && lignes(p.objectifs).length), ["page", "identite", "fiche"]],
        ["perimetre", "Écrire le périmètre inclus et exclu", p => !!(lignes(p.perimetreIn).length && lignes(p.perimetreOut).length), ["page", "identite", "fiche"]],
        ["raci", "Constituer l'équipe et remplir le RACI", p => raciDe(p).activites.some(a => Object.keys(p.raci.cells[a.id] || {}).length), ["page", "identite", "raci"]],
        ["planning", "Poser le planning macro et les jalons clés", p => !!(p.planning?.methode && p.planning.jalons.length), ["page", "planif", "frise"]],
        ["risques", "Identifier au moins 3 risques majeurs", p => p.risques.length >= 3, ["page", "risques", "catalogue"]],
        ["budget", "Estimer le budget", p => budgetPrevu(p) || num(p.budget?.montant) > 0, ["page", "budget", ""]],
        ["kickoff", "Préparer et tenir le kick-off", p => reuFaites(p, "lancement").length > 0, ["page", "instances", "kickoff"]],
        ["note", "Rédiger la note de cadrage", p => livEnCours(p, d => /cadrage/i.test(d.titre)), ["tpl", "cadrage"]],
        ["valide", "Faire valider le cadrage en copil", p => decValidee(p, /cadrage|go/i) || livOk(p, d => /cadrage/i.test(d.titre)), ["page", "decisions", "decisions"]],
        ["reference", "Figer le planning validé comme référence", p => !!p.planning?.referenceLe, ["page", "planif", "parametres"]],
      ],
      pieges: ["Démarrer la réalisation avant la validation du cadrage", "Des objectifs non mesurables (« améliorer », « faciliter »…)", "Oublier le périmètre exclu : c'est là que naissent les demandes « en plus »", "Sous-estimer la recette et l'accompagnement des utilisateurs"],
      questions: ["Que se passe-t-il si on ne fait pas ce projet ?", "Qui tranche en cas de désaccord ?", "Quelle date est vraiment impossible à décaler, et pourquoi ?"],
      livrables: [["Note de cadrage", p => nbLiv(p, d => /cadrage/i.test(d.titre))], ["Matrice RACI", p => raciDe(p).activites.length], ["Planning macro", p => p.planning?.methode ? 1 : 0], ["Registre des risques", p => p.risques.length]],
    },
    contrat: {
      objectif: "Choisir le bon fournisseur ou le bon produit, et sécuriser l'engagement par un contrat.",
      pas: [
        ["cahier", "Formaliser le besoin à soumettre aux fournisseurs (cahier des charges)", p => livEnCours(p, d => /cahier|consultation|besoin/i.test(d.titre)), ["tpl", "besoin"]],
        ["nda", "Signer un accord de confidentialité si besoin", p => livOk(p, d => d.cat === "nda"), ["tpl", "nda"]],
        ["grille", "Préparer la grille d'analyse des offres", p => livEnCours(p, d => /offre/i.test(d.titre)), ["tpl", "offres"]],
        ["soutenances", "Organiser les soutenances des fournisseurs", null, ["page", "instances", "reunions"]],
        ["choix", "Acter le choix du fournisseur (décision)", p => decValidee(p, /fournisseur|prestataire|éditeur|offre|solution|outil/i), ["page", "decisions", "decisions"]],
        ["fournisseur", "Ajouter le fournisseur aux interlocuteurs", p => aRole(p, /fournisseur|prestataire|éditeur|intégrateur/i), ["page", "identite", "fiche"]],
        ["risques", "Évaluer les risques fournisseur : dépendance, solidité, réversibilité", p => p.risques.some(r => r.cat === "fournis"), ["page", "risques", "catalogue"]],
        ["contrat", "Négocier et signer le contrat", p => livOk(p, d => d.cat === "contrat"), ["page", "livrables", "liste"]],
        ["engage", "Reporter les montants engagés dans le budget", p => { try { return totauxBudget(p).engage > 0; } catch (_) { return false; } }, ["page", "budget", ""]],
      ],
      pieges: ["Comparer les offres sur le prix seul", "Oublier la réversibilité : comment sortir du contrat ?", "Laisser le fournisseur rédiger seul le périmètre", "Signer avant d'avoir validé son planning de déploiement"],
      questions: ["Que se passe-t-il si le fournisseur disparaît ?", "Qui sera notre interlocuteur chez lui, et avec quelle disponibilité ?", "Les pénalités et les engagements de service sont-ils écrits ?"],
      livrables: [["Grille d'analyse des offres", p => nbLiv(p, d => /offre/i.test(d.titre))], ["Accord de confidentialité", p => nbLiv(p, d => d.cat === "nda")], ["Contrat", p => nbLiv(p, d => d.cat === "contrat")]],
    },
    conception: {
      objectif: "Décrire précisément ce qui sera construit, pour que l'équipe puisse le réaliser sans ambiguïté.",
      pas: [
        ["specs", "Rédiger les spécifications ou les user stories", p => livEnCours(p, d => d.cat === "specs" && !/besoin/i.test(d.titre)), ["tpl", "specs"]],
        ["maquettes", "Faire valider des maquettes par les utilisateurs", null, ["page", "instances", "reunions"]],
        ["dod", "Définir les critères d'acceptation et la « Definition of Done »", null, ["tpl", "us"]],
        ["archi", "Valider les choix techniques et les interfaces avec les autres systèmes", null, ["page", "decisions", "decisions"]],
        ["donnees", "Prévoir la reprise des données", null, ["page", "risques", "catalogue"]],
        ["backlog", "Construire le backlog et l'importer pour le suivre", p => !!p.backlog?.imports?.length, ["page", "backlog", ""]],
        ["valide", "Faire valider les spécifications", p => livOk(p, d => d.cat === "specs" && !/besoin/i.test(d.titre)), ["page", "livrables", "liste"]],
      ],
      pieges: ["Spécifier sans les utilisateurs", "Laisser des règles de gestion floues", "Oublier les cas d'erreur et les exceptions", "Négliger la reprise des données"],
      questions: ["Un développeur peut-il réaliser chaque élément sans venir poser de question ?", "Chaque besoin indispensable est-il couvert ?", "Sait-on comment on testera chaque élément ?"],
      livrables: [["Spécifications ou user stories", p => nbLiv(p, d => d.cat === "specs" && !/besoin/i.test(d.titre))]],
    },
    realisation: {
      objectif: "Construire la solution en gardant le cap sur les délais, le budget et la qualité, avec une équipe embarquée.",
      pas: [
        ["backlog", "Importer le backlog à chaque fin de sprint", p => { const I = dernierImport(p); return !!I && diffJ(I.date, today()) <= 21; }, ["page", "backlog", ""]],
        ["risques", "Revoir les risques chaque semaine", p => p.risques.length > 0 && !risquesARevoir(p).length, ["page", "risques", "registre"]],
        ["actions", "Solder les actions en retard", p => !actionsToutes(p).some(x => !x.a.fait && x.a.echeance && x.a.echeance < today()), ["page", "decisions", "actions"]],
        ["copil", "Tenir les copils et diffuser leurs comptes rendus", p => { const L = (p.planning?.reunions || []).filter(r => r.type === "copil" && !r.annulee && r.date < today()); return L.length > 0 && L.every(realisee); }, ["page", "instances", "reunions"]],
        ["flash", "Envoyer le flash report chaque semaine", p => Object.values(p.flash || {}).some(f => f?.envoyeLe && diffJ(f.envoyeLe, today()) <= 14), ["page", "cockpit", "flash"]],
        ["changements", "Faire arbitrer chaque demande de changement", p => !chgOuverts(p).length, ["page", "decisions", "changements"]],
        ["demo", "Montrer régulièrement le produit aux utilisateurs", null, ["page", "instances", "reunions"]],
        ["recette", "Préparer la recette dès maintenant : plan, jeux de données, testeurs", p => livEnCours(p, d => /recette/i.test(d.titre)), ["tpl", "plan-recette"]],
      ],
      pieges: ["Accepter des « petits » changements sans les faire arbitrer", "Attendre la fin pour montrer le produit", "Laisser les retards s'accumuler sans prévenir le sponsor", "Sous-estimer la préparation de la recette"],
      questions: ["Le sponsor connaît-il la situation réelle du projet ?", "Quels sont les 3 risques qui m'empêchent de dormir ?", "L'équipe est-elle au complet et disponible ?"],
      livrables: [["Plan de recette (en préparation)", p => nbLiv(p, d => /recette/i.test(d.titre) && /plan|cahier/i.test(d.titre))]],
    },
    recette: {
      objectif: "Vérifier avec les utilisateurs que la solution répond au besoin, puis décider si on peut la mettre en production.",
      pas: [
        ["plan", "Rédiger le plan et le cahier de recette", p => livEnCours(p, d => /recette/i.test(d.titre) && /plan|cahier/i.test(d.titre)), ["tpl", "plan-recette"]],
        ["donnees", "Préparer les jeux de données et les accès des testeurs", null, ["page", "decisions", "actions"]],
        ["sessions", "Planifier les sessions de recette avec les utilisateurs", null, ["page", "instances", "reunions"]],
        ["anomalies", "Suivre et trier les anomalies : bloquantes, majeures, mineures", p => !!p.gonogo?.anomalies?.majLe, ["page", "planif", "gonogo"]],
        ["gonogo", "Remplir le Go / No-Go", p => !!p.gonogo && p.gonogo.criteres.some(c => c.statut), ["page", "planif", "gonogo"]],
        ["pv", "Faire signer le PV de recette", p => livOk(p, d => /pv.*recette|recette.*pv/i.test(d.titre)), ["tpl", "pv-recette"]],
        ["verdict", "Prononcer le Go / No-Go en comité", p => !!p.gonogo?.verdict, ["page", "planif", "gonogo"]],
      ],
      pieges: ["Faire tester par l'équipe projet plutôt que par les utilisateurs", "Raccourcir la recette pour tenir la date", "Mettre en production avec des anomalies bloquantes ouvertes", "Oublier de tester les performances et les droits d'accès"],
      questions: ["Les testeurs sont-ils disponibles aux dates prévues ?", "Quelles anomalies sont acceptables pour démarrer ?", "Qui signe le PV de recette ?"],
      livrables: [["Plan et cahier de recette", p => nbLiv(p, d => /recette/i.test(d.titre) && /plan|cahier/i.test(d.titre))], ["PV de recette", p => nbLiv(p, d => /pv.*recette|recette.*pv/i.test(d.titre))]],
    },
    deploiement: {
      objectif: "Mettre en service dans de bonnes conditions, pour que les utilisateurs sachent s'en servir dès le premier jour.",
      pas: [
        ["planmep", "Rédiger le plan de mise en production, avec un plan de retour arrière", p => livEnCours(p, d => /production|mep|bascule/i.test(d.titre)), ["tpl", "mep"]],
        ["comm", "Préparer la communication et la conduite du changement", p => actionsCdc(p).length > 0 || livEnCours(p, d => /changement|communication/i.test(d.titre)), ["page", "conduite", ""]],
        ["benefices", "Définir les bénéfices à mesurer après la mise en production", p => beneficesDe(p).lignes.length > 0, ["page", "identite", "benefices"]],
        ["formation", "Former les utilisateurs", null, ["page", "instances", "reunions"]],
        ["doc", "Diffuser la documentation utilisateur", p => livOk(p, d => ["manuel", "tuto"].includes(d.cat)), ["tpl", "manuel"]],
        ["support", "Préparer le support : fiches how-to, contacts, circuit des incidents", p => livEnCours(p, d => d.cat === "support"), ["tpl", "howto"]],
        ["mep", "Réaliser la mise en production", p => !!jalonAtteint(p, /production|mep|bascule/i), ["page", "planif", "jalons"]],
        ["annonce", "Annoncer l'ouverture aux utilisateurs", null, ["tpl", "communication"]],
      ],
      pieges: ["Mettre en production un vendredi ou à la veille de congés", "Ne pas prévoir de retour arrière", "Former trop tôt (tout est oublié) ou trop tard", "Laisser le support découvrir l'outil le jour J"],
      questions: ["Que fait-on si la mise en production échoue ?", "Le support sait-il qui appeler ?", "Les utilisateurs savent-ils ce qui change pour eux, et quand ?"],
      livrables: [["Plan de mise en production", p => nbLiv(p, d => /production|mep|bascule/i.test(d.titre))], ["Plan de conduite du changement", p => nbLiv(p, d => /changement|communication/i.test(d.titre))], ["Manuel ou tutoriels", p => nbLiv(p, d => ["manuel", "tuto"].includes(d.cat))], ["Fiches how-to support", p => nbLiv(p, d => d.cat === "support")]],
    },
    accompagnement: {
      objectif: "Sécuriser les premières semaines : répondre vite aux utilisateurs et corriger ce qui bloque.",
      pas: [
        ["renfort", "Organiser un support renforcé : qui répond, quand, comment", null, ["page", "decisions", "actions"]],
        ["points", "Faire un point quotidien, puis hebdomadaire, sur les incidents", null, ["page", "instances", "reunions"]],
        ["anomalies", "Corriger en priorité les anomalies remontées", null, ["page", "backlog", ""]],
        ["howto", "Compléter les fiches how-to avec les questions fréquentes", p => livOk(p, d => d.cat === "support"), ["tpl", "howto"]],
        ["adoption", "Mesurer l'utilisation et la satisfaction", null, ["page", "planif", "gonogo"]],
        ["risques", "Mettre à jour ou clore les risques", p => !p.risques.some(r => !CLOS.has(r.statut) && crit(r) >= 9), ["page", "risques", "registre"]],
        ["transfert", "Préparer le passage au support habituel", null, ["page", "decisions", "actions"]],
      ],
      pieges: ["Libérer l'équipe projet dès la mise en production", "Ignorer les remontées « mineures » qui découragent les utilisateurs", "Ne pas mesurer l'adoption"],
      questions: ["Les utilisateurs se servent-ils vraiment de l'outil ?", "Quand le support habituel prend-il le relais ?", "Quels irritants reviennent le plus souvent ?"],
      livrables: [["Fiches how-to support", p => nbLiv(p, d => d.cat === "support")]],
    },
    cloture: {
      objectif: "Terminer proprement : faire le bilan, tirer les enseignements, transférer la solution et libérer l'équipe.",
      pas: [
        ["retex", "Animer le RETEX avec l'équipe", p => retexDe(p).length >= 3, ["page", "retex", ""]],
        ["benefices", "Mesurer les bénéfices obtenus (M+1, M+3, M+6)", p => beneficesDe(p).lignes.some(l => derniereMesure(l)), ["page", "identite", "benefices"]],
        ["bilan", "Rédiger le bilan : objectifs, délais, budget, écarts", p => livEnCours(p, d => /bilan|clôture/i.test(d.titre)), ["tpl", "cloture"]],
        ["budget", "Arrêter le budget final", null, ["page", "budget", ""]],
        ["actions", "Solder ou transférer les actions ouvertes", p => !p.actions.some(a => !a.fait && !a.auto), ["page", "decisions", "actions"]],
        ["transfert", "Transférer la solution à l'exploitation et au support", null, ["page", "livrables", "liste"]],
        ["archive", "Archiver la documentation", null, ["page", "livrables", "liste"]],
        ["comite", "Tenir le comité de clôture", p => reuFaites(p, "cloture").length > 0, ["page", "instances", "reunions"]],
        ["merci", "Remercier l'équipe et communiquer les résultats", null, ["page", "instances", "reunions"]],
      ],
      pieges: ["Passer au projet suivant sans faire de bilan", "Un RETEX qui cherche des coupables au lieu des causes", "Laisser des actions ouvertes sans propriétaire"],
      questions: ["Les objectifs du départ sont-ils atteints ?", "Que referait-on autrement ?", "Qui est désormais propriétaire de la solution ?"],
      livrables: [["Bilan et PV de clôture", p => nbLiv(p, d => /bilan|clôture/i.test(d.titre))], ["CR de RETEX", p => nbLiv(p, d => d.cat === "retex") + docsAuto(p).filter(d => d.cat === "retex").length]],
    },
  };
  Object.assign(ui, { coachEtape: null });

  // étapes du coach : celles du projet, sinon celles proposées par défaut (projets en navigation libre)
  // pas propres au make ou au buy (5e élément), et étape « Recette & MEP » des petits projets
  COACH.conception.pas.forEach(x => { if (x[0] === "archi") x[4] = "make"; });
  COACH.conception.pas.splice(1, 0, ["ateliers", "Animer les ateliers de paramétrage avec l'éditeur ou l'intégrateur", p => (p.planning?.reunions || []).some(r => /atelier|paramétr/i.test(r.titre || "")), ["page", "instances", "reunions"], "buy"]);
  COACH.realisation.pas.splice(COACH.realisation.pas.length - 1, 0,
    ["parametrage", "Suivre le paramétrage et les interfaces avec l'intégrateur", null, ["page", "decisions", "actions"], "buy"],
    ["reprise", "Tester la reprise des données sur un jeu réel, contrôlé par le métier", p => livEnCours(p, d => /reprise|migration/i.test(d.titre)), ["page", "livrables", "liste"], "buy"]);
  COACH.contrat.pas.forEach(x => { if (x[0] === "grille") { const f = x[2]; x[2] = p => (p.choix?.solutions || []).length >= 2 || (f ? f(p) : false); x[3] = ["page", "decisions", "choix"]; } });
  COACH.contrat.pas.splice(COACH.contrat.pas.findIndex(x => x[0] === "contrat"), 0, ["sla", "Négocier le contrat de service (SLA) : disponibilité, délais de support, pénalités, réversibilité", p => livEnCours(p, d => d.cat === "sla"), ["tpl", "sla"], "buy"]);
  COACH.recettemep = { ...COACH.recette,
    objectif: "Vérifier avec les utilisateurs que la solution fait ce qu'on attend, décider de la mise en production, puis ouvrir le service.",
    pas: [...["plan", "pv", "verdict"].map(k => COACH.recette.pas.find(x => x[0] === k)), ...["formation", "mep"].map(k => COACH.deploiement.pas.find(x => x[0] === k))].filter(Boolean),
    livrables: [...(COACH.recette.livrables || []), ...(COACH.deploiement.livrables || [])].slice(0, 4) };
  const etapesCoach = p => etapesActives(p).length ? etapesActives(p) : ETAPES.filter(e => e.defaut);
  function etapeCoachCourante(p) {
    const A = etapesCoach(p); if (!A.length) return null;
    if (etapesActives(p).length) { const r = rangCourant(p, A); return r >= A.length ? A[A.length - 1] : etapeCourante(p); }
    const t = today(); return A.find(e => { const d = datesEtape(p, e.id); return d.debut && d.fin && d.debut <= t && t <= d.fin; }) || [...A].reverse().find(e => { const d = datesEtape(p, e.id); return d.debut && d.debut <= t; }) || A[0];
  }
  // ─── « Pourquoi c'est important » : une explication pour chaque pas du coach et chaque rappel du jour
  const POURQUOI_PAS = {
    "opportunite:enjeu": "Sans problème clairement posé, on finance une solution avant de savoir ce qu'elle doit résoudre. L'enjeu écrit sert ensuite de boussole à chaque arbitrage.",
    "opportunite:sponsor": "Un projet sans sponsor n'a personne pour trancher, débloquer un budget ou défendre les priorités. C'est la première cause d'enlisement.",
    "opportunite:interloc": "Les bénéficiaires savent ce qui leur manque vraiment. Les associer tôt évite de découvrir leurs attentes au moment de la recette.",
    "opportunite:freins": "Un frein repéré tôt se contourne ; découvert en cours de route, il coûte du temps et de la crédibilité.",
    "opportunite:ordre": "Le décideur a besoin d'un ordre de grandeur pour comparer ce projet aux autres. Une fourchette honnête vaut mieux qu'un chiffre précis inventé.",
    "opportunite:decision": "Sans décision formelle, l'étude n'a ni mandat ni moyens. La décision écrite protège aussi ton temps passé.",
    "besoins:interloc": "Ce sont eux qui valideront la solution. Les oublier maintenant, c'est s'exposer à un refus tardif.",
    "besoins:guide": "Un guide garantit que chaque entretien couvre les mêmes sujets : les réponses deviennent comparables et rien d'important n'est oublié.",
    "besoins:entretiens": "En dessous de 3 entretiens, on prend une opinion pour un besoin. Plusieurs points de vue font ressortir ce qui est commun et ce qui est particulier.",
    "besoins:synthese": "La synthèse transforme des notes éparses en constats partagés. Elle permet aux interviewés de vérifier qu'ils ont été compris.",
    "besoins:expression": "Ce document devient la référence de ce qu'on doit livrer. Sans lui, chacun garde sa propre idée du résultat attendu.",
    "besoins:prio": "Tout ne pourra pas être fait. Prioriser avec le métier maintenant évite de couper au hasard quand le temps manquera.",
    "besoins:valide": "Une validation écrite fige le point de départ. Toute demande ultérieure devient un changement, visible et arbitré.",
    "cadrage:objectifs": "Un objectif mesurable permet de dire, à la fin, si le projet a réussi. Sans lui, le succès reste une affaire d'opinion.",
    "cadrage:perimetre": "Ce qui est exclu compte autant que ce qui est inclus : c'est ce qui te protège des demandes qui s'ajoutent en douce.",
    "cadrage:raci": "Quand personne n'est désigné, chacun pense que c'est l'autre. Le RACI rend clair qui fait, qui décide et qui est informé.",
    "cadrage:planning": "Les jalons donnent des rendez-vous visibles à tous. Ils permettent de voir un retard dès qu'il apparaît, pas à la fin.",
    "cadrage:risques": "Nommer les risques dès le cadrage, c'est se donner le temps d'agir avant qu'ils deviennent des problèmes.",
    "cadrage:budget": "Sans budget de départ, impossible de savoir si le projet dérape. C'est la référence de toute la suite.",
    "cadrage:kickoff": "Le kick-off aligne tout le monde sur les mêmes objectifs, règles et rôles. C'est aussi le moment où l'équipe se rencontre.",
    "cadrage:note": "La note de cadrage regroupe en un seul endroit ce qui a été convenu. On s'y réfère à chaque désaccord.",
    "cadrage:valide": "La validation en copil donne au projet son mandat officiel : objectifs, budget et délais deviennent des engagements partagés.",
    "cadrage:reference": "Le planning de référence permet de mesurer les écarts. Sans lui, un retard ne se voit pas : la date glisse simplement.",
    "contrat:cahier": "Un besoin écrit permet de comparer les offres sur les mêmes bases. Sinon, chaque fournisseur répond à sa propre version du besoin.",
    "contrat:nda": "Tu vas partager des informations internes. Un accord de confidentialité protège l'entreprise avant tout échange sensible.",
    "contrat:grille": "Une grille préparée avant de lire les offres évite de se laisser séduire par la meilleure présentation plutôt que par la meilleure solution.",
    "contrat:soutenances": "La soutenance montre comment le fournisseur comprend ton besoin et comment son équipe travaille. C'est souvent là que la différence se fait.",
    "contrat:choix": "Une décision tracée, avec ses raisons, se défend plus tard, notamment si le fournisseur déçoit.",
    "contrat:fournisseur": "Savoir qui appeler chez le fournisseur fait gagner un temps précieux le jour où un problème survient.",
    "contrat:risques": "Dépendre d'un seul fournisseur fragile peut bloquer tout le projet. Mieux vaut le savoir et prévoir une porte de sortie.",
    "contrat:contrat": "Le contrat fixe ce que tu peux exiger. Ce qui n'y est pas écrit sera difficile à obtenir ensuite.",
    "contrat:engage": "Les montants signés sont déjà dépensés, même s'ils ne sont pas encore facturés. Les ignorer fausse l'atterrissage budgétaire.",
    "contrat:sla": "Le contrat de service dit ce que tu peux exiger une fois en production : délais de réponse, disponibilité, pénalités. Sans lui, tu n'as aucun levier.",
    "conception:specs": "Les spécifications traduisent le besoin en quelque chose de réalisable et de testable. Les zones floues reviennent sous forme d'anomalies.",
    "conception:ateliers": "Le paramétrage décide de ce que l'outil fera vraiment. Sans le métier dans les ateliers, l'éditeur paramètre selon ses habitudes, pas selon les vôtres.",
    "conception:maquettes": "Une maquette coûte peu à corriger. Le même changement une fois développé coûte dix fois plus.",
    "conception:dod": "Sans critères d'acceptation, « terminé » n'a pas le même sens pour le métier et pour l'équipe technique.",
    "conception:archi": "Les interfaces avec les autres systèmes sont la source de retards la plus fréquente. Les valider tôt évite les mauvaises surprises en recette.",
    "conception:donnees": "La reprise des données est souvent sous-estimée. Des données mal reprises rendent un bon outil inutilisable.",
    "conception:backlog": "Le backlog rend visible ce qui reste à faire et dans quel ordre. Il permet de suivre l'avancement réel.",
    "conception:valide": "Valider les spécifications engage le métier : ce qui sera livré correspond à ce qui a été demandé.",
    "realisation:backlog": "Importer le backlog à chaque sprint te montre l'avancement réel et la vitesse de l'équipe, au lieu d'une impression.",
    "realisation:risques": "Les risques évoluent vite pendant la réalisation. Une revue hebdomadaire en attrape un avant qu'il ne devienne un problème.",
    "realisation:actions": "Une action en retard cache souvent une décision ou une ressource qui manque. Les laisser s'accumuler retarde tout le reste.",
    "realisation:copil": "Le copil est le seul moment où les décideurs arbitrent ensemble. Un compte rendu diffusé rend les décisions opposables.",
    "realisation:flash": "Un flash report régulier évite les surprises : le sponsor apprend les difficultés par toi, au bon moment.",
    "realisation:changements": "Chaque demande acceptée sans arbitrage grignote le délai et le budget. Faire trancher garde le périmètre sous contrôle.",
    "realisation:demo": "Montrer le produit tôt permet de corriger le tir pendant que c'est encore facile, et donne confiance aux utilisateurs.",
    "realisation:parametrage": "Le paramétrage fait par l'intégrateur engage le fonctionnement de l'outil. Le suivre de près évite de découvrir des écarts en recette.",
    "realisation:reprise": "Une reprise testée sur des données réelles révèle les doublons, les trous et les formats inattendus avant qu'ils bloquent la mise en production.",
    "realisation:recette": "Une recette préparée à la dernière minute est bâclée. Testeurs, jeux de données et scénarios demandent du temps.",
    "recette:plan": "Le plan de recette dit ce qui doit être testé pour accepter la solution. Sans lui, on teste ce qui vient à l'esprit et on oublie l'essentiel.",
    "recette:tests": "Suivre tests et anomalies montre si la solution est prête, avec des chiffres plutôt qu'une impression.",
    "recette:donnees": "Sans données réalistes ni accès, les testeurs perdent leurs sessions à attendre. La recette se décale d'autant.",
    "recette:sessions": "Les utilisateurs ont un agenda chargé. Réserver leurs créneaux tôt garantit qu'ils seront là.",
    "recette:anomalies": "Toutes les anomalies ne se valent pas. Les trier permet de corriger d'abord ce qui empêche de passer en production.",
    "recette:gonogo": "Le Go / No-Go rassemble les preuves qu'on peut ouvrir le service. Il évite une décision prise sur un ressenti.",
    "recette:pv": "Le PV de recette engage le métier : il accepte la solution telle qu'elle est. C'est aussi une étape contractuelle avec le fournisseur.",
    "recette:verdict": "Décider en comité partage la responsabilité de l'ouverture. Personne ne porte seul le risque d'une mise en production.",
    "deploiement:planmep": "Le jour de la bascule, tout le monde est sous pression. Un déroulé écrit, avec un plan de retour arrière, évite d'improviser.",
    "deploiement:comm": "Un changement mal annoncé est mal accepté. Les utilisateurs doivent savoir ce qui change pour eux, quand, et pourquoi.",
    "deploiement:benefices": "Si on ne dit pas maintenant ce qu'on mesurera, on ne pourra jamais prouver que le projet a apporté quelque chose.",
    "deploiement:formation": "Un outil que personne ne sait utiliser n'est pas utilisé. La formation conditionne l'adoption.",
    "deploiement:doc": "La documentation répond aux questions quand le formateur n'est plus là. Elle allège aussi le support.",
    "deploiement:support": "Les premiers jours génèrent beaucoup de questions. Un support prêt évite la frustration et les contournements.",
    "deploiement:mep": "C'est le moment où la solution sert enfin. Le suivre pas à pas permet de réagir vite si quelque chose déraille.",
    "deploiement:annonce": "Les utilisateurs doivent savoir que le service est ouvert et à qui s'adresser. Sinon, ils continuent comme avant.",
    "accompagnement:renfort": "Les premières semaines décident de l'image de l'outil. Des réponses rapides évitent que les utilisateurs l'abandonnent.",
    "accompagnement:points": "Un point régulier sur les incidents montre les problèmes qui reviennent et permet de les traiter à la source.",
    "accompagnement:anomalies": "Une anomalie laissée ouverte après le démarrage décourage les utilisateurs et fait douter de toute la solution.",
    "accompagnement:howto": "Les questions fréquentes révèlent ce qui n'est pas intuitif. Y répondre par écrit fait gagner du temps à tous.",
    "accompagnement:adoption": "Un outil livré n'est pas un outil utilisé. Mesurer l'usage montre si le projet atteint vraiment son but.",
    "accompagnement:risques": "Les risques du projet ne sont plus les mêmes après l'ouverture. Les clore ou les transférer évite un registre trompeur.",
    "accompagnement:transfert": "Le projet ne peut pas assurer le support éternellement. Un passage préparé évite que les utilisateurs se retrouvent sans interlocuteur.",
    "cloture:retex": "Le RETEX transforme l'expérience en leçons pour les prochains projets. Sans lui, on répète les mêmes erreurs.",
    "cloture:benefices": "Mesurer les bénéfices prouve la valeur du projet et justifie les prochains investissements.",
    "cloture:bilan": "Le bilan rend compte au sponsor de ce qui a été obtenu et de l'écart avec ce qui était prévu. Il clôt l'engagement.",
    "cloture:budget": "Le budget final permet de solder les engagements et d'améliorer les estimations des projets suivants.",
    "cloture:actions": "Une action orpheline n'est jamais faite. La transférer nommément garantit qu'elle a un nouveau responsable.",
    "cloture:transfert": "Après le projet, quelqu'un doit faire vivre la solution. Un transfert formel évite qu'elle se dégrade faute de responsable.",
    "cloture:archive": "Dans un an, quelqu'un cherchera pourquoi une décision a été prise. Une documentation archivée lui répond.",
    "cloture:comite": "Le comité de clôture acte officiellement la fin du projet et libère l'équipe et le budget.",
    "cloture:merci": "Reconnaître le travail de l'équipe et partager les résultats donne envie de s'engager dans les projets suivants.",
    "cloture:lot": "Les évolutions et correctifs reportés ne doivent pas se perdre. Un backlog prêt permet de lancer le lot suivant sans repartir de zéro.",
  };
  const pourquoiPas = (eid, cle) => POURQUOI_PAS[`${eid}:${cle}`] || POURQUOI_PAS[`recette:${cle}`] || POURQUOI_PAS[`deploiement:${cle}`] || "";
  const POURQUOI_AJ = {
    jalon: "Un jalon est un rendez-vous visible de tous. Dire aujourd'hui s'il est atteint ou non permet de réagir à temps s'il glisse.",
    mep: "Chaque étape de la bascule dépend de la précédente. Suivre le déroulé en direct permet de décider vite, y compris de revenir en arrière.",
    formation: "Une session bien préparée, avec la feuille d'émargement, prouve qui a été formé : c'est utile pour le support et pour l'adoption.",
    presences: "Savoir qui a été formé, et qui ne l'a pas été, permet de relancer les absents avant l'ouverture du service.",
    retard: "Une action en retard est souvent une décision ou une ressource qui manque. Relancer tôt évite que le retard se propage au reste du projet.",
    jour: "Une échéance tenue entretient la confiance de l'équipe. Si elle ne peut pas l'être, mieux vaut la décaler maintenant que la découvrir en retard.",
    cr: "Un compte rendu envoyé dans les 48 h rend les décisions et les actions opposables. Plus il tarde, plus les souvenirs divergent.",
    statuer: "Une décision de copil non statuée reste en suspens et bloque l'équipe. Indique ce qui a été tranché pour que chacun avance.",
    gonogo: "Le Go / No-Go rassemble les preuves qu'on peut ouvrir le service. Le préparer à l'avance évite une décision prise sur un ressenti.",
    flash: "Un flash report régulier évite les surprises : le sponsor apprend les difficultés par toi, au bon moment, et peut t'aider.",
    benefices: "Mesurer les bénéfices prouve la valeur du projet. Sans mesure, impossible de dire s'il a atteint son but.",
    renouv: "Un contrat qui se renouvelle tacitement peut coûter cher ou bloquer un changement de fournisseur. C'est le moment de décider en connaissance de cause.",
    livrable: "Un livrable en retard retarde souvent ceux qui en dépendent : validation, étape suivante, fournisseur.",
    revue: "Un risque évolue : sa probabilité ou son impact a peut-être changé. Le revoir permet d'adapter la parade avant qu'il se réalise.",
    finEtape: "Changer d'étape avec des critères non remplis, c'est reporter les problèmes sur l'étape suivante, où ils coûtent plus cher.",
    passer: "Passer à l'étape suivante dès que les critères sont remplis garde le parcours à jour et fait apparaître les bons conseils.",
    obstacle: "Au-delà de la marge convenue, ce n'est plus à toi de décider seul·e. Prévenir tôt le sponsor lui laisse le choix : accepter, ajouter des moyens ou réduire le périmètre.",
  };
  // dépliant discret, pour les listes (le texte est déjà échappé ou rédigé ici)
  const pqPli = (txt, cls = "pq-pli") => txt ? `<details class="${cls}"><summary>Pourquoi c'est important</summary><p>${txt}</p></details>` : "";
  function pasCoach(p, e) {
    const C = COACH[e.id]; if (!C) return [];
    const M = (p.coach = p.coach || {});
    return coachPas(p, e).map(([cle, lib, f, lien]) => {
      let auto = null; if (f) { try { auto = !!f(p); } catch (_) { auto = null; } }
      const k = `${e.id}:${cle}`; const main = M[k];
      return { cle: k, lib, lien, auto, fait: main != null ? main : !!auto, detecte: main == null && !!auto, pourquoi: pourquoiPas(e.id, cle) };
    });
  }
  const prochainPas = (p, e) => pasCoach(p, e).find(x => !x.fait) || null;
  const lienCoach = (l, txt) => l[0] === "tpl" ? `<button class="btn ghost small" data-act="tpl-apercu" data-id="${l[1]}">🧩 ${txt || "Template"}</button>`
    : `<button class="btn ghost small" data-act="co-go" data-m="${l[1]}" data-s="${l[2] || ""}">${txt || "Ouvrir"} →</button>`;

  function vueCoach(p) {
    if (ui.coachProj !== p.id) { ui.coachProj = p.id; ui.coachEtape = null; }
    const A = etapesCoach(p); const cour = etapeCoachCourante(p);
    if (!A.length || !cour) return `<div class="empty"><span class="big">🧭</span>Aucune étape pour ce projet. <span class="link" data-act="module" data-id="identite">Choisir les étapes dans la fiche d'identité →</span></div>`;
    const e = ETAPE[ui.coachEtape] && A.some(x => x.id === ui.coachEtape) ? ETAPE[ui.coachEtape] : cour;
    const C = COACH[e.id]; const P = pasCoach(p, e); const nb = P.filter(x => x.fait).length; const suiv = P.find(x => !x.fait);
    const crit = criteresEtape(p, e); const d = datesEtape(p, e.id); const tl = enTimeline(p);
    const iE = A.findIndex(x => x.id === e.id), iC = A.findIndex(x => x.id === cour.id);
    const etat = iE < iC ? "terminée" : iE === iC ? "en cours" : "à venir";
    return `
      <div class="toolbar"><h2 style="margin:0">🧭 Coach</h2><span class="muted">le mode d'emploi de chaque étape</span><span class="spacer"></span>
        <select class="inp" id="coSel" style="width:auto">${A.map(x => `<option value="${x.id}" ${x.id === e.id ? "selected" : ""}>${x.emoji} ${esc(x.nom)}${x.id === cour.id ? " (en cours)" : ""}</option>`).join("")}</select></div>
      <div class="coach-tete">
        <div class="coach-titre"><span class="coach-ic">${e.emoji}</span><div><b>${esc(e.nom)}</b><div class="muted" style="font-size:.85rem">étape ${iE + 1} sur ${A.length} · ${etat} · ${libDates(d)}${!tl ? " · d'après les dates du planning" : ""}</div></div></div>
        <div class="coach-objectif"><span>🎯 Objectif de l'étape</span>${esc(C.objectif)}</div>
      </div>
      ${suiv ? `<div class="coach-next"><span class="coach-next-lab">👉 ${window.I18N?.t("dashboard.nextStep") || "Prochaine chose à faire"}</span><b>${esc(suiv.lib)}</b><span class="spacer"></span>${lienCoach(suiv.lien, suiv.lien[0] === "tpl" ? "Ouvrir le template" : "J'y vais")}</div>`
        : `<div class="coach-next fini"><span class="coach-next-lab">🎉 Tout est fait</span><b>Toutes les actions de l'étape sont cochées.</b>${tl && iE === iC ? `<span class="spacer"></span><button class="btn small" data-act="et-suivante">Passer à l'étape suivante →</button>` : ""}</div>`}
      <div class="prep-grid">
        <section class="panel"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">✅ Pas à pas</h3><span class="spacer"></span><span class="pill ${nb === P.length ? "ok" : "soft"}">${nb} / ${P.length}</span></div>
          ${P.map((x, i) => `<div class="coach-pas ${x.fait ? "fait" : ""} ${suiv === x ? "suivant" : ""}">
            <input type="checkbox" data-act="co-check" data-id="${x.cle}" ${x.fait ? "checked" : ""} aria-label="${esc(x.lib)}">
            <span class="coach-num">${i + 1}</span><span class="coach-lib">${esc(x.lib)}${x.fait ? "" : pqPli(x.pourquoi)}</span>
            ${x.detecte ? `<span class="pill soft" title="Coché automatiquement : l'appli a trouvé l'information">détecté</span>` : ""}
            <span class="spacer"></span>${x.fait ? "" : lienCoach(x.lien)}</div>`).join("")}
          <div class="aide">« détecté » : l'appli a trouvé l'information (fiche, planning, livrables, décisions…). Tu peux toujours cocher ou décocher à la main.</div></section>
        <div style="display:grid;gap:16px;align-content:start">
          <section class="panel" data-pli="co-pieges"><h3>⚠️ Pièges classiques</h3><ul class="coach-liste">${C.pieges.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>
          <section class="panel" data-pli="co-questions"><h3>❓ Questions à se poser</h3><ul class="coach-liste">${C.questions.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>
          <section class="panel"><h3>📦 Livrables attendus</h3>${C.livrables.map(([lib, f]) => { let n = 0; try { n = f(p) || 0; } catch (_) {} return `<div class="et-crit ${n ? "ok" : ""}"><span>${n ? "✅" : "⬜"}</span>${esc(lib)}</div>`; }).join("")}
            <div class="row" style="margin-top:8px;gap:6px">${tplEtape(p, e).map(id => TEMPLATES.find(t => t.id === id)).filter(Boolean).map(t => `<button class="btn ghost small" data-act="tpl-apercu" data-id="${t.id}">${t.emoji} ${esc(t.nom)}</button>`).join("")}</div></section>
          ${crit.length ? `<section class="panel"><h3>🚪 Pour passer à l'étape suivante</h3>${crit.map(c => `<div class="et-crit ${c.ok ? "ok" : ""}"><span>${c.ok ? "✅" : "⬜"}</span>${esc(window.I18N?.translateText(c.lib) || c.lib)}</div>`).join("")}
            ${tl && iE === iC ? `<div style="margin-top:8px"><button class="btn small" data-act="et-suivante">Passer à l'étape suivante →</button></div>` : ""}</section>` : ""}
        </div>
      </div>`;
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("co-")) return;
    const p = proj(); if (!p) return; const { act, id } = el.dataset;
    if (act === "co-check") { (p.coach = p.coach || {})[id] = el.checked; save(); render(); }
    if (act === "co-go") { allerPage(el.dataset.m, el.dataset.s); if (!el.dataset.s) render(); window.scrollTo(0, 0); }
    if (act === "co-ouvrir") { ui.coachEtape = id; ui.etapePanneau = null; allerPage("cockpit", "coach"); window.scrollTo(0, 0); }
  });
  document.addEventListener("change", e => { if (e.target.id === "coSel") { ui.coachEtape = e.target.value; render(); } });

  // ═══════════════ Risques suggérés par les RETEX des autres projets
  const CAT_RETEX_RISQUE = { "Planning": "planning", "Budget": "budget", "Périmètre / besoin": "perimetre", "Technique": "infra", "Qualité / recette": "qualite", "Organisation & équipe": "orga", "Communication": "adoption", "Fournisseurs": "fournis", "Outils": "infra", "Autre": "orga" };
  Object.assign(ui, { rrTout: false, rrOuvert: false });
  function retexSuggeres(p) {
    const ign = new Set(p.retexIgnores || []); const deja = new Set(p.risques.map(r => r.retexId).filter(Boolean));
    return S.projets.filter(q => q.id !== p.id).flatMap(q => retexDe(q).filter(x => x.nature !== "positif" && x.partage !== false && (x.constat || "").trim()).map(x => ({ x, q })))
      .filter(({ x }) => !ign.has(x.id) && !deja.has(x.id)).sort((a, b) => (b.x.date || "").localeCompare(a.x.date || ""));
  }
  function blocRetexRisques(p) {
    const L = retexSuggeres(p); if (!L.length) return "";
    if (!ui.rrOuvert) return `<div class="rr-bloc rr-ferme" data-act="rr-ouvrir"><b>🎓 ${L.length} risque${L.length > 1 ? "s" : ""} suggéré${L.length > 1 ? "s" : ""} par tes RETEX</b><span class="spacer"></span><span class="link">Voir →</span></div>`;
    const vus = ui.rrTout ? L : L.slice(0, 3);
    return `<div class="rr-bloc">
      <div class="row" style="margin-bottom:6px"><b>🎓 Risques suggérés par les RETEX de tes autres projets</b><span class="pill soft">${L.length}</span><span class="spacer"></span>${L.length > 3 ? `<span class="link" data-act="rr-tout">${ui.rrTout ? "Réduire" : `Tout voir (${L.length})`}</span>` : ""}<span class="link" data-act="rr-ouvrir">Replier</span></div>
      <div class="aide-i muted" style="font-size:.82rem;margin-bottom:8px">Ce qui a posé problème ailleurs peut se reproduire ici. Ajoute ceux qui te parlent comme risques du projet ; la recommandation devient une action à planifier.</div>
      ${vus.map(({ x, q }) => { const c = CAT[CAT_RETEX_RISQUE[x.categorie] || "orga"]; return `<div class="rr-item">
        <span title="${esc(c.nom)}">${c.emoji}</span>
        <div style="flex:1;min-width:0"><b>${esc(x.constat)}</b>
          <div class="muted" style="font-size:.8rem">${esc(q.emoji || "")} ${esc(q.nom)}${x.date ? ` · ${fmtDate(x.date)}` : ""} · ${esc(x.categorie || "")}${x.cause ? ` · cause : ${esc(tronque(x.cause, 80))}` : ""}</div>
          ${x.recommandation ? `<div style="font-size:.82rem;margin-top:2px">💡 ${esc(x.recommandation)}</div>` : ""}</div>
        <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn small" data-act="rr-ajout" data-id="${x.id}" data-q="${q.id}">＋ Ajouter comme risque</button><button class="x-btn" data-act="rr-ignorer" data-id="${x.id}" title="Ne plus proposer">✕</button></div></div>`; }).join("")}
    </div>`;
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("rr-")) return;
    const p = proj(); if (!p) return; const { act, id } = el.dataset;
    if (act === "rr-tout") { ui.rrTout = !ui.rrTout; render(); return; }
    if (act === "rr-ouvrir") { ui.rrOuvert = !ui.rrOuvert; render(); return; }
    if (act === "rr-ignorer") { (p.retexIgnores = p.retexIgnores || []).push(id); save(); render(); toast("Suggestion retirée"); return; }
    if (act === "rr-ajout") {
      const q = S.projets.find(y => y.id === el.dataset.q); const x = q && retexDe(q).find(y => y.id === id); if (!x) return;
      const r = { id: uid(), refId: null, retexId: x.id, cat: CAT_RETEX_RISQUE[x.categorie] || "orga", titre: x.constat, description: `Issu du RETEX du projet « ${q.nom} »${x.date ? ` (${fmtDate(x.date)})` : ""}.${x.cause ? `\nCause constatée : ${x.cause}` : ""}`,
        impact: "", p: 2, g: 2, critForce: null, statut: "identifie", responsable: "", revue: "", notes: "", actions: [], initial: { p: 2, g: 2, c: 4 }, creeLe: today(), historique: [{ date: today(), p: 2, g: 2 }] };
      if (x.recommandation) r.actions.push({ id: uid(), texte: x.recommandation, responsable: "", echeance: "", fait: false, creeLe: today() });
      p.risques.push(r); save(); render(); toast(`🎓 Risque ajouté : évalue sa probabilité et sa gravité`); ouvrirRisque(r.id);
    }
  });

  // ═══════════════ Bilan de santé : l'appli examine le projet et dit quoi corriger
  // ═══════════════════════════════════════════════════════════════
  const NIV_SANTE = {
    r: { nom: "À traiter", emoji: "🔴", poids: 15, cls: "danger" },
    o: { nom: "À surveiller", emoji: "🟠", poids: 6, cls: "warn" },
    b: { nom: "Conseil", emoji: "🔵", poids: 2, cls: "soft" },
  };
  const THEMES_SANTE = {
    fiche: "🪪 Fiche et organisation", planning: "🗓️ Planning", risques: "🎯 Risques", actions: "✅ Actions et décisions",
    reunions: "🏛️ Réunions et reporting", budget: "💶 Budget", livrables: "📚 Livrables", backlog: "📈 Backlog", etape: "🧭 Étape en cours", tolerance: "🚨 Tolérances", conduite: "🌱 Conduite du changement", benefices: "🎯 Bénéfices",
  };
  const pl_ = n => n > 1 ? "s" : "";
  const nbTxt = (n, sing, plur) => `${n} ${n > 1 ? plur : sing}`;
  // Chaque contrôle : f(p, c) renvoie null si tout va bien, sinon { niv?, constat, items? }. c = contexte calculé une fois.
  const CONTROLES_SANTE = [
    // ─── Tolérances convenues avec le sponsor
    { id: "tolerance", theme: "tolerance", niv: "r", lib: "Le projet est dans ses tolérances (ou l'écart est escaladé)", go: ["cockpit", "synthese"], corriger: "Préparer l'escalade",
      pourquoi: "Au-delà des seuils convenus au cadrage, la décision n'appartient plus au chef de projet : le sponsor doit choisir entre des options.",
      f: p => { const L = aEscalader(p); return L.length ? { constat: `Hors tolérance (${L.map(x => AXES_TOL[x.axe].nom).join(", ")}) : escalader au ${destEscalade(p).lib}`, items: L.map(x => ({ lib: `${AXES_TOL[x.axe].nom} : ${x.constat}`, k: "page", m: x.go[0], s: x.go[1] || "" })) } : null; } },
    { id: "toleranceProche", theme: "tolerance", niv: "o", lib: "Aucun axe n'approche de sa limite de tolérance", go: ["cockpit", "synthese"], corriger: "Voir le détail",
      pourquoi: "Le seuil de vigilance laisse le temps d'agir avant de devoir escalader : c'est le moment de corriger la trajectoire.",
      f: p => { const L = evalTolerance(p).filter(x => x.niv === "o"); return L.length ? { constat: `Proche de la limite de tolérance : ${L.map(x => AXES_TOL[x.axe].nom).join(", ")}`, items: L.map(x => ({ lib: `${AXES_TOL[x.axe].nom} : ${x.constat}`, k: "page", m: x.go[0], s: x.go[1] || "" })) } : null; } },
    // ─── Conduite du changement
    { id: "cdcPopulations", theme: "conduite", niv: "b", lib: "Les populations impactées sont identifiées", go: ["conduite"], corriger: "Identifier les populations",
      si: (p, c) => { const R = refBenefices(p); return !!R && !p.planning?.jalons?.some(j => j === jalonMEP(p) && j.atteint) && diffJ(c.t, R.d) <= 90 && diffJ(c.t, R.d) >= 0; },
      pourquoi: "Savoir qui est touché, et comment, est le point de départ de la communication et de la formation.",
      f: p => conduiteDe(p).populations.length ? null : { constat: "Aucune population impactée n'est identifiée à moins de 3 mois de la mise en production" } },
    { id: "cdcActions", theme: "conduite", niv: "o", lib: "Chaque population fortement impactée a une action prévue", go: ["conduite"], corriger: "Planifier des actions", si: p => conduiteDe(p).populations.length,
      pourquoi: "Une population fortement impactée sans communication ni formation découvre le changement le jour J : c'est la meilleure recette du rejet.",
      f: p => { const L = conduiteDe(p).populations.filter(x => x.impact === "fort" && !actionsCdc(p, x.id).length); return L.length ? { constat: `${nbTxt(L.length, "population fortement impactée n'a", "populations fortement impactées n'ont")} aucune action prévue`, items: L.map(x => ({ lib: x.nom, k: "page", m: "conduite" })) } : null; } },
    { id: "cdcAdhesion", theme: "conduite", niv: "r", lib: "Aucune population n'est résistante à l'approche de la mise en production", go: ["conduite"], corriger: "Voir la conduite du changement",
      si: (p, c) => { const j = p.planning?.methode ? jalonMEP(p) : null; return conduiteDe(p).populations.length && j && !j.atteint && diffJ(c.t, j.date) >= 0 && diffJ(c.t, j.date) <= 30; },
      pourquoi: "Mettre en production face à une population résistante, c'est risquer le rejet de l'outil : il faut agir ou en parler au sponsor.",
      f: p => { const L = conduiteDe(p).populations.filter(x => adhesionDe(x) === 1); return L.length ? { constat: `${nbTxt(L.length, "population est encore résistante", "populations sont encore résistantes")} à moins d'un mois de la mise en production`, items: L.map(x => ({ lib: x.nom, k: "page", m: "conduite" })) } : null; } },
    // ─── Bénéfices
    { id: "benefDefinis", theme: "benefices", niv: "o", lib: "Les bénéfices à mesurer après la mise en production sont définis", go: ["identite", "benefices"], corriger: "Définir les bénéfices",
      si: (p, c) => { const R = refBenefices(p); return !!R && diffJ(c.t, R.d) <= 30 && lignes(p.objectifs).length > 0; },
      pourquoi: "Sans indicateur ni cible, impossible de dire après coup si le projet a apporté ce qu'il promettait.",
      f: p => beneficesDe(p).lignes.length ? null : { constat: "Aucun bénéfice à mesurer n'est défini, alors que la mise en production approche ou est passée" } },
    { id: "benefMesures", theme: "benefices", niv: "o", aujourdhui: true, lib: "Les mesures des bénéfices sont faites à temps", go: ["identite", "benefices"], corriger: "Saisir les mesures", si: p => beneficesDe(p).lignes.length,
      pourquoi: "Une mesure oubliée ne se rattrape pas : les chiffres du moment sont perdus.",
      f: (p, c) => { const L = mesuresAFaire(p).filter(x => diffJ(x.d, c.t) > 15); return L.length ? { constat: `Mesure M+${L[0].n} des bénéfices en retard de ${diffJ(L[0].d, c.t)} jours` } : null; } },
    // ─── Fiche et organisation
    { id: "sponsor", theme: "fiche", niv: "r", lib: "Un sponsor est identifié", go: ["identite", "fiche"], corriger: "Ajouter le sponsor",
      pourquoi: "Sans sponsor, personne n'arbitre quand le projet bloque : les décisions traînent et le projet perd sa légitimité.",
      f: p => aRole(p, /sponsor/i) ? null : { constat: "Aucun sponsor n'est identifié parmi les interlocuteurs" } },
    { id: "objectifs", theme: "fiche", niv: "o", lib: "Les objectifs sont renseignés", go: ["identite", "fiche"], corriger: "Écrire les objectifs",
      pourquoi: "Des objectifs écrits permettent de dire non aux demandes hors sujet et de savoir, à la fin, si le projet a réussi.",
      f: p => lignes(p.objectifs).length ? null : { constat: "Les objectifs du projet ne sont pas renseignés" } },
    { id: "exclu", theme: "fiche", niv: "b", lib: "Le périmètre exclu est précisé", go: ["identite", "fiche"], corriger: "Préciser le périmètre",
      pourquoi: "Écrire ce qu'on ne fait pas évite bien des malentendus : c'est souvent là que naissent les dérives de périmètre.",
      f: p => lignes(p.perimetreOut).length ? null : { constat: "Le périmètre exclu (ce que le projet ne fait pas) est vide" } },
    { id: "raci", theme: "fiche", niv: "o", lib: "Chaque activité du RACI a un valideur et un responsable", go: ["identite", "raci"], corriger: "Compléter le RACI",
      pourquoi: "Une activité sans valideur (A) ne se termine jamais vraiment ; sans responsable (R), personne ne la fait.",
      f: p => { const R = raciDe(p); const L = R.activites.filter(a => { const v = Object.values(R.cells[a.id] || {}); return v.filter(x => x === "A").length !== 1 || !v.includes("R"); });
        return L.length ? { constat: `${nbTxt(L.length, "activité", "activités")} du RACI sans un seul valideur (A) ou sans responsable (R)`, items: L.map(a => ({ lib: a.nom, k: "page", m: "identite", s: "raci" })) } : null; } },
    { id: "charge", theme: "fiche", niv: "o", lib: "Personne n'est chargé à plus de 100 %", go: ["identite", "charge"], corriger: "Voir la charge", si: p => opt(p, "charge"),
      pourquoi: "Une personne surchargée finit par prendre du retard partout : mieux vaut lisser ou renforcer l'équipe maintenant.",
      f: p => { const t = today().slice(0, 7); const M = [t, moisSuivant(t), moisSuivant(moisSuivant(t))]; const L = [];
        p.interlocuteurs.forEach(i => { const x = personne(i.personneId); if (!x) return; const m = M.find(m => chargeTotale(x.id, m).tot > capacite(x)); if (m) L.push({ lib: `${x.nom} · ${fmtMois(m)} : ${Math.round(chargeTotale(x.id, m).tot / capacite(x) * 100)} %`, k: "page", m: "identite", s: "charge" }); });
        return L.length ? { constat: `${nbTxt(L.length, "personne chargée", "personnes chargées")} à plus de 100 % dans les 3 prochains mois (tous projets confondus)`, items: L } : null; } },
    // ─── Planning
    { id: "jalonDepasse", theme: "planning", niv: "r", lib: "Aucun jalon dépassé sans être atteint", go: ["planif", "jalons"], corriger: "Mettre à jour les jalons", si: (p, c) => c.pl,
      pourquoi: "Un jalon dépassé non atteint est un retard avéré : il faut le replanifier et le dire au sponsor, plutôt que de le laisser filer.",
      f: (p, c) => { const L = c.pl.jalons.filter(j => j.date && j.date < c.t && !j.atteint);
        return L.length ? { constat: `${nbTxt(L.length, "jalon dépassé", "jalons dépassés")} sans être marqué${pl_(L.length)} atteint${pl_(L.length)}`, items: L.map(j => ({ lib: `${j.nom} · prévu le ${fmtDate(j.date)}`, k: "jalon", id: j.id })) } : null; } },
    { id: "glissement", theme: "planning", niv: "o", lib: "Aucun jalon n'a glissé de plus de 15 jours", go: ["planif", "jalons"], corriger: "Voir les jalons", si: (p, c) => c.pl,
      pourquoi: "Un glissement important doit être expliqué et validé en copil : sinon la date de fin n'est plus crédible.",
      f: (p, c) => { const L = c.pl.jalons.filter(j => !j.atteint && glissement(j) > 15).sort((a, b) => glissement(b) - glissement(a));
        return L.length ? { constat: `${nbTxt(L.length, "jalon a glissé", "jalons ont glissé")} de plus de 15 jours par rapport à la date initiale`, items: L.map(j => ({ lib: `${j.nom} · +${glissement(j)} j`, k: "jalon", id: j.id })) } : null; } },
    { id: "avreel", theme: "planning", niv: "o", lib: "L'avancement réel suit le prévu", go: ["planif", "jalons"], corriger: "Voir l'avancement", si: (p, c) => c.pl && avancementReel(p),
      pourquoi: "Un retard de réalisation se rattrape rarement tout seul : c'est le moment d'en chercher la cause et d'ajuster le plan.",
      f: p => { const A = avancementReel(p); const e = Math.round((A.prevu - A.reel) * 100); return e > 10 ? { constat: `L'avancement réel (${Math.round(A.reel * 100)} %) a ${e} points de retard sur le prévu (${Math.round(A.prevu * 100)} %)` } : null; } },
    { id: "gonogo", theme: "planning", niv: "r", lib: "Le Go / No-Go est préparé avant la mise en production", go: ["planif", "gonogo"], corriger: "Commencer le Go / No-Go", si: (p, c) => c.pl, aujourdhui: true,
      pourquoi: "Une mise en production sans Go / No-Go, c'est prendre le risque de livrer un produit que le métier n'est pas prêt à recevoir.",
      f: (p, c) => { const j = jalonMEP(p); return j && !j.atteint && j.date >= c.t && diffJ(c.t, j.date) <= 10 && !p.gonogo ? { constat: `Mise en production dans ${diffJ(c.t, j.date)} jour(s) et le Go / No-Go n'est pas commencé`, items: [{ lib: `${j.nom} · ${fmtDate(j.date)}`, k: "jalon", id: j.id }] } : null; } },
    { id: "datefin", theme: "planning", niv: "b", lib: "Le projet a une date de fin", go: ["identite", "fiche"], corriger: "Fixer une date de fin",
      pourquoi: "Sans date de fin, impossible de mesurer le temps écoulé ou de voir un retard arriver.",
      f: p => p.dateFin ? null : { constat: "Le projet n'a pas de date de fin" } },
    { id: "reference", theme: "planning", niv: "b", lib: "Le planning validé au cadrage sert de référence", go: ["planif", "parametres"], corriger: "Figer la référence", si: (p, c) => c.pl && c.finCadrage && c.finCadrage < c.t,
      pourquoi: "Les écarts de planning se mesurent par rapport à une référence : celle-ci doit être le planning validé au cadrage, pas une première ébauche.",
      f: (p, c) => c.pl.referenceLe && c.pl.referenceLe < c.finCadrage ? { constat: `La référence du planning (${fmtDate(c.pl.referenceLe)}) date d'avant la fin du cadrage` } : null },
    // ─── Risques
    { id: "risqueSansAction", theme: "risques", niv: "r", lib: "Chaque risque élevé ou critique a une action en cours", go: ["risques", "registre"], corriger: "Ajouter des actions",
      pourquoi: "Un risque élevé sans action, c'est un risque qu'on regarde arriver : il faut au moins une action pour le réduire.",
      f: (p, c) => { const L = c.ouverts.filter(r => crit(r) >= 6 && !r.actions.some(a => !a.fait));
        return L.length ? { constat: `${nbTxt(L.length, "risque élevé ou critique", "risques élevés ou critiques")} sans action en cours`, items: L.map(r => ({ lib: `R${p.risques.indexOf(r) + 1} · ${r.titre}`, k: "risque", id: r.id })) } : null; } },
    { id: "revue", theme: "risques", niv: "o", lib: "Les revues de risques sont à jour", go: ["risques", "registre"], corriger: "Revoir les risques",
      pourquoi: "Un risque non revu peut avoir changé sans qu'on le sache : la revue régulière est ce qui fait vivre le registre.",
      f: (p, c) => { const L = c.ouverts.filter(r => r.revue && r.revue < c.t);
        return L.length ? { constat: `${nbTxt(L.length, "risque dont la revue est dépassée", "risques dont la revue est dépassée")}`, items: L.map(r => ({ lib: `R${p.risques.indexOf(r) + 1} · ${r.titre} · revue prévue le ${fmtDate(r.revue)}`, k: "risque", id: r.id })) } : null; } },
    { id: "proprio", theme: "risques", niv: "o", lib: "Chaque risque élevé a un propriétaire", go: ["risques", "registre"], corriger: "Nommer les propriétaires",
      pourquoi: "Un risque sans propriétaire n'est suivi par personne : nommer quelqu'un, c'est s'assurer que les actions avancent.",
      f: (p, c) => { const L = c.ouverts.filter(r => crit(r) >= 6 && !(r.responsable || "").trim());
        return L.length ? { constat: `${nbTxt(L.length, "risque élevé ou critique", "risques élevés ou critiques")} sans propriétaire`, items: L.map(r => ({ lib: `R${p.risques.indexOf(r) + 1} · ${r.titre}`, k: "risque", id: r.id })) } : null; } },
    { id: "probleme", theme: "risques", niv: "o", lib: "Aucun problème ouvert depuis plus de 30 jours", go: ["risques", "problemes"], corriger: "Voir les problèmes",
      pourquoi: "Un problème qui dure s'installe et coûte de plus en plus cher : s'il ne se règle pas, il faut l'escalader.",
      f: (p, c) => { const L = problemesOuverts(p).filter(r => r.avereLe && diffJ(r.avereLe, c.t) > 30);
        return L.length ? { constat: `${nbTxt(L.length, "problème ouvert", "problèmes ouverts")} depuis plus de 30 jours`, items: L.map(r => ({ lib: `${r.titre} · depuis ${diffJ(r.avereLe, c.t)} j`, k: "risque", id: r.id })) } : null; } },
    { id: "peuRisques", theme: "risques", niv: "b", lib: "Au moins 3 risques sont identifiés", go: ["risques", "catalogue"], corriger: "Parcourir le catalogue", si: (p, c) => c.apresCadrage,
      pourquoi: "Tous les projets ont des risques : en trouver moins de 3 après le cadrage, c'est souvent qu'on ne les a pas encore cherchés.",
      f: p => p.risques.length >= 3 ? null : { constat: `Seulement ${p.risques.length} risque${pl_(p.risques.length)} identifié${pl_(p.risques.length)} alors que le cadrage est passé` } },
    // ─── Actions et décisions
    { id: "retard", theme: "actions", niv: "o", lib: "Aucune action en retard", go: ["decisions", "actions"], corriger: "Voir les actions", aujourdhui: true,
      pourquoi: "Les actions en retard s'accumulent vite : relancez, replanifiez ou abandonnez-les, mais ne les laissez pas traîner.",
      f: (p, c) => { const L = c.actions.filter(x => !x.a.fait && x.a.echeance && x.a.echeance < c.t).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
        if (!L.length) return null; const vieux = L.filter(x => diffJ(x.a.echeance, c.t) > 30).length;
        return { niv: L.length > 5 || vieux ? "r" : "o", constat: `${nbTxt(L.length, "action en retard", "actions en retard")}${vieux ? `, dont ${vieux} de plus de 30 jours` : ""}`, items: L.map(x => ({ lib: `${x.a.texte} · ${diffJ(x.a.echeance, c.t)} j de retard${x.a.responsable ? ` · ${x.a.responsable}` : ""}`, k: "action", id: x.a.id })) }; } },
    { id: "actionFloue", theme: "actions", niv: "o", lib: "Chaque action a un responsable et une échéance", go: ["decisions", "actions"], corriger: "Compléter les actions",
      pourquoi: "Une action sans responsable ou sans date n'est qu'une intention : elle a toutes les chances de ne jamais être faite.",
      f: (p, c) => { const L = c.actions.filter(x => !x.a.fait && !x.a.auto && (!(x.a.responsable || "").trim() || !x.a.echeance));
        return L.length ? { constat: `${nbTxt(L.length, "action ouverte", "actions ouvertes")} sans responsable ou sans échéance`, items: L.map(x => ({ lib: `${x.a.texte || "Action sans libellé"} · ${[!(x.a.responsable || "").trim() ? "sans responsable" : "", !x.a.echeance ? "sans échéance" : ""].filter(Boolean).join(", ")}`, k: "action", id: x.a.id })) } : null; } },
    { id: "decisionAttente", theme: "actions", niv: "o", lib: "Aucune décision en attente depuis plus de 30 jours", go: ["decisions", "decisions"], corriger: "Voir les décisions",
      pourquoi: "Une décision qui ne vient pas bloque l'équipe : il faut la porter au prochain copil ou la faire remonter au sponsor.",
      f: (p, c) => { const L = p.decisions.filter(d => d.statut === "attente" && d.date && diffJ(d.date, c.t) > 30);
        return L.length ? { constat: `${nbTxt(L.length, "décision en attente", "décisions en attente")} depuis plus de 30 jours`, items: L.map(d => ({ lib: `${d.titre} · depuis le ${fmtDate(d.date)}`, k: "decision", id: d.id })) } : null; } },
    { id: "statuer", theme: "actions", niv: "o", lib: "Les décisions des copils passés sont enregistrées", go: ["decisions", "decisions"], corriger: "Statuer", si: (p, c) => c.pl,
      pourquoi: "Une décision de copil non tracée finit par être oubliée ou contestée : enregistrez-la tant que tout le monde s'en souvient.",
      f: (p, c) => { const L = copilsAStatuer(p);
        return L.length ? { constat: `${nbTxt(L.length, "copil passé", "copils passés")} dont les décisions ne sont pas enregistrées`, items: L.map(r => ({ lib: `${titreReu(r, c.nums)} · ${fmtDate(r.date)}`, k: "statuer", id: r.id })) } : null; } },
    { id: "changement", theme: "actions", niv: "o", lib: "Les demandes de changement sont arbitrées sous 21 jours", go: ["decisions", "changements"], corriger: "Voir les demandes",
      pourquoi: "Une demande de changement en suspens crée de l'incertitude : l'équipe ne sait pas si elle doit la prendre en compte.",
      f: (p, c) => { const L = chgOuverts(p).filter(x => x.date && diffJ(x.date, c.t) > 21);
        return L.length ? { constat: `${nbTxt(L.length, "demande de changement", "demandes de changement")} non arbitrée${pl_(L.length)} depuis plus de 21 jours`, items: L.map(x => ({ lib: `${numChg(p, x)} · ${x.titre} · depuis le ${fmtDate(x.date)}`, k: "changement", id: x.id })) } : null; } },
    // ─── Réunions et reporting
    { id: "crCopil", theme: "reunions", niv: "o", lib: "Chaque copil passé a son compte rendu", go: ["instances", "reunions"], corriger: "Rédiger les comptes rendus", si: (p, c) => c.pl,
      pourquoi: "Le compte rendu du copil est la trace officielle des décisions et des engagements : sans lui, chacun garde sa version.",
      f: (p, c) => { const L = c.pl.reunions.filter(r => r.type === "copil" && !r.annulee && r.date <= addJ(c.t, -3) && !realisee(r)).sort((a, b) => b.date.localeCompare(a.date));
        return L.length ? { constat: `${nbTxt(L.length, "copil passé", "copils passés")} sans compte rendu diffusé`, items: L.map(r => ({ lib: `${titreReu(r, c.nums)} · ${fmtDate(r.date)}`, k: "cr", id: r.id })) } : null; } },
    { id: "pasDeCopil", theme: "reunions", niv: "o", lib: "Un copil s'est tenu dans les 60 derniers jours", go: ["planif", "reunions"], corriger: "Planifier un copil", si: (p, c) => c.enCours && diffJ(p.dateDebut, c.t) > 60,
      pourquoi: "Sans copil régulier, le sponsor perd le fil et les arbitrages se font sans lui… ou ne se font pas.",
      f: (p, c) => { const L = (p.planning?.reunions || []).filter(r => r.type === "copil" && !r.annulee && r.date <= c.t).sort((a, b) => b.date.localeCompare(a.date));
        return !L.length || diffJ(L[0].date, c.t) > 60 ? { constat: L.length ? `Aucun copil depuis le ${fmtDate(L[0].date)} (${diffJ(L[0].date, c.t)} jours)` : "Aucun copil ne s'est encore tenu" } : null; } },
    { id: "meteo", theme: "reunions", niv: "b", lib: "La météo est à jour", go: ["cockpit", "flash"], corriger: "Mettre à jour la météo", si: (p, c) => c.enCours && diffJ(p.dateDebut, c.t) > 30,
      pourquoi: "La météo résume l'état du projet en un coup d'œil pour le sponsor : à jour, elle évite bien des questions.",
      f: (p, c) => { const m = meteoProjet(p); return !m ? { constat: "La météo du projet n'a jamais été saisie" } : diffJ(m.d, c.t) > 30 ? { constat: `La météo n'a pas été mise à jour depuis le ${fmtDate(m.d)}` } : null; } },
    { id: "flash", theme: "reunions", niv: "b", lib: "Le flash report est envoyé régulièrement", go: ["cockpit", "flash"], corriger: "Faire le flash report", si: p => p.flashRappel || Object.keys(p.flash || {}).length,
      pourquoi: "Le flash report tient tout le monde informé sans réunion : sa régularité fait sa valeur.",
      f: (p, c) => { const L = Object.keys(p.flash || {}).filter(k => p.flash[k]?.envoyeLe).sort(); const dernier = L.length ? p.flash[L[L.length - 1]].envoyeLe : null;
        return !dernier || diffJ(dernier, c.t) > ((p.flashFreq || 1) > 1 ? 21 : 14) ? { constat: dernier ? `Dernier flash report envoyé le ${fmtDate(dernier)}` : "Aucun flash report marqué comme envoyé" } : null; } },
    { id: "profil", theme: "fiche", niv: "b", lib: "Le profil du projet est renseigné", go: ["identite", "fiche"], corriger: "Compléter le profil",
      pourquoi: "Petit ou grand, make ou buy : le profil adapte les étapes, la gouvernance, les livrables et le Go / No-Go au projet.",
      f: p => profilDe(p).aCompleter ? { constat: "Le profil du projet (taille, make ou buy) n'est pas renseigné" } : null },
    { id: "attendus", theme: "fiche", niv: "b", lib: "Les interlocuteurs attendus pour ce type de projet sont identifiés", go: ["identite", "fiche"], corriger: "Ajouter les interlocuteurs", si: p => interlocAttendus(p).length,
      pourquoi: "Un projet buy a besoin d'un acheteur et d'un juriste pour le contrat ; un projet make, d'un architecte et de développeurs.",
      f: p => { const M = interlocAttendus(p).filter(a => !a.ok); return M.length ? { constat: `Pas encore d'interlocuteur : ${M.map(a => a.lib.toLowerCase()).join(", ")}` } : null; } },
    // ─── Budget
    { id: "renouvellement", theme: "budget", niv: "o", lib: "Aucun contrat ni licence n'arrive à échéance sans décision", go: ["budget"], corriger: "Voir les renouvellements", si: p => renouvDe(p).length,
      pourquoi: "Un contrat reconduit sans y penser coûte cher ; un contrat oublié coupe le service. Le préavis de résiliation se joue souvent des semaines avant l'échéance.",
      f: p => { const L = renouvAFaire(p); return L.length ? { constat: L.map(x => `${x.libelle} : ${etatRenouv(x).lib.toLowerCase()}`).join(" · ") } : null; } },
    { id: "depassement", theme: "budget", niv: "o", lib: "L'atterrissage du budget reste dans le prévu", go: ["budget"], corriger: "Voir le budget", si: p => opt(p, "budget") && budgetDe(p).lignes.length,
      pourquoi: "Un dépassement annoncé tôt se négocie ; découvert à la fin, il devient un problème. Prévenez le sponsor dès maintenant.",
      f: p => { const T = totauxBudget(p); if (!T.prevu || T.atterrissage <= T.prevu * 1.0001) return null; const e = (T.atterrissage / T.prevu - 1) * 100;
        return { niv: e > 10 ? "r" : "o", constat: `Le consommé et le reste à faire dépassent le prévu de ${Math.round(e)} % (${fmtB(p, T.ecart)})` }; } },
    { id: "budgetMaj", theme: "budget", niv: "o", lib: "Le budget a été mis à jour ce mois-ci", go: ["budget"], corriger: "Mettre à jour le budget", si: (p, c) => opt(p, "budget") && budgetDe(p).lignes.length && c.enCours,
      pourquoi: "Un budget pas mis à jour donne une fausse impression de maîtrise : faites un point au moins une fois par mois.",
      f: (p, c) => { const P = budgetDe(p).points; const d = P.length ? P.map(x => x.date).sort().pop() : null;
        return d && diffJ(d, c.t) <= 30 ? null : diffJ(p.dateDebut, c.t) > 30 ? { constat: d ? `Dernier point budgétaire le ${fmtDate(d)}` : "Aucun point budgétaire enregistré" } : null; } },
    // ─── Livrables
    { id: "livRetard", theme: "livrables", niv: "o", lib: "Aucun livrable en retard", go: ["livrables", "liste"], corriger: "Voir les livrables",
      pourquoi: "Un livrable en retard en retarde souvent d'autres : vérifiez ce qui bloque et ajustez l'échéance si besoin.",
      f: (p, c) => { const L = c.livrables.filter(d => d.echeance && d.echeance < c.t);
        return L.length ? { constat: `${nbTxt(L.length, "livrable en retard", "livrables en retard")}`, items: L.map(d => ({ lib: `${d.titre} · prévu le ${fmtDate(d.echeance)}`, k: "livrable", id: d.id })) } : null; } },
    { id: "valideur", theme: "livrables", niv: "b", lib: "Chaque livrable a un valideur", go: ["livrables", "liste"], corriger: "Nommer les valideurs",
      pourquoi: "Savoir dès le départ qui valide un livrable évite les relectures sans fin et les validations implicites.",
      f: (p, c) => { const L = c.livrables.filter(d => !(d.valideur || "").trim());
        return L.length ? { constat: `${nbTxt(L.length, "livrable", "livrables")} sans valideur`, items: L.map(d => ({ lib: d.titre, k: "livrable", id: d.id })) } : null; } },
    // ─── Backlog
    { id: "finEstimee", theme: "backlog", niv: "r", lib: "La fin estimée du backlog tient la date de mise en production", go: ["backlog"], corriger: "Voir l'analyse", si: (p, c) => c.backlog,
      pourquoi: "À la vitesse actuelle, l'équipe ne finira pas à temps : il faut réduire le périmètre, renforcer l'équipe ou décaler la date.",
      f: (p, c) => { const j = jalonMEP(p); const A = c.backlog; return j && A.dateFinEstimee && A.dateFinEstimee > j.date ? { constat: `Fin estimée du backlog le ${fmtDate(A.dateFinEstimee)}, après la mise en production du ${fmtDate(j.date)}` } : null; } },
    { id: "bloques", theme: "backlog", niv: "o", lib: "Aucun élément du backlog n'est bloqué", go: ["backlog"], corriger: "Voir les blocages", si: (p, c) => c.backlog,
      pourquoi: "Un élément bloqué attend souvent une décision ou une personne extérieure : c'est au chef de projet de débloquer.",
      f: (p, c) => c.backlog.bloques.length ? { constat: `${nbTxt(c.backlog.bloques.length, "élément bloqué", "éléments bloqués")} dans le backlog`, items: c.backlog.bloques.map(x => ({ lib: `${x.k ? x.k + " · " : ""}${x.t}`, k: "page", m: "backlog" })) } : null },
    { id: "echeancesBacklog", theme: "backlog", niv: "o", lib: "Aucun élément du backlog n'a dépassé son échéance", go: ["backlog"], corriger: "Voir les retards", si: (p, c) => c.backlog && c.backlog.retards?.length != null,
      pourquoi: "Une échéance dépassée dans le backlog annonce souvent un glissement du sprint ou du jalon : replanifie l'élément, ou préviens qui l'attend.",
      f: (p, c) => { const L = c.backlog.retards || []; if (!L.length) return null; const plus = L[0]; const j = diffJ(plus.ech, c.t); return { constat: L.length > 1 ? `${L.length} éléments du backlog ont dépassé leur échéance, le plus ancien depuis ${j} j` : `1 élément du backlog a dépassé son échéance, depuis ${j} j`, items: L.map(x => ({ lib: `${x.k ? x.k + " · " : ""}${x.t} (échéance ${fmtDate(x.ech)})`, k: "page", m: "backlog" })) }; } },
    { id: "import", theme: "backlog", niv: "b", lib: "Le backlog a été importé il y a moins de 3 semaines", go: ["backlog"], corriger: "Faire un nouvel import", si: (p, c) => c.backlog && c.enCours,
      pourquoi: "Les chiffres du backlog vieillissent vite : importez-le à chaque fin de sprint pour suivre la vélocité.",
      f: (p, c) => diffJ(c.backlog.I.date, c.t) > 21 ? { constat: `Dernier import du backlog le ${fmtDate(c.backlog.I.date)}` } : null },
    // ─── Étape en cours
    { id: "etapeRetard", theme: "etape", niv: "o", lib: "L'étape en cours est dans ses dates", go: ["identite", "fiche"], corriger: "Voir l'étape", si: (p, c) => c.etape,
      pourquoi: "Une étape qui déborde décale toutes les suivantes : terminez-la ou replanifiez ses dates.",
      f: (p, c) => { const n = retardEtape(p, c.etape); return n ? { constat: `L'étape « ${c.etape.nom} » devait se terminer il y a ${n} jour(s)` } : null; } },
    { id: "criteres", theme: "etape", niv: "b", lib: "Les critères de sortie de l'étape avancent", go: ["identite", "fiche"], corriger: "Voir les critères", si: (p, c) => c.etape,
      pourquoi: "Les critères de sortie disent ce qui doit être fait pour passer à l'étape suivante : mieux vaut les regarder avant la fin de l'étape.",
      f: (p, c) => { const d = datesEtape(p, c.etape.id); if (!d.fin || d.fin < c.t || diffJ(c.t, d.fin) > 5) return null; const L = criteresEtape(p, c.etape).filter(x => !x.ok);
        return L.length ? { constat: `L'étape « ${c.etape.nom} » se termine dans ${diffJ(c.t, d.fin)} jour(s) et ${nbTxt(L.length, "critère n'est pas rempli", "critères ne sont pas remplis")}`, items: L.map(x => { const g = critPage(x.lib) || [, "identite", "fiche"]; return { lib: x.lib, k: "page", m: g[1], s: g[2], crit: x.lib }; }) } : null; } },
    // RACI vide alors que le cadrage est passé : alerte rouge (qui fait quoi n'est écrit nulle part)
    { id: "raciVide", theme: "fiche", niv: "r", lib: "La matrice RACI est remplie une fois le cadrage passé", go: ["identite", "raci"], corriger: "Remplir le RACI", si: p => etapesActives(p).some(e => e.id === "cadrage"),
      pourquoi: "Sans RACI, personne ne sait qui fait, qui valide et qui doit être consulté : les tâches tombent entre deux chaises et les validations traînent.",
      f: p => manquesPasses(p).some(({ x }) => /RACI/.test(x.lib)) ? { constat: "La matrice RACI n'est pas remplie, alors que le cadrage est passé" } : null },
    // Une étape passée sans ses critères de sortie : rien ne le signalait, un projet vide pouvait se clore « au vert »
    { id: "etapesPassees", theme: "etape", niv: "o", lib: "Ce qui devait être rempli aux étapes passées l'est", go: ["mine", "etape"], corriger: "Compléter", si: p => etapesActives(p).length,
      pourquoi: "Chaque étape pose une base pour la suivante : objectifs, planning, budget, bénéfices attendus… Ce qui manque aujourd'hui manquera aussi au bilan.",
      f: p => { const L = manquesPasses(p).filter(({ x }) => !/RACI/.test(x.lib)); // les actions et le RACI ont leur propre alerte
        return L.length ? { constat: `${nbTxt(L.length, "élément attendu aux étapes passées manque", "éléments attendus aux étapes passées manquent")}`, items: L.map(({ e, x }) => { const g = critPage(x.lib) || [, "identite", "fiche"]; return { lib: `${e.court || e.nom} : ${x.lib}`, k: "page", m: g[1], s: g[2], crit: x.lib }; }) } : null; } },
  ];

  // ═══════════════ Tolérances et escalade
  // Au cadrage, le chef de projet convient avec le sponsor de seuils : dedans, il gère seul ; au-delà, il escalade.
  const AXES_TOL = {
    delai:     { nom: "Délai", emoji: "⏱️", regle: "Glissement d'un jalon clé", unite: "j ouvrés", impact: "Planning",
      options: ["Accepter le nouveau calendrier", "Réduire le périmètre pour tenir la date", "Renforcer l'équipe sur le chemin critique"] },
    budget:    { nom: "Budget", emoji: "💶", regle: "Atterrissage au-dessus du budget prévu", unite: "%", impact: "Budget",
      options: ["Accepter le dépassement et réviser le budget", "Réduire le périmètre pour rester dans l'enveloppe", "Reporter des dépenses sur une phase suivante"] },
    perimetre: { nom: "Périmètre", emoji: "📐", regle: "Cumul des changements acceptés", unite: "", impact: "Périmètre",
      options: ["Valider le nouveau périmètre avec ses impacts", "Geler les demandes de changement jusqu'à la mise en production", "Reporter les demandes dans un lot suivant"] },
    risques:   { nom: "Risques", emoji: "🎯", regle: "Risque critique (9) ouvert sans action", unite: "jours", impact: "Risques",
      options: ["Valider et financer un plan de traitement", "Accepter le risque formellement", "Transférer le risque (prestataire, assurance, autre équipe)"] },
    backlog:   { nom: "Backlog", emoji: "📈", regle: "Fin estimée après la mise en production", unite: "jours", impact: "Planning",
      options: ["Reporter la mise en production", "Réduire le contenu de la mise en production", "Renforcer l'équipe"] },
    qualite:   { nom: "Qualité", emoji: "🐞", regle: "Anomalie bloquante ouverte avant la mise en production", unite: "", impact: "Planning",
      options: ["Corriger en priorité et confirmer la date", "Reporter la mise en production", "Mettre en production avec un contournement validé"] },
  };
  function toleranceDe(p) {
    const k = ["eur"].includes(p.budget?.unite) ? 1000 : 1;
    const T = p.tolerance = p.tolerance || {};
    T.actifs = { delai: true, budget: true, perimetre: true, risques: true, backlog: true, qualite: true, ...(T.actifs || {}) };
    T.delai = { o: 5, r: 10, ...(T.delai || {}) }; T.budget = { o: 3, r: 5, ...(T.budget || {}) };
    T.perimetre = { oj: 10, ok: 5 * k, rj: 20, rk: 10 * k, ...(T.perimetre || {}) };
    T.risques = { o: 7, r: 15, ...(T.risques || {}) }; T.backlog = { o: 5, r: 10, ...(T.backlog || {}) }; T.qualite = { jours: 15, ...(T.qualite || {}) };
    T.qui = T.qui || "sponsor"; T.delaiH = T.delaiH ?? 48; T.escalades = T.escalades || {}; T.vu = T.vu || {};
    return T;
  }
  const ouvresEntre = (a, b) => { if (!a || !b || a === b) return 0; const s = a < b ? 1 : -1; let d = a, n = 0, k = 0; while (d !== b && k++ < 2000) { d = addJ(d, s); if (!nonOuvre(d)) n += s; } return n; };
  const fmtN = v => new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(v);
  // Depuis quand un risque est à 9 sans interruption
  function critiqueDepuis(r) {
    const H = r.historique || []; let d = null;
    for (let i = H.length - 1; i >= 0; i--) { if (H[i].p * H[i].g >= 9) d = H[i].date; else break; }
    return d || r.creeLe || today();
  }
  // Évalue chaque axe : [{ axe, niv: "o" | "r", constat, ecart, seuil, go }]
  function evalTolerance(p) {
    const T = toleranceDe(p); const t = today(); const R = [];
    const ajoute = (axe, val, o, r, constat, seuil, go, strict = true) => {
      const niv = (strict ? val > r : val >= r) ? "r" : o != null && val >= o ? "o" : null;
      if (niv) R.push({ axe, niv, ecart: val, constat, seuil, go });
    };
    const pl = p.planning?.methode ? p.planning : null; const mep = pl ? jalonMEP(p) : null;
    if (T.actifs.delai && pl) {
      const J = pl.jalons.filter(j => !j.atteint && j.date && j.dateInitiale && j.date > j.dateInitiale)
        .map(j => ({ j, n: ouvresEntre(j.dateInitiale, j.date) })).sort((a, b) => b.n - a.n || (b.j === mep) - (a.j === mep));
      const x = J[0];
      if (x) ajoute("delai", x.n, num(T.delai.o), num(T.delai.r), `+${x.n} j ouvrés sur « ${x.j.nom} » (prévu le ${fmtJM(x.j.dateInitiale)}, désormais le ${fmtJM(x.j.date)})`, `${T.delai.r} j ouvrés`, ["planif", "jalons"]);
    }
    if (T.actifs.budget && opt(p, "budget")) {
      const B = totauxBudget(p);
      if (B.prevu && B.ecart > 0) { const pct = Math.round(B.ecart / B.prevu * 1000) / 10;
        ajoute("budget", pct, num(T.budget.o), num(T.budget.r), `atterrissage à ${fmtB(p, B.atterrissage)} pour ${fmtB(p, B.prevu)} prévus (+${fmtN(pct)} %)`, `+${T.budget.r} %`, ["budget"]); }
    }
    if (T.actifs.perimetre) {
      const A = changementsDe(p).filter(c => c.statut === "acceptee");
      const j = A.reduce((n, c) => n + Math.max(0, nbr(c.impacts?.delai)), 0), k = A.reduce((n, c) => n + Math.max(0, nbr(c.impacts?.cout)), 0);
      const P = T.perimetre; const u = uniteBudget(p);
      const niv = j > num(P.rj) || k > num(P.rk) ? "r" : j >= num(P.oj) || k >= num(P.ok) ? "o" : null;
      if (niv && A.length) R.push({ axe: "perimetre", niv, ecart: Math.max(j / (num(P.rj) || 1), k / (num(P.rk) || 1)), constat: `${A.length} changement${A.length > 1 ? "s" : ""} accepté${A.length > 1 ? "s" : ""} : +${fmtN(j)} j et +${fmtN(k)} ${u} au total`, seuil: `${P.rj} j ou ${P.rk} ${u}`, go: ["decisions", "changements"] });
    }
    if (T.actifs.risques) {
      const L = p.risques.filter(r => !CLOS.has(r.statut) && crit(r) >= 9 && !r.actions.some(a => !a.fait)).map(r => ({ r, n: diffJ(critiqueDepuis(r), t) })).sort((a, b) => b.n - a.n);
      const x = L[0];
      if (x) ajoute("risques", x.n, num(T.risques.o), num(T.risques.r), `R${p.risques.indexOf(x.r) + 1} « ${x.r.titre || "Sans titre"} » est critique sans action depuis ${x.n} jours${L.length > 1 ? ` (et ${L.length - 1} autre${L.length > 2 ? "s" : ""})` : ""}`, `${T.risques.r} jours`, ["risques", "registre"]);
    }
    if (T.actifs.backlog && mep && !mep.atteint && backlogDe(p).imports.length) {
      const A = analyseBacklog(p);
      if (A?.dateFinEstimee && A.dateFinEstimee > mep.date) { const n = diffJ(mep.date, A.dateFinEstimee);
        ajoute("backlog", n, num(T.backlog.o), num(T.backlog.r), `fin du backlog estimée le ${fmtDate(A.dateFinEstimee)}, ${n} jours après « ${mep.nom} » (${fmtJM(mep.date)})`, `${T.backlog.r} jours`, ["backlog"]); }
    }
    if (T.actifs.qualite && mep && !mep.atteint && p.gonogo?.anomalies) {
      const n = nbr(p.gonogo.anomalies.bloquantes); const reste = diffJ(t, mep.date);
      if (n > 0 && reste >= 0 && reste < num(T.qualite.jours)) R.push({ axe: "qualite", niv: "r", ecart: n, constat: `${n} anomalie${n > 1 ? "s" : ""} bloquante${n > 1 ? "s" : ""} ouverte${n > 1 ? "s" : ""} à ${reste} jour${reste > 1 ? "s" : ""} de « ${mep.nom} »`, seuil: "aucune anomalie bloquante", go: ["planif", "gonogo"] });
    }
    // Escalades : un axe revenu dans les clous oublie son escalade ; un axe escaladé se tait tant que l'écart ne grossit pas de plus de 50 %
    const rouges = new Set(R.filter(x => x.niv === "r").map(x => x.axe));
    Object.keys(T.escalades).forEach(a => { if (!rouges.has(a)) delete T.escalades[a]; });
    Object.keys(T.vu).forEach(a => { if (!rouges.has(a)) delete T.vu[a]; });
    R.forEach(x => {
      if (x.niv !== "r") return;
      if (!T.vu[x.axe]) T.vu[x.axe] = t;
      x.depuis = T.vu[x.axe]; x.limite = addJ(x.depuis, Math.ceil(num(T.delaiH) / 24));
      const e = T.escalades[x.axe];
      if (e) { x.escalade = e; x.silence = x.ecart <= e.ecart * 1.5; }
    });
    const ordre = Object.keys(AXES_TOL); R.sort((a, b) => (a.niv === "r" ? 0 : 1) - (b.niv === "r" ? 0 : 1) || ordre.indexOf(a.axe) - ordre.indexOf(b.axe));
    return R;
  }
  const horsTolerance = p => { try { return evalTolerance(p).filter(x => x.niv === "r"); } catch (e) { console.warn("Tolérances :", e); return []; } };
  const aEscalader = p => horsTolerance(p).filter(x => !x.silence);
  // destinataires de l'escalade
  function destEscalade(p) {
    const T = toleranceDe(p);
    const I = p.interlocuteurs.filter(i => T.qui === "copil" ? i.copil : /sponsor/i.test(i.role || ""));
    const P = I.map(i => personne(i.personneId)).filter(Boolean);
    return { lib: T.qui === "copil" ? "copil" : "sponsor", noms: P.map(x => x.nom).join(", "), emails: P.map(x => x.email).filter(Boolean) };
  }

  // Bandeau en haut de la vue d'ensemble
  function bandeauTolerance(p) {
    const L = (() => { try { return evalTolerance(p); } catch (e) { return []; } })();
    const R = L.filter(x => x.niv === "r"), O = L.filter(x => x.niv === "o");
    if (!R.length && !O.length) return "";
    const actifs = R.filter(x => !x.silence), calmes = R.filter(x => x.silence);
    const ligne = x => `<li><b>${AXES_TOL[x.axe].emoji} ${AXES_TOL[x.axe].nom}</b> : ${esc(x.constat)} <span class="muted">· tolérance ${esc(x.seuil)}</span></li>`;
    if (actifs.length) {
      const retard = actifs.some(x => x.limite < today());
      return `<div class="tol-bandeau rouge"><div class="row" style="gap:10px;align-items:flex-start">
        <span class="tol-ic">🚨</span>
        <div style="flex:1;min-width:0"><b>Hors tolérance : ${actifs.map(x => AXES_TOL[x.axe].nom).join(", ")}</b>
          <ul class="tol-liste">${actifs.map(ligne).join("")}</ul>
          <div class="muted" style="font-size:.82rem">${retard ? "⚠️ Le délai convenu pour escalader est dépassé" : `À escalader au ${destEscalade(p).lib} avant le ${fmtJM(actifs.reduce((m, x) => x.limite < m ? x.limite : m, actifs[0].limite))}`}${calmes.length ? ` · déjà escaladé : ${calmes.map(x => AXES_TOL[x.axe].nom).join(", ")}` : ""}</div></div>
        <button class="btn danger" data-act="tol-escalade">📣 Préparer l'escalade</button></div></div>`;
    }
    if (calmes.length) return `<div class="tol-bandeau calme"><span>⏳</span><span style="flex:1"><b>Hors tolérance, escaladé</b> : ${calmes.map(x => `${AXES_TOL[x.axe].nom} (le ${fmtJM(x.escalade.le)})`).join(", ")} · décision du ${destEscalade(p).lib} en attente</span><span class="link" data-act="module" data-id="decisions">Journal des décisions →</span></div>`;
    return `<div class="tol-bandeau orange"><span>🟠</span><span style="flex:1"><b>Proche de la limite</b> : ${O.map(x => `${AXES_TOL[x.axe].nom} (${esc(x.constat)})`).join(" · ")}</span></div>`;
  }

  // Message d'escalade prérempli
  function messageEscalade(p, L) {
    const D = destEscalade(p); const T = toleranceDe(p);
    const bonjour = D.lib === "sponsor" && D.noms ? `Bonjour ${D.noms.split(",")[0].trim().split(/\s+/)[0]},` : "Bonjour à tous,";
    const opts = [...new Set(L.flatMap(x => AXES_TOL[x.axe].options))].slice(0, 3);
    const echeance = fmtDate(addJ(today(), Math.max(1, Math.ceil(num(T.delaiH) / 24))));
    const sujet = `[${p.code || p.nom}] Hors tolérance : ${L.map(x => AXES_TOL[x.axe].nom).join(", ")} · décision attendue`;
    const corps = [
      bonjour, "",
      `Le projet « ${p.nom} » sort des tolérances convenues au cadrage. Je vous sollicite pour une décision.`, "",
      "📊 Constat",
      ...L.map(x => `- ${AXES_TOL[x.axe].nom} : ${x.constat} (tolérance : ${x.seuil})`), "",
      "🔎 Cause", "- [à préciser]", "",
      "🎯 Impact si rien ne change", "- [à préciser : date, coût, périmètre, utilisateurs]", "",
      "🧭 Options", ...opts.map((o, i) => `${i + 1}. ${o} : [conséquences]`), "",
      `✅ Ma recommandation : option [n°], parce que [raison].`, "",
      `Décision attendue : choix d'une option, si possible avant le ${echeance}.`, "",
      "Bien cordialement,",
    ].join("\n");
    return { sujet, corps, D };
  }
  function ouvrirEscalade(p) {
    const L = aEscalader(p).length ? aEscalader(p) : horsTolerance(p);
    if (!L.length) { toast("✅ Le projet est dans ses tolérances"); return; }
    const M = messageEscalade(p, L);
    openModal(`
      <div class="modal-head" style="--c:#c0392b"><div class="row"><h2 style="margin:0">📣 Préparer l'escalade</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="kv"><span class="muted">À</span><b>${M.D.noms ? esc(M.D.noms) : `<span class="txt-danger">Aucun ${M.D.lib === "copil" ? "membre du copil" : "sponsor"} dans la fiche</span>`}</b></div>
        <div class="field"><label>Objet</label><input type="text" id="esSujet" value="${esc(M.sujet)}"></div>
        <div class="field"><label>Message</label><textarea id="esCorps" rows="18" style="font-family:inherit">${esc(M.corps)}</textarea>
          <div class="aide">Complète la cause, l'impact et ta recommandation. Une escalade claire propose des options : le sponsor choisit, il ne cherche pas.</div></div>
      </div>
      <div class="modal-foot"><div class="row"><button class="btn ghost" id="esCopier">📋 Copier</button><button class="btn ghost" id="esMail">✉️ Ouvrir dans la messagerie</button></div>
        <div class="row"><button class="btn ghost" data-act="close-modal">Fermer</button><button class="btn" id="esOk" title="Ajoute une décision « en attente » au journal">✅ Marquer comme escaladé</button></div></div>`);
    $("#esCopier").onclick = () => { navigator.clipboard?.writeText(`${$("#esSujet").value}\n\n${$("#esCorps").value}`).then(() => toast("📋 Message copié"), () => toast("✋ Copie impossible : sélectionne le texte")); };
    $("#esMail").onclick = () => { location.href = `mailto:${M.D.emails.join(",")}?subject=${encodeURIComponent($("#esSujet").value)}&body=${encodeURIComponent($("#esCorps").value)}`; };
    $("#esOk").onclick = () => {
      const T = toleranceDe(p); const t = today();
      const d = { id: uid(), titre: `Hors tolérance (${L.map(x => AXES_TOL[x.axe].nom).join(", ")}) : arbitrage demandé au ${M.D.lib}`, date: t, statut: "attente", instance: "", decideur: M.D.lib === "sponsor" ? M.D.noms : "Copil",
        description: $("#esCorps").value, impacts: [...new Set(L.map(x => AXES_TOL[x.axe].impact).filter(i => IMPACTS.includes(i)))], risques: [], creeLe: t, tolerance: L.map(x => x.axe) };
      p.decisions.push(d);
      L.forEach(x => { T.escalades[x.axe] = { le: t, ecart: x.ecart, decisionId: d.id }; });
      save(); closeModal(); toast("📣 Escalade enregistrée · décision en attente dans le journal"); render();
    };
  }

  // Réglages dans la fiche d'identité
  function blocToleranceFiche(p, lecture) {
    const T = toleranceDe(p); const u = uniteBudget(p);
    const n = Object.entries(T.actifs).filter(([a, v]) => v && (a !== "budget" || opt(p, "budget"))).length;
    const seuils = a => ({
      delai: [["delai.o", "≥", "j ouvrés"], ["delai.r", ">", "j ouvrés"]],
      budget: [["budget.o", "≥ +", "%"], ["budget.r", "> +", "%"]],
      perimetre: [["perimetre.oj", "≥", "j", "perimetre.ok", u], ["perimetre.rj", ">", "j", "perimetre.rk", u]],
      risques: [["risques.o", "depuis", "jours"], ["risques.r", "plus de", "jours"]],
      backlog: [["backlog.o", "≥", "jours"], ["backlog.r", ">", "jours"]],
      qualite: [null, ["qualite.jours", "dès la 1<sup>re</sup>, à moins de", "j de la MEP"]],
    })[a];
    const val = k => { const [a, b] = k.split("."); return T[a][b]; };
    const champ = (k, unite) => lecture ? `<b>${esc(val(k))}</b> ${unite}` : `<input class="inp tol-inp" type="number" min="0" step="any" data-tol="${k}" value="${esc(val(k))}"> ${unite}`;
    const cel = s => !s ? `<span class="muted">–</span>` : `${s[1]} ${champ(s[0], s[2])}${s[3] ? ` ou ${champ(s[3], s[4])}` : ""}`;
    const D = destEscalade(p);
    const lignes = Object.entries(AXES_TOL).filter(([a]) => a !== "budget" || opt(p, "budget")).map(([a, x]) => { const on = T.actifs[a]; const S_ = seuils(a); return `<tr class="${on ? "" : "tol-off"}">
      <td>${lecture ? (on ? "✅" : "⏸️") : `<input type="checkbox" data-tol-actif="${a}" ${on ? "checked" : ""} title="Activer ce seuil">`}</td>
      <td><b>${x.emoji} ${x.nom}</b><div class="muted" style="font-size:.8rem">${x.regle}</div></td>
      <td>${cel(S_[0])}</td><td>${cel(S_[1])}</td></tr>`; }).join("");
    return `<section class="panel id-wide" ${lecture ? `data-pli="tol-fiche"` : ""}>
      <h3>🚨 Tolérances et escalade <span class="muted" style="font-weight:400;font-size:.85rem">· ${n} seuil${n > 1 ? "s" : ""} actif${n > 1 ? "s" : ""}</span></h3>
      <p class="aide-i">Seuils convenus avec le sponsor au cadrage. Dans les tolérances, tu gères seul ; au-delà de la limite 🔴, tu escalades au ${D.lib} sous ${T.delaiH} h. Le cockpit te prévient et prépare le message.</p>
      <table class="tol-table"><thead><tr><th></th><th>Axe</th><th>🟠 Vigilance</th><th>🔴 Hors tolérance</th></tr></thead><tbody>${lignes}</tbody></table>
      <div class="row" style="margin-top:10px;gap:14px">
        ${lecture ? `<span>📣 Escalade : <b>${D.lib === "copil" ? "au copil" : "au sponsor"}</b>${D.noms ? ` (${esc(D.noms)})` : ""} sous <b>${esc(T.delaiH)} h</b></span><span class="spacer"></span><span class="link" data-act="fiche-mode" data-id="saisie">Modifier</span>`
          : `<label class="row" style="gap:6px">📣 Escalader au <select class="inp" data-tol-qui style="width:auto"><option value="sponsor" ${T.qui === "sponsor" ? "selected" : ""}>sponsor</option><option value="copil" ${T.qui === "copil" ? "selected" : ""}>copil</option></select></label>
             <label class="row" style="gap:6px">sous <input class="inp tol-inp" type="number" min="1" step="1" data-tol="delaiH" value="${esc(T.delaiH)}"> heures</label>
             ${D.noms ? `<span class="muted">→ ${esc(D.noms)}</span>` : `<span class="txt-danger" style="font-size:.85rem">Aucun ${D.lib === "copil" ? "membre du copil" : "sponsor"} parmi les interlocuteurs</span>`}`}
      </div></section>`;
  }
  document.addEventListener("change", e => {
    const el = e.target; const p = proj(); if (!p) return;
    if (el.matches("[data-tol]")) { const T = toleranceDe(p); const k = el.dataset.tol; const v = el.value === "" ? "" : +el.value;
      if (k === "delaiH") T.delaiH = v || 48; else { const [a, b] = k.split("."); T[a][b] = v; } save(); }
    else if (el.matches("[data-tol-actif]")) { toleranceDe(p).actifs[el.dataset.tolActif] = el.checked; save(); render(); }
    else if (el.matches("[data-tol-qui]")) { toleranceDe(p).qui = el.value; save(); render(); }
  });
  document.addEventListener("click", e => { const el = e.target.closest("[data-act=tol-escalade]"); if (el && proj()) { e.preventDefault(); ouvrirEscalade(proj()); } });

  // ═══════════════ Bénéfices après la mise en production
  const ECH_BEN = [["m1", 1], ["m3", 3], ["m6", 6]];
  const ETATS_BEN = { ok: { e: "🟢", nom: "Atteint", cls: "ok" }, encours: { e: "🟠", nom: "En progrès", cls: "warn" }, ko: { e: "🔴", nom: "Pas atteint", cls: "danger" } };
  const addMois = (s, n) => { const d = dJ(s); const j = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(j, fin)); return sJ(d); };
  const vide = v => v == null || String(v).trim() === "";
  function beneficesDe(p) { const B = p.benefices = p.benefices || {}; B.lignes = B.lignes || []; B.dates = B.dates || {}; return B; }
  const refBenefices = p => { const j = p.planning?.methode ? jalonMEP(p) : null; return j ? { d: j.date, lib: j.nom } : p.dateFin ? { d: p.dateFin, lib: "Fin du projet" } : null; };
  function datesBenefices(p) {
    const B = beneficesDe(p); const R = refBenefices(p);
    return Object.fromEntries(ECH_BEN.map(([k, n]) => [k, B.dates[k] || (R ? addMois(R.d, n) : "")]));
  }
  // état d'une mesure : choisi à la main, sinon calculé (départ → cible)
  function etatMesure(l, m) {
    if (!m || vide(m.val)) return null;
    if (m.etat && ETATS_BEN[m.etat]) return m.etat;
    if (vide(l.cible) || isNaN(parseFloat(String(m.val).replace(",", ".")))) return null;
    const v = num(m.val), c = num(l.cible), hausse = l.sens !== "baisse";
    if (hausse ? v >= c : v <= c) return "ok";
    if (!vide(l.depart)) { const d = num(l.depart); return (hausse ? v > d : v < d) ? "encours" : "ko"; }
    return "encours";
  }
  function derniereMesure(l) { for (const [k] of [...ECH_BEN].reverse()) { const m = l.mesures?.[k]; if (m && !vide(m.val)) return { k, m, etat: etatMesure(l, m) }; } return null; }
  const objectifsLibres = p => { const B = beneficesDe(p); return lignes(p.objectifs).filter(o => !B.lignes.some(l => l.objectif === o || l.lib === o)); };
  // mesures à faire : échéance passée, pas encore de valeur
  function mesuresAFaire(p) {
    const B = beneficesDe(p); if (!B.lignes.length) return [];
    const D = datesBenefices(p); const t = today();
    return ECH_BEN.filter(([k]) => D[k] && D[k] <= t).map(([k, n]) => ({ k, n, d: D[k], L: B.lignes.filter(l => vide(l.mesures?.[k]?.val)) })).filter(x => x.L.length);
  }

  function celluleMesure(p, l, k, d, lecture) {
    const m = l.mesures?.[k]; const e = etatMesure(l, m); const t = today();
    const att = lecture ? "" : `data-act="bn-ligne" data-id="${l.id}" data-k="${k}"`;
    if (m && !vide(m.val)) return `<td class="bn-mes clic" ${att} title="${esc(m.com || "")}"><span class="pill ${e ? ETATS_BEN[e].cls : "soft"}">${e ? ETATS_BEN[e].e + " " : ""}${esc(m.val)}${l.unite ? " " + esc(l.unite) : ""}</span>${m.com ? `<div class="muted bn-com">${esc(tronque(m.com, 40))}</div>` : ""}</td>`;
    if (d && d <= t) return `<td class="bn-mes clic" ${att}><span class="pill warn">⏰ à mesurer</span></td>`;
    return `<td class="bn-mes clic muted" ${att}>${d ? fmtJM(d) : "—"}</td>`;
  }
  function tableauBenefices(p, lecture) {
    const B = beneficesDe(p); const D = datesBenefices(p);
    return `<table class="bn-table"><thead><tr><th>Bénéfice attendu</th><th>Départ</th><th>Cible</th>${ECH_BEN.map(([k, n]) => `<th>M+${n}<div class="muted" style="font-weight:400;font-size:.76rem">${D[k] ? fmtCourt(D[k]) : ""}</div></th>`).join("")}<th>État</th></tr></thead>
      <tbody>${B.lignes.map(l => { const dm = derniereMesure(l); const e = dm?.etat; return `<tr>
        <td class="${lecture ? "" : "clic"}" ${lecture ? "" : `data-act="bn-ligne" data-id="${l.id}"`}><b>${esc(l.lib) || "Sans titre"}</b><div class="muted" style="font-size:.8rem">${[l.indicateur && "📏 " + esc(l.indicateur), l.responsable && "👤 " + esc(l.responsable)].filter(Boolean).join(" · ")}</div></td>
        <td>${vide(l.depart) ? "—" : esc(l.depart) + (l.unite ? " " + esc(l.unite) : "")}</td>
        <td><b>${vide(l.cible) ? "—" : `${l.sens === "baisse" ? "≤" : "≥"} ${esc(l.cible)}${l.unite ? " " + esc(l.unite) : ""}`}</b></td>
        ${ECH_BEN.map(([k]) => celluleMesure(p, l, k, D[k], lecture)).join("")}
        <td>${e ? `<span class="pill ${ETATS_BEN[e].cls}">${ETATS_BEN[e].e} ${ETATS_BEN[e].nom}</span>` : `<span class="muted">pas encore mesuré</span>`}</td></tr>`; }).join("")}</tbody></table>`;
  }
  function vueBenefices(p) {
    const B = beneficesDe(p); const R = refBenefices(p); const D = datesBenefices(p); const libres = objectifsLibres(p);
    const nbE = k => B.lignes.filter(l => etatMesure(l, l.mesures?.[k]) || !vide(l.mesures?.[k]?.val)).length;
    const bilan = Object.keys(ETATS_BEN).map(k => [k, B.lignes.filter(l => derniereMesure(l)?.etat === k).length]).filter(([, n]) => n);
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🎯 Bénéfices</h2><span class="muted">${R ? `mesurés après « ${esc(R.lib)} » (${fmtDate(R.d)})` : "après la mise en production"}</span><span class="spacer"></span>
        ${libres.length ? `<button class="btn ghost small" data-act="bn-objectifs">⤵️ Reprendre les objectifs de la fiche (${libres.length})</button>` : ""}
        <button class="btn small" data-act="bn-ligne">＋ Bénéfice</button></div>
      <p class="aide-i">Les objectifs du projet ne valent que s'ils sont mesurés une fois l'outil en service. Pour chaque bénéfice : un indicateur, une valeur de départ et une cible, puis une mesure à M+1, M+3 et M+6 après la mise en production. Le jour d'une mesure, elle apparaît dans « À faire aujourd'hui ».</p>
      ${!R ? `<div class="alert">⚠️ Aucune date de référence : ajoute un jalon de mise en production dans le planning, ou une date de fin dans la fiche.</div>` : ""}
      <section class="panel bn-ech"><div class="row" style="gap:18px">${ECH_BEN.map(([k, n]) => `<label class="bn-date"><span><b>M+${n}</b> <span class="muted">${B.lignes.length ? `${nbE(k)} / ${B.lignes.length} mesuré${nbE(k) > 1 ? "s" : ""}` : ""}</span></span>
          <input class="inp" type="date" data-bn-date="${k}" value="${esc(D[k])}" title="Date de la mesure (modifiable)"></label>`).join("")}
        ${Object.keys(B.dates).length ? `<span class="link" data-act="bn-dates-defaut" style="font-size:.82rem">Revenir aux dates par défaut</span>` : ""}
        <span class="spacer"></span>${bilan.map(([k, n]) => `<span class="pill ${ETATS_BEN[k].cls}">${ETATS_BEN[k].e} ${n} ${ETATS_BEN[k].nom.toLowerCase()}</span>`).join("")}</div></section>
      ${B.lignes.length ? `<section class="panel" style="padding:6px 0;overflow-x:auto">${tableauBenefices(p)}</section>`
        : `<div class="empty"><span class="big">🎯</span>Aucun bénéfice à mesurer pour l'instant.<br>${libres.length ? `<span class="link" data-act="bn-objectifs">Reprendre les ${libres.length} objectif${libres.length > 1 ? "s" : ""} de la fiche</span> ou ` : ""}<span class="link" data-act="bn-ligne">ajouter un bénéfice</span>.</div>`}`;
  }
  function ouvrirBenefice(p, id, focusK) {
    const B = beneficesDe(p); const nouveau = !id;
    const l = nouveau ? { id: uid(), lib: "", indicateur: "", unite: "", depart: "", cible: "", sens: "hausse", responsable: "", mesures: {} } : B.lignes.find(x => x.id === id);
    if (!l) return; l.mesures = l.mesures || {}; const D = datesBenefices(p);
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🎯 ${nouveau ? "Nouveau bénéfice" : "Bénéfice"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${exemple("benefice")}
        <div class="field"><label>Bénéfice attendu *</label><input type="text" id="bnLib" value="${esc(l.lib)}" placeholder="Ex : réduire le délai de traitement des demandes RH"></div>
        <div class="two"><div class="field"><label>Indicateur (comment on le mesure)</label><input type="text" id="bnInd" value="${esc(l.indicateur)}" placeholder="Ex : délai moyen, en jours"></div>
          <div class="field"><label>Responsable de la mesure</label><input type="text" id="bnQui" list="dlPersonnes" value="${esc(l.responsable)}"></div></div>
        <div class="row" style="gap:10px;align-items:flex-end">
          <div class="field" style="flex:1"><label>Valeur de départ</label><input type="text" id="bnDep" value="${esc(l.depart)}" placeholder="Ex : 10"></div>
          <div class="field" style="flex:1"><label>Cible</label><input type="text" id="bnCib" value="${esc(l.cible)}" placeholder="Ex : 2"></div>
          <div class="field" style="flex:1"><label>Unité</label><input type="text" id="bnUni" value="${esc(l.unite)}" placeholder="Ex : jours, %"></div>
          <div class="field" style="flex:1.3"><label>Objectif</label><select id="bnSens"><option value="hausse" ${l.sens !== "baisse" ? "selected" : ""}>↗ Atteindre ou dépasser</option><option value="baisse" ${l.sens === "baisse" ? "selected" : ""}>↘ Descendre sous la cible</option></select></div>
        </div>
        <h3 style="margin:14px 0 6px">📏 Mesures</h3>
        ${ECH_BEN.map(([k, n]) => { const m = l.mesures[k] || {}; return `<div class="bn-mesure ${focusK === k ? "focus" : ""}">
          <b>M+${n}</b><span class="muted" style="width:86px">${D[k] ? fmtCourt(D[k]) : "—"}</span>
          <input class="inp" id="bnV-${k}" value="${esc(m.val || "")}" placeholder="Valeur" style="width:90px">
          <select class="inp" id="bnE-${k}" style="width:auto"><option value="">État auto</option>${Object.entries(ETATS_BEN).map(([x, E]) => `<option value="${x}" ${m.etat === x ? "selected" : ""}>${E.e} ${E.nom}</option>`).join("")}</select>
          <input class="inp" id="bnC-${k}" value="${esc(m.com || "")}" placeholder="Commentaire (source, contexte…)" style="flex:1"></div>`; }).join("")}
        <div class="aide">L'état se calcule tout seul à partir du départ et de la cible (valeurs chiffrées). Pour une mesure qualitative, choisis l'état à la main.</div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="bnDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="bnOk">Enregistrer</button></div></div>`);
    if (focusK) setTimeout(() => $(`#bnV-${focusK}`)?.focus(), 50);
    $("#bnOk").onclick = () => {
      const lib = $("#bnLib").value.trim(); if (!lib) { $("#bnLib").focus(); toast("✋ Décris le bénéfice attendu"); return; }
      Object.assign(l, { lib, indicateur: $("#bnInd").value.trim(), responsable: $("#bnQui").value.trim(), depart: $("#bnDep").value.trim(), cible: $("#bnCib").value.trim(), unite: $("#bnUni").value.trim(), sens: $("#bnSens").value });
      ECH_BEN.forEach(([k]) => { const val = $(`#bnV-${k}`).value.trim(), etat = $(`#bnE-${k}`).value, com = $(`#bnC-${k}`).value.trim(); const av = l.mesures[k];
        if (!val && !com && !etat) delete l.mesures[k]; else l.mesures[k] = { val, etat, com, le: av && av.val === val ? av.le || today() : today() }; });
      if (nouveau) B.lignes.push(l);
      save(); closeModal(); toast(nouveau ? "🎯 Bénéfice ajouté" : "✅ Bénéfice mis à jour");
    };
    $("#bnDel")?.addEventListener("click", () => { if (!confirm(`Supprimer le bénéfice « ${l.lib} » et ses mesures ?`)) return; B.lignes = B.lignes.filter(x => x.id !== l.id); save(); closeModal(); toast("🗑️ Bénéfice supprimé"); });
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act^=bn-]"); const p = proj(); if (!el || !p) return;
    const a = el.dataset.act;
    if (a === "bn-ligne") ouvrirBenefice(p, el.dataset.id, el.dataset.k);
    else if (a === "bn-objectifs") { const L = objectifsLibres(p); L.forEach(o => beneficesDe(p).lignes.push({ id: uid(), lib: o, objectif: o, indicateur: "", unite: "", depart: "", cible: "", sens: "hausse", responsable: nomRole(p, "Sponsor").split(",")[0] || "", mesures: {} })); save(); render(); toast(`🎯 ${L.length} objectif(s) repris : complète l'indicateur, le départ et la cible`); }
    else if (a === "bn-dates-defaut") { beneficesDe(p).dates = {}; save(); render(); }
  });
  document.addEventListener("change", e => { const el = e.target; const p = proj(); if (!p || !el.matches("[data-bn-date]")) return; beneficesDe(p).dates[el.dataset.bnDate] = el.value; save(); render(); });

  // ═══════════════ Conduite du changement
  const ADHESION = { 1: { e: "🔴", nom: "Résistante" }, 2: { e: "🟠", nom: "Réservée" }, 3: { e: "🟡", nom: "Neutre" }, 4: { e: "🟢", nom: "Adhère" } };
  const IMPACT_CDC = { fort: { nom: "Fort", cls: "danger" }, moyen: { nom: "Moyen", cls: "warn" }, faible: { nom: "Faible", cls: "soft" } };
  const TYPES_CDC = { com: { e: "📣", nom: "Communication" }, formation: { e: "🎓", nom: "Formation" }, accomp: { e: "🤝", nom: "Accompagnement" } };
  function conduiteDe(p) { const C = p.conduite = p.conduite || {}; C.populations = C.populations || []; return C; }
  const adhesionDe = pop => pop.adhesion?.length ? pop.adhesion[pop.adhesion.length - 1].n : 0;
  const actionsCdc = (p, popId) => p.actions.filter(a => a.source?.type === "conduite" && (popId === undefined || (a.source.id || "") === popId));
  const nomPop = (p, id) => conduiteDe(p).populations.find(x => x.id === id)?.nom || "Toutes les populations";

  function ligneActionCdc(p, a) {
    const T = TYPES_CDC[a.typeCdc] || TYPES_CDC.com; const t = today(); const ret = !a.fait && a.echeance && a.echeance < t;
    return `<div class="cdc-act ${a.fait ? "fait" : ""}"><button class="check ${a.fait ? "on" : ""}" data-act="cdc-fait" data-id="${a.id}" aria-label="${a.fait ? "Rouvrir" : "Marquer comme faite"}">${a.fait ? "✓" : ""}</button>
      <span class="clic" data-act="cdc-action" data-id="${a.id}" style="flex:1;min-width:0">${T.e} ${esc(a.texte)}${a.responsable ? ` <span class="muted">· 👤 ${esc(a.responsable)}</span>` : ""}</span>
      ${a.echeance ? `<span class="pill ${ret ? "danger" : "soft"}">${fmtJM(a.echeance)}</span>` : ""}</div>`;
  }
  function carteImpactAdhesion(p) {
    const P = conduiteDe(p).populations;
    return `<table class="cdc-carte"><thead><tr><th>Impact ↓ · Adhésion →</th>${[1, 2, 3, 4].map(n => `<th>${ADHESION[n].e} ${ADHESION[n].nom}</th>`).join("")}<th>⚪ Non évaluée</th></tr></thead>
      <tbody>${Object.entries(IMPACT_CDC).map(([k, I]) => `<tr><th><span class="pill ${I.cls}">${I.nom}</span></th>${[1, 2, 3, 4, 0].map(n => { const L = P.filter(x => (x.impact || "moyen") === k && adhesionDe(x) === n);
        return `<td class="${k === "fort" && n && n <= 2 ? "cdc-chaud" : ""}">${L.map(x => `<span class="cdc-pop clic" data-act="cdc-pop" data-id="${x.id}">${esc(x.nom)}</span>`).join("")}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function syntheseConduite(p, lecture) {
    const P = conduiteDe(p).populations;
    return `<table class="bn-table"><thead><tr><th>Population</th><th>Personnes</th><th>Impact</th><th>Adhésion</th><th>Actions</th><th>Prochaine action</th></tr></thead><tbody>
      ${P.map(x => { const A = actionsCdc(p, x.id); const n = adhesionDe(x); const H = (x.adhesion || []).slice(-4); const pro = A.filter(a => !a.fait && a.echeance).sort((a, b) => a.echeance.localeCompare(b.echeance))[0];
        return `<tr><td><b>${esc(x.nom)}</b>${x.change && !lecture ? `<div class="muted" style="font-size:.8rem">${esc(tronque(x.change, 90))}</div>` : ""}</td><td>${esc(x.effectif || "—")}</td>
          <td><span class="pill ${IMPACT_CDC[x.impact || "moyen"].cls}">${IMPACT_CDC[x.impact || "moyen"].nom}</span></td>
          <td>${n ? `${H.map(h => `<span title="${ADHESION[h.n].nom} · ${fmtDate(h.d)}">${ADHESION[h.n].e}</span>`).join(" → ")}` : "⚪"}</td>
          <td>${A.filter(a => a.fait).length} / ${A.length}</td><td>${pro ? `${(TYPES_CDC[pro.typeCdc] || TYPES_CDC.com).e} ${esc(pro.texte)} · ${fmtJM(pro.echeance)}` : "—"}</td></tr>`; }).join("")}</tbody></table>`;
  }
  function vueConduite() {
    const p = proj(); const P = conduiteDe(p).populations; const A = actionsCdc(p);
    const nb = P.reduce((n, x) => n + num(x.effectif), 0);
    const sansPop = actionsCdc(p, "");
    const carte = x => { const n = adhesionDe(x); const I = IMPACT_CDC[x.impact || "moyen"]; const AA = actionsCdc(p, x.id).sort((a, b) => (a.fait - b.fait) || (a.echeance || "9").localeCompare(b.echeance || "9")); const H = (x.adhesion || []).slice(-5);
      return `<section class="panel cdc-pop-carte">
        <div class="row" style="gap:8px"><h3 style="margin:0" class="clic" data-act="cdc-pop" data-id="${x.id}">${esc(x.nom)}</h3><span class="pill ${I.cls}">Impact ${I.nom.toLowerCase()}</span>${x.effectif ? `<span class="muted">👥 ${esc(x.effectif)} pers.</span>` : ""}${x.relais ? `<span class="muted">· relais : ${esc(x.relais)}</span>` : ""}<span class="spacer"></span><button class="btn ghost small cp-tools" data-act="cdc-pop" data-id="${x.id}">✏️</button></div>
        ${x.change ? `<p class="cdc-change">${esc(x.change).replace(/\n/g, "<br>")}</p>` : ""}
        <div class="row cdc-adh"><span class="muted" style="font-size:.84rem">Adhésion :</span>${[1, 2, 3, 4].map(k => `<button class="chip ${n === k ? "on" : ""}" data-act="cdc-adh" data-id="${x.id}" data-n="${k}" title="Noter l'adhésion aujourd'hui">${ADHESION[k].e} ${ADHESION[k].nom}</button>`).join("")}
          ${H.length > 1 ? `<span class="muted cdc-histo" title="Évolution">${H.map(h => `<span title="${ADHESION[h.n].nom} · ${fmtDate(h.d)}">${ADHESION[h.n].e}</span>`).join(" → ")}</span>` : ""}</div>
        <div class="cdc-acts">${AA.map(a => ligneActionCdc(p, a)).join("") || `<div class="muted" style="font-size:.85rem">Aucune action pour cette population.</div>`}</div>
        <span class="link cp-tools" data-act="cdc-action" data-pop="${x.id}" style="font-size:.85rem">＋ Action</span></section>`; };
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🌱 Conduite du changement</h2><span class="spacer"></span>
        <button class="btn ghost small" data-act="cdc-action">＋ Action</button><button class="btn small" data-act="cdc-pop">＋ Population</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <p class="aide-i">Un outil n'apporte rien s'il n'est pas adopté. Liste les populations touchées par le projet, ce qui change pour elles et leur niveau d'impact ; note leur adhésion au fil du projet, et planifie les actions de communication, de formation et d'accompagnement. Les actions rejoignent le registre des actions.</p>
      ${P.length ? `
      <div class="mini-kpis cdc-kpis"><div><b>${P.length}</b><span>population${P.length > 1 ? "s" : ""}</span></div><div><b>${nb || "—"}</b><span>personnes impactées</span></div>
        <div><b>${A.filter(a => a.fait).length} / ${A.length}</b><span>actions réalisées</span></div>
        <div class="${P.some(x => adhesionDe(x) === 1) ? "danger" : ""}"><b>${[1, 2, 3, 4].map(n => P.filter(x => adhesionDe(x) === n).length ? `${ADHESION[n].e}${P.filter(x => adhesionDe(x) === n).length}` : "").join(" ") || "⚪"}</b><span>adhésion</span></div></div>
      <section class="panel" data-pli="cdc-carte" data-pli-ouvert><h3>🗺️ Impact et adhésion</h3><p class="aide-i">En haut à gauche, les populations très impactées et peu convaincues : c'est là qu'il faut mettre l'effort.</p>${carteImpactAdhesion(p)}</section>
      <div class="cdc-grille">${P.map(carte).join("")}</div>
      ${sansPop.length ? `<section class="panel"><h3>📋 Actions pour toutes les populations</h3><div class="cdc-acts">${sansPop.map(a => ligneActionCdc(p, a)).join("")}</div></section>` : ""}`
      : `<div class="empty"><span class="big">🌱</span>Aucune population identifiée pour l'instant.<br>Commence par lister qui est touché par le projet : utilisateurs, managers, support, partenaires…<br><button class="btn" data-act="cdc-pop" style="margin-top:12px">＋ Ajouter une population</button>
        <div style="margin-top:10px"><span class="link" data-act="cdc-exemples">ou partir de populations types</span></div></div>`}`;
  }
  function ouvrirPopulation(p, id) {
    const C = conduiteDe(p); const nouveau = !id;
    const x = nouveau ? { id: uid(), nom: "", effectif: "", change: "", impact: "moyen", relais: "", adhesion: [] } : C.populations.find(y => y.id === id);
    if (!x) return; let imp = x.impact || "moyen";
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🌱 ${nouveau ? "Nouvelle population" : "Population"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="two"><div class="field"><label>Population *</label><input type="text" id="cpNom" value="${esc(x.nom)}" placeholder="Ex : gestionnaires RH, managers, salariés"></div>
          <div class="field"><label>Nombre de personnes</label><input type="text" id="cpEff" value="${esc(x.effectif)}" placeholder="Ex : 45"></div></div>
        <div class="field"><label>Ce qui change pour elle</label><textarea id="cpChg" rows="3" placeholder="Nouvel outil, nouvelles tâches, ce qui disparaît…">${esc(x.change)}</textarea></div>
        <div class="field"><label>Niveau d'impact</label><div class="seg4">${Object.entries(IMPACT_CDC).map(([k, I]) => `<button class="${imp === k ? "on" : ""}" data-imp="${k}">${I.nom}</button>`).join("")}</div></div>
        <div class="field"><label>Relais (référent, manager…)</label><input type="text" id="cpRel" list="dlPersonnes" value="${esc(x.relais)}"></div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="cpDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="cpOk">Enregistrer</button></div></div>`);
    $$("#modal [data-imp]").forEach(b => b.onclick = () => { imp = b.dataset.imp; $$("#modal [data-imp]").forEach(y => y.classList.toggle("on", y === b)); });
    $("#cpOk").onclick = () => {
      const nom = $("#cpNom").value.trim(); if (!nom) { $("#cpNom").focus(); toast("✋ Nomme la population"); return; }
      Object.assign(x, { nom, effectif: $("#cpEff").value.trim(), change: $("#cpChg").value.trim(), impact: imp, relais: $("#cpRel").value.trim() });
      if (nouveau) C.populations.push(x); save(); closeModal(); toast(nouveau ? "🌱 Population ajoutée" : "✅ Population mise à jour");
    };
    $("#cpDel")?.addEventListener("click", () => {
      const n = actionsCdc(p, x.id).length;
      if (!confirm(`Supprimer la population « ${x.nom} » ?${n ? ` Ses ${n} action(s) restent dans le registre, rattachées à « toutes les populations ».` : ""}`)) return;
      actionsCdc(p, x.id).forEach(a => a.source.id = ""); C.populations = C.populations.filter(y => y.id !== x.id); save(); closeModal(); toast("🗑️ Population supprimée");
    });
  }
  function ouvrirActionCdc(p, id, popId) {
    const nouveau = !id; const P = conduiteDe(p).populations;
    const a = nouveau ? { texte: "", responsable: "", echeance: "", typeCdc: "com", source: { type: "conduite", id: popId || "" } } : p.actions.find(y => y.id === id);
    if (!a) return; let typ = a.typeCdc || "com";
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🌱 ${nouveau ? "Nouvelle action" : "Action"} de conduite du changement</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="seg4">${Object.entries(TYPES_CDC).map(([k, T]) => `<button class="${typ === k ? "on" : ""}" data-typ="${k}">${T.e} ${T.nom}</button>`).join("")}</div>
        <div class="field"><label>Action *</label><input type="text" id="caTxt" value="${esc(a.texte)}" placeholder="Ex : session de formation des gestionnaires RH"></div>
        <div class="three"><div class="field"><label>Population</label><select id="caPop"><option value="">Toutes les populations</option>${P.map(x => `<option value="${x.id}" ${x.id === (a.source?.id || "") ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select></div>
          <div class="field"><label>Responsable</label><input type="text" id="caQui" list="dlPersonnes" value="${esc(a.responsable)}"></div>
          <div class="field"><label>Échéance</label><input type="date" id="caDate" value="${esc(a.echeance)}"></div></div>
        <div class="aide">L'action apparaît aussi dans le registre des actions et dans « À faire aujourd'hui » le jour venu.</div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="caDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="caOk">Enregistrer</button></div></div>`);
    $$("#modal [data-typ]").forEach(b => b.onclick = () => { typ = b.dataset.typ; $$("#modal [data-typ]").forEach(y => y.classList.toggle("on", y === b)); });
    $("#caOk").onclick = () => {
      const texte = $("#caTxt").value.trim(); if (!texte) { $("#caTxt").focus(); toast("✋ Décris l'action"); return; }
      const v = { texte, responsable: $("#caQui").value.trim(), echeance: $("#caDate").value };
      if (nouveau) { const n = ajouterAction(p, { ...v, source: "conduite:" + $("#caPop").value }); n.typeCdc = typ; }
      else { Object.assign(a, v, { typeCdc: typ }); a.source = { type: "conduite", id: $("#caPop").value }; }
      save(); closeModal(); toast(nouveau ? "🌱 Action ajoutée" : "✅ Action mise à jour");
    };
    $("#caDel")?.addEventListener("click", () => { if (!confirm(`Supprimer l'action « ${a.texte} » ?`)) return; p.actions = p.actions.filter(y => y.id !== a.id); save(); closeModal(); toast("🗑️ Action supprimée"); });
  }
  const POPS_TYPES = [["Utilisateurs finaux", "fort", "Nouvel outil au quotidien, nouvelles façons de faire"], ["Managers", "moyen", "Valident, accompagnent leur équipe, nouveaux tableaux de bord"], ["Support / assistance", "moyen", "Répondre aux questions, nouveau circuit des incidents"], ["Direction", "faible", "Suivi des bénéfices, nouveaux indicateurs"]];
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act^=cdc-]"); const p = proj(); if (!el || !p) return;
    const a = el.dataset.act;
    if (a === "cdc-pop") ouvrirPopulation(p, el.dataset.id);
    else if (a === "cdc-action") ouvrirActionCdc(p, el.dataset.id, el.dataset.pop);
    else if (a === "cdc-fait") { const x = p.actions.find(y => y.id === el.dataset.id); if (x) { x.fait = !x.fait; x.faitLe = x.fait ? today() : ""; save(); render(); } }
    else if (a === "cdc-adh") { const x = conduiteDe(p).populations.find(y => y.id === el.dataset.id); if (!x) return; const n = +el.dataset.n; x.adhesion = x.adhesion || [];
      const der = x.adhesion[x.adhesion.length - 1]; if (der && der.d === today()) der.n = n; else x.adhesion.push({ d: today(), n }); save(); render(); }
    else if (a === "cdc-exemples") { POPS_TYPES.forEach(([nom, impact, change]) => conduiteDe(p).populations.push({ id: uid(), nom, impact, change, effectif: "", relais: "", adhesion: [] })); save(); render(); toast("🌱 4 populations types ajoutées : adapte-les à ton projet"); }
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Profil du projet : taille (petit / grand) et approche (make / buy / mixte)
  // ═══════════════════════════════════════════════════════════════
  const TAILLES = {
    petit: { nom: "Petit projet", court: "Petit", emoji: "🐣", desc: "Process allégé : 4 étapes (5 en buy ou mixte, avec la contractualisation), un point sponsor de 30 min par mois, un flash toutes les 2 semaines, des livrables courts." },
    grand: { nom: "Grand projet", court: "Grand", emoji: "🏗️", desc: "Process complet : toutes les étapes, copil, comité opérationnel, budget, charge, RACI, conduite du changement." },
  };
  const APPROCHES = {
    make:  { nom: "Make", emoji: "🛠️", desc: "Développement sur mesure, en interne ou par un prestataire." },
    buy:   { nom: "Buy", emoji: "🛒", desc: "Achat d'une solution du marché (progiciel, SaaS) à paramétrer." },
    mixte: { nom: "Mixte", emoji: "🔀", desc: "Une solution du marché complétée par des développements spécifiques." },
  };
  // pages qu'un petit projet masque par défaut (réactivables dans la fiche)
  const MASQUABLES = [["backlog", "📈 Analyse du backlog"], ["conduite", "🌱 Conduite du changement"], ["tendances", "📈 Tendances (vue d'ensemble)"], ["qualite", "🧪 Tests & anomalies"], ["formation", "🧑‍🏫 Formation"], ["mco", "🔧 MCO"]];
  const ETAPES_PETIT = ["cadrage", "realisation", "recettemep", "cloture"];
  const GOUV_PETIT = { regle: "mensuel", rang: 1, jourSemaine: 2, duree: 30, libelle: "Point sponsor" };
  const KICK_PETIT = ["titre", "contexte", "equipe", "planning", "etapes"];
  // fonctions (et non constantes) : appelées dès le chargement des données
  function profilDe(p) {
    if (!p.profil || typeof p.profil !== "object") p.profil = { taille: "grand", approche: "", presta: false, methode: "", aCompleter: true };
    return p.profil;
  }
  function estPetit(p) { return profilDe(p).taille === "petit"; }
  function approcheDe(p) { return profilDe(p).approche || ""; }
  function estBuy(p) { return ["buy", "mixte"].includes(approcheDe(p)); }
  function estMake(p) { return ["make", "mixte"].includes(approcheDe(p)); }
  function masque(p, id) { return (p.masques || []).includes(id); }
  function avecContrat(p) { return estBuy(p) || (approcheDe(p) === "make" && !!profilDe(p).presta); }
  function choixVisible(p) { return avecContrat(p) || !!p.choix?.solutions?.length; }

  // la méthode n'est montrée que tant que le planning n'existe pas (ensuite, elle est déjà affichée à côté)
  function badgesProfil(p, cls = "pill soft") {
    const P = profilDe(p); const T = TAILLES[P.taille]; const A = APPROCHES[P.approche];
    const M = p.planning?.methode ? null : METHODES[P.methode];
    return [T && `<span class="${cls} pr-badge" title="${esc(T.desc)}">${T.emoji} ${T.court}</span>`,
      A && `<span class="${cls} pr-badge" title="${esc(A.desc)}">${A.emoji} ${A.nom}${P.approche === "make" && P.presta ? " · prestataire" : ""}</span>`,
      M && `<span class="${cls} pr-badge">${M.emoji} ${M.nom}</span>`].filter(Boolean).join("");
  }

  // ─── Suggestion de taille : « petit » si la plupart des repères le disent
  function suggestionTaille(d) {
    const C = [];
    if (d.dateDebut && d.dateFin && d.dateFin > d.dateDebut) { const j = diffJ(d.dateDebut, d.dateFin); C.push({ lib: j < 122 ? "moins de 4 mois" : "4 mois ou plus", petit: j < 122 }); }
    const m = num(d.budget?.montant);
    if (m > 0 && d.budget.unite !== "jh") { const k = d.budget.unite === "eur" ? m / 1000 : m; C.push({ lib: k < 50 ? "moins de 50 k€" : "50 k€ ou plus", petit: k < 50 }); }
    if (d.equipe) C.push({ lib: d.equipe === "petite" ? "5 personnes ou moins" : "plus de 5 personnes", petit: d.equipe === "petite" });
    if (d.metiers) C.push({ lib: d.metiers === "un" ? "un seul métier" : "plusieurs métiers", petit: d.metiers === "un" });
    const n = C.filter(c => c.petit).length;
    return { C, taille: !C.length ? "" : n > C.length / 2 ? "petit" : "grand" };
  }
  const tailleRetenue = d => d.tailleChoisie ? d.taille : (suggestionTaille(d).taille || d.taille || "grand");

  // formulaire commun à l'assistant de création et à la fenêtre « Compléter le profil »
  function formProfil(d) {
    d.taille = tailleRetenue(d);
    const sg = suggestionTaille(d);
    const seg = (k, L) => `<div class="seg2 pr-seg">${L.map(([v, l]) => `<button class="${(d[k] || "") === v ? "on" : ""}" data-prf="${k}" data-v="${v}">${l}</button>`).join("")}</div>`;
    const carte = (k, v, X) => `<button class="pr-carte ${d[k] === v ? "on" : ""}" data-prf="${k}" data-v="${v}"><b>${X.emoji} ${X.nom}</b><span>${X.desc}</span></button>`;
    return `<div class="field"><label>Méthode envisagée</label>${seg("methode", [...Object.entries(METHODES).map(([k, M]) => [k, `${M.emoji} ${M.nom}`]), ["", "Je ne sais pas encore"]])}</div>
      <div class="field"><label>Approche</label><div class="pr-cartes">${Object.entries(APPROCHES).map(([v, X]) => carte("approche", v, X)).join("")}</div>
        ${d.approche === "make" ? `<label class="type-row"><input type="checkbox" data-prf-presta ${d.presta ? "checked" : ""}><span>🤝 Réalisé par un prestataire<div class="muted" style="font-size:.78rem">Ajoute l'étape « Consultation & contractualisation » : cahier des charges, choix du prestataire, contrat.</div></span></label>` : ""}</div>
      <div class="field"><label>Taille</label>
        <div class="two"><div><div class="muted" style="font-size:.8rem;margin-bottom:4px">Équipe projet</div>${seg("equipe", [["petite", "5 personnes ou moins"], ["grande", "Plus de 5"]])}</div>
          <div><div class="muted" style="font-size:.8rem;margin-bottom:4px">Métiers concernés</div>${seg("metiers", [["un", "Un seul"], ["plusieurs", "Plusieurs"]])}</div></div>
        ${sg.taille ? `<div class="pr-sugg">💡 Suggestion : <b>${TAILLES[sg.taille].emoji} ${TAILLES[sg.taille].nom}</b> <span class="muted">(${sg.C.map(c => `${c.petit ? "✓" : "✗"} ${c.lib}`).join(" · ")})</span></div>` : `<div class="pr-sugg muted">💡 Indique les dates, le budget ou l'équipe pour obtenir une suggestion.</div>`}
        <div class="pr-cartes deux">${Object.entries(TAILLES).map(([v, X]) => carte("taille", v, X)).join("")}</div></div>`;
  }
  function brancherFormProfil(m, d, redraw) {
    $$("[data-prf]", m).forEach(b => b.onclick = () => { const k = b.dataset.prf; d[k] = b.dataset.v; if (k === "taille") d.tailleChoisie = true; if (k === "approche" && b.dataset.v !== "make") d.presta = false; redraw(); });
    const c = $("[data-prf-presta]", m); if (c) c.onchange = () => { d.presta = c.checked; redraw(); };
  }

  // ─── Ce que le profil change : étapes, pages, gouvernance, flash, Go / No-Go. Rien n'est supprimé.
  function etapesCible(p) {
    const L = estPetit(p) ? ETAPES_PETIT.slice() : ETAPES.filter(e => e.defaut).map(e => e.id);
    if (avecContrat(p)) L.push("contrat");
    if (!estPetit(p) && approcheDe(p)) L.push("conception");
    return ETAPES.map(e => e.id).filter(id => L.includes(id));
  }
  const libMasquable = id => MASQUABLES.find(x => x[0] === id)?.[1] || id;
  // tailleChangee : on ne repropose « toutes les pages d'un grand projet » que si la taille vient de changer (ou à la demande)
  function adaptationsProfil(p, { creation = false, tailleChangee = true } = {}) {
    const X = []; const E = etapesDe(p); const petit = estPetit(p); p.options = p.options || {};
    const cible = etapesCible(p);
    // un grand projet garde les étapes choisies en plus ; seule l'étape propre aux petits projets est retirée
    const plus = cible.filter(id => !E.actives.includes(id)), moins = E.actives.filter(id => petit ? !cible.includes(id) : ETAPE[id]?.petit);
    if (plus.length || moins.length) X.push({ id: "etapes", lib: "🧭 Étapes du projet", det: [plus.length && `ajouter ${plus.map(id => ETAPE[id].court).join(", ")}`, moins.length && `retirer ${moins.map(id => ETAPE[id].court).join(", ")}`].filter(Boolean).join(" · ") + (creation ? "" : " (les dates saisies sont gardées)"), faire: () => { E.actives = cible.slice(); } });
    const aMasquer = petit ? MASQUABLES.map(x => x[0]).filter(id => !masque(p, id)) : [];
    if (aMasquer.length) X.push({ id: "masquer", lib: "🙈 Des onglets plus légers", det: `masquer ${aMasquer.map(libMasquable).join(", ")}${opt(p, "charge") ? " et le suivi de la charge" : ""} : réactivables dans la fiche, rien n'est effacé`, faire: () => { p.masques = [...new Set([...(p.masques || []), ...aMasquer])]; p.options.charge = false; } });
    if (!petit && !creation && tailleChangee && ((p.masques || []).length || !opt(p, "budget") || !opt(p, "charge"))) X.push({ id: "montrer", lib: "👀 Toutes les pages d'un grand projet", det: [(p.masques || []).length && `réafficher ${(p.masques || []).map(libMasquable).join(", ")}`, !opt(p, "budget") && "activer le budget", !opt(p, "charge") && "activer le suivi de la charge"].filter(Boolean).join(" · "), faire: () => { p.masques = []; p.options.budget = true; p.options.charge = true; } });
    if (petit && !creation && estBuy(p) && !opt(p, "budget")) X.push({ id: "budget", lib: "💶 Suivre le budget", det: "licences, intégrateur, coûts de run et rappel avant le renouvellement des contrats", faire: () => { p.options.budget = true; } });
    const pl = p.planning?.methode ? p.planning : null;
    if (pl) {
      const c = typesComplets(pl).copil;
      if (petit && (c.libelle !== GOUV_PETIT.libelle || c.regle !== "mensuel")) X.push({ id: "gouv", lib: "🏛️ Une gouvernance légère", det: "un point sponsor de 30 min par mois à la place du copil (le calendrier des réunions est recalculé)", faire: () => { Object.assign(c, GOUV_PETIT, { actif: true, depuis: today() }); genererPlanning(p, pl); } });
      if (!petit && c.libelle) X.push({ id: "gouv", lib: "🏛️ La gouvernance complète", det: "le point sponsor mensuel redevient un copil de 1 h 30", faire: () => { delete c.libelle; delete c.duree; c.depuis = today(); genererPlanning(p, pl); } });
    }
    const fq = petit ? 2 : 1;
    if ((p.flashFreq || 1) !== fq) X.push({ id: "flash", lib: "📰 Flash report", det: petit ? "toutes les 2 semaines au lieu de chaque semaine" : "chaque semaine", faire: () => { p.flashFreq = fq; } });
    if (p.gonogo) {
      const g = p.gonogo; const voulus = criteresGNG(p); const evalues = g.criteres.some(c => c.statut);
      const standard = new Set(CRITERES_GNG.map(x => x[1]));
      const manquants = voulus.filter(([, lib]) => !g.criteres.some(c => c.libelle === lib));
      const enTrop = g.criteres.filter(c => standard.has(c.libelle) && !voulus.some(([, lib]) => lib === c.libelle));
      if (!evalues && (manquants.length || enTrop.length)) X.push({ id: "gng", lib: "🚦 Critères du Go / No-Go", det: `reprendre la liste adaptée à ce profil (${voulus.length} critères ; vos critères personnels sont gardés)`, faire: () => { g.criteres = [...voulus.map(critGNG), ...g.criteres.filter(c => !standard.has(c.libelle))]; } });
      else if (evalues && manquants.length) X.push({ id: "gng", lib: "🚦 Critères du Go / No-Go", det: `ajouter ${manquants.length} critère(s) : ${manquants.slice(0, 2).map(x => x[1]).join(" ; ")}${manquants.length > 2 ? "…" : ""} (les critères déjà évalués sont gardés)`, faire: () => { g.criteres.push(...manquants.map(critGNG)); } });
    }
    return X;
  }
  function proposerAdaptations(p, opts = {}) {
    const X = adaptationsProfil(p, opts);
    if (!X.length) { render(); toast("🧬 Profil enregistré"); return; }
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🧬 Adapter le projet à son profil</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div>
        <div class="row" style="gap:6px;margin-top:8px">${badgesProfil(p)}</div></div>
      <div class="modal-body"><p style="margin-top:0">Voici ce que je te propose de changer pour que le process colle au profil. Décoche ce que tu préfères garder tel quel.</p>
        ${X.map(x => `<label class="type-row pr-adapt"><input type="checkbox" data-adapt="${x.id}" checked><span><b>${x.lib}</b><div class="muted" style="font-size:.84rem">${esc(x.det)}</div></span></label>`).join("")}
        <div class="aide">Aucune donnée n'est supprimée : une page masquée garde son contenu, une étape retirée garde ses dates.</div></div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" id="adNon">Ne rien changer</button><button class="btn" id="adOk">Appliquer</button></div></div>`);
    $("#adNon").onclick = () => { closeModal(); render(); };
    $("#adOk").onclick = () => { X.filter(x => $(`#modal [data-adapt="${x.id}"]`)?.checked).forEach(x => x.faire()); save(); closeModal(); render(); toast("🧬 Projet adapté à son profil"); };
  }
  // à la création : on applique sans demander (rien à préserver)
  function appliquerProfilCreation(p) { adaptationsProfil(p, { creation: true }).forEach(x => x.faire()); }

  function ouvrirProfil(p) {
    const P = profilDe(p);
    const d = { taille: P.taille || "grand", approche: P.approche || "", presta: !!P.presta, methode: P.methode || p.planning?.methode || "", equipe: P.equipe || "", metiers: P.metiers || "", dateDebut: p.dateDebut, dateFin: p.dateFin, budget: opt(p, "budget") ? p.budget : null, tailleChoisie: !P.aCompleter };
    const draw = () => {
      openModal(`
        <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🧬 Profil du projet</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">${formProfil(d)}</div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="prOk">Enregistrer →</button></div></div>`);
      brancherFormProfil($("#modal"), d, draw);
      $("#prOk").onclick = () => {
        const avant = P.taille;
        Object.assign(P, { taille: tailleRetenue(d), approche: d.approche, presta: d.approche === "make" && d.presta, methode: d.methode, equipe: d.equipe, metiers: d.metiers, aCompleter: false });
        save(); closeModal(); proposerAdaptations(p, { tailleChangee: P.taille !== avant });
      };
    };
    draw();
  }

  // ─── Interlocuteurs attendus selon l'approche
  const ATTENDUS = {
    make: [["Architecte", /architecte/i], ["Développeur(s)", /développeur|\bMOE\b|équipe projet/i]],
    buy: [["Éditeur ou intégrateur", /éditeur|intégrateur|fournisseur|prestataire/i], ["Acheteur", /achet|achat/i], ["Juriste", /juris|juridique/i]],
  };
  function interlocAttendus(p) {
    const L = [...(estMake(p) ? ATTENDUS.make : []), ...(estBuy(p) ? ATTENDUS.buy : [])];
    if (approcheDe(p) === "make" && profilDe(p).presta) L.push(["Prestataire", /fournisseur|prestataire/i]);
    return L.map(([lib, re]) => ({ lib, ok: p.interlocuteurs.some(i => re.test(i.role || "") || re.test(personne(i.personneId)?.fonction || "")) }));
  }

  // ─── Fiche d'identité : bandeau des anciens projets, bloc « Profil du projet »
  function bandeauProfil(p) {
    if (!profilDe(p).aCompleter || ui.prPlusTard?.[p.id]) return "";
    return `<div class="pr-bandeau"><span class="pr-bandeau-ic">🧬</span><div style="flex:1;min-width:0"><b>Nouveau : le profil du projet</b>
      <div class="muted" style="font-size:.85rem">Petit ou grand projet, make ou buy : le process s'adapte (étapes, gouvernance, livrables, Go / No-Go, risques suggérés). En attendant, ce projet est traité comme un grand projet.</div></div>
      <button class="btn small" data-act="prf-completer">Compléter le profil</button><button class="btn ghost small" data-act="prf-plustard">Plus tard</button></div>`;
  }
  function blocProfilFiche(p) {
    const P = profilDe(p);
    const sg = suggestionTaille({ dateDebut: p.dateDebut, dateFin: p.dateFin, budget: opt(p, "budget") ? p.budget : null, equipe: P.equipe, metiers: P.metiers });
    const seg = (k, L) => `<div class="seg2 pr-seg">${L.map(([v, l]) => `<button class="${(P[k] || "") === v ? "on" : ""}" data-act="prf-set" data-k="${k}" data-id="${v}">${l}</button>`).join("")}</div>`;
    const att = interlocAttendus(p);
    return `<section class="panel">
      <h3>🧬 Profil du projet</h3>
      <div class="field"><label>Taille</label>${seg("taille", Object.entries(TAILLES).map(([k, X]) => [k, `${X.emoji} ${X.court}`]))}
        ${sg.taille && sg.taille !== P.taille ? `<div class="aide">💡 D'après les repères (${sg.C.map(c => c.lib).join(", ")}), ce projet ressemble plutôt à un <b>${TAILLES[sg.taille].nom.toLowerCase()}</b>.</div>` : ""}</div>
      <div class="field"><label>Approche</label>${seg("approche", [...Object.entries(APPROCHES).map(([k, X]) => [k, `${X.emoji} ${X.nom}`]), ["", "Non précisée"]])}
        ${P.approche === "make" ? `<label class="type-row"><input type="checkbox" data-act="prf-presta" ${P.presta ? "checked" : ""}><span>🤝 Réalisé par un prestataire</span></label>` : ""}</div>
      <div class="two"><div class="field"><label>Équipe projet</label>${seg("equipe", [["petite", "≤ 5"], ["grande", "> 5"]])}</div><div class="field"><label>Métiers concernés</label>${seg("metiers", [["un", "Un seul"], ["plusieurs", "Plusieurs"]])}</div></div>
      ${att.length ? `<div class="field"><label>Interlocuteurs attendus</label><div class="pr-att">${att.map(a => `<span class="${a.ok ? "ok" : ""}" title="${a.ok ? "Présent parmi les interlocuteurs" : "À ajouter aux interlocuteurs"}">${a.ok ? "✓" : "○"} ${esc(a.lib)}</span>`).join("")}</div></div>` : ""}
      <div class="field"><label>Pages affichées</label>
        <label class="type-row"><input type="checkbox" data-act="set-opt" data-id="budget" ${opt(p, "budget") ? "checked" : ""}><span>💶 Budget</span></label>
        <label class="type-row"><input type="checkbox" data-act="set-opt" data-id="charge" ${opt(p, "charge") ? "checked" : ""}><span>📊 Charge des parties prenantes</span></label>
        ${MASQUABLES.map(([id, lib]) => `<label class="type-row"><input type="checkbox" data-act="prf-masque" data-id="${id}" ${masque(p, id) ? "" : "checked"}><span>${lib}</span></label>`).join("")}
        <div class="aide">Masquer une page ne supprime rien.${estBuy(p) && !opt(p, "budget") ? " 💡 En buy, le budget suit aussi les licences et rappelle les renouvellements de contrat." : ""}</div></div>
      <span class="link" data-act="prf-adapter" style="font-size:.85rem">🧬 Revoir les adaptations proposées pour ce profil</span>
    </section>`;
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act^='prf-']"); if (!el) return;
    const p = proj(); if (!p) return; const P = profilDe(p); const { act, id, k } = el.dataset;
    if (act === "prf-completer") ouvrirProfil(p);
    else if (act === "prf-plustard") { ui.prPlusTard = { ...(ui.prPlusTard || {}), [p.id]: true }; render(); }
    else if (act === "prf-adapter") proposerAdaptations(p);
    else if (act === "prf-set") {
      if ((P[k] || "") === id) return;
      P[k] = id; if (k === "approche" && id !== "make") P.presta = false;
      if (k === "taille" || k === "approche") { P.aCompleter = false; save(); proposerAdaptations(p, { tailleChangee: k === "taille" }); } else { save(); render(); }
    }
  });
  document.addEventListener("change", e => {
    const el = e.target; if (!el.dataset?.act?.startsWith("prf-")) return;
    const p = proj(); if (!p) return;
    if (el.dataset.act === "prf-presta") { profilDe(p).presta = el.checked; profilDe(p).aCompleter = false; save(); proposerAdaptations(p, { tailleChangee: false }); }
    else if (el.dataset.act === "prf-masque") { const id = el.dataset.id; p.masques = el.checked ? (p.masques || []).filter(x => x !== id) : [...new Set([...(p.masques || []), id])]; save(); render(); toast(el.checked ? "Page affichée" : "Page masquée (les données sont conservées)"); }
  });

  // ─── Go / No-Go selon le profil
  // 4e élément de CRITERES_GNG : « p » = gardé pour un petit projet ; « make » / « buy » = selon l'approche ; « nobuy » = pas pour du buy pur
  function criteresGNG(p) {
    const petit = estPetit(p), a = approcheDe(p);
    return CRITERES_GNG.filter(([, , , t = ""]) => {
      const T = t.split(" ");
      if (petit && !T.includes("p")) return false;
      if (T.includes("make") && !estMake(p)) return false;
      if (T.includes("buy") && !estBuy(p)) return false;
      if (T.includes("nobuy") && a === "buy") return false;
      return true;
    });
  }
  function critGNG([cat, libelle, bloquant]) { return { id: uid(), cat, libelle, bloquant, statut: "", commentaire: "" }; }

  // ─── Coach : 3 ou 4 pas par étape pour un petit projet, pas propres au make ou au buy
  const COACH_PETIT = { cadrage: ["objectifs", "perimetre", "risques", "note"], contrat: ["cahier", "grille", "choix", "contrat"], conception: ["specs", "valide", "backlog"], realisation: ["risques", "actions", "flash", "demo"], recette: ["plan", "pv", "verdict"], deploiement: ["mep", "doc", "annonce"], cloture: ["retex", "bilan", "actions", "merci"] };
  function coachPas(p, e) {
    const C = COACH[e.id]; if (!C) return [];
    let L = C.pas.filter(x => !x[4] || (x[4] === "make" ? estMake(p) : x[4] === "buy" ? estBuy(p) : true));
    if (estPetit(p) && COACH_PETIT[e.id]) L = COACH_PETIT[e.id].map(k => L.find(x => x[0] === k)).filter(Boolean).map(x => x[0] === "flash" ? [x[0], x[1].replace("chaque semaine", "toutes les 2 semaines"), ...x.slice(2)] : x);
    return L;
  }

  // ─── Templates : versions courtes pour un petit projet, livrables make / buy
  function tplEtape(p, e) {
    let L = e.tpl.slice();
    if (estPetit(p)) L = L.map(id => ({ cadrage: "cadrage-court", "pv-recette": "pv-simple", cloture: "bilan-court" }[id] || id)).filter(id => id !== "raci");
    if (e.id === "contrat") L = estBuy(p) ? ["cdc", "offres", "nda", "sla"] : ["cdc", "offres", "nda"];
    if (e.id === "conception" && estMake(p)) L.push("archi");
    if (["deploiement", "recettemep"].includes(e.id) && estMake(p)) L.push("exploit");
    return [...new Set(L)];
  }

  // ─── Risques typiques selon l'approche (catalogue)
  const RISQUES_APPROCHE = {
    make: ["Accumulation de dette technique", "Compétences rares sur la technologie retenue", "Performances insuffisantes", "Cyberattaque / intrusion", "Exigences non fonctionnelles oubliées", "Documentation absente ou obsolète"],
    buy: ["Dépendance forte à un éditeur (vendor lock-in)", "Réversibilité non prévue", "Hébergement des données hors UE (SaaS)", "Roadmap de l'éditeur divergente", "Coûts récurrents des licences sous-estimés", "Paramétrage poussé vers le spécifique", "Défaillance d'un fournisseur"],
  };
  function blocRisquesApproche(p) {
    const a = approcheDe(p); if (!a) return "";
    const titres = [...(estMake(p) ? RISQUES_APPROCHE.make : []), ...(estBuy(p) ? RISQUES_APPROCHE.buy : [])];
    const deja = new Set(p.risques.map(r => r.refId));
    const L = titres.map(t => window.CATALOGUE.find(r => r.titre === t)).filter(r => r && !deja.has(r.id));
    if (!L.length) return "";
    const A = APPROCHES[a];
    if (!ui.raOuvert) return `<div class="rr-bloc rr-ferme" data-act="ra-ouvrir"><b>${A.emoji} ${L.length} risque${L.length > 1 ? "s" : ""} typique${L.length > 1 ? "s" : ""} d'un projet ${A.nom}</b><span class="spacer"></span><span class="link">Voir →</span></div>`;
    return `<div class="rr-bloc">
      <div class="row" style="margin-bottom:6px"><b>${A.emoji} Risques typiques d'un projet ${A.nom}</b><span class="pill soft">${L.length}</span><span class="spacer"></span><span class="link" data-act="ra-ouvrir">Réduire</span></div>
      ${L.map(r => `<div class="rr-item"><span title="${esc(CAT[r.cat].nom)}">${CAT[r.cat].emoji}</span><div style="flex:1;min-width:0"><b>${esc(r.titre)}</b><div class="muted" style="font-size:.8rem">${esc(r.description)}</div></div>
        <button class="btn small" data-act="ra-ajout" data-id="${r.id}">＋ Ajouter</button></div>`).join("")}
    </div>`;
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act='ra-ouvrir'], [data-act='ra-ajout']"); if (!el) return;
    if (el.dataset.act === "ra-ouvrir") ui.raOuvert = !ui.raOuvert; else ajouterDepuisRef(el.dataset.id);
    render();
  });

  // ═══════════════ Contrats et licences à renouveler (onglet Budget)
  const PREAVIS_DEF = 30;
  const TYPES_RENOUV = { licence: ["💿", "Licence / abonnement"], contrat: ["📜", "Contrat (maintenance, support, prestation)"], autre: ["📦", "Autre"] };
  function renouvDe(p) { p.renouvellements = p.renouvellements || []; return p.renouvellements; }
  function etatRenouv(x, t = today()) {
    if (x.arrete) return { k: "arrete", lib: "Non renouvelé", cls: "soft" };
    if (!x.echeance) return { k: "sans", lib: "Échéance à saisir", cls: "soft" };
    const j = diffJ(t, x.echeance);
    if (j < 0) return { k: "echu", lib: `Échu depuis ${-j} j`, cls: "danger", j };
    if (j <= (x.preavis === "" || x.preavis == null ? PREAVIS_DEF : num(x.preavis))) return { k: "bientot", lib: `Échéance dans ${j} j`, cls: "warn", j };
    return { k: "ok", lib: "À jour", cls: "ok", j };
  }
  const renouvAFaire = p => renouvDe(p).filter(x => ["echu", "bientot"].includes(etatRenouv(x).k));
  function blocRenouvellements(p) {
    const L = renouvDe(p).slice().sort((a, b) => (a.echeance || "9").localeCompare(b.echeance || "9"));
    return `<section class="panel" style="margin-bottom:16px" data-pli="bu-renouv" ${L.length || estBuy(p) ? "data-pli-ouvert" : ""}>
      <div class="row" style="margin-bottom:6px"><h3 style="margin:0">🔁 Contrats et licences à renouveler</h3><span class="spacer"></span><button class="btn small ghost" data-act="rn-ajout">＋ Contrat ou licence</button></div>
      <p class="aide-i muted" style="font-size:.85rem;margin:0 0 8px">Un rappel apparaît dans « À faire aujourd'hui » un mois avant l'échéance (délai réglable) : le temps de décider s'il faut renouveler, renégocier ou arrêter.</p>
      ${L.length ? `<div class="rn-liste">${L.map(x => { const e = etatRenouv(x); const T = TYPES_RENOUV[x.type] || TYPES_RENOUV.autre; return `<div class="rn-ligne clic" data-act="rn-ouvrir" data-id="${x.id}"><span class="rn-ic">${T[0]}</span>
        <div style="flex:1;min-width:0"><b>${esc(x.libelle)}</b><div class="muted" style="font-size:.8rem">${[x.fournisseur && esc(x.fournisseur), x.echeance && `échéance le ${fmtDate(x.echeance)}`, `rappel ${x.preavis === "" || x.preavis == null ? PREAVIS_DEF : num(x.preavis)} j avant`, x.montant && `${esc(x.montant)} ${UNITES[budgetDe(p).unite] || ""} par an`].filter(Boolean).join(" · ")}</div></div>
        <span class="pill ${e.cls}">${e.lib}</span>${["echu", "bientot"].includes(e.k) ? `<button class="btn small" data-act="rn-renouvele" data-id="${x.id}">✅ Renouvelé</button>` : ""}</div>`; }).join("")}</div>`
        : `<p class="muted" style="margin:0">Aucun contrat ni licence suivi.${estBuy(p) ? " En buy, pense aux licences ou à l'abonnement, au contrat de maintenance et au contrat de l'intégrateur." : ""}</p>`}
    </section>`;
  }
  function ouvrirRenouv(p, id) {
    const x = id ? renouvDe(p).find(y => y.id === id) : null; if (id && !x) return;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🔁 ${x ? "Contrat ou licence" : "Nouveau contrat ou licence"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="two"><div class="field"><label>Libellé *</label><input type="text" id="rnLib" value="${esc(x?.libelle || "")}" placeholder="Ex : Abonnement SaaS, contrat de maintenance…"></div>
          <div class="field"><label>Type</label><select id="rnType">${Object.entries(TYPES_RENOUV).map(([k, [e, l]]) => `<option value="${k}" ${(x?.type || (estBuy(p) ? "licence" : "contrat")) === k ? "selected" : ""}>${e} ${l}</option>`).join("")}</select></div></div>
        <div class="two"><div class="field"><label>Fournisseur</label><input type="text" id="rnFour" value="${esc(x?.fournisseur || "")}" placeholder="Éditeur, intégrateur…"></div>
          <div class="field"><label>Montant annuel (${UNITES[budgetDe(p).unite] || "k€"})</label><input type="text" id="rnMont" value="${esc(x?.montant || "")}" inputmode="decimal"></div></div>
        <div class="two"><div class="field"><label>Échéance *</label><input type="date" id="rnEch" value="${esc(x?.echeance || "")}"></div>
          <div class="field"><label>Rappel (jours avant l'échéance)</label><input type="number" min="0" id="rnPre" value="${esc(x?.preavis ?? PREAVIS_DEF)}"><div class="aide">Pense au préavis de résiliation du contrat : le rappel doit tomber avant.</div></div></div>
        <div class="field"><label>Notes</label><textarea id="rnNotes" placeholder="Conditions de renouvellement, préavis, contact…">${esc(x?.notes || "")}</textarea></div>
        ${x ? `<label class="type-row"><input type="checkbox" id="rnArr" ${x.arrete ? "checked" : ""}><span>⏹️ Ne pas renouveler (plus de rappel)</span></label>` : ""}
        ${x?.historique?.length ? `<div class="field"><label>Renouvellements</label>${x.historique.slice().reverse().map(h => `<div class="kv"><span>${fmtDate(h.le)} : ${fmtDate(h.ancienne)} → ${fmtDate(h.nouvelle)}</span><span class="muted">${esc(h.commentaire || "")}</span></div>`).join("")}</div>` : ""}
      </div>
      <div class="modal-foot">${x ? `<button class="btn danger" id="rnDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="rnOk">${x ? "Enregistrer" : "Ajouter"}</button></div></div>`);
    $("#rnOk").onclick = () => {
      const libelle = $("#rnLib").value.trim(); if (!libelle) { $("#rnLib").focus(); toast("✋ Donne un libellé"); return; }
      if (!$("#rnEch").value) { $("#rnEch").focus(); toast("✋ Indique l'échéance"); return; }
      const v = { libelle, type: $("#rnType").value, fournisseur: $("#rnFour").value.trim(), montant: $("#rnMont").value.trim(), echeance: $("#rnEch").value, preavis: $("#rnPre").value === "" ? PREAVIS_DEF : num($("#rnPre").value), notes: $("#rnNotes").value, arrete: !!$("#rnArr")?.checked };
      if (x) Object.assign(x, v); else renouvDe(p).push({ id: uid(), ...v, historique: [] });
      save(); closeModal(); render(); toast(x ? "✅ Enregistré" : "🔁 Ajouté : rappel avant l'échéance");
    };
    $("#rnDel")?.addEventListener("click", () => { if (!confirm(`Supprimer « ${x.libelle} » ?`)) return; p.renouvellements = renouvDe(p).filter(y => y !== x); save(); closeModal(); render(); toast("🗑️ Supprimé"); });
  }
  function ouvrirRenouvele(p, id) {
    const x = renouvDe(p).find(y => y.id === id); if (!x) return;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">✅ Renouvelé : ${esc(x.libelle)}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="two"><div class="field"><label>Nouvelle échéance</label><input type="date" id="rvEch" value="${esc(addMois(x.echeance || today(), 12))}"></div>
          <div class="field"><label>Montant annuel (${UNITES[budgetDe(p).unite] || "k€"})</label><input type="text" id="rvMont" value="${esc(x.montant || "")}" inputmode="decimal"></div></div>
        <div class="field"><label>Commentaire</label><input type="text" id="rvCom" placeholder="Ex : renégocié -10 %, passage à 50 utilisateurs…"></div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="rvOk">Enregistrer</button></div></div>`);
    $("#rvOk").onclick = () => {
      const n = $("#rvEch").value; if (!n) { toast("✋ Indique la nouvelle échéance"); return; }
      x.historique = x.historique || []; x.historique.push({ le: today(), ancienne: x.echeance, nouvelle: n, commentaire: $("#rvCom").value.trim() });
      x.echeance = n; x.montant = $("#rvMont").value.trim(); x.arrete = false;
      save(); closeModal(); render(); toast(`🔁 Prochaine échéance : ${fmtDate(n)}`);
    };
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act^='rn-']"); if (!el) return;
    const p = proj(); if (!p) return; e.stopPropagation();
    if (el.dataset.act === "rn-ajout") ouvrirRenouv(p);
    else if (el.dataset.act === "rn-ouvrir") ouvrirRenouv(p, el.dataset.id);
    else if (el.dataset.act === "rn-renouvele") ouvrirRenouvele(p, el.dataset.id);
  });

  // ═══════════════ Grille de choix de la solution (buy, mixte, ou make par un prestataire)
  const CRITERES_CHOIX = [["Couverture fonctionnelle", 30], ["Adéquation technique (intégration, sécurité)", 20], ["Coût total sur 3 ans", 25], ["Solidité de l'éditeur ou du prestataire", 15], ["Réversibilité", 10]];
  function choixDe(p) {
    if (!p.choix) p.choix = { criteres: CRITERES_CHOIX.map(([nom, poids]) => ({ id: uid(), nom, poids })), solutions: [], retenue: "", decisionId: "" };
    return p.choix;
  }
  const noteVide = v => v === undefined || v === null || v === "";
  function scoresChoix(p) {
    const C = choixDe(p); const tot = C.criteres.reduce((n, c) => n + num(c.poids), 0);
    const L = C.solutions.map(s => {
      const nb = C.criteres.filter(c => !noteVide(s.notes?.[c.id])).length;
      const score = tot ? C.criteres.reduce((n, c) => n + num(c.poids) * num(s.notes?.[c.id]) / 5, 0) / tot * 100 : 0;
      return { s, score, nb, complet: nb === C.criteres.length };
    });
    const tri = L.slice().sort((a, b) => b.score - a.score); tri.forEach((x, i) => { x.rang = i + 1; });
    return { L, tri, tot };
  }
  const medaille = r => ["🥇", "🥈", "🥉"][r - 1] || `${r}e`;
  function grilleChoix(p, lecture) {
    const C = choixDe(p); const { L, tot } = scoresChoix(p); const ret = C.retenue;
    const cl = s => s.id === ret ? "gc-ret" : "";
    return `<div class="gc-wrap"><table class="gc-table">
      <thead><tr><th>Critère</th><th class="gc-poids">Poids</th>${L.map(x => `<th class="${cl(x.s)}">${lecture ? esc(x.s.nom || "Solution") : `<div class="row" style="flex-wrap:nowrap;gap:4px"><input class="inp" data-gc-sol="${x.s.id}" data-gcf="nom" value="${esc(x.s.nom)}" placeholder="Solution"><button class="x-btn" data-act="gc-suppr-sol" data-id="${x.s.id}" title="Retirer cette solution">✕</button></div>`}</th>`).join("")}</tr></thead>
      <tbody>${C.criteres.map(c => `<tr><td>${lecture ? esc(c.nom) : `<div class="row" style="flex-wrap:nowrap;gap:4px"><input class="inp" data-gc-crit="${c.id}" data-gcf="nom" value="${esc(c.nom)}"><button class="x-btn" data-act="gc-suppr-crit" data-id="${c.id}" title="Retirer ce critère">✕</button></div>`}</td>
        <td class="gc-poids">${lecture ? `${num(c.poids)} %` : `<input class="inp num" data-gc-crit="${c.id}" data-gcf="poids" value="${esc(c.poids)}" inputmode="decimal">`}</td>
        ${L.map(x => { const v = x.s.notes?.[c.id]; return `<td class="${cl(x.s)}">${lecture ? (noteVide(v) ? "–" : `<span class="gc-n n${v}">${v}</span>`) : `<select class="inp gc-note n${noteVide(v) ? "" : v}" data-gc-note="${x.s.id}" data-c="${c.id}"><option value="">–</option>${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${!noteVide(v) && +v === n ? "selected" : ""}>${n}</option>`).join("")}</select>`}</td>`; }).join("")}</tr>`).join("")}</tbody>
      <tfoot><tr><td><b>Score pondéré</b>${Math.round(tot) !== 100 ? `<div class="txt-danger" style="font-size:.75rem;font-weight:400">poids total : ${Math.round(tot)} % (100 % conseillé)</div>` : ""}</td><td></td>
        ${L.map(x => `<td class="${cl(x.s)}"><b class="gc-score">${Math.round(x.score)}</b><span class="muted"> / 100</span><div class="gc-rang">${medaille(x.rang)}${x.s.id === ret ? " ✅ retenue" : ""}</div>${!x.complet ? `<div class="muted" style="font-size:.72rem">${x.nb} / ${C.criteres.length} notés</div>` : ""}</td>`).join("")}</tr></tfoot>
    </table></div>`;
  }
  function vueChoix(p) {
    const C = choixDe(p); const ret = C.solutions.find(s => s.id === C.retenue); const dec = p.decisions.find(d => d.id === C.decisionId);
    return `<div class="toolbar"><h2 style="margin:0">🧮 Choix de la solution</h2><span class="muted">grille pondérée, notes de 0 à 5</span><span class="spacer"></span>
        <button class="btn ghost small" data-act="gc-crit">＋ Critère</button><button class="btn ghost small" data-act="gc-sol">＋ Solution</button>
        ${C.solutions.length ? `<button class="btn small" data-act="gc-acter">⚖️ Acter le choix</button>` : ""}</div>
      ${ret ? `<div class="gc-acte">✅ Solution retenue : <b>${esc(ret.nom)}</b>${dec ? ` · décision du ${fmtDate(dec.date)} · <span class="link" data-act="gc-decision">voir la décision →</span>` : ""}</div>` : ""}
      <p class="aide-i muted" style="font-size:.86rem;margin-top:0">Note chaque solution (produit d'un éditeur, offre d'un prestataire) de 0 (pas du tout) à 5 (parfaitement) sur chaque critère. Le score tient compte des poids : la meilleure solution n'est pas forcément la moins chère.</p>
      ${C.solutions.length ? `<section class="panel" style="margin-bottom:16px">${grilleChoix(p, false)}</section>
        <section class="panel" data-pli="gc-comm" data-pli-ouvert><h3>📝 Points forts et points de vigilance</h3><div class="gc-comms">${C.solutions.map(s => `<div class="field"><label>${esc(s.nom || "Solution")}</label><textarea data-gc-sol="${s.id}" data-gcf="commentaire" placeholder="Points forts, points de vigilance, conditions négociées…">${esc(s.commentaire || "")}</textarea></div>`).join("")}</div></section>`
        : `<div class="empty"><span class="big">🧮</span>Ajoute les solutions à comparer (au moins deux), puis note-les sur les 5 critères proposés, modifiables.<div style="margin-top:12px"><button class="btn" data-act="gc-sol">＋ Solution</button></div></div>`}`;
  }
  function acterChoix(p) {
    const C = choixDe(p); const { tri } = scoresChoix(p); if (!tri.length) return;
    let sel = C.retenue || tri[0].s.id;
    const draw = () => {
      const x = tri.find(y => y.s.id === sel);
      openModal(`
        <div class="modal-head" style="--c:#7b5ea7"><div class="row"><h2 style="margin:0">⚖️ Acter le choix de la solution</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          <div class="field"><label>Solution retenue</label>${tri.map(y => `<label class="type-row"><input type="radio" name="gcSel" value="${y.s.id}" ${y.s.id === sel ? "checked" : ""}><span>${medaille(y.rang)} <b>${esc(y.s.nom || "Solution")}</b> <span class="muted">· ${Math.round(y.score)} / 100</span></span></label>`).join("")}</div>
          ${x.rang > 1 ? `<div class="alert">Ce n'est pas la solution la mieux notée : explique pourquoi dans la justification.</div>` : ""}
          <div class="field"><label>Justification</label><textarea id="gcJust" rows="4">${esc(`Grille de choix : ${tri.map(y => `${y.s.nom || "Solution"} ${Math.round(y.score)}/100`).join(", ")}.${x.s.commentaire ? `\n${x.s.commentaire}` : ""}`)}</textarea></div>
          <div class="field"><label>Décideur</label><input type="text" id="gcQui" list="dlPersonnes" value="${esc(nomRole(p, "Sponsor"))}"></div>
          <div class="aide">La décision est ajoutée au journal des décisions (statut « validée »).</div>
        </div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="gcOk">⚖️ Acter</button></div></div>`);
      $$("#modal [name=gcSel]").forEach(r => r.onchange = () => { sel = r.value; draw(); });
      $("#gcOk").onclick = () => {
        const s = C.solutions.find(y => y.id === sel);
        const v = { titre: `Choix de la solution : ${s.nom || "solution retenue"}`, statut: "validee", date: today(), decideur: $("#gcQui").value.trim(), description: $("#gcJust").value };
        let d = p.decisions.find(y => y.id === C.decisionId);
        if (d) Object.assign(d, v); else { d = { id: uid(), instance: "", impacts: [], risques: [], creeLe: today(), ...v }; p.decisions.push(d); }
        C.retenue = sel; C.decisionId = d.id; save(); closeModal(); render(); toast("⚖️ Choix acté dans le journal des décisions");
      };
    };
    draw();
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act^='gc-']"); if (!el) return;
    const p = proj(); if (!p) return; const C = choixDe(p); const id = el.dataset.id;
    switch (el.dataset.act) {
      case "gc-sol": C.solutions.push({ id: uid(), nom: `Solution ${String.fromCharCode(65 + C.solutions.length % 26)}`, notes: {}, commentaire: "" }); break;
      case "gc-crit": C.criteres.push({ id: uid(), nom: "Nouveau critère", poids: 0 }); break;
      case "gc-suppr-sol": { const s = C.solutions.find(x => x.id === id); if (!s || !confirm(`Retirer « ${s.nom} » de la grille ?`)) return; C.solutions = C.solutions.filter(x => x !== s); if (C.retenue === id) C.retenue = ""; break; }
      case "gc-suppr-crit": { const c = C.criteres.find(x => x.id === id); if (!c || !confirm(`Retirer le critère « ${c.nom} » ?`)) return; C.criteres = C.criteres.filter(x => x !== c); break; }
      case "gc-acter": acterChoix(p); return;
      case "gc-decision": ouvrirDecision(C.decisionId); return;
      default: return;
    }
    save(); render();
  });
  document.addEventListener("input", e => {
    const el = e.target; const p = proj(); if (!p || !(el.dataset?.gcSol || el.dataset?.gcCrit) || el.dataset.gcf === "poids") return;
    const C = choixDe(p);
    const o = el.dataset.gcSol ? C.solutions.find(x => x.id === el.dataset.gcSol) : C.criteres.find(x => x.id === el.dataset.gcCrit);
    if (o) { o[el.dataset.gcf] = el.value; save(); }
  });
  document.addEventListener("change", e => {
    const el = e.target; const p = proj(); if (!p) return;
    if (el.dataset?.gcNote) { const s = choixDe(p).solutions.find(x => x.id === el.dataset.gcNote); if (!s) return; s.notes = s.notes || {}; if (el.value === "") delete s.notes[el.dataset.c]; else s.notes[el.dataset.c] = +el.value; save(); render(); }
    else if (el.dataset?.gcCrit && el.dataset.gcf === "poids") { const c = choixDe(p).criteres.find(x => x.id === el.dataset.gcCrit); if (!c) return; c.poids = el.value === "" ? 0 : num(el.value); save(); render(); }
    else if (el.dataset?.gcSol && el.dataset.gcf === "nom") render();
  });

  // ─── Bilan de santé d'un petit projet : les contrôles essentiels 🔴 / 🟠, plus tous les conseils 🔵
  const SANTE_ESSENTIELS = new Set(["tolerance", "toleranceProche", "sponsor", "objectifs", "jalonDepasse", "gonogo", "risqueSansAction", "revue", "probleme", "retard", "decisionAttente", "crCopil", "pasDeCopil", "depassement", "livRetard", "etapeRetard", "benefDefinis", "renouvellement", "etapesPassees", "raciVide"]);
  const THEME_MODULE = { conduite: "conduite", backlog: "backlog" };
  function controleApplicable(p, k) {
    if (THEME_MODULE[k.theme] && !moduleActif(p, THEME_MODULE[k.theme])) return false;
    if (estPetit(p) && k.niv !== "b" && !SANTE_ESSENTIELS.has(k.id)) return false;
    return true;
  }
  // ─── Portefeuille : filtre par taille et par approche
  const filtrePf = p => (!ui.pfTaille || profilDe(p).taille === ui.pfTaille) && (!ui.pfAppr || approcheDe(p) === ui.pfAppr);
  function filtresPortefeuille() {
    if (S.projets.length < 2 || ["frise", "rapport"].includes(ui.pfVue)) return "";
    return `<select class="inp pf-filtre" data-pf-filtre="pfTaille" aria-label="Filtrer par taille"><option value="">${window.I18N?.t("portfolio.allSizes") || "Toutes tailles"}</option>${Object.entries(TAILLES).map(([k, X]) => `<option value="${k}" ${ui.pfTaille === k ? "selected" : ""}>${X.emoji} ${window.I18N?.t(`portfolio.size.${k}`) || (k === "petit" ? "Petits projets" : "Grands projets")}</option>`).join("")}</select>
      <select class="inp pf-filtre" data-pf-filtre="pfAppr" aria-label="Filtrer par approche"><option value="">Make et buy</option>${Object.entries(APPROCHES).map(([k, X]) => `<option value="${k}" ${ui.pfAppr === k ? "selected" : ""}>${X.emoji} ${X.nom}</option>`).join("")}</select>`;
  }
  document.addEventListener("change", e => { const k = e.target.dataset?.pfFiltre; if (!k) return; ui[k] = e.target.value; render(); });
