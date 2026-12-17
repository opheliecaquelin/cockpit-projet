// Cockpit Projet · 03-planification.js : Planification (méthodes, phases, sprints, jalons, réunions), frises, instances et copils.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Brique 2 : Planification
  // ═══════════════════════════════════════════════════════════════
  const METHODES = {
    agile:   { nom: "Agile", emoji: "🔄", desc: "Des sprints qui s'enchaînent, les cérémonies agiles et un copil tous les N sprints." },
    hybride: { nom: "Hybride", emoji: "🔀", desc: "Cadrage, recette et déploiement en phases ; la réalisation se fait en sprints." },
    v:       { nom: "Cycle en V", emoji: "📐", desc: "Des phases successives, un jalon à la fin de chaque phase et un copil à chaque jalon." },
  };
  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const TYPES_REU = {
    lancement: { nom: "Réunion de lancement", emoji: "🚀", heure: "10:00", duree: 90, cat: "autre" },
    cadrage:   { nom: "Réunion de cadrage", emoji: "🧭", heure: "14:00", duree: 120, cat: "autre" },
    entretien: { nom: "Entretien utilisateur", emoji: "🎙️", heure: "10:00", duree: 60, cat: "autre", crFacultatif: true },
    avancement: { nom: "Point d'avancement (métier)", emoji: "🤝", heure: "11:00", duree: 45, cat: "autre" },
    planning:  { nom: "Planification de sprint", emoji: "🧩", heure: "09:30", duree: 120, cat: "agile", agile: true, crFacultatif: true },
    affinage:  { nom: "Affinage du backlog", emoji: "🔍", heure: "10:00", duree: 60, cat: "agile", agile: true, crFacultatif: true },
    revue:     { nom: "Revue de sprint", emoji: "🎬", heure: "14:00", duree: 60, cat: "agile", agile: true, crFacultatif: true },
    retro:     { nom: "Rétrospective", emoji: "🔁", heure: "15:30", duree: 60, cat: "agile", agile: true, crFacultatif: true },
    copil:     { nom: "Copil", emoji: "🏛️", heure: "14:00", duree: 90, cat: "copil" },
    cloture:   { nom: "Bilan de clôture", emoji: "🏁", heure: "14:00", duree: 90, cat: "autre" },
    libre:     { nom: "Réunion", emoji: "📌", heure: "10:00", duree: 60, cat: "autre", manuel: true },
  };
  // [nom de la phase, durée en semaines, jalon de fin de phase, phase en sprints]
  const MODELES_PHASES = {
    v: [["Cadrage", 4, "Fin de cadrage"], ["Spécifications", 6, "Spécifications validées"], ["Conception", 4, "Conception validée"], ["Réalisation", 12, "Fin de réalisation"], ["Tests", 4, "Fin des tests"], ["Recette", 4, "Recette validée (VABF)"], ["Déploiement", 2, "Mise en production"]],
    hybride: [["Cadrage", 4, "Fin de cadrage"], ["Réalisation (sprints)", 20, "Fin de réalisation", true], ["Recette globale", 4, "Recette validée"], ["Déploiement", 2, "Mise en production"]],
    agile: [],
  };
  const VUES_PLANIF = [
    { id: "frise", nom: "Frise", emoji: "📍" },
    { id: "gonogo", nom: "Go / No-Go", emoji: "🚦" },
    { id: "mep", nom: "Mise en production", emoji: "🚀" },
    { id: "sprints", nom: "Sprints", emoji: "🏃", sprints: true },
    { id: "parametres", nom: "Paramètres", emoji: "⚙️" },
    { id: "reunions", nom: "Réunions", emoji: "🗓️" },
    { id: "jalons", nom: "Jalons & phases", emoji: "🏁" },
    { id: "taches", nom: "Tâches de préparation", emoji: "✅" },
  ];
  Object.assign(ui, { vuePlanif: "frise", choixMethode: "agile", choixDuree: 2, choixOuvert: false, reuPassees: false, allerAujourdhui: true,
    friseFiltres: { structure: true, jalons: true, copil: true, agile: true, autre: true, annulees: false, passe: false, feries: true }, friseRituels: false, reuRituels: false });

  // Dates « AAAA-MM-JJ » calculées sans fuseau horaire
  const dJ = s => new Date(s + "T00:00:00Z");
  const sJ = d => d.toISOString().slice(0, 10);
  const addJ = (s, n) => { const d = dJ(s); d.setUTCDate(d.getUTCDate() + n); return sJ(d); };
  const jSem = s => dJ(s).getUTCDay();
  const diffJ = (a, b) => Math.round((dJ(b) - dJ(a)) / 864e5);
  const prochainJour = (s, j) => addJ(s, (j - jSem(s) + 7) % 7);
  // Jours ouvrés : ni week-end, ni jour férié, ni fermeture (voir « Jours fériés et fermetures »)
  const ouvre = s => { let d = s, n = 0; while (nonOuvre(d) && n++ < 120) d = addJ(d, 1); return d; };
  const ouvreAvant = s => { let d = s, n = 0; while (nonOuvre(d) && n++ < 120) d = addJ(d, -1); return d; };
  const addOuvres = (s, n) => { let d = s, k = 0; while (n > 0 && k++ < 400) { d = addJ(d, 1); if (!nonOuvre(d)) n--; } return d; };
  const finSprint = (debut, sem) => ouvreAvant(addJ(debut, sem * 7 - 1));
  const moisSuivant = m => { let [a, mo] = m.split("-").map(Number); mo++; if (mo > 12) { mo = 1; a++; } return `${a}-${String(mo).padStart(2, "0")}`; };
  const nieme = (mois, rang, jour) => {
    if (rang === 5) { const fin = addJ(moisSuivant(mois) + "-01", -1); return addJ(fin, -((jSem(fin) - jour + 7) % 7)); }
    return addJ(prochainJour(mois + "-01", jour), 7 * (rang - 1));
  };
  const fmtCourt = d => d ? new Date(d + "T00:00").toLocaleDateString(localeTag(), { weekday: "short", day: "numeric", month: "short" }) : "";
  const fmtJM = d => d ? new Date(d + "T00:00").toLocaleDateString(localeTag(), { day: "numeric", month: "short" }) : "";
  const fmtMois = m => new Date(m + "-01T00:00").toLocaleDateString(localeTag(), { month: "long", year: "numeric" });
  const RANGS = { 1: "1er", 2: "2e", 3: "3e", 4: "4e", 5: "dernier" };

  // ─── Modèle
  function typesParDefaut(m) {
    const ag = m !== "v";
    return { lancement: { actif: true }, cadrage: { actif: true }, entretien: { actif: true, nombre: 3 }, avancement: { actif: true, tousLes: 2, jourSemaine: 4 },
      planning: { actif: ag }, affinage: { actif: ag }, revue: { actif: ag }, retro: { actif: ag },
      copil: { actif: true, regle: ag ? "sprints" : "jalons", tousLes: 2, rang: 1, jourSemaine: 2 }, cloture: { actif: true } };
  }
  function initPlanning(p, methode, duree) {
    const ancien = p.planning;
    const debut = p.dateDebut || today();
    const mod = MODELES_PHASES[methode];
    const tot = mod.reduce((n, x) => n + x[1] * 7, 0);
    const dispo = p.dateFin && p.dateFin > debut ? diffJ(debut, p.dateFin) + 1 : null;
    const phases = mod.map(([nom, sem, , sprints]) => ({ id: uid(), nom, jours: dispo ? Math.max(1, Math.round(dispo * sem * 7 / tot)) : sem * 7, sprints: !!sprints, verrou: false }));
    if (dispo && phases.length) { const autres = phases.slice(0, -1).reduce((n, x) => n + x.jours, 0); phases[phases.length - 1].jours = Math.max(1, dispo - autres); }
    const jalon = (nom, ancre) => ({ id: uid(), nom, ancre, date: "", dateInitiale: "", frise: true, atteint: false, verrou: false, notes: "" });
    const jalons = mod.map(([, , jn], i) => jalon(jn, "phase:" + phases[i].id));
    if (methode === "agile") jalons.push(jalon("Mise en production", "fin"));
    p.planning = { methode, sprint: { duree, jour: 1, avance: 6 }, types: typesParDefaut(methode), phases, sprints: [], jalons,
      reunions: (ancien?.reunions || []).filter(r => !r.auto), base: null };
    if (estPetit(p)) Object.assign(p.planning.types.copil, GOUV_PETIT);
    genererPlanning(p, p.planning);
  }
  const horizon = (p, pl) => p.dateFin || pl.sprints[pl.sprints.length - 1]?.fin || pl.phases[pl.phases.length - 1]?.fin || addJ(p.dateDebut || today(), 182);

  // ─── Calcul : seules les dates NON verrouillées sont recalculées
  // complète les réglages d'un planning créé avant l'ajout de nouveaux types de réunion
  function typesComplets(pl) {
    const def = { cadrage: { actif: false }, entretien: { actif: false, nombre: 3 }, avancement: { actif: false, tousLes: 2, jourSemaine: 4 } };
    pl.types = pl.types || {};
    for (const [k, v] of Object.entries(def)) { if (!pl.types[k]) pl.types[k] = { ...v }; else pl.types[k] = { ...v, ...pl.types[k] }; }
    return pl.types;
  }
  function genererPlanning(p, pl) {
    typesComplets(pl);
    const t = today(); const debutP = p.dateDebut || t;
    // 1. Phases enchaînées
    let cur = debutP;
    pl.phases.forEach(ph => {
      if (!ph.verrou) { ph.debut = cur; ph.fin = addJ(cur, Math.max(1, ph.jours) - 1); }
      cur = addJ(ph.fin, 1);
    });
    pl.phases.forEach(ph => { if (!ph.finInitiale) { ph.debutInitial = ph.debut; ph.finInitiale = ph.fin; } });
    // 2. Sprints (Agile : tout le projet ; Hybride : la phase de réalisation)
    let zone = null;
    if (pl.methode === "agile") zone = { debut: debutP, fin: p.dateFin || null };
    else if (pl.methode === "hybride") { const r = pl.phases.find(x => x.sprints); if (r) zone = { debut: r.debut, fin: r.fin }; }
    if (zone) {
      const neuf = []; let d = prochainJour(zone.debut, pl.sprint.jour);
      for (let i = 0; i < 300; i++) {
        const s = pl.sprints[i] || { id: uid(), objectif: "", verrou: false, duree: null };
        s.num = i + 1;
        if (!s.verrou) { s.debut = d; s.fin = finSprint(d, s.duree || pl.sprint.duree); }
        if (!s.finInitiale) { s.debutInitial = s.debut; s.finInitiale = s.fin; }
        neuf.push(s);
        d = prochainJour(addJ(s.fin, 1), pl.sprint.jour);
        if (zone.fin) { if (finSprint(d, pl.sprint.duree) > zone.fin) break; } // aucun sprint ne dépasse la fin
        else if (neuf.filter(x => x.fin >= t).length >= pl.sprint.avance && neuf.length >= pl.sprints.length) break;
      }
      pl.sprints.slice(neuf.length).filter(s => s.verrou).forEach(s => { s.num = neuf.length + 1; neuf.push(s); });
      pl.sprints = neuf;
    } else pl.sprints = [];
    // 3. Jalons accrochés à une phase / au début / à la fin du projet
    pl.jalons.forEach(j => {
      if (j.verrou || !j.ancre) return;
      let d = null;
      if (j.ancre === "debut") d = debutP;
      else if (j.ancre === "fin") d = p.dateFin || null;
      else if (j.ancre.startsWith("phase:")) d = pl.phases.find(x => x.id === j.ancre.slice(6))?.fin || null;
      if (d) { j.date = ouvreAvant(d); if (!j.dateInitiale) j.dateInitiale = j.date; }
    });
    // 4. Réunions automatiques
    const voulues = new Map(); const T = pl.types;
    const add = (type, ref, date, motif) => { if (date) voulues.set(type + ":" + ref, { type, date: ouvre(date), motif }); };
    if (T.lancement.actif) add("lancement", "", debutP, "");
    // cadrage : l'après-midi du premier jour, après la réunion de lancement
    // un type activé en cours de projet ne crée pas de réunions dans le passé : il démarre au jour de son activation
    const depart = k => T[k]?.depuis && T[k].depuis > debutP ? T[k].depuis : debutP;
    if (T.cadrage?.actif && depart("cadrage") === debutP) add("cadrage", "", debutP, "");
    // entretiens utilisateurs : un par semaine à partir de la 1re semaine
    if (T.entretien?.actif) for (let i = 0; i < (T.entretien.nombre || 3); i++) add("entretien", "e" + (i + 1), addOuvres(depart("entretien"), 2 + 5 * i), `n°${i + 1}`);
    // points d'avancement avec le métier : toutes les N semaines, le jour choisi, jusqu'à la fin du projet
    if (T.avancement?.actif) {
      const fin = horizon(p, pl); let d = prochainJour(addJ(depart("avancement"), depart("avancement") === debutP ? 7 : 1), T.avancement.jourSemaine ?? 4); let n = 1;
      while (d <= fin && n < 200) { add("avancement", d, d, `n°${n}`); d = addJ(d, 7 * (T.avancement.tousLes || 2)); n++; }
    }
    pl.sprints.forEach(s => {
      const dur = s.duree || pl.sprint.duree;
      if (T.planning.actif) add("planning", s.id, s.debut, `Sprint ${s.num}`);
      if (T.affinage.actif) add("affinage", s.id, addOuvres(s.debut, Math.max(1, Math.floor(dur * 5 / 2))), `Sprint ${s.num}`);
      if (T.revue.actif) add("revue", s.id, s.fin, `Sprint ${s.num}`);
      if (T.retro.actif) add("retro", s.id, s.fin, `Sprint ${s.num}`);
    });
    if (T.copil.actif) {
      const r = T.copil;
      // r.depuis : rythme changé en cours de projet (profil) ; on ne recrée pas de copils dans le passé
      const addC = (ref, date, motif) => { if (!r.depuis || (date && ouvre(date) >= r.depuis)) add("copil", ref, date, motif); };
      if (r.regle === "sprints") pl.sprints.forEach((s, i) => { if ((i + 1) % r.tousLes === 0) addC(s.id, addJ(s.fin, 1), `après le sprint ${s.num}`); });
      else if (r.regle === "jalons") pl.jalons.filter(j => j.date).forEach(j => addC("j" + j.id, j.date, j.nom));
      else {
        const fin = horizon(p, pl);
        for (let m = debutP.slice(0, 7); m <= fin.slice(0, 7); m = moisSuivant(m)) {
          const d = nieme(m, r.rang, r.jourSemaine);
          if (d >= debutP && d <= fin) addC(m, d, fmtMois(m));
        }
      }
    }
    if (T.cloture.actif && p.dateFin) add("cloture", "", p.dateFin, "");
    const garde = [];
    pl.reunions.forEach(r => {
      if (!r.auto) { garde.push(r); return; }
      const v = voulues.get(r.cle);
      if (v) { if (!r.verrou) r.date = v.date; r.motif = v.motif; voulues.delete(r.cle); garde.push(r); }
      else if ((r.verrou && T[r.type]?.actif) || r.cr || (r.type === "copil" && T.copil.depuis && r.date < T.copil.depuis)) garde.push(r); // une réunion verrouillée reste, même si son sprint a disparu ; une réunion avec compte rendu n'est jamais perdue
    });
    voulues.forEach((v, cle) => garde.push({ id: uid(), auto: true, cle, type: v.type, date: v.date, heure: TYPES_REU[v.type].heure, duree: TYPES_REU[v.type].duree, motif: v.motif, titre: "", notes: "", verrou: false, annulee: false }));
    pl.reunions = garde;
    pl.reunions.forEach(r => { if (!r.dateInitiale) r.dateInitiale = r.date; });
    // petit projet : le copil devient un « point sponsor » de 30 min, le lancement dure 30 min
    pl.reunions.filter(r => T.copil.depuis ? r.date >= T.copil.depuis : (r.date >= today() || !r.cr)).forEach(r => {
      if (r.type === "copil") { r.nomCopil = T.copil.libelle || ""; if (r.auto && !r.verrou) { if (T.copil.duree) r.duree = T.copil.duree; else if (r.duree === GOUV_PETIT.duree) r.duree = TYPES_REU.copil.duree; } }
      if (r.type === "lancement" && r.auto && !r.verrou && estPetit(p) && r.duree === TYPES_REU.lancement.duree) r.duree = 30;
    });
    if (!pl.referenceLe) pl.referenceLe = today();
    pl.base = { dateDebut: p.dateDebut, dateFin: p.dateFin };
  }

  // Compare deux plannings : liste des changements de dates (pour l'aperçu avant recalcul)
  function diffPlanning(a, b) {
    const L = []; const idx = arr => new Map(arr.map(x => [x.id, x]));
    const nums = numerosCopil(b);
    const comp = (aa, bb, nomFn, dateA, dateB = dateA) => {
      const A = idx(aa);
      bb.forEach(x => { const o = A.get(x.id); if (!o) L.push({ nom: nomFn(x), ajout: x[dateB] }); else if (o[dateA] !== x[dateA] || (dateB !== dateA && o[dateB] !== x[dateB])) L.push({ nom: nomFn(x), de: o[dateA], a: x[dateA] }); });
      aa.forEach(o => { if (!bb.some(x => x.id === o.id)) L.push({ nom: nomFn(o), suppr: o[dateA] }); });
    };
    comp(a.phases, b.phases, x => `▶ Phase « ${x.nom} »`, "debut", "fin");
    comp(a.sprints, b.sprints, x => `🏃 Sprint ${x.num}`, "debut", "fin");
    comp(a.jalons, b.jalons, x => `◆ Jalon « ${x.nom} »`, "date");
    comp(a.reunions, b.reunions, x => `${(TYPES_REU[x.type] || TYPES_REU.libre).emoji} ${titreReu(x, nums)}`, "date");
    return L;
  }
  const appliquer = (p, msg) => { genererPlanning(p, p.planning); save(); render(); if (msg) toast(msg); };

  // Sans date de fin : on garde toujours 6 sprints d'avance (ajout seulement, rien ne bouge)
  function etendre(p) {
    const pl = p.planning;
    if (!pl?.methode || p.dateFin || pl.methode === "v") return;
    const c = structuredClone(pl); genererPlanning(p, c);
    const L = diffPlanning(pl, c);
    if (L.length && L.every(x => x.ajout)) { p.planning = c; save(); }
  }

  function numerosCopil(pl) {
    const m = new Map();
    pl.reunions.filter(r => r.type === "copil" && !r.annulee).sort((a, b) => a.date.localeCompare(b.date)).forEach((r, i) => m.set(r.id, i + 1));
    return m;
  }
  function titreReu(r, nums) {
    if (r.titre) return r.titre;
    const T = TYPES_REU[r.type] || TYPES_REU.libre;
    if (r.type === "copil") return `${r.nomCopil || "Copil"}${nums?.get(r.id) ? " n°" + nums.get(r.id) : ""}`;
    return T.nom + (r.motif ? " · " + r.motif : "");
  }
  const sprintEnCours = pl => pl?.sprints.find(s => s.debut <= today() && s.fin >= today());
  const glissement = j => j.date && j.dateInitiale ? diffJ(j.dateInitiale, j.date) : 0;
  const ecart = (ini, cur) => ini && cur ? diffJ(ini, cur) : 0;
  const ecartPhase = ph => ecart(ph.finInitiale, ph.fin);
  const ecartReu = r => ecart(r.dateInitiale, r.date);
  const pillEcart = (g, ini) => g ? `<span class="pill ${g > 0 ? "danger" : "ok"}" title="Date initiale : ${fmtDate(ini)}">${g > 0 ? "+" : ""}${g} j</span>` : "";
  const iniTxt = (ini, cur) => ini && cur && ini !== cur ? `<span class="ini">initialement ${fmtJM(ini)}</span>` : "";
  const badgeGlissement = j => { const g = glissement(j); return g ? `<span class="pill ${g > 0 ? "danger" : "ok"}" title="Date de référence : ${fmtDate(j.dateInitiale)}">${g > 0 ? "+" : ""}${g} j</span>` : ""; };
  // Risques ouverts rattachés à un jalon, et criticité maximale
  const risquesJalon = (p, j) => (j.risques || []).map(id => p.risques.find(r => r.id === id)).filter(r => r && !CLOS.has(r.statut));
  const critMenace = (p, j) => Math.max(0, ...risquesJalon(p, j).map(crit));
  const badgeMenace = (p, j) => { const rs = risquesJalon(p, j); if (!rs.length) return ""; const c = critMenace(p, j);
    return `<span class="pill ${c >= 9 ? "danger" : c >= 6 ? "warn" : "soft"}" title="${rs.map(r => `R${p.risques.indexOf(r) + 1} · ${esc(r.titre)}`).join(" / ")}">⚠ ${rs.map(r => "R" + (p.risques.indexOf(r) + 1)).join(", ")}</span>`; };
  const lockBtn = (k, x) => `<button class="lock ${x.verrou ? "on" : ""}" data-act="pl-lock" data-k="${k}" data-id="${x.id}" title="${x.verrou ? "Date verrouillée : clique pour la déverrouiller (elle sera réalignée au prochain « Recalculer »)" : "Date calculée automatiquement : clique pour la verrouiller"}">${x.verrou ? "🔒" : "🔓"}</button>`;
  const estAuto = (k, x) => k === "reunion" ? x.auto : k === "jalon" ? !!x.ancre : true;

  // Prochains événements du planning (pour le cockpit et le portefeuille)
  function prochainsPlanning(p) {
    const pl = p.planning; if (!pl?.methode) return [];
    const t = today(); const nums = numerosCopil(pl);
    return [
      ...pl.reunions.filter(r => !r.annulee && r.date >= t).map(r => ({ d: r.date, ic: (TYPES_REU[r.type] || TYPES_REU.libre).emoji, txt: titreReu(r, nums), sous: r.type === "copil" ? r.motif : (r.heure ? r.heure.replace(":", "h") : ""), type: r.type, planif: "reunion", id: r.id })),
      ...pl.jalons.filter(j => j.date && j.date >= t && !j.atteint).map(j => ({ d: j.date, ic: "◆", txt: j.nom, sous: "Jalon" + (glissement(j) ? ` (${glissement(j) > 0 ? "+" : ""}${glissement(j)} j)` : ""), type: "jalon", planif: "jalon", id: j.id })),
    ].sort((a, b) => a.d.localeCompare(b.d));
  }

  // ─── Vues
  // Thème « À l'essentiel » : les pages de saisie s'ouvrent en lecture ; « Modifier » fait apparaître les champs
  const esEdite = cle => !!(ui.esEdit || {})[cle];
  function esLecture(cle, html, quoi = "") {
    if (!estEss()) return html;
    const on = esEdite(cle);
    return `<div class="es-edit-barre">${on ? `<span class="es-petit">Mode saisie${quoi ? ` : ${quoi}` : ""}</span>${esBtnE("Terminer", cle, "", true)}` : `<span class="es-petit">Lecture${quoi ? ` · ${quoi}` : ""}</span>${esBtnE("Modifier", cle, "1")}`}</div>`
      + (on ? html : `<div class="es-lecture">${html.replace(/<(input|textarea)\b/g, '<$1 readonly tabindex="-1"').replace(/<select\b/g, '<select disabled')}</div>`);
  }
  const esBtnE = (lib, cle, v, prim = false) => `<button class="es-btn ${prim ? "prim" : ""}" data-act="es-edit" data-id="${cle}" data-v="${v}">${lib}</button>`;

  function vuePlanif() {
    const p = proj(); const pl = p.planning;
    if (!pl?.methode || ui.choixOuvert) return vueChoixMethode(p);
    const M = METHODES[pl.methode];
    const changement = pl.base && (pl.base.dateDebut !== p.dateDebut || pl.base.dateFin !== p.dateFin);
    const resume = pl.methode === "v" ? `${pl.phases.length} phases` : `sprints de ${pl.sprint.duree} semaine${pl.sprint.duree > 1 ? "s" : ""}, le ${JOURS[pl.sprint.jour]}`;
    const fn = { frise: vueFrise, hfrise: vueFriseCopil, reunions: vueReunions, jalons: vueJalons, gonogo: vueGoNoGo, mep: vueMep, sprints: vueSprints, parametres: vueParametresPlanif, taches: vueReglagesTaches }[ui.vuePlanif] || vueFrise;
    if (estEss() && ["sprints", "jalons"].includes(ui.vuePlanif)) return esLecture(ui.vuePlanif, fn(p, pl), ui.vuePlanif === "sprints" ? "dates et objectifs des sprints" : "jalons et phases");
    if (estEss() && ["gonogo", "mep", "parametres", "taches", "reunions"].includes(ui.vuePlanif)) return ui.vuePlanif === "gonogo" && !esComplet("gonogo") && !document.body.classList.contains("capture") ? vueEsGoNoGo(p, pl) : fn(p, pl);
    return `
      <div class="toolbar cp-tools">
        <h2 style="margin:0">🗓️ Planification</h2>
        <span class="pill soft">${M.emoji} ${M.nom}</span><span class="muted">${resume}</span>
        <span class="spacer"></span>
        <button class="btn ghost small" data-act="pl-new-jalon">◆ Jalon</button>
        <button class="btn ghost small" data-act="pl-new-reunion">＋ Réunion</button>
        <button class="btn small" data-act="pl-recalc" title="Réaligne les dates non verrouillées, avec un aperçu avant de valider">↻ Recalculer</button>
      </div>
      ${changement ? `<div class="hl-banner cp-tools" style="--k:#BA7517"><span>📅 Les dates du projet ont changé depuis le dernier calcul.</span><span class="spacer"></span><button class="btn small" data-act="pl-recalc">↻ Recalculer le planning</button></div>` : ""}
      ${fn(p, pl)}`;
  }

  function vueChoixMethode(p) {
    const existe = p.planning?.methode;
    if (!existe && ui.choixMethodeP !== p.id) { ui.choixMethodeP = p.id; if (profilDe(p).methode) ui.choixMethode = profilDe(p).methode; }
    const m = ui.choixMethode;
    return `
      <div class="toolbar"><h2 style="margin:0">🗓️ ${existe ? "Changer de méthode" : "Mettre en place la planification"}</h2></div>
      ${!p.dateDebut ? `<div class="alert">Renseigne d'abord la date de début dans la <span class="link" data-act="module" data-id="identite">fiche d'identité</span>.</div>` : ""}
      <p class="muted" style="margin-top:0">Choisis la méthode du projet : l'outil propose les phases, les sprints, les jalons et les réunions. <b>Tout reste modifiable ensuite.</b></p>
      <div class="meth-grid">${Object.entries(METHODES).map(([id, x]) => `
        <button class="meth-card ${m === id ? "on" : ""}" data-act="pl-methode" data-id="${id}">
          <span class="meth-ic">${x.emoji}</span><b>${x.nom}</b><span class="muted">${x.desc}</span>
        </button>`).join("")}</div>
      <div class="panel" style="margin-top:16px;max-width:760px">
        <div class="row">
          ${m !== "v" ? `<label class="field" style="margin:0"><span class="lbl">Durée des sprints</span>
            <select class="inp" id="plDureeChoix" style="width:auto">${[1, 2, 3, 4].map(n => `<option value="${n}" ${n === ui.choixDuree ? "selected" : ""}>${n} semaine${n > 1 ? "s" : ""}</option>`).join("")}</select></label>` : ""}
          <div class="muted" style="font-size:.88rem;flex:1;min-width:220px">
            📅 Projet : ${p.dateDebut ? fmtDate(p.dateDebut) : "?"} → ${p.dateFin ? fmtDate(p.dateFin) : "fin non fixée"}<br>
            ${m === "agile" ? (p.dateFin ? "Les sprints couvriront tout le projet, en commençant un lundi." : "Sans date de fin : 6 sprints d'avance, ajoutés automatiquement au fil du temps.")
              : m === "hybride" ? "Phases Cadrage → Réalisation en sprints → Recette globale → Déploiement." : "Phases Cadrage → Spécifications → Conception → Réalisation → Tests → Recette → Déploiement."}
            ${m !== "agile" ? (p.dateFin ? " Les durées sont réparties sur la période du projet." : " Durées types proposées, à ajuster.") : ""}
          </div>
        </div>
        ${existe ? `<div class="alert" style="margin:12px 0 0">⚠️ Changer de méthode recrée les phases, les sprints, les jalons et les réunions automatiques. Tes réunions ajoutées à la main sont conservées.</div>` : ""}
        <div class="row" style="margin-top:14px;justify-content:flex-end">
          ${existe ? `<button class="btn ghost" data-act="pl-annuler-choix">Annuler</button>` : ""}
          <button class="btn" data-act="pl-generer">${existe ? "Recréer le planning" : "Générer le planning"} →</button>
        </div>
      </div>`;
  }

  function vueFrise(p, pl) {
    const f = ui.friseFiltres; const t = today(); const nums = numerosCopil(pl);
    let items = [];
    if (f.structure) {
      pl.phases.forEach(x => items.push({ d: x.debut, o: 0, k: "phase", x, fin: x.fin }));
      pl.sprints.forEach(x => items.push({ d: x.debut, o: 1, k: "sprint", x, fin: x.fin }));
    }
    if (f.jalons) pl.jalons.filter(j => j.frise && j.date).forEach(x => items.push({ d: x.date, o: 2, k: "jalon", x }));
    pl.reunions.forEach(x => {
      const c = (TYPES_REU[x.type] || TYPES_REU.libre).cat;
      if (!f[c] || (x.annulee && !f.annulees)) return;
      items.push({ d: x.date, o: 3, k: "reunion", x });
    });
    if (!f.passe) items = items.filter(i => (i.fin || i.d) >= addJ(t, -7));
    // rituels de sprint : regroupés dans la bande du sprint (sauf si on demande le détail)
    const sprintDe = d => pl.sprints.find(x => x.debut <= d && d <= x.fin);
    const rituels = new Map();
    if (f.structure && pl.sprints.length && !ui.friseRituels) items = items.filter(i => {
      if (i.k !== "reunion" || !TYPES_REU[i.x.type]?.agile || i.x.annulee) return true;
      const sp = sprintDe(i.x.date); if (!sp) return true;
      (rituels.get(sp.id) || rituels.set(sp.id, []).get(sp.id)).push(i.x); return false;
    });
    if (f.feries && items.length) {
      const ds = items.map(i => i.d).sort(); const J = joursNonOuvres(ds[0], ds[ds.length - 1]);
      J.feries.forEach(x => items.push({ d: x.d, o: 2.5, k: "ferie", x }));
      J.fermetures.forEach(x => items.push({ d: x.debut, o: 0.5, k: "fermeture", x, fin: x.fin }));
    }
    items.push({ d: t, o: 1.5, k: "today" });
    items.sort((a, b) => a.d.localeCompare(b.d) || a.o - b.o);

    let mois = ""; let h = "";
    for (const i of items) {
      const m = i.d.slice(0, 7);
      if (m !== mois) { mois = m; h += `<div class="fr-mois">${fmtMois(m)}</div>`; }
      const passe = (i.fin || i.d) < t ? "passe" : "";
      if (i.k === "today") { h += `<div class="fr-today" id="friseToday"><span>Aujourd'hui · ${fmtCourt(t)}</span></div>`; continue; }
      if (i.k === "ferie") { h += `<div class="fr-row fr-ferie ${passe}"><span class="fr-date">${fmtCourt(i.d)}</span><span class="fr-dot d-vide"></span><div class="fr-body">🎌 ${esc(i.x.nom)} <span class="muted">· férié</span></div><span></span></div>`; continue; }
      if (i.k === "fermeture") { h += `<div class="fr-band fr-ferm ${passe}"><span>🏖️ <b>${esc(i.x.libelle || "Fermeture")}</b></span><span class="muted">${fmtJM(i.x.debut)} → ${fmtJM(i.x.fin)} · fermeture</span></div>`; continue; }
      if (i.k === "phase") { h += `<div class="fr-band fr-phase ${passe}" data-act="pl-open" data-k="phase" data-id="${i.x.id}"><span>▶ <b>${esc(i.x.nom)}</b></span><span class="muted">${fmtJM(i.x.debut)} → ${fmtJM(i.x.fin)}</span>${i.x.finInitiale && (i.x.finInitiale !== i.x.fin || i.x.debutInitial !== i.x.debut) ? `<span class="ini">initialement ${fmtJM(i.x.debutInitial)} → ${fmtJM(i.x.finInitiale)}</span>${pillEcart(ecartPhase(i.x), i.x.finInitiale)}` : ""}<span class="spacer"></span>${lockBtn("phase", i.x)}</div>`; continue; }
      if (i.k === "sprint") {
        const enc = i.x.debut <= t && i.x.fin >= t;
        const RT = (rituels.get(i.x.id) || []).sort((a, b) => a.date.localeCompare(b.date) || (a.heure || "").localeCompare(b.heure || ""));
        h += `<div class="fr-band fr-sprint ${passe} ${enc ? "encours" : ""}" data-act="pl-open" data-k="sprint" data-id="${i.x.id}"><span>🏃 <b>Sprint ${i.x.num}</b></span><span class="muted">${fmtJM(i.x.debut)} → ${fmtJM(i.x.fin)}</span>${i.x.finInitiale && (i.x.finInitiale !== i.x.fin || i.x.debutInitial !== i.x.debut) ? `<span class="ini">initialement ${fmtJM(i.x.debutInitial)} → ${fmtJM(i.x.finInitiale)}</span>${pillEcart(ecart(i.x.finInitiale, i.x.fin), i.x.finInitiale)}` : ""}${enc ? `<span class="pill soft">en cours</span>` : ""}${i.x.objectif ? `<span class="fr-obj">🎯 ${esc(i.x.objectif)}</span>` : ""}<span class="spacer"></span>${lockBtn("sprint", i.x)}${RT.length ? `<span class="fr-rituels">${RT.map(x => `<span class="fr-rit ${x.date < t ? "passe" : ""}" data-act="pl-open" data-k="reunion" data-id="${x.id}" title="${esc(titreReu(x, nums))} · ${fmtCourt(x.date)}${x.heure ? " " + x.heure.replace(":", "h") : ""}">${(TYPES_REU[x.type] || TYPES_REU.libre).emoji} ${fmtJM(x.date)}${ecartReu(x) ? " ⚠️" : ""}</span>`).join("")}</span>` : ""}</div>`;
        continue;
      }
      if (i.k === "jalon") {
        const j = i.x;
        h += `<div class="fr-row ${passe} ${j.atteint ? "fait" : ""}" data-act="pl-open" data-k="jalon" data-id="${j.id}">
          <span class="fr-date">${fmtCourt(j.date)}</span><span class="fr-dot d-jalon ${j.atteint ? "ok" : critMenace(p, j) >= 9 ? "crit" : critMenace(p, j) >= 6 ? "warn" : ""}"></span>
          <div class="fr-body"><b>${j.atteint ? "✔ " : ""}${esc(j.nom)}</b> ${badgeGlissement(j)} ${badgeMenace(p, j)}<div class="muted fr-sub">Jalon${j.dateInitiale && glissement(j) ? ` · initialement le ${fmtJM(j.dateInitiale)}` : ""}</div></div>
          ${estAuto("jalon", j) ? lockBtn("jalon", j) : ""}</div>`;
        continue;
      }
      const r = i.x; const T = TYPES_REU[r.type] || TYPES_REU.libre;
      h += `<div class="fr-row ${passe} ${r.annulee ? "annulee" : ""}" data-act="pl-open" data-k="reunion" data-id="${r.id}">
        <span class="fr-date">${fmtCourt(r.date)}</span><span class="fr-dot ${r.annulee ? "d-vide" : "d-" + T.cat}"></span>
        <div class="fr-body"><b>${T.emoji} ${esc(titreReu(r, nums))}</b>${r.annulee ? ` <span class="pill soft">annulée</span>` : ""}${!r.auto ? ` <span class="pill soft">ajoutée</span>` : ""} ${pillEcart(ecartReu(r), r.dateInitiale)} ${r.annulee ? "" : alerteJour(r.date)}
          <div class="muted fr-sub">${r.heure ? r.heure.replace(":", "h") : ""}${r.type === "copil" && r.motif ? ` · ${esc(r.motif)}` : ""}${ecartReu(r) ? ` · initialement le ${fmtJM(r.dateInitiale)}` : ""}</div></div>
        ${r.auto ? lockBtn("reunion", r) : ""}</div>`;
    }
    const chip = (id, nom) => `<button class="chip ${f[id] ? "on" : ""}" data-act="pl-filtre" data-id="${id}">${nom}</button>`;
    return `
      <div class="row" style="margin-bottom:14px">
        <div class="chips" style="margin:0">${chip("structure", pl.sprints.length ? "Phases & sprints" : "Phases")}${chip("jalons", "◆ Jalons")}${chip("copil", "🏛️ Copils")}${pl.sprints.length ? chip("agile", "🧩 Cérémonies agiles") : ""}${chip("autre", "📌 Autres réunions")}${chip("feries", "🎌 Fériés & fermetures")}${chip("annulees", "Annulées")}${chip("passe", "Tout le passé")}${pl.sprints.length && f.structure ? `<button class="chip ${ui.friseRituels ? "on" : ""}" data-act="pl-rituels">Rituels en détail</button>` : ""}</div>
        <span class="spacer"></span><button class="btn ghost small" data-act="pl-today">⤓ Aujourd'hui</button>
      </div>
      <div class="frise">${h}</div>
      <p class="aide-i muted" style="font-size:.82rem;margin-top:10px">🔓 date calculée automatiquement · 🔒 date verrouillée (déplacée à la main, elle ne bouge plus au recalcul) · clique sur un élément pour le modifier</p>`;
  }

  function reglageType(pl, id) {
    const T = pl.types[id] || {}; const sel = (f, opts, val) => `<select class="inp mini-sel" data-pl="param" data-f="${f}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
    if (id === "cadrage") return `<span class="muted" style="display:block;font-size:.8rem">${T.depuis ? "projet déjà commencé : ajoutez-la avec « ＋ Réunion » si besoin" : "le premier jour du projet, après la réunion de lancement"}</span>`;
    if (id === "entretien") return `<span class="muted type-regle">${sel("entretienNombre", [1, 2, 3, 4, 5, 6, 8, 10].map(n => [n, n]), T.nombre || 3)} entretien(s), un par semaine dès le début · questions types dans l'ordre du jour</span>`;
    if (id === "avancement") return `<span class="muted type-regle">toutes les ${sel("avancementTousLes", [1, 2, 3, 4].map(n => [n, n]), T.tousLes || 2)} semaine(s), le ${sel("avancementJour", [1, 2, 3, 4, 5].map(j => [j, JOURS[j]]), T.jourSemaine ?? 4)}</span>`;
    return "";
  }
  function vueReunions(p, pl) {
    typesComplets(pl);
    const t = today(); const nums = numerosCopil(pl);
    const types = Object.entries(TYPES_REU).filter(([id, T]) => !T.manuel && (!T.agile || pl.sprints.length));
    const regle = pl.types.copil;
    const regleTxt = regle.regle === "sprints" ? `tous les ${regle.tousLes} sprint(s), le lendemain de la revue` : regle.regle === "jalons" ? "à chaque jalon" : `le ${RANGS[regle.rang]} ${JOURS[regle.jourSemaine]} du mois`;
    const nbRit = pl.reunions.filter(r => TYPES_REU[r.type]?.agile && (ui.reuPassees || r.date >= t)).length;
    const liste = pl.reunions.filter(r => (ui.reuPassees || r.date >= t) && (ui.reuRituels || !TYPES_REU[r.type]?.agile)).sort((a, b) => a.date.localeCompare(b.date) || (a.heure || "").localeCompare(b.heure || ""));
    return `
      <div class="two-col">
        <section class="panel">
          <h3>Types de réunions générées</h3>
          <p class="aide-i muted" style="margin-top:0;font-size:.85rem">Décoche un type pour retirer toutes ses réunions automatiques (les réunions 🔒 et celles ajoutées à la main sont gardées).</p>
          ${types.map(([id, T]) => { const n = pl.reunions.filter(r => r.type === id && r.auto && !r.annulee).length; return `
            <label class="type-row"><input type="checkbox" data-pl="type" data-id="${id}" ${pl.types[id].actif ? "checked" : ""}>
              <span>${T.emoji} ${T.nom}${id === "copil" ? `<span class="muted" style="display:block;font-size:.8rem">${regleTxt} · <span class="link" data-act="pl-vue" data-id="parametres">changer</span></span>` : ""}${reglageType(pl, id)}</span>
              <span class="spacer"></span><span class="pill soft">${n}</span></label>`; }).join("")}
        </section>
        <section class="panel">
          <div class="row" style="margin-bottom:8px"><h3 style="margin:0">${ui.reuPassees ? "Toutes les réunions" : "Réunions à venir"}</h3><span class="spacer"></span>
            <label class="row" style="font-size:.85rem;cursor:pointer"><input type="checkbox" data-act="pl-passees" ${ui.reuPassees ? "checked" : ""}> Passées</label>
            ${nbRit ? `<label class="row" style="font-size:.85rem;cursor:pointer"><input type="checkbox" data-act="pl-rituels-reu" ${ui.reuRituels ? "checked" : ""}> Rituels de sprint (${nbRit})</label>` : ""}
            <button class="btn small" data-act="pl-new-reunion">＋ Réunion</button></div>
          ${liste.length ? `<div class="pl-list">${liste.map(r => { const T = TYPES_REU[r.type] || TYPES_REU.libre; return `
            <div class="pl-item ${r.annulee ? "annulee" : ""} ${r.date < t ? "passe" : ""}">
              <span class="date-chip">${fmtCourt(r.date)}</span>
              <div style="flex:1;min-width:0" class="clic" data-act="pl-open" data-k="reunion" data-id="${r.id}"><b>${T.emoji} ${esc(titreReu(r, nums))}</b><div class="muted" style="font-size:.8rem">${r.heure ? r.heure.replace(":", "h") : ""}${r.duree ? ` · ${r.duree} min` : ""}${r.auto ? "" : " · ajoutée à la main"}${r.annulee ? " · annulée" : ""}${ecartReu(r) ? ` · initialement le ${fmtJM(r.dateInitiale)}` : ""}</div></div>
              ${pillEcart(ecartReu(r), r.dateInitiale)}
              ${r.auto ? lockBtn("reunion", r) : ""}
              <button class="btn ghost small" data-act="pl-annuler-reu" data-id="${r.id}">${r.annulee ? "Rétablir" : "Annuler"}</button>
            </div>`; }).join("")}</div>` : `<p class="muted">Aucune réunion.</p>`}
        </section>
      </div>`;
  }

  function vueJalons(p, pl) {
    const optionsAncre = j => j.ancre?.startsWith("phase:") ? `fin de « ${esc(pl.phases.find(x => x.id === j.ancre.slice(6))?.nom || "?")} »` : j.ancre === "fin" ? "fin du projet" : j.ancre === "debut" ? "début du projet" : "date libre";
    return `
      <section class="panel" style="margin-bottom:20px">
        <div class="row" style="margin-bottom:8px"><h3 style="margin:0">◆ Jalons</h3><span class="spacer"></span><button class="btn ghost small" data-act="estim-aide" title="Estimer une durée ou une charge, avec des repères">Aide à l'estimation</button><button class="btn small" data-act="pl-new-jalon">＋ Jalon</button></div>
        ${pl.jalons.length ? `<div class="pl-table">
          <div class="pl-tr pl-th jal"><span title="Atteint">✔</span><span>Jalon</span><span>Date initiale</span><span>Date revue</span><span>Écart</span><span title="Afficher sur la frise">Frise</span><span></span><span></span></div>
          ${[...pl.jalons].sort((a, b) => (a.date || "9").localeCompare(b.date || "9")).map(j => `
          <div class="pl-tr jal ${j.atteint ? "fait" : ""}">
            <input type="checkbox" data-pl="jalon" data-id="${j.id}" data-f="atteint" ${j.atteint ? "checked" : ""} title="Jalon atteint">
            <div><input class="inp" data-pl="jalon" data-id="${j.id}" data-f="nom" value="${esc(j.nom)}"><div class="muted" style="font-size:.75rem;margin-top:2px">Calé sur : ${optionsAncre(j)} ${badgeMenace(p, j)}</div></div>
            <span class="muted" style="font-size:.85rem">${j.dateInitiale ? fmtDate(j.dateInitiale) : "—"}</span>
            <input class="inp" type="date" data-pl="jalon" data-id="${j.id}" data-f="date" value="${esc(j.date)}">
            <span>${badgeGlissement(j) || (j.date ? `<span class="muted" style="font-size:.8rem">à l'heure</span>` : `<span class="muted" style="font-size:.8rem">à dater</span>`)}</span>
            <input type="checkbox" data-pl="jalon" data-id="${j.id}" data-f="frise" ${j.frise ? "checked" : ""} title="Afficher sur la frise">
            ${estAuto("jalon", j) ? lockBtn("jalon", j) : "<span></span>"}
            <button class="x-btn" data-act="pl-jalon-del" data-id="${j.id}" title="Supprimer">✕</button>
          </div>`).join("")}</div>` : `<p class="muted">Aucun jalon.</p>`}
        <p class="aide-i muted" style="font-size:.8rem;margin:8px 0 0">L'écart compare la date revue à la date initiale (référence du ${fmtDate(pl.referenceLe)}). Pour figer une nouvelle référence : onglet Paramètres.</p>
      </section>
      <section class="panel">
        <div class="row" style="margin-bottom:8px"><h3 style="margin:0">▶ Phases</h3>${chipAvReel(pl)}${pl.avReel && avancementReel(p) ? `<span class="muted" style="font-size:.85rem">réel ${Math.round(avancementReel(p).reel * 100)} % · prévu ${Math.round(avancementReel(p).prevu * 100)} % · ${libEcartAv(avancementReel(p))}</span>` : ""}<span class="spacer"></span><button class="btn small ghost" data-act="pl-phase-add">＋ Phase</button></div>
        ${pl.phases.length ? `<div class="pl-table">
          <div class="pl-tr pl-th pha"><span></span><span>Phase</span><span>Début</span><span>Fin</span><span>Écart (fin)</span><span></span><span></span></div>
          ${pl.phases.map((ph, i) => `
          <div class="pl-tr pha">
            <span class="updown"><button data-act="pl-phase-up" data-id="${ph.id}" ${i === 0 ? "disabled" : ""} title="Monter">▲</button><button data-act="pl-phase-down" data-id="${ph.id}" ${i === pl.phases.length - 1 ? "disabled" : ""} title="Descendre">▼</button></span>
            <div><input class="inp" data-pl="phase" data-id="${ph.id}" data-f="nom" value="${esc(ph.nom)}">${pl.avReel ? `<label class="ph-reel">Réalisé <input class="inp" type="number" min="0" max="100" step="5" data-phreel="${ph.id}" value="${+ph.reel || 0}"> % <span class="muted">· prévu ${Math.round(prevuPhase(ph) * 100)} %</span><span class="ph-barre"><i style="width:${Math.min(100, +ph.reel || 0)}%"></i><b style="left:${Math.round(prevuPhase(ph) * 100)}%"></b></span></label>` : ""}${pl.methode === "hybride" ? `<label class="muted" style="font-size:.75rem;display:flex;gap:4px;margin-top:3px"><input type="radio" name="phSprints" data-pl="phase" data-id="${ph.id}" data-f="sprints" ${ph.sprints ? "checked" : ""}> Phase réalisée en sprints</label>` : ""}</div>
            <div><input class="inp" type="date" data-pl="phase" data-id="${ph.id}" data-f="debut" value="${esc(ph.debut)}">${iniTxt(ph.debutInitial, ph.debut)}</div>
            <div><input class="inp" type="date" data-pl="phase" data-id="${ph.id}" data-f="fin" value="${esc(ph.fin)}">${iniTxt(ph.finInitiale, ph.fin)}</div>
            <span>${pillEcart(ecartPhase(ph), ph.finInitiale) || `<span class="muted" style="font-size:.8rem">${Math.round(diffJ(ph.debut, ph.fin) / 7 * 10 + 1.4) / 10} sem.</span>`}</span>
            ${lockBtn("phase", ph)}
            <button class="x-btn" data-act="pl-phase-del" data-id="${ph.id}" title="Supprimer">✕</button>
          </div>`).join("")}</div>` : `<p class="muted">${pl.methode === "agile" ? "En Agile, pas de phases par défaut. Tu peux en ajouter (ex : cadrage, mise en production)." : "Aucune phase."}</p>`}
        <p class="muted" style="font-size:.8rem;margin:8px 0 0">Les phases s'enchaînent : modifier une date verrouille cette phase 🔒 et décale les suivantes non verrouillées.</p>
      </section>`;
  }

  function vueSprints(p, pl) {
    const t = today();
    if (!pl.sprints.length) return `<div class="empty"><span class="big">🏃</span>Aucun sprint dans cette méthode.</div>`;
    return `<section class="panel">
      <div class="pl-table">
        <div class="pl-tr pl-th spr"><span>N°</span><span>Début</span><span>Fin</span><span>Durée</span><span>Objectif du sprint</span><span></span></div>
        ${pl.sprints.map(s => { const enc = s.debut <= t && s.fin >= t; return `
        <div class="pl-tr spr ${s.fin < t ? "passe" : ""} ${enc ? "encours" : ""}">
          <b>S${s.num}${enc ? ` <span class="pill soft">en cours</span>` : ""}</b>
          <div><input class="inp" type="date" data-pl="sprint" data-id="${s.id}" data-f="debut" value="${esc(s.debut)}">${iniTxt(s.debutInitial, s.debut)}</div>
          <div><input class="inp" type="date" data-pl="sprint" data-id="${s.id}" data-f="fin" value="${esc(s.fin)}">${iniTxt(s.finInitiale, s.fin)}${pillEcart(ecart(s.finInitiale, s.fin), s.finInitiale)}</div>
          <select class="inp" data-pl="sprint" data-id="${s.id}" data-f="duree"><option value="">Par défaut (${pl.sprint.duree} sem.)</option>${[1, 2, 3, 4].map(n => `<option value="${n}" ${s.duree === n ? "selected" : ""}>${n} sem.</option>`).join("")}</select>
          <input class="inp" data-pl="sprint" data-id="${s.id}" data-f="objectif" value="${esc(s.objectif)}" placeholder="Objectif…">
          ${lockBtn("sprint", s)}
        </div>`; }).join("")}
      </div>
      <p class="aide-i muted" style="font-size:.8rem;margin:8px 0 0">${p.dateFin || pl.methode === "hybride" ? "" : "Sans date de fin, 6 sprints d'avance sont toujours planifiés ; les suivants s'ajoutent automatiquement. "}Changer la date d'un sprint le verrouille 🔒 ; les sprints suivants non verrouillés s'enchaînent derrière.</p>
    </section>`;
  }

  function vueParametresPlanif(p, pl) {
    const M = METHODES[pl.methode]; const c = pl.types.copil; const aSprints = pl.methode !== "v";
    const sel = (f, opts, val) => `<select class="inp" data-pl="param" data-f="${f}" style="width:auto">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
    return `<div class="two-col">
      <section class="panel">
        <h3>Méthode</h3>
        <div class="row"><span class="pill soft" style="font-size:.95rem">${M.emoji} ${M.nom}</span><span class="spacer"></span><button class="btn ghost small" data-act="pl-changer-methode">Changer de méthode</button></div>
        ${aSprints ? `<h3 style="margin-top:18px">Sprints</h3>
          <div class="param-row"><span>Durée par défaut</span>${sel("duree", [1, 2, 3, 4].map(n => [n, `${n} semaine${n > 1 ? "s" : ""}`]), pl.sprint.duree)}</div>
          <div class="param-row"><span>Jour de début</span>${sel("jour", [1, 2, 3, 4, 5].map(n => [n, JOURS[n]]), pl.sprint.jour)}</div>
          ${!p.dateFin && pl.methode === "agile" ? `<div class="param-row"><span>Sprints planifiés d'avance</span>${sel("avance", [3, 4, 5, 6, 8, 10, 12].map(n => [n, n]), pl.sprint.avance)}</div>` : ""}` : ""}
        <p class="aide-i muted" style="font-size:.8rem">Chaque changement s'applique tout de suite aux dates non verrouillées 🔓. Les dates 🔒 ne bougent pas.</p>
      </section>
      <section class="panel">
        <h3>Règle des copils</h3>
        ${[aSprints ? ["sprints", "Tous les N sprints, le lendemain de la revue"] : null, ["mensuel", "Une fois par mois"], ["jalons", "À chaque jalon"]].filter(Boolean).map(([v, l]) => `
          <label class="type-row"><input type="radio" name="regleCopil" data-pl="param" data-f="regle" value="${v}" ${c.regle === v ? "checked" : ""}><span>${l}</span></label>`).join("")}
        ${c.regle === "sprints" ? `<div class="param-row"><span>Fréquence</span>${sel("tousLes", [1, 2, 3, 4, 5, 6].map(n => [n, n === 1 ? "chaque sprint" : `tous les ${n} sprints`]), c.tousLes)}</div>` : ""}
        ${c.regle === "mensuel" ? `<div class="param-row"><span>Jour</span><span class="row" style="gap:6px">le ${sel("rang", Object.entries(RANGS), c.rang)} ${sel("jourSemaine", [1, 2, 3, 4, 5].map(n => [n, JOURS[n]]), c.jourSemaine)} du mois</span></div>` : ""}
        ${!c.actif ? `<div class="alert" style="margin-top:10px">Les copils sont désactivés dans l'onglet Réunions.</div>` : ""}
      </section>
    </div>
    <section class="panel" style="margin-top:20px">
      <h3>◇ Référence (dates initiales)</h3>
      <p style="margin:0 0 6px">Référence actuelle : <b>planning du ${fmtDate(pl.referenceLe)}</b>.</p>
      <p class="aide-i muted" style="font-size:.88rem;margin:0 0 12px">Les dates initiales servent à mesurer les écarts (« +14 j ») et sont affichées en pointillés sur la frise copil. Après une replanification validée en copil, fige le planning actuel comme nouvelle référence : les écarts repartent de zéro.</p>
      <button class="btn ghost" data-act="pl-rebase">◇ Figer le planning actuel comme référence</button>
    </section>`;
  }

  // ─── Fenêtres de modification
  function ouvrirReunion(id) {
    const p = proj(); const pl = p.planning; const nums = numerosCopil(pl);
    const r = id ? pl.reunions.find(x => x.id === id) : { id: uid(), auto: false, type: "libre", date: today(), heure: "10:00", duree: 60, titre: "", notes: "", annulee: false, verrou: false };
    const nouveau = !id;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">${nouveau ? "＋ Nouvelle réunion" : `${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, nums))}`}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${r.auto ? `<div class="muted" style="font-size:.85rem">Réunion générée automatiquement${r.motif ? ` (${esc(r.motif)})` : ""}. ${r.verrou ? "🔒 Date verrouillée." : "🔓 Date calculée : la modifier la verrouillera."}</div>` : ""}
        <div class="field"><label>Titre</label><input type="text" id="reTitre" value="${esc(r.titre)}" placeholder="${esc(r.auto ? titreReu({ ...r, titre: "" }, nums) : "Ex : Atelier fournisseur, démo client…")}"></div>
        ${!r.auto ? `<div class="field"><label>Type</label><select id="reType">${Object.entries(TYPES_REU).map(([k, T]) => `<option value="${k}" ${k === r.type ? "selected" : ""}>${T.emoji} ${k === "libre" ? "Autre réunion" : T.nom}</option>`).join("")}</select></div>` : ""}
        <div class="three">
          <div class="field"><label>Date</label><input type="date" id="reDate" value="${esc(r.date)}"></div>
          <div class="field"><label>Heure</label><input type="text" id="reHeure" value="${esc(r.heure)}" placeholder="14:00"></div>
          <div class="field"><label>Durée (min)</label><input type="text" id="reDuree" value="${esc(r.duree)}"></div>
        </div>
        ${!nouveau && nonOuvre(r.date) ? `<div class="alert">⚠️ Cette réunion tombe un jour non ouvré : ${raisonNonOuvre(r.date)}.</div>` : ""}
        <div class="field"><label>🗒️ Notes</label><textarea id="reNotes" data-capt="${r.id}" placeholder="Points à aborder, lieu, lien visio…">${esc(r.notes)}</textarea>${zoneCaptures(r)}</div>
        ${!nouveau ? (() => { const odj = ordreDuJour(p, r); return `<div class="field"><label>📋 Ordre du jour proposé</label><div class="odj-box">${odjHtml(odj)}</div>${odj.length ? `<button class="btn ghost small" id="reOdj" style="margin-top:6px">↓ Copier dans les notes</button>` : ""}</div>`; })() : ""}
        <div class="field"><label>👥 Participants</label>${p.interlocuteurs.length ? `<div class="risk-pick">${p.interlocuteurs.map(i => `<label><input type="checkbox" data-rp="${i.id}" ${(r.participants || participantsDefaut(p, r)).includes(i.id) ? "checked" : ""}><span>${esc(personne(i.personneId)?.nom || "?")} <span class="muted">· ${esc(i.role)}</span></span></label>`).join("")}</div>` : `<div class="muted" style="font-size:.88rem">Aucun interlocuteur dans la fiche d'identité.</div>`}</div>
      </div>
      <div class="modal-foot">
        <div class="row">${!nouveau ? (r.auto ? `<button class="btn ghost" id="reAnnul">${r.annulee ? "↩︎ Rétablir la réunion" : "Annuler cette réunion"}</button>` : `<button class="btn danger" id="reDel">🗑️ Supprimer</button>`) : ""}
          ${r.auto && r.verrou ? `<button class="btn ghost" id="reUnlock">🔓 Déverrouiller</button>` : ""}
          ${!nouveau ? `<button class="btn ghost" id="reIcs" title="Télécharger pour Outlook">📅 .ics</button>` : ""}
          ${!nouveau && r.type === "copil" ? `<button class="btn ghost" id="rePrep">🏛️ Préparer ce copil</button>` : ""}
          ${!nouveau && !r.annulee ? `<button class="btn ghost" id="reCR">📝 ${r.date > today() ? "Préparer" : "Compte rendu"}</button>` : ""}</div>
        <div class="row"><button class="btn ghost" data-act="close-modal">Fermer</button><button class="btn" id="reOk">Enregistrer</button></div>
      </div>`);
    $("#reOk").onclick = () => {
      const date = $("#reDate").value; if (!date) { toast("✋ Indique une date"); return; }
      if (r.auto && date !== r.date) r.verrou = true;
      Object.assign(r, { titre: $("#reTitre").value.trim(), date, heure: $("#reHeure").value.trim(), duree: +$("#reDuree").value || "", notes: $("#reNotes").value });
      if (!r.auto) r.type = $("#reType").value;
      if (!r.dateInitiale) r.dateInitiale = date;
      if (p.interlocuteurs.length) {
        const coches = $$("#modal [data-rp]").filter(c => c.checked).map(c => c.dataset.rp);
        const def = participantsDefaut(p, r);
        r.participants = coches.length === def.length && coches.every(x => def.includes(x)) ? undefined : coches;
      }
      if (nouveau) pl.reunions.push(r);
      save(); closeModal(); toast(nouveau ? "✅ Réunion ajoutée" : "✅ Réunion enregistrée");
    };
    $("#reAnnul")?.addEventListener("click", () => { r.annulee = !r.annulee; save(); closeModal(); toast(r.annulee ? "Réunion annulée (elle reste visible, barrée)" : "↩︎ Réunion rétablie"); });
    $("#reDel")?.addEventListener("click", () => { if (!confirm("Supprimer cette réunion ?")) return; pl.reunions = pl.reunions.filter(x => x.id !== r.id); save(); closeModal(); toast("🗑️ Réunion supprimée"); });
    $("#reOdj")?.addEventListener("click", () => { const ta = $("#reNotes"); ta.value = (ta.value ? ta.value + "\n\n" : "") + odjTexte(ordreDuJour(p, r)); ta.focus(); });
    $("#reIcs")?.addEventListener("click", () => telechargerIcs(p, [r], `${nomFichier(p)}-${r.type}-${r.date}`));
    $("#reCR")?.addEventListener("click", () => { closeModal(); allerA("projet", "cr"); ui.crSel = r.id; crDe(p, r); save(); render(); window.scrollTo(0, 0); });
    $("#rePrep")?.addEventListener("click", () => { closeModal(); ui.copilSel = r.id; ui.vueInst = "copil"; allerA("projet", "instances"); });
    $("#reUnlock")?.addEventListener("click", () => { r.verrou = false; save(); closeModal(); toast("🔓 Déverrouillée : elle sera réalignée au prochain « Recalculer »"); });
  }

  function ouvrirJalon(id) {
    const p = proj(); const pl = p.planning;
    const j = id ? pl.jalons.find(x => x.id === id) : { id: uid(), nom: "", ancre: null, date: "", dateInitiale: "", frise: true, atteint: false, verrou: false, notes: "" };
    const nouveau = !id; const g = glissement(j);
    openModal(`
      <div class="modal-head" style="--c:#BA7517"><div class="row"><h2 style="margin:0">◆ ${nouveau ? "Nouveau jalon" : esc(j.nom)}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Nom du jalon *</label><input type="text" id="jaNom" value="${esc(j.nom)}" placeholder="Ex : Go / No go, livraison lot 1…"></div>
        <div class="two">
          <div class="field"><label>Date</label><input type="date" id="jaDate" value="${esc(j.date)}"></div>
          <div class="field"><label>Date de référence</label><div style="padding-top:8px">${j.dateInitiale ? `${fmtDate(j.dateInitiale)} ${g ? `<span class="pill ${g > 0 ? "danger" : "ok"}">${g > 0 ? "+" : ""}${g} j</span>` : ""}` : `<span class="muted">la première date saisie</span>`}</div>
            ${!nouveau && g ? `<button class="btn ghost small" id="jaRebase" style="margin-top:6px">Prendre la date actuelle comme référence</button>` : ""}</div>
        </div>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="jaFrise" ${j.frise ? "checked" : ""}> Afficher sur la frise</label>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="jaAtteint" ${j.atteint ? "checked" : ""}> Jalon atteint</label>
        ${(() => { const rs = p.risques.filter(r => !CLOS.has(r.statut)).sort((a, b) => crit(b) - crit(a)); return `<div class="field"><label>⚠️ Risques qui menacent ce jalon</label>${rs.length ? `<div class="risk-pick">${rs.map(r => `<label><input type="checkbox" data-jr="${r.id}" ${(j.risques || []).includes(r.id) ? "checked" : ""}><span class="crit ${niveau(crit(r))}">${crit(r)}</span><span>R${numero(r)} · ${esc(r.titre) || "Sans titre"}</span></label>`).join("")}</div><div class="aide">Sur les frises, le jalon passe en orange (risque élevé) ou en rouge (risque critique).</div>` : `<div class="muted" style="font-size:.88rem">Aucun risque ouvert dans ce projet.</div>`}</div>`; })()}
        <div class="field"><label>Notes</label><textarea id="jaNotes" data-capt="${j.id}" placeholder="Critères de passage, livrables attendus…">${esc(j.notes)}</textarea>${zoneCaptures(j)}</div>
        ${j.ancre ? `<div class="muted" style="font-size:.85rem">${j.verrou ? "🔒 Date verrouillée." : "🔓 Date calée automatiquement : la modifier la verrouillera."}</div>` : ""}
      </div>
      <div class="modal-foot">
        <div class="row">${!nouveau ? `<button class="btn danger" id="jaDel">🗑️ Supprimer</button>` : ""}${j.ancre && j.verrou ? `<button class="btn ghost" id="jaUnlock">🔓 Déverrouiller</button>` : ""}</div>
        <div class="row"><button class="btn ghost" data-act="close-modal">Fermer</button><button class="btn" id="jaOk">Enregistrer</button></div>
      </div>`);
    $("#jaOk").onclick = () => {
      const nom = $("#jaNom").value.trim(); if (!nom) { $("#jaNom").focus(); toast("✋ Donne un nom au jalon"); return; }
      const date = $("#jaDate").value;
      if (j.ancre && date !== j.date) j.verrou = true;
      Object.assign(j, { nom, date, frise: $("#jaFrise").checked, atteint: $("#jaAtteint").checked, notes: $("#jaNotes").value, risques: $$("#modal [data-jr]").filter(c => c.checked).map(c => c.dataset.jr) });
      if (date && !j.dateInitiale) j.dateInitiale = date;
      if (nouveau) pl.jalons.push(j);
      genererPlanning(p, pl); save(); closeModal(); toast(nouveau ? "◆ Jalon ajouté" : "✅ Jalon enregistré");
    };
    $("#jaRebase")?.addEventListener("click", () => { j.dateInitiale = j.date; save(); closeModal(); toast("Nouvelle date de référence enregistrée"); });
    $("#jaDel")?.addEventListener("click", () => { if (!confirm(`Supprimer le jalon « ${j.nom} » ?`)) return; pl.jalons = pl.jalons.filter(x => x.id !== j.id); genererPlanning(p, pl); save(); closeModal(); toast("🗑️ Jalon supprimé"); });
    $("#jaUnlock")?.addEventListener("click", () => { j.verrou = false; save(); closeModal(); toast("🔓 Déverrouillé : il sera réaligné au prochain « Recalculer »"); });
    if (nouveau) setTimeout(() => $("#jaNom")?.focus(), 30);
  }

  function ouvrirRecalcul() {
    const p = proj(); const pl = p.planning;
    const c = structuredClone(pl); genererPlanning(p, c);
    const L = diffPlanning(pl, c);
    const nbLock = [...pl.phases, ...pl.sprints, ...pl.jalons, ...pl.reunions].filter(x => x.verrou).length;
    const ligne = x => `<div class="diff-row"><span>${esc(x.nom)}</span><span class="spacer"></span>${x.ajout ? `<span class="pill ok">ajout · ${fmtJM(x.ajout)}</span>` : x.suppr ? `<span class="pill danger">retrait · ${fmtJM(x.suppr)}</span>` : `<span class="muted">${fmtJM(x.de) || "—"}</span> → <b>${fmtJM(x.a) || "—"}</b>`}</div>`;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">↻ Recalculer le planning</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${L.length ? `<p style="margin:0"><b>${L.length} changement(s)</b> si tu valides :</p><div class="diff-list">${L.map(ligne).join("")}</div>`
          : `<p style="margin:0">✅ Tout est déjà aligné : aucune date ne changerait.</p>`}
        <p class="muted" style="font-size:.85rem;margin:0">🔒 ${nbLock} date(s) verrouillée(s) ne bougeront pas. Pour qu'une date soit recalculée, déverrouille-la d'abord (clic sur 🔒).</p>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">${L.length ? "Annuler" : "Fermer"}</button>${L.length ? `<button class="btn" id="rcOk">Appliquer</button>` : ""}</div></div>`);
    $("#rcOk")?.addEventListener("click", () => { p.planning = c; save(); closeModal(); toast(`↻ ${L.length} date(s) mises à jour`); });
  }

  // ─── Événements de la planification
  const trouver = (pl, k, id) => ({ reunion: pl.reunions, jalon: pl.jalons, sprint: pl.sprints, phase: pl.phases }[k] || []).find(x => x.id === id);
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("pl-")) return;
    const { act, id, k } = el.dataset; const p = proj(); const pl = p?.planning;
    switch (act) {
      case "pl-methode": ui.choixMethode = id; render(); break;
      case "pl-generer":
        if (!p.dateDebut) { toast("✋ Renseigne d'abord la date de début du projet"); return; }
        if (pl?.methode && !confirm("Recréer le planning avec cette méthode ? Les phases, sprints, jalons et réunions automatiques seront recréés.")) return;
        initPlanning(p, ui.choixMethode, ui.choixDuree); ui.choixOuvert = false; ui.vuePlanif = "frise"; ui.allerAujourdhui = true;
        save(); render(); toast("🗓️ Planning généré : tout reste modifiable"); break;
      case "pl-changer-methode": ui.choixOuvert = true; ui.choixMethode = pl.methode; ui.choixDuree = pl.sprint.duree; render(); break;
      case "pl-annuler-choix": ui.choixOuvert = false; render(); break;
      case "pl-vue": ui.vuePlanif = id; if (id === "frise") ui.allerAujourdhui = true; render(); window.scrollTo(0, 0); break;
      case "pl-filtre": ui.friseFiltres[id] = !ui.friseFiltres[id]; render(); break;
      case "pl-rituels": ui.friseRituels = !ui.friseRituels; render(); break;
      case "pl-rituels-reu": ui.reuRituels = el.checked; render(); break;
      case "pl-today": $("#friseToday")?.scrollIntoView({ behavior: "smooth", block: "center" }); break;
      case "pl-open":
        if (k === "reunion") ouvrirReunion(id);
        else if (k === "jalon") ouvrirJalon(id);
        else { ui.vuePlanif = k === "sprint" ? "sprints" : "jalons"; render(); window.scrollTo(0, 0); }
        break;
      case "pl-lock": {
        e.stopPropagation();
        const x = trouver(pl, k, id); if (!x) return;
        x.verrou = !x.verrou; save(); render();
        toast(x.verrou ? "🔒 Date verrouillée : elle ne bougera plus au recalcul" : "🔓 Déverrouillée : elle sera réalignée au prochain « Recalculer »");
        break;
      }
      case "pl-recalc": ouvrirRecalcul(); break;
      case "pl-rebase":
        if (!confirm("Figer le planning actuel comme nouvelle référence ? Les dates initiales actuelles seront remplacées par les dates revues, et les écarts repartiront de zéro.")) return;
        pl.jalons.forEach(j => { j.dateInitiale = j.date; });
        pl.phases.forEach(ph => { ph.debutInitial = ph.debut; ph.finInitiale = ph.fin; });
        pl.sprints.forEach(sp => { sp.debutInitial = sp.debut; sp.finInitiale = sp.fin; });
        pl.reunions.forEach(r => { r.dateInitiale = r.date; });
        pl.referenceLe = today(); save(); render(); toast("◇ Nouvelle référence enregistrée"); break;
      case "pl-new-reunion": ouvrirReunion(null); break;
      case "pl-new-jalon": ouvrirJalon(null); break;
      case "pl-passees": ui.reuPassees = el.checked; render(); break;
      case "pl-annuler-reu": { const r = trouver(pl, "reunion", id); r.annulee = !r.annulee; save(); render(); toast(r.annulee ? "Réunion annulée (elle reste visible, barrée)" : "↩︎ Réunion rétablie"); break; }
      case "pl-jalon-del": { const j = trouver(pl, "jalon", id); if (!confirm(`Supprimer le jalon « ${j.nom} » ?`)) return; pl.jalons = pl.jalons.filter(x => x.id !== id); appliquer(p, "🗑️ Jalon supprimé"); break; }
      case "pl-phase-add": pl.phases.push({ id: uid(), nom: "Nouvelle phase", jours: 28, sprints: false, verrou: false }); appliquer(p, "▶ Phase ajoutée à la fin"); break;
      case "pl-phase-del": {
        const ph = trouver(pl, "phase", id);
        if (!confirm(`Supprimer la phase « ${ph.nom} » ?${ph.sprints ? " Ses sprints seront aussi retirés." : ""}`)) return;
        pl.phases = pl.phases.filter(x => x.id !== id);
        pl.jalons.forEach(j => { if (j.ancre === "phase:" + id) j.ancre = null; });
        appliquer(p, "🗑️ Phase supprimée"); break;
      }
      case "pl-phase-up": case "pl-phase-down": {
        const i = pl.phases.findIndex(x => x.id === id); const j = act === "pl-phase-up" ? i - 1 : i + 1;
        if (j < 0 || j >= pl.phases.length) return;
        [pl.phases[i], pl.phases[j]] = [pl.phases[j], pl.phases[i]]; appliquer(p); break;
      }
    }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "plDureeChoix") { ui.choixDuree = +e.target.value; return; }
    const d = e.target.dataset || {}; if (!d.pl) return;
    const p = proj(); const pl = p?.planning; if (!pl) return;
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    if (d.pl === "type") { const ty = typesComplets(pl)[d.id]; ty.actif = v; if (v && ["cadrage", "entretien", "avancement"].includes(d.id) && p.dateDebut && p.dateDebut < today()) ty.depuis = today(); appliquer(p, v ? "Réunions ajoutées au planning" : "Réunions automatiques de ce type retirées"); return; }
    if (d.pl === "param") {
      if (d.f === "regle") pl.types.copil.regle = v;
      else if (["tousLes", "rang", "jourSemaine"].includes(d.f)) pl.types.copil[d.f] = +v;
      else if (d.f === "entretienNombre") typesComplets(pl).entretien.nombre = +v;
      else if (d.f === "avancementTousLes") typesComplets(pl).avancement.tousLes = +v;
      else if (d.f === "avancementJour") typesComplets(pl).avancement.jourSemaine = +v;
      else pl.sprint[d.f] = +v;
      appliquer(p, "Planning mis à jour · les dates 🔒 n'ont pas bougé"); return;
    }
    const x = trouver(pl, d.pl, d.id); if (!x) return;
    if (d.pl === "phase") {
      if (d.f === "sprints") { pl.phases.forEach(ph => ph.sprints = ph.id === x.id); appliquer(p, "Les sprints se feront dans cette phase"); return; }
      if (d.f === "debut" && v) { x.debut = v; x.fin = addJ(v, Math.max(1, x.jours) - 1); }
      else if (d.f === "fin" && v) { if (v < x.debut) { toast("✋ La fin doit être après le début"); render(); return; } x.fin = v; x.jours = diffJ(x.debut, v) + 1; }
      else return;
      x.verrou = true; appliquer(p, "🔒 Phase verrouillée · les phases suivantes ont été décalées");
    } else if (d.pl === "sprint") {
      if (d.f === "duree") { x.duree = v ? +v : null; if (x.verrou) x.fin = finSprint(x.debut, x.duree || pl.sprint.duree); appliquer(p, "Durée du sprint mise à jour"); return; }
      if (d.f === "debut" && v) { x.debut = v; x.fin = finSprint(v, x.duree || pl.sprint.duree); }
      else if (d.f === "fin" && v) { if (v < x.debut) { toast("✋ La fin doit être après le début"); render(); return; } x.fin = v; }
      else return;
      x.verrou = true; appliquer(p, "🔒 Sprint verrouillé · les sprints suivants s'enchaînent derrière");
    } else if (d.pl === "jalon") {
      if (d.f === "date") { x.date = v; if (v && !x.dateInitiale) x.dateInitiale = v; if (x.ancre) x.verrou = true; appliquer(p, x.ancre ? "🔒 Jalon verrouillé" : "Jalon mis à jour"); }
      else if (d.f === "frise" || d.f === "atteint") { x[d.f] = v; save(); render(); }
    }
  });
  document.addEventListener("input", e => {
    const d = e.target.dataset || {}; if (!d.pl || !["nom", "objectif"].includes(d.f)) return;
    const pl = proj()?.planning; const x = pl && trouver(pl, d.pl, d.id); if (!x) return;
    x[d.f] = e.target.value; save();
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Étape 3 : frises horizontales (copil, portefeuille)
  // ═══════════════════════════════════════════════════════════════
  Object.assign(ui, { hPeriode: "projet", hOpts: { sprints: true, risques: true, autres: false, initial: true }, pfVue: "cartes", pfPeriode: "tout" });
  VUES_PLANIF.splice(1, 0, { id: "hfrise", nom: "Frise copil", emoji: "🖼️" });

  const tronque = (s, n) => (s = String(s || ""), s = window.I18N?.language === "en" ? window.I18N.translateText(s) : s).length > n ? s.slice(0, Math.max(1, n - 1)) + "…" : s;
  // ─── Graphiques ajustés à leur carte : dessinés d'abord à une largeur estimée, puis redessinés à la largeur réelle de leur carte
  // (après chaque affichage et quand la fenêtre change de taille), pour ne jamais déborder ni laisser de vide
  let GRAPHES = {}, nGraphe = 0;
  function graphe(dessin, W) { const id = "g" + (++nGraphe); GRAPHES[id] = dessin; return `<div class="hf-wrap g-fit" data-graphe="${id}" data-w="${Math.round(W)}">${dessin(Math.round(W))}</div>`; }
  function ajusterGraphes() {
    document.querySelectorAll("[data-graphe]").forEach(el => {
      const dessin = GRAPHES[el.dataset.graphe]; if (!dessin || !el.getClientRects().length) return;
      const w = Math.floor(el.clientWidth); if (w < 160 || Math.abs(w - +el.dataset.w) < 4) return;
      el.dataset.w = w; try { el.innerHTML = dessin(w); if (estEss()) esSansEmojis(el); } catch (e) { console.warn(e); }
    });
  }
  document.addEventListener("toggle", e => { if (e.target.open && e.target.querySelector?.("[data-graphe]")) ajusterGraphes(); }, true);
  let minuteurGraphes = null;
  window.addEventListener("resize", () => { clearTimeout(minuteurGraphes); minuteurGraphes = setTimeout(ajusterGraphes, 150); });
  const largeurDispo = () => Math.max(680, Math.min(1400, ($("#main")?.clientWidth || 1000) - (document.body.classList.contains("capture") ? 70 : 60)));
  const echelle = (debut, fin, x0, x1) => { const tot = Math.max(1, diffJ(debut, fin)); return d => x0 + Math.max(0, Math.min(1, diffJ(debut, d) / tot)) * (x1 - x0); };
  const nomMoisCourt = m => new Date(m + "-01T00:00").toLocaleDateString(localeTag(), { month: "short" }).replace(".", "");

  // Axe des mois : graduations sur toute la hauteur + libellés en haut
  function axeMois(debut, fin, x, H, x0, x1) {
    const nbMois = diffJ(debut, fin) / 30.4; const pas = nbMois > 36 ? 3 : nbMois > 18 ? 2 : 1;
    let out = ""; let i = 0;
    for (let m = debut.slice(0, 7); m <= fin.slice(0, 7); m = moisSuivant(m), i++) {
      const d = m + "-01"; const xx = d < debut ? x0 : x(d);
      if (d >= debut) out += `<line x1="${xx}" y1="4" x2="${xx}" y2="${H}" class="hf-grid"/>`;
      if (i % pas === 0 && xx < x1 - 24) out += `<text x="${xx + 5}" y="17" class="hf-mois">${nomMoisCourt(m)}${m.endsWith("-01") || i === 0 ? " " + m.slice(0, 4) : ""}</text>`;
    }
    return out;
  }
  // Libellés qui ne se chevauchent pas : jusqu'à 3 niveaux
  function placeur(nb = 3) {
    const fins = Array(nb).fill(-1e9);
    return (cx, w) => { let lv = fins.findIndex(f => cx - w / 2 > f + 6); if (lv < 0) lv = fins.indexOf(Math.min(...fins)); fins[lv] = cx + w / 2; return lv; };
  }

  // légende courte de la frise horizontale (diapos, flash report)
  const legendeFrise = initial => `<div class="cp-legend fl-legende"><span><i style="background:#5b6b80;border-radius:2px;transform:rotate(45deg)"></i>Jalon</span><span><i style="background:#2e7d5b;border-radius:2px;transform:rotate(45deg)"></i>atteint</span><span><i style="background:#d9822b;border-radius:2px;transform:rotate(45deg)"></i>menacé par un risque</span>${initial ? `<span><i style="background:#fff;border:1.5px dashed #8a94a6;border-radius:2px;transform:rotate(45deg)"></i>date initiale → date revue</span><span><b style="color:#b13f38">+N j</b> écart</span>` : ""}<span><i style="background:var(--primary)"></i>Copil</span><span><i style="background:#d0574f;border-radius:0;width:2px;height:12px"></i>aujourd'hui</span></div>`;
  function friseHorizontale(p, W, o) {
    const pl = p.planning; const t = today(); const nums = numerosCopil(pl);
    let debut = p.dateDebut || t, fin = horizon(p, pl);
    if (o.periode === "aujourdhui") { debut = addJ(t, -45); fin = addJ(t, 180); }
    if (fin <= debut) fin = addJ(debut, 60);
    const L = 92, R = W - 14; const x = echelle(debut, fin, L, R);
    const dans = (a, b = a) => b >= debut && a <= fin;
    const clampX = (cx, w) => Math.min(R - w / 2, Math.max(L + w / 2, cx));
    let y = 26; let svg = ""; const lanes = [];
    const lane = (nom, h) => { lanes.push({ nom, y, h }); const y0 = y; y += h; return y0; };

    const fleche = (xi, xc, yy) => Math.abs(xc - xi) > 14 ? `<line x1="${xi + (xc > xi ? 9 : -9)}" y1="${yy}" x2="${xc + (xc > xi ? -11 : 11)}" y2="${yy}" class="hf-arrow" marker-end="url(#hfFleche)"/>` : "";
    if (pl.phases.length) {
      const bouge = ph => o.initial && ph.finInitiale && (ph.finInitiale !== ph.fin || ph.debutInitial !== ph.debut);
      const y0 = lane("Phases", pl.phases.some(bouge) ? 46 : 36);
      pl.phases.filter(ph => dans(ph.debut, ph.fin) || (bouge(ph) && dans(ph.debutInitial, ph.finInitiale))).forEach(ph => {
        const a = x(ph.debut), b = x(addJ(ph.fin, 1)); const enc = ph.debut <= t && ph.fin >= t;
        if (bouge(ph)) { const ia = x(ph.debutInitial), ib = x(addJ(ph.finInitiale, 1)); svg += `<rect x="${ia + 1}" y="${y0 + 34}" width="${Math.max(2, ib - ia - 2)}" height="6" rx="3" class="hf-init"><title>${esc(ph.nom)} · initialement ${fmtJM(ph.debutInitial)} → ${fmtJM(ph.finInitiale)}</title></rect>`; }
        const rl = o.reel ? Math.max(0, Math.min(100, +ph.reel || 0)) : null;
        svg += `<g><title>${esc(ph.nom)} · ${fmtJM(ph.debut)} → ${fmtJM(ph.fin)}${bouge(ph) ? ` (initialement ${fmtJM(ph.debutInitial)} → ${fmtJM(ph.finInitiale)})` : ""}${rl != null ? ` · réalisé ${rl} % (prévu ${Math.round(prevuPhase(ph) * 100)} %)` : ""}</title><rect x="${a + 1}" y="${y0 + 6}" width="${Math.max(2, b - a - 2)}" height="24" rx="5" class="hf-phase ${enc ? "enc" : ""}"/>
          ${rl ? `<rect x="${a + 1}" y="${y0 + 26}" width="${Math.max(2, (b - a - 2) * rl / 100)}" height="4" rx="2" class="hf-reel ${rl / 100 < prevuPhase(ph) - .05 ? "retard" : ""}"/>` : ""}
          ${rl != null && b - a > 70 ? `<text x="${b - 6}" y="${y0 + 22}" text-anchor="end" class="hf-t s ${enc ? "inv" : ""}">${rl} %</text>` : ""}
          ${b - a > 34 ? `<text x="${a + 8}" y="${y0 + 22}" class="hf-t ${enc ? "inv" : ""}">${esc(tronque(ph.nom, Math.floor((b - a - 14) / 6.6)))}</text>` : ""}</g>`;
      });
    }
    if (o.sprints && pl.sprints.length) {
      const bougeS = s => o.initial && s.finInitiale && (s.finInitiale !== s.fin || s.debutInitial !== s.debut);
      const y0 = lane("Sprints", pl.sprints.some(bougeS) ? 36 : 28);
      pl.sprints.filter(s => dans(s.debut, s.fin)).forEach(s => {
        const a = x(s.debut), b = x(addJ(s.fin, 3)); const enc = s.debut <= t && s.fin >= t;
        if (bougeS(s)) { const ia = x(s.debutInitial), ib = x(addJ(s.finInitiale, 3)); svg += `<rect x="${ia + 1}" y="${y0 + 27}" width="${Math.max(2, ib - ia - 2)}" height="5" rx="2.5" class="hf-init"><title>Sprint ${s.num} · initialement ${fmtJM(s.debutInitial)} → ${fmtJM(s.finInitiale)}</title></rect>`; }
        svg += `<g><title>Sprint ${s.num} · ${fmtJM(s.debut)} → ${fmtJM(s.fin)}${s.objectif ? " · " + esc(s.objectif) : ""}</title><rect x="${a + 1}" y="${y0 + 5}" width="${Math.max(2, b - a - 2)}" height="18" rx="4" class="hf-sprint ${s.num % 2 ? "" : "alt"} ${enc ? "enc" : ""}"/>
          ${b - a > 24 ? `<text x="${(a + b) / 2}" y="${y0 + 18}" text-anchor="middle" class="hf-t s ${enc ? "inv" : ""}">S${s.num}</text>` : ""}</g>`;
      });
    }
    const jal = pl.jalons.filter(j => j.frise && j.date && dans(j.date)).sort((a, b) => a.date.localeCompare(b.date));
    if (jal.length) {
      const place = placeur(4);
      const pos = jal.map(j => {
        const cx = x(j.date); const g = glissement(j); const lab = tronque(j.nom, 28);
        const w = (lab.length + (g ? 5 : 0)) * 7.1 + 10; const tx = clampX(cx, w);
        return { j, cx, g, lab, tx, lv: place(tx, w) };
      });
      const nbNiv = Math.max(...pos.map(o => o.lv)) + 1;
      const y0 = lane("Jalons", 30 + nbNiv * 15); const base = y0 + 14 + nbNiv * 15;
      svg += `<line x1="${L}" y1="${base}" x2="${R}" y2="${base}" class="hf-axe"/>`;
      pos.forEach(({ j, cx, g, lab, tx, lv }) => {
        const ly = base - 15 - lv * 15;
        const m = critMenace(p, j); const cls = j.atteint ? "ok" : m >= 9 ? "crit" : m >= 6 ? "warn" : "";
        if (o.initial && g && dans(j.dateInitiale)) { const xi = x(j.dateInitiale); svg += `<g><title>${esc(j.nom)} · date initiale ${fmtDate(j.dateInitiale)}</title><path d="M${xi} ${base - 7} l7 7 -7 7 -7 -7z" class="hf-ghost"/></g>${fleche(xi, cx, base)}`; }
        svg += `<g class="hf-click" data-act="pl-open" data-k="jalon" data-id="${j.id}"><title>${esc(j.nom)} · ${fmtDate(j.date)}${g ? ` · initialement le ${fmtDate(j.dateInitiale)} (${g > 0 ? "+" : ""}${g} j)` : ""}${risquesJalon(p, j).length ? " · menacé par " + risquesJalon(p, j).map(r => "R" + (p.risques.indexOf(r) + 1)).join(", ") : ""}</title>
          <line x1="${cx}" y1="${ly + 4}" x2="${cx}" y2="${base - 8}" class="hf-lead"/>
          <path d="M${cx} ${base - 8} l8 8 -8 8 -8 -8z" class="hf-jalon ${cls}"/>${j.atteint ? `<text x="${cx}" y="${base + 4}" text-anchor="middle" class="hf-check">✓</text>` : ""}
          <text x="${tx}" y="${ly}" text-anchor="middle" class="hf-t b">${esc(lab)}${g ? `<tspan class="${g > 0 ? "hf-late" : "hf-early"}"> ${g > 0 ? "+" : ""}${g}j</tspan>` : ""}</text></g>`;
      });
      if (o.risques) {
        const menaces = jal.filter(j => risquesJalon(p, j).length && !j.atteint);
        if (menaces.length) {
          const max = Math.min(3, Math.max(...menaces.map(j => risquesJalon(p, j).length)));
          const y1 = lane("Risques", 10 + max * 20 + (menaces.some(j => risquesJalon(p, j).length > 3) ? 14 : 0));
          menaces.forEach(j => {
            const cx = x(j.date); const rs = risquesJalon(p, j).sort((a, b) => crit(b) - crit(a));
            rs.slice(0, 3).forEach((r, i) => {
              const n = niveau(crit(r)); const lab = `R${p.risques.indexOf(r) + 1}`;
              svg += `<g class="hf-click" data-act="open" data-id="${r.id}"><title>${lab} · ${esc(r.titre)} (criticité ${crit(r)})</title><rect x="${cx - 17}" y="${y1 + 5 + i * 20}" width="34" height="17" rx="8" class="hf-risk ${n}"/><text x="${cx}" y="${y1 + 17 + i * 20}" text-anchor="middle" class="hf-t r">${lab}</text></g>`;
            });
            if (rs.length > 3) svg += `<text x="${cx}" y="${y1 + 18 + 3 * 20}" text-anchor="middle" class="hf-t s">+${rs.length - 3}</text>`;
          });
        }
      }
    }
    const cop = pl.reunions.filter(r => r.type === "copil" && !r.annulee && dans(r.date)).sort((a, b) => a.date.localeCompare(b.date));
    if (cop.length) {
      const y0 = lane("Copils", 52); const cy = y0 + 16; const place = placeur(2);
      svg += `<line x1="${L}" y1="${cy}" x2="${R}" y2="${cy}" class="hf-axe"/>`;
      cop.forEach(r => {
        const cx = x(r.date); const lab = `n°${nums.get(r.id) || ""}`; const lv = place(cx, lab.length * 7 + 4); const g = ecartReu(r);
        if (o.initial && g && dans(r.dateInitiale)) { const xi = x(r.dateInitiale); svg += `<g><title>${esc(titreReu(r, nums))} · date initiale ${fmtDate(r.dateInitiale)}</title><circle cx="${xi}" cy="${cy}" r="6" class="hf-ghost"/></g>${fleche(xi, cx, cy)}`; }
        svg += `<g class="hf-click" data-act="pl-open" data-k="reunion" data-id="${r.id}"><title>${esc(titreReu(r, nums))} · ${fmtDate(r.date)}${g ? ` · initialement le ${fmtDate(r.dateInitiale)} (${g > 0 ? "+" : ""}${g} j)` : ""}${r.motif ? " · " + esc(r.motif) : ""}</title>
          <circle cx="${cx}" cy="${cy}" r="7" class="hf-copil ${r.date < t ? "passe" : ""}"/>
          <text x="${cx}" y="${cy + 22 + lv * 12}" text-anchor="middle" class="hf-t s">${lab}</text></g>`;
      });
    }
    if (o.autres) {
      const au = pl.reunions.filter(r => !r.annulee && (TYPES_REU[r.type] || TYPES_REU.libre).cat === "autre" && dans(r.date)).sort((a, b) => a.date.localeCompare(b.date));
      if (au.length) {
        const y0 = lane("Réunions", 52); const cy = y0 + 16; const place = placeur(2);
        au.forEach(r => {
          const cx = x(r.date); const lab = tronque(titreReu(r, nums), 22); const w = lab.length * 6 + 6; const tx = clampX(cx, w); const lv = place(tx, w);
          svg += `<g class="hf-click" data-act="pl-open" data-k="reunion" data-id="${r.id}"><title>${esc(titreReu(r, nums))} · ${fmtDate(r.date)}</title><circle cx="${cx}" cy="${cy}" r="5" class="hf-autre"/><text x="${tx}" y="${cy + 20 + lv * 12}" text-anchor="middle" class="hf-t s">${esc(lab)}</text></g>`;
        });
      }
    }
    const H = y + 8;
    let fond = axeMois(debut, fin, x, H - 4, L, R);
    const JNO = joursNonOuvres(debut, fin);
    JNO.fermetures.forEach(f => { const a = x(f.debut < debut ? debut : f.debut), b = x(addJ(f.fin > fin ? fin : f.fin, 1)); fond += `<rect x="${a}" y="22" width="${Math.max(2, b - a)}" height="${H - 26}" class="hf-ferm"><title>🏖️ ${esc(f.libelle || "Fermeture")} · ${fmtJM(f.debut)} → ${fmtJM(f.fin)}</title></rect>`; });
    JNO.feries.forEach(j => { fond += `<line x1="${x(j.d)}" y1="22" x2="${x(j.d)}" y2="${H - 4}" class="hf-ferie"><title>🎌 ${esc(j.nom)} · ${fmtDate(j.d)}</title></line>`; });
    lanes.forEach((l, i) => { fond += `${i % 2 ? `<rect x="0" y="${l.y}" width="${R}" height="${l.h}" class="hf-band"/>` : ""}<text x="8" y="${l.y + l.h / 2 + 4}" class="hf-lane">${l.nom}</text>`; });
    let devant = "";
    if (t >= debut && t <= fin) { const xt = x(t); devant = `<line x1="${xt}" y1="22" x2="${xt}" y2="${H - 4}" class="hf-today"/><rect x="${clampX(xt, 84) - 42}" y="2" width="84" height="18" rx="9" class="hf-today-bg"/><text x="${clampX(xt, 84)}" y="15" text-anchor="middle" class="hf-today-t">Aujourd'hui</text>`; }
    // ordre de dessin : fond, aujourd'hui, contenu (les libellés restent lisibles)
    return `<svg class="hfrise" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Frise horizontale du projet"><defs><marker id="hfFleche" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8z" class="hf-arrow-head"/></marker></defs>${fond}${devant}${svg}</svg>`;
  }

  // Avancement réel (% saisi par phase) comparé à l'avancement prévu (part du temps écoulé dans chaque phase)
  const prevuPhase = (ph, t = today()) => ph.debut && ph.fin ? Math.max(0, Math.min(1, (diffJ(ph.debut, t) + 1) / (diffJ(ph.debut, ph.fin) + 1))) : 0;
  function avancementReel(p) {
    const pl = p.planning; if (!pl?.avReel) return null;
    const P = (pl.phases || []).filter(ph => ph.debut && ph.fin);
    if (P.length) {
      const poids = ph => diffJ(ph.debut, ph.fin) + 1; const tot = P.reduce((n, ph) => n + poids(ph), 0);
      return { source: "phases", reel: P.reduce((n, ph) => n + poids(ph) * (+ph.reel || 0) / 100, 0) / tot, prevu: P.reduce((n, ph) => n + poids(ph) * prevuPhase(ph), 0) / tot };
    }
    const A = analyseBacklog(p); const av = avancementTemps(p);
    return A && av ? { source: "backlog", reel: A.pct, prevu: av.pct } : null;
  }
  const libEcartAv = R => { const e = Math.round((R.reel - R.prevu) * 100); return Math.abs(e) < 3 ? `<span class="txt-ok">dans les temps</span>` : e < 0 ? `<span class="txt-danger">${e} pts de retard</span>` : `<span class="txt-ok">+${e} pts d'avance</span>`; };
  const chipAvReel = pl => `<button class="chip ${pl.avReel ? "on" : ""}" data-act="pl-avreel" title="Saisir le % réalisé de chaque phase et le comparer au prévu">📊 Avancement réel</button>`;
  document.addEventListener("change", e => {
    const id = e.target.dataset?.phreel; if (!id) return; const pl = proj()?.planning; const ph = pl?.phases.find(x => x.id === id); if (!ph) return;
    ph.reel = Math.max(0, Math.min(100, Math.round(+e.target.value || 0))); ph.reelLe = today(); save(); render();
  });
  function vueFriseCopil(p, pl) {
    const t = today(); const av = avancementTemps(p); const spr = sprintEnCours(pl); const o = { periode: ui.hPeriode, ...ui.hOpts, reel: !!pl.avReel }; const AR = avancementReel(p);
    const prochain = pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
    const glisses = pl.jalons.filter(j => !j.atteint && glissement(j) > 0);
    const copSuiv = prochainsPlanning(p).find(x => x.type === "copil");
    const chip = (on, act, id, nom) => `<button class="chip ${on ? "on" : ""}" data-act="${act}" data-id="${id}">${nom}</button>`;
    return `
      <div class="row cp-tools" style="margin-bottom:14px">
        <div class="seg2" style="width:auto"><button class="${ui.hPeriode === "projet" ? "on" : ""}" data-act="pl-hperiode" data-id="projet">Tout le projet</button><button class="${ui.hPeriode === "aujourdhui" ? "on" : ""}" data-act="pl-hperiode" data-id="aujourdhui">Autour d'aujourd'hui</button></div>
        <div class="chips" style="margin:0">${chipAvReel(pl)}${pl.sprints.length ? chip(ui.hOpts.sprints, "pl-hopt", "sprints", "Sprints") : ""}${chip(ui.hOpts.risques, "pl-hopt", "risques", "⚠ Risques sur les jalons")}${chip(ui.hOpts.autres, "pl-hopt", "autres", "📌 Autres réunions")}${chip(ui.hOpts.initial, "pl-hopt", "initial", "◇ Dates initiales")}</div>
        <span class="spacer"></span><button class="btn" data-act="capture">⛶ Mode capture</button>
      </div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      <div class="copil hslide">
        <div class="cp-head">
          <div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
          <div style="flex:1"><div class="cp-proj">${esc(p.nom)} — Planning</div>
            <div class="muted">Situation au ${fmtDate(t)} · ${METHODES[pl.methode].emoji} ${METHODES[pl.methode].nom} · ${p.dateDebut ? fmtDate(p.dateDebut) : "?"} → ${p.dateFin ? fmtDate(p.dateFin) : "fin non fixée"} · référence du ${fmtDate(pl.referenceLe)}</div></div>
        </div>
        <div class="hf-tiles">
          <div><span>⏳ Temps écoulé</span><b>${av ? Math.round(av.pct * 100) + " %" : "—"}</b><small>${av ? (av.restants >= 0 ? `J-${av.restants}` : `dépassé de ${-av.restants} j`) : "pas de date de fin"}</small></div>
          ${AR ? `<div class="${AR.reel < AR.prevu - .03 ? "warn" : ""}"><span>📊 Avancement réel</span><b>${Math.round(AR.reel * 100)} %</b><small>prévu ${Math.round(AR.prevu * 100)} % · ${libEcartAv(AR)}</small></div>` : ""}
          ${pl.sprints.length ? `<div><span>🏃 Sprint en cours</span><b>${spr ? "Sprint " + spr.num : "—"}</b><small>${spr ? `${fmtJM(spr.debut)} → ${fmtJM(spr.fin)}` : "aucun aujourd'hui"}</small></div>` : ""}
          <div><span>◆ Prochain jalon</span><b>${prochain ? esc(tronque(prochain.nom, 26)) : "—"}</b><small>${prochain ? fmtDate(prochain.date) + (glissement(prochain) ? ` · ${glissement(prochain) > 0 ? "+" : ""}${glissement(prochain)} j` : "") : ""}</small></div>
          <div class="${glisses.length ? "warn" : ""}"><span>↗ Jalons en glissement</span><b>${glisses.length}</b><small>${glisses.length ? `jusqu'à +${Math.max(...glisses.map(glissement))} j` : "tout est à l'heure"}</small></div>
          <div><span>🏛️ Prochain copil</span><b>${copSuiv ? fmtDate(copSuiv.d) : "—"}</b><small>${copSuiv ? esc(copSuiv.txt) : ""}</small></div>
        </div>
        ${graphe(w => friseHorizontale(p, Math.max(560, w), o), largeurDispo() - 56)}
        <div class="cp-legend" style="margin-left:0">
          <span><i style="background:#5b6b80;border-radius:2px;transform:rotate(45deg)"></i>Jalon</span>
          <span><i style="background:#2e7d5b;border-radius:2px;transform:rotate(45deg)"></i>atteint</span>
          <span><i style="background:#d9822b;border-radius:2px;transform:rotate(45deg)"></i>menacé (risque élevé)</span>
          <span><i style="background:#c0392b;border-radius:2px;transform:rotate(45deg)"></i>menacé (risque critique)</span>
          <span><i style="background:var(--primary)"></i>Copil</span>
          ${ui.hOpts.initial ? `<span><i style="background:#fff;border:1.5px dashed #8a94a6;border-radius:2px;transform:rotate(45deg)"></i>date initiale → date revue</span>` : ""}
          <span><b style="color:#b13f38">+N j</b> écart par rapport à la date initiale</span>
          <span><i style="background:#d0574f;border-radius:0;width:2px;height:12px"></i>aujourd'hui</span>
        </div>
        ${ui.hOpts.initial ? tableauEcarts(p, pl) : ""}
      </div>
      <p class="aide-i muted cp-tools" style="font-size:.82rem;margin-top:10px">Pour l'insérer dans un support : passe en mode capture puis fais ta capture d'écran (Windows : touche Windows + Maj + S). Clique sur un jalon ou un copil pour le modifier.</p>`;
  }

  // Tableau « date initiale → date revue » des éléments qui ont bougé
  function tableauEcarts(p, pl) {
    const nums = numerosCopil(pl);
    const L = [
      ...pl.jalons.filter(j => glissement(j)).map(j => ({ ic: "◆", nom: j.nom, ini: j.dateInitiale, rev: j.date, g: glissement(j) })),
      ...pl.sprints.filter(sp => ecart(sp.finInitiale, sp.fin)).map(sp => ({ ic: "🏃", nom: `Fin du sprint ${sp.num}`, ini: sp.finInitiale, rev: sp.fin, g: ecart(sp.finInitiale, sp.fin) })),
      ...pl.phases.filter(ph => ecartPhase(ph)).map(ph => ({ ic: "▶", nom: `Fin de la phase « ${ph.nom} »`, ini: ph.finInitiale, rev: ph.fin, g: ecartPhase(ph) })),
      ...pl.reunions.filter(r => r.type === "copil" && !r.annulee && ecartReu(r)).map(r => ({ ic: "🏛️", nom: titreReu(r, nums), ini: r.dateInitiale, rev: r.date, g: ecartReu(r) })),
    ].sort((a, b) => a.rev.localeCompare(b.rev));
    if (!L.length) return `<p class="muted" style="font-size:.85rem;margin:12px 0 0">✅ Aucun écart : toutes les dates sont conformes à la référence du ${fmtDate(pl.referenceLe)}.</p>`;
    const max = 10;
    return `<div class="ecarts">
      <div class="ecarts-titre">Écarts par rapport à la référence du ${fmtDate(pl.referenceLe)}</div>
      <table><thead><tr><th>Élément</th><th>Date initiale</th><th>Date revue</th><th>Écart</th></tr></thead>
      <tbody>${L.slice(0, max).map(x => `<tr><td>${x.ic} ${esc(x.nom)}</td><td class="muted">${fmtDate(x.ini)}</td><td><b>${fmtDate(x.rev)}</b></td><td>${pillEcart(x.g, x.ini)}</td></tr>`).join("")}</tbody></table>
      ${L.length > max ? `<div class="muted" style="font-size:.78rem;margin-top:4px">… et ${L.length - max} autre(s) écart(s)</div>` : ""}
    </div>`;
  }

  // ─── Frise du portefeuille : une ligne par projet
  function frisePortefeuille(W) {
    const t = today();
    const lignes = S.projets.map(p => ({ p, d: p.dateDebut || p.creeLe || t, f: p.dateFin || (p.planning?.methode ? horizon(p, p.planning) : null) }));
    let debut, fin;
    if (ui.pfPeriode === "12mois") { debut = addJ(t, -30); fin = addJ(t, 335); }
    else { debut = lignes.reduce((m, l) => l.d < m ? l.d : m, t); fin = lignes.reduce((m, l) => (l.f || addJ(l.d, 180)) > m ? (l.f || addJ(l.d, 180)) : m, addJ(t, 60)); }
    const L = 220, R = W - 14, RH = 46; const x = echelle(debut, fin, L, R);
    const H = 28 + lignes.length * RH + 8;
    let svg = axeMois(debut, fin, x, H - 4, L, R);
    lignes.forEach((l, i) => {
      const { p } = l; const y0 = 28 + i * RH; const pl = p.planning; const finBarre = l.f || addJ(l.d, 180);
      if (i % 2) svg += `<rect x="0" y="${y0}" width="${R}" height="${RH}" class="hf-band"/>`;
      svg += `<g class="hf-click" data-act="ouvrir-projet" data-id="${p.id}"><title>Ouvrir ${esc(p.nom)}</title>
        <text x="8" y="${y0 + 20}" class="hf-t b">${esc(p.emoji)} ${esc(tronque(p.nom, 24))}</text>
        <text x="8" y="${y0 + 36}" class="hf-t s">${enTimeline(p) ? `${etapeCourante(p).emoji} ${esc(etapeCourante(p).court)} · ` : ""}${pl?.methode ? METHODES[pl.methode].nom : "pas de planning"}${p.code ? " · " + esc(p.code) : ""}</text></g>`;
      if (finBarre >= debut && l.d <= fin) {
        const a = x(l.d), b = x(finBarre);
        svg += `<rect x="${a}" y="${y0 + 12}" width="${Math.max(3, b - a)}" height="18" rx="5" fill="${p.couleur}" fill-opacity=".22" stroke="${p.couleur}" stroke-width="1.2" ${p.dateFin ? "" : `stroke-dasharray="4 3"`}/>`;
        (pl?.phases || []).filter(ph => ph.fin >= debut && ph.debut <= fin).forEach(ph => {
          const pa = x(ph.debut), pb = x(addJ(ph.fin, 1));
          svg += `<line x1="${pb}" y1="${y0 + 12}" x2="${pb}" y2="${y0 + 30}" stroke="${p.couleur}" stroke-width="1"/>${pb - pa > 46 ? `<text x="${pa + 5}" y="${y0 + 25}" class="hf-t s">${esc(tronque(ph.nom, Math.floor((pb - pa - 8) / 6)))}</text>` : ""}`;
        });
        if (!p.dateFin) svg += `<text x="${Math.min(R - 4, b + 4)}" y="${y0 + 25}" class="hf-t s">…</text>`;
      }
      (pl?.reunions || []).filter(r => r.type === "copil" && !r.annulee && r.date >= debut && r.date <= fin).forEach(r => { svg += `<circle cx="${x(r.date)}" cy="${y0 + 36}" r="3.5" class="hf-copil ${r.date < t ? "passe" : ""}"><title>Copil · ${fmtDate(r.date)}</title></circle>`; });
      (pl?.jalons || []).filter(j => j.frise && j.date && j.date >= debut && j.date <= fin).forEach(j => {
        const m = critMenace(p, j); const cls = j.atteint ? "ok" : m >= 9 ? "crit" : m >= 6 ? "warn" : ""; const cx = x(j.date);
        svg += `<path d="M${cx} ${y0 + 13} l7 7 -7 7 -7 -7z" class="hf-jalon ${cls}"><title>${esc(p.nom)} · ${esc(j.nom)} · ${fmtDate(j.date)}${glissement(j) ? ` (${glissement(j) > 0 ? "+" : ""}${glissement(j)} j)` : ""}</title></path>`;
      });
    });
    if (t >= debut && t <= fin) { const xt = x(t); svg += `<line x1="${xt}" y1="22" x2="${xt}" y2="${H - 4}" class="hf-today"/><rect x="${Math.min(R - 84, Math.max(L, xt - 42))}" y="2" width="84" height="18" rx="9" class="hf-today-bg"/><text x="${Math.min(R - 42, Math.max(L + 42, xt))}" y="15" text-anchor="middle" class="hf-today-t">Aujourd'hui</text>`; }
    return `<svg class="hfrise" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Frise de tous les projets">${svg}</svg>`;
  }

  function vueFrisePortefeuille() {
    return `
      <div class="row cp-tools" style="margin-bottom:14px">
        <div class="seg2" style="width:auto"><button class="${ui.pfPeriode === "tout" ? "on" : ""}" data-act="pl-pfperiode" data-id="tout">Toute la période</button><button class="${ui.pfPeriode === "12mois" ? "on" : ""}" data-act="pl-pfperiode" data-id="12mois">12 prochains mois</button></div>
        <span class="spacer"></span><button class="btn" data-act="capture">⛶ Mode capture</button>
      </div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      <div class="copil hslide">
        <div class="cp-head"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem">🗂️</div>
          <div><div class="cp-proj">Portefeuille de projets</div><div class="muted">Situation au ${fmtDate(today())} · ${S.projets.length} projet(s)</div></div></div>
        ${graphe(w => frisePortefeuille(Math.max(560, w)), largeurDispo() - 56)}
        <div class="cp-legend" style="margin-left:0">
          <span><i style="background:#5b6b80;border-radius:2px;transform:rotate(45deg)"></i>Jalon (orange / rouge : menacé par un risque)</span>
          <span><i style="background:var(--primary)"></i>Copil</span>
          <span>Bordure en pointillés : date de fin non fixée</span>
        </div>
      </div>
      <p class="muted cp-tools" style="font-size:.82rem;margin-top:10px">Clique sur le nom d'un projet pour l'ouvrir.</p>`;
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const { act, id } = el.dataset;
    if (act === "pl-hperiode") { ui.hPeriode = id; render(); }
    else if (act === "pl-hopt") { ui.hOpts[id] = !ui.hOpts[id]; render(); }
    else if (act === "pl-avreel") { const pl = proj()?.planning; if (pl) { pl.avReel = !pl.avReel; save(); render(); toast(pl.avReel ? "📊 Avancement réel affiché : saisissez le % réalisé de chaque phase dans Jalons & phases" : "Avancement réel masqué (les % sont conservés)"); } }
    else if (act === "pl-pfperiode") { ui.pfPeriode = id; render(); }
    else if (act === "pf-vue") { ui.pfVue = id; render(); }
  });
  // Les frises horizontales s'adaptent à la largeur de la fenêtre
  let redimTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(redimTimer);
    redimTimer = setTimeout(() => { if ($(".hfrise") && $("#modalBack").hidden) render(); }, 200);
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Étape 4 : Instances & copils
  // ═══════════════════════════════════════════════════════════════
  const VUES_INST = [
    { id: "reunions", nom: "Réunions & comptes rendus", emoji: "📝" },
    { id: "copil", nom: "Préparer le copil", emoji: "🏛️" },
    { id: "diapos", nom: "Diapos copil", emoji: "🖼️" },
    { id: "kickoff", nom: "Préparer le kick-off", emoji: "🚀", libre: true },
    { id: "kdiapos", nom: "Diapos kick-off", emoji: "🎞️", libre: true },
  ];
  const METEO = { soleil: ["☀️", "Tout va bien"], nuage: ["⛅", "Quelques points d'attention"], pluie: ["🌧️", "Difficultés"], orage: ["⛈️", "Situation critique"] };
  const AXES_METEO = { global: "Météo générale", delais: "Délais", budget: "Budget", perimetre: "Périmètre", equipe: "Équipe" };
  const DIAPOS = [
    { id: "titre", nom: "Page de titre", duree: 0 },
    { id: "odj", nom: "Ordre du jour", duree: 0 },
    { id: "meteo", nom: "Météo et faits marquants", duree: 10 },
    { id: "avancement", nom: "Avancement et frise du planning", duree: 15 },
    { id: "frise", nom: "Frise du projet : dates initiales et revues", duree: 0 },
    { id: "backlog", nom: "Backlog : avancement et vélocité", duree: 10 },
    { id: "ecarts", nom: "Écarts de planning", duree: 10 },
    { id: "risques", nom: "Top risques", duree: 15 },
    { id: "actions", nom: "Actions en retard et à venir", duree: 10 },
    { id: "releve", nom: "Relevé des décisions prises", duree: 5 },
    { id: "changements", nom: "Demandes de changement", duree: 10 },
    { id: "gonogo", nom: "Go / No-Go de mise en production", duree: 15 },
    { id: "choix", nom: "Choix de la solution", duree: 15 },
    { id: "decisions", nom: "Décisions attendues", duree: 20 },
    { id: "budget", nom: "Budget", duree: 10 },
    { id: "conduite", nom: "Conduite du changement", duree: 10 },
    { id: "benefices", nom: "Bénéfices obtenus", duree: 10 },
    { id: "etapes", nom: "Prochaines étapes", duree: 5 },
  ];
  const FORMATS_RETRO = ["Start / Stop / Continue", "Météo de l'équipe", "4L (Liked, Learned, Lacked, Longed for)", "Speedboat (bateau)", "Mad / Sad / Glad"];
  Object.assign(ui, { vueInst: "reunions", copilSel: null, deckIdx: 0, instTout: false });

  // ─── Participants
  function participantsDefaut(p, r) {
    const I = p.interlocuteurs;
    if (r.type === "lancement") return I.map(i => i.id);
    if (r.type === "copil" || r.type === "cloture") return I.filter(i => i.copil).map(i => i.id);
    if (r.type === "cadrage") return I.filter(i => i.copil || ["Sponsor", "Chef de projet", "Directeur de projet", "Product Owner", "Référent métier", "MOA"].includes(i.role)).map(i => i.id);
    if (r.type === "entretien") return I.filter(i => ["Product Owner", "Chef de projet"].includes(i.role)).map(i => i.id);
    if (r.type === "avancement") return I.filter(i => ["Chef de projet", "Product Owner", "Référent métier", "Utilisateur clé", "MOA"].includes(i.role)).map(i => i.id);
    if (TYPES_REU[r.type]?.agile) return I.filter(i => ["Product Owner", "Scrum Master", "Équipe projet"].includes(i.role)).map(i => i.id);
    return [];
  }
  const participantsReu = (p, r) => (r.participants || participantsDefaut(p, r)).map(id => p.interlocuteurs.find(i => i.id === id)).filter(Boolean)
    .map(i => ({ ...(personne(i.personneId) || {}), role: i.role })).filter(x => x.nom);

  // ─── Données utiles aux ordres du jour
  const copilPrecedent = (pl, r) => pl.reunions.filter(x => x.type === "copil" && !x.annulee && x.date < r.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const copilSuivant = (pl, r) => pl.reunions.filter(x => x.type === "copil" && !x.annulee && x.date > r.date).sort((a, b) => a.date.localeCompare(b.date))[0];
  const critAu = (r, d) => { if (r.creeLe > d) return null; const h = (r.historique || []).filter(x => x.date <= d).pop(); return h ? h.p * h.g : (r.initial?.c ?? crit(r)); };
  function syntheseRisques(p, depuis) {
    const ouverts = p.risques.filter(r => !CLOS.has(r.statut));
    const hausse = depuis ? ouverts.filter(r => { const c0 = critAu(r, depuis); return c0 != null && crit(r) > c0; }) : [];
    const nouveaux = depuis ? p.risques.filter(r => r.creeLe > depuis) : [];
    return { ouverts, critiques: ouverts.filter(r => crit(r) >= 6).sort((a, b) => crit(b) - crit(a)), hausse, nouveaux };
  }
  const nomR = (p, r) => `R${p.risques.indexOf(r) + 1} ${r.titre}`;
  const actionsListe = p => p.risques.flatMap(r => r.actions.filter(a => !a.fait).map(a => ({ a, r })));
  const lignes = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
  // petit projet : point sponsor de 30 min, quelques diapos courtes
  const DUREE_PETIT = { meteo: 5, avancement: 5, risques: 5, decisions: 10, etapes: 5, gonogo: 10, choix: 10 };
  function prepCopil(r) {
    r.prep = r.prep || {};
    const d = r.prep;
    d.meteo = d.meteo || {}; d.faits = d.faits || ""; d.decisions = d.decisions || ""; d.etapes = d.etapes || ""; d.budget = d.budget || "";
    if (!d.diapos && estPetit(proj())) d.diapos = DIAPOS.map(x => x.id).filter(id => ["titre", "odj", "meteo", "avancement", "frise", "risques", "decisions", "etapes"].includes(id) || (id === "gonogo" && proj().gonogo) || (id === "choix" && proj().choix?.solutions?.length && !proj().choix.retenue));
    if (!d.diapos) d.diapos = DIAPOS.map(x => x.id).filter(id => (id !== "budget" || (opt(proj(), "budget") && totauxBudget(proj()).prevu)) && (id !== "backlog" || dernierImport(proj())) && (id !== "changements" || changementsDe(proj()).length) && (id !== "gonogo" || proj().gonogo) && (id !== "conduite" || conduiteDe(proj()).populations.length) && (id !== "benefices" || beneficesDe(proj()).lignes.some(l => derniereMesure(l))) && (id !== "choix" || !!proj().choix?.solutions?.length));
    // nouvelles diapos apparues depuis la préparation : ajoutées dès qu'elles ont du contenu
    if (!d.connues) d.connues = DIAPOS.map(x => x.id).filter(id => !["changements", "gonogo", "conduite", "benefices", "choix"].includes(id));
    const nouv = DIAPOS.map(x => x.id).filter(id => !d.connues.includes(id) && (!estPetit(proj()) || ["gonogo", "choix", "frise"].includes(id)) && ((id === "frise" && !!proj().planning?.methode) || (id === "changements" && changementsDe(proj()).length) || (id === "gonogo" && proj().gonogo) || (id === "conduite" && conduiteDe(proj()).populations.length) || (id === "benefices" && beneficesDe(proj()).lignes.some(l => derniereMesure(l))) || (id === "choix" && proj().choix?.solutions?.length)));
    if (nouv.length) { d.diapos = DIAPOS.map(x => x.id).filter(id => d.diapos.includes(id) || nouv.includes(id)); d.connues.push(...nouv); }
    return d;
  }

  // Ordre du jour proposé selon le type de réunion, nourri par les autres briques
  function ordreDuJour(p, r) {
    const pl = p.planning; const t = r.date;
    const spr = pl.sprints.find(s => r.cle?.endsWith(":" + s.id)) || pl.sprints.find(s => s.debut <= t && s.fin >= t);
    const suivant = spr ? pl.sprints.find(s => s.num === spr.num + 1) : null;
    const rs = syntheseRisques(p, spr?.debut);
    const jalProches = pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date));
    const I = (titre, duree, details = []) => ({ titre, duree, details: details.filter(Boolean) });
    switch (r.type) {
      case "copil": {
        const d = prepCopil(r); const prev = copilPrecedent(pl, r); const s = syntheseRisques(p, prev?.date);
        const ret = actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance < t);
        const prises = p.decisions.filter(x => x.statut !== "attente" && x.date <= t && x.instance !== r.id && (!prev || x.date >= prev.date));
        const attJ = p.decisions.filter(x => x.statut === "attente");
        const glisses = pl.jalons.filter(j => !j.atteint && glissement(j) > 0);
        const det = {
          meteo: [d.meteo.global ? `Météo : ${METEO[d.meteo.global][0]} ${METEO[d.meteo.global][1]}` : "Météo du projet à donner", ...lignes(d.faits).slice(0, 3)],
          avancement: [sprintEnCours(pl) ? `Sprint en cours : sprint ${sprintEnCours(pl).num}` : "", jalProches[0] ? `Prochain jalon : ${jalProches[0].nom} (${fmtJM(jalProches[0].date)}${glissement(jalProches[0]) ? `, ${glissement(jalProches[0]) > 0 ? "+" : ""}${glissement(jalProches[0])} j` : ""})` : ""],
          backlog: (() => { const A = analyseBacklog(p); return A ? [`${Math.round(A.pct * 100)} % terminé (${fmtU(A, A.fait)} sur ${fmtU(A, A.tot)})`, A.velocite ? `Vélocité : ${Math.round(A.velocite * 10) / 10} par sprint` : "", A.dateFinEstimee ? `Fin estimée : ${fmtDate(A.dateFinEstimee)}` : "", A.bloques.length ? `${A.bloques.length} élément(s) bloqué(s)` : ""] : ["Importer le backlog avant le copil"]; })(),
          ecarts: [glisses.length ? `${glisses.length} jalon(s) en glissement, jusqu'à +${Math.max(...glisses.map(glissement))} j` : "Aucun glissement de jalon"],
          risques: [`${s.critiques.length} risque(s) élevé(s) ou critique(s)`, ...s.critiques.slice(0, 3).map(x => nomR(p, x)), prev ? `${s.hausse.length} en hausse et ${s.nouveaux.length} nouveau(x) depuis le copil du ${fmtJM(prev.date)}` : ""],
          actions: [`${ret.length} action(s) en retard`, ...ret.slice(0, 3).map(x => x.a.texte)],
          releve: [`${prises.length} décision(s) prise(s)${prev ? ` depuis le copil du ${fmtJM(prev.date)}` : ""}`, ...prises.slice(0, 3).map(x => `${STATUTS_DEC[x.statut].emoji} ${x.titre}`)],
          decisions: [...lignes(d.decisions), ...attJ.map(x => x.titre)].length ? [...lignes(d.decisions), ...attJ.map(x => x.titre)] : ["Aucune décision attendue pour l'instant"],
          budget: (() => { const T = totauxBudget(p); return T.prevu ? [`Consommé ${fmtB(p, T.consomme)} sur ${fmtB(p, T.prevu)} (${Math.round(T.conso * 100)} %)`, `Atterrissage ${fmtB(p, T.atterrissage)} (${T.ecart > 0 ? "+" : ""}${fmtB(p, T.ecart)})`, d.budget] : [d.budget]; })(),
          etapes: [...jalProches.slice(0, 3).map(j => `${j.nom} · ${fmtJM(j.date)}`), ...lignes(d.etapes)],
          changements: (() => { const O = chgOuverts(p); return O.length ? [`${O.length} demande(s) à arbitrer`, ...O.slice(0, 3).map(c => `${numChg(p, c)} · ${c.titre}`)] : ["Aucune demande en attente"]; })(),
          conduite: conduiteDe(p).populations.map(x => `${x.nom} : ${adhesionDe(x) ? ADHESION[adhesionDe(x)].e + " " + ADHESION[adhesionDe(x)].nom : "adhésion non évaluée"}`).slice(0, 4),
          benefices: beneficesDe(p).lignes.map(l => { const m = derniereMesure(l); return `${l.lib} : ${m ? `${m.etat ? ETATS_BEN[m.etat].e + " " : ""}${m.m.val} (M+${m.k.slice(1)})` : "pas encore mesuré"}`; }).slice(0, 4),
          choix: p.choix?.solutions?.length ? scoresChoix(p).tri.slice(0, 3).map(x => `${x.s.nom} : ${Math.round(x.score)} / 100`) : [],
          gonogo: p.gonogo ? [p.gonogo.verdict ? `Décision : ${VERDICTS_GNG[p.gonogo.verdict.v].nom}` : evalGoNoGo(p).reco.lib, jalonMEP(p) ? `${jalonMEP(p).nom} · ${fmtDate(jalonMEP(p).date)}` : ""] : [],
        };
        const hors = horsTolerance(p);
        return [...(hors.length ? [I("🚨 Hors tolérance : décision attendue", estPetit(p) ? 5 : 10, hors.map(x => `${AXES_TOL[x.axe].nom} : ${x.constat}${x.escalade ? ` (escaladé le ${fmtJM(x.escalade.le)})` : ""}`))] : []),
          ...DIAPOS.filter(x => d.diapos.includes(x.id) && x.duree && (x.id !== "budget" || opt(p, "budget"))).map(x => I(x.nom, estPetit(p) ? DUREE_PETIT[x.id] || 5 : x.duree, det[x.id]))];
      }
      case "revue": return [
        I("Rappel de l'objectif du sprint", 5, [spr?.objectif ? `Sprint ${spr.num} : ${spr.objectif}` : spr ? `Sprint ${spr.num} : objectif à rappeler` : ""]),
        I("Démonstration des éléments livrés", 35),
        I("Retours des parties prenantes", 10),
        I("Risques apparus pendant le sprint", 5, rs.nouveaux.length ? rs.nouveaux.map(x => nomR(p, x)) : ["Aucun nouveau risque enregistré"]),
        I("Prochaines échéances", 5, jalProches.slice(0, 2).map(j => `${j.nom} · ${fmtJM(j.date)}`)),
      ];
      case "retro": return [
        I("Suivi des actions de la rétro précédente", 10),
        I(`Format proposé : ${FORMATS_RETRO[((spr?.num || 1) - 1) % FORMATS_RETRO.length]}`, 30),
        I("Choix de 1 à 3 actions d'amélioration", 15),
        I("Mot de la fin", 5),
      ];
      case "planning": {
        const fin = spr?.fin || addJ(t, 14);
        const aPlanifier = actionsListe(p).filter(x => x.a.echeance && x.a.echeance <= fin);
        return [
          I("Objectif du sprint", 15, [spr ? `Sprint ${spr.num} · ${fmtJM(spr.debut)} → ${fmtJM(spr.fin)}` : "", spr?.objectif ? `Proposé : ${spr.objectif}` : ""]),
          I("Capacité de l'équipe (absences, congés)", 10),
          I("Sélection et découpage des éléments du backlog", 70),
          I("Risques à surveiller pendant le sprint", 10, rs.critiques.slice(0, 3).map(x => nomR(p, x))),
          I("Actions de traitement des risques à planifier", 15, aPlanifier.length ? aPlanifier.slice(0, 4).map(x => `${x.a.texte}${x.a.echeance ? ` (${fmtJM(x.a.echeance)})` : ""}`) : ["Aucune action de risque à échéance dans ce sprint"]),
        ];
      }
      case "affinage": return [
        I("Revue des éléments prévus pour les prochains sprints", 25, [suivant ? `Sprint ${suivant.num} à partir du ${fmtJM(suivant.debut)}` : ""]),
        I("Découpage et estimation", 25),
        I("Dépendances et risques", 10, rs.critiques.slice(0, 2).map(x => nomR(p, x))),
      ];
      case "lancement": if (r.kick) return odjKickoff(p, r); return [
        I("Présentation du projet", 15, [p.enjeu ? `Enjeu : ${p.enjeu}` : "", ...lignes(p.objectifs).slice(0, 3)]),
        I("Périmètre", 10, [p.perimetreIn ? `Inclus : ${tronque(p.perimetreIn.replace(/\n/g, ", "), 120)}` : "", p.perimetreOut ? `Exclu : ${tronque(p.perimetreOut.replace(/\n/g, ", "), 120)}` : ""]),
        I("Organisation et rôles", 15, p.interlocuteurs.slice(0, 6).map(i => `${i.role} : ${personne(i.personneId)?.nom || "?"}`)),
        I("Planning et jalons clés", 15, [pl.methode ? `Méthode : ${METHODES[pl.methode].nom}` : "", ...jalProches.slice(0, 4).map(j => `${j.nom} · ${fmtJM(j.date)}`)]),
        I("Principaux risques identifiés", 15, rs.critiques.slice(0, 4).map(x => nomR(p, x))),
        I("Instances et règles de fonctionnement", 10, [`Copil : ${pl.types.copil.regle === "sprints" ? `tous les ${pl.types.copil.tousLes} sprints` : pl.types.copil.regle === "jalons" ? "à chaque jalon" : "mensuel"}`]),
      ];
      case "cadrage": return [
        I("Contexte et enjeux", 15, [p.description ? tronque(p.description, 140) : "", p.enjeu ? `Enjeu : ${p.enjeu}` : ""]),
        I("Objectifs et indicateurs de réussite", 20, lignes(p.objectifs).length ? lignes(p.objectifs).slice(0, 4) : ["Objectifs mesurables à définir"]),
        I("Périmètre : ce qui est inclus, ce qui est exclu", 20, [p.perimetreIn ? `Inclus : ${tronque(p.perimetreIn.replace(/\n/g, ", "), 120)}` : "Inclus : à préciser", p.perimetreOut ? `Exclu : ${tronque(p.perimetreOut.replace(/\n/g, ", "), 120)}` : "Exclu : à préciser"]),
        I("Parties prenantes et gouvernance", 15, p.interlocuteurs.slice(0, 5).map(i => `${i.role} : ${personne(i.personneId)?.nom || "?"}`)),
        I("Contraintes, hypothèses et risques", 20, [...rs.critiques.slice(0, 3).map(x => nomR(p, x)), "Contraintes de délai, de budget, techniques, réglementaires"]),
        I("Planning macro et jalons", 15, [pl.methode ? `Méthode : ${METHODES[pl.methode].nom}` : "", ...jalProches.slice(0, 3).map(j => `${j.nom} · ${fmtJM(j.date)}`)]),
        I("Prochaines étapes et livrables du cadrage", 15, ["Note de cadrage à rédiger et à faire valider", "Entretiens utilisateurs à planifier"]),
      ];
      case "entretien": return [
        I("Introduction", 5, ["Présenter les interlocuteurs et le contexte de l'entretien", "Présenter le déroulé de l'entretien", "Demander l'accord pour la prise de notes et l'enregistrement audio / vidéo ; rappeler que les informations sont confidentielles et peuvent être supprimées à tout moment sur demande écrite", "Demander s'il y a des questions"]),
        I("Dernière utilisation", 15, ["Pourriez-vous nous raconter la dernière fois que vous avez utilisé l'outil (ou réalisé cette tâche) ?", "Quel était l'objectif ?", "Dans quel contexte ?", "Qu'avez-vous pu faire ?", "Qu'est-ce qui vous a manqué ?"]),
        I("Freins et ressenti", 10, ["Quels sont les freins, les frustrations et les difficultés que vous avez rencontrés ?", "Que pensent vos collègues de l'outil ?"]),
        I("Questions orientées métier", 15, ["À adapter au projet : organisation du travail, données utilisées, qualité et cohérence des données, projection de l'outil dans le quotidien"]),
        I("Approfondissement", 5, ["Par rapport à vos réponses au questionnaire, pouvez-vous approfondir le point … (à compléter selon les réponses)"]),
        I("La baguette magique", 5, ["Si vous aviez une baguette magique, que rajouteriez-vous à l'outil pour qu'il soit incroyable ?"]),
        I("Conclusion", 5, ["Remercier, expliquer la suite donnée aux retours"]),
      ];
      case "avancement": {
        const ret = actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance < t);
        const A = analyseBacklog(p); const spr = sprintEnCours(pl);
        return [
          I("Avancement depuis le dernier point", 10, [spr ? `Sprint ${spr.num} en cours` : "", A ? `Backlog : ${Math.round(A.pct * 100)} % terminé` : "", jalProches[0] ? `Prochain jalon : ${jalProches[0].nom} · ${fmtJM(jalProches[0].date)}` : ""]),
          I("Démonstration ou réalisations à montrer", 10),
          I("Retours et besoins du métier", 10),
          I("Points ouverts", 5, [`${ret.length} action(s) en retard`, ...chgOuverts(p).slice(0, 2).map(c => `Demande ${numChg(p, c)} : ${c.titre}`)]),
          I("Décisions à prendre", 5, p.decisions.filter(x => x.statut === "attente").slice(0, 3).map(x => x.titre)),
          I("Prochaines étapes", 5),
        ];
      }
      case "cloture": {
        const tous = p.risques;
        return [
          I("Bilan des objectifs", 20, lignes(p.objectifs).slice(0, 4)),
          I("Bilan du planning", 15, pl.jalons.filter(j => glissement(j)).slice(0, 4).map(j => `${j.nom} : ${glissement(j) > 0 ? "+" : ""}${glissement(j)} j`)),
          I("Bilan des risques", 15, [`${tous.filter(x => x.statut === "leve").length} levé(s), ${tous.filter(x => x.statut === "survenu").length} survenu(s), ${tous.filter(x => !CLOS.has(x.statut)).length} encore ouvert(s)`]),
          I("Retour d'expérience", 30, [(p.retex || []).length ? `${p.retex.length} enseignement(s) déjà recueilli(s) dans l'onglet RETEX` : "Préparer le RETEX dans l'onglet 🎓 RETEX"]),
          I("Actions de clôture et transfert", 10),
        ];
      }
      default: return [];
    }
  }
  const odjTexte = items => items.map((x, i) => `${i + 1}. ${x.titre}${x.duree ? ` (${x.duree} min)` : ""}${x.details.map(d => `\n   - ${d}`).join("")}`).join("\n");
  const odjHtml = items => items.length ? `<ol class="odj">${items.map(x => `<li><b>${esc(x.titre)}</b>${x.duree ? ` <span class="muted">· ${x.duree} min</span>` : ""}${x.details.length ? `<ul>${x.details.map(d => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ol>` : `<p class="muted" style="margin:0">Pas d'ordre du jour type pour cette réunion.</p>`;

  // ─── Export Outlook (.ics)
  const icsTxt = s => String(s || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const plier = l => { const out = []; while (l.length > 60) { out.push(l.slice(0, 60)); l = " " + l.slice(60); } out.push(l); return out.join("\r\n"); };
  const heureOk = h => { const m = String(h || "").match(/(\d{1,2})\s*[:hH]?\s*(\d{2})?/); return m ? `${m[1].padStart(2, "0")}:${m[2] || "00"}` : "09:00"; };
  const icsDate = (d, h) => d.replace(/-/g, "") + "T" + heureOk(h).replace(":", "") + "00";
  const plusMinutes = (d, h, min) => { const [H, M] = heureOk(h).split(":").map(Number); const tot = H * 60 + M + (+min || 60); return { d: addJ(d, Math.floor(tot / 1440)), h: `${String(Math.floor(tot / 60) % 24).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}` }; };
  const VTZ = ["BEGIN:VTIMEZONE", "TZID:Europe/Paris", "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD", "END:VTIMEZONE"];
  function genererIcs(p, reunions, { participants = true } = {}) {
    const nums = numerosCopil(p.planning); const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cockpit Projet//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...VTZ];
    reunions.forEach(r => {
      const fin = plusMinutes(r.date, r.heure, r.duree);
      const odj = odjTexte(ordreDuJour(p, r));
      const desc = [odj && "Ordre du jour proposé :\n" + odj, r.notes && "Notes :\n" + r.notes].filter(Boolean).join("\n\n");
      L.push("BEGIN:VEVENT", `UID:${r.id}@cockpit-projet`, `DTSTAMP:${stamp}`, `DTSTART;TZID=Europe/Paris:${icsDate(r.date, r.heure)}`, `DTEND;TZID=Europe/Paris:${icsDate(fin.d, fin.h)}`,
        `SUMMARY:${icsTxt(`[${p.code || p.nom}] ${titreReu(r, nums)}`)}`, `DESCRIPTION:${icsTxt(desc)}`);
      if (participants) participantsReu(p, r).filter(x => x.email).forEach(x => L.push(`ATTENDEE;CN=${icsTxt(x.nom)};ROLE=REQ-PARTICIPANT:mailto:${x.email}`));
      if (r.annulee) L.push("STATUS:CANCELLED");
      L.push("END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return L.map(plier).join("\r\n");
  }
  const nomFichier = p => (p.code || p.nom).replace(/[^\w-]+/g, "_");
  function telechargerIcs(p, reunions, nom, opts) {
    if (!reunions.length) { toast("Aucune réunion à exporter"); return; }
    telecharger(`${nom}.ics`, genererIcs(p, reunions, opts), "text/calendar;charset=utf-8");
    toast(`📅 ${reunions.length} réunion(s) exportée(s) : ouvre le fichier pour les ajouter à Outlook`);
  }
  function ouvrirExportIcs() {
    const p = proj(); const pl = p.planning; const t = today();
    const st = { periode: "avenir", copil: true, agile: true, autre: true, participants: true };
    const choix = () => pl.reunions.filter(r => !r.annulee && (st.periode === "tout" || r.date >= t) && st[(TYPES_REU[r.type] || TYPES_REU.libre).cat]);
    const draw = () => {
      openModal(`
        <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📅 Exporter vers Outlook</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          <div class="seg2"><button class="${st.periode === "avenir" ? "on" : ""}" data-x="periode" data-v="avenir">Réunions à venir</button><button class="${st.periode === "tout" ? "on" : ""}" data-x="periode" data-v="tout">Toutes</button></div>
          <div>${[["copil", "🏛️ Copils"], pl.sprints.length ? ["agile", "🧩 Cérémonies agiles"] : null, ["autre", "📌 Autres réunions"]].filter(Boolean).map(([k, l]) => `<label class="type-row"><input type="checkbox" data-c="${k}" ${st[k] ? "checked" : ""}><span>${l}</span></label>`).join("")}
            <label class="type-row"><input type="checkbox" data-c="participants" ${st.participants ? "checked" : ""}><span>👥 Ajouter les participants (adresses e-mail de l'annuaire)</span></label></div>
          <p style="margin:0"><b>${choix().length}</b> réunion(s) seront exportées, avec leur ordre du jour proposé.</p>
          <div class="aide">Le fichier .ics s'ouvre avec Outlook : les réunions s'ajoutent à ton agenda. Tu pourras ensuite envoyer les invitations depuis Outlook. Rien n'est envoyé automatiquement.</div>
        </div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="icsOk">📅 Télécharger le fichier</button></div></div>`);
      $$("#modal [data-x]").forEach(b => b.onclick = () => { st[b.dataset.x] = b.dataset.v; draw(); });
      $$("#modal [data-c]").forEach(c => c.onchange = () => { st[c.dataset.c] = c.checked; draw(); });
      $("#icsOk").onclick = () => { telechargerIcs(p, choix(), `${nomFichier(p)}-reunions`, { participants: st.participants }); closeModal(); };
    };
    draw();
  }

  // ─── Vues de la brique
  function vueInstances() {
    const p = proj(); const pl = p.planning;
    if (ui.vueInst === "kickoff") return vueKickoff(p);
    if (ui.vueInst === "kdiapos") return vueDiaposKick(p);
    const fn = { copil: vuePrepCopil, diapos: vueDiapos }[ui.vueInst];
    if (!fn || !pl?.methode) return vueModuleCR();
    return fn(p, pl);
  }

  function vueInstReunions(p, pl) {
    const t = today(); const nums = numerosCopil(pl); const lim = addJ(t, 42);
    const liste = pl.reunions.filter(r => !r.annulee && r.date >= t && (ui.instTout || r.date <= lim)).sort((a, b) => a.date.localeCompare(b.date) || heureOk(a.heure).localeCompare(heureOk(b.heure)));
    let sem = ""; let h = "";
    liste.forEach(r => {
      const lundi = addJ(r.date, -((jSem(r.date) + 6) % 7));
      if (lundi !== sem) { sem = lundi; h += `<div class="fr-mois" style="padding-left:0">Semaine du ${fmtJM(lundi)}</div>`; }
      const T = TYPES_REU[r.type] || TYPES_REU.libre; const odj = ordreDuJour(p, r); const pa = participantsReu(p, r);
      h += `<div class="inst-card">
        <span class="date-chip">${fmtCourt(r.date)}<br>${heureOk(r.heure).replace(":", "h")}</span>
        <div style="flex:1;min-width:0">
          <div class="row" style="gap:6px"><b>${T.emoji} ${esc(titreReu(r, nums))}</b>${r.type === "copil" && r.motif ? `<span class="muted" style="font-size:.82rem">${esc(r.motif)}</span>` : ""}</div>
          <div class="muted" style="font-size:.82rem;margin-top:2px">${odj.length ? odj.map(x => esc(x.titre)).slice(0, 4).join(" · ") + (odj.length > 4 ? " …" : "") : "Pas d'ordre du jour type"}</div>
          <div class="muted" style="font-size:.78rem;margin-top:2px">👥 ${pa.length ? pa.map(x => esc(x.nom)).slice(0, 5).join(", ") + (pa.length > 5 ? ` +${pa.length - 5}` : "") : "participants à choisir"}</div>
          ${puceTaches(p, r)}
        </div>
        <div class="row" style="gap:6px;flex-wrap:nowrap">
          ${r.type === "copil" ? `<button class="btn small" data-act="in-prep" data-id="${r.id}">🏛️ Préparer</button>` : ""}
          <button class="btn ghost small" data-act="pl-open" data-k="reunion" data-id="${r.id}">Ordre du jour</button>
          <button class="btn ghost small icon" data-act="in-ics" data-id="${r.id}" title="Télécharger pour Outlook (.ics)">📅</button>
        </div>
      </div>`;
    });
    return `
      <div class="toolbar"><h2 style="margin:0">🏛️ Instances & copils</h2><span class="muted">${ui.instTout ? "toutes les réunions à venir" : "6 prochaines semaines"}</span><span class="spacer"></span>
        <label class="row" style="font-size:.88rem;cursor:pointer"><input type="checkbox" data-act="in-tout" ${ui.instTout ? "checked" : ""}> Tout afficher</label>
        <button class="btn ghost small" data-act="pl-new-reunion">＋ Réunion</button>
        <button class="btn small" data-act="in-export">📅 Exporter vers Outlook</button></div>
      ${liste.length ? `<div class="inst-list">${h}</div>` : `<div class="empty"><span class="big">🗓️</span>Aucune réunion à venir sur cette période.</div>`}`;
  }

  const copilsDispo = pl => pl.reunions.filter(r => r.type === "copil" && !r.annulee).sort((a, b) => a.date.localeCompare(b.date));
  function copilChoisi(pl) {
    const L = copilsDispo(pl);
    let r = L.find(x => x.id === ui.copilSel);
    if (!r) { r = L.find(x => x.date >= today()) || L[L.length - 1]; ui.copilSel = r?.id || null; }
    return r;
  }

  // risques à présenter au copil : les plus critiques, et ce qui a bougé depuis le copil précédent
  function blocRisquesCopil(p, r, prev, d) {
    const ouverts = [...problemesOuverts(p), ...p.risques.filter(x => !CLOS.has(x.statut))]; // un problème (risque survenu) reste à présenter tant qu'il n'est pas résolu
    const depuis = prev?.date || "";
    const critAu = (x, date) => { const H = (x.historique || []).filter(h => h.date <= date); const h = H[H.length - 1]; return h ? h.p * h.g : null; };
    const nouveau = x => !!(depuis && x.creeLe && x.creeLe > depuis);
    const tendance = x => { if (!depuis || nouveau(x)) return ""; const a = critAu(x, depuis); if (a == null || a === crit(x)) return ""; return crit(x) > a ? `<span class="cr-fl haut" title="Criticité ${a} → ${crit(x)} depuis le dernier copil">▲ aggravé</span>` : `<span class="cr-fl bas" title="Criticité ${a} → ${crit(x)} depuis le dernier copil">▼ en baisse</span>`; };
    const sansAction = x => (crit(x) >= 6 || estProbleme(x)) && !x.actions.some(a => !a.fait);
    const tri = [...ouverts].sort((a, b) => estProbleme(b) - estProbleme(a) || crit(b) - crit(a) || b.p - a.p);
    const top = tri.slice(0, 6);
    const eleves = ouverts.filter(x => !estProbleme(x) && crit(x) >= 6).length, pb = ouverts.filter(estProbleme).length, sa = ouverts.filter(sansAction).length, nv = ouverts.filter(nouveau).length;
    const leves = depuis ? p.risques.filter(x => ["leve", "accepte"].includes(x.statut) && x.maj && x.maj > depuis).length : 0;
    const nR = ouverts.length - pb;
    const resume = [nbTxt(nR, "risque ouvert", "risques ouverts"), eleves && `${eleves} élevé${eleves > 1 ? "s" : ""} ou critique${eleves > 1 ? "s" : ""}`, pb && nbTxt(pb, "problème", "problèmes"),
      nv && `${nv} nouveau${nv > 1 ? "x" : ""} depuis le dernier copil`, leves && `${leves} levé${leves > 1 ? "s" : ""} ou accepté${leves > 1 ? "s" : ""} depuis`].filter(Boolean).join(" · ");
    const avecDiapo = d.diapos.includes("risques");
    return `<section class="panel cr-risques" data-pli="cp-risques" data-pli-ouvert><div class="row" style="margin-bottom:6px"><h3 style="margin:0">🎯 Risques à présenter</h3><span class="spacer"></span>${sa ? `<span class="pill danger" title="Risques élevés ou critiques sans action en cours">${sa} sans action</span>` : ""}</div>
      ${ouverts.length ? `<p class="muted" style="margin:0 0 8px;font-size:.85rem">${resume}</p>
        ${top.map(x => { const nv_ = niveau(crit(x)); return `<div class="cr-ligne clic" data-act="aj-go" data-p="${p.id}" data-k="risque" data-id="${x.id}" title="Ouvrir le risque">
          <span class="cr-niv ${nv_}">R${p.risques.indexOf(x) + 1}</span>
          <div style="flex:1;min-width:0"><b>${esc(x.titre || "Sans titre")}</b> ${tendance(x)}${nouveau(x) ? ` <span class="pill soft">nouveau</span>` : ""}${estProbleme(x) ? ` <span class="pill danger">problème</span>` : ""}
            <div class="muted" style="font-size:.8rem">${NIV_NOM[nv_]}${x.responsable ? ` · ${esc(x.responsable)}` : ""} · ${sansAction(x) ? `<span class="cr-alerte">aucune action en cours</span>` : `${x.actions.filter(a => a.fait).length}/${x.actions.length} action(s) faite(s)`}</div></div></div>`; }).join("")}
        ${tri.length > top.length ? `<div class="muted" style="font-size:.8rem;margin-top:4px">et ${tri.length - top.length} autre(s) de moindre criticité</div>` : ""}
        ${sa ? `<div class="aide" style="margin-top:8px">Un risque élevé sans action est la première question que posera le copil : décide d'une action avant la réunion, ou demande au copil de l'accepter.</div>` : ""}`
      : `<p class="muted" style="margin:0">Aucun risque ouvert : dis-le au copil, c'est aussi une information.</p>`}
      <div class="row" style="margin-top:10px;gap:10px;flex-wrap:wrap"><label class="row" style="gap:6px;cursor:pointer;font-size:.88rem"><input type="checkbox" data-act="in-diapo" data-reu="${r.id}" data-id="risques" ${avecDiapo ? "checked" : ""}> Présenter la diapo « Top risques »</label><span class="spacer"></span>
        ${ouverts.length ? `<button class="btn ghost small" data-act="co-go" data-m="risques" data-s="copil">Synthèse à capturer →</button>` : ""}</div></section>`;
  }
  function vuePrepCopil(p, pl) {
    const r = copilChoisi(pl); const nums = numerosCopil(pl);
    if (!r) return `<div class="empty"><span class="big">🏛️</span>Aucun copil planifié. Active les copils dans <span class="link" data-act="module" data-id="planif">Planification › Réunions</span>, ou ajoute-en un à la main.</div>`;
    const d = prepCopil(r); const odj = ordreDuJour(p, r); const prev = copilPrecedent(pl, r);
    const total = odj.reduce((n, x) => n + x.duree, 0);
    const choixMeteo = axe => `<div class="meteo-row"><span>${AXES_METEO[axe]}</span><div class="meteo-pick">${Object.entries(METEO).map(([k, [e, l]]) => `<button class="${d.meteo[axe] === k ? "on" : ""}" data-act="in-meteo" data-axe="${axe}" data-id="${k}" title="${l}">${e}</button>`).join("")}</div></div>`;
    const sel = p.interlocuteurs; const actifs = r.participants || participantsDefaut(p, r);
    if (estEss()) return vuePrepCopilEss(p, pl, r, nums, d, odj, prev, total, sel, actifs);
    return `
      <div class="toolbar">
        <h2 style="margin:0">🏛️ Préparer le copil</h2>
        <select class="inp" id="inCopilSel" style="width:auto">${copilsDispo(pl).map(x => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${esc(titreReu(x, nums))} · ${fmtDate(x.date)}</option>`).join("")}</select>
        <span class="spacer"></span>
        <button class="btn ghost small" data-act="cr-ouvrir" data-id="${r.id}" title="Participants, points abordés, décisions, actions">📝 Ordre du jour & compte rendu</button>
        <button class="btn ghost small" data-act="in-copier" data-id="${r.id}">📋 Copier l'ordre du jour</button>
        <button class="btn ghost small" data-act="in-ics" data-id="${r.id}">📅 Invitation .ics</button>
        <button class="btn small" data-act="in-vue" data-id="diapos">🖼️ Voir les diapos →</button>
      </div>
      <p class="muted" style="margin-top:-6px;font-size:.88rem">${fmtCourt(r.date)} à ${heureOk(r.heure).replace(":", "h")} · ${r.duree || 90} min${prev ? ` · copil précédent le ${fmtDate(prev.date)}` : " · premier copil"}.</p>
      <div class="prep-grid">
        <div style="display:grid;gap:16px">
          <section class="panel"><h3>🌤️ Météo du projet</h3>${Object.keys(AXES_METEO).filter(a => a !== "budget" || opt(p, "budget")).map(choixMeteo).join("")}</section>
          <section class="panel"><h3>📈 Évolution de la météo</h3>${evolutionMeteo(p, pl, { W: Math.round(Math.min(620, largeurDispo() * 0.5)) })}</section>
          <section class="panel"><h3>📣 Faits marquants depuis le dernier copil</h3><textarea class="inp" rows="4" data-prep="faits" placeholder="Un fait par ligne">${esc(d.faits)}</textarea></section>
          <section class="panel"><h3>⚖️ Décisions attendues</h3><textarea class="inp" rows="4" data-prep="decisions" placeholder="Une décision par ligne. Ex : valider le report du jalon de recette">${esc(d.decisions)}</textarea></section>
          <section class="panel"><h3>➡️ Prochaines étapes (en plus des jalons)</h3><textarea class="inp" rows="3" data-prep="etapes" placeholder="Une étape par ligne">${esc(d.etapes)}</textarea></section>
          ${opt(p, "budget") && d.diapos.includes("budget") ? `<section class="panel"><h3>💶 Commentaire budget</h3><textarea class="inp" rows="2" data-prep="budget" placeholder="Consommé, reste à faire, alertes…">${esc(d.budget)}</textarea></section>` : ""}
          <section class="panel" data-pli="participants"><h3>👥 Participants</h3>
            ${sel.length ? sel.map(i => `<label class="type-row"><input type="checkbox" data-act="in-part" data-reu="${r.id}" data-id="${i.id}" ${actifs.includes(i.id) ? "checked" : ""}><span>${esc(personne(i.personneId)?.nom || "?")} <span class="muted" style="font-size:.8rem">· ${esc(i.role)}</span></span></label>`).join("") : `<p class="muted">Aucun interlocuteur. <span class="link" data-act="module" data-id="identite">En ajouter</span></p>`}
            <div class="aide">Par défaut : les interlocuteurs cochés « copil » dans la fiche d'identité.</div></section>
        </div>
        <div style="display:grid;gap:16px;align-content:start">
          ${tachesReunion(p, r).length ? `<section class="panel" data-pli="cp-taches" data-pli-ouvert><div class="row" style="margin-bottom:6px"><h3 style="margin:0">✅ Tâches de préparation</h3><span class="spacer"></span><span class="link" data-act="pl-vue" data-id="taches" data-module="planif">Régler</span></div>${puceTaches(p, r)}</section>` : ""}
          ${blocRisquesCopil(p, r, prev, d)}
          <section class="panel" data-pli="diapos"><h3>🖼️ Diapos à présenter</h3>
            ${DIAPOS.filter(x => x.id !== "budget" || opt(p, "budget")).map(x => `<label class="type-row"><input type="checkbox" data-act="in-diapo" data-reu="${r.id}" data-id="${x.id}" ${d.diapos.includes(x.id) ? "checked" : ""}><span>${x.nom}</span><span class="spacer"></span>${x.duree ? `<span class="muted" style="font-size:.8rem">${x.duree} min</span>` : ""}</label>`).join("")}
          </section>
          <section class="panel"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">📋 Ordre du jour proposé</h3><span class="spacer"></span><span class="pill soft">${total} min</span></div>${odjHtml(odj)}</section>
        </div>
      </div>`;
  }

  // ─── Thème « À l'essentiel » : préparer le copil en 4 étapes, aperçu des diapos à côté
  const CP_ETAPES = ["Météo et faits", "Décisions et étapes", "Risques et diapos", "Invités et ordre du jour"];
  function cpEtapesPretes(p, r, d, actifs) {
    const ok = new Set(d.etapesOk || []);
    if (d.meteo.global && (d.faits || "").trim()) ok.add(1);
    if ((d.decisions || "").trim() || (d.etapes || "").trim()) ok.add(2);
    return ok;
  }
  const cpIdsDiapos = (p, d) => DIAPOS.map(x => x.id).filter(id => d.diapos.includes(id) && (id !== "budget" || opt(p, "budget")));
  function vignettesDiapos(p, pl, r, nums, ids, max, cocher) {
    const VW = 1000;
    return `<div class="cp-vignettes">${ids.slice(0, max).map((id, i) => `<div class="cp-vign-cadre"><button class="cp-vign" data-act="cp-present" data-id="${i}" title="Présenter à partir de cette diapo"><span class="cp-vign-in" style="width:${VW}px"><section class="slide">${diapo(id, p, pl, r, nums, VW)}</section></span></button>
      <div class="cp-vign-lib">${cocher ? `<input type="checkbox" data-act="in-diapo" data-reu="${r.id}" data-id="${id}" checked aria-label="Garder la diapo ${esc(DIAPOS.find(x => x.id === id)?.nom || id)}">` : `<span class="cp-vign-n">${i + 1}</span>`}<span>${esc(DIAPOS.find(x => x.id === id)?.nom || id)}</span></div></div>`).join("")}</div>`;
  }
  function vuePrepCopilEss(p, pl, r, nums, d, odj, prev, total, sel, actifs) {
    const ICO_M = { soleil: "sun", nuage: "cloud", pluie: "rain", orage: "storm" }; const CLS_M = { soleil: "vert", nuage: "ocre", pluie: "rouge", orage: "rouge" };
    const ok = cpEtapesPretes(p, r, d, actifs);
    const et = Math.min(4, Math.max(1, ui.cpEtape || ([1, 2, 3, 4].find(i => !ok.has(i)) || 4)));
    const choixMeteo = axe => `<div class="meteo-row"><span>${AXES_METEO[axe]}</span><div class="meteo-pick es-meteo-pick">${Object.entries(METEO).map(([k, [, l]]) => `<button class="${d.meteo[axe] === k ? "on " + CLS_M[k] : ""}" data-act="in-meteo" data-axe="${axe}" data-id="${k}" title="${l}" aria-label="${AXES_METEO[axe]} : ${l}" aria-pressed="${d.meteo[axe] === k}">${esIco(ICO_M[k])}</button>`).join("")}</div></div>`;
    const zone = (titre, cle, ph, rows = 4) => `<section class="panel"><h3>${titre}</h3><textarea class="inp" rows="${rows}" data-prep="${cle}" placeholder="${ph}">${esc(d[cle] || "")}</textarea></section>`;
    const ids = cpIdsDiapos(p, d);
    const toutes = DIAPOS.filter(x => x.id !== "budget" || opt(p, "budget"));
    let corps = "";
    if (et === 1) corps = `<section class="panel"><h3>Météo du projet</h3>${Object.keys(AXES_METEO).filter(a => a !== "budget" || opt(p, "budget")).map(choixMeteo).join("")}</section>`
      + zone(`Faits marquants${prev ? ` depuis le copil du ${fmtJM(prev.date)}` : ""}`, "faits", "Un fait par ligne")
      + `<details class="es-replie panel"><summary><h3>Évolution de la météo, copil après copil</h3>${esIco("chevD")}</summary>${evolutionMeteo(p, pl, { W: Math.round(Math.min(560, largeurDispo() * 0.45)) })}</details>`;
    else if (et === 2) corps = zone("Décisions attendues", "decisions", "Une décision par ligne. Ex : valider le report du jalon de recette")
      + zone("Prochaines étapes (en plus des jalons)", "etapes", "Une étape par ligne", 3)
      + (opt(p, "budget") && d.diapos.includes("budget") ? zone("Commentaire budget", "budget", "Consommé, reste à faire, alertes…", 2) : "");
    else if (et === 3) corps = blocRisquesCopil(p, r, prev, d)
      + `<section class="panel"><h3>Diapos à présenter · ${ids.length} sur ${toutes.length}</h3><div class="cp-diapos-liste">
        ${toutes.map(x => `<label class="type-row"><input type="checkbox" data-act="in-diapo" data-reu="${r.id}" data-id="${x.id}" ${d.diapos.includes(x.id) ? "checked" : ""}><span>${x.nom}</span><span class="spacer"></span>${x.duree ? `<span class="muted" style="font-size:.8rem">${x.duree} min</span>` : ""}</label>`).join("")}</div></section>`;
    else corps = `<section class="panel"><h3>Participants</h3>
        ${sel.length ? sel.map(i => `<label class="type-row"><input type="checkbox" data-act="in-part" data-reu="${r.id}" data-id="${i.id}" ${actifs.includes(i.id) ? "checked" : ""}><span>${esc(personne(i.personneId)?.nom || "?")} <span class="muted" style="font-size:.8rem">· ${esc(i.role)}</span></span></label>`).join("") : `<p class="muted">Aucun interlocuteur. <span class="link" data-act="module" data-id="identite">En ajouter</span></p>`}
        <div class="aide">Par défaut : les interlocuteurs cochés « copil » dans la fiche d'identité.</div></section>
      ${tachesReunion(p, r).length ? `<section class="panel"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">Tâches de préparation</h3><span class="spacer"></span><span class="link" data-act="es-go" data-m="planif" data-s="taches">Régler</span></div>${puceTaches(p, r)}</section>` : ""}
      <section class="panel"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">Ordre du jour proposé</h3><span class="spacer"></span><span class="pill soft">${total} min</span></div>${odjHtml(odj)}
        <div class="es-btns"><button class="es-btn" data-act="in-copier" data-id="${r.id}">Copier l'ordre du jour</button><button class="es-btn" data-act="in-ics" data-id="${r.id}">Invitation .ics</button><button class="es-btn" data-act="cr-ouvrir" data-id="${r.id}">Compte rendu</button></div></section>`;
    const pas = CP_ETAPES.map((nom, i) => { const n = i + 1; const etat = n === et ? "on" : ok.has(n) ? "ok" : "";
      return `<button class="cp-pas ${etat}" data-act="cp-etape" data-id="${n}" ${n === et ? 'aria-current="step"' : ""}><span class="cp-pas-rond">${ok.has(n) && n !== et ? esIco("done") : n}</span><span>${nom}</span></button>`; }).join("");
    return `<div class="cp-ess-barre"><select class="inp" id="inCopilSel" aria-label="Copil">${copilsDispo(pl).map(x => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${esc(titreReu(x, nums))} · ${fmtDate(x.date)}</option>`).join("")}</select>
        <span class="es-petit">${fmtCourt(r.date)} à ${heureOk(r.heure).replace(":", "h")} · ${r.duree || 90} min${prev ? ` · copil précédent le ${fmtDate(prev.date)}` : " · premier copil"}</span>
        <span class="spacer"></span>${ids.length ? esBtn("PowerPoint", 'data-act="cp-pptx" title="Télécharger les diapos en fichier PowerPoint modifiable"') + esBtn("Présenter", 'data-act="cp-present" data-id="0"', true) : ""}</div>
      <nav class="cp-pas-barre" aria-label="Étapes de préparation">${pas}</nav>
      <div class="cp-ess-grille"><div class="cp-ess-saisie">${corps}
        <div class="cp-ess-nav">${et > 1 ? esBtn("Étape précédente", `data-act="cp-etape" data-id="${et - 1}"`) : "<span></span>"}${et < 4 ? esBtn("Étape suivante", `data-act="cp-etape" data-id="${et + 1}" data-ok="${et}"`, true) : esBtn("Terminé : présenter", 'data-act="cp-present" data-id="0" data-ok="4"', true)}</div></div>
        <aside class="cp-ess-apercu"><div class="cp-apercu-tete"><b>Aperçu</b><span class="es-petit">${ids.length} diapo${ids.length > 1 ? "s" : ""} · un clic pour présenter</span></div>
          ${ids.length ? vignettesDiapos(p, pl, r, nums, ids, 6, false) + `<button class="es-lien-txt" data-act="in-vue" data-id="diapos">${ids.length > 6 ? `Voir les ${ids.length} diapos en planche` : "Voir en planche"}</button>` : `<p class="es-vide">Aucune diapo retenue : coche-les à l'étape 3.</p>`}</aside></div>`;
  }

  // ─── Diapos : chacune au format 16:9, affichées une par une en mode capture
  function vueDiapos(p, pl) {
    const r = copilChoisi(pl); const nums = numerosCopil(pl);
    if (!r) return vuePrepCopil(p, pl);
    const d = prepCopil(r); const ids = DIAPOS.map(x => x.id).filter(id => d.diapos.includes(id) && (id !== "budget" || opt(p, "budget")));
    if (!ids.length) return `<div class="empty">Aucune diapo cochée. <span class="link" data-act="in-vue" data-id="copil">Préparer le copil</span></div>`;
    ui.deckIdx = Math.min(ui.deckIdx, ids.length - 1);
    if (estEss() && !document.body.classList.contains("capture"))
      return `<div class="cp-ess-barre"><select class="inp" id="inCopilSel" aria-label="Copil">${copilsDispo(pl).map(x => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${esc(titreReu(x, nums))} · ${fmtDate(x.date)}</option>`).join("")}</select>
        <span class="es-petit">${ids.length} diapo${ids.length > 1 ? "s" : ""} · décoche une diapo pour la retirer, clique dessus pour présenter à partir d'elle</span><span class="spacer"></span>
        ${esBtn("Revenir à la préparation", 'data-act="in-vue" data-id="copil"')}${esBtn("PowerPoint", 'data-act="cp-pptx" title="Télécharger les diapos en fichier PowerPoint modifiable"')}${esBtn("Mode capture", 'data-act="in-capture" title="Les diapos une à une, sans menu, pour les capturer dans un support"')}${esBtn("Présenter", 'data-act="cp-present" data-id="0"', true)}</div>`
        + `<div class="cp-planche">${vignettesDiapos(p, pl, r, nums, ids, ids.length, true)}</div>`;
    const W = Math.min(1280, largeurDispo());
    const slides = ids.map((id, i) => `<section class="slide ${i === ui.deckIdx ? "courante" : ""}" style="max-width:${W}px">${diapo(id, p, pl, r, nums, W)}<div class="slide-foot">${esc(p.nom)} · ${esc(titreReu(r, nums))} · ${fmtDate(r.date)}<span class="spacer"></span>${i + 1} / ${ids.length}</div></section>`).join("");
    return `
      <div class="toolbar cp-tools">
        <h2 style="margin:0">🖼️ Diapos copil</h2>
        <select class="inp" id="inCopilSel" style="width:auto">${copilsDispo(pl).map(x => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${esc(titreReu(x, nums))} · ${fmtDate(x.date)}</option>`).join("")}</select>
        <span class="muted">${ids.length} diapo(s)</span><span class="spacer"></span>
        <button class="btn ghost small" data-act="in-vue" data-id="copil">✏️ Préparer / choisir les diapos</button>
        <button class="btn ghost" data-act="cp-pptx">⬇️ PowerPoint</button>
        <button class="btn" data-act="in-capture">⛶ Mode capture</button>
      </div>
      <div class="deck-nav cp-exit"><button class="btn ghost small" data-act="in-deck" data-id="-1">←</button><span>${ui.deckIdx + 1} / ${ids.length}</span><button class="btn ghost small" data-act="in-deck" data-id="1">→</button><button class="btn ghost small" data-act="quit-capture">✕ Quitter (Échap)</button></div>
      <div class="deck">${slides}</div>
      <p class="muted cp-tools" style="font-size:.82rem">En mode capture, une seule diapo s'affiche : capture-la (Windows + Maj + S), puis passe à la suivante avec la flèche → du clavier.</p>`;
  }

  function diapo(id, p, pl, r, nums, W) {
    const d = r.prep; const t = r.date < today() ? r.date : today(); const prev = copilPrecedent(pl, r); const suiv = copilSuivant(pl, r);
    const titre = (txt, sous = "") => `<div class="slide-titre"><h2>${txt}</h2>${sous ? `<span class="muted">${sous}</span>` : ""}</div>`;
    switch (id) {
      case "titre": {
        const pa = participantsReu(p, r);
        return `<div class="slide-cover"><div class="project-emoji" style="width:72px;height:72px;font-size:2.4rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
          <div class="cover-nom">${esc(p.nom)}</div><div class="cover-sous">${esc(titreReu(r, nums))} · ${fmtCourt(r.date)} ${new Date(r.date + "T00:00").getFullYear()}</div>
          ${p.code ? `<span class="code-pill">${esc(p.code)}</span>` : ""}
          ${pa.length ? `<div class="cover-part">${pa.map(x => `<span>${esc(x.nom)} <span class="muted">· ${esc(x.role)}</span></span>`).join("")}</div>` : ""}</div>`;
      }
      case "odj": {
        const odj = ordreDuJour(p, r); let h = heureOk(r.heure);
        return titre("Ordre du jour") + `<ol class="odj big">${odj.map(x => { const deb = h; h = plusMinutes(r.date, h, x.duree).h; return `<li><span class="odj-h">${deb.replace(":", "h")}</span><b>${esc(x.titre)}</b> <span class="muted">· ${x.duree} min</span></li>`; }).join("")}</ol>`;
      }
      case "meteo": {
        const m = d.meteo; const faits = lignes(d.faits);
        return titre("Météo et faits marquants") + `<div class="slide-2col">
          <div class="meteo-big">${m.global ? `<div class="meteo-ic">${METEO[m.global][0]}</div><div><b>${METEO[m.global][1]}</b></div>` : `<div class="muted">Météo générale non renseignée</div>`}
            <div class="meteo-axes">${["delais", "budget", "perimetre", "equipe"].filter(a => a !== "budget" || opt(p, "budget")).map(a => `<div><span>${AXES_METEO[a]}</span><b>${m[a] ? METEO[m[a]][0] : "—"}</b></div>`).join("")}</div></div>
          <div><h3>Faits marquants${prev ? ` depuis le ${fmtJM(prev.date)}` : ""}</h3>${faits.length ? `<ul class="slide-list">${faits.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : `<p class="muted">Aucun fait marquant saisi.</p>`}</div></div><h3 style="margin-top:16px">📈 Évolution copil après copil</h3>${evolutionMeteo(p, pl, { jusqua: r.date, W: W - 90 })}`;
      }
      case "avancement": {
        const av = avancementTemps(p); const spr = sprintEnCours(pl); const AR = avancementReel(p);
        const prochain = pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
        return titre("Avancement", `situation au ${fmtDate(t)}`) + `<div class="hf-tiles">
          <div><span>⏳ Temps écoulé</span><b>${av ? Math.round(av.pct * 100) + " %" : "—"}</b><small>${av ? (av.restants >= 0 ? `J-${av.restants}` : `dépassé de ${-av.restants} j`) : "pas de date de fin"}</small></div>
          ${AR ? `<div class="${AR.reel < AR.prevu - .03 ? "warn" : ""}"><span>📊 Avancement réel</span><b>${Math.round(AR.reel * 100)} %</b><small>prévu ${Math.round(AR.prevu * 100)} % · ${libEcartAv(AR)}</small></div>` : ""}
          ${pl.sprints.length ? `<div><span>🏃 Sprint en cours</span><b>${spr ? "Sprint " + spr.num : "—"}</b><small>${spr?.objectif ? esc(tronque(spr.objectif, 40)) : spr ? `${fmtJM(spr.debut)} → ${fmtJM(spr.fin)}` : ""}</small></div>` : ""}
          <div><span>◆ Prochain jalon</span><b>${prochain ? esc(tronque(prochain.nom, 26)) : "—"}</b><small>${prochain ? fmtDate(prochain.date) + (glissement(prochain) ? ` · ${glissement(prochain) > 0 ? "+" : ""}${glissement(prochain)} j` : "") : ""}</small></div>
          <div><span>✔ Jalons atteints</span><b>${pl.jalons.filter(j => j.atteint).length} / ${pl.jalons.length}</b><small>&nbsp;</small></div>
        </div><div class="hf-wrap hf-fit">${friseHorizontale(p, W - 64, { periode: ui.hPeriode, ...ui.hOpts })}</div>`;
      }
      case "backlog": {
        const A = analyseBacklog(p); if (!A) return titre("Backlog") + `<p class="muted">Aucun import du backlog : onglet Analyse du backlog › Importer.</p>`;
        const demi = Math.round((W - 120) / 2);
        return titre("Backlog", `photo du ${fmtDate(A.I.date)}`) + tuilesBacklog(p, A) + barreStatuts(A) + `<div class="slide-2col" style="margin-top:14px"><div><h3>🏃 Vélocité par sprint</h3>${graphVelocite(A, demi, 180)}</div><div><h3>📈 Courbe cumulée</h3>${graphCumul(p, A, demi, 180)}</div></div>`;
      }
      case "frise": return titre("Frise du projet", `dates revues · en pointillés, les dates initiales (référence du ${fmtDate(pl.referenceLe)})`)
        + `<div class="hf-wrap hf-fit">${friseHorizontale(p, W - 64, { ...ui.hOpts, periode: "projet", initial: true, autres: false })}</div>` + legendeFrise(true);
      case "ecarts": return titre("Écarts de planning") + tableauEcarts(p, pl);
      case "risques": {
        const s = syntheseRisques(p, prev?.date); const top = s.ouverts.slice().sort((a, b) => crit(b) - crit(a)).slice(0, 6);
        const tend = x => { if (!prev) return ""; const c0 = critAu(x, prev.date); if (c0 == null) return `<span class="pill soft">nouveau</span>`; const dd = crit(x) - c0; return dd > 0 ? `<span class="trend up">▲ ${dd}</span>` : dd < 0 ? `<span class="trend down">▼ ${-dd}</span>` : `<span class="muted">=</span>`; };
        return titre("Top risques", prev ? `évolution depuis le copil du ${fmtDate(prev.date)}` : "") + `<div class="slide-2col">
          <div>${s.ouverts.length ? miniMatrice(s.ouverts) : `<p class="muted">Aucun risque ouvert.</p>`}
            <div class="mini-kpis" style="margin-top:12px"><div><b>${s.ouverts.length}</b><span>ouverts</span></div><div class="${s.critiques.length ? "warn" : ""}"><b>${s.critiques.length}</b><span>élevés ou critiques</span></div><div><b>${prev ? s.hausse.length : "—"}</b><span>en hausse</span></div></div></div>
          <div>${top.map(x => `<div class="slide-risk"><span class="crit ${niveau(crit(x))}">${crit(x)}</span><div style="flex:1"><b>R${p.risques.indexOf(x) + 1} · ${esc(x.titre)}</b><div class="muted" style="font-size:.82rem">${STATUT[x.statut].emoji} ${STATUT[x.statut].nom}${x.responsable ? ` · 👤 ${esc(x.responsable)}` : ""} · ${x.actions.filter(a => a.fait).length}/${x.actions.length} action(s)</div></div>${tend(x)}</div>`).join("") || `<p class="muted">—</p>`}</div></div>`;
      }
      case "actions": {
        const all = actionsToutes(p).filter(x => !x.a.fait); const fin = suiv?.date || addJ(t, 30);
        const ret = all.filter(x => x.a.echeance && x.a.echeance < t).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
        const avenir = all.filter(x => x.a.echeance && x.a.echeance >= t && x.a.echeance <= fin).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
        const row = x => `<tr><td>${esc(x.a.texte)}</td><td class="muted">${x.r ? `R${p.risques.indexOf(x.r) + 1}` : `${x.ic} ${esc(tronque(x.lib, 28))}`}</td><td>${esc(x.a.responsable) || "—"}</td><td>${fmtDate(x.a.echeance)}</td></tr>`;
        const tab = (L, vide) => L.length ? `<table class="slide-table"><thead><tr><th>Action</th><th>Origine</th><th>Qui</th><th>Échéance</th></tr></thead><tbody>${L.slice(0, 7).map(row).join("")}</tbody></table>${L.length > 7 ? `<div class="muted" style="font-size:.8rem">… et ${L.length - 7} autre(s)</div>` : ""}` : `<p class="muted">${vide}</p>`;
        return titre("Actions") + `<div class="slide-2col"><div><h3>⏰ En retard (${ret.length})</h3>${tab(ret, "Aucune action en retard.")}</div><div><h3>📅 À échéance d'ici ${suiv ? "le prochain copil" : "30 jours"} (${avenir.length})</h3>${tab(avenir, "Aucune action à échéance.")}</div></div>`;
      }
      case "releve": {
        const prises = p.decisions.filter(x => x.statut !== "attente" && x.date <= t && x.instance !== r.id && (!prev || x.date >= prev.date)).sort((a, b) => a.date.localeCompare(b.date));
        return titre("Relevé des décisions prises", prev ? `depuis le copil du ${fmtDate(prev.date)}` : "") + (prises.length ? `<table class="slide-table big"><thead><tr><th>Date</th><th>Décision</th><th>Statut</th><th>Décideur</th></tr></thead><tbody>${prises.slice(0, 9).map(x => `<tr><td>${fmtJM(x.date)}</td><td><b>${esc(x.titre)}</b></td><td><span class="pill ${STATUTS_DEC[x.statut].cls}">${STATUTS_DEC[x.statut].emoji} ${STATUTS_DEC[x.statut].nom}</span></td><td>${esc(x.decideur) || "—"}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">Aucune décision enregistrée sur la période.</p>`);
      }
      case "decisions": {
        const L = [...lignes(d.decisions), ...p.decisions.filter(x => x.statut === "attente").map(x => x.titre)];
        return titre("Décisions attendues") + (L.length ? `<ol class="slide-decisions">${L.map(x => `<li><span>${esc(x)}</span><span class="decision-box">☐ Validé&nbsp;&nbsp; ☐ Refusé&nbsp;&nbsp; ☐ Reporté</span></li>`).join("")}</ol>` : `<p class="muted">Aucune décision attendue.</p>`);
      }
      case "changements": {
        const O = chgOuverts(p).sort((a, b) => a.statut.localeCompare(b.statut));
        const arb = changementsDe(p).filter(c => c.arbitrage && (!prev || c.arbitrage.date >= prev.date) && c.arbitrage.date <= t);
        return titre("Demandes de changement", `${O.length} à arbitrer`) + (O.length ? `<table class="slide-table big"><thead><tr><th>N°</th><th>Demande</th><th>Impacts</th><th>Arbitrage</th></tr></thead><tbody>${O.slice(0, 6).map(c => `<tr><td><span class="code-pill">${numChg(p, c)}</span></td><td><b>${esc(c.titre)}</b>${c.demandeur ? `<div class="muted" style="font-size:.8rem">👤 ${esc(c.demandeur)}</div>` : ""}</td><td><div class="row" style="gap:4px">${puceImpacts(p, c) || "—"}</div></td><td><span class="decision-box">☐ Accepté&nbsp; ☐ Refusé&nbsp; ☐ Reporté</span></td></tr>`).join("")}</tbody></table>` : `<p class="muted">Aucune demande de changement en attente.</p>`)
          + (arb.length ? `<h3 style="margin-top:14px">Arbitrées${prev ? ` depuis le copil du ${fmtDate(prev.date)}` : ""}</h3><ul class="slide-list">${arb.map(c => `<li>${STATUTS_CHG[c.statut].emoji} <b>${numChg(p, c)} · ${esc(c.titre)}</b> <span class="muted">· ${STATUTS_CHG[c.statut].nom} le ${fmtJM(c.arbitrage.date)}</span></li>`).join("")}</ul>` : "");
      }
      case "choix": {
        if (!p.choix?.solutions?.length) return titre("Choix de la solution") + `<p class="muted">Grille non remplie : Décisions & actions › Choix de la solution.</p>`;
        const { tri } = scoresChoix(p); const ret = p.choix.solutions.find(x => x.id === p.choix.retenue);
        return titre("Choix de la solution", ret ? `solution retenue : ${esc(ret.nom)}` : `en tête : ${esc(tri[0].s.nom)} (${Math.round(tri[0].score)} / 100)`) + grilleChoix(p, true);
      }
      case "gonogo": {
        if (!p.gonogo) return titre("Go / No-Go") + `<p class="muted">Évaluation non commencée : onglet Planification › Go / No-Go.</p>`;
        const E = evalGoNoGo(p); const j = jalonMEP(p); const V = p.gonogo.verdict ? VERDICTS_GNG[p.gonogo.verdict.v] : null;
        const cats = [...new Set(p.gonogo.criteres.map(c => c.cat))];
        return titre("Go / No-Go de mise en production", j ? `${j.nom} · ${fmtDate(j.date)}` : "") + `<div class="slide-2col">
          <div><div class="gng-reco ${V ? V.cls : E.reco.k}" style="margin-bottom:12px">${V ? `<span class="muted">Décision</span><b>${V.emoji} ${V.nom}</b>` : `<span class="muted">Recommandation</span><b>${E.reco.lib}</b><span>${E.reco.why}</span>`}</div>
            <div class="mini-kpis"><div><b>${E.ok.length}/${E.C.length}</b><span>critères remplis</span></div><div class="${E.koBloq.length ? "danger" : ""}"><b>${E.koBloq.length}</b><span>bloquant(s) KO</span></div><div class="${E.anoB ? "danger" : E.anoM ? "warn" : ""}"><b>${E.anoB} / ${E.anoM}</b><span>anomalies bloq. / maj.</span></div></div></div>
          <div>${cats.map(cat => { const L = p.gonogo.criteres.filter(c => c.cat === cat && c.statut !== "na"); const ok = L.filter(c => c.statut === "ok").length; return `<div class="kv"><span>${esc(cat)}</span><b class="${L.some(c => c.statut === "ko" && c.bloquant) ? "txt-danger" : ""}">${ok} / ${L.length} ${L.some(c => c.statut === "ko") ? "❌" : ok === L.length ? "✅" : "⏳"}</b></div>`; }).join("")}
            ${E.ko.length ? `<h3 style="margin-top:12px">Points non remplis</h3><ul class="slide-list">${E.ko.slice(0, 5).map(c => `<li>${c.bloquant ? "🔴" : "🟠"} ${esc(c.libelle)}${c.commentaire ? ` <span class="muted">· ${esc(c.commentaire)}</span>` : ""}</li>`).join("")}</ul>` : ""}</div></div>
          ${V ? "" : `<p style="margin-top:14px"><span class="decision-box">☐ Go&nbsp;&nbsp; ☐ Go sous réserves&nbsp;&nbsp; ☐ No-Go</span></p>`}`;
      }
      case "budget": return titre("Budget", `situation au ${fmtDate(t)}`) + tuilesBudget(p) + `<div class="slide-2col"><div>${courbeBudget(p, Math.round((W - 72) * 0.55), 230)}${legendeBudget}</div><div>
        ${(() => { const L = budgetDe(p).lignes.map(l => ({ l, ec: num(l.consomme) + rafLigne(l) - num(l.prevu) })).filter(x => Math.abs(x.ec) > 0.005).sort((a, b) => b.ec - a.ec).slice(0, 5); return L.length ? `<h3>Principaux écarts</h3><table class="slide-table"><tbody>${L.map(x => `<tr><td>${esc(x.l.poste || CATS_BUDGET[x.l.categorie])}</td><td class="num-txt ${x.ec > 0 ? "txt-danger" : "txt-ok"}">${x.ec > 0 ? "+" : ""}${fmtB(p, x.ec)}</td></tr>`).join("")}</tbody></table>` : ""; })()}
        <h3 style="margin-top:12px">Commentaire</h3>${lignes(d.budget).length ? `<ul class="slide-list">${lignes(d.budget).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">Aucun commentaire.</p>`}
        ${d.meteo.budget ? `<p>Météo budget : ${METEO[d.meteo.budget][0]} ${METEO[d.meteo.budget][1]}</p>` : ""}</div></div>`;
      case "conduite": return titre("Conduite du changement", `${conduiteDe(p).populations.length} population(s) impactée(s)`) + (conduiteDe(p).populations.length ? `${carteImpactAdhesion(p)}<div style="margin-top:12px">${syntheseConduite(p, true)}</div>` : `<p class="muted">Aucune population identifiée : onglet 🌱 Conduite du changement.</p>`);
      case "benefices": { const R = refBenefices(p); return titre("Bénéfices obtenus", R ? `mesurés après « ${esc(R.lib)} » (${fmtDate(R.d)})` : "") + (beneficesDe(p).lignes.length ? tableauBenefices(p, true) : `<p class="muted">Aucun bénéfice défini : Identité › Bénéfices.</p>`); }
      case "etapes": {
        const fin = suiv?.date || addJ(t, 60);
        const jal = pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
        const reus = pl.reunions.filter(x => !x.annulee && x.date > r.date && x.date <= fin && (TYPES_REU[x.type] || TYPES_REU.libre).cat !== "agile" && x.id !== r.id).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
        return titre("Prochaines étapes") + `<div class="slide-2col">
          <div><h3>◆ Jalons à venir</h3>${jal.length ? `<ul class="slide-list">${jal.map(j => `<li><b>${esc(j.nom)}</b> · ${fmtDate(j.date)} ${badgeGlissement(j)}</li>`).join("")}</ul>` : `<p class="muted">Aucun jalon à venir.</p>`}
            ${reus.length ? `<h3>🗓️ Rendez-vous</h3><ul class="slide-list">${reus.map(x => `<li>${esc(titreReu(x, nums))} · ${fmtDate(x.date)}</li>`).join("")}</ul>` : ""}</div>
          <div><h3>➡️ Actions et étapes</h3>${lignes(d.etapes).length ? `<ul class="slide-list">${lignes(d.etapes).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">Aucune étape saisie.</p>`}
            ${suiv ? `<p style="margin-top:16px">🏛️ Prochain copil : <b>${fmtDate(suiv.date)}</b></p>` : ""}</div></div>`;
      }
    }
    return "";
  }

  // ─── Événements
  // préparation du copil en étapes (thème « À l'essentiel ») et présentation depuis une vignette
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act=cp-etape],[data-act=cp-present]"); if (!el) return; const p = proj(); const pl = p?.planning; if (!pl) return;
    const r = copilChoisi(pl); if (!r) return; const d = prepCopil(r);
    if (el.dataset.ok && !DEMO_MODE) { d.etapesOk = [...new Set([...(d.etapesOk || []), +el.dataset.ok])]; save(); }
    if (el.dataset.act === "cp-etape") { ui.cpEtape = +el.dataset.id; render(); window.scrollTo(0, 0); return; }
    ui.vueInst = "diapos"; ui.deckIdx = +el.dataset.id || 0; document.body.classList.add("capture"); render(); window.scrollTo(0, 0); montrerSortieCapture();
  });
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("in-")) return;
    const { act, id } = el.dataset; const p = proj();
    if (act === "in-vue" && p) { ui.vueInst = id; ui.deckIdx = 0; render(); window.scrollTo(0, 0); return; }
    const pl = p?.planning; if (!pl) return;
    const reu = rid => pl.reunions.find(x => x.id === rid);
    switch (act) {
      case "in-vue": ui.vueInst = id; ui.deckIdx = 0; if (id === "cr") ui.crSel = null; render(); window.scrollTo(0, 0); break;
      case "in-prep": ui.copilSel = id; ui.vueInst = "copil"; render(); window.scrollTo(0, 0); break;
      case "in-tout": ui.instTout = el.checked; render(); break;
      case "in-export": ouvrirExportIcs(); break;
      case "in-ics": { const r = reu(id); telechargerIcs(p, [r], `${nomFichier(p)}-${r.type}-${r.date}`); break; }
      case "in-copier": {
        const r = reu(id); const txt = `${titreReu(r, numerosCopil(pl))} · ${fmtDate(r.date)}\n\n${odjTexte(ordreDuJour(p, r))}`;
        (navigator.clipboard?.writeText(txt) || Promise.reject()).then(() => toast("📋 Ordre du jour copié : colle-le dans ton invitation")).catch(() => toast("Copie impossible dans ce navigateur"));
        break;
      }
      case "in-meteo": { const d = prepCopil(reu(ui.copilSel)); d.meteo[el.dataset.axe] = d.meteo[el.dataset.axe] === id ? null : id; save(); render(); break; }
      case "in-diapo": { const d = prepCopil(reu(el.dataset.reu)); d.diapos = el.checked ? [...new Set([...d.diapos, id])] : d.diapos.filter(x => x !== id); save(); render(); break; }
      case "in-part": {
        const r = reu(el.dataset.reu); const cur = r.participants || participantsDefaut(p, r);
        r.participants = el.checked ? [...new Set([...cur, id])] : cur.filter(x => x !== id); save(); render(); break;
      }
      case "in-capture": ui.deckIdx = 0; document.body.classList.add("capture"); render(); window.scrollTo(0, 0); montrerSortieCapture(); toast("📸 Mode capture : capture la diapo, puis → pour la suivante, Échap pour revenir"); break;
      case "in-deck": navDeck(+id); break;
    }
  });
  function navDeck(dir) {
    const n = $$(".deck .slide").length; if (!n) return;
    ui.deckIdx = Math.max(0, Math.min(n - 1, ui.deckIdx + dir)); render(); window.scrollTo(0, 0);
  }
  document.addEventListener("keydown", e => {
    if (!document.body.classList.contains("capture") || !$(".deck")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); navDeck(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); navDeck(-1); }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "inCopilSel") { ui.copilSel = e.target.value; ui.deckIdx = 0; render(); }
    if (e.target.dataset?.prep) render();
  });
  document.addEventListener("input", e => {
    const k = e.target.dataset?.prep; if (!k) return;
    const r = proj()?.planning?.reunions.find(x => x.id === ui.copilSel); if (!r) return;
    prepCopil(r)[k] = e.target.value; save();
  });
