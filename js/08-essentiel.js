// Cockpit Projet · 08-essentiel.js : Thèmes et structure « À l'essentiel » (navigation, pages Ma mission, Santé, Aujourd'hui…), lexique, revue, exemples, messages, estimation.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════ Thèmes : intermédiaire (par défaut), sobre, fun
  // Le choix est enregistré dans _commun.json (S.theme) et recopié dans le navigateur pour s'appliquer dès l'ouverture.
  const THEMES = {
    essentiel: { nom: "À l'essentiel", emoji: "", desc: "Épuré et guidé : menu bleu nuit, une seule liste de priorités, la couleur réservée aux écarts, sans animation.", key: "essential" },
    chill: { nom: "Chill", emoji: "", desc: "Doux et reposant : menu clair vert sauge, fond sauge, sable et lavande, titres en serif douce, transitions lentes.", key: "calm" },
    fun: { nom: "Fun", emoji: "", desc: "Coloré et dynamique : menu indigo, accents corail, soleil et turquoise, boutons qui rebondissent et confettis quand une tâche est faite.", key: "playful" },
  };
  const CLE_THEME = "cockpit-theme";
  let themeApplique = null;
  const themeVoulu = () => { let t = S.theme; if (!t) { try { t = localStorage.getItem(CLE_THEME); } catch (e) {} } return THEMES[t] ? t : "essentiel"; }; // les anciens thèmes (Intermédiaire, Sobre) reviennent à « À l'essentiel »
  const brandOrigine = $(".brand")?.innerHTML;
  function syncTheme() {
    const t = themeVoulu(); if (t === themeApplique) return;
    const avant = themeApplique; themeApplique = t;
    const h = document.documentElement;
    // les trois thèmes partagent la structure d'« À l'essentiel » ; Chill et Fun n'en changent que les couleurs et les animations
    h.classList.remove("theme-sobre", "theme-fun"); h.classList.add("theme-essentiel"); h.classList.toggle("theme-chill", t === "chill"); h.classList.toggle("theme-vif", t === "fun");
    if (!avant) { ui.essGlobal = "aujourdhui"; ui.essMine = true; ui.essPage = "etat"; ui.essNav = "sante"; } // (au chargement, le menu n'est pas encore défini)
    if (!DEMO_MODE) try { localStorage.setItem(CLE_THEME, t); } catch (e) {}
    const police = { fun: ["policeFun", "Nunito:wght@600;700;800"], chill: ["policeChill", "Lora:wght@500;600"] }[t];
    if (police && !$("#" + police[0])) { const l = document.createElement("link"); l.id = police[0]; l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${police[1]}&display=swap`; document.head.appendChild(l); }
    sansEmojis(document.body);
  }
  function choisirTheme(t) {
    if (!THEMES[t]) return;
    S.theme = t; save(); render();
    toast(window.I18N.t(`theme.toast.${THEMES[t].key}`));
    if (t === "fun") setTimeout(() => confettis(innerWidth / 2, 140), 150);
  }
  // ── Thème sobre : les emojis décoratifs disparaissent ; ceux qui servent d'icône seule (🗑️, 🔒, ⚙️…) restent, en gris
  const RX_EMO = /(?:[0-9#*]️?⃣|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*)️?/gu;
  const RX_EMO1 = new RegExp(RX_EMO.source, "u");
  const HORS_EMO = "textarea, input, select, script, style, .meteo-pick, .fl-meteo, .cap-lb, .project-emoji[data-mono]";
  function sansEmojis(racine) {
    if (!racine || !themeApplique) return;
    if (racine.nodeType === 3) { traiterEmo(racine); return; }
    if (racine.nodeType !== 1) return;
    if (racine.closest?.(HORS_EMO) && racine.tagName !== "SELECT") return;
    const tw = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, { acceptNode: n => RX_EMO1.test(n.data) ? 1 : 3 });
    const L = []; while (tw.nextNode()) L.push(tw.currentNode);
    L.forEach(traiterEmo);
  }
  function traiterEmo(n) {
    const par = n.parentElement; if (!par || (par.closest(HORS_EMO) && par.tagName !== "OPTION")) return;
    if (!RX_EMO1.test(n.data)) return;
    const reste = n.data.replace(RX_EMO, "");
    // l'emoji est décoratif s'il accompagne un libellé (dans le même bouton, onglet, titre, ligne…)
    const bloc = par.closest("button, a, label, h1, h2, h3, h4, li, td, th, option, summary, p, .pill, .chip, .tab, .subtab, .row, .kv") || par;
    const texteAutour = (bloc.textContent || "").replace(RX_EMO, "").trim();
    if (reste.trim() || texteAutour) n.data = reste.replace(/^\s+/, par.firstChild === n ? "" : " ").replace(/\s{2,}/g, " ");
    else par.classList.add("emo-seul");
  }
  new MutationObserver(ms => { if (!themeApplique) return; ms.forEach(m => m.addedNodes.forEach(sansEmojis)); }).observe(document.body, { childList: true, subtree: true });
  // ── Thème fun : confettis quand on coche une action ou qu'une réunion est réalisée
  function confettis(x, y) {
    const couleurs = ["#ff5d8f", "#ffb703", "#06d6a0", "#4cc9f0", "#9b5de5", "#f15bb5", "#fb8500"];
    for (let i = 0; i < 46; i++) {
      const c = document.createElement("i"); c.className = "confetti";
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 220;
      c.style.cssText = `left:${x}px;top:${y}px;background:${couleurs[i % couleurs.length]};--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v - 160}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 60}ms`;
      document.body.appendChild(c); setTimeout(() => c.remove(), 1400);
    }
  }
  document.addEventListener("click", e => {
    if (themeApplique !== "fun") return;
    const el = e.target.closest?.("[data-act]"); if (!el) return;
    const a = el.dataset.act;
    if ((["dc-fait", "aj-fait", "es-fait", "es-coach-fait"].includes(a) && !el.classList.contains("on") && el.getAttribute("aria-pressed") !== "true" && el.getAttribute("aria-checked") !== "true") || (a === "cr-diffuse" && /réalisée/.test(el.textContent) && !/Repasser/.test(el.textContent)) || (a === "cr-preparee" && /marquer/.test(el.textContent)) || (a === "tache-fait" && !el.classList.contains("on")))
      confettis(e.clientX, e.clientY);
  }, true);
  document.addEventListener("click", e => { const el = e.target.closest?.("[data-act=rg-theme]"); if (el) choisirTheme(el.dataset.id); });
  syncTheme();
  function blocThemes() {
    const t = themeVoulu();
    const apercu = k => `<div class="th-apercu th-${k}"><div class="th-barre"><span></span><i></i><i></i></div><div class="th-corps"><b></b><em></em><em></em><span class="th-btn">${window.I18N.t("theme.preview.apply")}</span></div></div>`;
    return `<section class="panel" style="margin-bottom:16px"><h3 style="margin:0 0 4px">${window.I18N.t("settings.appearance.title")}</h3>
      <div class="muted" style="font-size:.88rem;margin-bottom:12px">${window.I18N.t("settings.appearance.help")}</div>
      <div class="th-grille">${Object.entries(THEMES).map(([k, x]) => `
        <button class="th-carte ${t === k ? "on" : ""}" data-act="rg-theme" data-id="${k}" aria-pressed="${t === k}">
          ${apercu(k)}
          <span class="th-nom">${window.I18N.t(`theme.name.${x.key}`)}${k === "essentiel" ? ` <span class="muted" style="font-weight:500">· ${window.I18N.t("theme.default")}</span>` : ""}${k !== "essentiel" && t !== k ? ` <span class="pill soft">${window.I18N.t("theme.new")}</span>` : ""}${t === k ? ` <span class="pill ok">${window.I18N.t("theme.current")}</span>` : ""}</span>
          <span class="th-desc">${window.I18N.t(`theme.description.${x.key}`)}</span>
        </button>`).join("")}</div></section>`;
  }
  // ═══════════════ Thème « À l'essentiel » : navigation par questions, une seule liste de priorités, couleur réservée aux écarts
  // Le thème change l'apparence ET la navigation : barre latérale (#esNav) à la place des bandeaux d'étapes, d'onglets et de l'en-tête.
  // Les pages de pilotage (Aujourd'hui, Où en est le projet ?, Ce qui ne va pas, Mes actions, Étape, Préparer & informer) sont propres au thème ;
  // les pages du référentiel réutilisent les vues existantes, précédées d'un titre qui dit ce qui compte.
  // tous les thèmes (À l'essentiel, Chill, Fun) ont la structure « À l'essentiel »
  function estEss() { try { return !!themeApplique; } catch (_) { return false; } }
  Object.assign(ui, { essNav: "sante", essPage: "etat", essMine: true, essEtapeMenu: null, essEtapeVue: null, essPasses: false, essPlus: null, essGlobal: "aujourdhui", essLance: false, esVital: null, esFiltre: "tout" });

  // Icônes au trait (monochromes, sans emojis)
  const ES_ICO = {
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/>',
    pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    euro: '<path d="M4 10h12M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
    scale: '<path d="M12 3v18M7 21h10M3 7h18"/><path d="m6 7-3 7a3 3 0 0 0 6 0z"/><path d="m18 7-3 7a3 3 0 0 0 6 0z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>', chevU: '<path d="m18 15-6-6-6 6"/>', chevR: '<path d="m9 18 6-6-6-6"/>',
    school: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    flask: '<path d="M9 2h6M10 2v7L4 20a1 1 0 0 0 .9 1.5h14.2A1 1 0 0 0 20 20l-6-11V2"/><path d="M7 15h10"/>',
    kanban: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>',
    board: '<path d="M2 3h20M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3M7 21l5-5 5 5"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    done: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    now: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
    error: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
    rain: '<path d="M20 16.6A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><path d="M8 19v2M8 13v2M16 19v2M16 13v2M12 21v2M12 15v2"/>',
    storm: '<path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"/><path d="m13 12-3 5h4l-3 5"/>',
  };
  const esIco = (n, cls = "") => `<svg class="es-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ES_ICO[n] || ES_ICO.circle}</svg>`;

  // Entrées du menu. pages : [libellé, module, sous-page] ; « mine » = page propre au thème
  // [libellé, module, sous-page, (sous-pages rattachées au même onglet)]
  const ES_PILOT = [
    { id: "sante", nom: "Santé du projet", ico: "pulse", pages: [["Synthèse", "mine", "etat"], ["Écarts à traiter", "mine", "alertes"], ["Tendances", "cockpit", "tendances"]] },
    { id: "actions", nom: "Mes actions", ico: "check", pages: [["À faire", "mine", "actions"]] },
    { id: "etape", nom: "Ma mission", ico: "flag", pages: [["Ma mission", "mine", "etape"], ["Journal de bord", "cockpit", "journal"], ["Charge", "identite", "charge"]] },
    { id: "informer", nom: "Préparer & informer", ico: "megaphone", pages: [["À préparer", "mine", "informer"], ["Revue de la semaine", "mine", "revue"], ["Messages difficiles", "mine", "messages"], ["Copil", "instances", "copil", ["diapos"]], ["Flash report", "cockpit", "flash"], ["Préparer le kick-off", "instances", "kickoff"], ["Diapos kick-off", "instances", "kdiapos"]] },
  ];
  const ES_REF = [
    { id: "planning", nom: "Planning & réunions", ico: "calendar", pages: [["Frise du projet", "planif", "hfrise", ["frise"]], ["Jalons & phases", "planif", "jalons"], ["Sprints", "planif", "sprints"], ["Réunions & comptes rendus", "instances", "reunions"]] },
    { id: "risques", nom: "Risques & problèmes", ico: "shield", pages: [["Matrice", "risques", "matrice", ["dashboard"]], ["Registre", "risques", "registre"], ["Problèmes", "risques", "problemes"], ["Catalogue", "risques", "catalogue"]] },
    { id: "budget", nom: "Budget", ico: "euro", pages: [["Suivi", "budget", ""]] },
    { id: "decisions", nom: "Décisions & changements", ico: "scale", pages: [["Journal des décisions", "decisions", "decisions"], ["Demandes de changement", "decisions", "changements"], ["Choix de solution", "decisions", "choix"]] },
    { id: "livrables", nom: "Livrables", ico: "file", pages: [["Livrables", "livrables", "liste"]] },
    { id: "mep", nom: "Recette & mise en service", ico: "rocket", pages: [["Tests", "qualite", "tests"], ["Anomalies", "qualite", "anomalies"], ["Go / No-Go", "planif", "gonogo"], ["Plan de mise en production", "planif", "mep"], ["MCO", "mco", ""]] },
    { id: "benefices", nom: "Bénéfices", ico: "target", pages: [["Bénéfices", "identite", "benefices"]] },
  ];
  const ES_PLUS = [
    { id: "backlog", nom: "Backlog", ico: "kanban", pages: [["Analyse du backlog", "backlog", ""]] },
    { id: "utilisateurs", nom: "Utilisateurs : conduite & formation", ico: "heart", pages: [["Conduite du changement", "conduite", ""], ["Formation", "formation", ""]] },
    { id: "retex", nom: "Retex du projet", ico: "bulb", pages: [["Ce projet", "retex", "atelier"]] },
  ];
  // réglages faits une fois : hors du parcours quotidien
  const ES_REGLAGES = { id: "parametres", nom: "Réglages du projet", ico: "settings", pages: [["Fiche du projet", "identite", "fiche"], ["RACI", "identite", "raci"], ["Seuils de tolérance", "mine", "tolerances"], ["Paramètres du planning", "planif", "parametres"], ["Tâches de préparation", "planif", "taches"], ["Types de réunions", "planif", "reunions"], ["Exporter ou supprimer", "mine", "projet"]] };
  // pages communes à tous les projets : en haut du menu, sous « Aujourd'hui »
  const ES_BIBLIO = { id: "biblio", nom: "Bibliothèque", ico: "book", pages: [["Lexique", "mine", "lexique"], ["Modèles de documents", "livrables", "templates"], ["Catalogue de risques", "risques", "catalogue"], ["Retex de tous les projets", "retex", "biblio"]] };
  // pages retirées du menu (doublons) mais toujours trouvables avec « Aller à… »
  const ES_CACHEES = [
    { id: "sante", nom: "Santé du projet", pages: [["Bilan de santé détaillé", "cockpit", "sante"], ["Tableau de bord personnalisable", "cockpit", "synthese"]] },
    { id: "actions", nom: "Mes actions", pages: [["Registre des actions (export, terminées)", "decisions", "actions"]] },
    { id: "etape", nom: "Ma mission", pages: [["Coach complet : toutes les étapes", "cockpit", "coach"]] },
    { id: "planning", nom: "Planning & réunions", pages: [["Chronologie (liste)", "planif", "frise"]] },
    { id: "risques", nom: "Risques & problèmes", pages: [["Plan d'actions des risques", "risques", "actions"], ["Synthèse des risques à capturer", "risques", "copil"]] },
  ];
  const ES_TOUTES = [...ES_PILOT, ...ES_REF, ...ES_PLUS, ES_BIBLIO, ES_REGLAGES];
  // la sous-page s (du module m) relève-t-elle de cet onglet ?
  const esGPour = (g, m, s) => g[1] === m && ((g[2] || "") === (s || "") || (g[3] || []).includes(s || ""));
  const esEntree = id => ES_TOUTES.find(x => x.id === id);
  // ouvre une page propre au thème (etat, alertes, actions, etape, informer)
  function esMine(page) { ui.essMine = true; ui.essPage = page; ui.essNav = (ES_TOUTES.find(x => x.pages.some(g => g[1] === "mine" && g[2] === page)) || {}).id || ui.essNav; }
  const esSousCourante = () => ({ planif: ui.vuePlanif, risques: ui.vue, decisions: ui.vueDec, livrables: ui.livVue, identite: ui.vuePP, cockpit: ui.vueCk || "synthese", instances: ui.vueInst, qualite: ui.vueQa || "tests", retex: ui.retexVue || "atelier" }[ui.module] || "");
  // une sous-page est-elle disponible pour ce projet ?
  function esPageDispo(p, g) {
    const [, m, s] = g; if (m === "mine") return true;
    if (!moduleActif(p, m)) return false;
    if (m === "planif" && s !== "frise" && !p.planning?.methode) return false;
    if (s === "sprints" && !p.planning?.sprints?.length) return false;
    if (m === "decisions" && s === "choix" && !choixVisible(p)) return false;
    if (m === "identite" && s === "charge" && !opt(p, "charge")) return false;
    if (m === "cockpit" && s === "tendances" && masque(p, "tendances")) return false;
    if (m === "instances" && ["copil", "diapos"].includes(s) && !p.planning?.methode) return false;
    if (m === "instances" && ["kickoff", "kdiapos"].includes(s)) { const e = (() => { try { return etapeCoachCourante(p); } catch (_) { return null; } })(); if (e && !["opportunite", "besoins", "cadrage"].includes(e.id)) return false; }
    if (m === "risques" && s === "copil" && !p.risques.length) return false;
    return true;
  }
  const esEntreeVisible = (p, x) => x.pages.some(g => esPageDispo(p, g));
  // Pages qui ne servent qu'à partir d'une étape : rangées « Pour plus tard » tant que le projet n'y est pas (jamais bloquées)
  const ES_PLUS_TARD = { mep: ["recette", "recettemep", "deploiement"], utilisateurs: ["realisation", "recette", "recettemep", "deploiement"] };
  function esPlusTard(p, id) {
    const L = ES_PLUS_TARD[id]; if (!L || !p) return null;
    let A = []; try { A = enTimeline(p) ? etapesActives(p) : etapesCoach(p); } catch (_) { return null; }
    const i = A.findIndex(e => L.includes(e.id)); if (i < 0) return null;
    let iC = 0; try { iC = enTimeline(p) ? rangCourant(p, A) : Math.max(0, A.findIndex(e => e.id === etapeCoachCourante(p)?.id)); } catch (_) { return null; }
    return i > iC ? A[i] : null;
  }
  // entrée du menu correspondant à la page affichée (quand ce n'est pas une page propre au thème)
  function esEntreeCourante() {
    if (ui.essMine) return ui.essNav;
    const s = esSousCourante(); const m = ui.module;
    const ok = x => x.pages.some(g => esGPour(g, m, s));
    const pref = esEntree(ui.essNav);
    if (pref && ok(pref)) return pref.id;
    const x = ES_TOUTES.find(ok) || ES_TOUTES.find(y => y.pages.some(g => g[1] === m));
    return x ? x.id : ui.essNav;
  }
  // aller à une page existante (module + sous-page) depuis la navigation du thème
  function esAller(m, s, entree) {
    if (entree) ui.essNav = entree;
    if (m === "retex") { ui.retexVue = s || "atelier"; allerA("projet", "retex"); return; }
    if (m === "qualite") { ui.vueQa = s || "tests"; allerA("projet", "qualite"); return; }
    if (m === "planif" && s === "frise") { allerA("projet", "planif"); ui.vuePlanif = "frise"; render(); return; }
    allerPage(m, s);
    if (!s) render();
  }
  // Boussole de l'appli (même dessin que l'icône de l'onglet, icon.svg)
  const ICONE_BOUSSOLE = `<svg class="es-boussole" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#1f4e79"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="6"/><path d="M32 14 L39 32 L32 50 L25 32Z" fill="#fff"/><path d="M32 14 L39 32 L25 32Z" fill="#f2b84b"/></svg>`;
  function esOuvrirEntree(id) {
    const p = proj(); const x = esEntree(id); if (!p || !x) return;
    ui.ecran = "projet"; ui.essNav = id;
    const g = x.pages.find(y => esPageDispo(p, y)); if (!g) return;
    if (g[1] === "mine") { esMine(g[2]); render(); window.scrollTo(0, 0); return; }
    esAller(g[1], g[2], id); window.scrollTo(0, 0);
  }

  // ─── Pastille d'état de chaque entrée du menu (la couleur ne sert qu'aux écarts)
  function esPastilles(p) {
    const P = {}; let V = []; try { V = esVitales(p); } catch (_) {}
    const niv = id => { const v = V.find(x => x.id === id); return v && (v.niv === "r" || v.niv === "o") ? v.niv : null; };
    const pire = (...L) => L.includes("r") ? "r" : L.includes("o") ? "o" : null;
    let tol = []; try { tol = evalTolerance(p); } catch (_) {}
    const ax = a => tol.find(x => x.axe === a)?.niv || null;
    let B = null; try { B = bilanSante(p); } catch (_) {}
    P.sante = B ? (B.r ? "r" : B.o ? "o" : null) : null;
    P.planning = niv("delai"); P.risques = niv("risques"); P.budget = niv("budget"); P.actions = niv("actions");
    const attente = p.decisions.filter(d => d.statut === "attente" && d.date && diffJ(d.date, today()) > 14).length;
    P.decisions = pire(niv("perimetre"), attente ? "o" : null);
    const livRet = livrablesDe(p).filter(d => !["valide", "diffuse"].includes(d.statut) && d.echeance && d.echeance < today()).length;
    P.livrables = livRet ? "o" : null; P.qualite = ax("qualite");
    try { const c = coachDuJour(p); P.etape = c?.fin && c.fin.j < 0 ? "o" : null; } catch (_) {}
    const enAlerte = id => B?.alertes?.find(a => a.id === id)?.niv || null;
    P.etape = pire(P.etape, enAlerte("charge")); P.parametres = enAlerte("raci");
    // backlog : rouge si la fin estimée sort de la tolérance, ocre dès qu'un élément est en retard ou bloqué
    P.backlog = pire(ax("backlog"), enAlerte("echeancesBacklog") ? "o" : null, enAlerte("bloques") ? "o" : null);
    P.mep = pire(enAlerte("mepPlan"), enAlerte("anoBloquante"), enAlerte("gonogo"), P.qualite);
    return P;
  }
  const esPoint = n => `<span class="es-pt ${n || ""}" ${n ? `title="${n === "r" ? "Hors limites" : "À surveiller"}"` : 'aria-hidden="true"'}></span>`;

  // ─── Barre latérale
  function renderEssNav() {
    let nav = $("#esNav");
    if (!estEss() || !connecte()) { if (nav) nav.remove(); return; }
    if (!nav) { nav = document.createElement("nav"); nav.id = "esNav"; nav.className = "es-nav"; nav.setAttribute("aria-label", "Navigation principale"); document.body.insertBefore(nav, document.body.firstChild); }
    const p = ui.ecran !== "portefeuille" ? proj() : (proj() || null);
    const pp = S.projets.find(x => x.id === S.actif) || null;
    const enProjet = ui.ecran === "projet" && !!proj();
    const cour = enProjet ? esEntreeCourante() : null;
    const lien = (id, nom, ico, on, badge = "", cls = "") => `<button class="es-lien ${on ? "on" : ""} ${cls}" data-act="es-nav" data-id="${id}" ${on ? 'aria-current="page"' : ""}>${esIco(ico)}<span class="es-lib">${esc(nom)}</span>${badge}</button>`;
    const pastille = (n, rouge) => n ? `<span class="es-badge ${rouge ? "rouge" : ""}">${n}</span>` : "";
    let nAj = 0; try { nAj = esCompteAuj(aFaireAujourdhui()); } catch (_) {}
    let bloc = "";
    if (pp) {
      const PT = esPastilles(pp); let B = null; try { B = bilanSante(pp); } catch (_) {}
      const retard = actionsToutes(pp).filter(x => !x.a.fait && x.a.echeance && x.a.echeance < today()).length;
      // entrée du menu pour une page d'étape (module + sous-page)
      const horsSante = x => x.id !== "etape" && x.id !== "sante";
      const entreePour = g => ES_TOUTES.find(x => horsSante(x) && x.pages.some(y => y[1] === g.module && (y[2] || "") === (g.sub || ""))) || ES_TOUTES.find(x => horsSante(x) && x.pages.some(y => y[1] === g.module));
      const enfant = (x, nom, badge = "") => `<button class="es-lien petit enfant ${cour === x.id ? "on" : ""}" data-act="es-nav" data-id="${x.id}" ${cour === x.id ? 'aria-current="page"' : ""}>${esPoint(PT[x.id])}<span class="es-lib">${esc(nom || x.nom)}</span>${badge}</button>`;
      const outils = e => {
        const vus = new Set(["sante", "etape"]); const L = [];
        const mission = cour === "etape" && (ui.essEtapeVue || etapeCoachCourante(pp)?.id) === e.id;
        L.push(`<button class="es-lien petit enfant ${mission ? "on" : ""}" data-act="es-go" data-m="mine" data-s="etape" data-e="${e.id}">${esPoint(PT.etape)}<span class="es-lib">Ma mission</span></button>`);
        (e.pages || []).filter(g => pageDispo(pp, g)).forEach(g => { const x = entreePour(g);
          if (x?.id === "parametres") { const t = x.pages.find(y => y[1] === g.module && y[2] === g.sub); const k = "parametres:" + g.sub; if (!t || vus.has(k)) return; vus.add(k);
            const on = cour === "parametres" && ui.module === g.module && esSousCourante() === g.sub;
            L.push(`<button class="es-lien petit enfant ${on ? "on" : ""}" data-act="es-go" data-m="${g.module}" data-s="${g.sub}" ${on ? 'aria-current="page"' : ""}>${esPoint(g.sub === "raci" ? PT.parametres : null)}<span class="es-lib">${esc(t[0])}</span></button>`); return; }
          if (!x || vus.has(x.id) || !esEntreeVisible(pp, x)) return; vus.add(x.id); L.push(enfant(x, "", x.id === "actions" ? pastille(retard, false) : "")); });
        ["actions", "informer"].forEach(id => { if (!vus.has(id)) { vus.add(id); L.push(enfant(esEntree(id), "", id === "actions" ? pastille(retard, false) : "")); } });
        return `<div class="es-enfants">${L.join("")}</div>`;
      };
      const A = enTimeline(pp) ? etapesActives(pp) : etapesCoach(pp);
      let parcours = "";
      if (A.length) {
        const ec = etapeCoachCourante(pp); const iC = enTimeline(pp) ? rangCourant(pp, A) : Math.max(0, A.findIndex(x => x.id === ec?.id));
        const ouverte = ui.essEtapeMenu && A.some(x => x.id === ui.essEtapeMenu) ? ui.essEtapeMenu : A[Math.min(iC, A.length - 1)]?.id;
        const ligne = (e, i) => {
          const etat = i < iC ? "fini" : i === iC ? "cours" : "";
          const d = datesEtape(pp, e.id); const t = today();
          const info = d.debut ? fmtJM(d.debut) : etat === "cours" ? "en cours" : ""; // la date de début de l'étape, pour toutes : passées, en cours et à venir
          return `<button class="es-etape ${etat} ${e.id === ouverte ? "ouverte" : ""}" data-act="es-etape" data-id="${e.id}" aria-expanded="${e.id === ouverte}"><span class="es-rond"></span><span class="es-lib">${esc(e.court || e.nom)}</span><span class="es-info">${info}</span></button>`
            + (e.id === ouverte ? outils(e) : "");
        };
        const passes = A.slice(0, Math.min(iC, A.length));
        const groupePasses = passes.length && !ui.essPasses && !passes.some(e => e.id === ouverte)
          ? `<button class="es-etape fini" data-act="es-passes"><span class="es-rond"></span><span class="es-lib">${esc(passes.map(e => e.court || e.nom).slice(0, 2).join(", "))}${passes.length > 2 ? "…" : ""}</span><span class="es-info">${(d0 => d0 ? fmtJM(d0) : "")(datesEtape(pp, passes[0].id).debut)}</span></button>`
          : passes.map((e, i) => ligne(e, i)).join("");
        parcours = `<div class="es-titre-groupe">Parcours du projet</div><div class="es-groupe es-parcours">${groupePasses}${A.slice(passes.length).map((e, k) => ligne(e, passes.length + k)).join("")}</div>`;
      } else parcours = `<div class="es-groupe">${enfant(esEntree("etape"), "Ma mission")}${enfant(esEntree("actions"), "", pastille(retard, false))}${enfant(esEntree("informer"))}</div>`;
      const dossier = [...ES_REF, ...ES_PLUS].filter(x => esEntreeVisible(pp, x));
      const dansDossier = parcours.includes(`data-id="${cour}"`) ? null : dossier.find(x => x.id === cour); // déjà visible dans l'étape : pas besoin d'ouvrir le groupe // ouvert d'office sur une de ses pages, mais repliable à tout moment
      const dossierOuvert = ui.essPlus ?? !!dansDossier; ui.essPlusAff = dossierOuvert;
      const alerteDossier = dossier.some(x => PT[x.id] === "r") ? "r" : dossier.some(x => PT[x.id] === "o") ? "o" : null;
      bloc = `<label class="es-projet" title="Changer de projet"><span class="es-point" style="background:${horsTolerance(pp).length || (B && B.r) ? "#ef8a7c" : "#7fb59a"}"></span>
          <select id="esProjSel" aria-label="Projet">${S.projets.map(x => `<option value="${x.id}" ${x.id === pp.id ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select>${esIco("chevD")}</label>
        <div class="es-groupe">${lien("sante", "Santé du projet", "pulse", cour === "sante", pastille(B?.r || 0, true))}</div>
        ${parcours}
        <div class="es-groupe"><button class="es-lien petit discret" data-act="es-plus" aria-expanded="${dossierOuvert}">${esIco("folder")}<span class="es-lib" title="Toutes les pages du projet">Toutes les pages</span>${dossierOuvert ? esIco("chevU") : `${esPoint(alerteDossier)}${esIco("chevD")}`}</button>
          ${dossierOuvert ? (() => { const tard = dossier.map(x => ({ x, e: esPlusTard(pp, x.id) })).filter(y => y.e);
            return `<div class="es-enfants">${dossier.filter(x => !tard.some(y => y.x === x)).map(x => enfant(x)).join("")}${tard.length ? `<div class="es-plus-tard-titre" title="Ces pages servent plus tard dans le projet. Tu peux les ouvrir, mais rien ne presse.">Pour plus tard</div>${tard.map(y => enfant(y.x, "", `<span class="es-plus-tard">${esc(y.e.court || y.e.nom)}</span>`).replace('class="es-lien petit enfant', 'class="es-lien petit enfant tard')).join("")}` : ""}</div>`; })() : dansDossier ? `<div class="es-enfants">${enfant(dansDossier)}</div>` : ""}
          ${lien("parametres", "Réglages du projet", "settings", cour === "parametres", PT.parametres ? esPoint(PT.parametres) : "", "petit discret")}</div>`;
    }
    const enReglages = ui.ecran === "reglages" || ui.ecran === "annuaire";
    nav.innerHTML = `<button class="es-marque ${ui.ecran === "portefeuille" && ui.essGlobal !== "aujourdhui" ? "on" : ""}" data-act="es-nav" data-id="projets" title="Mes projets" aria-label="Cockpit Projet : mes projets">${ICONE_BOUSSOLE}<b>Cockpit Projet</b></button>
      <button class="es-chercher" data-act="es-palette">${esIco("search")}<span>Aller à…</span><kbd>${/Mac/i.test(navigator.platform) ? "⌘" : "Ctrl "}K</kbd></button>
      <div class="es-groupe">
        ${lien("aujourdhui", "Aujourd'hui", "inbox", ui.ecran === "portefeuille" && ui.essGlobal === "aujourdhui", pastille(nAj, false))}
        ${S.projets.length ? lien("biblio", "Bibliothèque", "book", cour === "biblio") : ""}
      </div>
      ${bloc}
      <div class="es-bas">
        <details class="es-aide"><summary class="es-lien petit discret">${esIco("help")}<span class="es-lib">Aide</span></summary><div class="es-aide-liste">
          <a href="manuel/" target="_blank" rel="noopener">Manuel utilisateur</a><button data-act="visite">Visite guidée</button><button data-act="nouveautes">Quoi de neuf ?</button></div></details>
        <button class="es-lien petit discret ${enReglages ? "on" : ""}" data-act="reglages">${esIco("settings")}<span class="es-lib">Réglages</span></button>
      </div>`;
  }

  // ─── Pilules des sous-pages (à la place des onglets et sous-onglets)
  let esPillsHtml = "";
  function renderEssTabs() {
    $("#tabs").innerHTML = ""; esPillsHtml = "";
    if (ui.ecran === "portefeuille" && ui.essGlobal === "aujourdhui") { $("#subtabs").innerHTML = ""; return; }
    const p = proj(); if (ui.ecran !== "projet" || !p) return; // Mes projets, annuaire : leurs sous-onglets restent
    $("#subtabs").innerHTML = "";
    const id = esEntreeCourante(); const x = esEntree(id); if (!x) return;
    const pages = x.pages.map((g, i) => ({ g, i })).filter(({ g }) => esPageDispo(p, g));
    if (pages.length < 2) return;
    const s = esSousCourante();
    esPillsHtml = `<div class="es-pills" role="tablist" aria-label="Pages de « ${esc(x.nom)} »">${pages.map(({ g, i }) => {
      const on = g[1] === "mine" ? ui.essMine && ui.essPage === g[2] : !ui.essMine && esGPour(g, ui.module, s);
      return `<button class="es-pill ${on ? "on" : ""}" role="tab" aria-selected="${on}" data-act="es-page" data-e="${x.id}" data-i="${i}">${esc(g[0])}</button>`;
    }).join("")}</div>`;
  }

  // ─── Éléments communs des pages
  const esTete = (fil, titre, sous = "", droite = "") => { const pills = esPillsHtml; esPillsHtml = "";
    return `<header class="es-tete"><div class="es-tete-txt"><h1>${titre}</h1></div>${droite ? `<div class="es-tete-btns">${droite}</div>` : ""}</header>${pills}`; };
  const esEtat = { r: ["Hors limites", "rouge"], o: ["À surveiller", "ocre"], ok: ["Dans les clous", "vert"], b: ["Conseil", "bleu"], na: ["Non suivi", "gris"] };
  const esChip = (k, txt) => `<span class="es-chip ${esEtat[k]?.[1] || "gris"}">${txt || esEtat[k]?.[0] || ""}</span>`;
  const esPourquoi = txt => `<div class="es-pourquoi">${esIco("school")}<div><b>Pourquoi c'est important</b><p>${txt}</p></div></div>`;
  const esBtn = (txt, attrs, prim = false) => `<button class="es-btn ${prim ? "prim" : ""}" ${attrs}>${txt}</button>`;
  const esGo = (m, s, p) => `data-act="es-go" data-m="${m}" data-s="${s || ""}"${p ? ` data-p="${p.id}"` : ""}`;
  // Critère de sortie d'étape → la page où on le remplit (le premier motif qui correspond gagne)
  const CRIT_PAGE = [
    [/bénéfice/i, "identite", "benefices"], [/Budget/i, "budget", ""],
    [/interlocuteur|^Enjeu|^Sponsor|Objectifs et périmètre/i, "identite", "fiche"], [/RACI/i, "identite", "raci"],
    [/Grille de choix/i, "decisions", "choix"], [/^Décision|décision validée/i, "decisions", "decisions"],
    [/Réunion de lancement/i, "instances", "kickoff"], [/entretien/i, "instances", "reunions"],
    [/Go \/ No-Go/i, "planif", "gonogo"], [/jalon/i, "planif", "jalons"], [/Planning/i, "planif", "frise"],
    [/risque/i, "risques", "registre"], [/backlog/i, "backlog", ""], [/action/i, "mine", "actions"], [/retex/i, "retex", ""],
    [/validé|signé|rédigé|diffusée|prêtes/i, "livrables", "liste"],
  ];
  const critPage = lib => CRIT_PAGE.find(([re]) => re.test(lib));

  // Arrivée sur une page depuis un critère de sortie : un encadré dit ce qui est attendu, et propose l'action directe quand c'est possible
  const CRIT_AIDE = [
    [/^Enjeu/i, "Une phrase qui dit pourquoi le projet existe : le problème à résoudre ou le gain visé.", "Remplis le champ « Enjeu » de la fiche."],
    [/^Sponsor/i, "Un interlocuteur avec le rôle « Sponsor » : la personne qui porte le projet et arbitre.", "Ajoute-le dans « Interlocuteurs » avec le rôle Sponsor."],
    [/interlocuteurs identifiés/i, "Au moins 3 interlocuteurs dans la fiche : sponsor, métier, équipe…", "Ajoute-les dans « Interlocuteurs »."],
    [/Objectifs et périmètre/i, "Au moins un objectif et au moins un élément « dans le périmètre ».", "Remplis « Objectifs » et « Périmètre : inclus » dans la fiche, une ligne par élément."],
    [/RACI/i, "Au moins une activité avec des lettres R, A, C ou I.", "Ajoute une activité si besoin, puis clique dans les cases : un A (qui approuve) et au moins un R (qui réalise) par ligne."],
    [/Mesures des bénéfices/i, "Chaque bénéfice attendu a une date de mesure.", "Dans chaque bénéfice, indique quand tu le mesureras."],
    [/bénéfice/i, "Au moins un bénéfice attendu : ce que le projet doit apporter, chiffré si possible.", "Clique sur « Ajouter un bénéfice »."],
    [/Budget/i, "Un budget prévu supérieur à zéro.", "Saisis les montants prévus dans le budget."],
    [/Grille de choix/i, "Au moins 2 solutions notées dans la grille de choix.", "Ajoute les solutions étudiées et note-les sur chaque critère."],
    [/Choix du fournisseur/i, "Une décision validée dont le titre parle du fournisseur, de l'éditeur, de l'outil ou de la solution retenue.", "Ajoute la décision (par exemple « Choix de l'éditeur : X ») au statut Validée."],
    [/Décision d'étudier/i, "Au moins une décision validée : par exemple, le sponsor accepte d'étudier le projet.", "Ajoute la décision au statut Validée."],
    [/Fournisseur ajouté/i, "Un interlocuteur avec un rôle fournisseur, prestataire, éditeur ou intégrateur.", "Ajoute ton contact chez le fournisseur dans « Interlocuteurs »."],
    [/Réunion de lancement/i, "Une réunion de lancement (kick-off) passée dans le planning.", "Planifie le kick-off ; il compte une fois sa date passée."],
    [/entretien/i, "Une réunion d'entretien utilisateur passée dans le planning.", "Ajoute l'entretien dans les réunions ; il compte une fois sa date passée."],
    [/Go \/ No-Go/i, "Une décision prononcée sur la page Go / No-Go : Go, Go sous réserves ou No-Go.", "Passe en revue les critères, puis clique sur la décision en bas de la page."],
    [/Fin de réalisation/i, "Le jalon de fin de réalisation est coché « atteint ».", "Coche-le quand le développement ou le paramétrage est terminé et livré pour la recette. Si ce n'est pas encore le cas, laisse-le : le point restera rappelé.", /réalisation|développement|construction/i],
    [/Mise en production/i, "Le jalon de mise en production est coché « atteint ».", "Coche-le le jour où la solution est en service pour les utilisateurs.", /production|mep|bascule/i],
    [/Planning/i, "Un planning généré.", "Choisis la méthode et génère le planning."],
    [/risque critique/i, "Aucun risque critique (note 9 ou plus) encore ouvert.", "Traite ou réduis chaque risque critique, puis mets à jour sa note ou son statut."],
    [/risques identifiés/i, "Au moins 3 risques dans le registre.", "Ajoute les risques du projet, depuis le catalogue ou à la main."],
    [/Backlog importé/i, "Au moins un import du backlog.", "Importe l'export de ton outil (ClickUp, Jira…)."],
    [/bloqué dans le backlog/i, "Aucun élément au statut bloqué dans le dernier import.", "Débloque les éléments dans ton outil, puis réimporte le backlog."],
    [/action/i, "Les actions concernées sont soldées.", "Coche les actions faites, ou replanifie celles qui ne le sont pas."],
    [/retex/i, "Au moins 3 enseignements notés dans le retex.", "Note ce qui a bien marché et ce qui est à améliorer."],
  ];
  // critères vérifiés sur un livrable : [motif du critère, test du livrable, titre et catégorie proposés, il suffit qu'il soit commencé]
  const CRIT_LIV = [
    [/PV de recette/i, d => /pv.*recette|recette.*pv/i.test(d.titre), "PV de recette", "doc"],
    [/Plan de recette/i, d => /recette/i.test(d.titre) && /plan|cahier/i.test(d.titre), "Plan de recette", "doc", true],
    [/Note de cadrage/i, d => /cadrage/i.test(d.titre), "Note de cadrage", "doc"],
    [/Expression de besoin/i, d => /besoin/i.test(d.titre), "Expression de besoin", "doc"],
    [/Bilan de clôture/i, d => /bilan|clôture/i.test(d.titre), "Bilan de clôture", "doc"],
    [/Spécifications/i, d => d.cat === "specs", "Spécifications", "specs"],
    [/Contrat de service/i, d => d.cat === "sla", "Contrat de service (SLA)", "sla"],
    [/Contrat signé/i, d => d.cat === "contrat", "Contrat", "contrat"],
    [/confidentialité/i, d => d.cat === "nda", "Accord de confidentialité", "nda"],
    [/Documentation utilisateur/i, d => ["manuel", "tuto"].includes(d.cat), "Manuel utilisateur", "manuel"],
    [/How-to support prêtes/i, d => d.cat === "support", "Fiches How-to support", "support", true],
    [/How-to support/i, d => d.cat === "support", "Fiches How-to support", "support"],
  ];
  const critEtat = (p, lib) => etapesActives(p).flatMap(e => criteresEtape(p, e)).find(c => c.lib === lib);
  const esSig = () => [S.actif, ui.ecran, ui.module, ui.essMine ? "mine:" + ui.essPage : esSousCourante()].join("|");
  // Réunion de lancement : les 3 pas (planifier, préparer, tenir) selon l'état réel du kick-off, avec le bouton du moment
  function esCgLancement(p) {
    const r = lancementChoisi(p);
    const pas = (ok, nom, det, btn = "") => `<div class="es-cg-ligne"><span>${esIco(ok ? "done" : "circle")}<b>${nom}</b><span class="es-cg-det">${det}</span></span>${btn}</div>`;
    const attendu = "Une réunion de lancement (kick-off) qui a eu lieu.";
    if (!r) return { attendu, comment: "Aucun kick-off n'est prévu pour l'instant : commence par le planifier, tu pourras ajuster la date ensuite.",
      direct: pas(false, "1. Planifier", "pas encore de date", esBtn("Planifier le kick-off", `data-act="ko-planifier"`, true)) + pas(false, "2. Préparer", "après avoir fixé la date") + pas(false, "3. Tenir la réunion", "le jour venu") };
    const avant = KICK_CHECK.filter(c => c.quand === "avant"); const nb = avant.filter(c => kickCoche(p, r, c)).length;
    const jour = r.date <= today();
    return { attendu,
      comment: jour ? "Le kick-off est prévu aujourd'hui. Dès qu'il est terminé, clique sur « La réunion a eu lieu »." : "Le kick-off est planifié. Termine la préparation, puis reviens ici le jour de la réunion pour confirmer qu'elle a eu lieu.",
      direct: pas(true, "1. Planifier", `prévu le ${fmtJM(r.date)}`, esBtn("Changer la date", `data-act="pl-open" data-k="reunion" data-id="${r.id}"`))
        + pas(nb === avant.length, "2. Préparer", `${nb} points sur ${avant.length} cochés dans la liste de contrôle ci-dessous`)
        + pas(false, "3. Tenir la réunion", jour ? "prévue aujourd'hui" : `à confirmer à partir du ${fmtJM(r.date)}`, jour ? esBtn("La réunion a eu lieu", `data-act="es-cg-tenue" data-id="${r.id}"`, true) : "") };
  }
  // Tâche « Montrer régulièrement le produit » : les réunions où montrer le produit, et le bouton du moment
  const estDemo = r => !r.annulee && (["revue", "avancement"].includes(r.type) || /démo|présentation du produit/i.test(r.titre || ""));
  function esCgDemo(p, cle) {
    const pas = (ok, nom, det, btn = "") => `<div class="es-cg-ligne"><span>${esIco(ok ? "done" : "circle")}<b>${nom}</b>${det.filter(Boolean).map(x => `<span class="es-cg-det">${x}</span>`).join("")}</span>${btn}</div>`;
    const t = today(); const d = datesEtape(p, cle.split(":")[0]);
    // passée en avance à cette étape : elle compte depuis la clôture de la précédente, pas depuis sa date prévue
    const clos = Object.values(etapesDe(p).terminees || {}).filter(Boolean).sort().pop(); const depuis = clos && clos < d.debut ? clos : d.debut;
    const L = (p.planning?.reunions || []).filter(estDemo).sort((a, b) => a.date.localeCompare(b.date));
    const tenue = r => r.date < t || (r.date === t && (r.tenueLe || realisee(r)));
    const faites = L.filter(r => tenue(r) && (!depuis || r.date >= depuis)), der = faites[faites.length - 1];
    const proch = L.find(r => !tenue(r)); const tard = !!(proch && d.fin && d.fin >= t && proch.date > d.fin); const jour = proch?.date === t;
    const planifier = prim => esBtn("Planifier une démo", `data-act="es-cg-demo" data-fin="${d.fin || ""}"`, prim);
    const changer = r => esBtn("Changer la date", `data-act="pl-open" data-k="reunion" data-id="${r.id}"`);
    return {
      attendu: "Les utilisateurs voient le produit avancer pendant la réalisation, au moins une fois, puis régulièrement.",
      comment: der && !jour && (!proch || tard) ? "Une démo a eu lieu : note les retours. Planifie la suivante si l'étape continue, sinon marque la tâche comme faite."
        : !proch ? "Aucune démo n'est prévue : commence par en planifier une. Montre ce qui marche déjà, même si ce n'est pas fini."
        : tard ? "La prochaine occasion de montrer le produit tombe après la fin de l'étape : avance-la, ou planifie une démo avant."
        : jour ? "C'est aujourd'hui. Dès que c'est terminé, clique sur « La démo a eu lieu », puis note les retours."
        : "Profite de cette réunion pour montrer ce qui marche déjà, même si ce n'est pas fini, puis note les retours.",
      direct: pas(!!proch && !tard, "1. Planifier", proch ? [esc(titreReu(proch, new Map())), `prévu le ${fmtJM(proch.date)}`, tard ? `l'étape finit le ${fmtJM(d.fin)}` : ""] : ["pas encore de date"], proch ? `<span>${changer(proch)}${tard ? planifier(!der) : ""}</span>` : planifier(!der))
        + pas(!!proch?.prepareeLe, "2. Préparer", ["choisis 2 ou 3 fonctions à montrer et invite des utilisateurs"], proch ? esBtn("Préparer", `data-act="cr-ouvrir" data-id="${proch.id}"`, !jour && !tard && !proch.prepareeLe) : "")
        + pas(faites.length > 0, "3. Montrer et noter les retours", [der ? `dernière démo le ${fmtJM(der.date)}` : jour ? "prévue aujourd'hui" : "aucune démo pour l'instant"], jour ? esBtn("La démo a eu lieu", `data-act="es-cg-tenue" data-id="${proch.id}"`, true) : der ? esBtn("Noter les retours", `data-act="cr-ouvrir" data-id="${der.id}"`) : "")
        + pas(false, "4. Valider la tâche", ["quand une démo a eu lieu et que le rythme est pris"], esBtn("Marquer comme fait", `data-act="es-coach-fait" data-p="${p.id}" data-id="${esc(cle)}"`, faites.length > 0 && !jour)) };
  }
  // Ma mission : risques sans action. Rouge pour les risques élevés, simple rappel pour les autres
  function bandeauRisques(p) {
    const { eleves: E, autres: A } = risquesSansAction(p); if (!E.length && !A.length) return "";
    const noms = L => L.slice(0, 3).map(r => `<span>R${numero(r)} · ${esc(r.titre || "Sans titre")}</span>`).join("");
    const btn = (L, prim) => L.length === 1 ? esBtn("Ajouter une action", `data-act="open" data-id="${L[0].id}"`, prim) : esBtn("Voir les risques", esGo("risques", "registre"), prim);
    if (!E.length) return `<section class="es-obstacle doux">${esIco("shield")}<div><b>${nbTxt(A.length, "risque sans action", "risques sans action")}</b><span>Une action est conseillée, mais pas indispensable.</span></div>${btn(A, false)}</section>`;
    return `<section class="es-obstacle">${esIco("error")}<div><b>${nbTxt(E.length, "risque élevé sans action en cours", "risques élevés sans action en cours")}</b>${noms(E)}${A.length ? `<span class="es-ob-autres">${A.length > 1 ? `${A.length} autres risques n'ont pas d'action : conseillé, mais pas indispensable.` : "1 autre risque n'a pas d'action : conseillé, mais pas indispensable."}</span>` : ""}</div>${btn(E, true)}</section>`;
  }
  // Tâches dont l'encadré a son propre contenu ; toutes les autres sont dans 12-guides-taches.js
  const TACHE_GUIDE = { "realisation:demo": esCgDemo, "cadrage:kickoff": esCgLancement };
  function esCritGuide() {
    const G = ui.critGuide; const p = proj(); if (!G) return "";
    if (!p || G.p !== p.id || G.sig !== esSig()) { ui.critGuide = null; return ""; }
    let c;
    if (G.tache) { const x = pasCoach(p, ETAPE[G.tache.split(":")[0]]).find(y => y.cle === G.tache); if (!x) { ui.critGuide = null; return ""; } G.lib = x.lib; c = { ok: x.fait }; } else c = critEtat(p, G.lib);
    const lib = esc(window.I18N?.translateText(G.lib) || G.lib);
    const retour = `<button class="es-lien-txt" data-act="es-go" data-m="mine" data-s="etape">Retour à Ma mission</button>`;
    const fermer = `<button class="es-cg-x" data-act="es-cg-fermer" title="Fermer" aria-label="Fermer">✕</button>`;
    if (c?.ok) return `<section class="es-cg ok">${esIco("done")}<div class="es-cg-corps"><b>C'est fait : « ${lib} »${G.tache ? "." : " est rempli."}</b><div class="es-cg-pied">${retour}</div></div>${fermer}</section>`;
    const A = CRIT_AIDE.find(([re]) => re.test(G.lib)); const L = CRIT_LIV.find(([re]) => re.test(G.lib));
    let attendu = A?.[1] || "", comment = A?.[2] || "", direct = "", pied = "";
    if (G.tache) {
      ({ attendu, comment, direct, pied } = contenuGuide(p, G.tache));
    } else if (A?.[3]) {
      const J = (p.planning?.jalons || []).filter(j => A[3].test(j.nom));
      direct = J.map(j => `<div class="es-cg-ligne"><span>${esIco(j.atteint ? "done" : "circle")}<b>${esc(j.nom)}</b>${j.date ? `<span class="es-cg-det">prévu le ${fmtJM(j.date)}</span>` : ""}</span>${j.atteint ? `<span class="es-petit">atteint</span>` : esBtn("Marquer atteint", `data-act="es-cg-jalon" data-id="${j.id}"`, true)}</div>`).join("");
    } else if (/Réunion de lancement/i.test(G.lib)) {
      ({ attendu, comment, direct } = esCgLancement(p));
    } else if (L) {
      const D = (p.livrables || []).filter(L[1]); const ok = L[4] ? (d => d.statut !== "afaire") : (d => ETP_OK.includes(d.statut));
      attendu = L[4] ? `Un livrable « ${L[2]} » commencé : au moins au statut « En rédaction ».` : `Un livrable « ${L[2]} » au statut « Validé » ou « Diffusé ».`;
      comment = D.length ? (L[4] ? "Passe-le en rédaction dès que tu commences à l'écrire." : "Passe-le à « Validé » une fois relu et accepté par le valideur, ou signé.") : "Il n'existe pas encore : ajoute-le, puis fais-le avancer jusqu'à ce statut.";
      direct = D.map(d => `<div class="es-cg-ligne"><span>${esIco(ok(d) ? "done" : "circle")}<b>${esc(d.titre)}</b><span class="es-cg-det">${esc(STATUTS_DOC[d.statut]?.[0] || d.statut)}</span></span>${ok(d) ? "" : esBtn(L[4] ? "Passer en rédaction" : "Marquer validé", `data-act="es-cg-liv" data-id="${d.id}" data-v="${L[4] ? "redaction" : "valide"}"`, true)}</div>`).join("")
        || `<div class="es-cg-ligne"><span>${esIco("circle")}<b>${esc(L[2])}</b><span class="es-cg-det">pas encore créé</span></span>${esBtn(`Ajouter « ${esc(L[2])} »`, `data-act="es-cg-liv-add" data-t="${esc(L[2])}" data-c="${L[3]}"`, true)}</div>`;
    }
    return `<section class="es-cg">${esIco("school")}<div class="es-cg-corps"><b>Pour remplir « ${lib} »</b>${attendu ? `<p><span class="es-cg-et">Ce qui est attendu :</span> ${attendu}</p>` : ""}${comment ? `<p><span class="es-cg-et">Comment faire :</span> ${comment}</p>` : ""}${direct ? `<div class="es-cg-liste">${direct}</div>` : ""}<div class="es-cg-pied">${retour}${pied ? " · " + pied : ""}</div></div>${fermer}</section>`;
  }
  const esJ = d => d ? fmtJM(d) : "";
  const esNomEtape = p => { const A = etapesActives(p); if (!A.length) return ""; const r = rangCourant(p, A); return r >= A.length ? "projet clos" : `${etapeCourante(p).nom}, étape ${r + 1} sur ${A.length}`; };
  const esMep = p => { const j = p.planning?.methode ? jalonMEP(p) : null; return j ? `MEP le ${esJ(j.date)}` : p.dateFin ? `fin le ${esJ(p.dateFin)}` : ""; };
  const esFilProjet = p => [esc(p.nom), esNomEtape(p), esMep(p)].filter(Boolean).join(" · ");

  // ─── Les constantes vitales d'un projet : valeur, repère, état
  function esVitales(p) {
    const T = toleranceDe(p); let tol = []; try { tol = evalTolerance(p); } catch (_) {}
    const ax = a => tol.find(x => x.axe === a);
    const V = [];
    // Délai
    const pl = p.planning?.methode ? p.planning : null;
    if (pl) {
      const x = ax("delai"); const mep = jalonMEP(p);
      const suiv = pl.jalons.filter(j => j.date && !j.atteint).sort((a, b) => a.date.localeCompare(b.date))[0];
      V.push({ id: "delai", nom: "Délai", niv: x ? x.niv : "ok", val: x ? `+${x.ecart} j` : "À l'heure", repere: x ? `marge accordée : ${T.delai.r} j ouvrés` : suiv ? `prochain jalon : ${esc(suiv.nom)}, ${esJ(suiv.date)}` : "aucun jalon à venir",
        jauge: x ? Math.min(100, x.ecart / Math.max(1, num(T.delai.r)) * 55) : null, marque: x ? 55 : null,
        constat: x ? esc(x.constat) : mep ? `Aucun jalon clé ne glisse au-delà de la marge de ${T.delai.r} jours ouvrés. Mise en production prévue le ${fmtDate(mep.date)}.` : "Aucun glissement de jalon.",
        pourquoi: "La <b>tolérance</b> est la marge que le sponsor t'a confiée au cadrage. Tant que tu es dedans, tu gères. Au-delà, la décision lui revient : préviens-le tôt pour qu'il puisse choisir.",
        options: [x?.niv === "r" ? ["Escalader au sponsor", 'data-act="tol-escalade"', "Message prêt, à relire"] : null, ["Replanifier les jalons", esGo("planif", "jalons"), "Ouvre les jalons et recalcule la frise"], ["Réduire le périmètre", esGo("decisions", "changements"), "Ouvre une demande de changement"]].filter(Boolean) });
    } else V.push({ id: "delai", nom: "Délai", niv: "na", val: "—", repere: "pas encore de planning", constat: "Le projet n'a pas de planning : impossible de mesurer un glissement.", pourquoi: "Sans planning ni jalons, personne ne peut dire si le projet est en retard.", options: [["Construire le planning", esGo("planif", "frise"), "Choisir la méthode et les jalons"]] });
    // Budget
    if (opt(p, "budget") && (budgetDe(p).lignes.length || num(p.budget?.montant))) {
      const B = totauxBudget(p); const x = ax("budget"); const pct = B.prevu ? Math.round(B.ecart / B.prevu * 1000) / 10 : 0;
      V.push({ id: "budget", nom: "Budget", niv: x ? x.niv : "ok", val: fmtB(p, B.atterrissage), repere: `atterrissage · budget ${fmtB(p, B.prevu)}`,
        jauge: Math.min(100, Math.round(B.conso * 100)), marque: B.atterrissage ? Math.min(100, B.prevu / Math.max(B.prevu, B.atterrissage) * 100) : null, jaugeNeutre: true,
        constat: `${fmtB(p, B.consomme)} consommés, ${fmtB(p, B.raf)} restent à dépenser : le projet devrait coûter ${fmtB(p, B.atterrissage)} pour ${fmtB(p, B.prevu)} prévus${B.ecart > 0 ? ` (+${fmtN(pct)} %, alerte à +${T.budget.o} %, limite à +${T.budget.r} %)` : ""}.`,
        pourquoi: "Le chiffre qui compte n'est pas ce qui est déjà dépensé, mais l'<b>atterrissage</b> : ce que le projet coûtera à la fin si rien ne change.",
        options: [x?.niv === "r" ? ["Escalader au sponsor", 'data-act="tol-escalade"', "Message prêt, à relire"] : null, ["Revoir le reste à faire", esGo("budget", ""), "Ligne par ligne"], ["Demander une décision", esGo("decisions", "decisions"), "Rallonge ou réduction du périmètre"]].filter(Boolean) });
    } else V.push({ id: "budget", nom: "Budget", niv: "na", val: "—", repere: "budget non suivi", constat: "Aucun budget n'est suivi pour ce projet.", pourquoi: "Suivre le budget, même grossièrement, évite les mauvaises surprises en fin de projet.", options: [["Renseigner le budget", esGo("budget", ""), ""]] });
    // Risques
    const st = statsRisques(p); const sansAction = st.ouverts.filter(r => crit(r) >= 6 && !r.actions.some(a => !a.fait)); const pb = problemesOuverts(p); const xr = ax("risques");
    V.push({ id: "risques", nom: "Risques", niv: xr?.niv === "r" || sansAction.length ? "r" : pb.length || xr ? "o" : "ok", val: String(sansAction.length),
      repere: `risque${sansAction.length > 1 ? "s" : ""} élevé${sansAction.length > 1 ? "s" : ""} sans action${pb.length ? ` · ${pb.length} problème${pb.length > 1 ? "s" : ""} ouvert${pb.length > 1 ? "s" : ""}` : ""}`,
      constat: sansAction.length ? `Sans action : ${sansAction.slice(0, 3).map(r => `« ${esc(r.titre || "Sans titre")} »`).join(", ")}${sansAction.length > 3 ? "…" : ""}. ${st.ouverts.length} risque(s) ouvert(s) au total.` : `${st.ouverts.length} risque(s) ouvert(s), tous les risques élevés ont une action.`,
      pourquoi: "Un risque est un problème qui <b>pourrait</b> arriver : on agit avant. Un risque élevé sans action, c'est attendre qu'il se produise.",
      options: [["Ajouter une action", esGo("risques", "registre"), "Ouvre le registre des risques"], pb.length ? ["Suivre les problèmes", esGo("risques", "problemes"), "Risques qui se sont produits"] : null, ["Revoir avec le catalogue", esGo("risques", "catalogue"), "Risques types à ne pas oublier"]].filter(Boolean) });
    // Actions
    const ret = st.retard; const vieille = ret.reduce((m, x) => Math.max(m, diffJ(x.a.echeance, today())), 0);
    // mêmes seuils que le contrôle « retard » du bilan de santé : plus de 5 actions ou une de plus de 30 jours = hors limites
    V.push({ id: "actions", nom: "Actions", niv: !ret.length ? "ok" : ret.length > 5 || vieille > 30 ? "r" : "o", val: String(ret.length), repere: ret.length ? `en retard, la plus ancienne de ${vieille} j` : "aucune action en retard",
      constat: ret.length ? `${ret.length} action(s) en retard : ${ret.slice(0, 3).map(x => `« ${esc(tronque(x.a.texte, 50))} »`).join(", ")}${ret.length > 3 ? "…" : ""}.` : "Toutes les actions sont dans les temps.",
      pourquoi: "Une action en retard est souvent une décision ou une ressource qui manque. Relancer tôt évite qu'elles ne s'accumulent et fassent glisser le planning.",
      options: [["Voir mes actions", 'data-act="es-go" data-m="mine" data-s="actions"', "Relancer, replanifier ou clore"], ["Registre complet", esGo("decisions", "actions"), ""]] });
    // Périmètre
    const xp = ax("perimetre"); const chg = chgOuverts(p);
    V.push({ id: "perimetre", nom: "Périmètre", niv: xp ? xp.niv : "ok", val: xp ? "Dérive" : "Stable", repere: chg.length ? `${chg.length} changement${chg.length > 1 ? "s" : ""} en analyse` : "aucun changement en attente",
      constat: xp ? esc(xp.constat) : chg.length ? `${chg.length} demande(s) de changement à instruire.` : "Les changements acceptés restent sous les limites convenues.",
      pourquoi: "Une <b>demande de changement</b> protège le périmètre : tout ajout passe par une évaluation (coût, délai) et une décision écrite.",
      options: [xp?.niv === "r" ? ["Escalader au sponsor", 'data-act="tol-escalade"', "Message prêt, à relire"] : null, ["Demandes de changement", esGo("decisions", "changements"), ""]].filter(Boolean) });
    return V;
  }
  function esCarteVitale(v, sel) {
    const k = esEtat[v.niv] || esEtat.na;
    const jauge = v.jauge != null ? `<span class="es-jauge"><span class="${v.jaugeNeutre ? "neutre" : k[1]}" style="width:${v.jauge}%"></span>${v.marque != null ? `<i style="left:${v.marque}%"></i>` : ""}</span>` : "";
    return `<button class="es-vitale ${sel ? "sel" : ""} ${k[1]}" data-act="es-vital" data-id="${v.id}" aria-pressed="${sel}">
      <span class="es-vit-haut">${v.nom}<b class="${k[1]}">${k[0]}</b></span><span class="es-vit-val">${v.val}</span>${jauge}<span class="es-vit-rep">${v.repere}</span></button>`;
  }
  function esDetailVitale(v) {
    return `<section class="es-detail">
      <div class="es-col"><div class="es-lab">${esIco("search")}Constat</div><p>${v.constat}</p></div>
      <div class="es-col doux"><div class="es-lab">${esIco("school")}Pourquoi c'est important</div><p>${v.pourquoi}</p></div>
      <div class="es-col"><div class="es-lab">${esIco("wrench")}${v.niv === "ok" ? "Pour aller plus loin" : "Comment rectifier"}</div>
        ${v.options.map((o, i) => `<button class="es-option ${i === 0 && v.niv !== "ok" ? "prim" : ""}" ${o[1]}><b>${o[0]}</b>${o[2] ? `<span>${i === 0 && v.niv === "r" ? "Recommandé · " : ""}${o[2]}</span>` : ""}</button>`).join("")}</div>
    </section>`;
  }

  // ─── Page « Où en est le projet ? »
  // frise réduite des jalons, pour la Synthèse (la frise complète reste dans Planning)
  function esMiniFrise(p) {
    const J = (p.planning?.methode ? p.planning.jalons : []).filter(j => j.date).sort((a, b) => a.date.localeCompare(b.date));
    if (!J.length) return "";
    const t = today(); const d0 = [p.dateDebut, J[0].date].filter(Boolean).sort()[0]; const d1 = [p.dateFin, J[J.length - 1].date].filter(Boolean).sort().pop();
    const tot = Math.max(1, diffJ(d0, d1)); const pos = d => Math.max(0, Math.min(100, diffJ(d0, d) / tot * 100));
    const etat = j => j.atteint ? "fait" : j.date < t ? "retard" : "avenir";
    const nRet = J.filter(j => etat(j) === "retard").length;
    return `<section class="es-carte es-minifrise"><div class="es-carte-tete"><h2>Jalons · ${J.filter(j => j.atteint).length} sur ${J.length} atteints${nRet ? `, <span class="es-txt-rouge">${nRet} en retard</span>` : ""}</h2><button class="es-lien-txt" ${esGo("planif", "hfrise")}>Frise complète, dates initiales et revues</button></div>
      <div class="es-mf"><div class="es-mf-ligne"></div>${t >= d0 && t <= d1 ? `<div class="es-mf-auj" style="left:${pos(t)}%"><span>aujourd'hui</span></div>` : ""}
        ${J.map((j, i) => `<div class="es-mf-j ${etat(j)} ${i % 2 ? "bas" : "haut"} ${pos(j.date) > 88 ? "fin" : pos(j.date) < 12 ? "debut" : ""}" style="left:${pos(j.date)}%" title="${esc(j.nom)} · ${fmtDate(j.date)}${j.atteint ? " · atteint" : j.date < t ? " · en retard" : ""}"><i></i><span><b>${esc(tronque(j.nom, 22))}</b>${esJ(j.date)}</span></div>`).join("")}</div></section>`;
  }
  function vueEsEtat(p) {
    const V = esVitales(p); const H = horsTolerance(p); let B = null; try { B = bilanSante(p); } catch (_) {}
    const rouges = V.filter(v => v.niv === "r"), ocres = V.filter(v => v.niv === "o");
    // Un seul verdict : le nombre de points 🔴 du bilan (le même que la pastille du menu et la page « Écarts à traiter »)
    const nR = B ? B.r : rouges.length, nO = B ? B.o : ocres.length;
    const themesR = B ? [...new Set(B.alertes.filter(a => a.niv === "r").map(a => (ES_TH[a.theme] || a.theme).toLowerCase()))] : rouges.map(x => x.nom.toLowerCase());
    const titre = H.length ? `Le projet sort de ses limites : ${H.map(x => AXES_TOL[x.axe].nom.toLowerCase()).join(", ")}`
      : nR ? `${nbTxt(nR, "point à traiter", "points à traiter")} : ${themesR.slice(0, 3).join(", ")}`
      : nO ? `Le projet avance, ${nbTxt(nO, "point à surveiller", "points à surveiller")}` : "Le projet est dans les clous";
    if (ui.esVitalP !== p.id) { ui.esVitalP = p.id; ui.esVital = null; }
    if (!V.some(v => v.id === ui.esVital)) ui.esVital = (rouges[0] || ocres[0] || V[0]).id;
    const v = V.find(x => x.id === ui.esVital);
    const ensuite = prochainsPlanning(p).slice(0, 5);
    const c = (() => { try { return coachDuJour(p); } catch (_) { return null; } })();
    return esTete(esFilProjet(p), titre, "", esBtn(`${esIco("edit")}Journal de bord`, esGo("cockpit", "journal")) + esBtn(`${esIco("share")}Rapport à partager`, 'data-act="tu-rapport"'))
      + `<div class="es-vitales">${V.map(x => esCarteVitale(x, x.id === v.id)).join("")}</div>` + esDetailVitale(v) + esMiniFrise(p)
      + `<div class="es-deux">
        <section class="es-carte"><div class="es-carte-tete"><h2>Ensuite</h2><button class="es-lien-txt" data-act="es-nav" data-id="planning">Agenda complet</button></div>
          ${ensuite.length ? `<ul class="es-liste-dates">${ensuite.map(x => `<li><b>${esJ(x.d)}</b><span>${esc(x.txt)}${x.sous ? ` <em>${esc(x.sous)}</em>` : ""}</span></li>`).join("")}</ul>` : `<p class="es-vide">Rien de prévu au planning.</p>`}</section>
        <section class="es-carte"><div class="es-carte-tete"><h2>Santé du projet</h2><button class="es-lien-txt" data-act="es-go" data-m="mine" data-s="alertes">Détail</button></div>
          ${B ? `<div class="es-score">${esChip(B.niveau === "bon" ? "ok" : B.niveau === "moyen" ? "o" : "r", LIB_SCORE[B.niveau])}<span>${B.r} à traiter · ${B.o} à surveiller · ${nbTxt(B.b, "conseil", "conseils")}</span></div>
            ${B.alertes.filter(a => a.niv === "r").slice(0, 3).map(a => `<p class="es-petit es-sante-ligne">${esIco("alert")}${esc(tronque(a.constat, 90))}</p>`).join("")}` : ""}
          ${c?.pas ? `<div class="es-suite">${esIco("flag")}<div><span>Prochaine chose à faire · ${esc(c.e.nom)}</span><b>${esc(c.pas.lib)}</b></div></div>` : ""}</section>
      </div>`;
  }

  // ─── Page « Ce qui ne va pas » : le bilan de santé trié, au format Constat / Pourquoi / Corriger
  const ES_TH = { tolerance: "Tolérances", planning: "Planning", budget: "Budget", risques: "Risques", actions: "Actions", reunions: "Réunions", fiche: "Fiche projet", livrables: "Livrables", backlog: "Backlog", etape: "Étape", benefices: "Bénéfices", conduite: "Conduite", formation: "Formation", mco: "MCO", qualite: "Qualité" };
  // Une ligne par écart, rangée par thème ; l'écart sélectionné se détaille à droite
  function vueEsAlertes(p) {
    const B = bilanSante(p); const f = ui.esFiltre || "tout";
    const thNom = th => ES_TH[th] || "Autres";
    const lien = it => `<button class="es-lien-txt" data-act="sa-go" data-k="${it.k}" data-id="${esc(it.id || "")}" data-m="${esc(it.m || "")}" data-s="${esc(it.s || "")}"${it.crit ? ` data-crit="${esc(it.crit)}"` : ""}>${esc(tronque(it.lib, 80))}</button>`;
    const txt = a => window.I18N?.translateText(a.constat) || a.constat;
    // tuiles par thème (rouge et orange)
    const TH = [...new Set(B.alertes.filter(a => a.niv !== "b").map(a => a.theme))].map(th => { const L = B.alertes.filter(a => a.theme === th && a.niv !== "b"); return { th, r: L.filter(a => a.niv === "r").length, o: L.filter(a => a.niv === "o").length }; })
      .sort((a, b) => b.r - a.r || b.o - a.o);
    const axe = TH.some(x => x.th === ui.esAxe) ? ui.esAxe : null;
    const tuiles = TH.length ? `<div class="es-ec-tuiles">${TH.map(x => `<button class="es-ec-tuile ${x.r ? "rouge" : "ocre"} ${axe === x.th ? "on" : ""}" data-act="es-ec-axe" data-id="${x.th}" aria-pressed="${axe === x.th}"><span>${thNom(x.th)}</span><b>${x.r + x.o}</b><small>${x.r ? `${x.r} hors limites` : ""}${x.r && x.o ? " · " : ""}${x.o ? `${x.o} à surveiller` : ""}</small></button>`).join("")}</div>` : "";
    const visibles = (f === "acc" ? B.acceptees : B.alertes.filter(a => f === "tout" ? a.niv !== "b" : a.niv === f)).filter(a => !axe || a.theme === axe);
    const sel = visibles.find(a => a.id === ui.esEcSel) || visibles[0];
    const ligne = a => `<button class="es-ec-ligne ${sel && a.id === sel.id ? "on" : ""}" data-act="es-ec-sel" data-id="${a.id}" aria-pressed="${sel && a.id === sel.id}"><span class="es-pt ${a.niv === "b" ? "" : a.niv}"></span><span class="es-ec-axe">${thNom(a.theme)}</span><span class="es-ec-lib">${esc(tronque(txt(a), 110))}</span>${f !== "acc" && a.gain ? `<span class="es-ec-gain" title="Points gagnés sur l'indice de tenue si tu traites cet écart">+${a.gain}</span>` : ""}${esIco("chevR")}</button>`;
    const MAXO = 3; const tout = ui.esEcTout || axe || f !== "tout";
    const groupe = (niv, titre, cls) => { let L = visibles.filter(a => a.niv === niv); if (!L.length) return ""; const n = L.length; if (niv === "o" && !tout) L = L.slice(0, MAXO);
      return `<div class="es-ec-groupe ${cls}">${titre} · ${n}</div>${L.map(ligne).join("")}${n > L.length ? `<button class="es-ec-plus" data-act="es-ec-tout">Voir les ${n - L.length} autres</button>` : ""}`; };
    const liste = f === "acc" ? (visibles.length ? `<div class="es-ec-groupe">Acceptés · ${visibles.length}</div>${visibles.map(ligne).join("")}` : `<p class="es-vide">Aucun écart accepté.</p>`)
      : visibles.length ? groupe("r", "Hors limites", "rouge") + groupe("o", "À surveiller", "ocre") + groupe("b", "Conseils", "bleu") : `<p class="es-vide">${B.alertes.length ? "Rien dans ce filtre." : "Tous les contrôles applicables sont au vert."}</p>`;
    const acc = sel && f === "acc";
    const detail = sel ? `<aside class="es-ec-detail" aria-live="polite">
        <div class="es-ec-d-axe">${esChip(sel.niv === "r" ? "r" : sel.niv === "o" ? "o" : "b", sel.niv === "r" ? "Hors limites" : sel.niv === "o" ? "À surveiller" : "Conseil")}<span>${thNom(sel.theme)}</span></div>
        <h2>${esc(txt(sel))}</h2>
        ${sel.items?.length ? `<div class="es-ecart-items">${sel.items.slice(0, 5).map(lien).join("")}${sel.items.length > 5 ? `<span>et ${sel.items.length - 5} autre(s)</span>` : ""}</div>` : ""}
        ${esPourquoi(esc(sel.pourquoi))}
        ${!acc && sel.gain ? `<p class="es-ec-effet">${esIco("pulse")}<span>Si tu le traites : <b>+${sel.gain} points</b> sur l'indice de tenue (${B.score} → ${B.score + sel.gain})${sel.niv === "r" && B.r === 1 ? `, et le verdict passe à « ${B.o ? LIB_SCORE.moyen : LIB_SCORE.bon} »` : sel.niv === "o" && !B.r && B.o === 1 ? `, et le verdict passe à « ${LIB_SCORE.bon} »` : ""}.</span></p>` : ""}
        ${acc ? `<p class="es-petit">Accepté le ${fmtDate(sel.acc.le)}${sel.acc.motif ? ` : « ${esc(sel.acc.motif)} »` : ""}${sel.acc.revoirLe ? ` · à revoir le ${fmtDate(sel.acc.revoirLe)}` : ""}</p>${esBtn("Réactiver", `data-act="sa-reactiver" data-id="${sel.id}"`)}`
          : `<div class="es-ec-d-btns">${sel.id === "tolerance" ? esBtn("Escalader au sponsor", 'data-act="tol-escalade"', true) : ""}${esBtn(esc(sel.corriger), `data-act="sa-go" data-k="page" data-m="${sel.go[0]}" data-s="${sel.go[1] || ""}"`, sel.id !== "tolerance" && sel.niv === "r")}</div>
          <div class="es-ec-d-pied"><button class="es-lien-txt discret" data-act="sa-accepter" data-id="${sel.id}">Accepter l'écart</button>${sel.theme === "tolerance" ? `<button class="es-lien-txt discret" ${esGo("mine", "tolerances")}>Régler les seuils</button>` : ""}</div>`}
      </aside>` : "";
    const filtres = [["tout", "Hors limites et à surveiller"], ["b", `Conseils · ${B.b}`], ["acc", `Acceptés · ${B.acceptees.length}`]];
    const noms = TH.filter(x => x.r).map(x => (window.I18N?.translateText(thNom(x.th)) || thNom(x.th)).toLowerCase());
    const titre = !B.r && !B.o ? "Aucun écart à traiter" : !B.r ? `Rien hors limites, ${nbTxt(B.o, "point à surveiller", "points à surveiller")}` : `${nbTxt(B.r, "écart hors limites", "écarts hors limites")} : ${noms.slice(0, 3).join(", ")}`;
    return esTete(esFilProjet(p), titre, "", aEscalader(p).length ? esBtn("Préparer l'escalade", 'data-act="tol-escalade"', true) : "")
      + tuiles
      + `<div class="es-ec-cadre"><div class="es-ec-liste">${liste}</div>${detail}</div>`
      + `<div class="es-ec-bas"><div class="es-pills es-filtres">${filtres.map(([k, t]) => `<button class="es-pill ${f === k ? "on" : ""}" data-act="es-filtre" data-id="${k}">${t}</button>`).join("")}${axe ? `<button class="es-pill" data-act="es-ec-axe" data-id="">Tous les thèmes</button>` : ""}</div>
        <span class="es-ec-score" title="L'indice compte les contrôles réussis, pondérés : hors limites 15, à surveiller 6, conseil 2. Il sert à suivre la tendance semaine après semaine ; le verdict du projet, lui, suit seulement les points hors limites et à surveiller.">Indice de tenue <b>${B.score} / 100</b> ${esIco("help")}</span></div>`;
  }

  // ─── Page « Mes actions »
  function vueEsActions(p) {
    const t = today(); const TOUT = actionsToutes(p).filter(x => !x.a.fait);
    const ORIG = [["tout", "Toutes"], ["risque", "Risques"], ["reunion", "Réunions"], ["prepa", "Préparation"], ["decision", "Décisions"], ["autre", "Autres"]];
    const origine = x => x.src === "risque" ? "risque" : x.a.auto ? "prepa" : x.src === "reunion" ? "reunion" : x.src === "decision" ? "decision" : "autre";
    const fo = ORIG.some(o => o[0] === ui.esActSrc) ? ui.esActSrc : "tout";
    const L = TOUT.filter(x => fo === "tout" || origine(x) === fo).sort((a, b) => (a.a.echeance || "9999").localeCompare(b.a.echeance || "9999"));
    const filtres = `<div class="es-pills es-filtres" role="group" aria-label="Origine des actions">${ORIG.map(([k, nom]) => { const nb = k === "tout" ? TOUT.length : TOUT.filter(x => origine(x) === k).length; return nb || k === "tout" ? `<button class="es-pill ${fo === k ? "on" : ""}" data-act="es-act-src" data-id="${k}" aria-pressed="${fo === k}">${nom} · ${nb}</button>` : ""; }).join("")}</div>`;
    const ret = L.filter(x => x.a.echeance && x.a.echeance < t), sem = L.filter(x => x.a.echeance && x.a.echeance >= t && x.a.echeance <= addJ(t, 7)),
      apres = L.filter(x => x.a.echeance && x.a.echeance > addJ(t, 7)), sans = L.filter(x => !x.a.echeance);
    const ligne = x => `<tr><td class="es-td-check"><button class="es-check" data-act="es-fait" data-p="${p.id}" data-id="${x.a.id}" aria-label="Marquer comme faite" title="C'est fait"></button></td>
      <th scope="row"><button class="es-lien-txt fort" data-act="aj-go" data-p="${p.id}" data-k="action" data-id="${x.a.id}">${esc(x.a.texte || "Action sans libellé")}</button><span class="es-td-sous">${esc(tronque(x.lib || "", 70))}</span></th>
      <td>${esc(x.a.responsable || "")}</td><td class="es-td-date">${x.a.echeance ? esJ(x.a.echeance) : "—"}</td>
      <td>${x.a.echeance && x.a.echeance < t ? `<span class="es-txt-rouge">${diffJ(x.a.echeance, t)} j de retard</span>` : ""}</td></tr>`;
    const ligneFaite = x => `<tr class="es-faite"><td class="es-td-check"><span class="es-check fait" aria-hidden="true">${esIco("check")}</span></td>
      <th scope="row"><button class="es-lien-txt" data-act="aj-go" data-p="${p.id}" data-k="action" data-id="${x.a.id}">${esc(x.a.texte || "Action sans libellé")}</button><span class="es-td-sous">${esc(tronque(x.lib || "", 70))}</span></th>
      <td>${esc(x.a.responsable || "")}</td><td class="es-td-date">${x.a.faitLe ? `faite le ${esJ(x.a.faitLe)}` : "faite"}</td><td></td></tr>`;
    const table = (titre, A, cls = "", replie = false, lig = ligne) => !A.length ? "" : replie ? `<details class="es-groupe-page es-replie"><summary><h2 class="${cls}">${titre} · ${A.length}</h2>${esIco("chevD")}</summary>${tableau(A, lig)}</details>` : `<section class="es-groupe-page"><h2 class="${cls}">${titre} · ${A.length}</h2>${tableau(A, lig)}</section>`;
    const tableau = (A, lig) => `<table class="es-table"><thead><tr><th scope="col" style="width:44px"><span class="sr-only">Fait</span></th><th scope="col" style="width:50%">Action</th><th scope="col">Responsable</th><th scope="col">Échéance</th><th scope="col"></th></tr></thead><tbody>${A.slice(0, 40).map(lig).join("")}</tbody></table>`;
    const att = p.decisions.filter(d => d.statut === "attente"); const stat = p.planning?.methode ? copilsAStatuer(p) : [];
    const titre = L.length ? `${L.length} action${L.length > 1 ? "s" : ""} ouverte${L.length > 1 ? "s" : ""}${ret.length ? `, ${ret.length} en retard` : ""}` : "Aucune action ouverte";
    const plusVieux = ret.length ? Math.max(...ret.map(x => diffJ(x.a.echeance, t))) : 0;
    const titreR = ret.length ? `${nbTxt(ret.length, "action en retard", "actions en retard")}${plusVieux > 21 ? `, la plus ancienne depuis ${plusVieux} j` : ""}` : titre;
    const faites = actionsToutes(p).filter(x => x.a.fait && (fo === "tout" || origine(x) === fo)).sort((a, b) => (b.a.faitLe || "").localeCompare(a.a.faitLe || ""));
    const tuile = (lib, n, sous, cls) => `<div class="es-ac-tuile ${n ? cls : ""}"><span>${lib}</span><b>${n}</b>${sous ? `<small>${sous}</small>` : ""}</div>`;
    return esTete(esFilProjet(p), titreR, ret.length ? `${L.length} ouvertes au total` : "", esBtn("Nouvelle action", esGo("decisions", "actions"), true) + esBtn("Exporter", esGo("decisions", "actions")))
      + `<div class="es-ac-tuiles">${tuile("En retard", ret.length, ret.length ? `plus ancienne : ${plusVieux} j` : "", "rouge")}${tuile("Cette semaine", sem.length, "", "ocre")}${tuile("Plus tard", apres.length, "", "")}${tuile("Sans échéance", sans.length, sans.length ? "à dater" : "", "")}</div>`
      + `<div class="es-ac-barre">${filtres}<label class="es-bascule"><input type="checkbox" data-act="es-act-faites" ${ui.esActFaites ? "checked" : ""}><span></span>Afficher les terminées (${faites.length})</label></div>`
      + `<div class="es-colonnes"><div class="es-col-princ">${table("En retard", ret, "rouge")}${table("Cette semaine", sem)}${table("Plus tard", apres, "", true)}${table("Sans échéance", sans, "", true)}${!L.length ? `<p class="es-vide">Rien à faire pour l'instant.</p>` : ""}${ui.esActFaites ? table("Terminées", faites, "vert", false, ligneFaite) : ""}</div>
        <aside class="es-aside">
          <h2>Décisions à obtenir</h2>
          ${att.length || stat.length ? att.map(d => `<div class="es-decision"><b>${esc(d.titre)}</b><span>${d.date ? `En attente depuis le ${fmtDate(d.date)} (${diffJ(d.date, t)} j)` : "En attente"}</span>${esBtn("Ouvrir", esGo("decisions", "decisions"))}</div>`).join("")
            + stat.map(r => `<div class="es-decision"><b>Statuer sur les décisions du copil du ${fmtDate(r.date)}</b>${esBtn("Statuer", esGo("decisions", "decisions"))}</div>`).join("") : `<p class="es-vide">Aucune décision en attente.</p>`}
          ${esPourquoi("Une décision qui traîne bloque l'équipe sans que personne ne le voie. Note qui doit trancher et pour quand, et inscris-la au prochain copil.")}
        </aside></div>`;
  }

  // ─── Page « Exporter ou supprimer » (Réglages du projet)
  function vueEsProjet(p) {
    const nb = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
    const reu = (p.planning?.reunions || []).filter(r => !r.annulee).length;
    return esTete(esFilProjet(p), "Exporter ou supprimer le projet", "")
      + `<div class="es-carte es-prj-bloc"><h3>Exporter une copie</h3><p class="es-petit">Télécharge le fichier du projet (avec les fiches de ses interlocuteurs) : pour le garder de côté ou l'envoyer à un autre PO, qui l'importera dans son Cockpit.</p>${esBtn("Télécharger le fichier du projet", `data-act="rg-export" data-id="${p.id}"`)}</div>
      <div class="es-carte es-prj-bloc es-prj-danger"><h3>Supprimer le projet</h3><p class="es-petit">Le projet disparaît de Cockpit avec tout son contenu : ${nb(p.risques.length, "risque", "risques")}, ${nb(p.actions.length, "action", "actions")}, ${nb(reu, "réunion", "réunions")}, ${nb((p.livrables || []).length, "livrable", "livrables")}. Les personnes de l'annuaire et les modèles de documents restent.</p>${esBtn("Supprimer ce projet…", `data-act="rg-suppr" data-id="${p.id}"`)}</div>`;
  }

  // ─── Page « Tolérances » : les marges accordées par le sponsor, qui décident des pastilles rouges
  function vueEsTolerances(p) {
    let tol = []; try { tol = evalTolerance(p); } catch (_) {}
    const hors = tol.filter(x => x.niv === "r");
    return esTete(esFilProjet(p), hors.length ? `${hors.length} tolérance${hors.length > 1 ? "s" : ""} dépassée${hors.length > 1 ? "s" : ""} : ${hors.map(x => AXES_TOL[x.axe].nom.toLowerCase()).join(", ")}` : "Le projet reste dans ses tolérances",
      "Les marges convenues avec le sponsor. Au-delà, le menu passe au rouge et l'appli te propose d'escalader.", hors.length ? esBtn("Préparer le message au sponsor", `data-act="es-escalade" data-p="${p.id}"`, true) : "")
      + esPourquoi("La tolérance est la marge que le sponsor t'a confiée au cadrage. Tant que tu es dedans, tu décides seul·e ; au-delà, c'est à lui d'arbitrer. Des seuils trop larges cachent les dérives, trop serrés ils déclenchent des alertes pour rien.")
      + `<div class="es-edit-barre">${esEdite("tolerances") ? `<span class="es-petit">Mode saisie</span>${esBtnE("Terminer", "tolerances", "", true)}` : `<span class="es-petit">Lecture</span>${esBtnE("Modifier les seuils", "tolerances", "1")}`}</div><div class="es-tol">${blocToleranceFiche(p, !esEdite("tolerances"))}</div>`;
  }

  // ─── Page « Étape » : le parcours du coach
  const ES_GLOSSAIRE = [["Sponsor", "la personne qui porte le projet, arbitre et débloque les moyens."], ["Copil", "comité de pilotage : le rendez-vous où le sponsor prend les décisions."], ["Jalon", "une date clé, qui marque la fin d'une étape ou un livrable attendu."], ["Tolérance", "la marge accordée par le sponsor avant de devoir l'alerter."], ["Recette", "la vérification, par le métier, que ce qui est livré fonctionne."], ["Go / No-Go", "la décision de mettre en production, ou non, à une date donnée."]];
  function vueEsEtape(p) {
    const A = etapesActives(p); const cour = etapeCoachCourante(p);
    const e = ui.essEtapeVue && ETAPE[ui.essEtapeVue] && etapesCoach(p).some(x => x.id === ui.essEtapeVue) ? ETAPE[ui.essEtapeVue] : cour;
    if (!e) return esTete(esc(p.nom), "Les étapes du projet ne sont pas définies", "Choisis les étapes dans la fiche du projet pour être guidé pas à pas.", esBtn("Ouvrir la fiche", esGo("identite", "fiche"), true));
    const C = COACH[e.id] || {}; const P = pasCoach(p, e); const faits = P.filter(x => x.fait), afaire = P.filter(x => !x.fait);
    const crit = criteresEtape(p, e); const d = datesEtape(p, e.id); const iCour = A.length ? rangCourant(p, A) : -1;
    const iC = A.length ? Math.max(0, A.findIndex(x => x.id === e.id)) : -1; const estCour = e.id === cour?.id;
    const pc = d.debut && d.fin && d.fin > d.debut ? Math.max(0, Math.min(100, Math.round(diffJ(d.debut, today()) / diffJ(d.debut, d.fin) * 100))) : null;
    const frise = A.length ? `<div class="es-frise-etapes">${A.map((x, i) => `<div class="${i < iCour ? "fini" : i === iCour ? "cours" : ""}"><span></span><em>${esc(x.court || x.nom)}</em></div>`).join("")}</div>` : "";
    const obst = estCour ? aEscalader(p) : [];
    const suiv = A[iC + 1];
    const etatE = !A.length ? "" : iC < iCour ? " · terminée" : iC > iCour ? " · à venir" : "";
    const reste = afaire.length; const critKo = crit.filter(c => !c.ok).length;
    const titreM = estCour && suiv ? (reste || critKo ? `${esc(e.nom)} : ${[reste ? nbTxt(reste, "tâche", "tâches") : "", critKo ? nbTxt(critKo, "critère", "critères") : ""].filter(Boolean).join(" et ")} avant de passer en « ${esc(suiv.court || suiv.nom)} »` : `${esc(e.nom)} : tout est prêt pour passer en « ${esc(suiv.court || suiv.nom)} »`)
      : estCour ? `${esc(e.nom)} : ${reste ? `encore ${nbTxt(reste, "tâche", "tâches")}` : "tout est fait pour cette étape"}` : `${esc(e.nom)} : ${esc(C.objectif || e.desc || "")}`;
    const R = 16, CIRC = 2 * Math.PI * R, fr = P.length ? faits.length / P.length : 0;
    const anneau = `<svg class="es-anneau" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${R}" class="fond"/><circle cx="20" cy="20" r="${R}" class="plein" stroke-dasharray="${(fr * CIRC).toFixed(1)} ${CIRC.toFixed(1)}" transform="rotate(-90 20 20)"/><text x="20" y="23.5" text-anchor="middle">${faits.length}/${P.length}</text></svg>`;
    const nbVis = ui.esMisTout ? afaire.length : 3;
    // la tâche ouvre sa page (ou son modèle) : le titre est cliquable comme le bouton à droite
    const lienTache = x => !x.lien ? ["", ""] : ["Ouvrir", `data-act="es-tache" data-tache="${esc(x.cle)}" data-lien="${esc(x.lien.slice(0, 3).join("|"))}"`];
    const tache = (x, n) => `<div class="es-mission"><button class="es-check" data-act="es-coach-fait" data-p="${p.id}" data-id="${esc(x.cle)}" aria-label="C'est fait" title="C'est fait"></button><span class="es-num">${n}</span><div class="es-mission-txt">${(([lib, attrs]) => attrs ? `<button class="es-mission-lien" ${attrs} title="${lib === "Modèle" ? "Voir le modèle" : "Ouvrir la page"}">${esc(x.lib)}</button>` : `<b>${esc(x.lib)}</b>`)(lienTache(x))}${pqPli(x.pourquoi, "pq-pli es-pq")}</div>${(([lib, attrs]) => attrs ? esBtn(lib, attrs) : "")(lienTache(x))}</div>`;
    return esTete(`${esc(p.nom)} · ${A.length ? `étape ${Math.min(iC + 1, A.length)} sur ${A.length}${etatE}` : "d'après les dates"} · ${libDates(d)}`, titreM, estCour ? esc(C.objectif || "") : "", enTimeline(p) && estCour && iCour < A.length ? esBtn(suiv ? `Passer à « ${esc(suiv.court || suiv.nom)} »` : "Clore le projet", 'data-act="et-suivante"') : "")
      + frise
      + (A.length && !estCour && cour ? `<div class="es-tard-bandeau es-etape-etat">${esIco(iC < iCour ? "check" : "flag")}<div><b>${iC < iCour ? "Étape terminée" : "Étape à venir"} : ton projet est en « ${esc(cour.court || cour.nom)} ».</b><span>${iC < iCour ? (critKo ? `Il reste ${nbTxt(critKo, "critère de sortie non rempli", "critères de sortie non remplis")} : tu peux encore ${critKo > 1 ? "les" : "le"} régler ici.` : "Tout est en ordre pour cette étape.") : "Tu peux la préparer, mais rien ne presse."}</span></div><button class="es-btn" data-act="es-go" data-m="mine" data-s="etape" data-e="${cour.id}">Aller à l'étape en cours</button></div>` : "") // l'en-tête ne dit plus où en est le projet : on le rappelle quand l'étape affichée n'est pas celle en cours
      + `<section class="es-mi-avance">${anneau}<div><b>${reste ? `${nbTxt(reste, "tâche restante", "tâches restantes")} · ${faits.length} déjà faite${faits.length > 1 ? "s" : ""}` : (P.length > 1 ? `Les ${P.length} tâches sont faites` : "La tâche est faite")}</b>${pc != null ? `<span class="es-jauge"><span class="neutre" style="width:${pc}%"></span></span><em>${pc} % du temps de l'étape écoulé${d.fin ? ` · fin prévue le ${esJ(d.fin)}` : ""}</em>` : ""}</div></section>`
      + (obst.length ? `<section class="es-obstacle">${esIco("error")}<div><b>Obstacle : ${esc(obst.map(x => `${(window.I18N?.translateText(AXES_TOL[x.axe].nom) || AXES_TOL[x.axe].nom).toLowerCase()} ${window.I18N?.translateText(x.constat) || x.constat}`).join(" · "))}</b>${pqPli(POURQUOI_AJ.obstacle, "pq-pli es-pq")}</div>${esBtn("Corriger", 'data-act="es-go" data-m="mine" data-s="alertes"', true)}</section>` : "")
      + (estCour && !obst.some(x => x.axe === "risques") ? bandeauRisques(p) : "")
      + (estCour ? (() => { const M = manquesPasses(p); if (!M.length) return "";
          return `<section class="es-carte es-rattraper"><h2>${esIco("error")}À rattraper des étapes précédentes · ${M.length}</h2><p class="es-petit">Ces points de sortie n'étaient pas remplis quand le projet est passé à l'étape suivante. Ils restent à faire.</p>${M.map(({ e: ep, x }) => { const g = critPage(x.lib); const lib = `${esc(ep.court || ep.nom)} : ${esc(window.I18N?.translateText(x.lib) || x.lib)}`;
            return g ? `<button class="es-critere es-critere-lien" ${esGo(g[1], g[2])} data-crit="${esc(x.lib)}" title="Ouvrir la page">${esIco("circle")}<span>${lib}</span>${esIco("chevR")}</button>` : `<div class="es-critere">${esIco("circle")}<span>${lib}</span></div>`; }).join("")}</section>`; })() : "")
      + `<section class="es-groupe-page"><h2>${estCour ? (reste > nbVis ? "Par quoi commencer" : "À faire maintenant") : iC < iCour ? "Ce qui restait à faire" : "Ce qui t'attendra"}</h2>${afaire.length ? `<div class="es-liste">${afaire.slice(0, nbVis).map((x, k) => tache(x, k + 1)).join("")}</div>${afaire.length > nbVis ? `<button class="es-ec-plus es-plus-lien" data-act="es-mis-tout">Voir les ${afaire.length - nbVis} autres</button>` : ""}` : (() => { const reste = crit.filter(c => !c.ok); const rat = estCour ? manquesPasses(p).length : 0;
          if (!estCour) return `<p class="es-vide">Toutes les tâches de cette étape sont faites.</p>`;
          if (reste.length) return `<p class="es-petit es-reste-crit">Les tâches sont faites. ${nbTxt(reste.length, "critère reste à remplir pour sortir de l'étape", "critères restent à remplir pour sortir de l'étape")} :</p><div class="es-liste">${reste.map(c => { const g = critPage(c.lib); const lib = esc(window.I18N?.translateText(c.lib) || c.lib);
            return g ? `<button class="es-critere es-critere-lien" ${esGo(g[1], g[2])} data-crit="${esc(c.lib)}" title="Ouvrir la page">${esIco("circle")}<span>${lib}</span>${esIco("chevR")}</button>` : `<div class="es-critere">${esIco("circle")}<span>${lib}</span></div>`; }).join("")}</div>`;
          if (rat) return `<p class="es-vide">Les tâches et les critères de l'étape sont faits. Il reste ${nbTxt(rat, "point", "points")} à rattraper des étapes précédentes, ci-dessus.</p>`;
          return `<p class="es-vide">Tout est fait pour cette étape : tu peux passer à la suivante.</p>`; })()}</section>`
      + `<div class="es-deux"><section class="es-carte"><h2>Pour sortir de l'étape · ${crit.filter(c => c.ok).length} sur ${crit.length}</h2>${crit.length ? crit.map(c => { const g = critPage(c.lib); const lib = esc(window.I18N?.translateText(c.lib) || c.lib);
          return g ? `<button class="es-critere es-critere-lien ${c.ok ? "ok" : ""}" ${esGo(g[1], g[2])}${c.ok ? "" : ` data-crit="${esc(c.lib)}"`} title="Ouvrir la page">${esIco(c.ok ? "done" : "circle")}<span>${lib}</span>${esIco("chevR")}</button>` : `<div class="es-critere ${c.ok ? "ok" : ""}">${esIco(c.ok ? "done" : "circle")}<span>${lib}</span></div>`; }).join("") : `<p class="es-vide">Rien à vérifier automatiquement.</p>`}</section>
        <section class="es-carte"><h2>Outils de l'étape</h2><div class="es-outils-liste">${(e.pages || []).filter(g => pageDispo(p, g)).map(g => `<button class="es-pill" ${esGo(g.module, g.sub)}>${esc(g.nom)}</button>`).join("")}</div></section></div>`
      + `<details class="es-replie es-mode-emploi"><summary>${esIco("book")}<h2>Mode d'emploi complet de l'étape</h2><span class="es-petit">métier en 2 minutes, pièges, questions, déjà fait, mots à connaître</span>${esIco("chevD")}</summary>
        <div class="es-me-grille"><div><h3>Le métier en 2 minutes</h3><p>${esc(e.desc || "")}</p>
          ${C.pieges?.length ? `<h3>Pièges fréquents</h3>${C.pieges.map(x => `<div class="es-encart">${esc(x)}</div>`).join("")}` : ""}
          ${C.questions?.length ? `<h3>Questions à te poser</h3><ul>${C.questions.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>
        <div><h3>Déjà fait · ${faits.length} sur ${P.length}</h3>${faits.map(x => `<div class="es-critere ok">${esIco("done")}<span>${esc(x.lib)}</span></div>`).join("") || `<p class="es-vide">Rien pour l'instant.</p>`}
          <h3>Mots à connaître</h3>${ES_GLOSSAIRE.map(([m, d]) => `<p class="es-glose"><b>${m}</b> · ${d}</p>`).join("")}
          <div class="es-btns">${esBtn("Coach de toutes les étapes", esGo("cockpit", "coach"))}</div></div></div></details>`;
  }

  // ─── Page « Préparer & informer »
  function vueEsInformer(p) {
    const t = today(); const pl = p.planning?.methode ? p.planning : null; const nums = pl ? numerosCopil(pl) : new Map();
    const cop = pl ? pl.reunions.filter(r => !r.annulee && r.type === "copil" && r.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
    const prep = cop ? actionsToutes(p).filter(x => x.a.source?.id === cop.id || x.a.source?.reunionId === cop.id).sort((a, b) => (a.a.echeance || "").localeCompare(b.a.echeance || "")) : [];
    const lu = lundiDe(t); const F = p.flash?.[lu]; const M = F?.meteo || {};
    const ICO_M = { soleil: "sun", nuage: "cloud", pluie: "rain", orage: "storm" }; const CLS_M = { soleil: "vert", nuage: "ocre", pluie: "rouge", orage: "rouge" };
    const journal = Array.isArray(p.journal) ? p.journal.filter(x => (x.texte || "").trim()).map(x => x.date).sort().pop() : null;
    const faits = pl ? pl.reunions.filter(r => ["copil", "lancement"].includes(r.type) && realisee(r)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3) : [];
    const titre = cop ? `Prochain rendez-vous : ${esc(titreReu(cop, nums))} le ${fmtDate(cop.date)}` : "Aucun copil planifié";
    return esTete(esFilProjet(p), titre, "Ce qu'il faut préparer et envoyer, dans l'ordre. Les supports se remplissent avec les données du projet.")
      + `<section class="es-carte rv-encart"><div>${esIco("pulse")}<div><b>Revue de la semaine</b><span>${revueFaite(p) ? `Faite le ${fmtJM(p.revues[lundiDe(t)].faitLe)}.` : "10 minutes pour faire le point : météo, risques, actions, puis le flash report."}</span></div></div>${esBtn(revueFaite(p) ? "Revoir" : "Commencer", 'data-act="es-go" data-m="mine" data-s="revue"', !revueFaite(p))}</section>`
      + `<div class="es-deux">
        <section class="es-carte"><div class="es-carte-tete"><h2>${cop ? esc(titreReu(cop, nums)) : "Copil"}</h2>${cop ? esChip("na", `Dans ${diffJ(t, cop.date)} j`) : ""}</div>
          ${cop ? (prep.length ? prep.map(x => `<div class="es-critere ${x.a.fait ? "ok" : ""}">${esIco(x.a.fait ? "done" : "circle")}<span>${esc(x.a.texte)}${x.a.echeance ? ` · ${esJ(x.a.echeance)}` : ""}</span></div>`).join("") : `<p class="es-petit">Ordre du jour, diapos et compte rendu se préparent depuis la page du copil.</p>`)
            + `<div class="es-btns">${esBtn("Préparer le copil", `data-act="es-copil" data-id="${cop.id}"`, true)}${esBtn("Voir les diapos", `data-act="es-copil" data-id="${cop.id}" data-s="diapos"`)}</div>`
            : `<p class="es-petit">Planifie un copil depuis le planning pour présenter l'avancement au sponsor.</p>${esBtn("Ouvrir le planning", esGo("planif", "reunions"))}`}</section>
        <section class="es-carte"><div class="es-carte-tete"><h2>Flash report de la semaine</h2>${F?.envoyeLe ? esChip("ok", `Envoyé le ${esJ(F.envoyeLe)}`) : esChip("o", "Pas encore envoyé")}</div>
          ${Object.keys(AXES_METEO).map(k => M[k] ? `<div class="es-meteo">${esIco(ICO_M[M[k]], CLS_M[M[k]])}<span>${AXES_METEO[k]} · ${METEO[M[k]][1]}</span></div>` : "").join("") || `<p class="es-petit">Météo de la semaine à renseigner.</p>`}
          <div class="es-btns">${esBtn(F?.envoyeLe ? "Revoir le flash" : "Rédiger et envoyer", esGo("cockpit", "flash"), !F?.envoyeLe)}</div></section>
        <section class="es-carte"><h2>Rapport à partager</h2><p class="es-petit">Une page en lecture seule, à envoyer au sponsor ou à un collègue : état, écarts, décisions, prochaines étapes.</p><div class="es-btns">${esBtn("Créer le rapport", 'data-act="tu-rapport"')}</div></section>
        <section class="es-carte"><h2>Journal de bord</h2><p class="es-petit">${journal ? `Dernière note : ${fmtDate(journal)}.` : "Aucune note pour l'instant."} Une ligne par jour suffit pour retrouver le fil au moment du bilan.</p><div class="es-btns">${esBtn("Écrire la note du jour", esGo("cockpit", "journal"))}</div></section>
      </div>`
      + (faits.length ? `<section class="es-groupe-page"><h2>Déjà fait</h2><div class="es-liste">${faits.map(r => `<div class="es-mission">${esIco("done", "vert")}<b>${esc(titreReu(r, nums))}</b><span class="es-petit">${fmtDate(r.date)} · compte rendu diffusé</span></div>`).join("")}</div></section>` : "")
      + `<div class="es-outils"><span>Aussi</span><button class="es-pill" ${esGo("instances", "kickoff")}>Préparer le kick-off</button><button class="es-pill" ${esGo("instances", "reunions")}>Comptes rendus</button></div>`;
  }

  // ─── Page « Aujourd'hui » : tous les projets, une seule liste triée
  // nombre de lignes de la page (les actions en retard d'un projet comptent pour une ligne « Relancer »)
  const esCompteAuj = L => L.reduce((n, x) => n + aEscalader(x.p).length + x.sante.filter(a => a.id !== "tolerance").length + x.reunions.length + x.jalons.length
    + x.l8.mep.length + x.l8.form.length + x.l8.pres.length + (x.retard.length ? 1 : 0) + x.jour.length + x.crs.length + x.statuer.length + x.gng.length
    + x.flash.length + x.benef.length + x.renouv.length + x.docs.length + x.revues.length, 0);
  function vueEsAujourdhui() {
    const t = today(); const L = aFaireAujourdhui();
    const go = (p, k, id) => `data-act="aj-go" data-p="${p.id}" data-k="${k}" data-id="${esc(id)}"`;
    const item = (ico, cls, titre, sous, droite, pq = "") => `<div class="es-item">${esIco(ico, cls)}<div class="es-item-txt"><b>${titre}</b>${sous ? `<span>${sous}</span>` : ""}${pqPli(pq, "pq-pli es-pq")}</div><div class="es-item-btns">${droite || ""}</div></div>`;
    const maintenant = [], jour = [], avancer = [], attendre = [];
    L.forEach(x => {
      const p = x.p; const nom = esc(p.nom);
      aEscalader(p).forEach(tl => maintenant.push(`<section class="es-urgent"><div class="es-urgent-tete">${esIco("error", "rouge")}<div><b>Escalader : ${AXES_TOL[tl.axe].nom.toLowerCase()} hors tolérance</b><span>${nom} · ${esc(tl.constat)}</span></div>${esChip("r")}</div>
        ${esPourquoi("Au-delà de la marge convenue, ce n'est plus à toi de décider seul·e. Prévenir tôt le sponsor lui laisse le choix : accepter, ajouter des moyens ou réduire le périmètre.")}
        <div class="es-btns">${esBtn("Préparer le message au sponsor", `data-act="es-escalade" data-p="${p.id}"`, true)}${esBtn("Voir le détail", `data-act="es-go" data-p="${p.id}" data-m="mine" data-s="etat"`)}</div></section>`));
      x.sante.filter(a => a.id !== "tolerance").forEach(a => maintenant.push(item("alert", "rouge", esc(a.constat), `${nom} · ${esc(a.pourquoi)}`, esBtn(esc(a.corriger), `data-act="es-go" data-p="${p.id}" data-m="${a.go[0]}" data-s="${a.go[1] || ""}"`, true))));
      x.reunions.forEach(({ r, titre }) => jour.push(item("calendar", "", `${heureOk(r.heure)} · ${esc(titre)}`, nom, esBtn("Ouvrir", go(p, "reunion", r.id)))));
      x.jalons.forEach(j => jour.push(item("flag", "", esc(j.nom), `${nom} · jalon prévu aujourd'hui : est-il atteint ?`, esBtn("Ouvrir", go(p, "jalon", j.id)), POURQUOI_AJ.jalon)));
      x.l8.mep.forEach(m => jour.push(item("flag", "", esc(m.lib), `${nom} · plan de mise en production`, esBtn("Ouvrir", go(p, "mep", m.id)), POURQUOI_AJ.mep)));
      x.l8.form.forEach(s => jour.push(item("board", "", `Formation : ${esc(s.titre)}`, nom, esBtn("Ouvrir", go(p, "formation", s.id)), POURQUOI_AJ.formation)));
      x.l8.pres.forEach(s => jour.push(item("board", "", `Saisir les présences : ${esc(s.titre)}`, nom, esBtn("Ouvrir", go(p, "formation", s.id)), POURQUOI_AJ.presences)));
      if (x.retard.length) { const v = x.retard[0]; jour.push(item("clock", "ocre", x.retard.length > 1 ? `Relancer ${x.retard.length} actions en retard` : esc(v.a.texte), `${nom} · ${x.retard.length > 1 ? esc((t2 => window.I18N?.translateText(t2) || t2)(`la plus ancienne : « ${tronque(v.a.texte, 50)} », ${diffJ(v.a.echeance, t)} j`)) : `${diffJ(v.a.echeance, t)} j de retard`}${v.a.responsable ? ` · ${esc(v.a.responsable)}` : ""}`, esBtn(x.retard.length > 1 ? "Voir" : "Ouvrir", x.retard.length > 1 ? `data-act="es-go" data-p="${p.id}" data-m="mine" data-s="actions"` : go(p, "action", v.a.id)), POURQUOI_AJ.retard)); }
      x.jour.forEach(v => jour.push(item("check", "", esc(v.a.texte), `${nom} · échéance aujourd'hui${v.a.responsable ? ` · ${esc(v.a.responsable)}` : ""}`, `<button class="es-check" data-act="es-fait" data-p="${p.id}" data-id="${v.a.id}" aria-label="Marquer comme faite" title="C'est fait"></button>`, POURQUOI_AJ.jour)));
      x.crs.forEach(({ r, titre }) => jour.push(item("edit", diffJ(r.date, t) > 3 ? "rouge" : "ocre", `${r.cr ? "Finaliser" : "Rédiger"} le compte rendu · ${esc(titre)}`, `${nom} · réunion du ${fmtDate(r.date)}`, esBtn("Ouvrir", go(p, "cr", r.id)), POURQUOI_AJ.cr)));
      x.statuer.forEach(({ r, titre }) => jour.push(item("scale", "", `Statuer sur les décisions du ${esc(titre)}`, nom, esBtn("Ouvrir", go(p, "statuer", r.id)), POURQUOI_AJ.statuer)));
      x.gng.forEach(j => jour.push(item("flag", "ocre", `Préparer le Go / No-Go : ${esc(j.nom)}`, `${nom} · mise en production le ${fmtDate(j.date)}`, esBtn("Ouvrir", go(p, "gonogo", j.id)), POURQUOI_AJ.gonogo)));
      x.flash.forEach(() => jour.push(item("megaphone", "", "Envoyer le flash report de la semaine", nom, esBtn("Ouvrir", go(p, "flash", "x")), POURQUOI_AJ.flash)));
      x.benef.forEach(b => jour.push(item("pulse", "", `Mesurer les bénéfices (M+${b.n})`, nom, esBtn("Ouvrir", go(p, "benefices", b.k)), POURQUOI_AJ.benefices)));
      x.renouv.forEach(r => jour.push(item("clock", "ocre", `Renouveler : ${esc(r.libelle)}`, `${nom} · échéance le ${fmtDate(r.echeance)}`, esBtn("Ouvrir", go(p, "renouv", r.id)), POURQUOI_AJ.renouv)));
      x.docs.forEach(d => jour.push(item("file", "ocre", esc(d.titre), `${nom} · livrable attendu le ${fmtDate(d.echeance)}`, esBtn("Ouvrir", go(p, "livrable", d.id)), POURQUOI_AJ.livrable)));
      x.revues.forEach(r => jour.push(item("shield", "", `Revoir le risque « ${esc(r.titre)} »`, `${nom} · revue prévue le ${fmtDate(r.revue)}`, esBtn("Ouvrir", go(p, "risque", r.id)), POURQUOI_AJ.revue)));
      if (x.coach?.pas) { const c = x.coach; avancer.push(item("flag", "bleu", esc(c.pas.lib), `${nom} · ${esc(c.e.nom)}`, (c.pas.lien ? esBtn("Ouvrir", `data-act="es-tache" data-p="${p.id}" data-tache="${esc(c.pas.cle)}" data-lien="${esc(c.pas.lien.join("|"))}"`) : "")
        + `<button class="es-check" data-act="es-coach-fait" data-p="${p.id}" data-id="${esc(c.pas.cle)}" aria-label="C'est fait" title="C'est fait"></button>` + `<button class="es-lien-txt discret" data-act="es-coach-tard" data-p="${p.id}" data-id="${esc(c.pas.cle)}">Plus tard</button>`, c.pas.pourquoi)); }
      if ([1, 5].includes(new Date(t + "T12:00").getDay()) && !revueFaite(p) && (p.risques.length || actionsToutes(p).length)) avancer.push(item("pulse", "bleu", "Faire la revue de la semaine (10 min)", `${nom} · météo, risques, actions, puis le flash report`, esBtn("Commencer", `data-act="es-go" data-p="${p.id}" data-m="mine" data-s="revue"`, true), "Une revue courte et régulière vaut mieux qu'une grosse remise à plat avant chaque copil : tu repères les dérives tant qu'elles sont petites, et ton flash report s'écrit presque tout seul."));
      if (x.coach?.passer) avancer.push(item("done", "vert", `Tous les critères de « ${esc(x.coach.e.nom)} » sont remplis`, nom, esBtn("Passer à la suite", `data-act="aj-passer" data-p="${p.id}" data-id="${x.coach.e.id}"`), POURQUOI_AJ.passer));
      if (x.coach?.fin) avancer.push(item("clock", "ocre", `« ${esc(x.coach.e.nom)} » se termine ${x.coach.fin.j < 0 ? `depuis ${-x.coach.fin.j} j` : x.coach.fin.j === 0 ? "aujourd'hui" : `dans ${x.coach.fin.j} j`}`, `${nom} · ${nbTxt(x.coach.fin.manque.length, "critère à remplir", "critères à remplir")}`, esBtn("Voir l'étape", `data-act="es-go" data-p="${p.id}" data-m="mine" data-s="etape"`), POURQUOI_AJ.finEtape));
      x.anticiper.gng.forEach(j => attendre.push(`${nom} : Go / No-Go « ${esc(j.nom)} » le ${esJ(j.date)}`));
      x.anticiper.renouv.forEach(r => attendre.push(`${nom} : renouvellement « ${esc(r.libelle)} » le ${esJ(r.echeance)}`));
      if (p.planning?.methode) { const c = prochainsPlanning(p).find(y => y.type === "copil" && y.d > t); if (c) attendre.push(`${nom} : ${esc(c.txt)} le ${esJ(c.d)}`); }
    });
    const n = maintenant.length + jour.length;
    const sec = (titre, cls, inner) => inner ? `<section class="es-groupe-page"><h2 class="${cls}">${titre}</h2>${inner}</section>` : "";
    const jourFmt = new Intl.DateTimeFormat(localeTag(), { weekday: "long", day: "numeric", month: "long" }).format(dJ(t));
    return esTete(`${jourFmt.charAt(0).toUpperCase() + jourFmt.slice(1)} · tous les projets`, n ? `${n} chose${n > 1 ? "s" : ""} à traiter${maintenant.length ? `, dont ${maintenant.length} urgente${maintenant.length > 1 ? "s" : ""}` : ""}` : "Rien d'urgent aujourd'hui",
      "Triées pour toi : ce qui sort des limites d'abord, puis ce qui tombe aujourd'hui, puis la suite de ton parcours.")
      + sec("Maintenant", "rouge", maintenant.length ? `<div class="es-liste">${maintenant.join("")}</div>` : "")
      + sec("Aujourd'hui", "", jour.length ? `<div class="es-liste">${jour.join("")}</div>` : "")
      + sec("Pour avancer dans tes étapes", "bleu", avancer.length ? `<div class="es-liste">${avancer.join("")}</div>` : "")
      + (attendre.length ? `<section class="es-attendre"><span>Peut attendre</span><ul>${attendre.slice(0, 6).map(x => `<li>${x}</li>`).join("")}</ul></section>` : "")
      + (!n && !avancer.length ? `<p class="es-vide">Rien d'urgent, et le coach n'a rien de nouveau à te proposer. Bonne journée.</p>` : "");
  }

  // ─── Titre-constat des pages du référentiel (au-dessus de la vue existante)
  function esEnteteRef(p) {
    if (!estEss() || ui.essMine) return "";
    const id = esEntreeCourante(); const x = esEntree(id); if (!x) return "";
    let titre = x.nom; const t = today();
    try {
      if (id === "planning") { const tl = horsTolerance(p).find(y => y.axe === "delai"); const j = p.planning?.methode ? p.planning.jalons.filter(y => y.date && !y.atteint).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
        titre = !p.planning?.methode ? "Le planning reste à construire" : tl ? `Délai hors tolérance : ${esc(tl.constat)}` : j ? `Prochain jalon : ${esc(j.nom)}, le ${fmtDate(j.date)}` : "Tous les jalons sont atteints"; }
      else if (id === "risques") { const st = statsRisques(p); const n = st.ouverts.filter(r => crit(r) >= 6 && !r.actions.some(a => !a.fait)).length; const pb = problemesOuverts(p).length;
        titre = n || pb ? [pb ? `${pb} problème${pb > 1 ? "s" : ""} ouvert${pb > 1 ? "s" : ""}` : "", n ? `${n} risque${n > 1 ? "s" : ""} élevé${n > 1 ? "s" : ""} sans action` : ""].filter(Boolean).join(", ") : `${st.ouverts.length} risque${st.ouverts.length > 1 ? "s" : ""} ouvert${st.ouverts.length > 1 ? "s" : ""}, tous sous contrôle`; }
      else if (id === "budget") { const B = totauxBudget(p); titre = !B.prevu ? "Le budget reste à renseigner" : B.ecart > 0.005 ? `Atterrissage à ${fmtB(p, B.atterrissage)} : ${fmtB(p, B.ecart)} au-dessus du budget` : `Atterrissage à ${fmtB(p, B.atterrissage)}, dans le budget de ${fmtB(p, B.prevu)}`; }
      else if (id === "decisions") { const a = p.decisions.filter(d => d.statut === "attente"); const c = chgOuverts(p).length; const vieille = a.filter(d => d.date).map(d => diffJ(d.date, t)).sort((u, v) => v - u)[0];
        titre = a.length || c ? [a.length ? `${a.length} décision${a.length > 1 ? "s" : ""} en attente${vieille ? ` (la plus ancienne depuis ${vieille} j)` : ""}` : "", c ? `${c} demande${c > 1 ? "s" : ""} de changement à instruire` : ""].filter(Boolean).join(", ") : "Aucune décision en attente"; }
      else if (ui.module === "identite" && ui.vuePP === "benefices") { const n = beneficesDe(p).lignes.length; titre = n ? `${n} bénéfice${n > 1 ? "s" : ""} attendu${n > 1 ? "s" : ""} : à mesurer à M+1, M+3 et M+6` : "Aucun bénéfice défini : ce que le projet doit rapporter reste à écrire"; }
      else if (ui.module === "cockpit" && ui.vueCk === "tendances") { const n = Object.keys(p.tendances || {}).length; titre = n < 2 ? "Les tendances apparaîtront dès la 2e semaine de suivi" : `${n} semaines suivies`; }
      else if (id === "livrables") { const L = livrablesDe(p).filter(d => !["valide", "diffuse"].includes(d.statut)); const r = L.filter(d => d.echeance && d.echeance < t).length;
        titre = r ? `${r} livrable${r > 1 ? "s" : ""} en retard sur ${L.length} en cours` : L.length ? `${L.length} livrable${L.length > 1 ? "s" : ""} en cours, aucun en retard` : "Aucun livrable en cours"; }
      else if (ui.module === "identite" && ["fiche", "raci"].includes(ui.vuePP)) { const n = p.interlocuteurs.length, c = p.interlocuteurs.filter(i => i.copil).length; titre = p.enjeu ? esc(p.enjeu) : `${n} personne${n > 1 ? "s" : ""}, ${c} au copil`; }
    } catch (e) { console.warn(e); }
    let apres = "";
    try {
      if (ui.module === "planif" && ["hfrise", "frise"].includes(ui.vuePlanif) && p.planning?.methode) apres = esBasculePages([["Frise", "planif", "hfrise"], ["Liste", "planif", "frise"]], ui.vuePlanif);
      else if (ui.module === "risques" && ["matrice", "dashboard"].includes(ui.vue)) apres = esBasculeVue("risques", "« Complet » ajoute le tableau de bord : niveaux, catégories, actions en retard");
      else if (ui.module === "planif" && ui.vuePlanif === "gonogo") apres = esBasculeVue("gonogo", "« Complet » affiche tous les critères par famille, l'ajout de critères et le mode capture");
      if (id === "informer" && ui.module === "instances" && ["copil", "diapos"].includes(ui.vueInst) && p.planning?.methode) { const r = copilChoisi(p.planning); if (r) { const d = prepCopil(r); const ok = cpEtapesPretes(p, r, d, r.participants || participantsDefaut(p, r)); const j = diffJ(t, r.date); const nums = numerosCopil(p.planning);
        titre = `${esc(titreReu(r, nums))} ${j > 1 ? `dans ${j} jours` : j === 1 ? "demain" : j === 0 ? "aujourd'hui" : `du ${fmtDate(r.date)}`} : ${ok.size === 4 ? "prêt" : `${ok.size} étape${ok.size > 1 ? "s" : ""} sur 4 prête${ok.size > 1 ? "s" : ""}`}`; } }
      if (id === "mep" && ui.module === "planif" && ui.vuePlanif === "gonogo") { const E = evalGoNoGo(p); const V = E.g.verdict ? VERDICTS_GNG[E.g.verdict.v] : null; const j = jalonMEP(p); const n = E.ko.length + E.vides.length;
        titre = V ? `Décision : ${V.nom}${j ? ` pour le ${fmtDate(j.date)}` : ""}` : `${String(E.reco.lib).replace(/^[^\p{L}]+/u, "")}${n ? ` : ${nbTxt(n, "critère", "critères")} à lever${j ? ` d'ici le ${fmtDate(j.date)}` : ""}` : ""}`; }
      if (id === "planning" && p.planning?.methode && !horsTolerance(p).find(y => y.axe === "delai")) { const pl = p.planning;
        const gl = pl.jalons.filter(y => y.date && !y.atteint).map(y => ({ y, g: glissement(y) })).filter(z => z.g > 0).sort((a, b) => b.g - a.g)[0];
        const mep = jalonMEP(p); if (gl) titre = `${esc(gl.y.nom)} glisse de ${gl.g} j${mep && mep.id !== gl.y.id ? ` : ${esc(mep.nom)} prévue le ${fmtDate(mep.date)}` : ""}`; }
    } catch (e) { console.warn(e); }
    const tard = esPlusTard(p, id);
    const bandeau = tard ? `<div class="es-tard-bandeau">${esIco("flag")}<div><b>Cette page servira à l'étape « ${esc(tard.nom)} ».</b><span>Ton projet n'y est pas encore : tu peux y jeter un œil ou la préparer, mais rien ne presse. Concentre-toi sur <button class="es-lien-txt" data-act="es-go" data-m="mine" data-s="etape">ta mission du moment</button>.</span></div></div>` : "";
    return `<div class="es-tete-ref">${esTete(esFilProjet(p) + " · " + esc(x.nom), titre)}${apres}</div>${bandeau}`;
  }

  // bascule « Essentiel / Complet » d'une page (même page, deux niveaux de détail)
  const esComplet = cle => !!(ui.esComplet || {})[cle];
  const esBasculeVue = (cle, aide = "") => `<div class="es-vue-bascule" role="group" aria-label="Niveau de détail">${[["", "Essentiel"], ["1", "Complet"]].map(([v, lib]) => `<button class="${esComplet(cle) === !!v ? "on" : ""}" data-act="es-complet" data-id="${cle}" data-v="${v}" aria-pressed="${esComplet(cle) === !!v}">${lib}</button>`).join("")}${aide ? `<span class="es-petit">${aide}</span>` : ""}</div>`;
  // bascule de présentation entre deux sous-pages (ex. frise horizontale / liste chronologique)
  const esBasculePages = (L, courante) => `<div class="es-vue-bascule" role="group" aria-label="Présentation">${L.map(([lib, m, s]) => `<button class="${courante === s ? "on" : ""}" ${esGo(m, s)} aria-pressed="${courante === s}">${lib}</button>`).join("")}</div>`;

  // Risques : la matrice et les risques à surveiller côte à côte (« Complet » ajoute le tableau de bord)
  function vueEsMatrice(p) {
    const st = statsRisques(p); const t = today();
    const ouverts = p.risques.filter(r => !CLOS.has(r.statut) || r.statut === "survenu").filter(r => !CLOS.has(r.statut) || estProbleme(r));
    const L = [...problemesOuverts(p), ...st.ouverts.filter(r => !estProbleme(r))].filter((r, i, a) => a.indexOf(r) === i)
      .sort((a, b) => (estProbleme(b) - estProbleme(a)) || crit(b) - crit(a)).slice(0, 5);
    const manque = r => { const A = r.actions.filter(a => !a.fait); const ret = A.filter(a => a.echeance && a.echeance < t).length;
      return estProbleme(r) ? `problème${ret ? ` · ${nbTxt(ret, "action en retard", "actions en retard")}` : ""}` : !A.length && crit(r) >= 6 ? `<span class="es-txt-rouge">aucune action en cours</span>` : ret ? `${nbTxt(ret, "action en retard", "actions en retard")}` : A.length ? `${nbTxt(A.length, "action en cours", "actions en cours")}` : "pas d'action nécessaire"; };
    const toutes = actionsToutes(p).filter(x => x.src === "risque"); const faites = toutes.filter(x => x.a.fait).length;
    const leves = p.risques.filter(r => r.statut === "leve").length;
    return `<div class="es-rq-grille"><div class="es-rq-mat">${vueMatrice()}${p.risques.length ? `<div class="es-rq-leg"><span class="es-petit">Criticité (probabilité × gravité) :</span>${["faible", "modere", "eleve", "critique"].map(n => `<span class="es-rq-leg-i"><span class="es-rq-leg-c" style="background:var(--${n})"></span>${NIV_NOM[n]}</span>`).join("")}</div>` : ""}</div>
      <aside class="es-aside es-rq-surv"><h2>À surveiller</h2>${L.length ? `<div class="es-rq-liste">${L.map(r => `<button class="es-rq-ligne" data-act="open" data-id="${r.id}"><span class="crit ${niveau(crit(r))}">${crit(r)}</span><span><b>${esc(r.titre || "Sans titre")}</b><small>${manque(r)}</small></span></button>`).join("")}</div>` : `<p class="es-vide">Aucun risque ouvert.</p>`}
        <div class="es-rq-chiffres">${esChip("na", `${st.ouverts.length} ouverts`)}${esChip(st.ouverts.filter(r => crit(r) >= 6).length ? "r" : "ok", `${st.ouverts.filter(r => crit(r) >= 6).length} élevés ou critiques`)}${toutes.length ? esChip("na", `${Math.round(faites / toutes.length * 100)} % des actions faites`) : ""}${leves ? esChip("ok", `${leves} levé${leves > 1 ? "s" : ""}`) : ""}</div></aside></div>`
      + (esComplet("risques") ? `<section class="es-rq-complet">${vueDashboard()}</section>` : "");
  }

  // Go / No-Go : le verdict et une jauge par famille de critères ; seuls les critères à lever sont listés
  function vueEsGoNoGo(p, pl) {
    const E = evalGoNoGo(p); const g = E.g; const j = jalonMEP(p);
    const sansEmoji = x => String(x || "").replace(/^[^\p{L}\p{N}]+/u, "");
    const V = g.verdict ? VERDICTS_GNG[g.verdict.v] : null;
    const cls = V ? { ok: "vert", warn: "ocre", danger: "rouge" }[V.cls] : { go: "vert", reserve: "ocre", attente: "ocre", nogo: "rouge" }[E.reco.k] || "ocre";
    const cats = [...new Set(g.criteres.map(c => c.cat))];
    const jauges = cats.map(cat => { const LC = g.criteres.filter(c => c.cat === cat && c.statut !== "na"); const okC = LC.filter(c => c.statut === "ok").length; const ko = LC.some(c => c.statut === "ko");
      const k = !LC.length || okC === LC.length ? "vert" : ko ? "rouge" : "ocre";
      return `<div class="es-gng-jauge"><div><span>${esc(cat)}</span><b class="${k}">${okC}/${LC.length}</b></div><span class="es-jauge"><span class="${k}" style="width:${LC.length ? okC / LC.length * 100 : 100}%"></span></span></div>`; }).join("");
    const seg = c => `<div class="es-seg3">${[["ok", "Rempli"], ["ko", "Non rempli"], ["na", "Sans objet"]].map(([v, lib]) => `<button class="${c.statut === v ? "on " + v : ""}" data-act="gn-statut" data-id="${c.id}" data-v="${v}" aria-pressed="${c.statut === v}">${lib}</button>`).join("")}</div>`;
    const ligne = c => `<div class="es-gng-crit ${c.statut || "vide"}"><div class="es-gng-crit-txt"><b>${esc(c.libelle)}</b>${c.bloquant ? ` ${esChip("r", "bloquant")}` : ""}<span class="es-petit">${esc(c.cat)}${indiceGNG(p, c) ? ` · ${indiceGNG(p, c)}` : ""}</span>
      <input class="inp gng-com" data-gnc="${c.id}" value="${esc(c.commentaire)}" placeholder="Commentaire, preuve, réserve…"></div>${seg(c)}</div>`;
    const aLever = g.criteres.filter(c => c.statut === "ko" || !c.statut).sort((a, b) => (b.bloquant - a.bloquant) || ((a.statut === "ko") ? -1 : 1));
    const remplis = g.criteres.filter(c => c.statut === "ok" || c.statut === "na");
    const titreV = V ? `${V.nom}` : sansEmoji(E.reco.lib);
    return `<div class="es-gng-haut"><div class="es-gng-verdict ${cls}"><span>${V ? `Décision du ${fmtDate(g.verdict.date)}${g.verdict.decideur ? ` · ${esc(g.verdict.decideur)}` : ""}` : "Recommandation"}</span><b>${esc(titreV)}</b><small>${esc(V ? (g.verdict.commentaire || V.texte) : E.reco.why)}</small>
        <div class="es-btns">${V ? esBtn("Rouvrir l'évaluation", 'data-act="gn-refaire"') : Object.entries(VERDICTS_GNG).map(([k, x]) => esBtn(x.nom, `data-act="gn-decider" data-id="${k}"`, k === E.reco.k)).join("")}</div></div>
      <div class="es-gng-jauges">${jauges}</div></div>
      <div class="es-gng-anos"><span class="es-petit">Anomalies de recette ouvertes</span>${esChip(E.anoB ? "r" : "ok", `${E.anoB} bloquante${E.anoB > 1 ? "s" : ""}`)}${esChip(E.anoM ? "o" : "ok", `${E.anoM} majeure${E.anoM > 1 ? "s" : ""}`)}${esChip("na", `${nbr(g.anomalies.mineures)} mineure${nbr(g.anomalies.mineures) > 1 ? "s" : ""}`)}
        ${j ? `<span class="es-petit">· jalon : ${esc(j.nom)}, ${fmtDate(j.date)}</span>` : ""}${E.critiques.length ? esChip("r", `${E.critiques.length} risque${E.critiques.length > 1 ? "s" : ""} critique${E.critiques.length > 1 ? "s" : ""} ouvert${E.critiques.length > 1 ? "s" : ""}`) : ""}</div>
      <section class="es-groupe-page"><h2>${aLever.length ? `À lever · ${nbTxt(aLever.length, "critère", "critères")}` : "Tous les critères sont remplis"}</h2>${aLever.length ? `<div class="es-gng-liste">${aLever.map(ligne).join("")}</div>` : ""}</section>
      ${remplis.length ? `<details class="es-replie es-groupe-page"><summary><h2>Critères remplis ou sans objet · ${remplis.length}</h2>${esIco("chevD")}</summary><div class="es-gng-liste">${remplis.map(ligne).join("")}</div></details>` : ""}
      <details class="es-replie es-groupe-page"><summary><h2>Objectifs du projet</h2>${esIco("chevD")}</summary>${blocObjectifsGNG(p)}</details>`;
  }

  // ─── Page du thème à afficher (ou null : la vue existante s'affiche)

  // ═══════════════ v1.17 · Lexique, revue de la semaine, exemples remplis
  // ─── Lexique : une définition simple pour chaque mot du métier. [id, mot, thème, définition, en pratique, motif de repérage, sensible à la casse]
  const LEXIQUE = [
    ["sponsor", "Sponsor", "Gouvernance", "La personne qui porte le projet au nom de la direction : elle fixe le cap, arbitre et débloque les moyens.", "Il valide tes tolérances au cadrage et reçoit tes escalades.", "sponsors?"],
    ["copil", "Copil", "Gouvernance", "Comité de pilotage : le rendez-vous régulier où le sponsor et les décideurs font le point et prennent les décisions.", "Préparer & informer › Copil le prépare en 4 étapes, diapos comprises.", "copils?|comités? de pilotage"],
    ["kickoff", "Kick-off", "Gouvernance", "Réunion de lancement : elle réunit toute l'équipe pour partager les objectifs, l'organisation et les règles du jeu.", "Préparer & informer › Préparer le kick-off.", "kick-?offs?"],
    ["arbitrage", "Arbitrage", "Gouvernance", "Choix demandé à un décideur entre plusieurs options quand le projet ne peut pas tout tenir (délai, coût, périmètre).", "Les arbitrages attendus remontent dans l'ordre du jour du copil.", "arbitrages?"],
    ["escalade", "Escalade", "Gouvernance", "Prévenir le niveau de décision supérieur (souvent le sponsor) quand un écart dépasse ta marge de manœuvre, avec des options et ta recommandation.", "Santé du projet propose un message prêt à relire quand une tolérance est dépassée.", "escalades?|escalader"],
    ["tolerance", "Tolérance", "Gouvernance", "La marge accordée par le sponsor (en jours, en %…) avant de devoir l'alerter. Dedans, tu gères ; au-delà, il décide.", "Réglages du projet › Seuils de tolérance.", "tolérances?"],
    ["meteo", "Météo", "Gouvernance", "Une façon imagée de dire comment va le projet : soleil, nuages, pluie ou orage, en général et par axe (délais, budget…).", "Tu la renseignes dans la revue de la semaine, le flash report et le copil.", "météos?"],
    ["flash", "Flash report", "Gouvernance", "Point écrit court envoyé chaque semaine : météo, faits marquants, points d'attention, besoins.", "Préparer & informer › Flash report ; le reste se remplit tout seul.", "flash reports?"],
    ["raci", "RACI", "Équipe et rôles", "Tableau qui dit, pour chaque activité, qui Réalise, qui est Approbateur (un seul), qui est Consulté et qui est Informé.", "Réglages du projet › RACI.", "RACI", true],
    ["po", "Product Owner", "Équipe et rôles", "En agile, la personne qui représente le métier : elle priorise le backlog et accepte ce qui est livré.", "", "product owners?"],
    ["sm", "Scrum Master", "Équipe et rôles", "En agile, la personne qui fait vivre la méthode et lève les obstacles de l'équipe.", "", "scrum masters?"],
    ["moa", "MOA", "Équipe et rôles", "Maîtrise d'ouvrage : le métier qui exprime le besoin et recette le résultat.", "", "MOA", true],
    ["moe", "MOE", "Équipe et rôles", "Maîtrise d'œuvre : l'équipe (interne ou prestataire) qui construit la solution.", "", "MOE", true],
    ["jh", "Jour-homme", "Équipe et rôles", "Unité de charge : le travail d'une personne pendant une journée. 10 jours-homme = 1 personne 10 jours, ou 2 personnes 5 jours.", "Ma mission › Charge.", "jours?-hommes?"],
    ["cadrage", "Cadrage", "Planning", "L'étape où l'on fixe le pourquoi, le quoi, le comment, le combien et le qui du projet, résumés dans la note de cadrage.", "", "cadrage"],
    ["jalon", "Jalon", "Planning", "Une date clé qui marque la fin d'une étape ou un livrable attendu. Un jalon qui glisse est un signal à surveiller.", "Planning & réunions › Jalons & phases.", "jalons?"],
    ["phase", "Phase", "Planning", "Une grande période du projet (cadrage, réalisation, recette…), qui se termine en général par un jalon.", "", "phases?"],
    ["livrable", "Livrable", "Planning", "Ce que le projet doit produire et remettre : un document, un logiciel, une formation…", "Livrables, avec leurs modèles dans la Bibliothèque.", "livrables?"],
    ["perimetre", "Périmètre", "Planning", "Ce que le projet fait, et ce qu'il ne fait pas. L'écrire noir sur blanc évite les malentendus.", "Réglages du projet › Fiche du projet : « Dans le périmètre » / « Hors périmètre ».", "périmètres?"],
    ["glissement", "Glissement", "Planning", "Écart entre la date prévue au départ et la date revue d'un jalon ou d'une phase.", "La frise montre les dates initiales en pointillés.", "glissements?"],
    ["changement", "Demande de changement", "Planning", "Une demande de modifier le périmètre en cours de route. On en mesure l'impact (délai, coût, charge) avant de l'accepter ou non.", "Décisions & changements › Demandes de changement.", "demandes? de changement"],
    ["risque", "Risque", "Risques", "Un problème qui pourrait arriver. On agit avant, pour le rendre moins probable ou moins grave.", "Risques & problèmes › Registre.", "risques?"],
    ["probleme", "Problème", "Risques", "Un risque qui s'est produit, ou un imprévu : il faut le résoudre, plus le prévenir.", "Risques & problèmes › Problèmes.", "problèmes?"],
    ["criticite", "Criticité", "Risques", "Probabilité × gravité (1 à 3 chacune) : 1-2 faible, 3-4 modéré, 6 élevé, 9 critique. Au-dessus de 6, une action est indispensable.", "", "criticités?"],
    ["atterrissage", "Atterrissage", "Budget", "Ce que le projet coûtera à la fin si rien ne change : dépensé + reste à faire. C'est le chiffre à comparer au budget.", "Budget.", "atterrissages?"],
    ["raf", "Reste à faire", "Budget", "Ce qu'il reste à dépenser (ou à produire) pour finir.", "", "reste à faire"],
    ["recette", "Recette", "Recette & mise en service", "La vérification par le métier que ce qui est livré fonctionne et répond au besoin, avant la mise en service.", "Recette & mise en service › Tests.", "recettes?"],
    ["pv", "PV de recette", "Recette & mise en service", "Le document signé par le métier qui acte que la recette est terminée, avec ou sans réserves.", "", "PV de recette|PV", true],
    ["anomalie", "Anomalie", "Recette & mise en service", "Un défaut trouvé pendant les tests. Sa gravité (bloquante, majeure, mineure) dit s'il empêche la mise en service.", "Recette & mise en service › Anomalies.", "anomalies?"],
    ["gonogo", "Go / No-Go", "Recette & mise en service", "La décision, prise à une date donnée, de mettre en production ou non, d'après des critères préparés à l'avance.", "Recette & mise en service › Go / No-Go.", "go ?/ ?no-go"],
    ["mep", "MEP", "Recette & mise en service", "Mise en production : le moment où la solution devient accessible aux vrais utilisateurs.", "Recette & mise en service › Plan de mise en production.", "MEP", true],
    ["hypercare", "Hypercare", "Recette & mise en service", "Les premières semaines après la mise en production, avec un support renforcé pour réagir vite.", "", "hypercare"],
    ["mco", "MCO", "Recette & mise en service", "Maintien en condition opérationnelle : le support et les corrections une fois le projet terminé.", "Recette & mise en service › MCO.", "MCO", true],
    ["sla", "SLA", "Recette & mise en service", "Engagement de niveau de service : délais de réponse et de correction promis par un fournisseur.", "", "SLA", true],
    ["backlog", "Backlog", "Agile", "La liste ordonnée de tout ce qui reste à construire. Le Product Owner la priorise.", "Backlog (analyse d'un export Jira ou ClickUp).", "backlogs?"],
    ["sprint", "Sprint", "Agile", "Une période courte et fixe (souvent 2 semaines) au bout de laquelle l'équipe livre quelque chose d'utilisable.", "Planning & réunions › Sprints.", "sprints?"],
    ["retro", "Rétrospective", "Agile", "En fin de sprint, l'équipe se demande ce qui a bien marché et ce qu'elle veut améliorer au sprint suivant.", "C'est un rituel de sprint : son compte rendu est facultatif.", "rétrospectives?"],
    ["epic", "Epic", "Agile", "Un gros morceau de fonctionnalité, découpé ensuite en tâches ou en user stories.", "", "epics?"],
    ["us", "User story", "Agile", "Un besoin écrit du point de vue de l'utilisateur : « En tant que…, je veux… afin de… ».", "", "user stor(?:y|ies)"],
    ["velocite", "Vélocité", "Agile", "Ce que l'équipe termine en moyenne par sprint. Elle sert à estimer la date de fin.", "Backlog : vélocité des 3 derniers sprints.", "vélocités?"],
    ["conduite", "Conduite du changement", "Utilisateurs", "Tout ce qui aide les utilisateurs à adopter la nouvelle façon de travailler : communication, formation, accompagnement.", "Utilisateurs : conduite & formation.", "conduite du changement"],
    ["benefice", "Bénéfice", "Utilisateurs", "Le gain concret attendu du projet (temps, argent, qualité…), mesuré après la mise en service.", "Bénéfices : mesures à M+1, M+3 et M+6.", "bénéfices?"],
    ["retex", "Retex", "Utilisateurs", "Retour d'expérience : ce qui a bien marché et ce qu'il faudra faire autrement la prochaine fois.", "Retex du projet, et Retex de tous les projets dans la Bibliothèque.", "retex"],
  ];
  const LX = Object.fromEntries(LEXIQUE.map(([id, mot, th, def, pratique, motif, casse]) => [id, { id, mot, th, def, pratique, motif, casse }]));
  const LX_RE = new RegExp(`(?<![\\p{L}\\d-])(?:${LEXIQUE.map(([id, , , , , motif]) => `(?<${"x" + id}>${motif})`).join("|")})(?![\\p{L}\\d])`, "giu");
  const LX_EXCLU = "input, textarea, select, button, a, h1, h2, h3, h4, h5, h6, b, strong, th, dt, legend, label, caption, .es-titre-groupe, .es-plus-tard-titre, svg, code, kbd, .lx, .es-nav, #esNav, [data-act], [contenteditable], .slide, .modal, .lx-page, .es-pills, .pq-pli, summary";
  // Sur chaque page : la première occurrence de chaque mot du métier devient une infobulle (survol ou Tab)
  function marquerLexique(racine) {
    if (!racine || lsGet("lexique") === "non" || window.I18N?.language === "en") return; // le lexique est en français
    const vus = new Set(); const noeuds = [];
    const tw = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim().length > 2 && !n.parentElement?.closest(LX_EXCLU) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    while (tw.nextNode()) noeuds.push(tw.currentNode);
    for (const n of noeuds) {
      const txt = n.nodeValue; LX_RE.lastIndex = 0; let m, frag = null, pos = 0;
      while ((m = LX_RE.exec(txt))) {
        const id = Object.keys(m.groups).find(k => m.groups[k] !== undefined)?.slice(1); const L = LX[id]; if (!L || vus.has(id)) continue;
        if (L.casse && !new RegExp(`^(?:${L.motif})$`, "u").test(m[0])) continue;
        vus.add(id); frag = frag || document.createDocumentFragment();
        frag.append(txt.slice(pos, m.index)); const ab = document.createElement("abbr"); ab.className = "lx"; ab.dataset.lx = id; ab.tabIndex = 0; ab.textContent = m[0]; frag.append(ab); pos = m.index + m[0].length;
      }
      if (frag) { frag.append(txt.slice(pos)); n.replaceWith(frag); }
    }
  }
  let lxBulle = null;
  function montrerLexique(el) {
    const L = LX[el.dataset.lx]; if (!L) return;
    lxBulle = lxBulle || Object.assign(document.createElement("div"), { id: "lxBulle", role: "tooltip" }); document.body.append(lxBulle);
    lxBulle.innerHTML = `<b>${esc(L.mot)}</b><p>${esc(L.def)}</p>${L.pratique ? `<p class="lx-pratique">${esc(L.pratique)}</p>` : ""}<span class="lx-tout">Lexique complet : Bibliothèque › Lexique</span>`;
    const r = el.getBoundingClientRect(); const w = Math.min(320, innerWidth - 24);
    lxBulle.style.width = w + "px"; lxBulle.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + "px";
    lxBulle.hidden = false; const h = lxBulle.offsetHeight;
    lxBulle.style.top = (r.bottom + 8 + h > innerHeight ? r.top - h - 8 : r.bottom + 8) + "px";
  }
  const cacherLexique = () => { if (lxBulle) lxBulle.hidden = true; };
  document.addEventListener("mouseover", e => { const el = e.target.closest?.(".lx"); el ? montrerLexique(el) : (e.target.closest?.("#lxBulle") || cacherLexique()); });
  document.addEventListener("focusin", e => { const el = e.target.closest?.(".lx"); el ? montrerLexique(el) : cacherLexique(); });
  addEventListener("scroll", cacherLexique, true);

  function vueEsLexique(p) {
    const q = (ui.lxCherche || "").toLowerCase();
    const themes = [...new Set(LEXIQUE.map(x => x[2]))];
    const carte = L => `<div class="lx-terme" data-lx-txt="${esc((L.mot + " " + L.def + " " + L.pratique).toLowerCase())}"><b>${esc(L.mot)}</b><p>${esc(L.def)}</p>${L.pratique ? `<p class="es-petit">Dans Cockpit : ${esc(L.pratique)}</p>` : ""}</div>`;
    return esTete(`${esc(p.nom)} · Bibliothèque`, "Lexique : les mots du pilotage de projet", "Chaque mot est aussi expliqué là où il apparaît : survole un mot souligné en pointillés.",
      `<label class="es-lx-cherche">${esIco("search")}<input id="lxCherche" type="search" placeholder="Chercher un mot…" value="${esc(ui.lxCherche || "")}" aria-label="Chercher dans le lexique"></label>`)
      + `<div class="lx-page">${themes.map(th => `<section class="es-carte lx-theme"><h2>${esc(th)}</h2><div class="lx-grille">${LEXIQUE.filter(x => x[2] === th).map(x => carte(LX[x[0]])).join("")}</div></section>`).join("")}
        <p class="es-vide lx-aucun" hidden>Aucun mot ne correspond. Essaie un autre terme.</p>
        <label class="es-lx-reglage"><input type="checkbox" data-act="lx-bascule" ${lsGet("lexique") === "non" ? "" : "checked"}> Souligner les mots du lexique dans les pages</label></div>`;
  }
  function filtrerLexique() {
    const q = (ui.lxCherche || "").toLowerCase().trim(); let n = 0;
    document.querySelectorAll(".lx-terme").forEach(x => { const ok = !q || x.dataset.lxTxt.includes(q); x.hidden = !ok; if (ok) n++; });
    document.querySelectorAll(".lx-theme").forEach(s => { s.hidden = ![...s.querySelectorAll(".lx-terme")].some(x => !x.hidden); });
    const v = document.querySelector(".lx-aucun"); if (v) v.hidden = n > 0;
  }
  document.addEventListener("input", e => { if (e.target.id === "lxCherche") { ui.lxCherche = e.target.value; filtrerLexique(); } });

  // ─── Revue de la semaine : 10 minutes, 4 écrans, pour garder le projet en main
  const REV_ETAPES = [[1, "Météo et faits"], [2, "Risques à revoir"], [3, "Actions à relancer"], [4, "Flash report"]];
  const revueDe = (p, L = lundiDe(today())) => { p.revues = p.revues || {}; return p.revues[L] || (p.revues[L] = { faitLe: "" }); };
  const revueFaite = (p, L = lundiDe(today())) => !!p.revues?.[L]?.faitLe;
  function revRisques(p) {
    const t = today();
    return p.risques.filter(r => !CLOS.has(r.statut)).map(r => {
      const sans = crit(r) >= 6 && !r.actions.some(a => !a.fait); const echue = r.revue && r.revue <= t; const jamais = !r.revue; const neuf = r.creeLe && r.creeLe >= addJ(t, -7);
      const pourquoi = [sans ? "élevé, sans action en cours" : "", echue ? `revue prévue le ${fmtDate(r.revue)}` : "", neuf && !sans && !echue ? "nouveau cette semaine" : jamais ? "jamais revu" : ""].filter(Boolean);
      return { r, pourquoi, sans };
    }).filter(x => x.pourquoi.length && !(x.r.revuLe && x.r.revuLe >= lundiDe(t) && !x.sans)).sort((a, b) => crit(b.r) - crit(a.r));
  }
  function revActions(p) {
    const t = today(); const fin = addJ(t, 7);
    return actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance <= fin).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
  }
  function vueEsRevue(p) {
    const t = today(); const L = lundiDe(t); const F = flashDe(p, L); const R = revueDe(p, L);
    const Rk = revRisques(p), Ac = revActions(p), pb = problemesOuverts(p);
    const pret = { 1: !!F.meteo?.global, 2: !Rk.length, 3: !Ac.some(x => x.a.echeance < t), 4: !!R.faitLe };
    const et = ui.revP === p.id && ui.revEtape ? ui.revEtape : (REV_ETAPES.find(([i]) => !pret[i]) || [4])[0];
    ui.revP = p.id; ui.revEtape = et;
    const ICO_M = { soleil: "sun", nuage: "cloud", pluie: "rain", orage: "storm" }; const CLS_M = { soleil: "vert", nuage: "ocre", pluie: "rouge", orage: "rouge" };
    const meteo = axe => `<div class="meteo-row"><span>${AXES_METEO[axe]}</span><div class="meteo-pick es-meteo-pick">${Object.entries(METEO).map(([k, [, l]]) => `<button class="${F.meteo[axe] === k ? "on " + CLS_M[k] : ""}" data-act="rv-meteo" data-axe="${axe}" data-id="${k}" title="${l}" aria-label="${AXES_METEO[axe]} : ${l}" aria-pressed="${F.meteo[axe] === k}">${esIco(ICO_M[k])}</button>`).join("")}</div></div>`;
    const zone = (k, titre, ph, rows = 3) => `<label class="field rv-zone"><span class="lbl">${titre}</span><textarea class="inp" rows="${rows}" data-rv="${k}" placeholder="${ph}">${esc(F[k] || "")}</textarea></label>`;
    let B = null; try { B = bilanSante(p); } catch (_) {}
    const prec = Object.keys(p.flash || {}).filter(k => k < L).sort().pop(); const Fp = prec ? p.flash[prec] : null;
    const corps = {
      1: `<div class="es-deux"><section class="es-carte"><h2>Comment va le projet cette semaine ?</h2>${Object.keys(AXES_METEO).filter(a => a !== "budget" || opt(p, "budget")).map(meteo).join("")}
            <p class="es-petit">Commence par la météo générale. Sois honnête : une météo toujours au soleil ne protège personne, et un nuage annoncé tôt laisse le temps de réagir.</p></section>
          <section class="es-carte"><h2>Ce qui s'est passé</h2>${zone("faits", "Faits marquants (un par ligne)", "Ex : maquettes validées par le métier\nEx : arrivée du nouveau développeur")}${zone("attention", "Points d'attention", "Ce qui t'inquiète, même si ce n'est pas encore un problème")}</section></div>
        <section class="es-carte rv-aide"><h2>Pour t'aider</h2>
          ${B ? `<p>Verdict de santé : ${esChip(B.niveau === "bon" ? "ok" : B.niveau === "moyen" ? "o" : "r", LIB_SCORE[B.niveau])} ${B.r ? `· ${nbTxt(B.r, "point à traiter", "points à traiter")}` : ""}</p>${B.alertes.filter(a => a.niv === "r").slice(0, 3).map(a => `<p class="es-petit es-sante-ligne">${esIco("alert")}${esc(a.constat)}</p>`).join("")}` : ""}
          ${Fp ? `<p class="es-petit">La semaine dernière : ${Fp.meteo?.global ? METEO[Fp.meteo.global][1].toLowerCase() : "météo non renseignée"}${Fp.attention ? ` · attention : ${esc(tronque(Fp.attention, 120))}` : ""}</p>` : ""}</section>`,
      2: `<section class="es-carte"><h2>${Rk.length ? `${nbTxt(Rk.length, "risque à revoir", "risques à revoir")}` : "Aucun risque à revoir cette semaine"}</h2>
          ${Rk.length ? `<p class="es-petit">Pour chacun : la situation a-t-elle changé ? Si non, « Revu, inchangé » le reprogramme dans 2 semaines. Si oui, ouvre-le pour ajuster sa probabilité, sa gravité ou ses actions.</p><div class="es-liste">${Rk.map(({ r, pourquoi, sans }) => `<div class="es-item">${esIco("shield", sans ? "rouge" : "")}<div class="es-item-txt"><b>R${numero(r)} · ${esc(r.titre || "Sans titre")}</b><span>criticité ${crit(r)} · ${esc(pourquoi.join(" · "))}</span></div><div class="es-item-btns">${sans ? "" : esBtn("Revu, inchangé", `data-act="rv-risque-ok" data-id="${r.id}"`)}${esBtn(sans ? "Ajouter une action" : "Ouvrir", `data-act="rv-risque" data-id="${r.id}"`, sans)}</div></div>`).join("")}</div>` : `<p class="es-petit">Tous les risques ont été revus à temps et les risques élevés ont une action. Bravo.</p>`}
          ${pb.length ? `<p class="es-petit">${nbTxt(pb.length, "problème ouvert", "problèmes ouverts")} : ${pb.slice(0, 3).map(r => `« ${esc(r.titre || "Sans titre")} »`).join(", ")}. <button class="es-lien-txt" ${esGo("risques", "problemes")}>Les suivre</button></p>` : ""}
          <p class="es-petit">Un nouveau risque cette semaine ? <button class="es-lien-txt" ${esGo("risques", "registre")}>Ouvrir le registre</button></p></section>`,
      3: `<section class="es-carte"><h2>${Ac.length ? (() => { const nr = Ac.filter(x => x.a.echeance < t).length, ns = Ac.length - nr; return [nr ? nbTxt(nr, "action en retard", "actions en retard") : "", ns ? `${ns} à faire d'ici 7 jours` : ""].filter(Boolean).join(", "); })() : "Aucune action en retard ni pour la semaine"}</h2>
          ${Ac.length ? `<p class="es-petit">Pour chaque action : c'est fait ? coche. Pas encore ? relance la personne (<button class="es-lien-txt" data-act="msg-go" data-id="relance">préparer un message de relance</button>) ou repousse d'une semaine, en connaissance de cause. Une action qui glisse trois fois cache souvent une décision qui manque.</p><div class="es-liste">${Ac.map(x => `<div class="es-item"><button class="es-check" data-act="rv-fait" data-id="${x.a.id}" aria-label="Marquer comme faite" title="C'est fait"></button><div class="es-item-txt"><b>${esc(x.a.texte || "Action")}</b><span>${x.a.responsable ? esc(x.a.responsable) + " · " : ""}${x.a.echeance < t ? `<em class="rv-retard">${diffJ(x.a.echeance, t)} j de retard</em>` : `échéance ${esJ(x.a.echeance)}`}</span></div><div class="es-item-btns">${esBtn("Repousser d'une semaine", `data-act="rv-reporter" data-id="${x.a.id}"`)}${esBtn("Ouvrir", `data-act="rv-action" data-id="${x.a.id}"`)}</div></div>`).join("")}</div>` : ""}</section>`,
      4: `<div class="es-deux rv-flash"><section class="es-carte"><h2>Ton flash report est prêt</h2>
            <p class="es-petit">La météo, les faits et les points d'attention viennent des étapes précédentes ; l'avancement, les jalons, les risques, les décisions et les actions sont remplis tout seuls.</p>
            ${zone("besoins", "Besoins ou demandes au sponsor", "Ex : arbitrage attendu sur la date de recette", 2)}
            <div class="es-btns">${esBtn("Copier le flash report", 'data-act="fl-copier"', true)}${esBtn("Ouvrir dans la messagerie", 'data-act="fl-mail"')}${F.envoyeLe ? `<span class="es-chip vert">✓ Envoyé le ${fmtJM(F.envoyeLe)}</span><button class="es-lien-txt" data-act="fl-envoye" title="Remet cette semaine en « non envoyé »">Annuler le marquage</button>` : esBtn("Marquer comme envoyé", 'data-act="fl-envoye"')}</div></section>
          <section class="es-carte"><h2>Et pour finir</h2><p class="es-petit">Note une idée ou une décision dans le <button class="es-lien-txt" ${esGo("cockpit", "journal")}>journal de bord</button>, puis termine la revue. Elle disparaîtra de ta liste « Aujourd'hui » jusqu'à la semaine prochaine.</p>
            ${R.faitLe ? `<p>${esChip("ok", `Revue faite le ${fmtJM(R.faitLe)}`)}</p>` : esBtn("Terminer la revue", 'data-act="rv-fin"', true)}</section></div>
        <details class="es-replie rv-apercu"><summary>${esIco("file")}<h2>Aperçu du flash report</h2>${esIco("chevD")}</summary>${blocFlash(p, L)}</details>`,
    };
    const reste = REV_ETAPES.filter(([i]) => !pret[i]).length;
    const titre = R.faitLe ? `Revue de la semaine faite le ${fmtJM(R.faitLe)}` : reste > 1 ? `Revue de la semaine : ${reste} étapes pour reprendre la main` : "Revue de la semaine : il ne reste qu'à la terminer";
    return esTete(`${esc(p.nom)} · semaine du ${fmtJM(L)}`, titre, "Dix minutes, une fois par semaine : la météo, les risques, les actions, puis le flash report part tout seul.", "")
      + `<nav class="rv-etapes" aria-label="Étapes de la revue">${REV_ETAPES.map(([i, nom]) => `<button class="${i === et ? "on" : ""} ${pret[i] ? "fait" : ""}" data-act="rv-etape" data-id="${i}" ${i === et ? 'aria-current="step"' : ""}><span class="rv-rond">${pret[i] && i !== et ? "✓" : i}</span>${nom}</button>`).join("")}</nav>`
      + corps[et]
      + `<div class="rv-pied">${et > 1 ? esBtn("Précédent", `data-act="rv-etape" data-id="${et - 1}"`) : "<span></span>"}${et < 4 ? esBtn(`Suivant : ${REV_ETAPES[et][1]}`, `data-act="rv-etape" data-id="${et + 1}"`, true) : ""}</div>`;
  }
  document.addEventListener("input", e => {
    const k = e.target.dataset?.rv; if (!k) return; const p = proj(); if (!p) return;
    flashDe(p, lundiDe(today()))[k] = e.target.value; save();
  });
  document.addEventListener("click", e => {
    const el = e.target.closest?.("[data-act]"); if (!el) return; const { act, id } = el.dataset;
    if (act === "lx-bascule") { lsSet("lexique", el.checked ? "oui" : "non"); render(); return; }
    if (!act.startsWith("rv-")) return; const p = proj(); if (!p) return; const t = today();
    switch (act) {
      case "rv-etape": ui.revEtape = +id; render(); window.scrollTo(0, 0); return;
      case "rv-meteo": { const F = flashDe(p, lundiDe(t)); F.meteo[el.dataset.axe] = F.meteo[el.dataset.axe] === id ? null : id; save(); render(); return; }
      case "rv-risque-ok": { const r = findRisk(id); if (!r) return; r.revuLe = t; r.revue = addJ(t, 14); save(); toast("Risque revu : prochaine revue dans 2 semaines"); render(); return; }
      case "rv-risque": ouvrirRisque(id); return;
      case "rv-action": ouvrirAction(id); return;
      case "rv-fait": { const x = actionsToutes(p).find(y => y.a.id === id); if (!x) return; x.a.fait = true; x.a.faitLe = t; save(); toast("Action réalisée"); render(); return; }
      case "rv-reporter": { const x = actionsToutes(p).find(y => y.a.id === id); if (!x) return; x.a.echeance = addJ(x.a.echeance > t ? x.a.echeance : t, 7); x.a.verrou = true; save(); toast(`Échéance repoussée au ${fmtDate(x.a.echeance)}`); render(); return; }
      case "rv-fin": { revueDe(p).faitLe = t; save(); toast("Revue de la semaine terminée"); render(); return; }
    }
  });

  // ─── Exemples remplis : un modèle concret, à côté du formulaire, pour savoir quoi écrire
  const EXEMPLES = {
    fiche: { titre: "Exemple de fiche bien remplie", lignes: [
      ["Description", "Les salariés posent aujourd'hui leurs congés sur papier ; les RH ressaisissent tout. Le projet met en place un portail RH en ligne pour les 1 200 salariés."],
      ["Enjeu", "Libérer 2 jours par semaine aux gestionnaires RH et supprimer les erreurs de ressaisie avant la campagne de congés d'été."],
      ["Objectifs mesurables", "Délai de validation d'un congé : de 5 jours à 48 h\n90 % des demandes posées en ligne à M+3\nZéro ressaisie par les RH"],
      ["Dans le périmètre", "Congés, absences, bulletins de paie dématérialisés"],
      ["Hors périmètre", "Notes de frais (projet séparé), recrutement"]],
      bon: "Un objectif se mesure : un chiffre de départ, une cible, une date.", eviter: "« Améliorer la satisfaction » : impossible de dire si c'est atteint." },
    risque: { titre: "Exemple de risque bien écrit", lignes: [
      ["Titre", "Si le fournisseur livre la version 2 en retard, alors la recette sera décalée d'au moins 3 semaines"],
      ["Cause", "Le fournisseur a déjà glissé de 2 semaines sur la version 1 ; son équipe est réduite en août."],
      ["Impact", "Recette décalée, mise en production repoussée après la campagne de congés d'été."],
      ["Probabilité × gravité", "2 × 3 = 6 (élevé)"],
      ["Action", "Point d'avancement hebdomadaire avec le fournisseur à partir du 1er juillet · Marc Girard · 1er juil."]],
      bon: "« Si… alors… » : la cause possible et sa conséquence, sur une ligne.", eviter: "« Manque de ressources » : c'est un constat, pas un risque. Qu'est-ce qui pourrait arriver, et avec quel effet ?" },
    decision: { titre: "Exemple de décision bien tracée", lignes: [
      ["Décision", "Reporter l'ouverture pilote du 22 février au 8 mars"],
      ["Contexte", "2 anomalies bloquantes restent ouvertes à J-10 ; le correctif est annoncé pour le 1er mars."],
      ["Options étudiées", "A. Ouvrir quand même avec un contournement · B. Reporter de 2 semaines · C. Réduire le pilote à un seul site"],
      ["Décideur", "Claire Martin, sponsor, en copil du 15 février"],
      ["Impacts", "Délai +2 semaines, sans surcoût ; la formation des managers est décalée d'autant."]],
      bon: "Qui a décidé, quand, entre quelles options, et ce que ça change.", eviter: "« On verra plus tard » : une décision non écrite sera rediscutée au prochain copil." },
    changement: { titre: "Exemple de demande de changement", lignes: [
      ["Demande", "Ajouter l'export des bulletins de paie en PDF"],
      ["Demandeur et raison", "Hélène Garnier (RH) : les salariés en arrêt long n'ont pas accès au portail."],
      ["Impacts", "Délai : +5 jours · Coût : 3 000 € · Charge : 4 jours-homme · Jalons touchés : Recette utilisateurs"],
      ["Recommandation", "Accepter, mais dans le lot 2, pour ne pas décaler l'ouverture pilote."]],
      bon: "Chiffrer l'impact avant de répondre oui : délai, coût, charge, jalons.", eviter: "Accepter en réunion « parce que c'est petit » : les petits ajouts cumulés font les gros retards." },
    benefice: { titre: "Exemple de bénéfice mesurable", lignes: [
      ["Bénéfice", "Validation plus rapide des congés"],
      ["Indicateur", "Délai moyen entre la demande et la validation"],
      ["Départ → cible", "5 jours → 2 jours"],
      ["Mesure", "Extraction du portail à M+1, M+3 et M+6 après la mise en production"],
      ["Responsable", "Sophie Laurent, responsable RH"]],
      bon: "Un indicateur que quelqu'un peut vraiment extraire, une valeur de départ connue, une cible.", eviter: "« Gain de temps » sans chiffre de départ : on ne pourra jamais prouver le gain." },
  };
  const exemple = cle => { const E = EXEMPLES[cle]; if (!E) return "";
    return `<details class="exemple-rempli"><summary>Voir un exemple</summary><div class="exemple-corps"><b class="exemple-titre">${esc(E.titre)}</b>
      <dl>${E.lignes.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v).replace(/\n/g, "<br>")}</dd>`).join("")}</dl>
      <p class="exemple-bon"><b>À faire :</b> ${esc(E.bon)}</p><p class="exemple-eviter"><b>À éviter :</b> ${esc(E.eviter)}</p></div></details>`; };


  // ─── Aide à la formulation : repérer un risque écrit comme un constat, une action sans verbe, sans responsable ou sans échéance
  const RX_CONSTAT = /^(?:(?:le|la|les|l'|un|une|des|du)\s*)?(?:manque|absence|pas\s|pas\sde|peu\sde|insuffisan|retard|difficult|problème|surcharge|indisponibilit|faible|mauvais|non[\s-]|trop\s|aucun)/i;
  const estVerbe = mot => /^[\p{L}'-]+(?:er|ir|re|oir|dre)$/iu.test(mot || "");
  const minus1 = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  const ARTICLE_CONSTAT = { manque: "le ", retard: "le ", absence: "l'", problème: "le ", surcharge: "la ", indisponibilité: "l'", difficulté: "la ", difficultés: "les ", retards: "les ", problèmes: "les " };
  const reformulerSi = titre => { const t = minus1(titre.trim().replace(/[.!]$/, "")); const art = ARTICLE_CONSTAT[t.split(/\s+/)[0]] || ""; return `Si ${art}${t} se prolonge, alors `; };
  function conseilsRisque(r) {
    const t = (r.titre || "").trim(); const L = [];
    const net = v => (v || "").trim().replace(/[.!\s]+$/, "");
    const desc = net(r.description), imp = net(r.impact);
    const mots = v => v ? v.split(/\s+/).length : 0;
    if (!t && !desc && !imp) return L;
    const siAlors = /\bsi\b/i.test(t) && /\balors\b/i.test(t);
    const vague = !siAlors && (RX_CONSTAT.test(t) || mots(t) < 3);
    if (vague && desc && imp) {
      const prop = `Si ${minus1(desc)}, alors ${minus1(imp)}`;
      L.push({ txt: `${t ? `« ${t} » ne dit pas ce qui pourrait arriver.` : "Le risque n'a pas de titre."} Avec ta cause et ton impact, ça donnerait : « ${prop} ».`, bouton: "Utiliser ce titre", k: "titre", v: prop });
    } else if (!siAlors && RX_CONSTAT.test(t)) L.push({ k: "si", txt: `« ${t} » décrit une situation, pas ce qui pourrait arriver. Écris plutôt : « Si [cause possible], alors [conséquence pour le projet] ».`, bouton: "Reformuler en « Si… alors… »" });
    else if (vague) L.push({ txt: "Intitulé très court : écris ce qui pourrait arriver et son effet, sous la forme « Si [cause possible], alors [conséquence pour le projet] »." });
    if (!desc && !imp) L.push({ txt: "Note la cause (pourquoi ça pourrait arriver) et l'impact (ce que ça coûterait au projet) : c'est ce qui permet de choisir la bonne action." });
    else {
      if (!desc) L.push({ txt: "Note la cause : pourquoi ça pourrait arriver ? C'est sur elle qu'agiront tes actions." });
      else if (mots(desc) < 4) L.push({ txt: `La cause « ${desc} » est très courte : précise qui ou quoi, et pourquoi. Par exemple « Les gestionnaires paie sont pris par la clôture annuelle en janvier ».` });
      if (!imp) L.push({ txt: "Note l'impact : que se passerait-il pour le projet (délai, coût, qualité, utilisateurs) ?" });
      else if (mots(imp) < 4) L.push({ txt: `L'impact « ${imp} » ne dit pas combien : chiffre-le (combien de jours, sur quel jalon, quel surcoût, quels utilisateurs touchés). C'est ce qui permet de juger la gravité.` });
    }
    return L;
  }
  function conseilsAction(a) {
    if (a.fait) return [];
    const t = (a.texte || "").trim(); const L = [];
    if (t && !estVerbe(t.split(/\s+/)[0].replace(/[,:;.!?]$/, ""))) L.push("commence par un verbe (Relancer, Valider, Organiser…)");
    if (t && !(a.responsable || "").trim()) L.push("qui s'en charge ?");
    if (t && !a.echeance) L.push("pour quand ?");
    return L;
  }
  function blocRedaction(r, actions) {
    const R = r ? conseilsRisque(r) : [];
    const A = (actions || []).map((a, i) => ({ a, i, L: conseilsAction(a) })).filter(x => x.L.length);
    if (!R.length && !A.length) return "";
    return `<div class="redac"><b class="redac-titre">${r ? "Pour que ce soit clair pour tout le monde" : "Pour qu'une action soit vraiment faite"}</b>
      ${R.map(c => `<p>${esc(c.txt)}${c.bouton ? ` <button type="button" class="btn ghost small" data-redac="${c.k}" ${c.v ? `data-v="${esc(c.v)}"` : ""}>${c.bouton}</button>` : ""}</p>`).join("")}
      ${A.map(x => `<p>${actions.length > 1 ? `Action ${x.i + 1}` : "Action"}${x.a.texte ? ` « ${esc(tronque(x.a.texte, 50))} »` : ""} : ${x.L.join(" ; ")}${/\?$/.test(x.L[x.L.length - 1]) ? "" : "."}</p>`).join("")}</div>`;
  }

  // ─── Messages difficiles : un modèle prérempli à relire, pour les messages qu'on repousse
  const MSG_TYPES = [
    ["retard", "Annoncer un retard", "clock"],
    ["refus", "Refuser une demande", "scale"],
    ["relance", "Relancer une personne", "check"],
    ["arbitrage", "Demander un arbitrage", "flag"],
  ];
  const MSG_CONSEILS = {
    retard: ["Annonce-le dès que tu le sais : un retard annoncé tôt laisse des options, un retard découvert n'en laisse plus.", "Donne une nouvelle date que tu peux tenir, et ce qui la rend crédible.", "Dis ce que tu fais pour limiter l'effet : c'est ce que le lecteur retient."],
    refus: ["Remercie et montre que tu as compris la demande avant de dire non.", "Explique le refus par le projet (délai, budget, priorité), jamais par la personne.", "Propose une suite : un lot suivant, le backlog, une solution de contournement."],
    relance: ["Une relance courte et précise : quelle action, pour quand, ce qui bloque si elle n'est pas faite.", "Demande ce qui l'empêche d'avancer : souvent, il manque une information ou une décision.", "Au bout de deux relances sans réponse, parles-en de vive voix ou au copil."],
    arbitrage: ["Une décision par message, posée comme une question fermée.", "Deux ou trois options, chacune avec ses conséquences : le décideur choisit, il ne cherche pas.", "Donne ta recommandation et la date à laquelle il te faut la réponse."],
  };
  const prenom = nom => (nom || "").trim().split(/\s+/)[0] || "";
  const personneParNom = nom => { const n = (nom || "").trim().toLowerCase(); return n ? S.annuaire.find(x => (x.nom || "").trim().toLowerCase() === n) : null; };
  function cibles(p, type) {
    const t = today(); const pl = p.planning?.methode ? p.planning : null;
    if (type === "retard") return (pl?.jalons || []).filter(j => j.date && !j.atteint).sort((a, b) => glissement(b) - glissement(a) || a.date.localeCompare(b.date)).map(j => [j.id, `${j.nom}${glissement(j) > 0 ? ` (+${glissement(j)} j)` : ` (${fmtJM(j.date)})`}`]);
    if (type === "refus") return [...chgOuverts(p), ...changementsDe(p).filter(c => c.statut === "refusee")].map(c => [c.id, `${numChg(p, c)} · ${c.titre || "Sans titre"}`]);
    if (type === "relance") { const M = new Map(); actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance <= addJ(t, 7) && (x.a.responsable || "").trim()).forEach(x => { const k = x.a.responsable.trim(); M.set(k, (M.get(k) || 0) + 1); });
      return [...M].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${k} (${nbTxt(n, "action", "actions")})`]); }
    if (type === "arbitrage") return [["", "Nouvelle question"], ...p.decisions.filter(d => d.statut === "attente").map(d => [d.id, d.titre || "Décision sans titre"])];
    return [];
  }
  function modeleMessage(p, type, cid) {
    const t = today(); const D = destEscalade(p); const code = p.code || p.nom;
    const sponsor = { a: D.noms, emails: D.emails, bonjour: D.lib === "sponsor" && D.noms ? `Bonjour ${prenom(D.noms.split(",")[0])},` : "Bonjour à tous," };
    if (type === "retard") {
      const j = p.planning?.jalons.find(x => x.id === cid);
      const g = j ? glissement(j) : 0;
      return { ...sponsor, sujet: `[${code}] ${j ? `Nouvelle date pour « ${j.nom} »` : "Décalage du planning"}`, corps: [sponsor.bonjour, "",
        j ? `Je vous informe que le jalon « ${j.nom} »${j.dateInitiale && g > 0 ? `, prévu le ${fmtDate(j.dateInitiale)}, sera atteint le ${fmtDate(j.date)} (${g} jours de décalage).` : `, prévu le ${fmtDate(j.date)}, ne pourra pas être tenu. Nouvelle date visée : [date].`}` : "Je vous informe d'un décalage du planning : [jalon], prévu le [date], est repoussé au [nouvelle date].", "",
        "Pourquoi", "- [cause, en une ou deux phrases factuelles]", "",
        "Ce que ça change", "- [jalons suivants, utilisateurs, budget : ce qui bouge et ce qui ne bouge pas]", "",
        "Ce que je mets en place", "- [action pour limiter le décalage, avec qui et pour quand]", "",
        "Je reste disponible pour en parler.", "", "Bien cordialement,"].join("\n") };
    }
    if (type === "refus") {
      const c = changementsDe(p).find(x => x.id === cid); const dem = personneParNom(c?.demandeur);
      return { a: c?.demandeur || "", emails: dem?.email ? [dem.email] : [], sujet: `[${code}] Votre demande${c ? ` : ${c.titre}` : ""}`, corps: [
        `Bonjour ${prenom(c?.demandeur) || ""},`.replace(" ,", ","), "",
        `Merci pour votre demande${c ? ` « ${c.titre} »` : ""}. Je comprends le besoin auquel elle répond : ${c?.justification ? `« ${c.justification.trim().replace(/[.!\s]+$/, "")} »` : "[besoin, avec vos mots]"}.`, "",
        `Après analyse${c?.impacts && (nbr(c.impacts.delai) || nbr(c.impacts.cout)) ? ` (impact estimé : ${[nbr(c.impacts.delai) ? `${signe(nbr(c.impacts.delai))} jours` : "", nbr(c.impacts.cout) ? `${signe(nbr(c.impacts.cout))} ${uniteBudget(p)}` : ""].filter(Boolean).join(", ")})` : ""}, nous ne pouvons pas l'intégrer à cette version : [raison liée au projet : date de mise en service, budget, priorités validées en copil].`, "",
        "Ce que je vous propose", "- [l'inscrire au backlog pour la version suivante / une solution de contournement / un point pour en reparler à telle date]", "",
        "Je reste disponible pour en discuter.", "", "Bien cordialement,"].join("\n") };
    }
    if (type === "relance") {
      const L = actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance <= addJ(t, 7) && (x.a.responsable || "").trim() === cid).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
      const pers = personneParNom(cid);
      return { a: cid || "", emails: pers?.email ? [pers.email] : [], sujet: `[${code}] ${L.some(x => x.a.echeance < t) ? "Point sur tes actions en retard" : "Tes actions de la semaine"}`, corps: [
        `Bonjour ${prenom(cid)},`, "",
        `Je fais le point sur le projet « ${p.nom} ». ${L.length > 1 ? "Ces actions sont à ton nom" : "Cette action est à ton nom"} :`, "",
        ...(L.length ? L.map(x => `- ${x.a.texte || "Action sans libellé"} : ${x.a.echeance < t ? `prévue le ${fmtDate(x.a.echeance)} (${diffJ(x.a.echeance, t)} j de retard)` : `pour le ${fmtDate(x.a.echeance)}`}`) : ["- [action] : pour le [date]"]), "",
        "Où en es-tu ? Si quelque chose te bloque (une information, une décision, du temps), dis-le-moi : on cherchera une solution ensemble.", "",
        "Si la date n'est plus tenable, propose-moi une nouvelle date réaliste.", "", "Merci,"].join("\n") };
    }
    const d = p.decisions.find(x => x.id === cid);
    return { ...sponsor, sujet: `[${code}] Décision attendue${d ? ` : ${d.titre}` : ""}`, corps: [sponsor.bonjour, "",
      `J'ai besoin d'une décision de votre part ${d ? `sur « ${d.titre} »` : "sur [la question, posée comme une question fermée]"}.`, "",
      "Contexte", `- ${d?.description ? tronque(d.description.replace(/\s+/g, " "), 300) : "[en deux ou trois phrases : ce qui se passe et pourquoi il faut choisir maintenant]"}`, "",
      "Options", "1. [option A] : [conséquences sur le délai, le coût, le périmètre]", "2. [option B] : [conséquences]", "3. Ne rien changer : [conséquences]", "",
      "Ma recommandation : option [n°], parce que [raison].", "",
      `Décision attendue si possible avant le ${fmtDate(addJ(t, 7))}.`, "", "Bien cordialement,"].join("\n") };
  }
  Object.assign(ui, { msgType: "retard", msgCible: {}, msgTxt: {} });
  function vueEsMessages(p) {
    const type = MSG_TYPES.some(x => x[0] === ui.msgType) ? ui.msgType : "retard";
    const C = cibles(p, type); const cid = C.some(c => c[0] === ui.msgCible[type]) ? ui.msgCible[type] : (C[0]?.[0] ?? "");
    const cle = `${p.id}|${type}|${cid}`; const M = modeleMessage(p, type, cid);
    const ed = ui.msgTxt[cle] || {}; const sujet = ed.sujet ?? M.sujet, corps = ed.corps ?? M.corps;
    const vide = { retard: "Aucun jalon à venir dans le planning.", refus: "Aucune demande de changement ouverte.", relance: "Personne n'a d'action en retard ou à faire cette semaine.", arbitrage: "" }[type];
    const choix = type === "arbitrage" || C.length ? `<label class="field msg-cible"><span class="lbl">${{ retard: "Quel jalon ?", refus: "Quelle demande ?", relance: "Qui relancer ?", arbitrage: "Quelle décision ?" }[type]}</span>
        <select class="inp" data-msg="cible">${C.map(([v, l]) => `<option value="${esc(v)}" ${v === cid ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : `<p class="es-petit">${vide} Le modèle reste utilisable : complète les crochets.</p>`;
    return esTete(esFilProjet(p), "Messages difficiles : un modèle prêt à relire", "Les messages qu'on repousse parce qu'ils sont délicats. Le modèle est prérempli avec les données du projet : complète ce qui est entre crochets, relis, envoie.")
      + `<div class="msg-types" role="group" aria-label="Type de message">${MSG_TYPES.map(([k, nom, ico]) => `<button class="msg-type ${k === type ? "on" : ""}" data-act="msg-type" data-id="${k}" aria-pressed="${k === type}">${esIco(ico)}<span>${nom}</span></button>`).join("")}</div>
      <div class="es-deux msg-cadre"><section class="es-carte msg-redac">
        ${choix}
        <div class="msg-a"><span class="es-petit">À</span><b>${M.a ? esc(M.a) : `<span class="es-txt-rouge">${type === "relance" || type === "refus" ? "personne" : "aucun sponsor dans la fiche"}</span>`}</b></div>
        <label class="field"><span class="lbl">Objet</span><input class="inp" data-msg="sujet" value="${esc(sujet)}"></label>
        <label class="field"><span class="lbl">Message</span><textarea class="inp msg-corps" rows="18" data-msg="corps">${esc(corps)}</textarea></label>
        <div class="es-btns">${esBtn("Copier le message", 'data-act="msg-copier"', true)}${esBtn("Ouvrir dans la messagerie", `data-act="msg-mail" data-to="${esc((M.emails || []).join(","))}"`)}${ed.sujet != null || ed.corps != null ? esBtn("Repartir du modèle", 'data-act="msg-reset"') : ""}</div>
      </section>
      <section class="es-carte msg-aide"><h2>Pour que ça passe bien</h2><ul>${MSG_CONSEILS[type].map(c => `<li>${esc(c)}</li>`).join("")}</ul>
        <p class="es-petit">Un écart hors tolérance ? Utilise plutôt <button class="es-lien-txt" data-act="tol-escalade">Préparer l'escalade</button> : le message reprend les seuils convenus et l'escalade est tracée dans le journal des décisions.</p></section></div>`;
  }
  document.addEventListener("input", e => {
    const k = e.target.dataset?.msg; if (!k || k === "cible") return; const p = proj(); if (!p) return;
    const sel = document.querySelector("[data-msg=cible]"); const type = ui.msgType; const cid = sel ? sel.value : (cibles(p, type)[0]?.[0] ?? "");
    const cle = `${p.id}|${type}|${cid}`; (ui.msgTxt[cle] = ui.msgTxt[cle] || {})[k] = e.target.value;
  });
  document.addEventListener("change", e => { if (e.target.dataset?.msg === "cible") { ui.msgCible[ui.msgType] = e.target.value; render(); } });

  // ─── Aide à l'estimation : estimation à trois points, repères, marge, surcharge
  const REPERES_ESTIM = [
    ["Atelier de recueil des besoins", "1 à 1,5 j par atelier", "préparation, animation, compte rendu"],
    ["Cahier des charges simple", "5 à 10 j", "dont relectures et validation"],
    ["Paramétrage d'un outil du marché", "2 à 5 j par module", "plus les allers-retours avec le métier"],
    ["Reprise de données", "souvent sous-estimée : 10 à 20 % du projet", "extraction, nettoyage, contrôles"],
    ["Recette", "20 à 30 % du temps de réalisation", "cahier de recette, tests, corrections"],
    ["Formation", "0,5 j par session + 1 à 2 j de préparation", "supports compris"],
    ["Pilotage (chef de projet)", "10 à 15 % de la charge totale", "réunions, suivi, reporting"],
    ["Conduite du changement", "5 à 10 % de la charge totale", "communication, accompagnement"],
  ];
  function surcharges(p) {
    const t = today().slice(0, 7); const L = [];
    p.interlocuteurs.forEach(i => { const x = personne(i.personneId); if (!x) return; const cap = capacite(x);
      Object.keys(chargeDe(p)[i.id] || {}).filter(m => m >= t).sort().forEach(m => { const g = chargeTotale(i.personneId, m); const dm = dispoMois(x, m); if (g.tot > dm) L.push({ nom: x.nom, m, pc: dm ? Math.round(g.tot / dm * 100) : 999 }); }); });
    return L;
  }
  const bandeauSurcharge = p => { if (!opt(p, "charge")) return ""; const L = surcharges(p); if (!L.length) return "";
    return `<div class="estim-alerte">⚠️ <span><b>Surcharge :</b> ${L.slice(0, 4).map(x => `${esc(x.nom)} en ${new Date(x.m + "-01T12:00").toLocaleDateString(localeTag(), { month: "long", year: "numeric" })} (${x.pc === 999 ? "absent·e" : x.pc + " %"})`).join(", ")}${L.length > 4 ? ` et ${L.length - 4} autre(s)` : ""}. Au-delà de 100 %, le planning ne tiendra pas : décale, répartis ou demande du renfort.</span></div>`; };
  function ouvrirAideEstimation() {
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">Aide à l'estimation</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body estim">
        <section><h3>1. Estime en trois chiffres</h3>
          <p class="muted">Pour une tâche, demande à la personne qui la fera trois durées en jours : si tout va bien, le plus probable, si tout va mal.</p>
          <div class="estim-3">
            <label>Si tout va bien<input class="inp" type="number" min="0" step="0.5" id="esO" placeholder="ex : 4"></label>
            <label>Le plus probable<input class="inp" type="number" min="0" step="0.5" id="esP" placeholder="ex : 6"></label>
            <label>Si tout va mal<input class="inp" type="number" min="0" step="0.5" id="esPe" placeholder="ex : 12"></label>
          </div>
          <div class="estim-res" id="esRes" aria-live="polite">Renseigne les trois chiffres.</div></section>
        <section><h3>2. Ajoute une marge</h3>
          <table class="estim-tab"><tbody>
            <tr><td>Projet que l'équipe connaît bien</td><td><b>+ 10 à 15 %</b></td></tr>
            <tr><td>Nouvel outil ou nouvelle équipe</td><td><b>+ 20 à 25 %</b></td></tr>
            <tr><td>Fournisseur externe, reprise de données, beaucoup d'acteurs</td><td><b>+ 25 à 30 %</b></td></tr>
          </tbody></table>
          <p class="muted">Garde la marge au niveau du projet (pas cachée dans chaque tâche) : tu sauras combien il en reste.</p></section>
        <section><h3>3. Compare avec des ordres de grandeur</h3>
          <table class="estim-tab"><thead><tr><th>Type de tâche</th><th>Ordre de grandeur</th><th>Comprend</th></tr></thead><tbody>
            ${REPERES_ESTIM.map(([a, b, c]) => `<tr><td>${a}</td><td><b>${b}</b></td><td class="muted">${c}</td></tr>`).join("")}</tbody></table>
          <p class="muted">Des repères pour vérifier un chiffre, pas pour le remplacer : l'estimation de la personne qui fera le travail compte d'abord.</p></section>
        <section><h3>4. Les pièges classiques</h3><ul>
          <li>Une personne n'est jamais à 100 % sur le projet : congés, réunions, autres sujets. Compte 18 jours par mois au plus, souvent moins.</li>
          <li>On oublie la recette, les corrections, la documentation et la formation.</li>
          <li>Une durée n'est pas une charge : 5 jours de travail répartis sur 3 semaines, c'est 3 semaines au planning.</li>
          <li>Chiffrer seul : fais toujours valider l'estimation par la personne qui fera le travail.</li></ul></section>
      </div>
      <div class="modal-foot"><span></span><button class="btn" data-act="close-modal">Fermer</button></div>`);
    const calc = () => { const o = num($("#esO").value), pr = num($("#esP").value), pe = num($("#esPe").value);
      if (!$("#esO").value || !$("#esP").value || !$("#esPe").value) { $("#esRes").innerHTML = "Renseigne les trois chiffres."; return; }
      if (!(o <= pr && pr <= pe)) { $("#esRes").innerHTML = `<span class="txt-danger">Les trois chiffres doivent aller du plus petit au plus grand.</span>`; return; }
      const e = (o + 4 * pr + pe) / 6; const f = n => new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(n);
      const flou = e ? (pe - o) / e : 0;
      $("#esRes").innerHTML = `Estimation : <b>${f(e)} jours</b> (entre ${f(o)} et ${f(pe)}). Annonce plutôt <b>${f(Math.ceil(e * 1.15 * 2) / 2)} jours</b> avec 15 % de marge.${flou > 1.5 ? `<br><span class="txt-danger">Grosse incertitude : entre le meilleur et le pire cas, l'écart dépasse une fois et demie l'estimation. Découpe la tâche ou lève d'abord l'inconnue (un atelier, une maquette, un devis).</span>` : ""}`; };
    ["#esO", "#esP", "#esPe"].forEach(s => $(s).addEventListener("input", calc));
  }

  document.addEventListener("click", e => {
    const el = e.target.closest?.("[data-act]"); if (!el) return; const { act, id } = el.dataset;
    if (act === "estim-aide") { ouvrirAideEstimation(); return; }
    if (!act.startsWith("msg-")) return; const p = proj(); if (!p) return;
    const lire = () => ({ sujet: $("[data-msg=sujet]")?.value || "", corps: $("[data-msg=corps]")?.value || "" });
    switch (act) {
      case "msg-type": ui.msgType = id; render(); return;
      case "msg-go": ui.msgType = id; if (el.dataset.cible) ui.msgCible[id] = el.dataset.cible; esMine("messages"); render(); window.scrollTo(0, 0); return;
      case "msg-copier": { const m = lire(); (navigator.clipboard?.writeText(`${m.sujet}\n\n${m.corps}`) || Promise.reject()).then(() => toast("Message copié"), () => toast("Copie impossible : sélectionne le texte")); return; }
      case "msg-mail": { const m = lire(); location.href = `mailto:${el.dataset.to || ""}?subject=${encodeURIComponent(m.sujet)}&body=${encodeURIComponent(m.corps)}`; return; }
      case "msg-reset": { const sel = $("[data-msg=cible]"); delete ui.msgTxt[`${p.id}|${ui.msgType}|${sel ? sel.value : (cibles(p, ui.msgType)[0]?.[0] ?? "")}`]; render(); return; }
    }
  });


  function vueEss() {
    if (ui.ecran === "portefeuille" && ui.essGlobal === "aujourdhui") return vueEsAujourdhui();
    const p = proj();
    if (ui.ecran !== "projet" || !p || !ui.essMine) return null;
    return { etat: vueEsEtat, alertes: vueEsAlertes, actions: vueEsActions, etape: vueEsEtape, informer: vueEsInformer, tolerances: vueEsTolerances, projet: vueEsProjet, revue: vueEsRevue, lexique: vueEsLexique, messages: vueEsMessages }[ui.essPage]?.(p) ?? null;
  }

  // ─── Recherche « Aller à… » (⌘K / Ctrl K)
  function esIndexPalette() {
    const L = []; const p = proj() && S.projets.find(x => x.id === S.actif);
    L.push({ g: "Navigation", lib: "Aujourd'hui", sous: "tous les projets", run: () => { ui.ecran = "portefeuille"; ui.essGlobal = "aujourdhui"; render(); } });
    L.push({ g: "Navigation", lib: "Mes projets", sous: "portefeuille", run: () => { ui.essGlobal = "projets"; allerA("portefeuille"); } });
    if (p) {
      ES_TOUTES.filter(x => esEntreeVisible(p, x)).forEach(x => x.pages.filter(g => esPageDispo(p, g)).forEach((g, i) => L.push({ g: "Pages", lib: x.pages.length > 1 ? g[0] : x.nom, sous: x.pages.length > 1 && g[0] !== x.nom ? x.nom : esc(p.nom),
        run: () => { ui.ecran = "projet"; ui.essNav = x.id; if (g[1] === "mine") { esMine(g[2]); render(); } else esAller(g[1], g[2], x.id); } })));
      ES_CACHEES.forEach(x => x.pages.filter(g => esPageDispo(p, g)).forEach(g => L.push({ g: "Pages", lib: g[0], sous: x.nom, run: () => { ui.ecran = "projet"; ui.essNav = x.id; esAller(g[1], g[2], x.id); } })));
      actionsToutes(p).filter(x => !x.a.fait).slice(0, 60).forEach(x => L.push({ g: "Actions", lib: x.a.texte || "Action", sous: x.a.echeance ? `échéance ${esJ(x.a.echeance)}` : "sans échéance", txt: x.a.notes, run: () => { ouvrirAction(x.a.id); } }));
      p.risques.forEach(r => L.push({ g: "Risques", lib: r.titre || "Sans titre", sous: CLOS.has(r.statut) ? "clos" : `criticité ${crit(r)}`, txt: [r.description, r.impact, r.notes, ...(r.actions || []).map(a => a.texte)].join(" · "), run: () => { esAller("risques", "registre", "risques"); ouvrirRisque(r.id); } }));
      if (p.planning?.methode) { const nums = numerosCopil(p.planning); p.planning.reunions.filter(r => !r.annulee && (r.date >= addJ(today(), -30) || texteCR(r))).slice(0, 300).forEach(r => L.push({ g: "Réunions", lib: titreReu(r, nums), sous: fmtDate(r.date) + (texteCR(r) ? " · compte rendu" : ""), txt: texteCR(r), run: () => ouvrirReunion(r.id) })); }
      contenuCherchable(p, L, null);
    }
    S.projets.filter(x => x.id !== p?.id).forEach(q => contenuCherchable(q, L, q));
    S.projets.filter(x => x.id !== S.actif || ui.ecran !== "projet").forEach(x => L.push({ g: "Projets", lib: x.nom, sous: "ouvrir ce projet", run: () => { S.actif = x.id; save(); ui.ecran = "projet"; ui.essEtapeVue = null; ui.essEtapeMenu = null; ui.essPasses = false; ui.essPlus = null; esMine("etat"); render(); } }));
    L.push({ g: "Commandes", lib: "Nouveau projet", sous: "assistant de création", run: () => assistantProjet() });
    if (proj()) L.push({ g: "Commandes", lib: "Nouveau projet à partir de celui-ci", sous: `reprend l'équipe, les risques, les réunions de « ${proj().nom} »`, run: () => assistantProjet(proj().id) });
    L.push({ g: "Commandes", lib: "Réglages", sous: "données, annuaire, apparence", run: () => allerA("reglages") });
    const vus = new Set(); return L.filter(x => x.g !== "Pages" || (k => !vus.has(k) && vus.add(k))(x.lib + "|" + x.sous)); // une page présente dans deux menus n'apparaît qu'une fois
  }
  // Textes cherchables : compte rendu d'une réunion, décisions, journal, changements (et, pour les autres projets, risques et actions)
  function texteCR(r) { const c = r?.cr; if (!c) return ""; return [c.autres, c.notes, ...(c.points || []).map(x => [x.titre, x.notes].join(" "))].filter(Boolean).join(" · ").trim(); }
  function contenuCherchable(q, L, autre) {
    const g = t => autre ? "Dans tes autres projets" : t;
    const sous = (type, d) => (autre ? esc(q.nom) + " · " : "") + type + (d ? " · " + fmtDate(d) : "");
    const ouvrir = fn => () => { if (autre) { S.actif = q.id; save(); ui.ecran = "projet"; ui.essEtapeVue = null; ui.essEtapeMenu = null; ui.essPasses = false; ui.essPlus = null; esMine("etat"); render(); } fn(); };
    (q.decisions || []).forEach(d => L.push({ g: g("Décisions"), lib: d.titre || "Décision", sous: sous("décision", d.date), txt: [d.description, d.decideur].join(" · "), run: ouvrir(() => ouvrirDecision(d.id)) }));
    (q.changements || []).forEach(c => L.push({ g: g("Demandes de changement"), lib: c.titre || "Demande de changement", sous: sous("demande de changement", c.date), txt: [c.description, c.justification, c.arbitrage?.commentaire].join(" · "), run: ouvrir(() => { esAller("decisions", "changements", "decisions"); ouvrirChangement(c.id); }) }));
    (q.journal || []).forEach(j => { const t = String(j.texte || "").replace(/─+/g, " ").trim(); if (t) L.push({ g: g("Journal de bord"), lib: tronque(t.split("\n").find(l => l.trim()) || "Note", 70), sous: sous("journal de bord", j.date), txt: t, run: ouvrir(() => { ui.essNav = "etape"; esAller("cockpit", "journal", "etape"); }) }); });
    if (!autre) return;
    (q.risques || []).forEach(r => L.push({ g: g(), lib: r.titre || "Risque", sous: sous("risque"), txt: [r.description, r.impact, r.notes, ...(r.actions || []).map(a => a.texte)].join(" · "), run: ouvrir(() => { esAller("risques", "registre", "risques"); ouvrirRisque(r.id); }) }));
    actionsToutes(q).forEach(x => L.push({ g: g(), lib: x.a.texte || "Action", sous: sous(x.a.fait ? "action faite" : "action", x.a.echeance), txt: x.a.notes, run: ouvrir(() => ouvrirAction(x.a.id)) }));
    if (q.planning?.reunions) { const nums = numerosCopil(q.planning); q.planning.reunions.filter(r => texteCR(r)).forEach(r => L.push({ g: g(), lib: titreReu(r, nums), sous: sous("compte rendu", r.date), txt: texteCR(r), run: ouvrir(() => ouvrirReunion(r.id)) })); }
  }
  // extrait autour du mot trouvé dans un texte long
  function extraitTrouve(txt, q, norm) {
    const t = String(txt || "").replace(/\s+/g, " "); const i = norm(t).indexOf(q); if (i < 0) return "";
    const a = Math.max(0, i - 40), b = Math.min(t.length, i + q.length + 60);
    return (a ? "…" : "") + esc(t.slice(a, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length, b)) + (b < t.length ? "…" : "");
  }
  let esPal = null;
  function ouvrirPalette() {
    if (!estEss() || !connecte()) return;
    fermerPalette(); const index = esIndexPalette();
    const o = document.createElement("div"); o.className = "es-palette-fond"; o.innerHTML = `<div class="es-palette" role="dialog" aria-modal="true" aria-label="Aller à">
      <div class="es-palette-champ">${esIco("search")}<input id="esPalInput" type="text" placeholder="Une page, une action, un risque, un mot dans un compte rendu…" autocomplete="off" aria-label="Rechercher"><kbd>Échap</kbd></div>
      <div class="es-palette-liste" id="esPalListe" role="listbox"></div>
      <div class="es-palette-pied"><span>↑ ↓ pour choisir</span><span>Entrée pour ouvrir</span></div></div>`;
    document.body.appendChild(o); esPal = { o, index, sel: 0, res: [] };
    const inp = o.querySelector("#esPalInput");
    const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const maj = () => {
      const q = norm(inp.value.trim());
      const R = (q ? esPal.index.filter(x => norm(x.lib + " " + x.sous).includes(q) || (q.length >= 3 && x.txt && norm(x.txt).includes(q))) : esPal.index.filter(x => ["Navigation", "Pages"].includes(x.g))).slice(0, 60);
      R.forEach(x => { x.vu = q && x.txt && !norm(x.lib + " " + x.sous).includes(q) ? extraitTrouve(x.txt, q, norm) : ""; });
      esPal.res = R; esPal.sel = Math.min(esPal.sel, Math.max(0, R.length - 1)); let g = "";
      o.querySelector("#esPalListe").innerHTML = R.length ? R.map((x, i) => (x.g !== g ? `<div class="es-palette-g">${(g = x.g)}</div>` : "") + `<button class="es-palette-res ${i === esPal.sel ? "on" : ""}" data-i="${i}" role="option" aria-selected="${i === esPal.sel}"><b>${esc(x.lib)}</b><span>${x.sous}</span>${x.vu ? `<small class="es-palette-extrait">${x.vu}</small>` : ""}</button>`).join("") : `<p class="es-vide">Aucun résultat.</p>`;
      o.querySelector(".es-palette-res.on")?.scrollIntoView({ block: "nearest" });
    };
    const lancer = i => { const x = esPal?.res[i]; if (!x) return; fermerPalette(); x.run(); window.scrollTo(0, 0); };
    inp.addEventListener("input", () => { esPal.sel = 0; maj(); });
    inp.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { e.preventDefault(); esPal.sel = Math.min(esPal.res.length - 1, esPal.sel + 1); maj(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); esPal.sel = Math.max(0, esPal.sel - 1); maj(); }
      else if (e.key === "Enter") { e.preventDefault(); lancer(esPal.sel); }
      else if (e.key === "Escape") { e.preventDefault(); fermerPalette(); }
    });
    o.addEventListener("click", e => { const b = e.target.closest(".es-palette-res"); if (b) lancer(+b.dataset.i); else if (e.target === o) fermerPalette(); });
    maj(); inp.focus();
  }
  function fermerPalette() { if (esPal) { esPal.o.remove(); esPal = null; } }
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K") && estEss()) { e.preventDefault(); esPal ? fermerPalette() : ouvrirPalette(); }
  });

  // ─── Événements du thème
  // ouvrir un projet ou le portefeuille : dans ce thème, on arrive sur les pages de pilotage
  document.addEventListener("click", e => {
    if (!estEss()) return;
    const el = e.target.closest?.("[data-act]"); if (!el) return;
    const a = el.dataset.act;
    if (a === "ouvrir-projet") { e.stopImmediatePropagation(); S.actif = el.dataset.id; save(); ui.ecran = "projet"; ui.essEtapeVue = null; ui.essEtapeMenu = null; ui.essPasses = false; ui.essPlus = null; esMine("etat"); render(); window.scrollTo(0, 0); }
    else if (a === "portefeuille") { e.stopImmediatePropagation(); ui.essGlobal = "projets"; allerA("portefeuille"); }
  }, true);
  document.addEventListener("click", e => {
    const el = e.target.closest?.("[data-act]"); if (!el || !el.dataset.act.startsWith("es-")) return;
    const { act, id } = el.dataset; const pid = el.dataset.p;
    const p = pid ? S.projets.find(x => x.id === pid) : proj();
    switch (act) {
      case "es-nav":
        if (id === "aujourdhui" || id === "projets") { document.body.classList.remove("capture"); ui.essGlobal = id; if (id === "projets") { allerA("portefeuille"); return; } ui.ecran = "portefeuille"; render(); window.scrollTo(0, 0); return; }
        if (!proj()) { const x = S.projets.find(y => y.id === S.actif) || S.projets[0]; if (!x) return; S.actif = x.id; }
        esOuvrirEntree(id); return;
      case "es-page": { const x = esEntree(el.dataset.e); const g = x?.pages[+el.dataset.i]; if (!g) return; ui.essNav = x.id;
        if (g[1] === "mine") { esMine(g[2]); render(); } else esAller(g[1], g[2], x.id); window.scrollTo(0, 0); return; }
      case "es-go": {
        if (p && p.id !== S.actif) { S.actif = p.id; save(); }
        ui.ecran = "projet";
        if (el.dataset.m === "mine") { if (el.dataset.s === "etape") ui.essEtapeVue = el.dataset.e || null; esMine(el.dataset.s); render(); }
        else { ui.essNav = null; esAller(el.dataset.m, el.dataset.s); }
        if (el.dataset.crit && proj()) { ui.critGuide = { lib: el.dataset.crit, p: proj().id, sig: esSig() }; render(); }
        window.scrollTo(0, 0); return;
      }
      case "es-cg-fermer": ui.critGuide = null; render(); return;
      case "es-cg-tenue": { const r = (p?.planning?.reunions || []).find(x => x.id === id); if (!r) return; r.tenueLe = today(); save(); render(); toast(r.type === "lancement" ? "Réunion de lancement réalisée" : !estDemo(r) ? "Réunion tenue : note l'essentiel dans le compte rendu" : "Démo faite : note les retours dans le compte rendu"); return; }
      case "es-cg-demo": { if (!p) return; const fin = el.dataset.fin; const vise = fin && fin >= today() && fin < addJ(today(), 7) ? ouvreAvant(fin) : ouvre(addJ(today(), 7)); const date = vise < today() ? ouvre(today()) : vise;
        const r = { id: uid(), auto: false, horsPlanning: !conteneurReunions(p).methode, type: "libre", date, dateInitiale: date, heure: "10:00", duree: 45, titre: "Démo aux utilisateurs", notes: "", annulee: false, verrou: false };
        p.planning.reunions.push(r); save(); render(); toast(`Démo planifiée le ${fmtJM(date)} : ajuste la date si besoin`); return; }
      case "es-cg-jalon": { const j = (p?.planning?.jalons || []).find(x => x.id === id); if (!j) return; j.atteint = true; save(); render(); toast(`Jalon « ${j.nom} » atteint`); return; }
      case "es-cg-liv": { const d = (p?.livrables || []).find(x => x.id === id); if (!d) return; d.statut = el.dataset.v; save(); render(); toast(`« ${d.titre} » : ${STATUTS_DOC[d.statut][0]}`); return; }
      case "es-cg-liv-add": { if (!p) return; livrablesDe(p).push({ id: uid(), titre: el.dataset.t, cat: el.dataset.c, statut: "afaire", responsable: "", valideur: "", echeance: "", version: "", lien: "", jalonId: "", notes: "", fichier: null }); save(); render(); toast(`« ${el.dataset.t} » ajouté aux livrables`); return;
      }
      case "es-plus": ui.essPlus = !ui.essPlusAff; renderEssNav(); return;
      case "es-act-src": ui.esActSrc = id; render(); return;
      case "es-act-faites": ui.esActFaites = !ui.esActFaites; render(); return;
      case "es-mis-tout": ui.esMisTout = true; render(); return;
      case "es-complet": ui.esComplet = { ...(ui.esComplet || {}), [id]: !!el.dataset.v }; render(); return;
      case "es-edit": ui.esEdit = { ...(ui.esEdit || {}), [id]: !!el.dataset.v }; render(); return;
      case "es-passes": ui.essPasses = true; renderEssNav(); return;
      case "es-etape": { const pp = proj(); const cur = pp && etapeCoachCourante(pp);
        ui.essEtapeMenu = ui.essEtapeMenu === id && id !== cur?.id ? null : id;
        if (pp) { ui.ecran = "projet"; ui.essEtapeVue = id === cur?.id ? null : id; esMine("etape"); render(); window.scrollTo(0, 0); }
        return; }
      case "es-vital": ui.esVital = id; render(); return;
      case "es-filtre": ui.esFiltre = id; render(); return;
      case "es-ec-sel": ui.esEcSel = id; render(); return;
      case "es-ec-axe": ui.esAxe = id || null; ui.esFiltre = "tout"; render(); return;
      case "es-ec-tout": ui.esEcTout = true; render(); return;
      case "es-palette": ouvrirPalette(); return;
      case "es-copil": ui.copilSel = id; ui.essNav = "informer"; esAller("instances", el.dataset.s || "copil", "informer"); window.scrollTo(0, 0); return;
      case "es-escalade": if (p && p.id !== S.actif) { S.actif = p.id; save(); ui.ecran = "projet"; ui.essEtapeVue = null; ui.essEtapeMenu = null; ui.essPasses = false; ui.essPlus = null; esMine("etat"); render(); } ouvrirEscalade(proj()); return;
      case "es-fait": { if (!p) return; const x = actionsToutes(p).find(y => y.a.id === id); if (!x) return; x.a.fait = true; x.a.faitLe = today(); save(); toast("Action réalisée"); render(); return; }
      case "es-coach-fait": if (!p) return; (p.coach = p.coach || {})[id] = true; save(); toast("C'est fait : voici la suite"); render(); return;
      case "es-coach-tard": if (!p) return; (p.coachReporte = p.coachReporte || {})[id] = today(); save(); toast("Masqué jusqu'à demain"); render(); return;
    }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "esProjSel") { S.actif = e.target.value; save(); ui.ecran = "projet"; ui.essEtapeVue = null; ui.essEtapeMenu = null; ui.essPasses = false; ui.essPlus = null; esMine("etat"); render(); window.scrollTo(0, 0); }
    else if (e.target.matches?.("[data-es-langue]")) { const s = $("#languageSelect"); if (s) { s.value = e.target.value; s.dispatchEvent(new Event("change", { bubbles: true })); } }
  });
