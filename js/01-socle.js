// Cockpit Projet · 01-socle.js : Constantes, étapes du projet, état, stockage (dossier, fichier, serveur local), projets, rendu global.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";


  const localeTag = () => window.I18N?.language === "en" ? "en-GB" : "fr-FR";
  const dayAbbr = () => window.I18N?.t("planning.dayAbbreviation") || "j";
  const severityCode = () => window.I18N?.language === "en" ? "S" : "G";

  // ═══════════════ Constantes
  const KEY = "radar-risques-v1";
  const CATS = window.CATEGORIES;
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const REF = Object.fromEntries(window.CATALOGUE.map(r => [r.id, r]));

  const PROBA = { 1: ["Faible", "🙂"], 2: ["Moyenne", "😐"], 3: ["Forte", "😬"] };
  const GRAV  = { 1: ["Mineure", "🩹"], 2: ["Significative", "⚠️"], 3: ["Majeure", "🔥"] };
  const STATUTS = [
    { id: "identifie",  nom: "Identifié",         emoji: "🔍", c: "#7c7fd6" },
    { id: "surveille",  nom: "Sous surveillance", emoji: "👀", c: "#5a9fc9" },
    { id: "traitement", nom: "En traitement",     emoji: "🛠️", c: "#d48a52" },
    { id: "survenu",    nom: "Survenu",           emoji: "💥", c: "#c9605a" },
    { id: "accepte",    nom: "Accepté",           emoji: "🤝", c: "#7b8494" },
    { id: "leve",       nom: "Levé",              emoji: "✅", c: "#5a9e72" },
  ];
  const STATUT = Object.fromEntries(STATUTS.map(s => [s.id, s]));
  const CLOS = new Set(["leve", "accepte", "survenu"]);
  // problème = risque avéré (statut « survenu »), ouvert tant qu'il n'est pas résolu
  const estProbleme = r => r.statut === "survenu";
  const problemesOuverts = p => p.risques.filter(r => estProbleme(r) && !r.resoluLe);

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Étapes du projet (cycle de vie) et navigation « timeline »
  // p.etapes = { mode: "timeline" | "libre", actives: [ids], dates: { id: { debut, fin } }, courante: id, terminees: { id: date } }
  // Les dates non saisies sont proposées à partir des phases du planning.
  // ═══════════════════════════════════════════════════════════════
  const ETP_OK = ["valide", "diffuse"];
  const livOk = (p, test) => (p.livrables || []).some(d => test(d) && ETP_OK.includes(d.statut));
  const livEnCours = (p, test) => (p.livrables || []).some(d => test(d) && d.statut !== "afaire");
  const aRole = (p, re) => p.interlocuteurs.some(i => re.test(i.role || ""));
  const jalonAtteint = (p, re) => { const J = (p.planning?.jalons || []).filter(j => re.test(j.nom)); return J.length ? J.some(j => j.atteint) : null; };
  const PG = (emoji, nom, module, sub = "") => ({ emoji, nom, module, sub });
  const ETAPES = [
    { id: "opportunite", nom: "Opportunité", court: "Opportunité", emoji: "💡", defaut: false, desc: "Idée ou demande initiale, décision d'étudier le sujet",
      pages: [PG("🪪", "Fiche d'identité", "identite", "fiche"), PG("📚", "Catalogue des risques", "risques", "catalogue"), PG("⚖️", "Décisions", "decisions", "decisions")], tpl: [],
      criteres: [["Enjeu renseigné", p => !!(p.enjeu || "").trim()], ["Sponsor identifié", p => aRole(p, /sponsor/i)], ["Décision d'étudier le projet", p => p.decisions.some(d => d.statut === "validee")]] },
    { id: "besoins", nom: "Recueil des besoins", court: "Besoins", emoji: "🗣️", defaut: true, desc: "Entretiens, expression de besoin",
      pages: [PG("🪪", "Fiche et interlocuteurs", "identite", "fiche"), PG("📝", "Réunions (entretiens)", "instances", "reunions"), PG("⚖️", "Décisions", "decisions", "decisions"), PG("🧩", "Templates", "livrables", "templates")], tpl: ["besoin", "entretien"],
      criteres: [["Au moins 3 interlocuteurs identifiés", p => p.interlocuteurs.length >= 3], ["Au moins un entretien utilisateur réalisé", p => p.planning ? (p.planning.reunions || []).some(r => r.type === "entretien" && !r.annulee && (r.cr || r.date < today())) : null], ["Expression de besoin validée", p => livOk(p, d => /besoin/i.test(d.titre))]] },
    { id: "cadrage", nom: "Cadrage", court: "Cadrage", emoji: "🧭", defaut: true, desc: "Note de cadrage, planning, organisation, risques",
      pages: [PG("🪪", "Fiche d'identité", "identite", "fiche"), PG("🧩", "Matrice RACI", "identite", "raci"), PG("🗓️", "Planification", "planif", "frise"), PG("🎯", "Registre des risques", "risques", "registre"), PG("🚀", "Kick-off", "instances", "kickoff"), PG("📝", "Réunions (cadrage)", "instances", "reunions"), PG("💶", "Budget", "budget"), PG("📚", "Livrables", "livrables", "liste")], tpl: ["cadrage", "raci"],
      criteres: [["Objectifs et périmètre renseignés", p => !!(lignes(p.objectifs).length && lignes(p.perimetreIn).length)], ["Planning généré", p => !!p.planning?.methode], ["Matrice RACI remplie", p => !!p.raci?.activites?.some(a => Object.keys(p.raci.cells[a.id] || {}).length)], ["Au moins 3 risques identifiés", p => p.risques.length >= 3], ["Réunion de lancement réalisée", p => p.planning ? (p.planning.reunions || []).some(r => r.type === "lancement" && !r.annulee && (r.cr?.diffuseLe || r.date < today() || (r.tenueLe && r.date <= today()))) : null], ["Note de cadrage validée", p => livOk(p, d => /cadrage/i.test(d.titre))], ["Bénéfices attendus définis", p => beneficesDe(p).lignes.length > 0], ["Budget initial saisi", p => totauxBudget(p).prevu > 0, p => !!p.options?.budget]] },
    { id: "contrat", nom: "Consultation & contractualisation", court: "Contractualisation", emoji: "🤝", defaut: false, desc: "Appel d'offres, choix du fournisseur ou du produit, négociation, contrat",
      pages: [PG("🧮", "Grille de choix de la solution", "decisions", "choix"), PG("📚", "Livrables (cahier des charges, contrat, NDA, SLA)", "livrables", "liste"), PG("⚖️", "Décisions", "decisions", "decisions"), PG("💶", "Budget", "budget"), PG("🎯", "Risques fournisseur", "risques", "registre"), PG("🪪", "Interlocuteurs", "identite", "fiche"), PG("📝", "Réunions (soutenances, négociation)", "instances", "reunions")], tpl: ["offres", "nda"],
      criteres: [["Fournisseur ajouté aux interlocuteurs", p => aRole(p, /fournisseur|prestataire|éditeur|intégrateur/i)], ["Choix du fournisseur acté (décision validée)", p => p.decisions.some(d => d.statut === "validee" && /fournisseur|prestataire|éditeur|outil|offre|contrat|solution/i.test(d.titre))], ["Accord de confidentialité signé", p => livOk(p, d => d.cat === "nda")], ["Contrat signé", p => livOk(p, d => d.cat === "contrat")], ["Grille de choix : au moins 2 solutions notées", p => (p.choix?.solutions || []).filter(x => Object.keys(x.notes || {}).length).length >= 2, p => choixVisible(p)], ["Contrat de service (SLA) signé", p => livOk(p, d => d.cat === "sla"), p => estBuy(p)]] },
    { id: "conception", nom: "Conception", court: "Conception", emoji: "📐", defaut: false, desc: "Spécifications, maquettes, user stories",
      pages: [PG("📚", "Livrables (spécifications)", "livrables", "liste"), PG("📈", "Backlog", "backlog"), PG("⚖️", "Décisions", "decisions", "decisions"), PG("📝", "Réunions", "instances", "reunions"), PG("🌱", "Conduite du changement", "conduite")], tpl: ["specs", "us"],
      criteres: [["Spécifications validées", p => livOk(p, d => d.cat === "specs")], ["Backlog importé", p => !!p.backlog?.imports?.length]] },
    { id: "realisation", nom: "Réalisation", court: "Réalisation", emoji: "🛠️", defaut: true, desc: "Développement ou paramétrage, suivi au quotidien",
      pages: [PG("🗓️", "Frise du planning", "planif", "frise"), PG("🏃", "Sprints", "planif", "sprints"), PG("📈", "Backlog", "backlog"), PG("🏛️", "Réunions & copils", "instances", "reunions"), PG("✅", "Actions", "decisions", "actions"), PG("🔄", "Demandes de changement", "decisions", "changements"), PG("🎯", "Risques", "risques", "registre"), PG("💶", "Budget", "budget"), PG("📰", "Flash report", "cockpit", "flash")], tpl: ["cr", "changement"],
      criteres: [["Fin de réalisation atteinte (jalon)", p => jalonAtteint(p, /réalisation|développement|construction/i)], ["Aucun élément bloqué dans le backlog", p => { const I = p.backlog?.imports?.slice(-1)[0]; return I ? !I.items.some(x => x.cat === "bloque") : null; }, p => moduleActif(p, "backlog")], ["Aucune action en retard", p => !p.actions.some(a => !a.fait && a.echeance && a.echeance < today())]] },
    { id: "recette", nom: "Recette", court: "Recette", emoji: "🧪", defaut: true, desc: "Tests par les utilisateurs, PV de recette, Go / No-Go",
      pages: [PG("🚦", "Go / No-Go", "planif", "gonogo"), PG("📚", "Livrables (plan, PV)", "livrables", "liste"), PG("🎯", "Risques", "risques", "registre"), PG("⚖️", "Décisions", "decisions", "decisions"), PG("📈", "Backlog (anomalies)", "backlog"), PG("🌱", "Conduite du changement", "conduite")], tpl: ["plan-recette", "pv-recette"],
      criteres: [["Plan de recette rédigé", p => livEnCours(p, d => /recette/i.test(d.titre) && /plan|cahier/i.test(d.titre))], ["PV de recette validé", p => livOk(p, d => /pv.*recette|recette.*pv/i.test(d.titre))], ["Go / No-Go prononcé", p => !!p.gonogo?.verdict]] },
    { id: "recettemep", nom: "Recette & mise en production", court: "Recette & MEP", emoji: "🧪", defaut: false, petit: true, desc: "Petit projet : tests par les utilisateurs, PV, Go / No-Go et mise en production",
      pages: [PG("🚦", "Go / No-Go", "planif", "gonogo"), PG("📚", "Livrables (PV, manuel)", "livrables", "liste"), PG("✅", "Actions", "decisions", "actions"), PG("🎯", "Risques", "risques", "registre"), PG("📈", "Backlog (anomalies)", "backlog"), PG("🎯", "Bénéfices", "identite", "benefices")], tpl: ["plan-recette", "pv-simple", "mep", "manuel"],
      criteres: [["PV de recette validé", p => livOk(p, d => /pv.*recette|recette.*pv/i.test(d.titre))], ["Go / No-Go prononcé", p => !!p.gonogo?.verdict], ["Mise en production réalisée (jalon atteint)", p => jalonAtteint(p, /production|mep|bascule/i)]] },
    { id: "deploiement", nom: "Déploiement", court: "Déploiement", emoji: "🚀", defaut: true, desc: "Mise en production, formation, communication",
      pages: [PG("🚦", "Go / No-Go", "planif", "gonogo"), PG("📚", "Livrables (manuel, tutos)", "livrables", "liste"), PG("📝", "Réunions", "instances", "reunions"), PG("✅", "Actions", "decisions", "actions"), PG("🌱", "Conduite du changement", "conduite"), PG("🎯", "Bénéfices", "identite", "benefices")], tpl: ["mep", "communication", "manuel", "howto"],
      criteres: [["Mise en production réalisée (jalon atteint)", p => jalonAtteint(p, /production|mep|bascule/i)], ["Documentation utilisateur diffusée", p => livOk(p, d => ["manuel", "tuto"].includes(d.cat))], ["Fiches How-to support prêtes", p => livEnCours(p, d => d.cat === "support")]] },
    { id: "accompagnement", nom: "Accompagnement", court: "Accompagnement", emoji: "🛟", defaut: false, desc: "Support renforcé après la mise en production (hypercare)",
      pages: [PG("✅", "Actions", "decisions", "actions"), PG("🎯", "Risques", "risques", "registre"), PG("📚", "Livrables (support)", "livrables", "liste"), PG("🌱", "Conduite du changement", "conduite"), PG("🎯", "Bénéfices", "identite", "benefices")], tpl: ["howto"],
      criteres: [["Fiches How-to support validées", p => livOk(p, d => d.cat === "support")], ["Aucun risque critique ouvert", p => !p.risques.some(r => !CLOS.has(r.statut) && crit(r) >= 9)]] },
    { id: "cloture", nom: "Clôture", court: "Clôture", emoji: "🏁", defaut: true, desc: "Bilan, retex, transfert, clôture officielle",
      pages: [PG("🎓", "Retex", "retex"), PG("📚", "Livrables (bilan)", "livrables", "liste"), PG("💶", "Budget", "budget"), PG("📝", "Réunions (bilan de clôture)", "instances", "reunions"), PG("🎯", "Bénéfices", "identite", "benefices")], tpl: ["cloture"],
      criteres: [["Au moins 3 enseignements de retex", p => (p.retex || []).length >= 3], ["Bilan de clôture validé", p => livOk(p, d => /bilan|clôture/i.test(d.titre))], ["Toutes les actions soldées", p => !p.actions.some(a => !a.fait && !a.auto)], ["Mesures des bénéfices planifiées", p => beneficesDe(p).lignes.length > 0 && Object.values(datesBenefices(p)).some(Boolean)]] },
  ];
  const ETAPE = Object.fromEntries(ETAPES.map(e => [e.id, e]));
  const etapesDefaut = mode => ({ mode, actives: ETAPES.filter(e => e.defaut).map(e => e.id), dates: {}, courante: "", terminees: {} });
  function etapesDe(p) {
    if (!p.etapes || typeof p.etapes !== "object") p.etapes = etapesDefaut("libre");
    const E = p.etapes; E.actives = (E.actives || []).filter(id => ETAPE[id]); E.dates = E.dates || {}; E.terminees = E.terminees || {};
    return E;
  }
  const enTimeline = p => !!p && etapesDe(p).mode === "timeline" && etapesActives(p).length > 0;
  const etapesActives = p => ETAPES.filter(e => etapesDe(p).actives.includes(e.id));
  // dates proposées à partir des phases du planning (une étape peut regrouper plusieurs phases)
  const RX_PHASE = { cadrage: /cadrage/i, conception: /spécif|concept/i, realisation: /réalis|dévelop|sprint|construction|paramétr/i, recette: /recette|test/i, deploiement: /déploi|production|bascule/i, recettemep: /recette|test|déploi|production|bascule/i };
  function datesProposees(p) {
    const P = {}; const ph = p.planning?.phases || [];
    Object.entries(RX_PHASE).forEach(([id, re]) => { const L = ph.filter(x => re.test(x.nom) && x.debut && x.fin); if (L.length) P[id] = { debut: L.map(x => x.debut).sort()[0], fin: L.map(x => x.fin).sort().pop() }; });
    const finDeploi = P.deploiement?.fin || p.dateFin;
    if (finDeploi) { const d = addOuvres(finDeploi, 1); P.cloture = { debut: d, fin: addOuvres(d, 4) }; }
    return P;
  }
  function datesEtape(p, id) {
    const s = etapesDe(p).dates[id] || {}; const pr = datesProposees(p)[id] || {};
    return { debut: s.debut || pr.debut || "", fin: s.fin || pr.fin || "", proposees: !s.debut && !s.fin && !!(pr.debut || pr.fin) };
  }
  // étape en cours : celle choisie (bouton « Passer à l'étape suivante »), sinon celle que les dates désignent
  function etapeCourante(p) {
    const A = etapesActives(p); if (!A.length) return null; const E = etapesDe(p); const t = today();
    if (E.courante && A.some(e => e.id === E.courante)) return ETAPE[E.courante];
    const parDates = A.find(e => { const d = datesEtape(p, e.id); return d.debut && d.fin && d.debut <= t && t <= d.fin; })
      || [...A].reverse().find(e => { const d = datesEtape(p, e.id); return d.debut && d.debut <= t; });
    return parDates || A[0];
  }
  // critères de sortie non remplis des étapes déjà passées (hors actions, qui ont leur propre alerte)
  const manquesPasses = p => { const A = etapesActives(p); if (!A.length) return []; const r = rangCourant(p, A); return A.slice(0, Math.min(r, A.length)).flatMap(e => criteresEtape(p, e).filter(x => !x.ok && !/action/i.test(x.lib)).map(x => ({ e, x }))); };
  const rangCourant = (p, A) => { const c = etapeCourante(p); const i = A.findIndex(x => x.id === c.id); return i === A.length - 1 && etapesDe(p).terminees[c.id] ? A.length : i; };
  const criteresEtape = (p, e) => e.criteres.filter(c => !c[2] || c[2](p)).map(([lib, f]) => { let ok = null; try { ok = f(p); } catch (_) { ok = null; } return { lib, ok }; }).filter(c => c.ok !== null);
  const retardEtape = (p, e) => { const d = datesEtape(p, e.id); return d.fin && d.fin < today() ? diffJ(d.fin, today()) : 0; };
  const libDates = d => d.debut || d.fin ? `${d.debut ? fmtJM(d.debut) : "?"} → ${d.fin ? fmtJM(d.fin) : "?"}` : "dates à définir";
  const pageDispo = (p, g) => moduleActif(p, g.module) && !(g.sub === "sprints" && !p.planning?.sprints?.length) && !(g.sub === "choix" && !choixVisible(p));
  function allerPage(module, sub) {
    allerA("projet", module); const p = proj();
    if (sub) {
      if (module === "identite") ui.vuePP = sub;
      else if (module === "planif") { if (p.planning?.methode) ui.vuePlanif = sub; }
      else if (module === "decisions") ui.vueDec = sub;
      else if (module === "cockpit") ui.vueCk = sub;
      else if (module === "livrables") ui.livVue = sub;
      else if (module === "instances") { ui.vueInst = sub; ui.crSel = null; }
      else if (module === "risques") ui.vue = sub;
      else if (module === "qualite") ui.vueQa = sub;
      render();
    }
  }
  // étape dont on affiche les pages : celle cliquée dans le bandeau, sinon l'étape en cours
  function etapeVue(p) {
    if (ui.etapeProj !== p.id) { ui.etapeProj = p.id; ui.etapeVue = null; ui.etapePanneau = null; ui.toutesPages = false; }
    return (ui.etapeVue && ETAPE[ui.etapeVue] && etapesDe(p).actives.includes(ui.etapeVue)) ? ETAPE[ui.etapeVue] : etapeCourante(p);
  }
  function modulesEtape(p, e) { return new Set(["cockpit", "identite", ...e.pages.filter(g => pageDispo(p, g)).map(g => g.module)]); }

  function renderEtapes() {
    const nav = $("#etapes"); if (!nav) return;
    const p = proj();
    if (!connecte() || ui.ecran !== "projet" || !enTimeline(p)) { nav.innerHTML = ""; return; }
    const A = etapesActives(p); const cour = etapeCourante(p); const vue = etapeVue(p); const t = today();
    const iCour = rangCourant(p, A);
    const pas = A.map((e, i) => {
      const d = datesEtape(p, e.id); const etat = i < iCour ? "fini" : i === iCour ? "cours" : "avenir";
      const retard = etat === "cours" ? retardEtape(p, e) : 0;
      let info = libDates(d);
      if (etat === "cours" && d.debut && d.fin && d.debut <= t && t <= d.fin) info += ` · J${diffJ(d.debut, t) + 1}/${diffJ(d.debut, d.fin) + 1}`;
      return `<button class="et-pas ${etat} ${vue.id === e.id ? "sel" : ""} ${retard ? "retard" : ""}" data-act="et-voir" data-id="${e.id}" title="${esc(e.nom)} : ${esc(e.desc)} · ${libDates(d)}">
        <span class="et-nom">${etat === "fini" ? "✓ " : ""}${e.emoji} ${esc(e.court)}</span>${etat === "cours" ? `<span class="et-dates">${info.replace(/^.* · (J\d+\/\d+)$/, "$1")}${retard ? ` · ⏰ +${retard} j` : ""}</span>` : ""}</button>`;
    }).join(`<span class="et-sep" aria-hidden="true">›</span>`);
    // barre de temps : de la première à la dernière date connue
    const D = A.map(e => datesEtape(p, e.id)); const deb = D.map(x => x.debut).filter(Boolean).sort()[0]; const fin = D.map(x => x.fin).filter(Boolean).sort().pop();
    let temps = "";
    if (deb && fin && fin > deb) {
      const pc = Math.max(0, Math.min(100, diffJ(deb, t) / diffJ(deb, fin) * 100));
      temps = `<div class="et-temps" title="${fmtDate(deb)} → ${fmtDate(fin)} · aujourd'hui ${fmtDate(t)}"><div class="et-temps-fait" style="width:${pc}%"></div>${t >= deb && t <= fin ? `<div class="et-auj" style="left:${pc}%"></div>` : ""}</div>`;
    }
    nav.innerHTML = `<div class="et-rail">${pas}</div>${temps}${ui.etapePanneau && ETAPE[ui.etapePanneau] ? panneauEtape(p, ETAPE[ui.etapePanneau], cour, A) : ""}`;
  }
  function panneauEtape(p, e, cour, A) {
    const d = datesEtape(p, e.id); const C = criteresEtape(p, e); const nOk = C.filter(c => c.ok).length;
    const i = A.findIndex(x => x.id === e.id), iCour = rangCourant(p, A);
    const etat = i < iCour ? `terminée${etapesDe(p).terminees[e.id] ? ` le ${fmtJM(etapesDe(p).terminees[e.id])}` : ""}` : i === iCour ? "en cours" : "à venir";
    const suiv = A[iCour + 1];
    const tpls = tplEtape(p, e).map(id => TEMPLATES.find(x => x.id === id)).filter(Boolean);
    return `<div class="et-panneau">
      <div class="row" style="gap:10px"><b class="et-titre">${e.emoji} ${esc(e.nom)}</b><span class="pill ${i < iCour ? "ok" : i === iCour ? "" : "soft"}">${etat}</span><span class="muted">${libDates(d)}${d.proposees ? " (d'après le planning)" : ""}</span>
        <span class="spacer"></span>${C.length ? `<span class="${nOk === C.length ? "txt-ok" : "muted"}" style="font-size:.85rem">${nOk} / ${C.length} critère(s) rempli(s)</span>` : ""}<button class="btn ghost small" data-act="co-ouvrir" data-id="${e.id}">🧭 Voir le coach</button><button class="x-btn" data-act="et-fermer" title="Fermer">✕</button></div>
      <div class="et-cols">
        <div><h4>Pages à remplir</h4>${e.pages.filter(g => pageDispo(p, g)).map(g => `<button class="et-lien" data-act="et-page" data-m="${g.module}" data-s="${g.sub}"><span>${g.emoji}</span>${esc(g.nom)}<span class="spacer"></span>›</button>`).join("")}</div>
        <div><h4>Templates utiles</h4>${tpls.length ? tpls.map(x => `<button class="et-lien" data-act="tpl-apercu" data-id="${x.id}"><span>${x.emoji}</span>${esc(x.nom)}<span class="spacer"></span>👁️</button>`).join("") : `<p class="muted" style="font-size:.85rem;margin:0">Pas de template pour cette étape.</p>`}</div>
        <div><h4>Pour terminer l'étape</h4>${C.length ? C.map(c => `<div class="et-crit ${c.ok ? "ok" : ""}"><span>${c.ok ? "✅" : "⬜"}</span>${esc(window.I18N?.translateText(c.lib) || c.lib)}</div>`).join("") : `<p class="muted" style="font-size:.85rem;margin:0">Rien à vérifier automatiquement.</p>`}
          <div class="row" style="margin-top:10px;gap:6px">${i === iCour ? (suiv ? `<button class="btn small" data-act="et-suivante">Passer à « ${esc(suiv.court)} » →</button>` : `<button class="btn small" data-act="et-suivante">🏁 Clore le projet</button>`)
            : `<button class="btn ghost small" data-act="et-courante" data-id="${e.id}">${i < iCour ? "↩︎ Revenir à cette étape" : "Faire de cette étape l'étape en cours"}</button>`}</div></div>
      </div></div>`;
  }
  // fiche d'identité en lecture : frise des étapes (cliquable en mode timeline)
  function blocEtapesLecture(p) {
    const A = etapesActives(p); if (!A.length) return "";
    const E = etapesDe(p); const r = rangCourant(p, A); const tl = E.mode === "timeline";
    const pas = A.map((e, i) => {
      const d = datesEtape(p, e.id); const etat = i < r ? "fini" : i === r ? "cours" : "avenir"; const ret = etat === "cours" ? retardEtape(p, e) : 0;
      const sous = etat === "fini" && E.terminees[e.id] ? `terminée le ${fmtJM(E.terminees[e.id])}` : libDates(d);
      return `<${tl ? "button" : "div"} class="et-pas ${etat} ${ret ? "retard" : ""}" ${tl ? `data-act="et-voir" data-id="${e.id}"` : ""} title="${esc(e.desc)}"><span class="et-nom">${etat === "fini" ? "✓ " : ""}${e.emoji} ${esc(e.court)}</span><span class="et-dates">${sous}${ret ? ` · ⏰ +${ret} j` : ""}</span></${tl ? "button" : "div"}>`;
    }).join(`<span class="et-sep" aria-hidden="true">›</span>`);
    return `<section class="panel idl-etapes"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">🧭 Étapes du projet</h3>
        <span class="pill soft">${r >= A.length ? "🏁 projet clos" : `${window.I18N?.t("dashboard.phasePosition", { current: r + 1, total: A.length }) || `étape ${r + 1} sur ${A.length}`} : ${esc(A[r].nom)}`}</span><span class="spacer"></span>
        <span class="muted cp-tools" style="font-size:.82rem">${tl ? "Suivi en timeline" : "Navigation libre : le bandeau d'étapes est masqué"} · <span class="link" data-act="fiche-mode" data-id="saisie">modifier</span></span></div>
      <div class="et-rail">${pas}</div></section>`;
  }
  // section de la fiche d'identité (mode saisie)
  function blocEtapesFiche(p) {
    const E = etapesDe(p); const cour = etapesActives(p).length ? etapeCourante(p) : null; const A = etapesActives(p); const iCour = cour ? rangCourant(p, A) : -1;
    const ligne = e => {
      const on = E.actives.includes(e.id); const s = E.dates[e.id] || {}; const pr = datesProposees(p)[e.id] || {}; const i = A.findIndex(x => x.id === e.id);
      const tag = !on ? `<span class="pill soft">facultative</span>` : i < iCour ? `<span class="pill ok">terminée</span>` : i === iCour ? `<span class="pill" style="background:var(--primary);color:#fff">en cours</span>` : `<span class="pill soft">à venir</span>`;
      return `<div class="et-ligne ${on ? "" : "off"}">
        <input type="checkbox" data-act="et-actif" data-id="${e.id}" ${on ? "checked" : ""} aria-label="${esc(e.nom)}">
        <div><b>${e.emoji} ${esc(e.nom)}</b><div class="muted" style="font-size:.78rem">${esc(e.desc)}</div></div>
        <input type="date" class="inp" data-etd="${e.id}" data-k="debut" value="${esc(s.debut || "")}" ${on ? "" : "disabled"} title="Début">
        <input type="date" class="inp" data-etd="${e.id}" data-k="fin" value="${esc(s.fin || "")}" ${on ? "" : "disabled"} title="Fin">
        <div>${tag}${on && !s.debut && !s.fin && (pr.debut || pr.fin) ? `<div class="muted" style="font-size:.72rem;margin-top:3px">planning : ${libDates(pr)}</div>` : ""}</div></div>`;
    };
    return `<section class="panel id-wide">
      <h3>🧭 Navigation et étapes du projet</h3>
      <div class="et-modes">
        <button class="et-mode ${E.mode !== "timeline" ? "on" : ""}" data-act="et-mode" data-id="libre"><b>🗂️ Libre</b><span>Comme avant : toutes les pages, pas de bandeau d'étapes.</span></button>
        <button class="et-mode ${E.mode === "timeline" ? "on" : ""}" data-act="et-mode" data-id="timeline"><b>🧭 Suivi en timeline</b><span>Bandeau des étapes en haut de chaque page ; les onglets montrent les pages de l'étape.</span></button>
      </div>
      <div class="et-ligne et-entete"><span></span><span>Étape</span><span>Début</span><span>Fin</span><span></span></div>
      ${ETAPES.filter(e => !e.petit || estPetit(p) || E.actives.includes(e.id)).map(ligne).join("")}
      <div class="aide" style="margin-top:8px">Cochez les étapes de votre projet. Sans date saisie, l'appli reprend les dates des phases du planning. <span class="link" data-act="et-dates-plan">↺ Effacer mes dates et reprendre celles du planning</span></div>
    </section>`;
  }

  // menu ⋯ : se ferme au clic ailleurs ou après un choix
  document.addEventListener("click", e => { document.querySelectorAll("details.menu-pts[open]").forEach(d => { if (!d.contains(e.target) || e.target.closest(".menu-pts-liste button, .menu-pts-liste a")) d.open = false; }); }, true);
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("et-")) return;
    const p = proj(); if (!p) return; const { act, id } = el.dataset; const E = etapesDe(p);
    switch (act) {
      case "et-voir": ui.etapeVue = id; ui.etapePanneau = ui.etapePanneau === id ? null : id; ui.toutesPages = false; break;
      case "et-fermer": ui.etapePanneau = null; ui.etapeVue = null; break;
      case "et-page": ui.etapePanneau = null; allerPage(el.dataset.m, el.dataset.s); return;
      case "et-toutes": ui.toutesPages = !ui.toutesPages; break;
      case "et-suivante": demanderPassage(p); return; // fenêtre : ce qui manque, avec les liens, puis « Passer quand même »
      case "et-courante": { const A = etapesActives(p); const i = A.findIndex(x => x.id === id); A.slice(i).forEach(x => delete E.terminees[x.id]); E.courante = id; ui.etapeVue = id; save(); toast(`${ETAPE[id].emoji} « ${ETAPE[id].nom} » est l'étape en cours`); break; }
      case "et-mode": E.mode = id; ui.toutesPages = false; save(); toast(id === "timeline" ? "🧭 Suivi en timeline activé" : "🗂️ Navigation libre : toutes les pages"); break;
      case "et-actif": { const on = el.checked; E.actives = ETAPES.map(x => x.id).filter(x => x === id ? on : E.actives.includes(x)); if (!on && E.courante === id) E.courante = ""; save(); break; }
      case "et-dates-plan": if (!confirm("Effacer les dates saisies et reprendre celles du planning ?")) return; E.dates = {}; save(); toast("📅 Dates reprises du planning"); break;
      default: return;
    }
    render();
  });
  document.addEventListener("change", e => {
    const k = e.target.dataset?.etd; if (!k) return; const p = proj(); if (!p) return;
    const E = etapesDe(p); E.dates[k] = E.dates[k] || {}; E.dates[k][e.target.dataset.k] = e.target.value; save(); render();
  });
  const EMOJIS = ["🚀", "🛰️", "✈️", "🧭", "💡", "🏗️", "📦", "🧪", "🌐", "📱", "🤖", "🛡️", "⚙️", "🎨", "📊", "🌱"];
  const COLORS = ["#7466c4", "#c27a9b", "#d4925f", "#c9ab55", "#5f9e76", "#5a9fc9", "#7c7fd6", "#4fa89a", "#c9665f", "#4b5567"];
  const VUES = [
    { id: "catalogue", nom: "Catalogue & sélection", emoji: "📚", c: "#b9789a" },
    { id: "dashboard", nom: "Tableau de bord", emoji: "🏠", c: "#7466c4" },
    { id: "registre",  nom: "Registre du projet", emoji: "📋", c: "#cf8d5c" },
    { id: "matrice",   nom: "Matrice 3×3", emoji: "🎯", c: "#c9665f" },
    { id: "problemes", nom: "Problèmes", emoji: "⚠️", c: "#c9605a" },
    { id: "actions",   nom: "Plan d'actions", emoji: "✅", c: "#5a9e72" },
    { id: "copil",     nom: "Synthèse COPIL", emoji: "📸", c: "#1f4e79" },
  ];

  // Briques du Cockpit Projet (onglets principaux d'un projet)
  const MODULES = [
    { id: "cockpit",   nom: "Vue d'ensemble", emoji: "🧭" },
    { id: "identite",  nom: "Identité", emoji: "🪪" },
    { id: "planif",    nom: "Planification", emoji: "🗓️" },
    { id: "backlog",   nom: "Analyse du backlog", emoji: "📈" },
    { id: "qualite",   nom: "Tests & anomalies", emoji: "🧪" },
    { id: "risques",   nom: "Risques", emoji: "🎯" },
    { id: "instances", nom: "Réunions & copils", emoji: "🏛️" },
    { id: "decisions", nom: "Décisions & actions", emoji: "📒" },
    { id: "conduite", nom: "Conduite du changement", emoji: "🌱" },
    { id: "formation", nom: "Formation", emoji: "🧑‍🏫" },
    { id: "livrables", nom: "Livrables & docs", emoji: "📚" },
    { id: "budget", nom: "Budget", emoji: "💶" },
    { id: "mco",       nom: "MCO", emoji: "🔧" },
    { id: "retex", nom: "Retex / rétrospective", emoji: "🎓" },
  ];
  const A_VENIR = {
  };
  const ROLES = ["Sponsor", "Directeur de projet", "Chef de projet", "Product Owner", "Scrum Master", "Référent métier", "MOA", "MOE", "Architecte", "Équipe projet", "Fournisseur / prestataire", "Éditeur / intégrateur", "Développeur", "Acheteur", "Juriste", "Utilisateur clé", "Autre"];
  const UNITES = { eur: "€", keur: "k€", jh: "jours-homme" };

  // ═══════════════ État
  const DEMO_MODE = new URLSearchParams(location.search).get("demo") === "1" || location.hostname.endsWith(".github.io");
  const DEMO_NAV_ACTIONS = new Set([
    "portefeuille", "ouvrir-projet", "module", "msg-type", "msg-go", "cp-pptx", "msg-copier", "estim-aide", "kpi", "clear-hl", "vue", "vue-risques",
    "cat", "catReg", "statutF", "chips-scroll", "open", "close-modal", "aujourdhui", "coach-barre", "aj-tous", "aj-projet", "ck-vue", "pl-vue",
    "in-vue", "in-part", "pp-vue", "pp-chvue", "pp-annu", "pp-annu-ouvrir", "pf-vue",
    "dc-vue", "dl-filtre", "chg-filtre", "pl-filtre", "et-page", "et-toutes", "et-voir",
    "cr-ouvrir", "pl-open", "mo-ouvrir", "qa-vue", "qa-filtre", "sa-go", "co-go", "co-ouvrir", "aj-coach-go", "visite", "vis-prec", "vis-suiv", "vis-fin", "nouveautes", "rv-etape", "rv-risque", "rv-action",
    "es-nav", "es-page", "es-go", "es-plus", "es-act-src", "es-vital", "es-filtre", "es-palette", "es-copil", "es-etape", "es-passes", "es-ec-sel", "es-ec-axe", "es-ec-tout", "es-act-faites", "es-mis-tout", "es-tache", "cp-etape", "cp-present", "es-complet", "es-edit", "jn-ouvrir-cr"
  ]);
  const DEMO_FILTER_IDS = new Set(["search", "searchAnnuaire"]);
  const DEMO_CHANGE_IDS = new Set(["esProjSel", "esLangue", "projSel", "triSel", "masquerClos", "copilClos", "copilDetails", "languageSelect"]);
  const bloquerDemo = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (DEMO_MODE) {
    document.addEventListener("click", e => {
      const target = e.target.closest?.("[data-act], button, [role=button], a");
      if (!target) return;
      const action = target.dataset?.act;
      const href = target.closest("a")?.getAttribute("href") || "";
      const lienLecture = href.startsWith("#") || href.startsWith("manuel/");
      if (!DEMO_NAV_ACTIONS.has(action) && !["rClose", "rOk"].includes(target.id) && !target.matches(".nav-fleche") && !lienLecture) bloquerDemo(e);
    }, true);
    document.addEventListener("beforeinput", e => { if (!DEMO_FILTER_IDS.has(e.target.id)) bloquerDemo(e); }, true);
    document.addEventListener("input", e => { if (!DEMO_FILTER_IDS.has(e.target.id)) bloquerDemo(e); }, true);
    document.addEventListener("change", e => { if (!DEMO_CHANGE_IDS.has(e.target.id)) bloquerDemo(e); }, true);
    document.addEventListener("submit", bloquerDemo, true);
    document.addEventListener("dragstart", bloquerDemo, true);
    document.addEventListener("drop", bloquerDemo, true);
  }
  let S = DEMO_MODE ? normaliser({ projets: [], actif: null }) : load();
  const ui = { copilClos: false, copilDetails: false, surligne: null, vue: "dashboard", cat: "all", q: "", statutFiltre: "ouverts", tri: "crit", masquerClos: false, catReg: "all", ecran: "projet", module: "cockpit", qAnnuaire: "", labelQuery: "", labelOnlyUntranslated: false, labelPage: 0 };
  document.getElementById("languageSelect")?.addEventListener("change", e => window.I18N.setLanguage(e.target.value));
  document.addEventListener("cockpit-language-change", () => {
    document.title = DEMO_MODE ? window.I18N.t("demo.title") : "Cockpit Projet";
    window.I18N.apply(document.documentElement);
    render();
  });
  try { if (!DEMO_MODE) {
    ui.vue = localStorage.getItem(KEY + "-vue") || "dashboard";
    ui.module = localStorage.getItem(KEY + "-module") || "cockpit";
    if (!MODULES.some(m => m.id === ui.module)) ui.module = "cockpit";
  }} catch (e) {}
  let modalRedraw = null; // si une fenêtre doit se redessiner après une modification (assistant de création)

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.projets)) return normaliser(s);
    } catch (e) {}
    return normaliser({ projets: [], actif: null });
  }
  // Reprise automatique des anciennes données : ajoute les nouvelles rubriques sans rien perdre
  function normaliser(s) {
    s.annuaire = Array.isArray(s.annuaire) ? s.annuaire : [];
    s.calendrier = s.calendrier && typeof s.calendrier === "object" ? s.calendrier : { alsace: false, pentecoteTravaillee: false, fermetures: [] };
    s.calendrier.fermetures = s.calendrier.fermetures || [];
    s.tplPerso = s.tplPerso && typeof s.tplPerso === "object" ? s.tplPerso : {};
    s.modeles = Array.isArray(s.modeles) ? s.modeles : [];
    s.projets.forEach(normaliserProjet);
    return s;
  }
  function normaliserProjet(p) {
    const def = {
      code: "", enjeu: "", objectifs: "", perimetreIn: "", perimetreOut: "", notes: "",
      dateDebut: p.creeLe || "", dateFin: "", finFerme: false,
      budget: { montant: "", unite: "keur" }, interlocuteurs: [], liens: [], risques: [], planning: null, actions: [], decisions: [],
    };
    for (const k in def) if (p[k] == null) p[k] = def[k];
    etapesDe(p); profilDe(p);
    if (typeof p.budget !== "object") p.budget = { montant: p.budget, unite: "keur" };
    if (!p.options) p.options = { budget: !!(p.budget?.montant || p.budget?.lignes?.length), charge: false };
    return p;
  }
  // ─── Annuler une suppression : on garde l'état d'avant (pris à la confirmation, sinon à l'enregistrement précédent)
  let etatCourant = JSON.stringify(S), etatAvant = null, aAnnuler = null;
  // ⌘Z / Ctrl Z : pile des états précédents (les frappes rapprochées comptent pour une seule modification)
  let pileAnnul = [], pileRetablir = [], dernierEmpile = 0, sansPile = false;
  const PILE_MAX = 20;
  const NON_ANNULABLE = /capture d'écran|template|modèle d'origine|tuiles par défaut|Effacer les dates|Recréer le planning|Figer le planning|Rouvrir l'évaluation/i;
  const confirmNatif = window.confirm.bind(window);
  window.confirm = msg => {
    const ok = confirmNatif(msg);
    if (ok && !DEMO_MODE && /^(Supprimer|Retirer)/.test(msg) && !NON_ANNULABLE.test(msg)) {
      aAnnuler = { etat: JSON.stringify(S), le: Date.now(), vu: false };
      setTimeout(() => { if (aAnnuler && !aAnnuler.vu) proposerAnnulation(); }, 60);
    }
    return ok;
  };
  function proposerAnnulation(texte) {
    if (!aAnnuler) return; aAnnuler.vu = true; const snap = aAnnuler;
    $$("#toasts .toast-annuler").forEach(x => x.remove());
    const t = document.createElement("div"); t.className = "toast toast-annuler"; t.setAttribute("role", "status");
    t.innerHTML = `<span></span><button type="button">Annuler</button>`; t.firstChild.textContent = (texte || "Supprimé").replace(/^🗑️\s*/, "");
    t.querySelector("button").onclick = () => {
      if (aAnnuler !== snap) return;
      S = normaliser(JSON.parse(snap.etat)); aAnnuler = null; t.remove();
      save(); closeModal(); render(); toast("Suppression annulée");
    };
    $("#toasts").appendChild(t); setTimeout(() => { t.remove(); if (aAnnuler === snap) aAnnuler = null; }, 10000);
  }
  // revient à un état enregistré, sans changer le projet ouvert ; saute les états identiques à l'écran actuel
  function revenirA(depuis, vers, libelle) {
    const actuel = { ...S, actif: null }; const cle = JSON.stringify(actuel);
    while (depuis.length) {
      const etat = depuis.pop(); const obj = JSON.parse(etat); const actif = S.actif; obj.actif = null;
      if (JSON.stringify(obj) === cle) continue;
      vers.push(etatCourant); obj.actif = obj.projets?.some(p => p.id === actif) ? actif : obj.actif;
      if (!obj.actif) obj.actif = actif;
      closeModal(); S = normaliser(obj);
      sansPile = true; try { save(); render(); } finally { sansPile = false; }
      dernierEmpile = 0; toast(libelle); return true;
    }
    toast(depuis === pileAnnul ? "Rien à annuler" : "Rien à rétablir"); return false;
  }
  const annulerModif = () => revenirA(pileAnnul, pileRetablir, `↶ Modification annulée · ${/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ ⇧ Z" : "Ctrl Maj Z"} pour la rétablir`);
  const retablirModif = () => revenirA(pileRetablir, pileAnnul, "↷ Modification rétablie");
  document.addEventListener("keydown", e => {
    if (DEMO_MODE || !(e.metaKey || e.ctrlKey) || e.altKey) return;
    const k = e.key.toLowerCase(); if (k !== "z" && k !== "y") return;
    const t = e.target; if (t?.closest?.("input, textarea, select, [contenteditable=true], [contenteditable='']")) return; // le champ garde son propre ⌘Z
    if (typeof esPal !== "undefined" && esPal) return;
    e.preventDefault();
    if (k === "y" || e.shiftKey) retablirModif(); else annulerModif();
  });
  function save() {
    if (DEMO_MODE) return;
    const txt = JSON.stringify(S);
    if (txt !== etatCourant) {
      if (!sansPile) {
        if (Date.now() - dernierEmpile > 1200) { pileAnnul.push(etatCourant); if (pileAnnul.length > PILE_MAX) pileAnnul.shift(); }
        dernierEmpile = Date.now(); pileRetablir = [];
      }
      etatAvant = etatCourant; etatCourant = txt;
    }
    try { localStorage.setItem(KEY, txt); }
    catch (e) { if (!fichier.handle) toast("⚠️ Sauvegarde impossible dans ce navigateur"); }
    planifierEcriture();
  }

  // ═══════════════ Stockage sur le poste (File System Access API : Chrome / Edge)
  // Deux modes :
  //  • « dossier » (recommandé) : un fichier .json par projet + _commun.json (annuaire, jours fériés…) ;
  //    un projet supprimé part dans le sous-dossier « corbeille ».
  //  • « fichier » (ancien mode) : tout dans un seul fichier .json.
  // Le localStorage ne sert que de cache. Le dossier / fichier choisi est mémorisé dans IndexedDB.
  const FS_OK = "showOpenFilePicker" in window && "showSaveFilePicker" in window;
  const DIR_OK = "showDirectoryPicker" in window;
  const FS_TYPES = [{ description: "Données Cockpit Projet", accept: { "application/json": [".json"] } }];
  const COMMUN = "_commun.json";
  // Safari, Firefox… ne savent pas écrire dans un dossier du poste : le petit serveur local (serveur.py) le fait pour eux.
  // Ces deux classes imitent les « poignées » de fichier et de dossier de Chrome : le reste du code ne voit pas la différence.
  const apiServeur = (methode, route, chemin = "", corps) => fetch(`/api/${route}?chemin=${encodeURIComponent(chemin)}`, { method: methode, headers: { "X-Cockpit": "1" }, body: corps, cache: "no-store" });
  const introuvable = () => new DOMException("Introuvable", "NotFoundError");
  class FichierServeur {
    constructor(chemin, nom) { this.kind = "file"; this.chemin = chemin; this.name = nom; this.serveur = true; }
    async getFile() { const r = await apiServeur("GET", "fichier", this.chemin); if (!r.ok) throw introuvable(); const b = await r.blob(); return new File([b], this.name, { type: b.type }); }
    async createWritable() {
      const morceaux = []; const chemin = this.chemin;
      return { write: async d => { morceaux.push(d instanceof Blob ? d : new Blob([d])); }, close: async () => { const r = await apiServeur("PUT", "fichier", chemin, new Blob(morceaux)); if (!r.ok) throw new Error("écriture refusée"); } };
    }
    async queryPermission() { return "granted"; } async requestPermission() { return "granted"; }
  }
  class DossierServeur {
    constructor(chemin = "", nom = "dossier", complet = "") { this.kind = "directory"; this.chemin = chemin; this.name = nom; this.complet = complet; this.serveur = true; }
    sous(n) { return this.chemin ? `${this.chemin}/${n}` : n; }
    async *entries() {
      const r = await apiServeur("GET", "liste", this.chemin); if (!r.ok) throw introuvable();
      for (const x of await r.json()) yield [x.nom, x.type === "directory" ? new DossierServeur(this.sous(x.nom), x.nom) : new FichierServeur(this.sous(x.nom), x.nom)];
    }
    async *keys() { for await (const [n] of this.entries()) yield n; }
    async getFileHandle(n) { return new FichierServeur(this.sous(n), n); }
    async getDirectoryHandle(n, { create } = {}) { if (create) { const r = await apiServeur("POST", "dossier", this.sous(n)); if (!r.ok) throw new Error("dossier refusé"); } return new DossierServeur(this.sous(n), n); }
    async removeEntry(n) { const r = await apiServeur("DELETE", "fichier", this.sous(n)); if (!r.ok) throw introuvable(); }
    async queryPermission() { return "granted"; } async requestPermission() { return "granted"; }
  }
  const CLE_STOCKAGE = "cockpit-stockage";
  const modeServeurVoulu = () => { try { return localStorage.getItem(CLE_STOCKAGE) === "serveur"; } catch (e) { return false; } };
  // Branche l'appli sur le dossier de données du serveur local. Renvoie false si le serveur ne répond pas.
  async function brancherServeur(memoriser) {
    let info; try { const r = await fetch("/api/info", { cache: "no-store" }); if (!r.ok) return false; info = await r.json(); } catch (e) { return false; }
    const dir = new DossierServeur("", info.nom, info.chemin);
    await chargerOuRemplir(dir);
    if (memoriser) { try { localStorage.setItem(CLE_STOCKAGE, "serveur"); await idb("del", null, "dir"); await idb("del"); } catch (e) {} }
    return true;
  }
  const fichier = { handle: null, dir: null, etat: "init", derniere: null }; // init | aucun | attente | ok | ecriture | erreur | nonsupporte
  // L'appli ne fonctionne qu'avec un dossier (ou un fichier) de données sur le poste
  const connecte = () => ["ok", "ecriture", "erreur"].includes(fichier.etat);
  const ecrits = new Map();      // nom de fichier → contenu déjà écrit (on ne réécrit que ce qui change)
  const nomsProjets = new Map(); // id du projet → nom de son fichier dans le dossier
  let ecritureTimer = null, ecritureEnCours = false, ecritureARefaire = false;

  function idb(op, val, cle = "handle") {
    return new Promise((res, rej) => {
      const rq = indexedDB.open("radar-risques", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("kv");
      rq.onerror = () => rej(rq.error);
      rq.onsuccess = () => {
        const st = rq.result.transaction("kv", op === "get" ? "readonly" : "readwrite").objectStore("kv");
        const r = op === "get" ? st.get(cle) : op === "del" ? st.delete(cle) : st.put(val, cle);
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      };
    });
  }
  const support = () => fichier.dir || fichier.handle;
  const nomSupport = () => esc(fichier.dir ? fichier.dir.name : fichier.handle ? fichier.handle.name : "");

  function planifierEcriture() {
    if (!support() || fichier.etat === "attente") return;
    clearTimeout(ecritureTimer);
    fichier.etat = "ecriture"; renderProjectBar();
    ecritureTimer = setTimeout(ecrire, 400);
  }
  async function ecrire() {
    if (ecritureEnCours) { ecritureARefaire = true; return; }
    ecritureEnCours = true;
    try { fichier.dir ? await ecrireDossier() : await ecrireFichier(); fichier.etat = "ok"; fichier.derniere = new Date(); }
    catch (e) { console.error(e); fichier.etat = "erreur"; toast(fichier.dir ? "⚠️ Impossible d'écrire dans le dossier de données" : "⚠️ Impossible d'écrire dans le fichier de données"); }
    ecritureEnCours = false; renderProjectBar();
    if (ecritureARefaire) { ecritureARefaire = false; ecrire(); }
  }
  async function ecrireTexte(dir, nom, txt) {
    const h = await dir.getFileHandle(nom, { create: true });
    const w = await h.createWritable(); await w.write(txt); await w.close();
  }

  // ─── Mode « un seul fichier »
  async function ecrireFichier() {
    const w = await fichier.handle.createWritable();
    await w.write(JSON.stringify({ app: "cockpit-projet", version: 2, enregistreLe: new Date().toISOString(), actif: S.actif, annuaire: S.annuaire, calendrier: S.calendrier, theme: S.theme || "essentiel", tuiles: S.tuiles || null, modeles: S.modeles, tplPerso: S.tplPerso || {} || [], projets: S.projets }, null, 2));
    await w.close();
  }
  // Lit le fichier. Renvoie true si des données ont été chargées, false s'il est vide.
  async function lireFichier(h) {
    const txt = (await (await h.getFile()).text()).trim();
    if (!txt) return false;
    const data = JSON.parse(txt);
    if (!data || !Array.isArray(data.projets)) throw new Error("format");
    S = normaliser({ projets: data.projets, actif: data.actif, annuaire: data.annuaire, calendrier: data.calendrier, theme: data.theme, tuiles: data.tuiles, modeles: data.modeles, tplPerso: data.tplPerso }); etatCourant = JSON.stringify(S); etatAvant = null; aAnnuler = null; pileAnnul = []; pileRetablir = [];
    if (!proj()) S.actif = S.projets[0]?.id || null;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    return true;
  }
  async function brancherFichier(h, { ecraser = false } = {}) {
    fichier.handle = h; fichier.dir = null;
    try { await idb("put", h); await idb("del", null, "dir"); } catch (e) {}
    if (ecraser || !(await lireFichier(h))) await ecrireFichier();
    fichier.etat = "ok"; fichier.derniere = new Date();
    render();
  }
  async function creerFichier() {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: "cockpit-projet-donnees.json", types: FS_TYPES });
      await brancherFichier(h, { ecraser: true });
      closeModal(); toast(`📄 Données enregistrées dans « ${h.name} »`);
    } catch (e) { if (e.name !== "AbortError") toast("❌ Création du fichier impossible"); }
  }
  async function ouvrirFichier() {
    try {
      const [h] = await window.showOpenFilePicker({ types: FS_TYPES });
      const txt = (await (await h.getFile()).text()).trim();
      if (txt && JSON.parse(txt)?.type === "projet") { closeModal(); importerDonnees(JSON.parse(txt)); save(); render(); toast("📥 Projet ajouté"); return; }
      if (txt && S.projets.length && !confirm(`Charger « ${h.name} » ? Les projets affichés actuellement seront remplacés par ceux du fichier.`)) return;
      await brancherFichier(h);
      closeModal(); toast(`📂 Fichier « ${h.name} » connecté`);
    } catch (e) {
      if (e.name === "AbortError") return;
      toast(e.message === "format" || e instanceof SyntaxError ? "❌ Ce fichier n'est pas un fichier Cockpit Projet" : "❌ Ouverture du fichier impossible");
    }
  }

  // ─── Mode « dossier » : un fichier par projet
  const nomFichierProjet = p => (`${p.code ? p.code + " - " : ""}${p.nom || "Projet"}`).replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 80) || "Projet";
  function nomsUniques() {
    const pris = new Set([COMMUN.toLowerCase()]); const m = new Map();
    S.projets.forEach(p => { const b = nomFichierProjet(p); let n = b + ".json", i = 2; while (pris.has(n.toLowerCase())) n = `${b} (${i++}).json`; pris.add(n.toLowerCase()); m.set(p.id, n); });
    return m;
  }
  const personnesDuProjet = p => p.interlocuteurs.map(i => S.annuaire.find(x => x.id === i.personneId)).filter(Boolean);
  const contenuProjet = p => JSON.stringify({ app: "cockpit-projet", type: "projet", version: 3, projet: p, personnes: personnesDuProjet(p) }, null, 2);
  const contenuCommun = () => JSON.stringify({ app: "cockpit-projet", type: "commun", version: 3, actif: S.actif, annuaire: S.annuaire, calendrier: S.calendrier, theme: S.theme || "essentiel", tuiles: S.tuiles || null, modeles: S.modeles, tplPerso: S.tplPerso || {} || [] }, null, 2);

  async function ecrireDossier() {
    const dir = fichier.dir; const noms = nomsUniques(); const anciens = new Map(nomsProjets);
    for (const p of S.projets) {
      const nom = noms.get(p.id); const txt = contenuProjet(p);
      if (ecrits.get(nom) !== txt) { await ecrireTexte(dir, nom, txt); ecrits.set(nom, txt); }
      nomsProjets.set(p.id, nom);
    }
    // projet renommé : on retire l'ancien fichier ; projet supprimé : son fichier part dans « corbeille »
    for (const [id, ancien] of anciens) {
      const nouveau = noms.get(id); if (nouveau === ancien) continue;
      if (!nouveau) { await versCorbeille(dir, ancien); nomsProjets.delete(id); }
      else { try { await dir.removeEntry(ancien); } catch (e) {} }
      ecrits.delete(ancien);
    }
    const c = contenuCommun(); if (ecrits.get(COMMUN) !== c) { await ecrireTexte(dir, COMMUN, c); ecrits.set(COMMUN, c); }
  }
  async function versCorbeille(dir, nom) {
    try {
      const txt = await (await (await dir.getFileHandle(nom)).getFile()).text();
      await ecrireTexte(await dir.getDirectoryHandle("corbeille", { create: true }), `${today()} - ${nom}`, txt);
      await dir.removeEntry(nom);
    } catch (e) {}
  }
  async function lireDossier(dir) {
    const projets = [], personnes = []; let commun = null;
    for await (const [nom, h] of dir.entries()) {
      if (h.kind !== "file" || !nom.toLowerCase().endsWith(".json")) continue;
      let txt, data; try { txt = await (await h.getFile()).text(); data = JSON.parse(txt); } catch (e) { continue; }
      if (data?.app !== "cockpit-projet") continue;
      if (data.type === "commun") { commun = data; ecrits.set(nom, txt); }
      else if (data.type === "projet" && data.projet?.id) { projets.push({ p: data.projet, nom }); personnes.push(...(data.personnes || [])); ecrits.set(nom, txt); }
    }
    return { projets, personnes, commun };
  }
  function chargerDepuisDossier(L) {
    const annuaire = [...(L.commun?.annuaire || [])];
    L.personnes.forEach(x => { if (x?.id && !annuaire.some(y => y.id === x.id)) annuaire.push(x); });
    const vus = new Set(); const projets = []; nomsProjets.clear();
    L.projets.sort((a, b) => a.nom.localeCompare(b.nom)).forEach(({ p, nom }) => { if (vus.has(p.id)) return; vus.add(p.id); projets.push(p); nomsProjets.set(p.id, nom); });
    S = normaliser({ projets, actif: L.commun?.actif, annuaire, calendrier: L.commun?.calendrier, theme: L.commun?.theme, tuiles: L.commun?.tuiles, modeles: L.commun?.modeles, tplPerso: L.commun?.tplPerso }); etatCourant = JSON.stringify(S); etatAvant = null; aAnnuler = null; pileAnnul = []; pileRetablir = [];
    if (!proj()) S.actif = S.projets[0]?.id || null;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  // Charge le dossier ; s'il est vide alors que des projets sont affichés, on les y range (rien n'est perdu)
  async function chargerOuRemplir(dir) {
    ecrits.clear(); nomsProjets.clear();
    const L = await lireDossier(dir);
    if (L.projets.length || L.commun) chargerDepuisDossier(L);
    fichier.dir = dir; fichier.handle = null;
    await ecrireDossier();
    fichier.etat = "ok"; fichier.derniere = new Date();
  }
  async function choisirDossier() {
    try {
      const dir = await window.showDirectoryPicker({ id: "cockpit-projet", mode: "readwrite" });
      const L = await lireDossier(dir); ecrits.clear();
      if ((L.projets.length || L.commun) && S.projets.length && !confirm(`Le dossier « ${dir.name} » contient déjà ${L.projets.length} projet(s).\n\nOK : afficher les projets de ce dossier (ceux affichés actuellement seront remplacés).\nAnnuler : ne rien changer.`)) return;
      await chargerOuRemplir(dir);
      try { await idb("put", dir, "dir"); await idb("del", null, "handle"); localStorage.removeItem(CLE_STOCKAGE); } catch (e) {}
      closeModal(); render();
      toast(`📁 ${S.projets.length} projet(s) dans le dossier « ${dir.name} » : un fichier par projet`);
    } catch (e) {
      console.error(e);
      ui.msgConnexion = e.name === "AbortError"
        ? "Aucun dossier n'a été relié. Si Chrome a affiché « Impossible d'ouvrir ce dossier (fichiers système) », choisis un dossier dans Documents, par exemple Documents › Cockpit Projet."
        : `Le dossier n'a pas pu être utilisé (${e.name} : ${e.message}).`;
      if (e.name !== "AbortError") toast("❌ Impossible d'utiliser ce dossier"); render();
    }
  }

  // ─── Ajouter un projet reçu (fichier projet, ou ancien fichier contenant plusieurs projets)
  function importerProjet(p, personnes) {
    (personnes || []).forEach(x => { if (x?.id && !S.annuaire.some(y => y.id === x.id)) S.annuaire.push(x); });
    const ex = S.projets.find(x => x.id === p.id);
    if (ex) {
      if (confirm(`Le projet « ${p.nom} » existe déjà.\n\nOK : le remplacer par la version du fichier.\nAnnuler : l'ajouter comme copie.`)) S.projets = S.projets.filter(x => x.id !== ex.id);
      else { p = structuredClone(p); p.id = uid(); p.nom += " (copie)"; }
    }
    S.projets.push(normaliserProjet(p)); S.actif = p.id;
  }
  function importerDonnees(data) {
    if (data?.type === "projet" && data.projet) { importerProjet(data.projet, data.personnes); return 1; }
    if (Array.isArray(data?.projets)) { data.projets.forEach(p => importerProjet(p, (data.annuaire || []).filter(x => (p.interlocuteurs || []).some(i => i.personneId === x.id)))); return data.projets.length; }
    throw new Error("format");
  }
  // Choisir un ou des fichiers sur le poste, dans tous les navigateurs
  function choisirFichiers({ accept = "", multiple = false } = {}) {
    return new Promise(res => {
      const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.multiple = multiple;
      i.onchange = () => res([...i.files]); i.click();
    });
  }
  async function ajouterFichiersProjet() {
    if (!FS_OK) { ui.importAjout = true; $("#importFile").click(); return; }
    try {
      const hs = await window.showOpenFilePicker({ types: FS_TYPES, multiple: true });
      let n = 0;
      for (const h of hs) n += importerDonnees(JSON.parse(await (await h.getFile()).text()));
      save(); closeModal(); ui.ecran = "projet"; render();
      toast(`📥 ${n} projet(s) ajouté(s)${fichier.dir ? " et rangé(s) dans ton dossier" : ""}`);
    } catch (e) { if (e.name !== "AbortError") toast(e.message === "format" || e instanceof SyntaxError ? "❌ Ce fichier n'est pas un fichier Cockpit Projet" : "❌ Ajout impossible"); }
  }
  function exporterProjet(p) {
    telecharger(`${nomFichierProjet(p)}.json`, contenuProjet(p), "application/json");
    toast("📤 Fichier du projet téléchargé : tu peux l'envoyer à un collègue");
  }

  // ─── Connexion / reconnexion
  async function reconnecterFichier() {
    try {
      if ((await support().requestPermission({ mode: "readwrite" })) !== "granted") { toast("🔒 Accès refusé"); return; }
      if (fichier.dir) { await chargerOuRemplir(fichier.dir); render(); toast(`✅ Dossier « ${fichier.dir.name} » reconnecté`); }
      else { await brancherFichier(fichier.handle); toast(`✅ Fichier « ${fichier.handle.name} » reconnecté`); }
    } catch (e) { console.error(e); toast("❌ Introuvable : choisis-le à nouveau"); deconnecterFichier(); }
  }
  async function deconnecterFichier() {
    fichier.handle = null; fichier.dir = null; fichier.etat = "aucun"; ecrits.clear(); nomsProjets.clear();
    try { localStorage.removeItem(CLE_STOCKAGE); await idb("del"); await idb("del", null, "dir"); } catch (e) {}
    render();
  }
  // Démarrage : chaque étape a un délai. Si le navigateur ne répond pas (cela arrive avec l'accès direct au dossier de Chrome),
  // l'appli passe par le petit serveur, qui lit le même dossier, au lieu d'afficher « Ouverture de tes données… » indéfiniment.
  let etapeInit = "";
  const DELAI_ETAPE = 6000;
  function avecDelai(promesse, etape) {
    etapeInit = etape; if (fichier.etat === "init") { const m = $("#etapeInit"); if (m) m.textContent = etape; }
    return Promise.race([promesse, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error(`« ${etape} » ne répond pas`), { name: "Delai" })), DELAI_ETAPE))]);
  }
  async function initFichier() {
    if (!DIR_OK || modeServeurVoulu()) {
      try { if (await avecDelai(brancherServeur(false), "connexion au petit serveur")) { render(); return; } } catch (e) { console.error(e); }
      if (!FS_OK) { fichier.etat = "nonsupporte"; render(); return; }
    }
    let dir = null;
    try {
      dir = DIR_OK ? await avecDelai(idb("get", null, "dir"), "lecture de la mémoire du navigateur") : null;
      if (dir) {
        if ((await avecDelai(dir.queryPermission({ mode: "readwrite" }), "vérification de l'autorisation")) === "granted") {
          ecrits.clear(); nomsProjets.clear();
          const L = await avecDelai(lireDossier(dir), "lecture du dossier");
          if (L.projets.length || L.commun) chargerDepuisDossier(L);
          fichier.dir = dir; fichier.handle = null; fichier.etat = "ok"; fichier.derniere = new Date();
          ecrireDossier().catch(e => console.error(e)); // rangement éventuel, sans bloquer l'ouverture
        } else { fichier.dir = dir; fichier.etat = "attente"; }
      } else {
        const h = await avecDelai(idb("get"), "lecture de la mémoire du navigateur"); if (!h) { fichier.etat = "aucun"; render(); return; }
        fichier.handle = h;
        if ((await avecDelai(h.queryPermission({ mode: "readwrite" }), "vérification de l'autorisation")) === "granted") { await avecDelai(lireFichier(h), "lecture du fichier"); fichier.etat = "ok"; fichier.derniere = new Date(); }
        else fichier.etat = "attente";
      }
    } catch (e) {
      console.error(e);
      fichier.handle = null; fichier.dir = null; fichier.etat = "aucun";
      // le navigateur ne répond pas : on passe par le petit serveur s'il lit le même dossier
      if (e.name === "Delai") {
        let info = null; try { const r = await fetch("/api/info", { cache: "no-store" }); if (r.ok) info = await r.json(); } catch (_) {}
        if (info && (!dir || dir.name === info.nom)) {
          try { if (await brancherServeur(true)) { render(); toast(`🖥️ Chrome ne répondait pas (${etapeInit}) : tes données sont ouvertes par le petit serveur, dans le même dossier`); return; } } catch (e2) { console.error(e2); }
        }
        ui.msgConnexion = `Le navigateur n'a pas répondu à l'étape « ${etapeInit} ». Tes données ne sont pas perdues : choisis à nouveau ton dossier${info ? ", ou utilise le dossier de l'appli" : ""}.`;
      }
    }
    render();
  }

  function vueConnexion() {
    if (fichier.etat === "init") return `<div class="connexion"><p class="muted">⏳ Ouverture de tes données… <span id="etapeInit" style="font-size:.85rem">${esc(etapeInit)}</span></p></div>`;
    if (fichier.etat === "nonsupporte") return `<div class="connexion"><span class="hero">🧭</span><h1>Cockpit Projet</h1>
      <div class="alert" style="max-width:600px;margin:16px auto">Le petit serveur de Cockpit Projet ne répond pas. Ouvre l'appli en double-cliquant sur <b>« Lancer Cockpit Projet »</b> (Mac) ou <b>« Lancer Cockpit Projet.bat »</b> (Windows), puis recharge cette page.</div></div>`;
    if (fichier.etat === "attente") return `<div class="connexion"><span class="hero">🔒</span><h1>Autoriser l'accès à tes données</h1>
      <p class="muted">${fichier.dir ? "Ton dossier" : "Ton fichier"} de données <b>${nomSupport()}</b> est mémorisé. Le navigateur demande ton accord à chaque nouvelle ouverture de l'appli.</p>
      <button class="btn" style="font-size:1.1rem;padding:12px 24px" data-act="fs-reconnect">🔓 Autoriser l'accès à ${nomSupport()}</button>
      <p class="muted" style="margin-top:16px;font-size:.88rem">ou <span class="link" data-act="fs-dossier">choisir un autre dossier</span></p></div>`;
    const cache = S.projets.length;
    if (/ Claude\//.test(navigator.userAgent) && !/[?&]test\b/.test(location.search)) return `<div class="connexion"><span class="hero">🧭</span><h1>Ouvre Cockpit Projet dans Chrome</h1>
      <p class="muted" style="max-width:620px;margin:0 auto">Tu es dans l'aperçu intégré à l'appli Claude : il ne permet pas de relier un dossier de ton Mac. Pour utiliser Cockpit Projet, double-clique sur <b>« Lancer Cockpit Projet »</b> dans le dossier de l'appli : il l'ouvre dans Chrome.</p></div>`;
    return `<div class="connexion"><span class="hero">📁</span><h1>Où ranger tes projets ?</h1>
      ${ui.msgConnexion ? `<div class="alert" style="max-width:620px;margin:0 auto 16px">${esc(ui.msgConnexion)}</div>` : ""}
      <p class="muted" style="max-width:620px;margin:0 auto 20px">Cockpit Projet enregistre tes données dans des fichiers sur ton poste : <b>un fichier par projet</b> dans le dossier de ton choix, plus <code>${COMMUN}</code> pour l'annuaire et les jours fériés. Conseil : crée un dossier <b>Documents › Cockpit Projet</b>.</p>
      ${DIR_OK ? `<button class="btn" style="font-size:1.1rem;padding:12px 24px" data-act="fs-dossier">📁 Choisir un dossier</button>
        <p class="muted" style="font-size:.88rem;margin-top:12px">Dossier vide : ${cache ? `tes ${cache} projet(s) déjà présents dans ce navigateur y seront rangés` : "tu pourras y créer ton premier projet"}. Dossier Cockpit Projet existant : ses projets s'ouvrent.</p>` : ""}
      <p style="margin-top:14px"><button class="btn ghost" data-act="fs-serveur">🖥️ Utiliser le dossier de l'appli</button></p>
      <p class="muted" style="font-size:.84rem;max-width:560px;margin:4px auto 0">Fonctionne dans tous les navigateurs (Safari, Firefox, Chrome…) : les données sont lues et écrites par le petit serveur lancé avec « Lancer Cockpit Projet ».</p>
      <details class="store-ancien" style="max-width:560px;margin:22px auto 0;text-align:left"><summary>📄 Ancien mode : tout dans un seul fichier</summary>
        <p class="muted">Tous les projets dans un même fichier <code>.json</code> (une ancienne sauvegarde, par exemple).</p>
        <div class="row"><button class="btn ghost small" data-act="fs-open">Ouvrir un fichier de données</button><button class="btn ghost small" data-act="fs-create">Créer un fichier de données</button></div>
      </details></div>`;
  }

  function ouvrirStockage() {
    const nom = nomSupport(); const quoi = fichier.dir ? "le dossier" : "le fichier";
    const etat = {
      ok: `<div class="store-state ok">${fichier.dir ? "📁" : "📄"} Tes données sont enregistrées dans ${quoi} <b>${nom}</b>${fichier.dir ? ` : un fichier par projet (${S.projets.length}) + <code>${COMMUN}</code>` : ""}${fichier.derniere ? ` · dernier enregistrement à ${fichier.derniere.toLocaleTimeString(localeTag())}` : ""}.</div>`,
      ecriture: `<div class="store-state ok">⏳ Enregistrement en cours dans ${quoi} <b>${nom}</b>…</div>`,
      attente: `<div class="store-state warn">🔒 ${fichier.dir ? "Le dossier" : "Le fichier"} <b>${nom}</b> est mémorisé, mais le navigateur demande ton accord pour y accéder à nouveau.</div>`,
      erreur: `<div class="store-state warn">⚠️ La dernière écriture dans ${quoi} <b>${nom}</b> a échoué. Choisis-le à nouveau.</div>`,
      aucun: "",
    }[fichier.etat];
    const p = proj();
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">💾 Où sont mes données ?</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${etat}
        ${fichier.etat === "attente" ? `<button class="btn" data-act="fs-reconnect">🔓 Autoriser l'accès à ${nom}</button>` : ""}
        ${fichier.dir?.serveur ? `<div class="store-state ok">🖥️ Mode « dossier de l'appli » : le petit serveur local lit et écrit tes données dans <b>${esc(fichier.dir.complet || fichier.dir.name)}</b>. Ce mode fonctionne dans tous les navigateurs ; ouvre la même adresse dans Safari ou Chrome, tu retrouves les mêmes projets.</div>` : ""}
        ${FS_OK ? `
          ${DIR_OK ? `<div class="panel store-choix ${fichier.dir && !fichier.dir.serveur ? "actif" : ""}">
            <h3>📁 Un fichier par projet <span class="pill ok">recommandé</span></h3>
            <p class="muted">Choisis un dossier sur ton poste (conseil : Documents › Cockpit Projet ; sur Mac, Chrome peut refuser un dossier OneDrive synchronisé). Chaque projet y a son fichier, nommé avec son code et son nom, plus <code>${COMMUN}</code> pour l'annuaire et les jours fériés. Un projet supprimé part dans le sous-dossier <code>corbeille</code>.</p>
            ${fichier.dir && nomsProjets.size ? `<div class="store-liste">${[...nomsProjets.values()].sort().map(n => `<div>📄 ${esc(n)}</div>`).join("")}<div class="muted">📄 ${COMMUN}</div></div>` : ""}
            <div class="row">
              <button class="btn" data-act="fs-dossier">${fichier.dir ? "Changer de dossier" : fichier.handle ? "Répartir mes projets dans un dossier" : "Choisir un dossier"}</button>
              <button class="btn ghost" data-act="fs-ajout-projet">📥 Ajouter un projet</button>
              ${fichier.dir?.serveur ? "" : `<button class="btn ghost" data-act="fs-serveur">🖥️ Utiliser le dossier de l'appli</button>`}
            </div>
            ${fichier.handle ? `<p class="muted" style="font-size:.84rem;margin:8px 0 0">Ton fichier actuel <b>${nom}</b> ne sera pas modifié : il servira de sauvegarde.</p>` : ""}
          </div>` : ""}
          <details class="store-ancien" ${fichier.handle ? "open" : ""}><summary>📄 Tout dans un seul fichier (ancien mode)</summary>
            <p class="muted">Tous les projets dans un même fichier <code>.json</code>.</p>
            <div class="row"><button class="btn ghost small" data-act="fs-create">Créer un fichier de données</button><button class="btn ghost small" data-act="fs-open">Ouvrir un fichier de données</button></div>
          </details>`
        : `<div class="panel store-choix actif"><h3>🖥️ Dossier de l'appli</h3><p class="muted">Dans ce navigateur, c'est le petit serveur local qui enregistre tes données, un fichier par projet. Pour ajouter un projet reçu d'un collègue :</p><div class="row"><button class="btn ghost" data-act="fs-ajout-projet">📥 Ajouter un projet</button></div></div>`}
        <div class="panel" style="box-shadow:none;background:#f6f5fb">
          <h3>🧳 Copies et partage</h3>
          <p class="muted">Télécharge une copie de toutes tes données, ou le fichier d'un seul projet pour l'envoyer à un collègue.</p>
          <div class="row">
            <button class="btn small ghost" data-act="export">⬇️ Copie de tous les projets</button>
            ${p ? `<button class="btn small ghost" data-act="fs-export-projet">📤 Fichier du projet « ${esc(tronque(p.nom, 28))} »</button>` : ""}
            <button class="btn small ghost" data-act="import">⬆️ Importer une copie</button>
          </div>
        </div>
      </div>`);
  }
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const today = () => new Date().toISOString().slice(0, 10);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const proj = () => S.projets.find(p => p.id === S.actif) || null;
  const findRisk = id => proj()?.risques.find(r => r.id === id);
  const crit = r => r.critForce || r.p * r.g;
  const niveau = c => c >= 9 ? "critique" : c >= 6 ? "eleve" : c >= 3 ? "modere" : "faible";
  const NIV_NOM = { faible: "Faible", modere: "Modéré", eleve: "Élevé", critique: "Critique" };
  const numero = r => proj().risques.indexOf(r) + 1;
  const fmtDate = d => d ? new Date(d + "T00:00").toLocaleDateString(localeTag(), { day: "2-digit", month: "short", year: "numeric" }) : "";

  // ═══════════════ Projets
  function creerProjet(data) {
    const p = normaliserProjet({ id: uid(), creeLe: today(), risques: [], etapes: etapesDefaut("timeline"), ...data });
    S.projets.push(p); S.actif = p.id; save();
    return p;
  }
  // ─── Reprendre ce qui sert encore d'un projet existant (équipe, risques, réunions, tolérances, RACI)
  const REPRISES = [["equipe", "L'équipe (interlocuteurs et rôles)"], ["risques", "Les risques et leurs actions, remis à zéro"], ["reunions", "Le planning et les réunions, avec leurs règles (même méthode, recalés sur les nouvelles dates)"], ["tolerance", "Les seuils de tolérance"], ["raci", "La matrice RACI"]];
  function reprendreDepuis(p, src, quoi) {
    const t = today(); const ids = new Map();
    if (quoi.equipe) p.interlocuteurs = (src.interlocuteurs || []).filter(i => personne(i.personneId)).map(i => { const n = { ...JSON.parse(JSON.stringify(i)), id: uid() }; ids.set(i.id, n.id); return n; });
    if (quoi.risques) p.risques = (src.risques || []).map(r => ({
      id: uid(), refId: r.refId || null, cat: r.cat, titre: r.titre, description: r.description || "", impact: r.impact || "",
      p: r.p, g: r.g, critForce: null, statut: "identifie", responsable: r.responsable || "", revue: "", notes: "",
      actions: (r.actions || []).map(a => ({ id: uid(), texte: a.texte, responsable: a.responsable || "", echeance: "", fait: false, creeLe: t })),
      initial: { p: r.p, g: r.g, c: r.p * r.g }, creeLe: t, historique: [{ date: t, p: r.p, g: r.g }] }));
    if (quoi.tolerance && src.tolerance) p.tolerance = JSON.parse(JSON.stringify({ ...src.tolerance, escalades: {}, vu: {} }));
    if (quoi.raci && src.raci?.activites?.length) {
      const A = src.raci.activites.map(a => ({ ...a, id: uid() })); const cells = {};
      src.raci.activites.forEach((a, k) => { const c = src.raci.cells?.[a.id]; if (!c) return; const n = {}; Object.entries(c).forEach(([iid, v]) => { if (ids.has(iid)) n[ids.get(iid)] = v; }); cells[A[k].id] = n; });
      p.raci = { ...JSON.parse(JSON.stringify(src.raci)), activites: A, cells };
    }
    const spl = src.planning;
    if (quoi.reunions && spl?.methode && !p.planning?.methode) { try { initPlanning(p, spl.methode, spl.sprint?.duree || 2); } catch (e) { console.warn("Reprise du planning :", e); } }
    const pl = p.planning;
    if (quoi.reunions && pl?.methode && spl?.methode === pl.methode) {
      if (spl.types) pl.types = JSON.parse(JSON.stringify(spl.types));
      if (spl.sprint) pl.sprint = { ...spl.sprint };
      try { genererPlanning(p, pl); } catch (e) { console.warn("Reprise des réunions :", e); }
    }
  }
  const personne = id => S.annuaire.find(x => x.id === id);
  // monogramme du projet (thème Sobre, où les emojis sont retirés) : le code, sinon les initiales du nom
  const monoProjet = p => (p.code || (p.nom || "P").split(/[\s'’-]+/).filter(w => w.length > 2 || /^[A-Z0-9]/.test(w)).map(w => w[0]).join("")).toUpperCase().slice(0, 4) || "P";
  const fmtMontant = b => b && b.montant !== "" && b.montant != null ? `${new Intl.NumberFormat(localeTag()).format(+b.montant)} ${UNITES[b.unite] || ""}` : "";
  // Avancement calendaire : part du temps écoulé entre début et fin
  function avancementTemps(p) {
    if (!p.dateDebut || !p.dateFin || p.dateFin <= p.dateDebut) return null;
    const d0 = new Date(p.dateDebut), d1 = new Date(p.dateFin), t = new Date(today());
    const pct = Math.max(0, Math.min(1, (t - d0) / (d1 - d0)));
    return { pct, restants: Math.round((d1 - t) / 864e5), total: Math.round((d1 - d0) / 864e5) };
  }
  const statsRisques = p => {
    const ouverts = p.risques.filter(r => !CLOS.has(r.statut));
    const actions = p.risques.flatMap(r => r.actions.map(a => ({ a, r })));
    return { ouverts, critiques: ouverts.filter(r => crit(r) >= 6), retard: actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance < today()) };
  };
  const nomRole = (p, role) => p.interlocuteurs.filter(i => i.role === role).map(i => personne(i.personneId)?.nom).filter(Boolean).join(", ");

  function ajouterDepuisRef(refId) {
    const p = proj(); const ref = REF[refId];
    if (!p || !ref) return;
    const r = {
      id: uid(), refId, cat: ref.cat, titre: ref.titre, description: ref.description, impact: ref.impact,
      p: ref.p, g: ref.g, critForce: null, statut: "identifie", responsable: "", revue: "", notes: "",
      actions: [], initial: { p: ref.p, g: ref.g, c: ref.p * ref.g }, creeLe: today(),
      historique: [{ date: today(), p: ref.p, g: ref.g }],
    };
    p.risques.push(r); save();
    toast(`${CAT[ref.cat].emoji} « ${ref.titre} » ajouté au projet`);
    return r;
  }

  function ajouterProbleme() {
    const p = proj(); if (!p) return;
    const r = { id: uid(), refId: null, cat: "orga", titre: "", description: "", impact: "", p: 3, g: 2, critForce: null, statut: "survenu", avereLe: today(), imprevu: true,
      responsable: "", revue: "", notes: "", actions: [], initial: { p: 3, g: 2, c: 6 }, creeLe: today(), historique: [{ date: today(), p: 3, g: 2 }] };
    p.risques.push(r); save(); ouvrirRisque(r.id);
  }
  // Registre des problèmes : les risques avérés, ouverts puis résolus
  function vueProblemes() {
    const p = proj(); const t = today();
    const L = p.risques.filter(estProbleme); const ouverts = L.filter(r => !r.resoluLe).sort((a, b) => crit(b) - crit(a)); const resolus = L.filter(r => r.resoluLe).sort((a, b) => b.resoluLe.localeCompare(a.resoluLe));
    const carte = r => { const A = r.actions; const f = A.filter(x => x.fait).length; const retard = A.filter(x => !x.fait && x.echeance && x.echeance < t).length;
      return `<div class="pb-carte ${r.resoluLe ? "resolu" : ""}" data-act="open" data-id="${r.id}">
        <div class="pb-tete"><span class="pb-ico">${r.resoluLe ? "✅" : "💥"}</span><div style="flex:1;min-width:0"><b>${r.imprevu ? "" : `R${numero(r)} · `}${esc(r.titre || "Problème sans titre")}</b>
          <div class="muted" style="font-size:.8rem">${CAT[r.cat]?.emoji || ""} ${esc(CAT[r.cat]?.nom || "")} · ${r.imprevu ? "imprévu" : "risque avéré"}${r.avereLe ? ` le ${fmtJM(r.avereLe)}` : ""}${r.resoluLe ? ` · résolu le ${fmtJM(r.resoluLe)}` : r.avereLe ? ` · ouvert depuis ${diffJ(r.avereLe, t)} j` : ""}</div></div>
          <span class="pill ${crit(r) >= 6 ? "danger" : "warn"}">Gravité ${r.g}/3</span></div>
        ${r.impact ? `<div class="pb-impact">${esc(r.impact)}</div>` : ""}
        <div class="row" style="gap:10px;font-size:.82rem"><span>🛠️ Plan de résolution : ${A.length ? `${f}/${A.length} action(s)` : "aucune action"}</span>${retard ? `<span class="txt-danger">⏰ ${retard} en retard</span>` : ""}<span class="spacer"></span>${r.responsable ? `<span class="muted">👤 ${esc(r.responsable)}</span>` : ""}</div>
      </div>`; };
    return `
      <div class="toolbar"><h2 style="margin:0">⚠️ Problèmes</h2><span class="muted">risques avérés et problèmes imprévus</span><span class="spacer"></span><button class="btn small" data-act="pb-nouveau">＋ Problème</button></div>
      <div class="hf-tiles">
        <div class="${ouverts.length ? "danger" : ""}"><span>💥 Ouverts</span><b>${ouverts.length}</b><small>${ouverts.filter(r => crit(r) >= 6).length} grave(s)</small></div>
        <div><span>✅ Résolus</span><b>${resolus.length}</b><small>depuis le début du projet</small></div>
        <div><span>⏱️ Durée moyenne</span><b>${resolus.filter(r => r.avereLe).length ? Math.round(resolus.filter(r => r.avereLe).reduce((n, r) => n + diffJ(r.avereLe, r.resoluLe), 0) / resolus.filter(r => r.avereLe).length) + " j" : "—"}</b><small>pour résoudre un problème</small></div>
      </div>
      ${ouverts.length ? `<section class="panel" style="margin-bottom:14px"><h3>💥 À résoudre <span class="pill soft">${ouverts.length}</span></h3><div class="pb-grille">${ouverts.map(carte).join("")}</div></section>`
        : `<div class="empty"><span class="big">🌤️</span>Aucun problème ouvert. Quand un risque se produit, ouvre-le et coche « Risque avéré ». Un problème que personne n'avait prévu ? <span class="link" data-act="pb-nouveau">＋ Problème</span></div>`}
      ${resolus.length ? `<section class="panel"><h3>✅ Résolus <span class="pill soft">${resolus.length}</span></h3><div class="pb-grille">${resolus.map(carte).join("")}</div></section>` : ""}`;
  }
  function ajouterPerso() {
    const p = proj(); if (!p) return;
    const r = {
      id: uid(), refId: null, cat: "orga", titre: "", description: "", impact: "",
      p: 2, g: 2, critForce: null, statut: "identifie", responsable: "", revue: "", notes: "",
      actions: [], initial: { p: 2, g: 2, c: 4 }, creeLe: today(), historique: [{ date: today(), p: 2, g: 2 }],
    };
    p.risques.push(r); save();
    ouvrirRisque(r.id);
  }

  function supprimerRisque(id) {
    const p = proj(); const r = findRisk(id); if (!r) return;
    if (r.actions.length && !confirm(`Supprimer « ${r.titre || "ce risque"} » et ses ${r.actions.length} action(s) ?`)) return false;
    p.risques = p.risques.filter(x => x.id !== id); save();
    toast("🗑️ Risque retiré du projet");
    return true;
  }

  function setPG(r, p, g) {
    if (r.p === p && r.g === g) return;
    r.p = p; r.g = g;
    r.historique = r.historique || [];
    const last = r.historique[r.historique.length - 1];
    if (last && last.date === today()) { last.p = p; last.g = g; } else r.historique.push({ date: today(), p, g });
    save();
  }

  // ═══════════════ Rendu global
  function render() { GRAPHES = {}; try { window.I18N?.setUserData?.(S); } catch (_) {} renderBrut(); try { ajusterGraphes(); } catch (e) { console.warn(e); } try { plierSections(); plierAides(); } catch (e) { console.error(e); } try { accueilSession(); } catch (_) {} try { if (estEss()) esSansEmojis(document.querySelector("main")); } catch (e) { console.warn(e); } try { marquerLexique(document.querySelector("main")); if (ui.essPage === "lexique") filtrerLexique(); } catch (e) { console.warn(e); } }
  // ─── Thème « À l'essentiel » : pas d'emoji. Ceux qui portent une information (météo, couleur, fait / pas fait) deviennent des pastilles ou des coches ; les autres disparaissent.
  const ES_EMO_SENS = { "☀": ["meteo soleil", "Tout va bien"], "⛅": ["meteo nuage", "Points d'attention"], "🌧": ["meteo pluie", "Difficultés"], "⛈": ["meteo orage", "Situation critique"],
    "🔴": ["pt rouge", "Rouge"], "🟠": ["pt orange", "Orange"], "🟡": ["pt jaune", "Jaune"], "🟢": ["pt vert", "Vert"], "🔵": ["pt bleu", "Bleu"], "⚪": ["pt gris", "Gris"], "✅": ["ok", "Fait"], "❌": ["ko", "Non"], "⛔": ["ko", "Non"] };
  const ES_EMO_GARDE = new Set(["↗", "↘", "↑", "↓", "→", "←", "✓", "✔", "↺", "↻", "⤓", "▲", "▼", "◆", "◇", "©", "®", "™"]);
  const RE_EMO = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*\uFE0F?/gu;
  // bouton qui ne contenait qu'un emoji : on lui donne un mot pour qu'il ne devienne pas vide
  const ES_EMO_MOT = { "✏": "Modifier", "🗑": "Supprimer", "📋": "Copier", "📎": "Fichier", "🖨": "Imprimer", "👁": "Voir", "⬇": "Télécharger", "📂": "Ouvrir", "📊": "Exporter", "🔍": "Chercher", "➕": "Ajouter", "🔒": "Verrouillé", "🔓": "Déverrouillé", "⚙": "Réglages", "ℹ": "Infos", "💾": "Enregistrer", "📷": "Capture", "🔗": "Lien" };
  function esSansEmojis(root) {
    if (!root) return;
    const seuls = [...root.querySelectorAll("button, a, [role=button]")].filter(b => !b.closest(".es-garde-emoji") && !b.querySelector("svg, img, .es-ico, .es-emo") && b.textContent.trim() && !b.textContent.replace(RE_EMO, "").replace(/[\uFE0F\u200D\s]/g, "").length)
      .map(b => [b, [...b.textContent.trim()][0]]); RE_EMO.lastIndex = 0;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement?.closest("textarea, script, style, [contenteditable], .es-garde-emoji") ? NodeFilter.FILTER_REJECT : RE_EMO.test(n.nodeValue) ? (RE_EMO.lastIndex = 0, NodeFilter.FILTER_ACCEPT) : NodeFilter.FILTER_SKIP });
    const L = []; let n; while ((n = w.nextNode())) L.push(n);
    L.forEach(n => {
      const txt = n.nodeValue; RE_EMO.lastIndex = 0; const frag = document.createDocumentFragment(); let i = 0, m, change = false;
      while ((m = RE_EMO.exec(txt))) {
        const e = m[0]; const base = e.replace(/[\uFE0F\u200D]/g, "").slice(0, 2); const cle = [...e][0];
        if (ES_EMO_GARDE.has(cle)) continue;
        change = true; frag.append(txt.slice(i, m.index)); i = m.index + e.length;
        const sens = ES_EMO_SENS[cle] || ES_EMO_SENS[base];
        if (sens) { const sp = document.createElement("span"); sp.className = "es-emo " + sens[0]; sp.setAttribute("role", "img"); sp.setAttribute("aria-label", sens[1]); sp.title = sens[1]; frag.append(sp); }
        else if (txt[i] === " " && (m.index === 0 || txt[m.index - 1] === " ")) i++;
      }
      if (!change) return; frag.append(txt.slice(i)); n.replaceWith(frag);
    });
    seuls.forEach(([b, e]) => { if (b.textContent.trim() || b.querySelector(".es-emo")) return;
      const mot = ES_EMO_MOT[e] || (b.getAttribute("aria-label") || b.title || "").split(/[ (:«]/)[0]; if (mot) { b.textContent = mot; b.classList.remove("icon"); b.classList.add("es-mot"); } });
  }
  function renderBrut() {
    if (ui.module === "cr") { ui.module = "instances"; ui.vueInst = "reunions"; } // ancien onglet mémorisé
    try { syncTheme(); } catch (e) {} // (au tout premier affichage, le module des thèmes n'est pas encore chargé)
    renderProjectBar();
    renderTabs();
    try { renderEtapes(); } catch (e) { console.error(e); }
    try { renderEssNav(); if (estEss()) { $("#etapes").innerHTML = ""; renderEssTabs(); } } catch (e) { console.error(e); }
    const main = $("#main");
    if (!connecte()) { main.innerHTML = vueConnexion(); return; }
    let banniere = fichier.etat === "erreur" ? `<div class="store-banner">⚠️ Le dernier enregistrement dans ${fichier.dir ? "ton dossier" : "ton fichier"} <b>${nomSupport()}</b> a échoué. <button class="btn small" data-act="stockage">Voir mes données</button></div>` : fichier.etat === "attente" ? `<div class="store-banner">🔒 ${fichier.dir ? "Ton dossier" : "Ton fichier"} de données <b>${nomSupport()}</b> est prêt, mais le navigateur demande ton accord pour y accéder. <button class="btn small" data-act="fs-reconnect">🔓 Autoriser l'accès</button></div>` : "";
    remplirListePersonnes();
    if (estEss()) { try { banniere += esCritGuide(); } catch (e) { console.error(e); } }
    if (proj()?.planning) { etendre(proj()); if (syncTaches(proj())) save(); }
    try { if (proj() && photoSemaine(proj())) save(); } catch (e) { console.error(e); }
    if (ui.ecran === "annuaire") { main.innerHTML = banniere + vueAnnuaire(); return; }
    if (ui.ecran === "reglages") { main.innerHTML = banniere + vueReglages(); return; }
    if (!S.projets.length) { main.innerHTML = banniere + vueBienvenue(); return; }
    if (estEss()) { let v = null; try { v = vueEss(); } catch (e) { console.error(e); } if (v != null) { main.innerHTML = banniere + v; return; } }
    if (ui.ecran === "portefeuille" || !proj()) { main.innerHTML = banniere + vuePortefeuille(); return; }
    if (estEss()) { try { banniere += esEnteteRef(proj()); } catch (e) { console.error(e); } }
    if (ui.module === "risques") {
      const fn = { dashboard: vueDashboard, catalogue: vueCatalogue, registre: vueRegistre, matrice: vueMatrice, problemes: vueProblemes, actions: vueActions, copil: vueCopil }[ui.vue] || vueDashboard;
      if (estEss() && ["matrice", "dashboard"].includes(ui.vue)) { if (ui.vue === "dashboard") { ui.vue = "matrice"; ui.esComplet = { ...(ui.esComplet || {}), risques: true }; } main.innerHTML = banniere + vueEsMatrice(proj()); return; }
      main.innerHTML = banniere + fn();
      if (ui.vue === "catalogue") { renderCatList(); initChips(); }
      return;
    }
    const fn = { cockpit: () => ui.vueCk === "sante" ? vueSante(proj()) : ui.vueCk === "coach" ? vueCoach(proj()) : ui.vueCk === "flash" ? vueFlash() : ui.vueCk === "tendances" ? vueTendances(proj()) : ui.vueCk === "journal" ? vueJournalBord(proj()) : vueCockpit(), livrables: vueLivrables, retex: vueRetex, identite: vuePartiesPrenantes, conduite: vueConduite, cr: vueModuleCR, planif: vuePlanif, instances: vueInstances, decisions: vueDecisionsModule, budget: vueBudget, parties: vuePartiesPrenantes, backlog: vueBacklog, qualite: vueQualite, formation: vueFormation, mco: vueMco }[moduleActif(proj(), ui.module) ? ui.module : "cockpit"] || vueAVenir;
    main.innerHTML = banniere + fn();
    if (ui.module === "planif" && ui.vuePlanif === "frise" && ui.allerAujourdhui) {
      ui.allerAujourdhui = false;
      requestAnimationFrame(() => $("#friseToday")?.scrollIntoView({ block: "center" }));
    }
  }
